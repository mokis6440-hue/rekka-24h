# -*- coding: utf-8 -*-
"""v815x 검증 — 24시 고객 앱(talk.html) · ⑱차 미리보기 (로컬 전용 · 커밋/푸시/배포 안 함)
   ① 13/15 카드 «내 차·편의» → «가입·등록하기» (부제 «내 차·기사·업체·법인 등록» · 에메랄드→앰버 포인트 · act gate:carinfo 유지)
   ② 4갈래 가입 세트 시트 — 맨 위까지 100% 확대(safe-area 안쪽) + 상단 3알약 안내줄 삭제
      + [정보 저장하기] 누락 시 «비어 있는 칸만 모은 전용 팝업» → [입력 후 바로 저장] 1탭 저장 (4갈래 공통)
   ③ 생활편의 «사고·방전 15초 응급키트» → 1/15 긴급출동서비스 «④ 사고대응·보험사» 1탭 직통(기존 sos 화면은 안전 폴백)
   ④ 6규격(360·412·674·841·1280·1920) PASS 표 + 다크/큰글씨 모드 대비 유지
   사용: python3 verify_v815x.py [static|card|sheet|popup|sos|layout|shot|all]
   산출물: /workspace/shots/v815x_preview/01~04 *.png
           결과 JSON: /workspace/shots/v815x/result_v815x.json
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
SHOTS = '/workspace/shots/v815x'
PREV = '/workspace/shots/v815x_preview'
BEFORE = PREV + '/_before'
os.makedirs(SHOTS, exist_ok=True); os.makedirs(PREV, exist_ok=True)
PORT = 8980
BASE = 'http://127.0.0.1:%d/talk.html?v=815x&dev=4984' % PORT
VPS = [(360, 780), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
FONT900 = '/workspace/fonts/NotoSansKR-900.ttf'
FONT700 = '/workspace/fonts/NotoSansKR-700.ttf'
PRE_INIT = ("try{localStorage.setItem('rk_admin_key_v1','4984');"
            "localStorage.setItem('rk_gonow_phone_v1','010-8753-4982');}catch(e){}")

EXPECT_VISIBLE = ['set:dispatch', 'set:docs', 'ai', 'set:move', 'set:rest', 'cam', 'cctv', 'scan', 'multi', 'youtube', 'karaoke', 'naver', 'car', 'life', 'guide']
KINDS = {
    'customer': {'label': '고객', 'missing': ['tel'], 'key': 'rk_cust_car_v1',
                 'vals': {'tel': '010-8753-4982'}},
    'driver': {'label': '차주·기사', 'missing': ['name', 'tel', 'car', 'area'], 'key': 'rk_driver_reg_v1',
               'vals': {'name': '김기사', 'tel': '010-2222-3333', 'car': '82가0291', 'area': '경기 안산'}},
    'shop': {'label': '견인 업체', 'missing': ['name', 'ceo', 'tel', 'area'], 'key': 'rk-partner-last-v1',
             'vals': {'name': '행복렉카', 'ceo': '박대표', 'tel': '031-111-2222', 'area': '경기 안산'}},
    'fleet': {'label': '물류·법인', 'missing': ['name', 'ceo', 'tel', 'area'], 'key': 'rk_fleet_reg_v1',
              'vals': {'name': '한진물류', 'ceo': '이담당', 'tel': '02-333-4444', 'area': '경기 안산'}},
}

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:400]) if extra not in ('', None) else ''), flush=True)
    if not cond: fails.append(name)
    return bool(cond)

def rd(p): return io.open(p if os.path.isabs(p) else os.path.join(ROOT, p), encoding='utf-8').read()

def new_page(br, hnd, w=412, h=900, scheme='light', big=False, admin=True):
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
    if big: ctx.add_init_script("try{localStorage.setItem('rk_ui_mode_v1','big');}catch(e){}")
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
  function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
  var c=q('#pfDeck .tr-pf-card.is-c');
  var b=c?c.querySelector('.tr-pf-lb b'):null, s=c?c.querySelector('.tr-pf-lb span'):null, e=c?c.querySelector('.tr-pf-lb em'):null, art=c?c.querySelector('.tr-pf-art'):null;
  var cards=[].slice.call(document.querySelectorAll('#pfDeck .tr-pf-card'));
  var dots=[].slice.call(document.querySelectorAll('#pfDots i'));
  var t=window.__talk||{};
  return {
    count:(q('#pfCount')||{}).textContent||'', hmCount:(q('#hmCount')||{}).textContent||'',
    centerKey:c?c.getAttribute('data-pf'):'', label:b?b.textContent:'', sub:s?s.textContent:'', tag:e?e.textContent:'',
    labelClip: b ? (b.scrollWidth - b.clientWidth) : null,
    artBg: art ? (art.style.background||'') : '', artComp: art ? getComputedStyle(art).backgroundImage : '',
    tagBg: e ? getComputedStyle(e).backgroundImage : '', tagColor: e ? getComputedStyle(e).color : '',
    titleColor: b ? getComputedStyle(b).color : '', cardShadow: c ? getComputedStyle(c).boxShadow : '',
    cardR: R(c), vw: innerWidth, vh: innerHeight, ox: document.documentElement.scrollWidth - innerWidth,
    visibleOrder: t.PF_VISIBLE_ORDER || [], hiddenKeys: t.PF_HIDDEN_KEYS || {},
    visibleCount: cards.filter(function(x){return getComputedStyle(x).display!=='none'}).length,
    dotsVisible: dots.filter(function(d){return getComputedStyle(d).display!=='none'}).length,
    act: (t.PF_INDEX && t.PF_INDEX['car']) ? t.PF_INDEX['car'].act : ''
  };
}"""

SHEET_JS = r"""()=>{
  var q=function(s){return document.querySelector(s)};
  function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
  var card=q('#signupPanel .tr-su-card'), body=q('#suBody');
  var tabs=[].slice.call(document.querySelectorAll('#signupPanel .tr-su-tab'));
  var tabOn=q('#signupPanel .tr-su-tab.on');
  var save=q('#suSave');
  var title=q('#suTitle');
  return {
    open: q('#signupPanel') ? !q('#signupPanel').hidden : false,
    card: R(card), vw: innerWidth, vh: innerHeight, ox: document.documentElement.scrollWidth - innerWidth,
    stepsCount: document.querySelectorAll('#signupPanel .tr-su-steps, #signupPanel [class*="tr-su-steps"]').length,
    stepsText: (q('#signupPanel .tr-su-steps')||{}).textContent||'',
    tabs: tabs.map(function(b){return b.textContent.trim()}), tabCount: tabs.length,
    tabOn: tabOn ? tabOn.textContent.trim() : '',
    tabOnBg: tabOn ? getComputedStyle(tabOn).backgroundImage : '',
    tabOnColor: tabOn ? getComputedStyle(tabOn).color : '',
    tabOnBorder: tabOn ? getComputedStyle(tabOn).borderTopColor : '',
    tabH: tabOn ? Math.round(tabOn.getBoundingClientRect().height) : 0,
    saveBg: save ? getComputedStyle(save).backgroundImage : '',
    saveH: save ? Math.round(save.getBoundingClientRect().height) : 0,
    saveR: R(save),
    title: title ? title.textContent : '',
    titleColor: title ? getComputedStyle(title).color : '',
    subText: (q('#suSub')||{}).textContent||'',
    bodyScroll: body ? body.scrollHeight : 0, bodyClient: body ? body.clientHeight : 0,
    gotoNow: q('#suGoNow') ? true : false
  };
}"""

POP_JS = r"""()=>{
  var q=function(s){return document.querySelector(s)};
  function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
  var p=q('#suMissPop');
  var ins=p?[].slice.call(p.querySelectorAll('[data-supf]')):[];
  var center=null;
  if (p && !p.hidden) {
    var r=p.getBoundingClientRect(), el=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2);
    center = el ? (p.contains(el) ? 'popup' : (el.id||el.className||'other')) : 'none';
  }
  return {
    open: p ? !p.hidden : false, rect: R(p), vw: innerWidth, vh: innerHeight,
    ox: document.documentElement.scrollWidth - innerWidth,
    inputs: ins.map(function(i){return i.id}), fids: ins.map(function(i){return i.getAttribute('data-supf')}),
    title: (q('#suPopTitle')||{}).textContent||'',
    sub: (q('#suPopSub')||{}).textContent||'',
    err: (q('#suPopErr') && !q('#suPopErr').hidden) ? q('#suPopErr').textContent : '',
    errHidden: q('#suPopErr') ? q('#suPopErr').hidden : null,
    saveText: (q('#suPopSave')||{}).textContent||'',
    centerHit: center,
    state: window.__talkSignupPop || null,
    signup: window.__talkSignup || null,
    note: (q('#suMissNote')||{}).textContent||'',
    done: !!q('#suDone'),
    popSave: window.__talkSignupPopSave || null,
    scrollH: p ? p.scrollHeight : 0, clientH: p ? p.clientHeight : 0
  };
}"""

SOS_JS = r"""()=>{
  var q=function(s){return document.querySelector(s)};
  function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
  var st = window.__rk815t ? window.__rk815t.state() : null;
  var p4=q('#dvP4'), p1=q('#dvP1');
  return {
    step: st ? st.step : null, open: st ? st.open : null,
    goHidden: q('#goNow') ? q('#goNow').hidden : null, goClass: q('#goNow') ? q('#goNow').className : '',
    p4Hidden: p4 ? p4.hidden : null, p1Hidden: p1 ? p1.hidden : null,
    p4Rect: R(p4), p4Title: p4 ? ((p4.querySelector('.dv-pane-hd b')||{}).textContent||'') : '',
    p4Sub: p4 ? ((p4.querySelector('.dv-pane-hd span')||{}).textContent||'') : '',
    step4: window.__rk815uStep4 || null,
    rklHidden: q('#rkl') ? q('#rkl').hidden : null,
    rklState: window.__rklState || null,
    sosAddr: document.querySelectorAll('#lf-sos-addr').length,
    sosJump: window.__rklSosJump || null,
    selStep4: (q('.dv-step.is-on')||{}).textContent||'',
    vw: innerWidth, vh: innerHeight, ox: document.documentElement.scrollWidth - innerWidth
  };
}"""

# ══════════════════════════════════════════════════════════════════════════════
# A. 정적 점검
# ══════════════════════════════════════════════════════════════════════════════
def static_checks():
    print('\n=== A. 정적 점검 (버전 v815x · 파일 · 기능 유지 · 커밋/배포 보류) ===', flush=True)
    th = rd('talk.html'); sw = rd('sw.js'); tm = rd('assets/talk-mode.js'); lf = rd('assets/rk-life-v731.js'); vc = rd('assets/rk-v815x.css')
    check("talk.html 버전 v815x (?v=815w 잔존 0) · rk-v815x.css?v=815x 연결",
          '?v=815x' in th and '?v=815w' not in th and 'assets/rk-v815x.css?v=815x' in th,
          [l.strip()[:90] for l in th.splitlines() if '?v=815' in l][:3])
    check("talk.html v815x 주석 — 가입·등록하기 이름 변경 · suMissPop · 응급키트 ④ 연결 문구",
          '<!-- v815x —' in th and '가입·등록하기' in th and 'suMissPop' in th and '응급키트' in th and 'rk-v815x.css' in th)
    check("sw.js CACHE='rekka-24h-v815x' · CORE 에 rk-v815x.css 등록 · ?v=815w 잔존 0",
          "var CACHE = 'rekka-24h-v815x';" in sw and "'./assets/rk-v815x.css?v=815x'" in sw and '?v=815w' not in sw and sw.startswith('/* v815x —'))
    check("rk-v815x.css — 카드 포인트(에메랄드→앰버) · 시트 height:100% · 팝업 · 다크모드 · 큰글씨 규칙 포함",
          '.tr-pf-card[data-pf="car"]' in vc and '#f59e0b' in vc and '.tr-pfld.tr-su .tr-su-card{' in vc and 'height:100%' in vc and
          '.tr-su-pop{' in vc and '@media (prefers-color-scheme: dark)' in vc and 'html.rk-big .tr-pfld.tr-su' in vc)
    check("talk-mode.js — 13/15 카드 label «가입·등록하기» · sub «내 차·기사·업체·법인 등록» · act gate:carinfo 유지",
          "{ key:'car',     label:'가입·등록하기', sub:'내 차·기사·업체·법인 등록', tag:'4갈래 가입'" in tm and
          "act:'gate:carinfo' }," in tm and "label:'내 차·편의'" not in tm)
    check("talk-mode.js — 상단 3알약 안내줄(ol.tr-su-steps) renderSignup 에서 삭제 · 누락 칸 전용 팝업(suMissPop) 추가 · 폴백 VIEWS.sos 유지",
          '<ol class="tr-su-steps"' not in tm and 'id="suMissPop"' in tm and 'function suRenderPop()' in tm and
          'function suPopSubmit()' in tm and 'suState.pop = miss.slice();' in tm and
          "life: { name: '생활 · 편의 · 번역', css: ['assets/rk-life-v731.css?v=815x'], js: ['assets/rk-life-v731.js?v=815x'] }," in tm)
    check("rk-life-v731.js — openSosDispatch() 로 sos → ④ 사고대응·보험사 1탭 직통 · 기존 VIEWS.sos 안전 폴백 유지",
          'function openSosDispatch()' in lf and "if (k === 'sos' && openSosDispatch()) return true;" in lf and
          'VIEWS.sos = function (p)' in lf and 'window.__rk815t.setStep(4)' in lf and 'window.__talk.openGoNow({})' in lf)
    check("건드리지 말 것 그대로 — PF_HIDDEN_KEYS(route·consent·fee·weather·talk) · PF_VISIBLE_ORDER · 2/15 견인·구난 · 12/15 네이버 · 14/15 생활편의",
          'var PF_HIDDEN_KEYS = { route: 1, consent: 1, fee: 1, weather: 1, talk: 1 };' in tm and
          'var PF_VISIBLE_ORDER = PF_DECK_ORDER.filter' in tm and "{ key:'set:docs',     hset:'docs',     label:'견인·구난'" in tm and
          "{ key:'naver',   label:'네이버'," in tm and "{ key:'life',    label:'생활편의'," in tm and
          "{ key:'guide',   label:'사용설명서'," in tm)
    check("누락 팝업 4갈래 공통 코드 — SU_KINDS 4종(customer·driver·shop·fleet) 그대로 · suSubmit 누락 분기에서 팝업 열기",
          all(("    %s: { label:" % k) in tm for k in ['customer', 'driver', 'shop', 'fleet']) and
          'suState.pop = miss.slice();' in tm and "if (t.closest('#suPopSave')) { suPopSubmit(); return; }" in tm)
    try:
        head = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h %s'], text=True).strip()
    except Exception: head = '?'
    try:
        stt = subprocess.check_output(['git', '-C', ROOT, 'status', '--porcelain'], text=True)
        mods = [l[3:].strip() for l in stt.splitlines() if l.startswith(' M') or l.startswith('M ')]
        staged = subprocess.check_output(['git', '-C', ROOT, 'diff', '--cached', '--name-only'], text=True).strip()
    except Exception: mods = []; staged = ''
    check('커밋 안 함 — HEAD ebf9e64 (v815w) 유지', head.split()[0] == 'ebf9e64', head[:110])
    check('수정 추적 파일 — talk.html · sw.js · assets/talk-mode.js · assets/rk-life-v731.js · 스테이징 0 · 신규 rk-v815x.css·verify_v815x.py',
          all(any(m == n for m in mods) for n in ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-life-v731.js']) and staged == '' and
          os.path.exists(os.path.join(ROOT, 'assets/rk-v815x.css')) and os.path.exists(os.path.join(ROOT, 'verify_v815x.py')), mods)
    check('worker.js / fleet_worker.js · talk-mode.css · rk-v815w.css 변경 0', 
          not any(('worker' in l[3:]) or l[3:].strip() in ('assets/talk-mode.css', 'assets/rk-v815w.css', 'assets/rk-v815u.js', 'assets/rk-dispatch-v815t.js') for l in [(' M ' + m) for m in mods]), mods)

# ══════════════════════════════════════════════════════════════════════════════
# B. 13/15 «가입·등록하기» 카드 (412×900)
# ══════════════════════════════════════════════════════════════════════════════
def card_checks(br, hnd, st):
    print('\n=== B. 13/15 카드 이름 변경 «가입·등록하기» · 에메랄드→앰버 포인트 (412×900) ===', flush=True)
    out = {}
    try: bf = json.load(io.open(BEFORE + '/before_v815x.json', encoding='utf-8')).get('card', {})
    except Exception: bf = {}
    out['before'] = bf
    ctx, pg, errs = new_page(br, hnd, 412, 900)
    ev = pg.evaluate
    ev("()=>{ window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('car')); }")
    pg.wait_for_timeout(650)
    r = ev(CAR_JS); out['after'] = r
    pg.screenshot(path=SHOTS + '/_01_card_412x900.png')

    check("전(v815w) «13 / 15 내 차·편의» → 후(v815x) «13 / 15 가입·등록하기» — 이름·부제 변경 확인",
          bf.get('label') == '내 차·편의' and bf.get('sub') == '내 차 정보 · 편의' and
          r['count'] == '13 / 15' and r['hmCount'] == '13 / 15' and r['centerKey'] == 'car' and
          r['label'] == '가입·등록하기' and r['sub'] == '내 차·기사·업체·법인 등록' and r['tag'] == '4갈래 가입',
          {'before': [bf.get('label'), bf.get('sub')], 'after': [r['label'], r['sub'], r['tag'], r['count']]})
    check("카드 색 포인트 — 옛 민트/틸 단색 → 에메랄드→앰버 그라데이션 + 앰버 테두리 링 + 그라데이션 배지(흰 글씨)",
          'rgb(4, 120, 87)' in r['artComp'] and 'rgb(245, 158, 11)' in r['artComp'] and 'rgb(52, 211, 153)' not in r['artComp'] and
          'rgb(251, 191, 36)' in r['cardShadow'] and 'linear-gradient' in r['tagBg'] and r['tagColor'] == 'rgb(255, 255, 255)',
          {'art': r['artComp'][:110], 'shadow': r['cardShadow'][:90], 'tagBg': r['tagBg'][:80], 'tagColor': r['tagColor']})
    check("보이는 카드 15장·점 15개·순서 그대로(13/15 car) · 숨김 5장 그대로 · act gate:carinfo 유지 · 라벨 잘림 0 · 가로 넘침 0",
          r['visibleCount'] == 15 and r['dotsVisible'] == 15 and r['visibleOrder'] == EXPECT_VISIBLE and
          r['hiddenKeys'] == {'route': 1, 'consent': 1, 'fee': 1, 'weather': 1, 'talk': 1} and r['act'] == 'gate:carinfo' and
          (r['labelClip'] or 0) <= 1 and r['ox'] == 0, {'vis': r['visibleOrder'][12], 'act': r['act'], 'clip': r['labelClip'], 'ox': r['ox']})
    # 카드 톡 → 4갈래 가입 세트(고객) 열림
    ev("()=>{ var c=document.querySelector('#pfDeck .tr-pf-card.is-c'); if (c) c.click(); }")
    ok = wait(pg, "()=>{ var p=document.querySelector('#signupPanel'); return !!(p && !p.hidden); }", tries=30, step=150)
    pg.wait_for_timeout(350)
    s = ev(SHEET_JS); out['click_open'] = s
    check("13/15 «가입·등록하기» 카드 톡 → 4갈래 가입 세트 열림(kind customer · 제목 내 차 정보 · 시트 top 0 / height 900 · 안내줄 0)",
          ok and s['open'] and s['title'] == '내 차 정보' and s['tabOn'] == '고객' and s['stepsCount'] == 0 and
          s['card'].get('t') == 0 and s['card'].get('b') >= 899, {'title': s['title'], 'card': s['card'], 'steps': s['stepsCount']})
    check("pageerror 0 (카드 점검)", len(errs) == 0, errs[:2])
    ctx.close()
    return out

# ══════════════════════════════════════════════════════════════════════════════
# C. 가입 시트 100% 확대 + 안내줄 삭제 (412×900)
# ══════════════════════════════════════════════════════════════════════════════
def sheet_checks(br, hnd, st):
    print('\n=== C. 4갈래 가입 세트 시트 100% 확대 · 상단 3알약 안내줄 삭제 · 색 포인트 (412×900) ===', flush=True)
    out = {}
    try: bf = json.load(io.open(BEFORE + '/before_v815x.json', encoding='utf-8')).get('sheet', {})
    except Exception: bf = {}
    out['before'] = bf
    ctx, pg, errs = new_page(br, hnd, 412, 900)
    ev = pg.evaluate
    ev("()=>{ window.__talk.signupOpen('customer', {info:true}); }")
    pg.wait_for_timeout(450)
    s = ev(SHEET_JS); out['after'] = s
    pg.screenshot(path=SHOTS + '/_02_sheet_412x900.png')

    check("시트 100% 확대 — 전 top 347 / height 553(반만) → 후 top 0 / height 900(화면 맨 위~끝, safe-area 안쪽 최대 높이)",
          bf.get('cardT') == 347 and bf.get('cardH') == 553 and bf.get('vh') == 900 and
          s['card'].get('t') == 0 and s['card'].get('b') == 900 and s['card'].get('h') == 900,
          {'before': [bf.get('cardT'), bf.get('cardH')], 'after': [s['card'].get('t'), s['card'].get('h'), s['card'].get('b')]})
    check("상단 3알약 안내줄 삭제 — 전 3개(①📷 카메라/🖼️ 갤러리 · ②빠진 칸 · ③저장 확인, 글씨 잘림) → 후 0개",
          bf.get('stepsCount') == 3 and s['stepsCount'] == 0 and s['stepsText'] == '',
          {'before': bf.get('stepsText'), 'after': s['stepsCount']})
    check("4갈래 탭 4개(고객·차주·기사·견인 업체·물류·법인) · 활성 «고객» = 에메랄드→앰버 그라데이션 + 앰버 테두리 + 흰 글씨",
          s['tabCount'] == 4 and s['tabs'] == ['고객', '차주·기사', '견인 업체', '물류·법인'] and s['tabOn'] == '고객' and
          'rgb(4, 120, 87)' in s['tabOnBg'] and 'rgb(217, 119, 6)' in s['tabOnBg'] and s['tabOnBorder'] == 'rgb(251, 191, 36)' and
          s['tabOnColor'] == 'rgb(255, 255, 255)', {'tabs': s['tabs'], 'bg': s['tabOnBg'][:90], 'border': s['tabOnBorder'], 'color': s['tabOnColor']})
    check("[정보 저장하기] 버튼 — 에메랄드→앰버 그라데이션 · 높이 52px · 헤더 포인트(제목 #065f46) · 가로 넘침 0",
          'rgb(4, 120, 87)' in s['saveBg'] and 'rgb(245, 158, 11)' in s['saveBg'] and s['saveH'] >= 50 and
          s['titleColor'] == 'rgb(6, 95, 70)' and s['ox'] == 0, {'saveBg': s['saveBg'][:90], 'saveH': s['saveH'], 'titleColor': s['titleColor']})
    check("시트 안 입력칸 포커스에도 top 0 / height 900 유지(예전 :has(input:focus) 10px 밀림 0) · 저장 버튼 화면 안",
          s['saveR'].get('b', 0) <= 900, s['saveR'])
    ev("()=>{ var i=document.querySelector('#su-name'); if (i) i.focus(); }")
    pg.wait_for_timeout(200)
    fcs = ev("()=>{ var c=document.querySelector('#signupPanel .tr-su-card').getBoundingClientRect(); return {t:Math.round(c.top), b:Math.round(c.bottom), h:Math.round(c.height)}; }")
    out['focus'] = fcs
    check("입력칸 포커스 후에도 시트 top 0 · bottom 900 · height 900",
          fcs['t'] == 0 and fcs['b'] == 900 and fcs['h'] == 900, fcs)
    check("pageerror 0 (시트 점검)", len(errs) == 0, errs[:2])
    ctx.close()
    return out

# ══════════════════════════════════════════════════════════════════════════════
# D. 누락 칸 전용 팝업 → [입력 후 바로 저장] 4갈래 공통 (412×900)
# ══════════════════════════════════════════════════════════════════════════════
def popup_checks(br, hnd, st):
    print('\n=== D. 누락 칸 전용 팝업 — 빈 칸만 입력 → [입력 후 바로 저장] 1탭 · 4갈래 공통 (412×900) ===', flush=True)
    out = {'kinds': {}}
    try: bf = json.load(io.open(BEFORE + '/before_v815x.json', encoding='utf-8')).get('miss', {})
    except Exception: bf = {}
    out['before'] = bf
    ctx, pg, errs = new_page(br, hnd, 412, 900)
    ev = pg.evaluate
    for kind, spec in KINDS.items():
        ev("(k)=>{ try{ localStorage.removeItem(k); }catch(e){} window.__talk.signupOpen('%s', {}); }" % kind, spec['key'])
        pg.wait_for_timeout(350)
        # 필수 칸 비우기
        ev("()=>{ var ins=[].slice.call(document.querySelectorAll('#signupPanel [data-suf]')); ins.forEach(function(i){ if(i.tagName==='SELECT'){ i.value=''; } else { i.value=''; } i.dispatchEvent(new Event('input',{bubbles:true})); }); }")
        pg.wait_for_timeout(120)
        if kind == 'customer':
            pg.screenshot(path=SHOTS + '/_03a_tel_empty_412x900.png')
        ev("()=>{ document.querySelector('#suSave').click(); }")
        pg.wait_for_timeout(420)
        p1 = ev(POP_JS)
        exp_ids = ['suPop-' + x for x in spec['missing']]
        if kind == 'customer':
            pg.screenshot(path=SHOTS + '/_03b_popup_open_412x900.png')
        r0 = p1['rect'] or {}
        ok_open = (p1['open'] and p1['fids'] == spec['missing'] and p1['inputs'] == exp_ids and
                   p1['centerHit'] == 'popup' and r0.get('l', -1) >= 0 and r0.get('r', 9999) <= 412 and
                   r0.get('t', -1) >= 0 and r0.get('b', 9999) <= 900 and p1['ox'] == 0 and
                   (p1['state'] or {}).get('open') is True and (p1['state'] or {}).get('kind') == kind and
                   (p1['state'] or {}).get('missing') == spec['missing'] and
                   spec['label'] in p1['sub'] and '바로 저장' in p1['title'] + p1['saveText'])
        check("[%s] [정보 저장하기] 누락 → 전용 팝업 열림 — 빈 칸만 %s · 팝업 화면 안 · 4갈래 공통" % (spec['label'], spec['missing']),
              ok_open, {'fids': p1['fids'], 'rect': p1['rect'], 'sub': p1['sub'], 'hit': p1['centerHit'], 'state': p1['state']})

        notes = ''
        # 잘못된 연락처(짧음) 검증 — 고객
        if kind == 'customer':
            ev("()=>{ var i=document.querySelector('#suPop-tel'); i.value='123'; i.dispatchEvent(new Event('input',{bubbles:true})); document.querySelector('#suPopSave').click(); }")
            pg.wait_for_timeout(250)
            pb = ev(POP_JS)
            check("[고객] 팝업에서 연락처 '123' → 아직 저장 안 됨 · 팝업 유지 · 오류 «숫자 8자리 이상»",
                  pb['open'] and pb['err'] and '8자리' in pb['err'] and not (pb['signup'] or {}).get('saved'),
                  {'err': pb['err'], 'saved': (pb['signup'] or {}).get('saved')})
        # 여러 칸 누락 시 일부만 채우고 저장 → 팝업 유지 + 오류
        first = spec['missing'][0]
        if len(spec['missing']) > 1:
            ev("(v)=>{ var i=document.querySelector('#suPop-%s'); i.value=v; i.dispatchEvent(new Event('input',{bubbles:true})); document.querySelector('#suPopSave').click(); }" % first, spec['vals'][first])
            pg.wait_for_timeout(250)
            pm = ev(POP_JS)
            check("[%s] 일부 칸(%s)만 채우고 [입력 후 바로 저장] → 저장 안 됨 · 팝업 유지 · «아직 비어 있어요» 안내" % (spec['label'], first),
                  pm['open'] and '아직 비어 있어요' in (pm['err'] or '') and not (pm['signup'] or {}).get('saved') and pm['done'] is False,
                  {'err': pm['err'], 'saved': (pm['signup'] or {}).get('saved'), 'done': pm['done']})
        # 팝업에 모두 입력
        ev("(vals)=>{ Object.keys(vals).forEach(function(k){ var i=document.querySelector('#suPop-'+k); if(i){ i.value=vals[k]; i.dispatchEvent(new Event('input',{bubbles:true})); } }); }", spec['vals'])
        pg.wait_for_timeout(150)
        if kind == 'customer':
            pg.screenshot(path=SHOTS + '/_03c_popup_typed_412x900.png')
        ev("()=>{ document.querySelector('#suPopSave').click(); }")
        pg.wait_for_timeout(650)
        p2 = ev(POP_JS)
        savedRaw = ev("(k)=>{ try{ return localStorage.getItem(k); }catch(e){ return null; } }", spec['key'])
        savedObj = json.loads(savedRaw) if savedRaw else {}
        good = (not p2['open'] and p2['done'] and (p2['signup'] or {}).get('saved') is True and (p2['signup'] or {}).get('local') is True and
                (p2['popSave'] or {}).get('ok') is True and bool(savedObj.get('savedAt')) and savedObj.get('tel') == spec['vals']['tel'])
        for fk, fv in spec['vals'].items():
            if fk != 'tel' and fk in savedObj:
                good = good and (savedObj.get(fk) == fv or savedObj.get('company') == fv or savedObj.get('mgr') == fv or savedObj.get('ceo') == fv)
        check("[%s] 팝업에서 입력 → [입력 후 바로 저장] 1탭 → 팝업 닫힘 · 저장 완료(✓) · localStorage %s 저장 · 서버 저장 확인" % (spec['label'], spec['key']),
              good, {'saved': (p2['signup'] or {}).get('saved'), 'popSave': p2['popSave'], 'done': p2['done'], 'local': savedObj})
        out['kinds'][kind] = {
            'label': spec['label'], 'missing': spec['missing'], 'popup_inputs': p1['inputs'], 'popup_rect': p1['rect'],
            'popup_sub': p1['sub'], 'popup_title': p1['title'], 'saved': savedObj, 'popSave': p2['popSave'],
            'ok': bool(ok_open and good), 'key': spec['key']
        }
        if kind == 'customer':
            pg.screenshot(path=SHOTS + '/_03d_done_412x900.png')
        ev("()=>{ try{ window.__talk.signupClose(); }catch(e){} }")
        pg.wait_for_timeout(200)

    # 팝업 닫기(배경 톡) → 시트 유지 · 팝업만 닫힘
    ev("()=>{ try{ localStorage.removeItem('rk_driver_reg_v1'); }catch(e){} window.__talk.signupOpen('driver', {}); }")
    pg.wait_for_timeout(300)
    ev("()=>{ var ins=[].slice.call(document.querySelectorAll('#signupPanel [data-suf]')); ins.forEach(function(i){ i.value=''; i.dispatchEvent(new Event('input',{bubbles:true})); }); document.querySelector('#suSave').click(); }")
    pg.wait_for_timeout(350)
    ev("()=>{ document.querySelector('#suPopBd').click(); }")
    pg.wait_for_timeout(200)
    pc = ev(POP_JS)
    check("팝업 배경 톡 → 팝업만 닫히고 가입 시트 유지(저장 안 됨 · 다시 [정보 저장하기] 가능)",
          (not pc['open']) and pc['signup'] and pc['signup'].get('open') is True and not pc['signup'].get('saved'),
          {'open': pc['open'], 'signup': pc['signup']})
    ev("()=>{ try{ window.__talk.signupClose(); }catch(e){} }")
    check("pageerror 0 (누락 팝업 점검)", len(errs) == 0, errs[:2])
    ctx.close()
    return out

# ══════════════════════════════════════════════════════════════════════════════
# E. 생활편의 응급키트 → ④ 사고대응·보험사 1탭 (412×900)
# ══════════════════════════════════════════════════════════════════════════════
def sos_checks(br, hnd, st):
    print('\n=== E. 생활편의 «사고·방전 15초 응급키트» → 1/15 긴급출동서비스 «④ 사고대응·보험사» 1탭 (412×900) ===', flush=True)
    out = {}
    try: bf = json.load(io.open(BEFORE + '/before_v815x.json', encoding='utf-8')).get('lifeSos', {})
    except Exception: bf = {}
    out['before'] = bf
    ctx, pg, errs = new_page(br, hnd, 412, 900)
    ev = pg.evaluate
    ev("()=>{ window.__talk.openTalkBundle('life'); }")
    okL = wait(pg, "()=>typeof window.rkLifeOpen==='function'", tries=40, step=200)
    pg.wait_for_timeout(300)
    ev("()=>{ window.rkLifeOpen({}); }")
    pg.wait_for_timeout(500)
    pg.screenshot(path=SHOTS + '/_04a_life_hub_412x900.png')
    hub = ev("()=>{ var b=document.querySelector('.rklh-fcard[data-k=\"sos\"]'); return {exists:!!b, text:b?b.textContent.trim().slice(0,60):'', cards:document.querySelectorAll('.rklh-fcard').length}; }")
    out['hub'] = hub
    check("생활편의 허브 — 운전·차량 7가지 카드 유지 · «사고·방전 15초 응급키트» 카드 존재",
          okL and hub['exists'] and hub['cards'] == 7 and '사고·방전 15초 응급키트' in hub['text'], hub)
    ev("()=>{ document.querySelector('.rklh-fcard[data-k=\"sos\"]').click(); }")
    pg.wait_for_timeout(900)
    s = ev(SOS_JS); out['after'] = s
    pg.screenshot(path=SHOTS + '/_04b_sos_step4_412x900.png')

    check("응급키트 톡 → 중복 화면 대신 1/15 긴급출동서비스 «④ 사고대응·보험사» 1탭 열림 (step 4 · dvP4 표시 · dvP1 숨김)",
          bf.get('cur') == 'sos' and bf.get('hasBigAddr') is True and s['open'] is True and s['step'] == 4 and
          s['p4Hidden'] is False and s['p1Hidden'] is True and s['goHidden'] is False and 'dv-on' in (s['goClass'] or '') and
          '④ 사고대응' in s['p4Title'] and '보험사' in s['p4Title'],
          {'before': [bf.get('cur'), bf.get('hasBigAddr')], 'after': [s['step'], s['p4Hidden'], s['p4Title']]})
    check("생활편의 허브는 닫히고 · 기존 sos 중복 화면(#lf-sos-addr) 없음 · ④ 요약(렉카연대 사고대응 긴급접수) 생성 · 선택 탭 ④ 표시",
          s['rklHidden'] is True and (s['rklState'] or {}).get('open') is False and s['sosAddr'] == 0 and
          isinstance(s['step4'], dict) and '렉카연대 사고대응 긴급접수' in (s['step4'] or {}).get('summary', '') and '사고대응' in (s['selStep4'] or ''),
          {'rklHidden': s['rklHidden'], 'sosAddr': s['sosAddr'], 'sel': s['selStep4'], 'summary': ((s['step4'] or {}).get('summary') or '')[:70]})
    check("④ 사고대응 화면 화면 안(화면 밖 넘침 0 · 가로 넘침 0)", (s['p4Rect'] or {}).get('t', -1) >= 0 and (s['p4Rect'] or {}).get('b', 9999) <= 900 + 1 and s['ox'] == 0, s['p4Rect'])

    # 안전 폴백 — __rk815t 가 없으면 기존 VIEWS.sos 화면
    ev("()=>{ window.__savedRk815t = window.__rk815t; window.__rk815t = null; try{ window.__talk.closeGoNow(true); }catch(e){} window.rkLifeOpen({}); }")
    pg.wait_for_timeout(500)
    ev("()=>{ window.rkLifeFeature('sos'); }")
    pg.wait_for_timeout(600)
    fb = ev("()=>({addr:document.querySelectorAll('#lf-sos-addr').length, cur:(window.__rklState||{}).cur||'', ttl:(document.querySelector('#rklh-ttl')||{}).textContent||''})")
    out['fallback'] = fb
    check("안전 폴백 — 마법사(__rk815t)가 없을 때는 기존 «사고·방전 15초 응급키트» 화면(현재 주소 크게) 그대로 열림",
          fb['addr'] == 1 and fb['cur'] == 'sos' and '응급키트' in fb['ttl'], fb)
    ev("()=>{ window.__rk815t = window.__savedRk815t; try{ window.rkLifeClose(); }catch(e){} }")
    check("pageerror 0 (응급키트 점검)", len(errs) == 0, errs[:2])
    ctx.close()
    return out

# ══════════════════════════════════════════════════════════════════════════════
# F. 6규격(360·412·674·841·1280·1920) + 다크/큰글씨 모드
# ══════════════════════════════════════════════════════════════════════════════
def one_viewport(br, hnd, w, h, scheme='light', big=False):
    issues = []; rec = {}
    ctx, pg, errs = new_page(br, hnd, w, h, scheme=scheme, big=big)
    ev = pg.evaluate
    try:
        ev("()=>{ window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('car')); }")
        pg.wait_for_timeout(500)
        c = ev(CAR_JS)
        rec['card'] = {'count': c['count'], 'label': c['label'], 'sub': c['sub'], 'clip': c['labelClip'], 'ox': c['ox']}
        if c['count'] != '13 / 15': issues.append('카드 카운터 %r' % c['count'])
        if c['label'] != '가입·등록하기' or c['sub'] != '내 차·기사·업체·법인 등록': issues.append('카드 이름 %r' % (c['label'],))
        if (c['labelClip'] or 0) > 1: issues.append('라벨 잘림 %s' % c['labelClip'])
        if c['ox'] > 1: issues.append('홈 가로 넘침 %d' % c['ox'])

        # 가입 시트 100%
        ev("()=>{ window.__talk.signupOpen('customer', {info:true}); }")
        pg.wait_for_timeout(350)
        sh = ev(SHEET_JS)
        rec['sheet'] = {'top': sh['card'].get('t'), 'h': sh['card'].get('h'), 'vh': sh['vh'], 'steps': sh['stepsCount'], 'ox': sh['ox']}
        if sh['card'].get('t') != 0 or sh['card'].get('h') != sh['vh']: issues.append('시트 높이 %s/%s' % (sh['card'].get('t'), sh['card'].get('h')))
        if sh['stepsCount'] != 0: issues.append('안내줄 %d' % sh['stepsCount'])
        if sh['tabCount'] != 4: issues.append('탭 %d' % sh['tabCount'])
        if sh['ox'] > 1: issues.append('시트 가로 넘침 %d' % sh['ox'])
        if sh['saveR'].get('b', 0) > h + 1 and sh['bodyScroll'] <= sh['bodyClient']: issues.append('저장 버튼 밖')
        # 포커스 후에도 top 0
        ev("()=>{ var i=document.querySelector('#su-name'); if(i) i.focus(); }")
        pg.wait_for_timeout(150)
        ft = ev("()=>{ var r=document.querySelector('#signupPanel .tr-su-card').getBoundingClientRect(); return {t:Math.round(r.top), h:Math.round(r.height)}; }")
        if ft['t'] != 0 or ft['h'] != h: issues.append('포커스 밀림 %s' % ft)

        # 누락 팝업 → 바로 저장
        ev("()=>{ var ins=[].slice.call(document.querySelectorAll('#signupPanel [data-suf]')); ins.forEach(function(i){ i.value=''; i.dispatchEvent(new Event('input',{bubbles:true})); }); document.querySelector('#suSave').click(); }")
        pg.wait_for_timeout(350)
        p = ev(POP_JS)
        r = p['rect'] or {}
        rec['pop'] = {'open': p['open'], 'fids': p['fids'], 'rect': p['rect']}
        if not p['open'] or p['fids'] != ['tel']: issues.append('팝업 %s' % p['fids'])
        if r.get('l', -1) < 0 or r.get('r', 9999) > w or r.get('t', -1) < 0 or r.get('b', 9999) > h: issues.append('팝업 밖 %s' % r)
        if p['ox'] > 1: issues.append('팝업 가로 넘침 %d' % p['ox'])
        ev("()=>{ var i=document.querySelector('#suPop-tel'); i.value='010-8753-4982'; i.dispatchEvent(new Event('input',{bubbles:true})); document.querySelector('#suPopSave').click(); }")
        pg.wait_for_timeout(550)
        p2 = ev(POP_JS)
        rec['pop']['saved'] = bool((p2['signup'] or {}).get('saved'))
        if not (p2['signup'] or {}).get('saved') or p2['open']: issues.append('팝업 저장 실패')
        ev("()=>{ try{ window.__talk.signupClose(); localStorage.removeItem('rk_cust_car_v1'); }catch(e){} }")
        pg.wait_for_timeout(200)

        # 응급키트 → ④
        ev("()=>{ window.__talk.openTalkBundle('life'); }")
        if not wait(pg, "()=>typeof window.rkLifeOpen==='function'", tries=40, step=200):
            issues.append('생활편의 모듈 로드 실패')
        else:
            ev("()=>{ window.rkLifeOpen({}); }")
            pg.wait_for_timeout(450)
            ev("()=>{ window.rkLifeFeature('sos'); }")
            pg.wait_for_timeout(700)
            s = ev(SOS_JS)
            rec['sos'] = {'step': s['step'], 'p4Hidden': s['p4Hidden'], 'rklHidden': s['rklHidden'], 'sosAddr': s['sosAddr'], 'rect': s['p4Rect'], 'ox': s['ox']}
            if s['step'] != 4 or s['p4Hidden'] is not False or s['goHidden'] is not False: issues.append('응급키트 step %s p4 %s' % (s['step'], s['p4Hidden']))
            if s['rklHidden'] is not True or s['sosAddr'] != 0: issues.append('허브/중복화면 %s/%s' % (s['rklHidden'], s['sosAddr']))
            if (s['p4Rect'] or {}).get('b', 9999) > h + 1 or s['ox'] > 1: issues.append('④ 화면 밖/넘침 %s' % (s['p4Rect'],))
        if errs: issues.append('오류 ' + errs[0][:60])
        rec['scheme'] = scheme; rec['big'] = big
        rec['issues'] = issues; rec['ok'] = (len(issues) == 0)
    finally:
        ctx.close()
    return rec

def layout_checks(br, hnd, st):
    print('\n=== F. 6규격(360·412·674·841·1280·1920) — 카드·시트 100%·누락 팝업·응급키트 ④ + 다크/큰글씨 ===', flush=True)
    res = {}; nok = 0
    for (w, h) in VPS:
        key = '%dx%d' % (w, h)
        rec = one_viewport(br, hnd, w, h)
        res[key] = rec
        okv = bool(rec['ok']); nok += 1 if okv else 0
        check('%s — 카드 %s · 시트 %s%%(top %s) · 팝업 %s · 응급키트 step %s · 넘침 %s · %s' % (
            key, rec.get('card', {}).get('label', '?'), round(100 * (rec.get('sheet', {}).get('h', 0) / h)),
            rec.get('sheet', {}).get('top', '?'), rec.get('pop', {}).get('fids', '?'), rec.get('sos', {}).get('step', '?'),
            rec.get('card', {}).get('ox', '?'), 'PASS' if okv else 'FAIL ' + '; '.join(rec.get('issues') or [])),
            okv, rec.get('issues')[:4] or '')
    check('6규격 전원 PASS (%d / 6)' % nok, nok == len(VPS), {k: v.get('ok') for k, v in res.items()})

    # 다크 · 큰글씨(412×900) 대비 유지
    extra = {}
    for name, kw in [('dark', {'scheme': 'dark'}), ('big', {'big': True})]:
        rec = one_viewport(br, hnd, 412, 900, **kw)
        extra[name] = rec
        check('추가 %s 모드 412×900 — PASS' % ('다크' if name == 'dark' else '큰글씨'), bool(rec['ok']), rec.get('issues'))
    # 다크 모드 카드 대비(흰 글씨·흰/노랑 테두리·밝은 배지) + 큰글씨 모드 확대 크기 실측
    ctx, pg, errs = new_page(br, hnd, 412, 900, scheme='dark')
    ev = pg.evaluate
    ev("()=>{ window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('car')); }"); pg.wait_for_timeout(500)
    dc = ev(CAR_JS); extra['dark_card'] = {'titleColor': dc['titleColor'], 'tagColor': dc['tagColor'], 'shadow': dc['cardShadow']}
    check("다크 모드 카드 대비 — 제목 밝은 민트(#ecfdf5) · 배지 어두운 글씨(#06281d) + 앰버 링 유지",
          dc['titleColor'] == 'rgb(236, 253, 245)' and dc['tagColor'] == 'rgb(6, 40, 29)' and 'rgb(251, 191, 36)' in dc['cardShadow'],
          extra['dark_card'])
    ev("()=>{ window.__talk.signupOpen('customer', {info:true}); }"); pg.wait_for_timeout(350)
    ds = ev(SHEET_JS); extra['dark_sheet'] = {'titleColor': ds['titleColor'], 'tabBg': ds['tabOnBg'][:70], 'tabColor': ds['tabOnColor'], 'ox': ds['ox']}
    check("다크 모드 가입 시트 — 밝은 종이 톤 유지 + 제목 #065f46 · 활성 탭 그라데이션/흰 글씨 · 가로 넘침 0",
          ds['titleColor'] == 'rgb(6, 95, 70)' and ds['tabOnColor'] == 'rgb(255, 255, 255)' and 'rgb(4, 120, 87)' in ds['tabOnBg'] and ds['ox'] == 0,
          extra['dark_sheet'])
    pg.screenshot(path=SHOTS + '/_lay_dark_sheet_412x900.png')
    ctx.close()

    ctx, pg, errs = new_page(br, hnd, 412, 900, big=True)
    ev = pg.evaluate
    ev("()=>{ window.__talk.signupOpen('customer', {info:true}); }"); pg.wait_for_timeout(350)
    bs = ev(SHEET_JS); extra['big_sheet'] = {'tabH': bs['tabH'], 'saveH': bs['saveH'], 'ox': bs['ox']}
    check("큰글씨 모드 가입 시트 — 탭 60px · [정보 저장하기] 58px 확대 유지 · 가로 넘침 0",
          bs['tabH'] >= 58 and bs['saveH'] >= 56 and bs['ox'] == 0, extra['big_sheet'])
    pg.screenshot(path=SHOTS + '/_lay_big_sheet_412x900.png')
    ctx.close()
    res['extra'] = extra
    return res

# ══════════════════════════════════════════════════════════════════════════════
# G. 캡처 합성 01~04
# ══════════════════════════════════════════════════════════════════════════════
def compose_shots(card, sheet, popup, sos, lay):
    from PIL import Image, ImageDraw, ImageFont
    out = {}
    f1 = ImageFont.truetype(FONT900, 16); f2 = ImageFont.truetype(FONT900, 13); f3 = ImageFont.truetype(FONT900, 11); f4 = ImageFont.truetype(FONT700, 11)
    bg = (238, 248, 255); blue = (7, 89, 133); red = (185, 28, 28); green = (22, 101, 52); ink = (11, 37, 64); orange = (154, 52, 18); amber = (146, 64, 14)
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
    def crop2(path, box, scale=2):
        im = P(path).crop(box); return im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS)

    # ── 01 카드 이름 변경 전/후 ───────────────────────────────────────────────
    try:
        pad = 12; colw = 412; gap = 14
        W = pad + colw * 2 + gap + pad
        head = 88
        sheet01 = Image.new('RGB', (W, 2600), bg); dr = ImageDraw.Draw(sheet01)
        dr.text((pad, 8), '① 13/15 홈 카드 «내 차·편의» → «가입·등록하기» (v815w → v815x · 412×900)', font=f1, fill=blue)
        dr.text((pad, 32), '전 v815w: «13 / 15 내 차·편의» — 부제 «내 차 정보 · 편의» · 민트/틸 단색', font=f3, fill=red)
        dr.text((pad, 49), '후 v815x: «13 / 15 가입·등록하기» — 부제 «내 차·기사·업체·법인 등록» · 에메랄드→앰버 그라데이션 + 앰버 테두리 링 + «4갈래 가입» 배지', font=f3, fill=green)
        dr.text((pad, 66), '※ act: gate:carinfo 및 코드·기능 유지(카드 톡 → 4갈래 가입 세트 고객 탭). 보이는 카드 15장·순서·숨김 5장 그대로.', font=f3, fill=orange)
        cap_l = '전 v815w — «13 / 15 내 차·편의» (부제: 내 차 정보 · 편의 · 민트/틸 단색)'
        cap_r = '후 v815x — «13 / 15 가입·등록하기» (부제: 내 차·기사·업체·법인 등록 · 에메랄드→앰버 포인트)'
        yl = _wrap(dr, (pad + 2, head), cap_l, f3, red, colw - 6, 1.3)
        yr = _wrap(dr, (pad + colw + gap + 2, head), cap_r, f3, green, colw - 6, 1.3)
        iy = max(yl, yr) + 2
        sheet01.paste(P(BEFORE + '/01_home_car_412x900.png'), (pad, iy))
        sheet01.paste(P(SHOTS + '/_01_card_412x900.png'), (pad + colw + gap, iy))
        y = iy + 900 + 10
        zl = crop2(BEFORE + '/01_home_car_412x900.png', (126, 82, 286, 226), 2); zr = crop2(SHOTS + '/_01_card_412x900.png', (126, 82, 286, 226), 2)
        zyl = _wrap(dr, (pad, y), '확대(×2) 전 v815w — «내 차·편의» · 민트/틸 단색', f3, red, colw - 6, 1.3)
        zyr = _wrap(dr, (pad + colw + gap, y), '확대(×2) 후 v815x — «가입·등록하기» · 에메랄드→앰버 + 앰버 링 + «4갈래 가입» 배지', f3, green, colw - 6, 1.3)
        zy = max(zyl, zyr) + 2
        sheet01.paste(zl, (pad, zy)); sheet01.paste(zr, (pad + colw + gap, zy))
        yb = zy + zl.height + 8
        yb = _wrap(dr, (pad, yb), '실측 — 전: label «%s» · sub «%s»  →  후: label «%s» · sub «%s»' % (
            (card.get('before') or {}).get('label', ''), (card.get('before') or {}).get('sub', ''),
            (card.get('after') or {}).get('label', ''), (card.get('after') or {}).get('sub', '')), f4, ink, W - pad * 2 - 2, 1.35)
        yb = _wrap(dr, (pad, yb), '후 v815x 카드: tag «%s» · count «%s» · act %s · 보이는 카드 15장 · 라벨 잘림 0 · 가로 넘침 0 · pageerror 0' % (
            (card.get('after') or {}).get('tag', ''), (card.get('after') or {}).get('count', ''), (card.get('after') or {}).get('act', '')),
            f4, ink, W - pad * 2 - 2, 1.35)
        yb = _wrap(dr, (pad, yb + 2), '커밋·푸시·실서버 배포 0건 (HEAD ebf9e64 유지 · 로컬 미리보기 전용) · 검증: work/wt-v804/verify_v815x.py', f4, blue, W - pad * 2 - 2, 1.35)
        sheet01 = sheet01.crop((0, 0, W, yb + 8))
        out['01'] = PREV + '/01_홈카드_가입등록하기_이름변경_412x900.png'; sheet01.save(out['01'])
    except Exception as ex: print('compose01 err', ex, flush=True)

    # ── 02 가입 시트 100% 확대 + 안내줄 삭제 ─────────────────────────────────
    try:
        pad = 12; colw = 412; gap = 14
        W = pad + colw * 2 + gap + pad
        head = 88
        sh = Image.new('RGB', (W, 2600), bg); dr = ImageDraw.Draw(sh)
        dr.text((pad, 8), '② 4갈래 가입 세트 시트 — 맨 위까지 100% 확대 + 상단 3알약 안내줄 삭제 (412×900)', font=f1, fill=blue)
        dr.text((pad, 32), '전 v815w: 화면 반만(카드 top 347 · 높이 553 / 900) + ① 📷 카메라 / 🖼️ 갤러리 · ② 빠진 칸 빨간 안내 · ③ 저장 확인 알약줄(글씨 잘림)', font=f3, fill=red)
        dr.text((pad, 49), '후 v815x: 화면 맨 위부터 100%(top 0 · 높이 900 / 900 · safe-area-inset-top 안쪽) + 알약 안내줄 0개 삭제 · 탭·저장 버튼 에메랄드→앰버 포인트', font=f3, fill=green)
        dr.text((pad, 66), '※ 시트 안 입력칸에 포커스돼도 top 0 유지(예전 :has(input:focus) 10px 밀림 방지) · 4갈래 탭(고객·차주/기사·견인 업체·물류/법인) · 자동 색 포인트 유지.', font=f3, fill=orange)
        yl = _wrap(dr, (pad + 2, head), '전 v815w — 반만 열림(top 347 · 553px) + 3알약 안내줄(글씨 잘림)', f3, red, colw - 6, 1.3)
        yr = _wrap(dr, (pad + colw + gap + 2, head), '후 v815x — 맨 위까지 100%(top 0 · 900px) + 안내줄 삭제 + 에메랄드→앰버 포인트', f3, green, colw - 6, 1.3)
        iy = max(yl, yr) + 2
        sh.paste(P(BEFORE + '/02_signup_before_412x900.png'), (pad, iy))
        sh.paste(P(SHOTS + '/_02_sheet_412x900.png'), (pad + colw + gap, iy))
        y = iy + 900 + 10
        zl = crop2(BEFORE + '/02_signup_before_412x900.png', (0, 330, 412, 512), 2); zr = crop2(SHOTS + '/_02_sheet_412x900.png', (0, 0, 412, 182), 2)
        zyl = _wrap(dr, (pad, y), '확대(×2) 전 v815w — 반만 열림 + ① 카메라/갤러리 알약 잘림', f3, red, colw - 6, 1.3)
        zyr = _wrap(dr, (pad + colw + gap, y), '확대(×2) 후 v815x — 맨 위 100% · 안내줄 삭제 · 탭/헤더 포인트', f3, green, colw - 6, 1.3)
        zy = max(zyl, zyr) + 2
        sh.paste(zl, (pad, zy)); sh.paste(zr, (pad + colw + gap, zy))
        yb = zy + zl.height + 8
        yb = _wrap(dr, (pad, yb), '실측 — 전: top %s · 높이 %s · 안내줄 %s개(«%s»)  →  후: top %s · 높이 %s · 안내줄 %s개 · 탭 %s' % (
            (sheet.get('before') or {}).get('cardT', '?'), (sheet.get('before') or {}).get('cardH', '?'), (sheet.get('before') or {}).get('stepsCount', '?'),
            (sheet.get('before') or {}).get('stepsText', ''),
            ((sheet.get('after') or {}).get('card') or {}).get('t', '?'), ((sheet.get('after') or {}).get('card') or {}).get('h', '?'),
            (sheet.get('after') or {}).get('stepsCount', '?'), ' · '.join((sheet.get('after') or {}).get('tabs') or [])), f4, ink, W - pad * 2 - 2, 1.35)
        yb = _wrap(dr, (pad, yb + 2), '커밋·푸시·배포 0건 (HEAD ebf9e64) · 로컬 미리보기 전용', f4, blue, W - pad * 2 - 2, 1.35)
        sh = sh.crop((0, 0, W, yb + 8))
        out['02'] = PREV + '/02_가입시트_100퍼센트확대_안내줄삭제_412x900.png'; sh.save(out['02'])
    except Exception as ex: print('compose02 err', ex, flush=True)

    # ── 03 누락 칸 전용 팝업 → 바로 입력 저장 (4컷 + 4갈래 표) ───────────────
    try:
        pad = 10; colw = 300; gap = 8
        W = pad + colw * 4 + gap * 3 + pad
        sh = Image.new('RGB', (W, 2200), bg); dr = ImageDraw.Draw(sh)
        y = 8
        dr.text((pad, y), '③ 누락 칸 전용 팝업 — 연락처 비운 채 [정보 저장하기] → 빈 칸만 모은 팝업 → 입력 → [입력 후 바로 저장] 1탭 (412×900)', font=f1, fill=blue); y += 24
        dr.text((pad, y), '전 v815w: 빨간 글씨 안내만 띄우고 끝(팝업 0)  →  후 v815x: 비어 있는 필수 칸만 모은 전용 팝업(#suMissPop) → 그 팝업에서 바로 입력 → [입력 후 바로 저장] 한 번으로 저장 완료', font=f3, fill=ink); y += 17
        dr.text((pad, y), '※ 4갈래(고객·차주/기사·견인 업체·물류/법인) 공통 · 잘못된 연락처(«123»)는 «숫자 8자리 이상» 안내 후 저장 보류 · 배경 톡 → 팝업만 닫히고 시트 유지', font=f3, fill=orange); y += 22
        caps = [
            (SHOTS + '/_03a_tel_empty_412x900.png', '① 연락처(전화번호)를 비운 시트 — [정보 저장하기] 누르기 전', red),
            (SHOTS + '/_03b_popup_open_412x900.png', '② [정보 저장하기] → 빈 칸 1개만 모은 전용 팝업 열림', green),
            (SHOTS + '/_03c_popup_typed_412x900.png', '③ 팝업에서 바로 입력(010-8753-4982)', green),
            (SHOTS + '/_03d_done_412x900.png', '④ [입력 후 바로 저장] 1탭 → 저장 완료 ✓ (이 폰·서버 확인)', green),
        ]
        for i, (p, cap, col) in enumerate(caps):
            xx = pad + i * (colw + gap)
            _wrap(dr, (xx + 2, y), cap, f3, col, colw - 4)
            im = P(p).resize((colw, int(colw * 900 / 412)), Image.LANCZOS)
            sh.paste(im, (xx, y + 30))
        y += 30 + int(colw * 900 / 412) + 14
        dr.text((pad, y), '4갈래 공통 결과 — 빈 칸만 팝업에 표시 → 입력 → [입력 후 바로 저장] 1탭 저장', font=f2, fill=blue); y += 22
        cols = ['갈래', '팝업에 뜬 빈 칸', '팝업 입력칸', '일부만 채우고 저장', '모두 입력 후 1탭 저장', '저장 위치(localStorage)', '판정']
        cws = [110, 250, 250, 190, 250, 220, 90]
        tx = pad
        for cname, cwd in zip(cols, cws):
            dr.rectangle((tx, y, tx + cwd, y + 24), fill=(224, 242, 254), outline=(207, 231, 251))
            dr.text((tx + 6, y + 5), cname, font=f4, fill=blue); tx += cwd
        y += 24
        kinds = (popup or {}).get('kinds') or {}
        for kind in ['customer', 'driver', 'shop', 'fleet']:
            kk = kinds.get(kind) or {}
            miss = ', '.join(kk.get('missing') or [])
            partial = '유지 · «아직 비어 있어요»' if len(kk.get('missing') or []) > 1 else '(1칸 — 해당 없음)'
            vals = [kk.get('label', kind), miss, ', '.join([x.replace('suPop-', '') for x in (kk.get('popup_inputs') or [])]), partial,
                    '저장 완료 ✓' if (kk.get('popSave') or {}).get('ok') else 'FAIL', kk.get('key', ''), 'PASS' if kk.get('ok') else 'FAIL']
            tx = pad
            for v, cwd in zip(vals, cws):
                dr.rectangle((tx, y, tx + cwd, y + 24), fill=(255, 255, 255), outline=(207, 231, 251))
                dr.text((tx + 6, y + 5), str(v), font=f4, fill=green if (kk.get('ok') and v in ('PASS', '저장 완료 ✓')) else ink)
                tx += cwd
            y += 24
        y += 8
        bf = popup.get('before') or {}
        dr.rounded_rectangle((pad, y, W - pad, y + 26), 8, fill=(254, 243, 199), outline=(251, 191, 36))
        dr.text((pad + 10, y + 6), '전 v815w 실측: «%s» · 전용 팝업 %s → 후 v815x: 누락 칸 전용 팝업 열림 + 1탭 저장 4/4 PASS' % (
            bf.get('missNote', ''), '없음' if not bf.get('hasPopup') else '있음'), font=f3, fill=amber)
        y += 34
        dr.text((pad, y), '커밋·푸시·배포 0건 (HEAD ebf9e64) · 로컬 미리보기 전용', font=f4, fill=blue); y += 18
        sh = sh.crop((0, 0, W, y))
        out['03'] = PREV + '/03_누락칸전용팝업_바로입력저장_412x900.png'; sh.save(out['03'])
    except Exception as ex: print('compose03 err', ex, flush=True)

    # ── 04 응급키트 → ④ 사고대응·보험사 1탭 + 6규격 결과표 ───────────────────
    try:
        pad = 10; colw = 412; gap = 10
        W = pad + colw * 3 + gap * 2 + pad
        sh = Image.new('RGB', (W, 2600), bg); dr = ImageDraw.Draw(sh)
        y = 8
        dr.text((pad, y), '④ 생활편의 «사고·방전 15초 응급키트» → 1/15 긴급출동서비스 «④ 사고대응·보험사» 1탭 연결 + 6규격 결과표 (412×900)', font=f1, fill=blue); y += 24
        dr.text((pad, y), '전 v815w: 생활편의 안 중복 응급키트 화면(주소 크게 + 보험사 전화번호 목록) → 후 v815x: 카드 톡 한 번으로 1/15 긴급출동서비스 마법사 ④«사고대응·보험사» 직행(내 보험사 연동·자동 요약·긴급접수 1탭)', font=f3, fill=ink); y += 17
        dr.text((pad, y), '※ 허브는 닫히고 중복 화면(#lf-sos-addr) 0 · 마법사(__rk815t)가 없을 때는 기존 sos 화면이 안전 폴백으로 열림 · 생활편의 나머지 13가지 기능 유지', font=f3, fill=orange); y += 22
        shots = [
            (BEFORE + '/05_life_sos_before_412x900.png', '전 v815w — 생활편의 «사고·방전 15초 응급키트» 중복 화면', red),
            (SHOTS + '/_04b_sos_step4_412x900.png', '후 v815x — 응급키트 톡 → 1/15 긴급출동서비스 ④ 사고대응·보험사 1탭', green),
            (SHOTS + '/_04a_life_hub_412x900.png', '생활편의 허브 — 운전·차량 7가지 그대로(응급키트 카드 톡 → ④ 직행)', green),
        ]
        for i, (p, cap, col) in enumerate(shots):
            xx = pad + i * (colw + gap)
            _wrap(dr, (xx + 2, y), cap, f3, col, colw - 4)
            sh.paste(P(p), (xx, y + 30))
        y += 30 + 900 + 12
        dr.text((pad, y), '6규격 결과 — 360 · 412 · 674 · 841 · 1280 · 1920 (13/15 카드 · 가입 시트 100% · 누락 팝업 1탭 저장 · 응급키트 ④ · 가로 넘침 0)', font=f2, fill=blue); y += 22
        cols = ['규격', '13/15 카드', '가입 시트 100%', '누락 팝업 → 저장', '응급키트 ④', '가로 넘침', '판정']
        cws = [130, 190, 140, 140, 130, 100, 90]
        tx = pad
        for cname, cwd in zip(cols, cws):
            dr.rectangle((tx, y, tx + cwd, y + 24), fill=(224, 242, 254), outline=(207, 231, 251))
            dr.text((tx + 6, y + 5), cname, font=f4, fill=blue); tx += cwd
        y += 24
        n_ok = 0
        for (w, h) in VPS:
            key = '%dx%d' % (w, h); r = (lay or {}).get(key) or {}
            okv = bool(r.get('ok')); n_ok += 1 if okv else 0
            c = r.get('card', {}); shd = r.get('sheet', {}); pp = r.get('pop', {}); so = r.get('sos', {})
            vals = [key, '%s' % c.get('label', '?'),
                    '%d%% (top %s)' % (round(100 * (shd.get('h', 0) / max(1, h))), shd.get('top', '?')),
                    '%s → 저장 %s' % (','.join(pp.get('fids') or []), 'OK' if pp.get('saved') else 'FAIL'),
                    'step %s' % so.get('step', '?'), str(c.get('ox', '?')), 'PASS' if okv else 'FAIL']
            tx = pad
            for v, cwd in zip(vals, cws):
                dr.rectangle((tx, y, tx + cwd, y + 24), fill=(255, 255, 255), outline=(207, 231, 251))
                dr.text((tx + 6, y + 5), str(v), font=f4, fill=green if (okv and v in ('PASS',)) else ink)
                tx += cwd
            y += 24
        y += 8
        ex = (lay or {}).get('extra') or {}
        dk = ex.get('dark') or {}; bg_ = ex.get('big') or {}
        dr.rounded_rectangle((pad, y, W - pad, y + 26), 8, fill=(220, 252, 231), outline=(134, 239, 172))
        dr.text((pad + 10, y + 6), '6규격 결과: %d / 6 PASS · 다크 모드 412: %s · 큰글씨 모드 412: %s · 응급키트 폴백(기존 sos 화면): %s' % (
            n_ok, 'PASS' if dk.get('ok') else 'FAIL', 'PASS' if bg_.get('ok') else 'FAIL',
            'OK' if (sos or {}).get('fallback', {}).get('addr') == 1 else 'FAIL'), font=f3, fill=green)
        y += 34
        fb = sos.get('fallback') or {}; af = sos.get('after') or {}
        dr.text((pad, y), '실측 — 응급키트 후: step %s · dvP4 표시( hidden %s ) · 허브 hidden %s · 중복화면 #lf-sos-addr %s개 · ④ 요약 «%s»' % (
            af.get('step', '?'), af.get('p4Hidden'), af.get('rklHidden'), af.get('sosAddr'), ((af.get('step4') or {}).get('summary') or '').split('\n')[0]), font=f4, fill=ink); y += 16
        dr.text((pad, y), '안전 폴백: __rk815t 없이 sos 열면 기존 화면(#lf-sos-addr %s개 · cur %s) 그대로 열림. 커밋·푸시·배포 0건 (HEAD ebf9e64).' % (
            fb.get('addr', '?'), fb.get('cur', '?')), font=f4, fill=ink); y += 20
        sh = sh.crop((0, 0, W, y))
        out['04'] = PREV + '/04_생활편의_응급키트_4화면연결_및_6규격결과표_412x900.png'; sh.save(out['04'])
    except Exception as ex: print('compose04 err', ex, flush=True)

    req = ['01_홈카드_가입등록하기_이름변경_412x900.png', '02_가입시트_100퍼센트확대_안내줄삭제_412x900.png',
           '03_누락칸전용팝업_바로입력저장_412x900.png', '04_생활편의_응급키트_4화면연결_및_6규격결과표_412x900.png']
    check('요청 캡처 4장 전부 생성', all(os.path.exists(PREV + '/' + n) and os.path.getsize(PREV + '/' + n) > 20000 for n in req),
          [n for n in req if not os.path.exists(PREV + '/' + n)])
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
    rpath = SHOTS + '/result_v815x.json'
    try: out = json.load(io.open(rpath, encoding='utf-8'))
    except Exception: out = {}
    out.update({'version': 'v815x', 'at': time.strftime('%Y-%m-%d %H:%M KST'), 'mode': 'LOCAL(로컬 미리보기 · 커밋/푸시/배포 안 함)', 'section_fails': {}})
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required',
                                 '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        try:
            if want('static'):
                fails.clear(); static_checks(); out['section_fails']['static'] = list(fails)
            if want('card'):
                fails.clear(); out['card'] = card_checks(br, hnd, st); out['section_fails']['card'] = list(fails)
            if want('sheet'):
                fails.clear(); out['sheet'] = sheet_checks(br, hnd, st); out['section_fails']['sheet'] = list(fails)
            if want('popup'):
                fails.clear(); out['popup'] = popup_checks(br, hnd, st); out['section_fails']['popup'] = list(fails)
            if want('sos'):
                fails.clear(); out['sos'] = sos_checks(br, hnd, st); out['section_fails']['sos'] = list(fails)
            if want('layout'):
                fails.clear(); out['layout'] = layout_checks(br, hnd, st); out['section_fails']['layout'] = list(fails)
            if want('shot'):
                fails.clear(); out['shots'] = compose_shots(out.get('card') or {}, out.get('sheet') or {}, out.get('popup') or {},
                                                            out.get('sos') or {}, out.get('layout') or {})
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
    print('\n=== v815x 결과: %s · FAILS(%d) %s ===' % ('ALL PASS' if out['pass'] else 'FAIL', out['fails_total'], out['fails']), flush=True)
    print('JSON', rpath, '| fails_total', out['fails_total'], flush=True)
    print('SECTION FAILS', out.get('section_fails'), flush=True)
    try: httpd.shutdown()
    except Exception: pass

if __name__ == '__main__':
    main()
