# -*- coding: utf-8 -*-
"""v814j 검증 — 24시 고객 앱(talk.html)
  ① (치명·#559·#560) 유튜브가 열려 있거나 직전이 음악/유튜브여도
     “내 말 들려?” · “내 말 들려? 레키야?” · “들려?” · “여기 있어?” · “안녕” 같은 일반 대화/확인 질문은
     유튜브 검색 미호출 + 일반 AI 답변 (isYtChatCheck 6중 가드 · 서버가 유튜브 intent 로 보내도 차단)
     · “이선희 소녀의 기도 노래 틀어줘” 는 여전히 정상 유튜브 검색·재생
  ② (#554) STT 오인식 보정: “화란에서 청북까지 경로” → “발안에서 청북까지” (parseRoute 발안→청북 · OSRM 실좌표)
     · “전국 간주해 지도 틀어줘” → “전국 관제 지도 틀어줘” → 전국 관제 열림
  ③ (#558) “청북IC 근처 CCTV 영상 틀어줘” → CCTV 뷰 + 검색/필터 인자 전달
     (talk-mode /api/cctv?…&kw=청북IC · 청북IC 중심 좌표 · 이름 매칭 우선 정렬 · 정품 4+1 #cctv-q=청북IC·중심 좌표)
  ④ (steering #552) “5톤차 견인해서 발안IC 들려서 청북까지 차량은 윙바디 차량 경로 띄워줘”
     → 견적 단축 응답에 막히지 않고 경로 지도 + 실거리 표준 견적 함께 안내 (발안IC → 청북)
  ⑤ (steering #555) 경로/거리 직후 “적재 몇 키로야?” · “몇 키로야?” → 화물 적재량이 아니라 직전 경로 거리 질문
  사용: python3 verify_v814j.py          (로컬)
        LIVE=1 python3 verify_v814j.py   (실서버 + CDN sha256 + 캡처)
"""
import os, sys, re, time, json, hashlib, threading, functools, urllib.request, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v814j'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8899
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=815b&dev=4984&now=1'
LOCAL_URL = 'http://127.0.0.1:%d/talk.html?v=815b&dev=4984&now=1' % PORT

VPS = [
    ('01_작은폰_360x780', 360, 780),
    ('02_표준폰_412x900', 412, 900),
    ('03_폴드세로_674x841', 674, 841),
    ('04_폴드가로_841x674', 841, 674),
]
S01 = SHOTS + '/01_유튜브열림_내말들려_일반답변_412x900.png'
S02 = SHOTS + '/02_화란발안_청북_경로_412x900.png'
S03 = SHOTS + '/03_청북IC_근처_CCTV_검색필터_412x900.png'
S04 = SHOTS + '/04_적재몇키로_직전경로거리_412x900.png'
S05 = SHOTS + '/05_5톤윙바디_발안IC청북_경로견적_412x900.png'
S06 = SHOTS + '/06_표준요금표_크레인사용대수_1대_412x900.png'

# 청북 매칭 2곳을 뒤쪽에 둬서 ‘이름 매칭 우선 정렬(필터)’이 실제로 동작하는지 확인한다
CCTV_ITEMS = [
    {'name': '[국도39호선] 화성 송라저수지', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam1.png', 'lat': 37.283, 'lng': 126.909, 'distKm': 26.2},
    {'name': '[국도39호선] 화성 함백교차로', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam2.png', 'lat': 37.2768, 'lng': 126.909, 'distKm': 26.9},
    {'name': '[서해안고속도로] 매송IC', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam3.png', 'lat': 37.2777, 'lng': 126.8975, 'distKm': 27.5},
    {'name': '[국도77호선] 화성 문호교차로', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam4.png', 'lat': 37.2615, 'lng': 126.812, 'distKm': 30.1},
    {'name': '[평택제천고속도로] 청북IC', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam5.png', 'lat': 37.0488, 'lng': 126.9221, 'distKm': 0.2},
    {'name': '[국도38호선] 평택 청북 교차로', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam6.png', 'lat': 37.051, 'lng': 126.925, 'distKm': 0.6},
]
NOMI_RULES = [
    (('발안',), [{'lat': '37.1275905', 'lon': '126.8807842', 'display_name': '발안, 화성시, 경기도, 대한민국', 'class': 'place', 'type': 'town', 'category': 'place'}]),
    (('청북',), [{'lat': '37.0487996', 'lon': '126.9220843', 'display_name': '청북IC, 평택시, 경기도, 대한민국', 'class': 'highway', 'type': 'motorway_junction', 'category': 'highway'}]),
]
AI_REPLY = '네, 잘 듣고 있어요. 레키가 듣고 있습니다.'

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:900]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)


def main():
    httpd = None
    if not LIVE:
        httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base_url = LIVE_URL if LIVE else LOCAL_URL
    print('URL', base_url, 'LIVE' if LIVE else 'LOCAL', flush=True)

    st = {'ytq': [], 'cctv': [], 'nomi': [], 'osrm': [], 'aiQ': [],
          'intentResp': {'ok': True, 'intent': 'chat', 'command': '', 'confidence': 0.9, 'corrected': ''},
          'aiResp': None}
    CORS_H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'}

    def h(route):
        u = route.request.url
        if route.request.method == 'OPTIONS':
            route.fulfill(status=204, headers=CORS_H, body=''); return
        if 'router.project-osrm.org' in u:
            st['osrm'].append(u)
            part = u.split('/driving/')[1].split('?')[0]
            coords = [[float(x.split(',')[0]), float(x.split(',')[1])] for x in part.split(';')]
            j = {'code': 'Ok', 'routes': [{'distance': 16200, 'duration': 1440,
                 'geometry': {'coordinates': coords, 'type': 'LineString'}, 'legs': []}],
                 'waypoints': [{'location': c} for c in coords]}
            route.fulfill(status=200, content_type='application/json', body=json.dumps(j)); return
        if 'nominatim.openstreetmap.org' in u:
            st['nomi'].append(u)
            q = urllib.parse.parse_qs(urllib.parse.urlparse(u).query).get('q', [''])[0]
            j = []
            for keys, rows in NOMI_RULES:
                if any(k in q for k in keys):
                    j = rows; break
            route.fulfill(status=200, content_type='application/json', body=json.dumps(j, ensure_ascii=False)); return
        if 'photon.komoot.io' in u:
            route.fulfill(status=200, headers=CORS_H, content_type='application/json',
                          body=json.dumps({'type': 'FeatureCollection', 'features': []})); return
        if '/api/tts' in u:
            route.fulfill(status=200, content_type='audio/wav', body=base.WAV); return
        if '/api/yt-search' in u:
            st['ytq'].append(u)
            q = urllib.parse.parse_qs(urllib.parse.urlparse(u).query).get('q', [''])[0]
            j = {'ok': True, 'items': [{'id': 'MOCKYT0001', 'title': ('이선희 - 소녀의 기도' if '이선희' in q else (q + ' 모의 영상')), 'channel': '렉카연대', 'duration': '3:00'}]}
            route.fulfill(status=200, content_type='application/json', body=json.dumps(j, ensure_ascii=False)); return
        if '/api/cctv' in u and '/api/cctv-map' not in u and '/api/cctv/stream' not in u:
            st['cctv'].append(u)
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': CCTV_ITEMS}, ensure_ascii=False)); return
        if '/api/geo/where' in u:
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'city': '경기', 'gu': '안산시 상록구', 'name': '부곡동'}, ensure_ascii=False)); return
        if 'tile.openstreetmap.org' in u:
            route.fulfill(status=200, content_type='image/png', body=base.PNG1); return
        if '/api/intent' in u:
            try:
                body = json.loads(route.request.post_data or '{}')
                st.setdefault('intentQ', []).append(body.get('text', ''))
            except Exception:
                pass
            route.fulfill(status=200, content_type='application/json', body=json.dumps(st.get('intentResp') or {'ok': True, 'intent': 'chat', 'command': ''}, ensure_ascii=False)); return
        if 'rekka-ai-proxy.mokis6440.workers.dev' in u and urllib.parse.urlparse(u).path in ('', '/', '/api/chat'):
            try:
                body = json.loads(route.request.post_data or '{}')
                st['aiQ'].append(body.get('query', ''))
            except Exception:
                pass
            rep = st.get('aiResp') or {'ok': True, 'reply': AI_REPLY, 'intent': 'chat', 'command': '', 'followups': [], 'items': []}
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps(rep, ensure_ascii=False)); return
        base.make_routes(st)(route)

    def new_ctx(br, w, h_):
        ctx = br.new_context(viewport={'width': w, 'height': h_}, device_scale_factor=2, is_mobile=True, has_touch=True,
                             permissions=['camera', 'microphone', 'geolocation', 'clipboard-read', 'clipboard-write'],
                             geolocation={'latitude': 37.3345, 'longitude': 126.8636}, timezone_id='Asia/Seoul', accept_downloads=True,
                             user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        for pat in ['https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**',
                    'https://www.youtube.com/**', 'https://www.youtube-nocookie.com/**', 'https://i.ytimg.com/**', 'https://ytimg.com/**',
                    'https://api.open-meteo.com/**', 'https://cctv.mock.local/**', 'https://tile.openstreetmap.org/**',
                    'https://router.project-osrm.org/**', 'https://nominatim.openstreetmap.org/**', 'https://photon.komoot.io/**']:
            ctx.route(pat, h)
        ctx.add_init_script(base.INIT_JS)
        return ctx

    def goto(pg, url):
        pg.goto(url + '&t=%d' % int(time.time()), wait_until='domcontentloaded', timeout=60000)
        pg.wait_for_timeout(2300)

    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                 '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        errs = []
        res_table = {}

        # ══════════════════════ 0. 버전 태그·정적 마커 ══════════════════════
        ctx0 = new_ctx(br, 412, 900)
        pg0 = ctx0.new_page()
        pg0.on('pageerror', lambda e: errs.append('V0:' + str(e)[:240]))
        goto(pg0, base_url)
        v0 = pg0.evaluate("""async () => { const js = (document.querySelector('script[src*="talk-mode.js"]') || {}).src || '';
          const css = (document.querySelector('link[href*="talk-mode.css"]') || {}).href || '';
          const camJs = (document.querySelector('script[src*="rk-talk-cam-v803.js"]') || {}).src || '';
          const camCss = (document.querySelector('link[href*="rk-talk-cam-v803.css"]') || {}).href || '';
          let sw = '', tm = '', tc = '', th = ''; try { sw = await (await fetch('sw.js?t=' + Date.now())).text(); tm = await (await fetch('assets/talk-mode.js?t=' + Date.now())).text(); tc = await (await fetch('assets/talk-mode.css?t=' + Date.now())).text(); th = await (await fetch('talk.html?t=' + Date.now())).text(); } catch (e) {}
          const iMk = tc.lastIndexOf('v814k —'); const iEnd = iMk >= 0 ? tc.indexOf('/* ══', iMk + 8) : -1; const block = iMk >= 0 ? tc.slice(iMk, iEnd > iMk ? iEnd : undefined) : '';
          return { js, css, camJs, camCss, cache: sw.includes("var CACHE = 'rekka-24h-v815b'"),
            core: sw.includes("'./talk.html?v=815b'") && sw.includes("'./assets/talk-mode.css?v=815b'") && sw.includes("'./assets/talk-mode.js?v=815b'")
              && sw.includes("'./assets/rk-cctv-v813.css?v=815b'") && sw.includes("'./assets/rk-cctv-v813.js?v=815b'")
              && sw.includes("'./assets/rk-talk-cam-v803.js?v=815b'") && sw.includes("'./assets/boot/h/cctv-sheet.html?v=815b'"),
            note: sw.indexOf('v814k — ') >= 0 && sw.indexOf('v814j — ') >= 0,
            bundle: tm.includes('assets/rk-cctv-v813.css?v=815b') && tm.includes('assets/rk-cctv-v813.js?v=815b') && tm.includes('assets/boot/h/cctv-sheet.html?v=815b'),
            cssBlock: block,
            marks: {
              jsYtGuard: tm.includes('function isYtChatCheck') && tm.includes('if (isYtChatCheck(t)) return false') && tm.includes('if (isYtChatCheck(s)) return null') && tm.includes('if (isYtChatCheck(text)) return false') && tm.includes('if (isYtChatCheck(q || \\'\\')) return null'),
              jsFix: tm.includes('화란') && tm.includes("'발안IC':") && tm.includes("'청북IC':") && tm.includes('간주해|간주|관주해|간제') && tm.includes("$1발안"),
              jsCctvKw: tm.includes('function cctvPlaceOf') && tm.includes('function cctvApplyPlaceFilter') && tm.includes('function cctvKwCore') && tm.includes("'&kw=' + encodeURIComponent(kw)") && tm.includes("cctvPlaceOf(all || raw || q)") && tm.includes("place: cctvPlaceOf(s)") && tm.includes("'place:' + place") && tm.includes("if (csub.indexOf('place:') === 0)") && tm.includes('window.__talkCctvQuery') && tm.includes('window.__talkCctvFilter'),
              jsRoute552: tm.includes('function matchRouteDistFollowup') && tm.includes('들려서|들러서') && tm.includes('경로 거리') && tm.includes('견인해서|견인하여|견인해|견인') && tm.includes('var prq = parseRoute(s)'),
              jsRkDistGeo: tm.includes('window.rkDistGeo = function') && tm.includes('geocodePlace(fixPlaceNames(String(q || \\'\\'))'),
              jsMarkup: tm.includes("'크레인 (사용대수)'") && tm.includes("kind === 'hour' ? '시간' : (kind === 'dolly' ? '회' : '대')") && tm.includes("c.crane.qty + '대 — '"),
              htmlNoOld: !th.includes('?v=814i')
            } }; }""")
        _strip = re.sub(r'/\*.*?\*/', '', v0.get('cssBlock') or '', flags=re.S)
        v0['marks']['blur0'] = ('v814k —' in (v0.get('cssBlock') or '')) and (re.search(r'backdrop-filter\s*:', _strip) is None)
        check('v814j-0 (v814k 호환) 버전 태그: talk.html·talk-mode.css/js?v=815b · rk-talk-cam-v803?v=815b · sw CACHE rekka-24h-v815 + CORE + v814k 주석 · cctvroom 번들 v814k · 유튜브 대화가드·STT 보정·CCTV 키워드·#552/#555 코드 · 새 CSS blur 추가 0',
              'talk-mode.js?v=815b' in v0['js'] and 'talk-mode.css?v=815b' in v0['css'] and 'rk-talk-cam-v803.js?v=815b' in v0['camJs'] and 'rk-talk-cam-v803.css?v=815b' in v0['camCss']
              and v0['cache'] and v0['core'] and v0['note'] and v0['bundle'] and all(v0['marks'].values()), v0['marks'])
        ctx0.close()

        # ══════════════════════ 1. 4개 규격: pageerror 0 · 가로 넘침 0 ══════════════════════
        for idx, (name, w, hh) in enumerate(VPS):
            tag = name.split('_')[0]
            ctx = new_ctx(br, w, hh)
            pg = ctx.new_page()
            pg.on('pageerror', lambda e, t=tag: errs.append(t + ':' + str(e)[:240]))
            goto(pg, base_url)
            m = pg.evaluate("""() => ({ iw: innerWidth, ih: innerHeight, sw: document.documentElement.scrollWidth, bodySw: document.body.scrollWidth,
              rootSw: document.getElementById('talkRoot').scrollWidth, rootCw: document.getElementById('talkRoot').clientWidth })""")
            perrs = len([e for e in errs if e.startswith(tag)])
            check('v814j-1%s %s: pageerror 0 · 가로 넘침 0 (문서 %d ≤ 화면 %d · root %d/%d)' % (tag, name, m['sw'], m['iw'], m['rootSw'], m['rootCw']),
                  perrs == 0 and m['sw'] <= m['iw'] + 1 and m['bodySw'] <= m['iw'] + 1 and m['rootSw'] <= m['rootCw'] + 1, {'m': m, 'errs': [e for e in errs if e.startswith(tag)][:2]})
            res_table[name] = {'pageerror': perrs, 'overflowX': m['sw'] - m['iw']}
            ctx.close()

        # ══════════════════════ 2. 단위 검증 (가드·보정·파서·CCTV 키워드) ══════════════════════
        ctx2 = new_ctx(br, 412, 900)
        pg2 = ctx2.new_page()
        pg2.on('pageerror', lambda e: errs.append('U:' + str(e)[:240]))
        goto(pg2, base_url)
        u = pg2.evaluate("""() => {
          const T = window.__talk; const out = {};
          out.chat = ['내 말 들려?', '내 말 들려? 레키야?', '들려?', '여기 있어?', '안녕', '레키야?', '잘 들려?', '뭐해?'].map(t => [t, T.isYtChatCheck(t)]);
          out.play = ['이선희 소녀의 기도 노래 틀어줘', '이선희 소녀의 기도 들어줘', '임영웅 노래 틀어줘', '노래 틀어줘'].map(t => [t, T.isYtChatCheck(t)]);
          out.inView = ['내 말 들려?', '내 말 들려? 레키야?', '여기 있어?', '안녕', '들려?'].map(t => [t, T.isYoutubeInViewCmd(t)]);
          out.inViewPlay = ['이선희 소녀의 기도 노래 틀어줘', '임영웅 노래 틀어줘', '들려줘'].map(t => [t, T.isYoutubeInViewCmd(t)]);
          out.playCmd = ['내 말 들려?', '내 말 들려? 레키야?', '들려?', '여기 있어?', '안녕'].map(t => [t, T.matchYoutubePlayCmd(t)]);
          out.playCmdOk = ['이선희 소녀의 기도 들어줘', '임영웅 노래 틀어줘'].map(t => [t, !!(T.matchYoutubePlayCmd(t) && T.matchYoutubePlayCmd(t).kind === 'youtube')]);
          out.fixP = T.fixPlaceNames('화란에서 청북까지 경로 띄워줘');
          out.fixP2 = T.fixPlaceNames('화란IC 들려서 청북까지');
          out.fixT = T.fixTalkTypos('전국 간주해 지도 틀어줘');
          out.fixT2 = T.fixTalkTypos('간주해 화면 보여줘');
          out.pr1 = T.parseRoute('화란에서 청북까지 경로');
          out.pr2 = T.parseRoute('5톤차 견인해서 발안IC 들려서 청북까지 차량은 윙바디 차량 경로 띄워줘');
          out.ic = [T.IC_FIX['청북IC'] && T.IC_FIX['청북IC'].lat, T.IC_FIX['청북IC'] && T.IC_FIX['청북IC'].lng, T.IC_FIX['발안IC'] && T.IC_FIX['발안IC'].lat, T.IC_FIX['발안IC'] && T.IC_FIX['발안IC'].lng];
          out.places = ['청북IC 근처 CCTV 영상 틀어줘', '매송IC 부근 CCTV 보여줘', '매송 아이씨 근처 씨시티비 틀어줘', '도로 CCTV 보여줘', 'CCTV 영상 틀어줘', '내 주변 CCTV 틀어줘', '현위치 주변 CCTV 틀어줘', '청북IC CCTV 틀어줘'].map(t => [t, T.cctvPlaceOf(t)]);
          out.kwCore = T.cctvKwCore('청북IC');
          return out;
        }""")
        check('v814j-2a isYtChatCheck: “내 말 들려?”·“내 말 들려? 레키야?”·“들려?”·“여기 있어?”·“안녕”·“레키야?”·“잘 들려?”·“뭐해?” 모두 대화(true) · 재생 요청(이선희 소녀의 기도 노래 틀어줘 등)은 false',
              all(x[1] is True for x in u['chat']) and all(x[1] is False for x in u['play']), {'chat': u['chat'], 'play': u['play']})
        check('v814j-2b isYoutubeInViewCmd·matchYoutubePlayCmd: 유튜브가 열려 있어도 대화 문구는 false/null · “이선희 소녀의 기도 노래 틀어줘”·“임영웅 노래 틀어줘”·“들려줘”는 유튜브 유지',
              all(x[1] is False for x in u['inView']) and all(x[1] is True for x in u['inViewPlay'])
              and all(x[1] is None for x in u['playCmd']) and all(x[1] is True for x in u['playCmdOk']),
              {'inView': u['inView'], 'inViewPlay': u['inViewPlay'], 'playCmd': u['playCmd'], 'playCmdOk': u['playCmdOk']})
        check('v814j-2c STT 보정: fixPlaceNames(“화란에서 청북까지 경로 띄워줘”) = “%s” · “화란IC 들려서 청북까지” = “%s” · fixTalkTypos(“전국 간주해 지도 틀어줘”) = “%s”' % (u['fixP'], u['fixP2'], u['fixT']),
              u['fixP'] == '발안에서 청북까지 경로 띄워줘' and u['fixP2'] == '발안IC 들려서 청북까지' and u['fixT'] == '전국 관제 지도 틀어줘' and u['fixT2'] == '관제 화면 보여줘',
              {'fixP': u['fixP'], 'fixP2': u['fixP2'], 'fixT': u['fixT'], 'fixT2': u['fixT2']})
        check('v814j-2d parseRoute: “화란에서 청북까지 경로” → 발안→청북 · “5톤차 견인해서 발안IC 들려서 청북까지 … 경로 띄워줘” → 발안IC→청북 · IC_FIX 발안/청북 좌표 등록',
              u['pr1'] and u['pr1'].get('from') == '발안' and u['pr1'].get('to') == '청북'
              and u['pr2'] and u['pr2'].get('from') == '발안IC' and u['pr2'].get('to') == '청북'
              and abs(u['ic'][0] - 37.0487996) < 1e-6 and abs(u['ic'][1] - 126.9220843) < 1e-6 and abs(u['ic'][2] - 37.1275905) < 1e-6,
              {'pr1': u['pr1'], 'pr2': u['pr2'], 'ic': u['ic']})
        pmap = dict(u['places'])
        check('v814j-2e cctvPlaceOf: “청북IC 근처 CCTV 영상 틀어줘”→“청북IC” · “매송IC 부근 CCTV 보여줘”→“매송IC” · “매송 아이씨 근처…”→“매송IC” · “청북IC CCTV 틀어줘”→“청북IC” · “도로/CCTV/내 주변/현위치 주변”→빈 값',
              pmap['청북IC 근처 CCTV 영상 틀어줘'] == '청북IC' and pmap['매송IC 부근 CCTV 보여줘'] == '매송IC'
              and pmap['매송 아이씨 근처 씨시티비 틀어줘'] == '매송IC' and pmap['청북IC CCTV 틀어줘'] == '청북IC'
              and pmap['도로 CCTV 보여줘'] == '' and pmap['CCTV 영상 틀어줘'] == '' and pmap['내 주변 CCTV 틀어줘'] == '' and pmap['현위치 주변 CCTV 틀어줘'] == ''
              and u['kwCore'] == '청북', u['places'])
        ctx2.close()

        # ══════════════════════ 3. 실사용 대화 흐름 (#559 #560 → 정상 유튜브 → #554 → #555 → #552 → #555 → #558) ══════════════════════
        ctx = new_ctx(br, 412, 900)
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('FLOW:' + str(e)[:240]))
        goto(pg, base_url)

        LAST = """() => { const bs = document.querySelectorAll('#bubbles .tr-msg'); const lastU = bs[bs.length-2], lastA = bs[bs.length-1];
          const q = s => document.querySelector(s);
          return { view: window.__talk.state.view, nw: window.__talk.state.nationwide, lastUser: window.__talk.state.lastUserText || '',
            u: (lastU && lastU.querySelector('.tr-bub') || {}).textContent || '', a: (lastA && lastA.querySelector('.tr-bub') || {}).textContent || '',
            ytq: window.__talk.ytState.q, ytLastAt: (window.__talkLastYtVideo || {}).at || 0,
            route: window.__talk.state.route ? { ok: !!window.__talk.state.route.ok, km: window.__talk.state.route.km, min: window.__talk.state.route.min,
              o: (window.__talk.state.route.o || {}).name || '', d: (window.__talk.state.route.d || {}).name || '' } : null,
            cctvQ: window.__talkCctvQuery || null, cctvF: window.__talkCctvFilter || null,
            cctvSub: (q('#cctvSub') || {}).textContent || '', cctvNames: Array.from(document.querySelectorAll('#cctvGrid .tr-cctv-name')).map(e => e.textContent),
            sheet: !!(q('#cctv-sheet') && !q('#cctv-sheet').hidden), cctvInput: (q('#cctv-q') || {}).value || '',
            rkPt: (window.rkCctv && window.rkCctv.point) || null, rkItems: ((window.rkCctv && window.rkCctv.items) || []).map(x => x.name),
            rdFollow: window.__talkRouteDistFollowup || null }; }"""

        def say(txt, wait_ms=1500, timeout=12000):
            pg.evaluate("(t) => window.__talk.handleUserText(t, {via:'voice'})", txt)
            pg.wait_for_timeout(150)
            try:
                pg.wait_for_function("() => !window.__talk.state.busy", timeout=timeout)
            except Exception:
                pass
            pg.wait_for_timeout(wait_ms)
            return pg.evaluate(LAST)

        # (a) 유튜브가 아닌 상태에서도 대화가 유튜브로 새지 않는다
        n0 = len(st['ytq']); ai0 = len(st['aiQ'])
        r = say('내 말 들려?', 900)
        check('v814j-3a 유튜브 닫힌 상태 “내 말 들려?” → 유튜브 검색 0 · 일반 AI 답변(«%s»)' % r['a'][:60],
              len(st['ytq']) == n0 and AI_REPLY in r['a'] and '영상을 위 화면에 틀었어요' not in r['a'] and len(st['aiQ']) > ai0, {'ytq': len(st['ytq']) - n0, 'a': r['a']})
        r = say('안녕', 900)
        check('v814j-3b “안녕” → 유튜브 검색 0 · 일반 AI 답변', len(st['ytq']) == n0 and AI_REPLY in r['a'] and '영상을 위 화면에 틀었어요' not in r['a'], {'a': r['a']})
        r = say('여기 있어?', 900)
        check('v814j-3c “여기 있어?” → 유튜브 검색 0 · 일반 AI 답변', len(st['ytq']) == n0 and AI_REPLY in r['a'], {'a': r['a']})

        # (b) 정상 유튜브 재생 (이선희 소녀의 기도)
        y0 = len(st['ytq'])
        r = say('이선희 소녀의 기도 노래 틀어줘', 1800)
        yq = urllib.parse.parse_qs(urllib.parse.urlparse(st['ytq'][-1]).query).get('q', [''])[0] if len(st['ytq']) > y0 else ''
        check('v814j-3d “이선희 소녀의 기도 노래 틀어줘” → 유튜브 검색 정상 호출(ytq+1 · q=«%s») · view youtube · «‘…’ 영상을 위 화면에 틀었어요»' % yq,
              len(st['ytq']) - y0 == 1 and ('이선희' in yq and '소녀의 기도' in yq) and r['view'] == 'youtube'
              and ('영상을 위 화면에 틀었어요' in r['a']) and ('이선희 소녀의 기도' in r['a']), {'ytq': len(st['ytq']) - y0, 'q': yq, 'view': r['view'], 'a': r['a'][:120]})

        # (c) 유튜브가 열린 상태 + 직전 발화가 음악 — 대화가 유튜브를 가로채지 않는다 (#559 · #560)
        y1 = len(st['ytq']); ytqKeep = r['ytq']; ytAtKeep = r['ytLastAt']
        r = say('내 말 들려?', 1000)
        check('v814j-3e (치명 #559) 유튜브 열린 상태 “내 말 들려?” → 유튜브 검색 미호출(ytq+0) · ytState.q 유지(«%s») · 일반 답변 «%s» · “영상을 위 화면에 틀었어요” 0' % (r['ytq'], r['a'][:60]),
              len(st['ytq']) == y1 and r['ytq'] == ytqKeep and r['ytLastAt'] == ytAtKeep and AI_REPLY in r['a']
              and '영상을 위 화면에 틀었어요' not in r['a'] and '내 말 들려' not in (r['ytq'] or ''),
              {'ytqDelta': len(st['ytq']) - y1, 'ytq': r['ytq'], 'a': r['a'][:100]})
        pg.screenshot(path=S01)
        check('v814j 캡처 01 저장: 01_유튜브열림_내말들려_일반답변_412x900.png', os.path.getsize(S01) > 15000, os.path.getsize(S01))

        r = say('내 말 들려? 레키야?', 1000)
        check('v814j-3f (치명 #560) “내 말 들려? 레키야?” → 유튜브 검색 미호출(ytq+0) · 일반 답변 «%s» · “영상을 위 화면에 틀었어요” 0' % r['a'][:60],
              len(st['ytq']) == y1 and r['ytq'] == ytqKeep and AI_REPLY in r['a'] and '영상을 위 화면에 틀었어요' not in r['a'],
              {'ytqDelta': len(st['ytq']) - y1, 'a': r['a'][:100]})
        r = say('들려?', 900)
        check('v814j-3g “들려?” → 유튜브 검색 미호출 · 일반 답변', len(st['ytq']) == y1 and AI_REPLY in r['a'] and '영상을 위 화면에 틀었어요' not in r['a'], {'a': r['a'][:100]})

        # (d) 서버(/api/intent)가 유튜브 intent 로 오분류해도 클라이언트 가드가 차단
        st['intentResp'] = {'ok': True, 'intent': 'youtube', 'command': '유튜브 열어줘', 'confidence': 0.9, 'corrected': ''}
        r = say('내 말 들려?', 1000)
        st['intentResp'] = {'ok': True, 'intent': 'chat', 'command': '', 'confidence': 0.9, 'corrected': ''}
        check('v814j-3h 서버가 intent=youtube·command=«유튜브 열어줘» 로 보내도 “내 말 들려?” → 유튜브 검색 미호출 · 일반 AI 답변(«%s»)' % r['a'][:60],
              len(st['ytq']) == y1 and AI_REPLY in r['a'] and '영상을 위 화면에 틀었어요' not in r['a'], {'ytqDelta': len(st['ytq']) - y1, 'a': r['a'][:100]})

        # (e) #554 화란→발안 · 경로 지도 실좌표
        os0 = len(st['osrm']); nm0 = len(st['nomi'])
        r = say('화란에서 청북까지 경로', 1800)
        osrm_r = st['osrm'][os0:]
        ok554 = (r['lastUser'] == '발안에서 청북까지 경로' and r['view'] == 'route' and r['route'] and r['route']['ok']
                 and '발안' in r['a'] and '청북' in r['a'] and '위 화면 지도에 띄웠어요' in r['a']
                 and bool(osrm_r) and '126.8807842,37.1275905' in osrm_r[-1] and '126.9220843,37.0487996' in osrm_r[-1])
        check('v814j-3i (#554) “화란에서 청북까지 경로” → «발안에서 청북까지» 보정 · parseRoute 발안→청북 · OSRM 발안IC(126.8807842,37.1275905)→청북IC(126.9220843,37.0487996) · 답변 «%s»' % r['a'][:90],
              ok554, {'lastUser': r['lastUser'], 'view': r['view'], 'route': r['route'], 'osrm': osrm_r[-1:] if osrm_r else [], 'a': r['a'][:140]})
        pg.screenshot(path=S02)
        check('v814j 캡처 02 저장: 02_화란발안_청북_경로_412x900.png', os.path.getsize(S02) > 15000, os.path.getsize(S02))

        # (f) #555 경로 직후 “적재 몇 키로야?” → 직전 경로 거리
        r = say('적재 몇 키로야?', 900)
        check('v814j-3j (#555) 경로 직후 “적재 몇 키로야?” → 화물 적재량이 아니라 직전 경로 거리 답변(«%s»)' % r['a'][:90],
              ('방금 경로 거리는' in r['a']) and ('약 16.2킬로미터' in r['a']) and ('24분' in r['a'])
              and ('적재량이 아니라' in r['a']) and ('적재 몇 키로' not in st['aiQ'][-1:]), {'a': r['a'][:140], 'aiQ': st['aiQ'][-1:]})
        pg.screenshot(path=S04)
        check('v814j 캡처 04 저장: 04_적재몇키로_직전경로거리_412x900.png', os.path.getsize(S04) > 15000, os.path.getsize(S04))
        r = say('몇 키로야?', 900)
        check('v814j-3k “몇 키로야?” → 직전 경로 거리 재답변', ('방금 경로 거리는' in r['a']) and ('16.2킬로미터' in r['a']), {'a': r['a'][:140]})

        # (g) #552 5톤 윙바디 경로+견적 — 견적 단축 응답에 막히지 않고 경로 지도 + 견적 함께
        os1 = len(st['osrm'])
        r = say('5톤차 견인해서 발안IC 들려서 청북까지 차량은 윙바디 차량 경로 띄워줘', 1800)
        osrm552 = st['osrm'][os1:]
        ok552 = (r['view'] == 'route' and r['route'] and r['route']['ok']
                 and r['route']['o'] == '발안IC' and '청북' in r['route']['d']
                 and '5톤 차량은 3구간' in r['a'] and '발안IC → 청북' in r['a'] and '약 16.2km' in r['a']
                 and '표준 견인요금' in r['a'] and '특장차 30%' in r['a'] and '거리(km)만 알려주시면' not in r['a']
                 and bool(osrm552))
        check('v814j-3l (steering #552) “5톤차 견인해서 발안IC 들려서 청북까지 … 윙바디 … 경로 띄워줘” → 경로 지도 먼저(발안IC→청북IC 약 16.2km) + 5톤 3구간·윙바디 30% 표준 견적 함께 · “거리만 알려주세요” 단축 응답 0',
              ok552, {'view': r['view'], 'route': r['route'], 'osrm': len(osrm552), 'a': r['a'][:220]})
        pg.screenshot(path=S05)
        check('v814j 캡처 05 저장: 05_5톤윙바디_발안IC청북_경로견적_412x900.png', os.path.getsize(S05) > 15000, os.path.getsize(S05))

        # (h) #555 again after #552
        r = say('적재 몇 키로야?', 900)
        check('v814j-3m (#555 재검증) 경로 직후 “적재 몇 키로야?” → 발안IC→청북IC 약 16.2킬로미터 직전 경로 거리 답변',
              ('방금 경로 거리는' in r['a']) and ('발안IC' in r['a']) and ('16.2킬로미터' in r['a']) and ('적재량이 아니라' in r['a']), {'a': r['a'][:140]})

        # (i) #558 청북IC 근처 CCTV — 검색·필터 인자 전달 + 그 지역 중심 조회 + 이름 매칭 우선
        c0 = len(st['cctv'])
        r = say('청북IC 근처 CCTV 영상 틀어줘', 800)
        # 정품 4+1 CCTV(place) 준비까지 대기
        for _ in range(50):
            try:
                if pg.evaluate("() => !!(window.rkCctv && window.rkCctv.point && Math.abs((window.rkCctv.point.lat||0) - 37.0487996) < 0.02 && document.querySelector('#cctv-q') && document.querySelector('#cctv-q').value === '청북IC')"):
                    break
            except Exception:
                pass
            pg.wait_for_timeout(120)
        pg.wait_for_timeout(900)
        r = pg.evaluate(LAST)
        cctv_new = st['cctv'][c0:]
        kw_urls = [x for x in cctv_new if 'kw=' in x]
        center_urls = [x for x in cctv_new if 'lat=37.04880' in x and 'lng=126.92208' in x]
        kw_center = [x for x in cctv_new if 'kw=' in x and 'lat=37.04880' in x and 'lng=126.92208' in x]
        ok_cctv = (r['view'] == 'cctv' and ('청북IC' in r['a']) and ('CCTV' in r['a'])
                   and r['cctvQ'] and r['cctvQ'].get('place') == '청북IC'
                   and r['cctvF'] and r['cctvF'].get('place') == '청북IC' and r['cctvF'].get('core') == '청북' and r['cctvF'].get('matched') == 2 and r['cctvF'].get('total') == 6
                   and len(kw_center) >= 1
                   and len(r['cctvNames']) >= 2 and ('청북' in r['cctvNames'][0]) and ('청북' in r['cctvNames'][1])
                   and '청북IC' in (r['cctvSub'] or '')
                   and r['sheet'] and r['cctvInput'] == '청북IC' and r['rkPt'] and abs(r['rkPt']['lat'] - 37.0487996) < 0.02 and abs(r['rkPt']['lng'] - 126.9220843) < 0.02
                   and any(('lat=37.04880' in x and 'lng=126.92208' in x and 'kw=' not in x) for x in cctv_new))
        check('v814j-3n (#558) “청북IC 근처 CCTV 영상 틀어줘” → CCTV 뷰 · 검색/필터 인자 kw=청북IC 전달(청북IC 좌표 lat=37.04880&lng=126.92208&kw=청북IC) · 이름 매칭 2곳 우선 정렬(맨 앞 «%s», «%s») · cctvSub «%s»' %
              (r['cctvNames'][0] if r['cctvNames'] else '', r['cctvNames'][1] if len(r['cctvNames']) > 1 else '', r['cctvSub']),
              ok_cctv, {'view': r['view'], 'cctvQ': r['cctvQ'], 'cctvF': r['cctvF'], 'names': r['cctvNames'], 'sub': r['cctvSub'], 'reqs': cctv_new[-4:], 'a': r['a'][:120]})
        check('v814j-3o 정품 4+1 CCTV(검색칸·중심 좌표 연동): #cctv-q=«%s» · rkCctv.point=(%.4f, %.4f) «%s» · 시트 열림' %
              (r['cctvInput'], (r['rkPt'] or {}).get('lat', 0), (r['rkPt'] or {}).get('lng', 0), (r['rkPt'] or {}).get('label', '')),
              r['sheet'] and r['cctvInput'] == '청북IC' and r['rkPt'] and abs(r['rkPt']['lat'] - 37.0487996) < 0.02 and abs(r['rkPt']['lng'] - 126.9220843) < 0.02,
              {'sheet': r['sheet'], 'input': r['cctvInput'], 'pt': r['rkPt'], 'items': r['rkItems'][:3]})
        pg.screenshot(path=S03)
        check('v814j 캡처 03 저장: 03_청북IC_근처_CCTV_검색필터_412x900.png', os.path.getsize(S03) > 15000, os.path.getsize(S03))
        # 일반 CCTV 요청(지역명 없음)은 키워드 인자 없이 내 위치 기준 그대로
        c1 = len(st['cctv'])
        r = say('CCTV 영상 틀어줘', 1400)
        cctv_plain = st['cctv'][c1:]
        check('v814j-3p 회귀: “CCTV 영상 틀어줘”(지역명 없음) → 키워드 인자 0 · 내 위치(37.33450) 기준 조회 · cctvQ 해제',
              bool(cctv_plain) and all('kw=' not in x for x in cctv_plain) and any('lat=37.33450' in x for x in cctv_plain) and r['cctvQ'] is None,
              {'reqs': cctv_plain[-3:], 'cctvQ': r['cctvQ']})
        ctx.close()

        # ══════════════════════ 4. “전국 간주해 지도 틀어줘” → 전국 관제 (별도 컨텍스트) ══════════════════════
        ctx4 = new_ctx(br, 412, 900)
        pg4 = ctx4.new_page()
        pg4.on('pageerror', lambda e: errs.append('NW:' + str(e)[:240]))
        goto(pg4, base_url)
        pg4.evaluate("() => window.__talk.handleUserText('전국 간주해 지도 틀어줘', {via:'voice'})")
        pg4.wait_for_timeout(1500)
        nw = pg4.evaluate("""() => { const bs = document.querySelectorAll('#bubbles .tr-msg'); return { lastUser: window.__talk.state.lastUserText || '',
          nw: window.__talk.state.nationwide, nwOpen: !!window.__talkNationwideOpen, a: (bs[bs.length-1].querySelector('.tr-bub') || {}).textContent || '' }; }""")
        check('v814j-4 “전국 간주해 지도 틀어줘” → «전국 관제 지도 틀어줘» 보정 · 전국 관제 지도 열림(state.nationwide=%s) · 답변 «%s»' % (nw['nw'], nw['a'][:70]),
              nw['lastUser'] == '전국 관제 지도 틀어줘' and nw['nw'] is True and ('전국관제' in nw['a'] or '전국 관제' in nw['a']), nw)
        ctx4.close()

        # ══════════════════════ 5. (steering) 표준 요금표 2 구난·실비 — «크레인 (사용대수)» · «× 1대» ══════════════════════
        ctx5 = new_ctx(br, 412, 900)
        pg5 = ctx5.new_page()
        pg5.on('pageerror', lambda e: errs.append('FEE:' + str(e)[:240]))
        goto(pg5, base_url)
        pg5.evaluate("() => { try { window.__talk.openDocSet('fee'); } catch (e) {} }")
        pg5.wait_for_timeout(1000)
        pg5.evaluate("() => { const t = document.getElementById('dsFeeTab2'); if (t) t.click(); }")
        pg5.wait_for_timeout(500)
        pg5.evaluate("() => { const c = document.querySelector('.ds-cardmain[data-dstoggle=\"crane\"]'); if (c) c.click(); }")
        pg5.wait_for_timeout(500)
        fee = pg5.evaluate("""() => { const q = s => document.querySelector(s); const card = q('.ds-card[data-dsitem="crane"]');
          const cn = card ? card.querySelector('.ds-cn') : null; const u = q('#dsU_crane'); const p2 = q('.ds-fee-pane[data-dsepane="2"]');
          return { open: !!p2 && !p2.hidden, cn: cn ? cn.textContent.replace(/\\s+/g, ' ').trim() : '', su: u ? u.textContent : '',
            qty: (q('#dsQ_crane') || {}).textContent || '', p: (q('#dsP_crane') || {}).textContent || '' }; }""")
        check('v814j-5a (steering) 표준 요금표 → 2 구난·실비 → 크레인 카드 라벨 «크레인 (사용대수)» (구난장비 기본 4시간 유지) · 단가 안내 «… × 1대» («%s»)' % fee['su'],
              fee['open'] and '크레인 (사용대수)' in fee['cn'] and '구난장비 기본 4시간' in fee['cn'] and fee['su'].endswith('× 1대') and fee['qty'] == '1', fee)
        pg5.evaluate("() => { const w = document.querySelector('.ds-cardmain[data-dstoggle=\"winch\"]'); if (w) w.click(); }")
        pg5.wait_for_timeout(450)
        wu = pg5.evaluate("() => (document.getElementById('dsU_winch') || {}).textContent || ''")
        check('v814j-5b 윈치 수량 안내도 «× 1대» (크레인·윈치 = 사용대수 · 크레인 초과 = 시간 · 돌리 = 회 유지)', wu.endswith('× 1대'), {'winchU': wu})
        pg5.screenshot(path=S06)
        check('v814j 캡처 06 저장: 06_표준요금표_크레인사용대수_1대_412x900.png', os.path.getsize(S06) > 15000, os.path.getsize(S06))
        ctx5.close()

        # ══════════════════════ LIVE CDN sha256 ══════════════════════
        if LIVE:
            def sha(u):
                req = urllib.request.Request(u + '?cb=%d' % int(time.time()), headers={'User-Agent': 'Mozilla/5.0'})
                data = urllib.request.urlopen(req, timeout=40).read()
                if u.endswith('.html'):
                    data = re.sub(rb'<script[^>]*static\.cloudflareinsights\.com[^>]*>\s*</script>\s*', b'', data)
                return hashlib.sha256(data).hexdigest()
            def sha_local(pp):
                return hashlib.sha256(open(os.path.join(ROOT, pp), 'rb').read()).hexdigest()
            files = ['talk.html', 'assets/talk-mode.css', 'assets/talk-mode.js', 'sw.js']
            hres = {}
            for fp in files:
                try:
                    hres[fp] = (sha('https://rekka24h.kr/rekka-24h/' + fp) == sha_local(fp))
                except Exception as ex:
                    hres[fp] = 'err:' + str(ex)[:50]
            check('v814j-6 LIVE CDN sha256 100%% 일치(로컬 = 실서버): %d개 수정 프론트 파일 전부' % len(files), all(x is True for x in hres.values()), hres)

        pep = [e for e in errs if any(e.startswith(p) for p in ('V0:', 'U:', 'FLOW:', 'NW:', 'FEE:', '01', '02', '03', '04'))]
        check('v814j-7 pageerror 총 0 (전 컨텍스트)', len(errs) == 0, errs[:4])

        print('FAILS(%d): %s' % (len(fails), fails), flush=True)
        print('TABLE ' + json.dumps(res_table, ensure_ascii=False), flush=True)
        br.close()
        if httpd:
            httpd.shutdown()


if __name__ == '__main__':
    main()
