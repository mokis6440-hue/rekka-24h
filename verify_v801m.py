# -*- coding: utf-8 -*-
"""v801m 검증 — talk.html [연속 대화] 핸즈프리 모드 + 말로 위 화면 크기 조절
   · 412×900 / 360×740 레이아웃(겹침 0 · 잘림 0)
   · 연속 대화 켜기 → 녹음 시작 → (가짜 STT·답변·TTS) → 자동 재녹음 재진입 → 끄기
   · 무음(nospeech) 조용한 재시도 · 3회(24초) 뒤 잠시 멈춤 안내 1줄
   · 말로 화면 크기: 전체 창/늘리기/줄이기/끄기/켜기/원래대로
"""
import os, sys, json, time, base64, struct, io, threading, functools, http.server, socketserver
sys.path.insert(0, os.path.dirname(__file__))
from _pw import launch
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots'
if not os.path.isdir(SHOTS): os.makedirs(SHOTS, exist_ok=True)
PORT = 8791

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
    state = {'stt_text': '안녕 레키', 'ai_reply': '네 사장님, 잘 들려요!', 'tts_hits': 0, 'stt_hits': 0}
    def handler(route):
        url = route.request.url
        if '/api/stt' in url:
            state['stt_hits'] += 1
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'text': state['stt_text']}))
        elif '/api/intent' in url:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'intent': 'chat', 'command': ''}))
        elif '/api/tts' in url:
            state['tts_hits'] += 1
            route.fulfill(status=200, content_type='audio/wav', body=WAV)
        elif '/api/yt-search' in url:
            state['yt_hits'] = state.get('yt_hits', 0) + 1
            state['yt_q'] = url
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': [{'id': 'dQw4w9WgXcQ', 'title': '임영웅 노래 모음', 'ch': '채널', 'dur': '3:00'}]}))
        elif '/api/mem' in url:
            route.fulfill(status=200, content_type='application/json', body='{"ok":true}')
        elif url.rstrip('/').endswith('workers.dev'):
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'reply': state['ai_reply'], 'intent': 'chat', 'followups': []}))
        else:
            route.fulfill(status=200, content_type='application/json', body='{"ok":true}')
    ctx.route('https://rekka-ai-proxy.mokis6440.workers.dev/**', handler)
    return state

LAYOUT_JS = r"""
() => {
  const vw = window.innerWidth, vh = window.innerHeight;
  const show = el => { if (!el) return false; const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
  const box = sel => { const el = document.querySelector(sel); if (!el || !show(el)) return null; const r = el.getBoundingClientRect(); return {x:Math.round(r.x*10)/10,y:Math.round(r.y*10)/10,w:Math.round(r.width*10)/10,h:Math.round(r.height*10)/10,b:Math.round(r.bottom*10)/10,r:Math.round(r.right*10)/10}; };
  const app = box('#appPane'), inp = box('#inputBar'), btn = box('#contBtn'), mic = box('#micBtn'), head = box('.tr-chat-head'), bub = box('#bubbles'), txt = box('#textInput'), ph = box('#photoBtn'), cl = document.querySelector('#contLabel');
  const out = { vw, vh, app, inp, btn, mic, txt, ph, head, bub, appPct: app ? Math.round(app.h / vh * 1000) / 10 : null };
  const issues = [];
  if (inp && inp.b > vh + 0.5) issues.push('inputbar below viewport ' + inp.b + '>' + vh);
  if (btn && inp && (btn.r > inp.r + 0.5 || btn.b > inp.b + 0.5 || btn.x < inp.x - 0.5)) issues.push('contBtn clipped by inputbar');
  if (mic && inp && (mic.r > inp.r + 0.5 || mic.b > inp.b + 0.5)) issues.push('mic clipped');
  if (btn && mic) { if (btn.x < mic.r - 0.5 && btn.r > mic.x + 0.5) issues.push('contBtn overlaps micBtn'); if (btn.b <= mic.y + 0.5 || btn.y >= mic.b - 0.5) issues.push('contBtn not same row as mic ' + Math.round(btn.y) + ' vs ' + Math.round(mic.y)); }
  if (btn && txt && btn.x < txt.r - 0.5) issues.push('contBtn overlaps text input');
  if (mic && txt && mic.x < txt.r - 0.5) issues.push('mic overlaps text input');
  if (txt && txt.w < 100) issues.push('text input too narrow ' + txt.w);
  if (btn && cl && cl.getBoundingClientRect().width > btn.w + 0.5) issues.push('contLabel clipped');
  if (btn && btn.h < 36) issues.push('contBtn too small ' + btn.h);
  if (app && inp && app.b > inp.y + 1) issues.push('app overlaps inputbar ' + app.b + '>' + inp.y);
  out.labels = { btn: cl ? cl.textContent : '', btnW: btn ? btn.w : null, micW: mic ? mic.w : null, txtW: txt ? txt.w : null };
  out.issues = issues;
  return out;
}
"""

def check_layout(page, tag, results, full=False):
    d = page.evaluate(LAYOUT_JS)
    results.append((tag, d))
    print('  [layout %s] appPct=%s issues=%s labels=%s' % (tag, d['appPct'], d['issues'], d['labels']), flush=True)
    return d

def run():
    httpd = serve()
    results = []
    ok_all = True
    with sync_playwright() as p:
        browser = launch(p, args=['--no-sandbox','--autoplay-policy=no-user-gesture-required','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
        for (w, h) in [(412, 900), (360, 740)]:
            ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, permissions=['microphone'])
            st = install_routes(ctx)
            page = ctx.new_page()
            errs = []
            page.on('pageerror', lambda e: errs.append(str(e)))
            page.goto('http://127.0.0.1:%d/talk.html?v=801m' % PORT, wait_until='domcontentloaded')
            page.wait_for_function('window.__talk && document.querySelector("#contBtn")', timeout=15000)
            page.wait_for_timeout(500)
            print('== %dx%d ==' % (w, h), flush=True)
            d0 = check_layout(page, '%dx%d 기본' % (w, h), results)

            # ① 연속 대화 버튼 클릭 → continuous true + 녹음 시작
            page.click('#contBtn')
            page.wait_for_timeout(700)
            s1 = page.evaluate('({c:__talk.state.continuous, rec:__talk.state.rec, label:document.querySelector("#contLabel").textContent, st:(document.querySelector("#contState")||{}).textContent||document.querySelector("#rekkiStatus").textContent, on:document.querySelector("#contBtn").classList.contains("on"), pressed:document.querySelector("#contBtn").getAttribute("aria-pressed"), cls:document.querySelector("#talkRoot").classList.contains("is-cont")})')
            print('  [① 켜기]', s1, flush=True)
            if not (s1['c'] and s1['rec'] and s1['label'] == '대화 중' and '연속 대화 중' in s1['st'] and s1['on'] and s1['pressed'] == 'true' and s1['cls']):
                ok_all = False; print('  FAIL ①', flush=True)
            d1 = check_layout(page, '%dx%d 연속대화 ON 녹음중' % (w, h), results)
            page.screenshot(path='%s/v801m_%dx%d_cont_on.png' % (SHOTS, w, h))

            # ② 가짜 음성 입력 → STT → 답변 → TTS 완료 → 450ms 뒤 자동 재녹음
            page.evaluate('''() => { const b = new Blob([new Uint8Array(2400)], {type:'audio/webm'}); __talk.recState.chunks.push(b); __talk.recState.heard = true; __talk.recState.maxRms = 0.05; }''')
            page.evaluate('__talk.stopRec("silence")')
            page.wait_for_function('document.querySelectorAll("#bubbles .tr-msg.user").length > 0', timeout=8000)
            # TTS 재생 끝난 뒤 자동 재녹음
            page.wait_for_function('__talk.state.rec === true && __talk.state.speaking === false && __talk.state.busy === false', timeout=12000)
            s2 = page.evaluate('({rec:__talk.state.rec, c:__talk.state.continuous, speaking:__talk.state.speaking, busy:__talk.state.busy, tts:%d, stt:%d, bubbles:[...document.querySelectorAll("#bubbles .tr-msg")].map(x=>x.className.replace("tr-msg ","")+":"+x.textContent.slice(0,30))})' % (st['tts_hits'], st['stt_hits']))
            print('  [② 자동 재녹음]', s2, flush=True)
            if not (s2['rec'] and s2['c'] and s2['stt'] >= 1 and s2['tts'] >= 1):
                ok_all = False; print('  FAIL ②', flush=True)

            # ③ 버튼 재클릭 → 깔끔히 종료
            page.click('#contBtn')
            page.wait_for_timeout(400)
            s3 = page.evaluate('({c:__talk.state.continuous, rec:__talk.state.rec, speaking:__talk.state.speaking, label:document.querySelector("#contLabel").textContent, on:document.querySelector("#contBtn").classList.contains("on")})')
            print('  [③ 끄기]', s3, flush=True)
            if not (s3['c'] is False and s3['rec'] is False and s3['speaking'] is False and s3['label'] == '레키와 대화' and s3['on'] is False):
                ok_all = False; print('  FAIL ③', flush=True)

            # ④ 무음(nospeech) 처리 — 조용히 다시 듣기, 3회째 안내 1줄 + 멈춤
            page.screenshot(path='%s/v801m_%dx%d_cont_off.png' % (SHOTS, w, h))
            page.click('#contBtn')
            page.wait_for_function('__talk.state.rec === true', timeout=6000)
            page.evaluate('__talk.recState.chunks = []; __talk.recState.maxRms = 0; __talk.recState.level = 0;')
            page.evaluate('__talk.stopRec("nospeech")')
            page.wait_for_timeout(600)
            n1 = page.evaluate('({silent:__talk.state.contSilent, c:__talk.state.continuous, sys:[...document.querySelectorAll("#bubbles .tr-msg.sys")].length})')
            page.wait_for_function('__talk.state.rec === true', timeout=6000)
            print('  [④ 무음 1회]', n1, '→ rec 재시작 OK', flush=True)
            if not (n1['silent'] == 1 and n1['c'] is True): ok_all = False; print('  FAIL ④-1', flush=True)
            for i in (2, 3):
                page.evaluate('__talk.recState.chunks = []; __talk.recState.maxRms = 0; __talk.recState.level = 0;')
                page.evaluate('__talk.stopRec("nospeech")')
                page.wait_for_timeout(500)
                if i == 2: page.wait_for_function('__talk.state.rec === true', timeout=6000)
            n3 = page.evaluate('({silent:__talk.state.contSilent, c:__talk.state.continuous, rec:__talk.state.rec, sys:[...document.querySelectorAll("#bubbles .tr-msg.sys")].map(x=>x.textContent)})')
            print('  [④ 무음 3회]', n3, flush=True)
            if not (n3['c'] is False and n3['rec'] is False and any('잠시 멈췄어요' in x for x in n3['sys'])):
                ok_all = False; print('  FAIL ④-3', flush=True)

            # ⑤ 말로 화면 크기 조절
            def cmd(text, wait=700):
                page.evaluate('t => { __talk.handleUserText(t, {via:"text"}); }', text)
                page.wait_for_timeout(wait)
                return page.evaluate('({size:document.querySelector("#talkRoot").getAttribute("data-size"), lock:__talk.state.sizeLock, frac:Math.round(document.querySelector("#appPane").getBoundingClientRect().height / (document.querySelector("#talkRoot").clientHeight||innerHeight) * 1000)/10, appH:Math.round(document.querySelector("#appPane").getBoundingClientRect().height), vh:innerHeight, cont:!!(document.querySelector("#contBtn") && getComputedStyle(document.querySelector("#contBtn")).display!=="none" && document.querySelector("#contBtn").getBoundingClientRect().height>0 && document.querySelector("#contBtn").getBoundingClientRect().bottom<=innerHeight+1), inp:(()=>{const r=document.querySelector("#inputBar").getBoundingClientRect(); return {y:Math.round(r.y), b:Math.round(r.bottom)}})(), head:getComputedStyle(document.querySelector(".tr-chat-head")).display, bub:getComputedStyle(document.querySelector("#bubbles")).display, last:([...document.querySelectorAll("#bubbles .tr-msg.ai")].pop()||{}).textContent||""})')

            r_full = cmd('전체 창 열어')
            print('  [⑤ 전체 창]', r_full, flush=True)
            dl = check_layout(page, '%dx%d 전체 창' % (w, h), results)
            page.screenshot(path='%s/v801m_%dx%d_full.png' % (SHOTS, w, h))
            if not (r_full['size'] == 'full' and r_full['frac'] >= 85 and r_full['cont'] and r_full['inp']['b'] <= h + 1 and r_full['head'] == 'none' and r_full['bub'] == 'none'):
                ok_all = False; print('  FAIL ⑤ full', flush=True)

            r_norm = cmd('화면 줄여 줘')
            print('  [⑤ 줄여(전체→기본)]', r_norm, flush=True)
            if not (r_norm['size'] == 'normal' and 54 <= r_norm['frac'] <= 62 and r_norm['head'] != 'none'):
                ok_all = False; print('  FAIL ⑤ shrink from full', flush=True)

            r_small = cmd('화면 줄여 줘')
            print('  [⑤ 줄여(기본→작게)]', r_small, flush=True)
            if not (r_small['size'] == 'small' and 33 <= r_small['frac'] <= 39):
                ok_all = False; print('  FAIL ⑤ shrink small', flush=True)

            r_big = cmd('화면 늘려 줘')
            print('  [⑤ 늘려]', r_big, flush=True)
            if not (r_big['size'] == 'big' and 74 <= r_big['frac'] <= 81):
                ok_all = False; print('  FAIL ⑤ big', flush=True)

            r_hide = cmd('화면 꺼 줘')
            print('  [⑤ 끄기]', r_hide, flush=True)
            if not (r_hide['size'] == 'hide' and r_hide['frac'] <= 1):
                ok_all = False; print('  FAIL ⑤ hide', flush=True)
            page.screenshot(path='%s/v801m_%dx%d_hide.png' % (SHOTS, w, h))

            r_show = cmd('화면 켜 줘')
            print('  [⑤ 켜기]', r_show, flush=True)
            if not (r_show['size'] == 'normal' and 54 <= r_show['frac'] <= 62 and r_show['inp']['b'] <= h + 1):
                ok_all = False; print('  FAIL ⑤ show', flush=True)

            r_big2 = cmd('화면 키워 줘')
            r_full2 = cmd('화면 늘려 줘')
            print('  [⑤ 늘려×2 → 전체]', r_big2['size'], r_full2['size'], flush=True)
            if not (r_full2['size'] == 'full'):
                ok_all = False; print('  FAIL ⑤ big→full', flush=True)

            r_orig = cmd('원래대로')
            print('  [⑤ 원래대로]', r_orig, flush=True)
            if not (r_orig['size'] == 'normal' and 54 <= r_orig['frac'] <= 62):
                ok_all = False; print('  FAIL ⑤ 원래대로', flush=True)

            # ⑥ 전체 창 + 연속 대화 동시에 — 하단 컨트롤이 살아 있고 자동 재녹음까지
            cmd('전체 창 열어', 300)
            page.click('#contBtn')
            page.wait_for_function('__talk.state.rec === true', timeout=6000)
            d6 = check_layout(page, '%dx%d 전체창+연속대화' % (w, h), results)
            page.evaluate('''() => { const b = new Blob([new Uint8Array(2400)], {type:'audio/webm'}); __talk.recState.chunks.push(b); __talk.recState.heard = true; __talk.recState.maxRms = 0.05; }''')
            page.evaluate('__talk.stopRec("silence")')
            page.wait_for_function('__talk.state.rec === true && __talk.state.speaking === false && __talk.state.busy === false', timeout=12000)
            d6b = check_layout(page, '%dx%d 전체창+연속대화 재녹음' % (w, h), results)
            page.screenshot(path='%s/v801m_%dx%d_full_cont.png' % (SHOTS, w, h))
            if d6['issues'] or d6b['issues']: ok_all = False; print('  FAIL ⑥ layout', flush=True)
            page.click('#contBtn')
            page.wait_for_timeout(300)
            cmd('원래대로', 500)

            # ⑦ 유튜브 상단 검색창(#ytForm) 제거 + 유튜브 화면에서 "임영웅 노래 틀어줘" 바로 검색·재생
            has_form = page.evaluate('!!document.querySelector("#ytForm")')
            print('  [⑦ ytForm 존재?]', has_form, flush=True)
            if has_form: ok_all = False; print('  FAIL ⑦ ytForm 남아있음', flush=True)
            page.evaluate('__talk.openView("youtube", {query:"유튜브 열어줘", raw:"유튜브 열어줘"})')
            page.wait_for_function('__talk.ytState.items.length > 0', timeout=8000)
            page.evaluate('__talk.handleUserText("임영웅 노래 틀어줘", {via:"voice"})')
            page.wait_for_function('__talk.ytState.kw.indexOf("임영웅") >= 0', timeout=8000)
            page.wait_for_timeout(600)
            y1 = page.evaluate('({q:__talk.ytState.q, kw:__talk.ytState.kw, view:__talk.state.view, src:(document.querySelector("#ytFrame")||{}).src||"", form:!!document.querySelector("#ytForm"), sub:(document.querySelector("#ytSub")||{}).textContent||"", ytHits:%d, playerY:Math.round(document.querySelector("#ytPlayerWrap").getBoundingClientRect().y), viewY:Math.round(document.querySelector("#appPane").getBoundingClientRect().y)})' % st.get('yt_hits', 0))
            print('  [⑦ 임영웅 노래 틀어줘]', y1, flush=True)
            if not ('임영웅' in y1['kw'] and y1['view'] == 'youtube' and 'youtube.com/embed' in y1['src'] and y1['form'] is False and '임영웅' in y1['sub']):
                ok_all = False; print('  FAIL ⑦ youtube in-view search', flush=True)
            page.screenshot(path='%s/v801m_%dx%d_youtube.png' % (SHOTS, w, h))
            # 다른 제어 명령이 우선 — 유튜브 화면에서 "화면 키워 줘" 는 검색하지 않고 크기만
            page.evaluate('__talk.handleUserText("화면 키워 줘", {via:"voice"})')
            page.wait_for_timeout(700)
            y2 = page.evaluate('({size:document.querySelector("#talkRoot").getAttribute("data-size"), kw:__talk.ytState.kw, ytHits:%d})' % st.get('yt_hits', 0))
            print('  [⑦ 유튜브 화면에서 화면 키워 줘]', y2, flush=True)
            if not (y2['size'] == 'big' and '임영웅' in y2['kw'] and y2['ytHits'] == y1['ytHits']):
                ok_all = False; print('  FAIL ⑦ priority', flush=True)
            page.evaluate('__talk.handleUserText("원래대로", {via:"voice"})')
            page.wait_for_timeout(600)

            if errs:
                ok_all = False; print('  PAGEERRORS:', errs, flush=True)
            ctx.close()

        # 360×740 전체 창 + 연속 대화 스크린샷(추가)
        browser.close()
    httpd.shutdown()
    print('\n=== RESULT:', 'ALL PASS' if ok_all else 'HAS FAIL', '===', flush=True)
    return 0 if ok_all else 1

if __name__ == '__main__':
    sys.exit(run())
