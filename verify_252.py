# -*- coding: utf-8 -*-
"""verify_252.py — 252번 CCTV 3단 터치 · 검은 여백 · LIFO 뒤로가기 · 핀치줌(이동) 로컬 검증
   규격: 412×915 · 360×700 · 1280×720 / 미리보기 캡처 최대 3장: /workspace/shots/v930_252_preview/
   사용: python3 verify_252.py [worktree]
"""
import os, sys, json, threading, functools, http.server, socketserver
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
os.environ.setdefault('TMPDIR', '/workspace/tmp/v930_252/tmp')
os.makedirs('/workspace/tmp/v930_252/tmp', exist_ok=True)
from playwright.sync_api import sync_playwright

HERE = sys.argv[1] if len(sys.argv) > 1 else '/workspace/tmp/wt-v930-252-cctv'
OUT = '/workspace/shots/v930_252_preview'
os.makedirs(OUT, exist_ok=True)
MEDIA = open('/workspace/tmp/v930_252/media/sample.webm', 'rb').read()
RESULT_JSON = os.path.join(HERE, '_verify_result_252.json')

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class Srv(socketserver.ThreadingTCPServer):
    daemon_threads = True; allow_reuse_address = True
    def handle_error(self, *a): pass
srv = Srv(('127.0.0.1', 0), functools.partial(Q, directory=HERE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = 'http://127.0.0.1:%d' % PORT

CORS_H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': '*', 'Access-Control-Max-Age': '600'}
NAMES = ['서해안고속도로 목감IC', '제2경인고속도로 조남JCT', '수원신갈IC 진입로', '영동고속도로 수암터널', '안산JC 합류부']
def cctv_items(n=5):
    return [{'name': NAMES[i], 'road': 'hw', 'lat': 37.33 + i * 0.01, 'lng': 126.86 + i * 0.01, 'distKm': round(0.8 + i * 1.3, 1),
             'format': 'WEBM', 'kind': 'mp4', 'url': 'https://cctv.its.go.kr/live/cam' + str(i) + '.webm',
             'stream': BASE + '/api/cctv/stream?url=https%3A%2F%2Fcctv.its.go.kr%2Flive%2Fcam' + str(i) + '.webm'} for i in range(n)]

def handle(route):
    req = route.request; url = req.url
    if '/api/' not in url and url.startswith(BASE):
        return route.continue_()
    if url.startswith(BASE) and not url.startswith(BASE + '/api/cctv'):
        return route.continue_()
    if req.method == 'OPTIONS':
        return route.fulfill(status=204, headers=CORS_H, body='')
    if '/api/cctv/stream' in url:
        return route.fulfill(status=200, content_type='video/webm', headers={**CORS_H, 'Cache-Control': 'no-store'}, body=MEDIA)
    if '/api/cctv' in url:
        return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS_H,
                             body=json.dumps({'ok': True, 'items': cctv_items(5), 'total': 5, 'count': 5}, ensure_ascii=False))
    return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS_H,
                         body=json.dumps({'ok': True, 'items': [], 'reply': '모의 답변', 'intent': 'chat', 'tool': 'none', 'command': '', 'params': {}, 'confidence': 1, 'needs_confirm': False, 'candidates': [], 'fallback': False}, ensure_ascii=False))

INIT = ("try{localStorage.setItem('rk_prelaunch_ok','4984');localStorage.setItem('rk_intro_seen_v1','1');"
        "localStorage.setItem('rk_admin_key_v1','4984');"
        "localStorage.removeItem('rk882_engine_v1');localStorage.removeItem('rk834_home_widgets_v1');"
        "localStorage.removeItem('rk_talk_favs_v1');localStorage.removeItem('rk101_profile_v1');"
        "localStorage.setItem('rk866_alert_on_v1','0');}catch(e){}")
ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required',
        '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream']

RES = []
def check(name, cond, ex=''):
    ok = bool(cond)
    RES.append({'name': name, 'ok': ok, 'ex': '' if ok else str(ex)[:300]})
    print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else ' :: ' + str(ex)[:300]), flush=True)

STATE_JS = r"""(() => {
  const id = (x) => document.getElementById(x);
  const fs = id('rk869Fs'), fv = id('rk869FsVid');
  const S = window.__rk917 ? window.__rk917.state() : null;
  const R = window.__rk869 ? window.__rk869.state() : null;
  const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) }; };
  const main = document.querySelector('#rk869Snap .rk869-sec[data-rk869-sec="hw"] .rk869-tile[data-rk869-slot="0"]');
  const tiles = [...document.querySelectorAll('#rk869Snap .rk869-sec[data-rk869-sec="hw"] .rk869-tile')];
  let fsContent = null;
  if (fs && !fs.hidden && fv) {
    const cs = getComputedStyle(fv); const W = innerWidth, H = innerHeight; const vw = fv.videoWidth || 0, vh = fv.videoHeight || 0;
    const t = fv.style.transform || '';
    const mz = /scale\(([-\d.]+)\)/.exec(t); const mt = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(t);
    const z = mz ? parseFloat(mz[1]) : 1, tx = mt ? parseFloat(mt[1]) : 0, ty = mt ? parseFloat(mt[2]) : 0;
    if (vw && vh) {
      const s = cs.objectFit === 'cover' ? Math.max(W / vw, H / vh) : Math.min(W / vw, H / vh);
      const cw = vw * s * z, ch = vh * s * z;
      fsContent = { fit: cs.objectFit, z, tx, ty, cw: Math.round(cw), ch: Math.round(ch),
        barTop: Math.round(Math.max(0, (H - ch) / 2 + ty)), barBottom: Math.round(Math.max(0, (H - ch) / 2 - ty)),
        barLeft: Math.round(Math.max(0, (W - cw) / 2 + tx)), barRight: Math.round(Math.max(0, (W - cw) / 2 - tx)) };
    } else fsContent = { fit: cs.objectFit, vw, vh };
  }
  const mv = main ? main.querySelector('video') : null;
  return {
    vw: innerWidth, vh: innerHeight, dpr: devicePixelRatio,
    view: (window.__talk && window.__talk.state.view) || '',
    stack: window.__talkRkStack ? window.__talkRkStack().keys : null,
    rootHidden: id('rk869Root') ? id('rk869Root').hidden : null,
    rk869On: document.documentElement.classList.contains('rk869-on'),
    fsOpen: !!(R && R.fs.open), fsHidden: fs ? fs.hidden : null, fsName: (id('rk869FsName') || {}).textContent || '',
    fsCls: fs ? fs.className : '', fsContent,
    fsClose: rect(id('rk869FsClose')), fsNameBox: rect(id('rk869FsName')), fsFitBtn: rect(id('rk917FsFit')), fsBar: rect(id('rk917FsBar')), fsHint: rect(id('rk917FsHint')),
    fsFitText: (id('rk917FsFit') || {}).textContent || '', fsFitPressed: id('rk917FsFit') ? id('rk917FsFit').getAttribute('aria-pressed') : null,
    badge: (() => { const b = id('rk917ZoomBadge'); return b ? { hidden: b.hidden, text: b.textContent } : null; })(),
    names: tiles.slice().sort((a, b) => Number(a.getAttribute('data-rk869-slot')) - Number(b.getAttribute('data-rk869-slot'))).map(t => ((t.querySelector('.rk869-name') || {}).textContent || '')),
    slots: tiles.map(t => t.getAttribute('data-rk869-slot')),
    mainName: main ? ((main.querySelector('.rk869-name') || {}).textContent || '') : '',
    mainReady: main ? main.getAttribute('data-ready') : null, mainDead: main ? main.getAttribute('data-dead') : null,
    mainLive: main ? !!main.__live : null,
    mainVideo: mv ? { rs: mv.readyState, paused: mv.paused, vw: mv.videoWidth, vh: mv.videoHeight } : null,
    mainMediaTf: main ? ((main.querySelector('.rk869-media') || {}).style || {}).transform || '' : '',
    rowStep: (window.__rk917 && window.__rk917.state().cctv) ? window.__rk917.state().cctv.zoom : null,
    zoom: window.__rk917 ? window.__rk917.state().cctv.zoom : null, pan: window.__rk917 ? window.__rk917.state().cctv.pan : null,
    fit: window.__rk917 ? window.__rk917.state().cctv.fsFit : null,
    wait4: tiles.filter(t => t.getAttribute('data-wait4') === '1').length,
    live: tiles.filter(t => !!t.__live).length,
    yScroll: window.scrollY || 0
  };
})()"""

def st(pg): return pg.evaluate(STATE_JS)

def run_viewport(b, w, h, label, touch, shots=None):
    print('\n==== %s (%dx%d) touch=%s ====' % (label, w, h, touch), flush=True)
    kw = dict(viewport={'width': w, 'height': h}, device_scale_factor=2 if w < 500 else 1)
    if touch:
        kw.update(is_mobile=True, has_touch=True, user_agent='Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36')
    ctx = b.new_context(**kw)
    pg = ctx.new_page(); pg.add_init_script(INIT); pg.route('**/*', handle)
    errs = []; cerrs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:240]))
    pg.on('console', lambda m: cerrs.append(m.text[:200]) if m.type == 'error' else None)
    pg.goto(BASE + '/talk.html?v=252verify', wait_until='domcontentloaded', timeout=60000)
    pg.wait_for_timeout(3200)
    ok_open = pg.evaluate("try{window.__talk.openView('cctv',{raw:''}); window.__talk.openGenuineCctv(''); true}catch(e){false}")
    pg.wait_for_timeout(4500)
    s0 = st(pg)
    check(label + ' 열림: 도로 CCTV 5분할 · 탭(고속도로) 활성', ok_open and s0['view'] == 'cctv' and s0['rk869On'] and not s0['rootHidden'], s0.get('view'))
    check(label + ' 처음부터 전체화면 아님', s0['fsOpen'] is False and s0['fsHidden'] is True, s0['fsOpen'])
    check(label + ' 5칸 영상 4창 라이브 연결 + 1칸 대기(동시 4창 제한)', s0['live'] == 4 and s0['wait4'] == 1, [s0['live'], s0['wait4']])
    check(label + ' 스택: 숨은 x:cctv-sheet 겹 없음 [view:cctv]', s0['stack'] == ['view:cctv'], s0['stack'])
    check(label + ' 메인 창 영상 재생 중', s0['mainVideo'] and s0['mainVideo']['rs'] >= 2 and s0['mainVideo']['vw'] == 640, s0['mainVideo'])
    if shots is not None and label.startswith('412'):
        pg.screenshot(path=OUT + '/01_cctv_list_412.png')

    # ── 1) 작은 창 1회 터치 → 상단 메인 창으로 즉시 교체 재생 ──
    old_main, old_s1 = s0['mainName'], s0['names'][1]
    # 작은 칸 1(슬롯1)의 가운데 위쪽(확대/녹화 버튼 아닌 비디오 면)을 1회 탭
    box = pg.evaluate("""(() => { const t = document.querySelector('#rk869Snap .rk869-sec[data-rk869-sec="hw"] .rk869-tile[data-rk869-slot="1"]'); const r = t.getBoundingClientRect(); return { x: r.left + r.width * 0.45, y: r.top + r.height * 0.42 }; })()""")
    if touch:
        pg.touchscreen.tap(box['x'], box['y'])
    else:
        pg.mouse.click(box['x'], box['y'])
    pg.wait_for_timeout(1200)
    s1 = st(pg)
    check(label + ' ①작은 창 1탭 → 메인 창 교체', s1['mainName'] == old_s1 and s1['mainName'] != old_main, [s1['mainName'], old_s1])
    check(label + ' ①교체된 메인 창 즉시 재생', s1['mainVideo'] and s1['mainVideo']['rs'] >= 2 and not s1['mainVideo']['paused'], s1['mainVideo'])
    check(label + ' ①작은 창 1회 탭이 전체화면을 열지 않음', s1['fsOpen'] is False, s1['fsOpen'])
    check(label + ' ①이전 메인은 그 작은 칸으로 내려감', s1['names'][1] == old_main, s1['names'])

    # ── 2) 상단 메인 창: 핀치 줌 확대/축소 + 끌어서 이동(팬) ──
    if touch:
        cdp0 = ctx.new_cdp_session(pg)
        def touch0(kind, pts):
            cdp0.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': p[0], 'y': p[1], 'id': i + 1} for i, p in enumerate(pts)]})
        mbox = pg.evaluate("""(() => { const t = document.querySelector('#rk869Snap .rk869-sec[data-rk869-sec="hw"] .rk869-tile[data-rk869-slot="0"]'); const r = t.getBoundingClientRect(); return { cx: r.left + r.width / 2, cy: r.top + r.height * 0.45, w: r.width, h: r.height }; })()""")
        cx, cy = mbox['cx'], mbox['cy']
        touch0('touchStart', [(cx - 30, cy), (cx + 30, cy)])
        for d in (45, 60, 75, 90):
            touch0('touchMove', [(cx - d, cy), (cx + d, cy)])
            pg.wait_for_timeout(40)
        touch0('touchEnd', [])
        pg.wait_for_timeout(600)
        m1 = st(pg)
        check(label + ' ②메인 창 핀치 확대(1×→약 3×)', (m1['zoom'] or {}).get('main', 0) > 1.5 and 'scale(' in (m1['mainMediaTf'] or ''), [m1['zoom'], m1['mainMediaTf']])
        check(label + ' ②메인 창 핀치 직후 전체화면 안 열림(오작동 0)', m1['fsOpen'] is False, m1['fsOpen'])
        # 끌어서 이동
        px0 = m1['pan']['main']['x']
        touch0('touchStart', [(cx, cy)])
        for dx in (-20, -45, -70, -95):
            touch0('touchMove', [(cx + dx, cy)])
            pg.wait_for_timeout(40)
        touch0('touchEnd', [])
        pg.wait_for_timeout(600)
        m2 = st(pg)
        check(label + ' ②메인 창 끌어서 이동(팬)', abs(m2['pan']['main']['x'] - px0) > 15 and 'translate(' in (m2['mainMediaTf'] or ''), [px0, m2['pan']['main'], m2['mainMediaTf']])
        check(label + ' ②메인 창 끌기 직후 전체화면 안 열림(오작동 0)', m2['fsOpen'] is False, m2['fsOpen'])
        # 핀치 축소 → 1× 복귀
        touch0('touchStart', [(cx - 100, cy), (cx + 100, cy)])
        for d in (80, 60, 45, 30):
            touch0('touchMove', [(cx - d, cy), (cx + d, cy)])
            pg.wait_for_timeout(40)
        touch0('touchEnd', [])
        pg.wait_for_timeout(500)
        m3 = st(pg)
        check(label + ' ②메인 창 핀치 축소 → 1× 복귀 · 이동 0', abs((m3['zoom'] or {}).get('main', 9) - 1) < 0.05 and m3['mainMediaTf'] == '', [m3['zoom'], m3['mainMediaTf']])
        cdp0.detach()
        pg.wait_for_timeout(600)
    else:
        pg.evaluate("try{window.__rk917.setZoom('main', 2)}catch(e){}")
        pg.wait_for_timeout(300)
        mbox = pg.evaluate("""(() => { const t = document.querySelector('#rk869Snap .rk869-sec[data-rk869-sec="hw"] .rk869-tile[data-rk869-slot="0"]'); const r = t.getBoundingClientRect(); return { cx: r.left + r.width / 2, cy: r.top + r.height * 0.45 }; })()""")
        pg.mouse.move(mbox['cx'], mbox['cy']); pg.mouse.down()
        for dy in (20, 45, 70):
            pg.mouse.move(mbox['cx'], mbox['cy'] + dy); pg.wait_for_timeout(40)
        pg.mouse.up(); pg.wait_for_timeout(500)
        m2 = st(pg)
        check(label + ' ②(PC) 메인 창 확대+마우스 끌기 이동', (m2['zoom'] or {}).get('main', 0) > 1.5 and (abs(m2['pan']['main']['x']) > 10 or abs(m2['pan']['main']['y']) > 10), [m2['zoom'], m2['pan']['main']])
        check(label + ' ②(PC) 끌기 직후 전체화면 안 열림', m2['fsOpen'] is False, m2['fsOpen'])
        pg.wait_for_timeout(600)
    # 작은 창 → 메인 교체 시 확대·이동은 새 메인 기준으로 초기화
    box2 = pg.evaluate("""(() => { const t = document.querySelector('#rk869Snap .rk869-sec[data-rk869-sec="hw"] .rk869-tile[data-rk869-slot="2"]'); const r = t.getBoundingClientRect(); return { x: r.left + r.width * 0.45, y: r.top + r.height * 0.42 }; })()""")
    if touch: pg.touchscreen.tap(box2['x'], box2['y'])
    else: pg.mouse.click(box2['x'], box2['y'])
    pg.wait_for_timeout(1000)
    m4 = st(pg)
    check(label + ' ①다른 작은 창(3번) 1탭 → 메인 교체 + 확대·이동 초기화', m4['mainName'] == s0['names'][2] and (m4['zoom'] or {}).get('main', 0) == 1 and m4['mainMediaTf'] == '', [m4['mainName'], m4['zoom'], m4['mainMediaTf']])

    # ── 2) 상단 메인 창 1회 터치 → 전체 세로 화면 ──
    curMain = m4['mainName']
    mb = pg.evaluate("""(() => { const t = document.querySelector('#rk869Snap .rk869-sec[data-rk869-sec="hw"] .rk869-tile[data-rk869-slot="0"]'); const r = t.getBoundingClientRect(); return { x: r.left + r.width * 0.42, y: r.top + r.height * 0.62 }; })()""")
    if touch:
        pg.touchscreen.tap(mb['x'], mb['y'])
    else:
        pg.mouse.click(mb['x'], mb['y'])
    pg.wait_for_timeout(1200)
    s2 = st(pg)
    check(label + ' ③메인 창 1탭 → 전체 세로 화면 열림', s2['fsOpen'] is True and s2['fsHidden'] is False, [s2['fsOpen'], s2['fsHidden']])
    check(label + ' ③전체화면 이름 = 메인 창 카메라', s2['fsName'] == curMain, [s2['fsName'], curMain])
    fc = s2['fsContent'] or {}
    check(label + ' ③전체화면이 화면 100% (0,0 ~ 꽉 참)', s2['fsClose'] and s2['fsClose']['bottom'] <= h, s2.get('fsClose'))
    check(label + ' ③기본 꽉 채움(object-fit: cover)', fc.get('fit') == 'cover', fc.get('fit'))
    check(label + ' ③위·아래 검은 여백 0px (cover)', fc.get('barTop') == 0 and fc.get('barBottom') == 0, fc)
    check(label + ' ③좌우 빈틈 0px', fc.get('barLeft') == 0 and fc.get('barRight') == 0, fc)
    # 버튼·이름표 가림 0 : 모두 화면 안 + 서로 겹치지 않음
    def overlap(a, b):
        if not a or not b: return 0
        x = min(a['right'], b['right']) - max(a['x'], b['x']); y = min(a['bottom'], b['bottom']) - max(a['y'], b['y'])
        return max(0, x) * max(0, y)
    btn, close, nameb, bar = s2['fsFitBtn'], s2['fsClose'], s2['fsNameBox'], s2['fsBar']
    inside = all(r and r['x'] >= 0 and r['y'] >= 0 and r['right'] <= w and r['bottom'] <= h and r['w'] > 10 and r['h'] > 10 for r in [btn, close, bar])
    check(label + ' ③버튼 모두 화면 안(잘림 0) · 닫기 44px↑ · 토글 44px↑', inside and close['h'] >= 44 and btn['h'] >= 44, [btn, close, bar])
    check(label + ' ③겹침 0: 토글바↔닫기·이름표', overlap(bar, close) == 0 and overlap(bar, nameb) == 0, [overlap(bar, close), overlap(bar, nameb)])
    check(label + ' ③[화면 맞춤] 버튼 글자·상태', s2['fsFitText'] == '화면 맞춤' and s2['fsFitPressed'] == 'false', [s2['fsFitText'], s2['fsFitPressed']])
    check(label + ' 스택: [view:cctv, rk917cctvfs]', s2['stack'] == ['view:cctv', 'rk917cctvfs'], s2['stack'])
    if shots is not None and label.startswith('412'):
        pg.screenshot(path=OUT + '/02_fullscreen_fill_412.png')

    # ── 3) 화면 맞춤 토글 → 원본 비율(contain) → 다시 꽉 채움 ──
    if touch: pg.touchscreen.tap(btn['x'] + btn['w'] / 2, btn['y'] + btn['h'] / 2)
    else: pg.mouse.click(btn['x'] + btn['w'] / 2, btn['y'] + btn['h'] / 2)
    pg.wait_for_timeout(700)
    s3 = st(pg); fc3 = s3['fsContent'] or {}
    check(label + ' ③[화면 맞춤] 1탭 → contain 전환', fc3.get('fit') == 'contain' and s3['fsFitText'] == '꽉 채움' and s3['fsFitPressed'] == 'true', [fc3.get('fit'), s3['fsFitText']])
    check(label + ' ③맞춤 모드: 전체 프레임 보임(좌우 빈틈 0 · 위아래는 남음)', fc3.get('barLeft') == 0 and fc3.get('barRight') == 0 and fc3.get('ch', 0) > 0, fc3)
    check(label + ' ③맞춤 모드에서도 전체화면 유지(닫힘 0)', s3['fsOpen'] is True and s3['stack'] == ['view:cctv', 'rk917cctvfs'], s3['stack'])
    if shots is not None and label.startswith('412'):
        pg.screenshot(path=OUT + '/03_fullscreen_fit_412.png')
    btn3 = s3['fsFitBtn']
    if touch: pg.touchscreen.tap(btn3['x'] + btn3['w'] / 2, btn3['y'] + btn3['h'] / 2)
    else: pg.mouse.click(btn3['x'] + btn3['w'] / 2, btn3['y'] + btn3['h'] / 2)
    pg.wait_for_timeout(600)
    s4 = st(pg); fc4 = s4['fsContent'] or {}
    check(label + ' ③다시 꽉 채움 → cover · 여백 0', fc4.get('fit') == 'cover' and fc4.get('barTop') == 0 and fc4.get('barBottom') == 0 and s4['fsFitText'] == '화면 맞춤', [fc4.get('fit'), fc4.get('barTop')])

    # ── 4) 핀치줌 + 이동(팬) — 터치 기기만 ──
    if touch:
        cdp = ctx.new_cdp_session(pg)
        def touch(kind, pts):
            cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': p[0], 'y': p[1], 'id': i + 1} for i, p in enumerate(pts)]})
        cx, cy = w / 2, h / 2
        touch('touchStart', [(cx - 40, cy), (cx + 40, cy)])
        for d in (60, 80, 100, 120):
            touch('touchMove', [(cx - d, cy), (cx + d, cy)])
            pg.wait_for_timeout(40)
        touch('touchEnd', [])
        pg.wait_for_timeout(500)
        s5 = st(pg); fc5 = s5['fsContent'] or {}
        check(label + ' ②전체화면 핀치 확대 (1×→약 3×, 상한 3×)', (s5['zoom'] or {}).get('fs', 0) > 1.5, s5['zoom'])
        check(label + ' ②확대 중에도 전체화면 안 닫힘', s5['fsOpen'] is True and s5['stack'] == ['view:cctv', 'rk917cctvfs'], s5['stack'])
        check(label + ' ②확대 후에도 위·아래 빈틈 0', fc5.get('barTop') == 0 and fc5.get('barBottom') == 0, fc5)
        check(label + ' ②확대 배율 표시(배지)', s5['badge'] and s5['badge']['text'].endswith('×'), s5['badge'])
        # 한 손가락 끌어 이동
        x0 = s5['pan']['fs']['x']
        touch('touchStart', [(cx, cy)])
        for dx in (-30, -60, -90, -120):
            touch('touchMove', [(cx + dx, cy)])
            pg.wait_for_timeout(40)
        touch('touchEnd', [])
        pg.wait_for_timeout(400)
        s6 = st(pg); fc6 = s6['fsContent'] or {}
        check(label + ' ②전체화면 끌어서 이동(팬)', abs(s6['pan']['fs']['x']) > 20 and s6['pan']['fs']['x'] != x0, [x0, s6['pan']])
        check(label + ' ②이동해도 빈 곳(검은 여백) 안 생김', fc6.get('barLeft') == 0 and fc6.get('barTop') == 0 and fc6.get('barBottom') == 0, fc6)
        check(label + ' ②이동 후에도 전체화면 유지', s6['fsOpen'] is True, s6['fsOpen'])
        # 줄이기 (핀치 인)
        touch('touchStart', [(cx - 110, cy), (cx + 110, cy)])
        for d in (90, 70, 50, 30, 11):
            touch('touchMove', [(cx - d, cy), (cx + d, cy)])
            pg.wait_for_timeout(40)
        touch('touchEnd', [])
        pg.wait_for_timeout(500)
        s7 = st(pg)
        check(label + ' ②핀치 축소 → 1× 복귀', abs((s7['zoom'] or {}).get('fs', 9) - 1) < 0.05, s7['zoom'])
        cdp.detach()

    # ── 5) 뒤로가기 1: 전체 세로 → 5분할(메인 창) ──
    pg.evaluate("history.back()")
    pg.wait_for_timeout(1500)
    s8 = st(pg)
    check(label + ' ④뒤로1: 전체 세로 → 5분할(메인 창) 복귀', s8['fsOpen'] is False and s8['fsHidden'] is True and s8['view'] == 'cctv' and s8['rk869On'], [s8['fsOpen'], s8['view']])
    check(label + ' ④뒤로1 뒤 메인 창 카메라 유지', s8['mainName'] == curMain, [s8['mainName'], curMain])
    check(label + ' ④뒤로1 뒤 스택 [view:cctv]', s8['stack'] == ['view:cctv'], s8['stack'])
    # ── 6) 뒤로가기 2: 5분할 → 홈 ──
    pg.evaluate("history.back()")
    pg.wait_for_timeout(1500)
    s9 = st(pg)
    check(label + ' ④뒤로2: 5분할 → 홈 (목록에 머묾 0 · 바로 홈)', s9['view'] == 'home' and s9['rootHidden'] is True and s9['stack'] == [], [s9['view'], s9['rootHidden'], s9['stack']])
    # ── 7) 뒤로가기 3: 홈에서 한 번 더 → 앱 밖 이탈 0, 홈 유지 ──
    pg.evaluate("history.back()")
    pg.wait_for_timeout(1000)
    s10 = st(pg)
    check(label + ' ④뒤로3: 홈 유지(앱 밖 이탈 0)', s10['view'] == 'home' and pg.url.startswith(BASE + '/talk.html'), [s10['view'], pg.url])
    # ── 8) 다시 열기 → 전체화면을 «탭»으로 닫기 → 스택·히스토리 동기화(뒤로 1번 = 홈) ──
    pg.evaluate("try{window.__talk.openView('cctv',{raw:''}); window.__talk.openGenuineCctv('');}catch(e){}")
    pg.wait_for_timeout(4200)
    s11 = st(pg)
    mb = pg.evaluate("""(() => { const t = document.querySelector('#rk869Snap .rk869-sec[data-rk869-sec="hw"] .rk869-tile[data-rk869-slot="0"]'); const r = t.getBoundingClientRect(); return { x: r.left + r.width * 0.42, y: r.top + r.height * 0.6 }; })()""")
    if touch: pg.touchscreen.tap(mb['x'], mb['y'])
    else: pg.mouse.click(mb['x'], mb['y'])
    pg.wait_for_timeout(1000)
    s12 = st(pg)
    check(label + ' 재진입: 메인 1탭 → 전체화면 다시 열림', s12['fsOpen'] is True and s12['stack'] == ['view:cctv', 'rk917cctvfs'], [s12['fsOpen'], s12['stack']])
    # 가운데(영상) 1탭 = 닫힘 (핀치·끌기 아님)
    if touch: pg.touchscreen.tap(w / 2, h / 2)
    else: pg.mouse.click(w / 2, h / 2)
    pg.wait_for_timeout(1300)
    s13 = st(pg)
    check(label + ' 전체화면 «탭» 1회 → 닫힘(5분할)', s13['fsOpen'] is False and s13['view'] == 'cctv', [s13['fsOpen'], s13['view']])
    check(label + ' 탭으로 닫힘 뒤 스택·히스토리 동기화 [view:cctv]', s13['stack'] == ['view:cctv'], s13['stack'])
    pg.evaluate("history.back()")
    pg.wait_for_timeout(1500)
    s14 = st(pg)
    check(label + ' 탭으로 닫은 뒤 «뒤로 1번» = 홈 (먹통 0)', s14['view'] == 'home' and s14['stack'] == [], [s14['view'], s14['stack']])

    # ── 9) 작은 창 ⤢ 버튼 → 전체화면 → 뒤로 1번 → 5분할 (기존 통로도 LIFO 유지) ──
    pg.evaluate("try{window.__talk.openView('cctv',{raw:''}); window.__talk.openGenuineCctv('');}catch(e){}")
    pg.wait_for_timeout(4200)
    s15 = st(pg)
    ex = pg.evaluate("""(() => { const t = document.querySelector('#rk869Snap .rk869-sec[data-rk869-sec="hw"] .rk869-tile[data-rk869-slot="2"]'); const b = t.querySelector('.rk869-expand'); if (!b || b.hidden) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, name: (t.querySelector('.rk869-name') || {}).textContent || '' }; })()""")
    if ex:
        if touch: pg.touchscreen.tap(ex['x'], ex['y'])
        else: pg.mouse.click(ex['x'], ex['y'])
        pg.wait_for_timeout(1000)
        s16 = st(pg)
        check(label + ' ⑤작은 창 ⤢ → 그 카메라 전체화면', s16['fsOpen'] is True and s16['fsName'] == ex['name'] and s16['stack'] == ['view:cctv', 'rk917cctvfs'], [s16['fsOpen'], s16['fsName'], s16['stack']])
        pg.evaluate("history.back()"); pg.wait_for_timeout(1500)
        s17 = st(pg)
        check(label + ' ⑤⤢ 전체화면 → 뒤로 1번 = 5분할', s17['fsOpen'] is False and s17['view'] == 'cctv', [s17['fsOpen'], s17['view']])
    else:
        check(label + ' ⑤⤢ 버튼 노출', False, 'expand 버튼 없음')
    # ── 10) 전체화면 ✕ 버튼으로 닫기 → 스택·히스토리 동기화 → 뒤로 1번 = 홈 ──
    mb2 = pg.evaluate("""(() => { const t = document.querySelector('#rk869Snap .rk869-sec[data-rk869-sec="hw"] .rk869-tile[data-rk869-slot="0"]'); const r = t.getBoundingClientRect(); return { x: r.left + r.width * 0.42, y: r.top + r.height * 0.6 }; })()""")
    if touch: pg.touchscreen.tap(mb2['x'], mb2['y'])
    else: pg.mouse.click(mb2['x'], mb2['y'])
    pg.wait_for_timeout(1000)
    s18 = st(pg)
    check(label + ' ⑥메인 1탭 → 다시 전체화면', s18['fsOpen'] is True, s18['fsOpen'])
    xb = s18['fsClose']
    if touch: pg.touchscreen.tap(xb['x'] + xb['w'] / 2, xb['y'] + xb['h'] / 2)
    else: pg.mouse.click(xb['x'] + xb['w'] / 2, xb['y'] + xb['h'] / 2)
    pg.wait_for_timeout(1200)
    s19 = st(pg)
    check(label + ' ⑥전체화면 ✕ 1탭 → 닫힘(5분할)', s19['fsOpen'] is False and s19['view'] == 'cctv', [s19['fsOpen'], s19['view']])
    check(label + ' ⑥✕ 닫기 뒤 스택 [view:cctv]', s19['stack'] == ['view:cctv'], s19['stack'])
    pg.evaluate("history.back()"); pg.wait_for_timeout(1500)
    s20 = st(pg)
    check(label + ' ⑥✕ 닫은 뒤 «뒤로 1번» = 홈', s20['view'] == 'home' and s20['stack'] == [], [s20['view'], s20['stack']])

    check(label + ' 페이지 오류 0', len(errs) == 0, errs[:3])
    ctx.close()
    return s0

with sync_playwright() as p:
    b = p.chromium.launch(args=ARGS)
    run_viewport(b, 412, 915, '412×915', True, shots=OUT)
    run_viewport(b, 360, 700, '360×700', True)
    run_viewport(b, 1280, 720, '1280×720', False)
    b.close()

fails = [r for r in RES if not r['ok']]
summary = {'total': len(RES), 'pass': len(RES) - len(fails), 'fail': len(fails), 'fails': fails}
try:
    open(RESULT_JSON, 'w', encoding='utf-8').write(json.dumps(summary, ensure_ascii=False, indent=1))
except Exception as e:
    print('json save fail', e)
print('\n==== %d PASS / %d FAIL ====' % (summary['pass'], summary['fail']))
sys.exit(1 if fails else 0)
