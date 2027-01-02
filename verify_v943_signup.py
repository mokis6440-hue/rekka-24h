# -*- coding: utf-8 -*-
"""verify_v943_signup.py — v943 (305번) «가입하기» 위젯·화면 리뉴얼 로컬 검증
   규격: 412×915 · 360×700 · 1280×720  (Playwright 실클릭)
   미리보기 PNG: /workspace/shots/v943_queue_local/
   사용: python3 verify_v943_signup.py [worktree]
"""
import os, sys, json, time
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
THIS = os.path.dirname(os.path.abspath(__file__))
for _a in sys.argv[1:]:
    if not _a.startswith('--'):
        THIS = _a
sys.path.insert(0, os.path.join(THIS, 'tools'))
from playwright.sync_api import sync_playwright
import _pw, _srv

OUT = '/workspace/shots/v943_queue_local'
os.makedirs(OUT, exist_ok=True)
srv, _base = _srv.serve(THIS)
PORT = srv.server_address[1]
ORIGIN = 'http://127.0.0.1:%d' % PORT
URL = ORIGIN + '/talk.html?v=943verify'
UA_AND = 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
UA_PC = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required']
CORS = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': '*'}

INIT = ("try{ if(!sessionStorage.getItem('rk943_init_done')){"
        "localStorage.setItem('rk_prelaunch_ok','4984');localStorage.setItem('rk_intro_seen_v1','1');"
        "localStorage.removeItem('rk_admin_key_v1');"
        "localStorage.removeItem('rk882_engine_v1');localStorage.removeItem('rk834_home_widgets_v1');"
        "localStorage.removeItem('rk_talk_favs_v1');localStorage.removeItem('rk101_profile_v1');"
        "localStorage.setItem('rk866_alert_on_v1','0');sessionStorage.setItem('rk943_init_done','1');} }catch(e){}")

EXPECT_LABELS = ['마이크', '위치', '유튜브', '세금계산서', '홈택스', '네이버', '구글', '연락처']
EXPECT_KEYS = ['mic', 'geo', 'youtube', 'taxinv', 'hometax', 'naver', 'google', 'contacts']
LEAD_TXT = '웹의 원활한 이용을 위하여 권한허용이 필요합니다. 이용하실 사항에만 체크'
NOTE_TXT = '위치·음성·카메라는 긴급요청 시 필요하며, 그 외 사항은 편리성을 위한 구성입니다.'


class Run:
    def __init__(self, vp):
        self.vp = vp
        self.checks = []
        self.errs = []
        self.badreq = []
        self.notes = {}

    def ok(self, name, cond, detail=''):
        self.checks.append({'n': name, 'ok': bool(cond), 'd': str(detail)[:260]})
        return bool(cond)

    def summary(self):
        p = sum(1 for c in self.checks if c['ok'])
        return {'vp': self.vp, 'pass': p, 'total': len(self.checks), 'fails': [c for c in self.checks if not c['ok']],
                'pageerrors': self.errs[:8], 'badreq': self.badreq[:12], 'notes': self.notes}


def make_page(ctx, run):
    page = ctx.new_page()
    page.on('pageerror', lambda e: run.errs.append('PAGEERR:' + str(e)[:220]))
    page.on('console', lambda m: run.errs.append('CONSOLE:' + m.text[:220]) if m.type == 'error' else None)

    def handle(route):
        req = route.request
        url = req.url
        if url.startswith(ORIGIN):
            return route.continue_()
        if req.method == 'OPTIONS':
            return route.fulfill(status=204, headers=CORS, body='')
        return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS,
                             body=json.dumps({'ok': True, 'items': [], 'reply': '모의 답변', 'count': 0, 'total': 0},
                                             ensure_ascii=False))

    page.route('**/*', handle)

    def on_resp(r):
        try:
            if r.url.startswith(ORIGIN) and r.status >= 400:
                run.badreq.append('%s %s' % (r.status, r.url.replace(ORIGIN, '')))
        except Exception:
            pass

    page.on('response', on_resp)
    return page


def wait_home(page):
    page.wait_for_function("() => !!(window.__talk && window.__talk.PF_VISIBLE_ORDER && window.__talk.PF_VISIBLE_ORDER.indexOf('car') === 0 && window.__rk943)", timeout=25000)
    page.wait_for_timeout(1800)


def center_car(page, want='car'):
    """실제 탭으로 옆 카드를 가운데로 옮겨 «가입하기» 카드를 센터에 세운다 (왼쪽 이웃 카드 제목 자리 실클릭)"""
    for _ in range(8):
        cur = page.evaluate("() => { const c=document.querySelector('#pfDeck .tr-pf-card.is-c'); return c?c.getAttribute('data-pf'):''; }")
        if cur == want:
            return True
        pos = page.evaluate("""() => {
          const c=document.querySelector('#pfDeck .tr-pf-card.is-l'); if(!c) return null;
          const r=c.getBoundingClientRect(); if(r.width<10) return null;
          const x=Math.min(Math.max(r.left+r.width/2, 14), innerWidth-14); const y=r.top+r.height*0.82;
          const el=document.elementFromPoint(x,y); const card=el&&el.closest?el.closest('.tr-pf-card'):null;
          return {x:x, y:y, on:(card?card.getAttribute('data-pf'):'')};
        }""")
        if not pos:
            return False
        page.mouse.click(pos['x'], pos['y'])
        page.wait_for_timeout(650)
    return page.evaluate("() => { const c=document.querySelector('#pfDeck .tr-pf-card.is-c'); return c?c.getAttribute('data-pf'):''; }") == want


def st(page):
    return page.evaluate("() => window.__rk943.state()")


def img_audit(page):
    return page.evaluate("""() => {
      const out = {broken: [], overflowX: 0};
      try { document.querySelectorAll('img').forEach(im => { if (im.offsetParent !== null && im.complete && im.naturalWidth === 0) out.broken.push(im.getAttribute('src') || '(no src)'); }); } catch (e) {}
      out.overflowX = Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth));
      return out;
    }""")


def run_viewport(br, vp, shots=False, full=True):
    w, h, mobile = vp['w'], vp['h'], vp['mobile']
    tag = vp['tag']
    run = Run(tag)
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, is_mobile=mobile, has_touch=mobile,
                         user_agent=UA_AND if mobile else UA_PC, locale='ko-KR')
    ctx.add_init_script(INIT)
    page = make_page(ctx, run)
    page.goto(URL, wait_until='domcontentloaded', timeout=60000)
    wait_home(page)

    # ── A. 홈 캐러셀: 가입하기 카드 복원 · 1번 자리 ─────────────────────────────
    s = st(page)
    home = s['home']
    run.ok('A1 홈 가입하기 카드 복원(PF_VISIBLE_ORDER[0]=car)', home['visible'] and home['visible'][0] == 'car', home['visible'])
    run.ok('A2 숨김 해제(hiddenCar=false)', home['hiddenCar'] is False, home['hiddenCar'])
    run.ok('A3 홈 카드 수·센터(초기 순서 유지: 센터=출동접수)', home['count'] == 7 and home['centerKey'] == 'wipdispatch', (home['count'], home['centerKey'], home['centerCount']))
    run.ok('A4 가입하기 카드 새 앞면(rk943-hc 주입)', home['carArt'] == '1', home['carArt'])
    artbg = page.evaluate("""() => { const a=document.querySelector('#pfDeck .tr-pf-card[data-pf="car"] .tr-pf-art'); if(!a) return null; const c=getComputedStyle(a); const im=a.querySelector('.rk943-hc-logo img'); return {bg:c.backgroundImage.slice(0,120), logo:(im?im.getAttribute('src'):''), logoOk:!!(im&&im.complete&&im.naturalWidth>0), hc:!!a.querySelector('.rk943-hc'), txt:(a.innerText||'').replace(/\\s+/g,' ').trim()}; }""")
    run.ok('A5 카드 앞면 파란 신분증 톤 + 파란 레키 로고 로드', bool(artbg) and 'gradient' in artbg['bg'] and '29, 78, 216' in artbg['bg'] and artbg['logoOk'] and artbg['hc'], artbg)
    run.notes['home_center_initial'] = home['centerCount']

    # ── B. 홈 1번(가입하기) 카드로 이동 — 옆 카드 실클릭 2번 + 캡처 ─────────────────
    moved = center_car(page, 'car')
    s = st(page)
    centered = page.evaluate("() => { const c=document.querySelector('#pfDeck .tr-pf-card.is-c'); return c?c.getAttribute('data-pf'):''; }")
    run.ok('B1 옆 카드 실클릭 → 1/7 가입하기 카드 센터', moved and centered == 'car' and s['home']['centerCount'] == '1 / 7', (centered, s['home']['centerCount']))
    if shots and tag == '412':
        page.screenshot(path=os.path.join(OUT, '00_home_card1_signup_412.png'))
    if shots and tag == '360':
        page.screenshot(path=os.path.join(OUT, '00b_home_card1_signup_360.png'))
    # 카드 글씨·겹침(센터 카드)
    geo = page.evaluate("""() => {
      const card=document.querySelector('#pfDeck .tr-pf-card.is-c'); if(!card) return null;
      const R=s=>{const e=card.querySelector(s); if(!e) return null; const r=e.getBoundingClientRect(); return {l:Math.round(r.left),t:Math.round(r.top),r:Math.round(r.right),b:Math.round(r.bottom),w:Math.round(r.width),h:Math.round(r.height)};};
      const cr=card.getBoundingClientRect();
      const hit=(a,b)=>!!(a&&b&&!(a.r<=b.l+0.5||b.r<=a.l+0.5||a.b<=b.t+0.5||b.b<=a.t+0.5));
      const logo=R('.rk943-hc-logo'), top=R('.rk943-hc-top b'), mark=R('.rk943-hc-mark'), av=R('.rk943-hc-av'), nm=R('.rk943-hc-nm'), chip=R('.rk943-hc-chip'), bal=R('.rk943-hc-bal');
      const inside = x => !!x && x.l >= cr.left-1 && x.r <= cr.right+1 && x.t >= cr.top-1 && x.b <= cr.bottom+1;
      return {card:{w:Math.round(cr.width),h:Math.round(cr.height)}, logo, top, mark, av, nm, chip, bal,
        overlap: hit(logo,top)||hit(top,mark)||hit(av,nm)||hit(chip,bal), inside: [logo,top,mark,av,nm,chip,bal].every(inside)};
    }""")
    run.ok('B2 카드 앞면 겹침 0 · 카드 밖 넘침 0', bool(geo) and geo['overlap'] is False and geo['inside'] is True, geo)

    # ── C. 카드 탭 → 새 «가입하기» 화면 ────────────────────────────────────────
    page.locator('#pfDeck .tr-pf-card.is-c').click()
    page.wait_for_function("() => { const s=document.getElementById('rk943Join'); return s && !s.hidden; }", timeout=8000)
    page.wait_for_timeout(700)
    s = st(page)
    run.ok('C1 카드 탭 → #rk943Join 열림', s['open'] is True, s['open'])
    run.ok('C2 헤더 «내 정보 · 비회원»', page.inner_text('#rk943HdTitle').strip() == '내 정보' and page.inner_text('#rk943HdSub').strip() == '비회원', (page.inner_text('#rk943HdTitle'), page.inner_text('#rk943HdSub')))
    c = s['card']
    run.ok('C3 카드 기본값(내 이름·렉카연대 · 회원·업종 미정·연락처 없음·100%)',
           c['name'] == '내 이름' and c['role'] == '렉카연대 · 회원' and c['badge'] == '업종 미정' and c['phone'] == '연락처 없음' and '100%' in page.inner_text('#rk943BalPill'), c)
    run.ok('C4 카드 상단 파란 레키 로고 로드', 'rekki-logo-2027-blue' in c['logo'] and c['logoLoaded'] is True, (c['logo'], c['logoLoaded']))
    chips = s['perm']['chips']
    byk = {x['k']: x for x in chips}
    base8 = [x for x in chips if not x.get('opt')]
    optc = [x for x in chips if x.get('opt')]
    run.ok('C5 권한 허용 = 기존 권한 8개와 같은 이름·순서(1~8)', len(base8) == 8 and all(byk.get(k, {}).get('lb') == lb and byk.get(k, {}).get('n') == i + 1 for i, (k, lb) in enumerate(zip(EXPECT_KEYS, EXPECT_LABELS))), [(x['n'], x['lb']) for x in sorted(base8, key=lambda z: z['n'])])
    # v943 추가 문구(사장님 확정 #263535·#263546·#263563): 제목 «권한 허용» · 친절 안내 2줄 · «연락처 내보내기(선택사항)»
    PT = page.evaluate("""() => { const b=document.querySelector('#rk943PermBox'); const t=s=>{const e=document.querySelector(s); return e?(e.innerText||e.textContent||'').trim():'';}; return {title:t('#rk943PermBox .rk943-pm-hd > b'), lead:t('#rk943PermLead'), note:t('#rk943PermNote'), box:(b?(b.innerText||''):'').replace(/\\s+/g,' ').trim()}; }""")
    run.ok('C5a 제목 «권한 허용» + 친절 안내 2줄 문구 그대로', PT['title'] == '권한 허용' and PT['lead'] == LEAD_TXT and PT['note'] == NOTE_TXT, PT)
    run.ok('C5b «필수 8개 허용» 옛 문구 0', ('필수' not in PT['box']) and ('8개 허용' not in PT['box']), PT['box'][:120])
    run.ok('C5c «연락처 내보내기» 선택사항 칩 함께 포함(9번째 · 선택사항 표시)', len(optc) == 1 and optc[0]['k'] == 'contactexport' and optc[0]['lb'] == '연락처 내보내기' and optc[0]['tag'] == '선택사항' and optc[0]['n'] == 9, optc)
    run.ok('C6 하단 입력 «예: 승용차 차주» + 마이크 + 안내문',
           page.get_attribute('#rk943TradeInp', 'placeholder') == '예: 승용차 차주' and page.locator('#rk943TradeMic').is_visible()
           and '한 줄로 적거나 말하면' in page.inner_text('#rk943TradeSub') and '업종을 찾아 메뉴를 맞춰요' in page.inner_text('#rk943TradeSub'),
           page.inner_text('#rk943TradeSub'))
    # 레이아웃: 겹침 0 · 가로 넘침 0 · 요소 순서(헤더 → 카드 → 흰 박스 → 입력)
    L = page.evaluate("""() => {
      const id=x=>document.getElementById(x); const R=e=>{const r=e.getBoundingClientRect(); return {l:Math.round(r.left),t:Math.round(r.top),r:Math.round(r.right),b:Math.round(r.bottom),w:Math.round(r.width),h:Math.round(r.height)};};
      const scr=R(id('rk943Join')), hd=R(document.querySelector('#rk943Join .rk943-hd')), card=R(id('rk943IdCard')), box=R(id('rk943PermBox')), tr=R(id('rk943Trade'));
      const over = (a,b)=> a.b > b.t + 1;
      // 카드 내부 겹침
      const q=s=>{const e=document.querySelector(s); return e?R(e):null;};
      const hit=(a,b)=>!!(a&&b&&!(a.r<=b.l+0.5||b.r<=a.l+0.5||a.b<=b.t+0.5||b.b<=a.t+0.5));
      const logo=q('#rk943IdCard .rk943-idc-logo'), brand=q('#rk943IdCard .rk943-idc-brand b'), mark=q('#rk943IdCard .rk943-idc-mark'), av=q('#rk943IdCard .rk943-idc-av'), nm=q('#rk943IdCard .rk943-idc-nm'), chip=q('#rk943IdCard .rk943-idc-chip'), ph=q('#rk943IdCard .rk943-idc-phone'), bal=q('#rk943IdCard .rk943-idc-bal');
      const cr=card; const inCard=x=>!!x && x.l>=cr.l-1 && x.r<=cr.r+1 && x.t>=cr.t-1 && x.b<=cr.b+1;
      // 트랙 칩들 화면 밖?
      const badChips=Array.from(document.querySelectorAll('#rk943PermTrack .rk943-pm-chip')).filter(b=>{const r=b.getBoundingClientRect(); return r.left < scr.l-1 || r.right > scr.r+1;}).length;
      // 입력 줄·마이크 화면 밖?
      const inp=q('#rk943TradeInp'), mic=q('#rk943TradeMic');
      return {scr, hd, card, box, tr,
        order: (hd.b <= card.t+1) && (card.b <= box.t+1) && (box.b <= tr.t+1),
        gaps: [Math.round(box.t-card.b), Math.round(tr.t-box.b)],
        cardHit: [hit(logo,brand), hit(brand,mark), hit(av,nm), hit(chip,ph), hit(ph,bal), hit(chip,bal)],
        cardIn: [logo,brand,mark,av,nm,chip,ph,bal].every(inCard),
        badChips, inpIn: !!inp && inp.l>=scr.l && inp.r<=scr.r && inp.b<=scr.b+1, micIn: !!mic && mic.r<=scr.r && mic.b<=scr.b+1,
        bodyScroll: (function(){ var b=id('rk943Body'); return b ? Math.round(b.scrollHeight - b.clientHeight) : null; })()
      };
    }""")
    run.ok('C7 화면 순서(헤더→카드→흰 박스→입력) · 겹침 0', L['order'] and not any(L['cardHit']) and L['cardIn'], {'gaps': L['gaps'], 'cardHit': L['cardHit'], 'cardIn': L['cardIn']})
    run.ok('C8 가로 넘침 0(칩·입력·마이크 화면 안)', L['badChips'] == 0 and L['inpIn'] and L['micIn'], {'badChips': L['badChips'], 'inpIn': L['inpIn'], 'micIn': L['micIn']})
    run.notes['bodyScroll_%s' % tag] = L['bodyScroll']
    if shots and tag in ('412', '360', '1280'):
        fn = {'412': '01_signup_card_412.png', '360': '04_signup_360.png', '1280': '05_signup_1280.png'}[tag]
        page.screenshot(path=os.path.join(OUT, fn))

    if not full:
        ia = img_audit(page)
        run.ok('Z1 깨진 이미지 0', len(ia['broken']) == 0, ia['broken'])
        run.ok('Z2 가로 넘침 0', ia['overflowX'] <= 1, ia['overflowX'])
        run.ok('Z3 pageerror 0 · console.error 0', len(run.errs) == 0, run.errs[:4])
        run.ok('Z4 로컬 4xx/5xx 0', len(run.badreq) == 0, run.badreq[:6])
        ctx.close()
        return run.summary()

    # ── D. 필수 8개 허용 — 누르면 바로 켜짐 · 허용된 것은 책 쌓듯 스택 ────────────
    def chip(k): return page.query_selector('#rk943PermBox .rk943-pm-chip[data-k="%s"]' % k)

    s0 = st(page)
    stt0 = {x['k']: x['state'] for x in s0['perm']['chips']}
    run.ok('D0 진입 직후 — 아직 안 누른 상태(스택 숨김 · 허용 0)', s0['perm']['stackShown'] is False and s0['perm']['stackN'] == '0' and stt0['youtube'] != 'on' and stt0['mic'] != 'on', {'stack': s0['perm']['stackN'], 'states': stt0})
    for k in ('youtube', 'taxinv', 'naver'):
        chip(k).click()
        page.wait_for_timeout(260)
    s = st(page)
    stt = {x['k']: x for x in s['perm']['chips']}
    run.ok('D1 유튜브·세금계산서·네이버 누름 → on', all(stt[k]['state'] == 'on' for k in ('youtube', 'taxinv', 'naver')), {k: stt[k]['state'] for k in ('youtube', 'taxinv', 'naver')})
    run.ok('D2 허용된 3개는 스택으로 이동(바닥엔 안 누른 6개만 = 5개+선택사항 1개)', s['perm']['stackShown'] and s['perm']['stackN'] == '3' and all(stt[k]['where'] == 'rk943PermPanel' for k in ('youtube', 'taxinv', 'naver')) and sum(1 for x in s['perm']['chips'] if x['where'] == 'rk943PermTrack') == 6, {'stackN': s['perm']['stackN'], 'where': {x['k']: x['where'] for x in s['perm']['chips']}})
    page.click('#rk943PermStack')
    page.wait_for_timeout(300)
    s = st(page)
    run.ok('D3 스택 탭 → 허용된 3개 펼침', s['perm']['expanded'] is True, s['perm']['expanded'])
    if shots and tag == '412':
        page.screenshot(path=os.path.join(OUT, '01b_perms_stack_open_412.png'))
    page.click('#rk943PermPanel .rk943-pm-chip[data-k="naver"]')
    page.wait_for_timeout(300)
    s = st(page)
    stt = {x['k']: x for x in s['perm']['chips']}
    run.ok('D4 펼친 패널에서 네이버 누름 → 해제(off) → 바닥 줄 복귀 · 스택 2', stt['naver']['state'] == 'off' and stt['naver']['where'] == 'rk943PermTrack' and s['perm']['stackN'] == '2', {'state': stt['naver']['state'], 'where': stt['naver']['where'], 'stackN': s['perm']['stackN']})
    # 마이크 · 위치 — 누르면 브라우저에 권한 요청(결과가 칩에 즉시 반영)
    chip('mic').click()
    page.wait_for_timeout(1000)
    st_m = st(page)
    mm = {x['k']: x['state'] for x in st_m['perm']['chips']}
    run.ok('D5 마이크 누름 → 권한 요청 결과 반영(대기→허용/꺼짐)', mm['mic'] in ('on', 'off') and mm['mic'] != stt0['mic'], {'before': stt0['mic'], 'after': mm['mic'], 'msg': st_m['perm']['msg']})
    chip('geo').click()
    page.wait_for_timeout(1600)
    st_g = st(page)
    gg = {x['k']: x['state'] for x in st_g['perm']['chips']}
    run.ok('D6 위치 누름 → 권한 요청 결과 반영', gg['geo'] in ('on', 'off') and gg['geo'] != stt0['geo'], {'before': stt0['geo'], 'after': gg['geo'], 'msg': st_g['perm']['msg']})
    # 실폰에서 사용자가 «허용»을 누른 상태와 같게 브라우저 권한 부여
    try:
        ctx.grant_permissions(['microphone', 'geolocation'], origin=ORIGIN)
        ctx.set_geolocation({'latitude': 37.3345, 'longitude': 126.8636})
    except Exception:
        pass
    page.wait_for_timeout(1100)
    s = st(page)
    stt = {x['k']: x for x in s['perm']['chips']}
    run.ok('D7 마이크·위치 허용 → on · 스택 4(유튜브·세금계산서·마이크·위치)', stt['mic']['state'] == 'on' and stt['geo']['state'] == 'on' and s['perm']['stackN'] == '4' and stt['mic']['where'] == 'rk943PermPanel' and stt['geo']['where'] == 'rk943PermPanel', {'mic': stt['mic']['state'], 'geo': stt['geo']['state'], 'stackN': s['perm']['stackN'], 'msg': s['perm']['msg']})
    saved = page.evaluate("() => { try { return JSON.parse(localStorage.getItem('rk933_perm_v2_guest')||'{}'); } catch(e){ return null; } }")
    run.ok('D8 허용 상태 저장(rk933_perm_v2_guest · v939 규격과 같은 키)', bool(saved) and saved.get('youtube') == 'on' and saved.get('taxinv') == 'on' and saved.get('naver') == 'off', saved)
    # 선택사항 «연락처 내보내기» — 눌러서 켜짐 · 끄면 바닥 복귀 · 선택사항이라 안 눌러도 가입에 지장 0
    chip('contactexport').click()
    page.wait_for_timeout(350)
    s9 = st(page); stt9 = {x['k']: x for x in s9['perm']['chips']}
    sv9 = page.evaluate("() => { try { return JSON.parse(localStorage.getItem('rk933_perm_v2_guest')||'{}'); } catch(e){ return null; } }")
    run.ok('D9 «연락처 내보내기(선택사항)» 누름 → on · 스택 5 · 저장', stt9['contactexport']['state'] == 'on' and s9['perm']['stackN'] == '5' and bool(sv9) and sv9.get('contactexport') == 'on' and '연락처 내보내기' in s9['perm']['msg'], {'state': stt9['contactexport']['state'], 'stackN': s9['perm']['stackN'], 'msg': s9['perm']['msg'], 'saved': sv9})
    page.click('#rk943PermPanel .rk943-pm-chip[data-k="contactexport"]')
    page.wait_for_timeout(350)
    s10 = st(page); stt10 = {x['k']: x for x in s10['perm']['chips']}
    sv10 = page.evaluate("() => { try { return JSON.parse(localStorage.getItem('rk933_perm_v2_guest')||'{}'); } catch(e){ return null; } }")
    run.ok('D10 펼친 패널에서 «연락처 내보내기» 누름 → 해제(off) · 바닥 복귀 · 스택 4', stt10['contactexport']['state'] == 'off' and stt10['contactexport']['where'] == 'rk943PermTrack' and s10['perm']['stackN'] == '4' and bool(sv10) and sv10.get('contactexport') == 'off', {'state': stt10['contactexport']['state'], 'where': stt10['contactexport']['where'], 'stackN': s10['perm']['stackN'], 'saved': sv10})

    # ── E. 카드 아이콘(아바타) 탭 → 종류 펼침 → 선택 → 교체·저장 ─────────────────
    page.click('#rk943IdAv')
    page.wait_for_function("() => { const s=document.getElementById('rk943AvSheet'); return s && !s.hidden; }", timeout=6000)
    page.wait_for_timeout(500)
    s = st(page)
    run.ok('E1 아바타 탭 → 아이콘 고르기 시트 펼침(레키 35종)', s['av']['open'] is True and s['av']['tab'] == 'rekki' and s['av']['count'] == 35, (s['av']['open'], s['av']['tab'], s['av']['count']))
    if shots and tag == '412':
        page.screenshot(path=os.path.join(OUT, '02_avatar_picker_412.png'))
    av0 = s['card']['avatar']
    # 사람 탭 50종
    page.click('#rk943AvTabs [data-avtab="people"]')
    page.wait_for_timeout(350)
    s2 = st(page)
    run.ok('E2 «사람» 탭 50종', s2['av']['tab'] == 'people' and s2['av']['count'] == 50, (s2['av']['tab'], s2['av']['count']))
    it = page.query_selector('#rk943AvGrid .rk943-avitem[data-avid="03"]')
    it.click()
    page.wait_for_timeout(500)
    s3 = st(page)
    src03 = page.evaluate("() => (window.__rk101.avatars().find(a=>a.id==='03')||{}).src||''")
    ls_icon = page.evaluate("() => { try { return (JSON.parse(localStorage.getItem('rk101_profile_v1')||'{}')||{}).icon || ''; } catch(e){ return ''; } }")
    run.ok('E3 사람 아이콘 03 누름 → 카드 즉시 교체 · localStorage 저장', s3['card']['avatar'] == src03 and s3['card']['avatar'] != av0 and ls_icon == '03', {'src': s3['card']['avatar'], 'want': src03, 'ls': ls_icon})
    # 레키 탭 → r05
    page.click('#rk943AvTabs [data-avtab="rekki"]')
    page.wait_for_timeout(350)
    page.click('#rk943AvGrid .rk943-avitem[data-avid="r05_wink"]')
    page.wait_for_timeout(500)
    s4 = st(page)
    srcr05 = page.evaluate("() => (window.__rk101.avatars().find(a=>a.id==='r05_wink')||{}).src||''")
    run.ok('E4 레키 아이콘 r05 누름 → 카드 교체 · 저장', s4['card']['avatar'] == srcr05 and s4['card']['avatarId'] == 'r05_wink', (s4['card']['avatar'], srcr05, s4['card']['avatarId']))
    page.click('#rk943AvX')
    page.wait_for_timeout(350)
    run.ok('E5 시트 닫기', st(page)['av']['open'] is False, st(page)['av']['open'])

    # ── F. 하단 한 줄 입력 → 자동 분류 → 원터치 가입 완료 ───────────────────────
    def type_and_yes(txt):
        page.click('#rk943TradeInp')
        page.fill('#rk943TradeInp', '')
        page.type('#rk943TradeInp', txt, delay=12)
        page.wait_for_timeout(350)
        s = st(page)
        prev = page.inner_text('#rk943Prev') if page.locator('#rk943Prev').is_visible() else ''
        ask = page.inner_text('#rk943Ask') if page.locator('#rk943Ask').is_visible() else ''
        page.click('#rk943Ask [data-rk943act="yes"]')
        page.wait_for_timeout(600)
        s2 = st(page)
        return s, prev, ask, s2

    sF, prev, ask, sF2 = type_and_yes('화물차 5톤')
    run.ok('F1 «화물차 5톤» → 자동 분류 화물·운송 + 이동 경로 미리보기', sF['su']['res'] and sF['su']['res']['id'] == 'cargo' and '화물' in prev and '화물 전용' in prev and '맞출까요' in ask, {'prev': prev, 'ask': ask, 'res': sF['su']['res']})
    run.ok('F2 [맞아요] → 가입 완료 · 카드에 «업종 화물·운송» 즉시 반영', sF2['su']['joined'] and sF2['card']['badge'] == '업종 화물·운송' and sF2['card']['badgeInd'] == 'cargo', {'badge': sF2['card']['badge'], 'joined': sF2['su']['joined']})
    ind_ls = page.evaluate("() => { try { var j=JSON.parse(localStorage.getItem('rk931_ind_v1_guest')||'null'); return j&&j.id; } catch(e){ return null; } }")
    run.ok('F3 업종 저장(rk931_ind_v1_guest = cargo)', ind_ls == 'cargo', ind_ls)

    page.click('#rk943Ask [data-rk943act="again"]')
    page.wait_for_timeout(300)
    sG, prevG, askG, sG2 = type_and_yes('분식집')
    run.ok('F4 «분식집» → 분식·음식점 분류 · 가입 완료 카드 반영', sG['su']['res'] and sG['su']['res']['id'] == 'food' and '분식' in prevG and sG2['card']['badge'] == '업종 분식·음식점' and sG2['card']['badgeInd'] == 'food', {'prev': prevG, 'badge': sG2['card']['badge']})

    page.click('#rk943Ask [data-rk943act="again"]')
    page.wait_for_timeout(300)
    sH, prevH, askH, sH2 = type_and_yes('승용차 차주')
    run.ok('F5 «승용차 차주» → 승용차 차주 분류 · 가입 완료 카드 반영', sH['su']['res'] and sH['su']['res']['id'] == 'personal' and '승용차 차주' in prevH and sH2['card']['badge'] == '업종 승용차 차주' and sH2['card']['badgeInd'] == 'personal', {'prev': prevH, 'badge': sH2['card']['badge']})
    if shots and tag == '412':
        page.screenshot(path=os.path.join(OUT, '03_after_auto_signup_412.png'))

    # 고치기(8가지 직접 선택) 동작 확인
    page.click('#rk943Ask [data-rk943act="again"]')
    page.wait_for_timeout(250)
    page.click('#rk943Ask [data-rk943act="fix"]')
    page.wait_for_timeout(300)
    run.ok('F6 [고치기] → 8가지 직접 선택 펼침', page.locator('#rk943Man').is_visible() and page.locator('#rk943Man button').count() == 8, page.locator('#rk943Man button').count())
    # 다시 «승용차 차주» 결과로 되돌린다(고치기에서 개인)
    page.click('#rk943Man [data-opt="0"]')
    page.wait_for_timeout(450)
    sJ = st(page)
    run.ok('F7 고치기 «개인» → 업종 승용차 차주 확정', sJ['card']['badge'] == '업종 승용차 차주' and sJ['card']['badgeInd'] == 'personal', sJ['card']['badge'])

    # ── G. «내 정보» 신분증에도 그대로 유지(v941 3곳 브리지) ─────────────────────
    page.click('#rk101Tab .rk101-tb[data-tab="profile"]')
    page.wait_for_function("() => { const p=document.getElementById('rk101Profile'); const s=document.getElementById('rk943Join'); return !!(p && !p.hidden && s && s.hidden && document.getElementById('rk931IdBadge')); }", timeout=8000)
    run.ok('G0 도크 «내 정보» 탭 → 가입하기 화면 닫힘 · 내 정보 열림', st(page)['open'] is False, st(page)['open'])
    page.wait_for_timeout(1500)
    mi = page.evaluate("""() => {
      const g=id=>document.getElementById(id);
      const b=g('rk931IdBadge'); const logo=document.querySelector('#rk931IdCard .rk931-idc-logo img'); const av=document.querySelector('#rk931IdAv img');
      return {open: !g('rk101Profile').hidden, badge: b?b.textContent:'', ind: b?b.getAttribute('data-ind'):'', logo: logo?logo.getAttribute('src'):'', logoOk: !!(logo&&logo.complete&&logo.naturalWidth>0), av: av?av.getAttribute('src'):'', attr: document.documentElement.getAttribute('data-rk931-ind')||''};
    }""")
    run.ok('G1 내 정보 신분증 카드 «업종 승용차 차주» 반영 유지', mi['open'] and mi['badge'] == '업종 승용차 차주' and mi['ind'] == 'personal' and mi['attr'] == 'personal', mi)
    run.ok('G2 내 정보 카드 상단도 파란 레키 로고(로드)', 'rekki-logo-2027-blue' in mi['logo'] and mi['logoOk'] is True, (mi['logo'], mi['logoOk']))
    run.ok('G3 내 정보 아바타도 고른 r05_wink 아이콘', '/r05_' in mi['av'], mi['av'])
    # 내 정보 저장을 다시 눌러도 업종이 «업종 미정»으로 안 풀림
    page.evaluate("() => { const b=document.getElementById('rk101PfSave'); if (b) b.click(); }")
    page.wait_for_timeout(900)
    mi2 = page.evaluate("() => ({badge:(document.getElementById('rk931IdBadge')||{}).textContent||'', ind:(document.getElementById('rk931IdBadge')||{}).getAttribute('data-ind')||''})")
    run.ok('G4 내 정보 저장 후에도 «업종 승용차 차주» 유지', mi2['badge'] == '업종 승용차 차주' and mi2['ind'] == 'personal', mi2)
    # 내 정보 권한 허용 바에도 허용 4개가 스택으로 보이는지
    page.wait_for_timeout(3600)
    pr = page.evaluate("""() => { const st=document.getElementById('rk939PermStack'); const on=document.querySelectorAll('#rk931PermBar .rk931-perm-chip[data-state="on"]').length;
      const inPanel=document.querySelectorAll('#rk939PermPanel .rk931-perm-chip').length; return {stack: st && !st.hidden ? (st.textContent||'').replace(/\\s+/g,' ').trim() : '', on: on, inPanel: inPanel}; }""")
    run.ok('G5 내 정보 «권한 허용» 바도 허용 4개와 동기화(스택 4)', pr['on'] == 4 and pr['inPanel'] == 4, pr)
    if shots and tag == '412':
        page.screenshot(path=os.path.join(OUT, '06_myinfo_after_signup_412.png'))

    # ── H. 내 정보 [가입/수정] → 같은 새 가입하기 화면 · 뒤로가기 LIFO ─────────────
    # ① 내 정보의 접힌 «보유 차량 · 사업자» 카드를 펼쳐 [가입/수정] 버튼을 보이게
    if page.evaluate("() => { const c=document.getElementById('rk916VehCard'); return !!(c && c.classList.contains('rk916-fold') && !c.classList.contains('is-open')); }"):
        page.click('#rk916VehCard .rk916-foldhd')
        page.wait_for_timeout(450)
    page.evaluate("() => { const b=document.getElementById('rkHubOpenJoin'); if (b) b.scrollIntoView({block:'center'}); }")
    page.wait_for_timeout(500)
    run.ok('H0 내 정보 [가입/수정] 버튼 보임', page.locator('#rkHubOpenJoin').is_visible(), page.evaluate("() => { const b=document.getElementById('rkHubOpenJoin'); const r=b?b.getBoundingClientRect():null; return r?{w:Math.round(r.width),h:Math.round(r.height)}:null; }"))
    page.click('#rkHubOpenJoin')
    page.wait_for_timeout(800)
    sH3 = st(page)
    run.ok('H1 내 정보 [가입/수정] → 같은 새 #rk943Join 열림(내 정보 위 겹)', sH3['open'] is True and sH3.get('from') == 'myinfo', (sH3['open'], sH3.get('from')))
    page.go_back()
    page.wait_for_timeout(900)
    sH4 = st(page)
    prof_vis = page.evaluate("() => { const p=document.getElementById('rk101Profile'); return p && !p.hidden; }")
    run.ok('H2 뒤로가기 1번 → 가입하기 닫힘 · 내 정보 그대로(LIFO)', sH4['open'] is False and prof_vis is True, (sH4['open'], prof_vis))
    # H3: 음성 «가입하기» 경로(__talk.signupOpen) 도 같은 새 화면으로
    page.evaluate("() => { try { window.__talk.signupOpen(); } catch(e){} }")
    page.wait_for_timeout(700)
    sV = st(page)
    run.ok('H3 음성 «가입하기»(__talk.signupOpen) → 같은 새 화면', sV['open'] is True and sV.get('from') == 'voice', (sV['open'], sV.get('from')))
    page.go_back()
    page.wait_for_timeout(800)
    run.ok('H4 음성 경로 뒤로가기 → 닫힘', st(page)['open'] is False, st(page)['open'])

    # ── I. 새로고침 후에도 유지 ────────────────────────────────────────────────
    page.reload(wait_until='domcontentloaded', timeout=60000)
    wait_home(page)
    center_car(page, 'car')
    page.locator('#pfDeck .tr-pf-card.is-c').click()
    page.wait_for_function("() => { const s=document.getElementById('rk943Join'); return s && !s.hidden; }", timeout=8000)
    page.wait_for_timeout(900)
    sR = st(page)
    srcr05b = page.evaluate("() => (window.__rk101.avatars().find(a=>a.id==='r05_wink')||{}).src||''")
    run.ok('I1 새로고침 후: 아바타 r05·업종 승용차 차주·가입 기록 유지',
           sR['card']['avatar'] == srcr05b and sR['card']['badge'] == '업종 승용차 차주' and sR['su']['joined'] and sR['su']['joined']['ind'] == 'personal',
           {'avatar': sR['card']['avatar'], 'badge': sR['card']['badge'], 'joined': sR['su']['joined']})
    stt = {x['k']: x for x in sR['perm']['chips']}
    run.ok('I2 새로고침 후: 허용 상태(유튜브·세금계산서·마이크·위치 on · 스택 4) 유지', stt['youtube']['state'] == 'on' and stt['taxinv']['state'] == 'on' and sR['perm']['stackShown'] and int(sR['perm']['stackN'] or 0) == 4,
           {'youtube': stt['youtube']['state'], 'taxinv': stt['taxinv']['state'], 'stackN': sR['perm']['stackN']})
    # ── J. v941 3곳 브리지 — 전화번호·이름이 생길 때 게스트 업종키 이관·신분증 즉시 갱신 ──────
    brg = page.evaluate("() => { try { return window.__rk941SignupBridge({ phone: '010-1111-2222', name: '목인수' }, {}); } catch(e) { return 'ERR:' + e.message; } }")
    page.wait_for_timeout(900)
    sB = st(page)
    lsb = page.evaluate("""() => { try { var g=localStorage.getItem('rk931_ind_v1_guest'); var p=JSON.parse(localStorage.getItem('rk931_ind_v1_p01011112222')||'null'); var pf=JSON.parse(localStorage.getItem('rk101_profile_v1')||'{}'); return {guest: g?JSON.parse(g).id:null, p: p?p.id:null, phone: pf.phone||'', name: pf.name||''}; } catch(e) { return String(e); } }""")
    run.ok('J1 v941 3곳 브리지: 전화번호·이름 반영 + 게스트 업종키→계정키 이관', brg is True and lsb['p'] == 'personal' and lsb['guest'] is None and lsb['phone'] == '010-1111-2222' and lsb['name'] == '목인수', {'bridge': brg, 'ls': lsb})
    run.ok('J2 브리지 직후 카드: 연락처·업종 유지(업종 미정으로 안 풀림)', sB['card']['phone'] == '010-1111-2222' and sB['card']['badge'] == '업종 승용차 차주' and sB['card']['name'] == '목인수', {'phone': sB['card']['phone'], 'badge': sB['card']['badge'], 'name': sB['card']['name']})

    # ── Z. 최종 오류·이미지·넘침 ────────────────────────────────────────────────
    ia = img_audit(page)
    run.ok('Z1 깨진 이미지 0', len(ia['broken']) == 0, ia['broken'])
    run.ok('Z2 가로 넘침 0', ia['overflowX'] <= 1, ia['overflowX'])
    run.ok('Z3 pageerror 0 · console.error 0', len(run.errs) == 0, run.errs[:4])
    run.ok('Z4 로컬 4xx/5xx 0', len(run.badreq) == 0, run.badreq[:6])
    ctx.close()
    return run.summary()


def main():
    VPS = [
        {'tag': '412', 'w': 412, 'h': 915, 'mobile': True, 'shots': True, 'full': True},
        {'tag': '360', 'w': 360, 'h': 700, 'mobile': True, 'shots': True, 'full': True},
        {'tag': '1280', 'w': 1280, 'h': 720, 'mobile': False, 'shots': True, 'full': False},
    ]
    out = []
    only = os.environ.get('V943_ONLY', '')
    if only:
        VPS = [v for v in VPS if v['tag'] in only.split(',')]
    with sync_playwright() as p:
        br = _pw.launch(p, args=ARGS)
        for vp in VPS:
            try:
                r = run_viewport(br, vp, shots=vp['shots'], full=vp['full'])
            except Exception as e:
                r = {'vp': vp['tag'], 'pass': 0, 'total': 1, 'fails': [{'n': 'EXCEPTION', 'ok': False, 'd': str(e)[:400]}], 'pageerrors': [], 'badreq': [], 'notes': {}}
            out.append(r)
            print('[%s] %d/%d PASS%s' % (r['vp'], r['pass'], r['total'], '' if not r['fails'] else '  FAIL: ' + ', '.join(f['n'] for f in r['fails'])), flush=True)
            for f in r['fails'][:8]:
                print('   FAIL %s — %s' % (f['n'], f['d']), flush=True)
            if r['pageerrors']:
                print('   pageerrors:', r['pageerrors'][:3], flush=True)
            if r['badreq']:
                print('   badreq:', r['badreq'][:4], flush=True)
        br.close()
    with open('/workspace/shots/v943_queue_local/verify_result_v943.json', 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    return 0


if __name__ == '__main__':
    sys.exit(main())
