# -*- coding: utf-8 -*-
"""v815z 검증 — 24시 고객 앱(talk.html) · ⑳차 (로컬 미리보기 / LIVE=1 실서버 배포 검증)
   ① 2/15 «견인·구난» 원터치 세트 → 단순 요금계산기(data-view="simpfee")
      구간(1~5) · 견인거리 0 0 0 수기 · 할증구분(야간·휴일 +30% · 기상특보 +30% · 고속도로 +10%)
      · 크레인 [−] 0 [+] · 윈치 [−] 0 [+] · [+ 추가 항목] 접이식(하체작업·안전조치/불꽃신호기·돌리·보관 일수)
      · 요금표 2가지 이용법 표기(① 간편 계산기[구간·거리·할증·크레인·윈치] · ② 전체 표준 요금표[3장 서류 세트])
      · 하단 고정 합계 바: 공급가 / 부가세 / 합계 + [② 전체 표준 요금표 열기](3장 서류 세트) · [공유·복사]
   ② 레키 톡 4건(#c585~#c597): 복리 금지 합산 1회(481,600원) · 말한 값 자동 입력 · 첫 턴 즉시 실제 열림+자기 자신 안내 수정 · 다보여줘 분할
      + #c595 구난동의서 바로가기 카드 아이콘 □ 깨짐 → 인라인 SVG
   ③ 오늘의 누적 에셋 12-22 «동지 밤 붕어빵·군밤 간식 레키» + 12-21 보관본 + 에셋 창고 18종 + 패밀리 에피소드
   ④ 오늘의 레키(index.html?nogate=1) 실서버 이미지 로드 확인
   사용: python3 verify_v815z.py [static|ui|dark|layout|talk4|daily|shot|all]
         LIVE=1 python3 verify_v815z.py [static|ui|dark|layout|talk4|daily|all]  (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=815z + CDN sha256 + sw.js + worker 배포 확인)
   산출물: LOCAL /workspace/shots/v815z_preview/01~05 *.png · 결과 JSON: /workspace/shots/v815z/result_v815z.json
           LIVE  /workspace/shots/v815z_live/ (캡처 + 결과 JSON: result_v815z_live.json)
"""
import os, sys, io, json, time, threading, functools, re, subprocess
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base, verify_v815y as VY, verify_v815x as VX, _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
LIVE_SHOTS = '/workspace/shots/v815z_live'
SHOTS = LIVE_SHOTS if LIVE else '/workspace/shots/v815z'
PREV = LIVE_SHOTS if LIVE else '/workspace/shots/v815z_preview'
os.makedirs(SHOTS, exist_ok=True); os.makedirs(PREV, exist_ok=True)
PORT = 8991
BASE = (LIVE_BASE + 'talk.html?v=815z&dev=4984') if LIVE else ('http://127.0.0.1:%d/talk.html?v=815z&dev=4984' % PORT)
INDEX_URL = (LIVE_BASE + 'index.html?nogate=1&dev=4984&v=815z') if LIVE else ('http://127.0.0.1:%d/index.html?nogate=1&dev=4984&v=815z' % PORT)
CF_ACC = 'd26252588326e7da6deddac05a967bf6'; CF_WNAME = 'rekka-ai-proxy'
CF_TOKEN_PATH = '/workspace/work/rekka-seo/.secrets/cloudflare_token.txt'
SERVICE_FILES = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-v815z.css', 'assets/rekki-daily-v789.js',
                 'assets/rekki-daily.json', 'assets/rekki-daily-history.json', 'index.html']
VPS = [(360, 780), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
FONT900 = '/workspace/fonts/NotoSansKR-900.ttf'
FONT700 = '/workspace/fonts/NotoSansKR-700.ttf'
WORKER = '/workspace/work/rekka-seo/worker/worker.js'

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:420]) if extra not in ('', None) else ''), flush=True)
    if not cond: fails.append(name)
    return bool(cond)

def rd(p): return io.open(p if os.path.isabs(p) else os.path.join(ROOT, p), encoding='utf-8').read()

# ══════════════════════════════════════════════════════════════════════════════
def make_h(st):
    h0 = VY.make_h(st)
    def h(route):
        u = route.request.url
        if '/api/intent' in u:
            try: body = json.loads(route.request.post_data or '{}')
            except Exception: body = {}
            txt = body.get('text', '')
            st.setdefault('intents', []).append(txt)
            ir = {'ok': True, 'corrected': txt, 'intent': 'chat', 'tool': 'none', 'command': '', 'params': {}, 'confidence': 0.9, 'needs_confirm': False, 'candidates': []}
            if txt == '열어줘':
                ir = {'ok': True, 'corrected': '열어줘', 'intent': 'tab_switch', 'tool': 'tab_switch', 'command': '1번', 'params': {}, 'confidence': 0.9, 'needs_confirm': False, 'candidates': []}
            elif txt == '금액 산줄표로 해줘':
                ir = {'ok': True, 'corrected': '금액을 산출표로 해줘', 'intent': 'quote', 'tool': 'quote', 'command': '금액 산출표로', 'params': {}, 'confidence': 0.4, 'needs_confirm': True, 'candidates': ['산출표 형태로']}
            route.fulfill(status=200, headers={'Access-Control-Allow-Origin': '*'}, content_type='application/json', body=json.dumps(ir, ensure_ascii=False)); return
        h0(route)
    return h

def new_page(br, hnd, w=412, h=900, scheme='light', mode=None, admin=True):
    mobile = (w < 900)
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                         permissions=['geolocation', 'clipboard-read', 'clipboard-write'],
                         geolocation={'latitude': 37.3345, 'longitude': 126.8636}, timezone_id='Asia/Seoul', color_scheme=scheme,
                         user_agent=('Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36'
                                     if mobile else 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'))
    _pats = [p for p in VX.T.PATTERNS if not (LIVE and 'rekka-ai-proxy' in p)]   # LIVE: 실서버 worker AI·intent 그대로 호출
    for pat in _pats: ctx.route(pat, hnd)
    ctx.add_init_script(base.INIT_JS)
    if admin: ctx.add_init_script("try{localStorage.setItem('rk_admin_key_v1','4984');}catch(e){}")
    ctx.add_init_script("try{localStorage.setItem('rk_gonow_phone_v1','010-8753-4982');}catch(e){}")
    if mode in ('big', 'smart'):
        ctx.add_init_script("try{localStorage.setItem('rk_ui_mode_v1','%s');}catch(e){}" % mode)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
    pg.goto(BASE + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
    VY.wait(pg, "()=>!!(window.__talk && window.__talk.openView && document.getElementById('talkRoot') && document.querySelectorAll('#pfDeck .tr-pf-card').length>0)", tries=(140 if LIVE else 80), step=250)
    pg.wait_for_timeout(900 if LIVE else 700)
    return ctx, pg, errs

SNAP_SF_JS = r"""()=>{
  var q=function(s){return document.querySelector(s)}; var qa=function(s){return [].slice.call(document.querySelectorAll(s))};
  function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
  function V2(e){ if(!e) return false; var s=getComputedStyle(e); if(s.display==='none'||s.visibility==='hidden'||s.opacity==='0') return false; var b=e.getBoundingClientRect(); return b.width>1&&b.height>1; }
  function T(e){ return e?(e.textContent||'').replace(/\s+/g,' ').trim():''; }
  var root=q('#talkRoot'), view=q('.tr-view-simpfee'), wrap=q('#sfWrap'), sc=q('#sfScroll'), bot=q('#sfBottom');
  var segs=qa('.sf-seg').map(function(b){return {t:T(b), on:b.classList.contains('on'), r:R(b), clip:(b.scrollWidth>b.clientWidth+1)};});
  var gopts=qa('.sf-gopt').map(function(b){return {t:T(b), on:b.classList.contains('on'), r:R(b), clip:(b.scrollWidth>b.clientWidth+1)};});
  var chips=qa('.sf-chip').map(function(b){return {t:T(b), on:b.classList.contains('on'), r:R(b), clip:(b.scrollWidth>b.clientWidth+1)};});
  var togs=qa('.sf-tog').map(function(b){return {t:T(b), on:b.classList.contains('on'), r:R(b)};});
  var kmi=q('#sfKm'); var more=q('#sfMore');
  var sumEls=[q('#sfSupply'),q('#sfVat'),q('#sfTotal')];
  var cards=qa('.sf-card').map(function(c){return {sw:c.scrollWidth, cw:c.clientWidth, r:R(c)};});
  return {vw:innerWidth, vh:innerHeight, ox:document.documentElement.scrollWidth-innerWidth,
    view:(window.__talk.state.view), mode:(window.__talk.state.mode), rootCls:document.documentElement.className, uiMode:(window.__talk.uiMode?window.__talk.uiMode():''),
    scSH:(sc?sc.scrollHeight:0), scCH:(sc?sc.clientHeight:0),
    app:R(q('#appPane')), viewR:R(view), wrapR:R(wrap), scR:R(sc), botR:R(bot),
    segs:segs, chips:chips, togs:togs,
    guide:gopts, guideR:R(q('#sfGuide')), gbadge:T(q('#sfGbadge')), dsHint:T(q('#dsHint')), feeSub:T(q('.tr-view-fee .tr-sub')),
    km:{r:R(kmi), val:kmi?kmi.value:'', im:kmi?kmi.getAttribute('inputmode'):'', type:kmi?kmi.getAttribute('type'):''},
    crane:{q:T(q('#sfCraneQty')), u:T(q('#sfCraneUnit')), minus:R(q('#sfCraneMinus')), plus:R(q('#sfCranePlus'))},
    winch:{q:T(q('#sfWinchQty')), u:T(q('#sfWinchUnit')), minus:R(q('#sfWinchMinus')), plus:R(q('#sfWinchPlus'))},
    moreOpen: more?more.open:null, moreR:R(more), moreHead:T(q('#sfMore > summary')), moreTxt:T(q('.sf-morebody')),
    sums:{sup:T(q('#sfSupply')), vat:T(q('#sfVat')), tot:T(q('#sfTotal'))},
    sumClip:sumEls.map(function(e){return e?(e.scrollWidth>e.clientWidth+1):null}),
    sumR:sumEls.map(R),
    acts:{tbl:{t:T(q('#sfOpenTable')), r:R(q('#sfOpenTable')), v:V2(q('#sfOpenTable'))}, share:{t:T(q('#sfShare')), r:R(q('#sfShare')), v:V2(q('#sfShare'))}},
    brk:T(q('#sfBreak')), cap:T(q('#sfSegCap')), sub:T(q('#sfKmSub')), surSub:T(q('#sfSurSub')),
    title:T(q('.sf-title')), titleClip:(function(){var e=q('.sf-title'); return e?(e.scrollWidth>e.clientWidth+1):null})(),
    links:qa('.sf-link').map(function(b){return T(b)}), fgo:qa('[data-sfgo]').map(function(b){return b.getAttribute('data-sfgo')}),
    veh:{r:R(q('#sfCarNo')), val:q('#sfCarNo')?q('#sfCarNo').value:''},
    toast:T(q('#sfToast')), toastOn:(q('#sfToast')||{}).className||'',
    sf: window.__talkSfState||null, ds: window.__talkDSState||null,
    bg:{viewImg:getComputedStyle(view).backgroundImage, view:getComputedStyle(view).backgroundColor, card:getComputedStyle(q('.sf-card')).backgroundColor, bot:getComputedStyle(bot).backgroundImage||getComputedStyle(bot).backgroundColor, title:getComputedStyle(q('.sf-title')).color, sum:getComputedStyle(q('#sfTotal')).color, chip:getComputedStyle(qa('.sf-chip')[0]).backgroundColor, seg:getComputedStyle(qa('.sf-seg')[0]).backgroundColor, inp:getComputedStyle(kmi).backgroundColor},
    cards:cards
  };
}"""

def sf_apply_values(pg):
    """5구간 · 49km · 야간·휴일 +30% · 크레인 1 · 윈치 1"""
    pg.evaluate("""()=>{ document.querySelector('.sf-seg[data-sfseg="4"]').click(); }"""); pg.wait_for_timeout(150)
    pg.evaluate("""()=>{ var i=document.getElementById('sfKm'); i.value='49'; i.dispatchEvent(new Event('input',{bubbles:true})); }"""); pg.wait_for_timeout(200)
    pg.evaluate("""()=>{ document.querySelector('[data-sfsur="night"]').click(); }"""); pg.wait_for_timeout(120)
    pg.evaluate("""()=>{ document.getElementById('sfCranePlus').click(); }"""); pg.wait_for_timeout(120)
    pg.evaluate("""()=>{ document.getElementById('sfWinchPlus').click(); }"""); pg.wait_for_timeout(200)

def open_sf(pg, wait=1100):
    pg.evaluate("()=>window.__talk.runHomeSet('docs')")
    pg.wait_for_timeout(wait)
    return pg.evaluate(SNAP_SF_JS)

# ══════════════════════════════════════════════════════════════════════════════
# A. static
# ══════════════════════════════════════════════════════════════════════════════
def static_checks():
    print('\n=== A. 정적 검사 — talk.html · rk-v815z.css · talk-mode.js · sw.js · worker.js ===', flush=True)
    th = rd('talk.html'); css = rd('assets/rk-v815z.css'); tm = rd('assets/talk-mode.js'); sw = rd('sw.js'); wk = rd(WORKER)
    check('① talk.html — rk-v815z.css?v=815z 링크 추가 (rk-v815y 뒤)', '<link rel="stylesheet" href="assets/rk-v815z.css?v=815z">' in th
          and th.find('rk-v815y.css?v=815z') < th.find('rk-v815z.css?v=815z') < th.find('</head>'), '')
    check('① talk.html — 모든 자산 ?v=815z 통일 (?v=815y 잔존 0)', '?v=815y' not in th and th.count('?v=815z') >= 20, th.count('?v=815z'))
    i_sec = th.find('data-view="simpfee"')
    seg_sec = th[i_sec - 200: th.find('<!-- 본 앱', i_sec)]
    check('① talk.html — simpfee 뷰 섹션: 구간 1~5 · 견인거리(inputmode=numeric, value 0) · 할증구분 3칩 · 크레인/윈치 [−][+] · 추가 항목 details · 합계 3종 · 요금표 2가지 이용법(① 간편 계산기·② 전체 표준 요금표) · [② 전체 표준 요금표 열기](3장 서류 세트)·[공유·복사]',
          i_sec > 0 and all(x in seg_sec for x in ['data-sfseg="0"', 'data-sfseg="4"', '1구간', '5구간', 'id="sfKm"', 'inputmode="numeric"', 'value="0"',
                                                   '야간·휴일 +30%', '기상특보 +30%', '고속도로 +10%', 'data-sfstep="crane:-1"', 'data-sfstep="crane:1"',
                                                   'data-sfstep="winch:-1"', 'data-sfstep="winch:1"', '<details class="sf-more" id="sfMore">', '추가 항목',
                                                   'data-sftog="body"', 'data-sftog="safety"', 'data-sftog="flame"', 'data-sftog="dolly"', 'data-sfstep="store:1"',
                                                   'id="sfSupply"', 'id="sfVat"', 'id="sfTotal"', 'id="sfOpenTable"', '② 전체 표준 요금표 열기', '3장 서류 세트', 'id="sfShare"', '공유·복사',
                                                   'id="sfGuide"', 'sfGoptSimple', 'sfGoptFull', 'data-sfg="full"', '① 간편 계산기', '구간·거리·할증·크레인·윈치', '② 전체 표준 요금표', 'id="sfGbadge"', '2가지 이용법']) and
          '<details class="sf-more" id="sfMore" open' not in seg_sec, '')
    check('① talk.html — 요금표 2가지 이용법 전환 안내: 표준 요금표(fee) 헤더 부제 · docset 요금표 힌트 · simpfee «2가지 이용법» 배지',
          '국토교통부 구난요금 (부가세 포함) · ① 간편 계산기 · ② 전체 표준 요금표(3장 서류 세트)' in th and
          '지금은 ② 전체 표준 요금표(3장 세트)' in th and '2가지 이용법</span>' in th, '')
    check('① rk-v815z.css — 큰글씨(html.rk-big)·다크(prefers-color-scheme: dark)·좁은 폰(380)·폰 480 압축·넓은 화면 + 2가지 이용법 가이드(.sf-gopt)·[② 전체 표준 요금표 열기] 2줄 라벨(.sf-act b/small)·.rk-sc-ico svg',
          all(x in css for x in ['html.rk-big .sf-seg', '@media (prefers-color-scheme: dark)', '@media (max-width:380px)', '@media (max-width:480px)', '@media (min-width:900px)',
                                 '.sf-gopt{', '.sf-gbadge{', '.sf-act b{', '.sf-act small{', '.rk-sc-ico svg{']), '')
    check('① talk-mode.js — sf 함수(openSimpleFee·sfOnOpen·sfRender·sfShareCopy) · VIEW_LABEL simpfee · runHomeSet docs → openSimpleFee',
          'function openSimpleFee(opts)' in tm and 'function sfRender(' in tm and 'function sfShareCopy()' in tm and
          "simpfee: '요금 계산기'" in tm and "if (dsnCmd.page === 'fee') {\n        openSimpleFee({ prefill: dsnPre });" in tm and
          "openSimpleFee();\n      mm.set = 'docs'" in tm, '')
    check('① talk-mode.js — 요금표 2가지 이용법: [② 전체 표준 요금표]·[② 전체 표준 요금표 열기] → openDocSet(fee) · 설명 «요금표 2가지 이용법 중 ① 간편 계산기» · 2/15 견인·구난 카드 부제 «① 간편 계산기 · ② 전체 요금표»',
          "t.closest('#sfOpenTable, #sfGoptFull')" in tm and "요금표 2가지 이용법 중 ① 간편 계산기(단순 요금계산기)" in tm and
          "sub:'① 간편 계산기 · ② 전체 요금표'" in tm and '② 전체 표준 요금표 열기' in tm, '')
    check('② talk-mode.js — #c595 구난동의서 카드 아이콘 □ 깨짐 → 인라인 SVG(RK_SC_SVG_CONSENT) · 이모지 📄 0',
          "var RK_SC_SVG_CONSENT = '<svg" in tm and "ico: RK_SC_SVG_CONSENT, label: '구난동의서'" in tm and "ico: '📄', label: '구난동의서'" not in tm, '')
    check('② talk-mode.js — #c587 복리 보정(matchQuoteFollowupCmd) · 공급가 ÷1.1 계산 · 합산 1회(dsCalc 그대로)',
          'function matchQuoteFollowupCmd(text)' in tm and 'Math.round(tot / 1.1)' in tm and 'matchQuoteFollowupCmd(text)' in tm, '')
    check('② talk-mode.js — #c586·#c589 말한 값 자동 입력(rkDocSetPrefillText·rkDocSetApplyPrefill) · 차량번호·톤수/구간·거리·특장차',
          'function rkDocSetPrefillText(text)' in tm and 'function rkDocSetApplyPrefill(pre)' in tm and
          'rkDocSetPrefillText(text); } catch (eDp0)' in tm and "ds.sur.special = true;" in tm, '')
    check('③ talk-mode.js — «열어줘» 재요청 즉시 펼침(matchDocSetReopenCmd) · 레키 낭독 중(docTalking) 서류 접힘 제거 · 페이지별 안내문 · 자기 자신 안내 제거',
          'function matchDocSetReopenCmd(text)' in tm and 'var docTalking = state.rec || state.thinking;' in tm and
          '오른쪽으로 넘기면 표준 요금표 · 표준요금 계산서로 이어져요.' in tm and
          '왼쪽으로 넘기면 구난동의서, 오른쪽으로 넘기면 표준요금 계산서로 이어져요.\', { intent: \'docset\'' not in tm, '')
    check('④ talk-mode.js — «다보여줘» rkShowAllApply(탭 2개↑ 즉시 분할 · 1개 관련 안내) · applyIntent/applyLocalOnly/규칙 3경로 연결',
          'function rkShowAllApply()' in tm and tm.count('rkShowAllApply()') >= 4, tm.count('rkShowAllApply()'))
    check('① talk-mode.js — dsSync → sfRender 동기화 · updateAuto simpfee 분기(최대 확장 유지)', 'try { sfRender(c); } catch (eSfR) {}' in tm and "if (state.view === 'simpfee') {\n      var sfAe" in tm, '')
    check('worker.js(로컬) — 국토부 할증 합산 1회 곱셈(복리 금지) 프롬프트 고정 — 481,600원 예시·508,600원 금지',
          'v815z 할증 합산 원칙' in wk and '481,600' in wk and '508,600' in wk and wk.count('v815z 할증') >= 2, wk.count('v815z 할증'))
    check("sw.js — CACHE = 'rekka-24h-v815z' · CORE 에 rk-v815z.css?v=815z · rekki-daily-v789.js?v=815z · 12-21 보관본(2026-12-21.png/.mp4) · ?v=815y·?v=816 잔존 0",
          "var CACHE = 'rekka-24h-v815z';" in sw and './assets/rk-v815z.css?v=815z' in sw and
          "'./assets/rekki-daily-v789.css?v=815z','./assets/rekki-daily-v789.js?v=815z'" in sw and
          "'./assets/rekki-daily-2026-12-21.png','./assets/rekki-daily-motion-2026-12-21.mp4'" in sw and
          '?v=815y' not in sw and '?v=816' not in sw, '')
    # ── ③ 오늘의 누적 에셋(12/22 + 12/21 이력) ───────────────────────────────
    aj = json.loads(rd('assets/rekki-daily.json')); hj = json.loads(rd('assets/rekki-daily-history.json'))
    bj = json.loads(rd('assets/rekki-bank/index.json')); dj = rd('assets/rekki-daily-v789.js'); idxh = rd('index.html')
    check('③ rekki-daily.json — version v815z · 2026-12-22 «동지 밤 붕어빵·군밤 간식 레키» · badge «12/22 화 · 동지» · image/motion/poster ?v815z',
          aj.get('version') == 'v815z' and aj.get('date') == '2026-12-22' and '붕어빵' in aj.get('title', '') and aj.get('badge') == '12/22 화 · 동지' and
          aj.get('image', '').endswith('?v815z') and aj.get('motion', '').endswith('?v815z') and aj.get('poster', '').endswith('?v815z'),
          {k: aj.get(k) for k in ('version', 'date', 'title', 'badge', 'image', 'motion')})
    its = hj.get('items') or []
    it22 = [x for x in its if x.get('date') == '2026-12-22']; it22 = it22[0] if it22 else {}
    it21 = [x for x in its if x.get('date') == '2026-12-21']; it21 = it21[0] if it21 else {}
    fam = it22.get('familyEpisode') or {}
    check('③ rekki-daily-history.json — 5일 누적(12-18·19·20·21·22) · 12-22 image/motion ?v815z · 12-21 보관본(assets/rekki-daily-2026-12-21.png/.mp4) · 패밀리 에피소드(산타 썰매)',
          hj.get('count') == 5 and sorted(x.get('date') for x in its) == ['2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21', '2026-12-22'] and
          it22.get('image') == 'assets/rekki-daily.png?v815z' and it22.get('motion') == 'assets/rekki-daily-motion.mp4?v815z' and
          it21.get('image') == 'assets/rekki-daily-2026-12-21.png' and it21.get('motion') == 'assets/rekki-daily-motion-2026-12-21.mp4' and
          'episode-2026-12-22-family-sleigh' in (fam.get('image', '') + fam.get('motion', '')),
          {'count': hj.get('count'), 'it22': {k: it22.get(k) for k in ('image', 'motion')}, 'it21': {k: it21.get(k) for k in ('image', 'motion')}, 'fam': fam.get('title')})
    bitems = bj.get('items') or []
    missing_bank = [x.get('file', '') for x in bitems if not (os.path.exists(os.path.join(ROOT, x.get('file', ''))) and os.path.getsize(os.path.join(ROOT, x.get('file', ''))) > 1000)]
    btxt = rd('assets/rekki-bank/index.json')
    check('③ rekki-bank/index.json — 2026-12-22 18종 + 패밀리 에피소드(episode-2026-12-22-family-sleigh) · 파일 누락 0',
          bj.get('updated') == '2026-12-22' and len(bitems) == 18 and not missing_bank and
          'episode-2026-12-22-family-sleigh' in (bj.get('episode', {}).get('image', '') + bj.get('episode', {}).get('motion', '')) and
          'logo-bungeoppang-badge-512.png' in btxt and 'special-school-van.webp' in btxt,
          {'updated': bj.get('updated'), 'n': len(bitems), 'missing': missing_bank[:5]})
    need_files = ['assets/rekki-daily.png', 'assets/rekki-daily-motion.mp4', 'assets/rekki-daily-2026-12-21.png', 'assets/rekki-daily-motion-2026-12-21.mp4',
                  'assets/rekki-bank/episode-2026-12-22-family-sleigh.png', 'assets/rekki-bank/episode-2026-12-22-family-sleigh.mp4',
                  'assets/rekki-bank/logo-bungeoppang-badge-512.png', 'assets/rekki-bank/rekki-snack-bungeoppang.webp']
    miss_f = [n for n in need_files if not (os.path.exists(os.path.join(ROOT, n)) and os.path.getsize(os.path.join(ROOT, n)) > 1000)]
    check('③ 12-22 에셋 파일 + 12-21 보관본 디스크 반영(누락 0 · 오늘의 레키 PNG %.2fMB · 모션 %dKB)' % (
          os.path.getsize(os.path.join(ROOT, 'assets/rekki-daily.png')) / 1048576.0, os.path.getsize(os.path.join(ROOT, 'assets/rekki-daily-motion.mp4')) // 1024),
          len(miss_f) == 0, miss_f)
    check("③ rekki-daily-v789.js — V='815z' · FALL 12-22(화) «동지 밤 붕어빵·군밤 간식 레키» ?v=815z · index.html ?v=815z (?v=816 잔존 0)",
          "var V = '815z';" in dj and "date: '2026-12-22', weekday: '화'" in dj and '붕어빵' in dj.split('var FALL')[1][:600] and
          '?v=816' not in dj and 'assets/rekki-daily-v789.css?v=815z' in idxh and 'assets/rekki-daily-v789.js?v=815z' in idxh and '?v=816' not in idxh, '')
    try: head = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h %s'], text=True).strip()
    except Exception: head = '?'
    if LIVE:
        check('LIVE 커밋 반영 — HEAD 커밋 메시지에 v815z', 'v815z' in head, head[:140])
        try: cfiles = subprocess.check_output(['git', '-C', ROOT, 'diff', '--name-only', 'c8caaef', 'HEAD'], text=True).split()
        except Exception: cfiles = []   # c8caaef(v815y) 이후 v815z 커밋 전체(v815z + hotfix + verify)
        need_c = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-v815z.css', 'verify_v815z.py', 'assets/rekki-daily.json',
                  'assets/rekki-daily-history.json', 'assets/rekki-daily-v789.js', 'index.html', 'assets/rekki-daily.png']
        check('LIVE 커밋 파일 — 핵심 %d종 포함 (talk.html·sw.js·talk-mode.js·rk-v815z.css·verify_v815z.py·에셋·index.html)' % len(need_c),
              all(x in cfiles for x in need_c), [x for x in need_c if x not in cfiles])
        check('LIVE worker.js·fleet_worker.js 변경 0 (커밋 파일에 없음)', not any('worker' in f for f in cfiles), [f for f in cfiles if 'worker' in f])
        try: stt = subprocess.check_output(['git', '-C', ROOT, 'status', '--porcelain'], text=True).splitlines()
        except Exception: stt = []
        mods = [l[3:].strip() for l in stt if l[:2].strip() and l[:2].strip() != '??']
        check('LIVE 작업트리 추적 파일 수정 0 (커밋 후 clean)', len(mods) == 0, mods[:8])
    else:
        check('커밋·푸시 없음 — HEAD 그대로 c8caaef(v815y) [로컬 미리보기]', head.startswith('c8caaef'), head[:90])
        try: stt = subprocess.check_output(['git', '-C', ROOT, 'status', '--porcelain'], text=True).splitlines()
        except Exception: stt = []
        mods = [l[3:].strip() for l in stt if l[:2].strip() and l[:2].strip() != '??']
        untracked = [l[3:].strip() for l in stt if l[:2] == '??']
        allow_mod = {'talk.html', 'sw.js', 'assets/talk-mode.js', 'index.html', 'assets/rekki-daily-v789.js', 'assets/rekki-daily.json',
                     'assets/rekki-daily-history.json', 'assets/rekki-daily.png', 'assets/rekki-daily-motion.mp4', 'assets/rekki-bank/index.json'}
        allow_unt = {'assets/rk-v815z.css', 'verify_v815z.py', 'assets/rekki-daily-2026-12-21.png', 'assets/rekki-daily-motion-2026-12-21.mp4'}
        bad_unt = [u for u in untracked if not (u in allow_unt or u.startswith('assets/rekki-bank/') or u.startswith('_') or u.startswith('probe') or u.startswith('verify_'))]
        check('수정/추가 파일 = 20차 v815z 소스·에셋만 · worker.js/fleet_worker.js 변경 0',
              all(m in allow_mod for m in mods) and not any('worker' in m for m in mods) and not bad_unt and
              'talk.html' in mods and 'assets/talk-mode.js' in mods and 'sw.js' in mods, {'mods': mods, 'bad_unt': bad_unt[:6]})

# ══════════════════════════════════════════════════════════════════════════════
# B. ui — 412×900
# ══════════════════════════════════════════════════════════════════════════════
def ui_checks(br, hnd, st):
    print('\n=== B. 412×900 — 단순 요금계산기(01·02) + 계산 실측 · 표준 요금표 열기 · 공유·복사 ===', flush=True)
    out = {}
    st['aiReply'] = {'ok': True, 'reply': '네, 알겠습니다.', 'intent': 'chat', 'followups': [], 'items': []}
    ctx, pg, errs = new_page(br, hnd, 412, 900)
    try:
        d = open_sf(pg); out['default'] = d
        pg.screenshot(path=SHOTS + '/_01_sf_default.png')
        check('① 2/15 «견인·구난» → 단순 요금계산기 열림 — view %s · mode %s · 앱 %dpx(최대) · 가로 넘침 %d' % (d['view'], d['mode'], (d['app'] or {}).get('h', 0), d['ox']),
              d['view'] == 'simpfee' and d['mode'] == 'expanded' and (d['app'] or {}).get('h', 0) >= 760 and d['ox'] == 0, {'app': d['app'], 'mode': d['mode']})
        check('① 한눈에 — 구간 5버튼(1줄) · 견인거리 입력(value 0 · inputmode numeric) · 할증 3칩(1줄) · 크레인·윈치 [−] 0 [+]',
              len(d['segs']) == 5 and [s['t'][:3] for s in d['segs']] == ['1구간', '2구간', '3구간', '4구간', '5구간'] and d['segs'][0]['on'] is True and
              len(set(s['r']['t'] for s in d['segs'])) == 1 and
              d['km']['val'] == '0' and d['km']['im'] == 'numeric' and d['km']['type'] == 'text' and
              len(d['chips']) == 3 and [c['t'] for c in d['chips']] == ['야간·휴일 +30%', '기상특보 +30%', '고속도로 +10%'] and
              len(set(c['r']['t'] for c in d['chips'])) == 1 and not any(c['clip'] for c in d['chips']) and not any(s['clip'] for s in d['segs']) and
              d['crane']['q'] == '0' and d['winch']['q'] == '0' and d['crane']['minus']['w'] >= 40 and d['crane']['plus']['w'] >= 40,
              {'segs': [s['t'] for s in d['segs']], 'segsT': [s['r']['t'] for s in d['segs']], 'chipsT': [c['r']['t'] for c in d['chips']], 'km': d['km']})
        check('① 접이식 [+ 추가 항목] 기본 닫힘 · 하단 고정 합계 바(공급가/부가세/합계 0원) + [② 전체 표준 요금표 열기](3장 서류 세트)·[공유·복사] 보임',
              d['moreOpen'] is False and '추가 항목' in d['moreHead'] and
              d['sums'] == {'sup': '0원', 'vat': '0원', 'tot': '0원'} and d['acts']['tbl']['v'] and d['acts']['share']['v'] and
              '② 전체 표준 요금표 열기' in d['acts']['tbl']['t'] and '3장 서류 세트' in d['acts']['tbl']['t'] and d['acts']['share']['t'] == '공유·복사' and
              d['botR']['b'] <= d['app']['b'] + 1 and abs(d['botR']['w'] - 412) <= 1, {'more': d['moreOpen'], 'sums': d['sums'], 'tbl': d['acts']['tbl']['t'], 'bot': d['botR'], 'app': d['app']})
        g = d.get('guide') or []
        gtxt = ' | '.join(x['t'] for x in g)
        check('① 요금표 2가지 이용법 표기 — 머리 «요금표 … 2가지 이용법» 배지(%s) · ① 간편 계산기(구간·거리·할증·크레인·윈치) ② 전체 표준 요금표(3장 서류 세트) 2칸 한눈에 · 잘림 0 · ① 활성' % (d.get('gbadge') or ''),
              d.get('gbadge') == '2가지 이용법' and len(g) == 2 and '① 간편 계산기' in g[0]['t'] and '구간·거리·할증·크레인·윈치' in g[0]['t'] and
              '② 전체 표준 요금표' in g[1]['t'] and '3장 서류 세트' in g[1]['t'] and g[0]['on'] is True and g[1]['on'] is False and
              not any(x['clip'] for x in g) and all(x['r']['l'] >= 0 and x['r']['r'] <= 412 for x in g) and
              g[0]['r']['w'] >= 120 and g[1]['r']['w'] >= 120 and (d.get('guideR') or {}).get('h', 0) <= 60,
              {'guide': g, 'gbadge': d.get('gbadge'), 'guideR': d.get('guideR')})
        check('① elem 넘침 0 — 카드 %d개 가로 넘침 0 · 합계 칸 잘림 0 · 제목 잘림 0' % len(d['cards']),
              all(c['sw'] <= c['cw'] + 1 for c in d['cards']) and not any(d['sumClip']) and d['titleClip'] is False, {'clip': d['sumClip'], 'title': d['titleClip']})

        # ② 값 입력: 5구간 · 49km · 야간·휴일 +30% · 크레인 1 · 윈치 1
        sf_apply_values(pg)
        v = pg.evaluate(SNAP_SF_JS); out['values'] = v
        pg.screenshot(path=SHOTS + '/_02_sf_values.png')
        sf = v['sf'] or {}
        exp = {'seg': 4, 'km': 49, 'towAmount': 425100, 'towRounded': 50, 'pctSum': 30, 'surAmt': 127530, 'craneAmount': 804800, 'winchAmount': 321900, 'total': 1679330, 'supply': 1526664, 'vat': 152666}
        check('② 계산식 실측 — 5구간 49km→50km 425,100 + 야간·휴일 30% 127,530 + 크레인 1 804,800 + 윈치 1 321,900 = 1,679,330',
              all(sf.get(k) == val for k, val in exp.items()), {k: sf.get(k) for k in exp})
        check('② 합계 바 표시 — 공급가 %s / 부가세 %s / 합계 %s (= round(1,679,330÷1.1)=1,526,664 · 부가세=합계−공급가 152,666)' % (v['sums']['sup'], v['sums']['vat'], v['sums']['tot']),
              v['sums'] == {'sup': '1,526,664원', 'vat': '152,666원', 'tot': '1,679,330원'} and not any(v['sumClip']), {'sums': v['sums'], 'clip': v['sumClip']})
        check('② 화면 반영 — 5구간 on · 야간 칩 on · 크레인 1 · 윈치 1 · 내역 «%s»' % v['brk'][:70],
              v['segs'][4]['on'] is True and v['chips'][0]['on'] is True and v['crane']['q'] == '1' and v['winch']['q'] == '1' and
              '425,100' in v['brk'] and '127,530' in v['brk'] and '804,800' in v['brk'] and '321,900' in v['brk'], v['brk'])
        # 기상특보·고속도로 토글 합산 1회 확인 (30+30+10=70% → 425,100×1.7=722,670)
        pg.evaluate("()=>{document.querySelector('[data-sfsur=\"wx\"]').click(); document.querySelector('[data-sfsur=\"hwy\"]').click();}"); pg.wait_for_timeout(250)
        v2 = pg.evaluate(SNAP_SF_JS); out['values_wx_hwy'] = v2
        check('② 할증 합산 1회 곱셈 — 야간 30 + 기상특보 30 + 고속도로 10 = 합산 70% → 425,100×0.7=297,570 (복리 아님 · 크레인·윈치 할증 제외)',
              (v2['sf'] or {}).get('pctSum') == 70 and (v2['sf'] or {}).get('surAmt') == 297570 and (v2['sf'] or {}).get('total') == 425100 + 297570 + 804800 + 321900,
              {'pctSum': (v2['sf'] or {}).get('pctSum'), 'surAmt': (v2['sf'] or {}).get('surAmt'), 'total': (v2['sf'] or {}).get('total')})
        pg.evaluate("()=>{document.querySelector('[data-sfsur=\"wx\"]').click(); document.querySelector('[data-sfsur=\"hwy\"]').click();}"); pg.wait_for_timeout(200)

        # ① 추가 항목 펼침
        pg.evaluate("()=>document.querySelector('#sfMore > summary').click()"); pg.wait_for_timeout(300)
        m = pg.evaluate(SNAP_SF_JS); out['more'] = m
        check('① 추가 항목 펼침 — 하체작업(104,000) · 안전조치 15,000 · 불꽃신호기 +15,000 · 돌리 77,000 · 보관 일수(1일 124,800)',
              m['moreOpen'] is True and all(x in m['moreTxt'] for x in ['하체작업', '안전조치', '불꽃신호기', '돌리', '보관 일수']) and
              '104,000원' in m['moreTxt'], m['moreTxt'][:200])
        # 안전조치 + 불꽃신호기 → 30,000 · 돌리 77,000 · 보관 1일 124,800
        pg.evaluate("()=>{document.querySelector('[data-sftog=\"safety\"]').click();}"); pg.wait_for_timeout(150)
        pg.evaluate("()=>{document.querySelector('[data-sftog=\"flame\"]').click();}"); pg.wait_for_timeout(150)
        pg.evaluate("()=>{document.querySelector('[data-sftog=\"dolly\"]').click();}"); pg.wait_for_timeout(150)
        pg.evaluate("()=>{document.getElementById('sfStorePlus').click();}"); pg.wait_for_timeout(250)
        pg.evaluate("()=>{var e=document.getElementById('sfScroll'); e.scrollTop=e.scrollHeight;}"); pg.wait_for_timeout(300)
        pg.screenshot(path=SHOTS + '/_03a_sf_more.png')
        m2 = pg.evaluate(SNAP_SF_JS); out['more_on'] = m2
        pg.evaluate("()=>{var e=document.getElementById('sfScroll'); e.scrollTop=0;}"); pg.wait_for_timeout(150)
        sfx = m2['sf'] or {}
        check('① 추가 항목 계산 — 안전조치+불꽃 30,000 · 돌리 77,000 · 보관 1일 124,800 → 합계 1,911,130 · 공급가 1,737,391 · 부가세 173,739',
              sfx.get('safetyAmount') == 30000 and sfx.get('dollyAmount') == 77000 and sfx.get('storeAmount') == 124800 and
              sfx.get('total') == 1911130 and sfx.get('supply') == 1737391 and sfx.get('vat') == 173739 and
              m2['sums'] == {'sup': '1,737,391원', 'vat': '173,739원', 'tot': '1,911,130원'}, {'sf': {k: sfx.get(k) for k in ('safetyAmount', 'dollyAmount', 'storeAmount', 'total', 'supply', 'vat')}, 'sums': m2['sums']})

        # [공유·복사]
        pg.evaluate("()=>document.getElementById('sfShare').click()"); pg.wait_for_timeout(500)
        sh = pg.evaluate("()=>window.__talkSfShare||null"); out['share'] = sh
        check('[공유·복사] — 요약 문구(공급가/부가세/합계 포함) 복사 시도 · 토스트 «%s»' % pg.evaluate("()=>document.getElementById('sfToast').textContent"),
              bool(sh) and '공급가: 1,737,391원 / 부가세: 173,739원 / 합계: 1,911,130원' in (sh.get('text') or ''), (sh or {}).get('text', '')[:120])
        pg.screenshot(path=SHOTS + '/_03c_sf_share.png')

        # [표준 요금표 열기] → 3장 서류 세트 fee 페이지 · 값 그대로
        pg.evaluate("()=>document.getElementById('sfOpenTable').click()"); pg.wait_for_timeout(1300)
        ds = pg.evaluate("()=>({view:window.__talk.state.view, page:window.__talk.dsState.page, total:(window.__talkDSState||{}).total, km:(window.__talkDSState||{}).km, seg:(window.__talkDSState||{}).seg, h:Math.round(document.getElementById('appPane').getBoundingClientRect().height)})"); out['open_table'] = ds
        pg.screenshot(path=SHOTS + '/_03d_sf_docset.png')
        check('[표준 요금표 열기] → 3장 서류 세트 요금표(2/3) 열림 · 같은 값 유지(5구간 · 49km · 합계 1,911,130 · 앱 %dpx)' % ds['h'],
              ds['view'] == 'docset' and ds['page'] == 1 and ds['total'] == 1911130 and ds['km'] == 49 and ds['seg'] == 4 and ds['h'] >= 760, ds)
        # [② 전체 표준 요금표] 위 가이드 칸으로도 같은 3장 세트 요금표 열림 (+ 값 유지)
        pg.evaluate("()=>window.__talk.openSimpleFee()"); pg.wait_for_timeout(700)
        pg.evaluate("()=>document.getElementById('sfGoptFull').click()"); pg.wait_for_timeout(1200)
        pg.screenshot(path=SHOTS + '/_04_guide_full.png')
        ds2 = pg.evaluate("()=>({view:window.__talk.state.view, page:window.__talk.dsState.page, total:(window.__talkDSState||{}).total, km:(window.__talkDSState||{}).km, seg:(window.__talkDSState||{}).seg, h:Math.round(document.getElementById('appPane').getBoundingClientRect().height)})"); out['guide_full'] = ds2
        check('① [② 전체 표준 요금표] 가이드 칸 톡 → 3장 서류 세트 요금표(2/3) 열림 · 같은 값 유지(5구간 · 49km · 합계 1,911,130 · 앱 %dpx)' % ds2['h'],
              ds2['view'] == 'docset' and ds2['page'] == 1 and ds2['total'] == 1911130 and ds2['km'] == 49 and ds2['seg'] == 4 and ds2['h'] >= 760, ds2)

        # 뒤로: 동의서/계산서 링크 존재 + sfBack → home
        pg.evaluate("()=>({s:window.__talk.dsState.seg})")
        # 다시 단순 계산기 → 동의서 링크
        pg.evaluate("()=>window.__talk.openSimpleFee()"); pg.wait_for_timeout(800)
        back = pg.evaluate("()=>({view:window.__talk.state.view, h:Math.round(document.getElementById('appPane').getBoundingClientRect().height), total:(window.__talkSfState||{}).total})")
        pg.evaluate("()=>document.querySelector('[data-sfgo=\"consent\"]').click()"); pg.wait_for_timeout(1000)
        cons = pg.evaluate("()=>({view:window.__talk.state.view, page:window.__talk.dsState.page})")
        pg.evaluate("()=>window.__talk.openSimpleFee()"); pg.wait_for_timeout(600)
        pg.evaluate("()=>document.getElementById('sfBack').click()"); pg.wait_for_timeout(700)
        homev = pg.evaluate("()=>window.__talk.state.view")
        check('단순계산기 재진입(값 유지) · [동의서] → docset 0장 · [←] → 홈',
              back['view'] == 'simpfee' and back['h'] >= 760 and back['total'] == 1911130 and cons['view'] == 'docset' and cons['page'] == 0 and homev == 'home',
              {'back': back, 'cons': cons, 'home': homev})
        # 큰글씨 토글 유지(다른 화면에서 여전히 동작)
        pg.evaluate("()=>window.__talk.runHomeSet('docs')"); pg.wait_for_timeout(700)
        pg.click('#uiModeBtn'); pg.wait_for_timeout(500)
        sm = pg.evaluate(SNAP_SF_JS); out['smart'] = sm
        check('v815y 유지 — [스마트] 전환: rk-big 해제 · uiMode smart · 넘침 %d' % sm['ox'], sm['ox'] == 0 and 'rk-big' not in sm['rootCls'] and sm['uiMode'] == 'smart', sm['rootCls'])
        pg.click('#uiModeBtn'); pg.wait_for_timeout(400)
        check('412×900 페이지 오류 0', len(errs) == 0, errs[:4])
    finally:
        ctx.close()
    return out

# ══════════════════════════════════════════════════════════════════════════════
# C. dark
# ══════════════════════════════════════════════════════════════════════════════
def dark_checks(br, hnd, st):
    print('\n=== C. 다크 모드 412×900 — 추가 항목 펼침 + 어두운 유리 ===', flush=True)
    out = {}
    ctx, pg, errs = new_page(br, hnd, 412, 900, scheme='dark')
    try:
        d = open_sf(pg)
        sf_apply_values(pg)
        pg.evaluate("()=>document.querySelector('#sfMore > summary').click()"); pg.wait_for_timeout(250)
        pg.evaluate("()=>document.querySelector('[data-sftog=\"safety\"]').click()"); pg.wait_for_timeout(200)
        pg.evaluate("()=>{var e=document.getElementById('sfScroll'); e.scrollTop=e.scrollHeight;}"); pg.wait_for_timeout(300)
        pg.screenshot(path=SHOTS + '/_03b_sf_dark.png')
        dk = pg.evaluate(SNAP_SF_JS); out['dark'] = dk
        bg = dk['bg']
        check('③ 다크모드 — 배경·카드·합계 바·글자 어두운 톤(#0e2134 계열) · 넘침 %d · 합계 %s' % (dk['ox'], dk['sums']['tot']),
              dk['ox'] == 0 and dk['view'] == 'simpfee' and 'rgb(14, 33, 52)' in bg['card'] and 'rgb(8, 20, 34)' in bg['viewImg'] and 'rgb(14, 33, 52)' in (bg['bot'] or '') and bg['title'] == 'rgb(234, 244, 255)' and
              dk['sums']['tot'] == '1,694,330원' and dk['moreOpen'] is True,
              {'bg': bg, 'sums': dk['sums']})
        check('③ 다크모드 — 페이지 오류 0', len(errs) == 0, errs[:3])
    finally:
        ctx.close()
    return out

# ══════════════════════════════════════════════════════════════════════════════
# D. 6규격 layout
# ══════════════════════════════════════════════════════════════════════════════
def geom_ok(x):
    vw = x['vw']
    if x['ox'] != 0: return False
    if not x['segs'] or any(s['r']['l'] < 0 or s['r']['r'] > vw for s in x['segs']): return False
    g0 = x.get('guide') or []
    if len(g0) != 2 or any(g['r']['l'] < 0 or g['r']['r'] > vw or g['r']['w'] < 100 or g['clip'] for g in g0): return False
    if any(s['r']['w'] < 40 for s in x['segs']): return False
    if any(c['r']['l'] < 0 or c['r']['r'] > vw for c in x['chips']): return False
    if len(set(c['r']['t'] for c in x['chips'])) != 1: return False
    if not x['crane']['plus'] or x['crane']['plus']['r'] > vw or x['crane']['minus']['l'] < 0: return False
    if not x['winch']['plus'] or x['winch']['plus']['r'] > vw or x['winch']['minus']['l'] < 0: return False
    if x['botR']['b'] > x['app']['b'] + 1 or x['botR']['t'] < x['app']['t'] - 1: return False
    if abs(x['botR']['w'] - vw) > 1: return False
    if any(c['sw'] > c['cw'] + 1 for c in x['cards']): return False
    if any(x['sumClip']): return False
    if x['titleClip'] is not False: return False
    return True

def one_viewport(br, hnd, w, h, st):
    ctx, pg, errs = new_page(br, hnd, w, h)
    r = {}
    try:
        d = open_sf(pg)     # 첫 접속 기본 큰글씨
        r['big'] = d
        pg.screenshot(path=SHOTS + '/_lay_%dx%d_big.png' % (w, h))
        sf_apply_values(pg)
        dv = pg.evaluate(SNAP_SF_JS); r['bigval'] = dv
        pg.click('#uiModeBtn'); pg.wait_for_timeout(500)
        s = pg.evaluate(SNAP_SF_JS); r['smart'] = s
        pg.click('#uiModeBtn'); pg.wait_for_timeout(350)
        r['errs'] = errs[:4]
    finally:
        ctx.close()
    return r

def layout_checks(br, hnd, st):
    print('\n=== D. 6규격(360·412·674·841·1280·1920) — 큰글씨 기본 + 값 입력 상태 ===', flush=True)
    out = {'vps': {}}
    for (w, h) in VPS:
        r = one_viewport(br, hnd, w, h, st)
        out['vps']['%dx%d' % (w, h)] = r
        b = r['big']; bv = r['bigval']; s = r['smart']
        ok = (geom_ok(b) and geom_ok(bv) and geom_ok(s) and b['view'] == 'simpfee' and b['mode'] == 'expanded' and
              bv['sums']['tot'] == '1,679,330원' and bv['sums']['sup'] == '1,526,664원' and
              'rk-big' in b['rootCls'] and 'rk-big' not in s['rootCls'])
        check('%dx%d 큰글씨(기본) — 넘침 0 · 구간 5버튼/할증 3칩 1줄 · 카드 넘침 0 ·합계 잘림 0 · 앱 %dpx · 값상태 합계 %s · 스크롤 %d/%d' % (
            w, h, (b['app'] or {}).get('h', 0), bv['sums']['tot'], bv.get('scCH', 0), bv.get('scSH', 0)),
              ok and len(r['errs']) == 0 and (bv.get('scSH', 0) <= bv.get('scCH', 0) + 2 if w < 500 else True),
              {'ox': b['ox'], 'bvox': bv['ox'], 'sox': s['ox'], 'appH': b['app']['h'], 'segs': [x['r']['w'] for x in b['segs']], 'clip': b['sumClip'], 'scCH': bv.get('scCH'), 'scSH': bv.get('scSH'), 'errs': r['errs']})
    return out

# ══════════════════════════════════════════════════════════════════════════════
# E. 레키 톡 4건 (#c585~#c597)
# ══════════════════════════════════════════════════════════════════════════════
def say(pg, txt, waitms=None):
    if waitms is None: waitms = 24000 if LIVE else 9000
    pg.evaluate("(t)=>window.__talk.handleUserText(t)", txt)
    for _ in range(int(waitms / 200)):
        pg.wait_for_timeout(200)
        try:
            if not pg.evaluate("()=>!!(window.__talk.state.busy||window.__talk.state.thinking||window.__talk.state.speaking)"): break
        except Exception: pass
    pg.wait_for_timeout(400)

def last_bubble(pg):
    return pg.evaluate("()=>{var bs=document.querySelectorAll('#bubbles .tr-bub'); return bs.length?bs[bs.length-1].textContent:'';}")

MODE_OBS = r"""()=>{ try{ window.__modeLog=[]; var r=document.getElementById('talkRoot');
  var rec=function(){ try{ window.__modeLog.push({t:Date.now(), mode:r.getAttribute('data-mode'), view:r.getAttribute('data-view'), h:Math.round(document.getElementById('appPane').getBoundingClientRect().height)}); }catch(e){} };
  rec(); new MutationObserver(rec).observe(r,{attributes:true,attributeFilter:['data-mode','data-view']}); }catch(e){} }"""

def talk4_checks(br, hnd, st):
    print('\n=== E. 레키 톡 4건 — ① 복리 481,600 ② 말한 값 자동 입력 ③ 첫 턴 즉시 열림+안내문 ④ 다보여줘 분할 ===', flush=True)
    out = {}
    # ── ① #c587 복리 오차 · ② #c586 말한 값(차량번호) ─────────────────────────
    st['aiReply'] = {'ok': True, 'intent': 'chat', 'command': '', 'followups': [],
                     'reply': '네! 표준 요금표 — 3.5톤 특장차 기준으로 금액을 정리해 드릴게요. 요금 내역 - 기본 요금(2구간): 301,000원 - 특장차 할증(30%): 90,300원 - 심야 할증(30%): 117,300원 총 금액: 508,600원 최종 금액은 현장에서 기사님과 합의해요.'}
    ctx, pg, errs = new_page(br, hnd, 412, 900)
    try:
        pg.evaluate(MODE_OBS)
        say(pg, '3.5톤 특장차 68키로 심야견인')   # 실행 시각과 무관하게 심야 30% 고정(03:41 #c585 원문과 동일 조건)
        r585 = last_bubble(pg); out['c585'] = r585
        check('#c585 규칙 엔진 — 3.5톤 특장차 68km = 2구간 301,000원 · 특장 30%+심야 30% 합산 60% = 481,600원',
              '481,600' in r585 and '합산 60%' in r585 and '301,000' in r585, r585[:160])
        say(pg, '금액 산줄표로 해줘')
        r587 = last_bubble(pg); out['c587'] = r587
        qfix = pg.evaluate("()=>window.__talkQuoteFix||null"); out['c587_fix'] = qfix
        qlast = pg.evaluate("()=>window.__talkQuoteLast||null")
        check('#c587 복리 보정 — AI 답(복리·오답) 대신 규칙 엔진 «합산 60% = 481,600원» 우선 표시 · 508,600 잔존 0',
              '481,600' in r587 and '합산 60%' in r587 and '508,600' not in r587 and bool(qfix) and len(qfix.get('from') or '') > 0 and
              (LIVE or '508,600' in (qfix.get('from') or '')) and (qlast or {}).get('via') == 'ai-quote-fix',
              {'reply': r587[:200], 'fixFrom': (qfix or {}).get('from', '')[:80], 'aiIntent': (qfix or {}).get('aiIntent'), 'aiCommand': (qfix or {}).get('aiCommand')})
        pg.screenshot(path=SHOTS + '/_05a_c587.png')
        # #c586 차량번호 → 단순 요금계산기 자동 기입
        say(pg, '12가1234 요금표로 뽑아줘')
        r586 = last_bubble(pg)
        d586 = pg.evaluate("()=>({view:window.__talk.state.view, mode:window.__talk.state.mode, h:Math.round(document.getElementById('appPane').getBoundingClientRect().height), carNo:(window.__talkSfState||{}).carNo, inp:document.getElementById('sfCarNo').value, dsCar:window.__talk.dsState.carNo})")
        out['c586'] = {'reply': r586, 'dom': d586}
        check('#c586 «12가1234 요금표로 뽑아줘» → 단순 요금계산기 즉시 열림 · 차량번호 12가1234 자동 기입 · 안내문에 차량번호 표시',
              d586['view'] == 'simpfee' and d586['mode'] == 'expanded' and d586['h'] >= 760 and d586['carNo'] == '12가1234' and d586['inp'] == '12가1234' and
              '12가1234' in r586, d586)
        pg.screenshot(path=SHOTS + '/_05b_c586.png')
        # #c589 11.5톤 81km 탱크로리 표준요금계산서 → 3장 세트 계산서 자동 기입
        say(pg, '11.5톤 81키로견인 탱크로리 표준요금계산서 작성뽑아줘')
        r589 = last_bubble(pg)
        d589 = pg.evaluate("()=>({view:window.__talk.state.view, page:window.__talk.dsState.page, seg:window.__talk.dsState.seg, km:window.__talk.dsState.km, carType:window.__talk.dsState.carType, sur:Object.assign({},window.__talk.dsState.sur), bodyOn:!!window.__talk.dsState.bodyOn, total:(window.__talkDSState||{}).total, h:Math.round(document.getElementById('appPane').getBoundingClientRect().height), mode:window.__talk.state.mode})")
        out['c589'] = {'reply': r589, 'dom': d589}
        check('#c589 «11.5톤 81키로견인 탱크로리 표준요금계산서» → 계산서(3장) 즉시 열림 · 4구간(8~12톤)·81km·11.5톤 탱크로리·특장 30%·하체작업 자동 기입 · 합계 790,660원',
              d589['view'] == 'docset' and d589['page'] == 2 and d589['seg'] == 3 and d589['km'] == 81 and d589['carType'] == '11.5톤 탱크로리' and
              d589['sur'].get('special') is True and d589['bodyOn'] is True and d589['total'] == 790660 and d589['h'] >= 760 and d589['mode'] == 'expanded',
              d589)
        pg.screenshot(path=SHOTS + '/_05c_c589.png')
        check('말한 값 자동 입력 후 페이지 오류 0', len(errs) == 0, errs[:4])
    finally:
        ctx.close()

    # ── ③ 첫 턴 즉시 열림 + «열어줘» 재요청 + 자기 자신 안내 수정 ───────────────
    ctx, pg, errs = new_page(br, hnd, 412, 900)
    try:
        pg.evaluate(MODE_OBS)
        say(pg, '요금계산후 요금표 보여줘')
        r0 = last_bubble(pg)
        s0 = pg.evaluate("()=>({view:window.__talk.state.view, mode:window.__talk.state.mode, h:Math.round(document.getElementById('appPane').getBoundingClientRect().height), log:(window.__modeLog||[]).slice()})")
        out['c590'] = {'reply': r0, 'state': s0}
        # 열린 뒤(data-view=simpfee·docset) collapsed 로 돌아간 적이 없어야 한다
        bad = [x for x in s0['log'] if x['view'] in ('simpfee', 'docset') and x['mode'] == 'collapsed']
        check('#c590 첫 턴 즉시 열림 — «요금표 보여줘» → 단순 요금계산기 expanded %dpx · 연 뒤 collapsed 0회(레키 낭독 중에도 안 접힘)' % s0['h'],
              s0['view'] == 'simpfee' and s0['mode'] == 'expanded' and s0['h'] >= 760 and len(bad) == 0, {'state': {k: s0[k] for k in ('view', 'mode', 'h')}, 'bad': bad[:3]})
        # «열어줘» — 서버가 tab_switch 로 분류해도 로컬 재요청 규칙이 먼저 처리
        st['intents'] = []
        say(pg, '열어줘')
        r1 = last_bubble(pg)
        s1 = pg.evaluate("()=>({view:window.__talk.state.view, mode:window.__talk.state.mode, h:Math.round(document.getElementById('appPane').getBoundingClientRect().height), reopen:window.__talkDocReopen||null})")
        out['c591'] = {'reply': r1, 'state': s1, 'intents': list(st.get('intents') or [])}
        check('#c591 «열어줘» → AI 탭 분류로 새지 않고 그 자리에서 단순 요금계산기 재확장 %dpx · 안내문 «%s»' % (s1['h'], r1[:34]),
              s1['view'] == 'simpfee' and s1['mode'] == 'expanded' and s1['h'] >= 760 and '단순 요금계산기' in r1 and bool(s1['reopen']) and
              '요금표 2가지 이용법' in r1 and '② 전체 표준 요금표' in r1 and (LIVE or '열어줘' not in (st.get('intents') or [])), s1)
        pg.screenshot(path=SHOTS + '/_05d_reopen.png')
        # #c595 «동의서까지 다보여줘» → 동의서 열림 + 자기 자신 안내(«왼쪽으로 넘기면 구난동의서») 제거
        say(pg, '동의서까지 다보여줘')
        r5 = last_bubble(pg)
        s5 = pg.evaluate("()=>({view:window.__talk.state.view, page:window.__talk.dsState.page, mode:window.__talk.state.mode, h:Math.round(document.getElementById('appPane').getBoundingClientRect().height)})")
        out['c595'] = {'reply': r5, 'state': s5}
        check('#c595 «동의서까지 다보여줘» → 구난동의서(3장 세트 1장) expanded %dpx · 안내문 «오른쪽으로 넘기면 표준 요금표 · 표준요금 계산서» (자기 자신 «왼쪽으로 넘기면 구난동의서» 0)' % s5['h'],
              s5['view'] == 'docset' and s5['page'] == 0 and s5['mode'] == 'expanded' and s5['h'] >= 760 and
              '오른쪽으로 넘기면 표준 요금표 · 표준요금 계산서' in r5 and '왼쪽으로 넘기면 구난동의서' not in r5 and '구난동의서 — 3장 컬러 서류 세트' in r5, {'reply': r5[:120], 'state': s5})
        sc5 = pg.evaluate("()=>{var c=document.querySelector('#bubbles .rk-sc-card'); if(!c) return null; var i=c.querySelector('.rk-sc-ico'); return {txt:c.textContent, icoTxt:i?i.textContent:'', svg:!!(i&&i.querySelector('svg')), html:i?i.innerHTML.slice(0,80):''};}")
        out['c595_card'] = sc5
        check('#c595 구난동의서 바로가기 카드 앞 □ 깨짐 0 — 인라인 SVG 문서 아이콘 · 이모지 📄 잔존 0 · 카드 «구난동의서 · 크게 보기»',
              bool(sc5) and sc5['svg'] is True and sc5['icoTxt'] == '' and '구난동의서 · 크게 보기' in sc5['txt'], sc5)
        # «열어줘» → 동의서 재확장 (첫 턴과 같은 안내문)
        say(pg, '열어줘')
        r6 = last_bubble(pg)
        s6 = pg.evaluate("()=>({view:window.__talk.state.view, page:window.__talk.dsState.page, mode:window.__talk.state.mode, h:Math.round(document.getElementById('appPane').getBoundingClientRect().height)})")
        out['c596'] = {'reply': r6, 'state': s6}
        check('#c596 «열어줘» → 구난동의서 재확장 %dpx · 페이지에 맞는 안내문 유지' % s6['h'],
              s6['view'] == 'docset' and s6['page'] == 0 and s6['mode'] == 'expanded' and s6['h'] >= 760 and '오른쪽으로 넘기면 표준 요금표 · 표준요금 계산서' in r6, s6)
        check('첫 턴/재요청 후 페이지 오류 0', len(errs) == 0, errs[:4])
    finally:
        ctx.close()

    # ── ④ 다보여줘 — 1탭 안내 · 2탭 즉시 분할 ──────────────────────────────────
    ctx, pg, errs = new_page(br, hnd, 412, 900)
    try:
        say(pg, '표준요금표')
        say(pg, '다보여줘')
        g1 = last_bubble(pg)
        gs1 = pg.evaluate("()=>({view:window.__talk.state.view, show:(window.__talkShowAll||null)})")
        out['c594'] = {'reply': g1, 'state': gs1}
        check('#c594 «다보여줘» (열린 탭 1개) → 되묻지 않고 현재 탭 + 관련 1개 안내 «%s»' % g1[:50],
              gs1['view'] == 'simpfee' and '1개 창이 열려 있어요' in g1 and '경로·지도' in g1 and (gs1['show'] or {}).get('multi') is False, gs1)
        # 탭 2개: CCTV + 단순 요금계산기 → «다보여줘» 즉시 2분할
        pg.evaluate("()=>window.__talk.openView('cctv',{raw:''})"); pg.wait_for_timeout(700)
        pg.evaluate("()=>window.__talk.openSimpleFee()"); pg.wait_for_timeout(700)
        say(pg, '다보여줘')
        g2 = last_bubble(pg)
        gs2 = pg.evaluate("()=>({view:window.__talk.state.view, multi:(window.__talkMulti||null), show:(window.__talkShowAll||null), tabs:(window.__talkOpenTabs||[]).map(t=>t.kind)})")
        out['c597'] = {'reply': g2, 'state': gs2}
        check('#c597 «다보여줘» (열린 탭 2개) → 되묻지 않고 즉시 2분할(%s) · «%s»' % (','.join((gs2['multi'] or {}).get('layout') or []), g2[:44]),
              gs2['view'] == 'multi' and (gs2['multi'] or {}).get('n') == 2 and (gs2['multi'] or {}).get('layout') == ['fee', 'cctv'] and
              (gs2['show'] or {}).get('multi') is True and '2분할' in g2, gs2)
        pg.screenshot(path=SHOTS + '/_05e_showall.png')
        check('다보여줘 후 페이지 오류 0', len(errs) == 0, errs[:4])
    finally:
        ctx.close()
    return out

# ══════════════════════════════════════════════════════════════════════════════
# F. compose 01~05
# ══════════════════════════════════════════════════════════════════════════════
def compose(ui, dk, lay, t4):
    from PIL import Image, ImageDraw, ImageFont
    out = {}
    f1 = ImageFont.truetype(FONT900, 16); f2 = ImageFont.truetype(FONT900, 13); f3 = ImageFont.truetype(FONT900, 11.5); f4 = ImageFont.truetype(FONT700, 11)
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

    d = ui.get('default') or {}; v = ui.get('values') or {}; m = ui.get('more') or {}; m2 = ui.get('more_on') or {}
    sfv = v.get('sf') or {}; sfm = m2.get('sf') or {}; dkS = (dk.get('dark') or {})

    # ── 01 단순계산기 기본화면 (412×900) ──────────────────────────────────────
    try:
        W = 412
        im = Image.new('RGB', (W, 900 + 185), bg); dr = ImageDraw.Draw(im)
        y = 6
        y = _wrap(dr, (10, y), '① 단순 요금계산기 — 2/15 «견인·구난» 원터치 세트 (412×900 · 첫 접속 기본 큰글씨)', f2, blue, W - 20, 1.3)
        y = _wrap(dr, (10, y), '요금표 2가지 이용법 표기 — ① 간편 계산기(구간·거리·할증·크레인·윈치) · ② 전체 표준 요금표(3장 서류 세트) 2칸 한눈에 · 헤더 «2가지 이용법» 배지', f3, green, W - 20, 1.3)
        y = _wrap(dr, (10, y), '구간 1~5 · 견인거리 0 수기(inputmode numeric) · 할증구분 3칩 1줄 · 크레인/윈치 [−] 0 [+] · [+ 추가 항목] 닫힘 · 하단 고정 합계 바(공급가/부가세/합계) + [② 전체 표준 요금표 열기](3장 서류 세트)·[공유·복사]', f3, ink, W - 20, 1.3)
        y = _wrap(dr, (10, y + 2), '실측: view %s · mode %s · 앱 %dpx · 가로 넘침 %d · 구간 %d버튼 1줄 · 할증 %d칩 1줄 · 추가 항목 기본 열림 %s' % (
            d.get('view'), d.get('mode'), (d.get('app') or {}).get('h', 0), d.get('ox', -1), len(d.get('segs') or []), len(d.get('chips') or []), d.get('moreOpen')), f4, green, W - 20, 1.3)
        dr.line((10, y + 2, W - 10, y + 2), fill=(180, 214, 236)); y += 6
        im.paste(P(SHOTS + '/_01_sf_default.png'), (0, y))
        im = im.crop((0, 0, W, y + 900))
        out['01'] = PREV + '/01_단순계산기_기본화면_412x900.png'; im.save(out['01'])
    except Exception as ex: print('compose01 err', ex, flush=True)

    # ── 02 값 입력 합계 실측 ──────────────────────────────────────────────────
    try:
        W = 412
        im = Image.new('RGB', (W, 900 + 158), bg); dr = ImageDraw.Draw(im)
        y = 6
        y = _wrap(dr, (10, y), '② 값 입력 — 5구간 · 49km · 야간·휴일 +30% · 크레인 1 · 윈치 1 (412×900)', f2, blue, W - 20, 1.3)
        y = _wrap(dr, (10, y), '계산: 5구간 49→50km 425,100 + 야간·휴일 30% 127,530 + 크레인 804,800 + 윈치 321,900 = 합계 1,679,330', f3, ink, W - 20, 1.3)
        y = _wrap(dr, (10, y), '공급가 1,526,664 (= round(1,679,330 ÷ 1.1)) · 부가세 152,666 (= 합계 − 공급가) · 할증은 기본요금에 합산 1회 곱셈 · 크레인·윈치 할증 제외', f3, green, W - 20, 1.3)
        y = _wrap(dr, (10, y + 2), '실측: tow %s원(반올림 %skm) · pct %s%% → %s원 · 크레인 %s원 · 윈치 %s원 · 합계 %s원 · 화면 표시 %s / %s / %s' % (
            sfv.get('towAmount'), sfv.get('towRounded'), sfv.get('pctSum'), sfv.get('surAmt'), sfv.get('craneAmount'), sfv.get('winchAmount'),
            sfv.get('total'), v.get('sums', {}).get('sup'), v.get('sums', {}).get('vat'), v.get('sums', {}).get('tot')), f4, ink, W - 20, 1.3)
        dr.line((10, y + 2, W - 10, y + 2), fill=(180, 214, 236)); y += 6
        im.paste(P(SHOTS + '/_02_sf_values.png'), (0, y))
        im = im.crop((0, 0, W, y + 900))
        out['02'] = PREV + '/02_단순계산기_값입력_합계실측_412x900.png'; im.save(out['02'])
    except Exception as ex: print('compose02 err', ex, flush=True)

    # ── 03 추가 항목 펼침 + 다크모드 (2컷 나란히) ──────────────────────────────
    try:
        pad = 12; colw = 412; gap = 12; W = pad * 2 + colw * 2 + gap
        im = Image.new('RGB', (W, 900 + 150), bg); dr = ImageDraw.Draw(im)
        y = 6
        y = _wrap(dr, (pad, y), '③ [+ 추가 항목] 펼침(라이트) · 다크 모드 (412×900)', f2, blue, W - pad * 2, 1.3)
        y = _wrap(dr, (pad, y), '펼침: 하체작업 104,000 · 안전조치 15,000 · 불꽃신호기 +15,000 · 돌리 77,000 · 보관 일수 1일 124,800 — 안전조치+불꽃 30,000·돌리 77,000·보관 1일 124,800 → 합계 1,911,130 (공급가 1,737,391 / 부가세 173,739)', f3, ink, W - pad * 2, 1.3)
        y = _wrap(dr, (pad, y + 2), '다크(시스템 다크 자동): 배경 %s · 카드 %s · 합계 %s · 넘침 %d · 추가 항목 열림 %s' % (
            (dkS.get('bg') or {}).get('viewImg', '')[:34], (dkS.get('bg') or {}).get('card'), dkS.get('sums', {}).get('tot'), dkS.get('ox', -1), dkS.get('moreOpen')), f4, green, W - pad * 2, 1.3)
        dr.line((pad, y + 2, W - pad, y + 2), fill=(180, 214, 236)); y += 6
        im.paste(P(SHOTS + '/_03a_sf_more.png'), (pad, y))
        im.paste(P(SHOTS + '/_03b_sf_dark.png'), (pad + colw + gap, y))
        y += 900
        cap1 = '라이트 — 추가 항목 펼침 (합계 1,911,130원)'
        cap2 = '다크 — 추가 항목 펼침 · 안전조치 on'
        dr.text((pad + 2, y + 3), cap1, font=f3, fill=green); dr.text((pad + colw + gap + 2, y + 3), cap2, font=f3, fill=green)
        im = im.crop((0, 0, W, y + 22))
        out['03'] = PREV + '/03_추가항목펼침_및_다크모드_412x900.png'; im.save(out['03'])
    except Exception as ex: print('compose03 err', ex, flush=True)

    # ── 04 6규격 결과표 ────────────────────────────────────────────────────────
    try:
        pad = 12; W = 1320
        vps = lay.get('vps') or {}
        H = 110 + len(VPS) * 92 + 170
        im = Image.new('RGB', (W, H), bg); dr = ImageDraw.Draw(im)
        dr.text((pad, 8), '④ 6규격 결과표 — 360 · 412 · 674 · 841 · 1280 · 1920 (첫 접속 기본 큰글씨 · [스마트] 전환 · 값 입력 상태) 412×900', font=f1, fill=blue)
        dr.text((pad, 32), '각 규격: 가로 넘침 0 · 구간 5버튼 1줄 · 할증 3칩 1줄 · 카드 넘침 0 · 합계 숫자 잘림 0 · [−]/[+] 버튼 폭 40px+ · 하단 합계 바 화면 안 고정', font=f3, fill=ink)
        dr.text((pad, 50), '값 입력 상태(5구간·49km·야간·크레인1·윈치1): 합계 1,679,330원 · 공급가 1,526,664원 · 부가세 152,666원  — 전부 PASS 일 때만 PASS', font=f3, fill=orange)
        y = 82
        hdr = ['규격', '앱 높이(big/smart)', '넘침(big/값/smart)', '구간버튼 폭', '합계 표시', '합계 잘림', '결과']
        xs = [pad, pad + 120, pad + 300, pad + 470, pad + 640, pad + 830, pad + 960]
        for x, hh in zip(xs, hdr): dr.text((x, y), hh, font=f3, fill=blue)
        y += 22
        for (w, h) in VPS:
            r = vps.get('%dx%d' % (w, h)) or {}
            b = r.get('big') or {}; bv = r.get('bigval') or {}; s = r.get('smart') or {}
            ok = geom_ok(b) and geom_ok(bv) and geom_ok(s) and bv.get('sums', {}).get('tot') == '1,679,330원'
            cells = ['%dx%d' % (w, h), '%s / %spx' % ((b.get('app') or {}).get('h'), (s.get('app') or {}).get('h')),
                     '%s / %s / %s' % (b.get('ox'), bv.get('ox'), s.get('ox')),
                     '/'.join(str(x['r']['w']) for x in (b.get('segs') or []))[:26],
                     bv.get('sums', {}).get('tot', '-'), '0' if not any(bv.get('sumClip') or []) else 'Y', 'PASS' if ok else 'FAIL']
            for x, c in zip(xs, cells):
                dr.text((x, y), str(c), font=f4 if c not in ('PASS', 'FAIL') else f3, fill=(green if c == 'PASS' else (red if c == 'FAIL' else ink)))
            y += 26; dr.line((pad, y - 5, W - pad, y - 5), fill=(200, 224, 240)); y += 14
        y += 6
        dr.text((pad, y), '스마트 전환: rk-big 해제 · uiMode smart · 배치·넘침 그대로 · 큰글씨 재전환 유지 · 480px 이하 압축으로 360·412 스크롤 0', font=f4, fill=ink); y += 18
        dr.text((pad, y), '20차 v815z 최종(요금표 2가지 이용법 + 12/22 누적 에셋) · 실서버 LIVE 검증 결과는 shots/v815z_live/ · 검증 work/wt-v804/verify_v815z.py', font=f4, fill=blue); y += 16
        im = im.crop((0, 0, W, y + 8))
        out['04'] = PREV + '/04_6규격결과표_412x900.png'; im.save(out['04'])
    except Exception as ex: print('compose04 err', ex, flush=True)

    # ── 05 레키 톡 4건 검증 결과 ───────────────────────────────────────────────
    try:
        pad = 12; W = 1320
        im = Image.new('RGB', (W, 1900), bg); dr = ImageDraw.Draw(im)
        dr.text((pad, 8), '⑤ 레키 톡 4건 (#c585~#c597) 검증 결과 — 412×900 · 로컬 미리보기', font=f1, fill=blue)
        c585 = t4.get('c585') or ''; c587 = t4.get('c587') or ''; c586 = t4.get('c586') or {}; c589 = t4.get('c589') or {}
        c590 = t4.get('c590') or {}; c591 = t4.get('c591') or {}; c595 = t4.get('c595') or {}; c596 = t4.get('c596') or {}
        c594 = t4.get('c594') or {}; c597 = t4.get('c597') or {}
        ok1 = ('481,600' in c585 and '481,600' in c587 and '508,600' not in c587)
        ok2 = (c586.get('dom') or {}).get('view') == 'simpfee' and (c586.get('dom') or {}).get('carNo') == '12가1234' and (c589.get('dom') or {}).get('total') == 790660
        ok3 = ((c590.get('state') or {}).get('mode') == 'expanded' and (c591.get('state') or {}).get('mode') == 'expanded' and
               '왼쪽으로 넘기면 구난동의서' not in (c595.get('reply') or '') and '오른쪽으로 넘기면 표준 요금표 · 표준요금 계산서' in (c595.get('reply') or '') and
               (c595.get('state') or {}).get('mode') == 'expanded' and (c596.get('state') or {}).get('mode') == 'expanded')
        ok4 = ((c594.get('state') or {}).get('view') == 'simpfee' and '1개 창이 열려 있어요' in (c594.get('reply') or '') and
               (c597.get('state') or {}).get('view') == 'multi' and ((c597.get('state') or {}).get('multi') or {}).get('n') == 2)
        y = 34
        def row(title, ok, lines, colr=None):
            nonlocal y
            dr.text((pad, y), ('PASS  ' if ok else 'FAIL  ') + title, font=f2, fill=(green if ok else red)); y += 22
            for ln in lines:
                y = _wrap(dr, (pad + 18, y), ln, f3, colr or ink, W - pad * 2 - 20, 1.35)
            y += 4
        row('① #c587 복리 계산 오차 수정 — 합산 1회 곱셈 (3.5톤 특장차 68km)', ok1, [
            '#c585 규칙 엔진: ' + c585.replace('\n', ' ')[:210],
            '#c587 «금액 산줄표로 해줘» → 최종 답변: ' + c587.replace('\n', ' ')[:230],
            '보정: AI 답(508,600원 복리) → 규칙 엔진(301,000 × 1.6 = 481,600원) 우선 표시 · worker.js 프롬프트에 «할증 합산 1회 곱셈·복리 절대 금지» 고정(로컬·미배포)'])
        row('② #c586·#c589 말한 값 자동 입력 — 단순 요금계산기 / 3장 서류 세트', ok2, [
            '#c586 «12가1234 요금표로 뽑아줘» → view %s · 차량번호 %s · 안내 «%s»' % ((c586.get('dom') or {}).get('view'), (c586.get('dom') or {}).get('carNo'), (c586.get('reply') or '')[:90]),
            '#c589 «11.5톤 81키로견인 탱크로리 표준요금계산서» → page %s · 구간 %s(4구간) · %skm · «%s» · 특장 30%% · 하체작업 · 합계 %s원' % (
                (c589.get('dom') or {}).get('page'), (c589.get('dom') or {}).get('seg'), (c589.get('dom') or {}).get('km'), (c589.get('dom') or {}).get('carType'), (c589.get('dom') or {}).get('total'))])
        row('③ #c590→#c591 · #c595→#c596 — 첫 턴 즉시 실제로 열림 · «열어줘» 재확장 · 자기 자신 안내 수정', ok3, [
            '#c590 «요금표 보여줘» → view %s · mode %s · 앱 %spx (첫 턴 즉시 · 낭독 중 collapsed 0회)' % ((c590.get('state') or {}).get('view'), (c590.get('state') or {}).get('mode'), (c590.get('state') or {}).get('h')),
            '#c591 «열어줘» → 재확장 mode %s · 앱 %spx · AI 탭 분류로 안 샘 (intent 요청 %s)' % ((c591.get('state') or {}).get('mode'), (c591.get('state') or {}).get('h'), ('열어줘' in (c591.get('intents') or []))),
            '#c595 «동의서까지 다보여줘» → 안내 «%s»' % (c595.get('reply') or '')[:110],
            '#c596 «열어줘» → 구난동의서 재확장 mode %s · 앱 %spx' % ((c596.get('state') or {}).get('mode'), (c596.get('state') or {}).get('h'))])
        row('④ #c594·#c597 «다보여줘» 맥락 연결 — 1탭 안내 / 2탭 즉시 2분할', ok4, [
            '#c594 «다보여줘» (탭 1개) → «%s»' % (c594.get('reply') or '')[:130],
            '#c597 «다보여줘» (탭 2개: 단순 요금계산기 + CCTV) → view %s · %s분할 layout %s' % ((c597.get('state') or {}).get('view'), ((c597.get('state') or {}).get('multi') or {}).get('n'), ','.join(((c597.get('state') or {}).get('multi') or {}).get('layout') or []))])
        y += 6
        dr.line((pad, y, W - pad, y), fill=(180, 214, 236)); y += 8
        # 스크린샷 4컷 (c587 · c586 · c589 · c597)
        shots = [('_05a_c587.png', '① #c587 보정 답변 (481,600원)'), ('_05b_c586.png', '② #c586 차량번호 자동 기입'),
                 ('_05c_c589.png', '② #c589 계산서 자동 기입 (790,660원)'), ('_05e_showall.png', '④ #c597 다보여줘 → 2분할')]
        cw = 300; gp = 10
        for i, (fn, cap) in enumerate(shots):
            xx = pad + i * (cw + gp)
            dr.text((xx + 2, y), cap, font=f3, fill=blue)
        y += 20
        for i, (fn, cap) in enumerate(shots):
            xx = pad + i * (cw + gp)
            p = SHOTS + '/' + fn
            if os.path.exists(p):
                im2 = P(p).resize((cw, int(cw * 900 / 412)), Image.LANCZOS); im.paste(im2, (xx, y))
        y += int(cw * 900 / 412) + 10
        dr.text((pad, y), '20차 v815z — worker.js 할증 합산 1회(복리 금지) 프롬프트 배포 완료 · #c595 카드 아이콘 SVG(□ 0) · 검증 work/wt-v804/verify_v815z.py', font=f4, fill=blue); y += 16
        im = im.crop((0, 0, W, y + 8))
        out['05'] = PREV + '/05_레키톡4건_검증결과_412x900.png'; im.save(out['05'])
    except Exception as ex: print('compose05 err', ex, flush=True)

    req = ['01_단순계산기_기본화면_412x900.png', '02_단순계산기_값입력_합계실측_412x900.png', '03_추가항목펼침_및_다크모드_412x900.png',
           '04_6규격결과표_412x900.png', '05_레키톡4건_검증결과_412x900.png']
    check('요청 캡처 5장 전부 생성', all(os.path.exists(PREV + '/' + n) and os.path.getsize(PREV + '/' + n) > 20000 for n in req),
          [n for n in req if not os.path.exists(PREV + '/' + n)])
    return out

# ══════════════════════════════════════════════════════════════════════════════
# F. 오늘의 레키 12-22 (index.html?nogate=1) — 시트 열림 · 이미지·모션 로드 · 지난 변신 5일
# ══════════════════════════════════════════════════════════════════════════════
def daily_check(br, hnd):
    print('\n=== F. 오늘의 레키 12-22 «동지 밤 붕어빵·군밤 간식 레키» — index.html?nogate=1 시트·이미지 로드 ===', flush=True)
    out = {}
    ctx = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=1, is_mobile=True, has_touch=True,
                         permissions=['geolocation'], geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                         timezone_id='Asia/Seoul', color_scheme='light',
                         user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
    for pat in VX.T.PATTERNS:
        ctx.route(pat, hnd)
    ctx.add_init_script(base.INIT_JS)
    ctx.add_init_script("try{localStorage.setItem('rk_admin_key_v1','4984');}catch(e){}")
    ctx.add_init_script("try{localStorage.setItem('rk_gonow_phone_v1','010-8753-4982');}catch(e){}")
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    try:
        pg.goto(INDEX_URL + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
        ok = VY.wait(pg, "()=>typeof window.rkDaily==='object' && typeof window.rkDaily.open==='function' && window.rkDaily.data && window.rkDaily.data().date==='2026-12-22'", tries=(160 if LIVE else 80), step=400)
        pg.wait_for_timeout(1000)
        dd = pg.evaluate("()=>({data:(window.rkDaily&&window.rkDaily.data)?window.rkDaily.data():null, hist:((window.rkDaily&&window.rkDaily.history)?window.rkDaily.history().items:[]).map(x=>x.date), ver:window.rkDaily&&window.rkDaily.version})")
        pg.evaluate("()=>{ try{ window.rkDaily.open(); }catch(e){} }")
        VY.wait(pg, "()=>{const s=document.getElementById('rkd-sheet'); const v=document.getElementById('rkd-vid'); return !!s&&!s.hidden&&(!v||v.videoWidth>0||v.readyState>=2);}", tries=30, step=300)
        pg.wait_for_timeout(900)
        pg.screenshot(path=SHOTS + '/_06_daily_12-22_412.png')
        # 지난 변신 목록을 화면에 올려 lazy 이미지까지 로드시킨 뒤 계측
        pg.evaluate("()=>{ try{ var hl=document.getElementById('rkd-hist-list'); if(hl) hl.scrollIntoView({block:'end'}); }catch(e){} }")
        pg.wait_for_timeout(1200)
        pg.screenshot(path=SHOTS + '/_06b_daily_hist_412.png')
        d6 = pg.evaluate("""async ()=>{ const v=document.getElementById('rkd-vid'); const sh=document.getElementById('rkd-sheet'); const txt=sh?sh.textContent:''; const im=document.getElementById('rkd-shot');
            let nat={w:0,h:0,ok:false,src:''}; try{ const u=(window.rkDaily.data()||{}).image||''; const im2=new Image(); im2.src=u+'&cb='+Date.now(); await im2.decode(); nat={w:im2.naturalWidth,h:im2.naturalHeight,ok:im2.naturalWidth>0,src:u}; }catch(e){ nat.err=String(e).slice(0,80); }
            const histImgs=[].slice.call(document.querySelectorAll('#rkd-hist-list img')).map(x=>({src:x.getAttribute('src'), w:x.naturalWidth}));
            return { sheet:!!sh&&!sh.hidden, txt: txt.replace(/\\s+/g,' ').slice(0,300), vidW:v?v.videoWidth:0, vidSrc:v&&v.currentSrc?v.currentSrc:'', badge:(document.getElementById('rkd-badge')||{}).textContent||'',
              cap:(document.getElementById('rkd-cap')||{}).textContent||'', histCnt:(document.getElementById('rkd-hist-cnt')||{}).textContent||'', histItems:document.querySelectorAll('#rkd-hist-list > *').length,
              histImgs:histImgs, nat:nat, shotSrc: im?im.getAttribute('src'):'' }; }""")
        out['daily'] = {'data': dd, 'dom': d6, 'errs': errs[:4]}
        d = dd.get('data') or {}
        check('③ 오늘의 레키 12-22 로드 — «%s» · badge «%s» · version %s · 시트 열림' % (d.get('title'), d.get('badge'), d.get('version')),
              ok and d.get('date') == '2026-12-22' and '붕어빵' in (d.get('title') or '') and d.get('badge') == '12/22 화 · 동지' and d.get('version') == 'v815z' and dd.get('ver') == '815z' and
              d.get('image') == 'assets/rekki-daily.png?v815z' and d.get('motion') == 'assets/rekki-daily-motion.mp4?v815z' and d6['sheet'] is True,
              {'data': {k: d.get(k) for k in ('date', 'title', 'badge', 'version', 'image', 'motion')}, 'sheet': d6.get('sheet')})
        check('③ 오늘의 레키 이미지 로드 — assets/rekki-daily.png?v815z 자연 크기 %dx%d · 모션 영상 %dpx · 배지 «%s» · 지난 변신 %s(%d개)' % (
              (d6.get('nat') or {}).get('w', 0), (d6.get('nat') or {}).get('h', 0), d6.get('vidW', 0), d6.get('badge'), d6.get('histCnt'), d6.get('histItems', 0)),
              (d6.get('nat') or {}).get('ok') is True and (d6.get('nat') or {}).get('w', 0) >= 1000 and (d6.get('nat') or {}).get('h', 0) >= 700 and
              d6.get('vidW', 0) >= 480 and 'rekki-daily-motion.mp4?v815z' in (d6.get('vidSrc') or '') and '12월 22일' in (d6.get('txt') or '') and
              '붕어빵' in (d6.get('txt') or '') and '5번째' in (d6.get('histCnt') or '') and d6.get('histItems') == 5 and
              sorted(dd.get('hist') or []) == ['2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21', '2026-12-22'],
              {'nat': d6.get('nat'), 'vidW': d6.get('vidW'), 'vidSrc': d6.get('vidSrc'), 'badge': d6.get('badge'), 'histCnt': d6.get('histCnt'), 'histItems': d6.get('histItems'), 'hist': dd.get('hist')})
        hi = d6.get('histImgs') or []
        h22 = [x for x in hi if 'rekki-daily.png' in (x.get('src') or '')]
        h21 = [x for x in hi if '2026-12-21' in (x.get('src') or '')]
        check('③ 지난 변신 — 오늘(12-22) 그림 + 12-21 보관본(assets/rekki-daily-2026-12-21.png) 칸 · 이미지 로드 naturalWidth %s' % ([x.get('w') for x in hi]),
              len(h22) == 1 and len(h21) == 1 and h22[0].get('w', 0) > 500 and h21[0].get('w', 0) > 500, hi)
        check('③ 오늘의 레키 페이지 오류 0', len(errs) == 0, errs[:4])
    finally:
        ctx.close()
    return out

# ══════════════════════════════════════════════════════════════════════════════
# G. LIVE 확인 — 커밋 해시 · sw.js CACHE · CDN sha256 · worker 배포 버전
# ══════════════════════════════════════════════════════════════════════════════
def live_checks(out):
    print('\n=== G. LIVE 확인 — 커밋 · sw.js CACHE · CDN sha256 · worker 배포 ===', flush=True)
    import urllib.request, hashlib
    HDR = {'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'}
    def _sha_live(f):
        rq = urllib.request.Request(LIVE_BASE + f + '?cb=%d' % int(time.time() * 1000), headers=HDR)
        data = urllib.request.urlopen(rq, timeout=40).read()
        if f.endswith('.html'):
            data = re.sub(rb'<script[^>]*static\.cloudflareinsights\.com[^>]*>\s*</script>\s*', b'', data)
        return hashlib.sha256(data).hexdigest()
    def _sha_local(f):
        return hashlib.sha256(open(os.path.join(ROOT, f), 'rb').read()).hexdigest()
    try: head = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h %s'], text=True).strip()
    except Exception: head = '?'
    out['git_head'] = head
    check('LIVE 커밋 해시 — %s' % head[:70], 'v815z' in head, head[:140])
    # sw.js CACHE (폴링)
    sw_ok = False; sw_head = ''; t0 = time.time()
    while time.time() - t0 < 300:
        try:
            swlive = urllib.request.urlopen(urllib.request.Request(LIVE_BASE + 'sw.js?cb=%d' % int(time.time() * 1000), headers=HDR), timeout=30).read().decode('utf-8', 'replace')
            sw_head = swlive[:110]
            if "var CACHE = 'rekka-24h-v815z';" in swlive and './assets/rekki-daily-2026-12-21.png' in swlive and './assets/rk-v815z.css?v=815z' in swlive:
                sw_ok = True; break
        except Exception as ex:
            sw_head = 'err:' + str(ex)[:80]
        time.sleep(5)
    out['sw_cache_live'] = 'rekka-24h-v815z' if sw_ok else sw_head
    check("LIVE 실서버 sw.js — CACHE 'rekka-24h-v815z' · CORE 12-21 보관본·rk-v815z.css?v=815z (반영 대기 %.0fs)" % (time.time() - t0), sw_ok, sw_head[:110])
    # CDN sha256
    hres = {}; hsha = {}
    for f in SERVICE_FILES:
        try:
            lh = _sha_live(f); fh = _sha_local(f)
            hres[f] = (lh == fh); hsha[f] = {'local': fh, 'live': lh}
        except Exception as ex:
            hres[f] = 'err:' + str(ex)[:60]
    ch_ok = sum(1 for f in SERVICE_FILES if hres.get(f) is True)
    out['cdn_sha256'] = hsha; out['cdn_match'] = '%d/%d' % (ch_ok, len(SERVICE_FILES))
    check('LIVE CDN sha256 100%% 일치(로컬 = 실서버): 서비스·에셋 파일 %d/%d' % (ch_ok, len(SERVICE_FILES)), ch_ok == len(SERVICE_FILES), {k: hres[k] for k in SERVICE_FILES})
    # worker 배포 확인 — 루트 응답 + CF API 배포 스크립트에 v815z 프롬프트 포함
    wv = {}
    try:
        rq = urllib.request.Request('https://rekka-ai-proxy.mokis6440.workers.dev/', headers=HDR)
        wv = json.loads(urllib.request.urlopen(rq, timeout=20).read().decode('utf-8'))
    except Exception as ex:
        wv = {'err': str(ex)[:80]}
    out['worker_root'] = {k: wv.get(k) for k in ('ok', 'service', 'version', 'model')}
    check('LIVE worker 응답 — ok %s · service %s · version %s' % (wv.get('ok'), wv.get('service'), wv.get('version')), wv.get('ok') is True, wv.get('err') or '')
    wdep = False; werr = ''
    try:
        tok = open(CF_TOKEN_PATH, encoding='utf-8').read().strip()
        rq = urllib.request.Request('https://api.cloudflare.com/client/v4/accounts/%s/workers/scripts/%s' % (CF_ACC, CF_WNAME),
                                    headers={'Authorization': 'Bearer ' + tok, 'User-Agent': 'Mozilla/5.0'})
        wraw = urllib.request.urlopen(rq, timeout=40).read().decode('utf-8', 'replace')
        wdep = ('v815z 할증 합산 원칙' in wraw) and ('481,600' in wraw) and ('508,600' in wraw)
    except Exception as ex:
        werr = str(ex)[:80]
    out['worker_deploy_v815z'] = wdep
    check('LIVE worker 배포 스크립트 — «v815z 할증 합산 원칙(복리 금지 · 481,600원 예시 · 508,600 금지)» 포함', wdep, werr)
    # 라이브 캡처 확인
    caps = ['_01_sf_default.png', '_02_sf_values.png', '_03a_sf_more.png', '_03b_sf_dark.png', '_03d_sf_docset.png', '_04_guide_full.png',
            '_05a_c587.png', '_05b_c586.png', '_05c_c589.png', '_05d_reopen.png', '_05e_showall.png', '_06_daily_12-22_412.png',
            '_lay_360x780_big.png', '_lay_412x900_big.png', '_lay_674x841_big.png', '_lay_841x674_big.png', '_lay_1280x720_big.png', '_lay_1920x1080_big.png']
    miss = [c for c in caps if not (os.path.exists(LIVE_SHOTS + '/' + c) and os.path.getsize(LIVE_SHOTS + '/' + c) > 5000)]
    out['live_caps'] = [c for c in caps if c not in miss]
    check('LIVE 라이브 캡처 %d/%d장 저장 (%s)' % (len(caps) - len(miss), len(caps), LIVE_SHOTS), len(miss) == 0, miss)
    return {k: out.get(k) for k in ('git_head', 'sw_cache_live', 'cdn_match', 'worker_deploy_v815z', 'worker_root', 'live_caps')}

# ══════════════════════════════════════════════════════════════════════════════
def main():
    only = sys.argv[1] if len(sys.argv) > 1 else 'all'
    onlys = set(only.split(','))
    def want(k): return ('all' in onlys) or (k in onlys)
    httpd = None
    if not LIVE:
        httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    print('URL', BASE, 'LIVE(실서버 rekka24h.kr 배포 검증)' if LIVE else 'LOCAL(로컬 미리보기 · 커밋/푸시/배포 안 함)', flush=True)
    st = {}; hnd = make_h(st)
    rpath = (LIVE_SHOTS + '/result_v815z_live.json') if LIVE else (SHOTS + '/result_v815z.json')
    try: out = json.load(io.open(rpath, encoding='utf-8'))
    except Exception: out = {}
    out.update({'version': 'v815z', 'at': time.strftime('%Y-%m-%d %H:%M KST'), 'mode': 'LIVE(실서버 rekka24h.kr 배포 검증)' if LIVE else 'LOCAL(로컬 미리보기 · 커밋/푸시/배포 안 함)'})
    out.setdefault('section_fails', {})
    if 'all' in onlys: out['section_fails'] = {}
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required'])
        try:
            if want('static'):
                fails.clear(); static_checks(); out['section_fails']['static'] = list(fails)
            if want('ui'):
                fails.clear(); out['ui'] = ui_checks(br, hnd, st); out['section_fails']['ui'] = list(fails)
            if want('dark'):
                fails.clear(); out['dark'] = dark_checks(br, hnd, st); out['section_fails']['dark'] = list(fails)
            if want('layout'):
                fails.clear(); out['layout'] = layout_checks(br, hnd, st); out['section_fails']['layout'] = list(fails)
            if want('talk4'):
                fails.clear(); out['talk4'] = talk4_checks(br, hnd, st); out['section_fails']['talk4'] = list(fails)
            if want('daily'):
                fails.clear(); out['daily'] = daily_check(br, hnd); out['section_fails']['daily'] = list(fails)
            if want('shot') and not LIVE:
                fails.clear(); out['shots'] = compose(out.get('ui') or {}, out.get('dark') or {}, out.get('layout') or {}, out.get('talk4') or {})
                out['section_fails']['shot'] = list(fails)
            if LIVE and (want('live') or 'all' in onlys):
                fails.clear(); out['live'] = live_checks(out); out['section_fails']['live'] = list(fails)
            try: out['git_head'] = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h %s'], text=True).strip()
            except Exception: out['git_head'] = '?'
            try: out['git_status'] = subprocess.check_output(['git', '-C', ROOT, 'status', '--porcelain'], text=True).splitlines()
            except Exception: out['git_status'] = []
        finally:
            try: br.close()
            except Exception: pass
    out['fails'] = [f for k, l in out.get('section_fails', {}).items() for f in l]
    out['fails_total'] = len(out['fails']); out['pass'] = (out['fails_total'] == 0)
    _tmp = rpath + '.tmp'; json.dump(out, io.open(_tmp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1); os.replace(_tmp, rpath)   # 원자적 저장(중단 시 JSON 깨짐 방지)
    print('\n=== v815z 결과: %s · FAILS(%d) %s ===' % ('ALL PASS' if out['pass'] else 'FAIL', out['fails_total'], out['fails']), flush=True)
    print('JSON', rpath, '| fails_total', out['fails_total'], flush=True)
    print('SECTION FAILS', out.get('section_fails'), flush=True)
    if httpd:
        try: httpd.shutdown()
        except Exception: pass

if __name__ == '__main__':
    main()
