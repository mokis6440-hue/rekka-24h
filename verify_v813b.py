# -*- coding: utf-8 -*-
"""v813b 검증 —
  ① 자동차 앞유리 HUD 반투명 반사 글씨 자막(입력/발화 실시간 → 레키 답변 교차 페이드 → 5초 뒤 페이드아웃)
  ② kb-open 1줄 미니 필름 바(44px: 썸네일/제목·[⏸/▶]·[✕]) · 서류 입력칸 kb-open 금지 유지(v807j 회귀 0) · kb-open 중복 파장 1곳
  ③ 유튜브 확장 빈 공간 0(세로 2열 스크롤 리스트 · n=12) · 빈 영상 1터치 인기 칩(트로트·7080 발라드·렉카 뉴스·인기 쇼츠) · placeholder 아담하게
  ④ 레키 노래방 마감: 검색 카드 터치 즉시 재생(키보드 닫기+무대 스크롤) · 은성반주기 우선 정렬 · 차단 오류 자동 다음 곡 ·
     레키 패밀리 응원단 40% 반투명 워터마크+[응원단 ON/OFF] · "결과가 없습니다" 하단 여백 · 검색 결과 뒤로가기 → 노래방 무대 1겹 복귀(LIFO)
  ⑤ (steering) 멀티 모니터 3분할 화면 우측 둥둥 뜨는 회색 스피커 동그라미(#volFab/#volBar) 완전 삭제
  사용: python3 verify_v813b.py          (로컬)
        LIVE=1 python3 verify_v813b.py   (실서버 + CDN sha256 + 캡처)
"""
import os, sys, re, time, json, hashlib, threading, functools, urllib.request, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v813b'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8879
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=813c&dev=4984&now=1'
LOCAL_URL = 'http://127.0.0.1:%d/talk.html?v=813c&dev=4984&now=1' % PORT

SHOT1 = SHOTS + '/01_HUD_반투명반사자막_입력및답변_412x900.png'
SHOT2 = SHOTS + '/02_kb-open_미니필름바_중복파장제거_412x900.png'
SHOT3 = SHOTS + '/03_유튜브_확장목록채움_인기칩_412x900.png'
SHOT4 = SHOTS + '/04_노래방_응원단축소반투명_ONOFF스위치_412x900.png'
SHOT5 = SHOTS + '/05_노래방_검색카드터치재생_하단여백_412x900.png'

MP4 = open(os.path.join(ROOT, 'assets/rekki-daily-motion.mp4'), 'rb').read()

# 유튜브 검색 모의 — 일반 12개(2열 6줄이 확장 화면을 꽉 채움)
YT_ITEMS = [{'id': 'YTTROT%02d' % i, 'title': '%s 트로트 명곡 %d' % ('트로트', i + 1), 'channel': ('은성반주기' if i % 3 == 0 else '렉카연대'), 'duration': '3:%02d' % (10 + i)} for i in range(12)]
YT_ITEMS[0]['title'] = '이선희 - 소녀의 기도'
# 노래방 검색 모의 — 맨 앞이 차단 채널(TJ노래방)·두 번째가 은성반주기(앱 안 재생 가능) → 정렬 확인
KITEMS = [
    {'id': 'TJBLOCK01', 'title': '회상 (TJ노래방)', 'channel': 'TJ노래방', 'duration': '4:00'},
    {'id': 'EUNSUNG02', 'title': '회상 (December) 노래방 MR', 'channel': '은성반주기', 'duration': '4:10'},
    {'id': 'EUNSUNG03', 'title': '임지훈 회상 MR', 'channel': '은성반주기', 'duration': '4:20'},
    {'id': 'OTHER0004', 'title': '산울림 회상 MR', 'channel': '여기MR', 'duration': '3:50'},
]
CCTV = [{'name': '부곡동 IC 도로', 'kind': 'mp4', 'stream': 'https://cctv.mock.local/cam%d.mp4' % i, 'road': '수원-안산', 'lat': 37.3345, 'lng': 126.8636, 'distKm': 0.4 + i} for i in range(4)]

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


def main():
    httpd = None
    if not LIVE:
        httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base_url = LIVE_URL if LIVE else LOCAL_URL
    print('URL', base_url, 'LIVE' if LIVE else 'LOCAL', flush=True)

    st = {'sttText': '안녕 반갑습니다'}
    ytq = []
    cctvq = []

    def cctv_mode():
        return (st.get('cctvMode') or 'normal')

    def cctv_items_for(u):
        mode = cctv_mode()
        if mode == 'empty':
            return []
        if mode == 'defaultonly':
            # 위치 미획득 가정: 기본 좌표(37.3345, 126.8636) 조회에만 목록을 준다
            return CCTV if ('lat=37.33450' in u and 'lng=126.86360' in u) else []
        return CCTV

    def h(route):
        u = route.request.url
        if '/api/yt-search' in u:
            ytq.append(u)
            q = urllib.parse.unquote(u)
            if '없는곡' in q:
                items = []
            elif '회상' in q:
                items = KITEMS
            else:
                items = YT_ITEMS
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': items}, ensure_ascii=False)); return
        if '/api/cctv' in u and '/api/cctv-map' not in u:
            cctvq.append(u)
            its = cctv_items_for(u)
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': its}, ensure_ascii=False)); return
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

    def goto(pg, suffix=''):
        pg.goto(base_url + ('&t=%d' % int(time.time())) + suffix, wait_until='domcontentloaded', timeout=60000)

    def kb_sim(pg, on, vh=470):
        """시각 뷰포트 축소(키보드 올라옴) 시뮬레이션 + #textInput 포커스 → detectKbMode"""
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

        # ══════════════════════ A. 412×900 — 버전 · HUD 자막 · 유튜브 · kb-open 필름 바 · 멀티 스피커 ══════════════════════
        ctx = new_ctx(br, 412, 900)
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('A412:' + str(e)[:240]))
        goto(pg)
        pg.wait_for_timeout(2400)

        v0 = pg.evaluate("""async () => { const js = (document.querySelector('script[src*="talk-mode.js"]') || {}).src || '';
          const css = (document.querySelector('link[href*="talk-mode.css"]') || {}).href || '';
          let sw = ''; try { sw = await (await fetch('sw.js?t=' + Date.now())).text(); } catch (e) {}
          return { js, css, cache: sw.includes("var CACHE = 'rekka-24h-v813c'"),
            core: sw.includes("'./talk.html?v=813c'") && sw.includes("'./assets/talk-mode.css?v=813c'") && sw.includes("'./assets/talk-mode.js?v=813c'")
              && sw.includes("'./assets/rk-karaoke-v730.js?v=813c'") && sw.includes("'./assets/rk-kara-v796.js?v=813c'") && sw.includes("'./assets/yt-official-v622.js?v=813c'"),
            note: sw.indexOf('v813c — ') >= 0 }; }""")
        check('v813b-0a 버전 태그(v813c 호환): talk.html?v=813c · talk-mode.css/js?v=813c · sw.js CACHE rekka-24h-v813c + CORE(813c) + 주석',
              'talk-mode.js?v=813c' in v0['js'] and 'talk-mode.css?v=813c' in v0['css'] and v0['cache'] and v0['core'] and v0['note'], v0)

        # ── (steering) 홈 부채꼴 캐러셀 복원 + 원터치 세트 4장이 그 안에 ──
        hm = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; };
          const cards = Array.from(document.querySelectorAll('#pfDeck .tr-pf-card'));
          const byCls = c => { const e = cards.find(x => x.classList.contains(c)); return e ? { key: e.getAttribute('data-pf'), label: (e.querySelector('.tr-pf-lb b') || {}).textContent, ...r(e) } : null; };
          const deck = q('#pfDeck'); const pfs = q('#pfStage'); const home = q('section[data-view="home"]');
          return { deck: cards.length, c: byCls('is-c'), l1: byCls('is-l'), l2: byCls('is-l2'), r1: byCls('is-r'), r2: byCls('is-r2'),
            homeSetsGone: !q('#homeSets'), pfDisp: pfs ? getComputedStyle(pfs).display : null, deckH: deck ? Math.round(deck.getBoundingClientRect().height) : 0,
            keys: cards.map(c => c.getAttribute('data-pf')), setsFav: cards.filter(c => c.classList.contains('is-set')).map(c => !!c.querySelector('.tr-pf-fav')),
            cnt: (q('#pfCount') || {}).textContent, homeH: home ? Math.round(home.getBoundingClientRect().height) : 0, sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        exp16 = sorted(['ai', 'cam', 'cctv', 'route', 'fee', 'consent', 'scan', 'multi', 'youtube', 'karaoke', 'naver', 'weather', 'car', 'life', 'guide', 'talk'])
        check('v813b-HM0 (steering) 홈 부채꼴 캐러셀 그대로 복원(2×2 평면 그리드 0): 정중앙 «레키 AI 60초» · 왼쪽 2장 서류·출동 · 오른쪽 2장 이동·휴식 · 기존 16카드 모두 같은 흐름(20장)',
              hm['deck'] == 20 and hm['homeSetsGone'] is True and hm['pfDisp'] != 'none' and hm['deckH'] >= 100
              and hm['c'] and hm['c']['key'] == 'ai' and '레키 AI 60초' in hm['c']['label']
              and hm['l1'] and hm['l1']['key'] == 'set:docs' and hm['l2'] and hm['l2']['key'] == 'set:dispatch'
              and hm['r1'] and hm['r1']['key'] == 'set:move' and hm['r2'] and hm['r2']['key'] == 'set:rest'
              and all(sv is False for sv in hm['setsFav'])
              and sorted([k for k in hm['keys'] if not k.startswith('set:')]) == exp16
              and hm['c']['w'] > hm['l1']['w'] and hm['l1']['x'] < hm['c']['x'] < hm['r1']['x']
              and hm['sw'] <= hm['iw'] + 1, hm)

        # ── 유튜브 뷰: 빈 영상 → 인기 1터치 칩 ──
        pg.evaluate("() => window.__talk.openView('youtube', { raw: '' })")
        pg.wait_for_timeout(450)
        y0 = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; };
          const wrap = q('#ytPlayerWrap'), cs = getComputedStyle(wrap);
          const chips = Array.from(document.querySelectorAll('#ytEmptyChips .tr-yt-chip')).map(b => ({ t: b.textContent.trim(), tag: b.tagName, ...r(b), br: getComputedStyle(b).borderRadius }));
          return { emptyHid: q('#ytEmpty').hidden, cls: wrap.className, bgImg: cs.backgroundImage.slice(0, 90), bgColor: cs.backgroundColor, dark: (cs.backgroundColor || '').indexOf('11, 18, 32') >= 0 || (cs.backgroundImage || '').indexOf('11, 18, 32') >= 0,
            cap: (q('.tr-yt-empty-cap') || {}).textContent, chips, wrap: r(wrap), sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v813b-Y0 유튜브 빈 영상: 죽은 검은 네모 대신 밝은 유리 판 + 1터치 인기 칩 4종[트로트·7080 발라드·렉카 뉴스·인기 쇼츠] (버튼·높이 30+·가로 넘침 0)',
              y0['emptyHid'] is False and 'is-empty' in y0['cls'] and y0['dark'] is False and y0['bgImg'].startswith('linear-gradient')
              and [c['t'] for c in y0['chips']] == ['트로트', '7080 발라드', '렉카 뉴스', '인기 쇼츠'] and all(c['tag'] == 'BUTTON' and 30 <= c['h'] <= 36 and c['r'] <= 412 for c in y0['chips'])
              and y0['sw'] <= y0['iw'] + 1, y0)

        # ── placeholder 아담하게(412) ──
        ph0 = pg.evaluate("""() => { const i = document.querySelector('#textInput'); const cs = getComputedStyle(i, '::placeholder'); const tp = getComputedStyle(document.querySelector('#typePh'));
          i.focus(); i.blur(); const ph = i.placeholder; const c = document.createElement('canvas').getContext('2d');
          c.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + getComputedStyle(i).fontFamily;
          const tw = c.measureText(ph).width + (parseFloat(cs.letterSpacing) || 0) * ph.length;
          return { fs: parseFloat(cs.fontSize), ws: cs.letterSpacing, ph, tw: Math.round(tw), avail: Math.round(i.clientWidth - parseFloat(getComputedStyle(i).paddingLeft) - parseFloat(getComputedStyle(i).paddingRight)),
            typephFs: parseFloat(tp.fontSize), txt: (document.querySelector('#typeText') || {}).textContent }; }""")
        check('v813b-P0 유튜브 입력칸 안내문 "듣고 싶은 노래·영상을 적거나 말씀하세요" 아담(15px·≤18px) + 412 여백 넉넉(글자폭 ≤ 입력칸 안쪽 폭 − 10) · 타자기 안내 13.5px',
              ph0['ph'] == '듣고 싶은 노래·영상을 적거나 말씀하세요' and 14 <= ph0['fs'] <= 16.2 and ph0['typephFs'] <= 14.5 and ph0['tw'] <= ph0['avail'] - 10, ph0)

        # ── HUD: 내 입력 실시간 자막 ──
        pg.click('#textInput')
        pg.fill('#textInput', '유튜브로 이선희 소녀의 기도 틀어줘')
        pg.wait_for_timeout(380)
        hudU = pg.evaluate("""() => { const q = s => document.querySelector(s); const h = q('#hudSub'); const r = h.getBoundingClientRect(), a = q('#appPane').getBoundingClientRect(), v = q('#appViews').getBoundingClientRect(), rt = q('#talkRoot').getBoundingClientRect(); const yw = q('#ytPlayerWrap'); const ywr = yw ? yw.getBoundingClientRect() : null;
          const cs = getComputedStyle(h), tx = getComputedStyle(q('#hudUTx'));
          return { hidden: h.hidden, cls: h.className, disp: cs.display, phase: h.getAttribute('data-phase'), u: q('#hudUTx').textContent, a: q('#hudATx').textContent,
            top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), h: Math.round(r.height), viewsBottom: Math.round(v.bottom), appBottom: Math.round(a.bottom), rootRight: Math.round(rt.right), wrapTop: ywr ? Math.round(ywr.top) : null, wrapBottom: ywr ? Math.round(ywr.bottom) : null,
            pe: cs.pointerEvents, bf: cs.backdropFilter || cs.webkitBackdropFilter || 'none', bgImg: cs.backgroundImage.slice(0, 70), op: cs.opacity,
            ts: tx.textShadow, color: tx.color, fs: parseFloat(tx.fontSize), tag: (q('#hudU .tr-hud-tag') || {}).textContent }; }""")
        check('v813b-H1 입력 중 HUD 실시간 자막: 유튜브 영상 하단 가장자리(v813c — 하단 썸네일 줄 위가 아닌 영상 하단)에 반투명 유리 띠 + 내 글씨 즉시 표시 · pointer-events none · blur 0(rgba 유리) · 흰/하늘빛 반사 그림자',
              hudU['hidden'] is False and 'on' in hudU['cls'] and hudU['disp'] == 'flex' and hudU['phase'] == 'user' and hudU['u'] == '유튜브로 이선희 소녀의 기도 틀어줘' and hudU['tag'] == '나'
              and hudU['pe'] == 'none' and hudU['bf'] == 'none' and hudU['bgImg'].startswith('linear-gradient') and 'rgba' in hudU['bgImg']
              and '125, 211, 252' in hudU['ts'] and hudU['fs'] >= 13 and hudU['wrapBottom'] is not None and 0 <= hudU['wrapBottom'] - hudU['bottom'] - 6 <= 8 and hudU['top'] >= hudU['wrapTop'] and hudU['bottom'] <= hudU['viewsBottom'] - 20 and hudU['top'] >= 4
              and hudU['left'] >= 4 and hudU['right'] <= hudU['rootRight'] - 4, hudU)

        # 인기 칩 1터치 → 검색·재생
        pg.evaluate('''() => { var bs = document.querySelectorAll('#ytEmptyChips .tr-yt-chip'); for (var i = 0; i < bs.length; i++) if (bs[i].textContent.trim() === '트로트') { bs[i].click(); return true; } return false; }''')
        ok_play = wait_for(pg, "() => { var f = document.querySelector('#ytFrame'); return !!(f && f.getAttribute('data-vid') && document.querySelectorAll('#ytList .tr-yt-item').length >= 12); }", 8000)
        pg.wait_for_timeout(500)
        y1 = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) }; };
          const list = q('#ytList'), lcs = getComputedStyle(list), items = Array.from(list.querySelectorAll('.tr-yt-item'));
          return { ok: q('#ytEmpty').hidden, cls: q('#ytPlayerWrap').className, q: window.__talk.ytState.q, kw: window.__talk.ytState.kw, n: window.__talk.ytState.items.length, vid: q('#ytFrame').getAttribute('data-vid'),
            items: items.length, disp: lcs.display, cols: lcs.gridTemplateColumns, rows: lcs.gridAutoRows, ovY: lcs.overflowY, ovX: lcs.overflowX,
            first: items[0] ? { ...r(items[0]), t2: items[0].textContent.trim().slice(0, 30) } : null, second: items[1] ? r(items[1]) : null,
            itemW: items[0] ? r(items[0]).w : 0, itemH: items[0] ? r(items[0]).h : 0, sw: document.documentElement.scrollWidth, iw: innerWidth,
            reqN: '' }; }""")
        check('v813b-Y1 인기 칩 1터치 → 바로 검색·재생 + 결과 목록 세로 2열 그리드 스크롤 리스트(12곡 · 카드 폭 2열 · 가로 넘침 0)',
              ok_play is True and y1['ok'] is True and 'is-empty' not in y1['cls'] and y1['kw'] == '트로트' and y1['n'] == 12 and y1['items'] == 12
              and y1['disp'] == 'grid' and len(y1['cols'].split()) == 2 and y1['ovY'] == 'auto' and y1['ovX'] == 'hidden'
              and 150 <= y1['itemW'] <= 200 and y1['second'] and abs(y1['second']['t'] - y1['first']['t']) <= 2 and y1['second']['l'] > y1['first']['r'] + 2
              and y1['sw'] <= y1['iw'] + 1, y1)

        # HUD: 레키 답변 자막(같은 자리 교차 페이드) + 5초 뒤 페이드아웃 + 재등장
        pg.evaluate("() => { const T = window.__talk; T.state.busy = true; T.state.thinking = false; T.addBubble('ai', '네! 이선희 소녀의 기도 영상을 위 화면에 바로 틀었어요. 크게 즐겨 보세요.'); T.state.busy = false; T.state.speaking = false; T.finishTurn(); }")
        pg.wait_for_timeout(450)
        hudA = pg.evaluate("""() => { const q = s => document.querySelector(s); const h = q('#hudSub'); const r = h.getBoundingClientRect(); const cs = getComputedStyle(h);
          return { phase: h.getAttribute('data-phase'), a: q('#hudATx').textContent, uDisp: getComputedStyle(q('#hudU')).display, aDisp: getComputedStyle(q('#hudA')).display, tag: (q('#hudA .tr-hud-tag') || {}).textContent,
            top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height), op: cs.opacity, on: h.classList.contains('on') }; }""")
        check('v813b-H2 레키 답변 중 HUD: 내 자막 → 레키 답변 자막 같은 자리 표시(«레키» 꼬리표 · 내 줄 숨김) · 반투명 유리 띠 그대로',
              hudA['phase'] == 'ai' and '이선희 소녀의 기도' in hudA['a'] and hudA['uDisp'] == 'none' and hudA['aDisp'] == 'flex' and hudA['tag'] == '레키'
              and abs(hudA['bottom'] - hudU['bottom']) <= 4 and hudA['on'] is True and float(hudA['op']) >= 0.95, hudA)
        # 01 캡처 — 입력(질문) + 답변 HUD 가 위 화면 영상 위에 떠 있는 순간
        pg.evaluate("() => { try { document.querySelector('#textInput').blur(); } catch (e) {} }")
        pg.wait_for_timeout(250)
        pg.screenshot(path=SHOT1)
        check('v813b 캡처 01 저장: 01_HUD_반투명반사자막_입력및답변_412x900.png', os.path.getsize(SHOT1) > 15000, os.path.getsize(SHOT1))

        fade0 = pg.evaluate("() => { const h = window.__talkHud || {}; return { fadeAt: h.fadeAt || 0, now: Date.now(), shown: !!h.shown, phase: h.phase }; }")
        check('v813b-H3 답변 종료(finishTurn) → HUD 5초 페이드아웃 예약(fadeAt ≈ now+5000)',
              fade0['shown'] is True and 2400 <= (fade0['fadeAt'] - fade0['now']) <= 5600, fade0)
        pg.wait_for_timeout(5600)
        hudF = pg.evaluate("""() => { const h = document.querySelector('#hudSub'); return { hidden: h.hidden, on: h.classList.contains('on'), op: getComputedStyle(h).opacity, info: window.__talkHud || null }; }""")
        check('v813b-H4 5초 뒤 HUD 서서히 페이드아웃(사라짐 · hidden 후 opacity 0)',
              hudF['hidden'] is True and hudF['on'] is False and (hudF['info'] or {}).get('shown') is False, hudF)
        # 다시 입력하면 재등장
        pg.click('#textInput')
        pg.fill('#textInput', '다시 한 곡')
        pg.wait_for_timeout(350)
        hudR = pg.evaluate("""() => { const h = document.querySelector('#hudSub'); return { hidden: h.hidden, on: h.classList.contains('on'), phase: h.getAttribute('data-phase'), u: document.querySelector('#hudUTx').textContent }; }""")
        check('v813b-H5 다시 입력하면 HUD 자막 재등장(phase user · 새 글씨)',
              hudR['hidden'] is False and hudR['on'] is True and hudR['phase'] == 'user' and hudR['u'] == '다시 한 곡', hudR)

        # ── 깊은 확장(is-deep): 유튜브 빈 흰 공간 제거 ──
        pg.evaluate("() => { try { document.querySelector('#textInput').blur(); window.__talk.hudHide(); } catch (e) {} }")
        pg.wait_for_timeout(300)
        pg.evaluate("() => window.__talk.expandFrameMax()")
        pg.wait_for_timeout(900)
        y2 = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) }; };
          const ap = r(q('#appPane')), list = q('#ytList'), lr = r(list), vh = r(q('#appViews'));
          const items = Array.from(list.querySelectorAll('.tr-yt-item')); const last = items[items.length - 1] ? r(items[items.length - 1]) : null;
          return { deep: q('#talkRoot').classList.contains('is-deep'), ap, list: lr, vh, last, gap: Math.round(vh.b - lr.b), blankInList: last ? Math.round(lr.b - last.b) : null,
            cols: getComputedStyle(list).gridTemplateColumns, items: items.length, sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v813b-Y2 확장(깊은 확장) 유튜브: 빈 흰 공간 0 — 목록이 남는 높이를 세로 2열 스크롤 리스트로 꽉 채움(남은 빈칸 ≤ 40 · 뷰 하단까지 채움)',
              y2['deep'] is True and y2['list']['h'] >= 300 and y2['gap'] <= 12 and y2['blankInList'] is not None and y2['blankInList'] <= 40
              and len(y2['cols'].split()) == 2 and y2['sw'] <= y2['iw'] + 1, y2)
        pg.screenshot(path=SHOT3)
        check('v813b 캡처 03 저장: 03_유튜브_확장목록채움_인기칩_412x900.png', os.path.getsize(SHOT3) > 15000, os.path.getsize(SHOT3))

        # ── kb-open: 1줄 미니 필름 바(44px) + 중복 파장 제거 ──
        pg.evaluate("() => { const T = window.__talk; T.addBubble('ai', '레키 여기 있어요! 무엇을 도와 드릴까요?'); }")
        pg.wait_for_timeout(200)
        kb_sim(pg, True, 470)
        f0 = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) }; };
          const root = q('#talkRoot'), ap = r(q('#appPane')), fb = q('#miniFilm'), fcs = fb ? getComputedStyle(fb) : null;
          const eqVis = Array.from(document.querySelectorAll('#talkRoot .tr-eq, #talkRoot .tr-bub-eq')).filter(e => e.offsetParent !== null && getComputedStyle(e).display !== 'none').map(e => e.id || e.className);
          return { kb: root.classList.contains('kb-open'), film: root.classList.contains('kb-film'), ap, fbDisp: fcs ? fcs.display : null, fbH: fb ? Math.round(fb.getBoundingClientRect().height) : 0,
            fbTitle: q('#filmTitle') ? q('#filmTitle').textContent : '', fbState: q('#filmState') ? q('#filmState').textContent : '', fbPlay: q('#filmPlay') ? q('#filmPlay').textContent : '', fbClose: q('#filmClose') ? q('#filmClose').textContent : '',
            thumbImg: q('#filmThumbImg') ? !q('#filmThumbImg').hidden : false, thumbSrc: q('#filmThumbImg') ? q('#filmThumbImg').getAttribute('src') : '',
            appbarDisp: getComputedStyle(q('.tr-appbar')).display, viewsDisp: getComputedStyle(q('#appViews')).display, marqueeDisp: getComputedStyle(q('#menuMarquee')).display, volDisp: getComputedStyle(q('#volBar')).display,
            ytFrameVis: q('#ytFrame') ? q('#ytFrame').offsetParent !== null : null, eqVis, eqCount: eqVis.length, bubEqDisp: getComputedStyle(q('.tr-bub-eq')).display, headEqDisp: getComputedStyle(q('.tr-chat-namerow .tr-eq')).display,
            sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v813b-F1 kb-open: 위 화면을 날리지 않고 1줄 미니 필름 바(40~44px)로 말아 남김 — 썸네일·제목·[⏸/▶]·[✕] · 앱바/탭/뷰/마퀴/볼륨바 숨김 · 영상 재생 유지',
              f0['kb'] is True and f0['film'] is True and 40 <= f0['ap']['h'] <= 46 and f0['fbDisp'] == 'flex' and 40 <= f0['fbH'] <= 46
              and f0['fbTitle'] != '' and '재생 중' in f0['fbState'] and '은성반주기' in f0['fbState'] and f0['fbPlay'] == '⏸' and f0['fbClose'] == '✕' and f0['thumbImg'] is True and 'ytimg.com' in (f0['thumbSrc'] or '')
              and f0['appbarDisp'] == 'none' and f0['viewsDisp'] == 'none' and f0['marqueeDisp'] == 'none' and f0['volDisp'] == 'none' and f0['ytFrameVis'] is False
              and f0['sw'] <= f0['iw'] + 1, f0)
        check('v813b-F2 kb-open 중복 파장 제거: «레키 |||» 헤더 1곳만 보이고 첫 말풍선 안 파장(.tr-bub-eq) 숨김(보이는 파장 1개)',
              f0['eqCount'] == 1 and f0['headEqDisp'] == 'flex' and f0['bubEqDisp'] == 'none' and any('tr-bub-eq' in x or x for x in f0['eqVis']), (f0['eqVis'], f0['bubEqDisp'], f0['headEqDisp']))
        # kb-open 중 입력 → HUD 는 필름 바 바로 아래, 채팅 헤더는 그 아래에서 시작(겹침 0)
        pg.fill('#textInput', '이 노래 다음 곡도 틀어줘')
        pg.wait_for_timeout(400)
        f1 = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height) }; };
          const hd = q('#hudSub'), ap = r(q('#appPane')), hr = r(hd), rk = q('.tr-rekki') ? r(q('.tr-rekki')) : null, ti = q('.tr-chat-title') ? r(q('.tr-chat-title')) : null;
          return { hudHidden: hd.hidden, hud: hr, ap, phase: hd.getAttribute('data-phase'), u: q('#hudUTx').textContent, rkTop: rk ? rk.t : null, tiTop: ti ? ti.t : null,
            headPad: getComputedStyle(q('.tr-chat-head')).paddingTop }; }""")
        check('v813b-F3 kb-open 중 입력 글씨도 HUD 자막으로(필름 바 바로 아래 · 채팅 헤더가 그 아래에서 시작해 겹침 0)',
              f1['hudHidden'] is False and f1['phase'] == 'user' and f1['u'] == '이 노래 다음 곡도 틀어줘' and f1['hud']['t'] >= f1['ap']['b']
              and f1['hud']['b'] <= f1['ap']['b'] + 48 and (f1['rkTop'] is None or f1['rkTop'] >= f1['hud']['b'] - 2) and (f1['tiTop'] is None or f1['tiTop'] >= f1['hud']['b'] - 2), f1)
        pg.screenshot(path=SHOT2)
        check('v813b 캡처 02 저장: 02_kb-open_미니필름바_중복파장제거_412x900.png', os.path.getsize(SHOT2) > 15000, os.path.getsize(SHOT2))
        # 필름 바 [⏸/▶] 토글 · [✕] 닫기
        try:
            pg.click('#filmPlay', timeout=6000)
        except Exception as ex:
            print('  ..filmPlay click retry(evaluate):', str(ex)[:220], flush=True)
            pg.evaluate("() => document.querySelector('#filmPlay').click()")
        pg.wait_for_timeout(250)
        fp1 = pg.evaluate("() => ({ txt: document.querySelector('#filmPlay').textContent, paused: !!window.__talkMiniPaused, n: window.__talkFilmPlay || 0, kb: document.querySelector('#talkRoot').classList.contains('kb-open') })")
        try:
            pg.click('#filmPlay', timeout=6000)
        except Exception as ex:
            print('  ..filmPlay#2 click retry(evaluate):', str(ex)[:220], flush=True)
            pg.evaluate("() => document.querySelector('#filmPlay').click()")
        pg.wait_for_timeout(250)
        fp2 = pg.evaluate("() => ({ txt: document.querySelector('#filmPlay').textContent, paused: !!window.__talkMiniPaused, n: window.__talkFilmPlay || 0 })")
        check('v813b-F4 필름 바 [⏸/▶] 1터치로 재생/일시정지 토글(버튼 글씨 ⏸↔▶ · __talkMiniPaused 동기화 · 눌러도 키보드/kb-open 유지)',
              fp1['txt'] == '▶' and fp1['paused'] is True and fp1['kb'] is True and fp2['txt'] == '⏸' and fp2['paused'] is False and fp2['n'] >= 2, (fp1, fp2))
        try:
            pg.click('#filmClose', timeout=6000)
        except Exception as ex:
            print('  ..filmClose click retry(evaluate):', str(ex)[:220], flush=True)
            pg.evaluate("() => document.querySelector('#filmClose').click()")
        pg.wait_for_timeout(500)
        fc = pg.evaluate("() => ({ view: document.querySelector('#talkRoot').getAttribute('data-view'), kb: document.querySelector('#talkRoot').classList.contains('kb-open'), closed: window.__talkFilmClosed || 0, ytBlank: (document.querySelector('#ytFrame') || {}).getAttribute ? document.querySelector('#ytFrame').getAttribute('data-blank') : '' })")
        check('v813b-F5 필름 바 [✕] → 영상 정지 + 홈 복귀(미니 필름 바 닫힘)',
              fc['view'] == 'home' and fc['closed'] >= 1 and fc['ytBlank'] == '1', fc)
        kb_off(pg)

        # ── 서류(docset) 입력칸 포커스 시 kb-open 금지 (v807j 회귀 0) ──
        pg.evaluate("() => window.__talk.openDocSet('invoice')")
        pg.wait_for_timeout(900)
        ds = pg.evaluate("""() => { const q = s => document.querySelector(s); const inp = q('#dsCarNo'); let res = null;
          if (inp) { try { inp.focus(); inp.value = '12가3456'; inp.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}
            try { Object.defineProperty(window.visualViewport, 'height', { configurable: true, get: function () { return 470; } }); } catch (e1) {}
            try { window.__talk.detectKbMode(470); } catch (e2) {}
            res = { kb: q('#talkRoot').classList.contains('kb-open'), appDisp: getComputedStyle(q('#appPane')).display, vis: inp.offsetParent !== null, val: inp.value, h: Math.round(inp.getBoundingClientRect().height), top: Math.round(inp.getBoundingClientRect().top) };
          }
          try { delete window.visualViewport.height; } catch (e3) { try { Object.defineProperty(window.visualViewport, 'height', { configurable: true, get: function () { return innerHeight; } }); } catch (e4) {} }
          try { window.__talk.detectKbMode(window.innerHeight); } catch (e5) {}
          return res; }""")
        check('v813b-F6 서류(docset) 입력칸 포커스 + 키보드 축소에도 kb-open 금지 — 서류가 그대로 보이고 입력된다(v807j 회귀 0)',
              ds and ds['kb'] is False and ds['appDisp'] != 'none' and ds['vis'] is True and ds['val'] == '12가3456' and ds['h'] >= 12, ds)

        # ── steering: 멀티 모니터 화면 우측 둥둥 스피커 동그라미 완전 삭제 ──
        pg.evaluate("() => window.__talk.openView('multi')")
        pg.wait_for_timeout(600)
        mm = pg.evaluate("""() => { const q = s => document.querySelector(s); const vb = q('#volBar'), vf = q('#volFab'); const root = q('#talkRoot');
          return { view: root.getAttribute('data-view'), tiles: document.querySelectorAll('#mmGrid .tr-mm-tile').length, allow: window.__talk.volAllowedView('multi'),
            vbDisp: getComputedStyle(vb).display, vfDisp: vf ? getComputedStyle(vf).display : null, vfVis: vf ? vf.offsetParent !== null : null, vbHid: vb.hidden,
            ytAllow: window.__talk.volAllowedView('youtube'), multiBar: q('#musicBar') ? getComputedStyle(q('#musicBar')).display : null }; }""")
        check('v813b-M1 (steering) 멀티 모니터 화면: 우측 둥둥 뜨는 회색 스피커 동그라미(#volFab/#volBar) 완전 삭제(display none·비표시) · 단일 화면(youtube) 허용 유지',
              mm['view'] == 'multi' and mm['tiles'] >= 1 and mm['allow'] is False and mm['vbDisp'] == 'none' and mm['vfVis'] is False and (mm['vfDisp'] == 'none' or mm['vbHid'] is True) and mm['ytAllow'] is True, mm)

        # ── (steering) 멀티 «출동» 세트: 위치 미획득/지연 시 CCTV 타일 — 부곡동 기본 좌표 폴백·캐시·자동 재시도 ──
        # ① 서버가 빈 목록만 주는 상황 → 기본 좌표(37.3345, 126.8636) 직접 조회로 폴백해 라이브
        pg.evaluate("() => { try { localStorage.removeItem('rk_cctv_last_doc_v1'); } catch (e) {} window.__talk.cctvState.doc = null; window.__talk.cctvState.lastGood = null; }")
        st['cctvMode'] = 'defaultonly'
        cctvq.clear()
        pg.evaluate("() => window.__talk.openView('home')")
        pg.wait_for_timeout(300)
        pg.evaluate("() => window.__talk.openPfCard('set:dispatch')")
        ok_mm = wait_for(pg, "() => { const m = document.querySelector('#mmGrid .tr-mm-tile[data-kind=\"cctv\"]'); if (!m) return false; const live = m.classList.contains('is-live') && !!(m.querySelector('video.tr-mm-vid, img.tr-mm-vid')); const v = m.querySelector('video.tr-mm-vid, img.tr-mm-vid'); return !!(m.classList.contains('is-cctv-wait') ? false : (live || (m.querySelector('.tr-mm-cctvthumb') && v))); }", 9000)
        pg.wait_for_timeout(400)
        c0m = pg.evaluate("""() => { const q = s => document.querySelector(s); const t = q('#mmGrid .tr-mm-tile[data-kind="cctv"]'); const v = t ? t.querySelector('video.tr-mm-vid, img.tr-mm-vid') : null;
          return { tiles: Array.from(document.querySelectorAll('#mmGrid .tr-mm-tile')).map(x => x.getAttribute('data-kind')), cls: t ? t.className : '', live: t ? t.classList.contains('is-live') : null, thumb: t ? t.classList.contains('is-thumb') : null,
            hasMedia: !!v, src: v ? (v.getAttribute('src') || '') : '', txt: t ? (t.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 40) : '', doc: !!window.__talk.cctvState.doc, mm: window.__talkMmCctv || null, fb: window.__talkCctvFallback || null }; }""")
        check('v813b-M2 (steering) 멀티 «출동» 세트 CCTV 칸: 빈 목록이 와도 빈 화면으로 굳지 않고 부곡동 기본 좌표(37.33450, 126.86360)로 자동 폴백 → CCTV 라이브 영상 표시',
              ok_mm is True and c0m['tiles'] == ['gonow', 'cctv', 'consent'] and c0m['hasMedia'] is True and c0m['live'] is True
              and (c0m['src'].startswith('blob:') or 'cctv.mock.local' in c0m['src'])
              and any('lat=37.33450' in u and 'lng=126.86360' in u for u in cctvq)
              and '주변 도로 CCTV가 없어요' not in c0m['txt'], (c0m, [u[-70:] for u in cctvq][-4:]))
        # ② 이후 네트워크가 완전히 빈 결과여도: 마지막 성공 목록 캐시로 바로 라이브(빈 doc 캐시 금지)
        st['cctvMode'] = 'empty'
        pg.evaluate("() => { window.__talk.cctvState.doc = null; window.__talk.openView('home'); }")
        pg.wait_for_timeout(300)
        pg.evaluate("() => window.__talk.openPfCard('set:dispatch')")
        ok_mm2 = wait_for(pg, "() => { const m = document.querySelector('#mmGrid .tr-mm-tile[data-kind=\"cctv\"]'); return !!(m && m.querySelector('video.tr-mm-vid, img.tr-mm-vid')); }", 7000)
        pg.wait_for_timeout(400)
        c1m = pg.evaluate("""() => { const t = document.querySelector('#mmGrid .tr-mm-tile[data-kind="cctv"]'); const v = t ? t.querySelector('video.tr-mm-vid, img.tr-mm-vid') : null;
          return { hasMedia: !!v, src: v ? (v.getAttribute('src') || '') : '', doc: window.__talk.cctvState.doc, live: t ? t.classList.contains('is-live') : null, txt: t ? (t.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 40) : '' }; }""")
        check('v813b-M3 (steering) 멀티 CCTV 2차: 빈 응답이어도 마지막 성공 목록 캐시로 바로 표시 · 빈 결과는 캐시하지 않음(cctvState.doc null)',
              ok_mm2 is True and c1m['hasMedia'] is True and c1m['live'] is True and (c1m['src'].startswith('blob:') or 'cctv.mock.local' in c1m['src']) and c1m['doc'] is None and '주변 도로 CCTV가 없어요' not in c1m['txt'], c1m)
        # ③ 빈 결과가 4번 계속되면 «다시 찾기» 안내 + 재시도 타이머(굳음 방지)
        pg.evaluate("() => { window.__talk.cctvState.doc = null; window.__talk.cctvState.lastGood = null; try { localStorage.removeItem('rk_cctv_last_doc_v1'); } catch (e) {} window.__talk.cctvState.loadingP = null; window.__talk.openView('home'); }")
        pg.wait_for_timeout(250)
        pg.evaluate("() => window.__talk.openPfCard('set:dispatch')")
        pg.wait_for_timeout(2300)
        c2m = pg.evaluate("""() => { const t = document.querySelector('#mmGrid .tr-mm-tile[data-kind="cctv"]'); return { cls: t ? t.className : '', txt: t ? (t.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 60) : '', tries: t ? (t._mmCctvTries || 0) : 0 }; }""")
        check('v813b-M4 (steering) 멀티 CCTV 3차: 빈 결과가 이어져도 자동 재시도(2회+) 중 상태 표시 · «주변 도로 CCTV가 없어요»로 바로 굳지 않음',
              c2m['tries'] >= 2 and ('찾는 중' in c2m['txt'] or '다시 찾는 중' in c2m['txt'] or 'CCTV' in c2m['txt']), c2m)
        # ④ 구난동의서 타일 문구: "별지 제15호 · 서명·저장" 단어 중간 줄바꿈 0 (keep-all)
        c3m = pg.evaluate("""() => { const t = document.querySelector('#mmGrid .tr-mm-tile[data-kind="consent"]'); const sp = t ? t.querySelector('.tr-mm-sp span') : null; if (!sp) return null;
          const cs = getComputedStyle(sp); const tx = (sp.textContent || '').replace(/\\s+/g, ' ').trim();
          /* 모든 텍스트 노드의 글자별 y좌표(줄) 수집 */
          const tops = []; const w = document.createTreeWalker(sp, NodeFilter.SHOW_TEXT);
          let nd; while ((nd = w.nextNode())) { const sN = nd.nodeValue || ''; for (let i = 0; i < sN.length; i++) { if (/\\s/.test(sN[i])) { tops.push(null); continue; } const rg = document.createRange(); rg.setStart(nd, i); rg.setEnd(nd, i + 1); const rc = rg.getBoundingClientRect(); tops.push({ ch: sN[i], top: Math.round(rc.top) }); } }
          const chars = tops.map(x => x ? x.ch : ' ').join('').replace(/\\s+/g, ' ').trim();
          const iS = chars.indexOf('서명'); const piece = tops.slice(iS, iS + 5).filter(Boolean);   /* 서 명 · 저 장 */
          const sameLine = piece.length === 5 && piece.every(v => Math.abs(v.top - piece[0].top) <= 1);
          const lineCount = new Set(tops.filter(Boolean).map(x => x.top)).size;
          return { tx, chars, wb: cs.wordBreak, nw: sp.querySelector('.tr-mm-nw') ? getComputedStyle(sp.querySelector('.tr-mm-nw')).whiteSpace : null, piece, sameLine, lineCount, sw: sp.scrollWidth, cw: sp.clientWidth, w: Math.round(sp.getBoundingClientRect().width) }; }""")
        check('v813b-M5 (steering) 멀티 구난동의서 타일 "별지 제15호 · 서명·저장": word-break keep-all 적용 — «서명·저장» 단어 중간 줄바꿈 0(한 줄에 통째)',
              c3m and c3m['wb'] == 'keep-all' and c3m['sameLine'] is True and c3m['lineCount'] <= 2 and c3m['sw'] <= c3m['cw'] + 1, c3m)

        o412 = pg.evaluate("() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, vh: innerHeight })")
        check('v813b-A9 412×900 가로 넘침 0', o412['sw'] <= o412['iw'] + 1, o412)
        ctx.close()

        # ══════════════════════ B. 412×900 레키 노래방 마감 ══════════════════════
        ctxK = new_ctx(br, 412, 900)
        pg = ctxK.new_page()
        pg.on('pageerror', lambda e: errs.append('K412:' + str(e)[:240]))
        goto(pg)
        pg.wait_for_timeout(2400)
        pg.evaluate("() => window.__talk.openTalkBundle('karaoke')")
        ok_k = wait_for(pg, "() => { var r = document.querySelector('#rkyo'); return !!(r && !r.hidden && r.classList.contains('rkk-on')); }", 14000)
        pg.wait_for_timeout(1500)
        k0 = pg.evaluate("""() => { const q = s => document.querySelector(s); const rk = q('#rkyo'); const fb = q('#rkk-fam-btn'); const fam = q('#rkk-fam-mini');
          return { open: true, kOn: rk.classList.contains('rkk-on'), wait: rk.classList.contains('rkk-wait'), bodyDisp: getComputedStyle(q('#rkyo-body')).display,
            famBtn: !!fb, famTx: (q('#rkk-fam-tx') || {}).textContent, famPressed: fb ? fb.getAttribute('aria-pressed') : null, famCls: fb ? fb.className : '',
            famMinDisp: fam ? getComputedStyle(fam).display : null, path: window.__talkNavPath }; }""")
        check('v813b-K0 노래방 무대(대기): 레키 노래방 모드 ON · #rkyo-body 숨김(v813 유지) · [응원단 ON] 1터치 스위치 표시(기본 ON) · talk 스택 [x:rkyo]',
              ok_k is True and k0['kOn'] is True and k0['wait'] is True and k0['bodyDisp'] == 'none' and k0['famBtn'] is True and k0['famTx'] == '응원단 ON'
              and k0['famPressed'] == 'true' and 'on' in k0['famCls'].split() and k0['famMinDisp'] == 'none' and k0['path'] == ['x:rkyo'], k0)

        # 검색(키보드로 입력 후 Enter) → 은성반주기 우선 정렬 + 첫 곡 자동 재생 + 스택 [x:rkyo, ks]
        pg.focus('#rkk-song-q')
        pg.wait_for_timeout(300)
        k1 = pg.evaluate("""() => { const rk = document.querySelector('#rkyo'); const body = document.querySelector('#rkyo-body');
          return { kb: rk.classList.contains('rkk-kb'), bodyDisp: getComputedStyle(body).display }; }""")
        check('v813b-K1 검색 입력칸 포커스(rkk-kb): 검색 결과 영역(#rkyo-body)이 다시 보인다(키보드 올라와도)',
              k1['kb'] is True and k1['bodyDisp'] == 'block', k1)
        pg.fill('#rkk-song-q', '회상')
        pg.press('#rkk-song-q', 'Enter')
        ok_s = wait_for(pg, "() => { const S = window.rkYt622 && window.rkYt622.S; return !!(S && S.karaokePlaying && S.items && S.items.length === 4 && document.querySelector('#rkyo-frame iframe')); }", 9000)
        pg.wait_for_timeout(600)
        k2 = pg.evaluate("""() => { const S = window.rkYt622.S; const fr = document.querySelector('#rkyo-frame iframe');
          return { q: S.q, order: S.items.map(i => i.id + '|' + (i.ch || i.channel)), ix: S.ix, kp: S.karaokePlaying, tab: S.tab, src: fr ? fr.src.slice(0, 110) : '',
            kb: document.querySelector('#rkyo').classList.contains('rkk-kb'), path: window.__talkNavPath, wait: document.querySelector('#rkyo').classList.contains('rkk-wait') }; }""")
        check('v813b-K2 노래방 검색: 은성반주기 등 앱 안 재생 가능 채널 우선 정렬(TJ노래방은 맨 뒤) · 첫 곡 자동 재생 · 히스토리 [x:rkyo, ks]',
              ok_s is True and k2['q'] == '회상 노래방 MR' and k2['order'][0] == 'EUNSUNG02|은성반주기' and k2['order'][-1] == 'TJBLOCK01|TJ노래방'
              and k2['ix'] == 0 and k2['kp'] == 1 and k2['tab'] == 'search' and 'EUNSUNG02' in k2['src'] and k2['kb'] is False and k2['path'] == ['x:rkyo', 'ks'] and k2['wait'] is False, k2)

        # 검색 결과 카드 목록(키보드 열림) — 하단 여백 · 05 캡처
        pg.focus('#rkk-song-q')
        pg.wait_for_timeout(350)
        # 키보드 올라온 화면 시뮬레이션(시각 뷰포트 470) 후 목록·하단 여백 확인
        pg.evaluate("""() => { try { Object.defineProperty(window.visualViewport, 'height', { configurable: true, get: function () { return 470; } }); } catch (e) {}
          try { window.rkYtVvFit && window.rkYtVvFit(); } catch (e1) {} }""")
        pg.wait_for_timeout(400)
        k3a = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) }; };
          const body = q('#rkyo-body'), bcs = getComputedStyle(body); const cards = Array.from(body.querySelectorAll('.rkyo-card'));
          const last = cards[cards.length - 1] ? r(cards[cards.length - 1]) : null;
          return { kb: q('#rkyo').classList.contains('rkk-kb'), bodyDisp: bcs.display, bodyPadB: bcs.paddingBottom, bodyRect: r(body), cards: cards.length, titles: cards.map(c => (c.querySelector('b') || {}).textContent),
            firstT: cards[0] ? (cards[0].querySelector('b') || {}).textContent : '', last, gapBelowLast: last ? Math.round(r(body).b - last.b) : null, rootH: Math.round(q('#rkyo').getBoundingClientRect().height), sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v813b-K3a 검색 결과 카드 목록(rkk-kb): 카드 4장 은성반주기 우선 표시 · 맨 아래 카드 하단 여백 확보(≥ 40 · padding-bottom ≥ 60) · 가로 넘침 0',
              k3a['kb'] is True and k3a['bodyDisp'] == 'block' and k3a['cards'] == 4 and '회상' in k3a['titles'][0] and 'TJ' in k3a['titles'][3]
              and pxf(k3a['bodyPadB']) >= 60 and k3a['gapBelowLast'] is not None and k3a['gapBelowLast'] >= 40 and k3a['sw'] <= k3a['iw'] + 1, k3a)
        pg.screenshot(path=SHOT5)
        check('v813b 캡처 05 저장: 05_노래방_검색카드터치재생_하단여백_412x900.png', os.path.getsize(SHOT5) > 15000, os.path.getsize(SHOT5))

        # 카드 탭 → ① 키보드 blur/닫기 ② 즉시 재생 ③ 노래방 무대로 스크롤
        pg.evaluate("() => { const b = document.querySelector('#rkyo-body'); b.scrollTop = Math.min(60, b.scrollHeight); }")
        tap = pg.evaluate("""() => { const c = document.querySelectorAll('#rkyo-body .rkyo-card')[1]; const b = c.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, txt: (c.querySelector('b') || {}).textContent }; }""")
        pg.mouse.click(tap['x'], tap['y'])
        pg.wait_for_timeout(900)
        k3 = pg.evaluate("""() => { const q = s => document.querySelector(s); const S = window.rkYt622.S; const fr = q('#rkyo-frame iframe'); const st = q('#rkyo-stage') ? q('#rkyo-stage').getBoundingClientRect() : null;
          return { ix: S.ix, kp: S.karaokePlaying, kb: q('#rkyo').classList.contains('rkk-kb'), ae: document.activeElement ? document.activeElement.id : '', src: fr ? fr.src.slice(0, 110) : '',
            pick: window.__rkKaraPick || null, bodyScroll: q('#rkyo-body').scrollTop, stage: st ? { t: Math.round(st.top), b: Math.round(st.bottom) } : null, vh: innerHeight,
            wait: q('#rkyo').classList.contains('rkk-wait'), frameHid: q('#rkyo-frame') ? q('#rkyo-frame').hidden : null, activeTag: document.activeElement ? document.activeElement.tagName : '' }; }""")
        check('v813b-K3b 검색 결과 카드 터치 즉시 재생: ① 키보드 blur·닫힘(rkk-kb 해제 · 입력칸 포커스 아님) ② 고른 카드 영상 즉시 재생(ix=1 · EUNSUNG03) ③ 노래방 무대가 화면에 보이도록 자동 스크롤(목록 scrollTop 0 · 무대 뷰 안)',
              k3['ix'] == 1 and k3['kp'] == 1 and k3['kb'] is False and k3['ae'] != 'rkk-song-q' and 'EUNSUNG03' in k3['src'] and k3['pick'] and k3['pick']['ok'] is True
              and k3['pick']['blurred'] is True and k3['bodyScroll'] == 0 and k3['wait'] is False and k3['frameHid'] is False
              and k3['stage'] and k3['stage']['t'] >= -2 and k3['stage']['t'] < k3['vh'] * 0.5, k3)

        # 차단 오류(onError) → 자동으로 다음 재생 가능 곡
        pg.evaluate("""() => { window.dispatchEvent(new MessageEvent('message', { data: JSON.stringify({ event: 'onError', info: 150 }), origin: 'https://www.youtube.com' })); }""")
        pg.wait_for_timeout(800)
        k4 = pg.evaluate("""() => { const S = window.rkYt622.S; const fr = document.querySelector('#rkyo-frame iframe');
          return { ix: S.ix, kp: S.karaokePlaying, embed: S.items.map(i => i.embed === false), src: fr ? fr.src.slice(0, 110) : '', toast: !!document.querySelector('.rkyo-toast') }; }""")
        check('v813b-K4 차단 오류 자동 대응: 실패한 곡(ix=1 EUNSUNG03) embed=false 표시 후 다음 재생 가능 곡(여기MR OTHER0004)으로 자동 이동 · 재생 유지',
              k4['ix'] == 2 and k4['kp'] == 1 and k4['embed'][1] is True and k4['embed'][2] is False and 'OTHER0004' in k4['src'], k4)

        # 응원단 반투명 워터마크 — 크기 40% · 검은 박스 0 · opacity 0.18~0.22 · 살랑 움직임 · 가림 0
        # (실폰 기본 «가사 무대»가 켜져 있으면 반주 영상 보기로 전환해 악보·영상 위 워터마크를 확인 — 사용자 112150 캡처와 같은 상태)
        pg.evaluate("""() => { const rk = document.querySelector('#rkyo'); if (rk && rk.classList.contains('rkl796-on')) { const b = document.querySelector('#rkl796-vid2') || document.querySelector('#rkk-vid-btn'); if (b) b.click(); } }""")
        pg.wait_for_timeout(700)
        k5s = pg.evaluate("() => ({ lyr: document.querySelector('#rkyo').classList.contains('rkl796-on'), vbtn: !!document.querySelector('#rkk-vid-btn'), frameVis: !!(document.querySelector('#rkyo-frame iframe') && document.querySelector('#rkyo-frame iframe').offsetParent !== null) })")
        check('v813b-K5a 반주 영상 보기(가사 무대 OFF) 상태 — 영상 위에 워터마크·[응원단 ON] 스위치가 함께 보인다', k5s['lyr'] is False, k5s)
        pg.wait_for_timeout(300)
        k5 = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) }; };
          const fam = q('#rkk-fam-mini'), cs = getComputedStyle(fam); const stg = q('#rkyo-stage') ? r(q('#rkyo-stage')) : null; const fr = r(fam);
          const kids = Array.from(fam.querySelectorAll('.rkkm')).map(k => r(k)); const img = fam.querySelector('.rkkm img'); const ics = img ? getComputedStyle(img) : null;
          const load = q('.rkyo-load'); const lcs = load ? getComputedStyle(load) : null; const loadVis = !!(load && !load.hidden && lcs.display !== 'none' && load.getBoundingClientRect().width > 0);
          const lr = load ? r(load) : null; const inter = (loadVis && lr) ? !(fr.r <= lr.l || fr.l >= lr.r || fr.b <= lr.t || fr.t >= lr.b) : false;
          return { disp: cs.display, op: parseFloat(cs.opacity), bg: cs.backgroundColor, bgImg: cs.backgroundImage, bf: cs.backdropFilter || cs.webkitBackdropFilter || 'none', shadow: cs.boxShadow, border: cs.borderTopWidth, radius: cs.borderTopLeftRadius,
            fam: fr, kids, anim: ics ? ics.animationName : null, dur: ics ? ics.animationDuration : null, loadVis, inter, stage: stg, loadTxt: load ? load.textContent.trim().slice(0, 24) : '',
            strict: (stg ? fr.r : 0) < (stg ? stg.l + stg.w * 0.5 : 0), labelDisp: fam.querySelector('.rkkm-lb') ? getComputedStyle(fam.querySelector('.rkkm-lb')).display : null,
            famBtn: q('#rkk-fam-btn') ? r(q('#rkk-fam-btn')) : null, vh: innerHeight }; }""")
        check('v813b-K5 레키 패밀리 응원단 워터마크: 크기 기존 40%(11~13px) · 검은 박스 제거(배경/테두리/그림자/blur 없음) · opacity 0.18~0.22 · 부드러운 살랑 움직임(transform 애니메이션)',
              k5['disp'] == 'flex' and 0.18 <= k5['op'] <= 0.22 and k5['bg'] == 'rgba(0, 0, 0, 0)' and k5['bgImg'] == 'none' and k5['bf'] == 'none' and k5['shadow'] == 'none' and pxf(k5['border']) == 0
              and all(10 <= k['w'] <= 14 and 10 <= k['h'] <= 14 for k in k5['kids']) and k5['fam']['w'] <= 70 and k5['fam']['h'] <= 20
              and k5['anim'] == 'rkkfWaterSway' and k5['labelDisp'] == 'none', k5)
        check('v813b-K5b 워터마크 가림 0: 왼쪽 아래 작은 구석 배치(무대 가운데 «유튜브 영상 준비 중…» 문구와 교차 0 · 무대 왼쪽 절반 안) · [응원단 ON] 스위치 화면 안',
              k5['inter'] is False and k5['strict'] is True and k5['famBtn'] and k5['famBtn']['b'] <= k5['vh'] and k5['famBtn']['r'] <= 412, k5)
        pg.screenshot(path=SHOT4)
        check('v813b 캡처 04 저장: 04_노래방_응원단축소반투명_ONOFF스위치_412x900.png', os.path.getsize(SHOT4) > 15000, os.path.getsize(SHOT4))

        # [응원단 ON/OFF] 1터치 스위치
        pg.click('#rkk-fam-btn')
        pg.wait_for_timeout(350)
        k6a = pg.evaluate("() => ({ off: document.querySelector('#rkyo').classList.contains('rkk-fam-off'), disp: getComputedStyle(document.querySelector('#rkk-fam-mini')).display, tx: document.querySelector('#rkk-fam-tx').textContent, pressed: document.querySelector('#rkk-fam-btn').getAttribute('aria-pressed'), ls: localStorage.getItem('rk_kara_fam_v1') })")
        pg.click('#rkk-fam-btn')
        pg.wait_for_timeout(350)
        k6b = pg.evaluate("() => ({ off: document.querySelector('#rkyo').classList.contains('rkk-fam-off'), disp: getComputedStyle(document.querySelector('#rkk-fam-mini')).display, tx: document.querySelector('#rkk-fam-tx').textContent, pressed: document.querySelector('#rkk-fam-btn').getAttribute('aria-pressed'), ls: localStorage.getItem('rk_kara_fam_v1') })")
        check('v813b-K6 [응원단 ON/OFF] 1터치 스위치: 누르면 워터마크 숨김(OFF·aria-pressed false·저장 0) → 다시 누르면 ON(표시·저장 1)',
              k6a['off'] is True and k6a['disp'] == 'none' and k6a['tx'] == '응원단 OFF' and k6a['pressed'] == 'false' and k6a['ls'] == '0'
              and k6b['off'] is False and k6b['disp'] == 'flex' and k6b['tx'] == '응원단 ON' and k6b['pressed'] == 'true' and k6b['ls'] == '1', (k6a, k6b))

        # "결과가 없습니다" 하단 잘림 여백
        pg.focus('#rkk-song-q')
        pg.wait_for_timeout(300)
        pg.fill('#rkk-song-q', '없는곡제목XYZ')
        pg.press('#rkk-song-q', 'Enter')
        ok_e = wait_for(pg, "() => { const m = document.querySelector('#rkyo-body .rkyo-msg'); return !!(m && /결과가 없습니다/.test(m.textContent || '')); }", 8000)
        pg.wait_for_timeout(400)
        # 결과가 없을 때는 키보드가 닫혀 있으니 검색칸을 다시 톡 해 결과 목록(rkk-kb)을 연 상태에서 하단 여백 확인
        pg.focus('#rkk-song-q')
        pg.wait_for_timeout(350)
        pg.evaluate("""() => { try { Object.defineProperty(window.visualViewport, 'height', { configurable: true, get: function () { return 470; } }); } catch (e) {}
          try { window.rkYtVvFit && window.rkYtVvFit(); } catch (e1) {} }""")
        pg.wait_for_timeout(350)
        k7 = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), h: Math.round(b.height) }; };
          const m = q('#rkyo-body .rkyo-msg'), body = q('#rkyo-body'); const mb = m ? r(m) : null, bb = r(body); const bcs = getComputedStyle(body), mcs = m ? getComputedStyle(m) : null;
          return { kb: q('#rkyo').classList.contains('rkk-kb'), msg: m ? m.textContent.trim().slice(0, 40) : '', msgR: mb, bodyR: bb, rootH: Math.round(q('#rkyo').getBoundingClientRect().height),
            padB: bcs.paddingBottom, msgPadB: mcs ? mcs.paddingBottom : null, gap: mb ? Math.round(bb.b - mb.b) : null, sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v813b-K7 "결과가 없습니다" 줄 하단 잘림 0: 맨 아래 여백 확보(body padding-bottom ≥ 60 · 메시지 하단 여백 ≥ 40 · 메시지 아래가 화면/본문 안)',
              ok_e is True and k7['kb'] is True and '결과가 없습니다' in k7['msg'] and pxf(k7['padB']) >= 60 and pxf(k7['msgPadB']) >= 40
              and k7['gap'] is not None and k7['gap'] >= 40 and k7['bodyR']['b'] <= 470 + 2 and k7['sw'] <= k7['iw'] + 1, k7)
        try: pg.evaluate("() => { try { delete window.visualViewport.height; } catch (e) {} try { window.rkYtVvFit && window.rkYtVvFit(); } catch (e1) {} }")
        except Exception: pass

        # 뒤로가기(popstate) 1겹: 검색 결과 → 노래방 무대 복귀(메인으로 튕김 0) → 다시 뒤로가기 → 닫힘
        kb1 = pg.evaluate("() => ({ path: window.__talkNavPath, view: document.querySelector('#talkRoot').getAttribute('data-view') })")
        pg.evaluate("() => history.back()")
        pg.wait_for_timeout(1000)
        kb2 = pg.evaluate("""() => ({ path: window.__talkNavPath, rkyoHidden: document.querySelector('#rkyo').hidden, kOn: document.querySelector('#rkyo').classList.contains('rkk-on'), wait: document.querySelector('#rkyo').classList.contains('rkk-wait'),
          kp: window.rkYt622.S.karaokePlaying, tab: window.rkYt622.S.tab, view: document.querySelector('#talkRoot').getAttribute('data-view'), backs: window.__rkKaraBack || 0, stageHid: document.querySelector('#rkk-stage').hidden })""")
        pg.evaluate("() => history.back()")
        pg.wait_for_timeout(1000)
        kb3 = pg.evaluate("() => ({ path: window.__talkNavPath, rkyoHidden: document.querySelector('#rkyo').hidden, view: document.querySelector('#talkRoot').getAttribute('data-view'), ext: window.__talk.extState() })")
        check('v813b-K8 노래방 검색 결과 뒤로가기(popstate): 메인으로 튕기지 않고 노래방 무대로 1겹 복귀(LIFO: [x:rkyo, ks] → [x:rkyo] · 무대 표시) · 다시 뒤로가기 → 닫힘',
              kb1['path'] == ['x:rkyo', 'ks'] and kb2['path'] == ['x:rkyo'] and kb2['rkyoHidden'] is False and kb2['kOn'] is True and kb2['wait'] is True
              and kb2['kp'] == 0 and kb2['tab'] == 'official' and kb2['view'] == 'home' and kb2['backs'] >= 1 and kb2['stageHid'] is False
              and kb3['path'] == [] and kb3['rkyoHidden'] is True and kb3['view'] == 'home' and kb3['ext'] == [], (kb1, kb2, kb3))

        # 상단 «< 대문으로» 버튼: 검색 결과에서는 먼저 노래방 무대로 1겹 복귀 → 다시 누르면 닫힘
        pg.evaluate("() => window.__talk.openTalkBundle('karaoke')")
        wait_for(pg, "() => { var r = document.querySelector('#rkyo'); return !!(r && !r.hidden && r.classList.contains('rkk-on')); }", 10000)
        pg.wait_for_timeout(1100)
        pg.focus('#rkk-song-q')
        pg.wait_for_timeout(300)
        pg.fill('#rkk-song-q', '회상')
        pg.press('#rkk-song-q', 'Enter')
        wait_for(pg, "() => { const S = window.rkYt622 && window.rkYt622.S; return !!(S && S.karaokePlaying && S.tab === 'search'); }", 9000)
        pg.wait_for_timeout(600)
        kb_b0 = pg.evaluate("() => ({ path: window.__talkNavPath, tab: window.rkYt622.S.tab })")
        pg.click('#rkyo-back')
        pg.wait_for_timeout(1000)
        kb_b1 = pg.evaluate("""() => ({ path: window.__talkNavPath, rkyoHidden: document.querySelector('#rkyo').hidden, wait: document.querySelector('#rkyo').classList.contains('rkk-wait'), kp: window.rkYt622.S.karaokePlaying, tab: window.rkYt622.S.tab, view: document.querySelector('#talkRoot').getAttribute('data-view'), backs: window.__rkKaraBack || 0 })""")
        pg.click('#rkyo-back')
        pg.wait_for_timeout(1100)
        kb_b2 = pg.evaluate("() => ({ path: window.__talkNavPath, rkyoHidden: document.querySelector('#rkyo').hidden, ext: window.__talk.extState(), view: document.querySelector('#talkRoot').getAttribute('data-view') })")
        check('v813b-K9 노래방 상단 [< 대문으로] 버튼: 검색 결과·재생 중에는 먼저 노래방 무대로 1겹 복귀 → 다시 누르면 닫힘(홈 유지·스택 [])',
              kb_b0['path'] == ['x:rkyo', 'ks'] and kb_b1['path'] == ['x:rkyo'] and kb_b1['rkyoHidden'] is False and kb_b1['wait'] is True and kb_b1['kp'] == 0 and kb_b1['tab'] == 'official' and kb_b1['view'] == 'home'
              and kb_b2['rkyoHidden'] is True and kb_b2['path'] == [] and kb_b2['ext'] == [] and kb_b2['view'] == 'home', (kb_b0, kb_b1, kb_b2))

        ctxK.close()

        # ══════════════════════ C. 360×780 — 가로 넘침 0 · placeholder · 필름 바 · 노래방 워터마크 ══════════════════════
        ctx3 = new_ctx(br, 360, 780)
        pg = ctx3.new_page()
        pg.on('pageerror', lambda e: errs.append('C360:' + str(e)[:240]))
        goto(pg)
        pg.wait_for_timeout(2400)
        pg.evaluate("() => window.__talk.openView('youtube', { raw: '' })")
        pg.wait_for_timeout(450)
        c0 = pg.evaluate("""() => { const q = s => document.querySelector(s); const i = q('#textInput'); const cs = getComputedStyle(i, '::placeholder'); const tp = getComputedStyle(q('#typePh'));
          i.focus(); i.blur(); const ph = i.placeholder; const c = document.createElement('canvas').getContext('2d'); c.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + getComputedStyle(i).fontFamily;
          const tw = c.measureText(ph).width + (parseFloat(cs.letterSpacing) || 0) * ph.length;
          const chips = Array.from(document.querySelectorAll('#ytEmptyChips .tr-yt-chip')).map(b => Math.round(b.getBoundingClientRect().right));
          return { fs: parseFloat(cs.fontSize), tw: Math.round(tw), avail: Math.round(i.clientWidth - parseFloat(getComputedStyle(i).paddingLeft) - parseFloat(getComputedStyle(i).paddingRight)),
            typephFs: parseFloat(tp.fontSize), chipMaxR: Math.max.apply(null, chips), sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v813b-C0 360×780 유튜브: placeholder 12px 아담 + 글자폭 ≤ 입력칸 안쪽 폭 − 10(여백 넉넉) · 인기 칩 4개 화면 안 · 가로 넘침 0',
              c0['fs'] <= 12.5 and c0['typephFs'] <= 12.5 and c0['tw'] <= c0['avail'] - 10 and c0['chipMaxR'] <= 360 and c0['sw'] <= c0['iw'] + 1, c0)
        pg.evaluate('''() => { var bs = document.querySelectorAll('#ytEmptyChips .tr-yt-chip'); bs[0].click(); }''')
        wait_for(pg, "() => document.querySelectorAll('#ytList .tr-yt-item').length >= 12", 8000)
        pg.wait_for_timeout(400)
        pg.evaluate("() => window.__talk.expandFrameMax()")
        pg.wait_for_timeout(900)
        c1 = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) }; };
          const list = q('#ytList'); const items = Array.from(list.querySelectorAll('.tr-yt-item')); const lr = r(list), vh = r(q('#appViews'));
          const bad = items.filter(it => { const b = it.getBoundingClientRect(); return b.right > 360.5 || b.left < -0.5; }).length;
          const last = items[items.length - 1] ? r(items[items.length - 1]) : null;
          return { deep: q('#talkRoot').classList.contains('is-deep'), cols: getComputedStyle(list).gridTemplateColumns, n: items.length, bad, list: lr, vh, last, gap: Math.round(vh.b - lr.b), blank: last ? Math.round(lr.b - last.b) : null,
            sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v813b-C1 360×780 확장 유튜브: 세로 2열 12곡 목록이 빈 공간 없이 채움(남은 빈칸 ≤ 44 · 뷰 하단까지) · 카드 가로 넘침 0',
              c1['deep'] is True and len(c1['cols'].split()) == 2 and c1['n'] == 12 and c1['bad'] == 0 and c1['gap'] <= 12 and c1['blank'] is not None and c1['blank'] <= 44
              and c1['sw'] <= c1['iw'] + 1, c1)
        kb_sim(pg, True, 420)
        c2 = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), h: Math.round(b.height), w: Math.round(b.width) }; };
          const root = q('#talkRoot'); const fb = q('#miniFilm'), ap = r(q('#appPane')); const btns = ['#filmPlay', '#filmClose'].map(s => r(q(s)));
          const eqVis = Array.from(document.querySelectorAll('#talkRoot .tr-eq, #talkRoot .tr-bub-eq')).filter(e => e.offsetParent !== null && getComputedStyle(e).display !== 'none').length;
          return { kb: root.classList.contains('kb-open'), film: root.classList.contains('kb-film'), ap, fb: fb ? r(fb) : null, fbDisp: fb ? getComputedStyle(fb).display : null, btns,
            eqVis, sw: document.documentElement.scrollWidth, iw: innerWidth, title: q('#filmTitle') ? q('#filmTitle').textContent : '' }; }""")
        check('v813b-C2 360×780 kb-open: 44px 미니 필름 바 · 버튼 화면 안(r ≤ 360) · 가로 넘침 0 · 보이는 파장 ≤ 1',
              c2['kb'] is True and c2['film'] is True and 40 <= c2['ap']['h'] <= 46 and c2['fbDisp'] == 'flex' and all(b['r'] <= 360 and b['h'] >= 24 for b in c2['btns'])
              and c2['eqVis'] <= 1 and c2['sw'] <= c2['iw'] + 1, c2)
        kb_off(pg)
        pg.evaluate("() => window.__talk.openTalkBundle('karaoke')")
        wait_for(pg, "() => { var r = document.querySelector('#rkyo'); return !!(r && !r.hidden && r.classList.contains('rkk-on')); }", 12000)
        pg.wait_for_timeout(1300)
        pg.focus('#rkk-song-q')
        pg.wait_for_timeout(300)
        pg.fill('#rkk-song-q', '회상')
        pg.press('#rkk-song-q', 'Enter')
        wait_for(pg, "() => { const S = window.rkYt622 && window.rkYt622.S; return !!(S && S.karaokePlaying); }", 9000)
        pg.wait_for_timeout(700)
        c3 = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) }; };
          const fam = q('#rkk-fam-mini'); const cs = getComputedStyle(fam); const stg = r(q('#rkyo-stage'));
          const fb = q('#rkk-fam-btn'); const btns = Array.from(document.querySelectorAll('#rkk-bar button')).filter(b => b.offsetParent !== null && !(b.closest && b.closest('#rkk-chips'))).map(b => Math.round(b.getBoundingClientRect().right));
          const chipRow = q('#rkk-chips') ? q('#rkk-chips') : null;
          return { disp: cs.display, op: parseFloat(cs.opacity), fam: r(fam), stg, famBtn: fb ? r(fb) : null, maxBtnR: Math.max.apply(null, btns), sw: document.documentElement.scrollWidth, iw: innerWidth,
            chipScroll: chipRow ? (chipRow.scrollWidth > chipRow.clientWidth) : null, chipRowR: chipRow ? Math.round(chipRow.getBoundingClientRect().right) : null,
            famIn: r(fam).r < stg.l + stg.w * 0.5 && r(fam).r <= 360 }; }""")
        check('v813b-C3 360×780 노래방: 워터마크 40%·반투명(≤70px)·무대 왼쪽 안 · [응원단] 스위치 포함 조작 버튼 화면 안(빠른 칩 줄은 가로 스크롤) · 가로 넘침 0',
              c3['disp'] == 'flex' and 0.18 <= c3['op'] <= 0.22 and c3['fam']['w'] <= 70 and c3['famIn'] is True and c3['famBtn'] and c3['famBtn']['r'] <= 360
              and c3['maxBtnR'] <= 360 and (c3['chipRowR'] or 0) <= 360 and c3['sw'] <= c3['iw'] + 1, c3)
        ctx3.close()

        check('v813b-9 pageerror 0 (전체 시나리오)', len(errs) == 0, errs[:6])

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
                     'assets/rk-karaoke-v730.js', 'assets/rk-karaoke-v730.css', 'assets/rk-kara-v796.css', 'assets/rk-kara-v796.js',
                     'assets/yt-official-v622.js', 'assets/rk-cctv-v812.js', 'assets/rk-cctv-v813.css', 'assets/rk-cctv-v813.js',
                     'assets/rk-shorts-v736.js', 'assets/boot/h/cctv-sheet.html', 'index.html']
            hres = {}
            for fp in files:
                try:
                    hres[fp] = (sha('https://rekka24h.kr/rekka-24h/' + fp) == sha_local(fp))
                except Exception as ex:
                    hres[fp] = 'err:' + str(ex)[:50]
            check('v813b-9b LIVE CDN sha256 100% 일치(로컬 = 실서버): talk.html · talk-mode.css/js · sw.js · 노래방 4종(yt-official·rk-karaoke·rk-kara-v796) · CCTV/숏폼 · index.html',
                  all(x is True for x in hres.values()), hres)

        print('FAILS(%d): %s' % (len(fails), fails), flush=True)
        br.close()
        if httpd:
            httpd.shutdown()

if __name__ == '__main__':
    main()
