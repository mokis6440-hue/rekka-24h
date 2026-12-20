# -*- coding: utf-8 -*-
"""v813d 검증 —
  ① 형광 불빛 1규칙 통일: 상단 큰제목 바 활성 탭(내 모음·도로 CCTV·경로 지도·표준 요금표 등) ·
     표준 요금표(docset) 3탭 활성 · 1 견인/2 구난·실비 활성 · 체크된 하체작업/특수용도형/회차비 ·
     선택된 1~5구간 헤더 · 선택 금액 셀 — CCTV «실시간/4+1» 선택 상태와 같은 하늘/시안 형광 글로우
     (box-shadow glow + crisp border · backdrop-filter none 발열 0)
  ② 거리 줄 «[−] [km] [+] |» 얇은 세로 막대(ds-kmdiv) 제거
  ③ 경로·지도 빨간 기본 핀 → 동그란 파란 «레키 핀»(흰 테두리·원형·깔끔한 그림자) 통일
     — 경로 지도(출발·도착·내 위치) + 멀티 모니터 T자/2×2/위·아래 경로·지도 타일(📍 이모지 0)
  ④ (steering) 4+1 / 1창 CCTV 하단 컨트롤·‹ › 화살표 가독성: rgba(8,18,36,.58) 짙은 반투명 유리
     + border 1px rgba(255,255,255,.45) + 선명한 흰 아이콘(.95) · 녹화 ● 도트 색 유지 · blur 0
  ⑤ (steering) 자동 말림 미니 바 + HUD 자막 겹침 0: HUD 가 미니 바 바로 아래(bottom+6px)
     · 미니 바 제목 «멀티 모니터»(실제 화면 이름)
  ⑥ (점검) 뒤로가기 LIFO: 멀티 모니터(T자) · CCTV(1창/4+1) · 유튜브 · 투명 모드 ON —
     history.back()/popstate 로 1겹씩 역순 닫힘 · 홈에서 앱 밖 튕김 0
  사용: python3 verify_v813d.py          (로컬)
        LIVE=1 python3 verify_v813d.py   (실서버 + CDN sha256 + 캡처)
"""
import os, sys, re, time, json, hashlib, threading, functools, urllib.request, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v813d'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8888
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=813d&dev=4984&now=1'
LOCAL_URL = 'http://127.0.0.1:%d/talk.html?v=813d&dev=4984&now=1' % PORT

SHOT1 = SHOTS + '/01_표준요금표_형광불빛_거리선정리_412x900.png'
SHOT2 = SHOTS + '/02_멀티T자_경로지도_레키핀_412x900.png'
SHOT3 = SHOTS + '/03_상단큰제목_형광불빛통일_412x900.png'
SHOT4 = SHOTS + '/04_CCTV_1창_버튼가독성_412x900.png'
SHOT5 = SHOTS + '/05_말림미니바_HUD_버튼무겹침_412x900.png'
SHOT6 = SHOTS + '/06_360_표준요금표_형광불빛_거리선정리_360x780.png'

MP4 = open(os.path.join(ROOT, 'assets/rekki-daily-motion.mp4'), 'rb').read()
CCTV = [{'name': '순산터널', 'kind': 'mp4', 'stream': 'https://cctv.mock.local/cam%d.mp4' % i, 'road': '수원-안산', 'lat': 37.3345, 'lng': 126.8636, 'distKm': 0.4 + i} for i in range(4)]
OSRM = {'routes': [{'distance': 42000, 'duration': 2400, 'geometry': {'coordinates': [[126.95, 37.20], [127.02, 37.10], [127.11, 36.99]]}}]}

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:700]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)

def wait_for(pg, js, timeout_ms=8000, step=120):
    t0 = time.time()
    while (time.time() - t0) * 1000 < timeout_ms:
        try:
            if pg.evaluate(js):
                return True
        except Exception:
            pass
        pg.wait_for_timeout(step)
    return False

def has_cyan_glow(s):
    s = s or ''
    return '56, 189, 248' in s and '125, 211, 252' in s

def main():
    httpd = None
    if not LIVE:
        httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base_url = LIVE_URL if LIVE else LOCAL_URL
    print('URL', base_url, 'LIVE' if LIVE else 'LOCAL', flush=True)

    st = {'sttText': '안녕 반갑습니다'}
    def h(route):
        u = route.request.url
        if '/api/cctv-map' in u or '/api/cctv' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': CCTV}, ensure_ascii=False)); return
        if 'cctv.mock.local' in u:
            route.fulfill(status=200, content_type='video/mp4', body=MP4); return
        if 'router.project-osrm.org' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps(OSRM)); return
        if 'nominatim.openstreetmap.org' in u:
            q = urllib.parse.unquote(u)
            if '천안' in q:
                route.fulfill(status=200, content_type='application/json', body=json.dumps([{'lat': '36.99', 'lon': '127.11', 'display_name': '천안IC'}]))
            else:
                route.fulfill(status=200, content_type='application/json', body=json.dumps([{'lat': '37.20', 'lon': '126.95', 'display_name': '매송IC'}]))
            return
        base.make_routes(st)(route)

    def new_ctx(br, w, h_):
        ctx = br.new_context(viewport={'width': w, 'height': h_}, device_scale_factor=2, is_mobile=True, has_touch=True,
                             permissions=['camera', 'microphone', 'geolocation'],
                             geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                             timezone_id='Asia/Seoul', accept_downloads=True,
                             user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        for pat in ['https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**',
                    'https://www.youtube.com/**', 'https://www.youtube-nocookie.com/**', 'https://i.ytimg.com/**', 'https://ytimg.com/**',
                    'https://api.open-meteo.com/**', 'https://cctv.mock.local/**', 'https://tile.openstreetmap.org/**']:
            ctx.route(pat, h)
        try:
            ctx.route('**/index.html?app=1*', lambda r: r.fulfill(status=200, content_type='text/html', body='<!doctype html><meta charset=utf-8><body>mock-app</body>'))
        except Exception:
            pass
        ctx.route('https://router.project-osrm.org/**', h)
        ctx.route('https://nominatim.openstreetmap.org/**', h)
        ctx.add_init_script(base.INIT_JS)
        return ctx

    def goto(pg):
        pg.goto(base_url + '&t=%d' % int(time.time()), wait_until='domcontentloaded', timeout=60000)

    def back(pg, wait=650):
        pg.evaluate("() => history.back()")
        pg.wait_for_timeout(wait)

    def nav(pg):
        return pg.evaluate("""() => ({ view: window.__talk.state.view, depth: window.__talkNavDepth, path: window.__talkNavPath,
          ext: window.__talk.extState ? window.__talk.extState() : null, alive: !!window.__talk,
          sheetHidden: (document.querySelector('#cctv-sheet') || {}).hidden, trans: document.querySelector('#talkRoot').getAttribute('data-chat-trans') })""")

    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                 '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        errs = []

        # ══════════════════════ A. 412×900 ══════════════════════
        ctx = new_ctx(br, 412, 900)
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('A412:' + str(e)[:240]))
        goto(pg)
        pg.wait_for_timeout(2300)

        v0 = pg.evaluate("""async () => { const js = (document.querySelector('script[src*="talk-mode.js"]') || {}).src || '';
          const css = (document.querySelector('link[href*="talk-mode.css"]') || {}).href || '';
          let sw = ''; try { sw = await (await fetch('sw.js?t=' + Date.now())).text(); } catch (e) {}
          const V = (sw.match(/var CACHE = 'rekka-24h-(v\d+[a-z0-9]*)'/) || [])[1] || '';
          return { js, css, ver: V, cache: sw.includes("var CACHE = 'rekka-24h-v814'"),
            core: sw.includes("'./talk.html?v=814'") && sw.includes("'./assets/talk-mode.css?v=814'") && sw.includes("'./assets/talk-mode.js?v=814'")
              && sw.includes("'./assets/rk-cctv-v813.css?v=814'")
              && sw.includes("'./assets/rk-karaoke-v730.js?v=813c'") && sw.includes("'./assets/rk-kara-v796.js?v=813c'") && sw.includes("'./assets/yt-official-v622.js?v=813c'"),
            note: sw.indexOf('v813d — ') >= 0 }; }""")
        check('v813d-0a 버전 태그(v814 판올림): talk.html?v=814 · talk-mode.css/js?v=814 · rk-cctv-v813.css?v=814 · sw.js CACHE rekka-24h-v814 + CORE + 주석',
              'talk-mode.js?v=814' in v0['js'] and 'talk-mode.css?v=814' in v0['css'] and v0['cache'] and v0['core'] and v0['note'], v0)

        # ── ① 표준 요금표(docset) 형광 불빛 + ② 거리 세로 막대 정리 ──
        pg.evaluate("() => window.__talk.openView('fee', { raw: '' })")
        pg.wait_for_timeout(900)
        pg.evaluate("() => { try { document.querySelector('#dsBodyBtn').click(); } catch (e) {} }")
        pg.wait_for_timeout(250)
        pg.evaluate("""() => { const inp = document.querySelector('#dsKm'); if (inp) { inp.value = '35'; inp.dispatchEvent(new Event('input', {bubbles:true})); inp.dispatchEvent(new Event('change', {bubbles:true})); } }""")
        pg.wait_for_timeout(450)
        f0 = pg.evaluate("""() => { const q = s => document.querySelector(s); const cs = e => e ? getComputedStyle(e) : null;
          const chip = q('.tr-chip.on'); const fav = q('.tr-favbtn'); const tab = q('.ds-tab.on'); const tabs = q('#dsWrap .ds-tabs'); const ft = q('.ds-feetab.on');
          const kc = q('.ds-kmchip.is-on'); const sh = q('#dsTowTbl thead th.ds-segh.is-sel'); const cell = q('#dsTowTbl td.ds-cell.is-sel');
          const plus = q('#dsKmPlus'); const amt = q('#dsKmAmt'); const bar = q('.ds-kmbar');
          const pr = plus ? plus.getBoundingClientRect() : null, ar = amt ? amt.getBoundingClientRect() : null, br2 = bar ? bar.getBoundingClientRect() : null;
          return {
            chip: chip ? { txt: chip.textContent.trim(), bs: cs(chip).boxShadow, bc: cs(chip).borderColor, bf: cs(chip).backdropFilter || cs(chip).webkitBackdropFilter } : null,
            fav: fav ? { bs: cs(fav).boxShadow, bc: cs(fav).borderColor } : null,
            tab: tab ? { txt: tab.textContent.trim(), bs: cs(tab).boxShadow, bg: cs(tab).backgroundImage.slice(0, 90) } : null,
            tabs: tabs ? { bs: cs(tabs).boxShadow, bc: cs(tabs).borderColor } : null,
            feetab: ft ? { txt: ft.textContent.trim(), bs: cs(ft).boxShadow, bc: cs(ft).borderColor, bf: cs(ft).backdropFilter } : null,
            kmchip: kc ? { txt: kc.textContent.trim(), bs: cs(kc).boxShadow, bc: cs(kc).borderColor } : null,
            segh: sh ? { bs: cs(sh).boxShadow, bg: cs(sh).backgroundImage.slice(0, 90) } : null,
            cell: cell ? { bs: cs(cell).boxShadow, bg: cs(cell).backgroundImage.slice(0, 90), txt: cell.textContent.trim() } : null,
            kmdiv: document.querySelectorAll('.ds-kmdiv').length,
            plusNext: plus ? (plus.nextElementSibling ? (plus.nextElementSibling.id || plus.nextElementSibling.className) : null) : null,
            plusR: pr ? Math.round(pr.right) : null, amtL: ar ? Math.round(ar.left) : null, amtR: ar ? Math.round(ar.right) : null, barR: br2 ? Math.round(br2.right) : null,
            amtTxt: amt ? amt.textContent : null,
            sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v813d-1a 상단 큰제목 바 활성 탭(표준 요금표 .tr-chip.on): 하늘/시안 형광 글로우(box-shadow 56,189,248 + 125,211,252) + crisp 시안 테두리 · blur 0',
              f0['chip'] and f0['chip']['txt'] == '표준 요금표' and has_cyan_glow(f0['chip']['bs']) and '56, 189, 248' in (f0['chip']['bc'] or '') and (f0['chip']['bf'] in (None, 'none')), f0['chip'])
        check('v813d-1b [★ 내 모음] 도 같은 불빛 규칙(골드 글로우 + 선명한 테두리)',
              f0['fav'] and f0['fav']['bs'] != 'none' and '250, 204, 21' in f0['fav']['bs'] and ('253, 224, 71' in (f0['fav']['bc'] or '') or '250, 204, 21' in (f0['fav']['bc'] or '')), f0['fav'])
        check('v813d-1c 표준 요금표 3탭 활성(요금표 .ds-tab.on): 형광 글로우(inset 시안 ring + 56,189,248 글로우) · .ds-tabs 컨테이너도 시안 테두리·글로우',
              f0['tab'] and f0['tab']['txt'] == '요금표' and has_cyan_glow(f0['tab']['bs']) and f0['tabs'] and has_cyan_glow(f0['tabs']['bs']) and '56, 189, 248' in (f0['tabs']['bc'] or ''), (f0['tab'], f0['tabs']))
        check('v813d-1d 1 견인 / 2 구난·실비 활성 버튼(.ds-feetab.on): 형광 글로우 + 시안 테두리 · blur 0',
              f0['feetab'] and f0['feetab']['txt'] == '1 견인' and has_cyan_glow(f0['feetab']['bs']) and '56, 189, 248' in (f0['feetab']['bc'] or '') and f0['feetab']['bf'] == 'none', f0['feetab'])
        check('v813d-1e 체크된 하체작업(.ds-kmchip.is-on): 형광 글로우 + 시안 테두리',
              f0['kmchip'] and '하체작업' in f0['kmchip']['txt'] and has_cyan_glow(f0['kmchip']['bs']) and '56, 189, 248' in (f0['kmchip']['bc'] or ''), f0['kmchip'])
        check('v813d-1f 선택된 1~5구간 헤더(.ds-segh.is-sel): 형광 글로우(시안 ring + 56,189,248) · 선택 금액 셀(.ds-cell.is-sel): 형광 글로우 + 130,900원',
              f0['segh'] and has_cyan_glow(f0['segh']['bs']) and f0['cell'] and has_cyan_glow(f0['cell']['bs']) and '130,900' in (f0['cell']['txt'] or ''), (f0['segh'], f0['cell']))
        check('v813d-2 거리 줄 세로 막대 | 제거: .ds-kmdiv 0개 · [+] 바로 다음 형제가 금액(#dsKmAmt) · 금액이 거리 박스 오른쪽 안에(amtR ≤ 박스 끝) · 금액 표시 · 가로 넘침 0',
              f0['kmdiv'] == 0 and f0['plusNext'] == 'dsKmAmt' and f0['amtR'] <= f0['barR'] + 1 and f0['amtL'] >= f0['plusR'] and (f0['amtTxt'] or '').endswith('원') and f0['sw'] <= f0['iw'] + 1, f0)
        pg.screenshot(path=SHOT1)
        check('v813d 캡처 01 저장: 01_표준요금표_형광불빛_거리선정리_412x900.png', os.path.getsize(SHOT1) > 15000, os.path.getsize(SHOT1))

        # 체크된 특수용도형 / 회차비 + 2 구난·실비 탭도 같은 불빛인지
        pg.evaluate("""() => { try { document.querySelector('#dsSpecialBtn').click(); } catch (e) {} try { document.querySelector('#dsTurnBtn').click(); } catch (e) {} }""")
        pg.wait_for_timeout(400)
        f1 = pg.evaluate("""() => { const ks = Array.from(document.querySelectorAll('.ds-kmchip.is-on')).map(e => ({ t: e.textContent.trim(), bs: getComputedStyle(e).boxShadow }));
          const ft2 = document.querySelector('#dsFeeTab2'); if (ft2) ft2.click();
          return { on: ks, f2: ft2 ? { cls: ft2.className, bs: getComputedStyle(ft2).boxShadow } : null }; }""")
        pg.wait_for_timeout(300)
        f2 = pg.evaluate("""() => { const ft2 = document.querySelector('#dsFeeTab2'); const ft1 = document.querySelector('#dsFeeTab1');
          const r = { f2on: ft2.classList.contains('on'), f2bs: getComputedStyle(ft2).boxShadow }; ft1.click(); r.f1bs = getComputedStyle(ft1).boxShadow; return r; }""")
        check('v813d-1g 체크된 특수용도형·회차비(.ds-kmchip.is-on 3개) 모두 형광 글로우 · 2 구난·실비 활성 탭도 같은 시안 글로우 · 다시 1 견인 복귀',
              len(f1['on']) == 3 and all(has_cyan_glow(x['bs']) for x in f1['on']) and any('특수용도형' in x['t'] for x in f1['on']) and any('회차비' in x['t'] for x in f1['on'])
              and f2['f2on'] and has_cyan_glow(f2['f2bs']) and has_cyan_glow(f2['f1bs']), (f1, f2))
        pg.wait_for_timeout(350)

        # ── ③ 경로 지도 — 동그란 파란 레키 핀 + 상단 큰제목 활성(경로 지도) ──
        pg.evaluate("() => window.__talk.openView('route', { raw: '' })")
        pg.wait_for_timeout(500)
        pg.evaluate("() => document.querySelector('#routeDemo').click()")
        wait_for(pg, "() => document.querySelectorAll('#routeMap .tr-map-pin').length >= 2", 9000)
        pg.wait_for_timeout(1400)
        r0 = pg.evaluate("""() => { const cs = e => getComputedStyle(e); const chip = document.querySelector('.tr-chip.on');
          const pins = Array.from(document.querySelectorAll('#routeMap .tr-map-pin')).map(p => { const b = p.getBoundingClientRect(); const img = p.querySelector('img'); const af = cs(p, '::after');
            return { cls: p.className, w: Math.round(b.width), h: Math.round(b.height), br: cs(p).borderRadius, bgi: cs(p).backgroundImage.slice(0, 100), bs: cs(p).boxShadow, bc: cs(p).borderColor, img: img ? img.getAttribute('src') : '', after: af.content, afterDisp: af.display }; });
          const reds = Array.from(document.querySelectorAll('#routeMap .tr-map-pin.red')).length;
          return { chip: chip ? { txt: chip.textContent.trim(), bs: cs(chip).boxShadow, bc: cs(chip).borderColor, bf: cs(chip).backdropFilter } : null, pins, reds,
            sum: (document.querySelector('#routeSum') || {}).textContent || '', sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v813d-3a 경로 지도 상단 큰제목 활성 탭(경로 지도 .tr-chip.on)도 같은 시안 형광 글로우 1규칙',
              r0['chip'] and r0['chip']['txt'] == '경로 지도' and has_cyan_glow(r0['chip']['bs']) and '56, 189, 248' in (r0['chip']['bc'] or '') and r0['chip']['bf'] in (None, 'none'), r0['chip'])
        pins = r0['pins']
        check('v813d-3b 경로 지도 핀 = 동그란 파란 «레키 핀»: 원형(36px · radius 50%) · 파란 radial 배경 · 흰 테두리 · 시안 글로우/그림자 · 3D 레키 핀 그림 · 하단 꼬리/빨간 핀 0',
              len(pins) >= 2 and r0['reds'] == 0 and all(p['br'] == '50%' and 34 <= p['w'] <= 38 and 'radial-gradient' in p['bgi'] and '56, 189, 248' in p['bs'] and '255, 255, 255' in p['bc'] and 'rekki-3d-pin-160.webp' in p['img'] and p['after'] in ('none', 'normal') for p in pins) and r0['sw'] <= r0['iw'] + 1, r0)
        pg.screenshot(path=SHOT3)
        check('v813d 캡처 03 저장: 03_상단큰제목_형광불빛통일_412x900.png', os.path.getsize(SHOT3) > 15000, os.path.getsize(SHOT3))

        # ── ③-b 멀티 모니터 T자 — 경로·지도 타일 핀 ──
        pg.evaluate("() => window.__talk.openPfCard('set:move')")
        pg.wait_for_timeout(1100)
        m0 = pg.evaluate("""() => { const t = document.querySelector('#mmGrid .tr-mm-tile[data-kind="route"]'); const pin = t ? t.querySelector('.tr-mm-pin') : null; const cs = e => e ? getComputedStyle(e) : null;
          const oldPin = t ? t.querySelectorAll('.tr-mm-map .pin').length : -1; const img = pin ? pin.querySelector('img') : null;
          const b = pin ? pin.getBoundingClientRect() : null;
          return { tiles: Array.from(document.querySelectorAll('#mmGrid .tr-mm-tile')).map(x => x.getAttribute('data-kind')), oldPin, hasEmoji: t ? (t.textContent || '').indexOf('📍') >= 0 : null,
            pin: pin ? { w: Math.round(b.width), h: Math.round(b.height), br: cs(pin).borderRadius, bgi: cs(pin).backgroundImage.slice(0, 100), bs: cs(pin).boxShadow, bc: cs(pin).borderColor, img: img ? img.getAttribute('src') : '' } : null,
            sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        mp = m0['pin']
        check('v813d-3c 멀티 모니터 T자(경로·CCTV·보험사) 경로·지도 타일: 📍 이모지 0 → 동그란 파란 레키 핀(원형 30px · 흰 테두리 · radial 파랑 · 시안 링/그림자 · 3D 레키 핀 그림)',
              m0['tiles'] == ['route', 'cctv', 'life'] and m0['oldPin'] == 0 and m0['hasEmoji'] is False and mp and mp['br'] == '50%' and 28 <= mp['w'] <= 32
              and 'radial-gradient' in mp['bgi'] and '255, 255, 255' in mp['bc'] and '56, 189, 248' in mp['bs'] and 'rekki-3d-pin-160.webp' in mp['img'] and m0['sw'] <= m0['iw'] + 1, m0)
        pg.screenshot(path=SHOT2)
        check('v813d 캡처 02 저장: 02_멀티T자_경로지도_레키핀_412x900.png', os.path.getsize(SHOT2) > 15000, os.path.getsize(SHOT2))

        # 2×2 · 위/아래 경로지도 타일도 같은 레키 핀
        pg.evaluate("() => window.__talk.openMulti(4, ['route', 'cctv', 'youtube', 'fee'])")
        pg.wait_for_timeout(600)
        m4 = pg.evaluate("""() => { const t = document.querySelector('#mmGrid .tr-mm-tile[data-kind="route"]'); const pin = t ? t.querySelector('.tr-mm-pin') : null; const cs = pin ? getComputedStyle(pin) : null;
          return { ok: !!pin, br: cs ? cs.borderRadius : null, bgi: cs ? cs.backgroundImage.slice(0, 40) : null, old: t ? t.querySelectorAll('.tr-mm-map .pin').length : -1 }; }""")
        pg.evaluate("() => window.__talk.openMulti(2, ['route', 'cctv'])")
        pg.wait_for_timeout(600)
        m2 = pg.evaluate("""() => { const t = document.querySelector('#mmGrid .tr-mm-tile[data-kind="route"]'); const pin = t ? t.querySelector('.tr-mm-pin') : null; const cs = pin ? getComputedStyle(pin) : null;
          return { ok: !!pin, br: cs ? cs.borderRadius : null, bgi: cs ? cs.backgroundImage.slice(0, 40) : null, old: t ? t.querySelectorAll('.tr-mm-map .pin').length : -1 }; }""")
        check('v813d-3d 멀티 모니터 2×2 · 위/아래 분할의 경로·지도 타일도 같은 동그란 파란 레키 핀(📍 0)',
              m4['ok'] and m4['br'] == '50%' and 'radial-gradient' in (m4['bgi'] or '') and m4['old'] == 0
              and m2['ok'] and m2['br'] == '50%' and 'radial-gradient' in (m2['bgi'] or '') and m2['old'] == 0, (m4, m2))

        # ── ⑤ (steering) 말림 미니 바 + HUD 자막 무겹침 · 미니 바 제목 «멀티 모니터» ──
        pg.evaluate("() => window.__talk.openPfCard('set:move')")
        pg.wait_for_timeout(900)
        pg.evaluate("() => { const T = window.__talk; T.state.lastActivity = Date.now(); T.state.viewHold = 0; T.state.rec = true; T.updateAuto(); }")
        pg.wait_for_timeout(650)
        pg.evaluate("() => { try { window.__talk.hudShow('user', '듣고 있어요…'); } catch (e) { const h = document.querySelector('#hudSub'); h.classList.add('on'); h.hidden = false; } }")
        pg.wait_for_timeout(450)
        h0 = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), h: Math.round(b.height) }; };
          const inter = (a, b) => !!(a && b && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b);
          const mb = r(q('#miniBar')), play = r(q('#miniPlay')), big = r(q('#miniBig')), hud = r(q('#hudSub')), app = r(q('#appPane'));
          return { mini: q('#talkRoot').classList.contains('tr-mini'), title: (q('#miniTitle') || {}).textContent, sub: (q('#miniSub') || {}).textContent,
            mb, play, big, hud, app, box: window.__talkHudBox || null, hudOn: !!(q('#hudSub') && q('#hudSub').classList.contains('on')),
            hitPlay: inter(hud, play), hitBig: inter(hud, big), hitBar: inter(hud, { l: mb ? mb.l : 0, r: mb ? mb.r : 0, t: mb ? mb.t : 0, b: mb ? mb.b : 0 }),
            gap: (hud && app) ? (hud.t - app.b) : null }; }""")
        check('v813d-5a (steering) 자동 말림 미니 바 제목: «멀티 모니터» (실제 화면 이름 — «화면» 뭉뚱그림 0)',
              h0['mini'] is True and h0['title'] == '멀티 모니터', h0)
        check('v813d-5b (steering) 미니 바 상태 HUD 자막(나 | 듣고 있어요…)은 미니 바 «바로 아래»(미니 바 bottom + 6 ± 2) — [⏸ 재생/정지]·[⤢ 크게] 버튼 겹침 0 · 미니 바 겹침 0',
              h0['hudOn'] and h0['hud'] and h0['mb'] and 4 <= h0['gap'] <= 9 and not h0['hitPlay'] and not h0['hitBig'] and not h0['hitBar'] and h0['hud']['t'] >= h0['mb']['b'] + 4
              and h0['play'] and h0['big'] and h0['play']['b'] <= h0['hud']['t'], h0)
        pg.screenshot(path=SHOT5)
        check('v813d 캡처 05 저장: 05_말림미니바_HUD_버튼무겹침_412x900.png', os.path.getsize(SHOT5) > 15000, os.path.getsize(SHOT5))
        pg.evaluate("() => { const T = window.__talk; T.state.rec = false; T.state.lastActivity = 0; T.state.viewHold = 0; try { T.hudHide(); } catch (e) {} T.SetMiniOff = 0; try { T.openView('home', { raw: '' }); } catch (e) { T.openView('home'); } T.updateAuto(); }")
        pg.wait_for_timeout(700)

        # ── ⑥ (점검) 뒤로가기 LIFO ──
        # (a) 멀티 모니터 T자 → 뒤로 → 홈
        pg.evaluate("() => window.__talk.openPfCard('set:move')")
        pg.wait_for_timeout(800)
        n1 = nav(pg)
        back(pg)
        n2 = nav(pg)
        back(pg)
        n3 = nav(pg)
        check('v813d-6a 뒤로가기: 멀티 모니터 T자(경로·CCTV·보험사) → 1번에 홈 복귀(경로 v:multi → []·depth 0) · 홈에서 한 번 더 눌러도 앱 유지(튕김 0)',
              n1['view'] == 'multi' and n1['path'] == ['v:multi'] and n2['view'] == 'home' and n2['depth'] == 0 and n2['path'] == [] and n2['alive'] and n3['alive'] and n3['view'] == 'home' and n3['depth'] == 0 and n3['path'] == [], (n1, n2, n3))

        # (b) 유튜브 → 뒤로 → 홈
        pg.evaluate("() => window.__talk.openView('youtube', { raw: '' })")
        pg.wait_for_timeout(650)
        y1 = nav(pg)
        back(pg)
        y2 = nav(pg)
        check('v813d-6b 뒤로가기: 유튜브(v:youtube) → 1번에 홈 복귀 · 앱 유지',
              y1['view'] == 'youtube' and y1['path'] == ['v:youtube'] and y2['view'] == 'home' and y2['depth'] == 0 and y2['path'] == [] and y2['alive'], (y1, y2))

        # (c) 투명 모드 ON + 멀티 T자 → 뒤로 → 홈 · 다시 뒤로 → 유지 → 투명 해제
        pg.evaluate("() => window.__talk.toggleChatTrans(true)")
        pg.wait_for_timeout(350)
        pg.evaluate("() => window.__talk.openPfCard('set:move')")
        pg.wait_for_timeout(800)
        t1 = nav(pg)
        back(pg)
        t2 = nav(pg)
        back(pg)
        t3 = nav(pg)
        pg.evaluate("() => window.__talk.toggleChatTrans(false)")
        pg.wait_for_timeout(300)
        check('v813d-6c 뒤로가기: 투명 모드 ON + 멀티 모니터 T자 → 1번에 홈(투명 유지) → 한 번 더 눌러도 앱 유지(튕김 0)',
              t1['view'] == 'multi' and t1['trans'] == '1' and t1['path'] == ['v:multi'] and t2['view'] == 'home' and t2['depth'] == 0 and t2['alive'] and t2['trans'] == '1'
              and t3['alive'] and t3['view'] == 'home' and t3['depth'] == 0, (t1, t2, t3))

        # (d) LIFO 겹침: 표준 요금표(v:docset) 위로 CCTV 4+1(x:cctv-sheet) → 뒤로 1: 시트만 닫힘(요금표 유지) → 뒤로 2: 홈
        pg.evaluate("() => window.__talk.openView('fee', { raw: '' })")
        pg.wait_for_timeout(700)
        pg.evaluate("() => window.__talk.openDirectAction('gate:cctvroom', '4+1 실시간 CCTV')")
        wait_for(pg, "() => !!document.querySelector('#cctv-map.leaflet-container') && !document.querySelector('#cctv-sheet').hidden", 14000)
        pg.wait_for_timeout(1100)
        c1 = nav(pg)
        back(pg)
        c2 = nav(pg)
        back(pg)
        c3 = nav(pg)
        back(pg)
        c4 = nav(pg)
        check('v813d-6d 뒤로가기 LIFO: 표준 요금표(v:docset) 위에 CCTV 4+1(x:cctv-sheet) → 1번에 시트만 닫힘(요금표 그대로) → 다음 1번에 요금표 확장(z) 해제 → 마지막 1번에 홈 · 앱 유지',
              c1['view'] == 'docset' and 'x:cctv-sheet' in (c1['path'] or []) and c1['path'][0] == 'v:docset' and c1['path'][-1] == 'x:cctv-sheet'
              and c2['view'] == 'docset' and c2['sheetHidden'] is True and c2['ext'] == [] and c2['path'][0] == 'v:docset'
              and c3['view'] == 'docset' and c3['path'] == ['v:docset']
              and c4['view'] == 'home' and c4['depth'] == 0 and c4['alive'], (c1, c2, c3, c4))

        # (e) CCTV 1창 → 뒤로 → 시트 닫힘 · 홈 (앱 유지)
        pg.evaluate("() => window.__talk.openDirectAction('gate:cctvroom', '4+1 실시간 CCTV')")
        wait_for(pg, "() => !!document.querySelector('#cctv-map.leaflet-container') && !document.querySelector('#cctv-sheet').hidden", 14000)
        pg.wait_for_timeout(900)

        # ── ④ (steering) 1창 CCTV 버튼 가독성 ──
        pg.evaluate("() => { try { document.querySelector('#cctv-duo-off').click(); } catch (e) {} }")
        pg.wait_for_timeout(1000)
        b0 = pg.evaluate("""() => { const q = s => document.querySelector(s); const cs = e => e ? getComputedStyle(e) : null;
          const nav = q('#cctv-sheet .cctv-nav'), tool = q('#cctv-stage > .cctv-tools .cctv-tool'), rec = q('#cctv-stage > .cctv-tools .cctv-tool.rec'), off = q('#cctv-stage > .cctv-tools .cctv-tool.off');
          const rot = q('#cctv-stage > .cctv-rotbtn'), zoom = q('#cctv-stage > #cctv-zoomin'), ico = tool ? tool.querySelector('.rk-ico') : null;
          const duoOff = q('#cctv-duo-off');
          if (ico) ico.style.opacity = ico.style.opacity;   /* no-op */
          const g = e => e ? { bg: cs(e).backgroundColor, bc: cs(e).borderColor, color: cs(e).color, op: cs(e).opacity, bf: cs(e).backdropFilter || cs(e).webkitBackdropFilter, bs: cs(e).boxShadow } : null;
          const icoOp = ico ? cs(ico).opacity : null;
          const symDot = document.querySelector('#i-dot-on circle');
          return { one: !!(duoOff && duoOff.classList.contains('on')), slot2Hidden: (q('#cctv-slot2') || {}).hidden,
            nav: g(nav), tool: g(tool), rec: g(rec), off: g(off), rot: g(rot), zoom: g(zoom), icoOp,
            recUse: rec ? (rec.querySelector('use') || {}).getAttribute && rec.querySelector('use').getAttribute('href') : null,
            dotFill: symDot ? symDot.getAttribute('fill') : null }; }""")
        good = lambda x: x and x['bg'] == 'rgba(8, 18, 36, 0.58)' and x['bc'] == 'rgba(255, 255, 255, 0.45)' and x['color'] == 'rgb(255, 255, 255)' and x['bf'] in (None, 'none') and x['bs'] != 'none'
        check('v813d-4a (steering) 1창 CCTV 좌우 ‹ › 화살표(.cctv-nav): rgba(8,18,36,.58) 짙은 반투명 유리 + 1px rgba(255,255,255,.45) 테두리 + 흰 아이콘 · opacity ≥ .95 · blur 0',
              b0['one'] and b0['slot2Hidden'] and good(b0['nav']) and float(b0['nav']['op']) >= 0.95, b0['nav'])
        check('v813d-4b (steering) 1창 CCTV 하단 컨트롤(회전·녹화·촬영·전체화면·끄기): 모두 rgba(8,18,36,.58) + 1px rgba(255,255,255,.45) + 흰 아이콘(.95) · 녹화 ● 도트 초록(#16a34a) 유지 · blur 0',
              good(b0['tool']) and good(b0['off']) and good(b0['rot']) and good(b0['zoom']) and good(b0['rec'])
              and b0['rec']['color'] == 'rgb(255, 255, 255)' and b0['rec']['bc'] == 'rgba(255, 255, 255, 0.45)'
              and float(b0['icoOp']) >= 0.95 and b0['recUse'] == '#i-dot-on' and b0['dotFill'] == '#16a34a', b0)
        pg.screenshot(path=SHOT4)
        check('v813d 캡처 04 저장: 04_CCTV_1창_버튼가독성_412x900.png', os.path.getsize(SHOT4) > 15000, os.path.getsize(SHOT4))
        back(pg)
        e1 = nav(pg)
        back(pg)
        e2 = nav(pg)
        check('v813d-6e 뒤로가기: 1창 CCTV → 1번에 시트 닫힘(홈) · 한 번 더 눌러도 앱 유지(튕김 0)',
              e1['sheetHidden'] is True and e1['ext'] == [] and e1['depth'] == 0 and e1['alive'] and e2['alive'] and e2['view'] == 'home' and e2['depth'] == 0, (e1, e2))
        pg.evaluate("() => { try { document.querySelector('#cctv-duo-on').click(); } catch (e) {} }")
        pg.wait_for_timeout(300)

        o412 = pg.evaluate("() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth })")
        check('v813d-A9 412×900 가로 넘침 0', o412['sw'] <= o412['iw'] + 1, o412)
        ctx.close()

        # ══════════════════════ B. 360×780 ══════════════════════
        ctx3 = new_ctx(br, 360, 780)
        pg3 = ctx3.new_page()
        pg3.on('pageerror', lambda e: errs.append('B360:' + str(e)[:240]))
        pg3.goto(base_url + '&t=%d' % int(time.time()), wait_until='domcontentloaded', timeout=60000)
        pg3.wait_for_timeout(2300)
        pg3.evaluate("() => window.__talk.openView('fee', { raw: '' })")
        pg3.wait_for_timeout(900)
        pg3.evaluate("() => { try { document.querySelector('#dsBodyBtn').click(); } catch (e) {} }")
        pg3.evaluate("""() => { const inp = document.querySelector('#dsKm'); if (inp) { inp.value = '35'; inp.dispatchEvent(new Event('input', {bubbles:true})); inp.dispatchEvent(new Event('change', {bubbles:true})); } }""")
        pg3.wait_for_timeout(450)
        q0 = pg3.evaluate("""() => { const q = s => document.querySelector(s); const cs = e => e ? getComputedStyle(e) : null;
          const chip = q('.tr-chip.on'), tab = q('.ds-tab.on'), ft = q('.ds-feetab.on'), kc = q('.ds-kmchip.is-on'), cell = q('#dsTowTbl td.ds-cell.is-sel');
          const plus = q('#dsKmPlus'), amt = q('#dsKmAmt'); const pr = plus.getBoundingClientRect(), ar = amt.getBoundingClientRect(), br2 = q('.ds-kmbar').getBoundingClientRect();
          return { chip: chip ? cs(chip).boxShadow : null, tab: tab ? cs(tab).boxShadow : null, ft: ft ? cs(ft).boxShadow : null, kc: kc ? cs(kc).boxShadow : null, cell: cell ? cs(cell).boxShadow : null,
            kmdiv: document.querySelectorAll('.ds-kmdiv').length, next: plus.nextElementSibling ? plus.nextElementSibling.id : null, gap: Math.round(ar.left - pr.right), amtR: Math.round(ar.right), barR: Math.round(br2.right),
            sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v813d-360 360×780 표준 요금표: 같은 시안 형광 글로우(상단 탭·3탭·1견인·하체작업·선택 셀) · 거리 | 막대 0(+ 다음 금액 · 금액 박스 안) · 가로 넘침 0',
              has_cyan_glow(q0['chip']) and has_cyan_glow(q0['tab']) and has_cyan_glow(q0['ft']) and has_cyan_glow(q0['kc']) and has_cyan_glow(q0['cell'])
              and q0['kmdiv'] == 0 and q0['next'] == 'dsKmAmt' and q0['amtR'] <= q0['barR'] + 1 and q0['sw'] <= q0['iw'] + 1, q0)
        pg3.screenshot(path=SHOT6)
        check('v813d 캡처 06 저장: 06_360_표준요금표_형광불빛_거리선정리_360x780.png', os.path.getsize(SHOT6) > 15000, os.path.getsize(SHOT6))

        pg3.evaluate("() => window.__talk.openPfCard('set:move')")
        pg3.wait_for_timeout(1000)
        q1 = pg3.evaluate("""() => { const t = document.querySelector('#mmGrid .tr-mm-tile[data-kind="route"]'); const pin = t ? t.querySelector('.tr-mm-pin') : null; const cs = pin ? getComputedStyle(pin) : null;
          return { ok: !!pin, br: cs ? cs.borderRadius : null, w: pin ? Math.round(pin.getBoundingClientRect().width) : 0, old: t ? t.querySelectorAll('.tr-mm-map .pin').length : -1, sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v813d-360 멀티 T자 경로·지도 타일: 동그란 파란 레키 핀(원형 30px) · 📍 0 · 가로 넘침 0',
              q1['ok'] and q1['br'] == '50%' and 28 <= q1['w'] <= 32 and q1['old'] == 0 and q1['sw'] <= q1['iw'] + 1, q1)
        ctx3.close()

        check('v813d-9 pageerror 0 (전체 시나리오)', len(errs) == 0, errs[:6])

        # ══════════════════════ E. LIVE CDN sha256 ══════════════════════
        if LIVE:
            def sha(u):
                req = urllib.request.Request(u + '?cb=%d' % int(time.time()), headers={'User-Agent': 'Mozilla/5.0'})
                data = urllib.request.urlopen(req, timeout=40).read()
                if u.endswith('.html'):
                    data = re.sub(rb'<script[^>]*static\.cloudflareinsights\.com[^>]*>\s*</script>\s*', b'', data)
                return hashlib.sha256(data).hexdigest()
            def sha_local(pp):
                return hashlib.sha256(open(os.path.join(ROOT, pp), 'rb').read()).hexdigest()
            files = ['talk.html', 'assets/talk-mode.css', 'assets/talk-mode.js', 'sw.js', 'assets/rk-cctv-v813.css', 'index.html',
                     'assets/rk-cctv-v812.js', 'assets/rk-cctv-v813.js', 'assets/boot/h/cctv-sheet.html', 'assets/rekki-avatar-blue-v802s4.webp']
            hres = {}
            for fp in files:
                try:
                    hres[fp] = (sha('https://rekka24h.kr/rekka-24h/' + fp) == sha_local(fp))
                except Exception as ex:
                    hres[fp] = 'err:' + str(ex)[:50]
            check('v813d-9b LIVE CDN sha256 100% 일치(로컬 = 실서버): talk.html · talk-mode.css/js · sw.js · rk-cctv-v813.css · index.html · CCTV 모듈 · cctv-sheet',
                  all(x is True for x in hres.values()), hres)

        print('FAILS(%d): %s' % (len(fails), fails), flush=True)
        br.close()
        if httpd:
            httpd.shutdown()

if __name__ == '__main__':
    main()
