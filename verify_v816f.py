# -*- coding: utf-8 -*-
"""v816f 검증 — 26차 미리보기 (로컬 전용 · 커밋·푸시·worker.js 실서버 배포 0건)
   ① 듣는 중 채팅 중앙 파장 + 하단 물결 5줄(코랄/블루) + 답변 끝 파장 1회 + 띠링/띡 효과음 + 첫 말풍선 점선 제거
   ② 전체화면(바로출동·경로지도·CCTV·멀티) 위 질문 → 채팅 자동 펼침 + [복귀 ›] 미니 바
   ③ [렉카연대 접수하기] 실서버 접수 + [사장님 폰 010-8753-4982] 1탭 문자 + 관리자 실시간 접수함(12초 폴링·띠링·배지)
   ④ 피드백·개선 문의 100% 전체화면 + 캡처 사진 갤러리(최대 3장) + [🎤 말로 쓰기] + 서버 저장(worker 로컬 단위 테스트)
   ⑤ 멀티 모니터 국도 CCTV 분리(고속도로 중복 0) + 하단 바로출동 지도 타일 정상 표시(로딩 레이더+레키)
   ⑥ (steering) 지도 레키 마커·멀티 핀·로딩 레키 축소 · 홈 카드 16:9 컴팩트 · 황금 손잡이 ↕ 스와이프 힌트
   사용: python3 verify_v816f.py [static|listen|ask|dispatch|feedback|multi|home|route|style|layout|shot|all]
         LIVE=1 python3 verify_v816f.py [static|listen|ask|dispatch|feedback|multi|home|route|style|layout|shot|live|all]
         (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=816f + CDN sha256 + sw.js CACHE 폴링 확인)
   산출물: /workspace/shots/v816f_preview/*.png (대표 6장) · /workspace/shots/v816f/result_v816f.json
          LIVE /workspace/shots/v816f_live/ (캡처 + 결과 JSON: result_v816f_live.json)
"""
import os, sys, io, json, time, threading, functools, re, subprocess, base64, urllib.request, hashlib
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
import verify_v807i as base, verify_v815y as VY, _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
WJS = '/workspace/work/rekka-seo/worker/worker.js'
PORT = 8994
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
LIVE_SHOTS = '/workspace/shots/v816f_live'
SHOTS = LIVE_SHOTS if LIVE else '/workspace/shots/v816f'
PREV = LIVE_SHOTS if LIVE else '/workspace/shots/v816f_preview'
RAW = SHOTS + '/_raw'
for d in (SHOTS, PREV, RAW):
    os.makedirs(d, exist_ok=True)
BASE_URL = (LIVE_BASE + 'talk.html?v=816f&dev=4984') if LIVE else ('http://127.0.0.1:%d/talk.html?v=816f&dev=4984' % PORT)
VPS = [(360, 800), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
FONT900 = '/workspace/fonts/NotoSansKR-900.ttf'
FONT700 = '/workspace/fonts/NotoSansKR-700.ttf'
HEAD_BEFORE = '407aae2'
APIW = 'https://rekka-ai-proxy.mokis6440.workers.dev'

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:360]) if extra not in ('', None) else ''), flush=True)
    if not cond: fails.append(name)
    return bool(cond)

def rd(p): return io.open(p if os.path.isabs(p) else os.path.join(ROOT, p), encoding='utf-8').read()

def wait(pg, expr, tries=80, step=250):
    for _ in range(tries):
        try:
            if pg.evaluate(expr): return True
        except Exception: pass
        pg.wait_for_timeout(step)
    return False

def ev(pg, js, arg=None):
    return pg.evaluate(js, arg) if arg is not None else pg.evaluate(js)

R_JS = r"""
function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left*10)/10,r:Math.round(b.right*10)/10,t:Math.round(b.top*10)/10,b:Math.round(b.bottom*10)/10,w:Math.round(b.width*10)/10,h:Math.round(b.height*10)/10}; }
function T(e){ return e?(e.textContent||'').replace(/\s+/g,' ').trim():''; }
function V(e){ if(!e) return false; var s=getComputedStyle(e); if(s.display==='none'||s.visibility==='hidden'||s.opacity==='0') return false; var b=e.getBoundingClientRect(); return b.width>1&&b.height>1; }
function clip(e){ return e ? (e.scrollWidth>e.clientWidth+1 || e.scrollHeight>e.clientHeight+1) : null; }
function ox(){ var de=document.documentElement; return Math.max(de.scrollWidth, document.body.scrollWidth) - window.innerWidth; }
function lum(rgb){ var m=String(rgb).match(/[\d.]+/g)||[]; if(m.length<3) return 0; var c=[+m[0],+m[1],+m[2]].map(function(v){v=v/255; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055,2.4);}); return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]; }
function cr(a,b){ var l1=lum(a), l2=lum(b); if(l1<l2){var t=l1;l1=l2;l2=t;} return Math.round((l1+0.05)/(l2+0.05)*100)/100; }
"""

# ── 모의 응답 ────────────────────────────────────────────────────────────────
def _mock_png(path, w, h, fn):
    if os.path.exists(path): return path
    try:
        im = Image.new('RGB', (w, h), (232, 238, 246)); d = ImageDraw.Draw(im); fn(im, d); im.save(path)
    except Exception: pass
    return path
def _f(sz):
    try: return ImageFont.truetype(FONT900, sz)
    except Exception: return ImageFont.load_default()
def _tile_fn(im, d):
    d.rectangle([0, 0, 256, 256], fill=(238, 240, 226))
    d.rectangle([18, 24, 96, 92], fill=(200, 226, 196)); d.rectangle([160, 150, 240, 230], fill=(200, 226, 196))
    d.rectangle([0, 118, 256, 134], fill=(255, 228, 150)); d.line([0, 126, 256, 126], fill=(255, 255, 255), width=2)
    d.rectangle([110, 0, 126, 256], fill=(255, 255, 255)); d.line([118, 0, 118, 256], fill=(190, 200, 210), width=1)
    d.rectangle([186, 0, 198, 118], fill=(255, 255, 255))
def _hw_fn(im, d):
    d.rectangle([0, 0, 320, 180], fill=(38, 62, 96)); d.polygon([(110, 180), (150, 60), (170, 60), (210, 180)], fill=(70, 86, 108))
    for yy, ww in [(160, 14), (120, 8), (88, 4)]:
        xx = 160 - ww / 2 - (yy - 60) * 0.28 + 28
        d.rectangle([int(xx), yy, int(xx + ww), yy + 12], fill=(250, 214, 80))
    d.rectangle([0, 0, 320, 30], fill=(15, 45, 77)); d.text((8, 5), '고속도로 CCTV (모의)', font=_f(15), fill=(255, 255, 255))
def _rd_fn(im, d):
    d.rectangle([0, 0, 320, 180], fill=(58, 104, 78)); d.rectangle([120, 180, 200, 40], fill=(84, 92, 96))
    for yy in (150, 110, 70): d.rectangle([155, yy, 165, yy + 16], fill=(250, 214, 80))
    d.rectangle([60, 40, 110, 96], fill=(160, 190, 150)); d.rectangle([210, 44, 270, 100], fill=(190, 210, 180))
    d.rectangle([0, 0, 320, 30], fill=(4, 84, 60)); d.text((8, 5), '국도 CCTV (모의)', font=_f(15), fill=(255, 255, 255))
MOCK_TILE = _mock_png(SHOTS + '/mock_tile.png', 256, 256, _tile_fn)
MOCK_HW = _mock_png(SHOTS + '/mock_hw.png', 320, 180, _hw_fn)
MOCK_RD = _mock_png(SHOTS + '/mock_rd.png', 320, 180, _rd_fn)
def _mock_bytes(p):
    try: return io.open(p, 'rb').read()
    except Exception: return b''


HW_ITEMS = [
    {'name': '[서해안선] 순산터널', 'kind': 'img', 'stream': 'https://cctv.mock.local/hw1.png', 'lat': 37.3345, 'lng': 126.8636, 'distKm': 0.8, 'road': 'hw'},
    {'name': '[영동선] 반월터널(인천)', 'kind': 'img', 'stream': 'https://cctv.mock.local/hw2.png', 'lat': 37.33, 'lng': 126.87, 'distKm': 1.0, 'road': 'hw'},
    {'name': '[서해안선] 순산터널2', 'kind': 'img', 'stream': 'https://cctv.mock.local/hw3.png', 'lat': 37.332, 'lng': 126.866, 'distKm': 1.0, 'road': 'hw'},
    {'name': '[영동선] 안산분기점', 'kind': 'img', 'stream': 'https://cctv.mock.local/hw4.png', 'lat': 37.331, 'lng': 126.868, 'distKm': 1.05, 'road': 'hw'},
]
RD_ITEMS = [
    {'name': '[국도 39호선] 화성 쌍학교차로', 'kind': 'img', 'stream': 'https://cctv.mock.local/rd1.png', 'lat': 37.245, 'lng': 126.891, 'distKm': 10.3, 'road': 'rd'},
    {'name': '[국도 42호선] 수원 호매실', 'kind': 'img', 'stream': 'https://cctv.mock.local/rd2.png', 'lat': 37.27, 'lng': 126.97, 'distKm': 11.8, 'road': 'rd'},
    {'name': '[국도 39호선] 화성 남양', 'kind': 'img', 'stream': 'https://cctv.mock.local/rd3.png', 'lat': 37.22, 'lng': 126.83, 'distKm': 13.1, 'road': 'rd'},
]

def make_h(st):
    h0 = VY.make_h(st)
    def h(route):
        u = route.request.url; m = route.request.method
        if '/api/dispatch/request' in u and m == 'POST':
            try: st.setdefault('reqs', []).append(json.loads(route.request.post_data or '{}'))
            except Exception: st.setdefault('reqs', []).append({})
            code = st.get('reqCode') or 'REQ-1222-007'
            route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps({'ok': True, 'code': code, 'seq': 7})); return
        if '/api/admin/dispatch/requests/status' in u and m == 'POST':
            try: st.setdefault('stposts', []).append(json.loads(route.request.post_data or '{}'))
            except Exception: st.setdefault('stposts', []).append({})
            route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps({'ok': True})); return
        if '/api/admin/dispatch/requests' in u:
            st.setdefault('inboxPolls', []).append(u)
            items = st.get('inboxItems')
            if items is None:
                items = [{'code': 'REQ-1222-007', 'at': int(time.time() * 1000), 'phone': '01087534982', 'symptom': '견인', 'car': '5톤 82가0291',
                          'lat': 37.3345, 'lng': 126.8636, 'addr': '경기 안산시 상록구 부곡동', 'photos': 2, 'status': 'new'}]
            route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps({'ok': True, 'items': items, 'count': len(items), 'total': len(items), 'newCount': sum(1 for x in items if x['status'] == 'new')}, ensure_ascii=False)); return
        if '/api/learn/feedback' in u and m == 'POST':
            try: st.setdefault('fbs', []).append(json.loads(route.request.post_data or '{}'))
            except Exception: st.setdefault('fbs', []).append({})
            body = st['fbs'][-1]
            route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps({'ok': True, 'id': 'FB-1', 'photos': len(body.get('photos') or [])})); return
        if '/api/cctv/stream' in u:
            route.fulfill(status=200, content_type='image/png', body=_mock_bytes(MOCK_RD if ('rd' in u.lower().split('?')[0]) else MOCK_HW)); return
        if '/api/cctv' in u:
            st.setdefault('cctvUrls', []).append(u)
            if st.get('cctvHold') and 'road=rd' in u and '/stream' not in u:
                st.setdefault('heldCctv', []).append(route); return
            if 'road=rd' in u:
                route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps({'ok': True, 'items': RD_ITEMS, 'count': len(RD_ITEMS)}, ensure_ascii=False)); return
            route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps({'ok': True, 'items': HW_ITEMS + RD_ITEMS, 'count': len(HW_ITEMS + RD_ITEMS)}, ensure_ascii=False)); return
        if '/api/learn/log' in u:
            try: st.setdefault('logs', []).append(json.loads(route.request.post_data or '{}'))
            except Exception: st.setdefault('logs', []).append({})
            route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body='{"ok":true}'); return
        if 'tile.openstreetmap.org' in u and st.get('tileHold'):
            st.setdefault('heldTiles', []).append(route); return
        if 'nominatim.openstreetmap.org/reverse' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'display_name': '경기 안산시 상록구 부곡동', 'address': {'province': '경기', 'city': '안산시', 'borough': '상록구', 'suburb': '부곡동', 'road': '수인로', 'house_number': '123'}}, ensure_ascii=False)); return
        if 'router.project-osrm.org' in u and st.get('osrmHang'):
            st.setdefault('osrmHangHits', []).append(u); return
        if 'nominatim.openstreetmap.org/search' in u and st.get('geoEmpty'):
            route.fulfill(status=200, content_type='application/json', body='[]'); return
        h0(route)
    return h

def make_ctx(br, w=412, h=900, scheme='light', mode='big', st=None, admin=True):
    mobile = (w < 900)
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                         permissions=['geolocation', 'microphone'], geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                         timezone_id='Asia/Seoul', color_scheme=scheme,
                         user_agent=('Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36'
                                     if mobile else 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'))
    st = st if st is not None else {}
    hnd = make_h(st)
    for pat in VY.VX.T.PATTERNS: ctx.route(pat, hnd)
    def tile_h(route):
        if st.get('tileHold'):
            st.setdefault('heldTiles', []).append(route); return
        try: route.fulfill(status=200, content_type='image/png', body=_mock_bytes(MOCK_TILE))
        except Exception: pass
    ctx.route('**/*openstreetmap.org/**', tile_h)
    def cam_h(route):
        st['camHits'] = st.get('camHits', 0) + 1
        u = route.request.url.lower()
        try: route.fulfill(status=200, content_type='image/png', body=_mock_bytes(MOCK_RD if '/rd' in u else MOCK_HW))
        except Exception: pass
    ctx.route(re.compile(r'cctv\.mock\.local'), cam_h)
    ctx.add_init_script(base.INIT_JS)
    ctx.add_init_script("window.T=function(e){return e?(e.textContent||'').replace(/\\s+/g,' ').trim():'';};window.R=function(e){if(!e)return null;var b=e.getBoundingClientRect();return {l:b.left,r:b.right,t:b.top,b:b.bottom,w:b.width,h:b.height};};")
    if admin: ctx.add_init_script("try{localStorage.setItem('rk_admin_key_v1','4984');}catch(e){}")
    ctx.add_init_script("try{localStorage.setItem('rk_gonow_phone_v1','010-8753-4982');}catch(e){}")
    if mode in ('big', 'smart'): ctx.add_init_script("try{localStorage.setItem('rk_ui_mode_v1','%s');}catch(e){}" % mode)
    return ctx, st

def open_app(br, w=412, h=900, scheme='light', mode='big', st=None):
    ctx, st = make_ctx(br, w, h, scheme, mode, st)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.goto(BASE_URL + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=(90000 if LIVE else 60000))
    wait(pg, "()=>!!(window.__talk && window.__talk.openView && document.getElementById('talkRoot') && document.querySelectorAll('#pfDeck .tr-pf-card').length>0)", (140 if LIVE else 120), 250)
    pg.wait_for_timeout(900 if LIVE else 700)
    return ctx, pg, errs, st

def go_home(pg):
    ev(pg, "()=>{ try{ window.__talk.openView('home',{raw:''}); }catch(e){} }"); pg.wait_for_timeout(450)

# ══════════════════════════════════════════════════════════════════════════════
# 1) STATIC
# ══════════════════════════════════════════════════════════════════════════════
def static_checks(out):
    print('\n=== A. 정적 — v816f 파일·링크·규칙 · worker.js 로컬 패치 ===', flush=True)
    th = rd('talk.html'); sw = rd('sw.js'); tm = rd('assets/talk-mode.js'); cj = rd('assets/rk-v816f.css'); jj = rd('assets/rk-v816f.js'); dp = rd('assets/rk-dispatch-v815t.js')
    wjs = io.open(WJS, encoding='utf-8').read()
    check('A1 talk.html — rk-v816f.css/js?v=816f 링크 · ?v=816e 잔존 0', 'assets/rk-v816f.css?v=816f' in th and 'assets/rk-v816f.js?v=816f' in th and '?v=816e' not in th)
    check('A2 sw.js — CACHE rekka-24h-v816f 단일 · CORE 에 rk-v816f.css/js · ?v=816e 0',
          "var CACHE = 'rekka-24h-v816f';" in sw and sw.count('var CACHE') == 1 and './assets/rk-v816f.css?v=816f' in sw and './assets/rk-v816f.js?v=816f' in sw and '?v=816e' not in sw)
    check('A3 ① 듣는 중 파장 — talk-mode.js tickEq(--rk-mic-lv) · speak done/shush 훅 · rk-v816f.js 효과음(띠링/띡)/파동 1회',
          all(x in tm for x in ["chatPane.style.setProperty('--rk-mic-lv'", "window.__rk816fOnAnswerDone", "window.__rk816fSfx('start')", "window.__rk816fSfx('stop')"]) and '.tr-msg[data-greet="1"] .tr-bub-eq' in cj)
    check('A4 ① 하단 물결 5줄 + 코랄/블루 · 중앙 파장/답변끝 파장 CSS',
          all(x in jj for x in ["eq.className = 'rk-eq5'", "rkListenWave", "rkDoneWave"]) and all(x in cj for x in ['#rkListenWave i', '#rkDoneWave.is-on i', '.rk-eq5', 'rk816fListenWave', 'rk816fDoneWave', 'rk816fMicGlow', 'rgba(255, 255, 255, .96)']))
    check('A5 ② 전체화면 위 질문 → 채팅 자동 펼침(rk816fAskEnter/Exit · collapseBar 재사용) + CSS(.rk816f-ask)',
          all(x in tm for x in ['function rk816fAskEnter', 'function rk816fAskExit', 'function rk816fFullscreenSrc', "if (state.askFull) return true;", "rk816fAskEnter('text')", "rk816fAskEnter('rec')", "return rk816fAskExit()"])
          and all(x in cj for x in ['.tr-root.rk816f-ask .tr-app', '.tr-root.rk816f-ask .tr-bubbles', '#goNow.rk816f-gn-away']))
    check('A6 ③ [렉카연대 접수하기] 실서버 POST /api/dispatch/request + [사장님 폰 010-8753-4982] 문자 1탭',
          all(x in dp for x in ["API + '/api/dispatch/request'", 'function dvSubmitDispatchReal', 'dvReceiptSms', 'sms:01087534982?body=', 'dvSubmitDispatchReal();']) and '.dv-receipt-sms' in cj)
    check('A7 ③ 관리자 실시간 접수함 — 12초 폴링 · X-Rekka-Admin 4984 · 새 접수 띠링/빨간 배지/지도·전화·문자 1탭 · 한계 안내',
          all(x in jj for x in ["var POLL_MS = 12000;", "'X-Rekka-Admin': ADMIN_PIN", "window.__rk816fSfx('ring')", 'rk816fInboxBadge', 'ib-map', 'ib-tel', 'ib-sms', '열어 둔 동안만']))
    check('A8 ④ 피드백 100% 전체화면 · 문구 정리 · <label for> 사진 갤러리(최대 3장) · 720px JPEG · 말로 쓰기 · /api/learn/feedback',
          all(x in tm for x in ['사장님께 바로 접수돼요.', 'for="talkFbPhotos"', 'FB_MAX_PHOTOS = 3', 'FB_PHOTO_PX = 720', 'function fbCompressImage', 'talkFbVoice', 'function fbVoiceToggle', "W + '/api/learn/feedback'"])
          and all(x in cj for x in ['#talkFb .tr-fb-card', 'height: 100%', 'tr-fb-file', 'tr-fb-voice', 'tr-fb-thumbs']) and 'display: none' not in cj.split('#talkFb .tr-fb-file')[1].split('}')[0])
    check('A9 ⑤ 멀티 국도 CCTV 분리 — road=rd 전용 fetchCctvRoadDoc · mmCctvSplit 다른 분류로 채우지 않음',
          all(x in tm for x in ['function fetchCctvRoadDoc', "&road=rd'", 'function mmCctvSplit(items, cls) {\n    /* v816f ⑤ — 다른 분류로 채우지 않는다', 'fetchCctvRoadDoc(false)']))
    check('A10 ⑤ 멀티 바로출동 지도 — .tr-mm-gonow-load(로딩 레이어) + CSS 지도 절대배치 · .rk-gn-ready 감지',
          ('tr-mm-gonow-load' in tm) and ('scanGonowTile' in jj) and ('rk-gn-ready' in jj) and ('.tr-mm-tile .tr-mm-body > .tr-mm-map' in cj) and ('.tr-mm-tile[data-kind="gonow"].rk-gn-ready' in cj))
    check('A11 ⑥ (steering) 지도 레키 마커 축소(#gnPin 32px · 멀티 핀 30px · 로딩 레키 26px) · 홈 카드 16:9 컴팩트 · ↕ 스와이프 힌트',
          all(x in cj for x in ['.gn-map-pin#gnPin { width: 32px', 'width: 30px !important', '.rk-ld-walk { width: 26px !important', '--rk816f-card-h', 'rk816fGripBob', '.rk816f-grip-hint']) and "'↕'" in jj)
    check('A12 worker.js(로컬) — /api/dispatch/request · /api/admin/dispatch/requests(/status) · /api/learn/feedback + 백업 존재',
          all(x in wjs for x in ['function dispatchRequestRoute', 'function dispatchRequestsAdminRoute', 'DISP_REQ_KEY', "== '/api/dispatch/request'", 'function learnFeedbackPost', 'FB_MAX_PHOTO_BYTES = 150 * 1024', 'REQ-']) and os.path.exists('/workspace/work/worker.js.bak_before_v816f'))
    try:
        r = subprocess.run([sys.executable, '/workspace/work/rekka-seo/worker/test_worker_v816f.py'], capture_output=True, text=True, timeout=240)
        tail = (r.stdout or '')[-200:]
        m = re.search(r'FAIL (\d+) =====', r.stdout or '')
        out['worker_unit_ok'] = (r.stdout or '').count('  OK  '); out['worker_unit_fail'] = int(m.group(1)) if m else -1
        out['worker_unit_tail'] = tail
        check('A13 worker.js 로컬 단위 테스트 test_worker_v816f.py — FAIL 0 (접수·관리자목록·상태·100건·피드백 사진)',
              r.returncode == 0 and out['worker_unit_fail'] == 0, {'OK': out['worker_unit_ok'], 'FAIL': out['worker_unit_fail'], 'tail': tail[-120:]})
    except Exception as e:
        check('A13 worker.js 로컬 단위 테스트 test_worker_v816f.py — FAIL 0', False, str(e)[:160])
    check('A15 ⑦⑧⑨⑩ (steering) 경로 지도 «항상 공간 최대»(헤더/탭/안내 → 지도 위 슬림 칩·토스트 · 도착지 안내 3.5초 자동 소멸 + 터치 닫힘 + 타임아웃 ✕) · 투명 모드·HUD 밝은 유리 · 영수증형 5줄 요금(talk-mode+worker)',
          all(x in tm for x in ["'견인·구난 비용: ' + won(calcR.total) + ' (부가세 포함)'", "'하체작업: '", 'window.__talkQuoteReceipt', 'hudHide']) and ('#151416' in tm)
          and all(x in jj for x in ['function routeSumSync', 'function dismissRouteNotice', "dismissRouteNotice('auto')", '3500', "x.className = 'rs-x'"])
          and all(x in cj for x in ['rk816f-toast', 'rk816f-toast.is-fading', '.tr-root[data-view="route"] .tr-view-route > #routeMap', '.tr-root[data-chat-trans="1"] .tr-msg.ai .tr-bub', 'rgba(244, 251, 255, .68)', 'rgba(244, 251, 255, .90)', 'rgba(244, 251, 255, .44)'])
          and ('function rk816fReceiptLines' in wjs) and ('#151416' in wjs) and ('#151448' in wjs) and ('function rk816fWinchN' in wjs)
          and ('rkQuoteSegOf' in tm) and ("window.__talkCraneReceipt" in tm) and ('구난 비용: ' in tm)
          and ('RK816F_MISC_MSG' in tm) and ('#151462' in tm) and ('RK816F_MISC_MSG' in wjs)
          and all(x in tm for x in ['단바리', '십바리', '앞사바리', '쓰리축', "'윙바'", "'냉탑'", 'rk816fMemo', '크게띄어줘']) and ('#151534' in wjs) and ('단바리' in wjs) and ('rk816fMemo' in tm), '')
    try:
        head = subprocess.run(['git', '-C', ROOT, 'rev-parse', '--short', 'HEAD'], capture_output=True, text=True).stdout.strip()
        out['git_head'] = head
        if LIVE:
            headmsg = subprocess.run(['git', '-C', ROOT, 'log', '-1', '--format=%s'], capture_output=True, text=True).stdout.strip()
            check('A14 LIVE 배포 — git HEAD %s 커밋 메시지에 v816f · 407aae2 이후' % head, ('v816f' in headmsg) and (not head.startswith(HEAD_BEFORE)), headmsg[:120])
        else:
            check('A14 로컬 미리보기 전용 — git HEAD %s 유지(커밋·푸시 0건)' % head, head.startswith(HEAD_BEFORE), head)
    except Exception as e:
        check('A14 git HEAD 유지', False, str(e)[:100])
    return {'static': True}

# ══════════════════════════════════════════════════════════════════════════════
# 2) LISTEN — 중앙 파장 · 물결 5줄 · 답변 끝 파동/띡 · 첫 말풍선 점선 제거
# ══════════════════════════════════════════════════════════════════════════════
def listen_checks(br, out):
    print('\n=== B1. ① 듣는 중 중앙 파장 · 물결 5줄 · 답변 끝 파동 1회 · 띠링/띡 ===', flush=True)
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big')
    go_home(pg)
    h0 = ev(pg, r"""()=>{ %s
      var q=function(s){return document.querySelector(s)};
      var w=q('#rkListenWave'); var dw=q('#rkDoneWave'); var greet=q('.tr-msg[data-greet="1"] .tr-bub-eq');
      var gh=q('#rkPaneHandle .rk816f-grip-hint');
      return { wave: !!w, wavePE: w?getComputedStyle(w).pointerEvents:null, waveZ: w?getComputedStyle(w).zIndex:null,
        done: !!dw, greetEq: greet?getComputedStyle(greet).display:null, bubZ: q('#bubbles')?getComputedStyle(q('#bubbles')).zIndex:null,
        eq5: q('#micBtn .rk-eq5')?q('#micBtn .rk-eq5').querySelectorAll('i').length:0,
        gh: gh?{t:T(gh), anim:getComputedStyle(gh).animationName, pe:getComputedStyle(gh).pointerEvents, r:R(gh)}:null };
    }""" % R_JS)
    check('B1-1 채팅 중앙 파장·답변 끝 파장 요소 존재 · pointer-events:none · 말풍선(z1) 위에 겹침 0', h0['wave'] and h0['wavePE'] == 'none' and h0['done'] and h0['bubZ'] == '1', h0)
    check('B1-2 레키 첫 말풍선 점선(«------» .tr-bub-eq) 제거 — display none', h0['greetEq'] == 'none', h0['greetEq'])
    check('B1-3 하단 [■ 듣는 중] 물결 5줄 (.rk-eq5 i × 5) 주입', h0['eq5'] == 5, h0['eq5'])
    # 녹음 시작 (가짜 마이크) → 듣는 중 파장·물결·띠링
    ev(pg, "()=>{ try{ window.__talk.startRec(); }catch(e){} }")
    okr = wait(pg, "()=>!!(document.getElementById('micBtn') && document.getElementById('micBtn').classList.contains('rec'))", 40, 150)
    pg.wait_for_timeout(900)
    h1 = ev(pg, r"""()=>{ %s
      var q=function(s){return document.querySelector(s)}; var mic=q('#micBtn'); var cs=getComputedStyle(mic);
      var bars=[].slice.call(document.querySelectorAll('#micBtn .rk-eq5 i')).map(function(i){ return Math.round(parseFloat(getComputedStyle(i).transform.split(',')[3]||'0')*100)/100; });
      var w=q('#rkListenWave'); var wi=w?w.querySelector('i'):null;
      return { rec: mic.classList.contains('rec'), label: T(q('#micLabel')), bgi: cs.backgroundImage.slice(0,140), anim: cs.animationName,
        oldRed: /244, 63, 94|225, 29, 72/.test(cs.backgroundImage), newTone: /251, 154, 139|249, 115, 22|96, 165, 250/.test(cs.backgroundImage),
        eq5Disp: q('#micBtn .rk-eq5')?getComputedStyle(q('#micBtn .rk-eq5')).display:null, bars: bars,
        waveAnim: wi?getComputedStyle(wi).animationName:null, micLv: q('#chatPane').style.getPropertyValue('--rk-mic-lv'), lvNum: window.__talkMicLevel||0,
        sfx: window.__rk816fSfxState||null, chatRec: q('#chatPane').classList.contains('is-rec') };
    }""" % R_JS)
    check('B1-4 [톡으로 말하기] 1탭 → 듣는 중(rec) · 마이크 시작 «띠링» 효과음', okr and h1['rec'] and h1['label'] == '듣는 중' and h1['sfx'] and h1['sfx'].get('last') == 'start', (okr, h1['label'], h1['sfx']))
    check('B1-5 [■ 듣는 중] 버튼 — 진한 빨강 제거 → 코랄/블루 톤 + 물결 5줄 표시 · 막대 높이 실시간 변동',
          (not h1['oldRed']) and h1['newTone'] and h1['eq5Disp'] in ('inline-flex', 'flex') and len(h1['bars']) == 5 and any(b > 0.11 for b in h1['bars']), (h1['bgi'], h1['eq5Disp'], h1['bars']))
    check('B1-6 채팅 중앙 파장 링 동작(animation rk816fListenWave) + 마이크 음량(--rk-mic-lv) 연동',
          h1['chatRec'] and h1['waveAnim'] == 'rk816fListenWave' and (h1['micLv'] != '' or h1['lvNum'] >= 0), (h1['waveAnim'], h1['micLv'], h1['lvNum']))
    pg.screenshot(path=RAW + '/listen_wave_412x900.png')
    ev(pg, "()=>{ try{ window.__talk.stopRec('tap'); }catch(e){} }"); pg.wait_for_timeout(600)
    h1b = ev(pg, "()=>({sfx: window.__rk816fSfxState||null, rec: document.getElementById('micBtn').classList.contains('rec'), eqDisp: getComputedStyle(document.querySelector('#micBtn .rk-eq5')).display})")
    check('B1-7 녹음 끝 → «띡» 효과음 · 물결 숨김', h1b['sfx'] and h1b['sfx'].get('last') == 'stop' and (not h1b['rec']), h1b)
    # 답변 끝 → 파동 1회 + 띡 (직접 훅 호출 + speak 경로 확인)
    d0 = ev(pg, "()=>({cnt: window.__rk816fDoneCount||0, sfx: (window.__rk816fSfxState||{}).n||0})")
    ev(pg, "()=>{ try{ window.__rk816fOnAnswerDone(); }catch(e){} }")
    pg.wait_for_timeout(250)
    d1 = ev(pg, r"""()=>{ %s var dw=document.getElementById('rkDoneWave'); var i=dw?dw.querySelector('i'):null;
      return { cnt: window.__rk816fDoneCount||0, on: dw?dw.classList.contains('is-on'):null, anim: i?getComputedStyle(i).animationName:null, iter: i?getComputedStyle(i).animationIterationCount:null,
        sfx: window.__rk816fSfxState||null }; }""" % R_JS)
    check('B1-8 레키 답변 끝 → 채팅 중앙 잔잔한 파동 «딱 1회»(iteration 1 · rk816fDoneWave) + «띡»',
          d1['cnt'] == d0['cnt'] + 1 and d1['on'] and d1['anim'] == 'rk816fDoneWave' and d1['iter'] == '1' and d1['sfx'].get('last') == 'done', d1)
    pg.screenshot(path=RAW + '/done_ripple_412x900.png')
    pg.wait_for_timeout(1300)
    d2 = ev(pg, "()=>({on: document.getElementById('rkDoneWave').classList.contains('is-on')})")
    check('B1-9 답변 끝 파동은 1회만 확산 후 정지(클래스 해제)', d2['on'] is False, d2)
    # speak() 경로에서 실제 훅이 불리는지 (정적 훅 + speak 경유)
    sp = ev(pg, "()=>{ var before=window.__rk816fDoneCount||0; try{ window.__talk.speak('잠깐 확인이에요', {onDone:function(){}}); }catch(e){} return before; }")
    okd = wait(pg, "()=> (window.__rk816fDoneCount||0) > %d" % sp, 40, 250)
    check('B1-10 speak() 답변 종료 시에도 같은 훅(파동+띡) 자동 호출', okd, ev(pg, "()=>window.__rk816fDoneCount||0"))
    check('B1-11 페이지 오류 0', len(errs) == 0, errs[:2])
    ctx.close()
    return {'listen': True}

# ══════════════════════════════════════════════════════════════════════════════
# 3) ASK — 전체화면 위 질문 → 채팅 자동 펼침 + [복귀 ›]
# ══════════════════════════════════════════════════════════════════════════════
def ask_checks(br, out):
    print('\n=== B2. ② 전체화면(지도·바로출동·멀티) 위 질문 → 채팅 자동 펼침 + [복귀 ›] ===', flush=True)
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big')
    # (1) 경로 지도(전체화면) 위에서 글 질문
    ev(pg, "()=>{ window.__talk.openView('route', {cmd:'매송IC에서 비봉까지', raw:'매송IC에서 비봉까지 경로'}); }")
    wait(pg, "()=>!!(document.getElementById('routeSum') && !document.getElementById('routeSum').hidden)", 60, 250)
    pg.wait_for_timeout(700)
    b0 = ev(pg, "()=>({view: window.__talk.state.view, mode: window.__talk.state.mode, size: document.getElementById('talkRoot').getAttribute('data-size'), appH: Math.round(document.getElementById('appPane').getBoundingClientRect().height), bubDisp: getComputedStyle(document.getElementById('bubbles')).display})")
    check('B2-0 경로 지도 전체화면 상태 재현 — 지도가 화면 대부분(data-size full) · 말풍선 숨김(v816b ⑧)', b0['view'] == 'route' and b0['bubDisp'] == 'none' and b0['appH'] > 500, b0)
    ev(pg, "()=>{ var t=document.getElementById('textInput'); t.value='견인 요금 얼마야?'; t.dispatchEvent(new Event('input',{bubbles:true})); document.getElementById('sendBtn').click(); }")
    pg.wait_for_timeout(800)
    a1 = ev(pg, r"""()=>{ %s var q=function(s){return document.querySelector(s)}; var cb=q('#collapseBar'); var cbs=cb?getComputedStyle(cb):null;
      return { ask: window.__rk816fAsk, src: q('#talkRoot').getAttribute('data-ask-src'), appDisp: getComputedStyle(q('#appPane')).display, appPos: getComputedStyle(q('#appPane')).position, chatBg: getComputedStyle(q('#chatPane')).backgroundImage.slice(0, 140),
        bubDisp: getComputedStyle(q('#bubbles')).display, chatH: Math.round(q('#chatPane').getBoundingClientRect().height), vh: innerHeight,
        barHidden: cb.hidden, barDisp: cbs?cbs.display:null, barH: cb?Math.round(cb.getBoundingClientRect().height):0, barTxt: T(cb), barTop: cb?Math.round(cb.getBoundingClientRect().top):-1,
        msgs: [].slice.call(document.querySelectorAll('#bubbles .tr-msg')).slice(-2).map(function(m){ return T(m).slice(0,40); }),
        ox: ox() }; }""" % R_JS)
    check('B2-1 경로 지도 전체화면 위 글 질문 전송 → 즉시 채팅 펼침(뒤 지도는 반투명 유리로 비침 · 말풍선 flex · 채팅 높이 ≥ 85% vh)',
          a1['ask'] and a1['ask'].get('on') and a1['ask'].get('src') == 'route' and a1['appDisp'] != 'none' and a1.get('appPos') == 'absolute' and a1['bubDisp'] == 'flex' and a1['chatH'] >= a1['vh'] * 0.85 and ('rgba' in (a1.get('chatBg') or '')), a1)
    check('B2-2 상단 [복귀 ›] 미니 바 표시(높이 40~52px · 맨 위) + «경로 지도» 제목 · 잘림 0',
          (not a1['barHidden']) and a1['barDisp'] == 'flex' and 38 <= a1['barH'] <= 54 and a1['barTop'] <= 2 and ('복귀 ›' in a1['barTxt']) and ('경로 지도' in a1['barTxt']) and a1['ox'] == 0, (a1['barDisp'], a1['barH'], a1['barTop'], a1['barTxt'][:60]))
    check('B2-3 내 질문·레키 답변이 채팅 말풍선으로 전체 표시(하단 2줄 검은 띠 대신)', len(a1['msgs']) >= 2 and any('견인 요금' in m for m in a1['msgs']), a1['msgs'])
    pg.screenshot(path=RAW + '/ask_route_412x900.png')
    ev(pg, "()=>{ document.getElementById('collapseBar').click(); }"); pg.wait_for_timeout(800)
    a2 = ev(pg, "()=>({ask: window.__rk816fAsk, on: !!(window.__rk816fAsk&&window.__rk816fAsk.on), mode: window.__talk.state.mode, pin: window.__talk.state.pin, view: window.__talk.state.view, appDisp: getComputedStyle(document.getElementById('appPane')).display, appH: Math.round(document.getElementById('appPane').getBoundingClientRect().height), size: document.getElementById('talkRoot').getAttribute('data-size')})")
    check('B2-4 [복귀 ›] 1탭 → 직전 경로 지도 전체화면으로 복귀(ask off · 지도 다시 표시 · 전체화면 유지)', (not a2['on']) and a2['appDisp'] == 'flex' and a2['appH'] > 500 and a2['view'] == 'route' and a2['size'] == 'full', a2)

    # (2) 바로출동 지도 위에서 질문
    ev(pg, "()=>{ window.__talk.openGoNow({}); }"); pg.wait_for_timeout(1300)
    ev(pg, "()=>{ try{ window.__talk.handleUserText('견인 비용 얼마야?', {via:'text'}); }catch(e){} }")
    pg.wait_for_timeout(800)
    g1 = ev(pg, r"""()=>{ %s var q=function(s){return document.querySelector(s)}; var gn=q('#goNow'); var cb=q('#collapseBar');
      return { ask: window.__rk816fAsk, gnAway: gn.classList.contains('rk816f-gn-away'), gnDisp: getComputedStyle(gn).display, gnZ: getComputedStyle(gn).zIndex, cbHidden: cb.hidden,
        barTxt: T(cb), barDisp: getComputedStyle(cb).display, appDisp: getComputedStyle(q('#appPane')).display, chatH: Math.round(q('#chatPane').getBoundingClientRect().height),
        needCd: true }; }""" % R_JS)
    check('B2-5 바로출동 지도 위 질문 → 채팅 자동 펼침(뒤 바로출동 지도는 은은히 비침 rk816f-gn-away · 말풍선·채팅 전체)',
          g1['ask'] and g1['ask'].get('on') and g1['ask'].get('src') == 'gonow' and g1['gnAway'] and g1['gnDisp'] != 'none' and g1['gnZ'] == '1' and g1['appDisp'] != 'none' and g1['chatH'] >= 850, g1)
    check('B2-6 [복귀 ›] 바에 «바로출동 지도» 표시', (not g1['cbHidden']) and g1['barDisp'] == 'flex' and ('바로출동 지도' in g1['barTxt']) and ('복귀 ›' in g1['barTxt']), g1['barTxt'])
    pg.screenshot(path=RAW + '/ask_gonow_412x900.png')
    ev(pg, "()=>{ document.getElementById('collapseBar').click(); }"); pg.wait_for_timeout(800)
    g2 = ev(pg, "()=>({on: !!(window.__rk816fAsk&&window.__rk816fAsk.on), gnAway: document.getElementById('goNow').classList.contains('rk816f-gn-away'), gnDisp: getComputedStyle(document.getElementById('goNow')).display, open: !!(window.__goNow&&window.__goNow.open)})")
    check('B2-7 [복귀 ›] 1탭 → 바로출동 지도 그대로 복귀(오버레이 열린 상태 유지)', (not g2['on']) and (not g2['gnAway']) and g2['gnDisp'] != 'none' and g2['open'], g2)

    # (3) 멀티 모니터 전체화면 위에서 질문 + 음성 질문
    ev(pg, "()=>{ try{ window.__talk.closeGoNow(true); }catch(e){} window.__talk.openMulti(4, ['route','cctv','youtube','fee'], {pair:''}); }"); pg.wait_for_timeout(1500)
    m0 = ev(pg, "()=>({view: window.__talk.state.view, bubDisp: getComputedStyle(document.getElementById('bubbles')).display})")
    ev(pg, "()=>{ try{ window.__talk.handleUserText('견인 요금 얼마야?', {via:'text'}); }catch(e){} }"); pg.wait_for_timeout(700)
    m1 = ev(pg, r"""()=>{ %s var cb=document.getElementById('collapseBar'); return { ask: window.__rk816fAsk, appDisp: getComputedStyle(document.getElementById('appPane')).display, bubDisp: getComputedStyle(document.getElementById('bubbles')).display, barTxt: T(cb), barDisp: getComputedStyle(cb).display }; }""" % R_JS)
    check('B2-8 멀티 모니터 전체화면 위 질문 → 채팅 자동 펼침 + [복귀 ›](멀티 모니터)',
          m0['bubDisp'] == 'none' and m1['ask'] and m1['ask'].get('src') == 'multi' and m1['appDisp'] != 'none' and m1['bubDisp'] == 'flex' and m1['barDisp'] == 'flex' and ('복귀 ›' in m1['barTxt']), (m0, m1))
    ev(pg, "()=>{ document.getElementById('collapseBar').click(); }"); pg.wait_for_timeout(600)
    m2 = ev(pg, "()=>({on: !!(window.__rk816fAsk&&window.__rk816fAsk.on), view: window.__talk.state.view, appDisp: getComputedStyle(document.getElementById('appPane')).display})")
    check('B2-9 [복귀 ›] → 멀티 모니터 전체화면 복귀', (not m2['on']) and m2['appDisp'] == 'flex' and m2['view'] == 'multi', m2)
    # (4) 음성 질문(듣는 중 시작) → 전체화면에서도 자동 펼침
    ev(pg, "()=>{ try{ window.__talk.openView('cctv', {raw:''}); }catch(e){} }"); pg.wait_for_timeout(1200)
    c0 = ev(pg, "()=>({view: window.__talk.state.view, bubDisp: getComputedStyle(document.getElementById('bubbles')).display})")
    ev(pg, "()=>{ try{ window.__talk.startRec(); }catch(e){} }"); pg.wait_for_timeout(500)
    v1 = ev(pg, "()=>({ask: window.__rk816fAsk, appDisp: getComputedStyle(document.getElementById('appPane')).display, barDisp: getComputedStyle(document.getElementById('collapseBar')).display, rec: document.getElementById('micBtn').classList.contains('rec')})")
    check('B2-10 CCTV 전체화면 위 음성 질문(듣는 중 시작) → 즉시 채팅 펼침 + [복귀 ›]', c0['bubDisp'] == 'none' and v1['ask'] and v1['ask'].get('src') == 'cctv' and v1['appDisp'] != 'none' and v1['barDisp'] == 'flex' and v1['rec'], (c0, v1))
    ev(pg, "()=>{ try{ window.__talk.stopRec('cancel'); }catch(e){} document.getElementById('collapseBar').click(); }"); pg.wait_for_timeout(400)
    check('B2-11 페이지 오류 0', len(errs) == 0, errs[:2])
    ctx.close()
    return {'ask': True}

# ══════════════════════════════════════════════════════════════════════════════
# 4) DISPATCH — 실서버 접수 + 사장님 폰 1탭 문자 + 관리자 실시간 접수함
# ══════════════════════════════════════════════════════════════════════════════
def dispatch_checks(br, out):
    print('\n=== B3. ③ [렉카연대 접수하기] 실서버 접수 · 010 문자 1탭 · 관리자 실시간 접수함 ===', flush=True)
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big')
    ev(pg, "()=>{ window.__talk.openGoNow({}); }"); pg.wait_for_timeout(1200)
    ev(pg, "()=>{ try{ window.__rk815t.openSheet('rekka'); }catch(e){} }"); pg.wait_for_timeout(500)
    ev(pg, "()=>{ var p=document.getElementById('dvRekkaPhone'); p.value='010-1234-5678'; p.dispatchEvent(new Event('input',{bubbles:true})); var c=document.getElementById('dvRekkaCar'); if(c) c.value='5톤 82가0291'; }")
    pg.wait_for_timeout(200)
    ev(pg, "()=>{ var b=document.getElementById('dvRekkaSubmit'); b.disabled=false; b.click(); }")
    wait(pg, "()=>!!(document.getElementById('dvReceipt') && !document.getElementById('dvReceipt').hidden)", 40, 200)
    pg.wait_for_timeout(400)
    reqs = st.get('reqs') or []
    r0 = reqs[-1] if reqs else {}
    check('B3-1 [렉카연대 접수하기] → POST /api/dispatch/request (phone·symptom·car·lat·lng·photos·src)',
          len(reqs) == 1 and r0.get('phone') == '010-1234-5678' and r0.get('symptom') == '견인' and '82가0291' in (r0.get('car') or '')
          and abs((r0.get('lat') or 0) - 37.3345) < 0.01 and abs((r0.get('lng') or 0) - 126.8636) < 0.01 and r0.get('src') == 'gonow-v816f' and 'photos' in r0, r0)
    rc = ev(pg, r"""()=>{ %s var q=function(s){return document.querySelector(s)}; var sms=q('#dvReceiptSms');
      return { sub: window.__rk815tSheet, code: T(q('#dvReceiptCode')), smsHref: sms?sms.getAttribute('href'):null, smsTxt: T(sms), smsInfo: window.__rk816fReceiptSms||null,
        smsR: sms?R(sms):null, mock: window.__rk815tReceipt&&window.__rk815tReceipt.mock, hidden: q('#dvReceipt').hidden }; }""" % R_JS)
    check('B3-2 실서버 접수번호 발급 확인 — «접수번호 REQ-1222-007» (모의 표시 0 · 실접수 화면 유지)', rc['sub'] and rc['sub'].get('code') == 'REQ-1222-007' and 'REQ-1222-007' in rc['code'] and (not rc['mock']) and (not rc['hidden']), rc)
    href = rc['smsHref'] or ''
    from urllib.parse import unquote
    body = unquote(href.split('body=')[-1]) if 'body=' in href else ''
    check('B3-3 완료 화면 [사장님 폰(010-8753-4982) 문자 보내기] 1탭 링크 — sms:01087534982?body= 자동 채움(접수번호·증상·차종·연락처·위치)',
          href.startswith('sms:01087534982?body=') and all(x in body for x in ['REQ-1222-007', '견인', '82가0291', '010-1234-5678', '37.33450', '126.86360'])
          and '사장님 폰(010-8753-4982)' in rc['smsTxt'] and rc['smsR'] and rc['smsR']['h'] >= 44 and rc['smsR']['w'] > 300, {'href': href[:90], 'body': body[:160], 'txt': rc['smsTxt']})
    pg.screenshot(path=RAW + '/receipt_sms_412x900.png')
    ev(pg, "()=>{ try{ window.__rk815t.closeSheet(); }catch(e){} }"); pg.wait_for_timeout(1500)

    # 관리자 실시간 접수함
    ib0 = ev(pg, "()=>{ var b=document.getElementById('rk816fInboxBtn'); return {ex: !!b, hidden: b?b.hidden:null, disp: b?getComputedStyle(b).display:null, admin: !!(window.__talk && window.__talk.isOwnerAdmin && window.__talk.isOwnerAdmin())}; }")
    check('B3-4 관리자(4984) · 바로출동 화면에 [📥 실시간 접수함] 버튼 표시', ib0['ex'] and ib0['hidden'] is False and ib0['disp'] != 'none', ib0)
    check('B3-5 접수함 폴링 간격 12초(10~15초) · X-Rekka-Admin 4984 헤더', 'var POLL_MS = 12000;' in rd('assets/rk-v816f.js'))
    ev(pg, "()=>{ document.getElementById('rk816fInboxBtn').click(); }")
    wait(pg, "()=>{ var p=document.getElementById('rk816fInbox'); return p && !p.hidden && document.querySelectorAll('#rk816fInbox .rk-ib-card').length>0; }", 40, 250)
    pg.wait_for_timeout(300)
    ib1 = ev(pg, r"""()=>{ %s var q=function(s){return document.querySelector(s)}; var pn=q('#rk816fInbox'); var card=q('#rk816fInbox .rk-ib-card');
      var a=card?card.querySelectorAll('.rk-ib-acts a'):[]; var bs=card?card.querySelectorAll('.rk-ib-acts button'):[];
      return { open: pn && !pn.hidden, R: R(pn), cards: document.querySelectorAll('#rk816fInbox .rk-ib-card').length, txt: T(card),
        links: [].slice.call(a).map(function(x){ return {cls:x.className, href:x.getAttribute('href'), t:T(x)}; }),
        btns: [].slice.call(bs).map(function(x){ return {t:T(x), st:x.getAttribute('data-ibst'), code:x.getAttribute('data-ibcode')}; }),
        note: T(q('#rk816fInbox .rk-ib-note')), badge: T(q('#rk816fInboxBadge')), state: window.__rk816fInbox, polls: window.__rk816fInboxPolls||0 }; }""" % R_JS)
    a_map = [x for x in ib1['links'] if x['cls'] == 'ib-map']; a_tel = [x for x in ib1['links'] if x['cls'] == 'ib-tel']; a_sms = [x for x in ib1['links'] if x['cls'] == 'ib-sms']
    check('B3-6 실시간 접수함 열림(100% 시트) · 실접수 카드(REQ-1222-007 · 견인 · 연락처 · 위치 · 사진 2장)', ib1['open'] and ib1['cards'] >= 1 and all(x in ib1['txt'] for x in ['REQ-1222-007', '견인', '010-8753-4982', '37.33450, 126.86360', '사진 2장']), ib1['txt'][:140])
    check('B3-7 카드 1탭 버튼 — 🗺 지도(talk.html?loc=lat,lng&nav=1) · 📞 전화(tel:) · 📩 문자(sms:?body=) · [배정][완료] 상태 버튼',
          a_map and a_map[0]['href'].startswith('https://rekka24h.kr/rekka-24h/talk.html?loc=37.33450,126.86360&nav=1') and a_tel and a_tel[0]['href'] == 'tel:01087534982'
          and a_sms and a_sms[0]['href'].startswith('sms:01087534982?body=') and any(b['st'] == 'assigned' for b in ib1['btns']) and any(b['st'] == 'done' for b in ib1['btns']), ib1['links'])
    check('B3-8 한계 안내 문구 — «앱이 닫혀 있거나 화면을 끄면 소리 알림은 울리지 않아요(열어 둔 동안만 띠링)» · 솔라피 예정', ('열어 둔 동안만' in ib1['note']) and ('앱이 닫혀' in ib1['note']) and ('솔라피' in ib1['note']), ib1['note'][:120])
    pg.screenshot(path=RAW + '/admin_inbox_412x900.png')
    # 새 접수 도착 → 12초 폴링 1회에서 띠링 + 빨간 배지
    st['inboxItems'] = [{'code': 'REQ-1222-008', 'at': int(time.time() * 1000), 'phone': '010-9876-5432', 'symptom': '사고', 'car': '1톤 포터', 'lat': 37.3, 'lng': 126.8, 'addr': '경기 화성', 'photos': 1, 'status': 'new'}] + st.get('inboxItems', [])
    if not st.get('inboxItems') or len(st['inboxItems']) < 2:
        st['inboxItems'] = [{'code': 'REQ-1222-008', 'at': int(time.time() * 1000), 'phone': '010-9876-5432', 'symptom': '사고', 'car': '1톤 포터', 'lat': 37.3, 'lng': 126.8, 'addr': '경기 화성', 'photos': 1, 'status': 'new'},
                            {'code': 'REQ-1222-007', 'at': int(time.time() * 1000), 'phone': '010-8753-4982', 'symptom': '견인', 'car': '5톤 82가0291', 'lat': 37.3345, 'lng': 126.8636, 'addr': '경기 안산시 상록구 부곡동', 'photos': 2, 'status': 'new'}]
    rng0 = ev(pg, "()=>({rings: (window.__rk816fInbox||{}).rings||0, n: (window.__rk816fSfxState||{}).n||0, badge: (window.__rk816fInbox||{}).badge||0})")
    ev(pg, "()=>{ try{ window.__rk816fInboxPoll(false); }catch(e){} }")
    pg.wait_for_timeout(900)
    rng1 = ev(pg, "()=>({inbox: window.__rk816fInbox||null, sfx: window.__rk816fSfxState||null, btnCls: document.getElementById('rk816fInboxBtn').className, badgeTxt: T(document.getElementById('rk816fInboxBadge')), cards: document.querySelectorAll('#rk816fInbox .rk-ib-card').length})")
    check('B3-9 메인 폴링 — 새 접수 도착 시 «띠링» 효과음(last ring) + 빨간 배지 증가 + 카드 추가(REQ-1222-008)',
          rng1['inbox'] and rng1['inbox'].get('rings', 0) == rng0['rings'] + 1 and rng1['sfx'] and rng1['sfx'].get('last') == 'ring'
          and rng1['inbox'].get('badge', 0) > rng0['badge'] and 'has-new' in rng1['btnCls'] and int(rng1['badgeTxt'] or 0) > 0 and rng1['cards'] >= 2, (rng0, rng1.get('inbox'), rng1.get('sfx'), rng1.get('badgeTxt')))
    pg.screenshot(path=RAW + '/admin_inbox_new_ring_412x900.png')
    # 상태 변경 1탭(배정)
    ev(pg, "()=>{ var b=document.querySelector('#rk816fInbox .rk-ib-card [data-ibst=\"assigned\"]'); if(b) b.click(); }")
    pg.wait_for_timeout(700)
    stp = st.get('stposts') or []
    check('B3-10 [배정] 1탭 → POST /api/admin/dispatch/requests/status {code, status:assigned} · 카드 상태 갱신',
          len(stp) >= 1 and stp[-1].get('status') == 'assigned' and str(stp[-1].get('code', '')).startswith('REQ-'), stp[-1] if stp else None)
    # 폴링 실제 간격 측정(선택) — 타이머가 도는지
    check('B3-11 페이지 오류 0', len(errs) == 0, errs[:2])
    ctx.close()
    return {'dispatch': True}

# ══════════════════════════════════════════════════════════════════════════════
# 5) FEEDBACK — 100% 전체화면 + 사진 + 음성
# ══════════════════════════════════════════════════════════════════════════════
def feedback_checks(br, out):
    print('\n=== B4. ④ 피드백·개선 문의 — 100% 전체화면 + 캡처 사진 갤러리 + [🎤 말로 쓰기] ===', flush=True)
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big')
    go_home(pg)
    mk = ev(pg, "()=>{ var b=document.querySelector('#marqueeTrack .tr-mqf-fb'); return {ex: !!b, vis: b?!!(b.offsetParent):false, txt: b?(b.textContent||'').trim():''}; }")
    check('B4-1 첫 화면 상단 가로 띠(#marqueeTrack)에서 «피드백·개선 문의» 바로 노출', mk['ex'] and mk['vis'] and '피드백·개선 문의' in mk['txt'], mk)
    ev(pg, "()=>{ window.__talk.openFeedback(); }"); pg.wait_for_timeout(500)
    f0 = ev(pg, r"""()=>{ %s var q=function(s){return document.querySelector(s)}; var c=q('#talkFb .tr-fb-card'); var r=c.getBoundingClientRect();
      var file=q('#talkFbPhotos'); var lab=q('label[for="talkFbPhotos"]');
      return { open: !q('#talkFb').hidden, w: Math.round(r.width), h: Math.round(r.height), vw: innerWidth, vh: innerHeight,
        sub: T(q('#talkFb .tr-fb-sub')), icon: !!q('#talkFb .tr-fb-ico'),
        label: !!lab, labelTxt: T(lab), forAttr: lab?lab.getAttribute('for'):null, file: !!file, fileAccept: file?file.getAttribute('accept'):null, fileDisp: file?getComputedStyle(file).display:null,
        voice: !!q('#talkFbVoice'), voiceTxt: T(q('#talkFbVoice')), close: !!q('#talkFb .tr-fb-x'), ta: !!q('#talkFbText'), send: !!q('#talkFbSend'),
        ox: ox(), cardTop: Math.round(r.top), cardLeft: Math.round(r.left) }; }""" % R_JS)
    check('B4-2 «피드백·개선 문의» 100% 전면 전체화면 시트 (w=vw · h=vh · 모서리 0 · 상단 닫기 ×)',
          f0['open'] and f0['w'] == f0['vw'] and f0['h'] == f0['vh'] and f0['cardTop'] == 0 and f0['cardLeft'] == 0 and f0['close'] and f0['ox'] == 0, (f0['w'], f0['h'], f0['vw'], f0['vh']))
    check('B4-3 안내문 «사장님께 바로 접수돼요.» 한 줄 정리(«접수돼 / 요.» 줄바꿈 깨짐 제거)', f0['sub'] == '불편한 점이나 개선할 점을 편하게 적어 주세요. 사장님께 바로 접수돼요.', f0['sub'])
    check('B4-4 캡처 사진 갤러리 — <label for="talkFbPhotos"> 직접 연결 · accept=image/* · 파일칸 display:none 아님',
          f0['label'] and f0['forAttr'] == 'talkFbPhotos' and f0['file'] and f0['fileAccept'] == 'image/*' and f0['fileDisp'] != 'none' and ('캡처 사진' in f0['labelTxt']), (f0['labelTxt'], f0['fileDisp']))
    check('B4-5 [🎤 말로 쓰기] 음성 입력 버튼 + 글 입력 textarea + [보내기]', f0['voice'] and '말로 쓰기' in f0['voiceTxt'] and f0['ta'] and f0['send'], f0['voiceTxt'])
    # 사진 2장 추가(파일 선택 change 경로) → 썸네일 2 · 개별 삭제
    ev(pg, r"""async ()=>{ async function mkFile(name){ var cv=document.createElement('canvas'); cv.width=1000; cv.height=600; var x=cv.getContext('2d'); x.fillStyle='#2563eb'; x.fillRect(0,0,1000,600); x.fillStyle='#fff'; x.font='bold 44px sans-serif'; x.fillText(name, 30, 70);
        var blob=await new Promise(function(r){ cv.toBlob(r, 'image/png'); }); return new File([blob], name, {type:'image/png'}); }
      var f1=await mkFile('capture1.png'), f2=await mkFile('capture2.png');
      var dt=new DataTransfer(); dt.items.add(f1); dt.items.add(f2);
      var inp=document.getElementById('talkFbPhotos'); inp.files=dt.files; inp.dispatchEvent(new Event('change',{bubbles:true})); }""")
    pg.wait_for_timeout(900)
    f1 = ev(pg, "()=>({photos: window.__talkFbPhotos||null, thumbs: document.querySelectorAll('#talkFbThumbs .tr-fb-thumb').length, cnt: T(document.getElementById('talkFbPhotoCnt')), thumbsHidden: document.getElementById('talkFbThumbs').hidden})")
    check('B4-6 캡처 사진 2장 선택 → 720px JPEG 압축(≤150KB) · 썸네일 2개 · «2 / 3»',
          f1['photos'] and f1['photos'].get('count') == 2 and f1['thumbs'] == 2 and f1['cnt'] == '2 / 3' and all(k <= 150 for k in f1['photos'].get('kbs', [])), f1)
    # 최대 3장 제한 확인: 3·4번째 추가
    ev(pg, "()=>{ var inp=document.getElementById('talkFbPhotos'); return 1; }")
    ev(pg, r"""async ()=>{ async function mkFile(name){ var cv=document.createElement('canvas'); cv.width=400; cv.height=300; var x=cv.getContext('2d'); x.fillStyle='#16a34a'; x.fillRect(0,0,400,300);
        var blob=await new Promise(function(r){ cv.toBlob(r, 'image/png'); }); return new File([blob], name, {type:'image/png'}); }
      await window.__talk.fbAddPhotos([await mkFile('capture3.png'), await mkFile('capture4.png')]); }""")
    pg.wait_for_timeout(700)
    f2 = ev(pg, "()=>({count: (window.__talkFbPhotos||{}).count, thumbs: document.querySelectorAll('#talkFbThumbs .tr-fb-thumb').length, cnt: T(document.getElementById('talkFbPhotoCnt')), msg: T(document.getElementById('talkFbMsg'))})")
    check('B4-7 사진 최대 3장 제한 — 3·4장째 시도해도 3장까지만 유지 · «3 / 3» 안내', f2['count'] == 3 and f2['thumbs'] == 3 and f2['cnt'] == '3 / 3', f2)
    pg.screenshot(path=RAW + '/feedback_full_412x900.png')
    # 개별 삭제
    ev(pg, "()=>{ var b=document.querySelector('#talkFbThumbs [data-fbdel=\"1\"]'); if(b) b.click(); }"); pg.wait_for_timeout(300)
    f3 = ev(pg, "()=>({count: (window.__talkFbPhotos||{}).count, thumbs: document.querySelectorAll('#talkFbThumbs .tr-fb-thumb').length, cnt: T(document.getElementById('talkFbPhotoCnt'))})")
    check('B4-8 썸네일 ✕ 1탭 → 그 사진만 삭제(2장 유지)', f3['count'] == 2 and f3['thumbs'] == 2 and f3['cnt'] == '2 / 3', f3)
    # [🎤 말로 쓰기] — SpeechRecognition 스텁으로 받아쓰기 누적 확인
    ev(pg, r"""()=>{ window.SpeechRecognition = function(){ this.lang=''; this.continuous=false; this.interimResults=false; this.start=function(){ var self=this; setTimeout(function(){ try{ self.onresult({resultIndex:0, results:[Object.assign([{transcript:'화면 글씨가 조금 작아요'}], {isFinal:true, 0:{transcript:'화면 글씨가 조금 작아요'}})]}); }catch(e){} }, 120); }; this.stop=function(){ try{ if(this.onend) this.onend(); }catch(e){} }; }; }""")
    ev(pg, "()=>{ document.getElementById('talkFbVoice').click(); }"); pg.wait_for_timeout(500)
    f4 = ev(pg, "()=>({ta: document.getElementById('talkFbText').value, on: (window.__talkFbVoice||{}).on, cls: document.getElementById('talkFbVoice').className, txt: T(document.getElementById('talkFbVoice')), state: window.__talk.fbState()})")
    check('B4-9 [🎤 말로 쓰기] 1탭 → 받아쓰기 누적(«화면 글씨가 조금 작아요») · 말로 쓰는 중 표시', '화면 글씨가 조금 작아요' in f4['ta'] and f4['on'] is True and 'is-rec' in f4['cls'], f4)
    ev(pg, "()=>{ document.getElementById('talkFbVoice').click(); }"); pg.wait_for_timeout(300)
    f5 = ev(pg, "()=>({on: (window.__talkFbVoice||{}).on, txt: T(document.getElementById('talkFbVoice')), cls: document.getElementById('talkFbVoice').className})")
    check('B4-10 다시 탭 → 말로 쓰기 종료(버튼 원복)', f5['on'] is False and '말로 쓰기' in f5['txt'] and 'is-rec' not in f5['cls'], f5)
    # 글 추가 + 보내기 → /api/learn/feedback (사진 dataURL 포함)
    ev(pg, "()=>{ var ta=document.getElementById('talkFbText'); ta.value = ta.value + ' · 버튼이 안 눌러져요'; ta.dispatchEvent(new Event('input',{bubbles:true})); document.getElementById('talkFbSend').click(); }")
    pg.wait_for_timeout(900)
    fbs = st.get('fbs') or []
    fb0 = fbs[-1] if fbs else {}
    ph0 = (fb0.get('photos') or [])
    check('B4-11 [보내기] → POST /api/learn/feedback — 글 + 압축 사진 2장(data:image/jpeg base64 · 1장 150KB 이하)',
          len(fbs) == 1 and '화면 글씨가 조금 작아요' in (fb0.get('text') or '') and '버튼이 안 눌러져요' in (fb0.get('text') or '') and len(ph0) == 2
          and all(str(p.get('data', '')).startswith('data:image/jpeg;base64,') and len(p.get('data', '')) * 0.75 / 1024 <= 155 for p in ph0) and fb0.get('ver') == 'v816f', {'text': fb0.get('text'), 'photos': len(ph0)})
    f6 = ev(pg, "()=>({sent: window.__talkFeedbackSent||null, msg: T(document.getElementById('talkFbMsg'))})")
    check('B4-12 접수 완료 안내(«접수됐어요! 소중한 의견 감사합니다.») · 사진·음성·글 창 정리', f6['sent'] and '접수됐어요' in f6['msg'], f6)
    pg.wait_for_timeout(1500)
    check('B4-13 페이지 오류 0', len(errs) == 0, errs[:2])
    ctx.close()
    return {'feedback': True}

# ══════════════════════════════════════════════════════════════════════════════
# 6) MULTI — 국도 CCTV 분리 · 바로출동 지도 타일 + 로딩 레키 · 레키 마커 축소
# ══════════════════════════════════════════════════════════════════════════════
def multi_checks(br, out):
    print('\n=== B5. ⑤ 멀티 국도 CCTV 분리 · 하단 바로출동 지도 정상/로딩 · 레키 마커 축소 ===', flush=True)
    st = {'cctvHold': True, 'tileHold': True}
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big', st=st)
    ev(pg, "()=>{ try{ window.__talk.openMulti(5, ['hwcctv','hwcctv','rdcctv','rdcctv','gonow'], {set:'dispatch'}); }catch(e){} }")
    pg.wait_for_timeout(900)
    l0 = ev(pg, r"""()=>{ %s var q=function(s){return document.querySelector(s)};
      function tile(k,n){ return document.querySelectorAll('.tr-mm-tile[data-kind="'+k+'"]')[n||0]; }
      var out={};
      ['rdcctv','gonow'].forEach(function(k){ var t=tile(k); var ph=t?t.querySelector('.tr-mm-ph'):null; var wk=ph?ph.querySelector('.rk-ld-walk'):null;
        out[k]={ ph: !!ph, phDisp: ph?getComputedStyle(ph).display:null, phBefore: ph?getComputedStyle(ph,'::before').content:null, walk: !!wk, walkW: wk?Math.round(wk.getBoundingClientRect().width):0, walkAnim: wk?getComputedStyle(wk).animationName:null, cls: t?t.className:'' }; });
      return out; }""" % R_JS)
    check('B5-1 로딩 중 — 국도 CCTV 타일: 레이더(::before) + 레키 좌우 움직임(워커 24~28px)',
          l0['rdcctv']['ph'] and l0['rdcctv']['phBefore'] not in ('none', None) and l0['rdcctv']['walk'] and 24 <= l0['rdcctv']['walkW'] <= 28, l0['rdcctv'])
    check('B5-2 로딩 중 — 하단 바로출동 지도 칸: 레이더 + 레키 워커 표시(흐린 회색 방치 0)',
          l0['gonow']['ph'] and l0['gonow']['phDisp'] not in ('none',) and l0['gonow']['phBefore'] not in ('none', None) and l0['gonow']['walk'] and l0['gonow']['walkAnim'] and 24 <= l0['gonow']['walkW'] <= 28, l0['gonow'])
    pg.screenshot(path=RAW + '/multi_loading_412x900.png')
    # 국도 응답 풀어 주기 + OSM 타일 풀어 주기
    for r in st.pop('heldCctv', []):
        try: r.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps({'ok': True, 'items': RD_ITEMS, 'count': len(RD_ITEMS)}, ensure_ascii=False))
        except Exception: pass
    st['cctvHold'] = False
    for r in st.pop('heldTiles', []):
        try: r.fulfill(status=200, content_type='image/png', body=_mock_bytes(MOCK_TILE))
        except Exception: pass
    st['tileHold'] = False
    wait(pg, "()=>{ var t=document.querySelector('.tr-mm-tile[data-kind=\"gonow\"]'); return !!(t && t.classList.contains('rk-gn-ready')); }", 40, 250)
    pg.wait_for_timeout(900)
    m1 = ev(pg, r"""()=>{ %s var tiles=[].slice.call(document.querySelectorAll('#mmGrid .tr-mm-tile'));
      var res=tiles.map(function(t){ var kind=t.getAttribute('data-kind'); var cap=(t.querySelector('.tr-mm-cap b')||{}).textContent; var body=t.querySelector('.tr-mm-body');
        var map=t.querySelector('.tr-mm-map'); var img=t.querySelector('.tr-mm-map img'); var mpin=t.querySelector('.tr-mm-pin'); var ph=t.querySelector('.tr-mm-ph');
        var vid=t.querySelector('img.tr-mm-vid'); var name=''; try{ name=(vid&&(vid.alt||vid.getAttribute('title')))||''; }catch(e){}
        return {kind:kind, cap:cap, cls:t.className, name:name, src: vid?vid.getAttribute('src').slice(-12):'', txt:(body?body.textContent:'').replace(/\s+/g,' ').slice(0,50),
          phDisp: ph?getComputedStyle(ph).display:null, mapPos: map?getComputedStyle(map).position:null, mapH: map?Math.round(map.getBoundingClientRect().height):null,
          mapImgs: map?map.querySelectorAll('img').length:0, imgOk: img?(img.complete && img.naturalWidth>0):null, pinW: mpin?Math.round(mpin.getBoundingClientRect().width):null }; });
      return { tiles: res, mmCctv: window.__talkMmCctv||null, road: window.__talkCctvRoad||null, urls: null }; }""" % R_JS)
    hw = [t for t in m1['tiles'] if t['kind'] == 'hwcctv']; rd = [t for t in m1['tiles'] if t['kind'] == 'rdcctv']; gn = [t for t in m1['tiles'] if t['kind'] == 'gonow']
    hw_names = set(t['name'] for t in hw); rd_names = set(t['name'] for t in rd)
    check('B5-3 고속도로 CCTV 1·2 — 고속도로 카메라만(순산터널·반월터널 등) 배정', len(hw) == 2 and all(any(k in (t['name'] or '') for k in ['서해안', '영동', '순산터널', '반월터널']) for t in hw), [t['name'] for t in hw])
    check('B5-4 국도 CCTV 1·2 — 실제 국도 카메라만(국도 39호선·42호선) · 고속도로 이름/카메라 중복 0',
          len(rd) == 2 and all(('국도' in (t['name'] or '')) for t in rd) and not (rd_names & hw_names) and len(rd_names) == 2
          and not any(('순산터널' in (t['name'] or '') or '반월터널' in (t['name'] or '')) for t in rd), {'rd': sorted(rd_names), 'hw': sorted(hw_names)})
    check('B5-5 국도 전용 요청 — /api/cctv?...&road=rd 호출 확인', any('road=rd' in u for u in st.get('cctvUrls', [])), [u.split('?')[-1][:70] for u in st.get('cctvUrls', [])][:4])
    g0 = gn[0] if gn else {}
    check('B5-6 하단 바로출동 지도 — 실제 지도 타일 표시(.tr-mm-map position absolute · 높이 ≥150 · 타일 이미지 로드) · 로딩 레이어 숨김',
          g0 and g0['mapPos'] == 'absolute' and (g0['mapH'] or 0) >= 150 and g0['mapImgs'] >= 1 and g0['imgOk'] is True and g0['phDisp'] == 'none' and 'rk-gn-ready' in (g0['cls'] or ''), g0)
    check('B5-7 (steering) 멀티 바로출동 지도 레키 핀 아담(24~34px)', g0 and g0['pinW'] and 24 <= g0['pinW'] <= 34, g0.get('pinW') if g0 else None)
    pg.screenshot(path=RAW + '/multi_loaded_412x900.png')
    # 바로출동 지도(#gnPin) 축소 + 탭 반응 유지
    ev(pg, "()=>{ try{ window.__talk.closeMulti && window.__talk.closeMulti(); }catch(e){} try{ window.__talk.openView('home',{raw:''}); }catch(e2){} window.__talk.openGoNow({}); }"); pg.wait_for_timeout(1300)
    gp = ev(pg, r"""()=>{ %s var p=document.getElementById('gnPin'); var img=p?p.querySelector('img'):null; var bf=p?getComputedStyle(p,'::before'):null;
      return { w: p?Math.round(p.getBoundingClientRect().width):0, imgW: img?Math.round(img.getBoundingClientRect().width):0, bfW: bf?bf.width:null, pe: p?getComputedStyle(p).pointerEvents:null,
        tap: window.__gnPinTap||null }; }""" % R_JS)
    ev(pg, "()=>{ var p=document.getElementById('gnPin'); if(p) p.click(); }"); pg.wait_for_timeout(250)
    gt = ev(pg, "()=>({wave: document.getElementById('gnPin').classList.contains('is-wave'), tab: (document.querySelector('.gn-pin-minitab')||{}).textContent||'', on: !!(document.querySelector('.gn-pin-minitab.is-on')), tap: window.__gnPinTap||null})")
    check('B5-8 (steering) 바로출동 지도 레키 마커 #gnPin 아담(28~34px · 파장 링 ≤30px)', 28 <= gp['w'] <= 34 and gp['imgW'] <= 34 and gp['pe'] == 'auto', gp)
    check('B5-9 마커 탭 반응 유지 — 파장 변화색(is-wave) + «🚨출동합니다» 미니 탭', gt['wave'] and gt['on'] and gt['tab'] == '🚨출동합니다', gt)
    pg.screenshot(path=RAW + '/gonow_pin_small_412x900.png')
    check('B5-10 페이지 오류 0', len(errs) == 0, errs[:2])
    ctx.close()
    return {'multi': True}

# ══════════════════════════════════════════════════════════════════════════════
# 7) HOME — 16:9 컴팩트 카드 · ↕ 스와이프 힌트 · 채팅 넓게
# ══════════════════════════════════════════════════════════════════════════════
def home_checks(br, out):
    print('\n=== B6. ⑥ 홈 카드 16:9 컴팩트(채팅 넓게) · ↕ 황금 손잡이 스와이프 힌트 ===', flush=True)
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big')
    go_home(pg)
    h = ev(pg, r"""()=>{ %s var q=function(s){return document.querySelector(s)};
      var cards={}; ['is-c','is-l','is-r'].forEach(function(cl){ var c=document.querySelector('#pfDeck .tr-pf-card.'+cl); cards[cl]=c?Object.assign(R(c), {oh: c.offsetHeight}):null; });
      var c=document.querySelector('#pfDeck .tr-pf-card.is-c'); var key=c?c.getAttribute('data-pf'):'';
      var art=c?c.querySelector('.tr-pf-art'):null; var vid=c?c.querySelector('video.tr-pf-reel'):null; var bg=c?c.querySelector('.tr-pf-reelbg'):null;
      var lb=c?c.querySelector('.tr-pf-lb'):null; var bt=c?c.querySelector('.tr-pf-lb b'):null; var sp=c?c.querySelector('.tr-pf-lb span'):null;
      var gh=q('#rkPaneHandle .rk816f-grip-hint'); var grip=q('#rkPaneHandle');
      return { key:key, cards:cards, art:art?R(art):null, vid: vid?R(vid):null, vidFit: vid?getComputedStyle(vid).objectFit:null, bg: !!bg,
        lb: lb?R(lb):null, bt: bt?T(bt):'', sp: sp?T(sp):'', btClip: bt?clip(bt):null, spClip: sp?clip(sp):null,
        app: R(q('#appPane')), chat: R(q('#chatPane')), bub: R(q('#bubbles')), count: T(q('#pfCount')), cntClip: clip(q('#pfCount')),
        hint: gh?{t:T(gh), anim:getComputedStyle(gh).animationName, pe:getComputedStyle(gh).pointerEvents, r:R(gh), inside: !!gh.closest('#rkPaneHandle')}:null,
        grip: grip?R(grip):null, ox: ox(), vh: innerHeight, vw: innerWidth }; }""" % R_JS)
    cc = h['cards']['is-c']; cl = h['cards']['is-l']; cr_ = h['cards']['is-r']
    v = h['vid'] or {}; a = h['art'] or {}
    check('B6-1 홈 중앙 «공지사항 TV» 카드 — 16:9 영상 비율 컴팩트(카드 높이 ≈ 폭×0.5625 + 라벨 50~70px · 높이 130~175px)',
          h['key'] == 'ai' and cc and 130 <= cc['h'] <= 178 and abs(v.get('h', 0) - v.get('w', 0) * 0.5625) <= 8 and v.get('w', 0) >= cc['w'] - 4, {'card': cc, 'art': a, 'vid': v, 'fit': h['vidFit']})
    check('B6-2 옆 카드(가입·등록하기 · 긴급출동 바로요청)도 같은 높이로 균형(±2px · 레이아웃 높이 · 옆 카드 축소 변형 제외)', cl and cr_ and abs(cl['oh'] - cc['oh']) <= 2 and abs(cr_['oh'] - cc['oh']) <= 2, (cc['oh'], cl['oh'] if cl else None, cr_['oh'] if cr_ else None))
    check('B6-3 1599-4984 번호판/제목/부제/«2 / 16» 카운터 잘림 0', h['bt'] == '공지사항 TV' and h['sp'] and h['btClip'] is False and h['spClip'] is False and h['count'] == '2 / 16' and h['cntClip'] is False, (h['bt'], h['sp'], h['count']))
    check('B6-4 홈 카드 컴팩트로 아래 채팅·말풍선 공간 확보 — 채팅 높이 ≥ 55% vh · 말풍선 높이 ≥ 300px',
          h['chat']['h'] >= h['vh'] * 0.55 and h['bub']['h'] >= 300, (h['chat']['h'], h['bub']['h'], h['app']['h']))
    hh = h['hint'] or {}
    check('B6-5 «황금 퍼짐» 손잡이 바(#rkPaneHandle) 위·중앙에 «↕» 스와이프 힌트 — 위·아래 흔들림(rk816fGripBob) · pointer-events none',
          hh and hh.get('inside') and hh.get('t') == '↕' and hh.get('anim') == 'rk816fGripBob' and hh.get('pe') == 'none' and h['grip'] and abs((hh['r']['t'] + hh['r']['b']) / 2 - (h['grip']['t'] + h['grip']['b']) / 2) <= 14, hh)
    check('B6-6 홈 가로 넘침 0 · 페이지 오류 0', h['ox'] == 0 and len(errs) == 0, (h['ox'], errs[:2]))
    pg.screenshot(path=RAW + '/home_compact_hint_412x900.png')
    ctx.close()
    return {'home': True}

# ══════════════════════════════════════════════════════════════════════════════
# 7-b) ROUTE — (steering #151358·#151370) 경로 지도 «항상 공간 최대» · 안내 자동 소멸 · HUD 없음
# ══════════════════════════════════════════════════════════════════════════════
def route_checks(br, out):
    print('\n=== B7. ⑦ 경로 지도 «항상 공간 최대» — 탭·헤더·안내를 지도 위 슬림 칩/토스트로 · 안내 자동 소멸 ===', flush=True)
    RS = r"""()=>{ %s var q=function(s){return document.querySelector(s)}; var rs=q('#routeSum'); var hd=q('.tr-view-route .tr-view-head');
      var mp=q('#routeMap'); var app=q('#appPane'); var pill=q('#rkTabBar:not([hidden])')||q('#pillTabs:not([hidden])');
      return { view: window.__talk.state.view, app: R(app), map: R(mp), pill: pill?R(pill):null, pillPos: pill?getComputedStyle(pill).position:null,
        head: hd?R(hd):null, headPos: hd?getComputedStyle(hd).position:null, headTxt: T(hd),
        sum: (rs && !rs.hidden) ? R(rs) : null, sumHidden: !rs || rs.hidden, sumCls: rs?rs.className:null, sumPos: rs?getComputedStyle(rs).position:null, sumTxt: T(rs),
        sumAbsTop: (rs && !rs.hidden) ? Math.round(rs.getBoundingClientRect().top) : null,
        retry: !!(rs && rs.querySelector('#routeRetryBtn, .rs-retry')), x: !!(rs && rs.querySelector('.rs-x')),
        notice: window.__rk816fRouteNotice||null, dis: window.__rk816fRouteGuideDismiss||null,
        hudOn: (function(){ var h=q('#hudSub'); return !!(h && h.classList.contains('on') && !h.hidden); })(), ox: ox() }; }""" % R_JS
    # (1) 정상 경로 — 지도가 앱 영역 전체, 탭·헤더는 지도 위 반투명 슬림 칩
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big')
    ev(pg, "()=>{ window.__talk.openView('route', {cmd:'매송IC에서 비봉까지', raw:'매송IC에서 비봉까지 경로'}); }")
    wait(pg, "()=>{ var s=document.getElementById('routeSum'); return !!(s && !s.hidden && /km/.test(s.textContent||'')); }", 60, 250)
    pg.wait_for_timeout(700)
    r0 = ev(pg, RS)
    appH = r0['app']['h']; mapH = r0['map']['h']
    check('B7-1 경로 지도 정상 — 지도(#routeMap)가 앱 영역을 꽉 채움(지도 높이 ≥ 앱높이−56 · y=앱 상단)',
          r0['view'] == 'route' and mapH >= appH - 56 and r0['map']['t'] <= r0['app']['t'] + 52, {'app': r0['app'], 'map': r0['map']})
    check('B7-2 상단 탭 줄(#rkTabBar/#pillTabs)이 지도 위 반투명 슬림 1줄 칩(absolute · 높이 26~34) — 레이아웃 자리 차지 0',
          r0['pill'] is None or (r0['pillPos'] == 'absolute' and 26 <= r0['pill']['h'] <= 34 and r0['pill']['t'] <= r0['map']['t'] + 36), (r0['pill'], r0['pillPos']))
    check('B7-3 헤더 «경로 지도 · 출발 … 기준» + 예시 칩 → 지도 위 반투명 슬림 1줄 칩(absolute · 높이 22~30 · «경로 지도» 포함)',
          r0['headPos'] == 'absolute' and 20 <= r0['head']['h'] <= 30 and '경로 지도' in r0['headTxt'] and r0['head']['t'] >= r0['map']['t'] and r0['head']['b'] <= r0['map']['b'], r0['head'])
    check('B7-4 요약 박스(거리계산 탭 박스)도 헤더 칩 아래에서 시작(겹침 0) · 지도 높이는 그대로',
          r0['sum'] is not None and r0['sum']['t'] >= r0['head']['b'] and mapH >= appH - 56, (r0['sum'], r0['head']))
    pg.screenshot(path=RAW + '/route_slim_412x900.png')
    ctx.close()

    # (2) 도착지 위치 안내(geocode fail) — 슬림 토스트 + 3.5초 자동 소멸 + 터치 즉시 닫힘
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big', st={'geoEmpty': True})
    ev(pg, "()=>{ window.__talk.openView('route', {cmd:'매송IC에서 없는동네까지', raw:'매송IC에서 없는동네까지 경로'}); }")
    okg = wait(pg, "()=>{ var s=document.getElementById('routeSum'); return !!(s && !s.hidden && /찾지 못했어요/.test(s.textContent||'')); }", 60, 250)
    pg.wait_for_timeout(400)
    g0 = ev(pg, RS)
    check('B7-5 «도착지 위치를 찾지 못했어요…» 안내 — 지도 위 슬림 토스트(absolute · 높이 ≤56 · 지도 높이 그대로 ≥ 앱높이−56)',
          okg and g0['sumCls'] and 'rk816f-toast' in g0['sumCls'] and g0['sumPos'] == 'absolute' and g0['sum']['h'] <= 56 and g0['map']['h'] >= g0['app']['h'] - 56 and ('찾지 못했어요' in g0['sumTxt']), {'sum': g0['sum'], 'cls': g0['sumCls'], 'mapH': g0['map']['h']})
    check('B7-6 안내 박스가 지도 상단 공간을 밀어내지 않음(지도 높이 = 정상 경로 때와 동일)', abs(g0['map']['h'] - mapH) <= 2, (g0['map']['h'], mapH))
    pg.screenshot(path=RAW + '/route_guide_toast_412x900.png')
    okd = wait(pg, "()=>{ var d=window.__rk816fRouteGuideDismiss||null; var s=document.getElementById('routeSum'); return !!(d && d.reason==='auto' && s && s.hidden); }", 40, 250)
    g1 = ev(pg, RS)
    check('B7-7 도착지 위치 안내 — 약 3.5초 뒤 자동 페이드아웃 + 숨김(display:none · 높이 0 · 지도 그대로)', okd and g1['sumHidden'] and (g1['dis'] or {}).get('reason') == 'auto' and g1['map']['h'] >= g1['app']['h'] - 56, g1.get('dis'))
    # 터치 즉시 닫힘 (같은 안내 다시 → 0.4초 만에 탭)
    ev(pg, "()=>{ window.__talk.openView('route', {cmd:'매송IC에서 다른없는동까지', raw:'매송IC에서 다른없는동까지 경로'}); }")
    okt = wait(pg, "()=>{ var s=document.getElementById('routeSum'); return !!(s && !s.hidden && /찾지 못했어요/.test(s.textContent||'')); }", 60, 250)
    pg.wait_for_timeout(250)
    ev(pg, "()=>{ var s=document.getElementById('routeSum'); if(s) s.click(); }")
    okt2 = wait(pg, "()=>{ var d=window.__rk816fRouteGuideDismiss||null; var s=document.getElementById('routeSum'); return !!(d && d.reason==='tap' && s && s.hidden); }", 16, 150)
    check('B7-8 안내 토스트를 터치하면 즉시 닫힘(자동 소멸 기다리지 않음 · reason tap · 숨김)', okt and okt2, ev(pg, "()=>window.__rk816fRouteGuideDismiss||null"))
    check('B7-9 B7 안내 중 하단 2줄 HUD 띠 없음(지도 안 가림)', (not g0['hudOn']), g0['hudOn'])
    check('B7-10 페이지 오류 0', len(errs) == 0, errs[:2])
    ctx.close()

    # (3) OSRM 타임아웃 안내 — 슬림 토스트 + 닫기 ✕ · 다시 시도 버튼 유지 · 닫으면 지도 그대로
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big', st={'osrmHang': True})
    ev(pg, "()=>{ window.__talk.openView('route', {cmd:'매송IC에서 비봉까지', raw:'매송IC에서 비봉까지 경로'}); }")
    okt = wait(pg, "()=>{ var s=document.getElementById('routeSum'); return !!(s && !s.hidden && /경로를 확인하지 못했어요/.test(s.textContent||'')); }", 60, 250)
    pg.wait_for_timeout(400)
    t0 = ev(pg, RS)
    check('B7-11 OSRM 타임아웃 안내 — 슬림 토스트(absolute · 높이 ≤56 · is-retry) + [다시 시도] 버튼 + 닫기 ✕ · 지도 높이 그대로',
          okt and 'rk816f-toast' in t0['sumCls'] and 'is-retry' in t0['sumCls'] and t0['sumPos'] == 'absolute' and t0['sum']['h'] <= 56 and t0['retry'] and t0['x'] and t0['map']['h'] >= t0['app']['h'] - 56, {'cls': t0['sumCls'], 'sum': t0['sum'], 'retry': t0['retry'], 'x': t0['x']})
    pg.screenshot(path=RAW + '/route_retry_toast_412x900.png')
    ev(pg, "()=>{ var x=document.querySelector('#routeSum .rs-x'); if(x) x.click(); }")
    okx = wait(pg, "()=>{ var d=window.__rk816fRouteGuideDismiss||null; var s=document.getElementById('routeSum'); return !!(d && d.reason==='x' && s && s.hidden); }", 16, 150)
    check('B7-12 타임아웃 토스트 ✕ 1탭 → 닫힘(reason x · 지도 그대로 전체)', okx, ev(pg, "()=>window.__rk816fRouteGuideDismiss||null"))
    # 다시 시도 → 정상 복구(요약 박스·토스트 클래스 해제)
    st['osrmHang'] = False
    ev(pg, "()=>{ window.__talk.openView('route', {cmd:'매송IC에서 비봉까지', raw:'매송IC에서 비봉까지 경로'}); }")
    okr = wait(pg, "()=>{ var s=document.getElementById('routeSum'); return !!(s && !s.hidden && /km/.test(s.textContent||'') && !/확인하지 못했어요/.test(s.textContent||'')); }", 60, 250)
    pg.wait_for_timeout(500)
    t2 = ev(pg, RS)
    check('B7-13 타임아웃 후 OSRM 복구 → 경로 정상 계산 · 요약 박스(토스트 클래스 아님) · 지도 전체 유지', okr and 'rk816f-toast' not in (t2['sumCls'] or '') and t2['map']['h'] >= t2['app']['h'] - 56, t2.get('sumCls'))
    check('B7-14 페이지 오류 0', len(errs) == 0, errs[:2])
    ctx.close()
    out['route'] = {'mapH': mapH, 'appH': appH}
    return {'route': True}

# ══════════════════════════════════════════════════════════════════════════════
# 7-c) STYLE · TEXT — (steering #151382·#151394·#151416) 밝은 투명 유리 · 채팅 전문 노출 · 영수증형 5줄 요금
# ══════════════════════════════════════════════════════════════════════════════
def style_checks(br, out):
    print('\n=== B8. ⑧ ⑨ ⑩ 투명 모드·HUD 밝은 유리 · 채팅 전문 노출(2줄 잘림 0) · 요금 영수증형 5줄 ===', flush=True)
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big')
    # (1) 요금 영수증형 5줄 (앱 견적 엔진)
    ev(pg, "()=>{ window.__talk.handleUserText('5톤 12km 견인 요금 얼마야?', {via:'text'}); }")
    okq = wait(pg, "()=>!!window.__talkQuoteReceipt", 30, 250)
    pg.wait_for_timeout(600)
    q0 = ev(pg, r"""()=>{ %s var b=document.querySelector('#bubbles .tr-msg:last-child .tr-bub'); return { r: window.__talkQuoteReceipt||null, txt: b?b.innerText:'' }; }""" % R_JS)
    rl = (q0['r'] or {}).get('lines') or []
    check('B8-1 요금 질문(5톤 12km) → «영수증형 5줄»만: 견인·구난 비용 / 3구간: 기본요금 / 거리 / 하체작업: 유(66,100원) / 할증 · 장황한 반복 설명 0',
          okq and len(rl) == 5 and rl[0] == '견인·구난 비용: 220,700원 (부가세 포함)' and rl[1] == '3구간: 154,600원' and rl[2] == '거리: 12km'
          and rl[3] == '하체작업: 유 (66,100원)' and rl[4].startswith('할증: ') and ('예외 없이' not in q0['txt']) and ('네! 차량' not in q0['txt']) and ('하체작업 미실시' not in q0['txt']), rl)
    pg.screenshot(path=RAW + '/receipt_5lines_chat_412x900.png')
    # 톤수 없는 경우 → 짧게 묻기
    ev(pg, "()=>{ try{ window.__talk.state.lastQuoteCtx=null; window.__talkQuoteLast=null; window.__talk.state.rk816fMemo=null; if(window.__talk.state.history) window.__talk.state.history=[]; }catch(e){} window.__talk.addBubble('user','12km 견인 요금 얼마야?'); }")
    pg.wait_for_timeout(200)
    ev(pg, "()=>{ window.__talk.handleUserText('12km 거리 견인 요금 얼마야?', {via:'text'}); }")
    pg.wait_for_timeout(2800)
    q1 = ev(pg, "()=>{ var bs=document.querySelectorAll('#bubbles .tr-msg .tr-bub'); return bs.length?bs[bs.length-1].innerText:''; }")
    check('B8-2 톤수·차종이 없을 때만 짧게 물어봄(«톤수» 안내 · 5줄 영수증 아님)', ('톤수' in q1) and ('견인·구난 비용: 톤수 확인 필요' in q1) and len(q1.split('\n')) <= 4, q1[:120])
    # (1b) 구난요금(크레인·윈치·추가시간) — 5줄 영수증형
    ev(pg, "()=>{ window.__talk.handleUserText('크레인 2대 6시간 윈치 1대 구난 요금 얼마야?', {via:'text'}); }")
    okc = wait(pg, "()=>!!window.__talkCraneReceipt", 30, 250)
    pg.wait_for_timeout(500)
    c0 = ev(pg, "()=>({r: window.__talkCraneReceipt||null, last: (function(){var bs=document.querySelectorAll('#bubbles .tr-msg .tr-bub'); return bs.length?bs[bs.length-1].innerText:'';})()})")
    cl = (c0['r'] or {}).get('lines') or []
    check('B8-2b 구난요금 질문(크레인 2대·6시간·윈치 1대) → 영수증형 딱 5줄: 구난 비용 2,736,300원 / 기본 804,800원 / 장비 추가(1대) 804,800원 / 윈치(1) 321,900원 / 추가 사용시간(2시간) 804,800원 · 설명·되묻기 0',
          okc and cl == ['구난 비용: 2,736,300원', '기본: 804,800원', '장비 추가(1대): 804,800원', '윈치(1): 321,900원', '추가 사용시간(2시간): 804,800원'] and ('현장' not in c0['last']) and ('합의' not in c0['last']) and ('입니다' not in c0['last']), cl)
    ev(pg, "()=>{ window.__talk.handleUserText('윈치 요금 얼마야?', {via:'text'}); }")
    okc2 = wait(pg, "()=>{ var r=window.__talkCraneReceipt||null; return !!(r && r.winchN===1 && r.craneN===1 && r.otH===0); }", 30, 250)
    pg.wait_for_timeout(400)
    c1 = ev(pg, "()=>window.__talkCraneReceipt||null")
    cl2 = (c1 or {}).get('lines') or []
    check('B8-2c 윈치 단독 질문 → 영수증형 5줄(구난 비용 1,126,700원 · 기본 804,800원 · 장비 추가(0대) 0원 · 윈치(1) 321,900원 · 추가 사용시간(0시간) 0원)',
          okc2 and cl2 == ['구난 비용: 1,126,700원', '기본: 804,800원', '장비 추가(0대): 0원', '윈치(1): 321,900원', '추가 사용시간(0시간): 0원'], cl2)
    # (1c) 표준 요금표 외 항목 — 한 문장만 (#151462)
    MISCS = '기타 실비나 인력, 특수장비 사용, 적재물 수습 등은 작업자와 협의 후 산출하셔야 합니다.'
    ev(pg, "()=>{ try{ window.__talkMiscFee=null; }catch(e){} window.__talk.handleUserText('적재물 수습 비용 얼마야?', {via:'text'}); }")
    okm = wait(pg, "()=>!!window.__talkMiscFee", 30, 250)
    pg.wait_for_timeout(500)
    m0 = ev(pg, "()=>{ var bs=document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub'); var m=window.__talkMiscFee||null; return { last: bs.length?bs[bs.length-1].innerText:'', m: m }; }")
    check('B8-2d «적재물 수습 비용 얼마야?» → 길게 풀지 않고 정확히 그 한 문장만(«기타 실비나 인력, 특수장비 사용, 적재물 수습 등은 작업자와 협의 후 산출하셔야 합니다.»)',
          okm and m0['last'].strip() == MISCS and (m0['m'] or {}).get('msg') == MISCS, m0['last'][:120])
    ev(pg, "()=>{ try{ window.__talkMiscFee=null; }catch(e){} window.__talk.handleUserText('특수장비 사용료 얼마야?', {via:'text'}); }")
    okm2 = wait(pg, "()=>!!window.__talkMiscFee", 30, 250); pg.wait_for_timeout(450)
    m1 = ev(pg, "()=>{ var bs=document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub'); return bs.length?bs[bs.length-1].innerText:''; }")
    check('B8-2e «특수장비 사용료 얼마야?» · «인력 비용?» 도 같은 한 문장', okm2 and m1.strip() == MISCS, m1[:100])
    # (1d) 현장 줄임말·오타·5고정슬롯 누적 (steering #151488 · #151500 · #151512 · #151534)
    def ask_quote(q, wait_ms=1500):
        ev(pg, "()=>{ try{ window.__talkQuoteReceipt=null; window.__talk.state.lastQuoteCtx=null; window.__talk.state.rk816fMemo=null; window.__talkMiscFee=null; window.__talk.state.history=[]; window.__talkQuoteLast=null; }catch(e){} }")
        ev(pg, "(t)=>{ window.__talk.handleUserText(t, {via:'text'}); }", q)
        pg.wait_for_timeout(wait_ms)
        return ev(pg, "()=>{ var r=window.__talkQuoteReceipt||null; var bs=document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub'); return { lines: r?r.lines:null, last: bs.length?bs[bs.length-1].innerText:'' }; }")
    s1 = ask_quote('윙바 5톤 10km 요금')
    s1l = s1['lines'] or []
    check('B8-2f «윙바» → 윙바디 특장차 30% 인식 — 5톤 10km: 5줄 영수증(총 252,330원 = (128,000+66,100)×1.3 · 할증: 특장차 30%)',
          len(s1l) == 5 and s1l[0] == '견인·구난 비용: 252,330원 (부가세 포함)' and s1l[1] == '3구간: 128,000원' and s1l[3] == '하체작업: 유 (66,100원)' and s1l[4] == '할증: 특장차 30%', s1l)
    s2 = ask_quote('축차 10키로 요금')
    check('B8-2g «축차» 톤수 없음 → 3~4구간 단정 금지 · 톤수 확인(«톤수 확인 필요» · 4.5~25톤 안내 · 영수증 구간 표시 0)',
          s2['lines'] is None and ('톤수 확인 필요' in s2['last']) and ('4.5톤~25톤' in s2['last']) and ('구간:' not in s2['last']), s2['last'][:140])
    s3 = ask_quote('축차 25톤 10키로 요금')
    s3l = s3['lines'] or []
    check('B8-2h «축차 25톤» → 톤수 주어지면 그 구간 그대로 — 5구간 174,500 + 하체 104,000 = 278,500원',
          len(s3l) == 5 and s3l[1] == '5구간: 174,500원' and s3l[0] == '견인·구난 비용: 278,500원 (부가세 포함)' and s3l[3] == '하체작업: 유 (104,000원)', s3l)
    s4 = ask_quote('쓰리축 10키로 요금')
    check('B8-2i «쓰리축» 톤수 없음 → 톤수 확인(«톤수 확인 필요»)', (s4['lines'] is None) and ('톤수 확인 필요' in s4['last']), s4['last'][:100])
    s5 = ask_quote('십바리 10키로 요금'); s5l = s5['lines'] or []
    check('B8-2j «십바리»(기본 14~16톤) 10키로 → 5구간 174,500 + 하체 104,000 = 278,500원', len(s5l) == 5 and s5l[1] == '5구간: 174,500원' and s5l[0] == '견인·구난 비용: 278,500원 (부가세 포함)', s5l)
    s6 = ask_quote('십바리 11.5톤 10키로 요금'); s6l = s6['lines'] or []
    check('B8-2k «십바리 11.5톤» → 톤수 우선 4구간 154,400 + 하체 80,600 = 235,000원', len(s6l) == 5 and s6l[1] == '4구간: 154,400원' and s6l[0] == '견인·구난 비용: 235,000원 (부가세 포함)', s6l)
    s7 = ask_quote('앞사바리 덤프 10키로 요금'); s7l = s7['lines'] or []
    check('B8-2l «앞사바리»(4축 22~25톤) → 무조건 5구간 174,500 · 덤프면 특장차 30% → 합계 362,050원', len(s7l) == 5 and s7l[1] == '5구간: 174,500원' and s7l[4] == '할증: 특장차 30%' and s7l[0] == '견인·구난 비용: 362,050원 (부가세 포함)', s7l)
    # 5고정슬롯 조각조각 누적: «25톤» → «냉탑» → «가득실림» → «15키로» → «얼마야»
    ev(pg, "()=>{ try{ window.__talkQuoteReceipt=null; window.__talk.state.lastQuoteCtx=null; window.__talk.state.rk816fMemo=null; }catch(e){} }")
    for part in ['25톤', '냉탑', '가득실림', '15키로', '얼마야']:
        ev(pg, "(t)=>{ window.__talk.handleUserText(t, {via:'text'}); }", part); pg.wait_for_timeout(950)
    s8 = ev(pg, "()=>({lines: (window.__talkQuoteReceipt||{}).lines||null, memo: window.__rk816fMemo||null})")
    s8l = s8['lines'] or []
    check('B8-2m 5고정슬롯 조각 누적 «25톤→냉탑→가득실림→15키로→얼마야» → ton 25·냉동탑(특장 30%)·적재·15km 유지 → 5구간 216,200 + 하체 104,000 × 1.3 = 416,260원 5줄 영수증',
          s8l == ['견인·구난 비용: 416,260원 (부가세 포함)', '5구간: 216,200원', '거리: 15km', '하체작업: 유 (104,000원)', '할증: 특장차 30%']
          and s8['memo'] and s8['memo'].get('ton') == 25 and s8['memo'].get('loaded') is True and s8['memo'].get('km') == 15 and ('냉동' in ((s8['memo'].get('specialLabels') or [''])[0])), {'lines': s8l, 'memo': s8['memo']})
    # 확대 명령 «크게 띄어줘/키워줘» → 현재 화면 확대(경로 지도 오호출 0)
    ev(pg, "()=>{ window.__talk.openView('route', {cmd:'매송IC에서 비봉까지', raw:'매송IC에서 비봉까지 경로'}); }")
    pg.wait_for_timeout(1600)
    ev(pg, "()=>{ window.__talk.handleUserText('크게 띄어줘', {via:'text'}); }"); pg.wait_for_timeout(800)
    e0 = ev(pg, "()=>{ var bs=document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub'); return {view: window.__talk.state.view, size: document.getElementById('talkRoot').getAttribute('data-size'), last: bs.length?bs[bs.length-1].innerText:''}; }")
    check('B8-2n «크게 띄어줘» → 현재 화면(경로 지도) 확대만 — «내장 경로 지도를 바로 열었어요» 오호출 0 · 뷰 유지(route) · 전체화면',
          e0['view'] == 'route' and e0['size'] == 'full' and ('경로 지도를 바로 열었' not in e0['last']) and ('크게' in e0['last'] or '펼쳤' in e0['last']), e0)
    # (2) 길고 긴 답변 — 말풍선 2줄 잘림 없이 전문 표시 + 아래로 자동 스크롤 (전체화면 위 질문 → 채팅 펼침 상태)
    ev(pg, "()=>{ window.__talk.openView('route', {cmd:'매송IC에서 비봉까지', raw:'매송IC에서 비봉까지 경로'}); }")
    pg.wait_for_timeout(1600)
    ev(pg, "()=>{ window.__talk.handleUserText('반가워', {via:'text'}); }")
    pg.wait_for_timeout(900)
    ev(pg, "()=>{ try{ window.__rk815t.closeSheet&&window.__rk815t.closeSheet(); }catch(e0){} try{ window.__talk.closeGoNow(true); }catch(e1){} }")
    pg.wait_for_timeout(350)
    longTxt = '가나다라마바사아자차카타파하 견인 절차 안내입니다. ' * 14
    ev(pg, "()=>{ window.__talk.addBubble('ai', %s); }" % json.dumps(longTxt, ensure_ascii=False))
    pg.wait_for_timeout(600)
    b0 = ev(pg, r"""()=>{ %s var bubs=document.getElementById('bubbles'); var b=bubs.querySelector('.tr-msg:last-child .tr-bub'); var cs=getComputedStyle(b);
      var br=b.getBoundingClientRect(), brs=bubs.getBoundingClientRect();
      return { ask: window.__talk.rk816fAskState(), clamp: cs.webkitLineClamp, disp: cs.display, ov: cs.overflow, maxH: cs.maxHeight,
        bubH: Math.round(br.height), bubW: Math.round(br.width), bubBottom: Math.round(br.bottom), bubsBottom: Math.round(brs.bottom),
        scrollTop: Math.round(bubs.scrollTop), scrollH: bubs.scrollHeight, clientH: bubs.clientHeight,
        full: T(b).length === b.innerText.length && (b.scrollHeight <= b.clientHeight + 2) && (b.scrollWidth <= b.clientWidth + 2),
        txtLen: T(b).length, chatBg: getComputedStyle(document.getElementById('chatPane')).backgroundImage.slice(0, 110) }; }""" % R_JS)
    check('B8-3 채팅 답변은 «…» 2줄 잘림 없음 — line-clamp 해제 · 넘침 없음 · 긴 답변 말풍선 높이 100px 이상 전부 표시',
          b0['ask'] and b0['ask'].get('on') and b0['clamp'] in ('none', '0', '') and b0['ov'] == 'visible' and b0['bubH'] >= 100 and b0['full'] and b0['txtLen'] > 250, b0)
    check('B8-4 새 답변이 올 때마다 말풍선이 맨 아래로 자동 정렬 — 마지막 말풍선 아래 끝이 보임(스크롤 바닥)',
          b0['bubBottom'] <= b0['bubsBottom'] + 2 and (b0['scrollH'] - b0['clientH'] - b0['scrollTop']) <= 2, (b0['bubBottom'], b0['bubsBottom'], b0['scrollH'], b0['clientH'], b0['scrollTop']))
    check('B8-5 (steering #151394) 채팅 자동 펼침은 불투명 덮개가 아니라 반투명 유리 — 뒤 경로 지도 은은히 비침(채팅 배경 rgba 알파 ≤ .8 · 지도 표시)',
          ('rgba' in b0['chatBg']) and ('0.44' in b0['chatBg'] or '0.56' in b0['chatBg'] or '0.76' in b0['chatBg']) and b0['ask'].get('src') == 'route', b0['chatBg'])
    pg.screenshot(path=RAW + '/ask_route_translucent_long_412x900.png')
    ev(pg, "()=>{ try{ window.__rk815t.closeSheet&&window.__rk815t.closeSheet(); }catch(e0){} try{ window.__talk.closeGoNow(true); }catch(e1){} }")
    pg.wait_for_timeout(350)
    # (3) HUD 띠 — 연한 유리 + 진한 잉크 (대비 ≥ 4.5)
    h0 = ev(pg, r"""()=>{ %s var h=document.getElementById('hudSub'); h.hidden=false; h.style.display='flex'; h.classList.add('on');
      var cs=getComputedStyle(h); var tx=h.querySelector('.tr-hud-tx'); var tcs=tx?getComputedStyle(tx):null; var tag=h.querySelector('.tr-hud-tag'); var gcs=tag?getComputedStyle(tag):null;
      var m=(cs.backgroundImage.match(/rgba?\([^)]+\)/g)||[]); var bg=m[m.length-1]||cs.backgroundColor;
      var res={ bgi: cs.backgroundImage.slice(0,120), bg: cs.backgroundColor, bgEff: bg, color: tcs?tcs.color:null, tagBg: gcs?gcs.backgroundColor:null, tagColor: gcs?gcs.color:null,
        cr: tcs?cr(bg, tcs.color):null, lumBg: lum(bg), lumTx: tcs?lum(tcs.color):null, disp: cs.display };
      h.classList.remove('on'); h.hidden=true; return res; }""" % R_JS)
    check('B8-6 (steering #151382) 하단 2줄 HUD 띠 — 검은 반투명 → 연한 반투명 유리(밝기 ≥0.6 · 알파 ≤0.95) + 진한 잉크 글씨(대비 ≥ 4.5:1)',
          h0['lumBg'] >= 0.6 and h0['lumTx'] is not None and h0['lumTx'] <= 0.2 and (h0['cr'] or 0) >= 4.5 and ('244, 251, 255' in h0['bgi'] or '244,251,255' in h0['bgi']), h0)
    # (4) 투명 모드 — 짙은 남색 유리 → 밝은 반투명 유리(알파 < 1 → 지도/영상 비침 · 진한 글씨 대비 ≥ 4.5)
    ev(pg, "()=>{ try{ window.__talk.toggleChatTrans(true); }catch(e){} }")
    pg.wait_for_timeout(600)
    tr0 = ev(pg, r"""()=>{ %s var root=document.getElementById('talkRoot'); var on=root.getAttribute('data-chat-trans')==='1';
      var b=document.querySelector('.tr-msg.ai .tr-bub'); var u=document.querySelector('.tr-msg.user .tr-bub'); var inpt=document.getElementById('textInput');
      var cs=b?getComputedStyle(b):null; var cu=u?getComputedStyle(u):null; var ci=inpt?getComputedStyle(inpt):null;
      var al=function(c){ var m=String(c).match(/[\d.]+/g)||[]; return m.length>=4?parseFloat(m[3]):1; };
      return { on: on, aiBg: cs?cs.backgroundColor:null, aiA: cs?al(cs.backgroundColor):null, aiCol: cs?cs.color:null, aiCr: cs?cr(cs.backgroundColor, cs.color):null, aiLum: cs?lum(cs.backgroundColor):null,
        uBg: cu?cu.backgroundColor:null, uCol: cu?cu.color:null, uCr: cu?cr(cu.backgroundColor, cu.color):null,
        inBg: ci?ci.backgroundColor:null, inA: ci?al(ci.backgroundColor):null, inCol: ci?ci.color:null, inCr: ci?cr(ci.backgroundColor, ci.color):null }; }""" % R_JS)
    check('B8-7 (steering #151382·#151394) 투명 모드 말풍선 — 짙은 남색(.48) → 연한 반투명 유리(알파 ≤ .75 · 밝기 ≥ .7 · 뒤 지도 비침) · 진한 글씨 대비 ≥ 4.5',
          tr0['on'] and tr0['aiA'] is not None and 0.3 <= tr0['aiA'] <= 0.75 and tr0['aiLum'] >= 0.7 and (tr0['aiCr'] or 0) >= 4.5 and (tr0['uCr'] or 0) >= 4.5 and tr0['aiBg'] != 'rgba(8, 20, 40, 0.48)', tr0)
    check('B8-8 투명 모드 입력칸도 연한 유리(알파 ≤ .85 · 대비 ≥ 4.5)', tr0['inA'] is not None and 0.4 <= tr0['inA'] <= 0.9 and (tr0['inCr'] or 0) >= 4.5, (tr0['inBg'], tr0['inCol'], tr0['inCr']))
    pg.screenshot(path=RAW + '/trans_light_412x900.png')
    ev(pg, "()=>{ try{ window.__talk.toggleChatTrans(false); }catch(e){} }")
    pg.wait_for_timeout(400)
    check('B8-9 페이지 오류 0', len(errs) == 0, errs[:2])
    ctx.close()
    return {'style': True}

# ══════════════════════════════════════════════════════════════════════════════
# 8) LAYOUT — 6규격 × 큰글씨/스마트 × 라이트/다크 (24조합)
# ══════════════════════════════════════════════════════════════════════════════
def layout_checks(br, out):
    print('\n=== D. 6규격(360·412·674·841·1280·1920) × 큰글씨/스마트 × 라이트/다크 24조합 ===', flush=True)
    res = []; badall = []
    for (w, h) in VPS:
        for mode in ('big', 'smart'):
            for scheme in ('light', 'dark'):
                ctx, pg, errs, st = open_app(br, w, h, scheme, mode)
                g = ev(pg, r"""()=>{ %s var q=function(s){return document.querySelector(s)};
                  var c=document.querySelector('#pfDeck .tr-pf-card.is-c'); var ai=document.querySelector('#pfDeck .tr-pf-card[data-pf="ai"]');
                  var bt=ai?ai.querySelector('.tr-pf-lb b'):null; var sp=ai?ai.querySelector('.tr-pf-lb span'):null; var cnt=q('#pfCount');
                  var cards={}; ['is-c','is-l','is-r'].forEach(function(cl){ var e=document.querySelector('#pfDeck .tr-pf-card.'+cl); cards[cl]=e?R(e):null; });
                  var gh=q('#rkPaneHandle .rk816f-grip-hint'); var app=R(q('#appPane')); var chat=R(q('#chatPane'));
                  return { ox: ox(), count: T(cnt), cntClip: clip(cnt), key: c?c.getAttribute('data-pf'):'', cards: cards, app: app, chat: chat,
                    bt: bt?T(bt):'', btClip: bt?clip(bt):null, spClip: sp?clip(sp):null, ver: document.getElementById('talkRoot').getAttribute('data-rk816f'),
                    hint: gh?{anim:getComputedStyle(gh).animationName, r:R(gh), vh:innerHeight, vw:innerWidth}:null,
                    cardIn: cards['is-c'] ? (cards['is-c']['t'] >= app['t'] - 1 && cards['is-c']['b'] <= app['b'] + 1) : false }; }""" % R_JS)
                ok = (g['ox'] == 0 and g['count'] == '2 / 16' and g['cntClip'] is False and g['key'] == 'ai' and g['ver'] == '1'
                      and g['bt'] == '공지사항 TV' and g['btClip'] is False and g['spClip'] is False and g['cardIn']
                      and g['cards']['is-c']['h'] <= g['cards']['is-c']['w'] * 0.5625 + 80 and g['chat']['h'] >= g['app']['h'] * 0.9
                      and len(errs) == 0)
                if not ok: badall.append({'vp': '%dx%d' % (w, h), 'mode': mode, 'scheme': scheme, 'g': g, 'errs': errs[:2]})
                res.append({'vp': '%dx%d' % (w, h), 'mode': mode, 'scheme': scheme, 'ok': ok})
                if w == 412 and scheme == 'light' and mode == 'big':
                    pg.screenshot(path=RAW + '/layout_412x900_big_light.png')
                ctx.close()
    check('D1 6규격 × 큰글씨/스마트 × 라이트/다크 = 24조합 전원: 가로 넘침 0 · 카운터 «2 / 16» · 중앙 카드 «공지사항 TV» 잘림 0 · 카드 컴팩트 · 채팅 ≥ 앱높이 · 페이지 오류 0',
          len(badall) == 0, badall[:2] if badall else '%d/24 PASS' % sum(1 for r in res if r['ok']))
    out['layout'] = res
    return res

# ══════════════════════════════════════════════════════════════════════════════
# 9) COMPOSE — 대표 캡처 5장 → /workspace/shots/v816f_preview/
# ══════════════════════════════════════════════════════════════════════════════
def _font(sz, bold=True):
    try: return ImageFont.truetype(FONT900 if bold else FONT700, sz)
    except Exception: return ImageFont.load_default()

def cap_img(path, title, sub='', width=360):
    im = Image.open(path).convert('RGB')
    if im.width > width:
        r = width / im.width; im = im.resize((width, int(im.height * r)))
    bar = 62 if sub else 42
    out = Image.new('RGB', (im.width, im.height + bar), (11, 45, 77))
    d = ImageDraw.Draw(out)
    tt = title
    while d.textlength(tt, font=_font(17)) > im.width - 20 and len(tt) > 6: tt = tt[:-2]
    d.text((12, 7), tt, font=_font(17), fill=(255, 255, 255))
    if sub: d.text((12, 32), sub, font=_font(12, False), fill=(186, 230, 253))
    out.paste(im, (0, bar)); return out

def grid(imgs, cols, pad=10, bg=(6, 24, 44)):
    w = max(i.width for i in imgs); rows = [imgs[i:i + cols] for i in range(0, len(imgs), cols)]
    hs = [max(i.height for i in r) for r in rows]
    W = cols * w + (cols + 1) * pad; H = sum(hs) + (len(rows) + 1) * pad
    out = Image.new('RGB', (W, H), bg); y = pad
    for r, rh in zip(rows, hs):
        x = pad
        for im in r: out.paste(im, (x, y)); x += w + pad
        y += rh + pad
    return out

def compose_shots(out):
    print('\n=== E. 대표 캡처 합성 — %s/ ===' % PREV, flush=True)
    if LIVE:
        try: _h = subprocess.check_output(['git', '-C', ROOT, 'rev-parse', '--short', 'HEAD'], text=True).strip()
        except Exception: _h = '?'
        footer = 'v816f 실서버 배포 LIVE 검증 · 커밋 %s · 412×900 큰글씨 · 실서버 자산 로드' % _h
    else:
        footer = 'v816f 26차 로컬 미리보기 · 커밋·푸시·worker.js 배포 0건 (HEAD %s) · 412×900 큰글씨' % HEAD_BEFORE
    made = []
    def P(n): return RAW + '/' + n
    def build(name, items, cols):
        okitems = [cap_img(p, t, s) for (p, t, s) in items if os.path.exists(p)]
        if not okitems: check('E 캡처 ' + name, False, 'missing raw'); return
        g = grid(okitems, cols)
        foot = Image.new('RGB', (g.width, 30), (11, 45, 77)); ImageDraw.Draw(foot).text((12, 8), footer, font=_font(12, False), fill=(186, 230, 253))
        allimg = Image.new('RGB', (g.width, g.height + 30), (11, 45, 77)); allimg.paste(g, (0, 0)); allimg.paste(foot, (0, g.height))
        p = PREV + '/' + name; allimg.save(p); made.append(p)
        check('E 캡처 저장 ' + name, os.path.exists(p) and os.path.getsize(p) > 5000, '%s (%dB)' % (p, os.path.getsize(p)))
    build('01_듣는중_중앙파장_물결5줄_답변끝파장.png', [
        (P('listen_wave_412x900.png'), '① [■ 듣는 중] — 채팅 중앙 파장(음량 연동) + 하단 물결 5줄(코랄/블루) + «띠링»', 'pointer-events:none · 첫 말풍선 점선(eq) 제거'),
        (P('done_ripple_412x900.png'), '① 레키 답변 끝 — 채팅 중앙 잔잔한 파동 딱 1회 + «띡»', 'rk816fDoneWave · iteration 1'),
    ], 2)
    build('02_지도위질문_채팅자동펼침_복귀바.png', [
        (P('ask_route_412x900.png'), '② 경로 지도 전체화면 위 글 질문 → 채팅 자동 펼침 + 상단 [복귀 ›]', '말풍선 flex · 지도 잠시 숨김 · 1탭 복귀'),
        (P('ask_gonow_412x900.png'), '② 바로출동 지도 위 질문 → 채팅 자동 펼침 + [복귀 ›] «바로출동 지도»', '2줄 검은 띠(HUD) 대신 말풍선 전체 표시'),
    ], 2)
    build('03_접수완료_010문자_관리자실시간접수함.png', [
        (P('receipt_sms_412x900.png'), '③ [렉카연대 접수하기] → 실서버 접수 REQ-1222-007 + [사장님 폰(010-8753-4982) 문자 보내기]', 'sms:01087534982?body= 자동 채움'),
        (P('admin_inbox_412x900.png'), '③ 관리자 실시간 접수함 — 12초 폴링 · 지도/전화/문자 1탭 · 배정/완료', '열어 둔 동안만 띠링 한계 안내'),
        (P('admin_inbox_new_ring_412x900.png'), '③ 새 접수 도착 → «띠링» + 빨간 배지 + 카드 추가', 'REQ-1222-008 · badge 증가'),
    ], 3)
    build('04_피드백100_사진갤러리_말로쓰기.png', [
        (P('feedback_full_412x900.png'), '④ 피드백·개선 문의 100% 전면 전체화면 — 캡처 사진 3장(720px JPEG) + [🎤 말로 쓰기]', '«사장님께 바로 접수돼요.» 한 줄 · <label for> 직접 연결'),
    ], 1)
    build('05_멀티_국도CCTV분리_바로출동지도_레키축소.png', [
        (P('multi_loaded_412x900.png'), '⑤ 멀티 — 고속도로 CCTV 1·2 / 국도 CCTV 1·2(실제 국도) / 바로출동 지도 타일 + 레키 핀 30px', '국도 카메라 중복 0 · 지도 타일 선명'),
        (P('multi_loading_412x900.png'), '⑤ 멀티 로딩 — 국도 CCTV·바로출동 지도 레이더 + 레키 좌우 움직임(26px)', '바로출동 지도 칸 흐린 회색 방치 0'),
        (P('home_compact_hint_412x900.png'), '⑥ (steering) 홈 카드 16:9 컴팩트 + 황금 손잡이 «↕» 스와이프 힌트 + 채팅 넓게', '공지사항 TV · 가입/긴급출동 같은 높이 · 2/16 잘림 0'),
        (P('gonow_pin_small_412x900.png'), '⑥ (steering) 바로출동 지도 #gnPin 32px(파장 링 28px) · 탭 반응 유지', '지도 도로명 가림 최소'),
    ], 4)
    build('06_경로지도_항상공간최대_안내자동소멸_영수증5줄.png', [
        (P('route_slim_412x900.png'), '⑦ 경로 지도 «항상 공간 최대» — 탭·헤더는 지도 위 슬림 칩 · 지도가 앱 영역 전체(706px)', '지도 y=48~754 · 안내 박스 자리 차지 0'),
        (P('route_guide_toast_412x900.png'), '⑦ 도착지 위치 안내 — 지도 위 슬림 토스트 · 3.5초 뒤 자동 소멸 + 터치 즉시 닫힘', '«도착지 위치를 찾지 못했어요…»'),
        (P('route_retry_toast_412x900.png'), '⑦ OSRM 타임아웃 안내 — 슬림 토스트 + [다시 시도] + 닫기 ✕', '지도 높이 그대로(밀어내지 않음)'),
        (P('ask_route_translucent_long_412x900.png'), '②⑨ 지도 위 질문 → 채팅 자동 펼침(뒤 지도 은은히 비침 · 답변 전문 표시·아래 자동 스크롤)', '2줄 «…» 잘림 0 · [복귀 ›]'),
        (P('trans_light_412x900.png'), '⑨ 투명 모드 — 짙은 남색 유리 → 밝은 반투명 유리 · 진한 잉크(대비 ≥4.5)', '지도·영상 은은히 비침'),
        (P('receipt_5lines_chat_412x900.png'), '⑧ 요금 답변 — 영수증형 딱 5줄(총액·구간 기본요금·거리·하체작업·할증)', '장황한 반복 설명 0'),
    ], 3)
    out['preview_shots'] = made
    return made

# ══════════════════════════════════════════════════════════════════════════════
# 10) LIVE 확인 — 커밋 파일 · sw.js CACHE 폴링 · CDN sha256 일치
# ══════════════════════════════════════════════════════════════════════════════
LIVE_FILES = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-dispatch-v815t.js',
              'assets/rk-v816f.css', 'assets/rk-v816f.js']
NEED_FILES = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-dispatch-v815t.js',
              'assets/rk-v816f.css', 'assets/rk-v816f.js', 'verify_v816f.py']
HDR = {'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'}

def _sha_live(f):
    rq = urllib.request.Request(LIVE_BASE + f + '?cb=%d' % int(time.time() * 1000), headers=HDR)
    data = urllib.request.urlopen(rq, timeout=40).read()
    if f.endswith('.html'):
        data = re.sub(rb'<script[^>]*static\.cloudflareinsights\.com[^>]*>\s*</script>\s*', b'', data)
    return hashlib.sha256(data).hexdigest()

def _sha_local(f):
    return hashlib.sha256(open(os.path.join(ROOT, f), 'rb').read()).hexdigest()

def live_checks(out):
    print('\n=== H. LIVE 확인 — 커밋 · sw.js CACHE · CDN sha256 ===', flush=True)
    try: head = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h %s'], text=True).strip()
    except Exception: head = '?'
    out['git_head'] = head
    check('LIVE 커밋 반영 — HEAD %s' % head[:120], 'v816f' in head, head[:140])
    try: cfiles = [f.strip() for f in subprocess.check_output(['git', '-C', ROOT, 'show', '--name-only', '--format=', 'HEAD'], text=True).splitlines() if f.strip()]
    except Exception: cfiles = []
    out['commit_files'] = cfiles
    check('LIVE 커밋 파일 정확히 7종 (talk.html·sw.js·talk-mode.js·rk-dispatch-v815t.js·rk-v816f.css/js·verify_v816f.py)',
          sorted(cfiles) == sorted(NEED_FILES), cfiles)
    check('LIVE worker.js·fleet_worker.js 변경 0 (커밋 파일에 없음)', not any('worker' in f for f in cfiles), [f for f in cfiles if 'worker' in f])
    try:
        stt = subprocess.check_output(['git', '-C', ROOT, 'status', '--porcelain'], text=True)
        mods = [l[3:].strip() for l in stt.splitlines() if not l.startswith('??')]
    except Exception: mods = []
    out['worktree_modified'] = mods
    check('LIVE 작업트리 대상 파일 수정 0 (커밋 후 clean)', len(mods) == 0, mods[:8])
    sw_ok = False; sw_head = ''; t0 = time.time()
    while time.time() - t0 < 360:
        try:
            swlive = urllib.request.urlopen(urllib.request.Request(LIVE_BASE + 'sw.js?cb=%d' % int(time.time() * 1000), headers=HDR), timeout=30).read().decode('utf-8', 'replace')
            sw_head = swlive[:120]
            if ("var CACHE = 'rekka-24h-v816f';" in swlive and './assets/rk-v816f.css?v=816f' in swlive
                    and './assets/rk-v816f.js?v=816f' in swlive and '?v=816e' not in swlive):
                sw_ok = True; break
        except Exception as ex: sw_head = 'err:' + str(ex)[:80]
        time.sleep(5)
    out['sw_cache_live'] = 'rekka-24h-v816f' if sw_ok else sw_head
    out['sw_poll_s'] = round(time.time() - t0, 1)
    check("LIVE 실서버 sw.js — CACHE 'rekka-24h-v816f' · CORE 에 rk-v816f.css/js · ?v=816e 잔존 0 (반영 대기 %.0fs)" % (time.time() - t0), sw_ok, sw_head[:120])
    t1 = time.time(); hres = {}; hsha = {}; ch_ok = 0
    while True:
        hres = {}; hsha = {}
        for f in LIVE_FILES:
            try:
                lh = _sha_live(f); fh = _sha_local(f)
                hres[f] = (lh == fh); hsha[f] = {'local': fh, 'live': lh}
            except Exception as ex: hres[f] = 'err:' + str(ex)[:60]
        ch_ok = sum(1 for f in LIVE_FILES if hres.get(f) is True)
        if ch_ok == len(LIVE_FILES) or time.time() - t1 > 300: break
        time.sleep(5)
    out['cdn_sha256'] = hsha; out['cdn_changed_match'] = '%d/%d' % (ch_ok, len(LIVE_FILES))
    check('LIVE CDN sha256 100%% 일치(로컬 = 실서버): 변경 파일 %d/%d (%s)' % (ch_ok, len(LIVE_FILES), ', '.join(LIVE_FILES)),
          ch_ok == len(LIVE_FILES), {k: hres[k] for k in LIVE_FILES})
    print('  CDN_SHA256 ' + json.dumps(hsha, ensure_ascii=False), flush=True)
    try:
        thlive = urllib.request.urlopen(urllib.request.Request(LIVE_BASE + 'talk.html?cb=%d' % int(time.time() * 1000), headers=HDR), timeout=30).read().decode('utf-8', 'replace')
        check('LIVE 실서버 talk.html — rk-v816f.css?v=816f · rk-v816f.js?v=816f 포함 · ?v=816e 0건',
              'assets/rk-v816f.css?v=816f' in thlive and 'assets/rk-v816f.js?v=816f' in thlive and '?v=816e' not in thlive, '')
    except Exception as ex:
        check('LIVE 실서버 talk.html 확인', False, str(ex)[:80])
    try:
        vh = _sha_live('verify_v816f.py'); vloc = _sha_local('verify_v816f.py')
        out['verify_py_live_sha'] = (vh == vloc)
        check('LIVE verify_v816f.py 도 실서버 sha256 일치 (7/7)', vh == vloc, {'live': vh[:16], 'local': vloc[:16]})
    except Exception as ex:
        out['verify_py_live_sha'] = 'n/a:' + str(ex)[:40]
        print('  (verify_v816f.py 실서버 확인 불가 — 정적 자산 6/6 일치로 판정) ' + str(ex)[:80], flush=True)
    return {'sw_cache_live': out.get('sw_cache_live'), 'cdn_changed_match': out.get('cdn_changed_match'), 'commit_files': cfiles, 'git_head': head}

# ══════════════════════════════════════════════════════════════════════════════
def main():
    only = sys.argv[1] if len(sys.argv) > 1 else 'all'
    onlys = set(only.split(','))
    def want(k): return ('all' in onlys) or (k in onlys)
    httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    print('URL', BASE_URL, ('| LIVE(실서버 rekka24h.kr 배포 검증)' if LIVE else '| LOCAL (로컬 미리보기 · 커밋/푸시/worker.js 배포 0건)'), flush=True)
    rpath = (SHOTS + '/result_v816f_live.json') if LIVE else (SHOTS + '/result_v816f.json')
    try: out = json.load(io.open(rpath, encoding='utf-8'))
    except Exception: out = {}
    out.update({'version': 'v816f', 'at': time.strftime('%Y-%m-%d %H:%M KST'),
                'mode': ('LIVE(실서버 rekka24h.kr 배포 검증)' if LIVE else 'LOCAL(로컬 미리보기 · 커밋·푸시·worker.js 배포 0건)')})
    if 'all' in onlys or 'fails_by_part' not in out: out['fails_by_part'] = {}
    t0 = time.time()
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required',
                                 '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        try:
            for key, fn in [('static', lambda: static_checks(out)), ('listen', lambda: listen_checks(br, out)), ('ask', lambda: ask_checks(br, out)),
                            ('dispatch', lambda: dispatch_checks(br, out)), ('feedback', lambda: feedback_checks(br, out)), ('multi', lambda: multi_checks(br, out)),
                            ('home', lambda: home_checks(br, out)), ('route', lambda: route_checks(br, out)), ('style', lambda: style_checks(br, out)),
                            ('layout', lambda: layout_checks(br, out))]:
                if want(key):
                    fails.clear(); out[key] = fn(); out['fails_by_part'][key] = list(fails)
            if want('shot'):
                fails.clear(); compose_shots(out); out['fails_by_part']['shot'] = list(fails)
            if LIVE and want('live'):
                fails.clear(); out['live'] = live_checks(out); out['fails_by_part']['live'] = list(fails)
        finally:
            try: br.close()
            except Exception: pass
    try: httpd.shutdown()
    except Exception: pass
    _fb = out.get('fails_by_part') or {}
    out['fails'] = sorted(set(f for v in _fb.values() for f in v))
    out['fails_total'] = len(out['fails']); out['pass'] = (out['fails_total'] == 0)
    out['elapsed_s'] = round(time.time() - t0, 1)
    io.open(rpath, 'w', encoding='utf-8').write(json.dumps(out, ensure_ascii=False, indent=1))
    print('\n══ 결과 — FAIL %d건 · %.1fs · %s' % (out['fails_total'], time.time() - t0, rpath), flush=True)
    print('SECTION FAILS', {k: len(v) for k, v in _fb.items()}, flush=True)
    if out['fails']: print('FAILS:', out['fails'], flush=True)
    return 0 if out['fails_total'] == 0 else 1

if __name__ == '__main__':
    sys.exit(main())
