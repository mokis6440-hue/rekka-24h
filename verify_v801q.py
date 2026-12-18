# -*- coding: utf-8 -*-
"""v801q 검증 — talk.html ① 포개기 스택(+× 닫기·1칸 남으면 정중앙 복귀·메인으로 끌어오기)
   ② 좌우 끝 0.35초 꾹 누르기·말로 좌우 순환  ③ 옅은 빨간 테두리 전체 메뉴 마퀴 띠
   ④ 우측 벽면 얇은 반투명 볼륨·음소거 바  ⑤ 🤫 쉿 자막 모드  + 전화/문자 문맥(tel:/sms:)
   412×900 · 360×740 레이아웃(겹침 0 · 잘림 0) · JS 오류 0"""
import os, sys, json, time, re, threading, functools, http.server, socketserver, struct
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _pw import launch
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8796
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=801q'
_CHL = '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu'
if os.path.isdir(_CHL) and _CHL not in (os.environ.get('LD_LIBRARY_PATH') or ''):
    os.environ['LD_LIBRARY_PATH'] = _CHL + ((':' + os.environ['LD_LIBRARY_PATH']) if os.environ.get('LD_LIBRARY_PATH') else '')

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

STUB_YT = '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body><div>yt stub</div></body></html>'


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
    st = {'intent_hits': 0, 'tts_hits': 0, 'stt_hits': 0, 'yt_hits': 0}
    def handler(route):
        url = route.request.url
        if '/api/stt' in url:
            st['stt_hits'] += 1
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'text': '안녕 레키'}))
        elif '/api/intent' in url:
            st['intent_hits'] += 1
            txt = ''
            try:
                body = json.loads(route.request.post_data or '{}')
                txt = str(body.get('text') or '')
            except Exception:
                pass
            tl = txt.lower()
            if 'cctv' in tl or '씨씨티브이' in txt:
                route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'intent': 'cctv', 'command': 'CCTV 보여줘', 'corrected': txt}))
            elif '유튜브' in txt or '유투브' in txt:
                route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'intent': 'app_open', 'command': '유튜브 열어줘', 'corrected': txt}))
            elif '네이버' in txt:
                route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'intent': 'naver', 'command': txt, 'corrected': txt}))
            else:
                route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'intent': 'chat', 'command': '', 'corrected': txt}))
        elif '/api/tts' in url:
            st['tts_hits'] += 1
            route.fulfill(status=200, content_type='audio/wav', body=WAV)
        elif '/api/yt-search' in url:
            st['yt_hits'] += 1
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': [{'id': 'abc123', 'title': '임영웅 노래 모음', 'ch': '임영웅', 'dur': '3:12'}]}))
        elif '/api/mem' in url:
            route.fulfill(status=200, content_type='application/json', body='{"ok":true}')
        elif 'youtube.com/embed' in url:
            route.fulfill(status=200, content_type='text/html; charset=utf-8', body=STUB_YT)
        elif url.rstrip('/').endswith('workers.dev'):
            qq = ''
            try:
                body = json.loads(route.request.post_data or '{}')
                qq = str(body.get('query') or '')
            except Exception:
                pass
            if '소녀의 기도' in qq:
                route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'reply': '네, 사장님! 유튜브에서 이선희 소녀의 기도를 바로 찾아 틀어 드릴게요.', 'intent': 'chat', 'followups': []}, ensure_ascii=False))
            else:
                route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'reply': '네 알겠습니다.', 'intent': 'chat', 'followups': []}))
        else:
            route.fulfill(status=200, content_type='application/json', body='{"ok":true}')
    ctx.route('https://rekka-ai-proxy.mokis6440.workers.dev/**', handler)
    ctx.route(re.compile(r'.*/index\.html\?from=talk.*'), lambda r: r.fulfill(status=200, content_type='text/html; charset=utf-8', body=STUB_MAIN))
    ctx.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(status=200, content_type='text/html; charset=utf-8', body=STUB_YT))
    return st


STATE_JS = r"""
() => {
  const t = window.__talk, r = document.querySelector('#talkRoot');
  const txt = id => { const e = document.querySelector(id); return e ? e.textContent.trim() : null; };
  const rect = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; };
  const on = document.querySelector('.tr-view.is-on');
  const vis = id => { const e = document.querySelector(id); if (!e || e.hidden) return false; const s = getComputedStyle(e); return s.display !== 'none' && s.visibility !== 'hidden' && e.getBoundingClientRect().width > 0; };
  return {
    view: t.state.view, pane: t.state.pane, leftSlot: t.state.leftSlot, rightSlot: t.state.rightSlot,
    stack: t.state.stack.slice(), stackIdx: t.state.stackIdx, centerSlot: t.state.centerSlot,
    lk: t.resolveLeftKey(), rk: t.resolveRightKey(),
    paneAttr: r.getAttribute('data-pane'), trp3: r.classList.contains('tr-p3'), trstack: r.classList.contains('tr-stack'),
    tabsHidden: document.querySelector('#pillTabs').hidden,
    tabL: txt('#ptabLeft'), tabC: txt('#ptabCenter'), tabR: txt('#ptabRight'),
    tabLOn: document.querySelector('#ptabLeft').classList.contains('on'),
    tabCOn: document.querySelector('#ptabCenter').classList.contains('on'),
    tabROn: document.querySelector('#ptabRight').classList.contains('on'),
    stackBadge: document.querySelector('#ptabCenter').getAttribute('data-stack'),
    lx: vis('#ptabLeftX'), cx: vis('#ptabCenterX'), rx: vis('#ptabRightX'),
    onView: on ? on.getAttribute('data-view') : null,
    cardLeft: !!document.querySelector('#paneLeftIn .tr-card-art'),
    cardRight: !!document.querySelector('#paneRightIn .tr-card-art'),
    guideChips: [...document.querySelectorAll('#paneLeftIn .tr-gchip')].map(e => e.getAttribute('data-say')),
    relBtns: [...document.querySelectorAll('#paneRightIn .tr-rel-btn')].map(e => (e.querySelector('b') || e).textContent.trim()),
    bubbles: [...document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')].map(e => e.innerText.trim()),
    shush: t.state.shush, voiceForce: t.state.voiceForce, muted: t.state.muted, vol: Math.round(t.state.vol * 100) / 100,
    pendingPhone: t.state.pendingPhoneAction,
    isShushCls: r.classList.contains('is-shush'), isMutedCls: r.classList.contains('is-muted'),
    shushBadge: vis('#shushBadge'), shushCap: vis('#shushCap'), shushCapText: txt('#shushCapText'),
    volVoiceVis: vis('#volVoice'), volMuteTxt: txt('#volMute'),
    ytVid: document.querySelector('#ytFrame') ? document.querySelector('#ytFrame').getAttribute('data-vid') : null,
    ytBlank: document.querySelector('#ytFrame') ? document.querySelector('#ytFrame').getAttribute('data-blank') : null,
    ytHidden: document.querySelector('#ytFrame') ? document.querySelector('#ytFrame').hidden : null,
    edgeHolding: r.classList.contains('is-edge-holding'),
    marqueePaused: document.querySelector('#menuMarquee').classList.contains('is-paused'),
    marqueeChips: [...document.querySelectorAll('#marqueeTrack .tr-mq-chip')].map(e => (e.querySelector('b') || e).textContent.trim()),
    marqueeAnn: getComputedStyle(document.querySelector('#marqueeTrack')).animationName,
    marqueePlay: getComputedStyle(document.querySelector('#marqueeTrack')).animationPlayState,
    marqueeRect: rect(document.querySelector('#menuMarquee')),
    mqChipRect: rect(document.querySelector('#marqueeTrack .tr-mq-chip')),
    volbar: rect(document.querySelector('#volBar')),
    volbarBg: getComputedStyle(document.querySelector('#volBar')).backgroundColor,
    volbarBackdrop: getComputedStyle(document.querySelector('#volBar')).backdropFilter || getComputedStyle(document.querySelector('#volBar')).webkitBackdropFilter,
    pill: rect(document.querySelector('#pillTabs')),
    app: rect(document.querySelector('#appPane')),
    appViews: rect(document.querySelector('#appViews')),
    inp: rect(document.querySelector('#inputBar')),
    grab: rect(document.querySelector('#grabber')),
    ptabCX: rect(document.querySelector('#ptabCenterX')),
    ptabRX: rect(document.querySelector('#ptabRightX')),
    ptabLX: rect(document.querySelector('#ptabLeftX')),
    vw: innerWidth, vh: innerHeight,
    docOver: document.documentElement.scrollHeight - document.documentElement.clientHeight
  };
}
"""


def st(page):
    return page.evaluate(STATE_JS)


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
    if d['marqueeRect'] and d['app']:
        m = d['marqueeRect']; a = d['app']
        if m['x'] < a['x'] - 0.5 or m['r'] > a['r'] + 0.5: issues.append('marquee outside app')
        if d['grab'] and m['b'] > d['grab']['y'] + 1: issues.append('marquee overlaps grabber')
    if d['volbar'] and d['appViews']:
        v = d['volbar']; av = d['appViews']
        if v['w'] < 26 or v['w'] > 30: issues.append('volbar width %s' % v['w'])
        if v['r'] > d['app']['r'] + 0.5: issues.append('volbar outside app')
        if v['y'] < av['y'] - 1 or v['b'] > av['b'] + 1: issues.append('volbar outside appViews y %s..%s vs %s..%s' % (v['y'], v['b'], av['y'], av['b']))
    if not d['tabsHidden']:
        if d['tabL'] and len(d['tabL']) < 2: issues.append('tabL empty')
        if d['tabC'] and len(d['tabC']) < 2: issues.append('tabC empty')
        if d['tabR'] and len(d['tabR']) < 2: issues.append('tabR empty')
        if d['ptabCX'] and d['ptabCX']['r'] > d['pill']['r'] + 1: issues.append('center × outside pill')
        if d['rx'] and d['ptabRX'] and d['ptabRX']['r'] > d['pill']['r'] + 1: issues.append('right × outside pill')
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
            URL = (LIVE_URL + ('&t=%d' % int(time.time())) if LIVE else ('http://127.0.0.1:%d/talk.html?v=801q' % PORT))
            page.goto(URL, wait_until='domcontentloaded')
            page.wait_for_function('window.__talk && document.querySelector("#menuMarquee")', timeout=15000)
            page.wait_for_timeout(600)

            # ── 0) 캐시 쿼리 · 홈 기본
            html = page.content()
            expect(('talk-mode.js?v=801q' in html) and ('talk-mode.css?v=801q' in html), '캐시 쿼리 v=801q')
            d0 = st(page)
            expect(d0['tabsHidden'] and not d0['trp3'], '홈에서는 투명 탭 줄 숨김')
            expect(sorted(set(d0['marqueeChips'])) == sorted(['출동·요금·서류', '카메라·AI', 'CCTV·길', 'TV·노래방']) and len(d0['marqueeChips']) == 8,
                   '③ 마퀴 칩 4분야 조합 ×2벌(끊김 없는 흐름): %s' % sorted(set(d0['marqueeChips'])))
            bd = page.evaluate("getComputedStyle(document.querySelector('#menuMarquee')).borderTopColor + '|' + getComputedStyle(document.querySelector('#menuMarquee')).borderTopWidth")
            css_src = page.evaluate("fetch('assets/talk-mode.css?v=801q').then(r=>r.text()).then(t=>t.indexOf('border:1.5px solid rgba(239,68,68,.32)')>=0)")
            expect('rgba(239, 68, 68, 0.32)' in bd and ('1px' in bd or '1.5px' in bd) and css_src, '③ 옅은 빨간 테두리 1.5px rgba(239,68,68,0.32): %s / css 1.5px=%s' % (bd, css_src))
            expect(d0['marqueeAnn'] == 'trMarquee' and d0['marqueePlay'] == 'running', '③ 마퀴 흐름 동작(trMarquee/running)')
            x1 = page.evaluate("document.querySelector('#marqueeTrack').getBoundingClientRect().x")
            page.wait_for_timeout(700)
            x2 = page.evaluate("document.querySelector('#marqueeTrack').getBoundingClientRect().x")
            expect(abs(x2 - x1) > 3, '③ 마퀴가 실제로 천천히 흐름 dx=%.1f' % (x2 - x1))
            page.hover('#menuMarquee')
            page.wait_for_timeout(120)
            dp = st(page)
            expect(dp['marqueePaused'] and dp['marqueePlay'] == 'paused', '③ 손가락/마우스 대면 그 자리에서 정지')
            page.mouse.move(5, 5)
            page.wait_for_timeout(150)
            expect(not st(page)['marqueePaused'], '③ 대고 있지 않으면 다시 흐름')
            page.evaluate("document.querySelector('#menuMarquee').dispatchEvent(new Event('touchstart', {bubbles:true}))")
            page.wait_for_timeout(60)
            expect(st(page)['marqueePaused'], '③ touchstart 순간 정지')
            page.evaluate("document.querySelector('#menuMarquee').dispatchEvent(new Event('touchend', {bubbles:true}))")
            page.wait_for_timeout(1000)
            expect(not st(page)['marqueePaused'], '③ touchend 뒤 다시 흐름')
            vb = d0['volbar']
            expect(vb and 26 <= vb['w'] <= 30, '④ 우측 볼륨 바 폭 26~30px: %s' % (vb or {}).get('w'))
            expect(('rgba(' in (d0['volbarBg'] or '')) and (d0['volbarBg'] or '').split(',')[-1].strip().rstrip(')') not in ('1', '1.0'), '④ 반투명 배경: %s' % d0['volbarBg'])
            expect((d0['volbarBackdrop'] or 'none') != 'none', '④ 유리(blur) 효과: %s' % (d0['volbarBackdrop'] or '')[:40])
            page.screenshot(path='%s/v801q_%dx%d_home.png' % (SHOTS, w, h))

            # ── 1) ③ 마퀴 칩 톡 → talk.html 위 모니터 안에서 바로 열림 (페이지 이동 없음)
            url_before = page.url
            page.hover('#menuMarquee')
            page.wait_for_timeout(200)
            expect(st(page)['marqueePaused'], '③ 손을 대면(pointerenter) 마퀴 정지 → 칩을 누를 수 있음')
            page.locator('#menuMarquee .tr-mq-chip[data-mq="cctv"]').first.click()
            page.wait_for_timeout(600)
            d1 = st(page)
            expect(d1['view'] == 'cctv' and d1['onView'] == 'cctv' and page.url == url_before, '③ 마퀴 [CCTV·길] 톡 → 위 모니터에서 도로 CCTV 열림 (이동 없음)')
            expect(d1['stack'] == ['cctv'] and d1['centerSlot'] == 'cctv', '① 스택 [' + ','.join(d1['stack']) + '] · centerSlot=' + str(d1['centerSlot']))
            page.hover('#menuMarquee')
            page.wait_for_timeout(200)
            page.locator('#menuMarquee .tr-mq-chip[data-mq="cam"]').first.click()
            page.wait_for_timeout(500)
            main_ready(page)
            page.wait_for_timeout(500)
            calls = main_calls(page)
            expect(st(page)['view'] == 'main' and calls and calls[-1][:2] == ['runKey', 'cam'], '③ 마퀴 [카메라·AI] → 본 앱 모니터에서 만능 카메라(runKey cam): %s' % (calls[-1] if calls else None))
            expect(page.url == url_before, '③ 마퀴 카메라도 페이지 이동 없음')
            page.screenshot(path='%s/v801q_%dx%d_marquee_cam.png' % (SHOTS, w, h))

            # 새로고침으로 깨끗한 스택 상태에서 시작
            page.goto(URL + ('&r=2' if '?' in URL else '?r=2'), wait_until='domcontentloaded')
            page.wait_for_function('window.__talk', timeout=15000)
            page.wait_for_timeout(500)

            # ── 2) ① 포개기 스택 + 순환
            page.evaluate("() => window.__talk.openView('cctv', {raw:''})")
            page.wait_for_timeout(400)
            d2 = st(page)
            expect(d2['tabL'] == '‹ ? 사용법' and d2['tabC'] == '● 도로 CCTV' and d2['tabR'] == '경로 지도 ›', '한 창: 탭 %s | %s | %s' % (d2['tabL'], d2['tabC'], d2['tabR']))
            expect(d2['cx'] and not d2['lx'] and not d2['rx'], '× 버튼: 가운데만 표시(좌우는 열린 카드 없음)')
            expect(not d2['trstack'] and d2['stackBadge'] is None, '1장일 때 스택 배지 없음')
            page.evaluate("() => window.__talk.openView('route', {raw:''})")
            page.wait_for_timeout(400)
            d3 = st(page)
            expect(d3['stack'] == ['cctv', 'route'] and d3['trstack'], '두 창 포개짐 stack=%s' % d3['stack'])
            expect(d3['tabL'] == '‹ 도로 CCTV' and d3['tabC'] == '● 경로 지도' and d3['tabR'] == '도로 CCTV ›', '두 창 탭: %s | %s | %s' % (d3['tabL'], d3['tabC'], d3['tabR']))
            expect(d3['stackBadge'] == '2/2' and d3['lx'] and d3['rx'] and d3['cx'], '포갠 장수 2/2 + 좌우/가운데 × 표시')
            page.evaluate("() => window.__talk.openView('fee', {raw:''})")
            page.wait_for_timeout(400)
            d4 = st(page)
            expect(d4['stack'] == ['cctv', 'route', 'fee'] and d4['stackBadge'] == '3/3', '세 창 포개짐 stack=%s 배지 %s' % (d4['stack'], d4['stackBadge']))
            expect(d4['tabL'] == '‹ 경로 지도' and d4['tabC'] == '● 표준 요금표' and d4['tabR'] == '도로 CCTV ›', '세 창 순환 탭(좌←이전·우→다음=처음): %s | %s | %s' % (d4['tabL'], d4['tabC'], d4['tabR']))
            page.screenshot(path='%s/v801q_%dx%d_stack3.png' % (SHOTS, w, h))

            # ── 2-b) 말로 좌우 순환
            m = page.evaluate("""() => {
              const f = window.__talk.matchCycleCmd;
              const pos = ['오른쪽','오른쪽 화면','우측','다음 화면','왼쪽','왼쪽 화면','좌측','이전 화면','오른쪽으로','왼쪽으로 넘겨줘'];
              const neg = ['오른쪽에 유튜브 준비해 줘','오른쪽 창 닫아 줘','오른쪽 거 메인으로','CCTV 보여줘','화면 늘려 줘','메인 화면으로 끌어줘','표준 요금표 띄워줘','창 치워 줘'];
              return { pos_bad: pos.filter(x => !f(x)), neg_bad: neg.filter(x => !!f(x)) };
            }""")
            expect(len(m['pos_bad']) == 0, '② 말로 좌우 넘기기 다양한 표현 전부 매칭: %s' % m['pos_bad'])
            expect(len(m['neg_bad']) == 0, '② 다른 명령과 안 겹침: %s' % m['neg_bad'])
            page.evaluate("window.__talk.handleUserText('오른쪽 화면', {via:'voice'})")
            page.wait_for_timeout(650)
            d5 = st(page)
            expect(d5['pane'] == 'right' and d5['cardRight'] and d5['rk'] == 'cctv', '“오른쪽 화면” → 오른쪽 칸에 도로 CCTV 카드 (pane=%s rk=%s)' % (d5['pane'], d5['rk']))
            expect(any('오른쪽 칸에 도로 CCTV 카드예요' in x and '끌어줘' in x for x in d5['bubbles']), '② 오른쪽 칸 안내 답변(끌어줘 안내 포함)')
            expect(d5['tabROn'], '오른쪽 탭 활성')
            page.screenshot(path='%s/v801q_%dx%d_cycle_right.png' % (SHOTS, w, h))
            page.evaluate("window.__talk.handleUserText('오른쪽', {via:'voice'})")
            page.wait_for_timeout(650)
            d5b = st(page)
            expect(d5b['pane'] == 'left' and d5b['cardLeft'] and d5b['lk'] == 'route', '“오른쪽” 한 번 더 → 막히지 않고 왼쪽 칸(경로 지도) 순환: pane=%s lk=%s' % (d5b['pane'], d5b['lk']))
            page.evaluate("window.__talk.handleUserText('우측', {via:'voice'})")
            page.wait_for_timeout(650)
            expect(st(page)['pane'] == 'center', '“우측” → 가운데 메인 복귀')
            page.evaluate("window.__talk.handleUserText('왼쪽 화면', {via:'voice'})")
            page.wait_for_timeout(650)
            expect(st(page)['pane'] == 'left', '“왼쪽 화면” → 왼쪽 칸')
            page.evaluate("window.__talk.handleUserText('이전 화면', {via:'voice'})")
            page.wait_for_timeout(650)
            expect(st(page)['pane'] == 'right', '“이전 화면” → 왼쪽에서도 막히지 않고 오른쪽으로 순환')
            page.evaluate("window.__talk.handleUserText('좌측', {via:'voice'})")
            page.wait_for_timeout(650)
            expect(st(page)['pane'] == 'center', '“좌측” → 가운데 복귀')

            # ── 3) 추가 지시: 말로 메인 화면으로 끌어오기 (state.centerSlot)
            mp = page.evaluate("""() => {
              const f = window.__talk.matchPullCenterCmd;
              const pos = ['메인 화면으로 끌어줘','가운데로 끌어와','메인으로 가져와','오른쪽 거 메인으로','이거 메인으로 올려줘','오른쪽 화면 가운데로 옮겨줘','메인으로 데려와'];
              const neg = ['오른쪽에 유튜브 준비해 줘','CCTV 보여줘','오른쪽 창 닫아 줘','화면 늘려 줘','왼쪽에 표준 요금표 깔아 줘','표준 요금표 띄워줘'];
              return { pos_bad: pos.filter(x => !f(x)), neg_bad: neg.filter(x => !!f(x)) };
            }""")
            expect(len(mp['pos_bad']) == 0, '메인으로 끌어오기 표현 전부 매칭: %s' % mp['pos_bad'])
            expect(len(mp['neg_bad']) == 0, '끌어오기 매처가 다른 명령과 안 겹침: %s' % mp['neg_bad'])
            page.evaluate("window.__talk.handleUserText('오른쪽 거 메인으로', {via:'voice'})")
            page.wait_for_timeout(700)
            d6 = st(page)
            expect(d6['view'] == 'cctv' and d6['centerSlot'] == 'cctv' and d6['pane'] == 'center' and d6['tabC'] == '● 도로 CCTV' and d6['stackBadge'] == '1/3',
                   '“오른쪽 거 메인으로” → 오른쪽 칸(도로 CCTV)을 정중앙 메인으로: view=%s centerSlot=%s tab=%s %s' % (d6['view'], d6['centerSlot'], d6['tabC'], d6['stackBadge']))
            expect(any(x == '네, 방금 보시던 화면을 정중앙 메인으로 끌어왔어요!' for x in d6['bubbles']), '메인으로 끌어오기 답변 문구 정확')
            expect(d6['stack'] == ['cctv', 'route', 'fee'], '끌어와도 스택 유지: %s' % d6['stack'])
            # 옆 칸을 보고 있는 상태에서 "메인 화면으로 끌어줘"
            page.evaluate("window.__talk.handleUserText('오른쪽', {via:'voice'})")
            page.wait_for_timeout(650)
            d6b = st(page)
            expect(d6b['pane'] == 'right' and d6b['rk'] == 'route' and d6b['cardRight'], '오른쪽 칸 = 경로 지도 카드 (보고 있는 옆 칸)')
            page.evaluate("window.__talk.handleUserText('메인 화면으로 끌어줘', {via:'voice'})")
            page.wait_for_timeout(700)
            d6c = st(page)
            expect(d6c['view'] == 'route' and d6c['centerSlot'] == 'route' and d6c['pane'] == 'center' and d6c['tabC'] == '● 경로 지도' and d6c['stackBadge'] == '2/3',
                   '보고 있던 오른쪽 칸 → “메인 화면으로 끌어줘” → 정중앙 메인 경로 지도로: %s' % d6c['tabC'])
            expect(any('정중앙 메인으로 끌어왔어요' in x for x in d6c['bubbles'][-2:]), '끌어오기 답변 문구')
            # 카드의 [메인 화면으로 끌어오기] 버튼
            page.evaluate("window.__talk.handleUserText('왼쪽', {via:'voice'})")
            page.wait_for_timeout(650)
            expect(st(page)['pane'] == 'left' and st(page)['cardLeft'] and st(page)['lk'] == 'cctv', '왼쪽 칸 = 도로 CCTV 카드')
            page.click('#paneLeftIn [data-pull-center]')
            page.wait_for_timeout(900)
            d6d = st(page)
            expect(d6d['view'] == 'cctv' and d6d['centerSlot'] == 'cctv' and d6d['pane'] == 'center', '카드 [메인 화면으로 끌어오기] 버튼 → 정중앙 메인 도로 CCTV')
            page.screenshot(path='%s/v801q_%dx%d_pull_center.png' % (SHOTS, w, h))

            # ── 4) ① × 닫기 · 말로 닫기 · 1칸 남으면 정중앙 1화면 정리
            page.evaluate("window.__talk.handleUserText('오른쪽 창 닫아 줘', {via:'voice'})")
            page.wait_for_timeout(700)
            d7 = st(page)
            expect(d7['stack'] == ['cctv', 'fee'] and d7['view'] == 'cctv' and d7['tabR'] == '표준 요금표 ›', '“오른쪽 창 닫아 줘” → 오른쪽 카드(경로 지도) 닫힘 stack=%s tabR=%s' % (d7['stack'], d7['tabR']))
            page.evaluate("window.__talk.handleUserText('이 창 버려 줘', {via:'voice'})")
            page.wait_for_timeout(700)
            d8 = st(page)
            expect(d8['stack'] == ['fee'] and d8['view'] == 'fee' and d8['pane'] == 'center' and not d8['trstack'] and d8['stackBadge'] is None and d8['tabC'] == '● 표준 요금표',
                   '“이 창 버려 줘” → 1칸만 남아 정중앙 메인 1화면으로 정리: stack=%s view=%s pane=%s' % (d8['stack'], d8['view'], d8['pane']))
            expect(any('정중앙 메인으로 정리했어요' in x for x in d8['bubbles'][-2:]), '1칸 정리 답변 문구')
            page.screenshot(path='%s/v801q_%dx%d_close_tidy.png' % (SHOTS, w, h))
            # 열린 카드 탭의 × 버튼으로 닫기
            page.evaluate("() => window.__talk.openView('youtube', {raw:''})")
            page.wait_for_timeout(400)
            d9 = st(page)
            expect(d9['stack'] == ['fee', 'youtube'] and d9['stackBadge'] == '2/2' and d9['cx'] and d9['lx'] and d9['rx'], '두 창 + × 버튼 3개 표시')
            page.click('#ptabCenterX')
            page.wait_for_timeout(500)
            d9b = st(page)
            expect(d9b['stack'] == ['fee'] and d9b['view'] == 'fee' and d9b['pane'] == 'center' and not d9b['trstack'], '탭 × 버튼 → 창 닫고 1칸 정중앙 정리: %s' % d9b['stack'])
            page.evaluate("window.__talk.handleUserText('창 치워 줘', {via:'voice'})")
            page.wait_for_timeout(700)
            d9c = st(page)
            expect(d9c['stack'] == [] and d9c['view'] == 'home' and d9c['tabsHidden'], '“창 치워 줘” → 마지막 창 닫고 처음 화면: stack=%s view=%s' % (d9c['stack'], d9c['view']))
            mc = page.evaluate("""() => {
              const f = window.__talk.matchCardCloseCmd;
              const pos = ['오른쪽 창 닫아 줘','이 창 버려 줘','창 치워 줘','왼쪽 창 닫아','이거 닫아줘','현재 창 닫아줘'];
              const neg = ['화면 꺼 줘','채팅방 글 지워줘','오른쪽에 유튜브 준비해 줘','메인 화면으로 끌어줘','CCTV 보여줘','표준 요금표 띄워줘'];
              const sm = !!window.__talk.matchScreenCmd('화면 꺼 줘');
              return { pos_bad: pos.filter(x => !f(x)), neg_bad: neg.filter(x => !!f(x)), screenHide: sm };
            }""")
            expect(len(mc['pos_bad']) == 0, '① 닫기 표현 전부 매칭: %s' % mc['pos_bad'])
            expect(len(mc['neg_bad']) == 0 and mc['screenHide'], '① 닫기 매처가 “화면 꺼 줘”(크기 숨김)·다른 명령과 안 겹침')

            # ── 5) ② 좌·우 끝 20% 0.35초 꾹 누르기 (순환)
            page.evaluate("() => { window.__talk.openView('cctv', {raw:''}); window.__talk.openView('route', {raw:''}); }")
            page.wait_for_timeout(500)
            d10 = st(page)
            expect(d10['stack'] == ['cctv', 'route'] and d10['view'] == 'route' and d10['pane'] == 'center', '꾹 넘기기 준비: stack=%s view=%s' % (d10['stack'], d10['view']))
            av = d10['appViews']; ap = d10['app']
            ex = ap['x'] + ap['w'] * 0.88
            ey = av['y'] + av['h'] * 0.62
            page.mouse.move(ex, ey)
            page.mouse.down()
            page.wait_for_timeout(180)
            hold = st(page)
            expect(hold['edgeHolding'], '② 누르는 동안 꾹 누르기 안내 표시(is-edge-holding)')
            page.screenshot(path='%s/v801q_%dx%d_edge_hold.png' % (SHOTS, w, h))
            page.wait_for_timeout(260)
            page.mouse.up()
            page.wait_for_timeout(200)
            d11 = st(page)
            edge1 = page.evaluate("window.__talkLastEdge || null")
            expect(d11['pane'] == 'right' and edge1 == 'right' and not d11['edgeHolding'], '② 오른쪽 끝 0.35초 꾹 → 오른쪽 칸(›) (pane=%s edge=%s)' % (d11['pane'], edge1))
            expect(d11['cardRight'] and d11['rk'] == 'cctv', '② 오른쪽 칸 카드 = 도로 CCTV')
            lx = ap['x'] + ap['w'] * 0.07
            page.mouse.move(lx, ey)
            page.mouse.down(); page.wait_for_timeout(430); page.mouse.up(); page.wait_for_timeout(180)
            d12 = st(page)
            expect(d12['pane'] == 'center', '② 왼쪽 끝 꾹: 오른쪽 칸 → 가운데로 (막힘 없음): %s' % d12['pane'])
            page.mouse.move(lx, ey)
            page.mouse.down(); page.wait_for_timeout(430); page.mouse.up(); page.wait_for_timeout(180)
            d13 = st(page)
            expect(d13['pane'] == 'left' and d13['cardLeft'] and d13['lk'] == 'cctv', '② 왼쪽 끝 꾹 → 왼쪽 칸(‹): %s' % d13['pane'])
            page.mouse.move(ex, ey)
            page.mouse.down(); page.wait_for_timeout(430); page.mouse.up(); page.wait_for_timeout(180)
            d14 = st(page)
            expect(d14['pane'] == 'center', '② 왼쪽 칸에서 오른쪽 끝 꾹 → 가운데 순환: %s' % d14['pane'])
            # 짧게 누르기(0.35초 미만) · 가운데 꾹 누르기는 화면 전환 없음
            page.mouse.move(ex, ey); page.mouse.down(); page.wait_for_timeout(120); page.mouse.up(); page.wait_for_timeout(150)
            expect(st(page)['pane'] == 'center', '② 0.35초 미만 짧게 누르면 넘어가지 않음')
            page.mouse.move(ap['x'] + ap['w'] * 0.5, av['y'] + av['h'] * 0.5); page.mouse.down(); page.wait_for_timeout(450); page.mouse.up(); page.wait_for_timeout(150)
            expect(st(page)['pane'] == 'center' and st(page)['view'] == 'route', '② 정중앙은 꾹 눌러도 화면 전환 없음(지도·스크롤 그대로)')
            # 지도 안쪽 드래그(움직임)는 꾹 누르기 취소
            page.mouse.move(ex, ey + 20); page.mouse.down(); page.wait_for_timeout(120); page.mouse.move(ex - 40, ey + 20); page.wait_for_timeout(150); page.mouse.up(); page.wait_for_timeout(150)
            expect(st(page)['pane'] == 'center', '② 꾹 누르다 손가락이 움직이면 취소(지도 이동 방해 없음)')

            # ── 6) ④ 우측 볼륨 바 동작
            page.evaluate("() => { window.__talk.setVol(1); window.__talk.setMuted(false); window.__talk.exitShush('test'); }")
            page.wait_for_timeout(150)
            page.click('#volMute')
            page.wait_for_timeout(150)
            dm = st(page)
            expect(dm['muted'] and dm['isMutedCls'] and dm['volMuteTxt'] == '🔇', '④ 음소거 버튼 → muted + 🔇: %s' % dm['volMuteTxt'])
            page.click('#volMute')
            page.wait_for_timeout(150)
            expect(not st(page)['muted'], '④ 음소거 해제')
            tr = page.evaluate("() => { const b = document.querySelector('#volTrack').getBoundingClientRect(); return {x:b.x, y:b.y, w:b.width, h:b.height}; }")
            page.mouse.move(tr['x'] + tr['w'] / 2, tr['y'] + tr['h'] * 0.25)
            page.mouse.down()
            page.mouse.move(tr['x'] + tr['w'] / 2, tr['y'] + tr['h'] * 0.25)
            page.mouse.up()
            page.wait_for_timeout(150)
            dv = st(page)
            expect(abs(dv['vol'] - 0.75) <= 0.1, '④ 세로 트랙 25%% 지점 누름 → 볼륨 ~75%%: %s' % dv['vol'])
            anow = page.evaluate("document.querySelector('#volTrack').getAttribute('aria-valuenow')")
            expect(abs(int(anow) - 75) <= 10, '④ aria-valuenow 반영: %s' % anow)
            page.focus('#volTrack')
            page.keyboard.press('ArrowDown')
            page.wait_for_timeout(100)
            expect(st(page)['vol'] < dv['vol'], '④ 키보드 ↓ 볼륨 -5%%: %s' % st(page)['vol'])
            page.evaluate("window.__talk.setVol(1)")
            page.wait_for_timeout(100)

            # ── 7) ⑤ 🤫 쉿 자막 모드 (유튜브 재생 중)
            tts0 = rts['tts_hits']
            page.evaluate("window.__talk.handleUserText('유튜브에서 임영웅 틀어줘', {via:'voice'})")
            page.wait_for_timeout(1500)
            d15 = st(page)
            expect(d15['view'] == 'youtube' and d15['ytVid'] == 'abc123' and d15['ytHidden'] is False, '⑤ 유튜브 재생 시작(iframe data-vid=%s)' % d15['ytVid'])
            expect(d15['shush'] and d15['isShushCls'] and d15['shushBadge'], '⑤ 음악 재생 중 → 🤫 쉿 모드 + 레키 프로필 🤫 배지: shush=%s badge=%s' % (d15['shush'], d15['shushBadge']))
            expect(d15['shushCap'] and '임영웅' in (d15['shushCapText'] or ''), '⑤ 상단 자막 알림 표시: %s' % (d15['shushCapText'] or '')[:40])
            expect(rts['tts_hits'] == tts0, '⑤ 쉿 모드에선 TTS(/api/tts) 호출 없음: %d → %d' % (tts0, rts['tts_hits']))
            expect(any('영상을 위 화면에 틀었어요' in x for x in d15['bubbles']), '⑤ 말풍선 자막으로 응대')
            expect(d15['volVoiceVis'], '⑤ 우측 볼륨 바에 소리 낭독 강제 켜기 버튼(🤫) 표시')
            page.screenshot(path='%s/v801q_%dx%d_shush_youtube.png' % (SHOTS, w, h))
            # 재생 중 다른 화면 전환 → 음악 계속 재생 + 자막만으로 응대
            page.evaluate("window.__talk.handleUserText('CCTV 보여줘', {via:'voice'})")
            page.wait_for_timeout(1100)
            d16 = st(page)
            expect(d16['view'] == 'cctv', '⑤ 재생 중 “CCTV 보여줘” → 위 화면 도로 CCTV 전환')
            expect(d16['ytVid'] == 'abc123' and d16['ytBlank'] != '1', '⑤ 유튜브는 멈추지 않고 계속 재생 유지(data-vid=%s blank=%s)' % (d16['ytVid'], d16['ytBlank']))
            expect(d16['shush'] and d16['shushCap'] and '도로 CCTV' in (d16['shushCapText'] or ''), '⑤ 전환 응대도 자막 알림으로: %s' % (d16['shushCapText'] or '')[:40])
            expect(rts['tts_hits'] == tts0, '⑤ 전환 응대도 TTS 없음: %d' % rts['tts_hits'])
            expect(d16['shushBadge'], '⑤ 🤫 배지 유지')
            page.screenshot(path='%s/v801q_%dx%d_shush_cctv.png' % (SHOTS, w, h))
            # 우측 볼륨 바에서 소리 낭독 강제 켜기
            page.click('#volVoice')
            page.wait_for_timeout(150)
            expect(st(page)['voiceForce'], '⑤ 볼륨 바 소리 낭독 강제 켜기 토글 → voiceForce=True')
            page.evaluate("window.__talk.handleUserText('CCTV 보여줘', {via:'voice'})")
            page.wait_for_timeout(1000)
            expect(rts['tts_hits'] > tts0, '⑤ 강제 켜기 후엔 TTS 낭독 호출됨: %d → %d' % (tts0, rts['tts_hits']))
            page.click('#volVoice')
            page.wait_for_timeout(150)
            expect(not st(page)['voiceForce'], '⑤ 소리 낭독 강제 켜기 다시 끔')
            # 음악 정지 → 쉿 모드 해제
            page.evaluate("window.__talk.handleUserText('음악 꺼 줘', {via:'voice'})")
            page.wait_for_timeout(800)
            d17 = st(page)
            expect(d17['ytVid'] is None and not d17['shush'] and not d17['isShushCls'] and not d17['shushBadge'], '⑤ “음악 꺼 줘” → 음악 정지 + 🤫 쉿 모드 해제: vid=%s shush=%s' % (d17['ytVid'], d17['shush']))

            # ── 8) 전화/문자 문맥 유지 + 실제 tel:/sms: 연결 (사장님 추가 지시)
            page.evaluate("() => { window.__talk.state.pendingPhoneAction = null; }")
            ih0 = rts['intent_hits']
            page.evaluate("window.__talk.handleUserText('전화 걸어줘', {via:'voice'})")
            page.wait_for_timeout(600)
            d18 = st(page)
            expect(d18['pendingPhone'] == 'call' and '어떤 번호로 전화 걸어드릴까요?' in '\n'.join(d18['bubbles'][-2:]), '전화: “전화 걸어줘” → pending=call + “어떤 번호로 전화 걸어드릴까요?”: %s' % d18['pendingPhone'])
            expect(rts['intent_hits'] == ih0, '전화 명령은 로컬 처리(/api/intent 안 보냄)')
            page.evaluate("window.__talk.handleUserText('010-5194-4972', {via:'voice'})")
            page.wait_for_timeout(800)
            d19 = st(page)
            tel = page.evaluate("""() => {
              const a = document.querySelector('#bubbles .tr-tel-btn');
              if (!a) return null;
              const b = a.getBoundingClientRect();
              return { href: a.getAttribute('href'), text: a.innerText.trim(), cls: a.className, w: Math.round(b.width), h: Math.round(b.height), vis: b.width > 0 && b.height > 0 };
            }""")
            lastBub = d19['bubbles'][-1] if d19['bubbles'] else ''
            expect(tel and tel['href'] == 'tel:01051944972' and tel['vis'] and tel['w'] > 150, '전화: 다음 발화 “010-5194-4972” → tel:01051944972 큰 버튼: %s' % (tel or {}))
            expect('📞' in (tel or {}).get('text', '') and '010-5194-4972 바로 전화 걸기' in (tel or {}).get('text', ''), '전화 버튼 문구: %s' % (tel or {}).get('text'))
            expect('010-5194-4972 번호로 전화를 연결할게요! 바로 안 뜨면 아래 버튼을 눌러 주세요.' in lastBub, '전화 안내 문구 정확: %s' % lastBub[:60])
            expect('문자' not in lastBub, '전화 요청인데 “문자” 오판 없음')
            expect(d19['pendingPhone'] is None, '번호 처리 후 pending 해제')
            lt = page.evaluate("window.__talkLastTel || null")
            expect(lt == 'tel:01051944972', 'tel:01051944972 이동 시도: %s' % lt)
            expect('talk.html' in page.url, 'talk.html 화면 유지: %s' % page.url.split('/')[-1][:40])
            page.screenshot(path='%s/v801q_%dx%d_phone_tel.png' % (SHOTS, w, h))
            # 한 문장에 번호까지: "010-5194-4972 전화 걸어줘"
            page.evaluate("window.__talk.handleUserText('010-5194-4972 전화 걸어줘', {via:'voice'})")
            page.wait_for_timeout(800)
            tel2 = page.evaluate("() => { const a = document.querySelector('#bubbles .tr-tel-btn'); return a ? {href:a.getAttribute('href'), n: document.querySelectorAll('#bubbles .tr-tel-btn').length} : null; }")
            expect(tel2 and tel2['href'] == 'tel:01051944972', '한 번에 “010-5194-4972 전화 걸어줘” → tel: 버튼')
            # 문자 흐름
            page.evaluate("window.__talk.handleUserText('문자 보내줘', {via:'voice'})")
            page.wait_for_timeout(600)
            d20 = st(page)
            expect(d20['pendingPhone'] == 'sms' and '어떤 번호로 문자 보내드릴까요?' in '\n'.join(d20['bubbles'][-2:]), '문자: “문자 보내줘” → pending=sms + 번호 질문')
            page.evaluate("window.__talk.handleUserText('010-5194-4972', {via:'voice'})")
            page.wait_for_timeout(800)
            sms = page.evaluate("() => { const a = [...document.querySelectorAll('#bubbles .tr-tel-btn')].pop(); return a ? {href:a.getAttribute('href'), text:a.innerText.trim(), cls:a.className} : null; }")
            expect(sms and sms['href'] == 'sms:01051944972' and '바로 문자 보내기' in sms['text'] and '✉️' in sms['text'] and 'is-sms' in sms['cls'], '문자: sms:01051944972 + ✉️ 바로 문자 보내기: %s' % (sms or {}))
            expect('문자를 연결할게요' in (d20['bubbles'][-1] if False else page.evaluate("[...document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')].map(e => e.innerText.trim())")[-1]), '문자 안내 문구')
            page.evaluate("window.__talk.handleUserText('119 전화 걸어줘', {via:'voice'})")
            page.wait_for_timeout(700)
            tel3 = page.evaluate("() => { const a = [...document.querySelectorAll('#bubbles .tr-tel-btn')].pop(); return a ? a.getAttribute('href') : null; }")
            expect(tel3 == 'tel:119', '짧은 번호 “119 전화 걸어줘” → tel:119')
            mt = page.evaluate("""() => {
              const t = window.__talk;
              t.state.pendingPhoneAction = null;
              const neg = ['표준 요금표 띄워줘','매송 IC에서 천안 IC까지','유튜브에서 임영웅 틀어줘','CCTV 보여줘','화면 늘려 줘','오른쪽 창 닫아 줘','채팅방 글 지워줘','화면 늘려줘'];
              const neg_bad = neg.filter(x => !!t.matchPhoneActionCmd(x));
              const pos_bad = ['전화 걸어줘','통화','문자 보내줘','010-5194-4972 전화 걸어줘'].filter(x => !t.matchPhoneActionCmd(x));
              t.state.pendingPhoneAction = 'call';
              const pend_bad = ['112','1599-4984','010-5194-4972'].filter(x => !t.matchPhoneActionCmd(x));
              t.state.pendingPhoneAction = null;
              return { neg_bad, pos_bad, pend_bad };
            }""")
            expect(len(mt['neg_bad']) == 0 and len(mt['pos_bad']) == 0 and len(mt['pend_bad']) == 0, '전화/문자 매처: 오판 0 %s' % mt)

            # ── 8-b) 말하는 중 실시간 글씨 미리보기 (SpeechRecognition 보조 · 실패해도 녹음 계속)
            page.evaluate("""() => {
              window.__srList = [];
              window.SpeechRecognition = class {
                constructor(){ this.lang=''; this.interimResults=false; this.continuous=false; this.started=false; this.aborted=false; window.__srList.push(this); }
                start(){ this.started = true; }
                abort(){ this.aborted = true; }
                stop(){ this.stopped = true; }
              };
              window.webkitSpeechRecognition = window.SpeechRecognition;
            }""")
            page.evaluate("() => window.__talk.startRec()")
            page.wait_for_timeout(700)
            dl = page.evaluate("""() => {
              const t = window.__talk, sr = window.__srList[0];
              return { rec: t.state.rec, n: window.__srList.length, lang: sr && sr.lang, interim: sr && sr.interimResults, cont: sr && sr.continuous, started: sr && sr.started, on: !!window.__talkLivePrevOn };
            }""")
            expect(dl['rec'] and dl['n'] == 1 and dl['lang'] == 'ko-KR' and dl['interim'] and dl['cont'] and dl['started'], '말하는 중 미리보기: 녹음 시작과 함께 SpeechRecognition(ko-KR·interim·continuous) 시작: %s' % dl)
            page.evaluate("() => { const sr = window.__srList[0]; sr.onresult && sr.onresult({ results: [[{ transcript: '전화 걸어' }]] }); }")
            page.wait_for_timeout(150)
            p1 = page.evaluate("() => ({ hidden: document.querySelector('#livePrev').hidden, text: document.querySelector('#livePrevText').textContent, ph: document.querySelector('#textInput').placeholder })")
            expect((not p1['hidden']) and p1['text'] == '전화 걸어' and '🎙️ 전화 걸어' in p1['ph'], '말한 대로 실시간 글씨 표시: %s / placeholder=%s' % (p1['text'], p1['ph']))
            page.screenshot(path='%s/v801q_%dx%d_liveprev.png' % (SHOTS, w, h))
            page.evaluate("() => { const sr = window.__srList[0]; sr.onresult && sr.onresult({ results: [[{ transcript: '전화 걸어' }], [{ transcript: '줘' }]] }); }")
            page.wait_for_timeout(120)
            expect(page.evaluate("document.querySelector('#livePrevText').textContent") == '전화 걸어 줘', '이어 말하면 미리보기 계속 갱신')
            # SpeechRecognition error 가 나도 MediaRecorder 녹음은 계속!
            page.evaluate("() => { const sr = window.__srList[0]; sr.onerror && sr.onerror({ error: 'not-allowed' }); }")
            page.wait_for_timeout(200)
            de = page.evaluate("() => { const t = window.__talk; return { rec: t.state.rec, mr: t.recState.mr && t.recState.mr.state, err: window.__talkLivePrevErr || null, aborted: window.__srList[0].aborted }; }")
            expect(de['rec'] and de['mr'] == 'recording' and de['err'] == 'not-allowed' and de['aborted'], '미리보기 오류가 나도 녹음(MediaRecorder)은 계속 recording: %s' % de)
            # 녹음 종료 → 미리보기 꺼짐 + /api/stt 정밀 결과로 최종 말풍선
            page.evaluate("() => window.__talk.stopRec('tap')")
            page.wait_for_timeout(1400)
            ds = st(page)
            dsp = page.evaluate("() => ({ hidden: document.querySelector('#livePrev').hidden, ph: document.querySelector('#textInput').placeholder, on: !!window.__talkLivePrevOn, rec: window.__talk.state.rec })")
            expect((not dsp['rec']) and dsp['hidden'] and dsp['ph'] == '글로 적어도 됩니다' and not dsp['on'], '녹음 종료 → 미리보기 꺼지고 입력창 안내 원복: %s' % dsp)
            ub = page.evaluate("[...document.querySelectorAll('#bubbles .tr-msg.user .tr-bub')].map(e => e.innerText.trim())")
            expect(any('안녕 레키' in x for x in ub), '기존 MediaRecorder + /api/stt 결과로 최종 말풍선 올라옴: %s' % (ub[-1:] or []))

            # ── 8-c) 네이버 검색어 명령어 잔존 제거 + scrollBottom 바닥 고정 (실기기 캡처 수정)
            np = page.evaluate("""() => {
              const t = window.__talk, out = {};
              const tryOne = (txt) => { t.setSearchPanel(txt, 'naver'); return { v: document.querySelector('#naverInput').value, a: document.querySelector('#naverOpen').textContent, h: document.querySelector('#naverOpen').getAttribute('href') }; };
              out.open1 = tryOne('네이버 열어줘');
              out.open2 = tryOne('네이버 창 열어줘');
              out.open3 = tryOne('네이버 화면 보여줘');
              out.open4 = tryOne('네이버 열어');
              out.q1 = tryOne('네이버에서 화성 렉카 검색해줘');
              out.q2 = tryOne('네이버에 맛집 찾아줘');
              out.q3 = tryOne('네이버 화성 렉카');
              t.setSearchPanel('', 'naver');
              return out;
            }""")
            expect(np['open1']['v'] == '' and np['open1']['a'] == '네이버 열기' and np['open1']['h'] == 'https://www.naver.com/', '네이버: “네이버 열어줘” → 검색어 비움 + [네이버 열기] 버튼만: %s' % np['open1'])
            expect(np['open2']['v'] == '' and np['open2']['a'] == '네이버 열기' and np['open3']['v'] == '' and np['open3']['a'] == '네이버 열기' and np['open4']['v'] == '', '네이버: “창/화면 열어줘·보여줘”도 검색어 없음(‘열어줘’ 잔존 0): %s / %s' % (np['open2'], np['open3']))
            expect(np['q1']['v'] == '화성 렉카' and '화성 렉카' in np['q1']['a'] and '검색 열기' in np['q1']['a'] and np['q2']['v'] == '맛집' and np['q3']['v'] == '화성 렉카',
                   '네이버: 순수 검색어만 남김(화성 렉카/맛집): %s | %s | %s' % (np['q1']['v'], np['q2']['v'], np['q3']['v']))
            page.evaluate("window.__talk.handleUserText('네이버 열어줘', {via:'voice'})")
            page.wait_for_timeout(900)
            dn = page.evaluate("() => ({ view: window.__talk.state.view, v: document.querySelector('#naverInput').value, a: document.querySelector('#naverOpen').textContent, bub: [...document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')].map(e=>e.innerText.trim()).pop() })")
            expect(dn['view'] == 'naver' and dn['v'] == '' and dn['a'] == '네이버 열기' and '열어줘' not in (dn['bub'] or ''), '말로 “네이버 열어줘” → 네이버 화면 + 검색창 비움 + [네이버 열기]: %s' % dn)
            page.screenshot(path='%s/v801q_%dx%d_naver_open.png' % (SHOTS, w, h))
            page.evaluate("window.__talk.handleUserText('네이버에서 화성 렉카 검색해줘', {via:'voice'})")
            page.wait_for_timeout(900)
            dn2 = page.evaluate("() => ({ v: document.querySelector('#naverInput').value, a: document.querySelector('#naverOpen').textContent })")
            expect(dn2['v'] == '화성 렉카' and '화성 렉카' in dn2['a'], '말로 “네이버에서 화성 렉카 검색해줘” → 검색창 화성 렉카: %s' % dn2)
            # scrollBottom — 맨 아래 말풍선이 반쯤 잘리지 않게 바닥 끝까지
            page.evaluate("window.__talk.handleUserText('CCTV 보여줘', {via:'voice'})")
            page.wait_for_timeout(900)
            sb = page.evaluate("() => { const b = document.querySelector('#bubbles'); return { gap: Math.round(b.scrollHeight - b.clientHeight - b.scrollTop), sh: b.scrollHeight, ch: b.clientHeight }; }")
            expect(sb['sh'] > sb['ch'] and sb['gap'] <= 1, '채팅방 바닥까지 스크롤 내림(남은 거리 %spx): %s' % (sb['gap'], sb))
            page.evaluate("() => window.__talk.addBubble ? 0 : 0")
            page.evaluate("() => { window.__talk.state.busy = false; }")
            # 마지막 말풍선이 말풍선 영역 안에 완전히 보이는지 확인
            vis_last = page.evaluate("() => { const b = document.querySelector('#bubbles'); const m = b.querySelector('.tr-msg:last-child'); if (!m) return null; const br = b.getBoundingClientRect(), mr = m.getBoundingClientRect(); return { top: Math.round(mr.top - br.top), bottom: Math.round(mr.bottom - br.bottom), h: Math.round(mr.height) }; }")
            expect(vis_last and vis_last['bottom'] <= 1 and vis_last['top'] >= 0, '맨 아래 말풍선이 반쯤 잘리지 않고 온전히 보임: %s' % vis_last)
            page.screenshot(path='%s/v801q_%dx%d_scroll_bottom.png' % (SHOTS, w, h))

            # ── 8-d) “유튜브” 없이 “○○○ 들어줘/틀어줘/재생해줘” → 유튜브 바로 열기 + AI 답변 유튜브 언급 시 실제 열기 + 네이버 밑에/아래/위 정리
            yp = page.evaluate("""() => {
              const f = window.__talk.matchYoutubePlayCmd;
              const pos = ['이선희 소녀의 기도 들어줘','임영웅 노래 틀어줘','아이유 밤편지 재생해줘','잔소리 영상 틀어줘','김광석 노래 들려줘'];
              const neg = ['CCTV 보여줘','네이버에서 화성 렉카 검색해줘','표준 요금표 띄워줘','매송 IC에서 천안 IC까지','화면 늘려 줘','오른쪽 화면','전화 걸어줘','오른쪽 창 닫아 줘','메인 화면으로 끌어줘','오늘 날씨 어때','배고파','유튜브 열어줘','음악 꺼 줘'];
              return { pos_bad: pos.filter(x => !f(x)), neg_bad: neg.filter(x => !!f(x)) };
            }""")
            expect(len(yp['pos_bad']) == 0, '“유튜브” 없이 들어줘/틀어줘/재생해줘 매칭: %s' % yp['pos_bad'])
            expect(len(yp['neg_bad']) == 0, '다른 앱 명령·일반 대화와 안 겹침: %s' % yp['neg_bad'])
            page.evaluate("() => { window.__talk.stopMusic(); window.__talk.exitShush('t'); }")
            page.wait_for_timeout(300)
            page.evaluate("window.__talk.handleUserText('이선희 소녀의 기도 들어줘', {via:'voice'})")
            page.wait_for_timeout(1400)
            dy = st(page)
            yq = page.evaluate("() => ({ kw: window.__talk.ytState.kw, q: window.__talk.ytState.q, vid: document.querySelector('#ytFrame').getAttribute('data-vid'), sub: (document.querySelector('#ytSub') || {}).textContent })")
            expect(dy['view'] == 'youtube' and yq['vid'] == 'abc123' and '이선희 소녀의 기도' in (yq['kw'] or ''), '“이선희 소녀의 기도 들어줘” → 위 화면 유튜브 열어 재생: kw=%s vid=%s' % (yq['kw'], yq['vid']))
            expect(any('소녀의 기도' in x and '틀었어요' in x for x in dy['bubbles'][-2:]), '유튜브 재생 답변 말풍선: %s' % (dy['bubbles'][-1:] or []))
            page.evaluate("() => { window.__talk.stopMusic(); window.__talk.exitShush('t'); }")
            page.wait_for_timeout(300)
            # AI 답변에 ‘유튜브’ 포함 시 실제로 열기 (“유튜브” 단어 없이 검색해서 보여줘 — 유튜브 화면이 아닌 곳에서)
            page.evaluate("() => window.__talk.openView('fee', {raw:''})")
            page.wait_for_timeout(400)
            ih1 = rts['intent_hits']
            page.evaluate("window.__talk.handleUserText('이선희 소녀의 기도 검색해서 보여줘', {via:'voice'})")
            page.wait_for_timeout(1600)
            dy2 = st(page)
            yq2 = page.evaluate("() => ({ kw: window.__talk.ytState.kw, vid: document.querySelector('#ytFrame').getAttribute('data-vid') })")
            expect(rts['intent_hits'] > ih1 and dy2['view'] == 'youtube' and yq2['vid'] == 'abc123' and yq2['kw'] == '이선희 소녀의 기도', 'AI 답변에 ‘유튜브’ 포함 → 말풍선만이 아니라 실제 youtube 뷰 열어 재생: view=%s kw=%s' % (dy2['view'], yq2['kw']))
            expect(any('유튜브에서' in x for x in dy2['bubbles'][-2:]), 'AI 말풍선 유지: %s' % (dy2['bubbles'][-1:] or []))
            page.evaluate("() => { window.__talk.stopMusic(); window.__talk.exitShush('t'); }")
            page.wait_for_timeout(300)
            nv2 = page.evaluate("""() => {
              const t = window.__talk;
              const one = (x) => { t.setSearchPanel(x, 'naver'); return { v: document.querySelector('#naverInput').value, a: document.querySelector('#naverOpen').textContent }; };
              return { a: one('네이버창 밑에 열어줘'), b: one('네이버 아래 열어줘'), c: one('네이버 위에 보여줘'), d: one('네이버 밑에 화성 렉카 검색해줘') };
            }""")
            expect(nv2['a']['v'] == '' and nv2['a']['a'] == '네이버 열기' and nv2['b']['v'] == '' and nv2['c']['v'] == '', '네이버: “네이버창 밑에/아래/위에 열어줘·보여줘” → 검색어 비움 + [네이버 열기]: %s | %s | %s' % (nv2['a'], nv2['b'], nv2['c']))
            expect(nv2['d']['v'] == '화성 렉카', '네이버: “네이버 밑에 화성 렉카 검색해줘” → 검색어 화성 렉카: %s' % nv2['d']['v'])
            page.evaluate("() => { window.__talk.setSearchPanel('', 'naver'); }")

            # ── 9) 최종 레이아웃 · JS 오류
            page.evaluate("() => window.__talk.openView('fee', {raw:''})")
            page.wait_for_timeout(500)
            df, issf = check_layout(page, w, h)
            expect(not issf, '%dx%d 최종 레이아웃 문제 0: %s' % (w, h, issf))
            page.screenshot(path='%s/v801q_%dx%d_final.png' % (SHOTS, w, h))
            # 접힘 모드 레이아웃도 확인
            page.evaluate("() => { const t = window.__talk; t.applySize('normal'); }")
            page.wait_for_timeout(400)
            page.evaluate("() => { const el = document.querySelector('#talkRoot'); el.setAttribute('data-mode','collapsed'); }")
            page.wait_for_timeout(350)
            dc, issc = check_layout(page, w, h)
            expect(not issc and dc['volbar']['h'] >= 70, '%dx%d 접힘 모드 레이아웃 문제 0: %s' % (w, h, issc))
            page.screenshot(path='%s/v801q_%dx%d_collapsed.png' % (SHOTS, w, h))
            expect(len(errs) == 0, 'pageerror 0: %s' % (errs,))
            ctx.close()
        browser.close()
    if httpd: httpd.shutdown()
    print('\n==== SUMMARY v801q (%s) ====' % ('LIVE' if LIVE else 'LOCAL'), flush=True)
    print('PASS' if not fails else 'FAIL(%d)' % len(fails), flush=True)
    for f in fails:
        print(' - ' + f)
    return 0 if not fails else 1


if __name__ == '__main__':
    sys.exit(run())
