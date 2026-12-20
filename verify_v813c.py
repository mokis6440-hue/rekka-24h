# -*- coding: utf-8 -*-
"""v813c 검증 —
  ① 멀티 모니터 칸 수별 고정 레이아웃(3열 국수 가락 폐지):
     · 1칸 전체 · 2칸 위/아래 · 3칸 T자(위 1칸 가로 100% × 52% + 아래 2칸 50:50 × 48%) · 4칸 2×2 · 5~6칸 위2·중간2·아래1~2
     · 꾹 눌러 자리 바꾸기(드래그) · 확대(⤢)/닫기/+분할 회귀 0 · 3분할 아래 빈 카드(보험사·휴게소 등) 컴팩트·중앙 정렬
  ② 채팅창 투명 모드 [투명] 토글(localStorage rk_chat_trans_v1 · 기본 OFF):
     · ON: 뒤 화면(.tr-app) 100% + [고정/자동/말림]·입력칸·바닥 3버튼·말풍선이 반투명 유리(rgba(8,20,40,.34~.48)) 「화면 위에 화면」
     · 흰 글씨 text-shadow · backdrop-filter blur 0 · 빈 배경 터치 통과 · 타이핑·음성·카메라 정상 작동 · OFF 회귀 0
  ③ v813b 소소 마감 2건: HUD 자막이 유튜브 하단 썸네일 줄이 아닌 «영상 하단 가장자리»에 얹힘 · 노래방 검색 결과 4개일 때 하단 톡방 비침 0
  ④ (steering) 부채꼴 캐러셀 카드 설명 1줄 안 잘림(이동 «경로 · CCTV · 보험사» 등) · 힌트 «좌우 스와이프 · 가운데 톡» 1줄
  사용: python3 verify_v813c.py          (로컬)
        LIVE=1 python3 verify_v813c.py   (실서버 + CDN sha256 + 캡처)
"""
import os, sys, re, time, json, hashlib, threading, functools, urllib.request, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v813c'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8880
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=813d&dev=4984&now=1'
LOCAL_URL = 'http://127.0.0.1:%d/talk.html?v=813d&dev=4984&now=1' % PORT

SHOT1 = SHOTS + '/01_멀티3분할_T자_경로CCTV보험사_412x900.png'
SHOT2 = SHOTS + '/02_멀티4분할_2x2_412x900.png'
SHOT3 = SHOTS + '/03_멀티2분할_위아래_412x900.png'
SHOT4 = SHOTS + '/04_채팅창투명모드_ON_T자멀티모니터_412x900.png'
SHOT5 = SHOTS + '/05_노래방_검색4개_하단배경정리_412x900.png'
SHOT6 = SHOTS + '/06_360_채팅창투명모드_ON_T자멀티모니터_360x780.png'
SHOT7 = SHOTS + '/07_HUD_자막_유튜브영상하단가장자리_412x900.png'

MP4 = open(os.path.join(ROOT, 'assets/rekki-daily-motion.mp4'), 'rb').read()

YT_ITEMS = [{'id': 'YTTROT%02d' % i, 'title': '트로트 명곡 %d' % (i + 1), 'channel': ('은성반주기' if i % 3 == 0 else '렉카연대'), 'duration': '3:%02d' % (10 + i)} for i in range(12)]
YT_ITEMS[0]['title'] = '이선희 - 소녀의 기도'
KITEMS = [
    {'id': 'TJBLOCK01', 'title': '회상 (TJ노래방)', 'channel': 'TJ노래방', 'duration': '4:00'},
    {'id': 'EUNSUNG02', 'title': '회상 (December) 노래방 MR', 'channel': '은성반주기', 'duration': '4:10'},
    {'id': 'EUNSUNG03', 'title': '임지훈 회상 MR', 'channel': '은성반주기', 'duration': '4:20'},
    {'id': 'OTHER0004', 'title': '산울림 회상 MR', 'channel': '여기MR', 'duration': '3:50'},
]
CCTV = [{'name': '순산터널', 'kind': 'mp4', 'stream': 'https://cctv.mock.local/cam%d.mp4' % i, 'road': '수원-안산', 'lat': 37.3345, 'lng': 126.8636, 'distKm': 0.4 + i} for i in range(4)]

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:700]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)

def pxf(v):
    try: return float(str(v).replace('px', '').strip())
    except Exception: return -1.0

def wait_for(pg, js, timeout_ms=6000, step=120):
    t0 = time.time()
    while (time.time() - t0) * 1000 < timeout_ms:
        try:
            if pg.evaluate(js):
                return True
        except Exception:
            pass
        pg.wait_for_timeout(step)
    return False

GEOM_JS = """() => { const q = s => document.querySelector(s); const R = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; };
  const grid = q('#mmGrid'); const tiles = Array.from(document.querySelectorAll('#mmGrid .tr-mm-tile')).map(t => ({ kind: t.getAttribute('data-kind'), ...R(t) }));
  return { n: grid ? grid.getAttribute('data-n') : null, grid: R(grid), tiles, cols: grid ? getComputedStyle(grid).gridTemplateColumns : '', rows: grid ? getComputedStyle(grid).gridTemplateRows : '',
    gridPadR: grid ? getComputedStyle(grid).paddingRight : '', sw: document.documentElement.scrollWidth, iw: innerWidth }; }"""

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
        if '/api/yt-search' in u:
            q = urllib.parse.unquote(u)
            items = KITEMS if '회상' in q else YT_ITEMS
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': items}, ensure_ascii=False)); return
        if '/api/cctv' in u and '/api/cctv-map' not in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': CCTV}, ensure_ascii=False)); return
        if 'cctv.mock.local' in u:
            route.fulfill(status=200, content_type='video/mp4', body=MP4); return
        if 'youtube-nocookie.com/embed' in u or 'youtube.com/embed' in u:
            route.fulfill(status=200, content_type='text/html', body=base.YT_EMBED_HTML); return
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
        try: ctx.route('**/index.html?app=1*', lambda r: r.fulfill(status=200, content_type='text/html', body='<!doctype html><meta charset=utf-8><body>mock-app</body>'))
        except Exception: pass
        ctx.add_init_script(base.INIT_JS)
        return ctx

    def goto(pg):
        pg.goto(base_url + '&t=%d' % int(time.time()), wait_until='domcontentloaded', timeout=60000)

    def kb_sim(pg, on, vh=470):
        pg.evaluate("""(vh) => { try { Object.defineProperty(window.visualViewport, 'height', { configurable: true, get: function () { return vh; } }); } catch (e) {}
          const r = document.querySelector('#talkRoot'); r.style.setProperty('--root-h', vh + 'px');
          const inp = document.querySelector('#textInput'); try { inp.focus(); } catch (e1) {}
          try { window.__talk.detectKbMode(vh); } catch (e2) {} }""", vh)
        pg.wait_for_timeout(420)

    def kb_off(pg):
        pg.evaluate("""() => { try { document.querySelector('#textInput').blur(); } catch (e) {}
          try { delete window.visualViewport.height; } catch (e1) { try { Object.defineProperty(window.visualViewport, 'height', { configurable: true, get: function () { return innerHeight; } }); } catch (e2) {} }
          const r = document.querySelector('#talkRoot'); r.style.removeProperty('--root-h');
          try { window.__talk.detectKbMode(window.innerHeight); } catch (e3) {} }""")
        pg.wait_for_timeout(350)

    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                 '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        errs = []

        # ══════════════════════ A. 412×900 — 버전 · 캐러셀 · 멀티 레이아웃 · 투명 모드 ══════════════════════
        ctx = new_ctx(br, 412, 900)
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('A412:' + str(e)[:240]))
        goto(pg)
        pg.wait_for_timeout(2400)

        v0 = pg.evaluate("""async () => { const js = (document.querySelector('script[src*="talk-mode.js"]') || {}).src || '';
          const css = (document.querySelector('link[href*="talk-mode.css"]') || {}).href || '';
          let sw = ''; try { sw = await (await fetch('sw.js?t=' + Date.now())).text(); } catch (e) {}
          return { js, css, cache: sw.includes("var CACHE = 'rekka-24h-v814'"),
            core: sw.includes("'./talk.html?v=814'") && sw.includes("'./assets/talk-mode.css?v=814'") && sw.includes("'./assets/talk-mode.js?v=814'")
              && sw.includes("'./assets/rk-karaoke-v730.js?v=813c'") && sw.includes("'./assets/rk-kara-v796.js?v=813c'") && sw.includes("'./assets/yt-official-v622.js?v=813c'")
              && sw.includes("'./assets/rk-karaoke-v730.css?v=813c'") && sw.includes("'./assets/rk-kara-v796.css?v=813c'"),
            note: sw.indexOf('v814 — ') >= 0 }; }""")
        check('v813c-0a 버전 태그(v814 판올림): talk.html?v=814 · talk-mode.css/js?v=814 · sw.js CACHE rekka-24h-v814 + CORE 8개 v=813c + 주석',
              'talk-mode.js?v=814' in v0['js'] and 'talk-mode.css?v=814' in v0['css'] and v0['cache'] and v0['core'] and v0['note'], v0)

        # ── (steering) 부채꼴 캐러셀: 세트 카드 설명 1줄 안 잘림 · 힌트 «좌우 스와이프 · 가운데 톡» ──
        hm = pg.evaluate("""() => { const T = window.__talk; const out = {};
          T.PF_DECK_ORDER.forEach(function(k, i){ if (k.indexOf('set:') !== 0) return; T.setPfIdx(i); const card = document.querySelector('#pfDeck .tr-pf-card.is-c'); const sp = card ? card.querySelector('.tr-pf-lb span') : null; if (!sp) { out[k] = null; return; }
            out[k] = { txt: sp.textContent, sw: sp.scrollWidth, cw: sp.clientWidth, disp: getComputedStyle(sp).display, fs: getComputedStyle(sp).fontSize }; });
          T.setPfIdx(T.PF_DECK_ORDER.indexOf('ai'));
          const hint = document.querySelector('.tr-pf-hint'); const hr = hint ? hint.getBoundingClientRect() : null;
          return { sets: out, hint: hint ? { txt: hint.textContent, sw: hint.scrollWidth, cw: hint.clientWidth, r: Math.round(hr.right), b: Math.round(hr.bottom) } : null, sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        hsets = hm['sets']
        check('v813c-HM1 (steering) 부채꼴 세트 카드 설명 4종 말줄임표 0(1줄 완전): 출동 «바로출동 · CCTV · 동의서» · 서류 «동의서 · 요금표 · 계산서» · 이동 «경로 · CCTV · 보험사» · 휴식 «유튜브 · 숏폼 · 노래방»',
              all(hsets.get(k) for k in ['set:dispatch', 'set:docs', 'set:move', 'set:rest'])
              and hsets['set:move']['txt'] == '경로 · CCTV · 보험사' and '바로출동' in hsets['set:dispatch']['txt'] and '동의서' in hsets['set:dispatch']['txt']
              and all(hsets[k]['sw'] <= hsets[k]['cw'] + 1 and hsets[k]['disp'] != 'none' for k in hsets), hm)
        check('v813c-HM2 (steering) 캐러셀 맨 아래 힌트 «좌우 스와이프 · 가운데 톡» 1줄 완전 표시(말줄임표 0 · 화면 안)',
              hm['hint'] and hm['hint']['txt'] == '좌우 스와이프 · 가운데 톡' and hm['hint']['sw'] <= hm['hint']['cw'] + 1 and hm['hint']['r'] <= 412 and hm['sw'] <= hm['iw'] + 1, hm['hint'])

        # ══════ ① 멀티 모니터 칸 수별 고정 레이아웃 ══════
        # 3칸 T자 — 이동 세트 [경로 · CCTV · 보험사·휴게소]
        pg.evaluate("() => window.__talk.openPfCard('set:move')")
        pg.wait_for_timeout(900)
        g3 = pg.evaluate(GEOM_JS)
        t3 = g3['tiles']; gr = g3['grid']
        ok_t3 = (g3['n'] == '3' and len(t3) == 3 and [x['kind'] for x in t3] == ['route', 'cctv', 'life']
                 and t3[0]['w'] >= gr['w'] - 10 and t3[0]['w'] > t3[1]['w'] * 1.8
                 and 0.47 <= t3[0]['h'] / gr['h'] <= 0.55
                 and abs(t3[1]['w'] - t3[2]['w']) <= 2 and t3[1]['w'] >= gr['w'] * 0.45
                 and t3[1]['r'] <= t3[2]['x'] + 1 and abs(t3[1]['y'] - t3[2]['y']) <= 1 and t3[1]['y'] >= t3[0]['b'] - 1
                 and abs(t3[1]['b'] - t3[2]['b']) <= 2 and 0.42 <= t3[1]['h'] / gr['h'] <= 0.5
                 and g3['gridPadR'] in ('4px', '3px') and g3['sw'] <= g3['iw'] + 1)
        check('v813c-M1 3분할 «T자 배열»(이동 세트 경로·CCTV·보험사): 위 1칸 가로 100%×52% + 아래 2칸 나란히 50:50×48% — 3열 국수 가락 0 · 우측 44px 여백 제거', ok_t3, g3)
        cctv3 = t3[1] if len(t3) > 1 else None
        check('v813c-M2 3분할 CCTV 칸: 3열 쪼개짐(≈130px) 해소 — 폭 ≥ 45%(≈200px)로 영상이 양옆 잘림 없이 보임',
              cctv3 is not None and cctv3['w'] >= 185 and cctv3['h'] >= 110, cctv3)
        life = pg.evaluate("""() => { const t = document.querySelector('#mmGrid .tr-mm-tile[data-kind="life"]'); if (!t) return null; const body = t.querySelector('.tr-mm-body'); const sp = t.querySelector('.tr-mm-sp'); if (!body || !sp) return null;
          const br = body.getBoundingClientRect(), sr = sp.getBoundingClientRect(); const cs = getComputedStyle(sp);
          const kids = Array.from(sp.children).map(k => k.getBoundingClientRect()); const ct = Math.min.apply(null, kids.map(k => k.top)), cb = Math.max.apply(null, kids.map(k => k.bottom));
          const bs = getComputedStyle(sp.querySelector('b')), is = getComputedStyle(sp.querySelector('i'));
          return { bgImg: cs.backgroundImage.slice(0, 60), jc: cs.justifyContent, ai: cs.alignItems, body: { t: Math.round(br.top), b: Math.round(br.bottom), h: Math.round(br.height) },
            content: { t: Math.round(ct), b: Math.round(cb), h: Math.round(cb - ct) }, centerOff: Math.round(((ct + cb) / 2) - ((br.top + br.bottom) / 2)),
            bFs: parseFloat(bs.fontSize), iFs: parseFloat(is.fontSize), sw: sp.scrollWidth, cw: sp.clientWidth, sh: sp.scrollHeight, ch: sp.clientHeight }; }""")
        check('v813c-M3 3분할 아래 빈 카드(보험사·휴게소) 컴팩트·중앙 정렬: 내용이 칸 가운데(중심 오차 ≤ 6) · 남는 높이 60% 안 · 글씨 11.5px·아이콘 20px · 가운데 radial 배경 · 넘침 0',
              life and life['jc'] == 'center' and life['ai'] == 'center' and abs(life['centerOff']) <= 6 and life['content']['h'] <= life['body']['h'] * 0.8
              and life['bFs'] <= 12 and life['iFs'] <= 21 and 'radial-gradient' in life['bgImg'] and life['sw'] <= life['cw'] + 1 and life['sh'] <= life['ch'] + 1, life)
        pg.screenshot(path=SHOT1)
        check('v813c 캡처 01 저장: 01_멀티3분할_T자_경로CCTV보험사_412x900.png', os.path.getsize(SHOT1) > 15000, os.path.getsize(SHOT1))

        # 출동 세트 [바로출동 지도 · CCTV · 구난동의서] 도 T자
        pg.evaluate("() => window.__talk.openPfCard('set:dispatch')")
        pg.wait_for_timeout(800)
        gd = pg.evaluate(GEOM_JS)
        td = gd['tiles']
        check('v813c-M4 3분할 «출동 세트»(바로출동 지도·CCTV·구난동의서)도 T자: 위 바로출동 지도 100% · 아래 CCTV|구난동의서 50:50',
              gd['n'] == '3' and [x['kind'] for x in td] == ['gonow', 'cctv', 'consent'] and td[0]['w'] >= gd['grid']['w'] - 10
              and abs(td[1]['w'] - td[2]['w']) <= 2 and td[1]['w'] >= gd['grid']['w'] * 0.45 and td[1]['y'] >= td[0]['b'] - 1 and gd['sw'] <= gd['iw'] + 1, gd)

        # 2칸 위/아래
        pg.evaluate("() => window.__talk.openMulti(2, ['route', 'cctv'])")
        pg.wait_for_timeout(600)
        g2 = pg.evaluate(GEOM_JS)
        t2 = g2['tiles']; gr2 = g2['grid']
        check('v813c-M5 2칸: 위 1 · 아래 1 (가로 100% × 2행) — 나란히 2열 0',
              g2['n'] == '2' and len(t2) == 2 and t2[0]['w'] >= gr2['w'] - 10 and t2[1]['w'] >= gr2['w'] - 10
              and t2[1]['y'] >= t2[0]['b'] - 1 and abs(t2[0]['h'] - t2[1]['h']) <= 3 and abs(t2[0]['x'] - t2[1]['x']) <= 1
              and 0.45 <= t2[0]['h'] / gr2['h'] <= 0.55 and g2['sw'] <= g2['iw'] + 1, g2)
        pg.screenshot(path=SHOT3)
        check('v813c 캡처 03 저장: 03_멀티2분할_위아래_412x900.png', os.path.getsize(SHOT3) > 15000, os.path.getsize(SHOT3))

        # 4칸 2×2
        pg.evaluate("() => window.__talk.openMulti(4, ['route', 'cctv', 'youtube', 'fee'])")
        pg.wait_for_timeout(600)
        g4 = pg.evaluate(GEOM_JS)
        t4 = g4['tiles']; gr4 = g4['grid']
        check('v813c-M6 4칸: 2×2 바둑판(위 2 · 아래 2 · 50:50 · 가로 넘침 0)',
              g4['n'] == '4' and len(t4) == 4 and abs(t4[0]['y'] - t4[1]['y']) <= 1 and abs(t4[2]['y'] - t4[3]['y']) <= 1
              and abs(t4[0]['w'] - t4[1]['w']) <= 2 and abs(t4[0]['x'] - t4[2]['x']) <= 1 and t4[0]['r'] <= t4[1]['x'] + 1
              and t4[2]['y'] >= t4[0]['b'] - 1 and t4[0]['w'] >= gr4['w'] * 0.45 and g4['sw'] <= g4['iw'] + 1, g4)
        pg.screenshot(path=SHOT2)
        check('v813c 캡처 02 저장: 02_멀티4분할_2x2_412x900.png', os.path.getsize(SHOT2) > 15000, os.path.getsize(SHOT2))

        # 5칸: 위2 · 중간2 · 아래1(가로 100%)
        pg.evaluate("() => window.__talk.openMulti(5, ['route', 'cctv', 'youtube', 'fee', 'news'])")
        pg.wait_for_timeout(500)
        g5 = pg.evaluate(GEOM_JS)
        t5 = g5['tiles']; gr5 = g5['grid']
        check('v813c-M7 5칸: 위 2 · 중간 2 · 아래 1(가로 100%) — 2열×3행(3열 국수 가락 0) · 가로 넘침 0',
              g5['n'] == '5' and len(t5) == 5 and abs(t5[0]['y'] - t5[1]['y']) <= 1 and abs(t5[2]['y'] - t5[3]['y']) <= 1
              and t5[2]['y'] >= t5[0]['b'] - 1 and t5[4]['y'] >= t5[2]['b'] - 1 and t5[4]['w'] >= gr5['w'] - 10
              and t5[0]['w'] >= gr5['w'] * 0.45 and g5['sw'] <= g5['iw'] + 1, g5)

        # 6칸: 위2 · 중간2 · 아래2 (2열×3행)
        pg.evaluate("() => window.__talk.openMulti(6, ['route', 'cctv', 'youtube', 'fee', 'news', 'naver'])")
        pg.wait_for_timeout(500)
        g6 = pg.evaluate(GEOM_JS)
        t6 = g6['tiles']; gr6 = g6['grid']
        xs6 = sorted(set(round(x['x'] / 10) * 10 for x in t6))
        check('v813c-M8 6칸: 위 2 · 중간 2 · 아래 2 (2열×3행) — 3번째 열 없음(국수 가락 0) · 타일 폭 ≥ 45% · 가로 넘침 0',
              g6['n'] == '6' and len(t6) == 6 and len(xs6) == 2 and all(x['w'] >= gr6['w'] * 0.45 for x in t6)
              and abs(t6[0]['y'] - t6[1]['y']) <= 1 and abs(t6[2]['y'] - t6[3]['y']) <= 1 and abs(t6[4]['y'] - t6[5]['y']) <= 1
              and t6[2]['y'] >= t6[0]['b'] - 1 and t6[4]['y'] >= t6[2]['b'] - 1 and g6['sw'] <= g6['iw'] + 1, (g6, xs6))

        # 꾹 눌러 자리 바꾸기(드래그) 회귀 — 3분할 T자에서 위(경로) ↔ 아래 오른쪽(보험사) 자리 교환
        pg.evaluate("() => window.__talk.openMulti(3, ['route', 'cctv', 'life'])")
        pg.wait_for_timeout(600)
        pos = pg.evaluate("""() => { const ts = Array.from(document.querySelectorAll('#mmGrid .tr-mm-tile')); const c = e => { const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; };
          return { a: c(ts[0]), b: c(ts[2]), kinds: ts.map(t => t.getAttribute('data-kind')) }; }""")
        pg.mouse.move(pos['a']['x'], pos['a']['y'])
        pg.mouse.down()
        pg.wait_for_timeout(560)
        pg.mouse.move(pos['b']['x'], pos['b']['y'], steps=6)
        pg.wait_for_timeout(260)
        pg.mouse.up()
        pg.wait_for_timeout(650)
        swp = pg.evaluate("""() => { const ts = Array.from(document.querySelectorAll('#mmGrid .tr-mm-tile')); const r = e => { const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) }; };
          return { swapped: window.__talkMmSwapped || 0, layout: window.__talk.mm.layout.slice(), dom: ts.map(t => t.getAttribute('data-kind')), rects: ts.map(r), drag: window.__talkMmDrag === true }; }""")
        check('v813c-M9 회귀: 꾹 눌러 자리 바꾸기(드래그) — 위 경로 ↔ 아래 보험사 자리 교환(layout·DOM 모두 스왑 · T자 슬롯은 그대로: 첫 칸이 위 가로 100%)',
              swp['swapped'] >= 1 and swp['layout'] == ['life', 'cctv', 'route'] and swp['dom'] == ['life', 'cctv', 'route']
              and swp['rects'][0]['w'] > swp['rects'][1]['w'] * 1.8 and abs(swp['rects'][1]['y'] - swp['rects'][2]['y']) <= 1 and swp['rects'][1]['y'] >= swp['rects'][0]['y'] + swp['rects'][0]['h'] - 1, swp)

        # 확대(⤢) 회귀 — CCTV 타일 ⤢ → 도로 CCTV 화면으로 확대 열림, 닫기 버튼 → 홈
        pg.evaluate("() => window.__talk.openMulti(3, ['route', 'cctv', 'life'])")
        pg.wait_for_timeout(500)
        pg.evaluate("() => { const b = document.querySelector('#mmGrid .tr-mm-tile[data-kind=\"route\"] .tr-mm-full'); if (b) b.click(); }")
        pg.wait_for_timeout(700)
        ex = pg.evaluate("() => ({ exp: window.__talkMmExpand || null, view: document.querySelector('#talkRoot').getAttribute('data-view') })")
        pg.evaluate("() => window.__talk.openView('multi')")
        pg.wait_for_timeout(400)
        pg.evaluate("() => { const b = document.querySelector('#mmGrid .tr-mm-tile[data-kind=\"cctv\"] .tr-mm-full'); if (b) b.click(); }")
        pg.wait_for_timeout(800)
        ex2 = pg.evaluate("() => ({ exp: window.__talkMmExpand || null, view: document.querySelector('#talkRoot').getAttribute('data-view') })")
        check('v813c-M10 회귀: 칸 [⤢ 크게 보기] — 경로 타일 → 경로 지도 확대 · CCTV 타일 → 도로 CCTV 확대 열림',
              ex['exp'] == 'route' and ex['view'] == 'route' and ex2['exp'] == 'cctv' and ex2['view'] == 'cctv', (ex, ex2))
        # 닫기 버튼(#mmHomeBtn) → 홈
        pg.evaluate("() => window.__talk.openMulti(3, ['route', 'cctv', 'life'])")
        pg.wait_for_timeout(500)
        pg.evaluate("() => document.querySelector('#mmHomeBtn').click()")
        pg.wait_for_timeout(400)
        cl = pg.evaluate("() => document.querySelector('#talkRoot').getAttribute('data-view')")
        check('v813c-M11 회귀: 멀티 모니터 [닫기] → 홈 복귀', cl == 'home', cl)
        # + 분할 → 4칸 2×2
        pg.evaluate("() => window.__talk.openMulti(3, ['route', 'cctv', 'life'])")
        pg.wait_for_timeout(500)
        pg.evaluate("() => document.querySelector('#mmAddPane').click()")
        pg.wait_for_timeout(500)
        gadd = pg.evaluate(GEOM_JS)
        check('v813c-M12 회귀: [+ 분할] → 4칸(2×2)로 늘고 data-n=4 · 가로 넘침 0',
              gadd['n'] == '4' and len(gadd['tiles']) == 4 and abs(gadd['tiles'][0]['y'] - gadd['tiles'][1]['y']) <= 1 and gadd['sw'] <= gadd['iw'] + 1, gadd)

        # ══════ ② 채팅창 투명 모드 [투명] ══════
        pg.evaluate("() => window.__talk.openPfCard('set:move')")
        pg.wait_for_timeout(700)
        off0 = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height), w: Math.round(b.width), l: Math.round(b.left), r: Math.round(b.right) }; };
          const root = q('#talkRoot'), app = q('#appPane'), chat = q('#chatPane'), btn = q('#chatTransBtn'); const a = r(app), rt = r(root);
          return { attr: root.getAttribute('data-chat-trans'), cls: root.className.indexOf('tr-chat-trans') >= 0, ls: localStorage.getItem('rk_chat_trans_v1'),
            btn: btn ? { txt: btn.textContent.trim(), pressed: btn.getAttribute('aria-pressed'), on: btn.classList.contains('is-on'), ...r(btn) } : null,
            appRatio: Math.round(a.h / rt.h * 100) / 100, chatPos: getComputedStyle(chat).position, headDisp: getComputedStyle(q('.tr-chat-head')).display }; }""")
        check('v813c-T0 채팅창 투명 모드 기본 OFF(일반 모드 그대로): [투명] 버튼(고정/자동/말림 줄 오른쪽 · 화면 안) · data-chat-trans=0 · aria-pressed=false · localStorage 미설정 · 위 화면 기본 높이(37%)',
              off0['attr'] == '0' and off0['cls'] is False and off0['ls'] in (None, '0') and off0['btn'] and off0['btn']['txt'] == '투명'
              and off0['btn']['pressed'] == 'false' and off0['btn']['on'] is False and off0['btn']['r'] <= 412 and off0['appRatio'] <= 0.6
              and off0['chatPos'] == 'relative' and off0['headDisp'] != 'none', off0)

        pg.click('#chatTransBtn')
        pg.wait_for_timeout(600)
        on1 = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height), w: Math.round(b.width), l: Math.round(b.left), r: Math.round(b.right) }; };
          const cs = e => e ? getComputedStyle(e) : null; const root = q('#talkRoot'), app = q('#appPane'), chat = q('#chatPane'), btn = q('#chatTransBtn');
          return { attr: root.getAttribute('data-chat-trans'), cls: root.classList.contains('tr-chat-trans'), ls: localStorage.getItem('rk_chat_trans_v1'),
            btn: { pressed: btn.getAttribute('aria-pressed'), on: btn.classList.contains('is-on'), ...r(btn) },
            root: r(root), app: r(app), chat: r(chat), chatPos: cs(chat).position, chatBg: cs(chat).backgroundColor, chatPE: cs(chat).pointerEvents,
            headDisp: cs(q('.tr-chat-head')).display, wxDisp: cs(q('#talkWx')).display, grabDisp: cs(q('#grabber')).display, marqDisp: cs(q('#menuMarquee')).display,
            gzOn: { bg: cs(q('.tr-gz.is-on')).backgroundColor, border: cs(q('.tr-gz.is-on')).borderColor, color: cs(q('.tr-gz.is-on')).color },
            gzOff: { bg: cs(q('.tr-gz:not(.is-on)')).backgroundColor, border: cs(q('.tr-gz:not(.is-on)')).borderColor, color: cs(q('.tr-gz:not(.is-on)')).color },
            gzbarBg: cs(q('#gzBar')).backgroundColor,
            tb: { bg: cs(q('#textInput')).backgroundColor, border: cs(q('#textInput')).borderColor, color: cs(q('#textInput')).color },
            ibtn: { bg: cs(q('#photoBtn')).backgroundColor, border: cs(q('#photoBtn')).borderColor, color: cs(q('#photoBtn')).color, lb: cs(q('.tr-ibtn-lb')).color },
            micBg: cs(q('#micBtn')).backgroundImage.slice(0, 70),
            cont: { bg: cs(q('#contBtn')).backgroundColor, border: cs(q('#contBtn')).borderColor, lb: cs(q('#contLabel')).color },
            keysnd: { bg: cs(q('#typeSndBtn')).backgroundColor, border: cs(q('#typeSndBtn')).borderColor, color: cs(q('#typeSndBtn')).color },
            bf: ['.tr-gz.is-on', '#chatTransBtn', '#textInput', '#photoBtn', '#micBtn', '#contBtn', '#gzBar', '#inputBar', '#chatPane'].map(s => { const c = cs(q(s)); return (c.backdropFilter || c.webkitBackdropFilter || 'none'); }),
            ibar: r(q('#inputBar')), gzbar: r(q('#gzBar')), sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        ok_on = (on1['attr'] == '1' and on1['cls'] is True and on1['ls'] == '1' and on1['btn']['pressed'] == 'true' and on1['btn']['on'] is True
                 and on1['app']['h'] >= on1['root']['h'] - 2 and on1['app']['b'] >= on1['root']['b'] - 1 and on1['app']['w'] >= 400
                 and on1['chatPos'] == 'absolute' and on1['chat']['t'] <= 1 and on1['chat']['b'] >= on1['root']['b'] - 2 and on1['chatBg'] == 'rgba(0, 0, 0, 0)'
                 and on1['headDisp'] == 'none' and on1['wxDisp'] == 'none' and on1['grabDisp'] == 'none' and on1['marqDisp'] == 'none')
        check('v813c-T1 [투명] 1터치 → 투명 모드 ON: data-chat-trans=1 · 저장 1 · aria-pressed · 뒤 화면(.tr-app)이 폰 세로 끝까지 100% · 채팅 영역은 투명 풀 오버레이(absolute · bg transparent) · 머리줄/날씨/손잡이/메뉴띠 숨김',
              ok_on, {k: on1[k] for k in ['attr','cls','ls','btn','root','app','chat','chatPos','chatBg','headDisp','wxDisp','grabDisp','marqDisp']})
        ok_glass = (on1['gzOn']['bg'] == 'rgba(56, 189, 248, 0.55)' and 'rgba(255, 255, 255' in on1['gzOn']['border'] and on1['gzOn']['color'] == 'rgb(255, 255, 255)'
                    and on1['gzOff']['bg'] == 'rgba(14, 36, 68, 0.32)' and on1['gzOff']['border'] == 'rgba(255, 255, 255, 0.42)' and on1['gzOff']['color'] == 'rgb(248, 252, 255)'
                    and on1['gzbarBg'] == 'rgba(0, 0, 0, 0)'
                    and on1['tb']['bg'] == 'rgba(14, 36, 68, 0.34)' and on1['tb']['border'] == 'rgba(255, 255, 255, 0.42)' and on1['tb']['color'] == 'rgb(255, 255, 255)'
                    and on1['ibtn']['bg'] == 'rgba(14, 36, 68, 0.32)' and on1['ibtn']['border'] == 'rgba(255, 255, 255, 0.42)' and on1['ibtn']['color'] == 'rgb(255, 255, 255)' and on1['ibtn']['lb'] == 'rgb(255, 255, 255)'
                    and 'rgba(14, 165, 233' in on1['micBg']
                    and on1['cont']['bg'] == 'rgba(14, 36, 68, 0.32)' and on1['cont']['border'] == 'rgba(255, 255, 255, 0.42)' and on1['cont']['lb'] == 'rgb(255, 255, 255)'
                    and all(b == 'none' for b in on1['bf']) and on1['sw'] <= on1['iw'] + 1
                    and on1['ibar']['b'] <= 900 and on1['gzbar']['r'] <= 412 and on1['btn']['r'] <= 412)
        check('v813c-T2 (v814 steering 반영) 투명 ON 유리 톤: [고정/자동/말림]·입력 텍스트 박스·바닥 3버튼 전부 밝은 유리 rgba(14,36,68,.32~.34) + rgba(255,255,255,.42) 테두리 + 흰 글씨 · backdrop-filter blur 0(발열 0) · 화면 안',
              ok_glass, {k: on1[k] for k in ['gzOn','gzOff','gzbarBg','tb','ibtn','micBg','cont','keysnd','bf','ibar','gzbar']})

        # 말풍선 — 위 화면 위에 반투명 유리로
        pg.evaluate("() => { const T = window.__talk; T.addBubble('user', '순산터널 CCTV 지금 상황 어때?'); T.addBubble('ai', '네! 순산터널 CCTV를 위 화면에 띄웠어요. 차량 흐름이 원활해요.'); }")
        pg.wait_for_timeout(400)
        bub = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height), w: Math.round(b.width), l: Math.round(b.left), r: Math.round(b.right) }; };
          const cs = e => e ? getComputedStyle(e) : null; const ubs = Array.from(document.querySelectorAll('#bubbles .tr-msg.user .tr-bub')); const abs = Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub'));
          const ub = ubs[ubs.length - 1], ab = abs[abs.length - 1];
          return { ub: { bg: cs(ub).backgroundColor, color: cs(ub).color, border: cs(ub).borderColor, ts: cs(ub).textShadow, pe: cs(ub).pointerEvents, ...r(ub), txt: ub.textContent.slice(0, 30) },
            ab: { bg: cs(ab).backgroundColor, color: cs(ab).color, border: cs(ab).borderColor, ts: cs(ab).textShadow, pe: cs(ab).pointerEvents, ...r(ab), txt: ab.textContent.slice(0, 30) },
            bubblesPE: cs(q('#bubbles')).pointerEvents, chatPE: cs(q('#chatPane')).pointerEvents, ibarPE: cs(q('#inputBar')).pointerEvents, gzPE: cs(q('#gzBar')).pointerEvents, gzTop: Math.round(q('#gzBar').getBoundingClientRect().top),
            bubblesBg: cs(q('#bubbles')).backgroundColor, bf: cs(ub).backdropFilter || cs(ub).webkitBackdropFilter || 'none' }; }""")
        ok_bub = (bub['ub']['bg'] == 'rgba(14, 36, 68, 0.32)' and bub['ub']['color'] == 'rgb(255, 255, 255)' and 'rgba(0, 6, 18' in bub['ub']['ts'] and 'rgba(255, 255, 255, 0.42' in bub['ub']['border']
                  and bub['ab']['bg'] == 'rgba(14, 36, 68, 0.32)' and bub['ab']['color'] == 'rgb(255, 255, 255)' and 'rgba(0, 6, 18' in bub['ab']['ts']
                  and bub['ub']['pe'] == 'auto' and bub['ab']['pe'] == 'auto' and bub['bubblesPE'] == 'none' and bub['chatPE'] == 'none'
                  and bub['ibarPE'] == 'auto' and bub['gzPE'] == 'auto' and bub['bubblesBg'] == 'rgba(0, 0, 0, 0)' and bub['bf'] == 'none'
                  and bub['ub']['b'] <= bub['gzTop'] + 1 and bub['ab']['b'] <= bub['gzTop'] + 1)
        check('v813c-T3 (v814 steering 반영) 투명 ON 말풍선: 내/레키 말풍선 모두 밝은 유리 rgba(14,36,68,.32) + rgba(255,255,255,.42) 테두리 + 흰 글씨 text-shadow · 말풍선은 [고정/자동/말림] 줄 위에 · 빈 채팅 배경은 터치 통과(pointer-events none) · blur 0',
              ok_bub, bub)

        # 터치 통과 — 빈 채팅 배경(위 경로 타일 가운데)은 뒤 화면이 잡히고, 입력칸·버튼은 앞 오버레이가 잡힌다
        hit = pg.evaluate("""() => { const r = e => { const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right) }; };
          const ts = Array.from(document.querySelectorAll('#mmGrid .tr-mm-tile')); const t0 = ts[0]; const r0 = t0.getBoundingClientRect();
          const x = Math.round(r0.left + r0.width / 2), y = Math.round(r0.top + r0.height * 0.45);
          const el = document.elementFromPoint(x, y); const ib = document.querySelector('#inputBar').getBoundingClientRect(); const gz = document.querySelector('#gzBar').getBoundingClientRect();
          const eIn = document.elementFromPoint(Math.round(ib.left + 100), Math.round(ib.top + 22)); const eGz = document.elementFromPoint(Math.round(gz.left + 60), Math.round(gz.top + 15));
          return { x, y, hitTag: el ? el.tagName : '', hitCls: el ? String(el.className).slice(0, 40) : '', hitInApp: !!(el && el.closest && el.closest('#appPane')), hitInChat: !!(el && el.closest && el.closest('#chatPane')),
            inInput: !!(eIn && eIn.closest && eIn.closest('#inputBar')), inGz: !!(eGz && eGz.closest && eGz.closest('#gzBar')), gzR: r(document.querySelector('#gzBar')), ibR: r(document.querySelector('#inputBar')) }; }""")
        check('v813c-T4 「화면 위에 화면」 터치: 빈 채팅 배경(위 경로 타일 위)은 뒤 화면(#appPane)이 터치를 받고 · 입력칸·[고정/자동/말림]은 앞 유리 오버레이가 받는다',
              hit['hitInApp'] is True and hit['hitInChat'] is False and hit['inInput'] is True and hit['inGz'] is True, hit)

        pg.screenshot(path=SHOT4)
        check('v813c 캡처 04 저장: 04_채팅창투명모드_ON_T자멀티모니터_412x900.png', os.path.getsize(SHOT4) > 15000, os.path.getsize(SHOT4))

        # 투명 상태에서 입력(타이핑 → 전송)·음성·카메라 100% 작동
        pg.click('#textInput')
        pg.wait_for_timeout(150)
        pg.keyboard.type('테스트 입력 확인')
        pg.wait_for_timeout(150)
        tv0 = pg.evaluate("() => ({ v: document.querySelector('#textInput').value, focused: document.activeElement && document.activeElement.id })")
        pg.press('#textInput', 'Enter')
        pg.wait_for_timeout(800)
        tv1 = pg.evaluate("""() => { const us = Array.from(document.querySelectorAll('#bubbles .tr-msg.user .tr-bub')); const last = us[us.length - 1]; return { v: document.querySelector('#textInput').value, last: last ? last.textContent.slice(0, 30) : '', n: us.length }; }""")
        check('v813c-T5 투명 ON에서도 타이핑·전송 정상: 입력칸에 글씨가 써지고 Enter 로 보내면 내 말풍선이 올라간다',
              tv0['v'] == '테스트 입력 확인' and tv0['focused'] == 'textInput' and tv1['last'].find('테스트 입력 확인') >= 0 and tv1['n'] >= 2, (tv0, tv1))

        pg.click('#micBtn')
        pg.wait_for_timeout(700)
        m0 = pg.evaluate("() => ({ rec: window.__talk.state.rec === true, pressed: document.querySelector('#micBtn').getAttribute('aria-pressed'), cls: document.querySelector('#micBtn').className })")
        pg.evaluate("() => { try { window.__talk.stopRec('cancel'); } catch (e) {} }")
        pg.wait_for_timeout(400)
        m1 = pg.evaluate("() => ({ rec: window.__talk.state.rec === true })")
        check('v813c-T6 투명 ON에서도 [톡으로 말하기] 정상: 누르면 녹음 시작(state.rec true) → 중지되면 꺼짐',
              m0['rec'] is True and m1['rec'] is False, (m0, m1))

        pg.click('#photoBtn')
        pg.wait_for_timeout(1000)
        c0 = pg.evaluate("() => { const c = document.querySelector('#ctCam'); return { hidden: c.hidden, disp: getComputedStyle(c).display, mode: c.getAttribute('data-mode') }; }")
        pg.evaluate("() => { const b = document.querySelector('#ctCamBack'); if (b) b.click(); }")
        pg.wait_for_timeout(500)
        c1 = pg.evaluate("() => { const c = document.querySelector('#ctCam'); return { hidden: c.hidden, disp: getComputedStyle(c).display }; }")
        check('v813c-T7 투명 ON에서도 [만능 카메라] 정상: 누르면 카메라 오버레이(#ctCam) 열림 → 돌아가기로 닫힘',
              c0['hidden'] is False and c0['disp'] != 'none' and c0['mode'] == 'full' and (c1['hidden'] is True or c1['disp'] == 'none'), (c0, c1))

        # 투명 모드에서 키보드 올라옴(kb-open) — 필름 바로 접지 않고 100% 뒤 화면 유지
        kb_sim(pg, True, 470)
        kbT = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height) }; };
          const root = q('#talkRoot'); const cs = getComputedStyle(q('#appPane'));
          return { kb: root.classList.contains('kb-open'), film: root.classList.contains('kb-film'), appDisp: cs.display, app: r(q('#appPane')), chat: r(q('#chatPane')), ibar: r(q('#inputBar')), rootH: r(root).h, sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v813c-T8 투명 ON + 키보드 올라옴: 필름 바로 접지 않고 뒤 화면 100% 유지(kb-open · kb-film 아님 · app 표시) · 입력칸은 키보드 위 470px 안',
              kbT['kb'] is True and kbT['film'] is False and kbT['appDisp'] != 'none' and kbT['app']['h'] >= kbT['rootH'] - 14
              and kbT['ibar']['b'] <= 470 + 2 and kbT['sw'] <= kbT['iw'] + 1, kbT)
        kb_off(pg)
        pg.wait_for_timeout(300)

        # [투명] 다시 누름 → OFF (일반 모드 복귀 회귀 0)
        pg.evaluate("() => { try { window.__talk.hudHide(); } catch (e) {} }")
        pg.click('#chatTransBtn')
        pg.wait_for_timeout(600)
        off1 = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height) }; };
          const cs = e => getComputedStyle(e); const root = q('#talkRoot'); const a = r(q('#appPane')), rt = r(root); const ub = Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop();
          return { attr: root.getAttribute('data-chat-trans'), cls: root.classList.contains('tr-chat-trans'), ls: localStorage.getItem('rk_chat_trans_v1'), btnPressed: q('#chatTransBtn').getAttribute('aria-pressed'),
            appRatio: Math.round(a.h / rt.h * 100) / 100, chatPos: cs(q('#chatPane')).position, headDisp: cs(q('.tr-chat-head')).display,
            gzBg: cs(q('.tr-gz.is-on')).backgroundColor, tbBg: cs(q('#textInput')).backgroundColor, ibtnBg: cs(q('#photoBtn')).backgroundColor, aiBg: ub ? cs(ub).backgroundColor : '', view: root.getAttribute('data-view'),
            sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v813c-T9 [투명] 다시 누름 → OFF(일반 모드 복귀 회귀 0): data-chat-trans=0 · 저장 0 · 위 화면 기본 높이(≤60%) · 머리줄 복귀 · 흰 입력칸·흰 말풍선·밝은 [고정/자동/말림] · 멀티 화면 유지',
              off1['attr'] == '0' and off1['cls'] is False and off1['ls'] == '0' and off1['btnPressed'] == 'false'
              and off1['appRatio'] <= 0.6 and off1['chatPos'] == 'relative' and off1['headDisp'] != 'none'
              and off1['tbBg'] == 'rgb(255, 255, 255)' and off1['gzBg'] != 'rgba(56, 189, 248, 0.6)' and off1['ibtnBg'] != 'rgba(8, 20, 40, 0.46)'
              and off1['aiBg'] != 'rgba(8, 20, 40, 0.48)' and off1['view'] == 'multi' and off1['sw'] <= off1['iw'] + 1, off1)

        # 저장(localStorage) 유지 — 새로고침해도 ON 복원 → 다시 OFF 저장
        pg.evaluate("() => window.__talk.applyChatTrans(true, true)")
        pg.wait_for_timeout(200)
        goto(pg)
        pg.wait_for_timeout(2400)
        per = pg.evaluate("""() => { const root = document.querySelector('#talkRoot'); const r = e => { const b = e.getBoundingClientRect(); return { h: Math.round(b.height), b: Math.round(b.bottom) }; };
          return { attr: root.getAttribute('data-chat-trans'), ls: localStorage.getItem('rk_chat_trans_v1'), pressed: document.querySelector('#chatTransBtn').getAttribute('aria-pressed'), app: r(document.querySelector('#appPane')), root: r(root), chatPos: getComputedStyle(document.querySelector('#chatPane')).position }; }""")
        check('v813c-T10 localStorage 저장 유지: 새로고침 후에도 투명 모드 ON 복원(data-chat-trans=1 · aria-pressed true · 위 화면 100%)',
              per['attr'] == '1' and per['ls'] == '1' and per['pressed'] == 'true' and per['app']['h'] >= per['root']['h'] - 2 and per['chatPos'] == 'absolute', per)
        pg.evaluate("() => window.__talk.applyChatTrans(false, true)")
        pg.wait_for_timeout(200)
        goto(pg)
        pg.wait_for_timeout(2200)
        per2 = pg.evaluate("() => ({ attr: document.querySelector('#talkRoot').getAttribute('data-chat-trans'), ls: localStorage.getItem('rk_chat_trans_v1') })")
        check('v813c-T11 localStorage 저장 유지: OFF 저장 후 새로고침 → 일반 모드(data-chat-trans=0)', per2['attr'] == '0' and per2['ls'] == '0', per2)

        o412 = pg.evaluate("() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth })")
        check('v813c-A9 412×900 가로 넘침 0', o412['sw'] <= o412['iw'] + 1, o412)
        ctx.close()

        # ══════════════════════ B. 412×900 — v813b 소소 마감(HUD 유튜브 영상 하단 · 노래방 짧은 결과) ══════════════════════
        ctxB = new_ctx(br, 412, 900)
        pg = ctxB.new_page()
        pg.on('pageerror', lambda e: errs.append('B412:' + str(e)[:240]))
        goto(pg)
        pg.wait_for_timeout(2400)
        pg.evaluate("() => window.__talk.openView('youtube', { raw: '' })")
        pg.wait_for_timeout(450)
        pg.evaluate("""() => { var bs = document.querySelectorAll('#ytEmptyChips .tr-yt-chip'); for (var i = 0; i < bs.length; i++) if (bs[i].textContent.trim() === '트로트') { bs[i].click(); return true; } return false; }""")
        ok_yt = wait_for(pg, "() => { var f = document.querySelector('#ytFrame'); return !!(f && f.getAttribute('data-vid') && document.querySelectorAll('#ytList .tr-yt-item').length >= 12); }", 8000)
        pg.wait_for_timeout(500)
        pg.click('#textInput')
        pg.fill('#textInput', '유튜브로 이선희 소녀의 기도 틀어줘')
        pg.wait_for_timeout(420)
        hudY = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => e.getBoundingClientRect(); const h = q('#hudSub'), yw = q('#ytPlayerWrap'), v = q('#appViews'), list = q('#ytList'); const hr = r(h), ywr = r(yw), vr = r(v), lr = r(list); const cs = getComputedStyle(h);
          return { hidden: h.hidden, on: h.classList.contains('on'), phase: h.getAttribute('data-phase'), u: q('#hudUTx').textContent, hTop: Math.round(hr.top), hBottom: Math.round(hr.bottom), hH: Math.round(hr.height),
            wrapTop: Math.round(ywr.top), wrapBottom: Math.round(ywr.bottom), listTop: Math.round(lr.top), viewsBottom: Math.round(vr.bottom), pe: cs.pointerEvents, bf: cs.backdropFilter || cs.webkitBackdropFilter || 'none' }; }""")
        check('v813c-HUD1 (v813b 마감) HUD 자막이 유튜브 «하단 썸네일 줄»이 아니라 «영상 하단 가장자리»에 깔끔히 얹힘: 자막 하단 ≈ 영상 하단 − 6px · 자막 상단 ≥ 영상 상단 · 썸네일 목록 침범 0(자막 하단 < 목록 상단)',
              ok_yt is True and hudY['on'] is True and hudY['phase'] == 'user' and 0 <= hudY['wrapBottom'] - hudY['hBottom'] - 6 <= 8
              and hudY['hTop'] >= hudY['wrapTop'] and hudY['hBottom'] < hudY['listTop'] and hudY['pe'] == 'none' and hudY['bf'] == 'none', hudY)
        pg.screenshot(path=SHOT7)
        check('v813c 캡처 07 저장: 07_HUD_자막_유튜브영상하단가장자리_412x900.png', os.path.getsize(SHOT7) > 15000, os.path.getsize(SHOT7))
        pg.evaluate("() => { try { document.querySelector('#textInput').blur(); window.__talk.hudHide(); } catch (e) {} }")
        pg.wait_for_timeout(300)

        # 유튜브가 아닌 화면(경로 지도)은 기존처럼 화면 하단 가장자리 기준
        pg.evaluate("() => window.__talk.openView('route', { raw: '' })")
        pg.wait_for_timeout(600)
        pg.click('#textInput')
        pg.fill('#textInput', '경로 지도 크게')
        pg.wait_for_timeout(420)
        hudR = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => e.getBoundingClientRect(); const h = q('#hudSub'), v = q('#appViews'); const hr = r(h), vr = r(v); const cs = getComputedStyle(h);
          return { on: h.classList.contains('on'), hTop: Math.round(hr.top), hBottom: Math.round(hr.bottom), viewsBottom: Math.round(vr.bottom), phase: h.getAttribute('data-phase') }; }""")
        check('v813c-HUD2 유튜브 외 화면(경로 지도) HUD: 기존처럼 화면 하단 가장자리(뷰 하단 − 6px) 위 — 회귀 0',
              hudR['on'] is True and hudR['phase'] == 'user' and -8 <= hudR['hBottom'] - hudR['viewsBottom'] <= 4, hudR)
        pg.evaluate("() => { try { document.querySelector('#textInput').blur(); window.__talk.hudHide(); } catch (e) {} }")
        pg.wait_for_timeout(250)

        # 노래방 검색 결과 4개 — 하단 톡방 비침 0 (깔끔한 연하늘 단색 배경)
        pg.evaluate("() => window.__talk.openTalkBundle('karaoke')")
        ok_k = wait_for(pg, "() => { var r = document.querySelector('#rkyo'); return !!(r && !r.hidden && r.classList.contains('rkk-on')); }", 14000)
        pg.wait_for_timeout(1300)
        pg.focus('#rkk-song-q')
        pg.wait_for_timeout(300)
        pg.fill('#rkk-song-q', '회상')
        pg.press('#rkk-song-q', 'Enter')
        ok_s = wait_for(pg, "() => { const S = window.rkYt622 && window.rkYt622.S; return !!(S && S.karaokePlaying && S.items && S.items.length === 4); }", 9000)
        pg.wait_for_timeout(500)
        # 다시 검색칸 포커스(rkk-kb) + 키보드(시각 뷰포트 470) 상태
        pg.focus('#rkk-song-q')
        pg.wait_for_timeout(320)
        pg.evaluate("""() => { try { Object.defineProperty(window.visualViewport, 'height', { configurable: true, get: function () { return 470; } }); } catch (e) {}
          try { window.rkYtVvFit && window.rkYtVvFit(); } catch (e1) {} }""")
        pg.wait_for_timeout(420)
        kk = pg.evaluate("""() => { const q = s => document.querySelector(s); const rk = q('#rkyo'); const cs = getComputedStyle(rk); const r = rk.getBoundingClientRect(); const cards = document.querySelectorAll('#rkyo-body .rkyo-card').length;
          const body = q('#rkyo-body'); const bcs = getComputedStyle(body); const af = getComputedStyle(rk, '::after');
          return { kb: rk.classList.contains('rkk-kb'), cards, afterContent: af.content, afterBg: af.backgroundColor, afterPos: af.position, afterTop: af.top, afterH: af.height, afterW: af.width, afterPE: af.pointerEvents,
            h: Math.round(r.height), w: Math.round(r.width), bodyBg: bcs.backgroundImage.slice(0, 80), bodyBottom: Math.round(body.getBoundingClientRect().bottom) }; }""")
        check('v813c-K1 (v813b 마감) 노래방 검색 결과 4개(rkk-kb · 키보드 470px): #rkyo 바로 아래를 결과 배경과 같은 깔끔한 연하늘 단색(#eef8ff) 덮개(::after · top 100% · 100vh)로 덮어 톡방 비침 0 · 터치 방해 0',
              ok_k is True and ok_s is True and kk['kb'] is True and kk['cards'] == 4 and kk['afterContent'] not in ('none', 'normal', '') and kk['afterBg'] == 'rgb(238, 248, 255)'
              and kk['afterPos'] == 'absolute' and abs(pxf(kk['afterTop']) - kk['h']) <= 2 and pxf(kk['afterH']) >= 400 and pxf(kk['afterW']) >= 400 and kk['afterPE'] == 'none'
              and 460 <= kk['h'] <= 474 and kk['bodyBottom'] <= 474, kk)
        pg.screenshot(path=SHOT5)
        check('v813c 캡처 05 저장: 05_노래방_검색4개_하단배경정리_412x900.png', os.path.getsize(SHOT5) > 15000, os.path.getsize(SHOT5))
        # 포커스 해제(검색 결과 닫힘) → 덮개 사라짐
        pg.evaluate("() => { try { document.querySelector('#rkk-song-q').blur(); } catch (e) {} try { delete window.visualViewport.height; } catch (e1) {} try { window.rkYtVvFit && window.rkYtVvFit(); } catch (e2) {} }")
        pg.wait_for_timeout(500)
        kk2 = pg.evaluate("() => { const rk = document.querySelector('#rkyo'); const af = getComputedStyle(rk, '::after'); return { kb: rk.classList.contains('rkk-kb'), afterContent: af.content, h: Math.round(rk.getBoundingClientRect().height) }; }")
        check('v813c-K2 검색 결과 닫힘(rkk-kb 해제) → 덮개(::after) 사라짐 · #rkyo 전체 화면 정상',
              kk2['kb'] is False and kk2['afterContent'] in ('none', 'normal', '') and kk2['h'] >= 880, kk2)
        ctxB.close()

        # ══════════════════════ C. 360×780 — T자 · 투명 모드 · 캐러셀 1줄 ══════════════════════
        ctx3 = new_ctx(br, 360, 780)
        pg = ctx3.new_page()
        pg.on('pageerror', lambda e: errs.append('C360:' + str(e)[:240]))
        goto(pg)
        pg.wait_for_timeout(2400)
        hm3 = pg.evaluate("""() => { const T = window.__talk; const out = {};
          T.PF_DECK_ORDER.forEach(function(k, i){ if (k.indexOf('set:') !== 0) return; T.setPfIdx(i); const card = document.querySelector('#pfDeck .tr-pf-card.is-c'); const sp = card ? card.querySelector('.tr-pf-lb span') : null; if (!sp) { out[k] = null; return; }
            out[k] = { txt: sp.textContent, sw: sp.scrollWidth, cw: sp.clientWidth }; });
          T.setPfIdx(T.PF_DECK_ORDER.indexOf('ai'));
          const hint = document.querySelector('.tr-pf-hint'); return { sets: out, hint: hint ? { txt: hint.textContent, sw: hint.scrollWidth, cw: hint.clientWidth, r: Math.round(hint.getBoundingClientRect().right) } : null, sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v813c-C0 360×780 캐러셀: 세트 카드 설명 4종·힌트 «좌우 스와이프 · 가운데 톡» 1줄 완전(말줄임표 0 · 화면 안) · 가로 넘침 0',
              all(hm3['sets'].get(k) and hm3['sets'][k]['sw'] <= hm3['sets'][k]['cw'] + 1 for k in ['set:dispatch', 'set:docs', 'set:move', 'set:rest'])
              and hm3['hint'] and hm3['hint']['txt'] == '좌우 스와이프 · 가운데 톡' and hm3['hint']['sw'] <= hm3['hint']['cw'] + 1 and hm3['hint']['r'] <= 360 and hm3['sw'] <= hm3['iw'] + 1, hm3)

        pg.evaluate("() => window.__talk.openPfCard('set:move')")
        pg.wait_for_timeout(900)
        g3c = pg.evaluate(GEOM_JS)
        t3c = g3c['tiles']; gr3c = g3c['grid']
        check('v813c-C1 360×780 멀티 3분할 T자: 위 1칸 100%×52% + 아래 2칸 50:50×48% · 타일 폭 ≥ 45% · 가로 넘침 0',
              g3c['n'] == '3' and len(t3c) == 3 and t3c[0]['w'] >= gr3c['w'] - 10 and t3c[0]['w'] > t3c[1]['w'] * 1.8
              and 0.47 <= t3c[0]['h'] / gr3c['h'] <= 0.55 and abs(t3c[1]['w'] - t3c[2]['w']) <= 2 and t3c[1]['w'] >= gr3c['w'] * 0.45
              and t3c[1]['r'] <= t3c[2]['x'] + 1 and abs(t3c[1]['y'] - t3c[2]['y']) <= 1 and t3c[1]['y'] >= t3c[0]['b'] - 1
              and t3c[2]['r'] <= 360 and g3c['sw'] <= g3c['iw'] + 1, g3c)

        pg.click('#chatTransBtn')
        pg.wait_for_timeout(600)
        pg.evaluate("() => { const T = window.__talk; T.addBubble('user', '순산터널 CCTV 지금 상황 어때?'); T.addBubble('ai', '네! 순산터널 CCTV를 위 화면에 띄웠어요.'); }")
        pg.wait_for_timeout(400)
        tc = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), h: Math.round(b.height), w: Math.round(b.width) }; };
          const root = q('#talkRoot'), app = q('#appPane'), chat = q('#chatPane'); const cs = e => getComputedStyle(e);
          const btns = ['#photoBtn', '#micBtn', '#contBtn', '#chatTransBtn', '#typeSndBtn'].map(s => ({ s, ...r(q(s)) }));
          const tiles = Array.from(document.querySelectorAll('#mmGrid .tr-mm-tile')).map(t => r(t));
          return { attr: root.getAttribute('data-chat-trans'), app: r(app), root: r(root), chat: r(chat), chatPos: cs(chat).position, btnMaxR: Math.max.apply(null, btns.map(b => b.r)), btns,
            ibar: r(q('#inputBar')), gzbar: r(q('#gzBar')), tileRight: Math.max.apply(null, tiles.map(t => t.r)), sw: document.documentElement.scrollWidth, iw: innerWidth, tbBg: cs(q('#textInput')).backgroundColor, gzBg: cs(q('.tr-gz')).backgroundColor }; }""")
        check('v813c-C2 360×780 투명 모드 ON: 뒤 화면 100%(780) · 오버레이 유리 톤 유지 · [투명] 포함 하단 버튼·입력칸 모두 화면 안(r ≤ 360) · 타일 가로 넘침 0',
              tc['attr'] == '1' and tc['app']['h'] >= tc['root']['h'] - 2 and tc['chatPos'] == 'absolute' and tc['btnMaxR'] <= 360 and tc['ibar']['r'] <= 360
              and tc['gzbar']['r'] <= 360 and tc['tileRight'] <= 360 and tc['sw'] <= tc['iw'] + 1 and tc['tbBg'] == 'rgba(14, 36, 68, 0.34)' and tc['gzBg'] == 'rgba(14, 36, 68, 0.32)', tc)
        pg.screenshot(path=SHOT6)
        check('v813c 캡처 06 저장: 06_360_채팅창투명모드_ON_T자멀티모니터_360x780.png', os.path.getsize(SHOT6) > 15000, os.path.getsize(SHOT6))
        ctx3.close()

        check('v813c-9 pageerror 0 (전체 시나리오)', len(errs) == 0, errs[:6])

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
            files = ['talk.html', 'assets/talk-mode.css', 'assets/talk-mode.js', 'sw.js',
                     'assets/rk-kara-v796.css', 'assets/rk-kara-v796.js', 'assets/rk-karaoke-v730.css', 'assets/rk-karaoke-v730.js',
                     'assets/yt-official-v622.js', 'assets/rk-cctv-v812.js', 'assets/rk-cctv-v813.css', 'assets/rk-cctv-v813.js',
                     'assets/rk-shorts-v736.js', 'assets/boot/h/cctv-sheet.html', 'index.html']
            hres = {}
            for fp in files:
                try:
                    hres[fp] = (sha('https://rekka24h.kr/rekka-24h/' + fp) == sha_local(fp))
                except Exception as ex:
                    hres[fp] = 'err:' + str(ex)[:50]
            check('v813c-9b LIVE CDN sha256 100% 일치(로컬 = 실서버): talk.html · talk-mode.css/js · sw.js · 노래방 4종(yt-official·rk-karaoke·rk-kara-v796) · CCTV/숏폼 · index.html',
                  all(x is True for x in hres.values()), hres)

        print('FAILS(%d): %s' % (len(fails), fails), flush=True)
        br.close()
        if httpd:
            httpd.shutdown()

if __name__ == '__main__':
    main()
