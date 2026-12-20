# -*- coding: utf-8 -*-
"""v814c 검증 — 24시 고객 앱(talk.html) (실서버/로컬 공용)
  ① 반투명 유리 자판 5종(삼성 배열): 천지인(3연타 쌍자음 ㄲㄸㅃㅆㅉ) · 두벌식 · 123 숫자패드 · 기호(1/3~3/3) · 영문(대/소문자)
     + v814b readOnly 잠금 · 깜빡 커서 · 타자음 · ● 불빛 점 · 밝기 자동 글씨색 · backdrop-filter none 유지
  ② 양평IC 정확 매칭(IC 사전 · 정확 이름 motorway_junction 만 · 조안IC 오매칭 0) + 매송·비봉·안산·남양IC 회귀
  ③ 오늘(일요일/공휴일) 휴일 30% · 야간(20:00~06:00) 30% 자동 계산 참고 금액 안내(현장 합의 문구 유지)
  ④ TTS 범위 기호(~ ～ –) → “에서” (2.5~4톤 → 이점오에서 사톤 · 20~06시 → 밤 여덟 시에서 아침 여섯 시) · 클라이언트 + 워커
  ⑤ (steering) “지도와 씨시티비 영상 보여줘” → 멀티 2분할(위=실시간 도로 CCTV · 아래=경로 지도 · 자동 말림 금지)
  ⑥ (steering) “다보여줘/다보옂뎌” 다보탑 오인 금지 (직전 맥락 지도+CCTV → 2분할 · 아니면 어떤 화면인지 되묻기)
  ⑦ (steering) CCTV 상단 «도로 CCTV» 좁은 폰(≤380px) 글씨 노출 + 메인 «지금은 어렵습니다»/폴백 시 다음 정상 영상 자동 교체
  사용: python3 verify_v814c.py          (로컬)
        LIVE=1 python3 verify_v814c.py   (실서버 + CDN sha256 + 캡처)
"""
import os, sys, re, time, json, hashlib, base64, threading, functools, urllib.request, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v814c'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8890
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=814d&dev=4984&now=1'
LOCAL_URL = 'http://127.0.0.1:%d/talk.html?v=814d&dev=4984&now=1' % PORT
WORKER_JS = '/workspace/work/rekka-seo/worker/worker.js'

S01 = SHOTS + '/01_유리자판_천지인_ㅃ조합_412x900.png'
S02 = SHOTS + '/02_유리자판_123숫자패드_412x900.png'
S03 = SHOTS + '/03_유리자판_기호패드_412x900.png'
S04 = SHOTS + '/04_유리자판_영문대소문자_412x900.png'
S05 = SHOTS + '/05_양평IC_정확매칭_휴일할증_412x900.png'
S06 = SHOTS + '/06_지도CCTV_2분할_위CCTV_아래지도_412x900.png'
S07 = SHOTS + '/07_도로CCTV_상단라벨_360x780.png'
S08 = SHOTS + '/08_도로CCTV_자동교체_412x900.png'

CCTV_ITEMS = [
    {'name': '순산터널', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam1.png', 'road': '수원-안산', 'lat': 37.3345, 'lng': 126.8636, 'distKm': 0.4},
    {'name': '부곡동 IC 도로', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam2.png', 'road': '국도42', 'lat': 37.3355, 'lng': 126.8656, 'distKm': 1.2},
]

fails = []

def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:650]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)

def main():
    httpd = None
    if not LIVE:
        httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base_url = LIVE_URL if LIVE else LOCAL_URL
    print('URL', base_url, 'LIVE' if LIVE else 'LOCAL', flush=True)

    st = {'sttText': '안녕하세요', 'aiResp': None, 'intentResp': {'ok': True, 'intent': 'chat', 'command': '', 'confidence': 0.9, 'corrected': ''},
          'cctvPins2': False, 'osrm': [], 'nomi': [], 'ttsBody': [], 'cctv': []}

    def h(route):
        u = route.request.url
        if 'router.project-osrm.org' in u:
            st['osrm'].append(u)
            part = u.split('/driving/')[1].split('?')[0]
            coords = [[float(x.split(',')[0]), float(x.split(',')[1])] for x in part.split(';')]
            j = {'code': 'Ok', 'routes': [{'distance': 80600, 'duration': 4320, 'geometry': {'coordinates': coords, 'type': 'LineString'}, 'legs': []}],
                 'waypoints': [{'location': c} for c in coords]}
            route.fulfill(status=200, content_type='application/json', body=json.dumps(j)); return
        if 'nominatim.openstreetmap.org' in u:
            st['nomi'].append(u)
            q = urllib.parse.parse_qs(urllib.parse.urlparse(u).query).get('q', [''])[0]
            if '신갈' in q:
                j = [{'lat': '37.5333773', 'lon': '127.3046098', 'display_name': '조안 IC, 양평군, 경기도, 대한민국', 'class': 'highway', 'type': 'motorway_junction', 'category': 'highway'},
                     {'lat': '37.2811', 'lon': '127.0512', 'display_name': '신갈 IC 입구, 기흥구, 용인시, 경기도, 대한민국', 'class': 'highway', 'type': 'motorway_junction', 'category': 'highway'}]
            elif '가짜' in q:
                j = [{'lat': '37.5333773', 'lon': '127.3046098', 'display_name': '조안 IC, 양평군, 경기도, 대한민국', 'class': 'highway', 'type': 'motorway_junction', 'category': 'highway'},
                     {'lat': '37.5', 'lon': '127.42', 'display_name': '양수IC교, 양평군, 경기도, 대한민국', 'class': 'highway', 'type': 'motorway_junction', 'category': 'highway'}]
            else:
                j = []
            route.fulfill(status=200, content_type='application/json', body=json.dumps(j, ensure_ascii=False)); return
        if '/api/tts' in u:
            try: st['ttsBody'].append(json.loads(route.request.post_data or '{}'))
            except Exception: st['ttsBody'].append({})
            route.fulfill(status=200, content_type='audio/wav', body=base.WAV); return
        if '/api/cctv' in u:
            st['cctv'].append(u)
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': CCTV_ITEMS}, ensure_ascii=False)); return
        if '/api/geo/where' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'city': '경기', 'gu': '안산시 상록구', 'name': '부곡동'}, ensure_ascii=False)); return
        if 'tile.openstreetmap.org' in u:
            route.fulfill(status=200, content_type='image/png', body=base.PNG1); return
        if '/api/intent' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps(st.get('intentResp') or {'ok': True, 'intent': 'chat', 'command': ''}, ensure_ascii=False)); return
        base.make_routes(st)(route)

    def new_ctx(br, w, h_):
        ctx = br.new_context(viewport={'width': w, 'height': h_}, device_scale_factor=2, is_mobile=True, has_touch=True,
                             permissions=['camera', 'microphone', 'geolocation'],
                             geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                             timezone_id='Asia/Seoul',
                             user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        for pat in ['https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**',
                    'https://www.youtube.com/**', 'https://www.youtube-nocookie.com/**', 'https://i.ytimg.com/**', 'https://ytimg.com/**',
                    'https://api.open-meteo.com/**', 'https://cctv.mock.local/**', 'https://tile.openstreetmap.org/**',
                    'https://router.project-osrm.org/**', 'https://nominatim.openstreetmap.org/**']:
            ctx.route(pat, h)
        try:
            ctx.route('**/index.html?app=1*', lambda r: r.fulfill(status=200, content_type='text/html', body='<!doctype html><meta charset=utf-8><body>mock-app</body>'))
        except Exception:
            pass
        ctx.add_init_script(base.INIT_JS)
        return ctx

    def goto(pg):
        pg.goto(base_url + '&t=%d' % int(time.time()), wait_until='domcontentloaded', timeout=60000)

    def tapk(pg, act, val='', wait=80):
        pg.click('#glassKb .tr-gkb-k[data-gkba="%s"][data-gkbv="%s"]' % (act, val), force=True)
        pg.wait_for_timeout(wait)

    def clear_inp(pg):
        pg.evaluate("() => { const t = document.querySelector('#textInput'); t.value = ''; t.dispatchEvent(new Event('input', { bubbles: true })); }")
        pg.wait_for_timeout(140)

    def inp_val(pg):
        return pg.evaluate("() => document.querySelector('#textInput').value")

    def kb_state(pg):
        return pg.evaluate("""() => { const q = s => document.querySelector(s); const cs = (e, p) => e ? getComputedStyle(e, p || null) : null;
          const kb = q('#glassKb'); if (!kb) return { missing: true };
          const keys = Array.from(kb.querySelectorAll('.tr-gkb-k'));
          const r = kb.getBoundingClientRect(), root = q('#talkRoot');
          const tabs = Array.from(kb.querySelectorAll('.tr-gkb-tab')).map(b => ({ t: b.textContent.trim(), on: b.classList.contains('on') }));
          const enter = kb.querySelector('.tr-gkb-k.is-enter'), back = kb.querySelector('.tr-gkb-k.is-back'), x = q('#gkbClose');
          const caret = q('#gkbCaret');
          const kr = keys.map(k => k.getBoundingClientRect());
          return { open: root.classList.contains('gkb-open'), hidden: kb.hidden, layout: (window.__talkGkb || {}).layout, tabs,
            tabOn: (kb.querySelector('.tr-gkb-tab.on') || {}).textContent || '',
            texts: keys.map(k => k.textContent.trim()), subs: keys.map(k => k.getAttribute('data-sub') || ''), keyCount: keys.length,
            rect: { l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width), h: Math.round(r.height) },
            firstW: kr.length ? Math.round(kr[0].width) : 0,
            keyLeftMin: kr.length ? Math.round(Math.min.apply(null, kr.map(b => b.left))) : 0,
            keyRightMax: kr.length ? Math.round(Math.max.apply(null, kr.map(b => b.right))) : 0,
            keyBg: keys[0] ? cs(keys[0]).backgroundColor : null, keyBc: keys[0] ? cs(keys[0]).borderColor : null,
            keyBf: keys[0] ? (cs(keys[0]).backdropFilter || cs(keys[0]).webkitBackdropFilter) : null,
            keyColor: keys[0] ? cs(keys[0]).color : null, keyTs: keys[0] ? cs(keys[0]).textShadow : null,
            kbBf: cs(kb) ? (cs(kb).backdropFilter || cs(kb).webkitBackdropFilter) : null,
            enterAfter: enter ? { content: cs(enter, '::after').content, disp: cs(enter, '::after').display, bg: cs(enter, '::after').backgroundColor, bs: cs(enter, '::after').boxShadow } : null,
            backAfter: back ? { content: cs(back, '::after').content, disp: cs(back, '::after').display, bg: cs(back, '::after').backgroundColor, bs: cs(back, '::after').boxShadow } : null,
            xAfter: x ? { content: cs(x, '::after').content, disp: cs(x, '::after').display, bg: cs(x, '::after').backgroundColor } : null,
            enterBg: enter ? cs(enter).backgroundColor : null, enterBc: enter ? cs(enter).borderColor : null,
            backBg: back ? cs(back).backgroundColor : null, backBc: back ? cs(back).borderColor : null,
            xBg: x ? cs(x).backgroundColor : null, xFs: x ? cs(x).fontSize : null,
            readOnly: q('#textInput').readOnly, inputmode: q('#textInput').getAttribute('inputmode'),
            caret: caret ? { disp: cs(caret).display, anim: cs(caret).animationName, w: Math.round(caret.getBoundingClientRect().width), h: Math.round(caret.getBoundingClientRect().height) } : null,
            sw: document.documentElement.scrollWidth, iw: innerWidth, bgLum: root.getAttribute('data-bg-lum') }; }""")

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
          return { js, css, camJs, camCss, cache: sw.includes("var CACHE = 'rekka-24h-v814d'"),
            core: sw.includes("'./talk.html?v=814d'") && sw.includes("'./assets/talk-mode.css?v=814d'") && sw.includes("'./assets/talk-mode.js?v=814d'")
              && sw.includes("'./assets/rk-talk-cam-v803.css?v=814d'") && sw.includes("'./assets/rk-talk-cam-v803.js?v=814d'")
              && sw.includes("'./assets/rk-cctv-v813.css?v=814d'") && sw.includes("'./assets/rk-cctv-v813.js?v=814d'")
              && sw.includes("'./assets/rk-room-v773.js?v=814d'") && sw.includes("'./assets/rk-life-v731.js?v=814d'") && sw.includes("'./assets/boot/m56854.js?v=814d'"),
            note: sw.indexOf('v814d — ') >= 0,
            bundle: tm.includes('assets/rk-cctv-v813.css?v=814d') && tm.includes('assets/rk-cctv-v813.js?v=814d') && tm.includes('assets/rk-room-v773.js?v=814d') && tm.includes('assets/rk-life-v731.js?v=814d'),
            swCctv: sw.includes("'./assets/rk-cctv-v813.css?v=814d'") && sw.includes("'./assets/rk-cctv-v813.js?v=814d'"),
            swTalk: sw.includes("'./talk.html?v=814d'") && sw.includes("'./assets/talk-mode.js?v=814d'") }; }""")
        check('v814c-0 버전 태그: talk.html·talk-mode.css/js?v=814d · rk-talk-cam-v803?v=814d · sw CACHE rekka-24h-v814d + CORE + 주석 · rk-cctv-v813.css/js?v=814d',
              'talk-mode.js?v=814d' in v0['js'] and 'talk-mode.css?v=814d' in v0['css']
              and 'rk-talk-cam-v803.js?v=814d' in v0['camJs'] and 'rk-talk-cam-v803.css?v=814d' in v0['camCss']
              and v0['cache'] and v0['core'] and v0['note'] and v0['bundle'] and v0['swCctv'] and v0['swTalk'], v0)

        # ══════════════════════ ① 유리 자판 5종 ══════════════════════
        pg.evaluate("() => { window.__talk.toggleChatTrans(true); }")
        pg.wait_for_timeout(450)
        pg.evaluate("() => { try { document.querySelectorAll('#bubbles .tr-msg').forEach(e => e.remove()); } catch (e) {} }")
        pg.click('#textInput'); pg.wait_for_timeout(450)
        k_cj = kb_state(pg)
        need_cj = ['ㅣ','ㆍ','ㅡ','⌫','ㄱㅋ','ㄴㄹ','ㄷㅌ','보내기','ㅂㅍ','ㅅㅎ','ㅈㅊ','.,?!','!#1','한/영','ㅇㅁ','띄어쓰기⎵','!']
        check('v814c-1a 천지인 기본: 삼성 배열 17키(ㅣㆍㅡ⌫ / ㄱㅋㄴㄹㄷㅌ 보내기 / ㅂㅍㅅㅎㅈㅊ .,?! / !#1 한/영 ㅇㅁ ␣ !) · 상단 탭 [천지인·두벌식·123·기호·영문] · 보조숫자 1~9,0 data-sub',
              k_cj['open'] and not k_cj['hidden'] and k_cj['layout'] == 'cheonji' and k_cj['tabOn'] == '천지인'
              and k_cj['texts'] == need_cj and [x['t'] for x in k_cj['tabs']] == ['천지인','두벌식','123','기호','영문']
              and all(x in k_cj['subs'] for x in ['1','2','3','4','5','6','7','8','9','0']), k_cj)
        ok_col = (k_cj['keyColor'] == 'rgb(6, 32, 58)') if k_cj.get('bgLum') == 'light' else (k_cj['keyColor'] == 'rgb(255, 255, 255)')
        check('v814c-1b v814/v814b 잠금·커서·유리 키 스타일 유지: readOnly=true · inputmode=none · 깜빡 커서 trGkbCaretBlink · rgba(14,36,68,0.34)+흰 테두리 · 밝기 연동 글씨색 · backdrop-filter none(발열 0)',
              k_cj['readOnly'] is True and k_cj['inputmode'] == 'none' and k_cj['caret'] and k_cj['caret']['disp'] != 'none' and k_cj['caret']['anim'] == 'trGkbCaretBlink' and 1 <= k_cj['caret']['w'] <= 3
              and k_cj['keyBg'] == 'rgba(14, 36, 68, 0.34)' and k_cj['keyBc'] == 'rgba(255, 255, 255, 0.42)'
              and k_cj['keyBf'] in (None, 'none') and k_cj['kbBf'] in (None, 'none') and ok_col and 'rgba(0, 6, 18' in (k_cj['keyTs'] or ''), k_cj)
        check('v814c-1c (v814d 판올림) 우측 빨강·파랑 점 불빛 제거(::after content none) · 은은한 틴트(전송 연파랑 rgba(56,189,248,.24) · 지우기 연빨강 rgba(239,68,68,.2) · 닫기 ✕ 연빨강) · 화면 가로 넘침 0',
              k_cj['enterAfter'] and k_cj['enterAfter']['content'] in ('none', 'normal') and k_cj['enterAfter']['bg'] in ('rgba(0, 0, 0, 0)', 'transparent')
              and k_cj['backAfter'] and k_cj['backAfter']['content'] in ('none', 'normal') and k_cj['backAfter']['bg'] in ('rgba(0, 0, 0, 0)', 'transparent')
              and k_cj['xAfter'] and k_cj['xAfter']['content'] in ('none', 'normal')
              and k_cj['enterBg'] in ('rgba(56, 189, 248, 0.24)', 'rgba(56, 189, 248, 0.28)')
              and k_cj['backBg'] in ('rgba(239, 68, 68, 0.2)', 'rgba(239, 68, 68, 0.18)')
              and k_cj['xBg'] in ('rgba(239, 68, 68, 0.22)', 'rgba(239, 68, 68, 0.18)') and k_cj['sw'] <= k_cj['iw'] + 1, k_cj)

        # 천지인 3연타 쌍자음 ㄲ ㄸ ㅃ ㅆ ㅉ + ㅃ 조합(빵)
        pair_cases = [('g','ㄲ'),('d','ㄸ'),('b','ㅃ'),('s','ㅆ'),('j','ㅉ')]
        got_pairs = {}
        for k, ch in pair_cases:
            clear_inp(pg)
            tapk(pg, 'cj', k, 100); tapk(pg, 'cj', k, 100); tapk(pg, 'cj', k, 100)
            tapk(pg, 'v', 'ㅣ', 100)
            got_pairs[ch] = inp_val(pg)
        check('v814c-1d 천지인 3연타 쌍자음 5종: ㄱㅋ×3→ㄲ(끼) · ㄷㅌ×3→ㄸ(띠) · ㅂㅍ×3→ㅃ(삐) · ㅅㅎ×3→ㅆ(씨) · ㅈㅊ×3→ㅉ(찌)',
              got_pairs == {'ㄲ':'끼','ㄸ':'띠','ㅃ':'삐','ㅆ':'씨','ㅉ':'찌'}, got_pairs)
        clear_inp(pg)
        for _ in range(3): tapk(pg, 'cj', 'b', 100)
        tapk(pg, 'v', 'ㅣ', 90); tapk(pg, 'v', 'ㆍ', 90); tapk(pg, 'cj', 'm', 100)
        v_bbang = inp_val(pg)
        check('v814c-1e 천지인 ㅃ 조합(3연타 ㅂㅍ + ㅣ + ㆍ + ㅇㅁ): 빵', v_bbang == '빵', v_bbang)
        pg.wait_for_timeout(180)
        pg.screenshot(path=S01)
        check('v814c 캡처 01 저장: 01_유리자판_천지인_ㅃ조합_412x900.png', os.path.getsize(S01) > 15000, os.path.getsize(S01) if os.path.exists(S01) else 0)

        # 두벌식 유지
        pg.click('#glassKb .tr-gkb-tab[data-gkbl="dubeol"]', force=True); pg.wait_for_timeout(220)
        k_du = kb_state(pg)
        check('v814c-1f 두벌식 유지: 탭 두벌식 on · is-dub · 쿼티 26키 · localStorage 저장',
              k_du['layout'] == 'dubeol' and k_du['tabOn'] == '두벌식' and k_du['keyCount'] >= 30
              and pg.evaluate("() => ({ls: localStorage.getItem('rk_glass_kb_layout_v1'), cls: document.querySelector('#gkbKeys').className})")['ls'] == 'dubeol', k_du['texts'])

        # 123 숫자패드
        pg.click('#glassKb .tr-gkb-tab[data-gkbl="num"]', force=True); pg.wait_for_timeout(220)
        k_num = kb_state(pg)
        need_num = ['1','2','3','⌫','4','5','6','보내기','7','8','9','.,-/','!@#','가','0','띄어쓰기⎵','!']
        clear_inp(pg)
        for ch in '1599': tapk(pg, 'char', ch, 70)
        v_num = inp_val(pg)
        check('v814c-1g 123 숫자패드(삼성 배열): 1 2 3 ⌫ / 4 5 6 보내기 / 7 8 9 .,-/ / !@# 가 0 ␣ ! · 숫자 입력 1599',
              k_num['layout'] == 'num' and k_num['tabOn'] == '123' and k_num['texts'] == need_num and v_num == '1599', (k_num['texts'], v_num))
        pg.wait_for_timeout(150); pg.screenshot(path=S02)
        check('v814c 캡처 02 저장: 02_유리자판_123숫자패드_412x900.png', os.path.getsize(S02) > 15000, os.path.getsize(S02) if os.path.exists(S02) else 0)

        # 기호 패드 1/3~3/3
        pg.click('#glassKb .tr-gkb-tab[data-gkbl="sym"]', force=True); pg.wait_for_timeout(220)
        k_sym = kb_state(pg)
        need_sym1 = ['!','?','.',',','(',')','⌫','@',':',';','/','-','♥','보내기','*','_','%','~','^','#','.,?!','123','가','1/3','띄어쓰기⎵','!']
        pg.click('#glassKb .tr-gkb-k[data-gkba="page"]', force=True); pg.wait_for_timeout(160)
        p2 = kb_state(pg)['texts']
        pg.click('#glassKb .tr-gkb-k[data-gkba="page"]', force=True); pg.wait_for_timeout(160)
        p3 = kb_state(pg)['texts']
        pg.click('#glassKb .tr-gkb-k[data-gkba="sym"][data-gkbv=""]', force=True); pg.wait_for_timeout(160)
        p1b = kb_state(pg)['texts']
        clear_inp(pg)
        tapk(pg, 'char', '!', 70); tapk(pg, 'char', '♥', 70)
        v_sym = inp_val(pg)
        check('v814c-1h 기호 패드 1/3(삼성 배열): ! ? . , ( ) ⌫ / @ : ; / - ♥ 보내기 / * _ % ~ ^ # .,?! / 123 가 1/3 ␣ ! · 1/3→2/3→3/3→.,?! 복귀 · 기호 입력 !♥',
              k_sym['layout'] == 'sym' and k_sym['tabOn'] == '기호' and k_sym['texts'] == need_sym1
              and '2/3' in p2 and '3/3' in p3 and p1b == need_sym1 and v_sym == '!♥', (k_sym['texts'], '2/3' in p2, '3/3' in p3, p1b == need_sym1, v_sym))
        pg.wait_for_timeout(120); pg.screenshot(path=S03)
        check('v814c 캡처 03 저장: 03_유리자판_기호패드_412x900.png', os.path.getsize(S03) > 15000, os.path.getsize(S03) if os.path.exists(S03) else 0)

        # 영문 대/소문자
        pg.click('#glassKb .tr-gkb-tab[data-gkbl="eng"]', force=True); pg.wait_for_timeout(220)
        k_lo = kb_state(pg)
        lower_letters = list('qwertyuiop') + list('asdfghjkl') + list('zxcvbnm')
        need_lo = list('1234567890') + lower_letters[:10] + lower_letters[10:19] + ['⇧'] + lower_letters[19:] + ['⌫','!#1','한/영','!','띄어쓰기⎵','.','보내기']
        check('v814c-1i 영문 소문자 기본: 상단 숫자행 1~0 · qwertyuiop/asdfghjkl/⇧ zxcvbnm ⌫ · 하단 !#1 한/영 ! ␣ . 보내기',
              k_lo['layout'] == 'eng' and k_lo['tabOn'] == '영문' and k_lo['texts'] == need_lo, k_lo['texts'])
        clear_inp(pg)
        tapk(pg, 'char', 'a', 70)
        tapk(pg, 'shift', '', 100)
        k_up = kb_state(pg)
        tapk(pg, 'char', 'B', 70); tapk(pg, 'char', 'C', 70)
        v_eng = inp_val(pg)
        has_upper = all((x in k_up['texts']) for x in ['Q','W','E','R','T','Y','U','I','O','P','A','S','D','F','G','H','J','K','L','Z','X','C','V','B','N','M'])
        check('v814c-1j 영문 ⇧ Shift 대/소문자 전환: uppercase A~Z 26키 · lower 입력 a + ⇧ + B C → aBC · ⇧ 버튼 is-on/불빛',
              has_upper and v_eng == 'aBC' and pg.evaluate("() => { const b=document.querySelector('#glassKb .tr-gkb-k[data-gkba=\"shift\"]'); return b ? b.classList.contains('on') : false; }") is True, (v_eng, k_up['texts'][:8]))
        pg.wait_for_timeout(150); pg.screenshot(path=S04)
        check('v814c 캡처 04 저장: 04_유리자판_영문대소문자_412x900.png', os.path.getsize(S04) > 15000, os.path.getsize(S04) if os.path.exists(S04) else 0)
        # 영문 !#1 → 기호, 한/영 → 직전 한글 자판
        pg.click('#glassKb .tr-gkb-k[data-gkba="sym"][data-gkbv=""]', force=True); pg.wait_for_timeout(160)
        k_engsym = kb_state(pg)
        pg.click('#glassKb .tr-gkb-k[data-gkba="han"][data-gkbv=""]', force=True); pg.wait_for_timeout(160)
        k_han = kb_state(pg)
        check('v814c-1k 영문 [!#1] → 기호 패드 · [한/영] → 직전 한글 자판(천지인/두벌식) 복귀',
              k_engsym['layout'] == 'sym' and k_han['layout'] in ('cheonji','dubeol') and k_han['tabOn'] in ('천지인','두벌식'), (k_engsym['layout'], k_han['layout'], k_han['tabOn']))
        pg.click('#gkbClose'); pg.wait_for_timeout(200)
        clear_inp(pg)
        pg.evaluate("() => window.__talk.toggleChatTrans(false)"); pg.wait_for_timeout(250)

        # ── ② 양평IC 정확 매칭 + ③ 할증 ──
        pg.evaluate("() => { window.__talkFakeNow = '2026-12-20T15:30:00+09:00'; try { document.querySelectorAll('#bubbles .tr-msg').forEach(e => e.remove()); } catch (e) {} }")
        osrm_before = len(st['osrm']); nomi_before = len(st['nomi'])
        pg.evaluate("() => window.__talk.handleUserText('3.5톤 양평 ic까지 견인비용 특장차야')")
        pg.wait_for_timeout(2800)
        qinfo = pg.evaluate("""() => ({ last: (document.querySelector('#bubbles .tr-msg.ai:last-child .tr-bub') || {}).textContent || '',
          user: (document.querySelector('#bubbles .tr-msg.user:last-child .tr-bub') || {}).textContent || '',
          view: window.__talk.state.view, mode: window.__talk.state.mode, sw: document.documentElement.scrollWidth, iw: innerWidth })""")
        osrm_new = st['osrm'][osrm_before:]; nomi_new = st['nomi'][nomi_before:]
        ok_osrm = bool(osrm_new) and '127.4439099,37.5235127' in osrm_new[-1] and '127.3046098' not in osrm_new[-1]
        check('v814c-2a 양평IC 정확 매칭: “3.5톤 양평 ic까지 견인비용 특장차야” → OSRM 도착 = 양평IC 실좌표(127.4439099,37.5235127 · 경기 양평군 옥천면 아신리) · 조안IC(127.3046098) 0 · Nominatim 오매칭 0',
              ok_osrm and len(nomi_new) == 0, (osrm_new[-1:] if osrm_new else [], nomi_new))
        check('v814c-2b 답변에 “양평IC 약 80.6km” · “조안” 0 · 3.5톤 2구간 351,200원 · 특장차 30% 456,560원',
              '양평IC 약 80.6km' in qinfo['last'] and '조안' not in qinfo['last'] and '351,200원' in qinfo['last'] and '456,560원' in qinfo['last'], qinfo['last'])
        sur_day = '오늘(일요일) 휴일 30% + 특장차 30% 합산 60% 적용 시 약 561,920원'
        check('v814c-3a 일요일 주간(12/20 15:30) + 특장차 30% → “' + sur_day + '” · 현장 최종 합의 문구 유지',
              sur_day in qinfo['last'] and '최종 금액은 현장에서 기사님과 합의해요.' in qinfo['last'] and '야간(20~06시)·휴일 각각 30%' in qinfo['last'], qinfo['last'])
        pg.wait_for_timeout(400)
        pg.screenshot(path=S05)
        check('v814c 캡처 05 저장: 05_양평IC_정확매칭_휴일할증_412x900.png', os.path.getsize(S05) > 15000, os.path.getsize(S05) if os.path.exists(S05) else 0)
        check('v814c-3b 412 캡처 화면 가로 넘침 0', qinfo['sw'] <= qinfo['iw'] + 1, (qinfo['sw'], qinfo['iw']))

        # 할증 시간대별 단위 검증
        qs = pg.evaluate("""() => { const out = {}; const call = (now, special) => { window.__talkFakeNow = now; return window.__talk.quoteEstimateReply({ ton: 3.5, specialPct: special, km: 0, load: 0 }, { ok: true, km: 80.6, min: 72, o: { name: '현재 위치' }, d: { name: '양평IC' } }); };
          out.sunDayNoSp = call('2026-12-20T15:30:00+09:00', 0);
          out.sunNightNoSp = call('2026-12-20T21:10:00+09:00', 0);
          out.monDay = call('2026-12-21T14:00:00+09:00', 30);
          out.monNight = call('2026-12-21T21:00:00+09:00', 0);
          out.xmasDay = call('2026-12-25T10:00:00+09:00', 0);
          delete window.__talkFakeNow; return out; }""")
        check('v814c-3c 일요일 주간(특장차 없음) → “오늘(일요일) 휴일 30% 적용 시 약 456,560원”',
              '오늘(일요일) 휴일 30% 적용 시 약 456,560원' in qs['sunDayNoSp'] and '최종 금액은 현장에서 기사님과 합의해요.' in qs['sunDayNoSp'], qs['sunDayNoSp'])
        check('v814c-3d 일요일 야간(21:10) → “휴일 30% + 야간 30% 합산 60% 적용 시 약 561,920원”',
              '오늘(일요일 야간) 휴일 30% + 야간 30% 합산 60% 적용 시 약 561,920원' in qs['sunNightNoSp'], qs['sunNightNoSp'])
        check('v814c-3e 월요일 낮(14:00) → 오늘 할증 자동 문구 없음(특장차 30%만 유지) · 월요일 밤(21:00) → “야간 30% 적용 시 약 456,560원”',
              '휴일 30%' not in qs['monDay'] and '오늘(야간) 야간 30% 적용 시 약 456,560원' in qs['monNight'], (qs['monDay'], qs['monNight']))
        check('v814c-3f 공휴일(성탄절 12/25 금요일 10:00) → “오늘(성탄절) 휴일 30% 적용 시 약 456,560원”',
              '오늘(성탄절) 휴일 30% 적용 시 약 456,560원' in qs['xmasDay'], qs['xmasDay'])

        # IC 회귀: 여러 IC 좌표
        ic_cases = [('양평IC', '현재 위치에서 양평IC까지', '127.4439099,37.5235127'),
                    ('양평 ic', '현재 위치에서 양평 ic까지', '127.4439099,37.5235127'),
                    ('양평 나들목', '현재 위치에서 양평 나들목까지', '127.4439099,37.5235127'),
                    ('매송IC→비봉IC', '매송IC에서 비봉IC까지', '126.897457,37.2777355;126.8889023,37.2445116'),
                    ('안산IC', '현재 위치에서 안산IC까지', '126.8374298,37.3477153'),
                    ('남양IC', '현재 위치에서 남양IC까지', '126.8119037,37.1882084')]
        ic_got = {}
        for nm, txt, want in ic_cases:
            b0 = len(st['osrm']); n0 = len(st['nomi'])
            pg.evaluate("(t) => window.__talk.runRouteFromText(t)", txt); pg.wait_for_timeout(650)
            got = st['osrm'][b0:]
            ic_got[nm] = (got[-1].split('/driving/')[1].split('?')[0] if got else '', len(st['nomi']) - n0)
        ok_ic = all(want in ic_got[nm][0] and ic_got[nm][1] == 0 for nm, txt, want in ic_cases)
        check('v814c-2c IC 회귀: 양평IC·양평 ic·양평 나들목 = 양평IC 좌표 · 매송IC→비봉IC · 안산IC · 남양IC(화성남양IC) 모두 정확 좌표 · Nominatim 호출 0',
              ok_ic, ic_got)
        # 사전에 없는 IC: 조안IC 등 엉뚱한 후보는 거르고 정확 이름(신갈 IC 입구)만 · 정확 후보 없으면 route 안 잡음
        b0 = len(st['osrm']); n0 = len(st['nomi'])
        pg.evaluate("() => window.__talk.runRouteFromText('현재 위치에서 신갈IC까지')"); pg.wait_for_timeout(800)
        shin_osrm = st['osrm'][b0:]
        ok_shin = bool(shin_osrm) and '127.0512,37.2811' in shin_osrm[-1] and '127.3046098' not in shin_osrm[-1] and len(st['nomi']) > n0
        check('v814c-2d 사전에 없는 IC “신갈IC”: Nominatim 후보 [조안IC, 신갈 IC 입구] 중 이름이 정확히 같은 신갈 IC 입구만 채택(조안IC 차단)',
              ok_shin, (shin_osrm[-1:] if shin_osrm else [], st['nomi'][n0:n0+2]))
        b0 = len(st['osrm'])
        pg.evaluate("() => window.__talk.runRouteFromText('현재 위치에서 가짜IC까지')"); pg.wait_for_timeout(900)
        check('v814c-2e 사전에 없는 “가짜IC”: 후보 [조안IC, 양수IC교] 뿐이면 다른 IC로 오매칭하지 않고 중단(OSRM 호출 0)',
              len(st['osrm']) == b0, st['osrm'][b0:])

        # ── ④ TTS 범위 ──
        rng = pg.evaluate("""() => { const f = window.__talk.rangeSpeakText; delete window.__talkFakeNow; return {
          a: f('2.5~4톤'), b: f('20~06시'), c: f('야간(20~06시)'), d: f('160,300원~200,000원'),
          e: f('1599-4984'), f: f('50～60%'), g: f('10–20'), h: f('2.5~4톤 · 09~18시 · 160,300원~200,000원') }; }""")
        check('v814c-4a 클라이언트 TTS 범위 변환: 2.5~4톤→“2.5에서 4톤” · 20~06시→“밤 여덟 시에서 아침 여섯 시” · 160,300원~200,000원→“…원에서 …원” · 1599-4984 하이픈 보존',
              rng['a'] == '2.5에서 4톤' and rng['b'] == '밤 여덟 시에서 아침 여섯 시' and '밤 여덟 시에서 아침 여섯 시' in rng['c']
              and rng['d'] == '160,300원에서 200,000원' and rng['e'] == '1599-4984' and rng['f'] == '50에서 60%' and rng['g'] == '10에서 20', rng)
        tts_before = len(st['ttsBody'])
        pg.evaluate("() => window.__talk.speak('2.5~4톤 20~06시 160,300원 1599-4984')")
        pg.wait_for_timeout(600)
        tb = st['ttsBody'][tts_before:]
        ttxt = tb[-1].get('text', '') if tb else ''
        check('v814c-4b 실제 TTS 전송 본문: ~ 소실 0 · “2.5에서 4톤” · “밤 여덟 시에서 아침 여섯 시” · 금액 “십육만 삼백원” · 전화 “일오구구, 사구팔사” 규칙 유지',
              bool(tb) and '~' not in ttxt and '2.5에서 4톤' in ttxt and '밤 여덟 시에서 아침 여섯 시' in ttxt and '십육만 삼백원' in ttxt and '일오구구, 사구팔사' in ttxt, ttxt)
        # 워커 동일 함수 추출 검증
        try:
            wsrc = open(WORKER_JS, encoding='utf-8').read()
            ws = wsrc.index('function rk807iMoneyText')
            we = wsrc.index('/* v814 —', ws) if '/* v814 —' in wsrc[ws:ws+20000] else -1
            # rk814cRangeText 종료 직후까지
            rstart = wsrc.index('function rk814cRangeText', ws)
            rend = wsrc.index('\n}', rstart) + 2
            wfun = wsrc[ws:rend]
        except Exception as ex:
            wfun = ''; print('worker extract err', ex)
        wres = {}
        if wfun:
            try:
                pg.evaluate("(src) => { try { (0, eval)(src); } catch (e) {} }", wfun)
                wres = pg.evaluate("""() => { try { const f = (t) => rk809PhoneText(rk807iMoneyText(rk814cRangeText(t)));
                  return { a: rk814cRangeText('2.5~4톤'), b: rk814cRangeText('20~06시'), c: rk814cRangeText('160,300원~200,000원'),
                    d: f('160,300원 1599-4984'), e: f('2.5~4톤 야간(20~06시)') }; } catch (e) { return { err: String(e) }; } }""")
            except Exception as ex:
                wres = {'err': str(ex)}
        wsrctext = open(WORKER_JS, encoding='utf-8').read() if os.path.exists(WORKER_JS) else ''
        wok = (wres.get('a') == '2.5에서 4톤' and wres.get('b') == '밤 여덟 시에서 아침 여섯 시' and wres.get('c') == '160,300원에서 200,000원'
               and wres.get('d') == '십육만 삼백원 일오구구, 사구팔사' and '밤 여덟 시에서 아침 여섯 시' in wres.get('e', ''))
        check('v814c-4c 워커 TTS 동일 규칙: rk814cRangeText(2.5~4톤·20~06시·160,300원~200,000원 → 에서) + rk807iMoneyText(십육만 삼백원) + rk809PhoneText(일오구구, 사구팔사) · ttsRoute 체인 적용',
              wok and 'rk809PhoneText(rk807iMoneyText(rk814cRangeText(' in wsrctext, wres)
        pg.evaluate("() => { try { window.__talk.stopSpeak(false); } catch (e) {} }")

        # ── ⑤ (steering) 지도+CCTV 2분할 ──
        # 지도+CCTV 함께 보기 — CCTV 설치 위치 핀 지도로 새지 않고 멀티 2분할(위 CCTV · 아래 경로 지도)
        pg.evaluate("() => { try { document.querySelectorAll('#bubbles .tr-msg').forEach(e => e.remove()); } catch (e) {} }")
        pg.evaluate("() => window.__talk.handleUserText('지도와 씨시티비 영상 보여줘')")
        pg.wait_for_timeout(3200)
        mp = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height), l: Math.round(b.left), rr: Math.round(b.right) }; };
          const tiles = Array.from(document.querySelectorAll('#mmGrid .tr-mm-tile')).map(t => ({ kind: t.getAttribute('data-kind'), cls: t.className, rect: r(t),
            body: (t.querySelector('.tr-mm-body') || {}).innerHTML || '', head: (t.querySelector('.tr-mm-cap b') || {}).textContent || '' }));
          return { view: window.__talk.state.view, mode: window.__talk.state.mode, pin: window.__talk.state.pin, mm: window.__talkMulti,
            tiles, miniHidden: q('#miniBar') ? q('#miniBar').hidden : null, last: (q('#bubbles .tr-msg.ai:last-child .tr-bub') || {}).textContent || '',
            sw: document.documentElement.scrollWidth, iw: innerWidth, appH: Math.round((q('#appPane') || { getBoundingClientRect: () => ({ height: 0 }) }).getBoundingClientRect().height) }; }""")
        tiles = mp['tiles']
        ok_tiles = (len(tiles) == 2 and tiles[0]['kind'] == 'cctv' and tiles[1]['kind'] == 'route'
                    and tiles[0]['rect']['t'] < tiles[1]['rect']['t'] and 'is-live' in tiles[0]['cls']
                    and ('<img' in tiles[0]['body'] or '<video' in tiles[0]['body']) and 'tr-mm-map' in tiles[1]['body']
                    and tiles[0]['rect']['h'] >= 100 and tiles[1]['rect']['h'] >= 100)
        check('v814c-5a “지도와 씨시티비 영상 보여줘” → 멀티 2분할: 위(상단)=실시간 도로 CCTV 영상(is-live · img/video) · 아래(하단)=경로 지도(tr-mm-map) 순서·높이 정상',
              mp['view'] == 'multi' and mp['mm'] and mp['mm']['n'] == 2 and mp['mm']['layout'] == ['cctv','route'] and ok_tiles, (mp['view'], mp['mm'], tiles))
        check('v814c-5b 답변 명확: “지도와 도로 CCTV를 2분할로 열었어요!” + 위쪽 실시간 도로 CCTV 영상 · 아래쪽 경로 지도 안내 · CCTV 설치 위치 핀 지도 답변 0',
              '지도와 도로 CCTV를 2분할로 열었어요!' in mp['last'] and '위쪽' in mp['last'] and '아래쪽' in mp['last']
              and '설치 위치' not in mp['last'] and '핀으로 표시' not in mp['last'], mp['last'])
        pg.wait_for_timeout(300)
        pg.screenshot(path=S06)
        check('v814c 캡처 06 저장: 06_지도CCTV_2분할_위CCTV_아래지도_412x900.png', os.path.getsize(S06) > 15000, os.path.getsize(S06) if os.path.exists(S06) else 0)
        # 자동 말림 면역: viewHold 0 · recent 활동 · 말하는 중이어도 updateAuto가 expanded 유지(미니 바 hidden 유지)
        mp2 = pg.evaluate("""() => { const S = window.__talk.state; S.viewHold = 0; S.lastActivity = Date.now(); S.speaking = true; S.rec = false; S.thinking = false; S.busy = false;
          window.__talk.updateAuto(); const q = s => document.querySelector(s);
          return { mode: S.mode, miniHidden: q('#miniBar') ? q('#miniBar').hidden : null, gkb: false, view: S.view, last: (q('#bubbles .tr-msg.ai:last-child .tr-bub') || {}).textContent || '' }; }""")
        check('v814c-5c 말림(미니 바) 자동 축소 금지: viewHold=0·최근 활동·말하는 중에도 updateAuto가 mode=expanded 유지 · 미니 바 hidden 유지',
              mp2['mode'] == 'expanded' and mp2['miniHidden'] is True, mp2)
        pg.evaluate("() => { window.__talk.state.speaking = false; window.__talk.updateAuto(); }")
        # ── ⑥ (steering) “다보옂뎌” 오타 → 지도+CCTV 맥락 2분할 (다보탑 금지) ──
        pg.evaluate("() => window.__talk.handleUserText('다보옂뎌')")
        pg.wait_for_timeout(900)
        dabo = pg.evaluate("""() => ({ view: window.__talk.state.view, last: (document.querySelector('#bubbles .tr-msg.ai:last-child .tr-bub') || {}).textContent || '',
          mm: window.__talkMulti, mode: window.__talk.state.mode })""")
        check('v814c-6a 지도+CCTV 맥락 직후 “다보옂뎌” → 다보탑/경주/불국사 0 · 지도와 도로 CCTV 2분할 재확인(expanded)',
              '다보탑' not in dabo['last'] and '경주' not in dabo['last'] and '불국사' not in dabo['last']
              and dabo['view'] == 'multi' and dabo['mm'] and dabo['mm']['layout'] == ['cctv','route'] and '지도와 도로 CCTV를 2분할로 열었어요!' in dabo['last'] and dabo['mode'] == 'expanded', dabo)

        # 맥락 없는 “다보여줘” → 어떤 화면인지 되묻기
        ctx2 = new_ctx(br, 412, 900)
        pg2 = ctx2.new_page()
        pg2.on('pageerror', lambda e: errs.append('B412:' + str(e)[:240]))
        goto(pg2); pg2.wait_for_timeout(2200)
        pg2.evaluate("() => { try { document.querySelectorAll('#bubbles .tr-msg').forEach(e => e.remove()); } catch (e) {} window.__talk.state.history.length = 0; }")
        pg2.evaluate("() => window.__talk.handleUserText('다보여줘')")
        pg2.wait_for_timeout(900)
        dabo2 = pg2.evaluate("() => ({ view: window.__talk.state.view, last: (document.querySelector('#bubbles .tr-msg.ai:last-child .tr-bub') || {}).textContent || '', sw: document.documentElement.scrollWidth, iw: innerWidth })")
        check('v814c-6b 맥락 없는 “다보여줘” → 다보탑(경주 불국사) 설명 0 · “어떤 화면을 같이 띄울까요?” 되묻기',
              '다보탑' not in dabo2['last'] and '경주' not in dabo2['last'] and '불국사' not in dabo2['last'] and '어떤 화면을 같이 띄울까요?' in dabo2['last'] and dabo2['sw'] <= dabo2['iw'] + 1, dabo2)
        ctx2.close()

        # ── ⑦ (steering) 진짜 CCTV 화면: 상단 라벨 + 자동 교체 ──
        pg.evaluate("() => window.__talk.handleUserText('CCTV 보여줘')")
        try:
            pg.wait_for_function("() => { const sh = document.querySelector('#cctv-sheet'); const api = window.__rkCctv813api; return !!(sh && !sh.hidden && api && api.stats().open); }", timeout=9000)
        except Exception:
            pass
        pg.wait_for_timeout(1200)
        cctv0 = pg.evaluate("""() => { const q = s => document.querySelector(s); const sh = q('#cctv-sheet'); const i = q('#cctv-hd782 .rk782-tt i');
          return { sh: sh ? !sh.hidden : false, open: window.__rkCctv813api ? window.__rkCctv813api.stats().open : false,
            iDisp: i ? getComputedStyle(i).display : null, iTx: i ? i.textContent : '', sel: window.rkCctv && window.rkCctv.sel && window.rkCctv.sel.name,
            items: (window.rkCctv && window.rkCctv.items || []).map(x => x.name), sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v814c-7a 진짜 도로 CCTV 화면 열림 · 상단 «도로 CCTV» 라벨 글씨 노출(display != none · text=도로 CCTV) · 412 가로 넘침 0',
              cctv0['sh'] and cctv0['open'] and cctv0['iDisp'] != 'none' and cctv0['iTx'] == '도로 CCTV' and cctv0['sw'] <= cctv0['iw'] + 1, cctv0)
        # 자동 교체 시뮬레이션: 폴백 카드 주입 + rkCctvPlay 스텁 → 다음 정상 후보로 교체
        sim0 = pg.evaluate("""() => { const sh = document.querySelector('#cctv-sheet'); if (!sh) return 'nosheet'; window.__autoPlayed = -1;
          if (window.rkCctv && window.rkCctv.items && window.rkCctv.items[0]) window.rkCctv.sel = { name: window.rkCctv.items[0].name };
          window.__origCctvPlay = window.rkCctvPlay; window.rkCctvPlay = function (i) { window.__autoPlayed = i; try { return window.__origCctvPlay.apply(this, arguments); } catch (e) {} };
          const fb = document.createElement('div'); fb.className = 'cctv-pane1-fallback'; fb.id = 'tmpFb814c'; sh.appendChild(fb); return 'ok'; }""")
        pg.wait_for_timeout(2700)
        auto1 = pg.evaluate("() => ({ played: window.__autoPlayed, auto: window.__rk814cCctvAuto || null, fb: !!document.querySelector('#tmpFb814c'), sel: window.rkCctv && window.rkCctv.sel && window.rkCctv.sel.name })")
        items_now = pg.evaluate("() => (window.rkCctv && window.rkCctv.items || []).map(x => x.name)")
        ok_auto = (sim0 == 'ok' and auto1['auto'] and auto1['played'] == 1 and auto1['auto']['idx'] == 1
                   and auto1['auto']['from'] == cctv0['items'][0] and auto1['auto']['to'] == cctv0['items'][1] and auto1['fb'] is False)
        check('v814c-7b 메인 “지금은 어렵습니다”/폴백(.cctv-pane1-fallback) → 자동으로 다음 정상 영상(인덱스 1) 교체 · 폴백 카드 제거 · __rk814cCctvAuto 기록',
              ok_auto, (sim0, auto1, items_now))
        pg.screenshot(path=S08)
        check('v814c 캡처 08 저장: 08_도로CCTV_자동교체_412x900.png', os.path.getsize(S08) > 15000, os.path.getsize(S08) if os.path.exists(S08) else 0)

        check('v814c-9 pageerror 0 (412 시나리오)', len([e for e in errs if e.startswith('A412') or e.startswith('B412')]) == 0, [e for e in errs if e.startswith('A412') or e.startswith('B412')][:4])
        ctx.close()

        # ══════════════════════ B. 360×780 ══════════════════════
        ctx3 = new_ctx(br, 360, 780)
        pg3 = ctx3.new_page()
        pg3.on('pageerror', lambda e: errs.append('C360:' + str(e)[:240]))
        goto(pg3); pg3.wait_for_timeout(2300)
        pg3.evaluate("() => window.__talk.toggleChatTrans(true)"); pg3.wait_for_timeout(400)
        pg3.evaluate("() => { try { document.querySelectorAll('#bubbles .tr-msg').forEach(e => e.remove()); } catch (e) {} }")
        pg3.click('#textInput'); pg3.wait_for_timeout(450)
        k360 = {}
        layouts = ['cheonji','dubeol','num','sym','eng']
        for lay in layouts:
            if lay != 'cheonji':
                pg3.click('#glassKb .tr-gkb-tab[data-gkbl="%s"]' % lay, force=True); pg3.wait_for_timeout(220)
            ks = kb_state(pg3)
            k360[lay] = {'w': ks['rect']['w'], 'r': ks['rect']['r'], 'l': ks['rect']['l'], 'h': ks['rect']['h'], 'keyL': ks['keyLeftMin'], 'keyR': ks['keyRightMax'], 'sw': ks['sw'], 'iw': ks['iw'], 'firstW': ks['firstW'], 'layout': ks['layout'], 'tabs': [x['t'] for x in ks['tabs']], 'count': ks['keyCount']}
        ok360 = all(v['layout'] == lay and v['l'] >= 0 and v['r'] <= 360 and v['keyL'] >= 0 and v['keyR'] <= 360 and v['sw'] <= v['iw'] + 1 and v['h'] >= 200 and v['h'] <= 320 for lay, v in k360.items())
        check('v814c-360a 360×780 유리 자판 5종 모두 화면 안 꽉 참(0~360) · 가로 넘침 0 · 높이 200~320 · 천지인 첫 키 폭 ≥ 72',
              ok360 and k360['cheonji']['firstW'] >= 72, k360)
        # 360에서 영문 하단 버튼 글씨 잘림 0
        pg3.click('#glassKb .tr-gkb-tab[data-gkbl="eng"]', force=True); pg3.wait_for_timeout(200)
        eng360 = pg3.evaluate("""() => { const ks = Array.from(document.querySelectorAll('#glassKb .tr-gkb-k')); const bad = ks.filter(k => k.scrollWidth > k.clientWidth + 1 || k.getBoundingClientRect().right > 360.5).map(k => ({ t: k.textContent.trim(), sw: k.scrollWidth, cw: k.clientWidth })); return { total: ks.length, bad }; }""")
        check('v814c-360b 360×780 영문 자판 키 44개 · 버튼 글씨 가로 넘침/우측 이탈 0', eng360['total'] >= 44 and len(eng360['bad']) == 0, eng360)
        pg3.click('#gkbClose'); pg3.wait_for_timeout(180)
        # 360에서 양평IC 견적 버블 가로 넘침 0
        pg3.evaluate("() => { window.__talkFakeNow = '2026-12-20T15:30:00+09:00'; try { document.querySelectorAll('#bubbles .tr-msg').forEach(e => e.remove()); } catch (e) {} }")
        pg3.evaluate("() => window.__talk.handleUserText('3.5톤 양평 ic까지 견인비용 특장차야')")
        pg3.wait_for_timeout(2600)
        q360 = pg3.evaluate("""() => { const bs = Array.from(document.querySelectorAll('#bubbles .tr-bub')); const right = bs.length ? Math.max.apply(null, bs.map(b => Math.round(b.getBoundingClientRect().right))) : 0;
          return { last: (document.querySelector('#bubbles .tr-msg.ai:last-child .tr-bub') || {}).textContent || '', right, sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v814c-360c 360×780 양평IC 답변: “양평IC 약 80.6km” · “오늘(일요일) … 561,920원” · 말풍선 우측 ≤ 360 · 가로 넘침 0',
              '양평IC 약 80.6km' in q360['last'] and '561,920원' in q360['last'] and q360['right'] <= 360 and q360['sw'] <= q360['iw'] + 1, q360)

        # 360 진짜 CCTV 화면: 상단 «도로 CCTV» 글씨 노출 + 헤더 겹침 0
        pg3.evaluate("() => window.__talk.handleUserText('CCTV 보여줘')")
        try:
            pg3.wait_for_function("() => { const sh = document.querySelector('#cctv-sheet'); const api = window.__rkCctv813api; return !!(sh && !sh.hidden && api && api.stats().open); }", timeout=9000)
        except Exception:
            pass
        pg3.wait_for_timeout(1000)
        c360 = pg3.evaluate("""() => { const q = s => document.querySelector(s); const tt = q('#cctv-hd782 .rk782-tt'), i = q('#cctv-hd782 .rk782-tt i');
          const tb = q('#cctv-hd782 .rk782-tb'); const hd = q('#cctv-hd782');
          const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom), w: Math.round(b.width) }; };
          return { tt: r(tt), iDisp: i ? getComputedStyle(i).display : null, iTx: i ? i.textContent : '', tb: r(tb), hd: r(hd), sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        ok_c360 = (c360['iDisp'] != 'none' and c360['iTx'] == '도로 CCTV' and c360['tt'] and c360['tt']['w'] >= 40
                   and (not c360['tb'] or c360['tt']['r'] <= c360['tb']['l'] + 1) and (not c360['hd'] or c360['hd']['r'] <= 360)
                   and c360['sw'] <= c360['iw'] + 1)
        check('v814c-360d 360×780(≤380px) 상단 «도로 CCTV» 글씨 표시(빨간 아이콘만 남던 버그 수정) · 제목·탭 겹침 0 · 헤더 화면 안 · 가로 넘침 0',
              ok_c360, c360)
        pg3.screenshot(path=S07)
        check('v814c 캡처 07 저장: 07_도로CCTV_상단라벨_360x780.png', os.path.getsize(S07) > 15000, os.path.getsize(S07) if os.path.exists(S07) else 0)
        check('v814c-9b pageerror 0 (360 시나리오)', len([e for e in errs if e.startswith('C360')]) == 0, [e for e in errs if e.startswith('C360')][:4])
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
            files = ['talk.html', 'assets/talk-mode.css', 'assets/talk-mode.js', 'assets/rk-talk-cam-v803.css', 'assets/rk-talk-cam-v803.js', 'sw.js',
                     'assets/rk-cctv-v813.css', 'assets/rk-cctv-v813.js', 'assets/rk-room-v773.js', 'assets/rk-life-v731.js', 'assets/boot/m56854.js',
                     'index.html', 'assets/boot/h/cctv-sheet.html', 'assets/rekki-avatar-blue-v802s4.webp']
            hres = {}
            for fp in files:
                try:
                    hres[fp] = (sha('https://rekka24h.kr/rekka-24h/' + fp) == sha_local(fp))
                except Exception as ex:
                    hres[fp] = 'err:' + str(ex)[:50]
            check('v814c-9c LIVE CDN sha256 100% 일치(로컬 = 실서버): talk.html · talk-mode.css/js · rk-talk-cam-v803.css/js · sw.js · rk-cctv-v813 · rk-room-v773 · rk-life-v731 · m56854 · index.html · cctv-sheet',
                  all(x is True for x in hres.values()), hres)

        print('FAILS(%d): %s' % (len(fails), fails), flush=True)
        br.close()
        if httpd:
            httpd.shutdown()

if __name__ == '__main__':
    main()
