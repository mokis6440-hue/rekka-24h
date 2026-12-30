# -*- coding: utf-8 -*-
"""v905 — 79번 «레키 전용 3D 팝아웃 드래그 구슬» 로컬 6규격 실클릭 전수 검증
사용: python3 verify_v905_orb.py 412x915   (또는 all)
검증: 412×915 · 412×790 · 360×800 · 360×700 · 1280×720 · 1920×1080
  · pageerror 0 · console.error 0 · 가로 넘침 0
  · 3D 팝아웃(clip-path 30%↔60% + translateZ, 로봇이 링 밖으로) · 물구나무/비보잉 · 경광등 · 앞머리 바람
  · 대기 모션 8종 순환(누워쉬기·인사·윙크·생각중·응원·물구나무·비보잉·기본)
  · 실제 드래그 → 관성 기울기 → 좌/우 가장자리 자석 스냅 → localStorage → 새로고침 위치 유지
  · 1탭 = 말로 다 한다(연속 음성) · 등 크레인 work(label, ms) 하강→들어올림→복귀 · openExternal 5종
"""
import os, sys, json, time, threading, functools, http.server, socketserver, subprocess, re
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
from playwright.sync_api import sync_playwright

HERE = '/workspace/tmp/wt-v905-rekki-orb'
OUT = '/workspace/shots/v905_rekki_orb_v2'
RES = '/workspace/tmp/_v905b_res'
SPECS = {'412x915': (412, 915), '412x790': (412, 790), '360x800': (360, 800), '360x700': (360, 700),
         '1280x720': (1280, 720), '1920x1080': (1920, 1080)}

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class Srv(socketserver.ThreadingTCPServer):
    daemon_threads = True; allow_reuse_address = True
    def handle_error(self, *a): pass

def run(spec):
    VW, VH = SPECS[spec]
    IS_PHONE = VW < 900
    os.makedirs(OUT, exist_ok=True); os.makedirs(RES, exist_ok=True)
    srv = Srv(('127.0.0.1', 0), functools.partial(Q, directory=HERE))
    PORT = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    BASE = 'http://127.0.0.1:%d/talk.html?v=905b' % PORT
    UA_AND = 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
    ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--use-fake-ui-for-media-stream',
            '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--js-flags=--max-old-space-size=448']
    INIT = ("try{localStorage.setItem('rk_prelaunch_ok','4984');localStorage.setItem('rk_intro_seen_v1','1');"
            "if(!sessionStorage.getItem('rk905b_seed')){sessionStorage.setItem('rk905b_seed','1');localStorage.removeItem('rk905_orb_v1');"
            "localStorage.removeItem('rk882_engine_v1');localStorage.removeItem('rk834_home_widgets_v1');"
            "localStorage.removeItem('rk_talk_favs_v1');localStorage.removeItem('rk846_theme_v1');"
            "localStorage.removeItem('rk815t_receipt_v1');localStorage.removeItem('rk872_nav_app_v1');"
            "localStorage.removeItem('rk101_profile_v1');}}catch(e){}")

    R = {}; FAILS = []
    def check(n, c, ex=''):
        key = '[%s] %s' % (spec, n)
        R[key] = bool(c)
        if not c: FAILS.append(key)
        print(('PASS ' if c else 'FAIL ') + key + ('' if c else ' :: ' + str(ex)[:420]), flush=True)

    def routes(ctx):
        def f200(body='{}', ct='application/json; charset=utf-8'):
            return lambda r: r.fulfill(status=200, content_type=ct, body=body)
        ctx.route('**cloudflareinsights.com/**', lambda r: r.fulfill(status=200, content_type='text/plain', body=''))
        ctx.route('**rekka-ai-proxy.mokis6440.workers.dev/**', f200('{"ok":true,"reply":"ok"}'))
        ctx.route('**/api/geo/where**', f200(json.dumps({'ok': True, 'name': '목감동', 'gu': '시흥시', 'city': '시흥시'}, ensure_ascii=False)))
        ctx.route('**/api/cctv**', f200('{"ok":true,"items":[]}'))
        ctx.route('**/api/**', f200('{"ok":true,"items":[]}'))
        ctx.route('**nominatim.openstreetmap.org/**', f200('[]'))
        ctx.route('**router.project-osrm.org/**', f200('{"code":"Ok","routes":[]}'))
        ctx.route('**tile.openstreetmap.org/**', lambda r: r.abort())

    errs = []; cerrs = []
    def attach(pg):
        pg.on('pageerror', lambda e: errs.append(str(e)[:220]))
        pg.on('console', lambda m: cerrs.append(m.text[:220]) if m.type == 'error' else None)

    def wait_state(pg, js, timeout=10, poll=150):
        t0 = time.time()
        while time.time() - t0 < timeout:
            try:
                if pg.evaluate(js): return True
            except Exception: pass
            pg.wait_for_timeout(poll)
        return False

    def shot(pg, name, clip=None, res=True):
        path = os.path.join(RES if res else OUT, name)
        try:
            if clip: pg.screenshot(path=path, clip=clip, timeout=30000)
            else: pg.screenshot(path=path, timeout=30000)
            return path
        except Exception as e:
            print('SHOT-FAIL', name, str(e)[:120], flush=True); return None

    with sync_playwright() as pw:
        br = pw.chromium.launch(headless=True, args=ARGS)
        ctx = br.new_context(viewport={'width': VW, 'height': VH}, device_scale_factor=2 if IS_PHONE else 1,
                             has_touch=IS_PHONE, is_mobile=IS_PHONE, user_agent=(UA_AND if IS_PHONE else None),
                             geolocation={'latitude': 37.3868, 'longitude': 126.8636},
                             permissions=['geolocation', 'camera', 'microphone'],
                             locale='ko-KR', timezone_id='Asia/Seoul', color_scheme='light')
        ctx.add_init_script(INIT); routes(ctx)
        pg = ctx.new_page(); attach(pg)
        pg.goto(BASE, wait_until='load', timeout=60000)
        ok_boot = wait_state(pg, "()=>!!window.__rkOrb && !!document.getElementById('rkOrb') && window.__rkOrb.state().on===true", 20)
        pg.wait_for_timeout(1200)
        check('01 부팅 · __rkOrb 생성 · #rkOrb 표시', ok_boot)

        st = pg.evaluate("()=>window.__rkOrb.state()")
        D = st['ring']
        check('02 구슬 지름(폰 72px · PC 84px)', (abs(D - (84 if not IS_PHONE else 72)) <= 1), D)
        check('03 구슬 화면 안 + 링 온전', st['rect']['x'] >= 0 and st['rect']['x'] + st['rect']['w'] <= VW - 0.5 and st['rect']['y'] >= 0,
              st['rect'])
        ov = pg.evaluate("()=>({r:getComputedStyle(document.getElementById('rkOrb')).overflow, s:getComputedStyle(document.querySelector('#rkOrb .rk-orb__stage')).overflow})")
        check('04 overflow: visible (프레임 브레이크)', ov['r'] == 'visible' and ov['s'] == 'visible', ov)
        hov = pg.evaluate("()=>({sw:document.documentElement.scrollWidth, iw:innerWidth, bsw:document.body.scrollWidth})")
        check('05 가로 넘침 0', hov['sw'] <= hov['iw'] and hov['bsw'] <= hov['iw'], hov)

        # ── 79b ③ 기본 Y — «≡ 전체»(#rk848CellAll) 버튼과 팝아웃 로봇까지 절대 안 겹친다 ──
        pos79 = pg.evaluate("""()=>{ var s=window.__rkOrb.state(); var c=document.getElementById('rk848CellAll'); var r=c?c.getBoundingClientRect():null;
            var reach=s.ring*0.30; var o=s.rect;  /* 팝아웃 상자 = 링 상자 ±0.30D (중심 반경 0.782D − 반지름 0.5D) */
            var ov = r && r.width>8 && r.height>8 ? !(o.x - reach >= r.right || o.x + o.w + reach <= r.left || o.y - reach >= r.bottom || o.y + o.h + reach <= r.top) : null;
            return {def:s.def, side:s.side, rect:o, reach:+reach.toFixed(1), cell: r?{x:+r.x.toFixed(1),y:+r.y.toFixed(1),w:+r.width.toFixed(1),h:+r.height.toFixed(1)}:null, overlap:ov}; }""")
        check('05b 기본 자리(def·right) — «≡ 전체» 버튼과 겹침 0 (팝아웃 반경 포함)',
              pos79['def'] is True and pos79['side'] == 'right' and pos79['cell'] is not None and pos79['overlap'] is False, pos79)

        # ── 대기 모션 8종 정의 + 자동 순환 ──
        names = pg.evaluate("()=>window.__rkOrb.states()")
        check('06 대기 모션 8종(기본·인사·누워쉬기·윙크·생각중·응원·물구나무·비보잉)',
              names == ['base', 'greet', 'lounging', 'wink', 'thinking', 'cheer', 'handstand', 'bboy'], names)
        if spec == '412x915':
            a0 = pg.evaluate("()=>window.__rkOrb.state()")
            changed = wait_state(pg, "()=>window.__rkOrb.state().state!=='base' && window.__rkOrb.state().auto===true", 6)
            a1 = pg.evaluate("()=>window.__rkOrb.state()")
            check('07 자동 순환(가만히 둬도 다음 모션으로)', changed and a0['auto'] and a1['state'] != 'base', (a0['state'], a1['state']))
        else:
            check('07 자동 순환(auto=true)', st['auto'] is True)

        # ── 팝아웃 사이클 측정 (3.8초) ──
        pg.evaluate("()=>window.__rkOrb.stopCycle()")
        pg.evaluate("()=>window.__rkOrb.setState('base')")
        pg.wait_for_timeout(250)
        cyc = pg.evaluate("""() => new Promise(res => {
            var p = document.querySelector('#rkOrb .rk-orb__pop');
            var pct = s => { var m = /circle\\(([0-9.]+)%/.exec(s || ''); return m ? +m[1] : -1; };
            var min = 999, max = -1, minW = 9999, maxW = -1, t0 = performance.now();
            var iv = setInterval(function () {
                var cs = getComputedStyle(p); var v = pct(cs.clipPath); var w = p.getBoundingClientRect().width;
                if (v >= 0) { min = Math.min(min, v); max = Math.max(max, v); }
                minW = Math.min(minW, w); maxW = Math.max(maxW, w);
                if (performance.now() - t0 > 4100) { clearInterval(iv); res({minPct: min, maxPct: max, minW: +minW.toFixed(1), maxW: +maxW.toFixed(1)}); }
            }, 60);
        })""")
        check('08 3D 팝아웃 — 원 안(클립 30%대) ↔ 밖으로(클립 60%대) 왕복', cyc['minPct'] <= 32 and cyc['maxPct'] >= 58, cyc)
        check('09 팝아웃 피크 — 로봇 상자 링의 1.4배 이상 밖으로', cyc['maxW'] >= D * 1.4 and cyc['maxW'] > cyc['minW'] + 10, (cyc, D))

        # 피크 프레임 고정(시각 검증 · 412 캡처 01)
        pg.evaluate("()=>window.__rkOrb.peakPop(true)")
        pg.wait_for_timeout(150)
        stp = pg.evaluate("()=>window.__rkOrb.state()")
        check('10 팝아웃 피크 프레임 — 로봇 링 밖 (상자 > 링×1.4)', stp['pop']['w'] >= D * 1.4 and stp['pop']['x'] < stp['rect']['x'] and stp['pop']['y'] < stp['rect']['y'], (stp['pop'], stp['rect']))
        if spec == '412x915':
            shot(pg, '01_orb_popout_412.png')
            shot(pg, '_z01_popout_crop.png', clip={'x': max(0, stp['rect']['x'] - 60), 'y': max(0, stp['rect']['y'] - 60),
                 'width': min(VW - max(0, stp['rect']['x'] - 60), D + 120), 'height': min(VH - max(0, stp['rect']['y'] - 60), D + 120)}, res=True)
        pg.evaluate("()=>window.__rkOrb.peakPop(false)")
        pg.wait_for_timeout(120)

        # ── 경광등 ──
        anim = pg.evaluate("""()=>{ var q=s=>{var e=document.querySelector('#rkOrb '+s); return e?getComputedStyle(e).animationName:''};
            return {sweep:q('.rk-orb__sweep'), flare:q('.rk-orb__flare'), halo:q('.rk-orb__halo')}; }""")
        check('11 주황 경광등 상시 — 회전 스윕 + 플레어 + 헤일로', anim['sweep'] == 'rkOrbSpin' and anim['flare'] == 'rkOrbFlare' and anim['halo'] == 'rkOrbHalo', anim)
        # ── 79b ① 가짜 앞머리 선 완전 삭제 ──
        hair79 = pg.evaluate("""()=>{ var n=document.querySelectorAll('#rkOrb .rk-orb__hair').length;
            var sv=document.querySelectorAll('#rkOrb .rk-orb__hair svg, #rkOrb #rkOrbHairG').length;
            var html=document.getElementById('rkOrb').innerHTML; return {n:n, svg:sv, hasGrad: html.indexOf('rkOrbHairG')>=0, hasGlow: html.indexOf('rk-orb__hair')>=0}; }""")
        check('12 가짜 단색 앞머리 선(.rk-orb__hair) 완전 삭제 — 공식 마스코트 앞머리만', hair79['n'] == 0 and hair79['svg'] == 0 and not hair79['hasGrad'] and not hair79['hasGlow'], hair79)
        # ── 79b ② 흰 링은 캐릭터 뒤(z 2 < stage 4) · «렉카연대» 알약은 맨 위(z 6) ──
        z79 = pg.evaluate("""()=>{ var g=s=>+getComputedStyle(document.querySelector('#rkOrb '+s)).zIndex||0;
            var b=getComputedStyle(document.querySelector('#rkOrb .rk-orb__brand')); var c=getComputedStyle(document.querySelector('#rkOrb .rk-orb__char'));
            return {ring:g('.rk-orb__ring'), stage:g('.rk-orb__stage'), brand:g('.rk-orb__brand'),
                    brandColor:b.color, brandWeight:+b.fontWeight, brandSize:+parseFloat(b.fontSize).toFixed(2), brandBg:b.backgroundImage, brandRadius:b.borderRadius,
                    charT:c.transform, charY:getComputedStyle(document.getElementById('rkOrb')).getPropertyValue('--char-y').trim()}; }""")
        check('12b 흰 링이 캐릭터 뒤(z ring < stage) — 링이 눈·눈썹·입을 가로지르지 않는다', z79['ring'] < z79['stage'] and z79['stage'] >= 4, z79)
        check('12c «렉카연대» = 로얄블루 알약 + 흰 볼드(가장 위 z 6 · 글자 7px 이상)',
              z79['brand'] > z79['stage'] and 'linear-gradient' in z79['brandBg'] and 'rgb(255, 255, 255)' in z79['brandColor']
              and z79['brandWeight'] >= 800 and z79['brandSize'] >= 7.0 and float(z79['brandRadius'].replace('px','') or 0) >= 8, z79)
        check('12d 캐릭터 살짝 위로(--char-y 음수 → translateY 적용)', z79['charY'].startswith('-') and ('matrix' in z79['charT']), z79['charT'])

        # ── 모션 8종 전환 ──
        exp_vid = {'greet': '01_wave_greet.webm', 'wink': '10_wink.webm', 'cheer': '04_cheer_beacon.webm'}
        exp_img = {'base': 'orb_base.webp', 'lounging': 'orb_lounging.webp', 'thinking': 'orb_thinking.webp',
                   'handstand': 'orb_handstand.webp', 'bboy': 'orb_bboy.webp'}
        ok_states = []; bad_states = []
        for k in names:
            pg.evaluate("(k)=>window.__rkOrb.setState(k)", k)
            if k in exp_vid:
                okv = wait_state(pg, "()=>{var s=window.__rkOrb.state(); return s.vidOn===true && s.vidReady>=2;}", 5)
                pg.wait_for_timeout(260)
                s2 = pg.evaluate("()=>window.__rkOrb.state()")
                good = okv and (exp_vid[k] in s2['vidSrc']) and s2['vidTime'] > 0.03 and s2['state'] == k
                (ok_states if good else bad_states).append((k, s2['vidSrc'], s2['vidTime'], s2['vidOn']))
            else:
                pg.wait_for_timeout(220)
                s2 = pg.evaluate("()=>window.__rkOrb.state()")
                good = s2['imgOn'] and (exp_img[k] in s2['imgSrc']) and s2['state'] == k
                (ok_states if good else bad_states).append((k, s2['imgSrc'], s2['imgOn']))
        check('13 모션 8종 전환(스틸 5 + 투명 알파 영상 3 실제 재생)', len(bad_states) == 0 and len(ok_states) == 8, bad_states)

        # ── 물구나무 · 비보잉 (원 테두리 밖) ──
        pg.evaluate("()=>window.__rkOrb.setState('handstand')")
        pg.wait_for_timeout(520)
        hs = pg.evaluate("""()=>{ var p=document.querySelector('#rkOrb .rk-orb__pop'); var cs=getComputedStyle(p); var r=p.getBoundingClientRect();
            var st=window.__rkOrb.state(); return {anim:cs.animationName, clip:cs.clipPath, w:+r.width.toFixed(1), top:+r.top.toFixed(1), img:st.imgSrc, ring:st.rect}; }""")
        check('14 물구나무 — 14_handstand_wave + 링 밖(흔들 균형) 애니', hs['anim'] == 'rkOrbHandstand' and 'orb_handstand' in hs['img'] and hs['w'] >= hs['ring']['w'] * 1.4 and hs['top'] < hs['ring']['y'], hs)
        if spec == '412x915':
            shot(pg, '02_orb_handstand_412.png')
            shot(pg, '_z02_handstand_crop.png', clip={'x': max(0, hs['ring']['x'] - 60), 'y': max(0, hs['ring']['y'] - 70),
                 'width': min(VW - max(0, hs['ring']['x'] - 60), D + 120), 'height': min(VH - max(0, hs['ring']['y'] - 70), D + 140)}, res=True)
        pg.evaluate("()=>window.__rkOrb.setState('bboy')")
        pg.wait_for_timeout(400)
        bb = pg.evaluate("""()=>{ var p=document.querySelector('#rkOrb .rk-orb__pop'); var cs=getComputedStyle(p); var r=p.getBoundingClientRect(); var st=window.__rkOrb.state();
            return {anim:cs.animationName, w:+r.width.toFixed(1), img:st.imgSrc}; }""")
        check('15 비보잉 — 16_handstand_bboy + 링 밖 애니', bb['anim'] == 'rkOrbBboy' and 'orb_bboy' in bb['img'] and bb['w'] >= D * 1.4, bb)

        # ── 실제 드래그: 관성 기울기 → 왼쪽 가장자리 자석 스냅 ──
        pg.evaluate("()=>window.__rkOrb.setState('base')")
        pg.evaluate("()=>window.__rkOrb.resetPos()")
        pg.wait_for_timeout(250)
        s0 = pg.evaluate("()=>window.__rkOrb.state()")
        cx = s0['rect']['x'] + s0['rect']['w'] / 2; cy = s0['rect']['y'] + s0['rect']['h'] / 2
        pg.mouse.move(cx, cy)
        pg.mouse.down()
        steps = 14
        tx = max(70, VW * 0.14); ty = min(VH - 170, cy + (120 if cy < VH * 0.55 else -90))
        max_tilt = 0; saw_drag_class = False; saw_wind_flip = None
        for i in range(1, steps + 1):
            xx = cx + (tx - cx) * i / steps; yy = cy + (ty - cy) * i / steps
            pg.mouse.move(xx, yy)
            pg.wait_for_timeout(16)
            if i in (6, 10):
                m = pg.evaluate("""()=>{ var s=window.__rkOrb.state(); var el=document.getElementById('rkOrb');
                    return {tilt:Math.abs(s.tilt), drag:s.drag, moved:s.moved, cls:el.classList.contains('is-drag'), wind:s.windFlip}; }""")
                max_tilt = max(max_tilt, m['tilt']); saw_drag_class = saw_drag_class or m['cls']
                saw_wind_flip = m['wind']
        mid = pg.evaluate("()=>window.__rkOrb.state()")
        check('16 드래그 중 — 따라오고 관성 기울기 + 바람 줄무늬(is-drag · 왼쪽으로 끌면 --wind-flip 1)', saw_drag_class and max_tilt >= 1.5 and mid['moved'] and saw_wind_flip == '1', (max_tilt, saw_drag_class, saw_wind_flip, mid['x'], mid['y']))
        pg.mouse.up()
        pg.wait_for_timeout(40)
        after = pg.evaluate("()=>window.__rkOrb.state()")
        settled = wait_state(pg, "()=>window.__rkOrb.state().spring===false && Math.abs(window.__rkOrb.state().tilt) < 0.2", 9)
        se = pg.evaluate("()=>window.__rkOrb.state()")
        gapL = se['rect']['x']
        check('17 손 떼면 왼쪽 가장자리 자석 스냅 (안전 여백 26px±2)', settled and se['side'] == 'left' and after['spring'] is True and abs(se['rect']['x'] - D * 0.36) <= 2.0 and se['rect']['x'] + se['rect']['w'] <= VW, (se['rect'], se['side'], D * 0.36))
        check('18 스냅 후 기울기 0 복귀(스프링)', abs(se['tilt']) < 0.2, se['tilt'])
        ls = pg.evaluate("()=>localStorage.getItem('rk905_orb_v1')")
        try: lsj = json.loads(ls or '{}')
        except Exception: lsj = {}
        check('19 localStorage 위치 저장(left · yf)', lsj.get('side') == 'left' and abs(float(lsj.get('yf', 0)) * VH - se['y']) <= 2.5, ls)
        if spec == '412x915':
            shot(pg, '04_orb_dragged_left_412.png')
            shot(pg, '_z04_left_crop.png', clip={'x': 0, 'y': max(0, se['rect']['y'] - 80), 'width': min(VW, D + 130), 'height': min(VH - max(0, se['rect']['y'] - 80), D + 160)}, res=True)

        # ── 새로고침 후 위치 유지 ──
        pg.reload(wait_until='load', timeout=60000)
        wait_state(pg, "()=>!!window.__rkOrb && window.__rkOrb.state().on===true", 20)
        pg.wait_for_timeout(600)
        sr = pg.evaluate("()=>window.__rkOrb.state()")
        check('20 새로고침 후 위치 유지(왼쪽 · 같은 높이)', sr['side'] == 'left' and abs(sr['rect']['x'] - se['rect']['x']) <= 1.5 and abs(sr['y'] - se['y']) <= 2.5, (sr['side'], sr['rect'], sr['y'], se['y']))

        # ── 등 크레인 work(): 하강 → 배지 들어올림 → 복귀 (기본 자리 오른쪽에서) ──
        pg.evaluate("()=>window.__rkOrb.resetPos()")
        pg.evaluate("()=>window.__rkOrb.setState('base')")
        pg.wait_for_timeout(250)
        w0 = pg.evaluate("()=>window.__rkOrb.state().state")
        # 하강 완료(로프가 1.5em 만큼 내려옴) 시점을 페이지 안에서 20ms 폴링으로 포착 — 느린 1920 렌더에서도 결정적
        wd = pg.evaluate("""() => new Promise(res => {
            var o = window.__rkOrb; var ok = o.work('견적서 제작 중', 2200); var t0 = performance.now();
            var iv = setInterval(function () {
                var s = o.state();
                if ((s.workPhase === 'down' && s.rope && s.rope.h >= s.ring * 1.35) || performance.now() - t0 > 2600) {
                    clearInterval(iv); s._okw = ok; res(s);
                }
            }, 20);
        })""")
        okw = wd.get('_okw')
        # 들어올림 완료(로프 0.2em 로 짧아짐)까지 폴링
        wait_state(pg, "()=>{var s=window.__rkOrb.state(); return s.workPhase==='lift' && s.rope && s.rope.h <= s.ring*0.3;}", 5, 60)
        pg.wait_for_timeout(120)
        wl = pg.evaluate("()=>window.__rkOrb.state()")
        attrs = pg.evaluate("()=>{var e=document.getElementById('rkOrb'); return {work:e.getAttribute('data-working'), phase:e.getAttribute('data-work-phase'), label:e.getAttribute('data-work-label'), cls:e.className};}")
        check('23 work() 하강 — 크레인 줄 내려오고 배지 아래(작업 라벨)', okw and wd['working'] and wd['workPhase'] == 'down' and wd['badgeText'] == '견적서 제작 중' and wd['rope']['h'] >= D * 1.35 and attrs['work'] == '1', (wd['workPhase'], wd['rope'], wd['badgeText'], attrs))
        check('24 work() 들어올림 — 훅이 배지를 위로(로프 짧아지고 배지 y 상승)', wl['workPhase'] == 'lift' and wl['rope']['h'] <= wd['rope']['h'] * 0.4 and wl['badge']['y'] <= wd['badge']['y'] - 45 and wl['badge']['w'] >= 60 and wl['badge']['h'] >= 18, (wd['badge'], wl['badge'], wd['rope'], wl['rope']))
        if spec == '412x915':
            shot(pg, '03_orb_crane_work_412.png')
            shot(pg, '_z03_crane_crop.png', clip={'x': max(0, wl['rect']['x'] - 100), 'y': max(0, wl['badge']['y'] - 30),
                 'width': min(VW - max(0, wl['rect']['x'] - 100), D + 190), 'height': min(VH - max(0, wl['badge']['y'] - 30), D + 210)}, res=True)
        ended = wait_state(pg, "()=>{var s=window.__rkOrb.state(); return s.working===false && s.workPhase===null;}", 5)
        pg.wait_for_timeout(250)
        we = pg.evaluate("()=>{var s=window.__rkOrb.state(); return {state:s.state, working:s.working, phase:s.workPhase, cls:document.getElementById('rkOrb').className};}")
        check('25 work() 끝 — 원래 모션 복귀 · 크레인 클래스 정리', ended and we['working'] is False and we['state'] == w0 and ('is-working' not in we['cls']) and ('is-crane-down' not in we['cls']), we)
        # ── 79b ④ 작업 연출 = 신규 공식 크레인 영웅 컷아웃(35_rollover_crane_lift_white → orb_crane.webp) ──
        pg.evaluate("()=>window.__rkOrb.work('견적서 제작 중', 1600)")
        wait_state(pg, "()=>{var i=document.querySelector('#rkOrb .rk-orb__img'); return i && i.complete && i.naturalWidth===512 && window.__rkOrb.state().state==='crane';}", 5, 80)
        pg.wait_for_timeout(120)
        crane79 = pg.evaluate("""()=>{ var o=window.__rkOrb; var el=document.getElementById('rkOrb'); var img=el.querySelector('.rk-orb__img');
            var s=o.state(); var cs=getComputedStyle(img);
            var out={st:s.state, ds:el.getAttribute('data-state'), src:s.imgSrc, on:s.imgOn, nw:img.naturalWidth, nh:img.naturalHeight, op:cs.opacity};
            o.stopWork(); return out; }""")
        pg.wait_for_timeout(200)
        check('24b 작업 연출 = 공식 35_rollover_crane_lift_white 컷아웃 orb_crane.webp (512² 로드 · 표시)',
              crane79['st'] == 'crane' and crane79['ds'] == 'crane' and 'orb_crane.webp' in crane79['src']
              and crane79['on'] is True and crane79['nw'] == 512 and crane79['nh'] == 512, crane79)
        assets79 = pg.evaluate("""()=>{ return Promise.all(['assets/rekki-orb/orb_crane.webp','assets/rekki-orb/33_smartkey_white.jpg','assets/rekki-orb/34_rollover_haul_white.jpg','assets/rekki-orb/35_rollover_crane_lift_white.jpg','assets/rekki-orb/orb_smartkey.webp','assets/rekki-orb/orb_haul.webp'].map(function(u){ return fetch(u,{method:'HEAD'}).then(function(r){return r.status;}).catch(function(){return 0;}); })); }""")
        check('24c 신규 공식 크레인/전복 자산 6종 로컬 존재(200)', all(x == 200 for x in assets79), assets79)
        # rkorb:work 이벤트 훅
        pg.evaluate("()=>window.dispatchEvent(new CustomEvent('rkorb:work', {detail:{label:'보관함 저장', ms: 1200}}))")
        pg.wait_for_timeout(250)
        ev = pg.evaluate("()=>window.__rkOrb.state()")
        check('26 window 이벤트 rkorb:work 훅', ev['working'] and ev['badgeText'] == '보관함 저장', (ev['working'], ev['badgeText']))
        pg.evaluate("()=>window.__rkOrb.stopWork()")
        pg.wait_for_timeout(200)

        # ── 외부 앱 원터치 링크 ──
        ext = pg.evaluate("""()=>{ var o=window.__rkOrb; return {names:o.externalNames, naver:o.externalHref('네이버'), tmap:o.externalHref('티맵'),
            kakao:o.externalHref('카카오맵'), yt:o.externalHref('유튜브'), tel:o.externalHref('전화 1599-4984')}; }""")
        tmap_ok = ext['tmap'].startswith('intent:#Intent;scheme=tmap;package=com.skt.tmap.ku') if IS_PHONE else ext['tmap'].startswith('https://www.tmap.co.kr')
        check('27 외부 앱 5종 링크(네이버·티맵·카카오맵·유튜브·전화 1599-4984)',
              ext['names'] == ['네이버', '티맵', '카카오맵', '유튜브', '전화 1599-4984'] and ext['naver'] == 'https://www.naver.com/' and tmap_ok
              and ext['kakao'] == 'https://map.kakao.com/' and ext['yt'] == 'https://www.youtube.com/' and ext['tel'] == 'tel:15994984', ext)
        calls = pg.evaluate("""()=>{ window.__openCalls=[]; window.__anchorCalls=[];
            window.open=function(u){ window.__openCalls.push(String(u)); return {closed:false}; };
            try{ HTMLAnchorElement.prototype.click=function(){ if(this.getAttribute && this.getAttribute('data-rkorb-link')){ window.__anchorCalls.push(this.getAttribute('href')); return; } return undefined; }; }catch(e){}
            var a=window.__rkOrb.openExternal('네이버'); var b=window.__rkOrb.openExternal('유튜브'); var c=window.__rkOrb.openExternal('카카오맵');
            var d=window.__rkOrb.openExternal('전화 1599-4984'); var e=window.__rkOrb.openExternal('티맵');
            return {open:window.__openCalls.slice(), anchor:window.__anchorCalls.slice(), ok:[a.ok,b.ok,c.ok,d.ok,e.ok], hrefs:[a.href,b.href,c.href,d.href,e.href], names:[a.name,b.name,c.name,d.name,e.name]}; }""")
        if IS_PHONE:
            ok_ext = (calls['open'] == ['https://www.naver.com/', 'https://www.youtube.com/', 'https://map.kakao.com/']
                      and calls['anchor'][0] == 'tel:15994984'
                      and len(calls['anchor']) == 2 and calls['anchor'][1].startswith('intent:#Intent;scheme=tmap;package=com.skt.tmap.ku')
                      and all(calls['ok']))
        else:
            ok_ext = (calls['open'] == ['https://www.naver.com/', 'https://www.youtube.com/', 'https://map.kakao.com/', 'https://www.tmap.co.kr/']
                      and calls['anchor'] == ['tel:15994984'] and all(calls['ok']))
        check('28 openExternal 실행 — https 3종 window.open · 전화 tel: 링크 클릭 · 티맵 intent/tmap', ok_ext, calls)
        tost = pg.evaluate("()=>{var t=document.querySelector('#rkOrb .rk-orb__toast'); var r=t.getBoundingClientRect(); return {on:t.classList.contains('is-on'), txt:t.textContent, x:r.x, right:r.right, vw:innerWidth};}")
        check('29 외부 앱 토스트 — 화면 안(가장자리 잘림 0)', tost['on'] and '여는 중' in tost['txt'] and tost['x'] >= 0 and tost['right'] <= VW + 0.5, tost)

        # ── 1탭 = 말로 다 한다(연속 음성) ──
        pg.evaluate("()=>{ try{ window.__talk.setContinuous(false); }catch(e){} }")
        pg.wait_for_timeout(400)
        c0 = pg.evaluate("()=>!!(window.__talk && window.__talk.state.continuous)")
        sv = pg.evaluate("()=>window.__rkOrb.state()")
        rx = sv['rect']['x'] + sv['rect']['w'] / 2; ry = sv['rect']['y'] + sv['rect']['h'] / 2
        if IS_PHONE:
            pg.touchscreen.tap(rx, ry)
        else:
            pg.mouse.click(rx, ry)
        opened = wait_state(pg, "()=>!!(window.__talk && window.__talk.state.continuous)", 5)
        pg.wait_for_timeout(500)
        vroot = pg.evaluate("""()=>{ var r=document.getElementById('rk104Root'); if(!r) return {has:false};
            var cs=getComputedStyle(r); return {has:true, hidden:r.hidden, disp:cs.display, vis:cs.visibility, op:cs.opacity, stage:r.getAttribute('data-stage')}; }""")
        check('21 1탭 → 말로 다 한다(연속 음성) 열림', (not c0) and opened and vroot.get('has') and vroot.get('hidden') is False and vroot.get('disp') != 'none', (c0, opened, vroot))
        # 이미 켜져 있으면 끄지 않는다
        lt = pg.evaluate("()=>window.__rkOrb.openVoice()")
        pg.wait_for_timeout(250)
        still = pg.evaluate("()=>!!(window.__talk && window.__talk.state.continuous)")
        check('22 음성 화면이 이미 켜져 있으면 1탭은 끄지 않음(already)', lt == 'already' and still is True, (lt, still))
        pg.evaluate("()=>{ try{ window.__talk.setContinuous(false); }catch(e){} }")
        pg.wait_for_timeout(500)


        # ── 최종: 에러 0 ──
        pg.wait_for_timeout(300)
        check('30 pageerror 0', len(errs) == 0, errs[:3])
        check('31 console.error 0', len(cerrs) == 0, cerrs[:3])
        br.close()

    total = len(R); passed = sum(1 for v in R.values() if v)
    print('RESULT %s  PASS %d / %d  FAIL %d' % (spec, passed, total, total - passed), flush=True)
    with open(os.path.join(RES, 'result_%s.json' % spec), 'w', encoding='utf-8') as f:
        json.dump({'spec': spec, 'pass': passed, 'total': total, 'fails': FAILS, 'results': R, 'errs': errs[:5], 'cerrs': cerrs[:5]}, f, ensure_ascii=False)
    return 0 if not FAILS else 1

if __name__ == '__main__':
    arg = sys.argv[1] if len(sys.argv) > 1 else '412x915'
    if arg == 'all':
        rc = 0
        for s in SPECS:
            r = subprocess.run([sys.executable, __file__, s])
            rc = rc or r.returncode
        sys.exit(rc)
    sys.exit(run(arg))
