# -*- coding: utf-8 -*-
"""v914 마무리 보정(사장님 20:33 눈검수 5건) 로컬 검증
   규격: 412×915 · 360×700 · 1280×720
   미리보기 PNG: shots/v914_polish/
   사용: python3 verify_v914.py [worktree]
"""
import os, sys, json, time, threading, functools, http.server, socketserver, urllib.parse
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw

HERE = sys.argv[1] if len(sys.argv) > 1 else '/workspace/tmp/wt-v913-control-clean'
OUT = os.path.join(HERE, 'shots', 'v914_polish')
os.makedirs(OUT, exist_ok=True)
WORK = '/workspace/tmp/v914_local'
os.makedirs(WORK, exist_ok=True)
TILE_PATH = os.path.join(WORK, '_tile.png')
if not os.path.exists(TILE_PATH):
    im = Image.new('RGB', (256, 256), (232, 240, 250))
    d = ImageDraw.Draw(im)
    for x in range(0, 256, 64):
        d.rectangle([x + 4, 6, x + 58, 70], fill=(222, 233, 246))
    im.save(TILE_PATH, 'PNG')
TILE_BYTES = open(TILE_PATH, 'rb').read()

CORS_H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, X-Rekka-Key, X-Rekka-Admin', 'Access-Control-Max-Age': '600'}


def handle(route):
    req = route.request; url = req.url
    if url.startswith('http://127.0.0.1'):
        return route.continue_()
    if req.method == 'OPTIONS':
        return route.fulfill(status=204, headers=CORS_H, body='')
    if 'tile' in url or 'arcgisonline' in url or 'openstreetmap' in url:
        return route.fulfill(status=200, content_type='image/png', body=TILE_BYTES)
    try:
        if 'rekka-ai-proxy' in url or 'rekka-fleet' in url:
            p = urllib.parse.urlparse(url).path
            if p == '/api/partner/list':
                items = [
                    {'id': 'p1', 'name': '김기사', 'tel': '010-1111-2222', 'vehicle_no': '82가0001', 'kind': '윙바디', 'vclass': '5톤', 'is_driver': 1, 'addr': '경기도 시흥시 목감동'},
                    {'id': 'p2', 'name': '박기사', 'tel': '010-3333-4444', 'vehicle_no': '82가0002', 'kind': '크레인', 'vclass': '3톤', 'is_driver': 0, 'addr': '경기도 안산시 상록구 부곡동'},
                ]
                return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS_H,
                                     body=json.dumps({'ok': True, 'items': items}, ensure_ascii=False))
            if p == '/api/incident':
                items = [{'id': 'i1', 'title': '사고', 'road': '서해안고속도로', 'lat': 37.34, 'lng': 126.86, 'type': '사고', 'at': 1},
                         {'id': 'i2', 'title': '고장차량', 'road': '영동고속도로', 'lat': 37.30, 'lng': 127.02, 'type': '고장', 'at': 1}]
                return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS_H,
                                     body=json.dumps({'ok': True, 'items': items}, ensure_ascii=False))
            if p == '/api/dispatch/list':
                return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS_H,
                                     body=json.dumps({'ok': True, 'items': [], 'count': 0}, ensure_ascii=False))
            return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS_H,
                                 body=json.dumps({'ok': True, 'items': [], 'reply': 'ok', 'name': '목감동', 'gu': '시흥시', 'city': '경기도'}, ensure_ascii=False))
        return route.fulfill(status=200, content_type='application/json', headers=CORS_H, body='{"ok":true,"items":[]}')
    except Exception as e:
        return route.fulfill(status=500, headers=CORS_H, body=json.dumps({'ok': False, 'error': str(e)}))


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


class Srv(socketserver.ThreadingTCPServer):
    daemon_threads = True; allow_reuse_address = True

    def handle_error(self, *a): pass


srv = Srv(('127.0.0.1', 0), functools.partial(Q, directory=HERE)); PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{PORT}/talk.html?v=914verify'

UA_AND = 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required',
        '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream']


def init_script(admin=True, geo=True):
    adm = "localStorage.setItem('rk_admin_key_v1','4984');" if admin else "localStorage.removeItem('rk_admin_key_v1');"
    return ("try{localStorage.setItem('rk_prelaunch_ok','4984');localStorage.setItem('rk_intro_seen_v1','1');"
            + adm +
            "localStorage.removeItem('rk882_engine_v1');localStorage.removeItem('rk834_home_widgets_v1');"
            "localStorage.removeItem('rk_talk_favs_v1');localStorage.removeItem('rk101_profile_v1');"
            "localStorage.removeItem('rk853_profile_v1');localStorage.removeItem('rk_cust_car_v1');"
            "localStorage.removeItem('rk_pub_feed_v1');localStorage.setItem('rk866_alert_on_v1','0');}catch(e){}")


R = []


def check(name, ok, detail=''):
    R.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    print(('  ok   ' if ok else '  FAIL ') + name + ('' if ok else '  -> ' + str(detail)[:360]), flush=True)
    return ok


def mk(br, w, h, admin=True, mobile=None, errs=None):
    if mobile is None:
        mobile = w < 900
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if mobile else 1,
                         has_touch=mobile, is_mobile=mobile, user_agent=(UA_AND if mobile else None),
                         geolocation={'latitude': 37.3868, 'longitude': 126.8635},
                         permissions=['geolocation', 'camera', 'microphone'] if mobile else [],
                         locale='ko-KR', timezone_id='Asia/Seoul', color_scheme='light')
    ctx.add_init_script(init_script(admin))
    ctx.route('**/*', handle)
    pg = ctx.new_page()
    if errs is None:
        errs = []
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)[:300]))
    pg.on('console', lambda m: errs.append('console.error: ' + m.text[:260]) if m.type == 'error' else None)
    pg.goto(BASE, wait_until='load', timeout=90000)
    pg.wait_for_function("()=>!!window.__talk && !!window.__rk914 && !document.getElementById('rkBootCurtain')", timeout=90000)
    pg.wait_for_timeout(1200)
    return ctx, pg, errs


def shot(pg, name):
    p = os.path.join(OUT, name)
    pg.screenshot(path=p, timeout=30000)
    print('SHOT', p, flush=True)
    return p


def back(pg, wait=700):
    pg.evaluate("()=>{ try{ history.back(); }catch(e){} }")
    pg.wait_for_timeout(wait)


BOARD_STATE = r"""()=>{
  var root=document.getElementById('rkpb-root'); if(!root) return {none:true};
  var cs=function(el){return el?getComputedStyle(el):null;};
  var tab=function(txt){var b=root.querySelector('.rkpb-roles [data-role="'+txt+'"]'); return b? cs(b).display : null;};
  var chips=Array.from(root.querySelectorAll('.rkpb-bottom .rkpb-chip'));
  var vis=function(e){var r=e.getBoundingClientRect(); return r.width>0 && r.height>0 && cs(e).visibility!=='hidden';};
  var chipsVis=chips.filter(vis).length;
  var tools=Array.from(root.querySelectorAll('.rkpb-tools button')).filter(vis).map(function(b){return b.getAttribute('data-act');});
  var lg=Array.from(root.querySelectorAll('.rkpb-legend span')).filter(vis).map(function(s){return s.textContent.trim();});
  var pins=Array.from(root.querySelectorAll('.rkpb-pin')).map(function(p){return p.className;});
  var st=(root.querySelector('#rkpb-status')||{}).innerText||'';
  var mepin=root.querySelectorAll('.rkpb-mepin').length;
  var mevis=Array.from(root.querySelectorAll('.rkpb-mepin')).filter(function(e){return cs(e).display!=='none'&&cs(e).visibility!=='hidden';}).length;
  var pin=root.querySelector('.rkpb-pin');
  var pinRect=pin? pin.getBoundingClientRect():null;
  var stSpan=root.querySelector('#rkpb-status span');
  var title=root.querySelector('.rkpb-ttl b');
  var roleBtn=root.querySelector('.rkpb-roles button');
  var legend=root.querySelector('.rkpb-legend span');
  return { cls:root.className, off:window.__rk914.state().on, attr:document.documentElement.getAttribute('data-rk914-office')||'',
    admTab:tab('adm'), guestTab:tab('guest'), drvTab:tab('drv'),
    chipsTotal:chips.length, chipsVis:chipsVis, tools:tools,
    legend:lg, pins:pins, status:st.replace(/\s+/g,' ').trim(), mepin:mepin, mevis:mevis,
    role:window.RK_PUB.state().role, selPrv:window.RK_PUB.state().selPrv, provLayer:window.RK_PUB.state().provLayer,
    zoom:window.RK_PUB.state().zoom,
    titleFs: title? parseFloat(getComputedStyle(title).fontSize):0,
    roleFs: roleBtn? parseFloat(getComputedStyle(roleBtn).fontSize):0,
    statusFs: stSpan? parseFloat(getComputedStyle(stSpan).fontSize):0,
    legendFs: legend? parseFloat(getComputedStyle(legend).fontSize):0,
    pinW: pinRect? Math.round(pinRect.width):0,
    stack:(window.__talkRkStack? window.__talkRkStack().keys : []),
    sw:document.documentElement.scrollWidth, iw:innerWidth
  };
}"""

ROUTE_STATE = r"""()=>{
  var v=document.querySelector('.tr-view-route.is-on'); if(!v) return {none:true};
  var cs=function(el){return el?getComputedStyle(el):null;};
  var r=v.getBoundingClientRect(); var m=document.getElementById('routeMap'); var mr=m? m.getBoundingClientRect():null;
  var head=v.querySelector('.tr-view-head'); var bar=document.getElementById('rk847RouteBar'); var rb=document.getElementById('routeBar');
  var appbar=document.getElementById('trAppbar');
  var pins=Array.from(v.querySelectorAll('.tr-map-pin'));
  var pinsVis=pins.filter(function(p){return cs(p).display!=='none';}).length;
  var off=window.__rk914.state().on;
  return { off:off, attr:document.documentElement.getAttribute('data-rk914-office')||'',
    view:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)],
    map: mr? [Math.round(mr.left),Math.round(mr.top),Math.round(mr.width),Math.round(mr.height)]:null,
    appbarDisp: appbar? cs(appbar).display : null,
    headDisp: head? cs(head).display : null,
    barDisp: bar? cs(bar).display : null, rbDisp: rb? cs(rb).display : null,
    sumDisp: (document.getElementById('routeSum')||{}).style ? cs(document.getElementById('routeSum')).display : null,
    layerDisp: document.getElementById('rk827MapLayer')? cs(document.getElementById('rk827MapLayer')).display : null,
    pins: pins.length, pinsVis: pinsVis,
    vw: innerWidth, vh: innerHeight, sw: document.documentElement.scrollWidth };
}"""



HOME_JS = r"""()=>{
  var b=document.querySelector('.rk848-bar'); if(!b) return {none:true};
  var r=function(e){if(!e)return null;var x=e.getBoundingClientRect();return [Math.round(x.left),Math.round(x.top),Math.round(x.width),Math.round(x.height)];};
  var card=b.closest('.tr-pf-card');
  var wrap=document.getElementById('rk816sCallWrap');
  var tel=document.getElementById('rk848CellTel');
  var line=b.querySelector('.rk914-tel-line');
  var slog=document.querySelector('.rk848-bar .rk914-slogan');
  var all=document.getElementById('rk914HomeAll');
  var cells=Array.from(b.querySelectorAll('.rk848-cell'));
  var cs=function(e,p){return e?getComputedStyle(e)[p]:null;};
  var tw=0; if(slog){ try{ var rg=document.createRange(); rg.selectNodeContents(slog); tw=Math.round(rg.getBoundingClientRect().width*10)/10; }catch(eR){} }
  return { card:r(card), wrap:r(wrap), bar:r(b), tel:r(tel), line:r(line), slog:r(slog), all:r(all), allHidden: all?all.hidden:null,
    allDisp: all? cs(all,'display'):null, slogTW: tw, phone: !!b.querySelector('.rk848-phone'),
    lineTxt: line? line.textContent.replace(/\s+/g,' ').trim():'',
    lineFS: line? parseFloat(getComputedStyle(line).fontSize):0,
    n:cells.length, ids:cells.map(function(c){return c.id;}),
    telTxt: tel? tel.textContent.replace(/\s+/g,' ').trim():'', telHref: tel? tel.getAttribute('href'):'',
    slogTxt: slog? slog.textContent.replace(/\s+/g,' ').trim():'',
    slogFS: slog? parseFloat(getComputedStyle(slog).fontSize):0,
    slogSW: slog? slog.scrollWidth:0, slogCW: slog? slog.clientWidth:0, slogH: slog? Math.round(slog.getBoundingClientRect().height):0,
    barH: Math.round(b.getBoundingClientRect().height), barOv: cs(b,'overflow'),
    lbB: (function(){var e=card? card.querySelector('.tr-pf-lb b'):null; if(!e) return null; var x=e.getBoundingClientRect(); return [Math.round(x.top),Math.round(x.bottom)];})(),
    vw: innerWidth, vh: innerHeight, sw: document.documentElement.scrollWidth };
}"""

STEP_JS = r"""()=>{
  var r=function(e){if(!e)return null;var x=e.getBoundingClientRect();return [Math.round(x.left),Math.round(x.top),Math.round(x.width),Math.round(x.height)];};
  var all=document.getElementById('rk914HomeAll');
  var gn=document.getElementById('gnPin'); var img=gn? gn.querySelector('img'):null;
  var before=gn? getComputedStyle(gn,'::before'):null;
  var btns=Array.from(document.querySelectorAll('#rk67SymGrid button[data-rk67sym]')).map(function(b){
    var im=b.querySelector('i img');
    return {sym:b.getAttribute('data-rk67sym'), lb:(b.querySelector('b')||{}).textContent, src: im? im.getAttribute('src'):'', nat: im? im.naturalWidth:0};
  });
  var atTopRight=document.elementsFromPoint(innerWidth-40, 16).some(function(e){return e.id==='rk914HomeAll';});
  var modes=document.getElementById('rk67Modes');
  return {
    allHidden: all? all.hidden : null, allDisp: all? getComputedStyle(all).display : null, allRect: r(all), atTopRight: atTopRight,
    pinSrc: img? img.getAttribute('src') : '', pinRect: r(gn), pinImgNat: img? img.naturalWidth : 0,
    pinBeforeColor: before? before.borderTopColor : '', pinBeforeAnim: before? before.animationName : '', pinBeforeW: before? before.width : '',
    sym: btns, stage: window.__rk67.state().stage, nmodes: modes? modes.querySelectorAll('button').length : 0,
    vw: innerWidth, vh: innerHeight, sw: document.documentElement.scrollWidth };
}"""


def run_home(br, W, Hh, label, fname):
    print('\n== %s 홈 (보정) ==' % label, flush=True)
    errs = []
    ctx, pg, errs = mk(br, W, Hh, admin=True, errs=errs)
    pg.wait_for_timeout(1800)
    h = pg.evaluate(HOME_JS)
    if h.get('none'):
        check(label + ' 홈 출동접수 카드 바 존재', False, h)
    else:
        check(label + ' 홈: «24시 접수» 없음 · 전화 셀 1개만', h['n'] == 1 and h['ids'] == ['rk848CellTel'], (h['n'], h['ids']))
        check(label + ' 홈: «렉카연대 1599-4984» · tel:15994984', '렉카연대 1599-4984' in h['telTxt'] and h['telHref'] == 'tel:15994984', (h['telTxt'], h['telHref']))
        # ② 전화 박스 잘림 0 — 박스가 카드 안에 다 들어오고, 바 높이가 박스+여백보다 크다
        ok_clip = (h['tel'] and h['card'] and h['bar']
                   and h['tel'][1] >= h['card'][1] and (h['tel'][1] + h['tel'][3]) <= (h['card'][1] + h['card'][3])
                   and h['bar'][3] >= h['tel'][3] + 10 and h['barOv'] != 'hidden')
        check(label + ' 홈: «렉카연대 1599-4984» 박스 잘림 0 (카드 안에 온전히 · 바 높이 > 박스+여백 · overflow visible)',
              bool(ok_clip), (h.get('tel'), h.get('bar'), h.get('card'), h.get('barOv')))
        # #238023: 전화기 아이콘 삭제 · 박스 안 2줄(«렉카연대 1599-4984» 18px 굵게 + 슬로건 10.5~11.5px 한 줄)
        check(label + ' 홈: 전화기 아이콘 삭제(글씨만) · 1줄 = «렉카연대 1599-4984» (18px+)',
              h['phone'] is False and h['lineTxt'] == '렉카연대 1599-4984' and h.get('lineFS', 0) >= 17.5, (h.get('phone'), h.get('lineTxt'), h.get('lineFS')))
        want = '미래를 보다, 현실을 산다. 편리함을 내 손에.'
        ok_slod = (h['slogTxt'] == want and h['slogTW'] > 0 and h['slog'][0] >= h['tel'][0] and (h['slog'][0] + h['slog'][2]) <= (h['tel'][0] + h['tel'][2]) and h['slogH'] <= 20 and 10.4 <= h['slogFS'] <= 11.6)
        check(label + ' 홈: 공식 슬로건 박스 안 2번째 줄 한 줄(«%s») · 10.5~11.5px · 안 접힘' % want, bool(ok_slod), (h.get('slogTxt'), h.get('slogFS'), h.get('slogTW'), h.get('slog'), h.get('tel'), h.get('slogH')))
        # 슬로건이 박스 안에서 1줄 바로 아래(간격 0~8px) · 박스 밖 별도 줄 없음
        ok_below = (h['slog'] and h['line'] and 0 <= h['slog'][1] - (h['line'][1] + h['line'][3]) <= 10 and (h['slog'][1] + h['slog'][3]) <= (h['tel'][1] + h['tel'][3]))
        check(label + ' 홈: 슬로건이 박스 안에서 «렉카연대» 줄 바로 아래 · 박스 밖 별도 줄 없음', bool(ok_below), (h.get('tel'), h.get('line'), h.get('slog')))
        # ① «≡ 전체» 카드에 안 닿음 + 오른쪽 위
        gap = (h['card'][1] - (h['all'][1] + h['all'][3])) if (h.get('all') and h.get('card')) else -99
        check(label + ' 홈: «≡ 전체»가 출동접수 카드 위 모서리에 안 닿음(세로 여백 ≥ 3px)', h['allHidden'] is False and gap >= 3, (gap, h.get('all'), h.get('card')))
        check(label + ' 홈: «≡ 전체» 오른쪽 위 고정 (right ≥ vw-20 · top ≤ 20)',
              h['all'][0] + h['all'][2] >= h['vw'] - 20 and h['all'][1] <= 20, h.get('all'))
        check(label + ' 홈: 가로 넘침 0', h['sw'] <= h['vw'] + 1, (h['sw'], h['vw']))
        shot(pg, fname)
    check(label + ' 홈 pageerror 0 · console.error 0', len(errs) == 0, errs[:4])
    ctx.close()


def open_wip(pg):
    pg.evaluate("()=>{ try{ localStorage.removeItem('rk101_profile_v1'); localStorage.removeItem('rk853_profile_v1'); localStorage.removeItem('rk_cust_car_v1'); }catch(e){} }")
    pg.evaluate("()=>{ try{ window.__rk867.openWip(); }catch(e){ window.__wipErr=String(e); } }")
    pg.wait_for_function("()=>{const s=window.__rk67.state(); return s.open && s.stage===0;}", timeout=9000)
    pg.wait_for_timeout(900)


def check_step_common(label, s, tag):
    check(label + ' %s: «≡ 전체» 숨김 (hidden · display none · 오른쪽 위 요소 목록에 없음)' % tag,
          s['allHidden'] is True and s['allDisp'] == 'none' and s['atTopRight'] is False, (s.get('allHidden'), s.get('allDisp'), s.get('atTopRight'), s.get('allRect')))
    check(label + ' %s: 지도 중앙 핀 = 빨간 핀 SVG(rk-v914-pin-red.svg) · 로드됨' % tag,
          'rk-v914-pin-red.svg' in s['pinSrc'] and s['pinImgNat'] > 0, (s.get('pinSrc'), s.get('pinImgNat')))
    # #238015 — 핀 몸체는 빨간색 · 머리 중앙 라이브 불빛·파장 링만 녹색(rgb(34, 197, 94))
    check(label + ' %s: 핀 라이브 빛 링 = 녹색(rgb(34, 197, 94)) · rk914PinLive 애니메이션' % tag,
          '34, 197, 94' in s['pinBeforeColor'] and s['pinBeforeAnim'] == 'rk914PinLive', (s.get('pinBeforeColor'), s.get('pinBeforeAnim'), s.get('pinBeforeW')))
    check(label + ' %s: 가로 넘침 0' % tag, s['sw'] <= s['vw'] + 1, (s['sw'], s['vw']))


def run_step1(br, W, Hh, label, fname):
    print('\n== %s 접수 1단계 ==' % label, flush=True)
    errs = []
    ctx, pg, errs = mk(br, W, Hh, admin=True, errs=errs)
    pg.wait_for_timeout(1200)
    open_wip(pg)
    s = pg.evaluate(STEP_JS)
    check_step_common(label, s, '접수1단계')
    bycode = {x['sym']: x for x in s['sym']}
    gunan = bycode.get('구난', {}); jeongbi = bycode.get('정비', {})
    check(label + ' 접수1단계: «전복·구난» 아이콘 = 배경 없는 레키 인양(rekki_crane_lift.webp · 로드됨)',
          'rekki_crane_lift.webp' in gunan.get('src', '') and gunan.get('nat', 0) > 0, gunan)
    check(label + ' 접수1단계: «고장·정비» 아이콘 = 배경 없는 레키 렌치(rekki_wrench_hero.webp · 로드됨)',
          'rekki_wrench_hero.webp' in jeongbi.get('src', '') and jeongbi.get('nat', 0) > 0, jeongbi)
    check(label + ' 접수1단계: 증상 9칸 그대로', len(s['sym']) == 9, len(s['sym']))
    check(label + ' 접수1단계: 핀 위치가 화면 안 (top ≥ 0 · bottom ≤ 카드 위)', s['pinRect'] and s['pinRect'][1] >= 0 and s['pinRect'][1] + s['pinRect'][3] <= Hh * 0.30 + 2, s.get('pinRect'))
    shot(pg, fname)
    check(label + ' 접수1단계 pageerror 0 · console.error 0', len(errs) == 0, errs[:4])
    return ctx, pg, errs


def run_step2(br, W, Hh, label, fname):
    print('\n== %s 접수 2단계 ==' % label, flush=True)
    errs = []
    ctx, pg, errs = mk(br, W, Hh, admin=True, errs=errs)
    pg.wait_for_timeout(1200)
    open_wip(pg)
    pg.evaluate("""()=>{ var b=document.querySelector('#rk67SymGrid button[data-rk67sym="빵구"]'); if(b) b.click(); }""")
    pg.wait_for_timeout(900)
    s = pg.evaluate(STEP_JS)
    check_step_common(label, s, '접수2단계')
    check(label + ' 접수2단계: 4버튼(등록 고객·비회원·개인·전화 상담)', s['nmodes'] == 4, s.get('nmodes'))
    shot(pg, fname)
    check(label + ' 접수2단계 pageerror 0 · console.error 0', len(errs) == 0, errs[:4])
    ctx.close()


def run_toggle(br, W, Hh, label):
    """홈 «≡ 전체» — 눌러서 전체 메뉴 열림 · 오버레이 열린 동안 숨김 · 닫으면 다시 보임"""
    print('\n== %s «≡ 전체» 동작/숨김 토글 ==' % label, flush=True)
    errs = []
    ctx, pg, errs = mk(br, W, Hh, admin=True, errs=errs)
    pg.wait_for_timeout(1600)
    js = r"""()=>{ var b=document.getElementById('rk914HomeAll');
      return { hidden:b?b.hidden:null, rect:b? (function(){var r=b.getBoundingClientRect(); return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)];})():null,
        allOpen: !!(window.__rk823 && window.__rk823.allState && window.__rk823.allState().open),
        wip: window.__rk67? window.__rk67.state().open : null }; }"""
    s0 = pg.evaluate(js)
    pg.click('#rk914HomeAll')
    pg.wait_for_timeout(900)
    s1 = pg.evaluate(js)
    check(label + ' «≡ 전체» 탭 → 전체 메뉴(#rk823All) 열림 (접수 창 가로채기 0)', s1['allOpen'] is True and s1['wip'] is False, s1)
    check(label + ' 전체 메뉴 열린 동안 «≡ 전체» 숨김', s1['hidden'] is True and (s1['rect'] or [0, 0, 0, 0])[2] == 0, s1)
    pg.evaluate("()=>{ try{ window.__rk823.closeAll(false); }catch(e){} }")
    pg.wait_for_timeout(900)
    s2 = pg.evaluate(js)
    check(label + ' 전체 메뉴 닫으면 «≡ 전체» 다시 보임', s2['hidden'] is False and (s2['rect'] or [0, 0, 0, 0])[2] > 0, s2)
    pg.evaluate("()=>{ try{ window.__rk867.openWip(); }catch(e){} }")
    pg.wait_for_function("()=>{const s=window.__rk67.state(); return s.open && s.stage===0;}", timeout=9000)
    pg.wait_for_timeout(700)
    s3 = pg.evaluate(js)
    check(label + ' 접수 창(#rk67) 열리면 «≡ 전체» 숨김', s3['hidden'] is True and (s3['rect'] or [0, 0, 0, 0])[2] == 0, s3)
    pg.evaluate("()=>{ try{ window.__rk67.close(); }catch(e){} }")
    pg.wait_for_timeout(900)
    s4 = pg.evaluate(js)
    check(label + ' 접수 창 닫으면 «≡ 전체» 다시 보임', s4['hidden'] is False and (s4['rect'] or [0, 0, 0, 0])[2] > 0, s4)
    check(label + ' 토글 pageerror 0 · console.error 0', len(errs) == 0, errs[:4])
    ctx.close()


def main():
    with sync_playwright() as p:
        br = p.chromium.launch(args=ARGS)
        run_home(br, 412, 915, '412x915', '01_home_412.png')
        run_home(br, 360, 700, '360x700', '02_home_360.png')
        run_home(br, 1280, 720, '1280x720', '06_home_1280.png')
        c, pg, e = run_step1(br, 412, 915, '412x915', '03_step1_412.png'); c.close()
        c, pg, e = run_step1(br, 360, 700, '360x700', '04_step1_360.png'); c.close()
        run_step2(br, 412, 915, '412x915', '05_step2_412.png')
        run_toggle(br, 412, 915, '412x915')
        br.close()
    ok = sum(1 for r in R if r['ok'])
    print('\n== RESULT %d / %d PASS ==' % (ok, len(R)))
    json.dump({'pass': ok, 'total': len(R), 'rows': R}, open(os.path.join(OUT, 'result_v914_polish.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    for r in R:
        if not r['ok']:
            print('FAIL:', r['name'], '->', r['detail'])


main()
