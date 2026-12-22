# -*- coding: utf-8 -*-
"""v816i 검증 — 29차 (로컬 미리보기 / LIVE=1 실서버 배포 검증 · worker.js 무수정)
  ① 요금계산기 «② 전체 표준 요금표 ›» 버튼 청록 구분 색상 (흰 글씨 대비 ≥ 4.5:1)
  ② 바로출동 → ② 렉카연대 접수 — 출동 증상 3×3 그리드 (잠금해제 · 비상급유 · 기타)
     · 선택 파랑 강조 · POST /api/dispatch/request 전송 값 · 010-8753-4982 자동 채움 문자 · 관리자 실시간 접수함 표시
  ③ 홈 캐러셀 위젯 숨김(이동·멀티 모니터·노래방·네이버·생활편의 + 공식채널/옛 유튜브·레키 TV) — 16장 → 10장 (카운터 N / 10)
     · 미니멀 카드: 배지 알약·부제 줄 제거 → 비주얼 + 굵은 제목만 (가입하기 · 공식채널 · 고속도로·국도 CCTV)
     · 상단 가로 메뉴 줄(내 모음·노래방·네이버·생활편의·방송·정보)·음성 명령은 그대로 동작
  ④ 자동인식 카메라 — 빈 화면 [자동 저장 · 복사] / 저장 완료 [자동 저장됨 · 복사] 라벨 고정
  ⑤ (steering) 사고제보 — GPS 확인 줄 한글 주소(역지오코딩) + 사고 위치 자동 채움 · AI 분석 버튼 즉시 반응(안내 토스트/포커스 · 즉시 요약)
  사용: python3 verify_v816i.py [static|fee|syms|home|docscan|report|matrix|shot|all]   (matrix 뒤에 light|dark|all)
         LIVE=1 python3 verify_v816i.py [static|fee|syms|home|docscan|report|matrix|shot|live|all]
         (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=816i + CDN sha256 + sw.js CACHE 폴링)
  산출물: /workspace/shots/v816i_preview/*.png (대표 5장) · /workspace/shots/v816i/result_v816i.json · _raw/
          LIVE /workspace/shots/v816i_live/ (캡처 + 결과 JSON: result_v816i_live.json)
"""
import os, sys, io, json, time, threading, functools, re, subprocess, urllib.request, hashlib
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
import verify_v807i as base, verify_v816f as VF, _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = 8995
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
LIVE_SHOTS = '/workspace/shots/v816i_live'
BASE_URL = (LIVE_BASE + 'talk.html?v=816i&dev=4984') if LIVE else ('http://127.0.0.1:%d/talk.html?v=816i&dev=4984' % PORT)
VF.BASE_URL = BASE_URL
SHOTS = LIVE_SHOTS if LIVE else '/workspace/shots/v816i'
PREV = LIVE_SHOTS if LIVE else '/workspace/shots/v816i_preview'
RAW = SHOTS + '/_raw'
for d in (SHOTS, PREV, RAW):
    os.makedirs(d, exist_ok=True)
VPS = [(360, 800), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
FONT900 = '/workspace/fonts/NotoSansKR-900.ttf'
FONT700 = '/workspace/fonts/NotoSansKR-700.ttf'
HEAD_BEFORE = '132b94a'
WJS = '/workspace/work/rekka-seo/worker/worker.js'
ANA_OK = {'ok': True, 'headline': '[AI] 경기 안산시 상록구 부곡동 전복 사고', 'summary': '교통정보 안내 말씀드립니다. 경기 안산시 상록구 부곡동 부근 전복 사고로 정체가 예상됩니다.', 'tags': ['전복', '화물차'], 'risk': 3, 'fallback': False}
GEO_OK = {'display_name': '상록구 부곡동, 안산시, 경기, 대한민국', 'address': {'province': '경기', 'city': '안산시', 'borough': '상록구', 'suburb': '부곡동', 'road': '수인로', 'house_number': '123'}}

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:420]) if extra not in ('', None) else ''), flush=True)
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

# ── 색 대비 계산(Python) ──────────────────────────────────────────────────────
def _lum(rgb):
    c = [max(0.0, min(1.0, v / 255.0)) for v in rgb[:3]]
    c = [v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4 for v in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
def contrast(a, b):
    l1, l2 = _lum(a), _lum(b)
    if l1 < l2: l1, l2 = l2, l1
    return round((l1 + 0.05) / (l2 + 0.05), 2)
def parse_rgb(s):
    out = []
    for part in re.findall(r'rgba?\(([^)]+)\)', s or ''):
        nums = [x.strip() for x in part.split(',')]
        try: out.append([float(nums[0]), float(nums[1]), float(nums[2])] + ([float(nums[3])] if len(nums) > 3 else [1.0]))
        except Exception: pass
    return out
def blend(fg, bg):
    a = fg[3] if len(fg) > 3 else 1.0
    return [fg[i] * a + bg[i] * (1 - a) for i in range(3)]

# ── 앱 열기 ───────────────────────────────────────────────────────────────────
def make_ctx(br, w=412, h=900, scheme='light', mode='big', st=None, admin=True):
    ctx, st = VF.make_ctx(br, w, h, scheme, mode, {} if st is None else st, admin=admin)
    def rev_h(route):
        st['geoHits'] = st.get('geoHits', 0) + 1
        if st.get('geoFail'):
            route.abort(); return
        route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'},
                      body=json.dumps(GEO_OK, ensure_ascii=False))
    ctx.route(re.compile(r'nominatim\.openstreetmap\.org/reverse'), rev_h)
    def ana_h(route):
        st['anaHits'] = st.get('anaHits', 0) + 1
        try: st.setdefault('anaBodies', []).append(json.loads(route.request.post_data or '{}'))
        except Exception: pass
        if st.get('anaHold'): st.setdefault('heldAna', []).append(route); return
        if st.get('anaFail'): route.abort(); return
        route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'},
                      body=json.dumps(st.get('anaResp') or ANA_OK, ensure_ascii=False))
    ctx.route(re.compile(r'/api/report/analyze'), ana_h)
    return ctx, st
def open_app(br, w=412, h=900, scheme='light', mode='big', st=None, admin=True):
    ctx, st = make_ctx(br, w, h, scheme, mode, st, admin=admin)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.goto(BASE_URL + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=(90000 if LIVE else 60000))
    wait(pg, "()=>!!(window.__talk && window.__talk.openView && document.getElementById('talkRoot') && document.querySelectorAll('#pfDeck .tr-pf-card').length>0)", (140 if LIVE else 120), 250)
    pg.wait_for_timeout(900 if LIVE else 800)
    return ctx, pg, errs, st
def go_home(pg):
    ev(pg, "()=>{ try{ window.__talk.closeGoNow && window.__talk.closeGoNow(); }catch(e){} try{ window.__talk.closeExt && window.__talk.closeExt(); }catch(e){} try{ window.__talk.openView('home',{raw:''}); }catch(e){} }")
    pg.wait_for_timeout(420)

R_JS = r"""
function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left*10)/10,r:Math.round(b.right*10)/10,t:Math.round(b.top*10)/10,b:Math.round(b.bottom*10)/10,w:Math.round(b.width*10)/10,h:Math.round(b.height*10)/10}; }
function T(e){ return e?(e.textContent||'').replace(/\s+/g,' ').trim():''; }
function V(e){ if(!e) return false; var s=getComputedStyle(e); if(s.display==='none'||s.visibility==='hidden'||s.opacity==='0') return false; var b=e.getBoundingClientRect(); return b.width>1&&b.height>1; }
function ox(){ var de=document.documentElement; return Math.max(de.scrollWidth, document.body.scrollWidth) - window.innerWidth; }
"""

def evr(pg, js):
    return pg.evaluate('(function(){' + R_JS + ' return (' + js + ')(); })()')

# ══════════════════════════════════════════════════════════════════════════════
# A. 정적 검사
# ══════════════════════════════════════════════════════════════════════════════
def static_checks(out):
    print('\n=== A. 정적 — v816i 파일 · 링크 · 규칙 · 커밋/worker 0건 ===', flush=True)
    th = rd('talk.html'); sw = rd('sw.js'); tm = rd('assets/talk-mode.js'); dp = rd('assets/rk-dispatch-v815t.js')
    dc = rd('assets/rk-docscan-v655.js'); ci = rd('assets/rk-v816i.css'); ji = rd('assets/rk-v816i.js')
    wjs = io.open(WJS, encoding='utf-8').read()
    check('A1 talk.html — rk-v816i.css/js?v=816i 링크 · ?v=816h 잔존 0 · #sfGoptFull 에 sf-gopt-2 클래스',
          'assets/rk-v816i.css?v=816i' in th and 'assets/rk-v816i.js?v=816i' in th and '?v=816h' not in th
          and 'class="sf-gopt sf-gopt-2" id="sfGoptFull"' in th and 'assets/rk-v816h.css?v=816i' in th)
    check('A2 sw.js — CACHE rekka-24h-v816i 단일 · CORE 에 rk-v816i.css/js?v=816i · ?v=816h 0',
          "var CACHE = 'rekka-24h-v816i';" in sw and sw.count('var CACHE') == 1
          and './assets/rk-v816i.css?v=816i' in sw and './assets/rk-v816i.js?v=816i' in sw and '?v=816h' not in sw)
    check('A3 talk-mode.js ③ — PF_HIDDEN_KEYS 에 기존 5 + 이동·멀티·노래방·네이버·생활편의 + 공식채널(youtube) = 11개 숨김 → 10장',
          "var PF_HIDDEN_KEYS = { route: 1, consent: 1, fee: 1, weather: 1, talk: 1, 'set:move': 1, multi: 1, karaoke: 1, naver: 1, life: 1, youtube: 1 };" in tm
          and "PF_VISIBLE_ORDER = PF_DECK_ORDER.filter" in tm and 'v816i ③' in tm)
    check('A3-c talk-mode.js ③ — 카드 제목 변경: 공식채널 · 가입하기 · 고속도로·국도 CCTV · 미니멀 마크업(제목 <b>만)',
          "label:'공식채널'" in tm and "label:'가입하기'" in tm and "label:'고속도로·국도 CCTV'" in tm
          and "'<span class=\"tr-pf-lb\"><b>' + esc(it.label) + '</b></span>'" in tm
          and "it.foot ? ('<span class=\"tr-pf-foot2\">'" not in tm)
    check('A3-d report-v611.js(steering) — 역지오코딩 GPS 한글 주소(숫자 위도·경도 표시 0) · 자동 채움 · 즉시 안내방송 요약(localAnalyze) · 빈 칸 토스트+포커스',
          'function reverseGeo(' in rd('assets/report-v611.js') and "if (hint) hint.textContent = 'GPS 확인 · ' + addr;" in rd('assets/report-v611.js')
          and "위도 ' + S.lat" not in rd('assets/report-v611.js') and 'function localAnalyze(' in rd('assets/report-v611.js')
          and 'function needFocus(' in rd('assets/report-v611.js') and "toast(m)" in rd('assets/report-v611.js')
          and 'if (inp && !String(inp.value || \'\').trim()) { inp.value = addr; filled = true; }' in rd('assets/report-v611.js'))
    check('A3-b talk-mode.js ④ — docscan 지연 로딩 URL ?v=816i (수정한 rk-docscan-v655.js 새로 받게)',
          "'assets/rk-docscan-v655.js?v=816i'" in tm)
    check('A4 rk-dispatch-v815t.js ② — SYMS 9칸 정확히 (견인·사고·구난 / 빵구·방전·정비 / 잠금해제·비상급유·기타)',
          "var SYMS = ['견인', '사고', '구난', '빵구', '방전', '정비', '잠금해제', '비상급유', '기타'];" in dp)
    check('A5 rk-docscan-v655.js ④ — 초기 버튼 «자동 저장 · 복사» · markSaved(false) «자동 저장 · 복사» · 맨 «복사» 잔존 0',
          'id="rkscan-copy">자동 저장 · 복사</button>' in dc and "else b.textContent = '자동 저장 · 복사';" in dc
          and "b.textContent = '복사';" not in dc and '자동 저장됨 · 복사' in dc)
    check('A6 rk-v816i.css ① — 청록 그라데이션(#0f766e→#0c6a63→#115e59) · #sfGoptFull · sf-gopt-2 규칙',
          all(x in ci for x in ['#0f766e', '#0c6a63', '#115e59', '#sfGoptFull', '.sf-gopt-2', 'rgba(255,255,255,.94)']))
    check('A7 rk-v816i.css ②③④ — #dvSymChips 3열 그리드 · .tr-pf-card.is-hidden · #rkscan-copy nowrap',
          ('grid-template-columns:repeat(3,minmax(0,1fr))' in ci) and '.tr-pf-card.is-hidden{ display:none !important; }' in ci and '#rkscan-copy{ white-space:nowrap; }' in ci)
    check('A8 rk-v816i.js — ④ 복사 라벨 상수(SAVE_ON/SAVE_OFF) + MutationObserver 안전망 · ③-b 홈 카드 제목 자동맞춤(fitTitles)',
          all(x in ji for x in ["var SAVE_ON = '자동 저장됨 · 복사', SAVE_OFF = '자동 저장 · 복사';", 'new MutationObserver', 'window.__rk816i', 'function fitTitles()', 'watchDeck']))
    check('A8-b rk-v816i.css — 홈 카드 미니멀 규칙(배지·부제 숨김 · 제목 1줄) · 사고제보 빈 칸 깜빡임(.rkr-need) · AI 버튼 반응',
          all(x in ci for x in ['#pfDeck .tr-pf-card .tr-pf-lb em', '.tr-pf-foot2{ display:none !important; }', 'input.rkr-need', '.rkr-ai-btn:active', '.rkr-ai[data-ai=\"pending\"]']))
    check('A9 worker.js(로컬·읽기만) — symptom 임의 문자열 저장(화이트리스트 없음) · 이번 작업에서 수정 0',
          'symptom: String((lb && (lb.symptom || lb.service)) || \'출동\').slice(0, 20)' in wjs)
    try:
        head = subprocess.check_output(['git', '-C', ROOT, 'rev-parse', '--short', 'HEAD'], text=True).strip()
    except Exception: head = '?'
    out['git_head'] = head
    if LIVE:
        try: headmsg = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%s'], text=True).strip()
        except Exception: headmsg = ''
        check('A10 LIVE 배포 — git HEAD %s 커밋 메시지에 v816i · %s 이후 · 새 파일 rk-v816i.css/js 존재' % (head, HEAD_BEFORE),
              ('v816i' in headmsg) and (not head.startswith(HEAD_BEFORE))
              and os.path.exists(os.path.join(ROOT, 'assets/rk-v816i.css')) and os.path.exists(os.path.join(ROOT, 'assets/rk-v816i.js')), headmsg[:120])
    else:
        check('A10 커밋 0건 — HEAD 가 작업 전 %s 그대로 (%s)' % (HEAD_BEFORE, head), head == HEAD_BEFORE)
    return {'th': True, 'head': head}

# ══════════════════════════════════════════════════════════════════════════════
# B. ① 요금계산기 — ② 전체 표준 요금표 › 청록 강조
# ══════════════════════════════════════════════════════════════════════════════
FEE_JS = r"""
()=>{ var G=function(id){ var e=document.getElementById(id); if(!e) return null; var s=getComputedStyle(e); var r=e.getBoundingClientRect();
  return { id:id, txt:T(e), bg:s.backgroundImage, bgc:s.backgroundColor, col:s.color, colSmall:(function(){var sm=e.querySelector('small'); return sm?getComputedStyle(sm).color:null;})(),
    bd:s.borderColor, sh:s.boxShadow, w:Math.round(r.width), h:Math.round(r.height), t:Math.round(r.top), l:Math.round(r.left), r:Math.round(r.right),
    sw:e.scrollWidth, cw:e.clientWidth, cls:e.className, on:e.classList.contains('on') }; };
  return { view: window.__talk.state.view, hu: (window.__talk.state.human || '') + '', ox: ox(), vw: innerWidth,
    simple: G('sfGoptSimple'), full: G('sfGoptFull'), guide: R(document.getElementById('sfGuide')), title: T(document.getElementById('sfWrap').querySelector('.sf-title')) }; }
"""

def analyze_fee(f):
    full = f.get('full'); simple = f.get('simple')
    stops = parse_rgb(full['bg'])
    col = parse_rgb(full['col'])[0]
    cs = [contrast(col[:3], s[:3]) for s in stops]
    csmall = [contrast(blend(parse_rgb(full['colSmall'])[0], s[:3]), s[:3]) for s in stops] if full.get('colSmall') else []
    return {'stops': stops, 'col': col[:3], 'minC': min(cs) if cs else 0, 'minSmall': min(csmall) if csmall else 0, 'cs': cs, 'csmall': csmall}

def fee_checks(br, out):
    print('\n=== B. ① 요금계산기 — «② 전체 표준 요금표 ›» 청록 구분 색상 ===', flush=True)
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big')
    ev(pg, "()=>{ window.__talk.openSimpleFee(); }"); pg.wait_for_timeout(700)
    f = evr(pg, FEE_JS)
    a = analyze_fee(f)
    out['fee'] = {'light': {'simple': f.get('simple'), 'full': f.get('full'), 'contrast': a}}
    pg.screenshot(path=RAW + '/fee_412_light_big.png')
    check('B1 412×900 큰글씨(라이트) — 요금계산기 열림 · ① 간편 계산기(파랑 .on) · ② 전체 표준 요금표 ›(.sf-gopt-2)',
          f['view'] == 'simpfee' and f['simple'] and f['simple']['on'] and 'rgb(56, 189, 248)' in f['simple']['bg']
          and f['full'] and not f['full']['on'] and 'sf-gopt-2' in f['full']['cls'], f.get('full', {}).get('cls'))
    check('B2 ② 버튼 배경 = 청록 그라데이션(#0f766e→#0c6a63→#115e59) · ①과 배경 색 확실히 구분',
          a['stops'] and len(a['stops']) >= 2 and a['stops'][0][:3] == [15, 118, 110] and a['stops'][-1][:3] == [17, 94, 89]
          and f['full']['bg'] != f['simple']['bg'], a['stops'])
    check('B3 ② 버튼 글씨 흰색 · 그라데이션 모든 정지점 대비 ≥ 4.5:1 (작은 글씨 보조문구 포함)',
          abs(a['col'][0] - 255) < 1 and abs(a['col'][1] - 255) < 1 and abs(a['col'][2] - 255) < 1 and a['minC'] >= 4.5 and a['minSmall'] >= 4.5,
          {'col': a['col'], 'cs': a['cs'], 'csmall': a['csmall']})
    b1 = f['simple']; b2 = f['full']
    check('B4 두 버튼 나란히 같은 높이·같은 크기 · 글자 잘림 0 · 가로 넘침 0 · 화면 안에 온전히',
          abs(b1['t'] - b2['t']) <= 1 and abs(b1['h'] - b2['h']) <= 1 and b1['r'] <= b2['l'] + 1 and b2['r'] <= f['vw']
          and b2['l'] >= 0 and b2['sw'] <= b2['cw'] + 1 and b1['sw'] <= b1['cw'] + 1 and f['ox'] == 0,
          {'b1': (b1['l'], b1['r'], b1['h'], b1['sw'], b1['cw']), 'b2': (b2['l'], b2['r'], b2['h'], b2['sw'], b2['cw'])})
    # ② 탭 → 전체 표준 요금표(3장 서류 세트) 열림
    ev(pg, "()=>{ document.getElementById('sfGoptFull').click(); }"); pg.wait_for_timeout(700)
    v2 = ev(pg, "()=>({view: window.__talk.state.view, doc: !!document.querySelector('.tr-view-docset.is-on, [data-view=\"docset\"].is-on, #dsView')})")
    check('B5 «② 전체 표준 요금표 ›» 톡 → 3장 서류 세트(docset) 열림 (기존 동작 유지)', v2['view'] == 'docset', v2)
    ctx.close()

    # 다크 모드
    ctx, pg, errs, st = open_app(br, 412, 900, 'dark', 'big')
    ev(pg, "()=>{ window.__talk.openSimpleFee(); }"); pg.wait_for_timeout(700)
    f2 = evr(pg, FEE_JS); a2 = analyze_fee(f2)
    out['fee']['dark'] = {'full': f2.get('full'), 'contrast': a2}
    pg.screenshot(path=RAW + '/fee_412_dark_big.png')
    check('B6 다크 모드 — ② 버튼 청록 강조 유지 · 흰 글씨 대비 ≥ 4.5:1 · 넘침 0 · 오류 0',
          a2['stops'] and a2['stops'][0][:3] == [15, 118, 110] and a2['minC'] >= 4.5 and a2['minSmall'] >= 4.5
          and f2['full']['sw'] <= f2['full']['cw'] + 1 and f2['ox'] == 0 and not errs, {'c': a2['cs'], 'cs': a2['csmall'], 'errs': errs[:2]})
    ctx.close()

    # 360×800 큰글씨
    ctx, pg, errs, st = open_app(br, 360, 800, 'light', 'big')
    ev(pg, "()=>{ window.__talk.openSimpleFee(); }"); pg.wait_for_timeout(700)
    f3 = evr(pg, FEE_JS); a3 = analyze_fee(f3)
    pg.screenshot(path=RAW + '/fee_360_light_big.png')
    check('B7 360×800 큰글씨 — ② 버튼 글자 잘림 0 · 두 버튼 한 줄 유지 · 대비 ≥ 4.5:1 · 넘침 0',
          f3['full']['sw'] <= f3['full']['cw'] + 1 and f3['simple']['sw'] <= f3['simple']['cw'] + 1
          and abs(f3['simple']['t'] - f3['full']['t']) <= 1 and a3['minC'] >= 4.5 and f3['ox'] == 0 and not errs,
          {'full': (f3['full']['w'], f3['full']['sw'], f3['full']['cw']), 'simple': (f3['simple']['w'], f3['simple']['sw'], f3['simple']['cw']), 'errs': errs[:2]})
    ctx.close()
    return {'fee': True}

# ══════════════════════════════════════════════════════════════════════════════
# C. ② 바로출동 → ② 렉카연대 접수 — 출동 증상 3×3
# ══════════════════════════════════════════════════════════════════════════════
SYM_JS = r"""
()=>{ var box=document.getElementById('dvSymChips'); if(!box) return null; var cs=[].slice.call(box.querySelectorAll('.dv-chip'));
  var s=getComputedStyle(box); var sheet=document.getElementById('dvSheet'); var sh=sheet?sheet.getBoundingClientRect():null;
  var submit=document.getElementById('dvRekkaSubmit'); var subR=submit?submit.getBoundingClientRect():null;
  return { n:cs.length, txt:cs.map(function(c){return T(c);}), disp:s.display, cols:s.gridTemplateColumns.split(' ').length,
    chips: cs.map(function(c){ var r=c.getBoundingClientRect(); var k=getComputedStyle(c); return { sym:c.getAttribute('data-sym'), on:c.classList.contains('on'),
      l:Math.round(r.left), t:Math.round(r.top), w:Math.round(r.width), h:Math.round(r.height), sw:c.scrollWidth, cw:c.clientWidth,
      bg:k.backgroundImage, col:k.color, fs:k.fontSize }; }),
    sheet: sh?({t:Math.round(sh.top), b:Math.round(sh.bottom), h:Math.round(sh.height), w:Math.round(sh.width), sh:sheet.scrollHeight, ch:sheet.clientHeight, st:sheet.scrollTop}):null,
    submit: subR?({t:Math.round(subR.top), b:Math.round(subR.bottom), w:Math.round(subR.width)}):null, vh:innerHeight, vw:innerWidth, ox:ox() }; }
"""

def _rows_of(chips):
    tops = sorted(set(c['t'] for c in chips))
    return [[c for c in chips if c['t'] == t] for t in tops]

def syms_checks(br, out):
    print('\n=== C. ② 바로출동 → ② 렉카연대 접수 — 출동 증상 3×3 · 접수 연동 ===', flush=True)
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big')
    ev(pg, "()=>{ window.__talk.openGoNow({}); }"); pg.wait_for_timeout(1300)
    ev(pg, "()=>{ try{ window.__rk815t.openSheet('rekka'); }catch(e){} }"); pg.wait_for_timeout(550)
    d = evr(pg, SYM_JS)
    rows = _rows_of(d['chips']) if d else []
    want = ['견인', '사고', '구난', '빵구', '방전', '정비', '잠금해제', '비상급유', '기타']
    check('C1 ② 렉카연대 접수 시트 — 출동 증상 칩 9개 · 순서 = 견인·사고·구난 / 빵구·방전·정비 / 잠금해제·비상급유·기타',
          d and d['n'] == 9 and d['txt'] == want, d['txt'] if d else None)
    check('C2 3×3 그리드 — display:grid · 3열 · 실제 좌표 3행 × 행마다 3칸 (행마다 같은 top)',
          d and d['disp'] == 'grid' and d['cols'] == 3 and len(rows) == 3 and all(len(r) <= 3 for r in rows) and [len(r) for r in rows] == [3, 3, 3],
          [len(r) for r in rows])
    check('C3 9칩 모두 글자 잘림 0 · 같은 높이·너비 · 시트가 화면 안(가로 넘침 0) · [렉카연대 접수하기] 버튼 보임',
          bool(d and all(c['sw'] <= c['cw'] + 1 for c in d['chips']) and all(c['w'] >= 60 and c['h'] >= 36 for c in d['chips'])
               and d['sheet'] and d['sheet']['t'] >= 0 and d['sheet']['b'] <= d['vh'] + 1 and d['ox'] == 0
               and d['submit'] and d['submit']['b'] <= d['vh'] + 1 and d['submit']['w'] > 200),
          {'sheet': d['sheet'] if d else None, 'submit': d['submit'] if d else None, 'chips': [(c['w'], c['h'], c['sw'], c['cw']) for c in d['chips']] if d else None})
    first_on = [c['sym'] for c in d['chips'] if c['on']]
    _b0 = parse_rgb(d['chips'][0]['bg'])
    check('C4 기본 선택 «견인» — 파랑 강조 그라데이션(기존 선택 스타일 유지 · 흰 글씨)',
          first_on == ['견인'] and 'linear-gradient' in d['chips'][0]['bg'] and d['chips'][0]['col'].strip() == 'rgb(255, 255, 255)'
          and bool(_b0) and all(s[2] > s[0] for s in _b0),
          (first_on, d['chips'][0]['bg'], d['chips'][0]['col']))

    # 새 3칩 탭 → 선택 이동 + state().sym 일치
    tap_res = {}
    for sym in ['잠금해제', '비상급유', '기타']:
        ev(pg, "(s)=>{ var b=document.querySelector('#dvSymChips .dv-chip[data-sym=\"'+s+'\"]'); if(b) b.click(); }", sym)
        pg.wait_for_timeout(160)
        tap_res[sym] = ev(pg, "()=>({sym: window.__rk815t.state().sym, on: Array.from(document.querySelectorAll('#dvSymChips .dv-chip.on')).map(function(c){return c.getAttribute('data-sym');}), bg: getComputedStyle(document.querySelector('#dvSymChips .dv-chip.on')).backgroundImage})")
    check('C5 새 칩 잠금해제·비상급유·기타 각각 톡 → 그 칩만 .on(파랑 강조) · state().sym 일치',
          all(tap_res[s]['on'] == [s] and tap_res[s]['sym'] == s and 'linear-gradient' in tap_res[s]['bg'] for s in tap_res), tap_res)
    # 잠금해제 선택 상태로 스크린샷
    ev(pg, "()=>{ document.querySelector('#dvSymChips .dv-chip[data-sym=\"잠금해제\"]').click(); }"); pg.wait_for_timeout(200)
    pg.screenshot(path=RAW + '/syms_3x3_412_light_big.png')

    # 전화 입력 → 접수 → POST /api/dispatch/request
    ev(pg, "()=>{ var p=document.getElementById('dvRekkaPhone'); p.value='010-1234-5678'; p.dispatchEvent(new Event('input',{bubbles:true})); var c=document.getElementById('dvRekkaCar'); if(c) c.value='5톤 82가0291'; }")
    pg.wait_for_timeout(200)
    ev(pg, "()=>{ document.getElementById('dvRekkaSubmit').click(); }")
    wait(pg, "()=>!!(document.getElementById('dvReceipt') && !document.getElementById('dvReceipt').hidden)", 40, 200)
    pg.wait_for_timeout(450)
    reqs = st.get('reqs') or []
    r0 = reqs[-1] if reqs else {}
    check('C6 «잠금해제» 선택해 [렉카연대 접수하기] → POST /api/dispatch/request 전송 값 symptom·service = «잠금해제»',
          len(reqs) == 1 and r0.get('symptom') == '잠금해제' and r0.get('service') == '잠금해제' and r0.get('phone') == '010-1234-5678' and r0.get('src') == 'gonow-v816f', r0)
    rc = ev(pg, r"""()=>{ %s var sms=document.getElementById('dvReceiptSms');
      return { tx:T(document.getElementById('dvReceiptTx')), code:T(document.getElementById('dvReceiptCode')), smsHref:sms?sms.getAttribute('href'):null, smsTxt:T(sms),
        body: window.__rk816fReceiptSms||null, sheet: window.__rk815tSheet, mock: window.__rk815tReceipt&&window.__rk815tReceipt.mock }; }""" % R_JS)
    from urllib.parse import unquote
    href = rc['smsHref'] or ''
    body = unquote(href.split('body=')[-1]) if 'body=' in href else ''
    check('C7 접수 완료 화면 — «잠금해제 접수됐어요» · 접수번호 REQ-1222-007 · 모의 표시 0',
          '잠금해제 접수됐어요' in rc['tx'] and 'REQ-1222-007' in rc['code'] and not rc['mock'] and rc['sheet'] and rc['sheet'].get('sub') == 'receipt', rc['tx'][:80])
    check('C8 [사장님 폰(010-8753-4982) 문자 보내기] 1탭 — sms:01087534982?body= 에 «잠금해제»·접수번호·차종·연락처·위치 자동 채움',
          href.startswith('sms:01087534982?body=') and all(x in body for x in ['잠금해제', 'REQ-1222-007', '82가0291', '010-1234-5678', '37.33450', '126.86360']) and '010-8753-4982' in rc['smsTxt'],
          {'href': href[:100], 'body': body[:180]})
    pg.screenshot(path=RAW + '/receipt_잠금해제_412_light_big.png')

    # 관리자 실시간 접수함 — 서버가 받은 그 증상(잠금해제) 표시
    st['inboxItems'] = [{'code': 'REQ-1222-007', 'at': int(time.time() * 1000), 'phone': r0.get('phone'), 'symptom': r0.get('symptom'), 'car': r0.get('car'),
                         'lat': r0.get('lat'), 'lng': r0.get('lng'), 'addr': '경기 안산시 상록구 부곡동', 'photos': 0, 'status': 'new'}]
    ev(pg, "()=>{ try{ window.__rk815t.closeSheet(); }catch(e){} }"); pg.wait_for_timeout(600)
    ev(pg, "()=>{ try{ window.__rk816fInboxPoll && window.__rk816fInboxPoll(false); }catch(e){} }"); pg.wait_for_timeout(500)
    ev(pg, "()=>{ var b=document.getElementById('rk816fInboxBtn'); if(b) b.click(); }")
    wait(pg, "()=>{ var p=document.getElementById('rk816fInbox'); return p && !p.hidden && document.querySelectorAll('#rk816fInbox .rk-ib-card').length>0; }", 40, 250)
    pg.wait_for_timeout(300)
    ib = ev(pg, r"""()=>{ %s var c=document.querySelector('#rk816fInbox .rk-ib-card'); return { open: !document.getElementById('rk816fInbox').hidden, cards: document.querySelectorAll('#rk816fInbox .rk-ib-card').length,
      txt: c?T(c):'', sym: c&&c.querySelector('.rk-ib-sym')?T(c.querySelector('.rk-ib-sym')):'', code: c&&c.querySelector('.rk-ib-code')?T(c.querySelector('.rk-ib-code')):'' }; }""" % R_JS)
    check('C9 관리자 실시간 접수함 — 서버가 저장한 증상 «잠금해제» 카드 표시 (REQ-1222-007 · 연락처 · 위치)',
          ib['open'] and ib['cards'] >= 1 and ib['sym'] == '잠금해제' and 'REQ-1222-007' in ib['code'] and '010-1234-5678' in ib['txt'] and '잠금해제' in ib['txt'],
          ib)
    pg.screenshot(path=RAW + '/inbox_잠금해제_412_light_big.png')
    check('C10 페이지 오류 0', len(errs) == 0, errs[:2])
    ctx.close()

    # 360×800 큰글씨 — 3×3 배치·잘림 확인
    ctx, pg, errs, st = open_app(br, 360, 800, 'light', 'big')
    ev(pg, "()=>{ window.__talk.openGoNow({}); }"); pg.wait_for_timeout(1300)
    ev(pg, "()=>{ try{ window.__rk815t.openSheet('rekka'); }catch(e){} }"); pg.wait_for_timeout(550)
    d3 = evr(pg, SYM_JS)
    r3 = _rows_of(d3['chips']) if d3 else []
    pg.screenshot(path=RAW + '/syms_3x3_360_light_big.png')
    check('C11 360×800 큰글씨 — 3행 × 3칸 유지 · 9칩 글자 잘림 0 · 시트 가로 넘침 0 · 스크롤로 버튼 닿음',
          d3 and d3['n'] == 9 and d3['disp'] == 'grid' and d3['cols'] == 3 and [len(r) for r in r3] == [3, 3, 3]
          and all(c['sw'] <= c['cw'] + 1 for c in d3['chips']) and d3['ox'] == 0
          and d3['sheet'] and (d3['sheet']['sh'] - d3['sheet']['ch'] <= 140) and not errs,
          {'rows': [len(r) for r in r3], 'sheet': d3['sheet'] if d3 else None, 'clip': [c['sym'] for c in d3['chips'] if c['sw'] > c['cw'] + 1] if d3 else None, 'errs': errs[:2]})
    ctx.close()
    return {'syms': True}

# ══════════════════════════════════════════════════════════════════════════════
# D. ③ 홈 캐러셀 위젯 숨김(5개+공식채널) — 16장 → 10장 · 미니멀 카드(비주얼+제목만)
# ══════════════════════════════════════════════════════════════════════════════
HOME_JS = r"""
()=>{ var t=window.__talk; var q=function(s){return document.querySelector(s)};
  var cards=[].slice.call(document.querySelectorAll('#pfDeck .tr-pf-card'));
  var vis=cards.filter(function(c){return getComputedStyle(c).display!=='none';});
  var hid=cards.filter(function(c){return getComputedStyle(c).display==='none';});
  var center=q('#pfDeck .tr-pf-card.is-c');
  var dps=[].slice.call(document.querySelectorAll('#pfDots i'));
  var mk=q('#marqueeTrack');
  var chips=mk?[].slice.call(mk.querySelectorAll('.tr-mqf')).filter(function(c){return c.offsetParent && c.getBoundingClientRect().width>0;}).map(function(c){return T(c);}):[];
  var titles=cards.map(function(c){ var b=c.querySelector('.tr-pf-lb b'); var lb=c.querySelector('.tr-pf-lb');
    if(!b||!lb) return null; var br=b.getBoundingClientRect(); var visB=!!(b.offsetParent||br.width>0);
    var lh=parseFloat(getComputedStyle(b).lineHeight)||16;
    return { pf:c.getAttribute('data-pf'), cardVis: getComputedStyle(c).display!=='none', txt:T(b), sw:b.scrollWidth, cw:b.clientWidth, fs:getComputedStyle(b).fontSize,
      lines: Math.max(1, Math.round(b.scrollHeight/lh)), visB:visB, sh:b.scrollHeight, em: lb.querySelectorAll('em').length, sub: lb.querySelectorAll(':scope > span').length, foot: lb.querySelectorAll('.tr-pf-foot2').length,
      kids: lb.children.length, lbDisp:getComputedStyle(lb).display, ws:getComputedStyle(b).whiteSpace }; });
  return { view: t.state.view, visOrder: t.PF_VISIBLE_ORDER.slice(), nVisOrder: t.PF_VISIBLE_ORDER.length, hiddenKeys: Object.keys(t.PF_HIDDEN_KEYS),
    nCards: cards.length, nVis: vis.length, visKeys: vis.map(function(c){return c.getAttribute('data-pf');}), hidKeys: hid.map(function(c){return c.getAttribute('data-pf');}),
    count: T(q('#pfCount')), hm: T(q('#hmCount')), mini: window.__talkHomeMini||null, dotsVis: dps.filter(function(d){return !d.classList.contains('is-hidden');}).length, dotsOn: dps.findIndex(function(d){return d.classList.contains('on');}),
    center: center?center.getAttribute('data-pf'):null, chips: chips.slice(0,9), titles: titles.filter(Boolean),
    lbl: { car: t.PF_INDEX.car && t.PF_INDEX.car.label, youtube: t.PF_INDEX.youtube && t.PF_INDEX.youtube.label, cctv: t.PF_INDEX.cctv && t.PF_INDEX.cctv.label, ai: t.PF_INDEX.ai && t.PF_INDEX.ai.label },
    ox: ox(), vw: innerWidth }; }
"""

WANT_VIS = ['car', 'ai', 'set:dispatch', 'cam', 'set:docs', 'set:rest', 'cctv', 'scan', 'guide', 'feedback']
WANT_LABELS = {'car': '가입하기', 'ai': '공지사항 TV', 'set:dispatch': '바로출동요청', 'cam': '만능 카메라', 'set:docs': '견인·구난', 'set:rest': '휴식',
               'cctv': '고속도로·국도 CCTV', 'scan': '자동인식 카메라', 'guide': '사용설명서', 'feedback': '피드백·개선 문의'}
NEW_HIDDEN = ['set:move', 'multi', 'karaoke', 'naver', 'life', 'youtube']

def _arrow(pg):
    ev(pg, "()=>{ var c=document.querySelector('#pfDeck .tr-pf-card.is-c')||document.querySelector('#pfDeck .tr-pf-card'); if(c) c.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true})); }")
    pg.wait_for_timeout(150)
    return evr(pg, "()=>{ var c=document.querySelector('#pfDeck .tr-pf-card.is-c'); return { center: c?c.getAttribute('data-pf'):null, count: T(document.getElementById('pfCount')), hm: T(document.getElementById('hmCount')) }; }")

def _title_ok(t):
    """제목 1줄(또는 cctv 2줄) · 말줄임/잘림 0"""
    if t['lbDisp'] == 'none' or not t['cardVis']:
        return True
    if t['pf'] == 'cctv':
        return t['txt'] == WANT_LABELS['cctv'] and t['lines'] <= 2 and t['sw'] <= t['cw'] + 1
    return t['sw'] <= t['cw'] + 1 and t['lines'] == 1

def home_checks(br, out):
    print('\n=== D. ③ 홈 캐러셀 — 5개+공식채널 숨김(16장→10장) · 미니멀 카드(비주얼+제목만) ===', flush=True)
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big')
    evr(pg, "()=>{ return 0; }"); pg.wait_for_timeout(450)
    h = evr(pg, HOME_JS)
    check('D1 PF_VISIBLE_ORDER 10장 — 카드 10장 노출 · 숨김 6개(이동·멀티 모니터·노래방·네이버·생활편의·공식채널/옛 유튜브·레키 TV) display:none',
          h['nVisOrder'] == 10 and h['visOrder'] == WANT_VIS and h['nVis'] == 10 and h['nCards'] == 21
          and all(k in h['hidKeys'] for k in NEW_HIDDEN) and all(k not in h['visKeys'] for k in NEW_HIDDEN)
          and 'youtube' in h['hidKeys'],
          {'vis': h['visOrder'], 'hid': h['hidKeys']})
    check('D2 기본 중앙 = 공지사항 TV(ai) · 카운터 «2 / 10» (#pfCount · #hmCount · 홈 미니 바) · 점 인디케이터 10개',
          h['center'] == 'ai' and h['count'] == '2 / 10' and h['hm'] == '2 / 10' and h['mini'] and h['mini'].get('count') == '2 / 10'
          and h['dotsVis'] == 10 and h['dotsOn'] == 1 and h['ox'] == 0,
          {'center': h['center'], 'count': h['count'], 'hm': h['hm'], 'dots': h['dotsVis'], 'on': h['dotsOn']})
    check('D3 카드 제목 변경 — 가입하기 · 고속도로·국도 CCTV · 공식채널(PF_INDEX.youtube.label, 숨김 카드 데이터)',
          h['lbl'].get('car') == '가입하기' and h['lbl'].get('youtube') == '공식채널' and h['lbl'].get('cctv') == '고속도로·국도 CCTV' and h['lbl'].get('ai') == '공지사항 TV',
          h['lbl'])
    # 미니멀 카드 — 배지/부제/추가줄 자식 0 · 제목만
    bad_min = [t for t in h['titles'] if t['em'] or t['sub'] or t['foot'] or t['kids'] != 1]
    vis_t = [t for t in h['titles'] if t['pf'] in WANT_VIS]
    check('D4 홈 카드 미니멀 — 모든 카드에 상단 배지(em)·하단 부제(span)·추가줄(foot) 0 · 자식은 제목 <b> 1개뿐',
          not bad_min and all(t['txt'] == WANT_LABELS[t['pf']] for t in vis_t),
          {'bad': [(t['pf'], t['em'], t['sub'], t['foot'], t['kids']) for t in bad_min][:5], 'titles': [(t['pf'], t['txt']) for t in vis_t]})
    bad_fit = [t for t in h['titles'] if t['pf'] in WANT_VIS and not _title_ok(t)]
    check('D5 제목 잘림 0 — 1줄 고정(«고속도로·국도 CCTV»만 최대 2줄) · 말줄임/넘침 없음',
          not bad_fit, [(t['pf'], t['txt'], t['sw'], t['cw'], t['lines'], t['fs'], t['ws']) for t in bad_fit][:4])
    pg.screenshot(path=RAW + '/home_412_light_big.png')

    # 화살표로 10장 한 바퀴 — 3/10 … 10/10 → 1/10 → 2/10 · 숨김 카드 절대 안 나옴
    seq = [_arrow(pg) for _ in range(10)]
    centers = [s['center'] for s in seq]
    counts = [s['count'] for s in seq]
    want_counts = ['%d / 10' % i for i in range(3, 11)] + ['1 / 10', '2 / 10']
    check('D6 ArrowRight 10번 — 10장을 빠짐없이 순서대로(숨김 카드 건너뜀) · 번호 3/10…10/10 → 1/10 → 2/10',
          centers == WANT_VIS[2:] + WANT_VIS[:2] and counts == want_counts
          and all(c not in ['set:move', 'multi', 'karaoke', 'naver', 'life', 'youtube', 'route', 'consent', 'fee', 'weather', 'talk'] for c in centers),
          {'centers': centers, 'counts': counts})
    # 10/10 (feedback) 상태로 스크린샷: 2/10 → left → 1/10(car) → left → 10/10(feedback)
    ev(pg, "()=>{ var c=document.querySelector('#pfDeck .tr-pf-card.is-c'); if(c) c.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true})); }")
    pg.wait_for_timeout(200)
    ev(pg, "()=>{ var c=document.querySelector('#pfDeck .tr-pf-card.is-c'); if(c) c.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true})); }")
    pg.wait_for_timeout(350)
    last = evr(pg, "()=>({center: (document.querySelector('#pfDeck .tr-pf-card.is-c')||{getAttribute:function(){return null}}).getAttribute('data-pf'), count: T(document.getElementById('pfCount'))})")
    pg.screenshot(path=RAW + '/home_swipe_last_412_light_big.png')
    check('D7 화살표 끝 — 10/10 «피드백·개선 문의» 카드 정상 중앙 배치 · 미니멀(제목만)',
          last['center'] == 'feedback' and last['count'] == '10 / 10', last)

    # 상단 가로 메뉴 칩 — 노래방 · 네이버 · 생활편의 · 방송·정보 그대로 보임
    chip_ok = any('노래방' in c for c in h['chips']) and any('네이버' in c for c in h['chips']) and any('생활편의' in c for c in h['chips']) and any('내 모음' in c for c in h['chips']) and any('방송·정보' in c for c in h['chips'])
    check('D8 상단 가로 메뉴 줄에 «내 모음»·«노래방»·«네이버»·«생활편의»·«방송·정보» 그대로 노출', chip_ok, h['chips'])
    qres = {}
    for sel, key, fn in [('.tr-mqf-quick.quick-naver', 'naver', 'view'), ('.tr-mqf-quick.quick-kara', 'karaoke', 'bundle'), ('.tr-mqf-quick.quick-life', 'life', 'bundle')]:
        go_home(pg)
        ev(pg, "()=>{ window.__talkBundleOpened=null; }")
        ev(pg, "(s)=>{ var c=document.querySelector(s); if(c) c.click(); }", sel)
        pg.wait_for_timeout(1700)
        r = ev(pg, "()=>({view: window.__talk.state.view, opened: window.__talkBundleOpened||null, fnK: typeof window.rkKaraokeOpen, fnL: typeof window.rkLifeOpen})")
        qres[key] = r
    check('D9 상단 칩 톡 — 네이버(view:naver) · 노래방(karaoke 모듈) · 생활편의(life 모듈) 모두 정상 열림',
          qres['naver']['view'] == 'naver' and qres['karaoke']['opened'] and qres['karaoke']['opened'].get('key') == 'karaoke' and qres['karaoke']['fnK'] == 'function'
          and qres['life']['opened'] and qres['life']['opened'].get('key') == 'life' and qres['life']['fnL'] == 'function', qres)

    # 상단 «방송·정보» 유리 폴더(반원 아크) → 유튜브 진입 유지
    go_home(pg)
    ev(pg, "()=>{ try{ document.querySelector('.tr-mqf[data-folder=\"2\"]').click(); }catch(e){} }")
    pg.wait_for_timeout(650)
    gl = ev(pg, "()=>{ var arc=document.getElementById('folderArc'); var its=arc?Array.from(arc.querySelectorAll('.tr-arc-item')):[]; return { open: !!(arc && !arc.hidden), labels: its.map(function(x){return x.getAttribute('aria-label');}), idx: its.findIndex(function(x){return x.getAttribute('aria-label')==='유튜브';}) }; }")
    if gl.get('idx', -1) >= 0:
        ev(pg, "(i)=>{ var arc=document.getElementById('folderArc'); var its=arc?arc.querySelectorAll('.tr-arc-item'):[]; if(its[i]) its[i].click(); }", gl['idx'])
        pg.wait_for_timeout(700)
    glv = ev(pg, "()=>({view: window.__talk.state.view, arcRun: window.__talkArcRun||null})")
    check('D10 상단 «방송·정보» 폴더(반원 아크)에 «유튜브» 그대로 있고 톡 → 유튜브(공식채널) 열림 (카드 숨김과 무관)',
          gl['open'] and gl.get('idx', -1) >= 0 and glv['view'] == 'youtube', {'gl': gl, 'v': glv})
    ev(pg, "()=>{ try{ var x=document.getElementById('folderArcX'); if(x) x.click(); }catch(e){} }")

    # 음성 명령 — 네이버 · 멀티 모니터 · CCTV
    vres = {}
    for txt in ['네이버 열어줘', '멀티 모니터 보여줘', 'CCTV 보여줘']:
        go_home(pg)
        ev(pg, "()=>{ try{ window.__talk.closeMulti && window.__talk.closeMulti(); }catch(e){} }")
        ev(pg, "(t)=>{ try{ window.__talk.handleUserText(t, {via:'text'}); }catch(e){} }", txt)
        pg.wait_for_timeout(1700)
        vres[txt] = ev(pg, "()=>({view: window.__talk.state.view, mmN: window.__talk.mm?window.__talk.mm.n:null})")
    check('D11 음성/글 명령 — «네이버 열어줘» → naver · «멀티 모니터 보여줘» → multi · «CCTV 보여줘» → cctv (숨김과 무관하게 정상)',
          vres['네이버 열어줘']['view'] == 'naver' and vres['멀티 모니터 보여줘']['view'] == 'multi' and vres['CCTV 보여줘']['view'] == 'cctv', vres)
    go_home(pg)
    pg.wait_for_timeout(400)
    h2 = evr(pg, HOME_JS)
    check('D12 메뉴 열고 홈 복귀 후에도 10장 유지 · 카운터 N / 10 정확(마지막에 보던 카드 유지) · 페이지 오류 0',
          h2['nVis'] == 10 and bool(re.match(r'^\d+ / 10$', h2['count'])) and h2['dotsVis'] == 10 and not errs,
          {'count': h2['count'], 'errs': errs[:2]})
    ctx.close()

    # 360×800 큰글씨 + 다크
    ctx, pg, errs, st = open_app(br, 360, 800, 'light', 'big')
    pg.wait_for_timeout(450)
    h3 = evr(pg, HOME_JS)
    pg.screenshot(path=RAW + '/home_360_light_big.png')
    bad3 = [t for t in h3['titles'] if t['pf'] in WANT_VIS and not _title_ok(t)]
    check('D13 360×800 큰글씨 — 10장·«2 / 10» · 점 10개 · 제목 잘림 0 · 가로 넘침 0',
          h3['nVis'] == 10 and h3['count'] == '2 / 10' and h3['dotsVis'] == 10 and not bad3 and h3['ox'] == 0 and not errs,
          {'count': h3['count'], 'ox': h3['ox'], 'bad': [(t['pf'], t['sw'], t['cw'], t['lines']) for t in bad3][:4]})
    ctx.close()
    ctx, pg, errs, st = open_app(br, 412, 900, 'dark', 'big')
    pg.wait_for_timeout(450)
    h4 = evr(pg, HOME_JS)
    bad4 = [t for t in h4['titles'] if t['pf'] in WANT_VIS and not _title_ok(t)]
    pg.screenshot(path=RAW + '/home_412_dark_big.png')
    check('D14 412×900 다크 — 10장·«2 / 10» · 제목 잘림 0 · 배지/부제 0 · 오류 0',
          h4['nVis'] == 10 and h4['count'] == '2 / 10' and not bad4 and not errs, {'bad': [(t['pf'], t['sw'], t['cw']) for t in bad4][:4], 'errs': errs[:2]})
    ctx.close()
    return {'home': True}

# ══════════════════════════════════════════════════════════════════════════════
# E. ④ 자동인식 카메라 — [자동 저장 · 복사] / [자동 저장됨 · 복사] 고정
# ══════════════════════════════════════════════════════════════════════════════
DS_JS = r"""
()=>{ var b=document.getElementById('rkscan-copy'); if(!b) return null; var r=b.getBoundingClientRect(); var s=getComputedStyle(b);
  return { view: window.__talk.state.view, txt:T(b), html:b.innerHTML, saved:b.getAttribute('data-saved'), cls:b.className, dot: !!b.querySelector('.rkscan-savedot'),
    w:Math.round(r.width), h:Math.round(r.height), sw:b.scrollWidth, cw:b.clientWidth, l:Math.round(r.left), r:Math.round(r.right),
    bg:s.backgroundImage, col:s.color, row: R(b.parentNode), ox: ox(), vw: innerWidth, v816: !!window.__rk816i, scan: window.__talkDocScanOpen }; }
"""

def open_docscan(pg):
    ev(pg, "()=>{ try{ window.__talk.openTalkBundle('docscan'); }catch(e){} }")
    return wait(pg, "()=>!!(document.getElementById('rkscan-copy') && window.__talk.state.view==='docscan')", 80, 250)

def docscan_checks(br, out):
    print('\n=== E. ④ 자동인식 카메라 — [자동 저장 · 복사] 고정 ===', flush=True)
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big')
    ok = open_docscan(pg); pg.wait_for_timeout(500)
    d0 = evr(pg, DS_JS)
    pg.screenshot(path=RAW + '/docscan_empty_412_light_big.png')
    check('E1 빈 화면 — 복사 버튼 «자동 저장 · 복사» (data-saved=0 · 저장 점 없음 · «복사»만 표시 0)',
          ok and d0 and d0['txt'] == '자동 저장 · 복사' and d0['saved'] == '0' and not d0['dot'] and 'is-saved' not in d0['cls']
          and d0['sw'] <= d0['cw'] + 1 and d0['r'] <= d0['vw'] and d0['ox'] == 0, d0)
    # 글자 입력 → 복사 버튼 톡 → 저장 완료
    ev(pg, "()=>{ var t=document.getElementById('rkscan-tx'); t.value='사업자등록번호 348-12-03479'; t.dispatchEvent(new Event('input',{bubbles:true})); document.getElementById('rkscan-copy').click(); }")
    pg.wait_for_timeout(450)
    d1 = evr(pg, DS_JS)
    pg.screenshot(path=RAW + '/docscan_saved_412_light_big.png')
    check('E2 글자 저장 완료 — «자동 저장됨 · 복사» + 빨간 저장 점(.rkscan-savedot) · is-saved · 글자 잘림 0',
          d1 and d1['txt'] == '자동 저장됨 · 복사' and d1['saved'] == '1' and d1['dot'] and 'is-saved' in d1['cls'] and d1['sw'] <= d1['cw'] + 1, d1)
    # 안전망(rk-v816i.js) — 버튼 글자를 일부러 «복사» 로 되돌려도 다시 고정되는지
    ev(pg, "()=>{ var b=document.getElementById('rkscan-copy'); b.textContent='복사'; }")
    pg.wait_for_timeout(250)
    d2 = evr(pg, DS_JS)
    check('E3 rk-v816i.js 안전망 — 저장된 상태에서 글자가 «복사»로 돌아가도 «자동 저장됨 · 복사»로 즉시 복원',
          d2 and d2['txt'] == '자동 저장됨 · 복사' and d2['dot'] and d2['v816'], d2)
    # 닫고 초안 지운 뒤 다시 열기 → 빈 화면 «자동 저장 · 복사»
    ev(pg, "()=>{ try{ window.__talk.closeDocScan(true); }catch(e){} try{ localStorage.removeItem('rk_docscan_last_v1'); localStorage.removeItem('rk_docscan_memo_v1'); }catch(e){} window.__talk.openView('home',{raw:''}); }")
    pg.wait_for_timeout(500)
    ok2 = open_docscan(pg); pg.wait_for_timeout(500)
    d3 = evr(pg, DS_JS)
    check('E4 초안 지우고 다시 열기 — 빈 화면 «자동 저장 · 복사» 로 복귀',
          ok2 and d3 and d3['txt'] == '자동 저장 · 복사' and d3['saved'] == '0' and not d3['dot'], d3)
    ev(pg, "()=>{ var b=document.getElementById('rkscan-copy'); b.textContent='복사'; }")
    pg.wait_for_timeout(250)
    d4 = evr(pg, DS_JS)
    check('E5 rk-v816i.js 안전망 — 빈 화면에서 «복사»로 돌아가도 «자동 저장 · 복사»로 즉시 복원 · 오류 0',
          d4 and d4['txt'] == '자동 저장 · 복사' and not errs, {'d4': d4['txt'] if d4 else None, 'errs': errs[:2]})
    ctx.close()

    # 360×800 큰글씨
    ctx, pg, errs, st = open_app(br, 360, 800, 'light', 'big')
    ok3 = open_docscan(pg); pg.wait_for_timeout(500)
    d5 = evr(pg, DS_JS)
    pg.screenshot(path=RAW + '/docscan_empty_360_light_big.png')
    check('E6 360×800 큰글씨 — 빈 화면 «자동 저장 · 복사» · 버튼 한 줄 · 글자 잘림 0 · 넘침 0',
          ok3 and d5 and d5['txt'] == '자동 저장 · 복사' and d5['sw'] <= d5['cw'] + 1 and d5['r'] <= d5['vw'] and d5['ox'] == 0 and not errs,
          {'txt': d5['txt'] if d5 else None, 'sw': d5['sw'] if d5 else None, 'cw': d5['cw'] if d5 else None, 'errs': errs[:2]})
    ctx.close()
    return {'docscan': True}

# ══════════════════════════════════════════════════════════════════════════════
# E2. ⑤ 사고제보(steering #152507 · #152517) — GPS 한글 주소 · AI 분석 버튼 즉시 반응
# ══════════════════════════════════════════════════════════════════════════════
REPORT_AI_JS = r"""
()=>{ var box=document.getElementById('rkr-ai'); var b=document.getElementById('rkr-aibt'); var br=b?b.getBoundingClientRect():null;
  var topEl=br?document.elementFromPoint(br.left+br.width/2, br.top+br.height/2):null;
  return { open: !!(document.getElementById('rkr-sheet') && !document.getElementById('rkr-sheet').hidden),
    hidden: box?box.hidden:null, data: box?box.getAttribute('data-ai'):null, txt: box?T(box):'', html: box?box.innerHTML.slice(0,400):'',
    msg: T(document.getElementById('rkr-msg')), toast: window.__talkToastLast||'',
    active: document.activeElement?document.activeElement.id:null,
    needCls: (document.getElementById('rkr-place')||{}).className||'', memoCls: (document.getElementById('rkr-memo')||{}).className||'',
    placeVal: (document.getElementById('rkr-place')||{}).value||'', hint: T(document.getElementById('rkr-lochint')),
    btnHit: !!(topEl && (topEl===b || b.contains(topEl))), btnR: br?{l:Math.round(br.left),t:Math.round(br.top),w:Math.round(br.width),h:Math.round(br.height)}:null,
    state: window.__rkrAi||null, geo: window.__rkrGeo||null, ox: ox(), vw: innerWidth, vh: innerHeight }; }
"""

def report_checks(br, out):
    print('\n=== E2. ⑤ 사고제보 — GPS 한글 주소 표시·자동 채움 · AI 분석 버튼 즉시 반응 ===', flush=True)
    # ── 412×900 큰글씨 라이트 ──
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big')
    ev(pg, "()=>{ try{ window.rkReportOpen('video'); }catch(e){} }"); pg.wait_for_timeout(600)
    r0 = evr(pg, REPORT_AI_JS)
    check('R1 사고제보 열림 — «AI 분석 · 안내방송 요약» 버튼이 화면 안에 있고 그 자리 맨 위(가림 요소 0 · disabled 0)',
          r0['open'] and r0['btnHit'] and r0['btnR'] and r0['btnR']['h'] >= 32 and r0['ox'] == 0, {'r': r0['btnR'], 'hit': r0['btnHit'], 'ox': r0['ox']})

    # ① 빈 칸에서 AI 버튼 실제 클릭 → 안내 토스트 + 빈 칸 포커스 + 빨간 테두리 깜빡임
    try: pg.click('#rkr-aibt', timeout=3000)
    except Exception as e: print('  click err', str(e)[:160])
    pg.wait_for_timeout(350)
    r1 = evr(pg, REPORT_AI_JS)
    pg.screenshot(path=RAW + '/report_empty_ai_412_light_big.png')
    check('R2 빈 위치·빈 내용에서 버튼 톡 — 안내 토스트 + «사고 위치» 칸으로 포커스·스크롤 · 빨간 테두리 깜빡(rkr-need) · 안내문',
          ('사고 위치나 사고 내용을 먼저 적어 주세요' in (r1['toast'] or '')) and ('사고 위치나 사고 내용을 먼저 적어 주세요' in (r1['msg'] or ''))
          and r1['active'] == 'rkr-place' and 'rkr-need' in (r1['needCls'] or '') and r1['hidden'] is True,
          {'toast': r1['toast'], 'active': r1['active'], 'need': r1['needCls'], 'msg': r1['msg']})

    # ② 현재 위치 → 역지오코딩 한글 주소 표시 + 사고 위치 자동 채움 (숫자 좌표 미노출)
    wait(pg, "()=>!document.getElementById('rkr-place').classList.contains('rkr-need')", 20, 150)
    pg.click('#rkr-loc')
    ok_geo = wait(pg, "()=>!!(window.__rkrGeo && window.__rkrGeo.area)", 40, 200)
    pg.wait_for_timeout(350)
    r2 = evr(pg, REPORT_AI_JS)
    sheet_txt = ev(pg, "()=>String(document.getElementById('rkr-sheet').textContent||'')")
    pg.screenshot(path=RAW + '/report_gps_412_light_big.png')
    check('R3 «현재 위치» → «GPS 확인 · 경기 안산시 상록구 부곡동» 한글 주소만 표시 (위도·경도 숫자 0)',
          ok_geo and r2['hint'] == 'GPS 확인 · 경기 안산시 상록구 부곡동' and not re.search(r'\d', r2['hint'])
          and ('37.334' not in sheet_txt) and ('126.863' not in sheet_txt) and ('위도 ' not in sheet_txt) and ('경도' not in sheet_txt),
          {'hint': r2['hint'], 'geo': r2['geo'], 'digits': bool(re.search(r'\d', r2['hint']))})
    check('R4 «사고 위치» 입력칸이 비어 있어 → 역지오코딩 주소 «경기 안산시 상록구 부곡동» 자동 채움 (좌표는 내부 저장만)',
          r2['placeVal'] == '경기 안산시 상록구 부곡동' and r2['geo'] and r2['geo'].get('filled') is True
          and abs((r2['geo'].get('lat') or 0) - 37.3345) < 0.001 and abs((r2['geo'].get('lng') or 0) - 126.8636) < 0.001,
          {'place': r2['placeVal'], 'geo': r2['geo']})

    # ③ 내용·유형 입력 후 AI 버튼 → 탭 즉시 즉시요약 표시 → 서버 AI 응답으로 교체
    st['anaHold'] = True
    ev(pg, "()=>{ var m=document.getElementById('rkr-memo'); m.value='1톤 탑차가 갓길에 비상등 켜고 넘어져 있어요.'; m.dispatchEvent(new Event('input',{bubbles:true})); var c=document.querySelector('.rkr-chip[data-tag=\"전복\"]'); if(c) c.click(); }")
    try: pg.click('#rkr-aibt', timeout=3000)
    except Exception as e: print('  click err', str(e)[:160])
    pg.wait_for_timeout(220)
    r3 = evr(pg, REPORT_AI_JS)
    pg.screenshot(path=RAW + '/report_ai_pending_412_light_big.png')
    check('R5 내용(전복) 입력 후 버튼 톡 → 즉시 반응: 안내방송 요약(위치·내용·유형) 바로 표시 · «즉시 자동 요약 · AI 분석 중…»',
          r3['hidden'] is False and r3['data'] == 'pending' and '교통정보 안내 말씀드립니다' in r3['txt']
          and '경기 안산시 상록구 부곡동' in r3['txt'] and '전복' in r3['txt'] and '1톤 탑차가 갓길에 비상등' in r3['txt']
          and '즉시 자동 요약' in r3['txt'] and 'AI 분석 중' in r3['txt'],
          {'data': r3['data'], 'txt': r3['txt'][:180]})
    held = st.get('heldAna') or []
    bodies = st.get('anaBodies') or []
    b0 = bodies[-1] if bodies else {}
    check('R6 AI 서버 요청 본문 — 사고 위치·내용·유형(태그)·좌표(내부)·탭 종류',
          len(held) >= 1 and b0.get('place') == '경기 안산시 상록구 부곡동' and '1톤 탑차' in (b0.get('text') or '')
          and b0.get('tags') == ['전복'] and abs((b0.get('lat') or 0) - 37.3345) < 0.001 and b0.get('kind') == 'video', b0)
    st['anaHold'] = False
    for rt in held:
        try: rt.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps(st.get('anaResp') or ANA_OK, ensure_ascii=False))
        except Exception: pass
    st['heldAna'] = []
    wait(pg, "()=>document.getElementById('rkr-ai').getAttribute('data-ai')==='ai'", 30, 200)
    pg.wait_for_timeout(200)
    r4 = evr(pg, REPORT_AI_JS)
    pg.screenshot(path=RAW + '/report_ai_done_412_light_big.png')
    check('R7 AI 응답 도착 → 대문 TV 속보 문장(AI 요약)으로 교체 표시 · «AI 요약» 배지',
          r4['data'] == 'ai' and ANA_OK['headline'] in r4['txt'] and ANA_OK['summary'] in r4['txt'] and 'AI 요약' in r4['txt'],
          {'data': r4['data'], 'txt': r4['txt'][:200]})
    check('R8 리포트 화면 가로 넘침 0 · 페이지 오류 0', r4['ox'] == 0 and not errs, errs[:2])
    ctx.close()

    # ④ 이미 위치를 적어 둔 경우 GPS 가 덮어쓰지 않음 + 위치만 있고 내용 있어도 AI 동작(태그 없이)
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big')
    ev(pg, "()=>{ window.rkReportOpen('video'); }"); pg.wait_for_timeout(500)
    ev(pg, "()=>{ var p=document.getElementById('rkr-place'); p.value='경부고속도로 서울방향 17km'; p.dispatchEvent(new Event('input',{bubbles:true})); }")
    pg.click('#rkr-loc')
    wait(pg, "()=>!!(window.__rkrGeo && window.__rkrGeo.area)", 40, 200)
    pg.wait_for_timeout(250)
    r5 = evr(pg, REPORT_AI_JS)
    check('R9 이미 적은 «사고 위치»(경부고속도로 서울방향 17km)는 GPS 가 덮어쓰지 않음 · GPS 줄은 한글 주소로 갱신',
          r5['placeVal'] == '경부고속도로 서울방향 17km' and r5['hint'] == 'GPS 확인 · 경기 안산시 상록구 부곡동' and r5['geo'] and r5['geo'].get('filled') is False,
          {'place': r5['placeVal'], 'hint': r5['hint'], 'filled': r5['geo'] and r5['geo'].get('filled')})

    # ⑤ 서버 실패 시 즉시 자동 요약 유지 (내용·유형 기반 문구 실제 생성)
    st['anaFail'] = True
    ev(pg, "()=>{ var m=document.getElementById('rkr-memo'); m.value='화물차가 2차로에 멈춰 서서 뒤차들이 급히 피하고 있습니다.'; var c=document.querySelector('.rkr-chip[data-tag=\"정차\"]'); if(c) c.click(); }")
    try: pg.click('#rkr-aibt', timeout=3000)
    except Exception as e: print('  click err', str(e)[:160])
    pg.wait_for_timeout(900)
    r6 = evr(pg, REPORT_AI_JS)
    pg.screenshot(path=RAW + '/report_ai_fallback_412_light_big.png')
    check('R10 AI 서버 실패해도 «즉시 자동 요약» 그대로 표시 — 위치(경부고속도로)·내용·유형(정차) 기반 안내방송 문구 · 위험도 표시',
          r6['data'] == 'local' and '교통정보 안내 말씀드립니다' in r6['txt'] and '경부고속도로 서울방향 17km' in r6['txt']
          and '정차' in r6['txt'] and '화물차가 2차로에 멈춰' in r6['txt'] and '위험도 2단계' in r6['txt'] and '즉시 자동 요약' in r6['txt'],
          {'data': r6['data'], 'txt': r6['txt'][:220]})
    check('R11 서버 실패 경로에서도 오류 0', not errs, errs[:2])
    ctx.close()

    # ⑥ 360×800 큰글씨 — 한글 주소 줄·자동 채움·AI 요약 레이아웃
    ctx, pg, errs, st = open_app(br, 360, 800, 'light', 'big')
    ev(pg, "()=>{ window.rkReportOpen('video'); }"); pg.wait_for_timeout(500)
    pg.click('#rkr-loc')
    wait(pg, "()=>!!(window.__rkrGeo && window.__rkrGeo.area)", 40, 200)
    pg.wait_for_timeout(300)
    ev(pg, "()=>{ var m=document.getElementById('rkr-memo'); m.value='1톤 탑차가 갓길에 멈춰 있어요.'; document.querySelector('.rkr-chip[data-tag=\"정차\"]').click(); }")
    try: pg.click('#rkr-aibt', timeout=3000)
    except Exception as e: print('  click err', str(e)[:160])
    pg.wait_for_timeout(500)
    r7 = evr(pg, REPORT_AI_JS)
    pg.screenshot(path=RAW + '/report_gps_ai_360_light_big.png')
    check('R12 360×800 큰글씨 — 한글 주소 표시·자동 채움·AI 요약 표시 · 가로 넘침 0 · 오류 0',
          r7['hint'] == 'GPS 확인 · 경기 안산시 상록구 부곡동' and r7['placeVal'] == '경기 안산시 상록구 부곡동'
          and r7['hidden'] is False and '교통정보 안내 말씀드립니다' in r7['txt'] and r7['ox'] == 0 and not errs,
          {'hint': r7['hint'], 'data': r7['data'], 'ox': r7['ox'], 'errs': errs[:2]})
    ctx.close()
    return {'report': True}

# ══════════════════════════════════════════════════════════════════════════════
# F. 6규격 × 큰글씨/스마트 × 라이트/다크 매트릭스
# ══════════════════════════════════════════════════════════════════════════════
def matrix_checks(br, out, which='all'):
    print('\n=== F. 6규격 × 큰글씨/스마트 × 라이트/다크 레이아웃 매트릭스(%s) ===' % which, flush=True)
    schemes = ('light', 'dark') if which == 'all' else (which,)
    res = []; bad = []
    for (w, h) in VPS:
        for mode in ('big', 'smart'):
            for scheme in schemes:
                ctx, pg, errs, st = open_app(br, w, h, scheme, mode)
                probs = []
                # (1) 홈 10장 + 미니멀 카드
                pg.wait_for_timeout(380)
                hh = evr(pg, HOME_JS)
                badt = [t for t in hh['titles'] if t['pf'] in WANT_VIS and not _title_ok(t)]
                badm = [t for t in hh['titles'] if t['em'] or t['sub'] or t['foot'] or t['kids'] != 1]
                if not (hh['nVis'] == 10 and hh['count'] == '2 / 10' and hh['dotsVis'] == 10 and hh['ox'] == 0 and not badt and not badm
                        and all(k in hh['hidKeys'] for k in ['set:move', 'multi', 'karaoke', 'naver', 'life', 'youtube'])):
                    probs.append('home:' + json.dumps({'vis': hh['nVis'], 'count': hh['count'], 'dots': hh['dotsVis'], 'ox': hh['ox'], 'badt': [(t['pf'], t['sw'], t['cw'], t['lines']) for t in badt][:3], 'badm': len(badm)}, ensure_ascii=False)[:260])
                # (2) 요금계산기 ② 강조
                ev(pg, "()=>{ window.__talk.openSimpleFee(); }"); pg.wait_for_timeout(520)
                ff = evr(pg, FEE_JS); aa = analyze_fee(ff) if ff and ff.get('full') else {'minC': 0, 'minSmall': 0, 'stops': []}
                okf = (ff and ff['view'] == 'simpfee' and aa['minC'] >= 4.5 and aa['minSmall'] >= 4.5
                       and ff['full']['sw'] <= ff['full']['cw'] + 1 and ff['simple']['sw'] <= ff['simple']['cw'] + 1
                       and ff['full']['r'] <= ff['vw'] + 0.5 and ff['full']['l'] >= 0 and ff['ox'] == 0)
                if not okf:
                    probs.append('fee:' + json.dumps({'c': aa.get('cs'), 'cs': aa.get('csmall'), 'full': ff.get('full') if ff else None, 'ox': ff['ox'] if ff else None}, ensure_ascii=False)[:260])
                # (3) 바로출동 3×3
                ev(pg, "()=>{ window.__talk.openGoNow({}); }"); pg.wait_for_timeout(1000)
                ev(pg, "()=>{ try{ window.__rk815t.openSheet('rekka'); }catch(e){} }"); pg.wait_for_timeout(420)
                dd = evr(pg, SYM_JS)
                rr = _rows_of(dd['chips']) if dd else []
                okd = (dd and dd['n'] == 9 and dd['disp'] == 'grid' and dd['cols'] == 3 and [len(r) for r in rr] == [3, 3, 3]
                       and all(c['sw'] <= c['cw'] + 1 for c in dd['chips']) and dd['ox'] == 0
                       and dd['sheet'] and dd['sheet']['t'] >= -1 and dd['sheet']['b'] <= dd['vh'] + 1)
                if not okd:
                    probs.append('syms:' + json.dumps({'n': dd['n'] if dd else None, 'disp': dd['disp'] if dd else None, 'cols': dd['cols'] if dd else None, 'rows': [len(r) for r in rr], 'clip': [c['sym'] for c in dd['chips'] if c['sw'] > c['cw'] + 1] if dd else None, 'sheet': dd['sheet'] if dd else None, 'ox': dd['ox'] if dd else None}, ensure_ascii=False)[:260])
                # (4) 자동인식 카메라 라벨
                ev(pg, "()=>{ try{ window.__talk.closeGoNow && window.__talk.closeGoNow(); }catch(e){} window.__talk.openView('home',{raw:''}); }")
                pg.wait_for_timeout(250)
                ev(pg, "()=>{ try{ window.__talk.closeDocScan && window.__talk.closeDocScan(true); }catch(e){} try{ window.__talkBundleOpened=null; }catch(e){} window.__talk.openTalkBundle('docscan'); }")
                okds = wait(pg, "()=>!!(document.getElementById('rkscan-copy') && window.__talk.state.view==='docscan')", 50, 200)
                pg.wait_for_timeout(320)
                dsd = evr(pg, DS_JS)
                if not (okds and dsd and dsd['txt'] == '자동 저장 · 복사' and dsd['sw'] <= dsd['cw'] + 1 and dsd['r'] <= dsd['vw'] + 0.5 and dsd['ox'] == 0):
                    probs.append('docscan:' + json.dumps({'ok': okds, 'txt': dsd['txt'] if dsd else None, 'sw': dsd['sw'] if dsd else None, 'cw': dsd['cw'] if dsd else None, 'ox': dsd['ox'] if dsd else None}, ensure_ascii=False)[:200])
                if w == 412 and scheme == 'light' and mode == 'big':
                    pg.screenshot(path=RAW + '/matrix_docscan_412x900.png')
                # (5) 사고제보 — AI 버튼 가림 0 · GPS 한글 주소 + 자동 채움
                ev(pg, "()=>{ try{ window.__talk.closeDocScan && window.__talk.closeDocScan(true); }catch(e){} try{ window.__talk.openView('home',{raw:''}); }catch(e){} try{ window.rkReportOpen('video'); }catch(e){} }")
                pg.wait_for_timeout(380)
                rr0 = evr(pg, REPORT_AI_JS)
                if rr0['open']:
                    try: pg.click('#rkr-loc', timeout=2500)
                    except Exception: pass
                    wait(pg, "()=>!!(window.__rkrGeo && window.__rkrGeo.area)", 25, 160)
                    pg.wait_for_timeout(180)
                    rr1 = evr(pg, REPORT_AI_JS)
                    okr = (rr0['btnHit'] and rr0['btnR'] and rr0['btnR']['w'] >= 120 and rr0['btnR']['h'] >= 32
                           and rr1['hint'] == 'GPS 확인 · 경기 안산시 상록구 부곡동' and rr1['placeVal'] == '경기 안산시 상록구 부곡동'
                           and not re.search(r'\d', rr1['hint']) and rr1['ox'] == 0)
                    if not okr:
                        probs.append('report:' + json.dumps({'hit': rr0['btnHit'], 'btnR': rr0['btnR'], 'hint': rr1['hint'], 'place': rr1['placeVal'], 'ox': rr1['ox']}, ensure_ascii=False)[:240])
                else:
                    probs.append('report:not-open')
                ev(pg, "()=>{ try{ window.rkReportClose && window.rkReportClose(); }catch(e){} }")
                if errs: probs.append('errs:' + str(errs[:2]))
                res.append({'vp': '%dx%d' % (w, h), 'mode': mode, 'scheme': scheme, 'ok': len(probs) == 0, 'probs': probs})
                if probs: bad.append(res[-1])
                ctx.close()
    check('F1 %d조합 전원 PASS — 홈 10장/2·10 미니멀 · 요금표 ② 청록 대비≥4.5 · 증상 3×3 · 자동인식 «자동 저장 · 복사» · 사고제보 AI 버튼/GPS 한글주소 · 가로 넘침 0 · 오류 0' % len(res),
          len(bad) == 0, bad[:3] if bad else '%d/%d PASS' % (sum(1 for r in res if r['ok']), len(res)))
    prev = out.get('matrix') or []
    key = lambda r: (r['vp'], r['mode'], r['scheme'])
    merged = {key(r): r for r in prev}
    for r in res: merged[key(r)] = r
    out['matrix'] = sorted(merged.values(), key=lambda r: (r['vp'], r['mode'], r['scheme']))
    return out['matrix']

# ══════════════════════════════════════════════════════════════════════════════
# G. 대표 캡처 합성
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
    ts = 17
    while ts > 10 and d.textlength(tt, font=_font(ts)) > im.width - 20: ts -= 1
    d.text((12, 7), tt, font=_font(ts), fill=(255, 255, 255))
    if sub:
        ss = 12
        while ss > 8 and d.textlength(sub, font=_font(ss, False)) > im.width - 20: ss -= 1
        d.text((12, 32), sub, font=_font(ss, False), fill=(186, 230, 253))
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
    print('\n=== G. 대표 캡처 합성 — %s/ ===' % PREV, flush=True)
    if LIVE:
        try: _h = subprocess.check_output(['git', '-C', ROOT, 'rev-parse', '--short', 'HEAD'], text=True).strip()
        except Exception: _h = '?'
        footer = 'v816i 실서버 배포 LIVE 검증 · 커밋 %s · 412×900 큰글씨 · 실서버 자산 로드 (API 응답은 모의 치환)' % _h
    else:
        footer = 'v816i 29차 로컬 미리보기 (커밋·푸시·실서버/worker.js 배포 0건 · HEAD %s) · 412×900 큰글씨 · 헤드리스 모의 검증(실서버 API·실폰 미검증)' % HEAD_BEFORE
    made = []
    def P(n): return RAW + '/' + n
    def build(name, items, cols):
        okitems = [cap_img(p, t, s) for (p, t, s) in items if os.path.exists(p)]
        if not okitems: check('G 캡처 ' + name, False, 'missing raw'); return
        g = grid(okitems, cols)
        foot = Image.new('RGB', (g.width, 30), (11, 45, 77)); ImageDraw.Draw(foot).text((12, 8), footer, font=_font(12, False), fill=(186, 230, 253))
        allimg = Image.new('RGB', (g.width, g.height + 30), (11, 45, 77)); allimg.paste(g, (0, 0)); allimg.paste(foot, (0, g.height))
        p = PREV + '/' + name; allimg.save(p); made.append(p)
        check('G 캡처 저장 ' + name, os.path.exists(p) and os.path.getsize(p) > 5000, '%s (%dB)' % (p, os.path.getsize(p)))
    build('01_요금계산기_전체표준요금표_구분색상.png', [
        (P('fee_412_light_big.png'), '① 요금계산기(라이트) — «② 전체 표준 요금표 ›» 청록 강조', '① 간편 계산기(파랑)와 나란히 확 띄게 · #0f766e→#0c6a63→#115e59 · 흰 글씨 대비 5.5:1 이상'),
        (P('fee_412_dark_big.png'), '① 요금계산기(다크) — 같은 청록 강조 · 흰 글씨 대비 유지', '② 버튼 톡 → 3장 서류 세트(docset) 정상 열림'),
    ], 2)
    build('02_렉카연대접수_출동증상_3x3.png', [
        (P('syms_3x3_412_light_big.png'), '② 바로출동 → ② 렉카연대 접수 — 출동 증상 3×3 그리드', '견인·사고·구난 / 빵구·방전·정비 / 잠금해제·비상급유·기타 · 선택 파랑 강조'),
        (P('syms_3x3_360_light_big.png'), '② 360×800 큰글씨 — 3행 × 3칸 유지 · 글자 잘림 0', '칩 9개 · 시트 가로 넘침 0'),
        (P('receipt_잠금해제_412_light_big.png'), '② «잠금해제» 선택 → 접수 완료 (POST /api/dispatch/request)', '증상 «잠금해제» 전송 · 접수번호 발급 · 010-8753-4982 문자 링크 자동 채움'),
        (P('inbox_잠금해제_412_light_big.png'), '② 관리자 실시간 접수함 — «잠금해제» 카드 표시', '서버 저장 증상 그대로 표시 · 지도·전화·문자 1탭'),
    ], 4)
    build('03_홈위젯_5개숨김_11장정리.png', [
        (P('home_412_light_big.png'), '③ 홈 캐러셀 — 숨김 5개 + 공식채널(옛 유튜브·레키 TV) → 10장 · «2 / 10»', '미니멀 카드: 배지·부제 제거 → 큼직한 비주얼 + 굵은 제목만 (공지사항 TV · 가입하기 · 바로출동요청)'),
        (P('home_swipe_last_412_light_big.png'), '③ 화살표/스와이프 끝 — «10 / 10» 피드백·개선 문의 (제목만)', '카운터·점 10개 · 숨김 카드 건너뜀'),
        (P('home_360_light_big.png'), '③ 360×800 큰글씨 — «2 / 10» · 제목 잘림 0', '상단 메뉴(내 모음·노래방·네이버·방송·정보) 그대로'),
        (P('home_412_dark_big.png'), '③ 412×900 다크 — 같은 미니멀 카드 · «2 / 10»', '고속도로·국도 CCTV 카드 제목 변경 · 전국 제거'),
    ], 4)
    build('04_자동인식카메라_자동저장복사_고정.png', [
        (P('docscan_empty_412_light_big.png'), '④ 자동인식 카메라 — 빈 화면 «자동 저장 · 복사»', '처음 열어도 «복사»만 표시되지 않고 «자동 저장 · 복사»'),
        (P('docscan_saved_412_light_big.png'), '④ 글자 저장 완료 — «자동 저장됨 · 복사» + 빨간 점', '복사 버튼 톡 → 자동 저장·복사 완료'),
    ], 2)
    build('05_사고제보_한글주소표시.png', [
        (P('report_gps_412_light_big.png'), '⑤ 사고제보 — «GPS 확인 · 경기 안산시 상록구 부곡동» 한글 주소만 표시(숫자 좌표 0) · «사고 위치» 자동 채움', '역지오코딩(Nominatim) · 위도·경도는 내부 저장만'),
        (P('report_ai_pending_412_light_big.png'), '⑤ «AI 분석 · 안내방송 요약» 버튼 톡 → 탭 즉시 반응: 안내방송 요약 바로 표시', '위치·내용·유형(전복) 기반 · «즉시 자동 요약 · AI 분석 중…»'),
        (P('report_ai_done_412_light_big.png'), '⑤ 서버 AI 응답 도착 → 대문 TV 속보 문장(AI 요약)으로 교체', '«AI 요약» 배지 · 위험도 3단계 · 전복 · 화물차'),
        (P('report_empty_ai_412_light_big.png'), '⑤ 빈 칸에서 버튼 톡 → 안내 토스트 + «사고 위치» 칸으로 포커스(빨간 테두리)', '무반응 0 · «사고 위치나 사고 내용을 먼저 적어 주세요»'),
    ], 4)
    if LIVE:
        # 계획서 대표 라이브 캡처 2장 — ① 홈 2/10 공지사항 TV 미니멀 카드(좌 가입하기 · 우 바로출동요청) ② 사고제보 한글 주소 + AI 분석 · 요금계산기 청록 강조
        build('01_홈_2-10_공지사항TV_미니멀카드.png', [
            (P('home_412_light_big.png'), '홈 «2 / 10» 공지사항 TV 미니멀 카드 — 좌 «가입하기» · 우 «바로출동요청»', '실서버 자산 로드 · 배지·부제 0 · 비주얼 + 굵은 제목만 · 412×900 큰글씨'),
        ], 1)
        build('02_사고제보_한글주소_AI분석_요금계산기청록.png', [
            (P('report_gps_412_light_big.png'), '사고제보 — «GPS 확인 · 경기 안산시 상록구 부곡동» 한글 주소 · «사고 위치» 자동 채움', '숫자 위도·경도 표시 0'),
            (P('report_ai_done_412_light_big.png'), '«AI 분석 · 안내방송 요약» → 서버 AI 요약 표시 (모의 응답 치환)', '«AI 요약» 배지 · 위험도 3단계 · 전복 · 화물차'),
            (P('fee_412_light_big.png'), '요금계산기 — «② 전체 표준 요금표 ›» 청록 강조', '#0f766e→#0c6a63→#115e59 · 흰 글씨 대비 ≥ 4.5:1 · ① 간편 계산기(파랑)와 구분'),
        ], 3)
    out['shots'] = made
    return made

# ══════════════════════════════════════════════════════════════════════════════
# LIVE 확인 — 커밋 파일 · sw.js CACHE 폴링 · CDN sha256 일치
# ══════════════════════════════════════════════════════════════════════════════
LIVE_FILES = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-dispatch-v815t.js', 'assets/rk-docscan-v655.js',
              'assets/report-v611.js', 'assets/rk-v816b.css', 'assets/rk-v816i.css', 'assets/rk-v816i.js']
NEED_FILES = LIVE_FILES + ['verify_v816i.py']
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
    check('LIVE 커밋 반영 — HEAD %s' % head[:120], 'v816i' in head, head[:140])
    try:
        depc = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h', '--', 'talk.html'], text=True).strip()
        out['deploy_commit'] = depc
        cfiles = [f.strip() for f in subprocess.check_output(['git', '-C', ROOT, 'show', '--name-only', '--format=', depc], text=True).splitlines() if f.strip()]
    except Exception: cfiles = []
    out['commit_files'] = cfiles
    check('LIVE 배포 커밋 %s 파일 정확히 10종 (talk.html·sw.js·talk-mode.js·rk-dispatch-v815t.js·rk-docscan-v655.js·report-v611.js·rk-v816b.css·rk-v816i.css/js·verify_v816i.py)' % out.get('deploy_commit', '?'),
          sorted(cfiles) == sorted(NEED_FILES), cfiles)
    check('LIVE worker.js·fleet_worker.js 변경 0 (커밋 파일에 없음)',
          not any('worker' in f for f in cfiles), [f for f in cfiles if 'worker' in f])
    try:
        stt = subprocess.check_output(['git', '-C', ROOT, 'status', '--porcelain'], text=True)
        mods = [l[3:].strip() for l in stt.splitlines() if not l.startswith('??')]
    except Exception: mods = []
    out['worktree_modified'] = mods
    check('LIVE 작업트리 추적 파일 수정 0 (커밋 후 clean)', len(mods) == 0, mods[:8])
    sw_ok = False; sw_head = ''; t0 = time.time()
    while time.time() - t0 < 360:
        try:
            swlive = urllib.request.urlopen(urllib.request.Request(LIVE_BASE + 'sw.js?cb=%d' % int(time.time() * 1000), headers=HDR), timeout=30).read().decode('utf-8', 'replace')
            sw_head = swlive[:120]
            if ("var CACHE = 'rekka-24h-v816i';" in swlive and swlive.count('var CACHE') == 1
                    and './assets/rk-v816i.css?v=816i' in swlive and './assets/rk-v816i.js?v=816i' in swlive and '?v=816h' not in swlive):
                sw_ok = True; break
        except Exception as ex: sw_head = 'err:' + str(ex)[:80]
        time.sleep(5)
    out['sw_cache_live'] = 'rekka-24h-v816i' if sw_ok else sw_head
    out['sw_poll_s'] = round(time.time() - t0, 1)
    check("LIVE 실서버 sw.js — CACHE 'rekka-24h-v816i' 단일 · CORE 에 rk-v816i.css/js?v=816i · ?v=816h 잔존 0 (반영 대기 %.0fs)" % (time.time() - t0), sw_ok, sw_head[:120])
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
    check('LIVE CDN sha256 100%% 일치(로컬 = 실서버): 변경·신규 정적 자산 %d/%d (%s)' % (ch_ok, len(LIVE_FILES), ', '.join(LIVE_FILES)),
          ch_ok == len(LIVE_FILES), {k: hres[k] for k in LIVE_FILES})
    print('  CDN_SHA256 ' + json.dumps(hsha, ensure_ascii=False), flush=True)
    try:
        thlive = urllib.request.urlopen(urllib.request.Request(LIVE_BASE + 'talk.html?cb=%d' % int(time.time() * 1000), headers=HDR), timeout=30).read().decode('utf-8', 'replace')
        check('LIVE 실서버 talk.html — rk-v816i.css/js?v=816i · sf-gopt-2 포함 · ?v=816h 0건',
              'assets/rk-v816i.css?v=816i' in thlive and 'assets/rk-v816i.js?v=816i' in thlive and 'sf-gopt-2' in thlive and '?v=816h' not in thlive, '')
    except Exception as ex:
        check('LIVE 실서버 talk.html 확인', False, str(ex)[:80])
    try:
        vh = _sha_live('verify_v816i.py'); vloc = _sha_local('verify_v816i.py')
        out['verify_py_live_sha'] = (vh == vloc)
        check('LIVE verify_v816i.py 도 실서버 sha256 일치 (10/10)', vh == vloc, {'live': vh[:16], 'local': vloc[:16]})
    except Exception as ex:
        out['verify_py_live_sha'] = 'n/a:' + str(ex)[:40]
        print('  (verify_v816i.py 실서버 확인 불가 — 정적 자산 9/9 일치로 판정) ' + str(ex)[:80], flush=True)
    return {'sw_cache_live': out.get('sw_cache_live'), 'cdn_changed_match': out.get('cdn_changed_match'), 'commit_files': cfiles, 'git_head': head}

# ══════════════════════════════════════════════════════════════════════════════
def main():
    only = sys.argv[1] if len(sys.argv) > 1 else 'all'
    onlys = set(only.split(','))
    sub = sys.argv[2] if len(sys.argv) > 2 else 'all'
    def want(k): return ('all' in onlys) or (k in onlys)
    httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    print('URL', BASE_URL, ('| LIVE(실서버 rekka24h.kr 배포 검증)' if LIVE else '| LOCAL (로컬 미리보기 · 커밋/푸시/worker.js 배포 0건)'), flush=True)
    rpath = (SHOTS + '/result_v816i_live.json') if LIVE else (SHOTS + '/result_v816i.json')
    try: out = json.load(io.open(rpath, encoding='utf-8'))
    except Exception: out = {}
    out.update({'version': 'v816i', 'at': time.strftime('%Y-%m-%d %H:%M KST'),
                'mode': ('LIVE(실서버 rekka24h.kr 배포 검증)' if LIVE else 'LOCAL(로컬 미리보기 · 커밋·푸시·실서버/worker.js 배포 0건)')})
    if 'all' in onlys or 'fails_by_part' not in out: out['fails_by_part'] = {}
    t0 = time.time()
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required',
                                 '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        try:
            for key, fn in [('static', lambda: static_checks(out)), ('fee', lambda: fee_checks(br, out)), ('syms', lambda: syms_checks(br, out)),
                            ('home', lambda: home_checks(br, out)), ('docscan', lambda: docscan_checks(br, out)), ('report', lambda: report_checks(br, out)),
                            ('matrix', lambda: matrix_checks(br, out, sub))]:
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
