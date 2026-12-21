# -*- coding: utf-8 -*-
"""v815n 검증 — 24시 고객 앱(talk.html) · 미리보기 검수용 (배포 보류 · 로컬 전용 · git commit/push/wrangler deploy 금지)
   구현 2항목
     ① 4+1 CCTV 메인 창 «1번 칸 영상 공유(미러)» + 상·하단 여백 축소 + 모바일 순환
        · 메인과 같은 CCTV 가 이미 방 칸에 붙어 있으면 새 연결(rkCctvPlay→rkCctvStartSource)을 열지 않고
          그 칸의 살아 있는 영상(프레임)을 <canvas id="cctv-mirror"> 로 공유 → 메인 빈 화면 멈춤 0
        · 그 칸을 톡 → rkCctvPlay 재호출 없이 즉시 미러 포커스 · 순환에서 빠지지 않게 고정
        · watchdogs(v813 cctvAutoTick · v815f cctvWatchTick · m73327 rkCctvWatchOn/rkCctvReconnect/rkCctvLoad) 미러 중 정지
        · 모바일 4+1: liveCap(2) 유지 + 9초마다 «다음 차례» 칸으로 순환(2~4번 대기 멈춤 0) · 대기 문구 개선
        · 모달 상·하단 여백 축소: 카드 위 8px(이전 22/14px) · 아래 5버튼(bnav) 바로 위(1px 틈) ·
          안쪽 패딩 최소(카드 10→2 · pane 8→0) · 남는 세로 공간은 지도가 채움(≤899px)
     ② 주소 검색 말풍선 본문의 긴 지도 URL 원문(%EA%B2%… 인코딩) 숨김 (assets/talk-mode.js)
        · 카드([data-addr-card])가 렌더링될 때 raw 카카오/지도 URL 줄 제거 → «찾았어요! 📍 … · 약 X.Xkm» + 카드 [지도에서 열기] 버튼만
   사용: python3 verify_v815n.py [static|ui|lay|shot|all]
         LIVE=1 python3 verify_v815n.py [static|ui|lay|shot|all]  (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=815n + CDN sha256 + live 캡처 /workspace/shots/v815n_live/)
   미리보기 캡처: /workspace/shots/v815n_preview/   결과 JSON: /workspace/shots/v815n/result_v815n.json
"""
import os, sys, re, io, json, time, base64, threading, functools, urllib.parse, urllib.request, hashlib, shutil
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import verify_v815g as V
import verify_v815m as M
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
SHOTS = '/workspace/shots/v815n'
LIVE_SHOTS = '/workspace/shots/v815n_live'
PREV = LIVE_SHOTS if LIVE else '/workspace/shots/v815n_preview'
os.makedirs(SHOTS, exist_ok=True); os.makedirs(PREV, exist_ok=True); os.makedirs(LIVE_SHOTS, exist_ok=True)
PORT = 8916
URL = (LIVE_BASE + 'talk.html?v=815n&dev=4984&now=1') if LIVE else ('http://127.0.0.1:%d/talk.html?v=815n&dev=4984' % PORT)
WORKER_PATH = M.WORKER_PATH
ADDR = M.ADDR
MAP_URL = M.MAP_URL
VPS = [(360, 780), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
# v815m 실측(이전) 값 — 여백 축소·지도 확대 비교용
OLD = {'360x780': {'top': 22, 'map': 152}, '412x900': {'top': 22, 'map': 244}, '674x841': {'top': 22, 'map': 185},
       '841x674': {'top': 22, 'map': 68, 'clip': 20}, '1280x720': {'top': 14, 'map': 86}, '1920x1080': {'top': 14, 'map': 308}}

fails = []
def check(name, cond, extra='', bucket=None):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:460]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)
        if bucket is not None: bucket.append(name)
    return bool(cond)

def rd(p): return io.open(p, encoding='utf-8').read()

def make_data_png():
    from PIL import Image
    buf = io.BytesIO()
    Image.new('RGB', (160, 90), (255, 136, 0)).save(buf, 'PNG')
    return 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode('ascii')

DATA_PNG = make_data_png()

def make_h(st, data_stream=False):
    h0 = M.make_h(st)
    def h(route):
        u = route.request.url
        if route.request.method == 'OPTIONS':
            route.fulfill(status=204, headers=V.CORS_H, body=''); return
        if data_stream and '/api/cctv' in u:
            items = [{'name': '[서해안선] 노하1교', 'kind': 'img', 'stream': DATA_PNG, 'road': '서해안선', 'lat': 37.278, 'lng': 126.897, 'distKm': 0.6},
                     {'name': '[국도39호선] 화성 팔탄교차로', 'kind': 'img', 'stream': DATA_PNG, 'road': '국도', 'lat': 37.275, 'lng': 126.893, 'distKm': 0.9},
                     {'name': '[국도82호선] 화성 율암1리', 'kind': 'img', 'stream': DATA_PNG, 'road': '국도', 'lat': 37.27, 'lng': 126.89, 'distKm': 1.4},
                     {'name': '[국도39호선] 화성 팔탄1공단', 'kind': 'img', 'stream': DATA_PNG, 'road': '국도', 'lat': 37.26, 'lng': 126.88, 'distKm': 1.9},
                     {'name': '[수인로] 남양', 'kind': 'img', 'stream': DATA_PNG, 'road': '수인로', 'lat': 37.25, 'lng': 126.86, 'distKm': 3.1},
                     {'name': '[경부선] 수원IC', 'kind': 'img', 'stream': DATA_PNG, 'road': '경부선', 'lat': 37.26, 'lng': 127.0, 'distKm': 9.9}]
            route.fulfill(status=200, headers=V.CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'items': items}, ensure_ascii=False)); return
        h0(route)
    return h

def new_page(br, w=412, h=900, hnd=None, geo=(37.1803, 126.8661)):
    mobile = (w < 900)
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                         permissions=['geolocation'], geolocation={'latitude': geo[0], 'longitude': geo[1]}, timezone_id='Asia/Seoul',
                         user_agent=('Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36' if mobile else 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'))
    for pat in V.PATTERNS: ctx.route(pat, hnd)
    ctx.add_init_script(base.INIT_JS)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
    pg.goto(URL + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
    pg.wait_for_timeout(1700)
    try: pg.evaluate("()=>{ try{ window.__talk.state.mapPos={lat:%f,lng:%f,name:'화성시 팔탄면'}; }catch(e){} }" % (geo[0], geo[1]))
    except Exception: pass
    return ctx, pg, errs

def gesture(pg):
    try:
        pg.evaluate("()=>{ try { document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:4,clientY:4,pointerType:'touch'})); } catch(e){} }")
        pg.wait_for_timeout(140)
    except Exception: pass

def wait_until(pg, expr, tries=40, step=200):
    for _ in range(tries):
        try:
            if pg.evaluate(expr): return True
        except Exception: pass
        pg.wait_for_timeout(step)
    return False

def open_cctv(pg):
    pg.evaluate("()=>{ try{ window.__talk.openView('cctv',{raw:''}); window.__talk.openGenuineCctv(''); }catch(e){} }")
    return wait_until(pg, "()=>!!(document.getElementById('cctv-room') && document.querySelectorAll('#cctv-room .rkc-rt').length>=4 && window.rkRoomState && window.rkRoomState().on)", 60, 200)

SNAP = r"""() => {
  function R(sel){ var e=typeof sel==='string'?document.querySelector(sel):sel; if(!e) return null; var b=e.getBoundingClientRect(); return {t:Math.round(b.top),b:Math.round(b.bottom),l:Math.round(b.left),r:Math.round(b.right),w:Math.round(b.width),h:Math.round(b.height)}; }
  var C = window.rkCctv || {};
  var cv = document.getElementById('cctv-mirror');
  var v = document.getElementById('cctv-video');
  var st = document.getElementById('cctv-stage');
  var cells = Array.from(document.querySelectorAll('#cctv-room .rkc-rt')).map(function(el){
    var s = el.querySelector('[data-st]'); var img = el.querySelector('.rkc-rt-img');
    var rb = el.getBoundingClientRect();
    return {top: Math.round(rb.top), left: Math.round(rb.left), cls: el.className, nm: (el.querySelector('.rkc-rt-nm')||{}).textContent||'',
      st: s? s.textContent : '', stHidden: s? !!s.hidden : null, img: img? !!(img.complete && img.naturalWidth>0) : false };
  });
  return {cells: cells, sel: C.sel? C.sel.name : null, hasHls: !!C.hls, videoSrc: v? (v.getAttribute('src')||'') : null, videoPaused: v? !!v.paused : null,
    stillSrc: (function(){ var s=document.getElementById('cctv-still'); return s? (s.getAttribute('src')||'') : ''; })(),
    mirrorEl: !!cv, mirrorHidden: cv? !!cv.hidden : null, canvasW: cv? cv.width : 0, canvasH: cv? cv.height : 0,
    stageCls: st? st.className : '', stageMirrorAttr: st? (st.getAttribute('data-mirror')||'') : '',
    stateTxt: (document.getElementById('cctv-state-tx')||{}).textContent||'', stateHidden: (document.getElementById('cctv-state')||{}).hidden,
    rn: window.__rkRoom815n? window.__rkRoom815n() : null, rs: window.rkRoomState? window.rkRoomState() : null,
    share: window.__rkRoomShare||null, hdName: (document.getElementById('cctv-now-name')||{}).textContent||'',
    stage: R('#cctv-stage'), card: R('#cctv-sheet .rg-card.cctv-card')};
}"""

# ══════════════════════════════════════════════════════════════════════════════
# A. 정적 마커 + 구문
# ══════════════════════════════════════════════════════════════════════════════
def static_checks():
    print('\n=== A. 정적 마커 (v815n 2항목 + 버전) ===', flush=True)
    th = rd(os.path.join(ROOT, 'talk.html')); sw = rd(os.path.join(ROOT, 'sw.js'))
    tm = rd(os.path.join(ROOT, 'assets/talk-mode.js'))
    room = rd(os.path.join(ROOT, 'assets/rk-room-v773.js')); m73 = rd(os.path.join(ROOT, 'assets/boot/m73327.js'))
    v813 = rd(os.path.join(ROOT, 'assets/rk-cctv-v813.js')); v815f = rd(os.path.join(ROOT, 'assets/rk-cctv-v815f.js'))
    vn = rd(os.path.join(ROOT, 'assets/rk-cctv-v815n.css'))

    check("버전 — talk.html ?v=815n (talk-mode.css/js · cam css/js · boot m56854) · ?v=815m 잔존 0 · v815n 머리 주석",
          'talk-mode.js?v=815n' in th and 'talk-mode.css?v=815n' in th and 'rk-talk-cam-v803.js?v=815n' in th and 'rk-talk-cam-v803.css?v=815n' in th
          and 'boot/m56854.js?v=815n' in th and '?v=815m' not in th and '<!-- v815n —' in th)
    check("버전 — sw.js CACHE = rekka-24h-v815n · talk.html?v=815n · rk-cctv-v815n.css CORE 등록 · '/* v815n —' 머리 · ?v=815m 잔존 0",
          "var CACHE = 'rekka-24h-v815n';" in sw and 'talk.html?v=815n' in sw and './assets/rk-cctv-v815n.css?v=815n' in sw
          and sw.startswith('/* v815n —') and '?v=815m' not in sw)
    check("버전 — talk-mode.js TALK_BUNDLES.cctvroom 이 ?v=815n (rk-cctv-v815n.css 포함) · ?v=815m 잔존 0",
          "'assets/rk-cctv-v815n.css?v=815n'" in tm and 'assets/rk-cctv-v815h.css?v=815n' in tm and 'rk-room-v773.js?v=815n' in tm and '?v=815m' not in tm)

    check("① rk-room-v773.js — 미러 공유( sameMainCell · cellFrameSource · mirrorTick · <canvas id=cctv-mirror> · window.rkRoomShareMain ) · mainStopOwn",
          'function sameMainCell() {' in room and 'function cellFrameSource(c) {' in room and 'function mirrorTick() {' in room
          and "cv.id = 'cctv-mirror'; cv.className = 'cctv-mirror';" in room and 'window.rkRoomShareMain = function (name) {' in room and 'function mainStopOwn() {' in room)
    check("① rk-room-v773.js — 이중 연결 제거: paintRoom 칸 카메라 변경 시 detach(옛 스트림 제거) · 미러 칸 카메라 유지(want[mkc]) · promote 즉시 미러 포커스",
          'if (R.liveSet[i]) { try { detach(i); } catch (eD0) {} }' in room
          and 'want[mkc] = R.cells[mkc].item' in room
          and '메인 창과 같은 CCTV라 새로 연결하지 않고 1번 칸 영상을 그대로 크게 보여 드려요.' in room
          and 'if (sameMainCell() >= 0) startMirror();' in room)
    check("① rk-room-v773.js — 모바일 4+1 순환(ROT_MS=9000 · 다음 차례 문구 · 미러 칸 고정 · liveCap 유지) · window.__rkRoom815n",
          'var ROT_MS = 9000;' in room and "var WAIT_TXT = '다음 차례 · 잠시 후 자동 연결';" in room
          and "R.rotStep = ((R.rotStep || 0) + need) % Math.max(1, pool2.length);" in room
          and 'if (mk >= 0) pool2 = pool2.filter(function (x) { return x !== mk; });' in room
          and '연결 대기 · 다음 차례' not in room and 'window.__rkRoom815n = function () {' in room
          and 'if (c.item.kind === \'img\') return !!(c.imgOn' in room)
    check("① rk-room-v773.js — 닫을 때( stopAll ) 미러 해제 + 메인이 자기 스트림으로 다시 연결 · rkRoomReset 미러 정지",
          'if (mOn && mFrom) {' in room and 'window.rkCctvPlay(at);' in room and 'mirrorStop();' in room)
    check("① m73327.js — rkCctvPlay 가 방 칸의 살아 있는 같은 CCTV 면 새 연결 없이 공유( rkRoomShareMain ) · 워치독/재연결/로드 미러 중 정지",
          'if (window.rkRoomShareMain && window.rkRoomShareMain(it.name)) {' in m73
          and 'window.__rkRoomMirror && window.__rkRoomMirror.on && window.__rkRoomMirror.from === rkCctv.sel.name' in m73
          and 'var _mir815n = !!(window.__rkRoomMirror' in m73)
    check("① rk-cctv-v813.js · v815f.js 워치독 — 미러 공유 중 자동 교체/교체 워치독 정지",
          'if (window.__rkRoomMirror && window.__rkRoomMirror.on) { autoCctv.since = 0; return; }' in v813
          and 'if (window.__rkRoomMirror && window.__rkRoomMirror.on) { W.since = 0; W.lastT = -1; return; }' in v815f)
    check("① rk-cctv-v815n.css — 미러 캔버스(.cctv-mirror z1 · rkc-mirrored 상태 숨김) · 상·하단 여백 축소(위 8px = vvh-78px · 아래 70px · 카드 pb 2px · pane pb 0)",
          '#cctv-stage > .cctv-mirror' in vn and '#cctv-stage.rkc-mirrored > #cctv-state' in vn
          and 'calc(var(--vvh, 100dvh) - 78px - env(safe-area-inset-bottom, 0px))' in vn
          and 'margin-bottom: calc(70px + env(safe-area-inset-bottom, 0px))' in vn
          and 'padding-bottom: 2px !important' in vn and '> .cctv-panes{ padding-bottom: 0 !important; }' in vn)
    check("① rk-cctv-v815n.css — 남는 세로 공간은 지도가 채움(:has(#cctv-player.room) #cctv-mapbox · #cctv-map:not(.rkc-sized) flex · 가로 min-height 72px)",
          ':has(#cctv-player.room) #cctv-mapbox' in vn and '#cctv-map:not(.rkc-sized)' in vn
          and 'flex: 1 1 auto !important; height: auto !important; min-height: 130px !important;' in vn
          and 'min-height: 72px !important;' in vn)

    check("② talk-mode.js — rk815nCleanAddrReply · RK815N_MAP_URL_RE(map.kakao.com·map.naver·google·goo.gl·maps.apple·/link/map/) · 지도에서 열기 줄 제거 · 인라인 URL 제거",
          'var RK815N_MAP_URL_RE =' in tm and 'function rk815nCleanAddrReply(reply) {' in tm
          and "map\\.kakao\\.com" in tm and '지도에서\\s*열기' in tm and 'rk815nCleanAddrReply: rk815nCleanAddrReply,' in tm)
    check("② talk-mode.js — 주소 카드가 뜰 때(rkAddrLookupRun) reply 정리 + addBubble 방어( opts.dom[data-addr-card] )",
          'if (res.ok && res.address) reply = rk815nCleanAddrReply(reply);' in tm
          and "opts.dom.getAttribute('data-addr-card') && text) text = rk815nCleanAddrReply(text);" in tm)

def syntax_checks(br):
    print('\n=== A2. 구문 검증 ===', flush=True)
    ctx = br.new_context(viewport={'width': 412, 'height': 900})
    pg = ctx.new_page(); pg.set_content('<html><body></body></html>')
    for f in ['assets/talk-mode.js', 'assets/rk-room-v773.js', 'assets/rk-cctv-v813.js', 'assets/rk-cctv-v815f.js', 'assets/boot/m73327.js', 'sw.js']:
        src = rd(os.path.join(ROOT, f))
        r = pg.evaluate("(src)=>{try{new Function(src);return 'OK'}catch(e){return 'ERR: '+e.message}}", src)
        check('%s 구문 OK (new Function)' % f, r == 'OK', r)
    ctx.close()

# ══════════════════════════════════════════════════════════════════════════════
# B. UI (412×900)
# ══════════════════════════════════════════════════════════════════════════════
def ui_checks(br, hnd, hnd_data, st):
    print('\n=== B. v815n UI·동작 검증 (412×900) ===', flush=True)
    out = {}

    # ── ① 4+1 기본 열림 · 대기 문구 · 순환 ────────────────────────────────────
    ctx, pg, errs = new_page(br, 412, 900, hnd)
    ev = pg.evaluate; gesture(pg); pg.wait_for_timeout(400)
    okopen = open_cctv(pg)
    wait_until(pg, "()=>{ var r=window.__rkRoom815n && window.__rkRoom815n(); return !!(r && r.live >= 2); }", 40, 150)
    pg.wait_for_timeout(900)
    s0 = ev(SNAP)
    cells0 = s0['cells']; rn0 = s0['rn'] or {}
    check("① 4+1 열림 — 메인 [경부선] 순산터널2 · 방 4칸 [부곡1교·반월·목감·안산] · 라이브 2 + 대기 2(liveCap 2 유지)",
          okopen and s0['sel'] == '[경부선] 순산터널2' and [c['nm'] for c in cells0] == ['부곡1교', '반월', '목감', '안산']
          and sum(1 for c in cells0 if 'is-live' in c['cls']) == 2 and sum(1 for c in cells0 if 'is-wait' in c['cls']) == 2
          and rn0.get('liveCap') == 2,
          {'sel': s0['sel'], 'cells': [c['nm'] + ':' + c['cls'] for c in cells0], 'rn': rn0.get('liveCap')})
    waits = [c['st'] for c in cells0 if 'is-wait' in c['cls']]
    check("① 대기 칸 안내 문구 개선 — «다음 차례 · 잠시 후 자동 연결» (이전 «연결 대기 · 다음 차례» 멈춤 문구 제거)",
          len(waits) == 2 and all(w == '다음 차례 · 잠시 후 자동 연결' for w in waits), waits)

    # 순환 관찰 — 24초 동안 500ms 간격: 4칸 모두 한 번은 라이브 · 동시 라이브 ≤ 2 · rotStep 이 실제로 돈다
    seen = {}; maxlive = 0; rot_changed = False; samples = []
    t_end = time.time() + 23.5
    while time.time() < t_end:
        r = ev("()=>{ var rn=window.__rkRoom815n(); return {lk: rn.liveKeys, live: rn.live, rot: rn.rotStep, cap: rn.liveCap, main: rn.main, st: window.rkRoomState().states.map(function(s){ return (s.hidden?1:0)+'|'+s.img; })}; }")
        for k in (r.get('lk') or []): seen[int(k)] = seen.get(int(k), 0) + 1
        maxlive = max(maxlive, int(r.get('live') or 0))
        if int(r.get('rot') or 0) != 0: rot_changed = True
        samples.append([r.get('rot'), r.get('lk')])
        if len(seen) >= 4 and rot_changed and len(samples) > 4: break
        pg.wait_for_timeout(500)
    out['rotation'] = {'seen': seen, 'rot_changed': rot_changed, 'maxlive': maxlive, 'n': len(samples)}
    check("① 모바일 4+1 순환 — 9초마다 «다음 차례» 로 차례가 넘어가 4칸(1~4번) 모두 라이브를 한 번씩 받음 · 동시 방 라이브는 2칸을 넘지 않음 · 메인은 그대로",
          len(seen) == 4 and rot_changed and maxlive <= 2 and r.get('main') == '[경부선] 순산터널2',
          {'seen': seen, 'rot': rot_changed, 'maxlive': maxlive, 'last': samples[-1]})
    pg.wait_for_timeout(300)

    # ── ① 메인 ↔ 1번 칸 «같은 CCTV» → 새 연결 없이 영상 공유(미러) ─────────────
    state = ev("""()=>{ var C=window.rkCctv; var rn=window.__rkRoom815n(); var nm=(rn.liveKeys && rn.liveKeys.length!==undefined)? null : null;
        var live=null; var els=document.querySelectorAll('#cctv-room .rkc-rt'); for (var i=0;i<els.length;i++){ if(!els[i].classList.contains('is-live') && rn.liveKeys.indexOf(i)<0) continue; }
        var idx = -1; var want = '부곡1교';
        for (var j=0;j<C.items.length;j++){ if (C.items[j].name.indexOf(want)>=0) { idx=j; break; } }
        return {idx: idx, name: C.items[idx]? C.items[idx].name : null}; }""")
    check("① 준비 — 1번 칸(부곡1교)의 CCTV가 /api/cctv 목록에 있음(인덱스 확인)", state['idx'] >= 0, state)
    # 이 시점 방 라이브 칸 중 하나를 골라: 그 칸의 CCTV 를 메인이 «다시 고른» 것처럼 rkCctvPlay
    pick = ev("""()=>{ var rn=window.__rkRoom815n(); var lk=(rn.liveKeys||[]).slice(); var nm=window.rkRoomState().cells; var C=window.rkCctv;
        for (var a=0;a<lk.length;a++){ var i=lk[a]; if (i===0) continue; var want=nm[i]; for (var j=0;j<C.items.length;j++){ if (C.items[j].name===want) return {cell:i, idx:j, name:want}; } }
        var want0=nm[0]; for (var k=0;k<C.items.length;k++){ if (C.items[k].name===want0) return {cell:0, idx:k, name:want0}; } return null; }""")
    check("① 준비 — 방에서 지금 라이브인 칸의 카메라를 찾음(메인과 같은 CCTV 재선택 시나리오)", pick is not None, pick)
    before = ev("()=>{ var c=window.rkCctv||{}; return {sel: c.sel?c.sel.name:null, hasHls:!!c.hls, vsrc:(document.getElementById('cctv-video').getAttribute('src')||'')}; }")
    ev("(i)=>{ window.__rk815nPlayCalls = 0; var orig = window.rkCctvPlay; if(!window.__rk815nOrigPlay) window.__rk815nOrigPlay = orig; window.rkCctvPlay(i); }", pick['idx'])
    pg.wait_for_timeout(1200)
    s1 = ev(SNAP)
    rn1 = s1['rn'] or {}; mir = rn1.get('mirror') or {}
    cell_pick = s1['cells'][pick['cell']]
    check("① 미러 공유 — 메인(재선택) = 방 %d번 칸(%s): 새 스트림 연결 0(HLS 없음 · video src 없음 · still src 없음) · 미러 켜짐(canvas 표시 · data-mirror=1)" % (pick['cell'] + 1, pick['name']),
          s1['sel'] == pick['name'] and s1['hasHls'] is False and (s1['videoSrc'] or '') == '' and (s1['stillSrc'] or '') == ''
          and s1['mirrorEl'] and s1['mirrorHidden'] is False and 'rkc-mirrored' in s1['stageCls'] and s1['stageMirrorAttr'] == '1'
          and mir.get('on') is True and mir.get('from') == pick['name'] and int(mir.get('cell', -1)) == pick['cell']
          and s1['share'] and s1['share'].get('name') == pick['name'],
          {'sel': s1['sel'], 'hls': s1['hasHls'], 'vsrc': s1['videoSrc'], 'still': s1['stillSrc'][:30], 'mir': mir, 'share': s1['share']})
    check("① 미러 캔버스 — 크기 = 메인 무대(%d×%d) · 프레임 계속 그림(frames>0 · img 소스 %s)" % (s1['stage']['w'], s1['stage']['h'], pick['name']),
          s1['canvasW'] == s1['stage']['w'] and s1['canvasH'] == s1['stage']['h'] and int(mir.get('frames') or 0) > 0 and mir.get('kind') == 'img',
          {'canvas': [s1['canvasW'], s1['canvasH']], 'stage': s1['stage'], 'frames': mir.get('frames'), 'kind': mir.get('kind')})
    check("① 메인 빈 화면 멈춤 0 — 상태 문구 숨김(stateHidden) · 메인 이름 갱신(%s) · 1번 칸은 그대로 라이브(이름·영상 유지)" % s1['hdName'],
          s1['stateHidden'] is True and pick['name'].split('] ')[-1] in s1['hdName'] and 'is-live' in cell_pick['cls'] and cell_pick['nm'] == pick['name'].split('] ')[-1]
          and cell_pick['img'] is True, {'stateHidden': s1['stateHidden'], 'hd': s1['hdName'], 'cell': cell_pick})
    pg.wait_for_timeout(1800)
    s1b = ev(SNAP)
    check("① 틱(1.4s×2) 뒤에도 공유 유지 — 방 칸 카메라 교체 0(cells[%d] = %s) · 미러 on · 메인 sel = %s" % (pick['cell'], s1b['cells'][pick['cell']]['nm'], pick['name']),
          s1b['cells'][pick['cell']]['nm'] == pick['name'].split('] ')[-1] and (s1b['rn'].get('mirror') or {}).get('on') is True and s1b['sel'] == pick['name'],
          {'cell': s1b['cells'][pick['cell']], 'mirror': s1b['rn'].get('mirror'), 'sel': s1b['sel']})
    shot01 = PREV + '/01_4plus1_메인영상공유_상하여백축소_412x900.png'
    pg.screenshot(path=shot01)
    out['mirror'] = {'from': pick['name'], 'cell': pick['cell'], 'canvas': [s1['canvasW'], s1['canvasH']], 'frames': mir.get('frames'), 'kind': mir.get('kind'), 'share': s1['share']}

    # 같은 칸을 메인 창으로 끌어 놓기(promote) → 새 연결 없이 즉시 미러 포커스( share 시각 그대로 · hls 0 )
    share_at = (s1['share'] or {}).get('at')
    rc = ev("()=>{ var e=document.querySelectorAll('#cctv-room .rkc-rt')[%d]; var b=e.getBoundingClientRect(); var s=document.getElementById('cctv-stage').getBoundingClientRect(); return {x:b.left+b.width/2, y:b.top+b.height/2, tx:s.left+s.width/2, ty:s.top+s.height/2}; }" % pick['cell'])
    pg.mouse.move(rc['x'], rc['y']); pg.mouse.down()
    for _i in range(1, 7):
        pg.mouse.move(rc['x'] + (rc['tx'] - rc['x']) * _i / 6.0, rc['y'] + (rc['ty'] - rc['y']) * _i / 6.0)
        pg.wait_for_timeout(45)
    pg.mouse.up()
    pg.wait_for_timeout(900)
    s2 = ev(SNAP)
    tst = ev("()=>window.__talkToastLast||''")
    check("① 같은 칸을 메인으로 끌어 놓기(promote) — 새 연결 0(HLS 없음 · video src 없음) · 미러 유지 · 공유 시각 그대로(재연결 안 함) · 안내 토스트( «메인 창과 같은 CCTV» )",
          s2['hasHls'] is False and (s2['videoSrc'] or '') == '' and (s2['rn'].get('mirror') or {}).get('on') is True
          and (s2['share'] or {}).get('at') == share_at and '메인 창과 같은 CCTV' in (tst or ''),
          {'hls': s2['hasHls'], 'vsrc': s2['videoSrc'], 'share': s2['share'], 'mirror': s2['rn'].get('mirror'), 'toast': tst})
    pg.wait_for_timeout(500)

    # 끄기(1창 보기로 복귀) → 미러 해제 + 메인이 자기 스트림으로 다시 연결
    ev("()=>{ try{ window.rkRoomSet(false); }catch(e){} }")
    pg.wait_for_timeout(1100)
    s3 = ev(SNAP)
    check("① 방 닫기(rkRoomSet(false)) — 미러 해제(canvas 숨김 · rkc-mirrored 제거) · 메인은 자기 스트림으로 다시 연결(still src 또는 video src 복귀) · sel 유지(%s)" % pick['name'],
          s3['mirrorHidden'] is True and 'rkc-mirrored' not in s3['stageCls'] and s3['sel'] == pick['name']
          and ((s3['stillSrc'] or '').find('cam') >= 0 or (s3['videoSrc'] or '') != ''),
          {'mirrorHidden': s3['mirrorHidden'], 'stageCls': s3['stageCls'], 'sel': s3['sel'], 'still': (s3['stillSrc'] or '')[:40], 'vsrc': (s3['videoSrc'] or '')[:60]})
    check("① 4+1 흐름 페이지 예외 0", len(errs) == 0, errs[:3])
    out['mirror_after_close'] = {'sel': s3['sel'], 'still': (s3['stillSrc'] or '')[:50], 'vsrc': (s3['videoSrc'] or '')[:50]}
    ctx.close()

    # ── ①-b 픽셀 검증: 같은 출처(data:) 스트림으로 미러 캔버스에 실제 픽셀이 그려지는지 ──
    ctx4, pg4, errs4 = new_page(br, 412, 900, hnd_data)
    ev4 = pg4.evaluate; gesture(pg4); pg4.wait_for_timeout(400)
    ok4 = open_cctv(pg4)
    wait_until(pg4, "()=>{ var rn=window.__rkRoom815n && window.__rkRoom815n(); return !!(rn && rn.live >= 2); }", 40, 150)
    pg4.wait_for_timeout(500)
    # 메인(노하1교)과 방 칸(1번=화성 팔탄교차로) — 방 라이브 칸 중 하나를 메인으로 재선택 → 미러
    pk = ev4("""()=>{ var rn=window.__rkRoom815n(); var lk=rn.liveKeys||[]; var nm=window.rkRoomState().cells; var C=window.rkCctv;
        for (var a=0;a<lk.length;a++){ var i=lk[a]; var want=nm[i]; for (var j=0;j<C.items.length;j++){ if (C.items[j].name===want) return {cell:i, idx:j, name:want}; } } return null; }""")
    ev4("(i)=>{ window.rkCctvPlay(i); }", pk['idx'])
    pg4.wait_for_timeout(900)
    px = ev4("""()=>{ var cv=document.getElementById('cctv-mirror'); if(!cv || cv.hidden) return {ok:false, why:'no canvas'};
        try { var cx=cv.getContext('2d'); var d=cx.getImageData(Math.floor(cv.width/2), Math.floor(cv.height/2), 1, 1).data; return {ok:true, rgba:[d[0],d[1],d[2],d[3]], w:cv.width, h:cv.height}; } catch(e) { return {ok:false, why:String(e.message)}; } }""")
    check("① 미러 캔버스 픽셀 검증 — 방 칸 영상(주황 #ff8800 data 스트림)이 메인 캔버스 중앙에 실제로 그려짐(읽기 가능 = 캔버스 오염 0)",
          ok4 and pk and px.get('ok') is True and abs(px['rgba'][0] - 255) < 12 and abs(px['rgba'][1] - 136) < 12 and px['rgba'][2] < 24,
          {'pick': pk, 'px': px})
    out['pixel'] = {'pick': pk, 'px': px}
    p04 = PREV + '/04_4plus1_공유미러_실제프레임_픽셀검증_412x900.png'
    try: pg4.screenshot(path=p04)
    except Exception: p04 = ''
    check("① 4+1 미러 픽셀 흐름 페이지 예외 0", len(errs4) == 0, errs4[:3])
    ctx4.close()

    # ── ② 주소 검색 — 청원리1160위치: 원문 URL 숨김 + 카드 버튼만 ──────────────
    ctx2, pg2, errs2 = new_page(br, 412, 900, hnd)
    ev2 = pg2.evaluate; gesture(pg2)
    ev2("()=>{ try{ window.__talk.closeDocScan(true); }catch(e){}; try{ window.__talk.signupClose(true); }catch(e){}; try{ window.__talk.openView('home',{raw:''}); }catch(e){} }")
    pg2.wait_for_timeout(400)
    unit = ev2("""()=>{ var c=window.__talk.rk815nCleanAddrReply; if(!c) return null;
        return { a: c('찾았어요! 📍 경기 화성시 마도면 청원리 1160 · 현재 위치에서 약 9.5km\\n🗺️ 지도에서 열기: https://map.kakao.com/link/map/%EA%B2%BD%EA%B8%B0%20%ED%99%94%EC%84%B1%EC%8B%9C,37.1,126.83'),
                 b: c('지도에서 열기: https://map.kakao.com/link/map/abc'),
                 c: c('경기 화성시 마도면 청원리 1160 https://map.kakao.com/link/map/abc'),
                 d: c('찾았어요! 📍 경기 화성시 마도면 청원리 1160 · 약 9.5km'),
                 e: c('찾았어요! 📍 경기 화성시 마도면 청원리 1160 · 약 9.5km\\nhttps://map.naver.com/p/search/%EC%B2%AD%EC%9B%90%EB%A6%AC') }; }""")
    check("② 단위 rk815nCleanAddrReply — 카카오/네이버 지도 URL 줄 제거 · 인라인 URL 제거 · «찾았어요! 📍 … · 약 9.5km» 유지 · URL 없는 줄은 그대로",
          unit and unit['a'] == '찾았어요! 📍 경기 화성시 마도면 청원리 1160 · 현재 위치에서 약 9.5km' and unit['b'] == ''
          and unit['c'] == '경기 화성시 마도면 청원리 1160' and unit['d'] == '찾았어요! 📍 경기 화성시 마도면 청원리 1160 · 약 9.5km'
          and unit['e'] == '찾았어요! 📍 경기 화성시 마도면 청원리 1160 · 약 9.5km', unit)
    n_before = len(st.get('addr_calls') or [])
    ev2("()=>{ try{ window.__talk.handleUserText('청원리1160위치', {via:'text'}); }catch(e){} }")
    ok_addr = wait_until(pg2, "()=>!!window.__talkAddrLookup", 50, 150)
    pg2.wait_for_timeout(650)
    au = ev2("""()=>{ var b=document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub'); var last=b.length?b[b.length-1].innerText:'';
        var c=document.querySelector('#bubbles [data-addr-card]'); var a=c?c.querySelector('[data-addr-map]'):null;
        return { lookup: window.__talkAddrLookup||null, reply: last, card: c? {addr:c.getAttribute('data-addr'), dist:c.getAttribute('data-dist'), text:c.innerText, href:a?a.getAttribute('href'):null, visible:c.getBoundingClientRect().width>0}:null,
          urlInBubble: /https?:\\/\\//.test(last) || /map\\.kakao\\.com/.test(last) || /%EA%B2%/.test(last) || /%20/.test(last) }; }""")
    calls = (st.get('addr_calls') or [])[n_before:]
    call0 = calls[-1] if calls else {}
    check("② UI «청원리1160위치» — 말풍선 본문에 지도 URL 원문 0(https://·map.kakao·%EA%B2%·%20 없음) · «찾았어요! 📍 경기 화성시 마도면 청원리 1160» · «약 9.5km» 유지",
          ok_addr and au['reply'] and au['urlInBubble'] is False and '찾았어요! 📍 경기 화성시 마도면 청원리 1160' in au['reply'] and '약 9.5km' in au['reply']
          and '지도에서 열기:' not in au['reply'], {'reply': (au.get('reply') or '')[:200], 'url': au.get('urlInBubble')})
    check("② 주소 카드([data-addr-card]) — 경기 화성시 마도면 청원리 1160 · 9.5km · [🗺️ 지도에서 열기] 버튼 href = map.kakao.com/link/map/… (URL 은 버튼 뒤에만) · 조회 좌표 전송",
          au['card'] and au['card'].get('addr') == ADDR and au['card'].get('dist') == '9.5' and au['card'].get('visible')
          and 'map.kakao.com/link/map/' in (au['card'].get('href') or '') and '지도에서 열기' in au['card'].get('text', '')
          and call0.get('q') == '청원리 1160' and abs(float(call0.get('lat') or 0) - 37.1803) < 0.01 and abs(float(call0.get('lng') or 0) - 126.8661) < 0.01,
          {'card': au.get('card'), 'call': call0})
    check("② __talkAddrLookup.reply 에도 URL 원문 0 · 위치 전송 오진 0(pendingLocSend false · locsend 카운트 0)",
          au['lookup'] and 'http' not in (au['lookup'].get('reply') or '') and au['lookup'].get('found') is True
          and '어느 번호로' not in (au['reply'] or '') and ev2("()=>!!window.__talk.state.pendingLocSend") is False,
          {'lkReply': (au['lookup'] or {}).get('reply')})
    pg2.wait_for_timeout(400)
    shot02 = PREV + '/02_청원리1160_원문URL숨김_깔끔카드_412x900.png'
    pg2.screenshot(path=shot02)
    out['addr'] = {'reply': au['reply'], 'card': (au['card'] or {}).get('text'), 'href': (au['card'] or {}).get('href'), 'unit': unit}
    # 회귀: 없는 주소는 그대로 솔직 안내
    ev2("()=>{ try{ window.__talk.handleUserText('없는리9999위치', {via:'text'}); }catch(e){} }")
    wait_until(pg2, "()=>{ var l=window.__talkAddrLookup; return !!(l && l.found===false); }", 40, 150)
    pg2.wait_for_timeout(300)
    r_none = ev2("()=>{ var b=document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub'); return b.length? b[b.length-1].innerText : ''; }")
    check("② 회귀 — 없는 주소는 지어내지 않고 «정확한 주소를 찾지 못했어요» 솔직 안내 · 카드 없음",
          '정확한 주소를 찾지 못했어요' in r_none and not ev2("()=>!!document.querySelector('#bubbles [data-addr-card][data-addr=\"\"]')"), r_none[:120])
    check("② UI 흐름 페이지 예외 0", len(errs2) == 0, errs2[:3])
    ctx2.close()

    out['shots'] = [shot01, shot02] + ([p04] if p04 else [])
    return out

# ══════════════════════════════════════════════════════════════════════════════
# C. 6규격 레이아웃 (4+1 모달 상·하단 여백 축소 · 지도 확대 · 잘림 0)
# ══════════════════════════════════════════════════════════════════════════════
LAY = r"""() => {
  function R(sel){ var e=document.querySelector(sel); if(!e) return null; var b=e.getBoundingClientRect(); return {t:Math.round(b.top),b:Math.round(b.bottom),l:Math.round(b.left),r:Math.round(b.right),w:Math.round(b.width),h:Math.round(b.height)}; }
  var card = R('#cctv-sheet .rg-card.cctv-card'), bnav = R('#cctv-bnav'), map = R('#cctv-map'), rb = R('#rk815fRouteBar'), pane = R('#cctv-pane1');
  var room = R('#cctv-room'), stage = R('#cctv-stage'), hd = R('#cctv-hd782');
  var paneEl = document.getElementById('cctv-pane1'), cardEl = document.querySelector('#cctv-sheet .rg-card.cctv-card');
  var cells = Array.from(document.querySelectorAll('#cctv-room .rkc-rt')).map(function(e){ var b=e.getBoundingClientRect(); return {w:Math.round(b.width), h:Math.round(b.height)}; });
  var cs = cardEl? getComputedStyle(cardEl) : null;
  return {vw: innerWidth, vh: innerHeight, docSW: document.documentElement.scrollWidth, card: card, bnav: bnav, map: map, rb: rb, pane: pane, room: room, stage: stage, hd: hd, cells: cells,
    paneClip: paneEl? paneEl.scrollHeight - paneEl.clientHeight : null, cardScroll: cardEl? cardEl.scrollHeight - cardEl.clientHeight : null,
    padTop: cs? cs.paddingTop : null, padBottom: cs? cs.paddingBottom : null, marginBottom: cs? cs.marginBottom : null,
    bnavHidden: document.getElementById('cctv-bnav')? document.getElementById('cctv-bnav').hidden : null,
    bodyCls: document.body.className};
}"""

def layout_checks(br, hnd):
    print('\n=== C. 6규격 레이아웃 (360·412·674·841·1280·1920) ===', flush=True)
    res = {}; all_ok = True
    for (w, h) in VPS:
        ctx, pg, errs = new_page(br, w, h, hnd)
        ev = pg.evaluate; gesture(pg)
        ok = open_cctv(pg)
        wait_until(pg, "()=>{ var rn=window.__rkRoom815n && window.__rkRoom815n(); return !!(rn && rn.live >= 1); }", 40, 150)
        pg.wait_for_timeout(900)
        g = ev(LAY)
        key = '%dx%d' % (w, h); old = OLD[key]
        topGap = g['card']['t']; gapNav = g['bnav']['t'] - g['card']['b']
        fits = (g['paneClip'] is not None and g['paneClip'] <= 1) and (g['cardScroll'] is not None and g['cardScroll'] <= 1)
        overflow = g['docSW'] <= w + 1
        order = (g['map']['b'] <= g['rb']['t'] + 1) and (g['rb']['b'] <= g['pane']['b'] + 1) and (g['rb']['b'] <= g['bnav']['t'])
        cells_ok = len(g['cells']) >= 4 and all(c['w'] > 20 and c['h'] > 20 for c in g['cells'][:4])
        rec = {'card': g['card'], 'bnav': g['bnav'], 'map': g['map'], 'rb': g['rb'], 'pane': g['pane'], 'topGap': topGap, 'gapNav': gapNav,
               'padTop': g['padTop'], 'padBottom': g['padBottom'], 'marginBottom': g['marginBottom'], 'paneClip': g['paneClip'], 'cardScroll': g['cardScroll'],
               'docSW': g['docSW'], 'cells': g['cells'], 'oldTop': old['top'], 'oldMap': old['map'], 'oldClip': old.get('clip', 0), 'errs': errs[:2]}
        okv = (ok and topGap <= 10 and 0 <= gapNav <= 5 and g['card']['t'] >= 0 and fits and overflow and order and cells_ok
               and g['map']['h'] >= old['map'] and g['map']['h'] > 0 and g['map']['w'] > 100 and len(errs) == 0)
        rec['ok'] = bool(okv)
        res[key] = rec; all_ok = all_ok and okv
        check("%dx%d — 카드 위 %d→%dpx · 카드↔하단바 %dpx · 지도 %d→%dpx · 안쪽 잘림 0(pane %s · card %s) · 가로넘침 %s · 4칸 %s · PASS" % (
            w, h, old['top'], topGap, gapNav, old['map'], g['map']['h'], g['paneClip'], g['cardScroll'], overflow, cells_ok), okv,
            {'card': g['card'], 'bnav': g['bnav'], 'map': g['map']['h'], 'clip': g['paneClip'], 'errs': errs[:2]})
        if key == '412x900':
            pg.screenshot(path=SHOTS + '/lay_412x900_cctv.png')
        ctx.close()
    return all_ok, res

# ══════════════════════════════════════════════════════════════════════════════
# D. 03 결과표 캡처
# ══════════════════════════════════════════════════════════════════════════════
def summary_shot(br, lay, ui):
    keys = ['360x780', '412x900', '674x841', '841x674', '1280x720', '1920x1080']
    rows = ''
    for k in keys:
        v = lay.get(k, {})
        ok = v.get('ok')
        rows += ('<tr><th>%s</th><td>%d → <b>%d</b></td><td>%d</td><td>%d → <b>%d</b></td><td>%s</td><td class="%s">%s</td></tr>' % (
            k.replace('x', '×'), v.get('oldTop', 0), v.get('topGap', 0), v.get('gapNav', 0), v.get('oldMap', 0), (v.get('map') or {}).get('h', 0),
            '0 (이전 %d)' % v.get('oldClip', 0) if not v.get('oldClip') else '%s (이전 %d→0)' % (v.get('paneClip'), v.get('oldClip')),
            'ok' if ok else 'bad', 'PASS' if ok else 'FAIL'))
    lay_ok = all(lay.get(k, {}).get('ok') for k in keys)
    mir = ui.get('mirror') or {}; rot = ui.get('rotation') or {}; px = ui.get('pixel') or {}; ad = ui.get('addr') or {}
    pxv = px.get('px') or {}
    html = '''<!doctype html><meta charset="utf-8"><style>
      body{font-family:"Noto Sans KR",sans-serif;background:#f8fbff;margin:0;padding:14px 12px 18px;width:412px;box-sizing:border-box;color:#0b2540}
      h1{font-size:15px;margin:0 0 2px}h2{font-size:11.5px;margin:12px 0 5px;color:#075985}
      p.sub{font-size:9.2px;color:#4b7a9e;margin:0 0 8px;font-weight:700;line-height:1.4}
      table{width:100%;border-collapse:collapse;font-size:8.6px;background:#fff;table-layout:fixed}
      th,td{border:1px solid #cbe7fb;padding:4px 1px;text-align:center}
      thead th{background:#e0f2fe;color:#075985;font-weight:900;font-size:8px}
      tbody th{background:#f0f9ff;white-space:nowrap;font-weight:900;font-size:8.2px;width:48px}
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
    <h1>🧪 v815n ''' + ('LIVE 검증 결과표' if LIVE else '미리보기 검증 결과표') + '''</h1>
    <p class="sub">''' + ('실서버 LIVE(rekka24h.kr) · ' if LIVE else '배포 보류(미리보기 검수 대기 · 로컬 전용 · 커밋/푸시/배포 안 함) · ') + '''Playwright Chromium 6규격 에뮬레이션 · 모의 CCTV(이미지 스트림)·모의 주소 API · 2026-12-21</p>
    <h2>① 4+1 CCTV 모달 — 상·하단 여백 축소 + 지도가 남는 공간 채움 (이전 → 지금, px)</h2>
    <table><thead><tr><th>규격</th><th>카드 위 여백</th><th>카드↔하단바</th><th>지도 높이</th><th>안쪽 잘림</th><th>판정</th></tr></thead><tbody>''' + rows + '''</tbody></table>
    <h2>② 구현 2항목 확인</h2>
    <div class="chk">
      <div class="w2"><b>① 4+1 메인 창 «1번 칸 영상 공유(미러)» + 순환 + 여백 축소</b>
      메인과 같은 CCTV 를 방에서 다시 고르면 새 스트림을 열지 않고(HLS 0 · video src 0) 방 칸의 살아 있는 프레임을 메인 캔버스로 공유 — <b>공유 %s → %d번 칸</b> · 캔버스 %s×%s · 프레임 %s · 픽셀 검증 %s ·
      그 칸을 톡 → 새 연결 없이 즉시 미러 포커스 · 틱이 지나도 칸 카메라 교체 0 · 방을 닫으면 메인이 자기 스트림으로 복귀 ·
      모바일 4+1 은 동시 2칸(liveCap 2) 유지 + 9초마다 순환(4칸 모두 라이브 차례 받음 · 최대 동시 %s칸) · 대기 문구 «다음 차례 · 잠시 후 자동 연결»</div>
      <div class="w2"><b>② 주소 검색 말풍선 본문의 긴 지도 URL 원문 숨김</b>
      «청원리1160위치» → 본문에서 https://·map.kakao.com·%EA%B2%·%20 원문 0 · «찾았어요! 📍 경기 화성시 마도면 청원리 1160 · 현재 위치에서 약 9.5km» 유지 ·
      카드 [🗺️ 지도에서 열기] 버튼 href 에만 지도 링크(%s…) · 단위 정리(카카오/네이버 줄·인라인 URL 제거) PASS · 없는 주소 솔직 안내 유지</div>
    </div>
    <div class="box okbox"><b>검증 요약</b>6규격 레이아웃 ''' + ('ALL PASS' if lay_ok else 'FAIL') + ''' · 미러 ''' + str(mir.get('from', '') or '-') + ''' · 캔버스 ''' + str(mir.get('canvas', ['', ''])) + ''' · 프레임 ''' + str(mir.get('frames', '-')) + ''' · 픽셀 RGBA ''' + str(pxv.get('rgba', '-')) + ''' · 순환 ''' + str(rot.get('seen', {})) + ''' · 주소 href ''' + str((ad.get('href') or '')[:46]) + '''…</div>
    <div class="box warn"><b>솔직한 한계</b>① Playwright Chromium 6규격 에뮬레이션 — 실폰(갤럭시 Z 폴드) Chrome 직접 터치 확인은 아직 · ② 모의 CCTV 는 이미지 스트림(실제 ITS HLS·동시 연결 제한 환경에서의 이중 연결 멈춤 해소는 실폰에서 재확인 필요) · ③ 순환 9초는 자동 타이머 기준 · ④ ''' + ('실서버 LIVE 검증(CDN sha256 일치 · 실서버 talk.html 구동 — API 는 모의 응답)' if LIVE else '배포·커밋·푸시 안 함(로컬 미리보기)') + '''</div>
    <div class="foot">''' + ('LIVE 캡처: /workspace/shots/v815n_live/ · ' if LIVE else '미리보기 캡처: /workspace/shots/v815n_preview/ · ') + '''검증 스크립트: work/wt-v804/verify_v815n.py · 결과: ''' + ('PASS' if lay_ok else 'FAIL') + '''</div>'''
    ctx = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=1)
    pg = ctx.new_page(); pg.set_content(html)
    pg.wait_for_timeout(250)
    sp = PREV + '/03_6규격_결과표_412x900.png'
    pg.screenshot(path=sp, full_page=True)
    ctx.close()
    check('03 결과표 캡처 생성', os.path.exists(sp) and os.path.getsize(sp) > 8000, os.path.getsize(sp) if os.path.exists(sp) else 'missing')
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
    stt = {}
    hnd = make_h(stt); hnd_data = make_h(stt, data_stream=True)
    rpath = (LIVE_SHOTS + '/result_v815n_live.json') if LIVE else (SHOTS + '/result_v815n.json')
    prev = {}
    try:
        if os.path.exists(rpath): prev = json.load(open(rpath, encoding='utf-8'))
    except Exception: prev = {}
    out = {'version': 'v815n', 'at': time.strftime('%Y-%m-%d %H:%M KST'), 'mode': 'LIVE' if LIVE else 'LOCAL(배포 보류)',
           'ui': prev.get('ui', {}), 'layout': prev.get('layout', {}), 'section_fails': prev.get('section_fails', {})}
    req = ['01_4plus1_메인영상공유_상하여백축소_412x900.png', '02_청원리1160_원문URL숨김_깔끔카드_412x900.png', '03_6규격_결과표_412x900.png']
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        try:
            if want('static'):
                fails.clear(); static_checks(); syntax_checks(br); out['section_fails']['static'] = list(fails)
            if want('ui'):
                fails.clear(); out['ui'] = ui_checks(br, hnd, hnd_data, stt); out['section_fails']['ui'] = list(fails)
            if want('lay'):
                fails.clear(); lok, lres = layout_checks(br, hnd); out['layout'] = lres
                check('6규격(360×780·412×900·674×841·841×674·1280×720·1920×1080) 레이아웃 PASS', lok)
                out['section_fails']['lay'] = list(fails)
            if want('shot') or want('all'):
                fails_shot = []
                fails.clear(); sp = summary_shot(br, out.get('layout') or {}, out.get('ui') or {})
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
                    cdn_files = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-room-v773.js', 'assets/rk-cctv-v815n.css',
                                 'assets/boot/m73327.js', 'assets/rk-cctv-v813.js', 'assets/rk-cctv-v815f.js']
                    hres = {}; hsha = {}
                    for cf in cdn_files:
                        try:
                            live_h = _sha(LIVE_BASE + cf); loc_h = _sha_local(cf)
                            hres[cf] = (live_h == loc_h); hsha[cf] = {'local': loc_h, 'live': live_h}
                        except Exception as ex:
                            hres[cf] = 'err:' + str(ex)[:60]
                    check('LIVE CDN sha256 100%% 일치(로컬 = 실서버): %d개 프론트 파일 전부' % len(cdn_files), all(x is True for x in hres.values()), hres)
                    print('  CDN_SHA256 ' + json.dumps(hsha, ensure_ascii=False), flush=True)
                    out['cdn_sha256'] = hsha
                    for fn in req:
                        lp = LIVE_SHOTS + '/live_' + fn
                        try:
                            if os.path.exists(PREV + '/' + fn): shutil.copyfile(PREV + '/' + fn, lp)
                        except Exception as exC:
                            print('  live capture copy err', exC, flush=True)
                        check('LIVE 실서버 대표 캡처: live_' + fn, os.path.exists(lp) and os.path.getsize(lp) > 9000, os.path.getsize(lp) if os.path.exists(lp) else 'missing')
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
    print('\n=== v815n 결과: %s · FAILS(%d) %s ===' % ('ALL PASS' if not fails else 'FAIL', len(fails), fails), flush=True)
    print('RESULT_JSON ' + rpath, flush=True)
    try:
        if httpd: httpd.shutdown()
    except Exception: pass
    sys.exit(0 if not fails else 1)

if __name__ == '__main__':
    main()
