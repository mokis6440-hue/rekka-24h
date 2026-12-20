# -*- coding: utf-8 -*-
"""v815b 검증 — 24시 고객 앱(talk.html)
  최종 확정 구성(사장님 지시 반영):
  ① 거리 [ − ] [ 숫자 ] [ + ] — 1km(1단위) 1~999km 전 구간 · 꾹 누르기(롱프레스 350ms 후 가속) 고속 증감 ·
     #dsKm 터치 시 전체 선택 + enterkeyhint=done + 입력 즉시 금액·요금표 셀 갱신
     · 5·10·50 토글 칩/빠른 버튼 줄 없음(최종 지시로 제거 확인)
  ② #dsKmAmt 금액 칸 = 우측으로 길고 큰 직접 입력 input(flex:1 · 높이 40~44px+) ·
     탭 → 커서 깜빡임 + 숫자 자판 + 입력 중 반짝 글로우(dsInputGlow) ·
     협의 금액 직접 수정(예 250000 → 250,000원) → 구난동의서/계산서 총액 실시간 연동 ·
     거리·구간·옵션을 바꾸면 자동 계산으로 복귀
  ③ «비봉» 단독 → 경기 화성시 비봉면(비봉IC) 고정(봉담→비봉 북한산 50.7km 오매칭 제거) · «봉담»→화성 봉담읍 · «매송»→화성 매송면
     · «북한산 비봉»·«서울 비봉» 명시 한정어는 종전대로 산봉우리 검색 · 실네트워크(Nominatim/OSRM 실서버) 거리 확인
  ④ 경로 지도 두 손가락 핀치 줌(줌인·줌아웃 모두) 복구 + 한 손가락 드래그 · 우측 [+][−] 버튼 제거
  ⑤ 3장 [⤢ 크게 보기] 따뜻한 앰버/골드 포인트로 통일 · 특이사항 메모 하늘빛 끌어내림 손잡이(resize:vertical) + 안내문 중앙 정렬
  ⑥ 4규격(360×780 · 412×900 · 674×841 · 841×674) + LIVE CDN sha256
  사용: python3 verify_v815b.py          (로컬)
        LIVE=1 python3 verify_v815b.py   (실서버 + CDN sha256 + 실네트워크 경로)
"""
import os, sys, re, time, json, math, hashlib, threading, functools, urllib.request, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v815b'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8895
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=815b&dev=4984&now=1'
LOCAL_URL = 'http://127.0.0.1:%d/talk.html?v=815b&dev=4984&now=1' % PORT

VPS = [
    ('01_작은폰_360x780', 360, 780),
    ('02_표준폰_412x900', 412, 900),
    ('03_폴드세로_674x841', 674, 841),
    ('04_폴드가로_841x674', 841, 674),
]
S01 = SHOTS + '/01_요금표_기본_빠른버튼_412x900.png'
S02 = SHOTS + '/02_요금표_확장_400km계산_412x900.png'
S03 = SHOTS + '/03_요금표_확장_소형폰_360x780.png'
S04 = SHOTS + '/04_경로지도_봉담비봉_정상거리_412x900.png'
S05 = SHOTS + '/05_요금표_확장_폴드세로_674x841.png'
S06 = SHOTS + '/06_요금표_거리칸_포커스_360x780.png'

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:1200]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)

# ── 경로 테스트용 mock 지명 (실제 OSM 응답 그대로: «봉담»=봉담IC 2건, «비봉»=서울 북한산·부안 봉우리만) ──
NOM = {
    '봉담': [
        {'lat': '37.2305371', 'lon': '126.9554254', 'display_name': '봉담, 수도권제2순환고속도로, 봉담읍, 효행구, 화성시, 경기도, 18303, 대한민국', 'class': 'highway', 'type': 'motorway_junction'},
        {'lat': '37.2296658', 'lon': '126.9567568', 'display_name': '봉담, 삼천병마로, 봉담읍, 효행구, 화성시, 경기도, 18297, 대한민국', 'class': 'highway', 'type': 'motorway_junction'},
    ],
    '비봉': [
        {'lat': '37.6256059', 'lon': '126.9562534', 'display_name': '비봉, 서울특별시, 03001, 대한민국', 'class': 'natural', 'type': 'peak'},
        {'lat': '35.5981100', 'lon': '126.5479900', 'display_name': '비봉, 운호리, 부안군, 전북특별자치도, 56340, 대한민국', 'class': 'natural', 'type': 'peak'},
    ],
}
FIX_BONGDAM = (37.1948200, 126.9428800)
FIX_BIBONG = (37.2445116, 126.8889023)
FIX_MAESONG = (37.2777355, 126.8974570)
PEAK_BIBONG = (37.6256059, 126.9562534)


def hav(a, b):
    p = math.pi / 180
    dlat = (b[0] - a[0]) * p; dlng = (b[1] - a[1]) * p
    s = math.sin(dlat / 2) ** 2 + math.cos(a[0] * p) * math.cos(b[0] * p) * math.sin(dlng / 2) ** 2
    return 2 * 6371 * math.atan2(math.sqrt(s), math.sqrt(1 - s))


MEAS = r"""() => {
  const q = s => document.querySelector(s);
  const R = e => { if (!e) return null; const b = e.getBoundingClientRect(); const cs = getComputedStyle(e);
    return { t: Math.round(b.top*10)/10, b: Math.round(b.bottom*10)/10, l: Math.round(b.left*10)/10, r: Math.round(b.right*10)/10, w: Math.round(b.width*10)/10, h: Math.round(b.height*10)/10, display: cs.display }; };
  const bar = q('.ds-kmbar');
  const kmb = (bar && bar.getClientRects().length) ? {
    bar: R(bar), sw: bar.scrollWidth, cw: bar.clientWidth,
    n: bar.children.length,
    items: Array.from(bar.children).map(e => ({ id: e.id || (e.className || '').split(' ')[0], tag: e.tagName, r: R(e), tx: (e.value != null ? e.value : (e.textContent || '')).trim().slice(0, 24) })),
    quick: bar.querySelectorAll('.ds-kmqtog,.ds-kmqbtn,.ds-kmquickbar').length
  } : null;
  const amt = q('#dsKmAmt');
  const amtM = amt ? (() => { const cs = getComputedStyle(amt); const cb = getComputedStyle(amt, '::selection');
    return { tag: amt.tagName, type: amt.getAttribute('type'), inputmode: amt.getAttribute('inputmode'), hint: amt.getAttribute('enterkeyhint'),
      val: amt.value, r: R(amt), txtColor: cs.color, bg: cs.backgroundImage, bgc: cs.backgroundColor, bd: cs.borderTopColor,
      radius: cs.borderTopLeftRadius, h: R(amt).h, w: R(amt).w, caret: cs.caretColor, anim: cs.animationName, bf: cs.backdropFilter || cs.webkitBackdropFilter,
      focused: document.activeElement === amt, sel0: amt.selectionStart, sel1: amt.selectionEnd, cls: amt.className,
      fs: cs.fontSize, flexGrow: cs.flexGrow }; })() : null;
  const kmIn = q('#dsKm');
  const kmInM = kmIn ? (() => { const cs = getComputedStyle(kmIn); return { val: kmIn.value, inputmode: kmIn.getAttribute('inputmode'), hint: kmIn.getAttribute('enterkeyhint'),
      focused: document.activeElement === kmIn, sel0: kmIn.selectionStart, sel1: kmIn.selectionEnd, len: kmIn.value.length, anim: cs.animationName, caret: cs.caretColor, h: R(kmIn).h }; })() : null;
  const big = q('.ds-kmbar .ds-openbig') || q('#dsFeeWrap .ds-openbig');
  const bigM = big ? (() => { const cs = getComputedStyle(big); const cb = getComputedStyle(big, '::before');
    return { txt: big.textContent.trim(), r: R(big), bg: cs.backgroundImage, bd: cs.borderTopColor, sh: cs.boxShadow, color: cs.color,
      dotBg: cb.backgroundColor, dotSh: cb.boxShadow, dotW: cb.width, dotContent: cb.content, bf: cs.backdropFilter || cs.webkitBackdropFilter, disp: cs.display }; })() : null;
  const tbl = q('#dsTowTbl');
  const note = q('#dsNote'), grip = q('.ds-notegrip'), ncnt = q('#dsNoteCount');
  const noteM = note ? (() => { const cs = getComputedStyle(note); const b = note.getBoundingClientRect(); const g = grip ? grip.getBoundingClientRect() : null; const gcs = grip ? getComputedStyle(grip) : null;
    const nc = ncnt ? getComputedStyle(ncnt) : null; const nb = ncnt ? ncnt.getBoundingClientRect() : null;
    return { resize: cs.resize, r: R(note), grip: g ? { l: Math.round(g.left), r: Math.round(g.right), t: Math.round(g.top), b: Math.round(g.bottom), w: Math.round(g.width), h: Math.round(g.height), bd: gcs.borderTopColor, bg: gcs.backgroundImage, pe: gcs.pointerEvents, disp: gcs.display } : null,
      cnt: ncnt ? { txt: ncnt.textContent.trim(), align: nc.textAlign, fs: nc.fontSize, lh: nc.lineHeight, wb: nc.wordBreak, sw: ncnt.scrollWidth, cw: ncnt.clientWidth, sh: ncnt.scrollHeight, ch: ncnt.clientHeight, r: R(ncnt) } : null }; })() : null;
  const st = window.__talkDSState || {};
  return {
    vw: innerWidth, vh: innerHeight, sw: document.documentElement.scrollWidth,
    view: window.__talk.state.view, page: st.page, feeTab: st.feeTab, total: st.total, km: st.km, tow: st.towAmount, towAuto: st.towAuto,
    amtManual: st.amtManual, amtManualVal: st.amtManualVal, seg: st.seg,
    full: window.__talk.dsFullIsOpen(), fullKind: (window.__talkDSFull || {}).kind || '', navPath: (window.__talkNavPath || []).slice(),
    wrapParent: q('#dsFeeWrap') ? (q('#dsFeeWrap').parentElement.id || q('#dsFeeWrap').parentElement.className) : null,
    slotClass: q('#dsFullSlot') ? q('#dsFullSlot').className : '',
    kmb, amt: amtM, kmIn: kmInM, big: bigM,
    tblTop: tbl ? Math.round(tbl.getBoundingClientRect().top * 10) / 10 : null,
    kmbarBottom: bar ? Math.round(bar.getBoundingClientRect().bottom * 10) / 10 : null,
    chipsBottom: q('.ds-kmchips') ? Math.round(q('.ds-kmchips').getBoundingClientRect().bottom * 10) / 10 : null,
    chipsTop: q('.ds-kmchips') ? Math.round(q('.ds-kmchips').getBoundingClientRect().top * 10) / 10 : null,
    quickNode: document.querySelectorAll('.ds-kmqtog,.ds-kmqbtn,.ds-kmquickbar,[data-dskmq]').length,
    csTotal: (q('#cs-total') || {}).value || '', csFee: (q('#cs-fee') || {}).value || '',
    invTxt: q('#dsInvoicePaper') ? q('#dsInvoicePaper').textContent.replace(/\s+/g, ' ') : '',
    toast: (q('#dsToast') || {}).textContent || '',
    note: noteM,
    bigC: q('#dsConsentSum .ds-openbig') ? (() => { const e = q('#dsConsentSum .ds-openbig'); const cs = getComputedStyle(e); const cb = getComputedStyle(e, '::before'); return { bg: cs.backgroundImage, bd: cs.borderTopColor, sh: cs.boxShadow, color: cs.color, dotBg: cb.backgroundColor, dotSh: cb.boxShadow, dotW: cb.width, bf: cs.backdropFilter || cs.webkitBackdropFilter }; })() : null,
    bigI: q('#dsInvSum .ds-openbig') ? (() => { const e = q('#dsInvSum .ds-openbig'); const cs = getComputedStyle(e); const cb = getComputedStyle(e, '::before'); return { bg: cs.backgroundImage, bd: cs.borderTopColor, sh: cs.boxShadow, color: cs.color, dotBg: cb.backgroundColor, dotSh: cb.boxShadow, dotW: cb.width, bf: cs.backdropFilter || cs.webkitBackdropFilter }; })() : null,
    bigF: (() => { const e = q('#dsFeeWrap .ds-openbig'); if (!e) return null; const cs = getComputedStyle(e); const cb = getComputedStyle(e, '::before'); return { bg: cs.backgroundImage, bd: cs.borderTopColor, sh: cs.boxShadow, color: cs.color, dotBg: cb.backgroundColor, dotSh: cb.boxShadow, dotW: cb.width, bf: cs.backdropFilter || cs.webkitBackdropFilter }; })()
  };
}"""


def gold_sig(g):
    if not g:
        return False
    return ('linear-gradient' in (g['bg'] or '') and '245, 158, 11' in (g['sh'] or '')
            and g['color'] == 'rgb(69, 26, 3)' and g['dotBg'] == 'rgb(234, 88, 12)'
            and ('234, 88, 12' in (g['dotSh'] or '') or '245, 158, 11' in (g['dotSh'] or ''))
            and float(str(g['dotW']).replace('px', '') or 0) >= 5 and g['bf'] in ('none', None))


def gold_same(a, b):
    if not a or not b:
        return False
    return (a['bg'] == b['bg'] and a['bd'] == b['bd'] and a['sh'] == b['sh'] and a['color'] == b['color']
            and a['dotBg'] == b['dotBg'] and a['dotSh'] == b['dotSh'] and a['dotW'] == b['dotW'])


def shot(pg, path):
    pg.wait_for_timeout(120)
    pg.screenshot(path=path)


def main():
    httpd = None
    if not LIVE:
        httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base_url = LIVE_URL if LIVE else LOCAL_URL
    print('URL', base_url, 'LIVE' if LIVE else 'LOCAL', flush=True)
    st = {'ytq': [], 'intentResp': {'ok': True, 'intent': 'chat', 'command': '', 'confidence': 0.9, 'corrected': ''}, 'nom': [], 'osrm': []}
    CORS_H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'}

    def make_h(with_geo=True, with_osrm=True):
        def h(route):
            u = route.request.url
            if route.request.method == 'OPTIONS':
                route.fulfill(status=204, headers=CORS_H, body=''); return
            if '/api/tts' in u: route.fulfill(status=200, content_type='audio/wav', body=base.WAV); return
            if '/api/yt-search' in u: route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': []})); return
            if '/api/geo/where' in u: route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'city': '경기', 'gu': '안산시 상록구', 'name': '부곡동'}, ensure_ascii=False)); return
            if '/api/intent' in u: route.fulfill(status=200, content_type='application/json', body=json.dumps(st['intentResp'], ensure_ascii=False)); return
            if 'rekka-ai-proxy.mokis6440.workers.dev' in u and urllib.parse.urlparse(u).path in ('', '/', '/api/chat'):
                route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'reply': '네', 'intent': 'chat', 'command': '', 'followups': [], 'items': []}, ensure_ascii=False)); return
            if 'nominatim.openstreetmap.org' in u:
                qq = urllib.parse.parse_qs(urllib.parse.urlparse(u).query).get('q', [''])[0]
                st['nom'].append(qq)
                arr = None
                for k in NOM:
                    if k in qq: arr = NOM[k]; break
                route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps(arr or [], ensure_ascii=False)); return
            if 'router.project-osrm.org' in u:
                st['osrm'].append(u)
                try:
                    pts = u.split('?')[0].split('/route/v1/driving/')[1].split(';')
                    ll = [[float(x) for x in p.split(',')] for p in pts]
                    km = 0.0
                    for i in range(len(ll) - 1):
                        a = (ll[i][1], ll[i][0]); b = (ll[i + 1][1], ll[i + 1][0])
                        km += hav(a, b) * 1.5
                    coords = []
                    for i in range(len(ll) - 1):
                        for k in range(12):
                            t0 = k / 12.0
                            coords.append([ll[i][0] + (ll[i + 1][0] - ll[i][0]) * t0, ll[i][1] + (ll[i + 1][1] - ll[i][1]) * t0])
                    coords.append(ll[-1])
                    route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'routes': [{'distance': int(round(km) * 1000), 'duration': int(round(km) * 60), 'geometry': {'coordinates': coords}}]})); return
                except Exception as ex:
                    route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'code': 'NoRoute', 'routes': []})); return
            base.make_routes(st)(route)
        return h

    def new_ctx(br, w, hh, real_geo=False, real_tiles=False):
        ctx = br.new_context(viewport={'width': w, 'height': hh}, device_scale_factor=2, is_mobile=True, has_touch=True,
                             permissions=['camera', 'microphone', 'geolocation', 'clipboard-read', 'clipboard-write'],
                             geolocation={'latitude': 37.3345, 'longitude': 126.8636}, timezone_id='Asia/Seoul', accept_downloads=True,
                             user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        h = make_h()
        pats = ['https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**',
                'https://www.youtube.com/**', 'https://www.youtube-nocookie.com/**', 'https://i.ytimg.com/**', 'https://ytimg.com/**',
                'https://api.open-meteo.com/**', 'https://cctv.mock.local/**', 'https://tile.openstreetmap.org/**']
        if not real_geo:
            pats += ['https://router.project-osrm.org/**', 'https://nominatim.openstreetmap.org/**']
        if real_tiles:
            pats = [x for x in pats if 'tile.openstreetmap.org' not in x]
        pats += ['https://photon.komoot.io/**']
        for pat in pats:
            ctx.route(pat, h)
        ctx.add_init_script(base.INIT_JS)
        return ctx

    def goto(pg, url):
        pg.goto(url + '&t=%d' % int(time.time()), wait_until='domcontentloaded', timeout=60000)
        pg.wait_for_timeout(2300)

    def pinch(cdp, cx, cy, d_from, d_to, n=12, gap=28):
        def tp(d):
            return [{'x': cx - d, 'y': cy, 'id': 1}, {'x': cx + d, 'y': cy, 'id': 2}]
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': tp(d_from)})
        time.sleep(0.06)
        for i in range(1, n + 1):
            d = d_from + (d_to - d_from) * (i / float(n))
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': tp(d)})
            time.sleep(gap / 1000.0)
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})

    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                 '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        errs = []
        res_table = {}
        gold_store = {}

        # ══════════════════════ 0. 버전 태그 · 정적 마커 ══════════════════════
        ctx0 = new_ctx(br, 412, 900)
        pg0 = ctx0.new_page()
        pg0.on('pageerror', lambda e: errs.append('V0:' + str(e)[:240]))
        goto(pg0, base_url)
        v0 = pg0.evaluate("""async () => {
          const js = (document.querySelector('script[src*="talk-mode.js"]') || {}).src || '';
          const css = (document.querySelector('link[href*="talk-mode.css"]') || {}).href || '';
          const camJs = (document.querySelector('script[src*="rk-talk-cam-v803.js"]') || {}).src || '';
          const camCss = (document.querySelector('link[href*="rk-talk-cam-v803.css"]') || {}).href || '';
          let sw = '', tm = '', tc = '', th = ''; try { sw = await (await fetch('sw.js?t=' + Date.now())).text(); tm = await (await fetch('assets/talk-mode.js?t=' + Date.now())).text(); tc = await (await fetch('assets/talk-mode.css?t=' + Date.now())).text(); th = await (await fetch('talk.html?t=' + Date.now())).text(); } catch (e) {}
          const iA = tc.lastIndexOf('표준 요금표 거리·금액 칸 개선'); const blk = iA >= 0 ? tc.slice(iA) : '';
          const iM = tm.lastIndexOf('function initMapExtras'); const eM = iM >= 0 ? tm.indexOf('})();', iM) : -1; const mapBlk = (iM >= 0 ? tm.slice(iM, eM > iM ? eM : iM + 9000) : '').replace(/\/\*[\s\S]*?\*\//g, '');
          return { js, css, camJs, camCss,
            cache: sw.includes("var CACHE = 'rekka-24h-v815b'"),
            core: sw.includes("'./talk.html?v=815b'") && sw.includes("'./assets/talk-mode.css?v=815b'") && sw.includes("'./assets/talk-mode.js?v=815b'")
              && sw.includes("'./assets/rk-docscan-v655.js?v=815b'") && sw.includes("'./assets/rk-clean-v655.css?v=815b'")
              && sw.includes("'./assets/rk-cctv-v813.css?v=815b'") && sw.includes("'./assets/rk-talk-cam-v803.js?v=815b'"),
            swNote: sw.indexOf('v815b — 2026-12-21') >= 0,
            m568: th.includes('assets/boot/m56854.js?v=815b'),
            bundle: tm.includes('assets/rk-docscan-v655.js?v=815b') && tm.includes('assets/rk-clean-v655.css?v=815b') && tm.includes('assets/rk-cctv-v813.css?v=815b'),
            noMapZoomHtml: !th.includes('id="mapZoom"') && !th.includes('tr-map-zoom'),
            oldTag: th.includes('?v=813') || th.includes('?v=814k'),
            marks: {
              /* ① 거리 1km + 롱프레스 + 전체선택/enterkeyhint + 5·10·50 없음 */
              kmInput: tm.includes('id="dsKm" class="ds-kmin" type="text" inputmode="numeric" enterkeyhint="done"'),
              kmHold: tm.includes('function dsKmHoldStart') && tm.includes('}, 350);') && tm.includes("dsKmHold.btn.addEventListener('pointerleave'") === false && tm.includes("btn.addEventListener('pointerleave', dsKmHoldLeave)") && tm.includes("window.addEventListener('pointerup', _kmHoldUp, true)") && tm.includes("window.addEventListener('pointercancel', _kmHoldUp, true)"),
              km999: tm.includes('Math.min(999, cur + 1)') && tm.includes('if (km > 999) km = 999;'),
              kmSelect: tm.includes("if (t.id === 'dsKm' || t.id === 'dsKmAmt')") && tm.includes('t.select();') && tm.includes("if (t && (t.id === 'dsKm' || t.id === 'dsKmAmt')) { e.preventDefault(); try { t.blur(); } catch (e0) {} }"),
              noQuick: !tm.includes('ds-kmqbtn') && !tm.includes('ds-kmqtog') && !tm.includes('5·10·50') && !tm.includes('data-dskmq') && !tc.includes('ds-kmqbtn') && !tc.includes('5·10·50') && !th.includes('5·10·50'),
              /* ② #dsKmAmt 직접 입력 */
              amtInput: tm.includes('id="dsKmAmt" class="ds-kmamt" type="text" inputmode="numeric" enterkeyhint="done"') && tm.includes("if (t.id === 'dsKmAmt') { dsAmtManualInput(t); return; }") && tm.includes('function dsAmtManualInput') && tm.includes('function dsClearAmtManual') && tm.includes('function dsAmtManualCommit'),
              amtRevert: tm.includes('dsClearAmtManual();') && tm.includes("dsToast('자동 계산 금액으로 돌아왔어요')") && tm.includes("dsToast('금액을 직접 입력했어요"),
              amtCalc: tm.includes('tow.autoAmount = tow.amount; tow.manual = true; tow.amount = Math.round(ds.amtManualVal)') && tm.includes("'km · 협의금액'") && tm.includes('협의 금액 직접 입력'),
              /* ③ 비봉 고정 */
              placeFix: tm.includes('var PLACE_FIX = {') && tm.includes("'비봉': { lat: 37.2445116, lng: 126.8889023") && tm.includes("'봉담': { lat: 37.1948200, lng: 126.9428800") && tm.includes("'매송': { lat: 37.2777355, lng: 126.8974570") && tm.includes('if (PLACE_FIX[_pfixKey])'),
              /* ④ 핀치 복구 */
              pinch: tm.includes('function mapPinchStart') && tm.includes('function mapPinchMove') && tm.includes('function mapPinchEnd') && tm.includes('function mapPanEnd') && tm.includes("host.addEventListener('touchcancel'") && mapBlk.includes('mapPinchMove(e); return;') && !mapBlk.includes('mapZoomStep(1); pd = nd') && !mapBlk.includes('host.innerHTML'),
              /* CSS */
              cssAmt: blk.includes('#dsWrap .ds-kmbar .ds-kmamt{') && blk.includes('flex:1 1 auto!important') && blk.includes('min-height:40px!important'),
              cssGlow: blk.includes('@keyframes dsInputGlowBlue') && blk.includes('@keyframes dsInputGlowRed') && blk.includes('#dsWrap .ds-kmbar #dsKm:focus') && blk.includes('#dsWrap .ds-kmbar #dsKmAmt:focus') && blk.includes('animation:dsInputGlowBlue') && blk.includes('animation:dsInputGlowRed'),
              cssGold: tc.includes('background:linear-gradient(135deg,#fff5d6 0%,#fcd34d 58%,#f59e0b 100%)!important') && tc.includes('color:#451a03!important') && tc.includes('background:#ea580c;box-shadow:0 0 6px rgba(234,88,12,1)'),
              cssPinch: blk.includes('.tr-route-map .tr-map-inner{ overflow:visible; }'),
              cssNote: blk.includes('.ds-note .ds-notegrip{') && blk.includes('resize:vertical') && blk.includes('#dsNote::-webkit-resizer') && blk.includes('text-align:center; word-break:keep-all'),
              jsNote: tm.includes('ds-notewrap') && tm.includes('ds-notegrip')
            } }; }""")
        _strip = re.sub(r'/\*.*?\*/', '', v0.get('cssBlock') or '', flags=re.S)
        v0['marks']['cssBlur0'] = all(x.strip().lower().startswith('none') for x in re.findall(r'backdrop-filter\s*:\s*([^;}]+)', _strip)) if _strip else True
        ok0 = ('talk-mode.js?v=815b' in v0['js'] and 'talk-mode.css?v=815b' in v0['css'] and 'rk-talk-cam-v803.js?v=815b' in v0['camJs'] and 'rk-talk-cam-v803.css?v=815b' in v0['camCss']
               and v0['cache'] and v0['core'] and v0['swNote'] and v0['m568'] and v0['bundle'] and v0['noMapZoomHtml'] and (not v0['oldTag']) and all(v0['marks'].values()))
        check('v815b-0 버전 태그·정적 마커: talk-mode.css/js?v=815b · rk-talk-cam-v803?v=815b · m56854?v=815b · sw CACHE rekka-24h-v815b + CORE + v815b 주석 · #mapZoom 제거 · 5·10·50 빠른버튼 0 · 거리 1km/999·롱프레스·전체선택·enterkeyhint · #dsKmAmt input·자동복귀·협의금액 · PLACE_FIX(비봉·봉담·매송) · 핀치 mapPinchStart/Move/End · dsInputGlow · 골드 .ds-openbig · note 손잡이/중앙정렬 · blur 0',
              ok0, {'marks': v0['marks'], 'js': v0['js'][-46:], 'css': v0['css'][-52:], 'cache': v0['cache'], 'core': v0['core']})
        ctx0.close()

        # ══════════════════════ 1. 4규격 — 요금표 거리·금액칸 · 만원 입력 · 롱프레스 · 확장 ══════════════════════
        for idx, (name, w, hh) in enumerate(VPS):
            tag = name.split('_')[0]
            is412 = (w == 412 and hh == 900)
            is360 = (w == 360 and hh == 780)
            is674 = (w == 674 and hh == 841)
            is841 = (w == 841 and hh == 674)
            ctx = new_ctx(br, w, hh)
            pg = ctx.new_page()
            pg.on('pageerror', lambda e, t=tag: errs.append(t + ':' + str(e)[:240]))
            goto(pg, base_url)
            m0 = pg.evaluate("() => ({ iw: innerWidth, ih: innerHeight, sw: document.documentElement.scrollWidth, bodySw: document.body.scrollWidth })")
            pg.evaluate("() => window.__talk.openDocSet('fee')"); pg.wait_for_timeout(950)
            pg.evaluate("() => { window.__talk.dsSelectCell(1, 25, false); }"); pg.wait_for_timeout(380)
            m = pg.evaluate(MEAS)
            kmb = m['kmb'] or {}
            items = kmb.get('items') or []
            ids = [x['id'] for x in items]
            amt = m['amt'] or {}
            big = m['big'] or {}
            _barCy = (kmb.get('bar', {}).get('t', 0) + kmb.get('bar', {}).get('b', 0)) / 2.0
            _srt = sorted(items, key=lambda x: x['r']['l'])
            _noov = all(_srt[i + 1]['r']['l'] >= _srt[i]['r']['r'] - 0.5 for i in range(len(_srt) - 1))
            same_row = bool(items) and all(abs((x['r']['t'] + x['r']['b']) / 2.0 - _barCy) <= 4 for x in items) and _noov
            inside = bool(items) and all(x['r']['l'] >= kmb['bar']['l'] - 0.5 and x['r']['r'] <= kmb['bar']['r'] + 0.5 for x in items)
            amt_min = 115 if w <= 380 else 135
            check('v815b-1%s %s: 요금표 기본 — 거리 [−] [25] [+] 1줄(%s) · 5·10·50 빠른버튼 0(노드 %s · bar 자식 %s) · 표 안 밀림(1터치 칩줄 아래 간격 %s ≤ 8 · bar→칩 %s) · 가로 넘침 0(sw %s≤%s · bar %s≤%s)' %
                  (tag, name, ids, m['quickNode'], kmb.get('n'), round((m['tblTop'] or 0) - (m['chipsBottom'] or 0), 1), round((m.get('chipsTop') or 0) - (m['kmbarBottom'] or 0), 1), m['sw'], m['vw'], kmb.get('sw'), kmb.get('cw')),
                  (ids == ['ds-kmlb', 'dsKmMinus', 'dsKm', 'dsKmPlus', 'dsKmAmt', 'ds-openbig'] and m['quickNode'] == 0 and kmb.get('n') == 6
                   and same_row and inside and kmb['sw'] <= kmb['cw'] + 1 and m['sw'] <= m['vw'] + 1
                   and 3 <= ((m['tblTop'] or 0) - (m['chipsBottom'] or 0)) <= 8
                   and 3 <= ((m.get('chipsTop') or 0) - (m['kmbarBottom'] or 0)) <= 8
                   and amt.get('tag') == 'INPUT' and amt.get('type') == 'text' and amt.get('inputmode') == 'numeric' and amt.get('hint') == 'done'
                   and amt.get('val') == '150,500원' and amt.get('txtColor') == 'rgb(185, 28, 28)' and amt.get('bf') in ('none', None)
                   and m['kmIn']['hint'] == 'done' and m['kmIn']['inputmode'] == 'numeric'),
                  {'ids': ids, 'quick': m['quickNode'], 'tableTop': m['tblTop'], 'barBottom': m['kmbarBottom'], 'amt': amt, 'kmIn': m['kmIn'], 'big': big})
            # 금액 칸 폭·높이 · [+] 바로 옆 · [⤢ 크게 보기] 골드
            plus_r = next((x['r']['r'] for x in items if x['id'] == 'dsKmPlus'), None)
            check('v815b-2%s %s: #dsKmAmt 금액 칸 — 우측으로 길고 큰 input(폭 %s≥%s · 높이 %s≥40 · radius %s) · 빨간 금액(«%s» %s) · [+] 바로 옆(간격 %s) · [⤢ 크게 보기] 골드(«%s» %s~%s · bg %s · color %s · ● %s)' %
                  (tag, name, amt.get('w'), amt_min, amt.get('h'), amt.get('radius'), amt.get('val'), amt.get('txtColor'),
                   round((amt['r']['l'] - plus_r) * 10) / 10 if plus_r is not None and amt else None, big.get('txt'),
                   big.get('r', {}).get('l'), big.get('r', {}).get('r'), (big.get('bg') or '')[:48], big.get('color'), big.get('dotBg')),
                  amt and amt.get('w') >= amt_min and amt.get('h') >= 40 and amt.get('flexGrow') == '1'
                  and plus_r is not None and amt['r']['l'] >= plus_r - 0.6 and (amt['r']['l'] - plus_r) <= 12
                  and amt['r']['r'] <= big['r']['l'] + 0.6 and big['r']['r'] >= kmb['bar']['r'] - 12
                  and big.get('txt', '').startswith('⤢ 크게 보기') and gold_sig(big),
                  {'amt': amt, 'big': big, 'ok_glow': gold_sig(big)})
            gold_store[tag] = {'fee': m.get('bigF')}
            # ── #dsKm 터치 → 전체 선택 + 파랑 글로우 + 직접 입력(400) ──
            pg.click('#dsKm'); pg.wait_for_timeout(320)
            f1 = pg.evaluate(MEAS)['kmIn']
            pg.keyboard.type('400', delay=45); pg.wait_for_timeout(320)
            t400 = pg.evaluate(MEAS)
            check('v815b-3%s %s: #dsKm 탭 → 전체 선택(%s~%s/%s) · 파랑 글로우(%s) · caret %s → «400» 입력 즉시 km %s · 금액 «%s» · 총액 %s (2구간 100km 401,500 + 초과 300km×3,350 = 1,406,500)' %
                  (tag, name, f1.get('sel0'), f1.get('sel1'), f1.get('len'), f1.get('anim'), f1.get('caret'), t400['km'], t400['amt']['val'], t400['total']),
                  f1.get('focused') and f1.get('sel0') == 0 and f1.get('sel1') == f1.get('len') and f1.get('anim') == 'dsInputGlowBlue'
                  and t400['km'] == 400 and t400['amt']['val'] == '1,406,500원' and t400['total'] == 1406500,
                  {'f1': f1, 'km': t400['km'], 'amt': t400['amt']['val'], 'total': t400['total']})
            if is360:
                shot(pg, S06)
            pg.keyboard.press('Enter'); pg.wait_for_timeout(320)
            ea = pg.evaluate("() => ({ act: document.activeElement && document.activeElement.id, val: document.getElementById('dsKm').value, km: window.__talk.dsState.km })")
            # ── 100km 경계: 1km 단위(101, 102 — 10단위 점프 0) ──
            pg.evaluate("() => window.__talk.dsSetKm(100)"); pg.wait_for_timeout(250)
            a100 = pg.evaluate("() => window.__talkDSState.towAmount")
            pg.click('#dsKmPlus'); pg.wait_for_timeout(220)
            k101 = pg.evaluate("() => ({ km: window.__talk.dsState.km, tow: window.__talkDSState.towAmount, val: document.getElementById('dsKm').value })")
            pg.click('#dsKmPlus'); pg.wait_for_timeout(220)
            k102 = pg.evaluate("() => ({ km: window.__talk.dsState.km, tow: window.__talkDSState.towAmount })")
            pg.click('#dsKmMinus'); pg.wait_for_timeout(220)
            k101b = pg.evaluate("() => window.__talk.dsState.km")
            check('v815b-4%s %s: 100km 경계 1km(1단위) — Enter 후 키패드 내림(#dsKm blur %s) · 100km %s원 → [+] %skm(«%s» · %s원) → [+] %skm · [−] %skm (10단위 점프 0 · 101km = 401,500+3,350=404,850)' %
                  (tag, name, ea.get('act') or 'blur', a100, k101['km'], k101['val'], k101['tow'], k102['km'], k101b),
                  (ea.get('act') in ('', None)) and k101['km'] == 101 and k101['val'] == '101' and k101['tow'] == 404850 and k102['km'] == 102 and k102['tow'] == 408200 and k101b == 101,
                  {'ea': ea, 'k101': k101, 'k102': k102, 'k101b': k101b})
            # ── 꾹 누르기(롱프레스) — 350ms 뒤 가속 반복 · 항상 1km ──
            pg.evaluate("() => window.__talk.dsSetKm(100)"); pg.wait_for_timeout(250)
            pb = pg.evaluate("() => { const b = document.getElementById('dsKmPlus').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }")
            pg.mouse.move(pb['x'], pb['y']); pg.mouse.down(); pg.wait_for_timeout(880); pg.mouse.up(); pg.wait_for_timeout(350)
            lp = pg.evaluate("() => ({ km: window.__talk.dsState.km, hold: window.__talkKmHold, val: document.getElementById('dsKm').value })")
            pg.click('#dsKmPlus'); pg.wait_for_timeout(260)
            lp1 = pg.evaluate("() => window.__talk.dsState.km")
            mb = pg.evaluate("() => { const b = document.getElementById('dsKmMinus').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }")
            pg.mouse.move(mb['x'], mb['y']); pg.mouse.down(); pg.wait_for_timeout(760); pg.mouse.up(); pg.wait_for_timeout(350)
            lp2 = pg.evaluate("() => ({ km: window.__talk.dsState.km, hold: window.__talkKmHold, val: document.getElementById('dsKm').value })")
            check('v815b-5%s %s: [＋] 꾹 누르기(롱프레스) — 880ms → 100km→%s (fired %s · 가속 반복) · 뗀 뒤 [+]=+1(%s) · [−] 꾹 → %s (fired %s) · 모두 1km 단위' %
                  (tag, name, lp['km'], (lp['hold'] or {}).get('fired'), lp1, lp2['km'], (lp2['hold'] or {}).get('fired')),
                  lp['km'] >= 104 and lp['km'] <= 130 and (lp['hold'] or {}).get('fired', 0) >= 4 and lp1 == lp['km'] + 1
                  and lp2['km'] <= lp1 - 4 and (lp2['hold'] or {}).get('fired', 0) >= 3 and lp2['val'] == str(lp2['km']),
                  {'lp': lp, 'lp1': lp1, 'lp2': lp2})
            # ── 999km 상한 ──
            pg.click('#dsKm'); pg.wait_for_timeout(250)
            pg.keyboard.type('1500', delay=35); pg.wait_for_timeout(260); pg.keyboard.press('Enter'); pg.wait_for_timeout(280)
            k999 = pg.evaluate("() => ({ km: window.__talk.dsState.km, amt: document.getElementById('dsKmAmt').value, total: window.__talkDSState.total, val: document.getElementById('dsKm').value })")
            check('v815b-6%s %s: 최대 999km 상한 — «1500» 입력 → km %s · 금액 «%s»(≥1,000,000원대) · 입력칸 «%s»' % (tag, name, k999['km'], k999['amt'], k999['val']),
                  k999['km'] == 999 and k999['amt'] == '3,413,150원' and k999['total'] == 3413150 and k999['val'] == '999', k999)
            # ── #dsKmAmt 직접 입력(협의 금액) + 동의서/계산서 실시간 연동 + 자동 복귀 ──
            pg.evaluate("() => window.__talk.dsSelectCell(1, 25, false)"); pg.wait_for_timeout(320)
            pg.click('#dsKmAmt'); pg.wait_for_timeout(350)
            fa = pg.evaluate(MEAS)['amt']
            if is412:
                shot(pg, S01)
            pg.keyboard.type('250000', delay=40); pg.wait_for_timeout(320)
            ty = pg.evaluate(MEAS)
            check('v815b-7%s %s: #dsKmAmt 탭 → 커서·전체 선택(%s~%s · «%s») · 빨강 글로우(%s) · caret %s → «250000» 입력 → «%s» · 협의금액(manual %s · 자동 %s원 → %s원) · 동의서 총액 «%s» · 계산서 «협의 금액 직접 입력» %s' %
                  (tag, name, fa.get('sel0'), fa.get('sel1'), fa.get('val'), fa.get('anim'), fa.get('caret'), ty['amt']['val'],
                   ty['amtManual'], ty['towAuto'], ty['tow'], ty['csTotal'], ('있음' if '협의 금액 직접 입력' in ty['invTxt'] else '없음')),
                  fa.get('focused') and fa.get('sel0') == 0 and fa.get('sel1') == len(fa.get('val') or '') and fa.get('anim') == 'dsInputGlowRed' and fa.get('caret') == 'rgb(185, 28, 28)'
                  and ty['amt']['val'] == '250,000' and ty['amtManual'] is True and ty['amtManualVal'] == 250000 and ty['tow'] == 250000
                  and ty['towAuto'] == 150500 and ty['total'] == 250000 and ty['csTotal'] == '250,000원'
                  and '협의금액' in ty['csFee'] and '250,000원' in ty['csFee'] and '협의 금액 직접 입력' in ty['invTxt'] and '250,000' in ty['invTxt'],
                  {'fa': fa, 'amt': ty['amt'], 'total': ty['total'], 'tow': ty['tow'], 'towAuto': ty['towAuto'], 'csTotal': ty['csTotal'], 'csFee': ty['csFee'][:120]})
            pg.keyboard.press('Enter'); pg.wait_for_timeout(420)
            en = pg.evaluate(MEAS)
            check('v815b-8%s %s: Enter(완료) → 포맷 «%s» · 포커스 아웃(%s) · is-manual(%s) · 토스트 «%s»' % (tag, name, en['amt']['val'], (en['amt']['focused']), en['amt']['cls'].find('is-manual') >= 0, en['toast']),
                  en['amt']['val'] == '250,000원' and en['amt']['focused'] is False and 'is-manual' in en['amt']['cls'] and '직접 입력' in en['toast'], {'amt': en['amt'], 'toast': en['toast']})
            pg.click('#dsKmPlus'); pg.wait_for_timeout(380)
            rv = pg.evaluate(MEAS)
            check('v815b-9%s %s: 거리 [+] → 직접 입력 해제·자동 계산 복귀 — km %s · 금액 «%s» · manual %s · is-manual 없음(%s) · 토스트 «%s» · 동의서 총액 «%s»' %
                  (tag, name, rv['km'], rv['amt']['val'], rv['amtManual'], rv['amt']['cls'], rv['toast'], rv['csTotal']),
                  rv['km'] == 26 and rv['amtManual'] is False and rv['amt']['val'] == '167,200원' and 'is-manual' not in rv['amt']['cls']
                  and '자동 계산' in rv['toast'] and rv['total'] == 167200 and rv['csTotal'] == '167,200원',
                  {'km': rv['km'], 'amt': rv['amt'], 'toast': rv['toast'], 'total': rv['total']})
            # 옵션 체크 변경으로도 자동 복귀
            pg.evaluate("() => window.__talk.dsSelectCell(1, 25, false)"); pg.wait_for_timeout(260)
            pg.click('#dsKmAmt'); pg.wait_for_timeout(240); pg.keyboard.type('300000', delay=30); pg.wait_for_timeout(220); pg.keyboard.press('Enter'); pg.wait_for_timeout(320)
            manual_ok = pg.evaluate("() => ({ m: window.__talkDSState.amtManual, t: window.__talkDSState.total })")
            pg.click('#dsBodyBtn'); pg.wait_for_timeout(320)
            opt = pg.evaluate(MEAS)
            pg.click('#dsBodyBtn'); pg.wait_for_timeout(260)
            check('v815b-10%s %s: 옵션(하체작업 1터치) 변경 → 직접 입력 해제·자동 복귀 — manual %s/%s원 → 옵션 후 manual %s · 금액 «%s» · 총액 %s(견인 150,500+하체 47,700)' %
                  (tag, name, manual_ok['m'], manual_ok['t'], opt['amtManual'], opt['amt']['val'], opt['total']),
                  manual_ok['m'] is True and opt['amtManual'] is False and opt['amt']['val'] == '150,500원' and opt['total'] == 150500 + 47700,
                  {'manual_ok': manual_ok, 'opt_amt': opt['amt'], 'total': opt['total']})
            # ── 확장 요금표(100% 풀화면) — 금액 칸 더 시원하게 · 직접 입력 · 400km 계산 ──
            pg.evaluate("() => { window.__talk.dsSelectCell(1, 25, false); }"); pg.wait_for_timeout(240)
            pg.click('.ds-kmbar .ds-openbig'); pg.wait_for_timeout(820)
            pg.evaluate("() => window.__talk.dsSetKm(400)"); pg.wait_for_timeout(300)
            fe = pg.evaluate(MEAS)
            fe_amt = fe['amt'] or {}
            fe_min = 165 if w <= 380 else (200 if w < 674 else 300)
            fe_ok = (fe['full'] is True and fe['fullKind'] == 'fee' and fe['wrapParent'] == 'dsFullSlot' and 'is-fee' in fe['slotClass']
                     and fe['navPath'] == ['v:docset', 'dsf'] and fe['kmb']['sw'] <= fe['kmb']['cw'] + 1 and fe['sw'] <= fe['vw'] + 1
                     and fe_amt.get('w', 0) >= fe_min and fe_amt.get('h', 0) >= 44 and fe_amt.get('val') == '1,406,500원'
                     and fe['total'] == 1406500 and fe['quickNode'] == 0 and fe['big']['disp'] == 'none'
                     and fe['kmb']['n'] == 6 and all(x['r']['l'] >= fe['kmb']['bar']['l'] - 0.5 and x['r']['r'] <= fe['kmb']['bar']['r'] + 0.5 for x in fe['kmb']['items'] if x['r']['w'] > 0))
            check('v815b-11%s %s: 확장 요금표 100%% 풀화면 — 400km 계산 «%s» · 금액 칸 시원하게(폭 %s≥%s · 높이 %s · %s) · 거리 [−]400[+] 1줄 · 빠른버튼 0 · [⤢ 크게 보기] 숨김(%s) · 넘침 0' %
                  (tag, name, fe_amt.get('val'), fe_amt.get('w'), fe_min, fe_amt.get('h'), fe_amt.get('fs'), fe['big']['disp']),
                  fe_ok, {'full': fe['full'], 'kmb': fe['kmb'], 'amt': fe_amt, 'total': fe['total'], 'slot': fe['slotClass']})
            if is412:
                shot(pg, S02)
            if is360:
                shot(pg, S03)
            if is674:
                shot(pg, S05)
            # 확장에서도 금액 직접 입력 → 동의서 연동
            pg.click('#dsKmAmt'); pg.wait_for_timeout(300)
            pg.keyboard.type('500000', delay=35); pg.wait_for_timeout(300)
            ex1 = pg.evaluate(MEAS)
            pg.keyboard.press('Enter'); pg.wait_for_timeout(380)
            ex2 = pg.evaluate(MEAS)
            check('v815b-12%s %s: 확장 요금표에서도 #dsKmAmt 직접 입력 — 탭 → 빨강 글로우(%s) → «500000» → «%s» · 총액 %s · 동의서 «%s» → Enter «%s» · 포커스 아웃 %s' %
                  (tag, name, ex1['amt']['anim'], ex1['amt']['val'], ex1['total'], ex1['csTotal'], ex2['amt']['val'], not ex2['amt']['focused']),
                  ex1['amt']['focused'] and ex1['amt']['anim'] == 'dsInputGlowRed' and ex1['total'] == 500000 and ex1['csTotal'] == '500,000원'
                  and ex1['amt']['val'] == '500,000' and ex2['amt']['val'] == '500,000원' and ex2['amt']['focused'] is False,
                  {'ex1': {'amt': ex1['amt'].get('val'), 'anim': ex1['amt'].get('anim'), 'total': ex1['total'], 'cs': ex1['csTotal']}, 'ex2': {'val': ex2['amt'].get('val'), 'focused': ex2['amt'].get('focused')}})
            # 확장 닫기(뒤로가기 1번 = 요금표 유지)
            pg.go_back(); pg.wait_for_timeout(760)
            bk = pg.evaluate(MEAS)
            check('v815b-13%s %s: 확장 → page.go_back() 1번 = 요금표 유지(홈 튕김 0) — view %s · full %s · nav %s · 금액 «%s»(직접 입력 복귀 확인)' %
                  (tag, name, bk['view'], bk['full'], bk['navPath'], bk['amt']['val']),
                  bk['view'] == 'docset' and bk['full'] is False and bk['navPath'] == ['v:docset'] and 'is-manual' in bk['amt']['cls'],
                  {'view': bk['view'], 'full': bk['full'], 'nav': bk['navPath']})
            # ── 2 구난·실비: 특이사항 메모 끌어내림 손잡이 · 안내문 중앙 정렬 ──
            pg.click('#dsFeeTab2'); pg.wait_for_timeout(420)
            nt = pg.evaluate(MEAS)['note']
            check('v815b-14%s %s: 특이사항 메모 — resize «%s» · 하늘빛 손잡이 %s(모서리 겹침: grip r %s/note r %s · b %s/%s · pointer-events %s) · 안내문 중앙(%s) %s/%s keep-all %s · 잘림 0(sw %s≤cw %s · 줄높이 %s)' %
                  (tag, name, nt['resize'], (nt['grip'] is not None), (nt['grip'] or {}).get('r'), nt['r']['r'], (nt['grip'] or {}).get('b'), nt['r']['b'], (nt['grip'] or {}).get('pe'),
                   nt['cnt']['align'], nt['cnt']['fs'], nt['cnt']['lh'], nt['cnt']['wb'], nt['cnt']['sw'], nt['cnt']['cw'], nt['cnt']['lh']),
                  nt and nt['resize'] == 'vertical' and nt['grip'] and nt['grip']['w'] >= 18 and nt['grip']['h'] >= 16
                  and abs(nt['grip']['r'] - nt['r']['r']) <= 12 and abs(nt['grip']['b'] - nt['r']['b']) <= 12
                  and nt['grip']['bd'] == 'rgb(56, 189, 248)' and nt['grip']['pe'] == 'none'
                  and nt['cnt']['align'] == 'center' and nt['cnt']['fs'] == '11px' and nt['cnt']['wb'] == 'keep-all'
                  and nt['cnt']['sw'] <= nt['cnt']['cw'] + 1 and 14 <= float(str(nt['cnt']['lh']).replace('px', '')) <= 18,
                  nt)
            # ── 3장 [⤢ 크게 보기] 골드 통일(412에서 3장 대조) ──
            if is412:
                pg.click('#dsTab0'); pg.wait_for_timeout(450)
                c0 = pg.evaluate(MEAS)
                pg.click('#dsTab2'); pg.wait_for_timeout(450)
                i0 = pg.evaluate(MEAS)
                gs = {'consent': c0.get('bigC'), 'fee': c0.get('bigF'), 'invoice': i0.get('bigI')}
                check('v815b-15 412×900: 3장 [⤢ 크게 보기] 따뜻한 앰버/골드 포인트 통일 — 동의서·요금표·계산서 모두 골드(%s) · 스타일 동일(%s) · 하늘색 1견인·요금표 탭과 분리 · blur none' %
                      (all(gold_sig(x) for x in gs.values()), gold_same(gs['consent'], gs['fee']) and gold_same(gs['consent'], gs['invoice'])),
                      {'ok_sig': [gold_sig(x) for x in gs.values()], 'bg': (gs['fee'] or {}).get('bg', '')[:70], 'color': (gs['fee'] or {}).get('color'), 'dot': (gs['fee'] or {}).get('dotBg')})
            res_table[name] = {'pageerror': len([e for e in errs if e.startswith(tag)]), 'overflowX': max(m0['sw'] - m0['iw'], 0)}
            ctx.close()

        # ══════════════════════ 2. 경로 지도 · 비봉 고정 · 핀치 줌 복구 (412×900) ══════════════════════
        ctx2 = new_ctx(br, 412, 900, real_tiles=True)
        pg2 = ctx2.new_page()
        pg2.on('pageerror', lambda e: errs.append('MAP:' + str(e)[:240]))
        goto(pg2, base_url)
        pg2.evaluate("() => window.__talk.openView('route', { raw: '' })"); pg2.wait_for_timeout(800)
        st['nom'].clear(); st['osrm'].clear()
        pg2.evaluate("() => window.__talk.runRouteFromText('봉담에서 비봉까지')"); pg2.wait_for_timeout(2600)
        r1 = pg2.evaluate("""() => { const R = window.__talk.state.route; const m = document.getElementById('routeMap'); const b = m.getBoundingClientRect();
          return { ok: !!(R && R.ok), km: R && R.km, min: R && R.min, o: R && R.o, d: R && R.d, fit: window.__talk.state.routeFit,
            rect: { x: b.left, y: b.top, w: b.width, h: b.height }, tiles: document.querySelectorAll('#routeMap img.tr-tile').length,
            mapZoom: !!document.getElementById('mapZoom'), mapZoomCls: document.querySelectorAll('.tr-map-zoom').length,
            ta: getComputedStyle(m).touchAction, innerOv: getComputedStyle(document.querySelector('#routeMap .tr-map-inner') || m).overflow,
            sumTxt: (document.getElementById('routeSum') || {}).textContent || '', sub: (document.getElementById('routeSub') || {}).textContent || '' }; }""")
        o, d = r1.get('o') or {}, r1.get('d') or {}
        check('v815b-16 경로 «봉담 → 비봉» = 화성 비봉면 고정 — 출발 %s(%s·%s·%s) → 도착 %s(%s·%s·%s) · %.1fkm·%s분 (북한산 50.7km 아님 · 6~12km) · Nominatim 호출 %d(고정 사전 직통)' %
              (o.get('name'), o.get('lat'), o.get('lng'), o.get('_label'), d.get('name'), d.get('lat'), d.get('lng'), d.get('_label'), r1.get('km') or 0, r1.get('min'), len(st['nom'])),
              r1['ok'] and abs(o.get('lat', 0) - FIX_BONGDAM[0]) < 1e-4 and abs(o.get('lng', 0) - FIX_BONGDAM[1]) < 1e-4 and o.get('_fixed') is True
              and abs(d.get('lat', 0) - FIX_BIBONG[0]) < 1e-4 and abs(d.get('lng', 0) - FIX_BIBONG[1]) < 1e-4 and d.get('_fixed') is True
              and 6 <= (r1.get('km') or 0) <= 12 and len(st['nom']) == 0 and '봉담읍' in (o.get('_label') or '') and '비봉면' in (d.get('_label') or ''),
              {'km': r1.get('km'), 'min': r1.get('min'), 'o': o, 'd': d, 'nom': st['nom'][:4]})
        check('v815b-17 경로 지도 우측 [+][−] 버튼 정리(#mapZoom 없음 %s · .tr-map-zoom %d) · touch-action «%s» · inner overflow «%s» · 타일 %d장 · 요약 «%s»' %
              (not r1['mapZoom'], r1['mapZoomCls'], r1['ta'], r1['innerOv'], r1['tiles'], (r1['sumTxt'] or '')[:60]),
              (not r1['mapZoom']) and r1['mapZoomCls'] == 0 and r1['ta'] == 'none' and r1['innerOv'] == 'visible' and r1['tiles'] >= 2
              and ('봉담' in (r1['sub'] or '')) and ('비봉' in (r1['sub'] or '')),
              {'ta': r1['ta'], 'innerOv': r1['innerOv'], 'tiles': r1['tiles'], 'sub': r1['sub']})
        pg2.wait_for_timeout(1200)
        shot(pg2, S04)
        # ── 두 손가락 핀치 줌 (CDP 실제 터치 파이프라인) ──
        cdp = ctx2.new_cdp_session(pg2)
        rr = r1['rect']
        cx = rr['x'] + rr['w'] / 2.0; cy = rr['y'] + rr['h'] / 2.0
        z0 = (r1.get('fit') or {}).get('z')
        pinch(cdp, cx, cy, 26, 150, n=12)
        pg2.wait_for_timeout(420)
        p_out = pg2.evaluate("() => ({ rv: window.__talk.state.routeView, pinch: window.__talkMapPinch, steps: window.__talkMapPinchSteps || 0, done: window.__talkMapPinchDone || 0, tf: (document.querySelector('#routeMap .tr-map-inner') || {}).style ? document.querySelector('#routeMap .tr-map-inner').style.transform : '', tiles: document.querySelectorAll('#routeMap img.tr-tile').length })")
        z_out = (p_out.get('rv') or {}).get('z')
        check('v815b-18 두 손가락 핀치 줌인 — 두 손가락 벌리기(26→150 · 12 move) → z %s→%s(커밋) · scale %s · moves %s · __talkMapPinchSteps %s · transform 해제 «%s» · 타일 %d장 (이전 버그: 1단 확대 후 touchmove 끊김)' %
              (z0, z_out, (p_out.get('pinch') or {}).get('scale'), (p_out.get('pinch') or {}).get('moves'), p_out.get('steps'), p_out.get('tf'), p_out.get('tiles')),
              z_out is not None and z0 is not None and z_out >= z0 + 1 and (p_out.get('pinch') or {}).get('committed') is True
              and (p_out.get('pinch') or {}).get('scale', 0) > 1.5 and (p_out.get('pinch') or {}).get('moves', 0) >= 10
              and p_out.get('steps', 0) >= 10 and p_out.get('done', 0) >= 1 and p_out.get('tf') == '' and p_out.get('tiles', 0) >= 2,
              {'z0': z0, 'zOut': z_out, 'pinch': p_out.get('pinch'), 'steps': p_out.get('steps'), 'tiles': p_out.get('tiles')})
        # 줌인 상태에서 핀치 줌아웃 (모으기)
        pinch(cdp, cx, cy, 150, 26, n=12)
        pg2.wait_for_timeout(420)
        p_in = pg2.evaluate("() => ({ rv: window.__talk.state.routeView, pinch: window.__talkMapPinch, steps: window.__talkMapPinchSteps || 0, done: window.__talkMapPinchDone || 0 })")
        z_in = (p_in.get('rv') or {}).get('z')
        check('v815b-19 두 손가락 핀치 줌아웃 — 두 손가락 모으기(150→26) → z %s→%s (줌아웃 정상 · «지도 확대만됨» 해소) · scale %s · done %s' %
              (z_out, z_in, (p_in.get('pinch') or {}).get('scale'), p_in.get('done')),
              z_in is not None and z_out is not None and z_in <= z_out - 1 and (p_in.get('pinch') or {}).get('committed') is True
              and (p_in.get('pinch') or {}).get('scale', 9) < 0.7 and p_in.get('done', 0) >= 2,
              {'zOut': z_out, 'zIn': z_in, 'pinch': p_in.get('pinch')})
        # 한 손가락 드래그(팬) — transform 후 커밋
        c0 = pg2.evaluate("() => window.__talk.state.routeView || window.__talk.state.routeFit")
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': cx, 'y': cy, 'id': 1}]})
        for i in range(8):
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': cx - (i + 1) * 8, 'y': cy + (i + 1) * 3, 'id': 1}]})
            time.sleep(0.02)
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        pg2.wait_for_timeout(380)
        pn = pg2.evaluate("() => ({ rv: window.__talk.state.routeView, pans: window.__talkMapPans || 0, pan: window.__talkMapPan || null })")
        check('v815b-20 경로 지도 한 손가락 드래그(팬) — pans %s · 중심 이동 %s,%s → %s,%s · 커밋 %s' %
              (pn.get('pans'), round(c0.get('lng', 0), 4), round(c0.get('lat', 0), 4), round((pn.get('rv') or {}).get('lng', 0), 4), round((pn.get('rv') or {}).get('lat', 0), 4), bool(pn.get('pan'))),
              pn.get('pans', 0) >= 5 and (pn.get('rv') or {}).get('lng') != c0.get('lng') and pn.get('pan') is not None, pn)
        # ── 명시 한정어(«북한산 비봉»·«서울 비봉»)는 화성 고정하지 않고 산봉우리로 ──
        st['nom'].clear()
        pg2.evaluate("() => window.__talk.runRouteFromText('봉담에서 북한산 비봉까지')"); pg2.wait_for_timeout(2400)
        r2 = pg2.evaluate("() => { const R = window.__talk.state.route; return { ok: !!(R && R.ok), km: R && R.km, d: R && R.d, o: R && R.o }; }")
        d2 = r2.get('d') or {}
        pg2.evaluate("() => window.__talk.runRouteFromText('봉담에서 서울 비봉까지')"); pg2.wait_for_timeout(2400)
        r3 = pg2.evaluate("() => { const R = window.__talk.state.route; return { ok: !!(R && R.ok), km: R && R.km, d: R && R.d }; }")
        d3 = r3.get('d') or {}
        check('v815b-21 한정어 «북한산 비봉»·«서울 비봉» — 화성 고정 제외 · 산봉우리 검색 유지: 북한산 비봉 → %s,%s(%.1fkm · fixed %s) · 서울 비봉 → %s,%s(%.1fkm) · Nominatim 호출 %d' %
              (d2.get('lat'), d2.get('lng'), r2.get('km') or 0, d2.get('_fixed'), d3.get('lat'), d3.get('lng'), r3.get('km') or 0, len(st['nom'])),
              r2.get('ok') and abs(d2.get('lat', 0) - PEAK_BIBONG[0]) < 1e-3 and abs(d2.get('lng', 0) - PEAK_BIBONG[1]) < 1e-3 and not d2.get('_fixed') and (r2.get('km') or 0) > 40
              and r3.get('ok') and abs(d3.get('lat', 0) - PEAK_BIBONG[0]) < 1e-3 and abs(d3.get('lng', 0) - PEAK_BIBONG[1]) < 1e-3 and not d3.get('_fixed')
              and len(st['nom']) >= 1,
              {'d2': d2, 'd3': d3, 'nom': st['nom'][:4]})
        # ── 매송 → 비봉 ──
        pg2.evaluate("() => window.__talk.runRouteFromText('매송에서 비봉까지')"); pg2.wait_for_timeout(2400)
        r4 = pg2.evaluate("() => { const R = window.__talk.state.route; return { ok: !!(R && R.ok), km: R && R.km, o: R && R.o, d: R && R.d, min: R && R.min }; }")
        o4, d4 = r4.get('o') or {}, r4.get('d') or {}
        check('v815b-22 경로 «매송 → 비봉» — 출발 %s(%s,%s·%s) → 도착 %s(%s,%s·%s) · %.1fkm (4~12km · 북한산 아님)' %
              (o4.get('name'), o4.get('lat'), o4.get('lng'), o4.get('_label'), d4.get('name'), d4.get('lat'), d4.get('lng'), d4.get('_label'), r4.get('km') or 0),
              r4['ok'] and abs(o4.get('lat', 0) - FIX_MAESONG[0]) < 1e-4 and abs(o4.get('lng', 0) - FIX_MAESONG[1]) < 1e-4 and o4.get('_fixed') is True
              and abs(d4.get('lat', 0) - FIX_BIBONG[0]) < 1e-4 and d4.get('_fixed') is True and 4 <= (r4.get('km') or 0) <= 12,
              {'o': o4, 'd': d4, 'km': r4.get('km')})
        ctx2.close()

        # ══════════════════════ 3. 실네트워크(Nominatim/OSRM 실서버) 경로 검증 ══════════════════════
        try:
            ctxR = new_ctx(br, 412, 900, real_geo=True)
            pgR = ctxR.new_page()
            pgR.on('pageerror', lambda e: errs.append('REAL:' + str(e)[:240]))
            goto(pgR, base_url)
            pgR.evaluate("() => window.__talk.openView('route', { raw: '' })"); pgR.wait_for_timeout(700)
            def run_real(txt, wait_s=14):
                pgR.evaluate("(t) => window.__talk.runRouteFromText(t)", txt)
                t0 = time.time()
                while time.time() - t0 < wait_s:
                    pgR.wait_for_timeout(600)
                    rr_ = pgR.evaluate("() => { const R = window.__talk.state.route; return R ? { ok: !!R.ok, km: R.km, min: R.min, o: R.o, d: R.d, key: R.key } : null; }")
                    if rr_ and rr_.get('ok') and txt.split('에서')[0] in (rr_.get('key') or ''):
                        return rr_
                return pgR.evaluate("() => { const R = window.__talk.state.route; return R ? { ok: !!R.ok, km: R.km, min: R.min, o: R.o, d: R.d, key: R.key } : null; }")
            real1 = run_real('봉담에서 비봉까지')
            real2 = run_real('매송에서 비봉까지')
            ro, rd = (real1 or {}).get('o') or {}, (real1 or {}).get('d') or {}
            ro2, rd2 = (real2 or {}).get('o') or {}, (real2 or {}).get('d') or {}
            ok_r1 = bool(real1 and real1.get('ok') and abs(ro.get('lat', 0) - FIX_BONGDAM[0]) < 1e-4 and abs(rd.get('lat', 0) - FIX_BIBONG[0]) < 1e-4 and 6 <= (real1.get('km') or 0) <= 15)
            ok_r2 = bool(real2 and real2.get('ok') and abs(ro2.get('lat', 0) - FIX_MAESONG[0]) < 1e-4 and abs(rd2.get('lat', 0) - FIX_BIBONG[0]) < 1e-4 and 5 <= (real2.get('km') or 0) <= 15)
            check('v815b-23 실네트워크(OSRM 실서버) 경로 — 봉담→비봉 %s · 매송→비봉 %s · 봉담→비봉 %.1fkm·%s분(6~15) · 매송→비봉 %.1fkm·%s분(5~15) · 북한산 50km 아님' %
                  (ro.get('name') + '→' + rd.get('name'), ro2.get('name') + '→' + rd2.get('name'), (real1 or {}).get('km') or 0, (real1 or {}).get('min'), (real2 or {}).get('km') or 0, (real2 or {}).get('min')),
                  ok_r1 and ok_r2, {'r1': real1, 'r2': real2})
            ctxR.close()
        except Exception as ex:
            check('v815b-23 실네트워크(OSRM 실서버) 경로', False, 'err: ' + str(ex)[:200])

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
            check('v815b-24 LIVE CDN sha256 100%% 일치(로컬 = 실서버): %d개 수정 프론트 파일 전부' % len(files), all(x is True for x in hres.values()), hres)

        # 캡처 저장 확인
        for sp in (S01, S02, S03, S04, S05, S06):
            check('v815b 캡처 확인: ' + os.path.basename(sp), os.path.exists(sp) and os.path.getsize(sp) > 15000, os.path.getsize(sp) if os.path.exists(sp) else 'missing')

        check('v815b-25 pageerror 총 0 (전 컨텍스트)', len(errs) == 0, errs[:5])

        print('FAILS(%d): %s' % (len(fails), fails), flush=True)
        print('TABLE ' + json.dumps(res_table, ensure_ascii=False), flush=True)
        br.close()
        if httpd:
            httpd.shutdown()


if __name__ == '__main__':
    main()
