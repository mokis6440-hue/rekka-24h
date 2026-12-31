# -*- coding: utf-8 -*-
"""101번 프론트 수리 로컬 브라우저 검증 — 실서버 호출 0 (모든 API 는 page.route 모의 응답)
   ① 앨범 사진 → auto 판독 응답(ocrText 포함) → rk-v860x photoContext 에 ocrText 저장 확인
   ② 계속 말로 "여기서 첫 문장만 읽어 줘" → 재판독(auto) 0회 · ask 1회(appMode=life) · 한 문장 답
   ③ 계속 말로 "이 문장 하나만 딱 가져와" → ask 1회(appMode=life) · 한 문장 답(이전엔 무시됨)
   ④ 채팅 글 "딱 한 줄만" → POST / 본문 photoContext.ocrText 동반 확인(frontend → worker)
   ⑤ 회귀: 계속 말로 "다시 분석해봐" → analyzeShot(auto) 정상 1회 더 호출
"""
import os, sys, json, time, mimetypes, threading, functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, '_101_shots')
os.makedirs(OUT, exist_ok=True)
PHOTO = '/workspace/attachments/2026-12-30/00_레이드케어_요청완료분_문자캡처.jpg'
ORIGIN = ''  # 아래 main 에서 로컬 서버 주소로 설정
UA = 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required']

OCR = '\n'.join([
    '[라이드케어] 긴급출동비 청구· 쿠팡',
    '출동해 주신 아래 건의 출동비를',
    '청구해 주세요.',
    '',
    '*차량번호/차종 : 87모1586 / 8.5T 파비스',
    '*출동일 : 2026.10.27',
    '*요청항목 : 긴급견인',
])
FIRST = '[라이드케어] 긴급출동비 청구· 쿠팡 출동해 주신 아래 건의 출동비를 청구해 주세요.'
SUMMARY = '라이드케어의 출동비 청구 안내 문자입니다. 출동일은 2026년 10월 27일입니다.'

MIME = {'.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.mjs': 'application/javascript; charset=utf-8',
        '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8',
        '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
        '.mp4': 'video/mp4', '.webm': 'video/webm', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf',
        '.txt': 'text/plain; charset=utf-8', '.pdf': 'application/pdf', '.vcf': 'text/vcard; charset=utf-8'}

RES = []
def check(name, cond, ex=''):
    ok = bool(cond)
    RES.append((name, ok))
    print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else (' :: ' + str(ex)[:400])), flush=True)

PROFILE = {"nick": "인수", "statusMsg": "", "phone": "010-8753-4982", "name": "목인수", "badge": "member", "icon": "01", "avatarMode": "avatar", "avatarPhoto": "",
           "car": {"model": "포터2", "ton": "1", "plate": "87더9902"}, "vehicle": {"plate": "87더9902", "model": "포터2", "year": "2019", "ton": "1"},
           "biz": {"name": "전국렉카연대", "regNo": "348-12-03479", "ceo": "목인수", "uptae": "운수업", "jongmok": "견인·구난", "addr": "경기도 안산시 상록구 부곡동", "email": "mokis6440@gmail.com", "category": "정비업체"},
           "docs": {"car": "", "biz": ""}, "photos": [], "regType": "tow", "regLabel": "견인 업체", "consent": True, "regDoneAt": 1798000000000, "updatedAt": 1798000000000}
INIT = ("try{localStorage.setItem('rk_prelaunch_ok','4984');localStorage.setItem('rk_intro_seen_v1','1');"
        "localStorage.setItem('rk101_profile_v1', %s);}catch(e){}\n") % json.dumps(json.dumps(PROFILE, ensure_ascii=False), ensure_ascii=False)

def main():
    state = {'vision': [], 'chat': [], 'other': []}
    auto_result = {
        'category': 'document', 'categoryBadge': '📄 서류', 'docTitle': '출동비 청구 안내 문자', 'docDate': '2026-10-27',
        'docItems': [{'k': '차량번호', 'v': '87모1586'}], 'summary': SUMMARY, 'ocrText': OCR
    }

    def worker_handler(route):
        req = route.request
        url = req.url
        cors = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'POST, GET, OPTIONS', 'Content-Type': 'application/json'}
        if req.method == 'OPTIONS':
            return route.fulfill(status=204, headers=cors, body='')
        body = None
        try:
            body = json.loads(req.post_data or 'null')
        except Exception:
            body = None
        path = url.split('workers.dev', 1)[1] if 'workers.dev' in url else url
        if path.startswith('/api/vision'):
            if isinstance(body, dict):
                state['vision'].append(body)
                mode = body.get('mode') or 'auto'
                if mode == 'ask':
                    return route.fulfill(status=200, headers=cors, body=json.dumps({
                        'ok': True, 'provider': 'openai', 'model': 'gpt-6.1-terra', 'visionTier': 'precise',
                        'result': {'answer': FIRST, 'question': body.get('q'), 'oneSentence': True}}, ensure_ascii=False))
                return route.fulfill(status=200, headers=cors, body=json.dumps({
                    'ok': True, 'provider': 'openai', 'model': 'gpt-6.1-terra', 'mode': 'auto', 'visionTier': 'precise',
                    'result': auto_result}, ensure_ascii=False))
            return route.fulfill(status=400, headers=cors, body='{"ok":false}')
        if path == '/' or path == '':
            if isinstance(body, dict):
                state['chat'].append(body)
            return route.fulfill(status=200, headers=cors, body=json.dumps({
                'ok': True, 'fallback': False, 'reply': FIRST, 'intent': 'chat', 'command': '사진 속 원문 한 문장',
                'params': {'photoCtx': 1}, 'images': [], 'followups': [], 'model': 'fast-860x-photo'}, ensure_ascii=False))
        state['other'].append(path)
        return route.fulfill(status=200, headers=cors, body='{"ok":true}')

    global ORIGIN
    class Quiet(SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    srv = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    ORIGIN = 'http://127.0.0.1:%d' % srv.server_address[1]
    print('LOCAL_ORIGIN', ORIGIN, flush=True)

    with sync_playwright() as pw:
        br = pw.chromium.launch(headless=True, args=ARGS)
        ctx = br.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=2, has_touch=True, is_mobile=True,
                             user_agent=UA, geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                             permissions=['geolocation', 'camera', 'microphone'], locale='ko-KR', timezone_id='Asia/Seoul', color_scheme='light')
        ctx.add_init_script(INIT)
        # 시험 하네스: rk-v816l 자동 닫힘(2600ms)을 늘려 '계속 말로' 질문을 이어서 보낼 수 있게 한다(제품 코드 무변경)
        ctx.add_init_script('window.__rk816lAutoCloseMs=600000;')
        # 로컬 서버(127.0.0.1 = 보안 컨텍스트 → getUserMedia 가능) 외 외부 요청은 모두 차단, 워커는 모의 응답
        ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(ORIGIN) else r.abort())
        ctx.route('https://rekka-ai-proxy.mokis6440.workers.dev/**', worker_handler)
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pg.goto(ORIGIN + '/talk.html?plain=1&t=' + str(int(time.time())), wait_until='domcontentloaded', timeout=90000)
        pg.wait_for_function("()=>!!window.__talk && !!window.__talkCam && document.getElementById('rkBootCurtain')===null", timeout=90000)
        pg.wait_for_timeout(2000)
        pg.evaluate("()=>{try{window.__talk.openTalkCam();}catch(e){}}")
        # 카메라 스트림이 실제로 준비(videoWidth>0)되고 상태가 자리잡을 때까지 기다린 뒤 앨범 사진 투입(라이브 프로브와 같은 순서)
        try:
            pg.wait_for_function("()=>{const s=window.__talkCam.state; const v=document.getElementById('ctCamVideo'); return !!(s.open && s.mode==='full' && s.stream && v && v.videoWidth>0 && !s.analyzing);}", timeout=30000)
        except Exception as e:
            print('CAM_READY_TIMEOUT', str(e)[:120], flush=True)
        pg.wait_for_timeout(1500)
        # ① 앨범 사진 → auto 판독
        pg.locator('#ctCamFile').set_input_files(PHOTO)
        t0 = time.time(); done = False
        while time.time() - t0 < 40:
            pg.wait_for_timeout(600)
            s = pg.evaluate("()=>{const s=window.__talkCam.state; return {shot:!!s.shotData, analyzing:!!s.analyzing, mode:s.mode, seq:s.analyzeSeq};}")
            if s['shot'] and not s['analyzing'] and len(state['vision']) >= 1:
                done = True; break
        pg.wait_for_timeout(2500)
        st_dbg = pg.evaluate("()=>{const s=window.__talkCam.state; const c=window.__talkCam; return {shot:!!s.shotData, analyzing:!!s.analyzing, mode:s.mode, open:!!s.open, seq:s.analyzeSeq, hasLast:!!window.__talkCamLastRes, camOpen:c.isOpen?c.isOpen():null, bubbles:document.querySelectorAll('#bubbles > *').length};}")
        check('B0 로컬 앱 부팅·카메라 열기·앨범 auto 판독 1회 완료', done and state['vision'][0].get('mode') in (None, 'auto') and state['vision'][0].get('image', '').startswith('data:image'), {'done': done, 'vision': [v.get('mode') for v in state['vision']], 'errs': errs[:2], 'st': st_dbg})
        lr = pg.evaluate("()=>{const r=window.__talkCamLastRes||null; return r?{cat:r.category, ocr:r.ocrText||'', sum:String(r.summary||'').slice(0,40), has:Object.prototype.hasOwnProperty.call(r,'ocrText')}:null;}")
        check('B1 auto 응답의 ocrText 가 window.__talkCamLastRes 에 저장', lr and lr.get('cat') == 'document' and lr.get('ocr') == OCR, lr)
        pctx = pg.evaluate("()=>window.__rk860xPhotoCtx||null")
        ctx_ocr = ''
        try:
            # 사설 X.photoCtx 는 노출 안 되므로 다음 채팅 POST 본문에서 확인(② 뒤 ④)
            pass
        except Exception:
            pass
        check('B2 rk-v860x capturePhotoCtx 가 ocrText 길이를 잡음(__rk860xPhotoCtx.ocr)', pctx and pctx.get('ocr') == len(OCR), pctx)

        # ② 계속 말로 "여기서 첫 문장만 읽어 줘"
        n_auto0 = sum(1 for v in state['vision'] if (v.get('mode') in (None, 'auto')))
        n_ask0 = sum(1 for v in state['vision'] if v.get('mode') == 'ask')
        r2 = pg.evaluate("()=>{try{return window.__talkCam.camContHandle('여기서 첫 문장만 읽어 줘');}catch(e){return 'err '+e}}")
        t0 = time.time(); ok2 = False
        while time.time() - t0 < 12:
            pg.wait_for_timeout(400)
            n_ask = sum(1 for v in state['vision'] if v.get('mode') == 'ask')
            busy = pg.evaluate("()=>{try{return !!window.__talk.state.busy||!!window.__talk.state.thinking;}catch(e){return false}}")
            if n_ask > n_ask0 and not busy:
                ok2 = True; break
        pg.wait_for_timeout(800)
        asks = [v for v in state['vision'] if v.get('mode') == 'ask']
        n_auto1 = sum(1 for v in state['vision'] if (v.get('mode') in (None, 'auto')))
        bubbles = pg.evaluate("()=>Array.from(document.querySelectorAll('#bubbles .tr-msg.ai')).map(e=>String(e.innerText||'').trim()).filter(Boolean)")
        check('B3 계속 말로 "여기서 첫 문장만 읽어 줘" → true · ask 1회 · 재판독(auto) 0회(멈춤·카드 중복 없음)', r2 is True and ok2 and len(asks) == n_ask0 + 1 and n_auto1 == n_auto0, {'ret': r2, 'ok2': ok2, 'asks': len(asks), 'auto': [n_auto0, n_auto1]})
        a2 = asks[-1] if asks else {}
        check('B4 ask 본문: mode=ask · q="여기서 첫 문장만 읽어 줘" · appMode=life(문서 예외) · image 동봉', a2.get('mode') == 'ask' and a2.get('q') == '여기서 첫 문장만 읽어 줘' and a2.get('appMode') == 'life' and str(a2.get('image', '')).startswith('data:image'), {'m': a2.get('mode'), 'q': a2.get('q'), 'am': a2.get('appMode'), 'img': str(a2.get('image',''))[:30]})
        check('B5 화면에 원문 한 문장 답 말풍선 표시', any(FIRST in b for b in bubbles), bubbles[-2:])
        pg.screenshot(path=os.path.join(OUT, 'B_after_q2_412.png'))

        # ③ 계속 말로 "이 문장 하나만 딱 가져와"
        n_ask1 = sum(1 for v in state['vision'] if v.get('mode') == 'ask')
        r3 = pg.evaluate("()=>{try{return window.__talkCam.camContHandle('이 문장 하나만 딱 가져와');}catch(e){return 'err '+e}}")
        t0 = time.time(); ok3 = False
        while time.time() - t0 < 12:
            pg.wait_for_timeout(400)
            n_ask = sum(1 for v in state['vision'] if v.get('mode') == 'ask')
            busy = pg.evaluate("()=>{try{return !!window.__talk.state.busy||!!window.__talk.state.thinking;}catch(e){return false}}")
            if n_ask > n_ask1 and not busy:
                ok3 = True; break
        pg.wait_for_timeout(600)
        asks = [v for v in state['vision'] if v.get('mode') == 'ask']
        a3 = asks[-1] if asks else {}
        check('B6 계속 말로 "이 문장 하나만 딱 가져와" → true(이전엔 무시) · ask 1회 · appMode=life · q 일치', r3 is True and ok3 and len(asks) == n_ask1 + 1 and a3.get('q') == '이 문장 하나만 딱 가져와' and a3.get('appMode') == 'life', {'ret': r3, 'ok3': ok3, 'q': a3.get('q'), 'am': a3.get('appMode')})

        # ⑤ 회귀: "다시 분석해봐" → analyzeShot(auto) 정상 1회 더
        n_auto2 = sum(1 for v in state['vision'] if (v.get('mode') in (None, 'auto')))
        r5 = pg.evaluate("()=>{try{return window.__talkCam.camContHandle('다시 분석해봐');}catch(e){return 'err '+e}}")
        t0 = time.time(); ok5 = False
        while time.time() - t0 < 20:
            pg.wait_for_timeout(500)
            na = sum(1 for v in state['vision'] if (v.get('mode') in (None, 'auto')))
            an = pg.evaluate("()=>{try{return !!window.__talkCam.state.analyzing;}catch(e){return false}}")
            if na > n_auto2 and not an:
                ok5 = True; break
        check('B7 회귀: 계속 말로 "다시 분석해봐" → 재판독(auto) 1회 실행(명시 재판독 경로 유지)', r5 is True and ok5 and sum(1 for v in state['vision'] if (v.get('mode') in (None, 'auto'))) == n_auto2 + 1, {'ret': r5, 'ok5': ok5})

        # ④ 채팅 글 경로 "딱 한 줄만" → POST / 본문에 photoContext.ocrText 동반
        #   (카메라를 닫은 뒤 글 입력 = 라이브 V3 와 같은 경로. 카메라 열림 상태면 카메라가 askPhoto 로 가로챈다)
        pg.evaluate("()=>{try{window.__talkCam.close();}catch(e){}}")
        pg.wait_for_timeout(700)
        n_chat0 = len(state['chat'])
        pg.evaluate("()=>{try{window.__talk.handleUserText('딱 한 줄만', {via:'text'});}catch(e){}}")
        t0 = time.time(); okc = False
        while time.time() - t0 < 15:
            pg.wait_for_timeout(400)
            if len(state['chat']) > n_chat0:
                okc = True; break
        pg.wait_for_timeout(500)
        cb = state['chat'][-1] if state['chat'] else {}
        pc = cb.get('photoContext') or {}
        check('B8 채팅 글 "딱 한 줄만" → POST / 본문 query 일치 · photoContext.ocrText 원문 동반(신규)', okc and cb.get('query') == '딱 한 줄만' and isinstance(pc, dict) and pc.get('ocrText') == OCR and pc.get('category') == 'document', {'query': cb.get('query'), 'bodyKeys': list(cb.keys()), 'pcType': str(type(pc)), 'pcKeys': list(pc.keys())[:14] if isinstance(pc, dict) else '', 'pc': str(pc)[:300], 'ocr': str(pc.get('ocrText', ''))[:60] if isinstance(pc, dict) else ''})
        pg.screenshot(path=os.path.join(OUT, 'B_after_chat_412.png'))
        check('B9 페이지 오류 0 (콘솔 페이지에러 없음)', len(errs) == 0, errs[:3])
        # 자동회귀(이전 LIVE 에서 재판독 2장·30초 멈춤) 재현 없는지: auto 호출 수
        print('STATE_SUMMARY', json.dumps({'vision_modes': [v.get('mode') for v in state['vision']], 'chat_n': len(state['chat']), 'other': len(state['other'])}, ensure_ascii=False), flush=True)
        br.close()

    fails = [n for n, ok in RES if not ok]
    print('\n==== %d PASS / %d FAIL (총 %d) ====' % (len(RES) - len(fails), len(fails), len(RES)))
    if fails:
        print('FAILED: ' + ' | '.join(fails))
    sys.exit(1 if fails else 0)

if __name__ == '__main__':
    main()
