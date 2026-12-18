# -*- coding: utf-8 -*-
"""v801n 검증 — talk.html 말로 채팅방 글 지우기 + 손으로 누르는 [지우기] 버튼
   · 412×900 / 360×740 레이아웃(겹침 0 · 잘림 0) + 손바닥 레키 확대 상태
   · "채팅방 글 지워줘" · "챗팅방 글 삭제" · "다 없애" → 네트워크 없이 즉시 전체 삭제
   · [지우기] 버튼 클릭 → 동일하게 삭제
   · 지우고 나면 안내 1줄 + 기본 추천 칩 3개만 남고, 연속 대화(state.continuous)는 계속 이어짐
   · 생각 중(느린 답변 대기)에 지워도 늦은 답이 다시 뜨지 않음
"""
import os, sys, json, time, threading, functools, http.server, socketserver, struct
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _pw import launch
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8792
NOTICE = '채팅방 글을 깨끗이 지웠어요!'
DEFAULT_CHIPS = ['CCTV 보여줘', '매송 IC에서 천안 IC까지', '표준 요금표 띄워줘']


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
    state = {'intent_hits': 0, 'tts_hits': 0, 'slow_hits': 0, 'stt_hits': 0, 'stt_text': '안녕 레키', 'ai_reply': '말풍선 테스트 답장이에요.'}
    def handler(route):
        url = route.request.url
        post = ''
        try: post = route.request.post_data or ''
        except Exception: pass
        if '/api/stt' in url:
            state['stt_hits'] += 1
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'text': state['stt_text']}))
        elif '/api/intent' in url:
            state['intent_hits'] += 1
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'intent': 'chat', 'command': ''}))
        elif '/api/tts' in url:
            state['tts_hits'] += 1
            route.fulfill(status=200, content_type='audio/wav', body=WAV)
        elif '/api/mem' in url:
            route.fulfill(status=200, content_type='application/json', body='{"ok":true}')
        elif url.rstrip('/').endswith('workers.dev'):
            if '느려' in post:
                state['slow_hits'] += 1
                time.sleep(1.3)
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'reply': state['ai_reply'], 'intent': 'chat', 'followups': []}))
        else:
            route.fulfill(status=200, content_type='application/json', body='{"ok":true}')
    ctx.route('https://rekka-ai-proxy.mokis6440.workers.dev/**', handler)
    return state


LAYOUT_JS = r"""
() => {
  const vw = innerWidth, vh = innerHeight;
  const show = el => { if (!el) return false; const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
  const box = el => { if (!el || !show(el)) return null; const r = el.getBoundingClientRect(); return {x:Math.round(r.x*10)/10,y:Math.round(r.y*10)/10,w:Math.round(r.width*10)/10,h:Math.round(r.height*10)/10,b:Math.round(r.bottom*10)/10,r:Math.round(r.right*10)/10}; };
  const clear = box(document.querySelector('#clearChatBtn'));
  const eq = box(document.querySelector('#eq'));
  const head = box(document.querySelector('.tr-chat-head'));
  const title = box(document.querySelector('.tr-chat-title'));
  const rekki = box(document.querySelector('#rekkiBadge'));
  const bub = box(document.querySelector('#bubbles'));
  const inp = box(document.querySelector('#inputBar'));
  const overlap = (a, b) => !!(a && b && Math.min(a.r, b.r) - Math.max(a.x, b.x) > 0.5 && Math.min(a.b, b.b) - Math.max(a.y, b.y) > 0.5);
  const issues = [];
  const cb = document.querySelector('#clearChatBtn');
  if (!cb) issues.push('missing #clearChatBtn');
  if (cb && !show(cb)) issues.push('clear button hidden');
  if (cb && cb.innerText.replace(/\s+/g, '') !== '지우기') issues.push('label=' + cb.innerText);
  if (clear && eq && overlap(clear, eq)) issues.push('clear overlaps eq');
  if (clear && title && overlap(clear, title)) issues.push('clear overlaps title');
  if (clear && rekki && overlap(clear, rekki)) issues.push('clear overlaps rekki');
  if (eq && title && overlap(eq, title)) issues.push('eq overlaps title');
  if (clear && rekki && clear.x < rekki.r - 0.5) issues.push('clear left of rekki');
  if (clear && head && (clear.r > head.r + 0.5 || clear.b > head.b + 0.5 || clear.x < head.x - 0.5 || clear.y < head.y - 0.5)) issues.push('clear outside head');
  if (clear && (clear.r > vw + 0.5 || clear.x < -0.5 || clear.y < -0.5 || clear.b > vh + 0.5)) issues.push('clear outside viewport');
  if (clear && clear.w < 34) issues.push('clear too narrow ' + clear.w);
  if (clear && clear.h < 24) issues.push('clear too short ' + clear.h);
  if (title && title.w < 24) issues.push('title squeezed ' + title.w);
  if (clear) {
    const r = cb.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    if (!hit || !hit.closest('#clearChatBtn')) issues.push('clear not tappable: ' + (hit ? hit.tagName + '.' + hit.className : 'none'));
  }
  if (bub && bub.h < 90) issues.push('bubbles too short ' + bub.h);
  if (inp && inp.b > vh + 0.5) issues.push('inputbar below viewport');
  const docOver = document.documentElement.scrollHeight - document.documentElement.clientHeight;
  if (docOver > 1) issues.push('doc overflow ' + docOver);
  return { vw, vh, clear, eq, head, title, rekki, bub, inp, palm: !!(rekki && document.querySelector('#rekkiBadge').classList.contains('is-palm')), issues };
}
"""

CHAT_JS = r"""
() => ({
  msgs: document.querySelectorAll('#bubbles .tr-msg').length,
  user: document.querySelectorAll('#bubbles .tr-msg.user').length,
  ai: [...document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')].map(e => e.innerText.trim()),
  sys: [...document.querySelectorAll('#bubbles .tr-msg.sys .tr-bub')].map(e => e.innerText.trim()),
  chips: [...document.querySelectorAll('#bubbles .tr-qchip')].map(e => e.innerText.trim()),
  history: window.__talk.state.history.length,
  turns: window.__talk.state.turns,
  busy: window.__talk.state.busy, thinking: window.__talk.state.thinking, speaking: window.__talk.state.speaking, rec: window.__talk.state.rec,
  cont: window.__talk.state.continuous,
  status: (document.querySelector('#rekkiStatus') || {}).textContent || '',
  pending: !!document.querySelector('#bubbles .tr-msg.pending')
})
"""


def chat_state(page):
    return page.evaluate(CHAT_JS)


def check_layout(page, tag, results):
    d = page.evaluate(LAYOUT_JS)
    results.append((tag, d))
    print('  [layout %s] palm=%s clear=%s issues=%s' % (tag, d['palm'], d['clear'], d['issues']), flush=True)
    return d


def run():
    httpd = serve()
    results = []
    fails = []
    def expect(cond, msg):
        if cond:
            print('  PASS', msg, flush=True)
        else:
            fails.append(msg)
            print('  FAIL', msg, flush=True)

    with sync_playwright() as p:
        browser = launch(p, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                  '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        for (w, h) in [(412, 900), (360, 740)]:
            ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, permissions=['microphone'], locale='ko-KR')
            st = install_routes(ctx)
            page = ctx.new_page()
            errs = []
            page.on('pageerror', lambda e: errs.append(str(e)))
            print('== %dx%d ==' % (w, h), flush=True)
            page.goto('http://127.0.0.1:%d/talk.html?v=801n3' % PORT, wait_until='domcontentloaded')
            page.wait_for_function('window.__talk && document.querySelector("#clearChatBtn")', timeout=15000)
            page.wait_for_timeout(500)

            # 0) 레이아웃 기본
            d0 = check_layout(page, '%dx%d 기본' % (w, h), results)
            expect(not d0['issues'], '%dx%d 기본 레이아웃 겹침/잘림 0' % (w, h))
            expect(('talk-mode.js?v=801n3' in page.content()) and ('talk-mode.css?v=801n3' in page.content()), '캐시 쿼리 v=801n3')

            # 0-1) 손바닥 레키 확대 상태에서도 겹침 0
            page.click('#rekkiBadge')
            page.wait_for_timeout(250)
            dp = check_layout(page, '%dx%d 손바닥 레키' % (w, h), results)
            expect(dp['palm'] and not dp['issues'], '%dx%d 손바닥 확대에서도 겹침 0' % (w, h))
            page.evaluate('__talk.state.touchUntil = 0; document.querySelector("#rekkiBadge").classList.remove("is-palm");')

            # 1) 말 매칭 표 — 즉시(네트워크 없이) 매칭되어야 하는 말 / 양보해야 하는 말
            m = page.evaluate('''() => {
              const pos = ["채팅방 글 지워줘","챗팅방 글 삭제","대화 지워","채팅 삭제","글 다 지워","말풍선 지워","대화방 비워","대화 초기화","글 없애","다 없애","다 없애줘","모두 지워","채팅방 글 다 없애","지워 채팅방","지워줘","삭제해줘","없애","없애줘","비워줘","초기화","채팅 지워줘","대화 삭제해줘"];
              const neg = ["화면 없애","화면 꺼 줘","화면 줄여 줘","전체 창 열어","CCTV 보여줘","매송 IC에서 천안 IC까지","유튜브 열어줘","네이버 검색","대화 내용 알려줘","글 잘 써줘","표준 요금표 띄워줘","안녕 레키"];
              return { pos_ok: pos.filter(x => window.__talk.matchChatClearCmd(x)), pos_all: pos, neg_bad: neg.filter(x => window.__talk.matchChatClearCmd(x)), neg_all: neg };
            }''')
            expect(len(m['pos_ok']) == len(m['pos_all']), '지우기 표현 전부 매칭: %s' % (m['pos_ok'],))
            expect(len(m['neg_bad']) == 0, '다른 명령과 안 겹침(양보): %s' % (m['neg_bad'],))

            # 2) 초기 인사 말풍선 확인 → "채팅방 글 지워줘" 로 지우기 (네트워크 0)
            c_init = chat_state(page)
            expect(c_init['msgs'] == 1 and len(c_init['ai']) == 1 and c_init['ai'][0].startswith('안녕하세요 사장님') and c_init['chips'] == DEFAULT_CHIPS, '처음 인사 + 기본 칩 3개')
            int0 = st['intent_hits']
            page.evaluate('window.__talk.handleUserText("채팅방 글 지워줘", {via:"voice"})')
            page.wait_for_timeout(250)
            c1 = chat_state(page)
            print('  after "채팅방 글 지워줘":', json.dumps(c1, ensure_ascii=False), flush=True)
            expect(c1['msgs'] == 1 and c1['ai'] == [NOTICE] and c1['chips'] == DEFAULT_CHIPS, '"채팅방 글 지워줘" → 안내 1줄 + 칩 3개만')
            expect(c1['user'] == 0 and c1['sys'] == [], '지운 뒤 내/시스템 말풍선 없음')
            expect(c1['history'] == 0 and c1['turns'] == 0, '대화 기록 배열(state.history) 비움')
            expect(st['intent_hits'] == int0, '/api/intent 호출 0 (네트워크 지연 없음)')
            expect('비웠어요' in c1['status'], '상태 문구: ' + c1['status'])
            page.screenshot(path='%s/v801n_%dx%d_after_cmd1.png' % (SHOTS, w, h))

            # 3) 대화 몇 개 쌓은 뒤 "챗팅방 글 삭제"
            page.evaluate('window.__talk.handleUserText("안녕 레키")')
            page.wait_for_function('document.querySelectorAll("#bubbles .tr-msg.user").length >= 1', timeout=5000)
            page.wait_for_timeout(350)
            c_fill = chat_state(page)
            expect(c_fill['msgs'] >= 3 and c_fill['history'] >= 2, '대화 채움(말풍선 %d · 기록 %d)' % (c_fill['msgs'], c_fill['history']))
            page.evaluate('window.__talk.handleUserText("챗팅방 글 삭제", {via:"voice"})')
            page.wait_for_timeout(250)
            c2 = chat_state(page)
            print('  after "챗팅방 글 삭제":', json.dumps(c2, ensure_ascii=False), flush=True)
            expect(c2['msgs'] == 1 and c2['ai'] == [NOTICE] and c2['chips'] == DEFAULT_CHIPS and c2['history'] == 0 and not c2['speaking'], '"챗팅방 글 삭제" → 즉시 깨끗이')

            # 4) 다시 채운 뒤 "다 없애"
            page.evaluate('window.__talk.handleUserText("안녕 레키")')
            page.wait_for_function('document.querySelectorAll("#bubbles .tr-msg.user").length >= 1', timeout=5000)
            page.wait_for_timeout(250)
            page.evaluate('window.__talk.handleUserText("다 없애", {via:"voice"})')
            page.wait_for_timeout(250)
            c3 = chat_state(page)
            print('  after "다 없애":', json.dumps(c3, ensure_ascii=False), flush=True)
            expect(c3['msgs'] == 1 and c3['ai'] == [NOTICE] and c3['chips'] == DEFAULT_CHIPS and c3['history'] == 0, '"다 없애" → 즉시 깨끗이')

            # 5) [지우기] 버튼 클릭
            page.evaluate('window.__talk.handleUserText("안녕 레키")')
            page.wait_for_function('document.querySelectorAll("#bubbles .tr-msg.user").length >= 1', timeout=5000)
            page.wait_for_timeout(250)
            before = chat_state(page)
            expect(before['msgs'] >= 3, '버튼 누르기 전 말풍선 %d개' % before['msgs'])
            page.click('#clearChatBtn')
            page.wait_for_timeout(250)
            c4 = chat_state(page)
            print('  after [지우기] click:', json.dumps(c4, ensure_ascii=False), flush=True)
            expect(c4['msgs'] == 1 and c4['ai'] == [NOTICE] and c4['chips'] == DEFAULT_CHIPS and c4['history'] == 0, '[지우기] 버튼 → 말과 똑같이 깨끗이')
            page.screenshot(path='%s/v801n_%dx%d_after_btn.png' % (SHOTS, w, h))

            # 6) 연속 대화 켜진 상태에서 지우기 → 연속 대화 계속 이어짐(자동 재녹음)
            page.click('#contBtn')
            page.wait_for_timeout(700)
            cont0 = chat_state(page)
            expect(cont0['cont'] and cont0['rec'], '연속 대화 ON · 듣는 중')
            page.evaluate('window.__talk.handleUserText("채팅방 글 지워줘", {via:"voice"})')
            page.wait_for_timeout(1200)
            cont1 = chat_state(page)
            print('  after clear in continuous:', json.dumps(cont1, ensure_ascii=False), flush=True)
            expect(cont1['cont'] and cont1['rec'], '지운 뒤에도 연속 대화 유지 · 자동으로 다시 듣기 재진입')
            expect(cont1['msgs'] == 1 and cont1['ai'] == [NOTICE] and cont1['chips'] == DEFAULT_CHIPS, '연속 대화 중에도 깨끗이 지워짐')
            expect('연속 대화 중' in cont1['status'], '상태 문구 연속 대화 유지: ' + cont1['status'])
            d1 = check_layout(page, '%dx%d 연속대화 ON' % (w, h), results)
            expect(not d1['issues'], '%dx%d 연속대화 ON 레이아웃 겹침 0' % (w, h))
            page.screenshot(path='%s/v801n_%dx%d_cont_after_clear.png' % (SHOTS, w, h))
            page.click('#contBtn')
            page.wait_for_timeout(400)
            cont2 = chat_state(page)
            expect((not cont2['cont']) and (not cont2['rec']), '연속 대화 끄기')

            # 7) 생각 중(느린 답변 대기)에 [지우기] → 늦은 답이 다시 뜨지 않음
            page.evaluate('() => { window.__talk.handleUserText("느려도 대답해 줘"); return 1; }')
            page.wait_for_timeout(200)
            mid = chat_state(page)
            print('  slow mid:', json.dumps({k: mid[k] for k in ('msgs','user','busy','thinking','pending')}, ensure_ascii=False), flush=True)
            page.click('#clearChatBtn')
            page.wait_for_timeout(1900)
            c5 = chat_state(page)
            print('  after slow clear:', json.dumps(c5, ensure_ascii=False), flush=True)
            expect(st['slow_hits'] >= 1, '느린 답변 요청이 실제로 떠 있었음')
            expect(c5['msgs'] == 1 and c5['ai'] == [NOTICE] and c5['chips'] == DEFAULT_CHIPS and not c5['busy'] and not c5['thinking'] and not c5['speaking'], '생각 중 지워도 늦은 답이 다시 뜨지 않음')

            # 8) STT 프롬프트 환각 필터 (v801n2)
            hres = page.evaluate("""() => {
              const f = window.__talk.isSttHallucination;
              const bad = [
                "렉카연대 24시 긴급출동, 레키, 렉카, 견인, 구난, 구난동의서, 표준요금계산서, 요금, 견적, 출동, 윈치, 크레인, 하체작업, 프로펠러, 액슬, 적재, 캠프 하차, 할증, 야간, 톤, 트레일러",
                "렉카연대 24시 긴급출동, 레키",
                "윈치, 크레인, 하체작업, 프로펠러",
                "구난동의서, 표준요금계산서, 요금, 견적, 출동"
              ];
              const good = ["채팅방 글 지워줘", "안녕 레키", "유튜브에서 임영웅 틀어줘", "매송 IC에서 천안 IC까지", "표준 요금표 띄워줘", "견적서 하나 만들어줘"];
              return { bad_ok: bad.filter(f), bad_all: bad, good_bad: good.filter(f), good_all: good };
            }""")
            expect(len(hres['bad_ok']) == len(hres['bad_all']), 'STT 프롬프트 환각 문장 전부 걸러냄')
            expect(len(hres['good_bad']) == 0, '정상 발화는 환각으로 안 걸림: %s' % (hres['good_bad'],))

            # 8-1) 일반 모드: /api/stt 가 프롬프트 환각을 돌려주면 발화로 처리하지 않음
            st['stt_text'] = '렉카연대 24시 긴급출동, 레키, 렉카, 견인, 구난, 구난동의서, 표준요금계산서, 요금, 견적, 출동, 윈치, 크레인, 하체작업, 프로펠러, 액슬, 적재, 캠프 하차, 할증, 야간, 톤, 트레일러'
            page.evaluate('() => { window.__talk.clearChatRoom(); return 1; }')
            page.wait_for_timeout(120)
            stt0 = st['stt_hits']
            page.evaluate('window.__talk.transcribe(new Blob([new Uint8Array(2400)], {type:"audio/webm"}))')
            page.wait_for_timeout(600)
            ch = chat_state(page)
            print('  after hallucination STT:', json.dumps(ch, ensure_ascii=False), flush=True)
            last = page.evaluate('window.__talkLastStt')
            expect(st['stt_hits'] == stt0 + 1, '/api/stt 응답을 실제로 받아 확인')
            expect(ch['user'] == 0 and ch['ai'] == [NOTICE, '잘 못 들었어요. 다시 한 번 말씀해 주시겠어요?'], '환각 응답을 발화로 처리하지 않음(일반 모드: 잘 못 들었어요)')
            expect(bool(last and last.get('hallucination')), '__talkLastStt.hallucination = true')

            # 8-2) /api/stt 정상 텍스트 "채팅방 글 지워줘" → 즉시 지우기 동작
            st['stt_text'] = '채팅방 글 지워줘'
            page.evaluate('window.__talk.transcribe(new Blob([new Uint8Array(2400)], {type:"audio/webm"}))')
            page.wait_for_timeout(500)
            ch2 = chat_state(page)
            print('  after normal STT clear:', json.dumps(ch2, ensure_ascii=False), flush=True)
            expect(ch2['msgs'] == 1 and ch2['ai'] == [NOTICE] and ch2['chips'] == DEFAULT_CHIPS and ch2['history'] == 0, 'STT "채팅방 글 지워줘" → 채팅방 지우기 실행')

            # 8-3) 연속 대화 중 환각이면 말풍선 없이 조용히 다음 듣기로 복귀
            page.click('#contBtn')
            page.wait_for_timeout(600)
            page.evaluate('() => { if (window.__talk.state.rec) window.__talk.stopRec("cancel"); return 1; }')
            page.wait_for_timeout(150)
            before_h = chat_state(page)
            st['stt_text'] = '윈치, 크레인, 하체작업, 프로펠러'
            page.evaluate('window.__talk.transcribe(new Blob([new Uint8Array(2400)], {type:"audio/webm"}))')
            page.wait_for_timeout(1000)
            ch3 = chat_state(page)
            print('  continuous hallucination:', json.dumps(ch3, ensure_ascii=False), flush=True)
            expect(ch3['cont'] and ch3['rec'], '연속 대화 중 환각 → 조용히 다음 듣기 복귀')
            expect(ch3['msgs'] == before_h['msgs'] and ch3['ai'] == before_h['ai'], '환각일 때 말풍선 추가 없음')
            page.click('#contBtn')
            page.wait_for_timeout(400)

            # 9) 무음 과다 전송 방지: nospeech + maxRms 0.007(heard=false) → /api/stt 호출 0
            page.evaluate('() => { window.__talk.clearChatRoom(); return 1; }')
            page.wait_for_timeout(150)
            stt1 = st['stt_hits']
            page.evaluate("""() => {
              const t = window.__talk, rs = t.recState;
              t.state.rec = true; rs.heard = false; rs.maxRms = 0.007; rs.level = 0.007;
              rs.chunks = [new Blob([new Uint8Array(2400)], {type:'audio/webm'})]; rs.mime = 'audio/webm';
              rs.stopping = false; rs.reason = 'nospeech';
              t.stopRec('nospeech');
              return 1;
            }""")
            page.wait_for_timeout(400)
            ch4 = chat_state(page)
            print('  after nospeech silent:', json.dumps(ch4, ensure_ascii=False), flush=True)
            expect(st['stt_hits'] == stt1, 'nospeech · heard=false 녹음은 /api/stt 로 보내지 않음(stt_hits 그대로)')
            expect('녹음된 소리가 없어요' in ch4['sys'], '일반 모드 무음 안내 1줄만 표시')
            expect(ch4['user'] == 0, '무음이 발화로 처리되지 않음')

            # 10) 말이 잡힌 녹음(heard=true, silence)은 정상 전송
            page.evaluate('() => { window.__talk.clearChatRoom(); return 1; }')
            page.wait_for_timeout(120)
            st['stt_text'] = '안녕 레키'
            stt2 = st['stt_hits']
            page.evaluate("""() => {
              const t = window.__talk, rs = t.recState;
              t.state.rec = true; rs.heard = true; rs.maxRms = 0.05; rs.level = 0.04;
              rs.chunks = [new Blob([new Uint8Array(2400)], {type:'audio/webm'})]; rs.mime = 'audio/webm';
              rs.stopping = false; rs.reason = 'silence';
              t.stopRec('silence');
              return 1;
            }""")
            page.wait_for_timeout(800)
            ch5 = chat_state(page)
            print('  after heard silence STT:', json.dumps({k: ch5[k] for k in ('msgs','user','ai','stt_ok')}, ensure_ascii=False) if 'stt_ok' in ch5 else json.dumps(ch5, ensure_ascii=False), flush=True)
            expect(st['stt_hits'] == stt2 + 1, 'heard=true 녹음은 /api/stt 로 정상 전송')
            expect(ch5['user'] >= 1, '실제 발화(안녕 레키)는 정상 처리')
            # 정리: 채팅방 비우기
            page.evaluate('window.__talk.handleUserText("채팅방 글 지워줘", {via:"voice"})')
            page.wait_for_timeout(200)

            # 8) 마지막 레이아웃
            d2 = check_layout(page, '%dx%d 최종' % (w, h), results)
            expect(not d2['issues'], '%dx%d 최종 레이아웃 겹침 0' % (w, h))
            expect(len(errs) == 0, 'pageerror 0: %s' % (errs,))
            page.screenshot(path='%s/v801n_%dx%d_final.png' % (SHOTS, w, h))
            ctx.close()
        browser.close()
    httpd.shutdown()
    print('\n==== SUMMARY v801n ====', flush=True)
    print('PASS' if not fails else 'FAIL(%d)' % len(fails), flush=True)
    for f in fails:
        print(' - ' + f)
    return 0 if not fails else 1


if __name__ == '__main__':
    sys.exit(run())
