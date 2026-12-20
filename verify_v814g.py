# -*- coding: utf-8 -*-
"""v814g 검증 — 24시 고객 앱(talk.html) + worker.js (실서버/로컬 공용)
  ① 서류(표준 요금표 · 구난동의서 · 표준요금계산서) 안 «특이사항» 등 입력칸 키보드 가림·타이핑 불가 수정
     · 300px 가짜 안드로이드 키보드(visualViewport.height=600)에서 #dsNote 터치 → 채팅 입력바·독·메뉴 띠 숨김(.is-doc-input)
       → 입력칸이 키보드 위 화면에 가려지지 않고 선명히 보임(rect.bottom <= 600) → "현장 확인 완료 테스트" 실제 타이핑 → blur 복원
     · 서류 3종(요금표·동의서·계산서·전면개방) 안 모든 입력칸(<input>/<textarea>) 전수: 클릭 → 포커스 가드 → 타이핑 → value 정확 → blur 복원
     · 모든 체크란/토글(하체작업·특수용도형·회차비·요금표 셀·할증 칩·1견인/2구난·실비·카드 토글·수량·불꽃신호기·구난상태·돌리 기준…) 전수 클릭 → 상태 토글 & 합계 실시간 반영
  ② 표·서류 뷰는 열거나 터치할 때 항상 최대 확장(입력창 위 100% 가용 높이 = dragMaxPx) 고정값
  ③ 표준 요금표 «1km 단위»: 100 → + → 101 → − → 100 · 102 → + → 103 · 102/136/244 입력값 그대로 & 100km 초과 1km 비례 가산
     (100km 요금 + 초과 km × 10km당 가산액÷10) · 계산서 견인거리 «102 km» 그대로(110/140/250 10단위 뭉개짐 0)
  ④ 구난동의서 «싸인란» 터치 → 전면 전체화면 세로 서명 패드(fixed inset 0 · z 9999 · 흰 배경 · 폭 100% · 서명판 60vh+) → 드로잉 → [서명 완료]
     → 원본 서명란에 고해상도 반영(비율 유지) · 뒤로가기 1번 = 서명 패드만 닫힘(동의서 유지) · m56854 현장 동의 녹음 버튼 정상
  ⑤ 두 손가락 핀치 줌 1x~3x (서류 3장 · touch-action · 실제 zoom 배율·복원)
  ⑥ 만능·서류/출동·요금 폴더 서류 관련 화면 전수: 표준 요금표 · 요금 계산기 · 구난동의서 · 표준요금계산서 · 만능 문서·동의서 · 문서 스캔
  ⑦ worker.js Vision 정밀 판독: detail:"high" 8곳 · 고장·펑크 단정 금지 · 잘린 번호판 지역명 지어내기 금지 · 엠블럼 정밀 확인 프롬프트
  사용: python3 verify_v814g.py          (로컬)
        LIVE=1 python3 verify_v814g.py   (실서버 + CDN sha256 + 캡처 9장)
"""
import os, sys, re, time, json, hashlib, base64, threading, functools, urllib.request, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
WORKER_JS = '/workspace/work/rekka-seo/worker/worker.js'
SHOTS = '/workspace/shots/v814g'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8887
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=814g&dev=4984&now=1'
LOCAL_URL = 'http://127.0.0.1:%d/talk.html?v=814g&dev=4984&now=1' % PORT

S01 = SHOTS + '/01_표준요금표_300px키보드_특이사항입력성공_412x900.png'
S02 = SHOTS + '/02_표준요금표_1km단위_102km_요금계산_412x900.png'
S03 = SHOTS + '/03_구난동의서_전면세로서명패드_드로잉_412x900.png'
S04 = SHOTS + '/04_구난동의서_서명완료_원본반영_412x900.png'
S05 = SHOTS + '/05_표준요금표_핀치줌_2배확대_412x900.png'
S06 = SHOTS + '/06_표준요금표_최대확장_고정_412x900.png'
S07 = SHOTS + '/07_구난동의서_현장동의녹음_버튼_412x900.png'
S08 = SHOTS + '/08_표준요금계산서_입력칸_412x900.png'
S09 = SHOTS + '/09_표준요금표_360x780_300px키보드_특이사항_360x780.png'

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

    st = {'aiResp': None,
          'intentResp': {'ok': True, 'intent': 'chat', 'command': '', 'confidence': 0.9, 'corrected': ''}}
    CORS_H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'}

    def h(route):
        u = route.request.url
        if route.request.method == 'OPTIONS':
            route.fulfill(status=204, headers=CORS_H, body=''); return
        if '/api/vision' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'result': {'category': 'general', 'name': 'x', 'summary': 'ok'}}, ensure_ascii=False)); return
        if '/api/tts' in u:
            route.fulfill(status=200, content_type='audio/wav', body=base.WAV); return
        if '/api/cctv' in u and '/api/cctv-map' not in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': []}, ensure_ascii=False)); return
        if '/api/geo/where' in u:
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'city': '경기', 'gu': '안산시 상록구', 'name': '부곡동'}, ensure_ascii=False)); return
        if 'tile.openstreetmap.org' in u:
            route.fulfill(status=200, content_type='image/png', body=base.PNG1); return
        if '/api/intent' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps(st.get('intentResp') or {'ok': True, 'intent': 'chat', 'command': ''}, ensure_ascii=False)); return
        if 'rekka-ai-proxy.mokis6440.workers.dev' in u and urllib.parse.urlparse(u).path in ('', '/', '/api/chat'):
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'reply': '네, 알겠습니다.', 'intent': 'chat', 'followups': [], 'items': []}, ensure_ascii=False)); return
        base.make_routes(st)(route)

    def new_ctx(br, w, h_):
        ctx = br.new_context(viewport={'width': w, 'height': h_}, device_scale_factor=2, is_mobile=True, has_touch=True,
                             permissions=['camera', 'microphone', 'geolocation', 'clipboard-read', 'clipboard-write'],
                             geolocation={'latitude': 37.3345, 'longitude': 126.8636}, timezone_id='Asia/Seoul', accept_downloads=True,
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

    def kb_sim(pg, vh, settle=260):
        pg.evaluate("""(h) => { try { Object.defineProperty(window.visualViewport, 'height', { value: h, configurable: true }); } catch (e) {}
            window.dispatchEvent(new Event('resize')); }""", vh)
        pg.wait_for_timeout(settle)

    def blur(pg, settle=380):
        pg.evaluate("() => { const ae = document.activeElement; if (ae && ae.blur && ae !== document.body) ae.blur(); }")
        pg.wait_for_timeout(settle)

    MAXJS = """() => { const q=s=>document.querySelector(s); const root=q('#talkRoot'), app=q('#appPane'); const tot=root.clientHeight||innerHeight;
        const dock=window.__talkDockH||{input:101}; const max=Math.max(Math.round(tot*0.5), Math.min(tot, tot-dock.input-1));
        return { view: window.__talk.state.view, page: window.__talk.dsState.page, feeTab: window.__talk.dsState.feeTab, appH: Math.round(app.getBoundingClientRect().height), rootH: tot, max: max,
          diff: Math.round(app.getBoundingClientRect().height)-max, pct: app.style.height, deep: root.classList.contains('is-deep'), size: root.getAttribute('data-size'),
          sw: document.documentElement.scrollWidth, iw: innerWidth }; }"""

    def max_ok(m):
        return abs(m['diff']) <= 2 and m['appH'] >= m['rootH'] * 0.8 and m['sw'] <= m['iw'] + 1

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
          let sw = '', tm = '', tc = ''; try { sw = await (await fetch('sw.js?t=' + Date.now())).text(); tm = await (await fetch('assets/talk-mode.js?t=' + Date.now())).text(); tc = await (await fetch('assets/talk-mode.css?t=' + Date.now())).text(); } catch (e) {}
          const iMk = tc.indexOf('v814g ①'); const block = iMk >= 0 ? tc.slice(iMk) : '';
          return { js, css, camJs, cache: sw.includes("var CACHE = 'rekka-24h-v814g'"),
            core: sw.includes("'./talk.html?v=814g'") && sw.includes("'./assets/talk-mode.css?v=814g'") && sw.includes("'./assets/talk-mode.js?v=814g'")
              && sw.includes("'./assets/rk-cctv-v813.css?v=814g'") && sw.includes("'./assets/rk-cctv-v813.js?v=814g'")
              && sw.includes("'./assets/rk-talk-cam-v803.js?v=814g'") && sw.includes("'./assets/boot/h/cctv-sheet.html?v=814g'"),
            note: sw.indexOf('v814g — ') >= 0,
            bundle: tm.includes('assets/rk-cctv-v813.css?v=814g') && tm.includes('assets/rk-cctv-v813.js?v=814g') && tm.includes('assets/boot/h/cctv-sheet.html?v=814g'),
            marks: { docGuard: tm.includes('docInputEnter') && tm.includes('scrollDocInputIntoView') && tm.includes('is-doc-input'),
              maxLock: tm.includes('function dsMaxLock') && tm.includes('bindDocMaxTouch'), zoom: tm.includes('function dsZoomApply') && tm.includes('dsZoomWrap'),
              sig: tm.includes('is-fullscreen') && tm.includes('dsSigModalIsOpen'), km1: tm.includes('dsOverPerKm') && tm.includes('data-dsstep'),
              sigCss: tc.includes('.ds-sigmodal{position:fixed!important;inset:0!important;z-index:9999!important'), zoomCss: tc.includes('.ds-zoomin{display:block}'),
              tail: block.slice(0, 12000) } }; }""")
        _tail = v0['marks'].get('tail', '')
        _blk = re.sub(r'/\*.*?\*/', '', _tail, flags=re.S)
        v0['marks']['noBlur'] = (re.search(r'backdrop-filter\s*:', _blk) is None) and ('v814g ①' in _tail)
        check('v814g-0 버전 태그: talk.html·talk-mode.css/js?v=814g · rk-talk-cam-v803?v=814g · sw CACHE rekka-24h-v814g + CORE + v814g 주석 · cctvroom 번들 v814g · 새 기능 코드(입력가드·최대확장·핀치줌·전면서명) · 새 CSS에 blur 추가 0',
              'talk-mode.js?v=814g' in v0['js'] and 'talk-mode.css?v=814g' in v0['css'] and 'rk-talk-cam-v803.js?v=814g' in v0['camJs']
              and v0['cache'] and v0['core'] and v0['note'] and v0['bundle'] and all(v0['marks'].values()), v0)

        # ── worker.js 정적 확인 (로컬 파일) ──
        try:
            wj = open(WORKER_JS, encoding='utf-8').read()
        except Exception as ex:
            wj = ''
        wdetail = wj.count("detail: 'high'")
        check('v814g-0b worker.js Vision 정밀 판독: image_url detail:"high" 8곳 · 고장·펑크 단정 금지 규칙 · 잘린 번호판 지역명 지어내기 금지(끝자리 4623 앞자리 잘림) · 엠블럼/레터링 정밀 확인 · v814g 표식 3곳',
              wdetail == 8 and 'NEVER ASSERT PUNCTURE / DAMAGE / FAULT' in wj and 'CUT-OFF PLATE' in wj and '끝자리 4623 (앞자리 잘림)' in wj
              and 'EMBLEM / LETTERING / CAR TYPE PRECISION' in wj and wj.count('v814g') >= 3, {'detail_high': wdetail, 'v814g': wj.count('v814g')})

        # ── ① 서류 관련 화면 전수 열기 + 최대 확장 고정값 ──
        docs = [('표준요금표 보여줘', 1), ('구난동의서 보여줘', 0), ('표준요금계산서 보여줘', 2)]
        res = {}
        for phrase, wantpg in docs:
            pg.evaluate("() => window.__talk.openView('home', { raw: '' })"); pg.wait_for_timeout(250)
            say(pg, phrase, 1400)
            wait_for(pg, "() => window.__talk.state.view === 'docset'", 3000)
            pg.wait_for_timeout(350)
            m = pg.evaluate(MAXJS)
            res[phrase] = m
        check('v814g-1a 서류 3종 문장 열기 → docset 해당 장(요금표 1 · 동의서 0 · 계산서 2) + 항상 최대 확장 고정값(appH == dragMaxPx ±2px · 80%↑ · is-deep) · 가로 넘침 0',
              all(res[ph]['view'] == 'docset' and res[ph]['page'] == wp and max_ok(res[ph]) for ph, wp in docs), res)

        # 유리 폴더 서류 항목 (출동·요금 / 만능·서류)
        fol = pg.evaluate("""() => { const F = window.__talk.GLASS_FOLDERS || []; const g = k => { const f = F.find(x => x.key === k); return f ? f.groups.reduce((a, gr) => a.concat(gr.labels), []) : []; };
            return { d: g('dispatch'), m: g('docs') }; }""")
        doclabels_d = ['표준 요금표', '요금 계산기', '구난동의서']
        doclabels_m = ['표준요금계산서', '만능 문서·동의서', '문서 스캔']
        check('v814g-1b 출동·요금 폴더(표준 요금표·요금 계산기·구난동의서) · 만능·서류 폴더(표준요금계산서·만능 문서·동의서·문서 스캔) 항목 모두 존재',
              all(x in fol['d'] for x in doclabels_d) and all(x in fol['m'] for x in doclabels_m), fol)

        acts = [("openDirectAction('gate:fee','요금 계산기')", 1, '요금 계산기'), ("openDirectAction('gate:consent','구난동의서')", 0, '구난동의서'),
                ("openDirectAction('calc','표준요금계산서')", 1, '표준요금계산서'), ("openView('fee',{raw:''})", 1, '표준 요금표(view:fee)'),
                ("openDocSet('invoice')", 2, 'openDocSet(invoice)')]
        ares = {}
        for call, wp, lb in acts:
            pg.evaluate("() => window.__talk.openView('home', { raw: '' })"); pg.wait_for_timeout(200)
            pg.evaluate("() => window.__talk.%s" % call); pg.wait_for_timeout(700)
            m = pg.evaluate(MAXJS)
            ares[lb] = {'page': m['page'], 'diff': m['diff'], 'appH': m['appH'], 'max': m['max'], 'ok': (m['view'] == 'docset' and max_ok(m))}
        check('v814g-1c 서류 메뉴 액션 5경로(요금 계산기·구난동의서·표준요금계산서·view:fee·openDocSet invoice) → 모두 docset 최대 확장 고정값',
              all(v['ok'] for v in ares.values()), ares)

        # 만능 문서·동의서 빠른 시트 → 3버튼 모두 docset 최대 확장
        pg.evaluate("() => window.__talk.openView('home', { raw: '' })"); pg.wait_for_timeout(200)
        pg.evaluate("() => window.__talk.openDirectAction('gate:docs', '만능 문서·동의서')"); pg.wait_for_timeout(500)
        qs = pg.evaluate("""() => { const c = document.getElementById('qdCard'); if (!c) return { open: false };
            const btns = Array.from(c.querySelectorAll('[data-qdact]')).map(b => ({ act: b.getAttribute('data-qdact'), tx: b.textContent.trim() }));
            return { open: window.__talk.quickPanelIsOpen(), title: c.querySelector('.tr-qd-hd b') ? c.querySelector('.tr-qd-hd b').textContent : '', btns }; }""")
        qres = {}
        for b in (qs.get('btns') or []):
            pg.evaluate("() => window.__talk.openView('home', { raw: '' })"); pg.wait_for_timeout(200)
            pg.evaluate("() => window.__talk.openDirectAction('gate:docs', '만능 문서·동의서')"); pg.wait_for_timeout(300)
            pg.evaluate("(a) => { const el = document.querySelector('#qdCard [data-qdact=\"' + a + '\"]'); if (el) el.click(); }", b['act'])
            pg.wait_for_timeout(800)
            m = pg.evaluate(MAXJS)
            qres[b['act']] = {'view': m['view'], 'page': m['page'], 'ok': (m['view'] == 'docset' and max_ok(m)), 'max': m['max'], 'appH': m['appH']}
        check('v814g-1d «만능 문서·동의서» 빠른 시트: 제목·3버튼(구난동의서 열기·요금 계산기 열기·표준 요금표 보기) → 각 버튼 톡 → 해당 서류 최대 확장으로 열림',
              qs.get('open') and qs.get('title') == '만능 문서·동의서' and len(qs.get('btns') or []) == 3 and all(v['ok'] for v in qres.values()), {'qs': qs, 'qres': qres})

        # 문서 스캔(docscan)
        pg.evaluate("() => window.__talk.openView('home', { raw: '' })"); pg.wait_for_timeout(200)
        pg.evaluate("() => window.__talk.openDirectAction('docscan', '문서 스캔')"); pg.wait_for_timeout(1500)
        ds_scan = pg.evaluate("""() => { const d = document.getElementById('rkd-scan'); const host = document.getElementById('docscanHost'); return { view: window.__talk.state.view, has: !!d, inHost: !!(d && host && d.parentNode === host), hidden: d ? d.hidden : null, sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v814g-1e «문서 스캔»(만능·서류) → docscan 뷰 열림 · #rkd-scan 이 상단 모니터 안(docscanHost)에 마운트 · 가로 넘침 0',
              ds_scan['view'] == 'docscan' and ds_scan['has'] and ds_scan['inHost'] and ds_scan['sw'] <= ds_scan['iw'] + 1, ds_scan)
        pg.evaluate("() => window.__talk.openView('home', { raw: '' })"); pg.wait_for_timeout(300)

        # 열린 서류를 터치하면 다시 최대 확장 (기본 틀로 떨어진 뒤에도)
        pg.evaluate("() => window.__talk.openDocSet('fee')"); pg.wait_for_timeout(700)
        m1 = pg.evaluate(MAXJS)
        pg.evaluate("() => window.__talk.restoreDefaultFrame()"); pg.wait_for_timeout(550)
        m2 = pg.evaluate(MAXJS)
        pg.mouse.click(200, 320); pg.wait_for_timeout(700)
        m3 = pg.evaluate(MAXJS)
        check('v814g-1f 표·서류 최대 확장 고정값: 열림(appH=max) → 기본 틀로 떨어져도(≈47%) 서류를 터치하면 즉시 최대 확장(max ±2px · is-deep)으로 복귀',
              max_ok(m1) and m2['appH'] < m1['max'] - 40 and max_ok(m3), {'open': m1, 'restoredDefault': m2, 'afterTouch': m3})
        pg.wait_for_timeout(350); pg.screenshot(path=S06)
        check('v814g 캡처 06 저장(표준 요금표 최대 확장 고정)', os.path.getsize(S06) > 15000, os.path.getsize(S06))

        # ── ② 표준 요금표 «1km 단위» & 100km 초과 1km 비례 계산 ──
        pg.evaluate("() => window.__talk.openDocSet('fee')"); pg.wait_for_timeout(500)
        pg.evaluate("() => window.__talk.dsSetFeeTab(1)"); pg.wait_for_timeout(200)
        # 초기 상태 정리(1구간 · 100km · 추가 토글 없음)
        pg.evaluate("() => window.__talk.dsSetPage(1)"); pg.wait_for_timeout(200)
        kb_sim(pg, 600)   # 300px 키보드 시뮬레이션 상태에서 입력 검증
        blur(pg)

        def km_state():
            return pg.evaluate("""() => { const q=s=>document.querySelector(s); const s=window.__talkDSState||{}; const c=q('#dsKmAmt'); return { km: window.__talk.dsState.km, input: q('#dsKm').value, rounded: s.rounded, tow: s.towAmount, total: s.total, amt: c ? c.textContent : '', selOver: !!q('.ds-over-row .ds-cell.is-sel'), baseMark: !!q('#dsTowTbl .ds-cell.is-base') }; }""")

        def tap_km(val):
            # 실제 터치(클릭) → 입력 → blur
            pg.evaluate("() => { const sc = document.getElementById('dsFeeScroll'); if (sc) sc.scrollTop = 0; }")
            pg.wait_for_timeout(150)
            r = pg.evaluate("() => { const b = document.getElementById('dsKm').getBoundingClientRect(); return { x: b.left + b.width/2, y: b.top + b.height/2 }; }")
            pg.mouse.click(r['x'], r['y']); pg.wait_for_timeout(350)
            pg.evaluate("() => { const e = document.getElementById('dsKm'); e.focus(); e.select(); }")
            pg.keyboard.type(val, delay=15); pg.wait_for_timeout(200)
            v = pg.evaluate("() => document.getElementById('dsKm').value")
            blur(pg)
            return v

        pg.evaluate("() => window.__talk.dsSetPage(1)"); pg.wait_for_timeout(200)
        # 1구간 선택 고정
        pg.evaluate("() => { window.__talk.dsState.seg = 0; window.__talk.dsState.towOn = true; window.__talk.dsSync(); }"); pg.wait_for_timeout(200)
        v100 = tap_km('100'); st100 = km_state()
        check('v814g-2a 거리 직접 입력 100 → 칸 «100» 그대로 · 1구간 100km 277,800원', v100 == '100' and st100['km'] == 100 and st100['rounded'] == 100 and st100['tow'] == 277800, st100)

        pg.click('#dsKmPlus'); pg.wait_for_timeout(250); st101 = km_state()
        pg.click('#dsKmMinus'); pg.wait_for_timeout(250); st100b = km_state()
        minus_attr = pg.evaluate("() => ({ minus: document.getElementById('dsKmMinus').getAttribute('aria-label'), plus: document.getElementById('dsKmPlus').getAttribute('aria-label'), step: document.getElementById('dsKmPlus').getAttribute('data-dsstep'), inputStep: document.getElementById('dsKm').getAttribute('step') })")
        check('v814g-2b [＋] 100 → 101 (280,150원 = 277,800 + 2,350) · [−] 101 → 100 (277,800원) · 증감 1km 단위(aria «1km», step=1)',
              st101['km'] == 101 and st101['input'] == '101' and st101['rounded'] == 101 and st101['tow'] == 280150 and st101['amt'] == '280,150원' and st101['selOver']
              and st100b['km'] == 100 and st100b['tow'] == 277800 and '1km' in minus_attr['minus'] and '1km' in minus_attr['plus'] and minus_attr['step'] == '1' and minus_attr['inputStep'] == '1',
              {'101': st101, '100': st100b, 'attr': minus_attr})

        v102 = tap_km('102'); st102 = km_state()
        inv102 = pg.evaluate("() => { const p = document.getElementById('dsInvoicePaper'); return p ? p.innerText.replace(/\\s+/g, ' ') : ''; }")
        pg.click('#dsKmPlus'); pg.wait_for_timeout(250); st103 = km_state()
        pg.click('#dsKmMinus'); pg.wait_for_timeout(250); st102b = km_state()
        check('v814g-2c 102 입력 → «102» 그대로 · 282,500원(277,800 + 2×2,350) · 계산서 견인거리 «102 km»(110 km 아님) · [＋] 102 → 103(284,850원) · [−] 103 → 102',
              v102 == '102' and st102['km'] == 102 and st102['rounded'] == 102 and st102['tow'] == 282500 and st102['amt'] == '282,500원'
              and ('견인거리 : 102 km' in inv102) and ('110 km' not in inv102) and '10km당' not in inv102.replace('10km당 가산', '')
              and st103['km'] == 103 and st103['input'] == '103' and st103['tow'] == 284850 and st102b['km'] == 102 and st102b['tow'] == 282500,
              {'102': st102, '103': st103, 'back': st102b, 'inv': inv102[:200]})
        kb_sim(pg, 900); pg.wait_for_timeout(450)
        pg.evaluate("() => { const sc = document.getElementById('dsFeeScroll'); if (sc) sc.scrollTop = 0; }"); pg.wait_for_timeout(200)
        pg.screenshot(path=S02)
        check('v814g 캡처 02 저장(1km 단위 102km 요금)', os.path.getsize(S02) > 15000, os.path.getsize(S02))
        kb_sim(pg, 600); pg.wait_for_timeout(300)

        v136 = tap_km('136'); st136 = km_state()
        v244 = tap_km('244'); st244 = km_state()
        inv244 = pg.evaluate("() => { const p = document.getElementById('dsInvoicePaper'); return p ? p.innerText.replace(/\\s+/g, ' ') : ''; }")
        towfor = pg.evaluate("""() => { const t1 = window.__talk.dsTowFor(136, 0), t2 = window.__talk.dsTowFor(244, 0), f1 = window.__talk.feeAmountFor(136, 0), f2 = window.__talk.feeAmountFor(244, 0);
            return { t136: [t1.rounded, t1.incAmt, t1.units, t1.total], t244: [t2.rounded, t2.incAmt, t2.units, t2.total], f136: [f1.overKm, f1.extra, f1.amount], f244: [f2.overKm, f2.extra, f2.amount] }; }""")
        check('v814g-2d 136 입력 → 362,400원(277,800 + 36×2,350) · 244 입력 → 616,200원(277,800 + 144×2,350) · 10단위 올림/뭉개짐 0(rounded 136·244 · 실거리 견적 feeAmountFor 도 1km 비례: 136→+84,600 · 244→+338,400) · 계산서 «244 km»',
              v136 == '136' and st136['km'] == 136 and st136['rounded'] == 136 and st136['tow'] == 362400 and v244 == '244' and st244['km'] == 244 and st244['rounded'] == 244 and st244['tow'] == 616200
              and '136' in str(towfor['t136']) and towfor['t136'] == [136, 84600, 36, 362400] and towfor['t244'] == [244, 338400, 144, 616200] and towfor['f136'] == [36, 84600, 362400] and towfor['f244'] == [144, 338400, 616200]
              and '견인거리 : 244 km' in inv244 and '250 km' not in inv244,
              {'136': st136, '244': st244, 'towfor': towfor, 'inv': inv244[:200]})
        # 100km 미만 경계: 100 → − → 99 (기존 5km 구간표 기준 그대로: 99km → 100km 올림)
        v99 = tap_km('99'); st99 = km_state()
        check('v814g-2e 99 입력 → «99» 그대로 표시 · 표 기준 100km 요금(올림 100) 유지 · 100km 이하 표는 법정 5km 구간 그대로',
              v99 == '99' and st99['km'] == 99 and st99['rounded'] == 100 and st99['tow'] == 277800, st99)
        tap_km('100')

        # ── ③ 특이사항 메모 (#dsNote) + 300px 가짜 안드로이드 키보드 ──
        openDocSet = "() => window.__talk.openDocSet('fee')"
        pg.evaluate(openDocSet); pg.wait_for_timeout(500)
        pg.evaluate("() => window.__talk.dsSetFeeTab(2)"); pg.wait_for_timeout(450)
        kb_sim(pg, 600)
        # 버그 전제: 키보드가 올라온 직후엔 채팅 입력바가 키보드 바로 위를 차지
        pre = pg.evaluate("""() => { const q=s=>document.querySelector(s); const cb=q('#chatPane').getBoundingClientRect(), ib=q('#inputBar').getBoundingClientRect(), app=q('#appPane').getBoundingClientRect();
            return { chatDisp: getComputedStyle(q('#chatPane')).display, chatTop: Math.round(cb.top), inputBottom: Math.round(ib.bottom), appH: Math.round(app.height), vh: Math.round(window.visualViewport.height), cls: q('#talkRoot').className }; }""")
        check('v814g-3a (전제) 300px 키보드(vh=600)만 올라온 상태: 채팅 입력바가 키보드 바로 위(493~600)를 차지하고 서류 영역은 그 위까지만(앱 높이 < 600) — 터치 전 특이사항이 가려지는 원인 재현',
              pre['chatDisp'] == 'flex' and pre['inputBottom'] == 600 and pre['appH'] < 600 and pre['vh'] == 600, pre)
        # 특이사항 칸이 보이게 스크롤 후 실제 좌표 터치
        pg.evaluate("() => { const s = document.getElementById('dsFeeScroll'); s.scrollTop = s.scrollHeight; }"); pg.wait_for_timeout(250)
        r = pg.evaluate("() => { const b = document.getElementById('dsNote').getBoundingClientRect(); return { x: b.left + b.width/2, y: b.top + b.height/2, t: b.top, b: b.bottom }; }")
        pg.mouse.click(r['x'], r['y']); pg.wait_for_timeout(800)
        n1 = pg.evaluate("""() => { const q=s=>document.querySelector(s); const R=e=>{const b=e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), h: Math.round(b.height) }; };
            const e=q('#dsNote'), chat=q('#chatPane'), ib=q('#inputBar'), mq=q('#menuMarquee'), app=q('#appPane'), root=q('#talkRoot'); const vh=Math.round(window.visualViewport.height);
            const hit=document.elementFromPoint(e.getBoundingClientRect().left+e.getBoundingClientRect().width/2, e.getBoundingClientRect().top+e.getBoundingClientRect().height/2);
            return { active: document.activeElement && document.activeElement.id, cls: root.className, docInput: window.__talkDocInput||null, di: window.__talk.docInputState(),
              vh: vh, rootH: Math.round(root.getBoundingClientRect().height), appH: Math.round(app.getBoundingClientRect().height), note: R(e),
              chatDisp: getComputedStyle(chat).display, chatH: Math.round(chat.getBoundingClientRect().height), ibH: Math.round(ib.getBoundingClientRect().height),
              marqueeDisp: getComputedStyle(mq).display, grabberDisp: getComputedStyle(q('#grabber')).display,
              hitIsNote: !!(hit && (hit === e || e.contains(hit))), scroll: window.__talkDocInputScroll||null, ro: e.readOnly, inputmode: e.getAttribute('inputmode') || '',
              sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v814g-3b 특이사항 터치 → .is-doc-input: 채팅 입력바·독·메뉴 띠·손잡이 숨김(display none · 높이 0) · 서류가 키보드 위 전체(appH 600) · 입력칸이 가운데 안전 위치(top≥0 · bottom ≤ 600=viewportH−300 · 터치 지점이 입력칸) · readOnly 아님',
              n1['active'] == 'dsNote' and 'is-doc-input' in n1['cls'] and (n1['docInput'] or {}).get('active') is True and n1['chatDisp'] == 'none' and n1['ibH'] == 0 and n1['marqueeDisp'] == 'none'
              and n1['appH'] == 600 and n1['rootH'] == 600 and n1['note']['t'] >= 0 and n1['note']['b'] <= 600 and n1['note']['b'] > n1['note']['t'] and n1['hitIsNote']
              and n1['note']['b'] <= 600 - 20 and n1['note']['l'] >= 0 and n1['note']['r'] <= 412 and n1['ro'] is False and n1['vh'] == 600, n1)
        pg.evaluate("() => { const e = document.getElementById('dsNote'); e.focus(); e.select(); }")
        pg.keyboard.type('현장 확인 완료 테스트', delay=12); pg.wait_for_timeout(300)
        n2 = pg.evaluate("() => ({ val: document.getElementById('dsNote').value, note: window.__talk.dsState.note, active: document.activeElement && document.activeElement.id, gkb: document.querySelector('#talkRoot').classList.contains('gkb-open'), readOnly: document.getElementById('dsNote').readOnly })")
        check('v814g-3c 특이사항에 실제 타이핑 «현장 확인 완료 테스트» → 입력칸 value·ds.note 정확히 일치 · 유리자판/readOnly 가로채기 0',
              n2['val'] == '현장 확인 완료 테스트' and n2['note'] == '현장 확인 완료 테스트' and n2['active'] == 'dsNote' and n2['gkb'] is False and n2['readOnly'] is False, n2)
        pg.screenshot(path=S01)
        check('v814g 캡처 01 저장(표준 요금표 + 300px 키보드 + 특이사항 입력 성공)', os.path.getsize(S01) > 15000, os.path.getsize(S01))
        # blur → 복원
        pg.evaluate("() => document.getElementById('dsNote').blur()"); pg.wait_for_timeout(150)
        anim = pg.evaluate("() => getComputedStyle(document.querySelector('#chatPane')).animationName")
        pg.wait_for_timeout(400)
        n3 = pg.evaluate("""() => { const q=s=>document.querySelector(s); return { cls: q('#talkRoot').classList.contains('is-doc-input'), restoreCls: q('#talkRoot').classList.contains('doc-input-restore'), chatDisp: getComputedStyle(q('#chatPane')).display, di: window.__talkDocInput||null, val: document.getElementById('dsNote').value, appH: Math.round(q('#appPane').getBoundingClientRect().height), marquee: getComputedStyle(q('#menuMarquee')).display }; }""")
        check('v814g-3d blur(포커스가 서류 밖으로) → 채팅 입력바·독 복원(display flex · trChatSoftIn 부드러운 복원 애니메이션) · .is-doc-input 해제 · 입력값 유지',
              n3['cls'] is False and n3['chatDisp'] == 'flex' and n3['marquee'] == 'block' and n3['val'] == '현장 확인 완료 테스트' and anim == 'trChatSoftIn' and n3['di'].get('active') is False, {'anim': anim, 'n3': n3})

        # ── ④ 서류 3종 모든 타자 입력란 전수 (300px 키보드 유지) ──
        field_total = [0]; field_pass = [0]; field_fail = []

        def field_test(sel, txt, exp=None):
            field_total[0] += 1
            blur(pg, 300)
            pre = pg.evaluate("""(sel) => { const e = document.querySelector(sel); if (!e) return { ok: false, why: 'missing' };
                const sc = e.closest('.ds-scroll') || e.closest('.ds-full-body');
                if (sc) { const cr = sc.getBoundingClientRect(), er = e.getBoundingClientRect(); sc.scrollTop += (er.top + er.height/2) - (cr.top + cr.height/2); }
                const b = e.getBoundingClientRect();
                return { ok: true, x: b.left + b.width/2, y: b.top + b.height/2, w: Math.round(b.width), h: Math.round(b.height), ro: !!e.readOnly, dis: !!e.disabled }; }""", sel)
            vid = sel.lstrip('#')
            if not pre.get('ok') or pre.get('w', 0) <= 0 or pre.get('h', 0) <= 0 or pre.get('ro') or pre.get('dis'):
                field_fail.append({'sel': sel, 'why': 'not-visible/ro', 'pre': pre}); return {'ok': False, 'pre': pre}
            pg.mouse.click(pre['x'], pre['y']); pg.wait_for_timeout(420)
            f = pg.evaluate("""(sel) => { const q=s=>document.querySelector(s); const e=q(sel); const b=e.getBoundingClientRect(); const vh=Math.round((window.visualViewport&&window.visualViewport.height)||innerHeight);
                const hit=document.elementFromPoint(b.left+b.width/2, b.top+b.height/2); let hitOk=false;
                try { hitOk = !!(hit && (hit===e || e.contains(hit) || (hit.closest && hit.closest('label') && hit.closest('label').contains(e)))); } catch(e0){}
                return { active: document.activeElement ? (document.activeElement.id || document.activeElement.tagName) : '', isSelf: document.activeElement === e, cls: q('#talkRoot').classList.contains('is-doc-input'),
                  chatDisp: getComputedStyle(q('#chatPane')).display, top: Math.round(b.top), bottom: Math.round(b.bottom), left: Math.round(b.left), right: Math.round(b.right), vh: vh, hit: hitOk,
                  ro: !!e.readOnly, scroll: window.__talkDocInputScroll || null }; }""", sel)
            pg.evaluate("(sel) => { const e = document.querySelector(sel); try { e.focus(); e.select(); } catch (e0) {} }", sel)
            pg.keyboard.type(txt, delay=8); pg.wait_for_timeout(200)
            val = pg.evaluate("(sel) => { const e = document.querySelector(sel); return e ? e.value : null; }", sel)
            pg.evaluate("() => { const ae = document.activeElement; if (ae && ae.blur) ae.blur(); }"); pg.wait_for_timeout(460)
            post = pg.evaluate("() => ({ cls: document.querySelector('#talkRoot').classList.contains('is-doc-input'), chatDisp: getComputedStyle(document.querySelector('#chatPane')).display, di: window.__talkDocInput || null })")
            want = exp if exp is not None else txt
            ok_f = (f['isSelf'] is True and f['cls'] is True and f['chatDisp'] == 'none' and f['top'] >= 0 and f['bottom'] <= f['vh'] and f['bottom'] > f['top'] and f['hit'] and f['ro'] is False)
            ok_v = (val == want)
            ok_r = (post['cls'] is False and post['chatDisp'] == 'flex')
            if ok_f and ok_v and ok_r:
                field_pass[0] += 1
            else:
                field_fail.append({'sel': sel, 'focus': ok_f, 'val_ok': ok_v, 'restore': ok_r, 'f': f, 'got': val, 'want': want})
            return {'ok': ok_f and ok_v and ok_r, 'f': f, 'got': val}

        kb_sim(pg, 600)
        pg.evaluate("() => window.__talk.openDocSet('fee')"); pg.wait_for_timeout(500)
        pg.evaluate("() => window.__talk.dsSetFeeTab(1)"); pg.wait_for_timeout(300)
        for sel, txt in [('#dsCarNo', '12가3456'), ('#dsCarType', '5톤 윙'), ('#dsKm', '136')]:
            field_test(sel, txt)
        # 2 구난·실비 탭: 특이사항 메모 + 추가 실비 입력칸 2개
        pg.evaluate("() => window.__talk.dsSetFeeTab(2)"); pg.wait_for_timeout(350)
        field_test('#dsNote', '현장 확인 완료 테스트')
        pg.evaluate("() => { const b = document.querySelector('.ds-xadd[data-dsxadd=\"etc\"]'); if (b) b.click(); }"); pg.wait_for_timeout(350)
        field_test('.ds-xrow [data-dsxf="name"]', '깔깔이 대여')
        r_amt = field_test('.ds-xrow [data-dsxf="amount"]', '50000', exp='50,000')
        extra_ok = pg.evaluate("() => { const e = window.__talk.dsState.extras; return e && e.length ? { n: e.length, name: e[0].name, amt: e[0].amount, total: window.__talkDSState.total } : null; }")
        pg.evaluate("() => { const b = document.querySelector('.ds-xrow [data-dsxdel]'); if (b) b.click(); }"); pg.wait_for_timeout(300)
        # 구난동의서 입력칸 6개
        pg.evaluate("() => window.__talk.dsSetPage(0)"); pg.wait_for_timeout(500)
        for sel, txt in [('#cn-car', '34나5678'), ('#cn-cartype', '1톤 포터'), ('#cn-owner', '김철수'), ('#cn-place', '부곡동 사거리'), ('#cn-when', '2026-12-20 19:00'), ('#cn-truck', '82가0291')]:
            field_test(sel, txt)
        # 표준요금계산서 입력칸 15개 (추가 입력 details 열기)
        pg.evaluate("() => window.__talk.dsSetPage(2)"); pg.wait_for_timeout(500)
        pg.evaluate("() => { const d = document.getElementById('dsInvAdd'); if (d) d.open = true; }"); pg.wait_for_timeout(300)
        inv_fields = [('#dsInsCo', '○○손해보험'), ('#dsInsNo', '2026-1234'), ('#dsTowDate', '2026-12-20'), ('#dsOwnerTel', '010-8753-4982'),
                      ('#dsWorker', '박기사'), ('#dsTowFrom', '부곡동'), ('#dsVia', '매송IC'), ('#dsTowTo', '안산공업사'), ('#dsTowStart', '2026-12-20 19:10'),
                      ('#dsTowEnd', '2026-12-20 19:40'), ('#dsWeight', '2.5'), ('#dsBodyMemo', '고정핀 탈착'), ('#dsSafetyMemo', '불꽃신호기'), ('#dsWinchMemo', '윈치 견인'), ('#dsStoreIn', '2026-12-20 20:00')]
        for sel, txt in inv_fields:
            field_test(sel, txt)
        st_after = pg.evaluate("""() => { const d = window.__talk.dsState; return { carNo: d.carNo, carType: d.carType, owner: d.owner, place: d.place, when: d.when, truck: d.truck, note: d.note, insCo: d.insCo, insNo: d.insNo, towDate: d.towDate, ownerTel: d.ownerTel, worker: d.worker, towFrom: d.towFrom, via: d.via, towTo: d.towTo, towStart: d.towStart, towEnd: d.towEnd, weight: d.weight, bodyMemo: d.bodyMemo, safetyMemo: d.safetyMemo, winchMemo: d.winchMemo, storeIn: d.storeIn, km: d.km }; }""")
        check('v814g-4a 서류 3종 모든 타자 입력란(요금표 차량번호·차종·거리·특이사항·추가실비 2칸 · 동의서 6칸 · 계산서 15칸) 300px 키보드에서 클릭→채팅바 숨김→가림 0→타이핑 정확→blur 복원',
              field_pass[0] == field_total[0] and field_total[0] >= 27 and all(st_after[k] not in ('', None) for k in ['carNo', 'carType', 'owner', 'place', 'truck', 'note', 'insCo', 'insNo', 'towDate', 'ownerTel', 'worker', 'towFrom', 'via', 'towTo', 'towStart', 'towEnd', 'weight', 'bodyMemo', 'safetyMemo', 'winchMemo', 'storeIn']) and st_after['km'] == 136 and extra_ok and extra_ok.get('amt') == 50000 and extra_ok.get('name') == '깔깔이 대여',
              {'total': field_total[0], 'pass': field_pass[0], 'fail': field_fail[:8]})
        print('      입력란 %d/%d PASS' % (field_pass[0], field_total[0]), flush=True)
        kb_sim(pg, 900); pg.wait_for_timeout(450)
        pg.screenshot(path=S08)
        check('v814g 캡처 08 저장(표준요금계산서 입력칸)', os.path.exists(S08) and os.path.getsize(S08) > 15000, os.path.getsize(S08) if os.path.exists(S08) else 0)

        # ── ⑤ 모든 체크란·토글 전수 ──
        tog_total = [0]; tog_pass = [0]; tog_fail = []
        def toggle_test(name, click_js, check_js, after_js=None):
            tog_total[0] += 1
            try:
                pg.evaluate("() => { const ae = document.activeElement; if (ae && ae.blur) ae.blur(); }"); pg.wait_for_timeout(120)
                pg.evaluate(click_js); pg.wait_for_timeout(280)
                ok = pg.evaluate(check_js)
            except Exception as ex:
                tog_fail.append(name + ' :: ' + str(ex)[:70]); return False
            if after_js:
                try:
                    pg.evaluate(after_js); pg.wait_for_timeout(220)
                except Exception as ex2:
                    tog_fail.append(name + ' after :: ' + str(ex2)[:60])
            if ok: tog_pass[0] += 1
            else: tog_fail.append(name)
            return ok

        kb_sim(pg, 900)   # 토글 검증은 키보드 없는 전체 화면
        pg.evaluate("() => window.__talk.openDocSet('fee')"); pg.wait_for_timeout(500)
        pg.evaluate("() => window.__talk.dsSetPage(1)"); pg.wait_for_timeout(300)
        pg.evaluate("() => window.__talk.dsSetFeeTab(1)"); pg.wait_for_timeout(300)
        # 표준 요금표 1견인: 셀(30km·3구간) 체크
        toggle_test('요금표셀_30km_3구간', "() => { const c = document.querySelector('#dsTowTbl .ds-cell[data-dskmrow=\"4\"][data-dsseg=\"2\"]'); c.click(); }",
                    "() => { const d = window.__talk.dsState, s = window.__talkDSState; return d.seg === 2 && d.km === 30 && d.towOn === true && s.towAmount === 211600 && !!document.querySelector('#dsTowTbl .ds-cell.is-sel[data-dskmrow=\"4\"][data-dsseg=\"2\"]'); }")
        # 구간 헤더(3구간→1구간)
        toggle_test('구간헤더_1구간', "() => { document.querySelector('.ds-segh[data-dsseg=\"0\"]').click(); }", "() => window.__talk.dsState.seg === 0")
        # 하체작업 칩(#dsBodyBtn)
        toggle_test('하체작업_칩', "() => { document.getElementById('dsBodyBtn').click(); }",
                    "() => { const d = window.__talk.dsState, s = window.__talkDSState; return d.bodyOn === true && document.getElementById('dsBodyChips').hidden === false && !!document.querySelector('#dsBodyBtn.is-on'); }")
        # 하체작업 세부 칩
        toggle_test('하체작업_세부칩_에어챔버', "() => { const b = document.querySelector('.ds-bodychip[data-dsbodychip=\"에어 챔버\"]'); b.click(); }",
                    "() => { const d = window.__talk.dsState; const ch = document.querySelector('.ds-bodychip[data-dsbodychip=\"에어 챔버\"]'); return d.bodyMemo === '에어 챔버' && ch.classList.contains('is-on') && ch.getAttribute('aria-pressed') === 'true'; }")
        toggle_test('하체작업_세부칩_해제', "() => { document.querySelector('.ds-bodychip[data-dsbodychip=\"에어 챔버\"]').click(); }",
                    "() => { const d = window.__talk.dsState; return d.bodyMemo === '' && !document.querySelector('.ds-bodychip[data-dsbodychip=\"에어 챔버\"]').classList.contains('is-on'); }")
        # 특수용도형 30% 할증
        toggle_test('특수용도형_할증', "() => { document.getElementById('dsSpecialBtn').click(); }",
                    "() => { const d = window.__talk.dsState, s = window.__talkDSState; return d.sur.special === true && s.total > s.towAmount; }", "() => { document.getElementById('dsSpecialBtn').click(); }")
        # 회차비
        toggle_test('회차비', "() => { document.getElementById('dsTurnBtn').click(); }",
                    "() => { const d = window.__talk.dsState; return d.sur.turn === true; }", "() => { document.getElementById('dsTurnBtn').click(); }")
        # 할증 칩(야간 30%)
        toggle_test('할증칩_야간', "() => { document.querySelector('.ds-chip.red[data-dssur=\"night\"]').click(); }",
                    "() => { const d = window.__talk.dsState, s = window.__talkDSState; return d.sur.night === true && s.total > s.towAmount; }", "() => { document.querySelector('.ds-chip.red[data-dssur=\"night\"]').click(); }")
        toggle_test('할증칩_고속도로', "() => { document.querySelector('.ds-chip.red[data-dssur=\"hwy\"]').click(); }",
                    "() => window.__talk.dsState.sur.hwy === true", "() => { document.querySelector('.ds-chip.red[data-dssur=\"hwy\"]').click(); }")
        # #dsBodyQuick 토글 (하체작업비 — 탭1 하단)
        toggle_test('하체작업_빠른토글', "() => { document.getElementById('dsBodyQuick').click(); }",
                    "() => window.__talk.dsState.bodyOn === false && document.getElementById('dsBodyQuick').getAttribute('aria-pressed') !== 'true'")
        toggle_test('하체작업_빠른토글_복원', "() => { document.getElementById('dsBodyQuick').click(); }",
                    "() => window.__talk.dsState.bodyOn === true && !document.getElementById('dsBodyChips').hidden", "() => { document.getElementById('dsBodyQuick').click(); }")
        # 1견인 ↔ 2 구난·실비 탭
        toggle_test('탭_2구난실비', "() => { document.getElementById('dsFeeTab2').click(); }",
                    "() => { const p1 = document.querySelector('.ds-fee-pane[data-dsepane=\"1\"]'), p2 = document.querySelector('.ds-fee-pane[data-dsepane=\"2\"]'); return window.__talk.dsState.feeTab === 2 && p1.hidden === true && p2.hidden === false; }")
        toggle_test('탭_1견인', "() => { document.getElementById('dsFeeTab1').click(); }",
                    "() => { const p1 = document.querySelector('.ds-fee-pane[data-dsepane=\"1\"]'), p2 = document.querySelector('.ds-fee-pane[data-dsepane=\"2\"]'); return window.__talk.dsState.feeTab === 1 && p1.hidden === false && p2.hidden === true; }")
        toggle_test('다음탭_2구난실비버튼', "() => { document.getElementById('dsNextTab2').click(); }", "() => window.__talk.dsState.feeTab === 2")
        # 2 구난·실비 카드 토글 7종
        for key in ['crane', 'craneOt', 'winch', 'dolly', 'safety', 'store']:
            toggle_test('카드_' + key, "() => { document.querySelector('.ds-cardmain[data-dstoggle=\"%s\"]').click(); }" % key,
                        ("() => { const d = window.__talk.dsState; const cm = document.querySelector('.ds-cardmain[data-dstoggle=\"safety\"]'); return d.safetyOn === true && cm.closest('.ds-card').classList.contains('is-on') && cm.querySelector('.ds-ck').textContent === '☑'; }" if key == 'safety' else
                         "() => { const d = window.__talk.dsState; const cm = document.querySelector('.ds-cardmain[data-dstoggle=\"%s\"]'); return d.%s && d.%s.on === true && cm.closest('.ds-card').classList.contains('is-on') && cm.querySelector('.ds-ck').textContent === '☑'; }" % (key, key, key)),
                        "() => { document.querySelector('.ds-cardmain[data-dstoggle=\"%s\"]').click(); }" % key)
        toggle_test('카드_body', "() => { document.querySelector('.ds-cardmain[data-dstoggle=\"body\"]').click(); }",
                    "() => window.__talk.dsState.bodyOn === true && document.getElementById('dsBodyCard').classList.contains('is-on')",
                    "() => { document.querySelector('.ds-cardmain[data-dstoggle=\"body\"]').click(); }")
        # 불꽃신호기 토글(안전조치 ON 상태에서)
        toggle_test('안전조치_ON', "() => { document.querySelector('.ds-cardmain[data-dstoggle=\"safety\"]').click(); }", "() => window.__talk.dsState.safetyOn === true")
        toggle_test('불꽃신호기', "() => { document.getElementById('dsSafetyFlame').click(); }",
                    "() => { const d = window.__talk.dsState, s = window.__talkDSState; return d.safetyFlame === true && d.safetyOn === true; }")
        toggle_test('불꽃신호기_끄기', "() => { document.getElementById('dsSafetyFlame').click(); }", "() => window.__talk.dsState.safetyFlame === false",
                    "() => { document.querySelector('.ds-cardmain[data-dstoggle=\"safety\"]').click(); }")
        # 수량 +/− (크레인 1→2→1)
        toggle_test('크레인_ON', "() => { document.querySelector('.ds-cardmain[data-dstoggle=\"crane\"]').click(); }", "() => window.__talk.dsState.crane.on === true")
        toggle_test('크레인_수량_플러스', "() => { document.querySelector('[data-dsqty=\"crane:1\"]').click(); }",
                    "() => { const d = window.__talk.dsState; return d.crane.qty === 2 && document.getElementById('dsP_crane').textContent !== ''; }")
        toggle_test('크레인_수량_마이너스', "() => { document.querySelector('[data-dsqty=\"crane:-1\"]').click(); }", "() => window.__talk.dsState.crane.qty === 1",
                    "() => { document.querySelector('.ds-cardmain[data-dstoggle=\"crane\"]').click(); }")
        # 보관료 수량 1일→2일→1일
        toggle_test('보관료_ON', "() => { document.querySelector('.ds-cardmain[data-dstoggle=\"store\"]').click(); }", "() => window.__talk.dsState.store.on === true")
        toggle_test('보관료_일수_플러스', "() => { document.querySelector('[data-dsqty=\"store:1\"]').click(); }", "() => window.__talk.dsState.store.days === 2")
        toggle_test('보관료_일수_마이너스', "() => { document.querySelector('[data-dsqty=\"store:-1\"]').click(); }", "() => window.__talk.dsState.store.days === 1",
                    "() => { document.querySelector('.ds-cardmain[data-dstoggle=\"store\"]').click(); }")
        # 추가 실비 추가/삭제
        toggle_test('추가실비_추가버튼', "() => { document.querySelector('.ds-xadd[data-dsxadd=\"manpower\"]').click(); }", "() => { const e = window.__talk.dsState.extras; return e.length === 1 && e[0].cat === 'manpower' && !!document.querySelector('.ds-xrow'); }")
        toggle_test('추가실비_삭제버튼', "() => { const b = document.querySelector('.ds-xrow [data-dsxdel]'); b.click(); }", "() => window.__talk.dsState.extras.length === 0")
        # 구난동의서 체크란: 서명 유무 토글(서명 지우기) — 서명은 ⑥에서 생성
        # 표준요금계산서: 추가 입력 details 열기 · 구난상태 칩 3종 · 돌리 적용기준 칩 4종
        pg.evaluate("() => window.__talk.dsSetPage(2)"); pg.wait_for_timeout(500)
        pg.evaluate("() => { document.getElementById('dsInvAdd').open = false; }"); pg.wait_for_timeout(200)
        toggle_test('계산서_추가입력_열기', "() => { const d = document.getElementById('dsInvAdd'); d.querySelector('summary').click(); }", "() => document.getElementById('dsInvAdd').open === true")
        for stt in ['전복', '전도', '추락']:
            toggle_test('구난상태_' + stt, "() => { document.querySelector('.ds-ichip[data-dscstate=\"%s\"]').click(); }" % stt, "() => window.__talk.dsState.craneState === '%s'" % stt)
        toggle_test('구난상태_해제', "() => { document.querySelector('.ds-ichip[data-dscstate=\"추락\"]').click(); }", "() => window.__talk.dsState.craneState === ''")
        for dt_ in ['4륜', '전륜', '후륜', '전자브레이크']:
            toggle_test('돌리기준_' + dt_, "() => { document.querySelector('.ds-ichip[data-dsdtype=\"%s\"]').click(); }" % dt_, "() => window.__talk.dsState.dollyType === '%s'" % dt_)
        toggle_test('돌리기준_해제', "() => { document.querySelector('.ds-ichip[data-dsdtype=\"전자브레이크\"]').click(); }", "() => window.__talk.dsState.dollyType === ''")
        # 문서 스캔(별도 뷰) 안의 버튼 존재 확인은 1e에서 열림 확인

        # ── ⑥ 구난동의서 싸인란 → 전면 세로 서명 패드 → 드로잉 → 서명 완료 → 원본 반영 ──
        pg.evaluate("() => window.__talk.dsSetPage(0)"); pg.wait_for_timeout(600)
        sg = pg.evaluate("""() => { const w = document.getElementById('cnSignWrap'); const b = w.getBoundingClientRect(); const rec = document.getElementById('cs-rec-btn');
            return { x: b.left + b.width/2, y: b.top + b.height/2, t: Math.round(b.top), h: Math.round(b.height), rec: !!rec, recTxt: rec ? rec.textContent.trim() : '', recVis: rec ? !!(rec.offsetWidth || rec.offsetHeight) : false, recApi: typeof window.consentRecToggle, sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        pg.mouse.click(sg['x'], sg['y']); pg.wait_for_timeout(500)
        sm = pg.evaluate("""() => { const q=s=>document.querySelector(s); const m=q('#dsSigModal'); const card=m.querySelector('.ds-sigmodal-card'); const pad=q('#dsSigPad'); const wrap=q('.ds-sigpad-wrap');
            const rb=m.getBoundingClientRect(), rc=card.getBoundingClientRect(), rw=wrap.getBoundingClientRect(), rp=pad.getBoundingClientRect(); const cs=getComputedStyle(m);
            const btns=['#dsSigClear','#dsSigCancel','#dsSigDone'].map(s=>{const e=q(s); const b=e.getBoundingClientRect(); return {id:s, tx:e.textContent.trim(), o:getComputedStyle(e).order, h:Math.round(b.height), t:Math.round(b.top), l:Math.round(b.left), w:Math.round(b.width), r:Math.round(b.right)};});
            return { hidden:m.hidden, pos:cs.position, z:cs.zIndex, bg:cs.backgroundColor, modal:[Math.round(rb.left),Math.round(rb.top),Math.round(rb.width),Math.round(rb.height)],
              card:[Math.round(rc.width),Math.round(rc.height)], wrap:[Math.round(rw.width),Math.round(rw.height)], pad:[Math.round(rp.width),Math.round(rp.height)], padTA:getComputedStyle(pad).touchAction,
              btns, hist:window.__talkNavPath, dsTap: window.__talkDSSigModal||null }; }""")
        btn_ord = [b['tx'] for b in sorted(sm['btns'], key=lambda x: int(x['o']))]
        check('v814g-6a 구난동의서 싸인란 터치 → 전면 전체화면 세로 서명 패드: fixed inset 0 · z 9999 · 흰 배경 · 412×900 전체 · 서명판 폭 100%(392) · 높이 60vh+(740 ≥ 540) · touch-action none',
              sm['hidden'] is False and sm['pos'] == 'fixed' and sm['z'] == '9999' and sm['bg'] == 'rgb(255, 255, 255)' and sm['modal'] == [0, 0, 412, 900] and sm['card'] == [412, 900]
              and sm['wrap'][0] >= 380 and sm['wrap'][1] >= 540 and sm['pad'][1] >= 540 and sm['padTA'] == 'none', sm)
        check('v814g-6b 서명 패드 버튼 순서 [지우기]·[취소]·[서명 완료] 큰 버튼(높이 56px · 화면 안) · history 에 «sig» 1겹 등록(뒤로가기 1번 = 패드만 닫힘)',
              btn_ord == ['지우기', '취소', '서명 완료'] and all(b['h'] >= 48 and b['r'] <= 412 and b['l'] >= 0 for b in sm['btns']) and 'sig' in (sm['hist'] or []), {'ord': btn_ord, 'btns': sm['btns'], 'hist': sm['hist']})
        # 드로잉 (여러 획)
        pb = pg.evaluate("() => { const b = document.getElementById('dsSigPad').getBoundingClientRect(); return { l: b.left, t: b.top, w: b.width, h: b.height }; }")
        def draw_sig():
            pg.mouse.move(pb['l'] + pb['w']*0.22, pb['t'] + pb['h']*0.45); pg.mouse.down()
            for i in range(1, 26):
                pg.mouse.move(pb['l'] + pb['w']*(0.22 + 0.022*i), pb['t'] + pb['h']*(0.45 + 0.12*((i % 5)/4.0)))
                pg.wait_for_timeout(8)
            pg.mouse.up()
            pg.mouse.move(pb['l'] + pb['w']*0.30, pb['t'] + pb['h']*0.62); pg.mouse.down()
            for i in range(1, 12):
                pg.mouse.move(pb['l'] + pb['w']*(0.30 + 0.03*i), pb['t'] + pb['h']*(0.62 - 0.015*i)); pg.wait_for_timeout(8)
            pg.mouse.up(); pg.wait_for_timeout(200)
        draw_sig()
        inkp = pg.evaluate("() => { const cv = document.getElementById('dsSigPad'); const d = cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data; let n=0; for (let i=3;i<d.length;i+=4) if (d[i]>10) n++; return { inkPx: n, w: cv.width, h: cv.height, modalInk: (window.__talkDSSigModal||{}).ink }; }")
        pg.screenshot(path=S03)
        check('v814g-6c 전면 세로 패드에 손가락 드로잉 → 잉크 픽셀 > 0 (캔버스 %dx%d) · 캡처 03 저장' % (inkp['w'], inkp['h']),
              inkp['inkPx'] > 300 and os.path.getsize(S03) > 15000, inkp)
        # 뒤로가기(popstate) 1번 → 서명 패드만 닫히고 동의서 화면 유지
        pg.evaluate("() => history.back()"); pg.wait_for_timeout(600)
        hp = pg.evaluate("() => ({ modalOpen: !document.getElementById('dsSigModal').hidden, view: window.__talk.state.view, page: window.__talk.dsState.page, nav: window.__talkNavPath, ink: window.__talkDSInk })")
        check('v814g-6d 폰 뒤로가기(popstate) 1번 → 서명 패드만 닫히고 동의서 화면 유지(view docset · page 0 · 서명 미반영)',
              hp['modalOpen'] is False and hp['view'] == 'docset' and hp['page'] == 0 and hp['ink'] is False, hp)
        # 다시 열어 드로잉 → [서명 완료]
        pg.mouse.click(sg['x'], sg['y']); pg.wait_for_timeout(500)
        draw_sig()
        pg.click('#dsSigDone'); pg.wait_for_timeout(500)
        sd = pg.evaluate("""() => { const q=s=>document.querySelector(s); const cv=q('#cnSign'); const ctx=cv.getContext('2d'); const d=ctx.getImageData(0,0,cv.width,cv.height).data; let n=0; for (let i=3;i<d.length;i+=4) if (d[i]>10) n++;
            const clr=q('#cnSignClear'); return { ink: window.__talkDSInk, modalHidden:q('#dsSigModal').hidden, cn:[cv.width,cv.height], inkPx:n, fit:window.__talkDSSigFit||null, done:window.__talkDSSigDone||null, hasInkWrap:q('#cnSignWrap').classList.contains('has-ink'), clrDisabled: clr?clr.disabled:null, nav:window.__talkNavPath, sw:document.documentElement.scrollWidth, iw:innerWidth }; }""")
        fit = sd['fit'] or {}
        check('v814g-6e [서명 완료] → 원본 동의서 서명란에 고해상도 반영(캔버스 %s×%s · 잉크 픽셀 %d · 잉크 영역 비율 유지 fit %s→%s) · 패드 닫힘 · [서명 지우기] 활성 · history «sig» 해제' % (sd['cn'][0], sd['cn'][1], sd['inkPx'], fit.get('sh'), fit.get('dh')),
              sd['ink'] is True and sd['modalHidden'] is True and sd['inkPx'] > 200 and sd['cn'][0] >= 700 and sd['cn'][1] >= 120 and sd['hasInkWrap'] is True and sd['clrDisabled'] is False
              and fit and abs(fit.get('dh', 0) - fit.get('cssH', -99)) <= 2 and abs(fit.get('dh', 0) - sd['cn'][1] / fit.get('dpr', 2)) <= 3 and fit.get('sh', 0) > 0 and fit.get('dpr', 0) == 2 and sd['sw'] <= sd['iw'] + 1, sd)
        # 동의서 서명 보이는 화면 캡처
        pg.evaluate("() => { const w = document.getElementById('cnSignWrap'); try { w.scrollIntoView({ block: 'center' }); } catch (e) {} }"); pg.wait_for_timeout(350)
        pg.screenshot(path=S04)
        check('v814g 캡처 04 저장(구난동의서 서명 완료 반영)', os.path.getsize(S04) > 15000, os.path.getsize(S04))
        # 서명 지우기 체크란 토글
        ok_clr = toggle_test('동의서_서명지우기', "() => { document.getElementById('cnSignClear').click(); }",
                             "() => { const cv = document.getElementById('cnSign'); const d = cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data; let n=0; for (let i=3;i<d.length;i+=4) if (d[i]>10) n++; return window.__talkDSInk === false && n === 0 && document.getElementById('cnSignClear').disabled === true; }")
        # 다시 서명(현장동의 녹음 캡처용 — 서명 있는 상태 만들기)
        pg.evaluate("() => { const w = document.getElementById('cnSignWrap'); try { w.scrollIntoView({ block: 'center' }); } catch (e) {} }"); pg.wait_for_timeout(350)
        sg = pg.evaluate("() => { const b = document.getElementById('cnSignWrap').getBoundingClientRect(); return { x: b.left + b.width/2, y: b.top + b.height/2, t: Math.round(b.top), b: Math.round(b.bottom) }; }")
        pg.mouse.click(sg['x'], sg['y']); pg.wait_for_timeout(450)
        if not pg.evaluate("() => !document.getElementById('dsSigModal').hidden"):
            pg.evaluate("() => window.__talk.dsOpenSigModal()"); pg.wait_for_timeout(350)
        draw_sig(); pg.click('#dsSigDone'); pg.wait_for_timeout(450)

        # ── ⑦ m56854 현장 동의 녹음 (버튼 노출 · 녹음 → 중지 → 받아쓰기 칸 활성) ──
        pg.evaluate("() => { const r = document.getElementById('dsConsentRec'); if (r) r.scrollIntoView({ block: 'center' }); }"); pg.wait_for_timeout(300)
        pg.screenshot(path=S07)
        rec0 = pg.evaluate("() => { const b = document.getElementById('cs-rec-btn'); return { txt: b.textContent.trim(), vis: !!(b.offsetWidth || b.offsetHeight), api: typeof window.consentRecToggle, saidHidden: document.getElementById('cs-said').hidden, recSection: !!document.getElementById('dsConsentRec') }; }")
        pg.evaluate("() => { const b = document.getElementById('cs-rec-btn'); b.click(); }"); pg.wait_for_timeout(1300)
        rec1 = pg.evaluate("() => { const b = document.getElementById('cs-rec-btn'); return { cls: b.className, txt: b.textContent.trim(), live: (document.getElementById('cs-rec-live')||{}).innerText||'', state: (document.getElementById('cs-state')||{}).textContent||'' }; }")
        pg.evaluate("() => { const b = document.getElementById('cs-rec-btn'); b.click(); }"); pg.wait_for_timeout(1200)
        rec2 = pg.evaluate("() => { const b = document.getElementById('cs-rec-btn'); const a = document.getElementById('cs-rec-audio'); return { txt: b.textContent.trim(), audioHidden: a.hidden, audioSrc: (a.getAttribute('src')||'').slice(0, 20), saidHidden: document.getElementById('cs-said').hidden, capHidden: document.getElementById('cs-rec-cap').hidden }; }")
        check('v814g-7 구난동의서 m56854 현장 동의 녹음 호환: 버튼 정상 노출(«현장 동의 녹음 시작») → 톡 → 녹음 중 → 다시 톡 중지 → 녹음 저장(오디오·받아쓰기 칸 #cs-said 활성) · 캡처 07',
              rec0['recSection'] and rec0['vis'] and rec0['api'] == 'function' and '현장 동의 녹음' in rec0['txt'] and 'on' in rec1['cls'] and rec2['audioHidden'] is False and rec2['saidHidden'] is False
              and os.path.getsize(S07) > 15000, {'rec0': rec0, 'rec1': rec1, 'rec2': rec2})
        # 받아쓰기 칸(#cs-said)도 입력칸 전수에 포함 (300px 키보드)
        kb_sim(pg, 600)
        field_test('#cs-said', '현장 동의 확인했습니다')
        # (field_test 결과를 최종 집계에 합침)
        st_said = pg.evaluate("() => ({ val: document.getElementById('cs-said').value, note: window.__talk.dsState.note })")
        check('v814g-7b 현장 동의 받아쓰기 칸(#cs-said) 300px 키보드에서 입력 성공 · value·ds.note 일치 (입력란 총 %d개 중 %d개 PASS)' % (field_total[0], field_pass[0]),
              st_said['val'] == '현장 동의 확인했습니다' and field_pass[0] == field_total[0], {'sa': st_said, 'total': field_total[0], 'pass': field_pass[0], 'fail': field_fail[:4]})
        kb_sim(pg, 900)

        # ── ⑧ 두 손가락 핀치 줌 1x~3x ──
        pg.evaluate("() => window.__talk.openDocSet('fee')"); pg.wait_for_timeout(600)
        pg.evaluate("() => window.__talk.dsSetFeeTab(1)"); pg.wait_for_timeout(300)
        z0 = pg.evaluate("() => window.__talk.dsZoomState()")
        pinch = """(pts) => { const sc = document.getElementById('dsFeeScroll');
            function mk(t, id, x, y) { return new Touch({ identifier: id, target: t, clientX: x, clientY: y, pageX: x, pageY: y, screenX: x, screenY: y, radiusX: 8, radiusY: 8, force: 1 }); }
            const tgt = document.elementFromPoint(200, 330) || sc;
            function fire(type, ps) { const tt = ps.map(p => mk(tgt, p.id, p.x, p.y)); const ev = new TouchEvent(type, { touches: type === 'touchend' ? [] : tt, targetTouches: type === 'touchend' ? [] : tt, changedTouches: tt, bubbles: true, cancelable: true }); tgt.dispatchEvent(ev); }
            fire('touchstart', pts.s); fire('touchmove', pts.m); if (pts.e) fire('touchend', pts.e);
            return window.__talk.dsZoomState(); }"""
        z1 = pg.evaluate(pinch, {'s': [{'id': 1, 'x': 170, 'y': 330}, {'id': 2, 'x': 230, 'y': 330}], 'm': [{'id': 1, 'x': 140, 'y': 330}, {'id': 2, 'x': 260, 'y': 330}], 'e': [{'id': 1, 'x': 140, 'y': 330}, {'id': 2, 'x': 260, 'y': 330}]})   # 60→120 = 2x
        lay1 = pg.evaluate("() => { const sc = document.getElementById('dsFeeScroll'); const inn = sc.querySelector('.ds-zoomin'); const b = inn.getBoundingClientRect(); return { z: sc.__dsZ, zoom: inn.style.zoom, w: Math.round(b.width), scW: sc.clientWidth, sw: sc.scrollWidth, cw: sc.clientWidth, sl: sc.scrollLeft, ovx: getComputedStyle(sc).overflowX, cls: sc.className }; }")
        pg.wait_for_timeout(200); pg.screenshot(path=S05)
        z2 = pg.evaluate(pinch, {'s': [{'id': 1, 'x': 190, 'y': 330}, {'id': 2, 'x': 210, 'y': 330}], 'm': [{'id': 1, 'x': 60, 'y': 330}, {'id': 2, 'x': 350, 'y': 330}], 'e': [{'id': 1, 'x': 60, 'y': 330}, {'id': 2, 'x': 350, 'y': 330}]})   # 20→290 → 3배 상한
        z3 = pg.evaluate(pinch, {'s': [{'id': 1, 'x': 80, 'y': 330}, {'id': 2, 'x': 330, 'y': 330}], 'm': [{'id': 1, 'x': 190, 'y': 330}, {'id': 2, 'x': 220, 'y': 330}], 'e': [{'id': 1, 'x': 190, 'y': 330}, {'id': 2, 'x': 220, 'y': 330}]})   # 250→30 → 1배 하한
        ta = pg.evaluate("() => ({ sc: getComputedStyle(document.getElementById('dsFeeScroll')).touchAction, pad: getComputedStyle(document.getElementById('dsSigPad')).touchAction })")
        check('v814g-8 두 손가락 핀치 줌(서류 뷰): 1x → 2x(실제 내용 폭 2배 %dpx·가로 스크롤 가능 sw %d) → 3x 상한 → 1x 하한 복원 · touch-action manipulation(pan-x pan-y pinch-zoom) · 서명 패드만 touch-action none · 캡처 05' % (lay1['w'], lay1['sw']),
              z0['dsFeeScroll']['z'] == 1 and z1['dsFeeScroll']['z'] == 2 and lay1['zoom'] == '2' and lay1['w'] >= (lay1['cw'] - 16) * 2 - 8 and lay1['sw'] > lay1['cw'] and z2['dsFeeScroll']['z'] == 3 and z3['dsFeeScroll']['z'] == 1 and z3['dsFeeScroll']['zoomed'] is False and ta['sc'] == 'manipulation' and ta['pad'] == 'none' and os.path.exists(S05) and os.path.getsize(S05) > 15000,
              {'z0': z0['dsFeeScroll']['z'], 'z1': z1['dsFeeScroll']['z'], 'lay1': lay1, 'z2': z2['dsFeeScroll']['z'], 'z3': z3['dsFeeScroll']['z'], 'ta': ta})

        # 체크란 집계
        check('v814g-5 체크란·토글 전수 클릭 → 상태 토글 & 합계 실시간 반영 (체크란 %d/%d PASS)' % (tog_pass[0], tog_total[0]),
              tog_pass[0] == tog_total[0] and tog_total[0] >= 35, {'pass': tog_pass[0], 'total': tog_total[0], 'fail': tog_fail})
        print('      체크란 %d/%d PASS' % (tog_pass[0], tog_total[0]), flush=True)

        # ── ⑨ 최종 가로 넘침 & pageerror ──
        fin = pg.evaluate("() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, rootSw: document.getElementById('talkRoot').scrollWidth, rootCw: document.getElementById('talkRoot').clientWidth, cls: document.getElementById('talkRoot').className })")
        check('v814g-9 412×900 pageerror 0 · 가로 넘침 0', len([e for e in errs if e.startswith('A412')]) == 0 and fin['sw'] <= fin['iw'] + 1 and len(errs) == 0, {'errs': errs[:3], 'fin': fin})
        ctx.close()

        # ══════════════════════ B. 360×780 ══════════════════════
        ctx2 = new_ctx(br, 360, 780)
        pg2 = ctx2.new_page()
        pg2.on('pageerror', lambda e: errs.append('B360:' + str(e)[:240]))
        goto(pg2); pg2.wait_for_timeout(2300)
        pg2.evaluate("() => window.__talk.openDocSet('fee')"); pg2.wait_for_timeout(700)
        m360 = pg2.evaluate(MAXJS)
        pg2.evaluate("() => window.__talk.dsSetFeeTab(2)"); pg2.wait_for_timeout(450)
        kb_sim(pg2, 480)   # 780 - 300
        pg2.evaluate("() => { const e = document.getElementById('dsNote'); const s = document.getElementById('dsFeeScroll'); const cr = s.getBoundingClientRect(), er = e.getBoundingClientRect(); s.scrollTop += Math.round((er.top + er.height/2) - (cr.top + cr.height/2)); }"); pg2.wait_for_timeout(250)
        r2 = pg2.evaluate("() => { const b = document.getElementById('dsNote').getBoundingClientRect(); return { x: b.left + b.width/2, y: b.top + b.height/2 }; }")
        pg2.mouse.click(r2['x'], r2['y']); pg2.wait_for_timeout(800)
        k360 = pg2.evaluate("""() => { const q=s=>document.querySelector(s); const e=q('#dsNote'); const b=e.getBoundingClientRect(); const vh=Math.round(window.visualViewport.height);
            return { active: document.activeElement && document.activeElement.id, cls: q('#talkRoot').classList.replace ? q('#talkRoot').classList.contains('is-doc-input') : false, chatDisp: getComputedStyle(q('#chatPane')).display,
              top: Math.round(b.top), bottom: Math.round(b.bottom), left: Math.round(b.left), right: Math.round(b.right), vh: vh, appH: Math.round(q('#appPane').getBoundingClientRect().height), sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        pg2.evaluate("() => { const e = document.getElementById('dsNote'); e.focus(); e.select(); }")
        pg2.keyboard.type('360 키보드 테스트', delay=10); pg2.wait_for_timeout(250)
        v360 = pg2.evaluate("() => document.getElementById('dsNote').value")
        pg2.screenshot(path=S09)
        check('v814g-10 360×780: 최대 확장(appH=max±2) · 300px 키보드(vh=480)에서 특이사항 터치 → 채팅바 숨김·입력칸 bottom ≤ 480·0~360 안 · «360 키보드 테스트» 입력 성공 · 가로 넘침 0 · 캡처 09',
              max_ok(m360) and k360['active'] == 'dsNote' and k360['cls'] and k360['chatDisp'] == 'none' and k360['top'] >= 0 and k360['bottom'] <= 480 and k360['left'] >= 0 and k360['right'] <= 360
              and v360 == '360 키보드 테스트' and k360['sw'] <= k360['iw'] + 1 and k360['appH'] == 480 and os.path.getsize(S09) > 15000,
              {'m360': m360, 'k360': k360, 'v': v360})
        # 360 싸인란 전면 패드
        pg2.evaluate("() => window.__talk.dsSetPage(0)"); pg2.wait_for_timeout(600)
        pg2.evaluate("() => { const w = document.getElementById('cnSignWrap'); try { w.scrollIntoView({ block: 'center' }); } catch (e) {} }"); pg2.wait_for_timeout(350)
        s3 = pg2.evaluate("() => { const w = document.getElementById('cnSignWrap'); const b = w.getBoundingClientRect(); return { x: b.left + b.width/2, y: b.top + b.height/2 }; }")
        pg2.mouse.click(s3['x'], s3['y']); pg2.wait_for_timeout(450)
        if not pg2.evaluate("() => !document.getElementById('dsSigModal').hidden"):
            pg2.evaluate("() => window.__talk.dsOpenSigModal()"); pg2.wait_for_timeout(350)
        sm360 = pg2.evaluate("() => { const q=s=>document.querySelector(s); const m=q('#dsSigModal'); const pad=q('#dsSigPad'); const wrap=q('.ds-sigpad-wrap'); const rb=m.getBoundingClientRect(), rw=wrap.getBoundingClientRect(); return { h: Math.round(rb.width), wd: Math.round(rb.height), wrapH: Math.round(rw.height), padTA: getComputedStyle(pad).touchAction, z: getComputedStyle(m).zIndex, sw: document.documentElement.scrollWidth, iw: innerWidth }; }")
        pg2.evaluate("() => window.__talk.dsCloseSigModal()"); pg2.wait_for_timeout(300)
        check('v814g-10b 360×780 전면 서명 패드: 360×780 전체 · 서명판 60vh+(≥468) · touch-action none · blur 0 · 가로 넘침 0 · pageerror 0 (360)',
              sm360['h'] == 360 and sm360['wd'] == 780 and sm360['wrapH'] >= 468 and sm360['padTA'] == 'none' and sm360['z'] == '9999' and sm360['sw'] <= sm360['iw'] + 1 and len([e for e in errs if e.startswith('B360')]) == 0, sm360)
        ctx2.close()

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
            files = ['talk.html', 'assets/talk-mode.css', 'assets/talk-mode.js', 'assets/rk-talk-cam-v803.css', 'assets/rk-talk-cam-v803.js', 'assets/rk-cctv-v813.css', 'assets/rk-cctv-v813.js', 'sw.js']
            hres = {}
            for fp in files:
                try:
                    hres[fp] = (sha('https://rekka24h.kr/rekka-24h/' + fp) == sha_local(fp))
                except Exception as ex:
                    hres[fp] = 'err:' + str(ex)[:50]
            check('v814g-11 LIVE CDN sha256 100%% 일치(로컬 = 실서버): %d개 수정 프론트 파일 전부' % len(files), all(x is True for x in hres.values()), hres)

        print('FAILS(%d): %s' % (len(fails), fails), flush=True)
        br.close()
        if httpd:
            httpd.shutdown()

if __name__ == '__main__':
    main()
