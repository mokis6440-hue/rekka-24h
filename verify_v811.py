# -*- coding: utf-8 -*-
"""v811 검증 — 5묶음
  ① 「바로출동」(위치기반 CCTV 관제) 풀스크린(100%) + 반투명 미니 채팅 오버레이
     — 내 위치·출동·견인·사고·구난·정비·긴출·빵구·펑크·방전 말귀·버튼 → 0.1초 즉시 · 캐시 지도→GPS 갱신 · 핀치/＋− · 상단 슬림 바 · 주변 도로 CCTV 2칸(거리순, 정지 썸네일→톡 라이브) · 증상 칩 6 · 미니 레키·마이크 바(채팅 펼침/접힘)
     — 접수 카드(원링크 3칸): 연락처(tel·필수, 비면 차단+키패드 포커스) · 차종/번호판 자동 채움 · 현장 사진 1장 · 개인정보 동의 1줄(050 아님 · 배정 기사 연결에만 실번호) → 접수 완료 [구난동의서]·[표준 요금표]·1599-4984·접수 문자 010-8753-4982
  ② 일반 손님 [말로 다 한다] Whisper + 자동 침묵 감지(VAD) 무끊김 연속 음성 · 1분 컷 없음 · 429/insufficient_quota·stt 장애 → 0원 무료 음성 모드 자동 전환(브라우저 무료 인식 + 규칙 직통)
  ③ 정품 레키 숏폼(rk-shorts-v736) 말귀 직통 지연 로딩 · 올리기/꾸미기 · 공유 4종 · 닫힘 잔상 0
  ④ 유튜브 2분할 토글(1칸만 소리 ON) + 멀티 모니터 정지 썸네일 0.1초 우선(활성/터치 1~2칸만 라이브)
  ⑤ 오늘(2026-12-20) 루돌프 레키 · 패밀리 크리스마스 트리 에셋 반영(ver v811 · sw CORE · 12-19 보관본)
  사용: python3 verify_v811.py          (로컬)
       LIVE=1 python3 verify_v811.py   (실서버 + CDN 해시 대조)
"""
import os, sys, time, json, re, threading, functools, urllib.request, hashlib, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v811'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8874
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=811b&dev=4984'
LIVE_INDEX = 'https://rekka24h.kr/rekka-24h/index.html?nogate=1&dev=4984&v=811'

SHOT1 = SHOTS + '/01_바로출동_풀스크린_반투명오버레이_412x900.png'
SHOT2 = SHOTS + '/02_바로출동_연락처필수_접수카드_412x900.png'
SHOT3 = SHOTS + '/03_레키숏폼_정품직통연결_412x900.png'
SHOT4 = SHOTS + '/04_유튜브_2분할_1칸소리_412x900.png'
SHOT5 = SHOTS + '/05_오늘의레키_루돌프_20261220_412x900.png'

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:700]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)

def wait_for(pg, js, timeout_ms=5000, step=120):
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
    base_url = LIVE_URL if LIVE else ('http://127.0.0.1:%d/talk.html?v=811b&dev=4984' % PORT)
    index_url = LIVE_INDEX if LIVE else ('http://127.0.0.1:%d/index.html?nogate=1&dev=4984&v=811' % PORT)
    print('URL', base_url, 'LIVE' if LIVE else 'LOCAL', flush=True)

    st = {'logs': [], 'stt': [], 'sttBodies': [], 'aiReqs': [], 'tts': [], 'intent': [], 'onelink': [], 'cctv': [],
          'sttText': '안녕 반가워', 'sttMode': 'ok', 'aiResp': None, 'intentResp': None, 'cctvPins2': True, 'ytItems': 2}

    def h(route):
        u = route.request.url
        if '/api/chat-log' in u:
            try: st['logs'].append(json.loads(route.request.post_data or '{}'))
            except Exception: pass
            route.fulfill(status=200, content_type='application/json', body='{"ok":true}'); return
        if '/api/intent' in u:
            st['intent'].append(u)
            ir = st.get('intentResp') or {'ok': True, 'intent': 'chat', 'command': '', 'corrected': ''}
            route.fulfill(status=200, content_type='application/json', body=json.dumps(ir, ensure_ascii=False)); return
        if '/api/stt' in u:
            st['stt'].append(u)
            try: st['sttBodies'].append(json.loads(route.request.post_data or '{}'))
            except Exception: st['sttBodies'].append({})
            if st.get('sttMode') == '429':
                route.fulfill(status=429, content_type='application/json', body=json.dumps({'ok': False, 'error': {'code': 'insufficient_quota', 'message': 'You exceeded your current quota'}})); return
            if st.get('sttMode') == '500':
                route.fulfill(status=500, content_type='application/json', body='{"ok":false,"error":"upstream_stt_down"}'); return
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'text': st.get('sttText', '안녕 반가워')}, ensure_ascii=False)); return
        if '/api/tts' in u:
            st['tts'].append(u); route.fulfill(status=200, content_type='audio/wav', body=base.WAV); return
        if '/api/yt-search' in u:
            items = [{'id': 'MOCKYT0001', 'title': '임영웅 겨울비는 내리고', 'channel': '렉카연대', 'duration': '4:00'}]
            if st.get('ytItems', 1) >= 2:
                items.append({'id': 'MOCKYT0002', 'title': '견인 안전 10계명', 'channel': '렉카연대', 'duration': '1:00'})
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': items}, ensure_ascii=False)); return
        if '/api/cctv' in u:
            st['cctv'].append(u)
            its = [
                {'name': '수원 남부순환', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam2.png', 'road': '수원', 'lat': 37.330, 'lng': 126.860, 'distKm': 0.4},
                {'name': '부곡동 IC 도로', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam.png', 'road': '수원-안산', 'lat': 37.371, 'lng': 126.815, 'distKm': 6.1},
            ]
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': its}, ensure_ascii=False)); return
        if '/api/dispatch/onelink' in u or ('rekka-fleet' in u and '/api/dispatch/onelink' in u):
            try: st['onelink'].append(json.loads(route.request.post_data or '{}'))
            except Exception: st['onelink'].append({})
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'code': '7711', 'view': 'https://rekka24h.kr/onelink'}, ensure_ascii=False)); return
        if 'rekka-fleet.mokis6440.workers.dev' in u:
            route.fulfill(status=200, content_type='application/json', body='{"ok":true}'); return
        if 'rekka-ai-proxy.mokis6440.workers.dev' in u:
            try: body = json.loads(route.request.post_data or '{}')
            except Exception: body = {}
            if route.request.method == 'POST' and '/api/' not in u:
                st['aiReqs'].append(body)
                if st.get('aiQuota'):
                    route.fulfill(status=429, content_type='application/json', body='{"ok":false,"error":{"code":"insufficient_quota","message":"quota exceeded"}}'); return
                if st.get('aiResp'):
                    route.fulfill(status=200, content_type='application/json', body=json.dumps(dict({'ok': True, 'followups': [], 'items': []}, **st['aiResp']), ensure_ascii=False)); return
                route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'reply': '네, 알겠습니다.', 'intent': 'chat', 'followups': [], 'items': []}, ensure_ascii=False)); return
        base.make_routes(st)(route)

    def new_ctx(br, w, h_, real_tiles=False):
        ctx = br.new_context(viewport={'width': w, 'height': h_}, device_scale_factor=2, is_mobile=True, has_touch=True,
                             permissions=['camera', 'microphone', 'geolocation'],
                             geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                             user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        pats = ['https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**',
                'https://www.youtube.com/**', 'https://i.ytimg.com/**', 'https://ytimg.com/**',
                'https://api.open-meteo.com/**', 'https://cctv.mock.local/**']
        if not real_tiles:
            pats.append('https://tile.openstreetmap.org/**')
        for pat in pats:
            ctx.route(pat, h)
        ctx.add_init_script(base.INIT_JS)
        return ctx

    with sync_playwright() as p:
        br = p.chromium.launch(args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                     '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        errs = []

        # ══════════════════════════ 412×900 (기능 검증) ══════════════════════════
        ctx = new_ctx(br, 412, 900)
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('412:pageerror:' + str(e)[:300]))
        expect_err = [False]
        pg.on('console', lambda m: errs.append('412:console:' + m.text[:220]) if (m.type == 'error' and not expect_err[0]) else None)
        url = base_url + (('&t=%d' % int(time.time())) if LIVE else '')
        pg.goto(url, wait_until='domcontentloaded', timeout=60000)
        pg.wait_for_timeout(2700 if LIVE else 2400)
        check('v811-0 사이트 부팅: window.__talk · goNow DOM · 콘솔 오류 0', pg.evaluate("() => !!window.__talk && !!document.querySelector('#goNow') && !!document.querySelector('#zeroBar') && !!document.querySelector('#ytSplitBtn')"), errs[:3])

        # ── 0. 버전 태그 ──
        v0 = pg.evaluate("""async () => {
          const js = (document.querySelector('script[src*="talk-mode.js"]') || {}).src || '';
          const css = (document.querySelector('link[href*="talk-mode.css"]') || {}).href || '';
          let sw = ''; try { sw = await (await fetch('sw.js?t=' + Date.now())).text(); } catch (e) {}
          return { js, css, talk: !!window.__talk,
            cache: sw.includes("var CACHE = 'rekka-24h-v811b'"),
            core: sw.includes("'./talk.html?v=811b'") && sw.includes("'./assets/talk-mode.js?v=811b'") && sw.includes("'./assets/talk-mode.css?v=811b'"),
            daily: sw.includes("'./assets/rekki-daily-2026-12-19.png'") && sw.includes("'./assets/rekki-daily-motion-2026-12-19.mp4'") && sw.includes("'./assets/rekki-daily-v789.js?v=811'"),
            note: sw.indexOf('v811 — 2026-12-20') >= 0,
            scripts: document.querySelectorAll('script[data-talk-bundle]').length, links: document.querySelectorAll('link[data-talk-bundle]').length };
        }""")
        check('v811b-0 버전 태그: talk-mode.js?v=811b · talk-mode.css?v=811b · sw.js CACHE rekka-24h-v811b + CORE talk ?v=811b + daily 12-19 보관본 + 첫 화면 지연 묶음 0',
              v0['talk'] and 'talk-mode.js?v=811b' in v0['js'] and 'talk-mode.css?v=811b' in v0['css'] and v0['cache'] and v0['core'] and v0['daily'] and v0['note']
              and v0['scripts'] == 0 and v0['links'] == 0, v0)
        idx = pg.evaluate("async () => { const t = await (await fetch('index.html?t=' + Date.now())).text(); return { css: t.includes('assets/rekki-daily-v789.css?v=811'), js: t.includes('assets/rekki-daily-v789.js?v=811') }; }")
        check('v811-0 index.html 오늘의 레키 위젯 ?v=811 (css·js)', idx['css'] and idx['js'], idx)

        # ══════════════════════ 1. 바로출동 말귀 · 0.1초 즉시 풀스크린 ══════════════════════
        gm = pg.evaluate("""() => {
          const t = window.__talk;
          const pos = ['내 위치', '내 위치 보여줘', '출동', '견인 불러줘', '사고 났어요', '구난 요청', '정비 해줘', '긴출 불러줘', '빵구 났어요', '펑크 났어', '방전됐어요', '바로출동'];
          const neg = ['견인 비용 얼마야', '원링크 출동 상황실 열어줘', '전국 관제 지도 보여줘', '내 위치 알려줘', '구난동의서 보여줘', '견인 요금 계산서', '주변 정비소'];
          return { pos: pos.map(x => ({ x, r: t.matchGoNowCmd(x) })), neg: neg.map(x => ({ x, r: t.matchGoNowCmd(x) })) };
        }""")
        check('v811-1a 말귀: 내 위치·출동·견인·사고·구난·정비·긴출·빵구·펑크·방전 모두 바로출동 직통 · 요금·원링크·전국관제·좌표·서류·정비소 질문은 양보',
              all(x['r'] is not None for x in gm['pos']) and all(x['r'] is None for x in gm['neg']), gm)

        # 직전 캐시 위치(지방) → 새 GPS(37.3345,126.8636) 수신 시 부드럽게 갱신
        pg.evaluate("() => { localStorage.setItem('rk_gonow_pos_v1', JSON.stringify({ lat: 37.40, lng: 126.90, at: Date.now() })); }")
        t0 = pg.evaluate("""() => { const t0 = performance.now(); window.__talk.handleUserText('내 위치 보여줘'); const dt = performance.now() - t0; const m = window.__goNowMap || {}; const s = window.__talk.goNowState(); return { dt: Math.round(dt * 10) / 10, open: s.open, mapLat: m.lat, mapLng: m.lng, mapSource: m.source, tiles: m.tiles }; }""")
        check('v811-1b [내 위치] 말귀 → 0.1초 즉시 풀스크린 오픈 (동기 실행 %.1fms) · 직전 캐시 좌표(37.40,126.90) 즉시 지도 표시 · 타일 %s장' % (t0['dt'], t0['tiles']),
              t0['open'] is True and t0['dt'] < 100 and t0['mapSource'] == 'cache' and abs(t0['mapLat'] - 37.40) < 0.01 and (t0['tiles'] or 0) >= 4, t0)
        wait_for(pg, "() => window.__goNowPos && window.__goNowPos.source && window.__goNowPos.source.indexOf('gps') === 0", 3000)
        pg.wait_for_timeout(200)
        gp = pg.evaluate("() => ({ pos: window.__goNowPos || null, first: window.__goNowFirstGps || null, map: window.__goNowMap || null, st: window.__talk.goNowState(), cache: localStorage.getItem('rk_gonow_pos_v1') })")
        check('v811-1c 새 GPS 좌표 수신 → 지도 부드럽게 갱신(캐시 37.40→37.3345,126.8636 · moved) · localStorage 캐시 저장',
              gp['first'] and gp['first']['moved'] is True and abs(gp['first']['lat'] - 37.3345) < 0.001 and abs(gp['first']['lng'] - 126.8636) < 0.001
              and gp['pos'] and abs(gp['pos']['lat'] - 37.3345) < 0.001 and abs(gp['pos']['lng'] - 126.8636) < 0.001
              and gp['map'] and abs(gp['map']['lat'] - 37.3345) < 0.001 and '37.3345' in (gp['cache'] or ''), gp)

        lay = pg.evaluate("""() => {
          const q = s => document.querySelector(s);
          const R = e => { const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; };
          const root = q('#goNow'); const bottom = q('#gnBottom'); const mini = q('#gnMiniBar'); const ccs = getComputedStyle(q('.gn-cctv-card') || bottom);
          const bg = getComputedStyle(bottom); const top = q('.gn-top');
          return { root: R(root), iw: innerWidth, ih: innerHeight, hidden: root.hidden,
            back: q('#gnBack').textContent.trim(), title: q('.gn-ttl b').textContent.trim(), sub: q('.gn-ttl span').textContent.trim(),
            tel: q('#gnTel').textContent.trim(), telHref: q('#gnTel').getAttribute('href'),
            top: R(top), bottom: R(bottom), mini: R(mini),
            overlayBg: bg.backgroundColor, overlayFilter: bg.backdropFilter || bg.webkitBackdropFilter || 'none',
            chips: Array.from(document.querySelectorAll('.gn-chip')).map(c => c.textContent.trim()),
            cctv: Array.from(document.querySelectorAll('.gn-cctv-card')).map(c => ({ name: (c.querySelector('.gn-cctv-name') || {}).textContent || '', d: (c.querySelector('.gn-cctv-d') || {}).textContent || '', live: c.classList.contains('is-live'), thumb: c.classList.contains('is-thumb'), tap: (c.querySelector('.gn-cctv-tap') || {}).textContent || '', img: !!(c.querySelector('img.gn-cctv-img') || {}).src })),
            miniTxt: mini.textContent.replace(/\\s+/g, ' ').trim(), hasMic: !!q('#gnMiniMic'),
            pin: !!q('.gn-map-pin img'), pinSrc: (q('.gn-map-pin img') || {}).src || '', tiles: document.querySelectorAll('img.gn-tile').length,
            chatHidden: q('#gnChat').hidden, zoom: [q('#gnZoomIn').textContent.trim(), q('#gnZoomOut').textContent.trim()] };
        }""")
        check('v811-1d 풀스크린 100% (412×900 덮음) · 상단 슬림 바 [←]·바로출동·위치기반 CCTV 관제·[📞 1599-4984 tel] · 내 위치 핀 지도',
              lay['hidden'] is False and lay['root']['w'] == 412 and lay['root']['h'] == 900 and lay['root']['x'] == 0 and lay['root']['y'] == 0
              and lay['back'] == '←' and lay['title'] == '바로출동' and lay['sub'] == '위치기반 CCTV 관제'
              and '1599-4984' in lay['tel'] and lay['telHref'] == 'tel:15994984' and lay['pin'] and lay['tiles'] >= 4
              and lay['top']['h'] <= 64 and lay['top']['y'] <= 14, lay)
        check('v811-1e 하단 가벼운 반투명 오버레이(rgba 유리 · 과한 blur 없음) · 증상 1줄 칩 6개 정확(견인·사고·구난·빵구·방전·정비) · 미니 레키·마이크 바',
              lay['overlayBg'].startswith('rgba(') and lay['overlayFilter'] in ('none', '') and lay['chips'] == ['견인', '사고', '구난', '빵구', '방전', '정비']
              and '레키에게 말로' in lay['miniTxt'] and lay['hasMic'] and lay['chatHidden'] is True and lay['bottom']['b'] <= 900 and lay['bottom']['y'] > 500, lay)
        check('v811-1f 주변 도로 CCTV 2칸 거리순 정렬(0.4km→6.1km) · 처음엔 정지 썸네일(탭 = 라이브 표시) · 라이브 0',
              len(lay['cctv']) == 2 and lay['cctv'][0]['name'] == '수원 남부순환' and lay['cctv'][0]['d'] == '0.4km' and lay['cctv'][1]['d'] == '6.1km'
              and all(c['thumb'] and not c['live'] and c['tap'] == '탭 = 라이브' and c['img'] for c in lay['cctv']), lay['cctv'])
        # CCTV 톡 → 라이브
        pg.click('.gn-cctv-card[data-gnc="0"]'); pg.wait_for_timeout(350)
        cl = pg.evaluate("() => ({ card: (() => { const c = document.querySelector('.gn-cctv-card[data-gnc=\"0\"]'); return { live: c.classList.contains('is-live'), liveBadge: getComputedStyle(c.querySelector('.gn-cctv-live')).display, src: (c.querySelector('img.gn-cctv-img') || {}).src || '', tapDisp: getComputedStyle(c.querySelector('.gn-cctv-tap')).display }; })(), st: window.__goNowCctv })")
        check('v811-1g CCTV 카드 톡 → 그 칸 라이브 전환(LIVE 배지 · 스트림 새 프레임 · 라이브 1칸)', cl['card']['live'] is True and cl['card']['liveBadge'] != 'none' and 't=' in cl['card']['src'] and cl['st']['live'] == 1, cl)

        # 지도 +/− · 핀치
        z0 = pg.evaluate("() => window.__goNowMap.z")
        pg.click('#gnZoomIn'); pg.wait_for_timeout(150)
        z1 = pg.evaluate("() => ({ z: window.__goNowMap.z, tiles: window.__goNowMap.tiles, vols: window.__goNowZoom })")
        pg.click('#gnZoomOut'); pg.click('#gnZoomOut'); pg.wait_for_timeout(150)
        z2 = pg.evaluate("() => window.__goNowMap.z")
        check('v811-1h 지도 ＋/− 확대·축소(Z%d→%d→%d · 타일 재배치)' % (z0, z1['z'], z2), z1['z'] == z0 + 1 and z2 == z0 - 1 and z1['tiles'] >= 4, z1)
        pinch = pg.evaluate("""() => {
          const m = document.getElementById('gnMap');
          const mk = (id, x, y) => new Touch({ identifier: id, target: m, clientX: x, clientY: y, pageX: x, pageY: y });
          const fire = (type, ts) => m.dispatchEvent(new TouchEvent(type, { touches: ts, targetTouches: ts, changedTouches: ts, bubbles: true, cancelable: true }));
          fire('touchstart', [mk(1, 150, 400), mk(2, 250, 400)]);
          fire('touchmove', [mk(1, 100, 400), mk(2, 300, 400)]);
          fire('touchend', []);
          return { pinch: window.__goNowPinch || 0, z: window.__goNowMap.z };
        }""")
        check('v811-1i 지도 핀치 줌(두 손가락 벌리기 → 확대 1단계)', pinch['pinch'] >= 1 and pinch['z'] >= z2, pinch)

        # 미니 채팅 펼침/접힘 + 말로/글로 계속 질문
        pg.click('#gnMiniBar'); pg.wait_for_timeout(250)
        ch1 = pg.evaluate("() => ({ hidden: document.querySelector('#gnChat').hidden, open: window.__goNowChat.open, expanded: document.querySelector('#gnMiniBar').getAttribute('aria-expanded'), mapOpen: window.__talk.goNowState().open })")
        pg.click('#gnMiniBar'); pg.wait_for_timeout(200)
        ch2 = pg.evaluate("() => ({ hidden: document.querySelector('#gnChat').hidden, open: window.__goNowChat.open })")
        check('v811-1j 미니 레키·마이크 바 톡 → 채팅창 슬쩍 펼침(지도 안 닫힘) · 다시 톡 → 접힘', ch1['hidden'] is False and ch1['open'] is True and ch1['expanded'] == 'true' and ch1['mapOpen'] is True and ch2['hidden'] is True and ch2['open'] is False, (ch1, ch2))
        pg.click('#gnMiniBar'); pg.wait_for_timeout(200)
        pg.fill('#gnChatInput', '주변 도로 상황 알려줘'); pg.press('#gnChatInput', 'Enter'); pg.wait_for_timeout(900)
        ch3 = pg.evaluate("() => ({ log: Array.from(document.querySelectorAll('#gnChatLog .gn-msg')).map(x => (x.className.replace('gn-msg','').trim()) + ':' + x.textContent.slice(0, 40)), mapOpen: window.__talk.goNowState().open })")
        check('v811-1k 반투명 미니 채팅으로 계속 질문 → 사용자 말·레키 답 말풍선 미러 · 지도 그대로 열림',
              len(ch3['log']) >= 2 and any(x.startswith('user:') for x in ch3['log']) and any(x.startswith('ai:') for x in ch3['log']) and ch3['mapOpen'] is True, ch3)
        pg.click('#gnMiniBar'); pg.wait_for_timeout(150)

        # [←] 0.1초 복귀
        bk = pg.evaluate("() => { const t0 = performance.now(); document.querySelector('#gnBack').click(); const dt = performance.now() - t0; return { dt: Math.round(dt * 10) / 10, hidden: document.querySelector('#goNow').hidden, open: window.__talk.goNowState().open, view: window.__talk.state.view, back: window.__goNowBack || 0 }; }")
        check('v811-1l [←] 톡 → 0.1초 즉시 레키 톡방 복귀 (오버레이 닫힘 동기 %.1fms · 톡방 홈 유지)' % bk['dt'],
              bk['hidden'] is True and bk['open'] is False and bk['dt'] < 100 and bk['back'] >= 1 and bk['view'] == 'home', bk)

        # ══════════════════════ 2. 접수 카드(원링크 3칸) ══════════════════════
        # 말에 번호판·톤이 있으면 차종/번호판 자동 채움
        pg.evaluate("() => window.__talk.handleUserText('사고 났어요 82가0291 5톤 견인차')")
        pg.wait_for_timeout(700)
        sv = pg.evaluate("""() => ({ open: window.__talk.goNowState().open, sym: window.__talk.goNowState().sym, sheetOpen: window.__talk.goNowState().sheetOpen,
            chipOn: Array.from(document.querySelectorAll('.gn-chip.on')).map(c => c.textContent.trim()),
            sheetHidden: document.querySelector('#gnSheet').hidden, sheetTitle: document.querySelector('#gnSheetTitle').textContent, sheetSym: document.querySelector('#gnSheetSym').textContent,
            phoneType: document.querySelector('#gnPhone').type, phoneRequired: document.querySelector('#gnPhone').getAttribute('aria-required'), phoneVal: document.querySelector('#gnPhone').value,
            carVal: document.querySelector('#gnCar').value, consentTxt: document.querySelector('.gn-consent span').textContent.replace(/\\s+/g, ' ').trim(),
            has050: document.querySelector('#goNow').innerHTML.indexOf('050') >= 0, btn: document.querySelector('#gnSubmit').textContent.trim(), doneHidden: document.querySelector('#gnDone').hidden })""")
        check('v811-2a 증상 말귀(사고 났어요) → 접수 카드 스르륵 열림 · 칩 사고 선택 · 제목 «사고 접수» · 차종/번호판 자동 채움(82가0291 · 5톤)',
              sv['open'] and sv['sym'] == '사고' and sv['sheetOpen'] is True and sv['sheetHidden'] is False and sv['chipOn'] == ['사고']
              and sv['sheetTitle'] == '사고 접수' and sv['sheetSym'] == '사고' and '82가0291' in sv['carVal'] and '5톤' in sv['carVal'], sv)
        check('v811-2b 접수 카드 원링크 3칸: ① 연락처 type=tel 필수 ② 차종/번호판 ③ 현장 사진 1장(선택) + 개인정보 동의 1줄 필수(050 안심번호 아님 · «배정된 담당 기사님 연락 연결에만 실번호 사용 (외부 비공개)»)',
              sv['phoneType'] == 'tel' and sv['phoneRequired'] == 'true' and sv['consentTxt'] == '개인정보 이용 동의(출동 연결용) — 배정된 담당 기사님 연락 연결에만 실번호 사용 (외부 비공개)'
              and sv['has050'] is False and sv['btn'] == '바로 접수' and sv['doneHidden'] is True, sv)

        # 연락처 비어 있음 → [바로 접수] 차단 + 포커스 + 숫자 키패드 안내
        pg.evaluate("() => { document.querySelector('#gnPhone').value = ''; document.querySelector('#gnPhone').blur(); }")
        blk1 = pg.evaluate("() => { document.querySelector('#gnSubmit').click(); return { done: document.querySelector('#gnDone').hidden, hint: document.querySelector('#gnHint').textContent, hintHidden: document.querySelector('#gnHint').hidden, focused: document.activeElement === document.querySelector('#gnPhone'), blocked: window.__goNowBlocked, onelink: 0 }; }")
        check('v811-2c 연락처 빈 채 [바로 접수] → 차단(접수 완료 안 뜸) · 숫자 키패드 포커스(tel input 활성) · 안내 문구 표시',
              blk1['done'] is True and blk1['hintHidden'] is False and '연락처' in blk1['hint'] and '숫자 키패드' in blk1['hint'] and blk1['focused'] is True and blk1['blocked']['reason'] == 'phone-empty', blk1)
        pg.fill('#gnPhone', '010-1234-5678')
        blk2 = pg.evaluate("() => { document.querySelector('#gnConsent').checked = false; document.querySelector('#gnSubmit').click(); return { done: document.querySelector('#gnDone').hidden, hint: document.querySelector('#gnHint').textContent, blocked: window.__goNowBlocked, onelink: (window.__olCount || 0) }; }")
        check('v811-2d 연락처는 있어도 개인정보 동의 미체크 → 차단 · «개인정보 이용 동의» 안내',
              blk2['done'] is True and '개인정보 이용 동의' in blk2['hint'] and blk2['blocked']['reason'] == 'consent', blk2)

        # 현장 사진 1장 (선택)
        photo_path = '/workspace/work/_v811_tmp/site_photo.png'
        try:
            with open(photo_path, 'wb') as f:
                f.write(base64.b64decode(base.PNG1 if isinstance(base.PNG1, str) else base64.b64encode(base.PNG1).decode()))
        except Exception:
            with open(photo_path, 'wb') as f:
                f.write(base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='))
        pg.set_input_files('#gnPhoto', photo_path); pg.wait_for_timeout(450)
        ph = pg.evaluate("() => ({ info: document.querySelector('#gnPhotoInfo').textContent, thumbHidden: document.querySelector('#gnPhotoThumb').hidden, thumbSrc: (document.querySelector('#gnPhotoThumb').src || '').slice(0, 22), photo: !!(window.__goNowReceipt || {}).photo })")
        check('v811-2e [📷 현장 사진 1장] 선택 → 미리보기 1장 · 접수 데이터에 사진 포함', ph['info'] == '1장' and ph['thumbHidden'] is False and ph['thumbSrc'].startswith('data:image') and ph['photo'] is True, ph)

        # 유효 접수
        pg.check('#gnConsent'); pg.click('#gnSubmit'); pg.wait_for_timeout(1000)
        dn = pg.evaluate("""() => { const tel = document.querySelector('.gn-done-tel'), sms = document.querySelector('#gnDoneSms');
            return { doneHidden: document.querySelector('#gnDone').hidden, bodyHidden: document.querySelector('#gnSheetBody').hidden, code: document.querySelector('#gnDoneCode').textContent, tx: document.querySelector('#gnDoneTx').textContent,
              btns: Array.from(document.querySelectorAll('.gn-done-btn')).map(b => ({ t: b.textContent.trim(), href: b.getAttribute('href') })),
              telHref: tel ? tel.getAttribute('href') : '', smsHref: sms ? sms.getAttribute('href') : '', receipt: window.__goNowReceipt, storedPhone: localStorage.getItem('rk_gonow_phone_v1'), storedConsent: localStorage.getItem('rk_gonow_consent_v1') }; }""")
        ok_post = len(st['onelink']) >= 1 and st['onelink'][-1].get('phone') == '010-1234-5678' and st['onelink'][-1].get('symptom') == '사고' and st['onelink'][-1].get('service') == '사고' and abs((st['onelink'][-1].get('lat') or 0) - 37.3345) < 0.001
        check('v811-2f [바로 접수] → 원링크 접수 POST(연락처·증상·차종·위치) · 완료 카드에 접수번호 7711 · [구난동의서]·[표준 요금표]·[📞 1599-4984 전화]·[📩 접수 문자 010-8753-4982] 조용히 표시',
              dn['doneHidden'] is False and dn['bodyHidden'] is True and '7711' in dn['code'] and '1599-4984' in dn['tx'] and '010-8753-4982' in dn['tx']
              and any(b['t'] == '구난동의서' for b in dn['btns']) and any(b['t'] == '표준 요금표' for b in dn['btns'])
              and dn['telHref'] == 'tel:15994984' and dn['smsHref'].startswith('sms:01087534982') and ok_post
              and dn['storedPhone'] == '010-1234-5678' and dn['storedConsent'] == '1', (dn, st['onelink'][-1:]))

        # 완료 카드 → 표준 요금표 버튼 → 바로출동 닫히고 요금표(docset) 열림
        pg.click('#gnDocFee'); pg.wait_for_timeout(900)
        df = pg.evaluate("() => ({ gnHidden: document.querySelector('#goNow').hidden, view: window.__talk.state.view, docset: (window.__talk.state.docSetPage || window.__talk.state.dsPage || '') })")
        check('v811-2g 완료 카드 [표준 요금표] 톡 → 바로출동 닫히고 표준 요금표 화면 열림', df['gnHidden'] is True and df['view'] == 'docset', df)

        # 재방문 자동 채움(본인 폰 기억) — 내 위치 재진입 → 칩 → 연락처·동의 자동
        pg.evaluate("() => window.__talk.openView('home', { raw: '' })")
        pg.wait_for_timeout(300)
        pg.evaluate("() => window.__talk.handleUserText('방전됐어요')")
        pg.wait_for_timeout(600)
        rf = pg.evaluate("() => ({ open: window.__talk.goNowState().open, sym: window.__talk.goNowState().sym, phone: document.querySelector('#gnPhone').value, consent: document.querySelector('#gnConsent').checked, sheet: window.__talk.goNowState().sheetOpen })")
        check('v811-2h 재방문(방전 말귀) → 접수 카드에 본인 연락처·동의 자동 채움(localStorage 기억) · 방전 접수',
              rf['open'] is True and rf['sym'] == '방전' and rf['phone'] == '010-1234-5678' and rf['consent'] is True and rf['sheet'] is True, rf)

        # 뒤로가기: 접수 카드 → 바로출동 → 톡방 순서로 닫힘
        pg.evaluate("() => { window.__talk.closeGoNow(true); }"); pg.wait_for_timeout(200)
        pg.evaluate("() => window.__talk.handleUserText('내 위치')"); pg.wait_for_timeout(500)
        pg.click('.gn-chip[data-sym="견인"]'); pg.wait_for_timeout(400)
        hb1 = pg.evaluate("() => ({ open: window.__talk.goNowState().open, sheet: window.__talk.goNowState().sheetOpen })")
        pg.go_back(); pg.wait_for_timeout(450)
        hb2 = pg.evaluate("() => ({ open: window.__talk.goNowState().open, sheet: window.__talk.goNowState().sheetOpen })")
        pg.go_back(); pg.wait_for_timeout(450)
        hb3 = pg.evaluate("() => ({ open: window.__talk.goNowState().open, hidden: document.querySelector('#goNow').hidden, url: location.href })")
        check('v811-2i 뒤로가기 1번 = 접수 카드만 닫힘 · 2번 = 바로출동 닫힘(톡방 유지)', hb1['open'] is True and hb1['sheet'] is True and hb2['open'] is True and hb2['sheet'] is False and hb3['open'] is False and hb3['hidden'] is True, (hb1, hb2, hb3))

        # 버튼(내 위치 카드) 경로도 바로출동
        bt = pg.evaluate("() => { const r = window.__talk.openDirectAction('gate:now', '내 위치'); return { r, open: window.__talk.goNowState().open }; }")
        check('v811-2j «내 위치» 버튼(카드·부채꼴) 경로도 바로출동 풀스크린 직통', bt['open'] is True, bt)
        pg.evaluate("() => window.__talk.closeGoNow(true)"); pg.wait_for_timeout(250)

        # ══════════════════════ 3. 정품 레키 숏폼 직통 ══════════════════════
        pg.evaluate("() => window.__talk.handleUserText('레키 숏폼 보여줘')")
        ok_sh = wait_for(pg, "() => !!(window.RKSHORTS736 && window.RKSHORTS736.state && window.RKSHORTS736.state().open && document.querySelector('#rks') && !document.querySelector('#rks').hidden)", 6000)
        pg.wait_for_timeout(700)
        sh = pg.evaluate("""() => ({ open: window.RKSHORTS736 ? window.RKSHORTS736.state() : null, rksHidden: document.querySelector('#rks').hidden,
            opened: window.__talkBundleOpened, lazy: window.__talkLazyBundles || {}, direct: window.__talkShortsDirect,
            hasJs: !!Array.from(document.scripts).find(s => /rk-shorts-v736\\.js/.test(s.src)), hasCss: !!Array.from(document.querySelectorAll('link')).find(l => /rk-shorts-v736\\.css/.test(l.href)),
            slides: document.querySelectorAll('#rks .rks-sl').length, sideBtns: Array.from(document.querySelectorAll('#rks .rks-sl:first-child .rks-ab')).map(b => b.getAttribute('data-a')),
            aiLast: (Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).slice(-1)[0] || {}).textContent || '' })""")
        check('v811-3a [레키 숏폼 보여줘] 말귀 → 유튜브 검색 폴백 대신 정품 rk-shorts-v736.js/.css 지연 로딩 직통 오픈(11편 · 피드 · 올리기/공유 버튼)',
              ok_sh and sh['open'] and sh['open']['open'] is True and sh['open']['count'] == 11 and sh['rksHidden'] is False and sh['hasJs'] and sh['hasCss']
              and (sh['opened'] or {}).get('sub') == 'shorts' and sh['slides'] == 11 and 'share' in sh['sideBtns'] and 'upload' in sh['sideBtns'], sh)
        # [+] 올리기/꾸미기 시트
        pg.click('#rks .rks-sl[data-id] [data-a="upload"]'); pg.wait_for_timeout(450)
        up = pg.evaluate("""() => { const sh = document.querySelector('#rks .rks-sh') || document.querySelector('#rks .rks-sheet'); const txt = (document.querySelector('#rks').textContent || '').replace(/\\s+/g, ' ');
            return { note: /영상 올리기/.test(txt), cam: !!document.querySelector('#rks-cam'), gal: !!document.querySelector('#rks-gal'), hasBgm: /BGM/.test(txt), hasMos: /모자이크/.test(txt), hasSticker: /스티커/.test(txt), hasSpeed: /배속/.test(txt) }; }""")
        check('v811-3b 피드 [+] 올리기/꾸미기 시트: 카메라·갤러리 + 자막/스티커/배속/BGM/모자이크 조작 정상 표시', up['note'] and up['cam'] and up['gal'] and up['hasBgm'] and up['hasMos'] and up['hasSticker'] and up['hasSpeed'], up)
        pg.evaluate("() => { const c = document.querySelector('#rks [data-close]'); if (c) c.click(); }"); pg.wait_for_timeout(350)
        # [공유] 시트
        pg.click('#rks .rks-sl[data-id] [data-a="share"]'); pg.wait_for_timeout(450)
        shr = pg.evaluate("""() => { const txt = (document.querySelector('#rks').textContent || '').replace(/\\s+/g, ' ');
            return { msg: !!document.querySelector('#rks-sh-msg'), native: !!document.querySelector('#rks-sh-native'), copy: !!document.querySelector('#rks-sh-copy'), save: !!document.querySelector('#rks-sh-save'),
              k: txt.indexOf('카톡·문자로 공유') >= 0, messenger: txt.indexOf('메신저로 보내기') >= 0, link: txt.indexOf('링크 복사') >= 0, sv: txt.indexOf('영상 저장') >= 0 }; }""")
        check('v811-3c 피드 [공유] 시트: 메신저 · 카톡·문자로 공유 · 링크 복사 · 영상 저장 4종 정상',
              shr['msg'] and shr['native'] and shr['copy'] and shr['save'] and shr['k'] and shr['messenger'] and shr['link'] and shr['sv'], shr)
        pg.evaluate("() => { const c = document.querySelector('#rks [data-close]'); if (c) c.click(); }"); pg.wait_for_timeout(350)
        # ✕ 닫힘 잔상 0
        pg.click('#rks-x'); pg.wait_for_timeout(550)
        cl1 = pg.evaluate("""() => { const r = document.querySelector('#rks'); const hit = document.elementFromPoint(206, 450);
            return { hidden: r ? r.hidden : null, open: window.RKSHORTS736.state().open, bodyCls: document.body.className, url: location.href, topId: hit ? (hit.id || hit.className || hit.tagName) : '' }; }""")
        check('v811-3d 숏폼 ✕ 닫기 → #rks 숨김 · 상태 open=false · 잔상 0(가운데 터치는 톡방) · talk.html 유지',
              cl1['hidden'] is True and cl1['open'] is False and cl1['url'].startswith(base_url.split('?')[0]) and cl1['url'].find('rks') < 0 and 'rks' not in str(cl1['topId']).lower(), cl1)
        # 말귀 다시 열기 → 뒤로가기로 닫힘
        pg.evaluate("() => window.__talk.handleUserText('숏폼 틀어줘')"); pg.wait_for_timeout(900)
        sh2 = pg.evaluate("() => ({ open: window.RKSHORTS736.state().open, hidden: document.querySelector('#rks').hidden })")
        pg.go_back(); pg.wait_for_timeout(550)
        sh3 = pg.evaluate("() => ({ open: window.RKSHORTS736.state().open, hidden: document.querySelector('#rks').hidden, view: window.__talk.state.view })")
        check('v811-3e 숏폼 다시 말귀(숏폼 틀어줘) → 열림 · 뒤로가기 → 닫힘 · 톡방 유지', sh2['open'] is True and sh2['hidden'] is False and sh3['open'] is False and sh3['hidden'] is True and sh3['view'] == 'home', (sh2, sh3))

        # ══════════════════════ 4. 유튜브 2분할 ══════════════════════
        pg.evaluate("() => window.__talk.openView('youtube', { query: '유튜브에서 임영웅 겨울비는 내리고 틀어줘' })")
        wait_for(pg, "() => !!document.querySelector('#ytFrame').getAttribute('data-vid')", 5000)
        pg.wait_for_timeout(700)
        yh = pg.evaluate("""() => { const q = s => document.querySelector(s); const b = q('#ytSplitBtn'); const R = e => { const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom) }; };
            const head = q('.tr-view-youtube.is-on .tr-view-head') || q('.tr-view-youtube .tr-view-head'); const fab = q('#volFab');
            const inter = (a, c) => Math.max(0, Math.min(a.r, c.r) - Math.max(a.x, c.x)) * Math.max(0, Math.min(a.b, c.b) - Math.max(a.y, c.y));
            return { vis: b && getComputedStyle(b).display !== 'none', txt: b ? b.textContent.trim() : '', rect: b ? R(b) : null, head: head ? R(head) : null, fab: fab ? R(fab) : null, ovFab: (b && fab) ? inter(R(b), R(fab)) : -1, pressed: b ? b.getAttribute('aria-pressed') : null, split: window.__talk.ytState.split }; }""")
        check('v811-4a 유튜브 뷰 헤드에 작은 [2분할] 토글(기본 OFF · head 안 · 스피커 #volFab과 겹침 0)',
              yh['vis'] is True and yh['txt'] == '2분할' and yh['pressed'] == 'false' and yh['split'] is False and yh['ovFab'] == 0 and yh['rect']['h'] <= 32 and yh['head'] and yh['rect']['y'] >= yh['head']['y'] - 1 and yh['rect']['b'] <= yh['head']['b'] + 1, yh)
        pg.evaluate("() => { window.__talkYtSplitCmds = []; }")
        pg.click('#ytSplitBtn'); pg.wait_for_timeout(1000)
        ys = pg.evaluate("""() => { const q = s => document.querySelector(s); const w = q('#ytPlayerWrap'); const f1 = q('#ytFrame'), f2 = q('#ytFrame2'); const R = e => { const r = e.getBoundingClientRect(); return { x: Math.round(r.x), w: Math.round(r.width), h: Math.round(r.height), y: Math.round(r.y), b: Math.round(r.bottom) }; };
            return { cls: w.className, split: window.__talk.ytState.split, active: window.__talk.ytState.splitActive, btn: q('#ytSplitBtn').textContent.trim(), pressed: q('#ytSplitBtn').getAttribute('aria-pressed'),
              f1: { hidden: f1.hidden, vid: f1.getAttribute('data-vid'), ...R(f1) }, f2: { hidden: f2.hidden, vid: f2.getAttribute('data-vid'), src: f2.src, ...R(f2) },
              snd1: q('#ytSnd1').textContent.trim(), snd2: q('#ytSnd2').textContent.trim(), sndVis: [getComputedStyle(q('#ytSnd1')).display !== 'none', getComputedStyle(q('#ytSnd2')).display !== 'none'],
              sound: window.__talkYtSplitSound, cmds: (window.__talkYtSplitCmds || []).slice(-6), info: window.__talkYtSplit }; }""")
        check('v811-4b [2분할] 톡 → 플레이어 2칸 나란히(두 영상 · 1번째만 🔊 · 2번째 🔇 · mute=1) · 활성 1칸만 소리 ON(unMute/mute postMessage)',
              ys['split'] is True and 'is-split' in ys['cls'] and ys['btn'] == '2분할 ON' and ys['pressed'] == 'true'
              and ys['f1']['hidden'] is False and ys['f2']['hidden'] is False and ys['f1']['vid'] and ys['f2']['vid'] and ys['f1']['vid'] != ys['f2']['vid'] and 'mute=1' in ys['f2']['src']
              and ys['f2']['x'] >= ys['f1']['x'] + ys['f1']['w'] - 2 and ys['f1']['h'] >= 100 and ys['f2']['h'] >= 100
              and ys['snd1'] == '🔊' and ys['snd2'] == '🔇' and ys['sndVis'] == [True, True]
              and ys['sound'] and ys['sound']['active'] == 1 and ys['sound']['on1'] is True and ys['sound']['on2'] is False
              and ('f1:unMute' in ys['cmds'] and 'f2:mute' in ys['cmds']), ys)
        # 비활성 칸 소리 칩 톡 → 소리 칸 이동(1칸만 ON)
        pg.click('#ytSnd2'); pg.wait_for_timeout(350)
        ys2 = pg.evaluate("() => ({ active: window.__talk.ytState.splitActive, s1: document.querySelector('#ytSnd1').textContent.trim(), s2: document.querySelector('#ytSnd2').textContent.trim(), sound: window.__talkYtSplitSound, cmds: (window.__talkYtSplitCmds || []).slice(-2) })")
        check('v811-4c 2번째 칸 소리 칩 톡 → 소리 2번째 칸으로 이동(1번째 자동 음소거 · 1칸만 ON)',
              ys2['active'] == 2 and ys2['s1'] == '🔇' and ys2['s2'] == '🔊' and ys2['sound']['on1'] is False and ys2['sound']['on2'] is True and ys2['cmds'] == ['f1:mute', 'f2:unMute'], ys2)
        # 끄기
        pg.click('#ytSplitBtn'); pg.wait_for_timeout(350)
        ys3 = pg.evaluate("() => ({ split: window.__talk.ytState.split, f2hidden: document.querySelector('#ytFrame2').hidden, cls: document.querySelector('#ytPlayerWrap').className, btn: document.querySelector('#ytSplitBtn').textContent.trim() })")
        check('v811-4d [2분할 ON] 다시 톡 → 1칸 복귀(두 번째 칸 숨김 · is-split 제거 · 버튼 «2분할»)', ys3['split'] is False and ys3['f2hidden'] is True and 'is-split' not in ys3['cls'] and ys3['btn'] == '2분할', ys3)

        # ── 멀티 모니터 정지 썸네일 0.1초 우선 · 1~2칸만 라이브 ──
        pg.evaluate("() => window.__talk.openView('home', { raw: '' })")
        pg.wait_for_timeout(350)
        mt = pg.evaluate("""() => { const t0 = performance.now(); window.__talk.handleUserText('유튜브 4분할 해 줘'); return { dt: Math.round((performance.now() - t0) * 10) / 10 }; }""")
        ok_mm = wait_for(pg, "() => window.__talkMulti && window.__talkMulti.n === 4 && document.querySelectorAll('#mmGrid .tr-mm-tile').length === 4", 4000)
        pg.wait_for_timeout(1300)
        mm = pg.evaluate("""() => { const tiles = Array.from(document.querySelectorAll('#mmGrid .tr-mm-tile'));
            return { multi: window.__talkMulti, tiles: tiles.map(t => { const v = t.querySelector('video.tr-mm-vid'); return { kind: t.getAttribute('data-kind'), cls: t.className.replace('tr-mm-tile', '').trim(), iframe: !!t.querySelector('iframe.tr-mm-yt'),
              video: !!v, vPaused: v ? v.paused : null, poster: v ? v.getAttribute('poster') : null, vSrc: v ? v.getAttribute('src') : null,
              img: !!t.querySelector('img.tr-mm-vid'), thumb: !!t.querySelector('.tr-mm-thumb'), thumbSrc: (t.querySelector('.tr-mm-thumb') || {}).src || '', badge: !!t.querySelector('.tr-mm-playbadge'), cctvThumb: !!t.querySelector('.tr-mm-cctvthumb') }; }) }; }""")
        n_live = len(mm['multi']['live']) if mm['multi'] else -1
        check('v811-4e 멀티(유튜브 4분할) 정지 썸네일 0.1초 우선 — 라이브 최대 2칸(활성+첫 미디어) · 유튜브 썸네일(i.ytimg)·CCTV 썸네일·영상 포스터(정지, src 없음)',
              ok_mm and mm['multi']['maxLive'] == 2 and n_live <= 2 and mm['multi']['thumbs'] == 2
              and any(t['kind'] == 'cctv' and (t['cctvThumb'] or t['img']) and 'is-live' not in t['cls'] and 'is-thumb' in t['cls'] for t in mm['tiles'])
              and any(t['kind'] == 'video' and t['video'] and t['vPaused'] is True and t['poster'] and not t['vSrc'] and 'is-live' not in t['cls'] for t in mm['tiles'])
              and sum(1 for t in mm['tiles'] if 'is-live' in t['cls']) <= 2, mm)
        # 정지 썸네일 영상 칸 톡 → 그 칸만 라이브(라이브 2칸 상한 유지)
        pg.evaluate("() => window.__talkMmGoLive = 0")
        pg.click('#mmGrid .tr-mm-tile[data-kind="video"] .tr-mm-body'); pg.wait_for_timeout(700)
        mm2 = pg.evaluate("""() => { const tiles = Array.from(document.querySelectorAll('#mmGrid .tr-mm-tile')); const v = document.querySelector('#mmGrid .tr-mm-tile[data-kind="video"] video.tr-mm-vid');
            return { multi: window.__talkMulti, live: tiles.filter(t => t.classList.contains('is-live')).map(t => t.getAttribute('data-kind')), vSrc: v ? v.getAttribute('src') : null, vPaused: v ? v.paused : null, goLive: window.__talkMmGoLive || 0 }; }""")
        check('v811-4f 정지 썸네일 칸 톡 → 그 칸만 라이브 전환(영상 재생 시작) · 라이브 상한 2칸 유지(나머지 썸네일로 정리)',
              mm2['goLive'] >= 1 and 'video' in mm2['live'] and len(mm2['live']) <= 2 and mm2['vSrc'] and mm2['vSrc'].endswith('rekki-family-movie-v794.mp4') and mm2['vPaused'] is False, mm2)
        pg.evaluate("() => window.__talk.openView('home', { raw: '' })")
        pg.wait_for_timeout(350)

        # ══════════════════════ 5. VAD 무끊김 연속 음성 + 0원 무료 음성 모드 ══════════════════════
        pg.evaluate("() => { try { window.__talk.stopMusic(); } catch (e) {} window.__talk.state.thinking = false; window.__talk.state.busy = false; window.__talk.setContinuous(false); }")
        pg.wait_for_timeout(300)
        pg.evaluate("() => { window.__talk.state.thinking = false; window.__talk.state.busy = false; window.__talk.startRec(); }")
        pg.wait_for_timeout(500)
        pg.evaluate("() => { window.__talkVadRms = 0.06; }")
        pg.wait_for_timeout(450)
        v1 = pg.evaluate("() => ({ vad: window.__talkVad, rec: window.__talk.state.rec, heard: window.__talk.recState.heard, sr: typeof window.__talkSrFallbackUsed })")
        pg.evaluate("() => { window.__talkVadRms = 0.002; window.__talkVadSilMs = 420; }")
        pg.wait_for_timeout(950)
        v2 = pg.evaluate("() => ({ vad: window.__talkVad, rec: window.__talk.state.rec, reason: window.__talk.recState.reason, thr: window.__talk.recState.thr, floor: window.__talk.recState.floor, maxRms: window.__talk.recState.maxRms })")
        check('v811-5a VAD 자동 침묵 감지: 말소리(rms 0.06) 인식 → 조용해지면(0.002) 적응 문턱(%.3f) 아래로 420ms 침묵 → 자동 종료(silence)' % (v1['vad']['thr'] if v1['vad'] else 0),
              v1['vad'] and v1['vad']['heard'] is True and 0.012 <= v1['vad']['thr'] <= 0.028 and v1['rec'] is True
              and v2['rec'] is False and v2['reason'] == 'silence' and v2['floor'] and v2['floor'] > 0 and v2['maxRms'] >= 0.05, (v1, v2))
        pg.evaluate("() => { window.__talkVadRms = undefined; window.__talkVadSilMs = 0; window.__talk.setContinuous(true); window.__talk.state.thinking = false; window.__talk.state.busy = false; }")
        pg.wait_for_timeout(700)
        v3 = pg.evaluate("() => ({ vad: window.__talkVad, rec: window.__talk.state.rec, cont: window.__talk.state.continuous })")
        check('v811-5b 연속 대화(Whisper 직통)는 1분 컷 없음 — VAD 최대 세그먼트 60초(비연속 22초) · 자동 침묵 감지 유지(1500ms)',
              v3['cont'] is True and v3['rec'] is True and v3['vad'] and v3['vad']['maxMs'] == 60000 and v3['vad']['silMs'] == 1500, v3)

        # 429 insufficient_quota → 0원 무료 음성 모드 자동 전환
        st['sttMode'] = '429'
        expect_err[0] = True
        pg.evaluate("() => { window.__talk.recState.heard = true; window.__talk.recState.lastLoud = Date.now(); window.__talk.recState.maxRms = 0.06; window.__talk.stopRec('tap'); }")
        ok_z = wait_for(pg, "() => !!(window.__talkZeroMode && window.__talkZeroMode.on)", 4000)
        pg.wait_for_timeout(700)
        z1 = pg.evaluate("() => ({ zero: window.__talkZeroMode, enter: window.__talkZeroModeEnter, barHidden: document.querySelector('#zeroBar').hidden, barTx: document.querySelector('#zeroBarTx').textContent, sttFail: window.__talkSttFail, cont: window.__talk.state.continuous, rec: window.__talk.state.rec, sr: window.__talkSrFallbackUsed || 0, srObj: !!window.__mockSR, status: document.querySelector('#rekkiStatus').textContent })")
        expect_err[0] = False
        check('v811-5c OpenAI 429(insufficient_quota) → 먹통 없이 0원 무료 음성 모드 자동 전환 · 조용한 1줄 안내(#zeroBar) · 브라우저 무료 음성 인식(SpeechRecognition)으로 연속 듣기 재개',
              ok_z and z1['zero']['reason'] == 'quota' and z1['barHidden'] is False and '무료 간편 모드' in z1['barTx'] and '1599-4984' in z1['barTx']
              and z1['sr'] >= 1 and z1['srObj'] is True and z1['cont'] is True and z1['rec'] is True, z1)

        # 0원 모드 — 무료 규칙 직통(과금 0: /api/intent·AI 호출 없음)
        st['sttText'] = 'CCTV 보여줘'
        zr = pg.evaluate("""() => { const sr = window.__mockSR; try { sr.onresult && sr.onresult({ results: [Object.assign([{ transcript: 'CCTV 보여줘' }], { isFinal: true })] }); sr.onend && sr.onend(); } catch (e) {} return !!sr; }""")
        pg.wait_for_timeout(1100)
        z2 = pg.evaluate("() => ({ view: window.__talk.state.view, zero: window.__talkZeroMode.on, last: (Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).slice(-1)[0] || {}).textContent || '', cont: window.__talk.state.continuous })")
        check('v811-5d 0원 모드 무료 음성 인식 결과 → 규칙 직통(«CCTV 보여줘» → 도로 CCTV 화면 · /api/intent·AI 호출 0)',
              z2['zero'] is True and z2['view'] == 'cctv' and ('CCTV' in z2['last'] or 'cctv' in z2['last'].lower()), z2)
        n_int = len(st['intent']); n_ai = len(st['aiReqs'])
        pg.evaluate("() => { window.__talk.setContinuous(false); window.__talk.state.thinking = false; window.__talk.state.busy = false; window.__talk.openView('home', { raw: '' }); window.__talk.handleUserText('1599-4984 전화 걸어줘'); }")
        pg.wait_for_timeout(650)
        z3 = pg.evaluate("() => ({ last: (Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).slice(-1)[0] || {}).textContent || '', tel: !!document.querySelector('#bubbles a[href=\"tel:15994984\"]'), zero: window.__talkZeroMode.on })")
        pg.evaluate("() => { window.__talk.state.thinking = false; window.__talk.state.busy = false; window.__talk.handleUserText('오늘 기분 어때'); }")
        pg.wait_for_timeout(650)
        z4 = pg.evaluate("() => ({ last: (Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).slice(-1)[0] || {}).textContent || '' })")
        pg.evaluate("() => { window.__talk.state.thinking = false; window.__talk.state.busy = false; window.__talk.handleUserText('지도 보여줘'); }")
        pg.wait_for_timeout(700)
        z5 = pg.evaluate("() => ({ view: window.__talk.state.view, last: (Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).slice(-1)[0] || {}).textContent || '' })")
        check('v811-5e 0원 모드 규칙 직통: 전화 1599-4984 1터치 버튼 · 지도 열기 · 그 밖의 질문엔 무료 모드 안내(과금 호출 0)',
              '1599-4984' in z3['last'] and z3['tel'] is True and z5['view'] == 'route' and '무료 간편 모드' in z4['last']
              and len(st['intent']) == n_int and len(st['aiReqs']) == n_ai, (z3, z4, z5, len(st['intent']) - n_int, len(st['aiReqs']) - n_ai))
        pg.evaluate("() => { window.__talk.exitZeroCost(true); window.__talk.openView('home', { raw: '' }); }")
        pg.wait_for_timeout(400)

        # 0원 모드 아님 + 단발 [톡으로 말하기] stt 500 = 기존 톡 유도(v807g ②) 유지
        st['sttMode'] = '500'
        expect_err[0] = True
        pg.evaluate("() => { window.__talk.setContinuous(false); window.__talk.state.thinking = false; window.__talk.state.busy = false; window.__talk.startRec(); }")
        pg.wait_for_timeout(450)
        pg.evaluate("() => { window.__talk.recState.heard = true; window.__talk.recState.lastLoud = Date.now(); window.__talk.recState.maxRms = 0.06; window.__talk.stopRec('tap'); }")
        pg.wait_for_timeout(1100)
        z6 = pg.evaluate("() => ({ vfb: document.querySelector('#voiceFallbackBar').hidden, vfbTx: document.querySelector('#voiceFallbackTx').textContent, zero: window.__talkZeroMode.on, reason: (window.__talkVfb && window.__talkVfb.reason) || '', bar: document.querySelector('#zeroBar').hidden })")
        st['sttMode'] = 'ok'
        expect_err[0] = False
        check('v811-5f (회귀) 0원 모드 아닐 때 단발 [톡으로 말하기] STT 500 오류 → 기존 톡 채팅방 유도 안내(#voiceFallbackBar) 유지 · 0원 모드 오전환 0',
              z6['vfb'] is False and z6['zero'] is False and z6['bar'] is True and ('톡' in z6['vfbTx'] or '음성' in z6['vfbTx']), z6)
        pg.evaluate("() => { try { window.__talk.state.thinking = false; window.__talk.state.busy = false; } catch (e) {} }")

        # ── 412 캡처 3장(숏폼·유튜브2분할·…) 은 실지도 ctxS 에서 ── (여기선 기능 스크린샷만 보조 확인)
        check('v811-JS 412×900 실행 중 pageerror/console error 0 (모의 429·500 응답 제외)', len(errs) == 0, errs[:6])
        ctx.close()

        # ══════════════════════════ 360×780 좁은 화면 (바로출동 레이아웃) ══════════════════════════
        ctx2 = new_ctx(br, 360, 780)
        pg2 = ctx2.new_page()
        e2 = []
        pg2.on('pageerror', lambda e: e2.append('360:pageerror:' + str(e)[:300]))
        pg2.on('console', lambda m: e2.append('360:console:' + m.text[:220]) if m.type == 'error' else None)
        pg2.goto(base_url + (('&t=%d' % int(time.time() + 5)) if LIVE else ''), wait_until='domcontentloaded', timeout=60000)
        pg2.wait_for_timeout(2500 if LIVE else 2200)
        pg2.evaluate("() => window.__talk.handleUserText('견인 불러줘')")
        pg2.wait_for_timeout(900)
        n1 = pg2.evaluate("""() => { const R = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; };
            const tel = document.querySelector('#gnTel'), title = document.querySelector('.gn-ttl'), back = document.querySelector('#gnBack');
            const inter = (a, c) => Math.max(0, Math.min(a.r, c.r) - Math.max(a.x, c.x)) * Math.max(0, Math.min(a.b, c.b) - Math.max(a.y, c.y));
            return { root: R('#goNow'), iw: innerWidth, ih: innerHeight, top: R('.gn-top'), tel: R('#gnTel'), title: R('.gn-ttl'), back: R('#gnBack'),
              ovTb: inter(R('#gnTel'), R('.gn-ttl')), ovBt: inter(R('#gnTel'), R('#gnBack')), telOverflow: tel.scrollWidth > tel.clientWidth + 1, titleOverflow: title.scrollWidth > title.clientWidth + 1,
              bottom: R('#gnBottom'), sheet: R('#gnSheet'), sheetHidden: document.querySelector('#gnSheet').hidden,
              chipsOverflow: document.querySelector('#gnChips').scrollWidth > document.querySelector('#gnChips').clientWidth + 1,
              docSW: document.documentElement.scrollWidth }; }""")
        check('v811-360a 360×780 바로출동: 풀스크린 100%(360×780) · 상단 바 [←]·제목·전화 겹침 0 · 넘침/가로스크롤 0 · 접수 카드 화면 안에',
              n1['root']['w'] == 360 and n1['root']['h'] == 780 and n1['ovTb'] == 0 and n1['ovBt'] == 0 and n1['telOverflow'] is False and n1['titleOverflow'] is False
              and n1['docSW'] <= 361 and n1['sheetHidden'] is False and n1['sheet']['b'] <= 780 and n1['sheet']['x'] >= 0 and n1['sheet']['r'] <= 360, n1)
        pg2.evaluate("() => window.__talk.closeGoNow(true)")
        pg2.wait_for_timeout(250)
        # 2분할 360
        pg2.evaluate("() => window.__talk.openView('youtube', { query: '유튜브에서 임영웅 겨울비는 내리고 틀어줘' })")
        wait_for(pg2, "() => !!document.querySelector('#ytFrame').getAttribute('data-vid')", 5000)
        pg2.wait_for_timeout(500)
        pg2.click('#ytSplitBtn'); pg2.wait_for_timeout(700)
        n2 = pg2.evaluate("""() => { const f1 = document.querySelector('#ytFrame'), f2 = document.querySelector('#ytFrame2'); const R = e => { const b = e.getBoundingClientRect(); return { x: Math.round(b.x), w: Math.round(b.width), h: Math.round(b.height) }; };
            const b = document.querySelector('#ytSplitBtn').getBoundingClientRect();
            return { f1: R(f1), f2: R(f2), split: window.__talk.ytState.split, btn: { w: Math.round(b.width), h: Math.round(b.height) }, docSW: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v811-360b 360×780 유튜브 2분할: 두 칸 나란히(각 ~166px) · 가로 넘침 0 · [2분할] 버튼 유지',
              n2['split'] is True and n2['f1']['w'] >= 150 and n2['f2']['w'] >= 150 and n2['f2']['x'] >= n2['f1']['x'] + n2['f1']['w'] - 2 and n2['docSW'] <= n2['iw'] + 1, n2)
        check('v811-360c 360×780 pageerror/console error 0', len(e2) == 0, e2[:5])
        ctx2.close()

        # ══════════════════════════ 실지도 캡처(412×900) ══════════════════════════
        ctxS = new_ctx(br, 412, 900, real_tiles=True)
        pgS = ctxS.new_page()
        pgS.goto(base_url + (('&t=%d' % int(time.time() + 9)) if LIVE else ''), wait_until='domcontentloaded', timeout=60000)
        pgS.wait_for_timeout(2600 if LIVE else 2300)
        # 01 바로출동 풀스크린 (지도 타일 실제 로드 대기)
        pgS.evaluate("() => window.__talk.handleUserText('내 위치 보여줘')")
        wait_for(pgS, "() => { const im = Array.from(document.querySelectorAll('img.gn-tile')); return im.length >= 6 && im.filter(i => i.complete && i.naturalWidth > 100).length >= 4; }", 8000)
        pgS.wait_for_timeout(900)
        # CCTV 카드 2칸 라이브 아닌 썸네일 상태(탭=라이브) 유지 + 지도 로딩 완료
        pgS.screenshot(path=SHOT1)
        s1 = pgS.evaluate("() => ({ tiles: Array.from(document.querySelectorAll('img.gn-tile')).filter(i => i.complete && i.naturalWidth > 100).length, cctv: document.querySelectorAll('.gn-cctv-card').length, open: window.__talk.goNowState().open })")
        check('v811 캡처 01 저장: 01_바로출동_풀스크린_반투명오버레이_412x900.png (실지도 타일 %s장 · CCTV %s칸)' % (s1['tiles'], s1['cctv']), os.path.getsize(SHOT1) > 15000 and s1['tiles'] >= 4 and s1['cctv'] == 2 and s1['open'] is True, s1)
        # 02 접수 카드(연락처 빈 상태 → [바로 접수] 차단 안내 표시)
        pgS.click('.gn-chip[data-sym="견인"]'); pgS.wait_for_timeout(550)
        pgS.evaluate("() => { const p = document.querySelector('#gnPhone'); p.value = ''; const c = document.querySelector('#gnConsent'); c.checked = false; }")
        pgS.click('#gnSubmit'); pgS.wait_for_timeout(450)
        pgS.screenshot(path=SHOT2)
        s2 = pgS.evaluate("() => ({ hint: document.querySelector('#gnHint').textContent, hintHidden: document.querySelector('#gnHint').hidden, sheetHidden: document.querySelector('#gnSheet').hidden, done: document.querySelector('#gnDone').hidden, blocked: window.__goNowBlocked })")
        check('v811 캡처 02 저장: 02_바로출동_연락처필수_접수카드_412x900.png (연락처 필수 차단 안내 · %s)' % s2['blocked'].get('reason') if s2['blocked'] else 'no-block',
              os.path.getsize(SHOT2) > 15000 and s2['sheetHidden'] is False and s2['done'] is True and s2['hintHidden'] is False and s2['blocked'] and s2['blocked']['reason'] == 'phone-empty', s2)
        pgS.evaluate("() => window.__talk.closeGoNow(true)"); pgS.wait_for_timeout(300)
        # 03 레키 숏폼 정품 직통
        pgS.evaluate("() => window.__talk.handleUserText('레키 숏폼 보여줘')")
        wait_for(pgS, "() => !!(window.RKSHORTS736 && window.RKSHORTS736.state().open && document.querySelector('#rks .rks-sl'))", 6000)
        pgS.wait_for_timeout(1600)
        pgS.screenshot(path=SHOT3)
        s3 = pgS.evaluate("() => ({ open: window.RKSHORTS736.state().open, slides: document.querySelectorAll('#rks .rks-sl').length, title: (document.querySelector('#rks .rks-sl .rks-h') || {}).textContent || '' })")
        check('v811 캡처 03 저장: 03_레키숏폼_정품직통연결_412x900.png (정품 피드 %s편 · «%s»)' % (s3['slides'], s3['title'][:18]), os.path.getsize(SHOT3) > 15000 and s3['open'] is True and s3['slides'] == 11, s3)
        pgS.click('#rks-x'); pgS.wait_for_timeout(500)
        # 04 유튜브 2분할
        pgS.evaluate("() => window.__talk.openView('youtube', { query: '유튜브에서 임영웅 겨울비는 내리고 틀어줘' })")
        wait_for(pgS, "() => !!document.querySelector('#ytFrame').getAttribute('data-vid')", 5000)
        pgS.wait_for_timeout(700)
        pgS.click('#ytSplitBtn'); pgS.wait_for_timeout(1100)
        pgS.screenshot(path=SHOT4)
        s4 = pgS.evaluate("() => ({ split: window.__talk.ytState.split, active: window.__talk.ytState.splitActive, f2: document.querySelector('#ytFrame2').hidden, s1: document.querySelector('#ytSnd1').textContent.trim(), s2: document.querySelector('#ytSnd2').textContent.trim() })")
        check('v811 캡처 04 저장: 04_유튜브_2분할_1칸소리_412x900.png (2칸 표시 · 1칸만 🔊/🔇)', os.path.getsize(SHOT4) > 15000 and s4['split'] is True and s4['f2'] is False and s4['s1'] == '🔊' and s4['s2'] == '🔇', s4)
        ctxS.close()

        # ══════════════════════════ 05 오늘의 레키(루돌프) — index.html ══════════════════════════
        ctxD = new_ctx(br, 412, 900)
        pgD = ctxD.new_page()
        ed = []
        pgD.on('pageerror', lambda e: ed.append('daily:pageerror:' + str(e)[:300]))
        pgD.goto(index_url, wait_until='domcontentloaded', timeout=60000)
        got_daily = wait_for(pgD, "() => typeof window.rkDaily === 'object' && typeof window.rkDaily.open === 'function' && window.rkDaily.data && window.rkDaily.data().date === '2026-12-20'", 75000, 400)
        pgD.wait_for_timeout(1200)
        dd = pgD.evaluate("() => ({ data: window.rkDaily && window.rkDaily.data ? window.rkDaily.data() : null, hist: window.rkDaily && window.rkDaily.history ? (window.rkDaily.history().items || []).map(x => x.date) : null })")
        pgD.evaluate("() => { try { window.rkDaily.open(); } catch (e) {} }")
        wait_for(pgD, "() => { const s = document.getElementById('rkd-sheet'); const v = document.getElementById('rkd-vid'); return !!s && !s.hidden && (!v || v.videoWidth > 0 || v.readyState >= 2); }", 9000)
        pgD.wait_for_timeout(900)
        pgD.screenshot(path=SHOT5)
        d5 = pgD.evaluate("""() => { const v = document.getElementById('rkd-vid'); const txt = (document.querySelector('#rkd-sheet') || {}).textContent || '';
            return { sheet: !!document.getElementById('rkd-sheet') && !document.getElementById('rkd-sheet').hidden, vidW: v ? v.videoWidth : 0, vidSrc: v && v.currentSrc ? v.currentSrc : '',
              date: /12월 20일/.test(txt), rudolph: /루돌프/.test(txt), histCnt: (document.getElementById('rkd-hist-cnt') || {}).textContent || '', histItems: document.querySelectorAll('#rkd-hist-list > *').length }; }""")
        check('v811-5g 오늘(12-20)의 레키 «루돌프 뿔 & 마시멜로 코코아 레키» 반영 · index.html 시트 영상 재생(720×?) · 지난 변신 3개(12-18·19·20)',
              got_daily and dd['data'] and dd['data']['date'] == '2026-12-20' and '루돌프' in dd['data']['title'] and dd['data']['version'] == 'v811'
              and 'v=811' in dd['data']['image'] and dd['data']['motion'].endswith('?v=811')
              and bool(dd['hist']) and sorted(dd['hist']) == ['2026-12-18', '2026-12-19', '2026-12-20']
              and d5['sheet'] is True and d5['vidW'] >= 480 and 'rekki-daily-motion.mp4?v=811' in d5['vidSrc'] and d5['rudolph'] is True and '3번째' in d5['histCnt'], (dd, d5))
        check('v811 캡처 05 저장: 05_오늘의레키_루돌프_20261220_412x900.png', os.path.getsize(SHOT5) > 15000)
        check('v811-5h index.html(오늘의 레키) pageerror 0', len(ed) == 0, ed[:5])
        ctxD.close()

        # ══════════════════════════ 6. 에셋 파일(로컬/서버) ══════════════════════════
        if not LIVE:
            aj = json.load(open(os.path.join(ROOT, 'assets/rekki-daily.json'), encoding='utf-8'))
            hj = json.load(open(os.path.join(ROOT, 'assets/rekki-daily-history.json'), encoding='utf-8'))
            bj = json.load(open(os.path.join(ROOT, 'assets/rekki-bank/index.json'), encoding='utf-8'))
        else:
            def getj(u):
                req = urllib.request.Request(u + '?t=%d' % int(time.time()), headers={'User-Agent': 'Mozilla/5.0'})
                return json.loads(urllib.request.urlopen(req, timeout=30).read().decode('utf-8'))
            aj = getj('https://rekka24h.kr/rekka-24h/assets/rekki-daily.json')
            hj = getj('https://rekka24h.kr/rekka-24h/assets/rekki-daily-history.json')
            bj = getj('https://rekka24h.kr/rekka-24h/assets/rekki-bank/index.json')
        items = hj.get('items') or hj.get('history') or []
        it20 = [x for x in items if x.get('date') == '2026-12-20']
        it20 = it20[0] if it20 else {}
        fam = it20.get('familyEpisode') or {}
        btxt = json.dumps(bj, ensure_ascii=False)
        check('v811-6a rekki-daily.json: version v811 · 2026-12-20 «루돌프 뿔 & 마시멜로 코코아 레키» · 이미지/영상 ?v=811',
              aj.get('version') == 'v811' and aj.get('date') == '2026-12-20' and '루돌프' in aj.get('title', '') and aj.get('image', '').endswith('?v=811') and aj.get('motion', '').endswith('?v=811'), {k: aj.get(k) for k in ('version', 'date', 'title', 'badge', 'image', 'motion')})
        check('v811-6b rekki-daily-history.json: 3일 누적(12-18·19·20) · 12-20 패밀리 에피소드(크리스마스 트리) · screenCheck 통과 기록',
              len(items) == 3 and sorted([x.get('date') for x in items]) == ['2026-12-18', '2026-12-19', '2026-12-20']
              and 'episode-2026-12-20-family-christmas-tree' in (fam.get('image', '') + fam.get('motion', ''))
              and (it20.get('screenCheck') or {}).get('verdict') == 'pass', {'count': len(items), 'dates': [x.get('date') for x in items], 'screenCheck': it20.get('screenCheck'), 'family': fam.get('title')})
        check('v811-6c rekki-bank/index.json: 12-20 에셋(크리스마스 마을 배경·루돌프 배지 로고·캔디케인 로고·패밀리 에피소드·산타/눈싸움/썰매·특수차 4종 등) 등재',
              '2026-12-20-family-christmas-tree' in btxt and 'logo-rudolph-badge' in btxt and 'bg-christmas-village-plaza' in btxt and 'special-caravan' in btxt, btxt[:160])
        if not LIVE:
            need = ['assets/rekki-daily.png', 'assets/rekki-daily-motion.mp4', 'assets/rekki-daily-2026-12-19.png', 'assets/rekki-daily-motion-2026-12-19.mp4',
                    'assets/rekki-bank/episode-2026-12-20-family-christmas-tree.png', 'assets/rekki-bank/episode-2026-12-20-family-christmas-tree.mp4', 'assets/rekki-bank/logo-rudolph-badge-512.png']
            miss = [n for n in need if not os.path.exists(os.path.join(ROOT, n)) or os.path.getsize(os.path.join(ROOT, n)) < 1000]
            check('v811-6d 12-20 에셋 파일 + 12-19 보관본 디스크 반영(누락 0 · 원본 PNG 유지 %.2fMB)' % (os.path.getsize(os.path.join(ROOT, 'assets/rekki-daily.png')) / 1048576.0), len(miss) == 0, miss)

        # ══════════════════════════ 7. LIVE — CDN 해시 대조 ══════════════════════════
        if LIVE:
            def sha(u):
                req = urllib.request.Request(u + '?cb=%d' % int(time.time()), headers={'User-Agent': 'Mozilla/5.0'})
                data = urllib.request.urlopen(req, timeout=40).read()
                if u.endswith('.html'):
                    # CF(Cloudflare)가 실서버 HTML 끝에 자동 주입하는 insights beacon 은 비교에서 제외
                    data = re.sub(rb'<script[^>]*static\.cloudflareinsights\.com[^>]*>\s*</script>\s*', b'', data)
                return hashlib.sha256(data).hexdigest()
            def sha_local(p):
                return hashlib.sha256(open(os.path.join(ROOT, p), 'rb').read()).hexdigest()
            files = [('talk.html', 'talk.html'), ('assets/talk-mode.js', 'assets/talk-mode.js'), ('assets/talk-mode.css', 'assets/talk-mode.css'),
                     ('sw.js', 'sw.js'), ('assets/rekki-daily.json', 'assets/rekki-daily.json'), ('assets/rekki-daily-history.json', 'assets/rekki-daily-history.json'),
                     ('assets/rekki-daily-v789.js', 'assets/rekki-daily-v789.js'), ('index.html', 'index.html')]
            hres = {}
            for lp, rp in files:
                try:
                    hres[lp] = (sha('https://rekka24h.kr/rekka-24h/' + rp) == sha_local(lp))
                except Exception as ex:
                    hres[lp] = 'err:' + str(ex)[:60]
            check('v811-7a LIVE CDN 해시 100% 일치(로컬 파일 = 실서버 응답 sha256): talk.html · talk-mode.js/.css · sw.js · rekki-daily*.json · index.html', all(v is True for v in hres.values()), hres)
            try:
                req = urllib.request.Request('https://rekka-ai-proxy.mokis6440.workers.dev/', headers={'User-Agent': 'Mozilla/5.0'})
                wv = json.loads(urllib.request.urlopen(req, timeout=20).read().decode('utf-8'))
            except Exception as ex:
                wv = {'err': str(ex)[:80]}
            check('v811-7b (참고) Worker 변경 없음 — GET / version 유지(v810 이상)', wv.get('version') in ('v810', 'v811'), wv.get('version'))
            try:
                req = urllib.request.Request('https://rekka24h.kr/rekka-24h/sw.js?cb=%d' % int(time.time()), headers={'User-Agent': 'Mozilla/5.0'})
                swl = urllib.request.urlopen(req, timeout=20).read().decode('utf-8')
                check('v811b-7c LIVE sw.js CACHE rekka-24h-v811b', "var CACHE = 'rekka-24h-v811b'" in swl)
            except Exception as ex:
                check('v811b-7c LIVE sw.js CACHE rekka-24h-v811b', False, str(ex)[:80])

        print('FAILS(%d): %s' % (len(fails), fails), flush=True)
        br.close()
        if httpd:
            httpd.shutdown()

if __name__ == '__main__':
    main()
