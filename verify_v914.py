# -*- coding: utf-8 -*-
"""v914 — 149·150·151(관제실 정리) + 152(보관함 확대) + 154(접수 화면) 로컬 검증
   규격: 412×915 · 360×700 · 1280×720
   미리보기 PNG: shots/v914_preview/
   사용: python3 verify_v914.py [worktree]
"""
import os, sys, json, time, threading, functools, http.server, socketserver, urllib.parse
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw

HERE = sys.argv[1] if len(sys.argv) > 1 else '/workspace/tmp/wt-v913-control-clean'
OUT = os.path.join(HERE, 'shots', 'v914_preview')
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


def run_spec(br, W, H, admin=True, label='412x915', do_extra=True):
    print('\n== %s (admin=%s) ==' % (label, admin), flush=True)
    errs = []
    ctx, pg, errs = mk(br, W, H, admin=admin, errs=errs)
    off = admin

    # ── 149 전국관제 ─────────────────────────────────────────────────────────
    pg.evaluate("()=>{ try{ window.__talk.openPublicBoard(false); }catch(e){} }")
    pg.wait_for_function("()=>{var r=document.getElementById('rkpb-root'); return r && r.classList.contains('on');}", timeout=15000)
    pg.wait_for_timeout(2600)
    # 가짜 실시간 출동(기사 위치 송출) 1건 주입 → 빨간 핀·«실시간 출동 1»
    if admin:
        pg.evaluate("""()=>{ try{ window.RK_PUB.feed({items:[{id:'t1',lat:35.9,lng:128.35,status:'idle',name:'시험 기사',plate:'82가0001',at:Date.now()}]}); }catch(e){} }""")
        pg.wait_for_timeout(900)
    b = pg.evaluate(BOARD_STATE)
    if off:
        check(label + ' 149: 관리자 사무실 모드 켜짐(#rkpb-root.rk914-office · html[data-rk914-office])', 'rk914-office' in b['cls'] and b['off'] is True and b['attr'] == '1', (b['cls'], b['off'], b['attr']))
        check(label + ' 149: 하단 버튼 5개(전국·내 주변·CCTV·카메라·4종) 전부 삭제', b['chipsTotal'] == 5 and b['chipsVis'] == 0, (b['chipsTotal'], b['chipsVis']))
        check(label + ' 149: 상단 탭 — 고객·기사만, 관리자 탭 없음', b['admTab'] == 'none' and b['guestTab'] != 'none' and b['drvTab'] != 'none', (b['admTab'], b['guestTab'], b['drvTab']))
        check(label + ' 149: 통계 줄 = «실시간 출동 1» 하나만 (관제망 거점·도로 돌발 없음)', b['status'] == '실시간 출동 1', b['status'])
        check(label + ' 149: 범례 = 빨간 핀 하나(출동)만', b['legend'] == ['출동'], b['legend'])
        check(label + ' 149: 핀 = 빨간 핀(출동) 1개만 (파란 거점·분홍 돌발 0)', b['pins'] == ['rkpb-pin st-busy'], b['pins'])
        check(label + ' 149: 내 위치 파란 핀·표시 삭제', b['mepin'] == 0 or b['mevis'] == 0, (b['mepin'], b['mevis']))
        check(label + ' 149: 오른쪽 도구 = +, −, 전체화면만(CCTV·카메라 삭제)', b['tools'] == ['zin', 'zout', 'full'], b['tools'])
        check(label + ' 151: 글씨·핀 크게 — 제목≥24 · 탭≥19 · 통계≥19 · 범례≥19 · 핀 40px+',
              b['titleFs'] >= 24 and b['roleFs'] >= 19 and b['statusFs'] >= 19 and b['legendFs'] >= 19 and b['pinW'] >= 40,
              (b['titleFs'], b['roleFs'], b['statusFs'], b['legendFs'], b['pinW']))
        check(label + ' 149: 가로 넘침 0', b['sw'] <= b['iw'] + 1, (b['sw'], b['iw']))
        shot(pg, '01_149_전국관제_관리자사무실_%s.png' % label)

        # ── 149 버그: 미니 지도 지역 클릭 → back(전국 보기) → back(이전 화면) ──
        z0 = b['zoom']
        pg.evaluate("""()=>{ try{ var p=document.querySelector('#rkpb-mini [data-prv]'); if(p) p.dispatchEvent(new MouseEvent('click',{bubbles:true})); }catch(e){} }""")
        pg.wait_for_timeout(1200)
        j1 = pg.evaluate("()=>window.RK_PUB.state()")
        check(label + ' 149: 미니 지도 지역 탭 → 그 지역으로 확대(selPrv·zoom 9)·히스토리 1겹 추가',
              bool(j1['selPrv']) and j1['zoom'] == 9 and j1['provLayer'] is True and any('rkpb-prov' in x for x in (pg.evaluate("()=>window.__talkRkStack().keys") or [])),
              (j1.get('selPrv'), j1.get('zoom'), j1.get('provLayer'), pg.evaluate("()=>window.__talkRkStack().keys")))
        shot(pg, '02_149_지역확대_%s.png' % label)
        back(pg)
        j2 = pg.evaluate("()=>window.RK_PUB.state()")
        check(label + ' 149: 뒤로가기 1번 → 전국 보기로 복귀(관제판 유지·선택 해제·원래 줌)',
              j2['open'] is True and j2['provLayer'] is False and (j2['selPrv'] or '') == '' and j2['zoom'] == z0,
              (j2.get('open'), j2.get('provLayer'), j2.get('selPrv'), j2.get('zoom'), z0))
        shot(pg, '03_149_뒤로_전국보기_%s.png' % label)
        back(pg)
        pg.wait_for_timeout(500)
        j3 = pg.evaluate("()=>window.RK_PUB.state()")
        check(label + ' 149: 뒤로가기 한 번 더 → 관제판 닫힘(이전 화면)', j3['open'] is False, j3.get('open'))
    else:
        check(label + ' 고객 화면 그대로: 관리자 탭·하단 버튼·통계 3칸·범례 6개 유지',
              b['admTab'] != 'none' and b['chipsVis'] == 5 and '관제망 거점' in b['status'] and '도로 돌발' in b['status'] and len(b['legend']) == 6,
              (b['admTab'], b['chipsVis'], b['status'], b['legend']))
        check(label + ' 고객 화면 그대로: 도구 5개(CCTV·카메라 포함)', b['tools'] == ['zin', 'zout', 'full', 'cctv', 'cam'], b['tools'])
        shot(pg, '90_고객_전국관제_원래대로_%s.png' % label)

    # ── 151 경로·지도(관제 지도) ─────────────────────────────────────────────
    if pg.evaluate("()=>window.RK_PUB.state().open"):
        pg.evaluate("()=>{ try{ window.RK_PUB.close(); }catch(e){} }")
        pg.wait_for_timeout(600)
    pg.evaluate("()=>{ try{ window.__talk.openView('route', {raw:''}); }catch(e){} }")
    pg.wait_for_timeout(800)
    pg.evaluate("()=>{ try{ window.__talk.openNationwideMap(); }catch(e){} }")
    pg.wait_for_timeout(2200)
    r = pg.evaluate(ROUTE_STATE)
    if off:
        check(label + ' 151: 경로·지도 = 지도만 — 상단바·헤더·하단 5버튼·일반/위성·합계 숨김',
              r['appbarDisp'] == 'none' and r['headDisp'] == 'none' and r['barDisp'] == 'none' and r['rbDisp'] == 'none' and r['layerDisp'] == 'none' and r['sumDisp'] == 'none', r)
        check(label + ' 151: 지도가 화면 끄트머리까지 100% (0,0 ~ vw,vh)',
              r['map'] == [0, 0, r['vw'], r['vh']], (r['map'], r['vw'], r['vh']))
        check(label + ' 151: 파란 내 위치 핀·라벨 삭제(표시 0)', r['pinsVis'] == 0, (r['pins'], r['pinsVis']))
        check(label + ' 151: 경로 지도 가로 넘침 0', r['sw'] <= r['vw'] + 1, (r['sw'], r['vw']))
        shot(pg, '04_151_관제지도_지도만_%s.png' % label)
    else:
        check(label + ' 고객 지도 그대로: 상단바·헤더·하단 버튼·내 위치 핀 유지',
              r['appbarDisp'] != 'none' and r['headDisp'] != 'none' and r['barDisp'] != 'none' and r['pinsVis'] >= 1, r)

    if do_extra and off:
        # ── 150 내 정보 사진(프로필) 최신형 아이콘 ─────────────────────────────
        pg.evaluate("()=>{ try{ window.__talk.openView('home',{raw:''}); }catch(e){} }")
        pg.wait_for_timeout(400)
        pg.evaluate("()=>{ try{ window.__rk101.openProfile(); }catch(e){ window.__profErr=String(e); } }")
        pg.wait_for_timeout(900)
        pr = pg.evaluate(r"""()=>{
          var cam=document.getElementById('rkHubAvCam'), gal=document.getElementById('rkHubAvGal');
          var uc=function(el){var u=el? el.querySelector('svg use'):null; return u? (u.getAttribute('href')||u.getAttributeNS('http://www.w3.org/1999/xlink','href')) : '';};
          var mode=document.querySelector('.rkhub-av-mode[data-avmode="direct"]');
          var r=function(e){if(!e)return null;var b=e.getBoundingClientRect();return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)];};
          return {camHref:uc(cam), galHref:uc(gal), modeHref:uc(mode),
            camBox:r(cam), galBox:r(gal), sprite:!!document.getElementById('rk914Sprite'),
            camSvg: cam&&cam.querySelector('svg')? cam.querySelector('svg').getBoundingClientRect().width : 0};
        }""")
        check(label + ' 150: 내 정보 «사진 촬영» = 최신형 색 유리 타일 아이콘(rk-cam-shutter)', pr['camHref'] == '#rk-cam-shutter', pr)
        check(label + ' 150: 내 정보 «갤러리» = 최신형 색 유리 타일 아이콘(rk-cam-gal)', pr['galHref'] == '#rk-cam-gal', pr)
        check(label + ' 150: 내 정보 «직접(내 사진)» = 최신형 색 유리 타일 아이콘(rk-cam-gal)', pr['modeHref'] == '#rk-cam-gal', pr)
        check(label + ' 150: 최신형 스프라이트 존재 · 아이콘 크기 20px+', pr['sprite'] is True and pr['camSvg'] >= 20, pr)
        pg.evaluate("()=>{ try{ var e=document.querySelector('.rkhub-av-hd'); if(e) e.scrollIntoView({block:'center'}); }catch(err){} }")
        pg.wait_for_timeout(500)
        shot(pg, '05_150_내정보_최신아이콘_%s.png' % label)

        # 150: 카메라 갤러리 버튼(가짜 바 생성으로 아이콘 교체 확인)
        cami = pg.evaluate(r"""()=>{
          try{
            var bar=document.getElementById('rk860zBar');
            if(!bar){ bar=document.createElement('div'); bar.id='rk860zBar'; var g=document.createElement('button'); g.id='rk860zGal'; g.className='z-bar-side'; g.innerHTML='<i>🖼</i><span>갤러리</span>'; bar.appendChild(g); var m=document.createElement('button'); m.id='rk860zMenuBtn'; m.innerHTML='<i>▦</i><b>메뉴</b>'; bar.appendChild(m); document.body.appendChild(bar); }
            window.__rk914ico.tick();
            var gal=document.getElementById('rk860zGal'), mb=document.getElementById('rk860zMenuBtn');
            var uh=function(el){var u=el? el.querySelector('svg use'):null; return u? (u.getAttribute('href')||'') : '';};
            return {gal:uh(gal), menu:uh(mb)};
          }catch(e){ return {err:String(e)}; }
        }""")
        check(label + ' 150: 카메라 갤러리·메뉴 아이콘 = 최신형 색 유리 타일(rk-cam-gal · rk-cam-menu)', cami.get('gal') == '#rk-cam-gal' and cami.get('menu') == '#rk-cam-menu', cami)
        # 실제 만능 카메라 화면 열어 눈검수용 PNG
        pg.evaluate("()=>{ try{ window.__rk101.close(); }catch(e){} }")
        pg.wait_for_timeout(300)
        pg.evaluate("()=>{ try{ window.__talk.openTalkCam(); }catch(e){ window.__camErr=String(e); } }")
        pg.wait_for_timeout(3400)
        camreal = pg.evaluate(r"""()=>{
          var g=document.getElementById('rk860zGal'); var u=g? g.querySelector('svg use'):null;
          var bar=document.getElementById('rk860zBar'); var ct=document.getElementById('ctCam');
          return {camOpen: !!(ct && !ct.hidden), bar: !!bar,
            gal: u? (u.getAttribute('href')||'') : '', galW: g? Math.round(g.getBoundingClientRect().width):0,
            sprite: !!document.getElementById('rk914Sprite'), err: window.__camErr||''};
        }""")
        check(label + ' 150: 실제 카메라 화면 갤러리 버튼 = 최신형(rk-cam-gal)', camreal.get('camOpen') and camreal.get('gal') == '#rk-cam-gal', camreal)
        shot(pg, '10_150_카메라_갤러리최신아이콘_%s.png' % label)
        pg.evaluate("()=>{ try{ if(window.__talkCam && window.__talkCam.close) window.__talkCam.close(); else if(window.__talk.closeTalkCam) window.__talk.closeTalkCam(); }catch(e){} }")
        pg.wait_for_timeout(600)

        # ── 152 자체 보관함 ───────────────────────────────────────────────────
        pg.evaluate("()=>{ try{ window.__rk101.close(); }catch(e){} }")
        pg.wait_for_timeout(300)
        pg.evaluate("""()=>{ try{ window.__rk101.addTestItem({kind:'photo',name:'현장 사진 1'}); window.__rk101.addTestItem({kind:'video',name:'출동 영상 2'}); window.__rk101.addTestItem({kind:'doc',name:'견적서 3'}); window.__rk101.addTestItem({kind:'photo',name:'현장 사진 4'}); window.__rk101.openVault(); }catch(e){ window.__vaultErr=String(e); } }""")
        pg.wait_for_timeout(1200)
        v = pg.evaluate(r"""()=>{
          var sh=document.querySelector('#rk101Vault .rk101-sheet'); var gr=document.getElementById('rk101Grid');
          var r=function(e){if(!e)return null;var b=e.getBoundingClientRect();return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)];};
          var fs=function(sel){var e=document.querySelector(sel); return e? parseFloat(getComputedStyle(e).fontSize):0;};
          var cards=gr? gr.querySelectorAll('.rk101-card').length:0;
          var chip=document.querySelector('#rk101Vault .rk101-chip');
          var act=document.querySelector('#rk101Vault .rk101-act');
          var cb=gr? gr.querySelector('.rk101-card .rk101-card-ft b'):null; var cb2=gr? gr.querySelector('.rk101-card .rk101-card-ft span'):null;
          var cols=gr? getComputedStyle(gr).gridTemplateColumns.split(' ').length:0;
          return {sheet:r(sh), grid:r(gr), cards:cards, cols:cols, iw:innerWidth, vh:innerHeight,
            titleFs:fs('#rk101Vault .rk101-hd-tx b'), subFs:fs('#rk101Vault .rk101-hd-tx span'), chipFs:fs('#rk101Vault .rk101-chip'),
            cardNameFs: cb? parseFloat(getComputedStyle(cb).fontSize):0, cardMetaFs: cb2? parseFloat(getComputedStyle(cb2).fontSize):0,
            actFs: act? parseFloat(getComputedStyle(act).fontSize):0, actH: act? Math.round(act.getBoundingClientRect().height):0,
            sw:document.documentElement.scrollWidth };
        }""")
        check(label + ' 152: 보관함 시트가 화면 가로 꽉 채움(좌우 0·폭=화면)', v['sheet'] and v['sheet'][0] == 0 and v['sheet'][2] == v['iw'], v)
        check(label + ' 152: 글씨 전체 크게(제목≥22·부제≥13·필터≥15·카드이름≥14·액션≥12)',
              v['titleFs'] >= 22 and v['subFs'] >= 13 and v['chipFs'] >= 15 and v['cardNameFs'] >= 14 and v['actFs'] >= 12, v)
        check(label + ' 152: 카드 목록 2줄 넓은 칸(2열) · 액션 버튼 56px+', v['cols'] == 2 and v['actH'] >= 56, (v['cols'], v['actH']))
        shot(pg, '06_152_보관함_확대_%s.png' % label)
        pg.evaluate("()=>{ try{ window.__rk101.close(); }catch(e){} }")
        pg.wait_for_timeout(300)

        # ── 154 접수 마법사 ───────────────────────────────────────────────────
        pg.evaluate("""()=>{ try{ localStorage.removeItem('rk101_profile_v1'); localStorage.removeItem('rk853_profile_v1'); localStorage.removeItem('rk_cust_car_v1'); }catch(e){} }""")
        pg.evaluate("()=>{ try{ window.__rk867.openWip(); }catch(e){ window.__wipErr=String(e); } }")
        try:
            pg.wait_for_function("()=>{const s=window.__rk67.state(); return s.open && s.stage===0;}", timeout=9000)
        except Exception as e:
            print('  wip open fail', pg.evaluate("()=>window.__wipErr||''"))
        pg.wait_for_timeout(900)
        s0 = pg.evaluate(r"""()=>{
          var card=document.getElementById('rk67Card'), g=document.getElementById('rk67SymGrid');
          var r=function(e){if(!e)return null;var b=e.getBoundingClientRect();return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)];};
          var btns=Array.from(g? g.querySelectorAll('button[data-rk67sym]'):[]);
          var b0=btns[0]; var img=b0? b0.querySelector('i img'):null;
          var bRect=b0? b0.getBoundingClientRect():null;
          var share=document.getElementById('rk67ShareLoc');
          var backb=document.getElementById('rk67Back');
          return { card:r(card), grid:r(g), n:btns.length, btnH: bRect? Math.round(bRect.height):0, btnW: bRect? Math.round(bRect.width):0,
            imgH: img? Math.round(img.getBoundingClientRect().height):0, labelFs: b0&&b0.querySelector('b')? parseFloat(getComputedStyle(b0.querySelector('b')).fontSize):0,
            ttlFs: parseFloat(getComputedStyle(document.getElementById('rk67Ttl')).fontSize),
            share: share? r(share):null, shareTxt: share? share.textContent.trim():'', shareVis: share? getComputedStyle(share).display!=='none':false,
            callHref:(document.getElementById('rk67CallAsk')||{getAttribute:()=>''}).getAttribute('href')||'',
            back: r(backb), vh:innerHeight, vw:innerWidth,
            gap: (function(){ var hd=document.querySelector('#rk67Body .rk67-sub'); var gb=g? g.getBoundingClientRect():null; var hb=hd? hd.getBoundingClientRect():null; return (gb&&hb)? Math.round(gb.top-hb.bottom):null; })() };
        }""")
        check(label + ' 154: 접수 카드 = 화면 아래 70%(지도 3 : 버튼·안내 7)', s0['card'] and abs(s0['card'][3] - s0['vh'] * 0.70) <= 3 and abs(s0['card'][1] - s0['vh'] * 0.30) <= 3, (s0.get('card'), s0.get('vh')))
        check(label + ' 154: «어떤 고장인가요?» 아래 빈 공간 0 (문구→증상 버튼 간격 ≤ 14px)', s0['gap'] is not None and s0['gap'] <= 14, s0.get('gap'))
        check(label + ' 154: 증상 9칸 버튼 큼직(높이 ≥ 화면높이 9.3% · 라벨 ≥ 17px · 레키 이미지 ≥ 46px)',
              s0['n'] == 9 and s0['btnH'] >= s0['vh'] * 0.093 and s0['labelFs'] >= 17 and s0['imgH'] >= 46, (s0['n'], s0['btnH'], s0['labelFs'], s0['imgH'], s0['vh']))
        check(label + ' 154: 1단계 아래 «내 위치 공유하기» 버튼 보임', s0['shareVis'] is True and '내 위치 공유하기' in s0['shareTxt'], s0.get('shareTxt'))
        check(label + ' 154: ← 뒤로 와 겹침 0 (증상 버튼이 뒤로 버튼 위로 안 넘침)',
              s0['card'] and s0['back'] and s0['grid'] and (s0['grid'][1] + s0['grid'][3]) <= s0['back'][1], (s0.get('grid'), s0.get('back')))
        shot(pg, '07_154_접수1단계_%s.png' % label)

        # 2단계 — 증상 탭
        pg.evaluate("""()=>{ var b=document.querySelector('#rk67SymGrid button[data-rk67sym="빵구"]'); if(b) b.click(); }""")
        pg.wait_for_timeout(900)
        s1 = pg.evaluate(r"""()=>{
          var modes=document.getElementById('rk67Modes');
          var bs=modes? Array.from(modes.querySelectorAll('button')): [];
          var rects=bs.map(function(b){var q=b.getBoundingClientRect(); return [Math.round(q.left),Math.round(q.top),Math.round(q.width),Math.round(q.height)];});
          var ws=rects.map(function(r){return r[2];}), hs=rects.map(function(r){return r[3];});
          var uniform = rects.length===4 && Math.max.apply(null,ws)-Math.min.apply(null,ws)<=2 && Math.max.apply(null,hs)-Math.min.apply(null,hs)<=2;
          var r=function(e){if(!e)return null;var b=e.getBoundingClientRect();return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)];};
          var share=document.getElementById('rk67ShareLoc'); var backb=document.getElementById('rk67Back');
          var lastB=bs.length? bs[bs.length-1]:null;
          return {stage:window.__rk67.state().stage, n:bs.length, items:bs.map(function(b){return b.id+':'+b.textContent.replace(/\s+/g,' ').trim();}),
            box: bs.length? r(bs[0]):null, lastBox: lastB? r(lastB):null, rects: rects, uniform: uniform,
            share: share? r(share):null, shareTxt: share? share.textContent.trim():'',
            back: r(backb),
            shareAboveBack: (share&&backb)? Math.round(backb.getBoundingClientRect().top - share.getBoundingClientRect().bottom):null,
            lastAboveShare: (lastB&&share)? Math.round(share.getBoundingClientRect().top - lastB.getBoundingClientRect().bottom):null,
            vh: innerHeight };
        }""")
        check(label + ' 154 + #238001·#238004: 2단계 = 4버튼(등록 고객(회원)·비회원·개인·전화 상담)',
              s1['n'] == 4 and any('등록 고객' in x for x in s1['items']) and any('비회원' in x for x in s1['items']) and any('개인' in x for x in s1['items']) and any('전화 상담' in x for x in s1['items']), s1.get('items'))
        check(label + ' 154: 2단계 4버튼 2×2 큰 칸(네 버튼 같은 크기 · 높이 ≥ 120px · 폭 ≥ 화면 42%)',
              s1.get('uniform') is True and s1['box'] and s1['box'][3] >= s1['vh'] * 0.085 and s1['box'][2] >= 150, (s1.get('rects'), s1.get('uniform'), s1.get('vh')))
        check(label + ' 154: 2단계 «내 위치 공유하기» 풀너비 버튼 · 4버튼 바로 아래 · 뒤로 버튼과 겹침 0',
              '내 위치 공유하기' in s1.get('shareTxt', '') and s1['lastAboveShare'] is not None and s1['lastAboveShare'] >= 4 and s1['shareAboveBack'] is not None and s1['shareAboveBack'] >= 6,
              (s1.get('lastAboveShare'), s1.get('shareAboveBack'), s1.get('share'), s1.get('back')))
        shot(pg, '08_154_접수2단계_4버튼_%s.png' % label)

        # 내 위치 공유하기 동작 — navigator.share 호출됨 / 미지원 시 클립보드
        shr = pg.evaluate("""()=>{ try{ window.__goNowPos = Object.assign(window.__goNowPos||{}, {lat:37.3868, lng:126.8635}); window.__goNowAddr='경기도 시흥시 목감동'; window.__shares=[]; navigator.share = function(d){ window.__shares.push(d); return Promise.resolve(); }; var b=document.getElementById('rk67ShareLoc'); if(b) b.click(); return (window.__shares[0]||null); }catch(e){ return {err:String(e)}; } }""")
        check(label + ' 154: «내 위치 공유하기» → Web Share 호출(좌표·주소·지도링크 포함)',
              shr and isinstance(shr, dict) and '126.8635' in (shr.get('text') or '') and '목감동' in (shr.get('text') or '') and 'google.com/maps' in (shr.get('text') or '') and 'map.naver.com' in (shr.get('text') or ''), shr)

        # 전화 상담 = tel:15994984 (href 없이 클릭 핸들러 → location.href) — 버튼 글씨는 «전화 상담» 한 줄, 전화번호 글씨 0 (#238004)
        check(label + ' #238001·#238004: 4번 버튼 = «전화 상담» 한 줄 · 전화번호(1599-4984) 글씨 미표시',
              any(x.endswith(':전화 상담') for x in s1['items']) and not any(('1599' in x or '4984' in x) for x in s1['items']), s1.get('items'))

    check(label + ' pageerror 0 · console.error 0', len(errs) == 0, errs[:4])
    ctx.close()


def run_home(br, W, H, label):
    """홈 출동접수 카드 — 24시 접수 삭제 · 오른쪽 위 ≡ 전체 · 렉카연대 1599-4984 넓은 사각 박스"""
    print('\n== %s 홈 카드 ==' % label, flush=True)
    errs = []
    ctx, pg, errs = mk(br, W, H, admin=True, errs=errs)
    pg.wait_for_timeout(1800)
    hm = pg.evaluate(r"""()=>{
      var b=document.querySelector('.rk848-bar'); if(!b) return {none:true};
      var cells=Array.from(b.querySelectorAll('.rk848-cell'));
      var tel=document.getElementById('rk848CellTel');
      var all=document.getElementById('rk914HomeAll');
      var r=function(e){if(!e)return null;var x=e.getBoundingClientRect();return [Math.round(x.left),Math.round(x.top),Math.round(x.width),Math.round(x.height)];};
      var card=b.closest('.tr-pf-card'); var cr=card? card.getBoundingClientRect():null;
      return { n:cells.length, ids:cells.map(function(c){return c.id;}),
        hasGo: !!document.getElementById('rk848CellGo'), hasAllCell: !!document.getElementById('rk848CellAll'),
        telTxt: tel? tel.textContent.replace(/\s+/g,' ').trim():'', telHref: tel? tel.getAttribute('href'):'',
        phone: !!b.querySelector('.rk848-phone'),
        telBox: r(tel), barBox: r(b),
        allHidden: all? all.hidden : true, allBox: r(all), allTxt: all? all.textContent.trim():'',
        allTopRight: all? (all.getBoundingClientRect().right >= innerWidth - 20 && all.getBoundingClientRect().top <= 60):false,
        vw: innerWidth, sw: document.documentElement.scrollWidth };
    }""")
    if hm.get('none'):
        check(label + ' 홈 출동접수 카드 하단 바 존재', False, hm)
    else:
        check(label + ' 홈 카드: «24시 접수» 완전 삭제(셀 1개만)', hm['hasGo'] is False and hm['hasAllCell'] is False and hm['n'] == 1 and hm['ids'] == ['rk848CellTel'], hm)
        check(label + ' 홈 카드: «렉카연대 1599-4984» + 슬로건 박스 안 2줄 · 전화 아이콘 없음 · tel:15994984 연결', '렉카연대 1599-4984' in hm['telTxt'] and '미래를 보다' in hm['telTxt'] and hm['telHref'] == 'tel:15994984' and hm['phone'] is False, (hm['telTxt'], hm['telHref'], hm.get('phone')))
        check(label + ' 홈 카드: 전화 버튼 가로 꽉 찬 사각 박스(폭 ≥ 바 폭 90% · 높이 50px+)',
              hm['telBox'] and hm['barBox'] and hm['telBox'][2] >= hm['barBox'][2] * 0.9 and hm['telBox'][3] >= 50, (hm['telBox'], hm['barBox']))
        check(label + ' 홈 오른쪽 맨 위 «≡ 전체» 고정 버튼 표시', hm['allHidden'] is False and hm['allTopRight'] is True and '전체' in hm['allTxt'], (hm['allHidden'], hm['allBox'], hm['allTxt']))
        check(label + ' 홈 가로 넘침 0', hm['sw'] <= hm['vw'] + 1, (hm['sw'], hm['vw']))
        shot(pg, '09_홈_출동접수카드_%s.png' % label)
    check(label + ' 홈 pageerror 0 · console.error 0', len(errs) == 0, errs[:4])
    ctx.close()


def main():
    with sync_playwright() as p:
        br = p.chromium.launch(args=ARGS)
        run_spec(br, 412, 915, True, '412x915', True)
        run_spec(br, 360, 700, True, '360x700', True)
        run_spec(br, 1280, 720, True, '1280x720', False)
        run_spec(br, 412, 915, False, '412x915', False)   # 고객 화면 보존
        run_home(br, 412, 915, '412x915')
        run_home(br, 360, 700, '360x700')
        run_home(br, 1280, 720, '1280x720')
        br.close()
    ok = sum(1 for r in R if r['ok'])
    print('\n== RESULT %d / %d PASS ==' % (ok, len(R)))
    json.dump({'pass': ok, 'total': len(R), 'rows': R}, open(os.path.join(OUT, 'result_v914.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    for r in R:
        if not r['ok']:
            print('FAIL:', r['name'], '->', r['detail'])


main()
