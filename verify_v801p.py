# -*- coding: utf-8 -*-
"""v801p 검증 — talk.html 3칸(좌 ? 사용법 · 중 메인 · 우 연관) + 투명 탭 + 스와이프 + 말로 좌우 칸 장전 + 전체 메뉴 4분야 서랍
   412×900 · 360×740 레이아웃(겹침 0 · 잘림 0) · JS 오류 0
   · 기능 뷰(cctv/route/fee/youtube/naver)마다 탭 라벨·기본 연관 화면 확인
   · 좌측 스와이프/탭 → [? 사용법] 카드(예시 4개 칩) · 가운데 복귀
   · 우측 스와이프/탭 → 연관 화면(톡방 뷰 즉시 전환 / 본 앱 연결 버튼)
   · "오른쪽에 유튜브 준비해 줘" → 우측 탭 '유튜브 ›' + 스와이프/탭 시 유튜브 뷰 열림 (사장님 추가 지시)
   · "왼쪽에 표준 요금표 깔아 줘" → 좌측 탭 '‹ 표준 요금표' + 스와이프 시 표준 요금표 열림
   · 홈 [전체 메뉴 한눈에 보기 (60+)] → 4분야 탭 전환 · 70개 항목 · 말로 부르는 법 · 클릭 시 뷰/본 앱 연결
"""
import os, sys, json, time, re, threading, functools, http.server, socketserver, struct
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _pw import launch
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8795
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=801p'
_CHL = '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu'
if os.path.isdir(_CHL) and _CHL not in (os.environ.get('LD_LIBRARY_PATH') or ''):
    os.environ['LD_LIBRARY_PATH'] = _CHL + ((':' + os.environ['LD_LIBRARY_PATH']) if os.environ.get('LD_LIBRARY_PATH') else '')
SUBTITLE = '말 한마디면 CCTV·지도·요금·서류까지, 필요한 화면만 바로 열려요'

STUB_MAIN = r"""<!DOCTYPE html><html><head><meta charset="utf-8"><title>stub</title></head><body>
<script>
window.__calls = [];
window.rkMenuRunKey = function(k, f){ window.__calls.push(['runKey', k, f]); return true; };
window.rkVsOpen = function(){ window.__calls.push(['rkVsOpen']); return true; };
window.rkTvOpen = function(c){ window.__calls.push(['rkTvOpen', c]); return true; };
window.rkKaraokeOpen = function(o){ window.__calls.push(['rkKaraokeOpen']); return true; };
window.rkDocCenter = function(t){ window.__calls.push(['rkDocCenter', t]); return true; };
window.rkTrOpen = function(l){ window.__calls.push(['rkTrOpen', l || '']); return true; };
window.rkShortsOpen = function(o){ window.__calls.push(['rkShortsOpen']); return true; };
window.rkMsgOpen = function(){ window.__calls.push(['rkMsgOpen']); return true; };
window.rkLifeOpen = function(o){ window.__calls.push(['rkLifeOpen']); return true; };
window.rkPublicOpen = function(o){ window.__calls.push(['rkPublicOpen']); return true; };
window.rkDocScan = function(t){ window.__calls.push(['rkDocScan', t]); return true; };
</script></body></html>"""


def wav_bytes(ms=120):
    sr = 8000; n = int(sr * ms / 1000)
    data = b'\x00\x00' * n
    hdr = b'RIFF' + struct.pack('<I', 36 + len(data)) + b'WAVEfmt ' + struct.pack('<IHHIIHH', 16, 1, 1, sr, sr * 2, 2, 16) + b'data' + struct.pack('<I', len(data))
    return hdr + data
WAV = wav_bytes(120)


def serve():
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    handler = functools.partial(H, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def install_routes(ctx):
    st = {'intent_hits': 0, 'tts_hits': 0, 'stt_hits': 0}
    def handler(route):
        url = route.request.url
        if '/api/stt' in url:
            st['stt_hits'] += 1
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'text': '안녕 레키'}))
        elif '/api/intent' in url:
            st['intent_hits'] += 1
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'intent': 'chat', 'command': ''}))
        elif '/api/tts' in url:
            st['tts_hits'] += 1
            route.fulfill(status=200, content_type='audio/wav', body=WAV)
        elif '/api/mem' in url:
            route.fulfill(status=200, content_type='application/json', body='{"ok":true}')
        elif url.rstrip('/').endswith('workers.dev'):
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'reply': '네 알겠습니다.', 'intent': 'chat', 'followups': []}))
        else:
            route.fulfill(status=200, content_type='application/json', body='{"ok":true}')
    ctx.route('https://rekka-ai-proxy.mokis6440.workers.dev/**', handler)
    ctx.route(re.compile(r'.*/index\.html\?from=talk.*'), lambda r: r.fulfill(status=200, content_type='text/html; charset=utf-8', body=STUB_MAIN))
    return st


SWIPE_JS = r"""
([sel, dx]) => {
  const el = document.querySelector(sel);
  if (!el) return 'no-el';
  const r = el.getBoundingClientRect();
  const x0 = Math.round(r.x + r.width / 2), y0 = Math.round(r.y + r.height / 2);
  const mk = (type, x) => {
    const t = new Touch({ identifier: 1, target: el, clientX: x, clientY: y0, pageX: x, pageY: y0 });
    const ev = new TouchEvent(type, { bubbles: true, cancelable: true,
      touches: type === 'touchend' ? [] : [t], targetTouches: type === 'touchend' ? [] : [t], changedTouches: [t] });
    el.dispatchEvent(ev);
  };
  mk('touchstart', x0);
  mk('touchend', x0 + dx);
  return 'ok';
}
"""

STATE_JS = r"""
() => {
  const t = window.__talk, r = document.querySelector('#talkRoot');
  const txt = id => { const e = document.querySelector(id); return e ? e.textContent.trim() : null; };
  const on = document.querySelector('.tr-view.is-on');
  const rect = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; };
  return {
    view: t.state.view, pane: t.state.pane, leftSlot: t.state.leftSlot, rightSlot: t.state.rightSlot,
    paneAttr: r.getAttribute('data-pane'), trp3: r.classList.contains('tr-p3'),
    tabsHidden: document.querySelector('#pillTabs').hidden,
    tabL: txt('#ptabLeft'), tabC: txt('#ptabCenter'), tabR: txt('#ptabRight'),
    tabLOn: document.querySelector('#ptabLeft').classList.contains('on'),
    tabCOn: document.querySelector('#ptabCenter').classList.contains('on'),
    tabROn: document.querySelector('#ptabRight').classList.contains('on'),
    onView: on ? on.getAttribute('data-view') : null,
    guideTitle: (document.querySelector('#paneLeftIn .tr-guide-head b') || {}).textContent || '',
    guideChips: [...document.querySelectorAll('#paneLeftIn .tr-gchip')].map(e => e.getAttribute('data-say')),
    relBtns: [...document.querySelectorAll('#paneRightIn .tr-rel-btn')].map(e => (e.querySelector('b') || e).textContent.trim()),
    sheetHidden: document.querySelector('#allMenuSheet').hidden,
    sheetRect: rect(document.querySelector('#allMenuSheet:not([hidden]) .tr-ms-panel')),
    tabs: [...document.querySelectorAll('#allMenuCats .tr-ms-cat')].map(e => ({ t: e.textContent.trim(), on: e.classList.contains('on') })),
    items: [...document.querySelectorAll('#allMenuList .tr-ms-item')].map(e => ({ n: (e.querySelector('b') || {}).textContent, s: (e.querySelector('.tr-ms-say') || {}).textContent })),
    count: txt('#allMenuCount'),
    panelLeft: rect(document.querySelector('#paneLeft')),
    panelRight: rect(document.querySelector('#paneRight')),
    pill: rect(document.querySelector('#pillTabs')),
    app: rect(document.querySelector('#appPane')),
    inp: rect(document.querySelector('#inputBar')),
    sizeLock: t.state.sizeLock,
    vw: innerWidth, vh: innerHeight,
    docOver: document.documentElement.scrollHeight - document.documentElement.clientHeight
  };
}
"""


def st(page):
    return page.evaluate(STATE_JS)


def swipe(page, sel, dx):
    return page.evaluate(SWIPE_JS, [sel, dx])


def main_ready(page, timeout=6000):
    page.wait_for_function("() => { try { return !!(document.querySelector('#mainFrame') && document.querySelector('#mainFrame').contentWindow && document.querySelector('#mainFrame').contentWindow.rkMenuRunKey); } catch(e){ return false; } }", timeout=timeout)


def main_calls(page):
    return page.evaluate("() => { try { return document.querySelector('#mainFrame').contentWindow.__calls || []; } catch(e){ return []; } }")


def check_layout(page, w, h, expect_p3=True):
    d = st(page)
    issues = []
    if d['docOver'] > 1: issues.append('doc overflow %s' % d['docOver'])
    if d['inp'] and d['inp']['b'] > h + 0.5: issues.append('inputbar below viewport')
    if d['pill'] and d['app']:
        p = d['pill']; a = d['app']
        if p['x'] < a['x'] - 0.5 or p['r'] > a['r'] + 0.5: issues.append('pill outside app')
        if p['r'] > w + 0.5: issues.append('pill overflow viewport')
        if p['w'] < 200: issues.append('pill narrow %s' % p['w'])
    if expect_p3 and not d['tabsHidden']:
        if d['tabL'] and len(d['tabL']) < 2: issues.append('tabL empty')
        if d['tabC'] and len(d['tabC']) < 2: issues.append('tabC empty')
        if d['tabR'] and len(d['tabR']) < 2: issues.append('tabR empty')
    return d, issues


def run():
    httpd = None if LIVE else serve()
    fails = []

    def expect(cond, msg):
        if cond:
            print('  PASS', msg, flush=True)
        else:
            fails.append(msg)
            print('  FAIL', msg, flush=True)

    with sync_playwright() as p:
        browser = launch(p, args=['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required',
                                  '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        for (w, h) in [(412, 900), (360, 740)]:
            ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, permissions=['microphone'], locale='ko-KR', service_workers=('block' if LIVE else 'allow'))
            rts = install_routes(ctx)
            page = ctx.new_page()
            errs = []
            page.on('pageerror', lambda e: errs.append(str(e)))
            print('== %dx%d ==' % (w, h), flush=True)
            page.goto((LIVE_URL + ('&t=%d' % int(time.time())) if LIVE else ('http://127.0.0.1:%d/talk.html?v=801p' % PORT)), wait_until='domcontentloaded')
            page.wait_for_function('window.__talk && document.querySelector("#allMenuBtn")', timeout=15000)
            page.wait_for_timeout(600)

            # 0) 캐시 쿼리 · 홈 부제 · 버튼
            html = page.content()
            expect(('talk-mode.js?v=801p' in html) and ('talk-mode.css?v=801p' in html), '캐시 쿼리 v=801p')
            sub = page.evaluate("() => document.querySelector('.tr-home-hero-tx p').textContent.trim()")
            expect(sub == SUBTITLE, '홈 소개 카드 부제 변경: ' + sub)
            btn_txt = page.evaluate("() => document.querySelector('#allMenuBtn').textContent.replace(/\\s+/g, ' ')")
            expect('전체 메뉴 한눈에 보기 (60+)' in btn_txt, '홈 [전체 메뉴 한눈에 보기 (60+)] 버튼: ' + btn_txt)
            d0 = st(page)
            expect(d0['tabsHidden'] and not d0['trp3'], '홈에서는 투명 탭 줄 숨김')
            page.screenshot(path='%s/v801p_%dx%d_home.png' % (SHOTS, w, h))

            # 1) 전체 메뉴 서랍 — 4분야 탭 · 70개 · 말로 부르는 법
            page.click('#allMenuBtn')
            page.wait_for_timeout(300)
            d1 = st(page)
            expect((not d1['sheetHidden']) and d1['sheetRect'] and d1['sheetRect']['h'] > 200, '서랍 열림 · 높이 %s' % (d1['sheetRect'] or {}).get('h'))
            expect(len(d1['tabs']) == 4 and '출동·요금·서류' in d1['tabs'][0]['t'] and '카메라·AI 판독' in d1['tabs'][1]['t'] and 'CCTV·길·날씨' in d1['tabs'][2]['t'] and 'TV·노래방·입점' in d1['tabs'][3]['t'], '4분야 탭 라벨: %s' % [x['t'] for x in d1['tabs']])
            counts = []
            for ci in range(4):
                page.click('#allMenuCats .tr-ms-cat[data-cat="%d"]' % ci)
                page.wait_for_timeout(120)
                dc = st(page)
                counts.append(len(dc['items']))
                expect(all(it['s'] and it['s'].startswith('말로: “') for it in dc['items']), '분야 %d 말로 부르는 법 한 줄 표기(%d개)' % (ci + 1, len(dc['items'])))
                expect(dc['tabs'][ci]['on'], '분야 %d 탭 활성' % (ci + 1))
            expect(sum(counts) >= 60, '전체 메뉴 합계 %d개 (60+) — %s' % (sum(counts), counts))
            page.screenshot(path='%s/v801p_%dx%d_allmenu.png' % (SHOTS, w, h))
            # 서랍 항목 클릭: 4분야 '노래방' → 본 앱 연결
            page.click('#allMenuCats .tr-ms-cat[data-cat="3"]')
            page.wait_for_timeout(120)
            k_idx = page.evaluate("() => window.__talk.ALL_MENU[3].items.findIndex(x => x[0] === '노래방')")
            page.click('#allMenuList .tr-ms-item[data-ii="%d"]' % k_idx)
            page.wait_for_timeout(200)
            main_ready(page)
            page.wait_for_timeout(500)
            calls = main_calls(page)
            s_menu = st(page)
            expect(s_menu['sheetHidden'], '메뉴 항목 클릭 시 서랍 닫힘')
            expect(s_menu['view'] == 'main', '노래방 클릭 → 본 앱 화면 전환')
            expect(['rkKaraokeOpen'].count(calls[-1][0]) == 1 if calls else False, '본 앱 rkKaraokeOpen 호출: %s' % (calls[-1] if calls else None))
            page.screenshot(path='%s/v801p_%dx%d_fullapp.png' % (SHOTS, w, h))

            # 2) 도로 CCTV 뷰 → 3칸 탭 라벨
            page.evaluate("() => window.__talk.openView('cctv', {raw:''})")
            page.wait_for_timeout(700)
            d2, iss2 = check_layout(page, w, h)
            expect(not iss2, 'CCTV 뷰 레이아웃 문제 0: %s' % iss2)
            expect(not d2['tabsHidden'] and d2['trp3'], 'CCTV 뷰에서 투명 탭 줄 표시')
            expect(d2['tabL'] == '‹ ? 사용법' and d2['tabC'] == '● 도로 CCTV' and d2['tabR'] == '경로 지도 ›', '탭 라벨(3칸): %s | %s | %s' % (d2['tabL'], d2['tabC'], d2['tabR']))
            expect(d2['pane'] == 'center' and d2['tabCOn'], '기본 포커스 = 가운데')
            page.screenshot(path='%s/v801p_%dx%d_cctv_center.png' % (SHOTS, w, h))

            # 3) 왼쪽 스와이프(손가락 오른쪽으로) → ? 사용법 카드
            r = swipe(page, '#pillTabs', 70)
            page.wait_for_timeout(420)
            d3 = st(page)
            expect(r == 'ok' and d3['pane'] == 'left' and d3['paneAttr'] == 'left' and d3['tabLOn'], '스와이프 → 왼쪽 ? 사용법 판 열림')
            expect('도로 CCTV' in d3['guideTitle'] and len(d3['guideChips']) == 4, '사용법 카드: %s / 칩 %s' % (d3['guideTitle'], d3['guideChips']))
            expect(d3['panelLeft']['x'] >= -2, '사용법 판이 화면 안으로 들어옴 x=%s' % d3['panelLeft']['x'])
            page.screenshot(path='%s/v801p_%dx%d_cctv_guide.png' % (SHOTS, w, h))
            # 칩 눌러 바로 실행 ('전체 창 열어' → 위 화면 full)
            if '전체 창 열어' in d3['guideChips']:
                idx = d3['guideChips'].index('전체 창 열어')
                page.click('#paneLeftIn .tr-gchip[data-say="전체 창 열어"]')
                page.wait_for_timeout(450)
                d3b = st(page)
                expect(d3b['sizeLock'] == 'full', '사용법 칩 클릭 → 바로 실행(전체 창): %s' % d3b['sizeLock'])
                page.evaluate("() => { window.__talk.applySize(''); }")
                page.wait_for_timeout(200)
            # 가운데 복귀 (탭)
            page.click('#ptabCenter')
            page.wait_for_timeout(420)
            d3c = st(page)
            expect(d3c['pane'] == 'center' and d3c['tabCOn'], '탭 클릭 → 가운데 복귀')

            # 4) 오른쪽 탭 → 기본 연관 화면(경로 지도) 열림
            page.click('#ptabRight')
            page.wait_for_timeout(600)
            d4 = st(page)
            expect(d4['view'] == 'route' and d4['onView'] == 'route' and d4['tabC'] == '● 경로 지도' and d4['tabR'] == '도로 CCTV ›', '우측 탭 → 연관 화면(경로 지도) 열림 · 탭 %s / %s' % (d4['tabC'], d4['tabR']))
            expect(d4['pane'] == 'center', '연관 화면이 새 가운데로 자리잡음')
            # 지도 위 스와이프는 무시 (충돌 방지)
            r_map = swipe(page, '#routeMap', -80)
            page.wait_for_timeout(250)
            d4b = st(page)
            expect(d4b['view'] == 'route' and d4b['pane'] == 'center', '지도 내부 스와이프는 화면 전환 없음(충돌 방지)')
            # 상단 바 스와이프 왼쪽 → 기본 우측(CCTV) 바로 열림
            swipe(page, '.tr-appbar .tr-chips', -80)
            page.wait_for_timeout(600)
            d4c = st(page)
            expect(d4c['view'] == 'cctv', '상단 바 스와이프 → 우측 연관(도로 CCTV) 전환: %s' % d4c['view'])

            # 5) 표준 요금표 → 우측 = 요금 계산기·구난동의서 (본 앱 연결)
            page.evaluate("() => window.__talk.openView('fee', {raw:''})")
            page.wait_for_timeout(500)
            d5 = st(page)
            expect(d5['tabC'] == '● 표준 요금표' and d5['tabR'] == '요금 계산기·동의서 ›', '요금표 탭 라벨: %s | %s' % (d5['tabC'], d5['tabR']))
            swipe(page, '#pillTabs', -70)
            page.wait_for_timeout(400)
            d5b = st(page)
            expect(d5b['pane'] == 'right' and d5b['tabROn'] and d5b['panelRight']['r'] <= w + 2, '요금표 우측 판 열림')
            expect('요금 계산기 열기' in d5b['relBtns'] and '구난동의서 바로 열기' in d5b['relBtns'], '요금표 우측 버튼: %s' % d5b['relBtns'])
            page.screenshot(path='%s/v801p_%dx%d_fee_right.png' % (SHOTS, w, h))
            page.click('#paneRightIn [data-full="consent"]')
            page.wait_for_timeout(250)
            main_ready(page)
            page.wait_for_timeout(500)
            calls5 = main_calls(page)
            s5c = st(page)
            expect(s5c['view'] == 'main' and calls5 and calls5[-1][:2] == ['runKey', 'consent'], '구난동의서 버튼 → 본 앱 rkMenuRunKey(consent, apps): %s' % (calls5[-1] if calls5 else None))

            # 6) 유튜브 → 우측 = 레키 TV·노래방 (본 앱 연결)
            page.evaluate("() => window.__talk.openView('youtube', {raw:''})")
            page.wait_for_timeout(400)
            d6 = st(page)
            expect(d6['tabC'] == '● 유튜브' and d6['tabR'] == '레키 TV·노래방 ›', '유튜브 탭 라벨: %s | %s' % (d6['tabC'], d6['tabR']))
            swipe(page, '#pillTabs', -70)
            page.wait_for_timeout(400)
            d6b = st(page)
            expect(d6b['pane'] == 'right' and '레키 TV 열기' in d6b['relBtns'] and '노래방 열기' in d6b['relBtns'], '유튜브 우측 버튼: %s' % d6b['relBtns'])
            page.click('#paneRightIn [data-full="tv"]')
            page.wait_for_timeout(250)
            main_ready(page)
            page.wait_for_timeout(600)
            calls6 = main_calls(page)
            ok_tv = bool(calls6 and any(c[0] == 'rkVsOpen' for c in calls6) and any(c[0] == 'rkTvOpen' and c[1] == 'youtube' for c in calls6))
            expect(st(page)['view'] == 'main' and ok_tv, '레키 TV 버튼 → 본 앱 rkVsOpen + rkTvOpen(youtube): %s' % (calls6[-3:],))

            # 7) 네이버 → 우측 = 유튜브
            page.evaluate("() => window.__talk.openView('naver', {raw:''})")
            page.wait_for_timeout(400)
            d7 = st(page)
            expect(d7['tabC'] == '● 네이버' and d7['tabR'] == '유튜브 ›', '네이버 탭 라벨: %s | %s' % (d7['tabC'], d7['tabR']))
            swipe(page, '#pillTabs', -70)
            page.wait_for_timeout(500)
            d7b = st(page)
            expect(d7b['view'] == 'youtube' and d7b['onView'] == 'youtube', '네이버 우측 스와이프 → 유튜브 뷰: %s' % d7b['view'])

            # 8) 말로 좌우 칸 장전: "오른쪽에 유튜브 준비해 줘" (사장님 추가 지시)
            page.evaluate("() => window.__talk.openView('cctv', {raw:''})")
            page.wait_for_timeout(500)
            m = page.evaluate("""() => {
              const f = window.__talk.matchSlotAssignCmd;
              const pos = ["오른쪽에 유튜브 준비해 줘","우측에 CCTV 넣어 줘","왼쪽에 표준 요금표 깔아 줘","좌측에 경로 지도 준비해","오른쪽에 도로 CCTV 준비해줘","왼쪽에 사용법 준비해 줘","오른쪽에 네이버 띄워 줘"];
              const neg = ["CCTV 보여줘","유튜브 열어줘","표준 요금표 띄워줘","화면 늘려 줘","전체 창 열어","오른쪽에 있는 CCTV 보여줘","매송 IC에서 천안 IC까지","네이버 검색해줘"];
              return { pos_bad: pos.filter(x => !f(x)), neg_bad: neg.filter(x => !!f(x)) };
            }""")
            expect(len(m['pos_bad']) == 0, '좌우 칸 장전 말 전부 매칭: %s' % (m['pos_bad'],))
            expect(len(m['neg_bad']) == 0, '다른 명령과 안 겹침: %s' % (m['neg_bad'],))
            ih0 = rts['intent_hits']
            page.evaluate('window.__talk.handleUserText("오른쪽에 유튜브 준비해 줘", {via:"voice"})')
            page.wait_for_timeout(700)
            d8 = st(page)
            says = page.evaluate("() => [...document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')].map(e => e.innerText.trim())")
            print('  replies:', json.dumps(says[-2:], ensure_ascii=False), flush=True)
            expect(d8['view'] == 'cctv' and d8['pane'] == 'center', '가운데 화면(CCTV) 유지')
            expect(d8['rightSlot'] == 'youtube' and d8['tabR'] == '유튜브 ›', '우측 탭 라벨 → 유튜브 › : %s (slot=%s)' % (d8['tabR'], d8['rightSlot']))
            expect(any('오른쪽 칸에 유튜브를 준비해 뒀어요! 옆으로 넘기면 바로 나와요.' in x for x in says), '레키 답변 문구 정확')
            expect(rts['intent_hits'] == ih0, '네트워크(/api/intent) 없이 즉시 처리')
            page.screenshot(path='%s/v801p_%dx%d_slot_voice.png' % (SHOTS, w, h))
            # 우측 스와이프 → 유튜브 뷰 열림
            swipe(page, '#pillTabs', -70)
            page.wait_for_timeout(700)
            d8b = st(page)
            expect(d8b['view'] == 'youtube' and d8b['onView'] == 'youtube' and d8b['tabC'] == '● 유튜브' and d8b['rightSlot'] is None, '우측 스와이프 → 유튜브 뷰 열림: %s' % d8b['view'])
            page.screenshot(path='%s/v801p_%dx%d_after_slot_swipe.png' % (SHOTS, w, h))

            # 8-1) 탭 클릭으로도 열림: "오른쪽에 네이버 준비해 줘" → 우측 탭 클릭 → 네이버 뷰
            page.evaluate("() => window.__talk.openView('fee', {raw:''})")
            page.wait_for_timeout(300)
            page.evaluate('window.__talk.handleUserText("오른쪽에 네이버 준비해 줘", {via:"voice"})')
            page.wait_for_timeout(600)
            d8c = st(page)
            expect(d8c['tabR'] == '네이버 ›' and d8c['rightSlot'] == 'naver', '오른쪽에 네이버 준비해 줘 → 탭 %s' % d8c['tabR'])
            page.click('#ptabRight')
            page.wait_for_timeout(500)
            d8d = st(page)
            expect(d8d['view'] == 'naver' and d8d['onView'] == 'naver', '우측 탭 클릭 → 네이버 뷰: %s' % d8d['view'])

            # 9) "왼쪽에 표준 요금표 깔아 줘" → 좌측 탭 라벨 + 스와이프로 요금표 열림
            page.evaluate("() => window.__talk.openView('cctv', {raw:''})")
            page.wait_for_timeout(400)
            page.evaluate('window.__talk.handleUserText("왼쪽에 표준 요금표 깔아 줘", {via:"voice"})')
            page.wait_for_timeout(600)
            d9 = st(page)
            says9 = page.evaluate("() => [...document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')].map(e => e.innerText.trim())")
            expect(d9['leftSlot'] == 'fee' and d9['tabL'] == '‹ 표준 요금표', '왼쪽 탭 라벨 → ‹ 표준 요금표 : %s (slot=%s)' % (d9['tabL'], d9['leftSlot']))
            expect(any('왼쪽 칸에 표준 요금표를 준비해 뒀어요! 옆으로 넘기면 바로 나와요.' in x for x in says9), '왼쪽 칸 레키 답변 문구')
            swipe(page, '#pillTabs', 70)
            page.wait_for_timeout(500)
            d9b = st(page)
            expect(d9b['view'] == 'fee' and d9b['onView'] == 'fee' and d9b['tabC'] == '● 표준 요금표', '왼쪽 스와이프 → 표준 요금표 열림: %s' % d9b['view'])

            # 10) 마지막 레이아웃 · JS 오류
            page.evaluate("() => window.__talk.openView('fee', {raw:''})")
            page.wait_for_timeout(400)
            df, issf = check_layout(page, w, h)
            expect(not issf, '%dx%d 최종 레이아웃 문제 0: %s' % (w, h, issf))
            expect(len(errs) == 0, 'pageerror 0: %s' % (errs,))
            page.screenshot(path='%s/v801p_%dx%d_final.png' % (SHOTS, w, h))
            ctx.close()
        browser.close()
    if httpd: httpd.shutdown()
    print('\n==== SUMMARY v801p (%s) ====' % ('LIVE' if LIVE else 'LOCAL'), flush=True)
    print('PASS' if not fails else 'FAIL(%d)' % len(fails), flush=True)
    for f in fails:
        print(' - ' + f)
    return 0 if not fails else 1


if __name__ == '__main__':
    sys.exit(run())
