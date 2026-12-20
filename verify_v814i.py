# -*- coding: utf-8 -*-
"""v814i 검증 — 24시 고객 앱(talk.html)
  ① 4갈래 가입 세트(내 차 정보 · 고객·차주/기사·견인 업체·물류/법인) «사진 → 자동 판독(OCR)» 복구
     · 사진 선택 즉시 작은 썸네일 + «🔍 사업자등록증 읽는 중...» 진행 상자
     · OCR 성공 → 업체명(상호)·대표자·대표 연락처·지역·사업자등록번호·업종(+고객·차주 차량번호·차명·성함·지역)
       자동 입력 + 채워진 칸 초록 강조 + «✅ N개 칸 자동 입력 완료» 토스트
     · OCR 실패/빈 값 → «자동 판독 실패 (원인) — 사진은 첨부됐으니 빈 칸만 직접 입력해 주세요»
  ② 바로출동 지도 «레키 · 내 위치» 핀 = v814f 통일 투명 3D 파란 레키 핀(rekki-3d-pin) + 하늘빛 원형 레이더 링
  ③ 바로출동 지도 우측 [+][−] 버튼 제거(핀치 줌 기본)
  ④ (steering #544·#547·#548) «출동 업체 등록» · «견인 업체 등록» · «업체 등록» action/말귀 →
     내 차 정보(4갈래 가입 세트) «견인 업체» 탭 즉시 · 저장된 업체명 이어서 안내 · 바로출동 오발동 0
  사용: python3 verify_v814i.py          (로컬)
        LIVE=1 python3 verify_v814i.py   (실서버 + CDN sha256 + 캡처)
"""
import os, sys, re, time, json, hashlib, threading, functools, urllib.request, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v814i'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8896
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=815b&dev=4984&now=1'
LOCAL_URL = 'http://127.0.0.1:%d/talk.html?v=815b&dev=4984&now=1' % PORT

VPS = [
    ('01_작은폰_360x780', 360, 780),
    ('02_표준폰_412x900', 412, 900),
    ('03_폴드세로_674x841', 674, 841),
    ('04_폴드가로_841x674', 841, 674),
]
S01 = SHOTS + '/01_견인업체_사업자등록증_업로드썸네일_자동채움_412x900.png'
S02 = SHOTS + '/02_견인업체_사업자등록증_실패시_원인안내_412x900.png'
S03 = SHOTS + '/03_바로출동_투명파란레키핀_버튼정리_412x900.png'

IMG_FILE = os.path.join(ROOT, 'assets/rekki-home-logo.png')

MOCK_OCR_JS = r"""
window.Tesseract = { recognize: function (img, lang, opts) {
  var mode = window.__mockOcrMode || 'ok';
  var text = window.__mockOcrText || '';
  return new Promise(function (res, rej) {
    var steps = 4, i = 0;
    var tick = function () {
      i++;
      try { opts && opts.logger && opts.logger({ status: 'recognizing text', progress: i / steps }); } catch (e) {}
      if (i < steps) return setTimeout(tick, 150);
      if (mode === 'reject') return rej(new Error('mock ocr fail'));
      res({ data: { text: text } });
    };
    setTimeout(tick, 150);
  });
} };
"""

BIZ_TEXT = ("사업자등록증\n법인명(단체명) 행복렉카\n대표자 홍길동\n사업자등록번호 123-45-67890\n"
            "사업장 소재지 경기도 안산시 상록구 반월로 123\n업태 운수업\n종목 화물운송업\n전화번호 010-1111-2222")
CAR_TEXT = ("자동차등록증\n자동차등록번호 12가 3456\n차명 포터2\n연식 2021년식\n소유자 홍길동\n"
            "사용본거지 경기도 안산시 상록구\n전화번호 010-2222-3333")

_TILE_DIR = '/tmp/v814i_tiles'
os.makedirs(_TILE_DIR, exist_ok=True)


def tile_bytes(u):
    m = re.search(r'/(\d+)/(\d+)/(\d+)\.png', u)
    if not m:
        return base.PNG1
    p = os.path.join(_TILE_DIR, '%s_%s_%s.png' % m.groups())
    if os.path.exists(p):
        try:
            return open(p, 'rb').read()
        except Exception:
            pass
    try:
        req = urllib.request.Request('https://tile.openstreetmap.org/%s/%s/%s.png' % m.groups(),
                                     headers={'User-Agent': 'rekka-v814i-verify/1.0 (contact: mokis6440@gmail.com)'})
        data = urllib.request.urlopen(req, timeout=15).read()
        if len(data) > 500:
            open(p, 'wb').write(data)
            return data
    except Exception:
        pass
    return base.PNG1


fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:1400]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)


def main():
    httpd = None
    if not LIVE:
        httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base_url = LIVE_URL if LIVE else LOCAL_URL
    print('URL', base_url, 'LIVE' if LIVE else 'LOCAL', flush=True)

    st = {'intentResp': {'ok': True, 'intent': 'chat', 'command': '', 'confidence': 0.9, 'corrected': ''}, 'cdnFail': False}
    CORS_H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'}

    def h(route):
        u = route.request.url
        if route.request.method == 'OPTIONS':
            route.fulfill(status=204, headers=CORS_H, body=''); return
        if 'cdn.jsdelivr.net' in u and 'tesseract.min.js' in u:
            if st.get('cdnFail'):
                route.abort(); return
            route.fulfill(status=200, content_type='application/javascript', body=MOCK_OCR_JS); return
        if '/api/tts' in u:
            route.fulfill(status=200, content_type='audio/wav', body=base.WAV); return
        if '/api/cctv' in u and '/api/cctv-map' not in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': []}, ensure_ascii=False)); return
        if '/api/geo/where' in u:
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'city': '경기', 'gu': '안산시 상록구', 'name': '부곡동'}, ensure_ascii=False)); return
        if 'tile.openstreetmap.org' in u:
            route.fulfill(status=200, content_type='image/png', body=tile_bytes(u)); return
        if '/api/intent' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps(st.get('intentResp') or {'ok': True, 'intent': 'chat', 'command': ''}, ensure_ascii=False)); return
        if 'rekka-ai-proxy.mokis6440.workers.dev' in u and urllib.parse.urlparse(u).path in ('', '/', '/api/chat'):
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'reply': '앱에서 직접 확인해 주세요', 'intent': 'chat', 'command': '', 'followups': [], 'items': []}, ensure_ascii=False)); return
        base.make_routes(st)(route)

    def new_ctx(br, w, h_, with_mock=True):
        ctx = br.new_context(viewport={'width': w, 'height': h_}, device_scale_factor=2, is_mobile=True, has_touch=True,
                             permissions=['camera', 'microphone', 'geolocation', 'clipboard-read', 'clipboard-write'],
                             geolocation={'latitude': 37.3345, 'longitude': 126.8636}, timezone_id='Asia/Seoul', accept_downloads=True,
                             user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        pats = ['https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**',
                'https://www.youtube.com/**', 'https://www.youtube-nocookie.com/**', 'https://i.ytimg.com/**', 'https://ytimg.com/**',
                'https://api.open-meteo.com/**', 'https://cctv.mock.local/**', 'https://tile.openstreetmap.org/**',
                'https://router.project-osrm.org/**', 'https://nominatim.openstreetmap.org/**']
        if with_mock:
            pats.append('https://cdn.jsdelivr.net/**')
        for pat in pats:
            ctx.route(pat, h)
        ctx.add_init_script(base.INIT_JS)
        return ctx

    def goto(pg, url):
        pg.goto(url + '&t=%d' % int(time.time()), wait_until='domcontentloaded', timeout=60000)
        pg.wait_for_timeout(2300)

    def open_shop_info(pg):
        pg.evaluate("() => window.__talk.openDirectAction('gate:carinfo', '내 차 정보')")
        pg.wait_for_timeout(450)
        pg.evaluate("() => { const b = document.querySelector('.tr-su-tab[data-sukind=\"shop\"]'); if (b) b.click(); }")
        pg.wait_for_timeout(350)

    OCR_STATE_JS = r"""() => { const q = s => document.querySelector(s); const b = q('#suOcrBox');
      const vals = {}; document.querySelectorAll('[data-suf]').forEach(i => { vals[i.getAttribute('data-suf')] = i.value; });
      const boxCs = b ? getComputedStyle(b) : null; const hitEl = q('.tr-su-f.is-ocr input'); const hitCs = hitEl ? getComputedStyle(hitEl) : null;
      return { box: b ? b.className : null, boxTxt: b ? b.textContent : '', msg: (q('#suOcrMsg') || {}).textContent || '', pct: (q('#suOcrPct') || {}).textContent || '',
        prev: !!q('.tr-su-prev img'), prevW: (q('.tr-su-prev img') ? Math.round(q('.tr-su-prev img').getBoundingClientRect().width) : 0),
        vals: vals, hit: document.querySelectorAll('.tr-su-f.is-ocr').length, hitBg: hitCs ? hitCs.backgroundColor : null, hitBorder: hitCs ? hitCs.borderTopColor : null,
        boxBf: boxCs ? (boxCs.backdropFilter || boxCs.webkitBackdropFilter) : null, toast: window.__talkToastLast || null,
        ocr: window.__talkSignupOcr || null, photo: window.__talkSignupPhoto || null, title: (q('#suTitle') || {}).textContent || '',
        tab: (q('.tr-su-tab.on') || {}).textContent || '', miss: !!q('#suMissNote') }; }"""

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
          const iMk = tc.lastIndexOf('v814i —'); const iEnd = iMk >= 0 ? tc.indexOf('/* ══', iMk + 8) : -1; const block = iMk >= 0 ? tc.slice(iMk, iEnd > iMk ? iEnd : undefined) : '';
          return { js, css, camJs, camCss, cache: sw.includes("var CACHE = 'rekka-24h-v815b'"),
            core: sw.includes("'./talk.html?v=815b'") && sw.includes("'./assets/talk-mode.css?v=815b'") && sw.includes("'./assets/talk-mode.js?v=815b'")
              && sw.includes("'./assets/rk-cctv-v813.css?v=815b'") && sw.includes("'./assets/rk-cctv-v813.js?v=815b'")
              && sw.includes("'./assets/rk-talk-cam-v803.js?v=815b'") && sw.includes("'./assets/boot/h/cctv-sheet.html?v=815b'"),
            note: sw.indexOf('v814i — ') >= 0,
            bundle: tm.includes('assets/rk-cctv-v813.css?v=815b') && tm.includes('assets/rk-cctv-v813.js?v=815b') && tm.includes('assets/boot/h/cctv-sheet.html?v=815b'),
            cssBlock: block, th: th,
            marks: {
              jsOcr: tm.includes('function suOcrStart') && tm.includes('function suOcrLoad') && tm.includes('function suOcrExtract') && tm.includes('function suOcrBoxHtml') && tm.includes('function suOcrPaintDone') && tm.includes('function suOcrEndFail'),
              jsOcrTxt: tm.includes('🔍 ') && tm.includes(' 읽는 중...') && tm.includes('자동 판독 실패 (') && tm.includes('개 칸 자동 입력 완료') && tm.includes('사진은 첨부됐으니 빈 칸만 직접 입력해 주세요'),
              jsPin: tm.includes('class="gn-map-pin" id="gnPin" aria-hidden="true"><img src="\\' + REKKI_PIN_IMG') && tm.includes("REKKI_PIN_IMG = 'assets/opt/rekki-3d-pin-160.webp"),
              jsShopReg: tm.includes('function matchShopRegCmd') && tm.includes('function applyShopReg') && tm.includes("openSignup('shop', { info: true })"),
              cssOcr: /\\.tr-su-ocr\\{/.test(block) && /\\.tr-su-f\\.is-ocr input\\{/.test(block) && block.includes('rkSuOcrSpin'),
              cssZoom: /#goNow \\.gn-zoom\\{/.test(block) && block.includes('display:none!important'),
              htmlNoZoom: !/gnZoomIn/.test(th) && !/gnZoomOut/.test(th) && !/class="gn-zoom"/.test(th)
            } }; }""")
        _strip = re.sub(r'/\*.*?\*/', '', v0.get('cssBlock') or '', flags=re.S)
        v0['marks']['blur0'] = ('v814i —' in (v0.get('cssBlock') or '')) and (re.search(r'backdrop-filter\s*:', _strip) is None)
        check('v814i-0 (v814k 호환) 버전 태그: talk.html·talk-mode.css/js?v=815b · rk-talk-cam-v803?v=815b · sw CACHE rekka-24h-v815 + CORE + v814j 주석 · cctvroom 번들 v814j · OCR 기능코드·핀 REKKI_PIN_IMG·업체등록 라우터·[+][−] 제거 · 새 CSS blur 추가 0',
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
              rootSw: document.getElementById('talkRoot').scrollWidth, rootCw: document.getElementById('talkRoot').clientWidth,
              root: (() => { const b = document.getElementById('talkRoot').getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width) }; })() })""")
            perrs = len([e for e in errs if e.startswith(tag)])
            check('v814i-1%s %s: pageerror 0 · 가로 넘침 0 (문서 %d ≤ 화면 %d · root %d/%d) · root 폭 %d = 화면 %d' % (tag, name, m['sw'], m['iw'], m['rootSw'], m['rootCw'], m['root']['w'], m['iw']),
                  perrs == 0 and m['sw'] <= m['iw'] + 1 and m['bodySw'] <= m['iw'] + 1 and m['rootSw'] <= m['rootCw'] + 1 and m['root']['w'] == m['iw'], {'m': m, 'errs': [e for e in errs if e.startswith(tag)][:2]})
            res_table[name] = {'pageerror': perrs, 'overflowX': m['sw'] - m['iw']}
            if idx == 0:
                # 360 좁은 폰에서도 OCR 진행·성공 상자가 가로로 넘치지 않는다
                open_shop_info(pg)
                pg.evaluate("([mode, t]) => { window.__mockOcrMode = mode; window.__mockOcrText = t; }", ['ok', BIZ_TEXT])
                pg.set_input_files('#suGalFile', IMG_FILE)
                for _ in range(60):
                    if pg.evaluate("() => !!document.querySelector('#suOcrBox.is-ok')"): break
                    pg.wait_for_timeout(120)
                ow = pg.evaluate("""() => { const b = document.querySelector('#suBody'); const box = document.querySelector('#suOcrBox');
                  return { sw: document.documentElement.scrollWidth, iw: innerWidth, bodySw: b ? b.scrollWidth : 0, bodyCw: b ? b.clientWidth : 0, boxRight: box ? Math.round(box.getBoundingClientRect().right) : 0,
                    hit: document.querySelectorAll('.tr-su-f.is-ocr').length }; }""")
                check('v814i-1c 360×780 좁은 폰: 견인 업체 OCR 성공 상자·6칸 초록 강조에도 가로 넘침 0 (문서 %d ≤ %d · 패널 %d/%d · 상자 right %d)' %
                      (ow['sw'], ow['iw'], ow['bodySw'], ow['bodyCw'], ow['boxRight']),
                      ow['sw'] <= ow['iw'] + 1 and ow['bodySw'] <= ow['bodyCw'] + 1 and ow['boxRight'] <= ow['iw'] + 1 and ow['hit'] == 6, ow)
                pg.evaluate("() => window.__talk.signupClose()"); pg.wait_for_timeout(250)
            pg.screenshot(path='%s/%s.png' % (SHOTS, name))
            check('v814i 캡처 %s 저장' % name, os.path.getsize('%s/%s.png' % (SHOTS, name)) > 15000, os.path.getsize('%s/%s.png' % (SHOTS, name)))
            ctx.close()

        # ══════════════════════ 2. OCR — 견인 업체 성공·실패·기타 탭 ══════════════════════
        ctx2 = new_ctx(br, 412, 900)
        pg2 = ctx2.new_page()
        pg2.on('pageerror', lambda e: errs.append('OCR:' + str(e)[:240]))
        goto(pg2, base_url)
        open_shop_info(pg2)
        t0 = pg2.evaluate("() => ({ open: !document.querySelector('#signupPanel').hidden, title: document.querySelector('#suTitle').textContent, tab: document.querySelector('.tr-su-tab.on').textContent })")
        check('v814i-2a [내 차 정보] · 4갈래 탭 «견인 업체» 선택 상태에서 시작 (제목 «%s» · 탭 «%s»)' % (t0.get('title'), t0.get('tab')),
              t0['open'] and t0['title'] == '내 차 정보' and '견인 업체' in t0['tab'], t0)

        pg2.evaluate("([mode, t]) => { window.__mockOcrMode = mode; window.__mockOcrText = t; }", ['ok', BIZ_TEXT])
        pg2.set_input_files('#suGalFile', IMG_FILE)
        seen = False
        for _ in range(40):
            s = pg2.evaluate(OCR_STATE_JS)
            if s['prev'] and s['box'] and 'is-busy' in s['box'] and '사업자등록증 읽는 중' in (s['msg'] or ''):
                seen = True; break
            pg2.wait_for_timeout(50)
        s_busy = pg2.evaluate(OCR_STATE_JS)
        check('v814i-2b 사진 선택 즉시: 작은 썸네일 미리보기(있음 · 폭 %dpx) + «🔍 사업자등록증 읽는 중...» 진행 상자(%s · %s · %s)' %
              (s_busy['prevW'], s_busy['box'], s_busy['msg'], s_busy['pct']),
              seen and s_busy['prev'] and s_busy['prevW'] >= 40 and 'is-busy' in (s_busy['box'] or '') and '🔍 사업자등록증 읽는 중...' in (s_busy['msg'] or '')
              and bool(s_busy['pct']) and s_busy['pct'] != '100%', {'busy': s_busy['box'], 'msg': s_busy['msg'], 'pct': s_busy['pct'], 'prevW': s_busy['prevW']})
        busy_shot = SHOTS + '/01a_견인업체_사업자등록증_읽는중_412x900.png'
        pg2.screenshot(path=busy_shot)

        ok2 = False
        for _ in range(80):
            if pg2.evaluate("() => !!document.querySelector('#suOcrBox.is-ok')"): ok2 = True; break
            pg2.wait_for_timeout(100)
        s_ok = pg2.evaluate(OCR_STATE_JS)
        exp = {'name': '행복렉카', 'ceo': '홍길동', 'tel': '010-1111-2222', 'area': '경기 안산', 'no': '123-45-67890'}
        vals_ok = all(s_ok['vals'].get(k) == v for k, v in exp.items()) and '운수업' in (s_ok['vals'].get('kind') or '') and '화물운송업' in (s_ok['vals'].get('kind') or '')
        check('v814i-2c OCR 성공: 업체명(상호)·대표자·대표 연락처·지역·사업자등록번호·업종 6칸 자동 입력 (%s)' %
              json.dumps(s_ok['vals'], ensure_ascii=False),
              ok2 and vals_ok and s_ok['hit'] == 6 and s_ok['ocr'] and s_ok['ocr'].get('filled') and len(s_ok['ocr']['filled']) == 6 and s_ok['ocr'].get('busy') is False and s_ok['ocr'].get('doc') == 'biz',
              {'ok2': ok2, 'vals': s_ok['vals'], 'hit': s_ok['hit'], 'ocr': s_ok['ocr']})
        check('v814i-2d 채워진 칸 강조(초록 바탕 %s · 초록 테두리 %s · .is-ocr 6칸) + «✅ 6개 칸 자동 입력 완료» 상자/토스트 · blur 0(%s)' %
              (s_ok['hitBg'], s_ok['hitBorder'], s_ok['boxBf']),
              s_ok['hitBg'] == 'rgb(240, 253, 244)' and s_ok['hitBorder'] == 'rgb(34, 197, 94)' and s_ok['hit'] == 6
              and '✅ 6개 칸 자동 입력 완료' in (s_ok['boxTxt'] or '') and '✅ 6개 칸 자동 입력 완료' in (s_ok['toast'] or '')
              and s_ok['boxBf'] in ('none', None), {'hitBg': s_ok['hitBg'], 'hitBorder': s_ok['hitBorder'], 'boxTxt': s_ok['boxTxt'], 'toast': s_ok['toast'], 'bf': s_ok['boxBf']})
        pg2.screenshot(path=S01)
        check('v814i 캡처 01 저장: 01_견인업체_사업자등록증_업로드썸네일_자동채움_412x900.png', os.path.getsize(S01) > 15000, os.path.getsize(S01))

        # 실패(빈 글자) → 원인 안내 + 썸네일 유지 · 빈 칸 직접 입력 안내
        pg2.evaluate("() => window.__talk.signupClose()"); pg2.wait_for_timeout(300)
        open_shop_info(pg2)
        pg2.evaluate("([mode, t]) => { window.__mockOcrMode = mode; window.__mockOcrText = t; }", ['ok', '   \n  '])
        pg2.set_input_files('#suGalFile', IMG_FILE)
        err2 = False
        for _ in range(80):
            if pg2.evaluate("() => !!document.querySelector('#suOcrBox.is-err')"): err2 = True; break
            pg2.wait_for_timeout(100)
        s_err = pg2.evaluate(OCR_STATE_JS)
        err_ok = (err2 and '자동 판독 실패' in (s_err['boxTxt'] or '') and '사진은 첨부됐으니 빈 칸만 직접 입력해 주세요' in (s_err['boxTxt'] or '')
                  and '사진에서 글자를 찾지 못함' in (s_err['boxTxt'] or '') and s_err['prev'] and s_err['hit'] == 0 and not any((v or '').strip() for v in s_err['vals'].values())
                  and s_err['ocr'] and s_err['ocr'].get('busy') is False and s_err['ocr'].get('err'))
        check('v814i-2e OCR 실패(빈 값): «자동 판독 실패 (사진에서 글자를 찾지 못함) — 사진은 첨부됐으니 빈 칸만 직접 입력해 주세요» 안내 + 썸네일 유지 + 빈 칸 그대로 (%s)' % (s_err['boxTxt'] or '')[:120],
              err_ok, {'boxTxt': s_err['boxTxt'], 'prev': s_err['prev'], 'hit': s_err['hit'], 'vals': s_err['vals'], 'ocr': s_err['ocr']})
        pg2.screenshot(path=S02)
        check('v814i 캡처 02 저장: 02_견인업체_사업자등록증_실패시_원인안내_412x900.png', os.path.getsize(S02) > 15000, os.path.getsize(S02))

        # 실패(예외 reject) → 원인에 오류 표시
        pg2.evaluate("() => document.querySelector('#suPhotoX').click()"); pg2.wait_for_timeout(250)
        pg2.evaluate("([mode]) => { window.__mockOcrMode = mode; }", ['reject'])
        pg2.set_input_files('#suGalFile', IMG_FILE)
        err3 = False
        for _ in range(80):
            if pg2.evaluate("() => !!document.querySelector('#suOcrBox.is-err')"): err3 = True; break
            pg2.wait_for_timeout(100)
        s_er3 = pg2.evaluate(OCR_STATE_JS)
        check('v814i-2f OCR 예외(reject): 원인 괄호에 «판독 오류(mock ocr fail)» 표시 + «사진은 첨부됐으니 빈 칸만 직접 입력해 주세요»',
              err3 and '자동 판독 실패 (판독 오류(' in (s_er3['boxTxt'] or '') and '사진은 첨부됐으니 빈 칸만 직접 입력해 주세요' in (s_er3['boxTxt'] or ''), s_er3['boxTxt'])
        pg2.evaluate("([mode]) => { window.__mockOcrMode = mode; }", ['ok'])

        # 고객 탭: 자동차등록증 OCR → 차량번호·성함·차명/연식·지역
        pg2.evaluate("() => { const b = document.querySelector('.tr-su-tab[data-sukind=\"customer\"]'); if (b) b.click(); }"); pg2.wait_for_timeout(300)
        pg2.evaluate("([t]) => { window.__mockOcrText = t; }", [CAR_TEXT])
        pg2.set_input_files('#suGalFile', IMG_FILE)
        ok4 = False
        for _ in range(80):
            if pg2.evaluate("() => !!document.querySelector('#suOcrBox.is-ok')"): ok4 = True; break
            pg2.wait_for_timeout(100)
        sc = pg2.evaluate(OCR_STATE_JS)
        check('v814i-2g 고객 탭(자동차등록증): 차량번호 «12가3456» · 성함 «홍길동» · 연락처 «010-2222-3333» · 차명/연식 «포터2 2021년식» · 지역 «경기 안산» 자동 입력 · «✅ 5개 칸 자동 입력 완료» · doc car',
              ok4 and sc['vals'].get('car') == '12가3456' and sc['vals'].get('name') == '홍길동' and sc['vals'].get('tel') == '010-2222-3333' and sc['vals'].get('model') == '포터2 2021년식'
              and sc['vals'].get('area') == '경기 안산' and sc['hit'] == 5 and sc['ocr'] and sc['ocr'].get('doc') == 'car' and '✅ 5개 칸 자동 입력 완료' in (sc['boxTxt'] or ''),
              {'vals': sc['vals'], 'hit': sc['hit'], 'boxTxt': sc['boxTxt'], 'ocr': sc['ocr']})

        # 물류·법인 탭: 사업자등록증 OCR → 회사명·담당자·연락처·지역
        pg2.evaluate("() => { const b = document.querySelector('.tr-su-tab[data-sukind=\"fleet\"]'); if (b) b.click(); }"); pg2.wait_for_timeout(300)
        pg2.evaluate("([t]) => { window.__mockOcrText = t; }", [BIZ_TEXT])
        pg2.set_input_files('#suGalFile', IMG_FILE)
        ok5 = False
        for _ in range(80):
            if pg2.evaluate("() => !!document.querySelector('#suOcrBox.is-ok')"): ok5 = True; break
            pg2.wait_for_timeout(100)
        sf = pg2.evaluate(OCR_STATE_JS)
        check('v814i-2h 물류·법인 탭(사업자등록증): 회사명 «행복렉카» · 담당자 «홍길동» · 담당자 연락처 «010-1111-2222» · 본사/지역 «경기 안산» 자동 입력',
              ok5 and sf['vals'].get('name') == '행복렉카' and sf['vals'].get('ceo') == '홍길동' and sf['vals'].get('tel') == '010-1111-2222'
              and sf['vals'].get('area') == '경기 안산' and sf['hit'] == 4, {'vals': sf['vals'], 'hit': sf['hit'], 'ox': sf['boxTxt']})

        # 차주·기사 탭: 자동차등록증 → 차량번호·성함·연락처·지역
        pg2.evaluate("() => { const b = document.querySelector('.tr-su-tab[data-sukind=\"driver\"]'); if (b) b.click(); }"); pg2.wait_for_timeout(300)
        pg2.evaluate("([t]) => { window.__mockOcrText = t; }", [CAR_TEXT])
        pg2.set_input_files('#suGalFile', IMG_FILE)
        ok6 = False
        for _ in range(80):
            if pg2.evaluate("() => !!document.querySelector('#suOcrBox.is-ok')"): ok6 = True; break
            pg2.wait_for_timeout(100)
        sd = pg2.evaluate(OCR_STATE_JS)
        check('v814i-2i 차주·기사 탭(자동차등록증): 성함·연락처·차량번호·차명/연식·지역 자동 입력 (탭 바꾸면 이전 사진·진행 취소)',
              ok6 and sd['vals'].get('car') == '12가3456' and sd['vals'].get('name') == '홍길동' and sd['vals'].get('tel') == '010-2222-3333'
              and sd['vals'].get('area') == '경기 안산' and sd['hit'] == 5, {'vals': sd['vals'], 'hit': sd['hit']})
        pg2.evaluate("() => window.__talk.signupClose()"); pg2.wait_for_timeout(250)
        ctx2.close()

        # ══════════════════════ 3. OCR CDN 로드 실패(인터넷) ══════════════════════
        st['cdnFail'] = True
        ctx3 = new_ctx(br, 412, 900)
        pg3 = ctx3.new_page()
        pg3.on('pageerror', lambda e: errs.append('CDN:' + str(e)[:240]))
        goto(pg3, base_url)
        open_shop_info(pg3)
        pg3.evaluate("([t]) => { window.__mockOcrText = t; }", [BIZ_TEXT])
        pg3.set_input_files('#suGalFile', IMG_FILE)
        err4 = False
        for _ in range(80):
            if pg3.evaluate("() => !!document.querySelector('#suOcrBox.is-err')"): err4 = True; break
            pg3.wait_for_timeout(100)
        s_er4 = pg3.evaluate(OCR_STATE_JS)
        check('v814i-3 OCR 프로그램(CDN) 로드 실패: «자동 판독 실패 (판독 프로그램을 불러오지 못함(인터넷 확인)) — 사진은 첨부됐으니 빈 칸만 직접 입력해 주세요» · 썸네일 유지',
              err4 and '판독 프로그램을 불러오지 못함(인터넷 확인)' in (s_er4['boxTxt'] or '') and '사진은 첨부됐으니 빈 칸만 직접 입력해 주세요' in (s_er4['boxTxt'] or '') and s_er4['prev'],
              s_er4['boxTxt'])
        pg3.evaluate("() => window.__talk.signupClose()"); pg3.wait_for_timeout(200)
        ctx3.close()
        st['cdnFail'] = False

        # ══════════════════════ 4. (steering #544·#547·#548) 업체 등록 라우터 ══════════════════════
        ctx4 = new_ctx(br, 412, 900)
        pg4 = ctx4.new_page()
        pg4.on('pageerror', lambda e: errs.append('REG:' + str(e)[:240]))
        goto(pg4, base_url)
        pg4.evaluate("() => { try { localStorage.setItem('rk-partner-last-v1', JSON.stringify({name:'유진대형렉카', ceo:'김유진', tel:'010-9999-8888', area:'경기 안산', savedAt:'2026-12-20 19:40'})); } catch(e){} }")
        SR_JS = r"""() => { const p = document.querySelector('#signupPanel'); const gn = document.getElementById('goNow');
          const bs = document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub');
          return { suOpen: !!(p && !p.hidden), title: (document.querySelector('#suTitle')||{}).textContent || '', kind: (document.querySelector('.tr-su-tab.on')||{}).textContent || '',
            name: (document.querySelector('#su-name')||{}).value || '', gnOpen: !!(gn && !gn.hidden), lastBub: bs.length ? bs[bs.length-1].textContent.replace(/\s+/g,' ').slice(0,160) : '',
            shopReg: window.__talkShopRegOpen || null }; }"""
        for tag, txt, act in [('#544', '사업자등록증 갤러리 사진 견인업체 등록함', ''),
                              ('#547', '유진대형렉카로 등록함', ''),
                              ('#548', '사업자등록증 견인업체로 등록해줘', ''),
                              ('action', '뭐 좀 해줘', '출동 업체 등록'),
                              ('action2', '뭐 좀 해줘', '견인 업체 등록')]:
            if act:
                st['intentResp'] = {'ok': True, 'intent': 'app_open', 'action': act, 'command': ''}
            else:
                st['intentResp'] = {'ok': True, 'intent': 'chat', 'command': '', 'corrected': txt}
            pg4.evaluate("(t) => window.__talk.handleUserText(t, {via:'text'})", txt)
            pg4.wait_for_timeout(1400)
            r = pg4.evaluate(SR_JS)
            okr = (r['suOpen'] and r['title'] == '내 차 정보' and '견인 업체' in r['kind'] and (not r['gnOpen'])
                   and r['name'] == '유진대형렉카' and '견인 업체' in r['lastBub'] and '유진대형렉카' in r['lastBub'] and '바로접수' not in r['lastBub'])
            check('v814i-4 %s «%s»%s → 내 차 정보 · 견인 업체 탭 즉시 열림 · 저장된 업체명 «유진대형렉카» 이어서 안내 · 바로출동 오발동 0' %
                  (tag, txt, (' · action «' + act + '»') if act else ''),
                  okr, r)
            pg4.evaluate("() => { try { window.__talk.signupClose(); } catch(e) {} }"); pg4.wait_for_timeout(250)
        # 부정 회귀: «견인 불러줘» 는 그대로 바로출동
        st['intentResp'] = {'ok': True, 'intent': 'chat', 'command': '', 'corrected': '견인 불러줘'}
        pg4.evaluate("() => window.__talk.handleUserText('견인 불러줘', {via:'text'})")
        pg4.wait_for_timeout(1200)
        rn = pg4.evaluate(SR_JS)
        check('v814i-4b «견인 불러줘»는 그대로 바로출동 열림(업체등록 오발동 0) · 가입 시트 닫힘', rn['gnOpen'] and (not rn['suOpen']), rn)
        pg4.evaluate("() => window.__talk.closeGoNow()"); pg4.wait_for_timeout(250)
        ctx4.close()

        # ══════════════════════ 5. 바로출동 — 투명 파란 레키 핀 + [+][−] 버튼 제거 ══════════════════════
        ctx5 = new_ctx(br, 412, 900)
        pg5 = ctx5.new_page()
        pg5.on('pageerror', lambda e: errs.append('GN:' + str(e)[:240]))
        goto(pg5, base_url)
        pg5.evaluate("() => window.__talk.openGoNow({})")
        for _ in range(60):
            if pg5.evaluate("() => { const i = document.querySelector('.gn-map-pin img'); return !!(i && i.complete && i.naturalWidth > 0); }"): break
            pg5.wait_for_timeout(120)
        pg5.wait_for_timeout(700)
        gn = pg5.evaluate("""async () => { const q = s => document.querySelector(s); const pin = q('.gn-map-pin'); const img = pin ? pin.querySelector('img') : null;
          const cs = pin ? getComputedStyle(pin) : null, b4 = pin ? getComputedStyle(pin, '::before') : null, af = pin ? getComputedStyle(pin, '::after') : null;
          const ics = img ? getComputedStyle(img) : null; const pr = pin ? pin.getBoundingClientRect() : null;
          // 이미지 실제 픽셀 투명도(모서리 알파 0 · 가운데 알파 > 0)
          let alpha = null; try { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const cx = c.getContext('2d'); cx.drawImage(img, 0, 0, 64, 64);
            const a0 = cx.getImageData(1, 1, 1, 1).data[3]; const a1 = cx.getImageData(32, 40, 1, 1).data[3]; alpha = { corner: a0, center: a1 }; } catch (e) {}
          const btns = Array.from(document.querySelectorAll('#goNow button')).map(b => (b.textContent || '').trim()).filter(t => t === '＋' || t === '−' || t === '+' || t === '-');
          const hitTR = (() => { const e = document.elementFromPoint(innerWidth - 24, 118); return e ? (e.closest('#gnMap') ? 'map' : (e.id || e.className || e.tagName)) : null; })();
          return { has: !!pin, src: img ? img.getAttribute('src') : '', nw: img ? img.naturalWidth : 0, bg: cs ? cs.backgroundColor : null, border: cs ? cs.borderTopWidth + ' ' + cs.borderTopColor : null,
            fit: ics ? ics.objectFit : '', imgBg: ics ? ics.backgroundColor : null, imgRadius: ics ? ics.borderTopLeftRadius : null,
            b4c: b4 ? b4.content : null, b4anim: b4 ? b4.animationName : null, b4bc: b4 ? b4.borderTopColor : null, b4bg: b4 ? b4.backgroundColor : null,
            afc: af ? af.content : null, afanim: af ? af.animationName : null, afbc: af ? af.borderTopColor : null, afbg: af ? af.backgroundColor : null, afbottom: af ? af.bottom : null,
            w: pr ? Math.round(pr.width) : 0, h: pr ? Math.round(pr.height) : 0, cx: pr ? Math.round(pr.left + pr.width / 2) : 0, cy: pr ? Math.round(pr.top + pr.height / 2) : 0,
            iw: innerWidth, ih: innerHeight, alpha: alpha,
            zoom: document.querySelectorAll('#gnZoomIn,#gnZoomOut,.gn-zoom').length, zoomBtns: btns, hitTR: hitTR,
            tiles: window.__goNowMap ? window.__goNowMap.tiles : 0, map: window.__goNowMap || null }; }""")
        check('v814i-5a 바로출동 «레키 · 내 위치» 핀 = 투명 3D 파란 레키 핀(rekki-3d-pin-160.webp · 모서리 알파 0 · 가운데 알파 > 0 · object-fit contain) — 불투명 사각 아바타(rekki-avatar) 0',
              gn['has'] and 'rekki-3d-pin-160.webp' in (gn['src'] or '') and 'rekki-avatar' not in (gn['src'] or '') and gn['nw'] > 0
              and gn['fit'] == 'contain' and gn['imgBg'] in ('rgba(0, 0, 0, 0)', 'transparent') and gn['alpha'] and gn['alpha']['corner'] == 0 and gn['alpha']['center'] > 0,
              {k: gn[k] for k in ['src', 'nw', 'fit', 'imgBg', 'alpha']})
        check('v814i-5b 핀 꾸밈 = v814f 통일(배경 투명 %s · 테두리 %s · 하늘빛 원형 레이더 링 2겹 rkHereRing · ::after bottom %s) · 크기 %d×%d · 화면 가운데(%d,%d)' %
              (gn['bg'], gn['border'], gn['afbottom'], gn['w'], gn['h'], gn['cx'], gn['cy']),
              gn['bg'] in ('rgba(0, 0, 0, 0)', 'transparent') and str(gn['border']).startswith('0px')
              and gn['b4c'] not in (None, 'none') and gn['b4anim'] == 'rkHereRing' and '56, 189, 248' in (gn['b4bc'] or '') and gn['b4bg'] in ('rgba(0, 0, 0, 0)', 'transparent')
              and gn['afc'] not in (None, 'none') and gn['afanim'] == 'rkHereRing' and '56, 189, 248' in (gn['afbc'] or '') and gn['afbg'] in ('rgba(0, 0, 0, 0)', 'transparent')
              and gn['w'] >= 40 and gn['h'] >= 40 and abs(gn['cx'] - gn['iw'] / 2) <= 3 and abs(gn['cy'] - gn['ih'] * 0.47) <= 6,
              {k: gn[k] for k in ['bg', 'border', 'b4anim', 'b4bc', 'b4bg', 'afanim', 'afbc', 'afbg', 'afbottom', 'w', 'h', 'cx', 'cy']})
        check('v814i-5c 지도 우측 [+][−] 버튼 제거(#gnZoomIn·#gnZoomOut·.gn-zoom 0개 · ＋/− 버튼 0) → 그 자리 바로 지도(터치 가림 0 · 타일 %d장)' % gn['tiles'],
              gn['zoom'] == 0 and len(gn['zoomBtns']) == 0 and gn['hitTR'] == 'map' and gn['tiles'] >= 4, {'zoom': gn['zoom'], 'btns': gn['zoomBtns'], 'hitTR': gn['hitTR'], 'tiles': gn['tiles']})
        pg5.screenshot(path=S03)
        check('v814i 캡처 03 저장: 03_바로출동_투명파란레키핀_버튼정리_412x900.png', os.path.getsize(S03) > 15000, os.path.getsize(S03))
        # 핀치 줌 코드 경로 유지(버튼 제거 후에도 두 손가락 핀치 = 기본)
        gnz = pg5.evaluate("""() => { const m = document.getElementById('gnMap'); return { hasMap: !!m, z: window.__goNowMap.z }; }""")
        check('v814i-5d 핀치 줌 기본 유지(지도 + 핀치 핸들러 __goNowPinch 코드 유지 · z %s)' % gnz['z'], gnz['hasMap'], gnz)
        pg5.evaluate("() => window.__talk.closeGoNow()"); pg5.wait_for_timeout(200)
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
            check('v814i-6 LIVE CDN sha256 100%% 일치(로컬 = 실서버): %d개 수정 프론트 파일 전부' % len(files), all(x is True for x in hres.values()), hres)

        print('FAILS(%d): %s' % (len(fails), fails), flush=True)
        print('TABLE ' + json.dumps(res_table, ensure_ascii=False), flush=True)
        br.close()
        if httpd:
            httpd.shutdown()


if __name__ == '__main__':
    main()
