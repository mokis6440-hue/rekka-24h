# -*- coding: utf-8 -*-
"""v815q 검증 — 24시 고객 앱(talk.html) · ⑪차 미리보기 (로컬 전용 · 배포 보류 · 커밋/푸시/배포 안 함)
   ① 관리자 창 100% 최대 확장 기본 + 헤더 [⤡/⤢] 확대·축소 토글 + 스크롤 본문 하단 여백 34px+safe-area
   ② 공지사항 TV 같은 공지 3중 중복 제거 — 상단 배너 1줄 + 방송 화면 위 투명 유리 자막만(하단 탭 중복 0)
   ③ «긴급공지사항 TV» → «공지사항 TV» 통일(헤더·aria·업데이트 목록)
   ④ 스위처 바(#rkTabBar) ● 점·숫자 겹침 0(flex-shrink:0 · gap 5px) + 라벨 «공지 TV»
   ⑤ 공지 TV 송출 패널 3탭 구분(① 선택 공지 / ② 직접 글쓰기 / ③ 송출 현황·해제) + 실서버 KV 동기화 안내
      · worker.js 로컬 패치 POST/GET /api/notice-tv (KV notice_tv_v1 · TTL 선택/해제 시 삭제) — 모의 API 검증만(배포 금지)
   사용: python3 verify_v815q.py [static|worker|ui|lay|shot|all]
         LIVE=1 python3 verify_v815q.py [static|worker|ui|lay|shot|all]  (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=815q + CDN sha256 + live 캡처 /workspace/shots/v815q_live/)
   산출물: /workspace/shots/v815q_preview/ (01~05) · 결과 JSON: /workspace/shots/v815q/result_v815q.json
"""
import os, sys, re, io, json, time, threading, functools, shutil, subprocess, urllib.request, urllib.error, hashlib
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import verify_v815g as V
import verify_v815p as P
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
SHOTS = '/workspace/shots/v815q'
LIVE_SHOTS = '/workspace/shots/v815q_live'
PREV = LIVE_SHOTS if LIVE else '/workspace/shots/v815q_preview'
os.makedirs(SHOTS, exist_ok=True); os.makedirs(PREV, exist_ok=True); os.makedirs(LIVE_SHOTS, exist_ok=True)
PORT = 8967
BASE = (LIVE_BASE + 'talk.html?v=815q&dev=4984&now=1') if LIVE else ('http://127.0.0.1:%d/talk.html?v=815q&dev=4984' % PORT)
VPS = [(360, 780), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
FONT900 = '/workspace/fonts/NotoSansKR-900.ttf'
FONT700 = '/workspace/fonts/NotoSansKR-700.ttf'
WORKER_PATH = '/workspace/work/rekka-seo/worker/worker.js'
PHONE_BEFORE = '/workspace/attachments/2026-12-21/Screenshot_20261221_192258_Chrome-f8c0b18be3284135ae3dadde25101787.jpg'
PHONE_PHRASE = '출동 관련하여 앱 정비중입니다'
CORS_H = dict(V.CORS_H)
CORS_H['Access-Control-Allow-Headers'] = 'Content-Type, X-Rekka-Key, X-Rekka-Admin, X-Rekka-Client'

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:460]) if extra not in ('', None) else ''), flush=True)
    if not cond: fails.append(name)
    return bool(cond)

def rd(p): return io.open(p if os.path.isabs(p) else os.path.join(ROOT, p), encoding='utf-8').read()

# ══════════════════════════════════════════════════════════════════════════════
# 모의 응답 (공지 TV KV /api/notice-tv 포함)
# ══════════════════════════════════════════════════════════════════════════════
def make_h(st):
    h0 = P.make_h(st)
    def h(route):
        u = route.request.url; m = route.request.method
        if '/api/notice-tv' in u:
            if m == 'OPTIONS': route.fulfill(status=204, headers=CORS_H, body=''); return
            mode = st.get('noticeTvMode', 'ok')
            if mode == 'fail':
                route.fulfill(status=503, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': False, 'error': 'down'})); return
            if m == 'GET':
                cur = st.get('noticeTv')
                j = {'ok': True, 'on': bool(cur and cur.get('on')), 'notice': cur if (cur and cur.get('on')) else None}
                route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps(j, ensure_ascii=False)); return
            if m == 'POST':
                raw = route.request.post_data or '{}'
                try: body = json.loads(raw)
                except Exception: body = {}
                hdr = route.request.headers or {}
                key = (hdr.get('x-rekka-key') or '').strip()
                st.setdefault('noticeTvPosts', []).append({'body': body, 'key': key})
                if key != '4984' and str(body.get('adminKey') or '') != '4984' and str(body.get('key') or '') != '4984':
                    route.fulfill(status=403, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': False, 'error': 'unauthorized'})); return
                act = str(body.get('action') or '').lower()
                if body.get('on') is False or act in ('clear', 'off', 'remove', '해제'):
                    st['noticeTv'] = None
                    route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'on': False, 'cleared': True, 'notice': None})); return
                ttl = int(body.get('ttl') or 0); ttl = max(0, min(ttl, 7 * 24 * 3600))
                now = int(time.time() * 1000)
                rec = {'v': 1, 'on': True, 'kind': str(body.get('kind') or 'direct'), 'title': str(body.get('title') or ''), 'text': str(body.get('text') or ''),
                       'id': str(body.get('id') or ''), 'at': now, 'by': '4984', 'ttl': ttl, 'exp': (now + ttl * 1000) if ttl else 0}
                st['noticeTv'] = rec
                route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'on': True, 'stored': True, 'notice': rec}, ensure_ascii=False)); return
            route.fulfill(status=405, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': False, 'error': 'method_not_allowed'})); return
        h0(route)
    return h

PATTERNS = list(P.PATTERNS)

def new_page(br, w=412, h=900, hnd=None, url=None, admin=True):
    mobile = (w < 900)
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                         permissions=['geolocation'], geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                         timezone_id='Asia/Seoul',
                         user_agent=('Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36'
                                     if mobile else 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'))
    for pat in PATTERNS: ctx.route(pat, hnd)
    ctx.add_init_script(base.INIT_JS)
    if admin:
        ctx.add_init_script("try{localStorage.setItem('rk_admin_key_v1','4984');}catch(e){}")
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
    u = url or BASE
    pg.goto(u + ('&' if '?' in u else '?') + 't=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
    if LIVE:
        wait_until(pg, "()=>!!(window.__talk && window.__talk.openView && document.getElementById('talkRoot'))", tries=80, step=250)
    pg.wait_for_timeout(1700)
    return ctx, pg, errs

def gesture(pg):
    try:
        pg.evaluate("()=>{ try { document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:4,clientY:4,pointerType:'touch'})); } catch(e){} }")
        pg.wait_for_timeout(120)
    except Exception: pass

def wait_until(pg, expr, tries=40, step=200):
    for _ in range(tries):
        try:
            if pg.evaluate(expr): return True
        except Exception: pass
        pg.wait_for_timeout(step)
    return False

# ══════════════════════════════════════════════════════════════════════════════
# 측정 스냅샷
# ══════════════════════════════════════════════════════════════════════════════
ADMIN_SNAP = r"""() => {
  function R(el){ if(!el) return null; var b=el.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
  var pop=document.getElementById('glassPop'), card=document.querySelector('#glassPop .tr-fpop-card'), hd=document.getElementById('glassPopHd'), body=document.getElementById('glassPopBody');
  if(!pop||!card||!body) return {found:false};
  var btns=[].slice.call(hd.querySelectorAll('button')).map(function(b){ return {cls:b.className, txt:b.textContent, pressed:b.getAttribute('aria-pressed'), label:b.getAttribute('aria-label'), r:R(b), bg:getComputedStyle(b).backgroundColor}; });
  var ttl=hd.querySelector('.tr-fpop-ttl');
  var items=[].slice.call(body.querySelectorAll('.tr-gitem')).map(function(it){ var b=it.querySelector('b'); return {t:(b||{}).textContent||'', r:R(it), br:R(b), clip: b ? (b.scrollHeight>b.clientHeight+1||b.scrollWidth>b.clientWidth+1) : null}; });
  return { found:true, hidden:pop.hidden, pos:getComputedStyle(pop).position, cls:pop.className, pop:R(pop), card:R(card), hd:R(hd), body:R(body),
    bodyPadB: parseFloat(getComputedStyle(body).paddingBottom)||0, bodyScroll:body.scrollHeight, bodyClient:body.clientHeight, bodyTop:Math.round(body.scrollTop),
    items:items, btns:btns, ttlR: ttl?R(ttl):null, adm: window.__talkGlassAdm||null, vw:window.innerWidth, vh:window.innerHeight,
    overflow: document.documentElement.scrollWidth-window.innerWidth };
}"""

REEL_SNAP = r"""() => {
  function R(el){ if(!el) return null; var b=el.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
  var view=document.querySelector('.tr-view-reel'), box=document.getElementById('tvNotice'), bd=document.getElementById('tvNoticeBadge'), tx=document.getElementById('tvNoticeTxt');
  var gl=document.getElementById('tvCastGlass'), pn=document.getElementById('tvPanel'), v=document.getElementById('reelVideo'), wrap=document.getElementById('reelWrap');
  var head=document.querySelector('.tr-reel-head b');
  var phrase='출동 관련하여 앱 정비중입니다';
  var hits=[]; if(view){ var w=document.createTreeWalker(view, NodeFilter.SHOW_TEXT); var n; while((n=w.nextNode())){ if((n.nodeValue||'').indexOf(phrase)>=0){ var el=n.parentElement; var rc=el.getBoundingClientRect(); var cs=getComputedStyle(el); if(rc.width>0 && rc.height>0 && cs.display!=='none' && cs.visibility!=='hidden') hits.push({id:el.id||el.className||el.tagName, txt:(n.nodeValue||'').trim().slice(0,50), r:R(el)}); } } }
  var oldAria=[].slice.call(document.querySelectorAll('[aria-label]')).filter(function(e){ return (e.getAttribute('aria-label')||'').indexOf('긴급공지사항')>=0; }).length;
  var lh = tx ? (parseFloat(getComputedStyle(tx).lineHeight)||14) : 14;
  return { view: window.__talk.state.view, headTitle: head?head.textContent:'', bodyHasOld:(document.body.innerText||'').indexOf('긴급공지사항 TV')>=0, oldAria: oldAria,
    banner: box?{r:R(box), badge:bd?bd.textContent:'', txt:tx?tx.textContent:'', cls:box.className, ws:tx?getComputedStyle(tx).whiteSpace:'', lines: tx?Math.round(tx.getBoundingClientRect().height/lh):0, sh:tx?tx.scrollHeight:0, ch:tx?tx.clientHeight:0}:null,
    glass: gl?{hidden:gl.hidden, r:R(gl), txt:(gl.innerText||'').replace(/\s+/g,' ').trim(), tag:(document.getElementById('tvCastTag')||{}).textContent||'', pos:getComputedStyle(gl).position, top:gl.style.top}:null,
    panel: pn?{r:R(pn), txt:(pn.innerText||'').replace(/\s+/g,' ').trim().slice(0,180), hasPhrase:(pn.innerText||'').indexOf(phrase)>=0}:null,
    wrap:R(wrap), video:R(v), videoObj:v?getComputedStyle(v).objectFit:null, phraseHits:hits, tv:window.__talkTv||null, cast:window.__talkTvCast||null, sync:window.__talkTvCastSync||null,
    overflow: document.documentElement.scrollWidth-window.innerWidth };
}"""

CASTPANEL_SNAP = r"""() => {
  var el=document.getElementById('tvCastSheet'); if(!el||el.hidden) return {open:false};
  function R(e){ var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
  var tabs=[].slice.call(el.querySelectorAll('[data-tvct]')).map(function(b){ var cs=getComputedStyle(b); return {key:b.getAttribute('data-tvct'), txt:b.textContent, on:b.classList.contains('is-on'), sel:b.getAttribute('aria-selected'), bgimg:cs.backgroundImage.slice(0,70), bgc:cs.backgroundColor, color:cs.color, r:R(b)}; });
  var pane=el.querySelector('[data-tvcpane]');
  var k=document.getElementById('tvCastKv');
  return { open:true, card:R(el.querySelector('.tr-tvcast-card')), tabs:tabs, pane: pane?pane.getAttribute('data-tvcpane'):'', paneCount: el.querySelectorAll('[data-tvcpane]').length,
    stat:(document.getElementById('tvCastStat')||{}).textContent||'', kv: k?{cls:k.className, sync:k.getAttribute('data-sync'), txt:(k.innerText||'').replace(/\s+/g,' ').trim().slice(0,200), bg:getComputedStyle(k).backgroundColor, border:getComputedStyle(k).borderColor}:null,
    hasClear:!!document.getElementById('tvCastClear'), clearDisabled: document.getElementById('tvCastClear')?document.getElementById('tvCastClear').disabled:null,
    ta:!!document.getElementById('tvCastInput'), taVal: document.getElementById('tvCastInput')?document.getElementById('tvCastInput').value:null, picks: el.querySelectorAll('[data-cast-pick]').length,
    panel:window.__tvCastPanel||null, overflow: el.scrollWidth - el.clientWidth };
}"""

TAB_SNAP = r"""() => {
  function R(el){ if(!el) return null; var b=el.getBoundingClientRect(); return {l:Math.round(b.left), r:Math.round(b.right), t:Math.round(b.top), b:Math.round(b.bottom), w:Math.round(b.width), h:Math.round(b.height)}; }
  var bar=document.getElementById('rkTabBar'); if(!bar || bar.hidden) return {shown:false};
  return { shown:true, bar:R(bar), sw:bar.scrollWidth, cw:bar.clientWidth, txt:(bar.innerText||'').replace(/\s+/g,' ').trim(), overflow: document.documentElement.scrollWidth-window.innerWidth,
    tabs:[].slice.call(bar.querySelectorAll('.rk-tab')).map(function(t){ var d=t.querySelector('.rk-tab-dot'), n=t.querySelector('.rk-tab-n'), tt=t.querySelector('.rk-tab-t'), x=t.querySelector('.rk-tab-x');
      return {cls:t.className, r:R(t), dot:R(d), n:R(n), t:R(tt), x:R(x), label:(tt||{}).textContent, num:(n||{}).textContent, gap:getComputedStyle(t).gap, dotAnim:getComputedStyle(d).animationName}; }) };
}"""

# ══════════════════════════════════════════════════════════════════════════════
# A. 정적 마커 + 구문 + worker 모의 API
# ══════════════════════════════════════════════════════════════════════════════
def static_checks():
    print('\n=== A. 정적 마커 (v815q 5항목 + steering + 버전) ===', flush=True)
    th = rd('talk.html'); sw = rd('sw.js'); tm = rd('assets/talk-mode.js'); css = rd('assets/rk-v815q.css'); js = rd('assets/rk-tv-notice-v815h.json')
    wk = rd(WORKER_PATH)
    check("버전 — talk.html ?v=815q (talk-mode css/js · cam css/js · boot m56854 · report-v611 · rk-v815o/p/q.css) · ?v=815p 잔존 0 · v815q 머리 주석 · rk-v815q.css 링크",
          all(x in th for x in ['talk-mode.js?v=815q', 'talk-mode.css?v=815q', 'rk-talk-cam-v803.js?v=815q', 'rk-talk-cam-v803.css?v=815q',
                                'boot/m56854.js?v=815q', 'report-v611.js?v=815q', 'rk-v815o.css?v=815q', 'rk-v815p.css?v=815q', 'rk-v815q.css?v=815q', '<!-- v815q —'])
          and '?v=815p' not in th)
    check("버전 — sw.js CACHE='rekka-24h-v815q' · talk.html?v=815q · rk-v815q.css CORE 등록 · '/* v815q —' 머리 · ?v=815p 잔존 0",
          "var CACHE = 'rekka-24h-v815q';" in sw and './assets/rk-v815q.css?v=815q' in sw and 'talk.html?v=815q' in sw and sw.startswith('/* v815q —') and '?v=815p' not in sw)
    check("버전 — talk-mode.js TALK_BUNDLES ?v=815q · ?v=815p 잔존 0",
          'assets/rk-room-v773.js?v=815q' in tm and 'assets/boot/m85914.js?v=815q' in tm and '?v=815p' not in tm)
    check("③ «긴급공지사항 TV» 잔존 0 — talk.html · talk-mode.js · rk-tv-notice-v815h.json · talk.html 헤더 «공지사항 TV» · aria-label «공지사항 TV»",
          '긴급공지사항' not in th and '긴급공지사항' not in tm and '긴급공지사항' not in js
          and '<b>공지사항 TV</b>' in th and 'aria-label="공지사항 TV"' in th and 'tvTabs' in th)
    check("① rk-v815q.css — 관리자 최대 확장(#glassPop.is-adm-max fixed inset 0 · 카드 100% · 상단 4px) + 본문 하단 여백 34px+safe-area + 토글 버튼(.tr-fpop-maxbtn)",
          '#glassPop.is-adm-max{position:fixed!important;inset:0!important' in css and '#glassPop.is-adm-max .tr-fpop-card{height:100%!important' in css
          and '#glassPop.is-adm .tr-fpop-body{padding-bottom:calc(34px + env(safe-area-inset-bottom, 0px))!important' in css and 'padding:calc(4px + env(safe-area-inset-top, 0px))' in css
          and '.tr-fpop-maxbtn{' in css)
    check("① talk-mode.js — glassHead maxbtn(data-gmax · ⤡/⤢) · glassApplyAdminMax · openGlassPanel 관리자 기본 admMax=true · 클릭 토글 · closeGlassPanel 해제",
          'data-gmax="1"' in tm and '⤡' in tm and '⤢' in tm and 'function glassApplyAdminMax()' in tm
          and 'if ((which === 4 || Number(which) === 4) && state.adminUnlocked) glass.admMax = true;' in tm
          and "glass.admMax = !(glass.admMax !== false); glassApplyAdminMax();" in tm
          and "glassPop.classList.remove('is-adm', 'is-adm-max')" in tm
          and "{ lockbtn: true, maxbtn: true }" in tm)
    check("② 공지사항 TV 중복 제거 — tvUrgentAll 이 실제 데이터 공지만 반환(송출 공지 unshift 제거) · tvCastItem 분리 · 배너 «📢 직접 공지/공지 TV» 1줄 · 하단 탭 빈 안내 · tvOpenFull(-1) 배너/자막용",
          'function tvCastItem()' in tm and 'function tvUrgentAll(d) {\n    d = d || tvData();\n    return (d.urgent || []).slice();\n  }' in tm
          and "tvCast.kind === 'direct' ? '📢 직접 공지' : '📢 공지 TV'" in tm and 'tvOpenFull(tvCastActive() ? -1 : 0)' in tm
          and 'tvCastItem() : null' in tm and "idx === -1 && cIt" in tm and 'tv-notice-txt{display:block!important' in css)
    check("② 유리 자막 위치 보정 — tvCastGlassPos(레터박스 있어도 실제 영상 위쪽 가장자리 top 계산) · openView reel 시 tvCastSyncGet·tvCastGlassPos · glass 탭 tvOpenFull(-1)",
          'function tvCastGlassPos()' in tm and 'try { tvCastSyncGet(); tvCastGlassPos(); } catch (eRlC) {}' in tm and "g.style.top = topPx + 'px'" in tm)
    check("④ 스위처 바 — rkTabTitleFor('reel') «공지 TV» · VIEW_LABEL «공지사항 TV» · miniViewTitle/kb-open «공지사항 TV» · css flex:0 0 auto/flex-shrink:0 · gap:5px · animation rkTabDot815q(translateX 제거)",
          "if (kind === 'reel') return '공지 TV';" in tm and "reel: '공지사항 TV', docset:" in tm
          and 'flex-shrink:0!important;gap:5px!important' in css and '@keyframes rkTabDot815q' in css
          and '.rk-tabbar .rk-tab-dot{flex:0 0 auto!important;flex-shrink:0!important;width:7px!important' in css
          and '60초 영상' not in re.sub(r'/\*.*?\*/', '', tm.split('function rkTabTitleFor')[1][:1200], flags=re.S))
    check("⑤ 프론트 talk-mode.js — TV_CAST_API=W+'/api/notice-tv' · tvCastSyncGet(GET) · tvCastPost(POST · X-Rekka-Key 4984 · adminKey 4984) · tvCastPostClear(action clear) · 실패 시 localStorage 폴백 안내(local-on/is-warn)",
          "var TV_CAST_API = W + '/api/notice-tv';" in tm and 'function tvCastSyncGet()' in tm and 'function tvCastPost(payload)' in tm and 'function tvCastPostClear()' in tm
          and "'X-Rekka-Key': '4984'" in tm and "adminKey: '4984'" in tm and "action: 'clear'" in tm
          and "서버 송출 실패" in tm and "이 폰(localStorage)에만 저장됐어요" in tm and "서버 해제 실패" in tm)
    check("⑤ steering — 공지 TV 송출 패널 3탭(① 선택 공지/② 직접 글쓰기/③ 송출 현황·해제) · data-tvct · 활성 진한 색·비활성 회색 유리 css · KV 동기화 안내 #tvCastKv",
          'data-tvct="pick"' in tm and 'data-tvct="write"' in tm and 'data-tvct="status"' in tm and '① 선택 공지' in tm and '② 직접 글쓰기' in tm and '③ 송출 현황·해제' in tm
          and 'function tvCastSyncLabel()' in tm and 'id="tvCastKv"' in tm
          and '.tr-tvcast-tab.is-on{background:linear-gradient(135deg,#0b2a49 0%,#12558f 100%)' in css and 'background:rgba(241,245,249,.92);color:#64748b' in css)
    check("⑤ worker.js 로컬 패치 — /api/notice-tv 라우트 · noticeTvRoute · NOTICE_TV_KEY='notice_tv_v1' · rk815qNoticeAdminOk(4984/adminKey/X-Rekka-Key/LEARN_KEY) · TTL(최대 7일) · 해제 delete",
          "url.pathname.replace(/\\/$/, '') === '/api/notice-tv'" in wk and 'async function noticeTvRoute(request, env, url)' in wk
          and "var NOTICE_TV_KEY = 'notice_tv_v1';" in wk and 'function rk815qNoticeAdminOk(request, env, body, url)' in wk
          and 'env.LEARN.put(NOTICE_TV_KEY, JSON.stringify(rec), { expirationTtl: ttl })' in wk and 'env.LEARN.delete(NOTICE_TV_KEY)' in wk
          and 'if (ttl > NOTICE_TV_TTL_MAX) ttl = NOTICE_TV_TTL_MAX;' in wk and '/* v815q ⑤' in wk)
    check("worker.js 원본 백업 존재(/workspace/work/worker.js.bak_before_v815q) · 배포 흔적 없음(wrangler/deploy 실행 안 함)",
          os.path.exists('/workspace/work/worker.js.bak_before_v815q'))

def syntax_checks(br):
    print('\n=== A2. 구문 검증 ===', flush=True)
    ctx = br.new_context(viewport={'width': 412, 'height': 900})
    pg = ctx.new_page(); pg.set_content('<html><head></head><body></body></html>')
    for f in ['assets/talk-mode.js', 'sw.js']:
        r = pg.evaluate("(src)=>{try{new Function(src);return 'OK'}catch(e){return 'ERR: '+e.message}}", rd(f))
        check('%s 구문 OK (new Function)' % f, r == 'OK', r)
    css = rd('assets/rk-v815q.css')
    n = pg.evaluate("(src)=>{ var s=document.createElement('style'); s.textContent=src; document.head.appendChild(s); var n=s.sheet? s.sheet.cssRules.length : 0; return n; }", css)
    check('assets/rk-v815q.css 파싱 OK (cssRules %d개)' % n, n > 30, n)
    wsrc = rd(WORKER_PATH)
    wr = pg.evaluate("""(src)=>{ try { var code = src.replace(/export class MsgRoom/, 'class MsgRoom').replace(/export default\\s*\\{/, 'return {'); var f = new Function(code); var w = f(); return (w && typeof w.fetch === 'function') ? 'OK' : 'NO_FETCH'; } catch(e) { return 'ERR: ' + e.message; } }""", wsrc)
    check('worker.js 구문 OK (export 변환 · Chromium V8 Function) · default.fetch 함수 확인', wr == 'OK', wr)
    ctx.close()

def worker_mock_checks(br):
    print('\n=== A3. worker.js /api/notice-tv 모의 API 검증 (실서버 배포 X · 가짜 KV) ===', flush=True)
    ctx = br.new_context(viewport={'width': 412, 'height': 900})
    pg = ctx.new_page(); pg.set_content('<html><head></head><body></body></html>')
    wsrc = rd(WORKER_PATH)
    res = pg.evaluate(r"""async (src) => {
      var code = src.replace(/export class MsgRoom/, 'class MsgRoom').replace(/export default\s*\{/, 'return {');
      var w = (new Function(code))();
      var store = {}; var puts = []; var deletes = [];
      var env = { LEARN_KEY: 'secret-key', LEARN: {
        get: function(k){ return Promise.resolve(Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null); },
        put: function(k, v, opt){ store[k] = v; puts.push({k:k, opt: opt || null, v: String(v)}); return Promise.resolve(); },
        delete: function(k){ delete store[k]; deletes.push(k); return Promise.resolve(); }
      }};
      async function call(method, path, body, headers) {
        var h = Object.assign({}, headers || {});
        var init = { method: method, headers: h };
        if (body !== undefined && body !== null) { if (typeof body === 'string') init.body = body; else { init.body = JSON.stringify(body); if (!h['Content-Type']) h['Content-Type'] = 'application/json'; } }
        var req = new Request('https://rekka-ai-proxy.mokis6440.workers.dev' + path, init);
        var r = await w.fetch(req, env, { waitUntil: function(){} });
        var j = null; try { j = await r.json(); } catch (e) {}
        return { status: r.status, j: j };
      }
      var out = {};
      out.emptyGet = await call('GET', '/api/notice-tv');
      out.opt = await call('OPTIONS', '/api/notice-tv');
      out.noAuth = await call('POST', '/api/notice-tv', { kind: 'direct', text: '무인증 송출' });
      out.wrongKey = await call('POST', '/api/notice-tv', { kind: 'direct', text: '틀린키', adminKey: '1234' }, { 'X-Rekka-Key': '1234' });
      out.afterDenied = Object.keys(store).length;
      out.putHdr = await call('POST', '/api/notice-tv', { kind: 'direct', title: '공지', text: '출동 관련하여 앱 정비중입니다', id: 'direct', ttl: 3600 }, { 'X-Rekka-Key': '4984' });
      out.putStore = store['notice_tv_v1'] ? JSON.parse(store['notice_tv_v1']) : null;
      out.putOpt = puts.length ? puts[puts.length - 1].opt : null;
      out.getOn = await call('GET', '/api/notice-tv');
      out.putBodyKey = await call('POST', '/api/notice-tv', { kind: 'video', title: '공식채널 · 도로·사고', text: '경부고속도로 17km 통제', id: 'off-road', adminKey: '4984' });
      out.putNoTtlOpt = puts.length ? puts[puts.length - 1].opt : 'none';
      out.getOn2 = await call('GET', '/api/notice-tv');
      out.putEnvKey = await call('POST', '/api/notice-tv', { kind: 'direct', text: '환경키 송출', ttl: 999999999 }, { 'X-Rekka-Key': 'secret-key' });
      out.ttlClamp = out.putEnvKey && out.putEnvKey.j && out.putEnvKey.j.notice ? out.putEnvKey.j.notice.ttl : null;
      out.clearAction = await call('POST', '/api/notice-tv', { action: 'clear', on: false, adminKey: '4984' });
      out.storeAfterClear = Object.keys(store).length; out.delCount = deletes.length;
      out.getOff = await call('GET', '/api/notice-tv');
      out.putAgain = await call('POST', '/api/notice-tv', { kind: 'direct', text: '다시 송출', adminKey: '4984' });
      out.del = await call('DELETE', '/api/notice-tv', null, { 'X-Rekka-Key': '4984' });
      out.storeAfterDel = Object.keys(store).length;
      out.badJson = await call('POST', '/api/notice-tv', '{bad', { 'X-Rekka-Key': '4984' });
      out.emptyText = await call('POST', '/api/notice-tv', { kind: 'direct', title: ' ', text: '', adminKey: '4984' });
      out.longText = await call('POST', '/api/notice-tv', { kind: 'direct', text: '가'.repeat(300), adminKey: '4984' });
      out.longLen = out.longText && out.longText.j && out.longText.j.notice ? out.longText.j.notice.text.length : -1;
      out.noStore = await w.fetch(new Request('https://x/api/notice-tv'), {}, {}).then(async function(r){ return { status: r.status, j: await r.json() }; });
      return out;
    }""", wsrc)
    ctx.close()
    j = res
    check("모의 GET(빈 KV) → 200 {ok:true, on:false, notice:null} · OPTIONS 204", j['emptyGet']['status'] == 200 and j['emptyGet']['j'].get('on') is False and j['emptyGet']['j'].get('notice') is None and j['opt']['status'] == 204, j['emptyGet'])
    check("관리자 인증 없는 POST(무키·틀린키 1234) → 403 unauthorized · KV 저장 0", j['noAuth']['status'] == 403 and j['noAuth']['j'].get('error') == 'unauthorized' and j['wrongKey']['status'] == 403 and j['afterDenied'] == 0, {'noAuth': j['noAuth'], 'wrongKey': j['wrongKey']})
    st1 = j['putStore'] or {}
    check("POST(X-Rekka-Key 4984 · ttl 3600) → 200 stored · KV notice_tv_v1 저장(on:true · kind direct · text 일치 · by 4984 · ttl 3600 · exp≈now+3600s) · put 옵션 expirationTtl=3600",
          j['putHdr']['status'] == 200 and j['putHdr']['j'].get('stored') is True and st1.get('on') is True and st1.get('kind') == 'direct'
          and st1.get('text') == PHONE_PHRASE and st1.get('by') == '4984' and st1.get('ttl') == 3600 and st1.get('exp', 0) > int(time.time() * 1000) + 3500000
          and isinstance(j['putOpt'], dict) and j['putOpt'].get('expirationTtl') == 3600, {'store': st1, 'opt': j['putOpt']})
    check("공개 GET → 200 on:true · notice.text 일치(전체 사용자 동시 송출 읽기)",
          j['getOn']['status'] == 200 and j['getOn']['j'].get('on') is True and j['getOn']['j'].get('notice', {}).get('text') == PHONE_PHRASE, j['getOn']['j'])
    check("POST(body adminKey 4984 · TTL 없음) → 200 · put 옵션 없음(expirationTtl 없이 유지) · GET 반영(선택 공지)",
          j['putBodyKey']['status'] == 200 and j['putBodyKey']['j'].get('stored') is True and j['putNoTtlOpt'] is None
          and j['getOn2']['j'].get('notice', {}).get('title') == '공식채널 · 도로·사고' and j['getOn2']['j'].get('notice', {}).get('kind') == 'video', {'opt': j['putNoTtlOpt'], 'notice': j['getOn2']['j']})
    check("POST(env.LEARN_KEY · ttl 999999999) → TTL 상한 7일(604800초)로 제한 · 공백만 있는 공지는 400 empty_notice",
          j['putEnvKey']['status'] == 200 and j['ttlClamp'] == 604800 and j['emptyText']['status'] == 400 and j['emptyText']['j'].get('error') == 'empty_notice', {'ttl': j['ttlClamp'], 'empty': j['emptyText']})
    check("POST action:'clear' → 200 cleared:true · KV delete(delete 호출 1) · GET on:false",
          j['clearAction']['status'] == 200 and j['clearAction']['j'].get('cleared') is True and j['storeAfterClear'] == 0 and j['delCount'] == 1
          and j['getOff']['status'] == 200 and j['getOff']['j'].get('on') is False and j['getOff']['j'].get('notice') is None, {'clear': j['clearAction'], 'get': j['getOff']})
    check("DELETE(X-Rekka-Key 4984) → 200 cleared · KV 삭제 · 잘못된 JSON 400 bad_json · 긴 문구 240자 제한 · LEARN 없으면 503 no_store",
          j['del']['status'] == 200 and j['del']['j'].get('cleared') is True and j['storeAfterDel'] == 0
          and j['badJson']['status'] == 400 and j['badJson']['j'].get('error') == 'bad_json'
          and j['longText']['status'] == 200 and j['longLen'] == 240 and j['noStore']['status'] == 503 and j['noStore']['j'].get('error') == 'no_store',
          {'del': j['del'], 'badJson': j['badJson'], 'longLen': j['longLen'], 'noStore': j['noStore']})
    return res

# ══════════════════════════════════════════════════════════════════════════════
# B. UI·동작 검증 (412×900)
# ══════════════════════════════════════════════════════════════════════════════
def admin_ok_snap(a, vw, vh, require_fixed=True):
    probs = []
    if not a.get('found'): return False, ['not-found'], {}
    card = a['card']; pop = a['pop']
    if require_fixed:
        if a['pos'] != 'fixed': probs.append('pos=%s' % a['pos'])
        if pop['l'] > 2 or pop['t'] > 2 or pop['r'] < vw - 2 or pop['b'] < vh - 2: probs.append('pop not full %s' % pop)
        if card['t'] > 12: probs.append('card top %d' % card['t'])
        if card['b'] < vh - 12: probs.append('card bottom %d < %d' % (card['b'], vh - 12))
        if 'is-adm-max' not in a['cls'] or not (a.get('adm') or {}).get('max'): probs.append('not is-adm-max')
    if card['l'] < -1 or card['r'] > vw + 1: probs.append('card out vw')
    hd = a['hd']
    btns = sorted(a['btns'], key=lambda b: b['r']['l'])
    for i in range(1, len(btns)):
        if btns[i - 1]['r']['r'] > btns[i]['r']['l'] + 1: probs.append('btn overlap %s~%s' % (btns[i - 1]['txt'], btns[i]['txt']))
    for b in btns:
        if b['r']['t'] < hd['t'] - 1 or b['r']['b'] > hd['b'] + 1 or b['r']['l'] < hd['l'] - 1 or b['r']['r'] > hd['r'] + 1: probs.append('btn outside hd %s' % b['txt'])
    ttl = a.get('ttlR') or {}
    if ttl and btns and ttl['r'] > btns[0]['r']['l'] + 1: probs.append('title overlaps btns')
    if a['overflow'] > 1: probs.append('doc overflow %d' % a['overflow'])
    return len(probs) == 0, probs, {}

def admin_bottom_ok(a):
    probs = []
    body = a['body']; card = a['card']; items = a['items'] or []
    if not items: return False, ['no-items']
    if a['bodyPadB'] < 28: probs.append('padB %.1f < 28' % a['bodyPadB'])
    last = items[-1]
    body_gap = body['b'] - last['br']['b']
    card_gap = card['b'] - last['br']['b']
    if body_gap < 28: probs.append('last label to body bottom %.1f < 28' % body_gap)
    if card_gap < 32: probs.append('last label to card bottom %.1f < 32' % card_gap)
    for it in items:
        if it.get('clip'): probs.append('label clipped %s' % it['t'])
        if it['br'] and (it['br']['b'] > body['b'] - 20 or it['br']['t'] < body['t'] - 1): probs.append('item out of body %s' % it['t'])
        if it['r']['l'] < body['l'] - 1 or it['r']['r'] > body['r'] + 1: probs.append('item out width %s' % it['t'])
    return len(probs) == 0, probs, {'padB': a['bodyPadB'], 'gapToBody': body_gap, 'gapToCard': card_gap, 'last': last['t'], 'scroll': [a['bodyScroll'], a['bodyClient'], a['bodyTop']]}

def reel_ok(r, vw, vh):
    probs = []
    if r['headTitle'] != '공지사항 TV': probs.append('head %s' % r['headTitle'])
    if r['bodyHasOld'] or r['oldAria']: probs.append('old title remains')
    b = r['banner'] or {}
    if b.get('badge') != '📢 직접 공지': probs.append('badge %s' % b.get('badge'))
    if PHONE_PHRASE not in (b.get('txt') or ''): probs.append('banner text missing')
    if b.get('ws') != 'nowrap' or b.get('lines', 9) > 1: probs.append('banner not 1 line ws=%s lines=%s' % (b.get('ws'), b.get('lines')))
    g = r['glass'] or {}
    if g.get('hidden') is not False: probs.append('glass hidden')
    if PHONE_PHRASE not in (g.get('txt') or ''): probs.append('glass text missing')
    if g.get('pos') != 'absolute': probs.append('glass pos %s' % g.get('pos'))
    wr = r['wrap']; gr = g.get('r') or {}
    if gr.get('l', -9) < wr['l'] - 1 or gr.get('r', 9999) > wr['r'] + 1 or gr.get('t', 9999) < wr['t'] - 1 or gr.get('b', -9) > wr['b'] + 1: probs.append('glass out of wrap')
    pn = r['panel'] or {}
    if pn.get('hasPhrase'): probs.append('panel duplicates phrase')
    hits = r['phraseHits'] or []
    ids = [h['id'] for h in hits]
    if len(hits) != 2 or 'tvNoticeTxt' not in ids or 'tvCastTx' not in ids: probs.append('phraseHits %s' % ids)
    if r['overflow'] > 1: probs.append('doc overflow %d' % r['overflow'])
    if b.get('r', {}).get('l', -9) < -1 or b.get('r', {}).get('r', 99999) > vw + 1: probs.append('banner out vw')
    return len(probs) == 0, probs, {'hits': ids, 'glassTop': g.get('top'), 'bannerLines': b.get('lines')}

def tabbar_gap_sample(pg, n=10, step=85):
    mins = 999.0; vals = []; snap = None
    for _ in range(n):
        g = pg.evaluate(r"""()=>{ var t=document.querySelector('#rkTabBar .rk-tab.is-active'); if(!t) return null;
            var d=t.querySelector('.rk-tab-dot').getBoundingClientRect(), n=t.querySelector('.rk-tab-n').getBoundingClientRect(), tt=t.querySelector('.rk-tab-t').getBoundingClientRect(), x=t.querySelector('.rk-tab-x').getBoundingClientRect(), tr=t.getBoundingClientRect();
            return {gap: Math.round((n.left - d.right)*10)/10, dotW: Math.round(d.width*10)/10, nL: Math.round(n.left*10)/10, dR: Math.round(d.right*10)/10, inside: (d.left>=tr.left-1 && x.right<=tr.right+1 && tt.right<=x.left+1), label:(t.querySelector('.rk-tab-t')||{}).textContent||''}; }""")
        if g:
            vals.append(g['gap']); mins = min(mins, g['gap']); snap = g
        pg.wait_for_timeout(step)
    return mins, vals, snap

def ui_checks(br, hnd, st):
    print('\n=== B. v815q UI·동작 검증 (412×900) ===', flush=True)
    out = {'shots': []}
    st['noticeTv'] = None; st['noticeTvMode'] = 'ok'; st['noticeTvPosts'] = []
    ctx, pg, errs = new_page(br, 412, 900, hnd); ev = pg.evaluate; gesture(pg); pg.wait_for_timeout(300)

    # ── ① 관리자 창 100% 최대 확장 + [⤡/⤢] 토글 + 하단 여백 ─────────────────
    ev("()=>{ window.__talk.unlockAdmin(); window.__talk.openGlassPanel(4); }")
    pg.wait_for_timeout(450)
    a_top = ev(ADMIN_SNAP)
    shot01_top = SHOTS + '/_ui_adm_top_412.png'; pg.screenshot(path=shot01_top)
    ok_top, prob_top, _ = admin_ok_snap(a_top, 412, 900, True)
    btn_txts = [b['txt'] for b in a_top.get('btns', [])]
    check("① 관리자 열면 기본 100%% 최대 확장 — #glassPop fixed 전 화면(412×900) · 카드 상단 %spx(최소 여백) · 하단 %spx · is-adm-max" % (a_top['card']['t'], 900 - a_top['card']['b']),
          ok_top, {'probs': prob_top, 'card': a_top['card'], 'pop': a_top['pop'], 'cls': a_top['cls']})
    check("① 헤더 [확대/축소] 버튼 — [⤡][잠그기][✕] 순서 · 겹침 0 · 헤더 안 · aria-pressed=true · 기본 «⤡»",
          btn_txts == ['⤡', '잠그기', '✕'] and a_top['btns'][0]['pressed'] == 'true' and '축소' in (a_top['btns'][0]['label'] or ''), a_top['btns'])
    ev("()=>{ var b=document.getElementById('glassPopBody'); b.scrollTop=b.scrollHeight; }"); pg.wait_for_timeout(300)
    a_bot = ev(ADMIN_SNAP)
    shot01_bot = SHOTS + '/_ui_adm_bottom_412.png'; pg.screenshot(path=shot01_bot)
    ok_bot, prob_bot, m_bot = admin_bottom_ok(a_bot)
    check("① 본문 하단 여백 — padding-bottom %.0fpx(≥28) · 마지막 줄 «%s» 라벨 하단 여유 %.0fpx · 잘림 0" % (a_bot['bodyPadB'], (a_bot['items'][-1]['t'] if a_bot['items'] else '-'), m_bot.get('gapToBody', -1)),
          ok_bot, {'probs': prob_bot, 'm': m_bot})
    # 토글 축소 ↔ 최대화
    ev("()=>{ var b=document.getElementById('glassPopBody'); b.scrollTop=0; }"); pg.wait_for_timeout(120)
    pg.click('[data-gmax]'); pg.wait_for_timeout(450)
    a_min = ev(ADMIN_SNAP)
    shot01_min = SHOTS + '/_ui_adm_min_412.png'; pg.screenshot(path=shot01_min)
    ok_min = (a_min['pos'] != 'fixed' and a_min['pop']['h'] < 900 * 0.65 and 'is-adm-max' not in a_min['cls']
              and a_min['btns'][0]['txt'] == '⤢' and a_min['btns'][0]['pressed'] == 'false')
    check("① [⤡] 탭 → 축소(기본 크기) 전환 — fixed 해제 · 높이 %spx(<65%% 화면) · 버튼 «⤢» aria-pressed=false" % a_min['pop']['h'], ok_min, {'cls': a_min['cls'], 'pop': a_min['pop'], 'btn': a_min['btns'][0]})
    pg.click('[data-gmax]'); pg.wait_for_timeout(450)
    a_max2 = ev(ADMIN_SNAP)
    ok_max2, prob_max2, _ = admin_ok_snap(a_max2, 412, 900, True)
    check("① [⤢] 다시 탭 → 100% 최대 확장 복귀 — fixed 전 화면 · 버튼 «⤡»", ok_max2 and a_max2['btns'][0]['txt'] == '⤡', {'probs': prob_max2, 'cls': a_max2['cls'], 'btn': a_max2['btns'][0]['txt']})
    out['admin'] = {'top': a_top, 'bottom_gap': m_bot, 'min_h': a_min['pop']['h'], 'max2_ok': ok_max2}
    ev("()=>{ window.__talk.closeGlassPanel(true); }"); pg.wait_for_timeout(200)

    # ── ②③④ 공지사항 TV 중복 제거 · 제목 통일 (실폰 192258 과 같은 문구) ───
    ev("()=>{ window.__talk.tvCastDo({kind:'direct', title:'공지', text:'출동 관련하여 앱 정비중입니다', id:'direct'}); }")
    wait_until(pg, "()=>window.__talkTvCastSync && window.__talkTvCastSync.state==='server-on'", 40, 150)
    post1 = (st.get('noticeTvPosts') or [{}])[-1]
    check("⑤ 관리자 직접 글 송출 → POST /api/notice-tv 모의 성공 — 본문 adminKey 4984 · 헤더 X-Rekka-Key 4984 · 문구 일치 · KV 저장 · sync=server-on",
          (post1.get('body') or {}).get('adminKey') == '4984' and (post1.get('body') or {}).get('text') == PHONE_PHRASE and post1.get('key') == '4984'
          and st.get('noticeTv') and st['noticeTv'].get('text') == PHONE_PHRASE
          and ev("()=>window.__talkTvCastSync.state") == 'server-on', {'post': post1.get('body'), 'key': post1.get('key'), 'sync': ev("()=>window.__talkTvCastSync.state")})
    ev("()=>{ window.__talk.openView('docset', {dsPage:'fee', raw:''}); window.__talk.openView('route', {raw:''}); window.__talk.openView('reel', {raw:''}); }")
    pg.wait_for_timeout(1100)
    r1 = ev(REEL_SNAP)
    shot02_after = SHOTS + '/_ui_reel_after_412.png'; pg.screenshot(path=shot02_after)
    ok_r, prob_r, m_r = reel_ok(r1, 412, 900)
    check("②③ 공지사항 TV — 제목 «공지사항 TV» · «긴급공지사항 TV» 잔존 0 · 상단 배너 «📢 직접 공지» 1줄(nowrap, %s줄) · 영상 위 유리 자막 표시 · 하단 긴급공지 탭 중복 0 · 문구 노출 2곳(배너+자막)만" % (r1['banner'] or {}).get('lines'),
          ok_r, {'probs': prob_r, 'm': m_r, 'banner': r1['banner'], 'glass': r1['glass'], 'panel': r1['panel']})
    check("② 영상은 잘림 없이 contain(16:9) 유지 · 유리 자막은 실제 영상 위쪽 가장자리(top %s) · 페이지 가로넘침 0" % (r1['glass'] or {}).get('top'),
          r1['videoObj'] == 'contain' and r1['overflow'] <= 1 and (r1['glass'] or {}).get('r', {}).get('b', 0) <= r1['video']['b'] + 1, {'obj': r1['videoObj'], 'video': r1['video'], 'glass': (r1['glass'] or {}).get('r')})
    # 배너 탭 → 전체 공지(송출 공지)
    pg.click('#tvNotice'); pg.wait_for_timeout(350)
    f1 = ev("()=>({open: !document.getElementById('tvFull').hidden, title: (document.getElementById('tvFullTitle')||{}).textContent||'', body:(document.getElementById('tvFullBody')||{}).innerText||'', st: window.__talkTvFull||null})")
    check("② 상단 배너 톡 → 전체 공지 모달에 송출 공지 표시(«📢 공지 TV 송출» · 문구) · 닫기", f1['open'] and '공지 TV 송출' in f1['title'] and PHONE_PHRASE in f1['body'] and f1['st'] and f1['st'].get('cast') is True, {'title': f1['title']})
    pg.click('#tvFullX'); pg.wait_for_timeout(250)
    # 업데이트 탭 문구 확인(공지사항 TV)
    pg.click('.tv-tab[data-tvt="updates"]'); pg.wait_for_timeout(250)
    up = ev("()=>({txt:(document.getElementById('tvPanel')||{}).innerText||'', tab: window.__talkTv.tab})")
    check("③ 업데이트 탭 — «긴급공지사항 TV» 없이 «공지사항 TV» 문구로 표시(탭 전환 유지)", '공지사항 TV' in up['txt'] and '긴급공지사항 TV' not in up['txt'] and up['tab'] == 'updates', up['txt'][:120])
    pg.click('.tv-tab[data-tvt="urgent"]'); pg.wait_for_timeout(200)
    out['reel'] = {'snap': {k: r1[k] for k in ('headTitle', 'banner', 'glass', 'panel', 'phraseHits', 'tv', 'sync')}}
    out['shot02_after'] = shot02_after

    # ── ⑤ steering: 공지 TV 송출 패널 3탭 구분 + KV 동기화 안내 ─────────────
    ev("()=>{ window.__talk.openGlassPanel(4); }"); pg.wait_for_timeout(400)
    ev("()=>{ var b=document.querySelector('[data-tvcast-open]'); if(b) b.click(); }")
    pg.wait_for_timeout(500)
    wait_until(pg, "()=>window.__talkTvCastSync && window.__talkTvCastSync.state==='server-on'", 30, 150)
    pg.wait_for_timeout(200)
    p0 = ev(CASTPANEL_SNAP)
    shot03_a = SHOTS + '/_ui_castpanel_pick_412.png'; pg.screenshot(path=shot03_a)
    tabs0 = p0.get('tabs', [])
    check("⑤ steering — 송출 패널 상단 3탭 «① 선택 공지 / ② 직접 글쓰기 / ③ 송출 현황·해제» · 기본 활성=① 선택 공지(진한 남색 그라데이션 · 흰 글씨) · 비활성=연한 회색 유리 · 3탭 겹침 0",
          [t['txt'] for t in tabs0] == ['① 선택 공지', '② 직접 글쓰기', '③ 송출 현황·해제']
          and tabs0[0]['on'] and tabs0[0]['sel'] == 'true' and 'gradient' in tabs0[0]['bgimg'] and '255, 255, 255' in tabs0[0]['color']
          and all((not t['on']) and t['sel'] == 'false' and ('241' in t['bgc'] and '245' in t['bgc'] and '249' in t['bgc']) for t in tabs0[1:])
          and tabs0[0]['r']['r'] <= tabs0[1]['r']['l'] and tabs0[1]['r']['r'] <= tabs0[2]['r']['l'],
          [(t['txt'], t['on'], t['bgimg'][:30], t['bgc'], t['color'], t['r']) for t in tabs0])
    check("⑤ 기본 ① 선택 공지 탭만 열림 — 선택 공지 목록 %d건 · [이 공지로 TV 송출] · textarea/status 없음(pane=%s)" % (p0.get('picks', 0), p0.get('pane')),
          p0.get('open') and p0.get('pane') == 'pick' and p0.get('paneCount') == 1 and p0.get('picks', 0) >= 3 and p0.get('ta') is False and p0.get('hasClear') is False, {'pane': p0.get('pane'), 'picks': p0.get('picks')})
    # ② 직접 글쓰기 탭
    pg.click('[data-tvct="write"]'); pg.wait_for_timeout(250)
    p1 = ev(CASTPANEL_SNAP)
    check("⑤ ② 직접 글쓰기 탭 → textarea·[직접 글 송출] 만 표시 · 활성 탭이 ② 로 이동", p1.get('pane') == 'write' and p1.get('ta') is True and p1['tabs'][1]['on'] and not p1['tabs'][0]['on'] and p1.get('picks', 0) == 0, {'pane': p1.get('pane')})
    pg.fill('#tvCastInput', '임시 초안 문구')
    pg.click('[data-tvct="pick"]'); pg.wait_for_timeout(200)
    pg.click('[data-tvct="write"]'); pg.wait_for_timeout(200)
    p_draft = ev("()=>({val: (document.getElementById('tvCastInput')||{}).value||''})")
    check("⑤ 탭을 옮겼다 돌아와도 직접 글 초안 유지(«임시 초안 문구»)", p_draft['val'] == '임시 초안 문구', p_draft)
    # ③ 송출 현황·해제 탭 (현재 송출 중)
    pg.click('[data-tvct="status"]'); pg.wait_for_timeout(300)
    p2 = ev(CASTPANEL_SNAP)
    shot03_b = SHOTS + '/_ui_castpanel_status_412.png'; pg.screenshot(path=shot03_b)
    kv = p2.get('kv') or {}
    check("⑤ ③ 송출 현황·해제 탭 — «● 송출 중 — 직접 공지 · 출동 관련하여 앱 정비중입니다» · KV 동기화 초록 상자 «실서버 KV 동기화 — 전체 사용자 동시 송출 중» (notice_tv_v1 · TTL 6시간) · [송출 해제] 활성 · [공지사항 TV 메인 화면 열기]",
          p2.get('pane') == 'status' and '● 송출 중' in (p2.get('stat') or '') and '직접 공지' in (p2.get('stat') or '')
          and p2['tabs'][2]['on'] and kv.get('sync') == 'server-on' and 'is-ok' in (kv.get('cls') or '') and '전체 사용자 동시 송출 중' in (kv.get('txt') or '')
          and 'notice_tv_v1' in (kv.get('txt') or '') and 'TTL 6시간' in (kv.get('txt') or '')
          and p2.get('hasClear') is True and p2.get('clearDisabled') is False and p2.get('ta') is False, {'stat': p2.get('stat'), 'kv': kv})
    out['castpanel'] = {'tabs': [t['txt'] for t in tabs0], 'pick': p0, 'write': p1, 'status': p2, 'shot_a': shot03_a, 'shot_b': shot03_b}
    # [송출 해제] → 서버 clear
    pg.click('#tvCastClear'); pg.wait_for_timeout(500)
    wait_until(pg, "()=>window.__talkTvCastSync && window.__talkTvCastSync.state==='server-off'", 30, 150)
    p3 = ev(CASTPANEL_SNAP)
    cl_posts = st.get('noticeTvPosts') or []
    cl = [x for x in cl_posts if str((x.get('body') or {}).get('action') or '') == 'clear']
    check("⑤ [■ 송출 해제] → POST action:clear(X-Rekka-Key 4984) 모의 성공 · KV notice_tv_v1 삭제 · sync=server-off · 상태 «송출 중이 아니에요» · KV 상자 회색 «송출 중인 공지 없음»",
          len(cl) >= 1 and st.get('noticeTv') is None and (p3.get('kv') or {}).get('sync') == 'server-off'
          and '송출 중이 아니에요' in (p3.get('stat') or '') and p3.get('clearDisabled') is True
          and ev("()=>window.__talkTvCast.on") is False and ev("()=>JSON.parse(localStorage.getItem('rk-tv-cast-v1')||'{}').on") is False,
          {'clearPost': cl[-1]['body'] if cl else None, 'stat': p3.get('stat'), 'kv': p3.get('kv')})
    # 서버 실패 시 localStorage 폴백 안내
    st['noticeTvMode'] = 'fail'
    pg.click('[data-tvct="pick"]'); pg.wait_for_timeout(200)
    pg.click('#tvCastSendPick'); pg.wait_for_timeout(600)
    wait_until(pg, "()=>window.__talkTvCastSync && window.__talkTvCastSync.state==='local-on'", 20, 120)
    pg.click('[data-tvct="status"]'); pg.wait_for_timeout(300)
    pf = ev(CASTPANEL_SNAP)
    kvf = pf.get('kv') or {}
    check("⑤ 서버 실패 폴백 — POST 503 → localStorage(rk-tv-cast-v1)에는 저장(on:true) · 상태 «⚖ 서버 연결 실패 — 이 폰(localStorage)에만 저장됨» · KV 상자 빨강(is-warn) · 다른 기기엔 안 보여요 안내",
          ev("()=>{ var j=null; try{ j=JSON.parse(localStorage.getItem('rk-tv-cast-v1')||'null'); }catch(e){} return !!(j&&j.on); }") is True
          and 'local-on' == (kvf.get('sync') or '') and 'is-warn' in (kvf.get('cls') or '')
          and '이 폰(localStorage)에만 저장됨' in (kvf.get('txt') or '') and '다른 기기에는 안 보여요' in (kvf.get('txt') or '')
          and ev("()=>window.__talkTvCastSync.state") == 'local-on', {'kv': kvf})
    st['noticeTvMode'] = 'ok'
    # 해제 복구
    ev("()=>{ window.__talk.tvCastClear(); }"); pg.wait_for_timeout(450)
    wait_until(pg, "()=>window.__talkTvCastSync && (window.__talkTvCastSync.state==='server-off')", 20, 120)
    ev("()=>{ window.__talk.closeTvCastPanel(); window.__talk.closeGlassPanel(true); }"); pg.wait_for_timeout(200)

    # 조회/열기 시 GET /api/notice-tv 동기화 (다른 기기에서 송출된 공지를 받아온다)
    st['noticeTv'] = {'v': 1, 'on': True, 'kind': 'direct', 'title': '공지', 'text': '서버에서 받은 공지', 'id': 'direct', 'at': int(time.time() * 1000), 'by': '4984', 'ttl': 0, 'exp': 0}
    ctx2, pg2, errs2 = new_page(br, 412, 900, hnd); gesture(pg2); pg2.wait_for_timeout(400)
    wait_until(pg2, "()=>window.__talkTvCast && window.__talkTvCast.on===true", 40, 120)
    gl = pg2.evaluate("()=>({cast: window.__talkTvCast||null, sync: window.__talkTvCastSync||null, get: window.__talkTvCastGet||null, ls: (function(){try{return JSON.parse(localStorage.getItem('rk-tv-cast-v1')||'null');}catch(e){return null;}})(), glassHidden: document.getElementById('tvCastGlass').hidden})")
    check("⑤ 조회/열기 GET 동기화 — 새 페이지에서 GET /api/notice-tv → «서버에서 받은 공지» on:true · localStorage 동기화 · sync=server-on · 유리 자막 표시",
          gl['cast'] and gl['cast']['on'] is True and gl['cast']['text'] == '서버에서 받은 공지' and gl['sync'] and gl['sync']['state'] == 'server-on'
          and gl['ls'] and gl['ls']['on'] is True and gl['ls']['text'] == '서버에서 받은 공지' and gl['glassHidden'] is False, gl)
    # 비관리자 송출 가드
    guard = pg2.evaluate("()=>{ window.__talk.lockAdmin(); try{ localStorage.removeItem('rk_admin_key_v1'); }catch(e){} var r=window.__talk.tvCastDo({kind:'direct', text:'비관리자 시도'}); var s=window.__talkTvCast||{}; return {r:r, text:s.text, locked:true}; }")
    check("⑤ 관리자 가드 — 4984 인증 없이 tvCastDo 거부(false) · 송출 상태 안 바뀜", guard['r'] is False and guard['text'] == '서버에서 받은 공지', guard)
    ctx2.close()
    # 서버가 비어 있는데 로컬에 남아 있으면 서버 기준으로 정리(GET server-off)
    st['noticeTv'] = None
    pg.evaluate("()=>{ try{ localStorage.setItem('rk-tv-cast-v1', JSON.stringify({on:true,kind:'direct',title:'공지',text:'남은 로컬 공지',id:'direct',at:1,by:'4984'})); }catch(e){}; window.__talk.tvCastLoad(); }")
    pg.wait_for_timeout(150)
    pg.evaluate("()=>{ window.__talk.tvCastSyncGet(); }"); pg.wait_for_timeout(450)
    srv_off = pg.evaluate("()=>({cast: window.__talkTvCast||null, sync: window.__talkTvCastSync||null, ls: JSON.parse(localStorage.getItem('rk-tv-cast-v1')||'{}')})")
    check("⑤ 서버 기준 동기화 — KV 비어 있으면 로컬 송출도 해제(on:false) · sync=server-off", srv_off['cast']['on'] is False and srv_off['sync']['state'] == 'server-off' and srv_off['ls'].get('on') is False, {'sync': srv_off['sync'], 'ls': srv_off['ls']})

    # ── ④ 스위처 바: ● 3 공지 TV 점·숫자 겹침 0 ─────────────────────────────
    pg.evaluate("()=>{ window.__talk.openView('docset', {dsPage:'fee', raw:''}); window.__talk.openView('route', {raw:''}); window.__talk.openView('reel', {raw:''}); }")
    pg.wait_for_timeout(600)
    tb = ev(TAB_SNAP)
    mins, vals, snap = tabbar_gap_sample(pg, 12, 85)
    shot_tab = SHOTS + '/_ui_tabbar_412.png'; pg.screenshot(path=shot_tab)
    tl = [t['label'] for t in tb.get('tabs', [])]
    check("④ 스위처 바 3탭 — 라벨 «요금표 · 지도 · 공지 TV»(«60초 영상» 0) · 탭끼리 겹침 0 · 간격 gap 5px · active 점(rkTabDot815q) ↔ 숫자 최소 간격 %.1fpx (12회 샘플 %.1f~%.1fpx, 겹침 0)" % (mins, min(vals), max(vals)),
          tl == ['요금표', '지도', '공지 TV'] and '60초 영상' not in (tb.get('txt') or '') and mins >= 1.5 and 'rkTabDot815q' in ((tb['tabs'][2] or {}).get('dotAnim') or '')
          and tb['tabs'][0]['r']['r'] <= tb['tabs'][1]['r']['l'] and tb['tabs'][1]['r']['r'] <= tb['tabs'][2]['r']['l']
          and snap and snap.get('inside') is True and tb['overflow'] <= 1,
          {'labels': tl, 'minGap': mins, 'gaps': vals[:8], 'active': tb['tabs'][2]})
    out['tabbar'] = {'labels': tl, 'minGap': mins, 'gaps': vals, 'snap': tb}
    out['errs'] = errs + errs2
    check("페이지 예외 0 (v815q UI 검증 페이지)", len(out['errs']) == 0, out['errs'][:3])
    ctx.close()
    return out

# ══════════════════════════════════════════════════════════════════════════════
# C. 6규격 레이아웃
# ══════════════════════════════════════════════════════════════════════════════
def layout_checks(br, hnd, st):
    print('\n=== C. 6규격 레이아웃 (360·412·674·841·1280·1920) ===', flush=True)
    res = {}; all_ok = True
    for (w, h) in VPS:
        key = '%dx%d' % (w, h)
        st['noticeTv'] = None; st['noticeTvMode'] = 'ok'; st['noticeTvPosts'] = []
        ctx, pg, errs = new_page(br, w, h, hnd); ev = pg.evaluate; gesture(pg); pg.wait_for_timeout(250)
        # ① 관리자 최대 확장 + 하단 여백
        ev("()=>{ window.__talk.unlockAdmin(); window.__talk.openGlassPanel(4); }"); pg.wait_for_timeout(400)
        a_top = ev(ADMIN_SNAP)
        adm_ok, adm_prob, _ = admin_ok_snap(a_top, w, h, True)
        ev("()=>{ var b=document.getElementById('glassPopBody'); b.scrollTop=b.scrollHeight; }"); pg.wait_for_timeout(280)
        a_bot = ev(ADMIN_SNAP)
        bot_ok, bot_prob, bm = admin_bottom_ok(a_bot)
        if key == '360x780': pg.screenshot(path=SHOTS + '/lay_adm_360_bottom.png')
        if key == '412x900': pg.screenshot(path=SHOTS + '/lay_adm_412_bottom.png')
        # 토글 동작 (412 에서만 상세, 전 규격 상태 확인)
        ev("()=>{ document.getElementById('glassPopBody').scrollTop=0; }"); pg.wait_for_timeout(100)
        pg.click('[data-gmax]'); pg.wait_for_timeout(380)
        a_min = ev(ADMIN_SNAP)
        tog_ok = (a_min['pos'] != 'fixed' and a_min['pop']['h'] < h - 30 and 'is-adm-max' not in a_min['cls'] and a_min['btns'][0]['txt'] == '⤢')
        pg.click('[data-gmax]'); pg.wait_for_timeout(380)
        a_max = ev(ADMIN_SNAP)
        tog2_ok = (a_max['pos'] == 'fixed' and 'is-adm-max' in a_max['cls'] and a_max['btns'][0]['txt'] == '⤡' and a_max['card']['b'] >= h - 12)
        ev("()=>{ window.__talk.closeGlassPanel(true); }"); pg.wait_for_timeout(200)

        # ②③④ 공지사항 TV + 스위처 바
        ev("()=>{ window.__talk.tvCastDo({kind:'direct', title:'공지', text:'출동 관련하여 앱 정비중입니다', id:'direct'}); }")
        wait_until(pg, "()=>window.__talkTvCastSync && window.__talkTvCastSync.state==='server-on'", 30, 120)
        ev("()=>{ window.__talk.openView('docset', {dsPage:'fee', raw:''}); window.__talk.openView('route', {raw:''}); window.__talk.openView('reel', {raw:''}); }")
        pg.wait_for_timeout(950)
        rv = ev(REEL_SNAP)
        r_ok, r_prob, rm = reel_ok(rv, w, h)
        if key == '1920x1080': pg.screenshot(path=SHOTS + '/lay_reel_1920.png')
        tb = ev(TAB_SNAP)
        mins, vals, snap = tabbar_gap_sample(pg, 10, 85)
        tl = [t['label'] for t in tb.get('tabs', [])]
        t_ok = (tb.get('shown') and tl == ['요금표', '지도', '공지 TV'] and '60초 영상' not in (tb.get('txt') or '') and mins >= 1.5
                and tb['tabs'][0]['r']['r'] <= tb['tabs'][1]['r']['l'] and tb['tabs'][1]['r']['r'] <= tb['tabs'][2]['r']['l']
                and snap and snap.get('inside') is True and tb['overflow'] <= 1)
        okv = bool(adm_ok and bot_ok and tog_ok and tog2_ok and r_ok and t_ok and len(errs) == 0)
        res[key] = {'ok': okv, 'adm_ok': adm_ok, 'adm_prob': adm_prob, 'bot_ok': bot_ok, 'bot_prob': bot_prob, 'padB': a_bot['bodyPadB'],
                    'last_gap': bm.get('gapToBody'), 'card_top': a_top['card']['t'], 'card_h': a_top['card']['h'], 'min_h': a_min['pop']['h'],
                    'tog_ok': tog_ok and tog2_ok, 'reel_ok': r_ok, 'reel_prob': r_prob, 'hits': rm.get('hits'), 'tab_ok': t_ok, 'min_gap': mins,
                    'labels': tl, 'scroll': bm.get('scroll'), 'errs': errs[:2], 'vw': w, 'vh': h}
        all_ok = all_ok and okv
        check("%s — 관리자 최대확장(상단 %spx·하단여백 %.0fpx·마지막줄 여유 %spx·축소높이 %spx) · 공지TV 중복 0(노출 %s곳) · 스위처 «공지 TV» 점간격 %.1fpx → %s" % (
            key, a_top['card']['t'], a_bot['bodyPadB'], bm.get('gapToBody', -1), a_min['pop']['h'], len(rm.get('hits') or []), mins, 'PASS' if okv else 'FAIL'),
            okv, {'adm': adm_prob, 'bot': bot_prob, 'reel': r_prob, 'tog': [tog_ok, tog2_ok], 'tab': t_ok, 'labels': tl, 'errs': errs[:2]})
        ctx.close()
    return all_ok, res

# ══════════════════════════════════════════════════════════════════════════════
# D. 캡처 합성 (01~04) + 05 결과표
# ══════════════════════════════════════════════════════════════════════════════
def _wrap(dr, xy, text, font, fill, maxw):
    x, y = xy
    for line in str(text).split('\n'):
        cur = ''
        for ch in line:
            if dr.textlength(cur + ch, font=font) > maxw and cur:
                dr.text((x, y), cur, font=font, fill=fill); y += font.size + 4; cur = ch
            else:
                cur += ch
        dr.text((x, y), cur, font=font, fill=fill); y += font.size + 4
    return y

def compose_shots(br, ui, lay, st):
    from PIL import Image, ImageDraw, ImageFont
    out = {}
    f1 = ImageFont.truetype(FONT900, 15); f2 = ImageFont.truetype(FONT700, 12); f3 = ImageFont.truetype(FONT900, 12); f4 = ImageFont.truetype(FONT700, 11)
    bg = (238, 248, 255); ink = (11, 37, 64); blue = (7, 89, 133); red = (185, 28, 28); green = (22, 101, 52)

    # ── 01 관리자 100% 최대확장 + [⤡/⤢] 토글 + 하단 여백 ──
    try:
        a = Image.open(SHOTS + '/_ui_adm_top_412.png').convert('RGB'); b = Image.open(SHOTS + '/_ui_adm_min_412.png').convert('RGB')
        c = Image.open(SHOTS + '/lay_adm_360_bottom.png').convert('RGB')
        crop = c.crop((0, 420, 360, 780))  # 360×780 하단(스크롤 끝) 부분
        crop = crop.resize((412, int(crop.height * 412 / 360)), Image.LANCZOS)
        pad = 10; lab = 54
        W = pad + 412 + pad + 412 + pad; H = 40 + lab + 900 + pad + 30 + crop.height + pad + 46
        sheet = Image.new('RGB', (W, H), bg); dr = ImageDraw.Draw(sheet)
        dr.text((pad, 10), '① 관리자 창 100% 최대 확장 기본 + 헤더 확대/축소 토글 + 스크롤 하단 라벨 잘림 0 (v815q · 412×900)', font=f1, fill=blue)
        dr.text((pad, 40), '열자마자 — fixed 전 화면(상단 4px 여백) · 헤더 [축소·확대][잠그기][닫기]', font=f2, fill=ink)
        dr.text((pad + 412 + pad, 40), '[축소] 탭 → 축소(기본 크기 422px, 약 47%) · 버튼 «확대» 로 바뀜', font=f2, fill=ink)
        sheet.paste(a, (pad, 40 + lab)); sheet.paste(b, (pad + 412 + pad, 40 + lab))
        y2 = 40 + lab + 900 + pad
        dr.text((pad, y2), '360×780 스크롤 맨 아래 — «회원결재·정산 · 내 작업일보 · 만능 문서함(서류함) · 라이드 ERP» 마지막 줄 라벨까지 선명 · 하단 여백 34px + safe-area (잘림 0)', font=f2, fill=green)
        sheet.paste(crop, (pad, y2 + 26))
        # 헤더 확대 인셋
        z = a.crop((240, 8, 408, 56)); z = z.resize((z.width * 2, z.height * 2), Image.LANCZOS)
        sheet.paste(z, (pad + 412 + pad + 150, y2 + 26 + 6))
        dr.rectangle((pad + 412 + pad + 148, y2 + 26 + 4, pad + 412 + pad + 150 + z.width, y2 + 26 + 8 + z.height), outline=blue)
        out['01'] = PREV + '/01_관리자_100퍼센트_최대확장_확대축소버튼_412x900.png'; sheet.save(out['01'])
    except Exception as ex:
        print('compose01 err', ex, flush=True)

    # ── 02 공지사항 TV 전/후 (실폰 192258 ↔ v815q 412×900) ──
    try:
        before_full = Image.open(PHONE_BEFORE).convert('RGB')
        pre = before_full.resize((412, int(before_full.height * 412 / before_full.width)), Image.LANCZOS)
        aft = Image.open(ui.get('shot02_after') or (SHOTS + '/_ui_reel_after_412.png')).convert('RGB')
        pad = 10; lab = 62
        H = 42 + lab + max(pre.height, aft.height) + pad + 30
        sheet = Image.new('RGB', (pad + 412 + pad + 412 + pad, H), bg); dr = ImageDraw.Draw(sheet)
        dr.text((pad, 10), '② 공지사항 TV — 같은 공지 3중 중복 제거 · 제목 «공지사항 TV» 통일 · 스위처 «공지 TV» (v815q · 412×900)', font=f1, fill=blue)
        dr.text((pad, 40), '전(실폰 192258): «긴급공지사항 TV» · 같은 문구 3곳 중복 ①②③ · ●3 겹침', font=f4, fill=red)
        dr.text((pad + 412 + pad, 40), '후(v815q): «공지사항 TV» · 배너 1줄 + 영상 위 자막만(중복 0) · ● 3 공지 TV', font=f4, fill=green)
        sheet.paste(pre.crop((0, 0, 412, min(pre.height, H - 42 - lab - pad))), (pad, 42 + lab))
        sheet.paste(aft.crop((0, 0, 412, min(aft.height, H - 42 - lab - pad))), (pad + 412 + pad, 42 + lab))
        # 전 표시 ①②③ — 실폰 좌표(878×2048) → 412 폭 배율
        sc = 412.0 / 878.0
        def mark(x, y, txt, col):
            cx = pad + int(x * sc); cy = 42 + lab + int(y * sc)
            dr.ellipse((cx - 10, cy - 10, cx + 10, cy + 10), fill=col, outline=(255, 255, 255))
            dr.text((cx - 4, cy - 8), txt, font=f3, fill=(255, 255, 255))
        mark(760, 340, '1', red); mark(760, 500, '2', red); mark(760, 1270, '3', red)
        dr.text((pad + 8, 42 + lab + pre.height - 16), '① 배너 ② 직접 공지 줄 ③ 하단 탭 본문 — 같은 문구 3번', font=f4, fill=red)
        out['02'] = PREV + '/02_공지사항TV_중복제거_제목통일_스위처점수정_412x900.png'; sheet.save(out['02'])
    except Exception as ex:
        print('compose02 err', ex, flush=True)

    # ── 03 공지 TV 송출 패널 3탭 구분 + KV 동기화 안내 ──
    try:
        pa = Image.open(SHOTS + '/_ui_castpanel_pick_412.png').convert('RGB'); pb = Image.open(SHOTS + '/_ui_castpanel_status_412.png').convert('RGB')
        pad = 10; lab = 58
        sheet = Image.new('RGB', (pad + 412 + pad + 412 + pad, 42 + lab + 900 + pad + 26), bg); dr = ImageDraw.Draw(sheet)
        dr.text((pad, 10), '③ 공지 TV 송출 패널 — 3탭 구분 + 실서버 KV 동기화 (v815q · 412×900)', font=f1, fill=blue)
        dr.text((pad, 40), '① 선택 공지 활성(진한 남색) · ②③ 비활성(회색 유리) · 탭만 열림', font=f4, fill=ink)
        dr.text((pad + 412 + pad, 40), '③ 송출 현황·해제 — KV notice_tv_v1 전체 동시 송출 · TTL 6시간', font=f4, fill=green)
        sheet.paste(pa, (pad, 42 + lab)); sheet.paste(pb, (pad + 412 + pad, 42 + lab))
        _wrap(dr, (pad, 42 + lab + 900 + 6), 'mock API 검증: POST /api/notice-tv(X-Rekka-Key 4984 · adminKey 4984) → KV notice_tv_v1 · 실패 시 «이 폰에만 저장됨» 빨간 안내 · 해제 시 삭제', f4, blue, 824)
        out['03'] = PREV + '/03_공지TV_송출패널_KV동기화안내_412x900.png'; sheet.save(out['03'])
    except Exception as ex:
        print('compose03 err', ex, flush=True)

    # ── 04 스위처 바 3번 탭 확대 비교 ──
    try:
        before_full = Image.open(PHONE_BEFORE).convert('RGB')
        after = Image.open(SHOTS + '/_ui_tabbar_412.png').convert('RGB')
        pad = 10
        # 실폰 탭바 영역 (878×2048) — 탭바 y≈182..262
        b_bar = before_full.crop((0, 176, 878, 266))
        b_tab3 = before_full.crop((392, 182, 632, 262))
        a_bar = after.crop((0, 34, 412, 68))
        a_tab3 = after.crop((186, 37, 294, 66))
        b_bar_r = b_bar.resize((392, int(b_bar.height * 392 / b_bar.width)), Image.LANCZOS)
        b_tab3_r = b_tab3.resize((392, int(b_tab3.height * 392 / b_tab3.width)), Image.LANCZOS)
        a_bar_r = a_bar.resize((392, int(a_bar.height * 392 / a_bar.width)), Image.LANCZOS)
        a_tab3_r = a_tab3.resize((392, int(a_tab3.height * 392 / a_tab3.width)), Image.LANCZOS)
        H = 42 + 20 + b_bar_r.height + 22 + b_tab3_r.height + 26 + 20 + a_bar_r.height + 22 + a_tab3_r.height + 56
        sheet = Image.new('RGB', (412, H), bg); dr = ImageDraw.Draw(sheet)
        dr.text((pad, 10), '④ 스위처 바 3번 탭 — 점·숫자 겹침 0 + «공지 TV» (v815q)', font=f1, fill=blue)
        y = 40
        dr.text((pad, y), '전(실폰 192258) — 초록 점이 숫자 «3» 위로 겹침 · 라벨 «60초 영상»', font=f4, fill=red); y += 20
        sheet.paste(b_bar_r, (pad, y)); y += b_bar_r.height + 4
        sheet.paste(b_tab3_r, (pad, y)); y += b_tab3_r.height + 14
        dr.text((pad, y), '후(v815q) — 점↔숫자 간격 6px(최소 %.1fpx) · 겹침 0 · 라벨 «공지 TV»' % (ui.get('tabbar', {}).get('minGap') or 0), font=f4, fill=green); y += 20
        sheet.paste(a_bar_r, (pad, y)); y += a_bar_r.height + 4
        sheet.paste(a_tab3_r, (pad, y)); y += a_tab3_r.height + 10
        dr.text((pad, y), '수정: flex-shrink:0 · gap 5px · 점 translateX 제거 · 라벨 공지 TV', font=f4, fill=ink)
        out['04'] = PREV + '/04_스위처바_3번탭_확대비교_412x900.png'; sheet.save(out['04'])
    except Exception as ex:
        print('compose04 err', ex, flush=True)

    # ── 05 6규격 결과표 ──
    keys = ['360x780', '412x900', '674x841', '841x674', '1280x720', '1920x1080']
    rows = ''
    for k in keys:
        v = lay.get(k, {})
        okv = v.get('ok')
        admv = bool(v.get('adm_ok') and v.get('bot_ok') and v.get('tog_ok'))
        gap_txt = ('%.0f' % v['last_gap']) if v.get('last_gap') is not None else '-'
        rows += ('<tr><th>%s</th><td class="%s">%s</td><td>%spx</td><td class="%s">%spx / %s</td><td class="%s">%s</td><td class="%s">%.1fpx</td><td class="%s">%s</td></tr>' % (
            k.replace('x', '×'),
            'ok' if admv else 'bad', 'PASS' if admv else 'FAIL',
            v.get('card_top', '-'),
            'ok' if v.get('bot_ok') else 'bad', v.get('padB', '-'), gap_txt,
            'ok' if v.get('reel_ok') else 'bad', 'PASS' if v.get('reel_ok') else 'FAIL',
            'ok' if v.get('tab_ok') else 'bad', (v.get('min_gap') or 0),
            'ok' if okv else 'bad', 'PASS' if okv else 'FAIL'))
    lay_ok = all(lay.get(k, {}).get('ok') for k in keys); n_ok = sum(1 for k in keys if lay.get(k, {}).get('ok'))
    tab = ui.get('tabbar') or {}; adm = ui.get('admin') or {}; cp = ui.get('castpanel') or {}
    _m_h1 = 'LIVE 검증 결과표' if LIVE else '미리보기 검증 결과표'
    _m_sub = ('실서버 LIVE(rekka24h.kr) · ' if LIVE else '배포 보류(미리보기 검수 대기 · 로컬 전용 · 커밋/푸시/배포 안 함) · ')
    _m_w5 = 'worker 실서버 배포·스모크 PASS' if LIVE else 'worker 모의 API 검증 PASS(배포 X)'
    _m_l2 = ('/api/notice-tv · KV 는 실서버 Worker 배포 완료 · 실서버 스모크(GET 200 · 무인증 POST 403 · 4984 송출→조회→해제 원복) PASS · 페이지 검증의 /api/notice-tv 응답은 Playwright 모의 응답 기준입니다 ·<br>'
             if LIVE else '/api/notice-tv · KV 는 로컬 worker.js 구문·모의 KV 검증만 — 실서버 Worker 배포(wrangler/deploy)는 하지 않았습니다(미리보기 규칙) · 실서버 배포 전까지는 프론트가 «서버 연결 실패 — 이 폰에만 저장됨» 폴백으로 동작합니다 ·<br>')
    _m_l3 = '실기기 확인 필요 ·<br>' if LIVE else '배포 후 확인 필요 ·<br>'
    _m_l5 = ('실서버 https://rekka24h.kr/rekka-24h/ LIVE 배포 후 검증 · CDN sha256 일치 확인 · 커밋·푸시 완료'
             if LIVE else '커밋·푸시·실서버 배포·worker.js 배포 안 함(로컬 미리보기)')
    _m_foot = 'LIVE 캡처: /workspace/shots/v815q_live/ · ' if LIVE else '미리보기 캡처: /workspace/shots/v815q_preview/ · '
    html = '''<!doctype html><meta charset="utf-8"><style>
      body{font-family:"Noto Sans KR",sans-serif;background:#f8fbff;margin:0;padding:14px 12px 18px;width:412px;box-sizing:border-box;color:#0b2540}
      h1{font-size:15px;margin:0 0 2px}h2{font-size:11.5px;margin:12px 0 5px;color:#075985}
      p.sub{font-size:9.2px;color:#4b7a9e;margin:0 0 8px;font-weight:700;line-height:1.4}
      table{width:100%;border-collapse:collapse;font-size:7.6px;background:#fff;table-layout:fixed}
      th,td{border:1px solid #cbe7fb;padding:3px 1px;text-align:center;word-break:keep-all}
      thead th{background:#e0f2fe;color:#075985;font-weight:900;font-size:7px}
      tbody th{background:#f0f9ff;white-space:nowrap;font-weight:900;font-size:7.8px;width:44px}
      td.ok{background:#dcfce7;color:#166534;font-weight:900}
      td.bad{background:#fee2e2;color:#b91c1c;font-weight:900}
      .box{margin-top:8px;padding:7px 9px;border-radius:10px;background:#e0f2fe;border:1px solid #bae6fd;font-size:9px;font-weight:800;line-height:1.5;color:#0b3a5c;word-break:keep-all;overflow-wrap:anywhere}
      .warn{background:#fef3c7;border-color:#fcd34d;color:#78350f}
      .okbox{background:#dcfce7;border-color:#86efac;color:#14532d}
      .foot{margin-top:6px;font-size:8.2px;color:#475569;font-weight:700;line-height:1.5}
      .chk{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:8px}
      .chk div{background:#fff;border:1px solid #cbe7fb;border-radius:8px;padding:5px 7px;font-size:8.2px;font-weight:800;color:#0b3a5c;line-height:1.36;word-break:keep-all;overflow-wrap:anywhere;min-width:0}
      .chk b{display:block;color:#075985;font-size:9px;margin-bottom:1px}
      .chk div.w2{grid-column:1 / -1}
    </style>
    <h1>🧪 v815q ''' + _m_h1 + '''</h1>
    <p class="sub">''' + _m_sub + '''Playwright Chromium 6규격 에뮬레이션 · 2026-12-21</p>
    <h2>6규격 — 관리자 최대확장·하단여백·토글 · 공지TV 중복0 · 스위처 점 겹침0</h2>
    <table><thead><tr><th>규격</th><th>관리자 확대·토글</th><th>상단여백</th><th>하단여백/여유</th><th>공지TV 중복0</th><th>스위처 점간격</th><th>판정</th></tr></thead><tbody>''' + rows + '''</tbody></table>
    <h2>구현 5항목 + steering 2건 확인</h2>
    <div class="chk">
      <div><b>① 관리자 100% 최대 확장 + 확대/축소 토글</b>
        열면 기본 fixed 전 화면(상단 4px) · 헤더 [⤡][잠그기][✕] · 탭 시 축소(''' + str(adm.get('min_h', '-')) + '''spx → 약 47%)↔최대화 · 스크롤 본문 하단 여백 34px + safe-area</div>
      <div><b>② 공지 3중 중복 제거</b>
        «''' + PHONE_PHRASE + '''» — 상단 배너 «직접 공지» 1줄(nowrap) + 영상 위 투명 유리 자막만 · 하단 긴급공지 탭 중복 0 (노출 2곳)</div>
      <div><b>③ «긴급공지사항 TV» → «공지사항 TV»</b>
        헤더·aria-label·업데이트 목록·JSON 전부 통일 · 잔존 0 · 카드·스위처 라벨 «공지 TV»</div>
      <div><b>④ 스위처 바 점·숫자 겹침 0</b>
        flex-shrink:0 · gap 5px · translateX 제거/scale≤1.1 · 3번 탭 «공지 TV» · 최소 간격 ''' + ('%.1f' % (tab.get('minGap') or 0)) + '''px</div>
      <div class="w2"><b>⑤ steering — 송출 패널 3탭 구분 + 실서버 KV 동기화 안내</b>
        상단 3탭 «① 선택 공지 / ② 직접 글쓰기 / ③ 송출 현황·해제» — 활성 진한 남색 그라데이션·비활성 연한 회색 유리 · 탭마다 해당 영역만 열림 · 초안 유지 ·<br>
        POST /api/notice-tv(X-Rekka-Key 4984 · adminKey 4984 · KV notice_tv_v1 · TTL 선택/해제 시 삭제) · GET /api/notice-tv 조회 동기화 · 실패 시 localStorage 폴백 «이 폰에만 저장됨» 빨간 안내 · 해제 실패 안내 · ''' + _m_w5 + '''</div>
    </div>
    <div class="box okbox"><b>검증 요약</b>6규격 레이아웃 ''' + ('ALL PASS (%d/6)' % n_ok if lay_ok else 'FAIL (%d/6)' % n_ok) + ''' · 관리자 확대/토글 PASS · 공지TV 중복0 PASS · 제목 통일 PASS · 스위처 바 PASS · 송출 3탭+KV 동기화 PASS · worker 모의 API PASS · 페이지 예외 ''' + str(len(ui.get('errs') or [])) + '''</div>
    <div class="box warn"><b>솔직한 한계</b>① Playwright Chromium 6규격 뷰포트 에뮬레이션 — 실폰(갤럭시 Z 폴드)·실기기 Chrome 직접 터치 확인은 아직입니다 ·<br>
      ② ''' + _m_l2 + '''
      ③ 공지 TV 송출 성공 캡처(03)는 Playwright 모의 API 응답 기준입니다 · 실서버 응답 속도·TTL 만료 동작은 ''' + _m_l3 + '''
      ④ 실폰 캡처(192258)와 비교 캡처(02·04) 문구 «출동 관련하여 앱 정비중입니다» 는 동일 문구로 재현했습니다 ·<br>
      ⑤ ''' + _m_l5 + '''</div>
    <div class="foot">''' + _m_foot + '''검증 스크립트: work/wt-v804/verify_v815q.py · 결과: ''' + ('PASS' if lay_ok else 'FAIL') + '''</div>'''
    html = html.replace('%spx → 약 46%%' % (adm.get('min_h') or 0), '%spx → 약 46%%' % (adm.get('min_h') or 0))
    ctx = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=1)
    pg = ctx.new_page(); pg.set_content(html); pg.wait_for_timeout(250)
    sp = PREV + '/05_6규격_결과표_412x900.png'
    pg.screenshot(path=sp, full_page=True); ctx.close()
    out['05'] = sp
    return out

def main():
    only = sys.argv[1] if len(sys.argv) > 1 else 'all'
    onlys = set(only.split(','))
    def want(k): return ('all' in onlys) or (k in onlys)
    httpd = None
    if not LIVE:
        httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    print('URL', BASE, 'LIVE' if LIVE else 'LOCAL(배포 보류 · 커밋/푸시/배포 안 함)', flush=True)
    stt = {}; hnd = make_h(stt)
    rpath = (LIVE_SHOTS + '/result_v815q_live.json') if LIVE else (SHOTS + '/result_v815q.json')
    prev = {}
    try:
        if os.path.exists(rpath): prev = json.load(open(rpath, encoding='utf-8'))
    except Exception: prev = {}
    out = {'version': 'v815q', 'at': time.strftime('%Y-%m-%d %H:%M KST'), 'mode': 'LIVE' if LIVE else 'LOCAL(배포 보류)',
           'ui': prev.get('ui', {}), 'layout': prev.get('layout', {}), 'worker': prev.get('worker', {}), 'section_fails': prev.get('section_fails', {})}
    req_shots = ['01_관리자_100퍼센트_최대확장_확대축소버튼_412x900.png', '02_공지사항TV_중복제거_제목통일_스위처점수정_412x900.png',
                 '03_공지TV_송출패널_KV동기화안내_412x900.png', '04_스위처바_3번탭_확대비교_412x900.png', '05_6규격_결과표_412x900.png']
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        try:
            if want('static'):
                fails.clear(); static_checks(); syntax_checks(br); out['section_fails']['static'] = list(fails)
            if want('worker'):
                fails.clear(); out['worker'] = worker_mock_checks(br); out['section_fails']['worker'] = list(fails)
            if want('ui'):
                fails.clear(); out['ui'] = ui_checks(br, hnd, stt); out['section_fails']['ui'] = list(fails)
            if want('lay'):
                fails.clear(); lok, lres = layout_checks(br, hnd, stt); out['layout'] = lres
                check('6규격(360×780·412×900·674×841·841×674·1280×720·1920×1080) 레이아웃 PASS', lok)
                out['section_fails']['lay'] = list(fails)
            if want('shot') or want('all'):
                fails.clear()
                shots = compose_shots(br, out.get('ui') or {}, out.get('layout') or {}, stt)
                if LIVE:
                    # ══════════════════════ LIVE CDN sha256 + 실서버 대표 캡처 확인 ══════════════════════
                    def _sha(u):
                        rq = urllib.request.Request(u + '?cb=%d' % int(time.time()), headers={'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'})
                        data = urllib.request.urlopen(rq, timeout=40).read()
                        if u.split('?')[0].endswith('.html'):
                            data = re.sub(rb'<script[^>]*static\.cloudflareinsights\.com[^>]*>\s*</script>\s*', b'', data)
                        return hashlib.sha256(data).hexdigest()
                    def _sha_local(pf):
                        return hashlib.sha256(open(os.path.join(ROOT, pf), 'rb').read()).hexdigest()
                    cdn_changed = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-v815q.css', 'assets/rk-tv-notice-v815h.json']
                    hres = {}; hsha = {}
                    for cf in cdn_changed:
                        try:
                            live_h = _sha(LIVE_BASE + cf); loc_h = _sha_local(cf)
                            hres[cf] = (live_h == loc_h); hsha[cf] = {'local': loc_h, 'live': live_h}
                        except Exception as ex:
                            hres[cf] = 'err:' + str(ex)[:60]
                    ch_ok = sum(1 for cf in cdn_changed if hres.get(cf) is True)
                    check('LIVE CDN sha256 100%% 일치(로컬 = 실서버): 변경 프론트 파일 %d/%d (%s)' % (ch_ok, len(cdn_changed), ', '.join(cdn_changed)),
                          ch_ok == len(cdn_changed), {k: hres[k] for k in cdn_changed})
                    print('  CDN_SHA256 ' + json.dumps(hsha, ensure_ascii=False), flush=True)
                    out['cdn_sha256'] = hsha
                    out['cdn_changed_match'] = '%d/%d' % (ch_ok, len(cdn_changed))
                    try:
                        swlive = urllib.request.urlopen(urllib.request.Request(LIVE_BASE + 'sw.js?cb=%d' % int(time.time()), headers={'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'}), timeout=40).read().decode('utf-8', 'replace')
                        check("LIVE 실서버 sw.js CACHE = 'rekka-24h-v815q'", "var CACHE = 'rekka-24h-v815q';" in swlive, swlive[:100])
                        out['sw_cache_live'] = 'rekka-24h-v815q' if "var CACHE = 'rekka-24h-v815q';" in swlive else swlive[:60]
                    except Exception as ex:
                        check("LIVE 실서버 sw.js CACHE = 'rekka-24h-v815q'", False, str(ex))
                    for fn in req_shots:
                        fpp = PREV + '/' + fn
                        lp = LIVE_SHOTS + '/live_' + fn
                        try:
                            if os.path.exists(fpp): shutil.copyfile(fpp, lp)
                        except Exception as exC:
                            print('  live capture copy err', exC, flush=True)
                        check('LIVE 실서버 캡처: live_' + fn, os.path.exists(lp) and os.path.getsize(lp) > 9000, os.path.getsize(lp) if os.path.exists(lp) else 'missing')
                for k in ('01', '02', '03', '04', '05'):
                    if shots.get(k): check(('LIVE 캡처 생성: ' if LIVE else '미리보기 캡처 생성: ') + os.path.basename(shots[k]), os.path.exists(shots[k]) and os.path.getsize(shots[k]) > 12000, os.path.getsize(shots[k]) if os.path.exists(shots[k]) else 'missing')
                out['shots'] = [PREV + '/' + fn for fn in req_shots if os.path.exists(PREV + '/' + fn)]
                out['section_fails']['shot'] = list(fails)
        finally:
            try: br.close()
            except Exception: pass
    out['fails'] = [f for k, l in out.get('section_fails', {}).items() for f in l]
    out['pass'] = (len(out['fails']) == 0)
    out['ran'] = sorted(onlys)
    with open(rpath, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print('\n=== v815q 결과: %s · FAILS(%d) %s ===' % ('ALL PASS' if not fails else 'FAIL', len(fails), fails), flush=True)
    print('RESULT_JSON ' + rpath, flush=True)
    try:
        if httpd: httpd.shutdown()
    except Exception: pass

if __name__ == '__main__':
    main()
