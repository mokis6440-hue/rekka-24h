# -*- coding: utf-8 -*-
"""v905b(79b) — 79번 레키 3D 팝아웃 드래그 구슬 «시각 다듬기» 최종 캡처 (실제 talk.html 홈 화면 위)
사용: python3 shoot_v905_orb.py            → 6규격 홈 캡처 + 412 필수 4장 + 클로즈업
      python3 shoot_v905_orb.py 412x915    → 한 규격만
산출: /workspace/shots/v905_rekki_orb_v2/
  01_orb_clean_popout_412.png · 02_orb_closeup_clean_412.png · 03_orb_crane_hero_412.png · 04_orb_dragged_left_412.png
  05_home_orb_{spec}.png (6규격) · 06..09_closeup_*.png (412 확대 컷)
"""
import os, sys, json, time, threading, functools, http.server, socketserver
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
from playwright.sync_api import sync_playwright

HERE = '/workspace/tmp/wt-v905-rekki-orb'
OUT = '/workspace/shots/v905_rekki_orb_v2'
SPECS = {'412x915': (412, 915), '412x790': (412, 790), '360x800': (360, 800), '360x700': (360, 700),
         '1280x720': (1280, 720), '1920x1080': (1920, 1080)}

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class Srv(socketserver.ThreadingTCPServer):
    daemon_threads = True; allow_reuse_address = True
    def handle_error(self, *a): pass

def shoot(spec):
    VW, VH = SPECS[spec]
    IS_PHONE = VW < 900
    D = 72 if IS_PHONE else 84
    os.makedirs(OUT, exist_ok=True)
    srv = Srv(('127.0.0.1', 0), functools.partial(Q, directory=HERE))
    PORT = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    BASE = 'http://127.0.0.1:%d/talk.html?v=905b' % PORT
    UA_AND = 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
    ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--use-fake-ui-for-media-stream',
            '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required']
    INIT = ("try{localStorage.setItem('rk_prelaunch_ok','4984');localStorage.setItem('rk_intro_seen_v1','1');"
            "if(!sessionStorage.getItem('rk905b_seed')){sessionStorage.setItem('rk905b_seed','1');localStorage.removeItem('rk905_orb_v1');"
            "localStorage.removeItem('rk882_engine_v1');localStorage.removeItem('rk834_home_widgets_v1');"
            "localStorage.removeItem('rk_talk_favs_v1');localStorage.removeItem('rk846_theme_v1');"
            "localStorage.removeItem('rk815t_receipt_v1');localStorage.removeItem('rk872_nav_app_v1');"
            "localStorage.removeItem('rk101_profile_v1');}}catch(e){}")

    def routes(ctx):
        f200 = lambda body='{}': (lambda r: r.fulfill(status=200, content_type='application/json; charset=utf-8', body=body))
        ctx.route('**cloudflareinsights.com/**', lambda r: r.fulfill(status=200, content_type='text/plain', body=''))
        ctx.route('**rekka-ai-proxy.mokis6440.workers.dev/**', f200('{"ok":true,"reply":"ok"}'))
        ctx.route('**/api/geo/where**', f200(json.dumps({'ok': True, 'name': '목감동', 'gu': '시흥시', 'city': '시흥시'}, ensure_ascii=False)))
        ctx.route('**/api/cctv**', f200('{"ok":true,"items":[]}'))
        ctx.route('**/api/**', f200('{"ok":true,"items":[]}'))
        ctx.route('**nominatim.openstreetmap.org/**', f200('[]'))
        ctx.route('**router.project-osrm.org/**', f200('{"code":"Ok","routes":[]}'))
        ctx.route('**tile.openstreetmap.org/**', lambda r: r.abort())

    def wait_state(pg, js, timeout=10, poll=100):
        t0 = time.time()
        while time.time() - t0 < timeout:
            try:
                if pg.evaluate(js): return True
            except Exception: pass
            pg.wait_for_timeout(poll)
        return False

    def rect_crop(st, pad=72):
        r = st['rect']
        x = max(0, r['x'] - pad); y = max(0, r['y'] - pad)
        return {'x': x, 'y': y, 'width': min(st['vw'] - x, r['w'] + 2 * pad), 'height': min(st['vh'] - y, r['h'] + 2 * pad)}

    with sync_playwright() as pw:
        br = pw.chromium.launch(headless=True, args=ARGS)
        ctx = br.new_context(viewport={'width': VW, 'height': VH}, device_scale_factor=2 if IS_PHONE else 1,
                             has_touch=IS_PHONE, is_mobile=IS_PHONE, user_agent=(UA_AND if IS_PHONE else None),
                             geolocation={'latitude': 37.3868, 'longitude': 126.8636},
                             permissions=['geolocation', 'camera', 'microphone'],
                             locale='ko-KR', timezone_id='Asia/Seoul', color_scheme='light')
        ctx.add_init_script(INIT); routes(ctx)
        pg = ctx.new_page()
        pg.goto(BASE, wait_until='load', timeout=60000)
        wait_state(pg, "()=>!!window.__rkOrb && window.__rkOrb.state().on===true", 20)
        pg.wait_for_timeout(1500)
        pg.evaluate("()=>window.__rkOrb.stopCycle()")
        pg.evaluate("()=>window.__rkOrb.resetPos()")
        pg.evaluate("()=>window.__rkOrb.setState('base')")
        pg.wait_for_timeout(300)

        # ── 01 깨끗한 팝아웃 피크 (WAAPI 로 1.83s 지점 고정) ──
        pg.evaluate("""()=>{var p=document.querySelector('#rkOrb .rk-orb__pop'); var a=p.getAnimations()[0]; if(a){a.pause(); a.currentTime=1830;}}""")
        pg.wait_for_timeout(200)
        st = pg.evaluate("()=>window.__rkOrb.state()")
        pg.screenshot(path=os.path.join(OUT, '05_home_orb_%s.png' % spec))
        if spec == '412x915':
            pg.screenshot(path=os.path.join(OUT, '01_orb_clean_popout_412.png'))
            pg.screenshot(path=os.path.join(OUT, '02_orb_closeup_clean_412.png'), clip=rect_crop(st, 62))
        pg.evaluate("""()=>{var p=document.querySelector('#rkOrb .rk-orb__pop'); var a=p.getAnimations()[0]; if(a){a.play();}}""")

        # ── 02 물구나무 ──
        pg.evaluate("()=>window.__rkOrb.setState('handstand')")
        pg.wait_for_timeout(520)
        st2 = pg.evaluate("()=>window.__rkOrb.state()")
        if spec == '412x915':
            pg.screenshot(path=os.path.join(OUT, '06_closeup_handstand_412.png'), clip=rect_crop(st2, 72))

        # ── 03 신규 공식 크레인 영웅(35_rollover_crane_lift_white 컷아웃) 작업 연출 ──
        pg.evaluate("()=>window.__rkOrb.setState('base')")
        pg.wait_for_timeout(200)
        pg.evaluate("()=>window.__rkOrb.work('견적서 제작 중', 4200)")
        wait_state(pg, "()=>{var s=window.__rkOrb.state(); return s.workPhase==='lift' && s.rope && s.rope.h <= s.ring*0.3;}", 5, 60)
        # 팝아웃 피크 프레임으로 고정 — 크레인 영웅 온몸이 보이게
        pg.evaluate("""()=>{var p=document.querySelector('#rkOrb .rk-orb__pop'); var a=p.getAnimations()[0]; if(a){a.pause(); a.currentTime=1830;}}""")
        pg.wait_for_timeout(200)
        st3 = pg.evaluate("()=>window.__rkOrb.state()")
        if spec == '412x915':
            pg.screenshot(path=os.path.join(OUT, '03_orb_crane_hero_412.png'))
            r = st3['rect']; b = st3['badge']
            y0 = max(0, min(b['y'] - 26, r['y'] - 96)); x0 = max(0, min(r['x'] - 96, b['x'] - 24))
            pg.screenshot(path=os.path.join(OUT, '07_closeup_crane_412.png'),
                          clip={'x': x0, 'y': y0, 'width': min(VW - x0, D + 190), 'height': min(VH - y0, D + 215)})
        pg.evaluate("()=>window.__rkOrb.stopWork()")
        pg.wait_for_timeout(300)

        # ── 04 실제 드래그 → 왼쪽 자석 스냅 ──
        pg.evaluate("()=>window.__rkOrb.resetPos()")
        pg.evaluate("()=>window.__rkOrb.setState('base')")
        pg.wait_for_timeout(250)
        s0 = pg.evaluate("()=>window.__rkOrb.state()")
        cx = s0['rect']['x'] + s0['rect']['w'] / 2; cy = s0['rect']['y'] + s0['rect']['h'] / 2
        tx = max(70, VW * 0.13); ty = min(VH - 170, cy + (80 if cy < VH * 0.55 else -70))
        pg.mouse.move(cx, cy); pg.mouse.down()
        for i in range(1, 15):
            pg.mouse.move(cx + (tx - cx) * i / 14, cy + (ty - cy) * i / 14)
            pg.wait_for_timeout(16)
        pg.mouse.up()
        wait_state(pg, "()=>{var s=window.__rkOrb.state(); return s.spring===false && Math.abs(s.tilt)<0.2;}", 9)
        pg.wait_for_timeout(200)
        pg.evaluate("""()=>{var p=document.querySelector('#rkOrb .rk-orb__pop'); var a=p.getAnimations()[0]; if(a){a.pause(); a.currentTime=1830;}}""")
        pg.wait_for_timeout(200)
        st4 = pg.evaluate("()=>window.__rkOrb.state()")
        if spec == '412x915':
            pg.screenshot(path=os.path.join(OUT, '04_orb_dragged_left_412.png'))
            pg.screenshot(path=os.path.join(OUT, '08_closeup_dragged_left_412.png'), clip=rect_crop(st4, 62))
        print('SHOT', spec, json.dumps({'side': st4['side'], 'rect': st4['rect'], 'state': st4['state']}, ensure_ascii=False), flush=True)
        br.close()

if __name__ == '__main__':
    arg = sys.argv[1] if len(sys.argv) > 1 else 'all'
    if arg == 'all':
        for s in SPECS: shoot(s)
    else: shoot(arg)
