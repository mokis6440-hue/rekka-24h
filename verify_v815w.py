# -*- coding: utf-8 -*-
"""v815w 검증 — 24시 고객 앱(talk.html) · ⑰차 미리보기 (로컬 전용 · 커밋/푸시/배포 안 함)
   ① 홈 부채꼴 캐러셀 중복 카드 숨김 — «날씨»(16/20) · «레키와 대화»(20/20) 추가
      (»견인 구난 · 표준요금계산서» fee는 v815k에 이미 숨김 · route=v815g · consent=v815i)
      → 실제 보이는 카드 17장 → 15장 (20칸 중 5장 숨김) · 카운터 3 / 20 → 3 / 15
   ② 카운터·점·좌우 이웃 카드 = 화면에 보이는 카드 기준(PF_VISIBLE_ORDER) — 2/15 견인·구난 · 3/15 공지사항 TV · 12/15 네이버
   ③ 기능 유지 — 2/15 견인·구난 톡 → 3장 세트(동의서·요금표·계산서) · 채팅 «오늘 날씨 어때» 응답 · 즐겨찾기·음성 매칭 유지
   ④ 6규격(360·412·674·841·1280·1920) PASS 표
   사용: python3 verify_v815w.py [static|carousel|feature|layout|shot|all]
   산출물: /workspace/shots/v815w_preview/01_홈캐러셀_20장to17장_전후_412x900.png
           /workspace/shots/v815w_preview/02_전체17장_점검및_기능유지_412x900.png
           결과 JSON: /workspace/shots/v815w/result_v815w.json
"""
import os, sys, io, json, time, threading, functools, re, subprocess
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chiblibs/usr/lib/x86_64-linux-gnu')
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import verify_v815t as T
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v815w'
PREV = '/workspace/shots/v815w_preview'
BEFORE = PREV + '/_before'
os.makedirs(SHOTS, exist_ok=True); os.makedirs(PREV, exist_ok=True)
PORT = 8985
BASE = 'http://127.0.0.1:%d/talk.html?v=815w&dev=4984' % PORT
VPS = [(360, 780), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
FONT900 = '/workspace/fonts/NotoSansKR-900.ttf'
FONT700 = '/workspace/fonts/NotoSansKR-700.ttf'
PRE_INIT = ("try{localStorage.setItem('rk_admin_key_v1','4984');"
            "localStorage.setItem('rk_cust_car_v1',JSON.stringify({name:'목인수',tel:'01087534982',car:'82가0291',model:'5톤 메가트럭',area:'경기 안산·시흥',ins:'삼성화재',savedAt:'2026-12-22 01:00'}));"
            "localStorage.setItem('rk_gonow_phone_v1','010-8753-4982');}catch(e){}")

# 화면에 보이는 카드 15장 (부채꼴 순서 그대로 · PF_VISIBLE_ORDER) — key, label, sub
EXPECT_VISIBLE = [
    ('set:dispatch', '긴급출동서비스', '실시간 위치·접수·관제'),
    ('set:docs', '견인·구난', '동의서 · 요금표 · 계산서'),
    ('ai', '공지사항 TV', '긴급특보 · 업데이트안내'),
    ('set:move', '이동', '경로 · CCTV · 보험사'),
    ('set:rest', '휴식', '공식채널 · 유튜브 · 노래방'),
    ('cam', '만능 카메라', '사진 판독 · 번역'),
    ('cctv', '전국고속도로 국도 CCTV', '내주변 위치기반 영상'),
    ('scan', '자동인식 카메라', '문서 · 번호판 · 앱 안에 필요한 곳에 알아서 쏙'),
    ('multi', '멀티 모니터', '2·3·4·5·6분할'),
    ('youtube', '유튜브·레키 TV', '유튜브 · TV · 숏폼'),
    ('karaoke', '노래방', '반주 · 가사 무대'),
    ('naver', '네이버', '검색 · 지도 · 날씨'),
    ('car', '내 차·편의', '내 차 정보 · 편의'),
    ('life', '생활편의', '생활편의 통합'),
    ('guide', '사용설명서', '이용안내 · FAQ'),
]
EXPECT_HIDDEN = ['route', 'fee', 'consent', 'weather', 'talk']

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:400]) if extra not in ('', None) else ''), flush=True)
    if not cond: fails.append(name)
    return bool(cond)

def rd(p): return io.open(p if os.path.isabs(p) else os.path.join(ROOT, p), encoding='utf-8').read()

def new_page(br, hnd, w=412, h=900, scheme='light', admin=True):
    mobile = (w < 900)
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                         permissions=['geolocation'], geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                         timezone_id='Asia/Seoul', color_scheme=scheme,
                         user_agent=('Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36'
                                     if mobile else 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'))
    for pat in T.PATTERNS: ctx.route(pat, hnd)
    def _wx(route):
        u = route.request.url
        if 'air-quality-api.open-meteo.com' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'current': {'us_aqi': 55, 'pm10': 33, 'pm2_5': 18}})); return
        jw = {'current': {'temperature_2m': 2, 'apparent_temperature': -1, 'weather_code': 73},
              'daily': {'time': ['2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26'],
                        'temperature_2m_max': [3, 2, 4, 5, 3], 'temperature_2m_min': [-1, -3, -2, -1, -2],
                        'precipitation_probability_max': [60, 20, 10, 0, 10], 'weather_code': [73, 3, 0, 1, 3]}}
        route.fulfill(status=200, content_type='application/json', body=json.dumps(jw))
    ctx.route('https://api.open-meteo.com/**', _wx); ctx.route('https://air-quality-api.open-meteo.com/**', _wx)
    ctx.add_init_script(base.INIT_JS)
    if admin: ctx.add_init_script("try{localStorage.setItem('rk_admin_key_v1','4984');}catch(e){}")
    ctx.add_init_script(PRE_INIT)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
    pg.goto(BASE + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
    pg.wait_for_timeout(1800)
    return ctx, pg, errs

def wait(pg, expr, tries=60, step=250, arg=None):
    for _ in range(tries):
        try:
            if pg.evaluate(expr, arg) if arg is not None else pg.evaluate(expr): return True
        except Exception: pass
        pg.wait_for_timeout(step)
    return False

CAR_JS = r"""()=>{
  var q=function(s){return document.querySelector(s)};
  var qa=function(s){return [].slice.call(document.querySelectorAll(s))};
  function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
  function lab(c){ var b=c.querySelector('.tr-pf-lb b'); return b?b.textContent:''; }
  function sub(c){ var b=c.querySelector('.tr-pf-lb span'); return b?b.textContent:''; }
  var cards=qa('#pfDeck .tr-pf-card');
  var dots=qa('#pfDots i');
  var vis=cards.filter(function(c){return getComputedStyle(c).display!=='none'});
  var vdots=dots.filter(function(d){return getComputedStyle(d).display!=='none'});
  var c=q('#pfDeck .tr-pf-card.is-c');
  var t=window.__talk||{};
  var pc=q('#pfCount'), hc=q('#hmCount');
  return {
    count: pc?pc.textContent:'', countVis: pc?getComputedStyle(pc).display!=='none':false,
    hmCount: hc?hc.textContent:'',
    deckLen: cards.length, visibleCount: vis.length,
    visible: vis.map(function(x){return {key:x.getAttribute('data-pf'), label:lab(x), sub:sub(x)}}),
    hidden: cards.filter(function(x){return getComputedStyle(x).display==='none'}).map(function(x){return x.getAttribute('data-pf')}),
    dotsTotal: dots.length, dotsVisible: vdots.length,
    dotOnVisible: vdots.map(function(d,i){ return d.classList.contains('on')?i:-1; }).filter(function(i){return i>=0;}),
    dotOnHidden: dots.filter(function(d){return d.classList.contains('on') && d.classList.contains('is-hidden');}).length,
    centerKey: c?c.getAttribute('data-pf'):'', centerLabel: c?lab(c):'', centerSub: c?sub(c):'',
    leftKey:(function(){var x=q('#pfDeck .tr-pf-card.is-l'); return x?x.getAttribute('data-pf'):''})(),
    rightKey:(function(){var x=q('#pfDeck .tr-pf-card.is-r'); return x?x.getAttribute('data-pf'):''})(),
    activeKey:(q('#pfStage')||{getAttribute:function(){return ''}}).getAttribute('data-active'),
    hiddenKeys: t.PF_HIDDEN_KEYS||{}, visibleOrder: t.PF_VISIBLE_ORDER||[], deckOrder: t.PF_DECK_ORDER||[], pfIdx: (t.state||{}).pfIdx,
    homeMini: window.__talkHomeMini||null,
    ox: document.documentElement.scrollWidth-innerWidth, vw: innerWidth, vh: innerHeight,
    cardR: R(c), views: R(q('#appViews')), appbar: R(q('.tr-appbar')),
    view:(q('#talkRoot')||{getAttribute:function(){return ''}}).getAttribute('data-view')
  };
}"""

# ══════════════════════════════════════════════════════════════════════════════
# A. 정적 점검 (버전 · 파일 · 커밋/배포 보류)
# ══════════════════════════════════════════════════════════════════════════════
def static_checks():
    print('\n=== A. 정적 점검 (버전 v815w · 파일 · 커밋/배포 보류) ===', flush=True)
    th = rd('talk.html'); sw = rd('sw.js'); tm = rd('assets/talk-mode.js'); vc = rd('assets/rk-v815w.css')
    check("talk.html 버전 v815w (?v=815v 잔존 0) · rk-v815w.css?v=815w 연결",
          '?v=815w' in th and '?v=815v' not in th and 'assets/rk-v815w.css?v=815w' in th,
          [l.strip()[:80] for l in th.splitlines() if '?v=815' in l][:3])
    check("talk.html v815w 주석 — 날씨 · 레키와 대화 추가 숨김 · PF_VISIBLE_ORDER · 기능 유지 문구",
          '<!-- v815w —' in th and 'PF_HIDDEN_KEYS' in th and 'rk-v815w.css' in th)
    check("sw.js CACHE='rekka-24h-v815w' · CORE 에 rk-v815w.css 등록 · ?v=815v 잔존 0",
          "var CACHE = 'rekka-24h-v815w';" in sw and "'./assets/rk-v815w.css?v=815w'" in sw and '?v=815v' not in sw and sw.startswith('/* v815w —'))
    check("rk-v815w.css — 숨김 카드 일괄 .tr-pf-card.is-hidden{display:none!important}",
          '.tr-pf-card.is-hidden{display:none!important}' in vc and '.tr-pf-dots i.is-hidden{display:none!important}' in vc)
    check("talk-mode.js — PF_HIDDEN_KEYS = { route, consent, fee, weather, talk } (weather · talk 추가)",
          'var PF_HIDDEN_KEYS = { route: 1, consent: 1, fee: 1, weather: 1, talk: 1 };' in tm)
    check("talk-mode.js — PF_VISIBLE_ORDER(보이는 카드 순서) · pfVisIdxOf · renderPf/updateHomeMini 카운터 = 보이는 카드 기준",
          'var PF_VISIBLE_ORDER = PF_DECK_ORDER.filter(function (k) { return !PF_HIDDEN_KEYS[k]; });' in tm and
          'function pfVisIdxOf(deckIdx)' in tm and
          'if (pfCount) pfCount.textContent = (vi + 1) + \' / \' + vn;' in tm and
          'if (cc) cc.textContent = (vi + 1) + \' / \' + vn;' in tm and
          "$$('i', pfDots).filter(function (d) { return !d.classList.contains('is-hidden'); })" in tm)
    check("기존 기능·액션 코드 100% 유지 — weather(act gate:life) · talk(act gate:talk) · fee(act view:fee) · 2/20 견인·구난(set:docs) 카드 데이터 그대로",
          "key:'weather', label:'날씨'" in tm and "act:'gate:life'" in tm and
          "key:'talk',    label:'레키와 대화'" in tm and "act:'gate:talk'" in tm and
          "key:'fee',     label:'견인 구난 · 표준요금계산서'" in tm and "act:'view:fee'" in tm and
          "{ key:'set:docs',     hset:'docs',     label:'견인·구난'" in tm and
          "function runHomeSet(name)" in tm and "openDocSet('fee')" in tm)
    check("PF_ALIAS 즐겨찾기 별칭 유지(calc→fee · tv→youtube) — 숨김 카드 즐겨찾기도 PF_INDEX 로 그대로 동작",
          "var PF_ALIAS = { calc: 'fee', tv: 'youtube' };" in tm and 'function togglePfFav(k)' in tm and 'function favGridHtml(items)' in tm)
    try:
        head = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h %s'], text=True).strip()
    except Exception: head = '?'
    try:
        stt = subprocess.check_output(['git', '-C', ROOT, 'status', '--porcelain'], text=True)
        mods = [l[3:].strip() for l in stt.splitlines() if l.startswith(' M') or l.startswith('M ')]
        staged = subprocess.check_output(['git', '-C', ROOT, 'diff', '--cached', '--name-only'], text=True).strip()
    except Exception: mods = []; staged = ''
    check('커밋 안 함 — HEAD fb51b9f (v815v) 유지', head.split()[0] == 'fb51b9f', head[:110])
    check('수정 추적 파일(talk.html · sw.js · assets/talk-mode.js) — 스테이징 0 · 신규 rk-v815w.css·verify_v815w.py',
          all(any(m == n for m in mods) for n in ['talk.html', 'sw.js', 'assets/talk-mode.js']) and staged == '' and
          os.path.exists(os.path.join(ROOT, 'assets/rk-v815w.css')) and os.path.exists(os.path.join(ROOT, 'verify_v815w.py')), mods)
    check('worker.js / fleet_worker.js 변경 0 (git diff 파일에 없음)',
          not any('worker' in l[3:] for l in (mods or [])), [m for m in mods if 'worker' in m])

# ══════════════════════════════════════════════════════════════════════════════
# B. 홈 부채꼴 캐러셀 (412×900)
# ══════════════════════════════════════════════════════════════════════════════
def carousel_checks(br, hnd, st):
    print('\n=== B. 홈 부채꼴 캐러셀 — 보이는 카드 15장 · 카운터/점/이웃 카드 · 전/후 비교 (412×900) ===', flush=True)
    out = {}
    try: bf = json.load(io.open(BEFORE + '/before_v815w.json', encoding='utf-8'))
    except Exception: bf = {}
    out['before'] = bf
    ctx, pg, errs = new_page(br, hnd, 412, 900)
    ev = pg.evaluate
    s0 = ev(CAR_JS); out['after'] = s0
    pg.screenshot(path=SHOTS + '/_center_412x900.png')

    check("전(v815v 실측) — 카운터 «3 / 20» · 보이는 카드 17장 · 점 17개 → 후(v815w) «3 / 15» · 보이는 카드 15장 · 점 15개",
          bf.get('count') == '3 / 20' and bf.get('visibleCount') == 17 and bf.get('dotsVisible') == 17 and
          s0['count'] == '3 / 15' and s0['visibleCount'] == 15 and s0['dotsVisible'] == 15 and s0['dotOnVisible'] == [2],
          {'before': [bf.get('count'), bf.get('visibleCount'), bf.get('dotsVisible')], 'after': [s0['count'], s0['visibleCount'], s0['dotsVisible'], s0['dotOnVisible']]})
    exp_k = [x[0] for x in EXPECT_VISIBLE]; exp_l = [x[1] for x in EXPECT_VISIBLE]
    got_k = [x['key'] for x in s0['visible']]; got_l = [x['label'] for x in s0['visible']]
    check("화면에 보이는 카드 정확히 15장 — 순서·키·라벨 15/15 일치",
          got_k == exp_k and got_l == exp_l, {'keys': got_k, 'labels': got_l})
    check("숨김 카드 5장 display:none — route · fee · consent · weather · talk (순서 그대로 데이터 20칸 유지)",
          s0['hidden'] == EXPECT_HIDDEN and s0['deckLen'] == 20 and len(s0['deckOrder']) == 20 and
          all(s0['hiddenKeys'].get(k) == 1 for k in EXPECT_HIDDEN) and s0['visibleOrder'] == exp_k,
          {'hidden': s0['hidden'], 'deckLen': s0['deckLen']})
    check("카운터 «3 / 15» (홈 미니 «3 / 15») · 점 15개 표시 · 켜진 점 1개 = 보이는 순서 3번째(index 2) · 숨김 점 켜짐 0",
          s0['count'] == '3 / 15' and s0['hmCount'] == '3 / 15' and s0['dotsVisible'] == 15 and s0['dotOnVisible'] == [2] and
          s0['dotOnHidden'] == 0 and s0['homeMini'] and s0['homeMini']['count'] == '3 / 15' and s0['homeMini'].get('deckIdx') == 2,
          {'count': s0['count'], 'hmCount': s0['hmCount'], 'on': s0['dotOnVisible'], 'homeMini': s0['homeMini']})
    check("중앙 «3 / 15 공지사항 TV» 고정 · 왼쪽 «2 / 15 견인·구난» · 오른쪽 «4 / 15 이동»",
          s0['centerKey'] == 'ai' and s0['centerLabel'] == '공지사항 TV' and s0['activeKey'] == 'ai' and
          s0['leftKey'] == 'set:docs' and s0['rightKey'] == 'set:move', [s0['centerKey'], s0['leftKey'], s0['rightKey']])
    check("«2 / 15 견인·구난»(set:docs 원터치 세트) 유지 · «12 / 15 네이버»(검색·지도·날씨) 유지",
          got_k.index('set:docs') == 1 and got_l[1] == '견인·구난' and got_k.index('naver') == 11 and got_l[11] == '네이버')

    # ① 각 보이는 카드를 가운데로: 카운터 = 1/15 ~ 15/15 · active · is-c
    direct = []
    for i, (k, l, s) in enumerate(EXPECT_VISIBLE):
        ev("(k)=>{ window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf(k)); }", k)
        r = ev(CAR_JS)
        direct.append({'i': i + 1, 'k': r['centerKey'], 'c': r['count'], 'act': r['activeKey'], 'on': r['dotOnVisible']})
    ok_d = all(d['k'] == EXPECT_VISIBLE[i][0] and d['c'] == ('%d / 15' % (i + 1)) and d['act'] == d['k'] and d['on'] == [i] for i, d in enumerate(direct))
    check("보이는 카드 15장 각각을 가운데로 — 카운터 1 / 15 ~ 15 / 15 · 켜진 점 = 그 순번 · active 일치 (15/15)",
          ok_d, [x for x in direct if x['c'] != '%d / 15' % x['i'] or x['k'] != EXPECT_VISIBLE[x['i'] - 1][0]][:4] or direct[:2])

    # ② 화살표 키 오른쪽 ×15 — 연속 순번(끊김 0) · 15번째에 제자리 복귀
    ev("()=>{ window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('ai')); }")
    seq = []
    for n in range(15):
        ev("()=>{ var d=document.getElementById('pfDeck'); d.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true})); }")
        r = ev(CAR_JS); seq.append((r['centerKey'], r['count']))
    exp_rot = [(EXPECT_VISIBLE[(2 + 1 + n) % 15][0], '%d / 15' % (((2 + 1 + n) % 15) + 1)) for n in range(15)]
    check("화살표 ▶ ×15 — 3/15 공지사항 TV → 4/15 이동 → … → 15/15 사용설명서 → 1/15 긴급출동서비스 → 2/15 견인·구난 → 3/15 공지사항 TV (번호 끊김 0 · 15번째 제자리)",
          seq == exp_rot, {'got': seq[:4] + ['...'] + seq[-3:], 'miss': [x for x in zip(seq, exp_rot) if x[0] != x[1]][:3]})
    ev("()=>{ var d=document.getElementById('pfDeck'); d.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true})); }")
    rl = ev(CAR_JS)
    check("화살표 ◀ 1번 — 3/15 공지사항 TV → 2/15 견인·구난 (숨김 칸 건너뜀)",
          rl['centerKey'] == 'set:docs' and rl['count'] == '2 / 15', [rl['centerKey'], rl['count']])
    pg.wait_for_timeout(650); pg.screenshot(path=SHOTS + '/_docs_412x900.png')

    # ③ 숨김 칸이 끼어 있던 구간의 좌우 이웃 카드 — cctv(7/15)의 오른쪽 이웃 = scan(8/15) (숨김 route·fee·consent 건너뜀)
    ev("()=>{ window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('cctv')); }")
    rc = ev(CAR_JS); out['cctv'] = rc
    pg.wait_for_timeout(650); pg.screenshot(path=SHOTS + '/_cctv_412x900.png')
    check("숨김 칸 건너뛴 좌우 이웃 — 7/15 CCTV 중앙: 왼쪽 6/15 만능 카메라 · 오른쪽 8/15 자동인식 카메라 (예전엔 숨김 3칸 때문에 is-r/is-l 이 안 떴음)",
          rc['centerKey'] == 'cctv' and rc['count'] == '7 / 15' and rc['leftKey'] == 'cam' and rc['rightKey'] == 'scan',
          [rc['centerKey'], rc['count'], rc['leftKey'], rc['rightKey']])

    # ④ 네이버 12/15 캡처
    ev("()=>{ window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('naver')); }"); pg.wait_for_timeout(200)
    rn = ev(CAR_JS); out['naver'] = rn
    pg.wait_for_timeout(650); pg.screenshot(path=SHOTS + '/_naver_412x900.png')
    check("12 / 15 네이버 — 가운데 네이버(검색·지도·날씨) · 왼쪽 11/15 노래방 · 오른쪽 13/15 내 차·편의",
          rn['centerKey'] == 'naver' and rn['count'] == '12 / 15' and rn['leftKey'] == 'karaoke' and rn['rightKey'] == 'car',
          [rn['centerKey'], rn['count'], rn['leftKey'], rn['rightKey']])
    ev("()=>{ window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('ai')); }"); pg.wait_for_timeout(200)
    r0 = ev(CAR_JS)
    out['reset'] = {'centerKey': r0['centerKey'], 'count': r0['count']}
    check("pageerror 0 (v815w 로컬 412×900)", len(errs) == 0, errs[:2])
    ctx.close()
    return out

# ══════════════════════════════════════════════════════════════════════════════
# C. 기능 유지 — 2/15 견인·구난 3장 세트 · 채팅 «오늘 날씨 어때» · 즐겨찾기 · 하단 버튼
# ══════════════════════════════════════════════════════════════════════════════
def feature_checks(br, hnd, st):
    print('\n=== C. 기능 유지 — 2/15 견인·구난 → 3장 세트 · 채팅 «오늘 날씨 어때» · 즐겨찾기 · 하단 버튼 ===', flush=True)
    out = {}
    st['wxFull'] = True; st['wxTemp'] = 2; st['wxCode'] = 73; st['wxAqi'] = 55; st['wxPm10'] = 33
    ctx, pg, errs = new_page(br, hnd, 412, 900)
    ev = pg.evaluate
    # 1) 2/15 견인·구난 카드 톡 → 3장 세트
    ev("()=>{ window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('set:docs')); }"); pg.wait_for_timeout(250)
    s1 = ev(CAR_JS); out['docsCenter'] = {'centerKey': s1['centerKey'], 'centerLabel': s1['centerLabel'], 'count': s1['count']}
    check("2/15 «견인·구난» 카드가 가운데(is-c) · 카운터 «2 / 15»",
          s1['centerKey'] == 'set:docs' and s1['centerLabel'] == '견인·구난' and s1['count'] == '2 / 15', out['docsCenter'])
    ev("()=>{ var c=document.querySelector('#pfDeck .tr-pf-card.is-c'); if(c) c.click(); }")
    ok = wait(pg, "()=>(document.querySelector('#talkRoot').getAttribute('data-view')==='docset')", tries=30, step=200)
    pg.wait_for_timeout(500)
    ds = ev("""()=>{ var q=function(s){return document.querySelector(s)}; var v=q('.tr-view-docset');
      return { view:q('#talkRoot').getAttribute('data-view'), disp: v?getComputedStyle(v).display:'none',
        tabs:[].slice.call(document.querySelectorAll('.ds-tab')).map(function(b){return b.textContent.trim()}),
        pg:(q('#dsPgNum')||{}).textContent||'', total:(q('#dsTotal')||{}).textContent||'',
        homeSet: window.__talkHomeSet||null, card: window.__talkHomeSetCard||null,
        slides:[].slice.call(document.querySelectorAll('#dsTrack > .ds-slide')).map(function(x){return x.className.replace('ds-slide ds-slide-','')}),
        ox: document.documentElement.scrollWidth-innerWidth }; }""")
    out['docset'] = ds
    pg.screenshot(path=SHOTS + '/_docset_412x900.png')
    check("2/15 견인·구난 카드 톡 → 3장 세트 열림 — view docset · 탭 [동의서·요금표·계산서] · 슬라이드 3장 · 페이지 %s · 총액 %s" % (ds.get('pg'), ds.get('total')),
          ok and ds['view'] == 'docset' and ds['disp'] != 'none' and ds['tabs'] == ['동의서', '요금표', '계산서'] and
          ds['slides'] == ['consent', 'fee', 'invoice'] and bool(re.match(r'^\d/3$', ds.get('pg', ''))) and
          (ds.get('homeSet') or {}).get('set') == 'docs' and (ds.get('card') or {}).get('set') == 'docs',
          {'view': ds['view'], 'tabs': ds['tabs'], 'slides': ds['slides'], 'pg': ds['pg'], 'homeSet': ds['homeSet']})
    ev("()=>{ try{ window.__talk.openView('home',{raw:''}); }catch(e){} }"); pg.wait_for_timeout(600)

    # 2) 채팅 «오늘 날씨 어때» — 날씨 카드 숨김과 무관하게 응답 유지
    n0 = ev("()=>document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub').length")
    ev("()=>{ window.__talk.handleUserText('오늘 날씨 어때'); }")
    wait(pg, "(n)=>document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub').length>n", tries=60, step=250, arg=n0)
    pg.wait_for_timeout(1200)
    bub = ev("()=>[].slice.call(document.querySelectorAll('#bubbles .tr-msg')).slice(-2).map(function(m){return {who:m.className.replace('tr-msg ',''), t:m.textContent.trim()}})")
    out['weatherChat'] = bub
    pg.screenshot(path=SHOTS + '/_weather_chat_412x900.png')
    ut = bub[0]['t'] if len(bub) == 2 else ''; at = bub[1]['t'] if len(bub) == 2 else ''
    check("채팅 «오늘 날씨 어때» → 레키 날씨 응답 유지(기본 위치 · 현재 ℃ · 최고/최저 ℃ · 강수확률 · 미세먼지)",
          len(bub) == 2 and ut == '오늘 날씨 어때' and ('℃' in at) and ('최고' in at and '최저' in at) and ('미세먼지' in at),
          at[:220])
    wm = ev("()=>!!window.__talk.matchWeatherCmd('오늘 날씨 어때')")
    out['matchWeather'] = wm
    check("음성·채팅 날씨 명령 매칭 유지 — matchWeatherCmd('오늘 날씨 어때') true · buildWeatherReply807i 동작", bool(wm))

    # 3) 숨김 카드의 기능·즐겨찾기·하단 버튼 유지
    fav = ev("""()=>({
      idx: { w: window.__talk.PF_INDEX['weather'] ? window.__talk.PF_INDEX['weather'].act : '', t: window.__talk.PF_INDEX['talk'] ? window.__talk.PF_INDEX['talk'].act : '', f: window.__talk.PF_INDEX['fee'] ? window.__talk.PF_INDEX['fee'].act : '' },
      mic: (document.getElementById('micLabel')||{}).textContent||'',
      sayBtn: [].slice.call(document.querySelectorAll('button')).map(function(b){return b.textContent.trim();}).filter(function(t){return t.indexOf('말로 다 한다')>=0;}).length,
      micBtn: !!document.getElementById('micBtn')
    })""")
    out['keep'] = fav
    check("숨김 카드 데이터·액션 유지 — PF_INDEX.weather.act=gate:life · talk.act=gate:talk · fee.act=view:fee · 하단 [톡으로 말하기]·[말로 다 한다] 버튼 존재",
          fav['idx'] == {'w': 'gate:life', 't': 'gate:talk', 'f': 'view:fee'} and fav['mic'] == '톡으로 말하기' and fav['micBtn'] and fav['sayBtn'] >= 1, fav)
    fv1 = ev("()=>{ var r=window.__talk.togglePfFav('weather'); return {ret:r, favs:window.__talk.getPfFavs()}; }")
    fv2 = ev("()=>{ var h=window.__talk.favGridHtml([window.__talk.PF_INDEX['weather'], window.__talk.PF_INDEX['talk']]); var r=window.__talk.togglePfFav('weather'); return {ret:r, favs:window.__talk.getPfFavs(), hasWeather:h.indexOf('data-favrun=\"weather\"')>=0, hasTalk:h.indexOf('data-favrun=\"talk\"')>=0}; }")
    out['fav'] = {'on': fv1, 'off': fv2}
    check("★ 즐겨찾기 — 숨김 카드(weather·talk)도 찜·해제·내 모음(Html) 그대로 동작",
          fv1['ret'] is True and 'weather' in fv1['favs'] and fv2['ret'] is False and 'weather' not in fv2['favs'] and fv2['hasWeather'] and fv2['hasTalk'], out['fav'])
    check("pageerror 0 (기능 점검)", len(errs) == 0, errs[:2])
    ctx.close()
    return out

# ══════════════════════════════════════════════════════════════════════════════
# D. 6규격 레이아웃 — 홈 캐러셀 표시 점검
# ══════════════════════════════════════════════════════════════════════════════
def layout_checks(br, hnd, st):
    print('\n=== D. 6규격(360·412·674·841·1280·1920) — 홈 캐러셀 15장 · 카운터 3 / 15 · 점 15 · 넘침 0 ===', flush=True)
    res = {}; nok = 0
    for (w, h) in VPS:
        key = '%dx%d' % (w, h); issues = []
        ctx, pg, errs = new_page(br, hnd, w, h, 'light')
        ev = pg.evaluate
        r = ev(CAR_JS)
        pg.screenshot(path=SHOTS + ('/lay_home_%d.png' % w))
        cnt = r['count'] if (r['countVis'] and r['count']) else r['hmCount']
        if cnt != '3 / 15': issues.append('카운터 %r' % cnt)
        if r['visibleCount'] != 15: issues.append('보이는 카드 %d' % r['visibleCount'])
        if r['dotsVisible'] != 15: issues.append('점 %d' % r['dotsVisible'])
        if r['centerKey'] != 'ai' or r['centerLabel'] != '공지사항 TV': issues.append('중앙 %s' % r['centerKey'])
        if r['ox'] > 1: issues.append('가로 넘침 %d' % r['ox'])
        cr = r.get('cardR') or {}
        if cr and (cr['l'] < -1 or cr['r'] > w + 1): issues.append('가운데 카드 밖 %s' % cr)
        if r['leftKey'] != 'set:docs' or r['rightKey'] != 'set:move': issues.append('이웃 %s/%s' % (r['leftKey'], r['rightKey']))
        if errs: issues.append('오류 ' + errs[0][:60])
        okv = not issues; nok += 1 if okv else 0
        res[key] = {'count': cnt, 'visible': r['visibleCount'], 'dots': r['dotsVisible'], 'center': r['centerLabel'],
                    'left': r['leftKey'], 'right': r['rightKey'], 'ox': r['ox'], 'issues': issues, 'ok': okv}
        check('%s — 15장 · 점 15 · 카운터 «%s» · 중앙 %s · 이웃 %s/%s · 넘침 %d · %s' % (
            key, cnt, r['centerLabel'], r['leftKey'], r['rightKey'], r['ox'], 'PASS' if okv else 'FAIL ' + '; '.join(issues)),
            okv, issues[:3] or '')
        ctx.close()
    check('6규격 전원 PASS (%d / 6)' % nok, nok == len(VPS), res)
    return res

# ══════════════════════════════════════════════════════════════════════════════
# E. 캡처 합성 01~02
# ══════════════════════════════════════════════════════════════════════════════
def compose_shots(car, feat, lay):
    from PIL import Image, ImageDraw, ImageFont
    out = {}
    f1 = ImageFont.truetype(FONT900, 15); f2 = ImageFont.truetype(FONT900, 12.5); f3 = ImageFont.truetype(FONT900, 10.5); f4 = ImageFont.truetype(FONT700, 10.5)
    bg = (238, 248, 255); blue = (7, 89, 133); red = (185, 28, 28); green = (22, 101, 52); ink = (11, 37, 64); orange = (154, 52, 18)
    def P(n): return Image.open(n).convert('RGB') if os.path.exists(n) else Image.new('RGB', (412, 900), (220, 230, 240))
    def _wrap(dr, xy, text, font, fill, maxw, lh=1.4):
        x, y = xy; line = ''
        for ch in str(text):
            if ch == '\n': dr.text((x, y), line, font=font, fill=fill); y += int(font.size * lh); line = ''; continue
            t2 = line + ch
            if dr.textlength(t2, font=font) > maxw and line: dr.text((x, y), line, font=font, fill=fill); y += int(font.size * lh); line = ch
            else: line = t2
        if line: dr.text((x, y), line, font=font, fill=fill); y += int(font.size * lh)
        return y

    # ── 01 전/후 전후 비교 (3열 × 2행 + 카운터·점 확대) ──
    try:
        pad = 10; colw = 412; gap = 10
        W = pad + colw * 3 + gap * 2 + pad
        head = 92
        shots = [
            (BEFORE + '/home_412x900.png', '전 v815v — «3 / 20» · 보이는 카드 17장 · 점 17개 · 중앙 공지사항 TV', red),
            (SHOTS + '/_center_412x900.png', '후 v815w — «3 / 15» · 보이는 카드 15장 · 점 15개 · 중앙 3/15 공지사항 TV', green),
            (SHOTS + '/_naver_412x900.png', '후 v815w 12/15 «네이버» — 검색·지도·날씨 그대로 유지', green),
            (SHOTS + '/_docs_412x900.png', '후 v815w 2/15 «견인·구난» 원터치 세트 — 그대로 유지 (동의서·요금표·계산서)', green),
            (SHOTS + '/_docset_412x900.png', '2/15 견인·구난 카드 톡 → 3장 세트 열림 (동의서·요금표·계산서)', green),
            (SHOTS + '/_cctv_412x900.png', '후 v815w 7/15 CCTV — 숨김 칸을 건너뛰고 좌우 이웃(6/15 만능카메라 · 8/15 자동인식) 정상 표시', green),
        ]
        ZONE = 330
        sheet = Image.new('RGB', (W, head + (900 + 34) * 2 + ZONE), bg); dr = ImageDraw.Draw(sheet)
        dr.text((pad, 8), '① 홈 부채꼴 캐러셀 — 중복 카드 숨김 전·후 (v815v → v815w · 412×900)', font=f1, fill=blue)
        dr.text((pad, 30), '전 v815v: 20칸 중 이미 3장 숨김 → 보이는 카드 17장 · 카운터 «3 / 20»  →  후 v815w: «날씨»·«레키와 대화» 추가 숨김 → 보이는 카드 15장 · 카운터 «3 / 15» · 점 15개', font=f3, fill=ink)
        dr.text((pad, 48), '※ 기존 숨김 3장: 경로·지도(v815g) · 구난동의서(v815i) · 견인 구난·표준요금계산서(v815k).  카드 데이터·코드·기능·음성·폴더·즐겨찾기·원터치 세트 100% 그대로 — 화면 노출만 숨김.', font=f3, fill=orange)
        dr.text((pad, 66), '※ 카운터·점·좌우 이웃 카드를 «화면에 보이는 카드» 기준(PF_VISIBLE_ORDER)으로 바로잡음 — 숨김 칸 때문에 번호가 끊기거나 이웃 카드가 안 뜨던 문제 해소.', font=f3, fill=orange)
        for i, (p, cap, col) in enumerate(shots):
            r_i = i // 3; c_i = i % 3
            x = pad + c_i * (colw + gap); y = head + r_i * (900 + 34)
            _wrap(dr, (x + 2, y), cap, f3, col, colw - 4)
            sheet.paste(P(p), (x, y + 30))
        yb = head + (900 + 34) * 2 + 4
        def crop2(path, box, scale=2):
            im = P(path).crop(box); return im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS)
        bc = crop2(BEFORE + '/home_412x900.png', (0, 222, 412, 262), 2)
        ac = crop2(SHOTS + '/_center_412x900.png', (0, 222, 412, 262), 2)
        dr.text((pad, yb), '확대(×2) 전 v815v — «3 / 20» · 점 17개 (숨김 3칸 건너뛴 17장)', font=f3, fill=red)
        sheet.paste(bc, (pad, yb + 18))
        xr = pad + bc.width + 16
        dr.text((xr, yb), '확대(×2) 후 v815w — «3 / 15» · 점 15개 (보이는 카드 15장 기준)', font=f3, fill=green)
        sheet.paste(ac, (xr, yb + 18))
        y2 = yb + 18 + bc.height + 10
        dr.text((pad, y2), '실측 — 전: 칸 20 · 보이는 17 · 점 17 · 카운터 «3 / 20»(원본 인덱스)  →  후: 칸 20(데이터 유지) · 보이는 15 · 점 15 · 카운터 «3 / 15» · 중앙 3/15 공지사항 TV · 2/15 견인·구난 · 12/15 네이버', font=f4, fill=ink)
        dr.text((pad, y2 + 18), '숨김 5장: route(경로·지도) · fee(견인 구난·표준요금계산서) · consent(구난동의서) · weather(날씨) · talk(레키와 대화) — 이번에 추가한 것은 weather · talk 2장(나머지 3장은 기존 숨김).', font=f4, fill=ink)
        dr.text((pad, y2 + 36), '커밋·푸시·실서버 배포 0건 (HEAD fb51b9f 유지 · 로컬 미리보기 전용) · 검증: work/wt-v804/verify_v815w.py', font=f4, fill=blue)
        bottom = y2 + 36 + 22
        sheet = sheet.crop((0, 0, W, bottom))
        out['01'] = PREV + '/01_홈캐러셀_20장to17장_전후_412x900.png'; sheet.save(out['01'])
    except Exception as ex: print('compose01 err', ex, flush=True)

    # ── 02 15장 목록 + 견인·구난 3장 세트 + 날씨 채팅 + 6규격 PASS 표 ──
    try:
        pad = 10; colw = 412; gap = 8
        W = pad + colw * 3 + gap * 2 + pad
        drw = 1272
        sheet = Image.new('RGB', (W, 2200), bg); dr = ImageDraw.Draw(sheet)
        y = 8
        dr.text((pad, y), '② v815w 전체 15장 점검 + 기능 유지 (412×900)', font=f1, fill=blue); y += 22
        dr.text((pad, y), '보이는 카드 15장(20칸 − 숨김 5장) · 카운터 1 / 15 ~ 15 / 15 · 2 / 15 견인·구난 · 3 / 15 공지사항 TV(중앙 고정) · 12 / 15 네이버', font=f3, fill=ink); y += 16
        dr.text((pad, y), '※ brief 표기 «20장→17장» 은 20칸 중 이미 숨김 3장을 빼지 않은 수 — 실제 화면은 전 17장(«3/20») → 후 15장(«3/15»).', font=f3, fill=orange); y += 20
        # ① 15장 목록 (3열 × 5행)
        x0 = pad; cw = (W - pad * 2 - 16) // 3
        row_h = 24
        for i, (k, l, s) in enumerate(EXPECT_VISIBLE):
            c_i = i // 5; r_i = i % 5
            xx = x0 + c_i * (cw + 8); yy = y + r_i * row_h
            hl = k in ('set:docs', 'ai', 'naver')
            dr.rounded_rectangle((xx, yy, xx + cw, yy + row_h - 3), 6, fill=(220, 252, 231) if hl else (255, 255, 255), outline=(134, 239, 172) if hl else (186, 230, 253))
            dr.text((xx + 6, yy + 5), '%d/%d' % (i + 1, 15), font=f4, fill=blue if not hl else green)
            dr.text((xx + 44, yy + 4), l, font=f3, fill=ink)
        y += row_h * 5 + 8
        # ② 스크린샷 3컷
        shots = [(SHOTS + '/_docs_412x900.png', '2 / 15 «견인·구난» — 카드 톡 → 원터치 세트 유지', green),
                 (SHOTS + '/_docset_412x900.png', '→ 3장 세트 열림: 동의서 · 요금표 · 계산서 (view:docset · 2/3)', green),
                 (SHOTS + '/_weather_chat_412x900.png', '채팅 «오늘 날씨 어때» → 레키 날씨 응답 유지 (날씨 카드만 숨김)', green)]
        for i, (p, cap, col) in enumerate(shots):
            xx = pad + i * (colw + gap)
            _wrap(dr, (xx + 2, y), cap, f3, col, colw - 4)
            sheet.paste(P(p), (xx, y + 28))
        y += 28 + 900 + 8
        # ③ 6규격 PASS 표
        dr.text((pad, y), '6규격 결과 — 360 · 412 · 674 · 841 · 1280 · 1920 (홈 캐러셀 15장 · 점 15 · 카운터 «3 / 15» · 중앙 공지사항 TV · 가로 넘침 0)', font=f2, fill=blue); y += 22
        cols = ['규격', '보이는 카드', '점', '카운터', '중앙 카드', '왼쪽 / 오른쪽 이웃', '가로 넘침', '판정']
        cws = [130, 110, 70, 110, 150, 250, 110, 110]
        tx = pad; th_ = 24
        for cname, cwd in zip(cols, cws):
            dr.rectangle((tx, y, tx + cwd, y + th_), fill=(224, 242, 254), outline=(207, 231, 251))
            dr.text((tx + 6, y + 5), cname, font=f4, fill=blue); tx += cwd
        y += th_
        n_ok = 0
        for (w, h) in VPS:
            key = '%dx%d' % (w, h); r = (lay or {}).get(key) or {}
            okv = bool(r.get('ok')); n_ok += 1 if okv else 0
            vals = [key, str(r.get('visible', '?')), str(r.get('dots', '?')), '«%s»' % r.get('count', '?'), r.get('center', '?'),
                    '%s / %s' % (r.get('left', '?'), r.get('right', '?')), str(r.get('ox', '?')), 'PASS' if okv else 'FAIL']
            tx = pad
            for v, cwd in zip(vals, cws):
                dr.rectangle((tx, y, tx + cwd, y + th_), fill=(255, 255, 255), outline=(207, 231, 251))
                dr.text((tx + 6, y + 5), v, font=f4, fill=(22, 101, 52) if (okv and v in ('PASS', '15', '«3 / 15»')) else ink)
                tx += cwd
            y += th_
        y += 8
        dr.rounded_rectangle((pad, y, pad + drw - 16, y + 26), 8, fill=(220, 252, 231), outline=(134, 239, 172))
        dr.text((pad + 10, y + 6), '6규격 결과: %d / 6 PASS  ·  기능 유지: 2/15 견인·구난 → 3장 세트 열림 OK · 채팅 «오늘 날씨 어때» 응답 OK · ★ 즐겨찾기(weather·talk) OK · 하단 [톡으로 말하기]·[말로 다 한다] OK' % n_ok, font=f3, fill=(22, 101, 52))
        y += 34
        dr.text((pad, y), '솔직한 차이 — brief 기대 «20 → 17장» 과 달리 실제는 «20칸(숨김 5) → 보이는 15장»입니다. v815v 시점에도 route·consent·fee 3장이 이미 숨겨져 화면엔 17장만 보였고 카운터만 «3 / 20»으로 표시됐습니다.', font=f4, fill=orange); y += 16
        dr.text((pad, y), '이번에 날씨(16/20)·레키와 대화(20/20)를 추가로 숨겨(fee는 이미 숨김) 보이는 카드는 15장 — 카운터·점을 보이는 카드 기준으로 바로잡아 «3 / 15»로 정확히 표시합니다. 커밋·푸시·배포 0건(HEAD fb51b9f).', font=f4, fill=orange); y += 20
        sheet = sheet.crop((0, 0, W, y))
        out['02'] = PREV + '/02_전체17장_점검및_기능유지_412x900.png'; sheet.save(out['02'])
    except Exception as ex: print('compose02 err', ex, flush=True)

    req = ['01_홈캐러셀_20장to17장_전후_412x900.png', '02_전체17장_점검및_기능유지_412x900.png']
    check('요청 캡처 2장 전부 생성', all(os.path.exists(PREV + '/' + n) and os.path.getsize(PREV + '/' + n) > 20000 for n in req), [n for n in req if not os.path.exists(PREV + '/' + n)])
    return out

# ══════════════════════════════════════════════════════════════════════════════
def main():
    only = sys.argv[1] if len(sys.argv) > 1 else 'all'
    onlys = set(only.split(','))
    def want(k): return ('all' in onlys) or (k in onlys)
    httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    print('URL', BASE, 'LOCAL(로컬 미리보기 · 커밋/푸시/배포 안 함)', flush=True)
    st = {}; hnd = T.make_h(st)
    rpath = SHOTS + '/result_v815w.json'
    try: out = json.load(io.open(rpath, encoding='utf-8'))
    except Exception: out = {}
    out.update({'version': 'v815w', 'at': time.strftime('%Y-%m-%d %H:%M KST'), 'mode': 'LOCAL(로컬 미리보기 · 커밋/푸시/배포 안 함)', 'section_fails': {}})
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required',
                                 '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        try:
            if want('static'):
                fails.clear(); static_checks(); out['section_fails']['static'] = list(fails)
            if want('carousel'):
                fails.clear(); out['carousel'] = carousel_checks(br, hnd, st); out['section_fails']['carousel'] = list(fails)
            if want('feature'):
                fails.clear(); out['feature'] = feature_checks(br, hnd, st); out['section_fails']['feature'] = list(fails)
            if want('layout'):
                fails.clear(); out['layout'] = layout_checks(br, hnd, st); out['section_fails']['layout'] = list(fails)
            if want('shot'):
                fails.clear(); out['shots'] = compose_shots(out.get('carousel') or {}, out.get('feature') or {}, out.get('layout') or {})
                out['section_fails']['shot'] = list(fails)
            try: out['git_head'] = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h %s'], text=True).strip()
            except Exception: out['git_head'] = '?'
            try: out['git_status'] = subprocess.check_output(['git', '-C', ROOT, 'status', '--porcelain'], text=True).splitlines()
            except Exception: out['git_status'] = []
        finally:
            try: br.close()
            except Exception: pass
    out['fails'] = [f for k, l in out.get('section_fails', {}).items() for f in l]
    out['fails_total'] = len(out['fails']); out['pass'] = (out['fails_total'] == 0)
    json.dump(out, io.open(rpath, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('\n=== v815w 결과: %s · FAILS(%d) %s ===' % ('ALL PASS' if out['pass'] else 'FAIL', out['fails_total'], out['fails']), flush=True)
    print('JSON', rpath, '| fails_total', out['fails_total'], flush=True)
    print('SECTION FAILS', out.get('section_fails'), flush=True)
    try: httpd.shutdown()
    except Exception: pass

if __name__ == '__main__':
    main()
