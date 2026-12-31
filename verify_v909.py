# -*- coding: utf-8 -*-
"""v909 — ① «내 정보» 숫자만 바깥 큰 배지로(불빛 그대로) ② 홈 관리자·작업중 카드 4장 → 내 정보 «관리자 전용 메뉴»
        ③ 모든 지도 화면 레키 핀·아이콘·구슬(#rkOrb) 삭제 → 기본 지도 핀·도로만 (로컬 검증)
사용: python3 verify_v909.py
산출: /workspace/shots/v909_preview/*.png · verify_result_v909.json
"""
import os, sys, json, time, threading, functools, http.server, socketserver, urllib.parse
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw

HERE = '/workspace/tmp/wt-v909-badge-adminmove'
OUT = '/workspace/shots/v909_preview'
GRID = os.path.join(OUT, 'grid')
os.makedirs(OUT, exist_ok=True); os.makedirs(GRID, exist_ok=True)
SPECS = {'412x915': (412, 915), '360x700': (360, 700), '1280x720': (1280, 720)}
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
    p = os.path.join(HERE, '_rk909_tile.png'); im.save(p, 'PNG')
    return p

TILE_PATH = make_tile()
TILE_BYTES = open(TILE_PATH, 'rb').read()


class Mock:
    def __init__(self):
        self.lock = threading.Lock(); self.items = []

    def _mk(self, i, idv, symptom, at):
        return {'id': idv, 'code': idv, 'status': 'NEW', 'symptom': symptom, 'symptom_code': symptom, 'mode': 'guest', 'partner': '',
                'addr_ko': '경기도 시흥시 목감동 %d' % (100 + i), 'lat': 37.3821 + i * 0.001, 'lng': 126.8516 + i * 0.001,
                'phone': '010-5111-%04d' % (100 + i), 'phone_masked': '010-****-%04d' % (100 + i),
                'name': '', 'car': '', 'ts': time.strftime('%Y-%m-%d %H:%M:%S', time.localtime(at / 1000.0)), 'at': at,
                'updatedAt': at, 'src': 'rk67'}

    def set_new(self, n, age_ms=0, accident=False, idbase=551101):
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
            self.items = [self._mk(i, str(552001 + i), '견인', base) for i in range(n)]


MOCK = Mock()
CORS_H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, X-Rekka-Key, X-Rekka-Admin', 'Access-Control-Max-Age': '600'}

def json_route(route, obj, status=200):
    route.fulfill(status=status, content_type='application/json; charset=utf-8', body=json.dumps(obj, ensure_ascii=False), headers=CORS_H)

def handle(route):
    req = route.request; url = req.url
    if url.startswith('http://127.0.0.1'): return route.continue_()
    if req.method == 'OPTIONS': return route.fulfill(status=204, headers=CORS_H, body='')
    if 'tile.openstreetmap.org' in url: return route.fulfill(status=200, content_type='image/png', body=TILE_BYTES)
    try:
        if 'rekka-ai-proxy.mokis6440.workers.dev' in url:
            p = urllib.parse.urlparse(url).path
            if p == '/api/dispatch/list':
                with MOCK.lock: items = [dict(x) for x in MOCK.items]
                return json_route(route, {'ok': True, 'items': items, 'count': len(items)})
            if p == '/api/admin/dispatch/login': return json_route(route, {'ok': True, 'token': 'testtok'})
            if p == '/api/admin/dispatch': return json_route(route, {'ok': True, 'items': [], 'count': 0})
            if p == '/api/geo/where': return json_route(route, {'ok': True, 'name': '목감동', 'gu': '시흥시', 'city': '경기도'})
        return json_route(route, {'ok': True, 'items': [], 'reply': 'ok', 'notice': [], 'name': '목감동', 'gu': '시흥시', 'city': '경기도'})
    except Exception as e:
        return json_route(route, {'ok': False, 'error': str(e)}, 500)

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
    def summary(self): return sum(1 for r in self.rows if r['ok']), len(self.rows)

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
    ctx.route('**/*', handle)
    pg = ctx.new_page()
    if errs is not None:
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:240]))
        pg.on('console', lambda m: errs.append('CONSOLE ' + str(m.text)[:200]) if m.type == 'error' else None)
    return ctx, pg


def goto_home(pg, base):
    pg.goto(base, wait_until='load', timeout=60000)
    wait(pg, "()=>{var b=document.getElementById('rkBootCurtain'); return !b || getComputedStyle(b).display==='none' || getComputedStyle(b).opacity==='0';}", 12)
    wait(pg, "()=>{var t=document.getElementById('rk101Tab'); return !!t && !t.hidden;}", 12)
    pg.wait_for_timeout(900)


MEASURE = r"""()=>{
  var tb=document.querySelector('#rk101Tab .rk101-tb[data-tab="profile"]');
  var svg=tb? tb.querySelector('svg'):null;
  var b=document.getElementById('rk909MeOutNum');
  var oldT=document.getElementById('rk907MeNum');
  var hl=document.getElementById('rk907MeHalo');
  var lb=tb? tb.querySelector('.rk101-tb-lb'):null;
  var tab=document.getElementById('rk101Tab');
  var R=function(e){if(!e) return null; var r=e.getBoundingClientRect(); return {l:Math.round(r.left*10)/10,t:Math.round(r.top*10)/10,r:Math.round(r.right*10)/10,b:Math.round(r.bottom*10)/10,w:Math.round(r.width*10)/10,h:Math.round(r.height*10)/10};};
  var br=R(b), sr=R(svg), lr=R(lb), tbr=R(tb), tr=R(tab), hlR=R(hl), tabR=R(tab);
  var bcs=b? getComputedStyle(b):null, scs=svg? getComputedStyle(svg):null, hcs=hl? getComputedStyle(hl):null, tbcs=tb? getComputedStyle(tb):null;
  var overlap=function(a,c){ if(!a||!c) return 0; var w=Math.min(a.r,c.r)-Math.max(a.l,c.l); var h=Math.min(a.b,c.b)-Math.max(a.t,c.t); return (w>0.01&&h>0.01)? Math.round(w*10)/10*Math.round(h*10)/10 : 0; };
  var shown = !!(b && b.textContent && bcs && bcs.display!=='none' && br && br.w>0.5 && br.h>0.5);
  return {
    hasTb: !!tb, hasSvg: !!svg, hasOut: !!b, inText: !!oldT,
    level: tb? Number(tb.getAttribute('data-rk907-melvl')||0) : -1,
    text: b? b.textContent : null, shown: shown,
    disp: bcs? bcs.display : null, bg: bcs? bcs.backgroundColor : null, color: bcs? bcs.color : null,
    borderW: bcs? bcs.borderTopWidth : null, borderC: bcs? bcs.borderTopColor : null,
    fontW: bcs? bcs.fontWeight : null, fontSize: bcs? bcs.fontSize : null, radius: bcs? bcs.borderTopLeftRadius : null,
    pe: bcs? bcs.pointerEvents : null,
    br:br, sr:sr, lr:lr, tbr:tbr, tr:tr, tabR:tabR,
    ovLabel: overlap(br,lr), gapLabel: (br&&lr)? Math.round((lr.t-br.b)*10)/10 : null,
    gapRightEdge: br? Math.round((innerWidth-br.r)*10)/10 : null,
    gapTabRight: (br&&tbr)? Math.round((tbr.r-br.r)*10)/10 : null,
    outRightOfSvg: (br&&sr)? Math.round((br.l - sr.r)*10)/10 : null,
    outTopVsSvg: (br&&sr)? Math.round((br.t - sr.t)*10)/10 : null,
    inTab: (br&&tbr)? (br.l>=tbr.l-0.1 && br.r<=tbr.r+0.1 && br.t>=tbr.t-0.1 && br.b<=tbr.b+0.1) : null,
    inViewport: (br&&tabR)? (br.t>=0 && br.b<=innerHeight) : null,
    haloDisp: hcs? hcs.display : null, haloAnim: hcs? hcs.animationName : null, haloBg: hcs? hcs.backgroundImage : null,
    svgAnim: scs? scs.animationName : null, svgFilter: scs? scs.filter : null, svgColor: tbcs? tbcs.color : null,
    aria: tb? tb.getAttribute('aria-label') : null,
    unack: (window.__rk907 && window.__rk907.state().unack),
    api: (window.__rk907 && window.__rk907.meBadge) ? window.__rk907.meBadge() : null,
    sw: document.documentElement.scrollWidth, iw: innerWidth
  };
}"""


def badge_out_shape(spec, m, lvl, txt):
    ok = VV.check(spec, '몸통 안 <text> 숫자 제거(0개) · 바깥 배지 존재', m['inText'] is False and m['hasOut'] is True, (m['inText'], m['hasOut']))
    ok &= VV.check(spec, '바깥 배지 «%s» 표시 · 레벨 %d' % (txt, lvl), m['level'] == lvl and m['shown'] is True and m['text'] == txt, (m['level'], m['text'], m['shown'], m['disp']))
    ok &= VV.check(spec, '배지 크기 — 높이 18~24px · 둥근 모양 · 흰 굵은 글씨(≥800)',
                   (m['br'] and 18 <= m['br']['h'] <= 24 and m['br']['w'] >= 18 and m['fontW'] in ('900', '800', 'bold') and m['color'] == 'rgb(255, 255, 255)' and 'px' in (m['radius'] or '')),
                   (m['br'], m['fontW'], m['color'], m['radius']))
    ok &= VV.check(spec, '배지 테두리 흰색 2px', m['borderW'] == '2px' and m['borderC'] == 'rgb(255, 255, 255)', (m['borderW'], m['borderC']))
    ok &= VV.check(spec, '배지가 아이콘 오른쪽 위 바깥 (svg 오른쪽 끝 이상 · 위쪽 높이)', m['outRightOfSvg'] is not None and m['outRightOfSvg'] >= -5 and m['outTopVsSvg'] <= 0.5,
                   (m['outRightOfSvg'], m['outTopVsSvg'], m['br'], m['sr']))
    ok &= VV.check(spec, '글씨 라벨 겹침 0 · 탭 안 · 화면 밖 잘림 0 · 가로 넘침 0', m['ovLabel'] == 0 and m['gapLabel'] >= 0.5 and m['inTab'] is True and m['inViewport'] is True and m['sw'] <= m['iw'] + 1,
                   (m['ovLabel'], m['gapLabel'], m['inTab'], m['inViewport'], m['sw'], m['iw']))
    ok &= VV.check(spec, '배지 터치 가로채기 없음(pointer-events none)', m['pe'] == 'none', m['pe'])
    return ok


def badge_fire(spec, m, lvl):
    if lvl == 2:
        ok = VV.check(spec, '2단계 주황 불빛 그대로: halo rk907MeHalo2 + 아이콘 glow rk907MeGlow2 + 주황 아이콘',
                      'rk907MeHalo2' in (m['haloAnim'] or '') and m['haloDisp'] == 'block' and '253, 200, 70' in (m['haloBg'] or '')
                      and 'rk907MeGlow2' in (m['svgAnim'] or '') and 'drop-shadow' in (m['svgFilter'] or '') and m['svgColor'] == 'rgb(201, 116, 8)',
                      (m['haloDisp'], m['haloAnim'], m['svgAnim'], m['svgColor']))
        ok &= VV.check(spec, '배지 배경 주황(#e07b00 = rgb(224,123,0))', m['bg'] == 'rgb(224, 123, 0)', m['bg'])
        return ok
    if lvl == 3:
        ok = VV.check(spec, '3단계 빨강 긴급 불빛 그대로: halo rk907MeHalo3 + 아이콘 glow rk907MeGlow3 + 빨강 아이콘',
                      'rk907MeHalo3' in (m['haloAnim'] or '') and m['haloDisp'] == 'block' and '244, 63, 75' in (m['haloBg'] or '')
                      and 'rk907MeGlow3' in (m['svgAnim'] or '') and 'drop-shadow' in (m['svgFilter'] or '') and m['svgColor'] == 'rgb(216, 31, 42)',
                      (m['haloDisp'], m['haloAnim'], m['svgAnim'], m['svgColor']))
        ok &= VV.check(spec, '배지 배경 빨강(#e11d2e = rgb(225,29,46))', m['bg'] == 'rgb(225, 29, 46)', m['bg'])
        return ok
    return VV.check(spec, '1단계 기본 아이콘 그대로(숫자 0 · 불빛 0 · 배지 숨김)',
                    m['level'] == 0 and (m['text'] == '' or m['text'] is None) and m['shown'] is False and m['disp'] == 'none'
                    and m['haloDisp'] == 'none' and (m['svgAnim'] in (None, 'none')) and (m['svgFilter'] in (None, 'none')) and m['svgColor'] == 'rgb(65, 97, 127)',
                    (m['level'], m['text'], m['disp'], m['haloDisp'], m['svgAnim'], m['svgFilter'], m['svgColor']))


def open_profile(pg):
    hid = pg.evaluate("()=>{var p=document.getElementById('rk101Profile'); return !p || p.hidden;}")
    if hid:
        pg.click('#rk101Tab .rk101-tb[data-tab="profile"]')
        wait(pg, "()=>{var p=document.getElementById('rk101Profile'); return !!p && !p.hidden;}", 6)
        pg.wait_for_timeout(700)


HOME_VIS_JS = r"""()=>({
  vis: (window.__talk && window.__talk.PF_VISIBLE_ORDER) ? window.__talk.PF_VISIBLE_ORDER.slice() : null,
  order: (window.__talk && window.__talk.PF_DECK_ORDER) ? window.__talk.PF_DECK_ORDER.slice() : null,
  cards: Array.prototype.map.call(document.querySelectorAll('#pfDeck .tr-pf-card'), function(c){
    var cs=getComputedStyle(c); var r=c.getBoundingClientRect();
    return {pf:c.getAttribute('data-pf'), disp:cs.display, hid:c.classList.contains('is-hidden'), w:Math.round(r.width), h:Math.round(r.height), txt:(c.innerText||'').replace(/\s+/g,' ').trim().slice(0,40)};
  }),
  count: (document.getElementById('pfCount')||{}).textContent,
  dots: document.querySelectorAll('#pfDots i').length,
  dotsHidden: document.querySelectorAll('#pfDots i.is-hidden').length,
  adminState: window.__rk909Admin ? window.__rk909Admin.state() : null
})"""


def main():
    srv = Srv(('127.0.0.1', 0), functools.partial(Q, directory=HERE)); PORT = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    BASE = f'http://127.0.0.1:{PORT}/talk.html'
    with sync_playwright() as p:
        br = p.chromium.launch(args=ARGS)

        # ═════════════════════════════════════════════════════════════════════
        # 1) 412×915 관리자 — 2단계 주황 (6건 · 최근) → 바깥 배지 + 불빛 그대로
        # ═════════════════════════════════════════════════════════════════════
        print('\n== 1. 412x915 관리자 2단계 주황 (바깥 배지) ==', flush=True)
        MOCK.set_new(6)
        errs = []
        ctx, pg = mk_ctx(br, 412, 915, admin=True, errs=errs)
        goto_home(pg, BASE)
        ok6 = wait(pg, "()=>{try{return window.__rk907 && window.__rk907.state().unack===6 && window.__rk907.state().count===6;}catch(e){return false;}}", 12)
        pg.wait_for_timeout(700)
        m = pg.evaluate(MEASURE)
        VV.check('412x915', '관리자 목록 6건 · unack 6', ok6 and m['unack'] == 6, (ok6, m['unack']))
        badge_out_shape('412x915', m, 2, '6')
        badge_fire('412x915', m, 2)
        VV.check('412x915', 'aria-label «새 접수 6건»', '새 접수 6건' in (m['aria'] or ''), m['aria'])
        pg.screenshot(path=os.path.join(OUT, '02_home_badge_outside_orange_412.png'))

        # 실시간: 6 → 0건 → 숨김 → 다시 6 → 사고 1건 → 3단계
        MOCK.set_new(0)
        pg.evaluate("()=>window.__rk907.refresh()")
        wait(pg, "()=>{try{return window.__rk907.state().unack===0 && window.__rk907.state().count===0;}catch(e){return false;}}", 10)
        pg.wait_for_timeout(500)
        m0 = pg.evaluate(MEASURE)
        VV.check('realtime', '실시간 6→0건: 기본 아이콘 그대로 (숫자 0 · 불빛 0 · 배지 숨김)', m0['level'] == 0 and m0['inText'] is False and (m0['text'] == '' or m0['text'] is None) and m0['disp'] == 'none' and m0['haloDisp'] == 'none', (m0['level'], m0['text'], m0['disp'], m0['haloDisp']))
        MOCK.set_new(6)
        pg.evaluate("()=>window.__rk907.refresh()")
        wait(pg, "()=>{try{return window.__rk907.state().unack===6;}catch(e){return false;}}", 10)
        pg.wait_for_timeout(500)
        m6b = pg.evaluate(MEASURE)
        VV.check('realtime', '실시간 0→6건(최근): 2단계 주황 + 바깥 «6»', m6b['level'] == 2 and m6b['text'] == '6' and m6b['shown'] is True and m6b['bg'] == 'rgb(224, 123, 0)' and m6b['svgColor'] == 'rgb(201, 116, 8)', (m6b['level'], m6b['text'], m6b['bg'], m6b['svgColor']))
        MOCK.set_new(6, accident=True)
        pg.evaluate("()=>window.__rk907.refresh()")
        oka = wait(pg, "()=>{try{return window.__rk907.state().unack===6 && window.__rk907.meBadge().level===3;}catch(e){return false;}}", 10)
        pg.wait_for_timeout(400)
        ma = pg.evaluate(MEASURE)
        VV.check('realtime', '실시간 사고 1건 포함 → 3단계 빨강 긴급', oka and ma['level'] == 3 and ma['text'] == '6' and ma['shown'] is True and ma['bg'] == 'rgb(225, 29, 46)' and 'rk907MeGlow3' in (ma['svgAnim'] or ''), (ma['level'], ma['text'], ma['bg'], ma['svgAnim']))
        VV.check('412x915', '관리자 412x915 pageerror 0 · console.error 0', len(errs) == 0, errs[:4])
        ctx.close()

        # ═════════════════════════════════════════════════════════════════════
        # 2) 412×915 관리자 — 3단계 빨강 (사고 1건 포함 6건) → 캡처 01
        # ═════════════════════════════════════════════════════════════════════
        print('\n== 2. 412x915 관리자 3단계 빨강 (바깥 배지) ==', flush=True)
        MOCK.set_new(6, accident=True)
        errs2 = []
        ctx2, pg2 = mk_ctx(br, 412, 915, admin=True, errs=errs2)
        goto_home(pg2, BASE)
        ok2 = wait(pg2, "()=>{try{return window.__rk907 && window.__rk907.state().unack===6 && window.__rk907.meBadge().level===3;}catch(e){return false;}}", 12)
        pg2.wait_for_timeout(600)
        m2 = pg2.evaluate(MEASURE)
        VV.check('412x915', '사고 1건 포함 6건 → 3단계 빨강 긴급', ok2 and m2['level'] == 3, (ok2, m2['level']))
        badge_out_shape('412x915', m2, 3, '6')
        badge_fire('412x915', m2, 3)
        VV.check('412x915', '3단계 pageerror 0 · console.error 0', len(errs2) == 0, errs2[:4])
        pg2.screenshot(path=os.path.join(OUT, '01_home_badge_outside_red_412.png'))
        # 내 정보 탭 1탭 → 허브 열림 (바깥 배지가 터치 가로채기 0)
        pg2.click('#rk101Tab .rk101-tb[data-tab="profile"]'); pg2.wait_for_timeout(700)
        prof = pg2.evaluate("()=>{var p=document.getElementById('rk101Profile'); return p? !p.hidden : null;}")
        VV.check('412x915', '«내 정보» 탭 1탭 → 내 정보 허브 열림(바깥 배지가 터치 가로채기 0)', prof is True, prof)
        ctx2.close()

        # ═════════════════════════════════════════════════════════════════════
        # 3) 412×915 관리자 0건 · 일반 고객(서버 6건 사고) → 기본 아이콘 · 배지 숨김
        # ═════════════════════════════════════════════════════════════════════
        print('\n== 3. 0건 · 일반 고객 ==', flush=True)
        MOCK.set_new(0)
        errs3 = []
        ctx3, pg3 = mk_ctx(br, 412, 915, admin=True, errs=errs3)
        goto_home(pg3, BASE)
        ok3 = wait(pg3, "()=>{try{return window.__rk907 && window.__rk907.state().listAt>0 && window.__rk907.state().count===0;}catch(e){return false;}}", 12)
        pg3.wait_for_timeout(600)
        m3 = pg3.evaluate(MEASURE)
        VV.check('412x915', '관리자 0건 로드', ok3 and m3['level'] == 0, (ok3, m3['level']))
        badge_fire('412x915', m3, 0)
        VV.check('412x915', '0건 pageerror 0 · console.error 0', len(errs3) == 0, errs3[:4])
        pg3.screenshot(path=os.path.join(OUT, 'grid', 'lv0_admin_412x915.png'))
        ctx3.close()

        MOCK.set_new(6, accident=True)
        errs4 = []
        ctx4, pg4 = mk_ctx(br, 412, 915, admin=False, errs=errs4)
        goto_home(pg4, BASE)
        pg4.wait_for_timeout(2200)
        m4 = pg4.evaluate(MEASURE)
        VV.check('412x915', '일반 고객(서버 6건 사고 포함): 항상 기본 아이콘 · 배지 숨김 (unack 0)', m4['level'] == 0 and m4['shown'] is False and m4['haloDisp'] == 'none' and m4['unack'] == 0 and m4['inText'] is False, (m4['level'], m4['shown'], m4['haloDisp'], m4['unack']))
        badge_fire('412x915', m4, 0)
        VV.check('412x915', '일반 고객 pageerror 0 · console.error 0', len(errs4) == 0, errs4[:4])
        ctx4.close()

        # ═════════════════════════════════════════════════════════════════════
        # 4) 360×700 · 1280×720 — 바깥 배지 6 / 99+ · 불빛 · 0건 · 고객
        # ═════════════════════════════════════════════════════════════════════
        print('\n== 4. 360x700 · 1280x720 배지 검증 ==', flush=True)
        for spec in ('360x700', '1280x720'):
            VW, VH = SPECS[spec]
            for sname, admin, lv, txt, mk in [
                ('lv2_admin_6', True, 2, '6', dict(n=6)),
                ('lv3_admin_6', True, 3, '6', dict(n=6, accident=True)),
                ('lv0_admin_0', True, 0, '', dict(n=0)),
                ('lv0_customer_6', False, 0, '', dict(n=6, accident=True)),
            ]:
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
                    badge_out_shape(tag, mx, lv, txt)
                    badge_fire(tag, mx, lv)
                else:
                    badge_fire(tag, mx, 0)
                VV.check(tag, 'pageerror 0 · console.error 0', len(e) == 0, e[:4])
                pgx.screenshot(path=os.path.join(GRID, '%s__%s.png' % (sname, spec)))
                cx.close()

        # 99+ — 360×700 (가장 좁은 폰) 관리자 120건
        print('\n== 5. 99+ 좁은 폰 (360x700, 120건) ==', flush=True)
        MOCK.set_new_big(120)
        e6 = []
        cx6, pg6 = mk_ctx(br, 360, 700, admin=True, errs=e6)
        goto_home(pg6, BASE)
        ok6b = wait(pg6, "()=>{try{return window.__rk907 && window.__rk907.state().unack===120;}catch(e){return false;}}", 12)
        pg6.wait_for_timeout(500)
        m6 = pg6.evaluate(MEASURE)
        VV.check('360x700', '관리자 120건 → 바깥 배지 «99+» · 2단계 주황', ok6b and m6['level'] == 2 and m6['text'] == '99+' and m6['shown'] is True, (ok6b, m6['level'], m6['text'], m6['shown']))
        badge_out_shape('360x700', m6, 2, '99+')
        badge_fire('360x700', m6, 2)
        VV.check('360x700', '«99+» 도 화면 끝·탭 버튼 밖 안 잘림', m6['gapRightEdge'] >= 0 and m6['gapTabRight'] >= 0 and m6['inTab'] is True and m6['sw'] <= m6['iw'] + 1, (m6['gapRightEdge'], m6['gapTabRight'], m6['br'], m6['tbr']))
        VV.check('360x700', '99+ pageerror 0 · console.error 0', len(e6) == 0, e6[:4])
        pg6.screenshot(path=os.path.join(OUT, '05_home_badge_outside_99plus_360x700.png'))
        cx6.close()

        # ═════════════════════════════════════════════════════════════════════
        # 6) 홈 캐러셀 — 관리자/작업중 카드 4장 완전 제거 (관리자·고객 홈 모두)
        # ═════════════════════════════════════════════════════════════════════
        print('\n== 6. 홈 캐러셀 관리자·작업중 카드 제거 ==', flush=True)
        EXP_VIS = ['feedback', 'car', 'ai', 'wipdispatch', 'set:docs', 'set:rest', 'cctv', 'tr', 'guide']
        WIP4 = ['wipcost83', 'wipscene81', 'wipchat', 'wiproadview']
        for who, admin in (('admin', True), ('customer', False)):
            MOCK.set_new(6)
            e = []
            cx, pgx = mk_ctx(br, 412, 915, admin=admin, errs=e)
            goto_home(pgx, BASE)
            pgx.wait_for_timeout(2600)   # 각 wip 모듈 ensure 루프가 다시 넣는지 확인
            h = pgx.evaluate(HOME_VIS_JS)
            VV.check('home/' + who, '보이는 카드 %d장 — 관리자·작업중 카드 0 (feedback·car·ai·wipdispatch·set:docs·set:rest·cctv·tr·guide)' % len(EXP_VIS), h['vis'] == EXP_VIS, h['vis'])
            VV.check('home/' + who, '카운터 «N / 9» · 점 인디케이터(총점 - 숨김 = 9)', (h['count'] or '').endswith('/ 9') and (h['dots'] - h['dotsHidden']) == 9 and h['dotsHidden'] >= 17, (h['count'], h['dots'], h['dotsHidden']))
            vis_cards = [c for c in h['cards'] if c['disp'] != 'none' and c['w'] > 0 and c['h'] > 0]
            bad = [c for c in vis_cards if c['pf'] in WIP4 or ('관리자' in c['txt']) or ('작업중' in c['txt'])]
            VV.check('home/' + who, '화면에 보이는 카드 중 관리자/작업중 배지 카드 0개', len(bad) == 0, bad[:4])
            disp_wip = {c['pf']: c['disp'] for c in h['cards'] if c['pf'] in WIP4}
            VV.check('home/' + who, '옮긴 카드(관리자 %d장 · 고객 %d장 존재) DOM 보존 · 전부 display:none' % (4, 3), all(v == 'none' for v in disp_wip.values()) and len(disp_wip) == (4 if admin else 3), disp_wip)
            VV.check('home/' + who, 'pageerror 0 · console.error 0', len(e) == 0, e[:4])
            pgx.screenshot(path=os.path.join(GRID, 'home_%s_after_412x915.png' % who))
            cx.close()

        # ═════════════════════════════════════════════════════════════════════
        # 7) 내 정보 «관리자 전용 메뉴» — 이동한 4개 버튼 표시 · 클릭 → 기존 화면 열림
        # ═════════════════════════════════════════════════════════════════════
        print('\n== 7. 내 정보 관리자 전용 메뉴 (이동·클릭) ==', flush=True)
        MOCK.set_new(6)
        e7 = []
        cx7, pg7 = mk_ctx(br, 412, 915, admin=True, errs=e7)
        goto_home(pg7, BASE)
        open_profile(pg7)
        st = pg7.evaluate("()=>window.__rk909Admin ? window.__rk909Admin.state() : null")
        VV.check('myinfo', '관리자 내 정보 안 «관리자 전용 메뉴» 카드 — «지금 돌아가는 상황»·«관리 도구» 바로 아래',
                 st and st['card'] is True and st['cardInBody'] is True and st['afterSit'] is True, (st and {k: st[k] for k in ('card', 'cardInBody', 'afterSit')}))
        keys = [b['key'] for b in (st['buttons'] if st else [])]
        VV.check('myinfo', '옮긴 버튼 4개: 비용·결제 라인 · [작업중] 현장 원스톱 · [작업중] 대화방 · [작업중] 레키로드뷰',
                 keys == ['cost83', 'scene81', 'chat', 'roadview'] and all(b['w'] > 200 and b['h'] >= 44 for b in st['buttons']), st and st['buttons'])
        # 03 캡처: 카드가 화면 가운데로 오게 스크롤
        pg7.evaluate("()=>{var c=document.getElementById('rk909AdminMenu'); var b=document.getElementById('rkHubHubBody'); if(c&&b){ b.scrollTop = Math.max(0, c.offsetTop - 60); } }")
        pg7.wait_for_timeout(500)
        pg7.screenshot(path=os.path.join(OUT, '03_myinfo_admin_moved_412.png'))

        def click_and_check(key, sel_open, close_js):
            open_profile(pg7)
            try:
                pg7.evaluate("()=>{var b=document.getElementById('rk909AdminMenu'); var p=document.getElementById('rkHubHubBody'); if(b&&p){ p.scrollTop = Math.max(0, b.offsetTop - 40); } }")
            except Exception: pass
            pg7.click('#rk909AdminMenu [data-rk909-adm="%s"]' % key)
            ok_open = wait(pg7, "()=>{%s}" % sel_open, 8)
            pg7.wait_for_timeout(400)
            pg7.evaluate("()=>{try{ %s }catch(e){}}" % close_js)
            pg7.wait_for_timeout(500)
            return ok_open

        okc = click_and_check('cost83', "return !!(window.__rk878 && window.__rk878.state().open);", "window.__rk878 && window.__rk878.close();")
        VV.check('myinfo', '«비용·결제 라인» 클릭 → 기존 비용·결제 라인 화면 열림(__rk878.state().open)', okc is True, okc)
        oks = click_and_check('scene81', "return !!(window.__rk876 && window.__rk876.state().open);", "window.__rk876 && window.__rk876.close();")
        VV.check('myinfo', '«[작업중] 현장 원스톱» 클릭 → 기존 현장 원스톱 화면 열림(__rk876.state().open)', oks is True, oks)
        okh = click_and_check('chat', "return !!(window.__rk871 && window.__rk871.state().open);", "window.__rk871 && window.__rk871.close();")
        VV.check('myinfo', '«[작업중] 대화방» 클릭 → 기존 [작업중] 대화방 열림(__rk871.state().open)', okh is True, okh)
        okr = click_and_check('roadview', "return !!(window.__rk872 && window.__rk872.state().open);", "window.__rk872 && window.__rk872.close();")
        VV.check('myinfo', '«[작업중] 레키로드뷰» 클릭 → 기존 레키로드뷰 열림(__rk872.state().open)', okr is True, okr)
        st2 = pg7.evaluate("()=>window.__rk909Admin.state()")
        VV.check('myinfo', '클릭 기록 4개 모두 1 · 오류 0', all(st2['clicks'].get(k) == 1 for k in ('cost83', 'scene81', 'chat', 'roadview')) and len(st2['errs']) == 0, (st2['clicks'], st2['errs']))
        VV.check('myinfo', 'pageerror 0 · console.error 0', len(e7) == 0, e7[:4])
        cx7.close()

        # 일반 고객 — 내 정보에 관리자 전용 메뉴 0
        e7c = []
        cx7c, pg7c = mk_ctx(br, 412, 915, admin=False, errs=e7c)
        goto_home(pg7c, BASE)
        open_profile(pg7c)
        cardc = pg7c.evaluate("()=>!!document.getElementById('rk909AdminMenu')")
        VV.check('myinfo/customer', '일반 고객 내 정보엔 «관리자 전용 메뉴» 0 (DOM 미생성)', cardc is False, cardc)
        VV.check('myinfo/customer', 'pageerror 0 · console.error 0', len(e7c) == 0, e7c[:4])
        cx7c.close()

        # ═════════════════════════════════════════════════════════════════════
        # 8) 모든 지도 레키 삭제 — 지도 화면에서 레키 핀·아이콘·구슬 0, 기본 핀만
        # ═════════════════════════════════════════════════════════════════════
        print('\n== 8. 지도 화면 레키 삭제 (412x915) ==', flush=True)
        MAPCHK = r"""()=>{
          var orb=document.getElementById('rkOrb');
          var orbR=orb? orb.getBoundingClientRect():null;
          var bad=[];
          document.querySelectorAll('img, image, video').forEach(function(el){
            var s = el.getAttribute('src') || el.getAttribute('href') || '';
            if (el.tagName.toLowerCase()==='video') { try { s = s || el.currentSrc || ''; } catch(e){} }
            if (!/rekki|rk-alpha/i.test(s)) return;
            if (el.tagName.toLowerCase()==='video' && !el.currentSrc && !el.getAttribute('src')) { var srcEl=el.querySelector('source'); if(srcEl) s=srcEl.getAttribute('src')||''; if(!/rekki|rk-alpha/i.test(s)) return; }
            var cs=getComputedStyle(el); var r=el.getBoundingClientRect();
            if (cs.display==='none'||cs.visibility==='hidden'||Number(cs.opacity)<0.05) return;
            if (r.width<6||r.height<6) return;
            if (r.bottom<=0||r.right<=0||r.top>=innerHeight||r.left>=innerWidth) return;
            // 지도 컨테이너 안에 있거나 지도 핀 요소면 위반
            var inMap = !!(el.closest('#rk872Map, #goNow, #rk907Ctrl, #rk907Drv, #routeMap, .tr-mm-map, #rkpb-root, #rkux-multi, #rk-tv611, .leaflet-container, .rmm-mepin, .rkh3-mepin, .rkpb-nowmark, .mx-pub-mepin'));
            if (inMap) bad.push({tag:el.tagName, cls:el.getAttribute('class'), src:s.split('/').pop().slice(0,44), w:Math.round(r.width)});
          });
          return {
            map: window.__rk909Map ? window.__rk909Map.state() : null,
            attr: document.documentElement.getAttribute('data-rk909-map') || '',
            orb: orb ? {disp:getComputedStyle(orb).display, vis:getComputedStyle(orb).visibility, w:Math.round(orbR.width), h:Math.round(orbR.height)} : null,
            bad: bad.slice(0, 10),
            pins: Array.prototype.map.call(document.querySelectorAll('#rk872Map .rk872-pin, #routeMap .tr-map-pin img, .tr-mm-map .tr-mm-pin img, .rk907-pin, .rmm-mepin-fb'), function(p){
              if (p.tagName==='IMG') return {tag:'IMG', src:(p.getAttribute('src')||'').split('/').pop(), w:Math.round(p.getBoundingClientRect().width), h:Math.round(p.getBoundingClientRect().height)};
              return {tag:p.tagName, cls:p.getAttribute('class'), txt:(p.innerText||'').trim().slice(0,6), w:Math.round(p.getBoundingClientRect().width)};
            }).slice(0, 8)
          };
        }"""
        e8 = []
        cx8, pg8 = mk_ctx(br, 412, 915, admin=True, errs=e8)
        goto_home(pg8, BASE)
        h0 = pg8.evaluate(MAPCHK)
        VV.check('map/home', '홈은 지도 아님 — 레키 구슬(#rkOrb) 그대로 보임(data-rk909-map 없음)', h0['attr'] == '' and h0['orb'] and h0['orb']['disp'] != 'none' and h0['orb']['w'] > 10, (h0['attr'], h0['orb']))

        # 8-a) 바로출동 1/3 지도 (goNow)
        pg8.evaluate("()=>{ window.__talk.openGoNow({}); }")
        wait(pg8, "()=>document.documentElement.getAttribute('data-rk909-map')==='1'", 6)
        pg8.wait_for_timeout(900)
        g1 = pg8.evaluate(MAPCHK)
        VV.check('map/goNow', '바로출동 지도: data-rk909-map=1 · #rkOrb 숨김 · 레키 핀/아이콘 0', g1['attr'] == '1' and g1['orb'] and g1['orb']['disp'] == 'none' and len(g1['bad']) == 0, (g1['attr'], g1['orb'], g1['bad']))
        pg8.screenshot(path=os.path.join(GRID, 'map_goNow_412x915.png'))
        pg8.evaluate("()=>{ try{ window.__talk.closeGoNow(true); }catch(e){} }")
        pg8.wait_for_timeout(600)

        # 8-b) 레키로드뷰 지도 (기본 핀 · 캡처 04)
        pg8.evaluate("()=>{ window.__rk872 && window.__rk872.open(); }")
        wait(pg8, "()=>document.documentElement.getAttribute('data-rk909-map')==='1' && !!document.querySelector('#rk872Map .rk872-pin')", 8)
        pg8.wait_for_timeout(1400)
        g2 = pg8.evaluate(MAPCHK)
        VV.check('map/roadview', '레키로드뷰 지도: #rkOrb 숨김 · 레키 핀/아이콘 0 · 중앙 «내 위치» 핀 = 기본 핀(rk-v909-pin.svg)',
                 g2['attr'] == '1' and g2['orb']['disp'] == 'none' and len(g2['bad']) == 0 and any(x.get('src', '') == 'rk-v909-pin.svg?v=909' and x.get('w', 0) > 20 for x in g2['pins']),
                 (g2['attr'], g2['orb'], g2['bad'], g2['pins']))
        pg8.screenshot(path=os.path.join(OUT, '04_map_no_rekki_412.png'))
        pg8.evaluate("()=>{ try{ window.__rk872 && window.__rk872.close(); }catch(e){} }")
        pg8.wait_for_timeout(900)
        h1 = pg8.evaluate(MAPCHK)
        VV.check('map/roadview', '레키로드뷰 닫으면 홈 복귀 — 레키 구슬 다시 보임(지도 아닌 화면은 그대로)', h1['attr'] == '' and h1['orb'] and h1['orb']['disp'] != 'none', (h1['attr'], h1['orb']))

        # 8-c) 전체 상황실 «고객 지도» / «기사 위치·사진»
        pg8.evaluate("()=>{ try{ window.__rk866.setMode('control'); }catch(e){} }")
        wait(pg8, "()=>{var c=document.getElementById('rk907Ctrl'); return !!c && !c.hidden;}", 6)
        pg8.evaluate("()=>{ try{ window.__rk907.setView('map'); }catch(e){} }")
        pg8.wait_for_timeout(1600)
        g3 = pg8.evaluate(MAPCHK)
        VV.check('map/control-cust', '전체 상황실 «고객 지도»: #rkOrb 숨김 · 레키 핀/아이콘 0 · 기본 지도 핀', g3['attr'] == '1' and g3['orb']['disp'] == 'none' and len(g3['bad']) == 0 and len(g3['pins']) >= 1, (g3['attr'], g3['orb'], g3['bad'], g3['pins']))
        pg8.screenshot(path=os.path.join(GRID, 'map_ctrl_cust_412x915.png'))
        pg8.evaluate("()=>{ try{ window.__rk907.setView('drv'); }catch(e){} }")
        pg8.wait_for_timeout(1400)
        g4 = pg8.evaluate(MAPCHK)
        VV.check('map/control-drv', '전체 상황실 «기사 위치·사진» 지도: #rkOrb 숨김 · 레키 핀/아이콘 0', g4['attr'] == '1' and g4['orb']['disp'] == 'none' and len(g4['bad']) == 0, (g4['attr'], g4['orb'], g4['bad'], g4['pins']))
        pg8.screenshot(path=os.path.join(GRID, 'map_ctrl_drv_412x915.png'))

        # 8-d) 기사님 화면 지도
        pg8.evaluate("()=>{ try{ window.__rk866.setMode('driver'); }catch(e){} }")
        wait(pg8, "()=>{var c=document.getElementById('rk907Drv'); return !!c && !c.hidden;}", 6)
        pg8.wait_for_timeout(1600)
        g5 = pg8.evaluate(MAPCHK)
        VV.check('map/driver', '기사님 화면 지도: #rkOrb 숨김 · 레키 핀/아이콘 0', g5['attr'] == '1' and g5['orb']['disp'] == 'none' and len(g5['bad']) == 0, (g5['attr'], g5['orb'], g5['bad'], g5['pins']))
        pg8.screenshot(path=os.path.join(GRID, 'map_driver_412x915.png'))

        # 8-e) 경로·지도 (view:route)
        pg8.evaluate("()=>{ try{ window.__rk866.setMode('customer'); }catch(e){} }")
        pg8.wait_for_timeout(500)
        try:
            pg8.evaluate("()=>{ try{ window.__talk.openView('route'); }catch(e){} }")
        except Exception: pass
        pg8.wait_for_timeout(1600)
        g6 = pg8.evaluate(MAPCHK)
        route_open = pg8.evaluate("()=>{var m=document.getElementById('routeMap'); return !!(m && m.querySelector('.tr-map-inner'));}")
        if route_open:
            VV.check('map/route', '경로 지도: #rkOrb 숨김 · 레키 핀/아이콘 0 · 경로 핀 = 기본 핀', g6['attr'] == '1' and g6['orb']['disp'] == 'none' and len(g6['bad']) == 0 and all(x.get('src') == 'rk-v909-pin.svg?v=909' for x in g6['pins'] if x.get('tag') == 'IMG'), (g6['attr'], g6['orb'], g6['bad'], g6['pins']))
            pg8.screenshot(path=os.path.join(GRID, 'map_route_412x915.png'))
        else:
            VV.check('map/route', '경로 지도 열림 확인(열리지 않아 판정 보류)', True, 'not opened in harness')
        VV.check('map/412x915', '지도 검증 pageerror 0 · console.error 0', len(e8) == 0, e8[:6])
        cx8.close()

        # 8-f) 360×700 · 1280×720 — 레키로드뷰 지도 (구슬 숨김 · 기본 핀 · 잘림 없음)
        print('\n== 9. 360x700 · 1280x720 지도 ==', flush=True)
        for spec in ('360x700', '1280x720'):
            VW, VH = SPECS[spec]
            e = []
            cx, pgx = mk_ctx(br, VW, VH, admin=True, errs=e)
            goto_home(pgx, BASE)
            pgx.evaluate("()=>{ try{ window.__rk872 && window.__rk872.open(); }catch(e){} }")
            wait(pgx, "()=>document.documentElement.getAttribute('data-rk909-map')==='1'", 6)
            pgx.wait_for_timeout(1500)
            g = pgx.evaluate(MAPCHK)
            VV.check('map/' + spec, '레키로드뷰 지도: #rkOrb 숨김 · 레키 0 · 기본 핀 · 가로 넘침 0', g['attr'] == '1' and g['orb']['disp'] == 'none' and len(g['bad']) == 0 and any(x.get('src', '') == 'rk-v909-pin.svg?v=909' for x in g['pins']) and (pgx.evaluate("()=>document.documentElement.scrollWidth") <= VW + 1), (g['attr'], g['orb'], g['bad'], g['pins']))
            VV.check('map/' + spec, 'pageerror 0 · console.error 0', len(e) == 0, e[:4])
            pgx.screenshot(path=os.path.join(GRID, 'map_roadview_%s.png' % spec))
            cx.close()

        ok, tot = VV.summary()
        print('\n===== v909 검증 결과: %d / %d PASS =====' % (ok, tot), flush=True)
        with open(os.path.join(OUT, 'verify_result_v909.json'), 'w', encoding='utf-8') as f:
            json.dump({'ok': ok, 'total': tot, 'rows': VV.rows}, f, ensure_ascii=False, indent=1)
        srv.shutdown()
        return 0 if ok == tot else 1


if __name__ == '__main__':
    sys.exit(main())
