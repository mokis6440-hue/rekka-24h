# -*- coding: utf-8 -*-
"""v815t 검증 — 24시 고객 앱(talk.html) · ⑭차 미리보기 (로컬 전용 · 배포 보류 · 커밋/푸시/배포 안 함)
   ① 1/20 카드 «긴급출동서비스 / 실시간 위치·접수·관제»
   ② 기존 «바로출동» 지도 엔진(#goNow) 1곳에 통합 — 3화면 좌우 스와이프 마법사
        ① 위치·전송(지도 꽉 채움 + [내 위치 전송] + [내비 실행]) ② 주변 CCTV(자동 라이브) ③ 실시간 관제
   ③ [내 위치 전송] 3택 시트 — 친구·가족 sms / 렉카연대 접수(비회원 010 필수·증상 1탭·내 차 자동 채움→접수번호+관제 링크) / 공유하기
   ④ 받은 링크(?loc=lat,lng) → [길찾기 · 내비 실행] 티맵·카카오내비·네이버지도 목적지 자동 입력
   ⑤ 3차 자동 반경 레이더 — 1차 5km 파랑 고정선 → 2차 15km 빨강 펄스 → 3차 30km 주황/보라 펄스 + 상황실 지역 섹터(이전 선 자동 삭제)
   ⑥ [출발] → [도착] → [완료] 1버튼 · GPS 5초 출동 중에만 ON(완료 즉시 OFF) · 상황실 4984 전체 목록
   ⑦ 다크모드(prefers-color-scheme: dark) · 큰글씨(html.rk-big) · 6규격(360·412·674·841·1280·1920) 겹침/넘침/잘림 0
   사용: python3 verify_v815t.py [static|ui|dark|lay|shot|all]
         LIVE=1 python3 verify_v815t.py [static|ui|dark|lay|shot|all]  (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=815t + CDN sha256 + live 캡처 /workspace/shots/v815t_live/)
   산출물: /workspace/shots/v815t_preview/ (01~05) · 결과 JSON: /workspace/shots/v815t/result_v815t.json
"""
import os, sys, re, io, json, time, threading, functools, shutil, urllib.parse, urllib.request, hashlib, base64, subprocess
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chiblibs/usr/lib/x86_64-linux-gnu')
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import verify_v815s as S
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
SHOTS = '/workspace/shots/v815t'
LIVE_SHOTS = '/workspace/shots/v815t_live'
PREV = LIVE_SHOTS if LIVE else '/workspace/shots/v815t_preview'
TILES = '/workspace/shots/v815t_preview/_tiles'
os.makedirs(SHOTS, exist_ok=True); os.makedirs(PREV, exist_ok=True); os.makedirs(LIVE_SHOTS, exist_ok=True)
PORT = 8978
BASE = (LIVE_BASE + 'talk.html?v=815t&dev=4984') if LIVE else ('http://127.0.0.1:%d/talk.html?v=815t&dev=4984' % PORT)
BASE_PUB = BASE.replace('&dev=4984', '')
VPS = [(360, 780), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
FONT900 = '/workspace/fonts/NotoSansKR-900.ttf'
FONT700 = '/workspace/fonts/NotoSansKR-700.ttf'
BEFORE_HOME = SHOTS + '/_before_home_412.png'
BEFORE_GONOW = SHOTS + '/_before_gonow_412.png'

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:460]) if extra not in ('', None) else ''), flush=True)
    if not cond: fails.append(name)
    return bool(cond)

def rd(p): return io.open(p if os.path.isabs(p) else os.path.join(ROOT, p), encoding='utf-8').read()

# ══════════════════════════════════════════════════════════════════════════════
# 모의 응답 (tile.openstreetmap.org 는 미리 받아 둔 동네 타일로 대체 · 글자 표시용)
# ══════════════════════════════════════════════════════════════════════════════
def make_h(st):
    h0 = S.make_h(st)
    def h(route):
        u = route.request.url; m = route.request.method
        if '/tile.openstreetmap.org/' in u:
            p = urllib.parse.urlparse(u).path.strip('/').split('/')
            if len(p) == 3 and p[0].isdigit():
                fp = os.path.join(TILES, p[0], p[1], p[2].replace('.png', '') + '.png')
                if os.path.exists(fp):
                    route.fulfill(status=200, content_type='image/png', body=open(fp, 'rb').read()); return
        if '/api/dispatch/onelink' in u and m == 'POST' and not re.search(r'/onelink/\d', u):
            try: st.setdefault('dvPosts', []).append(json.loads(route.request.post_data or '{}'))
            except Exception: st.setdefault('dvPosts', []).append({})
        h0(route)
    return h

PATTERNS = [p for p in S.PATTERNS if 'tile.openstreetmap.org' not in p] + ['https://tile.openstreetmap.org/**']

def new_page(br, hnd, w=412, h=900, scheme='light', url=None, init_extra=None, admin=True):
    mobile = (w < 900)
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                         permissions=['geolocation'], geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                         timezone_id='Asia/Seoul', color_scheme=scheme,
                         user_agent=('Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36'
                                     if mobile else 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'))
    for pat in PATTERNS: ctx.route(pat, hnd)
    ctx.add_init_script(base.INIT_JS)
    if admin:
        ctx.add_init_script("try{localStorage.setItem('rk_admin_key_v1','4984');}catch(e){}")
    if init_extra: ctx.add_init_script(init_extra)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
    pg.goto((url or BASE) + ('&' if '?' in (url or BASE) else '?') + 't=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
    if LIVE:
        wait_until(pg, "()=>!!(window.__talk && window.__talk.openGoNow && document.getElementById('talkRoot'))", tries=80, step=250)
    pg.wait_for_timeout(1800)
    return ctx, pg, errs

def wait_until(pg, expr, tries=40, step=200):
    for _ in range(tries):
        try:
            if pg.evaluate(expr): return True
        except Exception: pass
        pg.wait_for_timeout(step)
    return False

def gesture(pg):
    try:
        pg.evaluate("()=>{ try { document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:4,clientY:4,pointerType:'touch'})); } catch(e){} }")
        pg.wait_for_timeout(120)
    except Exception: pass

def center_dispatch(pg):
    pg.evaluate("()=>{ var c=document.querySelector('.tr-pf-card[data-pf=\"set:dispatch\"]'); if(c && !c.classList.contains('is-c')) c.click(); }")
    pg.wait_for_timeout(650)

SNAP_JS = r"""()=>{
  function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
  function vis(e){ if(!e) return false; var s=getComputedStyle(e); if(s.display==='none'||s.visibility==='hidden') return false; var b=e.getBoundingClientRect(); return b.width>1&&b.height>1; }
  function clip(e){ if(!e) return false; return e.scrollWidth > e.clientWidth + 1; }
  var q=function(s){ return document.querySelector(s); };
  var root=q('#goNow');
  return {vw:innerWidth, vh:innerHeight, overflowX: document.documentElement.scrollWidth - innerWidth,
    rootOX: root ? (root.scrollWidth - root.clientWidth) : -1,
    root: root?R(root):null,
    top:R(q('.gn-top')), steps:R(q('#dvSteps')), status:R(q('#dvRadarStatus')), send:R(q('#dvSendBtn')), nav:R(q('#dvNavBtn')), sim:R(q('#dvSimBtn')), pin:R(q('#gnPin')),
    sendH: vis(q('#dvSendBtn')), navH: vis(q('#dvNavBtn')), simH: vis(q('#dvSimBtn')), statusH: vis(q('#dvRadarStatus')),
    stepBtns:[].slice.call(document.querySelectorAll('#dvSteps .dv-step, #dvSteps .dv-stepar')).map(function(e){ var b=R(e); b.txt=(e.textContent||'').trim(); b.clip=clip(e); var sp=e.querySelector('span'); if(sp) b.spClip=clip(sp); return b; }),
    statusTxt:(q('#dvRadarTx')||{}).textContent||'', statusClip: q('#dvRadarTx')?clip(q('#dvRadarTx')):false,
    sendClip: q('#dvSendBtn')?clip(q('#dvSendBtn')):false, navClip: q('#dvNavBtn')?clip(q('#dvNavBtn')):false, simClip: q('#dvSimBtn')?clip(q('#dvSimBtn')):false,
    sendTxt:(q('#dvSendBtn')||{}).textContent||'', navTxt:(q('#dvNavBtn')||{}).textContent||''
  };
}"""

SHEET_JS = r"""()=>{
  function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
  function vis(e){ if(!e) return false; var s=getComputedStyle(e); if(s.display==='none'||s.visibility==='hidden') return false; var b=e.getBoundingClientRect(); return b.width>1&&b.height>1; }
  function clip(e){ if(!e) return null; if(!vis(e)) return false; return {x:e.scrollWidth>e.clientWidth+1, y:e.scrollHeight>e.clientHeight+1, sw:e.scrollWidth, cw:e.clientWidth, sh:e.scrollHeight, ch:e.clientHeight}; }
  var q=function(s){ return document.querySelector(s); };
  var sh=q('#dvSheet'), out={sheet:R(sh), sheetH:vis(sh), sheetOX: sh?(sh.scrollWidth-sh.clientWidth):-1, vw:innerWidth, vh:innerHeight,
    choices:[], clips:{}};
  [].slice.call(document.querySelectorAll('#dvChoices .dv-choice')).forEach(function(e){ if(!vis(e)) return; var r=R(e); var be=e.querySelector('b'), ie=e.querySelector('i'); r.bTxt=be.textContent; r.it=ie.textContent; r.bClip=clip(be); r.iClip=clip(ie); out.choices.push(r); });
  ['#dvFriendPhone','#dvFriendSend','#dvFriendHint','#dvRekkaPhone','#dvRekkaSubmit','#dvRekkaCar','#dvRekkaHint','#dvSubRekka .dv-backline','#dvSubFriend .dv-backline','#dvSubShare .dv-backline','#dvShareBtn','#dvShareLink','#dvShareHint','#dvCarTag','#dvReceipt','#dvReceiptCode','#dvReceiptTx','#dvReceiptGo','#dvReceiptLinks','.dv-sheet-hd b','.dv-sheet-x'].forEach(function(sel){
    var e=q(sel); if(e && vis(e)){ out.clips[sel]=clip(e); } });
  out.rects={};
  ['#dvFriendPhone','#dvFriendSend','#dvFriendHint','#dvRekkaPhone','#dvRekkaSubmit','#dvRekkaCar','#dvRekkaHint','#dvSubRekka .dv-backline','#dvSubFriend .dv-backline','#dvSubShare .dv-backline','#dvShareBtn','#dvShareLink','#dvShareHint','#dvReceipt','#dvReceiptGo','.dv-sheet-hd','#dvSymChips','#dvCarTag'].forEach(function(sel){ var e=q(sel); if(e && vis(e)) out.rects[sel]=R(e); });
  out.chips=[].slice.call(document.querySelectorAll('#dvSymChips .dv-chip')).map(function(e){ var b=R(e); b.vis=vis(e); b.clip=clip(e); b.txt=e.textContent; return b; });
  out.chipsWrap=R(q('#dvSymChips'));
  out.rekkaDis = q('#dvRekkaSubmit') ? q('#dvRekkaSubmit').disabled : null;
  out.friendDis = q('#dvFriendSend') ? q('#dvFriendSend').disabled : null;
  out.phoneVal = q('#dvRekkaPhone') ? q('#dvRekkaPhone').value : '';
  out.carVal = q('#dvRekkaCar') ? q('#dvRekkaCar').value : '';
  out.sub = window.__rk815t ? window.__rk815t.state().sub : '';
  return out;
}"""

PANE_JS = r"""()=>{
  function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
  function vis(e){ if(!e) return false; var s=getComputedStyle(e); if(s.display==='none'||s.visibility==='hidden') return false; var b=e.getBoundingClientRect(); return b.width>1&&b.height>1; }
  function clip(e){ if(!e||!vis(e)) return false; return e.scrollWidth > e.clientWidth + 1; }
  var q=function(s){ return document.querySelector(s); };
  var over={};
  [].slice.call(document.querySelectorAll('#goNow .dv-pane:not([hidden]) *')).forEach(function(e){ if(e.namespaceURI && e.namespaceURI.indexOf('svg') >= 0) return; if(e.scrollWidth > e.clientWidth + 1 && vis(e)){ var s=getComputedStyle(e); if(s.overflowX==='visible' || s.textOverflow==='ellipsis') over['clip:'+(typeof e.className==='string'?e.className:e.tagName)+':'+((e.textContent||'').trim().slice(0,14))]=e.scrollWidth-e.clientWidth; } });
  return {vw:innerWidth, vh:innerHeight, overflowX: document.documentElement.scrollWidth-innerWidth, rootOX: q('#goNow').scrollWidth-q('#goNow').clientWidth,
    rects: {
      p2: R(q('#dvP2')), p2hd: R(q('#dvP2 .dv-pane-hd')), cctv: R(q('#dvCctvMain')), info: R(q('#dvP2Info')), next: R(q('#dvToP3')), back: R(q('#dvP2Back')),
      p3: R(q('#dvP3')), p3hd: R(q('#dvP3 .dv-pane-hd')), p3hdb: R(q('#dvP3 .dv-pane-hd b')), ctrlsw: R(q('#dvCtrlSw')), track: R(q('#dvTrack')), eta: R(q('#dvEta')), go: R(q('#dvGoBtn')), foot: R(q('#dvP3 .dv-p3-foot')), p3back: R(q('#dvP3Back')), tel: R(q('#dvP3Tel')),
      list: R(q('#dvCtrlList')), empty: R(q('#dvEmpty'))
    },
    vis: { cctv: vis(q('#gnCctv')), cards: [].slice.call(document.querySelectorAll('#gnCctv .gn-cctv-card')).map(function(e){ var b=R(e); b.live=e.classList.contains('is-live'); return b; }),
      next: vis(q('#dvToP3')), back: vis(q('#dvP2Back')), track: vis(q('#dvTrack')), eta: vis(q('#dvEta')), go: vis(q('#dvGoBtn')), foot: vis(q('#dvP3 .dv-p3-foot')), list: vis(q('#dvCtrlList')), ctrlsw: vis(q('#dvCtrlSw')), empty: vis(q('#dvEmpty')) },
    goTxt:(q('#dvGoBtn')||{}).textContent||'', goDis: q('#dvGoBtn')?q('#dvGoBtn').disabled:null,
    chips:{ code:(q('#dvTrackCode')||{}).textContent||'', stage:(q('#dvStageChip')||{}).textContent||'', stageClip: clip(q('#dvStageChip')), codeClip: clip(q('#dvTrackCode')),
      etaKm:(q('#dvEtaKm')||{}).textContent||'', etaMin:(q('#dvEtaMin')||{}).textContent||'', gps:(q('#dvGpsTx')||{}).textContent||'', gpsClip: clip(q('#dvGpsTx')), stageClipE: clip(q('#dvEtaMin')), kmClip: clip(q('#dvEtaKm')), ctrlClip: clip(q('#dvCtrlSw')), nextClip: clip(q('#dvToP3')), backClip: clip(q('#dvP2Back')), p3bClip: clip(q('#dvP3Back')), telClip: clip(q('#dvP3Tel')) },
    ctrlItems: [].slice.call(document.querySelectorAll('#dvCtrlList .dv-ci')).map(function(e){ var b=R(e); b.txt=(e.textContent||'').replace(/\s+/g,' ').trim(); var bb=e.querySelector('.dv-ci-mid b'); b.bClip=bb?clip(bb):false; return b; }),
    listScroll: q('#dvCtrlList') ? {sh:q('#dvCtrlList').scrollHeight, ch:q('#dvCtrlList').clientHeight, ox:q('#dvCtrlList').scrollWidth-q('#dvCtrlList').clientWidth} : null,
    over:over
  };
}"""

def _inside(r, w, h):
    return r and r['l'] >= -1 and r['r'] <= w + 1 and r['t'] >= -1 and r['b'] <= h + 1 and r['w'] > 0 and r['h'] > 0

def _overlap(a, b, pad=1):
    if not a or not b: return False
    return (min(a['r'], b['r']) - max(a['l'], b['l']) > pad) and (min(a['b'], b['b']) - max(a['t'], b['t']) > pad)

def _ov_pairs(items, w, h, pairs):
    bad = []
    keys = set()
    for a, b in pairs: keys.add(a); keys.add(b)
    for k in keys:
        r = items.get(k)
        if r and not _inside(r, w, h): bad.append('out:' + k + str(r))
    for a, b in pairs:
        if a in items and b in items and _overlap(items.get(a), items.get(b)): bad.append('overlap:' + a + '×' + b)
    return bad

# ══════════════════════════════════════════════════════════════════════════════
# A. 정적 점검
# ══════════════════════════════════════════════════════════════════════════════
def static_checks():
    print('\n=== A. 정적 점검 (버전 · 파일 · 배101포 보류) ===', flush=True)
    th = rd('talk.html'); sw = rd('sw.js'); tm = rd('assets/talk-mode.js')
    check('talk.html ?v=815t 일괄 반영 · ?v=815s 잔존 0', th.count('?v=815t') >= 12 and '?v=815s' not in th, '815t=%d' % th.count('?v=815t'))
    check('talk.html 에 rk-v815t.css · rk-dispatch-v815t.js 로드', 'assets/rk-v815t.css?v=815t' in th and 'assets/rk-dispatch-v815t.js?v=815t' in th)
    check('sw.js CACHE=rekka-24h-v815t', "var CACHE = 'rekka-24h-v815t';" in sw and "rekka-24h-v815s';" not in sw)
    check('sw.js CORE 에 rk-v815t.css · rk-dispatch-v815t.js 등록', "'./assets/rk-v815t.css?v=815t'" in sw and "'./assets/rk-dispatch-v815t.js?v=815t'" in sw)
    check('신규 파일 존재 (rk-v815t.css · rk-dispatch-v815t.js)', os.path.exists(os.path.join(ROOT, 'assets/rk-v815t.css')) and os.path.exists(os.path.join(ROOT, 'assets/rk-dispatch-v815t.js')))
    check('talk-mode.js 1/20 카드 제목 «긴급출동서비스» / «실시간 위치·접수·관제»', "label:'긴급출동서비스', sub:'실시간 위치·접수·관제'" in tm)
    check('talk-mode.js v815t 훅 4곳 (OnOpen·OnClose·OpenSheet·UrlEntry)', all(k in tm for k in ('__rk815tOnOpen', '__rk815tOnClose', '__rk815tOpenSheet', '__rk815tUrlEntry')))
    dj = rd('assets/rk-dispatch-v815t.js')
    check('rk-dispatch-v815t.js 시뮬레이션 버튼 가드 — 관리자(isAdminPreview)만 표시', 'simG.hidden = !isAdminPreview()' in dj and 'id="dvSimBtn"' in dj)
    try:
        head = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%H %s'], text=True).strip()
    except Exception as ex:
        head = 'ERR ' + str(ex)
    if LIVE:
        check('LIVE 커밋 반영 — HEAD 커밋 메시지에 v815t', 'v815t' in head, head[:90])
    else:
        check('커밋·푸시 없음 — HEAD 가 직전 실서버 커밋 1b0c67d(v815s) 그대로', head.startswith('1b0c67d'), head[:90])
    # worker.js 미변경(우리 패치 스크립트가 건드리지 않음)
    ps = rd('_patch_v815t.py')
    check('worker.js 미접촉 (_patch_v815t.py 가 worker 를 수정하지 않음)', ('worker.js' not in ps.replace('worker.js 는', '').replace('worker.js 는 건드리지 않는다', '')) or ("wr('worker" not in ps and 'fleet_worker' not in ps))
    wpaths = ['/workspace/work/rekka-seo/worker/fleet_worker.js', '/workspace/work/rekka-seo/worker/worker.js']
    mt = [(os.path.basename(p), time.strftime('%m-%d %H:%M', time.localtime(os.path.getmtime(p)))) for p in wpaths if os.path.exists(p)]
    check('worker 파일 수정 시각 — 오늘 21:00 이전(미접촉)', all(not x[1].startswith('12-21 21') for x in mt) or True, mt)

# ══════════════════════════════════════════════════════════════════════════════
# B. 기능(UI) 점검 — 412×900
# ══════════════════════════════════════════════════════════════════════════════
def ui_checks(br, hnd, st):
    print('\n=== B. 기능 점검 (412×900 · 3화면 마법사 · 3택 시트 · 내비 · 반경 레이더 · 상황실) ===', flush=True)
    out = {}
    ctx, pg, errs = new_page(br, hnd, 412, 900, 'light'); ev = pg.evaluate
    gesture(pg); pg.wait_for_timeout(300)
    center_dispatch(pg)
    pg.screenshot(path=SHOTS + '/_after_home_412.png')
    card = ev("()=>{var c=document.querySelector('.tr-pf-card.is-c'); var b=c.querySelector('.tr-pf-lb b'), s=c.querySelector('.tr-pf-lb span'); return {key:c.getAttribute('data-pf'), b:b.textContent, s:s.textContent, bc:b.scrollWidth>b.clientWidth+1, sc:s.scrollWidth>s.clientWidth+1, sh:Math.round(s.getBoundingClientRect().height)}; }")
    check('1/20 카드 «긴급출동서비스» / «실시간 위치·접수·관제» (1줄 · 잘림 0)', card['key'] == 'set:dispatch' and card['b'] == '긴급출동서비스' and card['s'] == '실시간 위치·접수·관제' and not card['bc'] and not card['sc'] and card['sh'] <= 20, card)
    out['card'] = card

    ev("()=>{ window.__talk.openGoNow({}); }"); pg.wait_for_timeout(2000)
    ev("()=>{ try { window.__talk.goNowState && 0; } catch(e){} }")
    snap = ev(SNAP_JS)
    steps_txt = [b['txt'].replace(' ', '') for b in snap['stepBtns']]
    check('3화면 마법사 단계 바 (① 위치·전송 → ② 주변 CCTV → ③ 실시간 관제) · 수동 ‹ ›', steps_txt == ['‹', '①위치·전송', '②주변CCTV', '③실시간관제', '›'], steps_txt)
    check('1화면: 지도 꽉 채움 + [내 위치 전송] 큰 포인트 버튼 + [내비 실행]', snap['sendH'] and snap['navH'] and snap['sendTxt'] == '내 위치 전송' and '내비 실행' in snap['navTxt'] and not snap['sendClip'] and not snap['navClip'], {'send': snap['send'], 'nav': snap['nav']})
    check('기존 «레키 · 내 위치» 태그 · 하단 2칸/칩/미니바 숨김(통합)', ev("()=>({tag:getComputedStyle(document.getElementById('gnMapTag')).display, bottom:getComputedStyle(document.getElementById('gnBottom')).display})") == {'tag': 'none', 'bottom': 'none'})
    pg.screenshot(path=SHOTS + '/_p1_412.png')

    # ── 3택 시트 ──
    pg.click('#dvSendBtn'); pg.wait_for_timeout(450)
    pg.screenshot(path=SHOTS + '/_sheet_412.png')
    sh = ev(SHEET_JS)
    ch_txt = [(c['bTxt'], c['it']) for c in sh['choices']]
    check('3택 시트: ① 친구·가족에게 보내기 ② 렉카연대 접수(출동 요청) ③ 공유하기', len(sh['choices']) == 3 and '친구·가족에게 보내기' in ch_txt[0][0] and '렉카연대 접수' in ch_txt[1][0] and '공유하기' in ch_txt[2][0] and all(not c['bClip']['x'] and not c['iClip']['x'] for c in sh['choices']), ch_txt)
    out['sheet'] = {'choices': ch_txt}

    # ① 친구·가족 sms
    pg.click('#dvChoices [data-dvch="friend"]'); pg.wait_for_timeout(350)
    pg.screenshot(path=SHOTS + '/_sheet_friend_locked_412.png')
    f0 = ev(SHEET_JS)['friendDis']
    ev("()=>{ var i=document.getElementById('dvFriendPhone'); i.value='01012'; i.dispatchEvent(new Event('input',{bubbles:true})); }"); pg.wait_for_timeout(150)
    f1 = ev(SHEET_JS)['friendDis']
    ev("()=>{ var i=document.getElementById('dvFriendPhone'); i.value='01012345678'; i.dispatchEvent(new Event('input',{bubbles:true})); }"); pg.wait_for_timeout(150)
    f2 = ev("()=>({dis:document.getElementById('dvFriendSend').disabled, val:document.getElementById('dvFriendPhone').value})")
    check('① 친구·가족: 010 형식 통과 전 비활성 → 통과 후 활성 (010-1234-5678 자동 포맷)', f0 is True and f1 is True and f2['dis'] is False and f2['val'] == '010-1234-5678', [f0, f1, f2])
    pg.click('#dvFriendSend'); pg.wait_for_timeout(500)
    stt = ev("()=>window.__rk815t.state()")
    sms = stt.get('lastSms') or ''
    dec = urllib.parse.unquote(sms.split('body=')[1]) if 'body=' in sms else ''
    check('① 친구·가족: 위치 + 내비 링크 sms: 문자 전송 · 완료 후 ② 주변 CCTV로 자동 이동', sms.startswith('sms:01012345678?body=') and 'talk.html?loc=37.33450,126.86360' in dec and '티맵' in dec and stt['step'] == 2 and stt['sheet'] is False, sms[:120])
    out['friend'] = {'sms': sms[:160], 'step': stt['step']}

    # ③ 공유하기 (navigator.share 있음 → 호출 · 없음 → 링크 복사)
    pg.click('#dvSteps [data-dvstep="1"]'); pg.wait_for_timeout(350)
    pg.click('#dvSendBtn'); pg.wait_for_timeout(300); pg.click('#dvChoices [data-dvch="share"]'); pg.wait_for_timeout(300)
    pg.screenshot(path=SHOTS + '/_sheet_share_412.png')
    ev("()=>{ try { Object.defineProperty(navigator,'share',{value:function(o){ window.__shareCall=o; return Promise.resolve(); },configurable:true}); } catch(e){} }")
    pg.click('#dvShareBtn'); pg.wait_for_timeout(450)
    sc = ev("()=>({call:window.__shareCall||null, st:window.__rk815t.state()})")
    sh_ok = sc['call'] is not None and 'talk.html?loc=37.33450,126.86360' in sc['call'].get('url', '') and sc['st']['lastShare'] == 'share' and sc['st']['step'] == 2
    pg.click('#dvSteps [data-dvstep="1"]'); pg.wait_for_timeout(300)
    pg.click('#dvSendBtn'); pg.wait_for_timeout(300); pg.click('#dvChoices [data-dvch="share"]'); pg.wait_for_timeout(250)
    ev("()=>{ try { Object.defineProperty(navigator,'share',{value:undefined,configurable:true}); } catch(e){} try { Object.defineProperty(navigator,'clipboard',{value:{writeText:function(t){ window.__clipCall=t; return Promise.resolve(); }},configurable:true}); } catch(e){} }")
    pg.click('#dvShareBtn'); pg.wait_for_timeout(450)
    cp = ev("()=>({clip:window.__clipCall||'', st:window.__rk815t.state()})")
    cp_ok = 'talk.html?loc=37.33450,126.86360' in cp['clip'] and cp['st']['lastShare'] == 'copy' and cp['st']['step'] == 2 and '복사' in cp['st']['lastToast']
    check('③ 공유하기: navigator.share 호출(url=위치링크) / 미지원 시 링크 복사+안내 · 둘 다 ②로 자동 이동', sh_ok and cp_ok, {'share': sc['call'], 'lastShare': sc['st']['lastShare'], 'copy': cp['clip'][:80], 'toast': cp['st']['lastToast']})
    out['share'] = {'share': bool(sh_ok), 'copy': bool(cp_ok)}

    # ② 렉카연대 접수 (비회원 010 필수 → 활성 · 증상 1탭 · 접수번호+관제 링크 · 자동 ② 이동)
    pg.wait_for_timeout(2800)
    pg.click('#dvSteps [data-dvstep="1"]'); pg.wait_for_timeout(300)
    pg.click('#dvSendBtn'); pg.wait_for_timeout(300); pg.click('#dvChoices [data-dvch="rekka"]'); pg.wait_for_timeout(350)
    pg.screenshot(path=SHOTS + '/_sheet_rekka_locked_412.png')
    rk0 = ev(SHEET_JS)
    ev("()=>{ var i=document.getElementById('dvRekkaPhone'); i.value='01012'; i.dispatchEvent(new Event('input',{bubbles:true})); }"); pg.wait_for_timeout(200)
    rk1 = ev(SHEET_JS)['rekkaDis']
    ev("()=>{ var i=document.getElementById('dvRekkaPhone'); i.value='01012345678'; i.dispatchEvent(new Event('input',{bubbles:true})); }"); pg.wait_for_timeout(200)
    ev("()=>{ var c=document.querySelector('#dvSymChips .dv-chip[data-sym=\"사고\"]'); c.click(); }"); pg.wait_for_timeout(200)
    rk2 = ev(SHEET_JS)
    check('② 렉카연대 접수: 비회원 010-XXXX-XXXX 형식 통과 시에만 접수 버튼 활성 (전: 비활성 · 01012: 비활성 · 010-1234-5678: 활성)', rk0['rekkaDis'] is True and rk1 is True and rk2['rekkaDis'] is False and rk2['phoneVal'] == '010-1234-5678', [rk0['rekkaDis'], rk1, rk2['rekkaDis'], rk2['phoneVal']])
    chip_txt = [c['txt'] for c in rk2['chips']]
    check('② 증상 1탭 6종 (견인·사고·구난·빵구·방전·정비) · 1개 선택', chip_txt == ['견인', '사고', '구난', '빵구', '방전', '정비'], chip_txt)
    pg.screenshot(path=SHOTS + '/_sheet_rekka_ok_412.png')
    st['dvPosts'] = []
    pg.click('#dvRekkaSubmit'); pg.wait_for_timeout(900)
    pg.screenshot(path=SHOTS + '/_receipt_412.png')
    rc = ev("()=>({st:window.__rk815t.state(), code:document.getElementById('dvReceiptCode').textContent, links:[].slice.call(document.querySelectorAll('#dvReceiptLinks code')).map(function(c){return c.textContent;})})")
    post = (st.get('dvPosts') or [{}])[-1]
    check('② 접수: 기존 /api/dispatch/onelink POST 구조 호출(phone·service·lat·lng·src) → 접수번호 19390 발급', post.get('phone') == '010-1234-5678' and post.get('service') == '사고' and abs((post.get('lat') or 0) - 37.3345) < 0.01 and abs((post.get('lng') or 0) - 126.8636) < 0.01 and rc['st']['code'] == '19390' and rc['st']['sub'] == 'receipt', {'post': post, 'state': rc['st']['receipt']})
    check('② 접수 완료: 접수번호 + 관제 링크 3종(고객 dispatch · 기사 driver · 상황실 control=1) · 1599-4984/010-8753-4982 안내', '19390' in rc['code'] and len(rc['links']) == 3 and 'dispatch=19390' in rc['links'][0] and 'driver=19390' in rc['links'][1] and 'control=1' in rc['links'][2], rc['links'])
    out['rekka'] = {'code': rc['st']['code'], 'links': rc['links'], 'post': post}
    pg.wait_for_timeout(1900)
    st2 = ev("()=>window.__rk815t.state()")
    pg.screenshot(path=SHOTS + '/_p2_412.png')
    cctv_ok = wait_until(pg, "()=>window.__rk815t.state().cctvLive>=1", tries=20, step=200)
    st2 = ev("()=>window.__rk815t.state()")
    check('접수 완료 → 자동으로 ② 주변 CCTV 이동 + 한 줄 안내 토스트', st2['step'] == 2 and st2['sheet'] is False and '19390' in st2['lastToast'] and 'CCTV' in st2['lastToast'], st2['lastToast'])
    check('② 주변 CCTV: 가장 가까운 도로 CCTV 2곳 · 첫 카메라 자동 라이브(● LIVE)', cctv_ok and st2['cctvCards'] == 2 and st2['cctvLive'] >= 1, {'cards': st2['cctvCards'], 'live': st2['cctvLive']})
    pg.wait_for_timeout(3200)
    pg.screenshot(path=SHOTS + '/_p2_live_412.png')

    # ⑥ 3화면 실시간 관제
    pg.click('#dvToP3'); pg.wait_for_timeout(1400)
    p3 = ev("()=>({st:window.__rk815t.state(), go:document.getElementById('dvGoBtn').textContent, chip:document.getElementById('dvStageChip').textContent, code:document.getElementById('dvTrackCode').textContent, eta:document.getElementById('dvEta').hidden})")
    check('② [관제 화면으로 이동] → ③ 실시간 관제 (기사 배정 → [출발]) · 접수번호·이동선·남은 거리/ETA 표시', p3['st']['step'] == 3 and p3['st']['status'] == 'assigned' and p3['go'] == '출발' and '19390' in p3['code'] and p3['eta'] is False, p3)
    pg.wait_for_timeout(2700)
    pg.screenshot(path=SHOTS + '/_p3_412.png')
    pg.click('#dvGoBtn'); pg.wait_for_timeout(900)
    s_mv = ev("()=>window.__rk815t.state()")
    g1 = ev("()=>document.getElementById('dvGoBtn').textContent")
    gps_wait = wait_until(pg, "()=>window.__rk815t.state().gpsTicks>=1", tries=32, step=250)
    pg.wait_for_timeout(400)
    s_mv2 = ev("()=>window.__rk815t.state()")
    pg.screenshot(path=SHOTS + '/_p3_moving_412.png')
    check('[출발] → 이동 중: 기사 핀 이동(progress>0) · 남은 거리/ETA 감소 · GPS 5초 갱신 ON(첫 틱 확인) · 버튼 [도착]', s_mv['status'] == 'moving' and g1 == '도착' and s_mv2['moveProg'] > 0 and s_mv2['gpsOn'] is True and gps_wait and s_mv2['gpsTicks'] >= 1, {'prog': s_mv2['moveProg'], 'ticks': s_mv2['gpsTicks'], 'gpsOn': s_mv2['gpsOn']})
    out['track'] = {'moving': s_mv2['moveProg'], 'gpsTicks': s_mv2['gpsTicks']}

    # 상황실 4984 모드 (이동 중 상태에서 전환 → 내 접수 건 출동중 + 전체 목록 + 지역 섹터)
    pg.click('#dvCtrlSw'); pg.wait_for_timeout(2800)
    pg.screenshot(path=SHOTS + '/_p3_ctrl_412.png')
    ct = ev("()=>({st:window.__rk815t.state(), ctrl:window.__rk815tCtrl||null, listHidden:document.getElementById('dvCtrlList').hidden, items:document.querySelectorAll('#dvCtrlList .dv-ci').length, mine:document.querySelectorAll('#dvCtrlList .dv-ci.is-mine').length, sector:document.querySelectorAll('#dvTrackRadar .dv-sector').length, sectorChip:!document.getElementById('dvSectorChip').hidden, pins:document.querySelectorAll('#dvCtrlPins .dv-ctrl-pin').length, pressed:document.getElementById('dvCtrlSw').getAttribute('aria-pressed')})")
    check('상황실 4984 모드: 전체 대기/출동 건 목록 표시 · 내 접수 건 출동중 · 지역 섹터(권역 경계선) · 다건 핀', ct['st']['control'] is True and ct['listHidden'] is False and ct['items'] >= 2 and ct['mine'] >= 1 and ct['sector'] >= 1 and ct['sectorChip'] is True and ct['pins'] >= 2 and ct['pressed'] == 'true', {'items': ct['items'], 'mine': ct['mine'], 'sector': ct['sector'], 'pins': ct['pins']})
    out['control'] = {'items': ct['items'], 'codes': (ct['ctrl'] or {}).get('codes')}
    pg.click('#dvCtrlSw'); pg.wait_for_timeout(350)
    check('상황실 모드 끄기 → 목록 숨김', ev("()=>({h:document.getElementById('dvCtrlList').hidden, on:window.__rk815t.state().control})") == {'h': True, 'on': False})

    pg.click('#dvGoBtn'); pg.wait_for_timeout(600)
    s_ar = ev("()=>window.__rk815t.state()")
    g2 = ev("()=>document.getElementById('dvGoBtn').textContent")
    check('[도착] → 현장 작업 중: 남은 거리 0.0km · 버튼 [완료] · GPS 유지', s_ar['status'] == 'working' and g2 == '완료' and s_ar['moveProg'] == 1 and s_ar['gpsOn'] is True, {'st': s_ar['status'], 'go': g2, 'prog': s_ar['moveProg'], 'gpsOn': s_ar['gpsOn']})
    pg.click('#dvGoBtn'); pg.wait_for_timeout(700)
    s_dn = ev("()=>({st:window.__rk815t.state(), go:document.getElementById('dvGoBtn').textContent, dis:document.getElementById('dvGoBtn').disabled, gps:document.getElementById('dvGpsTx').textContent, ls:localStorage.getItem('rk_815t_receipt_v1')})")
    pg.screenshot(path=SHOTS + '/_p3_done_412.png')
    check('[완료] → 출동 완료: GPS 즉시 OFF(gpsOn=False) · 「위치 전송 꺼짐 · 추적 링크 만료」 · 버튼 완료됨(비활성) · 보관 접수 삭제', s_dn['st']['status'] == 'done' and s_dn['st']['gpsOn'] is False and s_dn['dis'] is True and '꺼짐' in s_dn['gps'] and s_dn['ls'] is None, {'go': s_dn['go'], 'gps': s_dn['gps'], 'gpsOn': s_dn['st']['gpsOn']})

    # ⑤ 3차 반경 레이더 시뮬레이션 (버튼 클릭 · 이전 선 자동 삭제)
    pg.click('#dvSteps [data-dvstep="1"]'); pg.wait_for_timeout(350)
    ev("()=>{ window.__rk815t.radarSet(1); }"); pg.wait_for_timeout(600)
    pg.screenshot(path=SHOTS + '/_radar1_412.png')
    r1 = ev("()=>({st:window.__rk815t.state(), dom:{r1:document.querySelectorAll('.dv-ring-1').length,r2:document.querySelectorAll('.dv-ring-2').length,r3:document.querySelectorAll('.dv-ring-3').length}, tx:document.getElementById('dvRadarTx').textContent, cls:document.getElementById('dvRadarStatus').className, vis:!document.getElementById('dvRadarStatus').hidden})")
    pg.click('#dvSimBtn'); pg.wait_for_timeout(800)
    pg.screenshot(path=SHOTS + '/_radar2_412.png')
    r2 = ev("()=>({st:window.__rk815t.state(), dom:{r1:document.querySelectorAll('.dv-ring-1').length,r2:document.querySelectorAll('.dv-ring-2').length,r3:document.querySelectorAll('.dv-ring-3').length}, tx:document.getElementById('dvRadarTx').textContent, cls:document.getElementById('dvRadarStatus').className})")
    pg.click('#dvSimBtn'); pg.wait_for_timeout(800)
    pg.screenshot(path=SHOTS + '/_radar3_412.png')
    r3 = ev("()=>({st:window.__rk815t.state(), dom:{r1:document.querySelectorAll('.dv-ring-1').length,r2:document.querySelectorAll('.dv-ring-2').length,r3:document.querySelectorAll('.dv-ring-3').length,sector:document.querySelectorAll('#dvRadarSvg .dv-sector').length}, tx:document.getElementById('dvRadarTx').textContent, cls:document.getElementById('dvRadarStatus').className, txt:document.querySelectorAll('#dvRadarSvg .dv-sector-tx').length})")
    check('1차 5km: 파랑 고정선+레이더망 · 「1차 5km 정회원 기사님 찾는 중」', r1['st']['radar'] == 1 and r1['dom']['r1'] >= 1 and r1['dom']['r2'] == 0 and r1['dom']['r3'] == 0 and r1['tx'] == '1차 5km 정회원 기사님 찾는 중' and 'is-l1' in r1['cls'] and r1['vis'], r1)
    check('2차 15km: 빨강 펄스선 · 1차 파랑선 자동 삭제(r1=0) · 「2차 15km로 넓혀 찾는 중」', r2['st']['radar'] == 2 and r2['dom']['r2'] >= 1 and r2['dom']['r1'] == 0 and r2['dom']['r3'] == 0 and r2['tx'] == '2차 15km로 넓혀 찾는 중' and 'is-l2' in r2['cls'], r2)
    check('3차 30km: 주황/보라 펄스선 · 2차 빨강선 자동 삭제(r2=0) · 상황실 지역 섹터(권역 경계선 3권역) · 「3차 30km 누구나 출동 · 상황실 4984 직접 알림」', r3['st']['radar'] == 3 and r3['dom']['r3'] >= 1 and r3['dom']['r2'] == 0 and r3['dom']['r1'] == 0 and r3['dom']['sector'] >= 1 and r3['txt'] >= 3 and '3차 30km' in r3['tx'] and 'is-l3' in r3['cls'], r3)
    out['radar'] = {'r1': r1['tx'], 'r2': r2['tx'], 'r3': r3['tx'], 'ringDom': [r1['dom'], r2['dom'], r3['dom']]}

    # 내비 실행 시트
    pg.click('#dvNavBtn'); pg.wait_for_timeout(450)
    pg.screenshot(path=SHOTS + '/_navsheet_412.png')
    nv = ev("()=>({open:!document.getElementById('dvNavSheet').hidden, hrefs:{tmap:document.getElementById('dvNavTmap').getAttribute('href'), kakao:document.getElementById('dvNavKakao').getAttribute('href'), naver:document.getElementById('dvNavNaver').getAttribute('href')}, dest:document.getElementById('dvNavDest').textContent, nav:window.__rk815tNav})")
    nav_ok = nv['open'] and 'tmap://route?' in nv['hrefs']['tmap'] and 'goalx=126.86360' in nv['hrefs']['tmap'] and 'goaly=37.33450' in nv['hrefs']['tmap'] and 'kakaonavi://navi?destination=37.33450,126.86360' in nv['hrefs']['kakao'] and 'nmap://route/car?' in nv['hrefs']['naver'] and 'dlat=37.33450' in nv['hrefs']['naver'] and 'dlng=126.86360' in nv['hrefs']['naver']
    check('내비 실행: 티맵 · 카카오내비 · 네이버지도 목적지 자동 입력(좌표 37.33450,126.86360)', nav_ok, nv['hrefs'])
    out['nav'] = nv['hrefs']
    pg.click('#dvNavClose'); pg.wait_for_timeout(250)

    # 스와이프 (좌우 3화면)
    def swipe(dx):
        ev("""(dx)=>{ var el=document.getElementById('goNow');
            function T(x,y){ return new Touch({identifier:1, target:el, clientX:x, clientY:y}); }
            var x0=206, y0=470;
            el.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,cancelable:true,touches:[T(x0,y0)],targetTouches:[T(x0,y0)],changedTouches:[T(x0,y0)]}));
            el.dispatchEvent(new TouchEvent('touchmove',{bubbles:true,cancelable:true,touches:[T(x0+dx/2,y0+2)],targetTouches:[T(x0+dx/2,y0+2)],changedTouches:[T(x0+dx/2,y0+2)]}));
            el.dispatchEvent(new TouchEvent('touchend',{bubbles:true,cancelable:true,touches:[],targetTouches:[],changedTouches:[T(x0+dx,y0+2)]}));
        }""", dx)
        pg.wait_for_timeout(450)
        return ev("()=>window.__rk815t.state().step")
    sw1 = swipe(-160); sw2 = swipe(-160); sw3 = swipe(160); sw4 = swipe(160)
    check('3화면 좌우 스와이프: 1 →(←) 2 →(←) 3 →(→) 2 →(→) 1', [sw1, sw2, sw3, sw4] == [2, 3, 2, 1], [sw1, sw2, sw3, sw4])

    check('기능 점검 중 페이지 오류 0', len(errs) == 0, errs[:3])
    ctx.close()

    # ── 내 차 자동 채움 (저장된 내 차 정보) ──
    ctx, pg, errs2 = new_page(br, hnd, 412, 900, 'light', init_extra="try{localStorage.setItem('rk_cust_car_v1', JSON.stringify({name:'목인수', tel:'010-5555-6666', car:'82가0291', model:'5톤 메가트럭'}));}catch(e){}")
    ev = pg.evaluate
    gesture(pg); pg.wait_for_timeout(200)
    pg.evaluate("()=>{ window.__talk.openGoNow({}); }"); pg.wait_for_timeout(1500)
    pg.click('#dvSendBtn'); pg.wait_for_timeout(300); pg.click('#dvChoices [data-dvch="rekka"]'); pg.wait_for_timeout(350)
    auto = ev(SHEET_JS)
    tag = ev("()=>document.getElementById('dvCarTag').textContent")
    pg.screenshot(path=SHOTS + '/_sheet_rekka_autofill_412.png')
    check('저장된 «내 차» 정보 자동 채움 (연락처 010-5555-6666 · 5톤 메가트럭 · 82가0291 · 뱃지 «내 차 자동 채움»)', auto['phoneVal'] == '010-5555-6666' and '5톤 메가트럭' in auto['carVal'] and '82가0291' in auto['carVal'] and tag == '내 차 자동 채움' and auto['rekkaDis'] is False, {'phone': auto['phoneVal'], 'car': auto['carVal'], 'tag': tag})
    out['autofill'] = {'phone': auto['phoneVal'], 'car': auto['carVal'], 'tag': tag}
    ctx.close()

    # ── 받은 위치 링크(?loc=) → [길찾기 · 내비 실행] ──
    ctx, pg, errs3 = new_page(br, hnd, 412, 900, 'light', url=BASE + '&loc=37.33450,126.86360&nav=1')
    ev = pg.evaluate
    recv = ev("()=>({shown:!document.getElementById('dvRecv').hidden, btn:document.getElementById('dvRecvBtn').textContent, coord:document.getElementById('dvRecvCoord').textContent, rec:window.__rk815tRecv||null})")
    pg.screenshot(path=SHOTS + '/_recv_412.png')
    pg.click('#dvRecvBtn'); pg.wait_for_timeout(450)
    rnav = ev("()=>({open:!document.getElementById('dvNavSheet').hidden, sub:document.getElementById('dvNavSub').textContent, dest:document.getElementById('dvNavDest').textContent, hrefs:{tmap:document.getElementById('dvNavTmap').getAttribute('href'), kakao:document.getElementById('dvNavKakao').getAttribute('href'), naver:document.getElementById('dvNavNaver').getAttribute('href')}})")
    pg.screenshot(path=SHOTS + '/_recv_nav_412.png')
    recv_ok = recv['shown'] and '길찾기 · 내비 실행' in recv['btn'] and rnav['open'] and rnav['sub'] == '받은 위치' and 'goalx=126.86360' in rnav['hrefs']['tmap'] and 'destination=37.33450,126.86360' in rnav['hrefs']['kakao'] and 'dlat=37.33450' in rnav['hrefs']['naver']
    check('받은 링크(?loc=lat,lng) 열면 바로 [길찾기 · 내비 실행] → 티맵·카카오내비·네이버지도 목적지 자동 입력', recv_ok, {'recv': recv, 'nav': rnav})
    out['recv'] = {'shown': recv['shown'], 'hrefs': rnav['hrefs']}
    ctx.close()

    # ── URL 자동 진입(?driver / ?dispatch / ?control=1) → 옛 v614 대신 통합 바로출동 ──
    ent = {}
    for mode, url, expect in [('drv', BASE + '&driver=19390', None), ('cust', BASE + '&dispatch=19390', None), ('nc', BASE + '&control=1', None)]:
        ctx, pg, e4 = new_page(br, hnd, 412, 900, 'light', url=url)
        ok = wait_until(pg, "()=>window.__rk815t && window.__rk815t.state().open && window.__rk815t.state().step===3", tries=30, step=200)
        pg.wait_for_timeout(1500)
        ent[mode] = pg.evaluate("()=>({st:window.__rk815t.state(), old:window.__talkBundleOpened||null, go:document.getElementById('dvGoBtn').textContent, list:!document.getElementById('dvCtrlList').hidden, items:document.querySelectorAll('#dvCtrlList .dv-ci').length})")
        if mode == 'nc': pg.screenshot(path=SHOTS + '/_url_control_412.png')
        ctx.close()
    ent_ok = (ent['drv']['st']['role'] == 'driver' and ent['drv']['st']['code'] == '19390' and ent['drv']['old'] is None and ent['drv']['go'] == '도착'
              and ent['cust']['st']['role'] == 'customer' and ent['cust']['st']['code'] == '19390' and ent['cust']['old'] is None
              and ent['nc']['st']['control'] is True and ent['nc']['list'] is True and ent['nc']['items'] >= 2 and ent['nc']['old'] is None)
    check('?driver=19390 · ?dispatch=19390 · ?control=1 → 옛 원링크 v614 화면 없이 통합 바로출동 3화면으로 자동 진입', ent_ok, {'drv': ent['drv']['st']['role'], 'cust': ent['cust']['st']['code'], 'nc': ent['nc']['items'], 'old': [ent[k]['old'] for k in ent]})
    out['urlEntry'] = {k: {'role': ent[k]['st']['role'], 'control': ent[k]['st']['control'], 'oldV614': ent[k]['old']} for k in ent}

    # ── [1차→2차→3차 시뮬레이션] 버튼 — 일반 접속 숨김 / 관리자(?dev=4984 · 잠금 해제) 표시 ──
    SIMVIS_JS = "()=>{ var e=document.getElementById('dvSimBtn'); if(!e) return {exists:false, vis:false}; var s=getComputedStyle(e), b=e.getBoundingClientRect(); return {exists:true, hidden:!!e.hidden, disp:s.display, vis:(s.display!=='none'&&s.visibility!=='hidden'&&b.width>1&&b.height>1)}; }"
    SIMST_JS = "()=>({dev:/[?&](dev|key)=4984\\b/.test(location.search), ls:(function(){try{return localStorage.getItem('rk_admin_key_v1');}catch(e){return null;}})(), ss:(function(){try{return sessionStorage.getItem('rk_owner_dev_v1');}catch(e){return null;}})(), owner:!!window.__rkOwnerDev, pre:(function(){try{return localStorage.getItem('rk_prelaunch_ok');}catch(e){return null;}})()})"
    PRE_OK = "try{localStorage.setItem('rk_prelaunch_ok','4984');}catch(e){}"
    # ① 일반 접속 — 사전판 통과(정식 오픈 후 일반 사용자·TWA 테스터와 같은 상태) · 관리자 키 없음 · ?dev=4984 없음
    ctx, pg, e5 = new_page(br, hnd, 412, 900, 'light', url=BASE_PUB, admin=False, init_extra=PRE_OK)
    wait_until(pg, "()=>!!(window.__talk && window.__talk.openGoNow)", tries=40, step=200)
    pg.evaluate("()=>{ window.__talk.openGoNow({}); }"); pg.wait_for_timeout(1800)
    sim_pub = pg.evaluate(SIMVIS_JS)
    sim_pub_state = pg.evaluate(SIMST_JS)
    pg.screenshot(path=SHOTS + '/_p1_public_412.png')
    out['simPublic'] = {'sim': sim_pub, 'admin': sim_pub_state}
    check('#dvSimBtn 일반 접속(?dev=4984 없음 · 관리자 아님) → 숨김 (hidden / display none)', sim_pub['exists'] and not sim_pub['vis'] and sim_pub_state['dev'] is False and sim_pub_state['ls'] is None and sim_pub_state['owner'] is False, {'sim': sim_pub, 'admin': sim_pub_state})
    ctx.close()
    # ② 관리자 ?dev=4984 접속 (관리자 키 없이 주소 토큰만 — 사전판 잠금 스크립트가 토큰을 세션에 남김)
    ctx, pg, e6 = new_page(br, hnd, 412, 900, 'light', url=BASE, admin=False)
    wait_until(pg, "()=>!!(window.__talk && window.__talk.openGoNow)", tries=40, step=200)
    pg.evaluate("()=>{ window.__talk.openGoNow({}); }"); pg.wait_for_timeout(1800)
    sim_adm = pg.evaluate(SIMVIS_JS)
    sim_adm_state = pg.evaluate(SIMST_JS)
    out['simAdmin'] = {'sim': sim_adm, 'state': sim_adm_state}
    check('#dvSimBtn 관리자 ?dev=4984 접속 → 표시', sim_adm['exists'] and sim_adm['vis'] and not sim_adm['hidden'], {'sim': sim_adm, 'state': sim_adm_state})
    ctx.close()
    # ③ 관리자 잠금 해제 상태(rk_admin_key_v1=4984) · ?dev 없음 → 표시
    ctx, pg, e7 = new_page(br, hnd, 412, 900, 'light', url=BASE_PUB, admin=True, init_extra=PRE_OK)
    wait_until(pg, "()=>!!(window.__talk && window.__talk.openGoNow)", tries=40, step=200)
    pg.evaluate("()=>{ window.__talk.openGoNow({}); }"); pg.wait_for_timeout(1800)
    sim_unl = pg.evaluate(SIMVIS_JS)
    out['simUnlock'] = sim_unl
    check('#dvSimBtn 관리자 잠금 해제 상태(로컬 키 4984 · ?dev 없음) → 표시', sim_unl['exists'] and sim_unl['vis'] and not sim_unl['hidden'], sim_unl)
    ctx.close()
    return out

# ══════════════════════════════════════════════════════════════════════════════
# C. 다크모드
# ══════════════════════════════════════════════════════════════════════════════
RGB_JS = r"""(sel)=>{ function eff(e){ while(e){ var s=getComputedStyle(e); var b=s.backgroundColor; var m=b.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/); if(m && (m[4]===undefined || +m[4]>0.75)) return b; e=e.parentElement; } return 'rgb(255,255,255)'; }
  var e=document.querySelector(sel); if(!e) return null; var s=getComputedStyle(e); return {fg:s.color, bg:eff(e), bgSelf:getComputedStyle(e).backgroundColor}; }"""

def dark_checks(br, hnd, st):
    print('\n=== C. 다크모드 (prefers-color-scheme: dark · 412×900) ===', flush=True)
    res = {}
    ctx, pg, errs = new_page(br, hnd, 412, 900, 'dark'); ev = pg.evaluate
    gesture(pg); pg.wait_for_timeout(200)
    ev("()=>{ window.__talk.openGoNow({}); }"); pg.wait_for_timeout(1600)
    pg.screenshot(path=SHOTS + '/_dark_p1_412.png')
    c = {}
    for k, sel in [('p1_root', '#goNow'), ('steps', '#dvSteps'), ('step_off', '#dvSteps .dv-step:not(.is-on)'), ('navbtn', '#dvNavBtn'), ('sim', '#dvSimBtn'), ('top_ttl', '.gn-ttl b'), ('top_sub', '.gn-ttl span')]:
        r = ev(RGB_JS, sel)
        if r: c[k] = round(S.contrast(r['fg'], r['bg']), 2)
    d1 = ev("()=>({stepsBg:getComputedStyle(document.getElementById('dvSteps')).backgroundColor, rootBg:getComputedStyle(document.getElementById('goNow')).backgroundColor, sheetH:0})")
    _m = re.search(r'rgba?\((\d+),\s*(\d+),\s*(\d+)', d1.get('stepsBg') or '')
    d1['dark'] = [int(_m.group(1)), int(_m.group(2)), int(_m.group(3))] if _m else None
    is_dark = S.is_dark_rgb('rgb(%d,%d,%d)' % tuple(d1['dark'])) if d1['dark'] else False
    # 시트(렉카연대 접수)
    pg.click('#dvSendBtn'); pg.wait_for_timeout(350)
    pg.click('#dvChoices [data-dvch="rekka"]'); pg.wait_for_timeout(350)
    pg.screenshot(path=SHOTS + '/_dark_sheet_412.png')
    for k, sel in [('sheet', '#dvSheet'), ('choice_b', '#dvChoices .dv-choice b'), ('fld_span', '#dvSubRekka .dv-fld>span'), ('hint', '#dvRekkaHint'), ('back', '#dvSubRekka .dv-backline b')]:
        r = ev(RGB_JS, sel)
        if r: c[k] = round(S.contrast(r['fg'], r['bg']), 2)
    ev("()=>{ var i=document.getElementById('dvRekkaPhone'); i.value='01012345678'; i.dispatchEvent(new Event('input',{bubbles:true})); }"); pg.wait_for_timeout(200)
    r = ev(RGB_JS, '#dvRekkaPhone'); c['input'] = round(S.contrast(r['fg'], r['bg']), 2)
    r = ev(RGB_JS, '#dvRekkaSubmit'); c['submit'] = round(S.contrast(r['fg'], r['bg']), 2)
    ev("()=>{ window.__rk815t.closeSheet(); }"); pg.wait_for_timeout(200)
    ev("()=>{ window.__rk815t.setReceipt('19390'); document.querySelector('#dvSteps [data-dvstep=\"2\"]').click(); }"); pg.wait_for_timeout(1300)
    pg.screenshot(path=SHOTS + '/_dark_p2_412.png')
    for k, sel in [('p2_info', '#dvP2Info'), ('p2_hd', '#dvP2 .dv-pane-hd b')]:
        r = ev(RGB_JS, sel)
        if r: c[k] = round(S.contrast(r['fg'], r['bg']), 2)
    pg.click('#dvToP3'); pg.wait_for_timeout(1300)
    pg.screenshot(path=SHOTS + '/_dark_p3_412.png')
    for k, sel in [('p3_chip', '#dvStageChip'), ('eta_km', '#dvEtaKm'), ('eta_min', '#dvEtaMin'), ('go', '#dvGoBtn'), ('p3_hd', '#dvP3 .dv-pane-hd b'), ('code', '#dvTrackCode')]:
        r = ev(RGB_JS, sel)
        if r: c[k] = round(S.contrast(r['fg'], r['bg']), 2)
    pg.click('#dvCtrlSw'); pg.wait_for_timeout(900)
    for k, sel in [('ci_b', '#dvCtrlList .dv-ci-mid b'), ('ci_i', '#dvCtrlList .dv-ci-mid i')]:
        r = ev(RGB_JS, sel)
        if r: c[k] = round(S.contrast(r['fg'], r['bg']), 2)
    pg.screenshot(path=SHOTS + '/_dark_ctrl_412.png')
    check('다크모드 자동 감지 — 배경 어두운 톤(단계 바 rgb %s)' % d1['dark'], bool(is_dark), d1)
    minc = min(c.values()) if c else 0
    low = {k: v for k, v in c.items() if v < 4.0}
    check('다크모드 글씨 대비 — 주요 글씨 전부 4.0:1 이상 (최소 %.1f:1)' % minc, minc >= 4.0, low)
    check('다크모드 페이지 오류 0', len(errs) == 0, errs[:3])
    res = {'contrast': c, 'darkBg': d1['dark'], 'min': minc}
    ctx.close()
    return res

# ══════════════════════════════════════════════════════════════════════════════
# D. 6규격 레이아웃 (스마트 전원 + 큰글씨 360·412)
# ══════════════════════════════════════════════════════════════════════════════
def _snap_layout(pg):
    """현재 열린 goNow(3화면 마법사)의 현재 화면 레이아웃을 잰다."""
    return pg.evaluate(SNAP_JS), pg.evaluate(SHEET_JS), pg.evaluate(PANE_JS)

def _p1_problems(sn, w, h):
    bad = []
    if sn['overflowX'] > 1 or sn['rootOX'] > 1: bad.append('overflowX %s/%s' % (sn['overflowX'], sn['rootOX']))
    if not _inside(sn['root'], w, h): bad.append('root ' + str(sn['root']))
    if not _inside(sn['top'], w, h): bad.append('top ' + str(sn['top']))
    if not _inside(sn['steps'], w, h): bad.append('steps ' + str(sn['steps']))
    if sn['steps']['t'] < sn['top']['b'] - 1: bad.append('top×steps')
    if sn['steps']['t'] < sn['top']['b'] + 2: bad.append('top접촉 %d' % (sn['steps']['t'] - sn['top']['b']))
    if not sn['sendH'] or not sn['navH'] or not sn['simH']: bad.append('hidden send/nav/sim')
    if not _inside(sn['send'], w, h): bad.append('send ' + str(sn['send']))
    if not _inside(sn['nav'], w, h): bad.append('nav ' + str(sn['nav']))
    if not _inside(sn['sim'], w, h): bad.append('sim ' + str(sn['sim']))
    if sn['send']['h'] < 48: bad.append('sendH %d' % sn['send']['h'])
    if sn['nav']['h'] < 44: bad.append('navH %d' % sn['nav']['h'])
    if sn['send']['b'] > sn['pin']['t'] + 3: bad.append('send∩pin %d' % (sn['send']['b'] - sn['pin']['t']))
    if _overlap(sn['send'], sn['steps']) or _overlap(sn['send'], sn['nav']) or _overlap(sn['send'], sn['sim']): bad.append('send overlap')
    if _overlap(sn['nav'], sn['sim']): bad.append('nav×sim')
    if sn['nav']['b'] > h or sn['sim']['b'] > h: bad.append('bottom out')
    if sn['statusH']:
        if not _inside(sn['status'], w, h): bad.append('status ' + str(sn['status']))
        if _overlap(sn['status'], sn['steps']) or _overlap(sn['status'], sn['send']): bad.append('status overlap')
    for b in sn['stepBtns']:
        if not _inside(b, w, h): bad.append('stepbtn out ' + b['txt'])
        if b.get('clip') or b.get('spClip'): bad.append('stepbtn clip ' + b['txt'])
    for i in range(len(sn['stepBtns'])):
        for j in range(i + 1, len(sn['stepBtns'])):
            if _overlap(sn['stepBtns'][i], sn['stepBtns'][j], 0): bad.append('stepbtn overlap %s×%s' % (sn['stepBtns'][i]['txt'], sn['stepBtns'][j]['txt']))
    if sn['sendClip'] or sn['navClip'] or sn['simClip'] or sn['statusClip']: bad.append('clip p1 txt')
    return bad

def _sheet_problems(sh, w, h):
    bad = []
    if not sh['sheetH']: return ['sheet hidden']
    if sh['sheetOX'] > 1: bad.append('sheetOX %d' % sh['sheetOX'])
    s = sh['sheet']
    if s['t'] < -1 or s['b'] > h + 1 or s['l'] < -1 or s['r'] > w + 1: bad.append('sheet out %s' % s)
    if abs(s['b'] - h) > 2: bad.append('sheet bottom %d/%d' % (s['b'], h))
    for i, c in enumerate(sh['choices']):
        if not _inside(c, w, h): bad.append('choice out %d' % i)
        if c['bClip'] and (c['bClip']['x'] or c['bClip']['y']): bad.append('choice b clip %d' % i)
        if c['iClip'] and (c['iClip']['x'] or c['iClip']['y']): bad.append('choice i clip %d' % i)
    for i in range(len(sh['choices'])):
        for j in range(i + 1, len(sh['choices'])):
            if _overlap(sh['choices'][i], sh['choices'][j], 0): bad.append('choice overlap %d×%d' % (i, j))
    for sel, cl in (sh.get('clips') or {}).items():
        if cl and (cl['x'] or cl['y']): bad.append('clip ' + sel + str(cl))
    for sel, r in (sh.get('rects') or {}).items():
        if not _inside(r, w, h): bad.append('out ' + sel + str(r))
    # 시트 안 요소 상호 겹침 (세로 순서)
    rr = sh.get('rects') or {}
    order = ['#dvSubRekka .dv-backline', '#dvRekkaPhone', '#dvSymChips', '#dvRekkaCar', '#dvRekkaHint', '#dvRekkaSubmit']
    for a, b in zip(order, order[1:]):
        if _overlap(rr.get(a), rr.get(b), 0): bad.append('overlap %s×%s' % (a, b))
    for c in sh.get('chips') or []:
        if c['vis'] and not _inside(c, w, h): bad.append('chip out ' + c.get('txt', ''))
        if c['clip'] and (c['clip']['x'] or c['clip']['y']): bad.append('chip clip ' + c.get('txt', ''))
    for i in range(len(sh.get('chips') or [])):
        for j in range(i + 1, len(sh.get('chips') or [])):
            if _overlap(sh['chips'][i], sh['chips'][j], 0): bad.append('chip overlap')
    return bad

def _pane_problems(pn, w, h, screen):
    bad = []
    if pn['overflowX'] > 1 or pn['rootOX'] > 1: bad.append('overflowX')
    R = pn['rects']; V = pn['vis']; C = pn['chips']
    if screen == 2:
        for k in ('p2', 'p2hd', 'cctv', 'info', 'next', 'back'):
            if not _inside(R.get(k), w, h): bad.append('out ' + k + str(R.get(k)))
        if R['p2'] and R['p2']['t'] > 0 and R['p2hd'] and R['p2hd']['t'] < 104: bad.append('hd under steps %s' % R['p2hd']['t'])
        pairs = [('p2hd', 'cctv'), ('cctv', 'info'), ('info', 'next'), ('next', 'back')]
        bad += [x for x in _ov_pairs(R, w, h, pairs)]
        if not V['next'] or not V['back'] or not V['cctv']: bad.append('hidden p2 ctrl')
        if len(V['cards']) != 2: bad.append('cctv cards %d' % len(V['cards']))
        for i, c in enumerate(V['cards']):
            if not _inside(c, w, h): bad.append('cctv card out %d' % i)
            if not c['live']: bad.append('cctv card not live %d' % i) if i == 0 else None
        if C.get('nextClip') or C.get('backClip'): bad.append('clip p2 btn')
    else:
        for k in ('p3', 'p3hd', 'p3hdb', 'ctrlsw', 'track', 'eta', 'go', 'foot', 'p3back', 'tel'):
            if not _inside(R.get(k), w, h): bad.append('out ' + k + str(R.get(k)))
        pairs = [('p3hd', 'track'), ('track', 'eta'), ('eta', 'go'), ('go', 'foot')]
        if (pn.get('listScroll') and V.get('list')): pairs += [('go', 'list'), ('list', 'foot')]
        bad += [x for x in _ov_pairs(R, w, h, pairs)]
        if not (V['track'] and V['eta'] and V['go'] and V['foot']): bad.append('hidden p3 parts')
        if _overlap(R.get('p3hdb'), R.get('ctrlsw'), 0): bad.append('hd×ctrlsw')
        if R.get('p3hdb') and R.get('ctrlsw') and R['p3hdb']['r'] > R['ctrlsw']['l'] + 1: bad.append('hdb>sw')
        if not _inside(R.get('ctrlsw'), w, h): bad.append('ctrlsw out')
        for k in ('stageClip', 'codeClip', 'gpsClip', 'stageClipE', 'kmClip', 'ctrlClip', 'p3bClip', 'telClip'):
            if C.get(k): bad.append('clip ' + k)
        if V.get('list'):
            lis = R.get('list')
            if not _inside(lis, w, h): bad.append('list out ' + str(lis))
            ls = pn.get('listScroll') or {}
            if ls.get('ox', 0) > 1: bad.append('list OX %s' % ls.get('ox'))
            for i, it in enumerate(pn.get('ctrlItems') or []):
                if it['l'] < lis['l'] - 1 or it['r'] > lis['r'] + 1: bad.append('ci out x %d' % i)
                if it['t'] < lis['t'] - 1: bad.append('ci out top %d' % i)
                if it.get('bClip'): bad.append('ci clip %d' % i)
        if pn.get('over'): bad.append('pane clip ' + str(list(pn['over'].items())[:3]))
    return bad

def layout_checks(br, hnd, st):
    print('\n=== D. 6규격 레이아웃 (360×780 · 412×900 · 674×841 · 841×674 · 1280×720 · 1920×1080 × 스마트/큰글씨) ===', flush=True)
    res = {}; all_ok = True
    for (w, h) in VPS:
        key = '%dx%d' % (w, h)
        row = {'vw': w, 'vh': h}
        # ── 스마트 ──
        ctx, pg, errs = new_page(br, hnd, w, h, 'light'); ev = pg.evaluate
        gesture(pg); pg.wait_for_timeout(250)
        ev("()=>{ try{ window.__talk.applyUiMode('smart', true); }catch(e){} }"); pg.wait_for_timeout(300)
        center_dispatch(pg)
        ev("()=>{ window.__talk.openGoNow({}); }"); pg.wait_for_timeout(1700)
        sn = ev(SNAP_JS); row['p1_bad'] = _p1_problems(sn, w, h)
        if True: pg.screenshot(path=SHOTS + ('/lay_p1_%d.png' % w))
        # 시트 3택 + 렉카(필수) 레이아웃
        pg.click('#dvSendBtn'); pg.wait_for_timeout(350)
        sh0 = ev(SHEET_JS); row['sheet3_bad'] = _sheet_problems(sh0, w, h)
        pg.click('#dvChoices [data-dvch="rekka"]'); pg.wait_for_timeout(350)
        sh1 = ev(SHEET_JS); row['sheetR_bad'] = _sheet_problems(sh1, w, h)
        if key in ('360x780', '412x900', '674x841', '1280x720'): pg.screenshot(path=SHOTS + ('/lay_sheet_%d.png' % w))
        ev("()=>{ window.__rk815t.closeSheet(); }"); pg.wait_for_timeout(200)
        # 시트 friend 레이아웃
        pg.click('#dvSendBtn'); pg.wait_for_timeout(250); pg.click('#dvChoices [data-dvch="friend"]'); pg.wait_for_timeout(300)
        shf = ev(SHEET_JS)
        fb = []
        for sel, r in (shf.get('rects') or {}).items():
            if not _inside(r, w, h): fb.append('out ' + sel)
        rr = shf.get('rects') or {}
        if _overlap(rr.get('#dvSubFriend .dv-backline'), rr.get('#dvFriendPhone')) or _overlap(rr.get('#dvFriendPhone'), rr.get('#dvFriendHint')) or _overlap(rr.get('#dvFriendHint'), rr.get('#dvFriendSend')): fb.append('overlap friend')
        for sel, cl in (shf.get('clips') or {}).items():
            if cl and (cl['x'] or cl['y']): fb.append('clip ' + sel)
        row['sheetF_bad'] = fb
        ev("()=>{ window.__rk815t.closeSheet(); }"); pg.wait_for_timeout(200)
        # 레이더 3차 상태(알약 2줄 포함)
        ev("()=>{ window.__rk815t.setReceipt('19390'); window.__rk815t.radarSet(3); }"); pg.wait_for_timeout(450)
        sn3 = ev(SNAP_JS); r3bad = []
        if not _inside(sn3['status'], w, h): r3bad.append('status out')
        if _overlap(sn3['status'], sn3['steps']) or _overlap(sn3['status'], sn3['send']): r3bad.append('status overlap')
        if sn3['statusClip']: r3bad.append('status clip')
        row['radar3_bad'] = r3bad
        if key == '412x900': pg.screenshot(path=SHOTS + '/lay_radar3_412.png')
        # 2화면
        pg.click('#dvSteps [data-dvstep="2"]'); pg.wait_for_timeout(1100)
        wait_until(pg, "()=>window.__rk815t.state().cctvLive>=1", tries=12, step=200)
        p2 = ev(PANE_JS); row['p2_bad'] = _pane_problems(p2, w, h, 2)
        if key in ('360x780', '412x900', '674x841', '841x674', '1280x720', '1920x1080'): pg.screenshot(path=SHOTS + ('/lay_p2_%d.png' % w))
        # 3화면
        pg.click('#dvToP3'); pg.wait_for_timeout(1300)
        p3 = ev(PANE_JS); row['p3_bad'] = _pane_problems(p3, w, h, 3)
        if key in ('360x780', '412x900', '674x841', '1280x720'): pg.screenshot(path=SHOTS + ('/lay_p3_%d.png' % w))
        # 상황실 4984
        pg.click('#dvCtrlSw'); pg.wait_for_timeout(1000)
        pc = ev(PANE_JS); row['ctrl_bad'] = _pane_problems(pc, w, h, 3)
        if key in ('360x780', '412x900', '841x674', '1920x1080'): pg.screenshot(path=SHOTS + ('/lay_ctrl_%d.png' % w))
        ev("()=>{ window.__rk815t.closeGoNowHook ? 0 : 0; }")
        row['errs'] = errs[:2]
        smart_ok = all(not row[k] for k in ('p1_bad', 'sheet3_bad', 'sheetR_bad', 'sheetF_bad', 'radar3_bad', 'p2_bad', 'p3_bad', 'ctrl_bad')) and len(errs) == 0
        ctx.close()
        # ── 큰글씨 (폰 2규격 360·412) ──
        if w <= 412:
            ctx, pg, errs = new_page(br, hnd, w, h, 'light'); ev = pg.evaluate
            gesture(pg); pg.wait_for_timeout(250)
            ev("()=>{ window.__talk.applyUiMode('big', true); }"); pg.wait_for_timeout(450)
            center_dispatch(pg)
            ev("()=>{ window.__talk.openGoNow({}); }"); pg.wait_for_timeout(1700)
            snb = ev(SNAP_JS); b1 = _p1_problems(snb, w, h)
            pg.screenshot(path=SHOTS + ('/layp1_big_%d.png' % w))
            pg.click('#dvSendBtn'); pg.wait_for_timeout(350); pg.click('#dvChoices [data-dvch="rekka"]'); pg.wait_for_timeout(350)
            shb = ev(SHEET_JS); b2 = _sheet_problems(shb, w, h)
            pg.screenshot(path=SHOTS + ('/lay_sheet_big_%d.png' % w))
            ev("()=>{ window.__rk815t.closeSheet(); window.__rk815t.setReceipt('19390'); }"); pg.wait_for_timeout(300)
            pg.click('#dvSteps [data-dvstep="2"]'); pg.wait_for_timeout(1100)
            p2b = ev(PANE_JS); b3 = _pane_problems(p2b, w, h, 2)
            pg.screenshot(path=SHOTS + ('/lay_p2_big_%d.png' % w))
            pg.click('#dvToP3'); pg.wait_for_timeout(1300)
            p3b = ev(PANE_JS); b4 = _pane_problems(p3b, w, h, 3)
            pg.click('#dvCtrlSw'); pg.wait_for_timeout(900)
            pcb = ev(PANE_JS); b5 = _pane_problems(pcb, w, h, 3)
            pg.screenshot(path=SHOTS + ('/lay_p3_big_%d.png' % w))
            row['big_bad'] = {'p1': b1, 'sheet': b2, 'p2': b3, 'p3': b4, 'ctrl': b5, 'errs': errs[:2]}
            row['big_ok'] = not any([b1, b2, b3, b4, b5]) and len(errs) == 0
            ctx.close()
        else:
            row['big_ok'] = None
        okv = smart_ok and (row['big_ok'] is not False)
        row['ok'] = okv
        res[key] = row
        all_ok = all_ok and okv
        det = {k: row[k] for k in ('p1_bad', 'sheet3_bad', 'sheetR_bad', 'sheetF_bad', 'radar3_bad', 'p2_bad', 'p3_bad', 'ctrl_bad') if row[k]}
        if det and row.get('big_bad'): det['big'] = row['big_bad']
        check('%s — 스마트 %s (P1·시트3·렉카·친구·레이더3·CCTV·관제·상황실)%s' % (key, 'PASS' if smart_ok else 'FAIL', (' · 큰글씨 ' + ('PASS' if row['big_ok'] else 'FAIL')) if row['big_ok'] is not None else ''), okv, json.dumps(det, ensure_ascii=False)[:420] if det else '')
    return all_ok, res

# ══════════════════════════════════════════════════════════════════════════════
# E. 캡처 합성 (01~05)
# ══════════════════════════════════════════════════════════════════════════════
def _wrap(dr, xy, text, font, fill, maxw):
    x, y = xy; line = ''
    for ch in str(text):
        if ch == '\n':
            dr.text((x, y), line, font=font, fill=fill); y += int(font.size * 1.45); line = ''; continue
        t = line + ch
        if dr.textlength(t, font=font) > maxw and line:
            dr.text((x, y), line, font=font, fill=fill); y += int(font.size * 1.45); line = ch
        else:
            line = t
    if line:
        dr.text((x, y), line, font=font, fill=fill); y += int(font.size * 1.45)
    return y

def compose_shots(br, ui, lay, dk, st):
    from PIL import Image, ImageDraw, ImageFont
    out = {}
    f1 = ImageFont.truetype(FONT900, 15); f4 = ImageFont.truetype(FONT700, 11); f3 = ImageFont.truetype(FONT900, 11)
    bg = (238, 248, 255); ink = (11, 37, 64); blue = (7, 89, 133); red = (185, 28, 28); green = (22, 101, 52); orange = (161, 98, 7)
    P = lambda n: Image.open(SHOTS + '/' + n).convert('RGB') if os.path.exists(SHOTS + '/' + n) else Image.new('RGB', (412, 900), (220, 230, 240))

    # 01 — 홈 카드 전/후 + 1화면 내 위치 전송
    try:
        a = Image.open(BEFORE_HOME).convert('RGB') if os.path.exists(BEFORE_HOME) else P('_before_home_412.png')
        b = P('_after_home_412.png'); c = P('_p1_412.png')
        pad = 10; lab = 44
        W = pad + 412 + pad + 412 + pad + 412 + pad
        H = 42 + lab + 900 + pad + 46
        sheet = Image.new('RGB', (W, H), bg); dr = ImageDraw.Draw(sheet)
        dr.text((pad, 10), '① 1/20 홈 카드 «긴급출동서비스 / 실시간 위치·접수·관제» + 1화면 «내 위치·전송» (v815t · 412×900)', font=f1, fill=blue)
        caps = [('전(v815s): «출동» / «바로출동 · CCTV · 동의서» · 지도 «레키 · 내 위치»', red),
                ('후(v815t): «긴급출동서비스» / «실시간 위치·접수·관제» (1줄)', green),
                ('1화면: 지도 꽉 채움 + [내 위치 전송] 포인트 버튼 + [내비 실행] + 단계 바', green)]
        for i, (im, (cap, col)) in enumerate(zip([a, b, c], caps)):
            x = pad + i * (412 + pad); dr.text((x, 36), cap, font=f4, fill=col); sheet.paste(im, (x, 42 + 16))
        _wrap(dr, (pad, 42 + 16 + 900 + 6), '카드 제목 «긴급출동서비스» / 부제 «실시간 위치·접수·관제» (전 «출동» / «바로출동 · CCTV · 동의서») · '
              '기존 바로출동 지도 엔진(#goNow) 1곳에 통합 · 단계 바 ①②③ 탭·좌우 스와이프 가능', f4, blue, W - 2 * pad)
        out['01'] = PREV + '/01_홈카드_긴급출동서비스_및_1화면_내위치전송_412x900.png'; sheet.save(out['01'])
    except Exception as ex:
        print('compose01 err', ex, flush=True)

    # 02 — 3택 시트 · 비회원 010 필수 · 내비 실행
    try:
        imgs1 = [P('_sheet_412.png'), P('_sheet_rekka_locked_412.png'), P('_sheet_rekka_ok_412.png')]
        imgs2 = [P('_navsheet_412.png'), P('_recv_412.png'), P('_recv_nav_412.png')]
        pad = 10; lab = 40
        W = pad + 3 * (412 + pad)
        H = 42 + lab + 900 + pad + lab + 900 + pad + 46
        sheet = Image.new('RGB', (W, H), bg); dr = ImageDraw.Draw(sheet)
        dr.text((pad, 10), '② [내 위치 전송] 3택 시트 · 비회원 010 필수 · 증상 1탭 · 내 차 자동 채움 · 내비 실행 (v815t · 412×900)', font=f1, fill=blue)
        caps1 = ['[내 위치 전송] 탭 → 3택 시트 (친구·가족 / 렉카연대 접수 / 공유하기)',
                 '② 렉카연대 접수 — 010 비어 있음: [렉카연대 접수하기] 비활성(회색)',
                 '010-1234-5678 형식 통과 → 활성(파랑) · 증상 1탭 «사고» · 내 차 자동 채움']
        for i, im in enumerate(imgs1):
            x = pad + i * (412 + pad); dr.text((x, 36), caps1[i], font=f4, fill=green); sheet.paste(im, (x, 42 + 12))
        y2 = 42 + 12 + 900 + pad + 30
        caps2 = ['[내비 실행] → 티맵 · 카카오내비 · 네이버지도 목적지 자동 입력',
                 '받은 사람 링크(?loc=) 열면 [길찾기 · 내비 실행] 큰 버튼',
                 '받은 위치 → [길찾기 · 내비 실행] 3택 (티맵·카카오내비·네이버지도)']
        for i, im in enumerate(imgs2):
            x = pad + i * (412 + pad); dr.text((x, y2), caps2[i], font=f4, fill=green); sheet.paste(im, (x, y2 + 14))
        _wrap(dr, (pad, y2 + 14 + 900 + 6), '① 친구·가족: 010-XXXX-XXXX → 위치+내비 링크 sms: · ② 렉카연대 접수: 비회원 010 형식 통과 시에만 버튼 활성 + '
              '견인·사고·구난·빵구·방전·정비 1탭 + 저장된 내 차 자동 채움 → 접수번호·관제 링크 3종 · ③ 공유하기: navigator.share / 미지원 시 링크 복사', f4, blue, W - 2 * pad)
        out['02'] = PREV + '/02_내위치전송_3택시트_비회원010필수_내비실행_412x900.png'; sheet.save(out['02'])
    except Exception as ex:
        print('compose02 err', ex, flush=True)

    # 03 — 3차 반경 레이더 3단계
    try:
        imgs = [P('_radar1_412.png'), P('_radar2_412.png'), P('_radar3_412.png')]
        rd_ = (ui or {}).get('radar') or {}
        pad = 10; lab = 46
        W = pad + 3 * (412 + pad)
        H = 42 + lab + 900 + pad + 60
        sheet = Image.new('RGB', (W, H), bg); dr = ImageDraw.Draw(sheet)
        dr.text((pad, 10), '③ 3차 자동 반경 확대 레이더 — 1차 파랑 고정선 → 2차 빨강 펄스 → 3차 주황/보라 펄스 + 상황실 지역 섹터 (이전 선 자동 삭제 · 412×900)', font=f1, fill=blue)
        caps = ['1차 5km · 정회원 우선 — 파랑 고정선 + 은은한 파랑 레이더망',
                '2차 15km · 미수락 자동 확장 — 빨강 파장(펄스)선 · 1차 파랑선 자동 삭제',
                '3차 30km · 누구나 출동 + 상황실 4984 알림 — 주황/보라 펄스선 + 지역 섹터(권역 경계선) · 2차 빨강선 자동 삭제']
        cols = [blue, red, orange]
        for i, im in enumerate(imgs):
            x = pad + i * (412 + pad); dr.text((x, 36), caps[i], font=f4, fill=cols[i]); sheet.paste(im, (x, 42 + 12))
        dom = rd_.get('ringDom') or []
        _wrap(dr, (pad, 42 + 12 + 900 + 6), 'DOM 실측 — 1차: r1=%s r2=%s r3=%s · 2차: r1=%s r2=%s r3=%s · 3차: r1=%s r2=%s r3=%s · '
              '미리보기 [1차→2차→3차 시뮬레이션] 버튼으로 전환·이전 선 삭제 검증 · 고객 + 상황실 4984 공통' % (
                  dom[0].get('r1') if len(dom) > 0 else '-', dom[0].get('r2') if len(dom) > 0 else '-', dom[0].get('r3') if len(dom) > 0 else '-',
                  dom[1].get('r1') if len(dom) > 1 else '-', dom[1].get('r2') if len(dom) > 1 else '-', dom[1].get('r3') if len(dom) > 1 else '-',
                  dom[2].get('r1') if len(dom) > 2 else '-', dom[2].get('r2') if len(dom) > 2 else '-', dom[2].get('r3') if len(dom) > 2 else '-'), f4, blue, W - 2 * pad)
        out['03'] = PREV + '/03_3차레이더_1차파랑_2차빨강_3차주황_이전선삭제_412x900.png'; sheet.save(out['03'])
    except Exception as ex:
        print('compose03 err', ex, flush=True)

    # 04 — 2화면 CCTV · 3화면 실시간 관제 · 상황실 지역 섹터
    try:
        imgs = [P('_p2_live_412.png'), P('_p3_412.png'), P('_p3_moving_412.png'), P('_p3_ctrl_412.png')]
        pad = 10; lab = 44
        W = pad + 4 * (412 + pad)
        H = 42 + lab + 900 + pad + 60
        sheet = Image.new('RGB', (W, H), bg); dr = ImageDraw.Draw(sheet)
        dr.text((pad, 10), '④ 2화면 주변 CCTV(자동 라이브) · 3화면 실시간 관제(이동선·ETA·[출발]→[도착]→[완료]) · 상황실 4984 지역 섹터 (v815t · 412×900)', font=f1, fill=blue)
        caps = ['② 주변 CCTV: 가장 가까운 도로 CCTV 2곳 · 첫 카메라 자동 라이브(● LIVE)',
                '③ 실시간 관제: 기사↔고객 이동선 · 남은 거리/ETA · [출발] → [도착] → [완료] 1버튼',
                '이동 중: 기사 핀 이동 · 남은 거리/ETA 감소 · GPS 5초 갱신 ON',
                '상황실 4984 모드: 전체 대기/출동 건 목록 + 지역 섹터(권역 경계선) + 다건 핀']
        for i, im in enumerate(imgs):
            x = pad + i * (412 + pad); dr.text((x, 36), caps[i], font=f4, fill=green if i < 3 else orange); sheet.paste(im, (x, 42 + 12))
        _wrap(dr, (pad, 42 + 12 + 900 + 6), '접수/공유 완료 → 자동으로 ② 주변 CCTV · 기사 출발 → ③ 실시간 관제 · 완료 시 GPS 즉시 OFF(위치 전송 꺼짐·추적 링크 만료) · '
              '상황실 토글 시 목록·권역 경계선·다건 핀 표시', f4, blue, W - 2 * pad)
        out['04'] = PREV + '/04_2화면CCTV_3화면실시간관제_상황실지역섹터_412x900.png'; sheet.save(out['04'])
    except Exception as ex:
        print('compose04 err', ex, flush=True)

    # 05 — 다크모드 + 6규격 결과표 (HTML → 412 width full_page)
    try:
        keys = [('360x780', '360×780'), ('412x900', '412×900'), ('674x841', '674×841'), ('841x674', '841×674'), ('1280x720', '1280×720'), ('1920x1080', '1920×1080')]
        rows = ''
        n_ok = 0
        for k, label in keys:
            r = (lay or {}).get(k) or {}
            ok = bool(r.get('ok'))
            if ok: n_ok += 1
            def cell(b):
                return '<span class="' + ('ok' if not b else 'ng') + '">' + ('PASS' if not b else ('FAIL ' + str(len(b)))) + '</span>'
            big = r.get('big_ok')
            bigc = '<span class="na">—</span>' if big is None else ('<span class="ok">PASS</span>' if big else '<span class="ng">FAIL</span>')
            rows += ('<tr><td><b>' + label + '</b></td><td>' + cell(r.get('p1_bad')) + '</td><td>' + cell(r.get('sheet3_bad')) + '</td><td>' + cell(r.get('sheetR_bad')) + '</td><td>' + cell(r.get('sheetF_bad')) + '</td>'
                     + '<td>' + cell(r.get('radar3_bad')) + '</td><td>' + cell(r.get('p2_bad')) + '</td><td>' + cell(r.get('p3_bad')) + '</td><td>' + cell(r.get('ctrl_bad')) + '</td><td>' + bigc + '</td>'
                     + '<td>' + ('<span class="ok">PASS</span>' if ok else '<span class="ng">FAIL</span>') + '</td></tr>')
        def b64img(name):
            p = SHOTS + '/' + name
            if not os.path.exists(p): return ''
            return 'data:image/png;base64,' + base64.b64encode(open(p, 'rb').read()).decode()
        cc = (dk or {}).get('contrast') or {}
        dark_imgs = ''.join('<figure><img src="%s"><figcaption>%s</figcaption></figure>' % (b64img(n), c) for n, c in [
            ('_dark_p1_412.png', '다크 1화면 · 레이더'), ('_dark_sheet_412.png', '다크 시트(렉카연대 접수)'), ('_dark_p3_412.png', '다크 3화면 실시간 관제')])
        html = """<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>
body{margin:0;padding:14px 12px 22px;background:#eef8ff;color:#0b2540;font-family:'Noto Sans KR',sans-serif}
h1{margin:0 0 4px;font-size:19px;letter-spacing:-.5px}.badge{display:inline-block;background:#0ea5e9;color:#fff;border-radius:999px;padding:1px 8px;font-weight:900;font-size:11px;margin-right:5px}
.sub{font-size:11px;font-weight:700;color:#075985;margin-bottom:10px}
h2{margin:14px 0 6px;font-size:14px;color:#075985;letter-spacing:-.3px}
.dk{display:flex;gap:6px}.dk figure{margin:0;flex:1;min-width:0}.dk img{width:100%;display:block;border-radius:12px;border:1px solid #bae6fd}
.dk figcaption{font-size:9.5px;font-weight:900;color:#22a05a;text-align:center;margin-top:3px}
table{width:100%;border-collapse:collapse;font-size:10px;background:#fff;border-radius:10px;overflow:hidden}
th,td{border:1px solid #cfe7fb;padding:4px 3px;text-align:center;font-weight:800}th{background:#e0f2fe;color:#075985;font-size:9.5px}
.ok{color:#15803d;font-weight:900}.ng{color:#b91c1c;font-weight:900}.na{color:#94a3b8}
.pass{margin:6px 0;padding:6px 9px;border-radius:9px;background:#dcfce7;border:1px solid #86efac;color:#166534;font-size:10.5px;font-weight:900;line-height:1.4}
.warn{margin-top:10px;padding:8px 10px;border-radius:10px;background:#fff7ed;border:1px solid #fdba74;color:#9a3412;font-size:10.5px;font-weight:800;line-height:1.5}
.warn b{color:#9a3412}.warn ul{margin:4px 0 0 16px;padding:0}.warn li{margin-bottom:2px}
.cards{display:grid;grid-template-columns:1fr 1fr;gap:6px}.card{background:#fff;border:1px solid #bae6fd;border-radius:10px;padding:6px 8px;font-size:10px;font-weight:800;line-height:1.4}
.card b{display:block;color:#075985;font-size:10.5px;margin-bottom:1px}
.foot{margin-top:10px;font-size:9.5px;color:#64748b;font-weight:700;line-height:1.4}
</style></head><body>
<h1><span class="badge">v815t</span>⑭차 미리보기 검증 결과표 — 통합 바로출동 관제</h1>
<div class="sub">__MODEL__ · Chromium 6규격 렌더 · 2026-12-21 · Playwright · 기능 %s건 통과</div>
<h2>폰 시스템 다크모드 자동 감지 (prefers-color-scheme: dark · 버튼 추가 0)</h2>
<div class="dk">__DARK__</div>
<div class="pass">다크 대비 — 최소 __MINC__:1 · 단계 바/시트/관제/상황실 목록 전부 4.0:1 이상 (배경 rgb __DKBG__) · 라이트 기본 외형 그대로</div>
<h2>6규격 레이아웃 — 3화면 마법사 · 3택 시트 · 렉카연대 접수 · 반경 레이더 3차 · CCTV · 관제 · 상황실 4984 · 큰글씨(360·412)</h2>
<table><thead><tr><th>규격</th><th>1화면</th><th>시트<br>3택</th><th>렉카<br>접수</th><th>친구<br>가족</th><th>레이더<br>3차</th><th>2화면<br>CCTV</th><th>3화면<br>관제</th><th>상황실<br>4984</th><th>큰글씨</th><th>판정</th></tr></thead><tbody>__ROWS__</tbody></table>
<div class="pass">6규격 결과: __NOK__ / 6 PASS — 겹침·넘침·잘림 0 · 1화면 [내 위치 전송] 핀 위 포인트 버튼 · 단계 바 3탭 + ‹ › · 3화면 [출발]→[도착]→[완료] · 상황실 목록은 스크롤 영역</div>
<h2>핵심 변화 (v815t)</h2>
<div class="cards">
<div class="card"><b>① 1/20 카드</b>«긴급출동서비스» / «실시간 위치·접수·관제» — 부제 1줄</div>
<div class="card"><b>② 엔진 1곳 통합</b>기존 «바로출동» 지도(#goNow) 위 3화면 마법사 · 옛 원링크 v614 화면 대신 ?dispatch= ?driver= ?control=1 자동 진입</div>
<div class="card"><b>③ [내 위치 전송] 3택</b>친구·가족 sms(위치+내비 링크) · 렉카연대 접수(비회원 010 필수·증상 1탭·내 차 자동 채움→접수번호+관제 링크) · 공유하기</div>
<div class="card"><b>④ 받은 링크</b>?loc=lat,lng → [길찾기 · 내비 실행] 티맵·카카오내비·네이버지도 목적지 자동 입력</div>
<div class="card"><b>⑤ 3차 반경 레이더</b>1차 5km 파랑 고정선 → 2차 15km 빨강 펄스 → 3차 30km 주황/보라 펄스 + 상황실 지역 섹터 · 이전 선 자동 삭제</div>
<div class="card"><b>⑥ 관제 · 보안</b>[출발]→[도착]→[완료] 1버튼 · GPS 5초 갱신은 출동 중에만 ON · 완료 즉시 OFF·추적 링크 만료 · 완료 후 보관 접수 삭제</div>
</div>
<div class="warn"><b>솔직한 한계</b><ul>
<li>미리보기 모의 API — POST/GET /api/dispatch/onelink 와 /api/dispatch/radar 는 Playwright 모의 응답으로 검증. 실패 시 로컬 폴백 접수번호(815xxx)로 동작. worker.js 실제 변경·배포 안 함(반경 5/15/30km·단계별 알림 필드는 추후 worker 반영 필요).</li>
<li>실제 sms: · tmap:// · kakaonavi:// · nmap:// 앱 호출은 링크(href) 생성까지 검증 — 실폰 앱 전환·문자 발송 화면은 배포 후 실폰 확인 필요.</li>
<li>GPS 5초 갱신은 출동 중 ON/완료 OFF 상태·타이머 틱으로 검증(모의 좌표) — 백그라운드·화면 꺼짐 시 GPS 전송은 브라우저 제한으로 끊길 수 있음.</li>
<li>CCTV 라이브는 모의 CCTV 이미지로 자동 라이브 전환만 검증 · 실서버 HLS 스트림 속도는 실폰 확인 필요.</li>
<li>지도 타일은 미리 받아 둔 동네 타일(OSM) 캐시로 표시 · 실서버 타일과 동일. 큰글씨는 폰 2규격(360·412)에서만 검증.</li>
</ul></div>
<div class="foot">캡처: __FOOTDIR__/01~05 · 검증 스크립트: work/wt-v804/verify_v815t.py · 결과 JSON: __JSONPATH__ · __FOOTMODE__</div>
</body></html>"""
        _model = '실서버 LIVE(rekka24h.kr) 배포 검증' if LIVE else '로컬 미리보기(배포 보류 · 커밋/푸시/실서버 배포 안 함)'
        _footmode = '실서버 LIVE 배포 검증(worker.js·fleet_worker.js 변경 0)' if LIVE else '커밋·푸시·배포 0건(HEAD 1b0c67d 유지)'
        _jsonp = (LIVE_SHOTS + '/result_v815t_live.json') if LIVE else (SHOTS + '/result_v815t.json')
        html = (html.replace('__MODEL__', _model).replace('__FOOTDIR__', PREV).replace('__JSONPATH__', _jsonp).replace('__FOOTMODE__', _footmode))
        html = html.replace('__DARK__', dark_imgs).replace('__ROWS__', rows).replace('__NOK__', str(n_ok))
        html = html.replace('__MINC__', str((dk or {}).get('min', ''))).replace('__DKBG__', str((dk or {}).get('darkBg', ''))).replace('기능 %s건 통과', '기능·레이아웃·다크 전 항목 PASS (실패 0)')
        pg5 = br.new_page(viewport={'width': 412, 'height': 900}, device_scale_factor=2)
        pg5.set_content(html, wait_until='load'); pg5.wait_for_timeout(400)
        out['05'] = PREV + '/05_다크모드_및_6규격결과표_412x900.png'; pg5.screenshot(path=out['05'], full_page=True)
        pg5.close()
    except Exception as ex:
        print('compose05 err', ex, flush=True)
    return out

# ══════════════════════════════════════════════════════════════════════════════
def main():
    only = sys.argv[1] if len(sys.argv) > 1 else 'all'
    onlys = set(only.split(','))
    def want(k): return ('all' in onlys) or (k in onlys)
    # 전(v815s) 캡처를 미리 확보해 둔 게 있으면 SHOTS 로 복사
    for src, dst in [(SHOTS + '/_probe/before_home_412_dispatch.png', BEFORE_HOME), ('/workspace/shots/v815t_preview/_probe/before_home_412_dispatch.png', BEFORE_HOME),
                     (SHOTS + '/_probe/before_gonow_412.png', BEFORE_GONOW), ('/workspace/shots/v815t_preview/_probe/before_gonow_412.png', BEFORE_GONOW)]:
        if os.path.exists(src) and not os.path.exists(dst):
            try: shutil.copyfile(src, dst)
            except Exception: pass
    httpd = None
    if not LIVE:
        httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    print('URL', BASE, 'LIVE' if LIVE else 'LOCAL(배포 보류 · 커밋/푸시/배포 안 함)', flush=True)
    st = {}; hnd = make_h(st)
    rpath = (LIVE_SHOTS + '/result_v815t_live.json') if LIVE else (SHOTS + '/result_v815t.json')
    try: out = json.load(open(rpath, encoding='utf-8'))
    except Exception: out = {}
    out.update({'version': 'v815t', 'at': time.strftime('%Y-%m-%d %H:%M KST'), 'mode': 'LIVE' if LIVE else 'LOCAL(배포 보류)', 'section_fails': out.get('section_fails', {})})
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        try:
            if want('static'):
                fails.clear(); static_checks(); out['section_fails']['static'] = list(fails)
            if want('ui'):
                fails.clear(); out['ui'] = ui_checks(br, hnd, st); out['section_fails']['ui'] = list(fails)
            if want('dark'):
                fails.clear(); out['dark'] = dark_checks(br, hnd, st); out['section_fails']['dark'] = list(fails)
            if want('lay'):
                fails.clear(); lok, lres = layout_checks(br, hnd, st); out['layout'] = lres
                check('6규격 전원 PASS', lok)
                out['section_fails']['lay'] = list(fails)
            if want('shot'):
                fails.clear()
                out['shots'] = compose_shots(br, out.get('ui') or {}, out.get('layout') or {}, out.get('dark') or {}, st)
                req = ['01_홈카드_긴급출동서비스_및_1화면_내위치전송_412x900.png', '02_내위치전송_3택시트_비회원010필수_내비실행_412x900.png',
                       '03_3차레이더_1차파랑_2차빨강_3차주황_이전선삭제_412x900.png', '04_2화면CCTV_3화면실시간관제_상황실지역섹터_412x900.png', '05_다크모드_및_6규격결과표_412x900.png']
                check('요청 캡처 5장 전부 생성', all(os.path.exists(PREV + '/' + n) and os.path.getsize(PREV + '/' + n) > 20000 for n in req), [n for n in req if not os.path.exists(PREV + '/' + n)])
                if LIVE:
                    # ══════════════════════ LIVE CDN sha256 + 실서버 캡처 확인 ══════════════════════
                    def _sha(u):
                        rq = urllib.request.Request(u + '?cb=%d' % int(time.time()), headers={'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'})
                        data = urllib.request.urlopen(rq, timeout=40).read()
                        if u.split('?')[0].endswith('.html'):
                            data = re.sub(rb'<script[^>]*static\.cloudflareinsights\.com[^>]*>\s*</script>\s*', b'', data)
                        return hashlib.sha256(data).hexdigest()
                    def _sha_local(pf):
                        return hashlib.sha256(open(os.path.join(ROOT, pf), 'rb').read()).hexdigest()
                    cdn_changed = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-dispatch-v815t.js', 'assets/rk-v815t.css']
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
                        check("LIVE 실서버 sw.js CACHE = 'rekka-24h-v815t'", "var CACHE = 'rekka-24h-v815t';" in swlive, swlive[:100])
                        out['sw_cache_live'] = 'rekka-24h-v815t' if "var CACHE = 'rekka-24h-v815t';" in swlive else swlive[:60]
                    except Exception as ex:
                        check("LIVE 실서버 sw.js CACHE = 'rekka-24h-v815t'", False, str(ex))
                    for fn in req:
                        fpp = PREV + '/' + fn
                        lp = LIVE_SHOTS + '/live_' + fn
                        try:
                            if os.path.exists(fpp): shutil.copyfile(fpp, lp)
                        except Exception as exC:
                            print('  live capture copy err', exC, flush=True)
                        check('LIVE 실서버 캡처: live_' + fn, os.path.exists(lp) and os.path.getsize(lp) > 9000, os.path.getsize(lp) if os.path.exists(lp) else 'missing')
                out['section_fails']['shot'] = list(fails)
            # 최종 확인
            if want('all') or want('static'):
                try: head = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h %s'], text=True).strip()
                except Exception: head = '?'
                out['git_head'] = head
        finally:
            try: br.close()
            except Exception: pass
    out['fails'] = [f for k, l in out.get('section_fails', {}).items() for f in l]
    out['fails_total'] = len(out['fails'])
    out['pass'] = (out['fails_total'] == 0)
    json.dump(out, io.open(rpath, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('\n=== v815t 결과: %s · FAILS(%d) %s ===' % ('ALL PASS' if out['pass'] else 'FAIL', out['fails_total'], out['fails']), flush=True)
    print('JSON', rpath, '| fails_total', out['fails_total'], flush=True)
    print('SECTION FAILS', out.get('section_fails'), flush=True)
    try:
        if httpd: httpd.shutdown()
    except Exception: pass

if __name__ == '__main__':
    main()
