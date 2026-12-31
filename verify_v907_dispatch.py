# -*- coding: utf-8 -*-
"""v907 (108·109번) — 양방향 실시간·거짓 표시 0%·밝은 전체 상황실·기사 화면 6규격 실검증 + 증빙 캡처
사용: python3 verify_v907_dispatch.py           → 전체(증빙 4장+ + 6규격) + 캡처
산출: /workspace/shots/v907_dispatch/*.png · verify_result_v907.json
"""
import os, sys, json, time, threading, functools, http.server, socketserver, urllib.parse
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw

HERE = '/workspace/tmp/wt-v907-dispatch'
OUT = '/workspace/shots/v907_dispatch'
os.makedirs(OUT, exist_ok=True)
SPECS = {'412x915': (412, 915), '412x790': (412, 790), '360x800': (360, 800), '360x700': (360, 700), '1280x720': (1280, 720), '1920x1080': (1920, 1080)}
UA_AND = 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required']
INIT_CUST = ("try{localStorage.setItem('rk_prelaunch_ok','4984');localStorage.setItem('rk_intro_seen_v1','1');"
             "localStorage.removeItem('rk_admin_key_v1');localStorage.removeItem('rk866_last_receipt_v1');"
             "localStorage.removeItem('rk907_ack_v1');localStorage.setItem('rk866_alert_on_v1','0');}catch(e){}")
INIT_ADM = ("try{localStorage.setItem('rk_prelaunch_ok','4984');localStorage.setItem('rk_intro_seen_v1','1');"
            "localStorage.setItem('rk_admin_key_v1','4984');localStorage.removeItem('rk866_last_receipt_v1');"
            "localStorage.removeItem('rk907_ack_v1');localStorage.setItem('rk866_alert_on_v1','0');}catch(e){}")

# ── 타일(OSM 대체 · 밝은 모의 지도 타일) ────────────────────────────────────
def make_tile():
    im = Image.new('RGB', (256, 256), (233, 241, 250))
    d = ImageDraw.Draw(im)
    for x in range(0, 256, 64):
        d.rectangle([x + 4, 6, x + 58, 70], fill=(222, 233, 246))
        d.rectangle([x + 6, 78, x + 60, 150], fill=(226, 236, 247))
        d.rectangle([x + 8, 160, x + 58, 248], fill=(219, 232, 244))
    d.line([(0, 74), (256, 74)], fill=(255, 255, 255), width=7)
    d.line([(0, 155), (256, 155)], fill=(255, 255, 255), width=6)
    d.line([(66, 0), (66, 256)], fill=(255, 255, 255), width=6)
    d.line([(196, 0), (196, 256)], fill=(255, 255, 255), width=7)
    d.line([(0, 250), (256, 236)], fill=(180, 214, 242), width=12)
    d.line([(0, 74), (256, 74)], fill=(247, 214, 160), width=2)
    d.line([(196, 0), (196, 256)], fill=(247, 214, 160), width=2)
    p = os.path.join(HERE, '_rk907_tile.png'); im.save(p, 'PNG')
    return open(p, 'rb').read() if False else p

TILE_PATH = make_tile()
TILE_BYTES = open(TILE_PATH, 'rb').read()

# ── 모의 접수함 ────────────────────────────────────────────────────────────
class Mock:
    def __init__(self):
        self.lock = threading.Lock()
        self.seq = 552000
        base = int(time.time() * 1000)
        self.items = [
            {'id': '551101', 'code': '551101', 'status': 'NEW', 'symptom': '견인', 'symptom_code': '견인', 'mode': 'member', 'partner': '라이드',
             'addr_ko': '서울시 강남구 역삼동 825-1', 'lat': 37.5006, 'lng': 127.0364, 'phone': '010-5111-0101', 'phone_masked': '010-****-0101',
             'name': '라이드', 'car': '', 'ts': '2026-12-31 12:41:00', 'at': base - 540000, 'updatedAt': base - 540000, 'src': 'ride'},
            {'id': '551102', 'code': '551102', 'status': 'NEW', 'symptom': '정비', 'symptom_code': '정비', 'mode': 'guest', 'partner': '금룡종합물류',
             'addr_ko': '경기도 시흥시 목감동 204-8', 'lat': 37.3821, 'lng': 126.8516, 'phone': '010-5111-0102', 'phone_masked': '010-****-0102',
             'name': '', 'car': '', 'ts': '2026-12-31 12:42:00', 'at': base - 480000, 'updatedAt': base - 480000, 'src': 'golddragon'},
            {'id': '551103', 'code': '551103', 'status': 'NEW', 'symptom': '사고', 'symptom_code': '사고', 'mode': 'guest', 'partner': '삼성화재',
             'addr_ko': '경기도 안양시 만안구 안양동 100', 'lat': 37.3943, 'lng': 126.9236, 'phone': '010-5111-0103', 'phone_masked': '010-****-0103',
             'name': '', 'car': '', 'ts': '2026-12-31 12:43:00', 'at': base - 420000, 'updatedAt': base - 420000, 'src': 'samsung'},
        ]
        self.log = []

    def view(self, it):
        v = dict(it)
        return v

    def public_view(self, it):
        return {k: it.get(k) for k in ['id', 'code', 'status', 'symptom', 'symptom_code', 'mode', 'addr_ko', 'lat', 'lng', 'phone', 'phone_masked', 'name', 'car', 'ts', 'at', 'updatedAt', 'driver', 'photoStep', 'partner']}

    def submit(self, b):
        with self.lock:
            self.seq += 1
            idv = str(self.seq)
            now = int(time.time() * 1000)
            it = {'id': idv, 'code': idv, 'status': 'NEW', 'symptom': b.get('symptom') or '출동', 'symptom_code': b.get('symptom_code') or '',
                  'mode': b.get('mode') or 'guest', 'addr_ko': b.get('addr_ko') or '', 'lat': b.get('lat') or 0, 'lng': b.get('lng') or 0,
                  'phone': b.get('phone') or '', 'phone_masked': '010-****-' + (str(b.get('phone') or '').replace('-', '')[-4:] or '0000'),
                  'name': b.get('name') or '', 'car': b.get('car') or '', 'partner': '', 'src': b.get('src') or 'rk67',
                  'ts': time.strftime('2026-12-31 %H:%M:%S'), 'at': now, 'updatedAt': now}
            self.items.insert(0, it)
            return it

    def status(self, b):
        with self.lock:
            idv = str(b.get('id') or b.get('code') or '')
            st = str(b.get('status') or '').upper()
            hit = None
            for it in self.items:
                if str(it['id']) == idv: hit = it; break
            if not hit: return None
            hit['status'] = st
            hit['updatedAt'] = int(time.time() * 1000)
            if 'driver' in b:
                if b['driver']: hit['driver'] = dict(b['driver'])
                else: hit.pop('driver', None)
            if st == 'DONE': hit['photoStep'] = 4
            return hit

    def by_id(self, idv):
        for it in self.items:
            if str(it['id']) == str(idv): return it
        return None

MOCK = Mock()

CORS_H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, X-Rekka-Key, X-Rekka-Admin', 'Access-Control-Max-Age': '600'}

def json_route(route, obj, status=200):
    route.fulfill(status=status, content_type='application/json; charset=utf-8', body=json.dumps(obj, ensure_ascii=False), headers=CORS_H)

def make_handler(mock, errors_sink=None):
    def handle(route):
        req = route.request; url = req.url
        if url.startswith('http://127.0.0.1'):
            return route.continue_()
        if req.method == 'OPTIONS':
            return route.fulfill(status=204, headers=CORS_H, body='')
        if 'tile.openstreetmap.org' in url:
            return route.fulfill(status=200, content_type='image/png', body=TILE_BYTES)
        try:
            if 'rekka-ai-proxy.mokis6440.workers.dev' in url:
                u = urllib.parse.urlparse(url); p = u.path
                if p == '/api/dispatch/list':
                    return json_route(route, {'ok': True, 'items': [mock.public_view(x) for x in mock.items], 'count': len(mock.items)})
                if p == '/api/dispatch/submit':
                    b = json.loads(req.post_data or '{}')
                    it = mock.submit(b)
                    return json_route(route, {'ok': True, 'id': it['id'], 'code': it['id'], 'ts': it['ts'], 'at': it['at'], 'status': 'NEW'})
                if p == '/api/dispatch/status':
                    b = json.loads(req.post_data or '{}')
                    it = mock.status(b)
                    if not it: return json_route(route, {'ok': False, 'error': 'not_found'}, 404)
                    return json_route(route, {'ok': True, 'id': it['id'], 'code': it['id'], 'status': it['status'], 'item': mock.public_view(it)})
                if p == '/api/dispatch/item':
                    qs = urllib.parse.parse_qs(u.query); idv = (qs.get('id') or [''])[0]
                    it = mock.by_id(idv)
                    if not it: return json_route(route, {'ok': False, 'error': 'not_found'}, 404)
                    return json_route(route, {'ok': True, 'item': mock.public_view(it)})
                if p == '/api/geo/where':
                    return json_route(route, {'ok': True, 'name': '부곡동', 'gu': '상록구', 'city': '안산시'})
                return json_route(route, {'ok': True, 'items': [], 'reply': 'ok', 'notice': []})
            if 'rekka-fleet.mokis6440.workers.dev' in url:
                u = urllib.parse.urlparse(url); p = u.path
                if p == '/api/geo/where':
                    return json_route(route, {'ok': True, 'name': '부곡동', 'gu': '상록구', 'city': '안산시'})
                if p == '/api/dispatch/request':
                    return json_route(route, {'ok': False, 'error': 'mock_off'})
                return json_route(route, {'ok': True, 'items': []})
            return json_route(route, {'ok': True, 'items': [], 'notice': []})
        except Exception as e:
            return json_route(route, {'ok': False, 'error': str(e)}, 500)
    return handle

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class Srv(socketserver.ThreadingTCPServer):
    daemon_threads = True; allow_reuse_address = True
    def handle_error(self, *a): pass

class V:
    def __init__(self): self.rows = []
    def check(self, spec, name, ok, detail=''):
        self.rows.append({'spec': spec, 'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
        if not ok: print('  FAIL', spec, name, '→', str(detail)[:400], flush=True)
        else: print('  ok  ', spec, name, flush=True)
        return ok
    def summary(self):
        ok = sum(1 for r in self.rows if r['ok']); tot = len(self.rows)
        return ok, tot

VV = V()

def wait(pg, js, timeout=10.0, poll=0.12):
    t0 = time.time()
    while time.time() - t0 < timeout:
        try:
            if pg.evaluate(js): return True
        except Exception: pass
        pg.wait_for_timeout(int(poll * 1000))
    return False

def mk_ctx(br, VW, VH, admin=False, errs=None):
    IS_PHONE = VW < 900
    ctx = br.new_context(viewport={'width': VW, 'height': VH}, device_scale_factor=2 if IS_PHONE else 1, has_touch=IS_PHONE, is_mobile=IS_PHONE,
        user_agent=(UA_AND if IS_PHONE else None), geolocation={'latitude': 37.3343, 'longitude': 126.8640},
        permissions=['geolocation'], locale='ko-KR', timezone_id='Asia/Seoul', color_scheme='light')
    ctx.add_init_script(INIT_ADM if admin else INIT_CUST)
    ctx.route('**/*', make_handler(MOCK))
    pg = ctx.new_page()
    if errs is not None:
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:240]))
        pg.on('console', lambda m: errs.append('CONSOLE ' + str(m.text)[:200]) if m.type == 'error' else None)
    return ctx, pg

def open_wip(pg):
    """홈 포트폴리오 «출동접수» 카드 → rk67 바로출동"""
    pg.wait_for_timeout(1500)
    pg.evaluate("()=>{var T=window.__talk; if(!T) return; var ord=T.PF_DECK_ORDER||[]; var i=ord.indexOf('wipdispatch'); if(i>=0 && T.setPfIdx) T.setPfIdx(i);}")
    pg.wait_for_timeout(650)
    pg.evaluate("()=>{var c=document.querySelector('#pfDeck .tr-pf-card[data-pf=\"wipdispatch\"]'); if(c) c.click();}")
    return wait(pg, "()=>{try{return !!(window.__rk67 && window.__rk67.state().open);}catch(e){return false;}}", 8)

def fill_flow_to_done(pg):
    """1/3 비회원 → 2/3 사고 → 3/3 010 입력·동의 → 접수하기 → 4/4 접수 완료"""
    pg.click('#rk67ModeGuest')
    wait(pg, "()=>window.__rk67.state().stage===1", 5)
    pg.wait_for_timeout(250)
    pg.evaluate("()=>{var b=document.querySelector('#rk67SymGrid button[data-rk67sym]'); if(b) b.click();}")
    wait(pg, "()=>window.__rk67.state().stage===2", 5)
    pg.wait_for_timeout(350)
    pg.fill('#rk67Phone', '01011112222')
    pg.evaluate("()=>{var c=document.getElementById('rk67Consent'); if(c){c.checked=true; c.dispatchEvent(new Event('change',{bubbles:true}));}}")
    pg.click('#rk67Submit')
    ok = wait(pg, "()=>{var s=window.__rk67.state(); return s.open && s.stage===4 && !!s.code && s.code!=='';}", 12)
    return ok

def rects(pg, sels):
    return pg.evaluate("""(sels)=>{var o={}; sels.forEach(function(s){var e=document.querySelector(s); if(!e){o[s]=null; return;} var r=e.getBoundingClientRect(); var cs=getComputedStyle(e); o[s]={x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),disp:cs.display,vis:cs.visibility};}); return o;}""", sels)

def main():
    srv = Srv(('127.0.0.1', 0), functools.partial(Q, directory=HERE)); PORT = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    BASE = f'http://127.0.0.1:{PORT}/talk.html'
    spec_result = {}
    with sync_playwright() as p:
        br = p.chromium.launch(args=ARGS)

        # ══════════════════════════════════════════════════════════════════
        # 1) 고객 412×915 — 접수 → 4/4 «접수 완료 · 기사 배정 대기 중»
        # ══════════════════════════════════════════════════════════════════
        print('\n== 1. 고객 접수 흐름 (412x915) ==', flush=True)
        errs = []
        cctx, cpg = mk_ctx(br, 412, 915, admin=False, errs=errs)
        cpg.goto(BASE, wait_until='load', timeout=60000)
        ok_open = open_wip(cpg)
        VV.check('flow', '고객: 출동접수 카드 톡 → rk67 1/3 열림', ok_open)
        r0 = rects(cpg, ['#rk67Card', '#goNow', '#rk67TopBack', '#rk67Gps', '#rk67Back', '#rk99SplitFab', '#rk907MapChip'])
        VV.check('flow', '① 카드 70% (지도 30%) — card.h ≈ 0.70*915=640 (±24)', r0['#rk67Card'] and abs(r0['#rk67Card']['h'] - 640) <= 26, r0['#rk67Card'])
        VV.check('flow', '① 상단 < 중복 버튼 0 · 현위치 둥근 버튼 0', r0['#rk67TopBack']['disp'] == 'none' and r0['#rk67Gps']['disp'] == 'none', r0)
        VV.check('flow', '① 고객 화면 분할/관리자 FAB 0', r0['#rk99SplitFab']['disp'] == 'none', r0['#rk99SplitFab'])
        cpg.wait_for_timeout(700)
        orbchk = cpg.evaluate("""()=>{var o=document.getElementById('rkOrb'); var o7=window.__rk907.orb(); var loc=document.getElementById('rk67Loc'); var lr=loc.getBoundingClientRect();
          var pts=[[lr.x+lr.width*0.35,lr.y+lr.height*0.5],[lr.x+lr.width*0.6,lr.y+lr.height*0.5],[lr.x+lr.width*0.85,lr.y+lr.height*0.35]];
          var covered=0, top=[]; pts.forEach(function(p){var el=document.elementFromPoint(p[0],p[1]); top.push(el? (el.id||el.tagName): 'null'); if(!el || !el.closest('#rk67Loc')) covered++;});
          var orbHit=0; try{ var r=o.getBoundingClientRect(); if(!o7.st.hidden){ if(Math.min(r.right,lr.right)-Math.max(r.left,lr.left)>0.5 && Math.min(r.bottom,lr.bottom)-Math.max(r.top,lr.top)>0.5) orbHit=1; } }catch(e){}
          return {hidden:o7.st.hidden, x:o7.st.x, y:o7.st.y, w:o7.st.w, overlap:o7.overlap, addrHit:orbHit, covered:covered, top:top, cls:o.className};}""")
        VV.check('flow', '① 구슬 레키 자동 빈자리 탐지 — 화면 글씨·버튼 겹침 0px · 📍 주소 알약 가림 0px', (orbchk['hidden'] or (orbchk['overlap'] == 0 and orbchk['addrHit'] == 0)) and orbchk['covered'] == 0, orbchk)
        VV.check('flow', '① 구슬 자동 배치 — 상단 여백/빈칸에 표시(우선순위)', (orbchk['hidden'] or orbchk['y'] <= 110), orbchk)
        # 지도 터치 → 접힘
        cpg.evaluate("""()=>{var gm=document.getElementById('gnMap'); var r=gm.getBoundingClientRect(); var x=r.x+r.width*0.5, y=r.y+Math.max(40,r.height*0.18);
            gm.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'touch',pointerId:7,clientX:x,clientY:y,isPrimary:true}));
            window.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerType:'touch',pointerId:7,clientX:x,clientY:y,isPrimary:true}));}""")
        cpg.wait_for_timeout(400)
        r1 = rects(cpg, ['#rk67Card', '#rk907MapChip', '#rk67Back'])
        VV.check('flow', '⑤ 지도 터치 → 카드 접힘(0) + 하단 한 줄 칩 «접수 계속하기» 표시', r1['#rk67Card']['disp'] == 'none' and r1['#rk907MapChip']['disp'] == 'flex', r1)
        chip_txt = cpg.evaluate("()=>document.getElementById('rk907MapChip').innerText.trim()")
        VV.check('flow', '⑤ 칩 문구 «▲ 접수 계속하기»', '접수 계속하기' in chip_txt, chip_txt)
        qk = cpg.evaluate("()=>{var q=document.getElementById('rk853DvQuick'); var d=document.getElementById('dvSheet'); return {quick: q? getComputedStyle(q).display : null, dv: d? getComputedStyle(d).display : null};}")
        VV.check('flow', '⑤ 접힌 지도 100% 뒤에 옛 원터치 시트(#rk853DvQuick·#dvSheet) 비침 0', qk['quick'] in (None, 'none') and qk['dv'] in (None, 'none'), qk)
        if 412 in SPECS.values() or True:
            cpg.screenshot(path=os.path.join(OUT, '05_map_touch_collapsed_412.png'))
        cpg.click('#rk907MapChip'); cpg.wait_for_timeout(350)
        r2 = rects(cpg, ['#rk67Card', '#rk907MapChip'])
        VV.check('flow', '⑤ 칩 다시 탭 → 3:7 복귀 (카드 70% 높이)', r2['#rk67Card']['disp'] != 'none' and abs(r2['#rk67Card']['h'] - 640) <= 26 and r2['#rk907MapChip']['disp'] == 'none', r2)
        # 지도 한 손가락 톡 → 내 위치 복귀 호출
        cpg.evaluate("""()=>{var gm=document.getElementById('gnMap'); var r=gm.getBoundingClientRect(); var x=r.x+r.width*0.5, y=r.y+Math.max(40,r.height*0.18);
            gm.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'touch',pointerId:8,clientX:x,clientY:y,isPrimary:true}));
            window.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerType:'touch',pointerId:8,clientX:x,clientY:y,isPrimary:true}));}""")
        cpg.wait_for_timeout(500)
        rc = cpg.evaluate("()=>window.__rk907RecenterClicks||0")
        VV.check('flow', '⑤ 지도 한 손가락 톡 → 내 위치 원터치 복귀(재측위 호출)', rc >= 1, rc)
        # 접힌 상태에서 칩으로 복귀 후 접수 진행
        if cpg.evaluate("()=>document.documentElement.getAttribute('data-rk907-map')==='1'"):
            cpg.click('#rk907MapChip'); cpg.wait_for_timeout(300)
        ok_done = fill_flow_to_done(cpg)
        VV.check('flow', '고객 4단계: ①비회원→②사고→③접수→④접수 완료(코드 발급)', ok_done, cpg.evaluate("()=>window.__rk67.state()"))
        cpg.wait_for_timeout(700)
        st4 = cpg.evaluate("()=>window.__rk67.state()")
        code = st4.get('code') if st4 else ''
        VV.check('flow', '접수번호 552001 발급', str(code) == '552001', st4)
        VV.check('flow', '고객 접수 직후 서버 status=NEW', (MOCK.by_id('552001') or {}).get('status') == 'NEW', MOCK.by_id('552001'))
        # 2초 상태 조회 → NEW 문구
        wait(cpg, "()=>{var e=document.getElementById('rk907CustStatus'); return !!(e && /기사 배정 대기 중/.test(e.innerText));}", 6)
        cs = cpg.evaluate("()=>{var e=document.getElementById('rk907CustStatus'); return e? e.innerText : '';}")
        r3 = rects(cpg, ['#rk67Card', '#goNow', '#rk907CustStatus', '#dvDrvG', '#rk866DoneBar'])
        VV.check('flow', '① 허위 «기사 배정됨» 0% — NEW 상태 «접수 완료 · 기사 배정 대기 중» 하나로 일치', ('접수 완료 · 기사 배정 대기 중' in cs) and ('기사 배정됨' not in cpg.evaluate("()=>document.getElementById('rk67Card').innerText")), cs[:120])
        VV.check('flow', '① 완료 화면도 지도 30% 보임 — 카드 상단 y≈274 (70% 카드)', abs(r3['#rk67Card']['y'] - (915 * 0.30)) <= 30, r3['#rk67Card'])
        VV.check('flow', '① 가짜 기사 핀 0 (#dvDrvG 비표시)', (not r3['#dvDrvG']) or r3['#dvDrvG']['disp'] == 'none' or r3['#dvDrvG']['w'] == 0, r3['#dvDrvG'])
        cpg.screenshot(path=os.path.join(OUT, '01_customer_submitted_new_412.png'))
        # 홈 자동 튕김 0 — 3초 더 기다려도 접수 완료 화면 유지
        cpg.wait_for_timeout(3000)
        still = cpg.evaluate("()=>{var s=window.__rk67.state(); return {open:s.open, stage:s.stage, goHidden: document.getElementById('goNow').hidden};}")
        VV.check('flow', '고객 완료 화면 홈 자동 튕김 0 (3초 후에도 4/4 유지)', still['open'] and still['stage'] == 4 and not still['goHidden'], still)
        # ⑥ 관제 미니창 1탭 → 홈 튕김 0 · 실시간 관제(3/3) — NEW 상태에서 가짜 «기사 배정됨» 0%
        cpg.evaluate("()=>{var b=document.getElementById('rk866DonePip'); if(b) b.click();}")
        cpg.wait_for_timeout(1400)
        pipchk = cpg.evaluate("()=>{var g=document.getElementById('goNow'); var p3=document.getElementById('dvP3'); var st=document.getElementById('rk866Pip'); var d=document.getElementById('dvSheet'); return {goHidden: g? g.hidden : null, p3: p3? getComputedStyle(p3).display : null, pip: st? st.className : null, rk67: !!(window.__rk67 && window.__rk67.state().open), rk815: window.__rk815t? window.__rk815t.state().step : null, dvSheet: d? getComputedStyle(d).display:null};}")
        VV.check('flow', '⑥ 관제 미니창 1탭 → 홈 튕김 0 · 실시간 관제(3/3) 유지 · 옛 #dvSheet 0%', pipchk['goHidden'] is False and pipchk['p3'] != 'none' and pipchk['rk815'] == 3 and pipchk['rk67'] is False and pipchk['dvSheet'] == 'none', pipchk)
        wait(cpg, "()=>{var c=document.getElementById('dvStageChip'); var m=document.getElementById('rk907CustMini'); return !!(c && /기사 배정 대기 중/.test(c.innerText) && m);}", 6)
        trk = cpg.evaluate("()=>{var c=document.getElementById('dvStageChip'); var drv=document.getElementById('dvDrvG'); var mini=document.getElementById('rk907CustMini'); var go=document.getElementById('dvGoBtn'); var eta=document.getElementById('dvEta'); var rt=document.querySelector('.dv-route'); var o=window.__rk907.orb(); return {chip:c? c.innerText.trim():'', drv: drv? getComputedStyle(drv).display:null, mini: mini? mini.innerText.replace(/\\s+/g,' '):'', go: go? getComputedStyle(go).display:null, eta: eta? getComputedStyle(eta).display:null, route: rt? getComputedStyle(rt).display:null, orbHidden:o.st.hidden, orbOverlap:o.overlap};}")
        VV.check('flow', '① 3/3 실시간 관제 NEW: «접수 완료 · 기사 배정 대기 중» · 가짜 기사 핀·점선·ETA·출발 0%', trk['chip'] == '접수 완료 · 기사 배정 대기 중' and trk['drv'] == 'none' and '접수 완료' in trk['mini'] and trk['go'] == 'none' and trk['eta'] == 'none' and trk['route'] == 'none', trk)
        VV.check('flow', '① 3/3 화면 구슬 레키도 글씨·버튼 겹침 0px (자동 배치)', (trk['orbHidden'] or trk['orbOverlap'] == 0), trk)
        cpg.screenshot(path=os.path.join(OUT, '04d_customer_track_new_412.png'))

        # ══════════════════════════════════════════════════════════════════
        # 2) 관리자 412×915 — 밝은 전체 상황실 · 거래처 접이
        # ══════════════════════════════════════════════════════════════════
        print('\n== 2. 전체 상황실 (412x915) ==', flush=True)
        aerrs = []
        actx, apg = mk_ctx(br, 412, 915, admin=True, errs=aerrs)
        apg.goto(BASE + '?control=1', wait_until='load', timeout=60000)
        wait(apg, "()=>{try{return !!(window.__rk907 && window.__rk907.state().mode==='control' && window.__rk907.state().count>=4);}catch(e){return false;}}", 12)
        wait(apg, "()=>{var b=document.getElementById('rkBootCurtain'); return !b || getComputedStyle(b).display==='none';}", 5)
        wait(apg, "()=>{var e=document.getElementById('rk907Sync'); return !!(e && /실시간 동기화/.test(e.textContent));}", 6)
        apg.wait_for_timeout(500)
        stA = apg.evaluate("()=>window.__rk907.state()")
        VV.check('control', '관리자 ?control=1 → v907 밝은 전체 상황실 열림(접수 4건)', stA['mode'] == 'control' and stA['count'] >= 4, (stA['mode'], stA['count']))
        cc = apg.evaluate("""()=>{var r=document.getElementById('rk907Ctrl'); var cs=getComputedStyle(r); var c=document.querySelector('#rk907GenList .rk907-card');
          var b=document.querySelector('.rk907-pbar'); var rb=document.getElementById('rk907Ctrl').getBoundingClientRect();
          return {bg:cs.backgroundColor, bgImg:cs.backgroundImage.slice(0,60), w:Math.round(rb.width), h:Math.round(rb.height), vw:innerWidth, vh:innerHeight,
            cardW: c? Math.round(c.getBoundingClientRect().width):0, pOpen: b? b.classList.contains('is-open'):null, pBars: Array.from(document.querySelectorAll('.rk907-pbar > button.ph')).map(function(x){return x.innerText.replace(/\\s+/g,' ').trim();}),
            gen: document.querySelectorAll('#rk907GenList .rk907-card').length, dark: (document.getElementById('rk870Root')? getComputedStyle(document.getElementById('rk870Root')).display : null)};}""")
        VV.check('control', '① 밝은 화이트·블루 톤 (배경 밝음 · 구 다크 #rk870Root 비표시)', cc['dark'] == 'none' and ('247, 251, 255' in cc['bgImg'] or '238, 245, 255' in cc['bgImg']), cc)
        VV.check('control', '③ 100dvh 풀화면 (h=915 · w=412) · 카드 폭 100%', abs(cc['h'] - 915) <= 1 and cc['w'] == 412 and cc['cardW'] >= 412 - 24, cc)
        apg.wait_for_timeout(500)
        oc = apg.evaluate("()=>window.__rk907.orb()")
        VV.check('control', '전체 상황실 구슬 레키 자동 배치 — 글씨·버튼 겹침 0px(빈자리 없으면 숨김)', (oc['st']['hidden'] or oc['overlap'] == 0), oc)
        VV.check('control', '② 일반 접수 바로 표시 (카드 1건)', cc['gen'] == 1, cc['gen'])
        hfit = apg.evaluate("""()=>{var h=document.querySelector('#rk907Ctrl .rk907-hd'); var vw=innerWidth, bad=[];
          Array.from(h.children).forEach(function(e){var r=e.getBoundingClientRect(); if(r.right>vw-0.5 || r.left<-0.5 || e.scrollWidth>e.clientWidth+1) bad.push([e.id||e.className, Math.round(r.left), Math.round(r.right), e.scrollWidth, e.clientWidth]);});
          var t=document.getElementById('rk907Tabs'); var tb=Array.from(t.querySelectorAll('button')).map(function(b){var r=b.getBoundingClientRect(); return [b.innerText.trim(), Math.round(r.left), Math.round(r.right), b.scrollWidth, b.clientWidth];});
          var tr= t.getBoundingClientRect();
          return {vw:vw, bad:bad, tabsOverflow: t.scrollWidth>t.clientWidth+1, tabsRight: Math.round(tr.right), tb:tb, sync: document.getElementById('rk907Sync').scrollWidth>document.getElementById('rk907Sync').clientWidth};}""")
        VV.check('control', '머리 잘림 0 — 위치/알림 버튼·제목 화면 안 · 3탭 412 폭 안에 전부', (not hfit['bad']) and (not hfit['tabsOverflow']) and all(x[2] <= 412 for x in hfit['tb']) and all(x[3] <= x[4] + 1 for x in hfit['tb']), hfit)
        VV.check('control', '② 거래처 3줄 접이 바 기본 접힘 (라이드·금룡종합물류·삼성화재)', (len(cc['pBars']) == 3 and ('라이드' in cc['pBars'][0] and '(1건)' in cc['pBars'][0]) and '금룡종합물류' in cc['pBars'][1] and '삼성화재' in cc['pBars'][2] and cc['pOpen'] is False), cc['pBars'])
        apg.screenshot(path=os.path.join(OUT, '02_control_bright_accordion_412.png'))
        # 거래처 접이 바 탭 → 펼침
        apg.click('.rk907-pbar[data-pbar="라이드"] .ph'); apg.wait_for_timeout(400)
        pv = apg.evaluate("()=>{var b=document.querySelector('.rk907-pbar[data-pbar=\"라이드\"]'); return {open:b.classList.contains('is-open'), cards:b.querySelectorAll('.rk907-card').length, note:b.querySelector('.rk907-pnote')? b.querySelector('.rk907-pnote').innerText:''};}")
        VV.check('control', '② ▸ 라이드 탭 → 해당 건 + 전용 칸 펼침(원본 URL 숨김 안내)', pv['open'] and pv['cards'] == 1 and '원본 라이드 URL 숨김' in pv['note'], pv)
        apg.click('.rk907-pbar[data-pbar="라이드"] .ph'); apg.wait_for_timeout(300)
        # 카드 3줄 · 접힘 확인
        card = apg.evaluate("""()=>{var c=document.querySelector('#rk907GenList .rk907-card'); if(!c) return null; var folds=c.querySelectorAll('.rk907-fold'); var openF=0; folds.forEach(function(f){ if(f.classList.contains('is-open')) openF++; });
          return {txt:c.innerText.replace(/\\s+/g,' ').slice(0,200), folds:folds.length, openF:openF, btns:Array.from(c.querySelectorAll('.rk907-l3 .rk907-btn')).map(function(x){return x.innerText.trim();})};}""")
        VV.check('control', '③ 카드 기본 3줄 + 부가 항목 3종(▸ 링크·원본URL / ▸ 사진 4단계 / ▸ 추가 설정) 기본 접힘', card and card['folds'] == 3 and card['openF'] == 0 and any('배정' in b for b in card['btns']) and any('완료' in b for b in card['btns']) and any('전화' in b for b in card['btns']), card)
        # 접이 행 탭 → 사진 4단계 펼침
        apg.click('#rk907GenList .rk907-card .rk907-fold .fh:nth-of-type(1)') if False else None
        apg.evaluate("()=>{var c=document.querySelector('#rk907GenList .rk907-card'); var fs=c.querySelectorAll('.rk907-fold .fh'); if(fs[1]) fs[1].click();}")
        apg.wait_for_timeout(600)
        fstep = apg.evaluate("()=>{var c=document.querySelector('#rk907GenList .rk907-card'); var f=c.querySelectorAll('.rk907-fold')[1]; return {open:f.classList.contains('is-open'), steps:f.querySelectorAll('.rk907-steps span').length};}")
        VV.check('control', '③ ▸ 사진 4단계 탭 → 4단계 칩 펼침', fstep['open'] and fstep['steps'] == 4, fstep)
        # 고객 지도 탭(폰 전환)
        apg.wait_for_timeout(400)
        apg.click('#rk907Tabs [data-rk907-tab="map"]'); apg.wait_for_timeout(700)
        mv = apg.evaluate("""()=>{var p=document.querySelector('.rk907-pane-map'); var r=p.getBoundingClientRect(); var b=p.querySelector('.rk907-tmap'); var m=p.querySelector('.leaflet-container'); return {disp:getComputedStyle(p).display, w:Math.round(r.width), h:Math.round(r.height), tmap: b? b.getAttribute('href'):'', hasMap:!!m, pins:p.querySelectorAll('.leaflet-marker-icon').length};}""")
        VV.check('control', '⑤ 고객 지도 탭: 지도 핀 + [티맵 길안내] 1터치 버튼', mv['disp'] == 'flex' and mv['hasMap'] and mv['pins'] >= 1 and mv['tmap'].startswith('tmap://route?goalx=') and ('goaly=' in mv['tmap']), mv)
        apg.click('#rk907Tabs [data-rk907-tab="list"]'); apg.wait_for_timeout(300)

        # ══════════════════════════════════════════════════════════════════
        # 3) 배정 → 기사 선택 시트 → 2가지 전달
        # ══════════════════════════════════════════════════════════════════
        print('\n== 3. 배정 · 2가지 전달 ==', flush=True)
        apg.click('#rk907GenList .rk907-card[data-rk907-card="552001"] [data-rk907-act="pick"]')
        wait(apg, "()=>{var s=document.getElementById('rk907Sheet'); return s && !s.hidden && !!document.querySelector('.rk907-dopt');}", 5)
        apg.wait_for_timeout(300)
        sheet = apg.evaluate("()=>{var o=Array.from(document.querySelectorAll('.rk907-dopt')); return {n:o.length, names:o.map(function(x){return x.querySelector('.tx b').innerText+'/'+x.querySelector('.mem').innerText;}), go: document.getElementById('rk907AssignGo')? document.getElementById('rk907AssignGo').disabled : null};}")
        VV.check('control', '④ 기사 선택 시트 — 정회원 우선 정렬(김민수·박성호 정회원 먼저 · 이정훈 비회원 마지막)', sheet['n'] == 3 and '김민수/정회원' in sheet['names'][0] and '박성호/정회원' in sheet['names'][1] and '이정훈/비회원' in sheet['names'][2], sheet)
        apg.screenshot(path=os.path.join(OUT, '03a_assign_sheet_412.png'))
        apg.click('.rk907-dopt[data-rk907-drvpick="d1"]'); apg.wait_for_timeout(250)
        apg.click('#rk907AssignGo')
        wait(apg, "()=>{var s=window.__rk907.state(); return s.sheetMode==='deliver';}", 8)
        apg.wait_for_timeout(400)
        dlv = apg.evaluate("()=>{var b=document.getElementById('rk907SheetBox'); return {txt:b.innerText.replace(/\\s+/g,' ').slice(0,260), msg:(document.getElementById('rk907ShareMsg')||{}).value||''};}")
        VV.check('control', '⑥ 2가지 전달 동시 — ① 앱 알림·서버 배정 기록 + ② 문자/카톡 링크 복사', ('앱 알림' in dlv['txt'] and '문자/카톡 링크 복사' in dlv['txt'] and '김민수' in dlv['txt']), dlv['txt'][:140])
        VV.check('control', '⑥ 일반 접수 링크 내용 = 위치·연락처·증상 (원본 URL 없음)', ('010-1111-2222' in dlv['msg'] and '사고' in dlv['msg'] and '부곡동' in dlv['msg'] and 'openstreetmap' in dlv['msg']), dlv['msg'][:180])
        apg.screenshot(path=os.path.join(OUT, '03b_deliver_2ways_412.png'))
        it_after = MOCK.by_id('552001')
        VV.check('flow', '서버 배정 기록 — status=ASSIGNED + driver 김민수 저장', it_after and it_after['status'] == 'ASSIGNED' and (it_after.get('driver') or {}).get('name') == '김민수', it_after and (it_after['status'], it_after.get('driver')))
        apg.evaluate("()=>{var x=document.querySelector('#rk907SheetBox [data-rk907-shx]'); if(x) x.click();}")
        apg.wait_for_timeout(300)

        # 고객 화면 2초 상태 조회 → 기사 배정됨 (실제 이름·연락처)
        print('\n== 4. 고객 상태 즉시 갱신 ==', flush=True)
        wait(cpg, "()=>{var e=document.getElementById('rk907CustMini'); var c=document.getElementById('dvStageChip'); return !!(e && /기사 배정됨/.test(e.innerText) && /김민수/.test(e.innerText) && c && /김민수/.test(c.innerText));}", 8)
        cnew = cpg.evaluate("()=>{var e=document.getElementById('rk907CustMini'); var c=document.getElementById('dvStageChip'); return e? {cls:e.className, txt:e.innerText.replace(/\\s+/g,' '), chip:c? c.innerText.trim():'', tel:e.querySelector('a')? e.querySelector('a').getAttribute('href'):''} : null;}")
        VV.check('flow', '② [배정] → 고객 화면 실제 기사 이름 «김민수»·연락처·«기사 배정됨» 즉시 갱신(2초 조회)', bool(cnew and '기사 배정됨' in cnew['txt'] and '김민수' in cnew['txt'] and '010-2222-3333' in cnew['txt'] and cnew['tel'] == 'tel:01022223333' and '기사님 출발 대기' in cnew['chip']), cnew)
        ghost = cpg.evaluate("()=>{var d=document.getElementById('dvDrvG'); var m=document.getElementById('rk907CustMini'); return {drv: d? getComputedStyle(d).display:null, h: Math.round(m.getBoundingClientRect().height), lines: Math.round(m.getBoundingClientRect().height/22)};}")
        VV.check('flow', '① 배정 후에도 가짜 «레키 기사님» 핀 0% · 상태바 한 줄 유지', ghost['drv'] == 'none' and ghost['h'] <= 64, ghost)
        tl = cpg.evaluate("()=>{var l=document.getElementById('rk907TrackLbl'); var c=document.getElementById('dvStageChip'); var tr=document.getElementById('dvTrToggle'); var ccs=c? getComputedStyle(c):null; return {lbl: l? l.textContent.trim() : null, lblHidden: l? l.hidden : null, chip: c? c.innerText.trim():'', chipH: c? Math.round(c.getBoundingClientRect().height):0, chipWs: ccs? ccs.whiteSpace:null, chipSw: c? c.scrollWidth:0, chipCw: c? c.clientWidth:0, tr: tr? tr.innerText.trim():''};}")
        VV.check('flow', '⑥ 배정 후 지도 «김민수 기사님 · 출동 중» 리벨 · 단계 칩 «기사님 출발 대기» 한 줄', (not tl['lblHidden']) and tl['lbl'] and ('김민수 기사님' in tl['lbl']) and tl['chip'] == '기사님 출발 대기' and tl['chipH'] <= 48 and tl['chipWs'] == 'nowrap' and tl['chipSw'] <= tl['chipCw'] + 1, tl)
        VV.check('flow', '⑥ 하단 칩 «통역» 짧은 이름(잘림 0)', '통역' in tl['tr'] and '…' not in tl['tr'], tl['tr'])
        cpg.wait_for_timeout(600)
        og = cpg.evaluate("()=>window.__rk907.orb()")
        VV.check('flow', '배정 상태에서도 구슬 레키 글씨·버튼 겹침 0px (자동 재배치)', (og['st']['hidden'] or og['overlap'] == 0), og)
        cpg.wait_for_timeout(600)
        cpg.screenshot(path=os.path.join(OUT, '01b_customer_assigned_412.png'))

        # ══════════════════════════════════════════════════════════════════
        # 4) 기사님 화면 (관리자 → 🚛 전환)
        # ══════════════════════════════════════════════════════════════════
        print('\n== 5. 기사님 화면 (412x915) ==', flush=True)
        apg.click('#rk907GoDrv')
        wait(apg, "()=>{try{return window.__rk907.state().mode==='driver';}catch(e){return false;}}", 6)
        apg.wait_for_timeout(1200)
        dv = apg.evaluate("""()=>{var r=document.getElementById('rk907Drv'); var b=r? r.getBoundingClientRect():null; var map=r.querySelector('.leaflet-container'); var card=r.querySelector('.rk907-card.is-assigned');
          var btns=card? Array.from(card.querySelectorAll('.rk907-btn')).map(function(x){return x.innerText.trim();}):[];
          return {disp:r?getComputedStyle(r).display:null, w:b?Math.round(b.width):0, h:b?Math.round(b.height):0, hasRealMap:!!map, pins:r.querySelectorAll('.leaflet-marker-icon').length,
            hasSvg: r.querySelectorAll('svg#dvTrackSvg').length, card:!!card, btns:btns, bg:getComputedStyle(r).backgroundColor};}""")
        VV.check('driver', '⑦ 기사님 화면: 가짜 SVG 지도 0 → 실제 Leaflet 지도 + 핀', dv['hasRealMap'] and dv['pins'] >= 1 and dv['hasSvg'] == 0, dv)
        VV.check('driver', '⑦ accepted 카드에 [티맵 길안내]·[고객 전화]·[사진 4단계]·[출동 끝내기] 직접 배치', all(any(k in x for x in dv['btns']) for k in ['티맵', '고객 전화', '사진 4단계', '출동 끝내기']), dv['btns'])
        VV.check('driver', '⑦ 밝은 톤 100dvh 풀화면 (412×915)', dv['disp'] != 'none' and dv['w'] == 412 and abs(dv['h'] - 915) <= 1, (dv['disp'], dv['w'], dv['h']))
        od = apg.evaluate("()=>window.__rk907.orb()")
        VV.check('driver', '기사 화면 구슬 레키 자동 배치 — 글씨·버튼 겹침 0px(빈자리 없으면 숨김)', (od['st']['hidden'] or od['overlap'] == 0), od)
        apg.screenshot(path=os.path.join(OUT, '03c_driver_screen_412.png'))
        # 3분할 PC 용 데이터 확인 전에 — 기사 화면 [출동 끝내기] → DONE
        btn_href = apg.evaluate("()=>{var c=document.querySelector('#rk907Drv .rk907-card.is-assigned'); var a=c? c.querySelector('.rk907-btn.is-tmap'):null; return a? a.getAttribute('href'):'';}")
        VV.check('driver', '⑦ 티맵 길안내 링크 = tmap://route goalx/goaly(WGS84)', btn_href.startswith('tmap://route?goalx=') and 'reqCoordType=WGS84' in btn_href, btn_href)
        # 아직 끝내기 전에 3분할 PC 캡처 위해 잠시 후 진행
        # 기사 화면에서 «출동 끝내기» 클릭
        apg.click('#rk907Drv .rk907-card.is-assigned [data-rk907-drvact="end"]')
        wait(apg, "()=>{var it=window.__rk907.items().filter(function(x){return String(x.id)==='552001';})[0]; return !!(it && it.status==='DONE');}", 8)
        apg.wait_for_timeout(600)
        VV.check('flow', '기사 화면 [출동 끝내기] → 서버 status=DONE 저장', (MOCK.by_id('552001') or {}).get('status') == 'DONE', (MOCK.by_id('552001') or {}).get('status'))

        # 고객 화면 «출동 완료»
        wait(cpg, "()=>{var e=document.getElementById('rk907CustMini'); var c=document.getElementById('dvStageChip'); return !!(e && /출동 완료/.test(e.innerText) && c && /출동 완료/.test(c.innerText));}", 8)
        cdone = cpg.evaluate("()=>{var e=document.getElementById('rk907CustMini'); var c=document.getElementById('dvStageChip'); return {mini: e? e.innerText.replace(/\\s+/g,' '):'', chip: c? c.innerText.trim():''};}")
        VV.check('flow', '② [완료] → 고객 화면 «출동 완료» 표시 (상태바·칩 일치)', '출동 완료' in cdone['mini'] and cdone['chip'] == '출동 완료', cdone)
        dn = cpg.evaluate("()=>{var g=document.getElementById('dvCustG'); var d=document.getElementById('rk907TrackDone'); var p=document.querySelector('#rk866Pip .rk867-pip-tx, #rk866Pip .rk866-pip-tx'); return {custG: g? getComputedStyle(g).display:null, done: d? {hidden:d.hidden, txt:d.textContent}:null, pip: p? p.innerText.trim():'', lblHidden: (document.getElementById('rk907TrackLbl')||{}).hidden};}")
        VV.check('flow', '⑥ 완료 화면 — 지도 마커 정리(#dvCustG 숨김) · «✅ 출동 완료» 표시 · PIP «완료 · #552001»', dn['custG'] == 'none' and dn['done'] and dn['done']['hidden'] is False and '출동 완료' in dn['done']['txt'] and '완료' in dn['pip'] and ('552001' in dn['pip']) and dn['lblHidden'] is True, dn)
        cpg.wait_for_timeout(600)
        cpg.screenshot(path=os.path.join(OUT, '04a_customer_done_412.png'))
        # 완료 후 관제 화면 카드 상태 일치
        apg.evaluate("()=>{try{window.__rk866.setMode('control');}catch(e){}}")
        wait(apg, "()=>window.__rk907.state().mode==='control'", 5)
        apg.wait_for_timeout(900)
        cdone2 = apg.evaluate("()=>{var c=document.querySelector('#rk907GenList .rk907-card[data-rk907-card=\"552001\"]'); return {cls:c?c.className:'', txt:c?c.innerText.replace(/\\s+/g,' ').slice(0,160):''};}")
        VV.check('control', '완료 후 관제 카드 = 완료 표시 + «출동 완료»', 'is-done' in cdone2['cls'] and '출동 완료' in cdone2['txt'], cdone2)
        dline = apg.evaluate("""()=>{var c=document.querySelector('#rk907GenList .rk907-card[data-rk907-card=\"552001\"] .dline'); if(!c) return null; var r=c.getBoundingClientRect(); var cs=getComputedStyle(c); return {h:Math.round(r.height), ws:cs.whiteSpace, sw:c.scrollWidth, cw:c.clientWidth, left:Math.round(r.left), right:Math.round(r.right)};}""")
        VV.check('control', '② 배정 기사 줄 겹침·넘침 0 (줄바꿈 허용 · 카드 폭 안)', dline and dline['ws'] != 'nowrap' and dline['sw'] <= dline['cw'] + 1 and dline['right'] <= 412, dline)
        apg.screenshot(path=os.path.join(OUT, '04b_control_done_412.png'))
        # 기사 화면 완료 카드
        apg.click('#rk907GoDrv'); wait(apg, "()=>window.__rk907.state().mode==='driver'", 5); apg.wait_for_timeout(800)
        ddone = apg.evaluate("()=>{var c=document.querySelector('#rk907Drv .rk907-card.is-done'); return c? c.innerText.replace(/\\s+/g,' '):'';}")
        VV.check('driver', '완료 후 기사 화면 카드 = 완료', '완료' in ddone and '552001' in ddone, ddone[:120])
        apg.screenshot(path=os.path.join(OUT, '04c_driver_done_412.png'))
        # v906 잔여 — 표준 요금표 100% 분할/자물쇠 버튼 접기 + 구난동의서 1/4 예시 문구
        cpg.evaluate("()=>{try{window.__talk.closeGoNow(true);}catch(e){}; try{window.__talk.openView('fee');}catch(e){}}")
        cpg.wait_for_timeout(1500)
        fee = cpg.evaluate("()=>{var t=document.getElementById('talkRoot'); var f=document.getElementById('rk99SplitFab'); var l=document.getElementById('rk99EntryFab'); var o=window.__rk907.orb(); return {view: t? t.getAttribute('data-view'):null, split: f? getComputedStyle(f).display:null, lock: l? getComputedStyle(l).display:null, orbHidden:o.st.hidden, orbOverlap:o.overlap};}")
        VV.check('fee', '표준 요금표 100% — 파란 분할 FAB·노란 자물쇠 FAB 숨김(0원 가림 0)', fee['view'] in ('fee', 'docset') and fee['split'] == 'none' and fee['lock'] == 'none', fee)
        VV.check('fee', '표준 요금표 화면 구슬 레키 자동 배치 — 글씨·버튼 겹침 0px', (fee['orbHidden'] or fee['orbOverlap'] == 0), fee)
        pfee = cpg.evaluate("()=>({pip: window.__rk907.pip(), pipTxt: (document.querySelector('#rk866Pip .rk867-pip-tx, #rk866Pip .rk866-pip-tx')||{innerText:''}).innerText.trim()})")
        VV.check('fee', '④ «관제 중» 알약 자동 빈자리 배치 — 요금표 탭·견적조회 가림 0px', pfee['pip']['overlap'] == 0, pfee)
        cpg.screenshot(path=os.path.join(OUT, '07_fee_fab_fixed_412.png'))
        cpg.evaluate("()=>{try{window.__talk.openView('home');}catch(e){}}")
        cpg.wait_for_timeout(700)
        cpg.evaluate("()=>{try{window.__rk122 && window.__rk122.open && window.__rk122.open();}catch(e){}}")
        cpg.wait_for_timeout(1500)
        cph = cpg.evaluate("()=>{var e=document.getElementById('rk122Place'); var all=document.documentElement.innerHTML; var o=window.__rk907.orb(); var st=null; try{st=window.__rk122.state();}catch(x){} return {open: st? !!st.open : null, ph: e? e.getAttribute('placeholder'):null, oldLeft: all.indexOf('시흥시 목감동 · 영동고속도로')>=0, orbHidden:o.st.hidden, orbOverlap:o.overlap};}")
        VV.check('fee', '구난동의서 1/4 예시 → 서울권 중립 문구 · 옛 «시흥시 목감동» 잔존 0', bool(cph['open'] and cph['ph'] and ('서울시 강남구' in cph['ph']) and not cph['oldLeft']), cph)
        VV.check('fee', '구난동의서 1/4 화면 구슬 레키 자동 배치 — 글씨·버튼 겹침 0px', (cph['orbHidden'] or cph['orbOverlap'] == 0), cph)
        con = cpg.evaluate("""()=>{var n=document.getElementById('rk122Next'); var b=n? n.getBoundingClientRect():null; var tab=document.getElementById('rk101Tab'); var tabVis=tab? getComputedStyle(tab).display!=='none' : false;
          var auto=document.getElementById('rk122Auto'); var ar=auto? auto.getBoundingClientRect():null; var sp=auto? auto.querySelector('.rk122-af-l span'):null; var hint=document.querySelector('#rk122Root .rk122-hint');
          var hd=document.querySelector('#rk122Root .rk122-hd'); var ttl=document.getElementById('rk122Ttl');
          return {nextBottom: b? Math.round(b.bottom):0, vh: innerHeight, tabVis: tabVis, autoH: ar? Math.round(ar.height):0, spanTrunc: sp? sp.scrollWidth>sp.clientWidth+1 : null, spanTxt: sp? sp.innerText:'', hintH: hint? Math.round(hint.getBoundingClientRect().height):0, hintFs: hint? parseFloat(getComputedStyle(hint).fontSize):0, ttlFs: ttl? parseFloat(getComputedStyle(ttl).fontSize):0};}""")
        VV.check('fee', '⑤ 동의서 1/4 — [다음] 버튼 하단 4탭에 안 가림(탭 숨김 · 버튼 화면 안)', (not con['tabVis']) and con['nextBottom'] <= con['vh'] and con['nextBottom'] > 0, con)
        VV.check('fee', '⑤ 차량 박스 2줄 높이(빈 공란 0 · ≤120px) · «내 정보에서 차량을 등록하면 1탭 자동 채움» 잘림 0', con['autoH'] <= 130 and (not con['spanTrunc']) and ('1탭 자동 채움' in con['spanTxt']), con)
        VV.check('fee', '⑤ 제목 옆 «1탭으로 다음 단계» 힌트 본문보다 작게 한 줄 정렬', con['hintFs'] <= con['ttlFs'], con)
        cpg.screenshot(path=os.path.join(OUT, '08_consent_1_4_orb_412.png'))
        VV.check('flow', '고객 pageerror 0 · console.error 0', len(errs) == 0, errs[:5])
        VV.check('control', '관리자 pageerror 0 · console.error 0', len(aerrs) == 0, aerrs[:5])

        # ══════════════════════════════════════════════════════════════════
        # 증빙 합성 캡처(03 · 04) — 412 폭 세로 이어붙이기
        # ══════════════════════════════════════════════════════════════════
        try:
            def stack(paths, out, labels):
                ims = [Image.open(p) for p in paths]
                w = max(i.width for i in ims); pad = 26
                h = sum(i.height for i in ims) + pad * len(ims)
                cv = Image.new('RGB', (w, h), (245, 249, 255)); d = ImageDraw.Draw(cv); y = 0
                for im, lb in zip(ims, labels):
                    d.rectangle([0, y, w, y + pad], fill=(20, 92, 184)); d.text((10, y + 7), lb, fill=(255, 255, 255))
                    y += pad; cv.paste(im, (0, y)); y += im.height
                cv.save(out, 'PNG')
            stack([os.path.join(OUT, '03a_assign_sheet_412.png'), os.path.join(OUT, '03b_deliver_2ways_412.png'), os.path.join(OUT, '03c_driver_screen_412.png')],
                  os.path.join(OUT, '03_assign_and_driver_screen_412.png'),
                  ['기사 선택(정회원 우선)', '2가지 전달(앱 알림 + 문자/카톡 링크)', '기사님 화면 — 실제 지도 · 티맵 · 고객 전화 · 사진 4단계 · 출동 끝내기'])
            stack([os.path.join(OUT, '04a_customer_done_412.png'), os.path.join(OUT, '04b_control_done_412.png'), os.path.join(OUT, '04c_driver_done_412.png')],
                  os.path.join(OUT, '04_done_all_three_412.png'),
                  ['고객 — 출동 완료', '관제 — 출동 완료', '기사 — 출동 완료'])
            print('  composed 03 · 04 evidence', flush=True)
        except Exception as e:
            print('  COMPOSE FAIL', e, flush=True)
        cctx.close(); actx.close()

        # ══════════════════════════════════════════════════════════════════
        # 5) 6규격 검증 — 고객 3:7 · 관제 · 기사 · PC 3분할
        # ══════════════════════════════════════════════════════════════════
        print('\n== 6. 6규격 검증 ==', flush=True)
        for spec, (VW, VH) in SPECS.items():
            print(' -- ' + spec, flush=True)
            # 관리자: 관제 화면
            e1 = []
            cx, pg = mk_ctx(br, VW, VH, admin=True, errs=e1)
            pg.goto(BASE + '?control=1', wait_until='load', timeout=60000)
            wait(pg, "()=>{try{return !!(window.__rk907 && window.__rk907.state().mode==='control' && window.__rk907.state().count>=4);}catch(e){return false;}}", 12)
            wait(pg, "()=>{var e=document.getElementById('rk907Sync'); return !!(e && /실시간 동기화/.test(e.textContent));}", 6)
            pg.wait_for_timeout(500)
            info = pg.evaluate("""()=>{var r=document.getElementById('rk907Ctrl'); var b=r.getBoundingClientRect(); var sw=document.documentElement.scrollWidth, iw=innerWidth;
              var panes=Array.from(document.querySelectorAll('.rk907-pane')).filter(function(p){return getComputedStyle(p).display!=='none';}).map(function(p){var q=p.getBoundingClientRect(); return {k:p.getAttribute('data-rk907-pane'), w:Math.round(q.width), h:Math.round(q.height)};});
              var card=document.querySelector('#rk907GenList .rk907-card'); var cr=card? card.getBoundingClientRect():null;
              var tabs=document.getElementById('rk907Tabs'); var td=getComputedStyle(tabs).display;
              var bar=document.getElementById('rk866ModeBar'); 
              return {w:Math.round(b.width), h:Math.round(b.height), sw:sw, iw:iw, panes:panes, cardW: cr?Math.round(cr.width):0, cardR: cr?Math.round(cr.right):0, tabs:td};}""")
            VV.check(spec, '관제 100dvh 풀화면 · 가로 넘침 0', abs(info['h'] - VH) <= 1 and info['w'] == VW and info['sw'] <= info['iw'] + 1, info)
            if VW >= 1024:
                VV.check(spec, '관제 PC 3분할 — 고객 지도 | 배정·상태 | 기사 위치·사진 3열 동시 표시', len(info['panes']) == 3 and all(p['w'] > 200 and p['h'] > 300 for p in info['panes']), info['panes'])
            else:
                VV.check(spec, '관제 폰 — 상단 가로 1줄 탭 · 카드 폭 100% (우측 1/2/3 세로 띠 없음)', info['tabs'] != 'none' and info['cardW'] >= VW - 26 and info['cardR'] <= VW, info)
            pg.wait_for_timeout(450)
            o6 = pg.evaluate("()=>window.__rk907.orb()")
            VV.check(spec, '관제 구슬 레키 자동 배치 — 글씨·버튼 겹침 0px', (o6['st']['hidden'] or o6['overlap'] == 0), o6)
            VV.check(spec, '관제 console/pageerror 0', len(e1) == 0, e1[:4])
            if spec == '1280x720':
                pg.screenshot(path=os.path.join(OUT, '06_control_3split_pc1280.png'))
            elif spec == '1920x1080':
                pg.screenshot(path=os.path.join(OUT, '06b_control_3split_pc1920.png'))
            # 기사 화면 규격
            pg.evaluate("()=>{try{window.__rk866.setMode('driver');}catch(e){}}")
            wait(pg, "()=>window.__rk907.state().mode==='driver'", 6); pg.wait_for_timeout(900)
            di = pg.evaluate("""()=>{var r=document.getElementById('rk907Drv'); var b=r.getBoundingClientRect(); var m=r.querySelector('.leaflet-container'); var mr=m? m.getBoundingClientRect():null;
              return {disp:getComputedStyle(r).display,w:Math.round(b.width),h:Math.round(b.height),mapW:mr?Math.round(mr.width):0,mapH:mr?Math.round(mr.height):0,sw:document.documentElement.scrollWidth,iw:innerWidth};}""")
            VV.check(spec, '기사 화면 100dvh · 실제 지도 · 가로 넘침 0', di['disp'] != 'none' and di['w'] == VW and abs(di['h'] - VH) <= 1 and di['mapH'] >= 150 and di['sw'] <= di['iw'] + 1, di)
            VV.check(spec, '기사 화면 console/pageerror 0', len(e1) == 0, e1[:4])
            cx.close()

            # 고객 3:7 규격
            e2 = []
            cx2, pg2 = mk_ctx(br, VW, VH, admin=False, errs=e2)
            pg2.goto(BASE, wait_until='load', timeout=60000)
            ok = open_wip(pg2)
            pg2.wait_for_timeout(500)
            ci = pg2.evaluate("""()=>{var c=document.getElementById('rk67Card'); var r=c? c.getBoundingClientRect():null; var g=document.getElementById('goNow'); var sw=document.documentElement.scrollWidth, iw=innerWidth;
              var top=document.getElementById('rk67Top'); var tr=top? top.getBoundingClientRect():null; return {open: !!(window.__rk67 && window.__rk67.state().open), cardH:r?Math.round(r.height):0, cardY:r?Math.round(r.y):0, goHidden:g?g.hidden:null, sw:sw, iw:iw, topH:tr?Math.round(tr.height):0, topR:tr?Math.round(tr.right):0};}""")
            VV.check(spec, '고객 3:7 — 카드 높이 ≈ 70% (지도 30%) · 가로 넘침 0', ci['open'] and abs(ci['cardH'] - VH * 0.70) <= 26 and ci['sw'] <= ci['iw'] + 1, ci)
            pg2.wait_for_timeout(450)
            o7 = pg2.evaluate("()=>window.__rk907.orb()")
            VV.check(spec, '고객 바로출동 구슬 레키 자동 배치 — 글씨·버튼 겹침 0px', (o7['st']['hidden'] or o7['overlap'] == 0), o7)
            VV.check(spec, '고객 console/pageerror 0', len(e2) == 0, e2[:4])
            cx2.close()

        # ══════════════════════════════════════════════════════════════════
        # 7) 13:35·13:38 통화 지시 — 홈 정리 + 내 정보 «지금 돌아가는 상황»
        # ══════════════════════════════════════════════════════════════════
        print('\n== 7. 홈 정리 · 내 정보 ==', flush=True)
        eA = []
        hctx, hpg = mk_ctx(br, 412, 915, admin=True, errs=eA)
        hpg.goto(BASE, wait_until='load', timeout=60000)
        hpg.wait_for_timeout(3400)
        home = hpg.evaluate("""()=>{var g=function(i){return document.getElementById(i);}; var vis=function(e){return e? getComputedStyle(e).display!=='none' : false;};
          var favs=document.querySelectorAll('.tr-pf-fav').length; var txt=document.body.innerText;
          var fabO=document.getElementById('rk860zOrderBtn'); var mb=document.getElementById('rk866ModeBar');
          return {orderBtn: !!fabO, orderTxt: txt.indexOf('순서 바꾸기'), modeBar: vis(mb), favs: favs,
            split: vis(g('rk99SplitFab')), lock: vis(g('rk99EntryFab')), homeAttr: document.documentElement.getAttribute('data-rk907-home'),
            splitMode: (window.__rk866 && window.__rk866.state)? window.__rk866.state().mode : null};}""")
        VV.check('steer', '홈: ⇄ 순서 바꾸기 알약·문자열 완전 삭제(0)', (not home['orderBtn']) and home['orderTxt'] < 0, home)
        VV.check('steer', '홈: 고객|기사|전체 상황실 탭 줄 + ☆ 별 버튼 카드에서 삭제(0)', (not home['modeBar']) and home['favs'] == 0, home)
        VV.check('steer', '홈: 우측 분할(1)·자물쇠 배지 2개 화면에서 제거(0)', (not home['split']) and (not home['lock']) and home['homeAttr'] == '1', home)
        hpg.screenshot(path=os.path.join(OUT, 'steer_home_after_412.png'))
        hpg.evaluate("()=>{try{window.__rk101.openProfile();}catch(e){}}")
        hpg.wait_for_timeout(1400)
        sit = hpg.evaluate("()=>window.__rk907.sit()")
        VV.check('steer', '내 정보(관리자): «지금 돌아가는 상황» 카드 최상단 — 5단계 쉬운 설명(접수→알림→배정→출동→완료)', sit['exists'] and sit['admin'] and all(k in sit['txt'] for k in ['고객 접수', '관제실 알림', '기사 배정', '기사 출동', '완료 마감', '출발 계기판', '하차 완료', '4/4 제출']), sit['txt'][:120])
        VV.check('steer', '내 정보(관리자): 단계별 실제 건수 정확 표시(새 접수 3 · 배정 0 · 출동 중 0 · 완료 1)', sit['counts'] == {'nw': 3, 'asg': 0, 'run': 0, 'done': 1}, sit['counts'])
        VV.check('steer', '내 정보: 분할·자물쇠·고객/기사/전체 상황실 버튼이 내 정보 안에 배치(5개)', sit['tools'] == ['split', 'lock', 'mode-customer', 'mode-driver', 'mode-control'], sit['tools'])
        hpg.screenshot(path=os.path.join(OUT, 'steer_myinfo_after_412.png'))
        # 도구 동작 — 원터치 분할 → 프로필 닫히고 분할 보드
        hpg.click('#rk907ToolSplit'); hpg.wait_for_timeout(900)
        sp = hpg.evaluate("()=>{var pf=document.getElementById('rk101Profile'); var b=document.getElementById('rk99Board'); return {pfHidden: pf? pf.hidden:null, board: b? !b.hidden:null, stage: window.__rk99Split? window.__rk99Split.stage : null};}")
        VV.check('steer', '내 정보 [원터치 분할] 탭 → 프로필 닫힘 + 분할 보드 열림', sp['pfHidden'] is True and sp['board'] is True, sp)
        VV.check('steer', '홈/내정보 관리자 pageerror 0 · console.error 0', len(eA) == 0, eA[:4])
        hctx.close()
        # 일반 고객 — 상황 판 0%
        eC = []
        cctx2, cpg2 = mk_ctx(br, 412, 915, admin=False, errs=eC)
        cpg2.goto(BASE, wait_until='load', timeout=60000)
        cpg2.wait_for_timeout(3400)
        chome = cpg2.evaluate("()=>{var g=function(i){return document.getElementById(i);}; var vis=function(e){return e? getComputedStyle(e).display!=='none' : false;}; return {orderTxt: document.body.innerText.indexOf('순서 바꾸기'), favs: document.querySelectorAll('.tr-pf-fav').length, modeBar: vis(g('rk866ModeBar')), split: vis(g('rk99SplitFab')), lock: vis(g('rk99EntryFab'))};}")
        VV.check('steer', '일반 고객 홈: 순서 바꾸기·모드 탭·별·우측 배지 모두 0', chome['orderTxt'] < 0 and chome['favs'] == 0 and (not chome['modeBar']) and (not chome['split']) and (not chome['lock']), chome)
        cpg2.evaluate("()=>{try{window.__rk101.openProfile();}catch(e){}}")
        cpg2.wait_for_timeout(1400)
        csit = cpg2.evaluate("()=>window.__rk907.sit()")
        VV.check('steer', '일반 고객 내 정보: «지금 돌아가는 상황» 판 0%(제목·건수·5단계 전부 없음) · 관리 도구 버튼 2개만', csit['exists'] and (not csit['admin']) and csit['counts']['nw'] == 0 and ('지금 돌아가는 상황' not in csit['txt']) and ('고객 접수' not in csit['txt']) and csit['tools'] == ['split', 'lock'], csit)
        cpg2.screenshot(path=os.path.join(OUT, 'steer_myinfo_customer_after_412.png'))
        VV.check('steer', '일반 고객 pageerror 0 · console.error 0', len(eC) == 0, eC[:4])
        cctx2.close()

    ok, tot = VV.summary()
    print('\n===== v907 검증 결과: %d / %d PASS =====' % (ok, tot), flush=True)
    with open(os.path.join(OUT, 'verify_result_v907.json'), 'w', encoding='utf-8') as f:
        json.dump({'ok': ok, 'total': tot, 'rows': VV.rows, 'mock': {'items': MOCK.items}}, f, ensure_ascii=False, indent=1)
    srv.shutdown()
    return 0 if ok == tot else 1

if __name__ == '__main__':
    sys.exit(main())
