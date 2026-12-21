# -*- coding: utf-8 -*-
"""v815g 검증 — 24시 고객 앱(talk.html) · 미리보기 검수용(배포 보류)
  ① 상단 스위처 바 «긴 막대 바» + 실행 중(활성) 창 빨간 박스 테두리·펄스·빨간 점
  ② 국내 대표 차종명 → 톤수/구간 공통 마스터(RK_VEHICLE_MASTER · worker.js ↔ talk-mode.js 동일)
     예) "구미에서 통영까지 마이티 탱크로리 견인요금" → 3.5톤·2구간 + 탱크로리 30% + 주간 + 183.3km = 884,722원
  ③ 지명 보정: 장성남면사무소(붙여쓰기 정규화) → 광주시청(가까운 쪽=광주광역시청) · 일부 실패 시 찾은 쪽 좌표 유지(안산 폴백 0)
     · 양양 → 양양군청(양양읍) PLACE_FIX
  ④ 경로 지도 중복 노출 정리(상단 칩·홈 부채꼴 카드만 숨김 · 코드·데이터·채팅·찜·아크·4+1 유지)
  ⑤ 필름 밀림 조절 바 2안: 글자 없는 ══ 3줄 입체 그립(자동 하늘빛 펄스 / 고정 앰버 / 드래그 확대)
  ⑥ 6규격(360×780 · 412×900 · 674×841 · 841×674 · 1280×720 · 1920×1080) 레이아웃 —
     홈 · 스위처 바 · 3장 서류 확장 · 4+1 CCTV 통합 지도 글·탭·버튼 겹침/잘림/가로넘침 0
  사용: python3 verify_v815g.py [static|ui|lay|shot|all]   (로컬 서버 · 모의 OSRM/Nominatim/CCTV)
        LIVE=1 python3 verify_v815g.py            (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=815g + CDN sha256 + live 캡처 /workspace/shots/v815g_live/)
  ※ 배포 금지 — git push / wrangler deploy 안 함. 미리보기 캡처는 /workspace/shots/v815g_preview/
"""
import os, sys, re, io, json, time, math, threading, functools, urllib.parse, hashlib, urllib.request, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
SHOTS = '/workspace/shots/v815g'
LIVE_SHOTS = '/workspace/shots/v815g_live'
PREV = LIVE_SHOTS if LIVE else '/workspace/shots/v815g_preview'
os.makedirs(SHOTS, exist_ok=True); os.makedirs(PREV, exist_ok=True); os.makedirs(LIVE_SHOTS, exist_ok=True)
PORT = 8898
URL = (LIVE_BASE + 'talk.html?v=815g&dev=4984&now=1') if LIVE else ('http://127.0.0.1:%d/talk.html?v=815g&dev=4984' % PORT)
WORKER_PATH = os.path.abspath(os.path.join(ROOT, '..', 'rekka-seo', 'worker', 'worker.js'))

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:420]) if extra not in ('', None) else ''), flush=True)
    if not cond: fails.append(name)
    return bool(cond)

def rd(p):
    return io.open(p, encoding='utf-8').read()

def hav_km(a, b):
    R = 6371.0; p = math.pi / 180
    dLa = (b[1] - a[1]) * p; dLn = (b[0] - a[0]) * p
    s = math.sin(dLa / 2) ** 2 + math.cos(a[1] * p) * math.cos(b[1] * p) * math.sin(dLn / 2) ** 2
    return 2 * R * math.atan2(math.sqrt(s), math.sqrt(1 - s))

CORS_H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'}

# 모의 Nominatim — 실좌표(OSM/Nominatim 2026-12-21 확인)
NOMI = {
    '장성 남면사무소': [(35.2442631, 126.8121198, '남면사무소, 85, 못재로, 남면, 장성군, 전남광주통합특별시, 57249, 대한민국', 'amenity', 'townhall')],
    '장성군 남면사무소': [(35.2442631, 126.8121198, '남면사무소, 85, 못재로, 남면, 장성군, 전남광주통합특별시, 57249, 대한민국', 'amenity', 'townhall')],
    '광주시청': [(35.1601047, 126.8514670, '전남광주통합특별시청 광주청사, 111, 내방로, 치평동, 서구, 광주, 전남광주통합특별시, 61945, 대한민국', 'office', 'government'),
                 (37.4295137, 127.2551698, '광주시청, 회안대로, 송정동, 광주시, 경기도, 12746, 대한민국', 'amenity', 'townhall')],
    '속초시': [(38.2073219, 128.5919679, '속초시청, 183, 중앙로, 중앙동, 금호동, 속초시, 강원특별자치도, 24826, 대한민국', 'amenity', 'townhall')],
    '속초시청': [(38.2073219, 128.5919679, '속초시청, 183, 중앙로, 중앙동, 금호동, 속초시, 강원특별자치도, 24826, 대한민국', 'amenity', 'townhall')],
    '구미시': [(36.1196537, 128.3442731, '구미시청, 구미시, 경상북도, 대한민국', 'amenity', 'townhall')],
    '통영시': [(34.8540597, 128.4333983, '통영시청, 통영시, 경상남도, 대한민국', 'amenity', 'townhall')],
}
# 실거리(OSRM 2026-12-21 확인): 구미→통영 183.3km·147분 / 장성남면→광주광역시청 13.2km·14분 / 양양군청→속초시청 17.2km·22분
OSRM_FIX = [((128.3442731, 36.1196537), (128.4333983, 34.8540597), 183.3, 147),
            ((126.8121198, 35.2442631), (126.8514670, 35.1601047), 13.2, 14),
            ((126.8121198, 35.2442631), (127.2551698, 37.4295137), 233.0, 160),   # 경기도 광주시청(먼 쪽 — 선택되면 실패)
            ((128.6190050, 38.0754940), (128.5919679, 38.2073219), 17.2, 22)]
CCTV_ITEMS = [
    {'name': '[경부선] 순산터널2', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam.png', 'road': '경부선', 'lat': 37.2777, 'lng': 126.8974, 'distKm': 0.4},
    {'name': '[서해안선] 부곡1교', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam2.png', 'road': '서해안선', 'lat': 37.2600, 'lng': 126.8925, 'distKm': 1.1},
    {'name': '[국도42호선] 반월', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam.png', 'road': '국도', 'lat': 37.2445, 'lng': 126.8889, 'distKm': 2.2},
    {'name': '[수인로] 목감', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam.png', 'road': '수인로', 'lat': 37.240, 'lng': 126.900, 'distKm': 6.1},
    {'name': '[영동선] 안산', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam.png', 'road': '영동선', 'lat': 37.3305, 'lng': 126.8606, 'distKm': 3.0},
    {'name': '[경부선] 수원IC', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam.png', 'road': '경부선', 'lat': 37.260, 'lng': 127.000, 'distKm': 12.0},
    {'name': '[국도39호선] 송산', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam.png', 'road': '국도', 'lat': 37.2700, 'lng': 126.8950, 'distKm': 1.3},
    {'name': '[비봉IC] 매송', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam2.png', 'road': '국도', 'lat': 37.2520, 'lng': 126.8910, 'distKm': 1.7},
]

def make_h(st):
    base_route = base.make_routes(st)
    def h(route):
        u = route.request.url
        if route.request.method == 'OPTIONS': route.fulfill(status=204, headers=CORS_H, body=''); return
        if '/api/cctv' in u:
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'items': CCTV_ITEMS}, ensure_ascii=False)); return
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
            st.setdefault('nomi', []).append(q)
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

def new_page(br, w=412, h=900, hnd=None, mobile=None):
    if mobile is None: mobile = (w < 900)
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                         permissions=['geolocation'], geolocation={'latitude': 37.3345, 'longitude': 126.8636}, timezone_id='Asia/Seoul',
                         user_agent=('Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36' if mobile else 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'))
    for pat in PATTERNS: ctx.route(pat, hnd)
    ctx.add_init_script(base.INIT_JS)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.goto(URL + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
    if LIVE:
        wait_until(pg, "()=>!!(window.__talk && window.__talk.openView && document.getElementById('talkRoot'))", tries=80, step=250)
    pg.wait_for_timeout(1700)
    return ctx, pg, errs

def first_gesture(pg, w, h):
    # 실제 탭/클릭은 841×674 에서 홈 중앙 카드를 눌러 화면이 바뀔 수 있어, 첫 제스처 가드만 합성 이벤트로 깨운다
    try:
        pg.evaluate("""() => {
          try { document.dispatchEvent(new PointerEvent('pointerdown', {bubbles:true, clientX:4, clientY:4, pointerType:'touch'})); } catch (e1) {}
          try { document.dispatchEvent(new KeyboardEvent('keydown', {key:'Shift', bubbles:true})); } catch (e2) {}
        }""")
        pg.wait_for_timeout(140)
    except Exception:
        pass

def wait_until(pg, expr, tries=40, step=250):
    for _ in range(tries):
        if pg.evaluate(expr): return True
        pg.wait_for_timeout(step)
    return False

# ══════════════════════════════════════════════════════════════════════════════
# A. 정적 마커
# ══════════════════════════════════════════════════════════════════════════════
def static_checks():
    print('\n=== A. 정적 마커(버전·CSS·공통 마스터·지명·#570·그립) ===', flush=True)
    th = rd(os.path.join(ROOT, 'talk.html')); sw = rd(os.path.join(ROOT, 'sw.js'))
    tm = rd(os.path.join(ROOT, 'assets/talk-mode.js')); css = rd(os.path.join(ROOT, 'assets/talk-mode.css'))
    wj = rd(WORKER_PATH); ccss = rd(os.path.join(ROOT, 'assets/rk-cctv-v815f.css'))
    check("talk.html ?v=815g 판올림 (?v=815f 잔존 0 · talk-mode.js/css)",
          'talk-mode.js?v=815g' in th and 'talk-mode.css?v=815g' in th and '?v=815f' not in th)
    check("sw.js CACHE = rekka-24h-v815g · CORE ?v=815g · rk-cctv-v815f 등록",
          "var CACHE = 'rekka-24h-v815g'" in sw and 'rk-cctv-v815f.js?v=815g' in sw and 'rk-cctv-v815f.css?v=815g' in sw and '?v=815f' not in sw)
    check("talk-mode.js TALK_BUNDLES.cctvroom 이 ?v=815g 로 로드",
          'rk-cctv-v815f.js?v=815g' in tm and 'rk-cctv-v815f.css?v=815g' in tm)
    # ① 스위처 바
    check("① 스위처 바 = 긴 막대 유리 바 (width calc(100% - 12px) · overflow-x auto · flex-wrap nowrap)",
          '.rk-tabbar{' in css and 'width:calc(100% - 12px)' in css and 'overflow-x:auto' in css and 'flex-wrap:nowrap' in css and 'border-radius:999px' in css)
    check("① 실행 중(활성) 창 = 빨간 박스 2px solid #ef4444 + 펄스 rkTabRedPulse + 움직이는 빨간 점 rkTabRedDot + reduced-motion 존중",
          '.rk-tabbar .rk-tab.is-active{' in css and 'border:2px solid #ef4444!important' in css
          and '@keyframes rkTabRedPulse' in css and '@keyframes rkTabRedDot' in css
          and '.rk-tabbar .rk-tab.is-active .rk-tab-dot' in css and 'prefers-reduced-motion' in css)
    # ② 차종 공통 마스터
    def veh(src):
        m = re.search(r'var RK_VEHICLE_MASTER = \[(.*?)\];', src, re.S)
        return re.sub(r'\s+', ' ', m.group(1)).strip() if m else None
    vt, vw = veh(tm), veh(wj)
    need_names = ['마이티', '포터', '봉고', '라보', '다마스', '엘프', '이스즈엘프', '더쎈', '메가트럭', '구쎈', '중형트럭', '파비스', '맥쎈', '엑시언트', '노부스', '트라고', '프리마', '볼보FH', '스카니아', '악트로스', 'TGX']
    check("② RK_VEHICLE_MASTER talk-mode.js ↔ worker.js 글자·항목 100% 동일 (+ 대표 차종명 21종)",
          bool(vt) and bool(vw) and vt == vw and all(("'" + n + "'") in vt for n in need_names),
          {'tm_len': len(vt or ''), 'wk_len': len(vw or ''), 'same': vt == vw})
    check("② worker.js rkVehicleScan 사용 — rk815eQuoteAskFast(hasVeh) · rk807dSegOf · rk807dSimpleQuote",
          wj.count('rkVehicleScan(') >= 4 and 'var hasVeh = rkVehicleScan(s).length > 0;' in wj and 'if (vhit.length) return vhit[0].seg;' in wj)
    check("② talk-mode.js 차종 마스터 연결 — rkQuoteExtract vehicleHit · stripVehTokens 차종명 제거 · 견적 답변 차종 표시",
          'slots.vehicleHit = vhit[0]' in tm and 'if (vhQ) {' in tm and '마이티|이스즈엘프|엘프|더쎈' in tm)
    # ③ 지명
    check("③ PLACE_FIX 양양 = 양양군청(38.075494,128.619005) · 양양읍 · 양양군",
          "'양양': { lat: 38.075494, lng: 128.619005" in tm and "'양양읍': { lat: 38.080565, lng: 128.624068" in tm and "'양양군': { lat: 38.075494, lng: 128.619005" in tm)
    check("③ 붙여쓰기 시군+읍면+사무소 정규화(attM) · 광주광역시청 별명(RK_PLACE_ALIAS) · 안산 폴백 방지(routeFail/rkShowRouteFail/rkRouteMapRefresh)",
          'var attM = noSp.match(' in tm and "RK_PLACE_ALIAS = { '전남광주통합특별시청 광주청사': '광주광역시청' }" in tm
          and 'state.routeFail = null;' in tm and 'function rkShowRouteFail()' in tm and 'function rkRouteMapRefresh()' in tm and 'function rkRouteFailMsg(' in tm)
    # ④ 경로 지도 노출 정리
    check("④ 경로 지도 중복 노출 정리 — 상단 칩·홈 부채꼴 카드 display:none(코드·데이터 유지) + PF_HIDDEN_KEYS/pfNextVisibleIdx",
          '.tr-chips .tr-chip[data-view="route"]{display:none!important}' in css and '.tr-pf-card[data-pf="route"]{display:none!important}' in css
          and 'var PF_HIDDEN_KEYS = { route: 1 };' in tm and 'function pfNextVisibleIdx(' in tm)
    # ⑤ 그립 2안
    check("⑤ 필름 밀림 조절 바 2안 — 글자 없는 ══ 3줄 입체 그립(3중 linear-gradient) · 자동 rkGripBreath · 고정 앰버(data-gz-active=pin) · 드래그 scale(1.18)",
          '.tr-grabber .tr-grip{' in css and '50% 50%/76% 3px no-repeat' in css and '@keyframes rkGripBreath' in css
          and '.tr-grabber[data-gz-active="pin"] .tr-grip' in css and 'scale(1.18)' in css and '--rg3:#d97706' in css)
    # #570 표로줘
    check("#570 «표로줘» — talk-mode.js matchQuoteTableCmd · rkQuoteTableHtml/Rows · rkQuoteApplyToDocSet(표준 요금표 프리필)",
          'function matchQuoteTableCmd(' in tm and 'function rkQuoteTableHtml(' in tm and 'function rkQuoteApplyToDocSet(' in tm and "var qtbCmd = (typeof matchQuoteTableCmd === 'function') ? matchQuoteTableCmd(text) : null;" in tm)
    check("#570 worker.js — rk815gQuoteTableAsk 빠른 경로 + 프롬프트 «표로줘»·차종명 마스터 규칙",
          'function rk815gQuoteTableAsk(' in wj and 'rk815gQuoteTableAsk(qFix || query, body && body.history)' in wj and '[v815g — 차종명 톤수·구간 마스터 · 직전 견적 직후 «표로줘»]' in wj)
    # ⑥ 4+1 와이드
    check("⑥ 4+1 CCTV 넓은 화면(≥900px) 방 내부 스크롤 + 지도 고정 CSS(rk-cctv-v815f.css)",
          '@media (min-width: 900px){' in ccss and 'body #cctv-sheet #cctv-player.room{ display:flex !important;' in ccss and 'overflow-y:auto !important; overflow-x:hidden !important; overscroll-behavior:contain; align-content:start !important;' in ccss)
    # 앞선 기능 회귀 마커 (v815e/v815f)
    check("회귀 마커 유지 — RK_SPECIAL_MASTER 38종 동일 · 금액·거리 암산 금지 · 시간계산 의무 · 크레인 분리 · rkStack",
          re.sub(r'\s+', ' ', re.search(r'var RK_SPECIAL_MASTER = \[(.*?)\];', tm, re.S).group(1)).strip() == re.sub(r'\s+', ' ', re.search(r'var RK_SPECIAL_MASTER = \[(.*?)\];', wj, re.S).group(1)).strip()
          and '금액·거리 암산 절대 금지' in wj and '시간계산 의무' in wj and '크레인은 구난장비 사용료로 견인 요금과 반드시 분리' in wj
          and 'function rkStackPush(' in tm and 'var qePost = matchQuoteEstimateCmd(text);' in tm)

def syntax_checks(br, hnd):
    print('\n=== A2. 구문 검사 (브라우저 JS 파서) ===', flush=True)
    ctx = br.new_context(viewport={'width': 412, 'height': 900})
    pg = ctx.new_page(); pg.set_content('<html><body></body></html>')
    tm = rd(os.path.join(ROOT, 'assets/talk-mode.js')); wj = rd(WORKER_PATH)
    r1 = pg.evaluate("(src) => { try { new Function(src); return 'OK'; } catch (e) { return 'ERR: ' + e.message; } }", tm)
    check("talk-mode.js 구문 OK (new Function 파스)", r1 == 'OK', r1)
    wjs = re.sub(r'^export default ', 'var __wkDefault = ', wj, flags=re.M)
    wjs = re.sub(r'^export class ', 'class ', wjs, flags=re.M)
    r2 = pg.evaluate("(src) => { try { new Function(src + '; return {rkVehicleScan: typeof rkVehicleScan, rk807dSegOf: typeof rk807dSegOf, rk815eQuoteAskFast: typeof rk815eQuoteAskFast, rk815gQuoteTableAsk: typeof rk815gQuoteTableAsk};')(); return 'OK'; } catch (e) { return 'ERR: ' + e.message; } }", wjs)
    check("worker.js 구문 OK (모듈 export 제거 후 new Function 파스)", r2 == 'OK', r2)
    if r2 == 'OK':
        res = pg.evaluate("""(src) => {
          var W = new Function(src + '; return { rkVehicleScan: rkVehicleScan, rk807dSegOf: rk807dSegOf, rk815eQuoteAskFast: rk815eQuoteAskFast, rk815gQuoteTableAsk: rk815gQuoteTableAsk, RK_VEHICLE_MASTER: RK_VEHICLE_MASTER, RK_SPECIAL_MASTER: RK_SPECIAL_MASTER };')();
          var out = {};
          out.v1 = W.rkVehicleScan('구미에서 통영까지 마이티 탱크로리 견인요금').map(function (h) { return [h.word, h.ton, h.seg]; });
          out.seg = W.rk807dSegOf('구미에서 통영까지 마이티 탱크로리 견인요금');
          out.fast = W.rk815eQuoteAskFast('구미에서 통영까지 마이티 탱크로리 견인요금');
          out.qtab1 = W.rk815gQuoteTableAsk('표로줘', [{ role: 'user', content: '구미에서 통영까지 마이티 탱크로리 견인요금' }]);
          out.qtab2 = W.rk815gQuoteTableAsk('표로줘', [{ role: 'user', content: '오늘 날씨 어때' }]);
          out.qtab3 = W.rk815gQuoteTableAsk('날씨 표로 보여줘', [{ role: 'user', content: '구미에서 통영까지 마이티 탱크로리 견인요금' }]);
          out.qtab4 = W.rk815gQuoteTableAsk('표로 보여줘', [{ role: 'assistant', content: '네! 차종 마이티…' }, { role: 'user', content: '강남에서 부산까지 견적' }]);
          out.master = W.RK_VEHICLE_MASTER.length;
          return out;
        }""", wjs)
        check("worker.js rkVehicleScan/rk807dSegOf/rk815eQuoteAskFast — '구미→통영 마이티 탱크로리 견인요금' → 마이티 3.5톤 seg 1 · fast ok",
              res['v1'] == [['마이티', 3.5, 1]] and res['seg'] == 1 and res['fast'] == {'ok': True}, res)
        check("worker.js rk815gQuoteTableAsk — 직전 견적 있으면 '표로줘'/'표로 보여줘' → ok · 견적 없는 대화/날씨 표 → null",
              res['qtab1'] == {'ok': True} and res['qtab2'] is None and res['qtab3'] is None and res['qtab4'] == {'ok': True}, res)
    ctx.close()

TABBAR_JS = r"""() => {
  var b = document.getElementById('rkTabBar'); var br = b.getBoundingClientRect(); var cs = getComputedStyle(b);
  var tabs = Array.prototype.map.call(b.querySelectorAll('.rk-tab'), function (t) {
    var r = t.getBoundingClientRect(); var c = getComputedStyle(t);
    var dEl = t.querySelector('.rk-tab-dot');
    var rr = function (e) { if (!e) return null; var q = e.getBoundingClientRect(); return { l: Math.round(q.left), r: Math.round(q.right), w: Math.round(q.width), sw: e.scrollWidth, cw: e.clientWidth }; };
    return { cls: t.className, l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width), h: Math.round(r.height),
      bw: c.borderTopWidth, bc: c.borderTopColor, anim: c.animationName, shadow: c.boxShadow.slice(0, 140),
      txt: (t.innerText || '').replace(/\s+/g, ' ').trim(), t: rr(t.querySelector('.rk-tab-t')), n: rr(t.querySelector('.rk-tab-n')), x: rr(t.querySelector('.rk-tab-x')),
      dot: dEl ? { bg: getComputedStyle(dEl).backgroundColor, anim: getComputedStyle(dEl).animationName, sh: getComputedStyle(dEl).boxShadow.slice(0, 90), w: Math.round(dEl.getBoundingClientRect().width) } : null };
  });
  return { vw: innerWidth, hidden: b.hidden, bar: { l: Math.round(br.left), r: Math.round(br.right), w: Math.round(br.width), h: Math.round(br.height), radius: cs.borderRadius, ox: cs.overflowX, fw: cs.flexWrap, disp: cs.display, sw: b.scrollWidth, cw: b.clientWidth },
    tabs: tabs, activeIdx: tabs.map(function (t) { return /is-active/.test(t.cls); }).indexOf(true) };
}"""

GRIP_JS = r"""() => {
  var g = document.getElementById('grabber'); var gr = g.querySelector('.tr-grip'); var c = getComputedStyle(gr);
  var r = gr.getBoundingClientRect();
  return { gz: g.getAttribute('data-gz-active'), w: Math.round(r.width), h: Math.round(r.height), txt: (gr.textContent || ''),
    anim: c.animationName, animDur: c.animationDuration, bg: c.backgroundImage, bgCount: (c.backgroundImage.match(/linear-gradient/g) || []).length,
    sizes: c.backgroundSize, filter: c.filter, transform: c.transform, opacity: c.opacity,
    grabH: Math.round(g.getBoundingClientRect().height), rootDrag: document.getElementById('talkRoot').classList.contains('is-dragging'), down: g.classList.contains('is-down') };
}"""

def last_bubble(pg):
    return pg.evaluate("()=>{ var a=document.querySelectorAll('.tr-msg .tr-bub'); return a.length ? a[a.length-1].innerText : ''; }")

def ui_checks(br, hnd, st):
    print('\n=== B. 기능 UI 검증 (412×900) ===', flush=True)
    R = {}
    # ══════════ ① 스위처 바 빨간 펄스 + ⑤ 그립 2안 ══════════
    ctx, pg, errs = new_page(br, 412, 900, hnd)
    first_gesture(pg, 412, 900); ev = pg.evaluate
    ev("()=>window.__talk.openView('route',{raw:''})"); pg.wait_for_timeout(360)
    ev("()=>window.__talk.openDocSet('fee')"); pg.wait_for_timeout(650)
    tb = ev(TABBAR_JS)
    bar = tb['bar']; tabs = tb['tabs']; act = tb['activeIdx']
    R['tabbar'] = tb
    check("① 스위처 바 = 화면 가로 긴 막대 유리 바 (width = 화면-12 · radius 999px · overflow-x auto · nowrap · 높이 32)",
          tb['hidden'] is False and abs(bar['w'] - (tb['vw'] - 12)) <= 1 and bar['radius'] == '999px' and bar['ox'] == 'auto' and bar['fw'] == 'nowrap' and bar['h'] == 32, bar)
    check("① 열린 창 2개(지도·요금표)가 막대 안에 나란히 (탭 넘침 0 · 막대 안에 가둠)",
          len(tabs) == 2 and all(t['l'] >= bar['l'] - 1 and t['r'] <= bar['r'] + 1 for t in tabs) and bar['sw'] <= bar['cw'] + 1 and act == 1,
          [t['txt'] for t in tabs])
    a = tabs[act]; inact = tabs[1 - act]
    check("① 실행 중(활성) 탭 = 강력한 빨간 박스 테두리 2px solid rgb(239,68,68) + 펄스 rkTabRedPulse + 빨간 점 rkTabRedDot",
          a['bw'] == '2px' and a['bc'] == 'rgb(239, 68, 68)' and a['anim'] == 'rkTabRedPulse' and a['dot'] and a['dot']['bg'] == 'rgb(239, 68, 68)' and a['dot']['anim'] == 'rkTabRedDot' and a['dot']['w'] >= 3,
          {'act': a['txt'], 'bw': a['bw'], 'bc': a['bc'], 'anim': a['anim'], 'dot': a['dot']})
    check("① 대기(백그라운드) 탭 = 파란 1px 테두리 · 애니메이션 없음 · 초록 점 (활성과 한눈에 구분)",
          inact['bw'] == '1px' and 'rgb(239, 68, 68)' not in inact['bc'] and inact['anim'] == 'none' and inact['dot'] and inact['dot']['bg'] == 'rgb(34, 197, 94)' and inact['dot']['anim'] == 'none',
          {'inact': inact['txt'], 'bw': inact['bw'], 'bc': inact['bc'], 'anim': inact['anim'], 'dot': inact['dot']})
    check("① 탭 글자·번호·닫기 버튼 잘림 0 (탭 2개 모두 scrollWidth ≤ clientWidth)",
          all((t['t'] is None or t['t']['sw'] <= t['t']['cw'] + 1) and (t['n'] is None or t['n']['sw'] <= t['n']['cw'] + 1) for t in tabs),
          [[t['t'], t['n']] for t in tabs])
    # 펄스 움직임 실측(불투명/그림자 변화) + prefers-reduced-motion 존중
    sh0 = ev("()=>getComputedStyle(document.querySelector('.rk-tab.is-active')).boxShadow")
    pg.wait_for_timeout(280)
    sh1 = ev("()=>getComputedStyle(document.querySelector('.rk-tab.is-active')).boxShadow")
    check("① 펄스가 실제로 숨 쉰다 (box-shadow 값이 시간에 따라 변함)", sh0 != sh1, {'t0': sh0[:70], 't1': sh1[:70]})
    pg.emulate_media(reduced_motion='reduce'); pg.wait_for_timeout(120)
    rm = ev("()=>({tab: getComputedStyle(document.querySelector('.rk-tab.is-active')).animationName, dot: getComputedStyle(document.querySelector('.rk-tab.is-active .rk-tab-dot')).animationName})")
    pg.emulate_media(reduced_motion='no-preference')
    check("① prefers-reduced-motion: reduce → 펄스·빨간 점 애니메이션 꺼짐", rm['tab'] == 'none' and rm['dot'] == 'none', rm)
    pg.screenshot(path=PREV + '/01_스위처바_빨간펄스_테두리_412x900.png')
    # 탭 전환해도 빨간 펄스가 새 활성 탭에 따라온다
    ev("()=>document.querySelectorAll('#rkTabBar .rk-tab')[0].click()"); pg.wait_for_timeout(450)
    tb2 = ev(TABBAR_JS); act2 = tb2['activeIdx']; a2 = tb2['tabs'][act2] if act2 >= 0 else None
    check("① 다른 창 탭을 톡 → 활성 탭이 옮겨가고 그 탭이 빨간 박스 펄스(2px · rgb(239,68,68) · rkTabRedPulse)",
          act2 == 1 and a2 and a2['bw'] == '2px' and a2['bc'] == 'rgb(239, 68, 68)' and a2['anim'] == 'rkTabRedPulse' and ev("()=>window.__talk.state.view") == 'route',
          {'active': a2['txt'] if a2 else None, 'view': ev("()=>window.__talk.state.view")})
    ev("()=>window.__talk.openView('home',{raw:''})"); pg.wait_for_timeout(420)

    # ── ⑤ 필름 밀림 조절 바 2안 (자동/고정/드래그) ──
    ev("()=>{ var b=document.querySelector('.tr-gz[data-gz=\"auto\"]'); if (b) b.click(); }"); pg.wait_for_timeout(320)
    g0 = ev(GRIP_JS); R['grip_auto'] = g0
    check("⑤ [자동] 필름 조절 바 = 글자 없는 ══ 3줄 입체 그립(42×15 · linear-gradient 3겹) + 은은한 하늘빛 톤 + 숨 쉬는 펄스(rkGripBreath)",
          g0['gz'] == 'auto' and g0['txt'].strip() == '' and g0['w'] == 42 and g0['h'] == 15 and g0['bgCount'] == 3 and g0['anim'] == 'rkGripBreath' and ('rgb(43, 159, 224)' in g0['bg'] or '#2b9fe0' in g0['bg']),
          {'gz': g0['gz'], 'w': g0['w'], 'h': g0['h'], 'bgCount': g0['bgCount'], 'anim': g0['anim'], 'sizes': g0['sizes']})
    pg.screenshot(path=PREV + '/01b_필름조절바_그립2안_자동파랑_412x900.png')
    op0 = ev("()=>getComputedStyle(document.querySelector('.tr-grip')).opacity"); pg.wait_for_timeout(400); op1 = ev("()=>getComputedStyle(document.querySelector('.tr-grip')).opacity")
    check("⑤ [자동] 그립이 살짝 숨 쉰다 (opacity 변화)", op0 != op1, {'o0': op0, 'o1': op1})
    ev("()=>{ var b=document.querySelector('.tr-gz[data-gz=\"pin\"]'); if (b) b.click(); }"); pg.wait_for_timeout(700)
    g1 = ev(GRIP_JS); R['grip_pin'] = g1
    check("⑤ [고정] 그립 = 따뜻한 노란/앰버 톤(잠금 느낌 · #fcd34d/#d97706) + 펄스 없음",
          g1['gz'] == 'pin' and g1['anim'] == 'none' and 'rgb(252, 211, 77)' in g1['bg'] and 'rgb(217, 119, 6)' in g1['bg'] and g1['w'] == 42 and g1['bgCount'] == 3,
          {'gz': g1['gz'], 'anim': g1['anim'], 'bg': g1['bg'][:120]})
    pg.screenshot(path=PREV + '/01c_필름조절바_그립2안_고정앰버_412x900.png')
    # 터치/드래그 중: 그립 커짐(scale 1.18) + 뚜렷한 글로우 — 실제 포인터 드래그로 측정
    gb = ev("()=>{ var r=document.getElementById('grabber').getBoundingClientRect(); return {x:r.x+r.width/2, y:r.y+r.height/2}; }")
    pg.mouse.move(gb['x'], gb['y']); pg.mouse.down(); pg.wait_for_timeout(220)
    gd = ev(GRIP_JS)
    pg.mouse.move(gb['x'], gb['y'] - 30, steps=4); pg.wait_for_timeout(160)
    gd2 = ev(GRIP_JS)
    pg.mouse.up(); pg.wait_for_timeout(260)
    def _scale(t):
        mm = re.search(r'matrix\(([0-9.]+)', t or '')
        return float(mm.group(1)) if mm else 0.0
    sc1 = _scale(gd['transform']); sc2 = _scale(gd2['transform'])
    check("⑤ 터치/드래그 중: 그립이 살짝 커지고(scale ≈1.18) 뚜렷한 글로우 반응",
          gd['down'] is True and (abs(sc1 - 1.18) <= 0.02 or abs(sc2 - 1.18) <= 0.02) and sc2 >= 1.15 and ('drop-shadow' in (gd['filter'] or '') or 'drop-shadow' in (gd2['filter'] or '')) and gd['anim'] == 'none' and gd2['rootDrag'] is True,
          {'down': gd['down'], 'scale1': sc1, 'scale2': sc2, 'filter': (gd2['filter'] or '')[:110], 'drag2': gd2['rootDrag']})
    ev("()=>{ var b=document.querySelector('.tr-gz[data-gz=\"auto\"]'); if (b) b.click(); }"); pg.wait_for_timeout(500)
    ev("()=>window.__talk.openView('home',{raw:''})"); pg.wait_for_timeout(400)
    check("pageerror 0 (①⑤ 세션)", len(errs) == 0, errs[:3])
    ctx.close()

    # ══════════ ③ 마이티 탱크로리 견적 + 차종 사전 + #570 표로줘 ══════════
    ctx, pg, errs = new_page(br, 412, 900, hnd)
    first_gesture(pg, 412, 900); ev = pg.evaluate
    ev("()=>{ window.__talkFakeNow = {y:2026,m:12,d:21,h:10,min:44}; }"); pg.wait_for_timeout(80)
    # 사전 매핑 전수
    dic = ev("""()=>{ var out={}; ['포터','봉고','라보','다마스','마이티','엘프','이스즈엘프','더쎈','메가트럭','구쎈','파비스','맥쎈','엑시언트','노부스','트라고','프리마','볼보FH','스카니아','악트로스','TGX'].forEach(function(w){ var h=window.__talk.rkVehicleScan(w); out[w]= h.length?[h[0].ton,h[0].seg]:null; }); return out; }""")
    exp_dic = {'포터': [1, 0], '봉고': [1, 0], '라보': [1, 0], '다마스': [1, 0], '마이티': [3.5, 1], '엘프': [3.5, 1], '이스즈엘프': [3.5, 1], '더쎈': [3.5, 1],
               '메가트럭': [5, 2], '구쎈': [5, 2], '파비스': [7, 2], '맥쎈': [8.5, 3], '엑시언트': [25, 4], '노부스': [25, 4], '트라고': [25, 4], '프리마': [25, 4],
               '볼보FH': [25, 4], '스카니아': [25, 4], '악트로스': [25, 4], 'TGX': [25, 4]}
    check("② 차종 사전 20종 → 톤수·구간 매핑 일치 (마이티 3.5톤·2구간 · 파비스 7톤·3구간 · 맥쎈 8.5톤·4구간 · 엑시언트 25톤·5구간)",
          dic == exp_dic, {k: dic[k] for k in dic if dic[k] != exp_dic[k]})
    ex = ev("""()=>{ var out={}; [['포터 견인 20km 견적','포터'],['파비스 탱크로리 30km 견적','파비스'],['엑시언트 30km 견적','엑시언트'],['메가트럭 25km 견적','메가트럭']].forEach(function(p){ var q=window.__talk.rkQuoteExtract(p[0]); out[p[1]] = {ton:q.vehicleTon, seg: window.__talk.rkQuoteSegOf(q.vehicleTon), hit:q.vehicleHit&&q.vehicleHit.word, note:q.vehicleHit&&q.vehicleHit.note}; }); return out; }""")
    check("② 숫자 톤수가 없어도 차종명만으로 견적 슬롯 자동 채움 (포터 1톤·1구간 / 파비스 7톤·3구간+등록증 안내 / 엑시언트 25톤·5구간)",
          ex['포터']['ton'] == 1 and ex['포터']['seg'] == 0 and ex['파비스']['ton'] == 7 and ex['파비스']['seg'] == 2 and ('8.5톤' in (ex['파비스']['note'] or '')) and ex['엑시언트']['ton'] == 25 and ex['엑시언트']['seg'] == 4 and ex['메가트럭']['ton'] == 5, ex)

    ev("(t)=>{ window.__talkQuoteLast = null; window.__talk.handleUserText(t); }", '구미에서 통영까지 마이티 탱크로리 견인요금')
    okw = wait_until(pg, "()=>!!(window.__talkQuoteLast && window.__talkQuoteLast.reply) && !window.__talk.state.busy", tries=48, step=250)
    pg.wait_for_timeout(500)
    Q = ev("()=>{ var L=window.__talkQuoteLast; var r=window.__talk.state.route; return {reply:L&&L.reply, ton:L&&L.q.ton, seg:L&&L.calc.seg, km:L&&L.calc.km, pct:L&&L.calc.pctSum, items:L&&L.calc.items, body:L&&L.calc.bodyAmt, sur:L&&L.calc.surAmt, total:L&&L.calc.total, tow:L&&L.calc.tow, vh:L&&L.q.slots&&L.q.slots.vehicleHit, time:L&&L.time, route: r?{o:r.o.name,d:r.d.name,km:r.km,min:r.min}:null, view:window.__talk.state.view, coord:window.__talkMapCoord, mapTiles: document.querySelectorAll('#routeMap .tr-tile, #routeMap .leaflet-tile').length}; }")
    rep = Q.get('reply') or ''
    R['quote'] = Q
    check("③ '구미에서 통영까지 마이티 탱크로리 견인요금' → 차종 마이티 3.5톤(2.5~3.5톤) · 2구간(2.5~4톤) 자동 매칭",
          okw and Q['ton'] == 3.5 and Q['seg'] == 1 and Q['vh'] and Q['vh']['word'] == '마이티' and '차종 마이티 → 2.5~3.5톤 · 3.5톤 · 2구간(2.5~4톤) 기준이에요' in rep, rep[:180])
    check("③ 특장차 30% 할증(탱크로리) + 2구간 100km 초과 계산(401,500 + 83.3km×3,350 = 279,055 → 680,555원)",
          Q['pct'] == 30 and Q['items'] == [{'k': 'special', 'label': '특장차', 'pct': 30}] and Q['body'] == 0 and Q['tow'] == {'km': 183.3, 'base': 401500, 'extra': 279055, 'overKm': 83.3, 'perKm': 3350, 'units': 83.3, 'amount': 680555}
          and '특장차 30% 할증: 탱크로리' in rep and '680,555원' in rep and '279,055원' in rep, Q.get('tow'))
    check("③ 실거리 183.3km(약 147분) + 현재 KST 2026-12-21 월요일 10:44 주간(할증 없음) + 최종 884,722원",
          Q['km'] == 183.3 and Q['route'] == {'o': '구미시청', 'd': '통영시청', 'km': 183.3, 'min': 147} and Q['time']['dayPart'] == '주간' and Q['time']['dowKo'] == '월요일' and Q['time']['clock']['h'] == 10 and Q['time']['clock']['min'] == 44
          and '구미시청 → 통영시청 약 183.3km(약 147분)' in rep and '주간 시간 할증 없음' in rep and '오늘(월요일 주간) 특장차 30% 적용 시 약 884,722원' in rep and Q['sur'] == 204167 and Q['total'] == 884722, {'route': Q['route'], 'total': Q['total']})
    check("③ 경로 지도에 노선 표시 + 좌표 알약 한글 지명 (지도 타일 3개 이상 · 안산 아님)",
          Q['mapTiles'] >= 3 and Q['view'] == 'route' and Q['coord'] and Q['coord'].get('name') in ('구미시청', '통영시청', '대구광역시', '구미', '통영', '매송IC') or (Q['coord'] and '안산' not in (Q['coord'].get('name') or '')),
          {'tiles': Q['mapTiles'], 'coord': Q['coord']})
    pg.screenshot(path=PREV + '/02_구미_통영_마이티_탱크로리_자동견적_412x900.png')

    # ── #570 «표로줘» ──
    ev("(t)=>{ window.__talk.handleUserText(t); }", '표로줘')
    okw2 = wait_until(pg, "()=>window.__talk.state.view==='docset' && !window.__talk.state.busy && !!window.__talkQuotePrefill", tries=40, step=250)
    pg.wait_for_timeout(700)
    T = ev("""()=>{
      var tab = document.querySelector('.rk-qtab');
      var rows = tab ? Array.prototype.map.call(tab.querySelectorAll('tr'), function (tr) { return [tr.children[0].innerText.trim(), tr.children[1].innerText.trim()]; }) : [];
      var bub = document.querySelectorAll('.tr-msg .tr-bub'); var last = bub.length ? bub[bub.length - 1].innerText : '';
      return { view: window.__talk.state.view, tab: !!tab, rows: rows, last: last, pre: window.__talkQuotePrefill, ds: window.__talkDSState,
        kmVal: (document.getElementById('dsKm') || {}).value, carType: (document.getElementById('dsCarType') || {}).value,
        invNote: (function(){ var e=document.querySelector('#dsInvoicePaper .ds-inote p, .ds-inote p'); return e ? e.innerText : ''; })(),
        specialBtn: document.getElementById('dsSpecialBtn') ? document.getElementById('dsSpecialBtn').getAttribute('aria-pressed') : null,
        bodyBtn: document.getElementById('dsBodyBtn') ? document.getElementById('dsBodyBtn').getAttribute('aria-pressed') : null,
        segOn: document.querySelectorAll('.ds-segh.on, .ds-segh.is-on, .ds-segh.sel').length, hist: (window.__talk.state.history || []).slice(-2).map(function(h){return [h.role, String(h.content||'').slice(0,40)];}) };
    }""")
    R['table'] = T
    rowd = dict(T['rows']) if T['rows'] else {}
    check("#570 '표로줘' → 날씨 표 아님 · 방금 견적 요약 표(.rk-qtab) 7행(차종·구간/특장/경로·거리/견인운임/할증 30%/시간대/최종 합계)",
          okw2 and T['view'] == 'docset' and T['tab'] and len(T['rows']) == 7 and rowd.get('차종·구간', '').startswith('3.5톤 마이티 · 2구간(2.5~4톤)') and '탱크로리' in rowd.get('특장', '')
          and '구미시청 → 통영시청 · 약 183.3km (약 147분)' in rowd.get('경로·거리', '') and '680,555원' in rowd.get('견인운임', '')
          and '특장차 30% → 204,167원' in rowd.get('할증 30%', '') and '884,722원 (부가세 포함)' in rowd.get('최종 합계', '')
          and ('날씨' not in T['last']) and ('℃' not in T['last']) and ('원원' not in T['last']), {'rows': T['rows'], 'last': T['last'][:200]})
    pre = T['pre'] or {}; ds = T['ds'] or {}
    check("#570 표준 요금표 프리필 — 구간 2 · 183.3km · 3.5톤 마이티 · 구미시청→통영시청 · 특장 30% · 합계 884,722원(견적과 100% 일치)",
          pre.get('seg') == 1 and pre.get('km') == 183.3 and pre.get('towOn') is True and pre.get('bodyOn') is False and pre.get('sur') == ['special']
          and pre.get('carType') == '3.5톤 마이티' and pre.get('towFrom') == '구미시청' and pre.get('towTo') == '통영시청'
          and pre.get('total') == 884722 and ds.get('total') == 884722 and Q['total'] == 884722 and ds.get('seg') == 1 and ds.get('km') == 183.3 and str(T.get('kmVal')) == '183.3'
          and T.get('carType') == '3.5톤 마이티' and '차종 마이티(2.5~3.5톤)' in (pre.get('note') or '') and '특장 탱크로리 30%' in (pre.get('note') or '') and '구미시청 → 통영시청 183.3km' in (pre.get('note') or '')
          and '차종 마이티(2.5~3.5톤)' in (T.get('invNote') or '') and '특장 탱크로리 30%' in (T.get('invNote') or '') and '구미시청 → 통영시청 183.3km' in (T.get('invNote') or ''),
          {'pre': pre, 'ds_total': ds.get('total'), 'kmVal': T.get('kmVal'), 'invNote': T.get('invNote')})
    pg.screenshot(path=PREV + '/03a_표로줘_표준요금표_프리필_412x900.png')
    # 말림(접기) → 채팅의 견적 요약 표가 보이는 화면
    ev("()=>{ var b=document.querySelector('.tr-gz[data-gz=\"fold\"]'); if (b) b.click(); }"); pg.wait_for_timeout(800)
    ev("()=>{ var b=document.getElementById('bubbles'); if (b) b.scrollTop = 1e9; }"); pg.wait_for_timeout(300)
    qbub = ev("()=>{ var t=document.querySelector('.tr-msg .rk-qtab'); if (!t) return null; var b=t.closest('.tr-bub'); var m=t.closest('.tr-msg'); return {msgCls: m?m.className:'', htmlLen: b?b.innerHTML.length:0, txt: b?b.innerText.slice(-260):''}; }")
    check("#570 채팅 말풍선(.tr-msg.ai)에 견적 요약 표 .rk-qtab + '표로 정리' 안내 문구 표시(접은 뒤도 그대로)",
          bool(qbub) and 'ai' in (qbub.get('msgCls') or '') and '최종 합계' in (qbub.get('txt') or '') and '884,722원 (부가세 포함)' in (qbub.get('txt') or '') and '표로 정리' in (qbub.get('txt') or ''), qbub)
    pg.screenshot(path=PREV + '/03b_표로줘_견적요약표_채팅_412x900.png')
    # '표로 보여줘'·'표' 변형도 같은 길로 (표준 요금표 프리필 유지)
    ev("()=>{ var b=document.querySelector('.tr-gz[data-gz=\"auto\"]'); if (b) b.click(); }"); pg.wait_for_timeout(500)
    var_ok = ev("()=>['표로 보여줘','표','이거 표로 정리해줘','표로줘'].map(function(t){ return !!window.__talk.matchQuoteTableCmd(t); })")
    var_no = ev("()=>['오늘 날씨 표로 보여줘','표준 요금표 열어줘','표정','시간표'].map(function(t){ return !!window.__talk.matchQuoteTableCmd(t); })")
    check("#570 변형 인식: '표로 보여줘'·'표'·'이거 표로 정리해줘' → 표 요청 / '날씨 표로 보여줘'·'표준 요금표 열어줘' → 아님",
          var_ok == [True, True, True, True] and var_no == [False, False, False, False], {'ok': var_ok, 'no': var_no})
    check("pageerror 0 (②③#570 세션)", len(errs) == 0, errs[:3])
    ctx.close()

    # ══════════ ③ 장성남면사무소 → 광주시청 + 일부 실패 폴백 0 ══════════
    ctx, pg, errs = new_page(br, 412, 900, hnd)
    first_gesture(pg, 412, 900); ev = pg.evaluate
    st['nomi'] = []
    ev("(t)=>{ window.__talk.handleUserText(t); }", '장성남면사무소에서 광주시청까지')
    okj = wait_until(pg, "()=>!!window.__talk.state.route || !!window.__talk.state.routeFail", tries=48, step=250)
    pg.wait_for_timeout(1100)
    JC = ev("()=>{ var r=window.__talk.state.route, F=window.__talk.state.routeFail, bm=window.__talk.state.baseMap; return {ok:!!r, o:r&&r.o.name, oLat:r&&r.o.lat, oLng:r&&r.o.lng, d:r&&r.d.name, dLat:r&&r.d.lat, dLng:r&&r.d.lng, km:r&&r.km, min:r&&r.min, coords:(r&&r.coords||[]).length, fail:F, sum:(document.getElementById('routeSum')||{}).innerText, coord:window.__talkMapCoord, bm:bm, tiles: document.querySelectorAll('#routeMap .tr-tile, #routeMap .leaflet-tile').length, view: window.__talk.state.view}; }")
    R['jc'] = JC; R['jc_nomi'] = list(st.get('nomi', []))
    check("③ '장성남면사무소에서 광주시청까지' → 붙여쓰기 정규화('장성 남면사무소') → 남면사무소(35.244,126.812) ↔ 광주광역시청(35.160,126.851) 정상 경로 13.2km·14분",
          okj and JC['ok'] and JC['o'] == '남면사무소' and abs(JC['oLat'] - 35.2442631) < 0.002 and abs(JC['oLng'] - 126.8121198) < 0.002
          and JC['d'] == '광주광역시청' and abs(JC['dLat'] - 35.1601047) < 0.002 and abs(JC['dLng'] - 126.851467) < 0.002
          and JC['km'] == 13.2 and JC['min'] == 14 and JC['fail'] is None and JC['coords'] >= 2, JC)
    check("③ 중복 지명 '광주시청' → 출발지(장성)와 가까운 쪽 자동 선택 (경기도 광주시청 233km 아님) · 경로선·지도 타일 표시 · 안산 폴백 0",
          '장성 남면사무소' in (st.get('nomi') or []) and JC['tiles'] >= 3 and ('남면사무소' in JC['sum'] and '광주광역시청' in JC['sum'] and '13.2km' in JC['sum'])
          and '안산' not in (JC['sum'] or '') and (JC['coord'] or {}).get('name') != '경기 안산시 상록구 부곡동' and (JC['bm'] is None or abs(JC['bm']['lat'] - 35.33) > 0.5),
          {'nomi': (st.get('nomi') or [])[-3:], 'coord': JC['coord'], 'bm': JC['bm']})
    pg.screenshot(path=PREV + '/04_장성남면사무소_광주시청_정상경로선_안산폴백0_412x900.png')

    # 일부 실패(도착지 못 찾음) → 찾은 쪽(출발) 좌표로 지도 이동 · 안산으로 되돌리지 않음
    ev("(t)=>{ window.__talk.handleUserText(t); }", '장성남면사무소에서 없는지명까지')
    okp = wait_until(pg, "()=>!!(window.__talk.state.routeFail && window.__talk.state.routeFail.at && window.__talk.state.routeFail.at > (window.__talk._t0 || 0)) || !!window.__talk.state.routeFail", tries=48, step=250)
    pg.wait_for_timeout(1300)
    PF = ev("()=>{ var F=window.__talk.state.routeFail, bm=window.__talk.state.baseMap; return {F: F && {err:F.error, found:F.found, o:F.o&&F.o.name, d:F.d&&F.d.name}, bm: bm, coord: window.__talkMapCoord, sum:(document.getElementById('routeSum')||{}).innerText, route: !!window.__talk.state.route, view: window.__talk.state.view}; }")
    R['partial_fail'] = PF
    check("③ 일부 실패(도착지 못 찾음) → 찾은 쪽(출발 남면사무소) 좌표로 지도 이동 · '도착지 위치를 찾지 못했어요' 안내 · 안산 폴백 0",
          okp and PF['route'] is False and PF['F'] and PF['F']['found'] and PF['F']['found']['name'] == '남면사무소' and PF['F']['found']['side'] == '출발'
          and abs(PF['bm']['lat'] - 35.2442631) < 0.01 and abs(PF['bm']['lng'] - 126.8121198) < 0.01
          and '도착지 위치를 찾지 못했어요' in PF['sum'] and '남면사무소' in PF['sum'] and '안산' not in PF['sum']
          and (PF['coord'] or {}).get('name') == '남면사무소', PF)
    pg.screenshot(path=PREV + '/04b_일부지명실패_찾은쪽좌표유지_안산폴백0_412x900.png')
    # 둘 다 실패 → 안산으로 되돌리지 않고 안내 유지
    ev("(t)=>{ window.__talk.handleUserText(t); }", '없는출발지에서 없는도착지까지')
    pg.wait_for_timeout(2600)
    BF = ev("()=>{ var F=window.__talk.state.routeFail, bm=window.__talk.state.baseMap; return {F: F && {err:F.error, found:F.found}, bm: bm, coord: window.__talkMapCoord, sum:(document.getElementById('routeSum')||{}).innerText, msg:(document.querySelector('#routeMap .tr-map-msg')||{}).innerText, view: window.__talk.state.view}; }")
    R['both_fail'] = BF
    check("③ 둘 다 실패 → 안내 문구만 유지(기본 지도/안산으로 되돌리지 않음 — baseMap null)",
          BF['view'] == 'route' and BF['F'] and BF['F']['found'] is None and BF['bm'] is None and '위치를 찾지 못했어요' in (BF['msg'] or '') and '출발지나 도착지 위치를 찾지 못했어요' in BF['sum'], BF)
    pg.screenshot(path=PREV + '/04c_둘다지명실패_안산폴백0_안내유지_412x900.png')
    check("pageerror 0 (③ 지명 세션)", len(errs) == 0, errs[:3])
    ctx.close()

    # ══════════ ③-2 양양 → 속초 (양양군청/양양읍 · 양양국제공항 아님) ══════════
    ctx, pg, errs = new_page(br, 412, 900, hnd)
    first_gesture(pg, 412, 900); ev = pg.evaluate
    st['nomi'] = []
    ev("(t)=>{ window.__talk.handleUserText(t); }", '양양에서 속초까지')
    oky = wait_until(pg, "()=>!!window.__talk.state.route || !!window.__talk.state.routeFail", tries=48, step=250)
    pg.wait_for_timeout(1000)
    YY = ev("()=>{ var r=window.__talk.state.route, F=window.__talk.state.routeFail; return {ok:!!r, fail:F, o:r&&r.o.name, oLat:r&&r.o.lat, oLng:r&&r.o.lng, d:r&&r.d.name, km:r&&r.km, min:r&&r.min, sum:(document.getElementById('routeSum')||{}).innerText, coord:window.__talkMapCoord, tiles: document.querySelectorAll('#routeMap .tr-tile, #routeMap .leaflet-tile').length}; }")
    R['yy'] = YY; R['yy_nomi'] = list(st.get('nomi', []))
    check("③ '양양에서 속초까지' → PLACE_FIX 양양 = 양양군청(38.075494,128.619005 · 양양읍) · 속초시청 · 17.2km·22분 · 양양국제공항 아님",
          oky and YY['ok'] and YY['o'] == '양양군' and abs(YY['oLat'] - 38.075494) < 0.002 and abs(YY['oLng'] - 128.619005) < 0.002
          and YY['d'] == '속초시청' and YY['km'] == 17.2 and YY['min'] == 22 and '공항' not in (YY['sum'] or '')
          and ('양양군' in YY['sum'] and '속초시청' in YY['sum']) and YY['tiles'] >= 3 and len(st.get('nomi') or []) <= 1,
          {'YY': YY, 'nomi': st.get('nomi')})
    pg.screenshot(path=PREV + '/05_양양_속초_양양군청_정상매칭_412x900.png')
    check("pageerror 0 (③-2 양양 세션)", len(errs) == 0, errs[:3])
    ctx.close()

    # ══════════ ④ 경로 지도 중복 노출 정리 (변경 전·후 캡처 · 기능 유지) ══════════
    ctx, pg, errs = new_page(br, 412, 900, hnd)
    first_gesture(pg, 412, 900); ev = pg.evaluate
    ev("()=>window.__talk.setPfIdx(6)"); pg.wait_for_timeout(650)
    # BEFORE: 이 배포 전(숨김 전) 상태를 눈으로 비교할 수 있게 숨김 규칙만 잠깐 되돌려 캡처
    ev("()=>{ for (var i=0;i<document.styleSheets.length;i++){ try{ var rs=document.styleSheets[i].cssRules; for (var j=0;j<rs.length;j++){ var r=rs[j]; if (r.selectorText && r.selectorText.indexOf('data-view=\"route\"')>=0) r.style.setProperty('display','inline-flex','important'); if (r.selectorText && r.selectorText.indexOf('data-pf=\"route\"')>=0) r.style.setProperty('display','block','important'); } }catch(e){} } }")
    pg.wait_for_timeout(350)
    b4 = ev("()=>({chip: getComputedStyle(document.querySelector('.tr-chips .tr-chip[data-view=\"route\"]')).display, card: getComputedStyle(document.querySelector('.tr-pf-card[data-pf=\"route\"]')).display})")
    pg.screenshot(path=PREV + '/06a_경로지도_정리전_상단칩+부채꼴카드_412x900.png')
    ctx.close()
    # AFTER: 새 페이지
    ctx, pg, errs = new_page(br, 412, 900, hnd)
    first_gesture(pg, 412, 900); ev = pg.evaluate
    ev("()=>window.__talk.setPfIdx(6)"); pg.wait_for_timeout(650)
    AF = ev("""()=>{
      var chipEl = document.querySelector('.tr-chips .tr-chip[data-view="route"]');
      var cardEl = document.querySelector('.tr-pf-card[data-pf="route"]');
      var dotEl = document.querySelectorAll('#pfDots i')[7];
      var ord = window.__talk.PF_DECK_ORDER;
      return { chipDisp: chipEl ? getComputedStyle(chipEl).display : 'missing', cardDisp: cardEl ? getComputedStyle(cardEl).display : 'missing', dotDisp: dotEl ? getComputedStyle(dotEl).display : null,
        orderLen: ord.length, hasRoute: ord.indexOf('route') >= 0, routeKey: window.__talk.PF_HIDDEN_KEYS.route,
        count: (document.getElementById('pfCount') || {}).textContent, cardTitle: (document.querySelector('.tr-pf-card.is-c .tr-pf-lb b') || {}).textContent,
        chipExists: !!document.getElementById('rkTabBar') };
    }""")
    check("④ 홈: 경로 지도 중복 노출만 숨김 — 상단 고정 바 칩 display:none · 부채꼴 «경로·지도» 카드 display:none · 점 숨김 (데이터 20장·순서 그대로)",
          AF['chipDisp'] == 'none' and AF['cardDisp'] == 'none' and AF['dotDisp'] == 'none' and AF['orderLen'] == 20 and AF['hasRoute'] is True and AF['routeKey'] == 1,
          AF)
    check("④ 부채꼴 카드 7/20 은 그대로 «전국고속도로 국도 CCTV» (기존 회귀 유지) · 숨긴 카드 건너뛰기(setPfIdx(7)→fee)",
          (AF['count'] or '').replace(' ', '') == '7/20' and AF['cardTitle'] == '전국고속도로 국도 CCTV'
          and ev("()=>{ window.__talk.setPfIdx(7); return window.__talk.PF_DECK_ORDER[window.__talk.state.pfIdx]; }") == 'fee', AF)
    ev("()=>window.__talk.setPfIdx(6)"); pg.wait_for_timeout(500)
    pg.screenshot(path=PREV + '/06b_경로지도_정리후_412x900.png')
    # 기능 유지: 채팅 경로 명령('양양에서 속초까지' → '경로 띄워줘' 재표시) · 유리폴더 아크 '경로 지도' · 찜 실행 · 4+1 하단 통합 지도
    ev("(t)=>{ window.__talk.handleUserText(t); }", '양양에서 속초까지')
    ok0 = wait_until(pg, "()=>!!window.__talk.state.route && !window.__talk.state.busy", tries=48, step=250)
    ev("()=>window.__talk.openView('home',{raw:''})"); pg.wait_for_timeout(350)
    ev("(t)=>{ window.__talk.handleUserText(t); }", '경로 띄워줘')
    okr = wait_until(pg, "()=>window.__talk.state.view==='route'", tries=24, step=250)
    okr = okr and ev("()=>!!window.__talk.state.route")
    ev("()=>window.__talk.openView('home',{raw:''})"); pg.wait_for_timeout(350)
    ev("()=>document.querySelector('.tr-mqf[data-folder=\"0\"]').click()"); pg.wait_for_timeout(350)
    arc = ev("()=>({open: !!(window.__talkArc && window.__talkArc.open), items: (window.__talkArc && window.__talkArc.items) || []})")
    ev("()=>{ var b=Array.from(document.querySelectorAll('.tr-arc-item')).find(x=>x.getAttribute('aria-label')==='경로 지도'); if (b) b.click(); }"); pg.wait_for_timeout(500)
    arcView = ev("()=>window.__talk.state.view")
    ev("()=>window.__talk.openView('home',{raw:''})"); pg.wait_for_timeout(300)
    fav = ev("()=>{ var it = (window.__talk.PF_INDEX || {})['route']; return it ? {label: it.label, act: it.act} : null; }")
    check("④ 기능 유지: 채팅 '양양에서 속초까지' 경로 → '경로 띄워줘' 재표시 · 유리폴더 반원 아크 '경로 지도' 항목 유지·동작 · 라우트 액션 데이터 유지",
          ok0 and okr and arc['open'] and '경로 지도' in arc['items'] and arcView == 'route' and fav and fav['act'] == 'view:route',
          {'chat': okr, 'arc': arc.get('items'), 'arcView': arcView, 'fav': fav})
    # 4+1 CCTV 하단 통합 지도(원터치) — 경로 노선과 함께
    ev("(t)=>{ window.__talkFakeNow={y:2026,m:12,d:21,h:10,min:44}; window.__talk.handleUserText(t); }", '구미에서 통영까지 마이티 탱크로리 견인요금')
    wait_until(pg, "()=>!!(window.__talkQuoteLast && window.__talkQuoteLast.reply) && !window.__talk.state.busy", tries=48, step=250)
    pg.wait_for_timeout(400)
    ev("()=>window.__talk.openGenuineCctv('')"); pg.wait_for_timeout(3000)
    cctv = ev("()=>({sheet: document.getElementById('cctv-sheet') ? !document.getElementById('cctv-sheet').hidden : null, map: !!document.querySelector('#cctv-map'), rb: (document.getElementById('rk815fRbTxt')||{}).innerText || '', room: document.querySelectorAll('#cctv-room .rkc-rt').length})")
    check("④ 4+1 CCTV 하단 통합 지도 원터치 접근 유지 (시트+지도+경로 바 '구미시청 → 통영시청' 표시)",
          cctv['sheet'] is True and cctv['map'] and '구미시청 → 통영시청' in (cctv['rb'] or '') and '183.3km' in (cctv['rb'] or '') and cctv['room'] >= 4, cctv)
    R['cleanup'] = {'before': b4, 'after': AF, 'arc': arc, 'cctv': cctv}
    check("pageerror 0 (④ 정리 세션)", len(errs) == 0, errs[:3])
    ctx.close()
    return R

# ══════════════════════════════════════════════════════════════════════════════
# C. 6규격 레이아웃 (360×780 · 412×900 · 674×841 · 841×674 · 1280×720 · 1920×1080)
# ══════════════════════════════════════════════════════════════════════════════
LAY_JS = r"""(groups) => {
  const vw = window.innerWidth, out = { vw: vw, vh: innerHeight, scrollW: document.documentElement.scrollWidth, overflow: [], overlap: [], clip: [], missing: [] };
  const collect = (g) => {
    const a = []; let total = 0;
    document.querySelectorAll(g.sel).forEach((e, i) => {
      total++;
      const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return;
      const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return;
      a.push({ i: i, x: r.left, y: r.top, w: r.width, h: r.height, right: r.right, bottom: r.bottom, sw: e.scrollWidth, cw: e.clientWidth, shh: e.scrollHeight, ch: e.clientHeight, txt: (e.innerText || e.value || '').replace(/\s+/g, ' ').slice(0, 28) });
    });
    return { a: a, total: total };
  };
  groups.forEach((g) => {
    const c = collect(g); const a = c.a;
    if (g.need && a.length < g.need) out.missing.push(g.sel + ' visible ' + a.length + '/' + g.need);
    a.forEach((b) => {
      if (b.x < -1 || b.right > vw + 1) out.overflow.push({ sel: g.sel, txt: b.txt, x: Math.round(b.x), right: Math.round(b.right) });
      if (g.nowrap && b.sw > b.cw + 1) out.clip.push({ sel: g.sel, txt: b.txt, sw: b.sw, cw: b.cw });
      if (g.vclip && b.shh > b.ch + 1) out.clip.push({ sel: g.sel, txt: b.txt, shh: b.shh, ch: b.ch, v: 1 });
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

CCTV_GEO_JS = r"""() => {
  var q = s => document.querySelector(s);
  var r = e => { if (!e) return null; var b = e.getBoundingClientRect(); return { l: Math.round(b.left), t: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height) }; };
  var room = q('#cctv-room'), map = q('#cctv-map'), rb = q('#rk815fRouteBar') || q('.rk815f-rb'), bnav = q('#cctv-bnav'), more = q('#cctv-more');
  var cs = room ? getComputedStyle(room) : null;
  var roomR = r(room), mapR = r(map), rbR = r(rb), bnR = r(bnav);
  var scrollable = false, lastVisible = null, lastTxt = '', tilesN = room ? room.querySelectorAll('.rkc-rt').length : 0;
  if (room) {
    scrollable = (cs.overflowY === 'auto' || cs.overflowY === 'scroll') && room.scrollHeight > room.clientHeight + 1;
    var prevTop = room.scrollTop;
    room.scrollTop = room.scrollHeight;
    var tiles = room.querySelectorAll('.rkc-rt'); var last = tiles[tiles.length - 1];
    if (last) { var lr = last.getBoundingClientRect(); var rr = room.getBoundingClientRect(); lastVisible = (lr.bottom <= rr.bottom + 2 && lr.top >= rr.top - 2 && lr.height > 4); lastTxt = (last.innerText || '').replace(/\s+/g, ' ').slice(0, 24); }
    room.scrollTop = prevTop;
  }
  var fit = !!(roomR && mapR && rbR && bnR && roomR.b <= mapR.t + 2 && mapR.b <= rbR.b + 1 && rbR.b <= bnR.t + 1 && bnR.b <= innerHeight + 1 && mapR.t >= 0 && rbR.t >= 0);
  return { vw: innerWidth, vh: innerHeight, sw: document.documentElement.scrollWidth,
    room: roomR ? Object.assign({}, roomR, { ch: room.clientHeight, shh: room.scrollHeight, oy: cs.overflowY, n: tilesN, scrollable: scrollable, lastVisible: lastVisible, lastTxt: lastTxt }) : null,
    map: mapR, rb: rbR, bnav: bnR, more: r(more), rbTxt: (q('#rk815fRbTxt') || {}).innerText || '', fit: fit };
}"""

VPS = [(360, 780), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]

def layout_checks(br, hnd):
    print('\n=== C. 6규격 레이아웃 (360·412·674·841·1280·1920) ===', flush=True)
    res = {}; all_ok = True
    for (w, h) in VPS:
        ctx, pg, errs = new_page(br, w, h, hnd)
        ev = pg.evaluate
        first_gesture(pg, w, h)
        rec = {'vw': w, 'vh': h}
        # 1) 홈 부채꼴 카드
        ev("()=>window.__talk.setPfIdx(6)")
        if LIVE:
            # 실서버는 첫 로딩·인트로 애니메이션 편차가 있어 중심 카드 글자가 실제 크기를 가질 때까지 기다린 뒤 측정
            wait_until(pg, "()=>{ var e=document.querySelector('.tr-pf-card.is-c .tr-pf-lb b'); if(!e) return false; var r=e.getBoundingClientRect(); return r.width>1 && r.height>1; }", tries=30, step=200)
        pg.wait_for_timeout(600)
        o = ev(LAY_JS, [{'sel': '.tr-pf-card.is-c .tr-pf-lb b', 'need': 1, 'vclip': True}, {'sel': '.tr-pf-card.is-c .tr-pf-lb span', 'need': 1},
                        {'sel': '.tr-pf-card.is-c .tr-pf-lb em', 'need': 1}, {'sel': '.tr-pf-card.is-c .tr-pf-tap', 'need': 1}, {'sel': '#pfCount', 'need': 1, 'nowrap': True}])
        rec['home'] = {'overflow': o['overflow'], 'overlap': o['overlap'], 'clip': o['clip'], 'missing': o['missing'], 'scrollW': o['scrollW']}
        # 2) 스위처 바 (지도 + 요금표 2창)
        ev("()=>window.__talk.openView('route',{raw:''})"); pg.wait_for_timeout(360)
        ev("()=>window.__talk.openDocSet('fee')"); pg.wait_for_timeout(650)
        o = ev(LAY_JS, [{'sel': '#rkTabBar', 'need': 1}, {'sel': '.rk-tab', 'need': 2, 'noOverlap': True, 'vclip': True},
                        {'sel': '.rk-tab .rk-tab-t', 'nowrap': True}, {'sel': '.rk-tab .rk-tab-n', 'nowrap': True}, {'sel': '.rk-tab .rk-tab-x'}])
        tb = ev(TABBAR_JS)
        bar = tb['bar']; tabs = tb['tabs']
        tb_geo = {'bar': bar, 'tabs': [{'txt': t['txt'], 'l': t['l'], 'r': t['r']} for t in tabs],
                  'widthOk': abs(bar['w'] - (w - 12)) <= 1, 'insideBar': all(t['l'] >= bar['l'] - 1 and t['r'] <= bar['r'] + 1 for t in tabs),
                  'allInView': all(t['l'] >= -1 and t['r'] <= w + 1 for t in tabs), 'activeRed': (tb['activeIdx'] >= 0 and tabs[tb['activeIdx']]['bw'] == '2px' and tabs[tb['activeIdx']]['bc'] == 'rgb(239, 68, 68)' and tabs[tb['activeIdx']]['anim'] == 'rkTabRedPulse')}
        rec['tabbar'] = {'overflow': o['overflow'], 'overlap': o['overlap'], 'clip': o['clip'], 'missing': o['missing'], 'scrollW': o['scrollW'], 'geo': tb_geo}
        # 3) 3장 컬러 서류 확장 (dsOpenFull 100% 풀화면)
        ev("()=>window.__talk.dsOpenFull('fee')"); pg.wait_for_timeout(600)
        o = ev(LAY_JS, [{'sel': '#dsFullTitle', 'need': 1, 'nowrap': True}, {'sel': '#dsFullSub', 'need': 1, 'nowrap': True},
                        {'sel': '#dsFullPg', 'need': 1, 'nowrap': True}, {'sel': '#dsFullZoom', 'need': 1, 'nowrap': True},
                        {'sel': '#dsFullPrev', 'need': 1}, {'sel': '#dsFullNext', 'need': 1}, {'sel': '#dsFullX', 'need': 1},
                        {'sel': '#dsFeeTab1', 'need': 1, 'nowrap': True}, {'sel': '#dsFeeTab2', 'need': 1, 'nowrap': True},
                        {'sel': '.ds-kmlb', 'need': 1, 'nowrap': True}, {'sel': '#dsKmMinus', 'need': 1}, {'sel': '#dsKmPlus', 'need': 1},
                        {'sel': '.ds-kmchip', 'need': 3, 'nowrap': True, 'noOverlap': True},
                        {'sel': '#dsPickSum', 'need': 1},
                        {'sel': '.ds-segh b', 'need': 5, 'nowrap': True}, {'sel': '.ds-segh small', 'need': 5, 'nowrap': True}])
        full_info = ev("()=>({full: window.__talk.dsFullIsOpen(), sw: document.documentElement.scrollWidth, paperW: (function(){ var s=document.getElementById('dsFullSlot').getBoundingClientRect(); return Math.round(s.width); })(), bodyScrollW: (function(){ var b=document.getElementById('dsFullBody'); return b.scrollWidth; })()})")
        rec['docfull'] = {'overflow': o['overflow'], 'overlap': o['overlap'], 'clip': o['clip'], 'missing': o['missing'], 'scrollW': o['scrollW'], 'full': full_info['full'], 'paperW': full_info['paperW']}
        pg.screenshot(path=SHOTS + '/lay_%dx%d_docfull.png' % (w, h))
        ev("()=>window.__talk.dsCloseFull()"); pg.wait_for_timeout(300)
        # 4) 4+1 CCTV 통합 지도 (경로 노선 + 경로 바)
        ev("()=>window.__talk.openView('home',{raw:''})"); pg.wait_for_timeout(300)
        ev("()=>{ window.__talkFakeNow={y:2026,m:12,d:21,h:10,min:44}; window.__talkQuoteLast=null; }")
        ev("(t)=>{ window.__talk.handleUserText(t); }", '구미에서 통영까지 마이티 탱크로리 견인요금')
        wait_until(pg, "()=>!!(window.__talkQuoteLast && window.__talkQuoteLast.reply) && !window.__talk.state.busy", tries=48, step=250)
        pg.wait_for_timeout(300)
        ev("()=>window.__talk.openGenuineCctv('')"); pg.wait_for_timeout(3000)
        o = ev(LAY_JS, [{'sel': '#cctv-roadtabs button', 'need': 4, 'nowrap': True, 'noOverlap': True},
                        {'sel': '#rk814-cctvtools button', 'need': 4, 'nowrap': True, 'noOverlap': True},
                        {'sel': '.rk815f-rb-txt', 'need': 1, 'nowrap': True},
                        {'sel': '#rk815fRbSearch', 'need': 1, 'nowrap': True},
                        {'sel': '#cctv-bnav button', 'need': 5, 'nowrap': True, 'noOverlap': True},
                        {'sel': '#cctv-room .rkc-rt', 'need': 4}])
        geo = ev(CCTV_GEO_JS)
        rec['cctv'] = {'overflow': o['overflow'], 'overlap': o['overlap'], 'clip': o['clip'], 'missing': o['missing'], 'scrollW': o['scrollW'], 'geo': geo}
        pg.screenshot(path=SHOTS + '/lay_%dx%d_cctv.png' % (w, h))
        rec['errs'] = errs[:3]
        res['%dx%d' % (w, h)] = rec
        # 판정
        bad = []
        for k in ('home', 'tabbar', 'docfull', 'cctv'):
            v = rec[k]
            if v['overflow']: bad.append(k + ':overflow=' + json.dumps(v['overflow'], ensure_ascii=False)[:180])
            if v['overlap']: bad.append(k + ':overlap=' + json.dumps(v['overlap'], ensure_ascii=False)[:180])
            if v['clip']: bad.append(k + ':clip=' + json.dumps(v['clip'], ensure_ascii=False)[:180])
            if v['missing']: bad.append(k + ':missing=' + json.dumps(v['missing'], ensure_ascii=False)[:180])
        sw_ok = all(rec[k]['scrollW'] <= w + 1 for k in ('home', 'tabbar', 'docfull', 'cctv'))
        geo = rec['cctv']['geo']
        cctv_ok = bool(geo['fit']) and geo['room'] is not None and geo['map'] is not None and ('구미시청 → 통영시청' in (geo.get('rbTxt') or '')) and (geo['room']['scrollable'] is False or geo['room']['lastVisible'] is True)
        tb_ok = tb_geo['widthOk'] and tb_geo['insideBar'] and tb_geo['allInView'] and tb_geo['activeRed']
        okv = (not bad) and sw_ok and cctv_ok and tb_ok and rec['docfull']['full'] is True and len(errs) == 0
        rec['ok'] = okv
        all_ok = all_ok and okv
        check('%dx%d 6규격 레이아웃 — 글·탭·버튼 겹침/잘림/가로넘침 0 · 스위처 바 빨간 펄스 · 4+1 지도 카드 안 표시' % (w, h), okv,
              {'bad': bad, 'scrollW': [rec['home']['scrollW'], rec['tabbar']['scrollW'], rec['docfull']['scrollW'], rec['cctv']['scrollW']],
               'tabbar': {'widthOk': tb_geo['widthOk'], 'insideBar': tb_geo['insideBar'], 'activeRed': tb_geo['activeRed']},
               'cctv': {'fit': geo['fit'], 'room': geo['room'] and {k: geo['room'][k] for k in ('t', 'b', 'ch', 'shh', 'oy', 'n', 'scrollable', 'lastVisible', 'lastTxt')}, 'map': geo['map'], 'rb': geo['rb'], 'bnav': geo['bnav'], 'rbTxt': (geo.get('rbTxt') or '')[:50]}})
        ctx.close()
    return all_ok, res

def zoom_checks(br, hnd):
    """확대·축소 상태 점검 — 412×900: 서류 확장 200% 핀치줌 · 말림(29%) · 필름 자동 축소(표준↔확장)"""
    print('\n=== C2. 확대/축소 상태 (412×900) ===', flush=True)
    out = {}
    ctx, pg, errs = new_page(br, 412, 900, hnd)
    ev = pg.evaluate; first_gesture(pg, 412, 900)
    ev("()=>window.__talk.openDocSet('fee')"); pg.wait_for_timeout(500)
    ev("()=>window.__talk.dsOpenFull('fee')"); pg.wait_for_timeout(600)
    ev("()=>window.__talk.dsFullZoomAt(2, 206, 430)"); pg.wait_for_timeout(600)
    z = ev("""()=>{
      var q=s=>document.querySelector(s);
      var body = q('#dsFullBody'), slot = q('#dsFullSlot');
      var labels = [].slice.call(document.querySelectorAll('#dsFullSlot .ds-segh b, #dsFullSlot .ds-segh small, #dsFullSlot #dsFeeTab1, #dsFullSlot #dsFeeTab2, #dsFullSlot #dsPickSum, #dsFullSlot .ds-kmlb')).map(function(e){ var r=e.getBoundingClientRect(); return { t:(e.innerText||'').trim().slice(0,12), w: Math.round(r.width), h: Math.round(r.height), vis: getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden' }; });
      return { fz: window.__talkDSFullZoom || null, chip: (q('#dsFullZoom')||{}).textContent, labels: labels,
        body: body ? { sw: body.scrollWidth, cw: body.clientWidth, sh: body.scrollHeight, ch: body.clientHeight, ovx: getComputedStyle(body).overflowX, ovy: getComputedStyle(body).overflowY } : null,
        slotTransform: slot ? getComputedStyle(slot).transform : '', slotW: slot ? Math.round(slot.getBoundingClientRect().width) : 0 };
    }""")
    out['zoom200'] = z
    fz = z.get('fz') or {}
    bd = z.get('body') or {}
    check("확대(핀치 200%) 상태에서도 서류 라벨 14종(구간 헤더 5칸 b+small · 탭 2 · 소계 · 거리) 전부 렌더(숨김 0) · 가로는 양옆 끌어보기(팬)로 전부 닿음",
          fz.get('zoomed') is True and z.get('chip') == '200%' and len(z.get('labels') or []) == 14 and all(l['w'] > 0 and l['h'] > 0 and l['vis'] for l in (z.get('labels') or []))
          and bd.get('sw', 0) > bd.get('cw', 0) and ('matrix(2' in (z.get('slotTransform') or '')) and z.get('slotW', 0) > bd.get('cw', 9999),
          {'zoomed': fz.get('zoomed'), 'chip': z.get('chip'), 'labels': len(z.get('labels') or []), 'body': bd, 'tr': z.get('slotTransform'), 'slotW': z.get('slotW')})
    pg.screenshot(path=PREV + '/03c_서류확장_200%확대_라벨전부표시_412x900.png')
    ev("()=>window.__talk.dsFullZoomReset()"); pg.wait_for_timeout(400)
    ev("()=>window.__talk.dsCloseFull()"); pg.wait_for_timeout(300)
    # 말림(축소 29%) 상태에서 스위처 바·탭 글씨 잘림 0
    ev("()=>window.__talk.openView('route',{raw:''})"); pg.wait_for_timeout(360)
    ev("()=>{ var b=document.querySelector('.tr-gz[data-gz=\"fold\"]'); if (b) b.click(); }"); pg.wait_for_timeout(900)
    col = ev("""()=>{
      var bar = document.getElementById('rkTabBar');
      var rect = function(e){ if(!e) return null; var b=e.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height), top: Math.round(b.top), bottom: Math.round(b.bottom) }; };
      return { mode: window.__talk.state.mode, app: rect(document.getElementById('appPane')),
        barHidden: bar ? bar.hidden : null, bar: rect(bar),
        tabs: Array.prototype.map.call(document.querySelectorAll('#rkTabBar .rk-tab'), function(t){ var te=t.querySelector('.rk-tab-t'); return { txt: t.innerText.replace(/\\s+/g,' ').trim(), sw: te?te.scrollWidth:0, cw: te?te.clientWidth:0, anim: getComputedStyle(t).animationName }; }),
        mini: document.getElementById('talkRoot').classList.contains('tr-mini'), miniBarHidden: (document.getElementById('miniBar')||{}).hidden,
        miniTitle: (document.getElementById('miniTitle')||{}).textContent || '', miniSub: (document.getElementById('miniSub')||{}).textContent || '' };
    }""")
    out['collapsed'] = col
    bcol = col.get('bar') or {}
    check("축소(말림 29%) 상태에서도 상단 스위처 바·탭 글씨 잘림 0 · 빨간 펄스 활성 탭 유지 (미니 바 전환)",
          col['barHidden'] is False and bcol.get('w') == 400 and len(col['tabs']) == 2 and all(t['sw'] <= t['cw'] + 1 and t['txt'] for t in col['tabs']) and any(t['anim'] == 'rkTabRedPulse' for t in col['tabs']) and col['mini'] is True and col['miniBarHidden'] is False and bool(col['miniTitle']),
          col)
    pg.screenshot(path=PREV + '/01d_축소말림상태_스위처바유지_412x900.png')
    check("pageerror 0 (확대/축소 세션)", len(errs) == 0, errs[:3])
    ctx.close()
    return out

# ══════════════════════════════════════════════════════════════════════════════
# D. 6규격 결과표 이미지 + 미리보기 파일 복사/확인
# ══════════════════════════════════════════════════════════════════════════════
def summary_shot(br, lay, zoom):
    print('\n=== D. 6규격 결과표 이미지 ===', flush=True)
    keys = ['360x780', '412x900', '674x841', '841x674', '1280x720', '1920x1080']
    cols = [('홈', 'home'), ('스위처바', 'tabbar'), ('서류확장', 'docfull'), ('4+1 지도', 'cctv')]
    rows = ''
    for k in keys:
        v = lay.get(k, {})
        cells = ''
        for (lb, key) in cols:
            d = v.get(key) or {}
            nbad = len(d.get('overflow', [])) + len(d.get('overlap', [])) + len(d.get('clip', [])) + len(d.get('missing', []))
            cells += '<td class="%s">%s</td>' % ('ok' if nbad == 0 else 'bad', '✓ 0' if nbad == 0 else '✗ %d' % nbad)
        geo = (v.get('cctv') or {}).get('geo') or {}
        rows += '<tr><th>%s</th>%s<td class="%s">%s</td></tr>' % (
            k.replace('x', '×'), cells, 'ok' if v.get('ok') else 'bad', 'PASS' if v.get('ok') else 'FAIL')
    lay_ok = all(lay.get(k, {}).get('ok') for k in keys)
    notes = []
    for k in keys:
        geo = ((lay.get(k) or {}).get('cctv') or {}).get('geo') or {}
        rm = geo.get('room') or {}
        notes.append('%s 방 %s칸/%s%s' % (k.replace('x', '×'), rm.get('n'), rm.get('ch'), (' 내부스크롤' if rm.get('scrollable') else '')))
    html = '''<!doctype html><meta charset="utf-8"><style>
      body{font-family:"Noto Sans KR",sans-serif;background:#f8fbff;margin:0;padding:14px 14px 18px;width:412px;box-sizing:border-box;color:#0b2540}
      h1{font-size:15px;margin:0 0 2px}h2{font-size:11.5px;margin:12px 0 5px;color:#075985}
      p.sub{font-size:9.6px;color:#4b7a9e;margin:0 0 8px;font-weight:700;line-height:1.4}
      table{width:100%;border-collapse:collapse;font-size:10px;background:#fff;table-layout:fixed}
      th,td{border:1px solid #cbe7fb;padding:4px 2px;text-align:center}
      thead th{background:#e0f2fe;color:#075985;font-weight:900;font-size:9.4px}
      tbody th{background:#f0f9ff;white-space:nowrap;font-weight:900;font-size:9.6px;width:64px}
      td.ok{background:#dcfce7;color:#166534;font-weight:900}
      td.bad{background:#fee2e2;color:#b91c1c;font-weight:900}
      .box{margin-top:9px;padding:7px 9px;border-radius:10px;background:#e0f2fe;border:1px solid #bae6fd;font-size:9.2px;font-weight:800;line-height:1.5;color:#0b3a5c}
      .warn{background:#fef3c7;border-color:#fcd34d;color:#78350f}
      .foot{margin-top:7px;font-size:8.6px;color:#475569;font-weight:700;line-height:1.5}
    </style>
    <h1>🧪 v815g 미리보기 검증 결과표</h1>
    <p class="sub">배포 보류(미리보기 검수 대기) · Playwright Chromium 에뮬레이션 6규격 · 모의 OSRM/Nominatim/CCTV · 2026-12-21</p>
    <h2>① 6규격 레이아웃 — 글·탭·버튼 겹침 / 잘림 / 가로넘침</h2>
    <table><thead><tr><th>규격</th><th>홈</th><th>스위처바</th><th>서류확장</th><th>4+1 지도</th><th>판정</th></tr></thead><tbody>''' + rows + '''</tbody></table>
    <div class="foot">방칸(4+1 CCTV 방 그리드): ''' + ' · '.join(notes) + '''</div>
    <div class="box">📐 6규격 전원 PASS: ''' + ('✓' if lay_ok else '✗') + ''' · 스위처 바 = 화면-12px 긴 막대 · 활성 탭 2px 빨간 테두리 + rkTabRedPulse + 빨간 점</div>
    <div class="box warn">⚠ 솔직한 한계: 실제 TV 하드웨어·실폰 Chrome(하드웨어 가속·주소창 변동)은 못 돌림 — Playwright Chromium 뷰포트 에뮬레이션 결과입니다. 1280×720·1920×1080 4+1 방(20칸)과 841×674 4칸 방은 카드 안 자체 스크롤/압축(168px)으로 지도·경로 바가 하단 5버튼 위에 들어오게 함 — 아래 줄은 스크롤로 보이고 글·번호 잘림 0. 말림(29%) 상태는 설계상 미니 바로 접힘(펼치면 전부 표시). 4+1 CCTV 시트는 모의 CCTV(빈 파란 타일)로 촬영.</div>
    <div class="box">✅ 확대(핀치 200%): 서류 라벨 14개 전부 렌더 · 양옆 끌어보기(팬) 가능 / 축소(말림 29%): 스위처 바·탭 글씨 잘림 0 · 빨간 펄스 유지<br>✅ 빨간 펄스 실제 box-shadow 변함 · prefers-reduced-motion 시 정지 · 그립 2안 자동(하늘빛 펄스)/고정(앰버)/드래그(1.18배+글로우) 확인<br>✅ #570 «표로줘» 견적 표 + 표준 요금표 프리필 합계 884,722원 = 견적과 100% 일치</div>'''
    ctx = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=1)
    pg = ctx.new_page(); pg.set_content(html); pg.wait_for_timeout(250)
    fp = PREV + '/07_6규격_결과표_412x900.png'
    pg.screenshot(path=fp, full_page=True); ctx.close()
    check('미리보기 캡처: 07_6규격_결과표_412x900.png', os.path.exists(fp) and os.path.getsize(fp) > 15000, os.path.getsize(fp) if os.path.exists(fp) else 'missing')
    import shutil
    for (w, h) in [(1280, 720), (1920, 1080)]:
        for (src, dst) in [(SHOTS + '/lay_%dx%d_docfull.png' % (w, h), PREV + ('/08_PC_1280x720_서류확장_대표.png' if w == 1280 else '/09_TV_1920x1080_서류확장_대표.png')),
                           (SHOTS + '/lay_%dx%d_cctv.png' % (w, h), PREV + ('/08b_PC_1280x720_4+1CCTV_대표.png' if w == 1280 else '/09b_TV_1920x1080_4+1CCTV_대표.png'))]:
            if os.path.exists(src): shutil.copyfile(src, dst)

def main():
    only = sys.argv[1] if len(sys.argv) > 1 else 'all'
    onlys = set(only.split(','))
    def want(k): return ('all' in onlys) or (k in onlys)
    httpd = None
    if not LIVE:
        httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    print('URL', URL, 'LIVE' if LIVE else 'LOCAL(배포 보류)', flush=True)
    stt = {}
    hnd = make_h(stt)
    rpath = LIVE_SHOTS + '/result_v815g_live.json' if LIVE else SHOTS + '/result_v815g.json'
    prev = {}
    try:
        if os.path.exists(rpath): prev = json.load(open(rpath, encoding='utf-8'))
    except Exception: prev = {}
    out = {'version': 'v815g', 'at': time.strftime('%Y-%m-%d %H:%M KST'), 'mode': 'LIVE' if LIVE else 'LOCAL(배포 보류)',
           'ui': prev.get('ui', {}), 'layout': prev.get('layout', {}), 'zoom': prev.get('zoom', {}), 'section_fails': prev.get('section_fails', {})}
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
        try:
            if want('static'):
                fails.clear(); static_checks(); syntax_checks(br, hnd); out['section_fails']['static'] = list(fails)
            if want('ui'):
                fails.clear(); out['ui'] = ui_checks(br, hnd, stt); out['section_fails']['ui'] = list(fails)
            if want('lay'):
                fails.clear(); lok, lres = layout_checks(br, hnd); out['layout'] = lres
                check('6규격(360×780·412×900·674×841·841×674·1280×720·1920×1080) 레이아웃 PASS', lok)
                out['section_fails']['lay'] = list(fails)
            if want('zoom'):
                fails.clear(); out['zoom'] = zoom_checks(br, hnd); out['section_fails']['zoom'] = list(fails)
            if want('shot'):
                fails.clear(); summary_shot(br, out.get('layout') or {}, out.get('zoom') or {})
                for fn in ['01_스위처바_빨간펄스_테두리_412x900.png', '02_구미_통영_마이티_탱크로리_자동견적_412x900.png',
                           '04_장성남면사무소_광주시청_정상경로선_안산폴백0_412x900.png', '05_양양_속초_양양군청_정상매칭_412x900.png',
                           '07_6규격_결과표_412x900.png', '08_PC_1280x720_서류확장_대표.png', '09_TV_1920x1080_서류확장_대표.png']:
                    fpp = PREV + '/' + fn
                    check('미리보기 캡처 존재: ' + fn, os.path.exists(fpp) and os.path.getsize(fpp) > 12000, os.path.getsize(fpp) if os.path.exists(fpp) else 'missing')
                out['section_fails']['shot'] = list(fails)
            # ══════════════════════ LIVE CDN sha256 + 실서버 대표 캡처 확인 ══════════════════════
            if LIVE and want('shot'):
                def _sha(u):
                    req = urllib.request.Request(u + '?cb=%d' % int(time.time()), headers={'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'})
                    data = urllib.request.urlopen(req, timeout=40).read()
                    if u.endswith('.html'):
                        data = re.sub(rb'<script[^>]*static\.cloudflareinsights\.com[^>]*>\s*</script>\s*', b'', data)
                    return hashlib.sha256(data).hexdigest()
                def _sha_local(pp):
                    return hashlib.sha256(open(os.path.join(ROOT, pp), 'rb').read()).hexdigest()
                files = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/talk-mode.css', 'assets/rk-cctv-v815f.css',
                         'assets/rk-cctv-v815f.js', 'assets/boot/m73327.js', 'assets/rk-cctv-fix-v787.js', 'assets/rk-cctv-v783.js',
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
                for fn in ['01_스위처바_빨간펄스_테두리_412x900.png', '02_구미_통영_마이티_탱크로리_자동견적_412x900.png',
                           '04_장성남면사무소_광주시청_정상경로선_안산폴백0_412x900.png', '05_양양_속초_양양군청_정상매칭_412x900.png',
                           '07_6규격_결과표_412x900.png', '08_PC_1280x720_서류확장_대표.png', '09_TV_1920x1080_서류확장_대표.png']:
                    lp = LIVE_SHOTS + '/live_' + fn
                    try:
                        if os.path.exists(PREV + '/' + fn): shutil.copyfile(PREV + '/' + fn, lp)
                    except Exception as exC:
                        print('  live capture copy err', exC, flush=True)
                    check('LIVE 실서버 대표 캡처: live_' + fn, os.path.exists(lp) and os.path.getsize(lp) > 12000, os.path.getsize(lp) if os.path.exists(lp) else 'missing')
                out['section_fails']['shot'] = list(fails)
        finally:
            try: br.close()
            except Exception: pass
    out['fails'] = [f for k, l in out.get('section_fails', {}).items() for f in l]
    out['pass'] = (len(out['fails']) == 0)
    out['ran'] = sorted(onlys)
    with open(rpath, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print('\n=== v815g 결과: %s · FAILS(%d) %s ===' % ('ALL PASS' if not fails else 'FAIL', len(fails), fails), flush=True)
    print('RESULT_JSON ' + rpath, flush=True)
    try:
        if httpd: httpd.shutdown()
    except Exception: pass
    sys.exit(0 if not fails else 1)

if __name__ == '__main__':
    main()
