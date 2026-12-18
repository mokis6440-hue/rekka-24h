# -*- coding: utf-8 -*-
"""v801s 검증 — ① talk.html 채팅방 두 손가락 핀치로 말풍선 글씨 크기(--chat-scale 0.8~1.5 · localStorage 유지 · 말로 “글씨 크게/작게/원래대로”)
   ② 유튜브 아래 추천 목록 → 얇은 가로 1줄 스와이프 카드 띠(가로 스크롤·스냅·목록 숨김/다시 보기 유지·3칸 스와이프와 충돌 없음)
   캐시 판올림 v801s · 412×900 · 360×740 레이아웃(겹침 0 · 잘림 0) · JS 오류 0"""
import os, sys, json, time, re, struct, threading, functools, http.server, socketserver, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _pw import launch
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8798
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=801s'
_CHL = '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu'
if os.path.isdir(_CHL) and _CHL not in (os.environ.get('LD_LIBRARY_PATH') or ''):
    os.environ['LD_LIBRARY_PATH'] = _CHL + ((':' + os.environ['LD_LIBRARY_PATH']) if os.environ.get('LD_LIBRARY_PATH') else '')

WAV = b''
def wav_bytes(ms=120):
    sr = 8000; n = int(sr * ms / 1000)
    data = b'\x00\x00' * n
    hdr = b'RIFF' + struct.pack('<I', 36 + len(data)) + b'WAVEfmt ' + struct.pack('<IHHIIHH', 16, 1, 1, sr, sr * 2, 2, 16) + b'data' + struct.pack('<I', len(data))
    return hdr + data
WAV = wav_bytes(120)
PNG1 = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=')

YT_ITEMS = [
    {'id': 'abc123', 'title': '이선희 소녀의 기도', 'ch': '이선희', 'dur': '3:12'},
    {'id': 'def456', 'title': '임영웅 사랑은 늘 도망가', 'ch': '임영웅', 'dur': '4:01'},
    {'id': 'ghi789', 'title': '아이유 밤편지', 'ch': '아이유', 'dur': '4:12'},
    {'id': 'jkl012', 'title': '장윤정 어머나', 'ch': '장윤정', 'dur': '3:20'},
    {'id': 'mno345', 'title': '나훈아 테스형', 'ch': '나훈아', 'dur': '4:30'},
    {'id': 'pqr678', 'title': '김광석 서른 즈음에', 'ch': '김광석', 'dur': '4:10'},
]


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
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'intent': 'chat', 'command': ''}))
        elif '/api/tts' in url:
            st['tts'] += 1
            route.fulfill(status=200, content_type='audio/wav', body=WAV)
        elif '/api/yt-search' in url:
            st['yt'] = st.get('yt', 0) + 1
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': YT_ITEMS}, ensure_ascii=False))
        elif '/api/mem' in url:
            route.fulfill(status=200, content_type='application/json', body='{"ok":true}')
        elif 'rekka-ai-proxy.mokis6440.workers.dev' in url:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'reply': '네, 알겠습니다.', 'intent': 'chat', 'followups': [], 'items': []}))
        else:
            route.fulfill(status=200, content_type='application/json', body='{"ok":true}')
    ctx.route('https://rekka-ai-proxy.mokis6440.workers.dev/**', handler)
    ctx.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(status=200, content_type='text/html; charset=utf-8', body='<!DOCTYPE html><html><body>yt</body></html>'))
    ctx.route('https://i.ytimg.com/**', lambda r: r.fulfill(status=200, content_type='image/png', body=PNG1))
    return st


STATE_JS = r"""
() => {
  const t = window.__talk, r = document.querySelector('#talkRoot');
  const vis = sel => { const e = document.querySelector(sel); if (!e || e.hidden) return false; const s = getComputedStyle(e); return s.display !== 'none' && s.visibility !== 'hidden' && e.getBoundingClientRect().width > 0; };
  const rect = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; };
  const txt = sel => { const e = document.querySelector(sel); return e ? e.textContent.trim() : null; };
  const yl = document.querySelector('#ytList');
  const ycs = yl ? getComputedStyle(yl) : null;
  const firstCard = yl && yl.querySelector('.tr-yt-item');
  const cardCS = firstCard ? getComputedStyle(firstCard) : null;
  const bub = document.querySelector('#bubbles .tr-bub');
  const bubCS = bub ? getComputedStyle(bub) : null;
  let lsScale = null; try { lsScale = localStorage.getItem('rk_chat_scale_v1'); } catch (e) {}
  return {
    view: t.state.view, pane: t.state.pane,
    chatScale: t.state.chatScale,
    cssVar: getComputedStyle(r).getPropertyValue('--chat-scale').trim(),
    bubbleFont: bubCS ? parseFloat(bubCS.fontSize) : null,
    lsScale: lsScale,
    vvScale: (window.visualViewport && window.visualViewport.scale) || 1,
    fontBadgeHidden: !!(document.querySelector('#fontBadge') && document.querySelector('#fontBadge').hidden),
    fontBadgeTxt: txt('#fontBadge'),
    ytListHidden: !!(yl && yl.hidden), ytListVis: vis('#ytList'),
    ytListItems: document.querySelectorAll('#ytList .tr-yt-item').length,
    ytDisplay: ycs ? ycs.display : null, ytDir: ycs ? ycs.flexDirection : null,
    ytOverflowX: ycs ? ycs.overflowX : null, ytOverflowY: ycs ? ycs.overflowY : null,
    ytSnap: ycs ? ycs.scrollSnapType : null, ytGap: ycs ? ycs.gap : null,
    ytScrollW: yl ? yl.scrollWidth : null, ytClientW: yl ? yl.clientWidth : null,
    ytScrollH: yl ? yl.scrollHeight : null, ytClientH: yl ? yl.clientHeight : null,
    ytScrollLeft: yl ? Math.round(yl.scrollLeft) : null,
    cardW: firstCard ? Math.round(firstCard.getBoundingClientRect().width) : null,
    cardH: firstCard ? Math.round(firstCard.getBoundingClientRect().height) : null,
    cardSnap: cardCS ? cardCS.scrollSnapAlign : null,
    onIdx: (() => { const a = [...document.querySelectorAll('#ytList .tr-yt-item')]; return a.findIndex(x => x.classList.contains('on')); })(),
    ytFrameVid: (document.querySelector('#ytFrame') || {}).getAttribute ? document.querySelector('#ytFrame').getAttribute('data-vid') : null,
    ytFrameHidden: !!(document.querySelector('#ytFrame') && document.querySelector('#ytFrame').hidden),
    ytWrapVis: vis('#ytPlayerWrap'),
    ytListRect: rect(yl), ytWrapRect: rect(document.querySelector('#ytPlayerWrap')), ytViewRect: rect(document.querySelector('.tr-view-youtube')),
    bubblesRect: rect(document.querySelector('#bubbles')),
    inpRect: rect(document.querySelector('#inputBar')),
    micRect: rect(document.querySelector('#micBtn')), contRect: rect(document.querySelector('#contBtn')),
    qchipsRect: rect(document.querySelector('.tr-qchips')),
    bubbles: [...document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')].map(e => e.innerText.trim()),
    userBubbles: [...document.querySelectorAll('#bubbles .tr-msg.user .tr-bub')].map(e => e.innerText.trim()),
    docOver: document.documentElement.scrollHeight - document.documentElement.clientHeight,
    docW: document.documentElement.scrollWidth,
    vw: innerWidth, vh: innerHeight,
    appMode: r.getAttribute('data-mode'),
    mainCalls: (() => { try { return []; } catch (e) { return []; } })()
  };
}
"""


def st(page):
    return page.evaluate(STATE_JS)


def check_layout(d, h):
    issues = []
    if d['docOver'] > 1: issues.append('doc overflow %s' % d['docOver'])
    if d['docW'] > d['vw'] + 1: issues.append('doc horizontal overflow %s>%s' % (d['docW'], d['vw']))
    if d['inpRect'] and d['inpRect']['b'] > h + 0.5: issues.append('inputbar below viewport')
    if d['micRect'] and d['micRect']['r'] > d['vw'] + 0.5: issues.append('mic btn outside viewport')
    if d['contRect'] and d['contRect']['r'] > d['vw'] + 0.5: issues.append('cont btn outside viewport')
    if d['bubblesRect'] and d['inpRect'] and d['bubblesRect']['b'] > d['inpRect']['y'] + 0.5:
        issues.append('bubbles overlap inputbar')
    return issues


def add_test_bubbles(page, n=4):
    """긴 글 말풍선을 직접 채팅방에 넣는다(렌더 함수 없이 DOM만 — 레이아웃 확인용)."""
    page.evaluate("""(n) => {
      const host = document.querySelector('#bubbles');
      const long = '안전하게 견인해서 지정한 공업사까지 모셔다 드릴게요. 요금 안내와 출동 기사님 배차 상황을 확인하고 있으니 잠시만 기다려 주세요.';
      for (let i = 0; i < n; i++) {
        const w = i % 2 ? 'user' : 'ai';
        const row = document.createElement('div'); row.className = 'tr-msg ' + w;
        const b = document.createElement('div'); b.className = 'tr-bub';
        b.textContent = (i + 1) + '. ' + long;
        row.appendChild(b); host.appendChild(row);
      }
      const chips = document.createElement('div'); chips.className = 'tr-qchips';
      ['CCTV 보여줘', '표준 요금표 띄워줘', '매송 IC에서 천안 IC까지'].forEach(t => {
        const c = document.createElement('button'); c.type = 'button'; c.className = 'tr-qchip'; c.textContent = t; chips.appendChild(c);
      });
      host.appendChild(chips);
      host.scrollTop = host.scrollHeight;
    }""", n)


def cdp_touch_pinch(cdp, page, cx, cy, d0, d1, steps=8):
    def pts(d):
        return [{'x': cx - d / 2, 'y': cy, 'id': 1}, {'x': cx + d / 2, 'y': cy, 'id': 2}]
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': pts(d0)})
    for i in range(1, steps + 1):
        d = d0 + (d1 - d0) * i / steps
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': pts(d)})
        page.wait_for_timeout(18)
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    page.wait_for_timeout(120)


def cdp_touch_drag(cdp, page, x0, y0, x1, y1, steps=10):
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x0, 'y': y0, 'id': 1}]})
    for i in range(1, steps + 1):
        t = i / steps
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x0 + (x1 - x0) * t, 'y': y0 + (y1 - y0) * t, 'id': 1}]})
        page.wait_for_timeout(16)
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    page.wait_for_timeout(250)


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
            ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, permissions=['microphone'],
                                      locale='ko-KR', service_workers=('block' if LIVE else 'allow'), has_touch=True)
            install_routes(ctx, st_routes)
            page = ctx.new_page()
            errs = []
            page.on('pageerror', lambda e: errs.append(str(e)))
            cdp = ctx.new_cdp_session(page)
            URL = (LIVE_URL + ('&t=%d' % int(time.time())) if LIVE else ('http://127.0.0.1:%d/talk.html?v=801s' % PORT))
            page.goto(URL, wait_until='domcontentloaded')
            page.wait_for_function('window.__talk', timeout=15000)
            page.wait_for_timeout(600)

            # ── 0) 캐시 쿼리 · 기본 배율
            html = page.content()
            expect(('talk-mode.js?v=801s' in html) and ('talk-mode.css?v=801s' in html), '캐시 쿼리 talk-mode css/js v=801s')
            page.evaluate("try { localStorage.removeItem('rk_chat_scale_v1'); } catch(e){}")
            page.evaluate("window.__talk.applyChatScale(1, false)")
            d0 = st(page)
            expect(abs((d0['chatScale'] or 0) - 1.0) < 0.001 and d0['cssVar'] == '1', '기본 글씨 배율 1.0 · --chat-scale=1: state=%s css=%s' % (d0['chatScale'], d0['cssVar']))
            expect(abs((d0['bubbleFont'] or 0) - 13.0) < 0.2, '기본 말풍선 font-size 13px: %s' % d0['bubbleFont'])
            expect(d0['fontBadgeHidden'], '글씨 배율 알약은 평소 숨김')
            add_test_bubbles(page, 4)
            page.wait_for_timeout(150)
            page.screenshot(path='%s/v801s_%dx%d_1_default.png' % (SHOTS, w, h))

            # ── 1) ① 두 손가락 핀치 확대 (CDP 실제 터치 두 손가락)
            br = st(page)['bubblesRect']
            cx, cy = br['x'] + br['w'] / 2, br['y'] + br['h'] / 2
            cdp_touch_pinch(cdp, page, cx, cy, 80, 150)
            d1 = st(page)
            expect(d1['chatScale'] > 1.15 and d1['chatScale'] <= 1.5 and d1['cssVar'] == str(d1['chatScale']),
                   '두 손가락 핀치 벌림 → --chat-scale 확대(%.2f): css=%s' % (d1['chatScale'], d1['cssVar']))
            expect(abs(d1['bubbleFont'] - 13 * d1['chatScale']) < 0.35, '말풍선 font-size 가 배율대로 커짐: %.2f (기대 %.2f)' % (d1['bubbleFont'], 13 * d1['chatScale']))
            expect(d1['lsScale'] == str(d1['chatScale']), 'localStorage rk_chat_scale_v1 저장: %s' % d1['lsScale'])
            expect(d1['vvScale'] == 1, '페이지 전체 확대(visualViewport.scale)는 1 유지: %s' % d1['vvScale'])
            expect(not d1['fontBadgeHidden'] and '글씨' in (d1['fontBadgeTxt'] or ''), '글씨 배율 알약 표시: %s' % d1['fontBadgeTxt'])
            page.screenshot(path='%s/v801s_%dx%d_2_pinch_big.png' % (SHOTS, w, h))

            # 최대 1.5 까지 더 벌려도 1.5 에서 멈춤
            cdp_touch_pinch(cdp, page, cx, cy, 60, 220)
            dmax = st(page)
            expect(abs(dmax['chatScale'] - 1.5) < 0.001, '핀치 최대 1.5 클램프: %s' % dmax['chatScale'])
            expect(dmax['lsScale'] == '1.5', '최대값 저장: %s' % dmax['lsScale'])
            # 1.5배에서 레이아웃: 말풍선·칩·입력바 안 겹침·안 잘림
            dlay = st(page)
            iss = check_layout(dlay, h)
            expect(not iss, '%dx%d 1.5배 글씨 레이아웃 문제 0: %s' % (w, h, iss))
            if dlay['qchipsRect'] and dlay['bubblesRect']:
                expect(dlay['qchipsRect']['r'] <= dlay['bubblesRect']['r'] + 1 and dlay['qchipsRect']['x'] >= dlay['bubblesRect']['x'] - 1,
                       '1.5배에서도 선택 칩이 채팅방 가로 안에 들어옴: chips=%s bubbles=%s' % (dlay['qchipsRect'], dlay['bubblesRect']))
            page.screenshot(path='%s/v801s_%dx%d_3_scale150.png' % (SHOTS, w, h))

            # 오므리기 → 최소 0.8 클램프
            cdp_touch_pinch(cdp, page, cx, cy, 220, 55)
            dmin = st(page)
            expect(abs(dmin['chatScale'] - 0.8) < 0.001, '핀치 오므리기 최소 0.8 클램프: %s' % dmin['chatScale'])
            expect(dmin['lsScale'] == '0.8' and abs(dmin['bubbleFont'] - 13 * 0.8) < 0.3, '0.8배 저장·글씨 10.4px: ls=%s font=%.2f' % (dmin['lsScale'], dmin['bubbleFont']))
            iss2 = check_layout(st(page), h)
            expect(not iss2, '%dx%d 0.8배 글씨 레이아웃 문제 0: %s' % (w, h, iss2))
            page.screenshot(path='%s/v801s_%dx%d_4_scale080.png' % (SHOTS, w, h))

            # JS 합성 터치: touchmove 기본 동작 차단(preventDefault) 확인 — 페이지 핀치 확대 방지
            prev = page.evaluate("""() => {
              const el = document.getElementById('bubbles');
              const mk = (id, x, y) => new Touch({ identifier: id, target: el, clientX: x, clientY: y, pageX: x, pageY: y, radiusX: 8, radiusY: 8, force: 1 });
              const t1 = mk(1, 150, 300), t2 = mk(2, 230, 300);
              el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [t1, t2], targetTouches: [t1, t2], changedTouches: [t1, t2] }));
              const a = mk(1, 150, 300), b = mk(2, 230, 300);
              const ev = new TouchEvent('touchmove', { bubbles: true, cancelable: true, touches: [a, b], targetTouches: [a, b], changedTouches: [a, b] });
              el.dispatchEvent(ev);
              el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], targetTouches: [], changedTouches: [a, b] }));
              return ev.defaultPrevented;
            }""")
            expect(prev is True, '두 손가락 touchmove 기본 동작 차단(preventDefault) → 페이지 확대 대신 글씨 배율')

            # 새로고침 후 배율 유지
            page.evaluate("window.__talk.applyChatScale(1.3, true)")
            page.reload(wait_until='domcontentloaded')
            page.wait_for_function('window.__talk', timeout=15000)
            page.wait_for_timeout(500)
            dr = st(page)
            expect(abs(dr['chatScale'] - 1.3) < 0.001 and dr['lsScale'] == '1.3' and abs(dr['bubbleFont'] - 16.9) < 0.3,
                   '새로고침 후에도 1.3배 유지(--chat-scale·font-size): scale=%s font=%.2f ls=%s' % (dr['chatScale'], dr['bubbleFont'], dr['lsScale']))

            # ── 2) 말로 글씨 크기 조절: “글씨 크게” · “글씨 작게” · “글씨 원래대로”
            page.evaluate("window.__talk.applyChatScale(1.0, true)")
            page.wait_for_timeout(100)
            mf = page.evaluate("""() => {
              const f = window.__talk.matchChatFontCmd, s = window.__talk.matchScreenCmd;
              const big = ['글씨 크게','글씨 좀 크게 해 줘','채팅방 글씨 크게','글씨 키워줘','채팅 글씨 좀더 크게','글자 크게 해줘'];
              const small = ['글씨 작게','글씨 좀 작게 해 줘','채팅방 글씨 작게','글씨 줄여줘','채팅 글씨 작게'];
              const reset = ['글씨 원래대로','글씨 원래 크기로','글씨 기본으로','채팅방 글씨 초기화','글씨 처음대로'];
              const neg = ['화면 크게','화면 원래대로','CCTV 보여줘','유튜브에서 임영웅 틀어줘','밑에 목록 지워줘','네이버 열어줘'];
              return {
                big_bad: big.filter(x => { const m = f(x); return !m || m.action !== 'big'; }),
                small_bad: small.filter(x => { const m = f(x); return !m || m.action !== 'small'; }),
                reset_bad: reset.filter(x => { const m = f(x); return !m || m.action !== 'reset'; }),
                neg_bad: neg.filter(x => !!f(x)),
                screen_blocked: ['글씨 크게','글씨 원래대로'].filter(x => !!s(x)),
                screen_ok: s('화면 원래대로') && s('화면 원래대로').kind === 'normal'
              };
            }""")
            expect(not mf['big_bad'], '말 매칭 “글씨 크게” 계열: 실패 %s' % mf['big_bad'])
            expect(not mf['small_bad'], '말 매칭 “글씨 작게” 계열: 실패 %s' % mf['small_bad'])
            expect(not mf['reset_bad'], '말 매칭 “글씨 원래대로” 계열: 실패 %s' % mf['reset_bad'])
            expect(not mf['neg_bad'], '다른 명령과 안 겹침: %s' % mf['neg_bad'])
            expect(not mf['screen_blocked'] and mf['screen_ok'], '화면 크기 명령(matchScreenCmd)은 “글씨 …” 양보하고 “화면 원래대로”는 그대로 동작')
            page.evaluate("window.__talk.handleUserText('글씨 크게', {via:'voice'})")
            page.wait_for_timeout(700)
            v1 = st(page)
            expect(v1['chatScale'] > 1.0 and v1['lsScale'] == str(v1['chatScale']) and abs(v1['bubbleFont'] - 13 * v1['chatScale']) < 0.35,
                   '“글씨 크게” → 배율 증가·저장: %.2f (font %.2f)' % (v1['chatScale'], v1['bubbleFont']))
            expect(v1['bubbles'] and ('글씨' in v1['bubbles'][-1] and '%' in v1['bubbles'][-1]), '레키 답변에 글씨 배율 안내: %s' % (v1['bubbles'][-1:] or []))
            page.evaluate("window.__talk.handleUserText('글씨 작게', {via:'voice'})")
            page.wait_for_timeout(700)
            v2 = st(page)
            expect(v2['chatScale'] < v1['chatScale'], '“글씨 작게” → 배율 감소: %.2f → %.2f' % (v1['chatScale'], v2['chatScale']))
            page.evaluate("window.__talk.handleUserText('글씨 원래대로', {via:'voice'})")
            page.wait_for_timeout(700)
            v3 = st(page)
            expect(abs(v3['chatScale'] - 1.0) < 0.001 and v3['lsScale'] == '1' and abs(v3['bubbleFont'] - 13) < 0.2,
                   '“글씨 원래대로” → 1.0 복귀·저장: %s font=%.2f' % (v3['chatScale'], v3['bubbleFont']))
            expect(v3['bubbles'] and ('원래' in v3['bubbles'][-1]), '원래대로 답변: %s' % (v3['bubbles'][-1:] or []))

            # ── 3) ② 유튜브 가로 1줄 카드 목록
            page.evaluate("window.__talk.openView('youtube', {query:'유튜브에서 임영웅 틀어줘', raw:'유튜브에서 임영웅 틀어줘'})")
            page.wait_for_function("() => window.__talk.ytState && window.__talk.ytState.items && window.__talk.ytState.items.length === 6", timeout=8000)
            page.evaluate("window.__talk.state.lastActivity = 0; window.__talk.state.pin = false;")
            page.wait_for_function("() => document.querySelector('#talkRoot').getAttribute('data-mode') === 'expanded'", timeout=3000)
            page.wait_for_timeout(450)
            y0 = st(page)
            expect(y0['view'] == 'youtube' and y0['ytListItems'] == 6, '유튜브 재생 + 추천 카드 6장: items=%d vid=%s' % (y0['ytListItems'], y0['ytFrameVid']))
            expect(y0['ytDisplay'] == 'flex' and y0['ytDir'] == 'row', '목록이 가로 1줄 flex row: display=%s dir=%s' % (y0['ytDisplay'], y0['ytDir']))
            expect(y0['ytOverflowX'] in ('auto', 'scroll') and y0['ytSnap'].replace(' ', '') in ('xmandatory',) , '가로 스크롤 + scroll-snap-type:x mandatory: ox=%s snap=%s' % (y0['ytOverflowX'], y0['ytSnap']))
            expect(y0['ytGap'] == '8px', '카드 간격 8px: %s' % y0['ytGap'])
            expect(150 <= (y0['cardW'] or 0) <= 172 and 54 <= (y0['cardH'] or 0) <= 66, '카드 1장 크기 ~165px × ~60px: %s×%s' % (y0['cardW'], y0['cardH']))
            expect(y0['ytScrollW'] > y0['ytClientW'] + 100, '카드 6장이 한 줄을 넘어 옆으로 스크롤 가능: scrollW=%s clientW=%s' % (y0['ytScrollW'], y0['ytClientW']))
            expect(y0['ytScrollH'] <= y0['ytClientH'] + 2, '목록이 세로로 늘어나지 않음(1줄): scrollH=%s clientH=%s' % (y0['ytScrollH'], y0['ytClientH']))
            expect(y0['ytWrapRect'] and y0['ytListRect'] and y0['ytWrapRect']['h'] > y0['ytListRect']['h'], '유튜브 플레이어가 목록보다 훨씬 큼: player=%spx list=%spx' % (y0['ytWrapRect']['h'] if y0['ytWrapRect'] else None, y0['ytListRect']['h'] if y0['ytListRect'] else None))
            expect(y0['cardSnap'] == 'start', '카드 scroll-snap-align:start: %s' % y0['cardSnap'])
            expect(y0['ytFrameVid'] == 'abc123' and y0['onIdx'] == 0 and not y0['ytFrameHidden'] and y0['ytWrapVis'], '첫 영상 재생·첫 카드 활성·플레이어 표시')
            # 목록이 유튜브 뷰 안에 들어오고 잘리지 않음
            if y0['ytViewRect'] and y0['ytListRect']:
                expect(y0['ytListRect']['b'] <= y0['ytViewRect']['b'] + 1 and y0['ytListRect']['x'] >= y0['ytViewRect']['x'] - 1 and y0['ytListRect']['r'] <= y0['ytViewRect']['r'] + 1,
                       '목록 띠가 유튜브 화면 안에 들어옴: list=%s view=%s' % (y0['ytListRect'], y0['ytViewRect']))
            page.screenshot(path='%s/v801s_%dx%d_5_yt_hlist.png' % (SHOTS, w, h))

            # 가로 터치 스와이프 → 목록이 옆으로 스크롤되고 3칸 스와이프(좌/우 판 전환)는 일어나지 않음
            lr = y0['ytListRect']
            sx, sy = lr['x'] + lr['w'] * 0.75, lr['y'] + lr['h'] / 2
            ex = lr['x'] + lr['w'] * 0.15
            cdp_touch_drag(cdp, page, sx, sy, ex, sy, steps=10)
            y1 = st(page)
            expect(y1['ytScrollLeft'] > 40, '손가락으로 왼쪽으로 쓸어 카드가 옆으로 스크롤됨: scrollLeft=%s' % y1['ytScrollLeft'])
            expect(y1['view'] == 'youtube' and y1['pane'] == 'center', '목록 안 가로 드래그는 3칸 스와이프를 건드리지 않음: view=%s pane=%s' % (y1['view'], y1['pane']))
            page.screenshot(path='%s/v801s_%dx%d_6_yt_swiped.png' % (SHOTS, w, h))
            # 오른쪽으로 되쓸기
            cdp_touch_drag(cdp, page, lr['x'] + lr['w'] * 0.2, sy, lr['x'] + lr['w'] * 0.85, sy, steps=10)
            y1b = st(page)
            expect(y1b['ytScrollLeft'] < y1['ytScrollLeft'], '반대로도 쓸어서 스크롤: scrollLeft=%s → %s' % (y1['ytScrollLeft'], y1b['ytScrollLeft']))

            # 카드 톡 → 그 영상으로 재생 전환
            page.locator('#ytList .tr-yt-item[data-i="1"]').click()
            page.wait_for_timeout(450)
            y2 = st(page)
            expect(y2['ytFrameVid'] == 'def456' and y2['onIdx'] == 1, '카드 2번 톡 → 그 영상 재생·활성 카드 이동: vid=%s idx=%s' % (y2['ytFrameVid'], y2['onIdx']))

            # 목록 안 가로 스와이프 예외 — 실제 3칸 스와이프는 목록 바깥(상단 탭 줄/헤더)에서 하면 그대로 동작
            hr = page.evaluate("() => { const b = document.getElementById('ptabRight').getBoundingClientRect(); return {x: b.left + b.width/2, y: b.top + b.height/2}; }")
            page.evaluate("window.__talk.showPane('center')")
            page.wait_for_timeout(150)
            cdp_touch_drag(cdp, page, hr['x'] + 60, hr['y'], hr['x'] - 80, hr['y'], steps=8)
            y3 = st(page)
            expect(y3['pane'] == 'right' or y3['pane'] == 'left', '목록 바깥에서 쓴 3칸 스와이프는 그대로 동작: pane=%s' % y3['pane'])
            page.evaluate("window.__talk.showPane('center')")
            page.wait_for_timeout(200)

            # 목록 숨기기/다시 보기 유지
            page.evaluate("window.__talk.handleUserText('밑에 목록 지워줘', {via:'voice'})")
            page.wait_for_timeout(800)
            y4 = st(page)
            expect(y4['ytListHidden'] and not y4['ytListVis'] and y4['ytListItems'] == 6, '“밑에 목록 지워줘” → #ytList 숨김(영상만): hidden=%s vis=%s' % (y4['ytListHidden'], y4['ytListVis']))
            expect(y4['ytWrapVis'] and not y4['ytFrameHidden'] and y4['ytFrameVid'] == 'def456', '숨김 뒤에도 플레이어는 그대로: vid=%s' % y4['ytFrameVid'])
            page.screenshot(path='%s/v801s_%dx%d_7_yt_hidden.png' % (SHOTS, w, h))
            page.evaluate("window.__talk.handleUserText('목록 다시 보여줘', {via:'voice'})")
            page.wait_for_timeout(800)
            y5 = st(page)
            expect((not y5['ytListHidden']) and y5['ytListVis'] and y5['ytListItems'] == 6, '“목록 다시 보여줘” → 가로 목록 다시 펼침: hidden=%s vis=%s' % (y5['ytListHidden'], y5['ytListVis']))

            # 말로 숨기기 매칭 회귀(기존 v801r)
            my = page.evaluate("""() => {
              const f = window.__talk.matchYtListCmd;
              const hide = ['유튜브 목록 지워줘','밑에 목록 지워줘','목록 치워줘','영상만 보여줘'];
              const show = ['목록 다시 보여줘','유튜브 목록 다시 보여줘','추천 목록 펼쳐줘'];
              const neg = ['CCTV 보여줘','네이버에서 주변 맛집 검색해 줘','임영웅 노래 틀어줘','채팅방 글 지워줘','글씨 크게'];
              return { hide_bad: hide.filter(x => { const m = f(x); return !m || m.show; }), show_bad: show.filter(x => { const m = f(x); return !m || !m.show; }), neg_bad: neg.filter(x => !!f(x)) };
            }""")
            expect(not my['hide_bad'] and not my['show_bad'] and not my['neg_bad'], '목록 숨김/복원 말 매칭 유지: %s %s %s' % (my['hide_bad'], my['show_bad'], my['neg_bad']))

            # 유튜브 화면 레이아웃(펼침·말림 상태)
            page.evaluate("window.__talk.stopMusic(); window.__talk.openView('home')")
            page.wait_for_timeout(300)
            page.evaluate("window.__talk.openView('youtube', {raw:''})")
            page.evaluate("window.__talk.state.lastActivity = 0; window.__talk.state.pin = false;")
            page.wait_for_function("() => document.querySelector('#talkRoot').getAttribute('data-mode') === 'expanded'", timeout=3000)
            page.wait_for_timeout(400)
            y6 = st(page)
            iss3 = check_layout(y6, h)
            expect(not iss3, '%dx%d 유튜브 화면 레이아웃 문제 0: %s' % (w, h, iss3))
            if y6['ytListVis'] and y6['ytViewRect'] and y6['ytListRect']:
                expect(y6['ytListRect']['b'] <= y6['ytViewRect']['b'] + 1, '%dx%d 유튜브 목록 띠가 화면 아래로 안 잘림(펼침): list.b=%s view.b=%s' % (w, h, y6['ytListRect']['b'], y6['ytViewRect']['b']))
            # 말리는 중(대화 중 29%)에도 목록 띠가 잘리지 않게 플레이어가 줄어듦
            page.evaluate("window.__talk.state.lastActivity = Date.now()")
            page.wait_for_function("() => document.querySelector('#talkRoot').getAttribute('data-mode') === 'collapsed'", timeout=3000)
            page.wait_for_timeout(450)
            y6c = st(page)
            if y6c['ytListVis'] and y6c['ytViewRect'] and y6c['ytListRect']:
                expect(y6c['ytListRect']['b'] <= y6c['ytViewRect']['b'] + 1, '%dx%d 유튜브 목록 띠가 화면 아래로 안 잘림(말림): list.b=%s view.b=%s' % (w, h, y6c['ytListRect']['b'], y6c['ytViewRect']['b']))
            page.screenshot(path='%s/v801s_%dx%d_8_yt_collapsed.png' % (SHOTS, w, h))
            page.evaluate("window.__talk.state.lastActivity = 0")
            page.wait_for_timeout(400)
            expect(len(errs) == 0, '%dx%d pageerror 0: %s' % (w, h, errs))
            ctx.close()

        # ── 4) 캐시 판올림 v801s (파일 링크)
        if LIVE:
            import urllib.request
            def _get(u):
                req = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36'})
                return urllib.request.urlopen(req, timeout=20).read().decode('utf-8', 'ignore')
            idx = _get('https://rekka24h.kr/rekka-24h/index.html')
            rk = _get('https://rekka24h.kr/rekka-24h/assets/rk-v800u.js?v=800ug')
            sw = _get('https://rekka24h.kr/rekka-24h/sw.js')
            th = _get('https://rekka24h.kr/rekka-24h/talk.html?v=801s')
            expect('assets/rk-v800u.js?v=800ug' in idx, '실서버 index.html → rk-v800u.js?v=800ug')
            expect('./talk.html?v=801s&auto=1' in rk and "./talk.html?v=801s'" in rk, '실서버 rk-v800u.js → talk.html?v=801s&auto=1 · talk.html?v=801s')
            expect("var CACHE = 'rekka-24h-v801s'" in sw and './talk.html?v=801s' in sw and './assets/rk-v800u.js?v=800ug' in sw, '실서버 sw.js CACHE=rekka-24h-v801s · CORE 링크 판올림')
            expect('talk-mode.css?v=801s' in th and 'talk-mode.js?v=801s' in th, '실서버 talk.html → talk-mode css/js?v=801s')
        else:
            idx = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
            rk = open(os.path.join(ROOT, 'assets/rk-v800u.js'), encoding='utf-8').read()
            sw = open(os.path.join(ROOT, 'sw.js'), encoding='utf-8').read()
            th = open(os.path.join(ROOT, 'talk.html'), encoding='utf-8').read()
            expect('assets/rk-v800u.js?v=800ug' in idx, '로컬 index.html → rk-v800u.js?v=800ug')
            expect("./talk.html?v=801s&auto=1" in rk and "./talk.html?v=801s'" in rk, '로컬 rk-v800u.js → talk.html?v=801s 링크')
            expect("var CACHE = 'rekka-24h-v801s'" in sw and './talk.html?v=801s' in sw and './assets/rk-v800u.js?v=800ug' in sw, '로컬 sw.js CACHE=rekka-24h-v801s · CORE 링크 판올림')
            expect('talk-mode.css?v=801s' in th and 'talk-mode.js?v=801s' in th, '로컬 talk.html → talk-mode css/js?v=801s')

        browser.close()
    if httpd: httpd.shutdown()
    print('\n==== SUMMARY v801s (%s) ====' % ('LIVE' if LIVE else 'LOCAL'), flush=True)
    print('PASS' if not fails else 'FAIL(%d)' % len(fails), flush=True)
    for f in fails:
        print(' - ' + f)
    return 0 if not fails else 1


if __name__ == '__main__':
    sys.exit(run())
