# -*- coding: utf-8 -*-
"""v803 검증 — 📸 talk.html 만능 카메라 반투명 유리 오버레이 · 2단계 흐름
   ① 촬영 중(전체 카메라): 은은한 블러 배경 · 상단 유리 한 줄[← 돌아가기·타임마크·플래시] ·
      하단 유리 한 줄[사진 찍기(셔터 파동)·말로(파장)·작게 보기] · 하단 톡방·입력바·빨간 메뉴 띠 숨김 ·
      로딩 중 유리 안내 ‘카메라 준비 중 · 현장/번호판/부품/문서 자동 판독’
   ② 촬영 직후: 찍은 사진이 자동으로 위쪽 [작게 보기](PiP)로 올라가고 아래 톡방·입력바가 자동 복귀 ·
      분석 중 배지 → 자동 판독 말풍선 → 이어서 질문(mode:ask)
   412×900 모바일 · JS 오류 0
   사용: python3 verify_v803.py          (로컬 worktree)
        LIVE=1 python3 verify_v803.py   (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=803cam&dev=4984)
"""
import os, sys, time, json, re, struct, threading, functools, http.server, socketserver, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v803'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8803
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=803cam&dev=4984'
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
  const vis = s => { const e = $(s); if (!e) return false; const st = getComputedStyle(e); const b = e.getBoundingClientRect(); return !e.hidden && st.display !== 'none' && st.visibility !== 'hidden' && b.width > 0 && b.height > 0; };
  const c = $('#ctCam'); const cam = window.__talkCam; const root = $('#talkRoot');
  return {
    hasCam: !!c, camHidden: c ? c.hidden : null, camMode: c ? c.getAttribute('data-mode') : null,
    camShot: c ? c.getAttribute('data-shot') : null, camLive: c ? c.classList.contains('is-live') : null,
    frame: rect('#ctCamFrame'),
    veilBF: cs('.ct-cam-veil') ? (cs('.ct-cam-veil').backdropFilter || cs('.ct-cam-veil').webkitBackdropFilter) : null,
    topBF: cs('.ct-cam-top') ? (cs('.ct-cam-top').backdropFilter || cs('.ct-cam-top').webkitBackdropFilter) : null,
    botBF: cs('.ct-cam-bot') ? (cs('.ct-cam-bot').backdropFilter || cs('.ct-cam-bot').webkitBackdropFilter) : null,
    topRect: rect('#ctCamTop'), botRect: rect('#ctCamBot'),
    loadTxt: ($('#ctCamLoadTx')||{}).textContent, loadOpacity: cs('#ctCamLoad') ? cs('#ctCamLoad').opacity : null, loadVis: vis('#ctCamLoad'),
    stamp: ($('#ctCamStamp')||{}).textContent, stampLoc: ($('#ctCamStampLoc')||{}).textContent,
    flashTx: ($('#ctCamFlashTx')||{}).textContent, flashPressed: $('#ctCamFlash') ? $('#ctCamFlash').getAttribute('aria-pressed') : null,
    toastTxt: ($('#ctCamToast')||{}).textContent, toastOn: $('#ctCamToast') ? $('#ctCamToast').classList.contains('is-on') : null,
    pipBadge: ($('#ctPipBadgeTx')||{}).textContent, pipBadgeCls: $('#ctPipBadge') ? $('#ctPipBadge').className : null, pipBadgeVis: vis('#ctPipBadge'),
    shotVis: vis('#ctCamShot'), shotSrcLen: (($('#ctCamShot')||{}).getAttribute ? (($('#ctCamShot').getAttribute('src')||'').length) : 0),
    videoVis: vis('#ctCamVideo'),
    chatDisp: cs('#chatPane') ? cs('#chatPane').display : null, chatVis: vis('#chatPane'), inputVis: vis('#inputBar'),
    marqueeDisp: cs('.tr-marquee') ? cs('.tr-marquee').display : null, grabDisp: cs('#grabber') ? cs('#grabber').display : null,
    rootCls: root ? root.className : null,
    bubbles: document.querySelectorAll('#bubbles .tr-msg').length,
    lastAi: (() => { const a = document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub'); return a.length ? a[a.length-1].textContent.trim().slice(0,160) : ''; })(),
    bubImgs: document.querySelectorAll('#bubbles .tr-msg .tr-bub-img').length,
    talkCamMode: cam ? cam.getMode() : null, torch: cam ? cam.state.torch : null
  };
}
"""

def main():
    httpd = None
    if not LIVE:
        httpd = TS(('127.0.0.1', PORT), functools.partial(H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base = LIVE_URL if LIVE else ('http://127.0.0.1:%d/talk.html?v=803cam&dev=4984' % PORT)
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
        v = pg.evaluate('() => ({talk: !!window.__talk, cam: !!window.__talkCam, camV: !!(window.__talkCam && window.__talkCam.open)})')
        check('talk.html + v803 카메라 모듈 로드', v['talk'] and v['cam'] and v['camV'], v)

        # 1) [만능 카메라] 버튼 → 전체 카메라 유리 오버레이
        pg.click('#photoBtn'); pg.wait_for_timeout(1000 if LIVE else 900)
        s = pg.evaluate(ST_JS)
        check('overlay 열림(full) + 카메라 라이브', s['camHidden'] is False and s['camMode'] == 'full' and s['camLive'] is True and s['videoVis'] is True,
              (s['camMode'], s['camLive'], s['videoVis'], s['talkCamMode']))
        check('전체 화면 프레임 412×900', s['frame']['w'] == 412 and s['frame']['h'] == 900, s['frame'])
        check('배경 블러(backdrop-filter) 적용', 'blur' in (s['veilBF'] or ''), s['veilBF'])
        check('상단·하단 유리 한 줄 blur', 'blur' in (s['topBF'] or '') and 'blur' in (s['botBF'] or ''), (s['topBF'], s['botBF']))
        check('로딩 유리 안내 문구', '카메라 준비 중' in (s['loadTxt'] or '') and '현장/번호판/부품/문서 자동 판독' in (s['loadTxt'] or ''), s['loadTxt'])
        check('라이브 후 로딩 안내 숨김', s['loadVis'] is False or s['loadOpacity'] == '0', (s['loadVis'], s['loadOpacity']))
        check('타임마크 날짜·시각', bool(re.search(r'\d{4}\.\d\d\.\d\d \([일월화수목금토]\) \d\d:\d\d:\d\d', s['stamp'] or '')), s['stamp'])
        check('타임마크 위치 요약', ('부곡동' in (s['stampLoc'] or '')) and ('경기' in (s['stampLoc'] or '')), s['stampLoc'])
        check('촬영 중 하단 톡방·입력바·빨간 메뉴 띠·손잡이 숨김', s['chatDisp'] == 'none' and s['chatVis'] is False and s['marqueeDisp'] == 'none' and s['grabDisp'] == 'none',
              (s['chatDisp'], s['marqueeDisp'], s['grabDisp']))
        check('상단·하단 바 화면 안(폭 392)', s['topRect']['w'] >= 380 and s['botRect']['w'] >= 380 and s['botRect']['b'] <= 900, (s['topRect'], s['botRect']))
        pg.screenshot(path=SHOTS + '/01_촬영중_전체카메라_유리오버레이_412x900.png')

        # 2) 플래시: 미지원 기기 안내
        pg.click('#ctCamFlash'); pg.wait_for_timeout(300)
        s = pg.evaluate(ST_JS)
        check('플래시(미지원 기기) → 깔끔한 안내', s['toastOn'] is True and '지원하지 않아요' in (s['toastTxt'] or '') and s['flashPressed'] == 'false', s['toastTxt'])

        # 3) [작게 보기] PiP (카메라 켠 채 위쪽 작은 창 + 톡방·요금·지도 가능)
        pg.click('#ctCamPipBtn'); pg.wait_for_timeout(700)
        s = pg.evaluate(ST_JS)
        check('[작게 보기] → PiP 모드(v803fix: 상단 메인 모니터 표준 규격 전체 폭)', s['camMode'] == 'pip' and s['frame']['w'] == 412 and s['frame']['x'] == 0 and 300 <= s['frame']['h'] <= 520, s['frame'])
        check('PiP 중 톡방·입력바 복귀 + 라이브 유지', s['chatVis'] is True and s['inputVis'] is True and s['videoVis'] is True and s['pipBadge'] == '실시간', (s['chatVis'], s['inputVis'], s['pipBadge']))
        pg.screenshot(path=SHOTS + '/04_작게보기_PiP_라이브_412x900.png')
        pg.click('#ctPipFull'); pg.wait_for_timeout(700)
        s = pg.evaluate(ST_JS)
        check('PiP [크게 보기] → full 복귀 + 톡방 다시 숨김', s['camMode'] == 'full' and s['frame']['w'] == 412 and s['chatVis'] is False, (s['camMode'], s['frame']))

        # 4) 사진 찍기 → 자동으로 위쪽 PiP(분석 중) + 아래 톡방·입력바 자동 복귀
        st['holdVision'] = True
        pg.click('#ctCamShutter'); pg.wait_for_timeout(500)
        s = pg.evaluate(ST_JS)
        check('촬영 직후 → 자동 PiP + 찍은 사진 표시', s['camMode'] == 'pip' and s['camShot'] == '1' and s['shotVis'] is True and s['shotSrcLen'] > 1000, (s['camMode'], s['camShot'], s['shotSrcLen']))
        check('촬영 직후 톡방·입력바 자동 복귀', s['chatVis'] is True and s['inputVis'] is True, (s['chatVis'], s['inputVis']))
        check('분석 중 배지(스피너)', '분석 중' in (s['pipBadge'] or '') and 'is-spin' in (s['pipBadgeCls'] or ''), (s['pipBadge'], s['pipBadgeCls']))
        check('찍은 사진이 톡방에 첨부', s['bubImgs'] >= 1, s['bubImgs'])
        pg.screenshot(path=SHOTS + '/02_촬영후_작게보기_PiP_분석중_412x900.png')

        st['holdVision'] = False
        for r in st.get('held', []):
            try: r.fulfill(status=200, content_type='application/json', body=json.dumps(VISION_VEH, ensure_ascii=False))
            except Exception as ex: print('  ..held fulfill', ex)
        st['held'] = []
        pg.wait_for_timeout(1500)
        s = pg.evaluate(ST_JS)
        check('자동 판독 결과 말풍선(차종·번호판·하체작업)', ('5톤' in (s['lastAi'] or '')) and ('82가0293' in (s['lastAi'] or '')) and ('하체작업' in (s['lastAi'] or '')), s['lastAi'][:90])
        check('판독 후 배지 = 판독 완료', '판독 완료' in (s['pipBadge'] or ''), s['pipBadge'])
        check('/api/vision 자동 판독 요청', len(st['vision']) >= 1 and str(st['vision'][0].get('image', '')).startswith('data:image'), len(st['vision']))
        pg.screenshot(path=SHOTS + '/03_촬영후_작게보기_PiP_판독결과_412x900.png')

        # 5) 이어서 질문 → 찍은 사진과 함께 mode:ask
        pg.evaluate("() => window.__talk.handleUserText('이거 몇 톤이야?')"); pg.wait_for_timeout(900)
        s = pg.evaluate(ST_JS); vb = st['vision'][-1] if st['vision'] else {}
        check('이어서 질문 → /api/vision mode=ask(사진 포함)', vb.get('mode') == 'ask' and vb.get('q') == '이거 몇 톤이야?' and str(vb.get('image', '')).startswith('data:image'), {k: (str(v)[:28] + '…' if k == 'image' else v) for k, v in vb.items()})
        check('질문 답변 말풍선', '5톤 카고로 보입니다' in (s['lastAi'] or ''), s['lastAi'][:60])

        # 6) 닫기 → 진입점(홈 카드·말로·유리 폴더)
        pg.click('#ctPipClose'); pg.wait_for_timeout(300)
        s = pg.evaluate(ST_JS)
        check('PiP 닫기 → 오버레이 닫힘·톡방 유지', s['camHidden'] is True and s['chatVis'] is True and 'ct-cam' not in (s['rootCls'] or ''), (s['camHidden'], s['chatVis'], s['rootCls']))
        pg.evaluate("() => { window.__talk.openView('home'); }"); pg.wait_for_timeout(500)
        pg.evaluate("() => { window.__talk.openPfCard('ai'); }"); pg.wait_for_timeout(900)
        s = pg.evaluate(ST_JS)
        check('홈 [레키 AI] 카드 → 오버레이', s['camHidden'] is False and s['camMode'] == 'full', s['camMode'])
        pg.click('#ctCamBack'); pg.wait_for_timeout(300)
        pg.evaluate("() => window.__talk.handleUserText('만능 카메라 열어줘')"); pg.wait_for_timeout(900)
        s = pg.evaluate(ST_JS)
        check('말로 “만능 카메라 열어줘” → 오버레이', s['camHidden'] is False and s['camMode'] == 'full', s['camMode'])
        pg.click('#ctCamBack'); pg.wait_for_timeout(300)
        pg.evaluate("() => window.__talk.runGlassItem('만능 카메라')"); pg.wait_for_timeout(900)
        s = pg.evaluate(ST_JS)
        check('유리 폴더 [만능 카메라] → 오버레이', s['camHidden'] is False and s['camMode'] == 'full', s['camMode'])
        pg.click('#ctCamBack'); pg.wait_for_timeout(300)

        # 7) 로딩 안내·torch 지원 기기 경로 (getUserMedia 지연 + torch 가짜 track)
        ctx2 = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=2, is_mobile=True, has_touch=True,
                              permissions=['camera', 'microphone', 'geolocation'],
                              user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        routes(ctx2, {'vision': []})
        ctx2.add_init_script("""
          (function(){
            var g = navigator.mediaDevices && navigator.mediaDevices.getUserMedia ? navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices) : null;
            if (g) navigator.mediaDevices.getUserMedia = function(c){ return new Promise(function(res, rej){ setTimeout(function(){ g(c).then(res, rej); }, LIVE_DELAY); }); };
          })();
        """.replace('LIVE_DELAY', '1400' if LIVE else '900'))
        errs2 = []
        pg2 = ctx2.new_page()
        pg2.on('pageerror', lambda e: errs2.append('pageerror:' + str(e)[:300]))
        pg2.on('console', lambda m: errs2.append('console:' + m.text[:200]) if m.type == 'error' else None)
        pg2.goto(url, wait_until='domcontentloaded')
        pg2.wait_for_timeout(3200 if LIVE else 2200)
        pg2.evaluate("""() => {
          var gc = MediaStreamTrack.prototype.getCapabilities;
          MediaStreamTrack.prototype.getCapabilities = function(){ var c = gc ? (gc.call(this) || {}) : {}; c.torch = true; return c; };
          window.__ctAc = [];
          MediaStreamTrack.prototype.applyConstraints = function(c){ window.__ctAc.push(JSON.parse(JSON.stringify(c))); return Promise.resolve(); };
        }""")
        pg2.click('#photoBtn'); pg2.wait_for_timeout(400)
        s = pg2.evaluate(ST_JS)
        check('권한 대기 중 유리 로딩 안내 보임(블러 배경 위)', s['loadVis'] is True and float(s['loadOpacity'] or '1') > 0.5 and s['camLive'] is False, (s['loadVis'], s['loadOpacity'], s['camLive']))
        pg2.screenshot(path=SHOTS + '/05_권한대기_유리안내_412x900.png')
        pg2.wait_for_timeout(1800 if LIVE else 1300)
        s = pg2.evaluate(ST_JS)
        check('지연 뒤 카메라 라이브 + torch 지원 감지', s['camLive'] is True and s['torch'] is True, (s['camLive'], s['torch']))
        pg2.click('#ctCamFlash'); pg2.wait_for_timeout(250)
        s = pg2.evaluate(ST_JS); ac = pg2.evaluate('() => window.__ctAc || []')
        check('플래시 ON → applyConstraints torch:true', s['flashPressed'] == 'true' and '플래시 ON' in (s['flashTx'] or '') and any(x.get('advanced', [{}])[0].get('torch') is True for x in ac), (s['flashPressed'], s['flashTx']))
        pg2.click('#ctCamFlash'); pg2.wait_for_timeout(250)
        s = pg2.evaluate(ST_JS); ac = pg2.evaluate('() => window.__ctAc || []')
        check('플래시 OFF → applyConstraints torch:false', s['flashPressed'] == 'false' and '플래시 OFF' in (s['flashTx'] or '') and any(x.get('advanced', [{}])[0].get('torch') is False for x in ac), (s['flashPressed'], s['flashTx']))
        pg2.click('#ctCamFlash'); pg2.wait_for_timeout(200); pg2.click('#ctCamBack'); pg2.wait_for_timeout(300)
        ac = pg2.evaluate('() => window.__ctAc || []')
        check('닫을 때 플래시 자동 OFF', any(x.get('advanced', [{}])[0].get('torch') is False for x in ac), len(ac))
        check('JS 오류 0 (본 페이지)', len(errs) == 0, errs[:5])
        check('JS 오류 0 (권한·토치 페이지)', len(errs2) == 0, errs2[:5])
        pg.close(); pg2.close(); ctx.close(); ctx2.close()
        br.close()
    if httpd: httpd.shutdown()
    print('\nFAILS:', fails, flush=True)
    sys.exit(1 if fails else 0)

if __name__ == '__main__':
    main()
