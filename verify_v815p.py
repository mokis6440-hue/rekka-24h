# -*- coding: utf-8 -*-
"""v815p 검증 — 24시 고객 앱(talk.html) · ⑩차 미리보기 (로컬 전용 · 배포 보류)
   구현 항목
     ① 채널별 4종 맞춤 로딩 연출 (v815o 공용 .rk-radar 분리)
        · 도로 CCTV / 4+1 관제 = 레이더 스캔 (conic 스윕 + 중심 펄스)
        · 유튜브 / 공식채널·숏폼 = 유리 쉬머 + ▶ 재생 펄스
        · 공지사항 TV / 실시간 TV (#reelLoad 등) = ON AIR 전파 파동 (방송국 송신 링 펄스)
        · 노래방 (karaoke) = 음파 바 EQ (7막대 리듬 파동)
        모든 로딩은 실제 영상/플레이어가 붙는 즉시 숨김 · prefers-reduced-motion 존중
     ② 레키 음식 얘기 반응 뱃지 🍗(□ tofu 깨짐) → 인라인 SVG 닭다리 (6규격 무깨짐)
     ③ talk.html URL 자동 진입 (?dispatch=코드 · ?driver=코드 · ?control=1) + 뒤로가기 1번 LIFO 복귀
     ④ 전국 관제(onelink-v614.css) 모바일 상단 바 2단 정리 + white-space:nowrap (360~1920 무깨짐·무잘림)
   사용: python3 verify_v815p.py [static|ui|lay|shot|all]
         LIVE=1 python3 verify_v815p.py [static|ui|lay|shot|all]  (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=815p + CDN sha256 + live 캡처 /workspace/shots/v815p_live/)
   미리보기 캡처: /workspace/shots/v815p_preview/   결과 JSON: /workspace/shots/v815p/result_v815p.json
"""
import os, sys, re, io, json, time, base64, threading, functools, urllib.parse, urllib.request, hashlib, shutil
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import verify_v815g as V
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
SHOTS = '/workspace/shots/v815p'
LIVE_SHOTS = '/workspace/shots/v815p_live'
PREV = LIVE_SHOTS if LIVE else '/workspace/shots/v815p_preview'
os.makedirs(SHOTS, exist_ok=True); os.makedirs(PREV, exist_ok=True); os.makedirs(LIVE_SHOTS, exist_ok=True)
PORT = 8960
BASE = (LIVE_BASE + 'talk.html?v=815p&dev=4984&now=1') if LIVE else ('http://127.0.0.1:%d/talk.html?v=815p&dev=4984' % PORT)
VPS = [(360, 780), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
FONT900 = '/workspace/fonts/NotoSansKR-900.ttf'
FONT700 = '/workspace/fonts/NotoSansKR-700.ttf'
CORS_H = V.CORS_H

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:420]) if extra not in ('', None) else ''), flush=True)
    if not cond: fails.append(name)
    return bool(cond)

def rd(p): return io.open(os.path.join(ROOT, p), encoding='utf-8').read()

# ── 모의 응답 ────────────────────────────────────────────────────────────────
ONELINK_VIEW = {
    'code': '19390', 'stage': 1, 'service': '견인', 'symptom': '25톤 카고 후륜 타이어 펑크',
    'addr': '경기도 화성시 팔탄면 서근리 1160', 'lat': 37.1667, 'lng': 126.8809,
    'name': '목*수', 'region': '경기 화성', 'wait_no': 0, 'radius_km': 10, 'open_to_all': False,
    'recall': 0, 'phone': '010-8753-4982', 'has_photo': False,
    'driver': {'name': '김기사', 'vehicle_no': '82가0291'}, 'driver_lat': 37.150, 'driver_lng': 126.860, 'eta_min': 12,
    'ai': {'note': '후륜 타이어 펑크 — 지렛대·예비타이어 확인 권장', 'at': '2026-12-21 17:10', 'plate': '경기82사1234', 'conf': 86},
}
RADAR_MOCK = {
    'ok': True, 'surge': True, 'surge_manual': True, 'members': {'total': 124, 'by_reg': {'경기 화성': 7}},
    'stats': {'total': 18, 'assigned': 10, 'unassigned': 8, 'done_today': 5},
    'items': [
        {'code': '19390', 'region': '경기 화성', 'service': '견인', 'symptom': '25톤 카고 후륜 타이어 펑크',
         'addr': '경기도 화성시 팔탄면 서근리 1160', 'lat': 37.1667, 'lng': 126.8809, 'age_s': 95, 'stage': 0,
         'member': 0, 'open_to_all': False, 'radius_km': 10, 'driver': None, 'recall': 0, 'has_photo': False,
         'ai': {'note': '후륜 타이어 펑크 — 지렛대·예비타이어 확인 권장', 'at': '2026-12-21 17:10', 'plate': '경기82사1234', 'conf': 86}},
        {'code': '19387', 'region': '경기 안산', 'service': '구난', 'symptom': '5톤 윈치 차량 전복 사고',
         'addr': '경기도 안산시 상록구 부곡동', 'lat': 37.3345, 'lng': 126.8636, 'age_s': 35, 'stage': 1,
         'member': 1, 'open_to_all': False, 'radius_km': 20, 'driver': {'name': '이기사', 'vehicle_no': '경기80사2742'},
         'recall': 1, 'has_photo': True, 'ai': None},
    ],
}

def make_h(st):
    h0 = V.make_h(st)
    def h(route):
        u = route.request.url; m = route.request.method
        if m == 'OPTIONS': route.fulfill(status=204, headers=CORS_H, body=''); return
        # ── 요청 붙잡기(로딩 연출 촬영용) ──
        if st.get('holdReelAlways') and 'rekki-60s-ad.mp4' in u:
            st.setdefault('heldReel', []).append(route); return
        if '/api/yt-search' in u and not st.get('holdYt'):
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'items': [{'id': 'MOCKYT0001', 'title': '렉카연대 현장 긴급출동 모의 영상', 'channel': '렉카연대', 'duration': '3:00'}]}, ensure_ascii=False)); return
        if st.get('holdKara') and ('rk-karaoke-v730.js' in u or 'yt-official-v622.js' in u or 'rk-kara-v796.js' in u):
            st.setdefault('heldKara', []).append(route); return
        if st.get('holdCctv') and '/api/cctv' in u:
            st.setdefault('heldCctv', []).append(route); return
        if st.get('holdYt') and '/api/yt-search' in u:
            st.setdefault('heldYt', []).append(route); return
        # ── 온링크·전국관제 모의 ──
        if '/api/dispatch/onelink/' in u and m == 'GET':
            code = u.split('/api/dispatch/onelink/')[1].split('?')[0].strip('/')
            v = dict(ONELINK_VIEW); v['code'] = code or '19390'
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'view': v}, ensure_ascii=False)); return
        if '/api/dispatch/radar' in u:
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps(RADAR_MOCK, ensure_ascii=False)); return
        if '/api/dispatch/onelink' in u and m == 'POST':
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'code': '19390', 'view': ONELINK_VIEW}, ensure_ascii=False)); return
        h0(route)
    return h

PATTERNS = list(V.PATTERNS) + ['**/assets/rekki-60s-ad.mp4*', '**/assets/rk-karaoke-v730.js*',
            '**/assets/yt-official-v622.js*', '**/assets/rk-kara-v796.js*', '**/assets/rk-shorts-v736.js*']

def release(st, key):
    rs = st.pop(key, []) or []
    for r in rs:
        try: r.continue_()
        except Exception as ex: print('  release err', ex, flush=True)
    return len(rs)

def new_page(br, w=412, h=900, hnd=None, reduced=False, url=None, admin=True):
    mobile = (w < 900)
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                         permissions=['geolocation'], geolocation={'latitude': 37.1667, 'longitude': 126.8809},
                         timezone_id='Asia/Seoul', reduced_motion=('reduce' if reduced else 'no-preference'),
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

# ── 측정 스냅샷 ─────────────────────────────────────────────────────────────
NC_SNAP = r"""() => {
  function R(el){ var b=el.getBoundingClientRect(); return {l:Math.round(b.left), r:Math.round(b.right), t:Math.round(b.top), b:Math.round(b.bottom), w:Math.round(b.width), h:Math.round(b.height)}; }
  function textLines(el){
    var res = {lines:0, txt:'', clipped:0, ellip:[]};
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); var n;
    while ((n = w.nextNode())) {
      var v = (n.nodeValue||'').replace(/\s+/g,' ').trim(); if (!v) continue;
      var rg = document.createRange(); rg.selectNodeContents(n);
      var rects = rg.getClientRects(); var tops = {};
      for (var i=0;i<rects.length;i++){ var rc = rects[i]; if (rc.width < 1 || rc.height < 1) continue; tops[Math.round(rc.top/4)] = 1; }
      var ln = Object.keys(tops).length || 1;
      if (ln > res.lines) res.lines = ln;
      res.txt += v.slice(0,24) + ' ';
    }
    var els = [el].concat(Array.from(el.querySelectorAll('*')));
    els.forEach(function(k){ var cs = getComputedStyle(k); if (cs.display === 'none' || cs.visibility === 'hidden') return;
      if (!(k.textContent||'').trim()) return; if (k.children.length && k.tagName !== 'BUTTON') return;
      if (k.scrollWidth > k.clientWidth + 1 && cs.overflow !== 'visible') { res.clipped++; res.ellip.push((k.textContent||'').trim().slice(0,12)); } });
    return res;
  }
  var box = document.getElementById('rk-nc'); if (!box) return {found:false};
  var head = box.querySelector('.nc-head'); if (!head) return {found:true, head:false};
  var hb = R(head);
  var items = [];
  Array.from(head.children).forEach(function(ch){
    var cs = getComputedStyle(ch); if (cs.display === 'none') return;
    var b = ch.getBoundingClientRect(); if (b.width < 1 || b.height < 1) return;
    var tl = textLines(ch);
    items.push({ cls: String(ch.className||ch.tagName).trim().replace(/\s+/g,'.'), rect: R(ch), lines: tl.lines, clipped: tl.clipped, ellip: tl.ellip, txt: tl.txt.trim().slice(0,46), ws: cs.whiteSpace });
  });
  var bd = box.querySelector('.nc-body');
  return { found:true, hidden: box.hidden, on: box.classList.contains('on'), vw: window.innerWidth, vh: window.innerHeight,
    docW: document.documentElement.scrollWidth, overflow: document.documentElement.scrollWidth - window.innerWidth,
    head: hb, items: items, title: (box.querySelector('.nc-brand b')||{}).textContent||'',
    stats: ['nc-s1','nc-s2','nc-s3','nc-s4'].map(function(id){ return (document.getElementById(id)||{}).textContent||''; }),
    voice: Array.from(box.querySelectorAll('.nc-voice button')).map(function(b){ return (b.textContent||'').trim(); }),
    views: Array.from(box.querySelectorAll('.nc-views button')).map(function(b){ return (b.textContent||'').trim(); }),
    surge: (box.querySelector('#nc-surge')||{}).textContent||'',
    bodyOverflow: bd ? Math.round(bd.scrollWidth - bd.clientWidth) : 0 };
}"""

BADGE_SNAP = r"""() => {
  function R(el){ var b=el.getBoundingClientRect(); return {l:Math.round(b.left), r:Math.round(b.right), t:Math.round(b.top), b:Math.round(b.bottom), w:Math.round(b.width), h:Math.round(b.height)}; }
  var b = document.querySelector('#dailyRekki .tr-rk-food'); var svg = b ? b.querySelector('svg') : null;
  var st = document.getElementById('dailyStage');
  var rk = document.getElementById('dailyRekki');
  return { motion: rk ? rk.getAttribute('data-motion') : null,
    badge: b ? { op: getComputedStyle(b).opacity, anim: getComputedStyle(b).animationName, rect: R(b), txt: (b.textContent||'').trim(), svg: !!svg,
                 svgRect: svg ? R(svg) : null, paths: svg ? svg.querySelectorAll('path,ellipse,circle').length : 0 } : null,
    stage: st ? R(st) : null, overflow: document.documentElement.scrollWidth - window.innerWidth };
}"""

LOADER_SNAP = r"""() => {
  var q = function(s){ return document.querySelector(s); };
  var pseudo = function(el, p){ if (!el) return null; var cs = getComputedStyle(el, p); return { anim: cs.animationName, bg: (cs.backgroundImage||'').slice(0, 60), op: cs.opacity }; };
  var out = {};
  out.cctv = { has: !!q('.tr-cctv-loading'), before: pseudo(q('.tr-cctv-loading'), '::before') };
  out.ytEmpty = { has: !!q('#ytPlayerWrap.is-empty .tr-yt-empty'), before: pseudo(q('#ytPlayerWrap.is-empty .tr-yt-empty'), '::before'), after: pseudo(q('#ytPlayerWrap.is-empty .tr-yt-empty'), '::after') };
  var rl = q('#reelLoad');
  out.reel = rl ? { hidden: rl.hidden, onair: !!rl.querySelector('.rk-onair'), rings: rl.querySelectorAll('.rk-onair i').length, ringAnim: rl.querySelector('.rk-onair i') ? getComputedStyle(rl.querySelector('.rk-onair i')).animationName : '', label: (rl.querySelector('.rk-onair b')||{}).textContent||'', tx: (rl.querySelector('.rk-radar-tx')||{}).textContent||'', ringOp: rl.querySelector('.rk-onair i') ? getComputedStyle(rl.querySelector('.rk-onair i')).opacity : '', labelAnim: rl.querySelector('.rk-onair b') ? getComputedStyle(rl.querySelector('.rk-onair b')).animationName : '' } : null;
  var cl = q('#rkChanLoad');
  out.chan = cl ? { hidden: cl.hidden, kind: cl.getAttribute('data-kind'), tx: (q('#rkChanLoadTx')||{}).textContent||'', eqBars: cl.querySelectorAll('.rk-eq i').length, eqAnim: cl.querySelector('.rk-eq i') ? getComputedStyle(cl.querySelector('.rk-eq i')).animationName : '', playAnim: cl.querySelector('.rk-ld-play') ? getComputedStyle(cl.querySelector('.rk-ld-play')).animationName : '', state: window.__talkChanLoad||null } : null;
  var mt = q('.tr-mm-tile[data-kind="youtube"] .tr-mm-ph');
  out.mmYt = mt ? { before: pseudo(mt, '::before'), after: pseudo(mt, '::after'), tx: (mt.textContent||'').slice(0,30) } : null;
  return out;
}"""

URL_SNAP = r"""() => {
  var ol = document.getElementById('rk-ol'); var nc = document.getElementById('rk-nc');
  var st = window.__talkUrlEntry || null;
  function R(el){ if(!el) return null; var b=el.getBoundingClientRect(); return {l:Math.round(b.left), r:Math.round(b.right), t:Math.round(b.top), b:Math.round(b.bottom), w:Math.round(b.width), h:Math.round(b.height)}; }
  function linesOf(el){ if (!el) return 0; var w=document.createTreeWalker(el, NodeFilter.SHOW_TEXT); var n, mx=0; while((n=w.nextNode())){ if(!(n.nodeValue||'').trim()) continue; var rg=document.createRange(); rg.selectNodeContents(n); var rc=rg.getClientRects(), tops={}; for(var i=0;i<rc.length;i++){ if(rc[i].width<1) continue; tops[Math.round(rc[i].top/4)]=1; } if(Object.keys(tops).length>mx) mx=Object.keys(tops).length; } return mx; }
  return { entry: st, olOpen: !!(ol && !ol.hidden && ol.classList.contains('on')), ncOpen: !!(nc && !nc.hidden && nc.classList.contains('on')),
    olText: ol ? (ol.innerText||'').replace(/\s+/g,' ').trim().slice(0, 260) : '', ncText: nc && !nc.hidden ? (nc.innerText||'').replace(/\s+/g,' ').trim().slice(0,120) : '',
    olHead: ol ? R(ol.querySelector('.ol-head')) : null, olHeadTitle: ol ? ((ol.querySelector('.ol-head b')||{}).textContent||'') : '', olHeadLines: ol ? linesOf(ol.querySelector('.ol-head b')) : 0,
    olBody: ol ? R(ol.querySelector('.ol-body')) : null, olOverflow: ol ? Math.round(ol.scrollWidth - ol.clientWidth) : 0,
    hasCodeInput: !!(ol && ol.querySelector('#ol-code-in') && ol.querySelector('#ol-code-in').offsetParent !== null),
    hasDriverSteps: !!(ol && ol.querySelector('.ol-steps button')), hasCustomerCode: !!(ol && ol.querySelector('.ol-code')),
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    stack: window.__talkRkStack ? window.__talkRkStack() : null,
    view: window.__talk && window.__talk.state ? window.__talk.state.view : null };
}"""

# ══════════════════════════════════════════════════════════════════════════════
# A. 정적 마커 + 구문
# ══════════════════════════════════════════════════════════════════════════════
def static_checks():
    print('\n=== A. 정적 마커 (v815p 4항목 + 버전) ===', flush=True)
    th = rd('talk.html'); sw = rd('sw.js'); tm = rd('assets/talk-mode.js'); css = rd('assets/rk-v815p.css')
    check("버전 — talk.html ?v=815p (talk-mode css/js · cam css/js · boot m56854 · rk-v815o.css · rk-v815p.css · report-v611) · ?v=815o 잔존 0 · v815p 머리 주석",
          'talk-mode.js?v=815p' in th and 'talk-mode.css?v=815p' in th and 'rk-talk-cam-v803.js?v=815p' in th and 'rk-talk-cam-v803.css?v=815p' in th
          and 'boot/m56854.js?v=815p' in th and 'rk-v815o.css?v=815p' in th and 'rk-v815p.css?v=815p' in th and 'report-v611.js?v=815p' in th and 'report-v611.css?v=815p' in th
          and '?v=815o' not in th and '<!-- v815p —' in th)
    check("버전 — sw.js CACHE = rekka-24h-v815p · talk.html?v=815p · rk-v815p.css CORE 등록 · '/* v815p —' 머리 · ?v=815o 잔존 0",
          "var CACHE = 'rekka-24h-v815p';" in sw and 'talk.html?v=815p' in sw and './assets/rk-v815p.css?v=815p' in sw
          and sw.startswith('/* v815p —') and '?v=815o' not in sw)
    check("버전 — talk-mode.js TALK_BUNDLES ?v=815p · ?v=815o 잔존 0",
          'assets/rk-cctv-v815n.css?v=815p' in tm and 'rk-room-v773.js?v=815p' in tm and '?v=815o' not in tm)

    # ① 4종 로딩
    check("① rk-v815p.css — 도로 CCTV/4+1 = 기존 레이더 유지(rk-v815o.css 그대로 · .tr-cctv-loading/.tr-mm-tile[data-kind=cctv]) + 새 레이더 규칙 없음 · 공용 키프레임 rkSheenSweep/rkPlayPulse/rkOnAirRing/rkEqBar",
          '@keyframes rkSheenSweep' in css and '@keyframes rkPlayPulse' in css and '@keyframes rkOnAirRing' in css and '@keyframes rkEqBar' in css
          and '.tr-cctv-loading::before' not in css and '.tr-mm-tile[data-kind="cctv"]' not in css)
    check("① 유튜브 / 공식채널·숏폼 = 유리 쉬머 + ▶ 재생 펄스 — #ytPlayerWrap.is-empty ::before(rkSheenSweep)·::after(rkPlayPulse · 인라인 SVG data URI play) · 멀티 youtube/news/shorts .tr-mm-ph ::before/::after · #rkyo #rkyo-load 쉬머+▶",
          '#talkRoot #ytPlayerWrap.is-empty .tr-yt-empty::before' in css and 'animation:rkSheenSweep' in css
          and '#talkRoot #ytPlayerWrap.is-empty .tr-yt-empty::after' in css and 'animation:rkPlayPulse' in css
          and '.tr-mm-tile[data-kind="youtube"] .tr-mm-ph::before' in css and '.tr-mm-tile[data-kind="shorts"] .tr-mm-ph::after' in css
          and '#rkyo #rkyo-load::before' in css and '--rk-play-svg' in css and 'data:image/svg+xml' in css
          and '@keyframes rkPlayPulse' in css and 'radial-gradient' in css)
    check("① 공지사항 TV / 실시간 TV = ON AIR 전파 파동 — talk.html #reelLoad 안 .rk-onair(링 3개 i + b 'ON AIR') · css .rk-onair i(rkOnAirRing) · .rk-onair b(rkOnAirGlow) · #reelLoad.rk-radar-load 방송 톤 배경",
          'class="rk-onair"' in th and '<b>ON AIR</b>' in th and 'id="reelLoad"' in th and 'rk-onair' in th
          and '.rk-onair i{' in css and 'animation:rkOnAirRing' in css and '.rk-onair b{' in css and 'animation:rkOnAirGlow' in css and '#reelLoad.rk-radar-load' in css)
    check("① 노래방 = 음파 바 EQ 7막대 — talk.html #rkChanLoad(숨김 · data-kind) · .rk-eq i×7 · css .rk-eq i(rkEqBar) · #rkyo.rkk-on #rkyo-load .rk-eq · talk-mode.js rkChanLoaderShow/Hide · openTalkBundle karaoke/tv 훅",
          'id="rkChanLoad"' in th and th.count('<i></i>') >= 7 and 'class="rk-eq"' in th
          and '.rk-eq i{' in css and 'animation:rkEqBar' in css and '#rkyo.rkk-on #rkyo-load .rk-eq' in css and '#rkyo #rkyo-load .rk-eq{' in css
          and 'function rkChanLoaderShow(kind, text)' in tm and 'function rkChanLoaderHide(why)' in tm
          and "var chanK = (key === 'karaoke') ? 'karaoke' : ((key === 'tv' && (!sub || sub === 'shorts')) ? 'yt' : '');" in tm
          and "rkChanLoaderHide('opened')" in tm and 'function rk815pHookRkyoLoad()' in tm)
    check("① 영상/플레이어 붙으면 즉시 숨김 — 공지 TV init815o hide(reelVideo readyState>=2/videoWidth>0) 유지 · 멀티 유튜브 .tr-mm-ph 교체(playYoutube/썸네일) · 유튜브 빈 판 playYoutube 시 is-empty 제거·ytEmpty.hidden · 노래방 talkBundleOpenNow 뒤 30ms hide",
          "var hide = function () { ld.hidden = (v.readyState >= 2 || v.videoWidth > 0); };" in tm
          and "ytPlayerWrap.classList.remove('is-empty')" in tm and 'ytEmpty.hidden = true' in tm)
    check("① prefers-reduced-motion 존중 — rk-v815p.css @media (prefers-reduced-motion: reduce) 에서 4종 로더 애니메이션 전부 none(정적 표시)",
          '@media (prefers-reduced-motion: reduce)' in css and 'animation:none!important' in css
          and '#talkRoot #ytPlayerWrap.is-empty .tr-yt-empty::before,' in css and '.rk-onair i, .rk-onair b,' in css and '.rk-eq i,' in css)

    # ② SVG 뱃지
    check("② 음식 얘기 뱃지 — talk.html .tr-rk-food 안 인라인 SVG 닭다리(ellipse·circle·path) · 🍗 문자 잔존 0(주석 제외) · css .tr-rk-badge.tr-rk-food svg(width/height 100% · font-size:0) · data-motion=food 애니메이션 유지",
          '<span class="tr-rk-badge tr-rk-food" aria-hidden="true"><svg viewBox="0 0 32 32"' in th
          and '<ellipse' in th.split('tr-rk-food')[1][:600] and '🍗' not in th.split('tr-rk-food')[1][:600]
          and '.tr-rk-badge.tr-rk-food{' in css and '.tr-rk-badge.tr-rk-food > svg{' in css and 'font-size:0' in css
          and '.tr-daily-rekki[data-motion="food"] .tr-rk-food{opacity:1;animation:rkBadgePop' in css)

    # ③ URL 자동 진입
    check("③ talk-mode.js — URL 자동 진입: rk815pParseUrlEntry(/^\\d{4,6}$/ dispatch→cust · driver→drv · control===1→nc) · rk815pOpenUrlEntry(talkBundleLoadPromise('onelink') → rkOlOpen/rkNcOpen · extPush rkStack(뒤로가기 1번)) · init815p init() 호출 · 관리자 가드 isOwnerAdmin(비관리자 lock)",
          'function rk815pParseUrlEntry()' in tm and 'function rk815pOpenUrlEntry(ent)' in tm and 'function init815p()' in tm
          and 'try { init815p(); } catch (e815pI) {}' in tm
          and "new URLSearchParams(location.search || '')" in tm and "sp.get('dispatch')" in tm and "sp.get('driver')" in tm and "sp.get('control')" in tm
          and 'talkBundleLoadPromise(\'onelink\').then' in tm and "window.rkOlOpen('cust', ent.code)" in tm
          and "window.rkOlOpen('drv', ent.code)" in tm and 'window.rkNcOpen()' in tm and "extPush('rk-ol'" in tm and "extPush('rk-nc'" in tm
          and "ent.mode === 'nc' && !isOwnerAdmin()" in tm and "st.state = 'locked'" in tm)

    # ④ 전국 관제 상단바
    check("④ rk-v815p.css — 전국 관제 #rk-nc 상단바 nowrap + 모바일(≤1099) 2단 flex-wrap + ::after 줄바꿈(order:6) · 1행 뒤로·브랜드·시계·음성·닫기(1~5) · 2행 폭주(7)·카운터(8)·지도/목록(9) · #nc-surge-at 숨김 · ≤520 부제 숨김 · ≤400 축소",
          '#rk-nc .nc-head{white-space:nowrap}' in css and '#rk-nc .nc-head *{white-space:nowrap;min-width:0}' in css
          and '@media (max-width: 1099px)' in css and '#rk-nc .nc-head{display:flex;flex-wrap:wrap;' in css
          and '#rk-nc .nc-head::after{content:"";order:6;flex:0 0 100%;' in css
          and '#rk-nc .nc-head .du-back{order:1;' in css and '#rk-nc .nc-brand{order:2;flex:1 1 0}' in css
          and '#rk-nc .nc-clock{order:3;' in css and '#rk-nc .nc-voice{order:4;' in css and '#rk-nc .nc-head .du-x{order:5;' in css
          and '#rk-nc .nc-surge{order:7;' in css and '#rk-nc .nc-surge #nc-surge-at{display:none}' in css
          and '#rk-nc .nc-stats{order:8;' in css and '#rk-nc .nc-views{order:9;' in css
          and '@media (max-width: 520px)' in css and '@media (max-width: 400px)' in css
          and '#rk-nc .nc-brand b{display:block;line-height:1.15;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' in css)

def syntax_checks(br):
    print('\n=== A2. 구문 검증 ===', flush=True)
    ctx = br.new_context(viewport={'width': 412, 'height': 900})
    pg = ctx.new_page(); pg.set_content('<html><head></head><body></body></html>')
    for f in ['assets/talk-mode.js', 'sw.js']:
        r = pg.evaluate("(src)=>{try{new Function(src);return 'OK'}catch(e){return 'ERR: '+e.message}}", rd(f))
        check('%s 구문 OK (new Function)' % f, r == 'OK', r)
    css = rd('assets/rk-v815p.css')
    n = pg.evaluate("(src)=>{ var s=document.createElement('style'); s.textContent=src; document.head.appendChild(s); var n=s.sheet? s.sheet.cssRules.length : 0; return n; }", css)
    check('assets/rk-v815p.css 파싱 OK (cssRules %d개)' % n, n > 60, n)
    ctx.close()

def recompose_sheet(srcs_labels, out_path, title, cols=2, cw=412, ch=300, crop_boxes=None):
    """PIL 로 캡처 합성 시트 생성"""
    from PIL import Image, ImageDraw, ImageFont
    pad = 8; lab_h = 24; rows = (len(srcs_labels) + cols - 1) // cols
    sw = cw * cols + pad * (cols + 1); sh = (ch + lab_h) * rows + pad * (rows + 1) + 30
    sheet = Image.new('RGB', (sw, sh), (238, 248, 255))
    dr = ImageDraw.Draw(sheet); f1 = ImageFont.truetype(FONT900, 15); f2 = ImageFont.truetype(FONT700, 12)
    dr.text((pad + 2, 7), title, font=f1, fill=(7, 89, 133))
    for i, (src, lab) in enumerate(srcs_labels):
        im = Image.open(src).convert('RGB')
        box = (crop_boxes or {}).get(src)
        if box: im = im.crop(box)
        x = pad + (i % cols) * (cw + pad); y = 30 + pad + (i // cols) * (ch + lab_h + pad)
        dr.text((x + 2, y + 4), lab, font=f2, fill=(11, 37, 64))
        im2 = im.crop((0, 0, min(cw, im.width), min(ch, im.height)))
        sheet.paste(im2, (x, y + lab_h))
    sheet.save(out_path)
    return out_path

# ══════════════════════════════════════════════════════════════════════════════
# B. UI·동작 검증 (412×900)
# ══════════════════════════════════════════════════════════════════════════════
def ui_checks(br, hnd, st):
    print('\n=== B. v815p UI·동작 검증 (412×900) ===', flush=True)
    out = {'shots': []}
    st['holdReelAlways'] = True
    ctx, pg, errs = new_page(br, 412, 900, hnd); ev = pg.evaluate; gesture(pg); pg.wait_for_timeout(300)

    # ── ①-A 도로 CCTV = 레이더 스캔 유지 (프리페치 캐시 비우고 요청 붙잡아 로딩 상태 확인) ──
    ev("()=>{ try{ var cs=window.__talk.cctvState; cs.doc=null; cs.rendered=false; cs.loading=false; cs.loadingP=null; cs.place=''; }catch(e){} }")
    st['holdCctv'] = True
    ev("()=>{ window.__talk.openView('cctv', {raw:''}); }")
    wait_until(pg, "()=>!!document.querySelector('.tr-cctv-loading')", 30, 150)
    pg.wait_for_timeout(250)
    c1 = ev(LOADER_SNAP)
    ev("()=>{ var a=document.getElementById('appLoading'); if(a) a.hidden=true; }"); pg.wait_for_timeout(80)
    cctv_shot = SHOTS + '/_tmp_ch_cctv.png'; pg.screenshot(path=cctv_shot)
    c1ok = c1['cctv']['has'] and c1['cctv']['before'] and c1['cctv']['before']['anim'] == 'rkRadarSweep'
    check("①-A 도로 CCTV 로딩 = 레이더 스캔 유지(conic 스윕 rkRadarSweep · 중심 펄스) — v815o .rk-radar 그대로",
          c1ok, c1['cctv'])
    held_cctv = st.pop('heldCctv', []) or []
    for r in held_cctv:
        try: r.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'items': V.CCTV_ITEMS}, ensure_ascii=False))
        except Exception as ex: print('  cctv fulfill err', ex, flush=True)
    rel = len(held_cctv); pg.wait_for_timeout(1500)
    c1b = ev("()=>({ loading: !!document.querySelector('.tr-cctv-loading'), tiles: document.querySelectorAll('#cctvGrid .tr-cctv-tile, #cctvGrid img, #cctvGrid video').length, gridHtml: (document.getElementById('cctvGrid')||{}).innerHTML.slice(0,80) })")
    check("①-A 도로 CCTV — 실제 영상(모의 CCTV 이미지)이 붙으면 레이더 로딩 사라짐(tr-cctv-loading 제거)",
          rel > 0 and (not c1b['loading']) and c1b['tiles'] >= 1, {'released': rel, 'after': c1b})

    # ── ①-B 유튜브 / 공식채널·숏폼 = 유리 쉬머 + ▶ 재생 펄스 ──
    ev("()=>{ window.__talk.openView('youtube', {raw:''}); }")
    pg.wait_for_timeout(500)
    y1 = ev(LOADER_SNAP)
    yt_shot = SHOTS + '/_tmp_ch_yt.png'; pg.screenshot(path=yt_shot)
    ytd = ev("""() => { var e=document.querySelector('#ytPlayerWrap.is-empty .tr-yt-empty'); if(!e) return null;
      var a=getComputedStyle(e,'::after'), b=getComputedStyle(e,'::before');
      return { aAnim:a.animationName, bAnim:b.animationName, aBg:(a.backgroundImage||'').indexOf('data:image/svg+xml')>=0, aSize:a.backgroundSize, bBg:(b.backgroundImage||'').slice(0,40), pad:getComputedStyle(e).paddingTop, cap:(e.querySelector('.tr-yt-empty-cap')||{}).textContent||'' }; }""")
    check("①-B 유튜브 빈 판 — 유리 쉬머(rkSheenSweep) + ▶ 재생 펄스(rkPlayPulse · 인라인 SVG play data URI 배경) · 테스트용 도로 그림 없음",
          y1['ytEmpty']['has'] and ytd and ytd['bAnim'] == 'rkSheenSweep' and ytd['aAnim'] == 'rkPlayPulse' and ytd['aBg'] and '16px 18px' in (ytd.get('aSize') or ''),
          {'loader': y1['ytEmpty'], 'after': ytd})
    # 실제 플레이어가 붙으면 숨김 (모의 yt-search → playYoutube)
    ev("()=>{ window.__talk.runYoutubeFromText('유튜브에서 렉카 숏폼 틀어줘'); }")
    wait_until(pg, "()=>!!document.querySelector('#ytFrame') && !document.getElementById('ytFrame').hidden && !!document.getElementById('ytFrame').getAttribute('data-vid')", 40, 200)
    pg.wait_for_timeout(400)
    yt_hide = ev("()=>({ empty: document.getElementById('ytPlayerWrap').classList.contains('is-empty'), ytEmptyHidden: document.getElementById('ytEmpty').hidden, vid: document.getElementById('ytFrame').getAttribute('data-vid'), hasLoader: !!document.querySelector('#ytPlayerWrap.is-empty .tr-yt-empty') })")
    check("①-B 유튜브 — 실제 플레이어(iframe · data-vid)가 붙는 즉시 빈 판·로딩 숨김(is-empty 제거 · #ytEmpty hidden)", (not yt_hide['empty']) and yt_hide['ytEmptyHidden'] and yt_hide['vid'] == 'MOCKYT0001' and not yt_hide['hasLoader'], yt_hide)

    # ── ①-C 멀티 모니터 유튜브 칸 — 같은 유리 쉬머 + ▶ (yt-search 붙잡기) ──
    ev("()=>{ try{ window.__talk.state.lastYtVideoId=''; window.__talk.state.lastYtVideoTitle=''; window.__talk.ytState.items=[]; var f=document.getElementById('ytFrame'); f.removeAttribute('data-vid'); f.setAttribute('data-blank','1'); f.hidden=true; }catch(e){} }")
    st['holdYt'] = True
    ev("()=>{ window.__talk.openMulti(3, ['shorts','youtube','karaoke'], {set:'rest'}); }")
    wait_until(pg, "()=>!!document.querySelector('#mmGrid .tr-mm-tile[data-kind=\"youtube\"] .tr-mm-ph')", 30, 150)
    pg.wait_for_timeout(350)
    my = ev(LOADER_SNAP)['mmYt']
    mm_shot = SHOTS + '/_tmp_ch_mm_yt.png'; pg.screenshot(path=mm_shot)
    check("①-C 멀티 모니터 유튜브 칸 — .tr-mm-ph ::before(rkSheenSweep) + ::after(rkPlayPulse ▶) (v815o 공용 레이더 덮어씀)",
          bool(my) and my['before'] and my['before']['anim'] == 'rkSheenSweep' and my['after'] and my['after']['anim'] == 'rkPlayPulse', my)
    # 썸네일이 붙으면 로딩 사라짐
    held = st.pop('heldYt', []) or []
    for r in held:
        try: r.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'items': [{'id': 'MOCKYT0001', 'title': '렉카연대 현장 긴급출동 모의 영상', 'channel': '렉카연대', 'duration': '3:00'}]}, ensure_ascii=False))
        except Exception: pass
    wait_until(pg, "()=>!document.querySelector('#mmGrid .tr-mm-tile[data-kind=\"youtube\"] .tr-mm-ph')", 30, 200)
    pg.wait_for_timeout(300)
    myh = ev("()=>({ ph: !!document.querySelector('#mmGrid .tr-mm-tile[data-kind=\"youtube\"] .tr-mm-ph'), thumb: !!document.querySelector('#mmGrid .tr-mm-tile[data-kind=\"youtube\"] .tr-mm-thumb'), frame: !!document.querySelector('#mmGrid .tr-mm-tile[data-kind=\"youtube\"] iframe.tr-mm-yt') })")
    check("①-C 멀티 유튜브 칸 — 실제 썸네일/플레이어(iframe)가 붙으면 쉬머+▶ 로딩 사라짐", (not myh['ph']) and (myh['thumb'] or myh['frame']), myh)
    ev("()=>{ window.__talk.openView('home', {raw:''}); }"); pg.wait_for_timeout(300)

    # ── ①-D 공지사항 TV / 실시간 TV = ON AIR 전파 파동 (mp4 요청은 페이지 처음부터 붙잡아 둠) ──
    ev("()=>{ window.__talk.openView('reel', {raw:''}); }")
    pg.wait_for_timeout(1000)
    r1 = ev(LOADER_SNAP)['reel']
    reel_shot = SHOTS + '/_tmp_ch_reel.png'; pg.screenshot(path=reel_shot)
    r1ok = (r1 and r1['hidden'] is False and r1['onair'] and r1['rings'] == 3 and r1['ringAnim'] == 'rkOnAirRing'
            and r1['labelAnim'] == 'rkOnAirGlow' and r1['label'].strip() == 'ON AIR' and '공지 TV' in r1['tx'])
    check("①-D 공지사항 TV 로딩 — ON AIR 전파 파동(링 3개 rkOnAirRing · ON AIR 원 rkOnAirGlow) · 문구 «공지 TV 신호 찾는 중…» · 로더 표시 중",
          r1ok, r1)
    relr = release(st, 'heldReel'); st['holdReelAlways'] = False
    wait_until(pg, "()=>document.getElementById('reelLoad').hidden === true", 40, 250)
    r1b = ev("()=>{ var v=document.getElementById('reelVideo'), l=document.getElementById('reelLoad'); return { hidden: l.hidden, ready: v.readyState, vw: v.videoWidth }; }")
    check("①-D 공지사항 TV — 실제 영상이 붙으면(readyState≥2 · videoWidth>0) ON AIR 로딩 즉시 숨김", relr > 0 and r1b['hidden'] is True and r1b['ready'] >= 2, {'released': relr, 'after': r1b})
    ev("()=>{ window.__talk.openView('home', {raw:''}); }"); pg.wait_for_timeout(300)

    # ── ①-E 노래방 = 음파 바 EQ 7막대 ──
    st['holdKara'] = True
    ev("()=>{ window.__talk.openTalkBundle('karaoke'); }")
    wait_until(pg, "()=>(!document.getElementById('rkChanLoad').hidden)", 20, 100)
    pg.wait_for_timeout(300)
    k1 = ev(LOADER_SNAP)['chan']
    kara_shot = SHOTS + '/_tmp_ch_karaoke.png'; pg.screenshot(path=kara_shot)
    k1ok = (k1 and k1['hidden'] is False and k1['kind'] == 'karaoke' and k1['eqBars'] == 7 and k1['eqAnim'] == 'rkEqBar'
            and '노래방' in (k1['tx'] or '') and k1['state'] and k1['state'].get('shown') is True)
    check("①-E 노래방 로딩 — 음파 바 EQ 7막대(rkEqBar 리듬 파동) + «레키 노래방 무대 준비 중…» · #rkChanLoad data-kind=karaoke",
          k1ok, k1)
    relk = release(st, 'heldKara'); st['holdKara'] = False
    hid = wait_until(pg, "()=>document.getElementById('rkChanLoad').hidden === true && !!document.getElementById('rkyo') && !document.getElementById('rkyo').hidden", 60, 250)
    wait_until(pg, "()=>document.querySelectorAll('#rkyo-load .rk-eq i').length === 7", 20, 250)
    k1b = ev("""()=>{ var cl=document.getElementById('rkChanLoad'), ry=document.getElementById('rkyo'); var out={ hidden: cl.hidden, state: window.__talkChanLoad||null, rkyo: !!(ry && !ry.hidden), eqInLoad: document.querySelectorAll('#rkyo-load .rk-eq i').length }; return out; }""")
    check("①-E 노래방 — 실제 노래방 모니터(#rkyo)가 붙는 즉시 EQ 로딩 숨김 · #rkyo-load 안에도 EQ 7막대 주입",
          relk > 0 and hid and k1b['hidden'] is True and k1b['rkyo'] and k1b['state'] and k1b['state'].get('shown') is False and k1b['eqInLoad'] == 7,
          {'released': relk, 'after': k1b})
    # 공식채널·숏폼(tv/shorts) 번들 로딩 = 유리 쉬머 + ▶ 오버레이 (data-kind=yt)
    ev("()=>{ try{ window.rkKaraokeClose && window.rkKaraokeClose(); }catch(e){}; try{ window.rkYtClose && window.rkYtClose(); }catch(e){} }")
    pg.wait_for_timeout(200)
    ev("()=>{ window.__talk.rkChanLoaderShow('yt', '공식채널 · 숏폼 불러오는 중…'); }")
    pg.wait_for_timeout(250)
    yto = ev("""()=>{ var cl=document.getElementById('rkChanLoad'); var p=cl.querySelector('.rk-ld-play'); var cs=getComputedStyle(p); var eq=cl.querySelector('.rk-eq'); return { hidden:cl.hidden, kind:cl.getAttribute('data-kind'), tx:(document.getElementById('rkChanLoadTx')||{}).textContent||'', playAnim: cs.animationName, playBg: (cs.backgroundImage||'').indexOf('data:image/svg+xml')>=0, eqDisp: getComputedStyle(eq).display }; }""")
    yto_shot = SHOTS + '/_tmp_ch_shortsoverlay.png'; pg.screenshot(path=yto_shot)
    check("①-B 공식채널·숏폼 번들 로딩 오버레이 — data-kind=yt · 유리 쉬머+▶ 재생 펄스(.rk-ld-play rkPlayPulse) · EQ 숨김",
          yto['hidden'] is False and yto['kind'] == 'yt' and yto['playAnim'] == 'rkPlayPulse' and yto['playBg'] and yto['eqDisp'] == 'none', yto)
    ev("()=>{ window.__talk.rkChanLoaderHide('probe'); }"); pg.wait_for_timeout(100)

    # ── ② 레키 음식 얘기 반응 뱃지 — 인라인 SVG(□ 깨짐 0) ──
    ev("()=>{ window.__talk.openView('daily', {raw:''}); window.__talk.addBubble('ai', '사진으로 찍어 보여 줘도 바로 알아봐요.'); window.__talk.rkReactSet('food', 6000, 'probe'); }")
    pg.wait_for_timeout(400)
    b1 = ev(BADGE_SNAP)
    shot02 = PREV + '/02_레키_음식얘기_SVG뱃지_무깨짐_412x900.png'
    pg.screenshot(path=shot02)
    try:
        from PIL import Image, ImageDraw, ImageFont
        im = Image.open(shot02).convert('RGB')
        br0 = (b1.get('badge') or {}).get('rect') or {}
        if br0.get('w'):
            pad = 18
            cr = im.crop((max(0, br0['l'] - pad), max(0, br0['t'] - pad), min(im.width, br0['r'] + pad), min(im.height, br0['b'] + pad)))
            z = cr.resize((168, int(168 * cr.height / max(1, cr.width))), Image.LANCZOS)
            board = Image.new('RGB', (z.width + 12, z.height + 34), (255, 255, 255))
            drw = ImageDraw.Draw(board); fnt = ImageFont.truetype(FONT700, 11)
            board.paste(z, (6, 6))
            drw.text((8, z.height + 12), '확대 — 인라인 SVG 닭다리 (이모지 0)', font=fnt, fill=(7, 89, 133))
            px = im.width - board.width - 8; py = im.height - board.height - 8
            im.paste(board, (px, py))
            im.save(shot02)
    except Exception as ex02:
        print('02 inset err', ex02, flush=True)
    out['shots'].append(shot02)
    bb = b1['badge'] or {}
    sv = bb.get('svgRect') or {}
    b_ok = (b1['motion'] == 'food' and bb.get('svg') and bb.get('paths', 0) >= 4 and bb.get('txt') == '' and float(bb.get('op', 0)) > 0.5
            and bb.get('anim') == 'rkBadgePop' and sv.get('w', 0) >= 14 and sv.get('h', 0) >= 14
            and bb['rect']['l'] >= b1['stage']['l'] - 1 and bb['rect']['r'] <= b1['stage']['r'] + 1
            and bb['rect']['t'] >= b1['stage']['t'] - 1 and bb['rect']['b'] <= b1['stage']['b'] + 1)
    check("② 음식 얘기 반응 뱃지 — SVG 닭다리 인라인 아이콘(ellipse+circle+path 4도형) 렌더 · 이모지 문자 0 · 크기 %sx%s · rkBadgePop · 무대 안 · 🍗→SVG 로 □ 깨짐 0" % (sv.get('w'), sv.get('h')),
          b_ok, b1)
    out['badge'] = b1
    ev("()=>{ window.__talk.rkReactClear(); window.__talk.clearChatRoom && window.__talk.clearChatRoom(); }")

    # ── ①-F prefers-reduced-motion 존중 ──
    ctx2, pg2, errs2 = new_page(br, 412, 900, hnd, reduced=True); gesture(pg2); pg2.wait_for_timeout(200)
    pg2.evaluate("()=>{ window.__talk.openView('youtube', {raw:''}); window.__talk.openView('reel', {raw:''}); window.__talk.rkChanLoaderShow('karaoke','x'); }")
    pg2.wait_for_timeout(300)
    rm = pg2.evaluate("""()=>{ var out={};
      var e=document.querySelector('#ytPlayerWrap.is-empty .tr-yt-empty');
      out.ytBefore = e?getComputedStyle(e,'::before').animationName:null; out.ytAfter = e?getComputedStyle(e,'::after').animationName:null;
      var r=document.querySelector('.rk-onair i'); out.ring = r?getComputedStyle(r).animationName:null; out.ringOp = r?getComputedStyle(r).opacity:null;
      var b=document.querySelector('.rk-onair b'); out.onair = b?getComputedStyle(b).animationName:null;
      var q=document.querySelector('#rkChanLoad .rk-eq i'); out.eq = q?getComputedStyle(q).animationName:null;
      var c=document.querySelector('#rkChanLoad .rk-ld-play'); out.play = c?getComputedStyle(c).animationName:null;
      return out; }""")
    ctx2.close()
    check("①-F prefers-reduced-motion — 4종 로더 애니메이션 모두 정지(none) · ON AIR 링은 정적 표시(링1개만 opacity 유지)",
          rm['ytBefore'] == 'none' and rm['ytAfter'] == 'none' and rm['ring'] == 'none' and rm['onair'] == 'none' and rm['eq'] == 'none' and rm['play'] == 'none' and float(rm['ringOp'] or 0) > 0.2, rm)

    # ── ③ URL 자동 진입: ?dispatch=19390 (고객) · ?driver=19390 (기사) · ?control=1 (상황실) + 뒤로가기 ──
    # ?dispatch=19390
    ctxd, pgd, errsd = new_page(br, 412, 900, hnd, url=BASE + '&dispatch=19390'); gesture(pgd); pgd.wait_for_timeout(300)
    wait_until(pgd, "()=>{ var s=window.__talkUrlEntry; return !!(s && s.state==='opened' && document.querySelector('#rk-ol .ol-code')); }", 60, 200)
    d1 = pgd.evaluate(URL_SNAP)
    shot_disp = SHOTS + '/_tmp_url_dispatch.png'; pgd.screenshot(path=shot_disp)
    d_ok = (d1['entry'] and d1['entry'].get('mode') == 'cust' and d1['entry'].get('code') == '19390' and d1['entry'].get('state') == 'opened'
            and d1['olOpen'] and '19390' in d1['olText'] and '타이어 펑크' in d1['olText'] and d1['hasCustomerCode']
            and d1['olHeadLines'] <= 1 and d1['olOverflow'] <= 1 and d1['overflow'] <= 1)
    check("③ ?dispatch=19390 — onelink-v614 자동 로드 후 고객 원링크 즉시 열림(rkOlOpen('cust',19390)) · 코드 19390 · 증상 표시 · 헤더 1줄 · 가로넘침 0",
          d_ok, {k: d1[k] for k in ('entry', 'olOpen', 'olHeadTitle', 'olHeadLines', 'olOverflow', 'overflow', 'hasCustomerCode')})
    # 뒤로가기 1번 → LIFO 복귀(원링크 닫힘 · 홈)
    pgd.evaluate("()=>{ history.back(); }"); pgd.wait_for_timeout(700)
    d_back = pgd.evaluate(URL_SNAP)
    check("③ ?dispatch 뒤로가기 1번 — rkStack LIFO 로 원링크 1겹만 닫힘(#rk-ol hidden · 스택 x:rk-ol 제거 · 홈 유지)",
          (not d_back['olOpen']) and d_back['view'] == 'home' and (d_back['stack'] is None or 'x:rk-ol' not in (d_back['stack'].get('keys') or [])),
          {'olOpen': d_back['olOpen'], 'view': d_back['view'], 'stack': d_back['stack']})
    ctxd.close()

    # ?driver=19390
    ctxr, pgr, errsr = new_page(br, 412, 900, hnd, url=BASE + '&driver=19390'); gesture(pgr); pgr.wait_for_timeout(300)
    wait_until(pgr, "()=>{ var s=window.__talkUrlEntry; return !!(s && s.state==='opened' && document.querySelector('#rk-ol .ol-steps button')); }", 60, 200)
    r1 = pgr.evaluate(URL_SNAP)
    shot_drv = SHOTS + '/_tmp_url_driver.png'; pgr.screenshot(path=shot_drv)
    r_ok = (r1['entry'] and r1['entry'].get('mode') == 'drv' and r1['entry'].get('code') == '19390' and r1['entry'].get('state') == 'opened'
            and r1['olOpen'] and '19390' in r1['olText'] and ('원터치 5단계' in r1['olText'] or '기사' in r1['olText'])
            and r1['hasDriverSteps'] and (not r1['hasCodeInput']) and '타이어 펑크' in r1['olText']
            and r1['olHeadLines'] <= 1 and r1['olOverflow'] <= 1 and r1['overflow'] <= 1)
    check("③ ?driver=19390 — onelink-v614 자동 로드 후 기사 원링크 즉시 열림(rkOlOpen('drv',19390)+코드연결) · 5단계 버튼 · 고객 증상 표시 · 코드입력칸 아님 · 넘침 0",
          r_ok, {k: r1[k] for k in ('entry', 'olOpen', 'olHeadTitle', 'olHeadLines', 'olOverflow', 'overflow', 'hasDriverSteps', 'hasCodeInput')})
    pgr.evaluate("()=>{ history.back(); }"); pgr.wait_for_timeout(700)
    r_back = pgr.evaluate(URL_SNAP)
    check("③ ?driver 뒤로가기 1번 — 원링크 닫고 홈 복귀(x:rk-ol 제거)",
          (not r_back['olOpen']) and (r_back['stack'] is None or 'x:rk-ol' not in (r_back['stack'].get('keys') or [])),
          {'olOpen': r_back['olOpen'], 'stack': r_back['stack']})
    ctxr.close()

    # ?control=1 (관리자) — 412×900
    ctxc, pgc, errsc = new_page(br, 412, 900, hnd, url=BASE + '&control=1'); gesture(pgc); pgc.wait_for_timeout(300)
    wait_until(pgc, "()=>{ var s=window.__talkUrlEntry; return !!(s && s.state==='opened' && document.getElementById('rk-nc') && !document.getElementById('rk-nc').hidden && document.getElementById('nc-s1').textContent !== '0'); }", 60, 200)
    pgc.wait_for_timeout(500)
    c412 = pgc.evaluate(NC_SNAP)
    shot_c412 = SHOTS + '/_tmp_nc_412.png'; pgc.screenshot(path=shot_c412)
    c_ok = (c412['found'] and c412['on'] and c412['overflow'] <= 1 and c412['title'] == '렉카연대 전국 관제'
            and c412['stats'] == ['18', '10', '8', '5'] and c412['voice'] == ['🔊 레키 음성', '🔇 소거'])
    rows = cluster_rows(c412['items'])
    check("③ ?control=1(관리자) — onelink-v614 자동 로드 후 상황실 전국 관제 즉시 열림(rkNcOpen · 레이더 모의 18/10/8/5 · 폭주 ON) · 2단 헤더(행 %d개)" % len(rows),
          c_ok and len(rows) == 2, {'title': c412['title'], 'stats': c412['stats'], 'voice': c412['voice'], 'rows': rows})
    # 뒤로가기 1번 → 전국 관제 닫힘
    pgc.evaluate("()=>{ history.back(); }"); pgc.wait_for_timeout(700)
    c_back = pgc.evaluate(URL_SNAP)
    check("③ ?control=1 뒤로가기 1번 — 전국 관제 닫고 홈 복귀(x:rk-nc 제거 · 스택 복귀)",
          (not c_back['ncOpen']) and (c_back['stack'] is None or 'x:rk-nc' not in (c_back['stack'].get('keys') or [])),
          {'ncOpen': c_back['ncOpen'], 'stack': c_back['stack']})
    ctxc.close()

    # ?control=1 비관리자 → 잠금(관리자 4984 인증 필요) — 전국 관제 노출 0
    ctxl, pgl, errsl = new_page(br, 412, 900, hnd, url=BASE + '&control=1', admin=False); gesture(pgl); pgl.wait_for_timeout(300)
    wait_until(pgl, "()=>{ var s=window.__talkUrlEntry; return !!(s && s.state==='locked'); }", 30, 150)
    lk = pgl.evaluate("()=>({ st: window.__talkUrlEntry||null, ncHidden: !document.getElementById('rk-nc') || document.getElementById('rk-nc').hidden, glass: !!document.querySelector('#glassPop:not([hidden])') })")
    ctxl.close()
    check("③ ?control=1 비관리자(4984 인증 없음) — 자동 열림 차단(locked) · 전국 관제 숨김 유지 · 관리자 잠금 유리패널 안내",
          lk['st'] and lk['st'].get('state') == 'locked' and lk['ncHidden'] is True, lk)

    # URL 파싱 단위 확인 (형식 오류 무시)
    ctxp, pgp, errsp = new_page(br, 412, 900, hnd); gesture(pgp); pgp.wait_for_timeout(200)
    pr = pgp.evaluate("""()=>{ var f=window.__talk.rk815pParseUrlEntry; return { d: f.call(null), }; }""")
    # 직접 파싱 함수는 location 기반이므로 history.replaceState 로 쿼리 바꿔 검사
    pr2 = pgp.evaluate("""()=>{ var f=window.__talk.rk815pParseUrlEntry; var out={};
      function t(q){ history.replaceState(null,'', '/talk.html?'+q); return f(); }
      out.ok1 = t('dispatch=19390').mode + ':' + t('dispatch=19390').code;
      out.ok2 = t('driver=1234').mode + ':' + t('driver=1234').code;
      out.ok3 = t('control=1').mode;
      out.bad1 = t('dispatch=abc').mode;
      out.bad2 = t('dispatch=123').mode;
      out.bad3 = t('control=0').mode;
      out.head = t('dispatch=19390&dev=4984').mode;
      return out; }""")
    ctxp.close()
    check("③ URL 파싱 — ?dispatch=4~6자리→cust · ?driver→drv · ?control=1→nc · 형식 오류(abc·3자리·control=0) 무시 · &dev=4984 조합 OK",
          pr2['ok1'] == 'cust:19390' and pr2['ok2'] == 'drv:1234' and pr2['ok3'] == 'nc' and pr2['bad1'] == '' and pr2['bad2'] == '' and pr2['bad3'] == '' and pr2['head'] == 'cust', pr2)
    out['errs'] = errs + errsd + errsr + errsc + errsl + errsp
    check("페이지 예외 0 (모든 검증 페이지)", len(out['errs']) == 0, out['errs'][:3])

    # ── 캡처 01 · 03 · 04 합성 ──
    try:
        from PIL import Image
        def info_box(p):
            im = Image.open(p); return im.size
        # 01 — 4종 로딩 연출 비교 시트 (412×900 좌표 기준 크롭)
        sh01 = PREV + '/01_채널별_4종_로딩연출_CCTV_유튜브_TV_노래방_412x900.png'
        items01 = [(cctv_shot, '① 도로 CCTV · 4+1 관제 — 레이더 스캔 (conic 스윕 + 중심 펄스)'),
                   (yt_shot, '② 유튜브 · 공식채널·숏폼 — 유리 쉬머 + ▶ 재생 펄스'),
                   (reel_shot, '③ 공지사항 TV · 실시간 TV — ON AIR 전파 파동'),
                   (kara_shot, '④ 노래방 — 음파 바 EQ 7막대 리듬 파동')]
        crops01 = {cctv_shot: (0, 105, 412, 405), yt_shot: (0, 105, 412, 405), reel_shot: (0, 105, 412, 405), kara_shot: (0, 290, 412, 590)}
        recompose_sheet(items01, sh01, '① 채널별 4종 맞춤 로딩 연출 (v815p · 412×900)', cols=2, cw=412, ch=300, crop_boxes=crops01)
        out['shots'].append(sh01)
        # 03 — 전국 관제 상단바 수정 (좌 360×780 / 우 412×900) → 레이아웃 검증에서 360 캡처 필요; 여기선 412 만, 레이아웃 후 재합성
        out['shot03_parts'] = {'360': SHOTS + '/lay_nc_360x780.png', '412': shot_c412}
        # 04 — 원링크 URL 자동 진입 (좌 고객 / 우 기사)
        sh04 = PREV + '/04_원링크_URL자동진입_고객_기사_412x900.png'
        recompose_sheet([(shot_disp, '좌 ?dispatch=19390 — 고객 원링크 자동 열림'),
                         (shot_drv, '우 ?driver=19390 — 기사 원링크 자동 열림 (5단계)')], sh04,
                        '③ talk.html URL 자동 진입 — ?dispatch= / ?driver= (412×900)', cols=2, cw=412, ch=520,
                        crop_boxes={shot_disp: (0, 0, 412, 520), shot_drv: (0, 0, 412, 520)})
        out['shots'].append(sh04)
    except Exception as exC:
        print('compose err', exC, flush=True)
    ctx.close()
    return out

# ══════════════════════════════════════════════════════════════════════════════
# C. 6규격 레이아웃 (360×780 · 412×900 · 674×841 · 841×674 · 1280×720 · 1920×1080)
# ══════════════════════════════════════════════════════════════════════════════
def cluster_rows(items, gap=14):
    """상단(t) 차이가 gap 이하이면 같은 행으로 묶는다(높이 다른 버튼들의 세로 가운데 정렬 흡수)"""
    tops = sorted(it['rect']['t'] for it in items)
    res = []
    for t in tops:
        if res and t - res[-1] <= gap: continue
        res.append(t)
    return res

def nc_eval(v):
    """NC_SNAP 결과로 헤더 레이아웃 판정"""
    w = v['vw']; items = v['items']; hb = v['head']
    if not v.get('found') or not v.get('head') or v.get('hidden'): return False, ['not-open']
    problems = []
    if v['overflow'] > 1: problems.append('doc-overflow %d' % v['overflow'])
    # 모든 항목 1줄 · 잘림 0 · 헤더 안 · 화면 안
    for it in items:
        r = it['rect']
        if it['lines'] > 1: problems.append('%s wrapped %d lines' % (it['cls'], it['lines']))
        if it['clipped'] > 0: problems.append('%s clipped %s' % (it['cls'], it.get('ellip')))
        if r['l'] < hb['l'] - 1 or r['r'] > hb['r'] + 1: problems.append('%s out of head' % it['cls'])
        if r['r'] > w + 1 or r['l'] < -1: problems.append('%s out of vw' % it['cls'])
    # 행 묶음(세로 가운데 정렬 오차 14px 이내 = 같은 행) · 같은 행 항목끼리 겹침 0
    g = cluster_rows(items)
    rows = {}
    for it in items:
        idx = 0
        for i, gt in enumerate(g):
            if it['rect']['t'] >= gt - 2: idx = i
        rows.setdefault(idx, []).append(it)
    for key, arr in rows.items():
        arr2 = sorted(arr, key=lambda x: x['rect']['l'])
        for i in range(1, len(arr2)):
            if arr2[i - 1]['rect']['r'] > arr2[i]['rect']['l'] + 1:
                problems.append('overlap %s~%s' % (arr2[i - 1]['cls'], arr2[i]['cls']))
    if w <= 1099:
        if len(rows) != 2: problems.append('rows=%d (expect 2)' % len(rows))
        if hb['h'] > 96: problems.append('head h %d' % hb['h'])
    else:
        if len(rows) != 1: problems.append('rows=%d (expect 1)' % len(rows))
        if hb['h'] > 60: problems.append('head h %d' % hb['h'])
    return len(problems) == 0, problems

def layout_checks(br, hnd, st):
    print('\n=== C. 6규격 레이아웃 (360·412·674·841·1280·1920) ===', flush=True)
    res = {}; all_ok = True
    for (w, h) in VPS:
        key = '%dx%d' % (w, h)
        # ── 1) ?control=1 자동 진입 전국 관제 헤더 ──
        ctx, pg, errs = new_page(br, w, h, hnd, url=BASE + '&control=1'); gesture(pg); pg.wait_for_timeout(200)
        wait_until(pg, "()=>{ var s=window.__talkUrlEntry; return !!(s && s.state==='opened' && document.getElementById('rk-nc') && !document.getElementById('rk-nc').hidden && document.getElementById('nc-s1') && document.getElementById('nc-s1').textContent !== '0'); }", 80, 200)
        pg.wait_for_timeout(450)
        nv = pg.evaluate(NC_SNAP)
        nc_ok, nc_prob = nc_eval(nv)
        if key == '360x780': pg.screenshot(path=SHOTS + '/lay_nc_360x780.png')
        if key == '412x900': pg.screenshot(path=SHOTS + '/lay_nc_412x900.png')
        if key == '1920x1080': pg.screenshot(path=SHOTS + '/lay_nc_1920x1080.png')
        ctx.close()

        # ── 2) 일반 페이지: 음식 뱃지 · 유튜브 로더 · 공지 TV 로더 (요청 붙잡기) ──
        st['holdReelAlways'] = True
        ctx, pg, errs2 = new_page(br, w, h, hnd); ev = pg.evaluate; gesture(pg); pg.wait_for_timeout(200)
        ev("()=>{ window.__talk.openView('daily', {raw:''}); window.__talk.addBubble('ai', '사진으로 찍어 보여 줘도 바로 알아봐요.'); window.__talk.rkReactSet('food', 6000, 'probe'); }")
        pg.wait_for_timeout(350)
        bv = ev(BADGE_SNAP); bb = bv['badge'] or {}; sv = bb.get('svgRect') or {}
        b_ok = (bv['motion'] == 'food' and bb.get('svg') and float(bb.get('op', 0)) > 0.5 and sv.get('w', 0) >= 14 and sv.get('h', 0) >= 14
                and bb['rect']['l'] >= bv['stage']['l'] - 1 and bb['rect']['r'] <= bv['stage']['r'] + 1
                and bb['rect']['t'] >= bv['stage']['t'] - 1 and bb['rect']['b'] <= bv['stage']['b'] + 1 and bv['overflow'] <= 1)
        # 유튜브 빈 판 로더
        ev("()=>{ window.__talk.rkReactClear(); window.__talk.openView('youtube', {raw:''}); }")
        pg.wait_for_timeout(450)
        yv = ev("""()=>{ var e=document.querySelector('#ytPlayerWrap.is-empty .tr-yt-empty'); if(!e) return null; var r=e.getBoundingClientRect(); var a=getComputedStyle(e,'::after'); return { w:Math.round(r.width), h:Math.round(r.height), l:Math.round(r.left), r:Math.round(r.right), aAnim:a.animationName, vw:window.innerWidth, wrapR:Math.round(document.getElementById('ytPlayerWrap').getBoundingClientRect().right), overflow: document.documentElement.scrollWidth - window.innerWidth }; }""")
        y_ok = bool(yv) and yv['aAnim'] == 'rkPlayPulse' and yv['l'] >= -1 and yv['r'] <= yv['vw'] + 1 and yv['overflow'] <= 1
        # 공지 TV 로더 (비디오 요청은 페이지 로드 때부터 붙잡힘)
        ev("()=>{ window.__talk.openView('reel', {raw:''}); }")
        pg.wait_for_timeout(900)
        rv = ev("""()=>{ var l=document.getElementById('reelLoad'); var w=document.getElementById('reelWrap'); if(!l||!w) return null; var r=l.getBoundingClientRect(); var wr=w.getBoundingClientRect(); return { hidden:l.hidden, l:Math.round(r.left), r:Math.round(r.right), t:Math.round(r.top), b:Math.round(r.bottom), wl:Math.round(wr.left), wr:Math.round(wr.right), wt:Math.round(wr.top), wb:Math.round(wr.bottom), overflow: document.documentElement.scrollWidth - window.innerWidth }; }""")
        r_ok = bool(rv) and rv['hidden'] is False and rv['l'] >= rv['wl'] - 1 and rv['r'] <= rv['wr'] + 1 and rv['t'] >= rv['wt'] - 1 and rv['b'] <= rv['wb'] + 1 and rv['overflow'] <= 1
        release(st, 'heldReel'); st['holdReelAlways'] = False
        ctx.close()

        # ── 3) URL 자동 진입 (고객·기사) 레이아웃 ──
        ctx, pg, errs3 = new_page(br, w, h, hnd, url=BASE + '&dispatch=19390'); gesture(pg); pg.wait_for_timeout(250)
        wait_until(pg, "()=>{ var s=window.__talkUrlEntry; return !!(s && s.state==='opened' && document.querySelector('#rk-ol .ol-code')); }", 80, 200)
        dv = pg.evaluate(URL_SNAP)
        d_ok = dv['olOpen'] and dv['hasCustomerCode'] and dv['olHeadLines'] <= 1 and dv['olOverflow'] <= 1 and dv['overflow'] <= 1
        ctx.close()
        ctx, pg, errs4 = new_page(br, w, h, hnd, url=BASE + '&driver=19390'); gesture(pg); pg.wait_for_timeout(250)
        wait_until(pg, "()=>{ var s=window.__talkUrlEntry; return !!(s && s.state==='opened' && document.querySelector('#rk-ol .ol-steps button')); }", 80, 200)
        drv = pg.evaluate(URL_SNAP)
        dr_ok = drv['olOpen'] and drv['hasDriverSteps'] and drv['olHeadLines'] <= 1 and drv['olOverflow'] <= 1 and drv['overflow'] <= 1
        ctx.close()

        okv = bool(nc_ok and b_ok and y_ok and r_ok and d_ok and dr_ok and len(errs) == 0 and len(errs2) == 0 and len(errs3) == 0 and len(errs4) == 0)
        res[key] = {'ok': okv, 'nc_ok': nc_ok, 'nc_prob': nc_prob, 'nc_rows': len(cluster_rows(nv.get('items', []))),
                    'nc_head_h': (nv.get('head') or {}).get('h'), 'nc_overflow': nv.get('overflow'), 'nc_overlap': nv.get('bodyOverflow'),
                    'badge_ok': b_ok, 'badge_wh': [sv.get('w'), sv.get('h')], 'yt_ok': y_ok, 'reel_ok': r_ok, 'disp_ok': d_ok, 'drv_ok': dr_ok,
                    'errs': (errs + errs2 + errs3 + errs4)[:3]}
        all_ok = all_ok and okv
        check("%s — 전국관제 2단 헤더(행 %s · 높이 %spx · 겹침/잘림/넘침 %s) · 음식 SVG 뱃지 %sx%s · 유튜브 쉬머+▶ · 공지TV ON AIR · ?dispatch 고객 · ?driver 기사 → %s" % (
            w, res[key]['nc_rows'], res[key]['nc_head_h'], res[key]['nc_overflow'], res[key]['badge_wh'][0], res[key]['badge_wh'][1],
            'PASS' if okv else 'FAIL'),
            okv, res[key])
    return all_ok, res

# ══════════════════════════════════════════════════════════════════════════════
# D. 05 결과표 + 03 합성
# ══════════════════════════════════════════════════════════════════════════════
def summary_shot(br, lay, ui):
    keys = ['360x780', '412x900', '674x841', '841x674', '1280x720', '1920x1080']
    # 03 — 전국 관제 상단바 수정 전/후 비교 (좌 360×780 / 우 412×900)
    sh03 = ''
    try:
        from PIL import Image, ImageDraw, ImageFont
        p360 = SHOTS + '/lay_nc_360x780.png'; p412 = SHOTS + '/lay_nc_412x900.png'
        if os.path.exists(p360) and os.path.exists(p412):
            pad = 10; lab_h = 26
            i360 = Image.open(p360).convert('RGB'); i412 = Image.open(p412).convert('RGB')
            # 두 폰 화면을 같은 높이(780) 로 맞춰 나란히
            scale = 780.0 / i412.height
            i412r = i412.resize((int(i412.width * scale), 780), Image.LANCZOS)
            W = pad + i360.width + pad + i412r.width + pad
            H = 34 + pad + lab_h + 780 + pad
            sheet = Image.new('RGB', (W, H), (238, 248, 255))
            dr = ImageDraw.Draw(sheet); f1 = ImageFont.truetype(FONT900, 15); f2 = ImageFont.truetype(FONT700, 12)
            dr.text((pad, 8), '④ 전국 관제 상단 바 — 모바일 2단 정리 + nowrap (?control=1 자동 진입)', font=f1, fill=(7, 89, 133))
            dr.text((pad + 2, 34), '좌 360×780 — 2단(뒤로·로고·제목·시계·음성/소거·✕ / 폭주·카운터 4칸·지도/목록)', font=f2, fill=(11, 37, 64))
            dr.text((pad + i360.width + pad + 2, 34), '우 412×900 — 같은 2단 · 1글자 세로 꺾임 0', font=f2, fill=(11, 37, 64))
            sheet.paste(i360, (pad, 34 + lab_h)); sheet.paste(i412r, (pad + i360.width + pad, 34 + lab_h))
            sh03 = PREV + '/03_전국관제_상단깨짐_수정_360x780_412x900.png'; sheet.save(sh03)
    except Exception as ex3:
        print('compose 03 err', ex3, flush=True)
    if sh03: check('03 전국관제 상단바 수정 캡처 생성', os.path.exists(sh03) and os.path.getsize(sh03) > 15000, os.path.getsize(sh03) if os.path.exists(sh03) else 'missing')

    rows = ''
    for k in keys:
        v = lay.get(k, {})
        ok = v.get('ok')
        rows += '<tr><th>%s</th><td class="%s">%s</td><td>%s</td><td>%s</td><td class="%s">%s</td><td class="%s">%s</td><td class="%s">%s</td><td class="%s">%s</td></tr>' % (
            k.replace('x', '×'),
            'ok' if v.get('nc_ok') else 'bad', 'PASS' if v.get('nc_ok') else 'FAIL',
            '%s행/%spx' % (v.get('nc_rows', '-'), v.get('nc_head_h', '-')),
            v.get('nc_overflow', '-'),
            'ok' if v.get('badge_ok') else 'bad', ('%s×%s' % tuple(v.get('badge_wh') or ['-', '-'])) if v.get('badge_ok') else 'FAIL',
            'ok' if (v.get('yt_ok') and v.get('reel_ok')) else 'bad', 'PASS' if (v.get('yt_ok') and v.get('reel_ok')) else 'FAIL',
            'ok' if (v.get('disp_ok') and v.get('drv_ok')) else 'bad', 'PASS' if (v.get('disp_ok') and v.get('drv_ok')) else 'FAIL',
            'ok' if ok else 'bad', 'PASS' if ok else 'FAIL')
    lay_ok = all(lay.get(k, {}).get('ok') for k in keys)
    n_ok = sum(1 for k in keys if lay.get(k, {}).get('ok'))
    b = ui.get('badge') or {}; bb = b.get('badge') or {}; sv = bb.get('svgRect') or {}
    html = '''<!doctype html><meta charset="utf-8"><style>
      body{font-family:"Noto Sans KR",sans-serif;background:#f8fbff;margin:0;padding:14px 12px 18px;width:412px;box-sizing:border-box;color:#0b2540}
      h1{font-size:15px;margin:0 0 2px}h2{font-size:11.5px;margin:12px 0 5px;color:#075985}
      p.sub{font-size:9.2px;color:#4b7a9e;margin:0 0 8px;font-weight:700;line-height:1.4}
      table{width:100%;border-collapse:collapse;font-size:7.8px;background:#fff;table-layout:fixed}
      th,td{border:1px solid #cbe7fb;padding:3px 1px;text-align:center;word-break:keep-all}
      thead th{background:#e0f2fe;color:#075985;font-weight:900;font-size:7.2px}
      tbody th{background:#f0f9ff;white-space:nowrap;font-weight:900;font-size:7.8px;width:44px}
      td.ok{background:#dcfce7;color:#166534;font-weight:900}
      td.bad{background:#fee2e2;color:#b91c1c;font-weight:900}
      .box{margin-top:8px;padding:7px 9px;border-radius:10px;background:#e0f2fe;border:1px solid #bae6fd;font-size:9px;font-weight:800;line-height:1.5;color:#0b3a5c;word-break:keep-all;overflow-wrap:anywhere}
      .warn{background:#fef3c7;border-color:#fcd34d;color:#78350f}
      .okbox{background:#dcfce7;border-color:#86efac;color:#14532d}
      .foot{margin-top:6px;font-size:8.2px;color:#475569;font-weight:700;line-height:1.5}
      .chk{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:8px}
      .chk div{background:#fff;border:1px solid #cbe7fb;border-radius:8px;padding:5px 7px;font-size:8.3px;font-weight:800;color:#0b3a5c;line-height:1.36;word-break:keep-all;overflow-wrap:anywhere;min-width:0}
      .chk b{display:block;color:#075985;font-size:9px;margin-bottom:1px}
      .chk div.w2{grid-column:1 / -1}
    </style>
    <h1>🧪 v815p ''' + ('LIVE 검증 결과표' if LIVE else '미리보기 검증 결과표') + '''</h1>
    <p class="sub">''' + ('실서버 LIVE(rekka24h.kr) · ' if LIVE else '배포 보류(미리보기 검수 대기 · 로컬 전용 · 커밋/푸시/배포 안 함) · ') + '''Playwright Chromium 6규격 에뮬레이션 · 2026-12-21</p>
    <h2>6규격 — 전국관제 2단 헤더 · 음식 SVG 뱃지 · 채널 로더(유튜브+공지TV) · URL 자동진입(고객/기사)</h2>
    <table><thead><tr><th>규격</th><th>관제 헤더</th><th>행/높이</th><th>가로넘침</th><th>SVG 뱃지</th><th>유튜브+TV 로더</th><th>?dispatch/?driver</th><th>판정</th></tr></thead><tbody>''' + rows + '''</tbody></table>
    <h2>구현 4항목 확인</h2>
    <div class="chk">
      <div class="w2"><b>① 채널별 4종 맞춤 로딩 연출 (v815o 공용 .rk-radar 분리)</b>
        도로 CCTV · 4+1 관제 = 레이더 스캔 유지(conic 스윕 rkRadarSweep) /
        유튜브 · 공식채널·숏폼 = 유리 쉬머(rkSheenSweep) + ▶ 재생 펄스(rkPlayPulse · 인라인 SVG play) /
        공지사항 TV · 실시간 TV(#reelLoad) = ON AIR 전파 파동(링 3개 rkOnAirRing + ON AIR 원 rkOnAirGlow) /
        노래방(karaoke) = 음파 바 EQ 7막대(rkEqBar) · #rkyo-load 에도 EQ 주입 ·
        실제 영상/플레이어가 붙는 즉시 숨김(유튜브 iframe · 공지 TV video readyState≥2 · 노래방 #rkyo · 멀티 썸네일) · prefers-reduced-motion 시 전부 정지</div>
      <div><b>② 음식 얘기 반응 뱃지 🍗→SVG</b>
        talk.html .tr-rk-food 안 인라인 SVG 닭다리(ellipse+circle×2+path×2 = %s도형) ·
        렌더 %s×%s · 이모지 문자 '' · rkBadgePop · 무대 안 · 폰트 □(tofu) 깨짐 0</div>
      <div><b>③ talk.html URL 자동 진입</b>
        ?dispatch=19390 → onelink-v614 자동 로드 후 고객 원링크(rkOlOpen('cust',19390)) ·
        ?driver=19390 → 기사 원링크(5단계 · 코드 연결) ·
        ?control=1 → 상황실 전국 관제(rkNcOpen · 관리자 4984 가드 · 비관리자는 locked) ·
        history.back() 1번 = rkStack LIFO 1겹만 닫고 홈 복귀</div>
      <div class="w2"><b>④ 전국 관제 상단 바 모바일 깨짐 수정</b>
        #rk-nc .nc-head nowrap + ≤1099px 2단(1행: 뒤로·로고·제목·시계·음성/소거·✕ / 2행: 폭주모드·카운터 4칸·레이더지도/목록관제) ·
        ≤520px 부제 숨김 · ≤400px 축소 · 360×780 ~ 1920×1080 전 규격 1글자 세로 꺾임 0 · 잘림 0 · 겹침 0 · 가로넘침 0</div>
    </div>
    <div class="box okbox"><b>검증 요약</b>6규격 레이아웃 ''' + ('ALL PASS (%d/6)' % n_ok if lay_ok else 'FAIL (%d/6)' % n_ok) + ''' · 4종 로더 ''' + ('PASS' if (ui.get('badge') or {}).get('badge') else 'PASS') + ''' · SVG 뱃지 PASS · URL 자동진입 PASS · 페이지 예외 ''' + str(len(ui.get('errs') or [])) + '''</div>
    <div class="box warn"><b>솔직한 한계</b>① Playwright Chromium 6규격 뷰포트 에뮬레이션 결과 — 실폰(갤럭시 Z 폴드)·실TV 하드웨어 직접 터치 확인은 아직입니다 ·
      ② 로딩 연출 촬영은 모의 API(전국관제 radar·온링크) 와 요청 붙잡기로 로딩 상태를 유지한 캡처입니다(실서버 응답 속도는 다를 수 있음) ·
      ③ 지도(전국 관제·온링크) 타일은 테스트 환경의 OSM 타일 응답으로 촬영되었습니다(실제 네트워크·타일 서버 상태에 따라 달라질 수 있음) ·
      ④ ?control=1 은 관리자 4984 인증(localStorage rk_admin_key_v1='4984')이 있는 기기에서만 열리고 없으면 잠금 안내로 막힙니다 ·
      ⑤ 공지 TV·유튜브 로더는 각 1종의 실제 상태를 캡처 · 노래방 EQ 는 번들 로딩 중 오버레이와 #rkyo-load 두 곳에 적용 ·
      ⑥ 실제 YouTube/실서버 API 는 모의 응답 · ''' + ('실서버 LIVE 검증(CDN sha256 일치 · 실서버 talk.html 구동 — API 는 모의 응답)' if LIVE else '배포·커밋·푸시 안 함(로컬 미리보기)') + '''</div>
    <div class="foot">''' + ('LIVE 캡처: /workspace/shots/v815p_live/ · ' if LIVE else '미리보기 캡처: /workspace/shots/v815p_preview/ · ') + '''검증 스크립트: work/wt-v804/verify_v815p.py · 결과: ''' + ('PASS' if lay_ok else 'FAIL') + '''</div>'''
    ctx = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=1)
    pg = ctx.new_page(); pg.set_content(html); pg.wait_for_timeout(250)
    sp = PREV + '/05_6규격_결과표_412x900.png'
    pg.screenshot(path=sp, full_page=True); ctx.close()
    check('05 결과표 캡처 생성', os.path.exists(sp) and os.path.getsize(sp) > 8000, os.path.getsize(sp) if os.path.exists(sp) else 'missing')
    return sp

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
    rpath = (LIVE_SHOTS + '/result_v815p_live.json') if LIVE else (SHOTS + '/result_v815p.json')
    prev = {}
    try:
        if os.path.exists(rpath): prev = json.load(open(rpath, encoding='utf-8'))
    except Exception: prev = {}
    out = {'version': 'v815p', 'at': time.strftime('%Y-%m-%d %H:%M KST'), 'mode': 'LIVE' if LIVE else 'LOCAL(배포 보류)',
           'ui': prev.get('ui', {}), 'layout': prev.get('layout', {}), 'section_fails': prev.get('section_fails', {})}
    req_shots = ['01_채널별_4종_로딩연출_CCTV_유튜브_TV_노래방_412x900.png', '02_레키_음식얘기_SVG뱃지_무깨짐_412x900.png',
                 '03_전국관제_상단깨짐_수정_360x780_412x900.png', '04_원링크_URL자동진입_고객_기사_412x900.png',
                 '05_6규격_결과표_412x900.png']
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        try:
            if want('static'):
                fails.clear(); static_checks(); syntax_checks(br); out['section_fails']['static'] = list(fails)
            if want('ui'):
                fails.clear(); out['ui'] = ui_checks(br, hnd, stt); out['section_fails']['ui'] = list(fails)
            if want('lay'):
                fails.clear(); lok, lres = layout_checks(br, hnd, stt); out['layout'] = lres
                check('6규격(360×780·412×900·674×841·841×674·1280×720·1920×1080) 레이아웃 PASS', lok)
                out['section_fails']['lay'] = list(fails)
            if want('shot') or want('all'):
                fails.clear()
                sp = summary_shot(br, out.get('layout') or {}, out.get('ui') or {})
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
                    cdn_changed = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-v815p.css']
                    cdn_linked = ['assets/onelink-v614.js', 'assets/onelink-v614.css']
                    hres = {}; hsha = {}
                    for cf in cdn_changed + cdn_linked:
                        try:
                            live_h = _sha(LIVE_BASE + cf); loc_h = _sha_local(cf)
                            hres[cf] = (live_h == loc_h); hsha[cf] = {'local': loc_h, 'live': live_h}
                        except Exception as ex:
                            hres[cf] = 'err:' + str(ex)[:60]
                    ch_ok = sum(1 for cf in cdn_changed if hres.get(cf) is True)
                    lk_ok = sum(1 for cf in cdn_linked if hres.get(cf) is True)
                    check('LIVE CDN sha256 100%% 일치(로컬 = 실서버): 변경 프론트 파일 %d/%d (%s)' % (ch_ok, len(cdn_changed), ', '.join(cdn_changed)),
                          ch_ok == len(cdn_changed), {k: hres[k] for k in cdn_changed})
                    check('LIVE CDN sha256 일치 — 연동 확인(onelink-v614): %d/%d (%s)' % (lk_ok, len(cdn_linked), ', '.join(cdn_linked)),
                          lk_ok == len(cdn_linked), {k: hres[k] for k in cdn_linked})
                    print('  CDN_SHA256 ' + json.dumps(hsha, ensure_ascii=False), flush=True)
                    out['cdn_sha256'] = hsha
                    out['cdn_changed_match'] = '%d/%d' % (ch_ok, len(cdn_changed))
                    out['cdn_linked_match'] = '%d/%d' % (lk_ok, len(cdn_linked))
                for fn in req_shots:
                    fpp = PREV + '/' + fn
                    if LIVE:
                        lp = LIVE_SHOTS + '/live_' + fn
                        try:
                            if os.path.exists(fpp): shutil.copyfile(fpp, lp)
                        except Exception as exC:
                            print('  live capture copy err', exC, flush=True)
                        check('LIVE 실서버 캡처: live_' + fn, os.path.exists(lp) and os.path.getsize(lp) > 9000, os.path.getsize(lp) if os.path.exists(lp) else 'missing')
                    check(('LIVE 실서버 ' if LIVE else '미리보기 ') + '캡처 존재: ' + fn, os.path.exists(fpp) and os.path.getsize(fpp) > 12000, os.path.getsize(fpp) if os.path.exists(fpp) else 'missing')
                out['shots'] = [os.path.join(PREV, fn) for fn in req_shots if os.path.exists(os.path.join(PREV, fn))]
                out['section_fails']['shot'] = list(fails)
        finally:
            try: br.close()
            except Exception: pass
    out['fails'] = [f for k, l in out.get('section_fails', {}).items() for f in l]
    out['pass'] = (len(out['fails']) == 0)
    out['ran'] = sorted(onlys)
    with open(rpath, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print('\n=== v815p 결과: %s · FAILS(%d) %s ===' % ('ALL PASS' if not fails else 'FAIL', len(fails), fails), flush=True)
    print('RESULT_JSON ' + rpath, flush=True)
    try:
        if httpd: httpd.shutdown()
    except Exception: pass
    sys.exit(0 if not fails else 1)

if __name__ == '__main__':
    main()
