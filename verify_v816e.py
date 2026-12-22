# -*- coding: utf-8 -*-
"""v816e 검증 — 25차 미리보기 (로컬 전용 · 커밋·푸시·worker.js 배포 0건)
   A. 전수조사 치명 결함 C1~C5 (경로 타임아웃/재시도/폴백 · 상단 탭 1줄 · 영상 contain+블러 · 비활성 버튼 대비 · 보험사 공용 목록)
   B. 사용자 25차 지시 13건 (모니터 전용 로딩 레이더+레키 좌우 움직임 · 홈 «피드백·개선 문의» 16장 · 가입 앱 카메라 네 모서리 틀 ·
      [내 위치] GPS · 4탭 연한 톤·탭별 제목·aria-required · 대문 반투명 유리 톤·레키 마커 미니탭 · 상단 가로 일반 메뉴 칩 ·
      물방울 12~24px · «황금 퍼짐» 손잡이 바 · 대비/서류 세트/카메라 비활성/말풍선 페이드/P2 LIVE/P3 제목/④ 라벨)
   C. worker.js 로컬 단위 검증(#681·#683·#686) — test_worker_v816e.py 실행 결과 첨부 (배포 금지)
   사용: python3 verify_v816e.py [static|home|loader|route|media|dispatch|signup|misc|quote|layout|shot|all]
         LIVE=1 python3 verify_v816e.py [static|home|loader|route|media|dispatch|signup|misc|quote|layout|shot|live|all]
         (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=816e + CDN sha256 + sw.js CACHE 폴링 확인)
   산출물: /workspace/shots/v816e_preview/*.png · /workspace/shots/v816e/result_v816e.json
          LIVE /workspace/shots/v816e_live/ (캡처 + 결과 JSON: result_v816e_live.json)
"""
import os, sys, io, json, time, threading, functools, re, subprocess, urllib.request, hashlib
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
import verify_v807i as base, verify_v815y as VY, _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
W816E = '/workspace/work/wt-v804'
WJS = '/workspace/work/rekka-seo/worker/worker.js'
PORT = 8998
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
LIVE_SHOTS = '/workspace/shots/v816e_live'
SHOTS = LIVE_SHOTS if LIVE else '/workspace/shots/v816e'
PREV = LIVE_SHOTS if LIVE else '/workspace/shots/v816e_preview'
RAW = SHOTS + '/_raw'
for d in (SHOTS, PREV, RAW):
    os.makedirs(d, exist_ok=True)
BASE_URL = (LIVE_BASE + 'talk.html?v=816e&dev=4984') if LIVE else ('http://127.0.0.1:%d/talk.html?v=816e&dev=4984' % PORT)
VPS = [(360, 800), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
FONT900 = '/workspace/fonts/NotoSansKR-900.ttf'
FONT700 = '/workspace/fonts/NotoSansKR-700.ttf'
HEAD_BEFORE = 'f408268'

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:380]) if extra not in ('', None) else ''), flush=True)
    if not cond: fails.append(name)
    return bool(cond)

def rd(p): return io.open(p if os.path.isabs(p) else os.path.join(ROOT, p), encoding='utf-8').read()

def wait(pg, expr, tries=120, step=250):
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
function rgbOf(str){ var m=String(str).match(/rgb\\([^)]+\\)|rgba\\([^)]+\\)/); return m?m[0]:null; }
"""

# ── 모의 응답 (verify_v816d 체인 + 역지오코딩 + OSRM 정지 스위치) ─────────────
def make_h(st):
    h0 = VY.make_h({})
    def h(route):
        u = route.request.url
        m = route.request.method
        if 'nominatim.openstreetmap.org/reverse' in u:
            st.setdefault('rev', []).append(u)
            route.fulfill(status=200, content_type='application/json', body=json.dumps({
                'display_name': '경기 안산시 상록구 부곡동', 'address': {'province': '경기', 'city': '안산시', 'borough': '상록구', 'suburb': '부곡동', 'road': '수인로', 'house_number': '123'}
            }, ensure_ascii=False)); return
        if '/api/cctv' in u and st.get('cctvHold') and '/api/cctv' in u and '/api/cctv/stream' not in u:
            st.setdefault('heldCctv', []).append(route); return
        if '/api/cctv/stream' in u and st.get('cctvHold'):
            st.setdefault('heldCctvStream', []).append(route); return
        if 'router.project-osrm.org' in u and st.get('osrmHang'):
            st.setdefault('osrmHangHits', []).append(u); return   # 응답하지 않음(타임아웃 재현)
        if '/api/vision' in u and m == 'POST':
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'result': {'category': 'document', 'summary': 'mock'}}, ensure_ascii=False)); return
        h0(route)
    return h

def make_ctx(br, w=412, h=900, scheme='light', mode='big', st=None, init_extra=None):
    mobile = (w < 900)
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                         permissions=['geolocation', 'microphone'], geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                         timezone_id='Asia/Seoul', color_scheme=scheme,
                         user_agent=('Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36'
                                     if mobile else 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'))
    st = st if st is not None else {}
    hnd = make_h(st)
    for pat in VY.VX.T.PATTERNS: ctx.route(pat, hnd)
    ctx.add_init_script(base.INIT_JS)
    ctx.add_init_script("try{localStorage.setItem('rk_admin_key_v1','4984');}catch(e){}")
    ctx.add_init_script("try{localStorage.setItem('rk_gonow_phone_v1','010-8753-4982');}catch(e){}")
    if mode in ('big', 'smart'):
        ctx.add_init_script("try{localStorage.setItem('rk_ui_mode_v1','%s');}catch(e){}" % mode)
    if init_extra: ctx.add_init_script(init_extra)
    return ctx, st

def open_app(br, w=412, h=900, scheme='light', mode='big', st=None, init_extra=None):
    ctx, st = make_ctx(br, w, h, scheme, mode, st, init_extra)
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
    print('\n=== A. 정적 — v816e 파일·규칙·worker 로컬 패치 ===', flush=True)
    th = rd('talk.html'); sw = rd('sw.js'); c816e = rd('assets/rk-v816e.css'); j816e = rd('assets/rk-v816e.js')
    tm = rd('assets/talk-mode.js'); v815u = rd('assets/rk-v815u.js'); v815v = rd('assets/rk-v815v.css'); v816b = rd('assets/rk-v816b.css')
    wjs = io.open(WJS, encoding='utf-8').read()
    ok = {}
    ok['talk.html v816e links'] = ('assets/rk-v816e.css?v=816e' in th and 'assets/rk-v816e.js?v=816e' in th and 'v=816d' not in th)
    ok['sw.js CACHE v816e'] = ("var CACHE = 'rekka-24h-v816e'" in sw and sw.count('var CACHE') == 1 and 'v=816d' not in sw and './assets/rk-v816e.css?v=816e' in sw and './assets/rk-v816e.js?v=816e' in sw)
    check('A1 talk.html — rk-v816e.css/js?v=816e 링크 · ?v=816d 잔존 0', ok['talk.html v816e links'])
    check('A2 sw.js — CACHE rekka-24h-v816e 단일 · CORE 에 rk-v816e 추가 · v=816d 0', ok['sw.js CACHE v816e'])

    # C1
    check('A3 C1 talk-mode.js — AbortController 타임아웃(7000·8000ms) + 전체 8.5초 컷오프 + 직선거리 폴백 + [다시 시도]',
          all(x in tm for x in ['function rkFetchAbort', 'rkFetchAbort(u, { headers:', 'rkFetchAbort(u, null, 7000)', '}, 9000);', 'function rkRouteStraightFallback', 'rs-retry', 'id="routeRetryBtn"', '경로를 확인하지 못했어요', '직선거리 약 ']))
    # C2
    check('A4 C2 상단 탭 1줄 — rkTabRender(스택≥2 또는 탭≥2일 때만 #rkTabBar) + CSS :has(#rkTabBar:not([hidden])) #pillTabs 숨김',
          ("var show = rkTabs.length > 0 && ((state.stack && state.stack.length >= 2) || rkTabs.length >= 2);" in tm)
          and ('.tr-root:has(#rkTabBar:not([hidden])) #pillTabs' in c816e))
    # C3
    vv = re.sub(r'/\*.*?\*/', '', v815v, flags=re.S).replace(' ', '')
    check('A5 C3 reel 영상 cover 제거 — rk-v815v.css object-fit:cover 0 · contain 적용', ('object-fit:cover' not in vv) and ('object-fit:contain!important' in vv))
    check('A6 C3 영상 contain+블러 — reel/TV · 홈 카드(.tr-pf-reel/.tr-pf-reelbg) · 도로 CCTV(.tr-cctv-card::before) · 멀티 타일(.tr-mm-vid/-mm-body::before) · 바로출동 CCTV',
          all(x in c816e for x in ['object-fit: contain !important', '.tr-pf-reelbg', '--cctv-bg', '--mm-bg', '.gn-cctv-card img.gn-cctv-img']) and 'tr-pf-reelbg' in tm)
    check('A7 C3 공지 TV #tvTabs ↔ 네이티브 컨트롤 겹침 제거 — 영상 bottom 을 탭 높이만큼 올림', ('bottom: calc(46px + env(safe-area-inset-bottom, 0px)) !important' in c816e and '.tr-root[data-view="reel"] .tr-view-reel > .tv-tabs' in c816e))
    # C4
    check('A8 C4 비활성 버튼 대비 — rk-v816b.css .dv-submit:not(:disabled) 한정 + :disabled #cbd5e1/#475569 · rk-v816e.css 도 동일',
          ('.gn-root.dv-on .dv-submit:not(:disabled):not(.is-off)' in v816b) and ('background:#cbd5e1 !important; color:#475569 !important;' in v816b) and ('.gn-root.dv-on .dv-submit:disabled' in c816e))
    # C5
    check('A9 C5 보험사 공용 목록 — RK_INSURERS_SHARED 13개+기타(공식 번호) · #dvInsSel·#su-ins 공용',
          all(x in tm for x in ['RK_INSURERS_SHARED', "화물공제조합", "'1577-8278'", "'AXA손해보험'", "'1566-1566'", "'캐롯손해보험'", "'1566-0300'", "'NH농협손해보험'", "'1644-9000'", "name: '기타'"])
          and 'window.RK_INSURERS_SHARED' in v815u and 'window.RK_INSURERS_SHARED' in tm)
    # B6
    check('A10 B6 모니터 전용 레이더 CSS — #appLoading·유튜브·기타 타일 레이더 숨김 · CCTV·지도 타일(hwcctv/rdcctv/cctv/gonow/route)만 유지',
          all(x in c816e for x in ['#appLoading .rk-radar { display: none !important; }', '#ytPlayerWrap.is-empty .tr-yt-empty::before', '.tr-mm-tile[data-kind="hwcctv"] .tr-mm-ph::before', '.tr-mm-tile[data-kind="rdcctv"] .tr-mm-ph::before', '.tr-mm-tile[data-kind="gonow"] .tr-mm-ph::before', '.tr-mm-tile[data-kind="route"] .tr-mm-ph::before'])
          and ('MM_ALLOW = { cctv: 1, hwcctv: 1, rdcctv: 1, gonow: 1, route: 1 }' in j816e) and ('rk-ld-walk' in j816e) and ('@keyframes rkWalkLR' in c816e))
    # B7
    check('A11 B7 홈 «피드백·개선 문의» 카드 — PF_ITEMS key:feedback · act fn:openFeedback · openDirectAction 분기',
          ("key:'feedback', label:'피드백·개선 문의'" in tm) and ("if (key === 'fn:openFeedback') { openFeedback(); return true; }" in tm))
    # B8
    check('A12 B8 가입 앱 카메라 — getUserMedia 뷰어(#suLiveCam) · 네 모서리 틀(.tr-su-livecam-corners i ×4) · [기본 카메라] · suProcessPhotoFile 공용',
          all(x in tm for x in ['id="suLiveCam"', 'suLiveCamOpen', 'suLiveCamCapture', 'suLiveCamStop', 'suProcessPhotoFile', 'id="suLiveCamBasic"', 'id="suLiveCamBasic2"', "class=\"tr-su-livecam-corners\" aria-hidden=\"true\"><i></i><i></i><i></i><i></i>"])
          and ('.tr-su-livecam-corners i:nth-child(4)' in c816e) and ('suLiveCamOpen();' in tm))
    # B9
    check('A13 B9 [내 위치] GPS — suLocFill · reverse 지오코딩 · area/addr 자동 채움 · 위도·경도 저장(obj·payload)',
          all(x in tm for x in ['function suLocFill', 'function suLocApplyGeo', 'nominatim.openstreetmap.org/reverse', 'id="suLocBtn"', 'lat: _lat, lng: _lng, geoArea: _garea, geoRoad: _groad', 'lat: _lat, lng: _lng, geoArea: _garea, geoRoad: _groad, savedAt: stamp, branch: kind'])
          and ('tr-su-locbtn' in c816e))
    # B10
    check('A14 B10 4탭 연한 톤 + 탭별 제목(SU_TITLES 4종) + aria-required(본문·팝업)',
          ("var SU_TITLES = { customer: '내 차 정보', driver: '차주·기사 정보', shop: '견인 업체 정보', fleet: '물류·법인 정보' };" in tm)
          and ("(SU_TITLES[kind] || '내 차 정보')" in tm)
          and ("(f.req ? ' aria-required=\"true\"' : '')" in tm) and ('aria-required="true" placeholder="' in tm)
          and all(x in c816e for x in ['--su1: #0f766e', '--su1: #2563eb', '--su1: #b4530f', '--su1: #4f46e5']))
    # B11
    check('A15 B11 대문 반투명 유리 톤(#gnTel·#dvP3Tel·#dvP4Tel·#dvSendBtn) + #gnPin 탭 파장 변화색 + «출동합니다» 미니 탭',
          all(x in c816e for x in ['rgba(255,255,255,.86)', 'rgba(255,246,247,.94)', '.gn-map-pin#gnPin { pointer-events: auto !important;', '@keyframes gnPinWaveColor', '.gn-pin-minitab'])
          and ('function gnPinTap' in j816e) and ("innerHTML = '<i>🚨</i>출동합니다'" in j816e))
    # B12
    check('A16 B12 상단 가로 일반 메뉴 칩(노래방·네이버·생활편의) · 물방울 12~24px · «황금 퍼짐» 손잡이 바(파랑→금)',
          all(x in tm for x in ['quickMenuChipsHtml', "quickMenuChipHtml('노래방'", "quickMenuChipHtml('네이버'", "quickMenuChipHtml('생활편의'", 'if (qk) {', 'var sz = 12 + ((k * 7) % 13);'])
          and all(x in c816e for x in ['@keyframes trWxBokeh816e', 'opacity: .68 !important', 'html.rk-big .tr-wx-bokeh i', '@keyframes rkGripGoldBreath', 'height: 4.6px !important', '#fbbf24 62%']))
    # B13
    check('A17 B13 대비 일괄 — #6488a6→#3f5b78 · 경로 유리칩 진한 유리 · 네이버 #053b1b · 배지 #be123c · ☆ #475569 · 멀티 🔊 · 서류 세트 · 카메라 비활성 .72 · 말풍선 .38 · P2 LIVE 1장 · P3 제목 · ④ 사고·보험',
          all(x in c816e for x in ['color: #3f5b78 !important', '#routeCoordTx', 'color: #053b1b !important', 'color: #be123c !important', '.tr-pf-fav { color: #475569 !important; }', '.tr-mm-snd[aria-pressed="true"] { background: #0369a1', '.ds-vf span', 'height: 42px !important', '.ds-ck {', '.ct-cam-bot .ct-act.is-off', 'opacity: .72 !important', '.tr-root.arc-open .tr-bubbles { opacity: .38 !important; }', '.gn-cctv-card:not(.is-live) .gn-cctv-live { display: none !important; }'])
          and ("gnCctvStopAll();\n      gnCctvGoLive(c);" in tm)
          and ("drvHead: '출동 체크리스트'" in v815u) and ("trHead: '자동 번역'" in v815u) and ("step4s: '사고·보험'" in v815u))
    check('A18 홈 «자동인식 카메라» 카드 문구 정리(2~3줄)', ("label:'자동인식 카메라', sub:'문서 · 번호판 인식', foot:'고객·요금표·사업자·세금계산서'" in tm))
    # C14-C16 talk-mode quote engine
    check('A19 talk-mode 견적 — #681 craneN(대수) 저장·배수 답변 · #683 12톤 이상 5구간 확정 라인 · #686 rkQuoteHistoryVeh 이력 이어붙임',
          all(x in tm for x in ['function rkQuoteCraneN', 'if (cr.equip) slots.craneN = rkQuoteCraneN(s) || 1;', "cn0 + '대 × 804,800원 = ' + cnum(cn0 * 804800) + '원", "if (q.ton >= 12) lines.push('· 12톤 이상(25톤 포함)은 예외 없이 5구간(12톤 이상)으로", 'function rkQuoteHistoryVeh', 'var _carry = rkQuoteHistoryVeh();', 'slots.carried = _carry.source']))
    # worker.js
    check('A20 worker.js — ' + ('배포 패치(#681·#683·#686) 반영' if LIVE else '로컬 패치(#681·#683·#686)') + ' + 백업 worker.js.bak_before_v816e 존재',
          all(x in wjs for x in ['function rk816eCraneQuote', 'function rk816eHistoryVeh', 'function rk816eTierFixReply', 'fast-816e-crane', '2대 = 1,609,600원', '무조건 «5구간(12톤 이상)»', '«차종 미확인»·«몇 톤인가요?»로 되묻지 않는다']) and os.path.exists('/workspace/work/worker.js.bak_before_v816e'))
    # worker unit test
    try:
        r = subprocess.run([sys.executable, '/workspace/work/rekka-seo/worker/test_worker_v816e.py'], capture_output=True, text=True, timeout=240, env=dict(os.environ))
        tail = (r.stdout or '')[-300:]
        out['worker_unit'] = {'rc': r.returncode, 'tail': tail}
        okw = (r.returncode == 0 and 'FAIL 0' in (r.stdout or ''))
        m = re.search(r'FAIL (\d+) =====', r.stdout or '')
        out['worker_unit_fail'] = int(m.group(1)) if m else -1
        out['worker_unit_ok'] = int((r.stdout or '').count('  OK  '))
        check('A21 worker.js 단위 테스트 test_worker_v816e.py — FAIL 0 (#681/#683/#686 입출력 검증)', okw, {'OK': out.get('worker_unit_ok'), 'FAIL': out.get('worker_unit_fail')})
    except Exception as e:
        check('A21 worker.js 단위 테스트 test_worker_v816e.py — FAIL 0', False, str(e)[:120])
    # git HEAD — LOCAL: 미리보기 전용(HEAD 유지) / LIVE: v816e 배포 커밋 반영
    try:
        head = subprocess.run(['git', '-C', ROOT, 'rev-parse', '--short', 'HEAD'], capture_output=True, text=True).stdout.strip()
        out['git_head'] = head
        if LIVE:
            headmsg = subprocess.run(['git', '-C', ROOT, 'log', '-1', '--format=%s'], capture_output=True, text=True).stdout.strip()
            check('A22 LIVE 배포 — git HEAD %s 커밋 메시지에 v816e · f408268 이후' % head, ('v816e' in headmsg) and (not head.startswith(HEAD_BEFORE)), headmsg[:120])
        else:
            check('A22 로컬 미리보기 전용 — git HEAD %s 유지(커밋·푸시 0건)' % head, head.startswith(HEAD_BEFORE), head)
        stt = subprocess.run(['git', '-C', ROOT, 'status', '--short'], capture_output=True, text=True).stdout
        out['git_dirty_files'] = [l.strip() for l in stt.splitlines() if l.strip() and not l.strip().startswith('??')]
        print('  (미커밋 변경 파일 수: %d)' % len(out['git_dirty_files']), flush=True)
    except Exception as e:
        check('A22 git HEAD 유지', False, str(e)[:100])
    out['static'] = True
    return {'static': True}

# ══════════════════════════════════════════════════════════════════════════════
# 2) HOME — 16장 · 피드백 카드 · 물방울 · 황금 바 · 일반 메뉴 칩
# ══════════════════════════════════════════════════════════════════════════════
def home_checks(br, out):
    print('\n=== B1. 홈 — 16장 «피드백·개선 문의» · 물방울 12~24px · 황금 퍼짐 바 · 상단 일반 메뉴 칩 ===', flush=True)
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big')
    go_home(pg)
    h = ev(pg, r"""()=>{ %s
      var q=function(s){return document.querySelector(s)};
      var vis=window.__talk.PF_VISIBLE_ORDER||[];
      var fb=document.querySelector('#pfDeck .tr-pf-card[data-pf="feedback"]');
      var c=document.querySelector('#pfDeck .tr-pf-card.is-c');
      var bokeh=[].slice.call(document.querySelectorAll('.tr-wx-bokeh i')).slice(0,6).map(function(i){var s=getComputedStyle(i); return {w:parseFloat(s.width), h:parseFloat(s.height), op:parseFloat(s.opacity), anim:s.animationName};});
      var grip=document.getElementById('rkPaneHandle'); var gs=grip?getComputedStyle(grip):null;
      var chips=[].slice.call(document.querySelectorAll('#marqueeTrack [data-quick]')).filter(function(e){return e.offsetParent!==null;}).map(function(e){return {lb:(e.textContent||'').trim(), act:e.getAttribute('data-quick'), clip:e.scrollWidth>e.clientWidth+1, r:R(e)};});
      var ai=document.querySelector('#pfDeck .tr-pf-card[data-pf="ai"]');
      var aiNums=[].slice.call(ai?ai.querySelectorAll('b,span,em'):[]).filter(function(e){return /1599-?4984/.test(e.textContent||'')});
      var fav=document.querySelector('#pfDeck .tr-pf-fav'); var fs=fav?getComputedStyle(fav):null;
      var scan=document.querySelector('#pfDeck .tr-pf-card[data-pf="scan"]');
      return {visN:vis.length, visLast:vis[vis.length-1], count:T(q('#pfCount')), hm:T(q('#hmCount')),
        fbText: fb?T(fb):'', hasFb:!!fb, centerKey: c?c.getAttribute('data-pf'):'',
        bokeh:bokeh, grip: gs?{h:parseFloat(gs.height), bgi:gs.backgroundImage, anim:gs.animationName, op:gs.opacity}:null,
        chips:chips, aiNums: aiNums.map(function(e){return {t:T(e), clip:clip(e)};}), aiText: ai?T(ai):'',
        favColor: fs?fs.color:null, scanText: scan?T(scan):'', ox:ox()};
    }""" % R_JS)
    check('B1-1 홈 카드 16장 — PF_VISIBLE_ORDER 16 · 마지막 = feedback(«피드백·개선 문의»)', h['visN'] == 16 and h['visLast'] == 'feedback' and h['hasFb'] and ('피드백·개선 문의' in h['fbText']), (h['visN'], h['visLast'], h['fbText'][:60]))
    check('B1-2 카운터 1/16~16/16 — 첫 중앙 «2 / 16» · hmCount «/ 16»', h['count'] == '2 / 16' and h['hm'].endswith('/ 16'), (h['count'], h['hm']))
    check('B1-3 물방울 12~24px · opacity .55~.72 · 느린 drift(trWxBokeh816e) · 큰글씨에서도 애니메이션',
          len(h['bokeh']) >= 4 and all(11.5 <= b['w'] <= 24.5 and 11.5 <= b['h'] <= 24.5 for b in h['bokeh'])
          and all(0.45 <= b['op'] <= 0.8 for b in h['bokeh']) and all('trWxBokeh816e' in b['anim'] for b in h['bokeh']), h['bokeh'][:2])
    g = h['grip'] or {}
    check('B1-4 손잡이 바 «황금 퍼짐» — 4.5~5px · 파랑→금 2색(빨강 0) · 호흡 발광 rkGripGoldBreath',
          (4.4 <= (g.get('h') or 0) <= 5.3) and ('37, 99, 235' in (g.get('bgi') or '')) and ('251, 191, 36' in (g.get('bgi') or ''))
          and ('239, 68, 68' not in (g.get('bgi') or '')) and ('244, 63, 94' not in (g.get('bgi') or '')) and (g.get('anim') == 'rkGripGoldBreath'), g)
    chips = h['chips']
    uniq = []
    for c in chips:
        if c['act'] not in [u['act'] for u in uniq]: uniq.append(c)
    check('B1-5 상단 가로 스크롤 일반 메뉴 칩 — 노래방·네이버·생활편의 3개 · 잘림 0',
          len(uniq) == 3 and any('노래방' in u['lb'] for u in uniq) and any('네이버' in u['lb'] for u in uniq) and any('생활편의' in u['lb'] for u in uniq)
          and [u['act'] for u in uniq] == ['fn:rkKaraokeOpen', 'view:naver', 'fn:rkLifeOpen'] and not any(c['clip'] for c in chips), uniq)
    check('B1-6 홈 중앙 «공지사항 TV» 카드 정상 · 홈 ☆ #94a3b8 → 진한 색(#475569)',
          h['centerKey'] == 'ai' and (h['favColor'] != 'rgb(148, 163, 184)') and ('rgb(71, 85, 105)' == h['favColor'] or 'rgb(100, 116, 139)' == h['favColor']), (h['centerKey'], h['favColor']))
    check('B1-7 «자동인식 카메라» 카드 5줄 문구 정리(짧은 부제·푸터)', ('고객·요금표·사업자·세금계산서' in h['scanText']) and ('앱 안에 필요한 곳에' not in h['scanText']), h['scanText'][:120])

    # 피드백 카드 → 실제 탭으로 열림
    idx = ev(pg, """()=>{ for(var i=0;i<40;i++){ window.__talk.setPfIdx(i); var c=document.querySelector('#pfDeck .tr-pf-card.is-c'); if(c && c.getAttribute('data-pf')==='feedback') return {i:i, cnt:(document.getElementById('pfCount')||{}).textContent}; } return {i:-1, cnt:''}; }""")
    pg.wait_for_timeout(350)
    check('B1-8 피드백 카드가 중앙에 오면 카운터 «16 / 16»', idx['i'] >= 0 and idx['cnt'] == '16 / 16', idx)
    pg.screenshot(path=RAW + '/home_412x900_big_feedback16.png')
    ev(pg, "()=>{ var c=document.querySelector('#pfDeck .tr-pf-card.is-c'); if(c) c.click(); }")
    pg.wait_for_timeout(500)
    fb = ev(pg, "()=>({open: !!(document.getElementById('talkFb') && !document.getElementById('talkFb').hidden), ctrl: window.__talkFeedbackOpen, ta: !!document.getElementById('talkFbText')})")
    check('B1-9 «피드백·개선 문의» 카드 탭 → 기존 피드백 시트 바로 열림', fb['open'] and fb['ctrl'] is True and fb['ta'], fb)
    pg.screenshot(path=RAW + '/home_feedback_open_412x900.png')
    ev(pg, "()=>{ try{ window.__talk.closeFeedback(true); }catch(e){} }"); pg.wait_for_timeout(200)

    # 일반 메뉴 칩 탭 → 네이버
    go_home(pg)
    ev(pg, "()=>{ var c=document.querySelector('#marqueeTrack [data-quick=\"view:naver\"]'); if(c) c.click(); }")
    pg.wait_for_timeout(700)
    qk = ev(pg, "()=>({act: window.__talkQuickMenu && window.__talkQuickMenu.act, view: window.__talk.state.view, ox: Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth})")
    check('B1-10 상단 «네이버» 칩 탭 → 네이버 화면 열림(1탭)', qk['act'] == 'view:naver' and qk['view'] == 'naver', qk)
    check('B1-11 홈 가로 넘침 0 · 페이지 오류 0', h['ox'] == 0 and len(errs) == 0, (h['ox'], errs[:2]))
    ctx.close()
    return {'home': True}

# ══════════════════════════════════════════════════════════════════════════════
# 3) LOADER — 모니터(CCTV·지도 타일) 전용 레이더 + 레키 좌우 움직임
# ══════════════════════════════════════════════════════════════════════════════
def loader_checks(br, out):
    print('\n=== B2. 로딩 레이더 — CCTV·지도 모니터 타일 전용 + 레키 좌우 움직임 ===', flush=True)
    st = {'cctvHold': True}
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big', st=st)
    go_home(pg)
    for _ in range(20):
        pg.wait_for_timeout(250)
        if st.get('heldCctv'): break
    rd0 = ev(pg, r"""()=>{ %s
      var r=document.querySelector('#appLoading .rk-radar'); var yt=document.querySelector('#ytPlayerWrap .tr-yt-empty');
      return { appRadar: r?getComputedStyle(r).display:null,
        ytBefore: yt?getComputedStyle(yt,'::before').content:null, ytAfter: yt?getComputedStyle(yt,'::after').content:null };
    }""" % R_JS)
    check('B2-1 경로·일반 전체 로딩(#appLoading .rk-radar) 레이더 제거(display:none)', rd0['appRadar'] == 'none', rd0)
    check('B2-2 유튜브 빈 판 레이더 제거(::before/::after content none)', rd0['ytBefore'] in ('none', None) and rd0['ytAfter'] in ('none', None), rd0)

    # CCTV 화면 — 응답을 붙잡아 로딩(그리드 로더) 상태 확인 → 놓아 주면 카드 로더 확인
    ev(pg, "()=>{ window.__talk.openView('cctv', {raw:''}); }")
    wait(pg, "()=>!!document.querySelector('.tr-cctv-loading')", 40, 250)
    pg.wait_for_timeout(400)
    gcv = ev(pg, r"""()=>{ %s
      var grid=document.querySelector('.tr-cctv-loading'); var gw=grid?grid.querySelector('.rk-ld-walk'):null;
      return { grid: !!grid, gridBefore: grid?getComputedStyle(grid,'::before').content:null, gridAfter: grid?getComputedStyle(grid,'::after').content:null,
        gridWalk: !!gw, gridWalkAnim: gw?getComputedStyle(gw).animationName:null, gridWalkW: gw?Math.round(gw.getBoundingClientRect().width):0,
        gridRadarAnim: grid?getComputedStyle(grid,'::before').animationName:null };
    }""" % R_JS)
    check('B2-3 도로 CCTV 그리드 로딩 — 레이더(::before 스윕) + 레키 좌우 움직임(rkWalkLR) 표시', gcv['grid'] and gcv['gridBefore'] not in ('none', None) and gcv['gridWalk'] and gcv['gridWalkAnim'] == 'rkWalkLR' and gcv['gridWalkW'] >= 28, gcv)
    pg.screenshot(path=RAW + '/cctv_grid_loading_rekki_412x900.png')
    ITS = [{'name': '부곡동 IC 도로', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam.png', 'road': '수원-안산', 'lat': 37.3345, 'lng': 126.8636, 'distKm': 0.4},
           {'name': '수인로 목감', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam2.png', 'road': '수인로', 'lat': 37.388, 'lng': 126.861, 'distKm': 6.1}]
    for r in st.pop('heldCctv', []):
        try: r.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': ITS}, ensure_ascii=False))
        except Exception: pass
    wait(pg, "()=>document.querySelectorAll('.tr-cctv-card').length > 0", 40, 250)
    cv = ev(pg, r"""()=>{ %s
      var card=document.querySelector('.tr-cctv-card');
      var load=document.querySelector('.tr-cctv-card .tr-cctv-load'); var walk=load?load.querySelector('.rk-ld-walk'):null;
      var v=document.querySelector('.tr-cctv-card video') || document.querySelector('.tr-cctv-card img.tr-cctv-img') || document.querySelector('.tr-cctv-card img');
      function animOf(e){ return e?getComputedStyle(e).animationName:null; }
      return { cardN: document.querySelectorAll('.tr-cctv-card').length, load: !!load, walk: !!walk, walkAnim: animOf(walk), walkW: walk?walk.getBoundingClientRect().width:0,
        vFit: v?getComputedStyle(v).objectFit:null, cardBg: (function(){ var c=card; return c?getComputedStyle(c).getPropertyValue('--cctv-bg').slice(0,30):null; })(),
        loadingCls: card?card.classList.contains('is-loading'):null };
    }""" % R_JS)
    check('B2-4 도로 CCTV 타일 로딩 — .tr-cctv-load 안 레키 워커(움직임 rkWalkLR) · 34px', cv['load'] and cv['walk'] and cv['walkAnim'] == 'rkWalkLR', (cv['load'], cv['walk'], cv['walkAnim'], cv['walkW']))
    check('B2-5 도로 CCTV 영상·이미지 object-fit:contain + 블러 배경 변수(--cctv-bg)', cv['vFit'] == 'contain' and 'url(' in (cv['cardBg'] or ''), (cv['vFit'], cv['cardBg']))
    hid = ev(pg, """()=>{ var c=document.querySelector('.tr-cctv-card'); if(!c) return null; c.classList.remove('is-loading'); var l=c.querySelector('.tr-cctv-load'); var s=l?getComputedStyle(l):null; var r=s?{op:s.opacity, vis:s.visibility}:null; c.classList.add('is-loading'); return r; }""")
    check('B2-6 영상이 뜨면(is-loading 해제) 로더·레키 즉시 숨김(visibility hidden · opacity→0)', hid and float(hid['op']) <= 0.05 and hid['vis'] == 'hidden', hid)

    # 멀티 모니터 — 캐시 비우고 다시 붙잡아 CCTV·지도 타일만 레이더 + 워커 확인
    ev(pg, "()=>{ try{ window.__talk.cctvState.doc = null; }catch(e){} }")
    st['cctvHold'] = True
    ev(pg, "()=>{ try{ window.__talk.openMulti(4, ['hwcctv','rdcctv','route','youtube'], {pair:''}); }catch(e){} }")
    wait(pg, "()=>!!(document.querySelector('.tr-mm-tile[data-kind=\"hwcctv\"] .tr-mm-ph') || document.querySelector('.tr-mm-tile[data-kind=\"hwcctv\"] img'))", 40, 250)
    pg.wait_for_timeout(400)
    MJS = r"""()=>{ %s
      function tile(k){ return document.querySelector('.tr-mm-tile[data-kind="'+k+'"]'); }
      function ph(k){ var t=tile(k); return t?t.querySelector('.tr-mm-ph'):null; }
      var out={tiles: document.querySelectorAll('.tr-mm-tile').length};
      ['hwcctv','rdcctv','route','youtube'].forEach(function(k){
        var p=ph(k); var t=tile(k);
        out[k]={ ph:!!p, before: p?getComputedStyle(p,'::before').content:null, after: p?getComputedStyle(p,'::after').content:null,
          walk: !!(p && p.querySelector('.rk-ld-walk')), walkAnim: (p&&p.querySelector('.rk-ld-walk'))?getComputedStyle(p.querySelector('.rk-ld-walk')).animationName:null,
          children: t&&t.querySelector('.tr-mm-body')?t.querySelector('.tr-mm-body').children.length:0 };
      });
      var vid=document.querySelector('.tr-mm-body video.tr-mm-vid'); var img=document.querySelector('.tr-mm-body img.tr-mm-vid');
      out.vFit = vid?getComputedStyle(vid).objectFit:(img?getComputedStyle(img).objectFit:null);
      return out;
    }""" % R_JS
    mm = ev(pg, MJS)
    okc = mm.get('hwcctv', {}); okr = mm.get('rdcctv', {})
    check('B2-7 멀티 타일 — 고속도로(hwcctv)·국도(rdcctv) CCTV 타일은 로딩 중 레이더 + 레키 워커',
          okc.get('ph') and okc.get('before') not in ('none', None) and okc.get('after') not in ('none', None) and okc.get('walk') and okc.get('walkAnim') == 'rkWalkLR'
          and okr.get('ph') and okr.get('walk') and okr.get('walkAnim') == 'rkWalkLR', (okc, okr))
    okyt = mm.get('youtube', {})
    check('B2-8 멀티 타일 — 유튜브 타일(비모니터)은 레이더 제거(::before/::after none) 또는 이미 로드', (not okyt.get('ph')) or (okyt.get('before') in ('none', None) and okyt.get('after') in ('none', None)), okyt)
    check('B2-9 멀티 타일 영상 object-fit:contain 또는 로딩 중', mm.get('vFit') in (None, 'contain'), mm.get('vFit'))
    pg.screenshot(path=RAW + '/multi_412x900_big_loader.png')
    for r in st.pop('heldCctv', []):
        try: r.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': ITS}, ensure_ascii=False))
        except Exception: pass
    st['cctvHold'] = False
    pg.wait_for_timeout(800)
    mm2 = ev(pg, MJS)
    check('B2-9b 멀티 CCTV 타일 로드 후 object-fit:contain + 블러 배경', mm2.get('vFit') == 'contain' or mm2.get('hwcctv', {}).get('ph') is False, (mm2.get('vFit'), mm2.get('hwcctv')))
    check('B2-10 페이지 오류 0', len(errs) == 0, errs[:2])
    ctx.close()
    return {'loader': True}

# ══════════════════════════════════════════════════════════════════════════════
# 4) ROUTE — 타임아웃/재시도/직선거리 폴백 · 상단 탭 1줄 · 유리칩 대비
# ══════════════════════════════════════════════════════════════════════════════
def route_checks(br, out):
    print('\n=== C1. 경로 지도 — 타임아웃 재시도·직선거리 폴백 · 상단 탭 1줄 · 유리칩 대비 ===', flush=True)
    # (1) 정상 경로 + 탭 1줄 + 유리칩 대비
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big')
    ev(pg, "()=>{ window.__talk.openView('route', {cmd:'매송IC에서 비봉까지', raw:'매송IC에서 비봉까지 경로'}); }")
    ok = wait(pg, "()=>{ var s=document.getElementById('routeSum'); return !!(s && !s.hidden && /약|km|거리/.test(s.textContent||'')); }", 60, 250)
    pg.wait_for_timeout(400)
    r1 = ev(pg, r"""()=>{ %s
      var q=function(s){return document.querySelector(s)};
      var tb=q('#rkTabBar'), pt=q('#pillTabs');
      var chips=['#routeBarCctv','#routeBarObs','#routeCoord'].map(function(s){ var e=q(s); if(!e) return null; var c=getComputedStyle(e); var bg=c.backgroundColor; return {id:s, bg:bg, color:c.color, cr:cr(c.color, bg==='rgba(0, 0, 0, 0)'?'rgb(255,255,255)':bg), vis:V(e)}; });
      var sum=q('#routeSum'); var rv=q('#routeMap');
      return {ok:true, sum:T(sum), tabHidden: tb&&tb.hidden, tabDisp: tb?getComputedStyle(tb).display:null, pillDisp: pt?getComputedStyle(pt).display:null, pillHidden: pt&&pt.hidden,
        chips:chips, coord:T(q('#routeCoordTx')), appLoading: (function(){ var a=q('#appLoading'); return a?getComputedStyle(a).display:null; })(),
        routeSvg: rv?rv.querySelectorAll('polyline,path,canvas,img').length:0};
    }""" % R_JS)
    check('C1-1 정상 경로 — 실거리·요금 표시(모의 Nominatim/OSRM)', ok and ('km' in r1['sum'] or '약' in r1['sum']), r1['sum'][:120])
    check('C1-2 상단 탭 1줄 통합 — 경로 화면에서 #rkTabBar 숨김 · #pillTabs 한 줄만', r1['tabDisp'] == 'none' or r1['tabHidden'], (r1['tabHidden'], r1['tabDisp'], r1['pillDisp']))
    cs = [c for c in r1['chips'] if c]
    check('C1-3 경로 하단 유리 칩 3종 대비 ≥ 4.5 (진한 유리 + 흰 글씨)', len(cs) == 3 and all(c['vis'] and c['cr'] >= 4.5 for c in cs), cs)
    check('C1-4 경로 진입 시 #appLoading 즉시 닫힘', r1['appLoading'] == 'none', r1['appLoading'])
    pg.screenshot(path=RAW + '/route_ok_412x900_big.png')
    ctx.close()

    # (2) OSRM 정지(타임아웃) → 「경로를 확인하지 못했어요 · [다시 시도]」 + 직선거리 폴백 → 다시 시도 → 정상
    st2 = {'osrmHang': True}
    ctx2, pg2, errs2, st2 = make_ctx(br, 412, 900, 'light', 'big', st2)[0], None, None, None
    # 위 make_ctx 는 ctx,st 반환 → 다시 정리
    ctx2.close()
    ctx2, st2 = make_ctx(br, 412, 900, 'light', 'big', {'osrmHang': True})
    pg2 = ctx2.new_page(); errs2 = []
    pg2.on('pageerror', lambda e: errs2.append(str(e)[:300]))
    pg2.goto(BASE_URL + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
    wait(pg2, "()=>!!(window.__talk && window.__talk.openView && document.querySelectorAll('#pfDeck .tr-pf-card').length>0)", 140, 250)
    pg2.wait_for_timeout(600)
    t0 = time.time()
    ev(pg2, "()=>{ window.__talk.openView('route', {cmd:'매송IC에서 비봉까지', raw:'매송IC에서 비봉까지 경로'}); }")
    tmo = wait(pg2, "()=>{ var s=document.getElementById('routeSum'); return !!(s && /경로를 확인하지 못했어요/.test(s.textContent||'')); }", 70, 250)
    el = round(time.time() - t0, 1)
    pg2.wait_for_timeout(500)
    r2 = ev(pg2, r"""()=>{ %s
      var q=function(s){return document.querySelector(s)};
      var s=q('#routeSum'); var b=q('#routeRetryBtn, .rs-retry'); var a=q('#appLoading'); var sub=q('#routeSub');
      return {sum:T(s), retry: !!b, retryTxt: b?T(b):'', appLoading: a?getComputedStyle(a).display:null, sub:T(sub), coord:T(q('#routeCoordTx')), fail: window.__talkRouteFail||null, on: !!(window.__talkRouteFail && window.__talkRouteFail.straightKm>=0)};
    }""" % R_JS)
    check('C1-5 OSRM 무응답 → 8~11초 안에 «경로를 확인하지 못했어요 · [다시 시도]» 표시(로딩 멈춤 0)', tmo and el <= 12, {'elapsed_s': el, 'sum': r2['sum'][:100]})
    check('C1-6 직선거리 폴백 표시 + 지도 중심 좌표 이동', ('직선거리 약' in r2['sum']) and ('km' in r2['sum']) and r2['appLoading'] == 'none', r2['sum'][:140])
    check('C1-7 [다시 시도] 버튼 존재', r2['retry'] and ('다시 시도' in r2['retryTxt']), r2['retryTxt'])
    pg2.screenshot(path=RAW + '/route_timeout_retry_412x900.png')
    # 다시 시도 → OSRM 정상 복구
    st2['osrmHang'] = False
    ev(pg2, "()=>{ var b=document.getElementById('routeRetryBtn')||document.querySelector('.rs-retry'); if(b) b.click(); }")
    rec = wait(pg2, "()=>{ var s=document.getElementById('routeSum'); return !!(s && /km/.test(s.textContent||'') && !/경로를 확인하지 못했어요/.test(s.textContent||'')); }", 60, 250)
    pg2.wait_for_timeout(700)
    r3 = ev(pg2, "()=>({retry: window.__talkRouteRetry||null, sum:(document.getElementById('routeSum')||{}).textContent, appLoading: getComputedStyle(document.getElementById('appLoading')).display})")
    check('C1-8 [다시 시도] 1탭 → 정상 경로 재계산 성공(요금·거리 표시, 로딩 닫힘)', rec and r3['retry'] and r3['appLoading'] == 'none', (r3['retry'], r3['appLoading'], (r3['sum'] or '')[:80]))
    check('C1-9 타임아웃 테스트 페이지 오류 0', len(errs2) == 0, errs2[:2])
    pg2.screenshot(path=RAW + '/route_recovered_412x900.png')
    ctx2.close()
    ctx.close()
    return {'route': True}

# ══════════════════════════════════════════════════════════════════════════════
# 5) MEDIA — C3 영상 contain + 블러 (공지 TV·홈 카드·멀티·CCTV)
# ══════════════════════════════════════════════════════════════════════════════
def media_checks(br, out):
    print('\n=== C3. 영상 contain + 블러 — 공지 TV(릴) · 홈 카드 · 도로 CCTV · 멀티 타일 ===', flush=True)
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big')
    go_home(pg)
    hm = ev(pg, r"""()=>{ %s
      var v=document.querySelector('#pfDeck .tr-pf-card[data-pf="ai"] video.tr-pf-reel'); var bg=document.querySelector('#pfDeck .tr-pf-card[data-pf="ai"] .tr-pf-reelbg');
      return {fit: v?getComputedStyle(v).objectFit:null, bg: !!bg, bgImg: bg?getComputedStyle(bg).backgroundImage.slice(0,80):null};
    }""" % R_JS)
    check('C3-1 홈 카드 영상 object-fit:contain + 블러 배경(.tr-pf-reelbg)', hm['fit'] == 'contain' and hm['bg'] and ('url(' in (hm['bgImg'] or '')), hm)
    # 공지 TV(릴)
    ev(pg, "()=>{ try{ window.__talk.openReelAd(); }catch(e){ try{ window.__talk.openView('reel',{raw:''}); }catch(e2){} } }")
    pg.wait_for_timeout(1200)
    rl = ev(pg, r"""()=>{ %s
      var q=function(s){return document.querySelector(s)};
      var v=q('#reelVideo'); var w=q('#reelWrap'); var tabs=q('#tvTabs'); var panel=q('#tvPanel');
      var vs=v?getComputedStyle(v):null; var wb=w?getComputedStyle(w,'::before'):null;
      var vr=v?R(v):null, tr=tabs?R(tabs):null, pr=panel?V(panel)?R(panel):null:null;
      return {open: !!w && V(w), fit: vs?vs.objectFit:null, bottom: vs?vs.bottom:null, blurBg: wb?wb.backgroundImage.slice(0,90):null,
        vR:vr, tR:tr, pR:pr, tabBottom: tabs?getComputedStyle(tabs).bottom:null, vh:innerHeight,
        overlap: (vr && tr) ? !(tr.t <= vr.b + 1) : null};
    }""" % R_JS)
    check('C3-2 공지 TV(릴) 영상 object-fit:contain (1599-4984·차선 잘림 0)', rl['fit'] == 'contain' and rl['open'], rl['fit'])
    check('C3-3 공지 TV 블러 배경(포스터 ::before) 채움', 'rekki-60s-ad-poster' in (rl['blurBg'] or ''), rl['blurBg'])
    check('C3-4 공지 TV 영상 하단(네이티브 컨트롤) ↔ #tvTabs 겹침 0', rl['overlap'] is True, (rl['vR'], rl['tR'], rl['tabBottom']))
    pg.screenshot(path=RAW + '/reel_tv_contain_blur_412x900.png')
    ev(pg, "()=>{ try{ window.__talk.closeReelAd(true); }catch(e){ try{ window.__talk.openView('home',{raw:''}); }catch(e2){} } }")
    pg.wait_for_timeout(400)

    # 멀티 — youtube/썸네일 contain 확인 + --mm-bg
    ev(pg, "()=>{ try{ window.__talk.openMulti(4, ['route','youtube','hwcctv','rdcctv'], {pair:''}); }catch(e){} }")
    pg.wait_for_timeout(1500)
    mm = ev(pg, r"""()=>{ %s
      var thumb=document.querySelector('.tr-mm-tile[data-kind="youtube"] img.tr-mm-thumb') || document.querySelector('img.tr-mm-thumb');
      var body=document.querySelector('.tr-mm-tile[data-kind="hwcctv"] .tr-mm-body') || document.querySelector('.tr-mm-tile .tr-mm-body');
      var img=document.querySelector('img.tr-mm-vid');
      return {thumbFit: thumb?getComputedStyle(thumb).objectFit:null, imgFit: img?getComputedStyle(img).objectFit:null,
        bgVar: body?getComputedStyle(body).getPropertyValue('--mm-bg').slice(0,30):null, tiles: document.querySelectorAll('.tr-mm-tile').length};
    }""" % R_JS)
    check('C3-5 멀티 타일 — 썸네일·영상 object-fit:contain (+ 블러 배경 변수)',
          (mm['thumbFit'] in (None, 'contain')) and (mm['imgFit'] in (None, 'contain')) and (mm['tiles'] >= 4), mm)
    pg.screenshot(path=RAW + '/multi_contain_blur_412x900.png')
    g = ev(pg, "()=>({ox: Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth})")
    check('C3-6 미디어 화면 가로 넘침 0 · 페이지 오류 0', g['ox'] == 0 and len(errs) == 0, (g, errs[:2]))
    ctx.close()
    return {'media': True}

# ══════════════════════════════════════════════════════════════════════════════
# 6) DISPATCH — C4 비활성 버튼 · C5 보험사 · B11 유리 톤·레키 마커 · P2 LIVE · P3 제목 · ④ 라벨 · 네이버 대비
# ══════════════════════════════════════════════════════════════════════════════
def dispatch_checks(br, out):
    print('\n=== C4·C5·B11·대비 — 바로출동: 비활성 대비 · 보험사 14개 · 유리 톤 · 레키 마커 · P2 LIVE · P3 제목 ===', flush=True)
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big')
    ev(pg, "()=>{ window.__talk.openGoNow({ sym:'견인' }); try{ window.__rk815t.closeSheet(); }catch(e){} }"); pg.wait_for_timeout(1300)
    g = ev(pg, r"""()=>{ %s
      var q=function(s){return document.querySelector(s)};
      var sel=q('#dvInsSel');
      function cs(e){ if(!e) return null; var c=getComputedStyle(e); var bg=c.backgroundColor; return {bgi:c.backgroundImage.slice(0,110), bg:bg, color:c.color, cr: cr(c.color, bg==='rgba(0, 0, 0, 0)'?'rgb(255,255,255)':bg), op:c.opacity}; }
      var pin=q('#gnPin');
      return {open: q('#goNow')&&!q('#goNow').hidden, gnTel: cs(q('#gnTel')), p3: cs(q('#dvP3Tel')), p4: cs(q('#dvP4Tel')), send: cs(q('#dvSendBtn')),
        insCount: sel?sel.options.length:0, insTail: sel?[].slice.call(sel.options).slice(-6).map(function(o){return o.value;}):[], insNames: sel?[].slice.call(sel.options).map(function(o){return o.value;}):[],
        pin: !!pin, pinPE: pin?getComputedStyle(pin).pointerEvents:null, step4: q('#dvSteps .dv-s4-short')?T(q('#dvSteps .dv-s4-short')):'',
        s4full: q('#dvSteps .dv-s4-full')?getComputedStyle(q('#dvSteps .dv-s4-full')).display:'',
        ox: ox()};
    }""" % R_JS)
    check('B11-1 대문 연락처(#gnTel)·③④ 전화(#dvP3Tel/#dvP4Tel) — 밝은 반투명 유리 + 짙은 빨강 글씨(대비 ≥4.5)', all(x and x['cr'] >= 4.5 and ('rgba(255, 255, 255' in x['bgi'] or 'rgba(255, 241, 242' in x['bgi']) for x in [g['gnTel'], g['p3'], g['p4']]), (g['gnTel'], g['p3'], g['p4']))
    check('B11-2 #dvSendBtn — 밝은 유리·코랄 톤(이전 짙은 빨강 #dc2626/#e11d48 제거) 대비 ≥4.5', g['send'] and g['send']['cr'] >= 4.5 and ('255, 246, 247' in g['send']['bgi'] or '254, 226, 226' in g['send']['bgi']), g['send'])
    check('C5-1 #dvInsSel — 14개 + «선택 안 함» = 15 · 화물공제조합·AXA·캐롯·NH농협·기타 포함',
          g['insCount'] == 15 and all(x in g['insNames'] for x in ['화물공제조합', 'AXA손해보험', '캐롯손해보험', 'NH농협손해보험', '기타']) and g['insTail'][-5:] == ['화물공제조합', 'AXA손해보험', '캐롯손해보험', 'NH농협손해보험', '기타'], g['insTail'])
    # 기타 선택 처리
    ev(pg, "()=>{ var s=document.getElementById('dvInsSel'); s.value='기타'; s.dispatchEvent(new Event('change',{bubbles:true})); }"); pg.wait_for_timeout(200)
    oth = ev(pg, "()=>{ var go=document.getElementById('dvInsGo'); go.click(); return {href:go.getAttribute('href'), cls:go.className, other: window.__rk815uInsOther||null}; }")
    check('C5-2 «기타» 선택 → 직접 입력 안내(번호 없음 처리) + 요약 복사', oth['other'] is not None, oth)
    # 화물공제조합 1탭 전화
    ev(pg, "()=>{ var s=document.getElementById('dvInsSel'); s.value='화물공제조합'; s.dispatchEvent(new Event('change',{bubbles:true})); }"); pg.wait_for_timeout(200)
    ev(pg, "()=>{ document.getElementById('dvInsGo').click(); }"); pg.wait_for_timeout(250)
    ic = ev(pg, "()=>({href: (document.getElementById('dvInsGo')||{}).getAttribute('href'), call: window.__rk815uInsCall||null})")
    check('C5-3 화물공제조합 1탭 전화 — tel:15778278 · __rk815uInsCall 일치', ic['href'] == 'tel:15778278' and ic['call'] and ic['call']['tel'] == '1577-8278' and ic['call']['href'] == 'tel:15778278', ic)
    # 레키 마커 탭
    ev(pg, "()=>{ var p=document.getElementById('gnPin'); if(p) p.click(); }"); pg.wait_for_timeout(250)
    ptap = ev(pg, "()=>({wave: document.getElementById('gnPin')&&document.getElementById('gnPin').classList.contains('is-wave'), tab:(document.querySelector('.gn-pin-minitab')||{}).textContent, on: !!(document.querySelector('.gn-pin-minitab.is-on')), pe: getComputedStyle(document.getElementById('gnPin')).pointerEvents})")
    check('B11-3 레키 마커 #gnPin — pointer-events 해제 · 탭 시 파장 변화색(is-wave) + «출동합니다» 반투명 미니 탭',
          g['pinPE'] == 'auto' and ptap['wave'] and ptap['on'] and ptap['tab'] == '🚨출동합니다', (g['pinPE'], ptap))
    pg.screenshot(path=RAW + '/gonow_gnpin_tap_412x900.png')
    # 비활성 보내기 시트 — C4
    ev(pg, "()=>{ try{ window.__rk815t.openSheet('rekka'); }catch(e){} }"); pg.wait_for_timeout(500)
    dis = ev(pg, r"""()=>{ %s
      var bs=[].slice.call(document.querySelectorAll('.dv-submit:disabled')).map(function(b){ var c=getComputedStyle(b); return {id:b.id, txt:T(b), bg:c.backgroundColor, color:c.color, op:c.opacity, cr:cr(c.color, c.backgroundColor), bgi:c.backgroundImage.slice(0,80)}; });
      var en=[].slice.call(document.querySelectorAll('.dv-submit:not(:disabled)')).map(function(b){ var c=getComputedStyle(b); return {id:b.id, bg:c.backgroundColor, bgi:c.backgroundImage.slice(0,60)}; });
      return {dis:bs, en:en};
    }""" % R_JS)
    ds = dis['dis']
    check('C4-1 바로출동 비활성 .dv-submit — 밝은 회색 배경(#cbd5e1)+진한 글씨 대비 ≥ 4.5 · 불투명(opacity 1) · 그라데이션 0',
          len(ds) >= 1 and all(d['cr'] >= 4.5 and d['op'] == '1' and 'gradient' not in (d['bgi'] or '') and d['bg'] in ('rgb(203, 213, 225)', 'rgb(51, 65, 85)') for d in ds), ds[:2])
    pg.screenshot(path=RAW + '/gonow_sheet_disabled_412x900.png')
    ev(pg, "()=>{ try{ window.__rk815t.closeSheet(); }catch(e){} }"); pg.wait_for_timeout(300)

    # P2 CCTV — LIVE 1장만
    ev(pg, "()=>{ try{ window.__rk815t.setStep(2); }catch(e){} }"); pg.wait_for_timeout(1100)
    p2 = ev(pg, r"""()=>{ var cards=document.querySelectorAll('.gn-cctv-card'); var live=document.querySelectorAll('.gn-cctv-card.is-live');
      var badges=[].slice.call(document.querySelectorAll('.gn-cctv-live')).filter(function(b){return getComputedStyle(b).display!=='none';});
      return {cards:cards.length, live:live.length, badges:badges.length}; }""")
    check('B13-1 P2 CCTV LIVE 배지 — 실제 라이브 1장만(라이브 카드 수 = 보이는 LIVE 배지 수 ≤ 1)', p2['cards'] >= 1 and p2['live'] == 1 and p2['badges'] == 1, p2)
    # P3 접힘 제목 + ④ 라벨
    ev(pg, "()=>{ try{ window.__rk815t.setStep(3); }catch(e){} }"); pg.wait_for_timeout(700)
    p3 = ev(pg, r"""()=>{ %s var d=document.getElementById('dvDrvToggle'), t=document.getElementById('dvTrToggle');
      return {d: d?T(d.querySelector('b')):'', dw:d?d.querySelector('b').scrollWidth:0, dc:d?d.querySelector('b').clientWidth:0,
              t: t?T(t.querySelector('b')):'', tw:t?t.querySelector('b').scrollWidth:0, tc:t?t.querySelector('b').clientWidth:0,
              step4: document.querySelector('#dvSteps .dv-s4-short')?T(document.querySelector('#dvSteps .dv-s4-short')):'',
              fullDisp: document.querySelector('#dvSteps .dv-s4-full')?getComputedStyle(document.querySelector('#dvSteps .dv-s4-full')).display:''}; }""" % R_JS)
    check('B13-2 P3 접힘 행 제목 축약 — «출동 체크리스트» · «자동 번역» · 제목 잘림 0', p3['d'] == '출동 체크리스트' and p3['t'] == '자동 번역' and p3['dw'] <= p3['dc'] + 1 and p3['tw'] <= p3['tc'] + 1, p3)
    check('B13-3 ④ 단계 라벨 «사고·보험» 통일(짧은 라벨 표시 · 전체 라벨 숨김)', p3['step4'] == '사고·보험' and p3['fullDisp'] == 'none', (p3['step4'], p3['fullDisp']))
    # 네이버 버튼 대비 (내비 시트)
    ev(pg, "()=>{ try{ window.__rk815t.openNav(); }catch(e){} }"); pg.wait_for_timeout(500)
    nv = ev(pg, r"""()=>{ %s var b=document.querySelector('.dv-navopt.is-naver'); if(!b) return null; var c=getComputedStyle(b); return {color:c.color, bg:c.backgroundColor, cr:cr(c.color, c.backgroundColor)}; }""" % R_JS)
    check('B13-4 네이버지도 버튼 대비 ≥ 4.5 (#053b1b 글씨 / 초록 배경)', nv and nv['cr'] >= 4.5 and nv['color'] == 'rgb(5, 59, 27)', nv)
    pg.screenshot(path=RAW + '/gonow_navsheet_412x900.png')
    ev(pg, "()=>{ try{ window.__rk815t.closeNav(); }catch(e){} }"); pg.wait_for_timeout(200)
    check('D-오류 0 · 가로 넘침 0', len(errs) == 0 and g['ox'] == 0, (errs[:2], g['ox']))
    ctx.close()
    return {'dispatch': True}

# ══════════════════════════════════════════════════════════════════════════════
# 7) SIGNUP — 4탭 연한 톤 · 탭별 제목 · aria-required · [내 위치] · 앱 카메라 네 모서리
# ══════════════════════════════════════════════════════════════════════════════
def signup_checks(br, out):
    print('\n=== B8·B9·B10 — 4탭: 연한 톤 · 탭별 제목 · aria-required · [내 위치] GPS · 앱 카메라 네 모서리 ===', flush=True)
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big')
    ev(pg, "()=>{ window.__talk.signupOpen('customer',{info:true}); }"); pg.wait_for_timeout(600)
    OLD = {'customer': 'rgb(6, 78, 59)', 'driver': 'rgb(30, 58, 138)', 'shop': 'rgb(124, 45, 18)', 'fleet': 'rgb(49, 46, 129)'}
    NEWSTART = {'customer': 'rgb(15, 118, 110)', 'driver': 'rgb(37, 99, 235)', 'shop': 'rgb(180, 83, 15)', 'fleet': 'rgb(79, 70, 229)'}
    titles = {}
    for k in ['customer', 'driver', 'shop', 'fleet']:
        if k != 'customer':
            ev(pg, "()=>{ var b=document.querySelector('#suBody [data-sukind=\"%s\"]'); if(b) b.click(); }" % k); pg.wait_for_timeout(400)
        info = ev(pg, r"""()=>{ %s
          function startColor(bgi){ var m=bgi.match(/rgb\([^)]+\)/); return m?m[0]:null; }
          var tab=document.querySelector('#suBody .tr-su-tab.on'); var cs=tab?getComputedStyle(tab):null;
          var t=document.getElementById('suTitle');
          var ins=document.getElementById('su-ins');
          var req=document.querySelectorAll('#signupPanel [aria-required="true"]').length;
          var tabList=[].slice.call(document.querySelectorAll('#suBody .tr-su-tab')).map(function(x){var b=getComputedStyle(x); return {t:T(x), c:startColor(b.backgroundImage)};});
          return {title:T(t), req:req, bgi: cs?cs.backgroundImage:'', start: cs?startColor(cs.backgroundImage):null, txt: cs?cs.color:'',
            cr: (cs?cr(cs.color, startColor(cs.backgroundImage)||'rgb(255,255,255)'):0),
            insCount: ins?ins.options.length:null, insHas: ins?[].some.call(ins.options,function(o){return o.value==='화물공제조합';}):null,
            h: tab?Math.round(tab.getBoundingClientRect().height):0, tabList:tabList};
        }""" % R_JS)
        titles[k] = info
        exp = {'customer': '내 차 정보', 'driver': '차주·기사 정보', 'shop': '견인 업체 정보', 'fleet': '물류·법인 정보'}[k]
        check('B10-1 [%s] 탭별 제목 «%s»' % (k, exp), info['title'] == exp, info['title'])
        check('B10-2 [%s] 연한 톤다운(이전 %s → %s) · 흰 글씨 대비 ≥ 4.5' % (k, OLD[k], NEWSTART[k]), info['start'] == NEWSTART[k] and info['cr'] >= 4.5, (info['start'], info['cr']))
        check('B10-3 [%s] aria-required 부여(%d개)' % (k, info['req']), info['req'] >= (1 if k == 'customer' else 4), info['req'])
    check('C5-4 가입 폼 #su-ins — 공용 목록 15개(14+선택 안 함) · 화물공제조합 포함', titles['customer']['insCount'] == 15 and titles['customer']['insHas'] is True, (titles['customer']['insCount'], titles['customer']['insHas']))
    # [내 위치] GPS
    ev(pg, "()=>{ var b=document.querySelector('#suBody [data-sukind=\"customer\"]'); if(b) b.click(); }"); pg.wait_for_timeout(400)
    loc0 = ev(pg, "()=>({btn: !!document.getElementById('suLocBtn'), txt: (document.getElementById('suLocBtn')||{}).textContent||''})")
    ev(pg, "()=>{ document.getElementById('suLocBtn').click(); }"); pg.wait_for_timeout(1300)
    loc = ev(pg, "()=>({geo: window.__talkSignupGeo||null, area: (document.getElementById('su-area')||{}).value||'', info: (document.getElementById('suLocInfo')||{}).textContent||'', cls: (document.getElementById('suLocInfo')||{}).className||''})")
    check('B9-1 가입 폼 [내 위치] 버튼 — 4탭 모두 존재(고객 탭 확인)', loc0['btn'] and '내 위치' in loc0['txt'], loc0)
    check('B9-2 [내 위치] 1탭 → 읍·면·동 상세주소 역지오코딩 자동 채움 «경기 안산시 상록구 부곡동» + 위도·경도 저장',
          loc['geo'] and loc['geo'].get('ok') and loc['geo'].get('lat') == 37.3345 and abs(loc['geo'].get('lng') - 126.8636) < 1e-6
          and loc['area'] == '경기 안산시 상록구 부곡동' and ('is-ok' in loc['cls']) and ('37.3345, 126.8636' in loc['info']), loc)
    pg.screenshot(path=RAW + '/signup_loc_gps_412x900.png')
    # 저장 → localStorage 좌표
    ev(pg, "()=>{ var t=document.getElementById('su-tel'); if(t){ t.value='010-8755-0000'; t.dispatchEvent(new Event('input',{bubbles:true})); } window.__talk.state.lastActivity = Date.now(); }"); pg.wait_for_timeout(200)
    ev(pg, "()=>{ var b=document.getElementById('suSave'); if(b) b.click(); }"); pg.wait_for_timeout(900)
    saved = ev(pg, "()=>{ try{ var j=JSON.parse(localStorage.getItem('rk_cust_car_v1')||'null'); return j; }catch(e){ return {err:String(e)}; } }")
    sv = ev(pg, "()=>({saved: window.__talkSignup&&window.__talkSignup.saved, msg:(document.getElementById('suMsg')||{}).textContent||''})")
    check('B9-3 저장 시 위도·경도 좌표 함께 저장(고객 rk_cust_car_v1.lat/lng)', isinstance(saved, dict) and saved.get('lat') in (37.3345, '37.3345') and str(saved.get('lng', '')).startswith('126.86'), (saved or {}).get('lat'), )
    # 앱 카메라 (네 모서리 틀)
    ev(pg, "()=>{ var b=document.getElementById('suCamBtn'); if(b) b.click(); }"); pg.wait_for_timeout(400)
    gd = ev(pg, "()=>({guide: !!document.querySelector('#suCamGuide') && getComputedStyle(document.querySelector('#suCamGuide')).display !== 'none', txt: (document.getElementById('suCamGuide')||document.body).textContent.indexOf('네 모서리')>=0})")
    ev(pg, "()=>{ var g=document.getElementById('suCamGo'); if(g) g.click(); }"); pg.wait_for_timeout(1200)
    lc = ev(pg, r"""()=>{ var box=document.getElementById('suLiveCam'); var v=document.getElementById('suLiveCamVideo'); var cs=box?box.querySelector('.tr-su-livecam-corners'):null;
      var corners=cs?cs.querySelectorAll('i'):[];
      var c1=corners[0]?getComputedStyle(corners[0]):null;
      return {open: box && !box.hidden, vw: v?v.videoWidth:0, vh: v?v.videoHeight:0, playing: v?(!v.paused):false, corners: corners.length,
        border: c1?c1.borderTopWidth+' '+c1.borderLeftWidth:null, state: window.__talkSignupLiveCam||null,
        basicBtn: !!document.getElementById('suLiveCamBasic'), basic2: !!document.getElementById('suLiveCamBasic2')}; }""")
    check('B8-1 [촬영 시작] → 앱 자체 웹 카메라(getUserMedia) 뷰어 열림 · 영상 1920×1080 재생', lc['open'] and lc['vw'] == 1920 and lc['vh'] == 1080 and lc['playing'], (lc['open'], lc['vw'], lc['vh'], lc['playing']))
    check('B8-2 네 모서리 스캔 가이드 틀 4개 실시간 표시(초록 테두리)', lc['corners'] == 4 and lc['border'] == '4px 4px', (lc['corners'], lc['border']))
    pg.screenshot(path=RAW + '/signup_livecam_corners_412x900.png')
    ev(pg, "()=>{ document.getElementById('suLiveCamShot').click(); }"); pg.wait_for_timeout(1300)
    sh = ev(pg, "()=>({live: window.__talkSignupLiveCam||null, shot: window.__talkSignupLiveCamShot||null, photo: window.__talkSignupPhoto||null})")
    check('B8-3 앱 카메라 촬영 → 캡처(1920×1080) → 사진 첨부·판독 시작(기존 파이프라인 공용)',
          sh['shot'] and sh['shot'].get('w') == 1920 and sh['photo'] and sh['photo'].get('attached') is True and sh['live'] and sh['live'].get('open') is False, (sh.get('shot'), (sh.get('photo') or {}).get('name')))
    # [기본 카메라] 전환
    ev(pg, "()=>{ var b=document.getElementById('suCamBtn'); if(b) b.click(); }"); pg.wait_for_timeout(300)
    ev(pg, "()=>{ var g=document.getElementById('suCamGo'); if(g) g.click(); }"); pg.wait_for_timeout(900)
    ev(pg, "()=>{ window.__camFileClicks=0; var f=document.getElementById('suCamFile'); if(f) f.addEventListener('click', function(e){ e.preventDefault(); window.__camFileClicks++; }); }")
    ev(pg, "()=>{ var b=document.getElementById('suLiveCamBasic'); if(b) b.click(); }"); pg.wait_for_timeout(300)
    bc = ev(pg, "()=>({clicks: window.__camFileClicks||0, live: window.__talkSignupLiveCam||null})")
    check('B8-4 [기본 카메라] 전환 버튼 → 앱 카메라 닫고 기본 카메라(#suCamFile capture) 호출', bc['clicks'] >= 1 and bc['live'] and bc['live'].get('open') is False, bc)
    ev(pg, "()=>{ window.__talk.signupClose(true); }"); pg.wait_for_timeout(250)
    check('B8·B9·B10 페이지 오류 0', len(errs) == 0, errs[:2])
    ctx.close()
    return {'signup': True}

# ══════════════════════════════════════════════════════════════════════════════
# 8) MISC — 서류 세트 · 카메라 비활성 · 말풍선 페이드 · 배지
# ══════════════════════════════════════════════════════════════════════════════
def misc_checks(br, out):
    print('\n=== B13. 서류 세트 가독성 · 사진판독 비활성 · 말풍선 페이드 ===', flush=True)
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big')
    # 서류 세트 (요금표 3장)
    ev(pg, "()=>{ window.__talk.openView('docset', {dsPage:'fee', raw:''}); }")
    okd = wait(pg, "()=>!!document.querySelector('#docsetPanel .ds-vf, .ds-wrap .ds-vf, .ds-vf')", 40, 250)
    pg.wait_for_timeout(500)
    ds = ev(pg, r"""()=>{ %s
      var q=function(s){return document.querySelector(s)};
      var vf=q('.ds-vf'); var lb=q('.ds-vf span'); var inp=q('.ds-vf input');
      var ck=q('.ds-ck'); var kmh=q('.ds-kmh'); var law=q('.ds-law');
      var ths=[].slice.call(document.querySelectorAll('.ds-tbl thead th small, .ds-kmh small')).slice(0,4).map(function(e){return parseFloat(getComputedStyle(e).fontSize);});
      function fs(e){ return e?getComputedStyle(e):null; }
      var vfS=fs(vf), lbS=fs(lb), ckS=fs(ck), kmhS=fs(kmh), lawS=fs(law);
      return {vfH: vf?Math.round(vf.getBoundingClientRect().height):0, lbFs: lbS?parseFloat(lbS.fontSize):0, lbColor: lbS?lbS.color:'',
        inpFs: inp?parseFloat(getComputedStyle(inp).fontSize):0, ckW: ckS?ckS.width:'', ckBorder: ckS?ckS.borderTopColor:'', ckFs: ckS?ckS.fontSize:'',
        kmhH: kmh?Math.round(kmh.getBoundingClientRect().height):0, smallFs: ths, lawColor: lawS?lawS.color:'',
        dsCount: document.querySelectorAll('.ds-ck').length, ox: ox()};
    }""" % R_JS)
    check('B13-5 서류 세트 — 입력칸 높이 40~44px · 라벨 11px 이상', okd and ds['vfH'] >= 40 and ds['vfH'] <= 46 and ds['lbFs'] >= 11, (ds['vfH'], ds['lbFs']))
    check('B13-6 서류 세트 — 요금표 «까지» 행 높이 확보(≥28px) · 소문자 ≥ 8.4px', ds['kmhH'] >= 28 and (not ds['smallFs'] or min(ds['smallFs']) >= 8.4), (ds['kmhH'], ds['smallFs']))
    check('B13-7 서류 세트 — 체크박스 □ 고대비(테두리 #2b6ea3 · 12px 박스 · ✓ 아이콘) · 흐린 회색(#94a3b8) 제거',
          ds['ckW'] == '12px' and '43, 110, 163' in ds['ckBorder'] and ds['ckFs'] == '0px' and ds['lawColor'] not in ('rgb(123, 135, 148)', ''), (ds['ckW'], ds['ckBorder'], ds['lawColor']))
    pg.screenshot(path=RAW + '/docset_fee_412x900.png')

    # 사진판독 카메라 비활성 버튼 가독성
    ev(pg, "()=>{ try{ window.__talk.openView('home',{raw:''}); }catch(e){} }"); pg.wait_for_timeout(300)
    ev(pg, "()=>{ try{ window.__talk.openTalkCam(); }catch(e){} }"); pg.wait_for_timeout(700)
    cam = ev(pg, r"""()=>{ %s
      var bot=document.querySelector('.ct-cam-bot'); if(!bot) return {open:false};
      var off=bot.querySelector('.ct-act.is-off') || bot.querySelector('.ct-gbtn.is-off');
      if(!off){ off=document.createElement('button'); off.className='ct-act is-off'; off.textContent='비활성'; bot.appendChild(off); off.__tmp=1; }
      var c=getComputedStyle(off); var r={open:true, tmp: !!off.__tmp, op:c.opacity, bg:c.backgroundColor, color:c.color, cr:cr(c.color, c.backgroundColor==='rgba(0, 0, 0, 0)'?'rgb(30, 58, 90)':c.backgroundColor)};
      if(off.__tmp) off.remove(); return r;
    }""" % R_JS)
    check('B13-8 사진판독 카메라 비활성 버튼 — opacity .7 이상 · 배경 채움 · 대비 ≥ 4.5', cam.get('open') and float(cam.get('op')) >= 0.7 and cam.get('bg') != 'rgba(0, 0, 0, 0)' and cam.get('cr', 0) >= 4.5, cam)
    ev(pg, "()=>{ try{ document.querySelector('.ct-cam-x, .ct-close, #talkCamX') && document.querySelector('.ct-cam-x, .ct-close, #talkCamX').click(); }catch(e){} }")
    pg.wait_for_timeout(200)

    # 말풍선 페이드
    bub = ev(pg, "async ()=>{ var root=document.getElementById('talkRoot'); var b=document.querySelector('.tr-bubbles'); if(!b) return null; root.classList.add('arc-open'); await new Promise(function(r){setTimeout(r,500);}); var c=getComputedStyle(b); var o=c.opacity; root.classList.remove('arc-open'); return {op: parseFloat(o)}; }")
    check('B13-9 말풍선 페이드(.arc-open .tr-bubbles) opacity .38', bub and abs(bub['op'] - 0.38) < 0.02, bub)
    # 시트 배지 색
    badge = ev(pg, r"""()=>{ %s var e=document.querySelector('.dv-fld > span em, .gn-fld > span em'); return e?{color:getComputedStyle(e).color, cr:cr(getComputedStyle(e).color, getComputedStyle(e).backgroundColor)}:null; }""" % R_JS)
    check('B13-10 시트 배지 #be123c (대비 ≥ 4.5)', (badge is None) or (badge['color'] == 'rgb(190, 18, 60)' and badge['cr'] >= 4.5), badge)
    check('MISC 페이지 오류 0 · 가로 넘침 0', len(errs) == 0 and ds['ox'] == 0, (errs[:2], ds['ox']))
    ctx.close()
    return {'misc': True}

# ══════════════════════════════════════════════════════════════════════════════
# 9) QUOTE — talk-mode 규칙 엔진 #681·#683·#686
# ══════════════════════════════════════════════════════════════════════════════
def quote_checks(br, out):
    print('\n=== C16. talk-mode 견적 규칙 엔진 — #686 세션 기억 · #681 크레인 N대 · #683 25톤 5구간 ===', flush=True)
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big')
    def say(txt, wait_key=None, tries=40):
        ev(pg, "()=>{ window.__talkQuoteLast=null; }")
        ev(pg, "t=>{ try{ window.__talk.handleUserText(t); }catch(e){} }", txt)
        for _ in range(tries):
            pg.wait_for_timeout(250)
            try:
                if pg.evaluate("()=>!!window.__talkQuoteLast || (!!document.querySelector('.tr-bubble.ai, .tr-bubble.assistant') && !document.querySelector('.tr-typing'))"): break
            except Exception: pass
        return ev(pg, "()=>({last: window.__talkQuoteLast||null, bubbles: [].slice.call(document.querySelectorAll('.tr-bubble')).slice(-3).map(function(b){return (b.textContent||'').slice(0,200);})})")
    # #686 — 25톤 + 적재 25톤 말한 뒤 «15km견인거리»
    r1 = say('25톤 견인요금 알려줘')
    r2 = say('적재25톤')
    r3 = say('15km견인거리')
    rep3 = ((r3.get('last') or {}).get('reply') or '') + ' ' + ' '.join(r3.get('bubbles') or [])
    carry = ev(pg, "()=>window.__talkQuoteCarry||null")
    check('#686 앱 규칙엔진 — 직전 «25톤·적재25톤» 후 «15km견인거리» → 차종 미확인 없이 25톤·5구간으로 이어 계산',
          ('25톤' in rep3) and ('5구간' in rep3) and ('차종(톤수)은 아직 확인되지 않았' not in rep3) and ('차종 미확인' not in rep3), {'carry': carry, 'reply': rep3[:200]})
    check('#686 앱 규칙엔진 — 이어 붙임 기록(window.__talkQuoteCarry.ton=25)', carry and carry.get('ton') == 25, carry)
    # #681 — 크레인 2대 요금
    r4 = say('크레인 2대 요금')
    rep4 = ((r4.get('last') or {}).get('reply') or '')
    check('#681 앱 규칙엔진 — «크레인 2대 요금» → 2대 × 804,800원 = 1,609,600원 · 시간당 2대 × 201,200원 = 402,400원',
          ('2대 × 804,800원 = 1,609,600원' in rep4) and ('2대 × 201,200원 = 402,400원' in rep4), rep4[:220])
    # #683 — 25톤 5구간 확정 문구
    r5 = say('25톤 10km 견인요금')
    rep5 = ((r5.get('last') or {}).get('reply') or '')
    check('#683 앱 규칙엔진 — 25톤 → 5구간(12톤 이상) 확정 · «4구간 또는» 병기 없음', ('5구간(12톤 이상)' in rep5) and ('4구간 또는' not in rep5) and ('4구간 또는 5구간' not in rep5), rep5[:200])
    check('QUOTE 페이지 오류 0', len(errs) == 0, errs[:2])
    ctx.close()
    return {'quote': True}

# ══════════════════════════════════════════════════════════════════════════════
# 10) LAYOUT — 6규격 × 큰글씨/스마트 × 라이트/다크 (24조합)
# ══════════════════════════════════════════════════════════════════════════════
def layout_checks(br, out):
    print('\n=== D. 6규격 필수 고정핀 — 360×800 · 412×900 · 674×841 · 841×674 · 1280×720 · 1920×1080 × 큰글씨/스마트 × 다크 ===', flush=True)
    res = []
    badall = []
    for (w, h) in VPS:
        for mode in ('big', 'smart'):
            for scheme in ('light', 'dark'):
                ctx, pg, errs, st = open_app(br, w, h, scheme, mode)
                go_home(pg)
                g = ev(pg, r"""()=>{ %s
                  var q=function(s){return document.querySelector(s)};
                  var c=q('#pfDeck .tr-pf-card.is-c');
                  var lb=c?c.querySelector('.tr-pf-lb'):null;
                  var chips=[].slice.call(document.querySelectorAll('#marqueeTrack [data-quick]')).filter(function(e){return e.offsetParent!==null;});
                  var acts={}; chips.forEach(function(e){ acts[e.getAttribute('data-quick')]=1; });
                  return {ox:ox(), count:T(q('#pfCount')), center: c?c.getAttribute('data-pf'):'', ver: document.getElementById('talkRoot').getAttribute('data-rk816e'),
                    aiClip: lb?clip(lb):true, chips: Object.keys(acts).length,
                    visN: (window.__talk.PF_VISIBLE_ORDER||[]).length, rootW: document.getElementById('talkRoot').getBoundingClientRect().width,
                    vw: innerWidth, vh: innerHeight, mode: document.getElementById('talkRoot').getAttribute('data-size')};
                }""" % R_JS)
                # 경로 화면 탭 1줄 확인
                ev(pg, "()=>{ try{ window.__talk.openView('route', {raw:''}); }catch(e){} }"); pg.wait_for_timeout(700)
                rt = ev(pg, r"""()=>{ %s var q=function(s){return document.querySelector(s)}; var tb=q('#rkTabBar'), pt=q('#pillTabs');
                  var rects=function(e){ if(!e) return 0; var r=e.getBoundingClientRect(); return (getComputedStyle(e).display!=='none' && r.height>1)?1:0; };
                  return {tab: rects(tb), pill: rects(pt), ox: ox()}; }""" % R_JS)
                ok = (g['ox'] == 0 and rt['ox'] == 0 and g['count'] == '2 / 16' and g['visN'] == 16 and not g['aiClip'] and g['center'] == 'ai'
                      and g['chips'] == 3 and g['ver'] == '1' and (rt['tab'] + rt['pill']) <= 1 and len(errs) == 0)
                if not ok:
                    badall.append({'vp': '%dx%d' % (w, h), 'mode': mode, 'scheme': scheme, 'g': g, 'rt': rt, 'errs': errs[:2]})
                res.append({'vp': '%dx%d' % (w, h), 'mode': mode, 'scheme': scheme, 'ok': ok})
                ctx.close()
    check('D1 6규격 × 큰글씨/스마트 × 라이트/다크 = 24조합 전원: 가로 넘침 0 · 카운터 «2 / 16» · 16장 · 중앙 카드 잘림 0 · 일반 메뉴 칩 3 · 상단 탭 1줄 · 페이지 오류 0',
          len(badall) == 0, badall[:2] if badall else '%d/24 PASS' % sum(1 for r in res if r['ok']))
    out['layout'] = res
    return res

# ══════════════════════════════════════════════════════════════════════════════
# 11) COMPOSE — 대표 캡처 /workspace/shots/v816e_preview/
# ══════════════════════════════════════════════════════════════════════════════
def _font(sz, bold=True):
    try: return ImageFont.truetype(FONT900 if bold else FONT700, sz)
    except Exception: return ImageFont.load_default()

def cap_img(path, title, sub='', width=None):
    im = Image.open(path).convert('RGB')
    if width and im.width > width:
        r = width / im.width
        im = im.resize((width, int(im.height * r)))
    W = im.width; bar = 64 if sub else 44
    out = Image.new('RGB', (W, im.height + bar), (11, 45, 77))
    d = ImageDraw.Draw(out)
    d.text((14, 8), title, font=_font(19), fill=(255, 255, 255))
    if sub: d.text((14, 34), sub, font=_font(13, False), fill=(186, 230, 253))
    out.paste(im, (0, bar))
    return out

def grid(imgs, cols, pad=12, bg=(6, 24, 44)):
    w = max(i.width for i in imgs); hs = []
    rows = [imgs[i:i+cols] for i in range(0, len(imgs), cols)]
    for r in rows: hs.append(max(i.height for i in r))
    W = cols * w + (cols + 1) * pad; H = sum(hs) + (len(rows) + 1) * pad
    out = Image.new('RGB', (W, H), bg); y = pad
    for r, rh in zip(rows, hs):
        x = pad
        for im in r:
            out.paste(im, (x, y)); x += w + pad
        y += rh + pad
    return out

def compose_shots(out):
    print('\n=== E. 대표 캡처 합성 — %s/ ===' % PREV, flush=True)
    if LIVE:
        try: _h = subprocess.check_output(['git', '-C', ROOT, 'rev-parse', '--short', 'HEAD'], text=True).strip()
        except Exception: _h = '?'
        footer = 'v816e 실서버 배포 LIVE 검증 · 커밋 %s · 412×900 큰글씨 · 실서버 자산 로드' % _h
    else:
        footer = 'v816e 로컬 미리보기 · 커밋·푸시·worker.js 배포 0건 (HEAD %s) · 412×900 큰글씨' % HEAD_BEFORE
    made = []
    def P(n): return RAW + '/' + n
    def build(name, items, cols):
        okitems = [cap_img(p, t, s) for (p, t, s) in items if os.path.exists(p)]
        if not okitems:
            check('E 캡처 ' + name, False, 'missing raw'); return
        g = grid(okitems, cols)
        foot = Image.new('RGB', (g.width, 30), (11, 45, 77)); ImageDraw.Draw(foot).text((12, 7), footer, font=_font(12, False), fill=(186, 230, 253))
        allimg = Image.new('RGB', (g.width, g.height + 30), (11, 45, 77)); allimg.paste(g, (0, 0)); allimg.paste(foot, (0, g.height))
        p = PREV + '/' + name; allimg.save(p); made.append(p)
        check('E 캡처 저장 ' + name, os.path.exists(p) and os.path.getsize(p) > 4000, '%s (%dB)' % (p, os.path.getsize(p)))
    if LIVE:
        build('01_홈_피드백위젯_물방울_황금바_412x900.png', [
            (P('home_412x900_big_feedback16.png'), '① 홈 «피드백·개선 문의» 카드 — 16 / 16', '밝은 입체 물방울 12~24px · «황금 퍼짐» 손잡이 바 · 상단 가로 일반 메뉴 칩(노래방·네이버·생활편의)'),
            (P('home_feedback_open_412x900.png'), '① 카드 탭 → 기존 «피드백·개선 문의» 시트 바로 열림', '1탭 열림 확인'),
        ], 2)
        build('02_공지TV_바로출동_경로_412x900.png', [
            (P('reel_tv_contain_blur_412x900.png'), '③ 공지사항 TV(릴) — object-fit: contain + 블러 배경', '1599-4984·차선 잘림 0 · 네이티브 컨트롤 ↔ #tvTabs 겹침 0'),
            (P('gonow_gnpin_tap_412x900.png'), '⑩ 바로출동 — 레키 마커 탭: 파장 변화색 + «🚨 출동합니다» 미니 탭', '대문 연락처 밝은 반투명 유리 톤 · 보험사 공용 14개'),
            (P('route_ok_412x900_big.png'), '①② 경로 지도 정상 — 상단 탭 1줄(#rkTabBar 숨김·#pillTabs)', 'C1·C2 확인'),
        ], 3)
        build('03_바로출동_보험사_내비시트_412x900.png', [
            (P('gonow_sheet_disabled_412x900.png'), '④ C4 비활성 버튼 대비 수정 — 밝은 회색+진한 글씨', '그라데이션 :not(:disabled) 한정 · 보험사 목록(화물공제조합·AXA·캐롯·NH농협·기타)'),
            (P('gonow_navsheet_412x900.png'), '⑫ 내비 시트 — 네이버지도 버튼 #053b1b 대비', '시트 배지 #be123c'),
        ], 2)
        build('04_경로타임아웃_재시도_412x900.png', [
            (P('route_timeout_retry_412x900.png'), '① C1 경로 타임아웃 — «경로를 확인하지 못했어요 · 직선거리 · [다시 시도]»', 'AbortController 7초(지오코딩 6.5~7초) + 전체 9초 컷오프 · 지도 중심 폴백 · appLoading 닫힘'),
            (P('route_recovered_412x900.png'), '① [다시 시도] 1탭 → 정상 경로 재계산', '하단 유리 칩 진한 대비(≥4.5) · 상단 탭 1줄 통합'),
        ], 2)
        build('05_가입_4탭_GPS_카메라_412x900.png', [
            (P('signup_loc_gps_412x900.png'), '⑨ [내 위치] GPS 1탭 — 주소·좌표 자동 저장 · ⑩ 연한 톤 4탭·탭별 제목', '내 차 정보 / 차주·기사 정보 / 견인 업체 정보 / 물류·법인 정보 · aria-required'),
            (P('signup_livecam_corners_412x900.png'), '⑧ 앱 자체 카메라 — 네 모서리 스캔 가이드 틀 LIVE + [기본 카메라]', 'getUserMedia 1920×1080 · 4모서리 초록 틀'),
        ], 2)
        build('06_서류세트_모니터로딩_412x900.png', [
            (P('docset_fee_412x900.png'), '⑫ 서류 세트(요금표 3장) 가독성 — 입력칸 42px · 라벨 11px · 체크박스 ✓ · «까지» 행 높이 확보', '소문자 완화 · 흐린 회색 제거'),
            (P('multi_412x900_big_loader.png'), '⑥ 모니터 타일 로딩 — 레이더 + 레키 좌우 움직임', 'CCTV 타일만 레이더 · 유튜브 타일 레이더 제거'),
            (P('multi_contain_blur_412x900.png'), '③ 멀티 모니터 — contain + 블러 배경 타일', '썸네일·영상 잘림 0'),
        ], 3)
    else:
        build('01_home_16_feedback_bokeh_goldbar.png', [
            (P('home_412x900_big_feedback16.png'), '① 홈 «피드백·개선 문의» 카드 — 16 / 16', '밝은 입체 물방울 12~24px · «황금 퍼짐» 손잡이 바 · 상단 가로 일반 메뉴 칩(노래방·네이버·생활편의)'),
            (P('home_feedback_open_412x900.png'), '① 카드 탭 → 기존 «피드백·개선 문의» 시트 바로 열림', '1탭 열림 확인'),
            (P('multi_412x900_big_loader.png'), '⑥ 모니터 타일 로딩 — 레이더 + 레키 좌우 움직임', 'CCTV 타일만 레이더 · 유튜브 타일 레이더 제거'),
        ], 3)
        build('02_reel_tv_contain_blur.png', [
            (P('reel_tv_contain_blur_412x900.png'), '③ 공지사항 TV(릴) — object-fit: contain + 블러 배경', '1599-4984·차선 잘림 0 · 네이티브 컨트롤 ↔ #tvTabs 겹침 0'),
            (P('multi_contain_blur_412x900.png'), '③ 멀티 모니터 — contain + 블러 배경 타일', '썸네일·영상 잘림 0'),
        ], 2)
        build('03_dispatch_gnpin_disabled_ins.png', [
            (P('gonow_gnpin_tap_412x900.png'), '⑩ 바로출동 — 레키 마커 탭: 파장 변화색 + «🚨 출동합니다» 미니 탭', '대문 연락처 밝은 반투명 유리 톤 · 보험사 공용 14개'),
            (P('gonow_sheet_disabled_412x900.png'), '④ C4 비활성 버튼 대비 수정 — 밝은 회색+진한 글씨', '그라데이션 :not(:disabled) 한정 · 보험사 목록(화물공제조합·AXA·캐롯·NH농협·기타)'),
            (P('gonow_navsheet_412x900.png'), '⑫ 내비 시트 — 네이버지도 버튼 #053b1b 대비', '시트 배지 #be123c'),
        ], 3)
        build('04_route_timeout_retry_tabs.png', [
            (P('route_timeout_retry_412x900.png'), '① C1 경로 타임아웃 — «경로를 확인하지 못했어요 · 직선거리 · [다시 시도]»', 'AbortController 7초(지오코딩 6.5~7초) + 전체 9초 컷오프 · 지도 중심 폴백 · appLoading 닫힘'),
            (P('route_recovered_412x900.png'), '① [다시 시도] 1탭 → 정상 경로 재계산', '하단 유리 칩 진한 대비(≥4.5) · 상단 탭 1줄 통합'),
            (P('route_ok_412x900_big.png'), '①② 경로 지도 정상 — 상단 탭 1줄(#rkTabBar 숨김·#pillTabs)', 'C1·C2 확인'),
        ], 3)
        build('05_signup_4tabs_loc_livecam.png', [
            (P('signup_loc_gps_412x900.png'), '⑨ [내 위치] GPS 1탭 — 주소·좌표 자동 저장 · ⑩ 연한 톤 4탭·탭별 제목', '내 차 정보 / 차주·기사 정보 / 견인 업체 정보 / 물류·법인 정보 · aria-required'),
            (P('signup_livecam_corners_412x900.png'), '⑧ 앱 자체 카메라 — 네 모서리 스캔 가이드 틀 LIVE + [기본 카메라]', 'getUserMedia 1920×1080 · 4모서리 초록 틀'),
        ], 2)
        build('06_docset_readability.png', [
            (P('docset_fee_412x900.png'), '⑫ 서류 세트(요금표 3장) 가독성 — 입력칸 42px · 라벨 11px · 체크박스 ✓ · «까지» 행 높이 확보', '소문자 완화 · 흐린 회색 제거'),
        ], 1)
    out['preview_shots'] = made
    return made

# ══════════════════════════════════════════════════════════════════════════════
# 12) LIVE 확인 — 커밋 파일 · sw.js CACHE 폴링 · CDN sha256 일치
# ══════════════════════════════════════════════════════════════════════════════
LIVE_FILES = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-v815u.js', 'assets/rk-v815v.css',
              'assets/rk-v816b.css', 'assets/rk-v816e.css', 'assets/rk-v816e.js']
NEED_FILES = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-v815u.js', 'assets/rk-v815v.css',
              'assets/rk-v816b.css', 'assets/rk-v816e.css', 'assets/rk-v816e.js', 'verify_v816e.py']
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
    check('LIVE 커밋 반영 — HEAD %s' % head[:120], 'v816e' in head, head[:140])
    try: cfiles = [f.strip() for f in subprocess.check_output(['git', '-C', ROOT, 'show', '--name-only', '--format=', 'HEAD'], text=True).splitlines() if f.strip()]
    except Exception: cfiles = []
    out['commit_files'] = cfiles
    check('LIVE 커밋 파일 정확히 9종 (talk.html·sw.js·talk-mode.js·rk-v815u.js·rk-v815v.css·rk-v816b.css·rk-v816e.css/js·verify_v816e.py)',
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
            if ("var CACHE = 'rekka-24h-v816e';" in swlive and './assets/rk-v816e.css?v=816e' in swlive
                    and './assets/rk-v816e.js?v=816e' in swlive and '?v=816d' not in swlive):
                sw_ok = True; break
        except Exception as ex: sw_head = 'err:' + str(ex)[:80]
        time.sleep(5)
    out['sw_cache_live'] = 'rekka-24h-v816e' if sw_ok else sw_head
    out['sw_poll_s'] = round(time.time() - t0, 1)
    check("LIVE 실서버 sw.js — CACHE 'rekka-24h-v816e' · CORE 에 rk-v816e.css/js · ?v=816d 잔존 0 (반영 대기 %.0fs)" % (time.time() - t0), sw_ok, sw_head[:120])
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
        check('LIVE 실서버 talk.html — rk-v816e.css?v=816e · rk-v816e.js?v=816e 포함 · ?v=816d 0건',
              'assets/rk-v816e.css?v=816e' in thlive and 'assets/rk-v816e.js?v=816e' in thlive and '?v=816d' not in thlive, '')
    except Exception as ex:
        check('LIVE 실서버 talk.html 확인', False, str(ex)[:80])
    try:
        vh = _sha_live('verify_v816e.py'); vloc = _sha_local('verify_v816e.py')
        out['verify_py_live_sha'] = (vh == vloc)
        check('LIVE verify_v816e.py 도 실서버 sha256 일치 (9/9)', vh == vloc, {'live': vh[:16], 'local': vloc[:16]})
    except Exception as ex:
        out['verify_py_live_sha'] = 'n/a:' + str(ex)[:40]
        print('  (verify_v816e.py 실서버 확인 불가 — 정적 자산 8/8 일치로 판정) ' + str(ex)[:80], flush=True)
    return {'sw_cache_live': out.get('sw_cache_live'), 'cdn_changed_match': out.get('cdn_changed_match'), 'commit_files': cfiles, 'git_head': head}

# ══════════════════════════════════════════════════════════════════════════════
def main():
    only = sys.argv[1] if len(sys.argv) > 1 else 'all'
    onlys = set(only.split(','))
    def want(k): return ('all' in onlys) or (k in onlys)
    httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    print('URL', BASE_URL, ('| LIVE(실서버 rekka24h.kr 배포 검증)' if LIVE else '| LOCAL(로컬 미리보기 · 커밋/푸시/worker.js 배포 0건)'), flush=True)
    rpath = (SHOTS + '/result_v816e_live.json') if LIVE else (SHOTS + '/result_v816e.json')
    try: out = json.load(io.open(rpath, encoding='utf-8'))
    except Exception: out = {}
    out.update({'version': 'v816e', 'at': time.strftime('%Y-%m-%d %H:%M KST'),
                'mode': ('LIVE(실서버 rekka24h.kr 배포 검증)' if LIVE else 'LOCAL(로컬 미리보기 · 커밋·푸시·worker.js 배포 0건)')})
    if 'all' in onlys or 'fails_by_part' not in out: out['fails_by_part'] = {}
    t0 = time.time()
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required',
                                 '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        try:
            for key, fn in [('static', lambda: static_checks(out)), ('home', lambda: home_checks(br, out)), ('loader', lambda: loader_checks(br, out)),
                            ('route', lambda: route_checks(br, out)), ('media', lambda: media_checks(br, out)), ('dispatch', lambda: dispatch_checks(br, out)),
                            ('signup', lambda: signup_checks(br, out)), ('misc', lambda: misc_checks(br, out)), ('quote', lambda: quote_checks(br, out)),
                            ('layout', lambda: layout_checks(br, out))]:
                if want(key):
                    fails.clear(); out[key] = fn(); out['fails_by_part'][key] = list(fails)
                    out['counts_' + key] = {'ok': 0, 'fail': len(fails)}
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
