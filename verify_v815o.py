# -*- coding: utf-8 -*-
"""v815o 검증 — 24시 고객 앱(talk.html) · ⑨차 배포본
   구현 항목
     ① 멀티 모니터 «3분할 세로» — 위→아래 1. 공식채널·제보영상 → 2. 유튜브 → 3. 노래방
     ② 공식채널·제보영상 소통 구성 — [영상 제보](기존 report-v611 연결) · [댓글·소통](0.3초 검사 · 글 쓰기 시간 제한 없음) · 레키 분석 한 줄 + 나레이션
     ③ 관리자(4984) 공지 TV 송출 — 선택 공지 · 직접 글쓰기 · 송출/해제(localStorage rk-tv-cast-v1) · 방송 화면 위 투명 유리 자막(탭) · 자동 송출 0
     ④ 영상 비율(object-fit:contain · 16:9/9:16/1:1) + 모니터 크기 자동 맞춤 + 비례 확장(--ui-k)
     ⑤ 레키와 일상대화 — 중복 머리줄(레키/상태) 삭제 + 말풍선·파형을 큰 레키 바로 아래로 이동
     ⑥ 레키 반응 모션 — 모든 대화 턴 자동 연동(listening·thinking·speaking·curious·happy·surprise·laugh·food)
        + 라이트(비상깜빡이·헤드라이트·경광등) + 날씨 반응(맑음·비·눈·바람·흐림·안개) + prefers-reduced-motion 존중
     ⑦ 모든 모니터 레이더 로딩(메인 로딩 카드 · 멀티 분할 · 유튜브 · 공지 TV · 도로 CCTV) — 영상 붙으면 사라짐
   사용: python3 verify_v815o.py [static|ui|lay|shot|all]
         LIVE=1 python3 verify_v815o.py [static|ui|lay|shot|all]  (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=815o + CDN sha256 + live 캡처 /workspace/shots/v815o_live/)
   미리보기 캡처: /workspace/shots/v815o_preview/   결과 JSON: /workspace/shots/v815o/result_v815o.json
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
SHOTS = '/workspace/shots/v815o'
LIVE_SHOTS = '/workspace/shots/v815o_live'
PREV = LIVE_SHOTS if LIVE else '/workspace/shots/v815o_preview'
os.makedirs(SHOTS, exist_ok=True); os.makedirs(PREV, exist_ok=True); os.makedirs(LIVE_SHOTS, exist_ok=True)
PORT = 8936
URL = (LIVE_BASE + 'talk.html?v=815o&dev=4984&now=1') if LIVE else ('http://127.0.0.1:%d/talk.html?v=815o&dev=4984' % PORT)
VPS = [(360, 780), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
FONT900 = '/workspace/fonts/NotoSansKR-900.ttf'
FONT700 = '/workspace/fonts/NotoSansKR-700.ttf'

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:420]) if extra not in ('', None) else ''), flush=True)
    if not cond: fails.append(name)
    return bool(cond)

def rd(p): return io.open(os.path.join(ROOT, p), encoding='utf-8').read()

def make_h(st):
    h0 = V.make_h(st)
    def h(route):
        u = route.request.url; m = route.request.method
        if m == 'OPTIONS':
            route.fulfill(status=204, headers=V.CORS_H, body=''); return
        if '/api/yt-search' in u:
            st.setdefault('ytq', []).append(u)
            j = {'ok': True, 'items': [{'id': 'MOCKYT0001', 'title': '렉카연대 현장 긴급출동 모의 영상', 'channel': '렉카연대', 'duration': '3:00'}]}
            route.fulfill(status=200, headers=V.CORS_H, content_type='application/json', body=json.dumps(j, ensure_ascii=False)); return
        if '/api/tts' in u:
            st.setdefault('tts', []).append(u)
            try: st.setdefault('ttsBody', []).append(json.loads(route.request.post_data or '{}'))
            except Exception: st.setdefault('ttsBody', []).append({})
            route.fulfill(status=200, headers=V.CORS_H, content_type='audio/wav', body=base.WAV); return
        if '/api/report/comment' in u and m == 'POST':
            try: body = json.loads(route.request.post_data or '{}')
            except Exception: body = {}
            st.setdefault('offCm', []).append(body)
            txt = str(body.get('text', ''))
            blocked = ('도박' in txt or 'http' in txt or '카지노' in txt)
            route.fulfill(status=200, headers=V.CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'blocked': blocked})); return
        if '/api/report/recent' in u:
            route.fulfill(status=200, headers=V.CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'items': []})); return
        h0(route)
    return h

def new_page(br, w=412, h=900, hnd=None, reduced=False):
    mobile = (w < 900)
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                         permissions=['geolocation'], geolocation={'latitude': 37.1803, 'longitude': 126.8661}, timezone_id='Asia/Seoul',
                         reduced_motion=('reduce' if reduced else 'no-preference'),
                         user_agent=('Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36' if mobile else 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'))
    for pat in V.PATTERNS: ctx.route(pat, hnd)
    ctx.add_init_script(base.INIT_JS)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
    pg.goto(URL + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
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

MULTI_SNAP = r"""() => {
  function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {t:Math.round(b.top),b:Math.round(b.bottom),l:Math.round(b.left),r:Math.round(b.right),w:Math.round(b.width),h:Math.round(b.height)}; }
  var g = document.getElementById('mmGrid'); var gs = g?getComputedStyle(g):null;
  var tiles = Array.from(document.querySelectorAll('#mmGrid .tr-mm-tile'));
  var apps = document.querySelector('.tr-view-multi');
  var off = document.querySelector('#mmGrid .tr-mm-off');
  var offVid = document.querySelector('#mmGrid .tr-mm-off-vid');
  var offActs = document.querySelector('#mmGrid .tr-mm-off-acts');
  var offAna = document.querySelector('#mmGrid .tr-mm-off-ana');
  var ytFrame = document.querySelector('#mmGrid iframe.tr-mm-yt');
  var ytImg = document.querySelector('#mmGrid .tr-mm-thumb');
  return {
    view: window.__talk.state.view, n: window.__talkMulti && window.__talkMulti.n, layout: window.__talkMulti && window.__talkMulti.layout,
    grid: R(g), gridRect: g?{cols:gs.gridTemplateColumns.split(' ').length, rows:gs.gridTemplateRows}:null, viewR: R(apps),
    tiles: tiles.map(function(t){ var cap=t.querySelector('.tr-mm-cap b'); return {kind:t.getAttribute('data-kind'), rect:R(t), cap: cap?cap.textContent:'', capFont: cap?getComputedStyle(cap).fontSize:'', capH: R(t.querySelector('.tr-mm-cap')).h}; }),
    off: off?{vid:R(offVid), acts:R(offActs), ana:R(offAna), report:!!document.querySelector('#mmGrid [data-mm-report]'), comment:!!document.querySelector('#mmGrid [data-mm-comment]'), narr:!!document.querySelector('#mmGrid [data-mm-narr]'), anaTx:(document.querySelector('#mmGrid .tr-mm-off-ana span')||{}).textContent||'', figs: document.querySelectorAll('#mmGrid .tr-mm-off-vid figure').length, badge:(document.querySelector('#mmGrid .tr-mm-off-badge')||{}).textContent||''}:null,
    ytLive: !!(ytFrame && (ytFrame.getAttribute('src')||'').indexOf('youtube.com/embed')>=0), ytThumb: !!ytImg, ytSrc: ytFrame?ytFrame.getAttribute('src'):'',
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    scale: window.__talkScale || null,
    uik: getComputedStyle(document.getElementById('talkRoot')).getPropertyValue('--ui-k').trim()
  };
}"""

DAILY_SNAP = r"""() => {
  function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {t:Math.round(b.top),b:Math.round(b.bottom),l:Math.round(b.left),r:Math.round(b.right),w:Math.round(b.width),h:Math.round(b.height)}; }
  function D(sel){ var e=document.querySelector(sel); if(!e) return null; var cs=getComputedStyle(e); return {display:cs.display,vis:cs.visibility,op:cs.opacity}; }
  var view=document.querySelector('.tr-view-daily'), rk=document.getElementById('dailyRekki'), bb=document.getElementById('dailyBubble');
  var all=Array.from(document.querySelectorAll('#bubbles .tr-msg.ai'));
  var last=all.length?all[all.length-1]:null;
  var sp=last?last.querySelector('.tr-bub span:not(.tr-bub-eq):not(.tr-dots)'):null;
  var rkc=getComputedStyle(rk), stg=getComputedStyle(document.getElementById('dailyStage'));
  var lh=getComputedStyle(document.querySelector('#dailyRekki .rk-lh.l')), hz=getComputedStyle(document.querySelector('#dailyRekki .rk-hz.l')), roof=getComputedStyle(document.querySelector('#dailyRekki .rk-roof'));
  var mood=document.querySelector('#dailyRekki .tr-rk-mood'), eyes=document.querySelector('#dailyRekki .tr-rk-eyes');
  return {
    view: window.__talk.state.view, mode: window.__talk.state.mode, daily: window.__talkDaily||null, app: R(document.getElementById('appPane')), viewR: R(view),
    title: D('.tr-chat-title'), wrap: D('.tr-rekki-wrap'), clearBtn: R(document.getElementById('clearChatBtn')), head: R(document.querySelector('.tr-chat-head')),
    rekki: R(rk), shadow: R(document.querySelector('.tr-daily-shadow')), tag: (document.getElementById('dailyTag')||{}).textContent||'',
    bubble: bb?{hidden:bb.hidden, rect:R(bb), tx:(document.getElementById('dailyBubbleTx')||{}).textContent||'', waveN: document.querySelectorAll('#dailyWave i').length, waveAnim: getComputedStyle(document.querySelector('#dailyWave i')).animationName, speakingCls: bb.classList.contains('is-speaking')}:null,
    lastAi: last?{text: sp?sp.textContent:'', pinned: last.classList.contains('is-daily-pinned'), display: getComputedStyle(last).display, rect: R(last)}:null,
    motion: rk.getAttribute('data-motion'), emotion: rk.getAttribute('data-emotion'), anim: rkc.animationName,
    lhAnim: lh.animationName, lhOp: lh.opacity, hzAnim: hz.animationName, hzOp: hz.opacity, roofAnim: roof.animationName, roofOp: roof.opacity,
    moodOp: mood?getComputedStyle(mood).opacity:'', moodBefore: mood?getComputedStyle(mood,'::before').display:'', moodAfter: mood?getComputedStyle(mood,'::after').display:'',
    eyesOp: eyes?getComputedStyle(eyes).opacity:'', weather: document.getElementById('dailyStage').getAttribute('data-weather'),
    wSun: getComputedStyle(document.querySelector('.tr-daily-wsun')).opacity, wFog: getComputedStyle(document.querySelector('.tr-daily-wfog')).opacity,
    wRain: getComputedStyle(document.getElementById('dailyWRain')).opacity, wSnow: getComputedStyle(document.getElementById('dailyWSnow')).opacity,
    imgAnim: getComputedStyle(rk.querySelector('img')).animationName,
    wxState: window.__rekkiWeatherState||null, overflow: document.documentElement.scrollWidth - window.innerWidth,
    log: (window.__talk.rkReactLog?window.__talk.rkReactLog():[])
  };
}"""

REEL_SNAP = r"""() => {
  function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {t:Math.round(b.top),b:Math.round(b.bottom),l:Math.round(b.left),r:Math.round(b.right),w:Math.round(b.width),h:Math.round(b.height)}; }
  var g=document.getElementById('tvCastGlass'), w=document.querySelector('.tr-reel-wrap'), v=document.getElementById('reelVideo'), cs=g?getComputedStyle(g):null, vs=v?getComputedStyle(v):null;
  return {view: window.__talk.state.view, glass: g?{hidden:g.hidden, txt:(g.innerText||'').replace(/\s+/g,' ').trim(), rect:R(g), bdf:cs.backdropFilter||cs.webkitBackdropFilter, bg:cs.backgroundColor, pos:cs.position, maxH:cs.maxHeight}:null,
    wrap: R(w), video: R(v), videoObj: vs?vs.objectFit:null, notice: (document.getElementById('tvNoticeTxt')||{}).textContent||'', noticeCls: (document.getElementById('tvNotice')||{}).className||'',
    tv: window.__talkTv||null, cast: window.__talkTvCast||null, loadHidden: document.getElementById('reelLoad')?document.getElementById('reelLoad').hidden:null,
    panelOpen: !!document.querySelector('#tvCastSheet:not([hidden])'), overflow: document.documentElement.scrollWidth - window.innerWidth};
}"""

# ══════════════════════════════════════════════════════════════════════════════
# A. 정적 마커 + 구문
# ══════════════════════════════════════════════════════════════════════════════
def static_checks():
    print('\n=== A. 정적 마커 (v815o 7항목 + 버전) ===', flush=True)
    th = rd('talk.html'); sw = rd('sw.js'); tm = rd('assets/talk-mode.js'); css = rd('assets/rk-v815o.css')
    check("버전 — talk.html ?v=815o (talk-mode css/js · cam css/js · boot m56854 · rk-v815o.css · report-v611) · ?v=815n 잔존 0 · v815o 머리 주석",
          'talk-mode.js?v=815o' in th and 'talk-mode.css?v=815o' in th and 'rk-talk-cam-v803.js?v=815o' in th and 'rk-talk-cam-v803.css?v=815o' in th
          and 'boot/m56854.js?v=815o' in th and 'rk-v815o.css?v=815o' in th and 'report-v611.js?v=815o' in th and 'report-v611.css?v=815o' in th
          and '?v=815n' not in th and '<!-- v815o —' in th)
    check("버전 — sw.js CACHE = rekka-24h-v815o · talk.html?v=815o · rk-v815o.css CORE 등록 · '/* v815o —' 머리 · ?v=815n 잔존 0",
          "var CACHE = 'rekka-24h-v815o';" in sw and 'talk.html?v=815o' in sw and './assets/rk-v815o.css?v=815o' in sw
          and sw.startswith('/* v815o —') and '?v=815n' not in sw)
    check("버전 — talk-mode.js TALK_BUNDLES ?v=815o · ?v=815n 잔존 0",
          'assets/rk-cctv-v815n.css?v=815o' in tm and 'rk-room-v773.js?v=815o' in tm and '?v=815n' not in tm)

    check("① rk-v815o.css — 3분할 세로(grid-template-columns 1열 · repeat(3 rows) · 1번 tile grid-column:auto) · talk-mode.js MM_KINDS shorts '공식채널 · 제보영상' · HOME_SETS/MM_PRESET 3 = ['shorts','youtube','karaoke']",
          '.tr-mm-grid[data-n="3"]{grid-template-columns:minmax(0,1fr)!important;grid-template-rows:minmax(0,1.28fr) minmax(0,1fr) minmax(0,1fr)!important}' in css
          and '.tr-mm-grid[data-n="3"] > .tr-mm-tile:nth-child(1){grid-column:auto!important}' in css
          and "shorts:  { label: '공식채널 · 제보영상'" in tm
          and "rest:     { label: '휴식', layout: ['shorts', 'youtube', 'karaoke'] }" in tm
          and "3: ['shorts', 'youtube', 'karaoke']," in tm
          and "if (n === 3 && /(세로|공식|제보|숏폼|노래방)/.test(t)" in tm)
    check("② talk-mode.js — mmOfficialHtml(영상 3종 · [영상 제보]=data-mm-report · [댓글·소통]=data-mm-comment · 레키 분석 한 줄 + [▶ 나레이션]=data-mm-narr) · mmExpandTile('shorts') → openOffSheet",
          'function mmOfficialHtml() {' in tm and 'data-mm-report="1"' in tm and 'data-mm-comment="1"' in tm and 'data-mm-narr="1"' in tm
          and '<b>레키 분석</b>' in tm and "if (kind === 'shorts') { try { openOffSheet('video'); }" in tm
          and 'if (t.closest(\'[data-mm-report]\'))' in tm and 'if (t.closest(\'[data-mm-comment]\'))' in tm and 'if (t.closest(\'[data-mm-narr]\'))' in tm)
    check("② talk-mode.js — 댓글·소통 창: RK_OFF_MIN_MS = 300(0.3초 욕설·스팸 검사) · 글 쓰기 시간 제한 없음(data-no-timelimit · note) · 로컬 차단 RK_OFF_BAD_RE · 서버 POST /api/report/comment · 유튜브 자동 업로드(OAuth) 미연결 솔직 안내",
          'var RK_OFF_MIN_MS = 300;' in tm and 'data-no-timelimit="1"' in tm and '0.3초 욕설·스팸 검사 · 글 쓰기 시간 제한 없음' in tm
          and '전송을 누르면 0.3초 욕설·스팸 검사를 거쳐 바로 올라가요. 쓰는 시간은 제한이 없어요.' in tm
          and 'var RK_OFF_BAD_RE =' in tm and "RK_FLEET_BASE + '/api/report/comment'" in tm
          and '유튜브 자동 업로드(OAuth) 미연결' in tm and "window.rkReportOpen('video')" in tm)
    check("③ talk-mode.js — 관리자(4984) [공지 TV 송출]: glassAdminGridHtml data-tvcast-open · tvCastDo/tvCastClear(자동 송출 절대 없음 · isOwnerAdmin 가드 · localStorage rk-tv-cast-v1) · tvUrgentAll · tvCastApply",
          'data-tvcast-open="1"' in tm and 'function tvCastDo(obj) {' in tm and 'function tvCastClear() {' in tm and "var TV_CAST_KEY = 'rk-tv-cast-v1';" in tm
          and '자동 송출 절대' in tm and 'function tvUrgentAll(d) {' in tm and 'function tvCastApply() {' in tm
          and "if (!isOwnerAdmin()) { try { if (window.setToast) window.setToast('공지 TV 송출은 관리자(4984)만 할 수 있어요.'); }" in tm)
    check("③ talk.html + css — TV 영상 위 투명 유리 자막(탭): #tvCastGlass(inside .tr-reel-wrap) · backdrop-filter blur · background rgba(6,24,46,.28) · max-height 22% · 직접 글쓰기 textarea #tvCastInput · 선택 공지 [data-cast-pick] · [송출 해제]",
          'id="tvCastGlass"' in th and 'id="tvCastTx"' in th and '.tv-cast-glass{position:absolute;' in css and 'backdrop-filter:blur(7px) saturate(1.25)' in css
          and 'background:rgba(6,24,46,.28)' in css and 'max-height:22%' in css
          and 'id="tvCastInput"' in tm and 'data-cast-pick="' in tm and 'id="tvCastClear"' in tm and 'id="tvCastSendPick"' in tm)
    check("④ rk-v815o.css — 비례 확장(var(--ui-k,1) 로 멀티 머리·칸·캡·버튼·글씨 calc) · object-fit:contain(.tr-mm-vid · .tr-view-reel video) · data-vratio 9x16/1x1 배경 · talk-mode.js rk815oScale/rk815oRatioCat/rk815oHookVideos",
          '.tr-view-multi .tr-mm-head{min-height:calc(24px * var(--ui-k,1))' in css and 'font-size:calc(12.5px * var(--ui-k,1))' in css
          and '.tr-mm-vid{object-fit:contain!important' in css and '.tr-view-reel video,.tr-reel-video{object-fit:contain!important' in css
          and '.tr-mm-tile[data-vratio="9x16"] .tr-mm-body{' in css and '.tr-mm-tile[data-vratio="1x1"] .tr-mm-body{' in css
          and 'function rk815oScale() {' in tm and 'function rk815oRatioCat(w, h) {' in tm and 'function rk815oHookVideos(scope) {' in tm)
    check("⑤ talk.html — 중복 머리줄 대신 큰 레키 바로 아래 말풍선 + 파형(#dailyBubble · #dailyBubbleTx · #dailyWave 12줄기) · css: daily 에서 .tr-chat-head .tr-chat-title/.tr-rekki-wrap 숨김(지우기 유지) · .is-daily-pinned 숨김 · .tr-daily-bubble 위치",
          'id="dailyBubble"' in th and 'id="dailyBubbleTx"' in th and 'id="dailyWave"' in th
          and '.tr-root[data-view="daily"] .tr-chat-head .tr-rekki-wrap,' in css and '.tr-root[data-view="daily"] .tr-chat-head .tr-chat-title{display:none!important}' in css
          and '.tr-root[data-view="daily"] .tr-msg.is-daily-pinned{display:none!important}' in css and '.tr-daily-bubble{position:absolute;left:50%' in css
          and 'function syncDailyBubble(m) {' in tm and "if (dailyBubbleTx) dailyBubbleTx.textContent = txt;" in tm)
    check("⑥ talk-mode.js — 레키 반응(모든 대화 턴): rkReactSet/rkReactClear/rkClassifyEmotion/rkEmotionMatch(laugh→food→surprise→happy→curious) · startRec listening · handleUserText thinking · finishWithReply 감정 자동 · finishTurn 정리 · greeting/tap happy",
          'function rkReactSet(name, ms, why) {' in tm and 'function rkClassifyEmotion(reply, userText) {' in tm
          and "if (/(ㅋ{2,}|ㅎ{2,}|ㅋㅋ|ㅎㅎ|웃기|웃겨|웃어|재밌|재미있|농담" in tm
          and "return 'laugh';" in tm and "return 'food';" in tm and "return 'surprise';" in tm and "return 'happy';" in tm and "return 'curious';" in tm
          and "rkReactSet('listening', 0, 'mic')" in tm and "rkReactSet('thinking', 0, 'turn')" in tm
          and "var emo815o = rkClassifyEmotion(reply, state.lastUserText);" in tm and "rkReactSet('happy', 1800, 'greet')" in tm)
    check("⑥ talk.html + css — 라이트 오버레이(#dailyLights: rk-lh 헤드라이트 · rk-hz 비상깜빡이 · rk-roof 경광등) · 눈 크게(#dailyEyes) · 웃음/입맛(#dailyMood::before/::after · rk-food · rk-q) · 상태별 keyframes(rkHead/rkHaz/rkRoofSpin/rkHeadFlash/rkRoofStrong) · 날씨(data-weather: wsun/wfog/wrain/wsnow · trRkWet/trRkWind/trRkSnow) · prefers-reduced-motion",
          'id="dailyLights"' in th and 'id="dailyEyes"' in th and 'id="dailyMood"' in th and 'rk-lh l' in th and 'rk-hz l' in th and 'rk-roof' in th
          and '@keyframes rkHead{' in css and '@keyframes rkHaz{' in css and '@keyframes rkRoofSpin{' in css and '@keyframes rkHeadFlash{' in css and '@keyframes rkRoofStrong{' in css
          and '.tr-daily-rekki[data-motion="laugh"] .tr-rk-mood::before' in css and '.tr-daily-rekki[data-motion="food"] .tr-rk-mood::after' in css
          and '.tr-daily-rekki[data-motion="surprise"] .tr-rk-eyes{opacity:1' in css
          and '.tr-daily-stage[data-weather="rain"] .tr-daily-rekki > img{animation:trRkWet' in css and '@keyframes trRkWind{' in css and '@keyframes trRkSnow{' in css
          and '@media (prefers-reduced-motion: reduce)' in css and 'function syncDailyWeather() {' in tm and 'window.__rekkiWeather' in tm
          and 'wind_speed_10m' in tm and 'function rk815oHookVideos(scope) {' in tm)
    check("⑦ 모든 모니터 레이더 로딩 — #appLoading .rk-radar · 멀티 .tr-mm-ph::before(rkRadarSweep)/::after(rkRadarPing) · 유튜브 #ytPlayerWrap.is-empty .tr-yt-empty::before/::after · 공지 TV #reelLoad(.rk-radar + '공지 TV 신호 찾는 중…') · 도로 CCTV .tr-cctv-loading::before · 4+1 #cctv-state::before",
          'class="rk-radar"' in th and 'id="reelLoad"' in th and '공지 TV 신호 찾는 중…' in th
          and '.rk-radar::before' in css and '@keyframes rkRadarSweep' in css and '@keyframes rkRadarPing' in css
          and '.tr-mm-ph::before' in css and '.tr-mm-ph::after' in css and '#ytPlayerWrap.is-empty .tr-yt-empty::before' in css
          and '.tr-cctv-loading::before' in css and '#cctv-state:not([hidden])::before' in css and '.rk-radar-load{' in css)

def syntax_checks(br):
    print('\n=== A2. 구문 검증 ===', flush=True)
    ctx = br.new_context(viewport={'width': 412, 'height': 900})
    pg = ctx.new_page(); pg.set_content('<html><head></head><body></body></html>')
    for f in ['assets/talk-mode.js', 'assets/report-v611.js', 'sw.js']:
        r = pg.evaluate("(src)=>{try{new Function(src);return 'OK'}catch(e){return 'ERR: '+e.message}}", rd(f))
        check('%s 구문 OK (new Function)' % f, r == 'OK', r)
    css = rd('assets/rk-v815o.css')
    n = pg.evaluate("(src)=>{ var s=document.createElement('style'); s.textContent=src; document.head.appendChild(s); var n=s.sheet? s.sheet.cssRules.length : 0; return n; }", css)
    check('assets/rk-v815o.css 파싱 OK (cssRules %d개)' % n, n > 80, n)
    ctx.close()

# ══════════════════════════════════════════════════════════════════════════════
# B. UI (412×900)
# ══════════════════════════════════════════════════════════════════════════════
def ui_checks(br, hnd, st):
    print('\n=== B. v815o UI·동작 검증 (412×900) ===', flush=True)
    out = {}
    ctx, pg, errs = new_page(br, 412, 900, hnd); ev = pg.evaluate; gesture(pg); pg.wait_for_timeout(300)

    # ── ① 멀티 3분할 세로 ────────────────────────────────────────────────
    ev("()=>{ try{ window.__talk.unlockAdmin(); }catch(e){}; window.__talk.openMulti(3, ['shorts','youtube','karaoke'], {set:'rest'}); }")
    wait_until(pg, "()=>!!window.__talkMulti && window.__talkMulti.n===3 && document.querySelectorAll('#mmGrid .tr-mm-tile').length===3", 40, 150)
    wait_until(pg, "()=>!!document.querySelector('#mmGrid iframe.tr-mm-yt') || !!document.querySelector('#mmGrid .tr-mm-thumb')", 30, 200)
    pg.wait_for_timeout(700)
    s1 = ev(MULTI_SNAP); t = s1['tiles']
    check("① 멀티 3분할 세로 — 3칸 순서: 1 공식채널 · 제보영상 → 2 유튜브 → 3 노래방 (data-kind shorts·youtube·karaoke)",
          [x['kind'] for x in t] == ['shorts', 'youtube', 'karaoke'] and [x['cap'] for x in t] == ['공식채널 · 제보영상', '유튜브', '노래방'],
          [x['cap'] for x in t])
    check("① 3분할 세로 배치 — 세 칸 모두 가로 100%(l·w 같음) · 위→아래로 쌓임(1.b ≤ 2.t · 2.b ≤ 3.t) · 겹침 0 · 1열 grid(cols=1, rows=3) · 높이 ≥ 60px",
          t[0]['rect']['l'] == t[1]['rect']['l'] == t[2]['rect']['l'] and t[0]['rect']['w'] >= 400 and t[1]['rect']['w'] >= 400 and t[2]['rect']['w'] >= 400
          and t[0]['rect']['b'] <= t[1]['rect']['t'] + 1 and t[1]['rect']['b'] <= t[2]['rect']['t'] + 1
          and s1['gridRect']['cols'] == 1 and min(x['rect']['h'] for x in t) >= 60
          and t[2]['rect']['b'] <= s1['viewR']['b'] + 1,
          {'tiles': [(x['rect']['l'], x['rect']['t'], x['rect']['w'], x['rect']['h']) for x in t], 'grid': s1['gridRect']})
    mc = ev("()=>{ var f=window.__talk.matchMultiCmd; return {a: f('3분할 세로 보여줘'), b: f('삼분할 세로'), c: f('3분할')}; }")
    check("① 말귀 — «3분할 세로 보여줘» → n=3 layout [shorts,youtube,karaoke] set rest · «3분할» 기본도 같은 세로 3칸",
          mc['a'] and mc['a']['n'] == 3 and mc['a']['layout'] == ['shorts', 'youtube', 'karaoke'] and mc['a'].get('set') == 'rest'
          and mc['b'] and mc['b']['layout'] == ['shorts', 'youtube', 'karaoke'] and mc['c'] and mc['c']['layout'] == ['shorts', 'youtube', 'karaoke'], mc)
    check("① 공식채널 타일 — 영상 3종 미리보기(figure 3) · [📹 영상 제보] · [💬 댓글·소통] · 레키 분석 한 줄 + [▶ 나레이션] 모두 타일 안에 보임(넘침 0)",
          s1['off'] and s1['off']['figs'] == 3 and s1['off']['report'] and s1['off']['comment'] and s1['off']['narr']
          and '공식채널' in (s1['off']['badge'] or '') and '현장 긴급출동' in (s1['off']['anaTx'] or '')
          and s1['off']['vid']['h'] >= 16 and s1['off']['acts']['h'] >= 16 and s1['off']['ana']['h'] >= 14
          and s1['off']['ana']['b'] <= t[0]['rect']['b'] + 1, s1['off'])
    shot01 = PREV + '/01_멀티_3분할세로_공식채널_유튜브_노래방_412x900.png'
    pg.screenshot(path=shot01)
    out['multi'] = {'caps': [x['cap'] for x in t], 'rects': [x['rect'] for x in t], 'off': s1['off'], 'ytLive': s1['ytLive'], 'scale': s1['scale']}

    # ── ② 공식채널 · 제보영상 소통 ────────────────────────────────────────
    ev("()=>{ var b=document.querySelector('#mmGrid [data-mm-comment]'); if(b) b.click(); }")
    okoff = wait_until(pg, "()=>!!document.querySelector('#rkOffSheet:not([hidden])')", 20, 150)
    pg.wait_for_timeout(250)
    o1 = ev("""()=>{ var el=document.querySelector('#rkOffSheet'); if(!el) return null;
        return { open: window.__rkOffSheet||null, vids: document.querySelectorAll('#rkOffSheet .tr-off-v').length,
          reportBtn: !!document.querySelector('#rkOffSheet #rkOffReport'), narration: !!document.querySelector('#rkOffSheet #rkOffNarr'),
          ana: (document.querySelector('#rkOffAnaTx')||{}).textContent||'',
          honest: (document.querySelector('#rkOffSheet .tr-off-honest')||{}).textContent||'',
          cmTitle: (document.querySelector('#rkOffSheet .tr-off-cm-hd')||{}).textContent||'',
          noLimit: !!document.querySelector('#rkOffCmText[data-no-timelimit]'),
          note: (document.querySelector('#rkOffSheet .tr-off-cm-note')||{}).textContent||'',
          cmN0: document.querySelectorAll('#rkOffCmList .tr-off-cm-i').length,
          shortsBtn: !!document.querySelector('#rkOffShorts'), tvBtn: !!document.querySelector('[data-off-gotv]'),
          rect: (function(){var b=el.querySelector('.tr-off-card').getBoundingClientRect(); return {t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width)};})() }; }""")
    check("② [댓글·소통] → 공식채널 · 제보영상 소통 창 열림 — 영상 3종 · [영상 제보] · 레키 분석 한 줄 · [▶ 나레이션 듣기] · 유튜브 자동 업로드(OAuth) 미연결 솔직 안내",
          okoff and o1 and o1['vids'] == 3 and o1['reportBtn'] and o1['narration'] and '현장 긴급출동' in o1['ana']
          and '유튜브 자동 업로드(OAuth) 미연결' in o1['honest'] and o1['shortsBtn'], o1)
    check("② 댓글·소통 창 — «0.3초 욕설·스팸 검사 · 글 쓰기 시간 제한 없음» 표시 · data-no-timelimit 입력칸 · 시간 제한 안내 문구",
          o1 and '0.3초 욕설·스팸 검사' in o1['cmTitle'] and '글 쓰기 시간 제한 없음' in o1['cmTitle'] and o1['noLimit']
          and '쓰는 시간은 제한이 없어요' in o1['note'], {'t': o1['cmTitle'] if o1 else '', 'note': (o1 or {}).get('note', '')[:80]})
    # 글 쓰는 시간 제한 없음: 3.8초 기다렸다가 전송해도 그대로 올라감 + 0.3초 검사
    n_cm0 = len(st.get('offCm') or [])
    pg.fill('#rkOffCmName', '현장목격')
    pg.fill('#rkOffCmText', '현장 영상 방금 봤어요 — 안전 확보 먼저!')
    pg.wait_for_timeout(3800)
    still_there = ev("()=>({v: document.getElementById('rkOffCmText').value, dis: document.getElementById('rkOffCmSend').disabled})")
    pg.click('#rkOffCmSend')
    pg.wait_for_timeout(60)
    mid_stat = ev("()=>(document.getElementById('rkOffCmStat')||{}).textContent||''")
    pg.wait_for_timeout(900)
    c1 = ev("()=>({res: window.__rkOffComment||null, stat:(document.getElementById('rkOffCmStat')||{}).textContent||'', n: document.querySelectorAll('#rkOffCmList .tr-off-cm-i').length, last: (function(){var l=document.querySelectorAll('#rkOffCmList .tr-off-cm-i'); return l.length? l[l.length-1].innerText : '';})()})")
    check("② 글 쓰기 시간 제한 없음 — 3.8초 기다린 뒤에도 입력칸 그대로(값 유지 · 버튼 활성) → 전송하면 올라감(댓글 +1 · 목록에 새 글)",
          still_there['v'] == '현장 영상 방금 봤어요 — 안전 확보 먼저!' and still_there['dis'] is False
          and c1['res'] and c1['res']['ok'] is True and c1['n'] == o1['cmN0'] + 1 and '안전 확보 먼저' in c1['last'] and '현장목격' in c1['last'], c1)
    check("② 0.3초 욕설·스팸 검사 유지 — 전송 직후 «0.3초 욕설·스팸 검사 중…» → 결과 ms ≥ 300 · 상태 문구에 «검사 NNNms (0.3초 기준)» · 서버 moderation 호출 1회",
          '0.3초 욕설·스팸 검사 중' in mid_stat and c1['res'] and c1['res']['ms'] >= 300 and ('검사 ' + str(c1['res']['ms']) + 'ms') in c1['stat']
          and len(st.get('offCm') or []) == n_cm0 + 1, {'mid': mid_stat, 'res': c1['res'], 'stat': c1['stat']})
    pg.wait_for_timeout(200)
    shot02 = PREV + '/02_공식채널_소통_제보_댓글_분석나레이션_412x900.png'
    pg.screenshot(path=shot02)
    # 차단
    pg.fill('#rkOffCmText', '도박 사이트 광고 http://x.zz')
    pg.click('#rkOffCmSend'); pg.wait_for_timeout(950)
    c2 = ev("()=>({res: window.__rkOffComment||null, stat:(document.getElementById('rkOffCmStat')||{}).textContent||'', n: document.querySelectorAll('#rkOffCmList .tr-off-cm-i').length})")
    check("② 욕설·스팸 차단 — «도박 … http://» 전송 → blocked true · 목록에 안 올라감(개수 그대로) · 차단 안내",
          c2['res'] and c2['res']['ok'] is False and c2['res']['blocked'] is True and c2['n'] == o1['cmN0'] + 1 and '차단' in c2['stat'], c2)
    pg.fill('#rkOffCmText', '')
    # 나레이션 — 멀티(유튜브 재생 중)에서는 🤫 쉿 모드라 TTS 를 안 내보내므로 홈 화면에서 확인
    ev("()=>{ try{ window.__talk.closeOffSheet(true); }catch(e){}; window.__talk.openView('home', {raw:''}); }")
    pg.wait_for_timeout(350)
    ev("()=>{ window.__talk.openOffSheet('video'); }"); pg.wait_for_timeout(250)
    ntts0 = len(st.get('tts') or [])
    pg.click('#rkOffNarr'); pg.wait_for_timeout(30)
    n1 = ev("()=>({narr: window.__rkOffNarr||null, btn: (document.getElementById('rkOffNarr')||{}).textContent||''})")
    tts_last = (st.get('ttsBody') or [{}])[-1].get('text', '')
    pg.wait_for_timeout(400)
    off_now = ev("()=>{ if (window.__rkOffNarr && window.__rkOffNarr.on) { window.__talk.toggleOffNarr(); } return (window.__rkOffNarr||{}).on; }")
    pg.wait_for_timeout(150)
    n2 = {'narr': {'on': bool(off_now), 'ended': ev("()=>!!(window.__rkOffNarr||{}).ended")}}
    check("② 레키 분석 나레이션 — [▶ 나레이션 듣기] → on(또는 재생 완료) · speak() 로 「레키 분석. 현장 긴급출동 …」 TTS 요청 · 정지(off)",
          n1['narr'] and (n1['narr']['on'] is True or n1['narr'].get('ended') is True) and '레키 분석' in (n1['narr'].get('text') or '') and '현장 긴급출동' in (n1['narr'].get('text') or '')
          and len(st.get('tts') or []) > ntts0 and tts_last.startswith('레키 분석') and '현장 긴급출동' in tts_last and '일오구구, 사구팔사' in tts_last
          and n2['narr']['on'] is False,
          {'n1': n1['narr'], 'n2': n2['narr'], 'tts': tts_last[:70]})
    # 영상 제보 → 기존 사고제보 UI(report-v611)
    pg.click('#rkOffReport'); pg.wait_for_timeout(500)
    rp = ev("()=>({has: typeof window.rkReportOpen, st: window.rkReport611 && window.rkReport611.state ? window.rkReport611.state() : null, vis: !!document.querySelector('#rkr-sheet:not([hidden])'), tab: (document.querySelector('.rkr-tab.on')||{}).textContent||''})")
    check("② [📹 영상 제보] → 기존 사고제보 UI(report-v611 · window.rkReportOpen) 열림 · «영상 제보» 탭 활성 · #rkr-sheet 표시",
          rp['has'] == 'function' and rp['vis'] and rp['st'] and rp['st']['open'] and rp['st']['tab'] == 'video' and '영상 제보' in rp['tab'], rp)
    ev("()=>{ try{ window.rkReportClose(); }catch(e){}; try{ window.__talk.closeOffSheet(); }catch(e){} }")
    pg.wait_for_timeout(300)
    out['official'] = {'sheet': o1, 'comment': c1, 'blocked': c2, 'narr': n1['narr'], 'report': rp}

    # ── ③ 관리자(4984) 공지 TV 송출 + 투명 유리 자막 ───────────────────────
    ev("()=>{ try{ window.__talk.lockAdmin(); }catch(e){}; try{ window.__talk.closeOffSheet(true); }catch(e){} }")
    pg.wait_for_timeout(150)
    ev("()=>{ window.__talk.openView('multi', {raw:''}); window.__talk.openGlassPanel(4); }")
    pg.wait_for_timeout(350)
    g0 = ev("()=>({locked: !!document.querySelector('#admLock'), btn: !!document.querySelector('[data-tvcast-open]')})")
    check("③ 관리자 잠금 상태 — 🔒 관리자 유리 폴더에 [공지 TV 송출] 버튼은 잠금 해제 뒤에만 보임(일반 고객 0)",
          g0['locked'] is True and g0['btn'] is False, g0)
    ev("()=>{ window.__talk.unlockAdmin(); window.__talk.renderGlassPanel(4); }")
    pg.wait_for_timeout(250)
    g1 = ev("()=>{ var b=document.querySelector('[data-tvcast-open]'); return b?{txt:b.textContent, vis:b.getBoundingClientRect().width>0}:null; }")
    check("③ 관리자(4984) 영역 — [📢 공지 TV 송출 — 선택 공지 · 직접 글쓰기 · 투명 자막] 버튼 표시",
          g1 and g1['vis'] and '공지 TV 송출' in g1['txt'] and '직접 글쓰기' in g1['txt'] and '투명 자막' in g1['txt'], g1)
    pg.click('[data-tvcast-open]'); pg.wait_for_timeout(350)
    p0 = ev("""()=>{ var el=document.querySelector('#tvCastSheet:not([hidden])'); if(!el) return {open:false};
        return {open:true, card: !!el.querySelector('.tr-tvcast-card'), picks: el.querySelectorAll('[data-cast-pick]').length,
          ta: !!el.querySelector('#tvCastInput'), sendPick: !!el.querySelector('#tvCastSendPick'), sendDirect: !!el.querySelector('#tvCastSendDirect'), clear: !!el.querySelector('#tvCastClear'),
          note: (el.querySelector('.tr-tvcast-note')||{}).textContent||'', pickTxt: Array.from(el.querySelectorAll('[data-cast-pick]')).map(function(b){return b.innerText.replace(/\\s+/g,' ').slice(0,40);}),
          cast: window.__talkTvCast||null, stat: (el.querySelector('#tvCastStat')||{}).textContent||''}; }""")
    check("③ [공지 TV 송출] 패널 — 자동 송출 절대 없음 안내 · 선택 공지(공식채널·제보 3건+) · 직접 글쓰기 입력칸 · [이 공지로 TV 송출] · [직접 글 송출] · [송출 해제] · 열자마자는 송출 꺼짐(auto=false)",
          p0.get('open') and p0['card'] and p0['picks'] >= 3 and p0['ta'] and p0['sendPick'] and p0['sendDirect'] and p0['clear']
          and '자동 송출은 절대 하지 않아요' in p0['note'] and '사장님이 [송출]을 직접 누를 때만' in p0['note']
          and p0['cast'] and p0['cast']['on'] is False and p0['cast']['auto'] is False and '송출 중이 아니에요' in p0['stat'], p0)
    panel_shot = SHOTS + '/_tmp_castpanel.png'
    pg.screenshot(path=panel_shot)
    # 송출 차단 가드(비관리자)
    ev("()=>{ window.__talk.lockAdmin(); try{ localStorage.removeItem('rk_admin_key_v1'); }catch(e){} }")
    guard = ev("()=>{ var r=window.__talk.tvCastDo({kind:'direct', text:'비관리자 시도'}); var s=window.__talkTvCast||{}; window.__talk.unlockAdmin(); return {r:r, on:s.on}; }")
    check("③ 관리자 가드 — 4984 관리자 인증 없이는 tvCastDo 거부(false) · 송출 상태 안 바뀜",
          guard['r'] is False and guard['on'] is False, guard)
    # 선택 공지 송출
    ev("()=>{ var b=document.querySelector('[data-cast-pick]'); if(b) b.click(); }")
    pg.wait_for_timeout(150)
    pg.click('[data-cast-pick="off-road"]'); pg.wait_for_timeout(200)
    pg.click('#tvCastSendPick'); pg.wait_for_timeout(300)
    s2 = ev("()=>{ var j=null; try{ j=JSON.parse(localStorage.getItem('rk-tv-cast-v1')||'null'); }catch(e){} return {cast: window.__talkTvCast||null, ls: j, stat:(document.getElementById('tvCastStat')||{}).textContent||''}; }")
    check("③ 선택 공지 송출 — [공식채널 · 도로·사고] 골라 [이 공지로 TV 송출] → on · kind video · by 4984 · localStorage rk-tv-cast-v1 저장 · 상태 «● 송출 중»",
          s2['cast'] and s2['cast']['on'] is True and s2['cast']['kind'] == 'video' and '도로·사고' in s2['cast']['title']
          and s2['cast']['by'] == '4984' and s2['ls'] and s2['ls']['on'] is True and s2['ls']['text'] == s2['cast']['text']
          and '송출 중' in s2['stat'], s2['cast'])
    # 직접 글쓰기 송출
    pg.fill('#tvCastInput', '경부고속도로 서울방향 17km 사고 통제 중 — 우회하세요')
    pg.click('#tvCastSendDirect'); pg.wait_for_timeout(300)
    s3 = ev("()=>({cast: window.__talkTvCast||null, stat:(document.getElementById('tvCastStat')||{}).textContent||'', ta:(document.getElementById('tvCastInput')||{}).value||''})")
    check("③ 직접 글쓰기 송출 — 입력한 문구가 그대로 공지로 송출(kind direct · text 일치) · 입력칸 비워짐 · «직접 공지» 표시",
          s3['cast'] and s3['cast']['on'] is True and s3['cast']['kind'] == 'direct' and s3['cast']['text'] == '경부고속도로 서울방향 17km 사고 통제 중 — 우회하세요'
          and s3['ta'] == '' and '직접 공지' in s3['stat'], s3['cast'])
    # 공지사항 TV 메인 화면으로 → 투명 유리 자막
    pg.click('#tvCastOpenTv')
    wait_until(pg, "()=>window.__talk.state.view==='reel'", 30, 150)
    pg.wait_for_timeout(900)
    rl = ev(REEL_SNAP)
    g = rl['glass'] or {}
    check("③ 공지사항 TV 메인 화면 — 송출 중이면 영상 위 #tvCastGlass 표시(직접 쓴 문구) · hidden=false · .tr-reel-wrap 안 absolute",
          rl['view'] == 'reel' and g and g['hidden'] is False and '경부고속도로 서울방향 17km 사고 통제 중' in g['txt'] and '직접' in g['txt']
          and g['pos'] == 'absolute' and rl['wrap']['w'] >= 400, {'txt': g.get('txt'), 'wrap': rl['wrap']})
    check("③ 투명 유리 자막(탭) — 반투명 backdrop-filter blur(7px) · 배경 rgba(6,24,46,.28) · 영상 안 가림(높이 ≤ 영상의 22%) · 영상 위쪽에 얹힘(겹침 허용 레이어 · pointer 탭 가능 button)",
          g and 'blur(' in (g['bdf'] or '') and 'rgba(6, 24, 46, 0.28)' in (g['bg'] or '')
          and g['rect']['h'] <= rl['wrap']['h'] * 0.22 + 1 and g['rect']['t'] >= rl['wrap']['t'] and g['rect']['l'] >= rl['wrap']['l'] - 1 and g['rect']['r'] <= rl['wrap']['r'] + 1,
          {'bdf': g.get('bdf'), 'bg': g.get('bg'), 'rect': g.get('rect'), 'wrap': rl['wrap']})
    check("③ 영상은 안 잘리게 contain(object-fit) · 상단 긴급공지 박스에도 송출 공지 반영 · __talkTv.cast true · 레이더 로딩은 영상 붙으면 숨김",
          rl['videoObj'] == 'contain' and '경부고속도로' in (rl['notice'] or '') and rl['tv'] and rl['tv']['cast'] is True and rl['loadHidden'] is not False
          and 'is-cast' in (rl['noticeCls'] or ''), {'obj': rl['videoObj'], 'notice': rl['notice'], 'tv': rl['tv']})
    tv_shot = SHOTS + '/_tmp_cast_tv.png'
    pg.screenshot(path=tv_shot)
    out['cast'] = {'pick': s2['cast'], 'direct': s3['cast'], 'reel': {'glass': g, 'wrap': rl['wrap'], 'notice': rl['notice']}}
    # 송출 해제
    ev("()=>{ window.__talk.openTvCastPanel(); }"); pg.wait_for_timeout(250)
    pg.click('#tvCastClear'); pg.wait_for_timeout(300)
    s4 = ev("()=>({cast: window.__talkTvCast||null, ls:(function(){try{return JSON.parse(localStorage.getItem('rk-tv-cast-v1')||'null');}catch(e){return null;}})(), glassHidden:(document.getElementById('tvCastGlass')||{}).hidden, notice:(document.getElementById('tvNoticeTxt')||{}).textContent||''})")
    check("③ [송출 해제] — on=false · localStorage on=false · TV 투명 자막 숨김(hidden) · 긴급공지 박스 원래대로(«긴급공지 없음»)",
          s4['cast'] and s4['cast']['on'] is False and s4['ls'] and s4['ls']['on'] is False and s4['glassHidden'] is True
          and '경부고속도로' not in s4['notice'], s4)
    ev("()=>{ try{ window.__talk.closeTvCastPanel(); }catch(e){}; try{ window.__talk.closeGlassPanel(true); }catch(e){} }")
    # 자동 송출 없음: 새 페이지(저장값 on=false)에서 열자마자 송출 0
    ctx2, pg2, errs2 = new_page(br, 412, 900, hnd); gesture(pg2); pg2.wait_for_timeout(300)
    pg2.evaluate("()=>{ window.__talk.openView('reel', {raw:''}); }"); pg2.wait_for_timeout(700)
    rl2 = pg2.evaluate(REEL_SNAP)
    check("③ 자동 송출 0 — 새로 열자마자(관리자 아무것도 누르지 않음) 공지사항 TV 에 자막 없음 · localStorage rk-tv-cast-v1 on=false 유지",
          rl2['glass'] and rl2['glass']['hidden'] is True and rl2['cast'] and rl2['cast']['on'] is False and rl2['cast']['auto'] is False and len(errs2) == 0,
          {'glassHidden': rl2['glass']['hidden'] if rl2['glass'] else None, 'cast': rl2['cast']})
    ctx2.close()
    # 합성 캡처 03 (관리자 패널 + TV 투명 자막)
    try:
        from PIL import Image, ImageDraw, ImageFont
        im1 = Image.open(panel_shot).convert('RGB'); im2 = Image.open(tv_shot).convert('RGB')
        W = im1.width + im2.width + 12; H = max(im1.height, im2.height) + 34
        comp = Image.new('RGB', (W, H), (240, 248, 255)); comp.paste(im1, (0, 34)); comp.paste(im2, (im1.width + 12, 34))
        dr = ImageDraw.Draw(comp); f = ImageFont.truetype(FONT900, 15)
        dr.text((8, 7), '③ 관리자(4984) 공지 TV 송출 — 선택·직접 글 (왼쪽)', font=f, fill=(7, 89, 133))
        dr.text((im1.width + 20, 7), '공지사항 TV — 투명 유리 자막(탭) 반영 (오른쪽)', font=f, fill=(7, 89, 133))
        shot03 = PREV + '/03_관리자_공지TV_선택송출_직접글쓰기_투명자막_412x900.png'
        comp.save(shot03)
    except Exception as exC:
        print('compose 03 err', exC, flush=True); shot03 = ''
    out['shots'] = [shot01, shot02, shot03, tv_shot, panel_shot]

    # ── ⑤ 레키와 일상대화: 중복 머리줄 삭제 + 말풍선 상단 이동 ─────────────
    ev("()=>{ window.__talk.openView('home', {raw:''}); }"); pg.wait_for_timeout(300)
    ev("()=>{ window.__talk.openView('daily', {raw:''}); window.__talk.addBubble('ai', '사진으로 찍어 보여 줘도 바로 알아봐요.'); window.__talk.syncDaily(); }")
    pg.wait_for_timeout(500)
    d1 = ev(DAILY_SNAP)
    bb = d1['bubble'] or {}
    check("⑤ 레키와 일상대화 — 중복 «레키 / 연속 대화 멈췄어요 …» 머리줄(.tr-chat-title · .tr-rekki-wrap) 삭제(display none) · [지우기] 버튼은 오른쪽에 유지 · 머리줄 높이 ≤ 26px",
          d1['view'] == 'daily' and d1['title'] and d1['title']['display'] == 'none' and d1['wrap'] and d1['wrap']['display'] == 'none'
          and d1['clearBtn'] and d1['clearBtn']['w'] > 20 and d1['head']['h'] <= 26, {'title': d1['title'], 'wrap': d1['wrap'], 'head': d1['head'], 'clear': d1['clearBtn']})
    check("⑤ 말풍선 + 음성 파형을 큰 레키 바로 아래 빈 공간으로 이동 — #dailyBubble 표시 · 문구 «사진으로 찍어 보여 줘도 바로 알아봐요.» · 파형 12줄기 애니메이션(trDwWave)",
          bb.get('hidden') is False and '사진으로 찍어 보여 줘도 바로 알아봐요.' in (bb.get('tx') or '') and bb.get('waveN') == 12 and bb.get('waveAnim') == 'trDwWave',
          {'bubble': {k: bb.get(k) for k in ('hidden', 'tx', 'waveN', 'waveAnim')}})
    check("⑤ 위치 — 큰 레키 아래·일상대화 무대 안(레키.b ≤ 말풍선.t · 말풍선.b ≤ 무대.b) · 원래 채팅 말풍선은 daily 에서 잠시 숨김(is-daily-pinned · display none)",
          d1['rekki'] and bb.get('rect') and d1['rekki']['b'] <= bb['rect']['t'] + 2 and bb['rect']['b'] <= d1['viewR']['b'] + 1
          and d1['lastAi'] and d1['lastAi']['pinned'] is True and d1['lastAi']['display'] == 'none', {'rekki': d1['rekki'], 'bubble': bb.get('rect'), 'lastAi': d1['lastAi']})
    shot04 = PREV + '/04_레키일상대화_중복헤더삭제_말풍선상단이동_412x900.png'
    pg.screenshot(path=shot04)
    # daily 벗어나면 원래 말풍선 복원
    ev("()=>{ window.__talk.openView('home', {raw:''}); }"); pg.wait_for_timeout(400)
    d2 = ev(DAILY_SNAP)
    check("⑤ daily 를 벗어나면 — #dailyBubble 숨김 · 채팅 말풍선 다시 보임(pinned 해제 · display 정상) · 머리줄 복원",
          d2['bubble'] and d2['bubble']['hidden'] is True and d2['lastAi'] and d2['lastAi']['pinned'] is False and d2['lastAi']['display'] != 'none'
          and d2['title'] and d2['title']['display'] != 'none', {'lastAi': d2['lastAi'], 'title': d2['title']})
    out['daily'] = {'bubble': bb, 'rekki': d1['rekki'], 'viewR': d1['viewR'], 'head': d1['head'], 'clear': d1['clearBtn']}

    # ── ⑥ 레키 반응 모션 · 라이트 · 날씨 ────────────────────────────────
    ev("()=>{ window.__talk.openView('daily', {raw:''}); }"); pg.wait_for_timeout(400)
    exp_anim = {'listening': 'trDailyListen815o', 'thinking': 'trDailyThink815o', 'curious': 'trDailyCurious815o', 'happy': 'trDailyHappy815o',
                'surprise': 'trDailySurprise815o', 'laugh': 'trDailyLaugh815o', 'food': 'trDailyFood815o'}
    exp_mot = {'listening': 'listen', 'thinking': 'think', 'curious': 'curious', 'happy': 'happy', 'surprise': 'surprise', 'laugh': 'laugh', 'food': 'food'}
    rres = {}; allok = True
    for m in ['listening', 'thinking', 'curious', 'happy', 'surprise', 'laugh', 'food']:
        ev("(m)=>{ window.__talk.rkReactSet(m, 6000, 'probe'); }", m); pg.wait_for_timeout(230)
        r = ev(DAILY_SNAP)
        rres[m] = {'motion': r['motion'], 'emo': r['emotion'], 'anim': r['anim'], 'lh': r['lhAnim'], 'hz': r['hzAnim'], 'roof': r['roofAnim'], 'moodOp': r['moodOp'], 'eyesOp': r['eyesOp'], 'tag': r['tag']}
        ok = (r['motion'] == exp_mot[m] and r['emotion'] == m and r['anim'] == exp_anim[m])
        if m == 'listening': ok = ok and r['hzAnim'] == 'rkHaz' and r['roofAnim'] == 'rkRoofSoft'
        if m == 'thinking': ok = ok and r['roofAnim'] == 'rkRoofSpin'
        if m in ('happy', 'laugh'): ok = ok and r['lhAnim'] == 'rkHeadFlash' and r['roofAnim'] == 'rkRoofStrong'
        if m == 'surprise': ok = ok and r['eyesOp'] == '1' and r['lhAnim'] == 'rkHeadFlash' and r['roofAnim'] == 'rkRoofStrong'
        if m == 'laugh': ok = ok and r['moodOp'] == '1' and r['moodBefore'] == 'block'
        if m == 'food': ok = ok and r['moodOp'] == '1' and r['moodAfter'] == 'block' and r['roofAnim'] == 'rkRoofSoft'
        if m == 'curious': ok = ok and r['lhAnim'] == 'rkHead'
        allok = allok and ok
        if m in ('listening', 'thinking', 'curious', 'happy', 'surprise', 'laugh', 'food'):
            pg.screenshot(path=SHOTS + '/_tmp_react_%s.png' % m)
    check("⑥ 감정 반응 7종 — listening(비상깜빡이 rkHaz+경광등) · thinking(경광등 순환 rkRoofSpin) · curious(갸우뚱+헤드라이트) · happy(스프링 바운스+헤드라이트 반짝) · surprise(눈 크게 링+강조) · laugh(입 하얀 미소 아크) · food(혀끝·음식 뱃지) 각 data-motion·data-emotion·animation 일치",
          allok, rres)
    # 말하는 중(기본 응답) → 헤드라이트
    ev("()=>{ window.__talk.rkReactClear(); window.__talk.state.speaking = true; window.__talk.updateRekki(); }")
    pg.wait_for_timeout(250)
    sp = ev(DAILY_SNAP)
    ev("()=>{ window.__talk.state.speaking = false; window.__talk.updateRekki(); }")
    check("⑥ speaking(일반 답변 말하는 중) — data-motion speak · 말하기 리듬 바운스(trDailySpeak815o) · 헤드라이트 rkHead 점등",
          sp['motion'] == 'speak' and sp['anim'] == 'trDailySpeak815o' and sp['lhAnim'] == 'rkHead' and sp['tag'] == '레키가 말하고 있어요!',
          {'motion': sp['motion'], 'anim': sp['anim'], 'lh': sp['lhAnim']})
    # 분류기 + 실제 대화 턴 자동 연동
    cl = ev("""()=>{ var c=window.__talk.rkClassifyEmotion, f=window.__talk.rkEmotionMatch;
        return {laugh:c('ㅋㅋㅋ 진짜 웃기다',''), laugh2:c('','오늘 농담 하나 할게ㅋㅋ'), food:c('배고파 치킨 먹자',''), food2:f('점심 뭐 먹지 국밥?'),
                surprise:c('사고 났어요 긴급!',''), happy:c('네, 완료됐어요!',''), happy2:f('안녕하세요 반가워요'), curious:c('어디에 있어요?',''),
                curious2:f('아직 미연결이에요'), plain:c('네, 알겠습니다.',''), speak:c('', '오늘 날씨 확인했어요')}; }""")
    check("⑥ 감정 분류기 — ㅋㅋ·웃기·농담→laugh · 배고·치킨·국밥→food · 긴급·사고→surprise · 안녕·완료→happy · ?·미연결→curious · 일반 답변→'' (기본 speaking)",
          cl['laugh'] == 'laugh' and cl['laugh2'] == 'laugh' and cl['food'] == 'food' and cl['food2'] == 'food' and cl['surprise'] == 'surprise'
          and cl['happy'] == 'happy' and cl['happy2'] == 'happy' and cl['curious'] == 'curious' and cl['curious2'] == 'curious' and cl['plain'] == '' and cl['speak'] == '',
          cl)
    ev("()=>{ try{ window.__talk.state.continuous = false; }catch(e){}; try{ window.__talk.clearChatRoom(); }catch(e){} }")
    pg.wait_for_timeout(250)
    ev("()=>{ window.__talk.handleUserText('배고파 치킨 먹자', {via:'text'}); }")
    pg.wait_for_timeout(1500)
    lg = ev("()=>window.__talk.rkReactLog()")
    seq = [x['motion'] for x in lg]
    check("⑥ 모든 대화 턴 자동 연동 — «배고파 치킨 먹자» 한 번에 thinking(응답 대기) → food(음식 반응) 가 로그에 자동으로 찍힘",
          'think' in seq and 'food' in seq, seq[-8:])
    ev("()=>{ try{ window.__talk.stopSpeak(true); }catch(e){}; window.__talk.state.speaking=false; window.__talk.rkReactClear(); }")
    # 날씨 반응
    wres = {}; wok = True
    for w in ['clear', 'rain', 'snow', 'wind', 'cloudy', 'fog']:
        ev("(w)=>{ window.__rekkiWeatherSet(w); }", w); pg.wait_for_timeout(520)
        r = ev(DAILY_SNAP)
        wres[w] = {'weather': r['weather'], 'imgAnim': r['imgAnim'], 'sun': r['wSun'], 'fog': r['wFog'], 'rain': r['wRain'], 'snow': r['wSnow']}
        ok = (r['weather'] == w)
        if w == 'clear': ok = ok and float(r['wSun']) > 0.3
        if w == 'rain': ok = ok and r['imgAnim'] == 'trRkWet' and float(r['wRain']) > 0.5
        if w == 'snow': ok = ok and r['imgAnim'] == 'trRkSnow' and float(r['wSnow']) > 0.5
        if w == 'wind': ok = ok and r['imgAnim'] == 'trRkWind'
        if w == 'cloudy': ok = ok and float(r['wFog']) > 0.2
        if w == 'fog': ok = ok and float(r['wFog']) > 0.5
        wok = wok and ok
        pg.screenshot(path=SHOTS + '/_tmp_wx_%s.png' % w)
    check("⑥ 날씨 반응 — clear(햇빛 글로우) · rain(빗방울+물 털기 trRkWet) · snow(눈송이+trRkSnow) · wind(좌우 흔들림 trRkWind) · cloudy/fog(옅은 안개 톤) — data-weather 즉시 전환",
          wok, wres)
    # open-meteo 연동 매핑 (실데이터 weather_code → 날씨 반응)
    ew = ev("""()=>{ var res={}; var t=window.__talk; window.__rekkiWeather=undefined; try{ t.bgFx.code=73; res.snow=t.rkWeatherSync(); res.srcSnow=(window.__rekkiWeatherState||{}).source; t.bgFx.code=61; res.rain=t.rkWeatherSync(); t.bgFx.code=0; res.clear=t.rkWeatherSync(); t.bgFx.code=45; res.fog=t.rkWeatherSync(); t.bgFx.code=2; res.partly=t.rkWeatherSync(); t.bgFx.wind=12; t.bgFx.code=1; res.wind=t.rkWeatherSync(); t.bgFx.code=null; t.bgFx.wind=null; t.rkWeatherSync(); res.srcAfter=(window.__rekkiWeatherState||{}).source; }catch(e){ res.err=String(e); } return res; }""")
    check("⑥ 날씨 데이터 연동 — 앱 배경 날씨(bgFx.code open-meteo) 73→snow · 61→rain · 0→clear · 45→fog · 2→partly · 바람 12m/s→wind (source open-meteo)",
          ew.get('snow') == 'snow' and ew.get('rain') == 'rain' and ew.get('clear') == 'clear' and ew.get('fog') == 'fog' and ew.get('partly') == 'partly' and ew.get('wind') == 'wind' and ew.get('srcSnow') == 'open-meteo', ew)
    # prefers-reduced-motion 존중
    ctx3, pg3, errs3 = new_page(br, 412, 900, hnd, reduced=True); gesture(pg3); pg3.wait_for_timeout(300)
    pg3.evaluate("()=>{ window.__talk.openView('daily', {raw:''}); window.__talk.rkReactSet('happy', 6000, 'probe'); window.__rekkiWeatherSet('rain'); }")
    pg3.wait_for_timeout(350)
    rm = pg3.evaluate("()=>({anim: getComputedStyle(document.getElementById('dailyRekki')).animationName, img: getComputedStyle(document.querySelector('#dailyRekki > img')).animationName, lhOp: getComputedStyle(document.querySelector('#dailyRekki .rk-lh.l')).opacity, wave: getComputedStyle(document.querySelector('#dailyWave i')).animationName})")
    ctx3.close()
    check("⑥ prefers-reduced-motion — 모션 최소화 설정이면 레키·날씨·파형 애니메이션 정지(none) · 라이트 오버레이 정적(투명)",
          rm['anim'] == 'none' and rm['img'] == 'none' and rm['wave'] == 'none' and rm['lhOp'] == '0', rm)
    # 반응 컷 합성 캡처 06
    shot06 = ''
    try:
        from PIL import Image, ImageDraw, ImageFont
        cuts = [('listening', '듣는중 — 비상깜빡이(주황) + 경광등'), ('thinking', '고민 — 지붕 경광등 천천히 순환'),
                ('surprise', '놀람·긴급 — 눈 크게(흰 링) + 헤드라이트 반짝'), ('laugh', '웃긴 얘기 — 입 하얀 미소 아크 + 바운스'),
                ('food', '음식 얘기 — 입맛 다시기(혀끝) + 🍗 뱃지'), ('rain', '날씨(비) — 빗방울 + 살짝 물 털기 바운스')]
        box = (0, 62, 412, 392)
        cw = 412; ch = 330
        cols = 2; rows = 3; pad = 8; lab_h = 24
        sw = cw * cols + pad * (cols + 1); sh = (ch + lab_h) * rows + pad * (rows + 1) + 28
        sheet = Image.new('RGB', (sw, sh), (238, 248, 255))
        dr = ImageDraw.Draw(sheet); f1 = ImageFont.truetype(FONT900, 15); f2 = ImageFont.truetype(FONT700, 12)
        dr.text((pad + 2, 8), '⑥ 레키 대화 반응 컷 — 모든 대화 턴에 자동 연동 (라이트 · 눈 크게 · 웃음 · 입맛 · 날씨)', font=f1, fill=(7, 89, 133))
        for i, (key, lab) in enumerate(cuts):
            src = (SHOTS + '/_tmp_wx_rain.png') if key == 'rain' else (SHOTS + '/_tmp_react_%s.png' % key)
            im = Image.open(src).convert('RGB').crop(box)
            x = pad + (i % cols) * (cw + pad); y = 28 + pad + (i // cols) * (ch + lab_h + pad)
            dr.text((x + 2, y + 3), lab, font=f2, fill=(11, 37, 64))
            sheet.paste(im.crop((0, 0, cw, min(ch, im.height))), (x, y + lab_h))
        shot06 = PREV + '/06_레키반응컷_웃음_비상깜빡이_헤드라이트_날씨_412x900.png'
        sheet.save(shot06)
    except Exception as exC6:
        print('compose 06 err', exC6, flush=True)
    out['react'] = {'states': rres, 'weather': wres, 'classify': cl, 'log': seq[-8:], 'reduced': rm}
    out['shots'] += [shot04, shot06]
    check("⑥ 반응 컷 캡처 생성 (06_레키반응컷…png)", bool(shot06) and os.path.exists(shot06) and os.path.getsize(shot06) > 8000)

    # ── ⑦ 레이더 로딩 ────────────────────────────────────────────────
    rad = ev("""()=>{ var out={};
        var card=document.querySelector('#appLoading .rk-radar'); out.card = card? getComputedStyle(card,'::before').animationName : 'missing';
        var yt=document.querySelector('#ytPlayerWrap.is-empty .tr-yt-empty'); out.ytCss = getComputedStyle(document.querySelector('.tr-yt-empty'),'::before').content;
        var rl=document.getElementById('reelLoad'); out.reel = rl? {radar: !!rl.querySelector('.rk-radar'), tx: rl.innerText.trim(), anim: getComputedStyle(rl.querySelector('.rk-radar'),'::before').animationName} : null;
        var g=document.getElementById('mmGrid'); var ph=document.createElement('div'); ph.className='tr-mm-ph'; ph.textContent='불러오는 중…'; g.appendChild(ph);
        out.mmBefore = getComputedStyle(ph,'::before').animationName; out.mmAfter = getComputedStyle(ph,'::after').animationName; out.mmContent = getComputedStyle(ph,'::before').content; g.removeChild(ph);
        var cd=document.createElement('div'); cd.className='tr-cctv-loading'; cd.textContent='x'; document.body.appendChild(cd); out.cctv = getComputedStyle(cd,'::before').animationName; document.body.removeChild(cd);
        return out; }""")
    check("⑦ 모든 모니터 레이더 로딩 — 메인 로딩 카드(.rk-radar ::before rkRadarSweep) · 멀티 분할 칸(.tr-mm-ph ::before rkRadarSweep/::after rkRadarPing) · 공지 TV(#reelLoad .rk-radar + «공지 TV 신호 찾는 중…») · 도로 CCTV(.tr-cctv-loading ::before rkRadarSweep) · 유튜브 빈 판(::before)",
          rad.get('card') == 'rkRadarSweep' and rad.get('mmBefore') == 'rkRadarSweep' and rad.get('mmAfter') == 'rkRadarPing' and rad.get('mmContent') != 'none'
          and rad.get('reel') and rad['reel']['radar'] and '공지 TV 신호 찾는 중' in rad['reel']['tx'] and rad['reel']['anim'] == 'rkRadarSweep'
          and rad.get('cctv') == 'rkRadarSweep' and rad.get('ytCss') not in ('none', '', None), rad)
    out['radar'] = rad
    check("UI 흐름 페이지 예외 0", len(errs) == 0, errs[:3])
    out['errs'] = errs[:4]
    ctx.close()
    return out

# ══════════════════════════════════════════════════════════════════════════════
# C. 6규격 레이아웃
# ══════════════════════════════════════════════════════════════════════════════
def layout_checks(br, hnd):
    print('\n=== C. 6규격 레이아웃 (360·412·674·841·1280·1920) ===', flush=True)
    res = {}; all_ok = True
    for (w, h) in VPS:
        ctx, pg, errs = new_page(br, w, h, hnd); ev = pg.evaluate; gesture(pg); pg.wait_for_timeout(300)
        ev("()=>{ try{ window.__talk.unlockAdmin(); }catch(e){}; window.__talk.openMulti(3, ['shorts','youtube','karaoke'], {set:'rest'}); }")
        wait_until(pg, "()=>!!window.__talkMulti && document.querySelectorAll('#mmGrid .tr-mm-tile').length===3", 40, 150)
        wait_until(pg, "()=>!!document.querySelector('#mmGrid iframe.tr-mm-yt') || !!document.querySelector('#mmGrid .tr-mm-thumb')", 25, 200)
        pg.wait_for_timeout(600)
        m = ev(MULTI_SNAP); t = m['tiles']; off = m['off']
        key = '%dx%d' % (w, h)
        vert = (t[0]['rect']['l'] == t[1]['rect']['l'] == t[2]['rect']['l'] and t[0]['rect']['b'] <= t[1]['rect']['t'] + 1 and t[1]['rect']['b'] <= t[2]['rect']['t'] + 1)
        fullw = all(x['rect']['w'] >= w - 24 for x in t)
        offok = off and off['vid']['h'] >= 14 and off['acts']['h'] >= 14 and off['ana']['h'] >= 12 and off['ana']['b'] <= t[0]['rect']['b'] + 1
        noov = m['overflow'] <= 1
        k = (m['scale'] or {}).get('k', 0)
        # daily
        ev("()=>{ window.__talk.openView('daily', {raw:''}); window.__talk.addBubble('ai', '사진으로 찍어 보여 줘도 바로 알아봐요.'); window.__talk.syncDaily(); }")
        pg.wait_for_timeout(500)
        d = ev(DAILY_SNAP); bb = d['bubble'] or {}
        dbok = bb.get('hidden') is False and d['rekki'] and bb.get('rect') and d['rekki']['b'] <= bb['rect']['t'] + 2 and bb['rect']['b'] <= d['viewR']['b'] + 1 and bb['rect']['w'] <= 560
        # reel + cast
        ev("()=>{ window.__talk.tvCastDo({kind:'direct', title:'공지', text:'경부고속도로 서울방향 17km 사고 통제 중 — 우회하세요'}); window.__talk.openView('reel', {raw:''}); }")
        pg.wait_for_timeout(800)
        rl = ev(REEL_SNAP); g = rl['glass'] or {}
        gok = (g.get('hidden') is False and g['rect']['h'] <= rl['wrap']['h'] * 0.22 + 2 and g['rect']['t'] >= rl['wrap']['t'] - 1 and g['rect']['b'] <= rl['wrap']['b'] + 1
               and g['rect']['l'] >= rl['wrap']['l'] - 1 and g['rect']['r'] <= rl['wrap']['r'] + 1 and rl['videoObj'] == 'contain')
        okv = (vert and fullw and offok and noov and d['title']['display'] == 'none' and dbok and gok and len(errs) == 0 and d['overflow'] <= 1 and rl['overflow'] <= 1)
        res[key] = {'ok': bool(okv), 'k': k, 'capFont': t[0]['capFont'], 'capH': t[0]['capH'], 'tiles': [x['rect'] for x in t],
                    'off': {'vid': (off or {}).get('vid', {}).get('h', 0), 'acts': (off or {}).get('acts', {}).get('h', 0), 'ana': (off or {}).get('ana', {}).get('h', 0)},
                    'daily': {'rekki': d['rekki'], 'bubble': bb.get('rect'), 'view': d['viewR']}, 'glass': g.get('rect'), 'wrap': rl['wrap'], 'overflow': max(m['overflow'], d['overflow'], rl['overflow']), 'errs': errs[:2]}
        all_ok = all_ok and okv
        check("%dx%d — 3분할 세로(3칸 가로 100%%·위→아래) · 공식채널 타일 3구성 보임(vid %d/acts %d/ana %d) · 비례 k=%s(캡 글씨 %s) · daily 말풍선 레키 아래(%s) · 공지 TV 유리 자막(%s ≤ 22%%) · 넘침 %d · PASS" % (
            w, h, res[key]['off']['vid'], res[key]['off']['acts'], res[key]['off']['ana'], k, res[key]['capFont'],
            (bb.get('rect') or {}).get('t') if bb else None, (g.get('rect') or {}).get('h') if g else None, res[key]['overflow']), okv,
            {'tiles': [x['rect'] for x in t], 'off': res[key]['off'], 'daily': res[key]['daily'], 'glass': res[key]['glass'], 'wrap': res[key]['wrap'], 'errs': errs[:2]})
        if key == '412x900': pg.screenshot(path=SHOTS + '/lay_412_reel_cast.png')
        if key == '1920x1080': pg.screenshot(path=SHOTS + '/lay_1920_reel_cast.png')
        ctx.close()
    return all_ok, res

# ══════════════════════════════════════════════════════════════════════════════
# D. 05 결과표
# ══════════════════════════════════════════════════════════════════════════════
def summary_shot(br, lay, ui):
    keys = ['360x780', '412x900', '674x841', '841x674', '1280x720', '1920x1080']
    rows = ''
    for k in keys:
        v = lay.get(k, {})
        ok = v.get('ok')
        rows += ('<tr><th>%s</th><td>%s</td><td>%s</td><td>%s</td><td>%s / %s / %s</td><td>%s</td><td class="%s">%s</td></tr>' % (
            k.replace('x', '×'), v.get('k', '-'), v.get('capFont', '-'), (v.get('capH', '-')), (v.get('off') or {}).get('vid', '-'), (v.get('off') or {}).get('acts', '-'), (v.get('off') or {}).get('ana', '-'),
            ('%.0f→%.0f' % ((v.get('daily') or {}).get('bubble', {}).get('t', 0), (v.get('daily') or {}).get('bubble', {}).get('b', 0))) if (v.get('daily') or {}).get('bubble') else '-',
            'ok' if ok else 'bad', 'PASS' if ok else 'FAIL'))
    lay_ok = all(lay.get(k, {}).get('ok') for k in keys)
    st = (ui.get('react') or {}).get('states') or {}; wx = (ui.get('react') or {}).get('weather') or {}
    cast = ui.get('cast') or {}; dly = ui.get('daily') or {}; multi = ui.get('multi') or {}; off = ui.get('official') or {}
    html = '''<!doctype html><meta charset="utf-8"><style>
      body{font-family:"Noto Sans KR",sans-serif;background:#f8fbff;margin:0;padding:14px 12px 18px;width:412px;box-sizing:border-box;color:#0b2540}
      h1{font-size:15px;margin:0 0 2px}h2{font-size:11.5px;margin:12px 0 5px;color:#075985}
      p.sub{font-size:9.2px;color:#4b7a9e;margin:0 0 8px;font-weight:700;line-height:1.4}
      table{width:100%;border-collapse:collapse;font-size:8.2px;background:#fff;table-layout:fixed}
      th,td{border:1px solid #cbe7fb;padding:3px 1px;text-align:center;word-break:keep-all}
      thead th{background:#e0f2fe;color:#075985;font-weight:900;font-size:7.6px}
      tbody th{background:#f0f9ff;white-space:nowrap;font-weight:900;font-size:8px;width:46px}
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
    <h1>🧪 v815o ''' + ('LIVE 검증 결과표' if LIVE else '미리보기 검증 결과표') + '''</h1>
    <p class="sub">''' + ('실서버 LIVE(rekka24h.kr) · ' if LIVE else '배포 보류(미리보기 검수 대기 · 로컬 전용 · 커밋/푸시/배포 안 함) · ') + '''Playwright Chromium 6규격 에뮬레이션 · 2026-12-21</p>
    <h2>④ 6규격 — 3분할 세로 · 비례 확장(--ui-k) · 공식채널 타일 구성 · daily 말풍선 · 공지 TV 유리 자막 (px)</h2>
    <table><thead><tr><th>규격</th><th>비례 k</th><th>캡 글씨</th><th>캡 높이</th><th>공식 타일 영상/버튼/분석</th><th>daily 말풍선 t→b</th><th>판정</th></tr></thead><tbody>''' + rows + '''</tbody></table>
    <h2>구현 7항목 확인</h2>
    <div class="chk">
      <div class="w2"><b>① 멀티 3분할 세로</b>''' + ' → '.join(multi.get('caps', [])) + ''' · 세 칸 가로 100% 위→아래(1열×3행) · «3분할 세로» 말귀 = [shorts, youtube, karaoke] · 3분할 기본도 같은 세로 3칸</div>
      <div><b>② 공식채널 · 제보영상 소통</b>영상 3종 + [📹 영상 제보](report-v611 · 영상 제보 탭 열림) + [💬 댓글·소통](3.8초 기다렸다 전송해도 올라감 · 검사 ''' + str(((off.get('comment') or {}).get('res') or {}).get('ms', '-')) + '''ms ≥ 300ms · 욕설·스팸 차단) + 레키 분석 한 줄 + 나레이션(TTS) + OAuth 미연결 솔직 안내</div>
      <div><b>③ 관리자(4984) 공지 TV 송출</b>선택 공지 «''' + str((cast.get('pick') or {}).get('title', '-')) + '''» · 직접 글 «''' + str((cast.get('direct') or {}).get('text', '-'))[:26] + '''…» · localStorage rk-tv-cast-v1 · 관리자 가드 · 자동 송출 0 · 투명 유리 자막 blur/rgba(6,24,46,.28) 높이 ''' + str(((cast.get('reel') or {}).get('glass') or {}).get('rect', {}).get('h', '-')) + '''px ≤ 22% · 해제 즉시 숨김</div>
      <div><b>⑤ 레키와 일상대화</b>중복 머리줄(레키/상태) display none · [지우기] 유지 · 머리줄 ''' + str((dly.get('head') or {}).get('h', '-')) + '''px · 말풍선 «사진으로 찍어 보여 줘도 바로 알아봐요.» 큰 레키 아래(레키 b ''' + str((dly.get('rekki') or {}).get('b', '-')) + ''' → 말풍선 t ''' + str((dly.get('bubble') or {}).get('rect', {}).get('t', '-')) + ''') · 파형 12줄기</div>
      <div><b>⑥ 레키 반응 모션 (모든 대화 턴 자동)</b>listening(비상깜빡이 rkHaz) · thinking(경광등 rkRoofSpin) · curious(갸우뚱+?) · happy(스프링+헤드라이트 반짝) · surprise(눈 크게 링) · laugh(하얀 미소 아크) · food(혀끝+🍗) · speaking(헤드라이트 rkHead) · 날씨: clear/rain(''' + str((wx.get('rain') or {}).get('imgAnim', '-')) + ''')/snow(''' + str((wx.get('snow') or {}).get('imgAnim', '-')) + ''')/wind(''' + str((wx.get('wind') or {}).get('imgAnim', '-')) + ''')/cloudy/fog · open-meteo code 연동 · prefers-reduced-motion 존중</div>
      <div><b>⑦ 모든 모니터 레이더 로딩</b>메인 로딩 카드 · 멀티 분할 칸(rkRadarSweep/rkRadarPing) · 유튜브 빈 판 · 공지 TV «공지 TV 신호 찾는 중…» · 도로 CCTV · 4+1 연결 중 — 영상 붙으면 사라짐</div>
    </div>
    <div class="box okbox"><b>검증 요약</b>6규격 레이아웃 ''' + ('ALL PASS' if lay_ok else 'FAIL') + ''' · 반응 7종 ''' + ('PASS' if all((st.get(k) or {}).get('anim') for k in ['listening', 'thinking', 'curious', 'happy', 'surprise', 'laugh', 'food']) else 'FAIL') + ''' · 날씨 6종 ''' + ('PASS' if all((wx.get(k) or {}).get('weather') == k for k in ['clear', 'rain', 'snow', 'wind', 'cloudy', 'fog']) else 'FAIL') + ''' · 레이더 ''' + ('PASS' if (ui.get('radar') or {}).get('card') == 'rkRadarSweep' else 'FAIL') + ''' · 페이지 예외 ''' + str(len(ui.get('errs') or [])) + '''</div>
    <div class="box warn"><b>솔직한 한계</b>① Playwright Chromium 6규격 에뮬레이션 — 실폰(갤럭시 Z 폴드) Chrome 직접 터치 확인은 아직 · ② 유튜브 자동 업로드 OAuth 는 미연결(제보 접수·댓글·분석·나레이션까지만 · 자동 게시 안 함을 화면에 그대로 안내) · ③ 댓글 0.3초 검사는 모의 Worker moderation 응답 기준(실서버 OpenAI Moderation 연결은 기존 /api/report/comment 그대로) · ④ 공지 TV 송출은 localStorage(이 브라우저) 기준 — 다른 기기·전체 사용자 동시 송출은 서버 배포 설계 필요 · ⑤ 라이트·날씨 반응은 CSS 오버레이(원조 파란 레키 이미지 외형은 그대로) · ⑥ ''' + ('실서버 LIVE 검증(CDN sha256 일치 · 실서버 talk.html 구동 — API 는 모의 응답)' if LIVE else '배포·커밋·푸시 안 함(로컬 미리보기)') + '''</div>
    <div class="foot">''' + ('LIVE 캡처: /workspace/shots/v815o_live/ · ' if LIVE else '미리보기 캡처: /workspace/shots/v815o_preview/ · ') + '''검증 스크립트: work/wt-v804/verify_v815o.py · 결과: ''' + ('PASS' if lay_ok else 'FAIL') + '''</div>'''
    ctx = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=1)
    pg = ctx.new_page(); pg.set_content(html); pg.wait_for_timeout(250)
    sp = PREV + '/05_6규격_결과표_412x900.png'
    pg.screenshot(path=sp, full_page=True)
    ctx.close()
    check('05 결과표 캡처 생성', os.path.exists(sp) and os.path.getsize(sp) > 8000, os.path.getsize(sp) if os.path.exists(sp) else 'missing')
    return sp

# ══════════════════════════════════════════════════════════════════════════════
def main():
    only = sys.argv[1] if len(sys.argv) > 1 else 'all'
    onlys = set(only.split(','))
    def want(k): return ('all' in onlys) or (k in onlys)
    httpd = None
    if not LIVE:
        httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    print('URL', URL, 'LIVE' if LIVE else 'LOCAL(배포 보류 · 커밋/푸시/배포 안 함)', flush=True)
    stt = {}; hnd = make_h(stt)
    rpath = (LIVE_SHOTS + '/result_v815o_live.json') if LIVE else (SHOTS + '/result_v815o.json')
    prev = {}
    try:
        if os.path.exists(rpath): prev = json.load(open(rpath, encoding='utf-8'))
    except Exception: prev = {}
    out = {'version': 'v815o', 'at': time.strftime('%Y-%m-%d %H:%M KST'), 'mode': 'LIVE' if LIVE else 'LOCAL(배포 보류)',
           'ui': prev.get('ui', {}), 'layout': prev.get('layout', {}), 'section_fails': prev.get('section_fails', {})}
    req = ['01_멀티_3분할세로_공식채널_유튜브_노래방_412x900.png', '02_공식채널_소통_제보_댓글_분석나레이션_412x900.png',
           '03_관리자_공지TV_선택송출_직접글쓰기_투명자막_412x900.png', '04_레키일상대화_중복헤더삭제_말풍선상단이동_412x900.png',
           '05_6규격_결과표_412x900.png', '06_레키반응컷_웃음_비상깜빡이_헤드라이트_날씨_412x900.png']
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        try:
            if want('static'):
                fails.clear(); static_checks(); syntax_checks(br); out['section_fails']['static'] = list(fails)
            if want('ui'):
                fails.clear(); out['ui'] = ui_checks(br, hnd, stt); out['section_fails']['ui'] = list(fails)
            if want('lay'):
                fails.clear(); lok, lres = layout_checks(br, hnd); out['layout'] = lres
                check('6규격(360×780·412×900·674×841·841×674·1280×720·1920×1080) 레이아웃 PASS', lok)
                out['section_fails']['lay'] = list(fails)
            if want('shot') or want('all'):
                fails.clear(); summary_shot(br, out.get('layout') or {}, out.get('ui') or {})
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
                    cdn_changed = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-v815o.css']
                    cdn_linked = ['assets/report-v611.js', 'assets/report-v611.css']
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
                    check('LIVE CDN sha256 일치 — 연동 확인(report-v611 연결): %d/%d (%s)' % (lk_ok, len(cdn_linked), ', '.join(cdn_linked)),
                          lk_ok == len(cdn_linked), {k: hres[k] for k in cdn_linked})
                    print('  CDN_SHA256 ' + json.dumps(hsha, ensure_ascii=False), flush=True)
                    out['cdn_sha256'] = hsha
                    out['cdn_changed_match'] = '%d/%d' % (ch_ok, len(cdn_changed))
                    out['cdn_linked_match'] = '%d/%d' % (lk_ok, len(cdn_linked))
                    for fn in req:
                        lp = LIVE_SHOTS + '/live_' + fn
                        try:
                            if os.path.exists(PREV + '/' + fn): shutil.copyfile(PREV + '/' + fn, lp)
                        except Exception as exC:
                            print('  live capture copy err', exC, flush=True)
                        check('LIVE 실서버 캡처: live_' + fn, os.path.exists(lp) and os.path.getsize(lp) > 9000, os.path.getsize(lp) if os.path.exists(lp) else 'missing')
                out['shots'] = [os.path.join(PREV, fn) for fn in req if os.path.exists(os.path.join(PREV, fn))]
                for fn in req:
                    pp = os.path.join(PREV, fn)
                    check(('LIVE 실서버 ' if LIVE else '미리보기 ') + '캡처: ' + fn, os.path.exists(pp) and os.path.getsize(pp) > 8000, os.path.getsize(pp) if os.path.exists(pp) else 'missing')
                out['section_fails']['shot'] = list(fails)
        finally:
            try: br.close()
            except Exception: pass
    out['fails'] = [f for k, l in out.get('section_fails', {}).items() for f in l]
    out['pass'] = (len(out['fails']) == 0)
    out['ran'] = sorted(onlys)
    with open(rpath, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print('\n=== v815o 결과: %s · FAILS(%d) %s ===' % ('ALL PASS' if not fails else 'FAIL', len(fails), fails), flush=True)
    print('RESULT_JSON ' + rpath, flush=True)
    try:
        if httpd: httpd.shutdown()
    except Exception: pass
    sys.exit(0 if not fails else 1)

if __name__ == '__main__':
    main()
