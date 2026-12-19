# -*- coding: utf-8 -*-
"""v803fix 검증 — 사장님 실폰 테스트 캡처(2026-12-19 10:23) 3건 + 추가 지시 4건
  ① 사진 말풍선 카드 폭 꽉 차게 중앙 크롭(세로 1:1·가로 4:3) + 톡 하면 원본 크게 보기
  ② /api/vision: 한자 零 · 작은 사물은 색·재질·뚜껑 추측 금지(실서버 응답은 별도 확인)
  ③ '받아쓰는 중' 임시 말풍선 = 오른쪽 «내» 자리(연한 파란 테두리·반투명) · 왼쪽 레키 아바타 말풍선은 레키가 답변·판독 준비할 때만
  ④ 촬영 후 위쪽 카메라 화면(PiP) = 상단 메인 모니터 표준 규격(전체 폭·표준 높이·둥근 모서리)
  ⑤ 홈 5장 입체 포트폴리오(커버플로우): 좌2 CCTV(파랑) · 좌1 레키 TV·숏폼(핑크) · 중앙 레키 AI(스카이블루·파란 레키) · 우1 경로·지도(노랑) · 우2 요금표·서류(파랑)
     터치/스와이프로 어느 카드든 중앙으로 · 가운데 카드 톡 → 위 모니터에서 열림
  ⑥ 홈 높이/규격 = 유튜브 패널과 1:1 동일 표준 프레임 (홈↔유튜브↔CCTV↔카메라 height jump 0)
  ⑦ 필름 형식 높이 전환 물리: 열면 위에서 부드럽게 내려오고, 자동 말림은 위로 말려 들어가며
     내용을 잘라내지 않고 비율 유지 scale 로 전체가 보인다(홈·유튜브·CCTV·카메라·경로·요금표·네이버 공통)
  ⑧ [지우기] 후 예시 칩 3개 삭제 — «채팅방 글을 깨끗이 지웠어요!» 한 줄만
  412×900 · 360×740 · JS 오류 0
  사용: python3 verify_v803fix.py          (로컬 worktree)
        LIVE=1 python3 verify_v803fix.py   (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=803fix&dev=4984)
"""
import os, sys, time, json, re, struct, threading, functools, http.server, socketserver, base64, hashlib, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v803fix'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8820
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=803fix&dev=4984'
_CHL = '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu'
if os.path.isdir(_CHL) and _CHL not in (os.environ.get('LD_LIBRARY_PATH') or ''):
    os.environ['LD_LIBRARY_PATH'] = _CHL + ((':' + os.environ['LD_LIBRARY_PATH']) if os.environ.get('LD_LIBRARY_PATH') else '')

class TS(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

WAV = b'RIFF' + struct.pack('<I', 36) + b'WAVEfmt ' + struct.pack('<IHHIIHH', 16, 1, 1, 8000, 16000, 2, 16) + b'data' + struct.pack('<I', 0)
PNG1 = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=')
VISION_GENERAL = {'ok': True, 'provider': 'openai', 'result': {
    'category': 'general', 'name': '확인 어려움', 'kind': '', 'features': ['작은 크기'], 'care': [], 'notes': '',
    'summary': '작아서 색·세부 확인이 어려워요 — 조금 더 가까이 찍어 주세요.'}}
VISION_ASK = {'ok': True, 'provider': 'openai', 'result': {'answer': '작은 통으로 보입니다. 가까이 찍어 주세요.', 'question': 'x'}}
PIP_CODES = ['OCR.DECODE', 'PART.SCAN', 'DMG.CHECK', 'FEE.SYNC']
# 세로 사진(480×640) — 밴드 사진(트럭) 실제 세로 사진 테스트용
PORTRAIT_IMG = '/workspace/attachments/2026-12-19/BAND_900-렉카연대 정회원밴드_2026-12-19-072531_01-90e72abce25e4becaed1c570e3ac2208.jpg'

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)) if extra not in ('', None) else ''), flush=True)
    if not cond: fails.append(name)

def make_routes(st):
    def h(route):
        url = route.request.url
        if '/api/vision' in url:
            body = {}
            try: body = json.loads(route.request.post_data or '{}')
            except Exception: pass
            st['vision'].append(body)
            if st.get('holdVision') and body.get('mode') != 'ask':
                st.setdefault('heldVision', []).append(route); return
            if body.get('mode') == 'ask':
                route.fulfill(status=200, content_type='application/json', body=json.dumps(VISION_ASK, ensure_ascii=False)); return
            route.fulfill(status=200, content_type='application/json', body=json.dumps(VISION_GENERAL, ensure_ascii=False))
        elif '/api/stt' in url:
            st['stt'].append(url)
            if st.get('holdStt'):
                st.setdefault('heldStt', []).append(route); return
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'text': st.get('sttText', '이게 뭐야')}, ensure_ascii=False))
        elif '/api/tts' in url:
            route.fulfill(status=200, content_type='audio/wav', body=WAV)
        elif '/api/intent' in url:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'intent': 'chat', 'command': ''}))
        elif '/api/mem' in url:
            route.fulfill(status=200, content_type='application/json', body='{"ok":true}')
        elif '/api/geo/where' in url:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'city': '경기', 'gu': '안산시 상록구', 'name': '부곡동'}, ensure_ascii=False))
        elif 'rekka-ai-proxy.mokis6440.workers.dev' in url:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'reply': '네, 알겠습니다.', 'intent': 'chat', 'followups': [], 'items': []}, ensure_ascii=False))
        elif 'rekka-fleet.mokis6440.workers.dev' in url:
            route.fulfill(status=200, content_type='application/json', body='{"ok":true}')
        elif 'www.youtube.com' in url:
            route.fulfill(status=200, content_type='text/html', body='<html>yt</html>')
        elif 'i.ytimg.com' in url:
            route.fulfill(status=200, content_type='image/png', body=PNG1)
        else:
            route.continue_()
    return h

ST_JS = r"""
() => {
  const q = s => document.querySelector(s);
  const qa = s => Array.from(document.querySelectorAll(s));
  const rect = s => { const e = typeof s === 'string' ? q(s) : s; if (!e) return null; const b = e.getBoundingClientRect(); return {x:Math.round(b.x), y:Math.round(b.y), w:Math.round(b.width), h:Math.round(b.height), r:Math.round(b.right), b:Math.round(b.bottom)}; };
  const cs = (s, p) => { const e = typeof s === 'string' ? q(s) : s; return e ? getComputedStyle(e)[p] : null; };
  const root = q('#talkRoot');
  const cam = q('#ctCam');
  const views = q('#appViews');
  const cards = qa('#pfDeck .tr-pf-card').map(b => {
    const r = b.getBoundingClientRect(); const st = getComputedStyle(b);
    const lb = b.querySelector('.tr-pf-lb b');
    return { pf: b.getAttribute('data-pf'), cls: b.className.replace('tr-pf-card','').trim(), z: st.zIndex,
      x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom),
      bg: b.querySelector('.tr-pf-art') ? getComputedStyle(b.querySelector('.tr-pf-art')).backgroundImage.slice(0, 90) : '',
      hasImg: !!b.querySelector('.tr-pf-img'), imgSrc: b.querySelector('.tr-pf-img') ? b.querySelector('.tr-pf-img').getAttribute('src') : '',
      tap: b.querySelector('.tr-pf-tap') ? getComputedStyle(b.querySelector('.tr-pf-tap')).display : null,
      lbOver: lb ? (lb.scrollWidth > lb.clientWidth + 1) : null };
  });
  const act = q('.tr-view.is-on');
  const bubs = qa('#bubbles .tr-msg');
  const lastUser = (() => { const a = qa('#bubbles .tr-msg.user'); if (!a.length) return null; const m = a[a.length - 1]; const bub = m.querySelector('.tr-bub'); return { text: (m.textContent||'').trim().slice(0, 80), cls: m.className, rect: rect(m), bub: rect(bub), bg: getComputedStyle(bub).backgroundImage.slice(0, 80), bgc: getComputedStyle(bub).backgroundColor, border: getComputedStyle(bub).borderStyle + ' ' + getComputedStyle(bub).borderColor, color: getComputedStyle(bub).color }; })();
  const pend = qa('#bubbles .tr-msg.pending');
  const photoB = q('#bubbles .tr-bub-photo');
  const photoImg = photoB ? photoB.querySelector('img.tr-bub-img') : null;
  let photoInfo = null;
  if (photoB && photoImg) {
    const b = photoB.getBoundingClientRect(), i = photoImg.getBoundingClientRect(), row = photoB.closest('.tr-msg').getBoundingClientRect();
    const ic = getComputedStyle(photoImg);
    photoInfo = { bub: rect(photoB), img: rect(photoImg), row: rect(photoB.closest('.tr-msg')), bubblesRect: rect('#bubbles'),
      gapL: Math.round(i.left - b.left), gapR: Math.round(b.right - i.right), portraitCls: photoB.classList.contains('is-portrait'),
      objectFit: ic.objectFit, radius: ic.borderRadius, aspect: ic.aspectRatio, natW: photoImg.naturalWidth, natH: photoImg.naturalHeight,
      caption: (photoB.querySelector(':scope > span') || {}).textContent || '' };
  }
  return {
    view: root.getAttribute('data-view'), mode: root.getAttribute('data-mode'), rootCls: root.className,
    talk: !!window.__talk, camHandle: !!window.__talkCam,
    app: rect('#appPane'), bar: rect('.tr-appbar'), pill: rect('#pillTabs'), pillHidden: q('#pillTabs').hidden, views: rect('#appViews'),
    chat: rect('#chatPane'), home: rect('.tr-home802'), pf: rect('#pfStage'), deck: rect('#pfDeck'), fd: rect('.tr-fdsec'),
    cards, pfActive: q('#pfStage') ? q('#pfStage').getAttribute('data-active') : null,
    dotsOn: qa('#pfDots i').findIndex(d => d.classList.contains('on')),
    film: window.__talkFilm || null,
    filmVarS: root.style.getPropertyValue('--film-s'), filmVarH: root.style.getPropertyValue('--film-h'),
    activeView: act ? rect(act) : null, activeTransform: act ? getComputedStyle(act).transform : null,
    activeH: act ? Math.round(act.getBoundingClientRect().height) : null,
    appTransition: cs('#appPane', 'transitionProperty') + ' ' + cs('#appPane', 'transitionDuration'), appOverflow: cs('#appPane', 'overflow'),
    camHidden: cam ? cam.hidden : null, camMode: cam ? cam.getAttribute('data-mode') : null,
    camFrame: rect('#ctCamFrame'), camDataHud: cam ? cam.getAttribute('data-hud') : null,
    camRadius: cs('#ctCamFrame', 'borderRadius'), camBadge: (q('#ctPipBadgeTx') || {}).textContent,
    pipBtns: rect('.ct-pip-btns'), pipFullVis: !!(q('#ctPipFull') && q('#ctPipFull').offsetWidth), pipCloseVis: !!(q('#ctPipClose') && q('#ctPipClose').offsetWidth),
    pipScanVis: q('#ctPipScan') ? (getComputedStyle(q('#ctPipScan')).opacity > 0.2 && getComputedStyle(q('#ctPipScan')).display !== 'none') : false,
    pipTx: (q('#ctPipScanTx') || {}).textContent, pipTxDisplay: cs('#ctPipScanTx', 'display'), pipBarAnim: cs('.ct-pipscan-bar', 'animationName') + ' ' + cs('.ct-pipscan-bar', 'animationDuration'),
    bubCount: bubs.length, lastUser, pendCount: pend.length,
    pendUser: qa('#bubbles .tr-msg.user.pending').length, pendAi: qa('#bubbles .tr-msg.ai.pending').length,
    pendUserTxt: (q('#bubbles .tr-msg.user.pending') || {}).textContent || '',
    pendAiHasAvatar: !!q('#bubbles .tr-msg.ai.pending .tr-av'),
    photoInfo,
    chipCount: qa('#bubbles .tr-qchip, #bubbles .tr-qchips').length,
    aiTexts: qa('#bubbles .tr-msg.ai .tr-bub').map(b => b.textContent.trim().slice(0, 90)),
    lastAi: (() => { const a = qa('#bubbles .tr-msg.ai .tr-bub'); return a.length ? a[a.length - 1].textContent.trim().slice(0, 120) : ''; })(),
    pv: !!q('#trPhotoView'), pvImg: q('#trPhotoView .tr-photoview-img') ? q('#trPhotoView .tr-photoview-img').getAttribute('src').slice(0, 40) : null
  };
}
"""

def main():
    httpd = None
    if not LIVE:
        httpd = TS(('127.0.0.1', PORT), functools.partial(H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base = LIVE_URL if LIVE else ('http://127.0.0.1:%d/talk.html?v=803fix&dev=4984' % PORT)
    url = base + ('&t=%d' % int(time.time()) if LIVE else '')
    print('URL', url, 'LIVE' if LIVE else 'LOCAL', flush=True)
    portrait_b64 = base64.b64encode(open(PORTRAIT_IMG, 'rb').read()).decode()

    with sync_playwright() as p:
        br = p.chromium.launch(args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                     '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        ctx = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=2, is_mobile=True, has_touch=True,
                             permissions=['camera', 'microphone', 'geolocation'],
                             geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                             user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        st = {'vision': [], 'stt': []}
        ctx.route('https://rekka-ai-proxy.mokis6440.workers.dev/**', make_routes(st))
        ctx.route('https://rekka-fleet.mokis6440.workers.dev/**', make_routes(st))
        ctx.route('https://www.youtube.com/**', make_routes(st))
        ctx.route('https://i.ytimg.com/**', make_routes(st))
        errs = []
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('pageerror:' + str(e)[:300]))
        pg.on('console', lambda m: errs.append('console:' + m.text[:200]) if m.type == 'error' else None)
        pg.goto(url, wait_until='domcontentloaded')
        pg.wait_for_timeout(3200 if LIVE else 2600)
        s = pg.evaluate(ST_JS)
        check('talk.html + v803 카메라 모듈 로드', s['talk'] and s['camHandle'], (s['talk'], s['camHandle']))

        # ── ⑤ 홈 5장 입체 포트폴리오 (커버플로우) ───────────────────────────────
        cards = s['cards']
        check('홈 포트폴리오 5장', len(cards) == 5, [c['pf'] for c in cards])
        by = {c['pf']: c for c in cards}
        check('배치: 좌2 CCTV · 좌1 TV · 중앙 AI · 우1 경로 · 우2 요금표',
              by.get('cctv', {}).get('cls') == 'is-l2' and by.get('tv', {}).get('cls') == 'is-l' and by.get('ai', {}).get('cls') == 'is-c'
              and by.get('route', {}).get('cls') == 'is-r' and by.get('fee', {}).get('cls') == 'is-r2',
              [(c['pf'], c['cls']) for c in cards])
        check('가운데 카드 = 레키 AI (앞으로 쑥 · 가장 큼 · z 5)', by['ai']['z'] == '5' and by['ai']['h'] > by['route']['h'] > by['fee']['h'] and by['ai']['y'] < by['route']['y'] < by['fee']['y'],
              (by['ai']['z'], by['ai']['h'], by['route']['h'], by['fee']['h'], by['ai']['y'], by['route']['y'], by['fee']['y']))
        check('중앙 카드 스카이블루 + 파란 레키(코 엠블럼·1599-4984) 이미지', by['ai']['hasImg'] and 'rekki-avatar-blue-v802s4' in by['ai']['imgSrc'] and '125, 211, 252' in by['ai']['bg'], by['ai']['bg'][:70])
        check('좌우 컬러 감성(파랑 CCTV·핑크 TV·노랑 경로·파랑 요금표)', all(k in by[x]['bg'] for x, k in [('cctv', '37, 99, 235'), ('tv', '190, 24, 93'), ('route', '245, 158, 11'), ('fee', '29, 78, 216')]),
              [by[x]['bg'][:40] for x in ('cctv', 'tv', 'route', 'fee')])
        check('5장 모두 화면 안(가로 잘림 0)', all(c['x'] >= 0 and c['r'] <= 412 for c in cards), [(c['pf'], c['x'], c['r']) for c in cards])
        check('계단식으로 뒤로 갈수록 작아짐(폭: 중앙>±1>±2)', by['ai']['w'] > by['tv']['w'] == by['route']['w'] > by['cctv']['w'] == by['fee']['w'],
              (by['ai']['w'], by['tv']['w'], by['cctv']['w']))
        check('중앙 카드 «터치하면 앞으로» 표시 · 옆 카드 미표시', by['ai']['tap'] != 'none' and by['tv']['tap'] == 'none' and by['cctv']['tap'] == 'none', (by['ai']['tap'], by['tv']['tap']))
        check('홈 5장+폴더가 프레임 안(세로 넘침 0)', s['fd']['b'] <= s['home']['b'] + 1 and s['pf']['b'] <= s['fd']['y'] + 1, (s['home'], s['pf'], s['fd']))
        check('도트 5개 · 3번째(레키 AI) 활성', s['dotsOn'] == 2, s['dotsOn'])

        # ── ⑥ 홈 = 유튜브와 1:1 동일 표준 프레임 ────────────────────────────────
        home_views = s['views']
        check('홈 탭 줄은 숨김 상태지만 자리를 비워 둠(표준 프레임)', s['pillHidden'] is True and s['pill']['h'] > 0, (s['pillHidden'], s['pill']))
        pg.screenshot(path=SHOTS + '/01_홈_5장입체포트폴리오_412x900.png')
        pg.evaluate("() => window.__talk.openView('youtube')"); pg.wait_for_timeout(800)
        y = pg.evaluate(ST_JS)
        check('홈 ↔ 유튜브: 상단 뷰 프레임 높이·위치 1:1 동일(height jump 0)',
              y['views']['h'] == home_views['h'] and y['views']['y'] == home_views['y'] and y['app']['h'] == s['app']['h'],
              (home_views, y['views'], s['app'], y['app']))
        pg.evaluate("() => window.__talk.openView('cctv')"); pg.wait_for_timeout(600)
        c = pg.evaluate(ST_JS)
        check('유튜브 ↔ 도로 CCTV: 프레임 높이·위치 동일', c['views']['h'] == y['views']['h'] and c['views']['y'] == y['views']['y'], (c['views'], y['views']))
        pg.evaluate("() => window.__talk.openView('route')"); pg.wait_for_timeout(500)
        r = pg.evaluate(ST_JS)
        pg.evaluate("() => window.__talk.openView('fee')"); pg.wait_for_timeout(500)
        f = pg.evaluate(ST_JS)
        pg.evaluate("() => window.__talk.openView('naver')"); pg.wait_for_timeout(500)
        nv = pg.evaluate(ST_JS)
        check('경로·요금표·네이버도 같은 프레임', all(x['views']['h'] == home_views['h'] and x['views']['y'] == home_views['y'] for x in (r, f, nv)), [r['views'], f['views'], nv['views']])
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(600)
        s2 = pg.evaluate(ST_JS)
        check('다시 홈: 프레임 그대로', s2['views']['h'] == home_views['h'], s2['views'])

        # ── ⑤ 커버플로우 인터랙션: 옆 카드 톡 → 중앙으로, 가운데 톡 → 열림 ──────────
        pg.click('#pfDeck .tr-pf-card[data-pf="tv"]'); pg.wait_for_timeout(700)
        s = pg.evaluate(ST_JS)
        check('옆 카드(TV) 톡 → 가운데로 이동(아직 안 열림)', s['view'] == 'home' and s['cards'][1]['cls'] == 'is-c' and s['dotsOn'] == 1 and s['pfActive'] == 'tv',
              (s['view'], s['cards'][1]['cls'], s['dotsOn'], s['pfActive']))
        pg.screenshot(path=SHOTS + '/07_커버플로우_TV중앙이동_412x900.png')
        pg.click('#pfDeck .tr-pf-card[data-pf="tv"]'); pg.wait_for_timeout(900)
        s = pg.evaluate(ST_JS)
        check('가운데 카드 톡 → 위 모니터에서 열림(유튜브)', s['view'] == 'youtube', s['view'])
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(500)
        # 스와이프(왼쪽으로 밀면 다음 카드가 중앙으로)
        pg.evaluate("""() => { const d = document.getElementById('pfDeck');
            const mk = (t, x) => new PointerEvent(t, {bubbles:true, cancelable:true, clientX:x, clientY:200, pointerId:1, pointerType:'touch', isPrimary:true});
            d.dispatchEvent(mk('pointerdown', 300)); d.dispatchEvent(mk('pointermove', 170)); window.dispatchEvent(mk('pointerup', 170)); }""")
        pg.wait_for_timeout(700)
        s = pg.evaluate(ST_JS)
        check('좌우 스와이프 → 다음 카드가 중앙으로(레키 AI)', s['pfActive'] == 'ai' and s['cards'][2]['cls'] == 'is-c' and s['view'] == 'home', (s['pfActive'], s['cards'][2]['cls'], s['view']))
        # 가운데(경로·지도) 카드 톡 → 경로 지도 열림 확인
        pg.evaluate("() => window.__talk.setPfIdx(3)"); pg.wait_for_timeout(500)
        pg.click('#pfDeck .tr-pf-card[data-pf="route"]'); pg.wait_for_timeout(700)
        s = pg.evaluate(ST_JS)
        check('가운데 «경로·지도» 톡 → 경로 지도 열림', s['view'] == 'route', s['view'])
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(400)
        pg.evaluate("() => window.__talk.setPfIdx(2)"); pg.wait_for_timeout(500)

        # ── ⑦ 필름 형식 높이 전환: 펼침 → 자동 말림(축소해도 전체 보임) ────────────
        check('앱 프레임 필름 전환 transition + overflow hidden', 'height' in (s['appTransition'] or '') and '0.46s' in (s['appTransition'] or '') and s['appOverflow'] == 'hidden', (s['appTransition'], s['appOverflow']))
        pg.evaluate("() => { window.__talk.state.viewHold = 0; window.__talk.state.thinking = true; window.__talk.updateAuto(); }")
        pg.wait_for_timeout(120)
        mid = pg.evaluate("() => new Promise(res => requestAnimationFrame(() => requestAnimationFrame(() => res((" + ST_JS.strip() + ")()))))")
        pg.wait_for_timeout(700)
        col = pg.evaluate(ST_JS)
        check('자동 말림 → film-shrink 클래스 + --film-s/--film-h', ('tr-film-shrink' in col['rootCls']) and col['filmVarS'] and col['filmVarH'] and col['film']['shrink'] is True,
              (col['rootCls'], col['filmVarS'], col['filmVarH'], col['film']))
        check('축소해도 잘림 없음: 뷰 높이 = 프레임 높이(scale 로 줄어듦 · layout 높이는 표준 400px)',
              col['activeH'] == col['views']['h'] and abs(col['activeView']['b'] - col['views']['b']) <= 1 and col['filmVarH'] == '400px',
              (col['activeView'], col['views'], col['filmVarH']))
        sc = float(re.match(r'matrix\(([\d.]+)', col['activeTransform'] or 'matrix(1').group(1)) if col['activeTransform'] else 1
        check('비율 유지 축소(scale ≈ 현재높이/표준높이) · 가로 중앙', 0.3 < sc < 0.55 and abs((col['activeView']['x'] + col['activeView']['w'] / 2) - 206) <= 1.5,
              (sc, col['activeView'], col['film']))
        check('말려 들어가는 중간에도 뷰가 프레임을 넘지 않음', mid['activeView']['b'] <= mid['views']['b'] + 2, (mid['activeView'], mid['views']))
        pg.screenshot(path=SHOTS + '/05_자동말림_필름축소_잘림없음_412x900.png')
        # 유튜브도 같은 필름 물리
        pg.evaluate("() => { window.__talk.state.thinking = false; window.__talk.updateAuto(); }"); pg.wait_for_timeout(700)
        pg.evaluate("() => window.__talk.openView('youtube')"); pg.wait_for_timeout(600)
        pg.evaluate("() => { window.__talk.state.viewHold = 0; window.__talk.state.thinking = true; window.__talk.updateAuto(); }"); pg.wait_for_timeout(800)
        ycol = pg.evaluate(ST_JS)
        check('유튜브도 같은 필름 축소(잘림 없음)', ('tr-film-shrink' in ycol['rootCls']) and ycol['activeH'] == ycol['views']['h'] and abs(ycol['film']['s'] - col['film']['s']) < 0.03,
              (ycol['film'], col['film'], ycol['activeH'], ycol['views']['h']))
        pg.evaluate("() => { window.__talk.state.thinking = false; window.__talk.openView('home'); window.__talk.updateAuto(); }"); pg.wait_for_timeout(800)
        ex = pg.evaluate(ST_JS)
        check('다시 펼침 → film-shrink 해제 · 뷰 400px 복귀', ('tr-film-shrink' not in ex['rootCls']) and ex['activeH'] == 400 and ex['film']['shrink'] is False, (ex['rootCls'], ex['activeH'], ex['film']))

        # ── ④ 촬영 후 카메라 PiP = 상단 메인 모니터 표준 규격 ─────────────────────
        pg.click('#photoBtn'); pg.wait_for_timeout(1100)
        full = pg.evaluate(ST_JS)
        check('만능 카메라 열림(full) 412×900', full['camHidden'] is False and full['camMode'] == 'full' and full['camFrame']['w'] == 412 and full['camFrame']['h'] == 900, (full['camMode'], full['camFrame']))
        # 세로 사진(480×640)을 앨범 입력으로 넣어 촬영 흐름 그대로 (판독은 잠시 보류 → 분석 중 상태)
        st['holdVision'] = True
        pg.set_input_files('#ctCamFile', PORTRAIT_IMG); pg.wait_for_timeout(1500)
        pip = pg.evaluate(ST_JS)
        check('촬영 후 PiP = 상단 메인 모니터 규격(전체 폭·표준 높이)', pip['camMode'] == 'pip' and pip['camFrame']['w'] == pip['views']['w'] == 412
              and abs(pip['camFrame']['x'] - pip['views']['x']) <= 1 and abs(pip['camFrame']['y'] - pip['views']['y']) <= 2 and abs(pip['camFrame']['h'] - pip['views']['h']) <= 2,
              (pip['camFrame'], pip['views']))
        check('PiP 둥근 모서리(16px) · [⤢][×] 버튼 프레임 안', pip['camRadius'] == '16px' and pip['pipFullVis'] and pip['pipCloseVis'] and pip['pipBtns']['r'] <= pip['camFrame']['r'] and pip['pipBtns']['y'] >= pip['camFrame']['y'], (pip['camRadius'], pip['pipBtns'], pip['camFrame']))
        check('PiP 분석 중… 배지 + OCR.DECODE 레이더 스캔 HUD 유지', '분석 중' in (pip['camBadge'] or '') and pip['camDataHud'] == 'scan' and pip['pipScanVis'] and pip['pipTx'] in PIP_CODES and 'ctPipScan' in (pip['pipBarAnim'] or ''),
              (pip['camBadge'], pip['camDataHud'], pip['pipScanVis'], pip['pipTx'], pip['pipBarAnim']))
        pg.screenshot(path=SHOTS + '/04_상단규격카메라_분석중_세로사진말풍선_412x900.png')

        # ── ① 사진 말풍선: 카드 폭 꽉 차게 중앙 크롭(세로 1:1) ───────────────────
        pi = pip['photoInfo']
        check('사진 말풍선(.tr-bub-photo) + 세로 사진 판정', pi is not None and pi['portraitCls'] is True, pi and (pi['portraitCls'], pi['natW'], pi['natH']))
        if pi:
            check('사진이 말풍선 폭에 꽉 참(좌우 여백 동일·중앙 정렬)', abs(pi['gapL'] - pi['gapR']) <= 1.5 and pi['img']['w'] >= pi['bub']['w'] - 14, (pi['gapL'], pi['gapR'], pi['img'], pi['bub']))
            check('세로 사진 = 1:1 정사각형 크롭(object-fit cover · 둥근 모서리)', abs(pi['img']['w'] - pi['img']['h']) <= 2 and pi['objectFit'] == 'cover' and pi['radius'] == '13px', (pi['img'], pi['objectFit'], pi['radius']))
            check('사진 말풍선 오른쪽(내 말풍선) 정렬 · 폭 78%', pi['row']['r'] >= pi['bubblesRect']['r'] - 14 and 0.72 <= pi['bub']['w'] / pi['bubblesRect']['w'] <= 0.82, (pi['row'], pi['bubblesRect'], pi['bub']['w']))
            check('말풍선 캡션 «사진을 찍었어요 — 레키 자동 판독»', '사진을 찍었어요' in (pi['caption'] or ''), pi['caption'][:40])
        # 톡 → 원본 크게 보기
        pg.click('#bubbles .tr-bub-photo img.tr-bub-img'); pg.wait_for_timeout(350)
        pv = pg.evaluate(ST_JS)
        check('사진 톡 → 원본 크게 보기 오버레이(#trPhotoView)', pv['pv'] is True and str(pv['pvImg']).startswith('data:image'), pv['pvImg'])
        pg.screenshot(path=SHOTS + '/08_사진크게보기_오버레이_412x900.png')
        pg.click('#trPhotoView'); pg.wait_for_timeout(250)
        pv2 = pg.evaluate(ST_JS)
        check('크게 보기 화면 톡 → 닫힘', pv2['pv'] is False, pv2['pv'])

        # ── ② 판독 응답 (모의) → 결과 말풍선 & 사진 말풍선 스크린샷 ─────────────────
        st['holdVision'] = False
        for rr in st.get('heldVision', []):
            try: rr.fulfill(status=200, content_type='application/json', body=json.dumps(VISION_GENERAL, ensure_ascii=False))
            except Exception as ex: print('  ..held fulfill', ex)
        st['heldVision'] = []
        pg.wait_for_timeout(1200)
        res = pg.evaluate(ST_JS)
        check('판독 결과 말풍선: 작아서 세부 확인 어려움 안내', '작아서 색·세부 확인이 어려워요' in (res['lastAi'] or '') and '한자' not in (res['lastAi'] or ''), res['lastAi'][:90])
        check('판독 후에도 PiP 프레임 = 상단 표준 규격 유지', res['camFrame']['w'] == res['views']['w'] and abs(res['camFrame']['h'] - res['views']['h']) <= 2, (res['camFrame'], res['views']))
        # 자동 말림(필름 축소) 상태 = 톡방이 넓어 세로 사진 말풍선 전체가 한눈에 보인다 (② 캡처)
        pg.evaluate("() => { window.__talk.state.viewHold = 0; window.__talk.state.thinking = true; window.__talk.updateAuto(); }"); pg.wait_for_timeout(850)
        pg.evaluate("() => { const b = document.getElementById('bubbles'); const m = document.querySelector('#bubbles .tr-msg.user .tr-bub-photo'); if (m) { const mm = m.closest('.tr-msg'); b.scrollTop = Math.max(0, b.scrollTop + (mm.getBoundingClientRect().top - b.getBoundingClientRect().top) - 8); } }"); pg.wait_for_timeout(200)
        c2 = pg.evaluate(ST_JS)
        pi2 = c2['photoInfo']
        check('자동 말림 상태: 세로 사진 말풍선 전체가 톡방 안에 잘림 없이 보임(1:1 중앙 크롭)', pi2 is not None and pi2['img']['y'] >= pi2['bubblesRect']['y'] - 1 and pi2['bub']['b'] <= pi2['bubblesRect']['b'] + 1,
              (pi2 and (pi2['img'], pi2['bub'], pi2['bubblesRect'])))
        pg.screenshot(path=SHOTS + '/02_세로사진_말풍선_중앙꽉참_412x900.png')
        pg.evaluate("() => { window.__talk.state.thinking = false; window.__talk.updateAuto(); }"); pg.wait_for_timeout(800)
        # 카메라 닫고(채팅만 남은 상태) 받아쓰기·말풍선 분리 검증
        pg.click('#ctPipClose'); pg.wait_for_timeout(500)

        # ── ③ '받아쓰는 중' 오른쪽 내 말풍선 ─────────────────────────────────────
        st['holdStt'] = True
        pg.evaluate("() => window.__talk.startRec()"); pg.wait_for_timeout(900)
        pg.evaluate("() => window.__talk.stopRec()"); pg.wait_for_timeout(1400)
        typ = pg.evaluate(ST_JS)
        check('/api/stt 요청 중 «받아쓰는 중» 임시 말풍선이 오른쪽 내 자리', typ['pendUser'] == 1 and '받아쓰는 중' in (typ['pendUserTxt'] or '') and typ['pendAi'] == 0,
              (typ['pendUser'], typ['pendAi'], (typ['pendUserTxt'] or '')[:30]))
        lu = typ['lastUser']
        check('임시 말풍선 = 오른쪽 정렬 · 연한 파란 테두리(점선) · 반투명(그라데이션 아님)', lu and lu['rect']['r'] >= typ['chat']['r'] - 16 and 'dashed' in (lu['border'] or '') and 'gradient' not in (lu['bg'] or ''),
              lu and (lu['rect'], lu['border'], lu['bg'][:40], lu['bgc']))
        check('왼쪽 레키 아바타 말풍선은 안 뜸', typ['pendAi'] == 0, typ['pendAi'])
        pg.screenshot(path=SHOTS + '/03_받아쓰는중_오른쪽내말풍선_412x900.png')
        # 받아쓰기 완료 → 확정 텍스트로 치환 + 레키 생각 중 말풍선(왼쪽 아바타) 분리
        pg.evaluate("() => { window.__sawAiPending = false; try { new MutationObserver(() => { if (document.querySelector('#bubbles .tr-msg.ai.pending')) window.__sawAiPending = true; }).observe(document.getElementById('bubbles'), {childList:true, subtree:true}); } catch(e){} }")
        for rr in st.get('heldStt', []):
            try: rr.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'text': '이게 뭐야'}, ensure_ascii=False))
            except Exception as ex: print('  ..stt fulfill', ex)
        st['heldStt'] = []
        pg.wait_for_timeout(500)
        mid2 = pg.evaluate(ST_JS)
        saw_ai = pg.evaluate("() => !!window.__sawAiPending")
        check('받아쓰기 완료 → 임시 말풍선 사라지고 내 확정 텍스트 말풍선', mid2['pendUser'] == 0 and mid2['lastUser'] and '이게 뭐야' in (mid2['lastUser']['text'] or ''), (mid2['pendUser'], mid2['lastUser'] and mid2['lastUser']['text']))
        check('레키가 답변 준비할 때만 왼쪽 아바타 말풍선(생각 중) 뜸', saw_ai is True, saw_ai)
        pg.wait_for_timeout(1800)
        fin = pg.evaluate(ST_JS)
        check('답변 도착 → «네, 알겠습니다.» 말풍선', '네, 알겠습니다.' in ' '.join(fin['aiTexts']), fin['aiTexts'][-1:])
        st['holdStt'] = False

        # ── ④+③ 한 화면 컷: 상단 규격 카메라 + 톡방·세로 사진 말풍선 + 오른쪽 받아쓰는 중 ──
        st['holdVision'] = True
        pg.click('#photoBtn'); pg.wait_for_timeout(1000)
        pg.set_input_files('#ctCamFile', PORTRAIT_IMG); pg.wait_for_timeout(1500)
        st['holdStt'] = True
        pg.evaluate("() => { window.__talk.transcribe(new Blob([new Uint8Array(2000)], {type:'audio/webm'})); }"); pg.wait_for_timeout(1400)
        combo = pg.evaluate(ST_JS)
        check('한 화면 컷 상태: 상단 규격 카메라 + 세로 사진 말풍선 + 오른쪽 받아쓰는 중',
              combo['camMode'] == 'pip' and abs(combo['camFrame']['h'] - combo['views']['h']) <= 2 and abs(combo['camFrame']['w'] - combo['views']['w']) <= 2 and combo['camFrame']['y'] == combo['views']['y']
              and combo['photoInfo'] is not None and combo['pendUser'] == 1 and '받아쓰는 중' in (combo['pendUserTxt'] or ''),
              (combo['camMode'], combo['camFrame'], combo['views'], combo['pendUser'], combo['pendAi'], (combo['pendUserTxt'] or '')[:20]))
        pg.screenshot(path=SHOTS + '/06_한화면_상단규격카메라_세로사진말풍선_오른쪽받아쓰는중_412x900.png')

        # ── ④b 카메라 PiP 도 자동 말림 필름 축소(잘림 없음) ────────────────────
        pg.evaluate("() => { window.__talk.state.viewHold = 0; window.__talk.state.thinking = true; window.__talk.updateAuto(); }")
        pg.wait_for_timeout(800)
        pc = pg.evaluate(ST_JS)
        check('카메라 PiP 도 필름 축소(다른 뷰와 같은 배율·잘림 없음)', ('tr-film-shrink' in pc['rootCls']) and pc['camFrame']['w'] < pc['views']['w'] and abs(pc['camFrame']['h'] - pc['views']['h']) <= 2
              and abs((pc['camFrame']['x'] + pc['camFrame']['w'] / 2) - 206) <= 1.5, (pc['camFrame'], pc['views'], pc['film']))
        pg.screenshot(path=SHOTS + '/09_카메라_자동말림_필름축소_412x900.png')
        pg.evaluate("() => { window.__talk.state.thinking = false; window.__talk.updateAuto(); }"); pg.wait_for_timeout(500)
        # 정리: 카메라 닫고 보류 응답 풀기
        pg.click('#ctPipClose'); pg.wait_for_timeout(300)
        for rr in st.get('heldStt', []):
            try: rr.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'text': '작은 통이야?'}, ensure_ascii=False))
            except Exception: pass
        st['heldStt'] = []; st['holdStt'] = False
        for rr in st.get('heldVision', []):
            try: rr.fulfill(status=200, content_type='application/json', body=json.dumps(VISION_GENERAL, ensure_ascii=False))
            except Exception: pass
        st['heldVision'] = []; st['holdVision'] = False
        pg.wait_for_timeout(900)

        # ── ⑧ [지우기] 후 예시 칩 3개 삭제 — 안내 한 줄만 ──────────────────────
        pg.click('#clearChatBtn'); pg.wait_for_timeout(600)
        cc = pg.evaluate(ST_JS)
        check('지우기 → «채팅방 글을 깨끗이 지웠어요!» 한 줄만 · 예시 칩 0개', cc['chipCount'] == 0 and len(cc['aiTexts']) == 1 and '채팅방 글을 깨끗이 지웠어요!' in cc['aiTexts'][0],
              (cc['chipCount'], cc['aiTexts']))
        pg.screenshot(path=SHOTS + '/10_지우기_예시칩0_한줄만_412x900.png')
        undo = pg.evaluate("() => { try { var j = JSON.parse(localStorage.getItem('rk_talk_undo_v1') || 'null'); return j ? j.items.length : 0; } catch(e) { return -1; } }")
        check('[지우기] 직전 대화를 localStorage 에 백업(최대 50개)', 1 <= undo <= 50, undo)

        # ── 채팅 복구(되돌리기) — «지난 대화 보여줘» 등 ────────────────────────
        mrest = pg.evaluate("() => ['이전 채팅 내용 보여줘','지난 대화 보여줘','방금 지운 거 살려줘','대화 복구해 줘','채팅 되돌려 줘','채팅 지워줘','다 지워'].map(t => [t, !!window.__talk.matchChatRestoreCmd(t)])")
        check('복구 명령 5종 인식 · 지우기 명령은 복구로 오인 안 함',
              all(v for t, v in mrest[:5]) and all(not v for t, v in mrest[5:]), mrest)
        before_hist = pg.evaluate("() => window.__talk.state.history.length")
        pg.evaluate("() => window.__talk.handleUserText('지난 대화 보여줘')"); pg.wait_for_timeout(700)
        rs = pg.evaluate(ST_JS)
        check('«지난 대화 보여줘» → 직전 대화 그대로 복원(순서 유지 · 안내 한 줄 사라짐)',
              rs['bubCount'] == undo and '채팅방 글을 깨끗이 지웠어요!' not in ' '.join(rs['aiTexts']) and len(rs['aiTexts']) >= 1,
              (rs['bubCount'], undo, rs['aiTexts'][-2:]))
        check('복원된 말풍선에 예전 대화 포함(네, 알겠습니다. 등) · state.history 재구성 · 칩 0개',
              '네, 알겠습니다.' in ' '.join(rs['aiTexts']) and rs['chipCount'] == 0 and before_hist == 0, (rs['aiTexts'][-3:], rs['chipCount'], before_hist))
        rs_photo = pg.evaluate("() => !!document.querySelector('#bubbles .tr-bub-photo .tr-bub-img')")
        check('복원된 말풍선에 세로 사진 말풍선도 그대로', rs_photo is True, rs_photo)
        pg.screenshot(path=SHOTS + '/12_지우기_복구_지난대화복원_412x900.png')
        # 백업 없을 때
        pg.evaluate("() => window.__talk.handleUserText('이전 채팅 내용 보여줘')"); pg.wait_for_timeout(550)
        n0 = pg.evaluate(ST_JS)
        check('복구할 백업이 없으면 «복구할 이전 대화가 아직 없어요.»', '복구할 이전 대화가 아직 없어요.' in (n0['lastAi'] or ''), n0['lastAi'][:60])
        # [지우기] 버튼으로 다시 지운 뒤 «방금 지운 거 살려줘»
        pg.click('#clearChatBtn'); pg.wait_for_timeout(400)
        undo2 = pg.evaluate("() => { try { var j = JSON.parse(localStorage.getItem('rk_talk_undo_v1') || 'null'); return j ? j.items.length : 0; } catch(e) { return -1; } }")
        pg.evaluate("() => window.__talk.handleUserText('방금 지운 거 살려줘')"); pg.wait_for_timeout(700)
        rs2 = pg.evaluate(ST_JS)
        check('[지우기] 버튼 뒤 «방금 지운 거 살려줘» → 복원', undo2 >= 2 and rs2['bubCount'] == undo2 and '채팅방 글을 깨끗이 지웠어요!' not in ' '.join(rs2['aiTexts']), (undo2, rs2['bubCount'], rs2['aiTexts'][-1:]))

        # ── 채팅 글씨 크기: 기본 15.5px · 명령 직결(±0.15 · 최대 1.8배) ───────────
        fs0 = pg.evaluate("() => { const b = document.querySelector('#bubbles .tr-bub'); return b ? parseFloat(getComputedStyle(b).fontSize) : 0; }")
        check('기본 말풍선 글씨 15px 이상(15.5px)', 15.0 <= fs0 <= 16.5, fs0)
        fc = pg.evaluate("() => ['글씨 크게','글자 키워 줘','더 크게','글씨 작게','글자 줄여 줘','글씨 원래대로','글씨 기본 크기','화면 크게','볼륨 크게'].map(t => { const c = window.__talk.matchChatFontCmd(t); return [t, c ? c.action : null]; })")
        check('글씨 크기 명령 직결(크게/키워/더 크게 · 작게/줄여 · 원래대로/기본 크기) · 화면·볼륨은 양보',
              fc[0][1] == 'big' and fc[1][1] == 'big' and fc[2][1] == 'big' and fc[3][1] == 'small' and fc[4][1] == 'small' and fc[5][1] == 'reset' and fc[6][1] == 'reset' and fc[7][1] is None and fc[8][1] is None, fc)
        pg.evaluate("() => window.__talk.handleUserText('글씨 크게')"); pg.wait_for_timeout(550)
        f1 = pg.evaluate(ST_JS)
        fs1 = pg.evaluate("() => parseFloat(getComputedStyle(document.querySelector('#bubbles .tr-bub')).fontSize)")
        check('«글씨 크게» → +0.15(115%) · 안내 «글씨를 키웠어요 (115%)» · 실제 글씨 커짐',
              '글씨를 키웠어요 (115%)' in (f1['lastAi'] or '') and fs1 > fs0 + 2, (f1['lastAi'][:70], fs0, fs1))
        for _ in range(6):
            pg.evaluate("() => window.__talk.handleUserText('더 크게')"); pg.wait_for_timeout(400)
        f2 = pg.evaluate(ST_JS)
        sc = pg.evaluate("() => window.__talk.state.chatScale")
        check('최대 1.8배 상한(1.5배 → 1.8배 확장)', abs(sc - 1.8) < 0.001 and '가장 크게' in (f2['lastAi'] or '') and '180%' in (f2['lastAi'] or ''), (sc, f2['lastAi'][:60]))
        pg.screenshot(path=SHOTS + '/13_글씨최대180_412x900.png')
        pg.evaluate("() => window.__talk.handleUserText('글씨 기본 크기')"); pg.wait_for_timeout(500)
        sc2 = pg.evaluate("() => window.__talk.state.chatScale")
        check('«글씨 기본 크기» → 1.0배(100%) 복원', abs(sc2 - 1.0) < 0.001, sc2)
        pg.evaluate("() => window.__talk.handleUserText('글자 줄여 줘')"); pg.wait_for_timeout(500)
        sc3 = pg.evaluate("() => window.__talk.state.chatScale")
        f3 = pg.evaluate(ST_JS)
        check('«글자 줄여 줘» → 0.85(85%) 축소', abs(sc3 - 0.85) < 0.001 and '글씨를 줄였어요 (85%)' in (f3['lastAi'] or ''), (sc3, f3['lastAi'][:60]))
        for _ in range(3):
            pg.evaluate("() => window.__talk.handleUserText('글씨 작게')"); pg.wait_for_timeout(400)
        sc4 = pg.evaluate("() => window.__talk.state.chatScale")
        check('최소 0.8배 하한 유지', abs(sc4 - 0.8) < 0.001, sc4)
        pg.evaluate("() => window.__talk.handleUserText('글씨 원래대로')"); pg.wait_for_timeout(500)

        # ── 360×740 좁은 폰 ────────────────────────────────────────────────
        ctx2 = br.new_context(viewport={'width': 360, 'height': 740}, device_scale_factor=2, is_mobile=True, has_touch=True,
                              permissions=['camera', 'microphone', 'geolocation'],
                              user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        st2 = {'vision': [], 'stt': []}
        ctx2.route('https://rekka-ai-proxy.mokis6440.workers.dev/**', make_routes(st2))
        ctx2.route('https://rekka-fleet.mokis6440.workers.dev/**', make_routes(st2))
        ctx2.route('https://www.youtube.com/**', make_routes(st2))
        ctx2.route('https://i.ytimg.com/**', make_routes(st2))
        errs2 = []
        pg2 = ctx2.new_page()
        pg2.on('pageerror', lambda e: errs2.append('pageerror:' + str(e)[:300]))
        pg2.on('console', lambda m: errs2.append('console:' + m.text[:200]) if m.type == 'error' else None)
        pg2.goto(url, wait_until='domcontentloaded'); pg2.wait_for_timeout(3000 if LIVE else 2400)
        s3 = pg2.evaluate(ST_JS)
        c3 = s3['cards']
        check('360×740: 5장 모두 화면 안 · 계단식 유지', len(c3) == 5 and all(x['x'] >= 0 and x['r'] <= 360 for x in c3) and c3[2]['cls'] == 'is-c', [(x['pf'], x['x'], x['r']) for x in c3])
        check('360×740: 포트폴리오+폴더 세로 잘림 없음', s3['fd']['b'] <= s3['home']['b'] + 1 and s3['pf']['b'] <= s3['fd']['y'] + 1, (s3['home'], s3['pf'], s3['fd']))
        check('360×740: 카드 글자 넘침 0 (가운데 카드)', all((x['lbOver'] is False) for x in c3 if x['cls'] == 'is-c'), [(x['pf'], x['lbOver']) for x in c3])
        pg2.screenshot(path=SHOTS + '/11_홈_5장입체_360x740.png')
        pg2.close(); ctx2.close()

        check('JS 오류 0 (412×900)', len(errs) == 0, errs[:5])
        check('JS 오류 0 (360×740)', len(errs2) == 0, errs2[:5])
        pg.close(); ctx.close(); br.close()
    if httpd: httpd.shutdown()

    # ── LIVE 파일 일치·버전 확인 ────────────────────────────────────────────
    if LIVE:
        base_live = 'https://rekka24h.kr/rekka-24h/'
        def get(u):
            rq = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'})
            with urllib.request.urlopen(rq, timeout=30) as r:
                return r.status, r.read()
        files = ['talk.html', 'assets/talk-mode.css', 'assets/talk-mode.js', 'assets/rk-talk-cam-v803.css', 'assets/rk-talk-cam-v803.js', 'sw.js']
        for fn in files:
            try:
                q = '?v=803fix' if fn != 'sw.js' else '?t=%d' % int(time.time())
                code, data = get(base_live + fn + q)
                local = open(os.path.join(ROOT, fn), 'rb').read()
                if fn.endswith('.html'):
                    # Cloudflare 가 자동 주입하는 Web Analytics 비컨 스크립트는 우리 파일이 아니므로 떼고 비교
                    data = re.sub(rb'<script[^>]*static\.cloudflareinsights\.com[^>]*>\s*</script>\s*', b'', data)
                check('실서버 = 로컬 동일: ' + fn, code == 200 and hashlib.sha256(data).hexdigest() == hashlib.sha256(local).hexdigest(), (code, len(data), len(local)))
            except Exception as ex:
                check('실서버 = 로컬 동일: ' + fn, False, str(ex)[:120])
        try:
            code, sw = get(base_live + 'sw.js?t=%d' % int(time.time()))
            swt = sw.decode('utf-8', 'ignore')
            check('실서버 sw.js CACHE = rekka-24h-v803fix + CORE ?v=803fix', "var CACHE = 'rekka-24h-v803fix'" in swt and "'./talk.html?v=803fix'" in swt and './assets/rk-talk-cam-v803.js?v=803fix' in swt)
        except Exception as ex:
            check('실서버 sw.js CACHE = rekka-24h-v803fix', False, str(ex)[:120])

    print('\nFAILS:', fails, flush=True)
    sys.exit(1 if fails else 0)

if __name__ == '__main__':
    main()
