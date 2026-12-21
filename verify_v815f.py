# -*- coding: utf-8 -*-
"""v815f 검증 — 24시 고객 앱(talk.html)
  ① 전 메뉴 무조건 뒤로가기 역순(1곳 공통 LIFO rkStack) 12개 page.go_back() 시나리오 12/12
  ② 부채꼴 카드 «전국고속도로 국도 CCTV / 내주변 위치기반 영상»
  ③ 경로 지도 3종(고정 100% 폭 · 연한 유리 알약 · 한글 지명)
  ④ 멀티 모니터 «보험사·휴게소» AR 투명 글+전체 페이지(뒤로 1번=멀티 복귀)
  ⑤ 도로 CCTV 4+1(메인 자동교체 · 대기칸 썸네일 · +화면 · 하단 지도 노선 이중 + [노선만] + 경로 바/[경로 검색])
  ⑥ 4규격(360×780 · 412×900 · 674×841 · 841×674) 글·탭 겹침/넘침 0건 + 대표 캡처 6장(shots/v815f_preview)
  · 로컬 Playwright · OSRM/Nominatim/ITS 모의 응답
  사용: python3 verify_v815f.py [ui|sc|lay|shot|all]   (로컬)
        LIVE=1 python3 verify_v815f.py                (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=815f + CDN sha256 + live 캡처)
"""
import os, sys, re, json, time, math, threading, functools, urllib.parse, hashlib, urllib.request, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v815f'
PREV = '/workspace/shots/v815f_preview'
os.makedirs(SHOTS, exist_ok=True); os.makedirs(PREV, exist_ok=True)
PORT = 8897
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
LIVE_URL = LIVE_BASE + 'talk.html?v=815f&dev=4984&now=1'
URL = LIVE_URL if LIVE else 'http://127.0.0.1:%d/talk.html?v=815f&dev=4984' % PORT
EXP_PATH = '/rekka-24h/talk.html' if LIVE else '/talk.html'   # 실서버는 서브패스(/rekka-24h/) 배포

fails = []
rows = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:500]) if extra not in ('', None) else ''), flush=True)
    if not cond: fails.append(name)
    return bool(cond)

def hav_km(a, b):
    R = 6371.0; p = math.pi / 180
    dLa = (b[1] - a[1]) * p; dLn = (b[0] - a[0]) * p
    s = math.sin(dLa / 2) ** 2 + math.cos(a[1] * p) * math.cos(b[1] * p) * math.sin(dLn / 2) ** 2
    return 2 * R * math.atan2(math.sqrt(s), math.sqrt(1 - s))

CORS_H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'}
# CCTV 모의 6곳 — 매송IC(37.2777,126.8974)→비봉(37.2445,126.8889) 노선 선 위주. 0번은 죽은 정지영상(404)
CCTV_ITEMS = [
    {'name': '[경부선] 순산터널2', 'kind': 'img', 'stream': 'https://cctv.mock.local/dead.png', 'road': '경부선', 'lat': 37.2777, 'lng': 126.8974, 'distKm': 0.4},
    {'name': '[서해안선] 부곡1교', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam.png', 'road': '서해안선', 'lat': 37.2600, 'lng': 126.8925, 'distKm': 1.1},
    {'name': '[국도42호선] 반월', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam2.png', 'road': '국도', 'lat': 37.2445, 'lng': 126.8889, 'distKm': 2.2},
    {'name': '[수인로] 목감', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam.png', 'road': '수인로', 'lat': 37.240, 'lng': 126.900, 'distKm': 6.1},
    {'name': '[영동선] 안산', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam.png', 'road': '영동선', 'lat': 37.3305, 'lng': 126.8606, 'distKm': 3.0},
    {'name': '[경부선] 수원IC', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam.png', 'road': '경부선', 'lat': 37.260, 'lng': 127.000, 'distKm': 12.0},
    {'name': '[국도39호선] 송산', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam.png', 'road': '국도', 'lat': 37.2700, 'lng': 126.8950, 'distKm': 1.3},
    {'name': '[비봉IC] 매송', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam2.png', 'road': '국도', 'lat': 37.2520, 'lng': 126.8910, 'distKm': 1.7},
]
NOMI = {
    '매송IC': [(37.2777355, 126.8974570, '매송IC, 매송면, 화성시, 경기도', None, 'motorway_junction')],
    '비봉': [(37.2445116, 126.8889023, '비봉면, 화성시, 경기도', None, 'place')],
}
OSRM_FIX = [((126.8974570, 37.2777355), (126.8889023, 37.2445116), 8.0, 8)]

def make_h(st):
    base_route = base.make_routes(st)
    def h(route):
        u = route.request.url
        if route.request.method == 'OPTIONS': route.fulfill(status=204, headers=CORS_H, body=''); return
        if '/api/cctv' in u:
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'items': CCTV_ITEMS}, ensure_ascii=False)); return
        if 'dead.png' in u: route.fulfill(status=404, headers=CORS_H, body='no'); return
        if 'router.project-osrm.org' in u:
            st.setdefault('osrm', []).append(u)
            part = u.split('/driving/')[1].split('?')[0]
            coords = [(float(x.split(',')[0]), float(x.split(',')[1])) for x in part.split(';')]
            o, d = coords[0], coords[-1]; dist_km = None; mins = None
            for (a, b, km, mn) in OSRM_FIX:
                if hav_km(o, a) < 1.2 and hav_km(d, b) < 1.2: dist_km, mins = km, mn; break
            if dist_km is None:
                dist_km = round(sum(hav_km(coords[i], coords[i + 1]) for i in range(len(coords) - 1)) * 1.22, 1); mins = max(1, int(dist_km / 1.4))
            j = {'code': 'Ok', 'routes': [{'distance': dist_km * 1000, 'duration': mins * 60, 'geometry': {'coordinates': [list(c) for c in coords], 'type': 'LineString'}, 'legs': []}], 'waypoints': [{'location': list(c)} for c in coords]}
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps(j)); return
        if 'nominatim.openstreetmap.org' in u:
            qs = urllib.parse.parse_qs(urllib.parse.urlparse(u).query); q = (qs.get('q') or [''])[0]; arr = []
            for (la, ln, dn, cl, ty) in NOMI.get(q, []):
                arr.append({'lat': str(la), 'lon': str(ln), 'display_name': dn, 'class': cl or 'place', 'type': ty or 'place', 'name': dn.split(',')[0]})
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps(arr, ensure_ascii=False)); return
        if 'rekka-ai-proxy.mokis6440.workers.dev' in u:
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'reply': '네, 알겠습니다.', 'intent': 'chat', 'followups': [], 'items': []}, ensure_ascii=False)); return
        if '/api/intent' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'intent': 'chat', 'command': ''})); return
        base_route(route)
    return h

PATTERNS = ['https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**', 'https://www.youtube.com/**',
            'https://www.youtube-nocookie.com/**', 'https://i.ytimg.com/**', 'https://ytimg.com/**', 'https://api.open-meteo.com/**',
            'https://air-quality-api.open-meteo.com/**', 'https://tile.openstreetmap.org/**', 'https://router.project-osrm.org/**',
            'https://nominatim.openstreetmap.org/**', 'https://cctv.mock.local/**']

def new_page(br, w=412, h=900, hnd=None):
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=True, has_touch=True,
                         permissions=['geolocation'], geolocation={'latitude': 37.3345, 'longitude': 126.8636}, timezone_id='Asia/Seoul',
                         user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
    for pat in PATTERNS: ctx.route(pat, hnd)
    ctx.add_init_script(base.INIT_JS)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.goto(URL + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
    pg.wait_for_timeout(1700)
    return ctx, pg, errs

def st(pg):
    return pg.evaluate("()=>({keys: window.__talkRkStack().keys, depth: window.__talkNavDepth, view: window.__talk.state.view, path: location.pathname, hs: (window.history.state && window.history.state.rkTalk) || 0, raw: window.__talkRkStack()})")

def back(pg, ms=420):
    pg.go_back(); pg.wait_for_timeout(ms)

# ══════════════════════════════════════════════════════════════════════════════
def static_checks():
    print('\n=== A. 정적 마커(버전·파일) ===', flush=True)
    th = io_read(os.path.join(ROOT, 'talk.html')); sw = io_read(os.path.join(ROOT, 'sw.js')); tm = io_read(os.path.join(ROOT, 'assets/talk-mode.js'))
    check("talk.html ?v=815g 판올림 (?v=815f 잔존 0) · [v815g 호환 패치: 버전 태그만]", 'talk-mode.js?v=815g' in th and 'talk-mode.css?v=815g' in th and '?v=815f' not in th)
    check("sw.js CACHE = rekka-24h-v815g · CORE 에 rk-cctv-v815f 등록 [v815g 호환 패치: 버전 태그만]", "var CACHE = 'rekka-24h-v815g'" in sw and 'rk-cctv-v815f.js?v=815g' in sw and 'rk-cctv-v815f.css?v=815g' in sw)
    check("talk-mode.js TALK_BUNDLES.cctvroom 이 rk-cctv-v815f.js/css 로드 [v815g 호환 패치: 버전 태그만]", 'rk-cctv-v815f.js?v=815g' in tm and 'rk-cctv-v815f.css?v=815g' in tm)
    check("rkStack 코어(1곳 공통 LIFO) — rkStackPush/Pop/Remove/Top/Has + hal.path=[] 제거",
          all(x in tm for x in ['function rkStackPush(', 'function rkStackPop(', 'function rkStackRemove(', 'function rkStackTop(', 'function rkStackHas(', 'function rkStackRemoveChain(']) and 'hal.path = []' not in tm and 'halBatch' not in tm)
    check("부채꼴 카드 제목 «전국고속도로 국도 CCTV» / 부제 «내주변 위치기반 영상»",
          "label:'전국고속도로 국도 CCTV', sub:'내주변 위치기반 영상'" in tm and "label:'도로 CCTV',   sub:'내 주변 도로 영상'" not in tm)
    check("경로 알약 연한 유리(rgba .29) + 흰 테두리(.55) CSS", 'background:rgba(15,23,42,.29)' in io_read(os.path.join(ROOT, 'assets/talk-mode.css')))
    check("외부 5모듈 직접 pushState 브리지 통일 (m73327/v783 cctv-fs)", "rkHistPushFn('cctv-fs'" in io_read(os.path.join(ROOT, 'assets/boot/m73327.js')) and "rkHistPushFn('cctv-fs'" in io_read(os.path.join(ROOT, 'assets/rk-cctv-v783.js')))
    for fn in ['assets/rk-cctv-v815f.js', 'assets/rk-cctv-v815f.css']:
        check('신규 모듈 존재: ' + fn, os.path.exists(os.path.join(ROOT, fn)) and os.path.getsize(os.path.join(ROOT, fn)) > 1500, os.path.getsize(os.path.join(ROOT, fn)) if os.path.exists(os.path.join(ROOT, fn)) else 'missing')

def io_read(p):
    import io
    return io.open(p, encoding='utf-8').read()

# ══════════════════════════════════════════════════════════════════════════════
# 12 시나리오 — 각자 새 페이지 · 첫 제스처(탭) 뒤 page.go_back() 만 사용
# ══════════════════════════════════════════════════════════════════════════════
def run_scenario(br, hnd, no):
    ctx, pg, errs = new_page(br, hnd=hnd)
    pg.touchscreen.tap(200, 520); pg.wait_for_timeout(140)   # 첫 사용자 제스처 → 가드 엔트리 적재
    ev = pg.evaluate
    steps = []
    def step(label, cond, info=''):
        steps.append({'label': label, 'ok': bool(cond), 'info': str(info)[:220]})
        return bool(cond)
    def expect_back(label, exp_keys, exp_view):
        back(pg)
        s = st(pg)
        ok = (s['path'] == EXP_PATH and s['keys'] == exp_keys and s['depth'] == len(exp_keys) and s['view'] == exp_view and s['raw']['ready'] is True and s.get('hs') == 1)
        return step(label, ok, s)
    def expect_state(label, exp_keys, exp_view, extra_ok=True, extra_info=''):
        s = st(pg)
        ok = (s['path'] == EXP_PATH and s['keys'] == exp_keys and s['depth'] == len(exp_keys) and s['view'] == exp_view and extra_ok and s.get('hs') == 1)
        return step(label, ok, str(s) + (' ' + str(extra_info) if extra_info else ''))
    try:
        if no == 1:
            ev("()=>document.querySelector('.tr-mqf[data-folder=\"0\"]').click()"); pg.wait_for_timeout(320)
            expect_state('홈 → 유리폴더[출동·CCTV]', ['a'], 'home', ev("()=>!!(window.__talkArc && window.__talkArc.open)"))
            ev("()=>{ var b=Array.from(document.querySelectorAll('.tr-arc-item')).find(x=>x.getAttribute('aria-label')==='경로 지도'); b.click(); }"); pg.wait_for_timeout(480)
            expect_state('반원 아크 → [경로 지도] (폴더→뷰 2겹)', ['a', 'view:route'], 'route')
            expect_back('back1: 경로 지도 닫힘 · 아크/폴더 복원', ['a'], 'home')
            step('  └ 아크 복원 확인', ev("()=>!!(window.__talkArc && window.__talkArc.open)"))
            expect_back('back2: 폴더 닫힘 → 홈', [], 'home')
            step('  └ 아크 닫힘 확인', ev("()=>!(window.__talkArc && window.__talkArc.open)") is True)
            expect_back('back3: 홈 유지(이탈 0)', [], 'home')
        elif no == 2:
            ev("()=>document.querySelector('[data-view=\"route\"]').click()"); pg.wait_for_timeout(420)
            expect_state('홈 → 칩 [경로 지도]', ['view:route'], 'route')
            ev("()=>document.getElementById('routeBarObs').click()"); pg.wait_for_timeout(420)
            expect_state('하단 [전국 관제]', ['view:route', 'nw'], 'route', ev("()=>window.__talk.state.nationwide === true"))
            expect_back('back1: 경로 지도(일반) 복원', ['view:route'], 'route')
            step('  └ 전국관제 해제 확인', ev("()=>window.__talk.state.nationwide === false") is True)
            expect_back('back2: 홈', [], 'home')
            expect_back('back3: 홈 유지', [], 'home')
        elif no == 3:
            ev("()=>document.querySelector('[data-view=\"route\"]').click()"); pg.wait_for_timeout(420)
            expect_state('홈 → 칩 [경로 지도]', ['view:route'], 'route')
            ev("()=>document.getElementById('routeBarCctv').click()"); pg.wait_for_timeout(550)
            expect_state('[도로 CCTV] → talk CCTV 뷰', ['view:route', 'view:cctv'], 'cctv')
            expect_back('back1: 경로 지도 복원', ['view:route'], 'route')
            expect_back('back2: 홈', [], 'home')
            expect_back('back3: 홈 유지', [], 'home')
        elif no == 4:
            ev("()=>window.__talk.openDocSet('fee')"); pg.wait_for_timeout(480)
            expect_state('홈 → 칩 [표준 요금표](docset · 2/3)', ['view:docset'], 'docset', ev("()=>window.__talk.dsState.page") == 1)
            ev("()=>document.getElementById('dsTab0').click()"); pg.wait_for_timeout(320)
            expect_state('탭 [구난동의서]', ['view:docset', 'dstab:0'], 'docset', ev("()=>window.__talk.dsState.page") == 0)
            ev("()=>window.__talk.dsOpenFull('fee')"); pg.wait_for_timeout(380)
            expect_state('dsOpenFull("fee")', ['view:docset', 'dstab:0', 'dsf'], 'docset', ev("()=>window.__talk.dsFullIsOpen() === true"))
            ev("()=>window.__talk.dsPreview('fee')"); pg.wait_for_timeout(900)
            expect_state('dsPreview()', ['view:docset', 'dstab:0', 'dsf', 'preview'], 'docset', ev("()=>!document.getElementById('dsPrev').hidden"))
            expect_back('back1: 미리보기만 닫힘(확장·동의서 탭 유지)', ['view:docset', 'dstab:0', 'dsf'], 'docset')
            step('  └ 미리보기 숨김·확장 유지·탭 유지', ev("()=>({pv: document.getElementById('dsPrev').hidden, full: window.__talk.dsFullIsOpen(), page: window.__talk.dsState.page})") == {'pv': True, 'full': True, 'page': 0})
            expect_back('back2: 확장 닫힘(동의서 탭 유지)', ['view:docset', 'dstab:0'], 'docset')
            step('  └ 확장 닫힘 확인', ev("()=>window.__talk.dsFullIsOpen() === false") is True)
            expect_back('back3: 탭 [표준 요금표]로 복귀', ['view:docset'], 'docset')
            step('  └ page 1 복귀 확인', ev("()=>window.__talk.dsState.page") == 1)
            expect_back('back4: docset 닫힘 → 홈', [], 'home')
            expect_back('back5: 홈 유지', [], 'home')
        elif no == 5:
            ev("()=>window.__talk.openDocSet('consent')"); pg.wait_for_timeout(450)
            expect_state('홈 → docset 구난동의서', ['view:docset'], 'docset', ev("()=>window.__talk.dsState.page") == 0)
            ev("()=>window.__talk.dsOpenSigModal()"); pg.wait_for_timeout(300)
            expect_state('서명 패드 열기', ['view:docset', 'sig'], 'docset', ev("()=>window.__talk.dsSigModalIsOpen() === true"))
            expect_back('back1: 패드만 닫힘(동의서 유지)', ['view:docset'], 'docset')
            step('  └ 패드 닫힘·docset 유지', ev("()=>({sig: window.__talk.dsSigModalIsOpen(), view: window.__talk.state.view, page: window.__talk.dsState.page})") == {'sig': False, 'view': 'docset', 'page': 0})
            expect_back('back2: docset 닫힘 → 홈', [], 'home')
            expect_back('back3: 홈 유지', [], 'home')
        elif no == 6:
            ev("()=>document.querySelector('[data-view=\"cctv\"]').click()"); pg.wait_for_timeout(2600)
            expect_state('홈 → 칩 [도로 CCTV](정품 4+1 시트 포함)', ['view:cctv', 'x:cctv-sheet'], 'cctv', ev("()=>{var s=document.getElementById('cctv-sheet'); return !!s && !s.hidden;}"))
            ev("()=>window.__talk.toggleCctvFocus(0)"); pg.wait_for_timeout(280)
            expect_state('카드 1칸 확대(1+5)', ['view:cctv', 'x:cctv-sheet', 'f'], 'cctv', ev("()=>window.__talkCctvFocus === 0"))
            ev("()=>window.__talk.toggleCctvFocus(1)"); pg.wait_for_timeout(280)
            expect_state('다른 카드 탭(교체 — 같은 1겹 유지)', ['view:cctv', 'x:cctv-sheet', 'f'], 'cctv', ev("()=>window.__talkCctvFocus === 1 && document.querySelectorAll('.tr-cctv-card.focused').length === 1"))
            expect_back('back1: 확대만 해제(6분할)', ['view:cctv', 'x:cctv-sheet'], 'cctv')
            step('  └ 확대 해제 확인', ev("()=>({f: window.__talkCctvFocus, fo: document.querySelectorAll('.tr-cctv-card.focused').length})") == {'f': -1, 'fo': 0})
            expect_back('back2: 4+1 시트 닫힘 → talk CCTV 뷰', ['view:cctv'], 'cctv')
            step('  └ 시트 숨김 확인', ev("()=>document.getElementById('cctv-sheet').hidden === true") is True)
            expect_back('back3: 홈', [], 'home')
            expect_back('back4: 홈 유지', [], 'home')
        elif no == 7:
            ev("()=>document.querySelector('.tr-mqf[data-folder=\"1\"]').click()"); pg.wait_for_timeout(320)
            expect_state('홈 → 유리폴더[만능·서류]', ['a'], 'home')
            ev("()=>{ var b=Array.from(document.querySelectorAll('.tr-arc-item')).find(x=>x.getAttribute('aria-label')==='만능 카메라'); b.click(); }"); pg.wait_for_timeout(560)
            expect_state('반원 아크 → [만능 카메라]', ['a', 'cam'], 'home', ev("()=>!!(window.__talkCam && window.__talkCam.isOpen())"))
            expect_back('back1: 카메라 닫힘 → 폴더(아크) 복원', ['a'], 'home')
            step('  └ 카메라 닫힘·아크 유지', ev("()=>({cam: window.__talkCam.isOpen(), arc: !!(window.__talkArc && window.__talkArc.open)})") == {'cam': False, 'arc': True})
            expect_back('back2: 폴더 닫힘 → 홈', [], 'home')
            expect_back('back3: 홈 유지', [], 'home')
        elif no == 8:
            ev("()=>window.__talk.openGoNow({})"); pg.wait_for_timeout(480)
            expect_state('홈 → 바로출동', ['gn'], 'home', ev("()=>!!(window.__goNow && window.__goNow.open)"))
            ev("()=>document.querySelector('.gn-chip').click()"); pg.wait_for_timeout(400)
            expect_state('증상 칩 → 접수 카드', ['gn', 'gns'], 'home')
            expect_back('back1: 접수 카드 닫힘(바로출동 유지)', ['gn'], 'home')
            step('  └ 카드 닫힘·바로출동 유지', ev("()=>({gn: !!(window.__goNow && window.__goNow.open), sheet: document.getElementById('gnSheet') ? !document.getElementById('gnSheet').hidden : null})") == {'gn': True, 'sheet': False})
            expect_back('back2: 바로출동 닫힘 → 홈', [], 'home')
            step('  └ 바로출동 닫힘', ev("()=>!!(window.__goNow && window.__goNow.open)") is False)
            expect_back('back3: 홈 유지', [], 'home')
        elif no == 9:
            ev("()=>window.__talk.togglePfFav('route')"); pg.wait_for_timeout(200)
            ev("()=>document.getElementById('favBtn').click()"); pg.wait_for_timeout(420)
            expect_state('홈 → [내 모음]★', ['g'], 'home', ev("()=>window.__talk.glassState.open === true && document.querySelectorAll('[data-favrun]').length >= 1"))
            ev("()=>{ var b=document.querySelector('[data-favrun]'); if (b) b.click(); }"); pg.wait_for_timeout(480)
            expect_state('찜 항목 실행(경로 지도)', ['g', 'view:route'], 'route')
            expect_back('back1: 뷰 닫힘 → 내 모음 복원', ['g'], 'home')
            step('  └ 내 모음(유리폴더) 복원', ev("()=>window.__talk.glassState.open === true") is True)
            expect_back('back2: 내 모음 닫힘 → 홈', [], 'home')
            expect_back('back3: 홈 유지', [], 'home')
        elif no == 10:
            for call, nm, flag in [
                ("window.__talk.signupOpen('customer')", '가입(내 차 정보)', "window.__talkSignupOpen === ''"),
                ("window.__talk.openRegPanel()", '업체·고객 등록', "window.__talkRegOpen === ''"),
                ("window.__talk.openPhotoFolders()", '사진 폴더', "window.__talkPhotoFoldersOpen === false"),
                ("window.__talk.speedDialOpen(false)", '전화·비상콜', "window.__talkSpeedDialOpen === false"),
            ]:
                ev("()=>" + call); pg.wait_for_timeout(340)
                expect_state('홈 → ' + nm, ['signup' if 'signup' in call else ('reg' if 'RegPanel' in call else ('pfld' if 'PhotoFolders' in call else 'sd'))], 'home')
                expect_back('back1: ' + nm + ' 1겹 닫힘 → 홈', [], 'home')
                step('  └ 닫힘 확인(' + nm + ')', ev("()=>" + flag) is True)
                expect_back('back2: 홈 유지', [], 'home')
        elif no == 11:
            ev("()=>document.querySelector('.tr-mqf[data-folder=\"2\"]').click()"); pg.wait_for_timeout(320)
            expect_state('홈 → 유리폴더[방송·정보]', ['a'], 'home')
            ev("()=>{ var b=Array.from(document.querySelectorAll('.tr-arc-item')).find(x=>x.getAttribute('aria-label')==='노래방'); b.click(); }"); pg.wait_for_timeout(3600)
            expect_state('노래방 열림(정품 모듈)', ['x:rkyo'], 'home', ev("()=>!!window.rkYtIsOpen && window.rkYtIsOpen()"))
            ev("()=>{ window.rkYt622.setTab('search'); }"); pg.wait_for_timeout(500)
            expect_state('검색/무대 위 겹(ks)', ['x:rkyo', 'ks'], 'home', ev("()=>!!(window.rkKaraokeLayerOpen && window.rkKaraokeLayerOpen())"))
            expect_back('back1: 무대 복귀(ks 만 닫힘)', ['x:rkyo'], 'home')
            step('  └ 무대 복귀·노래방 유지', ev("()=>({layer: !!(window.rkKaraokeLayerOpen && window.rkKaraokeLayerOpen()), open: window.rkYtIsOpen()})") == {'layer': False, 'open': True})
            expect_back('back2: 노래방 닫힘 → 홈', [], 'home')
            step('  └ 노래방 닫힘', ev("()=>window.rkYtIsOpen() === false") is True)
            expect_back('back3: 홈 유지', [], 'home')
        elif no == 12:
            # (a) 공개 전국관제
            ev("()=>window.__talk.openTalkBundle('pub','')"); pg.wait_for_timeout(3200)
            expect_state('홈 → 공개 전국관제(rkpb-root)', ['x:rkpb-root'], 'home', ev("()=>window.__talk.extState().indexOf('rkpb-root') >= 0"))
            expect_back('back1: 공개 전국관제 1겹 닫힘', [], 'home')
            step('  └ ext 비었음', ev("()=>window.__talk.extState().length === 0") is True)
            expect_back('back2: 홈 유지', [], 'home')
            # (b) 숏폼(rks)
            ev("()=>window.__talk.openTalkBundle('tv','shorts')"); pg.wait_for_timeout(3500)
            expect_state('홈 → 숏폼(rks)', ['x:rks'], 'home', ev("()=>!!(window.RKSHORTS736 && window.RKSHORTS736.state && window.RKSHORTS736.state().open)"))
            expect_back('back1: 숏폼 1겹 닫힘(스택 리셋 0)', [], 'home')
            expect_back('back2: 홈 유지', [], 'home')
            # (c) 4+1 CCTV 전체화면(rkCctvFs)
            ev("()=>window.__talk.openGenuineCctv('')"); pg.wait_for_timeout(3000)
            expect_state('홈 → 4+1 CCTV 시트', ['x:cctv-sheet'], 'home')
            ev("()=>{ var b=document.getElementById('cctv-full'); if (b) b.click(); }"); pg.wait_for_timeout(500)
            expect_state('4+1 전체화면(rkCctvFs)', ['x:cctv-sheet', 'x:cctv-fs'], 'home', ev("()=>!!document.querySelector('#cctv-player.rk-fs')"))
            expect_back('back1: 전체화면만 해제(시트 유지)', ['x:cctv-sheet'], 'home')
            step('  └ 전체화면 해제·시트 유지', ev("()=>({fs: !!document.querySelector('#cctv-player.rk-fs'), sheet: !document.getElementById('cctv-sheet').hidden})") == {'fs': False, 'sheet': True})
            expect_back('back2: 시트 닫힘 → 홈', [], 'home')
            expect_back('back3: 홈 유지', [], 'home')
            # (d) 홈 back 3연타 이탈 0
            ok3 = True; info = []
            for i in range(3):
                pg.go_back(); pg.wait_for_timeout(360)
                s = st(pg); info.append(s['path'] + '|' + s['view'] + '|' + str(s['depth']))
                if s['path'] != EXP_PATH or s['view'] != 'home' or s['depth'] != 0 or s.get('hs') != 1: ok3 = False
            step('홈에서 back 3연타: /talk.html · 홈 유지 · 이탈 0', ok3, ', '.join(info))
    except Exception as ex:
        steps.append({'label': 'EXCEPTION', 'ok': False, 'info': repr(ex)[:300]})
    ok_all = all(x['ok'] for x in steps) and not errs
    if errs: steps.append({'label': 'pageerror 0', 'ok': False, 'info': str(errs[:3])})
    ctx.close()
    return {'ok': ok_all, 'steps': steps}

# ══════════════════════════════════════════════════════════════════════════════
# B. UI 검증 (부채꼴 제목 · 경로지도 3종 · 멀티 보험사·휴게소 · 4+1 5종)
# ══════════════════════════════════════════════════════════════════════════════
def ui_checks(br, hnd):
    print('\n=== B. UI 검증 ===', flush=True)
    ctx, pg, errs = new_page(br, hnd=hnd)
    pg.touchscreen.tap(200, 520); pg.wait_for_timeout(140)
    ev = pg.evaluate
    R = {}
    # ── ② 부채꼴 카드 제목 ──
    ev("()=>window.__talk.setPfIdx(6)"); pg.wait_for_timeout(650)
    card = ev("()=>({t: (document.querySelector('.tr-pf-card.is-c .tr-pf-lb b')||{}).textContent, s: (document.querySelector('.tr-pf-card.is-c .tr-pf-lb span')||{}).textContent, c: (document.getElementById('pfCount')||{}).textContent})")
    check('② 부채꼴 카드(7/20) 제목 = 전국고속도로 국도 CCTV / 부제 = 내주변 위치기반 영상', card.get('t') == '전국고속도로 국도 CCTV' and card.get('s') == '내주변 위치기반 영상' and (card.get('c') or '').replace(' ', '') == '7/20', card)
    pg.screenshot(path=PREV + '/01_부채꼴_전국고속도로국도CCTV_제목_412x900.png')

    # ── ③ 경로 지도: 경로 검색(모의 OSRM) → 한글 지명 · 연한 유리 알약 · 고정모드 100% ──
    ev("()=>document.querySelector('[data-view=\"route\"]').click()"); pg.wait_for_timeout(420)
    ev("()=>window.__talk.handleUserText('매송IC에서 비봉까지')"); pg.wait_for_timeout(2600)
    rt = ev("()=>({R: (()=>{var r=window.__talk.state.route; return r?{o:r.o&&r.o.name,d:r.d&&r.d.name,km:r.km,min:r.min,n:(r.coords||[]).length}:null;})(), coord: (document.getElementById('routeCoordTx')||{}).textContent, dcoord: (document.getElementById('routeCoord')||{}).getAttribute('data-coord'), mc: window.__talkMapCoord})")
    check('③ 경로 검색(매송IC→비봉 8.0km) 상태.route 생성', rt.get('R') and rt['R']['o'] == '매송IC' and rt['R']['km'] == 8.0, rt.get('R'))
    check('③ 좌표 알약 = 한글 지명(숫자 좌표 아님)', bool(rt.get('coord')) and bool(re.search(r'[가-힣]', rt.get('coord'))) and not re.search(r'\d+\.\d{4}', rt.get('coord')), rt.get('coord'))
    mc = rt.get('mc') or {}
    exp_dc = '%.4f, %.4f' % (mc.get('lat', 0), mc.get('lng', 0)) if mc.get('lat') else ''
    check('③ 알약 탭 복사용 좌표 데이터 유지(data-coord · __talkMapCoord)', bool(exp_dc) and rt.get('dcoord') == exp_dc and abs(mc.get('lat', 0) - 37.2611) < 0.02 and abs(mc.get('lng', 0) - 126.8932) < 0.02, {'dcoord': rt.get('dcoord'), 'mc': mc})
    pst = ev("()=>{ var c=getComputedStyle(document.querySelector('.tr-rb-chip')); var l=getComputedStyle(document.querySelector('#routeLinks a')); return {bg:c.backgroundColor, bd:c.borderColor, bf:c.backdropFilter, lbg:l.backgroundColor}; }")
    check('③ 하단 알약 연한 반투명 유리(rgba .29 + 흰 테두리 .55)', pst.get('bg') == 'rgba(15, 23, 42, 0.29)' and pst.get('bd') == 'rgba(255, 255, 255, 0.55)' and pst.get('lbg') == 'rgba(15, 23, 42, 0.29)', pst)
    # 고정(pin) 모드 100% 폭
    ev("()=>{ var b=document.querySelector('.tr-gz[data-gz=\"pin\"]'); if (b) b.click(); }"); pg.wait_for_timeout(2800)
    pin = ev("()=>({cls: document.getElementById('talkRoot').className, film: window.__talkFilm, vw: innerWidth, view: (()=>{var r=document.querySelector('.tr-view-route').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.width)];})(), map: (()=>{var r=document.querySelector('#routeMap').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.width), Math.round(r.height)];})(), shrink: document.querySelector('.tr-view-route').classList.contains('x'), mode: window.__talk.state.mode, pin: window.__talk.state.pin})")
    check('③ • 고정 모드: 가로 100% 꽉 채움(tr-film-shrink 0 · 지도 폭 ≥ 92% 화면폭)', (not pin['film'].get('shrink')) and pin['film'].get('route') is True and pin['view'][1] == pin['vw'] and pin['map'][1] >= int(pin['vw'] * 0.92), pin)
    check('③ 고정 모드 pin 상태 유지', pin.get('pin') is True or pin.get('mode') == 'expanded', {'mode': pin.get('mode'), 'pin': pin.get('pin')})
    pg.screenshot(path=PREV + '/02_경로지도_고정모드100_연한유리_한글주소_412x900.png')
    ev("()=>document.getElementById('routeCoord').click()"); pg.wait_for_timeout(500)
    cp = ev("()=>window.__talkMapCoordCopied || ''")
    check('③ 알약 탭 → 좌표 복사 동작(탭 시 좌표 복사 기능 유지)', bool(re.match(r'^37\.\d{5}, 126\.\d{5}$', cp or '')), cp)
    # 홈으로 복귀(스택 정리)
    ev("()=>window.__talk.openView('home',{raw:''})"); pg.wait_for_timeout(400)

    # ── ④ 멀티 모니터 «보험사·휴게소» ──
    ev("()=>window.__talk.openView('multi',{raw:''})"); pg.wait_for_timeout(350)
    ev("()=>window.__talk.openMulti(3,['route','cctv','life'],{})"); pg.wait_for_timeout(650)
    life = ev("()=>({tile: !!document.querySelector('.tr-mm-life'), txt: (document.querySelector('.tr-mm-life')||{}).innerText || '', glass: !!document.querySelector('.tr-mm-life-glass'), bg: !!document.querySelector('.tr-mm-life-bg'), old: document.body.innerText.indexOf('톡 하면 열려요') >= 0, stack: window.__talkRkStack().keys})")
    check('④ 멀티 «보험사·휴게소» 칸: 빈 안내문 제거 + AR 투명 유리 글(보험사 번호·휴게소)', life.get('tile') and life.get('glass') and life.get('bg') and (not life.get('old')) and '1588-5114' in life.get('txt', '') and '1566-8000' in life.get('txt', '') and ('졸음쉼터' in life.get('txt', '') or '휴게소' in life.get('txt', '')), (life.get('txt') or '')[:200])
    pg.screenshot(path=PREV + '/03_멀티모니터_보험사휴게소_AR투명글_412x900.png')
    box = ev("()=>{ var t=document.querySelector('.tr-mm-tile[data-kind=\"life\"]'); if(!t) return null; var r=t.getBoundingClientRect(); return {x:r.x+r.width/2, y:r.y+r.height/2}; }")
    if box: pg.touchscreen.tap(box['x'], box['y'])
    pg.wait_for_timeout(500)
    lpg = ev("()=>({open: !!(document.getElementById('mmLifeSheet') && !document.getElementById('mmLifeSheet').hidden), tel: document.querySelectorAll('#mmLifeSheet a[href^=\"tel:\"]').length, rest: document.querySelectorAll('#mmLifeSheet .tr-mmlife-restrow').length, stack: window.__talkRkStack().keys, head: (document.querySelector('#mmLifeSheet .tr-mmlife-ttl b')||{}).textContent})")
    check('④ 톡 → «보험사·휴게소» 전체 페이지(보험사 16 + 원터치 4 · 휴게소 목록) · 스택 [view:multi, life]', lpg.get('open') and lpg.get('tel') == 20 and lpg.get('rest', 0) >= 5 and lpg.get('head') == '🏪 보험사 · 휴게소' and lpg.get('stack', [])[-1:] == ['life'], {'tel': lpg.get('tel'), 'rest': lpg.get('rest'), 'stack': lpg.get('stack')})
    back(pg)
    lpb = ev("()=>({open: !!(document.getElementById('mmLifeSheet') && !document.getElementById('mmLifeSheet').hidden), view: window.__talk.state.view, stack: window.__talkRkStack().keys})")
    check('④ 뒤로가기 1번 = 보험사·휴게소 닫힘 → 멀티로 역순 복귀', (not lpb.get('open')) and lpb.get('view') == 'multi' and lpb.get('stack') == ['view:multi'], lpb)
    R['life_box'] = box
    # route 상태 복원(4+1 지도 노선 검증용)
    ev("()=>{ var r = window.__talk.state.route; }")

    # ── ⑤ 도로 CCTV 4+1: 경로 바 · [노선만] · [경로 검색] · 메인 자동교체 · +화면 · 대기칸 미리보기 ──
    # 경로를 다시 잡지 않았다면(스택 정리 시 유지됨) route 가 남아 있음 — 확인
    has_route = ev("()=>!!window.__talk.state.route")
    if not has_route:
        ev("()=>window.__talk.openView('route',{raw:''})"); pg.wait_for_timeout(300)
        ev("()=>window.__talk.handleUserText('매송IC에서 비봉까지')"); pg.wait_for_timeout(2500)
        ev("()=>window.__talk.openView('home',{raw:''})"); pg.wait_for_timeout(300)
    ev("()=>window.__talk.openGenuineCctv('')"); pg.wait_for_timeout(3000)
    s0 = ev("()=>({sheet: !document.getElementById('cctv-sheet').hidden, bar: window.__rkCctv815fapi.routeBar(), layer: window.__rkCmapRouteLayer, pin: window.__rkCmapPinMode, ro: !!document.getElementById('rk815fRouteOnly'), roInTabs: !!(document.querySelector('#cctv-roadtabs #rk815fRouteOnly')), btns: Array.from(document.querySelectorAll('#cctv-roadtabs button')).map(b=>b.id||b.getAttribute('data-road')), stack: window.__talkRkStack().keys})")
    check('⑤-4 하단 지도 이중 겸용: 경로 노선 선 기본 표시(state.route 있으면 자동)', s0.get('layer', {}).get('on') is True and s0.get('layer', {}).get('pts', 0) >= 2 and s0.get('pin', {}).get('route') is True, {'layer': s0.get('layer'), 'pin': s0.get('pin')})
    check('⑤-4 노선 주변(1.8km) CCTV 핀만 표시(8곳 중 6곳 — 먼 2곳 제외)', s0.get('pin', {}).get('shown') == 6 and s0.get('pin', {}).get('total') == 8, s0.get('pin'))
    check('⑤-4 경로 바: [이 지역 CCTV 더 보기] 바로 아래 · 윗줄 출발→경유→도착 · 총 km', s0.get('bar', {}).get('shown') is True and s0.get('bar', {}).get('text') == '매송IC → 비봉 · 총 8.0km (약 8분)' and s0.get('bar', {}).get('on') is True, s0.get('bar'))
    check('⑤-4 [노선만] 토글: 로드탭(전체·고속도로·국도) 옆에 추가', s0.get('ro') and s0.get('roInTabs') and 'all' in s0.get('btns', []) and 'rk815fRouteOnly' in s0.get('btns', []), s0.get('btns'))
    st0 = ev("()=>{ var b=document.getElementById('rk815fRouteOnly'); var c=getComputedStyle(b); var d=getComputedStyle(b.querySelector('.rk815f-dot')); return {bg:c.backgroundColor, bd:c.borderColor, dot:d.backgroundColor, ds:d.boxShadow, cls:b.className}; }")
    ev("()=>document.getElementById('rk815fRouteOnly').click()"); pg.wait_for_timeout(650)
    s1 = ev("()=>({attr: document.getElementById('cctv-map').getAttribute('data-routeonly'), pin: window.__rkCmapPinMode, layer: window.__rkCmapRouteLayer, cls: document.getElementById('rk815fRouteOnly').className, dot: getComputedStyle(document.querySelector('#rk815fRouteOnly .rk815f-dot')).backgroundColor, ds: getComputedStyle(document.querySelector('#rk815fRouteOnly .rk815f-dot')).boxShadow})")
    check('⑤-4 [노선만] 톡 → CCTV 핀 숨김(0) · 노선 선 유지 · 다른 포인트 색(앰버) + 활성 시 형광 점', s1.get('attr') == '1' and s1.get('pin', {}).get('shown') == 0 and s1.get('layer', {}).get('on') is True and 'on' in (s1.get('cls') or '') and s1.get('dot') == 'rgb(253, 224, 71)' and ('253, 224, 71' in (s1.get('ds') or '')) and '254, 243, 199' in (st0.get('bg') or ''), {'before': st0, 'after': s1})
    # 스크린샷 05: 노선만 ON 상태(노선 선만 + 핀 숨김) → 다시 토글 전에 한 번 더 확인
    ev("()=>document.getElementById('rk815fRouteOnly').click()"); pg.wait_for_timeout(650)
    s2 = ev("()=>({attr: document.getElementById('cctv-map').getAttribute('data-routeonly'), pin: window.__rkCmapPinMode, layer: window.__rkCmapRouteLayer})")
    check('⑤-4 [노선만] 다시 톡 → 노선 주변 핀 복귀(6곳)', s2.get('attr') == '0' and s2.get('pin', {}).get('shown') == 6 and s2.get('layer', {}).get('on') is True, s2)
    # [경로 검색] 버튼
    bs = ev("()=>{ var b=document.getElementById('rk815fRbSearch'); var r=b.getBoundingClientRect(); return {x:r.x+r.width/2, y:r.y+r.height/2, txt:b.innerText.trim(), y0:r.top, more: (()=>{var m=document.getElementById('cctv-more'); var mr=m.getBoundingClientRect(); return Math.round(mr.bottom);})()}; }")
    ev("()=>document.getElementById('rk815fRbSearch').click()"); pg.wait_for_timeout(900)
    sr = ev("()=>({sheet: !document.getElementById('cctv-sheet').hidden, sr: window.__rk815fRouteSearch, active: document.activeElement && document.activeElement.id, stack: window.__talkRkStack().keys})")
    check('⑤-4 [경로 검색] 톡 → 자막/채팅 입력창 즉시 열림(#textInput focus) + CCTV 시트 닫힘', (not sr.get('sheet')) and sr.get('sr', {}).get('found') is True and sr.get('sr', {}).get('active') is True and sr.get('active') == 'textInput' and 'x:cctv-sheet' not in sr.get('stack', []), sr)
    # 다시 4+1 열기 → 메인 자동교체(죽은 0번 → 살아 있는 1번 CCTV) 대기
    ev("()=>window.__talk.openGenuineCctv('')"); pg.wait_for_timeout(2600)
    sw = None
    for _ in range(16):
        pg.wait_for_timeout(700)
        sw = ev("()=>({sel: window.rkCctv.sel && window.rkCctv.sel.name, watch: window.__rk815fCctvWatch || null, still: (()=>{var s=document.getElementById('cctv-still'); return s?{w:s.naturalWidth, src:s.getAttribute('src')}:null;})(), stateHidden: document.getElementById('cctv-state') ? document.getElementById('cctv-state').hidden : null})")
        if sw.get('watch') and sw.get('sel') == sw['watch']['to']: break
    check('⑤-1 메인 스트림 실패 → 바로 아래 살아 있는 1번 CCTV(부곡1교)로 자동 교체', bool(sw.get('watch')) and sw.get('watch', {}).get('via') == 'room1' and sw.get('sel') == '[서해안선] 부곡1교' and sw.get('still', {}).get('w', 0) > 0, sw)
    check('⑤-1 교체 후 상태 안내 해제(검은 에러 창 방치 0)', sw.get('stateHidden') is True, sw.get('stateHidden'))
    # [+ 화면 추가] → 6칸(4채널 라이브 + 2칸 미리보기 대기)
    ev("()=>{ var b=document.getElementById('rk814-add'); b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); }"); pg.wait_for_timeout(60)
    pr = ev("()=>({press: document.getElementById('rk814-add').classList.contains('is-pressing')})")
    ev("()=>{ var b=document.getElementById('rk814-add'); b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})); b.click(); }"); pg.wait_for_timeout(4200)
    add = ev("()=>({room: window.rkRoomState(), wait: document.querySelectorAll('#cctv-room .rkc-rt.is-wait').length, waitPrev: document.querySelectorAll('#cctv-room .rkc-rt.is-wait .rkc-rt-prev, #cctv-room .rkc-rt.is-wait .rkc-rt-img').length, live: document.querySelectorAll('#cctv-room .rkc-rt.is-live').length})")
    check('⑤-3 [+ 화면 추가] 누름 피드백(눌림 스케일 클래스) + 실제 6칸 동작', pr.get('press') is True and add.get('room', {}).get('count') == 6, {'press': pr.get('press'), 'count': add.get('room', {}).get('count')})
    check('⑤-2 4·5·6번 대기 칸: 4채널 라이브 + 대기 2칸은 검은 칸 대신 미리보기/썸네일', add.get('live') == 4 and add.get('wait') == 2 and add.get('waitPrev', 0) >= 2, {'live': add.get('live'), 'wait': add.get('wait'), 'waitPrev': add.get('waitPrev')})
    # [+화면] 하단 버튼 눌림 반응
    ev("()=>{ var b=document.getElementById('cnvb-add'); b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); }"); pg.wait_for_timeout(60)
    pr2 = ev("()=>({press: document.getElementById('cnvb-add').classList.contains('is-pressing'), ic: (()=>{var e=document.querySelector('#cnvb-add .cnvb-ic'); return e?getComputedStyle(e).transform:'';})()})")
    ev("()=>{ var b=document.getElementById('cnvb-add'); b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})); }")
    check('⑤-3 [+화면] 하단 버튼 즉각 눌림 반응(is-pressing + 아이콘 scale)', pr2.get('press') is True and pr2.get('ic', '').startswith('matrix'), pr2)
    # 05 미리보기 캡처(노선만 켠 화면)
    ev("()=>{ if (document.getElementById('rk815fRouteOnly').getAttribute('aria-pressed') === 'false') document.getElementById('rk815fRouteOnly').click(); }"); pg.wait_for_timeout(700)
    pg.screenshot(path=PREV + '/05_도로CCTV_하단지도_핀+경로이중_투명탭_412x900.png')
    ev("()=>{ if (document.getElementById('rk815fRouteOnly').getAttribute('aria-pressed') === 'true') document.getElementById('rk815fRouteOnly').click(); }"); pg.wait_for_timeout(700)
    pg.screenshot(path=PREV + '/04_도로CCTV_4+1_자동교체_화면추가_412x900.png')
    check('pageerror 0 (UI 세션)', len(errs) == 0, errs[:3])
    ctx.close()
    R['pageerrs'] = errs[:3]
    return R

# ══════════════════════════════════════════════════════════════════════════════
# C. 4규격 레이아웃(글·탭 겹침/넘침 0건)
# ══════════════════════════════════════════════════════════════════════════════
LAY_JS = """(groups) => {
  const vw = window.innerWidth, out = { vw: vw, scrollW: document.documentElement.scrollWidth, overflow: [], overlap: [], clip: [] };
  const collect = (sel) => {
    const a = [];
    document.querySelectorAll(sel).forEach((e, i) => {
      const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return;
      const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return;
      a.push({ i: i, x: r.left, y: r.top, w: r.width, h: r.height, right: r.right, bottom: r.bottom, sw: e.scrollWidth, cw: e.clientWidth, txt: (e.innerText || '').slice(0, 24) });
    });
    return a;
  };
  groups.forEach((g) => {
    const a = collect(g.sel);
    a.forEach((b) => {
      if (b.x < -1 || b.right > vw + 1) out.overflow.push({ sel: g.sel, txt: b.txt, x: Math.round(b.x), right: Math.round(b.right) });
      if (g.nowrap && b.sw > b.cw + 1) out.clip.push({ sel: g.sel, txt: b.txt, sw: b.sw, cw: b.cw });
    });
    if (g.noOverlap) return;
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) {
      const A = a[i], B = a[j];
      const ox = Math.min(A.right, B.right) - Math.max(A.x, B.x), oy = Math.min(A.bottom, B.bottom) - Math.max(A.y, B.y);
      if (ox > 2 && oy > 2) out.overlap.push({ sel: g.sel, a: A.txt, b: B.txt, ox: Math.round(ox), oy: Math.round(oy) });
    }
  });
  return out;
}"""

def layout_checks(br, hnd):
    print('\n=== C. 4규격 레이아웃(360×780 · 412×900 · 674×841 · 841×674) ===', flush=True)
    VPS = [(360, 780), (412, 900), (674, 841), (841, 674)]
    res = {}
    all_ok = True
    for (w, h) in VPS:
        ctx, pg, errs = new_page(br, w=w, h=h, hnd=hnd)
        ev = pg.evaluate
        pg.touchscreen.tap(w // 2, int(h * 0.58)); pg.wait_for_timeout(120)
        issues = {}
        # 1) 홈 부채꼴 카드(전국고속도로 국도 CCTV)
        ev("()=>window.__talk.setPfIdx(6)"); pg.wait_for_timeout(600)
        o = ev(LAY_JS, [{'sel': '.tr-pf-card.is-c .tr-pf-lb b'}, {'sel': '.tr-pf-card.is-c .tr-pf-lb span'}, {'sel': '.tr-pf-card.is-c .tr-pf-lb em'}, {'sel': '.tr-pf-card.is-c .tr-pf-tap'}])
        issues['home'] = {'overflow': o['overflow'], 'overlap': o['overlap'], 'clip': o['clip'], 'scrollW': o['scrollW']}
        # 2) 경로 지도(검색+고정)
        ev("()=>document.querySelector('[data-view=\"route\"]').click()"); pg.wait_for_timeout(350)
        ev("()=>window.__talk.handleUserText('매송IC에서 비봉까지')"); pg.wait_for_timeout(2400)
        ev("()=>{ var b=document.querySelector('.tr-gz[data-gz=\"pin\"]'); if (b) b.click(); }"); pg.wait_for_timeout(800)
        o = ev(LAY_JS, [{'sel': '.tr-rb-chip'}, {'sel': '#routeMap .tr-map-tag'}, {'sel': '.tr-map-pin', 'noOverlap': True}])
        stp = ev("()=>({vw: innerWidth, view: (()=>{var r=document.querySelector('.tr-view-route').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.width)];})(), map: (()=>{var r=document.querySelector('#routeMap').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.width)];})()})")
        issues['route'] = {'overflow': o['overflow'], 'overlap': o['overlap'], 'clip': o['clip'], 'scrollW': o['scrollW'], 'view': stp['view'], 'map': stp['map'], 'vw': stp['vw'], 'full': (stp['view'][1] == stp['vw'] and stp['map'][1] >= int(stp['vw'] * 0.9))}
        # 3) 멀티(보험사·휴게소 칸) + 전체 페이지
        ev("()=>window.__talk.openView('multi',{raw:''})"); pg.wait_for_timeout(300)
        ev("()=>window.__talk.openMulti(3,['route','cctv','life'],{})"); pg.wait_for_timeout(600)
        o = ev(LAY_JS, [{'sel': '.tr-mm-life-hd > *'}, {'sel': '.tr-mm-life-l span'}, {'sel': '.tr-mm-life-r'}, {'sel': '.tr-mm-life'}, {'sel': '.tr-mm-tile'}])
        issues['multi'] = {'overflow': o['overflow'], 'overlap': o['overlap'], 'clip': o['clip'], 'scrollW': o['scrollW']}
        box = ev("()=>{ var t=document.querySelector('.tr-mm-tile[data-kind=\"life\"]'); if(!t) return null; var r=t.getBoundingClientRect(); return {x:r.x+r.width/2, y:r.y+r.height/2}; }")
        if box: pg.touchscreen.tap(box['x'], box['y'])
        pg.wait_for_timeout(450)
        o = ev(LAY_JS, [{'sel': '.tr-mmlife-tel', 'nowrap': True}, {'sel': '.tr-mmlife-restrow b', 'nowrap': True}, {'sel': '.tr-mmlife-hd'}, {'sel': '.tr-mmlife-sect'}])
        issues['life'] = {'overflow': o['overflow'], 'overlap': o['overlap'], 'clip': o['clip'], 'scrollW': o['scrollW']}
        back(pg, 400)
        # 4) 4+1 CCTV(경로 바 · 노선만 · 대기칸)
        ev("()=>window.__talk.openGenuineCctv('')"); pg.wait_for_timeout(2900)
        ev("()=>{ var b=document.getElementById('rk814-add'); if (b) b.click(); }"); pg.wait_for_timeout(1300)
        o = ev(LAY_JS, [{'sel': '#rk815fRbTxt', 'nowrap': False}, {'sel': '#rk815fRbSearch', 'nowrap': True}, {'sel': '#rk815fRbNote', 'nowrap': False}, {'sel': '#cctv-roadtabs button', 'nowrap': True}, {'sel': '#rk814-cctvtools button', 'nowrap': True}, {'sel': '#cctv-bnav button', 'nowrap': True}, {'sel': '#cctv-room .rkc-rt'}])
        rb = ev("()=>({txt: (()=>{var e=document.getElementById('rk815fRbTxt'); return e?{sw:e.scrollWidth, cw:e.clientWidth}:null;})(), moreBottom: (()=>{var m=document.getElementById('cctv-more'); return m?Math.round(m.getBoundingClientRect().bottom):null;})(), barTop: (()=>{var b=document.getElementById('rk815fRouteBar'); return b?Math.round(b.getBoundingClientRect().top):null;})(), barBottom: (()=>{var b=document.getElementById('rk815fRouteBar'); return b?Math.round(b.getBoundingClientRect().bottom):null;})(), bnavTop: (()=>{var n=document.getElementById('cctv-bnav'); return n?Math.round(n.getBoundingClientRect().top):null;})(), bnavBottom: (()=>{var n=document.getElementById('cctv-bnav'); return n?Math.round(n.getBoundingClientRect().bottom):null;})(), mapBottom: (()=>{var m=document.getElementById('cctv-map'); var r=m.getBoundingClientRect(); return Math.round(r.bottom);})()})")
        issues['cctv'] = {'overflow': o['overflow'], 'overlap': o['overlap'], 'clip': o['clip'], 'scrollW': o['scrollW'], 'rb': rb}
        res['%dx%d' % (w, h)] = issues
        okv = (not o['overflow']) and (not o['overlap']) and (not issues['cctv']['overflow']) and issues['route']['full']
        # 넘침(overflow/overlap) 0건 확인
        bad = []
        for k, v in issues.items():
            if v['overflow']: bad.append(k + ':overflow=' + json.dumps(v['overflow'], ensure_ascii=False))
            if v['overlap']: bad.append(k + ':overlap=' + json.dumps(v['overlap'], ensure_ascii=False))
        rb_c = issues['cctv']['rb']
        bar_ok = (rb_c['barTop'] >= rb_c['moreBottom'] - 2) and (rb_c['barBottom'] <= rb_c['bnavTop'] + 1) and (rb_c['txt'] and rb_c['txt']['sw'] <= rb_c['txt']['cw'] + 1)
        cctv_ok = (not issues['cctv']['overflow']) and (not issues['cctv']['overlap']) and (issues['cctv']['scrollW'] <= w + 1) and bar_ok
        full_ok = issues['route']['full']
        life_ok = (not issues['life']['overflow']) and (not issues['life']['overlap'])
        multi_ok = (not issues['multi']['overflow']) and (not issues['multi']['overlap'])
        home_ok = (not issues['home']['overflow']) and (not issues['home']['overlap'])
        route_ok = (not issues['route']['overflow']) and (not issues['route']['overlap']) and full_ok
        vok = home_ok and route_ok and multi_ok and life_ok and cctv_ok
        all_ok = all_ok and vok
        # 글 잘림(넘침) — nowrap 그룹 clip 수 기록(0 이어야 함)
        clips = {k: v['clip'] for k, v in issues.items() if v.get('clip')}
        check('%dx%d 글·탭 겹침/넘침 0건' % (w, h), vok and not clips, {'bad': bad, 'clips': clips, 'cctv_rb': rb, 'route_full': issues['route']['full'], 'errs': errs[:2]})
        ctx.close()
    return all_ok, res

# ══════════════════════════════════════════════════════════════════════════════
# D. 06 요약 이미지(결과표) + 결과 json
# ══════════════════════════════════════════════════════════════════════════════
def summary_shot(br, sc_rows, lay_summary):
    html = ['<!doctype html><meta charset="utf-8"><style>body{font-family:"Noto Sans KR",sans-serif;background:#f8fbff;margin:0;padding:14px 16px;width:412px;box-sizing:border-box}'
            'h1{font-size:16px;margin:0 0 3px;color:#0b2540}p.sub{font-size:10px;color:#4b7a9e;margin:0 0 10px;font-weight:700}'
            '.r{display:flex;gap:6px;align-items:flex-start;padding:6px 8px;border-radius:10px;margin-bottom:4px;background:#fff;border:1px solid #dbeafe}'
            '.n{flex:0 0 20px;height:20px;border-radius:50%;background:#0ea5e9;color:#fff;font-size:10.5px;font-weight:900;display:flex;align-items:center;justify-content:center}'
            '.t{flex:1 1 auto;min-width:0}.t b{display:block;font-size:10.8px;color:#0b2540;font-weight:900;line-height:1.25}'
            '.t span{display:block;font-size:8.6px;color:#4b7a9e;font-weight:700;line-height:1.35;word-break:break-all}'
            '.ok{flex:0 0 auto;font-size:9.5px;font-weight:900;color:#047857;background:#d1fae5;border-radius:999px;padding:1px 6px}'
            '.bad{flex:0 0 auto;font-size:9.5px;font-weight:900;color:#b91c1c;background:#fee2e2;border-radius:999px;padding:1px 6px}'
            '.lay{margin-top:8px;padding:7px 9px;border-radius:10px;background:#e0f2fe;border:1px solid #bae6fd;font-size:9.2px;color:#0b3a5c;font-weight:800;line-height:1.45}'
            '</style><h1>🧪 v815f 뒤로가기 역순 12시나리오 결과표</h1><p class="sub">page.go_back() 실측 · 412×900 · ' + ('실서버 LIVE' if LIVE else '배포 보류(미리보기 검수 대기)') + '</p>']
    for r in sc_rows:
        sub = ' · '.join(('%s %s' % ('✓' if s['ok'] else '✗', s['label'])) for s in r['steps'][:6])
        html.append('<div class="r"><div class="n">%d</div><div class="t"><b>%s</b><span>%s</span></div><div class="%s">%s</div></div>' % (r['no'], r['name'], sub, 'ok' if r['ok'] else 'bad', 'PASS' if r['ok'] else 'FAIL'))
    html.append('<div class="lay">📐 4규격(360×780·412×900·674×841·841×674) 글·탭 겹침/넘침: %s</div>' % ('0건 ✓' if lay_summary else '오류 있음 ✗'))
    ctx = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=1)
    pg = ctx.new_page(); pg.set_content('\n'.join(html)); pg.wait_for_timeout(200)
    pg.screenshot(path=PREV + '/06_역순스택_12시나리오_결과표_412x900.png', full_page=True)
    ctx.close()

SC_NAMES = {1: '유리폴더[출동·CCTV] → 반원 아크 → 경로 지도 (2겹 · 아크 복원)', 2: '칩[경로 지도] → 하단[전국 관제] (경로 지도 복원)', 3: '칩[경로 지도] → 하단[도로 CCTV] (경로 지도 복원)',
            4: '표준 요금표 → 탭[구난동의서] → 확장 → 미리보기 (4겹 역순)', 5: '구난동의서 → 서명 패드 (패드만 닫힘)',
            6: '칩[도로 CCTV](4+1 시트 포함) → 1칸 확대 → 다른 카드(교체)', 7: '유리폴더[만능·서류] → 만능 카메라', 8: '바로출동 → 증상 칩 → 접수 카드',
            9: '내 모음★ → 찜 항목 실행', 10: '가입 · 업체등록 · 사진폴더 · 단축번호 (각 1겹)', 11: '유리폴더[방송·정보] → 노래방 → 검색(ks)', 12: '공개 전국관제 · 숏폼 · 4+1 전체화면 + 홈 back 3연타'}

def main():
    only = sys.argv[1] if len(sys.argv) > 1 else 'all'
    httpd = None
    if not LIVE:
        httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    print('URL', URL, 'LIVE' if LIVE else 'LOCAL', flush=True)
    stt = {}
    hnd = make_h(stt)
    out = {'version': 'v815f', 'at': time.strftime('%Y-%m-%d %H:%M KST'), 'mode': 'LIVE' if LIVE else 'LOCAL(배포 보류)', 'scenarios': [], 'ui': {}, 'layout': {}}
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
        try:
            if only in ('all', 'static'):
                static_checks()
            if only in ('all', 'sc'):
                print('\n=== D. 뒤로가기 역순 12시나리오 (page.go_back) ===', flush=True)
                for no in range(1, 13):
                    r = run_scenario(br, hnd, no)
                    print(('  PASS ' if r['ok'] else '  FAIL ') + '시나리오 %d — %s' % (no, SC_NAMES[no]), flush=True)
                    for s in r['steps']:
                        print('       ' + ('✓ ' if s['ok'] else '✗ ') + s['label'] + ('' if s['ok'] else ' — ' + s['info']), flush=True)
                    rows.append({'no': no, 'name': SC_NAMES[no], 'result': 'PASS' if r['ok'] else 'FAIL'})
                    out['scenarios'].append({'no': no, 'name': SC_NAMES[no], 'ok': r['ok'], 'steps': r['steps']})
                    if not r['ok']: fails.append('시나리오 %d' % no)
                npass = sum(1 for x in out['scenarios'] if x['ok'])
                check('뒤로가기 역순 12/12 PASS', npass == 12, '%d/12' % npass)
            if only in ('all', 'ui'):
                out['ui'] = ui_checks(br, hnd)
            if only in ('all', 'lay', 'shot'):
                lok, lres = layout_checks(br, hnd)
                out['layout'] = lres
                check('4규격(360×780·412×900·674×841·841×674) 글·탭 겹침/넘침 0건', lok)
            if only in ('all', 'shot'):
                if len(out['scenarios']) == 12:
                    summary_shot(br, out['scenarios'], out.get('layout') and all((not v['home']['overflow'] and not v['home']['overlap'] and not v['route']['overflow'] and not v['route']['overlap'] and not v['multi']['overflow'] and not v['multi']['overlap'] and not v['life']['overflow'] and not v['life']['overlap'] and not v['cctv']['overflow'] and not v['cctv']['overlap']) for v in out['layout'].values()))
                for fn in ['01_부채꼴_전국고속도로국도CCTV_제목_412x900.png', '02_경로지도_고정모드100_연한유리_한글주소_412x900.png', '03_멀티모니터_보험사휴게소_AR투명글_412x900.png', '04_도로CCTV_4+1_자동교체_화면추가_412x900.png', '05_도로CCTV_하단지도_핀+경로이중_투명탭_412x900.png', '06_역순스택_12시나리오_결과표_412x900.png']:
                    fp = PREV + '/' + fn
                    check('미리보기 캡처 존재: ' + fn, os.path.exists(fp) and os.path.getsize(fp) > 12000, os.path.getsize(fp) if os.path.exists(fp) else 'missing')
            # ══════════════════════ LIVE CDN sha256 + 실서버 대표 캡처 ══════════════════════
            if LIVE and only in ('all', 'shot'):
                def _sha(u):
                    req = urllib.request.Request(u + '?cb=%d' % int(time.time()), headers={'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'})
                    data = urllib.request.urlopen(req, timeout=40).read()
                    if u.endswith('.html'):
                        data = re.sub(rb'<script[^>]*static\.cloudflareinsights\.com[^>]*>\s*</script>\s*', b'', data)
                    return hashlib.sha256(data).hexdigest()
                def _sha_local(pp):
                    return hashlib.sha256(open(os.path.join(ROOT, pp), 'rb').read()).hexdigest()
                files = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/talk-mode.css',
                         'assets/rk-cctv-v815f.js', 'assets/rk-cctv-v815f.css',
                         'assets/boot/m73327.js', 'assets/rk-cctv-fix-v787.js', 'assets/rk-cctv-v783.js',
                         'assets/rk-cctv-v813.js', 'assets/rk-room-v773.js']
                hres = {}; hsha = {}
                for fp in files:
                    try:
                        live_h = _sha(LIVE_BASE + fp); loc_h = _sha_local(fp)
                        hres[fp] = (live_h == loc_h); hsha[fp] = {'local': loc_h, 'live': live_h}
                    except Exception as ex:
                        hres[fp] = 'err:' + str(ex)[:60]
                check('LIVE CDN sha256 100%% 일치(로컬 = 실서버): %d개 프론트 파일 전부' % len(files), all(x is True for x in hres.values()), hres)
                print('  CDN_SHA256 ' + json.dumps(hsha, ensure_ascii=False), flush=True)
                for fn in ['01_부채꼴_전국고속도로국도CCTV_제목_412x900.png', '02_경로지도_고정모드100_연한유리_한글주소_412x900.png', '03_멀티모니터_보험사휴게소_AR투명글_412x900.png', '04_도로CCTV_4+1_자동교체_화면추가_412x900.png', '05_도로CCTV_하단지도_핀+경로이중_투명탭_412x900.png', '06_역순스택_12시나리오_결과표_412x900.png']:
                    lp = SHOTS + '/live_' + fn
                    try:
                        if os.path.exists(PREV + '/' + fn): shutil.copyfile(PREV + '/' + fn, lp)
                    except Exception as exC:
                        print('  live capture copy err', exC, flush=True)
                    check('LIVE 실서버 대표 캡처: live_' + fn, os.path.exists(lp) and os.path.getsize(lp) > 12000, os.path.getsize(lp) if os.path.exists(lp) else 'missing')
        finally:
            try: br.close()
            except Exception: pass
    out['fails'] = fails
    out['pass'] = (len(fails) == 0)
    rpath = SHOTS + ('/result_v815f_live.json' if LIVE else '/result_v815f.json')
    with open(rpath, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print('\n=== v815f 결과: %s · FAILS(%d) %s ===' % ('ALL PASS' if not fails else 'FAIL', len(fails), fails), flush=True)
    print('RESULT_JSON ' + rpath, flush=True)
    try:
        if httpd: httpd.shutdown()
    except Exception: pass
    sys.exit(0 if not fails else 1)

if __name__ == '__main__':
    main()
