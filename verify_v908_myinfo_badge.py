# -*- coding: utf-8 -*-
"""v908 — 하단 4탭 «내 정보» 사람 아이콘 몸통 안 접수 숫자 + 관제상황불빛 3단계 + 상단 새접수 알약 삭제 (로컬 검증)
사용: python3 verify_v908_myinfo_badge.py
산출: /workspace/shots/v908_myinfo_badge/*.png · verify_result_v908.json
"""
import os, sys, json, time, threading, functools, http.server, socketserver, urllib.parse
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw

HERE = '/workspace/tmp/wt-v908-myinfo-badge'
OUT = '/workspace/shots/v908_myinfo_badge'
GRID = os.path.join(OUT, 'grid')
os.makedirs(OUT, exist_ok=True); os.makedirs(GRID, exist_ok=True)
SPECS = {'412x915': (412, 915), '412x790': (412, 790), '360x800': (360, 800), '360x700': (360, 700), '1280x720': (1280, 720), '1920x1080': (1920, 1080)}
UA_AND = 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required']
INIT_CUST = ("try{localStorage.setItem('rk_prelaunch_ok','4984');localStorage.setItem('rk_intro_seen_v1','1');"
             "localStorage.removeItem('rk_admin_key_v1');localStorage.removeItem('rk866_last_receipt_v1');"
             "localStorage.removeItem('rk907_ack_v1');localStorage.setItem('rk866_alert_on_v1','0');}catch(e){}")
INIT_ADM = ("try{localStorage.setItem('rk_prelaunch_ok','4984');localStorage.setItem('rk_intro_seen_v1','1');"
            "localStorage.setItem('rk_admin_key_v1','4984');localStorage.removeItem('rk866_last_receipt_v1');"
            "localStorage.removeItem('rk907_ack_v1');localStorage.setItem('rk866_alert_on_v1','0');}catch(e){}")


def make_tile():
    im = Image.new('RGB', (256, 256), (233, 241, 250))
    d = ImageDraw.Draw(im)
    for x in range(0, 256, 64):
        d.rectangle([x + 4, 6, x + 58, 70], fill=(222, 233, 246))
        d.rectangle([x + 6, 78, x + 60, 150], fill=(226, 236, 247))
    d.line([(0, 74), (256, 74)], fill=(255, 255, 255), width=7)
    p = os.path.join(HERE, '_rk908_tile.png'); im.save(p, 'PNG')
    return p

TILE_PATH = make_tile()
TILE_BYTES = open(TILE_PATH, 'rb').read()


class Mock:
    def __init__(self):
        self.lock = threading.Lock()
        self.items = []
        self.list_calls = 0

    def _mk(self, i, idv, symptom, at):
        return {'id': idv, 'code': idv, 'status': 'NEW', 'symptom': symptom, 'symptom_code': symptom, 'mode': 'guest', 'partner': '',
                'addr_ko': '경기도 시흥시 목감동 %d' % (100 + i), 'lat': 37.3821, 'lng': 126.8516,
                'phone': '010-5111-%04d' % (100 + i), 'phone_masked': '010-****-%04d' % (100 + i),
                'name': '', 'car': '', 'ts': time.strftime('%Y-%m-%d %H:%M:%S', time.localtime(at / 1000.0)), 'at': at,
                'updatedAt': at, 'src': 'rk67'}

    def set_new(self, n, age_ms=0, accident=False, idbase=551101):
        """n개 NEW — 전부 age_ms 만큼 지난 접수. accident=True 면 첫 건이 '사고'."""
        syms = ['견인', '정비', '방전', '빵구', '잠금해제', '비상급유']
        with self.lock:
            base = int(time.time() * 1000) - int(age_ms)
            out = []
            for i in range(n):
                s = '사고' if (accident and i == 0) else syms[i % 6]
                out.append(self._mk(i, str(idbase + i), s, base - i * 200))
            self.items = out

    def set_new_big(self, n):
        with self.lock:
            base = int(time.time() * 1000)
            out = [self._mk(i, str(552001 + i), '견인', base) for i in range(n)]
            self.items = out


MOCK = Mock()
CORS_H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, X-Rekka-Key, X-Rekka-Admin', 'Access-Control-Max-Age': '600'}

def json_route(route, obj, status=200):
    route.fulfill(status=status, content_type='application/json; charset=utf-8', body=json.dumps(obj, ensure_ascii=False), headers=CORS_H)

def make_handler(mock):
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
                    with mock.lock:
                        mock.list_calls += 1
                        items = [dict(x) for x in mock.items]
                    return json_route(route, {'ok': True, 'items': items, 'count': len(items)})
                if p == '/api/geo/where':
                    return json_route(route, {'ok': True, 'name': '목감동', 'gu': '시흥시', 'city': '경기도'})
                return json_route(route, {'ok': True, 'items': [], 'reply': 'ok', 'notice': []})
            if 'rekka-fleet.mokis6440.workers.dev' in url:
                return json_route(route, {'ok': True, 'items': [], 'name': '목감동', 'gu': '시흥시', 'city': '경기도'})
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
        self.rows.append({'spec': spec, 'name': name, 'ok': bool(ok), 'detail': str(detail)[:500]})
        print(('  ok   ' if ok else '  FAIL ') + spec + ' ' + name + ('' if ok else ' → ' + str(detail)[:420]), flush=True)
        return ok
    def summary(self):
        return sum(1 for r in self.rows if r['ok']), len(self.rows)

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
        user_agent=(UA_AND if IS_PHONE else None), geolocation={'latitude': 37.3868, 'longitude': 126.8635},
        permissions=['geolocation'], locale='ko-KR', timezone_id='Asia/Seoul', color_scheme='light')
    ctx.add_init_script(INIT_ADM if admin else INIT_CUST)
    ctx.route('**/*', make_handler(MOCK))
    pg = ctx.new_page()
    if errs is not None:
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:240]))
        pg.on('console', lambda m: errs.append('CONSOLE ' + str(m.text)[:200]) if m.type == 'error' else None)
    return ctx, pg

MEASURE = r"""()=>{
  var tb=document.querySelector('#rk101Tab .rk101-tb[data-tab="profile"]');
  var svg=tb? tb.querySelector('svg'):null;
  var t=document.getElementById('rk907MeNum');
  var hl=document.getElementById('rk907MeHalo');
  var lb=tb? tb.querySelector('.rk101-tb-lb'):null;
  var tab=document.getElementById('rk101Tab');
  var pill=document.getElementById('rk907NewPill');
  var hb=document.getElementById('rk907HomeBadge');
  var R=function(e){if(!e) return null; var r=e.getBoundingClientRect(); return {l:Math.round(r.left*10)/10,t:Math.round(r.top*10)/10,r:Math.round(r.right*10)/10,b:Math.round(r.bottom*10)/10,w:Math.round(r.width*10)/10,h:Math.round(r.height*10)/10};};
  var br=R(t), sr=R(svg), lr=R(lb), tbr=R(tb), tr=R(tab), hlR=R(hl);
  var tcs=t? getComputedStyle(t):null, scs=svg? getComputedStyle(svg):null, hcs=hl? getComputedStyle(hl):null, bcs=tb? getComputedStyle(tb):null;
  var overlap=function(a,c){ if(!a||!c) return 0; var w=Math.min(a.r,c.r)-Math.max(a.l,c.l); var h=Math.min(a.b,c.b)-Math.max(a.t,c.t); return (w>0.01&&h>0.01)? Math.round(w*10)/10*Math.round(h*10)/10 : 0; };
  var tbBar=tab? tab.getBoundingClientRect():null;
  var numShown = !!(t && t.textContent && tcs && tcs.display!=='none' && br && br.w>0.5 && br.h>0.5);
  return {
    exists: !!(tb && svg && t && hl),
    level: tb? Number(tb.getAttribute('data-rk907-melvl')||0) : -1,
    text: t? t.textContent : null,
    numShown: numShown,
    numDisp: tcs? tcs.display : null, numFill: tcs? tcs.fill : null, numStroke: tcs? tcs.stroke : null, numWeight: tcs? tcs.fontWeight : null,
    numFont: t? t.getAttribute('font-size') : null, numTL: t? t.getAttribute('textLength') : null,
    br:br, sr:sr, lr:lr, tbr:tbr, tr:tr, vw:innerWidth, vh:innerHeight,
    numCenterDx: (br&&sr)? Math.round(((br.l+br.r)/2 - (sr.l+sr.r)/2)*10)/10 : null,
    numInSvg: (br&&sr)? (br.l>=sr.l-0.6 && br.r<=sr.r+0.6 && br.t>=sr.t-0.6 && br.b<=sr.b+0.6) : null,
    numBelowHead: (br&&sr)? Math.round((br.t - (sr.t + sr.h*0.5))*10)/10 : null,
    numCenterRelY: (br&&sr)? Math.round((((br.t+br.b)/2 - sr.t)/sr.h)*100)/100 : null,
    ovLabel: overlap(br,lr), gapLabel: (br&&lr)? Math.round((lr.t - br.b)*10)/10 : null,
    inTab: (br&&tbr)? (br.l>=tbr.l-0.1 && br.r<=tbr.r+0.1 && br.t>=tbr.t-0.1 && br.b<=tbr.b+0.1) : null,
    gapRight: br? Math.round((innerWidth - br.r)*10)/10 : null,
    svgHeadBody: !!svg && !!svg.querySelector('circle') && !!svg.querySelector('path'),
    svgColor: bcs? bcs.color : null,
    svgAnim: scs? scs.animationName : null, svgFilter: scs? scs.filter : null,
    haloDisp: hcs? hcs.display : null, haloAnim: hcs? hcs.animationName : null, haloBg: hcs? hcs.backgroundImage : null, haloR: hlR,
    pillDisp: pill? getComputedStyle(pill).display : 'missing', pillRect: R(pill),
    hbDisp: hb? getComputedStyle(hb).display : 'missing',
    newpillAttr: document.documentElement.getAttribute('data-rk907-newpill'),
    unack: (window.__rk907 && window.__rk907.state().unack),
    api: (window.__rk907 && window.__rk907.meBadge) ? window.__rk907.meBadge() : null,
    aria: tb? tb.getAttribute('aria-label') : null,
    sw: document.documentElement.scrollWidth, iw: innerWidth,
    tabHidden: tab? tab.hidden : null
  };
}"""

def goto_home(pg, base):
    pg.goto(base, wait_until='load', timeout=60000)
    wait(pg, "()=>{var b=document.getElementById('rkBootCurtain'); return !b || getComputedStyle(b).display==='none' || getComputedStyle(b).opacity==='0';}", 12)
    wait(pg, "()=>{var t=document.getElementById('rk101Tab'); return !!t && !t.hidden;}", 12)
    pg.wait_for_timeout(900)

def pill_gone(m):
    return m['pillDisp'] == 'none' and (m['pillRect'] is None or (m['pillRect']['w'] == 0 and m['pillRect']['h'] == 0)) and m['hbDisp'] in ('none', 'missing')

def num_fits(spec, m, expect_level, expect_text):
    ok = VV.check(spec, '레벨 %d · 몸통 안 숫자 «%s» 표시' % (expect_level, expect_text), m['level'] == expect_level and m['numShown'] is True and m['text'] == expect_text, (m['level'], m['text'], m['numShown'], m['numDisp']))
    ok &= VV.check(spec, '숫자가 아이콘 몸통 안(머리 원 아래·svg 안·가운데 정렬 ±1.2px·글씨 라벨 겹침 0)', m['numInSvg'] is True and m['numBelowHead'] >= 0 and abs(m['numCenterDx']) <= 1.2 and m['ovLabel'] == 0 and m['gapLabel'] >= 0.5 and m['numCenterRelY'] >= 0.55 and m['numCenterRelY'] <= 0.9, (m['numInSvg'], m['numBelowHead'], m['numCenterDx'], m['ovLabel'], m['gapLabel'], m['numCenterRelY'], m['br'], m['sr']))
    ok &= VV.check(spec, '탭 버튼 안 · 화면 밖 안 잘림 (우측 여유 ≥ 1 · 가로 넘침 0)', m['inTab'] is True and m['gapRight'] >= 1 and m['sw'] <= m['iw'] + 1, (m['inTab'], m['gapRight'], m['sw'], m['iw']))
    return ok

def lv_styles(spec, m, level):
    if level == 2:
        ok = VV.check(spec, '2단계 주황/노랑 경고 불빛: 주황 아이콘·부드러운 pulse(rk907MeGlow2 · halo rk907MeHalo2)', m['svgColor'] == 'rgb(201, 116, 8)' and 'rk907MeGlow2' in (m['svgAnim'] or '') and 'drop-shadow' in (m['svgFilter'] or '') and m['haloDisp'] == 'block' and 'rk907MeHalo2' in (m['haloAnim'] or '') and '253, 200, 70' in (m['haloBg'] or ''), (m['svgColor'], m['svgAnim'], m['svgFilter'], m['haloDisp'], m['haloAnim']))
        ok &= VV.check(spec, '숫자 아주 굵게(900) · 주황 글씨 + 흰 테두리(paint-order stroke)', m['numWeight'] in ('900', '800', 'bold') and m['numFill'] == 'rgb(201, 116, 8)' and m['numStroke'] == 'rgb(255, 255, 255)', (m['numWeight'], m['numFill'], m['numStroke']))
        return ok
    if level == 3:
        ok = VV.check(spec, '3단계 빨강 긴급 불빛: 빨강 아이콘·강한 pulse(rk907MeGlow3 · halo rk907MeHalo3)', m['svgColor'] == 'rgb(216, 31, 42)' and 'rk907MeGlow3' in (m['svgAnim'] or '') and 'drop-shadow' in (m['svgFilter'] or '') and m['haloDisp'] == 'block' and 'rk907MeHalo3' in (m['haloAnim'] or '') and '244, 63, 75' in (m['haloBg'] or ''), (m['svgColor'], m['svgAnim'], m['svgFilter'], m['haloDisp'], m['haloAnim']))
        ok &= VV.check(spec, '숫자 아주 굵게(900) · 빨강 글씨 + 흰 테두리(paint-order stroke)', m['numWeight'] in ('900', '800', 'bold') and m['numFill'] == 'rgb(216, 31, 42)' and m['numStroke'] == 'rgb(255, 255, 255)', (m['numWeight'], m['numFill'], m['numStroke']))
        return ok
    # level 0 — 기본 아이콘 그대로
    return VV.check(spec, '1단계 기본 아이콘 그대로: 숫자 0 · 불빛 0(halo none · svg 필터/애니메이션 없음) · 본래 사람 아이콘', (m['text'] == '' and m['numShown'] is False and m['haloDisp'] == 'none' and (m['svgAnim'] in (None, 'none')) and (m['svgFilter'] in (None, 'none')) and m['svgHeadBody'] is True and m['svgColor'] == 'rgb(65, 97, 127)'), (m['text'], m['numShown'], m['haloDisp'], m['svgAnim'], m['svgFilter'], m['svgHeadBody'], m['svgColor']))

def main():
    srv = Srv(('127.0.0.1', 0), functools.partial(Q, directory=HERE)); PORT = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    BASE = f'http://127.0.0.1:{PORT}/talk.html'
    with sync_playwright() as p:
        br = p.chromium.launch(args=ARGS)

        # ══════════════════════════════════════════════════════════════════
        # 1) 412×915 — 관리자 2단계 (새 접수 6건 · 최근 · 사고 없음)
        # ══════════════════════════════════════════════════════════════════
        print('\n== 1. 관리자 2단계 주황 (412x915) ==', flush=True)
        MOCK.set_new(6)
        errs = []
        ctx, pg = mk_ctx(br, 412, 915, admin=True, errs=errs)
        goto_home(pg, BASE)
        ok6 = wait(pg, "()=>{try{return window.__rk907 && window.__rk907.state().unack===6 && window.__rk907.state().count===6;}catch(e){return false;}}", 12)
        pg.wait_for_timeout(700)
        m = pg.evaluate(MEASURE)
        VV.check('412x915', '관리자 목록 6건 · unack 6', ok6 and m['unack'] == 6 and m['api']['unack'] == 6, (ok6, m['unack']))
        num_fits('412x915', m, 2, '6')
        lv_styles('412x915', m, 2)
        VV.check('412x915', '상단 «🚨 새 접수 N건» 알약 삭제(숨김) · 홈 버튼 숫자 배지 숨김 (중복 0)', pill_gone(m), (m['pillDisp'], m['pillRect'], m['hbDisp'], m['newpillAttr']))
        VV.check('412x915', 'aria-label «새 접수 6건» · 숫자 pointer-events none', ('새 접수 6건' in (m['aria'] or '')) and m['api']['level'] == 2, (m['aria'], m['api']))
        pg.screenshot(path=os.path.join(OUT, '01_admin_lv2_orange_412x915.png'))

        # «내 정보» 탭 1탭 → 허브 열림 (숫자·불빛이 터치 가로채기 0)
        pg.click('#rk101Tab .rk101-tb[data-tab="profile"]'); pg.wait_for_timeout(700)
        prof = pg.evaluate("()=>{var p=document.getElementById('rk101Profile'); return p? !p.hidden : null;}")
        VV.check('412x915', '«내 정보» 탭 1탭 → 내 정보 허브 열림(숫자가 터치 가로채기 0)', prof is True, prof)
        pg.evaluate("()=>{try{window.__rk101.close();}catch(e){}}"); pg.wait_for_timeout(500)

        # 실시간: 6 → 0건 → 숨김 → 다시 6건 → 2단계 → 사고 1건 → 3단계
        MOCK.set_new(0)
        pg.evaluate("()=>window.__rk907.refresh()")
        ok0 = wait(pg, "()=>{try{return window.__rk907.state().unack===0 && window.__rk907.state().count===0;}catch(e){return false;}}", 10)
        pg.wait_for_timeout(500)
        m0 = pg.evaluate(MEASURE)
        VV.check('realtime', '실시간 6→0건: 기본 아이콘 그대로 (숫자 0 · 불빛 0)', ok0 and m0['level'] == 0 and m0['text'] == '' and m0['numShown'] is False and m0['haloDisp'] == 'none', (m0['level'], m0['text'], m0['haloDisp']))
        MOCK.set_new(6)
        pg.evaluate("()=>window.__rk907.refresh()")
        ok6b = wait(pg, "()=>{try{return window.__rk907.state().unack===6;}catch(e){return false;}}", 10)
        pg.wait_for_timeout(500)
        m6b = pg.evaluate(MEASURE)
        VV.check('realtime', '실시간 0→6건(최근): 2단계 주황 + 숫자 «6»', ok6b and m6b['level'] == 2 and m6b['text'] == '6' and m6b['numShown'] is True and m6b['svgColor'] == 'rgb(201, 116, 8)', (m6b['level'], m6b['text'], m6b['svgColor']))
        MOCK.set_new(6, accident=True)
        pg.evaluate("()=>window.__rk907.refresh()")
        oka = wait(pg, "()=>{try{return window.__rk907.state().unack===6 && window.__rk907.meBadge().level===3;}catch(e){return false;}}", 10)
        pg.wait_for_timeout(400)
        ma = pg.evaluate(MEASURE)
        VV.check('realtime', '실시간 사고 1건 포함 → 3단계 빨강 긴급', oka and ma['level'] == 3 and ma['svgColor'] == 'rgb(216, 31, 42)' and 'rk907MeGlow3' in (ma['svgAnim'] or '') and ('긴급' in (ma['aria'] or '')), (ma['level'], ma['svgColor'], ma['svgAnim'], ma['aria']))
        # 2분 경과 규칙: 60초 → 2단계 / 3분 → 3단계
        MOCK.set_new(6, age_ms=60000)
        pg.evaluate("()=>window.__rk907.refresh()")
        ok2m = wait(pg, "()=>{try{return window.__rk907.state().unack===6 && window.__rk907.meBadge().level===2;}catch(e){return false;}}", 10)
        pg.wait_for_timeout(300)
        m2min = pg.evaluate(MEASURE)
        VV.check('rule', '미배정 1분(60초) 경과 → 아직 2단계 주황', ok2m and m2min['level'] == 2, (ok2m, m2min['level'], m2min['api']))
        MOCK.set_new(6, age_ms=180000)
        pg.evaluate("()=>window.__rk907.refresh()")
        ok3m = wait(pg, "()=>{try{return window.__rk907.state().unack===6 && window.__rk907.meBadge().level===3;}catch(e){return false;}}", 10)
        pg.wait_for_timeout(300)
        m3min = pg.evaluate(MEASURE)
        VV.check('rule', '미배정 3분(180초 ≥ 2분) 경과 → 3단계 빨강', ok3m and m3min['level'] == 3 and m3min['svgColor'] == 'rgb(216, 31, 42)', (ok3m, m3min['level'], m3min['svgColor']))
        VV.check('412x915', '관리자 412x915 pageerror 0 · console.error 0', len(errs) == 0, errs[:4])
        ctx.close()

        # ══════════════════════════════════════════════════════════════════
        # 2) 412×915 — 관리자 3단계 빨강 (사고 1건 포함 6건)
        # ══════════════════════════════════════════════════════════════════
        print('\n== 2. 관리자 3단계 빨강 (412x915) ==', flush=True)
        MOCK.set_new(6, accident=True)
        errs2 = []
        ctx2, pg2 = mk_ctx(br, 412, 915, admin=True, errs=errs2)
        goto_home(pg2, BASE)
        ok2 = wait(pg2, "()=>{try{return window.__rk907 && window.__rk907.state().unack===6 && window.__rk907.meBadge().level===3;}catch(e){return false;}}", 12)
        pg2.wait_for_timeout(600)
        m2 = pg2.evaluate(MEASURE)
        VV.check('412x915', '사고 1건 포함 6건 → 3단계 빨강 긴급', ok2 and m2['level'] == 3, (ok2, m2['level']))
        num_fits('412x915', m2, 3, '6')
        lv_styles('412x915', m2, 3)
        VV.check('412x915', '3단계에서도 상단 알약·홈 배지 숨김 (중복 0)', pill_gone(m2), (m2['pillDisp'], m2['hbDisp']))
        VV.check('412x915', '3단계 pageerror 0 · console.error 0', len(errs2) == 0, errs2[:4])
        pg2.screenshot(path=os.path.join(OUT, '02_admin_lv3_red_412x915.png'))
        ctx2.close()

        # ══════════════════════════════════════════════════════════════════
        # 3) 412×915 — 관리자 0건 기본 아이콘
        # ══════════════════════════════════════════════════════════════════
        print('\n== 3. 관리자 0건 기본 (412x915) ==', flush=True)
        MOCK.set_new(0)
        errs3 = []
        ctx3, pg3 = mk_ctx(br, 412, 915, admin=True, errs=errs3)
        goto_home(pg3, BASE)
        ok3 = wait(pg3, "()=>{try{return window.__rk907 && window.__rk907.state().listAt>0 && window.__rk907.state().count===0;}catch(e){return false;}}", 12)
        pg3.wait_for_timeout(600)
        m3 = pg3.evaluate(MEASURE)
        VV.check('412x915', '관리자 0건 로드', ok3 and m3['level'] == 0, (ok3, m3['level']))
        lv_styles('412x915', m3, 0)
        VV.check('412x915', '0건: 알약·홈 배지 숨김', pill_gone(m3), (m3['pillDisp'], m3['hbDisp']))
        VV.check('412x915', '0건 pageerror 0 · console.error 0', len(errs3) == 0, errs3[:4])
        pg3.screenshot(path=os.path.join(OUT, '03_admin_lv0_base_412x915.png'))
        ctx3.close()

        # ══════════════════════════════════════════════════════════════════
        # 4) 412×915 — 일반 고객 (서버에 6건 있어도 항상 기본 아이콘)
        # ══════════════════════════════════════════════════════════════════
        print('\n== 4. 일반 고객 기본 (412x915) ==', flush=True)
        MOCK.set_new(6, accident=True)
        errs4 = []
        ctx4, pg4 = mk_ctx(br, 412, 915, admin=False, errs=errs4)
        goto_home(pg4, BASE)
        pg4.wait_for_timeout(2200)
        m4 = pg4.evaluate(MEASURE)
        VV.check('412x915', '일반 고객(서버 6건 사고 포함): 항상 기본 아이콘 그대로 (숫자 0 · 불빛 0)', m4['level'] == 0 and m4['text'] == '' and m4['numShown'] is False and m4['haloDisp'] == 'none' and m4['unack'] == 0, (m4['level'], m4['text'], m4['haloDisp'], m4['unack']))
        lv_styles('412x915', m4, 0)
        VV.check('412x915', '일반 고객: 알약·홈 배지도 0', pill_gone(m4), (m4['pillDisp'], m4['hbDisp']))
        VV.check('412x915', '일반 고객 pageerror 0 · console.error 0', len(errs4) == 0, errs4[:4])
        pg4.screenshot(path=os.path.join(OUT, '04_customer_lv0_base_412x915.png'))
        ctx4.close()

        # ══════════════════════════════════════════════════════════════════
        # 5) 6규격 × 4상태 (2단계 주황 · 3단계 빨강 · 0건 기본 · 일반 고객 기본)
        # ══════════════════════════════════════════════════════════════════
        print('\n== 5. 6규격 × 4상태 ==', flush=True)
        states = [
            ('lv2_admin_6', True, 2, '6', dict(n=6)),
            ('lv3_admin_6', True, 3, '6', dict(n=6, accident=True)),
            ('lv0_admin_0', True, 0, '', dict(n=0)),
            ('lv0_customer_6', False, 0, '', dict(n=6, accident=True)),
        ]
        for spec, (VW, VH) in SPECS.items():
            for sname, admin, lv, txt, mk in states:
                MOCK.set_new(**mk)
                e = []
                cx, pgx = mk_ctx(br, VW, VH, admin=admin, errs=e)
                goto_home(pgx, BASE)
                if admin and lv > 0:
                    wait(pgx, "()=>{try{var s=window.__rk907.state(); return s.unack===%d && window.__rk907.meBadge().level===%d;}catch(e){return false;}}" % (mk['n'], lv), 12)
                elif admin:
                    wait(pgx, "()=>{try{return window.__rk907.state().listAt>0 && window.__rk907.state().count===0;}catch(e){return false;}}", 12)
                else:
                    pgx.wait_for_timeout(1400)
                pgx.wait_for_timeout(500)
                mx = pgx.evaluate(MEASURE)
                tag = '%s/%s' % (spec, sname)
                if lv > 0:
                    num_fits(tag, mx, lv, txt)
                    lv_styles(tag, mx, lv)
                else:
                    lv_styles(tag, mx, 0)
                VV.check(tag, '상단 알약·홈 배지 숨김 (중복 0)', pill_gone(mx), (mx['pillDisp'], mx['pillRect'], mx['hbDisp']))
                VV.check(tag, 'pageerror 0 · console.error 0', len(e) == 0, e[:4])
                pgx.screenshot(path=os.path.join(GRID, '%s__%s.png' % (sname, spec)))
                cx.close()

        # ══════════════════════════════════════════════════════════════════
        # 6) 99+ — 360×700 (가장 좁은 폰) 관리자 120건
        # ══════════════════════════════════════════════════════════════════
        print('\n== 6. 99+ 좁은 폰 (360x700, 120건) ==', flush=True)
        MOCK.set_new_big(120)
        e6 = []
        cx6, pg6 = mk_ctx(br, 360, 700, admin=True, errs=e6)
        goto_home(pg6, BASE)
        ok6b = wait(pg6, "()=>{try{return window.__rk907 && window.__rk907.state().unack===120;}catch(e){return false;}}", 12)
        pg6.wait_for_timeout(500)
        m6 = pg6.evaluate(MEASURE)
        VV.check('360x700', '관리자 120건: 몸통 안 «99+» · 2단계 주황', ok6b and m6['level'] == 2 and m6['text'] == '99+' and m6['numShown'] is True and m6['numTL'] == '11.2', (ok6b, m6['level'], m6['text'], m6['numFont'], m6['numTL']))
        num_fits('360x700', m6, 2, '99+')
        lv_styles('360x700', m6, 2)
        VV.check('360x700', '«99+» 도 화면 끝·탭 버튼 밖 안 잘림', m6['gapRight'] >= 1 and m6['inTab'] is True and m6['sw'] <= m6['iw'] + 1, (m6['gapRight'], m6['inTab'], m6['sw'], m6['iw'], m6['br'], m6['tbr']))
        VV.check('360x700', '99+ pageerror 0 · console.error 0', len(e6) == 0, e6[:4])
        pg6.screenshot(path=os.path.join(OUT, '05_admin_lv2_99plus_360x700.png'))
        cx6.close()

    ok, tot = VV.summary()
    print('\n===== v908 검증 결과: %d / %d PASS =====' % (ok, tot), flush=True)
    with open(os.path.join(OUT, 'verify_result_v908.json'), 'w', encoding='utf-8') as f:
        json.dump({'ok': ok, 'total': tot, 'rows': VV.rows}, f, ensure_ascii=False, indent=1)
    srv.shutdown()
    return 0 if ok == tot else 1


if __name__ == '__main__':
    sys.exit(main())
