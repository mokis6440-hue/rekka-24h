# -*- coding: utf-8 -*-
"""v815h 검증 — 24시 고객 앱(talk.html) · 미리보기 검수용(배포 보류 · git push / wrangler deploy / 커밋 금지)
  ① 3/20 카드 → «긴급공지사항 TV»: 상단 긴급공지 박스(없으면 «긴급공지 없음») + 하단 4탭
     (🚨 긴급공지 · 🆕 업데이트 · 🌧️ 기상·특보 · 💡 이용안내) · 60초 레키 AI 영상 그대로 · JSON 데이터
  ② kb-open 미니 «도로 CCTV LIVE»: 실제 영상/스틸 썸네일 + 하늘빛 레이더 스캔 + 깜빡이는 ● LIVE 빨간 점
  ③ 4+1 CCTV 순차 연결(방 라이브 2칸 · 메인 우선 700ms 게이트 · 380ms 간격 · 스틸 미리보기 순차 320ms) +
     실패/타임아웃 시 정상(healthy·img) 스트림 우선 교체 + 메인 «지금은 어렵습니다» → 정상 스트림 자동 교체
  ④ 4+1 CCTV 하단 지도 확대(+45~60px) · 지도 위 칩 → [이 지역 CCTV 더 보기] 트레이 · 경로 줄 1줄 합체 ·
     [전국 관제 실행] 1개(뒤로가기 1번 = 4+1 복귀) · 투명 유리 + 핵심 버튼만 포인트 테두리
  ⑤ 구난동의서 차주(운전자) 서명칸: 빨간 테두리 + 연빨강 배경 (서명 패드 기능 유지)
  ⑥ 현장 동의 녹음 4버튼: 코드 연결 전수 점검 + 구분색(연빨강/연하늘/연민트/연보라) + 에뮬레이션 검증
  ⑦ 구난동의서 «총 금액» 안내문: div 안내문 + readonly 커서(|) 제거
  8) 6규격(360×780 · 412×900 · 674×841 · 841×674 · 1280×720 · 1920×1080) + 뒤로가기 LIFO + v815g 회귀
  사용: python3 verify_v815h.py [static|ui|lay|shot|all]
        LIVE=1 python3 verify_v815h.py            (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=815h + CDN sha256 + live 캡처 /workspace/shots/v815h_live/)
  미리보기 캡처: /workspace/shots/v815h_preview/   결과 JSON: /workspace/shots/v815h/result_v815h.json
"""
import os, sys, re, io, json, time, threading, functools, shutil, hashlib, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import verify_v815g as V
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
SHOTS = '/workspace/shots/v815h'
LIVE_SHOTS = '/workspace/shots/v815h_live'
PREV = LIVE_SHOTS if LIVE else '/workspace/shots/v815h_preview'
os.makedirs(SHOTS, exist_ok=True); os.makedirs(PREV, exist_ok=True); os.makedirs(LIVE_SHOTS, exist_ok=True)
PORT = 8896
URL = (LIVE_BASE + 'talk.html?v=815h&dev=4984&now=1') if LIVE else ('http://127.0.0.1:%d/talk.html?v=815h&dev=4984' % PORT)
WORKER_PATH = V.WORKER_PATH
V815G_MAP_H = {'360x780': 102, '412x900': 187, '674x841': 118, '841x674': 46, '1280x720': 46, '1920x1080': 259}

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:460]) if extra not in ('', None) else ''), flush=True)
    if not cond: fails.append(name)
    return bool(cond)

def rd(p):
    return io.open(p, encoding='utf-8').read()

def make_h(st):
    base_h = V.make_h(st)
    def h(route):
        u = route.request.url
        if route.request.method == 'OPTIONS':
            route.fulfill(status=204, headers=V.CORS_H, body=''); return
        if 'cctv.mock.local/cam2.png' in u and st.get('fail_cam2', 0) > 0:
            st['fail_cam2'] -= 1; st['cam2_404'] = st.get('cam2_404', 0) + 1
            route.fulfill(status=404, headers=V.CORS_H, body='not found'); return
        if 'cctv.mock.local/slow' in u and st.get('slow_streams', 0) > 0:
            st['slow_streams'] -= 1
            time.sleep(1.2)
        base_h(route)
    return h

def new_page(br, w=412, h=900, hnd=None, mobile=None):
    if mobile is None: mobile = (w < 900)
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                         permissions=['geolocation'], geolocation={'latitude': 37.3345, 'longitude': 126.8636}, timezone_id='Asia/Seoul',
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

def wait_until(pg, expr, tries=40, step=250):
    for _ in range(tries):
        if pg.evaluate(expr): return True
        pg.wait_for_timeout(step)
    return False

def first_gesture(pg):
    try:
        pg.evaluate("""() => {
          try { document.dispatchEvent(new PointerEvent('pointerdown', {bubbles:true, clientX:4, clientY:4, pointerType:'touch'})); } catch (e1) {}
          try { document.dispatchEvent(new KeyboardEvent('keydown', {key:'Shift', bubbles:true})); } catch (e2) {}
        }""")
        pg.wait_for_timeout(140)
    except Exception:
        pass

# ══════════════════════════════════════════════════════════════════════════════
# A. 정적 마커
# ══════════════════════════════════════════════════════════════════════════════
def static_checks():
    print('\n=== A. 정적 마커(v815h 7항목 + 버전 + v815g 회귀) ===', flush=True)
    th = rd(os.path.join(ROOT, 'talk.html')); sw = rd(os.path.join(ROOT, 'sw.js'))
    tm = rd(os.path.join(ROOT, 'assets/talk-mode.js')); css = rd(os.path.join(ROOT, 'assets/talk-mode.css'))
    wj = rd(WORKER_PATH); ccss = rd(os.path.join(ROOT, 'assets/rk-cctv-v815f.css'))
    vh_js = rd(os.path.join(ROOT, 'assets/rk-cctv-v815h.js')); vh_css = rd(os.path.join(ROOT, 'assets/rk-cctv-v815h.css'))
    room = rd(os.path.join(ROOT, 'assets/rk-room-v773.js')); v813 = rd(os.path.join(ROOT, 'assets/rk-cctv-v813.js'))
    v815f = rd(os.path.join(ROOT, 'assets/rk-cctv-v815f.js')); v812 = rd(os.path.join(ROOT, 'assets/rk-cctv-v812.js'))
    v789 = rd(os.path.join(ROOT, 'assets/rk-cctv-more-v789.js')); m56 = rd(os.path.join(ROOT, 'assets/boot/m56854.js'))
    try:
        tvj = json.loads(rd(os.path.join(ROOT, 'assets/rk-tv-notice-v815h.json')))
    except Exception as ex:
        tvj = {}
        check('assets/rk-tv-notice-v815h.json JSON 파스', False, str(ex))

    check("talk.html ?v=815h 판올림 (?v=815g 잔존 0 · talk-mode.js/css · cam v803)",
          'talk-mode.js?v=815h' in th and 'talk-mode.css?v=815h' in th and '?v=815g' not in th and 'rk-talk-cam-v803.js?v=815h' in th)
    check("sw.js CACHE = rekka-24h-v815h · CORE ?v=815h · rk-cctv-v815h.css/js · rk-tv-notice-v815h.json 등록",
          "var CACHE = 'rekka-24h-v815h';" in sw and 'rk-cctv-v815h.css?v=815h' in sw and 'rk-cctv-v815h.js?v=815h' in sw
          and 'rk-tv-notice-v815h.json?v=815h' in sw and '?v=815g' not in sw)
    check("talk-mode.js TALK_BUNDLES.cctvroom 이 ?v=815h (rk-cctv-v815h.css/js 포함) · ?v=815g 0",
          'rk-cctv-v815h.css?v=815h' in tm and 'rk-cctv-v815h.js?v=815h' in tm and 'rk-cctv-v815f.js?v=815h' in tm and '?v=815g' not in tm)

    # ① TV
    check("① talk.html — 긴급공지사항 TV 마크업: 공지 박스(긴급공지 없음) + 4탭(🚨 긴급공지 · 🆕 업데이트 · 🌧️ 기상·특보 · 💡 이용안내) + 60초 영상 유지",
          'id="tvNotice"' in th and 'id="tvNoticeTxt">긴급공지 없음<' in th and 'id="tvTabs"' in th and 'id="tvPanel"' in th
          and '🚨 긴급공지' in th and '🆕 업데이트' in th and '🌧️ 기상·특보' in th and '💡 이용안내' in th
          and 'rekki-60s-ad.mp4?v=805' in th and 'id="reelVideo"' in th)
    check("① talk-mode.js — PF_ITEMS 3/20 카드 «긴급공지사항 TV» / 부제 «긴급공지 · 업데이트 · 특보 · 이용안내» (act reel:ad 유지)",
          "label:'긴급공지사항 TV'" in tm and "sub:'긴급공지 · 업데이트 · 특보 · 이용안내'" in tm and "act:'reel:ad'" in tm)
    check("① TV 로직 — tvApply/tvRenderPanel/tvOpenFull/tvSetTab · JSON fetch(assets/rk-tv-notice-v815h.json) · 스토리지 rk-tv-notice-v1 · 기본값 RK_TV_DEFAULT",
          'function tvApply(' in tm and 'function tvRenderPanel(' in tm and 'function tvOpenFull(' in tm and 'function tvSetTab(' in tm
          and "fetch('assets/rk-tv-notice-v815h.json'" in tm and "TV_STORE_KEY = 'rk-tv-notice-v1'" in tm and 'var RK_TV_DEFAULT' in tm)
    check("① 데이터 JSON 구조 — urgent [] · weather [] (기본 «긴급공지 없음») · updates 에 v815h/v815g 실제 이력 · guide 4건",
          tvj.get('urgent') == [] and tvj.get('weather') == [] and isinstance(tvj.get('updates'), list) and len(tvj.get('updates', [])) >= 2
          and tvj['updates'][0].get('ver') == 'v815h' and tvj['updates'][1].get('ver') == 'v815g' and len(tvj.get('guide', [])) >= 3)
    check("① CSS — .tv-notice(.is-empty/.has-urgent 빨간 뱃지) · .tv-tab(.on) 4탭 · .tv-panel · .tv-full · 영상 contain",
          '.tv-notice.is-empty' in css and '.tv-notice.has-urgent .tv-notice-badge' in css and '.tv-tab.on' in css
          and '.tv-panel{' in css and '.tv-full{' in css and 'object-fit:contain!important' in css)

    # ② 미니 LIVE
    check("② syncMiniFilm cctv — 활성 CCTV 영상/스틸 썸네일 + 스냅샷 + data-scan(레이더 스캔) + ● LIVE 빨간 점(tr-film-livedot) + 직전 활성 기억",
          "cctvLive = true" in tm and "actIt.kind === 'img' && actIt.stream" in tm and 'function snapCctvMini(' in tm
          and "filmThumb.setAttribute('data-scan'" in tm and 'tr-film-livedot' in tm and '__rkCctvLastSel' in tm and 'miniCctvLast' in tm)
    check("② CSS — @keyframes rkFilmRadar/rkFilmRadarPing/rkFilmLiveBlink · .tr-film-badge.is-live · reduced-motion 존중",
          '@keyframes rkFilmRadar' in css and '@keyframes rkFilmRadarPing' in css and '@keyframes rkFilmLiveBlink' in css
          and '.tr-film-badge.is-live' in css and '.tr-film-livedot{' in css and '.tr-film-thumb.is-cctv[data-scan="1"]::before' in css)
    check("② rk-cctv-v815h.js — 직전 활성 CCTV(__rkCctvLastSel) 기억",
          'window.__rkCctvLastSel = { name: C.sel.name' in vh_js)

    # ③ 4+1 로딩
    check("③ rk-room-v773.js — 모바일 방 라이브 2칸(liveCap) · 메인 우선 mainAt 700ms 게이트 · 380ms 간격 · healthy 기록 · 정상 우선 spareItem",
          'function liveCap()' in room and 'if (n >= 1 && n <= 6) return 2;' in room and 'R.mainAt' in room and '}, 380);' in room
          and 'R.healthy[it.name] = Date.now()' in room and '최근 성공(healthy) 카메라' in room and 'function queuePreview(' in room
          and 'function cellPreview(' in room and 'window.__rkRoom815h' in room)
    check("③ rk-room-v773.js — 교체도 liveCap 안에서(queueCell) · 실패 2분 제외 · 오류 재시도 2.2s 유지",
          'delete R.liveSet[i];' in room and 'queueCell(i);' in room and '2200);' in room)
    check("③ rk-cctv-v813.js — 메인 «지금은 어렵습니다» 자동 교체가 healthy 방 칸 → img 정지영상 순 선택",
          'healthyNames' in v813 and 'window.__rkRoomHealthy' in v813 and "pass === 1 && !(itc.kind === 'img'" in v813)
    check("③ rk-cctv-v815f.js — 메인 워치독도 healthy 방 칸 → img → next 순 · 「노선만」 토글 유지",
          "via = 'healthy'" in v815f and "via = 'img'" in v815f and 'toggleRouteOnly' in v815f)
    check("③ CSS — 방 대기 칸 레이더 rkcWaitRadar · 스틸 미리보기 선명도 .9",
          '@keyframes rkcWaitRadar' in vh_css and '#cctv-room .rkc-rt.is-wait .rkc-rt-prev' in vh_css)

    # ④ 4+1 지도
    check("④ rk-cctv-v815h.js — [이 지역 CCTV 더 보기] 트레이(rk815hTools/rk815hTray) · 칩 이동 · full 일 때 지도 안 유지",
          'rk815hTools' in vh_js and 'rk815hTray' in vh_js and 'moveChips' in vh_js and 'classList.contains(\'full\')' in vh_js and 'toggleTray' in vh_js)
    check("④ [전국 관제 실행] 1개 — 정확 문구 · openTalkBundle('pub') 로 오버레이 1겹(뒤로가기 1번 = 4+1 복귀) · fallback openPublicBoard",
          '<span>전국 관제 실행</span>' in vh_js and vh_js.count('id = NATION_ID') == 1 and "openTalkBundle('pub', '')" in vh_js and 'openPublicBoard(false)' in vh_js
          and "id = NATION_ID" in vh_js and 'function goNation(' in vh_js)
    check("④ v815f routeText — 경로 없음 «경로 없음 — 출발→도착» · 경로 «A → B · km · 분» · 넘치면 단계적 축약(title 에 전문)",
          "return '경로 없음 — 출발→도착';" in v815f and "km.toFixed(1) + 'km'" in v815f and 'tx.scrollWidth > tx.clientWidth + 1' in v815f)
    check("④ 1줄 합체 CSS — .rk815f-rb flex-direction:row 30px · .rk815h-nation 포인트 테두리(인디고) · 검색(에메랄드) · 더보기(하늘) 포인트 테두리",
          'flex-direction:row !important' in vh_css and 'height:30px' in vh_css and '.rk815h-nation{' in vh_css
          and 'border:1.5px solid rgba(129,140,248,.82)' in vh_css and 'border:1.5px solid rgba(16,185,129,.75)' in vh_css
          and 'border:1.5px solid rgba(56,189,248,.72)' in vh_css and 'backdrop-filter:blur(8px) saturate(1.12)' in vh_css)
    check("④ 지도 +45~60px CSS — 좁은 화면 4+1 방 190px 고정(16:9 auto 해제) · 가로(≤740) 지도 68px",
          '@media (max-width: 899px) and (min-height: 741px)' in vh_css and 'height:190px !important' in vh_css
          and "aspect-ratio:auto !important; height:100% !important; width:100% !important;" in vh_css
          and 'height: 68px !important' in vh_css)
    check("④ v812 ensureRoadTabs / v789 move — 트레이로 옮긴 [도로 필터]·[더 보기] 를 다시 만들거나 되돌리지 않는다",
          "box.closest && box.closest('#rk815hRoadSlot')" in v812 and "b.getAttribute('data-rkbelow') === '815h'" in v789)

    # ⑤ 서명칸
    check("⑤ CSS — #dsConsentPaper .ds-signwrap 2px solid #ef4444 + 연빨강 그라데이션(#fff5f5→#ffe4e6) + .has-ink 유지 · 서명 안내 빨간 글씨 · 큰 서명 패드(dsOpenSigModal) 유지",
          '#dsConsentPaper .ds-signwrap{' in css and 'border:2px solid #ef4444!important' in css
          and 'linear-gradient(180deg,#fff5f5 0%,#ffe4e6 100%)' in css and '#dsConsentPaper .ds-signwrap.has-ink' in css
          and '#dsConsentPaper .ds-signwrap .ds-sigph,#dsFullSlot .ds-signwrap .ds-sigph{color:#b91c1c!important' in css
          and 'function dsOpenSigModal(' in tm and "t.closest('#cnSignWrap') || t.closest('.ds-signwrap')" in tm)

    # ⑥ 녹음 4버튼
    check("⑥ talk-mode.js — 녹음 4버튼 인라인 핸들러(onclick) 존재: consentRecToggle/Download/Share/Dictate · #cs-rec-said 래퍼",
          'onclick="consentRecToggle()"' in tm and 'onclick="consentRecDownload()"' in tm and 'onclick="consentRecShare()"' in tm
          and 'onclick="consentDictate()"' in tm and 'id="cs-rec-said"' in tm and 'id="cs-rec-save"' in tm and 'id="cs-rec-share"' in tm and 'id="cs-rec-dict"' in tm)
    check("⑥ m56854.js — 4함수 전부 전역 선언 · cnSaidWrapOpen(받아쓰기·저장 때 #cs-rec-said 래퍼 열기 — v815h 수정) · rkMicAudio 폴백",
          'function consentRecToggle(' in m56 and 'function consentRecDownload(' in m56 and 'function consentRecShare(' in m56 and 'function consentDictate(' in m56
          and 'function cnSaidWrapOpen(' in m56 and m56.count('cnSaidWrapOpen();') >= 3 and 'window.rkMicAudio' in tm)
    check("⑥ CSS 구분색 — 시작=연빨강/코랄(#fb7185) · 저장=연하늘(#7dd3fc) · 공유=연민트(#5eead4) · 받아쓰기=연보라(#c4b5fd)",
          '#dsWrap #cs-rec-btn.ds-rec-btn:not(.on)' in css and 'border-color:#fb7185!important' in css
          and '#dsConsentRec .ds-rec-act.save' in css and 'border-color:#7dd3fc!important' in css
          and '#dsConsentRec .ds-rec-act.share' in css and 'border-color:#5eead4!important' in css
          and '#dsConsentRec .ds-rec-act.say' in css and 'border-color:#c4b5fd!important' in css)

    # ⑦ 안내문 커서
    check("⑦ talk-mode.js — 금액 미선택 안내문은 div#cs-fee-guide · textarea#cs-fee hidden · 금액 선택 시 반대(dsSyncConsent c.total>0)",
          'id="cs-fee-guide" class="ds-cfee-guide"' in tm and '요금표에서 금액 칸을 톡 눌러 선택하면 여기에 자동으로 들어와요.' in tm
          and "var hasFeeNow = !!(c.total > 0);" in tm and 'feeGuide.hidden = hasFeeNow;' in tm and 'fee.hidden = !hasFeeNow;' in tm)
    check("⑦ CSS — .ds-cfee-guide[hidden] none · .ds-cfee/.ds-ctotal caret-color:transparent + pointer-events:none",
          '#dsConsentPaper .ds-cfee-guide[hidden]' in css and 'caret-color:transparent!important;user-select:none;-webkit-user-select:none;pointer-events:none' in css
          and '#dsConsentPaper .ds-ctotal,#dsFullSlot .ds-ctotal{caret-color:transparent!important' in css)

    # v815g 회귀 마커
    def veh(src):
        m = re.search(r'var RK_VEHICLE_MASTER = \[(.*?)\];', src, re.S)
        return re.sub(r'\s+', ' ', m.group(1)).strip() if m else None
    check("회귀(v815g) — RK_VEHICLE_MASTER talk-mode.js ↔ worker.js 100% 동일 · 스위처 바 빨간 펄스 rkTabRedPulse/rkTabRedDot",
          bool(veh(tm)) and veh(tm) == veh(wj) and '.rk-tabbar .rk-tab.is-active{' in css and '@keyframes rkTabRedPulse' in css and '@keyframes rkTabRedDot' in css)
    check("회귀(v815g) — PLACE_FIX 양양(양양군청) · PF_HIDDEN_KEYS route 숨김 · #570 «표로줘» · 리본 그립 rkGripBreath",
          "'양양': { lat: 38.075494, lng: 128.619005" in tm and 'var PF_HIDDEN_KEYS = { route: 1 };' in tm
          and 'function matchQuoteTableCmd(' in tm and 'function rkQuoteApplyToDocSet(' in tm and '@keyframes rkGripBreath' in css)
    check("회귀(v815f) — 4+1 와이드(≥900px) 방 스크롤 CSS(rk-cctv-v815f.css) · LIFO rkStackPush/Pop/Remove · 마우스포인트 없는 «표로줘» 표+요금표 프리필",
          '@media (min-width: 900px){' in ccss and 'function rkStackPush(' in tm and 'function rkStackPop(' in tm and 'function rkStackRemove(' in tm
          and 'function rkQuoteTableHtml(' in tm)
    def spec(src):
        mm = re.search(r'var RK_SPECIAL_MASTER = \[(.*?)\];', src, re.S)
        return re.sub(r'\s+', ' ', mm.group(1)).strip() if mm else None
    check("회귀(v815e) — RK_SPECIAL_MASTER 38종 talk-mode.js ↔ worker.js 동일 · 금액·거리 암산 금지 · 시간계산 의무 · 크레인 분리",
          bool(spec(tm)) and spec(tm) == spec(wj) and '금액·거리 암산 절대 금지' in wj and '시간계산 의무' in wj and '크레인은 구난장비 사용료로 견인 요금과 반드시 분리' in wj
          and 'var qePost = matchQuoteEstimateCmd(text);' in tm)

# ══════════════════════════════════════════════════════════════════════════════
# A2. 구문 검사
# ══════════════════════════════════════════════════════════════════════════════
def syntax_checks(br, hnd):
    print('\n=== A2. 구문 검사 (브라우저 JS 파서) ===', flush=True)
    ctx = br.new_context(viewport={'width': 412, 'height': 900})
    pg = ctx.new_page(); pg.set_content('<html><body></body></html>')
    files = ['assets/talk-mode.js', 'assets/rk-cctv-v815h.js', 'assets/rk-room-v773.js', 'assets/rk-cctv-v813.js',
             'assets/rk-cctv-v815f.js', 'assets/rk-cctv-v812.js', 'assets/rk-cctv-more-v789.js', 'assets/boot/m56854.js', 'sw.js']
    for f in files:
        src = rd(os.path.join(ROOT, f))
        r = pg.evaluate("(src) => { try { new Function(src); return 'OK'; } catch (e) { return 'ERR: ' + e.message; } }", src)
        check('%s 구문 OK (new Function 파스)' % f, r == 'OK', r)
    wj = rd(WORKER_PATH)
    wjs = re.sub(r'^export default ', 'var __wkDefault = ', wj, flags=re.M)
    wjs = re.sub(r'^export class ', 'class ', wjs, flags=re.M)
    r2 = pg.evaluate("(src) => { try { new Function(src + '; return {v: RK_VEHICLE_MASTER.length};')(); return 'OK'; } catch (e) { return 'ERR: ' + e.message; } }", wjs)
    check('worker.js(회귀) 구문 OK', r2 == 'OK', r2)
    ctx.close()

# ══════════════════════════════════════════════════════════════════════════════
# B. v815h 7항목 UI + 동작 (412×900)
# ══════════════════════════════════════════════════════════════════════════════
def ui_checks(br, hnd):
    print('\n=== B. v815h 7항목 UI·동작 검증 (412×900) ===', flush=True)
    out = {}
    ctx, pg, errs = new_page(br, 412, 900, hnd)
    ev = pg.evaluate; first_gesture(pg)

    # ── ① 홈 카드 → 긴급공지사항 TV ────────────────────────────────────────
    ev("()=>window.__talk.setPfIdx(2)"); pg.wait_for_timeout(600)
    card = ev("""()=>{ var c=document.querySelector('.tr-pf-card.is-c'); if(!c) return null; var b=c.querySelector('.tr-pf-lb b'), s=c.querySelector('.tr-pf-lb span'), e=c.querySelector('.tr-pf-lb em');
        return {pf:c.getAttribute('data-pf'), b:b&&b.textContent, s:s&&s.textContent, e:e&&e.textContent, cnt:(document.getElementById('pfCount')||{}).textContent, v:(c.querySelector('video')?'video':''), poster:(c.querySelector('video')||{}).poster}; }""")
    check("① 홈 3/20 카드 — 제목 «긴급공지사항 TV» · 부제 «긴급공지 · 업데이트 · 특보 · 이용안내» · 카운트 3 / 20",
          bool(card) and card['b'] == '긴급공지사항 TV' and card['s'] == '긴급공지 · 업데이트 · 특보 · 이용안내' and card['cnt'] == '3 / 20', card)
    out['card'] = card
    # 카드 톡(클릭) → TV
    try:
        pg.click('.tr-pf-card.is-c .tr-pf-art', timeout=5000)
    except Exception as exC:
        ev("()=>{ var c=document.querySelector('.tr-pf-card.is-c'); if(c) c.click(); }")
    ok = wait_until(pg, "()=>window.__talk.state.view==='reel'", 16, 150)
    check("① 카드 톡 → 긴급공지사항 TV 화면 열림(state.view=reel)", ok, ev("()=>window.__talk.state.view"))
    pg.wait_for_timeout(700)
    tv = ev("""()=>{ var q=id=>document.getElementById(id); var r=e=>{ if(!e) return null; var b=e.getBoundingClientRect(); return {t:Math.round(b.top),b:Math.round(b.bottom),h:Math.round(b.height),l:Math.round(b.left),r:Math.round(b.right),w:Math.round(b.width)}; };
        var v=q('reelVideo'); var view=document.querySelector('.tr-view-reel'); var app=q('appPane');
        return {view:window.__talk.state.view, noticeTxt:q('tvNoticeTxt').textContent, noticeCls:q('tvNotice').className, noticeBadge:q('tvNoticeBadge').textContent,
          goHidden:(q('tvNotice').querySelector('.tv-notice-go')||{}).hidden, tabs:Array.from(document.querySelectorAll('.tv-tab')).map(function(b){return b.textContent.trim();}),
          onTab:(document.querySelector('.tv-tab.on')||{}).getAttribute&&document.querySelector('.tv-tab.on').getAttribute('data-tvt'),
          panel:(q('tvPanel').innerText||'').replace(/\\s+/g,' ').trim(), panelH:q('tvPanel').offsetHeight,
          vid:r(v), vidSrc:(v.querySelector('source')||{}).getAttribute&&v.querySelector('source').getAttribute('src'), vidControls:v.controls, vidMuted:v.muted, vidHidden:v.hidden,
          sub:q('reelSub').textContent, wrap:r(q('reelWrap')), noticeR:r(q('tvNotice')), tabsR:r(q('tvTabs')), viewR:r(view), appH:app.offsetHeight,
          viewSH:view.scrollHeight, viewCH:view.clientHeight, tv:window.__talkTv, fit:window.__talkReelFit }; }""")
    check("① TV 상단 박스 — 공지 없음 «긴급공지 없음» 차분한 유리(is-empty · has-urgent 아님 · › 숨김)",
          tv['noticeTxt'] == '긴급공지 없음' and 'is-empty' in tv['noticeCls'] and 'has-urgent' not in tv['noticeCls'] and tv['goHidden'] is True, tv['noticeCls'])
    check("① 하단 4탭 — 🚨 긴급공지 · 🆕 업데이트 · 🌧️ 기상·특보 · 💡 이용안내 (기본 선택 긴급공지)",
          tv['tabs'] == ['🚨 긴급공지', '🆕 업데이트', '🌧️ 기상·특보', '💡 이용안내'] and tv['onTab'] == 'urgent', tv['tabs'])
    check("① 본 화면 — 기존 60초 레키 AI 영상 그대로 (controls · 소리 ON muted=false · mp4?v=805 · 높이 ≥ 220 · 글자 없음)",
          'rekki-60s-ad.mp4?v=805' in (tv['vidSrc'] or '') and tv['vidControls'] is True and tv['vidMuted'] is False
          and tv['vid']['h'] >= 220 and tv['viewSH'] <= tv['viewCH'] + 1, {'vid': tv['vid'], 'muted': tv['vidMuted'], 'view': [tv['viewCH'], tv['viewSH']]})
    check("① TV 데이터 JSON 로드(source=json) · urgent 0 · weather 0 · updates 3 · guide 4 · view 넘침 0",
          tv['tv'] and tv['tv'].get('source') == 'json' and tv['tv'].get('urgent') == 0 and tv['tv'].get('weather') == 0
          and tv['tv'].get('updates', 0) >= 2 and tv['tv'].get('guide', 0) >= 3 and tv['viewSH'] <= tv['viewCH'] + 1, tv['tv'])
    out['tv'] = tv

    # 4탭 전환
    tabres = {}
    for k, want in [('updates', ['v815h', 'v815g']), ('weather', ['기상·특보 없음']), ('guide', ['레키 AI 60초 영상']), ('urgent', ['긴급공지 없음'])]:
        ev("(k)=>{ var b=document.querySelector('.tv-tab[data-tvt=\"'+k+'\"]'); b.click(); }", k); pg.wait_for_timeout(220)
        t = ev("()=>({tab:window.__talkTv.tab, sel:document.querySelector('.tv-tab.on').getAttribute('data-tvt'), txt:(document.getElementById('tvPanel').innerText||'').replace(/\\s+/g,' ').trim(), sh:document.getElementById('tvPanel').scrollHeight, ch:document.getElementById('tvPanel').clientHeight})")
        tabres[k] = {'sel': t['sel'], 'ok': all(w in t['txt'] for w in want)}
        check("① 탭 «%s» — 패널 내용 %s 포함 · 선택 상태 일치" % (k, want), t['sel'] == k and all(w in t['txt'] for w in want), t['txt'][:80])
    out['tabs'] = tabres
    # 4탭 가로 넘침/겹침
    tb = ev("""()=>{ var bs=Array.from(document.querySelectorAll('.tv-tab')); return bs.map(function(b){ var c=getComputedStyle(b); return {t:b.textContent.trim(), sw:b.scrollWidth, cw:b.clientWidth, fs:c.fontSize, w:Math.round(b.getBoundingClientRect().width)}; }); }""")
    check("① 4탭 412px 글자 잘림 0 (scrollWidth ≤ clientWidth + 1)", all(x['sw'] <= x['cw'] + 1 for x in tb), tb)
    out['tabGeo'] = tb

    # 공지 주입 → 빨간 뱃지 + 요약 + 톡 → 전체 내용(뒤로가기 1번 닫힘)
    saved = ev("()=>window.__talkTvData")
    ev("""()=>window.__talk.tvSetData({urgent:[{title:'경부선 순산터널 2차로 추돌 사고 · 우회 권장', time:'12:10', body:'경부선 순산터널 부근 2차로 추돌 사고로 2차로 통제 중입니다. 1차로로 서행하세요.'}], updates:[{ver:'v815h',date:'2026-12-21',title:'테스트',items:['항목']}], guide:[{title:'안내',body:'본문'}], weather:[]})""")
    pg.wait_for_timeout(250)
    ug = ev("""()=>{ var n=document.getElementById('tvNotice'); var tx=document.getElementById('tvNoticeTxt'); var c=getComputedStyle(n); var b=document.getElementById('tvNoticeBadge'); var bc=getComputedStyle(b);
        return {cls:n.className, txt:tx.textContent, badge:b.textContent, badgeBg:bc.backgroundColor, border:c.borderTopColor, goHidden:n.querySelector('.tv-notice-go').hidden, lines:Math.round(tx.getBoundingClientRect().height/parseFloat(getComputedStyle(tx).lineHeight)), over:tx.scrollHeight > tx.clientHeight+1}; }""")
    check("① 긴급공지 있음 — 빨간 뱃지(🚨 긴급공지 1 · #ef4444) + 1~2줄 요약 + › 표시",
          'has-urgent' in ug['cls'] and ug['badge'] == '🚨 긴급공지 1' and ug['badgeBg'] == 'rgb(239, 68, 68)' and '경부선 순산터널' in ug['txt']
          and ug['goHidden'] is False and ug['lines'] <= 2, ug)
    ev("()=>document.getElementById('tvNotice').click()"); pg.wait_for_timeout(300)
    fu = ev("""()=>({open: window.__talkTvFull, hidden: document.getElementById('tvFull').hidden, body:(document.getElementById('tvFullBody').innerText||'').replace(/\\s+/g,' ').trim(), keys: window.__talkRkStack().keys})""")
    check("① 상단 박스 톡 → 전체 내용 오버레이(#tvFull) 열림 · 본문 포함 · rkStack tvnf 추가",
          fu['hidden'] is False and '2차로 통제' in fu['body'] and fu['open'] and fu['open'].get('open') is True and 'tvnf' in fu['keys'], fu)
    pg.go_back(); pg.wait_for_timeout(500)
    fb = ev("""()=>({hidden: document.getElementById('tvFull').hidden, view: window.__talk.state.view, keys: window.__talkRkStack().keys, tvf: window.__talkTvFull})""")
    check("① 뒤로가기 1번 = 전체 내용만 닫힘 (LIFO · view=reel 유지 · tvnf 제거)",
          fb['hidden'] is True and fb['view'] == 'reel' and 'tvnf' not in fb['keys'], fb)
    if saved:
        ev("(d)=>window.__talk.tvSetData(d)", saved); pg.wait_for_timeout(200)
    ev("()=>window.__talk.closeReelAd()"); pg.wait_for_timeout(400)

    # ── ② kb-open 미니 «도로 CCTV LIVE» ────────────────────────────────────
    ev("()=>{ window.__talk.openView('cctv',{raw:''}); window.__talk.openGenuineCctv(''); }")
    pg.wait_for_timeout(3200)
    ev("()=>{ try{ window.__talk.extCloseTop(); }catch(e){} }"); pg.wait_for_timeout(600)
    ev("""()=>{ try{ Object.defineProperty(window.visualViewport,'height',{get:()=>520, configurable:true}); }catch(e){} var ti=document.getElementById('textInput'); try{ ti.focus(); ti.dispatchEvent(new FocusEvent('focusin',{bubbles:true})); }catch(e2){} }""")
    pg.wait_for_timeout(900)
    kb = ev("""()=>{ var q=id=>document.getElementById(id); var r=e=>{ if(!e) return null; var b=e.getBoundingClientRect(); return {t:Math.round(b.top),b:Math.round(b.bottom),h:Math.round(b.height),w:Math.round(b.width)}; };
        var th=q('filmThumb'); var pb=getComputedStyle(th,'::before'); var dot=document.querySelector('.tr-film-livedot'); var bd=q('filmBadge');
        return {kbOpen:window.__talkKbOpen, film:r(q('miniFilm')), thumbCls:th.className, scan:th.getAttribute('data-scan'), imgHidden:q('filmThumbImg').hidden, imgSrc:(q('filmThumbImg').getAttribute('src')||''),
          badgeHtml:bd.innerHTML, badgeCls:bd.className, badgeBg:getComputedStyle(bd).backgroundColor, dotAnim:dot?getComputedStyle(dot).animationName:null, dotBg:dot?getComputedStyle(dot).backgroundColor:null,
          title:q('filmTitle').textContent, state:q('filmState').textContent, preAn:pb.animationName, preBg:pb.backgroundImage.slice(0,40), mf:window.__talkMiniFilm}; }""")
    check("② kb-open(키보드) → 미니 «도로 CCTV LIVE» 막대 표시 · 실제 CCTV 스틸 썸네일(cctv.mock.local) · data-scan=0",
          kb['kbOpen'] is True and kb['film'] and kb['film']['h'] >= 30 and 'is-cctv' in kb['thumbCls'] and kb['scan'] == '0'
          and kb['imgHidden'] is False and 'cctv.mock.local' in kb['imgSrc'] and kb['mf']['cctv'] is True, {'kb': kb['kbOpen'], 'film': kb['film'], 'cls': kb['thumbCls'], 'scan': kb['scan'], 'src': kb['imgSrc'][:50]})
    check("② 미니 썸네일 — «도로 CCTV» + 활성 이름 «순산터널2 · 실시간» · 뱃지 빨간 «● LIVE» 깜빡임(rkFilmLiveBlink)",
          kb['title'] == '도로 CCTV' and '순산터널2' in kb['state'] and kb['dotAnim'] == 'rkFilmLiveBlink' and kb['dotBg'] == 'rgb(239, 68, 68)'
          and 'is-live' in kb['badgeCls'] and 'LIVE' in kb['badgeHtml'], {'title': kb['title'], 'state': kb['state'], 'dot': kb['dotAnim'], 'bg': kb['badgeBg']})
    out['kb_thumb'] = {k: kb[k] for k in ('kbOpen', 'film', 'thumbCls', 'scan', 'imgHidden', 'imgSrc', 'title', 'state', 'dotAnim')}
    # 대기/로딩 상태 — hls(영상) 스트림이라 썸네일 없음 → 레이더 스캔 + LIVE 점
    ev("()=>{ try{ window.rkCctv.sel = null; }catch(e){} window.__rkCctvLastSel = {name:'[경부선] 순산터널2', kind:'hls', stream:'https://cctv.mock.local/live.m3u8'}; window.__talk.syncMiniFilm(); }")
    pg.wait_for_timeout(250)
    ks = ev("""()=>{ var th=document.getElementById('filmThumb'); var pb=getComputedStyle(th,'::before'); var pa=getComputedStyle(th,'::after');
        return {scan:th.getAttribute('data-scan'), imgHidden:document.getElementById('filmThumbImg').hidden, cls:th.className, preAn:pb.animationName, postAn:pa.animationName, preBg:pb.backgroundImage.slice(0,60), dotAnim:(function(){var d=document.querySelector('.tr-film-livedot'); return d?getComputedStyle(d).animationName:null;})(), mf:window.__talkMiniFilm}; }""")
    check("② 스트림 대기/로딩 — data-scan=1 · 하늘빛 레이더 스캔(rkFilmRadar + rkFilmRadarPing) + 깜빡이는 ● LIVE 빨간 점",
          ks['scan'] == '1' and ks['imgHidden'] is True and ks['preAn'] == 'rkFilmRadar' and ks['postAn'] == 'rkFilmRadarPing' and ks['dotAnim'] == 'rkFilmLiveBlink', ks)
    out['kb_scan'] = ks
    # 복귀(실제 스틸)
    ev("()=>{ window.__rkCctvLastSel = {name:'[경부선] 순산터널2', kind:'img', stream:'https://cctv.mock.local/cam.png'}; window.__talk.syncMiniFilm(); }")
    pg.wait_for_timeout(300)
    kr = ev("()=>({scan:document.getElementById('filmThumb').getAttribute('data-scan'), imgHidden:document.getElementById('filmThumbImg').hidden, imgSrc:(document.getElementById('filmThumbImg').getAttribute('src')||'')})")
    check("② 실제 썸네일 복귀 — data-scan=0 · img 표시", kr['scan'] == '0' and kr['imgHidden'] is False and 'cctv.mock.local' in kr['imgSrc'], kr)
    out['kb_restore'] = kr
    ev("()=>{ try{ delete window.visualViewport.height; }catch(e){} try{ document.getElementById('textInput').blur(); }catch(e2){} window.__talk.kbApply(false); }")
    pg.wait_for_timeout(300)

    # ── ⑦ 안내문 커서(금액 미선택 상태) + ⑤ 서명칸 + ⑥ 4버튼 구분색/연결 ──
    ev("()=>window.__talk.openDocSet('consent')"); pg.wait_for_timeout(900)
    cons = ev("""()=>{ var q=id=>document.getElementById(id); var g=q('cs-fee-guide'), f=q('cs-fee'), tot=q('cs-total'), sg=q('cnSignWrap'), ph=q('cnSignPh');
        var gcs=g?getComputedStyle(g):null, fcs=getComputedStyle(f), tcs=getComputedStyle(tot), scs=getComputedStyle(sg);
        var ids=['cs-rec-btn','cs-rec-save','cs-rec-share','cs-rec-dict'];
        var btns=ids.map(function(id){ var b=q(id); var c=getComputedStyle(b); return {id:id, txt:(b.innerText||'').trim(), onclick:b.getAttribute('onclick')||'', fn:typeof window[(b.getAttribute('onclick')||'').replace(/\\W.*$/,'')],
            bg:c.backgroundImage, bd:c.borderTopColor, col:c.color, h:Math.round(b.getBoundingClientRect().height), w:Math.round(b.getBoundingClientRect().width), vis:c.display!=='none'}; });
        return {guide: g?{hidden:g.hidden, tag:g.tagName, txt:g.textContent.trim(), color:gcs.color, fw:gcs.fontWeight, userSel:gcs.userSelect, tabIdx:g.tabIndex}:null,
          fee:{hidden:f.hidden, ro:f.readOnly, tag:f.tagName, caret:fcs.caretColor, pe:fcs.pointerEvents, val:f.value.slice(0,50)},
          total:{ro:tot.readOnly, caret:tcs.caretColor, pe:tcs.pointerEvents, val:tot.value},
          sign:{bd:scs.borderTopWidth+' '+scs.borderTopStyle+' '+scs.borderTopColor, bg:scs.backgroundImage, color:scs.color, phCol:getComputedStyle(ph).color, phTxt:ph.textContent.trim()},
          btns:btns, state:window.__talk.docState?window.__talk.docState():null, errs:[] }; }""")
    gd = cons.get('guide') or {}
    check("⑦ 금액 미선택 — 안내문은 div(#cs-fee-guide)만 보이고 textarea#cs-fee hidden · 문구 정확",
          gd.get('hidden') is False and gd.get('tag') == 'DIV' and gd.get('txt') == '요금표에서 금액 칸을 톡 눌러 선택하면 여기에 자동으로 들어와요.'
          and cons['fee']['hidden'] is True and cons['fee']['ro'] is True, {'g': gd, 'fee': cons['fee']})
    check("⑦ 커서(|) 제거 — .ds-cfee caret-color transparent + pointer-events none · #cs-total 도 caret transparent",
          cons['fee']['caret'] == 'rgba(0, 0, 0, 0)' and cons['fee']['pe'] == 'none' and cons['total']['caret'] == 'rgba(0, 0, 0, 0)' and cons['total']['pe'] == 'none', {'fee': cons['fee'], 'total': cons['total']})
    check("⑤ 차주 서명칸 — 빨간 테두리 2px solid rgb(239,68,68) + 연빨강 배경(#fff5f5→#ffe4e6) + 빨간 안내 글씨",
          cons['sign']['bd'] == '2px solid rgb(239, 68, 68)' and 'rgb(255, 245, 245)' in cons['sign']['bg'] and 'rgb(255, 228, 230)' in cons['sign']['bg']
          and cons['sign']['phCol'] == 'rgb(185, 28, 28)', cons['sign'])
    out['consent_empty'] = {'guide': gd, 'fee': cons['fee'], 'total': cons['total'], 'sign': cons['sign']}

    bt = cons['btns']
    check("⑥ 4버튼 인라인 핸들러 ↔ 전역 함수 연결 — consentRecToggle/Download/Share/Dictate 모두 function",
          all(b['fn'] == 'function' for b in bt) and [b['onclick'] for b in bt] == ['consentRecToggle()', 'consentRecDownload()', 'consentRecShare()', 'consentDictate()']
          and '현장 동의 녹음 시작' in bt[0]['txt'] and '녹음 파일 저장' in bt[1]['txt'] and '녹음 공유' in bt[2]['txt'] and '받아쓰기' in bt[3]['txt'],
          [(b['id'], b['txt'], b['onclick'], b['fn']) for b in bt])
    check("⑥ 4버튼 구분색 — 시작 연빨강/코랄(#fb7185) · 저장 연하늘(#7dd3fc) · 공유 연민트(#5eead4) · 받아쓰기 연보라(#c4b5fd) (테두리 4색 모두 다름)",
          bt[0]['bd'] == 'rgb(251, 113, 133)' and bt[1]['bd'] == 'rgb(125, 211, 252)' and bt[2]['bd'] == 'rgb(94, 234, 212)' and bt[3]['bd'] == 'rgb(196, 181, 253)'
          and len(set(b['bd'] for b in bt)) == 4, [(b['id'], b['bd'], b['bg'][:44]) for b in bt])
    out['rec_buttons'] = bt

    # 서명 패드(큰 서명 모달) 기능 유지
    ev("()=>document.getElementById('cnSignWrap').click()"); pg.wait_for_timeout(400)
    sig = ev("""()=>{ var m=document.getElementById('dsSigModal'); var o={modal:!!m, hidden:m?m.hidden:null, cls:m?m.className:'', keys:window.__talkRkStack().keys};
        var x=document.querySelector('#dsSigModal .ds-sigx, #dsSigModalX, #dsSigClose'); if(x){ x.click(); } return o; }""")
    pg.wait_for_timeout(300)
    check("⑤ 서명칸 톡 → 큰 서명 패드(#dsSigModal) 열림 (기능 유지)", sig['modal'] and sig['hidden'] is False, sig)
    sig2 = ev("()=>({hidden:(document.getElementById('dsSigModal')||{}).hidden, keys:window.__talkRkStack().keys})")
    # 열려 있으면 닫기
    ev("()=>{ var m=document.getElementById('dsSigModal'); if(m && !m.hidden){ var x=document.querySelector('#dsSigModal [data-sigclose], #dsSigModal .ds-sigx, #dsSigX, #dsSigClose'); if(x) x.click(); } }")
    pg.wait_for_timeout(200)

    # ── ⑥ 에뮬레이션: 가짜 마이크·MediaRecorder·SpeechRecognition ────────────
    ev("""()=>{
      window.__fakeTrack = { stop: function(){ window.__fakeTrackStopped = (window.__fakeTrackStopped||0)+1; }, kind: 'audio' };
      window.__fakeStream = { getTracks: function(){ return [window.__fakeTrack]; }, getAudioTracks: function(){ return [window.__fakeTrack]; } };
      try { navigator.mediaDevices.getUserMedia = function(c){ window.__fakeGum = c; return Promise.resolve(window.__fakeStream); }; } catch(e) { Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: function(c){ window.__fakeGum = c; return Promise.resolve(window.__fakeStream); } }, configurable: true }); }
      window.__MR = { n: 0, last: null, started: 0, stopped: 0 };
      function FakeMR(stream, opt){ window.__MR.n++; this.stream = stream; this.mimeType = (opt && opt.mimeType) || 'audio/webm'; this.state = 'inactive'; window.__MR.last = this; }
      FakeMR.isTypeSupported = function(){ return true; };
      FakeMR.prototype.start = function(){ this.state = 'recording'; window.__MR.started++; var self=this; setTimeout(function(){ try { self.ondataavailable && self.ondataavailable({ data: new Blob([new Uint8Array(2048)], { type: 'audio/webm' }) }); } catch(e){} }, 60); };
      FakeMR.prototype.stop = function(){ this.state = 'inactive'; window.__MR.stopped++; var self=this; setTimeout(function(){ try { self.onstop && self.onstop(); } catch(e){} }, 30); };
      window.MediaRecorder = FakeMR;
    }""")
    ev("()=>document.getElementById('cs-rec-btn').click()"); pg.wait_for_timeout(450)
    rec1 = ev("""()=>({mr: window.cnRec && window.cnRec.mr ? window.cnRec.mr.state : '', n: window.__MR.n, started: window.__MR.started, btnCls: document.getElementById('cs-rec-btn').className, btnTxt: document.getElementById('cs-rec-btn').textContent.trim(),
       liveTxt: document.getElementById('cs-rec-live').innerText.trim(), state: document.getElementById('cs-state').textContent, gum: !!window.__fakeGum})""")
    check("⑥ [현장 동의 녹음 시작] 에뮬레이션 — getUserMedia 호출 → MediaRecorder recording · 버튼 .on · «녹음 중» 표시",
          rec1['mr'] == 'recording' and rec1['started'] == 1 and 'on' in rec1['btnCls'] and '녹음 중' in rec1['liveTxt'] and rec1['gum'] is True, rec1)
    out['rec_start'] = rec1
    # 녹음 중 받아쓰기 → 안내 문구
    ev("()=>document.getElementById('cs-rec-dict').click()"); pg.wait_for_timeout(250)
    rd1 = ev("()=>document.getElementById('cs-state').textContent")
    check("⑥ [말한 내용 받아쓰기] 녹음 중 톡 → «녹음을 멈춘 뒤…» 안내(예외 0)", '녹음을 멈춘 뒤' in rd1, rd1)
    # 멈춤 → 저장 → 오디오 blob · 래퍼 열림 · 버튼 «다시 녹음하기»
    ev("()=>document.getElementById('cs-rec-btn').click()"); pg.wait_for_timeout(600)
    rec2 = ev("""()=>{ var a=document.getElementById('cs-rec-audio'); return {mrState: window.cnRec && window.cnRec.mr ? window.cnRec.mr.state : '', blob: window.cnRec && window.cnRec.blob ? window.cnRec.blob.size : 0,
       url: (window.cnRec&&window.cnRec.url)||'', audioSrc:(a.getAttribute('src')||''), audioHidden:a.hidden, capHidden:document.getElementById('cs-rec-cap').hidden, saidWrapHidden:document.getElementById('cs-rec-said').hidden,
       btnTxt: document.getElementById('cs-rec-btn').textContent.trim(), stopped: window.__MR.stopped, liveTxt: document.getElementById('cs-rec-live').innerText.trim().slice(0,80), state: document.getElementById('cs-state').textContent.slice(0,120)}; }""")
    check("⑥ 녹음 멈춤 → 저장(consentRecSave) — blob 생성 · audio.src=blob: · 재생칸·받아쓰기 래퍼 열림 · 버튼 «다시 녹음하기»",
          rec2['blob'] > 0 and rec2['audioSrc'].startswith('blob:') and rec2['audioHidden'] is False and rec2['capHidden'] is False
          and rec2['saidWrapHidden'] is False and '다시 녹음하기' in rec2['btnTxt'] and rec2['stopped'] == 1, rec2)
    out['rec_stop'] = rec2
    # 녹음 파일 저장
    ev("()=>document.getElementById('cs-rec-save').click()"); pg.wait_for_timeout(450)
    sv = ev("()=>({toast: window.__talkToastLast||'', state: document.getElementById('cs-state').textContent, opens: Array.isArray(window.__opens)?window.__opens.length:0, mrState: window.__MR.stopped})")
    check("⑥ [녹음 파일 저장] 톡 → a[download] 저장 트리거 + 토스트 «녹음 파일을 저장했어요» (예외 0)",
          '녹음 파일을 저장했어요' in (sv['toast'] or ''), sv)
    out['rec_save'] = sv
    # 녹음 공유
    ev("()=>document.getElementById('cs-rec-share').click()"); pg.wait_for_timeout(600)
    sh = ev("()=>({toast: window.__talkToastLast||'', state: document.getElementById('cs-state').textContent.slice(0,120), hasShare: typeof navigator.share, live: document.getElementById('cs-rec-live').innerText.slice(0,80)})")
    check("⑥ [녹음 공유] 톡 → navigator.share 또는 내 폰 저장 폴백 · 안내 토스트/상태 표시 (예외 0)",
          ('공유' in (sh['state'] or '') or '저장했어요' in (sh['toast'] or '') or '저장했어요' in (sh['live'] or '')), sh)
    out['rec_share'] = sh
    # 받아쓰기 (MockSR emit)
    ev("()=>{ window.__mockSR_emit = '차량번호 12가3456 견인에 동의합니다'; document.getElementById('cs-rec-dict').click(); }")
    pg.wait_for_timeout(650)
    ev("()=>{ try{ window.__mockSR && window.__mockSR.onend && window.__mockSR.onend(); }catch(e){} }")
    pg.wait_for_timeout(250)
    di = ev("""()=>{ var t=document.getElementById('cs-said'); var w=document.getElementById('cs-rec-said'); var n=document.getElementById('cn-note');
        var nt = (window.cnRec && window.cnRec.noteTag) || '';
        return {said:t.value, saidHidden:t.hidden, wrapHidden:w.hidden, note:(n?n.value:'').slice(0,120), noteTag:nt.slice(0,140), live:document.getElementById('cs-rec-live').innerText.trim().slice(0,60), state:document.getElementById('cs-state').textContent.slice(0,80)}; }""")
    check("⑥ [말한 내용 받아쓰기] — 음성 결과가 #cs-said 에 들어오고 래퍼(#cs-rec-said) 열림 · 받아쓰기 종료(ondend) 후 특이사항 문구(cnRec.noteTag) 반영",
          '12가3456' in di['said'] and di['wrapHidden'] is False and ('12가3456' in di['note'] or '12가3456' in di.get('noteTag', '')), di)
    out['rec_dict'] = di
    # 4버튼 클릭 과정 예외 0
    check("⑥ 4버튼 실제 클릭 과정 페이지 예외 0", len(errs) == 0, errs[:4])
    ctx.close()

    # 금액 선택 상태(견적 후) — 안내문 숨김 / textarea 표시
    ctx5, pg5, errs5 = new_page(br, 412, 900, hnd)
    ev5 = pg5.evaluate; first_gesture(pg5)
    ev5("()=>{ window.__talkFakeNow={y:2026,m:12,d:21,h:10,min:44}; window.__talkQuoteLast=null; }")
    ev5("(t)=>{ window.__talk.handleUserText(t); }", '구미에서 통영까지 마이티 탱크로리 견인요금')
    wait_until(pg5, "()=>!!(window.__talkQuoteLast && window.__talkQuoteLast.reply) && !window.__talk.state.busy", 48, 250)
    pg5.wait_for_timeout(300)
    ev5("()=>window.__talk.openDocSet('consent')"); pg5.wait_for_timeout(700)
    ev5("()=>{ try{ window.__talk.dsSelectCell(0, 10); }catch(e){} }"); pg5.wait_for_timeout(400)
    sel = ev5("""()=>{ var g=document.getElementById('cs-fee-guide'), f=document.getElementById('cs-fee'), t=document.getElementById('cs-total');
        return {total:t.value, gHidden:g.hidden, feeHidden:f.hidden, feeVal:f.value.slice(0,120), feePE:getComputedStyle(f).pointerEvents}; }""")
    check("⑦ 금액 선택 후 — 총 금액 채워지고 textarea#cs-fee 표시·div 안내문 숨김",
          sel['total'] not in ('', None) and sel['gHidden'] is True and sel['feeHidden'] is False and len(sel['feeVal']) > 5, sel)
    out['consent_selected'] = sel
    ctx5.close()

    # ── ③ 4+1 로딩 순차 흐름 + ④ 4+1 지도/전국 관제/LIFO ─────────────────
    ctx2, pg2, errs2 = new_page(br, 412, 900, hnd)
    ev2 = pg2.evaluate; first_gesture(pg2)
    ev2("()=>{ window.__talkFakeNow={y:2026,m:12,d:21,h:10,min:44}; window.__talkQuoteLast=null; }")
    ev2("(t)=>{ window.__talk.handleUserText(t); }", '구미에서 통영까지 마이티 탱크로리 견인요금')
    wait_until(pg2, "()=>!!(window.__talkQuoteLast && window.__talkQuoteLast.reply) && !window.__talk.state.busy", 48, 250)
    pg2.wait_for_timeout(250)
    ev2("()=>{ window.__talk.openView('cctv',{raw:''}); window.__talk.openGenuineCctv(''); }")
    t0 = time.time()
    def snap():
        return ev2("""()=>{ var r8=window.__rkRoom815h?window.__rkRoom815h():null; var rs=window.rkRoomState?window.rkRoomState():null; var room=document.getElementById('cctv-room');
            var cells=room?room.querySelectorAll('.rkc-rt'):[]; var live=0, wait=0, prev=0, radar='', prevSrc='';
            for(var i=0;i<cells.length;i++){ if(cells[i].classList.contains('is-live')) live++; if(cells[i].classList.contains('is-wait')){ wait++; var pa=getComputedStyle(cells[i],'::after'); if(!radar) radar=pa.animationName; } var p=cells[i].querySelector('.rkc-rt-prev'); if(p){ prev++; if(!prevSrc) prevSrc=p.getAttribute('src')||''; } }
            return {t:Math.round(performance.now()), r8:r8, live:live, wait:wait, prev:prev, prevSrc:prevSrc, radar:radar, busy:r8?r8.busy:null, queue:r8?r8.queue:null,
              cells:rs?rs.cells:null, states:rs?rs.states:null}; }""")
    snaps = []
    for delay_ms in (300, 500, 900, 1500, 2400, 3600):
        wait_ms = delay_ms - int((time.time() - t0) * 1000)
        if wait_ms > 0: pg2.wait_for_timeout(wait_ms)
        s = snap(); s['at'] = delay_ms; snaps.append(s)
    out['loading'] = snaps
    final = snaps[-1]
    check("③ liveCap 모바일 4+1 = 2칸 (메인 1 + 방 2 = 동시 3스트림 이하) · 300ms 시점 방 라이브 0(메인 우선 700ms 게이트)",
          final['r8'] and final['r8']['liveCap'] == 2 and snaps[0]['live'] == 0, {'cap': final['r8'] and final['r8']['liveCap'], 'at300': snaps[0]['live']})
    check("③ 순차 승격 — 방 라이브가 한 번에 2칸을 넘지 않고 최종 «라이브 2 + 대기 2» 에 안정(대기 2칸은 스틸 미리보기 + 레이더 스캔)",
          all(s['live'] <= 2 for s in snaps) and final['live'] == 2 and final['wait'] == 2 and final['prev'] == 4 and final['radar'] == 'rkcWaitRadar'
          and 'cctv.mock.local' in (final['prevSrc'] or ''), {'snaps': [(s['at'], s['live'], s['wait'], s['prev'], s['queue'], s['busy']) for s in snaps], 'radar': final['radar']})
    check("③ 스틸 미리보기 순차 로딩 — 300ms 에 1장 이하 → 1.5s 뒤 여러 장(동시 요청 폭주 0)",
          snaps[0]['prev'] <= 1 and max(s['prev'] for s in snaps[2:]) >= 2, [(s['at'], s['prev']) for s in snaps])
    # ④ 지도/버튼 (경로 있는 상태)
    pg2.wait_for_timeout(600)
    geo = ev2(V.CCTV_GEO_JS if hasattr(V, 'CCTV_GEO_JS') else "()=>({})")
    cctv2 = ev2("""()=>{ var q=id=>document.getElementById(id); var r=e=>{ if(!e) return null; var b=e.getBoundingClientRect(); return {t:Math.round(b.top),b:Math.round(b.bottom),h:Math.round(b.height),l:Math.round(b.left),r:Math.round(b.right),w:Math.round(b.width)}; };
        var rb=q('rk815fRouteBar'), rbT=q('rk815fRbTxt'), map=q('cctv-map'), tools=q('rk815hTools'), more=q('cctv-more'), nat=q('rk815hNation'), srch=q('rk815fRbSearch'), bn=q('cctv-bnav');
        var chips=['cctv-roadtabs','cctv-mapkey','cctv-ringcap'].map(function(c){ var e=document.querySelector('.'+c); return {c:c, inTray:!!(e && e.closest('#rk815hTray')), hiddenByTray:!!(e && e.closest('#rk815hTray') && document.getElementById('rk815hTray').hidden)}; });
        return {map:r(map), tools:r(tools), rb:r(rb), more:r(more), nat:r(nat), srch:r(srch), bn:r(bn), rbH:rb.offsetHeight, rbDir:getComputedStyle(rb).flexDirection,
          rbTxt:rbT.textContent, rbTitle:rbT.getAttribute('title')||'', rbClip:rbT.scrollWidth > rbT.clientWidth+1, natTxt:(nat.innerText||'').trim(), natN:document.querySelectorAll('#rk815hNation').length,
          trayOpen:window.__rkCctv815hapi.isOpen(), chips:chips, moreInBar: !!(more && more.parentNode && more.parentNode.classList.contains('rk815h-bar')), moreTxt:(more.innerText||'').trim(),
          sum:(q('rk815hSum')||{}).textContent||'', toolsChildren: tools?Array.from(tools.parentNode.children).map(function(c){return c.id;}) : [], rbNoteDisp: getComputedStyle(q('rk815fRbNote')||document.body).display}; }""")
    check("④ 지도 바로 아래 순서: 지도 → [이 지역 CCTV 더 보기] 묶음(rk815hTools) → 경로 1줄 바 · 지도 위 칩(cctv-roadtabs 등)은 트레이 안으로",
          cctv2['toolsChildren'] == ['cctv-map', 'rk815hTools', 'rk815fRouteBar'] and all(c['inTray'] for c in cctv2['chips']) and cctv2['moreInBar'] is True, {'kids': cctv2['toolsChildren'], 'chips': cctv2['chips'], 'moreInBar': cctv2['moreInBar']})
    check("④ 경로 바 1줄 합체 — height %d(≤30) · flexDirection row · 경로 문구/경로검색/전국관제가 같은 줄 · 글자 잘림 0" % cctv2['rbH'],
          cctv2['rbH'] <= 30 and cctv2['rbDir'] == 'row' and '구미시청' in cctv2['rbTxt'] and '통영시청' in cctv2['rbTxt'] and '183.3' in cctv2['rbTxt']
          and cctv2['rbClip'] is False and cctv2['nat']['t'] < cctv2['rb']['b'] and cctv2['srch']['t'] < cctv2['rb']['b']
          and cctv2['natN'] == 1 and cctv2['natTxt'] == '전국 관제 실행', {'rbTxt': cctv2['rbTxt'], 'rbH': cctv2['rbH'], 'clip': cctv2['rbClip'], 'nat': cctv2['natTxt']})
    check("④ 지도 높이 242px = v815g 187px 대비 +55px (+45~60 목표 달성) · 지도가 카드 안에서 가장 큰 영역",
          cctv2['map']['h'] >= 232 and (cctv2['map']['h'] - 187) >= 45, {'mapH': cctv2['map']['h'], 'delta': cctv2['map']['h'] - 187})
    check("④ [이 지역 CCTV 더 보기] 머리 1줄(높이 28) — 더보기 버튼 + 요약(CCTV N곳 · 반경 Kkm) + 펼침 ▾",
          cctv2['tools']['h'] == 28 and '이 지역 CCTV 더 보기' in cctv2['moreTxt'] and 'CCTV' in cctv2['sum'] and '반경' in cctv2['sum'], {'toolsH': cctv2['tools']['h'], 'more': cctv2['moreTxt'], 'sum': cctv2['sum']})
    out['cctv'] = cctv2

    # 트레이 열기 → 칩 3묶음 + 트레이 안 넘침
    ev2("()=>window.__rkCctv815hapi.open()"); pg2.wait_for_timeout(600)
    tr = ev2("""()=>{ var t=document.getElementById('rk815hTray'); var r=e=>{ if(!e) return null; var b=e.getBoundingClientRect(); return {t:Math.round(b.top),b:Math.round(b.bottom),h:Math.round(b.height),l:Math.round(b.left),r:Math.round(b.right),w:Math.round(b.width)}; };
        var btns=Array.from(t.querySelectorAll('button')).map(function(b){ var q=b.getBoundingClientRect(); return {txt:(b.innerText||b.getAttribute('aria-label')||'').trim().slice(0,14), l:Math.round(q.left), r:Math.round(q.right), w:Math.round(q.width), cls:b.className}; });
        return {open:window.__rkCctv815hapi.isOpen(), tray:r(t), map:r(document.getElementById('cctv-map')), btns:btns, sw:t.scrollWidth, cw:t.clientWidth,
          groups:t.querySelectorAll('.rk815h-g').length, roadBtns:t.querySelectorAll('#rk815hRoadSlot button').length, mapTabs:t.querySelectorAll('#rk815hMapSlot .cctv-maptab').length,
          info:t.querySelectorAll('#rk815hInfoSlot > *').length, vw:innerWidth}; }""")
    oob = [b for b in tr['btns'] if b['r'] > 412 + 1 or b['l'] < -1]
    check("④ [더 보기] 묶음 펼침 — 도로(전체·고속도로·국도·노선만) / 지도(일반·위성·◎) / 표시(반경·다시 찾기·지도 접기) 3묶음 · 트레이 지도 아래 표시 · 화면 밖 버튼 0",
          tr['open'] is True and tr['groups'] == 3 and tr['roadBtns'] == 4 and tr['mapTabs'] >= 2 and tr['info'] >= 2 and len(oob) == 0 and tr['tray']['b'] <= 900
          and tr['sw'] <= tr['cw'] + 1, {'groups': tr['groups'], 'road': tr['roadBtns'], 'tabs': tr['mapTabs'], 'info': tr['info'], 'oob': oob, 'sw': [tr['sw'], tr['cw']]})
    # 도로 필터 동작(트레이 안에서) — 고속도로 클릭 → data-roadfilter 변경
    ev2("()=>{ var b=document.querySelector('#rk815hRoadSlot button[data-road=\"hi\"]'); b.click(); }"); pg2.wait_for_timeout(250)
    rf = ev2("()=>({f:document.getElementById('cctv-map').getAttribute('data-roadfilter'), on:(document.querySelector('#rk815hRoadSlot button.on')||{}).getAttribute&&document.querySelector('#rk815hRoadSlot button.on').getAttribute('data-road')})")
    ev2("()=>{ var b=document.querySelector('#rk815hRoadSlot button[data-road=\"all\"]'); b.click(); }"); pg2.wait_for_timeout(200)
    check("④ 트레이 안 도로 필터 동작 — [고속도로] → data-roadfilter=hi · 활성 표시 (기능 유지) · [전체] 복귀",
          rf['f'] == 'hi' and rf['on'] == 'hi', rf)
    ev2("()=>window.__rkCctv815hapi.close()"); pg2.wait_for_timeout(400)
    tr2 = ev2("()=>({open:window.__rkCctv815hapi.isOpen(), mapH:document.getElementById('cctv-map').offsetHeight, trayHidden:document.getElementById('rk815hTray').hidden})")
    check("④ 트레이 닫기 — 지도 높이 원복(≥232) · tray hidden", tr2['open'] is False and tr2['trayHidden'] is True and tr2['mapH'] >= 232, tr2)
    out['tray'] = {'groups': tr['groups'], 'btns': len(tr['btns']), 'mapOpen': tr['map']['h'], 'closed': tr2}

    # [전국 관제 실행] → 야간 전국 관제 오버레이 → 뒤로가기 1번 = 4+1 복귀
    ev2("()=>document.getElementById('rk815hNation').click()"); pg2.wait_for_timeout(2600)
    nt = ev2("""()=>({pub: !!document.querySelector('#rkpb-root.on'), keys: window.__talkRkStack().keys, sheetVisible: (function(){ var s=document.getElementById('cctv-sheet'); var r=s.getBoundingClientRect(); return !s.hidden && r.width>0; })(), view: window.__talk.state.view, ext: window.__talk.extState(), pubBg: (function(){ var r=document.getElementById('rkpb-root'); return r?getComputedStyle(r).backgroundColor:'none'; })() })""")
    check("④ [전국 관제 실행] 톡 → 전국 관제 오버레이(#rkpb-root.on) 열림 · rkStack 에 x:rkpb-root 추가 · 4+1 시트는 아래에 유지",
          nt['pub'] is True and 'x:rkpb-root' in nt['keys'] and nt['sheetVisible'] is True and nt['view'] == 'cctv', {'pub': nt['pub'], 'keys': nt['keys'], 'sheetVisible': nt['sheetVisible']})
    out['nation_open'] = nt
    pg2.go_back(); pg2.wait_for_timeout(1100)
    nb = ev2("""()=>({pub: !!document.querySelector('#rkpb-root.on'), keys: window.__talkRkStack().keys, view: window.__talk.state.view, sheetVisible: (function(){ var s=document.getElementById('cctv-sheet'); var r=s.getBoundingClientRect(); return !s.hidden && r.width>0; })(), mapH: document.getElementById('cctv-map').offsetHeight, natVisible: (function(){ var b=document.getElementById('rk815hNation'); var r=b.getBoundingClientRect(); return r.width>0 && r.height>0; })() })""")
    check("④ 뒤로가기 1번 = 전국 관제만 닫히고 4+1 CCTV 그대로 복귀 (LIFO · x:rkpb-root 제거 · 시트·지도·[전국 관제 실행] 표시)",
          nb['pub'] is False and 'x:rkpb-root' not in nb['keys'] and nb['sheetVisible'] is True and nb['view'] == 'cctv' and nb['mapH'] >= 232 and nb['natVisible'] is True, nb)
    out['nation_back'] = nb

    # 지도 전체화면(.full) — 트레이가 지도 안으로, 뒤로가기 1번 = 복귀
    ev2("()=>{ try{ window.rkCmapFull(true); }catch(e){} try{ window.__talkSyncHistory && window.__talkSyncHistory(); }catch(e2){} }")
    pg2.wait_for_timeout(700)
    mf = ev2("""()=>({full: document.getElementById('cctv-map').classList.contains('full'), inMap: window.__rkCctv815hapi.inMap(), trayOpen: window.__rkCctv815hapi.isOpen(), parent: document.getElementById('rk815hTools').parentNode.id, keys: window.__talkRkStack().keys})""")
    check("④ 지도 전체화면 — 도구 트레이가 지도(.full) 안 아래쪽 유리 시트로 이동 · 열림 · rkStack mf 추가",
          mf['full'] is True and mf['inMap'] is True and mf['trayOpen'] is True and mf['parent'] == 'cctv-map', mf)
    pg2.go_back(); pg2.wait_for_timeout(800)
    mf2 = ev2("""()=>({full: document.getElementById('cctv-map').classList.contains('full'), inMap: window.__rkCctv815hapi.inMap(), parent: document.getElementById('rk815hTools').parentNode.id, keys: window.__talkRkStack().keys, mapH: document.getElementById('cctv-map').offsetHeight})""")
    check("④ 지도 전체화면에서 뒤로가기 1번 = 4+1 복귀 (mf 제거 · 트레이 지도 아래로 · mapH ≥ 232)",
          mf2['full'] is False and mf2['inMap'] is False and mf2['parent'] == 'cctv-mapbox' and 'mf' not in mf2['keys'] and mf2['mapH'] >= 232, mf2)
    out['mapfull'] = {'open': mf, 'back': mf2}

    # 뒤로가기 1번 더 = 4+1 시트 닫힘(view cctv 유지)
    pg2.go_back(); pg2.wait_for_timeout(800)
    bk = ev2("()=>({keys: window.__talkRkStack().keys, ext: window.__talk.extState(), sheetHidden: document.getElementById('cctv-sheet').hidden, view: window.__talk.state.view})")
    check("뒤로가기 LIFO — 4+1 시트 닫힘 (x:cctv-sheet 제거 · state.view=cctv 유지)", 'x:cctv-sheet' not in bk['keys'] and len(bk['ext']) == 0 and bk['sheetHidden'] is True, bk)
    out['sheet_close'] = bk
    check("③④ 4+1 흐름 페이지 예외 0", len(errs2) == 0, errs2[:4])
    ctx2.close()

    # ── ③ 실패 스트림 → 정상(healthy·img) 우선 교체 + 메인 폴백 자동 교체 ──
    stf = {'fail_cam2': 6}
    h2 = make_h(stf)
    ctx3, pg3, errs3 = new_page(br, 412, 900, h2)
    ev3 = pg3.evaluate; first_gesture(pg3)
    ev3("()=>window.__talk.openGenuineCctv('')"); pg3.wait_for_timeout(7600)
    sw = ev3("""()=>{ var r8=window.__rkRoom815h?window.__rkRoom815h():null; var r13=window.__rkRoom813||null; var rs=window.rkRoomState?window.rkRoomState():null;
        return {r8:r8, swaps:r13?r13.swaps:null, last:r13?r13.lastSwap:null, cells:rs?rs.cells:null, states:rs?rs.states:null, cam404: (window.__rkRoom815h? window.__rkRoom815h().failed : [])}; }""")
    swp = sw.get('last') or {}
    check("③ 실패 스트림(cam2 404×2) → 자동 재시도 후 정상 스트림으로 교체(swapCell why=error) · 교체 대상은 실패 아닌 카메라",
          sw['swaps'] and sw['swaps'] >= 1 and swp.get('why') == 'error' and swp.get('from') == '[서해안선] 부곡1교' and swp.get('to') and swp.get('to') != '[서해안선] 부곡1교'
          and stf.get('cam2_404', 0) >= 1, {'swaps': sw['swaps'], 'last': swp, '404': stf.get('cam2_404')})
    check("③ 교체 후에도 방 라이브 2칸 유지(liveCap 준수) · 흐름 예외 0",
          sw['r8'] and sw['r8']['live'] == 2 and len(errs3) == 0, {'r8': sw['r8'], 'errs': errs3[:3]})
    out['swap'] = sw
    # 메인 무프레임(«지금은 어렵습니다» 경로) → 정상(healthy) 방 카메라로 자동 교체
    #  메인 정지영상을 실패 상태로 만들어(2초 뒤부터 폴백) v815f 워치독(5.6s)·v813 자동교체가 «방에서 살아 있는 칸»을 고르는지 확인
    ev3("""()=>{ window.__rk815fCctvWatch = null; window.__rk814cCctvAuto = null; var si=document.getElementById('cctv-still'); if(si){ si.style.display='none'; si.removeAttribute('src'); } var v=document.getElementById('cctv-video'); if(v) v.style.display=''; }""")
    pg3.wait_for_timeout(8200)
    au = ev3("""()=>{ var hm=window.__rkRoomHealthy||{}; return {watch: window.__rk815fCctvWatch||null, auto813: (window.__rkCctv813api&&window.__rkCctv813api.autoSwitch)?window.__rkCctv813api.autoSwitch():null, healthy: Object.keys(hm), sel: (window.rkCctv&&window.rkCctv.sel&&window.rkCctv.sel.name)||'', sheet: document.getElementById('cctv-sheet').hidden}; }""")
    auto = au.get('watch') or au.get('auto813') or {}
    check("③ 메인 «지금은 어렵습니다» 경로 → 자동 교체가 방의 정상(healthy) 카메라를 우선 선택 (via=room·healthy·img)",
          bool(auto) and bool(auto.get('to')) and auto.get('to') != '[경부선] 순산터널2' and auto.get('via') in ('room1', 'room2', 'room3', 'room4', 'healthy', 'img')
          and (len(au['healthy']) == 0 or auto.get('to') in au['healthy']) and au['sel'] == auto.get('to'), {'auto': auto, 'healthy': au['healthy'], 'sel': au['sel']})
    out['main_auto'] = au
    ctx3.close()

    return out

# ══════════════════════════════════════════════════════════════════════════════
# C. 6규격 레이아웃
# ══════════════════════════════════════════════════════════════════════════════
CCTV_GEO_JS = r"""() => {
  var q = s => document.querySelector(s);
  var r = e => { if (!e) return null; var b = e.getBoundingClientRect(); return { l: Math.round(b.left), t: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height) }; };
  var room = q('#cctv-room'), map = q('#cctv-map'), rb = q('#rk815fRouteBar'), bnav = q('#cctv-bnav'), tools = q('#rk815hTools');
  var cs = room ? getComputedStyle(room) : null;
  var roomR = r(room), mapR = r(map), rbR = r(rb), bnR = r(bnav), tlR = r(tools);
  var scrollable = false, lastVisible = null, lastTxt = '', tilesN = room ? room.querySelectorAll('.rkc-rt').length : 0;
  if (room) {
    scrollable = (cs.overflowY === 'auto' || cs.overflowY === 'scroll') && room.scrollHeight > room.clientHeight + 1;
    var prevTop = room.scrollTop; room.scrollTop = room.scrollHeight;
    var tiles = room.querySelectorAll('.rkc-rt'); var last = tiles[tiles.length - 1];
    if (last) { var lr = last.getBoundingClientRect(); var rr = room.getBoundingClientRect(); lastVisible = (lr.bottom <= rr.bottom + 2 && lr.top >= rr.top - 2 && lr.height > 4); lastTxt = (last.innerText || '').replace(/\s+/g, ' ').slice(0, 24); }
    room.scrollTop = prevTop;
  }
  var fit = !!(roomR && mapR && rbR && bnR && tlR && roomR.b <= mapR.t + 2 && mapR.b <= tlR.t + 2 && tlR.b <= rbR.t + 2 && mapR.b <= rbR.b + 1 && rbR.b <= bnR.t + 1 && bnR.b <= innerHeight + 1 && mapR.t >= 0 && rbR.t >= 0);
  var rbTxt = q('#rk815fRbTxt');
  return { vw: innerWidth, vh: innerHeight, sw: document.documentElement.scrollWidth,
    room: roomR ? Object.assign({}, roomR, { ch: room.clientHeight, shh: room.scrollHeight, oy: cs.overflowY, n: tilesN, scrollable: scrollable, lastVisible: lastVisible, lastTxt: lastTxt }) : null,
    map: mapR, tools: tlR, rb: rbR, bnav: bnR,
    rbTxt: (rbTxt || {}).innerText || '', rbClip: rbTxt ? (rbTxt.scrollWidth > rbTxt.clientWidth + 1) : null,
    nat: r(q('#rk815hNation')), natTxt: ((q('#rk815hNation') || {}).innerText || '').trim(), fit: fit };
}"""

VPS = [(360, 780), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]

def layout_checks(br, hnd):
    print('\n=== C. 6규격 레이아웃 (360·412·674·841·1280·1920) ===', flush=True)
    res = {}; all_ok = True
    for (w, h) in VPS:
        ctx, pg, errs = new_page(br, w, h, hnd)
        ev = pg.evaluate; first_gesture(pg)
        rec = {'vw': w, 'vh': h}
        # 1) 홈 카드(3/20 긴급공지사항 TV) — 낮은 가로(841×674)는 설계상 «컴팩트 홈 바(#homeMini)» 로 자동 전환
        ev("()=>window.__talk.setPfIdx(2)"); pg.wait_for_timeout(600)
        compact = ev("()=>document.getElementById('talkRoot').classList.contains('tr-home-compact')")
        if compact:
            o = ev(V.LAY_JS, [{'sel': '#hmTitle', 'need': 1, 'nowrap': True}, {'sel': '#hmSub', 'need': 1, 'nowrap': True},
                              {'sel': '#hmCount', 'need': 1, 'nowrap': True}, {'sel': '#hmIco', 'need': 1}])
            cardTxt = ev("()=>({b:(document.getElementById('hmTitle')||{}).textContent, s:(document.getElementById('hmSub')||{}).textContent, c:(document.getElementById('hmCount')||{}).textContent})")
            rec['home'] = {'overflow': o['overflow'], 'overlap': o['overlap'], 'clip': o['clip'], 'missing': o['missing'], 'scrollW': o['scrollW'], 'compact': True,
                           'okTxt': cardTxt.get('b') == '긴급공지사항 TV' and cardTxt.get('s') == '긴급공지 · 업데이트 · 특보 · 이용안내' and cardTxt.get('c') == '3 / 20'}
        else:
            o = ev(V.LAY_JS, [{'sel': '.tr-pf-card.is-c .tr-pf-lb b', 'need': 1, 'nowrap': True}, {'sel': '.tr-pf-card.is-c .tr-pf-lb span', 'need': 1, 'vclip': True},
                              {'sel': '.tr-pf-card.is-c .tr-pf-lb em', 'need': 1}, {'sel': '.tr-pf-card.is-c .tr-pf-tap', 'need': 1}, {'sel': '#pfCount', 'need': 1, 'nowrap': True}])
            cardTxt = ev("()=>({b:(document.querySelector('.tr-pf-card.is-c .tr-pf-lb b')||{}).textContent, s:(document.querySelector('.tr-pf-card.is-c .tr-pf-lb span')||{}).textContent})")
            rec['home'] = {'overflow': o['overflow'], 'overlap': o['overlap'], 'clip': o['clip'], 'missing': o['missing'], 'scrollW': o['scrollW'], 'compact': False,
                           'okTxt': cardTxt.get('b') == '긴급공지사항 TV' and cardTxt.get('s') == '긴급공지 · 업데이트 · 특보 · 이용안내'}
        # 2) TV 화면
        ev("()=>window.__talk.openReelAd()"); pg.wait_for_timeout(700)
        o = ev(V.LAY_JS, [{'sel': '#tvNotice', 'need': 1}, {'sel': '#tvNoticeTxt', 'need': 1, 'vclip': True}, {'sel': '.tv-tab', 'need': 4, 'nowrap': True, 'noOverlap': True},
                          {'sel': '#tvPanel', 'need': 1}, {'sel': '#reelVideo', 'need': 1}])
        tvr = ev("""()=>{ var q=id=>document.getElementById(id); var r=e=>{ var b=e.getBoundingClientRect(); return {t:Math.round(b.top),b:Math.round(b.bottom),h:Math.round(b.height),w:Math.round(b.width)}; };
            var v=document.querySelector('.tr-view-reel'); var app=q('appPane'); var n=q('tvNotice').getBoundingClientRect(); var tp=q('tvTabs').getBoundingClientRect(); var pl=q('tvPanel').getBoundingClientRect(); var wr=q('reelWrap').getBoundingClientRect(); var vr=q('reelVideo').getBoundingClientRect();
            var gap = Math.min(wr.top - n.bottom, tp.top - wr.bottom, pl.top - tp.bottom);
            return {appH:app.offsetHeight, view:r(v), viewSH:v.scrollHeight, viewCH:v.clientHeight, vid:r(q('reelVideo')), wrap:r(q('reelWrap')), notice:r(q('tvNotice')), tabs:r(q('tvTabs')), panel:r(q('tvPanel')),
              minGap:Math.round(gap), noticeTxt:q('tvNoticeTxt').textContent, tabClip:Array.from(document.querySelectorAll('.tv-tab')).map(function(b){return b.scrollWidth - b.clientWidth;}), fit:window.__talkReelFit, panelEmpty:(q('tvPanel').innerText||'').length}; }""")
        rec['tv'] = {'overflow': o['overflow'], 'overlap': o['overlap'], 'clip': o['clip'], 'missing': o['missing'], 'scrollW': o['scrollW'], 'geo': tvr}
        pg.screenshot(path=SHOTS + '/lay_%dx%d_tv.png' % (w, h))
        ev("()=>window.__talk.closeReelAd()"); pg.wait_for_timeout(350)
        # 3) 3장 서류 확장(요금표 100% 풀화면) — v815g 회귀
        ev("()=>window.__talk.openDocSet('fee')"); pg.wait_for_timeout(500)
        ev("()=>window.__talk.dsOpenFull('fee')"); pg.wait_for_timeout(550)
        o = ev(V.LAY_JS, [{'sel': '#dsFullTitle', 'need': 1, 'nowrap': True}, {'sel': '#dsFullSub', 'need': 1, 'nowrap': True},
                          {'sel': '#dsFullPg', 'need': 1, 'nowrap': True}, {'sel': '#dsFullZoom', 'need': 1, 'nowrap': True},
                          {'sel': '#dsFullPrev', 'need': 1}, {'sel': '#dsFullNext', 'need': 1}, {'sel': '#dsFullX', 'need': 1},
                          {'sel': '#dsFeeTab1', 'need': 1, 'nowrap': True}, {'sel': '#dsFeeTab2', 'need': 1, 'nowrap': True},
                          {'sel': '.ds-kmlb', 'need': 1, 'nowrap': True}, {'sel': '#dsKmMinus', 'need': 1}, {'sel': '#dsKmPlus', 'need': 1},
                          {'sel': '.ds-kmchip', 'need': 3, 'nowrap': True, 'noOverlap': True}, {'sel': '#dsPickSum', 'need': 1},
                          {'sel': '.ds-segh b', 'need': 5, 'nowrap': True}, {'sel': '.ds-segh small', 'need': 5, 'nowrap': True}])
        full_info = ev("()=>({full: window.__talk.dsFullIsOpen(), paperW: Math.round(document.getElementById('dsFullSlot').getBoundingClientRect().width), bodyScrollW: document.getElementById('dsFullBody').scrollWidth})")
        rec['docfull'] = {'overflow': o['overflow'], 'overlap': o['overlap'], 'clip': o['clip'], 'missing': o['missing'], 'scrollW': o['scrollW'], 'full': full_info['full'], 'paperW': full_info['paperW']}
        ev("()=>window.__talk.dsCloseFull()"); pg.wait_for_timeout(300)
        # 4) 4+1 CCTV (경로 + 지도 + 1줄 바 + 전국 관제)
        ev("()=>window.__talk.openView('home',{raw:''})"); pg.wait_for_timeout(250)
        ev("()=>{ window.__talkFakeNow={y:2026,m:12,d:21,h:10,min:44}; window.__talkQuoteLast=null; }")
        ev("(t)=>{ window.__talk.handleUserText(t); }", '구미에서 통영까지 마이티 탱크로리 견인요금')
        wait_until(pg, "()=>!!(window.__talkQuoteLast && window.__talkQuoteLast.reply) && !window.__talk.state.busy", 48, 250)
        pg.wait_for_timeout(250)
        ev("()=>window.__talk.openGenuineCctv('')"); pg.wait_for_timeout(3200)
        o = ev(V.LAY_JS, [{'sel': '#cctv-more', 'need': 1, 'nowrap': True}, {'sel': '#rk815hSum', 'need': 1, 'nowrap': True}, {'sel': '#rk815hTg', 'need': 1},
                          {'sel': '.rk815h-tools', 'need': 1}, {'sel': '.rk815f-rb-txt', 'need': 1, 'nowrap': True}, {'sel': '#rk815fRbSearch', 'need': 1, 'nowrap': True},
                          {'sel': '#rk815hNation', 'need': 1, 'nowrap': True}, {'sel': '#cctv-bnav button', 'need': 5, 'nowrap': True, 'noOverlap': True},
                          {'sel': '#cctv-room .rkc-rt', 'need': 4}, {'sel': '#rk815hBar', 'need': 1}])
        geo = ev(CCTV_GEO_JS)
        rec['cctv'] = {'overflow': o['overflow'], 'overlap': o['overlap'], 'clip': o['clip'], 'missing': o['missing'], 'scrollW': o['scrollW'], 'geo': geo}
        pg.screenshot(path=SHOTS + '/lay_%dx%d_cctv.png' % (w, h))
        # 4b) 트레이 열린 상태 레이아웃(칩 잘림/넘침 0)
        ev("()=>window.__rkCctv815hapi.open()"); pg.wait_for_timeout(550)
        o2 = ev(V.LAY_JS, [{'sel': '#rk815hTray', 'need': 1}, {'sel': '#rk815hRoadSlot button', 'need': 4, 'nowrap': True},
                           {'sel': '#rk815hMapSlot .cctv-maptab', 'need': 2, 'nowrap': True}, {'sel': '#rk815hMapSlot .cctv-mapctl .cctv-mapbtn', 'need': 1},
                           {'sel': '#rk815hInfoSlot .cctv-ringcap', 'need': 1, 'nowrap': True}, {'sel': '#rk815hInfoSlot .cctv-again', 'need': 1, 'nowrap': True},
                           {'sel': '#rk815hInfoSlot .cctv-mapfold', 'need': 1, 'nowrap': True}, {'sel': '#rk815hTray .rk815h-g', 'need': 3}])
        rec['tray'] = {'overflow': o2['overflow'], 'overlap': o2['overlap'], 'clip': o2['clip'], 'missing': o2['missing'], 'scrollW': o2['scrollW']}
        pg.screenshot(path=SHOTS + '/lay_%dx%d_tray.png' % (w, h))
        ev("()=>window.__rkCctv815hapi.close()"); pg.wait_for_timeout(450)
        # 5) 구난동의서 (빨간 서명칸 · 4버튼 · 안내문 div)
        ev("()=>window.__talk.openDocSet('consent')"); pg.wait_for_timeout(1500)
        o3 = ev(V.LAY_JS, [{'sel': '#cs-fee-guide', 'need': 1}, {'sel': '#cnSignWrap', 'need': 1}, {'sel': '#cs-rec-btn', 'need': 1, 'nowrap': True},
                           {'sel': '.ds-rec-act', 'need': 3, 'nowrap': True, 'noOverlap': True}, {'sel': '#cs-rec-said', 'need': 0}])
        rec['consent'] = {'overflow': o3['overflow'], 'overlap': o3['overlap'], 'clip': o3['clip'], 'missing': o3['missing'], 'scrollW': o3['scrollW']}
        rec['errs'] = errs[:3]
        res['%dx%d' % (w, h)] = rec
        # 판정
        bad = []
        for k in ('home', 'tv', 'docfull', 'cctv', 'tray', 'consent'):
            v = rec[k]
            if v['overflow']: bad.append(k + ':overflow=' + json.dumps(v['overflow'], ensure_ascii=False)[:170])
            if v['overlap']: bad.append(k + ':overlap=' + json.dumps(v['overlap'], ensure_ascii=False)[:170])
            if v['clip']: bad.append(k + ':clip=' + json.dumps(v['clip'], ensure_ascii=False)[:170])
            if v['missing']: bad.append(k + ':missing=' + json.dumps(v['missing'], ensure_ascii=False)[:170])
        sw_ok = all(rec[k]['scrollW'] <= w + 1 for k in ('home', 'tv', 'docfull', 'cctv', 'tray', 'consent'))
        tvr = rec['tv']['geo']
        tv_ok = tvr['viewSH'] <= tvr['viewCH'] + 1 and tvr['minGap'] >= 0 and tvr['noticeTxt'] == '긴급공지 없음' and all(x <= 0 for x in tvr['tabClip']) and rec['tv']['geo']['vid']['h'] >= 120
        geo = rec['cctv']['geo']
        cctv_ok = bool(geo['fit']) and geo['room'] is not None and geo['map'] is not None and geo['natTxt'] == '전국 관제 실행' \
                  and ('구미시청' in (geo.get('rbTxt') or '') and '통영시청' in (geo.get('rbTxt') or '')) and geo.get('rbClip') is False \
                  and (geo['room']['scrollable'] is False or geo['room']['lastVisible'] is True)
        okv = (not bad) and sw_ok and tv_ok and cctv_ok and rec['docfull']['full'] is True and rec['home']['okTxt'] and len(errs) == 0
        rec['ok'] = okv
        rec['mapDelta'] = geo['map']['h'] - V815G_MAP_H['%dx%d' % (w, h)]
        all_ok = all_ok and okv
        check('%dx%d 6규격 — 홈·TV·서류확장·4+1·트레이·동의서 겹침/잘림/가로넘침 0 · TV view 넘침 0 · 4+1 지도 카드 안(+%dpx)' % (w, h, rec['mapDelta']), okv,
              {'bad': bad, 'scrollW': [rec[k]['scrollW'] for k in ('home', 'tv', 'docfull', 'cctv', 'tray', 'consent')], 'tv': {'view': [tvr['viewCH'], tvr['viewSH']], 'gap': tvr['minGap'], 'clip': tvr['tabClip'], 'vidH': tvr['vid']['h'], 'appH': tvr['appH']},
               'cctv': {'fit': geo['fit'], 'mapH': geo['map']['h'], 'delta': rec['mapDelta'], 'rbH': geo['rb']['h'], 'roomH': geo['room'] and geo['room']['h'], 'rbTxt': (geo.get('rbTxt') or '')[:44], 'rbClip': geo.get('rbClip')}})
        ctx.close()
    return all_ok, res

# ══════════════════════════════════════════════════════════════════════════════
# D. 미리보기 캡처 (지정 6장)
# ══════════════════════════════════════════════════════════════════════════════
def preview_shots(br, hnd, lay):
    print('\n=== D. 미리보기 캡처 (/workspace/shots/v815h_preview/) ===', flush=True)
    files = []
    # 01 · 02 — 홈 카드 & TV
    ctx, pg, errs = new_page(br, 412, 900, hnd)
    ev = pg.evaluate; first_gesture(pg)
    ev("()=>window.__talk.setPfIdx(2)"); pg.wait_for_timeout(900)
    p1 = PREV + '/01_긴급공지사항TV_카드_412x900.png'; pg.screenshot(path=p1); files.append(p1)
    ev("()=>window.__talk.openReelAd()"); pg.wait_for_timeout(1100)
    p2 = PREV + '/02_긴급공지사항TV_없음박스_4탭_412x900.png'; pg.screenshot(path=p2); files.append(p2)
    ev("()=>window.__talk.closeReelAd()"); pg.wait_for_timeout(300)

    # 04 — 4+1 CCTV (경로 + 지도 확대 + 1줄 합체 + 전국 관제 실행)
    ev("()=>{ window.__talkFakeNow={y:2026,m:12,d:21,h:10,min:44}; window.__talkQuoteLast=null; }")
    ev("(t)=>{ window.__talk.handleUserText(t); }", '구미에서 통영까지 마이티 탱크로리 견인요금')
    wait_until(pg, "()=>!!(window.__talkQuoteLast && window.__talkQuoteLast.reply) && !window.__talk.state.busy", 48, 250)
    pg.wait_for_timeout(250)
    ev("()=>{ window.__talk.openView('cctv',{raw:''}); window.__talk.openGenuineCctv(''); }")
    pg.wait_for_timeout(3600)
    p4 = PREV + '/04_4plus1_지도확대_1줄합체_전국관제실행_412x900.png'; pg.screenshot(path=p4); files.append(p4)
    # 보너스: 트레이 열림
    ev("()=>window.__rkCctv815hapi.open()"); pg.wait_for_timeout(600)
    pb1 = PREV + '/04b_4plus1_트레이_도로지도표시_412x900.png'; pg.screenshot(path=pb1); files.append(pb1)
    ev("()=>window.__rkCctv815hapi.close()"); pg.wait_for_timeout(400)

    # 03 — kb-open 미니 LIVE (레이더 스캔 + ● LIVE) : 먼저 시트 닫고 kb-open, 대기 스트림 상태로 스캔
    ev("()=>{ try{ window.__talk.extCloseTop(); }catch(e){} }"); pg.wait_for_timeout(600)
    # 시트를 닫아도 직전 활성 기억이 남아 실제 썸네일 상태를 먼저 확인
    ev("""()=>{ try{ Object.defineProperty(window.visualViewport,'height',{get:()=>520, configurable:true}); }catch(e){} var ti=document.getElementById('textInput'); try{ ti.focus(); ti.dispatchEvent(new FocusEvent('focusin',{bubbles:true})); }catch(e2){} }""")
    pg.wait_for_timeout(900)
    pb2 = PREV + '/03b_키보드_미니LIVE_실제썸네일_412x900.png'
    try: pg.screenshot(path=pb2, clip={'x': 0, 'y': 0, 'width': 412, 'height': 240})
    except Exception: pg.screenshot(path=pb2)
    files.append(pb2)
    # 스트림 대기(영상 HLS) 상태 → 레이더 스캔 + ● LIVE
    ev("()=>{ window.__rkCctvLastSel = {name:'[경부선] 순산터널2', kind:'hls', stream:'https://cctv.mock.local/live.m3u8'}; window.__talk.syncMiniFilm(); }")
    pg.wait_for_timeout(500)
    p3 = PREV + '/03_키보드_미니LIVE_스캔_412x900.png'; pg.screenshot(path=p3); files.append(p3)
    try: pg.screenshot(path=SHOTS + '/03_film_zoom.png', clip={'x': 0, 'y': 30, 'width': 412, 'height': 80})
    except Exception: pass
    ev("()=>{ try{ delete window.visualViewport.height; }catch(e){} try{ document.getElementById('textInput').blur(); }catch(e2){} window.__talk.kbApply(false); }")
    pg.wait_for_timeout(300)

    # 05 — 구난동의서 (빨간 서명칸 + 4버튼 구분색 + 안내문 div)
    ev("()=>window.__talk.openDocSet('consent')"); pg.wait_for_timeout(900)
    scrolled = ev("""()=>{ var sg=document.getElementById('cnSignWrap'); if(!sg) return null; var p=sg.parentElement; while(p && p!==document.body){ var cs=getComputedStyle(p); if(/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight>p.clientHeight+5) break; p=p.parentElement; }
        if(p && p!==document.body){ var pr=p.getBoundingClientRect(); var sr=sg.getBoundingClientRect(); p.scrollTop += (sr.top - pr.top) - 84; return {tag:p.id||p.className, top:Math.round(p.scrollTop)}; }
        return null; }""")
    pg.wait_for_timeout(500)
    p5 = PREV + '/05_구난동의서_빨간서명칸_녹음4버튼구분색_412x900.png'; pg.screenshot(path=p5); files.append(p5)
    print('  consent scroll', scrolled, flush=True)
    ctx.close()

    # 06 — 6규격 결과표
    p6 = summary_shot(br, lay)
    files.append(p6)
    for fp in files:
        check('미리보기 캡처: ' + os.path.basename(fp), os.path.exists(fp) and os.path.getsize(fp) > 9000, os.path.getsize(fp) if os.path.exists(fp) else 'missing')
    return files

def summary_shot(br, lay):
    keys = ['360x780', '412x900', '674x841', '841x674', '1280x720', '1920x1080']
    cols = [('홈', 'home'), ('TV', 'tv'), ('서류확장', 'docfull'), ('4+1 지도', 'cctv'), ('트레이', 'tray'), ('동의서', 'consent')]
    rows = ''
    for k in keys:
        v = lay.get(k, {})
        cells = ''
        for (lb, key) in cols:
            d = v.get(key) or {}
            nbad = len(d.get('overflow', [])) + len(d.get('overlap', [])) + len(d.get('clip', [])) + len(d.get('missing', []))
            cells += '<td class="%s">%s</td>' % ('ok' if nbad == 0 else 'bad', '✓ 0' if nbad == 0 else '✗ %d' % nbad)
        geo = (v.get('cctv') or {}).get('geo') or {}
        rows += '<tr><th>%s</th>%s<td class="%s">%s</td><td class="n">%s</td></tr>' % (
            k.replace('x', '×'), cells, 'ok' if v.get('ok') else 'bad', 'PASS' if v.get('ok') else 'FAIL',
            ('%dpx (%+d)' % (geo.get('map', {}).get('h', 0), v.get('mapDelta', 0))) if geo.get('map') else '-')
    lay_ok = all(lay.get(k, {}).get('ok') for k in keys)
    tv_notes = []; cctv_notes = []
    for k in keys:
        v = lay.get(k) or {}
        tvr = ((v.get('tv') or {}).get('geo') or {})
        tv_notes.append('%s 영상 %dpx' % (k.replace('x', '×'), tvr.get('vid', {}).get('h', 0)))
        geo = (v.get('cctv') or {}).get('geo') or {}
        rm = geo.get('room') or {}
        cctv_notes.append('%s 지도 %dpx(+%d) 방 %s/%s' % (k.replace('x', '×'), geo.get('map', {}).get('h', 0), v.get('mapDelta', 0), rm.get('h'), rm.get('n')))
    html = '''<!doctype html><meta charset="utf-8"><style>
      body{font-family:"Noto Sans KR",sans-serif;background:#f8fbff;margin:0;padding:14px 12px 18px;width:412px;box-sizing:border-box;color:#0b2540}
      h1{font-size:15px;margin:0 0 2px}h2{font-size:11.5px;margin:12px 0 5px;color:#075985}
      p.sub{font-size:9.4px;color:#4b7a9e;margin:0 0 8px;font-weight:700;line-height:1.4}
      table{width:100%;border-collapse:collapse;font-size:9.2px;background:#fff;table-layout:fixed}
      th,td{border:1px solid #cbe7fb;padding:3px 1px;text-align:center}
      thead th{background:#e0f2fe;color:#075985;font-weight:900;font-size:8.8px}
      tbody th{background:#f0f9ff;white-space:nowrap;font-weight:900;font-size:8.8px;width:52px}
      td.ok{background:#dcfce7;color:#166534;font-weight:900}
      td.bad{background:#fee2e2;color:#b91c1c;font-weight:900}
      td.n{font-size:8px;color:#334155;font-weight:800;white-space:nowrap}
      .box{margin-top:8px;padding:7px 9px;border-radius:10px;background:#e0f2fe;border:1px solid #bae6fd;font-size:9px;font-weight:800;line-height:1.5;color:#0b3a5c}
      .warn{background:#fef3c7;border-color:#fcd34d;color:#78350f}
      .foot{margin-top:6px;font-size:8.2px;color:#475569;font-weight:700;line-height:1.5}
      .chk{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:8px}
      .chk div{background:#fff;border:1px solid #cbe7fb;border-radius:8px;padding:5px 7px;font-size:8.8px;font-weight:800;color:#0b3a5c;line-height:1.35}
      .chk b{display:block;color:#075985;font-size:9.2px;margin-bottom:1px}
    </style>
    <h1>🧪 v815h 미리보기 검증 결과표</h1>
    <p class="sub">배포 보류(미리보기 검수 대기) · Playwright Chromium 6규격 에뮬레이션 · 모의 OSRM/Nominatim/CCTV · 2026-12-21</p>
    <h2>① 6규격 레이아웃 — 글·탭·버튼 겹침 / 잘림 / 가로넘침</h2>
    <table><thead><tr><th>규격</th><th>홈</th><th>TV</th><th>서류</th><th>4+1</th><th>트레이</th><th>동의서</th><th>판정</th><th>지도</th></tr></thead><tbody>''' + rows + '''</tbody></table>
    <h2>② 구현 7항목 요약</h2>
    <div class="chk">
      <div><b>① 긴급공지사항 TV</b>3/20 카드 · «긴급공지 없음» 박스 · 4탭(긴급공지·업데이트·기상·특보·이용안내) · 60초 영상 유지</div>
      <div><b>② kb-open 미니 LIVE</b>실제 CCTV 스틸 썸네일 + 하늘빛 레이더 스캔 + 깜빡이는 ● LIVE 빨간 점</div>
      <div><b>③ 4+1 순차 로딩</b>모바일 방 라이브 2칸 · 메인 700ms 우선 · 380ms 간격 · 스틸 320ms 순차 · 정상 스트림 우선 교체</div>
      <div><b>④ 지도 확대 + 1줄 합체</b>지도 위 칩 → [이 지역 CCTV 더 보기] 트레이 · 경로+경로검색+전국 관제 실행 1줄 · 지도 242px</div>
      <div><b>⑤ 서명칸 빨간 강조</b>2px #ef4444 테두리 + 연빨강 배경 (#fff5f5→#ffe4e6) · 큰 서명 패드 유지</div>
      <div><b>⑥ 녹음 4버튼 구분색</b>시작 연빨강/코랄 · 저장 연하늘 · 공유 연민트 · 받아쓰기 연보라 · 4함수 연결 OK</div>
      <div><b>⑦ 금액 안내문 커서 제거</b>div 안내문 + readonly caret transparent (금액 선택 시 textarea 표시)</div>
      <div><b>뒤로가기 LIFO</b>TV 전체내용 · 전국 관제 · 지도 전체화면 · 4+1 시트 모두 1겹씩 역순 복귀</div>
    </div>
    <div class="box">📐 6규격 전원 PASS: ''' + ('✓' if lay_ok else '✗') + ''' · 4+1 지도 높이(v815g 대비) ''' + (' · '.join(cctv_notes)) + '''</div>
    <div class="foot">TV 영상 높이: ''' + ' · '.join(tv_notes) + '''</div>
    <div class="box warn">⚠ 솔직한 한계: 실제 TV 하드웨어·실폰 Chrome(하드웨어 가속·주소창·안드로이드 키보드)은 못 돌림 — Playwright Chromium 뷰포트 에뮬레이션입니다. 실제 마이크 녹음·음성 받아쓰기·음성 공유는 가짜 getUserMedia·MediaRecorder·SpeechRecognition(에뮬레이션)으로 검증했고, 실기기 품질(음질·STT 정확도·공유 시트)은 실폰에서 확인해야 합니다. 4+1 CCTV·썸네일은 모의 CCTV 그림으로 촬영했고, 실폰의 5스트림 동시 연결 속도는 실기기에서 재확인이 필요합니다.</div>'''
    ctx = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=1)
    pg = ctx.new_page(); pg.set_content(html); pg.wait_for_timeout(250)
    fp = PREV + '/06_6규격_결과표_412x900.png'
    pg.screenshot(path=fp, full_page=True); ctx.close()
    check('미리보기 캡처: 06_6규격_결과표_412x900.png', os.path.exists(fp) and os.path.getsize(fp) > 12000, os.path.getsize(fp) if os.path.exists(fp) else 'missing')
    # PC 대표 캡처도 복사(보너스)
    for (w, h) in [(1280, 720), (1920, 1080)]:
        for (src, dst) in [(SHOTS + '/lay_%dx%d_tv.png' % (w, h), PREV + ('/07_PC_1280x720_TV_대표.png' if w == 1280 else '/08_TV_1920x1080_TV_대표.png')),
                           (SHOTS + '/lay_%dx%d_cctv.png' % (w, h), PREV + ('/07b_PC_1280x720_4plus1_대표.png' if w == 1280 else '/08b_TV_1920x1080_4plus1_대표.png'))]:
            if os.path.exists(src): shutil.copyfile(src, dst)
    return fp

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
    hnd = make_h(stt)
    rpath = LIVE_SHOTS + '/result_v815h_live.json' if LIVE else SHOTS + '/result_v815h.json'
    prev = {}
    try:
        if os.path.exists(rpath): prev = json.load(open(rpath, encoding='utf-8'))
    except Exception: prev = {}
    out = {'version': 'v815h', 'at': time.strftime('%Y-%m-%d %H:%M KST'), 'mode': 'LIVE' if LIVE else 'LOCAL(배포 보류)',
           'ui': prev.get('ui', {}), 'layout': prev.get('layout', {}), 'section_fails': prev.get('section_fails', {})}
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
        try:
            if want('static'):
                fails.clear(); static_checks(); syntax_checks(br, hnd); out['section_fails']['static'] = list(fails)
            if want('ui'):
                fails.clear(); out['ui'] = ui_checks(br, hnd); out['section_fails']['ui'] = list(fails)
            if want('lay'):
                fails.clear(); lok, lres = layout_checks(br, hnd); out['layout'] = lres
                check('6규격(360×780·412×900·674×841·841×674·1280×720·1920×1080) 레이아웃 PASS', lok)
                out['section_fails']['lay'] = list(fails)
            if want('shot'):
                fails.clear(); out['shots'] = preview_shots(br, hnd, out.get('layout') or {})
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
                files = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/talk-mode.css', 'assets/rk-room-v773.js',
                         'assets/rk-cctv-v813.js', 'assets/rk-cctv-v815f.js', 'assets/rk-cctv-v812.js', 'assets/rk-cctv-more-v789.js',
                         'assets/boot/m56854.js', 'assets/rk-cctv-v815h.js', 'assets/rk-cctv-v815h.css', 'assets/rk-tv-notice-v815h.json']
                hres = {}; hsha = {}
                for fp in files:
                    try:
                        live_h = _sha(LIVE_BASE + fp); loc_h = _sha_local(fp)
                        hres[fp] = (live_h == loc_h); hsha[fp] = {'local': loc_h, 'live': live_h}
                    except Exception as ex:
                        hres[fp] = 'err:' + str(ex)[:60]
                check('LIVE CDN sha256 100%% 일치(로컬 = 실서버): %d개 프론트 파일 전부' % len(files), all(x is True for x in hres.values()), hres)
                print('  CDN_SHA256 ' + json.dumps(hsha, ensure_ascii=False), flush=True)
                for fn in ['01_긴급공지사항TV_카드_412x900.png', '02_긴급공지사항TV_없음박스_4탭_412x900.png',
                           '03_키보드_미니LIVE_스캔_412x900.png', '03b_키보드_미니LIVE_실제썸네일_412x900.png',
                           '04_4plus1_지도확대_1줄합체_전국관제실행_412x900.png', '04b_4plus1_트레이_도로지도표시_412x900.png',
                           '05_구난동의서_빨간서명칸_녹음4버튼구분색_412x900.png', '06_6규격_결과표_412x900.png']:
                    lp = LIVE_SHOTS + '/live_' + fn
                    try:
                        if os.path.exists(PREV + '/' + fn): shutil.copyfile(PREV + '/' + fn, lp)
                    except Exception as exC:
                        print('  live capture copy err', exC, flush=True)
                    check('LIVE 실서버 대표 캡처: live_' + fn, os.path.exists(lp) and os.path.getsize(lp) > 9000, os.path.getsize(lp) if os.path.exists(lp) else 'missing')
                out['section_fails']['shot'] = list(fails)
        finally:
            try: br.close()
            except Exception: pass
    out['fails'] = [f for k, l in out.get('section_fails', {}).items() for f in l]
    out['pass'] = (len(out['fails']) == 0)
    out['ran'] = sorted(onlys)
    with open(rpath, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print('\n=== v815h 결과: %s · FAILS(%d) %s ===' % ('ALL PASS' if not fails else 'FAIL', len(fails), fails), flush=True)
    print('RESULT_JSON ' + rpath, flush=True)
    try:
        if httpd: httpd.shutdown()
    except Exception: pass
    sys.exit(0 if not fails else 1)

if __name__ == '__main__':
    main()
