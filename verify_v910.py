# -*- coding: utf-8 -*-
"""v910 — ① «내 정보» 숫자만 바깥 큰 배지로(불빛 그대로) ② 홈 관리자·작업중 카드 4장 → 내 정보 «관리자 전용 메뉴»
        ③ 모든 지도 화면 레키 핀·아이콘·구슬(#rkOrb) 삭제 → 기본 지도 핀·도로만 (로컬 검증)
사용: python3 verify_v909.py
산출: /workspace/shots/v909_preview/*.png · verify_result_v909.json
"""
import os, sys, json, time, threading, functools, http.server, socketserver, urllib.parse
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw

HERE = '/workspace/tmp/wt-v910-cleanup-qa'
OUT = '/workspace/shots/v910_preview'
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
    p = os.path.join(HERE, '_rk910_tile.png'); im.save(p, 'PNG')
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
            if p == '/api/yt-search':
                return json_route(route, {'ok': True, 'items': [
                  {'id': 'dQw4w9WgXcQ', 'title': '렉카연대 공식채널 홍보영상 1', 'ch': '렉카연대', 'thumb': '', 'embed': True},
                  {'id': 'kJQP7kiw5Fk', 'title': '렉카연대 견인 현장 영상 2', 'ch': '렉카연대', 'thumb': '', 'embed': True},
                  {'id': '9bZkp7q19f0', 'title': '렉카연대 레키 소개 3', 'ch': '렉카연대', 'thumb': '', 'embed': True}
                ]})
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




def mk_ctx_nogeo(br, VW, VH, admin=False, errs=None):
    """지오로케이션 권한을 주지 않은 기기 — «위치 미연결» 상태 재현"""
    IS_PHONE = VW < 900
    ctx = br.new_context(viewport={'width': VW, 'height': VH}, device_scale_factor=2 if IS_PHONE else 1, has_touch=IS_PHONE, is_mobile=IS_PHONE,
        user_agent=(UA_AND if IS_PHONE else None), locale='ko-KR', timezone_id='Asia/Seoul', color_scheme='light')
    ctx.add_init_script(INIT_ADM if admin else INIT_CUST)
    ctx.route('**/*', handle)
    pg = ctx.new_page()
    if errs is not None:
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:240]))
        pg.on('console', lambda m: errs.append('CONSOLE ' + str(m.text)[:200]) if m.type == 'error' else None)
    return ctx, pg


def main():
    srv = Srv(('127.0.0.1', 0), functools.partial(Q, directory=HERE)); PORT = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    BASE = f'http://127.0.0.1:{PORT}/talk.html'
    with sync_playwright() as p:
        br = p.chromium.launch(args=ARGS)

        # ══════════════════════════════════════════════════════════════════════
        # 1) 412×915 관리자 — 홈 정리 · 유튜브 · 말풍선 · 내 정보
        # ══════════════════════════════════════════════════════════════════════
        print('\n== 1. 412x915 홈 정리 ==', flush=True)
        MOCK.set_new(6)
        errs = []
        ctx, pg = mk_ctx(br, 412, 915, admin=True, errs=errs)
        goto_home(pg, BASE)
        wait(pg, "()=>{try{return window.__rk910 && window.__rk910.state().firstDone;}catch(e){return false;}}", 8)
        pg.wait_for_timeout(900)
        h = pg.evaluate(r"""()=>({
          vis: window.__talk.PF_VISIBLE_ORDER.slice(),
          hid: window.__talk.PF_HIDDEN_KEYS,
          active: window.__talk.PF_DECK_ORDER[window.__talk.state.pfIdx],
          appbar: getComputedStyle(document.getElementById('trAppbar')).display,
          fabSplit: getComputedStyle(document.getElementById('rk99SplitFab')).display,
          fabEntry: getComputedStyle(document.getElementById('rk99EntryFab')).display,
          rk910: window.__rk910.state()
        })""")
        VV.check('412x915', '홈 카드 6장 — car·feedback·guide 숨김', h['vis'] == ['ai', 'wipdispatch', 'set:docs', 'set:rest', 'cctv', 'tr'] and h['hid'].get('car') and h['hid'].get('feedback') and h['hid'].get('guide'), h['vis'])
        VV.check('412x915', '홈 첫 카드 = 출동접수(wipdispatch) 고정', h['active'] == 'wipdispatch', h['active'])
        VV.check('412x915', '홈 상단 바(홈·날씨·관리자 알림·가 보통·새로고침·자동) 숨김', h['appbar'] == 'none', h['appbar'])
        VV.check('412x915', '홈에서 떠다니는 파란 분할(1)·주황 자물쇠 버튼 숨김', h['fabSplit'] == 'none' and h['fabEntry'] == 'none', (h['fabSplit'], h['fabEntry']))
        VV.check('412x915', '홈 pageerror 0 · console.error 0', len(errs) == 0, errs[:4])
        pg.screenshot(path=os.path.join(OUT, '05_home_clean_412.png'))

        # ── 유튜브 화면 ────────────────────────────────────────────────────────
        print('\n== 2. 412x915 유튜브공식채널 화면 ==', flush=True)
        pg.evaluate("()=>{ try{ window.rkSetLiveNotice(false); }catch(e){} }")
        pg.wait_for_timeout(600)
        pg.evaluate("()=>{ window.__talk.openView('youtube', {query:'유튜브에서 렉카연대 공식채널 틀어줘', raw:'렉카연대 공식채널'}); }")
        pg.wait_for_timeout(3200)
        y = pg.evaluate(r"""()=>{
          var R=function(e){if(!e)return null;var r=e.getBoundingClientRect();return {t:Math.round(r.top),l:Math.round(r.left),w:Math.round(r.width),h:Math.round(r.height)};};
          var f=document.getElementById('ytFrame'), w=document.getElementById('ytPlayerWrap');
          var g=function(i){var e=document.getElementById(i); return e? getComputedStyle(e).display:null;};
          var mode=document.getElementById('rk848YtMode');
          return {frame:R(f), wrap:R(w), splitn: w.getAttribute('data-splitn'), hyt: document.documentElement.getAttribute('data-rk848-yt'),
            fabSplit:g('rk99SplitFab'), fabEntry:g('rk99EntryFab'), back:g('rk848YtBack'), mode: mode?getComputedStyle(mode).display:null,
            modeBtns: mode? Array.from(mode.querySelectorAll('button')).map(function(b){return (b.innerText||'').trim()+':'+b.getAttribute('aria-pressed');}):null,
            sky:g('rk849Sky'), wx:g('talkWx'), rko: document.documentElement.getAttribute('data-rko')};
        }""")
        print('  fetchtest', pg.evaluate("async()=>{ try{ const r=await fetch('https://rekka-ai-proxy.mokis6440.workers.dev/api/yt-search?q=test&n=3',{cache:'no-store'}); const t=await r.text(); return r.status+' '+t.slice(0,120); }catch(e){return String(e);} }"), flush=True)
        print('  ytdbg', pg.evaluate("()=>{var st=window.__talk.ytState; return {n:st?(st.items||[]).length:-1, q:st?st.q:'', seq: st?st.seq:0, sub:(document.getElementById('ytSub')||{}).textContent, cls: document.getElementById('ytPlayerWrap').className, hiddenFrame: document.getElementById('ytFrame').hidden, src:(document.getElementById('ytFrame').src||'').slice(0,60)};}"), flush=True)
        VV.check('412x915', '유튜브 «전체» — 영상이 플레이어 영역을 꽉 채움(검은 빈 배경 0)', y['hyt'] == 'full' and y['splitn'] == '1' and abs(y['frame']['h'] - y['wrap']['h']) <= 4 and abs(y['frame']['w'] - y['wrap']['w']) <= 4, y)
        VV.check('412x915', '유튜브 화면 오른쪽 파란 분할·주황 자물쇠 버튼 0', y['fabSplit'] == 'none' and y['fabEntry'] == 'none', (y['fabSplit'], y['fabEntry']))
        VV.check('412x915', '아래 «반반으로» 중복 버튼 0 · 위 «전체|반반» 한 곳만', y['back'] == 'none' and y['mode'] != 'none' and y['modeBtns'] and len(y['modeBtns']) == 2, (y['back'], y['mode'], y['modeBtns']))
        VV.check('412x915', '유튜브 화면 위 빗줄기·날씨 효과 0 (홈 배경 한정)', y['sky'] == 'none' and y['wx'] == 'none' and y['rko'] == 'youtube', (y['sky'], y['wx'], y['rko']))
        VV.check('412x915', '유튜브 pageerror 0 · console.error 0', len(errs) == 0, errs[:4])
        pg.screenshot(path=os.path.join(OUT, '01_youtube_fixed_412.png'))

        # ── 홈으로 돌아와 뉴스 티커 · 긴급 공지 전환 ─────────────────────────────
        pg.evaluate("()=>{ window.__talk.openView('home', {raw:''}); }")
        pg.wait_for_timeout(700)
        # 뉴스 티커
        tk = pg.evaluate("()=>{ window.rkSetNewsTicker('오늘 오후 서울·경기 곳곳에 눈이 내립니다 — 빙판길 감속 운행하세요'); return window.__rk910.state().ticker; }")
        pg.wait_for_timeout(700)
        tkv = pg.evaluate(r"""()=>{var t=document.querySelector('#pfDeck .tr-pf-card[data-pf="wipdispatch"] .rk910-ticker'); var r=t?t.getBoundingClientRect():null; return t? {hidden:t.hidden, h:Math.round(r.height), txt:(t.innerText||'').trim().slice(0,20), anim:getComputedStyle(t.querySelector('i')).animationIterationCount}:null;}""")
        VV.check('412x915', '뉴스 티커 — 출동접수 제목 밑 한 줄로 흐름(2회 반복 후 숨김)', tkv and tkv['hidden'] is False and tkv['h'] > 8 and tkv['txt'].startswith('오늘') and tkv['anim'] in ('2', '2, 2'), tkv)
        pg.screenshot(path=os.path.join(OUT, 'grid', 'home_ticker_412.png'))
        pk = pg.evaluate("()=>{ window.rkSetNewsTicker(''); return true; }")
        pg.wait_for_timeout(400)
        # 긴급 공지 → 공지사항 TV 자동 전환 (1회만)
        ln1 = pg.evaluate("()=>{ var r=window.rkSetLiveNotice(true, 'notice-235137-A'); return {r:r, active:window.__rk910.activeCard()}; }")
        pg.wait_for_timeout(500)
        ln2 = pg.evaluate("()=>{ var r=window.rkSetLiveNotice(false); return {r:r, active:window.__rk910.activeCard()}; }")
        pg.wait_for_timeout(400)
        ln3 = pg.evaluate("()=>{ var r=window.rkSetLiveNotice(true, 'notice-235137-A'); return {r:r, active:window.__rk910.activeCard()}; }")
        VV.check('412x915', '긴급 공지 ON → 공지사항 TV 자동 전환 · OFF → 출동접수 복귀', ln1['r'] == 'switched' and ln1['active'] == 'ai' and ln2['active'] == 'wipdispatch', (ln1, ln2))
        VV.check('412x915', '같은 공지 ID 재접속 → 자동 전환 안 함(출동접수 고정)', ln3['r'] == 'seen' and ln3['active'] == 'wipdispatch', ln3)


        # ── 말풍선 ─────────────────────────────────────────────────────────────
        print('\n== 3. 412x915 말풍선 첫 글자 · 아바타 ==', flush=True)
        pg.evaluate("()=>{ window.__talk.openView('home', {raw:''}); }")
        pg.wait_for_timeout(600)
        pg.evaluate("()=>{ try{ window.__rk816o.openChat(); }catch(e){} }")
        pg.wait_for_timeout(1500)
        b = pg.evaluate(r"""()=>{
          var m=document.querySelector('#bubbles .tr-msg.ai'); if(!m) return null;
          var bub=m.querySelector('.tr-bub'); var ring=m.querySelector('.rk842-avring');
          var rng=document.createRange(); var tn=null;
          var walker=document.createTreeWalker(bub, NodeFilter.SHOW_TEXT, null); while(walker.nextNode()){ if(walker.currentNode.textContent.trim()){ tn=walker.currentNode; break; } }
          var cr=null; if(tn){ rng.setStart(tn, tn.textContent.indexOf(tn.textContent.trim()[0])); rng.setEnd(tn, rng.startOffset+1); cr=rng.getBoundingClientRect(); }
          var br2=bub.getBoundingClientRect(); var cs=getComputedStyle(bub);
          return {ringDisp: ring? getComputedStyle(ring).display:null, bubble:{l:Math.round(br2.left),t:Math.round(br2.top),w:Math.round(br2.width)}, char: cr? {l:Math.round(cr.left), w:Math.round(cr.width)}:null, padL: cs.paddingLeft, txt: (bub.innerText||'').slice(0,16)};
        }""")
        okb = bool(b and b['ringDisp'] == 'none' and b['char'] and b['char']['l'] >= b['bubble']['l'] + 6)
        VV.check('412x915', '말풍선 왼쪽 «빈 원»(rk842-avring) 제거', b and b['ringDisp'] == 'none', b and b['ringDisp'])
        VV.check('412x915', '말풍선 첫 글자 안 잘림 (첫 글자 왼쪽 ≥ 말풍선 안쪽 여백 안)', okb, b)
        VV.check('412x915', '말풍선 pageerror 0 · console.error 0', len(errs) == 0, errs[:4])
        pg.screenshot(path=os.path.join(OUT, '03_chat_bubble_avatar_fixed_412.png'))
        ctx.close()

        # ── 바로출동 위치 미연결 ────────────────────────────────────────────────
        print('\n== 4. 412x915 바로출동 — 위치 미연결 ==', flush=True)
        errs2 = []
        ctx2, pg2 = mk_ctx_nogeo(br, 412, 915, admin=True, errs=errs2)
        goto_home(pg2, BASE)
        pg2.evaluate("()=>{ try{ window.__talk.openGoNow({}); }catch(e){} }")
        pg2.wait_for_timeout(3000)
        gn = pg2.evaluate(r"""()=>{
          var g=document.getElementById('goNow'); var pin=document.getElementById('gnPin'); var rs=document.getElementById('dvRadarStatus');
          var rect=function(e){if(!e)return null;var r=e.getBoundingClientRect(); return {w:Math.round(r.width), h:Math.round(r.height)};};
          var vis=function(e){ if(!e) return false; var cs=getComputedStyle(e); var r=e.getBoundingClientRect(); return cs.display!=='none' && cs.visibility!=='hidden' && Number(cs.opacity)>0.05 && r.width>1 && r.height>1; };
          return {noloc: g? g.classList.contains('rk906-noloc'):null, pos: window.__goNowPos||null,
            pinVis: pin? vis(pin):null, pinDisp: pin? getComputedStyle(pin).display:null,
            radarVis: rs? vis(rs):null, radarHidden: rs? rs.hidden:null, radarTx: (document.getElementById('dvRadarTx')||{}).textContent||'' };
        }""")
        VV.check('412x915', '위치 미연결 — 관제 초록불(1차 5km 반경 이내 관제 중) 숨김', gn['noloc'] and gn['radarVis'] is False and gn['radarTx'] == '', gn)
        VV.check('412x915', '위치 미연결 — 가짜 핀(#gnPin) 숨김', gn['pinVis'] is False, gn)
        VV.check('412x915', '바로출동 위치 미연결 pageerror 0 · console.error 0', len(errs2) == 0, errs2[:4])
        pg2.screenshot(path=os.path.join(OUT, '04_dispatch_no_gps_fixed_412.png'))
        # 바로출동 ← 버튼 → 홈 복귀
        pg2.evaluate("()=>{var b=document.getElementById('gnBack'); if(b) b.click();}")
        pg2.wait_for_timeout(800)
        back = pg2.evaluate("()=>({goNow: (window.__goNow||{}).open, hidden: document.getElementById('goNow').hidden, view: (window.__talk.state&&window.__talk.state.view)||'', rko: document.documentElement.getAttribute('data-rko')})")
        VV.check('412x915', '바로출동 ← 버튼 1탭 → 홈 복귀', back['goNow'] is False and back['hidden'] is True and back['rko'] == 'home', back)
        ctx2.close()
        # 브라우저 뒤로가기(LIFO) — 새 컨텍스트에서 바로출동 → 뒤로가기
        errs2b = []
        ctx2b, pg2b = mk_ctx_nogeo(br, 412, 915, admin=True, errs=errs2b)
        goto_home(pg2b, BASE)
        pg2b.wait_for_timeout(500)
        pg2b.evaluate("()=>{ try{ window.__talk.openGoNow({}); }catch(e){} }")
        pg2b.wait_for_timeout(1300)
        steps = []
        for i in range(3):
            pg2b.evaluate("()=>{ try{ history.back(); }catch(e){} }")
            pg2b.wait_for_timeout(1000)
            st = pg2b.evaluate("()=>({goNow:(window.__goNow||{}).open, hidden:document.getElementById('goNow').hidden, rko:document.documentElement.getAttribute('data-rko'), path:(window.__talkNavPath||[]).slice()})")
            steps.append(st)
            if st['goNow'] is False and st['rko'] == 'home':
                break
        last = steps[-1]
        VV.check('412x915', '뒤로가기(LIFO) → rk67 접수 1겹 → 바로출동 1겹 차례로 닫히고 홈 복귀', last['goNow'] is False and last['hidden'] is True and last['rko'] == 'home', steps)
        VV.check('412x915', '뒤로가기 후 pageerror 0 · console.error 0', len(errs2b) == 0, errs2b[:4])

        # ── 내 정보 (관리자) ─────────────────────────────────────────────────────
        print('\n== 5. 412x915 내 정보 (관리자) ==', flush=True)
        errs3 = []
        ctx3, pg3 = mk_ctx(br, 412, 915, admin=True, errs=errs3)
        goto_home(pg3, BASE)
        open_profile(pg3)
        pg3.wait_for_timeout(1200)
        mi = pg3.evaluate(r"""()=>{
          var body=document.getElementById('rkHubHubBody');
          var kids=Array.from(body.children).map(function(c){return c.id|| (c.className||'').split(' ').slice(-1)[0] || c.tagName;});
          var hd=document.getElementById('rk101Profile').querySelector('.rk101-hd');
          var pill=document.getElementById('rk910FbPill'); var pr=pill?pill.getBoundingClientRect():null;
          var x=document.getElementById('rk101ProfileX'); var xr=x?x.getBoundingClientRect():null;
          var sit=document.getElementById('rk907SitCard'); var st=sit?sit.querySelector('.rk907-sit-hd b'):null; var str=st?st.getBoundingClientRect():null;
          var sub=document.getElementById('rk907SitSub');
          var flow=document.getElementById('rk907SitFlow'); var tg=document.getElementById('rk907FlowToggle');
          var g=document.querySelector('#rkHubHubBody .rk910-guide'); var gl=document.getElementById('rk910GuideBody');
          var badge=document.getElementById('rk910AdmBadge');
          return {kids:kids, pill: pill? {txt:(pill.innerText||'').trim(), w:Math.round(pr.width), l:Math.round(pr.left), r:Math.round(pr.right), h:Math.round(pr.height), nowrap:getComputedStyle(pill).whiteSpace}:null, xr: xr? Math.round(xr.left):null,
            sitTitle: st? {txt:(st.innerText||'').trim(), h:Math.round(str.height), nowrap:getComputedStyle(st).whiteSpace}:null, sub: sub? (sub.innerText||'').trim():null,
            flowHidden: flow? flow.hidden:null, toggle: tg? (tg.innerText||'').replace(/\s+/g,' ').trim():null,
            guideListHidden: gl? gl.hidden:null, guideToggle: g? (g.querySelector('#rk910GuideToggle')||{}).innerText:null,
            badge: badge? badge.innerText:null, admZone: sit? sit.classList.contains('rk910-admzone'):null,
            dots: (function(){var d=document.querySelector('#rk101Tab .rk910-adots'); if(!d) return null; return Array.from(d.querySelectorAll('i')).map(function(i){return {cls:i.className, hidden:i.hidden};});})(),
            titleAdm: document.getElementById('rk101PfTitle').classList.contains('rk910-hasadm'),
            settings: !!document.getElementById('rk910Settings')
          };
        }""")
        exp_order_head = mi['kids'][:3]
        VV.check('412x915', '내 정보 헤더 — «내 정보 · 불편사항 알약 · ✕» (한 줄, 알약 잘림 0)', mi['pill'] and mi['pill']['txt'] == '불편사항' and mi['pill']['nowrap'] == 'nowrap' and mi['pill']['r'] <= mi['xr'] and mi['pill']['h'] >= 26, mi['pill'])
        VV.check('412x915', '내 정보 1번 «가입 · 내 차량 · 사업자 등록»', 'rk910-join' in exp_order_head[0], exp_order_head)
        VV.check('412x915', '내 정보 2번 «사용설명서» — 기본 접힘', 'rk910-guide' in exp_order_head[1] and mi['guideListHidden'] is True, (exp_order_head[1], mi['guideListHidden']))
        VV.check('412x915', '내 정보 3번 «연락처 · 내 기록»', 'rk910-contacts' in exp_order_head[2], exp_order_head)
        VV.check('412x915', '지금 돌아가는 상황 — 제목 한 줄(줄바꿈 0) · 우측 알약 «관리자 · 6건»', mi['sitTitle'] and mi['sitTitle']['txt'].endswith('지금 돌아가는 상황') and mi['sitTitle']['h'] <= 30 and mi['sitTitle']['nowrap'] == 'nowrap' and mi['sub'] == '관리자 · 6건', (mi['sitTitle'], mi['sub']))
        VV.check('412x915', '1~5 쉬운 설명 기본 접힘 · «▸ 출동 진행 순서 보기» 토글', mi['flowHidden'] is True and mi['toggle'] and '출동 진행 순서' in mi['toggle'], (mi['flowHidden'], mi['toggle']))
        VV.check('412x915', '관리자 영역 구분 배지·테두리 · 하단 «내 정보» 초록 점', mi['admZone'] and mi['badge'] and '관리자' in mi['badge'] and mi['dots'] and any(d['cls'].find('d-admin') >= 0 and not d['hidden'] for d in mi['dots']) and all(d['hidden'] for d in mi['dots'] if 'd-new' in d['cls']), (mi['badge'], mi['dots']))
        VV.check('412x915', '«화면 설정» 섹션(글씨·밝기·새로고침·날씨)', mi['settings'] is True, mi['settings'])
        VV.check('412x915', '내 정보 pageerror 0 · console.error 0', len(errs3) == 0, errs3[:4])
        pg3.screenshot(path=os.path.join(OUT, '06_myinfo_admin_fixed_412.png'))
        # 사용설명서 펼치기 → 핵심 4줄 + 전체 사용설명서 열기
        pg3.click('#rk910GuideToggle'); pg3.wait_for_timeout(500)
        gopen = pg3.evaluate("()=>{var l=document.getElementById('rk910GuideBody'), o=document.getElementById('rk910GuideOpen'); return {hidden:l.hidden, h:Math.round(l.getBoundingClientRect().height), openBtn: o? o.innerText.trim():null};}")
        VV.check('412x915', '사용설명서 펼침 → 핵심 4줄 + «전체 사용설명서 열기»', gopen['hidden'] is False and gopen['h'] > 80 and gopen['openBtn'] and '전체 사용설명서 열기' in gopen['openBtn'], gopen)
        pg3.screenshot(path=os.path.join(OUT, 'grid', 'myinfo_guide_open_412.png'))
        # 전체 사용설명서 열기 → guide 화면
        pg3.click('#rk910GuideOpen'); pg3.wait_for_timeout(900)
        gl = pg3.evaluate("()=>({guide: (window.__talk.guideIsOpen? window.__talk.guideIsOpen(): null), rko: document.documentElement.getAttribute('data-rko')})")
        VV.check('412x915', '«전체 사용설명서 열기» → 사용설명서 화면 열림', (gl['guide'] is True) or (gl['rko'] == 'guide'), gl)
        # 불편사항 알약 → 기존 피드백 시트
        pg3.evaluate("()=>{ try{ if (window.__talk.closeGuide) window.__talk.closeGuide(true); }catch(e){} try{ window.__talk.openView('home', {raw:''}); }catch(e){} }")
        pg3.wait_for_timeout(600)
        open_profile(pg3)
        pg3.wait_for_timeout(600)
        pg3.click('#rk910FbPill'); pg3.wait_for_timeout(900)
        fb = pg3.evaluate("()=>{var f=document.getElementById('talkFb'); return f? {on:f.classList.contains('is-on'), disp:getComputedStyle(f).display}:null;}")
        VV.check('412x915', '«불편사항» 알약 → 기존 피드백 화면 열림', fb and fb['on'] is True and fb['disp'] != 'none', fb)
        pg3.screenshot(path=os.path.join(OUT, 'grid', 'myinfo_feedback_412.png'))
        pg3.evaluate("()=>{ try{ window.__talk.closeFeedback && window.__talk.closeFeedback(true); }catch(e){} }")
        # 가입하기 7유형
        open_profile(pg3); pg3.wait_for_timeout(500)
        pg3.evaluate("()=>{var b=document.getElementById('rkHubOpenJoin'); if(b) b.click();}"); pg3.wait_for_timeout(800)
        jn = pg3.evaluate("()=>{var f=document.getElementById('rkHubFlow'); var t=document.querySelectorAll('#rkHubFlow [data-type]'); return {open: f && !f.hidden, n: t.length, lb: Array.from(t).map(function(x){return (x.innerText||'').replace(/\\s+/g,' ').trim().slice(0,10);})};}")
        VV.check('412x915', '가입하기 → 7가지 유형 전부(개인고객·차주/운전자·견인 업체·물류/법인·탁송·공업사/정비소·기타)', jn['open'] and jn['n'] == 7, jn)
        VV.check('412x915', '가입 흐름 pageerror 0 · console.error 0', len(errs3) == 0, errs3[:4])
        ctx3.close()

        # 고객 — 관리자 카드 0%
        errs4 = []
        ctx4, pg4 = mk_ctx(br, 412, 915, admin=False, errs=errs4)
        goto_home(pg4, BASE)
        pg4.wait_for_timeout(1500)
        open_profile(pg4); pg4.wait_for_timeout(1000)
        cu = pg4.evaluate(r"""()=>{
          var body=document.getElementById('rkHubHubBody');
          var sc=document.getElementById('rk907SitCard');
          return {sit: !!(sc && getComputedStyle(sc).display !== 'none'), sitInDom: !!sc, menu: !!document.getElementById('rk909AdminMenu'), admBadge: !!document.getElementById('rk910AdmBadge'),
            kids: Array.from(body.children).map(function(c){return c.id || (c.className||'').split(' ').slice(-1)[0];}),
            pill: !!document.getElementById('rk910FbPill'),
            dots: (function(){var d=document.querySelector('#rk101Tab .rk910-adots'); if(!d) return null; return Array.from(d.querySelectorAll('i')).filter(function(i){return !i.hidden;}).length;})(),
            titleAdm: document.getElementById('rk101PfTitle').classList.contains('rk910-hasadm')};
        }""")
        VV.check('412x915/customer', '일반 고객 내 정보 — 관리자 카드·관리자 점 0% · 불편사항 알약 유지', (cu['sit'] is False) and (cu['menu'] is False) and (cu['admBadge'] is False) and (cu['dots'] == 0) and cu['titleAdm'] is False and cu['pill'] is True, cu)
        VV.check('412x915/customer', '일반 고객 pageerror 0 · console.error 0', len(errs4) == 0, errs4[:4])
        pg4.screenshot(path=os.path.join(OUT, '07_myinfo_customer_412.png'))
        ctx4.close()

        # ── 다른 규격 360×700 · 1280×720 ──────────────────────────────────────
        print('\n== 6. 360x700 · 1280x720 ==', flush=True)
        for spec in ('360x700', '1280x720'):
            VW, VH = SPECS[spec]
            e = []
            cx, pgx = mk_ctx(br, VW, VH, admin=True, errs=e)
            goto_home(pgx, BASE)
            wait(pgx, "()=>{try{return window.__rk910 && window.__rk910.state().firstDone;}catch(e){return false;}}", 8)
            pgx.wait_for_timeout(700)
            hh = pgx.evaluate("()=>({vis:window.__talk.PF_VISIBLE_ORDER.slice(), active:window.__talk.PF_DECK_ORDER[window.__talk.state.pfIdx], app:getComputedStyle(document.getElementById('trAppbar')).display, f1:getComputedStyle(document.getElementById('rk99SplitFab')).display, f2:getComputedStyle(document.getElementById('rk99EntryFab')).display, sw:document.documentElement.scrollWidth, iw:innerWidth})")
            VV.check(spec, '홈 카드 6장 · 첫 카드 출동접수 · 상단 바 숨김 · 떠다니는 버튼 0 · 가로 넘침 0', len(hh['vis']) == 6 and hh['active'] == 'wipdispatch' and hh['app'] == 'none' and hh['f1'] == 'none' and hh['f2'] == 'none' and hh['sw'] <= hh['iw'] + 1, hh)
            pgx.screenshot(path=os.path.join(GRID, 'home_%s.png' % spec))
            pgx.wait_for_timeout(400)
            pgx.evaluate("()=>{ window.__talk.openView('youtube', {query:'유튜브에서 렉카연대 공식채널 틀어줘', raw:'렉카연대 공식채널'}); }")
            pgx.wait_for_timeout(3200)
            yy = pgx.evaluate(r"""()=>{var R=function(e){var r=e.getBoundingClientRect();return {t:Math.round(r.top),l:Math.round(r.left),w:Math.round(r.width),h:Math.round(r.height)};}; var f=document.getElementById('ytFrame'), w=document.getElementById('ytPlayerWrap'); var g=function(i){var e=document.getElementById(i); return e?getComputedStyle(e).display:null;}; var m=document.getElementById('rk848YtMode'); return {f:R(f), w:R(w), hyt:document.documentElement.getAttribute('data-rk848-yt'), back:g('rk848YtBack'), mode:m?getComputedStyle(m).display:null, sky:g('rk849Sky'), fab:g('rk99SplitFab')};}""")
            VV.check(spec, '유튜브 «전체» — 영상 꽉 채움 · 반반으로 0 · 날씨 0 · 분할 버튼 0', yy['hyt'] == 'full' and abs(yy['f']['h'] - yy['w']['h']) <= 4 and yy['back'] == 'none' and yy['mode'] != 'none' and yy['sky'] == 'none' and yy['fab'] == 'none', yy)
            pgx.screenshot(path=os.path.join(GRID, 'youtube_%s.png' % spec))
            pgx.evaluate("()=>{ window.__talk.openView('home', {raw:''}); }"); pgx.wait_for_timeout(500)
            open_profile(pgx); pgx.wait_for_timeout(1200)
            mm = pgx.evaluate(r"""()=>{var body=document.getElementById('rkHubHubBody'); var kids=Array.from(body.children).map(function(c){return c.id||(c.className||'').split(' ').slice(-1)[0];}); var pill=document.getElementById('rk910FbPill'); var st=document.querySelector('#rk907SitCard .rk907-sit-hd b'); var r=st?st.getBoundingClientRect():null; return {kids:kids.slice(0,3), pillW: pill?Math.round(pill.getBoundingClientRect().width):0, pillRight: pill?Math.round(pill.getBoundingClientRect().right):0, x: Math.round(document.getElementById('rk101ProfileX').getBoundingClientRect().left), titleH: r?Math.round(r.height):0, sw:document.documentElement.scrollWidth, iw:innerWidth};}""")
            VV.check(spec, '내 정보 — 가입→사용설명서→연락처 순서 · 불편사항 알약 한 줄 · 제목 한 줄 · 가로 넘침 0', ('rk910-join' in mm['kids'][0]) and ('rk910-guide' in mm['kids'][1]) and ('rk910-contacts' in mm['kids'][2]) and mm['pillRight'] <= mm['x'] and mm['titleH'] <= 34 and mm['sw'] <= mm['iw'] + 1, mm)
            pgx.screenshot(path=os.path.join(GRID, 'myinfo_%s.png' % spec))
            VV.check(spec, 'pageerror 0 · console.error 0', len(e) == 0, e[:4])
            cx.close()

        print('\n== 7. 지도 핀 — 가운데 빨간 라이브 불빛(.rk-v909-pin.svg) ==', flush=True)
        svg = open(os.path.join(HERE, 'assets', 'rk-v909-pin.svg'), encoding='utf-8').read()
        okp = ('#EF4444' in svg) and ('#E11D2E' in svg) and ('<animate' in svg) and ('fill="#ffffff"' in svg.replace('stroke="#ffffff"', ''))
        VV.check('pin', '기본 파란 핀 가운데 점 — 흰색 대신 빨간색(#EF4444~#E11D2E) 펄스 라이브 불빛', okp, svg[:60])
        VV.check('pin', '레키 아이콘·큰 링 없음 — 가운데 점 펄스만', 'rekki' not in svg.lower() and 'image' not in svg.lower(), '')

        okn, tot = VV.summary()
        json.dump({'pass': okn, 'total': tot, 'rows': VV.rows}, open(os.path.join(HERE, 'verify_result_v910.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print('\n========== v910 결과: %d / %d PASS ==========' % (okn, tot), flush=True)
        br.close()


if __name__ == '__main__':
    main()
