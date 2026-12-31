# -*- coding: utf-8 -*-
"""verify_v919.py — v919 (④ ★ 56·125~127) 멀티 AI 병렬 판독 카드 로컬 검증
   규격: 412×915 · 360×700 · 1280×720
   미리보기 PNG: shots/v919_preview/  (01_multi_vision_parallel_412.png · 02_multi_doc_compare_412.png)
   사용: python3 verify_v919.py [worktree]
   · 실제 외부 호출 0 — /api/multi-vision · /api/multi-doc 는 verify_fixtures/*.json (실제 라우터 mock 응답)으로 응답
"""
import os, sys, json, time, re, threading, functools, http.server, socketserver, shutil
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
os.environ.setdefault('TMPDIR', '/workspace/tmp/v919_tmp')
os.makedirs('/workspace/tmp/v919_tmp', exist_ok=True)
from playwright.sync_api import sync_playwright

HERE = sys.argv[1] if len(sys.argv) > 1 else '/workspace/tmp/wt-v919-multi-ai'
OUT = os.path.join(HERE, 'shots', 'v919_preview')
os.makedirs(OUT, exist_ok=True)
FIX_DIR = os.path.join(HERE, 'verify_fixtures')
RESULT_JSON = os.path.join(HERE, 'verify_result_v919.json')

def load_fix(name):
    with open(os.path.join(FIX_DIR, name), 'r', encoding='utf-8') as f:
        return json.load(f)

FIX_VISION = load_fix('v919_vision_mock.json')
FIX_PARTIAL = load_fix('v919_vision_partial_mock.json')
FIX_PLATE = load_fix('v919_vision_plate_mock.json')
FIX_DOC = load_fix('v919_doc_mock.json')

TILE = None
try:
    from PIL import Image
    p = '/workspace/tmp/v919_tmp/_tile.png'
    if not os.path.exists(p):
        Image.new('RGB', (64, 64), (176, 208, 236)).save(p, 'PNG')
    TILE = open(p, 'rb').read()
except Exception:
    TILE = b''

CORS_H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
          'Access-Control-Allow-Headers': '*', 'Access-Control-Max-Age': '600'}

MOCK_LOG = []   # 서버로 간 요청(검증용)


def handle(route):
    req = route.request
    url = req.url
    if url.startswith('http://127.0.0.1'):
        return route.continue_()
    if req.method == 'OPTIONS':
        return route.fulfill(status=204, headers=CORS_H, body='')
    if '/api/multi-vision' in url:
        try:
            body = json.loads(req.post_data or '{}')
        except Exception:
            body = {}
        MOCK_LOG.append({'api': 'multi-vision', 'body': body})
        cat = str(body.get('category') or '')
        q = str(body.get('query') or body.get('q') or '')
        if cat == 'plate':
            fix = FIX_PLATE
        elif str(body.get('__mock') or '') == 'partial' or '부분실패' in q:
            fix = FIX_PARTIAL
        else:
            fix = FIX_VISION
        return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS_H,
                             body=json.dumps(fix, ensure_ascii=False))
    if '/api/vision' in url:
        try:
            body = json.loads(req.post_data or '{}')
        except Exception:
            body = {}
        MOCK_LOG.append({'api': 'vision', 'body': body})
        if body.get('multi'):
            return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS_H,
                                 body=json.dumps(FIX_VISION, ensure_ascii=False))
        return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS_H,
                             body=json.dumps({'ok': True, 'result': {'category': 'everyday', 'summary': '단일 판독'}}, ensure_ascii=False))
    if '/api/multi-doc' in url:
        try:
            body = json.loads(req.post_data or '{}')
        except Exception:
            body = {}
        MOCK_LOG.append({'api': 'multi-doc', 'body': body})
        return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS_H,
                             body=json.dumps(FIX_DOC, ensure_ascii=False))
    if '/api/dispatch/list' in url:
        return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS_H,
                             body=json.dumps({'ok': True, 'items': [], 'count': 0}, ensure_ascii=False))
    if '/api/dispatch/status' in url:
        return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS_H, body='{"ok":true}')
    if 'tile.openstreetmap' in url or 'arcgisonline' in url or 'basemaps.cartocdn' in url:
        return route.fulfill(status=200, content_type='image/png', headers=CORS_H, body=TILE or b'')
    if 'nominatim' in url:
        return route.fulfill(status=200, content_type='application/json', headers=CORS_H, body='[]')
    if 'mockcam.test' in url and TILE:
        return route.fulfill(status=200, content_type='image/png', headers=CORS_H, body=TILE)
    return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS_H,
                         body=json.dumps({'ok': True, 'items': [], 'reply': '모의 답변', 'intent': 'chat', 'tool': 'none', 'command': '',
                                          'params': {}, 'confidence': 1, 'needs_confirm': False, 'candidates': [], 'fallback': False,
                                          'city': '경기도', 'gu': '시흥시', 'name': '목감동'}, ensure_ascii=False))


def init_script():
    return ("try{localStorage.setItem('rk_prelaunch_ok','4984');localStorage.setItem('rk_intro_seen_v1','1');"
            "localStorage.setItem('rk_admin_key_v1','4984');"
            "localStorage.removeItem('rk882_engine_v1');localStorage.removeItem('rk834_home_widgets_v1');"
            "localStorage.removeItem('rk_talk_favs_v1');localStorage.removeItem('rk101_profile_v1');"
            "localStorage.setItem('rk866_alert_on_v1','0');"
            "}catch(e){}")


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


class Srv(socketserver.ThreadingTCPServer):
    daemon_threads = True
    allow_reuse_address = True
    def handle_error(self, *a): pass


srv = Srv(('127.0.0.1', 0), functools.partial(Q, directory=HERE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = 'http://127.0.0.1:%d/talk.html?v=919verify' % PORT
UA_AND = 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required',
        '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream']

R = []
SHOTS = []


def check(name, ok, detail=''):
    R.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:600]})
    print(('  ok   ' if ok else '  FAIL ') + name + ('' if ok else '  -> ' + str(detail)[:420]), flush=True)
    return ok


def mk(br, w, h):
    mobile = w < 900
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=mobile, is_mobile=mobile,
                         user_agent=(UA_AND if mobile else None), geolocation={'latitude': 37.3868, 'longitude': 126.8635},
                         permissions=['geolocation'], locale='ko-KR', timezone_id='Asia/Seoul', color_scheme='light')
    ctx.add_init_script(init_script())
    ctx.route('**/*', handle)
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)[:300]))
    pg.on('console', lambda m: errs.append('console.error: ' + m.text[:260]) if m.type == 'error' else None)
    pg.goto(BASE, wait_until='load', timeout=90000)
    pg.wait_for_function("()=>!!window.__talk && !!window.__rkV918 && !!window.__rkV919 && !document.getElementById('rkBootCurtain')", timeout=90000)
    pg.wait_for_timeout(1200)
    return ctx, pg, errs


def shot(pg, name):
    p = os.path.join(OUT, name)
    pg.screenshot(path=p)
    SHOTS.append(name)
    return p


def st(pg):
    return pg.evaluate("()=>window.__rkV919.state()")


def vis(pg):
    return pg.evaluate("()=>{ const r=document.getElementById('rkV919'); if(!r||r.hidden) return null; const b=r.getBoundingClientRect(); return {x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height)}; }")


def geom(pg):
    return pg.evaluate("""()=>{ const r=document.getElementById('rkV919'); const b=r?r.getBoundingClientRect():null;
      const body=document.getElementById('rkV919Body');
      const chips=[...document.querySelectorAll('#rkV919 .rk919-chip')].map(c=>{const q=c.getBoundingClientRect(); return {x:Math.round(q.x),y:Math.round(q.y),w:Math.round(q.width),h:Math.round(q.height),r:Math.round(q.right),b:Math.round(q.bottom),sw:c.scrollWidth,cw:c.clientWidth,txt:c.textContent.replace(/\\s+/g,' ').trim()};});
      const inner=document.querySelector('#rkV919 .rk919-inner'); const ib=inner?inner.getBoundingClientRect():null;
      return {vw:innerWidth, vh:innerHeight, sw:document.documentElement.scrollWidth, bodySw:body?body.scrollWidth:0, bodyCw:body?body.clientWidth:0,
        card:b?{x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height)}:null,
        inner: ib?{x:Math.round(ib.x),w:Math.round(ib.width)}:null, chips}; }""")


def open_vision(pg, payload=None):
    p = payload or {'image': 'data:image/png;base64,iVBORw0KGgo=', 'category': 'cargo', 'query': '차에 실린 적재물이 뭐야?'}
    pg.evaluate("(p)=>window.__rkV919.vision(p)", p)
    pg.wait_for_function("()=>{ const s=window.__rkV919.state(); return s.open && !s.loading && s.agents.length>0; }", timeout=15000)
    pg.wait_for_timeout(350)


def open_doc(pg, payload=None):
    p = payload or {'prompt': '5톤 견인 요금 120,000원에 부가세 10%를 붙이면 합계가 얼마야?', 'mode': 'calc'}
    pg.evaluate("(p)=>window.__rkV919.doc(p)", p)
    pg.wait_for_function("()=>{ const s=window.__rkV919.state(); return s.open && !s.loading && s.view==='doc' && s.agents.length>0; }", timeout=15000)
    pg.wait_for_timeout(350)


# ══════════════════════════════════════════════════════════════════════════════
#  A. 412×915 — 비전 병렬 카드 + LIFO + 부분 실패 + 번호판 배지 + 문서 비교 + 미리보기 01·02
# ══════════════════════════════════════════════════════════════════════════════
def run_412(br):
    print('\n== 412×915 멀티 AI 병렬 판독 카드 (125·126·127) ==', flush=True)
    P = '[412] '
    ctx, pg, errs = mk(br, 412, 915)
    try:
        # 0. 모듈 로드
        m = pg.evaluate("()=>({v:window.__rkV919.ver, api:window.__rkV919.API, hasCss:!!document.querySelector('link[href*=\"rk-v919-multi-ai.css\"]'), hasJs:!!document.querySelector('script[src*=\"rk-v919-multi-ai.js\"]')})")
        check(P + '0-1 rk-v919-multi-ai.js/.css 로드 · __rkV919 ver 919', m['v'] == '919' and m['hasCss'] and m['hasJs'], m)

        # 1. 비전 병렬 카드 (126) — 적재물 3 AI
        open_vision(pg)
        s = st(pg)
        check(P + '126-1 open · view=vision · ok=true · 적재물 카테고리(수동)', s['open'] and s['view'] == 'vision' and s['ok'] and s['category'] == 'cargo' and '적재물' in s['categoryLabel'], s)
        check(P + '126-2 병렬 AI 3개 = Gemini · GPT · Claude (모두 성공)', [a['ai'] for a in s['agents']] == ['Gemini', 'GPT', 'Claude'] and all(a['ok'] for a in s['agents']), s['agents'])
        check(P + '126-3 각 AI ₩원 · X.X초 — Gemini ₩1·1.5초 / GPT ₩4·1.8초 / Claude ₩15·2.1초',
              [a['krwText'] for a in s['agents']] == ['₩1', '₩4', '₩15'] and [round(a['seconds'], 1) for a in s['agents']] == [1.5, 1.8, 2.1], [(a['krwText'], a['seconds']) for a in s['agents']])
        check(P + '126-4 통합 요약 = "3개 AI 통합(Gemini · GPT · Claude)" · 의견 일치', '3개 AI 통합' in s['summary'] and '의견 일치' in s['summary'], s['summary'])
        check(P + '126-5 합계 ₩20 · 카테고리 자동/수동 표시', s['costKrwText'] == '₩20', s['costKrwText'])
        check(P + '125-1 Gemini 무료등급 주의 배지 응답 메타데이터에 포함', '무료 등급' in s['privacyBadge'] and '민감정보' in s['privacyBadge'], s['privacyBadge'])

        # DOM — 칩·요약·배지
        dom = pg.evaluate("""()=>{ const r=document.getElementById('rkV919');
          const chips=[...r.querySelectorAll('.rk919-chip')].map(c=>({txt:c.textContent.replace(/\\s+/g,' ').trim(), meta:(c.querySelector('.rk919-chip-meta')||{}).textContent||'', ai:(c.querySelector('.rk919-ai')||{}).textContent||'', fail:c.classList.contains('is-fail'), free:!!c.querySelector('.rk919-free'), right:Math.round(c.getBoundingClientRect().right)}));
          const tags=[...r.querySelectorAll('.rk919-tag')].map(x=>x.textContent.trim());
          return {chips, tags, sumMain:(r.querySelector('.rk919-sum-main')||{}).textContent||'', sumSub:(r.querySelector('.rk919-sum-sub')||{}).textContent||'',
            privacy:(r.querySelector('.rk919-privacy')||{}).textContent||'', hint:(r.querySelector('.rk919-hint')||{}).textContent||'',
            cardBg:getComputedStyle(r.querySelector('.rk919-card')).backgroundColor, sumFont:parseFloat(getComputedStyle(r.querySelector('.rk919-sum-main')).fontSize),
            chipFont:parseFloat(getComputedStyle(r.querySelector('.rk919-chip-meta')).fontSize)}; }""")
        check(P + '126-6 출처 칩 3개 — AI 이름 · ₩원 · X.X초 표시', len(dom['chips']) == 3 and all(('₩' in c['meta'] and '초' in c['meta']) for c in dom['chips']) and [c['ai'] for c in dom['chips']] == ['Gemini', 'GPT', 'Claude'], dom['chips'])
        check(P + '126-7 통합 요약 카드 — 가전 박스 12개 · 3개 AI 통합 문구', '가전 박스 12개' in dom['sumMain'] and '3개 AI 통합' in dom['sumSub'], (dom['sumMain'][:80], dom['sumSub'][:120]))
        check(P + '126-8 무료등급 배지 칩 + 주의 배지 박스(민감 사진 안내)', dom['chips'][0]['free'] is True and '무료 등급' in dom['privacy'], dom['privacy'][:150])
        check(P + '125-2 분류·병렬·합계 태그 — 적재물(차에 실린 물건) · 3개 AI 병렬 동시 · 합계 ₩20', '적재물' in dom['tags'][0] and '3개 AI 병렬 동시' in dom['tags'][1] and any('합계 ₩20' in t for t in dom['tags']), dom['tags'])
        check(P + '디자인 헌법 — 밝은 흰 카드 · 큰 글씨(요약 ≥17px · 칩 ≥15px)', dom['cardBg'] == 'rgb(255, 255, 255)' and dom['sumFont'] >= 17 and dom['chipFont'] >= 15, (dom['cardBg'], dom['sumFont'], dom['chipFont']))

        g = geom(pg)
        check(P + '412 전체 화면 꽉 참 · 가로 넘침 0 · 칩 화면 안', g['card']['w'] == 412 and g['card']['h'] == 915 and g['card']['x'] == 0 and g['card']['y'] == 0 and g['sw'] <= 412 + 1 and g['bodySw'] <= g['bodyCw'] + 1 and all(c['r'] <= 413 for c in g['chips']), g)

        # 2. 각 AI 원문 펼치기 — LIFO (브라우저 뒤로가기 단계별)
        pg.evaluate("()=>{ document.querySelector('#rkV919 [data-rk919-agent=\"0\"]').click(); }")
        pg.wait_for_timeout(300)
        s1 = st(pg)
        o0 = pg.evaluate("()=>{ const o=document.getElementById('rkV919Orig0'); return o? {hidden:o.hidden, txt:o.textContent.replace(/\\s+/g,' ').trim().slice(0,220)} : null; }")
        check(P + '126-9 첫 AI 칩 탭 → Gemini 원문 펼침(파싱 요약·JSON 원문 · LIFO 스택 +1)', s1['expanded'] == [0] and o0 and o0['hidden'] is False and '적재함' in o0['txt'] and 'summary' in o0['txt'] and s1['histKeys'] == ['x919', 'x919:a:0'], (s1['expanded'], s1['histKeys'], o0))
        pg.evaluate("()=>{ document.querySelector('#rkV919 [data-rk919-agent=\"1\"]').click(); }")
        pg.wait_for_timeout(300)
        s2 = st(pg)
        check(P + '126-10 둘째 AI 칩 탭 → GPT 원문도 펼침(겹침 순서 [0,1])', s2['expanded'] == [0, 1] and s2['histKeys'] == ['x919', 'x919:a:0', 'x919:a:1'], (s2['expanded'], s2['histKeys']))
        pg.evaluate("()=>{ const o=document.getElementById('rkV919Orig1'); o && o.scrollIntoView({block:'center'}); }")
        pg.wait_for_timeout(250)
        pg.go_back(); pg.wait_for_timeout(500)
        s3 = st(pg)
        check(P + '126-11 뒤로가기 1번(LIFO) → 마지막에 펼친 GPT 원문만 닫힘(expanded [0])', s3['open'] and s3['expanded'] == [0] and pg.evaluate("()=>document.getElementById('rkV919Orig1').hidden") is True and pg.evaluate("()=>document.getElementById('rkV919Orig0').hidden") is False, (s3['open'], s3['expanded'], s3['histKeys']))
        pg.go_back(); pg.wait_for_timeout(500)
        s4 = st(pg)
        check(P + '126-12 뒤로가기 2번 → Gemini 원문 닫힘(expanded []) · 카드는 유지', s4['open'] and s4['expanded'] == [] and s4['histKeys'] == ['x919'], (s4['open'], s4['expanded'], s4['histKeys']))
        pg.go_back(); pg.wait_for_timeout(600)
        s5 = st(pg)
        check(P + '126-13 뒤로가기 3번 → 판독 카드 닫힘(open=false · hidden · x919 히스토리 0)', s5['open'] is False and s5['histKeys'] == [] and pg.evaluate("()=>document.getElementById('rkV919').hidden") is True, (s5['open'], s5['histKeys']))

        # 3. 미리보기 01 — 412 비전 병렬 카드 (첫 AI 원문 펼친 상태)
        open_vision(pg)
        pg.evaluate("()=>{ document.querySelector('#rkV919 [data-rk919-agent=\"0\"]').click(); const b=document.getElementById('rkV919Body'); if(b) b.scrollTop=150; }")
        pg.wait_for_timeout(450)
        g1 = geom(pg)
        o0v = pg.evaluate("()=>{ const o=document.getElementById('rkV919Orig0'); const b=document.getElementById('rkV919Body'); const or=o.getBoundingClientRect(), br=b.getBoundingClientRect(); return {oTop:Math.round(or.top), oBot:Math.round(or.bottom), bodyBot:Math.round(br.bottom), hidden:o.hidden, sw:document.documentElement.scrollWidth}; }")
        check(P + '01 미리보기 — 칩·통합요약·펼친 원문이 화면 안 · 가로 넘침 0', o0v['hidden'] is False and o0v['oTop'] < 915 and o0v['sw'] <= 413, o0v)
        shot(pg, '01_multi_vision_parallel_412.png')
        pg.evaluate("()=>{ window.__rkV919.back(); window.__rkV919.back(); }")
        pg.wait_for_timeout(450)

        # 4. 부분 실패 — GPT 한도 소진(429)
        open_vision(pg, {'image': 'data:image/png;base64,iVBORw0KGgo=', 'category': 'vehicle', 'query': '부분실패 테스트'})
        sp = st(pg)
        domp = pg.evaluate("""()=>{ const r=document.getElementById('rkV919'); const chips=[...r.querySelectorAll('.rk919-chip')].map(c=>({txt:c.textContent.replace(/\\s+/g,' ').trim(), fail:c.classList.contains('is-fail'), role:(c.querySelector('.rk919-chip-role')||{}).textContent||''}));
          return {chips, sum:(r.querySelector('.rk919-sum-main')||{}).textContent||'', tags:[...r.querySelectorAll('.rk919-tag')].map(x=>x.textContent.trim())}; }""")
        check(P + '126-14 부분 실패 — 성공 2(Gemini·Claude) · 실패 1(GPT) 이어도 ok=true', sp['ok'] and [a['ok'] for a in sp['agents']] == [True, False, True] and sp['agents'][1]['errorText'] == '한도 소진(429)', sp['agents'])
        check(P + '126-15 실패 칩 = 빨간 표시 + 실패 사유 "한도 소진(429)" · ₩0 · 0.2초', domp['chips'][1]['fail'] is True and '한도 소진(429)' in domp['chips'][1]['role'] and '₩0' in domp['chips'][1]['txt'], domp['chips'][1])
        check(P + '126-16 통합 요약은 성공한 2개 AI 로 — "2개 AI 통합(Gemini · Claude)"', '2개 AI 통합(Gemini · Claude)' in sp['summary'], sp['summary'])
        shot(pg, '03_multi_vision_partial_fail_412.png')
        pg.evaluate("()=>window.__rkV919.close()")
        pg.wait_for_timeout(450)

        # 5. 번호판(민감) — Claude 우선 + 민감 사진 주의 배지
        open_vision(pg, {'image': 'data:image/png;base64,iVBORw0KGgo=', 'category': 'plate', 'query': '번호판 읽어줘'})
        spl = st(pg)
        pr = pg.evaluate("()=>{ const r=document.getElementById('rkV919'); const p=r.querySelector('.rk919-privacy'); return {txt:p?p.textContent.replace(/\\s+/g,' ').trim():'', li:p?p.querySelectorAll('li').length:0, ai:[...r.querySelectorAll('.rk919-ai')].map(x=>x.textContent)}; }")
        check(P + '125-3 번호판 카테고리 = Claude·GPT·Gemini 순서 · 82가0291 통합 요약', [a['ai'] for a in spl['agents']] == ['Claude', 'GPT', 'Gemini'] and '82가0291' in spl['summary'], (spl['agents'] and [a['ai'] for a in spl['agents']], spl['summary'][:80]))
        check(P + '125-4 번호판 민감 사진 배지 2줄(무료등급 주의 + 고객 동의·유료 등급 안내)', pr['li'] == 2 and '번호판' in pr['txt'] and '무료 등급' in pr['txt'] and '고객 동의' in pr['txt'], pr)
        shot(pg, '04_multi_vision_plate_412.png')
        # 헤더 ✕ 닫기 — 남은 x919 스택 정리
        pg.evaluate("()=>{ document.querySelector('#rkV919 [data-rk919-agent=\"0\"]').click(); }")
        pg.wait_for_timeout(250)
        pg.evaluate("()=>document.getElementById('rkV919Close').click()")
        pg.wait_for_timeout(500)
        sc = st(pg)
        check(P + '닫기(✕) 1탭 — 카드 닫힘 + 펼침까지 한 번에 정리(x919 스택 0)', sc['open'] is False and sc['histKeys'] == [], (sc['open'], sc['histKeys']))

        # 6. 문서 3사 병렬 비교 (127) + 미리보기 02
        open_doc(pg)
        sd = st(pg)
        check(P + '127-1 문서 모드 · view=doc · Claude·Gemini·GPT Sol 3사 병렬', sd['open'] and sd['view'] == 'doc' and sd['ok'] and [a['ai'] for a in sd['agents']] == ['Claude', 'Gemini', 'GPT Sol'] and sd['modeLabel'] == '자동 계산', sd)
        check(P + '127-2 각 AI ₩원·초 — Claude ₩15·1.6초 / Gemini ₩10·1.3초 / GPT Sol ₩7·1.9초 · 합계 ₩32', [a['krwText'] for a in sd['agents']] == ['₩15', '₩10', '₩7'] and sd['costKrwText'] == '₩32' and [round(a['seconds'], 1) for a in sd['agents']] == [1.6, 1.3, 1.9], [(a['krwText'], a['seconds']) for a in sd['agents']])
        domd = pg.evaluate("""()=>{ const r=document.getElementById('rkV919');
          return {sumMain:(r.querySelector('.rk919-sum-main')||{}).textContent||'', sumSub:(r.querySelector('.rk919-sum-sub')||{}).textContent||'',
            nums:[...r.querySelectorAll('.rk919-num')].map(x=>x.textContent.trim()), tags:[...r.querySelectorAll('.rk919-tag')].map(x=>x.textContent.trim()),
            chips:[...r.querySelectorAll('.rk919-chip')].map(c=>c.textContent.replace(/\\s+/g,' ').trim()), title:(document.getElementById('rkV919Title')||{}).textContent||'', sub:(document.getElementById('rkV919Sub')||{}).textContent||''}; }""")
        check(P + '127-3 통합 비교 요약 — 정답 132,000원 · "3개 AI 비교(Claude · Gemini · GPT Sol)" · 의견 일치율', '132,000원' in domd['sumMain'] and '3개 AI 비교' in domd['sumSub'] and '의견 일치율' in domd['sumSub'], (domd['sumMain'][:80], domd['sumSub'][:160]))
        check(P + '127-4 공통 핵심 숫자 칩 — 132,000 · 120,000 · 12,000', '132,000' in domd['nums'] and '120,000' in domd['nums'] and '12,000' in domd['nums'], domd['nums'])
        check(P + '127-5 문서 카드 제목·칩 — "멀티 AI 문서 비교" · 자동 계산 · 3개 AI 병렬 비교', domd['title'] == '멀티 AI 문서 비교' and '자동 계산' in domd['tags'] and any('3개 AI 병렬 비교' in t for t in domd['tags']) and len(domd['chips']) == 3, (domd['title'], domd['tags']))
        pg.evaluate("()=>{ document.querySelector('#rkV919 [data-rk919-agent=\"0\"]').click(); const b=document.getElementById('rkV919Body'); if(b) b.scrollTop=0; }")
        pg.wait_for_timeout(400)
        do = pg.evaluate("()=>{ const o=document.getElementById('rkV919Orig0'); const t=o.textContent.replace(/\\s+/g,' ').trim(); return {hidden:o.hidden, hasSteps:t.includes('계산·검토 단계') && t.includes('steps'), hasAnswer:t.includes('132,000원'), txt:t.slice(0,200)}; }")
        check(P + '127-6 Claude 원문 펼침 — 계산 단계·답·JSON 원문', do['hidden'] is False and do['hasSteps'] and do['hasAnswer'], do)
        shot(pg, '02_multi_doc_compare_412.png')
        # 헤더 ← 버튼 LIFO: 펼침 → 카드
        pg.evaluate("()=>document.getElementById('rkV919Back').click()")
        pg.wait_for_timeout(400)
        sb1 = st(pg)
        pg.evaluate("()=>document.getElementById('rkV919Back').click()")
        pg.wait_for_timeout(500)
        sb2 = st(pg)
        check(P + '127-7 헤더 ← 1번 = 펼친 원문 닫기 · 다시 ← = 카드 닫기(LIFO)', sb1['open'] and sb1['expanded'] == [] and sb2['open'] is False and sb2['histKeys'] == [], (sb1['open'], sb1['expanded'], sb2['open'], sb2['histKeys']))

        # 7. fetch 자동 훅 — 다른 코드가 fetch('/api/multi-vision') 하면 카드가 자동으로 열린다
        auto = pg.evaluate("""async()=>{ const r=await fetch('https://rekka-ai-proxy.mokis6440.workers.dev/api/multi-vision',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({image:'data:image/png;base64,AAAA',category:'cargo'})}); const j=await r.json();
           await new Promise(x=>setTimeout(x,350)); return {ok:j.ok, s:window.__rkV919.state().open, view:window.__rkV919.state().view, n:window.__rkV919.state().agents.length}; }""")
        check(P + '연동 훅 — /api/multi-vision fetch 응답을 받으면 카드 자동 오픈', auto['ok'] and auto['s'] is True and auto['view'] == 'vision' and auto['n'] == 3, auto)
        pg.evaluate("()=>window.__rkV919.close()")
        pg.wait_for_timeout(400)
        # 기존 /api/vision + multi:true 응답(kind=multi_vision)도 같은 카드로 자동 오픈 · 일반 단일 응답은 카드 안 엶
        auto2 = pg.evaluate("""async()=>{ const r=await fetch('https://rekka-ai-proxy.mokis6440.workers.dev/api/vision',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({image:'data:image/png;base64,AAAA',mode:'doc',multi:true})}); const j=await r.json();
            await new Promise(x=>setTimeout(x,350)); const a=window.__rkV919.state();
            window.__rkV919.close(); await new Promise(x=>setTimeout(x,250));
            const r2=await fetch('https://rekka-ai-proxy.mokis6440.workers.dev/api/vision',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({image:'data:image/png;base64,AAAA',mode:'doc'})}); await r2.json(); await new Promise(x=>setTimeout(x,350)); const b=window.__rkV919.state();
            return {multiKind:j.kind, afterMultiOpen:a.open, afterMultiView:a.view, afterSingleOpen:b.open}; }""")
        check(P + '연동 훅 — /api/vision multi:true 응답은 카드 오픈 · 일반 단일 판독은 카드 안 엶(무회귀)', auto2['multiKind'] == 'multi_vision' and auto2['afterMultiOpen'] is True and auto2['afterMultiView'] == 'vision' and auto2['afterSingleOpen'] is False, auto2)

        # 8. 회귀 — v915~v918 핵심 모듈 유지 + 가로 넘침 0
        reg = pg.evaluate("""()=>{ return {rk915:!!window.__rk915, rk916:!!window.__rk916, rk916Docs:!!window.__rk916Docs, rk917:!!window.__rk917, rk918:!!window.__rkV918, rk909:!!window.__rk909Admin, rk913:!!window.__rk913,
           st918: (()=>{try{const s=window.__rkV918.state(); return !!(s && typeof s==='object');}catch(e){return false}})(),
           st917: (()=>{try{const s=window.__rk917.state(); return !!(s && typeof s==='object');}catch(e){return false}})(),
           sw:document.documentElement.scrollWidth, vw:innerWidth, bubble:!!document.getElementById('bubbles'), talk:!!window.__talk}; }""")
        check(P + '회귀 — v915·v916·v917·v918 모듈·상태 API 정상 유지', all([reg['rk915'], reg['rk916'], reg['rk916Docs'], reg['rk917'], reg['rk918'], reg['rk909'], reg['rk913'], reg['st918'], reg['st917'], reg['talk'], reg['bubble']]), reg)
        check(P + '회귀 — 기존 화면 가로 넘침 0', reg['sw'] <= reg['vw'] + 1, (reg['sw'], reg['vw']))
        check(P + '412 pageerror 0 · console.error 0', len(errs) == 0, errs[:6])
    finally:
        ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
#  B. 360×700
# ══════════════════════════════════════════════════════════════════════════════
def run_360(br):
    print('\n== 360×700 ==', flush=True)
    P = '[360] '
    ctx, pg, errs = mk(br, 360, 700)
    try:
        open_vision(pg)
        g = geom(pg)
        check(P + '비전 카드 360 꽉 참 · 가로 넘침 0 · 칩 360 안 · 칩 내부 넘침 0', g['card']['w'] == 360 and g['card']['h'] == 700 and g['sw'] <= 361 and g['bodySw'] <= g['bodyCw'] + 1 and all(c['r'] <= 361 and c['sw'] <= c['cw'] + 1 for c in g['chips']), g)
        fs = pg.evaluate("()=>{ const r=document.getElementById('rkV919'); return {sum:parseFloat(getComputedStyle(r.querySelector('.rk919-sum-main')).fontSize), meta:parseFloat(getComputedStyle(r.querySelector('.rk919-chip-meta')).fontSize)}; }")
        check(P + '비전 360 글씨 크기 유지(요약 ≥17px · 칩 ≥14px)', fs['sum'] >= 17 and fs['meta'] >= 14, fs)
        pg.evaluate("()=>{ document.querySelector('#rkV919 [data-rk919-agent=\"0\"]').click(); const b=document.getElementById('rkV919Body'); if(b) b.scrollTop=0; }")
        pg.wait_for_timeout(400)
        g2 = geom(pg)
        check(P + '비전 360 원문 펼침 후에도 가로 넘침 0', g2['sw'] <= 361 and g2['bodySw'] <= g2['bodyCw'] + 1 and pg.evaluate("()=>{ const pre=document.querySelector('#rkV919Orig0 pre'); return pre.scrollWidth <= pre.clientWidth + 1; }") is True, g2)
        shot(pg, '05_multi_vision_parallel_360.png')
        pg.evaluate("()=>{ window.__rkV919.close(); }")
        pg.wait_for_timeout(400)
        open_doc(pg)
        gd = geom(pg)
        check(P + '문서 카드 360 꽉 참 · 가로 넘침 0 · 칩 360 안', gd['card']['w'] == 360 and gd['card']['h'] == 700 and gd['sw'] <= 361 and gd['bodySw'] <= gd['bodyCw'] + 1 and all(c['r'] <= 361 for c in gd['chips']), gd)
        pg.evaluate("()=>{ document.querySelector('#rkV919 [data-rk919-agent=\"0\"]').click(); const b=document.getElementById('rkV919Body'); if(b) b.scrollTop=0; }")
        pg.wait_for_timeout(400)
        shot(pg, '06_multi_doc_compare_360.png')
        check(P + '360 pageerror 0 · console.error 0', len(errs) == 0, errs[:6])
    finally:
        ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
#  C. 1280×720
# ══════════════════════════════════════════════════════════════════════════════
def run_1280(br):
    print('\n== 1280×720 ==', flush=True)
    P = '[1280] '
    ctx, pg, errs = mk(br, 1280, 720)
    try:
        open_vision(pg)
        g = geom(pg)
        same_row = len(g['chips']) == 3 and abs(g['chips'][0]['y'] - g['chips'][1]['y']) < 2 and abs(g['chips'][1]['y'] - g['chips'][2]['y']) < 2
        check(P + '비전 카드 1280×720 꽉 참 · 칩 3개 한 줄 · 가로 넘침 0', g['card']['w'] == 1280 and g['card']['h'] == 720 and g['sw'] <= 1281 and g['bodySw'] <= g['bodyCw'] + 1 and same_row and all(c['w'] >= 200 for c in g['chips']), g)
        check(P + 'PC 본문 가운데 정렬(최대 1180px)', g['inner']['w'] <= 1181 and g['inner']['x'] >= 40, g['inner'])
        pg.evaluate("()=>{ document.querySelector('#rkV919 [data-rk919-agent=\"0\"]').click(); const b=document.getElementById('rkV919Body'); if(b) b.scrollTop=0; }")
        pg.wait_for_timeout(400)
        shot(pg, '07_multi_vision_parallel_1280.png')
        pg.evaluate("()=>{ window.__rkV919.close(); }")
        pg.wait_for_timeout(400)
        open_doc(pg)
        gd = geom(pg)
        same_row_d = len(gd['chips']) == 3 and abs(gd['chips'][0]['y'] - gd['chips'][1]['y']) < 2 and abs(gd['chips'][1]['y'] - gd['chips'][2]['y']) < 2
        check(P + '문서 카드 1280 꽉 참 · 칩 3개 한 줄 · 가로 넘침 0', gd['card']['w'] == 1280 and gd['card']['h'] == 720 and gd['sw'] <= 1281 and gd['bodySw'] <= gd['bodyCw'] + 1 and same_row_d, gd)
        pg.evaluate("()=>{ document.querySelector('#rkV919 [data-rk919-agent=\"0\"]').click(); const b=document.getElementById('rkV919Body'); if(b) b.scrollTop=0; }")
        pg.wait_for_timeout(400)
        shot(pg, '08_multi_doc_compare_1280.png')
        check(P + '1280 pageerror 0 · console.error 0', len(errs) == 0, errs[:6])
    finally:
        ctx.close()


with sync_playwright() as pw:
    br = pw.chromium.launch(args=ARGS)
    try:
        run_412(br)
        run_360(br)
        run_1280(br)
    finally:
        br.close()

ok = sum(1 for r in R if r['ok'])
fail = [r for r in R if not r['ok']]
print('\n══════════ v919 결과: %d PASS / %d FAIL (총 %d) ══════════' % (ok, len(fail), len(R)), flush=True)
for f in fail:
    print('  FAIL ' + f['name'] + ' -> ' + f['detail'][:300], flush=True)
print('SHOTS:', SHOTS, flush=True)
try:
    json.dump({'ver': '919', 'pass': ok, 'fail': len(fail), 'total': len(R), 'shots': SHOTS, 'results': R}, open(RESULT_JSON, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
except Exception as e:
    print('result json fail', e)
# 공용 shots 폴더에도 복사(보고용)
try:
    dst = '/workspace/shots/v919_preview'
    os.makedirs(dst, exist_ok=True)
    for n in SHOTS:
        shutil.copyfile(os.path.join(OUT, n), os.path.join(dst, n))
except Exception as e:
    print('copy shots fail', e)
sys.exit(0 if not fail else 1)
