# -*- coding: utf-8 -*-
"""v912 — 대화방 미니 지도 · 음성 화면(115) · 채팅 눈검수 3건 + #235788/#235810/#235831/#235843 보정 로컬 검증
   412×915 (필수) + 360×700 + 1280×720 · 미리보기 PNG: shots/v912_preview/
   사용: python3 verify_v912.py [worktree]
"""
import os, sys, json, base64, io, time, threading, functools, http.server, socketserver
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw

HERE = sys.argv[1] if len(sys.argv) > 1 else '/workspace/tmp/wt-v912-voice-chat-mini'
OUT = os.path.join(HERE, 'shots', 'v912_preview')
os.makedirs(OUT, exist_ok=True)
WORK = '/workspace/tmp/v912_local'
os.makedirs(WORK, exist_ok=True)

TILE_PATH = os.path.join(WORK, '_tile.png')
if not os.path.exists(TILE_PATH):
    im = Image.new('RGB', (256, 256), (232, 240, 250)); d = ImageDraw.Draw(im)
    for x in range(0, 256, 64):
        d.rectangle([x + 4, 6, x + 58, 70], fill=(218, 231, 246)); d.rectangle([x + 6, 78, x + 60, 150], fill=(224, 235, 248))
    d.line([(0, 120), (256, 120)], fill=(255, 255, 255), width=7)
    d.line([(128, 0), (128, 256)], fill=(255, 255, 255), width=9)
    im.save(TILE_PATH, 'PNG')
TILE_BYTES = open(TILE_PATH, 'rb').read()

# 말풍선 사진 미니 검증용 샘플 사진(800×600 JPEG dataURL)
_buf = io.BytesIO()
_im = Image.new('RGB', (800, 600), (32, 92, 156)); _d = ImageDraw.Draw(_im)
_d.rectangle([60, 60, 740, 540], outline=(255, 255, 255), width=10); _d.line([(60, 300), (740, 300)], fill=(255, 220, 90), width=8)
_im.save(_buf, 'JPEG', quality=70)
PHOTO_DATAURL = 'data:image/jpeg;base64,' + base64.b64encode(_buf.getvalue()).decode()

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class Srv(socketserver.ThreadingTCPServer):
    daemon_threads = True; allow_reuse_address = True
    def handle_error(self, *a): pass
srv = Srv(('127.0.0.1', 0), functools.partial(Q, directory=HERE)); PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

UA_AND = 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream',
        '--autoplay-policy=no-user-gesture-required']
INIT = ("try{localStorage.setItem('rk_prelaunch_ok','4984');localStorage.setItem('rk_intro_seen_v1','1');"
        "localStorage.removeItem('rk882_engine_v1');localStorage.removeItem('rk834_home_widgets_v1');"
        "localStorage.removeItem('rk_talk_favs_v1');localStorage.removeItem('rk846_theme_v1');"
        "localStorage.removeItem('rk101_profile_v1');}catch(e){}")

def routes(ctx):
    def f200(body='{}'):
        return lambda r: r.fulfill(status=200, content_type='application/json; charset=utf-8', body=body)
    ctx.route('**tile.openstreetmap.org/**', lambda r: r.fulfill(status=200, content_type='image/png', body=TILE_BYTES))
    ctx.route('**cloudflareinsights.com/**', lambda r: r.fulfill(status=200, content_type='text/plain', body=''))
    ctx.route('**rekka-ai-proxy.mokis6440.workers.dev/**', f200('{"ok":true,"reply":"ok"}'))
    ctx.route('**/api/geo/where**', f200(json.dumps({'ok': True, 'name': '목감동', 'gu': '시흥시', 'city': '시흥시'}, ensure_ascii=False)))
    ctx.route('**/api/cctv**', f200('{"ok":true,"items":[]}'))
    ctx.route('**/api/partners**', f200('{"ok":true,"items":[]}'))
    ctx.route('**/api/**', f200('{"ok":true,"items":[]}'))

R = []
def check(name, ok, detail=''):
    R.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:500]})
    print(('  ok   ' if ok else '  FAIL ') + name + ('' if ok else '  → ' + str(detail)[:400]), flush=True)

def new_page(br, w, h, mobile=True):
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=mobile, is_mobile=mobile,
        user_agent=(UA_AND if mobile else None),
        geolocation={'latitude': 37.3868, 'longitude': 126.8636}, permissions=['geolocation', 'camera', 'microphone'],
        locale='ko-KR', timezone_id='Asia/Seoul', color_scheme='light')
    ctx.add_init_script(INIT); routes(ctx)
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)[:260]))
    pg.on('console', lambda m: errs.append('console.error: ' + m.text[:260]) if m.type == 'error' else None)
    pg.goto('http://127.0.0.1:%d/talk.html?v=912verify' % PORT, wait_until='domcontentloaded', timeout=90000)
    pg.wait_for_function("()=>!!window.__talk && !!window.__rk104 && !!window.__rk912 && document.getElementById('rkBootCurtain')===null", timeout=90000)
    pg.wait_for_timeout(1600)
    return ctx, pg, errs

def shot(pg, name):
    p = os.path.join(OUT, name)
    pg.screenshot(path=p, timeout=30000)
    print('SHOT', p, flush=True)
    return p

def open_chat(pg):
    pg.evaluate("()=>{try{window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('ai'));}catch(e){}}")
    pg.wait_for_timeout(600)
    pg.click('#rk103Rekki', timeout=8000)
    pg.wait_for_function("()=>document.documentElement.classList.contains('rk71-min')", timeout=12000)
    pg.wait_for_timeout(900)

CHAT_STATE = """()=>{
  const last = [...document.querySelectorAll('#bubbles > .tr-msg.ai .tr-bub')].pop();
  const mm = last ? last.querySelector('.rk912-mm') : null;
  const tiles = mm ? [...mm.querySelectorAll('img.rk912-tile')] : [];
  const img = document.querySelector('.rk71-head .rk71-id img');
  const ir = img ? img.getBoundingClientRect() : null; const ics = img ? getComputedStyle(img) : null;
  const rr = e => { if(!e) return null; const r=e.getBoundingClientRect(); return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]; };
  const cs = e => e ? getComputedStyle(e) : null;
  const vis = e => !!e && cs(e).display !== 'none' && cs(e).visibility !== 'hidden' && Number(cs(e).opacity) > 0.01;
  const pill = document.getElementById('rk856Status');
  const pcs = pill ? getComputedStyle(pill) : null;
  let ov = 0;
  if (pill && !pill.hidden && pcs.display !== 'none' && last) {
    const a = pill.getBoundingClientRect(), b = last.getBoundingClientRect();
    const ox = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
    const oy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    ov = Math.round(ox * oy);
  }
  const bub = last ? last.getBoundingClientRect() : null;
  const bEl = last;   /* last 는 .tr-bub 요소 자체 */
  let bspan = null;
  if (bEl) { for (const k of bEl.children) { if (k.tagName === 'SPAN' && !(k.className || '').length && !k.hidden) { bspan = k; break; } } }
  const wave = document.getElementById('rk855Wave');
  const hb = document.querySelector('.rk71-head .rk71-hbtns');
  const orb = document.getElementById('rkOrb');
  return {
    text: last ? last.innerText : '', hasHttp: last ? (last.innerText.indexOf('http') >= 0) : null, hasPct: last ? /%[0-9A-F]{2}/.test(last.innerText) : null,
    bubText: bspan ? bspan.textContent : '', spanRect: rr(bspan), spanVis: vis(bspan),
    mm: !!mm, mmRect: rr(mm), bubRect: rr(last), mmInside: !!(mm && bub && mm.getBoundingClientRect().right <= bub.right + 1 && mm.getBoundingClientRect().left >= bub.left - 1),
    mapH: mm && mm.querySelector('.rk912-mm-map') ? Math.round(mm.querySelector('.rk912-mm-map').getBoundingClientRect().height) : 0,
    tiles: tiles.length, tilesLoaded: tiles.filter(i => i.complete && i.naturalWidth > 0).length,
    hit: mm ? (mm.querySelector('.rk912-hit-nm') || {}).textContent || '' : '',
    dist: mm ? (mm.querySelector('.rk912-hit-dist') || {}).textContent || '' : '',
    cardAddr: mm ? ((mm.querySelector('.rk912-hit-ad') || {}).textContent || '') : '',
    tel: mm ? ((mm.querySelector('.rk912-b.tel') || {}).getAttribute ? mm.querySelector('.rk912-b.tel').getAttribute('href') : '') : '',
    nav: mm ? ((mm.querySelector('.rk912-b.nav') || {}).getAttribute ? mm.querySelector('.rk912-b.nav').getAttribute('href') : '') : '',
    navTag: mm && mm.querySelector('.rk912-b.nav') ? mm.querySelector('.rk912-b.nav').tagName : '',
    navBig: mm && mm.querySelector('.rk912-b.nav') ? (mm.querySelector('.rk912-b.nav').getAttribute('data-rk912-big') || '') : '',
    naver: mm ? ((mm.querySelector('.rk912-b.nv') || {}).getAttribute ? mm.querySelector('.rk912-b.nv').getAttribute('href') : '') : '',
    google: mm ? ((mm.querySelector('.rk912-b.gg') || {}).getAttribute ? mm.querySelector('.rk912-b.gg').getAttribute('href') : '') : '',
    big: mm ? mm.querySelectorAll('[data-rk912-big]').length : 0,
    avatar: img ? {src: img.getAttribute('src'), nw: img.naturalWidth, disp: ics.display, op: ics.opacity, rect: rr(img), content: ics.content} : null,
    pillShown: !!(pill && !pill.hidden && pcs.display !== 'none'), pillRect: pill && !pill.hidden ? rr(pill) : null,
    pillOverlapBubble: ov,
    waveShown: !!(wave && vis(wave)),
    hbtnsVis: vis(hb),
    voiceCls: document.documentElement.classList.contains('rk912-voice'),
    orbVis: !!orb && vis(orb), orbRect: rr(orb),
    docSW: document.documentElement.scrollWidth, vw: innerWidth,
    chatScrollW: (document.getElementById('chatPane') || {}).scrollWidth || 0
  };
}"""

VOICE_STATE = """()=>{
  const cs = e => e ? getComputedStyle(e) : null;
  const rr = e => { if(!e) return null; const r=e.getBoundingClientRect(); return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]; };
  const vis = e => !!e && cs(e).display !== 'none' && cs(e).visibility !== 'hidden' && Number(cs(e).opacity) > 0.01 && rr(e)[2] > 0 && rr(e)[3] > 0;
  const hb = document.querySelector('.rk71-head .rk71-hbtns');
  const wave = document.getElementById('rk855Wave');
  const pill = document.getElementById('rk856Status');
  const orb = document.getElementById('rkOrb');
  return {
    rec: !!(window.__talk && window.__talk.state && window.__talk.state.rec),
    speaking: !!(window.__talk && window.__talk.state && window.__talk.state.speaking),
    voiceCls: document.documentElement.classList.contains('rk912-voice'),
    rk104on: document.documentElement.classList.contains('rk104-on'),
    hbtnsVis: vis(hb), hbtnsDisp: hb ? cs(hb).display : null,
    waveVis: vis(wave), waveDisp: wave ? cs(wave).display : null, waveHiddenAttr: wave ? wave.hidden : null,
    pillVis: vis(pill), pillDisp: pill ? cs(pill).display : null,
    orb: orb ? {vis: vis(orb), disp: cs(orb).display, op: cs(orb).opacity, rect: rr(orb)} : null,
    chatOn: document.documentElement.classList.contains('rk71-min'),
    keep: window.__rk912Keep || 0,
    href: location.href,
    popupOpen: !!(document.getElementById('rk912Big') && !document.getElementById('rk912Big').hidden),
    photoOpen: !!document.getElementById('trPhotoView')
  };
}"""

with sync_playwright() as pw:
    br = pw.chromium.launch(headless=True, args=ARGS)

    # ═════════════════ 412×915 ═════════════════
    print('\n== 412×915 ==', flush=True)
    ctx, pg, errs = new_page(br, 412, 915, True)
    open_chat(pg)

    # 라우터: «아니, … 알려줘» 가 help 로 가로채지 않는지
    rtr = pg.evaluate("()=>{try{const r=window.RkCommandRouter.match('아니, 화성 팔탄 쪽에 대형차 정비 업체 좀 알려줘.'); return r? {id:r.id, reply:String(r.reply||'').slice(0,60)} : null;}catch(e){return {err:String(e)}}}")
    check('라우터: «아니, … 알려줘» → help 가로채기 없음(null)', rtr is None, rtr)
    rtr2 = pg.evaluate("()=>{try{const r=window.RkCommandRouter.match('아니, 그게 아니라 매송에서 당진까지 5톤 견적'); return r? r.id : null;}catch(e){return 'ERR'}}")
    check('라우터 회귀: 진짜 교정(«아니, 그게 아니라…» 견적)은 그대로 처리(fee)', rtr2 == 'fee', rtr2)

    # #1876 — «아니, 화성 8 탄 쪽에…»
    pg.evaluate("()=>{ try{ window.__talk.handleUserText('아니, 화성 8 탄 쪽에 대형차 정비 업체 좀 알려줘.', {via:'text'}); }catch(e){} }")
    pg.wait_for_timeout(2600)
    st = pg.evaluate(CHAT_STATE)
    check('#1876 «아니, 화성 8 탄…» → 엉뚱한 사과(«잘못 들었네요») 아님', ('잘못 들었' not in st['text']) and ('찾았어요' in st['text']), st['text'][:160])
    check('#1876 지명 교정: 8 탄 → 팔탄 (응답에 «화성 팔탄» 업체 카드)', '화성 팔탄' in st['text'], st['text'][:160])

    # #1877 — «타 안에 …»
    pg.evaluate("()=>{ try{ window.__talk.handleUserText('타 안에 대형차 정비업체 공업사 좀 알려줘', {via:'text'}); }catch(e){} }")
    pg.wait_for_timeout(2600)
    st2 = pg.evaluate(CHAT_STATE)
    check('#1877 «타 안에 …» → 팔탄으로 교정 응답(화성 팔탄 업체)', '팔탄' in st2['text'] and '금호1급' in st2['text'] and '잘못 들었' not in st2['text'], st2['text'][:160])

    # 업체가 없는 지역 — 깔끔한 미니 지도 안내 박스
    pg.evaluate("()=>{ try{ window.__talk.handleUserText('천안 대형차 정비업체 공업사 알려줘', {via:'text'}); }catch(e){} }")
    pg.wait_for_timeout(2600)
    em = pg.evaluate("""()=>{const b=[...document.querySelectorAll('#bubbles > .tr-msg.ai .tr-bub')].pop(); const mm=b?b.querySelector('.rk912-mm'):null; if(!mm) return null;
      return {empty:mm.classList.contains('is-empty'), tx:mm.innerText.slice(0,160), hasHttp:/https?:/.test(b.innerText), hasPct:/%[0-9A-F]{2}/.test(b.innerText), buttons:mm.querySelectorAll('.rk912-b').length, tiles:mm.querySelectorAll('img.rk912-tile').length};}""")
    check('업체 없음: 깔끔한 미니 지도 안내 박스 + [크게 보기]/[네이버 지도]/[구글 지도]', bool(em) and em['empty'] and em['buttons'] == 3 and em['hasHttp'] is False and em['hasPct'] is False and em['tiles'] >= 1, em)

    # 기준 질문(생 URL 제거 · 미니 지도 카드)
    pg.evaluate("()=>{ try{ window.__talk.handleUserText('팔탄 대형차 정비업체 공업사 알려줘', {via:'text'}); }catch(e){} }")
    pg.wait_for_timeout(2600)
    st = pg.evaluate(CHAT_STATE)
    check('대화방: 말풍선에 http URL 노출 0', st['hasHttp'] is False, st['text'][:200])
    check('대화방: 말풍선에 인코딩(%ED…) 글자 노출 0', st['hasPct'] is False, st['text'][:200])
    check('대화방: 미니 지도 카드(.rk912-mm) 내장', st['mm'] is True, st)
    check('대화방: 미니 지도 타일 로드 (%d장)' % st['tilesLoaded'], st['tilesLoaded'] >= 1 and st['tiles'] >= 1, st)
    check('대화방: 업체 요약 카드 — 업체명', '금호1급' in st['hit'], st['hit'])
    check('대화방: 업체 요약 카드 — 거리', st['dist'].startswith('약 ') and 'km' in st['dist'], st['dist'])
    check('대화방: 업체 요약 카드 — 전화(tel:)', st['tel'] == 'tel:0313577025' or st['tel'].startswith('tel:031'), st['tel'])
    check('대화방: [크게 보기] 버튼', st['big'] >= 2, st['big'])
    check('대화방: [네이버 지도] 버튼(링크는 버튼 안에만)', st['naver'].startswith('https://map.naver.com/p/search/'), st['naver'][:80])
    check('대화방: [구글 지도] 버튼', st['google'].startswith('https://www.google.com/maps/search/'), st['google'][:80])
    check('대화방: 카드가 말풍선 안에 들어감(가로 넘침 0)', st['mmInside'] is True and st['docSW'] <= st['vw'] + 1, (st['mmRect'], st['bubRect'], st['docSW'], st['vw']))

    # #235810 — 사람이 읽기 편한 문맥·줄바꿈
    bt = st['bubText']
    lines = bt.split('\n')
    check('#235810 첫 줄 «네! 팔탄에서 1곳 찾았어요.»', lines and lines[0] == '네! 팔탄에서 1곳 찾았어요.', bt[:120])
    check('#235810 1곳뿐일 땐 «1.» 번호 없음', ('1. ' not in bt), bt[:120])
    check('#235810 «이름 · 전화» 한 줄 + «주소» 한 줄', ('(주)금호1급자동차정비공장 · 031-357-7025' in lines) and ('화성시 팔탄면 무하로 234' in lines), lines)
    check('#235810 본문 요약: «경기도» 중복·긴 지번 «(하저리…)» 생략', ('경기도' not in bt) and ('하저리' not in bt) and ('1016-3' not in bt), bt[:160])
    check('#235810 «아래 카드» 0 → «위 카드에서 크게 보기·전화·길안내를 바로 누르실 수 있어요.»', ('아래 카드' not in bt) and bt.rstrip().endswith('위 카드에서 크게 보기·전화·길안내를 바로 누르실 수 있어요.'), bt[-80:])
    check('#235810 정확한 전체 주소는 위 미니 카드에 그대로 유지', '경기도 화성시 팔탄면 무하로 234 (하저리 1016-3)' in st['cardAddr'], st['cardAddr'])
    check('#235810 자막용 「나» 말풍선 글씨 없음(분리 확인)', st['spanVis'] is True, st['spanRect'])

    # 2곳 이상 · 빈 결과 문맥(단위 확인)
    multi = pg.evaluate("""()=>{ try { const mk=(n,a,t)=>({name:n, addr:a, tel:t});
      return window.__talk.rkPartnerLookupReply({area:'팔탄'}, [
        mk('(주)금호1급자동차정비공장','경기도 화성시 팔탄면 무하로 234 (하저리 1016-3)','031-357-7025'),
        mk('팔탄정비소','경기도 화성시 팔탄면 시청로 10 (하저리 1-1)','031-357-0000')], {}); } catch(e){ return 'ERR '+e; } }""")
    check('#235810 2곳: 첫 줄 «네! 팔탄에서 2곳 찾았어요.»', isinstance(multi, str) and multi.startswith('네! 팔탄에서 2곳 찾았어요.'), multi[:80])
    check('#235810 2곳: 업체마다 한 줄씩 «1. …» «2. …» 줄바꿈', ('\n1. (주)금호1급자동차정비공장 · 031-357-7025 · 화성시 팔탄면 무하로 234' in multi) and ('\n2. 팔탄정비소 · 031-357-0000 · 화성시 팔탄면 시청로 10' in multi), multi)
    check('#235810 2곳: 마지막 «위 카드에서…» 마무리', multi.rstrip().endswith('위 카드에서 크게 보기·전화·길안내를 바로 누르실 수 있어요.'), multi[-70:])
    emp = pg.evaluate("()=>{ try { return window.__talk.rkPartnerLookupReply({area:'천안'}, [], {}); } catch(e){ return 'ERR '+e; } }")
    check('#235810 빈 결과도 «위 카드에서…» («아래 카드» 0)', isinstance(emp, str) and ('위 카드에서' in emp) and ('아래 카드' not in emp), emp[:120])

    # 레키 얼굴 — 공식 파란 로봇 레키 (옛 파란 트럭 content:url 덮어쓰기 해제)
    av = st['avatar']
    check('상단 왼쪽 레키 얼굴: 공식 파란 로봇 레키 이미지 표시(r01_official_blue)', bool(av) and 'r01_official_blue' in av['src'] and av['nw'] > 0 and av['disp'] != 'none' and av['rect'][2] >= 60, av)
    check('상단 왼쪽 레키 얼굴: 옛 파란 견인 트럭 덮어쓰기(content:url) 해제(content:normal)', bool(av) and av.get('content') in ('normal', 'none', ''), av and av.get('content'))

    # «답변 쓰는 중… 2차 고속» 알약 — 일반 텍스트 채팅에선 그대로 표시 · 겹침 0
    pg.evaluate("()=>{ try{ window.__talk.state.speaking = true; }catch(e){} }")
    pg.wait_for_timeout(900)
    st = pg.evaluate(CHAT_STATE)
    check('일반 텍스트 채팅: «답변 쓰는 중» 알약 표시됨(음성 대화 상태 아님)', st['pillShown'] is True and st['voiceCls'] is False, (st['pillRect'], st['voiceCls']))
    check('«답변 쓰는 중» 알약 ↔ 직전 레키 말풍선 겹침 0px²', st['pillOverlapBubble'] == 0, st['pillOverlapBubble'])
    shot(pg, '02a_chat_pill_overlap_412.png')
    pg.evaluate("()=>{ try{ window.__talk.state.speaking = false; }catch(e){} }")
    pg.wait_for_timeout(800)
    st = pg.evaluate(CHAT_STATE)
    check('일반 대화방(대기): 알약·녹음 바 없음 · 음성 대화 상태 아님', (st['pillShown'] is False) and (st['waveShown'] is False) and (st['voiceCls'] is False), (st['pillShown'], st['waveShown'], st['voiceCls']))
    check('02 미리보기: 미니 지도 스트립 미니 크기(높이 %dpx) · 말풍선 글씨 한눈에 보임' % st['mapH'], 70 <= st['mapH'] <= 130 and st['spanVis'] is True and (st['spanRect'][1] >= 0 and st['spanRect'][1] + st['spanRect'][3] <= 915), (st['mapH'], st['spanRect']))
    shot(pg, '02_chat_mini_map_412.png')

    # #235831 — 대화방에서 물어보면 끊김 없이 대화방 안에서 해결([길안내] → 대화방 안 지도 시트 → 뒤로가기 1번 복귀)
    pg.evaluate("()=>{ window.__rk912Keep = 1; }")
    href0 = pg.evaluate("()=>location.href")
    check('#235831 미니 카드 [길안내]: 외부로 튕기지 않고 대화방 안 지도 시트를 여는 버튼', st['navTag'] == 'BUTTON' and st['navBig'] == '1', (st['navTag'], st['navBig'], st['nav']))
    pg.evaluate("()=>{ const mm=document.querySelector('.rk912-mm'); const n=mm?mm.querySelector('.rk912-b.nav'):null; if(n) n.click(); }")
    pg.wait_for_timeout(800)
    vs = pg.evaluate(VOICE_STATE)
    check('#235831 [길안내] 누름 → 대화방 안 지도 시트 열림 · 리로드/화면이탈 0', vs['popupOpen'] is True and vs['chatOn'] is True and vs['keep'] == 1 and vs['href'] == href0, vs)
    pg.go_back(); pg.wait_for_timeout(700)
    vs = pg.evaluate(VOICE_STATE)
    check('#235831 [길안내] 시트 → 뒤로가기 1번으로 닫힘 · 대화방 그대로(LIFO)', vs['popupOpen'] is False and vs['chatOn'] is True and vs['keep'] == 1 and vs['href'] == href0, vs)

    # 미니 지도 탭 → 대화방 안 큰 지도 시트 → 뒤로가기 1번
    pg.evaluate("()=>{ const mm=document.querySelector('.rk912-mm'); const b=mm?mm.querySelector('.rk912-mm-map'):null; if(b) b.click(); }")
    pg.wait_for_timeout(700)
    vs = pg.evaluate(VOICE_STATE)
    check('#235843 미니 지도 톡 → 대화방 안 지도 시트 열림', vs['popupOpen'] is True and vs['chatOn'] is True and vs['keep'] == 1, vs)
    pg.go_back(); pg.wait_for_timeout(700)
    vs = pg.evaluate(VOICE_STATE)
    check('#235843 미니 지도 시트 → 뒤로가기 1번으로 닫힘(LIFO)', vs['popupOpen'] is False and vs['chatOn'] is True, vs)

    # [크게 보기] 시트 + 뒤로가기 LIFO
    pg.evaluate("()=>{ const mm=document.querySelector('.rk912-mm'); const b=mm?mm.querySelector('.rk912-b.big'):null; if(b) b.click(); }")
    pg.wait_for_timeout(900)
    big = pg.evaluate("""()=>{const s=document.getElementById('rk912Big'); if(!s) return null; const r=s.getBoundingClientRect(); const t=document.getElementById('rk912BigTiles');
      return {hidden:s.hidden, rect:[Math.round(r.width),Math.round(r.height)], tiles: t?t.querySelectorAll('img.rk912-tile').length:0, pins: document.querySelectorAll('#rk912BigPins .rk912-big-pin').length,
        list: document.querySelectorAll('#rk912BigList .rk912-hit').length, foot: document.querySelectorAll('#rk912BigFoot a').length,
        listNav: document.querySelectorAll('#rk912BigList a.rk912-b.nav').length,
        navHref: (document.querySelector('#rk912BigList a.rk912-b.nav')||{getAttribute:()=>''}).getAttribute('href')||'',
        state: window.__rk912.state()};}""")
    check('[크게 보기] 시트 열림 · 전체 화면', bool(big) and big['hidden'] is False and big['rect'][0] == 412 and big['rect'][1] == 915, big)
    check('[크게 보기] 지도 타일·핀·업체 목록·지도 버튼', bool(big) and big['tiles'] >= 1 and big['pins'] >= 1 and big['list'] >= 1 and big['foot'] == 2, big)
    check('#235831 시트 안에서만 외부 지도앱 «길안내» 링크(보조) 제공', bool(big) and big['listNav'] >= 1 and big['navHref'].startswith('https://www.google.com/maps/dir/'), big and (big['listNav'], big['navHref'][:70]))
    shot(pg, '04_chat_big_map_412.png')
    pg.go_back()
    pg.wait_for_timeout(700)
    big2 = pg.evaluate("()=>{const s=document.getElementById('rk912Big'); return s ? {hidden:s.hidden, chatOn:document.documentElement.classList.contains('rk71-min'), keep:window.__rk912Keep||0, href:location.href} : null;}")
    check('[크게 보기] 뒤로가기 1번 → 시트 닫힘(LIFO) · 대화방 그대로', bool(big2) and big2['hidden'] is True and big2['chatOn'] is True and big2['keep'] == 1 and big2['href'] == href0, big2)

    # #235788 · #235810 — 음성 대화 중 대화방: 전화·폴더 · 녹음 바 · «답변 쓰는 중» 알약 숨김 (레키 구슬 #rkOrb 는 그대로)
    pg.evaluate("()=>{ try{ window.__talk.startRec(); }catch(e){} }")
    try:
        pg.wait_for_function("()=>!!(window.__talk && window.__talk.state && window.__talk.state.rec) && document.documentElement.classList.contains('rk912-voice')", timeout=8000)
    except Exception as e0:
        print('  (rec wait timeout)', e0)
    pg.wait_for_timeout(900)
    vs = pg.evaluate(VOICE_STATE)
    check('음성 대화 중: html.rk912-voice · 녹음 중(rec=true)', vs['rec'] is True and vs['voiceCls'] is True, vs)
    check('#235788 음성 대화 중: 오른쪽 위 «전화»·«폴더» 아이콘 숨김', vs['hbtnsVis'] is False, vs['hbtnsDisp'])
    check('#235788 음성 대화 중: 맨 아래 녹음 바(#rk855Wave) 숨김', vs['waveVis'] is False, (vs['waveVis'], vs['waveDisp'], vs['waveHiddenAttr']))
    check('#235788 음성 대화 중: «답변 쓰는 중… 2차 고속» 알약(#rk856Status) 숨김', vs['pillVis'] is False, (vs['pillVis'], vs['pillDisp']))
    check('#235788 음성 대화 중: 레키 구슬(#rkOrb)은 숨기지 않고 선명하게 보임', bool(vs['orb']) and vs['orb']['vis'] is True and vs['orb']['rect'][2] >= 30, vs['orb'])
    pg.evaluate("()=>{ try{ window.__talk.state.speaking = true; }catch(e){} }")
    pg.wait_for_timeout(800)
    vs = pg.evaluate(VOICE_STATE)
    check('#235788 음성 대화 중(말하는 중 상태도): 알약·녹음 바 계속 숨김 · 구슬 보임', (vs['pillVis'] is False) and (vs['waveVis'] is False) and bool(vs['orb']) and vs['orb']['vis'] is True and vs['hbtnsVis'] is False, vs)
    shot(pg, '02b_chat_voice_clean_412.png')
    pg.evaluate("()=>{ try{ window.__talk.state.speaking = false; window.__talk.stopRec('cancel'); }catch(e){} }")
    pg.wait_for_timeout(1000)
    vs = pg.evaluate(VOICE_STATE)
    check('음성 대화 끝: 대화방 머리줄(전화·폴더) 복귀 · 알약/녹음 바 없음 · 음성 상태 해제', (vs['voiceCls'] is False) and (vs['hbtnsVis'] is True) and (vs['pillVis'] is False) and (vs['waveVis'] is False), vs)

    # #235843 — 말풍선 안 사진은 미니 크기(최대 200px · 둥근 모서리) · 톡 → 대화방 안 크게 보기 · 뒤로가기 1번 복귀
    pg.evaluate("(u)=>{ try{ window.__talk.addBubble('ai','', {image:u}); }catch(e){} }", PHOTO_DATAURL)
    pg.wait_for_timeout(1000)
    ph = pg.evaluate("""()=>{ const rows=[...document.querySelectorAll('#bubbles > .tr-msg.ai .tr-bub-photo')]; const row=rows[rows.length-1]; if(!row) return null;
      const im=row.querySelector('img.tr-bub-img'); const r=im?im.getBoundingClientRect():null; const c=im?getComputedStyle(im):null;
      return {h:r?Math.round(r.height):0, w:r?Math.round(r.width):0, bw:Math.round(row.getBoundingClientRect().width), radius:c?c.borderRadius:'', nw: im?im.naturalWidth:0}; }""")
    check('#235843 말풍선 사진: 미니 크기(높이 60~200px · 둥근 모서리)', bool(ph) and 60 <= ph['h'] <= 200 and ('px' in ph['radius']) and ph['nw'] > 0, ph)
    pg.evaluate("()=>{ const rows=[...document.querySelectorAll('#bubbles > .tr-msg.ai .tr-bub-photo')]; const row=rows[rows.length-1]; const im=row?row.querySelector('img.tr-bub-img'):null; if(im) im.click(); }")
    pg.wait_for_timeout(800)
    pv = pg.evaluate("()=>{ const o=document.getElementById('trPhotoView'); if(!o) return {open:false}; const im=o.querySelector('img.tr-photoview-img'); const r=im?im.getBoundingClientRect():null; return {open:true, img:!!im, bigH:r?Math.round(r.height):0, bigW:r?Math.round(r.width):0}; }")
    check('#235843 사진 톡 → 대화방 안에서 크게 보기 열림', pv['open'] is True and pv['img'] is True, pv)
    pg.go_back(); pg.wait_for_timeout(800)
    vs = pg.evaluate(VOICE_STATE)
    check('#235843 사진 크게 보기 → 뒤로가기 1번으로 닫힘 · 대화방 유지(LIFO)', vs['photoOpen'] is False and vs['chatOn'] is True and vs['keep'] == 1 and vs['href'] == href0, vs)

    # 음성 화면 — 직전 «업체 조회» 답변(미니 지도 카드 포함 말풍선)으로 여러 줄 자막 · 버튼 글씨 미혼입 확인
    if pg.evaluate("()=>document.documentElement.classList.contains('rk71-min')"):
        pg.click('#rk71Back'); pg.wait_for_timeout(900)
    pg.evaluate("()=>{try{window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('ai'));}catch(e){}}")
    pg.wait_for_timeout(600)
    pg.click('#rk103Talk', timeout=8000)
    pg.wait_for_function("()=>window.__rk104 && window.__rk104.state().on === true", timeout=10000)
    pg.wait_for_timeout(2200)
    v = pg.evaluate("""()=>{ const s=window.__rk104.state(); const g=id=>{const e=document.getElementById(id); if(!e) return null; const c=getComputedStyle(e); const r=e.getBoundingClientRect(); return {disp:c.display, vis:c.visibility, ws:c.whiteSpace, ov:c.overflow, fs:c.fontSize, fw:c.fontWeight, color:c.color, rect:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)], sw:e.scrollWidth, cw:e.clientWidth, sh:e.scrollHeight, ch:e.clientHeight};};
      const led=document.getElementById('rk104LedBar'); const el=document.getElementById('rk104EngLight');
      return {on:s.on, top:g('rk104Top'), led:g('rk104LedBar'), ledText: led? led.innerText.replace(/\\s+/g,' ').trim():'', ledHasRekki: led? /레키/.test(led.innerText):null,
        strip:g('rk104StripK'), wave:g('rk104Wave'), cap1:g('rk104Cap1'), cap2:g('rk104Cap2'), cap2tx:(document.getElementById('rk104Cap2')||{}).textContent||'', dock:g('rk104Dock'),
        eng: el? {lv: el.getAttribute('data-lv'), bg: getComputedStyle(el).backgroundColor, title: el.getAttribute('title')} : null,
        engShown: s.engLight, capZoom: s.capZoom, docSW: document.documentElement.scrollWidth, vw: innerWidth}; }""")
    check('음성: 상단 줄 숨김(< · 듣는 중|고속 · 톡 기록)', v['top']['disp'] == 'none', v['top'])
    check('음성: 가운데 상태 바에 «레키» 글씨 없음 (듣는중·생각중·실행중만)', v['ledHasRekki'] is False and ('듣는중' in v['ledText'] and '생각중' in v['ledText'] and '실행중' in v['ledText']), v['ledText'])
    check('음성: «레키» 글씨가 하단 이퀄라이저 자리로 이동', (v['strip'] is not None and v['strip']['disp'] != 'none' and v['strip']['rect'][1] > 700), v['strip'])
    check('음성: 하단 이퀄라이저 파형 제거 표시', v['wave']['disp'] == 'none', v['wave'])
    check('음성: 자막 «나» 여러 줄 줄바꿈 (nowrap 해제)', v['cap1']['ws'] in ('normal', 'pre-line') and v['cap1']['ov'] == 'visible', v['cap1'])
    check('#235810 음성: 레키 답변 여러 줄 줄바꿈 pre-line · 잘림 0', v['cap2']['ws'] == 'pre-line' and v['cap2']['ov'] == 'visible' and v['cap2']['sh'] > 60 and v['cap2']['sw'] <= v['cap2']['cw'] + 1, v['cap2'])
    check('#235810 음성: 자막에 문단 줄바꿈(\\n) 4개 이상 유지', v['cap2tx'].count('\n') >= 4, (v['cap2tx'].count('\n'), v['cap2tx'][:120]))
    check('음성: 레키 답변 딥 네이비 블루 #0B3B78', v['cap2']['color'] == 'rgb(11, 59, 120)', v['cap2']['color'])
    check('음성: 레키 답변 굵기 700', v['cap2']['fw'] == '700', v['cap2']['fw'])
    check('음성: 레키 답변 글씨 크기 톡방 기준 16px', v['cap2']['fs'] == '16px', v['cap2']['fs'])
    check('음성: 자막을 자동으로 줄여 맞추지 않음(전체 문장)', ('화성시 팔탄면 무하로 234' in v['cap2tx']) and ('위 카드에서 크게 보기' in v['cap2tx']) and len(v['cap2tx']) > 60, len(v['cap2tx']))
    check('음성: 자막에 카드 버튼 글씨(네이버 지도·구글 지도·주변 실제 업체) 미혼입', ('네이버 지도' not in v['cap2tx']) and ('구글 지도' not in v['cap2tx']) and ('길안내' not in v['cap2tx'].split('위 카드에서')[0]) and ('주변 실제' not in v['cap2tx']), v['cap2tx'][:120])
    check('음성: 자막이 레키 답변 원문으로 시작', v['cap2tx'].startswith('네! ') and ('찾았어요' in v['cap2tx']), v['cap2tx'][:60])
    check('음성: 자막↔하단 독 겹침 0(자막이 독 위에 들어감)', (v['cap2']['rect'][1] + v['cap2']['rect'][3]) <= v['dock']['rect'][1] + 2, (v['cap2']['rect'], v['dock']['rect']))
    check('음성: 고속엔진 라이트 불빛 2단계 = 파랑', bool(v['eng']) and v['eng']['lv'] == '2' and v['eng']['bg'] == 'rgb(59, 130, 246)', v['eng'])
    check('음성: 페이지 가로 넘침 0', v['docSW'] <= v['vw'] + 1, (v['docSW'], v['vw']))
    shot(pg, '01_voice_clean_412.png')

    # 3단계(정밀) → 빨강 불빛
    pg.evaluate("()=>{ try{ window.__rk855.sttSet(3); }catch(e){} }")
    pg.wait_for_timeout(900)
    eng3 = pg.evaluate("()=>{const el=document.getElementById('rk104EngLight'); return el? {lv:el.getAttribute('data-lv'), bg:getComputedStyle(el).backgroundColor, tier:document.documentElement.getAttribute('data-rk856-tier')} : null;}")
    check('음성: 고속엔진 라이트 불빛 3단계 = 빨강', bool(eng3) and eng3['lv'] == '3' and eng3['bg'] == 'rgb(239, 68, 68)', eng3)
    pg.evaluate("()=>{ try{ window.__rk855.sttSet(2); }catch(e){} }")
    pg.wait_for_timeout(400)

    # 핀치 줌
    pg.evaluate("""()=>{ const el=document.getElementById('rk104Root'); const mk=(x,id)=>new Touch({identifier:id, target:el, clientX:x, clientY:420});
       const t1=mk(150,1), t2=mk(250,2);
       el.dispatchEvent(new TouchEvent('touchstart', {touches:[t1,t2], targetTouches:[t1,t2], changedTouches:[t1,t2], bubbles:true, cancelable:true}));
       const a=mk(100,1), b=mk(300,2);
       el.dispatchEvent(new TouchEvent('touchmove', {touches:[a,b], targetTouches:[a,b], changedTouches:[a,b], bubbles:true, cancelable:true}));
       el.dispatchEvent(new TouchEvent('touchend', {touches:[], targetTouches:[], changedTouches:[a,b], bubbles:true, cancelable:true})); }""")
    pg.wait_for_timeout(500)
    pz = pg.evaluate("()=>({z:window.__rk104.state().capZoom, fs:getComputedStyle(document.getElementById('rk104Cap2')).fontSize})")
    check('음성: 두 손가락 핀치 줌 확대 (배율 %.2f · 글씨 %s)' % (pz['z'], pz['fs']), pz['z'] > 1.5 and float(pz['fs'].replace('px','')) > 22, pz)
    shot(pg, '05_voice_pinch_412.png')
    pg.evaluate("()=>{ try{ window.__rk104.setCapZoom(1); }catch(e){} }")
    pg.wait_for_timeout(300)
    # 휴대폰 뒤로가기 = 음성 화면 닫고 홈 (LIFO 유지 — 상단 < 버튼이 없어도)
    pg.go_back(); pg.wait_for_timeout(800)
    vbk = pg.evaluate("()=>{ const s=window.__rk104.state(); return {on:s.on, htmlOn: s.htmlOn, home: document.documentElement.getAttribute('data-rko')}; }")
    check('음성: 휴대폰 뒤로가기 1번 → 음성 화면 닫힘(LIFO 유지)', vbk['on'] is False and vbk['htmlOn'] is False, vbk)

    pe = [e for e in errs if e.startswith('pageerror:')]; ce = [e for e in errs if e.startswith('console.error:')]
    check('412×915 pageerror 0', len(pe) == 0, pe[:3])
    check('412×915 console.error 0', len(ce) == 0, ce[:4])
    ctx.close()

    # ═════════════════ 360×700 ═════════════════
    print('\n== 360×700 ==', flush=True)
    ctx, pg, errs = new_page(br, 360, 700, True)
    open_chat(pg)
    pg.evaluate("()=>{ try{ window.__talk.handleUserText('팔탄 대형차 정비업체 공업사 알려줘', {via:'text'}); }catch(e){} }")
    pg.wait_for_timeout(2600)
    st = pg.evaluate(CHAT_STATE)
    check('360: 미니 지도 카드 · URL 노출 0', st['mm'] is True and st['hasHttp'] is False and st['hasPct'] is False, (st['mm'], st['hasHttp'], st['hasPct']))
    check('360: 카드 말풍선 안 · 가로 넘침 0', st['mmInside'] is True and st['docSW'] <= st['vw'] + 1, (st['mmRect'], st['bubRect'], st['docSW'], st['vw']))
    check('360: 타일 로드 (%d장) · 버튼 4종' % st['tilesLoaded'], st['tilesLoaded'] >= 1 and st['big'] >= 2 and bool(st['tel']) and bool(st['naver']) and bool(st['google']), (st['tilesLoaded'], st['big']))
    check('360: #235810 문맥 정리 문구(«네! 팔탄에서 1곳 찾았어요.» · «위 카드에서…»)', st['bubText'].startswith('네! 팔탄에서 1곳 찾았어요.') and '위 카드에서' in st['bubText'] and '아래 카드' not in st['bubText'], st['bubText'][:100])
    av = st['avatar']
    check('360: 레키 얼굴 표시(공식 파란 로봇 · content:normal)', bool(av) and 'r01_official_blue' in av['src'] and av['nw'] > 0 and av['disp'] != 'none' and av.get('content') in ('normal', 'none', ''), av)
    pg.evaluate("()=>{ try{ window.__talk.state.speaking = true; }catch(e){} }")
    pg.wait_for_timeout(900)
    st = pg.evaluate(CHAT_STATE)
    check('360: «답변 쓰는 중» 알약 ↔ 말풍선 겹침 0', st['pillShown'] is True and st['pillOverlapBubble'] == 0 and st['voiceCls'] is False, (st['pillShown'], st['pillOverlapBubble']))
    shot(pg, '03_chat_mini_map_360.png')
    pg.evaluate("()=>{ try{ window.__talk.state.speaking = false; }catch(e){} }")
    pg.wait_for_timeout(600)
    # 음성 대화 중(360) — #235788
    pg.evaluate("()=>{ try{ window.__talk.startRec(); }catch(e){} }")
    try:
        pg.wait_for_function("()=>!!(window.__talk && window.__talk.state && window.__talk.state.rec) && document.documentElement.classList.contains('rk912-voice')", timeout=8000)
    except Exception:
        pass
    pg.wait_for_timeout(700)
    vs3 = pg.evaluate(VOICE_STATE)
    check('360 음성 대화 중: 전화·폴더·녹음 바·알약 숨김 · 레키 구슬 보임', (vs3['voiceCls'] is True) and (vs3['hbtnsVis'] is False) and (vs3['waveVis'] is False) and (vs3['pillVis'] is False) and bool(vs3['orb']) and vs3['orb']['vis'] is True, vs3)
    pg.evaluate("()=>{ try{ window.__talk.stopRec('cancel'); }catch(e){} }")
    pg.wait_for_timeout(900)
    # 큰 시트
    pg.evaluate("()=>{ const b=document.querySelector('.rk912-mm .rk912-b.big'); if(b) b.click(); }")
    pg.wait_for_timeout(800)
    big = pg.evaluate("()=>{const s=document.getElementById('rk912Big'); if(!s) return null; const r=s.getBoundingClientRect(); return {hidden:s.hidden, w:Math.round(r.width), h:Math.round(r.height), sw:s.scrollWidth, cw:s.clientWidth};}")
    check('360: [크게 보기] 시트 360×700 꽉 참 · 가로 넘침 0', bool(big) and big['hidden'] is False and big['w'] == 360 and big['h'] == 700 and big['sw'] <= big['cw'] + 1, big)
    pg.go_back(); pg.wait_for_timeout(600)
    # 음성
    if pg.evaluate("()=>document.documentElement.classList.contains('rk71-min')"):
        pg.click('#rk71Back'); pg.wait_for_timeout(800)
    pg.evaluate("()=>{try{window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('ai'));}catch(e){}}")
    pg.wait_for_timeout(600)
    pg.click('#rk103Talk', timeout=8000)
    pg.wait_for_function("()=>window.__rk104 && window.__rk104.state().on === true", timeout=10000)
    pg.wait_for_timeout(1800)
    v3 = pg.evaluate("""()=>{ const g=id=>{const e=document.getElementById(id); if(!e) return null; const c=getComputedStyle(e); const r=e.getBoundingClientRect(); return {disp:c.display, fs:c.fontSize, ws:c.whiteSpace, rect:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]};};
      return {top:g('rk104Top'), strip:g('rk104StripK'), wave:g('rk104Wave'), cap2:g('rk104Cap2'), cap2tx:(document.getElementById('rk104Cap2')||{}).textContent||'', dock:g('rk104Dock'), docSW:document.documentElement.scrollWidth, vw:innerWidth}; }""")
    check('360 음성: 상단 줄 숨김 · 파형 삭제 · 레키 하단 이동', v3['top']['disp'] == 'none' and v3['wave']['disp'] == 'none' and v3['strip']['disp'] != 'none', v3)
    check('360 음성: 답변 16px 기준 · pre-line · 가로 넘침 0', v3['cap2']['fs'] == '16px' and v3['cap2']['ws'] == 'pre-line' and v3['docSW'] <= v3['vw'] + 1, (v3['cap2']['fs'], v3['cap2']['ws'], v3['docSW'], v3['vw']))
    check('360 음성: 자막 문단 줄바꿈 유지 · 독 위에 들어감', v3['cap2tx'].count('\n') >= 4 and (v3['cap2']['rect'][1] + v3['cap2']['rect'][3]) <= v3['dock']['rect'][1] + 2, (v3['cap2']['rect'], v3['dock']['rect']))
    shot(pg, '06_voice_clean_360.png')
    pe = [e for e in errs if e.startswith('pageerror:')]; ce = [e for e in errs if e.startswith('console.error:')]
    check('360×700 pageerror 0', len(pe) == 0, pe[:3])
    check('360×700 console.error 0', len(ce) == 0, ce[:4])
    ctx.close()

    # ═════════════════ 1280×720 ═════════════════
    print('\n== 1280×720 ==', flush=True)
    ctx, pg, errs = new_page(br, 1280, 720, False)
    open_chat(pg)
    pg.evaluate("()=>{ try{ window.__talk.handleUserText('팔탄 대형차 정비업체 공업사 알려줘', {via:'text'}); }catch(e){} }")
    pg.wait_for_timeout(2600)
    st = pg.evaluate(CHAT_STATE)
    check('1280: 미니 지도 카드 · URL 노출 0 · 말풍선 안', st['mm'] is True and st['hasHttp'] is False and st['mmInside'] is True and st['docSW'] <= st['vw'] + 1, (st['mm'], st['mmInside'], st['docSW'], st['vw']))
    check('1280: 타일 로드 (%d장)' % st['tilesLoaded'], st['tilesLoaded'] >= 1, st['tilesLoaded'])
    check('1280: #235810 문맥 정리 문구(«위 카드에서…»)', '위 카드에서' in st['bubText'] and '아래 카드' not in st['bubText'], st['bubText'][:100])
    pg.evaluate("()=>{ try{ window.__talk.state.speaking = true; }catch(e){} }")
    pg.wait_for_timeout(900)
    st = pg.evaluate(CHAT_STATE)
    check('1280: «답변 쓰는 중» 알약 겹침 0', st['pillShown'] is True and st['pillOverlapBubble'] == 0 and st['voiceCls'] is False, st['pillOverlapBubble'])
    shot(pg, '07_chat_mini_map_1280.png')
    pg.evaluate("()=>{ try{ window.__talk.state.speaking = false; }catch(e){} }")
    pg.wait_for_timeout(500)
    pg.evaluate("()=>{ const b=document.querySelector('.rk912-mm .rk912-b.big'); if(b) b.click(); }")
    pg.wait_for_timeout(800)
    big = pg.evaluate("()=>{const s=document.getElementById('rk912Big'); if(!s) return null; const r=s.getBoundingClientRect(); return {hidden:s.hidden, w:Math.round(r.width), h:Math.round(r.height), sw:s.scrollWidth, cw:s.clientWidth};}")
    check('1280: [크게 보기] 시트 전체 화면(1280×720) · 가로 넘침 0', bool(big) and big['hidden'] is False and big['w'] == 1280 and big['h'] == 720 and big['sw'] <= big['cw'] + 1, big)
    shot(pg, '08_chat_big_map_1280.png')
    pg.go_back(); pg.wait_for_timeout(600)
    if pg.evaluate("()=>document.documentElement.classList.contains('rk71-min')"):
        pg.click('#rk71Back'); pg.wait_for_timeout(800)
    pg.evaluate("()=>{try{window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('ai'));}catch(e){}}")
    pg.wait_for_timeout(600)
    pg.click('#rk103Talk', timeout=8000)
    pg.wait_for_function("()=>window.__rk104 && window.__rk104.state().on === true", timeout=10000)
    pg.wait_for_timeout(1500)
    vd = pg.evaluate("""()=>{ const g=id=>{const e=document.getElementById(id); if(!e) return null; const c=getComputedStyle(e); const r=e.getBoundingClientRect(); return {disp:c.display, fs:c.fontSize, color:c.color, ws:c.whiteSpace, rect:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]};};
      return {top:g('rk104Top'), strip:g('rk104StripK'), cap2:g('rk104Cap2'), cap2tx:(document.getElementById('rk104Cap2')||{}).textContent||'', docSW:document.documentElement.scrollWidth, vw:innerWidth}; }""")
    check('1280 음성: 상단 줄 숨김 · 레키 하단 · 답변 파랑 16px · pre-line', vd['top']['disp'] == 'none' and vd['strip']['disp'] != 'none' and vd['cap2']['fs'] == '16px' and vd['cap2']['color'] == 'rgb(11, 59, 120)' and vd['cap2']['ws'] == 'pre-line' and vd['docSW'] <= vd['vw'] + 1, vd)
    check('1280 음성: 자막 줄바꿈 유지(\\n 4개 이상)', vd['cap2tx'].count('\n') >= 4, vd['cap2tx'][:120])
    shot(pg, '09_voice_clean_1280.png')
    pe = [e for e in errs if e.startswith('pageerror:')]; ce = [e for e in errs if e.startswith('console.error:')]
    check('1280×720 pageerror 0', len(pe) == 0, pe[:3])
    check('1280×720 console.error 0', len(ce) == 0, ce[:4])
    ctx.close()
    br.close()

ok = sum(1 for r in R if r['ok'])
print('\nRESULT %d/%d PASS' % (ok, len(R)))
json.dump(R, open(os.path.join(OUT, 'result_v912.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
srv.shutdown()
sys.exit(0 if ok == len(R) else 1)
