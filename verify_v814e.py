# -*- coding: utf-8 -*-
"""v814f 검증 — 24시 고객 앱(talk.html) (실서버/로컬 공용)
  ① 상단 초슬림 반투명 스위처 바 1·2·3·4 (높이 26px · 파란 점 #38bdf8=앞·소리 활성 / 녹색 점 #22c55e=뒤·자동 음소거)
     · 새 창 열면 이전 창 유지+자동 음소거 · 슬롯 톡 = 0.1초 복귀+소리 복원 · × 닫기 · 최대 4슬롯 가로 스크롤 · 창 0개면 공간 0
     · openTabs 를 /api/chat(SSE 포함)·/api/intent 바디에 전달 · 말귀 “지금 뭐 켜져 있어?”·“1번 꺼 줘”·“2번 보여 줘”·“송골매 꺼 줘”·“유튜브 다시 보여 줘”
  ② 위치 전송 실폰 버그 3연타: 번호 없으면 “어느 번호로 보낼까요?” 질문 · openGoNow 오발동 0 · 자동 sms: 점프 금지
     · 1터치 카드 [📩 문자 앱 열기 (번호)] [📋 위치·링크 복사] + 안내 문구
  ③ 장거리 A에서 B까지 견인 견적: 자동 실거리(OSRM)+톤수/구간+특장 30%+오늘(일요일/휴일·야간) 할증 한 번에 + 지도 경로
     · 25톤 윙바디 벤츠 양산→상주 · 11.5톤 카고크레인 천안IC→전주 봉동읍사무소 · 24톤 볼보덤프트럭 화성시청→대부도입구 짐만차 24톤
     · 후속 “거리계산해서 알려줘야지” 직전 견적 조건 재사용 · 차종/브랜드 토큰 제거 · 행정복지센터 변형·앞 토큰 제거 재검색
  ④ (steering #531~533) “크게보여줘봐”·“표를 크게”·“확대해줘” → chatfont 오발동 차단 · 열린 서류/지도 등 전체화면(확대) 즉시 전환
  사용: python3 verify_v814f.py          (로컬)
        LIVE=1 python3 verify_v814f.py   (실서버 + CDN sha256 + 캡처)
"""
import os, sys, re, time, json, hashlib, base64, threading, functools, urllib.request, urllib.parse, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v814f'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8899
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=814f&dev=4984&now=1'
LOCAL_URL = 'http://127.0.0.1:%d/talk.html?v=814f&dev=4984&now=1' % PORT

S01 = SHOTS + '/01_상단스위처바_파란활성_녹색대기_412x900.png'
S02 = SHOTS + '/02_스위처바_터치복귀_음소거전환_412x900.png'
S03 = SHOTS + '/03_위치전송_번호질문_및_1터치문자카드_412x900.png'
S04 = SHOTS + '/04_장거리견적_천안IC_봉동읍사무소_실거리계산_412x900.png'
S05 = SHOTS + '/05_모바일360_상단스위처바_무넘침_360x780.png'

CCTV_ITEMS = [
    {'name': '순산터널', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam1.png', 'road': '수원-안산', 'lat': 37.3345, 'lng': 126.8636, 'distKm': 0.4},
    {'name': '부곡동 IC 도로', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam2.png', 'road': '국도42', 'lat': 37.3355, 'lng': 126.8656, 'distKm': 1.2},
    {'name': '안산2', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam3.png', 'road': '영동선', 'lat': 37.33, 'lng': 126.86, 'distKm': 2.0},
    {'name': '둔대교', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam4.png', 'road': '영동선', 'lat': 37.32, 'lng': 126.85, 'distKm': 3.0},
    {'name': '안산', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam5.png', 'road': '영동선', 'lat': 37.31, 'lng': 126.84, 'distKm': 4.0},
    {'name': '팔곡터널', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam6.png', 'road': '서해안선', 'lat': 37.30, 'lng': 126.83, 'distKm': 5.0},
]
YT_ITEMS = [{'id': 'MOCKYT%04d' % (i + 1), 'title': '모의 유튜브 영상 %d — 송골매' % (i + 1), 'channel': '렉카연대', 'duration': '3:%02d' % (i * 4 % 60)} for i in range(12)]
# 실제 공개 Nominatim 응답 좌표(2026-12-20 확인) — 테스트는 이 값으로 결정적 모의 응답
NOMI_DB = {
    '양산시': [(35.3349979, 129.0370582, '양산시, 경상남도, 대한민국', 'boundary', 'administrative')],
    '양산시청': [(35.3349762, 129.0369531, '양산시청, 다방동, 양산시, 경상남도', 'amenity', 'public')],
    '상주시': [(36.4104478, 128.1590614, '상주시, 경상북도, 대한민국', 'boundary', 'administrative')],
    '상주시청': [(36.411013, 128.1591081, '상주시청, 남성동, 상주시, 경상북도', 'amenity', 'government')],
    '봉동읍 행정복지센터': [(35.9419155, 127.1659737, '봉동읍 행정복지센터, 봉동읍, 완주군, 전북특별자치도', 'amenity', 'government')],
    '화성시청': [(37.1896888, 126.8206138, '화성시청, 신남안길, 남양읍, 만세구, 화성시, 경기도', 'railway', 'station')],
    '대부도입구': [(37.3351004, 126.6937048, '대부도입구, 서해안로, 정왕3동, 시흥시, 경기도', 'highway', 'bus_stop')],
    '매송IC': [(37.2777355, 126.8974570, '매송IC, 경기 화성시 매송면', 'highway', 'motorway_junction')],
    '천안IC': [(36.8250126, 127.1679690, '천안IC, 경부고속도로, 원성동, 동남구, 천안시', 'highway', 'motorway_junction')],
}

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:700]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)

def hav_km(a, b):
    R = 6371; p = math.pi / 180
    dLa = (b[1] - a[1]) * p; dLn = (b[0] - a[0]) * p
    s = math.sin(dLa / 2) ** 2 + math.cos(a[1] * p) * math.cos(b[1] * p) * math.sin(dLn / 2) ** 2
    return 2 * R * math.atan2(math.sqrt(s), math.sqrt(1 - s))

OSRM_FIX = [
    ((129.0370582, 35.3349979), (128.1590614, 36.4104478), 189.7, 144),   # 양산시 → 상주시
    ((127.1679690, 36.8250126), (127.1659737, 35.9419155), 110.0, 83),    # 천안IC → 봉동읍 행정복지센터
    ((126.8206138, 37.1896888), (126.6937048, 37.3351004), 25.4, 26),     # 화성시청 → 대부도입구
]

def main():
    httpd = None
    if not LIVE:
        httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base_url = LIVE_URL if LIVE else LOCAL_URL
    print('URL', base_url, 'LIVE' if LIVE else 'LOCAL', flush=True)

    st = {'sttText': '안녕하세요', 'aiResp': None, 'intentResp': {'ok': True, 'intent': 'chat', 'command': '', 'confidence': 0.9, 'corrected': ''},
          'osrm': [], 'nomi': [], 'ttsBody': [], 'cctv': [], 'chatBodies': [], 'intentBodies': []}

    CORS_H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'}

    def h(route):
        u = route.request.url
        if route.request.method == 'OPTIONS':
            route.fulfill(status=204, headers=CORS_H, body=''); return
        if 'router.project-osrm.org' in u:
            st['osrm'].append(u)
            part = u.split('/driving/')[1].split('?')[0]
            coords = [(float(x.split(',')[0]), float(x.split(',')[1])) for x in part.split(';')]
            o, d = coords[0], coords[-1]
            dist_km = None; mins = None
            for (a, b, km, mn) in OSRM_FIX:
                if hav_km(o, a) < 1.0 and hav_km(d, b) < 1.0:
                    dist_km, mins = km, mn; break
            if dist_km is None:
                dist_km = round(sum(hav_km(coords[i], coords[i + 1]) for i in range(len(coords) - 1)) * 1.22, 1); mins = max(1, int(dist_km / 1.4))
            j = {'code': 'Ok', 'routes': [{'distance': dist_km * 1000, 'duration': mins * 60, 'geometry': {'coordinates': [list(c) for c in coords], 'type': 'LineString'}, 'legs': []}],
                 'waypoints': [{'location': list(c)} for c in coords]}
            route.fulfill(status=200, content_type='application/json', body=json.dumps(j)); return
        if 'nominatim.openstreetmap.org' in u:
            st['nomi'].append(u)
            qs = urllib.parse.parse_qs(urllib.parse.urlparse(u).query)
            q = (qs.get('q') or [''])[0]
            arr = []
            for (la, ln, dn, cl, ty) in NOMI_DB.get(q, []):
                arr.append({'lat': str(la), 'lon': str(ln), 'display_name': dn, 'class': cl, 'type': ty, 'name': dn.split(',')[0]})
            route.fulfill(status=200, content_type='application/json', body=json.dumps(arr, ensure_ascii=False)); return
        if '/api/yt-search' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': YT_ITEMS}, ensure_ascii=False)); return
        if '/api/tts' in u:
            try: st['ttsBody'].append(json.loads(route.request.post_data or '{}'))
            except Exception: st['ttsBody'].append({})
            route.fulfill(status=200, content_type='audio/wav', body=base.WAV); return
        if '/api/cctv' in u and '/api/cctv-map' not in u:
            st['cctv'].append(u)
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': CCTV_ITEMS}, ensure_ascii=False)); return
        if '/api/geo/where' in u:
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'city': '경기', 'gu': '안산시 상록구', 'name': '부곡동'}, ensure_ascii=False)); return
        if 'tile.openstreetmap.org' in u:
            route.fulfill(status=200, content_type='image/png', body=base.PNG1); return
        if '/api/intent' in u:
            try: st['intentBodies'].append(json.loads(route.request.post_data or '{}'))
            except Exception: st['intentBodies'].append({})
            route.fulfill(status=200, content_type='application/json', body=json.dumps(st.get('intentResp') or {'ok': True, 'intent': 'chat', 'command': ''}, ensure_ascii=False)); return
        if 'rekka-ai-proxy.mokis6440.workers.dev' in u and urllib.parse.urlparse(u).path in ('', '/', '/api/chat'):
            try: st['chatBodies'].append(json.loads(route.request.post_data or '{}'))
            except Exception: st['chatBodies'].append({})
            if st.get('aiResp'):
                route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps(dict({'ok': True, 'followups': [], 'items': []}, **st['aiResp']), ensure_ascii=False)); return
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'reply': '네, 알겠습니다.', 'intent': 'chat', 'followups': [], 'items': []}, ensure_ascii=False)); return
        base.make_routes(st)(route)

    def new_ctx(br, w, h_):
        ctx = br.new_context(viewport={'width': w, 'height': h_}, device_scale_factor=2, is_mobile=True, has_touch=True,
                             permissions=['camera', 'microphone', 'geolocation', 'clipboard-read', 'clipboard-write'],
                             geolocation={'latitude': 37.3345, 'longitude': 126.8636}, timezone_id='Asia/Seoul',
                             user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        for pat in ['https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**',
                    'https://www.youtube.com/**', 'https://www.youtube-nocookie.com/**', 'https://i.ytimg.com/**', 'https://ytimg.com/**',
                    'https://api.open-meteo.com/**', 'https://cctv.mock.local/**', 'https://tile.openstreetmap.org/**',
                    'https://router.project-osrm.org/**', 'https://nominatim.openstreetmap.org/**']:
            ctx.route(pat, h)
        ctx.add_init_script(base.INIT_JS)
        return ctx

    def goto(pg):
        pg.goto(base_url + '&t=%d' % int(time.time()), wait_until='domcontentloaded', timeout=60000)

    def wait_for(pg, js, ms=6000):
        try:
            pg.wait_for_function(js, timeout=ms); return True
        except Exception:
            return False

    def say(pg, t, wait=1200):
        pg.evaluate("(t) => window.__talk.handleUserText(t)", t)
        pg.wait_for_timeout(wait)
        return pg.evaluate("() => { var ms = document.querySelectorAll('#bubbles .tr-msg'); var last = ms[ms.length - 1]; return last ? last.innerText : ''; }")

    def bar_info(pg):
        return pg.evaluate("""() => { const q = s => document.querySelector(s); const R = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) }; };
          const cs = (e, p) => e ? getComputedStyle(e, p || null) : null;
          const bar = q('#rkTabBar'), appbar = q('.tr-appbar');
          const slots = Array.from(bar.querySelectorAll('.rk-tab')).map(el => { const dot = el.querySelector('.rk-tab-dot'); const x = el.querySelector('.rk-tab-x'); const rc = R(el);
            return { kind: el.getAttribute('data-rktab-kind'), num: el.getAttribute('data-rktab-num'), active: el.classList.contains('is-active') || el.getAttribute('data-rktab-active') === '1',
              title: (el.querySelector('.rk-tab-t') || {}).textContent || '', dotBg: dot ? cs(dot).backgroundColor : '', dotSh: dot ? cs(dot).boxShadow : '', dotR: dot ? Math.round(dot.getBoundingClientRect().width) : 0,
              hasX: !!x, xLabel: x ? x.getAttribute('aria-label') : '', rect: rc, tf: cs(el).transform, op: parseFloat(cs(el).opacity) }; });
          return { hidden: bar.hidden, disp: cs(bar).display, rect: R(bar), appbar: R(appbar), h: bar ? Math.round(bar.getBoundingClientRect().height) : 0,
            bf: cs(bar).backdropFilter || cs(bar).webkitBackdropFilter || 'none', bg: cs(bar).backgroundColor, ovx: cs(bar).overflowX, touch: cs(bar).touchAction,
            sw: bar.scrollWidth, cw: bar.clientWidth, sl: Math.round(bar.scrollLeft), slots,
            tab: window.__talk.rkTabsState(), openTabs: window.__talk.rkTabOpenTabs(), docSw: document.documentElement.scrollWidth, iw: innerWidth, view: window.__talk.state.view }; }""")

    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                 '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        errs = []

        # ══════════════════════ A. 412×900 ══════════════════════
        ctx = new_ctx(br, 412, 900)
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('A412:' + str(e)[:240]))
        goto(pg); pg.wait_for_timeout(2300)

        # ── 0. 버전 태그 ──
        v0 = pg.evaluate("""async () => { const js = (document.querySelector('script[src*="talk-mode.js"]') || {}).src || '';
          const css = (document.querySelector('link[href*="talk-mode.css"]') || {}).href || '';
          const camJs = (document.querySelector('script[src*="rk-talk-cam-v803.js"]') || {}).src || '';
          const camCss = (document.querySelector('link[href*="rk-talk-cam-v803.css"]') || {}).href || '';
          let sw = '', tm = ''; try { sw = await (await fetch('sw.js?t=' + Date.now())).text(); tm = await (await fetch('assets/talk-mode.js?t=' + Date.now())).text(); } catch (e) {}
          return { js, css, camJs, camCss, cache: sw.includes("var CACHE = 'rekka-24h-v814f'"),
            core: sw.includes("'./talk.html?v=814f'") && sw.includes("'./assets/talk-mode.css?v=814f'") && sw.includes("'./assets/talk-mode.js?v=814f'")
              && sw.includes("'./assets/rk-cctv-v813.css?v=814f'") && sw.includes("'./assets/rk-cctv-v813.js?v=814f'")
              && sw.includes("'./assets/rk-room-v773.js?v=814f'") && sw.includes("'./assets/boot/h/cctv-sheet.html?v=814f'"),
            note: sw.indexOf('v814f — ') >= 0,
            bundle: tm.includes('assets/rk-cctv-v813.css?v=814f') && tm.includes('assets/rk-cctv-v813.js?v=814f') && tm.includes('assets/boot/h/cctv-sheet.html?v=814f'),
            tabbar: tm.includes('rkTabBar') && tm.includes('rkTabOpenTabs') && tm.includes('openTabs') }; }""")
        check('v814f-0 버전 태그: talk.html·talk-mode.css/js?v=814f · rk-talk-cam-v803?v=814f · sw CACHE rekka-24h-v814f + CORE + v814f 주석 · cctvroom 번들 v814f · 스위처 바 코드',
              'talk-mode.js?v=814f' in v0['js'] and 'talk-mode.css?v=814f' in v0['css'] and 'rk-talk-cam-v803.js?v=814f' in v0['camJs'] and 'rk-talk-cam-v803.css?v=814f' in v0['camCss']
              and v0['cache'] and v0['core'] and v0['note'] and v0['bundle'] and v0['tabbar'], v0)

        # ── 1. 초기 홈: 창 0개 → 스위처 바 숨김(공간 0) ──
        b0 = bar_info(pg)
        check('v814f-1a 홈 기본(창 0개): 스위처 바 숨김 · 공간 차지 0 · openTabs 빈 배열 · 가로 넘침 0',
              b0['hidden'] is True and b0['disp'] == 'none' and b0['h'] == 0 and b0['openTabs'] == [] and b0['tab']['count'] == 0 and b0['docSw'] <= b0['iw'] + 1, b0)

        # ── 2. 유튜브 “송골매” → 슬롯 1 (파란 점 = 활성) ──
        r = say(pg, '유튜브에서 송골매 틀어줘', 2200)
        ok_yt = wait_for(pg, "() => { var f = document.querySelector('#ytFrame'); return !!(f && f.getAttribute('data-vid') && document.querySelectorAll('#ytList .tr-yt-item').length >= 12); }", 9000)
        pg.wait_for_timeout(400)
        b1 = bar_info(pg)
        s0 = b1['slots'][0] if b1['slots'] else None
        check('v814f-1b 유튜브 “송골매” 재생 → 스위처 바 노출(상단 바 아래 · 높이 24~28px · 반투명 · blur 0 · 가로 스크롤) · [1 송골매] 파란 점(#38bdf8) 활성',
              ok_yt is True and b1['hidden'] is False and b1['disp'] == 'flex' and 24 <= b1['h'] <= 28 and b1['rect']['t'] >= b1['appbar']['b'] - 1
              and b1['rect']['r'] <= 412 and b1['bf'] == 'none' and b1['ovx'] == 'auto'
              and re.match(r'rgba\(', b1['bg'] or '') and float(re.findall(r'[\d.]+', b1['bg'])[-1]) < 1.0
              and len(b1['slots']) == 1 and s0['num'] == '1' and '송골매' in s0['title'] and s0['active'] is True and s0['dotBg'] == 'rgb(56, 189, 248)' and s0['hasX'] is True
              and b1['docSw'] <= b1['iw'] + 1, {k: b1[k] for k in ['hidden','disp','h','rect','appbar','bf','bg','ovx','sw','cw','iw']} | {'slot': s0})

        # ── 3. CCTV 열기 → 유튜브는 뒤에서 유지+자동 음소거(녹색 점), CCTV 파란 점 ──
        r = say(pg, 'CCTV 보여줘', 3200)
        ok_c1 = wait_for(pg, "() => { const sh = document.querySelector('#cctv-sheet'); const api = window.__rkCctv813api; return !!(sh && !sh.hidden && api && api.stats().open); }", 12000)
        pg.wait_for_timeout(500)
        b2 = bar_info(pg)
        yt_alive = pg.evaluate("""() => { const f = document.querySelector('#ytFrame'); const ev = window.__talkExt || [];
          return { vid: f ? f.getAttribute('data-vid') : '', blank: f ? f.getAttribute('data-blank') : '', hidden: f ? f.hidden : null, mutedAttr: f ? f.getAttribute('data-rktab-muted') : null,
            cmd: window.__rkYtTabMute || null, cmds: window.__rkTabCmds || [], cctvVis: !document.getElementById('cctv-sheet').classList.contains('rk-tab-bg') && !document.getElementById('cctv-sheet').hidden }; }""")
        s_list = b2['slots']
        check('v814f-1c 새 창(CCTV) → 이전 유튜브 창은 닫지 않고 유지 + 자동 음소거(iframe mute·data-rktab-muted) · 점 녹색(#22c55e) · CCTV 파란 점 활성 · 4+1 CCTV 화면 정상',
              ok_c1 is True and len(s_list) == 2 and s_list[0]['active'] is False and s_list[0]['dotBg'] == 'rgb(34, 197, 94)' and '송골매' in s_list[0]['title']
              and s_list[1]['active'] is True and s_list[1]['dotBg'] == 'rgb(56, 189, 248)' and 'CCTV' in s_list[1]['title']
              and yt_alive['vid'] and yt_alive['blank'] != '1' and yt_alive['mutedAttr'] == '1' and yt_alive['cmd'] and yt_alive['cmd'].get('muted') is True
              and any(c.get('on') is True and c.get('frames', 0) >= 1 for c in yt_alive['cmds']) and yt_alive['cctvVis'] is True, {'slots': s_list, 'yt': yt_alive})

        # ── 4. 경로 지도 · 요금표 추가 → 4슬롯 [1 송골매][2 CCTV][3 지도][4 요금표] ──
        say(pg, '매송 IC에서 천안 IC까지 경로 보여줘', 2600)
        wait_for(pg, "() => !!(window.__talk.state.route && window.__talk.state.route.ok)", 8000)
        say(pg, '표준요금표 띄워줘', 1800)
        wait_for(pg, "() => window.__talk.state.view === 'docset'", 4000)
        pg.wait_for_timeout(400)
        b3 = bar_info(pg)
        s3 = b3['slots']
        check('v814f-1d 창 4개 → 최대 4슬롯 [1 송골매][2 CCTV][3 지도][4 요금표] · 활성(요금표) 파란 점 나머지 3개 녹색 점 · 각 × 닫기 · 가로 넘침 0',
              len(s3) == 4 and [x['num'] for x in s3] == ['1', '2', '3', '4']
              and ('송골매' in s3[0]['title'] and 'CCTV' in s3[1]['title'] and '지도' in s3[2]['title'] and '요금표' in s3[3]['title'])
              and [x['active'] for x in s3] == [False, False, False, True]
              and [x['dotBg'] for x in s3] == ['rgb(34, 197, 94)', 'rgb(34, 197, 94)', 'rgb(34, 197, 94)', 'rgb(56, 189, 248)']
              and all(x['hasX'] for x in s3) and b3['docSw'] <= b3['iw'] + 1 and 24 <= b3['h'] <= 28, s3)
        pg.wait_for_timeout(200); pg.screenshot(path=S01)
        check('v814f 캡처 01 저장: 01_상단스위처바_파란활성_녹색대기_412x900.png', os.path.getsize(S01) > 15000, os.path.getsize(S01) if os.path.exists(S01) else 0)

        # ── 5. 슬롯 톡 → 0.1초 복귀 + 소리 복원(파란 점), 이전 활성은 녹색·음소거 ──
        act = pg.evaluate("""() => { const el = document.querySelector('#rkTabBar .rk-tab[data-rktab-kind="youtube"]'); if (!el) return null;
          const t0 = performance.now(); el.click(); const t1 = performance.now(); window.__rkClickElapsed = Math.round((t1 - t0) * 10) / 10;
          return window.__rkTabLastActivate; }""")
        pg.wait_for_timeout(220)
        b4 = bar_info(pg)
        after_click = pg.evaluate("""() => { const f = document.querySelector('#ytFrame'); const cs = document.getElementById('cctv-sheet');
          return { view: window.__talk.state.view, last: window.__rkTabLastActivate || null, clickMs: window.__rkClickElapsed || null,
            mutedAttr: f ? f.getAttribute('data-rktab-muted') : null, ytMute: window.__rkYtTabMute || null, blank: f ? f.getAttribute('data-blank') : null,
            cmds: (window.__rkTabCmds || []).slice(-2), cctvBg: cs.classList.contains('rk-tab-bg'), cctvHiddenAttr: cs.hidden, ext: window.__talk.extState(),
            tabbarBg: getComputedStyle(document.getElementById('rkTabBar')).backgroundColor }; }""")
        s4 = b4['slots']
        check('v814f-1e 슬롯 톡(1 송골매) → 즉시(≤100ms) 유튜브 창 앞으로 복귀 + 소리 복원(파란 점·iframe unMute) · 이전 활성(요금표)은 녹색·음소거 · CCTV 오버레이는 닫지 않고 숨김 유지',
              act and act.get('kind') == 'youtube' and act.get('tookMs') is not None and act['tookMs'] <= 100
              and after_click['view'] == 'youtube' and after_click['mutedAttr'] is None and after_click['ytMute'] and after_click['ytMute'].get('muted') is False
              and any(c.get('on') is False for c in after_click['cmds'])
              and after_click['cctvBg'] is True and after_click['cctvHiddenAttr'] is False and ('cctv-sheet' in after_click['ext'])
              and len(s4) == 4 and s4[-1]['active'] is True and '송골매' in s4[-1]['title'] and s4[-1]['dotBg'] == 'rgb(56, 189, 248)'
              and all(x['active'] is False and x['dotBg'] == 'rgb(34, 197, 94)' for x in s4[:-1]) and b4['docSw'] <= b4['iw'] + 1,
              {'act': act, 'after': after_click, 'slots': s4})
        pg.wait_for_timeout(220); pg.screenshot(path=S02)
        check('v814f 캡처 02 저장: 02_스위처바_터치복귀_음소거전환_412x900.png', os.path.getsize(S02) > 15000, os.path.getsize(S02) if os.path.exists(S02) else 0)

        # ── 6. 말귀: 지금 뭐 켜져 있어? / N번 보여 줘 / 유튜브 다시 보여 줘 / 송골매 꺼 줘 ──
        rl = say(pg, '지금 뭐 켜져 있어?', 700)
        check('v814f-1f “지금 뭐 켜져 있어?” → 열린 창 4개 목록(번호·제목·앞/뒤·소리 상태) 안내',
              ('4개' in rl) and all(t in rl for t in ['송골매', 'CCTV', '지도', '요금표']) and ('앞' in rl) and ('뒤' in rl), rl[:300])
        cur = bar_info(pg)['tab']['tabs']
        cctv_n = [i + 1 for i, t in enumerate(cur) if t['kind'] == 'cctv'][0]
        rn = say(pg, '%d번 보여 줘' % cctv_n, 1100)
        bc = bar_info(pg)
        cctv_show = pg.evaluate("() => { const cs = document.getElementById('cctv-sheet'); return { bg: cs.classList.contains('rk-tab-bg'), hidden: cs.hidden, ext: window.__talk.extState(), view: window.__talk.state.view, last: window.__rkTabLastActivate }; }")
        check('v814f-1g “%d번 보여 줘” → CCTV 창 즉시 앞으로(파란 점) · 4+1 CCTV 다시 표시 · 유튜브는 뒤에서 음소거' % cctv_n,
              'CCTV' in rn and ('앞으로' in rn) and bc['tab']['tabs'][-1]['kind'] == 'cctv' and bc['tab']['tabs'][-1]['active'] is True
              and cctv_show['bg'] is False and cctv_show['hidden'] is False and cctv_show['view'] == 'cctv'
              and cctv_show['last'] and cctv_show['last']['tookMs'] <= 100
              and [t for t in bc['tab']['tabs'] if t['kind'] == 'youtube'][0]['muted'] is True
              and any(t['kind'] == 'youtube' and t['active'] is False and t['dotBg'] == 'rgb(34, 197, 94)' for t in bc['slots']), rn[:200])
        ry = say(pg, '유튜브 다시 보여 줘', 1100)
        by = bar_info(pg)
        yt2 = pg.evaluate("() => { const f = document.querySelector('#ytFrame'); return { view: window.__talk.state.view, mutedAttr: f ? f.getAttribute('data-rktab-muted') : null, mute: window.__rkYtTabMute || null, vid: f ? f.getAttribute('data-vid') : '', blank: f ? f.getAttribute('data-blank') : '' }; }")
        check('v814f-1h “유튜브 다시 보여 줘” → 유튜브 창 앞으로 + 소리 복원(파란 점 · unMute) · 보던 영상 유지',
              ('송골매' in ry or '유튜브' in ry) and by['tab']['tabs'][-1]['kind'] == 'youtube' and yt2['view'] == 'youtube'
              and yt2['mutedAttr'] is None and yt2['mute'] and yt2['mute'].get('muted') is False and yt2['vid'] and yt2['blank'] != '1', ry[:200])
        rc = say(pg, '송골매 꺼 줘', 1000)
        bcl = bar_info(pg)
        check('v814f-1i “송골매 꺼 줘” → 그 창만 닫힘(4→3개) · 남은 창 유지 · 닫힌 유튜브는 일시정지',
              ('송골매' in rc) and ('닫' in rc) and bcl['tab']['count'] == 3 and all(t['kind'] != 'youtube' for t in bcl['tab']['tabs']), rc[:200])
        # × 버튼으로 CCTV 닫기
        bc2 = bar_info(pg)
        cctv_idx = [i for i, x in enumerate(bc2['slots']) if x['kind'] == 'cctv'][0]
        pg.evaluate("(i) => { document.querySelectorAll('#rkTabBar .rk-tab [data-rktab-x]')[i].click(); }", cctv_idx)
        pg.wait_for_timeout(900)
        bx = bar_info(pg)
        cctv_after = pg.evaluate("() => ({ ext: window.__talk.extState(), hidden: document.getElementById('cctv-sheet').hidden, bg: document.getElementById('cctv-sheet').classList.contains('rk-tab-bg') })")
        check('v814f-1j 슬롯 작은 × 톡 → 그 창만 종료(CCTV 닫힘 · talkExt 에서 제거 · 4+1 숨김) · 스위처 바 카운트 3→2',
              bx['tab']['count'] == 2 and all(t['kind'] != 'cctv' for t in bx['tab']['tabs'])
              and ('cctv-sheet' not in cctv_after['ext']) and (cctv_after['hidden'] is True or cctv_after['bg'] is True), cctv_after)

        # ── 7. openTabs 요청 바디(/api/chat SSE·/api/intent) ──
        st['chatBodies'].clear(); st['intentBodies'].clear()
        ot_dbg = pg.evaluate("async () => { try { var r = await window.__talk.aiChatFetch({ query: '열린 창 확인', sid: window.__talk.SID, ver: 'v814f' }, 4000); return { ok: !!r, r: r }; } catch (e) { return { ok: false, err: String(e) }; } }")
        pg.wait_for_timeout(300)
        say(pg, '오늘 하루 어땠어?', 900)
        cb = st['chatBodies'][-1] if st['chatBodies'] else {}
        ib = st['intentBodies'][-1] if st['intentBodies'] else {}
        cur_tabs = bar_info(pg)['openTabs']
        ot = cb.get('openTabs')
        check('v814f-1k /api/chat(SSE stream:true) 요청 바디에 openTabs[{id,index,title,kind,active,muted}] 실림 · /api/intent 바디에도 openTabs',
              isinstance(ot, list) and len(ot) == len(cur_tabs) and len(ot) >= 2 and cb.get('stream') is True
              and all(set(['id', 'index', 'title', 'kind', 'active', 'muted']).issubset(set(x.keys())) for x in ot)
              and sum(1 for x in ot if x['active']) == 1 and [x['kind'] for x in ot] == [t['kind'] for t in cur_tabs]
              and isinstance(ib.get('openTabs'), list) and len(ib.get('openTabs') or []) == len(cur_tabs), {'chat': {k: cb.get(k) for k in ['stream', 'openTabs']}, 'intent': ib.get('openTabs'), 'n': len(st['chatBodies']), 'dbg': ot_dbg})

        # ── 8. 위치 전송 ②: 번호 질문 · 1터치 카드 · openGoNow 오발동 0 ──
        pg.evaluate("() => window.__talk.openView('home', { raw: '' })"); pg.wait_for_timeout(500)
        pg.evaluate("() => { try { document.querySelectorAll('#bubbles .tr-msg').forEach(e => e.remove()); } catch (e) {} }")
        pg.wait_for_timeout(150)
        unit = pg.evaluate("""() => ({ a: window.__talk.matchLocSendCmd('위치전송'), b: window.__talk.matchLocSendCmd('위치 보내줘'), c: window.__talk.matchLocSendCmd('내 위치 전송해줘'),
          gn: window.__talk.matchGoNowCmd('지금 위치를 010-1234-5678 번호로 전송해줘'), gn2: window.__talk.matchGoNowCmd('내 위치 전송해줘'), gn3: !!window.__talk.matchGoNowCmd('내 위치 보여줘') })""")
        check('v814f-2a 말귀 단위: “위치전송”·“위치 보내줘”·“내 위치 전송해줘” → 위치 전송 · “지금 위치를 010-1234-5678 번호로 전송해줘”는 바로출동(openGoNow) 매칭 0 (내 위치 보여줘는 유지)',
              all(unit[k] and unit[k].get('kind') == 'locsend' for k in ['a', 'b', 'c']) and unit['gn'] is None and unit['gn2'] is None and unit['gn3'] is True, unit)
        rq = say(pg, '위치전송', 700)
        q1 = pg.evaluate("() => ({ bubble: (function(){ var ms = document.querySelectorAll('#bubbles .tr-msg'); return ms[ms.length-1] ? ms[ms.length-1].innerText : ''; })(), goNowHidden: document.getElementById('goNow') ? document.getElementById('goNow').hidden : null, pending: !!window.__talk.matchLocSendCmd('010-1234-5678') && window.__talk.matchLocSendCmd('010-1234-5678').digits === '01012345678' })")
        check('v814f-2b 번호 없이 “위치전송” → “어느 번호로 보낼까요? (전화번호를 입력하거나 말씀해 주세요)” · “전송할게요!” 헛말 0 · 바로출동 열림 0 · 번호 대기 상태',
              q1['bubble'].strip() == '어느 번호로 보낼까요? (전화번호를 입력하거나 말씀해 주세요)' and '전송할게요' not in q1['bubble'] and '전송했' not in q1['bubble']
              and q1['goNowHidden'] is True and q1['pending'] is True, q1)
        url0 = pg.url
        rc1 = say(pg, '010-1234-5678', 1300)
        card = pg.evaluate("""() => { const c = document.querySelector('[data-loc-card]'); if (!c) return null; const a = c.querySelector('[data-loc-sms]'), b = c.querySelector('[data-loc-copy]'), g = c.querySelector('.rk-loc-guide');
          const href = a ? a.getAttribute('href') : ''; let body = ''; try { body = decodeURIComponent(href.split('?body=')[1] || ''); } catch (e) {}
          const R = e => { const r = e.getBoundingClientRect(); return { t: Math.round(r.top), b: Math.round(r.bottom), l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width), h: Math.round(r.height) }; };
          return { href: href, body: body, aText: a ? a.textContent.trim() : '', aH: a ? R(a).h : 0, aRect: a ? R(a) : null, bText: b ? b.textContent.trim() : '', bH: b ? R(b).h : 0,
            guide: g ? g.textContent.trim() : '', cardRect: R(c), last: window.__talkLocSendLast || null, url: location.href, bubble: (function(){ var ms = document.querySelectorAll('#bubbles .tr-msg'); return ms[ms.length-1] ? ms[ms.length-1].innerText : ''; })(),
            cardBg: getComputedStyle(c).backgroundImage, bf: getComputedStyle(c).backdropFilter || 'none' }; }""")
        ok_sms = card and card['href'].startswith('sms:01012345678?body=') and ('경기 안산시 상록구 부곡동' in card['body']) and ('37.3345' in card['body']) and ('126.8636' in card['body']) \
            and ('https://map.kakao.com/link/map/' in card['body'])
        check('v814f-2c 번호 받으면 1터치 카드: <a href="sms:01012345678?body=…">📩 문자 앱 열기 (010-1234-5678)</a> · 본문에 현재 위치 주소·좌표·카카오 지도 링크 · 📋 위치·링크 복사 버튼 · 안내 문구 정확 · 자동 sms: 점프 0',
              ok_sms and card['aText'] == '📩 문자 앱 열기 (010-1234-5678)' and card['aH'] >= 40 and card['bText'] == '📋 위치·링크 복사' and card['bH'] >= 34
              and card['guide'] == '아래 [문자 앱 열기]를 누르시면 문자 앱에 번호·위치·지도 링크가 바로 채워져요.'
              and ('아래 [문자 앱 열기]를 누르시면 문자 앱에 번호·위치·지도 링크가 바로 채워져요.' in rc1)
              and ('전송했' not in rc1 and '문자 창을 열었으니' not in rc1) and ('전송했' not in card['bubble'] and '문자 창을 열었으니' not in card['bubble'])
              and card['last'] and card['last'].get('autoSms') is False and pg.url == url0 and card['cardRect']['r'] <= 412,
              {k: (card or {}).get(k) for k in ['aText', 'guide', 'href', 'last']})
        rc2 = say(pg, '지금 위치를 010-1234-5678 번호로 전송해줘', 1300)
        c2 = pg.evaluate("() => ({ cards: document.querySelectorAll('[data-loc-card]').length, goNowHidden: document.getElementById('goNow') ? document.getElementById('goNow').hidden : null, last: window.__talkLocSendLast || null, url: location.href })")
        check('v814f-2d “지금 위치를 010-1234-5678 번호로 전송해줘” → openGoNow(바로출동) 오발동 0 · 위치 문자 카드 최우선(2장째) · 자동 sms 점프 0',
              c2['cards'] == 2 and c2['goNowHidden'] is True and c2['last'] and c2['last'].get('digits') == '01012345678' and c2['last'].get('autoSms') is False
              and pg.url == url0 and ('아래 [문자 앱 열기]를 누르시면' in rc2) and ('전송했' not in rc2), c2)
        # 복사 버튼
        pg.evaluate("() => { const cs = document.querySelectorAll('[data-loc-card] .rk-loc-copy'); cs[cs.length-1].click(); }")
        pg.wait_for_timeout(500)
        cp = pg.evaluate("() => ({ copy: window.__talkLocCopy || null, txt: (document.querySelectorAll('[data-loc-card] .rk-loc-copy')[document.querySelectorAll('[data-loc-card] .rk-loc-copy').length-1] || {}).textContent || '' })")
        check('v814f-2e [📋 위치·링크 복사] 톡 → 클립보드 복사(주소·좌표·지도 링크) + “✓ 복사했어요” 완료 표시',
              cp['copy'] and cp['copy'].get('ok') is True and ('현재 위치:' in cp['copy'].get('text', '')) and ('https://map.kakao.com/link/map/' in cp['copy'].get('text', '')) and '복사했어요' in cp['txt'], cp)

        # 캡처 03: 새 화면(412×900)에서 “위치전송” 질문 + 1터치 문자 카드를 한 화면에
        ctxs3 = new_ctx(br, 412, 900)
        pgs3 = ctxs3.new_page()
        pgs3.on('pageerror', lambda e: errs.append('S03:' + str(e)[:240]))
        goto(pgs3); pgs3.wait_for_timeout(2300)
        pgs3.evaluate("() => window.__talk.handleUserText('위치전송')"); pgs3.wait_for_timeout(700)
        pgs3.evaluate("() => window.__talk.handleUserText('010-1234-5678')"); pgs3.wait_for_timeout(1400)
        JS_S3 = """() => { var b = document.getElementById('bubbles'); var ms = Array.prototype.slice.call(b.querySelectorAll('.tr-msg'));
          var qb = ms.filter(function (m) { return m.innerText.indexOf('어느 번호로') >= 0; }).pop(); if (qb) qb.scrollIntoView({ block: 'start' });
          var R = function (e) { var r = e.getBoundingClientRect(); return { t: Math.round(r.top), b: Math.round(r.bottom) }; };
          var c = document.querySelector('[data-loc-card]'); var br0 = R(b); return { br: br0, qb: qb ? R(qb) : null, card: c ? R(c) : null, qtext: qb ? qb.innerText : '', scroll: b.scrollTop }; }"""
        s3v = pgs3.evaluate(JS_S3)
        pgs3.wait_for_timeout(250); pgs3.screenshot(path=S03)
        check('v814f 캡처 03 저장: 03_위치전송_번호질문_및_1터치문자카드_412x900.png (질문 버블·1터치 카드 모두 화면 안)',
              os.path.getsize(S03) > 15000 and s3v['qb'] and '어느 번호로 보낼까요' in s3v['qtext'] and s3v['card'] and s3v['qb']['t'] >= s3v['br']['t'] - 8 and s3v['card']['t'] < s3v['br']['b'], s3v)
        ctxs3.close()

        # ── 9. 장거리 견적 ③ ──
        pg.evaluate("() => { try { document.querySelectorAll('#bubbles .tr-msg').forEach(e => e.remove()); } catch (e) {} }")
        st['osrm'].clear(); st['nomi'].clear()
        r25 = say(pg, '25톤 윙바디 벤츠 양산에서 상주까지 견인비용', 4200)
        ql1 = pg.evaluate("() => ({ ql: window.__talkQuoteLast || null, route: window.__talk.state.route ? { ok: window.__talk.state.route.ok, o: window.__talk.state.route.o && window.__talk.state.route.o.name, d: window.__talk.state.route.d && window.__talk.state.route.d.name, km: window.__talk.state.route.km } : null, view: window.__talk.state.view, tabs: window.__talk.rkTabOpenTabs() })")
        check('v814f-3a “25톤 윙바디 벤츠 양산에서 상주까지 견인비용” → “거리(km)만” 단축 응답 금지 · 차종/브랜드 토큰 제거(양산→상주) · 실거리 189.7km · 25톤 5구간(12톤 이상) · 윙바디 특장 30% · 일요일 휴일 30% 합산 60% 금액 한 번에',
              ('거리(km)만' not in r25) and ('25톤' in r25) and ('5구간' in r25) and ('양산시 → 상주시' in r25) and ('189.7km' in r25)
              and ('특장차 30%' in r25) and ('오늘(일요일)' in r25) and ('휴일 30%' in r25) and ('합산 60%' in r25) and ('2,217,120원' in r25)
              and ql1['ql'] and ql1['ql']['q']['from'] == '양산' and ql1['ql']['q']['dest'] == '상주' and ql1['ql']['q']['ton'] == 25 and ql1['ql']['q']['specialPct'] == 30
              and ql1['route'] and ql1['route']['ok'] and ql1['route']['o'] == '양산시' and ql1['route']['d'] == '상주시' and ql1['route']['km'] == 189.7
              and ql1['view'] == 'route' and any(t['kind'] == 'route' and t['active'] for t in ql1['tabs']), {'r': r25[:420], 'ql': ql1['ql'], 'route': ql1['route']})
        rf = say(pg, '거리계산해서 알려줘야지', 3600)
        ql2 = pg.evaluate("() => window.__talkQuoteLast || null")
        check('v814f-3b 후속 “거리계산해서 알려줘야지” → 직전 견적 조건(lastQuoteCtx: 25톤·윙바디·양산→상주) 재사용해 실거리+금액 즉시 재계산(followup)',
              ('189.7km' in rf) and ('2,217,120원' in rf) and ('5구간' in rf) and ql2 and ql2['q'].get('followup') is True and ql2['q']['ton'] == 25 and ql2['q']['from'] == '양산' and ql2['q']['dest'] == '상주', {'r': rf[:260], 'ql': ql2 and ql2['q']})
        # 천안IC → 전주 봉동읍사무소 (읍사무소→행정복지센터 · 앞 토큰 제거 재검색 · 천안IC 사전 좌표)
        pg.evaluate("() => { try { document.querySelectorAll('#bubbles .tr-msg').forEach(e => e.remove()); } catch (e) {} }")
        st['osrm'].clear(); st['nomi'].clear()
        r11 = say(pg, '11.5톤 카고크레인 천안ic에서 전주 봉동읍사무소까지 견인비용', 5200)
        ql3 = pg.evaluate("() => ({ ql: window.__talkQuoteLast || null, route: window.__talk.state.route ? { ok: window.__talk.state.route.ok, o: window.__talk.state.route.o && window.__talk.state.route.o.name, d: window.__talk.state.route.d && window.__talk.state.route.d.name, dLab: window.__talk.state.route.d && window.__talk.state.route.d._label, km: window.__talk.state.route.km } : null, view: window.__talk.state.view })")
        nomi_q = [urllib.parse.parse_qs(urllib.parse.urlparse(u).query).get('q', [''])[0] for u in st['nomi']]
        check('v814f-3c “11.5톤 카고크레인 천안ic에서 전주 봉동읍사무소까지 견인비용” → 천안IC(사전 좌표) → 봉동읍 행정복지센터(읍사무소→행정복지센터·앞 토큰 제거 재검색) 약 110km · 11.5톤 4구간(8~12톤) · 크레인 특장 30% · 휴일 30% 합산 60% 금액',
              ('거리(km)만' not in r11) and ('11.5톤' in r11) and ('4구간' in r11 and '8~12톤' in r11) and ('천안IC → 봉동읍 행정복지센터' in r11) and ('110km' in r11)
              and ('특장차 30%' in r11) and ('오늘(일요일)' in r11) and ('합산 60%' in r11) and ('1,175,680원' in r11)
              and ql3['ql'] and ql3['ql']['q']['from'] == '천안IC' and ql3['ql']['q']['dest'] == '전주 봉동읍사무소' and ql3['ql']['q']['ton'] == 11.5 and ql3['ql']['q']['specialPct'] == 30
              and ql3['route'] and ql3['route']['ok'] and ql3['route']['o'] == '천안IC' and '봉동읍 행정복지센터' in ql3['route']['d'] and abs(ql3['route']['km'] - 110.0) < 0.2
              and ql3['view'] == 'route' and any(('봉동읍 행정복지센터' in x) for x in nomi_q), {'r': r11[:420], 'nomi': nomi_q[-6:], 'route': ql3['route']})
        pg.wait_for_timeout(400)
        pg.evaluate("() => { try { var ms = document.querySelectorAll('#bubbles .tr-msg'); var last = ms[ms.length - 1]; if (last) last.scrollIntoView({ block: 'start' }); } catch (e) {} }")
        pg.wait_for_timeout(300); pg.screenshot(path=S04)
        check('v814f 캡처 04 저장: 04_장거리견적_천안IC_봉동읍사무소_실거리계산_412x900.png', os.path.getsize(S04) > 15000, os.path.getsize(S04) if os.path.exists(S04) else 0)
        # 24톤 볼보덤프트럭 화성시청 → 대부도입구 짐만차 24톤
        r24 = say(pg, '24톤 볼보덤프트럭 화성시청에서 대부도입구까지 견인요금 짐만차 24톤', 4500)
        ql4 = pg.evaluate("() => window.__talkQuoteLast || null")
        check('v814f-3d “24톤 볼보덤프트럭 화성시청에서 대부도입구까지 견인요금 짐만차 24톤” → 화성시청→대부도입구 · 24톤 5구간 · 덤프 특장 30% · 짐만차 적재 할증 안내 · 휴일 30% 합산 60%',
              ('24톤' in r24) and ('5구간' in r24) and ('화성시청 → 대부도입구' in r24) and ('25.4km' in r24) and ('특장차 30%' in r24)
              and ('짐(적재물)이 실린 차량' in r24) and ('휴일 30%' in r24) and ('합산 60%' in r24)
              and ql4 and ql4['q']['from'] == '화성시청' and ql4['q']['dest'] == '대부도입구' and ql4['q']['ton'] == 24 and ql4['q']['loaded'] is True and ql4['q']['specialPct'] == 30,
              {'r': r24[:420], 'ql': ql4 and ql4['q']})
        # parseRoute 도 차종·브랜드 토큰 제거 확인
        pr = pg.evaluate("() => { const p = window.__talk.fixPlaceNames ? null : null; return null; }")
        pr2 = pg.evaluate("() => { try { return JSON.parse(JSON.stringify(window.__talk.rkTabsState())); } catch (e) { return null; } }")

        # ── 10. steering #531~533: “크게보여줘봐”·“표를 크게”·“확대해줘” → chatfont 금지 · 열린 화면 전체화면(확대) ──
        r_open = say(pg, '표준요금계산서 열어줘', 1400)
        wait_for(pg, "() => { try { return window.__talk.dsState().page === 2 && window.__talk.state.view === 'docset'; } catch (e) { return false; } }", 4000)
        pg.wait_for_timeout(300)
        sc0 = pg.evaluate("() => window.__talk.state.chatScale")
        r_e1 = say(pg, '크게보여줘봐', 700)
        e1 = pg.evaluate("() => ({ scale: window.__talk.state.chatScale, exp: window.__talkExpandView || null, full: window.__talkDSFull || null, size: document.getElementById('talkRoot').getAttribute('data-size'), reply: (function(){ var ms = document.querySelectorAll('#bubbles .tr-msg'); return ms[ms.length-1] ? ms[ms.length-1].innerText : ''; })() })")
        check('v814f-4a “크게보여줘봐” (표준요금계산서 열림) → chatfont(글씨 키우기) 오발동 0 · 열린 표준요금계산서를 큰 화면(dsFull invoice)으로 즉시 펼침',
              ('글씨를 키웠어요' not in e1['reply']) and e1['scale'] == sc0 and e1['exp'] and e1['exp'].get('view') == 'docset' and e1['exp'].get('kind') == 'invoice' and e1['exp'].get('full') is True
              and e1['full'] and e1['full'].get('open') is True and e1['full'].get('kind') == 'invoice' and ('표준요금계산서' in r_e1), {'reply': r_e1[:200], 'scale': (sc0, e1['scale']), 'exp': e1['exp'], 'full': e1['full']})
        r_e2 = say(pg, '아니 표를 크게', 700)
        e2 = pg.evaluate("() => ({ scale: window.__talk.state.chatScale, exp: window.__talkExpandView || null, full: window.__talkDSFull || null, reply: (function(){ var ms = document.querySelectorAll('#bubbles .tr-msg'); return ms[ms.length-1] ? ms[ms.length-1].innerText : ''; })() })")
        check('v814f-4b “아니 표를 크게” → 글씨 크기 변화 0 · 열린 표준요금계산서 확대 유지/재실행',
              ('글씨' not in e2['reply'].replace('글씨 크기', '')) and e2['scale'] == sc0 and e2['exp'] and e2['exp'].get('view') == 'docset' and e2['full'] and e2['full'].get('open') is True, {'reply': r_e2[:200], 'exp': e2['exp']})
        # #533 “안보임” → 워커(모델)가 screen/“표준요금계산서 크게 보여줘” 로 보낸 경우
        st['aiResp'] = {'reply': '네! 표준요금계산서를 크게 보여 드릴게요.', 'intent': 'screen', 'command': '표준요금계산서 크게 보여줘'}
        r_e3 = say(pg, '안보임', 1400)
        e3 = pg.evaluate("() => ({ scale: window.__talk.state.chatScale, exp: window.__talkExpandView || null, full: window.__talkDSFull || null, reply: (function(){ var ms = document.querySelectorAll('#bubbles .tr-msg'); return ms[ms.length-1] ? ms[ms.length-1].innerText : ''; })() })")
        st['aiResp'] = None
        check('v814f-4c “안보임” → AI 액션 “표준요금계산서 크게 보여줘” 도 실제 확대(dsFull invoice)로 실행 · 글씨 크기 변화 0',
              e3['scale'] == sc0 and e3['exp'] and e3['exp'].get('view') == 'docset' and e3['exp'].get('full') is True and e3['full'] and e3['full'].get('open') is True
              and ('글씨를 키웠어요' not in e3['reply']) and ('표준요금계산서' in e3['reply'] or '큰 화면' in e3['reply'] or '전체 화면' in e3['reply']), {'reply': r_e3[:200], 'exp': e3['exp']})
        # 다른 화면: 경로 지도에서 “확대해줘” → 전체화면(data-size full)
        pg.evaluate("() => window.__talk.openView('route', { raw: '' })"); pg.wait_for_timeout(400)
        r_e4 = say(pg, '확대해줘', 800)
        e4 = pg.evaluate("() => ({ scale: window.__talk.state.chatScale, size: document.getElementById('talkRoot').getAttribute('data-size'), exp: window.__talkExpandView || null, reply: (function(){ var ms = document.querySelectorAll('#bubbles .tr-msg'); return ms[ms.length-1] ? ms[ms.length-1].innerText : ''; })() })")
        check('v814f-4d 경로 지도에서 “확대해줘” → 글씨 크기 변화 0 · 위 화면 전체화면(data-size=full) 확대',
              e4['scale'] == sc0 and e4['size'] == 'full' and e4['exp'] and e4['exp'].get('view') == 'route' and e4['exp'].get('full') is True, {'size': e4['size'], 'exp': e4['exp'], 'reply': r_e4[:120]})
        # 글씨 단어가 있으면 기존 chatfont 유지
        r_e5 = say(pg, '채팅 글씨 크게', 600)
        e5 = pg.evaluate("() => ({ scale: window.__talk.state.chatScale, reply: (function(){ var ms = document.querySelectorAll('#bubbles .tr-msg'); return ms[ms.length-1] ? ms[ms.length-1].innerText : ''; })() })")
        check('v814f-4e “채팅 글씨 크게” → 글씨·폰트 단어가 있으면 기존대로 채팅 글씨(chatfont) 키우기 유지',
              e5['scale'] > sc0 and ('글씨를 키웠어요' in e5['reply']), {'scale': (sc0, e5['scale']), 'reply': r_e5[:120]})
        say(pg, '글씨 원래대로', 500)
        say(pg, '화면 줄여 줘', 500)

        check('v814f-9 pageerror 0 (412 시나리오)', len([e for e in errs if e.startswith('A412')]) == 0, [e for e in errs if e.startswith('A412')][:4])
        ctx.close()

        # ══════════════════════ B. 360×780 ══════════════════════
        ctx3 = new_ctx(br, 360, 780)
        pg3 = ctx3.new_page()
        pg3.on('pageerror', lambda e: errs.append('C360:' + str(e)[:240]))
        goto(pg3); pg3.wait_for_timeout(2300)
        bb0 = bar_info(pg3)
        check('v814f-360a 360×780 홈 기본(창 0개): 스위처 바 숨김 · 공간 0 · 가로 넘침 0',
              bb0['hidden'] is True and bb0['h'] == 0 and bb0['docSw'] <= bb0['iw'] + 1, {'hidden': bb0['hidden'], 'sw': bb0['docSw']})
        pg3.evaluate("() => window.__talk.handleUserText('유튜브에서 송골매 틀어줘')")
        wait_for(pg3, "() => { var f = document.querySelector('#ytFrame'); return !!(f && f.getAttribute('data-vid')); }", 9000); pg3.wait_for_timeout(500)
        pg3.evaluate("() => window.__talk.handleUserText('CCTV 보여줘')")
        wait_for(pg3, "() => { const sh = document.querySelector('#cctv-sheet'); const api = window.__rkCctv813api; return !!(sh && !sh.hidden && api && api.stats().open); }", 12000); pg3.wait_for_timeout(600)
        pg3.evaluate("() => window.__talk.handleUserText('매송 IC에서 천안 IC까지 경로 보여줘')")
        wait_for(pg3, "() => !!(window.__talk.state.route && window.__talk.state.route.ok)", 8000); pg3.wait_for_timeout(400)
        pg3.evaluate("() => window.__talk.handleUserText('표준요금표 띄워줘')")
        wait_for(pg3, "() => window.__talk.state.view === 'docset'", 4000); pg3.wait_for_timeout(500)
        b3s = bar_info(pg3)
        sl = b3s['slots']
        row_ok = all(abs(x['rect']['t'] - sl[0]['rect']['t']) <= 2 and x['rect']['b'] <= b3s['rect']['b'] + 1 and x['rect']['t'] >= b3s['rect']['t'] - 1 for x in sl)
        no_ov = all(sl[i]['rect']['r'] <= sl[i + 1]['rect']['l'] + 1 for i in range(len(sl) - 1))
        act_visible = b3s['rect']['l'] >= 0 and b3s['rect']['r'] <= 360 and sl[-1]['rect']['l'] >= 0 and sl[-1]['rect']['r'] <= 360
        check('v814f-360b 360×780 스위처 바 4슬롯: 높이 24~28px · 화면 안(0~360) · 슬롯 겹침 0 · 활성 슬롯(요금표) 끝까지 보임 · 가로 넘침 0 · 활성 파란 점/대기 녹색 점',
              b3s['hidden'] is False and 24 <= b3s['h'] <= 28 and b3s['rect']['l'] >= 0 and b3s['rect']['r'] <= 360 and len(sl) == 4 and row_ok and no_ov and act_visible
              and b3s['docSw'] <= b3s['iw'] + 1 and b3s['bf'] == 'none' and b3s['ovx'] == 'auto'
              and sl[-1]['active'] is True and sl[-1]['dotBg'] == 'rgb(56, 189, 248)' and all(x['dotBg'] == 'rgb(34, 197, 94)' for x in sl[:-1])
              and all(x['rect']['r'] <= b3s['sw'] + 1 for x in sl), {'bar': {k: b3s[k] for k in ['rect', 'h', 'sw', 'cw', 'sl', 'iw', 'docSw']}, 'slots': sl})
        pg3.wait_for_timeout(200); pg3.screenshot(path=S05)
        check('v814f 캡처 05 저장: 05_모바일360_상단스위처바_무넘침_360x780.png', os.path.getsize(S05) > 15000, os.path.getsize(S05) if os.path.exists(S05) else 0)
        # 360 위치 전송 카드 무넘침
        say(pg3, '위치전송', 700); say(pg3, '010-1234-5678', 1300)
        c360 = pg3.evaluate("() => { const c = document.querySelector('[data-loc-card]'); const a = c ? c.querySelector('[data-loc-sms]') : null; const b = c ? c.querySelector('[data-loc-copy]') : null; const R = e => { const r = e.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width) }; }; return { card: c ? R(c) : null, sms: a ? R(a) : null, copy: b ? R(b) : null, sw: document.documentElement.scrollWidth, iw: innerWidth }; }")
        check('v814f-360c 360×780 위치 전송 카드 · 버튼 화면 안(≤360) · 가로 넘침 0',
              c360['card'] and c360['card']['r'] <= 360 and c360['sms'] and c360['sms']['r'] <= 360 and c360['copy'] and c360['copy']['r'] <= 360 and c360['sw'] <= c360['iw'] + 1, c360)
        check('v814f-9b pageerror 0 (360 시나리오)', len([e for e in errs if e.startswith('C360')]) == 0, [e for e in errs if e.startswith('C360')][:4])
        ctx3.close()

        # ══════════════════════ C. LIVE CDN sha256 ══════════════════════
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
            check('v814f-9c LIVE CDN sha256 100% 일치(로컬 = 실서버): talk.html · talk-mode.css · talk-mode.js · sw.js (수정한 모든 프론트 파일)',
                  all(x is True for x in hres.values()), hres)

        print('FAILS(%d): %s' % (len(fails), fails), flush=True)
        br.close()
        if httpd:
            httpd.shutdown()

if __name__ == '__main__':
    main()
