# -*- coding: utf-8 -*-
"""v816n 검증 — 34차 미리보기(로컬 전용 · 커밋·푸시·배포 0건)
  ① 오프닝 인트로(rk-v816n.css/js): 밝은 고급 유리 + «김나는 모드» + 3D 레키 + 공식 로고(logo-circle.webp)
     · 첫 방문 3000ms · 재방문 1500ms(localStorage rk_intro_seen_v1) · 진행 게이지 바 · [건너뛰기 ›]
     · 화면 아무 곳이나 톡 / [건너뛰기 ›] / Esc → 즉시 부드럽게 페이드아웃 → 홈(지연 0초)
     · 인트로 동안 홈(talk.html) 백그라운드 로딩(카드 21장 이미 준비) · 중복 2중 인트로 0
  ② 타이밍 실측: 첫 방문 ~3000ms / 재방문 ~1500ms / 톡·건너뛰기 즉시 종료 · 클릭 관통 0
  ③ 6규격(폰 4 + 1280×720 + 1920×1080) × 큰글씨/스마트 × 라이트/다크 = 24/24 PASS · FAIL 0
  ④ 인트로 종료 후 v816m 홈(21장)·사용설명서(21+2·열기/닫기·말로 제어) 정상 회귀
  ⑤ 대표 산출물: 01_오프닝_인트로_412x900.png · 02_오프닝_인트로_1280x720.png · 03_오프닝_인트로_미리보기.mp4
  사용: python3 verify_v816n.py [static|timing|skip|regress|matrix|shots|all]
         LIVE=1 python3 verify_v816n.py [static|timing|skip|regress|matrix|shots|live|all]
         (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=816n + CDN sha256 + sw.js CACHE 폴링)
  산출물: /workspace/shots/v816n_preview/ · /workspace/shots/v816n/result_v816n.json
          LIVE /workspace/shots/v816n_live/ (대표 라이브 캡처 2장 + result_v816n_live.json)
"""
import os, sys, io, json, time, threading, functools, re, subprocess, glob, shutil, urllib.request, hashlib
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = HERE
sys.path.insert(0, ROOT)
from playwright.sync_api import sync_playwright
from PIL import Image, ImageStat
import verify_v807i as base, verify_v815g as V, verify_v815l as VL, _pw

PORT = 8996
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
LIVE_SHOTS = '/workspace/shots/v816n_live'
PREV_LOCAL = '/workspace/shots/v816n_preview'
SHOTS = LIVE_SHOTS if LIVE else '/workspace/shots/v816n'
PREV = LIVE_SHOTS if LIVE else PREV_LOCAL
RAW = SHOTS + '/_raw'
for d in (SHOTS, PREV, RAW):
    os.makedirs(d, exist_ok=True)
VPS = [(360, 800), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
BASE_URL = (LIVE_BASE + 'talk.html?v=816n&dev=4984') if LIVE else ('http://127.0.0.1:%d/talk.html?v=816n&dev=4984' % PORT)
KEY = 'rk_intro_seen_v1'
HEAD_BEFORE = 'c498366'
FIRST_MS, REVISIT_MS = 3000, 1500
HDR = {'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'}


def deploy_files():
    """이번 34차 v816n 배포 파일 목록 (저장소 상대경로)."""
    return sorted(['talk.html', 'sw.js', 'assets/rk-v816n.css', 'assets/rk-v816n.js', 'verify_v816n.py'])


def http_get(url):
    try:
        rq = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        r = urllib.request.urlopen(rq, timeout=25)
        data = r.read()
        return r.status, len(data), data
    except Exception as e:
        return 0, 0, b''

SLOGAN1 = '미래를 보다, 현실을 산다.'
SLOGAN2 = '편리함을 내 손에.'
BRAND = '렉카연대 24시'
CALL_A, CALL_B = '전국 24시간', '1599-4984'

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


# 종료 순간의 홈 준비 상태 스냅샷 + 인트로 클릭 관통 카운터 (모든 문서에 선주입)
INIT_EXTRA = r"""
(function(){
  try{
    window.__rk816nDone = null; window.__rk816nLeak = 0;
    document.addEventListener('rk816n:done', function(e){
      try{
        var el = document.getElementById('rk816nIntro');
        var top = document.elementFromPoint(Math.floor(innerWidth/2), Math.floor(innerHeight/2));
        window.__rk816nDone = {
          detail: e && e.detail ? {mode:e.detail.mode, reason:e.detail.reason, elapsed:e.detail.elapsed, duration:e.detail.duration} : null,
          cards: document.querySelectorAll('#pfDeck .tr-pf-card').length,
          talkReady: !!(window.__talk && window.__talk.openView),
          top: top ? ((top.closest && top.closest('#rk816nIntro')) ? 'intro' : 'home') : 'none',
          hidden: el ? el.classList.contains('is-done') : true
        };
      }catch(err){ window.__rk816nDone = {err:String(err)}; }
    }, false);
    document.addEventListener('click', function(e){
      var el = document.getElementById('rk816nIntro');
      if (el && !el.classList.contains('is-done') && !(e.target && e.target.closest && e.target.closest('#rk816nIntro'))) {
        window.__rk816nLeak = (window.__rk816nLeak||0) + 1;
      }
    }, true);
  }catch(e0){}
})();
"""


def mk_ctx(br, w=412, h=900, scheme='light', mode='big', seen=False, perms=None):
    mobile = (w < 900)
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                         permissions=(perms if perms is not None else ['geolocation', 'microphone']),
                         geolocation={'latitude': 37.3345, 'longitude': 126.8636}, timezone_id='Asia/Seoul', color_scheme=scheme,
                         locale='ko-KR',
                         user_agent=('Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36'
                                     if mobile else 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'))
    st = {}
    hnd = VL.make_h(st)
    for pat in V.PATTERNS:
        ctx.route(pat, hnd)
    ctx.add_init_script(base.INIT_JS)
    ctx.add_init_script(INIT_EXTRA)
    if mode in ('big', 'smart'):
        ctx.add_init_script("try{localStorage.setItem('rk_ui_mode_v1','%s');}catch(e){}" % mode)
    if seen:
        ctx.add_init_script("try{localStorage.setItem('%s','1');}catch(e){}" % KEY)
    ctx.add_init_script("try{localStorage.removeItem('rk_admin_key_v1');}catch(e){}")
    return ctx, st


def goto_app(pg, extra=''):
    t0 = time.time()
    pg.goto(BASE_URL + '&t=%d%s' % (int(time.time() * 1000), extra), wait_until='domcontentloaded', timeout=(90000 if LIVE else 60000))
    return t0


def wait_state(pg, want, tries=120, step=50):
    for _ in range(tries):
        try:
            s = pg.evaluate("()=>window.__rk816n?window.__rk816n.state():null")
            if s and s.get('state') == want:
                return s
        except Exception:
            pass
        pg.wait_for_timeout(step)
    return None


def wait_elapsed(pg, ms, tries=80, step=30):
    for _ in range(tries):
        try:
            s = pg.evaluate("()=>window.__rk816n?window.__rk816n.state():null")
            if s and s.get('state') == 'in' and s.get('elapsed', 0) >= ms:
                return s
        except Exception:
            pass
        pg.wait_for_timeout(step)
    return None


# ══════════════════════════════════════════════════════════════════════════════
# A. static — 파일 · 연결 · sw.js v816n · 기존 v816m 유지 · 커밋 0건
# ══════════════════════════════════════════════════════════════════════════════
def static_checks(out):
    print('\n=== A. 정적 — rk-v816n.css/js · talk.html 연결 · sw.js v816n · 중복 인트로 0 · 커밋 0건 ===', flush=True)
    need = ['assets/rk-v816n.css', 'assets/rk-v816n.js', 'talk.html', 'sw.js', 'verify_v816n.py',
            'guide/assets/rekki-mascot.webp', 'guide/assets/logo-circle.webp',
            'assets/rk-v816m.css', 'assets/rk-v816m.js',
            'assets/fonts/rk-pretendard-500.woff2', 'assets/fonts/rk-pretendard-600.woff2',
            'assets/fonts/rk-pretendard-700.woff2', 'assets/fonts/rk-pretendard-900.woff2']
    miss = [f for f in need if not os.path.exists(os.path.join(ROOT, f))]
    check('A1 필수 파일 존재 — rk-v816n.css/js · verify_v816n.py · 레키/로고 · v816m·Pretendard 유지', not miss, miss[:5])

    th = rd('talk.html')
    check('A2 talk.html — rk-v816n.css?v=816n · rk-v816n.js?v=816n 연결', 'assets/rk-v816n.css?v=816n' in th and 'assets/rk-v816n.js?v=816n' in th)
    check('A3 talk.html — 인트로 마크업: #rk816nIntro 1개 · 3D 레키(rekki-mascot.webp) · 공식 로고(logo-circle.webp) · [건너뛰기 ›]',
          th.count('id="rk816nIntro"') == 1 and 'guide/assets/rekki-mascot.webp' in th and 'guide/assets/logo-circle.webp' in th
          and 'rk816nSkip' in th and '건너뛰기' in th, {'intro': th.count('id="rk816nIntro"')})
    check('A4 talk.html — 슬로건 문구 그대로: «%s» / «%s» · «%s» · «%s · %s»' % (SLOGAN1, SLOGAN2, BRAND, CALL_A, CALL_B),
          SLOGAN1 in th and SLOGAN2 in th and '<b>' + BRAND + '</b>' in th and CALL_A in th and CALL_B in th)
    check('A5 기존 인트로 0(중복 2중 인트로 금지) — talk.html 에 id="rk-intro"·class="rk-intro" 없음 · v815d 제거 유지',
          'id="rk-intro"' not in th and 'class="rk-intro"' not in th and '.rk-intro' not in rd('assets/rk-v816n.js'))
    check('A6 talk.html — 첫 방문/재방문 선판정 인라인 스크립트(rk_intro_seen_v1 → rk816n-first/revisit)',
          "localStorage.getItem('rk_intro_seen_v1')==='1'?'rk816n-revisit':'rk816n-first'" in th)
    n_css = th.count('rel="stylesheet" href="assets/rk-v816')
    n_js = th.count('<script src="assets/rk-v816')
    check('A7 v816a~v816n CSS 14종 · JS 14종 모두 연결 유지 (v816m 무수정)', n_css == 14 and n_js == 14 and 'assets/rk-v816m.css?v=816m' in th
          and 'assets/rk-v816m.js?v=816m' in th, {'css': n_css, 'js': n_js})

    css = rd('assets/rk-v816n.css')
    js = rd('assets/rk-v816n.js')
    check('A8 rk-v816n.css — 유리 톤(#rk816nIntro) · 김나는 모드(rk816nSteam 5줄기) · 등장 모션(rk816nMascotPop) · 진행 바(.ri-bar) · 다크 · 큰글씨',
          all(x in css for x in ('#rk816nIntro', 'rk816nSteam', 'ri-steam', 'rk816nMascotPop', '.ri-bar', 'prefers-color-scheme: dark',
                                 'html.rk-big', '@font-face', 'RK Pretendard', 'rk816n-revisit')))
    check('A9 rk-v816n.js — 첫 방문 %dms · 재방문 %dms · 키 %s · 톡(pointerdown) · [건너뛰기] · rk816n:done' % (FIRST_MS, REVISIT_MS, KEY),
          all(x in js for x in ("KEY = '%s'" % KEY, 'FIRST_MS = 3000', 'REVISIT_MS = 1500', "'pointerdown'", '.ri-skip', "'rk816n:done'", 'rk_intro_seen_v1')))
    check('A10 rk-v816n.js — 중복 #rk816nIntro 제거 가드 + ?intro=0 즉시 통과(저장값 불변)',
          "querySelectorAll('#rk816nIntro')" in js and "qParam('intro') === '0'" in js)

    sw = rd('sw.js')
    check("A11 sw.js — CACHE 'rekka-24h-v816n' 단일 · CORE 에 rk-v816n.css/js · 레키/로고 등록 · v816m 항목 유지",
          sw.count("var CACHE = 'rekka-24h-v816n'") == 1 and sw.count('var CACHE =') == 1 and "rekka-24h-v816m'" not in sw
          and './assets/rk-v816n.css?v=816n' in sw and './assets/rk-v816n.js?v=816n' in sw
          and './guide/assets/rekki-mascot.webp' in sw and './guide/assets/logo-circle.webp' in sw
          and './assets/rk-v816m.css?v=816m' in sw and './assets/rk-v816m.js?v=816m' in sw)

    try:
        head = subprocess.check_output(['git', '-C', ROOT, 'rev-parse', '--short', 'HEAD'], text=True).strip()
        stt = subprocess.check_output(['git', '-C', ROOT, 'status', '--porcelain'], text=True)
        mods = sorted(l[3:].strip() for l in stt.splitlines() if l and not l.startswith('??'))
    except Exception as ex:
        head, mods = '', ['err:' + str(ex)[:60]]
    out['git_head'] = head
    out['worktree_modified'] = mods
    if LIVE:
        try:
            depc = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h', '--', 'talk.html'], text=True).strip()
            dmsg = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%s', depc], text=True).strip()
            cf = [f.strip() for f in subprocess.check_output(['git', '-C', ROOT, 'show', '--name-only', '--format=', depc], text=True).splitlines() if f.strip()]
            exp = deploy_files()
            out['deploy_commit'] = depc; out['commit_files'] = cf
            check('A12 LIVE 배포 커밋 반영 — %s (%s) · 커밋 파일 = 기대 %d종' % (depc, dmsg[:60], len(exp)),
                  ('v816n' in dmsg) and (depc != HEAD_BEFORE) and sorted(cf) == exp,
                  {'msg': dmsg[:140], 'cf': len(cf), 'exp': len(exp), 'missing': [f for f in exp if f not in cf][:5], 'extra': [f for f in cf if f not in exp][:5]})
            check('A13 LIVE 커밋 — talk.html·sw.js·rk-v816n.css/js·verify_v816n.py 만 포함 · worker.js/index.html 등 무관 파일 0 · 작업트리 추적 수정 0',
                  sorted(cf) == exp and len(mods) == 0 and not any(('worker' in f or f == 'index.html' or 'rk-v816m' in f or 'rk-v816l' in f) for f in cf), {'mods': mods[:6]})
        except Exception as e:
            check('A12 LIVE 배포 커밋 확인', False, str(e)[:140])
    else:
        check('A12 커밋·푸시·배포 0건 — HEAD %s 유지(c498366) · 추적 수정은 talk.html·sw.js 만' % HEAD_BEFORE,
              head == HEAD_BEFORE and mods == ['sw.js', 'talk.html'], {'head': head, 'mods': mods})


# ══════════════════════════════════════════════════════════════════════════════
# B. timing — 첫 방문 3000ms · 재방문 1500ms · 백그라운드 로딩(지연 0초) · 저장 흐름
# ══════════════════════════════════════════════════════════════════════════════
EARLY_JS = r"""()=>({
  st: window.__rk816n ? window.__rk816n.state() : null,
  nIntro: document.querySelectorAll('#rk816nIntro').length,
  oldIntro: !!document.querySelector('#rk-intro, .rk-intro'),
  htmlCls: document.documentElement.className,
  key: (function(){try{return localStorage.getItem('rk_intro_seen_v1')}catch(e){return 'ERR'}})(),
  cards: document.querySelectorAll('#pfDeck .tr-pf-card').length,
  talkReady: !!(window.__talk && window.__talk.openView),
  viewportCover: (function(){ var e=document.getElementById('rk816nIntro'); if(!e) return false; var b=e.getBoundingClientRect(); return b.left<=0 && b.top<=0 && b.right>=innerWidth && b.bottom>=innerHeight && getComputedStyle(e).position==='fixed'; })(),
  topIntro: (function(){ var t=document.elementFromPoint(Math.floor(innerWidth/2), Math.floor(innerHeight/2)); return !!(t && t.closest && t.closest('#rk816nIntro')); })(),
  z: (function(){ var e=document.getElementById('rk816nIntro'); return e?parseInt(getComputedStyle(e).zIndex||'0',10):0; })(),
  durLabel: (document.getElementById('rk816nDur')||{}).textContent||'',
  text: (document.getElementById('rk816nIntro')||{}).innerText||'',
  rkImg: (function(){ var i=document.querySelector('#rk816nIntro .ri-rk'); return i?{nw:i.naturalWidth, nh:i.naturalHeight}:null; })(),
  logoImg: (function(){ var i=document.querySelector('#rk816nIntro .ri-logo img'); return i?{nw:i.naturalWidth, nh:i.naturalHeight}:null; })(),
  steam: document.querySelectorAll('#rk816nIntro .ri-steam').length,
  bar: (document.getElementById('rk816nBar')||{style:{}}).style.transform || ''
})"""


def timing_checks(br, out):
    print('\n=== B. 타이밍 — 첫 방문 3000ms · 재방문 1500ms · 저장 흐름 · 백그라운드 로딩(지연 0초) ===', flush=True)
    # ── B1 첫 방문 (새 컨텍스트 = localStorage 비어 있음)
    ctx, st = mk_ctx(br, 412, 900, 'light', 'big', seen=False)
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    try:
        goto_app(pg)
        e1 = pg.evaluate(EARLY_JS)
        out['first_early'] = {'state': (e1.get('st') or {}).get('state'), 'mode': (e1.get('st') or {}).get('mode'), 'dur': (e1.get('st') or {}).get('duration'), 'key': e1.get('key')}
        check('B1 첫 방문 시작 — state=in · mode=first · duration=3000 · 라벨 «3.0초» · 저장키 생김',
              (e1.get('st') or {}).get('state') == 'in' and (e1.get('st') or {}).get('mode') == 'first'
              and (e1.get('st') or {}).get('duration') == FIRST_MS and e1.get('durLabel') == '3.0초' and e1.get('key') == '1'
              and 'rk816n-first' in (e1.get('htmlCls') or ''), out['first_early'])
        check('B2 첫 프레임부터 인트로가 홈을 덮음 — fixed 전체 화면 · z-index≥2147483000 · 화면 중앙 최상단 = 인트로(홈 선노출 0)',
              e1.get('viewportCover') and e1.get('z', 0) >= 2147483000 and e1.get('topIntro'))
        check('B3 중복 인트로 0 — #rk816nIntro 1개 · 옛 #rk-intro/.rk-intro 없음',
              e1.get('nIntro') == 1 and not e1.get('oldIntro'), {'n': e1.get('nIntro')})
        # 900ms 시점: 진행 바 · 홈 백그라운드 로딩 확인
        s9 = wait_elapsed(pg, 900)
        e2 = pg.evaluate(EARLY_JS)
        pg.wait_for_timeout(120)
        e2b = pg.evaluate(EARLY_JS)
        out['first_mid'] = {'elapsed': (s9 or {}).get('elapsed'), 'progress': round((s9 or {}).get('progress', 0), 3),
                            'cards': e2.get('cards'), 'talkReady': e2.get('talkReady'), 'bar': e2b.get('bar'), 'rkImg': e2.get('rkImg')}
        check('B4 진행 게이지 바 실시간 진행 — 900ms 시점 progress 0.2~0.45 · bar scaleX>0',
              s9 and 0.20 <= (s9.get('progress') or 0) <= 0.45 and (e2b.get('bar') or '').startswith('scaleX(') and e2b.get('bar') != 'scaleX(0.0000)',
              out['first_mid'])
        check('B5 백그라운드 동시 로딩 — 인트로가 도는 동안 홈 카드 21장·__talk 이미 준비(지연 0초)',
              e2.get('cards') == 21 and e2.get('talkReady') is True, {'cards': e2.get('cards'), 'ready': e2.get('talkReady')})
        check('B6 인트로 자산 로드 — 3D 레키 640×640 · 공식 로고 240×240 · 김 5줄기',
              (e2.get('rkImg') or {}).get('nw') == 640 and (e2.get('logoImg') or {}).get('nw') == 240 and e2.get('steam') == 5,
              {'rk': e2.get('rkImg'), 'logo': e2.get('logoImg'), 'steam': e2.get('steam')})
        # 종료 대기
        s_done = wait_state(pg, 'done', 120, 50)
        res = pg.evaluate("()=>window.__rk816n.result()")
        done = pg.evaluate("()=>window.__rk816nDone")
        out['first_result'] = {k: res[k] for k in ('mode', 'duration', 'reason', 'elapsed', 'first')}
        out['first_done_snap'] = done
        check('B7 첫 방문 자동 종료 — elapsed %dms (2900~3250ms) · reason=auto · mode=first · duration=3000' % res.get('elapsed', 0),
              s_done is not None and res.get('mode') == 'first' and res.get('duration') == FIRST_MS and res.get('reason') == 'auto'
              and 2900 <= res.get('elapsed', 0) <= 3250, out['first_result'])
        fade = res.get('doneWall', 0) - res.get('endedWall', 0)
        check('B8 페이드아웃 ~320ms 후 완전 종료 — state=done · hidden · display none · %dms' % fade,
              280 <= fade <= 460 and res.get('state') == 'done' and (done or {}).get('hidden') is True)
        check('B9 종료 순간 홈 즉시 사용 가능(지연 0초) — rk816n:done 스냅샷: 카드 %s장 · __talk %s · 최상단 %s'
              % ((done or {}).get('cards'), (done or {}).get('talkReady'), (done or {}).get('top')),
              (done or {}).get('cards') == 21 and (done or {}).get('talkReady') is True and (done or {}).get('top') == 'home')
        after = pg.evaluate("()=>({top: (function(){ var t=document.elementFromPoint(Math.floor(innerWidth/2), Math.floor(innerHeight/2)); return t && t.closest && t.closest('#rk816nIntro') ? 'intro' : 'home'; })(), hidden: document.getElementById('rk816nIntro').hasAttribute('hidden'), cls: document.getElementById('rk816nIntro').className, ox: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)-innerWidth})")
        check('B10 종료 후 — 인트로 숨김(is-done·hidden) · 중앙 최상단=홈 · 가로 넘침 0', after.get('top') == 'home' and after.get('hidden') and 'is-done' in after.get('cls', '') and after.get('ox', 0) <= 0, after)
        check('B11 첫 방문 페이지 오류 0', len(errs) == 0, errs[:2])

        # ── B12 같은 컨텍스트 새로고침 → 재방문 1500ms
        pg.reload(wait_until='domcontentloaded', timeout=60000)
        rv0 = pg.evaluate(EARLY_JS)
        out['revisit_early'] = {'state': (rv0.get('st') or {}).get('state'), 'mode': (rv0.get('st') or {}).get('mode'), 'duration': (rv0.get('st') or {}).get('duration'), 'label': rv0.get('durLabel')}
        check('B12 새로고침(재방문) — mode=revisit · duration=1500 · 라벨 «1.5초» · 키 유지',
              (rv0.get('st') or {}).get('mode') == 'revisit' and (rv0.get('st') or {}).get('duration') == REVISIT_MS
              and rv0.get('durLabel') == '1.5초' and rv0.get('key') == '1' and 'rk816n-revisit' in (rv0.get('htmlCls') or ''),
              out['revisit_early'])
        check('B13 재방문 — «다시 보기» 버튼 없음(자연스럽게 1.5초)', '다시 보기' not in (rv0.get('text') or ''))
        s_done2 = wait_state(pg, 'done', 120, 50)
        res2 = pg.evaluate("()=>window.__rk816n.result()")
        done2 = pg.evaluate("()=>window.__rk816nDone")
        out['revisit_result'] = {k: res2[k] for k in ('mode', 'duration', 'reason', 'elapsed')}
        check('B14 재방문 자동 종료 — elapsed %dms (1400~1750ms) · reason=auto · mode=revisit' % res2.get('elapsed', 0),
              s_done2 is not None and res2.get('mode') == 'revisit' and res2.get('duration') == REVISIT_MS and res2.get('reason') == 'auto'
              and 1400 <= res2.get('elapsed', 0) <= 1750, out['revisit_result'])
        check('B15 재방문 종료 순간에도 홈 카드 21장 즉시 준비(지연 0초)', (done2 or {}).get('cards') == 21 and (done2 or {}).get('top') == 'home', done2)
        check('B16 재방문 페이지 오류 0', len(errs) == 0, errs[:2])
    finally:
        ctx.close()

    # ── B17 새 컨텍스트 재방문(저장값 미리 '1') — 1500ms 실측 + 저장값 변화 없음
    ctx, st = mk_ctx(br, 1280, 720, 'light', 'big', seen=True)
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    try:
        goto_app(pg)
        r1 = pg.evaluate(EARLY_JS)
        s_done3 = wait_state(pg, 'done', 120, 50)
        res3 = pg.evaluate("()=>window.__rk816n.result()")
        done3 = pg.evaluate("()=>window.__rk816nDone")
        out['revisit_ctx_result'] = {k: res3[k] for k in ('mode', 'duration', 'reason', 'elapsed')}
        check('B17 재방문 컨텍스트(1280×720) — 1회차부터 revisit 1500ms · elapsed %dms (1400~1750ms)' % res3.get('elapsed', 0),
              (r1.get('st') or {}).get('mode') == 'revisit' and s_done3 is not None and res3.get('mode') == 'revisit'
              and 1400 <= res3.get('elapsed', 0) <= 1750 and res3.get('reason') == 'auto', out['revisit_ctx_result'])
        check('B18 재방문 종료 — 홈 카드 21장 · 최상단=홈 · 오류 0',
              (done3 or {}).get('cards') == 21 and (done3 or {}).get('top') == 'home' and len(errs) == 0, {'done': done3, 'errs': errs[:1]})
    finally:
        ctx.close()

    # ── B19 ?intro=0 즉시 통과(검증·딥링크용) — 저장값 건드리지 않음
    ctx, st = mk_ctx(br, 412, 900, 'light', 'big', seen=False)
    pg = ctx.new_page()
    try:
        goto_app(pg, '&intro=0')
        pg.wait_for_timeout(150)
        b = pg.evaluate("()=>({st: window.__rk816n.state().state, hidden: document.getElementById('rk816nIntro').hasAttribute('hidden'), cls: document.getElementById('rk816nIntro').className, key: (function(){try{return localStorage.getItem('rk_intro_seen_v1')}catch(e){return 'ERR'}})()})")
        out['bypass'] = b
        check('B19 ?intro=0 — 즉시 통과(done·is-done·hidden) · 저장값 안 생김', b.get('st') == 'done' and b.get('hidden') and 'is-done' in b.get('cls', '') and b.get('key') is None, b)
    finally:
        ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
# C. skip — 어디든 톡 · [건너뛰기 ›] · Esc 즉시 종료 · 클릭 관통 0
# ══════════════════════════════════════════════════════════════════════════════
def skip_checks(br, out):
    print('\n=== C. 건너뛰기 — 화면 톡(터치·마우스) · [건너뛰기 ›] · Esc 즉시 종료 · 홈 클릭 관통 0 ===', flush=True)

    def snap(pg):
        return pg.evaluate("()=>({state: window.__rk816n.state().state, res: window.__rk816n.result(), leak: window.__rk816nLeak||0, done: window.__rk816nDone, top: (function(){ var t=document.elementFromPoint(Math.floor(innerWidth/2), Math.floor(innerHeight/2)); return t && t.closest && t.closest('#rk816nIntro') ? 'intro' : 'home'; })()})")

    # ── C1 휴대폰(412×900) 화면 가운데 톡(터치) → 즉시 종료
    ctx, st = mk_ctx(br, 412, 900, 'light', 'big', seen=False)
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    try:
        goto_app(pg)
        wait_elapsed(pg, 320)
        pg.touchscreen.tap(206, 430)
        pg.wait_for_timeout(60)
        mid = snap(pg)
        pg.wait_for_timeout(500)
        fin = snap(pg)
        out['tap_touch'] = {'reason': fin['res'].get('reason'), 'elapsed': fin['res'].get('elapsed'), 'state': fin['state'], 'leak': fin['leak']}
        check('C1 화면 아무 곳이나 톡(터치) → 즉시 페이드아웃 시작(out) · reason=tap · elapsed %dms (<900ms, 3000ms 안 기다림)' % fin['res'].get('elapsed', 0),
              mid.get('state') == 'out' and fin.get('state') == 'done' and fin['res'].get('reason') == 'tap' and fin['res'].get('elapsed', 9999) < 900,
              out['tap_touch'])
        check('C2 톡 이후 — 인트로 완전 종료·숨김 · 중앙 최상단=홈 · 홈 클릭 관통 0 · 카드 21장',
              fin.get('top') == 'home' and fin.get('leak') == 0 and (fin.get('done') or {}).get('cards') == 21
              and (fin.get('done') or {}).get('top') == 'home', {'leak': fin.get('leak'), 'done': fin.get('done')})
        check('C3 톡 종료 후 페이지 오류 0', len(errs) == 0, errs[:2])
    finally:
        ctx.close()

    # ── C4 PC(1280×720) 마우스 아무 곳이나 클릭(배경 모서리) → 즉시 종료
    ctx, st = mk_ctx(br, 1280, 720, 'light', 'big', seen=False)
    pg = ctx.new_page()
    try:
        goto_app(pg)
        wait_elapsed(pg, 320)
        pg.mouse.click(60, 660)
        pg.wait_for_timeout(60)
        mid = snap(pg)
        pg.wait_for_timeout(500)
        fin = snap(pg)
        out['tap_mouse'] = {'reason': fin['res'].get('reason'), 'elapsed': fin['res'].get('elapsed'), 'state': fin['state'], 'leak': fin['leak']}
        check('C4 PC 아무 곳이나 클릭(배경 모서리) → 즉시 종료 · reason=tap · elapsed %dms (<900ms) · 관통 0' % fin['res'].get('elapsed', 0),
              mid.get('state') == 'out' and fin.get('state') == 'done' and fin['res'].get('reason') == 'tap'
              and fin['res'].get('elapsed', 9999) < 900 and fin.get('leak') == 0 and fin.get('top') == 'home', out['tap_mouse'])
    finally:
        ctx.close()

    # ── C5 [건너뛰기 ›] 버튼
    ctx, st = mk_ctx(br, 412, 900, 'light', 'big', seen=False)
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    try:
        goto_app(pg)
        wait_elapsed(pg, 300)
        box = pg.locator('#rk816nSkip').bounding_box()
        pg.mouse.click(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
        pg.wait_for_timeout(60)
        mid = snap(pg)
        pg.wait_for_timeout(500)
        fin = snap(pg)
        out['skip_btn'] = {'reason': fin['res'].get('reason'), 'elapsed': fin['res'].get('elapsed'), 'state': fin['state'], 'leak': fin['leak']}
        check('C5 [건너뛰기 ›] 버튼 → 즉시 페이드아웃 · reason=skip · elapsed %dms (<900ms) · 관통 0 · 홈 표시' % fin['res'].get('elapsed', 0),
              mid.get('state') == 'out' and fin.get('state') == 'done' and fin['res'].get('reason') == 'skip'
              and fin['res'].get('elapsed', 9999) < 900 and fin.get('leak') == 0 and fin.get('top') == 'home', out['skip_btn'])
        check('C6 [건너뛰기] 종료 후 페이지 오류 0', len(errs) == 0, errs[:2])
    finally:
        ctx.close()

    # ── C7 Esc 키(1280×720)
    ctx, st = mk_ctx(br, 1280, 720, 'light', 'smart', seen=False)
    pg = ctx.new_page()
    try:
        goto_app(pg)
        wait_elapsed(pg, 300)
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(60)
        mid = snap(pg)
        pg.wait_for_timeout(500)
        fin = snap(pg)
        out['esc'] = {'reason': fin['res'].get('reason'), 'elapsed': fin['res'].get('elapsed'), 'state': fin['state']}
        check('C7 Esc 키 → 즉시 종료 · reason=key · elapsed %dms (<900ms) · 홈 표시' % fin['res'].get('elapsed', 0),
              mid.get('state') == 'out' and fin.get('state') == 'done' and fin['res'].get('reason') == 'key'
              and fin['res'].get('elapsed', 9999) < 900 and fin.get('top') == 'home', out['esc'])
    finally:
        ctx.close()

    # ── C8 재방문(1.5초)에서도 톡 즉시 종료
    ctx, st = mk_ctx(br, 412, 900, 'light', 'big', seen=True)
    pg = ctx.new_page()
    try:
        goto_app(pg)
        wait_elapsed(pg, 250)
        pg.mouse.click(206, 500)
        pg.wait_for_timeout(60)
        mid = snap(pg)
        pg.wait_for_timeout(500)
        fin = snap(pg)
        out['revisit_tap'] = {'reason': fin['res'].get('reason'), 'elapsed': fin['res'].get('elapsed'), 'mode': fin['res'].get('mode'), 'state': fin['state']}
        check('C8 재방문(1.5초) 중 톡 → 즉시 종료 · reason=tap · mode=revisit · elapsed %dms (<800ms)' % fin['res'].get('elapsed', 0),
              mid.get('state') == 'out' and fin.get('state') == 'done' and fin['res'].get('reason') == 'tap'
              and fin['res'].get('mode') == 'revisit' and fin['res'].get('elapsed', 9999) < 800 and fin.get('top') == 'home', out['revisit_tap'])
    finally:
        ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
# D. regress — 인트로 종료 후 v816m 홈·사용설명서 정상 회귀
# ══════════════════════════════════════════════════════════════════════════════
def regress_checks(br, out):
    print('\n=== D. 회귀 — 인트로 종료 후 v816m 홈(21장) · 사용설명서(21+2·열기/닫기·말로 제어) ===', flush=True)
    ctx, st = mk_ctx(br, 412, 900, 'light', 'big', seen=False)
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    try:
        goto_app(pg)
        s_done = wait_state(pg, 'done', 120, 50)
        H = pg.evaluate("""()=>{
          const cards=document.querySelectorAll('#pfDeck .tr-pf-card').length;
          const m=document.getElementById('rk816mManual'); const g=document.getElementById('talkGuide');
          return {cards, talkReady:!!(window.__talk&&window.__talk.openView), k:!!window.__rk816k, l:!!window.__rk816l, m:!!window.__rk816m,
                  manualHidden: m?m.hidden:null, guideHidden: g?g.hidden:null, guideDisplay: g?getComputedStyle(g).display:null,
                  open: window.__rk816m && window.__rk816m.isOpen ? window.__rk816m.isOpen() : null,
                  introTop: (function(){ var t=document.elementFromPoint(Math.floor(innerWidth/2), Math.floor(innerHeight/2)); return !!(t&&t.closest&&t.closest('#rk816nIntro')); })()};
        }""")
        out['regress_home'] = H
        check('D1 인트로 종료 후 v816m 홈 정상 — 홈 카드 21장 · __talk/__rk816k/__rk816l/__rk816m 로드 · 설명서 닫힘 상태',
              s_done is not None and H.get('cards') == 21 and H.get('talkReady') and H.get('k') and H.get('l') and H.get('m')
              and H.get('manualHidden') is True and H.get('guideHidden') is True and H.get('open') is False and not H.get('introTop'), H)

        pg.evaluate("()=>{ try{ window.__talk.openGuide(); }catch(e){} }")
        pg.wait_for_timeout(600)
        M = pg.evaluate("""()=>{
          const m=document.getElementById('rk816mManual'); const g=document.getElementById('talkGuide');
          return {hidden:m.hidden, open:window.__rk816m.isOpen(), rows:m.querySelectorAll('.m-row').length, feats:m.querySelectorAll('.m-feat').length,
                  chips:m.querySelectorAll('.m-pchip').length, guideDisplay:getComputedStyle(g).display, htmlCls:document.documentElement.className,
                  tocHead:(m.querySelector('.m-tochead b')||{}).textContent||'', tocCnt:(m.querySelector('.m-tochead .m-cnt')||{}).textContent||'',
                  sw:document.documentElement.scrollWidth, vw:innerWidth, ox:Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)-innerWidth};
        }""")
        out['regress_manual'] = {k: M.get(k) for k in ('hidden', 'open', 'rows', 'feats', 'chips', 'tocHead', 'tocCnt', 'ox')}
        check('D2 [사용설명서] 열림 — 필수 권한 3 · 공개 목차 21 + 핵심 2 · 옛 5장 카드 숨김 · 가로 넘침 0',
              (not M.get('hidden')) and M.get('open') and M.get('rows') == 21 and M.get('feats') == 2 and M.get('chips') == 3
              and M.get('guideDisplay') == 'none' and 'rk816m-open' in (M.get('htmlCls') or '') and M.get('ox', 1) <= 0
              and M.get('tocHead') == '전체 공개 목차' and M.get('tocCnt') == '21개', out['regress_manual'])
        pg.click('#rk816mBack')
        pg.wait_for_timeout(450)
        C = pg.evaluate("()=>({hidden:document.getElementById('rk816mManual').hidden, gHidden:document.getElementById('talkGuide').hidden, open:!!window.__talkGuideOpen, cls:document.documentElement.className})")
        check('D3 [복귀] → 매뉴얼 닫힘 · __talkGuideOpen=false · 클래스 해제', C.get('hidden') and C.get('gHidden') and (not C.get('open')) and 'rk816m-open' not in (C.get('cls') or ''), C)
        pg.evaluate("()=>{ try{ window.__rk816l.applyUiAction('manual', {from:'test'}); }catch(e){} }")
        pg.wait_for_timeout(550)
        M2 = pg.evaluate("()=>({hidden:document.getElementById('rk816mManual').hidden, open:window.__rk816m.isOpen(), guideOpen:!!window.__talkGuideOpen})")
        check('D4 말로 제어 «사용설명서» → v816m 매뉴얼 열림(기존 음성 제어 연결 유지)', M2.get('open') and (not M2.get('hidden')) and M2.get('guideOpen'), M2)
        check('D5 회귀 중 페이지 오류 0', len(errs) == 0, errs[:2])
    finally:
        ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
# E. matrix — 6규격 × 큰글씨/스마트 × 라이트/다크 = 24 조합
# ══════════════════════════════════════════════════════════════════════════════
MAT_JS = r"""()=>{
  const q = s => document.querySelector(s);
  const R = e => { if(!e) return null; const b = e.getBoundingClientRect(); return {l:b.left, t:b.top, r:b.right, b:b.bottom, w:b.width, h:b.height}; };
  const el = q('#rk816nIntro');
  const out = { vw: innerWidth, vh: innerHeight };
  if(!el || !window.__rk816n){ out.missing = true; return out; }
  const st = window.__rk816n.state();
  out.st = { state: st.state, mode: st.mode, duration: st.duration, elapsed: st.elapsed, progress: st.progress, durLabel: st.durLabel };
  if(st.state !== 'in'){ out.notIn = st.state; return out; }
  out.ox = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth;
  out.z = parseInt(getComputedStyle(el).zIndex || '0', 10);
  out.cover = (function(){ const b = el.getBoundingClientRect(); return b.left <= 0 && b.top <= 0 && b.right >= innerWidth && b.bottom >= innerHeight && getComputedStyle(el).position === 'fixed'; })();
  const t = document.elementFromPoint(Math.floor(innerWidth/2), Math.floor(innerHeight/2));
  out.topIntro = !!(t && t.closest && t.closest('#rk816nIntro'));
  const g = q('#rk816nIntro .ri-glass');
  out.glass = R(g);
  out.boxes = { logo: R(q('#rk816nIntro .ri-logo')), skip: R(q('#rk816nIntro .ri-skip')), mascot: R(q('#rk816nIntro .ri-mascot')),
                brand: R(q('#rk816nIntro .ri-brand')), l1: R(q('#rk816nIntro .ri-l1')), l2: R(q('#rk816nIntro .ri-l2')),
                foot: R(q('#rk816nIntro .ri-foot')), call: R(q('#rk816nIntro .ri-call')), bar: R(q('#rk816nIntro .ri-bar')),
                meta: R(q('#rk816nIntro .ri-meta')) };
  const clip = e => !e ? true : (e.scrollWidth > e.clientWidth + 1);
  out.clip = { l1: clip(q('#rk816nIntro .ri-l1')), l2: clip(q('#rk816nIntro .ri-l2')), brand: clip(q('#rk816nIntro .ri-brand b')),
               skip: clip(q('#rk816nIntro .ri-skip')), call: clip(q('#rk816nIntro .ri-call')), meta: clip(q('#rk816nIntro .ri-meta')),
               hint: clip(q('#rk816nIntro .ri-hint')), dur: clip(q('#rk816nIntro .ri-dur')) };
  out.tw = { l1: (q('#rk816nIntro .ri-l1')||{scrollWidth:0}).scrollWidth, l2: (q('#rk816nIntro .ri-l2')||{scrollWidth:0}).scrollWidth };
  const cs = q('#rk816nIntro .ri-l1') ? getComputedStyle(q('#rk816nIntro .ri-l1')) : null;
  out.font = cs ? { family: cs.fontFamily, weight: cs.fontWeight, size: parseFloat(cs.fontSize), color: cs.color } : null;
  const cm = out.font && out.font.color.match(/(\d+), (\d+), (\d+)/);
  out.l1Lum = cm ? (0.299 * +cm[1] + 0.587 * +cm[2] + 0.114 * +cm[3]) / 255 : -1;
  out.inkVar = getComputedStyle(el).getPropertyValue('--ri-ink').trim();
  out.dark = matchMedia('(prefers-color-scheme: dark)').matches;
  out.big = document.documentElement.classList.contains('rk-big');
  out.firstCls = document.documentElement.classList.contains('rk816n-first');
  out.revisitCls = document.documentElement.classList.contains('rk816n-revisit');
  out.texts = { brand: (q('#rk816nIntro .ri-brand')||{}).textContent || '', l1: (q('#rk816nIntro .ri-l1')||{}).textContent || '',
                l2: (q('#rk816nIntro .ri-l2')||{}).textContent || '', call: (q('#rk816nIntro .ri-call')||{}).textContent || '',
                skip: (q('#rk816nIntro .ri-skip')||{}).textContent || '' };
  out.rkImg = (function(){ const i = q('#rk816nIntro .ri-rk'); return i ? { nw: i.naturalWidth, nh: i.naturalHeight } : null; })();
  out.logoImg = (function(){ const i = q('#rk816nIntro .ri-logo img'); return i ? { nw: i.naturalWidth } : null; })();
  out.steam = Array.from(document.querySelectorAll('#rk816nIntro .ri-steam')).map(e => { const s = getComputedStyle(e); return { w: e.getBoundingClientRect().width, h: e.getBoundingClientRect().height, anim: s.animationName }; });
  out.barTf = (q('#rk816nBar')||{style:{}}).style.transform || '';
  out.barAria = (q('#rk816nIntro .ri-bar')||{getAttribute:()=>null}).getAttribute('aria-valuenow');
  out.nIntro = document.querySelectorAll('#rk816nIntro').length;
  out.oldIntro = !!q('#rk-intro, .rk-intro');
  out.fontOk = document.fonts.check('900 24px "RK Pretendard"');
  return out;
}"""


def matrix(br, out):
    print('\n=== E. 6규격 × 큰글씨/스마트 × 라이트/다크 = 24 조합 ===', flush=True)
    res = []
    n = 0
    for (w, h) in VPS:
        for mode in ('big', 'smart'):
            for scheme in ('light', 'dark'):
                n += 1
                ctx, st = mk_ctx(br, w, h, scheme, mode, seen=False)
                pg = ctx.new_page()
                errs = []
                pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
                e = []
                d = {}
                try:
                    goto_app(pg)
                    if not wait_elapsed(pg, 1020):
                        d = pg.evaluate(MAT_JS)
                        e.append('intro not in %s' % (d.get('st') or {}).get('state'))
                    else:
                        d = pg.evaluate(MAT_JS)
                    if d.get('missing'):
                        e.append('intro missing')
                    elif d.get('notIn'):
                        e.append('not in state=%s' % d.get('notIn'))
                    else:
                        stt = d.get('st') or {}
                        if stt.get('mode') != 'first' or stt.get('duration') != FIRST_MS or stt.get('durLabel') != '3.0초':
                            e.append('mode/dur %s/%s/%s' % (stt.get('mode'), stt.get('duration'), stt.get('durLabel')))
                        if not (0.10 <= (stt.get('progress') or 0) <= 0.85):
                            e.append('progress=%.2f' % (stt.get('progress') or 0))
                        if d.get('ox', 0) > 0: e.append('doc overflow=%s' % d.get('ox'))
                        if d.get('z', 0) < 2147483000: e.append('z=%s' % d.get('z'))
                        if not d.get('cover'): e.append('not cover')
                        if not d.get('topIntro'): e.append('top not intro')
                        G = d.get('glass') or {}
                        if not (G.get('l', -9) >= -1 and G.get('t', -9) >= -1 and G.get('r', 9e9) <= w + 1 and G.get('b', 9e9) <= h + 1
                                and G.get('w', 0) > 200 and G.get('h', 0) > 200):
                            e.append('glass out %s' % G)
                        B = d.get('boxes') or {}
                        for k in ('logo', 'skip', 'mascot', 'brand', 'l1', 'l2', 'foot', 'call', 'bar', 'meta'):
                            b = B.get(k) or {}
                            if b.get('w', 0) <= 0 or b.get('h', 0) <= 0:
                                e.append('%s empty' % k); continue
                            if b.get('l', -9) < G.get('l', 0) - 1 or b.get('r', 9e9) > G.get('r', 0) + 1 or b.get('t', -9) < G.get('t', 0) - 1 or b.get('b', 9e9) > G.get('b', 0) + 1:
                                e.append('%s out of glass' % k)
                            if b.get('l', -9) < -1 or b.get('r', 9e9) > w + 1 or b.get('t', -9) < -1 or b.get('b', 9e9) > h + 1:
                                e.append('%s out of viewport' % k)
                        cl = d.get('clip') or {}
                        for k, v in cl.items():
                            if v: e.append('clip:%s' % k)
                        # vertical stack / overlap
                        if not (B['skip']['b'] <= B['mascot']['t'] + 1): e.append('skip overlaps mascot')
                        if not (B['logo']['r'] <= B['skip']['l'] + 1): e.append('logo overlaps skip')
                        if not (B['mascot']['b'] <= B['brand']['t'] + 1): e.append('mascot overlaps brand')
                        if not (B['brand']['b'] <= B['l1']['t'] + 1): e.append('brand overlaps l1')
                        if not (B['l1']['b'] <= B['l2']['t'] + 1): e.append('l1 overlaps l2')
                        if not (B['l2']['b'] <= B['foot']['t'] + 1): e.append('l2 overlaps foot (%.0f>%.0f)' % (B['l2']['b'], B['foot']['t']))
                        if not (B['call']['b'] <= B['bar']['t'] + 1): e.append('call overlaps bar')
                        if not (B['bar']['b'] <= B['meta']['t'] + 1): e.append('bar overlaps meta')
                        # texts
                        T = d.get('texts') or {}
                        if T.get('l1', '').strip() != SLOGAN1: e.append('l1 text=%s' % T.get('l1'))
                        if T.get('l2', '').strip() != SLOGAN2: e.append('l2 text=%s' % T.get('l2'))
                        if BRAND not in (T.get('brand') or ''): e.append('brand text=%s' % T.get('brand'))
                        if CALL_A not in (T.get('call') or '') or CALL_B not in (T.get('call') or ''): e.append('call text=%s' % T.get('call'))
                        if '건너뛰기' not in (T.get('skip') or ''): e.append('skip text=%s' % T.get('skip'))
                        # images & steam
                        if (d.get('rkImg') or {}).get('nw') != 640: e.append('rk img %s' % d.get('rkImg'))
                        if (d.get('logoImg') or {}).get('nw') != 240: e.append('logo img %s' % d.get('logoImg'))
                        sm = d.get('steam') or []
                        if len(sm) != 5 or any(x.get('w', 0) <= 0 or x.get('h', 0) <= 0 or x.get('anim') != 'rk816nSteam' for x in sm):
                            e.append('steam %s' % sm[:1])
                        # font & legibility
                        f = d.get('font') or {}
                        if 'RK Pretendard' not in (f.get('family') or ''): e.append('font family %s' % f.get('family'))
                        if f.get('weight') != '900': e.append('font weight %s' % f.get('weight'))
                        fs = f.get('size') or 0
                        if fs < 24: e.append('slogan font too small %.1f' % fs)
                        if w == 1280 and h == 720 and fs < 40: e.append('1280 slogan small %.1f' % fs)
                        if w == 1920 and fs < 60: e.append('1920 slogan small %.1f' % fs)
                        if not d.get('fontOk'): e.append('pretendard font not loaded')
                        # modes / themes
                        if bool(d.get('big')) != (mode == 'big'): e.append('rk-big class mismatch big=%s mode=%s' % (d.get('big'), mode))
                        if not d.get('firstCls') or d.get('revisitCls'): e.append('first/revisit class %s/%s' % (d.get('firstCls'), d.get('revisitCls')))
                        if bool(d.get('dark')) != (scheme == 'dark'): e.append('color-scheme %s' % d.get('dark'))
                        if scheme == 'light' and not (d.get('l1Lum', 1) < 0.35 and d.get('inkVar') == '#0a2748'):
                            e.append('light theme l1Lum=%.2f ink=%s' % (d.get('l1Lum', -1), d.get('inkVar')))
                        if scheme == 'dark' and not (d.get('l1Lum', 0) > 0.72 and d.get('inkVar') == '#eef7ff'):
                            e.append('dark theme l1Lum=%.2f ink=%s' % (d.get('l1Lum', -1), d.get('inkVar')))
                        # progress bar moving
                        if not (d.get('barTf') or '').startswith('scaleX(') or d.get('barTf') == 'scaleX(0.0000)':
                            e.append('bar=%s' % d.get('barTf'))
                        if d.get('barAria') in (None, '0'): e.append('bar aria=%s' % d.get('barAria'))
                        if d.get('nIntro') != 1 or d.get('oldIntro'): e.append('intro dup %s/%s' % (d.get('nIntro'), d.get('oldIntro')))
                        info = {'fs': round(fs, 1), 'progress': round(stt.get('progress', 0), 2), 'sun': round(d.get('l1Lum', -1), 2)}
                    # 종료까지 대기 → 홈 정상 + 카드 21장
                    sd = wait_state(pg, 'done', 90, 60)
                    done = pg.evaluate("()=>window.__rk816nDone")
                    if sd is None: e.append('not done')
                    if not done or done.get('cards') != 21 or done.get('talkReady') is not True or done.get('top') != 'home':
                        e.append('home after done %s' % (done,))
                except Exception as ex:
                    e.append('exc:%s' % str(ex)[:120])
                if errs:
                    e.append('pageerr:%s' % errs[0][:70])
                okc = (len(e) == 0)
                res.append({'w': w, 'h': h, 'mode': mode, 'scheme': scheme, 'ok': okc, 'errs': e[:6]})
                print('  [%02d/24] %4dx%-4d %-5s %-5s  %s%s' % (n, w, h, mode, scheme, 'PASS' if okc else 'FAIL', ('' if okc else ' — ' + '; '.join(e[:4]))), flush=True)
                if not okc:
                    try:
                        pg.screenshot(path=RAW + '/matrix_fail_%dx%d_%s_%s.png' % (w, h, mode, scheme))
                    except Exception:
                        pass
                ctx.close()
    npass = sum(1 for r in res if r['ok'])
    check('E 6규격 × 큰글씨/스마트 × 라이트/다크 = %d/24 PASS · FAIL %d' % (npass, 24 - npass), npass == 24 and len(res) == 24, [r for r in res if not r['ok']][:3])
    out['matrix'] = res


# ══════════════════════════════════════════════════════════════════════════════
# F. 대표 산출물 — 01 PNG · 02 PNG · 03 MP4(4~5초 · 실제 3초 인트로 → 홈 전환)
# ══════════════════════════════════════════════════════════════════════════════
F01 = PREV + ('/01_인트로_라이브_412x900.png' if LIVE else '/01_오프닝_인트로_412x900.png')
F02 = PREV + ('/02_인트로후_홈_라이브_412x900.png' if LIVE else '/02_오프닝_인트로_1280x720.png')
F03 = PREV + '/03_오프닝_인트로_미리보기.mp4'


def make_shots(br, out):
    if LIVE:
        print('\n=== F. LIVE 대표 캡처 — 01 인트로(412×900) · 02 인트로 후 홈(412×900) ===', flush=True)
        ctx, st = mk_ctx(br, 412, 900, 'light', 'big', seen=False)
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        try:
            goto_app(pg)
            s = wait_elapsed(pg, 1060)
            pg.wait_for_timeout(40)
            pg.screenshot(path=F01)
            s2 = pg.evaluate("()=>window.__rk816n.state()")
            im = Image.open(F01)
            out['shot_01_live'] = {'size': im.size, 'elapsed': (s2 or {}).get('elapsed'), 'progress': round((s2 or {}).get('progress', 0), 3), 'errs': errs[:1]}
            check('F1 LIVE 인트로 캡처(412×900) — 크기 정확 · 인트로 표시 중(progress %.2f) · 오류 %d' % ((s2 or {}).get('progress', 0), len(errs)),
                  im.size == (412, 900) and s is not None and (s2 or {}).get('state') == 'in' and len(errs) == 0, out['shot_01_live'])
            sd = wait_state(pg, 'done', 140, 50)
            res = pg.evaluate("()=>window.__rk816n.result()")
            done = pg.evaluate("()=>window.__rk816nDone")
            pg.wait_for_timeout(400)
            pg.screenshot(path=F02)
            im2 = Image.open(F02)
            top = pg.evaluate("()=>{ var t=document.elementFromPoint(Math.floor(innerWidth/2), Math.floor(innerHeight/2)); return t && t.closest && t.closest('#rk816nIntro') ? 'intro' : 'home'; }")
            out['shot_02_live'] = {'size': im2.size, 'reason': res.get('reason'), 'elapsed': res.get('elapsed'), 'cards': (done or {}).get('cards'), 'top': top, 'errs': errs[:1]}
            check('F2 LIVE 인트로 후 홈 캡처(412×900) — 자동 종료(auto · %sms) · 홈 카드 %s장 · 최상단=홈 · 크기 정확 · 오류 %d' % (res.get('elapsed'), (done or {}).get('cards'), len(errs)),
                  sd is not None and res.get('reason') == 'auto' and 2900 <= res.get('elapsed', 0) <= 3250
                  and (done or {}).get('cards') == 21 and top == 'home' and im2.size == (412, 900) and len(errs) == 0, out['shot_02_live'])
        finally:
            ctx.close()
        stt = {os.path.basename(f): (os.path.getsize(f) if os.path.exists(f) else 0) for f in (F01, F02)}
        out['deliverables'] = stt
        check('F3 LIVE 대표 캡처 2장 저장 (/workspace/shots/v816n_live) — 01 인트로 · 02 인트로 후 홈', all(v > 5000 for v in stt.values()), stt)
        return
    print('\n=== F. 대표 산출물 — 01 412×900 · 02 1280×720 · 03 MP4(4~5초 · 3초 인트로 → 홈) ===', flush=True)
    # ── 01 · 02 — 첫 방문 3.0초 인트로 1.05초 시점(등장 모션 완료·진행 바 ~35%)
    for (w, h, dst) in ((412, 900, F01), (1280, 720, F02)):
        ctx, st = mk_ctx(br, w, h, 'light', 'big', seen=False)
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        try:
            goto_app(pg)
            s = wait_elapsed(pg, 1060)
            pg.wait_for_timeout(40)
            pg.screenshot(path=dst)
            r = pg.evaluate("()=>window.__rk816n.result()")
            s2 = pg.evaluate("()=>window.__rk816n.state()")
            im = Image.open(dst)
            out['shot_%dx%d' % (w, h)] = {'size': im.size, 'elapsed': (s2 or {}).get('elapsed'), 'progress': round((s2 or {}).get('progress', 0), 3), 'errs': errs[:1]}
            check('F1 %dx%d 캡처 — 크기 정확 · 인트로 표시 중(progress %.2f) · 오류 %d' % (w, h, (s2 or {}).get('progress', 0), len(errs)),
                  im.size == (w, h) and s is not None and (s2 or {}).get('state') == 'in' and len(errs) == 0, out['shot_%dx%d' % (w, h)])
        finally:
            ctx.close()

    # ── 03 MP4 — 1280×720 Playwright 실시간 녹화 → 앞 흰 프레임 잘라내고 4.6초 H.264/yuv420p
    vid_dir = RAW + '/vid'
    shutil.rmtree(vid_dir, ignore_errors=True)
    os.makedirs(vid_dir, exist_ok=True)
    ctx, st = mk_ctx(br, 1280, 720, 'light', 'big', seen=False)
    # record_video 옵션이 있는 컨텍스트로 별도 생성
    ctx.close()
    mobile = False
    ctx = br.new_context(viewport={'width': 1280, 'height': 720}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                         permissions=['geolocation', 'microphone'], geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                         timezone_id='Asia/Seoul', color_scheme='light', locale='ko-KR',
                         record_video_dir=vid_dir, record_video_size={'width': 1280, 'height': 720},
                         user_agent='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36')
    st = {}
    hnd = VL.make_h(st)
    for pat in V.PATTERNS:
        ctx.route(pat, hnd)
    ctx.add_init_script(base.INIT_JS)
    ctx.add_init_script(INIT_EXTRA)
    ctx.add_init_script("try{localStorage.setItem('rk_ui_mode_v1','big');}catch(e){}")
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    try:
        goto_app(pg)
        s_done = wait_state(pg, 'done', 130, 50)
        res = pg.evaluate("()=>window.__rk816n.result()")
        pg.wait_for_timeout(1350)   # 홈 화면 부드럽게 보여 주기
        vid = pg.video.path() if pg.video else None
    finally:
        ctx.close()
    if not vid or not os.path.exists(vid):
        check('F2 MP4 녹화 파일 생성', False, 'no video')
        return
    raw = vid_dir + '/raw.webm'
    shutil.move(vid, raw)
    # 앞부분 흰 프레임(about:blank) 탐색 — 25fps 프레임 평균으로 인트로 첫 프레임 찾기
    fd = vid_dir + '/probe'
    os.makedirs(fd, exist_ok=True)
    subprocess.run(['ffmpeg', '-y', '-i', raw, '-t', '3.0', '-vf', 'fps=25', fd + '/p_%03d.png'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    frames = sorted(glob.glob(fd + '/p_*.png'))
    first_intro = None
    for i, fp in enumerate(frames):
        im = Image.open(fp).convert('RGB').resize((96, 54))
        m = ImageStat.Stat(im).mean
        if not (m[0] > 250 and m[1] > 250 and m[2] > 250):
            first_intro = i
            break
    lead = ((first_intro / 25.0) if first_intro is not None else 0.4)
    trim_ss = max(0.0, lead - 0.04)
    trim_dur = 4.60   # 3.0초 인트로 + 0.32초 페이드 + 약 1.3초 홈
    subprocess.run(['ffmpeg', '-y', '-ss', '%.3f' % trim_ss, '-t', '%.3f' % trim_dur, '-i', raw,
                    '-vf', 'fps=25,format=yuv420p', '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-movflags', '+faststart', F03],
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    probe = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_name,pix_fmt,width,height,r_frame_rate', '-show_entries', 'format=duration', '-of', 'json', F03],
                           capture_output=True, text=True)
    j = json.loads(probe.stdout or '{}')
    stm = (j.get('streams') or [{}])[0]
    dur = float((j.get('format') or {}).get('duration', 0) or 0)
    out['mp4'] = {'codec': stm.get('codec_name'), 'pix': stm.get('pix_fmt'), 'w': stm.get('width'), 'h': stm.get('height'), 'dur': round(dur, 2), 'lead_s': round(lead, 2)}
    check('F2 MP4 — H.264 · yuv420p · 1280×720 · 4.0~5.2초 (실측 %.2fs · 인트로 3.0초 → 페이드 → 홈)' % dur,
          stm.get('codec_name') == 'h264' and stm.get('pix_fmt') == 'yuv420p' and stm.get('width') == 1280 and stm.get('height') == 720
          and 4.0 <= dur <= 5.2 and res.get('reason') == 'auto' and 2900 <= res.get('elapsed', 0) <= 3250, out['mp4'])
    # mp4 안에서 첫 장면(인트로)과 끝 장면(홈) 확인용 프레임 추출 (육안 검수용)
    vcheck = RAW + '/mp4check'
    shutil.rmtree(vcheck, ignore_errors=True)
    os.makedirs(vcheck, exist_ok=True)
    subprocess.run(['ffmpeg', '-y', '-i', F03, '-vf', 'fps=2', vcheck + '/c_%02d.png'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    out['mp4_frames'] = sorted(os.path.basename(x) for x in glob.glob(vcheck + '/c_*.png'))
    check('F3 MP4 페이지 오류 0 · 녹화 중 인트로 자동 종료(auto) 확인', len(errs) == 0 and res.get('reason') == 'auto', {'errs': errs[:1], 'reason': res.get('reason')})

    # 산출물 존재 확인
    need = [F01, F02, F03]
    stt = {os.path.basename(f): (os.path.getsize(f) if os.path.exists(f) else 0) for f in need}
    out['deliverables'] = stt
    check('F4 대표 산출물 3종 저장 (/workspace/shots/v816n_preview) — 01 PNG · 02 PNG · 03 MP4', all(v > 5000 for v in stt.values()), stt)


# ══════════════════════════════════════════════════════════════════════════════
# J. LIVE 확인 — 커밋 파일 · sw.js CACHE 폴링 · CDN sha256 일치 · talk.html
# ══════════════════════════════════════════════════════════════════════════════
def _sha_live(f):
    rq = urllib.request.Request(LIVE_BASE + f + '?cb=%d' % int(time.time() * 1000), headers=HDR)
    data = urllib.request.urlopen(rq, timeout=40).read()
    if f.endswith('.html'):
        data = re.sub(rb'<script[^>]*static\.cloudflareinsights\.com[^>]*>\s*</script>\s*', b'', data)
    return hashlib.sha256(data).hexdigest(), len(data)


def _sha_local(f):
    return hashlib.sha256(open(os.path.join(ROOT, f), 'rb').read()).hexdigest()


def live_checks(out):
    print('\n=== J. LIVE 확인 — 커밋 · sw.js CACHE · CDN sha256 · 200 OK ===', flush=True)
    try:
        head = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h %s'], text=True).strip()
        depc = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h', '--', 'talk.html'], text=True).strip()
        dmsg = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%s', depc], text=True).strip()
        cfiles = [f.strip() for f in subprocess.check_output(['git', '-C', ROOT, 'show', '--name-only', '--format=', depc], text=True).splitlines() if f.strip()]
        stt = subprocess.check_output(['git', '-C', ROOT, 'status', '--porcelain'], text=True)
        mods = [l[3:].strip() for l in stt.splitlines() if not l.startswith('??')]
    except Exception as ex:
        head = depc = dmsg = ''; cfiles = []; mods = ['err:' + str(ex)[:60]]
    out['git_head'] = head; out['deploy_commit'] = depc; out['commit_files'] = cfiles; out['worktree_modified'] = mods
    exp = deploy_files()
    check('J1 배포 커밋 — %s (%s) · HEAD %s · 커밋 파일 %d종 = 기대 %d종' % (depc, dmsg[:50], head[:60], len(cfiles), len(exp)),
          'v816n' in dmsg and sorted(cfiles) == exp, {'missing': [f for f in exp if f not in cfiles][:5], 'extra': [f for f in cfiles if f not in exp][:5]})
    check('J2 작업트리 추적 파일 수정 0 (커밋 후 clean)', len(mods) == 0, mods[:8])
    sw_ok = False; sw_head = ''; t0 = time.time()
    while time.time() - t0 < 360:
        try:
            swlive = urllib.request.urlopen(urllib.request.Request(LIVE_BASE + 'sw.js?cb=%d' % int(time.time() * 1000), headers=HDR), timeout=30).read().decode('utf-8', 'replace')
            sw_head = swlive[:120]
            if ("var CACHE = 'rekka-24h-v816n';" in swlive and swlive.count('var CACHE') == 1
                    and './assets/rk-v816n.css?v=816n' in swlive and './assets/rk-v816n.js?v=816n' in swlive
                    and './guide/assets/rekki-mascot.webp' in swlive and './guide/assets/logo-circle.webp' in swlive
                    and './assets/rk-v816m.css?v=816m' in swlive and './assets/rk-v816m.js?v=816m' in swlive
                    and "var CACHE = 'rekka-24h-v816m'" not in swlive):
                sw_ok = True; break
        except Exception as ex:
            sw_head = 'err:' + str(ex)[:80]
        time.sleep(5)
    out['sw_cache_live'] = 'rekka-24h-v816n' if sw_ok else sw_head
    out['sw_poll_s'] = round(time.time() - t0, 1)
    check("J3 실서버 sw.js — CACHE 'rekka-24h-v816n' 단일 · CORE 에 rk-v816n.css/js · 레키/로고 · v816m 유지 (반영 대기 %.0fs)" % (time.time() - t0), sw_ok, sw_head[:120])
    # CDN sha256 전수 일치 — talk.html · sw.js · rk-v816n.css/js · verify_v816n.py
    files = exp
    t1 = time.time(); hres = {}; hsha = {}
    while True:
        hres = {}; hsha = {}
        for f in files:
            try:
                lh, ln = _sha_live(f); fh = _sha_local(f)
                hres[f] = (lh == fh) and ln > 0; hsha[f] = {'local': fh, 'live': lh, 'len': ln}
            except Exception as ex:
                hres[f] = 'err:' + str(ex)[:60]
            time.sleep(0.06)
        ch_ok = sum(1 for f in files if hres.get(f) is True)
        if ch_ok == len(files) or time.time() - t1 > 280: break
        time.sleep(5)
    out['cdn_sha256'] = {k: v for k, v in hsha.items() if k in ('talk.html', 'sw.js', 'assets/rk-v816n.css', 'assets/rk-v816n.js', 'verify_v816n.py')}
    out['cdn_changed_match'] = '%d/%d' % (ch_ok, len(files))
    out['cdn_mismatch'] = [k for k in files if hres.get(k) is not True][:10]
    check('J4 CDN sha256 + HTTP 200 전수 일치(로컬 = 실서버) — 배포 자산 %d/%d (talk·sw·rk-v816n.css/js·verify)' % (ch_ok, len(files)),
          ch_ok == len(files), out['cdn_mismatch'])
    try:
        thlive = urllib.request.urlopen(urllib.request.Request(LIVE_BASE + 'talk.html?cb=%d' % int(time.time() * 1000), headers=HDR), timeout=30).read().decode('utf-8', 'replace')
        check('J5 실서버 talk.html — rk-v816n.css/js?v=816n 포함 · #rk816nIntro · v816n 34차 주석 존재',
              'assets/rk-v816n.css?v=816n' in thlive and 'assets/rk-v816n.js?v=816n' in thlive and 'id="rk816nIntro"' in thlive and 'v816n — 34차' in thlive, '')
    except Exception as ex:
        check('J5 실서버 talk.html 확인', False, str(ex)[:80])
    # 인트로가 쓰는 실서버 이미지 자산 200 + sha256 일치
    abad = []
    for f in ('guide/assets/rekki-mascot.webp', 'guide/assets/logo-circle.webp'):
        try:
            lh, ln = _sha_live(f); fh = _sha_local(f)
            if lh != fh or ln <= 0: abad.append((f, 'sha', ln))
        except Exception as ex:
            abad.append((f, 'err:' + str(ex)[:50]))
    out['intro_assets_live'] = {'total': 2, 'bad': abad}
    check('J6 실서버 인트로 자산(레키 3D·공식 로고) HTTP 200 + sha256 일치', not abad, abad[:4])
    return {'sw_cache_live': out.get('sw_cache_live'), 'cdn_changed_match': out.get('cdn_changed_match'), 'commit_files': cfiles, 'git_head': head}


# ══════════════════════════════════════════════════════════════════════════════
def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else 'all'
    out = {}
    rpath = (SHOTS + '/result_v816n_live.json') if LIVE else (SHOTS + '/result_v816n.json')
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
    print('v816n 검증 —', BASE_URL, ('| LIVE(실서버 rekka24h.kr 배포 검증)' if LIVE else '| LOCAL (로컬 미리보기 · 커밋/배포 0건)'), flush=True)
    t0 = time.time()
    if mode in ('static', 'all'):
        fails.clear(); static_checks(out); out['fails_by_part']['static'] = list(fails)
    need_browser = mode in ('all', 'timing', 'skip', 'regress', 'matrix', 'shots')
    if need_browser:
        try:
            with sync_playwright() as p:
                br = _pw.launch(p, args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required',
                                         '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
                for key, fn in [('timing', lambda: timing_checks(br, out)), ('skip', lambda: skip_checks(br, out)),
                                ('regress', lambda: regress_checks(br, out)), ('matrix', lambda: matrix(br, out)),
                                ('shots', lambda: make_shots(br, out))]:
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
    if LIVE and (mode == 'all' or mode == 'live'):
        fails.clear(); live_checks(out); out['fails_by_part']['live'] = list(fails)
    allfails = sorted(set(f for v in (out.get('fails_by_part') or {}).values() for f in v))
    m = out.get('matrix') or []
    if m:
        npass = sum(1 for r in m if r.get('ok'))
        print('\n===== v816n 결과: matrix %d/24 PASS · 전체 FAIL %d (%s %.1fs) =====' % (npass, len(allfails), mode, time.time() - t0), flush=True)
    else:
        print('\n===== v816n [%s] FAIL %d · 전체 누적 FAIL %d =====' % (mode, len(fails), len(allfails)), flush=True)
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
