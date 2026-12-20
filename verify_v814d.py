# -*- coding: utf-8 -*-
"""v814d 검증 — 24시 고객 앱(talk.html) (실서버/로컬 공용)
  ① 반투명 유리 자판 마감: 천지인·123 22~26px 볼드 / 두벌식·영문·기호 18~20px 볼드 ·
     "띄어쓰기" 텍스트 + 큰 ⎵ 막대 아이콘 · 우측 빨강/파랑 점 불빛(::after) 전부 제거 → 은은한 틴트
     (v814c 5종 배열·천지인 3연타 ㄲㄸㅃㅆㅉ·readonly·커서·타자음·밝기 연동 글씨색 유지)
  ② 4+1 CCTV 하단 바 [4채널 · ＋화면 · 채팅 · 홈 · 뒤로] 1줄 5버튼
     · ＋화면 → 4+1 → 6칸 · 채팅 → CCTV 접고 레키 채팅 입력칸(#textInput) 포커스
  ③ 유튜브/영상 우측 벽: 긴 세로 얇은 투명 볼륨 막대(│) 하나만
     · [⏸ 정지]·[✕ 삭제]·[🎵 음표] 제거 · 18px 터치 영역 · 4px 시안 게이지 · 위아래 드래그 0~100% · 터치 시 선명
  ④ (steering) HUD 자막: 유튜브 영상 «바깥» 아래(가사 무겹침) · 2분할(지도+CCTV) 지도 타일 «바깥» 아래(레키 핀 무겹침)
  사용: python3 verify_v814d.py          (로컬)
        LIVE=1 python3 verify_v814d.py   (실서버 + CDN sha256 + 캡처)
"""
import os, sys, re, time, json, hashlib, base64, threading, functools, urllib.request, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v814d'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8898
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=814e&dev=4984&now=1'
LOCAL_URL = 'http://127.0.0.1:%d/talk.html?v=814e&dev=4984&now=1' % PORT

S01 = SHOTS + '/01_유리자판_큰글씨_띄어쓰기_점제거_412x900.png'
S02 = SHOTS + '/02_유리자판_123숫자_큰글씨_412x900.png'
S03 = SHOTS + '/03_4+1CCTV_하단5버튼_채팅추가_412x900.png'
S04 = SHOTS + '/04_유튜브_우측_얇은세로볼륨막대만_412x900.png'
S05 = SHOTS + '/05_지도CCTV_2분할_HUD무겹침_412x900.png'
S06 = SHOTS + '/06_유튜브_HUD_영상바깥아래_가사무겹침_412x900.png'

CCTV_ITEMS = [
    {'name': '순산터널', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam1.png', 'road': '수원-안산', 'lat': 37.3345, 'lng': 126.8636, 'distKm': 0.4},
    {'name': '부곡동 IC 도로', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam2.png', 'road': '국도42', 'lat': 37.3355, 'lng': 126.8656, 'distKm': 1.2},
    {'name': '안산2', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam3.png', 'road': '영동선', 'lat': 37.33, 'lng': 126.86, 'distKm': 2.0},
    {'name': '둔대교', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam4.png', 'road': '영동선', 'lat': 37.32, 'lng': 126.85, 'distKm': 3.0},
    {'name': '안산', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam5.png', 'road': '영동선', 'lat': 37.31, 'lng': 126.84, 'distKm': 4.0},
    {'name': '팔곡터널', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam6.png', 'road': '서해안선', 'lat': 37.30, 'lng': 126.83, 'distKm': 5.0},
]
YT_ITEMS = [{'id': 'MOCKYT%04d' % (i + 1), 'title': '모의 유튜브 영상 %d — 노래 가사 테스트' % (i + 1), 'channel': '렉카연대', 'duration': '3:%02d' % (i * 4 % 60)} for i in range(12)]

fails = []

def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:700]) if extra not in ('', None) else ''), flush=True)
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
            route.fulfill(status=200, content_type='application/json', body='[]'); return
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
        ctx.add_init_script(base.INIT_JS)
        return ctx

    def goto(pg):
        pg.goto(base_url + '&t=%d' % int(time.time()), wait_until='domcontentloaded', timeout=60000)

    def wait_for(pg, js, ms=6000):
        try:
            pg.wait_for_function(js, timeout=ms); return True
        except Exception:
            return False

    def kb_info(pg):
        return pg.evaluate("""() => { const q = s => document.querySelector(s); const cs = (e, p) => e ? getComputedStyle(e, p || null) : null;
          const kb = q('#glassKb'); if (!kb) return { missing: true };
          const R = e => { const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) }; };
          const keys = Array.from(kb.querySelectorAll('.tr-gkb-k')); const root = q('#talkRoot');
          const sp = kb.querySelector('.tr-gkb-space'), spTx = sp ? sp.querySelector('.tr-gkb-sp-tx') : null, spIc = sp ? sp.querySelector('.tr-gkb-sp-ic') : null;
          const enter = kb.querySelector('.tr-gkb-k.is-enter'), back = kb.querySelector('.tr-gkb-k.is-back'), x = q('#gkbClose'); const caret = q('#gkbCaret');
          return { open: root.classList.contains('gkb-open'), hidden: kb.hidden, layout: (window.__talkGkb || {}).layout,
            tabs: Array.from(kb.querySelectorAll('.tr-gkb-tab')).map(b => b.textContent.trim()), tabOn: (kb.querySelector('.tr-gkb-tab.on') || {}).textContent || '',
            kb: R(kb), sw: document.documentElement.scrollWidth, iw: innerWidth, bgLum: root.getAttribute('data-bg-lum'),
            keyBg: keys[0] ? cs(keys[0]).backgroundColor : null, keyBc: keys[0] ? cs(keys[0]).borderColor : null, keyColor: keys[0] ? cs(keys[0]).color : null,
            kbBf: cs(kb).backdropFilter || cs(kb).webkitBackdropFilter || 'none', keyBf: keys[0] ? (cs(keys[0]).backdropFilter || cs(keys[0]).webkitBackdropFilter || 'none') : null,
            keys: keys.map(k => { const c = cs(k), r = k.getBoundingClientRect(); return { t: k.textContent.trim(), fs: parseFloat(c.fontSize), fw: parseInt(c.fontWeight, 10) || 0, w: Math.round(r.width), h: Math.round(r.height),
              sw: k.scrollWidth, cw: k.clientWidth, sh: k.scrollHeight, ch: k.clientHeight, bad: k.scrollWidth > k.clientWidth + 1 || k.scrollHeight > k.clientHeight + 1, r: Math.round(r.right), b: Math.round(r.bottom), fn: k.classList.contains('is-fn') }; }),
            space: sp ? { text: sp.textContent.trim(), rect: R(sp), tx: spTx ? spTx.textContent : '', txFs: spTx ? parseFloat(cs(spTx).fontSize) : 0, txFw: spTx ? parseInt(cs(spTx).fontWeight, 10) : 0,
              ic: spIc ? spIc.textContent : '', icRect: spIc ? R(spIc) : null, icFs: spIc ? parseFloat(cs(spIc).fontSize) : 0, icTransform: spIc ? cs(spIc).transform : '', clipped: spIc ? (R(spIc).b > R(sp).b + 1 || R(sp).b > innerHeight + 1) : null } : null,
            enterAfter: enter ? { content: cs(enter, '::after').content, disp: cs(enter, '::after').display, bg: cs(enter, '::after').backgroundColor } : null,
            backAfter: back ? { content: cs(back, '::after').content, disp: cs(back, '::after').display, bg: cs(back, '::after').backgroundColor } : null,
            xAfter: x ? { content: cs(x, '::after').content, disp: cs(x, '::after').display, bg: cs(x, '::after').backgroundColor } : null,
            enterBg: enter ? cs(enter).backgroundColor : null, backBg: back ? cs(back).backgroundColor : null, xBg: x ? cs(x).backgroundColor : null,
            readOnly: q('#textInput').readOnly, inputmode: q('#textInput').getAttribute('inputmode'),
            caret: caret ? { disp: cs(caret).display, anim: cs(caret).animationName, w: Math.round(caret.getBoundingClientRect().width) } : null }; }""")

    def is_tint_blue(c):
        m = re.match(r'rgba?\((\d+), (\d+), (\d+)', c or ''); return bool(m) and int(m.group(3)) > int(m.group(1)) + 40
    def is_tint_red(c):
        m = re.match(r'rgba?\((\d+), (\d+), (\d+)', c or ''); return bool(m) and int(m.group(1)) > int(m.group(3)) + 40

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
          let sw = '', tm = '', sheet = ''; try { sw = await (await fetch('sw.js?t=' + Date.now())).text(); tm = await (await fetch('assets/talk-mode.js?t=' + Date.now())).text(); sheet = await (await fetch('assets/boot/h/cctv-sheet.html?t=' + Date.now())).text(); } catch (e) {}
          return { js, css, camJs, camCss, cache: sw.includes("var CACHE = 'rekka-24h-v814e'"),
            core: sw.includes("'./talk.html?v=814e'") && sw.includes("'./assets/talk-mode.css?v=814e'") && sw.includes("'./assets/talk-mode.js?v=814e'")
              && sw.includes("'./assets/rk-cctv-v813.css?v=814e'") && sw.includes("'./assets/rk-cctv-v813.js?v=814e'")
              && sw.includes("'./assets/rk-room-v773.js?v=814e'") && sw.includes("'./assets/boot/h/cctv-sheet.html?v=814e'"),
            note: sw.indexOf('v814e — ') >= 0,
            bundle: tm.includes('assets/rk-cctv-v813.css?v=814e') && tm.includes('assets/rk-cctv-v813.js?v=814e') && tm.includes('assets/boot/h/cctv-sheet.html?v=814e'),
            sheetNav: sheet.includes("rkCctvNavGo('add')") && sheet.includes("rkCctvNavGo('chat')") && sheet.includes('＋화면') && sheet.includes('>채팅<') }; }""")
        check('v814d-0 버전 태그: talk.html·talk-mode.css/js?v=814e · rk-talk-cam-v803?v=814e · sw CACHE rekka-24h-v814e + CORE + 주석 · cctvroom 번들 v814d · cctv-sheet 하단 ＋화면/채팅 버튼',
              'talk-mode.js?v=814e' in v0['js'] and 'talk-mode.css?v=814e' in v0['css']
              and 'rk-talk-cam-v803.js?v=814e' in v0['camJs'] and 'rk-talk-cam-v803.css?v=814e' in v0['camCss']
              and v0['cache'] and v0['core'] and v0['note'] and v0['bundle'] and v0['sheetNav'], v0)

        # ══════════════════════ ① 유리 자판 글씨 큼직 + 띄어쓰기 + 점 제거 ══════════════════════
        pg.evaluate("() => { window.__talk.toggleChatTrans(true); }")
        pg.wait_for_timeout(450)
        pg.evaluate("() => { try { document.querySelectorAll('#bubbles .tr-msg').forEach(e => e.remove()); } catch (e) {} }")
        pg.click('#textInput'); pg.wait_for_timeout(450)
        k_cj = kb_info(pg)
        need_cj = ['ㅣ','ㆍ','ㅡ','⌫','ㄱㅋ','ㄴㄹ','ㄷㅌ','보내기','ㅂㅍ','ㅅㅎ','ㅈㅊ','.,?!','!#1','한/영','ㅇㅁ','띄어쓰기⎵','!']
        cj_main = [k for k in k_cj['keys'] if k['t'] in ('ㅣ','ㆍ','ㅡ','⌫','ㄱㅋ','ㄴㄹ','ㄷㅌ','ㅂㅍ','ㅅㅎ','ㅈㅊ','ㅇㅁ','!')]
        check('v814d-1a 천지인 자판 유지(삼성 배열 17키 · 탭 5종) + 주 키캡 글씨 22~26px 볼드(font-weight ≥ 700)',
              k_cj['open'] and not k_cj['hidden'] and k_cj['layout'] == 'cheonji' and k_cj['tabOn'] == '천지인'
              and [k['t'] for k in k_cj['keys']] == need_cj and k_cj['tabs'] == ['천지인','두벌식','123','기호','영문']
              and len(cj_main) == 12 and all(22 <= k['fs'] <= 26 and k['fw'] >= 700 for k in cj_main), [(k['t'], k['fs'], k['fw']) for k in k_cj['keys']])
        sp = k_cj['space']
        check('v814d-1b 띄어쓰기 키: "띄어쓰기" 텍스트(14~16px 볼드) + 크고 선명한 ⎵ 막대 아이콘(폭 ≥ 20px · 글씨 ≥ 18px · 키 안에 온전히 · 잘림 0)',
              sp and sp['tx'] == '띄어쓰기' and sp['ic'] == '⎵' and 14 <= sp['txFs'] <= 16 and sp['txFw'] >= 700
              and sp['icFs'] >= 18 and sp['icRect'] and sp['icRect']['w'] >= 20 and sp['clipped'] is False
              and sp['rect']['l'] >= 0 and sp['rect']['r'] <= 412 and sp['rect']['b'] <= 900, sp)
        check('v814d-1c 우측 빨강·파랑 점 불빛 완전 제거(::after content none) · 은은한 틴트(전송 연파랑 · 지우기 연빨강 · 닫기 ✕ 연빨강)',
              k_cj['enterAfter'] and k_cj['enterAfter']['content'] in ('none', 'normal') and k_cj['enterAfter']['bg'] in ('rgba(0, 0, 0, 0)', 'transparent')
              and k_cj['backAfter'] and k_cj['backAfter']['content'] in ('none', 'normal') and k_cj['backAfter']['bg'] in ('rgba(0, 0, 0, 0)', 'transparent')
              and k_cj['xAfter'] and k_cj['xAfter']['content'] in ('none', 'normal')
              and is_tint_blue(k_cj['enterBg']) and is_tint_red(k_cj['backBg']) and is_tint_red(k_cj['xBg'])
              and k_cj['sw'] <= k_cj['iw'] + 1, (k_cj['enterAfter'], k_cj['backAfter'], k_cj['xAfter'], k_cj['enterBg'], k_cj['backBg'], k_cj['xBg']))
        ok_col = (k_cj['keyColor'] == 'rgb(6, 32, 58)') if k_cj.get('bgLum') == 'light' else (k_cj['keyColor'] == 'rgb(255, 255, 255)')
        check('v814d-1d v814/v814b 잠금·커서·유리 키 스타일 유지: readOnly · inputmode=none · 깜빡 커서 · 유리 rgba(14,36,68,.34)+흰 테두리 · 밝기 연동 글씨색 · backdrop-filter none',
              k_cj['readOnly'] is True and k_cj['inputmode'] == 'none' and k_cj['caret'] and k_cj['caret']['disp'] != 'none' and k_cj['caret']['anim'] == 'trGkbCaretBlink' and 1 <= k_cj['caret']['w'] <= 3
              and k_cj['keyBg'] == 'rgba(14, 36, 68, 0.34)' and k_cj['keyBc'] == 'rgba(255, 255, 255, 0.42)'
              and k_cj['keyBf'] == 'none' and k_cj['kbBf'] == 'none' and ok_col, k_cj)
        # 천지인 3연타 + ㅃ 조합(빵) 회귀
        def tapk(act, val='', wait=90):
            pg.click('#glassKb .tr-gkb-k[data-gkba="%s"][data-gkbv="%s"]' % (act, val), force=True); pg.wait_for_timeout(wait)
        def clear_inp():
            pg.evaluate("() => { const t = document.querySelector('#textInput'); t.value = ''; t.dispatchEvent(new Event('input', { bubbles: true })); }"); pg.wait_for_timeout(140)
        def inp_val():
            return pg.evaluate("() => document.querySelector('#textInput').value")
        got_pairs = {}
        for k, ch in [('g','ㄲ'),('d','ㄸ'),('b','ㅃ'),('s','ㅆ'),('j','ㅉ')]:
            clear_inp(); tapk('cj', k, 100); tapk('cj', k, 100); tapk('cj', k, 100); tapk('v', 'ㅣ', 100); got_pairs[ch] = inp_val()
        check('v814d-1e 천지인 3연타 쌍자음 유지: ㄱㅋ×3→ㄲ · ㄷㅌ×3→ㄸ · ㅂㅍ×3→ㅃ · ㅅㅎ×3→ㅆ · ㅈㅊ×3→ㅉ', got_pairs == {'ㄲ':'끼','ㄸ':'띠','ㅃ':'삐','ㅆ':'씨','ㅉ':'찌'}, got_pairs)
        clear_inp()
        for _ in range(3): tapk('cj', 'b', 100)
        tapk('v', 'ㅣ', 90); tapk('v', 'ㆍ', 90); tapk('cj', 'm', 100)
        check('v814d-1f 천지인 ㅃ 조합(ㅂㅍ×3 + ㅣ + ㆍ + ㅇㅁ = 빵) 유지', inp_val() == '빵', inp_val())
        pg.wait_for_timeout(180); pg.screenshot(path=S01)
        check('v814d 캡처 01 저장: 01_유리자판_큰글씨_띄어쓰기_점제거_412x900.png', os.path.getsize(S01) > 15000, os.path.getsize(S01) if os.path.exists(S01) else 0)

        # 두벌식 18~20px
        pg.click('#glassKb .tr-gkb-tab[data-gkbl="dubeol"]', force=True); pg.wait_for_timeout(260)
        k_du = kb_info(pg)
        du_letters = [k for k in k_du['keys'] if not k['fn']]
        check('v814d-1g 두벌식 유지: 쿼티 26키 · 글씨 18~20px 볼드 · 가로/세로 넘침 0 · 키 오른쪽 ≤ 412',
              k_du['layout'] == 'dubeol' and len(du_letters) >= 26 and all(18 <= k['fs'] <= 20 and k['fw'] >= 700 for k in du_letters)
              and all(not k['bad'] and k['r'] <= 412 for k in k_du['keys']), [(k['t'], k['fs']) for k in du_letters[:4]])
        # 123 숫자패드
        pg.click('#glassKb .tr-gkb-tab[data-gkbl="num"]', force=True); pg.wait_for_timeout(260)
        k_num = kb_info(pg)
        need_num = ['1','2','3','⌫','4','5','6','보내기','7','8','9','.,-/','!@#','가','0','띄어쓰기⎵','!']
        num_main = [k for k in k_num['keys'] if k['t'] in ('1','2','3','4','5','6','7','8','9','0','!')]
        clear_inp()
        for ch in '1599': tapk('char', ch, 70)
        check('v814d-1h 123 숫자패드: 숫자 키 22~26px 볼드 · 배열 유지(띄어쓰기 키 포함) · 숫자 입력 1599 · 넘침 0',
              k_num['layout'] == 'num' and [k['t'] for k in k_num['keys']] == need_num and len(num_main) == 11
              and all(22 <= k['fs'] <= 26 and k['fw'] >= 700 for k in num_main) and inp_val() == '1599'
              and all(not k['bad'] and k['r'] <= 412 for k in k_num['keys']), [(k['t'], k['fs']) for k in num_main])
        pg.wait_for_timeout(140); pg.screenshot(path=S02)
        check('v814d 캡처 02 저장: 02_유리자판_123숫자_큰글씨_412x900.png', os.path.getsize(S02) > 15000, os.path.getsize(S02) if os.path.exists(S02) else 0)
        # 기호
        pg.click('#glassKb .tr-gkb-tab[data-gkbl="sym"]', force=True); pg.wait_for_timeout(260)
        k_sym = kb_info(pg)
        need_sym1 = ['!','?','.',',','(',')','⌫','@',':',';','/','-','♥','보내기','*','_','%','~','^','#','.,?!','123','가','1/3','띄어쓰기⎵','!']
        sym_main = [k for k in k_sym['keys'] if not k['fn']]
        check('v814d-1i 기호 패드: 기호 키 18~20px 볼드 · 1/3~3/3 배열 유지 · 넘침 0',
              k_sym['layout'] == 'sym' and [k['t'] for k in k_sym['keys']] == need_sym1 and len(sym_main) >= 19
              and all(18 <= k['fs'] <= 20 and k['fw'] >= 700 for k in sym_main)
              and all(not k['bad'] and k['r'] <= 412 for k in k_sym['keys']), [(k['t'], k['fs']) for k in sym_main[:5]])
        pg.click('#glassKb .tr-gkb-k[data-gkba="page"]', force=True); pg.wait_for_timeout(160)
        p2 = [k['t'] for k in kb_info(pg)['keys']]
        pg.click('#glassKb .tr-gkb-k[data-gkba="page"]', force=True); pg.wait_for_timeout(160)
        p3 = [k['t'] for k in kb_info(pg)['keys']]
        check('v814d-1j 기호 1/3 → 2/3 → 3/3 순환 유지', '2/3' in p2 and '3/3' in p3, (p2[-5:], p3[-5:]))
        # 영문
        pg.click('#glassKb .tr-gkb-tab[data-gkbl="eng"]', force=True); pg.wait_for_timeout(260)
        k_en = kb_info(pg)
        en_letters = [k for k in k_en['keys'] if len(k['t']) == 1 and k['t'].islower()]
        check('v814d-1k 영문 자판: 알파벳 키 18~20px 볼드 · 44키(숫자 10·알파벳 26·⇧·⌫·하단) · 넘침 0',
              k_en['layout'] == 'eng' and len(k_en['keys']) == 44 and len(en_letters) == 26
              and all(18 <= k['fs'] <= 20 and k['fw'] >= 700 for k in en_letters)
              and all(not k['bad'] and k['r'] <= 412 for k in k_en['keys']), (len(k_en['keys']), len(en_letters), [(k['t'], k['fs']) for k in en_letters[:5]]))
        pg.click('#gkbClose'); pg.wait_for_timeout(200); clear_inp()
        pg.evaluate("() => window.__talk.toggleChatTrans(false)"); pg.wait_for_timeout(300)

        # ══════════════════════ ④ (steering) 2분할 지도+CCTV HUD 무겹침 ══════════════════════
        pg.evaluate("() => { try { document.querySelectorAll('#bubbles .tr-msg').forEach(e => e.remove()); } catch (e) {} }")
        pg.evaluate("() => window.__talk.handleUserText('지도와 씨시티비 영상 보여줘')")
        pg.wait_for_timeout(3200)
        mp = pg.evaluate("""() => { const q = s => document.querySelector(s); const R = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), h: Math.round(b.height), w: Math.round(b.width) }; };
          const hud = q('#hudSub'), app = q('#appPane'), grid = q('#mmGrid'), tiles = Array.from(document.querySelectorAll('#mmGrid .tr-mm-tile'));
          const route = tiles.find(t => t.getAttribute('data-kind') === 'route'), pin = route ? route.querySelector('.tr-mm-pin') : null;
          return { view: window.__talk.state.view, mode: window.__talk.state.mode, mm: window.__talkMulti, n: tiles.length,
            kinds: tiles.map(t => t.getAttribute('data-kind')), hud: R(hud), hudOn: hud.classList.contains('on'), hudPhase: hud.getAttribute('data-phase'), hudBox: window.__talkHudBox || null,
            tileRects: tiles.map(t => R(t)), routeRect: R(route), pin: R(pin), app: R(app), grid: R(grid),
            last: (q('#bubbles .tr-msg.ai:last-child .tr-bub') || {}).textContent || '', sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v814d-4a “지도와 씨시티비 영상 보여줘” → 멀티 2분할(위 CCTV · 아래 경로 지도) 유지 · HUD 자막 켜짐',
              mp['view'] == 'multi' and mp['mm'] and mp['mm']['layout'] == ['cctv','route'] and mp['kinds'] == ['cctv','route']
              and mp['hudOn'] is True and '지도와 도로 CCTV를 2분할로 열었어요!' in mp['last'] and mp['sw'] <= mp['iw'] + 1, {k: mp[k] for k in ['view','kinds','hudOn','hudPhase','hudBox','sw','iw']})
        check('v814d-4b HUD 띠가 지도·레키 핀을 가리지 않음: HUD 상단 ≥ 경로 지도 타일 하단 − 2px · HUD 상단 > 핀 하단 · HUD 하단 ≤ 앱 화면 하단(바깥 아래 경계)',
              mp['hud'] and mp['routeRect'] and mp['pin'] and mp['hud']['t'] >= mp['routeRect']['b'] - 2 and mp['hud']['t'] > mp['pin']['b']
              and mp['hud']['b'] <= mp['app']['b'] + 1 and mp['hudBox'] and mp['hudBox'].get('lay') == 'multi-below', (mp['hud'], mp['routeRect'], mp['pin'], mp['app'], mp['hudBox']))
        pg.wait_for_timeout(200); pg.screenshot(path=S05)
        check('v814d 캡처 05 저장: 05_지도CCTV_2분할_HUD무겹침_412x900.png', os.path.getsize(S05) > 15000, os.path.getsize(S05) if os.path.exists(S05) else 0)
        pg.evaluate("() => { try { window.__talk.hudHide(); } catch (e) {} }")

        # ══════════════════════ ③ 유튜브 우측 얇은 세로 볼륨 막대만 + (steering) HUD 영상 바깥 아래 ══════════════════════
        pg.evaluate("() => window.__talk.openView('youtube', { raw: '' })")
        pg.wait_for_timeout(500)
        pg.evaluate("""() => { var bs = document.querySelectorAll('#ytEmptyChips .tr-yt-chip'); for (var i = 0; i < bs.length; i++) if (bs[i].textContent.trim() === '트로트') { bs[i].click(); return true; } return false; }""")
        ok_yt = wait_for(pg, "() => { var f = document.querySelector('#ytFrame'); return !!(f && f.getAttribute('data-vid') && document.querySelectorAll('#ytList .tr-yt-item').length >= 12); }", 9000)
        pg.wait_for_timeout(700)
        pg.evaluate("() => { window.__talk.state.muted = false; window.__talk.setVol(0.8); }")
        pg.wait_for_timeout(350)
        mb = pg.evaluate("""() => { const q = s => document.querySelector(s); const cs = (e, p) => e ? getComputedStyle(e, p || null) : null; const R = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) }; };
          const bar = q('#musicBar'), g = q('#musicBarGauge'), gf = q('#musicBarFill'), gk = q('#musicBarKnob'), vol = q('#musicBarVol'), app = q('#appPane');
          return { hidden: bar.hidden, rect: R(bar), right: Math.round(bar.getBoundingClientRect().right), w: Math.round(bar.getBoundingClientRect().width), appR: R(app),
            btns: Array.from(bar.querySelectorAll('button')).map(b => b.id), gauge: R(g), gH: Math.round(g.getBoundingClientRect().height), gW: Math.round(g.getBoundingClientRect().width),
            fill: R(gf), fillW: Math.round(gf.getBoundingClientRect().width), fillBg: cs(gf).backgroundImage, fillSh: cs(gf).boxShadow, fillH: gf.style.height,
            knob: R(gk), touch: cs(g).touchAction, op: parseFloat(cs(bar).opacity), bf: cs(bar).backdropFilter || cs(bar).webkitBackdropFilter || 'none', barBg: cs(bar).backgroundColor,
            note: !!q('#musicBarNote'), toggle: !!q('#musicBarToggle'), close: !!q('#musicBarClose'), aria: bar.getAttribute('aria-label'),
            volFs: vol ? parseFloat(cs(vol).fontSize) : 0, gAria: g.getAttribute('aria-valuenow'), st: window.__talkVolState, sv: window.__talk.state.vol }; }""")
        check('v814d-3a 유튜브 재생 → 우측 벽(right=412) 슬림 볼륨 막대: 폭 16~18px · 터치 영역 16~18px · 긴 세로 게이지(높이 ≥ 100px) · 4px 시안 채움 · blur 0 · 평소 반투명(opacity<1)',
              ok_yt is True and mb['hidden'] is False and mb['right'] == 412 and 16 <= mb['w'] <= 18
              and 16 <= mb['gW'] <= 18 and mb['gH'] >= 100 and 3 <= mb['fillW'] <= 5
              and 'gradient' in (mb['fillBg'] or '') and '56, 189, 248' in (mb['fillSh'] or '') and mb['touch'] == 'none'
              and mb['op'] < 0.95 and mb['bf'] == 'none' and abs(mb['fill']['h'] - mb['gH'] * 0.8) <= 8, {k: mb[k] for k in ['hidden','right','w','gauge','gW','gH','fillW','fillBg','fillSh','op','bf','touch','st']})
        check('v814d-3b [⏸ 정지]·[✕ 삭제]·[🎵 음표] 버튼 전부 제거: #musicBarNote/#musicBarToggle/#musicBarClose 없음 · 남은 버튼은 작은 음소거(🔊) 하나뿐',
              mb['note'] is False and mb['toggle'] is False and mb['close'] is False and mb['btns'] == ['musicBarVol'] and mb['volFs'] <= 11, mb['btns'])
        # 위아래 드래그: 25% → 78% · 터치 시 선명(opacity 1 · .is-drag)
        gx = mb['gauge']['l'] + mb['gauge']['w'] // 2; gt, gb = mb['gauge']['t'], mb['gauge']['b']
        pg.mouse.move(gx, gb - int((gb - gt) * 0.25)); pg.mouse.down(); pg.wait_for_timeout(280)
        d1 = pg.evaluate("() => ({ sv: window.__talk.state.vol, drag: document.getElementById('musicBarGauge').classList.contains('is-drag'), op: parseFloat(getComputedStyle(document.getElementById('musicBar')).opacity), touch: document.getElementById('musicBar').classList.contains('is-touch') })")
        pg.mouse.move(gx, gb - int((gb - gt) * 0.78), steps=6); pg.wait_for_timeout(160)
        d2 = pg.evaluate("() => { const g = document.getElementById('musicBarGauge'), gf = document.getElementById('musicBarFill'); return { sv: window.__talk.state.vol, st: window.__talkVolState, aria: g.getAttribute('aria-valuenow'), fillH: Math.round(gf.getBoundingClientRect().height), gH: Math.round(g.getBoundingClientRect().height), drags: window.__talkMusicGaugeDrags || 0 }; }")
        pg.mouse.up(); pg.mouse.move(60, 560); pg.wait_for_timeout(360)
        d3 = pg.evaluate("() => ({ drag: document.getElementById('musicBarGauge').classList.contains('is-drag'), op: parseFloat(getComputedStyle(document.getElementById('musicBar')).opacity) })")
        check('v814d-3c 게이지 위아래 드래그 실시간 0~100% + 터치 시 선명: 아래 25% → 위 78% (볼륨 0.25→~0.78 · 채움 높이·aria 1:1) · 누르는 동안 .is-drag·opacity 1 → 놓으면 반투명 복귀',
              0.18 <= d1['sv'] <= 0.32 and d1['drag'] is True and d1['op'] >= 0.99 and d1['touch'] is True
              and 0.70 <= d2['sv'] <= 0.86 and abs(d2['fillH'] - d2['gH'] * d2['sv']) <= 8 and abs(int(d2['aria']) - round(d2['sv'] * 100)) <= 3 and d2['drags'] >= 1
              and d3['drag'] is False and d3['op'] < 0.95, (d1, d2, d3))
        # (steering) 유튜브 HUD — 영상 바깥 아래(가사 무겹침)
        pg.click('#textInput'); pg.fill('#textInput', '유튜브로 이선희 소녀의 기도 틀어줘'); pg.wait_for_timeout(450)
        hudY = pg.evaluate("""() => { const q = s => document.querySelector(s); const R = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height) }; };
          const h = q('#hudSub'), wrap = q('#ytPlayerWrap'), frame = q('#ytFrame'), list = q('#ytList'), views = q('#appViews');
          return { on: h.classList.contains('on'), phase: h.getAttribute('data-phase'), hud: R(h), wrap: R(wrap), frame: R(frame), list: R(list), views: R(views), box: window.__talkHudBox || null, tx: q('#hudUTx').textContent }; }""")
        check('v814d-4c (steering) 유튜브 재생 중 HUD 자막이 영상 «바깥» 아래 경계: HUD 상단 ≥ 영상 프레임 하단(가사 영역 침범 0) · HUD 하단 ≤ 뷰 하단 · lay=yt-below',
              hudY['on'] is True and hudY['phase'] == 'user' and hudY['hud'] and hudY['frame']
              and hudY['hud']['t'] >= hudY['frame']['b'] and hudY['hud']['t'] >= hudY['wrap']['b']
              and hudY['hud']['b'] <= hudY['views']['b'] + 1 and hudY['box'] and hudY['box'].get('lay') == 'yt-below' and '소녀의 기도' in hudY['tx'], hudY)
        pg.wait_for_timeout(200); pg.screenshot(path=S06)
        check('v814d 캡처 06 저장: 06_유튜브_HUD_영상바깥아래_가사무겹침_412x900.png', os.path.getsize(S06) > 15000, os.path.getsize(S06) if os.path.exists(S06) else 0)
        pg.wait_for_timeout(200); pg.screenshot(path=S04)
        check('v814d 캡처 04 저장: 04_유튜브_우측_얇은세로볼륨막대만_412x900.png', os.path.getsize(S04) > 15000, os.path.getsize(S04) if os.path.exists(S04) else 0)
        pg.evaluate("() => { try { document.querySelector('#textInput').blur(); window.__talk.hudHide(); } catch (e) {} }")
        pg.wait_for_timeout(250)

        # ══════════════════════ ② 4+1 CCTV 하단 바 5버튼 ══════════════════════
        pg.evaluate("() => window.__talk.handleUserText('CCTV 보여줘')")
        ok_cctv = wait_for(pg, "() => { const sh = document.querySelector('#cctv-sheet'); const api = window.__rkCctv813api; return !!(sh && !sh.hidden && api && api.stats().open); }", 12000)
        pg.wait_for_timeout(1300)
        pg.evaluate("() => { try { if (typeof window.rkRoomSet === 'function') window.rkRoomSet(true); } catch (e) {} }")
        pg.wait_for_timeout(900)
        nav = pg.evaluate("() => window.__rkCctv813api ? window.__rkCctv813api.bottomNav() : null")
        row = nav and all(abs(b['rect']['t'] - nav['buttons'][0]['rect']['t']) <= 8 for b in nav['buttons'])
        noov = nav and all(nav['buttons'][i]['rect']['r'] <= nav['buttons'][i+1]['rect']['l'] + 1 for i in range(4))
        check('v814d-2a 4+1 CCTV 하단 바 1줄 5버튼 [4채널 · ＋화면 · 채팅 · 홈 · 뒤로] · 화면 안(0~412) · 버튼 겹침 0 · 가로 넘침 0 · 아이콘 34~46px',
              ok_cctv is True and nav and nav['hidden'] is False and nav['count'] == 5 and nav['labels'] == ['4채널','＋화면','채팅','홈','뒤로']
              and row and noov and nav['buttons'][0]['rect']['l'] >= 0 and nav['buttons'][-1]['rect']['r'] <= 412
              and nav['rect']['r'] <= 412 and nav['sw'] <= nav['vw'] + 1
              and all(34 <= b['ic']['w'] <= 46 for b in nav['buttons']), nav)
        pg.screenshot(path=S03)
        check('v814d 캡처 03 저장: 03_4+1CCTV_하단5버튼_채팅추가_412x900.png', os.path.getsize(S03) > 15000, os.path.getsize(S03) if os.path.exists(S03) else 0)
        # ＋화면 → 4→6칸
        pg.click('#cnvb-add', force=True); pg.wait_for_timeout(900)
        add6 = pg.evaluate("() => ({ room: window.rkRoomState ? window.rkRoomState() : null, cells: document.querySelectorAll('#cctv-room .rkc-rt').length, last: window.__rk814dNav || null, sw: document.documentElement.scrollWidth, iw: innerWidth })")
        check('v814d-2b [＋화면] → 화면 추가(4→6칸 · #cctv-room 칸 6개 · __rk814dNav ok) · 가로 넘침 0',
              add6['room'] and add6['room']['count'] == 6 and add6['cells'] == 6 and add6['last'] and add6['last']['key'] == 'add' and add6['last']['ok'] is True and add6['sw'] <= add6['iw'] + 1, add6)
        # 채팅 → CCTV 접고 채팅 입력칸 포커스
        pg.click('#cnvb-chat', force=True); pg.wait_for_timeout(900)
        chatr = pg.evaluate("""() => { const q = s => document.querySelector(s); const sh = q('#cctv-sheet'), inp = q('#textInput');
          return { sheetHidden: sh ? sh.hidden : null, activeId: document.activeElement ? document.activeElement.id : '', activeIsInput: document.activeElement === inp,
            focus: window.__rk814dChatFocus || null, last: window.__rk814dNav || null, inputVisible: inp ? inp.offsetParent !== null : false, sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v814d-2c [채팅] → CCTV 창 접고 바로 레키 채팅 입력칸(#textInput)으로 이동·포커스(활성 요소 = #textInput)',
              chatr['sheetHidden'] is True and chatr['activeIsInput'] is True and chatr['activeId'] == 'textInput' and chatr['inputVisible'] is True
              and chatr['focus'] and chatr['focus'].get('active') is True and chatr['last'] and chatr['last']['key'] == 'chat' and chatr['sw'] <= chatr['iw'] + 1, chatr)

        check('v814d-9 pageerror 0 (412 시나리오)', len([e for e in errs if e.startswith('A412')]) == 0, [e for e in errs if e.startswith('A412')][:4])
        ctx.close()

        # ══════════════════════ B. 360×780 ══════════════════════
        ctx3 = new_ctx(br, 360, 780)
        pg3 = ctx3.new_page()
        pg3.on('pageerror', lambda e: errs.append('C360:' + str(e)[:240]))
        goto(pg3); pg3.wait_for_timeout(2300)
        pg3.evaluate("() => window.__talk.toggleChatTrans(true)"); pg3.wait_for_timeout(420)
        pg3.evaluate("() => { try { document.querySelectorAll('#bubbles .tr-msg').forEach(e => e.remove()); } catch (e) {} }")
        pg3.click('#textInput'); pg3.wait_for_timeout(450)
        kb360 = {}
        for lay in ['cheonji','dubeol','num','sym','eng']:
            if lay != 'cheonji':
                pg3.click('#glassKb .tr-gkb-tab[data-gkbl="%s"]' % lay, force=True); pg3.wait_for_timeout(250)
            ki = kb_info(pg3)
            kb360[lay] = ki
            bad = [k for k in ki['keys'] if k['bad'] or k['r'] > 360 or k['b'] > 780]
            print('   360', lay, 'keys', len(ki['keys']), 'kbH', ki['kb']['h'], 'bad', len(bad), 'space', (ki['space'] or {}).get('icRect'), flush=True)
        ok360 = all(kb360[l].get('layout') == l and not kb360[l].get('missing') and kb360[l]['sw'] <= 361
                    and all(not k['bad'] and k['r'] <= 360 and k['b'] <= 780 for k in kb360[l]['keys'])
                    and 200 <= kb360[l]['kb']['h'] <= 330 for l in kb360)
        sp360 = kb360['cheonji']['space']
        check('v814d-360a 360×780 유리 자판 5종: 화면 안 꽉 참 · 키 글씨/우측/하단 넘침 0 · 높이 200~330 · 띄어쓰기 ⎵ 잘림 0',
              ok360 and sp360 and sp360['tx'] == '띄어쓰기' and sp360['ic'] == '⎵' and sp360['icRect']['w'] >= 18 and sp360['clipped'] is False, {l: (kb360[l]['kb']['h'], kb360[l]['sw']) for l in kb360})
        pg3.click('#gkbClose'); pg3.wait_for_timeout(200)
        pg3.evaluate("() => window.__talk.toggleChatTrans(false)"); pg3.wait_for_timeout(250)

        # 360 멀티 2분할 HUD 무겹침
        pg3.evaluate("() => window.__talk.handleUserText('지도와 씨시티비 영상 보여줘')"); pg3.wait_for_timeout(3200)
        mp360 = pg3.evaluate("""() => { const q = s => document.querySelector(s); const R = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), h: Math.round(b.height) }; };
          const hud = q('#hudSub'), app = q('#appPane'), tiles = Array.from(document.querySelectorAll('#mmGrid .tr-mm-tile'));
          const route = tiles.find(t => t.getAttribute('data-kind') === 'route'), pin = route ? route.querySelector('.tr-mm-pin') : null;
          return { view: window.__talk.state.view, hud: R(hud), hudOn: hud.classList.contains('on'), route: R(route), pin: R(pin), app: R(app), box: window.__talkHudBox || null, sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v814d-360b 360×780 2분할 HUD: 지도 타일 하단 − 2px 이상 아래 · 레키 핀 무겹침 · 앱 화면 안 · 가로 넘침 0',
              mp360['view'] == 'multi' and mp360['hudOn'] is True and mp360['hud']['t'] >= mp360['route']['b'] - 2 and mp360['hud']['t'] > mp360['pin']['b']
              and mp360['hud']['b'] <= mp360['app']['b'] + 1 and mp360['sw'] <= mp360['iw'] + 1, mp360)
        pg3.evaluate("() => { try { window.__talk.hudHide(); } catch (e) {} }")

        # 360 유튜브 HUD 바깥 아래
        pg3.evaluate("() => window.__talk.openView('youtube', { raw: '' })"); pg3.wait_for_timeout(500)
        pg3.evaluate("""() => { var bs = document.querySelectorAll('#ytEmptyChips .tr-yt-chip'); for (var i = 0; i < bs.length; i++) if (bs[i].textContent.trim() === '트로트') { bs[i].click(); return true; } return false; }""")
        ok_yt3 = wait_for(pg3, "() => { var f = document.querySelector('#ytFrame'); return !!(f && f.getAttribute('data-vid') && document.querySelectorAll('#ytList .tr-yt-item').length >= 12); }", 9000)
        pg3.wait_for_timeout(600)
        pg3.click('#textInput'); pg3.fill('#textInput', '이선희 소녀의 기도'); pg3.wait_for_timeout(450)
        yh360 = pg3.evaluate("""() => { const q = s => document.querySelector(s); const R = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height) }; };
          const h = q('#hudSub'), wrap = q('#ytPlayerWrap'), frame = q('#ytFrame'), views = q('#appViews'); return { on: h.classList.contains('on'), hud: R(h), wrap: R(wrap), frame: R(frame), views: R(views), box: window.__talkHudBox || null }; }""")
        check('v814d-360c 360×780 유튜브 HUD: 영상 프레임 하단 이상(가사 무겹침) · 뷰 하단 안 · lay=yt-below',
              ok_yt3 is True and yh360['on'] is True and yh360['hud']['t'] >= yh360['frame']['b'] and yh360['hud']['t'] >= yh360['wrap']['b']
              and yh360['hud']['b'] <= yh360['views']['b'] + 1 and yh360['box'] and yh360['box'].get('lay') == 'yt-below', yh360)
        pg3.evaluate("() => { try { document.querySelector('#textInput').blur(); window.__talk.hudHide(); } catch (e) {} }")
        pg3.wait_for_timeout(250)

        # 360 4+1 CCTV 하단 5버튼
        pg3.evaluate("() => window.__talk.handleUserText('CCTV 보여줘')")
        ok_c360 = wait_for(pg3, "() => { const sh = document.querySelector('#cctv-sheet'); const api = window.__rkCctv813api; return !!(sh && !sh.hidden && api && api.stats().open); }", 12000)
        pg3.wait_for_timeout(1200)
        nav360 = pg3.evaluate("() => window.__rkCctv813api ? window.__rkCctv813api.bottomNav() : null")
        row3 = nav360 and all(abs(b['rect']['t'] - nav360['buttons'][0]['rect']['t']) <= 8 for b in nav360['buttons'])
        noov3 = nav360 and all(nav360['buttons'][i]['rect']['r'] <= nav360['buttons'][i+1]['rect']['l'] + 1 for i in range(4))
        check('v814d-360d 360×780 4+1 CCTV 하단 바 1줄 5버튼 [4채널·＋화면·채팅·홈·뒤로] · 화면 안(0~360) · 겹침 0 · 가로 넘침 0',
              ok_c360 is True and nav360 and nav360['count'] == 5 and nav360['labels'] == ['4채널','＋화면','채팅','홈','뒤로']
              and row3 and noov3 and nav360['buttons'][0]['rect']['l'] >= 0 and nav360['buttons'][-1]['rect']['r'] <= 360
              and nav360['sw'] <= nav360['vw'] + 1, nav360)
        pg3.click('#cnvb-add', force=True); pg3.wait_for_timeout(800)
        add360 = pg3.evaluate("() => ({ room: window.rkRoomState ? window.rkRoomState() : null, cells: document.querySelectorAll('#cctv-room .rkc-rt').length })")
        check('v814d-360e 360×780 [＋화면] → 6칸 화면 추가', add360['room'] and add360['room']['count'] == 6 and add360['cells'] == 6, add360)
        pg3.click('#cnvb-chat', force=True); pg3.wait_for_timeout(900)
        chat360 = pg3.evaluate("() => ({ sheetHidden: document.querySelector('#cctv-sheet').hidden, activeId: document.activeElement ? document.activeElement.id : '', focus: window.__rk814dChatFocus || null })")
        check('v814d-360f 360×780 [채팅] → CCTV 접고 채팅 입력칸 포커스', chat360['sheetHidden'] is True and chat360['activeId'] == 'textInput' and chat360['focus'] and chat360['focus'].get('active') is True, chat360)
        check('v814d-9b pageerror 0 (360 시나리오)', len([e for e in errs if e.startswith('C360')]) == 0, [e for e in errs if e.startswith('C360')][:4])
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
            files = ['talk.html', 'assets/talk-mode.css', 'assets/talk-mode.js', 'sw.js', 'assets/rk-cctv-v813.css', 'assets/rk-cctv-v813.js',
                     'assets/boot/h/cctv-sheet.html', 'assets/rk-talk-cam-v803.css', 'assets/rk-talk-cam-v803.js', 'assets/rk-room-v773.js',
                     'assets/boot/m73327.js', 'assets/boot/m56854.js', 'index.html', 'assets/rekki-avatar-blue-v802s4.webp']
            hres = {}
            for fp in files:
                try:
                    hres[fp] = (sha('https://rekka24h.kr/rekka-24h/' + fp) == sha_local(fp))
                except Exception as ex:
                    hres[fp] = 'err:' + str(ex)[:50]
            check('v814d-9c LIVE CDN sha256 100% 일치(로컬 = 실서버): talk.html · talk-mode.css/js · sw.js · rk-cctv-v813.css/js · cctv-sheet.html · rk-talk-cam-v803 · rk-room-v773 · m73327 · m56854 · index.html',
                  all(x is True for x in hres.values()), hres)

        print('FAILS(%d): %s' % (len(fails), fails), flush=True)
        br.close()
        if httpd:
            httpd.shutdown()

if __name__ == '__main__':
    main()
