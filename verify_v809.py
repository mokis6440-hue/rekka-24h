# -*- coding: utf-8 -*-
"""v809 검증 — 정품 5종 직통 지연 연결 + UX 5종 + steering #488/#489
  A1 공개 라이브 전국관제(rk-pub-v780) · A2 4+1 실시간 CCTV·지난 녹화·반경 15km 카메라 지도(rk-room-v773/rk-cctv-v783)
  A3 단톡방(레키 메신저 rk-messenger-v736 · 가족·모임방 m76033) · A4 원링크 고객 출동 상황실·기사 관제(onelink-v614)
  A5 노래방(yt-official-v622 + rk-karaoke-v730)
  B6 우측 반투명 음악 세로 막대 [🎵·⏸/▶·✕] · B7 사진 판독 슬림 레키(60px)+반투명 검정 유리 띠 · B8 지도 핀치/+/−/드래그
  B9 레키 말귀 #484 이전 화면 복귀 · #485 유튜브 이전 화면 · #486 젆화걸기→전화(+1599-4984 1터치) · B10 TTS 1599-4984→일오구구, 사구팔사
  #488 chat-log action 객체 [object Object] 차단 · #489 워커 도로 CCTV 최대 6개 규칙
  사용: python3 verify_v809.py          (로컬)
        LIVE=1 python3 verify_v809.py   (실서버)
"""
import os, sys, time, json, base64, struct, zlib, threading, functools, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v809'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8869
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=809b&dev=4984'
WORKER_BASE = 'https://rekka-ai-proxy.mokis6440.workers.dev/'

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:700]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)

def make_png(w=360, h=540, rgb=(70, 110, 180)):
    raw = b''.join(b'\x00' + bytes(rgb) * w for _ in range(h))
    def chunk(t, d):
        return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0))
            + chunk(b'IDAT', zlib.compress(raw, 6)) + chunk(b'IEND', b''))

def main():
    httpd = None
    if not LIVE:
        httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    url = LIVE_URL if LIVE else ('http://127.0.0.1:%d/talk.html?v=809b&dev=4984' % PORT)
    if LIVE:
        url += '&t=%d' % int(time.time())
    print('URL', url, 'LIVE' if LIVE else 'LOCAL', flush=True)

    st = {'logs': [], 'reqs': [], 'ytq': [], 'cctvUrls': [], 'cctvPins2': True,
          'aiResp': None, 'intentResp': None}
    def h(route):
        u = route.request.url
        if '/api/chat-log' in u:
            try: st['logs'].append(json.loads(route.request.post_data or '{}'))
            except Exception: pass
            route.fulfill(status=200, content_type='application/json', body='{"ok":true}'); return
        if '/api/yt-search' in u:
            st['ytq'].append(u)
            j = {'ok': True, 'items': [{'id': 'MOCKYT0001', 'title': '임영웅 겨울비는 내리고', 'channel': '렉카연대', 'duration': '4:00'},
                                       {'id': 'MOCKYT0002', 'title': '임영웅 사랑은 늘 도망가', 'channel': '렉카연대', 'duration': '4:10'}]}
            route.fulfill(status=200, content_type='application/json', body=json.dumps(j, ensure_ascii=False)); return
        if '/api/cctv' in u:
            st['cctvUrls'].append(u)
        if '/api/dispatch/radar' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': [], 'stats': {'total': 0, 'assigned': 0, 'unassigned': 0, 'done_today': 0}, 'surge': False, 'members': {}}, ensure_ascii=False)); return
        if '/api/messenger' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': [], 'rooms': [], 'notices': [], 'messages': [], 'data': []}, ensure_ascii=False)); return
        if '/api/group' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'room': None, 'members': [], 'items': []}, ensure_ascii=False)); return
        if route.request.method == 'POST' and 'rekka-ai-proxy.mokis6440.workers.dev' in u and '/api/' not in u:
            try: st['reqs'].append({'url': u, 'body': json.loads(route.request.post_data or '{}')})
            except Exception: st['reqs'].append({'url': u, 'body': {}})
        base.make_routes(st)(route)

    with sync_playwright() as p:
        br = p.chromium.launch(args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                     '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        ctx = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=2, is_mobile=True, has_touch=True,
                             permissions=['camera', 'microphone', 'geolocation'],
                             geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                             user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        for pat in ['https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**',
                    'https://www.youtube.com/**', 'https://i.ytimg.com/**', 'https://ytimg.com/**',
                    'https://api.open-meteo.com/**', 'https://tile.openstreetmap.org/**', 'https://cctv.mock.local/**']:
            ctx.route(pat, h)
        ctx.add_init_script(base.INIT_JS)
        errs = []
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('pageerror:' + str(e)[:300]))
        pg.on('console', lambda m: errs.append('console:' + m.text[:220]) if m.type == 'error' else None)
        pg.goto(url, wait_until='domcontentloaded', timeout=60000)
        pg.wait_for_timeout(2700 if LIVE else 2400)

        # ══ 0. 버전 · 첫 화면 부팅 0ms(지연 로딩 확인) · 공용 스텁 · 관리자 판별 ══
        v0 = pg.evaluate("""async () => {
          const js = (document.querySelector('script[src*="talk-mode.js"]') || {}).src || '';
          const css = (document.querySelector('link[href*="talk-mode.css"]') || {}).href || '';
          let sw = ''; try { sw = await (await fetch('sw.js?t=' + Date.now())).text(); } catch (e) {}
          return { js, css, talk: !!window.__talk, cache: sw.includes("var CACHE = 'rekka-24h-v809b'"),
            core: sw.includes("'./talk.html?v=809b'") && sw.includes("'./assets/talk-mode.js?v=809b'") && sw.includes("'./assets/talk-mode.css?v=809b'"),
            scripts: document.querySelectorAll('script[data-talk-bundle]').length, links: document.querySelectorAll('link[data-talk-bundle]').length,
            loaded: Object.keys(window.__talkLazyBundles || {}),
            stubs: ['setToast', 'admKey', 'rkCamOpen', 'rkCctvOpen', 'rkHistPush', 'rkHistWithdraw', 'rkHistForget', 'dspLeaflet', 'rkCloseOtherSheets'].map(k => [k, typeof window[k]]),
            hasAdminWarnStub: typeof window.rkAdminWarn !== 'undefined'
          };
        }""")
        check('v809-0 talk-mode.js?v=809b · talk-mode.css?v=809b 로드 · sw.js CACHE rekka-24h-v809b + CORE talk ?v=809b',
              v0['talk'] and 'talk-mode.js?v=809b' in v0['js'] and 'talk-mode.css?v=809b' in v0['css'] and v0['cache'] and v0['core'], v0)
        check('v809-0b 첫 화면 부팅 0ms 유지: 첫 화면에서 정품 묶음(script/link data-talk-bundle · __talkLazyBundles) 로드 0',
              v0['scripts'] == 0 and v0['links'] == 0 and v0['loaded'] == [], (v0['scripts'], v0['links'], v0['loaded']))
        check('v809-0c talk.html 공용 브리지 스텁: setToast·admKey·rkCamOpen·rkCctvOpen·rkHistPush·rkHistWithdraw·rkHistForget·dspLeaflet·rkCloseOtherSheets = function · rkAdminWarn 선점 안 함(정품 경고영상 스크립트가 스스로 정의)',
              all(t == 'function' for _, t in v0['stubs']) and v0['hasAdminWarnStub'] is False, v0['stubs'])
        adm = pg.evaluate("""() => { const t = window.__talk; const bak = localStorage.getItem('rk_admin_key_v1'); t.state.adminUnlocked = false; window.__rkOwnerDev = false; try { sessionStorage.removeItem('rk_owner_dev_v1'); } catch(e) {}
          localStorage.setItem('rk_admin_key_v1', '4984'); const a = t.isOwnerAdmin(); localStorage.removeItem('rk_admin_key_v1'); const b = t.isOwnerAdmin();
          try { if (bak) localStorage.setItem('rk_admin_key_v1', bak); } catch(e) {} window.__rkOwnerDev = true; return { withLs: a, withoutLs: b }; }""")
        check('v809-0d isOwnerAdmin(): localStorage rk_admin_key_v1=4984 도 관리자로 인정(정품 모듈 호환)', adm['withLs'] is True and adm['withoutLs'] is False, adm)
        home_leak = pg.evaluate("() => (document.body.innerText || '').replace(/1599[-‑]?4984/g, '').includes('4984')")
        check('v809-0e 첫 화면 일반 고객 UI에 관리자 비밀번호 4984 노출 0', home_leak is False)

        # ══ A1. 공개 라이브 전국관제 (rk-pub-v780 정품 직통) ══
        pg.evaluate("() => window.__talk.openDirectAction('fn:rkPublicOpen', '공개 라이브 전국관제')")
        pg.wait_for_timeout(2800)
        pub = pg.evaluate("""() => { const r = document.getElementById('rkpb-root'); if (!r) return { none: true };
          const st = window.RK_PUB && window.RK_PUB.state ? window.RK_PUB.state() : null;
          return { on: r.classList.contains('on'), vis: getComputedStyle(r).visibility, open: st && st.open, zoom: st && st.zoom,
            title: (r.querySelector('.rkpb-ttl') || {}).textContent || '', leaflet: !!r.querySelector('.leaflet-container'),
            leafletL: !!(window.L && window.L.map), roleTabs: Array.from(r.querySelectorAll('.rkpb-role button, [data-role]')).map(b => b.textContent.trim()).slice(0, 4),
            opened: window.__talkBundleOpened, ext: window.__talk.extState(), has4984: (r.innerText || '').replace(/1599[-‑]?4984/g, '').includes('4984'),
            offlineAdm: !!r.querySelector('.rkpb-role [data-role="adm"]') };
        }""")
        check('v809-A1 공개 라이브 전국관제: rk-pub-v780 정품 오버레이(.on) 열림 · leaflet 지도 · 고객/기사/관리자 역할 탭 · 4984 노출 0',
              not pub.get('none') and pub['on'] is True and pub['open'] is True and pub['leafletL'] is True and '전국관제' in pub['title']
              and ('고객' in pub['roleTabs'] and '기사' in pub['roleTabs']) and pub['has4984'] is False
              and pub['opened'] and pub['opened'].get('key') == 'pub' and pub['opened'].get('via') == 'module' and 'rkpb-root' in pub['ext'], pub)
        pg.wait_for_timeout(600)
        pg.screenshot(path=SHOTS + '/01_공개라이브전국관제_412x900.png')
        check('v809 캡처 01 저장: 01_공개라이브전국관제_412x900.png', os.path.getsize(SHOTS + '/01_공개라이브전국관제_412x900.png') > 20000)
        # 닫기(뒤로가기 1단계) → 잔상 0
        pg.evaluate("() => window.__talk.extCloseTop()"); pg.wait_for_timeout(500)
        pubc = pg.evaluate("""() => { const r = document.getElementById('rkpb-root'); const c = getComputedStyle(r); const hit = document.elementFromPoint(206, 450);
          return { on: r.classList.contains('on'), op: c.opacity, pe: c.pointerEvents, vis: c.visibility, hitId: hit ? (hit.id || hit.className || hit.tagName) : '', open: window.RK_PUB.state().open, ext: window.__talk.extState() }; }""")
        check('v809-A1b 전국관제 닫기 → .on 해제 · visibility hidden · pointer-events none(leaflet 마커 잔상 터치 가로채기 0) · ext 스택 비움',
              pubc['on'] is False and pubc['pe'] == 'none' and pubc['vis'] == 'hidden' and pubc['open'] is False and pubc['ext'] == [] and 'rkpb' not in str(pubc['hitId']), pubc)

        # ══ A2. 4+1 실시간 CCTV · 지난 녹화 · 반경 15km 카메라 지도 (정품) ══
        pg.evaluate("() => window.__talk.openDirectAction('gate:cctvroom', '4+1 실시간 CCTV')")
        pg.wait_for_timeout(2500)
        for _ in range(18):
            if pg.evaluate("() => !!(window.L && window.L.map && window.rkCmap && window.rkCmap.map && document.querySelector('#cctv-map.leaflet-container'))"):
                break
            pg.wait_for_timeout(500)
        pg.wait_for_timeout(400)
        cctv = pg.evaluate("""() => { const s = document.getElementById('cctv-sheet'); if (!s) return { none: true };
          const hd = document.getElementById('cctv-hd782'); const rm = window.rkRoomState ? window.rkRoomState() : null;
          const box = document.getElementById('cctv-mapbox'); const mp = document.getElementById('cctv-map');
          return { hidden: s.hidden, hd: !!hd, hdVis: hd ? getComputedStyle(hd).display : '', room: rm && rm.on, cols: rm && rm.cols, cells: rm && rm.cells ? rm.cells.length : 0,
            archTab: typeof window.rkArchTab, mapOpen: box ? !box.hidden : false, mapLeaflet: !!(mp && (mp.classList.contains('leaflet-container') || mp.querySelector('.leaflet-container'))),
            zoomCtl: !!document.querySelector('#cctv-mapbox .cctv-mapctl'), mapKey: (document.getElementById('cctv-ring-km') || {}).textContent || '', mapTxt: box ? box.textContent : '',
            opened: window.__talkBundleOpened, ext: window.__talk.extState(), has4984: (s.innerText || '').replace(/1599[-‑]?4984/g, '').includes('4984') };
        }""")
        check('v809-A2 4+1 실시간 CCTV: 정품 시트(#cctv-sheet) 열림 · 1줄 헤더[모니터/2-1 목록/2-2 설명서] · 상황실 4+1(room on·4칸) · 지난 녹화 검색 탭(rkArchTab) · 반경 15km 카메라 지도(leaflet·확대/축소·내 위치 버튼)',
              not cctv.get('none') and cctv['hidden'] is False and cctv['hd'] is True and cctv['room'] in (1, True) and cctv['cells'] >= 4
              and cctv['archTab'] == 'function' and cctv['mapLeaflet'] is True and cctv['zoomCtl'] is True and '15km' in cctv['mapTxt']
              and cctv['opened'].get('key') == 'cctvroom' and cctv['opened'].get('via') == 'module' and 'cctv-sheet' in cctv['ext'] and cctv['has4984'] is False, cctv)
        pg.wait_for_timeout(900)
        pg.screenshot(path=SHOTS + '/02_4플러스1_CCTV_지도_412x900.png')
        check('v809 캡처 02 저장: 02_4플러스1_CCTV_지도_412x900.png', os.path.getsize(SHOTS + '/02_4플러스1_CCTV_지도_412x900.png') > 20000)
        pg.evaluate("() => window.__talk.extCloseTop()"); pg.wait_for_timeout(500)
        cctvc = pg.evaluate("() => ({ hidden: document.getElementById('cctv-sheet').hidden, ext: window.__talk.extState() })")
        check('v809-A2b CCTV 닫기 → 시트 hidden · ext 스택 비움(잔상 0)', cctvc['hidden'] is True and cctvc['ext'] == [], cctvc)

        # ══ A3. 단톡방 — 레키 메신저(rk-messenger-v736) + 가족·모임방(m76033) ══
        pg.evaluate("() => window.__talk.openDirectAction('fn:rkMsgOpen', '레키 메신저')"); pg.wait_for_timeout(2200)
        msg = pg.evaluate("""() => { const m = document.getElementById('rkmsg'); if (!m) return { none: true };
          return { hidden: m.hidden, vis: getComputedStyle(m).display, title: (m.querySelector('.rkm-ttl, .rkmsg-ttl, h1, b') || {}).textContent || m.textContent.slice(0, 30),
            txt: m.textContent.slice(0, 80), opened: window.__talkBundleOpened, ext: window.__talk.extState(), has4984: (m.innerText || '').replace(/1599[-‑]?4984/g, '').includes('4984') }; }""")
        check('v809-A3a 레키 메신저: 정품 rk-messenger-v736(#rkmsg) 열림 · 공지 채널·대화방·비밀방 · ext 등록 · 4984 노출 0',
              not msg.get('none') and msg['hidden'] is False and msg['vis'] != 'none' and '레키 메신저' in msg['txt']
              and msg['opened'].get('key') == 'messenger' and msg['opened'].get('via') == 'module' and 'rkmsg' in msg['ext'] and msg['has4984'] is False, msg)
        pg.screenshot(path=SHOTS + '/03_단톡방_메신저_가족모임방_412x900.png')
        check('v809 캡처 03 저장: 03_단톡방_메신저_가족모임방_412x900.png', os.path.getsize(SHOTS + '/03_단톡방_메신저_가족모임방_412x900.png') > 15000)
        pg.evaluate("() => window.__talk.extCloseTop()"); pg.wait_for_timeout(400)
        msgc = pg.evaluate("() => ({ hidden: document.getElementById('rkmsg').hidden, ext: window.__talk.extState() })")
        check('v809-A3a2 메신저 닫기 → hidden · ext 스택 비움', msgc['hidden'] is True and msgc['ext'] == [], msgc)
        pg.evaluate("() => window.__talk.openDirectAction('gate:grp', '가족·모임방')"); pg.wait_for_timeout(2200)
        grp = pg.evaluate("""() => { const g = document.getElementById('group-loc-sheet'); if (!g) return { none: true };
          return { hidden: g.hidden, txt: g.textContent.slice(0, 60), title: (g.querySelector('.rg-title, .gls-hd b, b') || {}).textContent || '', opened: window.__talkBundleOpened, ext: window.__talk.extState(), has4984: (g.innerText || '').replace(/1599[-‑]?4984/g, '').includes('4984') }; }""")
        check('v809-A3b 가족·모임방: 정품 m76033 시트(#group-loc-sheet) 열림 · 가족·모임 안심 위치 · 방 만들기/코드 들어가기 · ext 등록',
              not grp.get('none') and grp['hidden'] is False and '가족' in grp['txt'] and '모임' in grp['txt']
              and grp['opened'].get('key') == 'room' and grp['opened'].get('via') == 'module' and 'group-loc-sheet' in grp['ext'] and grp['has4984'] is False, grp)
        pg.screenshot(path=SHOTS + '/03b_단톡방_가족모임방_412x900.png')
        pg.evaluate("() => window.__talk.extCloseTop()"); pg.wait_for_timeout(400)
        grpc = pg.evaluate("() => ({ hidden: document.getElementById('group-loc-sheet').hidden, ext: window.__talk.extState() })")
        check('v809-A3b2 모임방 닫기 → hidden · ext 스택 비움', grpc['hidden'] is True and grpc['ext'] == [], grpc)

        # ══ A4. 원링크 고객 출동 상황실 · 기사 관제 (onelink-v614 정품) ══
        pg.evaluate("() => window.__talk.openDirectAction('gate:onelink', '출동 상황실')"); pg.wait_for_timeout(2000)
        ol = pg.evaluate("""() => { const o = document.getElementById('rk-ol'); if (!o) return { none: true };
          const mic = document.getElementById('rk-all-mic');
          return { hidden: o.hidden, txt: o.textContent.replace(/\\s+/g, ' ').slice(0, 120), role: (window.rk614 && window.rk614.S) ? window.rk614.S.role : '',
            mic: mic ? getComputedStyle(mic).display : 'gone', opened: window.__talkBundleOpened, ext: window.__talk.extState(),
            has4984: (o.innerText || '').replace(/1599[-‑]?4984/g, '').includes('4984') }; }""")
        check('v809-A4a 원링크 고객 출동 상황실: onelink-v614 #rk-ol(cust) 열림 · 원링크 접수(이름·연락처·증상·내 위치로 접수하기) · 전역 레키 버튼 숨김 · 4984 노출 0',
              not ol.get('none') and ol['hidden'] is False and '원링크' in ol['txt'] and '접수' in ol['txt'] and ol['role'] == 'cust'
              and ol['mic'] == 'none' and ol['opened'].get('key') == 'onelink' and ol['opened'].get('sub') == 'cust' and 'rk-ol' in ol['ext'] and ol['has4984'] is False, ol)
        pg.screenshot(path=SHOTS + '/04_원링크_출동상황실_412x900.png')
        check('v809 캡처 04 저장: 04_원링크_출동상황실_412x900.png', os.path.getsize(SHOTS + '/04_원링크_출동상황실_412x900.png') > 15000)
        pg.evaluate("() => window.__talk.extCloseTop()"); pg.wait_for_timeout(400)
        pg.evaluate("() => window.__talk.openDirectAction('gate:driver', '기사 관제')"); pg.wait_for_timeout(1500)
        drv = pg.evaluate("""() => { const o = document.getElementById('rk-ol'); return { hidden: o.hidden, txt: o.textContent.replace(/\\s+/g, ' ').slice(0, 160), role: (window.rk614 && window.rk614.S) ? window.rk614.S.role : '', opened: window.__talkBundleOpened }; }""")
        check('v809-A4b 원링크 기사 관제: #rk-ol(drv) 열림 · 기사 원링크(코드로 이어 받기·출동 코드)',
              drv['hidden'] is False and drv['role'] == 'drv' and ('기사' in drv['txt'] or '출동 코드' in drv['txt']) and drv['opened'].get('sub') == 'drv', drv)
        pg.evaluate("() => window.__talk.extCloseTop()"); pg.wait_for_timeout(400)
        # 관리자 전용 전국 관제 상황실(rkNcOpen) — 비관리자 차단(잠금) · 관리자만 열림
        nc0 = pg.evaluate("""() => { const t = window.__talk; t.state.adminUnlocked = false; window.__rkOwnerDev = false; try { sessionStorage.removeItem('rk_owner_dev_v1'); } catch(e) {}
          localStorage.removeItem('rk_admin_key_v1'); t.openDirectAction('gate:nc', '전국 관제 상황실'); const r = { blocked: window.__talkNcBlocked || 0, ncHidden: document.getElementById('rk-nc') ? document.getElementById('rk-nc').hidden : null, glass: !document.getElementById('glassPop').hidden };
          window.__rkOwnerDev = true; t.state.adminUnlocked = true; return r; }""")
        pg.wait_for_timeout(500)
        nc1 = pg.evaluate("""() => { const t = window.__talk; t.openDirectAction('gate:nc', '전국 관제 상황실'); return { opened: window.__talkBundleOpened }; }""")
        pg.wait_for_timeout(1500)
        nc2 = pg.evaluate("() => ({ hidden: document.getElementById('rk-nc') ? document.getElementById('rk-nc').hidden : null, txt: (document.getElementById('rk-nc') || {}).textContent ? document.getElementById('rk-nc').textContent.slice(0, 60) : '' })")
        check('v809-A4c 전국 관제 상황실(rkNcOpen)은 관리자(4984)만: 비관리자는 차단(잠금·#rk-nc 숨김 유지) · 관리자는 #rk-nc 열림',
              nc0['blocked'] >= 1 and nc0['ncHidden'] is True and nc1['opened'].get('via') == 'module' and nc2['hidden'] is False and '전국' in nc2['txt'], (nc0, nc1, nc2))
        pg.evaluate("() => { try { window.__talk.extCloseAll(false); } catch(e) {} window.__talk.closeGlassPanel(true); }"); pg.wait_for_timeout(400)

        # ══ A5. 노래방 (yt-official-v622 + rk-karaoke-v730 정품) — 캡처는 뒤에서 ══
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(300)
        pg.evaluate("() => window.__talk.openDirectAction('fn:rkKaraokeOpen', '노래방')"); pg.wait_for_timeout(3200)
        kar = pg.evaluate("""() => ({ rkyo: !!document.getElementById('rkyo') && !document.getElementById('rkyo').hidden, kon: !!(window.rkKaraokeState && window.rkKaraokeState().on),
          stage: !!document.getElementById('rkk-stage'), bar: !!document.getElementById('rkk-bar'), yt: !!(window.rkYtState && window.rkYtState().open),
          loaded: Object.keys(window.__talkLazyBundles || {}), opened: window.__talkBundleOpened, ext: window.__talk.extState(),
          has4984: ((document.getElementById('rkyo') || {}).innerText || '').replace(/1599[-‑]?4984/g, '').includes('4984') })""")
        check('v809-A5 노래방: yt-official + rk-karaoke 정품 지연 로딩 · #rkyo + 레키 노래방 무대(rkKaraoke on·stage·bar) · 안내 시트 0',
              kar['rkyo'] is True and kar['kon'] is True and kar['stage'] is True and kar['bar'] is True and kar['yt'] is True
              and 'karaoke' in kar['loaded'] and kar['opened'].get('key') == 'karaoke' and kar['opened'].get('via') == 'module' and 'rkyo' in kar['ext'] and kar['has4984'] is False, kar)
        pg.screenshot(path=SHOTS + '/07_노래방_정품연결_412x900.png')
        check('v809 캡처 07 저장: 07_노래방_정품연결_412x900.png', os.path.getsize(SHOTS + '/07_노래방_정품연결_412x900.png') > 15000)
        pg.evaluate("() => window.__talk.extCloseTop()"); pg.wait_for_timeout(500)
        karc = pg.evaluate("() => ({ rkyoHidden: document.getElementById('rkyo').hidden, ytOpen: !!(window.rkYtState && window.rkYtState().open), kon: !!(window.rkKaraokeState && window.rkKaraokeState().on), ext: window.__talk.extState() })")
        check('v809-A5b 노래방 닫기 → #rkyo 숨김 · rkKaraoke off · ext 스택 비움', karc['rkyoHidden'] is True and karc['kon'] is False and karc['ext'] == [], karc)

        # ══ B6. 우측 반투명 음악 세로 막대 [🎵 · ⏸/▶ · ✕] ══
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(200)
        mb0 = pg.evaluate("() => ({ hidden: document.getElementById('musicBar').hidden })")
        pg.evaluate("() => window.__talk.openView('youtube', { query: '유튜브에서 임영웅 겨울비는 내리고 틀어줘' })"); pg.wait_for_timeout(1800)
        pg.evaluate("() => { const b = document.getElementById('miniPlay'); if (window.__talk.state.mode === 'collapsed') { try { window.__talk.restoreDefaultFrame(); } catch(e) {} } }"); pg.wait_for_timeout(300)
        mb1 = pg.evaluate("""() => { const m = document.getElementById('musicBar'); const r = m.getBoundingClientRect(); const c = getComputedStyle(m);
          const n = document.getElementById('musicBarNote'), t = document.getElementById('musicBarToggle'), x = document.getElementById('musicBarClose');
          const rb = n.getBoundingClientRect(), tb = t.getBoundingClientRect(), xb = x.getBoundingClientRect();
          return { hidden: m.hidden, right: Math.round(r.right), w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top),
            bg: c.backgroundColor, blur: c.backdropFilter || c.webkitBackdropFilter || '', dir: c.flexDirection,
            note: n.textContent, toggle: t.textContent, close: x.textContent, vert: rb.bottom <= tb.top + 1 && tb.bottom <= xb.top + 1,
            yt: window.__talk.ytIsActive(), state: window.__talkMusicBar };
        }""")
        check('v809-B6a 유튜브 재생 중 → 우측 가장자리 반투명 세로 막대 표시 [🎵·⏸·✕] (right=0 · 얇은 폭 28~40 · 세로 정렬 · 반투명 배경+blur)',
              mb0['hidden'] is True and mb1['hidden'] is False and mb1['right'] == 412 and 28 <= mb1['w'] <= 40
              and '🎵' in mb1['note'] and '⏸' in mb1['toggle'] and '✕' in mb1['close'] and mb1['dir'] == 'column' and mb1['vert'] is True
              and 'rgba(' in mb1['bg'] and 'blur' in mb1['blur'] and mb1['yt'] is True, mb1)
        pg.screenshot(path=SHOTS + '/05_우측반투명_음악세로막대_412x900.png')
        check('v809 캡처 05 저장: 05_우측반투명_음악세로막대_412x900.png', os.path.getsize(SHOTS + '/05_우측반투명_음악세로막대_412x900.png') > 15000)
        # 다른 화면으로 넘겨도(홈) 막대 유지
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(500)
        mb2 = pg.evaluate("() => ({ hidden: document.getElementById('musicBar').hidden, view: window.__talk.state.view, yt: window.__talk.ytIsActive() })")
        check('v809-B6b 다른 화면(홈)으로 넘겨도 음악이 이어지고 막대 유지', mb2['hidden'] is False and mb2['view'] == 'home' and mb2['yt'] is True, mb2)
        pg.click('#musicBarToggle'); pg.wait_for_timeout(300)
        mb3 = pg.evaluate("() => ({ paused: window.__talkMiniPaused, txt: document.getElementById('musicBarToggle').textContent, st: window.__talkMusicBar, toggles: window.__talkMusicBarToggles || 0 })")
        pg.click('#musicBarToggle'); pg.wait_for_timeout(300)
        mb4 = pg.evaluate("() => ({ paused: window.__talkMiniPaused, txt: document.getElementById('musicBarToggle').textContent })")
        check('v809-B6c 막대 탭 시 일시정지(⏸→▶ · __talkMiniPaused true) ↔ 다시 탭 시 재생(▶→⏸)',
              mb3['paused'] is True and mb3['txt'] == '▶' and mb3['toggles'] >= 1 and mb4['paused'] is False and mb4['txt'] == '⏸', (mb3, mb4))
        pg.click('#musicBarClose'); pg.wait_for_timeout(500)
        mb5 = pg.evaluate("() => ({ hidden: document.getElementById('musicBar').hidden, yt: window.__talk.ytIsActive(), closed: window.__talkMusicBarClosed || 0, st: window.__talkMusicBar })")
        check('v809-B6d ✕ 탭 → 음악 정지 + 막대 자동 숨김(닫힘) · 음악 꺼지면 자동 숨김',
              mb5['hidden'] is True and mb5['yt'] is False and mb5['closed'] >= 1 and mb5['st']['shown'] is False, mb5)

        # ══ B7. 사진 판독 슬림 레키(60px) + 사진 위 반투명 검정 유리 띠 + [📷 한 장 더 찍기] ══
        st['visionResult'] = None
        ctx.route('**/api/vision', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'result': {'category': 'vehicle', 'plateNumber': '87노3018', 'carType': '5톤 윙', 'workType': '견인', 'undercar': True, 'summary': '하체 액슬 파손'}}, ensure_ascii=False)))
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(300)
        pg.click('#photoBtn'); pg.wait_for_timeout(1100)
        try:
            pg.wait_for_function("() => window.__talkCam && window.__talkCam.hasLiveStream && window.__talkCam.hasLiveStream() && window.__talkCam.state && window.__talkCam.state.open", timeout=8000)
        except Exception:
            pass
        pg.evaluate("() => window.__talkCam.shoot()"); pg.wait_for_timeout(3200)
        ph0 = pg.evaluate("""() => { const bub = document.querySelector('#bubbles .tr-bub-photo'); if (!bub) return { none: true };
          const media = bub.querySelector('.tr-photo-media'); const note = bub.querySelector('.tr-photo-note');
          if (!media || !note) return { media: !!media, note: !!note };
          const mr = media.getBoundingClientRect(), nr = note.getBoundingClientRect(); const nc = getComputedStyle(note);
          const again = note.querySelector('[data-photo-reshoot]'), big = note.querySelector('[data-photo-big]');
          const cp = document.getElementById('chatPane'); const rk = document.querySelector('#chatPane .tr-rekki');
          window.__talk.state.touchUntil = Date.now() + 8000; window.__talk.updateRekki();
          const rr = rk.getBoundingClientRect(); const palm = cp.classList.contains('is-palm');
          return { hidden: note.hidden, bottomGap: Math.round(mr.bottom - nr.bottom), w: Math.round(nr.width), mw: Math.round(mr.width), bg: nc.backgroundImage || nc.backgroundColor,
            txt: note.textContent.replace(/\\s+/g, ' '), again: again ? again.textContent.trim() : '', big: big ? big.textContent.trim() : '',
            palm: palm, rekkiW: Math.round(rr.width), rekkiH: Math.round(rr.height), pa: cp.classList.contains('is-photo-answer'), paFlag: !!window.__talkPhotoAnswer,
            info: window.__talkPhotoNote || null };
        }""")
        check('v809-B7a 사진 판독 결과 → 사진 아래쪽(하단 정렬·사진 폭) 반투명 검정 유리 띠: 핵심 요약(5톤 윙·87노3018·견인·하체 액슬) + [📷 한 장 더 찍기] + [⤢ 원본]',
              not ph0.get('none') and ph0.get('note') is not False and ph0['hidden'] is False and abs(ph0['bottomGap']) <= 2 and abs(ph0['w'] - ph0['mw']) <= 2
              and ('rgba' in ph0['bg'] or 'gradient' in ph0['bg']) and '87노3018' in ph0['txt'] and '5톤 윙' in ph0['txt']
              and ph0['again'] == '📷 한 장 더 찍기' and ph0['big'] == '⤢ 원본' and ph0['pa'] is True, ph0)
        check('v809-B7b 판독 답변 중 레키 슬림 고정: 큰 레키 원(is-palm) 상태여도 56~64px (talk.html 기본 144px → 60px) · #chatPane.is-photo-answer',
              ph0['palm'] is True and 56 <= ph0['rekkiW'] <= 64 and 56 <= ph0['rekkiH'] <= 64, (ph0['palm'], ph0['rekkiW'], ph0['rekkiH']))
        pg.evaluate("""() => { const b = document.getElementById('bubbles'); const ph = b.querySelector('.tr-bub-photo'); if (ph) { b.style.scrollBehavior = 'auto'; b.scrollTop = b.scrollTop + (ph.getBoundingClientRect().top - b.getBoundingClientRect().top) - 4; } }"""); pg.wait_for_timeout(500)
        pg.evaluate("""() => { const b = document.getElementById('bubbles'); const ph = b.querySelector('.tr-bub-photo'); if (ph) { b.style.scrollBehavior = 'auto'; b.scrollTop = b.scrollTop + (ph.getBoundingClientRect().top - b.getBoundingClientRect().top) - 4; } }"""); pg.wait_for_timeout(250)
        pg.screenshot(path=SHOTS + '/06_사진판독_반투명글_레키슬림_412x900.png')
        check('v809 캡처 06 저장: 06_사진판독_반투명글_레키슬림_412x900.png', os.path.getsize(SHOTS + '/06_사진판독_반투명글_레키슬림_412x900.png') > 15000)
        pg.evaluate("() => { const b = document.getElementById('bubbles'); try { b.style.scrollBehavior = ''; } catch (e) {} }")
        # 사진 톡 → 띠 숨김 ↔ 다시 톡 → 표시
        pg.evaluate("() => { const im = document.querySelector('#bubbles .tr-bub-photo img.tr-bub-img'); const cv = document.querySelector('#bubbles .tr-bub-photo canvas.tr-cam-labelcv'); (cv && getComputedStyle(cv).display !== 'none' ? cv : im).click(); }"); pg.wait_for_timeout(300)
        ph1 = pg.evaluate("() => ({ hidden: document.querySelector('#bubbles .tr-bub-photo .tr-photo-note').hidden, flag: window.__talkPhotoNoteHidden })")
        pg.evaluate("() => { const im = document.querySelector('#bubbles .tr-bub-photo img.tr-bub-img'); const cv = document.querySelector('#bubbles .tr-bub-photo canvas.tr-cam-labelcv'); (cv && getComputedStyle(cv).display !== 'none' ? cv : im).click(); }"); pg.wait_for_timeout(300)
        ph2 = pg.evaluate("() => ({ hidden: document.querySelector('#bubbles .tr-bub-photo .tr-photo-note').hidden })")
        check('v809-B7c 사진 톡 → 반투명 띠 숨김(사진 그대로 보존) ↔ 다시 톡 → 띠 표시', ph1['hidden'] is True and ph1['flag'] is True and ph2['hidden'] is False, (ph1, ph2))
        # [⤢ 원본] → 원본 크게 보기(#trPhotoView) → 닫힘
        pg.evaluate("() => document.querySelector('#bubbles .tr-bub-photo [data-photo-big]').click()"); pg.wait_for_timeout(350)
        ph3 = pg.evaluate("() => !!document.querySelector('#trPhotoView')")
        pg.evaluate("() => { const v = document.querySelector('#trPhotoView'); if (v) v.click(); }"); pg.wait_for_timeout(250)
        ph4 = pg.evaluate("() => !!document.querySelector('#trPhotoView')")
        check('v809-B7d [⤢ 원본] → 원본 크게 보기 오버레이(#trPhotoView) ↔ 톡 → 닫힘', ph3 is True and ph4 is False, (ph3, ph4))
        # 새 대화를 시작하면 사진 판독 슬림 모드 해제
        st['aiResp'] = {'reply': '네, 안녕하세요!', 'intent': 'chat', 'command': ''}
        pg.evaluate("() => window.__talk.handleUserText('안녕')"); pg.wait_for_timeout(700)
        ph5 = pg.evaluate("() => ({ pa: document.getElementById('chatPane').classList.contains('is-photo-answer'), flag: window.__talkPhotoAnswer })")
        check('v809-B7e 새 대화를 시작하면 사진 판독 슬림 모드 해제(순한 레키 크기 복귀)', ph5['pa'] is False and ph5['flag'] is None, ph5)
        st['aiResp'] = None
        pg.evaluate("() => { window.__talk.state.touchUntil = 0; window.__talk.updateRekki(); try { if (window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen()) window.__talkCam.close(); } catch(e) {} }")
        pg.wait_for_timeout(200)

        # ══ B8. 지도 핀치 줌 / 확대·축소·드래그 (내 위치 지도 · 전국 관제 · 경로 지도) ══
        pg.evaluate("() => window.__talk.openView('route')"); pg.wait_for_timeout(500)
        z0 = pg.evaluate("() => ({ z: window.__talk.mapCurZoom(), c: window.__talk.mapCurCenter() })")
        pg.click('#mapZoomIn'); pg.wait_for_timeout(350)
        z1 = pg.evaluate("() => ({ z: window.__talk.mapCurZoom(), clicks: window.__talkMapZoomClicks || 0 })")
        pg.click('#mapZoomOut'); pg.wait_for_timeout(350)
        z2 = pg.evaluate("() => ({ z: window.__talk.mapCurZoom() })")
        check('v809-B8a 지도 +/− 버튼(투명 유리 34px · 지도 안쪽 우하단): [+] 확대 · [−] 축소 동작', z1['z'] == z0['z'] + 1 and z1['clicks'] >= 1 and z2['z'] == z0['z'], (z0, z1, z2))
        # 두 손가락 핀치 (벌리기 → 확대 · 모으기 → 축소)
        pg.evaluate("""() => { const h = document.getElementById('routeMap'); const mk = (type, pts) => { const e = new Event(type, { bubbles: true, cancelable: true }); e.touches = pts.map((q, i) => ({ clientX: q[0], clientY: q[1], identifier: i })); e.changedTouches = e.touches; h.dispatchEvent(e); };
          mk('touchstart', [[150, 300], [250, 300]]); mk('touchmove', [[100, 300], [300, 300]]); mk('touchend', [[100, 300], [300, 300]]); }""")
        pg.wait_for_timeout(300)
        pz1 = pg.evaluate("() => ({ z: window.__talk.mapCurZoom(), steps: window.__talkMapPinchSteps || 0 })")
        pg.evaluate("""() => { const h = document.getElementById('routeMap'); const mk = (type, pts) => { const e = new Event(type, { bubbles: true, cancelable: true }); e.touches = pts.map((q, i) => ({ clientX: q[0], clientY: q[1], identifier: i })); e.changedTouches = e.touches; h.dispatchEvent(e); };
          mk('touchstart', [[100, 300], [300, 300]]); mk('touchmove', [[150, 300], [250, 300]]); mk('touchend', [[150, 300], [250, 300]]); }""")
        pg.wait_for_timeout(300)
        pz2 = pg.evaluate("() => ({ z: window.__talk.mapCurZoom(), steps: window.__talkMapPinchSteps || 0 })")
        check('v809-B8b 내 위치 지도 두 손가락 핀치: 벌리면 확대(z+1) · 모으면 축소(z-1)', pz1['z'] == z0['z'] + 1 and pz1['steps'] >= 1 and pz2['z'] == z0['z'], (z0, pz1, pz2))
        # 드래그 팬(한 손가락 끌기)
        c1 = pg.evaluate("""() => { const h = document.getElementById('routeMap'); const mk = (type, pts) => { const e = new Event(type, { bubbles: true, cancelable: true }); e.touches = pts.map((q, i) => ({ clientX: q[0], clientY: q[1], identifier: i })); e.changedTouches = e.touches; h.dispatchEvent(e); };
          const before = window.__talk.mapCurCenter(); const z0 = window.__talk.mapCurZoom();
          mk('touchstart', [[200, 300]]); mk('touchmove', [[170, 320]]); mk('touchmove', [[140, 340]]); mk('touchend', [[140, 340]]);
          return { before, after: window.__talk.mapCurCenter(), z0, z1: window.__talk.mapCurZoom(), pans: window.__talkMapPans || 0 }; }""")
        check('v809-B8c 지도 한 손가락 드래그 → 중심 이동(확대 배율 유지 · pans ≥ 1)', c1['pans'] >= 1 and abs(c1['after']['lng'] - c1['before']['lng']) > 1e-4 and c1['z0'] == c1['z1'], c1)
        # 전국 관제 지도 핀치·드래그
        pg.evaluate("() => window.__talk.openNationwideMap()"); pg.wait_for_timeout(400)
        nz0 = pg.evaluate("() => ({ z: window.__talk.mapCurZoom(), c: window.__talk.mapCurCenter() })")
        pg.evaluate("""() => { const h = document.getElementById('routeMap'); const mk = (type, pts) => { const e = new Event(type, { bubbles: true, cancelable: true }); e.touches = pts.map((q, i) => ({ clientX: q[0], clientY: q[1], identifier: i })); e.changedTouches = e.touches; h.dispatchEvent(e); };
          mk('touchstart', [[150, 300], [250, 300]]); mk('touchmove', [[100, 300], [300, 300]]); mk('touchend', [[100, 300], [300, 300]]);
          mk('touchstart', [[200, 300]]); mk('touchmove', [[160, 300]]); mk('touchend', [[160, 300]]); }""")
        pg.wait_for_timeout(300)
        nz1 = pg.evaluate("() => ({ z: window.__talk.mapCurZoom(), c: window.__talk.mapCurCenter(), pan: window.__talkMapPans || 0, mode: window.__talkMapZoomMode || '' })")
        check('v809-B8d 전국 관제 지도: 핀치 확대(z 7→8) + 드래그 이동(중심 변경) 동작', nz1['z'] == nz0['z'] + 1 and abs(nz1['c']['lng'] - nz0['c']['lng']) > 1e-4 and nz1['pan'] >= 1 and nz1['mode'] == 'nationwide', (nz0, nz1))
        # 경로 지도 핀치·+/− 확대 (자동 맞춤 z → 확대)
        rz = pg.evaluate("""() => { const t = window.__talk; t.state.route = { key: 'k', o: { name: '매송', lat: 37.3, lng: 126.9 }, d: { name: '목감', lat: 37.5, lng: 127.1 }, via: null, coords: [[126.9, 37.3], [127.0, 37.4], [127.1, 37.5]], km: 25, min: 30 };
          t.state.nationwide = false; t.state.routeView = null; t.state.routeFit = null; t.openView('route'); return true; }""")
        pg.wait_for_timeout(600)
        r0 = pg.evaluate("() => ({ z: window.__talk.mapCurZoom(), fit: window.__talk.state.routeFit })")
        pg.evaluate("() => window.__talk.mapZoomStep(1)"); pg.wait_for_timeout(250)
        r1 = pg.evaluate("() => ({ z: window.__talk.mapCurZoom(), rv: window.__talk.state.routeView, mode: window.__talkMapZoomMode || '' })")
        pg.evaluate("""() => { const h = document.getElementById('routeMap'); const mk = (type, pts) => { const e = new Event(type, { bubbles: true, cancelable: true }); e.touches = pts.map((q, i) => ({ clientX: q[0], clientY: q[1], identifier: i })); e.changedTouches = e.touches; h.dispatchEvent(e); };
          mk('touchstart', [[150, 300], [250, 300]]); mk('touchmove', [[100, 300], [300, 300]]); mk('touchend', [[100, 300], [300, 300]]); }""")
        pg.wait_for_timeout(250)
        r2 = pg.evaluate("() => ({ z: window.__talk.mapCurZoom(), rv: window.__talk.state.routeView })")
        check('v809-B8e 경로 지도: 자동 맞춤에서 확대(z+1 · routeView 생성) · 핀치 확대 동작(이전엔 줌 불가 null)',
              r0['fit'] and r0['fit']['z'] >= 6 and r1['z'] == r0['fit']['z'] + 1 and r1['rv'] and r1['mode'] == 'route' and r2['z'] == r1['z'] + 1, (r0, r1, r2))
        pg.evaluate("() => { window.__talk.state.route = null; window.__talk.openView('home'); }"); pg.wait_for_timeout(300)

        # ══ B9. 레키 말귀 #484~#486 ══
        pg.evaluate("() => window.__talk.openView('route')"); pg.wait_for_timeout(500)
        pg.evaluate("() => window.__talk.handleUserText('이전 화면으로 다시 돌아가.')"); pg.wait_for_timeout(1000)
        b484 = pg.evaluate("() => ({ view: window.__talk.state.view, gb: window.__talkGoBackView || null, last: ((document.querySelector('#bubbles .tr-msg.ai:last-child .tr-bub') || {}).textContent || '').slice(0, 60) })")
        check('v809-B9(#484) “이전 화면으로 다시 돌아가.” → 잡담 이탈 대신 실제 이전 뷰 복귀(route→home · goBackView history) · “이전 화면으로 돌아갔어요”',
              b484['view'] == 'home' and b484['gb'] and b484['gb'].get('via') in ('history', 'home') and '이전 화면' in b484['last'], b484)
        # 유리 폴더 열고 복귀 → 폴더만 닫히고 뷰 유지(LIFO)
        pg.evaluate("() => { const t = window.__talk; t.openView('route'); t.openGlassPanel(0, true); }"); pg.wait_for_timeout(500)
        pg.evaluate("() => window.__talk.handleUserText('이전 화면으로 다시 돌아가')"); pg.wait_for_timeout(1000)
        b484b = pg.evaluate("() => ({ view: window.__talk.state.view, glass: window.__talk.glassState.open })")
        check('v809-B9(#484b) 유리 폴더가 열려 있으면 한 단계만 되돌림(LIFO: 폴더 닫힘 · 경로 지도 뷰 유지)', b484b['view'] == 'route' and b484b['glass'] is False, b484b)
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(300)
        # #485
        pg.evaluate("() => { window.__talk.state.route = null; }")
        pg.evaluate("() => window.__talk.openView('youtube', { query: '유튜브에서 임영웅 겨울비는 내리고 틀어줘' })"); pg.wait_for_timeout(1800)
        yq0 = pg.evaluate("() => ({ view: window.__talk.state.view, items: (window.__talk.ytState && window.__talk.ytState.items || []).length, q: (window.__talk.ytState || {}).q || '' })")
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(400)
        ytq_before = len(st['ytq'])
        pg.evaluate("() => window.__talk.handleUserText('유튜브 이전 화면으로 들어가')"); pg.wait_for_timeout(1000)
        b485 = pg.evaluate("() => ({ view: window.__talk.state.view, r: window.__talkYtBackRestore || null, items: (window.__talk.ytState && window.__talk.ytState.items || []).length, last: ((document.querySelector('#bubbles .tr-msg.ai:last-child .tr-bub') || {}).textContent || '').slice(0, 60) })")
        check('v809-B9(#485) “유튜브 이전 화면으로 들어가” → 유튜브 검색 오분류(새 /api/yt-search 0) 없이 보던 유튜브 화면 복귀(had true · items 유지) · “아까 보던 유튜브 화면으로 돌아왔어요”',
              b485['view'] == 'youtube' and len(st['ytq']) == ytq_before and yq0['items'] >= 1 and b485['items'] >= 1 and b485['r'] and b485['r'].get('had') is True and '유튜브' in b485['last'], (yq0, b485, len(st['ytq']) - ytq_before))
        pg.evaluate("() => { window.__talk.stopMusic(); window.__talk.openView('home'); }"); pg.wait_for_timeout(300)
        # #486
        tp = pg.evaluate("() => ['젆화걸기', '젇화 걸어줘', '전와걸기', '저나해줘', '전화걸기', '전하세요'].map(x => window.__talk.fixTalkTypos(x))")
        check('v809-B9(#486a) 오타 정규화: 젆화걸기→전화걸기 · 젇화 걸어줘→전화 걸어줘 · 전와걸기→전화걸기 · 저나해줘→전화해줘 (일반 단어 전하세요 유지)',
              tp[0] == '전화걸기' and tp[1] == '전화 걸어줘' and tp[2] == '전화걸기' and tp[3] == '전화해줘' and tp[4] == '전화걸기' and tp[5] == '전하세요', tp)
        pg.evaluate("() => window.__talk.handleUserText('젆화걸기')"); pg.wait_for_timeout(700)
        b486 = pg.evaluate("""() => { const q = document.querySelector('#bubbles a.tr-tel-btn.tr-tel-quick'); const last = (document.querySelector('#bubbles .tr-msg.ai:last-child .tr-bub') || {}).textContent || '';
          return { pending: window.__talk.state.pendingPhoneAction, last: last.slice(0, 50), quick: !!q, href: q ? q.getAttribute('href') : '', txt: q ? q.textContent : '', qt: window.__talkQuickTel || '' }; }""")
        check('v809-B9(#486b) “젆화걸기” → 전화걸기로 알아듣고 “어떤 번호로 전화 걸어드릴까요?” + 1599-4984 바로 전화 걸기 1터치 버튼(tel:15994984)',
              b486['pending'] == 'call' and '어떤 번호로 전화' in b486['last'] and b486['quick'] is True and b486['href'] == 'tel:15994984' and '1599-4984' in b486['txt'] and b486['qt'] == 'tel:15994984', b486)
        pg.evaluate("() => { window.__talk.state.pendingPhoneAction = null; window.__talk.state.phonePrefix = ''; }")
        pg.evaluate("() => window.__talk.handleUserText('전화 걸어줘')"); pg.wait_for_timeout(600)
        reg = pg.evaluate("() => ({ pending: window.__talk.state.pendingPhoneAction, last: (document.querySelector('#bubbles .tr-msg.ai:last-child .tr-bub') || {}).textContent || '' })")
        check('v809-B9(#486c 회귀) “전화 걸어줘” → 기존대로 번호 대기(“어떤 번호로 전화 걸어드릴까요?”)', reg['pending'] == 'call' and '어떤 번호로 전화' in reg['last'], reg)
        pg.evaluate("() => { window.__talk.state.pendingPhoneAction = null; window.__talk.state.phonePrefix = ''; }")

        # ══ B10. TTS 1599-4984 → “일오구구, 사구팔사” (클라이언트) ══
        ps = pg.evaluate("() => ['1599-4984', '15994984', '전화 1599 4984 번으로', '1599-4985'].map(x => window.__talk.phoneSpeakText(x))")
        check('v809-B10a 클라이언트 phoneSpeakText: 1599-4984·15994984·1599 4984 → 일오구구, 사구팔사 (다른 번호 유지)',
              ps[0] == '일오구구, 사구팔사' and ps[1] == '일오구구, 사구팔사' and ps[2] == '전화 일오구구, 사구팔사 번으로' and ps[3] == '1599-4985', ps)
        ntts = len(st.get('ttsBody', []))
        pg.evaluate("() => window.__talk.speak('긴급출동은 1599-4984입니다.')"); pg.wait_for_timeout(600)
        tb = st.get('ttsBody') or []
        tlast = tb[-1].get('text', '') if len(tb) > ntts else ''
        pg.evaluate("() => { try { window.__talk.stopSpeak(true); } catch (e) {} }")
        check('v809-B10b speak("긴급출동은 1599-4984입니다.") → /api/tts 로 “긴급출동은 일오구구, 사구팔사입니다.” 전송(1599-4984 잔존 0)',
              len(tb) > ntts and '일오구구, 사구팔사' in tlast and '1599' not in tlast, tlast)

        # ══ steering #488 — chat-log action 객체 [object Object] 차단 (클라이언트) ══
        st['logs'].clear()
        pg.evaluate("() => window.__talk.handleUserText('Cctv2개영상 더 추가')"); pg.wait_for_timeout(900)
        pg.evaluate("() => { const t = window.__talk; t.talkLogTurn('Cctv2개영상 더 추가', '테스트', { intent: 'cctv', command: { kind: 'cctv', n: 2, label: 'CCTV 2개 추가' } }, 'text'); }")
        pg.wait_for_timeout(300)
        logs = st['logs']
        act_any = [l.get('action') for l in logs]
        check('v809-#488 talkLogTurn action 이 객체여도 [object Object] 0건 · 사람이 읽는 문자열(“CCTV 2개 추가” · “cctv 2”)로 전송',
              len(logs) >= 1 and all(a != '[object Object]' and '[object' not in str(a) for a in act_any) and any(a == 'CCTV 2개 추가' for a in act_any) and all(a for a in act_any), act_any)

        # 캡처 마무리 · 홈 복귀
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(300)
        check('v809 JS 오류 0 (412×900 전체 흐름)', len(errs) == 0, errs[:6])
        pg.close(); ctx.close()

        # ══ worker (#489 · #488 · TTS) — 소스 평가로 단위 확인 ══
        wp = '/workspace/work/rekka-seo/worker/worker.js'
        wsrc = open(wp, encoding='utf-8').read() if os.path.exists(wp) else ''
        ctxW = br.new_context(viewport={'width': 412, 'height': 900})
        pgW = ctxW.new_page(); werrs = []
        pgW.on('pageerror', lambda e: werrs.append(str(e)[:200]))
        pgW.goto('about:blank')
        if wsrc:
            stripped = wsrc.replace('export class MsgRoom', 'class MsgRoom').replace('export default {', 'var __expDefault = {')
            stripped += '\n;window.__WT = { rk809PhoneText, chatActText, chatNorm, rk807iMoneyText, chatMask, CHAT_MAX_ACTION };'
            try:
                pgW.evaluate("(src) => { (0, eval)(src); }", stripped)
            except Exception as ex:
                werrs.append('eval:' + str(ex)[:160])
        wu = pgW.evaluate("""() => { const W = window.__WT; if (!W) return { none: true };
          const n1 = W.chatNorm({ user: 'Cctv2개영상 더 추가', reply: 'ok', action: { kind: 'cctv', n: 2, label: 'CCTV 2개 추가' } });
          const n2 = W.chatNorm({ user: 'x', reply: 'y', action: { n: 2, kind: 'cctv' } });
          const n3 = W.chatNorm({ user: 'x', reply: 'y', action: '[object Object]' });
          const n4 = W.chatNorm({ user: 'x', reply: 'y', action: 'CCTV 보여줘' });
          return { ph: W.rk809PhoneText('긴급출동 1599-4984 · 15994984'), money: W.rk807iMoneyText('160,300원'), a1: n1 && n1.action, a2: n2 && n2.action, a3: n3 && n3.action, a4: n4 && n4.action }; }""")
        check('v809-#488(worker) chatNorm: action 객체 → 사람이 읽는 문자열(“CCTV 2개 추가” · “cctv 2”) · “[object Object]” 저장 0 · 문자열 action 그대로',
              wu and wu.get('a1') == 'CCTV 2개 추가' and wu.get('a2') == 'cctv 2' and wu.get('a3') == '' and wu.get('a4') == 'CCTV 보여줘', wu)
        check('v809-B10c 워커 rk809PhoneText: 1599-4984·15994984 → “일오구구, 사구팔사” · 금액 변환 유지', wu and wu.get('ph') == '긴급출동 일오구구, 사구팔사 · 일오구구, 사구팔사' and wu.get('money') == '십육만 삼백원', wu)
        check('v809-#489 워커 시스템 프롬프트에 “도로 CCTV 분할 최대 6개” 규칙 추가(8분할·10분할 헛약속 금지) · 구문 평가 오류 0',
              "42) v809 도로 CCTV 분할 최대 6개" in wsrc and '6개 초과 요청 시 6개로 먼저 열고' in wsrc and '8분할·10분할·20분할로 바꿀 수 있다고 절대 약속하지 말고' in wsrc and len(werrs) == 0, werrs[:2])
        ctxW.close()

        # ══ 실서버 워커 버전 확인 ══
        try:
            rq = urllib.request.Request(WORKER_BASE, headers={'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'})
            with urllib.request.urlopen(rq, timeout=25) as r:
                vj = json.loads(r.read().decode('utf-8'))
            check('v809-W worker GET / version = v809', vj.get('version') == 'v809', vj.get('version'))
        except Exception as ex:
            check('v809-W worker GET / version = v809', False, str(ex)[:120])
        br.close()
    if httpd: httpd.shutdown()

    print('\nFAILS(%d): %s' % (len(fails), fails), flush=True)
    sys.exit(1 if fails else 0)

if __name__ == '__main__':
    main()
