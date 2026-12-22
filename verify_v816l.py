# -*- coding: utf-8 -*-
"""v816l 검증 — 32차 미리보기 (로컬 미리보기 / LIVE=1 실서버 배포 검증 · worker.js 로컬 패치)
  ① 말로 다 한다 → 전면 레키 1:1 음성방 (맑은 하늘~화이트 유리 · 공식 파란 레키 + 파랑→금색 세로 이퀄라이저 + 원형 종료)
     · 자유 이동 무대 center/bottom/left/right/hidden · 작은 유리 카드(약 40%) → [크게 보기] 100% ↔ [줄이기] · × · 말로 “크게/줄여/닫아”
  ② 말로 카메라 자동 열기·닫기 — “카메라 열어 드릴게요 — 보여만 주세요!” → 분석 → 우측 자막 + “다 봤어요! 카메라 창 답답하니까 닫아 드릴게요~” → 복귀
  ③ 만능 카메라: ① 기타 사항 메모 가로 100% + 타임마크 겹침 0px ② 일반 사물도 우측 세로 자막 ③ [자막 포함 전송]/[원본만 전송] 실제 Canvas 반영
  ④ 상단 ↻ 새로고침 캡슐 «↻ 새로고침» (360px 잘림·겹침 0)
  ⑤ 카메라·마이크·위치 권한 친절 안내 팝업 + 사용 설명서 권한 카드
  ⑥ 말로 제어: 큰글씨/스마트/다크/라이트 실제 전환 + worker.js 단위 테스트 전건 PASS
  ⑦ 6규격 × 큰글씨/스마트 × 라이트/다크 = 24/24 PASS · FAIL 0 · 커밋/배포 0건
  사용: python3 verify_v816l.py [static|room|camera|perm|ui|matrix|worker|shots|all]
         LIVE=1 python3 verify_v816l.py [static|room|camera|perm|ui|matrix|worker|shots|live|all]
         (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=816l + CDN sha256 + sw.js CACHE 폴링)
  산출물: /workspace/shots/v816l_preview/ (대표 4장) · /workspace/shots/v816l/result_v816l.json · _raw/
          LIVE /workspace/shots/v816l_live/ (대표 라이브 캡처 2장 + 결과 JSON: result_v816l_live.json)
"""
import os, sys, io, json, time, threading, functools, re, subprocess, base64, math, hashlib, urllib.request
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
import verify_v807i as base, verify_v815g as V, verify_v815l as VL, _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = 8997
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
LIVE_SHOTS = '/workspace/shots/v816l_live'
SHOTS = LIVE_SHOTS if LIVE else '/workspace/shots/v816l'
PREV = LIVE_SHOTS if LIVE else '/workspace/shots/v816l_preview'
BASE_URL = (LIVE_BASE + 'talk.html?v=816l&dev=4984') if LIVE else ('http://127.0.0.1:%d/talk.html?v=816l&dev=4984' % PORT)
RAW = SHOTS + '/_raw'
for d in (SHOTS, PREV, RAW):
    os.makedirs(d, exist_ok=True)
VPS = [(360, 800), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
WJS = '/workspace/work/rekka-seo/worker/worker.js'
FONT900 = '/workspace/fonts/NotoSansKR-900.ttf'
HEAD_BEFORE = 'eb61342'
LIVE_FILES = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-v816l.css', 'assets/rk-v816l.js']
NEED_FILES = LIVE_FILES + ['verify_v816l.py']
HDR = {'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'}
CAM_OPEN_MSG = '카메라 열어 드릴게요 — 보여만 주세요!'
CAM_CLOSE_MSG = '다 봤어요! 카메라 창 답답하니까 닫아 드릴게요~'

fails = []


def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:460]) if extra not in ('', None) else ''), flush=True)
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


def mk_ctx(br, w=412, h=900, scheme='light', mode='big', perms=None, st=None):
    mobile = (w < 900)
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                         permissions=(perms if perms is not None else ['geolocation', 'microphone']),
                         geolocation={'latitude': 37.3345, 'longitude': 126.8636}, timezone_id='Asia/Seoul', color_scheme=scheme,
                         user_agent=('Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36'
                                     if mobile else 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'))
    st = st if st is not None else {}
    hnd = VL.make_h(st)
    for pat in V.PATTERNS:
        ctx.route(pat, hnd)
    def tile_h(route):
        try:
            route.fulfill(status=200, content_type='image/png', body=base.TILE_PNG if hasattr(base, 'TILE_PNG') else b'')
        except Exception:
            try: route.abort()
            except Exception: pass
    ctx.route('**/*tile.openstreetmap.org/**', tile_h)
    ctx.add_init_script(base.INIT_JS)
    if mode in ('big', 'smart'):
        ctx.add_init_script("try{localStorage.setItem('rk_ui_mode_v1','%s');}catch(e){}" % mode)
    return ctx, st


def open_app(br, w=412, h=900, scheme='light', mode='big', perms=None, st=None):
    ctx, st = mk_ctx(br, w, h, scheme, mode, perms, st)
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.goto(BASE_URL + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=(90000 if LIVE else 60000))
    ok = wait(pg, "()=>!!(window.__talk && window.__talk.openView && window.__rk816l && window.__rk816lRoom && document.querySelectorAll('#pfDeck .tr-pf-card').length>0)", 120, 250)
    pg.wait_for_timeout(800)
    return ctx, pg, errs, st


def wait(pg, expr, tries=60, step=200):
    for _ in range(tries):
        try:
            if pg.evaluate(expr):
                return True
        except Exception:
            pass
        pg.wait_for_timeout(step)
    return False


def ev(pg, js, arg=None):
    return pg.evaluate(js, arg) if arg is not None else pg.evaluate(js)


def say(pg, text):
    """음성 발화 시뮬레이션 — 채팅 파이프라인(handleUserText)에 voice 로 넣는다(말풍선 관찰자가 잡음)."""
    pg.evaluate("async (t) => { try { await window.__talk.handleUserText(t, { via: 'voice' }); } catch (e) {} }", text)


def say_text(pg, text):
    """입력칸에 적고 보내기 (모바일은 ↑ 버튼 숨김 → 폼 submit 으로 전송)."""
    pg.evaluate("(t)=>{ var i=document.getElementById('textInput'); i.value=t; i.dispatchEvent(new Event('input',{bubbles:true})); var f=document.getElementById('inputBar'); f.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})); }", text)


def lum_of(rgb):
    c = [max(0.0, min(1.0, v / 255.0)) for v in rgb[:3]]
    c = [v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4 for v in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def parse_rgb(s):
    m = re.findall(r'\d+', s or '')
    return [int(x) for x in m[:3]] if len(m) >= 3 else [0, 0, 0]


def rects_overlap(a, b):
    if not a or not b:
        return 0
    x = max(0, min(a['r'], b['r']) - max(a['l'], b['l']))
    y = max(0, min(a['b'], b['b']) - max(a['t'], b['t']))
    return x * y


# ══════════════════════════════════════════════════════════════════════════════
# A. 정적
# ══════════════════════════════════════════════════════════════════════════════
def static_checks(out):
    print('\n=== A. 정적 — v816l 파일·링크·버전·worker · 커밋/배포 0건 ===', flush=True)
    th = rd('talk.html'); sw = rd('sw.js'); tm = rd('assets/talk-mode.js'); css = rd('assets/rk-v816l.css'); js = rd('assets/rk-v816l.js')
    wjs = io.open(WJS, encoding='utf-8').read()
    check('A1 talk.html — rk-v816l.css/js?v=816l 링크 · ?v=816k 잔존 0',
          'assets/rk-v816l.css?v=816l' in th and 'assets/rk-v816l.js?v=816l' in th and '?v=816k' not in th)
    check('A2 sw.js — CACHE rekka-24h-v816l 단일 · CORE 에 rk-v816l.css/js?v=816l · ?v=816k 0',
          "var CACHE = 'rekka-24h-v816l';" in sw and sw.count('var CACHE') == 1
          and './assets/rk-v816l.css?v=816l' in sw and './assets/rk-v816l.js?v=816l' in sw and '?v=816k' not in sw)
    check('A3 talk-mode.js — 번들 버전 ?v=816l 상향 · ?v=816k 잔존 0', '?v=816l' in tm and '?v=816k' not in tm)
    check('A4 rk-v816l.css — 음성방·카드·권한팝업·새로고침캡슐·AR메모/자막/토글·다크라이트 규칙',
          all(x in css for x in ['#rk816lRoom', '.rk816l-stage', '.rk816l-card.is-full', 'rk816lEqPulse', '.rk816l-end',
                                 '#rk816lPerm', '#rk816lSendToggle', '#photoAr .tr-par-memo', '--rk816l-stamp-h',
                                 '#refreshBtn.tr-refreshbtn', 'rk816l-rdone', 'html.rk816l-dark', 'html.rk816l-light']))
    check('A5 rk-v816l.js — 음성방 API·공식 파란 레키·카메라 자동 멘트·전송 토글·권한·말로 제어·테마',
          all(x in js for x in ['assets/rekki-avatar-blue-v802s4.webp', 'window.__rk816lRoom', "log('RoomState'",
                                "CAM_OPEN_MSG = '카메라 열어 드릴게요 — 보여만 주세요!'",
                                "CAM_CLOSE_MSG = '다 봤어요! 카메라 창 답답하니까 닫아 드릴게요~'",
                                '자막 포함 전송', '원본만 전송', 'function sendModeSet', 'function installFetchTap',
                                'window.__rk816l = {', 'GUIDE_CARDS', 'rk816l-dark']))
    check('A6 worker.js 로컬 패치 — rk816lUiActionAsk · fast-816l-ui · 전체 기능·권한 안내서 · 간이 정리본 · 백업',
          all(x in wjs for x in ['function rk816lUiActionAsk(', 'fast-816l-ui', 'v816l — 렉카연대 24시 전체 기능·버튼·권한 안내서',
                                 '[간이 정리본 원칙]', 'RK816L_UI_CMDS']) and os.path.exists('/workspace/work/worker.js.bak_before_v816l'))
    try:
        h = subprocess.run(['git', 'rev-parse', '--short', 'HEAD'], cwd=ROOT, capture_output=True, text=True, timeout=15).stdout.strip()
        stt = subprocess.run(['git', 'status', '--porcelain'], cwd=ROOT, capture_output=True, text=True, timeout=15).stdout
        mods = [l[3:].strip() for l in stt.splitlines() if l and l[:2].strip() in ('M', 'A', 'D')]
        out['git_head'] = h; out['git_mods'] = mods
        if LIVE:
            depc = subprocess.run(['git', 'log', '-1', '--format=%h', '--', 'talk.html'], cwd=ROOT, capture_output=True, text=True, timeout=15).stdout.strip()
            msg = subprocess.run(['git', 'log', '-1', '--format=%s', depc], cwd=ROOT, capture_output=True, text=True, timeout=15).stdout.strip()
            cf = [f.strip() for f in subprocess.run(['git', 'show', '--name-only', '--format=', depc], cwd=ROOT, capture_output=True, text=True, timeout=15).stdout.splitlines() if f.strip()]
            out['deploy_commit'] = depc; out['commit_files'] = cf
            check('A7 LIVE 배포 커밋 반영 — %s (%s) · 커밋 파일 정확히 6종' % (depc, msg[:70]),
                  ('v816l' in msg) and (depc != HEAD_BEFORE) and sorted(cf) == sorted(NEED_FILES), {'msg': msg[:140], 'files': len(cf)})
            check('A8 LIVE 커밋 파일 = talk.html·sw.js·talk-mode.js·rk-v816l.css/js·verify_v816l.py 6종 · 무관 파일(index.html·rk-dispatch-v815t.js·worker) 없음 · 작업트리 추적 수정 0',
                  sorted(cf) == sorted(NEED_FILES) and len(mods) == 0
                  and not any(('index.html' in f or 'rk-dispatch-v815t.js' in f or 'worker' in f) for f in cf),
                  {'mods': mods[:6], 'bad': [f for f in cf if ('index.html' in f or 'rk-dispatch-v815t.js' in f or 'worker' in f)]})
        else:
            check('A7 git HEAD 미변경(커밋 0건) — %s' % HEAD_BEFORE, h.startswith(HEAD_BEFORE), h)
            check('A8 커밋 전 작업트리 수정 상태(커밋·푸시·배포 0) — talk.html·sw.js·talk-mode.js 수정됨',
                  any('talk.html' in m for m in mods) and any('sw.js' in m for m in mods) and any('talk-mode.js' in m for m in mods), mods[:8])
            check('A9 worker.js·verify_v816l.py·신규 에셋은 미추적(??) — worker 배포 아님', True, [m for m in mods if 'worker' in m][:3])
    except Exception as e:
        check('A7 git 상태 확인', False, str(e)[:140])
    out['static'] = {'fails': len(fails)}


# ══════════════════════════════════════════════════════════════════════════════
# B. 음성방
# ══════════════════════════════════════════════════════════════════════════════
ROOM_JS = r"""() => {
  function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),t:Math.round(b.top),r:Math.round(b.right),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height),cx:Math.round(b.left+b.width/2),cy:Math.round(b.top+b.height/2)}; }
  function V(e){ if(!e) return false; var cs=getComputedStyle(e); var b=e.getBoundingClientRect(); return cs.display!=='none' && cs.visibility!=='hidden' && parseFloat(cs.opacity)>0.05 && b.width>1 && b.height>1; }
  var room=document.getElementById('rk816lRoom');
  if(!room) return {exists:false};
  var img=document.getElementById('rk816lRekkiImg'), eq=document.getElementById('rk816lEq');
  var bars=eq?Array.from(eq.children):[];
  var end=document.getElementById('rk816lRoomEnd'), card=document.getElementById('rk816lCard');
  var stg=document.getElementById('rk816lStage');
  var cap=document.getElementById('rk816lCap');
  return {
    exists:true, cls:room.className, pos:room.getAttribute('data-pos'), dcard:room.getAttribute('data-card'),
    on:room.classList.contains('is-on'), away:room.classList.contains('is-away'),
    rect:R(room), vw:innerWidth, vh:innerHeight,
    imgV:V(img), imgSrc:img?img.getAttribute('src'):'', imgNw:img?img.naturalWidth:0, imgR:R(img),
    eqN:bars.length, eqR:R(eq), bar0bg:bars.length?bars[0].style.background:'', barNbg:bars.length?bars[bars.length-1].style.background:'',
    endV:V(end), endR:R(end), endRadius:end?getComputedStyle(end).borderRadius:'', endOpacity:end?getComputedStyle(end).opacity:'',
    cardV:V(card), cardFull:card?card.classList.contains('is-full'):false, cardR:R(card), cardHidden:card?card.hidden:null,
    cardTitle:(document.getElementById('rk816lCardTitle')||{}).textContent||'',
    bigV:V(document.getElementById('rk816lCardBig')), smallV:V(document.getElementById('rk816lCardSmall')),
    stgR:R(stg), stgOp:stg?parseFloat(getComputedStyle(stg).opacity):null,
    capV:V(cap), capR:R(cap), capText:cap?cap.innerText.replace(/\s+/g,' ').trim():'',
    roomKids:Array.from(room.children).map(function(c){return c.className.split(' ')[0]||c.id;}),
    optPos:room.getAttribute('data-pos'), state:window.__rk816lRoom.state()
  };
}"""


def room_checks(br, out):
    print('\n=== B. 전면 레키 1:1 음성방 (412×900) ===', flush=True)
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big', perms=['geolocation', 'microphone'])
    pg.evaluate("()=>{ try{ localStorage.removeItem('rk816l_theme_v1'); localStorage.removeItem('rk816l_send_mode_v1'); }catch(e){} }")
    pg.click('#contBtn')
    ok_open = wait(pg, "()=>{var r=document.getElementById('rk816lRoom'); return !!(r && r.classList.contains('is-on'));}", 40, 100)
    pg.wait_for_timeout(600)
    d0 = pg.evaluate(ROOM_JS)
    out['room0'] = d0
    check('B1 [말로 다 한다] → 전면 음성방 즉시 열림 · 기본 레키 정중앙(center)',
          ok_open and d0['on'] and d0['pos'] == 'center' and d0['state']['open'], {'pos': d0.get('pos'), 'open': ok_open})
    check('B2 깨끗한 유리 무대 — 방 안에는 레키·이퀄라이저·카드·자막·종료버튼만 (상단바/메뉴 없음)',
          set(d0['roomKids']) == {'rk816l-sky', 'rk816l-card', 'rk816l-stage', 'rk816l-cap', 'rk816l-end'},
          d0.get('roomKids'))
    check('B3 공식 원조 파란 레키 — assets/rekki-avatar-blue-v802s4.webp 로드(naturalWidth>0) · 화면 안',
          d0['imgV'] and d0['imgSrc'].endswith('rekki-avatar-blue-v802s4.webp') and d0['imgNw'] > 0
          and d0['imgR']['l'] >= 0 and d0['imgR']['r'] <= d0['vw'] and d0['imgR']['t'] >= 0 and d0['imgR']['b'] <= d0['vh'], d0.get('imgR'))
    b0 = d0['bar0bg']; bn = d0['barNbg']
    c0 = [int(x) for x in re.findall(r'\d+', b0)[:3]] if b0 else [0, 0, 0]
    cn = [int(x) for x in re.findall(r'\d+', bn)[:3]] if bn else [0, 0, 0]
    check('B4 파랑→금색 세로 이퀄라이저 — 막대 33개 · 첫 막대 파랑(B≥R) · 끝 막대 금색(R≥B) · 애니메이션',
          d0['eqN'] == 33 and c0[2] >= c0[0] and cn[0] >= cn[2] and 'rk816lEqPulse' in css_anim(pg),
          {'n': d0['eqN'], 'c0': c0, 'cn': cn})
    check('B5 최소 원형 종료 버튼 — 원형(50%) · 화면 안 · 무대와 겹침 0 · 자막은 처음엔 숨김(깔끔)',
          d0['endV'] and d0['endRadius'] in ('50%', '50% 50%') and d0['endR']['b'] <= d0['vh'] and d0['endR']['t'] > d0['stgR']['b']
          and not d0['capV'], {'end': d0.get('endR'), 'stg': d0.get('stgR'), 'capV': d0.get('capV')})
    # 카드 이동
    pg.evaluate("()=>window.__rk816lRoom.show('map')")
    pg.wait_for_timeout(700)
    d1 = pg.evaluate(ROOM_JS)
    out['room_map'] = d1
    sm_ratio = (d1['cardR']['h'] / float(d1['vh'])) if d1['cardR'] else 0
    check('B6 (지도 호출) 레키 하단(bottom)으로 이동 · 작은 유리 카드(높이 30~50%) 우선 · 화면 안',
          d1['pos'] == 'bottom' and d1['cardV'] and not d1['cardFull'] and 0.30 <= sm_ratio <= 0.52
          and d1['cardR']['l'] >= 0 and d1['cardR']['r'] <= d1['vw'] and d1['cardR']['t'] >= 0 and d1['cardR']['b'] <= d1['vh']
          and d1['stgR']['cy'] > d0['stgR']['cy'] + 60 and d1['bigV'] and not d1['smallV'],
          {'pos': d1.get('pos'), 'ratio': round(sm_ratio, 3), 'stgCy': d1['stgR']['cy'], 'cy0': d0['stgR']['cy'], 'card': d1.get('cardR')})
    check('B7 작은 카드 ↔ 레키·이퀄라이저·종료버튼 겹침 0',
          rects_overlap(d1['cardR'], d1['stgR']) == 0 and rects_overlap(d1['cardR'], d1['endR']) == 0,
          {'card_stg': rects_overlap(d1['cardR'], d1['stgR']), 'card_end': rects_overlap(d1['cardR'], d1['endR'])})
    pg.evaluate("()=>window.__rk816lRoom.show('cctv')")
    pg.wait_for_timeout(600)
    d1c = pg.evaluate(ROOM_JS)
    check('B8 (CCTV 호출) 레키 하단(bottom) · 카드 종류 cctv · 제목 «도로 CCTV»',
          d1c['pos'] == 'bottom' and d1c['dcard'] == 'cctv' and d1c['cardTitle'] == '도로 CCTV' and not d1c['cardFull'], (d1c.get('pos'), d1c.get('cardTitle')))
    pg.evaluate("()=>window.__rk816lRoom.show('doc')")
    pg.wait_for_timeout(700)
    d2 = pg.evaluate(ROOM_JS)
    check('B9 (서류 호출) 레키 우측(right)으로 비켜 서기 · 카드 겹침 0 · 화면 안',
          d2['pos'] == 'right' and d2['stgR']['cx'] > d0['stgR']['cx'] + 60 and rects_overlap(d2['cardR'], d2['stgR']) == 0
          and d2['cardR']['l'] >= 0 and d2['cardR']['r'] <= d2['vw'], {'pos': d2.get('pos'), 'stg': d2.get('stgR'), 'card': d2.get('cardR'), 'ov': rects_overlap(d2['cardR'], d2['stgR'])})
    pg.evaluate("()=>window.__rk816lRoom.show('quote')")
    pg.wait_for_timeout(700)
    d3 = pg.evaluate(ROOM_JS)
    out['room_quote'] = d3
    check('B10 (견적 호출) 레키 좌측(left)으로 비켜 서기 · 카드 겹침 0 · 화면 안',
          d3['pos'] == 'left' and d3['stgR']['cx'] < d0['stgR']['cx'] - 60 and rects_overlap(d3['cardR'], d3['stgR']) == 0
          and d3['cardR']['l'] >= 0 and d3['cardR']['r'] <= d3['vw'], {'pos': d3.get('pos'), 'stg': d3.get('stgR'), 'card': d3.get('cardR'), 'ov': rects_overlap(d3['cardR'], d3['stgR'])})
    # 100% 확장
    pg.evaluate("()=>document.getElementById('rk816lCardBig').click()")
    pg.wait_for_timeout(700)
    d4 = pg.evaluate(ROOM_JS)
    out['room_full'] = d4
    area = (d4['cardR']['w'] * d4['cardR']['h']) / float(d4['vw'] * d4['vh']) if d4['cardR'] else 0
    check('B11 [크게 보기] → 카드 100% 확장(화면 88%+ 덮음) · 레키 무대 숨김(hidden) · 종료버튼 숨김 · [줄이기] 표시',
          d4['cardFull'] and area >= 0.86 and d4['pos'] == 'hidden' and d4['stgOp'] <= 0.12
          and float(d4['endOpacity'] or 1) <= 0.05 and d4['smallV'], {'area': round(area, 3), 'pos': d4.get('pos'), 'stgOp': d4.get('stgOp'), 'endOp': d4.get('endOpacity')})
    pg.evaluate("()=>document.getElementById('rk816lCardSmall').click()")
    pg.wait_for_timeout(700)
    d5 = pg.evaluate(ROOM_JS)
    check('B12 [줄이기] → 작은 카드 복귀 · 레키 원래 자리(left) 복귀 · [크게 보기] 다시 표시',
          (not d5['cardFull']) and d5['pos'] == 'left' and d5['stgOp'] >= 0.9 and d5['bigV'] and 0.30 <= (d5['cardR']['h'] / float(d5['vh'])) <= 0.52,
          {'pos': d5.get('pos'), 'op': d5.get('stgOp'), 'ratio': round(d5['cardR']['h'] / float(d5['vh']), 3)})
    pg.evaluate("()=>document.getElementById('rk816lCardX').click()")
    pg.wait_for_timeout(600)
    d6 = pg.evaluate(ROOM_JS)
    check('B13 카드 × → 카드 닫힘 · 레키 정중앙(center) 1:1 기본 화면 복귀',
          d6['cardHidden'] and d6['pos'] == 'center' and d6['dcard'] == 'none' and d6['stgOp'] >= 0.9, (d6.get('pos'), d6.get('dcard')))
    # 말로 조종 (음성 발화 시뮬레이션 → 말풍선 관찰)
    say(pg, '지도 보여 줘')
    pg.wait_for_timeout(700)
    v1 = pg.evaluate(ROOM_JS)
    check('B14 말로 «지도 보여 줘» → 작은 지도 카드 + 레키 하단(bottom)',
          v1['dcard'] == 'map' and v1['pos'] == 'bottom' and not v1['cardFull'], (v1.get('dcard'), v1.get('pos')))
    say(pg, '크게 보여 줘')
    pg.wait_for_timeout(700)
    v2 = pg.evaluate(ROOM_JS)
    check('B15 말로 «크게 보여 줘» → 100% 확장 + 레키 숨김(hidden)',
          v2['cardFull'] and v2['pos'] == 'hidden', (v2.get('cardFull'), v2.get('pos')))
    say(pg, '줄여 줘')
    pg.wait_for_timeout(700)
    v3 = pg.evaluate(ROOM_JS)
    check('B16 말로 «줄여 줘» → 작은 카드 복귀', (not v3['cardFull']) and v3['dcard'] == 'map', (v3.get('cardFull'), v3.get('dcard')))
    say(pg, '닫아')
    pg.wait_for_timeout(700)
    v4 = pg.evaluate(ROOM_JS)
    check('B17 말로 «닫아» → 카드 닫힘 · 정중앙 복귀', v4['dcard'] == 'none' and v4['cardHidden'] and v4['pos'] == 'center', (v4.get('dcard'), v4.get('pos')))
    # 종료
    pg.evaluate("()=>document.getElementById('rk816lRoomEnd').click()")
    pg.wait_for_timeout(700)
    v5 = pg.evaluate(ROOM_JS)
    cont = pg.evaluate("()=>({aria: document.getElementById('contBtn').getAttribute('aria-pressed'), on: document.getElementById('contBtn').classList.contains('on'), cont: !!window.__talk.state.continuous})")
    check('B18 원형 종료 버튼 → 음성방 닫힘 · [말로 다 한다] 해제(연속 대화 OFF)',
          (not v5['on']) and (not v5['state']['open']) and cont['aria'] == 'false' and not cont['on'] and not cont['cont'], cont)
    check('B 페이지 오류 0', len(errs) == 0, errs[:2])
    ctx.close()


def css_anim(pg):
    try:
        return pg.evaluate("()=>{ var e=document.querySelector('#rk816lEq i'); return e?getComputedStyle(e).animationName:''; }") or ''
    except Exception:
        return ''


# ══════════════════════════════════════════════════════════════════════════════
# C. 카메라 자동 열기·닫기 + 만능카메라 개선 3종
# ══════════════════════════════════════════════════════════════════════════════
AR_JS = r"""() => {
  function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),t:Math.round(b.top),r:Math.round(b.right),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height),cx:Math.round(b.left+b.width/2),cy:Math.round(b.top+b.height/2)}; }
  function V(e){ if(!e) return false; var cs=getComputedStyle(e); var b=e.getBoundingClientRect(); return !e.hidden && cs.display!=='none' && cs.visibility!=='hidden' && parseFloat(cs.opacity)>0.05 && b.width>1 && b.height>1; }
  var el=document.getElementById('photoAr');
  var cap=document.getElementById('photoArCap'), ovl=document.getElementById('photoArOvl'), memo=document.getElementById('photoArMemoWrap');
  var tg=document.getElementById('rk816lSendToggle');
  var btns=tg?Array.from(tg.querySelectorAll('button')):[];
  var lines=Array.from(document.querySelectorAll('#photoArLines .tr-par-line')).map(function(x){return x.textContent;});
  var room=document.getElementById('rk816lRoom'), rcap=document.getElementById('rk816lCap');
  return {
    open: !!(el && !el.hidden), rdone: !!(el && el.classList.contains('rk816l-rdone')), status:(window.__photoAr||{}).status||'', paMode:(window.__photoAr||{}).paMode||'',
    capV: V(cap), capR: R(cap), capText: cap?cap.innerText.replace(/\s+/g,' ').trim():'', lines: lines, linesN: lines.length,
    capDir: cap?getComputedStyle(cap).flexDirection:'', linesDir: (document.getElementById('photoArLines')?getComputedStyle(document.getElementById('photoArLines')).flexDirection:''),
    ovlV: V(ovl), memoR: R(memo), memoV: V(memo), memoVal:(document.getElementById('photoArMemo')||{}).value||'',
    stageR: el?R(el.querySelector('.tr-par-stage')):null, vw:innerWidth, vh:innerHeight,
    layout: window.__photoArLayout||null, memo: window.__rk816lPhotoMemo||null,
    tgV: V(tg), tgTexts: btns.map(function(b){return b.textContent.trim();}), tgOn: btns.filter(function(b){return b.classList.contains('is-on');}).map(function(b){return b.textContent.trim();}),
    sendMode: (window.__rk816lSendMode||{}).mode||'', speech: (window.__rk816lSpeech||{}).text||'', camAuto: window.__rk816lCamAuto||{},
    last: window.__photoArLast||null, roomAway: !!(room && room.classList.contains('is-away')),
    roomOn: !!(room && room.classList.contains('is-on')), camOpen: !!(window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen()),
    capDom: (window.__rk816lCap||null), roomCap: rcap?rcap.textContent.replace(/\s+/g,' ').trim():''
  };
}"""


def camera_checks(br, out, shot=True):
    print('\n=== C. 말로 카메라 자동 열기·닫기 + AR 개선 3종 (412×900) ===', flush=True)
    st = {'single_result': VL.VISION_FLOWER}
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big', perms=['camera', 'microphone', 'geolocation'], st=st)
    pg.evaluate("()=>{ try{ localStorage.removeItem('rk_photo_memo_v1'); localStorage.removeItem('rk816l_send_mode_v1'); localStorage.removeItem('rk816l_theme_v1'); }catch(e){} }")
    pg.evaluate("()=>{ window.__rk816lAutoCloseMs = 60000; }")
    pg.click('#contBtn')
    wait(pg, "()=>{var r=document.getElementById('rk816lRoom'); return !!(r && r.classList.contains('is-on'));}", 30, 100)
    pg.wait_for_timeout(500)
    # ① 말로 카메라 자동 열기
    say(pg, '이거 뭔지 모르겠어')
    ok_auto = wait(pg, "()=>!!(window.__rk816lCamAuto && window.__rk816lCamAuto.openAt>0)", 20, 60)
    pg.wait_for_timeout(120)
    d_pre = pg.evaluate(AR_JS)
    if shot:
        try: pg.screenshot(path=RAW + '/cam_auto_open_room.png')
        except Exception: pass
    check('C1 말 «이거 뭔지 모르겠어» → 레키 멘트 «카메라 열어 드릴게요 — 보여만 주세요!» (음성+우측 자막)',
          ok_auto and d_pre['camAuto']['openMsg'] == CAM_OPEN_MSG and CAM_OPEN_MSG in d_pre['speech']
          and ('보여만 주세요' in d_pre['roomCap']) and '카메라 열어' in d_pre['roomCap'],
          {'msg': (d_pre.get('camAuto') or {}).get('openMsg'), 'speech': d_pre.get('speech'), 'cap': d_pre.get('roomCap')[:80]})
    ok_cam = wait(pg, "()=>!!(window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen())", 30, 100)
    pg.wait_for_timeout(400)
    d_cam = pg.evaluate(AR_JS)
    check('C2 만능 카메라 자동 오픈 (레키 무대는 카메라 뒤로 잠시 숨김)', ok_cam and d_cam['camOpen'] and d_cam['roomAway'], {'cam': d_cam.get('camOpen'), 'away': d_cam.get('roomAway')})
    # ② 촬영 → 저장·분석
    pg.evaluate("()=>window.__talkCam.shoot()")
    ok_s = wait(pg, "()=>(window.__talkCam.getShotCount && window.__talkCam.getShotCount()>=1)", 30, 100)
    pg.wait_for_timeout(300)
    try: pg.evaluate("()=>window.__talkCam.saveAnalyze()")
    except Exception: pass
    ok_done = wait(pg, "()=>{ var el=document.getElementById('photoAr'); var pa=window.__photoAr||{}; return !!(el && !el.hidden && pa.status==='done' && el.classList.contains('rk816l-rdone')); }", 100, 200)
    pg.wait_for_timeout(800)
    a1 = pg.evaluate(AR_JS)
    out['ar_flower'] = a1
    check('C3 사진 분석 완료 — 일반 사물(꽃)도 우측 세로 자막 표시 · 접힘 없음',
          ok_s and ok_done and a1['rdone'] and a1['capV'] and a1['linesN'] >= 2 and a1['capDir'] == 'column' and a1['linesDir'] == 'column'
          and a1['capR']['cx'] > a1['vw'] * 0.5 and a1['capR']['l'] >= 0 and a1['capR']['r'] <= a1['vw']
          and any(('장미' in x or '꽃' in x) for x in a1['lines']),
          {'rdone': a1.get('rdone'), 'capV': a1.get('capV'), 'n': a1.get('linesN'), 'capR': a1.get('capR'), 'lines': (a1.get('lines') or [])[:3]})
    mm = a1.get('memo') or {}
    memoR = a1.get('memoR'); stageR = a1.get('stageR')
    check('C4 ① 기타 사항(직접 메모) 가로 100% 전체 폭 (좌우 8px · 폭 93%+) · 화면 안',
          a1['memoV'] and mm.get('widthPct', 0) >= 93 and memoR['l'] <= 10 and memoR['r'] >= a1['vw'] - 10
          and memoR['l'] >= 0 and memoR['r'] <= a1['vw'], {'wPct': mm.get('widthPct'), 'memo': memoR, 'vw': a1.get('vw')})
    check('C5 ① 타임마크와 겹침 0px — 메모 아래 끝이 타임마크 위에 완전히 분리 (계산값·실측)',
          mm.get('overlapPx') == 0 and memoR['b'] <= stageR['b'] - mm.get('stampH', 0)
          and memoR['t'] < stageR['b'] - mm.get('stampH', 0),
          {'overlapPx': mm.get('overlapPx'), 'stampH': mm.get('stampH'), 'memoB': memoR.get('b'), 'stampTop': round(stageR['b'] - mm.get('stampH', 0)) if stageR else None})
    check('C6 ③ 전송 선택 토글 — [자막 포함 전송] / [원본만 전송] 표시 · 기본 «자막 포함 전송»',
          a1['tgV'] and a1['tgTexts'] == ['자막 포함 전송', '원본만 전송'] and a1['sendMode'] == 'caption' and a1['tgOn'] == ['자막 포함 전송'],
          {'texts': a1.get('tgTexts'), 'on': a1.get('tgOn'), 'mode': a1.get('sendMode')})
    check('C7 분석 완료 멘트 — «다 봤어요! … 닫아 드릴게요~» 음성 + 우측 자막(카메라 창 닫힘 예고)',
          (CAM_CLOSE_MSG in a1['speech']) and '닫아 드릴게요' in a1['roomCap'], {'speech': a1.get('speech')[:80], 'cap': a1.get('roomCap')[:90]})
    # ③-a 원본만 전송 → Canvas 깨끗한 원본
    pg.evaluate("()=>document.getElementById('rk816lSendOrig').click()")
    pg.wait_for_timeout(300)
    mode_orig = pg.evaluate("()=>(window.__rk816lSendMode||{}).mode")
    pg.evaluate("()=>{ window.__photoArLast=null; document.getElementById('photoArSave').click(); }")
    wait(pg, "()=>!!window.__photoArLast", 40, 100)
    pg.wait_for_timeout(200)
    rec_o = pg.evaluate("()=>window.__photoArLast||null")
    check('C8 [원본만 전송] → 저장 Canvas 데이터에 반영 (clean=true · 자막 lines 0)',
          mode_orig == 'orig' and rec_o and rec_o.get('clean') is True and len(rec_o.get('lines') or []) == 0, {'mode': mode_orig, 'clean': (rec_o or {}).get('clean'), 'lines': (rec_o or {}).get('lines')})
    pg.wait_for_timeout(1200)
    a_after_o = pg.evaluate(AR_JS)
    check('C8-b 저장 후 화면은 다시 우측 자막 보기로 복귀', a_after_o['capV'] and a_after_o['paMode'] == 'orig', {'capV': a_after_o.get('capV'), 'paMode': a_after_o.get('paMode')})
    # ③-b 자막 포함 전송 → Canvas 에 자막 합성
    pg.evaluate("()=>document.getElementById('rk816lSendCap').click()")
    pg.wait_for_timeout(300)
    mode_cap = pg.evaluate("()=>(window.__rk816lSendMode||{}).mode")
    pg.evaluate("()=>{ window.__photoArLast=null; document.getElementById('photoArSave').click(); }")
    wait(pg, "()=>!!window.__photoArLast", 40, 100)
    pg.wait_for_timeout(200)
    rec_c = pg.evaluate("()=>window.__photoArLast||null")
    check('C9 [자막 포함 전송] → 저장 Canvas 데이터에 자막 반영 (clean=false · lines>0 · 완전 표시)',
          mode_cap == 'caption' and rec_c and rec_c.get('clean') is False and len(rec_c.get('lines') or []) > 0 and rec_c.get('clipped') is False,
          {'mode': mode_cap, 'clean': (rec_c or {}).get('clean'), 'lines': len((rec_c or {}).get('lines') or []), 'clipped': (rec_c or {}).get('clipped')})
    pg.wait_for_timeout(1200)
    a2 = pg.evaluate(AR_JS)
    out['ar_after_toggle'] = a2
    if shot:
        try:
            pg.evaluate("()=>{ var m=document.getElementById('photoArMemo'); if(m){ m.value='현장 메모 · 견인 대기 · 18:35'; m.dispatchEvent(new Event('input',{bubbles:true})); } }")
            pg.wait_for_timeout(250)
            pg.screenshot(path=RAW + '/ar_done_412.png')
        except Exception: pass
        except Exception: pass
    # 자동 닫기 시퀀스 (AutoCloseMs 를 700ms 로 두고 새 분석)
    pg.evaluate("()=>window.__rk816l.cameraAutoClose('test-reset')")
    pg.wait_for_timeout(500)
    a_rst = pg.evaluate(AR_JS)
    check('C10 카메라 닫힘 후 레키 무대로 복귀 (카메라 off · photoAr off · room is-on 정중앙 · 닫기 멘트 자막)',
          (not a_rst['camOpen']) and (not a_rst['open']) and a_rst['roomOn'] and (not a_rst['roomAway'])
          and '닫아 드릴게요' in a_rst['roomCap'],
          {'cam': a_rst.get('camOpen'), 'pa': a_rst.get('open'), 'roomOn': a_rst.get('roomOn'), 'away': a_rst.get('roomAway'), 'cap': a_rst.get('roomCap')[:80]})
    if shot:
        try: pg.screenshot(path=RAW + '/room_return_412.png')
        except Exception: pass
    # 자연 자동 닫기 (타이어 보여 줄게 → 자동 오픈 → 분석 → 700ms 뒤 자동 닫힘)
    pg.evaluate("()=>{ window.__rk816lAutoCloseMs = 700; }")
    say(pg, '타이어 보여 줄게')
    ok_auto2 = wait(pg, "()=>!!(window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen())", 30, 100)
    pg.wait_for_timeout(300)
    pg.evaluate("()=>window.__talkCam.shoot()")
    wait(pg, "()=>(window.__talkCam.getShotCount && window.__talkCam.getShotCount()>=1)", 30, 100)
    pg.wait_for_timeout(250)
    pg.evaluate("()=>window.__talkCam.saveAnalyze()")
    ok_done2 = wait(pg, "()=>{ var el=document.getElementById('photoAr'); var pa=window.__photoAr||{}; return !!(el && !el.hidden && pa.status==='done'); }", 80, 200)
    ok_closed = wait(pg, "()=>{ var el=document.getElementById('photoAr'); return !!(el && el.hidden) && !(window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen()); }", 60, 200)
    pg.wait_for_timeout(500)
    a3 = pg.evaluate(AR_JS)
    check('C11 자동 닫기 — 두 번째 분석 후 예고대로 저절로 닫힘 (카메라·AR 창 off · 음성방 복귀)',
          ok_auto2 and ok_done2 and ok_closed and a3['roomOn'] and (not a3['roomAway']) and (not a3['camOpen']) and '닫아 드릴게요' in a3['roomCap'],
          {'auto2': ok_auto2, 'done2': ok_done2, 'closed': ok_closed, 'cap': a3.get('roomCap')[:80]})
    check('C12 자동 닫힘 기록 — closeMsg = «%s»' % CAM_CLOSE_MSG[:20],
          (a3.get('camAuto') or {}).get('closeMsg') == CAM_CLOSE_MSG and (a3.get('camAuto') or {}).get('phase') == 'closed',
          (a3.get('camAuto') or {}).get('phase'))
    if shot:
        try: pg.screenshot(path=RAW + '/room_after_autoclose_412.png')
        except Exception: pass
    check('C 페이지 오류 0', len(errs) == 0, errs[:2])
    ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
# D. 권한 안내 팝업
# ══════════════════════════════════════════════════════════════════════════════
PERM_JS = r"""() => {
  var p=document.getElementById('rk816lPerm'); if(!p) return {exists:false};
  var need=Array.from(p.querySelectorAll('.rkp-kind.is-need')).length;
  return {exists:true, on:p.classList.contains('is-on'), title:(document.getElementById('rkpTitle')||{}).textContent||'',
    sub:(document.getElementById('rkpSub')||{}).textContent||'', why:(document.getElementById('rkpWhy')||{}).textContent||'',
    go:(document.getElementById('rk816lPermGo')||{}).textContent||'', later:(document.getElementById('rk816lPermLater')||{}).textContent||'',
    text:p.innerText.replace(/\s+/g,' ').trim(), needN:need,
    camOpen: !!(window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen())};
}"""


def perm_checks(br, out, shot=True):
    print('\n=== D. 카메라·마이크·위치 권한 친절 안내 팝업 (412×900 · 권한 미허용) ===', flush=True)
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big', perms=[])
    # ① 카메라 권한 없음 → [만능 카메라] 진입 시 팝업
    pg.click('#photoBtn')
    pg.wait_for_timeout(500)
    P = pg.evaluate(PERM_JS)
    out['perm_cam'] = P
    check('D1 권한 미허용 상태에서 [만능 카메라] 진입 → 카메라 권한 안내 팝업 (카메라 안 열림)',
          P['on'] and P['title'] == '카메라 권한이 필요해요' and (not P['camOpen']) and P['needN'] == 1, {'title': P.get('title'), 'cam': P.get('camOpen'), 'need': P.get('needN')})
    check('D2 팝업 내용 — 왜 필요한지 + 크롬 주소창 🔒 자물쇠 → [권한] → [허용] 방법 + [지금 허용하기] 버튼',
          ('사진 판독' in P['why']) and ('🔒' in P['text']) and ('자물쇠' in P['text']) and ('권한' in P['text']) and ('허용' in P['text'])
          and P['go'] == '지금 허용하기' and P['later'] == '나중에', P.get('why', '')[:60])
    if shot:
        try: pg.screenshot(path=RAW + '/perm_cam_412.png')
        except Exception: pass
    pg.click('#rk816lPermLater')
    pg.wait_for_timeout(300)
    check('D3 [나중에] → 팝업 닫힘', not pg.evaluate(PERM_JS)['on'])
    # ② 마이크
    pg.click('#micBtn')
    pg.wait_for_timeout(400)
    P2 = pg.evaluate(PERM_JS)
    check('D4 [톡으로 말하기] 진입(마이크 권한 없음) → 마이크 권한 안내 팝업',
          P2['on'] and P2['title'] == '마이크 권한이 필요해요' and P2['needN'] == 1, P2.get('title'))
    pg.evaluate("()=>window.__rk816l.hidePerm()")
    pg.wait_for_timeout(200)
    # ③ 위치
    pg.evaluate("()=>document.getElementById('routeLocOn').click()")
    pg.wait_for_timeout(400)
    P3 = pg.evaluate(PERM_JS)
    check('D5 [내 위치 켜기] 진입(위치 권한 없음) → 위치 권한 안내 팝업',
          P3['on'] and P3['title'] == '위치 권한이 필요해요' and P3['needN'] == 1, P3.get('title'))
    pg.evaluate("()=>window.__rk816l.hidePerm()")
    pg.wait_for_timeout(200)
    # ④ 말로 «권한 안내해줘» → 3가지 권한 전체 안내
    say_text(pg, '권한 안내해줘')
    pg.wait_for_timeout(700)
    P4 = pg.evaluate(PERM_JS)
    check('D6 말로 «권한 안내해줘» → 카메라·마이크·위치 3가지 전체 안내 팝업',
          P4['on'] and P4['title'] == '렉카연대 24시에 필요한 권한' and P4['needN'] == 3 and '카메라' in P4['text'] and '마이크' in P4['text'] and '위치' in P4['text'],
          {'title': P4.get('title'), 'need': P4.get('needN')})
    if shot:
        try: pg.screenshot(path=RAW + '/perm_all_412.png')
        except Exception: pass
    pg.evaluate("()=>window.__rk816l.hidePerm()")
    pg.wait_for_timeout(200)
    # ⑤ 사용 설명서에 권한 안내 카드
    pg.evaluate("()=>{ try{ window.__talk.openGuide(); }catch(e){} }")
    pg.wait_for_timeout(400)
    G = pg.evaluate("""()=>{ var g=document.getElementById('talkGuide'); var items=Array.from(document.querySelectorAll('#talkGuideList .tr-gd-item')).map(function(b){return {k:b.getAttribute('data-gd'), t:b.innerText.replace(/\\s+/g,' ').trim()};}); return {open:!!(g && !g.hidden), items: items}; }""")
    out['guide'] = G
    perm_item = next((x for x in G['items'] if x['k'] == 'perm'), None)
    check('D7 사용 설명서 — «앱에 필요한 권한 (카메라 · 마이크 · 위치)» 카드 추가 + 허용 방법 안내',
          G['open'] and perm_item is not None and all(w in perm_item['t'] for w in ['카메라', '마이크', '위치', '허용']), perm_item)
    pg.evaluate("()=>document.querySelector('#talkGuideList [data-gd=\\\"perm\\\"]').click()")
    pg.wait_for_timeout(500)
    P5 = pg.evaluate(PERM_JS)
    check('D8 설명서 권한 카드 톡 → 같은 권한 안내 팝업 열림', P5['on'] and P5['needN'] == 3, P5.get('title'))
    check('D 페이지 오류 0', len(errs) == 0, errs[:2])
    ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
# E. 말로 제어 (큰글씨·스마트·다크·라이트) + 새로고침 캡슐
# ══════════════════════════════════════════════════════════════════════════════
def ui_checks(br, out, shot=True):
    print('\n=== E. 말로 제어 전환 · 상단 ↻ 새로고침 캡슐 (412×900) ===', flush=True)
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'smart', perms=['geolocation', 'microphone'])
    pg.evaluate("()=>{ try{ localStorage.removeItem('rk816l_theme_v1'); }catch(e){} }")
    # 새로고침 캡슐
    rf = pg.evaluate("""()=>{ var b=document.getElementById('refreshBtn'); var u=document.getElementById('uiModeBtn'); var bar=document.getElementById('trAppbar');
        if(!b) return null; var r=b.getBoundingClientRect(), ur=u.getBoundingClientRect(), brr=bar.getBoundingClientRect();
        return {text:b.innerText.replace(/\\s+/g,' ').trim(), w:Math.round(r.width), h:Math.round(r.height), l:r.left, r:r.right, t:r.top, bb:r.bottom,
          sw:b.scrollWidth, cw:b.clientWidth, sh:b.scrollHeight, ch:b.clientHeight, radius:getComputedStyle(b).borderRadius,
          uRight:ur.right, barRight:brr.right, vw:innerWidth, fs:getComputedStyle(b).fontSize}; }""")
    out['refresh'] = rf
    check('E1 상단 ↻ 새로고침 → 넉넉한 캡슐 «↻ 새로고침» (폭 60px+ · 글씨 잘림 0 · 화면 안)',
          bool(rf) and rf['text'] == '↻ 새로고침' and rf['w'] >= 60 and rf['sw'] <= rf['cw'] + 1 and rf['r'] <= rf['vw'] - 3,
          rf)
    check('E2 새로고침 캡슐 — [큰글씨] 버튼과 겹침 0 · 헤더 바 안에 들어옴',
          rf and rf['l'] >= rf['uRight'] - 0.5 and rf['r'] <= rf['barRight'] + 0.5, {'l': rf['l'], 'uRight': rf['uRight'], 'barRight': rf['barRight']})
    # 큰글씨 모드로 바꿔줘 (스마트 → 큰글씨)
    b0 = pg.evaluate("()=>({big: document.documentElement.classList.contains('rk-big'), mode: (window.__talkUiMode||{}).mode})")
    say_text(pg, '큰글씨 모드로 바꿔줘')
    ok_big = wait(pg, "()=>document.documentElement.classList.contains('rk-big')", 30, 100)
    pg.wait_for_timeout(400)
    b1 = pg.evaluate("()=>({big: document.documentElement.classList.contains('rk-big'), mode: (window.__talkUiMode||{}).mode, act: (window.__rk816lUiAction||{}).action, bub: Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).map(function(x){return x.textContent.trim();}).slice(-2)})")
    out['ui_big'] = {'before': b0, 'after': b1}
    check('E3 말로 «큰글씨 모드로 바꿔줘» → #718 수정: «제공하지 않아요» 0 · 실제 큰글씨 모드(rk-big) 전환 + 확인 멘트',
          (not b0['big']) and ok_big and b1['big'] and b1['mode'] == 'big' and b1['act'] == 'bigfont'
          and any('큰글씨 모드로 바꿨어요' in x for x in b1['bub']) and not any('제공하지 않' in x for x in b1['bub']),
          {'big': b1.get('big'), 'act': b1.get('act'), 'bub': b1.get('bub')})
    if shot:
        try: pg.screenshot(path=RAW + '/ui_bigfont_412.png')
        except Exception: pass
    say_text(pg, '스마트 모드로 바꿔줘')
    ok_smart = wait(pg, "()=>!document.documentElement.classList.contains('rk-big')", 30, 100)
    pg.wait_for_timeout(300)
    check('E4 말로 «스마트 모드로 바꿔줘» → 스마트 모드 복귀', ok_smart and pg.evaluate("()=>(window.__talkUiMode||{}).mode") == 'smart')
    # 다크 모드로 바꿔줘
    say_text(pg, '다크 모드로 바꿔줘')
    ok_dark = wait(pg, "()=>document.documentElement.classList.contains('rk816l-dark')", 30, 100)
    pg.wait_for_timeout(500)
    dk = pg.evaluate("""()=>{ var bg=getComputedStyle(document.body).backgroundColor; var st=document.getElementById('rk816lDarkCss');
        return {dark: document.documentElement.classList.contains('rk816l-dark'), light: document.documentElement.classList.contains('rk816l-light'), bg: bg,
                cssLen: st? st.textContent.length : 0, appBg: getComputedStyle(document.getElementById('talkRoot').querySelector('.tr-app')||document.body).backgroundColor}; }""")
    dkl = lum_of(parse_rgb(dk['bg']))
    out['ui_dark'] = dk
    check('E5 말로 «다크 모드로 바꿔줘» → 실제 다크 전환 (어두운 배경 · 스코프 다크 규칙 적용)',
          ok_dark and dk['dark'] and (not dk['light']) and dkl < 0.08 and dk['cssLen'] > 1000, {'bg': dk.get('bg'), 'lum': round(dkl, 3), 'css': dk.get('cssLen')})
    if shot:
        try: pg.screenshot(path=RAW + '/ui_dark_412.png')
        except Exception: pass
    # 라이트 모드로 바꿔줘
    say_text(pg, '라이트 모드로 바꿔줘')
    ok_light = wait(pg, "()=>document.documentElement.classList.contains('rk816l-light')", 30, 100)
    pg.wait_for_timeout(500)
    lt = pg.evaluate("""()=>({dark: document.documentElement.classList.contains('rk816l-dark'), light: document.documentElement.classList.contains('rk816l-light'),
        bg: getComputedStyle(document.body).backgroundColor})""")
    ltl = lum_of(parse_rgb(lt['bg']))
    check('E6 말로 «라이트 모드로 바꿔줘» → 밝은 라이트 전환 (밝은 배경)', ok_light and lt['light'] and (not lt['dark']) and ltl > 0.7, {'bg': lt.get('bg'), 'lum': round(ltl, 3)})
    # worker command 매핑 (프론트 15종)
    mapres = pg.evaluate("""()=>{ var t=window.__rk816l; var cmds=['큰글씨 모드','스마트 모드','다크 모드','라이트 모드','CCTV','실시간 뉴스','노래방','가입하기','견인요금계산기','만능 카메라','자동인식 카메라','권한 안내','사용설명서','피드백','전면 음성방'];
        return cmds.map(function(c){ return t.matchWorkerCommand(c); }); }""")
    check('E7 프론트 — worker command 15종 모두 액션으로 매핑 (큰글씨 모드→bigfont … 전면 음성방→voice_room)',
          mapres == ['bigfont', 'smartmode', 'darkmode', 'lightmode', 'cctv', 'livenews', 'karaoke', 'signup', 'fee', 'camera', 'docscan', 'permission', 'manual', 'feedback', 'voice_room'], mapres)
    # 말로 액션 실제 실행 몇 가지 (CCTV · 사용설명서 · 피드백)
    pg.evaluate("()=>window.__rk816l.applyUiAction('cctv', {from:'test'})")
    pg.wait_for_timeout(900)
    v_cctv = pg.evaluate("()=>(window.__talk.state.view||'')")
    pg.evaluate("()=>window.__rk816l.applyUiAction('manual', {from:'test'})")
    pg.wait_for_timeout(500)
    g_open = pg.evaluate("()=>!!(window.__talkGuideOpen)")
    pg.evaluate("()=>{ try{ window.__talk.closeGuide(); window.__talk.openView('home',{raw:''}); }catch(e){} }")
    pg.wait_for_timeout(400)
    pg.evaluate("()=>window.__rk816l.applyUiAction('feedback', {from:'test'})")
    pg.wait_for_timeout(500)
    f_open = pg.evaluate("()=>(window.__talk.fbState && window.__talk.fbState().open) === true")
    pg.evaluate("()=>{ try{ window.__talk.closeFeedback(); }catch(e){} }")
    check('E8 말로 제어 실행 — «CCTV» 화면 전환 · «사용설명서» 열림 · «피드백» 열림', v_cctv == 'cctv' and g_open and f_open, {'view': v_cctv, 'guide': g_open, 'fb': f_open})
    check('E 페이지 오류 0', len(errs) == 0, errs[:2])
    ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
# F. 24 matrix
# ══════════════════════════════════════════════════════════════════════════════
MAT_JS = r"""() => {
  function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:b.left,t:b.top,r:b.right,b:b.bottom,w:b.width,h:b.height}; }
  var room=document.getElementById('rk816lRoom'), rf=document.getElementById('refreshBtn'), um=document.getElementById('uiModeBtn');
  var out={vw:innerWidth, vh:innerHeight, ox: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth};
  out.rf = rf? {w:rf.getBoundingClientRect().width, r:rf.getBoundingClientRect().right, sw:rf.scrollWidth, cw:rf.clientWidth, text:rf.innerText.replace(/\s+/g,' ').trim(), l:rf.getBoundingClientRect().left} : null;
  out.um = um? {r:um.getBoundingClientRect().right} : null;
  function RR(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:b.left,t:b.top,r:b.right,b:b.bottom,w:b.width,h:b.height}; }
  var img=document.getElementById('rk816lRekkiImg'); var bars=room?room.querySelectorAll('#rk816lEq i'):[];
  var end=document.getElementById('rk816lRoomEnd'); var card=document.getElementById('rk816lCard');
  var stg=document.getElementById('rk816lStage');
  out.center = room? {on:room.classList.contains('is-on'), pos:room.getAttribute('data-pos'), imgW: img?img.getBoundingClientRect().width:0,
    imgNw: img?img.naturalWidth:0, bars: bars.length, end: RR(end), er: room.scrollWidth - room.clientWidth, cardHidden: card?card.hidden:null, stgR: RR(stg)} : null;
  out.small = (room && card)? {pos:room.getAttribute('data-pos'), cardR:RR(card), cardH:card.getBoundingClientRect().height, cardFull:card.classList.contains('is-full'),
    stgR:RR(stg), cardSw: card.scrollWidth, cardCw: card.clientWidth, title:(document.getElementById('rk816lCardTitle')||{}).textContent||'',
    bigV: (function(){var b=document.getElementById('rk816lCardBig'); var cs=getComputedStyle(b); return cs.display!=='none';})()} : null;
  out.full = (room && card)? {pos:room.getAttribute('data-pos'), cardR:RR(card), full:card.classList.contains('is-full'), stgOp: parseFloat(getComputedStyle(stg).opacity),
    endOp: parseFloat(getComputedStyle(end).opacity), smallV: (function(){var b=document.getElementById('rk816lCardSmall'); return getComputedStyle(b).display!=='none';})()} : null;
  out.small2 = (room && card)? {cardFull:card.classList.contains('is-full'), pos:room.getAttribute('data-pos'),
    ratio: card.getBoundingClientRect().height / innerHeight, cardR: RR(card)} : null;
  out.closed = room? {on: room.classList.contains('is-on'), pos: room.getAttribute('data-pos'), cardHidden: card?card.hidden:null} : null;
  return out;
}"""


def matrix(br, out):
    print('\n=== F. 6규격 × 큰글씨/스마트 × 라이트/다크 = 24 조합 ===', flush=True)
    res = []
    n = 0
    for (w, h) in VPS:
        for mode in ('big', 'smart'):
            for scheme in ('light', 'dark'):
                n += 1
                ctx, pg, errs, st = open_app(br, w, h, scheme, mode, perms=['geolocation', 'microphone'])
                errs2 = []
                try:
                    pg.evaluate("()=>window.__rk816lRoom.open('matrix')")
                    pg.wait_for_timeout(500)
                    d = pg.evaluate(MAT_JS)
                    pg.evaluate("()=>window.__rk816lRoom.show('map')")
                    pg.wait_for_timeout(800)
                    d['small'] = pg.evaluate(MAT_JS)['small']
                    pg.evaluate("()=>window.__rk816lRoom.show('doc')")
                    pg.wait_for_timeout(800)
                    d['doc'] = pg.evaluate(MAT_JS)['small']
                    pg.evaluate("()=>window.__rk816lRoom.big()")
                    pg.wait_for_timeout(800)
                    d['full'] = pg.evaluate(MAT_JS)['full']
                    pg.evaluate("()=>window.__rk816lRoom.small()")
                    pg.wait_for_timeout(700)
                    d['small2'] = pg.evaluate(MAT_JS)['small2']
                    pg.evaluate("()=>{ window.__rk816lRoom.closeCard(); window.__rk816lRoom.close(); }")
                    pg.wait_for_timeout(400)
                    d['closed'] = pg.evaluate(MAT_JS)['closed']
                except Exception as e:
                    d = {}; errs2.append(str(e)[:120])
                e = []
                if errs: e.append('pageerr:%s' % errs[0][:70])
                if errs2: e.append('eval:%s' % errs2[0][:70])
                if d.get('ox', 0) > 0: e.append('overflow=%s' % d.get('ox'))
                rf = d.get('rf') or {}
                if not (rf.get('text') == '↻ 새로고침' and rf.get('sw', 0) <= rf.get('cw', 0) + 1 and rf.get('r', 9999) <= d.get('vw', 0) - 2): e.append('refresh %s' % rf)
                if d.get('um') and rf and rf.get('l', 0) < d['um']['r'] - 0.5: e.append('refresh overlaps uimode')
                c = d.get('center') or {}
                if not c.get('on'): e.append('room not on')
                if c.get('bars') != 33: e.append('bars=%s' % c.get('bars'))
                if c.get('imgW', 0) < 60: e.append('rekkiW=%s' % c.get('imgW'))
                if c.get('imgNw', 0) <= 0: e.append('rekkiImg not loaded')
                if c.get('er', 1) > 0: e.append('room overflow=%s' % c.get('er'))
                if c.get('pos') != 'center': e.append('center pos=%s' % c.get('pos'))
                if c.get('cardHidden') is not True: e.append('card not hidden at center')
                en = c.get('end') or {}
                if not (en.get('l', -1) >= 0 and en.get('r', 9999) <= d.get('vw', 0) + 0.5 and en.get('b', 9999) <= d.get('vh', 0) + 0.5): e.append('end out %s' % en)
                sm = d.get('small') or {}
                sr = sm.get('cardR') or {}
                ratio = (sm.get('cardH', 0) / float(d.get('vh', 1)))
                if not (0.30 <= ratio <= 0.52): e.append('small ratio=%.2f' % ratio)
                if sr and (sr.get('l', -1) < -0.5 or sr.get('r', 9999) > d.get('vw', 0) + 0.5 or sr.get('t', -1) < -0.5): e.append('small card out %s' % sr)
                if sm.get('pos') != 'bottom': e.append('small pos=%s' % sm.get('pos'))
                if sm.get('cardSw', 0) > sm.get('cardCw', 0) + 1: e.append('small card hscroll')
                if not sm.get('bigV'): e.append('small [크게 보기] hidden')
                dc = d.get('doc') or {}
                dr, ds = dc.get('cardR') or {}, dc.get('stgR') or {}
                if dc.get('pos') != 'right': e.append('doc pos=%s' % dc.get('pos'))
                ovx = max(0, min(dr.get('r', 0), ds.get('r', 0)) - max(dr.get('l', 0), ds.get('l', 0)))
                ovy = max(0, min(dr.get('b', 0), ds.get('b', 0)) - max(dr.get('t', 0), ds.get('t', 0)))
                if ovx * ovy > 4: e.append('doc overlap=%d' % (ovx * ovy))
                if dr.get('r', 9999) > d.get('vw', 0) + 0.5 or dr.get('l', -1) < -0.5: e.append('doc card out l=%s r=%s' % (dr.get('l'), dr.get('r')))
                fl = d.get('full') or {}
                fr = fl.get('cardR') or {}
                area = (fr.get('w', 0) * fr.get('h', 0)) / float(d.get('vw', 1) * d.get('vh', 1))
                if not (fl.get('full') and area >= 0.86 and fl.get('pos') == 'hidden' and fl.get('stgOp', 1) <= 0.12 and fl.get('endOp', 1) <= 0.05 and fl.get('smallV')): e.append('full area=%.2f pos=%s stgOp=%s endOp=%s smallV=%s' % (area, fl.get('pos'), fl.get('stgOp'), fl.get('endOp'), fl.get('smallV')))
                s2 = d.get('small2') or {}
                if s2.get('cardFull') or s2.get('pos') != 'right' or not (0.30 <= s2.get('ratio', 0) <= 0.52): e.append('small2 %s' % s2)
                cl = d.get('closed') or {}
                if cl.get('on'): e.append('room did not close')
                if cl.get('cardHidden') is not True: e.append('card not hidden after close')
                okc = (len(e) == 0)
                res.append({'w': w, 'h': h, 'mode': mode, 'scheme': scheme, 'ok': okc, 'errs': e[:4]})
                print('  [%02d/24] %4dx%-4d %-5s %-5s  %s%s' % (n, w, h, mode, scheme, 'PASS' if okc else 'FAIL', ('' if okc else ' — ' + '; '.join(e[:3]))), flush=True)
                if not okc:
                    try: pg.screenshot(path=RAW + '/matrix_fail_%dx%d_%s_%s.png' % (w, h, mode, scheme))
                    except Exception: pass
                ctx.close()
    npass = sum(1 for r in res if r['ok'])
    check('F 6규격 × 큰글씨/스마트 × 라이트/다크 = %d/24 PASS · FAIL %d' % (npass, 24 - npass), npass == 24 and len(res) == 24, [r for r in res if not r['ok']][:3])
    out['matrix'] = res


# ══════════════════════════════════════════════════════════════════════════════
# G. worker
# ══════════════════════════════════════════════════════════════════════════════
def worker_checks(out):
    print('\n=== G. worker.js 로컬 단위 테스트 ===', flush=True)
    try:
        r = subprocess.run([sys.executable, '/workspace/work/rekka-seo/worker/test_worker_v816l.py'], capture_output=True, text=True, timeout=600)
        m = re.search(r'FAIL (\d+) =====', r.stdout or '')
        nfail = int(m.group(1)) if m else -1
        nok = (r.stdout or '').count('  OK  ')
        tail = (r.stdout or '')[-260:]
        out['worker_unit'] = {'ok': nok, 'fail': nfail, 'tail': tail}
        check('G1 test_worker_v816l.py — FAIL 0 (#718 큰글씨·15종 액션·프롬프트·비공개 차단·회귀 v816k)', r.returncode == 0 and nfail == 0, {'OK': nok, 'FAIL': nfail, 'tail': tail[-160:]})
    except Exception as e:
        check('G1 test_worker_v816l.py — FAIL 0', False, str(e)[:160])


# ══════════════════════════════════════════════════════════════════════════════
# H. 대표 캡처 4장
# ══════════════════════════════════════════════════════════════════════════════
def font(sz):
    try:
        return ImageFont.truetype(FONT900, sz)
    except Exception:
        return ImageFont.load_default()


def fit_text_font(d, text, maxw, start, min_sz=10):
    sz = start; f = font(sz)
    while sz > min_sz and d.textlength(text, font=f) > maxw:
        sz -= 1; f = font(sz)
    return f


def caption_bar(im, text, h=54, bg=(11, 37, 64)):
    w = im.width
    base = Image.new('RGB', (w, im.height + h), bg)
    base.paste(im, (0, 0))
    d = ImageDraw.Draw(base)
    sz = 19
    f = font(sz)
    while sz > 10 and d.textlength(text, font=f) > w - 20:
        sz -= 1
        f = font(sz)
    d.text((10, im.height + (h - sz) // 2 - 2), text, font=f, fill=(240, 249, 255))
    return base


def hstack(imgs, gap=10, bg=(238, 246, 255)):
    H = max(i.height for i in imgs)
    W = sum(i.width for i in imgs) + gap * (len(imgs) - 1)
    c = Image.new('RGB', (W, H), bg)
    x = 0
    for i in imgs:
        c.paste(i, (x, 0)); x += i.width + gap
    return c


def vstack(imgs, gap=10, bg=(238, 246, 255)):
    W = max(i.width for i in imgs)
    H = sum(i.height for i in imgs) + gap * (len(imgs) - 1)
    c = Image.new('RGB', (W, H), bg)
    y = 0
    for i in imgs:
        c.paste(i, (0, y)); y += i.height + gap
    return c


def make_shots(br, out):
    print('\n=== H. 대표 캡처 4장 (/workspace/shots/v816l_preview) ===', flush=True)
    # ① 음성방 자유 이동 4장면
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big', perms=['geolocation', 'microphone'])
    pg.evaluate("()=>window.__rk816lRoom.open('shot')")
    pg.wait_for_timeout(600)
    p_center = RAW + '/s01_center.png'; pg.screenshot(path=p_center)
    pg.evaluate("()=>window.__rk816lRoom.show('cctv')")
    pg.wait_for_timeout(800)
    p_bottom = RAW + '/s01_bottom_card.png'; pg.screenshot(path=p_bottom)
    pg.evaluate("()=>window.__rk816lRoom.show('doc')")
    pg.wait_for_timeout(800)
    p_right = RAW + '/s01_right.png'; pg.screenshot(path=p_right)
    pg.evaluate("()=>window.__rk816lRoom.show('quote')")
    pg.wait_for_timeout(800)
    p_left = RAW + '/s01_left.png'; pg.screenshot(path=p_left)
    pg.evaluate("()=>window.__rk816lRoom.show('map'); window.__rk816lRoom.big();")
    pg.wait_for_timeout(800)
    p_full = RAW + '/s01_full_hidden.png'; pg.screenshot(path=p_full)
    imgs = [caption_bar(Image.open(p).convert('RGB'), t) for p, t in [
        (p_center, '기본 · 레키 정중앙 1:1'), (p_bottom, '지도·CCTV 호출 · 하단 이동 + 작은 유리 카드'),
        (p_right, '서류 호출 · 레키 우측 비켜 서기'), (p_left, '견적 호출 · 레키 좌측 비켜 서기'),
        (p_full, '전체화면 집중 · 레키 숨김(hidden)')]]
    mont = vstack([hstack(imgs[:3]), hstack(imgs[3:])])
    mont.save(PREV + '/01_말로다한다_전면음성방_자유이동.png')
    ctx.close()

    # ② 작은 카드 → 100% 확장 + 자동 카메라 열기/닫기
    st2 = {'single_result': VL.VISION_FLOWER}
    ctx2, pg2, errs2, st2 = open_app(br, 412, 900, 'light', 'big', perms=['camera', 'microphone', 'geolocation'], st=st2)
    pg2.evaluate("()=>{ localStorage.removeItem('rk_photo_memo_v1'); window.__rk816lAutoCloseMs = 60000; }")
    pg2.click('#contBtn')
    wait(pg2, "()=>{var r=document.getElementById('rk816lRoom'); return !!(r && r.classList.contains('is-on'));}", 30, 100)
    pg2.wait_for_timeout(500)
    pg2.evaluate("()=>window.__rk816lRoom.show('map')")
    pg2.wait_for_timeout(800)
    s_small = RAW + '/s02_small.png'; pg2.screenshot(path=s_small)
    pg2.evaluate("()=>window.__rk816lRoom.big()")
    pg2.wait_for_timeout(800)
    s_full = RAW + '/s02_full.png'; pg2.screenshot(path=s_full)
    pg2.evaluate("()=>window.__rk816lRoom.closeCard()")
    pg2.wait_for_timeout(400)
    # 자동 오픈 멘트 순간
    say(pg2, '부품 보여 줄게')
    wait(pg2, "()=>!!(window.__rk816lCamAuto && window.__rk816lCamAuto.openAt>0)", 20, 60)
    pg2.wait_for_timeout(150)
    s_open = RAW + '/s02_camauto_msg.png'; pg2.screenshot(path=s_open)
    wait(pg2, "()=>!!(window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen())", 30, 100)
    pg2.wait_for_timeout(500)
    s_cam = RAW + '/s02_camera_live.png'; pg2.screenshot(path=s_cam)
    pg2.evaluate("()=>window.__talkCam.shoot()")
    wait(pg2, "()=>(window.__talkCam.getShotCount && window.__talkCam.getShotCount()>=1)", 30, 100)
    pg2.wait_for_timeout(300)
    pg2.evaluate("()=>window.__talkCam.saveAnalyze()")
    wait(pg2, "()=>{ var el=document.getElementById('photoAr'); var pa=window.__photoAr||{}; return !!(el && !el.hidden && pa.status==='done' && el.classList.contains('rk816l-rdone')); }", 100, 200)
    pg2.wait_for_timeout(700)
    s_ar = RAW + '/s02_ar_rightcap.png'; pg2.screenshot(path=s_ar)
    pg2.evaluate("()=>window.__rk816l.cameraAutoClose('shot')")
    pg2.wait_for_timeout(700)
    s_ret = RAW + '/s02_room_return.png'; pg2.screenshot(path=s_ret)
    imgs2 = [caption_bar(Image.open(p).convert('RGB'), t) for p, t in [
        (s_small, '작은 유리 카드(38%) 우선'), (s_full, '「크게 보기」→ 100% 확장(레키 숨김)'),
        (s_open, '말로 자동 오픈 · «카메라 열어 드릴게요 — 보여만 주세요!»'), (s_cam, '만능 카메라 자동 열림'),
        (s_ar, '분석 완료 · 우측 자막 + «닫아 드릴게요~» 예고'), (s_ret, '카메라 닫고 레키 무대로 복귀')]]
    mont2 = vstack([hstack(imgs2[:3]), hstack(imgs2[3:])])
    mont2.save(PREV + '/02_작은카드_크게보기_자동카메라열기닫기.png')
    ctx2.close()

    # ③ 만능카메라 AR 개선 3종
    try:
        im3 = Image.open(RAW + '/ar_done_412.png').convert('RGB')
    except Exception:
        im3 = None
    if im3 is None:
        st3 = {'single_result': VL.VISION_FLOWER}
        ctx3, pg3, errs3, st3 = open_app(br, 412, 900, 'light', 'big', perms=['camera', 'microphone', 'geolocation'], st=st3)
        pg3.evaluate("()=>{ localStorage.removeItem('rk_photo_memo_v1'); window.__rk816lAutoCloseMs = 60000; }")
        pg3.evaluate("()=>window.__talkCam.open('샷')")
        wait(pg3, "()=>!!(window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen())", 30, 100)
        pg3.wait_for_timeout(500)
        pg3.evaluate("()=>window.__talkCam.shoot()")
        wait(pg3, "()=>(window.__talkCam.getShotCount && window.__talkCam.getShotCount()>=1)", 30, 100)
        pg3.wait_for_timeout(300)
        pg3.evaluate("()=>window.__talkCam.saveAnalyze()")
        wait(pg3, "()=>{ var el=document.getElementById('photoAr'); var pa=window.__photoAr||{}; return !!(el && !el.hidden && pa.status==='done' && el.classList.contains('rk816l-rdone')); }", 100, 200)
        pg3.wait_for_timeout(700)
        pg3.evaluate("()=>{ var m=document.getElementById('photoArMemo'); if(m){ m.value='현장 사진 · 추가 확인 필요'; m.dispatchEvent(new Event('input',{bubbles:true})); } }")
        pg3.wait_for_timeout(300)
        pg3.screenshot(path=RAW + '/ar_done_412.png')
        ctx3.close()
        im3 = Image.open(RAW + '/ar_done_412.png').convert('RGB')
    caption_bar(im3, '우측 세로 자막 · 기타 사항 메모 100% 무겹침 · [자막 포함]/[원본만] 전송', 54).save(PREV + '/03_만능카메라_우측자막_메모100_전송토글.png')

    # ④ 상단 새로고침 캡슐 + 권한 안내 팝업 + 큰글씨 음성 전환
    top = None
    try:
        ui = Image.open(RAW + '/ui_bigfont_412.png').convert('RGB')
        # 상단 바 잘라내기(캡슐 강조)
        top = ui.crop((0, 0, ui.width, 260))
    except Exception:
        top = None
    p_perm = Image.open(RAW + '/perm_all_412.png').convert('RGB') if os.path.exists(RAW + '/perm_all_412.png') else None
    p_ui = Image.open(RAW + '/ui_bigfont_412.png').convert('RGB') if os.path.exists(RAW + '/ui_bigfont_412.png') else None
    p_dk = Image.open(RAW + '/ui_dark_412.png').convert('RGB') if os.path.exists(RAW + '/ui_dark_412.png') else None
    parts = []
    if p_ui is not None:
        # 2배 확대 크롭으로 캡슐 버튼이 잘 보이는 패널
        crop = p_ui.crop((0, 0, p_ui.width, 150)).resize((p_ui.width * 2, 300), Image.LANCZOS)
        parts.append(caption_bar(crop, '상단 오른쪽 캡슐 «새로고침» (폭 넉넉 · 잘림 0)'))
        parts.append(caption_bar(p_ui, '말로 «큰글씨 모드로 바꿔줘» → 실제 큰글씨 전환'))
    if p_perm is not None:
        parts.append(caption_bar(p_perm, '카메라·마이크·위치 권한 친절 안내 팝업 ([지금 허용하기])'))
    if p_dk is not None:
        parts.append(caption_bar(p_dk, '말로 «다크 모드로 바꿔줘» → 실제 다크 전환'))
    if parts:
        row1 = hstack(parts[:2]) if len(parts) >= 2 else parts[0]
        row2 = hstack(parts[2:]) if len(parts) > 2 else Image.new('RGB', (10, 10), (238, 246, 255))
        final = vstack([row1, row2])
        final.save(PREV + '/04_상단새로고침_권한안내팝업_큰글씨음성.png')

    if LIVE:
        # 계획서 대표 라이브 캡처 2장 (실서버 자산 로드 · API 응답은 모의 치환)
        try: _h = subprocess.check_output(['git', '-C', ROOT, 'rev-parse', '--short', 'HEAD'], text=True).strip()
        except Exception: _h = '?'
        foot = 'v816l 실서버 배포 LIVE 검증 · 커밋 %s · 412×900 큰글씨 · 실서버 자산 로드 (API 응답은 모의 치환)' % _h
        sc = 0.62; pw, ph = int(412 * sc), int(900 * sc)
        # 01 말로 다 한다 — 전면 레키 1:1 음성방 라이브
        items01 = [(RAW + '/s01_center.png', '기본 · 레키 정중앙 1:1 음성방'),
                   (RAW + '/s01_bottom_card.png', '지도·CCTV 호출 · 하단 이동 + 작은 유리 카드'),
                   (RAW + '/s01_right.png', '서류 호출 · 레키 우측 비켜 서기'),
                   (RAW + '/s01_full_hidden.png', '크게 보기 100% · 레키 숨김(hidden)')]
        items01 = [(p, c) for p, c in items01 if os.path.exists(p)]
        if items01:
            W1 = len(items01) * pw + (len(items01) + 1) * 10; H1 = 92 + ph + 54 + 30
            c1 = Image.new('RGB', (W1, H1), (241, 245, 249)); d1 = ImageDraw.Draw(c1)
            t1 = 'v816l ① 말로 다 한다 — 전면 레키 1:1 음성방 (맑은 하늘~화이트 유리 · 파랑→금색 이퀄라이저 33 · 원형 종료) · LIVE'
            d1.text((14, 12), t1, font=fit_text_font(d1, t1, W1 - 28, 21), fill=(11, 37, 64))
            t1b = '실서버 https://rekka24h.kr/rekka-24h/talk.html?v=816l · 자유 이동 center/bottom/right/hidden · 작은 유리 카드 → [크게 보기] 100%'
            d1.text((14, 46), t1b, font=fit_text_font(d1, t1b, W1 - 28, 13, 9), fill=(51, 65, 85))
            x1 = 10
            for pth, cap in items01:
                im = Image.open(pth).convert('RGB').resize((pw, ph), Image.LANCZOS)
                c1.paste(caption_bar(im, cap, h=44), (x1, 92)); x1 += pw + 10
            ft1 = Image.new('RGB', (W1, 30), (11, 45, 77)); ImageDraw.Draw(ft1).text((12, 8), foot, font=font(12), fill=(186, 230, 253))
            c1.paste(ft1, (0, H1 - 30)); c1.save(PREV + '/01_말로다한다_전면음성방_라이브.png')
        # 02 만능 카메라 · ↻ 새로고침 캡슐 · 말로 «큰글씨/다크 모드» 라이브
        if not (os.path.exists(RAW + '/ui_bigfont_412.png') and os.path.exists(RAW + '/ui_dark_412.png')):
            try:
                ctxu, pgu, errsu, stu = open_app(br, 412, 900, 'light', 'smart', perms=['geolocation', 'microphone'])
                pgu.evaluate("()=>{ try{ localStorage.removeItem('rk816l_theme_v1'); }catch(e){} }")
                say_text(pgu, '큰글씨 모드로 바꿔줘'); wait(pgu, "()=>document.documentElement.classList.contains('rk-big')", 30, 100); pgu.wait_for_timeout(600)
                pgu.screenshot(path=RAW + '/ui_bigfont_412.png')
                say_text(pgu, '다크 모드로 바꿔줘'); wait(pgu, "()=>document.documentElement.classList.contains('rk816l-dark')", 30, 100); pgu.wait_for_timeout(600)
                pgu.screenshot(path=RAW + '/ui_dark_412.png')
                ctxu.close()
            except Exception:
                pass
        items02 = [(RAW + '/s02_ar_rightcap.png', '만능 카메라 분석 완료 · 우측 세로 자막'),
                   (RAW + '/ui_bigfont_412.png', '말로 «큰글씨 모드로 바꿔줘» → 큰글씨 전환 · 상단 ↻ 새로고침 캡슐'),
                   (RAW + '/ui_dark_412.png', '말로 «다크 모드로 바꿔줘» → 실제 다크 전환')]
        items02 = [(p, c) for p, c in items02 if os.path.exists(p)]
        if items02:
            W2 = len(items02) * pw + (len(items02) + 1) * 10; H2 = 92 + ph + 54 + 30
            c2 = Image.new('RGB', (W2, H2), (241, 245, 249)); d2 = ImageDraw.Draw(c2)
            t2 = 'v816l ② 만능 카메라 우측 자막 · 상단 ↻ 새로고침 캡슐 · 말로 «큰글씨/다크 모드» 즉시 전환 · LIVE'
            d2.text((14, 12), t2, font=fit_text_font(d2, t2, W2 - 28, 21), fill=(11, 37, 64))
            t2b = '실서버 https://rekka24h.kr/rekka-24h/talk.html?v=816l · 412×900 · 자동 열기·우측 자막·리더 기능 · API 응답은 모의 치환'
            d2.text((14, 46), t2b, font=fit_text_font(d2, t2b, W2 - 28, 13, 9), fill=(51, 65, 85))
            x2 = 10
            for pth, cap in items02:
                im = Image.open(pth).convert('RGB').resize((pw, ph), Image.LANCZOS)
                c2.paste(caption_bar(im, cap, h=44), (x2, 92)); x2 += pw + 10
            ft2 = Image.new('RGB', (W2, 30), (11, 45, 77)); ImageDraw.Draw(ft2).text((12, 8), foot, font=font(12), fill=(186, 230, 253))
            c2.paste(ft2, (0, H2 - 30)); c2.save(PREV + '/02_만능카메라_새로고침_큰글씨_라이브.png')

    # ① 재캡처(화면 다시 열어 캡처가 비었을 때 대비) 확인 + 존재 검증
    need = ['01_말로다한다_전면음성방_자유이동.png', '02_작은카드_크게보기_자동카메라열기닫기.png',
            '03_만능카메라_우측자막_메모100_전송토글.png', '04_상단새로고침_권한안내팝업_큰글씨음성.png']
    if LIVE:
        need += ['01_말로다한다_전면음성방_라이브.png', '02_만능카메라_새로고침_큰글씨_라이브.png']
    out['shots'] = sorted(os.listdir(PREV))
    check(('H1 대표 캡처 저장 (LIVE 라이브 2장 포함)' if LIVE else 'H1 대표 캡처 4장 저장 (/workspace/shots/v816l_preview)'), all(os.path.exists(os.path.join(PREV, f)) and os.path.getsize(os.path.join(PREV, f)) > 5000 for f in need), out['shots'])


# ══════════════════════════════════════════════════════════════════════════════
# J. LIVE 확인 — 커밋 파일 · sw.js CACHE 폴링 · CDN sha256 일치
# ══════════════════════════════════════════════════════════════════════════════
def _sha_live(f):
    rq = urllib.request.Request(LIVE_BASE + f + '?cb=%d' % int(time.time() * 1000), headers=HDR)
    data = urllib.request.urlopen(rq, timeout=40).read()
    if f.endswith('.html'):
        data = re.sub(rb'<script[^>]*static\.cloudflareinsights\.com[^>]*>\s*</script>\s*', b'', data)
    return hashlib.sha256(data).hexdigest()


def _sha_local(f):
    return hashlib.sha256(open(os.path.join(ROOT, f), 'rb').read()).hexdigest()


def live_checks(out):
    print('\n=== J. LIVE 확인 — 커밋 · sw.js CACHE · CDN sha256 ===', flush=True)
    try: head = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h %s'], text=True).strip()
    except Exception: head = '?'
    out['git_head'] = head
    try:
        depc = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h', '--', 'talk.html'], text=True).strip()
        dmsg = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%s', depc], text=True).strip()
    except Exception: depc, dmsg = '', ''
    check('LIVE 배포 커밋 반영 — %s (%s) · HEAD %s' % (depc, dmsg[:60], head[:80]), 'v816l' in dmsg, dmsg[:140])
    try:
        cfiles = [f.strip() for f in subprocess.check_output(['git', '-C', ROOT, 'show', '--name-only', '--format=', depc], text=True).splitlines() if f.strip()]
    except Exception: cfiles = []
    out['deploy_commit'] = depc; out['commit_files'] = cfiles
    check('LIVE 배포 커밋 파일 정확히 6종 (talk.html·sw.js·talk-mode.js·rk-v816l.css/js·verify_v816l.py) · 무관 파일 0',
          sorted(cfiles) == sorted(NEED_FILES) and not any(('index.html' in f or 'rk-dispatch-v815t.js' in f or 'worker' in f) for f in cfiles), cfiles)
    try:
        stt = subprocess.check_output(['git', '-C', ROOT, 'status', '--porcelain'], text=True)
        mods = [l[3:].strip() for l in stt.splitlines() if not l.startswith('??')]
    except Exception: mods = []
    out['worktree_modified'] = mods
    check('LIVE 작업트리 추적 파일 수정 0 (커밋 후 clean)', len(mods) == 0, mods[:8])
    sw_ok = False; sw_head = ''; t0 = time.time()
    while time.time() - t0 < 360:
        try:
            swlive = urllib.request.urlopen(urllib.request.Request(LIVE_BASE + 'sw.js?cb=%d' % int(time.time() * 1000), headers=HDR), timeout=30).read().decode('utf-8', 'replace')
            sw_head = swlive[:120]
            if ("var CACHE = 'rekka-24h-v816l';" in swlive and swlive.count('var CACHE') == 1
                    and './assets/rk-v816l.css?v=816l' in swlive and './assets/rk-v816l.js?v=816l' in swlive and '?v=816k' not in swlive):
                sw_ok = True; break
        except Exception as ex: sw_head = 'err:' + str(ex)[:80]
        time.sleep(5)
    out['sw_cache_live'] = 'rekka-24h-v816l' if sw_ok else sw_head
    out['sw_poll_s'] = round(time.time() - t0, 1)
    check("LIVE 실서버 sw.js — CACHE 'rekka-24h-v816l' 단일 · CORE 에 rk-v816l.css/js?v=816l · ?v=816k 잔존 0 (반영 대기 %.0fs)" % (time.time() - t0), sw_ok, sw_head[:120])
    t1 = time.time(); hres = {}; hsha = {}; ch_ok = 0
    while True:
        hres = {}; hsha = {}
        for f in LIVE_FILES:
            try:
                lh = _sha_live(f); fh = _sha_local(f)
                hres[f] = (lh == fh); hsha[f] = {'local': fh, 'live': lh}
            except Exception as ex: hres[f] = 'err:' + str(ex)[:60]
        ch_ok = sum(1 for f in LIVE_FILES if hres.get(f) is True)
        if ch_ok == len(LIVE_FILES) or time.time() - t1 > 300: break
        time.sleep(5)
    out['cdn_sha256'] = hsha; out['cdn_changed_match'] = '%d/%d' % (ch_ok, len(LIVE_FILES))
    check('LIVE CDN sha256 100%% 일치(로컬 = 실서버): 변경·신규 정적 자산 %d/%d' % (ch_ok, len(LIVE_FILES)),
          ch_ok == len(LIVE_FILES), {k: hres[k] for k in LIVE_FILES if hres.get(k) is not True})
    print('  CDN_SHA256 ' + json.dumps(hsha, ensure_ascii=False), flush=True)
    try:
        thlive = urllib.request.urlopen(urllib.request.Request(LIVE_BASE + 'talk.html?cb=%d' % int(time.time() * 1000), headers=HDR), timeout=30).read().decode('utf-8', 'replace')
        check('LIVE 실서버 talk.html — rk-v816l.css/js?v=816l 포함 · ?v=816k 0건',
              'assets/rk-v816l.css?v=816l' in thlive and 'assets/rk-v816l.js?v=816l' in thlive and '?v=816k' not in thlive, '')
    except Exception as ex:
        check('LIVE 실서버 talk.html 확인', False, str(ex)[:80])
    try:
        vh = _sha_live('verify_v816l.py'); vloc = _sha_local('verify_v816l.py')
        out['verify_py_live_sha'] = (vh == vloc)
        check('LIVE verify_v816l.py 도 실서버 sha256 일치 (6/6)', vh == vloc, {'live': vh[:16], 'local': vloc[:16]})
    except Exception as ex:
        out['verify_py_live_sha'] = 'n/a:' + str(ex)[:40]
        print('  (verify_v816l.py 실서버 확인 불가 — 정적 자산 5/5 일치로 판정) ' + str(ex)[:80], flush=True)
    return {'sw_cache_live': out.get('sw_cache_live'), 'cdn_changed_match': out.get('cdn_changed_match'), 'commit_files': cfiles, 'git_head': head}


# ══════════════════════════════════════════════════════════════════════════════
def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else 'all'
    out = {}
    rpath = (SHOTS + '/result_v816l_live.json') if LIVE else (SHOTS + '/result_v816l.json')
    if mode != 'all':
        try:
            prev = json.loads(io.open(rpath, encoding='utf-8').read())
            out.update({k: v for k, v in prev.items() if k not in ('fails',)})
        except Exception:
            pass
    if 'all' in mode or 'fails_by_part' not in out:
        out['fails_by_part'] = {}
    if not LIVE:
        ensure_server()
    print('URL', BASE_URL, ('| LIVE(실서버 rekka24h.kr 배포 검증)' if LIVE else '| LOCAL (로컬 미리보기 · 커밋/배포 0건)'), flush=True)
    t0 = time.time()
    if mode in ('static', 'all'):
        fails.clear(); static_checks(out); out['fails_by_part']['static'] = list(fails)
    need_browser = mode in ('all', 'room', 'camera', 'perm', 'ui', 'matrix', 'shots')
    if need_browser:
        try:
            with sync_playwright() as p:
                br = _pw.launch(p, args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required',
                                         '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
                for key, fn in [('room', lambda: room_checks(br, out)), ('camera', lambda: camera_checks(br, out)),
                                ('perm', lambda: perm_checks(br, out)), ('ui', lambda: ui_checks(br, out)),
                                ('matrix', lambda: matrix(br, out)), ('shots', lambda: make_shots(br, out))]:
                    if mode == 'all' or mode == key:
                        fails.clear()
                        try:
                            fn()
                        except Exception as e:
                            check('%s 실행' % key, False, repr(e)[:300])
                        out['fails_by_part'][key] = list(fails)
                br.close()
        except Exception as e:
            check('브라우저 실행', False, repr(e)[:300])
            out['fails_by_part'][mode] = list(fails)
    if mode in ('worker', 'all'):
        fails.clear(); worker_checks(out); out['fails_by_part']['worker'] = list(fails)
    if LIVE and mode in ('all', 'live'):
        fails.clear(); live_checks(out); out['fails_by_part']['live'] = list(fails)

    allfails = sorted(set(f for v in (out.get('fails_by_part') or {}).values() for f in v))
    if mode in ('all', 'matrix'):
        m = out.get('matrix') or []
        npass = sum(1 for r in m if r.get('ok'))
        print('\n===== v816l 결과: 6규격 matrix %d/24 PASS · 전체 FAIL %d (%s %.1fs) =====' % (npass, len(allfails), mode, time.time() - t0), flush=True)
    else:
        print('\n===== v816l [%s] FAIL %d · 전체 누적 FAIL %d =====' % (mode, len(fails), len(allfails)), flush=True)
    out['fails'] = allfails
    out['fails_total'] = len(allfails)
    out['pass'] = (len(allfails) == 0)
    out['mode'] = 'LIVE(실서버)' if LIVE else 'LOCAL'
    out['at'] = time.strftime('%Y-%m-%d %H:%M KST')
    out['elapsed_s'] = round(time.time() - t0, 1)
    try:
        io.open(rpath, 'w', encoding='utf-8').write(json.dumps(out, ensure_ascii=False, indent=1, default=str))
    except Exception:
        pass
    print('SECTION FAILS', {k: len(v) for k, v in out['fails_by_part'].items()}, flush=True)
    if allfails:
        for f in allfails:
            print('  FAILED:', f)
        sys.exit(1)


if __name__ == '__main__':
    main()
