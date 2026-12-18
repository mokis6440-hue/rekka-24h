# -*- coding: utf-8 -*-
"""v801r 검증 — ① 대문 [말로 바로 물어보기] → talk.html?v=801r&auto=1 직통(연속 대화·마이크 자동 시작, 권한 거부 시 안전 해제)
   ② 네이버 공식 규칙 “네이버에서 ○○○ 검색해 줘” 안내 + 검색어 없을 때 안내·추천 칩 3개·초록 [네이버 열기]
   ③ [전체 메뉴 한눈에 보기] 🔒 관리자 탭 분리 · 평소 잠금 · 4984 확인 후 출동 관제·청구·견적·정산·서류함·광고현황 세트
   412×900 · 360×740 레이아웃(겹침 0 · 잘림 0) · JS 오류 0"""
import os, sys, json, time, re, struct, threading, functools, http.server, socketserver
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _pw import launch
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8799
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=801r'
LIVE_INDEX = 'https://rekka24h.kr/rekka-24h/index.html'
_CHL = '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu'
if os.path.isdir(_CHL) and _CHL not in (os.environ.get('LD_LIBRARY_PATH') or ''):
    os.environ['LD_LIBRARY_PATH'] = _CHL + ((':' + os.environ['LD_LIBRARY_PATH']) if os.environ.get('LD_LIBRARY_PATH') else '')

STUB_MAIN = r"""<!DOCTYPE html><html><head><meta charset="utf-8"><title>stub</title></head><body>
<script>
window.__calls = [];
window.rkMenuRunKey = function(k, f){ window.__calls.push(['runKey', k, f]); return true; };
window.openAdminSheet = function(){ window.__calls.push(['openAdminSheet']); return true; };
window.admTab = function(t){ window.__calls.push(['admTab', t]); return true; };
window.rkDocCenter = function(t){ window.__calls.push(['rkDocCenter', t]); return true; };
window.openAdSheet = function(s){ window.__calls.push(['openAdSheet', s]); return true; };
window.rkPublicOpen = function(o){ window.__calls.push(['rkPublicOpen']); return true; };
</script></body></html>"""


def wav_bytes(ms=120):
    sr = 8000; n = int(sr * ms / 1000)
    data = b'\x00\x00' * n
    hdr = b'RIFF' + struct.pack('<I', 36 + len(data)) + b'WAVEfmt ' + struct.pack('<IHHIIHH', 16, 1, 1, sr, sr * 2, 2, 16) + b'data' + struct.pack('<I', len(data))
    return hdr + data
WAV = wav_bytes(120)


class TS(socketserver.ThreadingTCPServer):
    allow_reuse_address = True


def serve():
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    handler = functools.partial(H, directory=ROOT)
    httpd = TS(('127.0.0.1', PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def install_routes(ctx, st):
    def handler(route):
        url = route.request.url
        if '/api/stt' in url:
            st['stt'] += 1
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'text': '안녕 레키'}))
        elif '/api/intent' in url:
            st['intent'] += 1
            txt = ''
            try:
                body = json.loads(route.request.post_data or '{}')
                txt = str(body.get('text') or '')
            except Exception:
                pass
            if '네이버' in txt:
                route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'intent': 'naver', 'command': txt}))
            else:
                route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'intent': 'chat', 'command': ''}))
        elif '/api/tts' in url:
            st['tts'] += 1
            route.fulfill(status=200, content_type='audio/wav', body=WAV)
        elif '/api/yt-search' in url:
            st['yt'] = st.get('yt', 0) + 1
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': [
                {'id': 'abc123', 'title': '이선희 소녀의 기도', 'ch': '이선희', 'dur': '3:12'},
                {'id': 'def456', 'title': '임영웅 사랑은 늘 도망가', 'ch': '임영웅', 'dur': '4:01'},
                {'id': 'ghi789', 'title': '아이유 밤편지', 'ch': '아이유', 'dur': '4:12'}]}, ensure_ascii=False))
        elif 'youtube.com/embed' in url:
            route.fulfill(status=200, content_type='text/html; charset=utf-8', body='<!DOCTYPE html><html><body>yt</body></html>')
        elif '/api/mem' in url:
            route.fulfill(status=200, content_type='application/json', body='{"ok":true}')
        elif 'rekka-ai-proxy.mokis6440.workers.dev' in url:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'reply': '네, 알겠습니다.', 'intent': 'chat', 'followups': [], 'items': []}))
        else:
            route.fulfill(status=200, content_type='application/json', body='{"ok":true}')
    ctx.route('https://rekka-ai-proxy.mokis6440.workers.dev/**', handler)
    ctx.route(re.compile(r'.*/index\.html\?from=talk.*'), lambda r: r.fulfill(status=200, content_type='text/html; charset=utf-8', body=STUB_MAIN))
    ctx.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(status=200, content_type='text/html; charset=utf-8', body='<!DOCTYPE html><html><body>yt</body></html>'))
    return st


STATE_JS = r"""
() => {
  const t = window.__talk, r = document.querySelector('#talkRoot');
  const vis = sel => { const e = document.querySelector(sel); if (!e || e.hidden) return false; const s = getComputedStyle(e); return s.display !== 'none' && s.visibility !== 'hidden' && e.getBoundingClientRect().width > 0; };
  const rect = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; };
  const txt = sel => { const e = document.querySelector(sel); return e ? e.textContent.trim() : null; };
  return {
    view: t.state.view, cont: !!t.state.continuous, rec: !!t.state.rec,
    adminUnlocked: !!t.state.adminUnlocked,
    autoparam: window.__talkAutoParam || 0,
    naverHint: txt('#naverHint'), naverInput: (document.querySelector('#naverInput') || {}).value,
    naverOpenTxt: txt('#naverOpen'), naverOpenHref: (document.querySelector('#naverOpen') || {}).getAttribute ? document.querySelector('#naverOpen').getAttribute('href') : null,
    naverChips: [...document.querySelectorAll('#naverChips .tr-naver-chip')].map(e => e.textContent.trim()),
    naverChipsVis: vis('#naverChips'), naverLinksCount: document.querySelectorAll('.tr-naver-links').length,
    naverOpenHrefFull: (document.querySelector('#naverOpen') || {}).href || null,
    ytListHidden: !!(document.querySelector('#ytList') && document.querySelector('#ytList').hidden),
    ytListVis: vis('#ytList'), ytListItems: document.querySelectorAll('#ytList .tr-yt-item').length,
    ytFrameVid: (document.querySelector('#ytFrame') || {}).getAttribute ? document.querySelector('#ytFrame').getAttribute('data-vid') : null,
    ytFrameHidden: !!(document.querySelector('#ytFrame') && document.querySelector('#ytFrame').hidden),
    ytWrapVis: vis('#ytPlayerWrap'),
    naverHintRect: rect(document.querySelector('#naverHint')),
    naverChipsRect: rect(document.querySelector('#naverChips')),
    naverOpenRect: rect(document.querySelector('#naverOpen')),
    guideChips: [...document.querySelectorAll('#paneLeftIn .tr-gchip')].map(e => e.getAttribute('data-say')),
    guideSub: txt('#paneLeftIn .tr-guide-sub'), guideNote: txt('#paneLeftIn .tr-guide-note'),
    menuOpen: !!(document.querySelector('#allMenuSheet') && !document.querySelector('#allMenuSheet').hidden),
    cats: [...document.querySelectorAll('#allMenuCats .tr-ms-cat')].map(e => e.textContent.trim()),
    catOn: (document.querySelector('#allMenuCats .tr-ms-cat.on') || {}).getAttribute ? document.querySelector('#allMenuCats .tr-ms-cat.on').getAttribute('data-cat') : null,
    menuCount: txt('#allMenuCount'),
    items: [...document.querySelectorAll('#allMenuList .tr-ms-item')].map(e => ({ name: (e.querySelector('b') || e).textContent.trim(), say: (e.querySelector('.tr-ms-say') || e).textContent.trim() })),
    admLock: !!document.querySelector('#admLock'),
    admErrVis: vis('#admLockErr'),
    admInput: !!document.querySelector('#admLockInput'),
    admGroups: [...document.querySelectorAll('.tr-adm-grouphead b')].map(e => e.textContent.trim()),
    admItems: [...document.querySelectorAll('.tr-ms-item-adm')].map(e => (e.querySelector('b') || e).textContent.trim()),
    admBar: !!document.querySelector('.tr-adm-bar'),
    sheetRect: rect(document.querySelector('.tr-ms-panel')),
    listRect: rect(document.querySelector('#allMenuList')),
    lockRect: rect(document.querySelector('#admLock')),
    app: rect(document.querySelector('#appPane')),
    inp: rect(document.querySelector('#inputBar')),
    vw: innerWidth, vh: innerHeight,
    docOver: document.documentElement.scrollHeight - document.documentElement.clientHeight,
    status: txt('#rekkiStatus'), contLabel: txt('#contLabel'),
    contAria: (document.querySelector('#contBtn') || {}).getAttribute ? document.querySelector('#contBtn').getAttribute('aria-pressed') : null,
    bubbles: [...document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')].map(e => e.innerText.trim()),
    userBubbles: [...document.querySelectorAll('#bubbles .tr-msg.user .tr-bub')].map(e => e.innerText.trim()),
    lastStt: window.__talkLastStt || null
  };
}
"""


def st(page):
    return page.evaluate(STATE_JS)


def main_ready(page, timeout=6000):
    page.wait_for_function("() => { try { return !!(document.querySelector('#mainFrame') && document.querySelector('#mainFrame').contentWindow && document.querySelector('#mainFrame').contentWindow.rkMenuRunKey); } catch(e){ return false; } }", timeout=timeout)


def main_calls(page):
    return page.evaluate("() => { try { return document.querySelector('#mainFrame').contentWindow.__calls || []; } catch(e){ return []; } }")


def check_layout(d, h):
    issues = []
    if d['docOver'] > 1: issues.append('doc overflow %s' % d['docOver'])
    if d['inp'] and d['inp']['b'] > h + 0.5: issues.append('inputbar below viewport')
    if d['naverHintRect'] and d['app']:
        for k in ('naverHintRect', 'naverChipsRect', 'naverOpenRect'):
            b = d.get(k)
            if b and (b['x'] < d['app']['x'] - 0.5 or b['r'] > d['app']['r'] + 0.5):
                issues.append('%s outside app' % k)
    if d['sheetRect'] and d.get('menuOpen'):
        s = d['sheetRect']
        if s['y'] < -1 or s['b'] > h + 1: issues.append('sheet panel outside viewport %s..%s' % (s['y'], s['b']))
        if s['w'] < 300: issues.append('sheet panel narrow %s' % s['w'])
    if d['lockRect']:
        l = d['lockRect']; lr = d['listRect']
        if lr and (l['x'] < lr['x'] - 1 or l['r'] > lr['r'] + 1): issues.append('adm lock outside list')
    return issues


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
            print('== %dx%d ==' % (w, h), flush=True)
            st_routes = {'intent': 0, 'tts': 0, 'stt': 0}
            ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, permissions=['microphone'], locale='ko-KR', service_workers=('block' if LIVE else 'allow'))
            install_routes(ctx, st_routes)
            page = ctx.new_page()
            errs = []
            page.on('pageerror', lambda e: errs.append(str(e)))
            BASE = ('https://rekka24h.kr/rekka-24h/' if LIVE else ('http://127.0.0.1:%d/' % PORT))
            URL = (LIVE_URL + ('&t=%d' % int(time.time())) if LIVE else ('http://127.0.0.1:%d/talk.html?v=801r' % PORT))
            page.goto(URL, wait_until='domcontentloaded')
            page.wait_for_function('window.__talk', timeout=15000)
            page.wait_for_timeout(600)

            # ── 0) 캐시 쿼리 · 기본
            html = page.content()
            expect(('talk-mode.js?v=801r' in html) and ('talk-mode.css?v=801r' in html), '캐시 쿼리 talk-mode css/js v=801r')
            d0 = st(page)
            expect(not d0['cont'] and not d0['rec'], 'auto 파라미터 없으면 연속 대화·녹음 자동 시작 안 함')
            page.screenshot(path='%s/v801r_%dx%d_home.png' % (SHOTS, w, h))

            # ── 1) ② 네이버 공식 규칙
            expect(d0['naverHint'] == '말해 보세요: ‘네이버에서 ○○○ 검색해 줘’', '네이버 패널 초기 안내 문구: %s' % d0['naverHint'])
            expect(d0['naverChips'] == ['주변 맛집', '부곡동 날씨', '삼천당제약'], '추천 검색 칩 3개: %s' % d0['naverChips'])
            expect(d0['naverLinksCount'] == 0, '기존 하단 4개 큰 버튼(tr-naver-links) 제거됨')
            page.evaluate("window.__talk.openView('naver', {raw:''})")
            page.wait_for_timeout(450)
            expect(st(page)['naverChipsVis'], '네이버 화면에서 추천 칩 3개가 한 줄로 보임')
            page.evaluate("window.__talk.handleUserText('네이버 열어줘', {via:'voice'})")
            page.wait_for_timeout(700)
            dn = st(page)
            expect(dn['view'] == 'naver' and dn['naverInput'] == '' and dn['naverOpenTxt'] == '네이버 열기' and dn['naverOpenHref'] == 'https://www.naver.com/',
                   '“네이버 열어줘” → 검색어 비움 + [네이버 열기] 초록 버튼: %s / %s' % (dn['naverInput'], dn['naverOpenTxt']))
            bg = page.evaluate("getComputedStyle(document.querySelector('#naverOpen')).backgroundImage + '|' + getComputedStyle(document.querySelector('#naverOpen')).color")
            expect(('#03c75a' in bg or 'rgb(3, 199, 90)' in bg) and ('255' in bg), '네이버 열기 버튼 초록색: %s' % bg[:80])
            expect(dn['naverHint'] == '말해 보세요: ‘네이버에서 ○○○ 검색해 줘’', '검색어 없을 때 안내 문구 유지: %s' % dn['naverHint'])
            expect(('열어줘' not in (dn['naverHint'] or '')) and ('열어줘' not in (dn['bubbles'][-1] or '').replace('“네이버에서 ○○○ 검색해 줘”', '')), '어색한 “열어줘” 잔존 없음 (안내 문구·답변)')
            page.screenshot(path='%s/v801r_%dx%d_naver_open.png' % (SHOTS, w, h))
            # 추천 칩 톡 → 공식 규칙 그대로 동작
            page.locator('.tr-naver-chip[data-naver-q="주변 맛집"]').click()
            page.wait_for_timeout(900)
            dc = st(page)
            expect(dc['naverInput'] == '주변 맛집' and 'search.naver.com' in (dc['naverOpenHref'] or '') and '주변 맛집' in (dc['naverOpenTxt'] or ''),
                   '추천 칩 [주변 맛집] 톡 → “네이버에서 주변 맛집 검색해 줘”와 동일: inp=%s open=%s' % (dc['naverInput'], dc['naverOpenTxt']))
            expect(dc['userBubbles'] and dc['userBubbles'][-1] == '네이버에서 주변 맛집 검색해 줘', '칩 톡이 공식 규칙 문장으로 전달됨: %s' % (dc['userBubbles'][-1:] or []))
            page.screenshot(path='%s/v801r_%dx%d_naver_chip.png' % (SHOTS, w, h))
            # 말로 직접: “네이버에서 삼천당제약 검색해 줘”
            page.evaluate("window.__talk.handleUserText('네이버에서 삼천당제약 검색해 줘', {via:'voice'})")
            page.wait_for_timeout(800)
            dm = st(page)
            expect(dm['naverInput'] == '삼천당제약' and '%EC%82%BC%EC%B2%9C%EB%8B%B9%EC%A0%9C%EC%95%BD' in (dm['naverOpenHrefFull'] or ''), '“네이버에서 삼천당제약 검색해 줘” → 검색어·링크 반영: %s / %s' % (dm['naverInput'], dm['naverOpenHrefFull']))
            # [? 사용법] 안내 글
            page.evaluate("window.__talk.showPane('left')")
            page.wait_for_timeout(250)
            dg = st(page)
            g_all = ' '.join((dg['guideChips'] or []) + [dg['guideSub'] or '', dg['guideNote'] or ''])
            expect('네이버에서 ○○○ 검색해 줘' in g_all and '네이버에서 주변 맛집 검색해 줘' in (dg['guideChips'] or []),
                   '[? 사용법] 안내 글에 공식 규칙 “네이버에서 ○○○ 검색해 줘” 표기: %s' % ((dg['guideChips'] or [])[:1]))
            page.screenshot(path='%s/v801r_%dx%d_naver_guide.png' % (SHOTS, w, h))
            page.evaluate("window.__talk.showPane('center')")
            page.wait_for_timeout(150)

            # ── 2) ③ 관리자 탭 분리 & 잠금
            page.evaluate("window.__talk.openView('home')")
            page.wait_for_timeout(300)
            page.locator('#allMenuBtn').click()
            page.wait_for_timeout(300)
            a0 = st(page)
            expect(a0['menuOpen'] and len(a0['cats']) == 5 and a0['cats'][-1] == '🔒 관리자', '전체 메뉴 탭 5개(4분야 + 🔒 관리자): %s' % a0['cats'])
            banned = ['청구', '견적', '회원결재', '정산', '서류함', '문서함', '라이드', '작업일보', '전국 관제', '광고현황', '물류 관제', '세금계산서', '법인·물류']
            gen_text = ''
            for ci in range(4):
                page.locator('#allMenuCats .tr-ms-cat[data-cat="%d"]' % ci).click()
                page.wait_for_timeout(120)
                items = st(page)['items']
                gen_text += ' | '.join(x['name'] for x in items) + ' | '
            bad = [b for b in banned if b in gen_text]
            expect(not bad, '일반 4분야 탭에 관리자 항목 숨김 (발견: %s)' % bad)
            # 관리자 탭 클릭 → 잠김
            page.locator('#allMenuCats .tr-ms-cat[data-cat="4"]').click()
            page.wait_for_timeout(220)
            al = st(page)
            expect(al['catOn'] == '4' and al['admLock'] and len(al['items']) == 0 and al['menuCount'] == '잠김',
                   '🔒 관리자 탭 클릭 → 평소 잠긴 화면(항목 닫힘·개수 잠김): lock=%s items=%d count=%s' % (al['admLock'], len(al['items']), al['menuCount']))
            page.screenshot(path='%s/v801r_%dx%d_admin_lock.png' % (SHOTS, w, h))
            # 틀린 비밀번호
            page.fill('#admLockInput', '1234')
            page.locator('#admLockForm button').click()
            page.wait_for_timeout(150)
            aw = st(page)
            expect(aw['admLock'] and aw['admErrVis'], '틀린 비밀번호 → 오류 안내 + 잠금 유지')
            # 맞는 비밀번호 4984
            page.fill('#admLockInput', '4984')
            page.locator('#admLockForm button').click()
            page.wait_for_timeout(250)
            au = st(page)
            expect(au['adminUnlocked'] and not au['admLock'] and au['admGroups'] == ['출동 관제', '청구·견적', '정산·서류함', '광고현황'],
                   '비밀번호 4984 확인 → 관리자 4세트 열림: %s' % au['admGroups'])
            need = ['전국 관제', '청구서·견적서', '회원결재·정산', '내 작업일보', '만능 문서함(서류함)', '라이드 ERP', '광고현황 관리']
            miss = [n for n in need if n not in au['admItems']]
            expect(not miss and len(au['admItems']) >= 10, '관리자 세트에 필수 항목 포함(%d개): 빠짐 %s' % (len(au['admItems']), miss))
            ls = page.evaluate("localStorage.getItem('rk_admin_key_v1')")
            expect(ls == '4984', '관리자 인증 저장(rk_admin_key_v1=4984): %s' % ls)
            page.screenshot(path='%s/v801r_%dx%d_admin_open.png' % (SHOTS, w, h))
            # 관리자 항목 톡 → 본 앱 관리자 화면 연결
            page.locator('.tr-ms-item-adm', has_text='청구서·견적서').click()
            main_ready(page)
            page.wait_for_timeout(700)
            c1 = main_calls(page)
            expect(st(page)['view'] == 'main' and c1 and c1[-1] == ['runKey', 'bill', 'gate'],
                   '관리자 항목 [청구서·견적서] → 본 앱 관리자 청구(runKey bill): %s' % (c1[-1] if c1 else None))
            # 다시 열어 회원결재·정산(adm:settle) 클릭
            page.evaluate("window.__talk.openAllMenu('admin')")
            page.wait_for_timeout(200)
            page.locator('.tr-ms-item-adm', has_text='회원결재·정산').click()
            page.wait_for_timeout(900)
            c2 = main_calls(page)
            expect(any(x[:2] == ['admTab', 'settle'] for x in c2), '관리자 항목 [회원결재·정산] → 본 앱 관리자 정산 탭(admTab settle): %s' % c2[-2:])

            # 말로: “관리자 열어줘” → 잠긴 관리자 탭 · “4984” → 열림 (새로고침 = 잠금 초기화)
            page.goto(URL + ('&r=2' if '?' in URL else '?r=2'), wait_until='domcontentloaded')
            page.wait_for_function('window.__talk', timeout=15000)
            page.wait_for_timeout(500)
            page.evaluate("window.__talk.handleUserText('관리자 열어줘', {via:'voice'})")
            page.wait_for_timeout(700)
            v1 = st(page)
            expect(v1['menuOpen'] and v1['catOn'] == '4' and v1['admLock'] and not v1['adminUnlocked'],
                   '말로 “관리자 열어줘” → 잠긴 🔒 관리자 탭 열림(비밀번호 대기)')
            page.evaluate("window.__talk.handleUserText('4984', {via:'voice'})")
            page.wait_for_timeout(700)
            v2 = st(page)
            expect(v2['adminUnlocked'] and v2['admGroups'] == ['출동 관제', '청구·견적', '정산·서류함', '광고현황'] and len(v2['admItems']) >= 10,
                   '말로 “4984” → 비밀번호 확인 후 관리자 4세트 열림: %s' % v2['admGroups'])
            page.evaluate("window.__talk.closeAllMenu()")
            page.wait_for_timeout(150)

            # ── 3) ① auto=1 직통: 자동 연속 대화 + 마이크 시작
            page2 = ctx.new_page()
            errs2 = []
            page2.on('pageerror', lambda e: errs2.append(str(e)))
            AUTO_URL = (LIVE_URL + '&auto=1&t=%d' % int(time.time())) if LIVE else ('http://127.0.0.1:%d/talk.html?v=801r&auto=1' % PORT)
            page2.goto(AUTO_URL, wait_until='domcontentloaded')
            page2.wait_for_function('window.__talk', timeout=15000)
            page2.wait_for_timeout(1300)
            da = st(page2)
            expect(da['autoparam'] == 1 and da['cont'] and da['rec'], 'auto=1 → state.continuous=true + startRec() 녹음 시작: cont=%s rec=%s' % (da['cont'], da['rec']))
            expect(da['contAria'] == 'true' and da['contLabel'] == '대화 중' and '연속 대화' in (da['status'] or ''),
                   'auto=1 → [레키와 대화] 토글 켜짐(aria/라벨/상태): %s / %s / %s' % (da['contAria'], da['contLabel'], da['status']))
            page2.screenshot(path='%s/v801r_%dx%d_auto.png' % (SHOTS, w, h))
            page2.close()
            expect(len(errs2) == 0, 'auto=1 pageerror 0: %s' % (errs2,))

            # auto=1 + 마이크 권한 거부 → 안내 말풍선만 띄우고 안전하게 해제
            ctx3 = browser.new_context(viewport={'width': w, 'height': h}, locale='ko-KR', service_workers=('block' if LIVE else 'allow'))
            ctx3.add_init_script("try { navigator.mediaDevices.getUserMedia = function(){ return Promise.reject(new Error('NotAllowedError')); }; } catch(e){}")
            install_routes(ctx3, {'intent': 0, 'tts': 0, 'stt': 0})
            page3 = ctx3.new_page()
            errs3 = []
            page3.on('pageerror', lambda e: errs3.append(str(e)))
            page3.goto(AUTO_URL, wait_until='domcontentloaded')
            page3.wait_for_function('window.__talk', timeout=15000)
            page3.wait_for_timeout(1300)
            dd = st(page3)
            expect(not dd['cont'] and not dd['rec'] and any('마이크' in x for x in dd['bubbles'][-2:]),
                   'auto=1 + 마이크 권한 거부 → 안내 말풍선만 + 연속 대화 안전 해제: cont=%s rec=%s bub=%s' % (dd['cont'], dd['rec'], (dd['bubbles'][-1:] or [])[:1]))
            expect(dd['contAria'] == 'false' and dd['contLabel'] == '레키와 대화', '권한 거부 후 토글 UI 원복: %s / %s' % (dd['contAria'], dd['contLabel']))
            expect(len(errs3) == 0, 'auto=1 권한거부 pageerror 0: %s' % (errs3,))
            page3.screenshot(path='%s/v801r_%dx%d_auto_denied.png' % (SHOTS, w, h))
            ctx3.close()

            # ── 3-b) v801r 스티어링 — 유튜브 목록 숨기기/다시 보기 (#415/#416)
            my = page.evaluate("""() => {
              const f = window.__talk.matchYtListCmd;
              const hide = ['유튜브 목록 지워줘','밑에 목록 지워줘','목록 치워줘','영상만 보여줘','유튜브 안에 있는 목록을 싹 지워줘','추천 목록 숨겨줘','아래 목록 다 없애줘','플레이어만 남겨줘'];
              const show = ['목록 다시 보여줘','유튜브 목록 다시 보여줘','목록 보여줘','추천 목록 펼쳐줘'];
              const neg = ['CCTV 보여줘','네이버에서 주변 맛집 검색해 줘','임영웅 노래 틀어줘','채팅방 글 지워줘','유튜브 열어줘','표준 요금표 띄워줘','관리자 열어줘'];
              return {
                hide_bad: hide.filter(x => { const m = f(x); return !m || m.show; }),
                show_bad: show.filter(x => { const m = f(x); return !m || !m.show; }),
                neg_bad: neg.filter(x => !!f(x))
              };
            }""")
            expect(not my['hide_bad'], '유튜브 목록 숨김 말 매칭(유튜브 목록 지워줘·밑에 목록 지워줘·목록 치워줘·영상만 보여줘): 실패 %s' % my['hide_bad'])
            expect(not my['show_bad'], '유튜브 목록 다시 보기 말 매칭(목록 다시 보여줘 등): 실패 %s' % my['show_bad'])
            expect(not my['neg_bad'], '다른 명령과 안 겹침: %s' % my['neg_bad'])
            page.evaluate("window.__talk.handleUserText('유튜브에서 임영웅 틀어줘', {via:'voice'})")
            page.wait_for_timeout(1400)
            y0 = st(page)
            expect(y0['view'] == 'youtube' and y0['ytListItems'] >= 1 and (not y0['ytListHidden']) and (not y0['ytFrameHidden']),
                   '유튜브 재생 + 목록 표시(기본): items=%d hidden=%s vid=%s' % (y0['ytListItems'], y0['ytListHidden'], y0['ytFrameVid']))
            page.evaluate("window.__talk.handleUserText('밑에 목록 지워줘', {via:'voice'})")
            page.wait_for_timeout(800)
            y1 = st(page)
            expect(y1['ytListHidden'] and not y1['ytListVis'] and y1['ytListItems'] >= 1, '#ytList 숨김(영상만): hidden=%s vis=%s' % (y1['ytListHidden'], y1['ytListVis']))
            expect(y1['ytFrameVid'] == 'abc123' and not y1['ytFrameHidden'] and y1['ytWrapVis'], '영상 플레이어는 그대로 남음: vid=%s wrapVis=%s' % (y1['ytFrameVid'], y1['ytWrapVis']))
            expect(y1['bubbles'] and '위 화면의 유튜브 추천 목록을 숨기고 영상만 남겼어요!' in y1['bubbles'][-1], '레키 답변: %s' % (y1['bubbles'][-1:] or []))
            page.screenshot(path='%s/v801r_%dx%d_yt_list_hidden.png' % (SHOTS, w, h))
            page.evaluate("window.__talk.handleUserText('목록 다시 보여줘', {via:'voice'})")
            page.wait_for_timeout(800)
            y2 = st(page)
            expect((not y2['ytListHidden']) and y2['ytListVis'], '“목록 다시 보여줘” → #ytList 다시 펼침: hidden=%s vis=%s' % (y2['ytListHidden'], y2['ytListVis']))
            page.screenshot(path='%s/v801r_%dx%d_yt_list_shown.png' % (SHOTS, w, h))
            page.evaluate("window.__talk.stopMusic(); window.__talk.exitShush('t'); window.__talk.openView('home')")
            page.wait_for_timeout(300)

            # ── 4) 레이아웃 (네이버 화면 · 관리자 잠금 · 관리자 열림)
            page.evaluate("window.__talk.setSearchPanel('', 'naver'); window.__talk.openView('naver', {raw:''})")
            page.wait_for_timeout(400)
            dlay = st(page)
            iss = check_layout(dlay, h)
            expect(not iss, '%dx%d 네이버 화면 레이아웃 문제 0: %s' % (w, h, iss))
            page.evaluate("window.__talk.openAllMenu('admin'); window.__talk.lockAdmin(); window.__talk.renderAllMenu();")
            page.wait_for_timeout(250)
            iss2 = check_layout(st(page), h)
            expect(not iss2, '%dx%d 관리자 잠금 화면 레이아웃 문제 0: %s' % (w, h, iss2))
            page.evaluate("window.__talk.unlockAdmin(); window.__talk.renderAllMenu();")
            page.wait_for_timeout(250)
            iss3 = check_layout(st(page), h)
            expect(not iss3, '%dx%d 관리자 열림 화면 레이아웃 문제 0: %s' % (w, h, iss3))
            page.evaluate("window.__talk.closeAllMenu()")
            page.wait_for_timeout(120)
            expect(len(errs) == 0, '%dx%d pageerror 0: %s' % (w, h, errs))
            ctx.close()

        # ── 5) 대문 [말로 바로 물어보기] → talk.html?v=801r&auto=1 (로컬에서 rk-v800u.js 실제 클릭)
        if not LIVE:
            print('== gate ==', flush=True)
            visited = []
            ctxg = browser.new_context(viewport={'width': 412, 'height': 900}, locale='ko-KR', service_workers='block')
            ctxg.route(re.compile(r'.*workers\.dev.*'), lambda r: r.fulfill(status=200, content_type='application/json', body='{"ok":true,"items":[]}'))
            ctxg.route(re.compile(r'.*talk\.html.*'), lambda r: (visited.append(r.request.url), r.fulfill(status=200, content_type='text/html; charset=utf-8', body='<!DOCTYPE html><html><body>talk stub</body></html>'))[1])
            pg = ctxg.new_page()
            gerr = []
            pg.on('pageerror', lambda e: gerr.append(str(e)))
            pg.goto('http://127.0.0.1:%d/index.html' % PORT, wait_until='domcontentloaded')
            pg.wait_for_selector('#rk800-gate [data-rk800a="voice"]', timeout=15000, state='visible')
            gal = pg.evaluate("document.querySelector('#rk800-gate [data-rk800a=voice]').getAttribute('aria-label')")
            expect('바로 대화' in (gal or ''), '대문 첫째 빨간 버튼 안내 갱신: %s' % gal)
            pg.evaluate("document.querySelector('#rk800-gate [data-rk800a=voice]').click()")
            pg.wait_for_timeout(1100)
            expect(visited and visited[-1].endswith('/talk.html?v=801r&auto=1'), '대문 [말로 바로 물어보기] → talk.html?v=801r&auto=1 직통: %s' % (visited[-1:] or None))
            ctxg.close()
            visited2 = []
            ctxg = browser.new_context(viewport={'width': 412, 'height': 900}, locale='ko-KR', service_workers='block')
            ctxg.route(re.compile(r'.*workers\.dev.*'), lambda r: r.fulfill(status=200, content_type='application/json', body='{"ok":true,"items":[]}'))
            ctxg.route(re.compile(r'.*talk\.html.*'), lambda r: (visited2.append(r.request.url), r.fulfill(status=200, content_type='text/html; charset=utf-8', body='<!DOCTYPE html><html><body>talk stub</body></html>'))[1])
            pg = ctxg.new_page()
            pg.goto('http://127.0.0.1:%d/index.html' % PORT, wait_until='domcontentloaded')
            pg.wait_for_selector('#rk800-gate [data-rk800a="talk"]', timeout=15000, state='visible')
            pg.evaluate("document.querySelector('#rk800-gate [data-rk800a=talk]').click()")
            pg.wait_for_timeout(1100)
            expect(visited2 and visited2[-1].endswith('/talk.html?v=801r'), '대문 [레키 톡방으로 말하기] → talk.html?v=801r: %s' % (visited2[-1:] or None))
            ctxg.close()
        else:
            # 실서버 파일 판올림 확인
            import urllib.request
            def _get(u):
                req = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36'})
                return urllib.request.urlopen(req, timeout=20).read().decode('utf-8', 'ignore')
            idx = _get('https://rekka24h.kr/rekka-24h/index.html')
            rk = _get('https://rekka24h.kr/rekka-24h/assets/rk-v800u.js?v=800uf')
            expect('assets/rk-v800u.js?v=800uf' in idx, '실서버 index.html → rk-v800u.js?v=800uf')
            expect("./talk.html?v=801r&auto=1" in rk and "./talk.html?v=801r'" in rk, '실서버 rk-v800u.js → voice=talk.html?v=801r&auto=1 · talk=talk.html?v=801r')
            sw = _get('https://rekka24h.kr/rekka-24h/sw.js')
            expect("var CACHE = 'rekka-24h-v801r'" in sw, '실서버 sw.js CACHE=rekka-24h-v801r')

        browser.close()
    if httpd: httpd.shutdown()
    print('\n==== SUMMARY v801r (%s) ====' % ('LIVE' if LIVE else 'LOCAL'), flush=True)
    print('PASS' if not fails else 'FAIL(%d)' % len(fails), flush=True)
    for f in fails:
        print(' - ' + f)
    return 0 if not fails else 1


if __name__ == '__main__':
    sys.exit(run())
