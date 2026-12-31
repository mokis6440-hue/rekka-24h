# -*- coding: utf-8 -*-
"""verify_v918.py — v918 (123·144~148) 관제 지도·알림 문자·통화 기록 로컬 검증
   규격: 412×915 · 360×700 · 1280×720
   미리보기 PNG: shots/v918_preview/
   사용: python3 verify_v918.py [worktree]
"""
import os, sys, json, time, re, threading, functools, http.server, socketserver
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
os.environ.setdefault('TMPDIR', '/workspace/tmp/v918_tmp')
os.makedirs('/workspace/tmp/v918_tmp', exist_ok=True)
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont

HERE = sys.argv[1] if len(sys.argv) > 1 else '/workspace/tmp/wt-v918-control-sms'
OUT = os.path.join(HERE, 'shots', 'v918_preview')
os.makedirs(OUT, exist_ok=True)
WORK = '/workspace/tmp/v918_work'
os.makedirs(WORK, exist_ok=True)
RESULT_JSON = os.path.join(HERE, 'verify_result_v918.json')

# ── CCTV 모의 타일 3장 (채널별 색 다름) ─────────────────────────────────────
TILES = []
for ci, col in enumerate([(176, 208, 236), (196, 224, 205), (232, 208, 188)]):
    p = os.path.join(WORK, '_cctv_tile%d.png' % (ci + 1))
    if not os.path.exists(p):
        im = Image.new('RGB', (640, 360), col)
        d = ImageDraw.Draw(im)
        d.rectangle([0, 236, 640, 360], fill=(70, 84, 102))
        d.rectangle([0, 0, 640, 96], fill=tuple(max(0, c - 40) for c in col))
        d.rectangle([240 + ci * 20, 150, 400 + ci * 20, 240], fill=(196, 60, 52))
        d.rectangle([260 + ci * 20, 120, 380 + ci * 20, 160], fill=(232, 96, 82))
        for k in range(0, 640, 80):
            d.rectangle([k, 330, k + 40, 340], fill=(232, 236, 240))
        im.save(p, 'PNG')
    TILES.append(open(p, 'rb').read())
TILE_URLS = ['https://mockcam.test/tile%d.png' % (i + 1) for i in range(3)]
PNG1 = TILES[0]

STATE = {'variant': 'default'}
CORS_H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
          'Access-Control-Allow-Headers': '*', 'Access-Control-Max-Age': '600'}


def mk_items():
    N = int(time.time() * 1000)
    def it(**kw):
        d = {'mode': 'guest'}
        d.update(kw)
        return d
    def drv(i, name, phone, vehicle, lat, lng):
        return {'id': i, 'name': name, 'phone': phone, 'vehicle': vehicle, 'lat': lat, 'lng': lng, 'member': True}
    items = [
        # ── 경기 시흥시(목감동): 6분 경과 미배정 빵구 ★
        it(id='1041', symptom='빵구', symptom_code='tire', addr_ko='경기도 시흥시 목감동 12-3', lat=37.3868, lng=126.8635, phone='010-1111-2222', status='NEW', at=N - 6 * 60000, mode='member'),
        # ── 서울 강남구 역삼동: 5분 경과 미배정 사고 ★ (긴급)
        it(id='1042', symptom='사고', addr_ko='서울특별시 강남구 역삼동 825', lat=37.5006, lng=127.0366, phone='010-2222-3333', status='NEW', at=N - 5 * 60000, mode='member'),
        # ── 서울 강남구 삼성동: 배정 완료(김민수) ★ 148 문자 템플릿
        it(id='1043', symptom='출장정비', addr_ko='서울특별시 강남구 삼성동 159', lat=37.5088, lng=127.0631, phone='010-3333-4444', status='ASSIGNED', at=N - 9 * 60000, mode='member',
           driver=drv('d1', '김민수', '010-2222-3333', '5톤 윙바디 · 82가0291', 37.5120, 127.0550)),
        # ── 서울 종로구 사직동: 40초 신규 미배정 대형차
        it(id='1044', symptom='대형차 견인', addr_ko='서울특별시 종로구 사직동 1', lat=37.5765, lng=126.9700, phone='010-4444-5555', status='NEW', at=N - 40 * 1000),
        # ── 제주 제주시: 완료 건(활성 0)
        it(id='1045', symptom='방전', addr_ko='제주특별자치도 제주시 연동 1', lat=33.4906, lng=126.4866, phone='010-5555-6666', status='DONE', at=N - 30 * 60000,
           driver={'id': 'd2', 'name': '박성호', 'phone': '010-3333-4444', 'vehicle': '1톤 탑차 · 31바4082'}),
        # ── 강원 춘천시: 1분 신규 빵구
        it(id='1046', symptom='빵구', addr_ko='강원도 춘천시 퇴계동 1', lat=37.8800, lng=127.7300, phone='010-1000-1000', status='NEW', at=N - 60 * 1000),
        # ── 서울 강남구 대치동: 1분 신규 출장정비 ★ (정렬 검증: 미배정 맨 위)
        it(id='1047', symptom='출장정비', addr_ko='서울특별시 강남구 대치동 1', lat=37.4946, lng=127.0620, phone='010-1234-5678', status='NEW', at=N - 60 * 1000),
        # ── 서울 강남구 역삼동: 배정(이정훈) 20분 — 일반 우선순위
        it(id='1048', symptom='대형차 견인', addr_ko='서울특별시 강남구 역삼동 600', lat=37.5010, lng=127.0380, phone='010-7777-8888', status='ASSIGNED', at=N - 20 * 60000,
           driver=drv('d3', '이정훈', '010-4444-5555', '25톤 트레일러 · 87더9902', 37.5040, 127.0320)),
        # ── 경기 시흥시 정왕동: 1분 신규 방전
        it(id='1049', symptom='방전', addr_ko='경기도 시흥시 정왕동 1', lat=37.3800, lng=126.8000, phone='010-2222-0000', status='NEW', at=N - 60 * 1000),
        # ── 경기 안산시 부곡동: 배정(박성호)
        it(id='1050', symptom='출장정비', addr_ko='경기도 안산시 상록구 부곡동 1', lat=37.3345, lng=126.8636, phone='010-3333-0000', status='ASSIGNED', at=N - 4 * 60000,
           driver=drv('d2', '박성호', '010-3333-4444', '1톤 탑차 · 31바4082', 37.3300, 126.8600)),
        # ── 나머지 14개 시·도 (각 1건)
        it(id='1051', symptom='빵구', addr_ko='인천광역시 남동구 구월동 1', lat=37.4480, lng=126.7000, status='NEW', at=N - 2 * 60000),
        it(id='1052', symptom='출장정비', addr_ko='충청북도 청주시 상당구 1', lat=36.6400, lng=127.4900, status='NEW', at=N - 2 * 60000),
        it(id='1053', symptom='사고', addr_ko='충청남도 천안시 서북구 1', lat=36.8100, lng=127.1500, status='NEW', at=N - 2 * 60000),
        it(id='1054', symptom='방전', addr_ko='세종특별자치시 한솔동 1', lat=36.4800, lng=127.2900, status='NEW', at=N - 2 * 60000),
        it(id='1055', symptom='빵구', addr_ko='대전광역시 서구 둔산동 1', lat=36.3500, lng=127.3800, status='NEW', at=N - 2 * 60000),
        it(id='1056', symptom='출장정비', addr_ko='전라북도 전주시 완산구 1', lat=35.8200, lng=127.1500, status='NEW', at=N - 2 * 60000),
        it(id='1057', symptom='대형차 견인', addr_ko='전라남도 목포시 1', lat=34.8100, lng=126.3900, status='NEW', at=N - 2 * 60000),
        it(id='1058', symptom='방전', addr_ko='광주광역시 북구 1', lat=35.1700, lng=126.9200, status='NEW', at=N - 2 * 60000),
        it(id='1059', symptom='빵구', addr_ko='경상북도 구미시 1', lat=36.1200, lng=128.3400, status='NEW', at=N - 2 * 60000),
        it(id='1060', symptom='출장정비', addr_ko='대구광역시 수성구 1', lat=35.8500, lng=128.6100, status='NEW', at=N - 2 * 60000),
        it(id='1061', symptom='사고', addr_ko='경상남도 창원시 의창구 1', lat=35.2300, lng=128.6800, status='NEW', at=N - 2 * 60000),
        it(id='1062', symptom='빵구', addr_ko='울산광역시 남구 1', lat=35.5400, lng=129.3100, status='NEW', at=N - 2 * 60000),
        it(id='1063', symptom='대형차 견인', addr_ko='부산광역시 해운대구 우동 1', lat=35.1631, lng=129.1636, status='NEW', at=N - 2 * 60000),
        it(id='1064', symptom='빵구', addr_ko='제주특별자치도 서귀포시 1', lat=33.2500, lng=126.5600, status='NEW', at=N - 2 * 60000),
    ]
    return items


def handle(route):
    req = route.request
    url = req.url
    if url.startswith('http://127.0.0.1'):
        return route.continue_()
    if req.method == 'OPTIONS':
        return route.fulfill(status=204, headers=CORS_H, body='')
    if '/api/dispatch/list' in url:
        its = mk_items()
        return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS_H,
                             body=json.dumps({'ok': True, 'items': its, 'count': len(its)}, ensure_ascii=False))
    if '/api/dispatch/status' in url:
        return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS_H, body='{"ok":true}')
    if '/api/cctv?' in url or url.endswith('/api/cctv'):
        names = ['[서해안선] 목감휴게소_목포', '[수원광명선] 양달2교', '[서해안선] 조남분기점', '[영동선] 수원IC', '[제2경인선] 안산JC', '[수원광명고속도로] 매송IC']
        its = [{'id': 'h%d' % i, 'name': nm, 'shortName': nm, 'road': '고속도로', 'kind': 'img', 'distKm': 0.6 + i,
                'lat': 37.40 + i * 0.01, 'lng': 126.86 + i * 0.01, 'stream': TILE_URLS[i % 3], 'url': TILE_URLS[i % 3], 'live': True} for i, nm in enumerate(names)]
        return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS_H,
                             body=json.dumps({'ok': True, 'items': its, 'total': len(its)}, ensure_ascii=False))
    if 'mockcam.test/tile' in url:
        i = 0
        m = re.search(r'tile(\d)\.png', url)
        if m:
            i = max(0, min(2, int(m.group(1)) - 1))
        return route.fulfill(status=200, content_type='image/png', headers=CORS_H, body=TILES[i])
    if 'tile.openstreetmap' in url or 'arcgisonline' in url or 'basemaps.cartocdn' in url:
        return route.fulfill(status=200, content_type='image/png', headers=CORS_H, body=PNG1)
    if 'nominatim' in url:
        return route.fulfill(status=200, content_type='application/json', headers=CORS_H, body='[]')
    return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS_H,
                         body=json.dumps({'ok': True, 'items': [], 'reply': '모의 답변', 'intent': 'chat', 'tool': 'none', 'command': '',
                                          'params': {}, 'confidence': 1, 'needs_confirm': False, 'candidates': [], 'fallback': False,
                                          'city': '경기도', 'gu': '시흥시', 'name': '목감동'}, ensure_ascii=False))


def init_script(admin=True):
    adm = "localStorage.setItem('rk_admin_key_v1','4984');" if admin else "localStorage.removeItem('rk_admin_key_v1');"
    return ("try{localStorage.setItem('rk_prelaunch_ok','4984');localStorage.setItem('rk_intro_seen_v1','1');" + adm +
            "localStorage.removeItem('rk882_engine_v1');localStorage.removeItem('rk834_home_widgets_v1');"
            "localStorage.removeItem('rk_talk_favs_v1');localStorage.removeItem('rk101_profile_v1');"
            "localStorage.setItem('rk866_alert_on_v1','0');"
            "if(!sessionStorage.getItem('rk918_cleared')){sessionStorage.setItem('rk918_cleared','1');"
            "['rk918_calls_v1','rk918_drafts_v1','rk918_queue_v1','rk918_alerted_v1','rk918_unassigned_min_v1'].forEach(function(k){localStorage.removeItem(k);});}"
            "}catch(e){}")


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


class Srv(socketserver.ThreadingTCPServer):
    daemon_threads = True
    allow_reuse_address = True
    def handle_error(self, *a): pass


srv = Srv(('127.0.0.1', 0), functools.partial(Q, directory=HERE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = 'http://127.0.0.1:%d/talk.html?v=918verify' % PORT
UA_AND = 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required',
        '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream']

R = []
SHOTS = []


def check(name, ok, detail=''):
    R.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:500]})
    print(('  ok   ' if ok else '  FAIL ') + name + ('' if ok else '  -> ' + str(detail)[:420]), flush=True)
    return ok


def mk(br, w, h, admin=True):
    mobile = w < 900
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=mobile, is_mobile=mobile,
                         user_agent=(UA_AND if mobile else None), geolocation={'latitude': 37.3868, 'longitude': 126.8635},
                         permissions=['geolocation'], locale='ko-KR', timezone_id='Asia/Seoul', color_scheme='light')
    ctx.add_init_script(init_script(admin))
    ctx.route('**/*', handle)
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)[:300]))
    pg.on('console', lambda m: errs.append('console.error: ' + m.text[:260]) if m.type == 'error' else None)
    pg.goto(BASE, wait_until='load', timeout=90000)
    pg.wait_for_function("()=>!!window.__talk && !!window.__rkV918 && !!window.__rk907 && !document.getElementById('rkBootCurtain')", timeout=90000)
    pg.wait_for_timeout(1500)
    return ctx, pg, errs


def shot(pg, name):
    try:
        pg.evaluate("()=>{ const t=document.getElementById('rkV918Toast'); if(t) t.classList.remove('is-on'); }")
        pg.wait_for_timeout(260)
    except Exception:
        pass
    p = os.path.join(OUT, name)
    pg.screenshot(path=p)
    SHOTS.append(name)
    return p


def go_back(pg, wait=750):
    pg.go_back()
    pg.wait_for_timeout(wait)


def st(pg, expr='window.__rkV918.state()'):
    return pg.evaluate("()=>" + expr)


def wait_items(pg, n=20, timeout=14000):
    pg.wait_for_function("(n)=>window.__rkV918.state().active>=n", arg=n, timeout=timeout)


def click_cluster_label(pg, label):
    return pg.evaluate("""(lb)=>{ const bs=[...document.querySelectorAll('#rkV918Pins .v918-cl')]; const b=bs.find(x=>{const i=x.querySelector('i'); return i && i.textContent.trim()===lb;}); if(!b) return null; b.click(); return b.getAttribute('data-v918-cluster'); }""", label)


def open_app_via_profile(pg):
    pg.evaluate("()=>{ window.__rk101.openProfile(); }")
    pg.wait_for_function("()=>{ const p=document.getElementById('rk101Profile'); return p && !p.hidden && !!document.getElementById('rkV918AdminBtn'); }", timeout=8000)
    pg.wait_for_timeout(400)
    pg.evaluate("()=>{ const b=document.getElementById('rkV918AdminBtn'); b.click(); }")
    pg.wait_for_function("()=>{ const a=document.getElementById('rkV918App'); return a && !a.hidden; }", timeout=6000)
    pg.wait_for_timeout(600)


def geom(pg):
    return pg.evaluate("""()=>{ const a=document.getElementById('rkV918App'); const m=document.getElementById('rkV918MapWrap'); const r=m?m.getBoundingClientRect():null;
      const sw=document.documentElement.scrollWidth, vw=innerWidth; const tabs=[...document.querySelectorAll('#rkV918Tabs button')].map(b=>{const q=b.getBoundingClientRect(); return {t:b.textContent.replace(/\\s+/g,' ').trim(), x:Math.round(q.x), w:Math.round(q.width), h:Math.round(q.height), r:Math.round(q.right)};});
      return {vw, vh:innerHeight, sw, appSw: a?a.scrollWidth:0, appW: a?Math.round(a.getBoundingClientRect().width):0, appH: a?Math.round(a.getBoundingClientRect().height):0,
        map: r?{x:Math.round(r.x), y:Math.round(r.y), w:Math.round(r.width), h:Math.round(r.height), b:Math.round(r.bottom)}:null, tabs}; }""")


# ══════════════════════════════════════════════════════════════════════════════
#  A. 412×915 — 관리자: 144·146·147·148 + 미리보기 02·03·04·05
# ══════════════════════════════════════════════════════════════════════════════
def run_admin_412(br):
    print('\n== 412×915 관리자 (144·146·147·148) ==', flush=True)
    P = '[412] '
    ctx, pg, errs = mk(br, 412, 915, admin=True)
    try:
        wait_items(pg, 20)
        pg.wait_for_timeout(600)
        # ── 진입(내 정보 → 관리자 메뉴)
        pg.evaluate("()=>{ window.__rk101.openProfile(); }")
        pg.wait_for_function("()=>{ const p=document.getElementById('rk101Profile'); return p && !p.hidden && !!document.getElementById('rkV918AdminBtn'); }", timeout=9000)
        pg.wait_for_timeout(500)
        ent = pg.evaluate("""()=>{ const b=document.getElementById('rkV918AdminBtn'); const t=document.getElementById('rkV918Tool'); const bd=document.getElementById('rkV918EntBadge');
            return {btn:!!b, txt:b?b.textContent.replace(/\\s+/g,' ').trim():'', tool:!!t, toolTxt:t?t.textContent:'' , badge: bd?bd.textContent:'', badgeHidden: bd?bd.hidden:true,
              menuItems: [...document.querySelectorAll('#rk909AdminMenu .rk909-adm-btn')].length }; }""")
        check(P + '147-1 관리자 «내 정보»에 «전국 관제 지도·상황실» 진입 버튼 + 미배정 경과 배지(2)', ent['btn'] and '전국 관제 지도' in ent['txt'] and ent['badge'] == '2' and ent['badgeHidden'] is False, ent)
        check(P + '144-0 상황 카드 도구에 «🗺 전국 관제 지도 ⏰2» 버튼', ent['tool'] and '전국 관제 지도' in ent['toolTxt'] and '⏰2' in ent['toolTxt'], ent)
        check(P + '기존 rk909 관리자 메뉴 4개 버튼 유지 + 새 진입 버튼 추가', ent['menuItems'] >= 5, ent)
        pg.evaluate("()=>{ document.getElementById('rkV918AdminBtn').click(); }")
        pg.wait_for_function("()=>{ const a=document.getElementById('rkV918App'); return a && !a.hidden; }", timeout=6000)
        pg.wait_for_timeout(900)

        s = st(pg)
        # ── 146 전국 17개 시·도 색 경계선
        pcolors = {p['code']: p['color'] for p in s['provinceColors']}
        uniq = len(set(pcolors.values()))
        check(P + '146-1 전국 지도 17개 시·도 경계 경로 17개 · 17색 모두 다름', s['geo']['provinces'] == 17 and s['geo']['provPaths'] == 17 and uniq == 17, (s['geo'], uniq))
        check(P + '146-2 색 예시 — 서울 주황·경기 파랑·제주 빨강', pcolors.get('11') == '#FF8A00' and pcolors.get('31') == '#2F6BFF' and pcolors.get('39') == '#E11D2E', pcolors)
        stroke = pg.evaluate("""()=>{ const p=document.querySelector('#rkV918Svg .v918-prov'); const cs=getComputedStyle(p); return {stroke: cs.stroke, w: parseFloat(cs.strokeWidth), fill: cs.fill, op: parseFloat(cs.fillOpacity)}; }""")
        check(P + '146-3 경계선 뚜렷(굵은 색 stroke · 진한 채움)', stroke['w'] >= 2.5 and stroke['op'] >= 0.8, stroke)
        # 클러스터(도별 숫자)
        cl = {c['key']: c for c in s['clusters']}
        check(P + '144-1 도별 숫자 클러스터 — 경기 3 · 서울 5 (기사 포함)', cl.get('p:31', {}).get('n') == 3 and cl.get('p:11', {}).get('n') == 5, cl)
        check(P + '144-2 4유형(출장정비·빵구·응급출동·대형차) 모두 색 구분 · 각 1건 이상', len(s['types']) == 4 and all(t['n'] > 0 for t in s['types']) and len(set(t['color'] for t in s['types'])) == 4, s['types'])
        legend = pg.evaluate("()=>[...document.querySelectorAll('#rkV918Legend span')].map(x=>x.textContent.trim())")
        check(P + '144-3 범례 4유형 표시', legend == ['출장정비', '빵구', '응급출동', '대형차'], legend)
        check(P + '144-4 기사 위치 표시(배정 기사 3명)', len(s['drivers']) == 3, s['drivers'])
        g0 = geom(pg)
        check(P + '146-4 폰 412 지도 꽉 참 · 가로 넘침 0', g0['sw'] <= g0['vw'] + 1 and g0['appSw'] <= g0['vw'] + 1 and g0['map']['w'] >= 412 - 20 and g0['map']['h'] >= 420, g0)
        # 02 미리보기 — 전국 지도
        shot(pg, '02_admin_map_17regions_412.png')

        # ── 146 드릴다운: 서울 → 강남구 → 동
        pg.evaluate("()=>{ document.querySelector('#rkV918Pins [data-v918-cluster=\"p:11\"]').click(); }")
        pg.wait_for_timeout(600)
        s1 = st(pg)
        check(P + '146-5 서울 클러스터 탭 → 서울특별시 전체 화면 확대(구 25개 경계)', s1['level'] == 1 and s1['pcode'] == '11' and s1['geo']['muniPaths'] == 25 and '서울특별시' in s1['crumb'], (s1['level'], s1['pcode'], s1['geo'], s1['crumb']))
        cl1 = {c['label']: c for c in s1['clusters']}
        check(P + '146-6 서울 구별 클러스터 — 강남구 4건(1042·1043·1047·1048)', cl1.get('강남구', {}).get('n') == 4, cl1)
        key = click_cluster_label(pg, '강남구')
        pg.wait_for_timeout(600)
        s2 = st(pg)
        check(P + '146-7 강남구 탭 → 동 단위 클러스터(동 아래로 더 안 내려감)', s2['level'] == 2 and s2['mname'] == '강남구' and bool(key), (key, s2['level'], s2['mname']))
        sub = {c['label']: c for c in s2['clusters']}
        check(P + '146-8 강남구 동 클러스터(역삼1동 등) 표시', any(k.startswith('역삼') for k in sub.keys()) and any(k.startswith('삼성') for k in sub.keys()), list(sub.keys())[:12])
        # 역삼 동 클러스터 → 클러스터 내부 정렬
        ykey = [k for k in sub.keys() if k.startswith('역삼')][0]
        key2 = click_cluster_label(pg, ykey)
        pg.wait_for_timeout(600)
        s3 = st(pg)
        ids = (s3['sheet'] or {}).get('ids', [])
        check(P + '146-9 클러스터 내부 정렬 — 미배정·긴급 맨 위 → 나머지 접수 순 (1042 미배정 → 1048 배정)', s3['sheetOpen'] and ids == ['1042', '1048'], (ykey, ids, s3['sheet']))
        check(P + '146-10 클러스터 목록 머리줄 «미배정·긴급 맨 위 → 접수 순»', '미배정·긴급 맨 위' in s3['sheetText'], s3['sheetText'])
        # 03 미리보기 — 서울 구·동 드릴다운 + 정렬 목록
        shot(pg, '03_admin_drilldown_seoul_412.png')
        # 148 카드에서 문자 초안 확인(배정 건 1048 이정훈)
        tpl_text = pg.evaluate("""()=>{ const c=document.querySelector('#rkV918Sheet [data-v918-card="1048"]'); return c? c.textContent.replace(/\\s+/g,' ').trim() : ''; }""")
        check(P + '148-1 배정 건 클러스터 카드에 «📨 문자 보내기» 1탭 버튼', '문자 보내기' in tpl_text, tpl_text[:120])
        # 한 건 크게 확대(카드 탭 → focus)
        pg.evaluate("""()=>{ const c=document.querySelector('#rkV918Sheet [data-v918-card="1048"]'); const f=c.querySelector('.v918-name'); f.click(); }""")
        pg.wait_for_timeout(700)
        s4 = st(pg)
        check(P + '144-5 목록에서 건을 누르면 그 건만 크게 확대(핀 크게 + 초점)', s4['focusId'] == '1048' and pg.evaluate("()=>!!document.querySelector('#rkV918Pins .v918-pin.is-cust.is-focus')"), (s4['focusId'],))
        # LIFO 뒤로가기: 초점 → 동 → 구 → 시·도 → 전국 → 닫힘
        seq = []
        for k in range(5):
            go_back(pg, 700)
            su = st(pg)
            seq.append((su['open'], su['level'], su['focusId'], su['sheetOpen']))
        check(P + '146-11 폰 뒤로가기(LIFO) 한 단계씩 — 초점 해제 → 강남구(레벨2) → 서울(레벨1) → 전국(0) → 닫힘', seq[0][0] and seq[0][2] == '' and seq[0][1] == 2 and seq[1][1] == 1 and seq[2][1] == 0 and seq[3][0] is False, seq)
        # 다시 탭 토글: 서울 → 서울 클러스터 다시 탭 → 전국 복귀
        pg.evaluate("()=>window.__rkV918.open('map')")
        pg.wait_for_timeout(500)
        pg.evaluate("()=>window.__rkV918.drillProvince('11')")
        pg.wait_for_timeout(400)
        pg.evaluate("()=>window.__rkV918.drillProvince('11')")
        pg.wait_for_timeout(400)
        stg = st(pg)
        toggled = stg['level'] == 0
        # 시·군 → 읍·면 (경기 시흥시)
        pg.evaluate("()=>window.__rkV918.drillProvince('31')")
        pg.wait_for_timeout(500)
        k31 = click_cluster_label(pg, '시흥시')
        pg.wait_for_timeout(600)
        s5 = st(pg)
        sub5 = [c['label'] for c in s5['clusters']]
        check(P + '146-12 다시 탭 → 전국 복귀 · 경기도 시흥시 → 읍·면 클러스터(목감동 등)', toggled and s5['level'] == 2 and s5['mname'] == '시흥시' and any(x.startswith('목감') for x in sub5), (toggled, k31, s5['mname'], sub5[:10]))
        # 돌아오기
        pg.evaluate("()=>window.__rkV918.up(0)")
        pg.wait_for_timeout(400)

        # ── 148 문자 템플릿 · 1탭 대기열 · 미응답 다음 순위
        pg.evaluate("()=>window.__rkV918.focus('1043')")
        pg.wait_for_timeout(600)
        sF = st(pg)
        d43 = [d for d in sF['drafts'] if d['itemId'] == '1043' and d['kind'] == 'assigned']
        want43 = '[렉카연대] 김민수기사님(5톤 윙바디·82가0291, 010-2222-3333)이 출동 중입니다.'
        check(P + '148-2 배차 완료 시 고객 문자 초안 자동 생성(기사·차종·번호판·연락처)', len(d43) == 1 and d43[0]['text'] == want43 and d43[0]['sent'] is False, (d43, want43))
        check(P + '148-3 초점 카드에 초안 문구 표시', want43 in sF['sheetText'], sF['sheetText'][:200])
        arr = pg.evaluate("()=>window.__rkV918.template(window.__rk907.items().find(x=>String(x.id)==='1043'), 'arrived')")
        done = pg.evaluate("()=>window.__rkV918.template(window.__rk907.items().find(x=>String(x.id)==='1043'), 'done')")
        check(P + '148-4 도착·완료 템플릿 포함', '곧 도착합니다' in arr and '김민수기사님(5톤 윙바디·82가0291)' in arr and '완료' in done, (arr, done))
        q0 = len(st(pg)['queue'])
        pg.evaluate("""()=>{ const b=document.querySelector('#rkV918Sheet [data-v918-send="1043"]'); b.click(); }""")
        pg.wait_for_timeout(700)
        sQ = st(pg)
        newq = [r for r in sQ['queue'] if r['itemId'] == '1043' and r['kind'] == 'dispatch_assigned']
        check(P + '148-5 [문자 보내기] 1탭 → 발송 대기열 저장(대기중 · 고정 IP 연동 후 자동 발송)', len(sQ['queue']) == q0 + 1 and len(newq) == 1 and newq[0]['text'] == want43 and newq[0]['to'] == '010-3333-4444' and newq[0]['from'] == '1599-4984' and newq[0]['statusText'] == '대기중 · 고정 IP 연동 후 자동 발송', newq)
        d43b = [d for d in sQ['drafts'] if d['itemId'] == '1043' and d['kind'] == 'assigned'][0]
        check(P + '148-6 보낸 초안은 «보냄» 처리(중복 초안 0)', d43b['sent'] is True, d43b)
        # 기사 미응답 → 다음 순위 자동 전화(1599-4984) + 관제 문자 동시 큐
        pg.evaluate("""()=>{ const b=document.querySelector('#rkV918Sheet [data-v918-callnext="1043"]'); b.click(); }""")
        pg.wait_for_timeout(700)
        sC = st(pg)
        callq = [r for r in sC['queue'] if r['itemId'] == '1043' and r['kind'] == 'auto_call']
        smsq = [r for r in sC['queue'] if r['itemId'] == '1043' and r['kind'] == 'control_sms']
        check(P + '148-7 기사 미응답 → 다음 순위(2순위 박성호) 자동 전화 + 관제 문자 동시 대기열', len(callq) == 1 and len(smsq) == 1 and callq[0]['channel'] == 'call' and callq[0]['from'] == '1599-4984' and callq[0]['to'] == '010-3333-4444' and callq[0]['rank'] == 2 and smsq[0]['channel'] == 'sms' and smsq[0]['to'] == '010-3333-4444' and '관제 호출' in smsq[0]['text'], (callq, smsq))
        check(P + '148-8 1599-4984 발신 표기 · 실발송 0(모두 queued 대기중)', '1599-4984' in callq[0]['text'] and all(r['status'] == 'queued' and r['statusText'].startswith('대기중') for r in sC['queue']), sC['queue'][-2:])

        # ── 147 미배정 탭
        pg.evaluate("()=>window.__rkV918.open('un')")
        pg.wait_for_timeout(700)
        sU = st(pg)
        check(P + '147-2 «미배정» 탭 — 미배정 건수·지역·유형·경과 분 표시', sU['tab'] == 'un' and sU['unassigned']['n'] == 20 and sU['unassigned']['over'] == 2 and sU['unassigned']['thresholdMin'] == 3, (sU['unassigned']['n'], sU['unassigned']['over'], sU['unassigned']['thresholdMin']))
        uncards = pg.evaluate("""()=>[...document.querySelectorAll('#rkV918UnList .v918-card')].map(c=>({t:c.textContent.replace(/\\s+/g,' ').trim().slice(0,130), over:!!c.querySelector('.v918-el.is-over')}))""")
        first_ok = len(uncards) >= 20 and '#1041' in uncards[0]['t'] and '빵구' in uncards[0]['t'] and '분 경과' in uncards[0]['t'] and uncards[0]['over'] is True
        check(P + '147-3 미배정 목록 — 오래된·긴급 순, «N분 경과 ⏰» 표시(1041 빵구 6분 맨 위)', first_ok, uncards[:2])
        check(P + '147-4 3분 경과 알림 배너(사장님 010-8753-4982) + 알림 대기열 적재', (not sU['alert']['hidden']) and '미배정 3분 경과 2건' in sU['alert']['text'] and '010-8753-4982' in sU['alert']['text'], sU['alert'])
        alertq = [r for r in sU['queue'] if r['kind'] == 'unassigned_alert']
        check(P + '147-5 미배정 경과 알림이 솔라피 대기열에 «대기중»(실발송 0) — 사장님 010-8753-4982', len(alertq) == 2 and all(r['to'] == '010-8753-4982' and r['from'] == '1599-4984' and r['status'] == 'queued' and '고정 IP 연동 후 자동 발송' in r['statusText'] for r in alertq), alertq)
        unq = pg.evaluate("()=>{ const e=document.getElementById('rkV918UnQ'); return e? e.textContent.replace(/\\s+/g,' ').trim().slice(0,200):''; }")
        check(P + '148-9 미배정 탭 아래 «최근 문자·전화 대기열» 요약(1599-4984 발신)', '최근 문자·전화 대기열' in unq and '1599-4984' in unq, unq)
        # 05 미리보기 — 미배정 탭 + 문자/1599-4984 큐
        pg.evaluate("()=>{ document.querySelector('.v918-pane[data-v918-pane=\"un\"]').scrollTop = 0; }")
        pg.wait_for_timeout(300)
        shot(pg, '05_unassigned_sms_queue_412.png')
        # 큐 탭
        pg.evaluate("()=>window.__rkV918.open('queue')")
        pg.wait_for_timeout(600)
        qcards = pg.evaluate("()=>[...document.querySelectorAll('#rkV918QList .v918-qcard')].length")
        qtxt = pg.evaluate("()=>document.getElementById('rkV918QList').textContent.replace(/\\s+/g,' ')")
        check(P + '148-10 문자·전화 큐 탭 — 초안·대기열 카드 + 상태 «대기중»', qcards >= 4 and '대기중 · 고정 IP 연동 후 자동 발송' in qtxt and '1599-4984' in qtxt and '다음 순위 자동 전화' in qtxt, (qcards, qtxt[:160]))

        # ── 144 상황실 + CCTV 3채널 전체 화면
        pg.evaluate("()=>{ document.querySelector('#rkV918Tabs [data-v918-tab=\"room\"]').click(); }")
        pg.wait_for_function("()=>window.__rkV918.state().room.cctvMedia>=3 && window.__rkV918.state().room.sitCards>=5", timeout=12000)
        pg.wait_for_timeout(700)
        rm = st(pg)['room']
        room_geo = pg.evaluate("""()=>{ const p=document.querySelector('.v918-pane-room'); const r=p.getBoundingClientRect(); const row=document.getElementById('rkV918CctvRow').getBoundingClientRect();
             const tiles=[...document.querySelectorAll('#rkV918CctvRow .v918-cctvtile')].map(t=>{const q=t.getBoundingClientRect(); return {x:Math.round(q.x),y:Math.round(q.y),w:Math.round(q.width),h:Math.round(q.height)}});
             return {pane:{x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}, row:{y:Math.round(row.y),h:Math.round(row.height)}, tiles, sw:document.documentElement.scrollWidth, vw:innerWidth}; }""")
        same_row = len(room_geo['tiles']) == 3 and abs(room_geo['tiles'][0]['y'] - room_geo['tiles'][1]['y']) < 2 and abs(room_geo['tiles'][1]['y'] - room_geo['tiles'][2]['y']) < 2 and room_geo['tiles'][2]['x'] + room_geo['tiles'][2]['w'] <= room_geo['vw']
        check(P + '144-6 🛰 상황실 탭 = 상황실 목록 + CCTV 3채널 한 화면(전체 화면)', rm['cctvTiles'] == 3 and rm['cctvMedia'] == 3 and rm['sitCards'] >= 5 and room_geo['pane']['h'] >= 720 and same_row and room_geo['sw'] <= room_geo['vw'] + 1, (rm, room_geo))
        check(P + '144-7 CCTV 3채널 이름 표시(고속도로 3곳)', len([n for n in rm['cctvNames'] if n]) == 3, rm['cctvNames'])
        shot(pg, '04_admin_3ch_room_412.png')
        # 상황실 카드에서도 1탭 문자 — 미배정 1041(접수 확인 템플릿)
        b41 = pg.evaluate("""()=>{ const c=document.querySelector('#rkV918RoomSit [data-v918-card="1041"]'); const b=c?c.querySelector('[data-v918-send]'):null; if(!b) return false; b.click(); return true; }""")
        pg.wait_for_timeout(600)
        s41 = st(pg)
        r41 = [r for r in s41['queue'] if r['itemId'] == '1041' and r['kind'] == 'receipt']
        check(P + '148-11 상황실 카드 [문자 보내기] → 미배정 고객에 접수 확인 문자 대기열', b41 and len(r41) == 1 and '접수가 확인되었습니다' in r41[0]['text'] and r41[0]['to'] == '010-1111-2222', r41)

        # ── 음성/채팅 훅: «안 잡힌 거 있어?» · «보내»
        ans = pg.evaluate("()=>window.__rkV918.askUnassigned()")
        check(P + '147-6 «안 잡힌 거 있어?» 로컬 조회 — 건수·지역·유형·경과분 응답', '안 잡힌 출동은 20건' in ans and '시흥' in ans and '빵구' in ans and '분 경과' in ans and '사고(응급출동)' in ans, ans)
        pg.evaluate("""()=>{ window.__talk.handleUserText('안 잡힌 거 있어?', {via:'text'}); }""")
        pg.wait_for_timeout(900)
        vb = pg.evaluate("""()=>{ const bs=[...document.querySelectorAll('#bubbles .tr-msg.ai:not(.sys) .tr-bub')]; const last=bs[bs.length-1]; return last? last.textContent.replace(/\\s+/g,' ').trim():''; }""")
        lastv = st(pg)['lastVoice']
        check(P + '147-7 채팅/음성 «안 잡힌 거 있어?» → 말풍선으로 바로 답변', '안 잡힌 출동은 20건' in vb and lastv and lastv['kind'] == 'unassigned', (vb[:120], lastv))
        # «보내» — 남은 자동 초안(1048 이정훈 배정) 존재 확인 후 전송
        d48 = [d for d in st(pg)['drafts'] if d['itemId'] == '1048' and d['kind'] == 'assigned' and not d['sent']]
        pg.evaluate("""()=>{ window.__talk.handleUserText('보내', {via:'voice'}); }""")
        pg.wait_for_timeout(900)
        sV = st(pg)
        vq = [r for r in sV['queue'] if r['via'] == 'voice']
        vb2 = pg.evaluate("""()=>{ const bs=[...document.querySelectorAll('#bubbles .tr-msg.ai:not(.sys) .tr-bub')]; const last=bs[bs.length-1]; return last? last.textContent.replace(/\\s+/g,' ').trim():''; }""")
        check(P + '148-12 «보내» 음성/채팅 명령 → 대기 중 초안을 고객 문자 대기열에 1탭 발송', len(d48) >= 1 and len(vq) == 1 and vq[0]['status'] == 'queued' and '발송 대기열에 넣었어요' in vb2, (d48, vq, vb2[:100]))

        # ── 탭 전환에도 앱 전체 가로 넘침 0 · 배지
        for tb in ['map', 'un', 'queue', 'room']:
            pg.evaluate("(t)=>{ document.querySelector('#rkV918Tabs [data-v918-tab=\"'+t+'\"]').click(); }", tb)
            pg.wait_for_timeout(350)
            gg = geom(pg)
            if gg['sw'] > gg['vw'] + 1 or gg['appSw'] > gg['vw'] + 1:
                check(P + '가로 넘침 0 (' + tb + ')', False, gg)
                break
        else:
            check(P + '412 전 탭 가로 넘침 0', True)
        check(P + '412 관리자 pageerror 0 · console.error 0', len(errs) == 0, errs[:5])
    finally:
        ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
#  B. 412 — 123 통화 종료 후 초 단위 채팅 기록 + 새로고침 유지 + 미리보기 01
# ══════════════════════════════════════════════════════════════════════════════
def run_call_412(br):
    print('\n== 412×915 123 통화 기록 ==', flush=True)
    P = '[412] '
    ctx, pg, errs = mk(br, 412, 915, admin=True)
    try:
        # 대화방 열기
        pg.evaluate("()=>{ try{ window.__rk816o.openChat(); }catch(e){} }")
        pg.wait_for_function("()=>document.documentElement.classList.contains('rk816t-chat90')", timeout=8000)
        pg.wait_for_timeout(900)
        # 음성방 열기(실제 rk816lRoom 상태) → 사용자/레키 말풍선 4건
        pg.evaluate("()=>{ window.__rk816lRoom.open('voice'); }")
        pg.wait_for_timeout(700)
        check(P + '123-1 음성방 열림 감지 → 통화 기록 시작', st(pg)['call']['active'] is True, st(pg)['call'])
        utts = [('user', '레키야, 목감동인데 주차하다가 타이어가 펑크났어요'), ('ai', '아이고, 빵꾸 났어요? 스페어타이어 있으세요?'),
                ('user', '응, 트렁크에 있어'), ('ai', '좋아요! 렉카연대 1599-4984로 출동 접수 도와드릴게요.')]
        for who, tx in utts:
            pg.evaluate("([w,t])=>{ window.__talk.addBubble(w, t); }", [who, tx])
            pg.wait_for_timeout(350)
        live_ts = pg.evaluate("""()=>[...document.querySelectorAll('#bubbles [data-rk918-ts]')].map(x=>x.textContent)""")
        check(P + '123-2 음성 통화 중 사용자 발화 + 레키 답변 실시간 초 단위(HH:MM:SS) 기록', len(live_ts) == 4 and all(re.match(r'^\d\d:\d\d:\d\d$', x) for x in live_ts), live_ts)
        # 통화 종료
        pg.evaluate("()=>{ window.__rk816lRoom.end(); }")
        pg.wait_for_timeout(1300)
        sc = st(pg)
        dom = pg.evaluate("""()=>{ const b=document.getElementById('bubbles'); const hd=[...b.querySelectorAll('.rk918-callhd')]; const rows=[...b.querySelectorAll('.tr-msg.rk918-log, .tr-msg[data-rk918-ut]')];
            const last=hd[hd.length-1]; const ts=[...b.querySelectorAll('[data-rk918-ts]')].map(x=>x.textContent);
            return { hd: hd.map(x=>x.textContent), last: last?last.textContent:'', rows: rows.length, ts, bubblesTxt: (rows[rows.length-1]||b).textContent.replace(/\\s+/g,' ').trim().slice(0,90) }; }""")
        check(P + '123-3 통화 종료 → 자동으로 채팅 기록에 반영(머리줄 «📞 음성 통화 · HH:MM:SS · 4건»)', sc['call']['sessions'] == 1 and re.match(r'^📞 음성 통화 · \d\d:\d\d:\d\d · 4건$', dom['last']) is not None, (sc['call'], dom['last']))
        check(P + '123-4 실제 말풍선 4개(사용자 2·레키 2) + 각 초 단위 시각 부착', dom['rows'] >= 4 and len(dom['ts']) == 4 and dom['ts'] == sorted(dom['ts']), dom)
        ls = pg.evaluate("()=>{ const j=JSON.parse(localStorage.getItem('rk918_calls_v1')||'[]'); const c=j[j.length-1]; return {n:j.length, items:(c.items||[]).length, whos:(c.items||[]).map(x=>x.who), txt:(c.items||[]).map(x=>x.text)}; }")
        check(P + '123-5 localStorage(rk918_calls_v1) 영속 저장 — 발화 원문·역할·시각', ls['n'] == 1 and ls['items'] == 4 and ls['whos'] == ['user', 'ai', 'user', 'ai'] and ls['txt'][0] == utts[0][1], ls)
        # 새로고침 유지
        pg.reload(wait_until='load', timeout=90000)
        pg.wait_for_function("()=>!!window.__talk && !!window.__rkV918 && !document.getElementById('rkBootCurtain')", timeout=90000)
        pg.wait_for_timeout(3200)
        dom2 = pg.evaluate("""()=>{ const b=document.getElementById('bubbles'); const hd=[...b.querySelectorAll('.rk918-callhd')]; const rows=[...b.querySelectorAll('.tr-msg.rk918-log')];
            return {hd: hd.map(x=>x.textContent), rows: rows.length, ts: [...b.querySelectorAll('.rk918-ts')].map(x=>x.textContent), firstTs: rows.length? (rows[0].querySelector('.rk918-ts')||{}).textContent:''}; }""")
        check(P + '123-6 새로고침 후에도 통화 기록 유지(머리줄 + 말풍선 4개 + HH:MM:SS)', len(dom2['hd']) == 1 and re.match(r'^📞 음성 통화 · \d\d:\d\d:\d\d · 4건$', dom2['hd'][0]) is not None and dom2['rows'] == 4 and len(dom2['ts']) == 4 and re.match(r'^\d\d:\d\d:\d\d$', dom2['firstTs']) is not None, dom2)
        # 미리보기 01 — 대화방 화면에서 통화 기록
        pg.evaluate("()=>{ try{ window.__rk816o.openChat(); }catch(e){} }")
        pg.wait_for_function("()=>document.documentElement.classList.contains('rk816t-chat90')", timeout=8000)
        pg.wait_for_timeout(1000)
        pg.evaluate("()=>{ const b=document.getElementById('bubbles'); b.scrollTop = b.scrollHeight; }")
        pg.wait_for_timeout(500)
        vis = pg.evaluate("""()=>{ const b=document.getElementById('bubbles'); const r=b.getBoundingClientRect(); const hd=b.querySelector('.rk918-callhd'); const hr=hd?hd.getBoundingClientRect():null;
            return {bub:{w:Math.round(r.width),h:Math.round(r.height)}, hd: hr?{t:Math.round(hr.top),b:Math.round(hr.bottom),w:Math.round(hr.width)}:null, sw:document.documentElement.scrollWidth, vw:innerWidth}; }""")
        check(P + '123-7 새로고침 뒤 대화방에서 통화 기록 말풍선이 실제로 보임(화면 안 · 가로 넘침 0)', vis['hd'] is not None and vis['hd']['t'] >= 0 and vis['hd']['b'] <= 915 and vis['hd']['w'] > 100 and vis['bub']['h'] >= 300 and vis['sw'] <= vis['vw'] + 1, vis)
        shot(pg, '01_call_chat_history_412.png')
        check(P + '123 대화방 pageerror 0 · console.error 0', len(errs) == 0, errs[:5])
        # sim 훅 데모도 확인
        demo = pg.evaluate("()=>window.__rkV918.call.simDemo()")
        check(P + '123-8 테스트용 시뮬레이션 훅(simDemo) 동작', demo and demo['n'] == 4, demo)
    finally:
        ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
#  C. 360×700
# ══════════════════════════════════════════════════════════════════════════════
def run_360(br):
    print('\n== 360×700 ==', flush=True)
    P = '[360] '
    ctx, pg, errs = mk(br, 360, 700, admin=True)
    try:
        wait_items(pg, 20)
        open_app_via_profile(pg)
        pg.wait_for_timeout(600)
        g = geom(pg)
        check(P + '지도 꽉 참(여백 0) · 탭 4개 한 줄 안에 · 가로 넘침 0', g['sw'] <= g['vw'] + 1 and g['appSw'] <= g['vw'] + 1 and g['map']['w'] >= 360 - 20 and g['map']['h'] >= 240 and len(g['tabs']) == 4 and all(t['r'] <= g['vw'] + 1 and t['w'] > 60 for t in g['tabs']), g)
        s = st(pg)
        check(P + '17개 시·도 경로 + 도별 클러스터', s['geo']['provPaths'] == 17 and len(s['clusters']) >= 10, (s['geo'], len(s['clusters'])))
        # 클러스터가 지도 안에 있는지
        inside = pg.evaluate("""()=>{ const m=document.getElementById('rkV918MapWrap').getBoundingClientRect(); return [...document.querySelectorAll('#rkV918Pins .v918-cl')].every(b=>{const r=b.getBoundingClientRect(); return r.left>=m.left-6 && r.right<=m.right+6 && r.top>=m.top-6 && r.bottom<=m.bottom+6;}); }""")
        check(P + '360 도별 클러스터 모두 지도 안에 표시', inside is True, inside)
        k = click_cluster_label(pg, '서울')
        pg.wait_for_timeout(600)
        s1 = st(pg)
        check(P + '서울 드릴다운(구 25) · 가로 넘침 0', s1['level'] == 1 and s1['geo']['muniPaths'] == 25 and geom(pg)['sw'] <= 361, (k, s1['level'], s1['geo']))
        shot(pg, '06_admin_map_seoul_360.png')
        # 다시 탭 → 전국 (지금 확대한 서울 범위 칩을 다시 탭)
        pg.evaluate("()=>{ document.getElementById('rkV918Scope').click(); }")
        pg.wait_for_timeout(500)
        check(P + '서울 범위 칩 다시 탭 → 전국 복귀', st(pg)['level'] == 0, st(pg)['level'])
        pg.evaluate("()=>window.__rkV918.open('room')")
        pg.wait_for_timeout(1200)
        rm = st(pg)['room']
        gr = pg.evaluate("()=>{ const t=[...document.querySelectorAll('#rkV918CctvRow .v918-cctvtile')].map(x=>{const r=x.getBoundingClientRect(); return {x:Math.round(r.x), y:Math.round(r.y), w:Math.round(r.width), h:Math.round(r.height), r:Math.round(r.right)}}); return {t, sw:document.documentElement.scrollWidth, vw:innerWidth}; }")
        check(P + '상황실+CCTV 3채널 360 — 타일 3개 한 줄 · 화면 밖 넘침 0', rm['cctvTiles'] == 3 and len(gr['t']) == 3 and gr['t'][2]['r'] <= gr['vw'] and gr['sw'] <= gr['vw'] + 1, (rm, gr))
        check(P + '360 pageerror 0 · console.error 0', len(errs) == 0, errs[:5])
    finally:
        ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
#  D. 1280×720
# ══════════════════════════════════════════════════════════════════════════════
def run_1280(br):
    print('\n== 1280×720 ==', flush=True)
    P = '[1280] '
    ctx, pg, errs = mk(br, 1280, 720, admin=True)
    try:
        wait_items(pg, 20)
        open_app_via_profile(pg)
        pg.wait_for_timeout(700)
        g = geom(pg)
        check(P + '전국 지도 1280×720 꽉 참 · 가로 넘침 0', g['sw'] <= 1281 and g['map']['w'] >= 1240 and g['map']['h'] >= 380, g)
        s = st(pg)
        check(P + '17개 시·도 + 클러스터 + 4유형', s['geo']['provPaths'] == 17 and len(s['clusters']) >= 10 and all(t['n'] > 0 for t in s['types']), (s['geo'], len(s['clusters'])))
        shot(pg, '07_admin_map_1280.png')
        pg.evaluate("()=>{ document.querySelector('#rkV918Tabs [data-v918-tab=\"room\"]').click(); }")
        pg.wait_for_function("()=>window.__rkV918.state().room.cctvMedia>=3", timeout=12000)
        pg.wait_for_timeout(600)
        r = pg.evaluate("""()=>{ const cv=document.querySelector('.v918-cctv').getBoundingClientRect(); const sit=document.querySelector('.v918-sit').getBoundingClientRect(); const tiles=[...document.querySelectorAll('#rkV918CctvRow .v918-cctvtile')].map(x=>{const r=x.getBoundingClientRect(); return {w:Math.round(r.width), h:Math.round(r.height)}});
             return {cv:{w:Math.round(cv.width), h:Math.round(cv.height)}, sit:{x:Math.round(sit.x), w:Math.round(sit.width)}, tiles, sw:document.documentElement.scrollWidth, vw:innerWidth}; }""")
        check(P + '상황실+CCTV 3채널 PC 2열(왼 CCTV 3채널 세로 · 오른 상황실) · 넘침 0', r['sit']['x'] >= r['cv']['w'] - 4 and len(r['tiles']) == 3 and r['tiles'][0]['w'] > 250 and r['sw'] <= 1281, r)
        shot(pg, '08_admin_3ch_room_1280.png')
        check(P + '1280 pageerror 0 · console.error 0', len(errs) == 0, errs[:5])
    finally:
        ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
#  E. 145 고객 한 화면 지도(비관리자 · 상황실 비노출)
# ══════════════════════════════════════════════════════════════════════════════
def run_customer(br):
    print('\n== 412×915 고객(비관리자) 145 ==', flush=True)
    P = '[412 고객] '
    ctx, pg, errs = mk(br, 412, 915, admin=False)
    try:
        pg.wait_for_timeout(1000)
        r = pg.evaluate("""()=>{ const o=window.__rkV918.open('map'); const a=document.getElementById('rkV918App'); const t=window.__rkV918.state();
            return {openRes:o, appHidden:a.hidden, entries:t.entries, admin:t.admin, adminMenu:!!document.getElementById('rk909AdminMenu'), ctrl:!!document.getElementById('rk907Ctrl')}; }""")
        check(P + '145-1 고객은 전국 관제 지도·상황실 열기 불가(관리자 전용 · 진입 버튼 0)', r['openRes'] is False and r['appHidden'] is True and r['entries'] == {'adminBtn': False, 'tool': False, 'ctrlBtn': False} and r['admin'] is False, r)
        opened = pg.evaluate("""()=>window.__rkV918.openCustomer({my:{lat:37.3868,lng:126.8635}, driver:{lat:37.3988,lng:126.8525,name:'김민수',vehicle:'5톤 윙바디 · 82가0291',phone:'010-2222-3333'}, type:'tire', symptom:'빵구'})""")
        pg.wait_for_timeout(800)
        c = pg.evaluate("""()=>{ const c=document.getElementById('rkV918Cust'); const r=c.getBoundingClientRect(); const me=c.querySelector('.v918-pin.is-me'); const tr=c.querySelector('.v918-pin.is-truck'); const mr=me?me.getBoundingClientRect():null; const tq=tr?tr.getBoundingClientRect():null;
            const em=tr?tr.querySelector('em'):null; const txt=c.innerText.replace(/\\s+/g,' ').trim();
            return {hidden:c.hidden, w:Math.round(r.width), h:Math.round(r.height), me:!!me, truck:!!tr, truckPos:tq?{x:Math.round(tq.x),y:Math.round(tq.y)}:null, rot: em? em.style.transform:'',
              title:(document.getElementById('rkV918CustTitle')||{}).textContent, card:(document.getElementById('rkV918CustCard')||{}).textContent.replace(/\\s+/g,' ').trim(),
              hasCtrl:/상황실|전체 상황실|미배정 모아|전국 관제 지도/.test(txt), hasList:!!c.querySelector('.v918-card, .v918-cl'), sw:c.scrollWidth, vw:innerWidth}; }""")
        check(P + '145-2 고객 화면 = 한 화면 지도(전체 화면 · 지도 하나)', opened is True and c['hidden'] is False and c['w'] == 412 and c['h'] == 915, c)
        check(P + '145-3 내 위치 핀 + 오는 출동차 핀(유형 «빵구» 표시 · 방향 화살표)', c['me'] and c['truck'] and 'rotate(' in c['rot'] and '빵구' in c['card'] and '김민수' in c['card'], c)
        check(P + '145-4 고객 화면에 관제 상황실·전체 출동 목록 0', c['hasCtrl'] is False and c['hasList'] is False, c['hasCtrl'])
        shot(pg, '09_customer_map_412.png')
        pg.evaluate("()=>window.__rkV918.closeCustomer()")
        pg.wait_for_timeout(400)
        check(P + '고객 지도 닫기', pg.evaluate("()=>document.getElementById('rkV918Cust').hidden") is True)
        check(P + '고객 pageerror 0 · console.error 0', len(errs) == 0, errs[:5])
    finally:
        ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
#  F. 회귀 — v915 · v916 · v917 핵심
# ══════════════════════════════════════════════════════════════════════════════
def run_regression(br):
    print('\n== 회귀 (v915·v916·v917) 412 ==', flush=True)
    P = '[회귀] '
    ctx, pg, errs = mk(br, 412, 915, admin=True)
    try:
        api = pg.evaluate("()=>({rk915:!!window.__rk915, rk916:!!window.__rk916, rk916Docs:!!window.__rk916Docs, rk917:!!window.__rk917, rk909:!!window.__rk909Admin, rk913:!!window.__rk913, rk866:!!window.__rk866})")
        check(P + 'v915/v916/v917/v909/v913 모듈 로드', all(api.values()), api)
        s15 = pg.evaluate("()=>{ try{ return Object.keys(window.__rk915.state()||{}).length; }catch(e){ return -1; } }")
        check(P + 'v915 상태 API 정상', s15 > 0, s15)
        # v916 내 정보(프로필) + 내 서류함
        pg.evaluate("()=>{ window.__rk101.openProfile(); }")
        pg.wait_for_function("()=>{ const p=document.getElementById('rk101Profile'); return p && !p.hidden && !!(window.__rk907 && document.getElementById('rk907SitCard')); }", timeout=9000)
        pg.wait_for_timeout(500)
        v16 = pg.evaluate("""()=>{ const p=document.getElementById('rk101Profile'); const docs=window.__rk916Docs && window.__rk916Docs.state? (()=>{try{return window.__rk916Docs.state()}catch(e){return null}})():null; return {profile:!(!p||p.hidden), docsApi:!!window.__rk916Docs, sit:!!document.getElementById('rk907SitCard'), menu:!!document.getElementById('rk909AdminMenu'), menuBtns:document.querySelectorAll('#rk909AdminMenu .rk909-adm-btn').length}; }""")
        check(P + 'v916 내 정보 · 지금 돌아가는 상황 카드 · rk909 관리자 메뉴 유지', v16['profile'] and v16['docsApi'] and v16['sit'] and v16['menu'], v16)
        pg.evaluate("()=>{ window.__rk101.close && window.__rk101.close(); }")
        pg.wait_for_timeout(500)
        # v917 도로 CCTV 3탭 + 녹화/캡처/설정 3버튼
        pg.evaluate("()=>{ window.__talk.openView('cctv', {raw:''}); }")
        pg.wait_for_function("()=>window.__rk869 && window.__rk869.state().on", timeout=9000)
        pg.wait_for_function("()=>{ const s=window.__rk869.state(); return !s.loading && s.tiles.hw.length>=5 && s.tiles.hw.filter(t=>t.ready).length>=4 && !!document.getElementById('rk917CctvBar'); }", timeout=25000)
        pg.wait_for_timeout(500)
        c17 = pg.evaluate("()=>{ const s=window.__rk917.state(); const bar=[...document.querySelectorAll('#rk917CctvBar .rk917-cbtn')].map(b=>b.textContent.replace(/\\s+/g,' ').trim()); return {on:s.cctv.on, tabs:s.cctv.tabs.map(t=>t.t), bar, pauseHidden: !document.getElementById('rk917PauseBtn') || getComputedStyle(document.getElementById('rk917PauseBtn')).display==='none'}; }")
        check(P + 'v917 도로 CCTV 3탭(고속도로·전용도로·시내도로) + 녹화·캡처·설정 3버튼 유지', c17['on'] and c17['tabs'][:3] == ['고속도로', '전용도로', '시내도로'] and len(c17['bar']) == 3, c17)
        pg.evaluate("()=>{ window.__talk.openView('home', {raw:''}); }")
        pg.wait_for_timeout(700)
        # v913 접수 위저드 API 존재
        k13 = pg.evaluate("()=>Object.keys(window.__rk913||{}).length")
        check(P + 'v913 출동접수 모듈 유지', k13 > 0, k13)
        check(P + '회귀 pageerror 0 · console.error 0', len(errs) == 0, errs[:6])
    finally:
        ctx.close()


with sync_playwright() as pw:
    br = pw.chromium.launch(args=ARGS)
    try:
        run_admin_412(br)
        run_call_412(br)
        run_360(br)
        run_1280(br)
        run_customer(br)
        run_regression(br)
    finally:
        br.close()

ok = sum(1 for r in R if r['ok'])
fail = [r for r in R if not r['ok']]
print('\n══════════ v918 결과: %d PASS / %d FAIL (총 %d) ══════════' % (ok, len(fail), len(R)), flush=True)
for f in fail:
    print('  FAIL ' + f['name'] + ' -> ' + f['detail'][:300], flush=True)
print('SHOTS:', SHOTS, flush=True)
try:
    json.dump({'ver': '918', 'pass': ok, 'fail': len(fail), 'total': len(R), 'shots': SHOTS, 'results': R}, open(RESULT_JSON, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
except Exception as e:
    print('result json fail', e)
sys.exit(0 if not fail else 1)
