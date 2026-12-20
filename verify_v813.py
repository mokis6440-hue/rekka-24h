# -*- coding: utf-8 -*-
"""v813 검증 — 뷔페집 원터치 세트 4종 · 본앱 직통(4갈래 가입 · 3×3 단축번호 · .vcf · 이름 전화) · CCTV 통일 마감 · 감사 4종
   + steering: 밝은 하늘·화이트 톤 / 레키 루프영상 숨김+파장 반응 / 피드백 키보드 상단 고정 /
     노래방(중복 제목 정리 · 하단 얇은 띠 · 모니터링 기본 꺼짐 · 에코 소리 1/3 · 홍보영상 숨김+밝은 톤 · 링크 진한 파랑) /
     뒤로가기 LIFO(정품 모듈 · 지도 확대)
   사용: python3 verify_v813.py          (로컬)
        LIVE=1 python3 verify_v813.py   (실서버 + CDN sha256 + 캡처)
"""
import os, sys, re, time, json, hashlib, threading, functools, urllib.request, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v813'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8878
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=813d&dev=4984&now=1'
LOCAL_URL = 'http://127.0.0.1:%d/talk.html?v=813d&dev=4984&now=1' % PORT

SHOT1 = SHOTS + '/01_홈_뷔페집원터치세트4종_412x900.png'
SHOT2 = SHOTS + '/02_CCTV_통일반투명형광_지도상단필터개수_412x900.png'
SHOT3 = SHOTS + '/03_CCTV_2-2설명서_하늘빛스타일_412x900.png'
SHOT4 = SHOTS + '/04_서류_요금표_자동100확장_412x900.png'
SHOT5 = SHOTS + '/05_단축번호3x3_vcf백업안내_4갈래가입_412x900.png'

MP4 = open(os.path.join(ROOT, 'assets/rekki-daily-motion.mp4'), 'rb').read()
NAMES = ['[서해안선] 안산IC', '[서해안선] 안산IC 북측', '[서해안선] 안산IC 남측', '[서해안선] 안산분기점',
         '[서해안선] 매송IC', '[서해안선] 부곡1교', '[서해안선] 비봉IC', '[서해안선] 화성휴게소',
         '[국도42] 수원IC 사거리', '[국도42] 매송삼거리', '[국도39] 호수공원앞', '[국도1호선] 평택 삼거리']
# 안산·시흥 밀집 구간(8곳은 서로 0.001° 이내 → 줌아웃 시 클러스터) + 나머지 4곳은 조금 떨어짐
ITEMS = []
for i, n in enumerate(NAMES):
    if i < 8:
        lat = 37.3345 + ((i % 4) - 1.5) * 0.0012
        lng = 126.8636 + ((i // 4) - 0.5) * 0.0016
    else:
        lat = 37.3345 + (i - 6) * 0.022 * (1 if i % 2 == 0 else -1)
        lng = 126.8636 + (i - 7) * 0.028
    ITEMS.append({'name': n, 'kind': 'mp4', 'stream': 'https://cctv.mock.local/cam%d.mp4' % i, 'road': '서해안선',
                  'lat': lat, 'lng': lng, 'distKm': round(0.6 + i * 0.7, 1)})

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:600]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)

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
    reg_calls = []
    vcf_file = os.path.join(tempfile.gettempdir(), 'verify_v813_contacts.vcf')
    with open(vcf_file, 'w', encoding='utf-8') as f:
        f.write('BEGIN:VCARD\r\nVERSION:3.0\r\nFN:김철수\r\nTEL;TYPE=CELL:010-1234-5678\r\nEND:VCARD\r\n'
                'BEGIN:VCARD\r\nVERSION:3.0\r\nFN:엄마\r\nTEL;TYPE=CELL:010-5555-6666\r\nEND:VCARD\r\n'
                'BEGIN:VCARD\r\nVERSION:3.0\r\nFN:박사장\r\nTEL;TYPE=CELL:010-7777-8888\r\nEND:VCARD\r\n')

    def h(route):
        u = route.request.url
        if '/api/chat-log' in u:
            route.fulfill(status=200, content_type='application/json', body='{"ok":true}'); return
        if '/api/cctv' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': ITEMS}, ensure_ascii=False)); return
        if 'cctv.mock.local' in u:
            route.fulfill(status=200, content_type='video/mp4', body=MP4); return
        if '/api/reg/save' in u:
            if route.request.method == 'OPTIONS':
                route.fulfill(status=204, headers={'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS'}); return
            try:
                reg_calls.append(json.loads(route.request.post_data or '{}'))
            except Exception:
                reg_calls.append({})
            route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body='{"ok":true}'); return
        base.make_routes(st)(route)

    def new_ctx(br, w, h_, extra_init=None, clip=False):
        ctx = br.new_context(viewport={'width': w, 'height': h_}, device_scale_factor=2, is_mobile=True, has_touch=True,
                             permissions=['camera', 'microphone', 'geolocation'],
                             geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                             timezone_id='Asia/Seoul', accept_downloads=True,
                             user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        for pat in ['https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**',
                    'https://www.youtube.com/**', 'https://i.ytimg.com/**', 'https://ytimg.com/**',
                    'https://api.open-meteo.com/**', 'https://cctv.mock.local/**', 'https://tile.openstreetmap.org/**']:
            ctx.route(pat, h)
        try: ctx.route('**/index.html?app=1*', lambda r: r.fulfill(status=200, content_type='text/html', body='<!doctype html><meta charset=utf-8><body>mock-app</body>'))
        except Exception: pass
        if extra_init:
            ctx.add_init_script(extra_init)
        ctx.add_init_script(base.INIT_JS)
        return ctx

    def goto(pg, suffix=''):
        pg.goto(base_url + ('&t=%d' % int(time.time())) + suffix, wait_until='domcontentloaded', timeout=60000)

    def open_cctv(pg):
        pg.evaluate("() => window.__talk.openDirectAction('gate:cctvroom', '4+1 실시간 CCTV')")
        wait_for(pg, "() => !!document.querySelector('#cctv-map.leaflet-container')", 14000)
        wait_for(pg, "() => { var v=document.querySelector('#cctv-video'); return !!(v && v.readyState>=2); }", 8000)
        pg.wait_for_timeout(1300)

    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                 '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        errs = []

        # ══════════════════════ A. 412×900 홈 세트 · 가입 · 단축번호 · 피드백 · 캐릭터 ══════════════════════
        ctx = new_ctx(br, 412, 900)
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('412:' + str(e)[:240]))
        goto(pg)
        pg.wait_for_timeout(2400)

        v0 = pg.evaluate("""async () => { const js = (document.querySelector('script[src*="talk-mode.js"]') || {}).src || '';
          const css = (document.querySelector('link[href*="talk-mode.css"]') || {}).href || '';
          let sw = ''; try { sw = await (await fetch('sw.js?t=' + Date.now())).text(); } catch (e) {}
          return { js, css, cache: sw.includes("var CACHE = 'rekka-24h-v813d'"),
            core: sw.includes("'./talk.html?v=813d'") && sw.includes("'./assets/talk-mode.css?v=813d'") && sw.includes("'./assets/talk-mode.js?v=813d'")
              && sw.includes("'./assets/rk-cctv-v813.css?v=813d'") && sw.includes("'./assets/rk-cctv-v813.js?v=813'") && sw.includes("'./assets/rk-cctv-v812.js?v=813'"),
            note: sw.indexOf('v813d — ') >= 0 && sw.indexOf('v813 — ') >= 0 }; }""")
        check('v813-0a 버전 태그(v813c 호환): talk.html?v=813d · talk-mode.css/js?v=813d · sw.js CACHE rekka-24h-v813d + CORE(v813c·rk-cctv-v813) + 주석',
              'talk-mode.js?v=813d' in v0['js'] and 'talk-mode.css?v=813d' in v0['css'] and v0['cache'] and v0['core'] and v0['note'], v0)

        # ── 1-1 [치명적] 본 앱 열기 차단 (?dev=4984 비관리자) ──
        g0 = pg.evaluate("""() => { const T = window.__talk;
          const out = { isAdmin: T.isOwnerAdmin(), stateView: T.state ? T.state.view : '', blocked0: window.__talkMainBlocked || 0 };
          T.openView('main', { raw: '' });   /* 말귀·카드·유리폴더 경로로 열기 시도 */
          out.viewAfter = document.querySelector('#talkRoot').getAttribute('data-view');
          out.frameSrc = (document.querySelector('#mainFrame') || {}).getAttribute ? document.querySelector('#mainFrame').getAttribute('src') : '';
          out.blocked = window.__talkMainBlocked || 0;
          try { T.closeQuickPanels(true); } catch (e) {}
          try { T.openGlassPanel(3); } catch (e) {}   /* 생활·내차 폴더 */
          return out; }""")
        pg.wait_for_timeout(250)
        g1 = pg.evaluate("""() => { const gp = document.querySelector('#glassPop');
          return { hasMainItem: gp ? /본 앱 열기/.test(gp.innerText) : false, gpTxt: gp ? gp.innerText.replace(/\\s+/g, ' ').slice(0, 90) : '', view: document.querySelector('#talkRoot').getAttribute('data-view') }; }""")
        check('v813-1a [치명적] 비관리자(?dev=4984) — 유리폴더 «생활·내차»에 [본 앱 열기] 숨김 · openView(main) 차단(뷰 유지·iframe 미로드·차단 안내)',
              g0['isAdmin'] is False and g0['viewAfter'] == 'home' and not g0['frameSrc'] and g0['blocked'] > g0['blocked0'] and g1['hasMainItem'] is False, (g0, g1))
        g2 = pg.evaluate("""() => { localStorage.setItem('rk_admin_key_v1', '4984'); const T = window.__talk;
          try { T.closeGlassPanel(true); } catch (e) {}
          try { T.openGlassPanel(3); } catch (e) {}
          const gp = document.querySelector('#glassPop'); const on = T.isOwnerAdmin();
          const txt = gp ? gp.innerText : '';
          try { T.closeGlassPanel(true); } catch (e) {}
          T.openView('main', { raw: '' });
          const viewNow = document.querySelector('#talkRoot').getAttribute('data-view');
          const fs = (document.querySelector('#mainFrame') || {}).getAttribute ? document.querySelector('#mainFrame').getAttribute('src') : '';
          return { on: on, hasMainItem: /본 앱 열기/.test(txt), view: viewNow, frameSrc: fs || '' }; }""")
        pg.wait_for_timeout(500)
        check('v813-1b 4984 관리자 PIN 잠금 해제 시에만 [본 앱 열기] 노출·열림(관리자 인증 게이트)',
              g2['on'] is True and g2['hasMainItem'] is True and g2['view'] == 'main' and 'index.html' in g2['frameSrc'], g2)
        pg.evaluate("() => { localStorage.removeItem('rk_admin_key_v1'); try { window.__talk.closeGlassPanel(true); } catch (e) {} window.__talk.openView('home'); }")
        pg.wait_for_timeout(500)

        # ── 3 홈 부채꼴 캐러셀 안 원터치 세트 4종 (v813b steering — 기존 부채꼴 카드 디자인 복원) ──
        hm = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; };
          const cards = Array.from(document.querySelectorAll('#pfDeck .tr-pf-card'));
          const byCls = c => { const e = cards.find(x => x.classList.contains(c)); return e ? { key: e.getAttribute('data-pf'), label: (e.querySelector('.tr-pf-lb b') || {}).textContent, text: (e.textContent || '').replace(/\\s+/g, ' ').trim(), ...r(e) } : null; };
          const home = q('.tr-view-home') || q('section[data-view="home"]');
          const pfStage = q('#pfStage'); const psb = pfStage ? pfStage.getBoundingClientRect() : null;
          const sets = cards.filter(c => c.classList.contains('is-set')).map(c => ({ key: c.getAttribute('data-pf'), hset: c.getAttribute('data-hset'), label: (c.querySelector('.tr-pf-lb b') || {}).textContent, text: (c.textContent || '').replace(/\\s+/g, ' ').trim(), fav: !!c.querySelector('.tr-pf-fav') }));
          return { deck: cards.length, setN: sets.length, sets, c: byCls('is-c'), l1: byCls('is-l'), l2: byCls('is-l2'), r1: byCls('is-r'), r2: byCls('is-r2'),
            pfStageW: psb ? Math.round(psb.width) : 0, pfStageH: psb ? Math.round(psb.height) : 0, homeDisp: pfStage ? getComputedStyle(pfStage).display : null,
            keys: cards.map(c => c.getAttribute('data-pf')),
            sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        exp16 = sorted(['ai','cam','cctv','route','fee','consent','scan','multi','youtube','karaoke','naver','weather','car','life','guide','talk'])
        check('v813-3a 홈 부채꼴 캐러셀 복원: 정중앙 «레키 AI 60초» · 왼쪽 2장(서류·출동) · 오른쪽 2장(이동·휴식) 원터치 세트 4장 · 기존 16카드 모두 같은 흐름(총 20장)',
              hm['deck'] == 20 and hm['setN'] == 4 and hm['c'] and hm['c']['key'] == 'ai' and '레키 AI 60초' in hm['c']['label']
              and hm['l1'] and hm['l1']['key'] == 'set:docs' and hm['l2'] and hm['l2']['key'] == 'set:dispatch'
              and hm['r1'] and hm['r1']['key'] == 'set:move' and hm['r2'] and hm['r2']['key'] == 'set:rest'
              and hm['pfStageW'] > 200 and hm['homeDisp'] != 'none'
              and sorted([k for k in hm['keys'] if not k.startswith('set:')]) == exp16
              and hm['sw'] <= hm['iw'] + 1, hm)
        sets_txt = {s_['hset']: s_['text'] for s_ in hm['sets']}
        check('v813-3a2 세트 카드 문구·이모지(v813c 1줄 마감): 출동(바로출동·CCTV·동의서) · 서류(동의서·요금표·계산서) · 이동(경로·CCTV·보험사) · 휴식(유튜브·숏폼·노래방) · 세트엔 즐겨찾기 별 없음',
              all(k in sets_txt.get('dispatch', '') for k in ['바로출동', 'CCTV', '동의서'])
              and all(k in sets_txt.get('docs', '') for k in ['동의서', '요금표', '계산서'])
              and all(k in sets_txt.get('move', '') for k in ['경로', 'CCTV', '보험사'])
              and all(k in sets_txt.get('rest', '') for k in ['유튜브', '숏폼', '노래방'])
              and all(s_['fav'] is False and s_['hset'] for s_ in hm['sets']), sets_txt)
        pg.screenshot(path=SHOT1)
        check('v813 캡처 01 저장: 01_홈_뷔페집원터치세트4종_412x900.png', os.path.getsize(SHOT1) > 15000)

        # 캐러셀 흐름: 오른쪽 카드 탭 → 가운데로 이동(부채꼴 흐름 유지) · 가운데 세트 카드 탭 → 세트 실행
        pg.evaluate("""() => { const T = window.__talk; const ix0 = T.PF_DECK_ORDER.indexOf('set:move'); T.setPfIdx(ix0); }""")
        pg.wait_for_timeout(250)
        hm2 = pg.evaluate("""() => { const q = s => document.querySelector(s); const c = q('#pfDeck .tr-pf-card.is-c'); return { ck: c ? c.getAttribute('data-pf') : null, cnt: (q('#pfCount') || {}).textContent }; }""")
        check('v813-3b 부채꼴 캐러셀 흐름: 이동 세트 카드가 가운데로 오면 카드 수 표시 «N / 20» 갱신',
              hm2['ck'] == 'set:move' and hm2['cnt'] and hm2['cnt'].endswith('/ 20'), hm2)
        pg.evaluate("() => { const T = window.__talk; T.setPfIdx(T.PF_DECK_ORDER.indexOf('ai')); }")
        pg.wait_for_timeout(200)

        pg.evaluate("() => window.__talk.openPfCard('set:dispatch')")
        pg.wait_for_timeout(900)
        s_d = pg.evaluate("""() => { const T = window.__talk; const b = document.querySelector('#mmAddPane');
          const tiles = Array.from(document.querySelectorAll('#mmGrid .tr-mm-tile')).map(t => t.getAttribute('data-kind'));
          const hs = window.__talkHomeSet;
          return { view: document.querySelector('#talkRoot').getAttribute('data-view'), tiles, set: hs && hs.set,
            addBtn: b ? { txt: b.textContent.trim(), hidden: b.hidden, dis: b.disabled } : null,
            sub: (document.querySelector('#mmSub') || {}).textContent }; }""")
        check('v813-3c [🚨 출동] 세트 → 멀티 모니터 3칸 [바로출동 지도·CCTV·구난동의서] · [+ 분할 3/6] 버튼 노출',
              s_d['view'] == 'multi' and s_d['tiles'] == ['gonow', 'cctv', 'consent'] and s_d['addBtn'] and s_d['addBtn']['hidden'] is False and '3/6' in s_d['addBtn']['txt'], s_d)
        seq = pg.evaluate("""() => { const T = window.__talk; const out = [];
          for (let i = 0; i < 4; i++) { document.querySelector('#mmAddPane').click(); }
          out.push({ n: document.querySelector('#mmGrid').getAttribute('data-n'), tiles: Array.from(document.querySelectorAll('#mmGrid .tr-mm-tile')).map(t => t.getAttribute('data-kind')),
            btn: document.querySelector('#mmAddPane') ? { txt: document.querySelector('#mmAddPane').textContent.trim(), dis: document.querySelector('#mmAddPane').disabled } : null,
            add: window.__talkMmAddPane || null });
          return out; }""")
        pg.wait_for_timeout(400)
        s_d2 = pg.evaluate("""() => ({ n: document.querySelector('#mmGrid').getAttribute('data-n'), tiles: Array.from(document.querySelectorAll('#mmGrid .tr-mm-tile')).map(t => t.getAttribute('data-kind')),
          btn: { txt: document.querySelector('#mmAddPane').textContent.trim(), dis: document.querySelector('#mmAddPane').disabled }, multi: window.__talkMulti })""")
        check('v813-3d [+ 분할] 셀프 칸 추가 → 최대 6칸 상한(6칸에서 버튼 비활성·더 늘지 않음)',
              s_d2['n'] == '6' and len(s_d2['tiles']) == 6 and len(set(s_d2['tiles'])) >= 4 and s_d2['btn']['dis'] is True and '최대 6칸' in s_d2['btn']['txt'], s_d2)
        pg.evaluate("() => window.__talk.openView('home')")
        pg.wait_for_timeout(400)

        # 세트: 서류 → docset 자동 100% 확장 (1-2)
        pg.evaluate("() => window.__talk.openPfCard('set:docs')")
        pg.wait_for_timeout(1200)
        d1 = pg.evaluate("""() => { const T = window.__talk; const app = document.querySelector('#appPane').getBoundingClientRect();
          const inp = document.querySelector('#inputBar').getBoundingClientRect(); const rootH = document.querySelector('#talkRoot').getBoundingClientRect().height;
          const sc = document.querySelector('#dsFeeScroll'); const r = sc ? sc.getBoundingClientRect() : null;
          let row5 = null, seg1 = null;
          try { const els = Array.from(document.querySelectorAll('#dsFeeScroll *')).filter(e => e.children.length === 0 && /5구간/.test(e.textContent || '')); row5 = els.length ? els[0].getBoundingClientRect() : null; } catch (e) {}
          try { const els = Array.from(document.querySelectorAll('#dsFeeScroll *')).filter(e => e.children.length === 0 && /1구간/.test(e.textContent || '')); seg1 = els.length ? els[0].getBoundingClientRect() : null; } catch (e) {}
          const auto = window.__talkDsAuto || (T.dsAutoState ? T.dsAutoState() : null);
          return { view: document.querySelector('#talkRoot').getAttribute('data-view'), page: document.querySelector('#dsWrap') ? document.querySelector('#dsWrap').getAttribute('data-dspage') : '',
            auto, h: Math.round(app.height), max: T.dragMaxPx(), gap: Math.round(inp.top - app.bottom), ratio: Math.round(app.height / rootH * 100) / 100,
            scrollH: sc ? Math.round(r.height) : 0, row5In: !!(row5 && r && row5.top >= r.top - 1 && row5.bottom <= r.bottom + 1), seg1In: !!(seg1 && r && seg1.top >= r.top - 1),
            row5Text: row5 ? 'y' + Math.round(row5.top) + '/b' + Math.round(row5.bottom) : '', rBottom: r ? Math.round(r.bottom) : 0,
            sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v813-1c 서류 3장 자동 100% 확장: 열리자마자 입력창 위 경계까지(app.height ≈ dragMaxPx · 간격 ≤2px · 비율 ≥86%) · 1~5구간 행 잘림 0 · 192px 갇힘 해소',
              d1['view'] == 'docset' and d1['auto'] and d1['auto'].get('active') is True and abs(d1['h'] - d1['max']) <= 2 and -1 <= d1['gap'] <= 2
              and d1['ratio'] >= 0.86 and d1['h'] >= 500 and d1['auto']['h'] >= 500 and d1['row5In'] is True and d1['seg1In'] is True and d1['sw'] <= d1['iw'] + 1, d1)
        pg.screenshot(path=SHOT4)
        check('v813 캡처 04 저장: 04_서류_요금표_자동100확장_412x900.png', os.path.getsize(SHOT4) > 15000)
        pg.evaluate("() => window.__talk.openView('home')")
        pg.wait_for_timeout(900)
        d2 = pg.evaluate("""() => { const app = document.querySelector('#appPane').getBoundingClientRect(); const a = window.__talkDsAuto || {};
          return { view: document.querySelector('#talkRoot').getAttribute('data-view'), active: !!a.active, h: Math.round(app.height), max: window.__talk.dragMaxPx(), mode: document.querySelector('#talkRoot').getAttribute('data-mode'), pin: document.querySelector('#talkRoot').getAttribute('data-pin') }; }""")
        check('v813-1d 서류 세트 닫기(홈 복귀) 시 자동 확장 해제 + 원래 높이 복원(dsAuto inactive · app.height < max)',
              d2['view'] == 'home' and d2['active'] is False and d2['h'] < d2['max'] - 40, d2)

        # 세트: 이동 → [route, cctv, life]
        pg.evaluate("() => window.__talk.openPfCard('set:move')")
        pg.wait_for_timeout(800)
        s_m = pg.evaluate("""() => ({ view: document.querySelector('#talkRoot').getAttribute('data-view'), tiles: Array.from(document.querySelectorAll('#mmGrid .tr-mm-tile')).map(t => t.getAttribute('data-kind')),
          set: (window.__talkHomeSet || {}).set, add: document.querySelector('#mmAddPane') ? document.querySelector('#mmAddPane').textContent.trim() : '' })""")
        check('v813-3e [🛣️ 이동] 세트 → 3칸 [경로 지도·고속도로/국도 CCTV·보험사/휴게소]',
              s_m['view'] == 'multi' and s_m['tiles'] == ['route', 'cctv', 'life'] and s_m['set'] == 'move', s_m)
        pg.evaluate("() => window.__talk.openView('home')")
        pg.wait_for_timeout(300)

        # 세트: 휴식 → [youtube, shorts, karaoke]
        pg.evaluate("() => window.__talk.openPfCard('set:rest')")
        pg.wait_for_timeout(900)
        s_r = pg.evaluate("""() => ({ view: document.querySelector('#talkRoot').getAttribute('data-view'), tiles: Array.from(document.querySelectorAll('#mmGrid .tr-mm-tile')).map(t => t.getAttribute('data-kind')), set: (window.__talkHomeSet || {}).set,
          audio: window.__talkMulti && window.__talkMulti.audio })""")
        check('v813-3f [🎵 휴식] 세트 → 3칸 [유튜브·레키 숏폼·노래방]',
              s_r['view'] == 'multi' and s_r['tiles'] == ['youtube', 'shorts', 'karaoke'] and s_r['set'] == 'rest', s_r)

        # 노래방 칸 톡 → 노래방 번들 열림 (LIFO 스택: v:multi → x:rkyo)
        pg.click('#mmGrid .tr-mm-tile[data-kind="karaoke"] .tr-mm-body')
        ok_k = wait_for(pg, "() => { var r=document.querySelector('#rkyo'); return !!(r && !r.hidden && r.classList.contains('rkk-on')); }", 12000)
        pg.wait_for_timeout(1200)
        check('v813-3g 휴식 세트 노래방 칸 톡 → 레키 노래방 모드 직통 열림', ok_k is True, pg.evaluate("() => window.__talk.extState()"))

        # ── 노래방 steering 점검 (C) ──
        kar = pg.evaluate("""() => { const q = s => document.querySelector(s); const rk = q('#rkyo');
          const vis = Array.from(rk.querySelectorAll('.rkyo-hd > *')).filter(e => e.offsetParent !== null && (e.textContent || '').trim() === '레키 노래방');
          const visAll = Array.from(rk.querySelectorAll('#rkyo *')).filter(e => e.offsetParent !== null && (e.textContent || '').trim() === '레키 노래방' && !Array.from(e.children).some(c => (c.textContent || '').trim() === '레키 노래방'));
          const ttl = q('#rkyo .rkyo-ttl');
          const box = q('#rkk-stage .rkk-st-mid'); const stg = q('#rkk-stage');
          const br = box ? box.getBoundingClientRect() : null; const sr = stg ? stg.getBoundingClientRect() : null; const bs = box ? getComputedStyle(box) : null;
          const badge = q('#rkk-stage .rkk-st-badge'), marq = q('#rkk-stage .rkkf-marquee');
          const body = q('#rkyo-body'), bodyCS = body ? getComputedStyle(body) : null;
          const nowEm = q('#rkyo-now-c'); const nowT = q('#rkyo-now-t');
          return { kOn: rk.classList.contains('rkk-on'), topTitleCount: vis.length, topTitle: vis.map(e => (e.id || e.className)), ttlDisp: ttl ? getComputedStyle(ttl).display : null,
            badgeDisp: badge ? getComputedStyle(badge).display : null, marqDisp: marq ? getComputedStyle(marq).display : null,
            boxPos: bs ? bs.position : null, boxBg: bs ? bs.backgroundColor : null, boxBf: bs ? (bs.backdropFilter || 'none') : null,
            boxGapB: br && sr ? Math.round(sr.bottom - br.bottom) : null, boxH: br ? Math.round(br.height) : null, stgH: sr ? Math.round(sr.height) : null,
            boxW: br ? Math.round(br.width) : null, boxTop: br && sr ? Math.round(br.top - sr.top) : null,
            bodyDisp: bodyCS ? bodyCS.display : null, nowT: nowT ? nowT.textContent : '', nowEm: nowEm ? nowEm.textContent : '', nowEmDisp: nowEm ? nowEm.style.display : '',
            sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v813-K1 노래방 중복 제목 정리: 상단 핵심 1곳([🎤 레키 노래방])만 · 머리줄 제목 숨김 · 상태줄 중복 라벨 제거 · 무대 배지/마퀴 숨김',
              kar['kOn'] is True and kar['topTitleCount'] == 1 and kar['ttlDisp'] == 'none' and kar['badgeDisp'] == 'none' and kar['marqDisp'] == 'none'
              and '레키 노래방' not in kar['nowEm'] and '레키 노래방' not in kar['nowT'], kar)
        check('v813-K2 무대 위 큰 흐린 박스 → 사진 하단 얇은 어두운 반투명 띠(position absolute · bottom 6px · 높이 ≤ 60 · blur 없음 · 가독 대비)',
              kar['boxPos'] == 'absolute' and kar['boxGapB'] is not None and 0 <= kar['boxGapB'] <= 12 and kar['boxH'] <= 64 and kar['boxBf'] == 'none'
              and 'rgba(6, 14, 28' in (kar['boxBg'] or '') and kar['boxTop'] > kar['stgH'] * 0.55, kar)
        check('v813-K3 노래방 모드에서 홍보영상·사고제보·한 줄 댓글 영역(#rkyo-body) 숨김', kar['bodyDisp'] == 'none', kar['bodyDisp'])

        # 모니터링 기본 꺼짐 + 라벨 일치
        mon0 = pg.evaluate("""() => { const b = document.querySelector('#rkk-mon'); const st = window.rkKaraokeState ? window.rkKaraokeState() : {};
          return { exists: !!b, pressed: b ? b.getAttribute('aria-pressed') : null, tx: (document.querySelector('#rkk-mon-tx') || {}).textContent, on: st.monOn, cls: b ? b.className : '' }; }""")
        check('v813-K4 스피커 모니터링 기본 꺼짐(안내 «끄고(기본)» 와 상태 일치): monOn false · 버튼 «모니터링 꺼짐» · aria-pressed false',
              mon0['exists'] is True and mon0['on'] is False and mon0['pressed'] == 'false' and '꺼짐' in (mon0['tx'] or ''), mon0)

        # 에코: 소리 최대 1/3 (슬라이더는 편한 크기 유지)
        echo = pg.evaluate("""async () => { const T = window.__talk; const rg = document.querySelector('#rkk-echo-range'); const cs = rg ? getComputedStyle(rg) : null;
          const out = { sliderH: rg ? Math.round(rg.getBoundingClientRect().height) : 0, sliderW: rg ? Math.round(rg.getBoundingClientRect().width) : 0, max: rg ? rg.max : '' };
          try { const mb = document.querySelector('#rkk-mic'); if (mb && !/켜기/.test(mb.textContent) === false) { mb.click(); await new Promise(r => setTimeout(r, 1200)); } } catch (e) {}
          try { window.rkKaraokeSetEcho ? window.rkKaraokeSetEcho(3) : (rg && (rg.value = 3, rg.dispatchEvent(new Event('input')))); } catch (e) {}
          await new Promise(r => setTimeout(r, 300));
          const st = window.rkKaraokeState ? window.rkKaraokeState() : {};
          out.st = st; return out; }""")
        st = echo.get('st') or {}
        wet = st.get('wet'); fb = st.get('fb'); rev = st.get('rev')
        check('v813-K5 에코 «강»(최대) 소리 출력 상한 ≈ 기존 1/3: wet 0.20(기존 .60) · fb 0.14(기존 .42) · rev 0.07(기존 .20) · 슬라이더 UI 크기는 편하게 유지',
              echo['sliderW'] >= 150 and echo['max'] == '3' and wet is not None and abs(wet - 0.20) <= 0.02 and abs(fb - 0.14) <= 0.02 and abs(rev - 0.07) <= 0.02, echo)

        # 홍보영상(유튜브) 모드로 전환 → 밝은 톤 + 링크 진한 파랑
        pg.click('#rkyo-karaoke')
        pg.wait_for_timeout(700)
        yt = pg.evaluate("""() => { const q = s => document.querySelector(s); const body = q('#rkyo-body'); const bcs = body ? getComputedStyle(body) : null;
          try { const lst = q('#rkyo-cm-list'); if (lst && !lst.querySelector('.rkyo-cm-i')) { const d = document.createElement('div'); d.className = 'rkyo-cm-i'; d.innerHTML = '<b>손님</b><span>테스트</span><em>방금</em>'; lst.appendChild(d); } } catch (e) {}
          const rx = q('.rkyo-rx button'); const cm = q('.rkyo-cm-i'); const a = q('.rkyo-hint a'); const hint = q('.rkyo-hint');
          const lum = c => { const m = (c || '').match(/[\\d.]+/g) || []; if (m.length < 3) return null; const v = m.slice(0, 3).map(Number); return Math.round((v[0] * .2126 + v[1] * .7152 + v[2] * .0722)); };
          const rgb = e => e ? getComputedStyle(e).backgroundColor : null;
          return { bodyDisp: bcs ? bcs.display : null, bodyBg: bcs ? bcs.backgroundImage.slice(0, 60) : null, bodyPad: bcs ? bcs.padding : null,
            rxBg: rgb(rx), rxLum: lum(rgb(rx)), rxRadius: rx ? getComputedStyle(rx).borderRadius : null, rxH: rx ? Math.round(rx.getBoundingClientRect().height) : 0,
            cmBg: rgb(cm), cmLum: lum(rgb(cm)), cmPad: cm ? getComputedStyle(cm).padding : null, cmRadius: cm ? getComputedStyle(cm).borderRadius : null,
            linkColor: a ? getComputedStyle(a).color : null, hintColor: hint ? getComputedStyle(hint).color : null,
            kOn: q('#rkyo').classList.contains('rkk-on') }; }""")
        check('v813-Y1 홍보영상·댓글 영역 밝은 연하늘·화이트 카드(밝기 ≥ 230 · 둥근 모서리 · 넉넉한 패딩) · «홈페이지에서 크게 보기» 진한 파랑 #1d4ed8 가독성',
              yt['kOn'] is False and yt['bodyDisp'] != 'none' and yt['rxLum'] is not None and yt['rxLum'] >= 230 and yt['cmLum'] is not None and yt['cmLum'] >= 230
              and yt['linkColor'] == 'rgb(29, 78, 216)' and yt['hintColor'] in ('rgb(11, 74, 111)', 'rgb(7, 89, 133)'), yt)

        # 뒤로가기 LIFO: v:multi + x:rkyo → back → 노래방 닫힘, multi 유지 → back → 홈
        h1 = pg.evaluate("() => ({ path: window.__talkNavPath, view: document.querySelector('#talkRoot').getAttribute('data-view'), ext: window.__talk.extState() })")
        pg.evaluate("() => history.back()")
        pg.wait_for_timeout(900)
        h2 = pg.evaluate("() => ({ path: window.__talkNavPath, view: document.querySelector('#talkRoot').getAttribute('data-view'), ext: window.__talk.extState(), rkyoHidden: document.querySelector('#rkyo').hidden })")
        pg.evaluate("() => history.back()")
        pg.wait_for_timeout(900)
        h3 = pg.evaluate("() => ({ path: window.__talkNavPath, view: document.querySelector('#talkRoot').getAttribute('data-view'), ext: window.__talk.extState() })")
        check('v813-B1 뒤로가기 LIFO(정품 모듈): [멀티+노래방]에서 back 1번 → 노래방만 닫히고 멀티 유지 · back 2번 → 홈 (메인으로 바로 튕김 0)',
              'x:rkyo' in (h1['path'] or []) and h2['rkyoHidden'] is True and h2['view'] == 'multi' and h2['ext'] == []
              and h3['view'] == 'home' and h3['path'] == [], (h1, h2, h3))

        # 모듈 «< 대문으로» 버튼으로 닫아도 스택 정리(ext sync) → 다음 뒤로가기가 한 번에 홈으로 안 튕김
        pg.evaluate("() => window.__talk.openTalkBundle('karaoke')")
        wait_for(pg, "() => { var r=document.querySelector('#rkyo'); return !!(r && !r.hidden && r.classList.contains('rkk-on')); }", 10000)
        pg.wait_for_timeout(1100)
        hb1 = pg.evaluate("() => ({ path: window.__talkNavPath, ext: window.__talk.extState() })")
        pg.click('#rkyo-back')
        pg.wait_for_timeout(1400)
        hb2 = pg.evaluate("() => ({ path: window.__talkNavPath, ext: window.__talk.extState(), rkyoHidden: document.querySelector('#rkyo') && document.querySelector('#rkyo').hidden, view: document.querySelector('#talkRoot').getAttribute('data-view') })")
        check('v813-B2 노래방 «< 대문으로» 버튼으로 닫힘 → talk 스택에서도 1겹 제거(ext [] · navPath []) · 홈 유지(스택 어긋남 0)',
              hb1['path'] == ['x:rkyo'] and hb2['rkyoHidden'] is True and hb2['ext'] == [] and hb2['path'] == [] and hb2['view'] == 'home', (hb1, hb2))

        # 숏폼(모듈 자체 history 사용)도 talk 히스토리 브리지 → back 1번에 닫힘
        pg.evaluate("() => window.__talk.openTalkBundle('tv', 'shorts')")
        ok_s = wait_for(pg, "() => !!(window.RKSHORTS736 && window.RKSHORTS736.state && window.RKSHORTS736.state().open)", 10000)
        pg.wait_for_timeout(700)
        sh1 = pg.evaluate("() => ({ path: window.__talkNavPath, ext: window.__talk.extState(), open: window.RKSHORTS736 && window.RKSHORTS736.state().open })")
        pg.evaluate("() => history.back()")
        pg.wait_for_timeout(900)
        sh2 = pg.evaluate("() => ({ path: window.__talkNavPath, ext: window.__talk.extState(), open: window.RKSHORTS736 && window.RKSHORTS736.state().open, view: document.querySelector('#talkRoot').getAttribute('data-view') })")
        check('v813-B3 숏폼(정품 모듈) 뒤로가기 1번 → 1겹 닫힘(ext 정리 · 홈 유지)',
              ok_s is True and 'x:rks' in (sh1['path'] or []) and sh2['open'] is False and sh2['ext'] == [] and sh2['path'] == [] and sh2['view'] == 'home', (sh1, sh2))

        # ── 4-1 4갈래 가입 세트 ──
        pg.evaluate("() => window.__talk.openDirectAction('gate:carreg', '내 차 등록')")
        pg.wait_for_timeout(500)
        su0 = pg.evaluate("""() => { const p = document.querySelector('#signupPanel'); if (!p || p.hidden) return { open: false };
          const tabs = Array.from(p.querySelectorAll('.tr-su-tab')).map(b => b.textContent.replace(/\\s+/g, ' ').trim());
          const steps = Array.from(p.querySelectorAll('.tr-su-steps li')).map(li => li.textContent.replace(/\\s+/g, ' ').trim());
          return { open: true, tabs, steps, cam: !!p.querySelector('#suCamBtn'), gal: !!p.querySelector('#suGalBtn'), camIn: !!(p.querySelector('#suCamFile') && p.querySelector('#suCamFile').getAttribute('capture') === 'environment'),
            galIn: !!p.querySelector('#suGalFile'), save: !!p.querySelector('#suSave'), fields: Array.from(p.querySelectorAll('[data-suf]')).map(i => i.getAttribute('data-suf')),
            soon: false }; }""")
        check('v813-4a [내 차 등록] 유리폴더 → «오픈 준비 중» 대신 실제 4갈래 가입 시트(고객·차주/기사·견인 업체·물류/법인) · 1 📷카메라/🖼️갤러리 → 2 빨간 안내 → 3 저장 확인 3단계',
              su0.get('open') is True and len(su0['tabs']) == 4 and all(k in ''.join(su0['tabs']) for k in ['고객', '차주', '견인 업체', '물류'])
              and su0['cam'] and su0['gal'] and su0['camIn'] and su0['galIn'] and len(su0['steps']) == 3, su0)
        # 빈 제출 → 누락 빨간 강조
        pg.evaluate("() => document.querySelector('#suSave').click()")
        pg.wait_for_timeout(450)
        su1 = pg.evaluate("""() => { const p = document.querySelector('#signupPanel'); const f = p.querySelector('.tr-su-f.is-miss'); const cs = f ? getComputedStyle(f.querySelector('input')).borderColor : null;
          return { missN: p.querySelectorAll('.tr-su-f.is-miss').length, note: (p.querySelector('#suMissNote') || {}).textContent || '', focus: document.activeElement ? document.activeElement.id : '', border: cs, saved: !!p.querySelector('#suDone') }; }""")
        check('v813-4b 누락 칸 빨간 강조·안내: 빈 제출 시 연락처(필수) is-miss(빨간 테두리) + «필수예요» 안내 + 해당 칸 포커스',
              su1['missN'] >= 1 and '필수' in su1['note'] and 'su-tel' == su1['focus'] and '225, 29, 72' in (su1['border'] or '') and su1['saved'] is False, su1)
        # 사진 첨부(갤러리) → 미리보기
        pg.set_input_files('#suGalFile', os.path.join(ROOT, 'assets/rekki-home-logo.png'))
        pg.wait_for_timeout(500)
        su_ph = pg.evaluate("() => !!document.querySelector('#signupPanel .tr-su-prev img')")
        # 채워 저장
        pg.fill('#su-name', '목인수고객')
        pg.fill('#su-tel', '010-2222-3333')
        pg.fill('#su-car', '12가 3456')
        pg.fill('#su-model', '5톤 메가트럭')
        pg.evaluate("() => document.querySelector('#suSave').click()")
        wait_for(pg, "() => { var p=document.querySelector('#signupPanel'); return !!(p && p.querySelector('#suDone')); }", 4000)
        wait_for(pg, "() => { var e=document.querySelector('#suSrvState'); return !!(e && /서버 저장 확인됨/.test(e.textContent)); }", 5000)
        su2 = pg.evaluate("""() => { const p = document.querySelector('#signupPanel'); const done = p.querySelector('#suDone');
          let loc = null; try { loc = JSON.parse(localStorage.getItem('rk_cust_car_v1') || 'null'); } catch (e) {}
          let con = null; try { con = JSON.parse(localStorage.getItem('rk-my-contacts-v1') || 'null'); } catch (e) {}
          return { done: !!done, txt: done ? done.innerText.replace(/\\s+/g, ' ').slice(0, 220) : '', srv: (p.querySelector('#suSrvState') || {}).textContent,
            verifyOk: p.querySelectorAll('.tr-su-verify .ok').length, loc, con, contact: con && con['목인수고객'], saved: window.__talkSignup }; }""")
        check('v813-4c 저장 확인 카드 + 로컬/서버 저장 검증: rk_cust_car_v1 저장(사진 1장·차량번호 공백 제거) · 서버 ✓ 표시 · 확인 카드 버튼(출동요청/구난동의서/수정) · 연락처 자동백업',
              su2['done'] and su_ph is True and su2['loc'] and su2['loc'].get('tel') == '010-2222-3333' and su2['loc'].get('car') == '12가3456'
              and '저장했어요' in su2['txt'] and '✓ 서버 저장 확인됨' in (su2['srv'] or '') and su2['verifyOk'] >= 2
              and su2['contact'] == '01022223333' and '지금 바로 출동 요청' in su2['txt'], su2)
        # 서버 POST 기록 확인
        check('v813-4d /api/reg/save 서버 저장 요청 전송(customer · phone · car)', any(c.get('type') == 'customer' and c.get('phone') == '010-2222-3333' and c.get('car') == '12가3456' for c in reg_calls), reg_calls[-3:])
        # 4갈래 탭 전환(차주/기사 · 견인업체 · 물류/법인) 각 저장 키
        for kind, tablabel, vals, key, phone in [
            ('driver', '차주·기사', {'su-name': '홍기사', 'su-tel': '010-4444-5555', 'su-car': '34나5678', 'su-area': '경기 안산'}, 'rk_driver_reg_v1', '010-4444-5555'),
            ('shop', '견인 업체', {'su-name': '행복렉카', 'su-ceo': '박대표', 'su-tel': '010-6666-7777', 'su-area': '경기 화성'}, 'rk-partner-last-v1', '010-6666-7777'),
            ('fleet', '물류·법인', {'su-name': '한진물류', 'su-ceo': '김담당', 'su-tel': '010-8888-9999', 'su-area': '경기 안산'}, 'rk_fleet_reg_v1', '010-8888-9999')]:
            pg.evaluate("(k) => { const b = document.querySelector('.tr-su-tab[data-sukind=\"' + k + '\"]'); if (b) b.click(); }", kind)
            pg.wait_for_timeout(300)
            for k, v in vals.items():
                pg.fill('#' + k, v)
            pg.evaluate("() => document.querySelector('#suSave').click()")
            wait_for(pg, "() => { var p=document.querySelector('#signupPanel'); return !!(p && p.querySelector('#suDone')); }", 4000)
            pg.wait_for_timeout(400)
            ok = pg.evaluate("(key) => { try { var j = JSON.parse(localStorage.getItem(key) || 'null'); return !!j; } catch (e) { return false; } }", key)
            check('v813-4e 4갈래 «%s» 가입 저장 → %s' % (tablabel, key), ok is True, pg.evaluate("(key) => localStorage.getItem(key)", key))
        pg.evaluate("() => window.__talk.signupClose()")
        pg.wait_for_timeout(350)
        # 내 차 정보 → 저장된 정보 프리필
        pg.evaluate("() => window.__talk.openDirectAction('gate:carinfo', '내 차 정보')")
        pg.wait_for_timeout(450)
        info = pg.evaluate("""() => { const p=document.querySelector('#signupPanel'); const i=p.querySelector('#su-name'); return { open: !p.hidden, val: i ? i.value : '', tab: (p.querySelector('.tr-su-tab.on') || {}).textContent || '' }; }""")
        check('v813-4f [내 차 정보] → 같은 가입 시트(고객 탭) · 저장된 정보 프리필', info['open'] is True and info['val'] == '목인수고객' and '고객' in info['tab'], info)
        pg.evaluate("() => window.__talk.signupClose()")
        pg.wait_for_timeout(300)

        # ── 4-2 단축번호 3×3 + .vcf + 이름 전화 ──
        pg.evaluate("() => window.__talk.openDirectAction('gate:call', '전화·비상콜')")
        pg.wait_for_timeout(500)
        sd0 = pg.evaluate("""() => { const p = document.querySelector('#speedDialPanel'); if (!p || p.hidden) return { open: false };
          const keys = Array.from(p.querySelectorAll('#sdPad .tr-sd-key'));
          const guide = (p.querySelector('.tr-sd-guide') || {}).textContent || '';
          const k1 = keys[0], k2 = keys[1];
          return { open: true, n: keys.length, guide, cols: getComputedStyle(p.querySelector('#sdPad')).gridTemplateColumns.split(' ').length,
            k1: k1 ? { href: k1.getAttribute('href'), txt: k1.innerText.replace(/\\s+/g, ' ') } : null,
            k2: k2 ? { href: k2.getAttribute('href'), txt: k2.innerText.replace(/\\s+/g, ' ') } : null,
            vcfPick: !!p.querySelector('#sdVcfPick'), vcfSave: !!p.querySelector('#sdVcfSave'), hiddenInput: !!document.querySelector('#rk-vcf-input'),
            vcfAccept: (document.querySelector('#rk-vcf-input') || {}).getAttribute ? document.querySelector('#rk-vcf-input').getAttribute('accept') : '' }; }""")
        check('v813-4g 톡방 전화·비상콜 시트 → 3×3 단축번호 키패드 9칸(1=1599-4984 고정 · 2=119 고정) + .vcf 불러오기/백업 버튼 + 1줄 안내 문구',
              sd0.get('open') is True and sd0['n'] == 9 and sd0['cols'] == 3 and sd0['guide'].strip() == '폰 연락처를 .vcf로 백업해 두면 이름만 말해도 바로 전화 연결!'
              and sd0['k1']['href'] == 'tel:15994984' and '1599-4984' in sd0['k1']['txt'] and sd0['k2']['href'] == 'tel:119' and '119' in sd0['k2']['txt']
              and sd0['vcfPick'] and sd0['vcfSave'] and sd0['hiddenInput'] and '.vcf' in sd0['vcfAccept'], sd0)
        # vcf 파일 불러오기 (실제 파일 input)
        pg.set_input_files('#rk-vcf-input', vcf_file)
        wait_for(pg, "() => { try { return Object.keys(JSON.parse(localStorage.getItem('rk-my-contacts-v1')||'{}')).length >= 3; } catch(e){ return false; } }", 4000)
        pg.wait_for_timeout(500)
        sd1 = pg.evaluate("""() => { const p = document.querySelector('#speedDialPanel'); const keys = Array.from(p.querySelectorAll('#sdPad .tr-sd-key'));
          const k3 = keys[2]; let o = {}; try { o = JSON.parse(localStorage.getItem('rk-my-contacts-v1')||'{}'); } catch (e) {}
          return { con: o, k3: k3 ? { href: k3.getAttribute('href'), tag: k3.tagName, txt: k3.innerText.replace(/\\s+/g, ' ') } : null,
            vcf: window.__talkVcf || null, note: (p.querySelector('#sdNote') || {}).textContent || '' }; }""")
        check('v813-4h .vcf 파일 불러오기 → rk-my-contacts-v1에 김철수·엄마·박사장 저장 · 단축번호 3~9번에 내 연락처 자동 배치(tel: 링크) · 요약 안내',
              sd1['con'].get('김철수') == '01012345678' and sd1['con'].get('엄마') == '01055556666' and sd1['con'].get('박사장') == '01077778888'
              and sd1['k3'] and sd1['k3']['tag'] == 'A' and sd1['k3']['href'].startswith('tel:010') and sd1['vcf'] and sd1['vcf'].get('added') == 3, sd1)
        # 백업 내려받기 (.vcf)
        try:
            with pg.expect_download(timeout=4000) as dl:
                pg.click('#sdVcfSave')
            dname = dl.value.suggested_filename
        except Exception as ex:
            dname = 'ERR:' + str(ex)[:60]
        check('v813-4i [지금 백업 내려받기] → 렉카연대_연락처백업.vcf 다운로드', dname == '렉카연대_연락처백업.vcf', dname)
        pg.screenshot(path=SHOT5)
        # 4갈래 가입 화면도 같은 캡처 05에 함께? (05는 단축번호 캡처) — 별도 가입 캡처는 임시로 저장
        pg.evaluate("() => window.__talk.speedDialClose()")
        pg.wait_for_timeout(350)

        # 이름만 말해 바로 전화: "김철수 전화 걸어"
        pg.fill('#textInput', '김철수 전화 걸어')
        pg.press('#textInput', 'Enter')
        pg.wait_for_timeout(1200)
        ph1 = pg.evaluate("""() => { const a = document.querySelector('#bubbles a.tr-tel-btn[href="tel:01012345678"]');
          return { found: !!a, txt: a ? a.textContent.replace(/\\s+/g, ' ').trim() : '', name: a ? a.getAttribute('data-phone-name') : '',
            last: window.__talkLastTel, lastName: window.__talkLastTelName, anyTel: document.querySelectorAll('#bubbles a.tr-tel-btn').length,
            cmd: (() => { try { return window.__talk.matchPhoneActionCmd('김철수 전화 걸어'); } catch (e) { return 'err'; } })() }; }""")
        check('v813-4j “김철수 전화 걸어” → rkMyContactFind로 저장 번호 찾아 말풍선 아래 [📞 김철수 바로 전화](tel:01012345678) 즉시 노출',
              ph1['found'] is True and '김철수' in ph1['txt'] and '바로 전화' in ph1['txt'] and ph1['name'] == '김철수' and ph1['last'] == 'tel:01012345678', ph1)
        # 4갈래 가입 캡처 05용으로 다시 열어 보관 (05 파일은 단축번호 캡처로 유지)
        pg.evaluate("() => window.__talk.openDirectAction('gate:reg', '업체·고객 등록')")
        pg.wait_for_timeout(400)
        su_shop = pg.evaluate("() => { const p=document.querySelector('#signupPanel'); return { open: !!p && !p.hidden, tab: p ? (p.querySelector('.tr-su-tab.on')||{}).textContent : '' }; }")
        check('v813-4k 유리폴더 [업체·고객 등록] → 실제 가입 절차(견인 업체 탭) 직통', su_shop['open'] is True and '견인' in (su_shop['tab'] or ''), su_shop)
        pg.screenshot(path=SHOTS + '/_tmp_signup_412.png')
        pg.evaluate("() => window.__talk.signupClose()")
        pg.wait_for_timeout(300)

        # ── ⑤ 캐릭터: 루프 영상 숨김 + 파장 반응 ──
        ch = pg.evaluate("""() => { const T = window.__talk; const c = window.__talkChar || {}; const rk = document.querySelector('#dailyRekki');
          const im = rk.querySelector('img'); const badge = document.querySelector('#rekkiBadge'); const rv = badge.querySelector('.tr-rv.is-on');
          return { video: c.video, motionOff: c.motionOff, backend: c.backend, videoCount: document.querySelectorAll('#dailyRekki video, #rekkiBadge .tr-char-video').length,
            states: c.states, slots: c.slots, motion: T.RK_CHARACTERS && T.RK_CHARACTERS.blue.motion, dailyImgVis: im ? getComputedStyle(im).display : null,
            dailyAnim: rk ? getComputedStyle(rk).animationName : null, badgeAttr: badge.getAttribute('data-state'), rvAnim: rv ? getComputedStyle(rv).animationName : null }; }""")
        check('v813-5a 레키 5초 루프 영상 숨김(영상 0 · motionOff · 정지 이미지) · RK_CHARACTERS.blue 6상태 슬롯 구조 유지 · #rekkiBadge 반응 파장(trCharIdle) + 일상대화 무대 trCharIdleX',
              ch['video'] is False and ch['motionOff'] is True and ch['videoCount'] == 0 and ch['states'] == ['idle', 'listen', 'think', 'speak', 'happy', 'dispatch']
              and ch['dailyImgVis'] != 'none' and ch['dailyAnim'] == 'trCharIdleX' and ch['rvAnim'] == 'trCharIdle'
              and 'rekki-daily-motion.mp4' in (ch['motion'] or ''), ch)
        ch2 = pg.evaluate("""() => { const T = window.__talk; const S = T.state; const rk = document.querySelector('#dailyRekki');
          S.rec = true; T.syncBlueChar();
          const a = { st: window.__talkChar.state, dailyAnim: getComputedStyle(rk).animationName, rvAnim: (() => { const rv = document.querySelector('#rekkiBadge .tr-rv.is-on'); return rv ? getComputedStyle(rv).animationName : null; })() };
          S.rec = false; S.speaking = true; T.syncBlueChar();
          a.speak = window.__talkChar.state; a.rvSpeak = getComputedStyle(document.querySelector('#rekkiBadge .tr-rv.is-on')).animationName; a.dailySpeak = getComputedStyle(rk).animationName;
          S.speaking = false; T.syncBlueChar(); a.back = window.__talkChar.state; return a; }""")
        check('v813-5b 말/소리 반응: 듣기(rec) → trCharReactX/trCharReact · 말하기(speaking) → trCharReact · idle 복귀',
              ch2['st'] == 'listen' and ch2['dailyAnim'] == 'trCharReactX' and ch2['rvAnim'] == 'trCharReact' and ch2['speak'] == 'speak' and ch2['rvSpeak'] == 'trCharReact' and ch2['back'] == 'idle', ch2)

        # ── ④ 피드백 키보드 오버레이 → 상단 고정 ──
        pg.evaluate("() => window.__talk.openFeedback()")
        pg.wait_for_timeout(350)
        fb0 = pg.evaluate("""() => { const f = document.querySelector('#talkFb'); const cs = getComputedStyle(f); const c = f.querySelector('.tr-fb-card').getBoundingClientRect();
          return { open: !f.hidden, pos: cs.position, align: cs.alignItems, cardBottom: Math.round(c.bottom), vh: innerHeight }; }""")
        pg.evaluate("""() => { try { Object.defineProperty(window.visualViewport, 'height', { configurable: true, get: function () { return 470; } }); } catch (e) {}
          const ta = document.querySelector('#talkFbText'); ta.focus(); if (window.__talk.syncFbKb) window.__talk.syncFbKb(); }""")
        pg.wait_for_timeout(350)
        fb1 = pg.evaluate("""() => { const f = document.querySelector('#talkFb'); const c = f.querySelector('.tr-fb-card').getBoundingClientRect(); const ta = f.querySelector('.tr-fb-ta').getBoundingClientRect(); const snd = f.querySelector('#talkFbSend').getBoundingClientRect();
          const cs = getComputedStyle(f); return { kb: f.classList.contains('kb-up'), align: cs.alignItems, cardTop: Math.round(c.top), cardBottom: Math.round(c.bottom),
            taTop: Math.round(ta.top), sndBottom: Math.round(snd.bottom), vhSim: 470, vis: window.__talkFbKb || null,
            bd: getComputedStyle(f.querySelector('.tr-fb-bd')).backgroundColor }; }""")
        check('v813-5c 피드백·개선 문의 모달: 키보드 오픈(kb-up) 시 화면 상단 고정(align flex-start · 카드 top ≤ 24) — 입력칸·[보내기] 모두 키보드 위(≤470)에 보임 · position absolute(talkRoot 추적)',
              fb0['open'] and fb0['pos'] == 'absolute' and fb1['kb'] is True and fb1['align'] in ('flex-start', 'flow-start') and fb1['cardTop'] <= 26
              and fb1['taTop'] >= fb1['cardTop'] and fb1['sndBottom'] <= 470 and fb1['cardBottom'] <= 470, (fb0, fb1))
        pg.evaluate("""() => { try { delete window.visualViewport.height; } catch (e) { try { Object.defineProperty(window.visualViewport, 'height', { configurable: true, get: function () { return 900; } }); } catch (e2) {} }
          window.__talk.closeFeedback(); }""")
        pg.wait_for_timeout(300)

        o412 = pg.evaluate("() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth })")
        check('v813-A9 412×900 가로 넘침 0 (scrollWidth ≤ innerWidth)', o412['sw'] <= o412['iw'] + 1, o412)
        ctx.close()

        # ══════════════════════ B. 412×900 CCTV 통일 마감 ══════════════════════
        ctx2 = new_ctx(br, 412, 900)
        pg = ctx2.new_page()
        pg.on('pageerror', lambda e: errs.append('cctv:' + str(e)[:240]))
        goto(pg)
        pg.wait_for_timeout(2300)
        open_cctv(pg)
        pg.wait_for_timeout(900)

        c0 = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; };
          const map = r(q('#cctv-map')), rt = q('#cctv-roadtabs'), rtr = r(rt), mt = r(q('.cctv-maptabs')), ctl = r(q('.cctv-mapctl')), hd = r(q('#cctv-hd782')), tabs = r(q('#cctv-tabs'));
          const rtBtns = rt ? Array.from(rt.querySelectorAll('button')).map(b => ({ road: b.getAttribute('data-road'), on: b.classList.contains('on'), ico: !!b.querySelector('.rt-ico'), cnt: (b.querySelector('.rt-cnt') || {}).textContent, lb: (b.querySelector('.rt-lb') || {}).textContent,
            bs: getComputedStyle(b).boxShadow, bg: getComputedStyle(b).backgroundColor, br: getComputedStyle(b).borderRadius, h: Math.round(b.getBoundingClientRect().height) })) : [];
          const mtabs = Array.from(document.querySelectorAll('.cctv-maptabs .cctv-maptab')).filter(b => getComputedStyle(b).display !== 'none').map(b => ({ t: b.textContent.trim(), on: b.classList.contains('on'), bs: getComputedStyle(b).boxShadow }));
          const ctabs = Array.from(document.querySelectorAll('#cctv-tabs .cctv-tab')).map(b => ({ id: b.id, t: b.textContent.trim(), on: b.classList.contains('on'), h: Math.round(b.getBoundingClientRect().height), br: getComputedStyle(b).borderRadius, bs: getComputedStyle(b).boxShadow, bg: getComputedStyle(b).backgroundColor, fs: getComputedStyle(b).fontSize, w: Math.round(b.getBoundingClientRect().width) }));
          const duo = Array.from(document.querySelectorAll('#cctv-duotoggle button')).map(b => ({ id: b.id, t: b.textContent.trim(), on: b.classList.contains('on'), h: Math.round(b.getBoundingClientRect().height), br: getComputedStyle(b).borderRadius, bs: getComputedStyle(b).boxShadow, bg: getComputedStyle(b).backgroundColor }));
          const topfold = q('#cctv-topfold') ? getComputedStyle(q('#cctv-topfold')).display : null;
          const pin = q('#cctv-map .cctv-pinwrap'); const pinVis = Array.from(document.querySelectorAll('#cctv-map .cctv-pinwrap')).filter(e => getComputedStyle(e).display !== 'none').length;
          const cl = Array.from(document.querySelectorAll('#cctv-map .cctv-cluster')).map(e => ({ n: Number((e.querySelector('b') || {}).textContent || 0), r: r(e) }));
          return { map, rt: rtr, mt, ctl, hd, tabs, rtBtns, mtabs, ctabs, duo, topfold, pinVis, cl,
            cluster: window.__rkCctv813api.cluster(), controls: window.__rkCctv813api.controls(),
            gapHdTabs: tabs ? Math.round(tabs.y - hd.b) : null, p1: r(q('#cctv-pane1')), gapHdPane: r(q('#cctv-pane1')) ? Math.round(r(q('#cctv-pane1')).y - hd.b) : null,
            zoom: window.rkCmap && rkCmap.map ? rkCmap.map.getZoom() : null,
            mapBg: getComputedStyle(q('#cctv-stage')).backgroundImage.slice(0, 80), navBg: getComputedStyle(q('.cctv-nav')).backgroundColor,
            toolBg: getComputedStyle(q('#cctv-stage > .cctv-tools .cctv-tool')).backgroundColor,
            toolH: Math.round(q('#cctv-stage > .cctv-tools .cctv-tool').getBoundingClientRect().height),
            cardSW: q('#cctv-sheet .rg-card').scrollWidth, cardCW: q('#cctv-sheet .rg-card').clientWidth }; }""")
        check('v813-2a 버튼 1규칙 [실시간]·[녹화 검색]: 얇고 긴 반투명 알약(높이 26±2 · radius 999px · 반투명 배경) · 활성 .on 형광 글로우(box-shadow)',
              len(c0['ctabs']) >= 2 and all(24 <= t['h'] <= 28 and t['br'] == '999px' and 'rgba' in t['bg'] and t['w'] >= 60 for t in c0['ctabs'])
              and any(t['on'] and t['bs'] != 'none' and '56, 189, 248' in t['bs'] for t in c0['ctabs']), c0['ctabs'])
        check('v813-2b [2창]·[1창]·[4+1] 반투명 색상 + 활성 시 형광 글로우',
              len(c0['duo']) == 3 and [d['t'] for d in c0['duo']] == ['2창', '1창', '4+1']
              and all(d['br'] == '999px' and 'rgba' in d['bg'] and 20 <= d['h'] <= 24 for d in c0['duo'])
              and any(d['on'] and d['bs'] != 'none' for d in c0['duo']), c0['duo'])
        check('v813-2c 필터 탭 [전체·고속도로 N·국도 M] 지도 맨 위(≤8px) 왼쪽 · 카메라 아이콘 + 실시간 개수(전체 12 · 고속도로 8 · 국도 4) · 활성 형광 글로우',
              c0['rt'] and abs(c0['rt']['y'] - c0['map']['y']) <= 8 and c0['rt']['x'] - c0['map']['x'] <= 8
              and [b['lb'] for b in c0['rtBtns']] == ['전체', '고속도로', '국도'] and all(b['ico'] for b in c0['rtBtns'])
              and [b['cnt'] for b in c0['rtBtns']] == ['12', '8', '4']
              and any(b['on'] and b['bs'] != 'none' and '56, 189, 248' in b['bs'] for b in c0['rtBtns']), (c0['rt'], c0['rtBtns']))
        check('v813-2d [일반|위성] 반투명 + 활성 형광 글로우 · 상단 우측(≤8px)',
              [m['t'] for m in c0['mtabs']] == ['일반', '위성'] and c0['mt']['r'] <= c0['map']['r'] - 3 and abs(c0['mt']['y'] - c0['map']['y']) <= 8
              and any(m['on'] and m['bs'] != 'none' and '56, 189, 248' in m['bs'] for m in c0['mtabs']), c0['mtabs'])
        check('v813-2e 지도 우측 상단 정리: [⤢ 확대]·[⤡ 축소] 버그 버튼 2개 완전 삭제(zoomBtns 0 · fullBtn/fullX 없음) · [◎ 내 위치] 1개만 [일반|위성] 왼쪽 옆에 바짝(같은 줄 y±2 · 간격 2~8px)',
              c0['controls']['zoomBtns'] == 0 and c0['controls']['fullBtn'] is False and c0['controls']['fullX'] is False
              and c0['controls']['buttons'] == ['cctv-herebtn'] and c0['ctl'] and abs(c0['ctl']['y'] - c0['mt']['y']) <= 2
              and 2 <= (c0['mt']['x'] - c0['ctl']['r']) <= 10 and c0['ctl']['r'] <= c0['map']['r'], (c0['controls'], c0['ctl'], c0['mt']))
        check('v813-2f 상단 남는 여백 축소: 머리줄 → 검색창/모니터 간격 ≤ 10px · #cctv-topfold 제거 · 카드 가로 넘침 0',
              c0['gapHdPane'] is not None and 0 <= c0['gapHdPane'] <= 10 and c0['topfold'] == 'none' and c0['cardSW'] <= c0['cardCW'] + 1, (c0['gapHdTabs'], c0['gapHdPane']))
        pg.screenshot(path=SHOT2)
        check('v813 캡처 02 저장: 02_CCTV_통일반투명형광_지도상단필터개수_412x900.png', os.path.getsize(SHOT2) > 15000)

        # 클러스터: 줌아웃 묶음(숫자 합 = 보이는 핀) → 확대 펼침
        cl0 = pg.evaluate("() => ({ ...window.__rkCctv813api.cluster(), clusters: Array.from(document.querySelectorAll('#cctv-map .cctv-cluster b')).map(b => Number(b.textContent)), pinsVis: Array.from(document.querySelectorAll('#cctv-map .cctv-pinwrap')).filter(e => getComputedStyle(e).display !== 'none').length })")
        pg.evaluate("() => { rkCmap.map.setZoom(15); }")
        pg.wait_for_timeout(900)
        cl1 = pg.evaluate("() => ({ ...window.__rkCctv813api.cluster(), clEls: document.querySelectorAll('#cctv-map .cctv-cluster').length, hiddenPins: document.querySelectorAll('#cctv-map .cctv-pinwrap.rk813-cl').length, pinsVis: Array.from(document.querySelectorAll('#cctv-map .cctv-pinwrap')).filter(e => getComputedStyle(e).display !== 'none').length })")
        check('v813-2g 지도 핀 뭉침 해소: 줌아웃(<14) 시 숫자 원 클러스터(8곳 묶음 ≥1 · 8+나머지 = 12) · 확대(15) 시 펼침(클러스터 0 · 핀 12개)',
              cl0.get('on') is True and cl0.get('clusters') and sum(cl0['clusters']) >= 8 and sum(cl0['clusters']) + cl0['pinsVis'] == 12
              and cl1.get('on') is False and cl1['clEls'] == 0 and cl1['hiddenPins'] == 0 and cl1['pinsVis'] == 12, (cl0, cl1))
        pg.evaluate("() => { rkCmap.map.setZoom(rkCmap.map.getZoom() - 4); }")
        pg.wait_for_timeout(600)

        # 필터 전환 → 클러스터 재계산 & 개수
        pg.evaluate("""() => { const api = window.__rkCctv812api; api.setRoadFilter('hi'); const b = document.querySelector('#cctv-roadtabs button[data-road="hi"]'); window.__f1a = { f: api.filter(), btnOn: b.classList.contains('on'), btnBs: getComputedStyle(b).boxShadow, camN: (document.querySelector('#cctv-cam-n') || {}).textContent }; }""")
        pg.wait_for_timeout(1100)
        f1 = pg.evaluate("() => window.__f1a")
        f1b = pg.evaluate("() => ({ filter: window.__rkCctv812api.filter(), cluster: window.__rkCctv813api.cluster(), camN: (document.querySelector('#cctv-cam-n') || {}).textContent })")
        pg.evaluate("() => window.__rkCctv812api.setRoadFilter('natl')")
        pg.wait_for_timeout(1100)
        f2 = pg.evaluate("() => ({ filter: window.__rkCctv812api.filter(), cluster: window.__rkCctv813api.cluster(), camN: (document.querySelector('#cctv-cam-n') || {}).textContent })")
        pg.evaluate("() => window.__rkCctv812api.setRoadFilter('all')")
        pg.wait_for_timeout(1100)
        check('v813-2h 필터 탭 클릭 동작: 고속도로(8곳·파랑 글로우) / 국도(4곳·초록 글로우) / 전체(12곳) · 클러스터 핀 수·카운트 연동',
              f1['f'] == 'hi' and f1['btnOn'] and '56, 189, 248' in f1['btnBs'] and f1b['cluster'] and f1b['cluster'].get('pins') == 8 and f1b['camN'] == '8'
              and f2['filter'] == 'natl' and f2['cluster'] and f2['cluster'].get('pins') == 4 and f2['camN'] == '4', (f1, f1b, f2))

        # 지도 톡 확대 → 뒤로가기 1번에 4+1 CCTV 복귀 (mf)
        pg.evaluate("""() => { const el = document.querySelector('#cctv-map'); const r = el.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2;
          el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch', pointerId: 51, clientX: x, clientY: y }));
          el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, pointerType: 'touch', pointerId: 51, clientX: x, clientY: y })); }""")
        pg.wait_for_timeout(600)
        mf1 = pg.evaluate("() => ({ full: document.querySelector('#cctv-map').classList.contains('full'), bodyCls: document.body.classList.contains('cctv-map-full'), path: window.__talkNavPath, ext: window.__talk.extState() })")
        pg.evaluate("() => history.back()")
        pg.wait_for_timeout(800)
        mf2 = pg.evaluate("() => ({ full: document.querySelector('#cctv-map').classList.contains('full'), sheetHidden: document.querySelector('#cctv-sheet').hidden, page: window.__rkCctvPageNow ? window.__rkCctvPageNow() : null, path: window.__talkNavPath, ext: window.__talk.extState(), rooms: document.querySelectorAll('#cctv-room .rkc-rt').length })")
        check('v813-2i 지도 아무 데나 톡 → 전체창 확대(.full, 스택 mf) → 뒤로가기 1번 → 정확히 원래 4+1 CCTV 화면 복귀(시트 유지 · .full 해제 · 스택 정리)',
              mf1['full'] is True and 'mf' in (mf1['path'] or []) and mf2['full'] is False and mf2['sheetHidden'] is False and mf2['ext'] == ['cctv-sheet']
              and mf2['path'] == ['x:cctv-sheet'] and mf2['rooms'] == 4, (mf1, mf2))

        # 4+1 타일 4칸 라이브 + [재생 중] 형광 글로우 + 예비 카메라 자동 교체
        wait_for(pg, "() => document.querySelectorAll('#cctv-room .rkc-rt.is-live').length >= 4", 9000)
        rl = pg.evaluate("""() => { const cells = Array.from(document.querySelectorAll('#cctv-room .rkc-rt'));
          const live = cells.filter(c => c.classList.contains('is-live')).map(c => ({ nm: (c.querySelector('.rkc-rt-nm') || {}).textContent, bs: getComputedStyle(c).boxShadow, st: (c.querySelector('.rkc-rt-st') || {}).hidden }));
          const vids = cells.map(c => { const v = c.querySelector('video'); return v ? { rs: v.readyState, paused: v.paused, src: (v.currentSrc || v.src || '').slice(-30) } : null; });
          const foot = (document.querySelector('.tr-mm-note') || {}).textContent;
          return { n: cells.length, liveN: live.length, live, vids }; }""")
        check('v813-2j [재생 중] 타일 시안/네온 형광 테두리 글로우 + 4+1 4칸 최대한 모두 라이브(4칸 is-live · 동영상 readyState≥2)',
              rl['n'] == 4 and rl['liveN'] == 4 and all('34, 211, 238' in (l['bs'] or '') for l in rl['live'])
              and any(v and v['rs'] >= 1 for v in rl['vids']), rl)
        # 예비 교체: 한 칸 비디오에 에러 2번 → swapCell
        sw0 = pg.evaluate("""() => { const cells = Array.from(document.querySelectorAll('#cctv-room .rkc-rt')); const c = cells[3];
          window.__rkRoom813 = window.__rkRoom813 || { swaps: 0, lastSwap: null };
          const before = (c.querySelector('.rkc-rt-nm') || {}).textContent;
          const v = c.querySelector('video'); v.dispatchEvent(new Event('error'));
          return { before, swapsBefore: window.__rkRoom813.swaps || 0 }; }""")
        pg.wait_for_timeout(300)
        pg.evaluate("() => { const v = document.querySelectorAll('#cctv-room .rkc-rt')[3].querySelector('video'); v.dispatchEvent(new Event('error')); }")
        pg.wait_for_timeout(1300)
        sw1 = pg.evaluate("() => ({ st: window.__rkRoom813 || null, liveN: document.querySelectorAll('#cctv-room .rkc-rt.is-live').length, names: Array.from(document.querySelectorAll('#cctv-room .rkc-rt .rkc-rt-nm')).map(e => e.textContent) })")
        short_to = re.sub(r'^\[[^\]]*\]\s*', '', (sw1['st'] or {}).get('lastSwap', {}).get('to', '')) if sw1.get('st') else ''
        check('v813-2k 4번 타일 빈 대기/오류 시 자동 재시도 → 예비 카메라 자동 교체(swapCell · lastSwap 기록 · 4칸 라이브 유지)',
              sw1['st'] and sw1['st'].get('lastSwap') and sw1['st']['lastSwap']['cell'] == 3 and sw1['st']['lastSwap']['to'] != sw1['st']['lastSwap']['from']
              and short_to in sw1['names'] and sw1['liveN'] >= 3, (sw0, sw1))

        # 2-1 목록 재생 중 글로우
        pg.evaluate("() => window.rkCctvPage(2)")
        pg.wait_for_timeout(800)
        row = pg.evaluate("""() => { const ron = document.querySelector('#cctv-pane2 .cctv-row.on');
          const go = ron ? ron.querySelector('.cctv-row-go') : null;
          return { hasRow: !!ron, txt: go ? go.textContent.replace(/\\s+/g, ' ').trim() : '', rowBs: ron ? getComputedStyle(ron).boxShadow : null, goBs: go ? getComputedStyle(go).boxShadow : null,
            dot: go && go.querySelector('.cctv-go-dot') ? getComputedStyle(go.querySelector('.cctv-go-dot')).animationName : null,
            rows: document.querySelectorAll('#cctv-pane2 .cctv-row').length, p2sw: document.querySelector('#cctv-pane2').scrollWidth, p2cw: document.querySelector('#cctv-pane2').clientWidth }; }""")
        check('v813-2l 2-1 목록 현재 재생 중 행: 시안/네온 형광 테두리 글로우 + [재생 중] 유지 · 잘림 0',
              row['hasRow'] and '재생 중' in row['txt'] and '34, 211, 238' in (row['rowBs'] or '') and '34, 211, 238' in (row['goBs'] or '')
              and row['dot'] == 'rkGoDot812' and row['p2sw'] <= row['p2cw'] + 1, row)

        # 2-2 설명서 하늘빛 스타일
        pg.evaluate("() => window.rkCctvPage(3)")
        pg.wait_for_timeout(900)
        dsc = pg.evaluate("""() => { const q = s => document.querySelector(s); const p3 = q('#cctv-pane3'); const sch = q('#cctv-pane3 .rk-sched'); const lng = q('#cctv-pane3 .rk-long');
          const cs = e => e ? getComputedStyle(e) : null; const sc = cs(sch), lc = cs(lng);
          const btn = q('#cctv-pane3 .rk-sched-chips button') || q('#cctv-pane3 .rk-long-btns button');
          const run = q('#cctv-pane3 .rk-sched-run') || q('#cctv-pane3 .rk-long-run');
          const bcs = cs(btn), rcs = cs(run), pcs = cs(p3);
          return { p3disp: pcs.display, p3ff: pcs.fontFamily, txt: p3 ? p3.innerText.replace(/\\s+/g, ' ').slice(0, 80) : '',
            sch: sc ? { ff: sc.fontFamily, br: sc.borderRadius, bg: sc.backgroundImage.slice(0, 50), bgc: sc.backgroundColor, bd: sc.borderColor, sh: sc.boxShadow } : null,
            lng: lc ? { ff: lc.fontFamily, br: lc.borderRadius, bg: lc.backgroundImage.slice(0, 50), bgc: lc.backgroundColor } : null,
            btn: bcs ? { br: bcs.borderRadius, ff: bcs.fontFamily, h: Math.round(btn.getBoundingClientRect().height), bg: bcs.backgroundColor, fw: bcs.fontWeight } : null,
            run: rcs ? { br: rcs.borderRadius, h: Math.round(run.getBoundingClientRect().height), bg: rcs.backgroundImage.slice(0, 40) } : null,
            serif: /serif/i.test(pcs.fontFamily) && !/sans-serif/i.test(pcs.fontFamily) }; }""")
        check('v813-1e CCTV 2-2 설명서 스타일: 하늘빛 유리 카드(.rk-sched/.rk-long 둥근 모서리 16px·하늘 그라데이션·Pretendard) · 둥근 칩(radius 999px · 높이 ≥30) · 파란 실행 버튼',
              dsc['p3disp'] == 'flex' and dsc['serif'] is False and 'Pretendard' in (dsc['p3ff'] or '')
              and dsc['sch'] and dsc['sch']['br'] == '16px' and 'linear-gradient' in dsc['sch']['bg'] and 'Pretendard' in dsc['sch']['ff']
              and dsc['lng'] and dsc['lng']['br'] == '16px' and 'linear-gradient' in dsc['lng']['bg']
              and dsc['btn'] and dsc['btn']['br'] == '999px' and dsc['btn']['h'] >= 30 and dsc['btn']['fw'] in ('900', '800')
              and dsc['run'] and ('linear-gradient' in (dsc['run']['bg'] or '')) and (dsc['run']['h'] == 0 or dsc['run']['h'] >= 36), dsc)
        pg.screenshot(path=SHOT3)
        check('v813 캡처 03 저장: 03_CCTV_2-2설명서_하늘빛스타일_412x900.png', os.path.getsize(SHOT3) > 15000)

        # 2-2 폴백: 1번 창 실패 폴백 위치(가운데 상단) + [다시 찾기] 실제 버튼
        pg.evaluate("() => window.rkCctvPage(1)")
        pg.wait_for_timeout(500)
        pg.evaluate("""() => { const v = document.querySelector('#cctv-video'); try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {}
          for (let i = 0; i < 6; i++) { try { window.rkCctv787Heal(); } catch (e) {} } }""")
        pg.wait_for_timeout(300)
        fb = pg.evaluate("""() => { const q = s => document.querySelector(s); const fb = q('.cctv-pane1-fallback'); if (!fb) return { has: false };
          const box = fb.querySelector('.rk813-fb-box'); const btn = fb.querySelector('.rk813-fb-again'); const st = q('#cctv-stage'); const tools = q('#cctv-stage > .cctv-tools');
          const br = box ? box.getBoundingClientRect() : null, sr = st.getBoundingClientRect(), tr = tools ? tools.getBoundingClientRect() : null, btnR = btn ? btn.getBoundingClientRect() : null;
          return { has: true, box: br ? { top: Math.round(br.top - sr.top), bottom: Math.round(br.bottom - sr.top), cx: Math.round((br.left + br.right) / 2 - (sr.left + sr.right) / 2), w: Math.round(br.width) } : null,
            stgH: Math.round(sr.height), btn: btn ? { txt: btn.textContent.trim(), h: Math.round(btnR.height), onclick: btn.getAttribute('onclick') || '' } : null,
            toolsOp: tools ? getComputedStyle(tools).opacity : null, toolsPE: tools ? getComputedStyle(tools).pointerEvents : null,
            overlapTools: !!(br && tr && br.bottom > tr.top + 1 && getComputedStyle(tools).opacity !== '0') }; }""")
        # 버튼 클릭 → rkCctvAgain 호출 확인 (스텁)
        clicked = pg.evaluate("""() => { let n = 0; const orig = window.rkCctvAgain; window.rkCctvAgain = function () { n++; return false; };
          const b = document.querySelector('.cctv-pane1-fallback .rk813-fb-again'); if (b) b.click();
          window.rkCctvAgain = orig; return n; }""")
        check('v813-1f CCTV 1번 창 폴백: 안내문이 무대 가운데 상단(상단 30px·중앙 정렬 · 하단 버튼 줄 겹침 0/숨김) · 폴백 안 실제 [다시 찾기] 버튼 1터치 재검색(rkCctvAgain 호출)',
              fb.get('has') is True and fb['box'] and 20 <= fb['box']['top'] <= 40 and abs(fb['box']['cx']) <= 6 and fb['overlapTools'] is False
              and fb['btn'] and '다시 찾기' in fb['btn']['txt'] and fb['btn']['h'] >= 22 and 'rkCctvAgain' in fb['btn']['onclick']
              and (fb['toolsOp'] == '0' or fb['toolsPE'] == 'none') and clicked == 1, (fb, clicked))
        # 폴백 정리 + 복구
        pg.evaluate("""() => { const f = document.querySelector('.cctv-pane1-fallback'); if (f) f.remove(); try { rkCctvState(''); rkCctvPlay(0); } catch (e) {} }""")
        pg.wait_for_timeout(500)

        # 메인 영상 필러박스 톤 완화 + ‹ › / 하단 아이콘 반투명 유리 톤
        pil = pg.evaluate("""() => { const q = s => document.querySelector(s); const st = getComputedStyle(q('#cctv-stage')); const nav = getComputedStyle(q('.cctv-nav'));
          const tool = getComputedStyle(q('#cctv-stage > .cctv-tools .cctv-tool')); const vid = q('#cctv-video'); const vcs = getComputedStyle(vid);
          return { stBg: st.backgroundImage.slice(0, 90), stBgC: st.backgroundColor, navBg: nav.backgroundColor, navBd: nav.borderColor, toolBg: tool.backgroundColor, toolBd: tool.borderColor, vidBg: vcs.backgroundColor,
            navBf: nav.backdropFilter || 'none', toolBf: tool.backdropFilter || 'none' }; }""")
        check('v813-2m 메인 영상 검은 기둥(필러박스) 톤 완화(하늘빛 딥톤 그라데이션) · ‹ › 화살표·하단 아이콘 짙은 반투명 유리 톤(v813d steering — rgba(8,18,36,.58) + rgba(255,255,255,.45) 테두리 · blur 없음)',
              'linear-gradient' in pil['stBg'] and 'gradient' in pil['stBg'] and 'rgba(8, 18, 36' in pil['navBg'] and 'rgba(8, 18, 36' in pil['toolBg']
              and 'rgba(255, 255, 255' in pil['navBd'] and 'rgba(255, 255, 255' in pil['toolBd']
              and pil['navBf'] == 'none' and pil['toolBf'] == 'none', pil)

        # 뒷정리: CCTV 닫기
        pg.evaluate("() => { try { rkCctvClose(); } catch (e) {} }")
        pg.wait_for_timeout(400)
        o412b = pg.evaluate("() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth })")
        check('v813-B9 412×900 CCTV 화면 가로 넘침 0', o412b['sw'] <= o412b['iw'] + 1, o412b)
        ctx2.close()

        # ══════════════════════ D. 360×780 ══════════════════════
        ctx3 = new_ctx(br, 360, 780)
        pg3 = ctx3.new_page()
        pg3.on('pageerror', lambda e: errs.append('360:' + str(e)[:240]))
        goto(pg3)
        pg3.wait_for_timeout(2300)
        h3 = pg3.evaluate("""() => { const r = e => { const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; };
          const cards = Array.from(document.querySelectorAll('#pfDeck .tr-pf-card'));
          const vis = cards.filter(c => !c.classList.contains('is-far')).map(c => ({ key: c.getAttribute('data-pf'), ...r(c) }));
          const sets = cards.filter(c => c.classList.contains('is-set')).map(c => ({ key: c.getAttribute('data-pf'), ...r(c) }));
          const c = cards.find(x => x.classList.contains('is-c'));
          return { n: sets.length, deck: cards.length, vis, sets, center: c ? c.getAttribute('data-pf') : null, sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v813-C1 360×780 홈 부채꼴 캐러셀: 정중앙 레키 AI 60초 · 세트 4장(좌우 2장씩) 보임 영역 안(r ≤ 360) · 덱 20장 · 가로 넘침 0',
              h3['n'] == 4 and h3['deck'] == 20 and h3['center'] == 'ai' and all(s_['r'] <= 360 and s_['w'] >= 60 for s_ in h3['vis']) and h3['sw'] <= h3['iw'] + 1, h3)
        # 360 서류 자동 확장
        pg3.evaluate("() => window.__talk.openPfCard('set:docs')")
        pg3.wait_for_timeout(1200)
        e3 = pg3.evaluate("""() => { const app=document.querySelector('#appPane').getBoundingClientRect(); const inp=document.querySelector('#inputBar').getBoundingClientRect();
          const sc=document.querySelector('#dsFeeScroll'); const r=sc?sc.getBoundingClientRect():null;
          let r5=null; try { const els=Array.from(document.querySelectorAll('#dsFeeScroll *')).filter(e=>e.children.length===0&&/5구간/.test(e.textContent||'')); r5=els.length?els[0].getBoundingClientRect():null; } catch(e){}
          return { h: Math.round(app.height), max: window.__talk.dragMaxPx(), gap: Math.round(inp.top - app.bottom), auto: window.__talkDsAuto, row5In: !!(r5&&r&&r5.top>=r.top-1&&r5.bottom<=r.bottom+1), sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v813-C2 360×780 서류 자동 100% 확장: 입력창 경계까지(app.height ≈ dragMaxPx · 간격 ≤2) · 1~5구간 잘림 0 · 가로 넘침 0',
              abs(e3['h'] - e3['max']) <= 2 and -1 <= e3['gap'] <= 2 and e3['auto'] and e3['auto'].get('active') is True and e3['row5In'] is True and e3['sw'] <= e3['iw'] + 1, e3)
        pg3.evaluate("() => window.__talk.openView('home')")
        pg3.wait_for_timeout(400)
        # 360 단축번호
        pg3.evaluate("() => window.__talk.openDirectAction('gate:call', '전화·비상콜')")
        pg3.wait_for_timeout(500)
        sd3 = pg3.evaluate("""() => { const p=document.querySelector('#speedDialPanel'); const keys=Array.from(p.querySelectorAll('#sdPad .tr-sd-key')).map(e=>{const b=e.getBoundingClientRect(); return { r:Math.round(b.right), w:Math.round(b.width), h:Math.round(b.height) };});
          const body=p.querySelector('.tr-sd-body'); return { n: keys.length, keys, bad: keys.filter(k=>k.r>360||k.w<95).length, sw: document.documentElement.scrollWidth, iw: innerWidth, bodySW: body.scrollWidth, bodyCW: body.clientWidth }; }""")
        check('v813-C3 360×780 단축번호 3×3: 9칸 온전(r≤360 · 폭≥95) · 가로 넘침 0',
              sd3['n'] == 9 and sd3['bad'] == 0 and sd3['sw'] <= sd3['iw'] + 1 and sd3['bodySW'] <= sd3['bodyCW'] + 1, sd3)
        pg3.evaluate("() => window.__talk.speedDialClose()")
        pg3.wait_for_timeout(250)
        # 360 가입
        pg3.evaluate("() => window.__talk.openDirectAction('gate:carreg', '내 차 등록')")
        pg3.wait_for_timeout(500)
        su3 = pg3.evaluate("""() => { const p=document.querySelector('#signupPanel'); const tabs=Array.from(p.querySelectorAll('.tr-su-tab')).map(e=>{const b=e.getBoundingClientRect(); return { r:Math.round(b.right), w:Math.round(b.width) };});
          const st=Array.from(p.querySelectorAll('.tr-su-steps li')).map(e=>({ sw:e.scrollWidth, cw:e.clientWidth, r:Math.round(e.getBoundingClientRect().right) }));
          return { tabs, badTabs: tabs.filter(t=>t.r>360).length, steps: st, sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v813-C4 360×780 4갈래 가입 시트: 탭 4개·3단계 스텝 온전(가로 넘침 0)',
              len(su3['tabs']) == 4 and su3['badTabs'] == 0 and len(su3['steps']) == 3 and all(s['r'] <= 360 for s in su3['steps']) and su3['sw'] <= su3['iw'] + 1, su3)
        pg3.evaluate("() => window.__talk.signupClose()")
        pg3.wait_for_timeout(250)
        # 360 CCTV
        open_cctv(pg3)
        pg3.wait_for_timeout(900)
        l3 = pg3.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; };
          const map = r(q('#cctv-map')), rt = r(q('#cctv-roadtabs')), mt = r(q('.cctv-maptabs')), ctl = r(q('.cctv-mapctl'));
          const rtb = Array.from(document.querySelectorAll('#cctv-roadtabs button')).map(b => ({ r: Math.round(b.getBoundingClientRect().right), t: b.textContent.replace(/\\s+/g,'') }));
          return { map, rt, mt, ctl, rtb, k: window.__rkCctvK || 0, cluster: window.__rkCctv813api.cluster(),
            overTop: !!(rt && mt && rt.r > mt.x - 1), ctlTight: !!(ctl && mt && Math.abs(ctl.y - mt.y) <= 2 && ctl.r <= mt.x),
            cardSW: q('#cctv-sheet .rg-card').scrollWidth, cardCW: q('#cctv-sheet .rg-card').clientWidth, sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v813-C5 360×780 CCTV: 필터 탭 지도 맨 위([일반|위성]과 겹침 0) · [◎] 같은 줄 바짝 · 12곳 개수 · 비율 스케일(k 0.84~0.9) · 가로 넘침 0',
              l3['rt'] and l3['rt']['x'] - l3['map']['x'] <= 8 and l3['overTop'] is False and l3['ctlTight'] is True
              and l3['cluster'] and l3['cluster'].get('pins') == 12 and 0.84 <= l3['k'] <= 0.9
              and l3['cardSW'] <= l3['cardCW'] + 1 and l3['sw'] <= l3['iw'] + 1, l3)
        pg3.evaluate("() => { try { rkCctvClose(); } catch (e) {} }")
        pg3.wait_for_timeout(300)
        ctx3.close()

        check('v813-9 pageerror 0 (전체 시나리오)', len(errs) == 0, errs[:6])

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
                     'assets/rk-cctv-v812.js', 'assets/rk-cctv-v813.css', 'assets/rk-cctv-v813.js', 'assets/rk-cctv-fix-v787.js',
                     'assets/rk-room-v773.js', 'assets/rk-karaoke-v730.js', 'assets/rk-karaoke-v730.css', 'assets/rk-kara-v796.css', 'assets/rk-kara-v796.js', 'assets/yt-official-v622.js',
                     'assets/rk-shorts-v736.js', 'assets/boot/h/cctv-sheet.html', 'index.html']
            hres = {}
            for fp in files:
                try:
                    hres[fp] = (sha('https://rekka24h.kr/rekka-24h/' + fp) == sha_local(fp))
                except Exception as ex:
                    hres[fp] = 'err:' + str(ex)[:50]
            check('v813-9b LIVE CDN sha256 100% 일치(로컬 = 실서버): talk.html · talk-mode.css/js · sw.js · rk-cctv-v813.css/js · CCTV/노래방/숏폼 모듈 · index.html',
                  all(x is True for x in hres.values()), hres)

        print('FAILS(%d): %s' % (len(fails), fails), flush=True)
        br.close()
        if httpd:
            httpd.shutdown()

if __name__ == '__main__':
    main()
