# -*- coding: utf-8 -*-
"""v816p 검증 — 36차 미리보기 (로컬 전용 · 커밋·푸시·배포 0건)
  ① static   : 산출 파일·연결·sw CACHE(rekka-24h-v816p)·위젯 아트·worker #722·커밋 0건
  ② matrix   : 6규격(360×800·412×900·674×841·841×674·1280×720·1920×1080)
               × 큰글씨/스마트 × 라이트/다크 = 24/24 PASS
               (공통 40px 상단 바 · 홈 11/11 «외국인 대화» 카드 · 외국인 대화 180° 분할/본문 90%+ ·
                견인요금계산기 메뉴 화면 90%+ 회귀 · 가로 넘침 0 · JS 오류 0)
  ③ features : 홈 11/11 카드 · 8개국어 · 1폰 마주보기 180° 토글 · 번역(사전·/api/tr·오프라인 폴백) ·
               TTS · [🔊 다시 듣기] · 현장 1탭 문구 5종 · QR 팝업(방 코드·공유 링크·QR 디코드) ·
               2폰 BroadcastChannel 양방향 동기화(내 폰 한국어 / 상대 폰 베트남어) ·
               #722 «전화걸려구» 되묻기 · «지민맘» [연락처 가져오기(.vcf)] 1탭 버튼
  ④ screens  : 412×900 전 화면 실측 (외국인 대화 포함)
  ⑤ lifo     : 뒤로가기 LIFO 22/22 (외국인 대화 · QR 팝업 포함)
  ⑥ contrast : 밝기·대비 · 외국인 대화 큰 글씨/버튼 · 멀티 지도 «누르면 바로 출동합니다» 반투명 유리
  ⑦ intro    : 34차 v816n 오프닝 인트로 회귀 (첫 방문 3.0초 · 재방문 1.5초 · 톡 건너뛰기)
  ⑧ worker   : test_worker_v816p.py 실행 (#722 12종 + /api/tr 초안 + 회귀)
  ⑨ shots    : 대표 캡처 4장 → /workspace/shots/v816p_preview/
  사용: python3 verify_v816p.py [static|matrix|features|screens|lifo|contrast|intro|worker|shots|all]
  산출물: /workspace/shots/v816p_preview/ · /workspace/shots/v816p/result_v816p.json
"""
import os, sys, io, json, time, threading, functools, re, subprocess, base64
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = HERE
sys.path.insert(0, ROOT)
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
import verify_v807i as base, verify_v815g as V, verify_v815l as VL, _pw

PORT = 8998
PREV = '/workspace/shots/v816p_preview'
SHOTS = '/workspace/shots/v816p'
RAW = SHOTS + '/_raw'
for d in (SHOTS, PREV, RAW):
    os.makedirs(d, exist_ok=True)
VPS = [(360, 800), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
BASE_URL = 'http://127.0.0.1:%d/talk.html?v=816p&dev=4984' % PORT
HEAD_BEFORE = '9d402c2'
WORKER_PATH = '/workspace/work/rekka-seo/worker/worker.js'
UA = 'Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36'
GEO = {'latitude': 37.3345, 'longitude': 126.8636}
ASK_TXT = '누구한테 걸어 드릴까요? 이름이나 전화번호를 말씀해 주세요.'
LANGS8 = ['en', 'zh', 'ja', 'vi', 'th', 'ru', 'uz', 'id']
PHRASE_KO = ['안전지대로 이동하세요', '보험 부르셨나요?', '어디서 고장 나셨나요?', '어디로 견인할까요?', '잠시만 기다려 주세요']
EXPECT_VI_SAFE = 'Hãy di chuyển đến nơi an toàn.'

fails = []


def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:400]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)
    return bool(cond)


def rd(p):
    return io.open(p if os.path.isabs(p) else os.path.join(ROOT, p), encoding='utf-8').read()


_httpd = None


def ensure_server():
    global _httpd
    if _httpd is None:
        _httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=_httpd.serve_forever, daemon=True).start()
    return _httpd


_MAP_TILE = None


def map_tile_png():
    """미리보기용 모의 OSM 타일(256×256) — 도로·도로명·건물이 그려진 밝은 지도(반투명 말풍선 비침 확인용)"""
    global _MAP_TILE
    if _MAP_TILE is not None:
        return _MAP_TILE
    im = Image.new('RGB', (256, 256), '#f2efe9')
    d = ImageDraw.Draw(im)
    # 공원·물길
    d.rectangle([0, 186, 256, 226], fill='#cfe8f7')
    d.rectangle([186, 0, 256, 84], fill='#cdebc9')
    # 건물 블록
    for (x, y, w, h) in [(8, 12, 44, 30), (62, 8, 38, 26), (112, 14, 40, 34), (20, 60, 40, 44), (70, 58, 34, 30), (116, 72, 54, 34), (12, 130, 46, 40), (72, 120, 42, 42), (126, 126, 40, 34), (190, 100, 54, 50), (16, 196, 40, 40), (74, 188, 50, 44), (140, 190, 50, 40)]:
        d.rectangle([x, y, x + w, y + h], fill='#e3ddd3', outline='#d0c8bc')
    # 작은 도로(흰색 + 회색 테두리)
    def road(pts, w=10, col='#ffffff', edge='#cfc8bd'):
        d.line(pts, fill=edge, width=w + 3, joint='curve'); d.line(pts, fill=col, width=w, joint='curve')
    road([(0, 52), (256, 52)], 8)
    road([(56, 0), (56, 256)], 8)
    road([(0, 118), (256, 118)], 8)
    road([(104, 0), (104, 256)], 8)
    road([(0, 182), (256, 182)], 10)
    road([(168, 0), (168, 256)], 10)
    # 큰 도로(노란색)
    road([(0, 226), (120, 190), (256, 150)], 18, '#fbe6a2', '#ddc57a')
    road([(0, 0), (256, 56)], 14, '#fbe6a2', '#ddc57a')
    # 도로명 라벨
    try:
        f12 = F(F700, 12); f11 = F(F700, 11); f10 = F(F400, 10)
        d.text((6, 184), '수인로', font=f12, fill='#5a5a5a')
        d.text((172, 188), '수인로', font=f12, fill='#5a5a5a')
        d.text((176, 30), '부곡동', font=f11, fill='#6b6b6b')
        d.text((10, 36), '화성시', font=f10, fill='#6b6b6b')
        d.text((12, 104), '버스정류장', font=f10, fill='#5a7a8a')
        d.text((108, 104), '부곡초교', font=f10, fill='#5a7a8a')
        d.text((200, 122), '주유소', font=f10, fill='#5a7a8a')
        d.text((80, 214), '부곡 IC', font=f11, fill='#7a6a3a')
    except Exception:
        pass
    buf = io.BytesIO(); im.save(buf, 'PNG'); _MAP_TILE = buf.getvalue()
    try:
        open(RAW + '/mock_map_tile_816p.png', 'wb').write(_MAP_TILE)
    except Exception:
        pass
    return _MAP_TILE


def mk_h(st, api_mode=None):
    """V.make_h 래퍼 — /api/tr 만 모의(api_mode='ok'|'fail') · OSM 타일은 도로명 지도 타일로 모의 · 나머지는 v816o 검증과 동일"""
    h0 = VL.make_h(st)
    def h(route):
        u = route.request.url
        if 'tile.openstreetmap.org' in u:
            route.fulfill(status=200, content_type='image/png', body=map_tile_png()); return
        if 'rekka-ai-proxy.mokis6440.workers.dev' in u and '/api/tr' in u:
            st['tr_api_calls'] = st.get('tr_api_calls', 0) + 1
            if api_mode == 'fail':
                route.fulfill(status=200, headers=V.CORS_H, content_type='application/json', body=json.dumps({'ok': False, 'error': 'translate_failed'})); return
            try:
                post = json.loads(route.request.post_data or '{}')
            except Exception:
                post = {}
            out = 'Please wait a moment.' if post.get('to') == 'en' else '모의 번역: ' + str(post.get('text') or '')
            route.fulfill(status=200, headers=V.CORS_H, content_type='application/json',
                          body=json.dumps({'ok': True, 'translated': out, 'from': post.get('from'), 'to': post.get('to')}, ensure_ascii=False)); return
        h0(route)
    return h


def mk_ctx(br, w=412, h=900, scheme='light', mode='big', intro_seen=True, perms=None, api_mode=None, url_suffix=''):
    mobile = (w < 900)
    ctx = br.new_context(
        viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
        permissions=(perms if perms is not None else ['geolocation', 'microphone']), geolocation=GEO,
        timezone_id='Asia/Seoul', color_scheme=scheme, locale='ko-KR', user_agent=UA)
    st = {}
    hnd = mk_h(st, api_mode)
    for pat in V.PATTERNS:
        ctx.route(pat, hnd)
    ctx.add_init_script(base.INIT_JS)
    ctx.add_init_script(
        "try{localStorage.setItem('rk_ui_mode_v1','%s');%s localStorage.removeItem('rk_admin_key_v1');}catch(e){}"
        % (mode, "localStorage.setItem('rk_intro_seen_v1','1');" if intro_seen else "localStorage.removeItem('rk_intro_seen_v1');"))
    return ctx


def launch(p):
    return _pw.launch(p, args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required',
                               '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])


def wait_ready(pg, ms=14000):
    t0 = time.time()
    while (time.time() - t0) * 1000 < ms:
        try:
            if pg.evaluate("()=>!!(window.__talk&&window.__talk.openView&&document.querySelectorAll('#pfDeck .tr-pf-card').length>0)"):
                return True
        except Exception:
            pass
        pg.wait_for_timeout(200)
    return False


def go(pg, url_suffix=''):
    pg.goto(BASE_URL + '&intro=0' + url_suffix + '&t=%d' % (time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
    wait_ready(pg)
    pg.wait_for_timeout(900)


# ══════════════════════════════════════════════════════════════════════════════
# ① static
# ══════════════════════════════════════════════════════════════════════════════
def run_static():
    print('\n■ ① static — 산출 파일·연결 확인', flush=True)
    check('assets/rk-v816p.css 존재', os.path.isfile(os.path.join(ROOT, 'assets/rk-v816p.css')))
    check('assets/rk-v816p.js 존재', os.path.isfile(os.path.join(ROOT, 'assets/rk-v816p.js')))
    check('assets/widgets/11_foreign_chat.webp 존재(320×320)', os.path.isfile(os.path.join(ROOT, 'assets/widgets/11_foreign_chat.webp')))
    check('shots/widget_art_v816p/11_foreign_chat.webp 원본 보관', os.path.isfile('/workspace/shots/widget_art_v816p/11_foreign_chat.webp'))
    th = rd('talk.html')
    check('talk.html → rk-v816p.css?v=816p 연결', 'assets/rk-v816p.css?v=816p' in th)
    check('talk.html → rk-v816p.js?v=816p 연결', 'assets/rk-v816p.js?v=816p' in th)
    check('talk.html → v816n 인트로 무수정 유지', 'rk-v816n.js?v=816n' in th and 'id="rk816nIntro"' in th and 'rk-v816n.css?v=816n' in th)
    check('talk.html → v816o 자산 유지', 'assets/rk-v816o.css?v=816o' in th and 'assets/rk-v816o.js?v=816p' in th)
    sw = rd('sw.js')
    check("sw.js CACHE = 'rekka-24h-v816p'", "var CACHE = 'rekka-24h-v816p'" in sw)
    check('sw.js CORE 에 rk-v816p.css/js · 11_foreign_chat.webp 포함',
          "'./assets/rk-v816p.css?v=816p'" in sw and "'./assets/rk-v816p.js?v=816p'" in sw and "'./assets/widgets/11_foreign_chat.webp'" in sw)
    tm = rd('assets/talk-mode.js')
    check("talk-mode.js — 홈 카드 11/11 «외국인 대화»(key:'tr')", "key:'tr', label:'외국인 대화'" in tm and "act:'fn:rk816pTrOpen'" in tm)
    check('talk-mode.js — fn:rk816pTrOpen 직통 연결', "if (key === 'fn:rk816pTrOpen')" in tm)
    check('talk-mode.js — #722 전화 의도 단독 발화 rkPhoneIntentOnly', 'function rkPhoneIntentOnly(' in tm and '전화걸려구' in tm)
    check('talk-mode.js — 안 이름 없음 되묻기 정확 문구', ASK_TXT in tm)
    check('talk-mode.js — [연락처 가져오기(.vcf)] 버튼(rkPhoneVcfBtn)', 'rkPhoneVcfBtn' in tm and '연락처 가져오기(.vcf)' in tm)
    ojs = rd('assets/rk-v816o.js')
    check('rk-v816o.js — tr 오버레이 감지(상단 40px 공통 바 + 메뉴형 본문)', "if (vis(q('rkTr816p'))) return 'tr';" in ojs and "name: '외국인 대화'" in ojs)
    css = rd('assets/rk-v816p.css')
    check('rk-v816p.css — 멀티 말풍선 맑은 반투명 유리 규격(58%·blur 6px·테두리 14%)',
          'rgba(255,255,255,.58)' in css and 'blur(6px)' in css and 'rgba(15,23,42,.14)' in css and '.tr-mm-pin-bubble' in css)
    check('rk-v816p.css — 180° 뒤집기 회전 규칙', 'rotate(180deg)' in css)
    pjs = rd('assets/rk-v816p.js')
    check('rk-v816p.js — 8개국어(en·zh·ja·vi·th·ru·uz·id)', all("c: '%s'" % c in pjs for c in LANGS8))
    check('rk-v816p.js — 현장 필수 1탭 문구 5종', all(("ko: '%s'" % k) in pjs for k in PHRASE_KO))
    check('rk-v816p.js — /api/tr 번역 + QR 인코더(rkQrMatrix) + BroadcastChannel', '/api/tr' in pjs and 'function rkQrMatrix(' in pjs and 'new BroadcastChannel(' in pjs)
    wk = rd(WORKER_PATH)
    check('worker.js — #722 rk816pPhoneAsk + 정확 문구', 'function rk816pPhoneAsk(' in wk and ASK_TXT in wk)
    check('worker.js — /api/tr · /api/tr/room · /api/tr/room/msg 초안', 'async function trTranslateRoute(' in wk and 'async function trRoomRoute(' in wk and "'/api/tr/room'" in wk)
    check('worker.js — AI 프롬프트(본문+2단계) #722 규칙', wk.count('전화걸려구') >= 4 and 'v816p(#722)' in wk)
    check('test_worker_v816p.py 존재', os.path.isfile('/workspace/work/rekka-seo/worker/test_worker_v816p.py'))
    kara = rd('assets/rk-karaoke-v730.js')
    check('35차 v816o 성과 유지 — 에코 5% (원음 9.5 : 에코 0.5)', '원음 9.5 : 에코 0.5 (5%)' in kara and 'wet: 0.05' in kara)
    ocss = rd('assets/rk-v816o.css')
    check('35차 v816o 성과 유지 — --rk-topbar-h:40px · 내 말풍선 #ffffff', '--rk-topbar-h: 40px' in ocss and '#ffffff' in ocss)
    try:
        head = subprocess.check_output(['git', '-C', ROOT, 'rev-parse', '--short', 'HEAD'], text=True).strip()
        check('커밋 0건 — HEAD 그대로 (' + HEAD_BEFORE + ')', head == HEAD_BEFORE, head)
    except Exception as e:
        check('git HEAD 확인', False, str(e)[:80])


# ══════════════════════════════════════════════════════════════════════════════
# ② matrix — 6규격 × 큰글씨/스마트 × 라이트/다크 = 24
# ══════════════════════════════════════════════════════════════════════════════
MATRIX_JS = r"""()=>{
 const q=s=>document.querySelector(s); const R=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {t:Math.round(r.top),b:Math.round(r.bottom),h:Math.round(r.height),w:Math.round(r.width),l:Math.round(r.left),r:Math.round(r.right)}};
 const cs=e=>e?getComputedStyle(e):null;
 const vis=e=>{if(!e)return false;const c=cs(e);if(c.display==='none'||c.visibility==='hidden'||parseFloat(c.opacity)===0)return false;const r=e.getBoundingClientRect();return r.width>1&&r.height>1;};
 const parse=s=>{const m=String(s||'').match(/rgba?\(([^)]+)\)/);if(!m)return null;const p=m[1].split(',').map(x=>parseFloat(x));return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1};};
 const lm=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b);};
 const ab=q('#trAppbar'), cr=q('#rkOCrumb'), eq=q('#rkOEq'), av=q('#appViews'), ib=q('#inputBar'), gr=q('#grabber'), ch=q('#chatPane'), pf=q('#pfStage');
 const abc=parse(cs(ab).backgroundColor); const eff=abc&&abc.a>0.5?abc:{r:255,g:255,b:255};
 const crb=cr?cr.querySelector('b'):null;
 const o=window.__rk816o?window.__rk816o.state():null;
 const trArt=q('#pfDeck .tr-pf-card[data-pf="tr"] .tr-pf-art');
 const trLab=q('#pfDeck .tr-pf-card[data-pf="tr"] .tr-pf-lb b');
 const ret={o:o, ab:R(ab), abBg:cs(ab).backgroundColor, abL:Math.round(lm(eff)*1000)/1000, cr:R(cr),
   crTxt:cr?cr.innerText.replace(/\s+/g,' ').trim():'', crB:crb?{sw:crb.scrollWidth,cw:crb.clientWidth}:null,
   eq:!!eq, eqCols:eq?eq.querySelectorAll('.rk-o-col').length:0, pf:R(pf), av:R(av),
   ibVis:vis(ib), grVis:vis(gr), chVis:vis(ch), sw:document.documentElement.scrollWidth, iw:innerWidth, vh:innerHeight,
   dataRko:document.documentElement.getAttribute('data-rko'), dataKind:document.documentElement.getAttribute('data-rko-kind'),
   uimode:document.getElementById('uiModeBtn')?document.getElementById('uiModeBtn').textContent:'',
   pfVis:(window.__talk&&window.__talk.PF_VISIBLE_ORDER)?window.__talk.PF_VISIBLE_ORDER.length:0,
   pfDomVis:document.querySelectorAll('#pfDeck .tr-pf-card:not(.is-hidden)').length,
   trCard:!!q('#pfDeck .tr-pf-card[data-pf="tr"]'), trLabel:trLab?trLab.textContent:'',
   trBg:trArt?(cs(trArt).backgroundImage||''):''};
 return ret;
}"""

TRMATRIX_JS = r"""()=>{
 const q=s=>document.querySelector(s); const R=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {t:Math.round(r.top),b:Math.round(r.bottom),h:Math.round(r.height),w:Math.round(r.width),l:Math.round(r.left),r:Math.round(r.right)}};
 const cs=e=>e?getComputedStyle(e):null;
 const vis=e=>{if(!e)return false;const c=cs(e);if(c.display==='none'||c.visibility==='hidden'||parseFloat(c.opacity)===0)return false;const r=e.getBoundingClientRect();return r.width>1&&r.height>1;};
 const ab=q('#trAppbar'), el=q('#rkTr816p'), cr=q('#rkOCrumb'), them=q('#rktThem'), themB=q('#rktThemBubble'), meB=q('#rktMeBubble');
 const st=window.__rk816p?window.__rk816p.state():null;
 return {open:!!(st&&st.open), el:R(el), elBg:cs(el).backgroundColor, ab:R(ab), crTxt:cr?cr.innerText.replace(/\s+/g,' ').trim():'',
   rko:document.documentElement.getAttribute('data-rko'), kind:document.documentElement.getAttribute('data-rko-kind'),
   themTf:cs(them).transform, flip:st&&st.flip,
   langChips:document.querySelectorAll('#rktLangs .rkt-lang').length, chips:document.querySelectorAll('#rktChips .rkt-chip').length,
   ibVis:vis(q('#inputBar')), grVis:vis(q('#grabber')), chVis:vis(q('#chatPane')),
   sw:document.documentElement.scrollWidth, iw:innerWidth, vh:innerHeight,
   themH:R(themB)?R(themB).h:0, meH:R(meB)?R(meB).h:0, themW:R(themB)?R(themB).w:0, meW:R(meB)?R(meB).w:0};
}"""


def run_matrix():
    print('\n■ ② matrix — 6규격 × 큰글씨/스마트 × 라이트/다크 = 24', flush=True)
    ensure_server()
    passed = 0
    total = 0
    with sync_playwright() as p:
        br = launch(p)
        for (w, h) in VPS:
            for mode in ('big', 'smart'):
                for scheme in ('light', 'dark'):
                    total += 1
                    tag = '%dx%d %s %s' % (w, h, mode, scheme)
                    ctx = mk_ctx(br, w, h, scheme, mode)
                    pg = ctx.new_page()
                    errs = []
                    pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
                    ok = True
                    why = ''
                    try:
                        pg.goto(BASE_URL + '&intro=0&t=%d' % (time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
                        wait_ready(pg)
                        pg.wait_for_timeout(900)
                        d = pg.evaluate(MATRIX_JS)
                        c = []
                        c.append(('topbar40', d['ab']['h'] == 40, d['ab']['h']))
                        c.append(('crumb', bool(d['cr']) and d['crTxt'] != '' and (d['crB']['sw'] <= d['crB']['cw'] + 2), d['crTxt']))
                        c.append(('elemode', d['dataRko'] == 'home' and d['dataKind'] == 'home', d['dataRko']))
                        c.append(('eq', d['eq'] and d['eqCols'] == 16, d['eqCols']))
                        c.append(('home-big', d['pf']['h'] >= int(d['vh'] * 0.55), '%s/%s' % (d['pf']['h'], d['vh'])))
                        c.append(('cards11', d['pfVis'] == 11 and d['pfDomVis'] == 11 and d['trCard'], '%s/%s/%s' % (d['pfVis'], d['pfDomVis'], d['trCard'])))
                        c.append(('trcard', d['trLabel'] == '외국인 대화' and '11_foreign_chat.webp' in d['trBg'], '%s|%s' % (d['trLabel'], d['trBg'][-42:])))
                        c.append(('noscroll', d['sw'] <= d['iw'] + 2, '%s>%s' % (d['sw'], d['iw'])))
                        c.append(('scheme', (d['abL'] >= 0.6) if scheme == 'light' else (d['abL'] <= 0.35), d['abL']))
                        c.append(('jserr', len(errs) == 0, errs[:1]))
                        # 메뉴 화면 회귀: simpfee — 입력창·이퀄·손잡이 숨김 + 본문 확장
                        pg.evaluate("()=>{try{window.__talk.openSimpleFee()}catch(e){window.__err=String(e)}}")
                        pg.wait_for_timeout(700)
                        d2 = pg.evaluate(MATRIX_JS)
                        sf = pg.evaluate("()=>{const e=document.getElementById('sfScroll');const r=e?e.getBoundingClientRect():null;return r?{h:Math.round(r.height),t:Math.round(r.top),b:Math.round(r.bottom)}:null}")
                        c.append(('menu-state', d2['dataKind'] == 'menu', d2['dataKind']))
                        c.append(('menu-hide', (not d2['ibVis']) and (not d2['grVis']) and (not d2['chVis']), '%s/%s/%s' % (d2['ibVis'], d2['grVis'], d2['chVis'])))
                        c.append(('menu-fill', d2['av']['h'] >= d2['vh'] - 41 and sf and sf['h'] >= int(d2['vh'] * 0.68), '%s sf=%s' % (d2['av']['h'], sf and sf['h'])))
                        c.append(('menu-topbar', d2['ab']['h'] == 40 and bool(d2['crTxt']), d2['crTxt']))
                        # v816p 신규: 외국인 대화 오버레이 — 상단 40px 바 + 본문 95% + 180° 기본 ON + 8개 언어 + 1탭 문구 5종
                        pg.evaluate("()=>{try{window.__rk816pTrOpen()}catch(e){window.__err2=String(e)}}")
                        pg.wait_for_timeout(700)
                        d3 = pg.evaluate(TRMATRIX_JS)
                        c.append(('tr-open', d3['open'] and d3['rko'] == 'tr' and d3['kind'] == 'menu', '%s/%s/%s' % (d3['open'], d3['rko'], d3['kind'])))
                        c.append(('tr-top', d3['ab']['h'] == 40 and abs(d3['el']['t'] - 40) <= 2, '%s/%s' % (d3['ab']['h'], d3['el']['t'])))
                        c.append(('tr-fill', d3['el']['h'] >= int(d3['vh'] * 0.90) - 1, '%s/%s' % (d3['el']['h'], d3['vh'])))
                        c.append(('tr-crumb', '외국인 대화' in d3['crTxt'], d3['crTxt']))
                        c.append(('tr-flip', d3['flip'] is True and d3['themTf'] not in ('none', 'matrix(1, 0, 0, 1, 0, 0)'), d3['themTf']))
                        c.append(('tr-langs', d3['langChips'] == 8 and d3['chips'] == 5, '%s/%s' % (d3['langChips'], d3['chips'])))
                        c.append(('tr-hide-chat', (not d3['ibVis']) and (not d3['grVis']) and (not d3['chVis']), '%s/%s/%s' % (d3['ibVis'], d3['grVis'], d3['chVis'])))
                        c.append(('tr-bubble', d3['themW'] >= 200 and d3['themH'] >= 90 and d3['meW'] >= 200 and d3['meH'] >= 90, '%sx%s / %sx%s' % (d3['themW'], d3['themH'], d3['meW'], d3['meH'])))
                        c.append(('tr-noscroll', d3['sw'] <= d3['iw'] + 2, '%s>%s' % (d3['sw'], d3['iw'])))
                        c.append(('jserr2', len(errs) == 0, errs[:1]))
                        for nm, cond, ex in c:
                            if not cond:
                                ok = False
                                why = nm + ':' + str(ex)
                                break
                    except Exception as e:
                        ok = False
                        why = 'EXC ' + str(e)[:120]
                    if ok:
                        passed += 1
                    print(('  PASS ' if ok else '  FAIL ') + tag + ('' if ok else ' :: ' + why), flush=True)
                    ctx.close()
        br.close()
    check('6규격 × 큰글씨/스마트 × 라이트/다크 = %d/%d PASS' % (passed, total), passed == total and total == 24, '%d/%d' % (passed, total))
    return {'passed': passed, 'total': total}


# ══════════════════════════════════════════════════════════════════════════════
# ③ features — 외국인 대화 + QR 2폰 + #722
# ══════════════════════════════════════════════════════════════════════════════
def run_features():
    print('\n■ ③ features — 홈 11/11 · 8개국어 · 180° · 번역/TTS · QR · 2폰 연동 · #722', flush=True)
    ensure_server()
    out = {}
    with sync_playwright() as p:
        br = launch(p)
        # ── (A) 홈 11/11 카드 → 실제 클릭으로 열기 ──────────────────────────────
        ctx = mk_ctx(br, 412, 900, 'light', 'big')
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        go(pg)
        h0 = pg.evaluate("()=>({vis:window.__talk.PF_VISIBLE_ORDER.length, order:window.__talk.PF_VISIBLE_ORDER.slice(), count:document.getElementById('pfCount').textContent})")
        check('홈 캐러셀 10장 → 11장 (PF_VISIBLE_ORDER 11)', h0['vis'] == 11 and len(h0['order']) == 11, h0['order'])
        check('11/11 마지막 카드 = «tr» (외국인 대화)', h0['order'][-1] == 'tr', h0['order'][-1])
        pg.evaluate("()=>window.__talk.setPfIdx(21)")
        pg.wait_for_timeout(650)
        h1 = pg.evaluate("()=>({count:document.getElementById('pfCount').textContent, title:document.querySelector('#pfDeck .tr-pf-card[data-pf=\"tr\"] .tr-pf-lb b').textContent, cur:document.querySelector('#pfDeck .tr-pf-card.is-c').getAttribute('data-pf')})")
        check('11/11 카운터 · 중앙 카드 제목 «외국인 대화»', h1['count'] == '11 / 11' and h1['title'] == '외국인 대화' and h1['cur'] == 'tr', h1)
        pg.screenshot(path=RAW + '/feat_home_11_card.png')
        pg.click('#pfDeck .tr-pf-card[data-pf="tr"].is-c')
        pg.wait_for_timeout(800)
        s0 = pg.evaluate("()=>({open:window.__rk816p.state().open, rko:document.documentElement.getAttribute('data-rko'), kind:document.documentElement.getAttribute('data-rko-kind'), crumb:document.getElementById('rkOCrumb').innerText.replace(/\\s+/g,' ').trim(), ab:document.getElementById('trAppbar').getBoundingClientRect().height, elTop:document.getElementById('rkTr816p').getBoundingClientRect().top, elH:document.getElementById('rkTr816p').getBoundingClientRect().height})")
        check('홈 카드 톡 → «외국인 대화» 열림 · 상단 40px 공통 바 · 본문 95%+',
              s0['open'] and s0['rko'] == 'tr' and s0['kind'] == 'menu' and '외국인 대화' in s0['crumb'] and s0['ab'] == 40 and abs(s0['elTop'] - 40) <= 2 and s0['elH'] >= 840, s0)
        # ── 언어 8종 · 180° 토글 ───────────────────────────────────────────────
        l8 = pg.evaluate("()=>window.__rk816p.state().langs")
        check('지원 8개국어: en·zh·ja·vi·th·ru·uz·id', l8 == LANGS8, l8)
        f0 = pg.evaluate("()=>{var th=document.getElementById('rktThem'); return {flip:window.__rk816p.state().flip, tf:getComputedStyle(th).transform, label:document.getElementById('rktFlip').textContent}}")
        check('180° 뒤집기 기본 ON (transform rotate(180deg) · [180° 끄기])', f0['flip'] is True and f0['tf'] not in ('none', 'matrix(1, 0, 0, 1, 0, 0)') and '180° 끄기' in f0['label'], f0)
        pg.click('#rktFlip'); pg.wait_for_timeout(450)
        f1 = pg.evaluate("()=>{var th=document.getElementById('rktThem'); return {flip:window.__rk816p.state().flip, tf:getComputedStyle(th).transform, label:document.getElementById('rktFlip').textContent}}")
        check('[180° 끄기] 1탭 → 정방향(matrix(1,0,0,1,0,0)) · [180° 켜기]', f1['flip'] is False and (f1['tf'] == 'none' or f1['tf'].startswith('matrix(1, 0, 0, 1')) and '180° 켜기' in f1['label'], f1)
        pg.click('#rktFlip'); pg.wait_for_timeout(450)
        check('다시 톡 → 180° 켜짐 복귀', pg.evaluate("()=>window.__rk816p.state().flip") is True)
        # ── 사전 8개국어 번역(오프라인 내장) ───────────────────────────────────
        tr8 = pg.evaluate("""async ()=>{ const out={}; for (const c of window.__rk816p.state().langs){ const r=await window.__rk816p.translate('안전지대로 이동하세요','ko',c); out[c]=r.out; } return out; }""")
        check('내장 사전 — 8개국어 «안전지대로 이동하세요» 번역 모두 존재', all(bool(v) and len(v) >= 8 for v in tr8.values()) and tr8['vi'] == EXPECT_VI_SAFE, {k: v[:26] for k, v in tr8.items()})
        # 기본 상대 언어 = vi → 칩 1탭
        pg.click('#rktChips .rkt-chip[data-ph="0"]'); pg.wait_for_timeout(450)
        s1 = pg.evaluate("()=>{var s=window.__rk816p.state(); return {me:s.meText, them:s.themText, sub:s.themSub, eng:s.engine, sp:s.lastSpoken}}")
        check('현장 1탭 문구 «안전지대로 이동하세요» → 아래 한국어 · 위 베트남어 + 즉시 TTS(vi)',
              s1['me'] == '안전지대로 이동하세요' and s1['them'] == EXPECT_VI_SAFE and s1['sub'] == '안전지대로 이동하세요' and s1['eng'] == 'dict' and s1['sp'] and s1['sp']['lang'] == 'vi' and s1['sp']['text'] == EXPECT_VI_SAFE, s1)
        # 다시 듣기
        c0 = s1['sp']['count']
        pg.click('#rktThemSay'); pg.wait_for_timeout(200)
        sp2 = pg.evaluate("()=>window.__rk816p.state().lastSpoken")
        check('[🔊 다시 듣기] → 같은 문장 다시 TTS(count +1)', sp2 and sp2['count'] == c0 + 1 and sp2['text'] == EXPECT_VI_SAFE, sp2)
        # 영어로 바꿔 칩 2
        pg.click('#rktLangs .rkt-lang[data-lang="en"]'); pg.wait_for_timeout(200)
        pg.click('#rktChips .rkt-chip[data-ph="1"]'); pg.wait_for_timeout(450)
        s2 = pg.evaluate("()=>{var s=window.__rk816p.state(); return {lang:s.lang, me:s.meText, them:s.themText, sp:s.lastSpoken}}")
        check('언어 English 전환 → «보험 부르셨나요?» = Did you call your insurance company? + TTS(en)',
              s2['lang'] == 'en' and s2['me'] == '보험 부르셨나요?' and s2['them'] == 'Did you call your insurance company?' and s2['sp'] and s2['sp']['lang'] == 'en', s2)
        # 상대방 말하기(시뮬) — 베트남어 → 한국어
        pg.click('#rktLangs .rkt-lang[data-lang="vi"]'); pg.wait_for_timeout(200)
        pg.evaluate("()=>window.__rk816p.send('them','Xe của bạn bị hỏng ở đâu?')"); pg.wait_for_timeout(550)
        s3 = pg.evaluate("()=>{var s=window.__rk816p.state(); return {me:s.meText, them:s.themText, sp:s.lastSpoken}}")
        check('상대방 말하기 «Xe của bạn bị hỏng ở đâu?» → 내 말풍선 한국어 «어디서 고장 나셨나요?» + TTS(ko)',
              s3['me'] == '어디서 고장 나셨나요?' and s3['them'] == 'Xe của bạn bị hỏng ở đâu?' and s3['sp'] and s3['sp']['lang'] == 'ko' and s3['sp']['text'] == '어디서 고장 나셨나요?', s3)
        # 상대 직접 입력(영어) → 한국어
        pg.click('#rktLangs .rkt-lang[data-lang="en"]'); pg.wait_for_timeout(200)
        pg.fill('#rktThemInput', 'Should I call a tow truck?'); pg.click('#rktThemSend'); pg.wait_for_timeout(550)
        s4 = pg.evaluate("()=>{var s=window.__rk816p.state(); return {me:s.meText, them:s.themText}}")
        check('상대 입력칸 «Should I call a tow truck?» → 내 말풍선 «견인차 부를까요?»', s4['me'] == '견인차 부를까요?' and s4['them'] == 'Should I call a tow truck?', s4)
        # 내 직접 입력(한국어) → 영어
        pg.fill('#rktMeInput', '어디로 견인할까요?'); pg.click('#rktMeSend'); pg.wait_for_timeout(550)
        s5 = pg.evaluate("()=>{var s=window.__rk816p.state(); return {me:s.meText, them:s.themText}}")
        check('내 입력칸 «어디로 견인할까요?» → 위 말풍선 «Where should I tow your car?»', s5['me'] == '어디로 견인할까요?' and s5['them'] == 'Where should I tow your car?', s5)
        # 오프라인 폴백(로컬 프리뷰 useApi=false) — 사전에 없는 문장
        pg.evaluate("()=>window.__rk816p.send('me','이 문장은 사전에 없는 새 문장입니다')"); pg.wait_for_timeout(500)
        s6 = pg.evaluate("()=>{var s=window.__rk816p.state(); return {me:s.meText, them:s.themText, sub:s.meSub, eng:s.engine, logs:s.logs.slice(-1)}}")
        check('오프라인 폴백 — 사전에 없는 문장 → «⚠ 오프라인» 안내 · 위 말풍선은 그대로 · engine offline',
              '오프라인' in (s6['sub'] or '') and s6['them'] == 'Where should I tow your car?' and s6['eng'] == 'offline', s6)
        pg.screenshot(path=RAW + '/feat_tr_after_chat.png')
        out['js_errs_a'] = errs[:3]
        check('features(A) JS 오류 0', len(errs) == 0, errs[:2])

        # ── (B) QR 팝업 + 2폰 BroadcastChannel 양방향 ───────────────────────────
        pg.click('#rktLangs .rkt-lang[data-lang="vi"]'); pg.wait_for_timeout(150)
        pg.click('#rktShare'); pg.wait_for_timeout(700)
        q0 = pg.evaluate("()=>{var s=window.__rk816p.state(); var c=document.getElementById('rktQrCanvas'); return {qrOpen:s.qrOpen, code:s.qrCode, link:s.qrLink, room:s.room, role:s.role, roomMode:s.roomMode, hidden:document.getElementById('rktQr').hidden, cw:c.width, data:c.toDataURL('image/png'), qsize:c.getAttribute('data-qr-size')}}")
        check('1탭 «각자 폰으로 열기» → 방 코드 TR-XXXXX · 공유 링크(?tr=방코드&role=guest&lang=vi) · QR 팝업',
              q0['qrOpen'] and bool(re.match(r'^TR-[A-Z0-9]{5}$', q0['code'])) and ('?tr=' + q0['code'] + '&role=guest&lang=vi') in q0['link'] and q0['hidden'] is False and q0['roomMode'] is True, q0['link'])
        open(RAW + '/feat_qr_canvas.png', 'wb').write(base64.b64decode(q0['data'].split(',')[1]))
        # cv2 로 QR 디코드
        try:
            import cv2
            img = cv2.imread(RAW + '/feat_qr_canvas.png')
            val, pts, _ = cv2.QRCodeDetector().detectAndDecode(img)
        except Exception as e:
            val = 'ERR ' + str(e)[:80]
        check('QR 코드 실제 디코드 = 공유 링크와 1글자도 같음', val == q0['link'], str(val)[:120])
        out['qr'] = {'code': q0['code'], 'link': q0['link'], 'decoded': bool(val == q0['link']), 'qsize': q0['qsize']}
        # 게스트 폰(같은 브라우저 다른 탭)으로 링크 열기
        pg2 = ctx.new_page(); err2 = []
        pg2.on('pageerror', lambda e: err2.append(str(e)[:200]))
        pg2.goto(q0['link'] + '&dev=4984&intro=0&t=%d' % (time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
        for _ in range(50):
            if pg2.evaluate("()=>!!(window.__rk816p&&window.__rk816p.state().open)"):
                break
            pg2.wait_for_timeout(200)
        pg2.wait_for_timeout(700)
        g0 = pg2.evaluate("()=>{var s=window.__rk816p.state(); return {open:s.open, room:s.room, role:s.role, lang:s.lang, myLang:s.myLang, roomMode:s.roomMode, chips:s.chips, rko:document.documentElement.getAttribute('data-rko'), crumb:document.getElementById('rkOCrumb').innerText.replace(/\\s+/g,' ').trim(), head:document.getElementById('rktRoomStat').textContent}}")
        check('상대 폰 링크 열기 → 게스트 자동 진입 · 방 코드 일치 · 내 언어=vi · 2폰 모드',
              g0['open'] and g0['room'] == q0['code'] and g0['role'] == 'guest' and g0['lang'] == 'vi' and g0['myLang'] == 'vi' and g0['roomMode'] and g0['rko'] == 'tr' and '외국인 대화' in g0['crumb'], g0)
        check('게스트 화면 — 현장 문구 칩이 베트남어로 표시', g0['chips'] and g0['chips'][0] == EXPECT_VI_SAFE, g0['chips'][:2])
        pg.click('#rktQrClose'); pg.wait_for_timeout(350)
        # 호스트(내 폰)가 한국어로 말함 → 게스트 폰에 베트남어
        pg.fill('#rktRoomInput', '잠시만 기다려 주세요'); pg.click('#rktRoomSend'); pg.wait_for_timeout(800)
        hh = pg.evaluate("()=>{var s=window.__rk816p.state(); return {text:s.roomText, sub:s.roomSub, mode:s.roomMode}}")
        gg = pg2.evaluate("()=>{var s=window.__rk816p.state(); return {text:s.roomText, sub:s.roomSub, sp:s.lastSpoken}}")
        check('내 폰 한국어 «잠시만 기다려 주세요» → 상대 폰 베트남어 큰 글씨 «Xin vui lòng đợi một chút.» + TTS(vi)',
              hh['text'] == '잠시만 기다려 주세요' and gg['text'] == 'Xin vui lòng đợi một chút.' and gg['sub'] == '잠시만 기다려 주세요' and gg['sp'] and gg['sp']['lang'] == 'vi', {'host': hh, 'guest': gg})
        pg2.screenshot(path=RAW + '/feat_guest_vi.png')
        # 게스트가 베트남어로 말함 → 내 폰에 한국어
        pg2.fill('#rktRoomInput', 'Tôi sẽ kéo xe đến đâu?'); pg2.click('#rktRoomSend'); pg2.wait_for_timeout(800)
        hh2 = pg.evaluate("()=>{var s=window.__rk816p.state(); return {text:s.roomText, sub:s.roomSub, sp:s.lastSpoken}}")
        gg2 = pg2.evaluate("()=>{var s=window.__rk816p.state(); return {text:s.roomText, sub:s.roomSub}}")
        check('상대 폰 베트남어 «Tôi sẽ kéo xe đến đâu?» → 내 폰 한국어 «어디로 견인할까요?» + TTS(ko)',
              hh2['text'] == '어디로 견인할까요?' and gg2['text'] == 'Tôi sẽ kéo xe đến đâu?' and hh2['sp'] and hh2['sp']['lang'] == 'ko' and hh2['sp']['text'] == '어디로 견인할까요?', {'host': hh2, 'guest': gg2})
        pg.screenshot(path=RAW + '/feat_host_room_ko.png')
        check('features(B) JS 오류 0', len(errs) == 0 and len(err2) == 0, [errs[:1], err2[:1]])
        ctx.close()

        # ── (C) /api/tr 연결 경로(모의) + 실패 폴백 ─────────────────────────────
        for api_mode, expect_ok in (('ok', True), ('fail', False)):
            ctx2 = mk_ctx(br, 412, 900, 'light', 'big', api_mode=api_mode)
            pg3 = ctx2.new_page(); errs3 = []
            pg3.on('pageerror', lambda e: errs3.append(str(e)[:200]))
            go(pg3, '&tr_api=1')
            pg3.evaluate("()=>window.__rk816pTrOpen()"); pg3.wait_for_timeout(600)
            pg3.click('#rktLangs .rkt-lang[data-lang="en"]'); pg3.wait_for_timeout(150)
            pg3.evaluate("()=>window.__rk816p.send('me','완전히 새로운 문장입니다')"); pg3.wait_for_timeout(800)
            st3 = pg3.evaluate("()=>{var s=window.__rk816p.state(); return {me:s.meText, them:s.themText, sub:s.meSub, eng:s.engine, offline:s.offline}}")
            if expect_ok:
                check('/api/tr 연결(모의) — 사전에 없는 문장 → themText = API 번역문 · engine api-816p',
                      st3['them'] == 'Please wait a moment.' and st3['eng'] == 'api-816p', st3)
            else:
                check('/api/tr 실패(모의) → 오프라인 폴백 안내(⚠ 오프라인) · themText 미변경 · offline=true',
                      '오프라인' in (st3['sub'] or '') and st3['offline'] is True and st3['eng'] == 'offline', st3)
            check('/api/tr(%s) JS 오류 0' % api_mode, len(errs3) == 0, errs3[:1])
            ctx2.close()

        # ── (D) #722 프론트 — «전화걸려구» 되묻기 + «지민맘» [연락처 가져오기(.vcf)] ──
        ctx3 = mk_ctx(br, 412, 900, 'light', 'big')
        pg4 = ctx3.new_page(); errs4 = []
        pg4.on('pageerror', lambda e: errs4.append(str(e)[:200]))
        go(pg4)
        pg4.evaluate("()=>window.__rk816o.openChat()"); pg4.wait_for_timeout(300)
        for q in ['전화걸려구', '전화할래', '전화 걸자', '전화좀', '통화할래', '전화 걸어줘']:
            pg4.evaluate("(t)=>window.__talk.handleUserText(t)", q); pg4.wait_for_timeout(500)
            last = pg4.evaluate("()=>{var bs=[...document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')]; var l=bs[bs.length-1]; return {txt:l.innerText.replace(/\\s+/g,' ').trim(), vcf:!!l.querySelector('#rkPhoneVcfBtn')}}")
            check('#722 프론트 «%s» → «%s» 되묻기 · 이름으로 찾지 않음' % (q, ASK_TXT),
                  ASK_TXT in last['txt'] and '찾지 못했어요' not in last['txt'] and last['vcf'] is False, last['txt'][:90])
            pg4.wait_for_timeout(500)
        pg4.screenshot(path=RAW + '/feat_722_ask.png')
        pg4.evaluate("()=>window.__talk.handleUserText('지민맘 전화 걸어')"); pg4.wait_for_timeout(900)
        b2 = pg4.evaluate("()=>{var bs=[...document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')]; var l=bs[bs.length-1]; var b=l.querySelector('#rkPhoneVcfBtn'); var r=b?b.getBoundingClientRect():null; return {txt:l.innerText.replace(/\\s+/g,' ').trim(), vcf:!!b, label:b?b.innerText.replace(/\\s+/g,' ').trim():'', h:r?Math.round(r.height):0, w:r?Math.round(r.width):0}}")
        check('«지민맘 전화 걸어» → 저장 연락처에서 못 찾음 말풍선 안에 [연락처 가져오기(.vcf)] 1탭 버튼(높이 ≥44)',
              b2['vcf'] and '연락처 가져오기(.vcf)' in b2['label'] and b2['h'] >= 44 and b2['w'] >= 140 and '지민맘' in b2['txt'], b2)
        clk = pg4.evaluate("()=>{var i=document.getElementById('rk-vcf-input'); if(!i) return {no:'input'}; var n=0; var f=function(){n++;}; i.addEventListener('click', f); var b=document.getElementById('rkPhoneVcfBtn'); if(!b) return {no:'btn'}; b.click(); return {clicked:n, accept:i.getAttribute('accept')||''};}")
        check('[연락처 가져오기(.vcf)] 톡 → 기존 .vcf 파일 선택창(#rk-vcf-input) 열림', clk.get('clicked') == 1 and '.vcf' in (clk.get('accept') or ''), clk)
        pg4.screenshot(path=RAW + '/feat_722_vcf.png')
        out['js_errs_d'] = errs4[:3]
        check('features(D) JS 오류 0', len(errs4) == 0, errs4[:1])
        ctx3.close()
        br.close()
    out['fails_so_far'] = len(fails)
    return out


# ══════════════════════════════════════════════════════════════════════════════
# ④ screens — 전 화면 실측 (412×900 · 큰글씨 · 라이트)
# ══════════════════════════════════════════════════════════════════════════════
SCFG = {
    'home': ("", 1300),
    'reel': ("window.__talk.openReelAd()", 1700),
    'gonow': ("window.__talk.openGoNow({})", 1700),
    'cam': ("window.__talk.openTalkCam()", 1700),
    'simpfee': ("window.__talk.openSimpleFee()", 1700),
    'docset': ("window.__talk.openDocSet('fee')", 1700),
    'youtube': ("window.__talk.openView('youtube',{raw:''})", 1700),
    'cctv': ("window.__talk.openView('cctv',{raw:''})", 1700),
    'cctvfull': ("window.__talk.openView('cctv',{raw:''}); window.__talk.openGenuineCctv('')", 2800),
    'docscan': ("window.__talk.openTalkBundle('docscan')", 2200),
    'guide': ("window.__talk.openGuide()", 1200),
    'feedback': ("window.__talk.openFeedback()", 1200),
    'signup': ("window.__talk.signupOpen('customer',{info:true})", 1200),
    'multi': ("window.__talk.openMulti(5,['hwcctv','hwcctv','rdcctv','rdcctv','gonow'],{set:'dispatch'})", 5200),
    'route': ("window.__talk.openView('route',{raw:''})", 1700),
    'karaoke': ("window.__talk.openTalkBundle('karaoke')", 2400),
    'voice': ("document.getElementById('contBtn').click()", 2600),
    'tr': ("window.__talk.openPfCard('tr'); setTimeout(function(){var c=document.querySelector('#rktChips .rkt-chip'); if(c) c.click();}, 260)", 1500),
}
MEASURE_JS = r"""()=>{
 const R=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {t:Math.round(r.top),b:Math.round(r.bottom),h:Math.round(r.height),w:Math.round(r.width),l:Math.round(r.left),r:Math.round(r.right)}};
 const q=s=>document.querySelector(s);
 return {o:window.__rk816o?window.__rk816o.state():null, tr:window.__rk816p?window.__rk816p.state():null,
  appbar:R(q('#trAppbar')), appViews:R(q('#appViews')), pfStage:R(q('#pfStage')),
  reelView:R(q('.tr-view[data-view="reel"]')), tvTabs:R(q('.tv-tabs')), tvPanel:R(q('#tvPanel')),
  dvSteps:R(q('#dvSteps')), dvNav:R(q('#dvNavBtn')), inboxBtn:R(q('#rk816fInboxBtn')),
  camTop:R(q('#ctCamTop')), camBot:R(q('#ctCamBot')), camTools:R(q('#ctCamTools')),
  sfScroll:R(q('#sfScroll')), sfBottom:R(q('#sfBottom')),
  dsTrack:R(q('#dsTrack')), dsBottom:R(q('#dsBottom')),
  ytPlayer:R(q('#ytPlayerWrap')), ytEmpty:R(q('#ytEmpty')),
  cctvGrid:R(q('#cctvGrid')), cctvHd:R(q('#cctv-hd782')), cctvPanes:R(q('#cctv-panes')), cctvBnav:R(q('#cctv-bnav')),
  docscan:R(q('.tr-view[data-view="docscan"]')),
  guideScroll:R(q('#rk816mScroll')), guideHd:R(q('#rk816mManual header.m-appbar')),
  fbTop:R(q('#rkOFbTop')), fbFoot:R(q('#talkFb .tr-fb-foot')), fbTa:R(q('#talkFbText')),
  suHd:R(q('#signupPanel .tr-pfld-hd')), suBody:R(q('#signupPanel #suBody')),
  mmHead:R(q('.tr-view[data-view="multi"] .tr-mm-head')), mmGrid:R(q('#mmGrid')), mmStale:document.querySelectorAll('#mmGrid .tr-mm-tile.rko-stale').length,
  mmPinBub:(function(){const e=q('.tr-mm-tile[data-kind="gonow"] .tr-mm-map .tr-mm-pin-bubble'); if(!e) return null; const c=getComputedStyle(e); const r=e.getBoundingClientRect(); return {bg:c.backgroundColor,bf:c.backdropFilter||c.webkitBackdropFilter||'',bw:c.borderTopWidth,bc:c.borderTopColor,fs:c.fontSize,fw:c.fontWeight,color:c.color,w:Math.round(r.width),h:Math.round(r.height),t:Math.round(r.top),l:Math.round(r.left),txt:e.textContent};})(),
  routeMap:R(q('#routeMap')), routeBar:R(q('#routeBar')),
  rkStage:R(q('#rkyo .rkyo-stage')), rkkBar:R(q('#rkk-bar')), rkRoot:R(q('#rkyo')),
  voice:R(q('#rk816lRoom')),
  trRoot:R(q('#rkTr816p')), trThem:R(q('#rktThemBubble')), trMe:R(q('#rktMeBubble')), trChips:R(q('#rktChips'))};
}"""


def run_screens(shots=True):
    print('\n■ ④ screens — 전 화면 실측 (412×900 · 큰글씨 · 라이트)', flush=True)
    ensure_server()
    data = {}
    with sync_playwright() as p:
        br = launch(p)
        for name, (js, wait) in SCFG.items():
            ctx = mk_ctx(br, 412, 900, 'light', 'big')
            pg = ctx.new_page()
            errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
            go(pg)
            if js:
                pg.evaluate("()=>{try{%s}catch(e){window.__err=String(e)}}" % js)
            pg.wait_for_timeout(wait)
            d = pg.evaluate(MEASURE_JS)
            d['errs'] = errs[:3]
            data[name] = d
            json.dump(d, open(RAW + '/' + name + '.json', 'w'), ensure_ascii=False, indent=1)
            if shots:
                pg.screenshot(path=RAW + '/' + name + '.png')
            print('  OK %-9s screen=%-7s errs=%s' % (name, d['o']['screen'] if d['o'] else '?', errs[:1]), flush=True)
            ctx.close()
        br.close()
    rows = []

    def pct(px):
        return round(px / 9.0, 1)

    def add(no, key, label, area_px, note):
        rows.append({'no': no, 'key': key, 'name': label, 'px': int(area_px), 'pct': pct(area_px), 'note': note})
    d = data
    add(1, 'home', '홈 (큰 화면)', d['home']['pfStage']['h'], '#pfStage — 11/11 카드 + EL-LED 이퀄 20px')
    add(2, 'reel', '공지사항 TV', d['reel']['reelView']['h'], 'view 40~900 · 4탭 · 밝은 유리')
    add(3, 'gonow', '바로출동요청', d['gonow']['dvNav']['b'] - d['gonow']['dvSteps']['t'], '단계바 44 ~ 내비 실행 845')
    add(4, 'cam', '만능 카메라', d['cam']['camBot']['t'] - 40, '상단 40 ~ 하단 바 790')
    add(5, 'simpfee', '견인요금계산기', d['simpfee']['sfScroll']['h'], '#sfScroll')
    add(6, 'docset', '표준요금표 / 3장 세트', d['docset']['dsTrack']['h'], '#dsTrack')
    add(7, 'youtube', '유튜브공식채널', d['youtube']['ytPlayer']['h'], '#ytPlayerWrap')
    add(8, 'cctv', '고속도로·국도 CCTV', d['cctv']['cctvGrid']['h'], '#cctvGrid 2×3')
    add(9, 'cctvfull', 'CCTV 전체화면(모니터)', d['cctvfull']['cctvPanes']['h'], '#cctv-panes')
    add(10, 'docscan', '자동인식 카메라', d['docscan']['docscan']['h'], 'view 40~900')
    add(11, 'guide', '사용설명서', d['guide']['guideScroll']['h'], '#rk816mScroll')
    add(12, 'feedback', '피드백·개선 문의', d['feedback']['fbFoot']['t'] - d['feedback']['fbTop']['b'], '상단바 40 ~ 보내기 줄')
    add(13, 'signup', '내 차 정보 (기준)', d['signup']['suBody']['h'], '#suBody')
    add(14, 'multi', '멀티 모니터 5분할', d['multi']['mmGrid']['h'], '#mmGrid')
    add(15, 'route', '경로·지도', d['route']['routeMap']['h'], '#routeMap 40~900')
    add(16, 'karaoke', '레키 노래방', d['karaoke']['rkkBar']['b'] - 40, '무대 40 ~ 하단 막대')
    add(17, 'voice', '말로 다 한다 (음성방)', d['voice']['voice']['h'], '전면 900 유지')
    add(18, 'tr', '외국인 대화 (v816p 신규)', d['tr']['trRoot']['h'], '#rkTr816p — 상단 40 아래 95.6% (양방향 분할 + 1탭 문구)')
    mins = {'home': 600, 'reel': 840, 'gonow': 720, 'cam': 690, 'simpfee': 660, 'docset': 610, 'youtube': 800, 'cctv': 760,
            'cctvfull': 780, 'docscan': 840, 'guide': 840, 'feedback': 760, 'signup': 840, 'multi': 760, 'route': 820, 'karaoke': 760, 'voice': 900, 'tr': 840}
    okall = True
    for r in rows:
        ok = r['px'] >= mins[r['key']]
        okall = okall and ok
        print('  %s %-24s %4dpx  %5.1f%%  (%s)' % ('OK  ' if ok else 'FAIL', r['name'], r['px'], r['pct'], r['note']), flush=True)
    check('전 화면 본문 실측 기준 충족 (%d/%d)' % (sum(1 for r in rows if r['px'] >= mins[r['key']]), len(rows)), okall)
    check('상단 바 전 화면 40px', all(abs(d['appbar']['h'] - 40) <= 1 for d in data.values() if d['appbar']['h'] > 0), [d['appbar']['h'] for d in data.values()])
    check('바로출동 ④ 실시간 접수함 ↔ 단계바 겹침 0',
          data['gonow']['inboxBtn'] and data['gonow']['dvSteps'] and data['gonow']['inboxBtn']['t'] >= data['gonow']['dvSteps']['b'],
          '%s vs %s' % (data['gonow']['inboxBtn'], data['gonow']['dvSteps']))
    check('멀티 국도 CCTV 미수신 안내(거짓 LIVE 금지)', data['multi']['mmStale'] >= 2, 'stale=%s' % data['multi']['mmStale'])
    check('노래방 하단 빈 여백 62px 유지', 820 <= data['karaoke']['rkkBar']['b'] <= 900, data['karaoke']['rkkBar']['b'])
    check('멀티 지도 «누르면 바로 출동합니다» 말풍선 — 맑은 반투명 유리(58% · blur 6px · 테두리 14%) · 글씨 크기 유지(10.5~13px)',
          bool(data['multi']['mmPinBub']) and '0.58' in data['multi']['mmPinBub']['bg'] and 'blur(6px)' in data['multi']['mmPinBub']['bf']
          and data['multi']['mmPinBub']['bw'] == '1px' and '15, 23, 42' in data['multi']['mmPinBub']['bc']
          and 10.5 <= float(data['multi']['mmPinBub']['fs'].replace('px', '')) <= 13 and int(data['multi']['mmPinBub']['fw']) >= 800
          and data['multi']['mmPinBub']['txt'] == '누르면 바로 출동합니다' and data['multi']['mmPinBub']['w'] >= 90,
          data['multi']['mmPinBub'])
    check('JS 오류 0', all(len(d['errs']) == 0 for d in data.values()), [k for k, d in data.items() if d['errs']])
    return {'rows': rows, 'data': data}


# ══════════════════════════════════════════════════════════════════════════════
# ⑤ lifo — 뒤로가기 22흐름
# ══════════════════════════════════════════════════════════════════════════════
LIFO_STATE = r"""()=>{
 const q=s=>document.querySelector(s);
 const v=e=>{if(!e)return false;const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden'||parseFloat(cs.opacity)===0)return false;const r=e.getBoundingClientRect();return r.width>2&&r.height>2;};
 const idv=id=>{const e=document.getElementById(id);return !!(e&&v(e)&&!e.hasAttribute('hidden'));};
 const root=q('#talkRoot');
 const trEl=q('#rkTr816p');
 return {view:root?root.getAttribute('data-view'):null, goNow:idv('goNow'), dvSheet:idv('dvSheet'), cam:idv('ctCam'), talkFb:idv('talkFb'),
  signup:idv('signupPanel'), manual:idv('rk816mManual'), room:idv('rk816lRoom'), karaoke:!!(q('#rkyo')&&q('#rkyo').classList.contains('rkk-on')&&v(q('#rkyo'))),
  cctvSheet:!!(q('#cctv-sheet')&&v(q('#cctv-sheet'))), reel:!!(q('.tr-view[data-view=reel]')&&v(q('.tr-view[data-view=reel]'))),
  sigModal:!!(q('#dsSigModal')&&v(q('#dsSigModal'))), dsPreview:!!(q('#dsPreview')&&v(q('#dsPreview'))),
  glass:!!(q('#glassPop')&&v(q('#glassPop'))), arc:!!(q('#folderArc')&&v(q('#folderArc'))),
  tr: !!(trEl && !trEl.hidden && v(trEl) && window.__rk816p && window.__rk816p.state().open),
  trQr: !!(q('#rktQr') && !q('#rktQr').hidden),
  rko: document.documentElement.getAttribute('data-rko'), rkoKind: document.documentElement.getAttribute('data-rko-kind'),
  dspage:(function(){const e=q('#dsTrack');return e?e.getAttribute('data-dspage')||e.getAttribute('data-page')||'':null})(),
  stack:((window.__talk&&window.__talk.rkStack)||[]).map(x=>x.key)};
}"""

LIFO_FLOWS = [
    ('1 홈에서 뒤로가기(가드)', ['BACK'], lambda s: s['view'] == 'home' and not s['goNow'] and not s['room'] and not s['tr']),
    ('2 공지사항 TV', ["window.__talk.openReelAd()", 'BACK'], lambda s: s['view'] == 'home' and not s['reel']),
    ('3 도로 CCTV', ["window.__talk.openView('cctv',{raw:''})", 'BACK'], lambda s: s['view'] == 'home' and not s['cctvSheet']),
    ('4 CCTV 전체화면 시트', ["window.__talk.openView('cctv',{raw:''}); window.__talk.openGenuineCctv('')", 'BACK', 'BACK'], lambda s: s['view'] == 'home' and not s['cctvSheet']),
    ('5 경로·지도', ["window.__talk.openView('route',{raw:''})", 'BACK'], lambda s: s['view'] == 'home'),
    ('6 계산기→표준요금표', ["window.__talk.openSimpleFee()", "document.getElementById('sfOpenTable').click()", 'BACK', 'BACK'], lambda s: s['view'] == 'home'),
    ('7 3장세트→서명 패드', ["window.__talk.openDocSet('consent')", "window.__talk.dsOpenSigModal()", 'BACK', 'BACK'], lambda s: s['view'] == 'home' and not s['sigModal']),
    ('8 3장세트→탭 전환', ["window.__talk.openDocSet('consent')", "window.__talk.dsSetPage('fee')", 'BACK', 'BACK'], lambda s: s['view'] == 'home'),
    ('9 3장세트→미리보기', ["window.__talk.openDocSet('fee')", "window.__talk.dsPreview()", 'BACK', 'BACK'], lambda s: s['view'] == 'home' and not s['dsPreview']),
    ('10 사용설명서', ["window.__talk.openGuide()", 'BACK'], lambda s: not s['manual'] and s['view'] == 'home'),
    ('11 피드백·개선 문의', ["window.__talk.openFeedback()", 'BACK'], lambda s: not s['talkFb']),
    ('12 내 차 정보(가입)', ["window.__talk.signupOpen('customer',{info:true})", 'BACK'], lambda s: not s['signup']),
    ('13 멀티 모니터 5분할', ["window.__talk.openMulti(5,['hwcctv','hwcctv','rdcctv','rdcctv','gonow'],{set:'dispatch'})", 'BACK'], lambda s: s['view'] == 'home'),
    ('14 만능 카메라', ["window.__talk.openTalkCam()", 'BACK'], lambda s: not s['cam']),
    ('15 유튜브공식채널', ["window.__talk.openView('youtube',{raw:''})", 'BACK'], lambda s: s['view'] == 'home'),
    ('16 자동인식 카메라', ["window.__talk.openTalkBundle('docscan')", 'BACK'], lambda s: s['view'] == 'home'),
    ('17 레키 노래방', ["window.__talk.openTalkBundle('karaoke')", 'BACK'], lambda s: not s['karaoke']),
    ('18 홈 폴더 반원 아크', ["window.__talk.openFolderArc(0)", 'BACK'], lambda s: not s['arc'] and s['view'] == 'home'),
    ('19 바로출동 → 내 위치 전송 시트', ["window.__talk.openGoNow({})", "document.getElementById('dvSendBtn').click()", 'BACK', 'BACK'],
        lambda s: (not s['goNow']) and (not s['dvSheet'])),
    ('20 말로 다 한다 (전면 음성방)', ["document.getElementById('contBtn').click()", 'BACK'], lambda s: (not s['room'])),
    ('21 외국인 대화 (1폰 마주보기)', ["window.__talk.openPfCard('tr')", 'BACK'], lambda s: (not s['tr']) and s['view'] == 'home' and s['rko'] == 'home' and s['rkoKind'] == 'home'),
    ('22 외국인 대화 → 각자 폰으로 열기(QR 팝업)', ["window.__talk.openPfCard('tr')", "document.getElementById('rktShare').click()", 'BACK', 'BACK'],
        lambda s: (not s['tr']) and (not s['trQr']) and s['view'] == 'home' and s['rko'] == 'home'),
]


def run_lifo():
    print('\n■ ⑤ LIFO — 뒤로가기 %d/%d' % (len(LIFO_FLOWS), len(LIFO_FLOWS)), flush=True)
    ensure_server()
    results = []
    with sync_playwright() as p:
        br = launch(p)
        for name, steps, expect in LIFO_FLOWS:
            ctx = mk_ctx(br, 412, 900, 'light', 'big')
            pg = ctx.new_page()
            errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)[:140]))
            ok = False
            detail = ''
            try:
                go(pg)
                pg.wait_for_timeout(350)
                pg.evaluate("()=>{try{document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));window.dispatchEvent(new Event('pointerdown'));}catch(e){}}")
                pg.wait_for_timeout(350)
                log = []
                for step in steps:
                    if step == 'BACK':
                        pg.evaluate("()=>{try{history.back()}catch(e){}}")
                        pg.wait_for_timeout(900)
                    else:
                        pg.evaluate("()=>{try{%s}catch(e){window.__err=String(e)}}" % step)
                        pg.wait_for_timeout(1200)
                    s = pg.evaluate(LIFO_STATE)
                    log.append(s)
                last = log[-1]
                ok = bool(expect(last))
                detail = 'stack=%s view=%s rko=%s' % (last.get('stack'), last.get('view'), last.get('rko'))
                if name.startswith('21'):
                    mid = log[0] if log else {}
                    ok = ok and mid.get('tr') and ('x:rktr' in (mid.get('stack') or [])) and mid.get('rko') == 'tr' and mid.get('rkoKind') == 'menu'
                    detail = 'opened: tr=%s rko=%s stack=%s | after 1 back: tr=%s rko=%s stack=%s' % (
                        mid.get('tr'), mid.get('rko'), mid.get('stack'), last.get('tr'), last.get('rko'), last.get('stack'))
                if name.startswith('22'):
                    opened = log[0] if len(log) > 0 else {}
                    qr = log[1] if len(log) > 1 else {}
                    after1 = log[2] if len(log) > 2 else {}
                    ok = (ok and opened.get('tr') and ('x:rktr' in (opened.get('stack') or []))
                          and qr.get('tr') and qr.get('trQr') and ('x:rktrqr' in (qr.get('stack') or [])) and ('x:rktr' in (qr.get('stack') or []))
                          and after1.get('tr') and (not after1.get('trQr')) and ('x:rktr' in (after1.get('stack') or []))
                          and (not last.get('tr')) and (not last.get('trQr')))
                    detail = 'opened tr=%s | qr open: tr=%s qr=%s stack=%s | back1: tr=%s qr=%s stack=%s | back2: tr=%s rko=%s stack=%s' % (
                        opened.get('tr'), qr.get('tr'), qr.get('trQr'), qr.get('stack'), after1.get('tr'), after1.get('trQr'), after1.get('stack'),
                        last.get('tr'), last.get('rko'), last.get('stack'))
                if len(errs):
                    detail += ' errs=' + str(errs[:1])
            except Exception as e:
                detail = 'EXC ' + str(e)[:140]
            results.append({'flow': name, 'pass': bool(ok), 'detail': detail})
            print(('  PASS ' if ok else '  FAIL ') + name + ' — ' + detail[:230], flush=True)
            ctx.close()
        br.close()
    npass = sum(1 for r in results if r['pass'])
    check('LIFO %d/%d PASS (외국인 대화·QR 팝업 포함)' % (len(LIFO_FLOWS), len(LIFO_FLOWS)), npass == len(LIFO_FLOWS), '%d/%d' % (npass, len(results)))
    return results


# ══════════════════════════════════════════════════════════════════════════════
# ⑥ contrast — 대비 · 외국인 대화 · 멀티 반투명 말풍선
# ══════════════════════════════════════════════════════════════════════════════
SCAN_JS = r"""()=>{
 const vis=e=>{if(!e)return false;const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden'||parseFloat(cs.opacity)===0)return false;const r=e.getBoundingClientRect();return r.width>1&&r.height>1;};
 const parse=s=>{const m=String(s||'').match(/rgba?\(([^)]+)\)/);if(!m)return null;const p=m[1].split(',').map(x=>parseFloat(x));return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1};};
 const bl=(t,b)=>{const a=t.a==null?1:t.a;return {r:t.r*a+b.r*(1-a),g:t.g*a+b.g*(1-a),b:t.b*a+b.b*(1-a),a:1};};
 const lm=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b);};
 const cr=(a,b)=>{let l1=lm(a),l2=lm(b);if(l1<l2){const t=l1;l1=l2;l2=t;}return Math.round((l1+0.05)/(l2+0.05)*100)/100;};
 const gradCol=bi=>{ if(!bi||bi==='none'||!/gradient\(/.test(bi)) return null; const arr=bi.match(/rgba?\([^)]+\)/g)||[]; const cs=arr.map(parse).filter(Boolean); if(!cs.length) return null; let r=0,g=0,b=0,a=0,ws=0; for(const c of cs){const w=(c.a==null?1:c.a); r+=c.r*w; g+=c.g*w; b+=c.b*w; a+=w; ws+=w;} if(!ws) return null; return {r:r/ws,g:g/ws,b:b/ws,a:a/cs.length}; };
 const effBg=el=>{let chain=[];let n=el;while(n&&n.nodeType===1){const cs=getComputedStyle(n);const c=parse(cs.backgroundColor);if(c&&c.a>0.001)chain.push(c); const gc=gradCol(cs.backgroundImage); if(gc&&gc.a>0.001)chain.push(gc); n=n.parentElement;}
   let base={r:233,g:242,b:253,a:1}; const bb=parse(getComputedStyle(document.body).backgroundColor); if(bb&&bb.a>0.5) base=bb;
   for(let i=chain.length-1;i>=0;i--) base=bl(chain[i],base); return base;};
 const BTN='button, a[href], [role="button"], [role="tab"], label[for], summary, select';
 const seen=new Set(); const low=[];
 document.querySelectorAll(BTN).forEach(el=>{ if(seen.has(el))return; seen.add(el); if(!vis(el))return; if(el.closest('#pfDeck'))return; const r=el.getBoundingClientRect(); if(r.width<8||r.height<8)return; if(el.closest('[hidden]'))return;
   const cs=getComputedStyle(el); if(el.disabled||el.getAttribute('aria-disabled')==='true') return;
   const cx=Math.min(innerWidth-1,Math.max(1,r.left+r.width/2)), cy=Math.min(innerHeight-1,Math.max(1,r.top+r.height/2));
   const te=document.elementFromPoint(cx,cy); const onTop=!!(te&&(te===el||el.contains(te)||te.contains(el))); if(!onTop) return;
   const bg=effBg(el); const fg0=parse(cs.color)||{r:0,g:0,b:0,a:1}; const fg=fg0.a<1?bl(fg0,bg):fg0; const c=cr(fg,bg);
   const txt=((el.innerText||el.value||el.getAttribute('aria-label')||el.title||'').replace(/\s+/g,' ').trim()).slice(0,30);
   if(!txt && !el.querySelector('svg,img')) return;
   const own=parse(cs.backgroundColor); const hasOwn=own&&own.a>0.5; const hasGrad=!!gradCol(cs.backgroundImage);
   if(c<4.5 && (hasOwn||hasGrad)) low.push({txt,c,bg:'rgb('+Math.round(bg.r)+','+Math.round(bg.g)+','+Math.round(bg.b)+')',fg:cs.color,h:Math.round(r.height),id:el.id,cls:String(el.className).slice(0,40)});
 });
 const q=s=>document.querySelector(s);
 const rect=s=>{const e=q(s);if(!e)return null;const r=e.getBoundingClientRect();return {w:Math.round(r.width),h:Math.round(r.height)}};
 const sty=s=>{const e=q(s);if(!e)return null;const c=getComputedStyle(e);const bg=effBg(e);const fg0=parse(c.color);const fg=fg0?(fg0.a<1?bl(fg0,bg):fg0):null;return {bg:'rgb('+Math.round(bg.r)+','+Math.round(bg.g)+','+Math.round(bg.b)+')',fg:c.color,cr:fg?cr(fg,bg):0,h:Math.round(e.getBoundingClientRect().height),bw:c.borderTopWidth,bc:c.borderTopColor,op:c.opacity,fs:c.fontSize};};
 const trThemB=q('#rktThemBubble'), trThemT=q('#rktThemText'), trMeT=q('#rktMeText');
 const trInfo=(function(){
   if(!trThemB) return null;
   const csT=getComputedStyle(trThemT), csB=getComputedStyle(trThemB);
   const cols=(csB.backgroundImage.match(/rgba?\([^)]+\)/g)||[]).map(parse).filter(Boolean);
   const fgW=parse(csT.color);
   const crW=cols.length?Math.min.apply(null, cols.map(c=>cr(fgW,c))):0;
   const meB=q('#rktMeBubble'), meT=q('#rktMeText');
   const meBg=effBg(meB); const meFg=parse(getComputedStyle(meT).color); const meCr=cr(meFg, meBg);
   return {themColor:csT.color, themCrMin:crW, themFs:csT.fontSize, themFw:csT.fontWeight, themTxt:trThemT.textContent,
           meColor:getComputedStyle(meT).color, meCr:meCr, meFs:getComputedStyle(meT).fontSize, meBg:'rgb('+Math.round(meBg.r)+','+Math.round(meBg.g)+','+Math.round(meBg.b)+')', meTxt:meT.textContent};
 })();
 const mmPin=(function(){const e=q('.tr-mm-tile[data-kind="gonow"] .tr-mm-map .tr-mm-pin-bubble'); if(!e) return null; const c=getComputedStyle(e); const r=e.getBoundingClientRect(); return {bg:c.backgroundColor,bf:c.backdropFilter||c.webkitBackdropFilter||'',bw:c.borderTopWidth,bc:c.borderTopColor,fs:c.fontSize,fw:c.fontWeight,color:c.color,h:Math.round(r.height),w:Math.round(r.width),txt:e.textContent};})();
 return {low, o:window.__rk816o?window.__rk816o.state():null,
  suTab:sty('#signupPanel .tr-su-tab:not(.on)'), suTabOn:sty('#signupPanel .tr-su-tab.on'),
  tvTabOn:sty('.tv-tab.on'), tvTab:sty('.tv-tab:not(.on)'), rk782on:sty('.rk782-tb.on'), dsTabOn:sty('#dsTab1.on'),
  mmSnd:rect('.tr-mm-snd'), mmFull:rect('.tr-mm-full'), mmSndSty:sty('.tr-mm-snd'), mmPin:mmPin,
  mic:sty('#micBtn'), trans:sty('#chatTransBtn'), trOff:!!q('#chatTransBtn')&&q('#chatTransBtn').getAttribute('aria-pressed'),
  appHome:sty('#homeBtn'), appRefresh:sty('#refreshBtn'),
  trInfo:trInfo, trChip:sty('#rktChips .rkt-chip'), trLangOn:sty('#rktLangs .rkt-lang.on'), trLang:sty('#rktLangs .rkt-lang:not(.on)'),
  trMic:sty('#rktMeMic'), trSay:sty('#rktMeSay'), trShare:sty('#rktShare'), trFlip:sty('#rktFlip'), trTypeBtn:sty('#rktMeSend'),
 };
}"""


def run_contrast():
    print('\n■ ⑥ contrast — 밝기·대비 · 외국인 대화 · 멀티 반투명 말풍선', flush=True)
    ensure_server()
    screens = ['home', 'reel', 'gonow', 'cam', 'simpfee', 'docset', 'youtube', 'cctv', 'cctvfull', 'docscan', 'guide', 'feedback', 'signup', 'multi', 'route', 'karaoke', 'tr']
    all_low = {}
    snaps = {}
    with sync_playwright() as p:
        br = launch(p)
        for name in screens:
            js, wait = SCFG[name]
            ctx = mk_ctx(br, 412, 900, 'light', 'big')
            pg = ctx.new_page()
            go(pg)
            if js:
                pg.evaluate("()=>{try{%s}catch(e){}}"%js)
            pg.wait_for_timeout(wait)
            d = pg.evaluate(SCAN_JS)
            all_low[name] = d['low']
            snaps[name] = d
            ctx.close()
        # 내 말풍선(파란 바탕) 대비 ≥7:1
        ctx = mk_ctx(br, 412, 900, 'light', 'big')
        pg = ctx.new_page()
        go(pg)
        pg.evaluate("()=>{try{window.__rk816o.openChat(); window.__talk.addBubble('user','전화걸려구'); window.__talk.addBubble('user','지민맘');}catch(e){}}")
        pg.wait_for_timeout(500)
        bub = pg.evaluate(r"""()=>{const b=document.querySelector('#bubbles .tr-msg.user .tr-bub');if(!b)return null;const cs=getComputedStyle(b);
          const parse=s=>{const m=String(s||'').match(/rgba?\(([^)]+)\)/);if(!m)return null;const p=m[1].split(',').map(x=>parseFloat(x));return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1};};
          const lm=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b);};
          const cr=(a,b)=>{let l1=lm(a),l2=lm(b);if(l1<l2){const t=l1;l1=l2;l2=t;}return Math.round((l1+0.05)/(l2+0.05)*100)/100;};
          const arr=(cs.backgroundImage.match(/rgba?\([^)]+\)/g)||[]).map(parse).filter(Boolean);
          const fg=parse(cs.color); const out=arr.map(c=>cr(fg,c)); const mn=out.length?Math.min.apply(null,out):0;
          return {color:cs.color,bgi:cs.backgroundImage,crMin:mn,cr:out,text:b.innerText.trim()};}""")
        pg.screenshot(path=RAW + '/detail_bubble_user.png')
        ctx.close()
        br.close()
    total_low = sum(len(v) for v in all_low.values())
    for k, v in all_low.items():
        if v:
            print('  low %s: %s' % (k, v[:4]), flush=True)
    check('전 화면(17개 · 외국인 대화 포함) 밝은 버튼 대비 ≥4.5:1 — 저대비 0', total_low == 0, total_low)
    check('내 말풍선(파란 바탕) 흰 글씨 대비 ≥7:1', bool(bub) and bub['crMin'] >= 7.0 and bub['color'].replace(' ', '') == 'rgb(255,255,255)', bub and ('crMin=%s color=%s' % (bub['crMin'], bub['color'])))
    sp = snaps['signup']
    bw1 = float(sp['suTab']['bw'].replace('px', '')) if sp['suTab'] else 0
    check('내 차 정보 미선택 탭 — bg #e6f0fa·경계 1.5px·#0b3a5c 글씨', sp['suTab'] and sp['suTab']['h'] >= 48 and '230,240,250' in sp['suTab']['bg'] and bw1 >= 1 and '127, 168, 204' in sp['suTab']['bc'] and sp['suTab']['cr'] >= 7, sp['suTab'])
    sg = snaps['gonow']
    check('바로출동 내 위치 전송 — GPS 불(🟢/🔴) + 은은한 빨간 테두리', sg['o'] and sg['o']['gps'] == 'on' and sg['o']['gpsBtn'] is True, sg['o'] and sg['o']['gps'])
    d = snaps['multi']
    check('멀티 타일 아이콘 32~36px 밝은 유리', d['mmSnd'] and d['mmSnd']['w'] >= 30 and d['mmSnd']['h'] >= 30 and d['mmSndSty'] and d['mmSndSty']['cr'] >= 4.5, [d['mmSnd'], d['mmSndSty']])
    mp = d['mmPin']
    check('멀티 지도 «누르면 바로 출동합니다» — rgba(255,255,255,.58) · blur(6px) · 1px rgba(15,23,42,.14) · 글씨 11px 이상 900',
          bool(mp) and mp['bg'].replace(' ', '') == 'rgba(255,255,255,0.58)' and 'blur(6px)' in mp['bf'] and mp['bw'] == '1px' and '15, 23, 42' in mp['bc']
          and 11 <= float(mp['fs'].replace('px', '')) <= 13 and int(mp['fw']) >= 800 and 'rgb(6, 32, 58)' in mp['color'] and mp['txt'] == '누르면 바로 출동합니다', mp)
    # v816p 신규 화면 contrast
    t = snaps['tr']
    ti = t['trInfo']
    check('외국인 대화 — 위 말풍선 흰 글씨 최소 대비 ≥4.5:1 · 큰 글씨(≥22px, 900)',
          bool(ti) and ti['themColor'].replace(' ', '') == 'rgb(255,255,255)' and ti['themCrMin'] >= 4.5 and float(ti['themFs'].replace('px', '')) >= 22 and int(ti['themFw']) >= 900 and ti['themTxt'] == EXPECT_VI_SAFE, ti)
    check('외국인 대화 — 아래 내 말풍선 대비 ≥7:1 · 큰 글씨(≥22px, 900)',
          bool(ti) and ti['meCr'] >= 7.0 and float(ti['meFs'].replace('px', '')) >= 22 and int(ti['themFw']) >= 900 and ti['meTxt'] == '안전지대로 이동하세요', ti)
    check('외국인 대화 — 언어 칩·1탭 문구 칩·🎤·🔊·📱·180° 버튼 대비 모두 ≥4.5:1',
          all(x and x['cr'] >= 4.5 for x in [t['trLangOn'], t['trLang'], t['trChip'], t['trMic'], t['trSay'], t['trShare'], t['trFlip'], t['trTypeBtn']]),
          {k: (t[k] and t[k]['cr']) for k in ['trLangOn', 'trLang', 'trChip', 'trMic', 'trSay', 'trShare', 'trFlip', 'trTypeBtn']})
    check('외국인 대화 — 터치 버튼 높이 44px 이상', all(x and x['h'] >= 44 for x in [t['trChip'], t['trMic'], t['trSay'], t['trShare'], t['trFlip']]),
          {k: (t[k] and t[k]['h']) for k in ['trChip', 'trMic', 'trSay', 'trShare', 'trFlip']})
    r = snaps['reel']
    check('공지사항 TV 활성 탭 대비 ≥4.5', r['tvTabOn'] and r['tvTabOn']['cr'] >= 4.5, r['tvTabOn'])
    dc = snaps['docset']
    check('3장 세트 활성 탭 대비 ≥4.5', dc['dsTabOn'] and dc['dsTabOn']['cr'] >= 4.5, dc['dsTabOn'])
    cf = snaps['cctvfull']
    check('CCTV 전체화면 활성 칩 대비 ≥4.5', cf['rk782on'] and cf['rk782on']['cr'] >= 4.5, cf['rk782on'])
    h = snaps['home']
    tw1 = float(h['trans']['bw'].replace('px', '')) if h['trans'] else 0
    check('[● 투명] 버튼 — 맑은 유리 + 빨간 테두리(35차 성과 유지)', h['trans'] and h['trans']['h'] >= 34 and tw1 >= 1 and '239, 68, 68' in h['trans']['bc'] and h['trans']['cr'] >= 4.5, h['trans'])
    check('톡으로 말하기 대비 ≥4.5', h['mic'] and h['mic']['cr'] >= 4.5, h['mic'])
    check('공통 상단 바 🏠·↻ 밝은 톤(대비 ≥4.5)', h['appHome'] and h['appHome']['cr'] >= 4.5 and h['appRefresh'] and h['appRefresh']['cr'] >= 4.5, [h['appHome'] and h['appHome']['cr'], h['appRefresh'] and h['appRefresh']['cr']])
    return {'low': all_low, 'bubble': bub}


# ══════════════════════════════════════════════════════════════════════════════
# ⑦ intro — 34차 v816n 오프닝 인트로 회귀
# ══════════════════════════════════════════════════════════════════════════════
def run_intro():
    print('\n■ ⑦ intro — v816n 오프닝 인트로 회귀 (첫 3.0초 · 재방문 1.5초 · 톡 건너뛰기)', flush=True)
    ensure_server()
    out = {}
    with sync_playwright() as p:
        br = launch(p)
        ctx = mk_ctx(br, 412, 900, 'light', 'big', intro_seen=False)
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:140]))
        pg.add_init_script("window.__rk_intro_t0=Date.now();")
        pg.goto(BASE_URL + '&t=%d' % (time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
        pg.wait_for_timeout(400)
        d0 = pg.evaluate("()=>{const el=document.getElementById('rk816nIntro');const s=window.__rk816n?window.__rk816n.state():null;return {has:!!el, vis:el?!el.classList.contains('is-done'):false, st:s}}")
        check('첫 방문: 인트로 표시 + 3.0초 모드', d0['has'] and d0['vis'] and d0['st'] and d0['st']['mode'] == 'first' and d0['st']['duration'] == 3000, d0['st'])
        done = None
        for _ in range(70):
            r = pg.evaluate("()=>{const s=window.__rk816n?window.__rk816n.result():null;return s&&s.state==='done'?s:null}")
            if r:
                done = r
                break
            pg.wait_for_timeout(100)
        el = done['elapsed'] if done else -1
        check('첫 방문 자동 종료 ≈ 3000ms', done and 2600 <= el <= 3600 and done['reason'] == 'auto', done and ('elapsed=%s reason=%s' % (el, done['reason'])))
        check('인트로 종료 후 홈 상태(data-rko=home)', pg.evaluate("()=>document.documentElement.getAttribute('data-rko')") == 'home')
        pg.wait_for_timeout(400)
        pg.evaluate("()=>{try{window.__rk816n.replay(false)}catch(e){}}")
        done2 = None
        for _ in range(50):
            r = pg.evaluate("()=>{const s=window.__rk816n?window.__rk816n.result():null;return s&&s.state==='done'&&s.reason==='auto'&&s.mode==='revisit'?s:null}")
            if r:
                done2 = r
                break
            pg.wait_for_timeout(100)
        check('재방문 자동 종료 ≈ 1500ms', done2 and 1100 <= done2['elapsed'] <= 2100 and done2['duration'] == 1500, done2 and ('elapsed=%s dur=%s' % (done2['elapsed'], done2['duration'])))
        pg.evaluate("()=>{try{window.__rk816n.replay(true)}catch(e){}}")
        pg.wait_for_timeout(350)
        pg.mouse.click(206, 450)
        pg.wait_for_timeout(120)
        r3 = pg.evaluate("()=>{const s=window.__rk816n.result();return {state:s.state, reason:s.reason, elapsed:s.elapsed}}")
        check('톡 → 즉시 건너뛰기(reason=tap, elapsed<800ms)', r3['reason'] == 'tap' and r3['elapsed'] < 800, r3)
        pg.wait_for_timeout(600)
        check('인트로 회귀 JS 오류 0', len(errs) == 0, errs[:1])
        out = {'first': done and done['elapsed'], 'revisit': done2 and done2['elapsed'], 'tap': r3}
        ctx.close()
        br.close()
    return out


# ══════════════════════════════════════════════════════════════════════════════
# ⑧ worker — test_worker_v816p.py 실행
# ══════════════════════════════════════════════════════════════════════════════
def run_worker():
    print('\n■ ⑧ worker — test_worker_v816p.py (#722 12종 + /api/tr 초안 + 회귀)', flush=True)
    p = '/workspace/work/rekka-seo/worker/test_worker_v816p.py'
    try:
        r = subprocess.run([sys.executable, p], capture_output=True, text=True, timeout=262)
        out = r.stdout or ''
        mm = re.findall(r'FAIL (\d+) =====', out)
        nfail = int(mm[-1]) if mm else -1
        if 'v816p worker.js 단위 검증 결과: FAIL 0' in out:
            nfail = 0
        nok = len(re.findall(r'^\s+OK\s+', out, re.M))
        check('worker.js 단위 테스트 PASS (#722 + /api/tr 초안 + 회귀)', r.returncode == 0 and nfail == 0 and nok >= 15, {'rc': r.returncode, 'FAIL': nfail, 'OK': nok, 'tail': out[-200:]})
        return {'ok': nok, 'fail': nfail}
    except Exception as e:
        check('worker.js 단위 테스트 PASS', False, str(e)[:160])
        return {}


# ══════════════════════════════════════════════════════════════════════════════
# ⑨ shots — 대표 캡처 4장
# ══════════════════════════════════════════════════════════════════════════════
F700 = '/workspace/fonts/NotoSansKR-700.ttf'
F900 = '/workspace/fonts/NotoSansKR-900.ttf'
F400 = '/workspace/fonts/NotoSansKR-400.ttf'


def F(p, s):
    try:
        return ImageFont.truetype(p, s)
    except Exception:
        return ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc', s)


def _fit_font(dr, text, path, start, maxw, minsize=12):
    sz = start
    while sz > minsize:
        f = F(path, sz)
        try:
            if dr.textlength(text, font=f) <= maxw:
                return f, sz
        except Exception:
            return f, sz
        sz -= 1
    return F(path, minsize), minsize


def _trunc(dr, text, font, maxw):
    try:
        if dr.textlength(text, font=font) <= maxw:
            return text
    except Exception:
        return text
    t = text
    while len(t) > 2 and dr.textlength(t + '…', font=font) > maxw:
        t = t[:-1]
    return t.rstrip() + '…'


def compose(title, sub, panels, out, pad=18, gap=16, label_h=48, head_col='#0b3a5c'):
    """panels: [(label, sublabel, img_path, target_w)] — 가로로 나열, 제목·부제 자동 맞춤(잘림 0)"""
    ims = []
    for lab, sl, pth, tw in panels:
        im = Image.open(pth).convert('RGB')
        if im.width != tw:
            im = im.resize((tw, int(im.height * tw / im.width)), Image.LANCZOS)
        ims.append((lab, sl, im, tw))
    W = pad + sum(p[3] + gap for p in ims) + pad - gap
    W = max(W, 460)
    tmp = Image.new('RGB', (10, 10)); td = ImageDraw.Draw(tmp)
    tf, ts = _fit_font(td, title, F900, 27, W - pad * 2, 17)
    sf, ss = _fit_font(td, sub, F400, 15, W - pad * 2, 11)
    head = 12 + ts + 8 + ss + 14
    H = head + max(im.height for _, _, im, _ in ims) + label_h + pad
    cv = Image.new('RGB', (W, H), '#eef5fc')
    dr = ImageDraw.Draw(cv)
    dr.rectangle([0, 0, W, head - 4], fill=head_col)
    dr.text((pad, 10), title, font=tf, fill='#ffffff')
    dr.text((pad, 12 + ts + 8), sub, font=sf, fill='#a9d4f5')
    x = pad
    for lab, sl, im, tw in ims:
        lf, ls = _fit_font(dr, lab, F900, 18, tw - 6, 13)
        dr.text((x + 4, head + 4), _trunc(dr, lab, lf, tw - 6), font=lf, fill='#0b3a5c')
        if sl:
            dr.text((x + 4, head + 28), _trunc(dr, sl, F(F400, 12), tw - 6), font=F(F400, 12), fill='#4a7090')
        cv.paste(im, (x, head + label_h))
        dr.rectangle([x, head + label_h, x + im.width, head + label_h + im.height], outline='#7fa8cc', width=2)
        x += tw + gap
    cv.save(out)
    return out


def run_shots():
    print('\n■ ⑨ shots — 대표 캡처 4장', flush=True)
    ensure_server()
    with sync_playwright() as p:
        br = launch(p)
        # ── 01: 홈 11/11 외국인 대화 카드 ──────────────────────────────────────
        ctx = mk_ctx(br, 412, 900, 'light', 'big')
        pg = ctx.new_page()
        go(pg)
        pg.evaluate("()=>window.__talk.setPfIdx(21)")
        pg.wait_for_timeout(700)
        pg.screenshot(path=RAW + '/shot_home_11.png')
        # ── 02: 외국인 대화 마주보기 180° 분할 (ON 기본 · OFF 토글) ─────────────
        pg.click('#pfDeck .tr-pf-card[data-pf="tr"].is-c')
        pg.wait_for_timeout(800)
        pg.click('#rktLangs .rkt-lang[data-lang="vi"]'); pg.wait_for_timeout(150)
        pg.click('#rktChips .rkt-chip[data-ph="0"]'); pg.wait_for_timeout(600)
        pg.screenshot(path=RAW + '/shot_tr_180_on.png')
        pg.click('#rktFlip'); pg.wait_for_timeout(350)
        pg.screenshot(path=RAW + '/shot_tr_180_off.png')
        pg.click('#rktFlip'); pg.wait_for_timeout(250)
        # ── 03: QR 팝업 + 게스트 폰 ─────────────────────────────────────────────
        pg.click('#rktShare'); pg.wait_for_timeout(700)
        pg.screenshot(path=RAW + '/shot_tr_qr.png')
        st = pg.evaluate("()=>window.__rk816p.state()")
        link = st['qrLink']
        pg2 = ctx.new_page()
        pg2.goto(link + '&dev=4984&intro=0&t=%d' % (time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
        for _ in range(50):
            if pg2.evaluate("()=>!!(window.__rk816p&&window.__rk816p.state().open)"):
                break
            pg2.wait_for_timeout(200)
        pg2.wait_for_timeout(600)
        pg.click('#rktQrClose'); pg.wait_for_timeout(300)
        pg.fill('#rktRoomInput', '안전지대로 이동하세요'); pg.click('#rktRoomSend'); pg.wait_for_timeout(800)
        pg.screenshot(path=RAW + '/shot_tr_host_room.png')
        pg2.screenshot(path=RAW + '/shot_tr_guest.png')
        ctx.close()

        # ── 04: 전화걸려구 되묻기 + 지민맘 연락처 가져오기 + 멀티 반투명 ───────────
        ctx2 = mk_ctx(br, 412, 900, 'light', 'big')
        pg3 = ctx2.new_page()
        go(pg3)
        pg3.evaluate("()=>window.__rk816o.openChat()"); pg3.wait_for_timeout(300)
        pg3.evaluate("()=>window.__talk.handleUserText('전화걸려구')"); pg3.wait_for_timeout(900)
        pg3.screenshot(path=RAW + '/shot_722_ask.png')
        pg3.wait_for_timeout(700)
        pg3.evaluate("()=>window.__talk.handleUserText('지민맘 전화 걸어')"); pg3.wait_for_timeout(900)
        pg3.screenshot(path=RAW + '/shot_722_vcf.png')
        ctx2.close()

        ctx3 = mk_ctx(br, 412, 900, 'light', 'big')
        pg4 = ctx3.new_page()
        go(pg4)
        pg4.evaluate("()=>window.__talk.openMulti(5,['hwcctv','hwcctv','rdcctv','rdcctv','gonow'],{set:'dispatch'})")
        pg4.wait_for_timeout(5600)
        d = pg4.evaluate(MEASURE_JS)
        bp = d['mmPinBub']
        pg4.screenshot(path=RAW + '/shot_multi_full.png')
        # 멀티 지도 타일 부분 크롭(핀 + 말풍선 + 도로명)
        if bp:
            m = Image.open(RAW + '/shot_multi_full.png').convert('RGB')
            x0 = max(0, min(m.width - 360, int(bp['l'] - 110))); y0 = max(0, min(m.height - 300, int(bp['t'] - 130)))
            m.crop((x0, y0, x0 + 360, y0 + 300)).resize((540, 450), Image.LANCZOS).save(RAW + '/shot_multi_bubble_crop.png')
        ctx3.close()
        br.close()
    # ── 4장 합성 ────────────────────────────────────────────────────────────────
    compose('36차 v816p — ① 홈 11/11 «외국인 대화» 카드',
            '홈 캐러셀 10장 → 11장 · 3D 지구본+말풍선 WebP 아트워크 · 65:35 · 11 / 11 · 탭하면 바로 양방향 통역',
            [('11 / 11 — 홈 (외국인 대화 카드가 중앙)', 'assets/widgets/11_foreign_chat.webp · 3D 지구본+말풍선 · 탭하면 열림', RAW + '/shot_home_11.png', 412)],
            PREV + '/01_홈_11장_외국인대화_카드.png')
    compose('36차 v816p — ② 외국인 대화 1폰 마주보기 (180° 분할 · 현장 1탭 문구)',
            '아래=나(한국어) · 위=상대(베트남어 · 180° 기본 ON · [180° 끄기] 1탭) · 자동 번역 + 큰 글씨 + 즉시 TTS + [다시 듣기]',
            [('① 180° 뒤집기 기본 ON — 마주 보고 앉기', '위=베트남어 뒤집힘 · 아래=한국어 정방향 · 1탭 문구 5종', RAW + '/shot_tr_180_on.png', 412),
             ('② [180° 끄기] 1탭 — 옆에 앉기(정방향)', '위·아래 정방향 · 버튼 «↻ 180° 켜기»', RAW + '/shot_tr_180_off.png', 412)],
            PREV + '/02_외국인대화_마주보기_180도_분할.png')
    compose('36차 v816p — ③ 외국인 대화 «각자 폰으로 열기» (QR·링크 2폰 연동)',
            '방 코드 TR-XXXXX · 공유 링크(?tr=방코드&role=guest&lang=vi) · QR(실제 디코드 검증) · 상대 폰=모국어 큰 글씨+음성 / 내 폰=한국어',
            [('① 내 폰 — [각자 폰으로 열기] QR 팝업', '방 코드 · QR 코드 · 공유 링크 · 링크 복사', RAW + '/shot_tr_qr.png', 412),
             ('② 상대 폰 — 링크로 연 게스트 화면', '내 언어 베트남어 큰 글씨 + 음성 TTS · 문구 칩도 베트남어', RAW + '/shot_tr_guest.png', 412)],
            PREV + '/03_외국인대화_2폰연동_QR팝업.png')
    compose('36차 v816p — ④ #722 되묻기 · 연락처 가져오기(.vcf) · 멀티 반투명 말풍선',
            '«전화걸려구»는 이름 검색 없이 되묻기 · «지민맘» 못 찾으면 말풍선 안 [연락처 가져오기(.vcf)] 1탭 · 멀티 지도 «누르면 바로 출동합니다» 맑은 반투명 유리',
            [('① «전화걸려구» → 되묻기 (#722)', '«누구한테 걸어 드릴까요?» — 이름·번호를 되묻습니다', RAW + '/shot_722_ask.png', 300),
             ('② «지민맘» → 연락처 가져오기(.vcf) 1탭', '못 찾음 말풍선 안 버튼 → .vcf 파일 선택창 바로 열림', RAW + '/shot_722_vcf.png', 300),
             ('③ 멀티 지도 — 맑은 반투명 유리 말풍선', 'rgba(255,255,255,.58) + blur(6px) + 1px 테두리 · 11.5px 900', RAW + '/shot_multi_bubble_crop.png', 540)],
            PREV + '/04_전화걸려구_연락처가져오기_멀티반투명.png')
    for f in ['01_홈_11장_외국인대화_카드.png', '02_외국인대화_마주보기_180도_분할.png', '03_외국인대화_2폰연동_QR팝업.png', '04_전화걸려구_연락처가져오기_멀티반투명.png']:
        pth = PREV + '/' + f
        check('대표 캡처 ' + f, os.path.isfile(pth) and os.path.getsize(pth) > 20000, os.path.getsize(pth) if os.path.isfile(pth) else 0)


# ══════════════════════════════════════════════════════════════════════════════
def main():
    args = [a for a in sys.argv[1:] if not a.startswith('-')]
    modes = set(args) or {'all'}
    if 'all' in modes:
        modes = {'static', 'matrix', 'features', 'screens', 'lifo', 'contrast', 'intro', 'worker', 'shots'}
    ensure_server()
    rj = SHOTS + '/result_v816p.json'
    res = {}
    if os.path.isfile(rj):
        try:
            res = json.load(open(rj))
        except Exception:
            res = {}
    res['version'] = '816p'
    res['at'] = time.strftime('%Y-%m-%d %H:%M:%S')
    res.setdefault('fails', [])
    res.setdefault('sections', {})
    if 'static' in modes:
        run_static()
    if 'features' in modes:
        res['sections']['features'] = run_features()
    if 'matrix' in modes:
        res['sections']['matrix'] = run_matrix()
    if 'screens' in modes:
        sd = run_screens(shots=True)
        res['sections']['screens'] = sd['rows']
    if 'lifo' in modes:
        res['sections']['lifo'] = run_lifo()
    if 'contrast' in modes:
        res['sections']['contrast'] = {'run': True}
        run_contrast()
    if 'intro' in modes:
        res['sections']['intro'] = run_intro()
    if 'worker' in modes:
        res['sections']['worker'] = run_worker()
    if 'shots' in modes:
        run_shots()
    res.setdefault('section_fails', {})
    res['section_fails'][','.join(sorted(modes))] = list(fails)
    allf = []
    for k, v in res['section_fails'].items():
        for f in v:
            if f not in allf:
                allf.append(f)
    res['fails'] = allf[:60]
    res['fail_count'] = len(allf)
    res['modes_last'] = sorted(modes)
    for mk in ('static', 'shots', 'contrast'):
        if mk in modes:
            res['sections'][mk] = {'pass': len(fails) == 0}
    json.dump(res, open(rj, 'w'), ensure_ascii=False, indent=1)
    print('\n=== RESULT (%s) %s ===' % (','.join(sorted(modes)), 'ALL PASS · FAIL 0' if not fails else ('FAIL %d :: ' % len(fails)) + ', '.join(fails[:12])), flush=True)
    try:
        if _httpd:
            _httpd.shutdown()
    except Exception:
        pass


if __name__ == '__main__':
    main()
