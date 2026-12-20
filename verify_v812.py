# -*- coding: utf-8 -*-
"""v812 검증 — 4묶음 + steering
  ① 파란 원조 레키 캐릭터 슬롯(character:'blue') 1:1 라이브 모션(단일 <video> · 무대↔큰 아바타) + 반응 파장(idle 1↔1.04 · listen/speak .96↔1.08)
  ② 채팅방 UI 마감(사람 아이콘 삭제 · 파장 말풍선 통합 · 타건음 입력칸 안 · 힌트 손잡이 아래 10~12px)
  ③ 전 화면 100% 확장(입력창 위 경계) · 은은한 ‹ › 화살표 · 폰 뒤로가기 무조건 역순(LIFO)
  ④ CCTV 실폰 마감 12건(전체화면 상단 1줄·1번 창 삭제·에러 즉시 해제·검색창 잘림·레키 핀 원형·녹화 중 1줄·
     지도 상단 반경 배지/＋− 삭제/◎⤢ 우측 상단/[전체·고속도로·국도] 필터 탭/[일반|위성]/지도 톡 전체창·
     컨트롤 바 옅게→선명·핀치/더블탭 100~300%·비율 자동 정렬)
  + steering: 2-1 목록 잘림 0(412·360) · [재생 중] 라이브 도트+미니 파장 · 2-2 설명서 까만 폴백 버그 수정
  사용: python3 verify_v812.py          (로컬)
       LIVE=1 python3 verify_v812.py   (실서버 + CDN 해시 대조 + 캡처)
"""
import os, sys, re, time, json, hashlib, threading, functools, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v812'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8877
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=812&dev=4984&now=1'
LOCAL_URL = 'http://127.0.0.1:%d/talk.html?v=812&dev=4984&now=1' % PORT

SHOT1 = SHOTS + '/01_채팅방_사람아이콘제거_파장말풍선_스피커입력칸_412x900.png'
SHOT2 = SHOTS + '/02_레키와일상대화_루돌프라이브_파장반응_412x900.png'
SHOT3 = SHOTS + '/03_CCTV_에러해제_검색창정렬_녹화1줄_412x900.png'
SHOT4 = SHOTS + '/04_CCTV_지도상단배지_위성일반_카메라위치_412x900.png'
SHOT5 = SHOTS + '/05_CCTV_전체화면_상단1줄_반투명컨트롤_412x900.png'

MP4 = open(os.path.join(ROOT, 'assets/rekki-daily-motion.mp4'), 'rb').read()
NAMES = ['[서해안선] 순산터널', '[영동선] 반월터널(인천)', '[국도42] 수원IC 사거리', '[서해안선] 순산터널2',
         '[국도1호선] 평택 삼거리', '[영동선] 안산분기점']

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:700]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)

def wait_for(pg, js, timeout_ms=6000, step=120):
    t0 = time.time()
    while (time.time() - t0) * 1000 < timeout_ms:
        try:
            if pg.evaluate(js):
                return True
        except Exception:
            pass
        pg.wait_for_timeout(step)
    return False

def main():
    httpd = None
    if not LIVE:
        httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base_url = LIVE_URL if LIVE else LOCAL_URL
    print('URL', base_url, 'LIVE' if LIVE else 'LOCAL', flush=True)

    items = [{'name': n, 'kind': 'mp4', 'stream': 'https://cctv.mock.local/cam%d.mp4' % i, 'road': '서해안선',
              'lat': 37.3345 + (i - 2) * 0.02, 'lng': 126.8636 + (i % 3 - 1) * 0.03, 'distKm': 0.8 + i * 0.4}
             for i, n in enumerate(NAMES)]
    st = {'sttText': '안녕 반갑습니다'}

    def h(route):
        u = route.request.url
        if '/api/chat-log' in u:
            route.fulfill(status=200, content_type='application/json', body='{"ok":true}'); return
        if '/api/cctv' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': items}, ensure_ascii=False)); return
        if 'cctv.mock.local' in u:
            route.fulfill(status=200, content_type='video/mp4', body=MP4); return
        base.make_routes(st)(route)

    def new_ctx(br, w, h_, extra_init=None):
        ctx = br.new_context(viewport={'width': w, 'height': h_}, device_scale_factor=2, is_mobile=True, has_touch=True,
                             permissions=['camera', 'microphone', 'geolocation'],
                             geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                             timezone_id='Asia/Seoul',
                             user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        for pat in ['https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**',
                    'https://www.youtube.com/**', 'https://i.ytimg.com/**', 'https://ytimg.com/**',
                    'https://api.open-meteo.com/**', 'https://cctv.mock.local/**', 'https://tile.openstreetmap.org/**']:
            ctx.route(pat, h)
        if extra_init:
            ctx.add_init_script(extra_init)
        ctx.add_init_script(base.INIT_JS)
        return ctx

    def goto(pg, suffix=''):
        pg.goto(base_url + ('&t=%d' % int(time.time())) + suffix, wait_until='domcontentloaded', timeout=60000)

    def open_cctv(pg):
        pg.evaluate("() => window.__talk.openDirectAction('gate:cctvroom', '4+1 실시간 CCTV')")
        wait_for(pg, "() => !!document.querySelector('#cctv-map.leaflet-container')", 12000)
        wait_for(pg, "() => { var v=document.querySelector('#cctv-video'); return !!(v && v.readyState>=2); }", 8000)
        pg.wait_for_timeout(900)

    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                 '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        errs = []

        # ══════════════════════════ A. 412×900 채팅·일상대화·확장·LIFO ══════════════════════════
        ctx = new_ctx(br, 412, 900)
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('412:' + str(e)[:220]))
        goto(pg)
        pg.wait_for_timeout(2400)

        # 0. 버전 태그
        v0 = pg.evaluate("""async () => { const js = (document.querySelector('script[src*="talk-mode.js"]') || {}).src || '';
          const css = (document.querySelector('link[href*="talk-mode.css"]') || {}).href || '';
          let sw = ''; try { sw = await (await fetch('sw.js?t=' + Date.now())).text(); } catch (e) {}
          return { js, css, cache: sw.includes("var CACHE = 'rekka-24h-v812'"),
            core: sw.includes("'./talk.html?v=812'") && sw.includes("'./assets/talk-mode.css?v=812'") && sw.includes("'./assets/talk-mode.js?v=812'") && sw.includes("'./assets/rk-cctv-v812.css?v=812'") && sw.includes("'./assets/rk-cctv-v812.js?v=812'"),
            note: sw.indexOf('v812 — ') >= 0 }; }""")
        check('v812-0a 버전 태그: talk.html?v=812 · talk-mode.css/js?v=812 · sw.js CACHE rekka-24h-v812 + CORE(v812·rk-cctv-v812) + 주석',
              'talk-mode.js?v=812' in v0['js'] and 'talk-mode.css?v=812' in v0['css'] and v0['cache'] and v0['core'] and v0['note'], v0)

        # 1. 캐릭터 'blue' 슬롯 초기
        c0 = pg.evaluate("() => window.__talkChar || null")
        check('v812-1a 캐릭터 슬롯 character:blue · 상태 6종(idle/listen/think/speak/happy/dispatch) · motion 슬롯 = assets/rekki-daily-motion.mp4?v=812 · 첫 화면 video 0개(대기)',
              bool(c0) and c0.get('character') == 'blue' and c0.get('states') == ['idle', 'listen', 'think', 'speak', 'happy', 'dispatch']
              and all(k in (c0.get('slots') or {}) for k in ['idle', 'listen', 'think', 'speak', 'happy', 'dispatch'])
              and 'assets/rekki-daily-motion.mp4?v=812' in (c0.get('src') or '') and c0.get('mount') == '' and c0.get('videoCount') == 0, c0)

        # 2. 채팅방 UI 마감
        ui = pg.evaluate("""() => { const q = s => document.querySelector(s);
          const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; };
          const be = q('#bubEq'), firstAi = q('#bubbles .tr-msg.ai .tr-bub'), eq = q('#eq');
          const bar = be ? be.querySelector('i') : null, bc = bar ? getComputedStyle(bar) : null;
          const ts = q('#typeSndBtn'), inp = q('#textInput'), wrap = q('#typeWrap');
          const hint = q('#grabHint'), g = q('#grabber'), arc = q('#folderArc') || q('#folderArcItems');
          const hr = r(hint), gr = r(g), ar = r(arc), ir = r(inp), tr = r(ts);
          return { uav: document.querySelectorAll('.tr-uav').length, hasUav: document.querySelectorAll('.has-uav').length,
            hdrEqDisp: eq ? getComputedStyle(eq).display : null,
            bubEq: !!be, bubEqBars: be ? be.querySelectorAll('i').length : 0, inFirstAi: !!(be && firstAi && firstAi.contains(be)),
            bubEqAnim: bc ? bc.animationName : '', bubEqBg: bc ? bc.backgroundImage.slice(0, 50) : '', bubEqFilter: be ? (getComputedStyle(be).backdropFilter || 'none') : 'n/a',
            tsParent: ts ? (ts.parentElement.id || ts.parentElement.className) : null, tsInInput: !!(tr && tr.x >= ir.x && tr.r <= ir.r + 0.5 && tr.y >= ir.y && tr.b <= ir.b + 0.5),
            inpPadR: inp ? parseFloat(getComputedStyle(inp).paddingRight) : 0, tsRect: tr, inpRect: ir,
            hintBelow: hr && gr ? Math.round(hr.y - (gr.y + gr.h / 2)) : null, hintTop: hr ? hr.y : null, arcBottom: ar ? ar.b : null, gripCenter: gr ? Math.round(gr.y + gr.h / 2) : null,
            hintOverArc: !!(hr && ar && hr.y < ar.b && hr.b > ar.y), hintOn: hint ? hint.classList.contains('is-on') : null,
            docSW: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v812-2a 오른쪽 24px 사람 아이콘(👤) 삭제 — .tr-uav 0개 · .has-uav 0개', ui['uav'] == 0 and ui['hasUav'] == 0, ui)
        check('v812-2b 상단 «레키 ||||||» 파장 제거(#eq display none) → 첫 레키 말풍선 안 14줄기 파랑 파장(trEqIdle · linear-gradient · backdrop-filter 0)',
              ui['hdrEqDisp'] == 'none' and ui['bubEq'] is True and ui['bubEqBars'] == 14 and ui['inFirstAi'] is True
              and ui['bubEqAnim'] == 'trEqIdle' and 'linear-gradient' in ui['bubEqBg'] and ui['bubEqFilter'] == 'none', ui)
        check('v812-2c 타건음 [🔊] 토글이 입력칸(#typeWrap) 안쪽 오른쪽 끝 — 말풍선/밖 동그라미 0 · 입력칸 padding-right≥44px(글씨 겹침 0)',
              ui['tsParent'] == 'typeWrap' and ui['tsInInput'] is True and ui['inpPadR'] >= 44, ui)
        check('v812-2d «↕ 위아래로 밀어 조절» 힌트가 파란 손잡이 선 바로 아래 10~12px · 위쪽 유리 폴더 칩을 가리지 않음(겹침 0)',
              ui['hintBelow'] is not None and 10 <= ui['hintBelow'] <= 12 and ui['hintOverArc'] is False, ui)
        # 입력하면 [↑] 등장 · 타건음 토글 숨김(is-off)
        t1 = pg.evaluate("""() => { const inp = document.querySelector('#textInput'), ts = document.querySelector('#typeSndBtn'), sb = document.querySelector('#sendBtn');
          inp.focus(); inp.value = '안녕하세요'; inp.dispatchEvent(new Event('input', { bubbles: true }));
          return { tsOff: ts.classList.contains('is-off'), tsHidden: getComputedStyle(ts).display === 'none', sendOn: sb.classList.contains('on') }; }""")
        check('v812-2d2 입력 중에는 타건음 토글 숨김(is-off·display none) · [↑] 보내기 등장(글씨 겹침 0)',
              t1['tsOff'] is True and t1['tsHidden'] is True and t1['sendOn'] is True, t1)
        pg.evaluate("() => { const inp = document.querySelector('#textInput'); inp.value = ''; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.blur(); }")
        pg.wait_for_timeout(200)

        # 사용자 말풍선(파란) 우측 정렬 확인 + 캡처 01
        ub = pg.evaluate("""() => { const row = window.__talk.addBubble('user', '매송IC에서 사고 났어요'); const bub = row.querySelector('.tr-bub');
          const rr = row.getBoundingClientRect(), br = bub.getBoundingClientRect(); const bb = document.querySelector('#bubbles');
          return { uav: row.querySelectorAll('.tr-uav').length, hasUav: row.classList.contains('has-uav'), gapRight: Math.round(rr.right - br.right), bubW: Math.round(br.width),
            inside: br.right <= innerWidth + 0.5, scrollOK: bb.scrollWidth <= bb.clientWidth + 1, docSW: document.documentElement.scrollWidth, iw: innerWidth,
            maxW: getComputedStyle(bub).maxWidth }; }""")
        check('v812-2e 내 파란 말풍선: 사람 아이콘 없이 오른쪽 끝 정렬(가로 폭 확보) · 넘침 0',
              ub['uav'] == 0 and ub['hasUav'] is False and ub['gapRight'] <= 3 and ub['inside'] is True and ub['scrollOK'] is True and ub['docSW'] <= ub['iw'] + 1, ub)
        pg.wait_for_timeout(350)
        pg.screenshot(path=SHOT1)
        check('v812 캡처 01 저장: 01_채팅방_사람아이콘제거_파장말풍선_스피커입력칸_412x900.png', os.path.getsize(SHOT1) > 15000)

        # 3. 전 화면 100% 확장
        ex1 = pg.evaluate("""() => { window.__talk.expandFrameMax(); return null; }""")
        pg.wait_for_timeout(500)
        ex = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { const b = e.getBoundingClientRect(); return { y: Math.round(b.y), h: Math.round(b.height), b: Math.round(b.bottom) }; };
          const app = r(q('#appPane')), inp = r(q('#inputBar')), rootH = Math.round(q('#talkRoot').getBoundingClientRect().height);
          return { deep: !!(window.__talkDeep && window.__talkDeep.deep), app, inp, rootH, max: window.__talk.dragMaxPx(), gap: inp.y - app.b, ratio: app.h / rootH,
            path: window.__talkNavPath }; }""")
        check('v812-3a 홈 전체 확장([⤢]) → 하단 입력창 위 경계까지 100%(app.height = dragMaxPx · 간격 ≤2px · 화면 대비 ≥86% · is-deep)',
              ex['deep'] is True and abs(ex['app']['h'] - ex['max']) <= 2 and -1 <= ex['gap'] <= 2 and ex['ratio'] >= 0.86, ex)

        # 4. LIFO 뒤로가기: view(route) → 유리폴더(g) → 전체 확장(z)
        pg.evaluate("() => { window.__talk.restoreDefaultFrame(); window.__talk.openView('home'); }")
        pg.wait_for_timeout(400)
        pg.evaluate("() => window.__talk.openView('route')"); pg.wait_for_timeout(450)
        pg.evaluate("() => window.__talk.openGlassPanel(0, true)"); pg.wait_for_timeout(350)
        pg.evaluate("() => window.__talk.expandFrameMax()"); pg.wait_for_timeout(450)
        path0 = pg.evaluate("() => ({ path: window.__talkNavPath, depth: window.__talkNavDepth, deep: !!(window.__talkDeep && window.__talkDeep.deep), glass: window.__talk.glassState.open, view: window.__talk.state.view })")
        check('v812-3b 겹쳐 열기: 경로지도(v:route) → 유리폴더(g) → 전체 확장(z) — 열린 시각 순서대로 경로 [v:route, g, z]',
              path0['path'] == ['v:route', 'g', 'z'] and path0['depth'] == 3 and path0['deep'] is True and path0['glass'] is True and path0['view'] == 'route', path0)
        def backstep():
            before = pg.evaluate("() => window.__talkNavDepth")
            pg.evaluate("() => history.back()")
            for _ in range(24):
                pg.wait_for_timeout(120)
                if pg.evaluate("() => window.__talkNavDepth") < before:
                    break
            pg.wait_for_timeout(220)
            return pg.evaluate("() => ({ path: window.__talkNavPath, depth: window.__talkNavDepth, deep: !!(window.__talkDeep && window.__talkDeep.deep), glass: window.__talk.glassState.open, view: window.__talk.state.view, h: Math.round(document.querySelector('#appPane').getBoundingClientRect().height) })")
        b1 = backstep()
        check('v812-3c 뒤로가기 1: 가장 최근 «전체 확장»만 닫힘(기본 틀로 복귀 · 지도·유리폴더 유지 · depth 2)',
              b1['deep'] is False and b1['glass'] is True and b1['view'] == 'route' and b1['depth'] == 2, b1)
        b2 = backstep()
        check('v812-3d 뒤로가기 2: 유리폴더 닫힘(지도 유지 · depth 1)', b2['glass'] is False and b2['view'] == 'route' and b2['depth'] == 1, b2)
        b3 = backstep()
        check('v812-3e 뒤로가기 3: 경로 지도 → 홈(depth 0)', b3['view'] == 'home' and b3['depth'] == 0 and b3['path'] == [], b3)
        pg.evaluate("() => history.back()"); pg.wait_for_timeout(450)
        pg.evaluate("() => history.back()"); pg.wait_for_timeout(450)
        b4 = pg.evaluate("() => ({ view: window.__talk.state.view, depth: window.__talkNavDepth, path: window.__talkNavPath })")
        check('v812-3f 홈 맨 밑에서 뒤로가기 2번 → 앱 밖 이탈 없이 홈 유지(가드)', b4['view'] == 'home' and b4['depth'] == 0 and b4['path'] == [], b4)
        # CCTV 1칸 확대(f) + 확장(z) 역순
        pg.evaluate("() => window.__talk.openView('cctv')"); pg.wait_for_timeout(600)
        pg.evaluate("() => window.__talk.toggleCctvFocus(0)"); pg.wait_for_timeout(450)
        pg.evaluate("() => window.__talk.expandFrameMax()"); pg.wait_for_timeout(450)
        pth = pg.evaluate("() => window.__talkNavPath")
        c1 = backstep()
        c2 = backstep()
        c3 = backstep()
        check('v812-3g CCTV 뷰 + 1칸 확대 + 전체 확장: 경로 [v:cctv, f, z] → 뒤로가기로 z → f → 뷰(홈) 순서로 1겹씩',
              pth == ['v:cctv', 'f', 'z'] and c1['deep'] is False and c1['view'] == 'cctv' and c2['view'] == 'cctv' and c2['path'] == ['v:cctv'] and c3['view'] == 'home' and c3['depth'] == 0,
              (pth, c1['path'], c2['path'], c3['view']))
        pg.evaluate("() => window.__talk.restoreDefaultFrame()")

        # 5. 은은한 ‹ › 화살표
        pg.evaluate("() => window.__talk.openView('cctv')"); pg.wait_for_timeout(500)
        ed1 = pg.evaluate("""() => { const q = s => document.querySelector(s); const L = q('#edgeHoldL'), R = q('#edgeHoldR');
          const lc = getComputedStyle(L), rc = getComputedStyle(R); const lb = L.querySelector('b').getBoundingClientRect();
          return { nav: q('#talkRoot').classList.contains('has-edge-nav'), lo: parseFloat(lc.opacity), ro: parseFloat(rc.opacity), lw: Math.round(lb.width), lh: Math.round(lb.height), le: L.querySelector('b').textContent.trim(), re: R.querySelector('b').textContent.trim() }; }""")
        check('v812-3h 좌우 스와이프 화면(CCTV) 양옆 가장자리 은은한 반투명 ‹ › 화살표(투명도 0.46 · 24px · 표시)',
              ed1['nav'] is True and 0.3 <= ed1['lo'] <= 0.6 and 0.3 <= ed1['ro'] <= 0.6 and abs(ed1['lo'] - ed1['ro']) < 0.02 and ed1['lw'] == 24 and ed1['le'] == '‹' and ed1['re'] == '›', ed1)
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(450)
        ed2 = pg.evaluate("() => ({ nav: document.querySelector('#talkRoot').classList.contains('has-edge-nav'), lo: parseFloat(getComputedStyle(document.querySelector('#edgeHoldL')).opacity) })")
        check('v812-3i 홈(스와이프 없는 화면)에서는 화살표 숨김(투명도 0)', ed2['nav'] is False and ed2['lo'] == 0, ed2)

        # 6. 레키와 일상대화 — 루돌프 라이브(단일 video) + 반응 파장
        pg.evaluate("() => window.__talk.openView('daily')"); pg.wait_for_timeout(1400)
        d1 = pg.evaluate("""() => { const q = s => document.querySelector(s); const v = q('#rkCharVideo'), rk = q('#dailyRekki'), st = q('#dailyStage');
          const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; };
          const c = window.__talkChar || {};
          return { char: c, videoCount: document.querySelectorAll('.tr-char-video').length, v: v ? { pa: v.parentElement.id, rs: v.readyState, paused: v.paused, muted: v.muted, loop: v.loop, pi: v.playsInline, vw: v.videoWidth, vh: v.videoHeight, src: v.currentSrc, anim: getComputedStyle(v).animationName, box: r(v) } : null,
            rkCls: rk.className, ds: rk.getAttribute('data-state'), dc: rk.getAttribute('data-character'), stage: r(st),
            headRvPaused: Array.from(document.querySelectorAll('#rekkiBadge video.tr-rv')).map(x => x.paused) }; }""")
        vv = d1.get('v') or {}
        inside = vv and d1.get('stage') and vv['box']['x'] >= d1['stage']['x'] - 1 and vv['box']['r'] <= d1['stage']['r'] + 1 and vv['box']['y'] >= d1['stage']['y'] - 1 and vv['box']['b'] <= d1['stage']['b'] + 1
        check('v812-1b «레키와 일상대화» 무대: 루돌프 라이브 클립(assets/rekki-daily-motion.mp4) 재생(readyState≥2 · 720×406 · muted·loop·playsinline · paused false) · 한 화면 <video> 1개(#rkCharVideo) · 무대 안에 온전',
              d1['videoCount'] == 1 and vv.get('pa') == 'dailyRekki' and vv.get('rs', 0) >= 2 and vv.get('paused') is False and vv.get('muted') is True and vv.get('loop') is True
              and vv.get('pi') is True and vv.get('vw') == 720 and 'rekki-daily-motion.mp4?v=812' in (vv.get('src') or '') and inside is True
              and 'has-video' in d1['rkCls'] and d1['dc'] == 'blue' and d1['ds'] == 'idle' and vv.get('anim') == 'trCharIdle', d1)
        check('v812-1c idle 반응 파장: scale(1↔1.04) 숨쉬기(trCharIdle 3.2s) · 무대 영상 재생 중 작은 머리줄 3D 클립은 잠시 정지(발열 방지)',
              vv.get('anim') == 'trCharIdle' and d1['headRvPaused'] == [True, True, True], d1['headRvPaused'])
        pg.evaluate("() => window.__talk.startRec()")
        pg.wait_for_timeout(800)
        d2 = pg.evaluate("""() => { const v = document.querySelector('#rkCharVideo'), rk = document.querySelector('#dailyRekki');
          return { rec: window.__talk.state.rec, st: (window.__talkChar || {}).state, ds: rk.getAttribute('data-state'), anim: v ? getComputedStyle(v).animationName : null, dur: v ? getComputedStyle(v).animationDuration : null }; }""")
        check('v812-1d listen(듣는 중) 반응 파장: 상태 listen · scale(0.96↔1.08) trCharReact 파동 · 무대 배지/영상 반응',
              d2['rec'] is True and d2['st'] == 'listen' and d2['ds'] == 'listen' and d2['anim'] == 'trCharReact', d2)
        pg.screenshot(path=SHOT2)
        check('v812 캡처 02 저장: 02_레키와일상대화_루돌프라이브_파장반응_412x900.png', os.path.getsize(SHOT2) > 15000)
        pg.evaluate("() => window.__talk.stopRec('cancel')"); pg.wait_for_timeout(500)
        d3 = pg.evaluate("""() => { window.__talk.setCharacterState('happy'); const rk = document.querySelector('#dailyRekki'); const v = document.querySelector('#rkCharVideo');
          const h = { st: (window.__talkChar || {}).state, ds: rk.getAttribute('data-state'), anim: v ? getComputedStyle(v).animationName : null }; window.__talk.setCharacterState('idle'); return h; }""")
        check('v812-1e happy 상태 슬롯(설명 happy ↔ idle 전환) · 반응 파장 trCharHappy', d3['st'] == 'happy' and d3['ds'] == 'happy' and d3['anim'] == 'trCharHappy', d3)
        # speak 상태 (state.speaking 직접 세팅 후 updateRekki)
        d4 = pg.evaluate("""() => { window.__talk.state.speaking = true; window.__talk.updateRekki(); const rk = document.querySelector('#dailyRekki'); const v = document.querySelector('#rkCharVideo');
          const o = { st: (window.__talkChar || {}).state, anim: v ? getComputedStyle(v).animationName : null }; window.__talk.state.speaking = false; window.__talk.updateRekki(); return o; }""")
        check('v812-1f speak 상태 슬롯 → 반응 파장 trCharReact(0.62s) · 끝나면 idle 복귀', d4['st'] == 'speak' and d4['anim'] == 'trCharReact', d4)

        # 7. 채팅 상단 큰 레키 아바타(손바닥 144px) — 큰 아바타 1개만 라이브 클립
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(600)
        d5 = pg.evaluate("""() => { document.querySelector('#rekkiBadge').click(); return null; }""")
        pg.wait_for_timeout(500)
        d6 = pg.evaluate("""() => { const v = document.querySelector('#rkCharVideo'), rb = document.querySelector('#rekkiBadge'), c = window.__talkChar || {};
          return { c, pa: v ? v.parentElement.id : '', count: document.querySelectorAll('.tr-char-video').length, has: rb.classList.contains('has-char-video'), cls: rb.className, st: rb.getAttribute('data-state') }; }""")
        check('v812-1g 채팅 상단 큰 레키 아바타(손바닥): 같은 라이브 클립 1개가 아바타로 이동(#rkCharVideo 부모=#rekkiBadge · 무대와 동시 2개 0) · happy 반응',
              d6['pa'] == 'rekkiBadge' and d6['count'] == 1 and d6['has'] is True and d6['c'].get('mount') == 'header', d6)
        pg.wait_for_timeout(3600)
        d7 = pg.evaluate("() => ({ mount: (window.__talkChar || {}).mount, has: document.querySelector('#rekkiBadge').classList.contains('has-char-video'), count: document.querySelectorAll('.tr-char-video').length, paused: document.querySelector('#rkCharVideo') ? document.querySelector('#rkCharVideo').paused : null })")
        check('v812-1h 손바닥 시간(3초) 끝 → 큰 아바타 영상 내려놓고 정지(작은 42px 3D 입뻥긋 복귀) · video 노드 1개 유지',
              d7['mount'] == '' and d7['has'] is False and d7['count'] == 1 and d7['paused'] is True, d7)

        o412 = pg.evaluate("() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth })")
        check('v812-A9 412×900 가로 넘침 0 (scrollWidth ≤ innerWidth)', o412['sw'] <= o412['iw'] + 1, o412)

        # ══════════════════════════ B. 412×900 CCTV 4+1 마감 ══════════════════════════
        open_cctv(pg)
        pg.screenshot(path=SHOTS + '/_tmp_monitor_412.png')
        c1 = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; };
          const card = q('#cctv-sheet .rg-card.cctv-card'), pane1 = q('#cctv-pane1'), qb = q('.cctv-qbox'), inp = q('#cctv-q');
          const cs = getComputedStyle(inp), cb = getComputedStyle(qb);
          return { cardSW: card.scrollWidth, cardCW: card.clientWidth, docSW: document.documentElement.scrollWidth, iw: innerWidth,
            pane1: r(pane1), inp: r(inp), qb: r(qb), p1: parseFloat(cs.paddingLeft), p1r: parseFloat(cs.paddingRight), bs: cs.boxSizing, bdW: parseFloat(cs.borderLeftWidth), ovx: cb.overflowX,
            qboxH: Math.round(qb.getBoundingClientRect().height), inpInPane: r(inp).x >= r(pane1).x + 2 && r(inp).r <= r(pane1).r - 2,
            slotno: document.querySelectorAll('.cctv-slotno').length, has1beon: (q('#cctv-sheet').innerText || '').includes('1번 창'),
            k: window.__rkCctvK || 0 }; }""")
        check('v812-4a 검색창(예) 세류사거리) 좌측 테두리 잘림 수정 — 1.5px 테두리 온전 · padding-left 12px · box-sizing border-box · 좌우 여백 안에(잘림 0) · 카드 가로 넘침 0',
              c1['inpInPane'] is True and c1['bdW'] >= 1 and c1['p1'] >= 10 and c1['bs'] == 'border-box' and c1['cardSW'] <= c1['cardCW'] + 1 and c1['docSW'] <= c1['iw'] + 1, c1)
        check('v812-4b «1번 창» 글씨 삭제(.cctv-slotno 0개 · CCTV 창 글자에 «1번 창» 없음)', c1['slotno'] == 0 and c1['has1beon'] is False, (c1['slotno'], c1['has1beon']))

        # 메인 상태 불일치: 에러 문구·흰 안내 박스 → 목록/타일 살아나면 즉시 해제 + 1번 카메라 자동 연결
        e1 = pg.evaluate("""() => { const C = window.rkCctv; if (!C) return { err: 'no rkCctv' };
          C.sel = null; rkCctvBlank(true, 'CCTV 목록을 받지 못했습니다', '인터넷 연결을 확인하고 잠시 뒤 [다시 찾기]를 눌러 주세요.');
          rkCctvState('1번 창 영상이 응답하지 않아 대표 화면으로 보여 드립니다 — [다시 찾기]를 눌러 주세요.');
          rkCctvRender();
          return { blankHidden: document.querySelector('#cctv-blank').hidden, stateHidden: document.querySelector('#cctv-state').hidden, name: document.querySelector('#cctv-now-name').textContent, sel: C.sel ? C.sel.name : null }; }""")
        pg.wait_for_timeout(900)
        e2 = pg.evaluate("""() => { const v = document.querySelector('#cctv-video'); return { blankHidden: document.querySelector('#cctv-blank').hidden, stateHidden: document.querySelector('#cctv-state').hidden,
          name: document.querySelector('#cctv-now-name').textContent, sel: window.rkCctv.sel ? window.rkCctv.sel.name : null, rs: v ? v.readyState : -1, paused: v ? v.paused : null }; }""")
        check('v812-4c 메인 상태 불일치 수정: 「CCTV 목록을 받지 못했습니다」·흰 안내 박스·에러 토스트가 목록/라이브가 살아나면 즉시 해제되고 살아 있는 1번 카메라 자동 연결(sel · readyState≥2)',
              e2['blankHidden'] is True and e2['stateHidden'] is True and e2['sel'] == NAMES[0] and NAMES[0] in e2['name'] and e2['rs'] >= 2 and e2['paused'] is False, e2)

        # 녹화 중 안내 1줄 슬림화 + 캡처 03
        r1 = pg.evaluate("""() => { const ri = document.querySelector('#cctv-recinfo'); ri.hidden = false; const b = ri.getBoundingClientRect(); const cs = getComputedStyle(ri);
          return { h: Math.round(b.height), sh: ri.scrollHeight, ch: ri.clientHeight, ws: cs.whiteSpace, txt: ri.textContent.replace(/\\s+/g, ' ').trim(), lines: Math.round(b.height / parseFloat(cs.lineHeight || 24)), cut: ri.scrollWidth > ri.clientWidth + 1 }; }""")
        check('v812-4d «녹화 중» 안내 바 1줄 슬림화(높이 ≤26px · scrollHeight ≤ 26 · nowrap · 문구 «녹화 중» 유지 · 두 줄 넘침 0)',
              r1['h'] <= 26 and r1['sh'] <= 27 and r1['ws'] == 'nowrap' and '녹화 중' in r1['txt'], r1)
        pg.wait_for_timeout(300)
        pg.screenshot(path=SHOT3)
        check('v812 캡처 03 저장: 03_CCTV_에러해제_검색창정렬_녹화1줄_412x900.png', os.path.getsize(SHOT3) > 15000)
        pg.evaluate("() => { document.querySelector('#cctv-recinfo').hidden = true; }")

        # 지도 상단 정리
        m1 = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; };
          const map = r(q('#cctv-map')), rc = r(q('#cctv-ringcap')), tabs = r(q('.cctv-maptabs')), ctl = r(q('.cctv-mapctl')), rt = r(q('#cctv-roadtabs'));
          const tb = q('#cctv-roadtabs') ? Array.from(q('#cctv-roadtabs').querySelectorAll('button')).map(b => b.textContent.trim()) : [];
          return { map, rc, tabs, ctl, rt, tb, zoomBtns: document.querySelectorAll('.cctv-mapctl .cctv-mapbtn[onclick*="rkCmapZoom"]').length,
            maptabVis: Array.from(document.querySelectorAll('.cctv-maptabs .cctv-maptab')).filter(b => getComputedStyle(b).display !== 'none').map(b => b.textContent.trim()),
            mapTxt: (q('#cctv-map') || {}).innerText.replace(/\\s+/g, ' ').slice(0, 120) }; }""")
        check('v812-4e 지도 상단: «내 위치 탐색 반경 15km · 카메라 N곳» 배지가 지도 맨 위(≤8px) 왼쪽 · [＋][－] 버튼 삭제(0개) · [◎ 내 위치]·[⤢ 확대] 우측 상단 모서리 작게(≤40px · 폭 ≤80)',
              abs(m1['rc']['y'] - m1['map']['y']) <= 8 and m1['rc']['x'] - m1['map']['x'] <= 10 and m1['zoomBtns'] == 0
              and m1['ctl']['r'] <= m1['map']['r'] - 4 and (m1['ctl']['y'] - m1['map']['y']) <= 40 and m1['ctl']['w'] <= 80 and '15km' in m1['mapTxt'], m1)
        check('v812-4f 지도 상단 우측 [일반 | 위성] 토글(2개만 노출 · 지도 위 ≤8px · 오른쪽 끝) + 상단 투명 필터 탭 [전체 · 고속도로 · 국도] 1줄(배지 바로 아래 · 지도 왼쪽)',
              m1['maptabVis'] == ['일반', '위성'] and abs(m1['tabs']['y'] - m1['map']['y']) <= 8 and m1['tabs']['r'] <= m1['map']['r'] - 4
              and m1['tb'] == ['전체', '고속도로', '국도'] and (m1['rt']['y'] - m1['rc']['b']) <= 12 and m1['rt']['x'] >= m1['map']['x']
              and m1['rt']['r'] <= m1['ctl']['x'], m1)
        # 핀 색 구분 + 필터
        p1 = pg.evaluate("""() => { const pin = e => { const p = e.querySelector('.cctv-pin'); return p ? p.getAttribute('data-road') : '?'; };
          const wrappers = Array.from(document.querySelectorAll('#cctv-map .cctv-pinwrap'));
          const all = wrappers.map(pin); const vis = () => wrappers.filter(w => getComputedStyle(w).display !== 'none').map(pin);
          const out = { all, hi: all.filter(x => x === 'hi').length, natl: all.filter(x => x === 'natl').length };
          window.__rkCctv812api.setRoadFilter('hi'); out.visHi = vis(); out.cntHi = document.querySelector('#cctv-cam-n').textContent;
          window.__rkCctv812api.setRoadFilter('natl'); out.visNatl = vis(); out.cntNatl = document.querySelector('#cctv-cam-n').textContent;
          window.__rkCctv812api.setRoadFilter('all'); out.visAll = vis().length; out.cntAll = document.querySelector('#cctv-cam-n').textContent;
          out.hasHi = !!document.querySelector('#cctv-map .cctv-pin[data-road="hi"]'); out.hasNatl = !!document.querySelector('#cctv-map .cctv-pin[data-road="natl"]');
          return out; }""")
        check('v812-4g 지도 위 카메라 핀 도로 구분(고속도로 data-road=hi / 국도 data-road=natl) · [고속도로] 탭 → hi 핀만 · [국도] 탭 → natl 핀만 · [전체] → 모두 · 카운트 연동',
              p1['hasHi'] and p1['hasNatl'] and p1['hi'] >= 1 and p1['natl'] >= 1 and set(p1['visHi']) == {'hi'} and set(p1['visNatl']) == {'natl'}
              and p1['visAll'] == len(p1['all']) and p1['cntHi'] == str(p1['hi']) and p1['cntNatl'] == str(p1['natl']) and p1['cntAll'] == str(len(p1['all'])), p1)
        pg.wait_for_timeout(350)
        pg.screenshot(path=SHOT4)
        check('v812 캡처 04 저장: 04_CCTV_지도상단배지_위성일반_카메라위치_412x900.png', os.path.getsize(SHOT4) > 15000)

        # 레키 핀 흰 사각형 제거 · 원형 배지
        hk = pg.evaluate("""() => { const h = document.querySelector('.cctv-hererk'), i = document.querySelector('.cctv-hererk img'), pk = document.querySelector('.cctv-pin .pin-rk'), pi = pk ? pk.querySelector('img') : null;
          const hc = getComputedStyle(h), ic = i ? getComputedStyle(i) : null, pc = pk ? getComputedStyle(pk) : null;
          return { hbr: hc.borderRadius, hov: hc.overflow, ibr: ic ? ic.borderRadius : null, pbr: pc ? pc.borderRadius : null, pov: pc ? pc.overflow : null, pw: pk ? Math.round(pk.getBoundingClientRect().width) : 0, ph: pk ? Math.round(pk.getBoundingClientRect().height) : 0 }; }""")
        check('v812-4h 지도 위 레키 핀 흰 사각형 테두리 제거 — 내 위치 .cctv-hererk · 핀 배지 .pin-rk 모두 border-radius 50% + overflow hidden(원형 15px)',
              hk['hbr'] == '50%' and hk['hov'] == 'hidden' and hk['ibr'] == '50%' and hk['pbr'] == '50%' and hk['pov'] == 'hidden' and hk['pw'] == hk['ph'] == 15, hk)

        # 지도 톡 → 전체창 확대
        mt = pg.evaluate("""() => { const el = document.querySelector('#cctv-map'); const r = el.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2;
          el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch', pointerId: 31, clientX: x, clientY: y }));
          el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, pointerType: 'touch', pointerId: 31, clientX: x, clientY: y }));
          return el.classList.contains('full'); }""")
        pg.wait_for_timeout(400)
        check('v812-4i 지도 톡(터치) → 전체창 확대(#cctv-map.full · body.cctv-map-full)', mt is True and pg.evaluate("() => document.body.classList.contains('cctv-map-full')") is True, mt)
        pg.evaluate("() => window.rkCmapFull(false)"); pg.wait_for_timeout(300)

        # 컨트롤 바 옅게/선명 + 전체화면 상단 1줄
        pg.evaluate("() => window.__rkCctv812api.setVivid(false)"); pg.wait_for_timeout(250)
        op0 = pg.evaluate("() => ({ tools: parseFloat(getComputedStyle(document.querySelector('.cctv-tools')).opacity), vivid: window.__rkCctv812api.vivid() })")
        pg.evaluate("() => window.rkCctvFull(true)"); pg.wait_for_timeout(700)
        fs1 = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; };
          const items = [['back', q('#cctv-fsback')], ['rot', q('#cctv-rot')], ['badges', q('#cctv-slot1 .cctv-badges')], ['tabs', q('#cctv-tabs')], ['x', q('#cctv-fsx')]].map(a => ({ k: a[0], b: r(a[1]) }));
          const st = r(q('#cctv-stage')), vis = items.filter(i => i.b && i.b.w > 0);
          const sameRow = vis.every(i => Math.abs(i.b.y - vis[0].b.y) <= 2 && i.b.h >= 24 && i.b.h <= 28);
          let overlap = false; for (let i = 1; i < vis.length; i++) if (vis[i].b.x < vis[i - 1].b.r - 0.5) overlap = true;
          const inFrame = vis.every(i => i.b.x >= 0 && i.b.r <= innerWidth);
          return { items, sameRow, overlap, inFrame, stage: st, iw: innerWidth, ih: innerHeight, vivid: window.__rkCctv812api.vivid(), op: parseFloat(getComputedStyle(q('.cctv-tools')).opacity),
            vbarDisp: getComputedStyle(q('#cctv-vbar')).display, tools: r(q('.cctv-tools')) }; }""")
        check('v812-4j 전체화면 상단 1줄 정렬: [‹ 뒤로가기][회전][● LIVE] … [실시간][녹화 검색][✕] 모두 같은 줄(y) · 높이 26px · 겹침 0px · 잘림 0 · 무대가 화면 전체(100dvh)',
              fs1['sameRow'] is True and fs1['overlap'] is False and fs1['inFrame'] is True and fs1['stage']['h'] >= fs1['ih'] - 2 and fs1['stage']['w'] >= fs1['iw'] - 2
              and fs1['vbarDisp'] == 'none', fs1)
        check('v812-4k 컨트롤 아이콘 바 평소 옅은 반투명(홈 0.5 이하) → 전체화면 진입·영상 톡 시 선명(opacity 1) · 전체화면 영상 톡은 닫지 않고 선명 유지',
              op0['tools'] <= 0.6 and fs1['vivid'] is True and fs1['op'] >= 0.99, (op0, fs1['op'], fs1['vivid']))
        pg.evaluate("() => window.__rkCctv812api.setVivid(false)"); pg.wait_for_timeout(350)
        t3a = pg.evaluate("""() => { const stg = document.querySelector('#cctv-stage'); const C = window.rkCctv;
          window.rkCctvTap({ target: stg }); return { fs: C.fs, vivid: window.__rkCctv812api.vivid() }; }""")
        pg.wait_for_timeout(400)
        t3 = pg.evaluate("() => ({ fs: window.rkCctv.fs, vivid: window.__rkCctv812api.vivid(), op: parseFloat(getComputedStyle(document.querySelector('.cctv-tools')).opacity) })")
        check('v812-4k2 전체화면에서 영상 톡 → 닫히지 않고 컨트롤 바만 선명 노출(opacity 1)', t3a['fs'] is True and t3['fs'] is True and t3['vivid'] is True and t3['op'] >= 0.99, t3)
        pg.wait_for_timeout(350)
        pg.screenshot(path=SHOT5)
        check('v812 캡처 05 저장: 05_CCTV_전체화면_상단1줄_반투명컨트롤_412x900.png', os.path.getsize(SHOT5) > 15000)

        # 핀치 줌 · 더블탭 확대 100~300%
        z1 = pg.evaluate("""() => { const stg = document.querySelector('#cctv-stage'); const C = window.rkCctv;
          const mk = (id, x, y) => new Touch({ identifier: id, target: stg, clientX: x, clientY: y });
          const ev = (type, ts, cs) => stg.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: ts, targetTouches: ts, changedTouches: cs }));
          const out = { api: !!window.rkCctvZoom812, max: window.rkCctvZoom812 ? window.rkCctvZoom812.max : 0 };
          window.rkCctvZoomReset(); out.s0 = window.rkCctvZoom812.state().s;
          const a = mk(1, 180, 420); ev('touchstart', [a], [a]); ev('touchend', [], [a]);
          ev('touchstart', [a], [a]); ev('touchend', [], [a]);
          out.sDouble = window.rkCctvZoom812.state().s;
          ev('touchstart', [a], [a]); ev('touchend', [], [a]); ev('touchstart', [a], [a]); ev('touchend', [], [a]);
          out.sDoubleAgain = window.rkCctvZoom812.state().s;
          const t1 = mk(2, 190, 420), t2 = mk(3, 230, 420);
          ev('touchstart', [t1, t2], [t1, t2]);
          const m1 = mk(2, 30, 420), m2 = mk(3, 390, 420);
          ev('touchmove', [m1, m2], [m1, m2]);
          out.sPinchBig = window.rkCctvZoom812.state().s;
          ev('touchend', [], [m1, m2]);
          window.rkCctvZoomReset();
          return out; }""")
        check('v812-4l CCTV 영상 핀치 줌 · 더블탭 확대(100~300%): 1배 더블탭 → 2배 · 다시 더블탭 → 1배 · 큰 핀치 → 3배 상한(4배 불가)',
              z1['api'] is True and z1['max'] == 3 and z1['s0'] == 1 and 1.8 <= z1['sDouble'] <= 2.2 and abs(z1['sDoubleAgain'] - 1) < 0.05 and abs(z1['sPinchBig'] - 3) < 0.05, z1)
        pg.evaluate("() => window.rkCctvFull(false)"); pg.wait_for_timeout(400)

        # 2-1 목록 잘림 0 + [재생 중] 라이브 도트/미니 파장
        pg.evaluate("() => window.rkCctvPage(2)"); pg.wait_for_timeout(800)
        l1 = pg.evaluate("""() => { const q = s => document.querySelector(s); const p2 = q('#cctv-pane2'); const pr = p2.getBoundingClientRect();
          const kids = Array.from(p2.children).map(c => ({ cls: c.className, sw: c.scrollWidth, cw: c.clientWidth, r: Math.round(c.getBoundingClientRect().right) }));
          const over = []; p2.querySelectorAll('*').forEach(e => { const b = e.getBoundingClientRect(); if (b.width > 0 && (b.right > pr.right - 1 || b.left < pr.left + 1)) over.push((e.className || e.tagName).toString().slice(0, 30)); });
          const rows = Array.from(p2.querySelectorAll('.cctv-row')).map(e => ({ r: Math.round(e.getBoundingClientRect().right), sw: e.scrollWidth, cw: e.clientWidth }));
          const spans = Array.from(p2.querySelectorAll('.cctv-favhead span, .cctv-listhead span, .cctv-p2head span')).map(e => ({ sw: e.scrollWidth, cw: e.clientWidth, r: Math.round(e.getBoundingClientRect().right) }));
          const onRow = q('.cctv-row.on'), go = onRow ? onRow.querySelector('.cctv-row-go') : null, goR = go ? go.getBoundingClientRect() : null, rowR = onRow ? onRow.getBoundingClientRect() : null;
          const dot = go ? go.querySelector('.cctv-go-dot') : null, w = go ? go.querySelectorAll('.cctv-go-w i') : [];
          return { pr: { l: Math.round(pr.left), r: Math.round(pr.right) }, p2sw: p2.scrollWidth, p2cw: p2.clientWidth,
            badKids: kids.filter(k => k.sw > k.cw + 1 || k.r > Math.round(pr.right) - 4), over: over.slice(0, 5),
            rows: rows.filter(r => r.r > Math.round(pr.right) - 4 || r.sw > r.cw + 1).length, rowsN: rows.length,
            badSpans: spans.filter(s => s.sw > s.cw + 1), spansN: spans.length,
            goInRow: !!(goR && rowR && goR.right <= rowR.right + 0.5 && goR.left >= rowR.left && goR.width >= 60),
            goTxt: go ? go.textContent.replace(/\\s+/g, ' ').trim() : '', dotAnim: dot ? getComputedStyle(dot).animationName : '', dotBg: dot ? getComputedStyle(dot).backgroundColor : '',
            dotT: dot ? dot.style.transform : 'n/a', waveN: w.length, waveAnim: w.length ? getComputedStyle(w[0]).animationName : '' }; }""")
        check('v812-4m 2-1 목록 잘림 0(412): 컨테이너·행·버튼·안내 글씨가 pane2 안에 온전(가로 넘침 0 · 말줄임 …) · [재생 중] 버튼 온전',
              l1['p2sw'] <= l1['p2cw'] + 1 and not l1['badKids'] and not l1['over'] and l1['rows'] == 0 and l1['rowsN'] >= 3 and not l1['badSpans'] and l1['goInRow'] is True, l1)
        check('v812-4n [재생 중] 버튼 안 라이브 도트(초록 ● rkGoDot812 · opacity/scale 반짝) + 미니 파장 3줄기(rkGoWave812 · scaleY) — GPU transform/opacity 전용',
              l1['goTxt'] == '재생 중' and l1['dotAnim'] == 'rkGoDot812' and l1['dotBg'] == 'rgb(34, 197, 94)' and l1['waveN'] == 3 and l1['waveAnim'] == 'rkGoWave812', l1)
        pg.screenshot(path=SHOTS + '/_tmp_list_412.png')

        # 2-2 설명서 — 까만 폴백·에러 토스트 0
        h0 = pg.evaluate("""() => { const p1 = document.querySelector('#cctv-pane1'); const f = document.createElement('div'); f.className = 'cctv-pane1-fallback'; f.id = 'rk812FakeFb'; f.textContent = 'fake'; p1.appendChild(f);
          try { window.rkCctvArrange782(document.querySelector('#cctv-sheet .rg-card.cctv-card')); } catch (e0) {}
          window.rkCctvPage(3);
          const p3 = document.querySelector('#cctv-pane3');
          const o = { arranged: !!window.rkCctvArrange782, fbInP3: p3.contains(f), fbInP1: p1.contains(f) }; f.remove(); return o; }""")
        pg.wait_for_timeout(900)
        h1 = pg.evaluate("""() => { const q = s => document.querySelector(s); const p3 = q('#cctv-pane3'); const fb = q('.cctv-pane1-fallback'); const st = q('#cctv-state'), stg = q('#cctv-stage');
          const p3r = p3.getBoundingClientRect(), c3 = getComputedStyle(p3);
          return { disp: c3.display, txt: p3.innerText.replace(/\\s+/g, ' ').slice(0, 120), h: Math.round(p3r.height),
            fbInP3: fb ? p3.contains(fb) : false, offpage: stg.classList.contains('rk812-offpage'),
            stateVisible: !!(st && !st.hidden && st.offsetParent), p1Disp: getComputedStyle(q('#cctv-pane1')).display }; }""")
        check('v812-4o 2-2 설명서 탭: 실제 사용 설명서 표시(«녹화 설정·예약 녹화…» · display flex) · 까만 1번 창 폴백은 2-2 로 옮겨지지 않음(arrange 가드 · 폴백은 pane1 무대 안에만) · 에러 토스트 안 보임(rk812-offpage)',
              h0['arranged'] is True and h0['fbInP3'] is False and h0['fbInP1'] is True
              and h1['disp'] == 'flex' and '녹화 설정' in h1['txt'] and h1['h'] > 300 and h1['fbInP3'] is False
              and h1['offpage'] is True and h1['stateVisible'] is False and h1['p1Disp'] == 'none', (h0, h1))
        pg.evaluate("() => { const f = document.getElementById('rk812FakeFb'); if (f) f.remove(); window.rkCctvPage(1); }"); pg.wait_for_timeout(500)

        # ══════════════════════════ C. 360×780 ══════════════════════════
        ctx3 = new_ctx(br, 360, 780)
        pg3 = ctx3.new_page()
        pg3.on('pageerror', lambda e: errs.append('360:' + str(e)[:220]))
        goto(pg3)
        pg3.wait_for_timeout(2300)
        s3 = pg3.evaluate("""() => { const q = s => document.querySelector(s); const be = q('#bubEq'), ts = q('#typeSndBtn'), inp = q('#textInput'), hint = q('#grabHint'), g = q('#grabber');
          const ir = inp.getBoundingClientRect(), tr = ts.getBoundingClientRect(), hr = hint.getBoundingClientRect(), gr = g.getBoundingClientRect();
          return { uav: document.querySelectorAll('.tr-uav').length, bubEq: !!be, bars: be ? be.querySelectorAll('i').length : 0, hdrEq: getComputedStyle(q('#eq')).display,
            tsIn: tr.left >= ir.left && tr.right <= ir.right + 0.5, padR: parseFloat(getComputedStyle(inp).paddingRight), hintBelow: Math.round(hr.top - (gr.top + gr.height / 2)),
            sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v812-C1 360×780 채팅: 사람 아이콘 0 · 첫 말풍선 파장 14줄기(헤더 #eq 숨김) · 타건음 입력칸 안(우측 여백 44px) · 힌트 손잡이 아래 10~12px · 가로 넘침 0',
              s3['uav'] == 0 and s3['bubEq'] is True and s3['bars'] == 14 and s3['hdrEq'] == 'none' and s3['tsIn'] is True and s3['padR'] >= 44
              and 10 <= s3['hintBelow'] <= 12 and s3['sw'] <= s3['iw'] + 1, s3)
        pg3.evaluate("() => window.__talk.expandFrameMax()"); pg3.wait_for_timeout(500)
        e3 = pg3.evaluate("""() => { const q = s => document.querySelector(s); const app = q('#appPane').getBoundingClientRect(), inp = q('#inputBar').getBoundingClientRect(), rootH = q('#talkRoot').getBoundingClientRect().height;
          return { h: Math.round(app.height), max: window.__talk.dragMaxPx(), gap: Math.round(inp.top - app.bottom), ratio: app.height / rootH, deep: !!(window.__talkDeep && window.__talkDeep.deep), sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v812-C2 360×780 전체 확장: 입력창 위 경계까지(app.height = dragMaxPx · 간격 ≤2px · 비율 ≥86%) · 가로 넘침 0',
              e3['deep'] is True and abs(e3['h'] - e3['max']) <= 2 and -1 <= e3['gap'] <= 2 and e3['ratio'] >= 0.86 and e3['sw'] <= e3['iw'] + 1, e3)
        pg3.evaluate("() => { window.__talk.restoreDefaultFrame(); window.__talk.openView('daily'); }"); pg3.wait_for_timeout(1300)
        dv3 = pg3.evaluate("""() => { const v = document.querySelector('#rkCharVideo'), st = document.querySelector('#dailyStage').getBoundingClientRect(), vb = v ? v.getBoundingClientRect() : null;
          return { c: window.__talkChar || null, v: v ? { rs: v.readyState, paused: v.paused, vw: v.videoWidth } : null, inside: !!(vb && vb.left >= st.left - 1 && vb.right <= st.right + 1 && vb.top >= st.top - 1 && vb.bottom <= st.bottom + 1), sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v812-C3 360×780 일상대화: 루돌프 라이브 클립 1개 재생(720px · 무대 안에 온전) · 가로 넘침 0',
              bool(dv3['c']) and dv3['c'].get('mount') == 'stage' and dv3['v'] and dv3['v']['rs'] >= 2 and dv3['v']['paused'] is False and dv3['inside'] is True and dv3['sw'] <= dv3['iw'] + 1, dv3)
        open_cctv(pg3)
        l3 = pg3.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; };
          const pane1 = r(q('#cctv-pane1')), inp = r(q('#cctv-q')), map = r(q('#cctv-map')), rc = r(q('#cctv-ringcap')), mt = r(q('.cctv-maptabs')), rt = r(q('#cctv-roadtabs')), ctl = r(q('.cctv-mapctl'));
          return { pane1, inp, map, rc, mt, rt, ctl, okSearch: inp.x >= pane1.x + 3 && inp.r <= pane1.r - 3,
            overlapTop: (rt.r > ctl.x - 1) && (Math.abs(rt.y - ctl.y) < 20), tabsInMap: mt.r <= map.r - 4 && rc.r <= mt.x - 1,
            k: window.__rkCctvK || 0, cardSW: q('#cctv-sheet .rg-card').scrollWidth, cardCW: q('#cctv-sheet .rg-card').clientWidth, sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v812-C4 360×780 CCTV 모니터: 검색창 좌우 여백 안(잘림 0) · 지도 상단 배지/[일반|위성]/필터 탭/◎⤢ 겹침 0 · 비율 스케일(--rk-cctv-k≈0.86) · 가로 넘침 0',
              l3['okSearch'] is True and l3['overlapTop'] is False and l3['tabsInMap'] is True and 0.84 <= l3['k'] <= 0.9
              and l3['cardSW'] <= l3['cardCW'] + 1 and l3['sw'] <= l3['iw'] + 1, l3)
        pg3.evaluate("() => window.rkCctvPage(2)"); pg3.wait_for_timeout(800)
        l4 = pg3.evaluate("""() => { const q = s => document.querySelector(s); const p2 = q('#cctv-pane2'); const pr = p2.getBoundingClientRect();
          const over = []; p2.querySelectorAll('*').forEach(e => { const b = e.getBoundingClientRect(); if (b.width > 0 && (b.right > pr.right - 1 || b.left < pr.left + 1)) over.push((e.className || e.tagName).toString().slice(0, 30)); });
          const onRow = q('.cctv-row.on'), go = onRow ? onRow.querySelector('.cctv-row-go') : null;
          const goR = go ? go.getBoundingClientRect() : null, rowR = onRow ? onRow.getBoundingClientRect() : null;
          const spans = Array.from(p2.querySelectorAll('.cctv-favhead span, .cctv-listhead span, .cctv-p2head span')).filter(e => e.scrollWidth > e.clientWidth + 1).length;
          return { p2sw: p2.scrollWidth, p2cw: p2.clientWidth, over: over.slice(0, 5), badSpans: spans, goInRow: !!(goR && rowR && goR.right <= rowR.right + 0.5), goW: goR ? Math.round(goR.width) : 0, sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v812-C5 360×780 2-1 목록 잘림 0(전 요소 pane2 안 · 말줄임 … · [재생 중] 버튼 온전) · 가로 넘침 0',
              l4['p2sw'] <= l4['p2cw'] + 1 and not l4['over'] and l4['badSpans'] == 0 and l4['goInRow'] is True and l4['goW'] >= 60 and l4['sw'] <= l4['iw'] + 1, l4)
        pg3.evaluate("() => { window.rkCctvPage(1); window.rkCctvFull(true); }"); pg3.wait_for_timeout(800)
        f3 = pg3.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; };
          const items = [['back', q('#cctv-fsback')], ['rot', q('#cctv-rot')], ['badges', q('#cctv-slot1 .cctv-badges')], ['tabs', q('#cctv-tabs')], ['x', q('#cctv-fsx')]].map(a => ({ k: a[0], b: r(a[1]) }));
          const sameRow = items.every(i => Math.abs(i.b.y - items[0].b.y) <= 2); let overlap = false; for (let i = 1; i < items.length; i++) if (items[i].b.x < items[i - 1].b.r - 0.5) overlap = true;
          const inFrame = items.every(i => i.b.x >= 0 && i.b.r <= innerWidth); const st = r(q('#cctv-stage'));
          return { items, sameRow, overlap, inFrame, st, iw: innerWidth, ih: innerHeight, sw: document.documentElement.scrollWidth }; }""")
        check('v812-C6 360×780 CCTV 전체화면: 상단 1줄 [뒤로가기·회전·LIVE·실시간/녹화검색·✕] 같은 줄 · 겹침 0px · 잘림 0 · 무대 100dvh',
              f3['sameRow'] is True and f3['overlap'] is False and f3['inFrame'] is True and f3['st']['h'] >= f3['ih'] - 2 and f3['sw'] <= f3['iw'] + 1, f3)
        ctx3.close()

        # ══════════════════════════ D. 절전·모션 최소 폴백(정지 PNG) ══════════════════════════
        RED_INIT = """(() => { const mm = window.matchMedia.bind(window);
          window.matchMedia = function (q) { if (/prefers-reduced-motion:\\s*reduce/.test(q)) return { matches: true, media: q, addListener: function () {}, removeListener: function () {}, addEventListener: function () {}, removeEventListener: function () {} }; return mm(q); }; })();"""
        ctx4 = new_ctx(br, 412, 900, extra_init=RED_INIT)
        pg4 = ctx4.new_page()
        pg4.on('pageerror', lambda e: errs.append('fb:' + str(e)[:220]))
        goto(pg4)
        pg4.wait_for_timeout(2300)
        pg4.evaluate("() => window.__talk.openView('daily')")
        pg4.wait_for_timeout(1100)
        fb = pg4.evaluate("""() => { const c = window.__talkChar || {}; const rk = document.querySelector('#dailyRekki'), img = rk.querySelector('img'); const ir = img.getBoundingClientRect();
          return { c, vids: document.querySelectorAll('.tr-char-video').length, hasVideo: rk.classList.contains('has-video'), imgW: Math.round(ir.width), imgVis: getComputedStyle(img).display, anim: getComputedStyle(rk).animationName, ds: rk.getAttribute('data-state') }; }""")
        check('v812-1i 모션 최소화(prefers-reduced-motion)·절전 환경: <video> 자동 재생 0 · 정지 PNG(파란 원조 레키) 자동 폴백 + 같은 반응 파장(trCharIdleX)',
              fb['c'].get('fallback') is True and fb['c'].get('backend') == 'png' and fb['vids'] == 0 and fb['hasVideo'] is False and fb['imgVis'] != 'none' and fb['imgW'] >= 100
              and fb['anim'] == 'trCharIdleX' and fb['ds'] == 'idle', fb)
        ctx4.close()

        check('v812-9 pageerror 0 (전체 시나리오)', len(errs) == 0, errs[:6])

        # ══════════════════════════ E. LIVE CDN sha256 ══════════════════════════
        if LIVE:
            def sha(u):
                req = urllib.request.Request(u + '?cb=%d' % int(time.time()), headers={'User-Agent': 'Mozilla/5.0'})
                data = urllib.request.urlopen(req, timeout=40).read()
                if u.endswith('.html'):
                    data = re.sub(rb'<script[^>]*static\.cloudflareinsights\.com[^>]*>\s*</script>\s*', b'', data)
                return hashlib.sha256(data).hexdigest()
            def sha_local(p):
                return hashlib.sha256(open(os.path.join(ROOT, p), 'rb').read()).hexdigest()
            files = ['talk.html', 'assets/talk-mode.css', 'assets/talk-mode.js', 'sw.js', 'assets/rk-cctv-v812.css', 'assets/rk-cctv-v812.js',
                     'assets/rk-cctv-v809.css', 'assets/boot/h/cctv-sheet.html', 'assets/boot/m73327.js', 'assets/boot/m85303.js',
                     'assets/rk-cctv-v783.js', 'assets/rk-cctv-fix-v787.js', 'assets/boot/m85025.js', 'assets/rk-cctv-more-v789.js', 'assets/rk-room-v773.js', 'index.html']
            hres = {}
            for fp in files:
                try:
                    hres[fp] = (sha('https://rekka24h.kr/rekka-24h/' + fp) == sha_local(fp))
                except Exception as ex:
                    hres[fp] = 'err:' + str(ex)[:50]
            check('v812-9b LIVE CDN sha256 100% 일치(로컬 = 실서버): talk.html · talk-mode.css/js · sw.js · rk-cctv-v812.css/js · CCTV 모듈/HTML · index.html',
                  all(x is True for x in hres.values()), hres)

        print('FAILS(%d): %s' % (len(fails), fails), flush=True)
        br.close()
        if httpd:
            httpd.shutdown()

if __name__ == '__main__':
    main()
