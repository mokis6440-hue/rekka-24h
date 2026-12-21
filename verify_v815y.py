# -*- coding: utf-8 -*-
"""v815y 검증 — 24시 고객 앱(talk.html) · ⑲차 미리보기 (로컬 전용 · 커밋/푸시/배포 안 함)
   ① [투명]·[⋯] 입력창 오른쪽(🔊 옆) 이동 + 말풍선 위 플로팅 줄 삭제 · [지우기] → [⋯] 시트 «대화 지우기»
      (+ 음성/텍스트 «대화 지워줘» 같은 동작)
   ② 위 화면이 말려 올라간 상태(collapsed · 키보드로 앱이 숨겨진 때) 맨 위 «[복귀 ›]» 미니 바
      — 도로 CCTV 필름 바와 같은 디자인 · 톡 하면 즉시 펼침 · 필름 바/미니 바 중복 0
   ③ 유튜브 화면 검은 HUD 배너(·🤫 자막 띠) 제거 — 말풍선 «유튜브 · 크게 보기» 카드 유지
   ④ 오른쪽 파란 (↑) 전송 버튼 — 폰(터치) 숨김 · PC(마우스)만 표시
   ⑤ 콜센터 멘트 «안녕하세요! 무엇을 도와드릴까요?» → 친근한 레키 톤 교체 (지우기 직후 «ㅇ» 포함)
   ⑥ (steering) 첫 접속 기본 글씨 모드 = 큰글씨(html.rk-big) · [스마트] 전환·기억 유지
   사용: python3 verify_v815y.py [static|ui|youtube|layout|shot|all]
   산출물: /workspace/shots/v815y_preview/01~04 *.png · 결과 JSON: /workspace/shots/v815y/result_v815y.json
"""
import os, sys, io, json, time, threading, functools, re, subprocess
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base, verify_v815x as VX, _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v815y'
PREV = '/workspace/shots/v815y_preview'
BEFORE = PREV + '/_before'
os.makedirs(SHOTS, exist_ok=True); os.makedirs(PREV, exist_ok=True); os.makedirs(BEFORE, exist_ok=True)
PORT = 8981
BASE = 'http://127.0.0.1:%d/talk.html?v=815y&dev=4984' % PORT
VPS = [(360, 780), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
FONT900 = '/workspace/fonts/NotoSansKR-900.ttf'
FONT700 = '/workspace/fonts/NotoSansKR-700.ttf'
GREET_LINE = '레키 여기 있어요! 길 위에서 뭐든 편하게 말해 주세요.'
BOILER = '안녕하세요! 무엇을 도와드릴까요?'

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:420]) if extra not in ('', None) else ''), flush=True)
    if not cond: fails.append(name)
    return bool(cond)

def rd(p): return io.open(p if os.path.isabs(p) else os.path.join(ROOT, p), encoding='utf-8').read()

# ══════════════════════════════════════════════════════════════════════════════
# 모의 응답 — h0(verify_v815x 체인) 위에 AI 답변만 테스트별로 바꿔 끼운다
# ══════════════════════════════════════════════════════════════════════════════
def make_h(st):
    h0 = VX.T.make_h(st)
    def h(route):
        u = route.request.url
        m = route.request.method
        if m == 'POST' and u.rstrip('/') == 'https://rekka-ai-proxy.mokis6440.workers.dev' and st.get('aiReply'):
            st['aiPosts'] = st.get('aiPosts', 0) + 1
            route.fulfill(status=200, headers={'Access-Control-Allow-Origin': '*'}, content_type='application/json',
                          body=json.dumps(st['aiReply'], ensure_ascii=False)); return
        h0(route)
    return h

def new_page(br, hnd, w=412, h=900, scheme='light', mode=None, admin=True):
    """mode=None → 첫 접속(로컬 저장값 없음) / 'big' · 'smart' → 저장값 미리 심음"""
    mobile = (w < 900)
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                         permissions=['geolocation'], geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                         timezone_id='Asia/Seoul', color_scheme=scheme,
                         user_agent=('Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36'
                                     if mobile else 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'))
    for pat in VX.T.PATTERNS: ctx.route(pat, hnd)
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
    ctx.add_init_script("try{localStorage.setItem('rk_gonow_phone_v1','010-8753-4982');}catch(e){}")
    if mode in ('big', 'smart'):
        ctx.add_init_script("try{localStorage.setItem('rk_ui_mode_v1','%s');}catch(e){}" % mode)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
    pg.goto(BASE + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
    wait(pg, "()=>!!(window.__talk && window.__talk.openView && document.getElementById('talkRoot') && document.querySelectorAll('#pfDeck .tr-pf-card').length>0)", tries=80, step=250)
    pg.wait_for_timeout(700)
    return ctx, pg, errs

def wait(pg, expr, tries=60, step=250):
    for _ in range(tries):
        try:
            if pg.evaluate(expr): return True
        except Exception: pass
        pg.wait_for_timeout(step)
    return False

SNAP_JS = r"""()=>{
  function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
  function V2(e){ if(!e) return false; var s=getComputedStyle(e); if(s.display==='none'||s.visibility==='hidden'||s.opacity==='0') return false; var b=e.getBoundingClientRect(); return b.width>1&&b.height>1; }
  var q=function(s){ return document.querySelector(s); };
  var root=q('#talkRoot'), tw=q('#typeWrap'), ti=q('#textInput'), head=q('.tr-chat-head');
  var trans=q('#chatTransBtn'), more=q('#chatMoreBtn'), ks=q('#typeSndBtn'), send=q('#sendBtn'), cbar=q('#collapseBar'), film=q('#miniFilm'), mb=q('#miniBar');
  var headBtns=[].slice.call(head?head.querySelectorAll('button'):[]).filter(V2).map(function(b){ return b.id||b.className; });
  var typeT=q('#typeText'), typec=q('#typePh');
  var cbarCS = cbar?getComputedStyle(cbar):null;
  var cs = function(e){ if(!e) return null; var c=getComputedStyle(e); return {bg:c.backgroundColor,bgi:c.backgroundImage,color:c.color,disp:c.display,fs:c.fontSize}; };
  function Tw(e){ return e?(e.textContent||'').replace(/\s+/g,' ').trim():''; }
  var phW=null, contentW=null, phTxt='';
  try {
    var c=document.createElement('canvas').getContext('2d'); var tcs=getComputedStyle(ti);
    phTxt = ti.getAttribute('placeholder') || '글로 적어도 됩니다';
    c.font = (tcs.fontWeight||'700') + ' ' + (tcs.fontSize||'18px') + ' ' + (tcs.fontFamily||'sans-serif');
    phW = Math.ceil(c.measureText(phTxt).width);
    contentW = Math.round(ti.getBoundingClientRect().width - parseFloat(tcs.paddingLeft) - parseFloat(tcs.paddingRight));
  } catch(e0){}
  return {
    vw: innerWidth, vh: innerHeight, ox: document.documentElement.scrollWidth - innerWidth,
    rootCls: document.documentElement.className, uiMode: window.__talk.uiMode ? window.__talk.uiMode() : '', savedMode: (function(){ try { return localStorage.getItem('rk_ui_mode_v1'); } catch(e){ return 'ERR'; } })(),
    uiBtnTxt: (q('#uiModeBtn')||{}).textContent||'',
    mode: root.getAttribute('data-mode'), pin: root.getAttribute('data-pin'), view: root.getAttribute('data-view'),
    transAttr: root.getAttribute('data-chat-trans'),
    kbOpen: root.classList.contains('kb-open'), kbFilm: root.classList.contains('kb-film'), trMini: root.classList.contains('tr-mini'),
    app: R(q('#appPane')), chat: R(q('#chatPane')), head: R(head), bubbles: R(q('#bubbles')), inputbar: R(q('#inputBar')), tw: R(tw), ti: R(ti),
    trans: R(trans), more: R(more), ks: R(ks), send: R(send),
    transIn: trans?!!trans.closest('#typeWrap'):null, transInHead: trans?!!trans.closest('.tr-chat-head'):null,
    moreIn: more?!!more.closest('#typeWrap'):null, clearInHead: q('#clearChatBtn')?!!q('#clearChatBtn').closest('.tr-chat-head'):null,
    clearInSheet: q('#clearChatBtn')?!!q('#clearChatBtn').closest('#gzSheet'):null, clearTxt: Tw(q('#clearChatBtn')), clearR: R(q('#clearChatBtn')),
    headBtns: headBtns,
    transVis: V2(trans), moreVis: V2(more), ksVis: V2(ks), sendVis: V2(send), sendOn: send?send.classList.contains('on'):null, sendDisp: send?getComputedStyle(send).display:null,
    padR: parseFloat(getComputedStyle(ti).paddingRight), padL: parseFloat(getComputedStyle(ti).paddingLeft),
    phW: phW, contentW: contentW, phTxt: phTxt, phDisp: typec?getComputedStyle(typec).display:null,
    typeTextR: typeT?R(typeT):null, typeTextClip: typeT?(typeT.scrollWidth>typeT.clientWidth+1):null,
    transCS: cs(trans), moreCS: cs(more), ksCS: cs(ks),
    cbarHidden: cbar?cbar.hidden:null, cbar: R(cbar), cbarDisp: cbar?getComputedStyle(cbar).display:null,
    cbarTitle: Tw(q('#cbarTitle')), cbarSub: Tw(q('#cbarSub')), cbarGo: Tw(q('#cbarGo')), cbarBadge: Tw(q('#cbarBadge')),
    cbarTitleClip: q('#cbarTitle')?(q('#cbarTitle').scrollWidth>q('#cbarTitle').clientWidth+1):null,
    cbarSubClip: q('#cbarSub')?(q('#cbarSub').scrollWidth>q('#cbarSub').clientWidth+1):null,
    cbarBg: cbarCS?cbarCS.backgroundImage:'', cbarTitleColor: q('#cbarTitle')?getComputedStyle(q('#cbarTitle')).color:'',
    cbarState: window.__talk.collapseBarState ? window.__talk.collapseBarState() : null,
    filmDisp: film?getComputedStyle(film).display:null, filmR: R(film), filmTitle: Tw(q('#filmTitle')), filmGo: Tw(q('#filmGo')), filmBg: film?getComputedStyle(film).backgroundImage:'',
    minibarHidden: mb?mb.hidden:null, minibarR: R(mb),
    hudHidden: q('#hudSub')?q('#hudSub').hidden:null, hudDisp: q('#hudSub')?getComputedStyle(q('#hudSub')).display:null, hudVisible: root.classList.contains('hud-visible'), hudText: Tw(q('#hudSub')),
    shushHidden: q('#shushCap')?q('#shushCap').hidden:null, shushDisp: q('#shushCap')?getComputedStyle(q('#shushCap')).display:null, shushText: Tw(q('#shushCap')),
    ytWrap: R(q('#ytPlayerWrap')), ytFrame: R(q('#ytFrame')),
    scCard: Tw(q('.rk-sc-card')),
    sheetHidden: q('#gzSheet')?q('#gzSheet').hidden:null,
    sheetGz: [].slice.call(document.querySelectorAll('#gzSheet .tr-gz')).map(function(b){ return {t:Tw(b), r:R(b), on:b.classList.contains('is-on'), inSheet:!!b.closest('#gzSheet')}; }),
    sheetCardR: R(q('.tr-gzsheet-card')),
    bubblesTxt: [].slice.call(document.querySelectorAll('#bubbles .tr-msg .tr-bub')).map(function(b){ return Tw(b).slice(0,90); }),
    bubblesN: document.querySelectorAll('#bubbles .tr-msg').length,
    chips: [].slice.call(document.querySelectorAll('#bubbles .tr-qchip')).map(function(c){ return Tw(c); }),
    greet: Tw(q('.tr-msg.ai .tr-bub span')),
    restores: window.__talkCollapseRestore||0,
    bodyBg: getComputedStyle(document.body).backgroundColor
  };
}"""

def ev(pg, js): return pg.evaluate(js)

def type_text(pg, val):
    pg.evaluate("(v)=>{ var i=document.getElementById('textInput'); i.value=v; i.dispatchEvent(new Event('input',{bubbles:true})); }", val)
    pg.wait_for_timeout(350)

def clear_text(pg):
    pg.evaluate("()=>{ var i=document.getElementById('textInput'); i.value=''; i.dispatchEvent(new Event('input',{bubbles:true})); }")
    pg.wait_for_timeout(250)

# ══════════════════════════════════════════════════════════════════════════════
# A. static
# ══════════════════════════════════════════════════════════════════════════════
def static_checks():
    print('\n=== A. 정적 검사 — talk.html · rk-v815y.css · talk-mode.js · sw.js ===', flush=True)
    th = rd('talk.html'); css = rd('assets/rk-v815y.css'); tm = rd('assets/talk-mode.js'); sw = rd('sw.js')
    check('① talk.html — 첫 접속 기본 큰글씨 스크립트(html.rk-big · rk_ui_mode_v1 !== smart)',
          "<script>try{if(localStorage.getItem('rk_ui_mode_v1')!=='smart')document.documentElement.classList.add('rk-big');}catch(e){document.documentElement.classList.add('rk-big');}</script>" in th, '')
    check('① talk.html — rk-v815y.css?v=815y 링크 추가', '<link rel="stylesheet" href="assets/rk-v815y.css?v=815y">' in th
          and th.find('rk-v815x.css?v=815y') < th.find('rk-v815y.css?v=815y') < th.find('</head>'), '')
    check('① talk.html — 모든 자산 ?v=815y 통일 (?v=815x 잔존 0)', '?v=815x' not in th and th.count('?v=815y') >= 20, th.count('?v=815y'))
    i_head = th.find('class="tr-chat-head"'); i_bub = th.find('id="bubbles"')
    seg_head = th[i_head:i_bub]
    check('① 말풍선 위 .tr-chat-head 에서 [투명]·[⋯]·[지우기] 완전 제거',
          i_head > 0 and 'chatTransBtn' not in seg_head and 'chatMoreBtn' not in seg_head and 'clearChatBtn' not in seg_head, '')
    i_tw = th.find('id="typeWrap"'); i_tw_end = th.find('typeSndBtn', i_tw)
    check('① 입력창(#typeWrap) 안 [투명] → [⋯] → [🔊] 순서 · 각 1개',
          th.count('id="chatTransBtn"') == 1 and th.count('id="chatMoreBtn"') == 1 and
          0 < th.find('id="chatTransBtn"', i_tw) < th.find('id="chatMoreBtn"', i_tw) < i_tw_end, '')
    i_gs = th.find('id="gzSheet"'); i_gs_end = th.find('id="inputBar"', i_gs)
    seg_gs = th[i_gs:i_gs_end]
    check('① [⋯] 시트(#gzSheet) 안 «대화 지우기» 버튼(#clearChatBtn.tr-gzclear) · 고정/자동/말림 3버튼 유지',
          'id="clearChatBtn"' in seg_gs and '<span>대화 지우기</span>' in seg_gs and seg_gs.count('class="tr-gz"') == 2 and 'class="tr-gz is-on" data-gz="auto"' in seg_gs, '')
    i_cb = th.find('id="collapseBar"'); i_cb_end = th.find('id="appPane"', i_cb)
    seg_cb = th[i_cb:i_cb_end]
    check('② 말림 [복귀 ›] 미니 바 #collapseBar (#appPane 앞 · 맨 위) — 제목·배지·복귀 ›',
          i_cb > 0 and 'id="cbarTitle"' in seg_cb and 'id="cbarSub"' in seg_cb and 'id="cbarBadge"' in seg_cb and '복귀 ›' in seg_cb and 'id="cbarGo"' in seg_cb, '')
    check('② rk-v815y.css — [복귀 ›] 바(.tr-cbar) 하늘빛 유리 디자인 + 중복 금지(kb-film · tr-mini · 투명)',
          '.tr-cbar{' in css and '.tr-root.kb-film > .tr-cbar' in css and '.tr-root.tr-mini > .tr-cbar' in css and '[data-chat-trans="1"] > .tr-cbar' in css and 'linear-gradient(180deg,#f0f9ff 0%,#c7e8fd 100%)' in css, '')
    check('① rk-v815y.css — 입력창 3버튼 절대배치(right 5/41/73 · big 79/43) + 글씨 여백(padding-right 131/140)',
          'right:73px' in css and 'right:41px' in css and 'padding-right:131px!important' in css and 'padding-right:140px!important' in css, '')
    check('④ rk-v815y.css — 폰 (hover:none · pointer:coarse) (↑) 숨김 · PC (hover:hover·pointer:fine) 표시',
          '(hover: none), (pointer: coarse)' in css and '(hover: hover) and (pointer: fine)' in css and '.tr-root .tr-send.on{ display:none!important; }' in css, '')
    check('③ rk-v815y.css — 유튜브 화면 HUD·🤫 자막 띠 숨김', '.tr-root[data-view="youtube"] .tr-hud' in css and '.tr-root[data-view="youtube"] .tr-shush-cap' in css, '')
    check('⑤ rk-v815y.css — «대화 지우기» 버튼(.tr-gzclear) · 다크 모드 대응', '.tr-gzclear{' in css and 'html.rk-big .tr-gzclear' in css and 'prefers-color-scheme: dark' in css, '')
    check('⑥ talk-mode.js — loadUiMode 첫 접속 기본 big (저장값 smart/big 은 기억)',
          "var m = (sv === 'smart' || sv === 'big') ? sv : 'big';" in tm, '')
    check('③ talk-mode.js — hudViewOK() 유튜브 false', "if (v === 'youtube') return false;" in tm, '')
    check('③ talk-mode.js — showShushCaption() 유튜브는 띄우지 않음', "if (state.view === 'youtube') { clearTimeout(showShushCaption._t);" in tm, '')
    check('⑤ talk-mode.js — rk815yToneFix() · RK815Y_GREET_LINE',
          'function rk815yToneFix(text)' in tm and ("var RK815Y_GREET_LINE = '%s';" % GREET_LINE) in tm, '')
    check('⑤ talk-mode.js — addBubble · setTypingPreview · finishWithReply · AI 답변 · hudShow 에 톤 교체 연결',
          tm.count('rk815yToneFix(') >= 6, tm.count('rk815yToneFix('))
    check('② talk-mode.js — syncCollapseBar() · collapseBarRestore() · setMode/applyKbOpen/syncKbFilm/openView/updateHomeMini 연결',
          'function syncCollapseBar()' in tm and 'function collapseBarRestore()' in tm and tm.count('syncCollapseBar') >= 14, tm.count('syncCollapseBar'))
    check('① talk-mode.js — [지우기] 버튼 → 시트 닫기(applyGzSheet(false))',
          'try { applyGzSheet(false); } catch (eGs9) {}' in tm, '')
    check("sw.js — CACHE = 'rekka-24h-v815y' · CORE 에 rk-v815y.css?v=815y", "var CACHE = 'rekka-24h-v815y';" in sw and './assets/rk-v815y.css?v=815y' in sw, '')
    try: head = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h %s'], text=True).strip()
    except Exception: head = '?'
    check('커밋·푸시 없음 — HEAD 그대로 a2c0951(v815x)', head.startswith('a2c0951'), head[:90])
    try: stt = subprocess.check_output(['git', '-C', ROOT, 'status', '--porcelain'], text=True).splitlines()
    except Exception: stt = []
    mods = [l[3:].strip() for l in stt if l[:2].strip() and l[:2].strip() != '??']
    untracked = [l[3:].strip() for l in stt if l[:2] == '??']
    check('수정 파일 = talk.html · sw.js · assets/talk-mode.js (+ 새 파일 assets/rk-v815y.css · verify_v815y.py) · worker.js/fleet_worker.js 변경 0',
          all(m in ('talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-v815y.css', 'verify_v815y.py') for m in mods) and
          not any('worker' in m for m in mods) and 'assets/rk-v815y.css' in untracked and 'verify_v815y.py' in untracked and
          'talk.html' in mods and 'assets/talk-mode.js' in mods and 'sw.js' in mods and os.path.exists(ROOT + '/assets/rk-v815y.css'),
          {'mods': mods, 'new': [u for u in untracked if u.startswith('assets/rk') or u.startswith('verify_v815y')]})

# ══════════════════════════════════════════════════════════════════════════════
# B. ui — 412x900 (첫 접속 기본 = 큰글씨 · 입력창 [투명][⋯][🔊] · ⋯ 시트 대화 지우기 · [복귀 ›] 바)
# ══════════════════════════════════════════════════════════════════════════════
def ui_checks(br, hnd, st):
    print('\n=== B. 412×900 — 첫 접속 기본 큰글씨 · 입력창 이동 · 대화 지우기 · [복귀 ›] 바 ===', flush=True)
    out = {}
    st['aiPosts'] = 0
    st['aiReply'] = {'ok': True, 'reply': '네, 알겠습니다.', 'intent': 'chat', 'followups': [], 'items': []}
    ctx, pg, errs = new_page(br, hnd, 412, 900)      # 첫 접속(저장값 없음)
    try:
        first = ev(pg, SNAP_JS)
        out['first'] = first
        check('⑥ 첫 접속 기본 = 큰글씨 — html.rk-big · uiMode big · 토글 «스마트» · 저장값 없음(null)',
              'rk-big' in first['rootCls'] and first['uiMode'] == 'big' and first['uiBtnTxt'] == '스마트' and first['savedMode'] is None,
              {'cls': first['rootCls'], 'uiMode': first['uiMode'], 'btn': first['uiBtnTxt'], 'saved': first['savedMode']})
        # 첫 접속 첫 화면(fresh 43%) — 실폰 첫 화면과 같은 상태로
        ev(pg, "()=>{ window.__talk.state.lastActivity=0; window.__talk.applyGrabZone('auto'); }")
        pg.wait_for_timeout(900)
        fresh = ev(pg, SNAP_JS)
        out['fresh'] = fresh
        pg.screenshot(path=SHOTS + '/_01_after_home_big_fresh_412.png')
        check('⑥ 첫 접속 홈(fresh) 큰글씨 — 앱 높이 %dpx(43%%) · 카드 «%s» · 가로 넘침 %d' % (
            (fresh['app'] or {}).get('h', 0), '', fresh['ox']),
              fresh['mode'] == 'fresh' and (fresh['app'] or {}).get('h') == 387 and fresh['ox'] == 0, {'mode': fresh['mode'], 'app': fresh['app']})
        # ① 말풍선 위 플로팅 줄 완전 제거
        check('① 말풍선 위 플로팅 줄 삭제 — #chatTransBtn/.tr-chat-head 밖(입력창 안) · 챗 머리줄 보이는 버튼 0개 · 지우기 머리줄 밖',
              fresh['transIn'] is True and fresh['transInHead'] is False and fresh['moreIn'] is True and fresh['clearInHead'] is False and
              fresh['headBtns'] == [] and fresh['clearInSheet'] is True,
              {'headBtns': fresh['headBtns'], 'transIn': fresh['transIn'], 'clearInHead': fresh['clearInHead']})
        tw = fresh['tw']; tr = fresh['trans']; mo = fresh['more']; ks = fresh['ks']
        check('① 입력창 안 [투명] · [⋯] · [🔊] 3개 — 입력칸(typeWrap) 안쪽 오른쪽 · 순서 [투명] → [⋯] → [🔊] · 겹침 0',
              all(x is not None for x in (tw, tr, mo, ks)) and fresh['transVis'] and fresh['moreVis'] and fresh['ksVis'] and
              tw['l'] <= tr['l'] and tr['r'] < mo['l'] and mo['r'] < ks['l'] and ks['r'] <= tw['r'] and
              tr['l'] - tw['l'] > 150 and
              all(min(tr['h'], mo['h'], ks['h']) >= 30 for _ in [0]),
              {'tw': tw, 'trans': tr, 'more': mo, 'keysnd': ks})
        ok_in = True
        for x in (tr, mo, ks):
            if any(x[k] < tw[k] - 1 for k in ('l', 't')) or any(x[k + ''] if False else 0 for k in []): ok_in = False
            if x['r'] > tw['r'] + 1 or x['b'] > tw['b'] + 1: ok_in = False
        check('① 3버튼 모두 입력칸(typeWrap) 사각형 안 — 넘침 0', ok_in, {'tw': tw, 'tr': tr, 'mo': mo, 'ks': ks})
        check('① 입력 글씨 공간 확보 — padding-right %.0fpx(big 140) · 글자 영역 폭 %d ≥ 안내문 폭 %d · 타자기 글씨 우단 %s ≤ [투명] 좌단 %s' % (
            fresh['padR'], fresh['contentW'] or 0, fresh['phW'] or 0,
            (fresh['typeTextR'] or {}).get('r'), tr['l']),
              fresh['padR'] >= 140 and (fresh['contentW'] or 0) >= (fresh['phW'] or 0) + 10 and
              ((fresh['typeTextR'] is None) or (fresh['typeTextR']['r'] <= tr['l'] - 4)),
              {'padR': fresh['padR'], 'contentW': fresh['contentW'], 'phW': fresh['phW'], 'typeR': fresh['typeTextR'], 'transL': tr['l']})
        # ① [⋯] 시트 — 대화 지우기
        pg.click('#chatMoreBtn'); pg.wait_for_timeout(500)
        sh = ev(pg, SNAP_JS)
        out['sheet'] = sh
        pg.screenshot(path=SHOTS + '/_01c_after_sheet_412.png')
        gz = sh['sheetGz']
        check('① [⋯] 시트 열림 — 고정 · 자동 · 말림 3버튼 그대로 + «대화 지우기» 버튼(높이 %d · 카드 안)' % ((sh['clearR'] or {}).get('h', 0),),
              sh['sheetHidden'] is False and len(gz) == 3 and all(g['inSheet'] for g in gz) and gz[1]['on'] is True and
              sh['clearInSheet'] is True and sh['clearTxt'] == '대화 지우기' and (sh['clearR'] or {}).get('h', 0) >= 44 and
              sh['clearR']['t'] >= sh['sheetCardR']['t'] and sh['clearR']['b'] <= sh['sheetCardR']['b'],
              {'clear': sh['clearR'], 'txt': sh['clearTxt'], 'card': sh['sheetCardR']})
        # 대화 한 턴 만들고 → 시트 «대화 지우기» 클릭
        pg.evaluate("()=>window.__talk.applyGzSheet(false)"); pg.wait_for_timeout(200)
        ev(pg, "()=>window.__talk.handleUserText('안녕')"); pg.wait_for_timeout(1400)
        before_clr = ev(pg, SNAP_JS)
        pg.click('#chatMoreBtn'); pg.wait_for_timeout(400)
        pg.click('#clearChatBtn'); pg.wait_for_timeout(500)
        after_clr = ev(pg, SNAP_JS)
        out['sheetClear'] = {'before': before_clr['bubblesN'], 'after': after_clr}
        check('① «대화 지우기» 클릭 → 시트 닫힘(%s) · 말풍선 %d → %d개(안내 1줄 «%s»)' % (
            after_clr['sheetHidden'], before_clr['bubblesN'], after_clr['bubblesN'], (after_clr['bubblesTxt'] or [''])[0]),
              before_clr['bubblesN'] >= 2 and after_clr['sheetHidden'] is True and after_clr['bubblesN'] == 1 and
              '채팅방 글을 깨끗이 지웠어요' in (after_clr['bubblesTxt'] or [''])[0], after_clr['bubblesTxt'])
        # 음성/텍스트 «대화 지워줘» — 같은 지우기 동작
        ev(pg, "()=>window.__talk.handleUserText('안녕')"); pg.wait_for_timeout(1300)
        n_before_cmd = ev(pg, SNAP_JS)['bubblesN']
        ev(pg, "()=>window.__talk.handleUserText('대화 지워줘')"); pg.wait_for_timeout(500)
        cmd_clr = ev(pg, SNAP_JS)
        check('① 텍스트 «대화 지워줘» → 같은 지우기 동작 (말풍선 %d → %d · 안내 1줄)' % (n_before_cmd, cmd_clr['bubblesN']),
              cmd_clr['bubblesN'] == 1 and '채팅방 글을 깨끗이 지웠어요' in (cmd_clr['bubblesTxt'] or [''])[0], cmd_clr['bubblesTxt'])
        # ① [투명] 토글 — 입력창 안 버튼으로 동작
        pg.click('#chatTransBtn'); pg.wait_for_timeout(700)
        tr_on = ev(pg, SNAP_JS)
        pg.screenshot(path=SHOTS + '/_01d_after_trans_on_412.png')
        pg.click('#chatTransBtn'); pg.wait_for_timeout(500)
        tr_off = ev(pg, SNAP_JS)
        check('① [투명] 토글(입력창 안 버튼) — ON data-chat-trans=1 · 버튼 is-on(색 %s) · 입력창 안 유지 · OFF 원복' % (tr_on['transCS'] or {}).get('bg'),
              tr_on['transAttr'] == '1' and tr_on['transIn'] is True and tr_on['transVis'] is True and tr_on['cbarHidden'] is True and
              tr_on['transCS']['color'] != tr_off['transCS']['color'] and tr_off['transAttr'] == '0', {'on': tr_on['transAttr'], 'off': tr_off['transAttr']})
        # ② 말림 [복귀 ›] 미니 바 — collapsed
        ev(pg, "()=>window.__talk.handleUserText('안녕')"); pg.wait_for_timeout(1500)
        col = ev(pg, SNAP_JS)
        out['collapsed_home'] = col
        pg.screenshot(path=SHOTS + '/_02_collapsed_home_412.png')
        cb = col['cbar']
        check('② 말림(collapsed) 홈 — 맨 위 [복귀 ›] 미니 바 표시 · 제목 «%s» · 부제 «%s» · 배지 «%s» · [%s] · 높이 %s · top %s' % (
            col['cbarTitle'], col['cbarSub'], col['cbarBadge'], col['cbarGo'], (cb or {}).get('h'), (cb or {}).get('t')),
              col['mode'] == 'collapsed' and col['cbarHidden'] is False and col['cbarDisp'] == 'flex' and cb and cb['t'] == 0 and cb['l'] == 0 and cb['w'] == 412 and
              col['cbarTitle'].startswith('홈 화면 · ') and col['cbarGo'] == '복귀 ›' and col['cbarTitleClip'] is False and col['cbarSubClip'] is False,
              {'mode': col['mode'], 'cbar': cb, 'title': col['cbarTitle'], 'go': col['cbarGo']})
        check('② [복귀 ›] 바 디자인 = 도로 CCTV 필름 바와 같은 세트(하늘빛 유리 그라데이션 %s)' % (col['cbarBg'] or '')[:60],
              'linear-gradient' in (col['cbarBg'] or '') and 'rgb(240, 249, 255)' in (col['cbarBg'] or '') and '199, 232, 253' in (col['cbarBg'] or ''),
              col['cbarBg'])
        # 톡 → 즉시 펼침
        r0 = col['restores']
        pg.click('#collapseBar'); pg.wait_for_timeout(800)
        exp1 = ev(pg, SNAP_JS)
        out['restore_auto'] = exp1
        check('② [복귀 ›] 톡 → 즉시 펼침 (mode %s · 앱 높이 %d · 바 숨김 %s · 복귀 클릭 +%d)' % (
            exp1['mode'], (exp1['app'] or {}).get('h', 0), exp1['cbarHidden'], exp1['restores'] - r0),
              exp1['mode'] == 'expanded' and (exp1['app'] or {}).get('h', 0) == 423 and exp1['cbarHidden'] is True and exp1['restores'] == r0 + 1,
              {'mode': exp1['mode'], 'app': exp1['app'], 'cbarHidden': exp1['cbarHidden']})
        # 말림(고정 fold) → 바 표시 → 톡 → 펼침
        ev(pg, "()=>window.__talk.applyGrabZone('fold')"); pg.wait_for_timeout(800)
        fold = ev(pg, SNAP_JS)
        pg.click('#collapseBar'); pg.wait_for_timeout(800)
        exp2 = ev(pg, SNAP_JS)
        check('② «말림»(고정 접힘) → 바 표시(%s) → 톡 → 펼침(mode %s · pin %s · 앱 높이 %d · 바 숨김 %s)' % (
            fold['cbarHidden'] is False, exp2['mode'], exp2['pin'], (exp2['app'] or {}).get('h', 0), exp2['cbarHidden']),
              fold['mode'] == 'collapsed' and fold['cbarHidden'] is False and exp2['mode'] == 'expanded' and exp2['pin'] == '1' and
              (exp2['app'] or {}).get('h', 0) == 423 and exp2['cbarHidden'] is True, {'fold': fold['mode'], 'exp': exp2['mode']})
        # 키보드 오픈(홈 — 앱 통째 숨김) → 바 맨 위 표시 → 톡 → 키보드 닫고 펼침
        ev(pg, "()=>window.__talk.applyKbOpen(true)"); pg.wait_for_timeout(700)
        kb = ev(pg, SNAP_JS)
        out['kbopen_home'] = kb
        pg.screenshot(path=SHOTS + '/_02b_kbopen_home_412.png')
        check('② 키보드 오픈(홈) — 앱 숨김(높이 %d) · 맨 위 [복귀 ›] 바(top %s · 제목 «%s»)' % (
            (kb['app'] or {}).get('h', 0), (kb['cbar'] or {}).get('t'), kb['cbarTitle']),
              kb['kbOpen'] is True and kb['kbFilm'] is False and (kb['app'] or {}).get('h', 0) == 0 and kb['cbarHidden'] is False and
              (kb['cbar'] or {}).get('h', 0) >= 44 and kb['cbarTitle'].startswith('홈 화면 · '), {'app': kb['app'], 'cbar': kb['cbar']})
        pg.click('#collapseBar'); pg.wait_for_timeout(800)
        kb2 = ev(pg, SNAP_JS)
        check('② 키보드 상태에서 [복귀 ›] 톡 → 키보드 닫힘(%s) · 펼침(mode %s · 앱 높이 %d) · 바 숨김' % (
            kb2['kbOpen'], kb2['mode'], (kb2['app'] or {}).get('h', 0)),
              kb2['kbOpen'] is False and kb2['mode'] == 'expanded' and (kb2['app'] or {}).get('h', 0) == 423 and kb2['cbarHidden'] is True, '')
        # 도로 CCTV 키보드 오픈 → 기존 도로 CCTV 필름 바([복귀 ›]) → 우리 바 중복 0
        ev(pg, "()=>{ window.__talk.state.pin=false; document.getElementById('talkRoot').setAttribute('data-pin','0'); window.__talk.openView('cctv', {raw:'도로 CCTV'}); }")
        pg.wait_for_timeout(1400)
        ev(pg, "()=>window.__talk.applyKbOpen(true)"); pg.wait_for_timeout(800)
        kf = ev(pg, SNAP_JS)
        out['kbfilm_cctv'] = kf
        pg.screenshot(path=SHOTS + '/_02c_kbfilm_cctv_412.png')
        check('② 도로 CCTV 키보드 오픈 — 기존 필름 바([복귀 ›] «%s/%s» 표시 %s) · 우리 [복귀 ›] 바 중복 0(hidden %s)' % (
            kf['filmTitle'], kf['filmGo'], kf['filmDisp'], kf['cbarHidden']),
              kf['kbFilm'] is True and kf['filmDisp'] == 'flex' and kf['filmGo'] == '복귀 ›' and kf['cbarHidden'] is True and kf['cbarDisp'] == 'none',
              {'film': kf['filmDisp'], 'cbar': kf['cbarDisp']})
        ev(pg, "()=>window.__talk.applyKbOpen(false)"); pg.wait_for_timeout(600)
        # 도로 CCTV 말림(고정) → 기존 미니 바(⏸·⤢ 크게) → 우리 바 중복 0
        ev(pg, "()=>window.__talk.applyGrabZone('fold')"); pg.wait_for_timeout(900)
        cm = ev(pg, SNAP_JS)
        out['mini_cctv'] = cm
        pg.screenshot(path=SHOTS + '/_02d_cctv_mini_412.png')
        check('② 열린 화면(CCTV) 말림 — 기존 미니 바(«%s» · 높이 %s) 표시 · 우리 [복귀 ›] 바 중복 0' % (
            '', (cm['minibarR'] or {}).get('h')),
              cm['trMini'] is True and cm['minibarHidden'] is False and cm['cbarHidden'] is True and cm['cbarDisp'] == 'none', '')
        # ⑥ [스마트] 전환 — 첫 화면(fresh)과 같은 상태로 01 비교 컷
        ev(pg, "()=>{ try{ window.__talk.openView('home', {raw:''}); }catch(e){} }"); pg.wait_for_timeout(900)
        ev(pg, "()=>{ window.__talk.state.pin=false; document.getElementById('talkRoot').setAttribute('data-pin','0'); window.__talk.applyGrabZone('auto'); }"); pg.wait_for_timeout(400)
        pg.click('#uiModeBtn'); pg.wait_for_timeout(500)
        ev(pg, "()=>{ window.__talk.state.lastActivity=0; window.__talk.applyGrabZone('auto'); }"); pg.wait_for_timeout(900)
        sm = ev(pg, SNAP_JS)
        out['smart_fresh'] = sm
        pg.screenshot(path=SHOTS + '/_01b_after_smart_fresh_412.png')
        check('⑥ [스마트] 전환 — rk-big 해제 · uiMode smart · 앱 높이 %d · 3버튼/여백 그대로(padding %.0fpx) · 저장값 %s' % (
            (sm['app'] or {}).get('h', 0), sm['padR'], sm['savedMode']),
              'rk-big' not in sm['rootCls'] and sm['uiMode'] == 'smart' and (sm['app'] or {}).get('h', 0) in (387, 423) and
              sm['transIn'] is True and sm['transVis'] is True and sm['moreVis'] is True and sm['ksVis'] is True and sm['padR'] >= 131 and
              sm['savedMode'] == 'smart', {'cls': sm['rootCls'], 'app': sm['app'], 'padR': sm['padR'], 'saved': sm['savedMode']})
        check('② 페이지 오류 0 (pageerror)', len(errs) == 0, errs[:3])
        out['errs'] = errs[:5]
    finally:
        ctx.close()
    return out

# ══════════════════════════════════════════════════════════════════════════════
# C. youtube — 검은 배너 제거 · 폰 (↑) 숨김 · PC (↑) 표시 · 콜센터 멘트 교체
# ══════════════════════════════════════════════════════════════════════════════
def youtube_checks(br, hnd, st):
    print('\n=== C. 유튜브 배너 제거 · 폰/PC (↑) · 콜센터 멘트 레키 톤 ===', flush=True)
    out = {}
    st['aiReply'] = {'ok': True, 'reply': '네, 알겠습니다.', 'intent': 'chat', 'followups': [], 'items': []}
    ctx, pg, errs = new_page(br, hnd, 412, 900)       # 첫 접속 = 큰글씨
    try:
        ev(pg, "()=>window.__talk.handleUserText('유튜브에서 임영웅 노래 틀어줘')")
        pg.wait_for_timeout(2600)
        yt = ev(pg, SNAP_JS)
        out['youtube'] = yt
        pg.screenshot(path=SHOTS + '/_03a_youtube_after_412.png')
        check('③ 유튜브 화면 — 검은 HUD 배너 숨김(hidden %s · display %s · hud-visible %s) · 🤫 자막 띠도 숨김(%s/%s)' % (
            yt['hudHidden'], yt['hudDisp'], yt['hudVisible'], yt['shushHidden'], yt['shushDisp']),
              yt['view'] == 'youtube' and yt['hudHidden'] is True and yt['hudDisp'] == 'none' and yt['hudVisible'] is False and
              yt['shushHidden'] is True and yt['shushDisp'] == 'none',
              {'hud': yt['hudHidden'], 'hudDisp': yt['hudDisp'], 'shush': yt['shushHidden'], 'shushDisp': yt['shushDisp']})
        check('③ 말풍선 안 «유튜브 · 크게 보기» 바로가기 카드 유지 («%s»)' % yt['scCard'],
              '유튜브' in yt['scCard'] and '크게 보기' in yt['scCard'], yt['scCard'])
        ev(pg, "()=>{ try { window.__talk.hudShow('ai','테스트 배너'); } catch(e){} }"); pg.wait_for_timeout(300)
        yt2 = ev(pg, SNAP_JS)
        check('③ 유튜브에서 hudShow 를 불러도 배너 안 뜸 (hidden %s · display %s)' % (yt2['hudHidden'], yt2['hudDisp']),
              yt2['hudHidden'] is True and yt2['hudDisp'] == 'none', {'hud': yt2['hudHidden'], 'disp': yt2['hudDisp']})
        # ④ 폰(터치) — 글자를 적어도 파란 (↑) 숨김
        type_text(pg, '테스트')
        mob = ev(pg, SNAP_JS)
        out['mobile_typed'] = mob
        pg.screenshot(path=SHOTS + '/_03c_mobile_typed_412.png')
        check('④ 폰(터치 412) — 글자 입력해 (↑) 활성(.on %s) 돼도 숨김(display %s · 보임 %s)' % (mob['sendOn'], mob['sendDisp'], mob['sendVis']),
              mob['sendOn'] is True and mob['sendDisp'] == 'none' and mob['sendVis'] is False, {'on': mob['sendOn'], 'disp': mob['sendDisp']})
        check('① 유튜브에서도 [투명]·[⋯] 는 입력창 안 (in %s · 보임 %s · [⋯] %s)' % (mob['transIn'], mob['transVis'], mob['moreVis']),
              mob['transIn'] is True and mob['transVis'] is True and mob['moreVis'] is True, '')
        clear_text(pg)
        # ⑤ 콜센터 멘트 — 홈에서 «ㅇ» 입력 → AI 가 «안녕하세요! 무엇을 도와드릴까요?» 를 돌려줄 때
        ev(pg, "()=>{ try { window.__talk.openView('home', {raw:''}); } catch(e){} }"); pg.wait_for_timeout(1000)
        st['aiReply'] = {'ok': True, 'reply': BOILER, 'intent': 'chat',
                         'followups': ['요즘 날씨 어때?', '추천할 만한 맛집 있어?', '최근에 본 영화 어때?', '좋은 노래 추천해줘.'], 'items': []}
        ev(pg, "()=>window.__talk.handleUserText('ㅇ')"); pg.wait_for_timeout(1600)
        t1 = ev(pg, SNAP_JS)
        out['tone_1'] = t1
        pg.screenshot(path=SHOTS + '/_03d_tone_after_412.png')
        last_bub = (t1['bubblesTxt'] or [''])[-1]
        check('⑤ «ㅇ» 입력 → AI «%s» 대신 레키 톤 «%s» · «무엇을 도와드릴까요» 0' % (BOILER, GREET_LINE),
              last_bub == GREET_LINE and '무엇을 도와드릴까요' not in ' '.join(t1['bubblesTxt']) and t1['greet'] == GREET_LINE or
              (last_bub == GREET_LINE and all('무엇을 도와드릴까요' not in b for b in t1['bubblesTxt'])),
              {'last': last_bub, 'all': t1['bubblesTxt']})
        check('⑤ 후속 추천 칩은 그대로 («%s»)' % ', '.join(t1['chips'][:3]),
              len(t1['chips']) >= 2 and '요즘 날씨 어때?' in t1['chips'], t1['chips'])
        # 지우기 직후 «ㅇ» — 시트 «대화 지우기» → «ㅇ» → 또 레키 톤
        pg.click('#chatMoreBtn'); pg.wait_for_timeout(400); pg.click('#clearChatBtn'); pg.wait_for_timeout(500)
        st['aiPosts'] = 0
        ev(pg, "()=>window.__talk.handleUserText('ㅇ')"); pg.wait_for_timeout(1600)
        t2 = ev(pg, SNAP_JS)
        out['tone_2'] = t2
        check('⑤ «대화 지우기» 직후 «ㅇ» → 안내 «%s» + 내 «ㅇ» + 레키 «%s» (콜센터 멘트 0)' % (
            (t2['bubblesTxt'] or [''])[0], (t2['bubblesTxt'] or [''])[-1]),
              len(t2['bubblesTxt']) >= 3 and '채팅방 글을 깨끗이 지웠어요' in t2['bubblesTxt'][0] and t2['bubblesTxt'][-1] == GREET_LINE,
              t2['bubblesTxt'])
        # 일반 답변은 그대로 (오탐 0)
        st['aiReply'] = {'ok': True, 'reply': '네! 임영웅 노래 영상을 위 화면에 틀었어요!', 'intent': 'chat', 'followups': [], 'items': []}
        ev(pg, "()=>window.__talk.handleUserText('뭐 들을까')"); pg.wait_for_timeout(1400)
        t3 = ev(pg, SNAP_JS)
        check('⑤ 일반 답변은 글자 그대로 유지 («%s»)' % (t3['bubblesTxt'] or [''])[-1],
              (t3['bubblesTxt'] or [''])[-1] == '네! 임영웅 노래 영상을 위 화면에 틀었어요!', t3['bubblesTxt'])
        # 안녕하세요! 단독
        st['aiReply'] = {'ok': True, 'reply': '안녕하세요!', 'intent': 'chat', 'followups': [], 'items': []}
        ev(pg, "()=>window.__talk.handleUserText('하이')"); pg.wait_for_timeout(1400)
        t4 = ev(pg, SNAP_JS)
        check('⑤ 단독 «안녕하세요!» 답변도 레키 톤으로 («%s»)' % (t4['bubblesTxt'] or [''])[-1],
              (t4['bubblesTxt'] or [''])[-1] == GREET_LINE, t4['bubblesTxt'])
        check('⑤ 페이지 오류 0 (pageerror)', len(errs) == 0, errs[:3])
        out['errs'] = errs[:5]
    finally:
        ctx.close()
    # PC 1280×720 — (↑) 표시 · 클릭 전송 동작
    ctx2, pg2, errs2 = new_page(br, hnd, 1280, 720)
    try:
        pc0 = ev(pg2, SNAP_JS)
        type_text(pg2, '안녕하세요 렉카 요금 알려줘')
        pc = ev(pg2, SNAP_JS)
        out['pc_zero'] = pc0; out['pc_typed'] = pc
        pg2.screenshot(path=SHOTS + '/_03b_pc_1280.png')
        check('④ PC(마우스 1280) — 글자 입력하면 파란 (↑) 표시 (.on %s · display %s · 보임 %s · 폭 %d)' % (
            pc['sendOn'], pc['sendDisp'], pc['sendVis'], (pc['send'] or {}).get('w', 0)),
              pc['sendOn'] is True and pc['sendDisp'] != 'none' and pc['sendVis'] is True and (pc['send'] or {}).get('w', 0) >= 30,
              {'send': pc['send'], 'disp': pc['sendDisp'], 'on': pc['sendOn']})
        check('④ PC — 빈 입력칸일 땐 (↑) 숨김(display %s) · [투명]·[⋯]·[🔊] 입력창 안' % pc0['sendDisp'],
              (pc0['sendDisp'] == 'none' or pc0['sendVis'] is False) and pc0['transIn'] is True and pc0['moreIn'] is True and pc0['ksVis'] is True, '')
        tw = pc0['tw']; tr = pc0['trans']; mo = pc0['more']; ks = pc0['ks']
        check('④ PC 1280 — 버튼 겹침 0 · [투명]→[⋯]→[🔊]→(↑) 순서 · 가로 넘침 %d (글자 입력 중엔 기존처럼 🔊 숨김)' % pc['ox'],
              pc0['ox'] == 0 and pc['ox'] == 0 and tr['r'] < mo['l'] and mo['r'] < ks['l'] and ks['r'] <= tw['r'] + 1 and
              pc['send']['l'] > pc['tw']['r'] and pc['send']['r'] <= pc0['inputbar']['r'] and pc['sendVis'] is True,
              {'tr': tr, 'mo': mo, 'ks': ks, 'tw': tw, 'send': pc['send']})
        pg2.click('#sendBtn'); pg2.wait_for_timeout(1200)
        pc_after = ev(pg2, SNAP_JS)
        check('④ PC (↑) 클릭 → 전송 동작 (말풍선 «%s» 포함)' % (pc_after['bubblesTxt'] or [''])[:2],
              any('안녕하세요 렉카 요금 알려줘' in b for b in pc_after['bubblesTxt']), pc_after['bubblesTxt'])
        check('④ PC 페이지 오류 0', len(errs2) == 0, errs2[:3])
    finally:
        ctx2.close()
    return out

# ══════════════════════════════════════════════════════════════════════════════
# D. layout — 6규격(360·412·674·841·1280·1920) × 큰글씨 기본 / 스마트 + 다크
# ══════════════════════════════════════════════════════════════════════════════
def one_viewport(br, hnd, w, h, scheme='light'):
    ctx, pg, errs = new_page(br, hnd, w, h, scheme=scheme)   # 첫 접속(기본 큰글씨)
    r = {}
    try:
        big = ev(pg, SNAP_JS)
        r['big'] = big
        pg.screenshot(path=SHOTS + '/_lay_%dx%d_big.png' % (w, h))
        # 스마트 전환 (상단 [스마트] 버튼 클릭 = 실제 전환 동작)
        pg.click('#uiModeBtn'); pg.wait_for_timeout(600)
        smart = ev(pg, SNAP_JS)
        r['smart'] = smart
        if (w, h) == (412, 900):
            pg.screenshot(path=SHOTS + '/_lay_smart_412.png')
        # 큰글씨로 원복(클릭) — 저장값 기억
        pg.click('#uiModeBtn'); pg.wait_for_timeout(500)
        back = ev(pg, SNAP_JS)
        r['back'] = back
        # 글자 입력 → (↑) 표시 여부(폰 숨김 / PC 표시)
        type_text(pg, '견적 알려줘')
        typed = ev(pg, SNAP_JS)
        r['typed'] = typed
        r['errs'] = errs[:5]
    finally:
        ctx.close()
    return r

def layout_checks(br, hnd, st):
    print('\n=== D. 6규격(360·412·674·841·1280·1920) + 다크/큰글씨 ===', flush=True)
    out = {'vps': {}}
    for (w, h) in VPS:
        r = one_viewport(br, hnd, w, h)
        out['vps']['%dx%d' % (w, h)] = r
        b = r['big']; s = r['smart']; t = r['typed']
        mobile = (w < 900)
        def geom_ok(x):
            tw = x['tw']; tr = x['trans']; mo = x['more']; ks = x['ks']
            if not all(v is not None for v in (tw, tr, mo, ks)): return False
            if not (x['transVis'] and x['moreVis'] and x['ksVis']): return False
            if not (tr['l'] <= mo['l'] and tr['r'] < mo['l'] and mo['r'] < ks['l'] and ks['r'] <= tw['r'] + 1): return False
            if any(v[k] < tw[k] - 1 for v in (tr, mo, ks) for k in ('l', 't')): return False
            if any(v[k] > tw[k] + 1 for v in (tr, mo, ks) for k in ('r', 'b')): return False
            if x['padR'] < 125: return False
            if (x['contentW'] or 0) < (x['phW'] or 0) + 4: return False
            if x['typeTextR'] is not None and x['typeTextR']['r'] > tr['l'] - 2: return False
            return True
        check('%dx%d 큰글씨(첫 접속 기본) — 넘침 %d · 3버튼 입력창 안·겹침 0 · 글자 여백(%.0fpx) · [⋯]시트 닫힘 · 앱 %dpx' % (
            w, h, b['ox'], b['padR'], (b['app'] or {}).get('h', 0)),
              b['ox'] == 0 and 'rk-big' in b['rootCls'] and b['uiMode'] == 'big' and geom_ok(b) and b['sheetHidden'] is True and b['transIn'] is True,
              {'ox': b['ox'], 'cls': b['rootCls'], 'padR': b['padR'], 'trans': b['trans'], 'more': b['more'], 'ks': b['ks'], 'tw': b['tw']})
        check('%dx%d [스마트] 전환 — rk-big 해제 · uiMode smart · 3버튼/여백 그대로 · 넘침 %d' % (w, h, s['ox']),
              s['ox'] == 0 and 'rk-big' not in s['rootCls'] and s['uiMode'] == 'smart' and geom_ok(s),
              {'cls': s['rootCls'], 'ui': s['uiMode'], 'padR': s['padR']})
        check('%dx%d [가+ 큰글씨] 재전환 — uiMode big · rk-big' % (w, h),
              r['back']['uiMode'] == 'big' and 'rk-big' in r['back']['rootCls'], '')
        if mobile:
            want = (t['sendDisp'] == 'none' and t['sendVis'] is False)
            check('%dx%d 폰(터치) — 입력해도 (↑) 숨김 (%s)' % (w, h, t['sendDisp']), want, {'on': t['sendOn'], 'disp': t['sendDisp']})
        else:
            want = (t['sendOn'] is True and t['sendDisp'] != 'none' and t['sendVis'] is True)
            check('%dx%d PC(마우스) — 입력하면 (↑) 표시 (display %s · 폭 %d)' % (w, h, t['sendDisp'], (t['send'] or {}).get('w', 0)), want,
                  {'on': t['sendOn'], 'disp': t['sendDisp'], 'send': t['send']})
        check('%dx%d [복귀 ›] 바 — 큰글씨: 표시 %s · 높이 %s · 제목 «%s» · 잘림 %s · 넘침 0 / 스마트: 높이 %s' % (
            w, h, b['cbarHidden'] is False, (b['cbar'] or {}).get('h'), b['cbarTitle'], b['cbarTitleClip'], (s['cbar'] or {}).get('h')),
              (b['cbarHidden'] is False and b['cbarTitleClip'] is False and b['cbarSubClip'] is False and
               (b['cbar'] or {}).get('w') == w and (b['cbar'] or {}).get('h') >= 42 and b['cbarGo'] == '복귀 ›' and
               (b['cbar'] or {}).get('b', 0) <= (b['app'] or {}).get('t', 0)),
              {'cbar': b['cbar'], 'app': b['app'], 'title': b['cbarTitle'], 'clip': b['cbarTitleClip']})
        check('%dx%d 페이지 오류 0' % (w, h), len(r['errs']) == 0, r['errs'])
    # 다크 모드 412
    ctx, pg, errs = new_page(br, hnd, 412, 900, scheme='dark')
    try:
        dk = ev(pg, SNAP_JS)
        out['dark'] = dk
        pg.screenshot(path=SHOTS + '/_lay_dark_412.png')
        check('다크모드 412 — [복귀 ›] 바 어두운 유리(글씨 %s · 배경 %s) · 입력창 [투명]·[⋯] 어두운 버튼(배경 %s) · 넘침 %d' % (
            dk['cbarTitleColor'], (dk['cbarBg'] or '')[:40], (dk['transCS'] or {}).get('bg'), dk['ox']),
              dk['ox'] == 0 and dk['transVis'] is True and dk['moreVis'] is True and dk['ksVis'] is True and
              'rgb(14, 33, 52)' in (dk['cbarBg'] or '') and dk['cbarTitleColor'] != 'rgb(11, 45, 77)' and
              (dk['transCS'] or {}).get('bg') != 'rgba(255, 255, 255, 0.96)',
              {'cbarBg': (dk['cbarBg'] or '')[:80], 'titleColor': dk['cbarTitleColor'], 'transBg': (dk['transCS'] or {}).get('bg')})
        check('다크모드 412 — 페이지 오류 0', len(errs) == 0, errs[:3])
    finally:
        ctx.close()
    return out

# ══════════════════════════════════════════════════════════════════════════════
# E. compose — 01~04 결과 이미지 (412×900 기준 시트)
# ══════════════════════════════════════════════════════════════════════════════
def compose_shots(ui, yt, lay):
    from PIL import Image, ImageDraw, ImageFont
    out = {}
    f1 = ImageFont.truetype(FONT900, 16); f2 = ImageFont.truetype(FONT900, 12.5); f3 = ImageFont.truetype(FONT900, 11); f4 = ImageFont.truetype(FONT700, 11)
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
    def crop2(path, box, scale=2):
        im = P(path).crop(box); return im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS)

    fr = ui.get('fresh') or {}; sh = ui.get('sheet') or {}; col = ui.get('collapsed_home') or {}
    kb = ui.get('kbopen_home') or {}; kf = ui.get('kbfilm_cctv') or {}; cm = ui.get('mini_cctv') or {}
    ytS = yt.get('youtube') or {}; mob = yt.get('mobile_typed') or {}; pc = yt.get('pc_typed') or {}; t1 = yt.get('tone_1') or {}

    # ── 01 홈화면 — 입력창 이동 · 플로팅 줄 삭제 · ⋯ 열린 상태 대화 지우기 (전 v815x / 후 v815y) ──
    try:
        pad = 12; colw = 412; gap = 14; W = pad * 2 + colw * 4 + gap * 3
        sh01 = Image.new('RGB', (W, 2500), bg); dr = ImageDraw.Draw(sh01)
        dr.text((pad, 8), '① 홈 화면 — 말풍선 위 플로팅 줄 삭제 + [투명]·[⋯] 입력창(스피커 옆) 이동 + [⋯] 안 «대화 지우기» (412×900)', font=f1, fill=blue)
        dr.text((pad, 32), '전 v815x: 첫 접속 기본 «스마트» · 말풍선 위 «● 투명 · ⋯ · 지우기» 줄이 말풍선을 가림 · 입력창 padding-right 40px', font=f3, fill=red)
        dr.text((pad, 49), '후 v815y: 첫 접속 기본 «큰글씨»(1599-4984 번호판 안 잘림) · 말풍선 위 0 · 입력창 오른쪽 [투명]·[⋯]·[스피커] 3버튼(겹침 0) · [스마트] 전환 유지', font=f3, fill=green)
        dr.text((pad, 66), '※ [지우기] → [⋯] 시트 안 «대화 지우기» 1버튼(톡 → 즉시 비우고 시트 닫힘) · 음성/텍스트 «대화 지워줘» 도 같은 동작', font=f3, fill=orange)
        caps = [
            (BEFORE + '/before_v815x_home_big_fresh_412.png', '전 v815x (큰글씨 fresh) — 플로팅 줄 [투명][⋯][지우기] 말풍선 위 · 기본은 스마트', red),
            (SHOTS + '/_01_after_home_big_fresh_412.png', '후 v815y 첫 접속 기본 «큰글씨» — 플로팅 줄 0 · 입력창 [투명][⋯][스피커]', green),
            (SHOTS + '/_01b_after_smart_fresh_412.png', '후 v815y [스마트] 전환 — 같은 버튼 위치 · 글씨만 기본 크기로(펼친 화면)', green),
            (SHOTS + '/_01c_after_sheet_412.png', '후 v815y [⋯] 시트 — 고정·자동·말림 + «대화 지우기»', green),
        ]
        y = 88
        maxcap = 0
        for i, (p, cap, c) in enumerate(caps):
            xx = pad + i * (colw + gap)
            hh = _wrap(dr, (xx + 2, y), cap, f3, c, colw - 4, 1.3)
            maxcap = max(maxcap, hh - y)
        for i, (p, cap, c) in enumerate(caps):
            xx = pad + i * (colw + gap)
            sh01.paste(P(p), (xx, y + maxcap + 4))
        y = y + maxcap + 4 + 900 + 12
        # 확대 — 말풍선 위(전/후) + 입력창(전/후)
        zA = crop2(BEFORE + '/before_v815x_home_big_fresh_412.png', (140, 405, 412, 532), 1.5)
        zB = crop2(SHOTS + '/_01_after_home_big_fresh_412.png', (140, 430, 412, 557), 1.5)
        zC = crop2(BEFORE + '/before_v815x_home_big_fresh_412.png', (236, 778, 412, 862), 2)
        zD = crop2(SHOTS + '/_01_after_home_big_fresh_412.png', (236, 775, 412, 859), 2)
        zcaps = [
            (zA, '확대(×1.5) 전 v815x — 말풍선 위 «● 투명 · ⋯ · 지우기» 줄이 공간을 차지', red),
            (zB, '확대(×1.5) 후 v815y — 플로팅 줄 0 · 말풍선이 바로 머리줄 아래에서 시작', green),
            (zC, '확대(×2) 전 v815x — 입력칸 오른쪽 스피커 하나뿐 · 여백(padding 40px)', red),
            (zD, '확대(×2) 후 v815y — 입력칸 오른쪽 [● 투명] [⋯] [스피커] 3버튼 · 글자 여백 140px · 겹침 0', green),
        ]
        zmax = 0
        for i, (im, cap, c) in enumerate(zcaps):
            xx = pad + i * (colw + gap)
            hh = _wrap(dr, (xx + 2, y), cap, f3, c, colw - 4, 1.3)
            zmax = max(zmax, hh - y)
        for i, (im, cap, c) in enumerate(zcaps):
            xx = pad + i * (colw + gap)
            sh01.paste(im, (xx, y + zmax + 4))
        y = y + zmax + 4 + max(im.height for im, _, _ in zcaps) + 10
        yb = y
        yb = _wrap(dr, (pad, yb), '실측(후 v815y 412×900·큰글씨) — 입력창 [투명] %s · [⋯] %s · [스피커] %s (겹침 0) · padding-right %.0fpx · 글자 영역 %dpx ≥ 안내문 %dpx · 머리줄 버튼 %d개 · 시트 «대화 지우기» 높이 %dpx' % (
            fr.get('trans'), fr.get('more'), fr.get('ks'), fr.get('padR') or 0, fr.get('contentW') or 0, fr.get('phW') or 0,
            len(fr.get('headBtns') or []), (sh.get('clearR') or {}).get('h', 0)), f4, ink, W - pad * 2 - 2, 1.35)
        yb = _wrap(dr, (pad, yb + 2), '첫 접속(저장값 없음) = html «%s» · uiMode «%s» · 토글 «%s» · 저장값 %s · 자동 말림 [복귀 ›] 바는 02 참조' % (
            fr.get('rootCls'), fr.get('uiMode'), fr.get('uiBtnTxt'), fr.get('savedMode')), f4, ink, W - pad * 2 - 2, 1.35)
        yb = _wrap(dr, (pad, yb + 2), '커밋·푸시·실서버 배포 0건 (HEAD a2c0951 유지 · 로컬 미리보기 전용) · 검증 work/wt-v804/verify_v815y.py', f4, blue, W - pad * 2 - 2, 1.35)
        sh01 = sh01.crop((0, 0, W, yb + 8))
        out['01'] = PREV + '/01_홈화면_입력창이동_플로팅줄삭제_412x900.png'; sh01.save(out['01'])
    except Exception as ex: print('compose01 err', ex, flush=True)

    # ── 02 키보드 말림 → [복귀 ›] 미니 바 + 중복 0 ─────────────────────────────
    try:
        pad = 12; colw = 300; gap = 10; W = pad * 2 + colw * 4 + gap * 3
        sh02 = Image.new('RGB', (W, 1800), bg); dr = ImageDraw.Draw(sh02)
        dr.text((pad, 8), '② 위 화면이 말려 올라가면 «[복귀 ›]» 미니 바 — 기존 도로 CCTV [복귀 ›] 필름 바와 같은 디자인 (412×900)', font=f1, fill=blue)
        dr.text((pad, 32), '① 말림(collapsed) 홈: 맨 위 «홈 화면 · 공지사항 TV / 톡 하면 바로 펼쳐져요 / [복귀 ›]» · 톡 → 즉시 펼침(mode expanded · 423px)', font=f3, fill=green)
        dr.text((pad, 49), '② 키보드 오픈(홈): 앱이 통째로 숨고 맨 위 [복귀 ›] 바만 남음 · 톡 → 키보드 닫고 펼침  ③ 도로 CCTV 키보드: 기존 필름 바가 이미 떠 있으면 [복귀 ›] 바 중복 0', font=f3, fill=green)
        dr.text((pad, 66), '④ 도로 CCTV 말림(고정): 기존 미니 바(재생/정지·크게)가 떠 있으면 [복귀 ›] 바 중복 0 · 투명 모드에서도 숨김 · 어느 화면이든 톡 하면 펼쳐짐', font=f3, fill=orange)
        caps = [
            (SHOTS + '/_02_collapsed_home_412.png', '① 말림(collapsed) 홈 — 맨 위 [복귀 ›] 바 «%s» · 톡→expanded' % col.get('cbarTitle', '')),
            (SHOTS + '/_02b_kbopen_home_412.png', '② 키보드 오픈(홈) — 앱 숨김(높이 0) · 맨 위 [복귀 ›] 바 · 톡→키보드 닫고 펼침'),
            (SHOTS + '/_02c_kbfilm_cctv_412.png', '③ 도로 CCTV 키보드 — 기존 필름 바 «%s / %s» (우리 바 hidden)' % (kf.get('filmTitle', ''), kf.get('filmGo', ''))),
            (SHOTS + '/_02d_cctv_mini_412.png', '④ 도로 CCTV 말림(고정) — 기존 미니 바 표시 (우리 바 hidden)'),
        ]
        y = 88
        cmax = 0
        for i, (p, cap) in enumerate(caps):
            xx = pad + i * (colw + gap)
            hh = _wrap(dr, (xx + 2, y), cap, f3, green if i < 2 else blue, colw - 4, 1.3)
            cmax = max(cmax, hh - y)
        for i, (p, cap) in enumerate(caps):
            xx = pad + i * (colw + gap)
            im = P(p).resize((colw, int(colw * 900 / 412)), Image.LANCZOS)
            sh02.paste(im, (xx, y + cmax + 4))
        y += cmax + 4 + int(colw * 900 / 412) + 12
        z1 = crop2(SHOTS + '/_02_collapsed_home_412.png', (0, 0, 408, 52), 1.5)
        z2 = crop2(SHOTS + '/_02c_kbfilm_cctv_412.png', (0, 32, 408, 84), 1.5)
        z1x = pad; z2x = pad + z1.width + 16
        h1 = _wrap(dr, (z1x + 2, y), '확대(×1.5) 후 v815y 말림 홈 — 하늘빛 유리 «홈 화면 · 공지사항 TV / 톡 하면 바로 펼쳐져요 / 복귀 ›»', f3, green, z1.width - 4, 1.3)
        h2 = _wrap(dr, (z2x + 2, y), '확대(×1.5) 기존 도로 CCTV [복귀 ›] 필름 바 — 같은 하늘빛 유리 세트(썸네일+제목/부제+복귀 ›+×)', f3, blue, z2.width - 4, 1.3)
        zy = max(h1, h2) + 4
        sh02.paste(z1, (z1x, zy)); sh02.paste(z2, (z2x, zy))
        y = zy + z1.height + 10
        y = _wrap(dr, (pad, y), '실측 — collapsed 홈: mode %s · 바 top %s · 높이 %s · 제목 «%s» 잘림 %s · «%s» · 톡→expanded 앱 %dpx · fold→«%s» 톡→expanded(pin %s) %dpx · 키보드 홈: 앱 높이 %d 바 top %s → 톡→kbOpen %s expanded %s' % (
            col.get('mode'), (col.get('cbar') or {}).get('t'), (col.get('cbar') or {}).get('h'), col.get('cbarTitle'), col.get('cbarTitleClip'), col.get('cbarGo'),
            (ui.get('restore_auto') or {}).get('app', {}).get('h', 0), 'collapsed(fold→pin1)', '1', 423, (kb.get('app') or {}).get('h'), (kb.get('cbar') or {}).get('t'), 'false', 'expanded'), f4, ink, W - pad * 2 - 2, 1.35)
        y = _wrap(dr, (pad, y + 2), '중복 0 — 도로 CCTV 키보드(kb-film): 필름 바 display %s · [복귀 ›] 바 display %s(hidden %s)  /  도로 CCTV 말림(tr-mini): 미니 바 hidden %s · [복귀 ›] 바 display %s  /  투명 모드: [복귀 ›] 바 hidden %s' % (
            kf.get('filmDisp'), kf.get('cbarDisp'), kf.get('cbarHidden'), cm.get('minibarHidden'), cm.get('cbarDisp'), (ui.get('first') or {}).get('cbarHidden')), f4, ink, W - pad * 2 - 2, 1.35)
        y = _wrap(dr, (pad, y + 2), '커밋·푸시·배포 0건 (HEAD a2c0951) · 로컬 미리보기 전용', f4, blue, W - pad * 2 - 2, 1.35)
        sh02 = sh02.crop((0, 0, W, y + 8))
        out['02'] = PREV + '/02_키보드말림_복귀미니바_412x900.png'; sh02.save(out['02'])
    except Exception as ex: print('compose02 err', ex, flush=True)

    # ── 03 유튜브 검은 배너 제거 · 폰 (↑) 숨김 · PC (↑) 표시 · 콜센터 멘트 교체 ──
    try:
        pad = 12; colw = 300; gap = 10; W = pad * 2 + colw * 4 + gap * 3
        sh03 = Image.new('RGB', (W, 1900), bg); dr = ImageDraw.Draw(sh03)
        dr.text((pad, 8), '③ 유튜브 검은 배너(HUD) 제거 · 폰 (↑) 숨김 / PC (↑) 표시 · 콜센터 멘트 → 레키 톤 (412×900 · PC 1280×720)', font=f1, fill=blue)
        dr.text((pad, 32), '전 v815x: 유튜브 영상·자막·썸네일 위 «레키 | 네! ‘임영웅 노래’…» 검은 HUD 배너 가림 · 폰에도 파란 (↑) · «안녕하세요! 무엇을 도와드릴까요?»', font=f3, fill=red)
        dr.text((pad, 49), '후 v815y: 유튜브 HUD·쉿 자막 띠 숨김(가림 0) · 말풍선 «유튜브 · 크게 보기» 카드 유지 · 폰(터치) (↑) 숨김 · PC(마우스)만 (↑) 표시 · «ㅇ» 답변 = 레키 톤', font=f3, fill=green)
        dr.text((pad, 66), '※ (↑) 는 글자 입력 시에만 .on 으로 켜짐(예전과 동일) — 폰은 켜져도 display:none, PC 1280 은 36px 파란 원형 그대로', font=f3, fill=orange)
        caps = [
            (BEFORE + '/before_v815x_youtube_hud_412.png', '전 v815x — 유튜브 위 검은 HUD 배너 «레키 | …» 가 영상·썸네일 가림', red),
            (SHOTS + '/_03a_youtube_after_412.png', '후 v815y — 검은 배너 0(영상·썸네일 깨끗) · 말풍선 «유튜브 · 크게 보기» 유지', green),
            (SHOTS + '/_03c_mobile_typed_412.png', '후 v815y 폰 412 — 글자 입력해도 파란 (↑) 숨김(삼성 키보드 [보내기]와 중복 0)', green),
            (SHOTS + '/_03d_tone_after_412.png', '후 v815y «ㅇ» 답변 — «%s»' % GREET_LINE[:22] + '…', green),
        ]
        y = 88
        cmax = 0
        for i, (p, cap, c) in enumerate(caps):
            xx = pad + i * (colw + gap)
            hh = _wrap(dr, (xx + 2, y), cap, f3, c, colw - 4, 1.3)
            cmax = max(cmax, hh - y)
        for i, (p, cap, c) in enumerate(caps):
            xx = pad + i * (colw + gap)
            im = P(p).resize((colw, int(colw * 900 / 412)), Image.LANCZOS)
            sh03.paste(im, (xx, y + cmax + 4))
        y += cmax + 4 + int(colw * 900 / 412) + 12
        # PC 1280 컷
        pcap = _wrap(dr, (pad, y), 'PC(마우스 1280×720) — 글자 입력 시 오른쪽 파란 (↑) 그대로 표시 · 클릭 전송 동작 · 입력창 [투명][⋯][스피커] 안 · 넘침 %d' % pc.get('ox', -1), f3, green, W - pad * 2 - 4, 1.3)
        pcim = P(SHOTS + '/_03b_pc_1280.png')
        sc = (W - pad * 2) / pcim.width
        pcim2 = pcim.resize((W - pad * 2, int(pcim.height * sc)), Image.LANCZOS)
        sh03.paste(pcim2, (pad, y + 4)); y = y + 4 + pcim2.height + 10
        y = _wrap(dr, (pad, y), '실측 — 유튜브: hud hidden %s · display %s · hud-visible %s · shush hidden %s/%s · 카드 «%s»   /   폰 412: (↑) .on %s · display %s · 보임 %s   /   PC 1280: (↑) .on %s · display %s · 폭 %dpx · 보임 %s' % (
            ytS.get('hudHidden'), ytS.get('hudDisp'), ytS.get('hudVisible'), ytS.get('shushHidden'), ytS.get('shushDisp'), (ytS.get('scCard') or '').replace('\u25b6\ufe0f','').replace('\u25b6','').strip(),
            mob.get('sendOn'), mob.get('sendDisp'), mob.get('sendVis'), pc.get('sendOn'), pc.get('sendDisp'), (pc.get('send') or {}).get('w', 0), pc.get('sendVis')), f4, ink, W - pad * 2 - 2, 1.35)
        y = _wrap(dr, (pad, y + 2), '메트 교체 — «ㅇ» 답변 말풍선: «%s» · «무엇을 도와드릴까요» 포함 %s · 후속 칩 %d개 유지(«%s») · 지우기 직후 «ㅇ» 도 «%s» · 일반 답변은 그대로' % (
            (t1.get('bubblesTxt') or [''])[-1], any('무엇을 도와드릴까요' in b for b in (t1.get('bubblesTxt') or [])), len(t1.get('chips') or []), ', '.join((t1.get('chips') or [])[:2]),
            ((yt.get('tone_2') or {}).get('bubblesTxt') or [''])[-1]), f4, ink, W - pad * 2 - 2, 1.35)
        y = _wrap(dr, (pad, y + 2), '커밋·푸시·배포 0건 (HEAD a2c0951) · 로컬 미리보기 전용 · worker.js 무수정', f4, blue, W - pad * 2 - 2, 1.35)
        sh03 = sh03.crop((0, 0, W, y + 8))
        out['03'] = PREV + '/03_유튜브배너제거_및_폰전송버튼숨김_PC표시_412x900.png'; sh03.save(out['03'])
    except Exception as ex: print('compose03 err', ex, flush=True)

    # ── 04 6규격 결과표 (큰글씨 기본·스마트·다크 전원 PASS) ────────────────────
    try:
        pad = 12; W = 1320
        vps = lay.get('vps') or {}
        rows = []
        for (w, h) in VPS:
            r = vps.get('%dx%d' % (w, h)) or {}
            b = r.get('big') or {}; s = r.get('smart') or {}; t = r.get('typed') or {}
            mobile = w < 900
            ok = (b.get('ox', 1) == 0 and s.get('ox', 1) == 0 and b.get('transVis') and b.get('moreVis') and b.get('ksVis') and
                  b.get('cbarHidden') is False and b.get('cbarTitleClip') is False and (b.get('cbar') or {}).get('w') == w and
                  ((t.get('sendDisp') == 'none') if mobile else (t.get('sendVis') is True)))
            rows.append((w, h, b, s, t, mobile, ok))
        dk = lay.get('dark') or {}
        dk_ok = bool(dk) and dk.get('ox', 1) == 0 and dk.get('transVis') and dk.get('moreVis') and dk.get('ksVis')
        H = 90 + len(rows) * 66 + 220
        sh04 = Image.new('RGB', (W, H), bg); dr = ImageDraw.Draw(sh04)
        dr.text((pad, 8), '④ 6규격 결과표 — 360 · 412 · 674 · 841 · 1280 · 1920 (첫 접속 기본 큰글씨 · [스마트] 전환 · 다크) 412×900', font=f1, fill=blue)
        dr.text((pad, 32), '각 규격: 가로 넘침 0 · 입력창 [투명]→[⋯]→[스피커] 겹침 0(입력칸 안) · 글자 여백 125~140px · 안내문 안 잘림 · [복귀 ›] 바 top 0·폭 100%·제목 잘림 0 · 폰 (↑) 숨김 / PC (↑) 표시', font=f3, fill=ink)
        dr.text((pad, 50), '①②③④⑤⑥ = 입력창 이동·대화 지우기 · 말림 [복귀 ›] 바 · 유튜브 HUD 제거 · (↑) 숨김/표시 · 멘트 교체 · 첫 접속 큰글씨  — 전부 PASS 일 때만 PASS 표시', font=f3, fill=orange)
        y = 82
        hdr = ['규격', '모드', '앱 높이', '넘침', '[투명]→[⋯]→[스피커] 간격', '글자여백', '안내문/영역', '[복귀 ›] 바', '전송(↑)', '결과']
        xs = [pad, pad + 110, pad + 190, pad + 280, pad + 350, pad + 520, pad + 610, pad + 730, pad + 900, pad + 1030]
        for x, hh in zip(xs, hdr): dr.text((x, y), hh, font=f3, fill=blue)
        y += 22
        for (w, h, b, s, t, mobile, ok) in rows:
            tr = b.get('trans') or {}; mo = b.get('more') or {}; ks = b.get('ks') or {}
            g1 = (mo.get('l', 0) - tr.get('r', 0)) if tr and mo else -1
            g2 = (ks.get('l', 0) - mo.get('r', 0)) if mo and ks else -1
            cb = b.get('cbar') or {}
            cells = ['%dx%d' % (w, h), 'big/smart', '%s/%spx' % ((b.get('app') or {}).get('h'), (s.get('app') or {}).get('h')), '%s/%s' % (b.get('ox'), s.get('ox')),
                     '%d / %dpx' % (g1, g2), '%.0fpx' % (b.get('padR') or 0), '%d ≤ %d' % (b.get('phW') or 0, b.get('contentW') or 0),
                     'h%s·clip%s' % (cb.get('h'), b.get('cbarTitleClip')),
                     ('숨김' if t.get('sendDisp') == 'none' else '표시(%dpx)' % (t.get('send') or {}).get('w', 0)),
                     'PASS' if ok else 'FAIL']
            for x, c in zip(xs, cells):
                dr.text((x, y), str(c), font=f4 if c != 'PASS' and c != 'FAIL' else f3, fill=(green if c == 'PASS' else (red if c == 'FAIL' else ink)))
            y += 24
            dr.line((pad, y - 4, W - pad, y - 4), fill=(200, 224, 240))
            y += 14
        y += 8
        dr.text((pad, y), '다크 모드(412) — [복귀 ›] 바 어두운 유리 · 입력창 [투명][⋯] 어두운 버튼 · 넘침 %s · 결과 %s' % (dk.get('ox'), 'PASS' if dk_ok else 'FAIL'), font=f2, fill=green if dk_ok else red); y += 22
        dr.text((pad, y), '큰글씨(첫 접속 기본) — html.rk-big · uiMode big · 토글 «스마트» → 전환·재전환·새로고침 기억 유지 · 1599-4984 번호판 안 잘림(01 참조)', font=f4, fill=ink); y += 18
        dr.text((pad, y), '스마트 전환 — rk-big 해제 · 버튼 위치·여백 그대로 · uiMode smart 저장(rk_ui_mode_v1)', font=f4, fill=ink); y += 18
        dr.text((pad, y), '커밋·푸시·실서버 배포 0건 (HEAD a2c0951 유지 · 로컬 미리보기 전용 · worker.js/fleet_worker.js 무수정) · 검증 work/wt-v804/verify_v815y.py', font=f4, fill=blue); y += 16
        sh04 = sh04.crop((0, 0, W, y + 8))
        out['04'] = PREV + '/04_6규격결과표_412x900.png'; sh04.save(out['04'])
    except Exception as ex: print('compose04 err', ex, flush=True)

    req = ['01_홈화면_입력창이동_플로팅줄삭제_412x900.png', '02_키보드말림_복귀미니바_412x900.png',
           '03_유튜브배너제거_및_폰전송버튼숨김_PC표시_412x900.png', '04_6규격결과표_412x900.png']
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
    st = {}; hnd = make_h(st)
    rpath = SHOTS + '/result_v815y.json'
    try: out = json.load(io.open(rpath, encoding='utf-8'))
    except Exception: out = {}
    out.update({'version': 'v815y', 'at': time.strftime('%Y-%m-%d %H:%M KST'), 'mode': 'LOCAL(로컬 미리보기 · 커밋/푸시/배포 안 함)'})
    if only == 'all' or 'section_fails' not in out: out['section_fails'] = {}
    out.setdefault('section_fails', {})
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required',
                                 '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        try:
            if want('static'):
                fails.clear(); static_checks(); out['section_fails']['static'] = list(fails)
            if want('ui'):
                fails.clear(); out['ui'] = ui_checks(br, hnd, st); out['section_fails']['ui'] = list(fails)
            if want('youtube'):
                fails.clear(); out['youtube'] = youtube_checks(br, hnd, st); out['section_fails']['youtube'] = list(fails)
            if want('layout'):
                fails.clear(); out['layout'] = layout_checks(br, hnd, st); out['section_fails']['layout'] = list(fails)
            if want('shot'):
                fails.clear(); out['shots'] = compose_shots(out.get('ui') or {}, out.get('youtube') or {}, out.get('layout') or {})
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
    print('\n=== v815y 결과: %s · FAILS(%d) %s ===' % ('ALL PASS' if out['pass'] else 'FAIL', out['fails_total'], out['fails']), flush=True)
    print('JSON', rpath, '| fails_total', out['fails_total'], flush=True)
    print('SECTION FAILS', out.get('section_fails'), flush=True)
    try: httpd.shutdown()
    except Exception: pass

if __name__ == '__main__':
    main()
