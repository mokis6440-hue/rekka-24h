# -*- coding: utf-8 -*-
"""v803hud 검증 — 🤖 talk.html 만능 카메라 레이더 스캔 · 영문 HUD 분석 효과
   ① 촬영 중(전체 카메라): 4모서리 스캔 타겟 브래킷 ┌ ┐ └ ┘ · 중앙 십자 초점 · 위→아래
      반투명 레이더 스캔 라인 1줄 · 좌상단/우하단 모노스페이스 영문 텔레메트리(8.5~10px·55~70%)
      · 1.2~1.8초마다 숫자 변동 · 닫힘/작게보기 즉시 타이머 정지
   ② 촬영 직후(PiP 분석 중): 빠른 레이더 스캔 바 + OCR.DECODE·PART.SCAN·DMG.CHECK·FEE.SYNC
      → 판독 완료 시 OK · MATCHED 짧게 전환 후 잔잔히 유지(settle)
   412×900 모바일 · JS 오류 0
   사용: python3 verify_v803hud.py          (로컬 worktree)
        LIVE=1 python3 verify_v803hud.py   (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=803hud&dev=4984)
"""
import os, sys, time, json, re, struct, threading, functools, http.server, socketserver, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v803hud'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8804
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=803hud&dev=4984'
_CHL = '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu'
if os.path.isdir(_CHL) and _CHL not in (os.environ.get('LD_LIBRARY_PATH') or ''):
    os.environ['LD_LIBRARY_PATH'] = _CHL + ((':' + os.environ['LD_LIBRARY_PATH']) if os.environ.get('LD_LIBRARY_PATH') else '')

class TS(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def wav_bytes(ms=80):
    sr = 8000; n = int(sr * ms / 1000); data = b'\x00\x00' * n
    return b'RIFF' + struct.pack('<I', 36 + len(data)) + b'WAVEfmt ' + struct.pack('<IHHIIHH', 16, 1, 1, sr, sr * 2, 2, 16) + b'data' + struct.pack('<I', len(data)) + data
WAV = wav_bytes()
PNG1 = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=')

VISION_VEH = {'ok': True, 'provider': 'openai', 'result': {
    'category': 'vehicle', 'carType': '5톤 카고(윙바디)', 'tier': 2, 'cranes': 1, 'undercar': True,
    'undercarDetail': '에어공급(에어호스 연결)', 'airSupply': True, 'towDirection': 'rear', 'handleFix': True,
    'towedVehicle': '5톤 화물차', 'plateNumber': '82가0293', 'workType': '견인', 'workDetail': '후방 견인',
    'summary': '5톤 화물차 후방 견인 · 하체작업(에어공급) 1건 필요'}}
VISION_ASK = {'ok': True, 'provider': 'openai', 'result': {'answer': '5톤 카고로 보입니다. 번호판은 82가0293이에요.', 'question': 'x'}}
PIP_CODES = ['OCR.DECODE', 'PART.SCAN', 'DMG.CHECK', 'FEE.SYNC']

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)) if extra not in ('', None) else ''), flush=True)
    if not cond: fails.append(name)

def routes(ctx, st):
    def h(route):
        url = route.request.url
        if '/api/vision' in url:
            body = {}
            try: body = json.loads(route.request.post_data or '{}')
            except Exception: pass
            st['vision'].append(body)
            if body.get('mode') != 'ask' and st.get('holdVision'):
                st.setdefault('held', []).append(route); return
            route.fulfill(status=200, content_type='application/json',
                          body=json.dumps(VISION_ASK if body.get('mode') == 'ask' else VISION_VEH, ensure_ascii=False))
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
    ctx.route('https://rekka-ai-proxy.mokis6440.workers.dev/**', h)
    ctx.route('https://rekka-fleet.mokis6440.workers.dev/**', h)
    ctx.route('https://www.youtube.com/**', h)
    ctx.route('https://i.ytimg.com/**', h)

ST_JS = r"""
() => {
  const $ = s => document.querySelector(s);
  const rect = s => { const e = typeof s === 'string' ? $(s) : s; if (!e) return null; const b = e.getBoundingClientRect(); return {x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height),r:Math.round(b.right),b:Math.round(b.bottom)}; };
  const cs = s => { const e = $(s); return e ? getComputedStyle(e) : null; };
  const vis = s => { const e = typeof s === 'string' ? $(s) : s; if (!e) return false; const st = getComputedStyle(e); const b = e.getBoundingClientRect(); return !e.hidden && st.display !== 'none' && st.visibility !== 'hidden' && parseFloat(st.opacity) > 0.02 && b.width > 0 && b.height > 0; };
  const c = $('#ctCam'); const cam = window.__talkCam; const root = $('#talkRoot');
  const brs = Array.from(document.querySelectorAll('#ctCamHud .ct-hud-br'));
  const telTl = $('#ctCamHud .ct-hud-tel.tl'), telBr = $('#ctCamHud .ct-hud-tel.br');
  const scan = $('#ctCamHud .ct-hud-scan'), cross = $('#ctCamHud .ct-hud-cross');
  const pipScan = $('#ctPipScan'), pipTx = $('#ctPipScanTx'), pipOk = $('#ctPipScanOk'), pipBar = $('#ctCamHud') ? $('#ctPipScan .ct-pipscan-bar') : null;
  const frame = rect('#ctCamFrame');
  const centerEl = (() => { try { const e = document.elementFromPoint(206, 450); return e ? (e.id || e.className || e.tagName) : ''; } catch (e) { return ''; } })();
  return {
    hasCam: !!c, camHidden: c ? c.hidden : null, camMode: c ? c.getAttribute('data-mode') : null,
    camShot: c ? c.getAttribute('data-shot') : null, camLive: c ? c.classList.contains('is-live') : null,
    dataHud: c ? c.getAttribute('data-hud') : null,
    frame,
    topRect: rect('#ctCamTop'), botRect: rect('#ctCamBot'),
    stamp: ($('#ctCamStamp')||{}).textContent, stampLoc: ($('#ctCamStampLoc')||{}).textContent,
    pipBadge: ($('#ctPipBadgeTx')||{}).textContent, pipBadgeCls: $('#ctPipBadge') ? $('#ctPipBadge').className : null, pipBadgeVis: vis('#ctPipBadge'),
    chatVis: vis('#chatPane'), inputVis: vis('#inputBar'),
    videoVis: vis('#ctCamVideo'), shotVis: vis('#ctCamShot'),
    /* HUD full */
    hudVis: vis('#ctCamHud'), hudOpacity: cs('#ctCamHud') ? cs('#ctCamHud').opacity : null,
    hudPE: cs('#ctCamHud') ? cs('#ctCamHud').pointerEvents : null,
    hudAriaHidden: $('#ctCamHud') ? $('#ctCamHud').getAttribute('aria-hidden') : null,
    brCount: brs.length,
    brRects: brs.map(e => rect(e)),
    brPE: brs.length ? getComputedStyle(brs[0]).pointerEvents : null,
    brBorder: brs.length ? (getComputedStyle(brs[0]).borderTopWidth + '/' + getComputedStyle(brs[0]).borderLeftWidth + ' ' + getComputedStyle(brs[0]).borderTopColor) : null,
    cross: rect('#ctCamHud .ct-hud-cross'),
    crossPE: cross ? getComputedStyle(cross).pointerEvents : null,
    scanRect: rect('#ctCamHud .ct-hud-scan'),
    scanAnim: scan ? (cs('#ctCamHud .ct-hud-scan').animationName + ' ' + cs('#ctCamHud .ct-hud-scan').animationDuration + ' ' + cs('#ctCamHud .ct-hud-scan').animationIterationCount) : null,
    scanPE: scan ? getComputedStyle(scan).pointerEvents : null,
    scanBg: scan ? getComputedStyle(scan).backgroundImage.slice(0, 60) : null,
    telTlRect: rect('#ctCamHud .ct-hud-tel.tl'), telBrRect: rect('#ctCamHud .ct-hud-tel.br'),
    telTlText: telTl ? telTl.innerText : '', telBrText: telBr ? telBr.innerText : '',
    telTlFs: telTl ? cs('#ctCamHud .ct-hud-tel.tl').fontSize : null,
    telBrFs: telBr ? cs('#ctCamHud .ct-hud-tel.br').fontSize : null,
    telTlColor: telTl ? cs('#ctCamHud .ct-hud-tel.tl').color : null,
    telTlFamily: telTl ? cs('#ctCamHud .ct-hud-tel.tl').fontFamily : null,
    telPE: telTl ? getComputedStyle(telTl).pointerEvents : null,
    fps: ($('#ctHudFps')||{}).textContent, ev: ($('#ctHudEv')||{}).textContent, ocr: ($('#ctHudOcr')||{}).textContent,
    seg: ($('#ctHudSeg')||{}).textContent, gps: ($('#ctHudGps')||{}).textContent,
    /* PiP scan */
    pipScanVis: vis('#ctPipScan'), pipScanOpacity: cs('#ctPipScan') ? cs('#ctPipScan').opacity : null,
    pipScanPE: cs('#ctPipScan') ? cs('#ctPipScan').pointerEvents : null,
    pipTxDisplay: cs('#ctPipScanTx') ? cs('#ctPipScanTx').display : null,
    pipTxText: pipTx ? pipTx.textContent : '', pipOkText: pipOk ? pipOk.textContent : '',
    pipOkDisplay: cs('#ctPipScanOk') ? cs('#ctPipScanOk').display : null,
    pipBarDisplay: pipBar ? cs('#ctPipScan .ct-pipscan-bar').display : null,
    pipBarAnim: pipBar ? (cs('#ctPipScan .ct-pipscan-bar').animationName + ' ' + cs('#ctPipScan .ct-pipscan-bar').animationDuration + ' ' + cs('#ctPipScan .ct-pipscan-bar').animationIterationCount) : null,
    pipBarRect: rect('#ctPipScan .ct-pipscan-bar'),
    pipTxRect: rect('#ctPipScanTx'), pipOkRect: rect('#ctPipScanOk'),
    /* timers */
    hudTimer: cam ? cam.state.hudTimer : null, pipCycle: cam ? cam.state.pipCycle : null, pipSettle: cam ? cam.state.pipSettle : null,
    hudState: cam ? (cam.getHudState ? cam.getHudState() : cam.state.hudState) : null,
    centerEl: centerEl,
    lastAi: (() => { const a = document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub'); return a.length ? a[a.length-1].textContent.trim().slice(0,120) : ''; })()
  };
}
"""

def main():
    httpd = None
    if not LIVE:
        httpd = TS(('127.0.0.1', PORT), functools.partial(H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base = LIVE_URL if LIVE else ('http://127.0.0.1:%d/talk.html?v=803hud&dev=4984' % PORT)
    url = base + ('&t=%d' % int(time.time()) if LIVE else '')
    print('URL', url, 'LIVE' if LIVE else 'LOCAL', flush=True)
    with sync_playwright() as p:
        br = p.chromium.launch(args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                     '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        ctx = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=2, is_mobile=True, has_touch=True,
                             permissions=['camera', 'microphone', 'geolocation'],
                             geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                             user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        st = {'vision': []}
        routes(ctx, st)
        errs = []
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('pageerror:' + str(e)[:300]))
        pg.on('console', lambda m: errs.append('console:' + m.text[:200]) if m.type == 'error' else None)
        pg.goto(url, wait_until='domcontentloaded')
        pg.wait_for_timeout(3200 if LIVE else 2600)
        v = pg.evaluate('() => ({talk: !!window.__talk, cam: !!window.__talkCam, hud: !!document.getElementById("ctCamHud")})')
        check('talk.html + v803 카메라 + HUD DOM 로드', v['talk'] and v['cam'] and v['hud'], v)

        # 1) [만능 카메라] → 전체 촬영 HUD
        pg.click('#photoBtn'); pg.wait_for_timeout(1100 if LIVE else 900)
        s = pg.evaluate(ST_JS)
        check('전체 촬영 라이브 + HUD 표시', s['camHidden'] is False and s['camMode'] == 'full' and s['camLive'] is True and s['hudVis'] is True, (s['camMode'], s['camLive'], s['hudVis'], s['hudOpacity']))
        check('HUD pointer-events none · aria-hidden', s['hudPE'] == 'none' and s['hudAriaHidden'] == 'true' and s['telPE'] == 'none' and s['brPE'] == 'none' and s['scanPE'] == 'none' and s['crossPE'] == 'none', (s['hudPE'], s['telPE'], s['brPE'], s['scanPE'], s['crossPE']))
        check('4모서리 스캔 타겟 브래킷 4개(┌ ┐ └ ┘)', s['brCount'] == 4, s['brCount'])
        brs = s['brRects'] or []
        if len(brs) == 4:
            tl, tr, bl, brr = brs
            check('브래킷 좌상단=상단 바 아래·좌측', tl['y'] >= s['topRect']['b'] and tl['x'] < 60, (tl, s['topRect']))
            check('브래킷 우상단=상단 바 아래·우측', tr['y'] >= s['topRect']['b'] and tr['r'] > 350, tr)
            check('브래킷 좌하단=하단 바 위·좌측', bl['b'] <= s['botRect']['y'] and bl['x'] < 60, (bl, s['botRect']))
            check('브래킷 우하단=하단 바 위·우측', brr['b'] <= s['botRect']['y'] and brr['r'] > 350, (brr, s['botRect']))
        check('브래킷 얇은 시안 테두리', re.match(r'1(\.5)?px/1(\.5)?px', (s['brBorder'] or '')) is not None and '125, 211, 252' in (s['brBorder'] or ''), s['brBorder'])
        c = s['cross'] or {}
        check('중앙 십자 초점 포인트(화면 중앙)', c and abs((c['x'] + c['w'] / 2) - 206) <= 1 and abs((c['y'] + c['h'] / 2) - 450) <= 1, c)
        check('레이더 스캔 라인 애니메이션(7.5s linear infinite)', s['scanAnim'] == 'ctHudScan 7.5s infinite', s['scanAnim'])
        sr = s['scanRect'] or {}
        pg.wait_for_timeout(260)
        s2 = pg.evaluate(ST_JS)
        sr2 = s2['scanRect'] or {}
        check('스캔 라인이 실제로 위→아래로 이동', sr2.get('y', 0) != sr.get('y', 0), (sr.get('y'), sr2.get('y')))
        check('좌상단 텔레메트리 = 상단 바 바로 아래', s['telTlRect']['y'] >= s['topRect']['b'] and s['telTlRect']['y'] <= s['topRect']['b'] + 24 and s['telTlRect']['x'] < 80, (s['telTlRect'], s['topRect']))
        check('우하단 텔레메트리 = 하단 바 바로 위', s['telBrRect']['b'] <= s['botRect']['y'] and s['telBrRect']['b'] >= s['botRect']['y'] - 24 and s['telBrRect']['r'] > 340, (s['telBrRect'], s['botRect']))
        check('좌상단 글자: SYS.VISION // LIVE · OCR.PLATE READY · SEG.AXLE STANDBY', all(x in s['telTlText'] for x in ['SYS.VISION // LIVE', 'OCR.PLATE READY', 'SEG.AXLE STANDBY']), s['telTlText'].replace('\n', ' | '))
        check('우하단 글자: FRAME nFPS · AUTO · EXP.NIGHT +n.nEV · GPS LOCK', all(x in s['telBrText'] for x in ['FRAME', 'FPS · AUTO', 'EXP.NIGHT', 'EV', 'GPS LOCK']) and bool(re.search(r'FRAME \d\dFPS · AUTO', s['telBrText'])) and bool(re.search(r'EXP\.NIGHT \+\d\.\dEV', s['telBrText'])) and bool(re.search(r'\d+\.\d+°[NS] \d+\.\d+°[EW]', s['telBrText'])), s['telBrText'].replace('\n', ' | '))
        fs = float(str(s['telTlFs']).replace('px', ''))
        check('텔레메트리 글자 8.5~10px 모노스페이스', 8.5 <= fs <= 10 and ('mono' in (s['telTlFamily'] or '').lower() or 'Consolas' in (s['telTlFamily'] or '')), (s['telTlFs'], s['telTlFamily'][:40]))
        alpha = re.search(r'rgba\([^)]*,\s*([\d.]+)\)', s['telTlColor'] or '')
        check('텔레메트리 불투명도 55~70%', bool(alpha) and 0.55 <= float(alpha.group(1)) <= 0.70, s['telTlColor'])
        check('GPS 실제 좌표 연동(37.33°N 126.86°E)', '37.33°N 126.86°E' in (s['gps'] or ''), s['gps'])
        check('전체 촬영 중 텔레메트리 타이머 가동', (s['hudTimer'] or 0) > 0 and s['hudState'] == 'idle', (s['hudTimer'], s['hudState']))
        GETV = "() => [document.getElementById('ctHudFps').textContent, document.getElementById('ctHudEv').textContent, document.getElementById('ctHudOcr').textContent, document.getElementById('ctHudSeg').textContent]"
        vals0 = pg.evaluate(GETV)
        last = vals0; changes = 0; gaps = []; t_prev = time.time(); t0 = t_prev
        while time.time() - t0 < 4.4 and changes < 2:
            pg.wait_for_timeout(100)
            v = pg.evaluate(GETV)
            if v != last:
                now = time.time(); gaps.append(round(now - t_prev, 2)); t_prev = now
                changes += 1; last = v
        check('1.2~1.8초마다 숫자가 살짝 변동(연속 변동·간격 1.2~1.8초)', changes >= 2 and all(1.05 <= g <= 2.05 for g in gaps[1:]), (vals0, last, gaps))
        check('HUD 위에서 화면 터치가 비디오까지 통과(elementFromPoint)', not str(s['centerEl'] or '').startswith('ct-hud') and s['centerEl'] not in ('ctCamHud',), s['centerEl'])
        pg.screenshot(path=SHOTS + '/01_촬영중_HUD_레이더_영문코드_412x900.png')

        # 2) [작게 보기] PiP 라이브 → 전체 HUD 숨김 + 숫자 타이머 정지
        pg.click('#ctCamPipBtn'); pg.wait_for_timeout(650)
        s = pg.evaluate(ST_JS)
        check('[작게 보기] PiP 라이브: 전체 HUD 숨김·타이머 정지', s['camMode'] == 'pip' and s['hudVis'] is False and (s['hudTimer'] or 0) == 0, (s['camMode'], s['hudVis'], s['hudTimer']))
        check('PiP 라이브: 스캔 HUD 안 뜸 + 배지 실시간', s['pipBadge'] == '실시간' and s['pipScanVis'] is False and s['dataHud'] == 'idle', (s['pipBadge'], s['pipScanVis'], s['dataHud']))
        pg.click('#ctPipFull'); pg.wait_for_timeout(650)
        s = pg.evaluate(ST_JS)
        check('[크게 보기] 복귀: HUD 다시 표시 + 타이머 재가동', s['camMode'] == 'full' and s['hudVis'] is True and (s['hudTimer'] or 0) > 0, (s['camMode'], s['hudVis'], s['hudTimer']))

        # 3) 사진 찍기 → PiP 분석 중 스캔 HUD
        st['holdVision'] = True
        pg.click('#ctCamShutter'); pg.wait_for_timeout(420)
        s = pg.evaluate(ST_JS)
        check('촬영 직후 PiP 분석 중 + data-hud=scan', s['camMode'] == 'pip' and s['camShot'] == '1' and s['dataHud'] == 'scan' and '분석 중' in (s['pipBadge'] or ''), (s['camMode'], s['dataHud'], s['pipBadge']))
        check('PiP 스캔 HUD 표시 · pointer-events none', s['pipScanVis'] is True and s['pipScanPE'] == 'none' and float(s['pipScanOpacity'] or '0') > 0.9, (s['pipScanVis'], s['pipScanOpacity'], s['pipScanPE']))
        check('PiP 빠른 스캔 바 애니메이션(1.35s infinite)', s['pipBarAnim'] == 'ctPipScan 1.35s infinite' and s['pipBarDisplay'] != 'none', (s['pipBarAnim'], s['pipBarDisplay']))
        pr = s['pipBarRect'] or {}
        pg.wait_for_timeout(220)
        s2 = pg.evaluate(ST_JS)
        check('PiP 스캔 바가 실제로 이동', (s2['pipBarRect'] or {}).get('y', 0) != pr.get('y', 0), (pr.get('y'), (s2['pipBarRect'] or {}).get('y')))
        check('PiP 코드 표시 중(OCR.DECODE 등)', s['pipTxDisplay'] != 'none' and s['pipTxText'] in PIP_CODES and s['pipOkDisplay'] == 'none', (s['pipTxDisplay'], s['pipTxText'], s['pipOkDisplay']))
        check('PiP 스캔 중 전체 HUD 타이머 정지(배터리)', (s['hudTimer'] or 0) == 0 and (s['pipCycle'] or 0) > 0, (s['hudTimer'], s['pipCycle']))
        seen = [s['pipTxText'], s2['pipTxText']]
        for _ in range(9):
            pg.wait_for_timeout(210)
            seen.append(pg.evaluate("() => document.getElementById('ctPipScanTx').textContent"))
        uniq = []
        for x in seen:
            if x not in uniq: uniq.append(x)
        check('PiP 코드가 OCR.DECODE·PART.SCAN·DMG.CHECK·FEE.SYNC 순환', set(uniq) <= set(PIP_CODES) and len(uniq) >= 3, uniq)
        txr = s['pipTxRect'] or {}; fr = s['frame']
        check('PiP 코드·스캔 UI가 PiP 썸네일 안', txr.get('x', 0) >= fr['x'] and txr.get('r', 0) <= fr['r'] and txr.get('y', 0) >= fr['y'] and txr.get('b', 0) <= fr['b'], (txr, fr))
        # 스캔 바(밝은 하단 선)가 PiP 안쪽 잘 보이는 위치에 올 때를 기다렸다가 캡처
        for _ in range(40):
            s4 = pg.evaluate(ST_JS)
            brr = s4['pipBarRect'] or {}
            if 22 <= (brr.get('y', 0) - fr['y']) <= 46:
                break
            pg.wait_for_timeout(45)
        pg.screenshot(path=SHOTS + '/02_분석중_PiP_스캔HUD_412x900.png')

        # 4) 판독 완료 → OK · MATCHED 짧게 전환 → settle 잔잔히 유지
        st['holdVision'] = False
        for r in st.get('held', []):
            try: r.fulfill(status=200, content_type='application/json', body=json.dumps(VISION_VEH, ensure_ascii=False))
            except Exception as ex: print('  ..held fulfill', ex)
        st['held'] = []
        pg.wait_for_timeout(750)
        s = pg.evaluate(ST_JS)
        check('판독 완료 → OK · MATCHED 전환', s['dataHud'] == 'done' and s['pipOkDisplay'] != 'none' and s['pipOkText'] == 'OK · MATCHED' and s['pipBarDisplay'] == 'none', (s['dataHud'], s['pipOkDisplay'], s['pipOkText'], s['pipBarDisplay']))
        check('판독 완료 후 스캔 사이클 정지', (s['pipCycle'] or 0) == 0 and '판독 완료' in (s['pipBadge'] or ''), (s['pipCycle'], s['pipBadge']))
        pg.wait_for_timeout(1900)
        s = pg.evaluate(ST_JS)
        check('1.6초 뒤 잔잔히 유지(settle · 불투명도 낮아짐)', s['dataHud'] == 'settle' and s['pipOkDisplay'] != 'none' and s['pipOkText'] == 'OK · MATCHED' and 0.45 <= float(s['pipScanOpacity'] or '1') <= 0.75 and (s['pipSettle'] or 0) == 0, (s['dataHud'], s['pipScanOpacity'], s['pipSettle']))
        check('판독 결과 말풍선 유지', '5톤' in (s['lastAi'] or '') and '82가0293' in (s['lastAi'] or ''), s['lastAi'][:60])

        # 5) 닫기 → 타이머 0 · 숫자 정지(배터리 0)
        vals_before = pg.evaluate("() => [document.getElementById('ctHudFps').textContent, document.getElementById('ctHudEv').textContent, document.getElementById('ctHudOcr').textContent, document.getElementById('ctHudSeg').textContent]")
        pg.click('#ctPipClose'); pg.wait_for_timeout(300)
        s = pg.evaluate(ST_JS)
        check('닫기 → 오버레이 닫힘 · data-hud idle · 모든 타이머 0', s['camHidden'] is True and s['dataHud'] == 'idle' and (s['hudTimer'] or 0) == 0 and (s['pipCycle'] or 0) == 0 and (s['pipSettle'] or 0) == 0, (s['camHidden'], s['dataHud'], s['hudTimer'], s['pipCycle'], s['pipSettle']))
        pg.wait_for_timeout(2200)
        vals_after = pg.evaluate("() => [document.getElementById('ctHudFps').textContent, document.getElementById('ctHudEv').textContent, document.getElementById('ctHudOcr').textContent, document.getElementById('ctHudSeg').textContent]")
        s_after = pg.evaluate(ST_JS)
        check('닫힌 뒤 숫자 변동 없음(타이머 완전 정지)', vals_before == vals_after and (s_after['hudTimer'] or 0) == 0, (vals_before, vals_after))

        check('JS 오류 0', len(errs) == 0, errs[:5])
        pg.close(); ctx.close()
        br.close()
    if httpd: httpd.shutdown()
    print('\nFAILS:', fails, flush=True)
    sys.exit(1 if fails else 0)

if __name__ == '__main__':
    main()
