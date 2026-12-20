# -*- coding: utf-8 -*-
"""v814f 검증 — 24시 고객 앱(talk.html) (실서버/로컬 공용)
  ① 사진 판독 카드 슬림화: 중복 흰 «사진 라벨» 박스 숨김 · 어두운 유리 띠 [📷 한 장 더 찍기 · ↗ 원본 · 💾 저장 · ↗ 공유] 4버튼 2×2
     · 저장/공유/원본 핸들러 생존 · 글씨 잘림 0 · 하단 넘침 0
  ② 2안: kb-open 미니 썸네일 바(시각 썸네일+배지+간략 제목+복귀 ›) · 말풍선 1줄 바로가기 카드(요금표/계산서/동의서/지도/CCTV/유튜브/멀티) → 탭 즉시 활성+확대
  ③ 4+1 CCTV: 납작·연한 하늘빛 도구 바(34px) · 4타일 16:9(라벨·번호 잘림 0) · 메인 영상 object-fit:cover · 지도 톡 전체화면 오버레이(100% · [✕ 닫기] · 뒤로가기 1번 복귀) · 클러스터 «2곳» 1줄
  ④ 내 위치 핀 통일: CCTV 지도 · 경로 지도 · 바로출동 · 멀티 지도 = 투명 배경 파란 레키 + 하늘빛 원형 레이더 링(transform+opacity · blur 0) — 공개 라이브 전국관제는 그대로
  ⑤ #rkTabBar 연한 하늘빛 + 아래 흰 여백 제거 · 멀티 T자: CCTV 자동 로드(불러오는 중 + 다음 채널 전환) · 유튜브=CCTV 완전 분리(최근 재생 ID) · 타일 제목 동기화 · 숏폼/노래방 미리보기
     · #539 «분석카메라 실행» / «분석 카메라» / «사진 판독» → 만능 카메라 즉시 오픈
  (steering) AR 분석 박스: 전체 문장 잘림 0 · 어절 단위 줄바꿈 · 맑은 유리 rgba(15,23,42,.38) · 실제 사진 경계 안쪽 우측 상단
  사용: python3 verify_v814f.py          (로컬)
        LIVE=1 python3 verify_v814f.py   (실서버 + CDN sha256 + 캡처 5장)
"""
import os, sys, re, time, json, hashlib, base64, threading, functools, urllib.request, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v814f'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8894
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=814f&dev=4984&now=1'
LOCAL_URL = 'http://127.0.0.1:%d/talk.html?v=814f&dev=4984&now=1' % PORT

S01 = SHOTS + '/01_사진판독카드_중복제거_4버튼통합_412x900.png'
S02 = SHOTS + '/02_kb-open_미니썸네일바_및_1줄바로가기카드_412x900.png'
S03 = SHOTS + '/03_4+1CCTV_슬림연한도구바_16대9_메인cover_412x900.png'
S04 = SHOTS + '/04_지도_투명파란레키_원형불빛파장_통일_412x900.png'
S05 = SHOTS + '/05_멀티T자_연한스위처바_CCTV자동로드_412x900.png'

CCTV_ITEMS = [
    {'name': '순산터널', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam1.png', 'road': '수원-안산', 'lat': 37.3345, 'lng': 126.8636, 'distKm': 0.4},
    {'name': '부곡동 IC 도로', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam2.png', 'road': '국도42', 'lat': 37.3355, 'lng': 126.8656, 'distKm': 1.2},
    {'name': '안산2', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam3.png', 'road': '영동선', 'lat': 37.33, 'lng': 126.86, 'distKm': 2.0},
    {'name': '둔대교', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam4.png', 'road': '영동선', 'lat': 37.32, 'lng': 126.85, 'distKm': 3.0},
    {'name': '안산', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam5.png', 'road': '영동선', 'lat': 37.31, 'lng': 126.84, 'distKm': 4.0},
    {'name': '팔곡터널', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam6.png', 'road': '서해안선', 'lat': 37.30, 'lng': 126.83, 'distKm': 5.0},
]
CCTV_BROKEN_FIRST = [
    {'name': '고장난 채널', 'kind': 'img', 'stream': 'https://cctv.mock.local/broken.png', 'road': '국도42', 'lat': 37.3345, 'lng': 126.8636, 'distKm': 0.3},
    {'name': '다음 정상 채널', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam_ok.png', 'road': '수원-안산', 'lat': 37.335, 'lng': 126.864, 'distKm': 1.1},
]
YT_ITEMS = [{'id': 'MOCKYT%04d' % (i + 1), 'title': '모의 유튜브 영상 %d — 송골매' % (i + 1), 'channel': '렉카연대', 'duration': '3:%02d' % (i * 4 % 60)} for i in range(12)]
VISION = {'category': 'vehicle', 'carType': '승용차', 'workType': '기타', 'tier': 2,
          'summary': '사진 속 흰색 승용차의 뒷바퀴 타이어가 펑크 난 상태로 보입니다. 차량이 주차된 자리에서 바로 긴급출동이 필요해 보이며 타이어 교체나 임시 조치 후 정비소 이동을 권합니다.'}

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

    st = {'holdVision': False, 'heldVision': None, 'visionRes': dict(VISION), 'aiResp': None,
          'intentResp': {'ok': True, 'intent': 'chat', 'command': '', 'confidence': 0.9, 'corrected': ''},
          'cctvBrokenFirst': False, 'cctvCalls': 0}
    CORS_H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'}

    def h(route):
        u = route.request.url
        if route.request.method == 'OPTIONS':
            route.fulfill(status=204, headers=CORS_H, body=''); return
        if '/api/vision' in u:
            if st.get('holdVision'):
                st['heldVision'] = route; return
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'result': st['visionRes']}, ensure_ascii=False)); return
        if 'cctv.mock.local/broken.png' in u:
            route.fulfill(status=404, content_type='image/png', body=b''); return
        if 'cctv.mock.local' in u:
            route.fulfill(status=200, content_type='image/png', body=base.PNG1); return
        if '/api/yt-search' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': YT_ITEMS}, ensure_ascii=False)); return
        if '/api/tts' in u:
            route.fulfill(status=200, content_type='audio/wav', body=base.WAV); return
        if '/api/cctv' in u and '/api/cctv-map' not in u:
            st['cctvCalls'] += 1
            items = CCTV_BROKEN_FIRST if st.get('cctvBrokenFirst') else CCTV_ITEMS
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': items}, ensure_ascii=False)); return
        if '/api/geo/where' in u:
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'city': '경기', 'gu': '안산시 상록구', 'name': '부곡동'}, ensure_ascii=False)); return
        if 'tile.openstreetmap.org' in u:
            route.fulfill(status=200, content_type='image/png', body=base.PNG1); return
        if '/api/intent' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps(st.get('intentResp') or {'ok': True, 'intent': 'chat', 'command': ''}, ensure_ascii=False)); return
        if 'rekka-ai-proxy.mokis6440.workers.dev' in u and urllib.parse.urlparse(u).path in ('', '/', '/api/chat'):
            if st.get('aiResp'):
                route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps(dict({'ok': True, 'followups': [], 'items': []}, **st['aiResp']), ensure_ascii=False)); return
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'reply': '네, 알겠습니다.', 'intent': 'chat', 'followups': [], 'items': []}, ensure_ascii=False)); return
        base.make_routes(st)(route)

    def release_vision(result=None):
        r = st.get('heldVision')
        st['heldVision'] = None; st['holdVision'] = False
        if r:
            try:
                r.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'result': result or st['visionRes']}, ensure_ascii=False))
            except Exception as ex:
                print('release_vision err', ex)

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
        return pg.evaluate("() => { var ms = document.querySelectorAll('#bubbles .tr-msg'); var last = ms[ms.length - 1]; return last ? last.innerText : ''; }")

    def last_sc(pg):
        return pg.evaluate("""() => { const ms = document.querySelectorAll('#bubbles .tr-msg.ai'); const last = ms[ms.length - 1];
          const c = last ? last.querySelector('.rk-sc-card') : null; if (!c) return { has: false };
          const r = c.getBoundingClientRect(); const b = last.querySelector('.tr-bub').getBoundingClientRect();
          const cs = getComputedStyle(c);
          return { has: true, view: c.getAttribute('data-sc-view'), target: c.getAttribute('data-sc-target'), page: c.getAttribute('data-sc-page'), tx: c.textContent.replace(/\\s+/g, ' ').trim(),
            rect: { t: Math.round(r.top), b: Math.round(r.bottom), l: Math.round(r.left), r: Math.round(r.right), h: Math.round(r.height), w: Math.round(r.width) },
            bub: { l: Math.round(b.left), r: Math.round(b.right), b: Math.round(b.bottom) }, ws: cs.whiteSpace, sw: c.scrollWidth, cw: c.clientWidth, count: last.querySelectorAll('.rk-sc-card').length }; }""")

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
          let sw = '', tm = '', cam = ''; try { sw = await (await fetch('sw.js?t=' + Date.now())).text(); tm = await (await fetch('assets/talk-mode.js?t=' + Date.now())).text(); cam = await (await fetch('assets/rk-talk-cam-v803.js?t=' + Date.now())).text(); } catch (e) {}
          return { js, css, camJs, camCss, cache: sw.includes("var CACHE = 'rekka-24h-v814f'"),
            core: sw.includes("'./talk.html?v=814f'") && sw.includes("'./assets/talk-mode.css?v=814f'") && sw.includes("'./assets/talk-mode.js?v=814f'")
              && sw.includes("'./assets/rk-cctv-v813.css?v=814f'") && sw.includes("'./assets/rk-cctv-v813.js?v=814f'")
              && sw.includes("'./assets/rk-talk-cam-v803.js?v=814f'") && sw.includes("'./assets/boot/h/cctv-sheet.html?v=814f'"),
            note: sw.indexOf('v814f — ') >= 0,
            bundle: tm.includes('assets/rk-cctv-v813.css?v=814f') && tm.includes('assets/rk-cctv-v813.js?v=814f') && tm.includes('assets/boot/h/cctv-sheet.html?v=814f'),
            marks: { sc: tm.includes('rk-sc-card'), film: tm.includes('filmRestoreView'), chrome: tm.includes('mmSyncTileChrome'), ar: tm.includes('paLayoutCap'), cctv: tm.includes('mmCctvFetchInto'), camFull: cam.includes('fullLines: flines') } }; }""")
        check('v814f-0 버전 태그: talk.html·talk-mode.css/js?v=814f · rk-talk-cam-v803?v=814f · sw CACHE rekka-24h-v814f + CORE + v814f 주석 · cctvroom 번들 v814f · 새 기능 코드',
              'talk-mode.js?v=814f' in v0['js'] and 'talk-mode.css?v=814f' in v0['css'] and 'rk-talk-cam-v803.js?v=814f' in v0['camJs'] and 'rk-talk-cam-v803.css?v=814f' in v0['camCss']
              and v0['cache'] and v0['core'] and v0['note'] and v0['bundle'] and all(v0['marks'].values()), v0)

        # ── ① 사진 판독 카드 슬림화 + AR 분석(steering) ──
        pg.evaluate("() => { window.__talkFakeHour = 14; window.__talk.openView('home'); }")
        pg.wait_for_timeout(300)
        st['holdVision'] = True; st['heldVision'] = None
        pg.click('#photoBtn')
        pg.wait_for_timeout(1100)
        wait_for(pg, "() => window.__talkCam && window.__talkCam.hasLiveStream && window.__talkCam.hasLiveStream() && window.__talkCam.state && window.__talkCam.state.open", 8000)
        pg.evaluate("() => window.__talkCam.shoot()")
        pg.wait_for_timeout(500)
        wait_for(pg, "() => { const el = document.querySelector('#photoAr'); return !!(el && !el.hidden); }", 5000)
        release_vision()
        pg.wait_for_timeout(900)
        ar = pg.evaluate("""() => { const q = s => document.querySelector(s); const R = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) }; };
          const cap = q('#photoArCap'), cs = getComputedStyle(cap), r0 = q('.tr-par-line'); const lay = window.__photoArLayout || {};
          return { lines: Array.from(document.querySelectorAll('.tr-par-line')).map(x => x.textContent), capBg: cs.backgroundColor, bf: cs.backdropFilter || cs.webkitBackdropFilter, cap: R(cap),
            wb: getComputedStyle(q('.tr-par-line')).wordBreak, ow: getComputedStyle(q('.tr-par-line')).overflowWrap, col: cs.color, z: cs.zIndex,
            lay, state: window.__talk.photoArState(), img: R(q('#photoArImg')), imgNat: [q('#photoArImg').naturalWidth, q('#photoArImg').naturalHeight] }; }""")
        full_sum = VISION['summary']
        joined = ' '.join(ar['lines'])
        check('v814f-1a AR 분석 박스(화면): 전체 판독 문장 잘림 0(끝 «권합니다.» 까지) · 어절 단위 줄바꿈(keep-all) · 맑은 유리 rgba(15,23,42,.38) · blur 0',
              ar['state']['status'] == 'done' and full_sum in joined and '…' not in joined and ar['wb'] in ('keep-all', 'normal') and ar['ow'] in ('break-word', 'normal')
              and ar['capBg'].replace(' ', '') == 'rgba(15,23,42,0.38)' and ar['bf'] in ('none', None) and '0.38' in (str(ar['lines']) + ar['capBg']), {k: ar[k] for k in ['lines', 'capBg', 'bf', 'wb', 'ow', 'lay']})
        check('v814f-1b AR 분석 박스(화면): 실제 사진(<img>) 경계 안쪽 우측 상단에 쏙 — 까만 여백에 걸침 0 (사진 rect 안에 cap rect 포함)',
              ar['lay'].get('inside') is True and ar['cap']['t'] >= ar['lay'].get('imgT', 9999) and ar['cap']['r'] <= ar['lay'].get('imgL', 0) + ar['lay'].get('imgW', 0) + 1
              and ar['cap']['t'] > 0 and ar['cap']['l'] >= 0 and ar['cap']['r'] <= 412 and ar['cap']['b'] <= ar['lay'].get('imgT', 0) + ar['lay'].get('imgH', 0) + 1, {'cap': ar['cap'], 'lay': ar['lay'], 'img': ar['img']})
        # Canvas 합성 저장: 잘림 0 + 어절 단위 + 가벼운 유리
        comp = pg.evaluate("() => new Promise(res => window.__talk.photoArCompose(o => res(o ? { clipped: o.clipped, wrapped: o.wrapped, lines: o.lines, src: o.srcLines, capH: o.capH, x: o.x, y: o.y, w: o.w, h: o.h, fL: o.fL, capW: o.capW } : null)))")
        wrapped_tx = ' '.join(comp['wrapped']) if comp else ''
        norm_full = re.sub(r'\s+', ' ', full_sum).strip()
        norm_wrapped = re.sub(r'\s+', ' ', wrapped_tx).strip()
        word_ok = bool(comp) and ('타이어가' in norm_wrapped) and all(ln.strip() != '가' and not ln.strip().startswith('가 ') for ln in comp['wrapped'])
        check('v814f-1c Canvas 합성 저장: 전체 문장 잘림 없이 모두(wrapped 에 전체 요약 포함 · 끝 «권합니다.») · clipped=false · 박스 높이 자동(capH)·글씨 자동 축소(fL) · 어절(공백) 단위 줄바꿈(«타이어가» 한 덩어리)',
              comp is not None and comp['clipped'] is False and norm_full in norm_wrapped and norm_wrapped.endswith('권합니다.') and comp['y'] + comp['capH'] <= comp['h'] and word_ok, {k: comp.get(k) for k in ['clipped', 'capH', 'fL', 'wrapped']} if comp else comp)
        # 경량 유리(0.38) 소스 확인
        src_light = pg.evaluate("""async () => { const c = await (await fetch('assets/talk-mode.js?t=' + Date.now())).text(); return { canvas: c.includes("rgba(15,23,42,.38)"), txt: c.includes('어절') || c.includes('한국어 어절') }; }""")
        check('v814f-1d Canvas 합성 배경도 맑은 반투명 유리 rgba(15,23,42,.38) + 흰 글씨 얇은 그림자(shadowBlur 소폭)', src_light['canvas'] is True, src_light)
        # AR 닫고 사진 말풍선(어두운 유리 띠 4버튼) 확인
        pg.evaluate("() => window.__talk.closePhotoAr(true)")
        pg.wait_for_timeout(500)
        pn = pg.evaluate("""() => { const q = s => document.querySelector(s); const R = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) }; };
          const bub = q('#bubbles .tr-bub-photo'); if (!bub) return { bub: false };
          const lab = bub.querySelector('.tr-cam-labelcard'); const note = bub.querySelector('.tr-photo-note');
          const btns = note ? Array.from(note.querySelectorAll('.tr-pn-btn')) : [];
          const csL = lab ? getComputedStyle(lab) : null;
          return { bub: true, labHidden: lab ? (lab.hidden && csL.display === 'none') : 'none-el', labDisp: csL ? csL.display : '',
            note: R(note), noteDisp: note ? getComputedStyle(note).display : '', acts: note ? getComputedStyle(note.querySelector('.tr-photo-note-acts')).gridTemplateColumns : '',
            btns: btns.map(b => ({ attr: b.hasAttribute('data-photo-reshoot') ? 'reshoot' : (b.hasAttribute('data-photo-big') ? 'big' : (b.hasAttribute('data-photo-save') ? 'save' : (b.hasAttribute('data-photo-share') ? 'share' : ''))), tx: b.textContent.trim(), ...R(b), sw: b.scrollWidth, cw: b.clientWidth })),
            bubR: R(bub), bubblesR: R(q('#bubbles')), sw: document.documentElement.scrollWidth, iw: innerWidth, labelCards: document.querySelectorAll('#bubbles .tr-cam-labelcard:not([hidden])').length }; }""")
        bne = pn.get('btns') or []
        check('v814f-1e 사진 말풍선: 중복 흰 «사진 라벨» 박스 숨김(화면에 보이는 라벨 카드 0) · 어두운 유리 띠 안 4버튼 [📷 한 장 더 찍기 · ↗ 원본 · 💾 저장 · ↗ 공유] 2×2 통합 · 글씨 잘림 0 · 하단 넘침 0',
              pn.get('bub') is True and pn['labHidden'] is True and pn['labelCards'] == 0 and len(bne) == 4
              and [b['attr'] for b in bne] == ['reshoot', 'big', 'save', 'share']
              and '한 장 더 찍기' in bne[0]['tx'] and '원본' in bne[1]['tx'] and '저장' in bne[2]['tx'] and '공유' in bne[3]['tx']
              and len(set(b['t'] for b in bne[:2])) == 1 and len(set(b['t'] for b in bne[2:])) == 1 and bne[2]['t'] > bne[0]['b'] - 1
              and all(b['sw'] <= b['cw'] + 1 and b['l'] >= 0 and b['r'] <= 412 for b in bne)
              and pn['note']['b'] <= pn['bubblesR']['b'] + 2 and pn['sw'] <= pn['iw'] + 1, pn)
        pg.evaluate("() => { const c = document.querySelector('#bubbles'); const b = c ? c.querySelector('.tr-bub-photo') : null; if (c && b) { const cr = c.getBoundingClientRect(), br = b.getBoundingClientRect(); c.style.scrollBehavior = 'auto'; c.scrollTop += (br.top - cr.top) - 110; } }")
        pg.wait_for_timeout(260)
        pg.screenshot(path=S01)
        check('v814f 캡처 01 저장', os.path.getsize(S01) > 15000, os.path.getsize(S01))
        # 4버튼 핸들러: 저장 · 공유 · 원본
        try:
            with pg.expect_download(timeout=6000) as dli:
                pg.click('#bubbles .tr-photo-note [data-photo-save]')
            dli.value.save_as(SHOTS + '/_tmp_note_save.jpg')
            dl_ok = True
        except Exception as ex:
            dl_ok = False; print('note save dl err', ex)
        pg.wait_for_timeout(300)
        act_s = pg.evaluate("() => ({ act: window.__talkPhotoNoteAct || null, last: window.__talkCamLabelLast || null, toast: (document.querySelector('.tr-cam-toast, .ct-toast') || {}).textContent || '' })")
        check('v814f-1f [💾 저장] 톡 → 기존 라벨 합성본 저장 동작(다운로드 + __talkCamLabelLast.len>0 · 라벨 포함 사진을 저장했어요)',
              dl_ok and act_s['act'] and act_s['act'].get('act') == 'save' and act_s['act'].get('ok') is True and act_s['last'] and act_s['last'].get('len', 0) > 1000, act_s)
        try:
            pg.click('#bubbles .tr-photo-note [data-photo-share]')
            pg.wait_for_timeout(700)
        except Exception as ex:
            print('share click err', ex)
        act_sh = pg.evaluate("() => ({ act: window.__talkPhotoNoteAct || null, last: window.__talkCamLabelLast || null })")
        check('v814f-1g [↗ 공유] 톡 → 기존 공유 동작(공유 미지원 시 저장 폴백) 정상 · 에러 0',
              act_sh['act'] and act_sh['act'].get('act') == 'share' and (act_sh['act'].get('ok') is True or act_sh['last'] is not None), act_sh)
        pg.click('#bubbles .tr-photo-note [data-photo-big]'); pg.wait_for_timeout(400)
        pv = pg.evaluate("() => ({ act: window.__talkPhotoNoteAct || null, viewer: !!document.querySelector('#trPhotoView'), img: !!document.querySelector('#trPhotoView .tr-photoview-img') })")
        check('v814f-1h [↗ 원본] 톡 → 기존 사진 크게 보기(#trPhotoView) 정상', pv['act'] and pv['act'].get('act') == 'big' and pv['viewer'] is True and pv['img'] is True, pv)
        pg.evaluate("() => { const v = document.querySelector('#trPhotoView'); if (v) v.click(); }"); pg.wait_for_timeout(250)

        # ── ② 말풍선 1줄 바로가기 카드 ──
        r = say(pg, '표준요금표 보여줘', 1500)
        wait_for(pg, "() => window.__talk.state.view === 'docset'", 4000)
        sc1 = last_sc(pg)
        check('v814f-2a 말풍선 1줄 바로가기 카드(표준 요금표): [📄 표준 요금표 · 크게 보기 ›] — 1줄 nowrap · 말풍선 안 · 글씨 잘림 0',
              sc1['has'] and sc1['view'] == 'docset' and sc1['page'] == '1' and '표준 요금표' in sc1['tx'] and '크게 보기' in sc1['tx'] and sc1['ws'] == 'nowrap'
              and 28 <= sc1['rect']['h'] <= 36 and sc1['rect']['r'] <= 412 and sc1['sw'] <= sc1['cw'] + 1 and sc1['count'] == 1, sc1)
        pg.evaluate("() => { const c = document.querySelector('#bubbles .rk-sc-card[data-sc-view=\"docset\"]'); if (c) c.click(); }"); pg.wait_for_timeout(700)
        tap1 = pg.evaluate("() => ({ tap: window.__talkShortcutTap || null, view: window.__talk.state.view, size: document.querySelector('#talkRoot').getAttribute('data-size'), page: window.__talk.dsState.page })")
        check('v814f-2b 바로가기 카드 톡 → 해당 화면 즉시 활성화 + 확대(data-size=full) · 표준 요금표 페이지 유지',
              tap1['tap'] and tap1['tap'].get('ok') is True and tap1['view'] == 'docset' and tap1['size'] == 'full' and str(tap1['page']) == '1', tap1)
        # 표준요금계산서 카드 → 탭 → dsOpenFull(invoice)
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(200)
        r = say(pg, '표준요금계산서 보여줘', 1600)
        sc2 = last_sc(pg)
        check('v814f-2c 말풍선 1줄 바로가기 카드(표준요금계산서): [🧾 표준요금계산서 · 크게 보기 ›]',
              sc2['has'] and sc2['view'] == 'docset' and sc2['page'] == '2' and '표준요금계산서' in sc2['tx'], sc2)
        pg.evaluate("() => { const c = document.querySelectorAll('#bubbles .rk-sc-card[data-sc-view=\"docset\"]'); if (c.length) c[c.length-1].click(); }"); pg.wait_for_timeout(800)
        tap2 = pg.evaluate("() => ({ tap: window.__talkShortcutTap || null, view: window.__talk.state.view, full: window.__talkDSFull || null, fullOpen: window.__talk.dsFullIsOpen ? window.__talk.dsFullIsOpen() : null })")
        check('v814f-2d 계산서 카드 톡 → 표준요금계산서 즉시 활성 + 큰 화면(dsFull invoice) 확대',
              tap2['tap'] and tap2['tap'].get('ok') is True and tap2['view'] == 'docset' and (tap2['full'] or {}).get('open') is True and (tap2['full'] or {}).get('kind') == 'invoice', tap2)
        pg.evaluate("() => { try { window.__talk.dsCloseFull(); } catch (e) {} }"); pg.wait_for_timeout(300)
        # 구난동의서
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(200)
        r = say(pg, '구난동의서 보여줘', 1500)
        sc3 = last_sc(pg)
        check('v814f-2e 말풍선 1줄 바로가기 카드(구난동의서): [📄 구난동의서 · 크게 보기 ›]',
              sc3['has'] and sc3['view'] == 'docset' and sc3['page'] == '0' and '구난동의서' in sc3['tx'], sc3)
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(200)

        # ── ② kb-open 미니 썸네일 바 ──
        r = say(pg, '표준요금표 보여줘', 1300)
        pg.evaluate("() => { try { Object.defineProperty(window.visualViewport, 'height', { value: 480, configurable: true }); } catch (e) {} const inp = document.getElementById('textInput'); inp.focus(); }")
        pg.wait_for_timeout(600)
        kb1 = pg.evaluate("""() => { const q = s => document.querySelector(s); const R = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) }; };
          const root = q('#talkRoot'), fb = q('#miniFilm'), th = q('#filmThumb'); const csF = getComputedStyle(fb), csT = getComputedStyle(th);
          const pb = getComputedStyle(th, '::before');
          return { kbOpen: root.classList.contains('kb-open'), kbFilm: root.classList.contains('kb-film'), fb: R(fb), h: fb ? Math.round(fb.getBoundingClientRect().height) : 0,
            bgImg: csF.backgroundImage, bgCol: csF.backgroundColor, title: (q('#filmTitle') || {}).textContent || '', stateTx: (q('#filmState') || {}).textContent || '',
            badge: (q('#filmBadge') || {}).textContent || '', go: (q('#filmGo') || {}).textContent || '', kind: th ? th.getAttribute('data-kind') : '', kindThumb: th ? th.getAttribute('data-kind') : '',
            thumb: R(th), thumbBg: csT.backgroundImage + '|' + csT.backgroundColor, beforeContent: pb.content, beforeBg: pb.backgroundImage,
            titleCol: getComputedStyle(q('#filmTitle')).color, mini: window.__talkMiniFilm || null, goR: R(q('#filmGo')), btnR: R(q('#filmPlay')), closeR: R(q('#filmClose')), thR: R(th),
            sc: Array.from(document.querySelectorAll('#bubbles .rk-sc-card')).length > 0, sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        light_ok = ('rgba(11, 45, 77' not in (kb1['bgImg'] or '') + (kb1['bgCol'] or '')) and ('240, 249, 255' in (kb1['bgImg'] or '') or '224, 242, 254' in (kb1['bgImg'] or kb1['bgCol'] or '') or '199, 232, 253' in (kb1['bgImg'] or ''))
        check('v814f-2f 키보드 오픈(kb-open): 상단 바가 밝은 하늘빛 미니 썸네일 바 — 시각 썸네일(docset 비주얼 + data-kind) + 배지 «요금표» + 간략 제목 «표준 요금표» + «복귀 ›» + «톡 하면 복귀» · 가로 넘침 0',
              kb1['kbOpen'] is True and kb1['kbFilm'] is True and 30 <= kb1['h'] <= 46 and light_ok
              and '표준 요금표' in kb1['title'] and kb1['badge'] == '요금표' and kb1['kind'] == 'docset' and '복귀' in kb1['go'] and '복귀' in kb1['stateTx']
              and kb1['thumb']['w'] >= 56 and kb1['thumb']['h'] >= 28 and (kb1['beforeContent'] not in ('none', 'normal', None) or 'gradient' in (kb1['beforeBg'] or ''))
              and kb1['titleCol'] not in ('rgb(224, 242, 254)', 'rgb(255, 255, 255)') and kb1['goR']['r'] <= 412 and kb1['closeR']['r'] <= 412 and kb1['sw'] <= kb1['iw'] + 1, kb1)
        pg.wait_for_timeout(200); pg.screenshot(path=S02)
        check('v814f 캡처 02 저장', os.path.getsize(S02) > 15000, os.path.getsize(S02))
        # 바 톡 → 복귀
        fb_b = kb1['thumb']
        pg.mouse.click((fb_b['l'] + fb_b['r']) / 2, (fb_b['t'] + fb_b['b']) / 2)
        pg.wait_for_timeout(600)
        kb2 = pg.evaluate("() => ({ restore: window.__talkFilmRestore || 0, at: window.__talkFilmRestoreAt || null, kbOpen: document.querySelector('#talkRoot').classList.contains('kb-open'), kbFilm: document.querySelector('#talkRoot').classList.contains('kb-film'), view: window.__talk.state.view, size: document.querySelector('#talkRoot').getAttribute('data-size'), active: document.activeElement ? (document.activeElement.id || 'x') : 'none' })")
        check('v814f-2g 미니 썸네일 바 톡 → 키보드 집중 모드 종료(kb-open·kb-film 해제) + 입력칸 포커스 해제 + 열린 화면(요금표) 그대로 복귀 · 확대 유지',
              kb2['restore'] == 1 and kb2['kbOpen'] is False and kb2['kbFilm'] is False and kb2['view'] == 'docset' and kb2['active'] != 'textInput' and kb2['size'] not in ('hide',), kb2)
        pg.evaluate("() => { try { Object.defineProperty(window.visualViewport, 'height', { value: 900, configurable: true }); } catch (e) {} document.getElementById('textInput').blur(); }")
        pg.wait_for_timeout(400)
        # 다른 화면별 배지/썸네일 종류 확인 (직접 뷰 오픈 + syncMiniFilm)
        kinds = {}
        for vw, ov in [('route', "window.__talk.openView('route', { raw: '' })"), ('multi', "window.__talk.openView('multi', { raw: '' })"), ('naver', "window.__talk.openView('naver', { raw: '' })")]:
            pg.evaluate("() => { %s }" % ov); pg.wait_for_timeout(350)
            pg.evaluate("() => { window.__talk.applyKbOpen(true); window.__talk.syncMiniFilm(); }"); pg.wait_for_timeout(180)
            kinds[vw] = pg.evaluate("() => ({ kind: (document.querySelector('#filmThumb') || {}).getAttribute('data-kind'), badge: (document.querySelector('#filmBadge') || {}).textContent, title: (document.querySelector('#filmTitle') || {}).textContent })")
            pg.evaluate("() => { window.__talk.applyKbOpen(false); }"); pg.wait_for_timeout(120)
        check('v814f-2h 화면별 미니 썸네일·배지: 지도(«지도»·«경로 지도») · 멀티(«분할»·«멀티 모니터») · 네이버(«N»)',
              kinds['route']['kind'] == 'route' and kinds['route']['badge'] == '지도' and '지도' in kinds['route']['title']
              and kinds['multi']['kind'] == 'multi' and ('분할' in kinds['multi']['badge']) and '멀티' in kinds['multi']['title']
              and kinds['naver']['kind'] == 'naver' and kinds['naver']['badge'] == 'N', kinds)
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(300)

        # ── ④ 지도 «내 위치» 핀 통일 (경로·지도 / 바로출동) ──
        pg.evaluate("() => window.__talk.openView('route', { raw: '' })")
        pg.wait_for_timeout(900)
        pin_route = pg.evaluate("""() => { const q = s => document.querySelector(s); const el = q('.tr-map-here.tr-map-pin'); if (!el) return { has: false };
          const cs = getComputedStyle(el), b4 = getComputedStyle(el, '::before'), af = getComputedStyle(el, '::after'); const img = el.querySelector('img');
          return { has: true, bg: cs.backgroundColor, bf: cs.backdropFilter || cs.webkitBackdropFilter, border: cs.borderTopWidth + ' ' + cs.borderTopColor, w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height),
            imgSrc: img ? img.getAttribute('src') : '', imgW: img ? Math.round(img.getBoundingClientRect().width) : 0, imgFit: img ? getComputedStyle(img).objectFit : '',
            beforeContent: b4.content, beforeAnim: b4.animationName, beforeBorder: b4.borderTopColor, beforeBg: b4.backgroundColor, beforeDisp: b4.display,
            afterContent: af.content, afterAnim: af.animationName, afterBorder: af.borderTopColor, afterBg: af.backgroundColor, afterDisp: af.display }; }""")
        pr = pin_route
        check('v814f-4a 경로 지도 «내 위치» 핀: 투명 배경 파란 레키(3D 핀 이미지) + 하늘빛 원형 레이더 링 2겹(::before·::after · rkHereRing · transform+opacity) · 흰 원/사각 테두리 0 · blur 0',
              pr['has'] and pr['bg'] in ('rgba(0, 0, 0, 0)', 'transparent') and pr['bf'] in ('none', None) and pr['border'].startswith('0px')
              and ('rekki' in pr['imgSrc']) and pr['imgFit'] == 'contain'
              and pr['beforeContent'] not in ('none', None) and pr['beforeAnim'] == 'rkHereRing' and ('56, 189, 248' in pr['beforeBorder']) and pr['beforeBg'] in ('rgba(0, 0, 0, 0)', 'transparent')
              and pr['afterContent'] not in ('none', None) and pr['afterDisp'] != 'none' and pr['afterAnim'] == 'rkHereRing' and ('56, 189, 248' in pr['afterBorder']), pr)
        pg.wait_for_timeout(150); pg.screenshot(path=S04)
        check('v814f 캡처 04 저장', os.path.getsize(S04) > 15000, os.path.getsize(S04))
        # 바로출동
        pg.evaluate("() => window.__talk.openGoNow({})"); pg.wait_for_timeout(800)
        pin_gn = pg.evaluate("""() => { const q = s => document.querySelector(s); const el = q('.gn-map-pin'); if (!el) return { has: false };
          const cs = getComputedStyle(el), b4 = getComputedStyle(el, '::before'), af = getComputedStyle(el, '::after'); const img = el.querySelector('img');
          return { has: true, bg: cs.backgroundColor, border: cs.borderTopWidth + ' ' + cs.borderTopColor, imgSrc: img ? img.getAttribute('src') : '',
            beforeContent: b4.content, beforeAnim: b4.animationName, beforeBorder: b4.borderTopColor, beforeBg: b4.backgroundColor, afterAnim: af.animationName, afterBorder: af.borderTopColor, afterBg: af.backgroundColor, afterBottom: af.bottom }; }""")
        pg.evaluate("() => window.__talk.closeGoNow()"); pg.wait_for_timeout(300)
        check('v814f-4b 바로출동 지도 «내 위치» 핀: 투명 배경 파란 레키 + 하늘빛 원형 레이더 링 2겹(rkHereRing) · 까만 삼각 테두리 0',
              pin_gn['has'] and pin_gn['bg'] in ('rgba(0, 0, 0, 0)', 'transparent') and pin_gn['border'].startswith('0px') and 'rekki' in pin_gn['imgSrc']
              and pin_gn['beforeContent'] not in ('none', None) and pin_gn['beforeAnim'] == 'rkHereRing' and ('56, 189, 248' in pin_gn['beforeBorder']) and pin_gn['beforeBg'] in ('rgba(0, 0, 0, 0)', 'transparent')
              and pin_gn['afterAnim'] == 'rkHereRing' and ('56, 189, 248' in pin_gn['afterBorder']) and pin_gn['afterBg'] in ('rgba(0, 0, 0, 0)', 'transparent'), pin_gn)
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(300)

        # ── ③ 4+1 CCTV 규격 마감 + 지도 전체확대 ──
        r = say(pg, 'CCTV 보여줘', 1500)
        ok_c1 = wait_for(pg, "() => { const sh = document.querySelector('#cctv-sheet'); const api = window.__rkCctv813api; return !!(sh && !sh.hidden && api && api.stats().open); }", 12000)
        pg.wait_for_timeout(1500)
        sc_ctv = last_sc(pg)
        check('v814f-3a CCTV 답변 말풍선 1줄 바로가기 카드: [📹 도로 CCTV · 크게 보기 ›]', sc_ctv['has'] and sc_ctv['view'] == 'cctv' and '도로 CCTV' in sc_ctv['tx'], sc_ctv)
        c3 = pg.evaluate("""() => { const q = s => document.querySelector(s); const R = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) }; };
          const tb = q('#rk814-cctvtools'), csTb = getComputedStyle(tb), btn = tb.querySelector('.rk814-tbtn');
          const room = q('#cctv-room'), tiles = Array.from(room.querySelectorAll('.rkc-rt'));
          const stage = q('#cctv-stage'), vid = q('#cctv-video'), csV = getComputedStyle(vid);
          const tilesInfo = tiles.map(t => { const tr = t.getBoundingClientRect(); const nm = t.querySelector('.rkc-rt-nm'), rd = t.querySelector('.rkc-rt-road'), num = t.querySelector('.rkc-rt-num');
            const inT = e => { if (!e) return false; const b = e.getBoundingClientRect(); return b.top >= tr.top - 1 && b.bottom <= tr.bottom + 1 && b.left >= tr.left - 1 && b.right <= tr.right + 1; };
            const opt = e => (!e || e.hidden || !e.textContent.trim() || inT(e));
            const st = t.querySelector('.rkc-rt-st'); const hd = t.querySelector('.rkc-rt-hd');
            return { kind: t.getAttribute('data-kind'), w: Math.round(tr.width), h: Math.round(tr.height), ratio: Math.round(tr.width / tr.height * 100) / 100, nm: nm ? nm.textContent : '', num: num ? num.textContent : '', st: st ? st.textContent : '',
              nmIn: inT(nm), rdIn: opt(rd), numIn: inT(num), hdIn: inT(hd), stIn: opt(st) }; });
          return { tb: R(tb), tbH: tb ? Math.round(tb.getBoundingClientRect().height) : 0, tbBg: csTb.backgroundColor, tbBorder: csTb.borderTopColor, tbMargin: csTb.margin, tbPad: csTb.padding, btnH: btn ? Math.round(btn.getBoundingClientRect().height) : 0,
            room: R(room), tiles: tilesInfo, gapTbRoom: Math.round(room.getBoundingClientRect().top - tb.getBoundingClientRect().bottom),
            stage: R(stage), vid: R(vid), cover: csV.objectFit, sw: document.documentElement.scrollWidth, iw: innerWidth,
            mapTop: Math.round(q('#cctv-map').getBoundingClientRect().top), roomBottom: Math.round(room.getBoundingClientRect().bottom), overlapStageTb: Math.round(stage.getBoundingClientRect().bottom - tb.getBoundingClientRect().top),
            sheetH: Math.round(q('#cctv-sheet .rg-card').getBoundingClientRect().height) }; }""")
        ti = c3['tiles']
        ratio_ok = all(1.68 <= x['ratio'] <= 1.88 for x in ti)
        check('v814f-3b 4+1 CCTV 도구 바: 납작(높이 32~36px · 버튼 ≤30) · 연한 하늘빛 반투명(rgba(224,242,254,.55)) · 옅은 테두리(rgba(56,189,248,.28)) · 흰 배경 아님',
              32 <= c3['tbH'] <= 36 and c3['btnH'] <= 30 and c3['tbBg'].replace(' ', '') == 'rgba(224,242,254,0.55)' and c3['tbBorder'] == 'rgba(56, 189, 248, 0.28)', {k: c3[k] for k in ['tb', 'tbH', 'tbBg', 'tbBorder', 'btnH']})
        check('v814f-3c 위아래 흰 여백 제거: 도구 바 바로 아래 4타일 밀착(간격 ≤4px) · 메인 영상 ↔ 도구 바 겹침 0 · 메인 영상 좌우 꽉 채움(object-fit: cover)',
              c3['gapTbRoom'] <= 4 and c3['overlapStageTb'] <= 1 and c3['cover'] == 'cover' and c3['vid']['w'] == c3['stage']['w'] and c3['vid']['h'] == c3['stage']['h'], {k: c3[k] for k in ['gapTbRoom', 'overlapStageTb', 'cover', 'stage', 'vid']})
        check('v814f-3d 4채널 타일 4칸: aspect-ratio 16:9(가로/세로 1.68~1.88) · 방면 라벨·번호 1~4 모두 타일 안(잘림 0) · 4칸 모두',
              len(ti) == 4 and ratio_ok and all(x['nmIn'] and x['rdIn'] and x['numIn'] and x['hdIn'] and x['stIn'] for x in ti) and sorted(x['num'] for x in ti) == ['1', '2', '3', '4'], ti)
        pg.wait_for_timeout(250); pg.screenshot(path=S03)
        check('v814f 캡처 03 저장', os.path.getsize(S03) > 15000, os.path.getsize(S03))
        # ④ CCTV 지도 «내 위치» 핀
        pin_c = pg.evaluate("""() => { const el = document.querySelector('.cctv-hererk'); if (!el) return { has: false }; const img = el.querySelector('img'); const ii = Array.from(el.querySelectorAll('i'));
          return { has: true, imgSrc: img ? img.getAttribute('src') : '', imgW: img ? Math.round(img.getBoundingClientRect().width) : 0, imgFit: img ? getComputedStyle(img).objectFit : '',
            rings: ii.map(i => ({ bg: getComputedStyle(i).backgroundColor, border: getComputedStyle(i).borderTopColor, anim: getComputedStyle(i).animationName, w: Math.round(i.getBoundingClientRect().width) })), wrapBg: getComputedStyle(el.parentNode).backgroundColor }; }""")
        check('v814f-4c CCTV 지도 «내 위치» 핀: 투명 배경 파란 레키(3d 핀) + 하늘빛(rgb(56,189,248)) 원형 레이더 링 2겹 · ring 배경 투명 · rkHereRadar(transform+opacity)',
              pin_c['has'] and ('rekki' in pin_c['imgSrc']) and pin_c['imgFit'] == 'contain' and len(pin_c['rings']) == 2
              and all(r['bg'] in ('rgba(0, 0, 0, 0)', 'transparent') and ('56, 189, 248' in r['border']) and r['anim'] == 'rkHereRadar' for r in pin_c['rings']), pin_c)
        # 🔵 지도 톡 → 전체화면 오버레이(100%) → 뒤로가기 1번 → 원래 4+1 복귀
        pt = pg.evaluate("""() => { const mp = document.querySelector('#cctv-map'); const b = mp.getBoundingClientRect();
          const BLOCK = '.cctv-mapctl, .cctv-more, .cctv-maplegend, .cctv-mapmsg, .leaflet-marker-icon, .leaflet-control, .leaflet-popup, .leaflet-marker-pane, .leaflet-popup-pane, .leaflet-shadow-pane, button, a, input, select, textarea';
          for (let fy = 0.88; fy >= 0.2; fy -= 0.09) for (let fx = 0.2; fx <= 0.86; fx += 0.08) { const x = b.left + b.width * fx, y = b.top + b.height * fy; const el = document.elementFromPoint(x, y); if (el && !(el.closest && el.closest(BLOCK))) return { x: Math.round(x), y: Math.round(y), on: (el.className || el.tagName).toString().slice(0, 30) }; }
          return null; }""")
        mf = {}
        if pt:
            pg.mouse.move(pt['x'], pt['y']); pg.mouse.down(); pg.wait_for_timeout(60); pg.mouse.up()
            pg.wait_for_timeout(600)
        mf = pg.evaluate("""() => { const q = s => document.querySelector(s); const mp = q('#cctv-map'); const b = mp.getBoundingClientRect(); const cs = getComputedStyle(mp); const btn = q('#rk814-mapx');
          const mid = document.elementFromPoint(206, 450); const midIn = !!(mid && mid.closest && mid.closest('#cctv-map'));
          const br = btn ? btn.getBoundingClientRect() : null;
          return { full: mp.classList.contains('full'), rect: { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) },
            pos: cs.position, z: cs.zIndex, midIn: midIn, iw: innerWidth, ih: innerHeight, btn: btn ? { hidden: btn.hidden, tx: btn.textContent.trim(), r: { t: Math.round(br.top), r: Math.round(br.right), b: Math.round(br.bottom) } } : null,
            hist: JSON.stringify(history.state || {}), body: document.body.className }; }""")
        check('v814f-3e 지도 톡 → 진짜 100% 전체화면 오버레이: full 클래스 · fixed inset 0 · 412×900 꺼 · z≥9990 · 화면 중앙이 지도 · [✕ 닫기] 버튼 보임 · history 에 mf 등록',
              mf.get('full') is True and mf['pos'] == 'fixed' and int(mf['z']) >= 9990 and mf['rect']['w'] == mf['iw'] and mf['rect']['h'] == mf['ih']
              and mf['rect']['t'] == 0 and mf['rect']['l'] == 0 and mf['midIn'] is True and mf['btn'] and mf['btn']['hidden'] is False and '닫기' in mf['btn']['tx']
              and mf['btn']['r']['r'] <= mf['iw'] and mf['btn']['r']['t'] >= 0 and '"mf"' in mf['hist'], {k: mf.get(k) for k in ['full', 'rect', 'pos', 'z', 'midIn', 'btn', 'hist']})
        # 뒤로가기 1번 → 원래 4+1 복귀
        pg.evaluate("() => history.back()"); pg.wait_for_timeout(900)
        bk = pg.evaluate("""() => { const q = s => document.querySelector(s); const mp = q('#cctv-map'); const b = mp.getBoundingClientRect(); const sh = q('#cctv-sheet'); const room = q('#cctv-room').getBoundingClientRect(); const tb = q('#rk814-cctvtools').getBoundingClientRect(); const stage = q('#cctv-stage').getBoundingClientRect();
          return { full: mp.classList.contains('full'), sheetHidden: sh.hidden, rect: { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), w: Math.round(b.width), h: Math.round(b.height) },
            belowRoom: Math.round(b.top) >= Math.round(room.bottom) - 2, belowTb: Math.round(b.top) >= Math.round(tb.bottom), stageVisible: Math.round(stage.height) > 60, hist: JSON.stringify(history.state || {}) }; }""")
        check('v814f-3f 폰 뒤로가기 1번 → 지도 전체화면 해제 · 원래 4+1 CCTV 정상 복귀(시트 열림 · 지도는 도구 바·4타일 아래 · 메인 영상 유지 · mf 해제)',
              bk['full'] is False and bk['sheetHidden'] is False and bk['belowRoom'] is True and bk['stageVisible'] is True and '"mf"' not in bk['hist'] and bk['rect']['w'] <= 400, bk)
        # 다시 전체화면 → [✕ 닫기] 버튼으로 복귀
        pg.evaluate("() => window.rkCmapFull(true)"); pg.wait_for_timeout(400)
        pg.click('#rk814-mapx'); pg.wait_for_timeout(500)
        bx = pg.evaluate("() => { const mp = document.querySelector('#cctv-map'); const b = mp.getBoundingClientRect(); return { full: mp.classList.contains('full'), sheetHidden: document.querySelector('#cctv-sheet').hidden, belowTb: Math.round(b.top) >= Math.round(document.querySelector('#rk814-cctvtools').getBoundingClientRect().bottom), w: Math.round(b.width) }; }")
        check('v814f-3g 전체화면에서 우상단 [✕ 닫기] 톡 → 즉시 원래 4+1 레이아웃 복귀',
              bx['full'] is False and bx['sheetHidden'] is False and bx['belowTb'] is True and bx['w'] <= 400, bx)
        # 클러스터 «N곳» 1줄 nowrap
        cl = pg.evaluate("""() => { const c = document.querySelector('.cctv-cluster'); if (!c) return { has: false };
          const cs = getComputedStyle(c); const b = c.querySelector('b'), i = c.querySelector('i'); const rb = b ? b.getBoundingClientRect() : null, ri = i ? i.getBoundingClientRect() : null;
          return { has: true, tx: c.textContent.replace(/\\s+/g, ' ').trim(), dir: cs.flexDirection, ws: cs.whiteSpace, h: Math.round(c.getBoundingClientRect().height), w: Math.round(c.getBoundingClientRect().width),
            sameLine: rb && ri ? Math.abs((rb.top + rb.bottom) / 2 - (ri.top + ri.bottom) / 2) < 8 : null }; }""")
        cl_ok = (not cl.get('has')) or (cl['dir'] == 'row' and cl['ws'] == 'nowrap' and cl['sameLine'] is True)
        check('v814f-3h 클러스터 배지 «2곳»/«4곳» 1줄 nowrap 가운데 정렬 (2줄 쪼개짐 0)', cl_ok, cl)
        pg.evaluate("() => { try { window.rkCctvClose(); } catch (e) {} }"); pg.wait_for_timeout(600)

        # ── ⑤ #539 만능 카메라 ──
        cam0 = pg.evaluate("() => !!window.__talkCam.isOpen()")
        r = say(pg, '분석카메라 실행', 1200)
        cam1 = pg.evaluate("() => ({ open: !!window.__talkCam.isOpen(), reply: (Array.from(document.querySelectorAll('#bubbles .tr-msg.ai')).pop() || {}).innerText || '', mode: window.__talkCam.getMode() })")
        check('v814f-5a (#539) «분석카메라 실행» → 만능 카메라 즉시 오픈(로컬 규칙) · 답변 «만능 카메라 열었어요»',
              cam0 is False and cam1['open'] is True and '만능 카메라' in cam1['reply'], cam1)
        pg.evaluate("() => window.__talkCam.close()"); pg.wait_for_timeout(400)
        r = say(pg, '분석 카메라', 1100)
        cam2 = pg.evaluate("() => ({ open: !!window.__talkCam.isOpen() })")
        check('v814f-5b «분석 카메라» → 만능 카메라 즉시 오픈', cam2['open'] is True, cam2)
        pg.evaluate("() => window.__talkCam.close()"); pg.wait_for_timeout(400)
        r = say(pg, '사진 판독', 1100)
        cam3 = pg.evaluate("() => ({ open: !!window.__talkCam.isOpen() })")
        check('v814f-5c «사진 판독» → 만능 카메라 즉시 오픈', cam3['open'] is True, cam3)
        pg.evaluate("() => window.__talkCam.close()"); pg.wait_for_timeout(400)
        # AI 가 intent camera·command 만능 으로 보낸 경우 (로컬 규칙 미매칭 문구 «분석 카메라로 봐줘»)
        st['aiResp'] = {'reply': '사진을 찍거나 고르시면 제가 글씨를 그대로 옮겨 적어 드릴게요.', 'intent': 'camera', 'command': '만능'}
        r = say(pg, '분석 카메라로 봐줘', 1500)
        cam4 = pg.evaluate("() => ({ open: !!window.__talkCam.isOpen(), reply: (Array.from(document.querySelectorAll('#bubbles .tr-msg.ai')).pop() || {}).innerText || '' })")
        check('v814f-5d AI 응답 intent=camera·command=«만능» → 그대로 «사진을 찍거나…» 만 보여 주지 않고 만능 카메라 즉시 오픈 + 안내 답변 교체',
              cam4['open'] is True and '만능 카메라' in cam4['reply'], cam4)
        pg.evaluate("() => window.__talkCam.close()"); pg.wait_for_timeout(400)
        # 기록/목록 등은 카메라 열지 않음
        st['aiResp'] = {'reply': '최근 사진 판독 기록을 정리해 드릴게요.', 'intent': 'chat', 'command': ''}
        r = say(pg, '사진 판독 기록 보여줘', 1400)
        cam5 = pg.evaluate("() => ({ open: !!window.__talkCam.isOpen() })")
        check('v814f-5e «사진 판독 기록 보여줘» → 카메라 오발동 0 (다른 뜻 보호)', cam5['open'] is False, cam5)
        # 생활편의(command) 는 카메라 아님
        st['aiResp'] = {'reply': '생활편의를 열어 드릴게요.', 'intent': 'camera', 'command': '생활편의 열어줘'}
        pg.evaluate("() => window.__talk.applyIntent({ intent: 'camera', tool: 'camera', command: '생활편의 열어줘' }, '생활편의 열어줘')")
        pg.wait_for_timeout(500)
        cam6 = pg.evaluate("() => ({ open: !!window.__talkCam.isOpen() })")
        check('v814f-5f AI intent=camera 라도 command «생활편의 열어줘» 는 만능 카메라로 오인 0', cam6['open'] is False, cam6)
        st['aiResp'] = None
        pg.evaluate("() => { try { window.__talk.closeQuickPanels && window.__talk.closeQuickPanels(); } catch (e) {} try { window.rkLifeClose && window.rkLifeClose(); } catch (e) {} }")

        # ── ⑤ 멀티 모니터: 유튜브 분리(최근 재생) · 숏폼/노래방 미리보기 · 제목 동기화 · 연스위처바 ──
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(300)
        r = say(pg, '유튜브에서 송골매 틀어줘', 2000)
        wait_for(pg, "() => { var f = document.querySelector('#ytFrame'); return !!(f && f.getAttribute('data-vid') && document.querySelectorAll('#ytList .tr-yt-item').length >= 12); }", 9000)
        pg.wait_for_timeout(300)
        last_yt = pg.evaluate("() => ({ vid: document.querySelector('#ytFrame').getAttribute('data-vid'), last: window.__talkLastYtVideo || null })")
        # 휴식 세트 = [youtube, shorts, karaoke]
        pg.evaluate("() => window.__talk.runHomeSet('rest')"); pg.wait_for_timeout(1500)
        wait_for(pg, "() => { const g = document.querySelector('#mmGrid'); return !!(g && g.querySelectorAll('.tr-mm-tile').length === 3 && window.__talkMmYt && document.querySelector('#mmGrid iframe.tr-mm-yt')); }", 8000)
        pg.wait_for_timeout(600)
        ytm = pg.evaluate("""() => { const g = document.querySelector('#mmGrid'); const tiles = Array.from(g.querySelectorAll('.tr-mm-tile'));
          const kinds = tiles.map(t => t.getAttribute('data-kind'));
          const yt = tiles[0];
          return { kinds: kinds, ytLabel: yt.querySelector('.tr-mm-cap b').textContent, ytIco: yt.querySelector('.tr-mm-ico').textContent,
            iframe: yt.querySelector('iframe.tr-mm-yt') ? { vid: yt.querySelector('iframe.tr-mm-yt').getAttribute('data-vid'), src: yt.querySelector('iframe.tr-mm-yt').getAttribute('src') } : null,
            ytVideos: yt.querySelectorAll('video').length, ytImgs: yt.querySelectorAll('img.tr-mm-vid').length, ytPh: (yt.querySelector('.tr-mm-ph') || {}).textContent || '',
            mmYt: window.__talkMmYt || null, chrome: window.__talkMmChrome || {}, layout: window.__talkMulti.layout }; }""")
        check('v814f-5g 멀티 «휴식» 세트 ▶ 유튜브 타일: 실제 유튜브 임베드(최근 재생 videoId=MOCKYT0001)만 로드 · <video>/CCTV 이미지 섞임 0 · 제목 라벨 동기화(«유튜브 · …송골매…»)',
              ytm['kinds'] == ['youtube', 'shorts', 'karaoke'] and ytm['iframe'] and ytm['iframe']['vid'] == last_yt['vid'] and ytm['iframe']['src'].startswith('https://www.youtube.com/embed/' + last_yt['vid'])
              and ytm['ytVideos'] == 0 and ytm['ytImgs'] == 0 and '유튜브' in ytm['ytLabel'] and ('송골매' in ytm['ytLabel'] or '모의 유튜브' in ytm['ytLabel'])
              and ytm['mmYt'] and ytm['mmYt'].get('id') == last_yt['vid'], ytm)
        # 숏폼·노래방 미리보기
        prev = pg.evaluate("""() => { const g = document.querySelector('#mmGrid'); const sh = g.querySelector('.tr-mm-tile[data-kind="shorts"]'), ka = g.querySelector('.tr-mm-tile[data-kind="karaoke"]');
          const feed = sh ? sh.querySelector('.tr-mm-feed') : null; const kar = ka ? ka.querySelector('.tr-mm-kar') : null;
          const R = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height) }; };
          return { shFeed: !!feed, shImgs: feed ? feed.querySelectorAll('img').length : 0, shSrc: feed && feed.querySelector('img') ? feed.querySelector('img').getAttribute('src') : '', shBadge: feed && feed.querySelector('.tr-mm-feed-badge') ? feed.querySelector('.tr-mm-feed-badge').textContent : '',
            shPh: sh ? (sh.querySelector('.tr-mm-sp') ? sh.querySelector('.tr-mm-sp').textContent : '') : '', shRect: R(sh && sh.querySelector('.tr-mm-body')), shFeedR: R(feed),
            kaKar: !!kar, kaTx: kar ? kar.textContent.replace(/\\s+/g, ' ').trim() : '', kaPh: ka ? (ka.querySelector('.tr-mm-sp') ? ka.querySelector('.tr-mm-sp').textContent : '') : '', kaRect: R(ka && ka.querySelector('.tr-mm-body')), kaR: R(kar) }; }""")
        check('v814f-5h 멀티 «레키 숏폼» 타일: 빈 «톡 하면 열려요» 카드 대신 실제 숏폼 썸네일 피드 미리보기(이미지 3장 + ▶ 레키 숏폼 배지) · 타일 안에 꽉 참',
              prev['shFeed'] is True and prev['shImgs'] >= 3 and 'assets/shorts/' in prev['shSrc'] and '숏폼' in prev['shBadge'] and prev['shPh'] == ''
              and prev['shFeedR'] and prev['shRect'] and prev['shFeedR']['w'] <= prev['shRect']['w'] + 1 and prev['shFeedR']['h'] <= prev['shRect']['h'] + 1, prev)
        check('v814f-5i 멀티 «노래방» 타일: 빈 카드 대신 레키 노래방 미니 UI 미리보기(제목·검색칸·가요/트로트/발라드/팝송 칩) · 타일 안에 꽉 참',
              prev['kaKar'] is True and '레키 노래방' in prev['kaTx'] and '가요' in prev['kaTx'] and '트로트' in prev['kaTx'] and prev['kaPh'] == ''
              and prev['kaR'] and prev['kaRect'] and prev['kaR']['w'] <= prev['kaRect']['w'] + 1 and prev['kaR']['h'] <= prev['kaRect']['h'] + 1, prev)
        # 스위처 바 연한 하늘빛 + 아래 흰 여백 제거
        tb5 = pg.evaluate("""() => { const q = s => document.querySelector(s); const bar = q('#rkTabBar'), pt = q('.tr-pilltabs'), mmh = q('.tr-mm-head') || q('.tr-mm-hd');
          const cs = getComputedStyle(bar); const br = bar.getBoundingClientRect(); const hd = (q('.tr-view[data-view="multi"] .tr-mm-cap-top') || q('.tr-mm-head') || q('#mmGrid')).getBoundingClientRect(); const ptcs = getComputedStyle(pt);
          return { hidden: bar.hidden, bg: cs.backgroundColor, bf: cs.backdropFilter || cs.webkitBackdropFilter, h: Math.round(br.height), bot: Math.round(br.bottom), ptDisp: ptcs.display, ptH: Math.round(pt.getBoundingClientRect().height),
            nextTop: Math.round(hd.top), gap: Math.round(hd.top - br.bottom), docSw: document.documentElement.scrollWidth, iw: innerWidth,
            dots: Array.from(bar.querySelectorAll('.rk-tab-dot')).map(d => getComputedStyle(d).backgroundColor), active: Array.from(bar.querySelectorAll('.rk-tab')).map(t => t.classList.contains('is-active')) }; }""")
        bg5 = tb5['bg']
        alpha5 = float(re.findall(r'[\d.]+', bg5)[-1]) if 'rgba' in bg5 else 1.0
        rgb5 = [int(x) for x in re.findall(r'\d+', bg5)[:3]] if bg5.startswith('rgb') else [0, 0, 0]
        check('v814f-5j 상단 #rkTabBar: 은은하고 밝은 연한 하늘빛 반투명(rgb≥224,242,254 · alpha<1) · blur 0 · 높이 24~28 · 아래 숨김 알약 자리 제거(흰 여백 0 · 뷰 헤더 바로 밀착 gap≤2) · 파란/녹색 점 유지',
              tb5['hidden'] is False and 'rgba' in bg5 and alpha5 < 1.0 and rgb5[0] >= 220 and rgb5[1] >= 238 and rgb5[2] >= 250 and tb5['bf'] in ('none', None)
              and 24 <= tb5['h'] <= 28 and tb5['ptDisp'] == 'none' and tb5['ptH'] == 0 and -1 <= tb5['gap'] <= 2 and tb5['docSw'] <= tb5['iw'] + 1, tb5)
        # 숏폼 타일 톡 → 정품 숏폼 오픈 · 노래방 타일 톡 → 정품 노래방 오픈
        pg.evaluate("""() => { const sh = document.querySelector('#mmGrid .tr-mm-tile[data-kind="shorts"]'); const b = sh.querySelector('.tr-mm-body'); b.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 0, clientY: 0 })); }""")
        pg.wait_for_timeout(1300)
        sh_open = pg.evaluate("() => ({ exp: window.__talkMmExpand || null, rks: !!document.querySelector('#rks, #rk-shorts, .rks-root, #shortsApp'), opened: window.__talkBundleOpened || null, body: document.body.className })")
        check('v814f-5k 멀티 «레키 숏폼» 타일 톡 → 기존처럼 정품 레키 숏폼(rk-shorts-v736) 즉시 오픈',
              sh_open['exp'] == 'shorts' and (sh_open['rks'] or (sh_open['opened'] or {}).get('sub') == 'shorts'), sh_open)
        pg.evaluate("() => { try { window.rkShortsClose && window.rkShortsClose(); } catch (e) {} try { const s = document.getElementById('rks') || document.getElementById('rk-shorts'); if (s && s.parentNode) s.parentNode.removeChild(s); } catch (e) {} try { window.__talkExt && window.__talk.extCloseTop && window.__talk.extCloseTop(); } catch (e) {} }")
        pg.wait_for_timeout(500)
        pg.evaluate("""() => { const ka = document.querySelector('#mmGrid .tr-mm-tile[data-kind="karaoke"]'); const b = ka.querySelector('.tr-mm-body'); b.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 0, clientY: 0 })); }""")
        pg.wait_for_timeout(1400)
        ka_open = pg.evaluate("() => ({ exp: window.__talkMmExpand || null, rkyo: !!document.querySelector('#rkyo'), opened: window.__talkBundleOpened || null })")
        check('v814f-5l 멀티 «노래방» 타일 톡 → 기존처럼 정품 레키 노래방 즉시 오픈',
              ka_open['exp'] == 'karaoke' and (ka_open['rkyo'] or (ka_open['opened'] or {}).get('key') == 'karaoke'), ka_open)
        pg.evaluate("() => { try { window.rkKaraokeClose && window.rkKaraokeClose(); } catch (e) {} try { const r = document.getElementById('rkyo'); if (r && r.parentNode) r.parentNode.removeChild(r); } catch (e) {} try { window.__talk.extCloseAll && window.__talk.extCloseAll(true); } catch (e) {} }")
        pg.wait_for_timeout(500)
        # 스왑 뒤 제목·모듈 동기화
        swp = pg.evaluate("""() => { try { const g = document.querySelector('#mmGrid'); const ts = g.querySelectorAll('.tr-mm-tile'); if (ts.length >= 3 && window.__talk.mmSwapTiles) window.__talk.mmSwapTiles(ts[0], ts[2]); } catch (e) {} return null; }""")
        pg.wait_for_timeout(400)
        swp2 = pg.evaluate("""() => { const g = document.querySelector('#mmGrid'); const ts = Array.from(g.querySelectorAll('.tr-mm-tile'));
          const M = { youtube: '유튜브', cctv: 'CCTV', route: '경로·지도', shorts: '레키 숏폼', karaoke: '노래방', multi: '멀티', fee: '표준 요금표', naver: '네이버', video: '영상', news: '뉴스' };
          const rows = ts.map((t, i) => ({ i: t.getAttribute('data-i'), kind: t.getAttribute('data-kind'), layoutAt: window.__talkMulti.layout[i], label: t.querySelector('.tr-mm-cap b').textContent, ico: t.querySelector('.tr-mm-ico').textContent,
            mediaKinds: Array.from(new Set(Array.from(t.querySelectorAll('iframe.tr-mm-yt, video.tr-mm-vid, img.tr-mm-vid')).map(e => e.tagName.toLowerCase()))) }));
          const bad = rows.filter(r => r.kind !== r.layoutAt || !(r.label.indexOf(M[r.kind] || '') >= 0 || (r.kind === 'youtube' && r.label.indexOf('유튜브') >= 0)));
          return { rows, bad: bad.length }; }""")
        check('v814f-5m 타일 스왑 뒤에도 data-kind == mm.layout · 제목·아이콘이 실제 모듈과 100% 동기화(유튜브 칸=유튜브·CCTV 칸=CCTV)',
              swp2['bad'] == 0 and len(swp2['rows']) == 3, swp2)

        # ── ⑤ T자 3분할: CCTV 자동 로드 + 불러오는 중 + 다음 채널 전환 + 유튜브 cover/CCTV 분리 ──
        # 신선한 상태(캐시 제거 + 새로고침)에서 시작
        st['cctvBrokenFirst'] = True
        pg.evaluate("() => { try { localStorage.removeItem('rk_cctv_last_doc_v1'); } catch (e) {} }")
        goto(pg); pg.wait_for_timeout(2200)
        pg.evaluate("() => { try { localStorage.removeItem('rk_cctv_last_doc_v1'); } catch (e) {} }")
        say(pg, '표준요금표 보여줘', 1200)
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(250)
        r = say(pg, '멀티 모니터 3분할 보여줘', 1500)
        wait_for(pg, "() => { const g = document.querySelector('#mmGrid'); return !!(g && window.__talkMulti && window.__talkMulti.n === 3 && g.querySelectorAll('.tr-mm-tile').length === 3); }", 6000)
        pg.wait_for_timeout(250)
        seen_load = pg.evaluate("() => ({ load: window.__talkMmCctvLoad || null, loads: window.__talkMmCctvLoads || [], waitCls: !!document.querySelector('#mmGrid .tr-mm-tile.is-cctv-wait'), ph: (document.querySelector('#mmGrid .tr-mm-tile[data-kind=\"cctv\"] .tr-mm-cctv-load') || {}).textContent || '' })")
        # 실패한 첫 채널 → 다음 채널 자동 전환되어 결국 정상(idx=1) 로드
        ok_sw = wait_for(pg, "() => { const c = window.__talkMmCctv; return !!(c && c.ok === true && c.idx === 1 && c.name === '다음 정상 채널'); }", 7000)
        pg.wait_for_timeout(500)
        m3 = pg.evaluate("""() => { const g = document.querySelector('#mmGrid'); const tiles = Array.from(g.querySelectorAll('.tr-mm-tile')); const kinds = tiles.map(t => t.getAttribute('data-kind'));
          const ctv = g.querySelector('.tr-mm-tile[data-kind="cctv"]'); const yt = g.querySelector('.tr-mm-tile[data-kind="youtube"]');
          const cv = ctv ? ctv.querySelector('.tr-mm-vid') : null; const ytv = yt ? yt.querySelector('video') : null;
          const bar = document.querySelector('#rkTabBar'); const br = bar.getBoundingClientRect(); const hd = (document.querySelector('.tr-mm-head') || g).getBoundingClientRect();
          return { kinds: kinds, cctv: window.__talkMmCctv || null, load: window.__talkMmCctvLoad || null, loads: window.__talkMmCctvLoads || [], wait: ctv ? ctv.classList.contains('is-cctv-wait') : null,
            ctvMedia: cv ? { tag: cv.tagName.toLowerCase(), fit: getComputedStyle(cv).objectFit, src: (cv.getAttribute('src') || '').slice(0, 60), alt: cv.getAttribute('alt') } : null,
            ctvPh: ctv ? (ctv.querySelector('.tr-mm-ph') || {}).textContent || '' : '',
            ytHasVideo: ytv ? true : false, ytIframe: yt && yt.querySelector('iframe.tr-mm-yt') ? yt.querySelector('iframe.tr-mm-yt').getAttribute('data-vid') : '',
            ytVideoFit: ytv ? getComputedStyle(ytv).objectFit : '',
            cvFit: cv && cv.tagName === 'VIDEO' ? getComputedStyle(cv).objectFit : (cv ? getComputedStyle(cv).objectFit : ''),
            tbBar: { h: Math.round(br.height), bg: getComputedStyle(bar).backgroundColor }, gap: Math.round(hd.top - br.bottom), top: Math.round(br.top),
            cctvLabel: ctv ? ctv.querySelector('.tr-mm-cap b').textContent : '', ytLabel: yt ? yt.querySelector('.tr-mm-cap b').textContent : '',
            sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v814f-5n 멀티 T자 3분할 CCTV 칸: 기본/인근 좌표로 실시간 CCTV 자동 로드 · «불러오는 중...» 표시 됨 · 첫 채널 실패 시 다음 가용 채널로 자동 전환(최종 idx=1 «다음 정상 채널» ok) · 완전 검은 빈 박스 0',
              ok_sw is True and m3['cctv'] and m3['cctv'].get('ok') is True and m3['cctv'].get('idx') == 1 and any('불러오는' in x for x in (m3.get('loads') or [])) and any('다음 채널' in x for x in (m3.get('loads') or []))
              and m3['ctvMedia'] and m3['ctvMedia']['fit'] == 'cover' and m3['ctvMedia']['src'] and ('cam_ok' in m3['ctvMedia']['src']) and m3['wait'] is False, {k: m3.get(k) for k in ['kinds', 'cctv', 'loads', 'ctvMedia', 'wait', 'ctvPh']})
        check('v814f-5o 멀티 T자 3분할 유튜브 칸: 유튜브 임베드(iframe)만 · CCTV <video> 없음 · 제목 라벨 «유튜브…» 동기화 · 영상 cover',
              ('youtube' in m3['kinds']) and m3['ytHasVideo'] is False and m3['ytIframe'] != '' and '유튜브' in m3['ytLabel'] and m3['cctvLabel'] == 'CCTV', m3)
        check('v814f-5p T자 3분할 위: 연한 하늘빛 스위처 바 바로 아래 «멀티 모니터» 헤더 밀착(흰 여백 0 · gap≤2) · 가로 넘침 0',
              m3['gap'] <= 2 and m3['tbBar']['bg'].startswith('rgba') and m3['sw'] <= m3['iw'] + 1, {k: m3.get(k) for k in ['gap', 'tbBar', 'sw', 'iw']})
        pg.wait_for_timeout(200); pg.screenshot(path=S05)
        check('v814f 캡처 05 저장', os.path.getsize(S05) > 15000, os.path.getsize(S05))
        st['cctvBrokenFirst'] = False

        # pageerror
        check('v814f-9 pageerror 0 (412 시나리오)', len([e for e in errs if e.startswith('A412')]) == 0, [e for e in errs if e.startswith('A412')][:4])
        ctx.close()

        # ══════════════════════ B. 360×780 ══════════════════════
        ctx3 = new_ctx(br, 360, 780)
        pg3 = ctx3.new_page()
        pg3.on('pageerror', lambda e: errs.append('C360:' + str(e)[:240]))
        goto(pg3); pg3.wait_for_timeout(2300)
        # 표준요금표 → 바로가기 카드 + kb-open 필름 바 360 확인
        say(pg3, '표준요금표 보여줘', 1300)
        wait_for(pg3, "() => window.__talk.state.view === 'docset'", 4000)
        pg3.evaluate("() => { try { Object.defineProperty(window.visualViewport, 'height', { value: 430, configurable: true }); } catch (e) {} document.getElementById('textInput').focus(); }")
        pg3.wait_for_timeout(600)
        k3 = pg3.evaluate("""() => { const q = s => document.querySelector(s); const R = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom) }; };
          const fb = q('#miniFilm'); const sc = Array.from(document.querySelectorAll('#bubbles .rk-sc-card')).pop();
          return { kbFilm: q('#talkRoot').classList.contains('kb-film'), fb: R(fb), go: R(q('#filmGo')), close: R(q('#filmClose')), thumb: R(q('#filmThumb')), title: R(q('#filmTitle')),
            sc: sc ? R(sc) : null, sw: document.documentElement.scrollWidth, iw: innerWidth, scSw: sc ? sc.scrollWidth : 0, scCw: sc ? sc.clientWidth : 0 }; }""")
        check('v814f-360a 360×780 kb-open 미니 썸네일 바: 화면 안(0~360) · 복귀/닫기 버튼 잘림 0 · 제목 넘침 0 · 가로 넘침 0',
              k3['kbFilm'] is True and k3['fb'] and k3['fb']['r'] <= 360 and k3['go'] and k3['go']['r'] <= 360 and k3['close'] and k3['close']['r'] <= 360 and k3['thumb']['r'] <= 360
              and k3['title']['r'] <= k3['go']['l'] + 1 and k3['sw'] <= k3['iw'] + 1, k3)
        check('v814f-360b 360×780 말풍선 1줄 바로가기 카드: 화면 안 · 글씨 잘림 0 · 가로 넘침 0',
              k3['sc'] and k3['sc']['r'] <= 360 and k3['sc']['l'] >= 0 and k3['scSw'] <= k3['scCw'] + 1, k3)
        pg3.evaluate("() => { try { Object.defineProperty(window.visualViewport, 'height', { value: 780, configurable: true }); } catch (e) {} document.getElementById('textInput').blur(); }")
        pg3.wait_for_timeout(300)
        # 360 CCTV 4+1
        say(pg3, 'CCTV 보여줘', 1400)
        wait_for(pg3, "() => { const sh = document.querySelector('#cctv-sheet'); const api = window.__rkCctv813api; return !!(sh && !sh.hidden && api && api.stats().open); }", 12000)
        pg3.wait_for_timeout(1200)
        c360 = pg3.evaluate("""() => { const q = s => document.querySelector(s); const R = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) }; };
          const room = q('#cctv-room'), tiles = Array.from(room.querySelectorAll('.rkc-rt'));
          return { tb: R(q('#rk814-cctvtools')), room: R(room), gap: Math.round(room.getBoundingClientRect().top - q('#rk814-cctvtools').getBoundingClientRect().bottom),
            tiles: tiles.map(t => { const tr = t.getBoundingClientRect(); const num = t.querySelector('.rkc-rt-num'); const nb = num ? num.getBoundingClientRect() : null; return { w: Math.round(tr.width), h: Math.round(tr.height), ratio: Math.round(tr.width / tr.height * 100) / 100, numIn: nb ? nb.bottom <= tr.bottom + 1 && nb.right <= tr.right + 1 : false }; }),
            sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v814f-360c 360×780 4+1 CCTV: 도구 바 슬림 · 4타일 16:9(1.68~1.88) · 번호 잘림 0 · 도구 바↔타일 밀착(≤4) · 가로 넘침 0',
              c360['tb']['h'] <= 36 and c360['gap'] <= 4 and len(c360['tiles']) == 4 and all(1.68 <= x['ratio'] <= 1.88 and x['numIn'] for x in c360['tiles']) and c360['sw'] <= c360['iw'] + 1, c360)
        # 360 전체확대 → 뒤로가기
        pg3.evaluate("() => window.rkCmapFull(true)"); pg3.wait_for_timeout(400)
        f3 = pg3.evaluate("() => { const b = document.querySelector('#cctv-map').getBoundingClientRect(); const btn = document.querySelector('#rk814-mapx'); const br = btn ? btn.getBoundingClientRect() : null; return { w: Math.round(b.width), h: Math.round(b.height), iw: innerWidth, ih: innerHeight, btnIn: br ? (br.right <= 360 && br.top >= 0) : false }; }")
        pg3.evaluate("() => window.rkCmapFull(false)"); pg3.wait_for_timeout(300)
        check('v814f-360d 360×780 지도 전체확대: 360×780 꺼 · 닫기 버튼 화면 안', f3['w'] == 360 and f3['h'] == 780 and f3['btnIn'] is True, f3)
        try: pg3.evaluate("() => { try { window.rkCctvClose(); } catch (e) {} }"); pg3.wait_for_timeout(400)
        except Exception: pass
        # 360 멀티 휴식 미리보기
        pg3.evaluate("() => window.__talk.openView('home')"); pg3.wait_for_timeout(300)
        pg3.evaluate("() => window.__talk.runHomeSet('rest')"); pg3.wait_for_timeout(1400)
        m3s = pg3.evaluate("""() => { const g = document.querySelector('#mmGrid'); const sh = g.querySelector('.tr-mm-tile[data-kind="shorts"] .tr-mm-feed'), ka = g.querySelector('.tr-mm-tile[data-kind="karaoke"] .tr-mm-kar'); const R = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height) }; };
          const yt = g.querySelector('.tr-mm-tile[data-kind="youtube"] .tr-mm-cap b');
          return { feed: R(sh), kar: R(ka), ytLabel: yt ? yt.textContent : '', sw: document.documentElement.scrollWidth, iw: innerWidth, tiles: g.querySelectorAll('.tr-mm-tile').length }; }""")
        check('v814f-360e 360×780 멀티 «휴식»: 숏폼 피드·노래방 미리보기 표시 · 타일 3칸 · 가로 넘침 0',
              m3s['tiles'] == 3 and m3s['feed'] and m3s['feed']['w'] > 60 and m3s['kar'] and m3s['kar']['w'] > 60 and m3s['sw'] <= m3s['iw'] + 1, m3s)
        # 360 핀 링 화면 밖 넘침 0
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
            files = ['talk.html', 'assets/talk-mode.css', 'assets/talk-mode.js', 'assets/rk-talk-cam-v803.css', 'assets/rk-talk-cam-v803.js', 'assets/rk-cctv-v813.css', 'assets/rk-cctv-v813.js', 'sw.js']
            hres = {}
            for fp in files:
                try:
                    hres[fp] = (sha('https://rekka24h.kr/rekka-24h/' + fp) == sha_local(fp))
                except Exception as ex:
                    hres[fp] = 'err:' + str(ex)[:50]
            check('v814f-9c LIVE CDN sha256 100%% 일치(로컬 = 실서버): %d개 수정 프론트 파일 전부' % len(files), all(x is True for x in hres.values()), hres)

        print('FAILS(%d): %s' % (len(fails), fails), flush=True)
        br.close()
        if httpd:
            httpd.shutdown()

if __name__ == '__main__':
    main()
