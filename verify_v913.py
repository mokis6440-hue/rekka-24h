# -*- coding: utf-8 -*-
"""v913 — 121번 음성 출동접수 «말로만 속도전» · 간단 관제 화면 · 수동 1→2→3 순서 통일 로컬 검증
   412×915 (필수) + 360×700 + 1280×720 · 미리보기 PNG: shots/v913_preview/
   사용: python3 verify_v913.py [worktree]
"""
import os, sys, json, threading, functools, http.server, socketserver
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
from playwright.sync_api import sync_playwright
from PIL import Image

HERE = sys.argv[1] if len(sys.argv) > 1 else '/workspace/tmp/wt-v912-voice-chat-mini'
OUT = os.path.join(HERE, 'shots', 'v913_preview')
os.makedirs(OUT, exist_ok=True)
WORK = '/workspace/tmp/v913_local'
os.makedirs(WORK, exist_ok=True)
TILE_PATH = os.path.join(WORK, '_tile.png')
if not os.path.exists(TILE_PATH):
    Image.new('RGB', (256, 256), (232, 240, 250)).save(TILE_PATH, 'PNG')
TILE_BYTES = open(TILE_PATH, 'rb').read()

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class Srv(socketserver.ThreadingTCPServer):
    daemon_threads = True; allow_reuse_address = True
    def handle_error(self, *a): pass
srv = Srv(('127.0.0.1', 0), functools.partial(Q, directory=HERE)); PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

UA_AND = 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream',
        '--autoplay-policy=no-user-gesture-required']
BASE_INIT = ("try{localStorage.setItem('rk_prelaunch_ok','4984');localStorage.setItem('rk_intro_seen_v1','1');"
             "localStorage.removeItem('rk882_engine_v1');localStorage.removeItem('rk834_home_widgets_v1');"
             "localStorage.removeItem('rk_talk_favs_v1');localStorage.removeItem('rk846_theme_v1');"
             "localStorage.removeItem('rk101_profile_v1');localStorage.removeItem('rk853_profile_v1');"
             "localStorage.removeItem('rk_cust_car_v1');localStorage.removeItem('rk866_last_receipt_v1');}catch(e){}")

R = []
def check(name, ok, detail=''):
    R.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:500]})
    print(('  ok   ' if ok else '  FAIL ') + name + ('' if ok else '  -> ' + str(detail)[:400]), flush=True)

def make_routes(ctx):
    st = {'submits': [], 'item_status': 'NEW', 'item_queries': 0, 'item_id': '913001', 'seq': 913001}
    def f200(body='{}'):
        return lambda r: r.fulfill(status=200, content_type='application/json; charset=utf-8', body=body)
    ctx.route('**tile.openstreetmap.org/**', lambda r: r.fulfill(status=200, content_type='image/png', body=TILE_BYTES))
    ctx.route('**cloudflareinsights.com/**', lambda r: r.fulfill(status=200, content_type='text/plain', body=''))
    ctx.route('**rekka-ai-proxy.mokis6440.workers.dev/**', f200('{"ok":true,"reply":"ok"}'))
    ctx.route('**/api/geo/where**', f200(json.dumps({'ok': True, 'name': '목감동', 'gu': '시흥시', 'city': '시흥시'}, ensure_ascii=False)))
    ctx.route('**/api/cctv**', f200('{"ok":true,"items":[]}'))
    ctx.route('**/api/partners**', f200('{"ok":true,"items":[]}'))
    ctx.route('**/api/**', f200('{"ok":true,"items":[]}'))
    # ★ 구체 라우트는 catch-all 뒤에 등록(나중 등록이 먼저 매칭)
    def on_submit(r):
        try: st['submits'].append(json.loads(r.request.post_data or '{}'))
        except Exception: st['submits'].append({})
        st['item_id'] = st['seq']
        r.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'id': st['item_id'], 'ts': 1}))
    ctx.route('**/api/dispatch/submit', on_submit)
    ctx.route('**/api/dispatch/request', lambda r: (r.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': False})))) 
    def on_item(r):
        st['item_queries'] += 1
        s = st['item_status']
        drv = {'name': '김민수', 'phone': '010-2222-3333', 'vehicle': '5톤 윙바디 · 82가0291'} if s == 'ASSIGNED' else None
        body = {'ok': True, 'item': {'id': st['item_id'], 'status': s, 'symptom': '출동', 'addr_ko': '경기도 시흥시 목감동 수인로', 'driver': drv}}
        r.fulfill(status=200, content_type='application/json', body=json.dumps(body, ensure_ascii=False))
    ctx.route('**/api/dispatch/item**', on_item)
    ctx.route('**/api/dispatch/list**', f200('{"ok":true,"items":[]}'))
    ctx.route('**youtube.com/**', lambda r: r.fulfill(status=200, content_type='text/html', body='<html><body>tv</body></html>'))
    ctx.route('**ytimg.com/**', lambda r: r.fulfill(status=200, content_type='text/plain', body=''))
    return st

def new_page(br, w, h, mobile=True, init_extra=''):
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=mobile, is_mobile=mobile,
        user_agent=(UA_AND if mobile else None),
        geolocation={'latitude': 37.3868, 'longitude': 126.8636}, permissions=['geolocation', 'camera', 'microphone'],
        locale='ko-KR', timezone_id='Asia/Seoul', color_scheme='light')
    ctx.add_init_script("if (window === window.top) {" + BASE_INIT[:-11] + init_extra + "}catch(e){}}")
    st = make_routes(ctx)
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)[:260]))
    pg.on('console', lambda m: errs.append('console.error: ' + m.text[:260]) if m.type == 'error' else None)
    pg.goto('http://127.0.0.1:%d/talk.html?v=913verify' % PORT, wait_until='domcontentloaded', timeout=90000)
    pg.wait_for_function("()=>!!window.__talk && !!window.__rk913 && !!window.__rk67 && document.getElementById('rkBootCurtain')===null", timeout=90000)
    pg.wait_for_timeout(1500)
    return ctx, pg, errs, st

def back(pg, wait=700):
    pg.evaluate("()=>{ try{ history.back(); }catch(e){} }")
    pg.wait_for_timeout(wait)

def shot(pg, name):
    p = os.path.join(OUT, name)
    pg.screenshot(path=p, timeout=30000)
    print('SHOT', p, flush=True)
    return p

def last_ai(pg):
    return pg.evaluate("()=>{const b=[...document.querySelectorAll('#bubbles > .tr-msg.ai .tr-bub')].pop(); return b? b.innerText.replace(/\\s+/g,' ').trim():'';}")

def open_chat(pg):
    pg.evaluate("()=>{try{window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('ai'));}catch(e){}}")
    pg.wait_for_timeout(600)
    pg.click('#rk103Rekki', timeout=8000)
    pg.wait_for_function("()=>document.documentElement.classList.contains('rk71-min')", timeout=12000)
    pg.wait_for_timeout(700)

TV_STATE = """()=>{ const t=document.getElementById('rk913Tv'); if(!t) return {exists:false};
  const r=t.getBoundingClientRect(); const fr=document.getElementById('rk913TvFrame');
  const lb=document.getElementById('rk913TvCh'); const orb=document.querySelector('#rk913Tv .rk913tv-orb');
  const or=orb?orb.getBoundingClientRect():null;
  return { exists:true, open:!!(window.__rk913.state().tv.open), hidden:t.hidden,
    rect:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)],
    label: lb? lb.textContent : '', labelFs: lb? parseFloat(getComputedStyle(lb).fontSize) : 0,
    src: fr? (fr.getAttribute('src')||'') : '', orb: document.querySelectorAll('#rk913Tv .rk913tv-orb').length,
    buttons: t.querySelectorAll('button').length, orbCx: or? Math.round(or.left+or.width/2) : 0, orbW: or? Math.round(or.width) : 0,
    stack: window.__talkRkStack().keys, chatOn: document.documentElement.classList.contains('rk71-min'),
    tabDisp: getComputedStyle(document.getElementById('rk101Tab')).display, docSW: document.documentElement.scrollWidth }; }"""

def say(pg, text, wait=1900, settle=True):
    """음성 턴 1회 — handleUserText(via voice) 후 말풍선·busy 정리 대기"""
    pg.evaluate("(t)=>{ try{ window.__talk.handleUserText(t, {via:'voice'}); }catch(e){ window.__rk913SayErr=String(e); } }", text)
    pg.wait_for_timeout(350)
    if settle:
        for _ in range(30):
            busy = pg.evaluate("()=>!!(window.__talk.state && window.__talk.state.busy)")
            if not busy: break
            pg.wait_for_timeout(150)
    pg.wait_for_timeout(wait - 350 if wait > 350 else 50)
    return last_ai(pg)

def dstep(pg):
    return pg.evaluate("()=>{const s=window.__rk913.state(); return s.dialog? s.dialog.step : (s.job? 'job:'+s.job.state : 'none');}")

def ctrl_state(pg):
    return pg.evaluate("""()=>{
      const c = document.getElementById('rk913Ctrl'); if(!c) return null;
      const r = c.getBoundingClientRect(); const cs = getComputedStyle(c);
      const b = document.getElementById('rk913Big'); const s = document.getElementById('rk913Sub');
      const tab = document.getElementById('rk101Tab'); const orb = document.getElementById('rkOrb');
      const tcs = tab? getComputedStyle(tab):null; const ocs = orb? getComputedStyle(orb):null;
      const drv = document.getElementById('rk913DrvBox');
      const tel = document.getElementById('rk913DrvTel');
      return { exists:true, hidden:c.hidden, disp:cs.display, status:c.getAttribute('data-status')||'',
        rect:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)],
        big: b? b.textContent : '', sub: s? s.textContent : '', pill:(document.getElementById('rk913StatePill')||{}).textContent||'',
        code:(document.getElementById('rk913Code')||{}).textContent||'',
        bigRect: b? (function(){const x=b.getBoundingClientRect(); return [Math.round(x.left),Math.round(x.top),Math.round(x.width),Math.round(x.height)];})() : null,
        bigFs: b? parseFloat(getComputedStyle(b).fontSize) : 0,
        drvShown: drv ? !drv.hidden : false, drvName: (document.getElementById('rk913DrvName')||{}).textContent||'',
        drvTel: tel ? (tel.getAttribute('href')||'') : '', drvTelHidden: tel ? tel.hidden : true,
        tabDisp: tcs? tcs.display : 'none', orbDisp: ocs? ocs.display : 'none',
        maps: c.querySelectorAll('.leaflet-container, #gnMap, iframe, svg').length,
        buttons: c.querySelectorAll('button, a').length,
        docSW: document.documentElement.scrollWidth, vw: innerWidth, vh: innerHeight,
        stackKeys: (window.__talkRkStack? window.__talkRkStack().keys : []),
        ctrlOpen: window.__rk913.state().ctrl.open, ctrlCode: window.__rk913.state().ctrl.code, ctrlStatus: window.__rk913.state().ctrl.status
      }; }""")

with sync_playwright() as pw:
    br = pw.chromium.launch(headless=True, args=ARGS)

    # ═════════════════════════ 412×915 ═════════════════════════
    print('\n== 412×915 ==', flush=True)
    ctx, pg, errs, st = new_page(br, 412, 915, True)
    open_chat(pg)

    # ── 말귀 넓게 잡기 (매처) ────────────────────────────────────────────────
    MATCH = ("(arr)=>arr.map(t=>{ try { const m = window.__rk913.match(t); return m? (m.sym||'vague') : null; } catch(e){ return 'ERR:'+e; } })")
    pos = ['내 차 고장났어', '차가 안 움직여', '시동이 안 걸려', '타이어 펑크 났어', '사고 났어', '배터리 나갔어',
           '기름 떨어졌어', '차 열쇠 잠겼어', '견인 불러줘', '차가 수렁에 빠졌어', '엔진 경고등 켜졌어', '타이어 펑크']
    mres = pg.evaluate(MATCH, pos)
    check('말귀: «내 차 고장났어·차가 안 움직여·시동이 안 걸려» 등 12개 문장 모두 출동 접수로 인식', all(x is not None for x in mres), mres)
    check('말귀: «차가 안 움직여» 인식', mres[1] == 'vague', mres[1])
    check('말귀: «시동이 안 걸려» 인식', mres[2] == 'vague', mres[2])
    check('말귀: «타이어 펑크 났어» → 타이어 펑크(빵구)', mres[3] == '빵구', mres[3])
    check('말귀: «사고 났어» → 사고', mres[4] == '사고', mres[4])
    neg = ['팔탄 대형차 정비업체 공업사 알려줘', '유튜브 틀어줘', '견인 요금 얼마야', '냉장고 고장났어',
           'CCTV 4개 틀어줘', '동의서 보여줘', '내 위치 알려줘', '요금표 보여줘']
    nres = pg.evaluate(MATCH, neg)
    check('말귀: 남의 명령·요금·업체·가전 고장 8개는 가로채지 않음(null)', all(x is None for x in nres), nres)
    check('훅: rk904Hub/라우터 명령은 그대로 양보 — tryHandle(«CCTV 4개 틀어줘»)=null', pg.evaluate("()=>window.__rk913.tryHandle('CCTV 4개 틀어줘', {via:'voice'})") is None)
    check('훅: «팔탄 대형차 정비업체 공업사 알려줘» tryHandle=null (업체 조회 보존)', pg.evaluate("()=>window.__rk913.tryHandle('팔탄 대형차 정비업체 공업사 알려줘', {via:'voice'})") is None)

    # ── ① 비회원 말로만 속도전 8문답 ─────────────────────────────────────────
    t = say(pg, '내 차 고장났어')
    check('① «내 차 고장났어» → 증상 되묻기 «어떻게 되셨어요? 타이어 펑크인가요, 견인이 필요하신가요?»',
          '어떻게 되셨어요' in t and '타이어 펑크인가요, 견인이 필요하신가요' in t, t[:120])
    check('① 상태: ask_sym', dstep(pg) == 'ask_sym', dstep(pg))
    shot(pg, '01_voice_ask_sym_412.png')

    t = say(pg, '타이어 펑크')
    check('① «타이어 펑크» → «타이어 펑크이시군요. 출동 접수 도와드릴까요?»', t.startswith('타이어 펑크이시군요. 출동 접수 도와드릴까요?'), t[:120])
    t = say(pg, '네')
    check('① «네» → «회원이세요, 비회원이세요?»', t.startswith('회원이세요, 비회원이세요?'), t[:120])
    t = say(pg, '비회원이요')
    check('① 비회원 → «처음이시면 개인 접수로 진행할게요. 전화번호 몇 번이세요?»', '처음이시면 개인 접수로 진행할게요' in t and '전화번호 몇 번이세요?' in t, t[:120])
    t = say(pg, '공일공 일이삼사 오육칠팔')
    check('① 번호(«공일공 일이삼사 오육칠팔») 받아 읽어 확인 «010-1234-5678 맞으세요?»', t.startswith('010-1234-5678 맞으세요?'), t[:120])
    t = say(pg, '네')
    check('① «네» → 차종 질문 «차종이 뭐예요?»', '차종이 뭐예요' in t, t[:120])
    t = say(pg, '5톤 윙바디')
    check('① «5톤 윙바디» → «번호판도 말해 주세요.»', t.startswith('번호판도 말해 주세요.'), t[:120])
    t = say(pg, '82가 0291', wait=900)
    check('① «82가 0291» → «3초 뒤 자동 접수» 안내', '3초 뒤 자동 접수' in t, t[:120])
    check('① 전화번호 되묻기 없이 바로 접수(대답하면 다시 안 묻고 다음 단계)', pg.evaluate("()=>window.__rk913.state().dialog && window.__rk913.state().dialog.step") == 'job', pg.evaluate("()=>window.__rk913.state().dialog"))

    # 3초 카운트다운 → 자동 접수 → 간단 관제
    pg.wait_for_function("()=>!!(window.__rk913 && window.__rk913.state().ctrl.open)", timeout=15000)
    pg.wait_for_timeout(900)
    cs = ctrl_state(pg)
    check('① 3초 자동 접수 → 접수번호 913001 받아 간단 관제 화면 자동 열림', cs['ctrlOpen'] is True and cs['ctrlCode'] == '913001', (cs['ctrlOpen'], cs['ctrlCode']))
    check('① 간단 관제: 화면 꽉 채움(412×915) · 가로 넘침 0', cs['rect'] == [0, 0, 412, 915] and cs['docSW'] <= 412 + 1, (cs['rect'], cs['docSW']))
    check('① 간단 관제: 기사 «안 옴» 상태 크게 — «기사님을 찾고 있어요» · «아직 기사님이 안 오고 있어요»',
          cs['big'] == '기사님을 찾고 있어요' and '아직 기사님이 안 오고 있어요' in cs['sub'] and cs['pill'].startswith('안 옴'), (cs['big'], cs['sub'], cs['pill']))
    check('① 간단 관제: 지도·메뉴 없음(지도/iframe/svg 0) · 버튼은 전화·닫기·✕ 만', cs['maps'] == 0 and cs['buttons'] <= 4, (cs['maps'], cs['buttons']))
    check('① 간단 관제: 하단 4탭·레키 구슬 숨김(한눈에)', cs['tabDisp'] == 'none' and cs['orbDisp'] == 'none', (cs['tabDisp'], cs['orbDisp']))
    check('① 간단 관제: 접수번호 표시 #913001', '#913001' in cs['code'], cs['code'])
    shot(pg, '05_control_new_412.png')

    # 접수 데이터 — 비회원(개인 고객) + 번호 + 차량 + 위치
    sub = st['submits'][-1] if st['submits'] else {}
    check('① 접수 payload: 비회원(guest) · 타이어 펑크(빵구)', sub.get('mode') == 'guest' and sub.get('symptom') == '타이어 펑크' and sub.get('symptom_code') == '빵구', sub)
    check('① 접수 payload: 전화번호 010-1234-5678', sub.get('phone') == '010-1234-5678', sub.get('phone'))
    check('① 접수 payload: 차량 «5톤 윙바디 · 82가0291»', '5톤 윙바디' in (sub.get('car') or '') and '82가0291' in (sub.get('car') or ''), sub.get('car'))
    check('① 접수 payload: 위치 — GPS 주소(목감동)', '목감동' in (sub.get('addr_ko') or ''), sub.get('addr_ko'))
    reg = pg.evaluate("()=>JSON.parse(localStorage.getItem('rk101_profile_v1')||'null')")
    check('① 자동 등록: 내 정보(rk101_profile_v1)에 번호 010-1234-5678 · 차 5톤 윙바디 · 82가0291 누적',
          bool(reg) and reg.get('phone') == '010-1234-5678' and reg.get('vehicle', {}).get('model') == '5톤 윙바디' and reg.get('vehicle', {}).get('plate') == '82가0291', reg)
    cc = pg.evaluate("()=>JSON.parse(localStorage.getItem('rk_cust_car_v1')||'null')")
    check('① 호환 기록(rk_cust_car_v1)에도 등록 누적', bool(cc) and cc.get('tel') == '010-1234-5678' and cc.get('model') == '5톤 윙바디' and cc.get('car') == '82가0291', cc)
    job = pg.evaluate("()=>window.__rk913.state().jobs[window.__rk913.state().jobs.length-1]")
    check('① 접수 화면: 1→2단계를 건너뛰고 바로 접수 확인(화면 단계 [0, 2, 3, 4])', job and job['stages'][:2] == [0, 2] and 4 in job['stages'], job and job['stages'])

    # 상태 변화 — 기사 배정(오는 중) · 완료
    st['item_status'] = 'ASSIGNED'
    pg.wait_for_function("()=>{const c=document.getElementById('rk913Ctrl'); return c && c.getAttribute('data-status')==='ASSIGNED';}", timeout=6000)
    pg.wait_for_timeout(300)
    cs = ctrl_state(pg)
    check('① 2초 상태 조회: ASSIGNED → «기사님이 오고 있어요» 크게', cs['big'] == '기사님이 오고 있어요' and cs['pill'].startswith('오는 중'), (cs['big'], cs['pill']))
    check('① 배정: 기사 이름·차량·전화(tel:) 표시', cs['drvShown'] is True and '김민수' in cs['drvName'] and cs['drvTel'] == 'tel:01022223333', (cs['drvName'], cs['drvTel']))
    check('① 관제 상태 조회 실제로 있었음(queries>0)', st['item_queries'] > 0, st['item_queries'])
    shot(pg, '06_control_assigned_412.png')
    st['item_status'] = 'DONE'
    pg.wait_for_function("()=>{const c=document.getElementById('rk913Ctrl'); return c && c.getAttribute('data-status')==='DONE';}", timeout=6000)
    pg.wait_for_timeout(300)
    cs = ctrl_state(pg)
    check('① 완료 → «출동이 끝났어요»', cs['big'] == '출동이 끝났어요' and cs['pill'].startswith('완료'), (cs['big'], cs['pill']))

    # 뒤로가기 1번 = 관제 닫힘(LIFO)
    back(pg, 700)
    cs = ctrl_state(pg)
    check('① 뒤로가기 1번 → 간단 관제 닫힘(LIFO) · 관제 겹 제거', cs['hidden'] is True and cs['ctrlOpen'] is False and 'x:v913ctrl' not in cs['stackKeys'], (cs['hidden'], cs['stackKeys']))

    # ── ② «레키야 관제 상황 열어줘» 말로 전면 ────────────────────────────────
    t = say(pg, '레키야 관제 상황 열어줘')
    pg.wait_for_timeout(600)
    cs = ctrl_state(pg)
    check('② «레키야 관제 상황 열어줘» → 말로 전면 관제 즉시 열림', cs['hidden'] is False and cs['ctrlOpen'] is True and cs['rect'] == [0, 0, 412, 915], (cs['hidden'], cs['rect']))
    check('② 응답에 «관제 상황 열어드릴게요»', '관제 상황 열어드릴게요' in t, t[:100])
    check('② 마지막 접수번호 #913001 로 상태 조회', cs['ctrlCode'] == '913001' and cs['code'] == '접수번호 #913001', (cs['ctrlCode'], cs['code']))
    check('② 열림 = 스택 맨 위 1겹(x:v913ctrl)', bool(cs['stackKeys']) and cs['stackKeys'][-1] == 'x:v913ctrl', cs['stackKeys'])
    pg.click('#rk913CloseBtn'); pg.wait_for_timeout(700)
    cs = ctrl_state(pg)
    check('② [닫기] → 관제 닫힘 · 관제 겹 제거', cs['hidden'] is True and 'x:v913ctrl' not in cs['stackKeys'], (cs['hidden'], cs['stackKeys']))

    # ── ⑱ «KBS TV 틀어줘» · «YTN TV 틀어줘» → 생방송을 화면 가득 전체 화면으로 ──
    t = say(pg, 'KBS TV 틀어줘')
    pg.wait_for_timeout(800)
    tv = pg.evaluate(TV_STATE)
    check('⑱ «KBS TV 틀어줘» → 그 채널 생방송 전체 화면 열림(412×915) · 가로 넘침 0', tv['open'] is True and tv['rect'] == [0, 0, 412, 915] and tv['docSW'] <= 413, tv)
    check('⑱ 위엔 채널명만 작게 «KBS TV» (13px)', tv['label'] == 'KBS TV' and tv['labelFs'] <= 15, (tv['label'], tv['labelFs']))
    check('⑱ 화면 가득 TV 임베드(iframe src=youtube embed)', tv['src'].startswith('https://www.youtube.com/embed/'), tv['src'][:90])
    check('⑱ 밑엔 레키 구슬 하나만(가운데 · 58px · 버튼 1개)', tv['orb'] == 1 and tv['buttons'] == 1 and tv['orbCx'] == 206 and 50 <= tv['orbW'] <= 64, (tv['orb'], tv['buttons'], tv['orbCx'], tv['orbW']))
    check('⑱ TV 전체 화면 동안 하단 4탭 숨김', tv['tabDisp'] == 'none', tv['tabDisp'])
    shot(pg, '17_tv_kbs_412.png')
    pg.click('#rk913TvOrb'); pg.wait_for_timeout(400)
    ob = pg.evaluate("()=>({tap: !!window.__rk913OrbTap, rec: !!(window.__talk.state && window.__talk.state.rec)})")
    check('⑱ 레키 구슬 탭 → 말로 듣기 시작(채널 변경·꺼줘를 말로)', ob['tap'] is True and ob['rec'] is True, ob)
    pg.evaluate("()=>{ try{ window.__talk.stopRec('cancel'); }catch(e){} }")
    pg.wait_for_timeout(400)
    t = say(pg, 'YTN TV 틀어줘')
    pg.wait_for_timeout(700)
    tv = pg.evaluate(TV_STATE)
    check('⑱ «YTN TV 틀어줘» → 말로 채널 변경(YTN TV)', tv['open'] is True and tv['label'] == 'YTN TV' and ('YTN' in t), (tv['label'], t[:60]))
    back(pg, 800)
    tv = pg.evaluate(TV_STATE)
    check('⑱ 뒤로가기 1번 → TV 닫힘 · 대화방 그대로(LIFO)', tv['open'] is False and tv['hidden'] is True and 'x:v913tv' not in tv['stack'] and tv['chatOn'] is True, (tv['open'], tv['stack'], tv['chatOn']))
    t = say(pg, 'YTN TV 틀어줘')
    pg.wait_for_timeout(600)
    tv = pg.evaluate(TV_STATE)
    check('⑱ 다시 «YTN TV 틀어줘» → 전체 화면 다시 열림', tv['open'] is True and tv['label'] == 'YTN TV', (tv['open'], tv['label']))
    t = say(pg, '꺼줘')
    pg.wait_for_timeout(500)
    tv = pg.evaluate(TV_STATE)
    check('⑱ «꺼줘» → TV 닫힘 · TV 겹 제거', tv['open'] is False and tv['hidden'] is True and 'x:v913tv' not in tv['stack'], (tv['open'], tv['stack']))




    # ── ③ 이제 «등록된 회원» — 증상만 말하면 2단계 없이 바로 접수 ─────────────
    st['seq'] = 913002
    t = say(pg, '사고 났어')
    check('③ 등록 후 «사고 났어» → «사고 났시군요. 출동 접수 도와드릴까요?»', t.startswith('사고 났시군요. 출동 접수 도와드릴까요?'), t[:120])
    t = say(pg, '네')
    check('③ «네» → 회원 질문', t.startswith('회원이세요, 비회원이세요?'), t[:120])
    t = say(pg, '회원이에요', wait=900)
    check('③ 회원 → 번호·차량 다시 안 묻고 «회원 확인됐어요 … 3초 뒤 자동 접수할게요»', '회원 확인됐어요' in t and '3초 뒤 자동 접수' in t and '전화번호 몇 번' not in t, t[:120])
    pg.wait_for_function("()=>!!(window.__rk913 && window.__rk913.state().ctrl.open)", timeout=15000)
    pg.wait_for_timeout(600)
    job2 = pg.evaluate("()=>window.__rk913.state().jobs[window.__rk913.state().jobs.length-1]")
    check('③ 회원: 2단계(고객 유형) 아예 없음 — 단계 [0, 2, 3, 4]', job2 and 1 not in job2['stages'] and job2['stages'][:2] == [0, 2], job2 and job2['stages'])
    sub2 = st['submits'][-1] if st['submits'] else {}
    check('③ 회원 접수 payload: mode=member · 사고 · 자동 채운 번호·차량', sub2.get('mode') == 'member' and sub2.get('symptom') == '사고' and sub2.get('phone') == '010-1234-5678' and '5톤 윙바디' in (sub2.get('car') or ''), sub2)
    cs = ctrl_state(pg)
    check('③ 회원 접수 후 간단 관제 열림(#913002)', cs['ctrlOpen'] is True and cs['code'] == '접수번호 #913002', (cs['ctrlOpen'], cs['code']))
    back(pg, 700)
    cs = ctrl_state(pg)
    check('③ 뒤로가기 → 관제 닫힘', cs['hidden'] is True and 'x:v913ctrl' not in cs['stackKeys'], cs['stackKeys'])

    # ── ④ 수동 메뉴 순서 (같은 화면 · 등록된 회원 상태) ────────────────────────
    pg.evaluate("()=>{ window.__rk867.openWip(); }")
    pg.wait_for_function("()=>{const s=window.__rk67.state(); return s.open && s.stage===0;}", timeout=9000)
    pg.wait_for_timeout(500)
    m0 = pg.evaluate("""()=>({prog:!!document.getElementById('rk67Prog'), ttl:(document.getElementById('rk67Ttl')||{}).textContent||'',
        syms:document.querySelectorAll('#rk67SymGrid button[data-rk67sym]').length, callHref:(document.getElementById('rk67CallAsk')||{getAttribute:()=>''}).getAttribute('href')||'',
        callTx:(document.getElementById('rk67CallAsk')||{}).textContent||'', modes:document.querySelectorAll('#rk67Modes button').length})""")
    check('④ 수동 1단계 = 증상 선택 9칸 먼저 + «전화로 상담하기»(tel:15994984) 두 갈래', m0['syms'] == 9 and m0['callHref'] == 'tel:15994984' and '전화로 상담하기' in m0['callTx'] and m0['ttl'] == '어떤 고장인가요?', m0)
    check('④ 등록된 분은 1단계에도 단계 번호 없음(#rk67Prog 없음)', m0['prog'] is False, m0['prog'])
    shot(pg, '07_manual_step0_member_412.png')
    pg.click('#rk67SymGrid button[data-rk67sym="빵구"]')
    pg.wait_for_timeout(700)
    m1 = pg.evaluate("()=>{const s=window.__rk67.state(); return {stage:s.stage, mode:s.mode, prog:!!document.getElementById('rk67Prog'), phone:(document.getElementById('rk67Phone')||{}).value, car:(document.getElementById('rk67Car')||{}).value};}")
    check('④ 등록된 분: 증상만 누르면 2단계 없이 곧바로 접수 확인 · 번호·차량 자동 채움 · 단계 번호 없음',
          m1['stage'] == 2 and m1['mode'] == 'member' and m1['prog'] is False and m1['phone'] == '010-1234-5678' and '5톤 윙바디' in m1['car'], m1)
    shot(pg, '08_manual_confirm_member_412.png')
    pg.evaluate("()=>{ window.__talk.closeGoNow(); window.__rk67.close(); }")
    pg.wait_for_timeout(900)

    pe = [e for e in errs if e.startswith('pageerror:')]; ce = [e for e in errs if e.startswith('console.error:')]
    check('412×915 pageerror 0', len(pe) == 0, pe[:3])
    check('412×915 console.error 0', len(ce) == 0, ce[:4])
    ctx.close()

    # ── ④-b 수동(비회원) 새 화면 412 — 1/3 → 2/3 → 3/3 ─────────────────────────
    print('\n== 412×915 수동(비회원) ==', flush=True)
    ctx, pg, errs, st2 = new_page(br, 412, 915, True)
    pg.evaluate("()=>{ window.__rk867.openWip(); }")
    pg.wait_for_function("()=>{const s=window.__rk67.state(); return s.open && s.stage===0;}", timeout=9000)
    pg.wait_for_timeout(500)
    a0 = pg.evaluate("()=>({prog:(document.getElementById('rk67Prog')||{}).textContent||'', ttl:(document.getElementById('rk67Ttl')||{}).textContent||'', syms:document.querySelectorAll('#rk67SymGrid button[data-rk67sym]').length, call:!!document.getElementById('rk67CallAsk')})")
    check('④ 수동(미등록) 1/3: «어떤 고장인가요?» 증상 9칸 + 전화로 상담하기 · 단계 «1 / 3»', a0['prog'] == '1 / 3' and a0['ttl'] == '어떤 고장인가요?' and a0['syms'] == 9 and a0['call'], a0)
    shot(pg, '09_manual_step0_guest_412.png')
    pg.click('#rk67SymGrid button[data-rk67sym="방전"]')
    pg.wait_for_timeout(700)
    a1 = pg.evaluate("""()=>{const s=window.__rk67.state(); const bs=[...document.querySelectorAll('#rk67Modes button')].map(b=>b.id+':'+b.textContent.replace(/\\s+/g,' ').trim());
       return {stage:s.stage, prog:(document.getElementById('rk67Prog')||{}).textContent||'', ttl:(document.getElementById('rk67Ttl')||{}).textContent||'', btns:bs};}""")
    check('④ 수동 2/3 = 회원 / 개인 고객 · 비회원 두 갈래 (증상 다음 순서)', a1['stage'] == 1 and a1['prog'] == '2 / 3' and len(a1['btns']) == 2 and any('회원' in b and '비회원' not in b for b in a1['btns']) and any('개인 고객' in b and '비회원' in b for b in a1['btns']), a1)
    shot(pg, '10_manual_step1_guest_412.png')
    pg.click('#rk67ModeGuest'); pg.wait_for_timeout(500)
    a2 = pg.evaluate("""()=>({form:!!document.getElementById('rk67GuestForm'), phone:!!document.getElementById('rk67GPhone'), model:!!document.getElementById('rk67GModel'), plate:!!document.getElementById('rk67GPlate'), go:!!document.getElementById('rk67GuestGo')})""")
    check('④ 비회원 2단계 = 전화번호·차종·번호판 가입 등록 칸', all(a2.values()), a2)
    shot(pg, '11_manual_guest_form_412.png')
    pg.fill('#rk67GPhone', '010-7777-8888'); pg.fill('#rk67GModel', '1톤 포터'); pg.fill('#rk67GPlate', '34나5678')
    pg.click('#rk67GuestGo'); pg.wait_for_timeout(600)
    a3 = pg.evaluate("""()=>{const s=window.__rk67.state(); const p=JSON.parse(localStorage.getItem('rk101_profile_v1')||'null');
       return {stage:s.stage, mode:s.mode, prog:(document.getElementById('rk67Prog')||{}).textContent||'', phone:(document.getElementById('rk67Phone')||{}).value, car:(document.getElementById('rk67Car')||{}).value, saved:p&&p.phone, savedModel:p&&p.vehicle&&p.vehicle.model};}""")
    check('④ 등록하고 다음 → 3/3 접수 확인 · 입력한 번호·차량 채워짐 · 내 정보에 자동 등록 누적',
          a3['stage'] == 2 and a3['mode'] == 'guest' and a3['prog'] == '3 / 3' and a3['phone'] == '010-7777-8888' and '1톤 포터' in a3['car'] and a3['saved'] == '010-7777-8888' and a3['savedModel'] == '1톤 포터', a3)
    shot(pg, '12_manual_confirm_guest_412.png')
    # 뒤로가기 LIFO: 3/3 → 2/3
    back(pg, 700)
    a4 = pg.evaluate("()=>{const s=window.__rk67.state(); return {open:s.open, stage:s.stage};}")
    check('④ 뒤로가기 1번 → 3/3 확인에서 2/3로 복귀(LIFO)', a4['open'] is True and a4['stage'] == 1, a4)
    pg.evaluate("()=>{ window.__talk.closeGoNow(); window.__rk67.close(); }")
    pg.wait_for_timeout(700)
    pe = [e for e in errs if e.startswith('pageerror:')]; ce = [e for e in errs if e.startswith('console.error:')]
    check('수동(비회원) 412 pageerror 0 · console.error 0', len(pe) == 0 and len(ce) == 0, (pe[:2], ce[:3]))
    ctx.close()

    # ═════════════════════════ 360×700 ═════════════════════════
    print('\n== 360×700 ==', flush=True)
    ctx, pg, errs, st = new_page(br, 360, 700, True)
    # 수동 1단계 (360) 미리보기
    pg.evaluate("()=>{ window.__rk867.openWip(); }")
    pg.wait_for_function("()=>{const s=window.__rk67.state(); return s.open && s.stage===0;}", timeout=9000)
    pg.wait_for_timeout(500)
    shot(pg, '13_manual_step0_guest_360.png')
    pg.evaluate("()=>{ window.__talk.closeGoNow(); window.__rk67.close(); }")
    pg.wait_for_timeout(900)

    t = say(pg, '차가 안 움직여')
    check('360: «차가 안 움직여» → 타이어 펑크인가요, 견인이 필요하신가요?', '타이어 펑크인가요, 견인이 필요하신가요?' in t, t[:100])
    t = say(pg, '견인이요')
    check('360: 답 «견인이요» → «견인이 필요하시군요. 출동 접수 도와드릴까요?»', t.startswith('견인이 필요하시군요. 출동 접수 도와드릴까요?'), t[:120])
    say(pg, '네')
    t = say(pg, '처음이에요')
    check('360: «처음이에요» → «처음이시면 개인 접수로 진행할게요. 전화번호 몇 번이세요?»', '처음이시면 개인 접수로 진행할게요' in t and '전화번호 몇 번이세요?' in t, t[:120])
    t = say(pg, '010 2222 3333')
    check('360: 번호 → «010-2222-3333 맞으세요?»', t.startswith('010-2222-3333 맞으세요?'), t[:100])
    say(pg, '아니요')
    t = say(pg, '010-2222-3456')
    check('360: «아니요» → 다시 묻고 새 번호 «010-2222-3456 맞으세요?»', t.startswith('010-2222-3456 맞으세요?'), t[:100])
    say(pg, '네')
    say(pg, '1톤 탑차')
    t = say(pg, '31바 4082', wait=900)
    check('360: 차종·번호판 → «3초 뒤 자동 접수»', '3초 뒤 자동 접수' in t, t[:100])
    pg.wait_for_function("()=>!!(window.__rk913 && window.__rk913.state().ctrl.open)", timeout=15000)
    pg.wait_for_timeout(800)
    cs = ctrl_state(pg)
    check('360: 간단 관제 360×700 꽉 참 · 가로 넘침 0', cs['rect'] == [0, 0, 360, 700] and cs['docSW'] <= 361, (cs['rect'], cs['docSW']))
    check('360: 큰 상태 글씨 «기사님을 찾고 있어요» 보임 · 글씨 30px 이상', cs['big'] == '기사님을 찾고 있어요' and cs['bigFs'] >= 30, (cs['big'], cs['bigFs']))
    check('360: 큰 글씨가 화면 안에 다 들어감(가로 넘침 0)', cs['bigRect'] and cs['bigRect'][0] >= 0 and cs['bigRect'][0] + cs['bigRect'][2] <= 360, cs['bigRect'])
    shot(pg, '14_control_new_360.png')
    sub = st['submits'][-1] if st['submits'] else {}
    check('360: payload — 견인 · 010-2222-3456(고친 번호) · 1톤 탑차 · 31바4082', sub.get('symptom') == '견인' and sub.get('phone') == '010-2222-3456' and '1톤 탑차' in (sub.get('car') or '') and '31바4082' in (sub.get('car') or ''), sub)
    st['item_status'] = 'ASSIGNED'
    pg.wait_for_function("()=>{const c=document.getElementById('rk913Ctrl'); return c && c.getAttribute('data-status')==='ASSIGNED';}", timeout=6000)
    pg.wait_for_timeout(300)
    cs = ctrl_state(pg)
    check('360: 배정 → «기사님이 오고 있어요» (기사 이름·전화)', cs['big'] == '기사님이 오고 있어요' and cs['drvShown'] is True and cs['drvTel'] == 'tel:01022223333', (cs['big'], cs['drvName'], cs['drvTel']))
    check('360: 배정 화면 가로 넘침 0', cs['docSW'] <= 361, cs['docSW'])
    shot(pg, '15_control_assigned_360.png')
    back(pg, 600)
    cs = ctrl_state(pg)
    check('360: 뒤로가기 1번 → 관제 닫힘(LIFO)', cs['hidden'] is True and 'x:v913ctrl' not in cs['stackKeys'], cs['stackKeys'])
    pe = [e for e in errs if e.startswith('pageerror:')]; ce = [e for e in errs if e.startswith('console.error:')]
    check('360×700 pageerror 0', len(pe) == 0, pe[:3])
    check('360×700 console.error 0', len(ce) == 0, ce[:4])
    ctx.close()

    # ═════════════════════════ 1280×720 ═════════════════════════
    print('\n== 1280×720 ==', flush=True)
    ctx, pg, errs, st = new_page(br, 1280, 720, False)
    t = say(pg, '타이어 펑크 났어')
    check('1280: «타이어 펑크 났어» → «타이어 펑크이시군요. 출동 접수 도와드릴까요?» (증상 바로 확인)', t.startswith('타이어 펑크이시군요. 출동 접수 도와드릴까요?'), t[:110])
    say(pg, '네')
    t = say(pg, '비회원이요')
    check('1280: 비회원 → 전화번호 질문', '전화번호 몇 번이세요?' in t, t[:100])
    t = say(pg, '010-9000-1234')
    check('1280: «010-9000-1234 맞으세요?»', t.startswith('010-9000-1234 맞으세요?'), t[:100])
    say(pg, '네')
    say(pg, '5톤 메가트럭')
    t = say(pg, '82가 0291', wait=900)
    check('1280: 차종·번호판 → 자동 접수 안내', '3초 뒤 자동 접수' in t, t[:100])
    pg.wait_for_function("()=>!!(window.__rk913 && window.__rk913.state().ctrl.open)", timeout=15000)
    pg.wait_for_timeout(800)
    cs = ctrl_state(pg)
    check('1280: 간단 관제 1280×720 꽉 참 · 가로 넘침 0', cs['rect'] == [0, 0, 1280, 720] and cs['docSW'] <= 1281, (cs['rect'], cs['docSW']))
    check('1280: 큰 상태 글씨(넓은 화면 44px+) «기사님을 찾고 있어요»', cs['big'] == '기사님을 찾고 있어요' and cs['bigFs'] >= 44, (cs['big'], cs['bigFs']))
    check('1280: 지도·메뉴 없음(지도/iframe/svg 0)', cs['maps'] == 0, cs['maps'])
    shot(pg, '16_control_new_1280.png')
    # 사람이 직접 확인: 음성 말귀 «레키야 관제 상황 열어줘» 도 1280 에서 동작
    back(pg, 600)
    t = say(pg, '레키야 관제 상황 열어줘')
    pg.wait_for_timeout(600)
    cs = ctrl_state(pg)
    check('1280: «레키야 관제 상황 열어줘» → 전면 관제 열림', cs['hidden'] is False and cs['ctrlOpen'] is True and '관제 상황 열어드릴게요' in t, (cs['hidden'], t[:60]))
    pg.click('#rk913CtrlX'); pg.wait_for_timeout(600)
    cs = ctrl_state(pg)
    check('1280: [✕] → 관제 닫힘', cs['hidden'] is True and 'x:v913ctrl' not in cs['stackKeys'], cs['stackKeys'])
    pe = [e for e in errs if e.startswith('pageerror:')]; ce = [e for e in errs if e.startswith('console.error:')]
    check('1280×720 pageerror 0', len(pe) == 0, pe[:3])
    check('1280×720 console.error 0', len(ce) == 0, ce[:4])
    ctx.close()
    br.close()

ok = sum(1 for r in R if r['ok'])
print('\nRESULT %d/%d PASS' % (ok, len(R)))
json.dump(R, open(os.path.join(OUT, 'result_v913.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
srv.shutdown()
sys.exit(0 if ok == len(R) else 1)
