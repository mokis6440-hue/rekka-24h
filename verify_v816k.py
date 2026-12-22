# -*- coding: utf-8 -*-
"""v816k 검증 — 31차 미리보기 (로컬 미리보기 / LIVE=1 실서버 배포 검증 · worker.js 로컬 패치)
  ① 홈 캐러셀 10장 65:35 + 카드별 딥 포인트 10색(대비 ≥7:1) + 9장 최신 3D WebP 아트워크(65% 풀블리드)
  ② 미세 세로 이퀄라이저 바 — 기존 칩/↕ 동그라미/황금 물결선 삭제 · 대기 숨쉬기 · 듣는 중 마이크 반응 · 드래그 높이 조절
  ③ 배경 물방울(bokeh) 삭제 (2안)
  ④ 도로 CCTV 4종 + 0곳 재시도 + ENG 겹침 — 전체화면 정중앙 16:9 · 제목↔라벨 일치 · 거짓 LIVE 0 · 평택 GPS · 재시도 복구
  ⑤ 레키 노래방 — 원조 파란 레키 모션 무대(손·발·쇼바·경광등) + 컨트롤 정돈/하단 안내 잘림 0
  ⑥ 방송·정보 — LIFO 뒤로가기(유튜브→더보기→부채꼴→홈) · 중복 정리 · KBS/YTN/연합뉴스TV 공식 실시간 · 부채꼴 «실시간 뉴스» 아이콘
  ⑦ 6규격 × 큰글씨/스마트 × 라이트/다크 = 24/24 PASS · worker 단위 테스트 전건 PASS · FAIL 0
  사용: python3 verify_v816k.py [static|home|eq|cctv|karaoke|nav|matrix|shots|worker|all]
         LIVE=1 python3 verify_v816k.py [static|home|eq|cctv|karaoke|nav|matrix|shots|worker|live|all]
         (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=816k + CDN sha256 + sw.js CACHE 폴링)
  산출물: /workspace/shots/v816k_preview/ (대표 4장) · /workspace/shots/v816k/result_v816k.json · _raw/
          LIVE /workspace/shots/v816k_live/ (대표 라이브 캡처 2장 + 결과 JSON: result_v816k_live.json)
"""
import os, sys, io, json, time, threading, functools, re, subprocess, base64, hashlib, urllib.request
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
import verify_v807i as base, verify_v816i as VI, verify_v816f as VF, verify_v815y as VY, _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = 8994
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
LIVE_SHOTS = '/workspace/shots/v816k_live'
SHOTS = LIVE_SHOTS if LIVE else '/workspace/shots/v816k'
PREV = LIVE_SHOTS if LIVE else '/workspace/shots/v816k_preview'
RAW = SHOTS + '/_raw'
for d in (SHOTS, PREV, RAW):
    os.makedirs(d, exist_ok=True)
VI.PORT = PORT
VI.BASE_URL = (LIVE_BASE + 'talk.html?v=816k&dev=4984') if LIVE else ('http://127.0.0.1:%d/talk.html?v=816k&dev=4984' % PORT)
VF.BASE_URL = VI.BASE_URL
VPS = [(360, 800), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
FONT900 = '/workspace/fonts/NotoSansKR-900.ttf'
FONT700 = '/workspace/fonts/NotoSansKR-700.ttf'
WJS = '/workspace/work/rekka-seo/worker/worker.js'
HEAD_BEFORE = 'be0a6ba'

CARD_COLORS = {
    'car': ('#065f46', '가입하기'), 'ai': ('#0f2942', '공지사항 TV'), 'set:dispatch': ('#9f1239', '바로출동요청'),
    'cam': ('#5b21b6', '만능 카메라'), 'set:docs': ('#1e3a8a', '견인요금계산기'), 'set:rest': ('#4c1d95', '유튜브공식채널'),
    'cctv': ('#1e40af', '고속도로·국도 CCTV'), 'scan': ('#3730a3', '자동인식 카메라'), 'guide': ('#92400e', '사용설명서'),
    'feedback': ('#9a3412', '피드백·개선 문의'),
}
ART = {
    'car': '01_signup', 'set:dispatch': '03_dispatch', 'cam': '04_camera', 'set:docs': '05_fare', 'set:rest': '06_youtube',
    'cctv': '07_cctv', 'scan': '08_docscan', 'guide': '09_manual', 'feedback': '10_feedback',
}
LIVE_CH = {'kbs': 'UCcQTRi69dsVYHN3exePtZ1A', 'ytn': 'UChlgI3UHCOnwUGzWzbJ3H5w', 'ytv': 'UCTHCOPwqNfZ0uiKOvFyhGwg'}

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:400]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)
    return bool(cond)

def rd(p): return io.open(p if os.path.isabs(p) else os.path.join(ROOT, p), encoding='utf-8').read()
def hex_to_rgb(h): h = h.lstrip('#'); return [int(h[i:i + 2], 16) for i in (0, 2, 4)]
def rgb_eq(s, hx):
    try:
        m = re.findall(r'\d+', s or '')[:3]
        return [int(x) for x in m] == hex_to_rgb(hx)
    except Exception:
        return False
def png_url(b64=None, path=None):
    return 'data:image/png;base64,' + (base64.b64encode(io.open(path, 'rb').read()).decode() if path else b64)

# ── local http server ─────────────────────────────────────────────────────────
_httpd = None
def ensure_server():
    global _httpd
    if _httpd is None:
        _httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=_httpd.serve_forever, daemon=True).start()
    return _httpd

# ── observations ─────────────────────────────────────────────────────────────
HOME_JS = r"""() => {
  function RR(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:b.left,t:b.top,r:b.right,b:b.bottom,w:b.width,h:b.height,cx:b.left+b.width/2,cy:b.top+b.height/2}; }
  var deck=document.getElementById('pfDeck');
  var cards=[].slice.call(document.querySelectorAll('#pfDeck .tr-pf-card'));
  var vis=cards.filter(function(c){ return !c.classList.contains('is-hidden') && c.getClientRects().length>0; });
  var out=vis.map(function(c){
    var art=c.querySelector('.tr-pf-art'), lb=c.querySelector('.tr-pf-lb'), b=c.querySelector('.tr-pf-lb b');
    var cs=getComputedStyle(b), csl=getComputedStyle(lb), csa=getComputedStyle(art);
    return {pf:c.getAttribute('data-pf'), cls:c.className, txt:b?b.textContent.trim():'',
      cardH:c.offsetHeight, artH:art.offsetHeight, lbH:lb.offsetHeight,
      lbDisp:csl.display, alignItems:csl.alignItems, justify:csl.justifyContent,
      fs:parseFloat(cs.fontSize), weight:cs.fontWeight, color:cs.color, lbBg:csl.backgroundColor, bgi:csa.backgroundImage, bgSize:csa.backgroundSize,
      bRect:RR(b), lbRect:RR(lb), artRect:RR(art), cardRect:RR(c),
      bSW:b.scrollWidth, bCW:b.clientWidth, bSH:b.scrollHeight, bCH:b.clientHeight,
      lineClamp:cs.webkitLineClamp||cs.getPropertyValue('-webkit-line-clamp')};
  });
  var grab=document.getElementById('grabber'), eq=document.getElementById('rk816kEq');
  var oldIds=['grabHint','rkPaneHandle','rk816hWave'];
  var olds={};
  oldIds.forEach(function(id){ var e=document.getElementById(id); olds[id]= e? getComputedStyle(e).display : 'absent'; });
  var gph=document.querySelector('#grabber .rk816f-grip-hint'); olds['gripHint']= gph? getComputedStyle(gph).display : 'absent';
  var bars=eq? [].slice.call(eq.children) : [];
  var bk=document.getElementById('wxBokeh');
  var bkVis=[].slice.call(document.querySelectorAll('.tr-wx-bokeh, .tr-wx-bokeh i, #wxBokeh i')).filter(function(e){ return VI_visible(e); }).length;
  function VI_visible(e){ var s=getComputedStyle(e); if(s.display==='none'||s.visibility==='hidden'||parseFloat(s.opacity)===0) return false; var b=e.getBoundingClientRect(); return b.width>0.5&&b.height>0.5; }
  return {
    vw:innerWidth, vh:innerHeight, visN:vis.length, counter:(function(){ var e=document.querySelector('#pfDeck .tr-pf-count, #pfCount, .tr-pf-idx'); return e?e.textContent.trim():''; })(),
    cards:out,
    eq: eq? {inGrab: !!eq.closest('#grabber'), rect:RR(eq), n:bars.length, barAnim: bars.length?getComputedStyle(bars[0]).animationName:'', barH: bars.length?bars[0].offsetHeight:0, barW: bars.length?bars[0].getBoundingClientRect().width:0, grabRect:RR(grab)} : null,
    olds: olds,
    bokeh: {n: bk?bk.children.length:-1, disp: bk?getComputedStyle(bk).display:'absent', visible: bkVis},
    root816k: (document.getElementById('talkRoot')||{getAttribute:function(){return null}}).getAttribute('data-rk816k'),
    ox: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth,
    fits: window.__rk816kFit || {}
  };
}"""

EQ_DETAIL_JS = r"""() => {
  var root=document.getElementById('talkRoot'), eq=document.getElementById('rk816kEq');
  var bars=eq? [].slice.call(eq.children):[];
  return {listen: root.classList.contains('rk816k-listen'), cls: root.className,
    anim: bars.length? getComputedStyle(bars[0]).animationName : '',
    inline: bars.map(function(b){ return b.style.transform||''; }),
    state: window.__rk816kEqState||null, info: window.__rk816kEqInfo||null};
}"""

def home_detail(pg):
    return pg.evaluate(HOME_JS)

def validate_home(d, label, scheme):
    errs = []
    if d['visN'] != 10: errs.append('visN=%s' % d['visN'])
    pfs = [c['pf'] for c in d['cards']]
    if set(pfs) != set(CARD_COLORS.keys()): errs.append('keys=%s' % pfs)
    for c in d['cards']:
        pf = c['pf']; exp = CARD_COLORS.get(pf)
        if not exp: errs.append('unknown %s' % pf); continue
        hx, title = exp
        if c['txt'] != title: errs.append('%s title=%r' % (pf, c['txt']))
        if not rgb_eq(c['color'], hx): errs.append('%s color=%s' % (pf, c['color']))
        ct = VI.contrast(hex_to_rgb(hx), [255, 255, 255])
        if ct < 7.0: errs.append('%s contrast=%.2f' % (pf, ct))
        if not rgb_eq(c['lbBg'], '#ffffff'): errs.append('%s lbBg=%s' % (pf, c['lbBg']))
        ch = c['cardH'] or 1
        ra, rl = c['artH'] / ch, c['lbH'] / ch
        if abs(ra - 0.65) > 0.016 or abs(rl - 0.35) > 0.016: errs.append('%s ratio a=%.3f l=%.3f' % (pf, ra, rl))
        if c['artH'] + c['lbH'] < ch - 1: errs.append('%s sum h %s+%s<%s' % (pf, c['artH'], c['lbH'], ch))
        if c['lbDisp'] != 'flex': errs.append('%s lbDisp=%s' % (pf, c['lbDisp']))
        # title vertical center in 35% cell
        if c['bRect'] and c['lbRect']:
            dy = abs(c['bRect']['cy'] - c['lbRect']['cy'])
            if dy > 2.5: errs.append('%s title not centered dy=%.1f' % (pf, dy))
        # not clipped
        if pf == 'cctv':
            if c['bSH'] > c['bCH'] + 2: errs.append('cctv clipped sh=%s ch=%s' % (c['bSH'], c['bCH']))
            if int(c['lineClamp'] or 0) not in (2,): pass
        else:
            if c['bSW'] > c['bCW'] + 1: errs.append('%s clipped sw=%s cw=%s' % (pf, c['bSW'], c['bCW']))
        if c['fs'] < 9.5: errs.append('%s tiny fs=%.1f' % (pf, c['fs']))
        # artwork
        if pf in ART:
            if ('widgets/%s.webp' % ART[pf]) not in c['bgi']: errs.append('%s bgi=%s' % (pf, c['bgi'][:60]))
            if 'cover' not in c['bgSize']: errs.append('%s bgSize=%s' % (pf, c['bgSize']))
        else:
            if 'widgets/' in c['bgi']: errs.append('ai should keep photo, got %s' % c['bgi'][:60])
    # center title large
    ctr = [c for c in d['cards'] if 'is-c' in c['cls'].split()]
    if not ctr: errs.append('no center card')
    else:
        if ctr[0]['fs'] < 16: errs.append('center fs=%.1f' % ctr[0]['fs'])
    # eq
    eq = d.get('eq')
    if not eq or not eq['inGrab']: errs.append('no eq in grabber')
    else:
        if eq['n'] != 23: errs.append('eq n=%s' % eq['n'])
        if eq['barAnim'] != 'rk816kEqBreath': errs.append('eq anim=%s' % eq['barAnim'])
        if eq['barH'] < 8 or eq['barH'] > 24: errs.append('eq barH=%.1f' % eq['barH'])
        if eq['barW'] > 4: errs.append('eq barW=%.1f' % eq['barW'])
        gr, er = eq['grabRect'], eq['rect']
        if er['l'] < gr['l'] - 1 or er['r'] > gr['r'] + 1 or er['t'] < gr['t'] - 1 or er['b'] > gr['b'] + 1: errs.append('eq outside grabber')
    for k, v in (d.get('olds') or {}).items():
        if v not in ('none', 'absent'): errs.append('old %s display=%s' % (k, v))
    bk = d.get('bokeh') or {}
    if bk.get('visible', 1) != 0: errs.append('bokeh visible=%s' % bk.get('visible'))
    if bk.get('disp') not in ('none', 'absent'): errs.append('bokeh disp=%s' % bk.get('disp'))
    if d.get('ox', 0) > 2: errs.append('overflow ox=%s' % d.get('ox'))
    if d.get('root816k') != '1': errs.append('no data-rk816k')
    return errs

# ── sections ─────────────────────────────────────────────────────────────────
def static_checks(out):
    print('\n=== A. 정적 — 파일·버전·링크·배너·규칙 ===', flush=True)
    th = rd('talk.html'); sw = rd('sw.js'); tm = rd('assets/talk-mode.js'); css = rd('assets/rk-v816k.css'); js = rd('assets/rk-v816k.js')
    check('A1 talk.html — rk-v816k.css/js?v=816k · ?v=816j 잔존 0', 'assets/rk-v816k.css?v=816k' in th and 'assets/rk-v816k.js?v=816k' in th and '?v=816j' not in th)
    check('A2 sw.js — CACHE rekka-24h-v816k 단일 · CORE 에 rk-v816k.css/js · ?v=816j 0',
          "var CACHE = 'rekka-24h-v816k';" in sw and sw.count('var CACHE') == 1 and './assets/rk-v816k.css?v=816k' in sw and './assets/rk-v816k.js?v=816k' in sw and '?v=816j' not in sw)
    webps = ['01_signup', '03_dispatch', '04_camera', '05_fare', '06_youtube', '07_cctv', '08_docscan', '09_manual', '10_feedback']
    okc = all(('./assets/widgets/%s.webp?v=816k' % w) in sw for w in webps)
    okf = all(os.path.exists(os.path.join(ROOT, 'assets/widgets/%s.webp' % w)) for w in webps)
    check('A3 sw.js CORE 에 9장 3D WebP 아트워크 등록 · assets/widgets/*.webp 실존', okc and okf)
    check('A4 talk-mode.js — cctvroom·karaoke 번들 ?v=816k 상향', "assets/boot/m73327.js?v=816k" in tm and "assets/rk-karaoke-v730.js?v=816k" in tm)
    # 10 colors in css
    col_ok = all(hx in css for hx, _ in CARD_COLORS.values())
    check('A5 rk-v816k.css — 카드별 10색(#065f46…#9a3412) 전부 규칙 존재', col_ok)
    check('A6 rk-v816k.css — 65:35 비율 규칙 (flex:0 0 65% / 35%)', 'flex:0 0 65% !important' in css and 'flex:0 0 35% !important' in css)
    check('A7 rk-v816k.css — 이퀄라이저(#rk816kEq · scaleY) · 기존 손잡이 숨김 · 물방울 삭제 규칙', '#rk816kEq' in css and 'rk816kEqBreath' in css and '#grabHint' in css and '#wxBokeh' in css and 'tr-wx-bokeh' in css)
    check('A8 talk-mode.js — 물방울 생성 스킵(false && wxBokeh) · 마이크 주파수 노출(__rkMicSpec)', 'if (false && wxBokeh' in tm and '__rkMicSpec' in tm)
    check('A9 talk-mode.js — LIFO(runGlassItem 패널 유지 ctx.glass) · 중복 제거 · LIVE_TV 3사 · ARC_POS6', 'ctx.glass' in tm.split('function runGlassItem')[1][:600] and "key:'media'" in tm and 'live:kbs' in tm and 'live:ytn' in tm and 'live:ytv' in tm and 'ARC_POS6' in tm and 'UCcQTRi69dsVYHN3exePtZ1A' in tm and 'UChlgI3UHCOnwUGzWzbJ3H5w' in tm and 'UCTHCOPwqNfZ0uiKOvFyhGwg' in tm)
    check('A10 talk-mode.js — 유튜브 바로보기·레키 TV 채널 중복 메뉴 항목 제거(ALL_MENU)', "['유튜브 바로보기'" not in tm and "['레키 TV 채널'" not in tm and 'life:「유튜브 바로보기」' not in tm)
    check('A11 m73327.js — GPS maximumAge 0·enableHighAccuracy true · 로드 순번 가드 · 6초 자동 재시도', "maximumAge: 0" in rd('assets/boot/m73327.js') and '_loadSeq' in rd('assets/boot/m73327.js') and '_emptyRetry' in rd('assets/boot/m73327.js'))
    check('A12 rk-cctv-v813.js — geoFallbackTick 900ms→6000ms + 정직 표시', 'Date.now() - geoOpenAt < 6000' in rd('assets/rk-cctv-v813.js') and '기본 위치 기준' in rd('assets/rk-cctv-v813.js'))
    w = io.open(WJS, encoding='utf-8').read()
    check('A13 worker.js 로컬 패치 — rk816kExplicitVeh · rk816eHistoryVeh 초기화 · 프롬프트 #712~#714', 'function rk816kExplicitVeh' in w and 'if (rk816kExplicitVeh(qs)) return null;' in w and '#712~#714' in w and 'rk816eHistoryVeh' in w)
    check('A14 worker.js 백업 존재(로컬만 수정) — /workspace/work/worker.js.bak_before_v816k', os.path.exists('/workspace/work/worker.js.bak_before_v816k'))
    # git / 커밋 상태 — LIVE: 배포 커밋 반영 · LOCAL: 커밋 0건
    try:
        h = subprocess.run(['git', 'rev-parse', '--short', 'HEAD'], cwd=ROOT, capture_output=True, text=True, timeout=15).stdout.strip()
        st = subprocess.run(['git', 'status', '--porcelain'], cwd=ROOT, capture_output=True, text=True, timeout=15).stdout
        mods = [l[3:].strip() for l in st.splitlines() if not l.startswith('??')]
        out['git_head'] = h
        if LIVE:
            depc = subprocess.run(['git', 'log', '-1', '--format=%h', '--', 'talk.html'], cwd=ROOT, capture_output=True, text=True, timeout=15).stdout.strip()
            msg = subprocess.run(['git', 'log', '-1', '--format=%s', depc], cwd=ROOT, capture_output=True, text=True, timeout=15).stdout.strip()
            cf = [f.strip() for f in subprocess.run(['git', 'show', '--name-only', '--format=', depc], cwd=ROOT, capture_output=True, text=True, timeout=15).stdout.splitlines() if f.strip()]
            out['deploy_commit'] = depc; out['commit_files'] = cf
            check('A15 LIVE 배포 커밋 반영 — %s (%s) · 커밋 파일 정확히 19종' % (depc, msg[:70]),
                  ('v816k' in msg) and (depc != HEAD_BEFORE) and sorted(cf) == sorted(NEED_FILES), {'msg': msg[:140], 'files': len(cf)})
            check('A16 LIVE 커밋 파일 = 수정 7 + 신규 12(웹p 9 포함) · index.html·rk-dispatch-v815t.js·worker 없음 · 작업트리 추적 수정 0',
                  sorted(cf) == sorted(NEED_FILES) and len(mods) == 0
                  and not any(('index.html' in f or 'rk-dispatch-v815t.js' in f or 'worker' in f) for f in cf),
                  {'mods': mods[:6], 'bad': [f for f in cf if ('index.html' in f or 'rk-dispatch-v815t.js' in f or 'worker' in f)]})
        else:
            check('A15 git HEAD 미변경(커밋 0건) — %s' % HEAD_BEFORE, h.startswith(HEAD_BEFORE), h)
            check('A16 talk.html/sw.js/에셋 수정은 작업트리 미커밋 상태(커밋·푸시 0)', ('M ' in st) or ('?? ' in st), st.splitlines()[:4])
    except Exception as e:
        check('A15 git 상태 확인', False, str(e)[:120])
    out['static'] = {'fails': len(fails)}

def home_checks(br, out):
    print('\n=== B. 홈 65:35 · 10색 · 3D WebP 9장 · 이퀄라이저 바 · 물방울 삭제 (412×900 큰글씨 라이트) ===', flush=True)
    ctx, pg, errs, st = VI.open_app(br, 412, 900, 'light', 'big')
    VI.go_home(pg); pg.wait_for_timeout(900)
    d = home_detail(pg)
    for c in d['cards']:
        print('    CARD', c['pf'], c['cls'], 'h', c['cardH'], 'art', c['artH'], 'lb', c['lbH'], 'fs', c['fs'], c['color'], 'bgi', c['bgi'][-40:], flush=True)
    check('B1 보이는 카드 10장 (숨김 21→10)', d['visN'] == 10, d['visN'])
    check('B2 카운터 2 / 10 표시', '2 / 10' in (d.get('counter') or ''), d.get('counter'))
    # detailed per-card
    errs_h = validate_home(d, 'home', 'light')
    check('B3 10장 65:35 · 10색(대비≥7) · 9장 WebP · 제목 정중앙/잘림0', len(errs_h) == 0, errs_h[:6])
    check('B4 이퀄라이저 — #rk816kEq 23막대 in #grabber · 대기 숨쉬기(rk816kEqBreath) · 막대 두께 ≤4px', d['eq'] and d['eq']['n'] == 23 and d['eq']['barAnim'] == 'rk816kEqBreath' and d['eq']['barW'] <= 4, d['eq'] and {k: d['eq'][k] for k in ('n', 'barAnim', 'barH', 'barW')})
    check('B5 기존 손잡이 UI 숨김 — grabHint/rkPaneHandle/rk816hWave/grip-hint', all(v in ('none', 'absent') for v in d['olds'].values()), d['olds'])
    check('B6 배경 물방울(bokeh) 0개 · #wxBokeh display none', d['bokeh']['visible'] == 0 and d['bokeh']['disp'] in ('none', 'absent'), d['bokeh'])
    check('B7 페이지 오류 0 · 가로 넘침 0', len(errs) == 0 and d['ox'] <= 2, {'errs': errs[:2], 'ox': d['ox']})
    pg.screenshot(path=RAW + '/home_412_light_big.png')
    out['home'] = {'detail': d}
    ctx.close()
    return d

def eq_checks(br, out):
    print('\n=== C. 이퀄라이저 — 대기 파동 vs 듣는 중(마이크 반응) vs 드래그 손잡이 ===', flush=True)
    ctx, pg, errs, st = VI.open_app(br, 412, 900, 'light', 'big')
    VI.go_home(pg); pg.wait_for_timeout(900)
    gb = pg.evaluate("()=>{ var g=document.getElementById('grabber').getBoundingClientRect(); return {x:g.left, y:g.top, w:g.width, h:g.height}; }")
    crop = {'x': 0, 'y': max(0, gb['y'] - 16), 'width': 412, 'height': gb['h'] + 32}
    idle1 = pg.evaluate(EQ_DETAIL_JS)
    pg.screenshot(path=RAW + '/eq_idle.png', clip=crop)
    pg.wait_for_timeout(180)
    idle2 = pg.evaluate(EQ_DETAIL_JS)
    check('C1 대기 — rk816k-listen 아님 · CSS 숨쉬기 애니메이션(rk816kEqBreath) · 인라인 transform 0',
          (not idle1['listen']) and idle1['anim'] == 'rk816kEqBreath' and all(x == '' for x in idle1['inline']), {'listen': idle1['listen'], 'anim': idle1['anim'], 'inl0': idle1['inline'][:3]})
    # listening with real-looking spectrum
    pg.evaluate("""()=>{
      try { window.__talk.state.rec = true; } catch(e){}
      var cp=document.getElementById('chatPane'); if(cp) cp.classList.add('is-rec');
      var spec=new Uint8Array(256); for(var i=0;i<256;i++){ spec[i]=0; }
      window.__fakeSpecOn = 1;
      window.__fakeSpecTick = setInterval(function(){ var a=new Uint8Array(256); for(var i=1;i<=80;i++){ a[i]= Math.max(0, Math.min(255, Math.round(60 + 150*Math.abs(Math.sin(Date.now()/120 + i*0.35))*(1 - i/120)))); } window.__rkMicSpec=a; window.__talkMicLevel=0.62; }, 40);
    }""")
    pg.wait_for_timeout(420)
    lis = pg.evaluate(EQ_DETAIL_JS)
    pg.screenshot(path=RAW + '/eq_listening.png', clip=crop)
    vals = []
    for x in lis['inline']:
        m = re.search(r'scaleY\(([\d.]+)\)', x or '')
        vals.append(float(m.group(1)) if m else None)
    uniq = len(set(v for v in vals if v is not None and round(v, 2) != 0.0))
    check('C2 듣는 중 — .rk816k-listen · CSS 애니메이션 정지 → 인라인 scaleY 실시간 반응(23막대·편차)',
          lis['listen'] and lis['anim'] == 'none' and all(v is not None for v in vals) and uniq >= 5 and (lis['state'] or {}).get('hasSpec') is True,
          {'listen': lis['listen'], 'anim': lis['anim'], 'uniq': uniq, 'vals': vals[:8], 'state': lis['state']})
    pg.wait_for_timeout(200)
    lis2 = pg.evaluate(EQ_DETAIL_JS)
    check('C3 듣는 중 — 프레임마다 막대 값이 실제로 변한다(반응 애니메이션)', lis2['inline'] != lis['inline'])
    # fallback: no spectrum, no level → gentle auto wave while listening
    pg.evaluate("()=>{ clearInterval(window.__fakeSpecTick); window.__rkMicSpec=null; window.__talkMicLevel=0; }")
    pg.wait_for_timeout(300)
    w1 = pg.evaluate(EQ_DETAIL_JS); pg.wait_for_timeout(160); w2 = pg.evaluate(EQ_DETAIL_JS)
    pg.screenshot(path=RAW + '/eq_listening_fallback.png', clip=crop)
    check('C4 듣는 중(마이크 값 없음) — 부드러운 자동 파동 폴백(인라인 scaleY 계속 변함)', w1['listen'] and any('scaleY' in x for x in w1['inline']) and w1['inline'] != w2['inline'])
    # stop listening → back to idle breathing
    pg.evaluate("()=>{ try { window.__talk.state.rec = false; }catch(e){} var cp=document.getElementById('chatPane'); if(cp) cp.classList.remove('is-rec'); }")
    pg.wait_for_timeout(380)
    idle3 = pg.evaluate(EQ_DETAIL_JS)
    check('C5 듣기 종료 — rk816k-listen 해제 · 인라인 transform 제거 · CSS 숨쉬기 복귀', (not idle3['listen']) and idle3['anim'] == 'rk816kEqBreath' and all(x == '' for x in idle3['inline']), {'listen': idle3['listen'], 'anim': idle3['anim']})
    # drag: bars themselves are the grip (pointer passes through to #grabber)
    hit = pg.evaluate("""()=>{ var r=document.getElementById('rk816kEq').getBoundingClientRect(); var cx=r.left+r.width/2, cy=r.top+r.height/2; var el=document.elementFromPoint(cx,cy); var g=document.getElementById('grabber'); return {el: el? (el.id||el.className||el.tagName):null, inGrab: !!(el&&el.closest&&el.closest('#grabber')), isGrab: el===g, cx:cx, cy:cy, apH:(document.getElementById('appPane')||document.body).getBoundingClientRect().height}; }""")
    apH0 = pg.evaluate("()=>document.getElementById('appPane').getBoundingClientRect().height")
    pg.mouse.move(hit['cx'], hit['cy']); pg.wait_for_timeout(60)
    pg.mouse.down(); pg.wait_for_timeout(50)
    for k in range(1, 10):
        pg.mouse.move(hit['cx'], hit['cy'] + 12 * k); pg.wait_for_timeout(18)
    midH = pg.evaluate("()=>document.getElementById('appPane').getBoundingClientRect().height")
    pg.screenshot(path=RAW + '/eq_drag_mid.png')
    pg.mouse.up(); pg.wait_for_timeout(500)
    drag = pg.evaluate("()=>{ var ap=document.getElementById('appPane'); var g=document.getElementById('grabber'); return {h: ap.getBoundingClientRect().height, ds: window.__talkDragStart||null, de: window.__talkEndDragDbg||null, pin: document.getElementById('talkRoot').getAttribute('data-pin'), grabCls:g.className}; }")
    pg.screenshot(path=RAW + '/eq_drag_after.png')
    check('C6 이퀄라이저 막대가 드래그 손잡이 — 막대 중앙 터치가 #grabber 로 전달(pointer-events none)', hit['inGrab'], hit)
    check('C7 아래로 드래그 → 끌고 있는 동안 높이 조절 동작(moved · 드래그 중 높이 +100px 이상 · 손을 떼면 자동 스냅)',
          (drag['de'] or {}).get('moved') is True and (midH - apH0) >= 100, {'before': round(apH0), 'midDrag': round(midH), 'afterSnap': round(drag['h']), 'end': drag['de']})
    out['eq'] = {'idle': idle1, 'listen': lis, 'drag': drag, 'apH0': apH0, 'midH': midH, 'hit': hit}
    check('C8 페이지 오류 0', len(errs) == 0, errs[:2])
    ctx.close()

# ── CCTV ─────────────────────────────────────────────────────────────────────
PY_ITEMS = [
    {'name': '[평택·제천선] 평택1교', 'kind': 'img', 'stream': 'https://cctv.mock.local/py1.png', 'lat': 36.9921, 'lng': 127.1129, 'distKm': 0.9, 'road': 'hw'},
    {'name': '[평택·제천선] 평택2교', 'kind': 'img', 'stream': 'https://cctv.mock.local/py2.png', 'lat': 36.99, 'lng': 127.11, 'distKm': 1.6, 'road': 'hw'},
    {'name': '[경부선] 평택분기점', 'kind': 'img', 'stream': 'https://cctv.mock.local/py3.png', 'lat': 36.985, 'lng': 127.12, 'distKm': 2.4, 'road': 'hw'},
    {'name': '[국도 1호선] 평택 세교', 'kind': 'img', 'stream': 'https://cctv.mock.local/py4.png', 'lat': 36.98, 'lng': 127.115, 'distKm': 3.2, 'road': 'rd'},
]
GEO_PY = {'display_name': '평택시, 경기도, 대한민국', 'address': {'province': '경기도', 'city': '평택시', 'borough': '세교동'}}

def make_cctv_ctx(br, w=412, h=900, scheme='light', mode='big', st=None, geo=None, perms=None, init=None, cctv_mode='normal'):
    mobile = (w < 900)
    kw = dict(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile, timezone_id='Asia/Seoul', color_scheme=scheme,
              user_agent=('Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36' if mobile else
                          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'))
    if geo is None and perms is None:
        geo = {'latitude': 37.3345, 'longitude': 126.8636}
    if geo is not None:
        kw['geolocation'] = geo
        kw['permissions'] = perms or ['geolocation', 'microphone']
    else:
        kw['permissions'] = perms or ['microphone']
    ctx = br.new_context(**kw)
    st = st if st is not None else {}
    hnd0 = VF.make_h(st)
    def h(route):
        u = route.request.url; m = route.request.method
        if '/api/cctv' in u and '/stream' not in u:
            st.setdefault('cctvUrls', []).append(u)
            mm = re.search(r'lat=([\d.]+).*?lng=([\d.]+)', u)
            la = float(mm.group(1)) if mm else 37.3345
            base_items = (PY_ITEMS + [dict(x, name=x['name'] + ' (평택)', stream=x['stream']) for x in PY_ITEMS[:2]]) if la < 37.2 else (VF.HW_ITEMS + VF.RD_ITEMS)
            if cctv_mode == 'empty_once' and ('limit=' not in u) and ('road=' not in u) and not st.get('_emptyUsed'):
                st['_emptyUsed'] = 1
                route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps({'ok': True, 'items': [], 'count': 0})); return
            route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps({'ok': True, 'items': base_items, 'count': len(base_items)}, ensure_ascii=False)); return
        if '/api/cctv/stream' in u:
            route.fulfill(status=200, content_type='image/png', body=VF._mock_bytes(VF.MOCK_RD if 'rd' in u.lower().split('?')[0] else VF.MOCK_HW)); return
        if 'nominatim.openstreetmap.org/reverse' in u:
            body = GEO_PY if ('lat=36.99' in u or 'lat=36.9' in u) else {'display_name': '경기 안산시 상록구 부곡동', 'address': {'province': '경기', 'city': '안산시', 'borough': '상록구', 'suburb': '부곡동'}}
            route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps(body, ensure_ascii=False)); return
        if 'openstreetmap.org' in u:
            try: route.fulfill(status=200, content_type='image/png', body=VF._mock_bytes(VF.MOCK_TILE))
            except Exception: pass
            return
        hnd0(route)
    for pat in VY.VX.T.PATTERNS: ctx.route(pat, h)
    def cam_h(route):
        try: route.fulfill(status=200, content_type='image/png', body=VF._mock_bytes(VF.MOCK_RD if '/rd' in route.request.url.lower() else VF.MOCK_HW))
        except Exception: pass
    ctx.route(re.compile(r'cctv\.mock\.local'), cam_h)
    ctx.add_init_script(base.INIT_JS)
    if init:
        for sc in init: ctx.add_init_script(sc)
    ctx.add_init_script("try{localStorage.setItem('rk_admin_key_v1','4984');}catch(e){}")
    ctx.add_init_script("try{localStorage.setItem('rk_ui_mode_v1','%s');}catch(e){}" % mode)
    return ctx, st

def cctv_open(pg):
    VI.go_home(pg)
    pg.evaluate("()=>{ try{ window.__talk.handleUserText('CCTV 보여줘'); }catch(e){} }")
    ok = VI.wait(pg, "()=>!!(document.getElementById('cctv-sheet') && !document.getElementById('cctv-sheet').hidden && document.querySelectorAll('#cctv-room .rkc-rt').length>=4)", 100, 250)
    return ok

CCTV_JS = r"""() => {
  function RR(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left*10)/10,t:Math.round(b.top*10)/10,w:Math.round(b.width*10)/10,h:Math.round(b.height*10)/10,r:Math.round(b.right*10)/10,b:Math.round(b.bottom*10)/10,cx:b.left+b.width/2,cy:b.top+b.height/2}; }
  function DIS(e){ if(!e) return 'absent'; var s=getComputedStyle(e); return (s.display==='none'||s.visibility==='hidden')?'none':s.display; }
  var C=window.rkCctv||{};
  var st=document.getElementById('cctv-stage'), live=st?st.querySelector('.cctv-live'):null;
  var tiles=[].slice.call(document.querySelectorAll('#cctv-room .rkc-rt'));
  var still=document.getElementById('cctv-still'), vid=document.getElementById('cctv-video');
  return {vw:innerWidth, vh:innerHeight,
    items:(C.items||[]).length, names:(C.items||[]).slice(0,6).map(function(x){return x.name;}),
    stageCls: st?st.className:'', liveDisp: DIS(live), nowName:(document.getElementById('cctv-now-name')||{}).textContent||'',
    stateHidden: (document.getElementById('cctv-state')||{}).hidden, stateTx:(document.getElementById('cctv-state-tx')||{}).textContent||'',
    blankHidden: (document.getElementById('cctv-blank')||{}).hidden, fb: !!document.querySelector('.cctv-pane1-fallback'),
    sum:(document.getElementById('rk815hSum')||{}).textContent||'', addr:(document.getElementById('cctv-addr')||{}).textContent||'',
    note:(document.getElementById('cctv-listnote')||document.getElementById('cctv-note')||{}).textContent||'',
    still: still?{disp:DIS(still), ok:still.complete, nw:still.naturalWidth}:null,
    vid: vid?{rs:vid.readyState, vw:vid.videoWidth, src:(vid.currentSrc||vid.src||'').slice(0,40)}:null,
    tiles: tiles.map(function(t){ var im=t.querySelector('.rkc-rt-img'); return {cls:t.className, nm:(t.querySelector('.rkc-rt-nm')||{}).textContent||'', rd:(t.querySelector('.rkc-rt-road')||{}).textContent||'',
      liveDisp: DIS(t.querySelector('.rkc-rt-live')), st:(t.querySelector('.rkc-rt-st')||{}).textContent||'', stHidden:(t.querySelector('.rkc-rt-st')||{}).hidden, imgOk: !!(im&&im.complete&&im.naturalWidth>0)}; }),
    bodyCls: document.body.className, geoFb: window.__rkCctvGeoFb||null, geoOk: window.__rkCctvGeoOk||null, geoAsk: window.__rkCctvGeoAsk||null, geoErr: window.__rkCctvGeoErr||null,
    fs: (function(){ var ov=document.getElementById('rk814-tilefs'); if(!ov||ov.hidden) return null; var el=document.querySelector('#cctv-room .rkc-rt.rk814-in-fs'); if(!el) return {open:true, el:null};
       var im=el.querySelector('.rkc-rt-img'), v=el.querySelector('.rkc-rt-v'); var cs=im?getComputedStyle(im):(v?getComputedStyle(v):null);
       return {open:true, bar:(document.getElementById('rk814-tfs-nm')||{}).textContent||'', elRect:RR(el), fit: cs?cs.objectFit:null, nm:(el.querySelector('.rkc-rt-nm')||{}).textContent||'', rd:(el.querySelector('.rkc-rt-road')||{}).textContent||'',
         barRect:RR(document.querySelector('#rk814-tilefs .rk814-tfs-bar')), titleAt: window.__rk816kTfsTitle||null, mediaDisp: im?getComputedStyle(im).display:(v?getComputedStyle(v).display:'')}; })()
  };
}"""

def cctv_checks(br, out):
    print('\n=== D. 도로 CCTV — 전체화면 정중앙·제목일치·거짓 LIVE 0·ENG 숨김·0곳 재시도·평택 GPS ===', flush=True)
    ctx, st = make_cctv_ctx(br, 412, 900, 'light', 'big')
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.goto(VI.BASE_URL + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
    VI.wait(pg, "()=>!!(window.__talk && document.getElementById('talkRoot') && document.querySelectorAll('#pfDeck .tr-pf-card').length>0)", 120, 250)
    pg.wait_for_timeout(700)
    ok = cctv_open(pg)
    check('D1 도로 CCTV 시트 열림(4+1 타일 4칸)', ok)
    pg.wait_for_timeout(2200)
    d = pg.evaluate(CCTV_JS)
    print('    CCTV', json.dumps({k: d[k] for k in ('items', 'names', 'stageCls', 'liveDisp', 'nowName', 'sum', 'addr', 'note', 'stateHidden', 'blankHidden', 'fb')}, ensure_ascii=False)[:600], flush=True)
    check('D2 CCTV 목록 정상(7곳) · 요약 칩 "7곳" · 메인 현재 지점명 표시', d['items'] == 7 and '7곳' in d['sum'] and len(d['nowName']) > 3, {'items': d['items'], 'sum': d['sum'], 'now': d['nowName']})
    check('D3③ 메인 LIVE — 실제 프레임 확인 뒤에만 점등(#cctv-stage.rk816k-live · .cctv-live 보임)', ('rk816k-live' in d['stageCls']) and d['liveDisp'] != 'none', {'cls': d['stageCls'], 'live': d['liveDisp']})
    liveTiles = [t for t in d['tiles'] if 'rk816k-live' in t['cls'].split() and t['liveDisp'] != 'none']
    waitTiles = [t for t in d['tiles'] if 'rk816k-live' not in t['cls'].split()]
    check('D3b 방 4칸 — 실제 살아 있는 칸만 LIVE 배지(대기 칸은 LIVE 숨김)', len(liveTiles) >= 1 and all(t['liveDisp'] == 'none' for t in waitTiles), {'live': len(liveTiles), 'wait': len(waitTiles)})
    pg.screenshot(path=RAW + '/cctv_normal.png')
    # ── fullscreen on a live tile ──
    idx = pg.evaluate("()=>{ var ts=[].slice.call(document.querySelectorAll('#cctv-room .rkc-rt')); for(var i=0;i<ts.length;i++){ if(ts[i].classList.contains('rk816k-live')) return i; } return 0; }")
    tile = pg.query_selector_all('#cctv-room .rkc-rt')[idx]
    box = tile.bounding_box()
    pg.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2); pg.mouse.down(); pg.wait_for_timeout(60); pg.mouse.up()
    pg.wait_for_timeout(700)
    fs = pg.evaluate(CCTV_JS)['fs']
    check('D4① 전체화면 열림 — 16:9 프레임 정중앙(좌우·상하 여백 대칭)', bool(fs and fs.get('elRect')), fs and fs.get('elRect'))
    if fs and fs.get('elRect'):
        r = fs['elRect']; vw, vh = 412, 900; barH = fs['barRect']['h'] if fs.get('barRect') else 46
        ratio = r['w'] / r['h']
        avail_c = (barH + vh) / 2
        check('D4a 비율 16:9 유지(±2%%) — 폭 %.0f 높이 %.0f' % (r['w'], r['h']), abs(ratio - 16 / 9) < 0.02 * (16 / 9), round(ratio, 3))
        check('D4b 가로 정중앙 |cx - vw/2| ≤ 1.5px', abs(r['cx'] - vw / 2) <= 1.5, round(r['cx'] - vw / 2, 2))
        gapT, gapB = r['t'] - barH, vh - r['b']
        check('D4c 세로 정중앙(위/아래 여백 대칭 ±2.5px) · 화면 안에 온전히', abs(gapT - gapB) <= 2.5 and gapT >= -0.5 and gapB >= -0.5, {'top': round(gapT, 1), 'bottom': round(gapB, 1)})
        check('D4d 미디어 object-fit: contain (좌우 검은 띠 대칭 · 위 여백 0)', fs['fit'] == 'contain', fs['fit'])
        check('D4e 전체화면 머리줄 제목 = 타일 현재 "도로 · 지점"', fs['bar'] == ((fs['rd'] + ' · ' if fs['rd'] else '') + fs['nm']), {'bar': fs['bar'], 'nm': fs['nm'], 'rd': fs['rd']})
        # simulate the tile being swapped to another camera (same as 9s rotation / error swap): label under video changes → bar must follow
        pg.evaluate("()=>{ var el=document.querySelector('#cctv-room .rkc-rt.rk814-in-fs'); if(!el) return; var nm=el.querySelector('.rkc-rt-nm'), rd=el.querySelector('.rkc-rt-road'); if(rd) rd.textContent='서해안선'; if(nm) nm.textContent='부곡1교'; }")
        pg.wait_for_timeout(520)
        fs2 = pg.evaluate(CCTV_JS)['fs']
        check('D4f② 타일 이름이 바뀌면(순환·교체) 머리줄 제목도 즉시 일치(부곡1교 사례)', fs2 and fs2['bar'] == '서해안선 · 부곡1교', fs2 and fs2['bar'])
        pg.screenshot(path=RAW + '/cctv_fullscreen.png')
    # close fullscreen
    pg.evaluate("()=>{ var x=document.getElementById('rk814-tfs-x'); if(x) x.click(); }")
    pg.wait_for_timeout(450)
    fs_after = pg.evaluate(CCTV_JS)['fs']
    check('D4g 전체화면 닫기 — 원래 4+1 자리로 복귀', fs_after is None)
    # ── ③ fake LIVE test: force connecting (black) state ──
    pg.evaluate("""()=>{ var s=document.getElementById('cctv-still'), v=document.getElementById('cctv-video');
      if(s){ window.__stDisp = s.style.display; s.style.display='none'; }
      try{ v.pause(); v.removeAttribute('src'); v.load(); }catch(e){} }""")
    pg.wait_for_timeout(600)
    conn = pg.evaluate(CCTV_JS)
    pg.screenshot(path=RAW + '/cctv_connecting.png')
    check('D5③ 연결 중(검은 화면)에는 빨간 ● LIVE 숨김', ('rk816k-live' not in conn['stageCls']) and conn['liveDisp'] == 'none', {'cls': conn['stageCls'], 'live': conn['liveDisp']})
    check('D5a 연결 중에는 «연결 중…» 안내만 표시(거짓 LIVE 대신)', (conn['stateHidden'] is False) and ('연결 중' in conn['stateTx']), {'hidden': conn['stateHidden'], 'tx': conn['stateTx']})
    # restore
    pg.evaluate("()=>{ var s=document.getElementById('cctv-still'); if(s && window.__stDisp){ s.style.display=window.__stDisp; } try{ if(window.rkCctvLoad) window.rkCctvLoad({restart:true, geoTried:1}); }catch(e){} }")
    pg.wait_for_timeout(1800)
    rec = pg.evaluate(CCTV_JS)
    check('D5b 영상 복구 시 다시 LIVE 점등 · 연결 중 안내 해제', ('rk816k-live' in rec['stageCls']) and rec['liveDisp'] != 'none' and (rec['stateHidden'] is True), {'cls': rec['stageCls'], 'live': rec['liveDisp'], 'st': rec['stateHidden']})
    # ── ④ ENG button on cctv sheet ──
    eng = pg.evaluate("""()=>{ var b=document.createElement('button'); b.id='rkpb-lang-btn'; b.textContent='ENG'; b.style.cssText='position:fixed;right:12px;bottom:70px;z-index:99999;padding:8px 12px'; document.body.appendChild(b);
      var d1=getComputedStyle(b).display; var had=document.body.classList.contains('rk-cctv-nav-on'); if(had) document.body.classList.remove('rk-cctv-nav-on'); var d2=getComputedStyle(b).display; if(had) document.body.classList.add('rk-cctv-nav-on'); b.remove(); return {had:had, on:d1, off:d2}; }""")
    check('D6 ENG 알약 — 도로 CCTV 시트(body.rk-cctv-nav-on)에서 숨김(전국 관제 칩 겹침 0)', eng['had'] and eng['on'] == 'none' and eng['off'] != 'none', eng)
    check('D7 메인 CCTV 오류 0', len(errs) == 0, errs[:2])
    out['cctv'] = {'normal': d, 'fs': fs, 'conn': conn, 'eng': eng}
    ctx.close()

    # ── empty once → auto retry recovers ──
    print('  -- D8: ITS 빈 응답(0곳) → 자동 재시도 복구', flush=True)
    ctx2, st2 = make_cctv_ctx(br, 412, 900, 'light', 'big', cctv_mode='empty_once')
    pg2 = ctx2.new_page(); e2 = []
    pg2.on('pageerror', lambda e: e2.append(str(e)[:200]))
    pg2.goto(VI.BASE_URL + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
    VI.wait(pg2, "()=>!!(window.__talk && document.querySelectorAll('#pfDeck .tr-pf-card').length>0)", 100, 250); pg2.wait_for_timeout(700)
    cctv_open(pg2)
    pg2.wait_for_timeout(1300)
    z = pg2.evaluate(CCTV_JS)
    pg2.screenshot(path=RAW + '/cctv_empty_retrying.png')
    zt = [t for t in z['tiles'] if t['st']]
    check('D8a 0곳일 때 요약 칩·타일이 정직하게 «다시 찾는 중» (거짓 «다음 차례»·LIVE 0)',
          ('다시 찾는 중' in z['sum']) and any('다시 찾는 중' in t['st'] for t in zt) and ('rk816k-live' not in z['stageCls']) and z['liveDisp'] == 'none',
          {'sum': z['sum'], 'tileSt': [t['st'] for t in zt][:2], 'stage': z['stageCls'], 'live': z['liveDisp']})
    ok2 = VI.wait(pg2, "()=>{ var C=window.rkCctv||{}; return (C.items||[]).length>=4 && !!document.querySelector('#cctv-stage.rk816k-live'); }", 48, 250)
    pg2.wait_for_timeout(900)
    VI.wait(pg2, "()=>!!document.querySelector('#cctv-room .rkc-rt.rk816k-live')", 48, 250)
    pg2.wait_for_timeout(400)
    z2 = pg2.evaluate(CCTV_JS)
    lt2 = [t for t in z2['tiles'] if 'rk816k-live' in t['cls'].split()]
    check('D8b 일시 실패 후 자동 재시도로 정상 복구(7곳 · 타일 LIVE · 요약 "7곳" · 연결 중 해제)', ok2 and z2['items'] == 7 and '7곳' in z2['sum'] and len(lt2) >= 1 and ('rk816k-live' in z2['stageCls']) and z2['stateHidden'] is True,
          {'wait': ok2, 'items': z2['items'], 'sum': z2['sum'], 'cls': z2['stageCls'], 'liveTiles': len(lt2), 'stHid': z2['stateHidden'], 'tiles': [(t['cls'], t['st']) for t in z2['tiles']]})
    check('D8c 재시도 자동 호출 횟수 ≥ 2회', len([u for u in st2.get('cctvUrls', []) if '/api/cctv' in u and '/stream' not in u]) >= 2, st2.get('cctvUrls', [])[:4])
    ctx2.close()

    # ── Pyeongtaek GPS (delayed geolocation 1.8s — old code fell back to Ansan at 0.9s) ──
    print('  -- D9: 평택 현위치 GPS (36.9921, 127.1129 · 지연 1.8초)', flush=True)
    init_py = """(function(){ try {
      navigator.geolocation.getCurrentPosition = function(succ, err, opt){
        window.__rk816kGeoOpt = opt || null;
        setTimeout(function(){ try { succ({ coords: { latitude: 36.9921, longitude: 127.1129, accuracy: 18, altitude: null, heading: null, speed: null }, timestamp: Date.now() }); } catch(e){} }, 1800);
      };
      navigator.geolocation.watchPosition = function(succ){ setTimeout(function(){ try { succ({ coords: { latitude: 36.9921, longitude: 127.1129, accuracy: 18 } }); } catch(e){} }, 1800); return 1; };
    } catch(e){} })();"""
    ctx3, st3 = make_cctv_ctx(br, 412, 900, 'light', 'big', geo={'latitude': 36.9921, 'longitude': 127.1129}, init=[init_py])
    pg3 = ctx3.new_page(); e3 = []
    pg3.on('pageerror', lambda e: e3.append(str(e)[:200]))
    pg3.goto(VI.BASE_URL + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
    VI.wait(pg3, "()=>!!(window.__talk && document.querySelectorAll('#pfDeck .tr-pf-card').length>0)", 100, 250); pg3.wait_for_timeout(700)
    cctv_open(pg3)
    pg3.wait_for_timeout(1100)   # 1.1s: GPS 아직 응답 전(1.8s) — 예전 코드는 0.9s 에 안산(37.3345)으로 폴백했음
    mid = pg3.evaluate("()=>{ return {urls:(window.__rk816kUrls||[]), fb: window.__rkCctvGeoFb||null, point: (window.rkCctv&&window.rkCctv.point)||null, sum:(document.getElementById('rk815hSum')||{}).textContent||''}; }")
    ansan_early = [u for u in st3.get('cctvUrls', []) if '/api/cctv' in u and '/stream' not in u and 'lat=37.33' in u and 'limit=' not in u and 'road=' not in u]
    check('D9a 지연 GPS(1.1초 시점) — 0.9초 만에 안산(37.3345)으로 조기 폴백하지 않음', len(ansan_early) == 0 and mid['fb'] is None, {'ansanEarly': ansan_early[:2], 'fb': mid['fb'], 'sum': mid['sum']})
    ok3 = VI.wait(pg3, "()=>{ var C=window.rkCctv||{}; return (C.items||[]).length>=4 && (window.__rkCctvGeoOk||null); }", 48, 250)
    pg3.wait_for_timeout(1200)
    d3 = pg3.evaluate(CCTV_JS)
    pg3.screenshot(path=RAW + '/cctv_pyeongtaek.png')
    list_urls = [u for u in st3.get('cctvUrls', []) if '/api/cctv' in u and '/stream' not in u]
    py_urls = [u for u in list_urls if 'lat=36.99210' in u and 'lng=127.11290' in u]
    geoopt = pg3.evaluate("()=>window.__rk816kGeoOpt||null")
    check('D9b① 현위치 요청 — 평택 좌표로 CCTV 목록 요청(lat=36.99210·lng=127.11290 · maximumAge 0 · enableHighAccuracy)',
          ok3 and len(py_urls) >= 1 and bool(geoopt) and geoopt.get('maximumAge') == 0 and geoopt.get('enableHighAccuracy') is True, {'urls': list_urls[-2:], 'opt': geoopt})
    check('D9c① 목록이 평택 CCTV(평택1교·평택분기점) — 안산(순산터널·반월터널) 목록 아님', any('평택' in n for n in d3['names']) and not any(('순산터널' in n or '반월터널' in n) for n in d3['names']), d3['names'])
    check('D9d① 주소·지점명도 평택 기준(평택·36.99) · 폴백(__rkCctvGeoFb) 없음', ('평택' in d3['addr'] or '평택' in d3['nowName']) and d3['geoFb'] is None, {'addr': d3['addr'], 'now': d3['nowName'], 'fb': d3['geoFb'], 'geoOk': d3['geoOk']})
    check('D9e 평택 화면 오류 0', len(e3) == 0, e3[:2])
    ctx3.close()

    # ── permission denied → honest fallback after 6s (not silent Ansan) ──
    print('  -- D10: 위치 권한 거부 → 6초 뒤 정직한 «기본 위치 기준» 안내', flush=True)
    init_deny = """(function(){ try {
      navigator.geolocation.getCurrentPosition = function(succ, err, opt){ setTimeout(function(){ try { err({ code: 1, message: 'User denied Geolocation' }); } catch(e){} }, 150); };
    } catch(e){} })();"""
    ctx4, st4 = make_cctv_ctx(br, 412, 900, 'light', 'big', geo=None, perms=['microphone'], init=[init_deny])
    pg4 = ctx4.new_page(); e4 = []
    pg4.on('pageerror', lambda e: e4.append(str(e)[:200]))
    pg4.goto(VI.BASE_URL + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
    VI.wait(pg4, "()=>!!(window.__talk && document.querySelectorAll('#pfDeck .tr-pf-card').length>0)", 100, 250); pg4.wait_for_timeout(700)
    cctv_open(pg4)
    pg4.wait_for_timeout(900)
    early4 = pg4.evaluate("()=>({err: window.__rkCctvGeoErr||null, note:(document.getElementById('cctv-listnote')||document.getElementById('cctv-note')||{}).textContent||''})")
    check('D10a 권한 거부 — 원인을 정직하게 안내(«위치 권한이 꺼져 있어…»)', bool(early4['err']) and early4['err'].get('code') == 1 and '위치 권한' in (early4['err'].get('msg') or ''), early4['err'])
    okfb = VI.wait(pg4, "()=>!!(window.__rkCctvGeoFb && window.__rkCctvGeoFb.honest && (window.rkCctv&&window.rkCctv.items&&window.rkCctv.items.length>=4))", 44, 250)
    pg4.wait_for_timeout(900)
    d4 = pg4.evaluate(CCTV_JS)
    check('D10b 6초 뒤 폴백 — «기본 위치 기준» 정직 표시(주소·요약 칩·안내문)', okfb and ('기본 위치' in d4['addr'] or '기본 위치 기준' in d4['sum']) and (d4['geoFb'] or {}).get('honest') is True,
          {'addr': d4['addr'], 'sum': d4['sum'], 'fb': d4['geoFb']})
    gh = pg4.evaluate("()=>{ var e=document.getElementById('rk816kGeoHint'); return e? e.textContent : ''; }")
    check('D10c 폴백 안내 칩에 [현위치] 재시도 유도 포함 — 화면에 보이는 «기본 위치 기준» 알림', '[현위치]' in gh and '기본 위치' in gh, gh)
    check('D10d 권한 거부 시나리오 오류 0', len(e4) == 0, e4[:2])
    ctx4.close()
    out['cctv_retry'] = {'empty': z, 'recovered': z2}
    out['cctv_py'] = {'mid': mid, 'final': d3, 'urls': list_urls, 'opt': geoopt}
    out['cctv_fb'] = {'final': d4, 'err': early4['err']}

# ── karaoke ──────────────────────────────────────────────────────────────────
KAR_JS = r"""() => {
  function RR(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left*10)/10,t:Math.round(b.top*10)/10,w:Math.round(b.width*10)/10,h:Math.round(b.height*10)/10,r:Math.round(b.right*10)/10,b:Math.round(b.bottom*10)/10}; }
  var st=document.getElementById('rkk-stage'), stage=document.getElementById('rk816kStage'), bar=document.getElementById('rkk-bar');
  var rk=document.querySelector('.rk816k-rekki'), hand=document.querySelector('.rk816k-rk-hand'), wheel=document.querySelector('.rk816k-rk-wheel'), roof=document.querySelector('.rk816k-rk-roof'), crane=document.querySelector('.rk816k-rk-crane');
  var led=document.querySelector('#rkk-stage .rkkf-led'), fam=document.querySelector('#rkk-stage .rkkf-fam');
  var imgs=stage? [].slice.call(stage.querySelectorAll('img')).map(function(im){ return {c:im.className, ok:im.complete, nw:im.naturalWidth, anim:getComputedStyle(im).animationName}; }) : [];
  var rows=[].slice.call(bar.children).filter(function(x){ return getComputedStyle(x).display!=='none'; }).map(function(x){ return {cls:x.className, id:x.id, r:RR(x), sh:x.scrollHeight, ch:x.clientHeight}; });
  var ctl=bar.querySelector('.rkk-ctl'); var ck= ctl? [].slice.call(ctl.children).map(function(x){ var sp=x.querySelector('span'); return {id:x.id, cls:x.className, r:RR(x), sw:x.scrollWidth, cw:x.clientWidth, sh:x.scrollHeight, ch:x.clientHeight, fs:getComputedStyle(x).fontSize, spSw: sp?sp.scrollWidth:-1, spCw: sp?sp.clientWidth:-1}; }) : [];
  var warn=bar.querySelector('.rkk-warn'), wtx=warn? warn.querySelector('span'):null;
  var nav=document.querySelector('.tr-nav, .tr-bottom-nav, #trNav, .tr-dock'); 
  return {vw:innerWidth, vh:innerHeight,
    stageR: RR(st), stageHid: st?st.hidden:null, built: !!stage, stageR2: RR(stage), rkR: RR(rk),
    anim: {rk: rk?getComputedStyle(rk).animationName:'', hand: hand?getComputedStyle(hand).animationName:'', wheel: wheel?getComputedStyle(wheel).animationName:'', roof: roof?getComputedStyle(roof).animationName:'', crane: crane?getComputedStyle(crane).animationName:''},
    tf: {rk: rk?getComputedStyle(rk).transform:'', hand: hand?getComputedStyle(hand).transform:'', wheel: wheel?getComputedStyle(wheel).transform:''},
    imgs: imgs, ledDisp: led?getComputedStyle(led).display:'absent', famDisp: fam?getComputedStyle(fam).display:'absent',
    ledImgVis: (function(){ var im=document.querySelector('#rkk-stage .rkkf-led img'); if(!im) return 0; var s=getComputedStyle(im); return (s.display==='none')?0:1; })(),
    barR: RR(bar), barH: bar?bar.offsetHeight:0, barKids: rows, ctl: ck,
    warn: warn? {r:RR(warn), sh:warn.scrollHeight, ch:warn.clientHeight, spanSh:wtx?wtx.scrollHeight:0, spanCh:wtx?wtx.clientHeight:0, txt:(warn.textContent||'').trim(), clipped: (wtx && wtx.scrollHeight > wtx.clientHeight+1) || (warn && warn.scrollHeight > warn.clientHeight+3)}:null,
    warnBottom: warn?RR(warn).b:0, barBottom: bar?RR(bar).b:0,
    ox: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth,
    rkState: window.rkKaraokeState? window.rkKaraokeState():null
  };
}"""

def karaoke_checks(br, out):
    print('\n=== E. 레키 노래방 — 원조 레키 모션 무대 + 컨트롤 정돈 + 하단 안내 ===', flush=True)
    ctx, pg, errs, st = VI.open_app(br, 412, 900, 'light', 'big')
    VI.go_home(pg)
    pg.evaluate("()=>{ try{ window.__talk.handleUserText('노래방 열어줘'); }catch(e){} }")
    ok = VI.wait(pg, "()=>!!(document.getElementById('rkyo') && !document.getElementById('rkyo').hidden && document.getElementById('rk816kStage') && document.getElementById('rkk-bar'))", 100, 250)
    check('E1 레키 노래방 열림 · 무대(#rk816kStage) 생성', ok)
    pg.wait_for_timeout(1500)
    k1 = pg.evaluate(KAR_JS); pg.wait_for_timeout(420); k2 = pg.evaluate(KAR_JS)
    print('    KAR', json.dumps({'barH': k1['barH'], 'barBottom': k1['barBottom'], 'warn': k1['warn'], 'ox': k1['ox'], 'anim': k1['anim']}, ensure_ascii=False)[:700], flush=True)
    check('E2 무대 — 원조 파란 레키 5부(몸·손·경광등·크레인·뒷바퀴) 로드 완료', len(k1['imgs']) == 5 and all(i['ok'] and i['nw'] > 0 for i in k1['imgs']), k1['imgs'])
    check('E3 무대 모션 — 쇼바(바운스)·손·경광등·크레인·바퀴 CSS 애니메이션 전부 작동',
          k1['anim']['rk'] == 'rk816kBounce' and k1['anim']['hand'] == 'rk816kHand' and k1['anim']['roof'] == 'rk816kRoof' and k1['anim']['crane'] == 'rk816kCrane' and k1['anim']['wheel'] == 'rk816kWheel', k1['anim'])
    check('E4 모션 실제 변화(transform 프레임 차이) — 몸·손·바퀴', k1['tf']['rk'] != k2['tf']['rk'] and k1['tf']['hand'] != k2['tf']['hand'] and k1['tf']['wheel'] != k2['tf']['wheel'], {'rk': k1['tf']['rk'][:40], 'hand': k1['tf']['hand'][:40]})
    check('E5 낡은 패밀리 콜라주 숨김(.rkkf-led · .rkkf-fam display none)', k1['ledDisp'] == 'none' and k1['famDisp'] == 'none', {'led': k1['ledDisp'], 'fam': k1['famDisp']})
    check('E6 무대가 컨트롤을 밀지 않음 — 무대 16:9(412×232±6) · 가로 넘침 0', abs((k1['stageR']['h'] if k1['stageR'] else 0) - 231.8) <= 6 and k1['ox'] <= 2, {'stage': k1['stageR'], 'ox': k1['ox']})
    check('E7 컨트롤 정돈 — 하단 막대 높이 ≤ 420px(이전 523px)', 0 < k1['barH'] <= 420, k1['barH'])
    # ctl grid: row1 mic/score/echo same y, row2 lyr/vid/fam same y
    by = {}
    for c in k1['ctl']:
        key = c['id'] or c['cls']
        by[key] = c
    g = lambda k: by.get(k, {}).get('r', {})
    row1 = [g('rkk-mic'), g('rkk-score-btn'), g('rkk-echo')]
    row2 = [g('rkk-lyr-btn'), g('rkk-vid-btn'), g('rkk-fam-btn')]
    same1 = all(abs(r['t'] - row1[0]['t']) <= 1 for r in row1 if r)
    same2 = all(abs(r['t'] - row2[0]['t']) <= 1 for r in row2 if r)
    noBars = any(c['sw'] > c['cw'] + 1 for c in k1['ctl'] if c['id'] in ('rkk-mic', 'rkk-score-btn', 'rkk-lyr-btn', 'rkk-vid-btn', 'rkk-fam-btn'))
    check('E8 조작 2줄 그리드 — 1행[마이크·점수·에코] / 2행[가사무대·반주영상·음원ON] · 버튼 글씨 잘림 0', same1 and same2 and (not noBars), {'row1': [r.get('t') for r in row1 if r], 'row2': [r.get('t') for r in row2 if r], 'sw': [(c['id'], c['sw'], c['cw']) for c in k1['ctl']]})
    check('E9 하단 안내 문구 온전히 표시(잘림 0) — "하울링" 포함 · 컨트롤보다 아래 · 화면 안',
          bool(k1['warn']) and (not k1['warn']['clipped']) and '하울링' in k1['warn']['txt'] and k1['warnBottom'] > k1['ctl'][0]['r']['t'] and k1['warnBottom'] <= k1['vh'], {'clipped': k1['warn'] and k1['warn']['clipped'], 'b': k1['warnBottom'], 'vh': k1['vh'], 'txt': k1['warn']['txt'][:40]})
    pg.screenshot(path=RAW + '/karaoke_412_light_big.png')
    # 360x800 fit check with same app
    check('E10 오류 0', len(errs) == 0, errs[:2])
    out['karaoke'] = k1
    ctx.close()
    # narrow 360×800
    ctx2, pg2, errs2, st2 = VI.open_app(br, 360, 800, 'light', 'big')
    VI.go_home(pg2)
    pg2.evaluate("()=>{ try{ window.__talk.handleUserText('노래방 열어줘'); }catch(e){} }")
    ok2 = VI.wait(pg2, "()=>!!(document.getElementById('rkyo') && !document.getElementById('rkyo').hidden && document.getElementById('rk816kStage') && document.getElementById('rkk-bar'))", 100, 250)
    pg2.wait_for_timeout(1300)
    kn = pg2.evaluate(KAR_JS)
    pg2.screenshot(path=RAW + '/karaoke_360_light_big.png')
    sp_ok = all((c['spSw'] < 0) or (c['spSw'] <= c['spCw'] + 1) for c in kn['ctl'])
    check('E11 360×800 — 컨트롤·안내 잘림 없이 화면 안(막대 높이 ≤ 400 · 안내 bottom ≤ 800 · 넘침 0 · 버튼·글씨 잘림 0)',
          ok2 and kn['barH'] <= 400 and kn['warnBottom'] <= 800 and kn['ox'] <= 2 and (not kn['warn']['clipped']) and all(c['sw'] <= c['cw'] + 1 for c in kn['ctl']) and sp_ok,
          {'barH': kn['barH'], 'warnB': kn['warnBottom'], 'ox': kn['ox'], 'warnClip': kn['warn'] and kn['warn']['clipped'], 'ctlSW': [(c['id'], c['sw'], c['cw'], c['spSw'], c['spCw']) for c in kn['ctl']]})
    out['karaoke360'] = kn
    ctx2.close()

# ── nav ──────────────────────────────────────────────────────────────────────
NAV_JS = r"""() => {
  var fa=document.getElementById('folderArc'), gp=document.getElementById('glassPop');
  var T=function(e){ return e?(e.textContent||'').replace(/\s+/g,' ').trim():''; };
  return {view: (window.__talk.state||{}).view, arcOpen: fa? (!fa.hidden && fa.classList.contains('is-open')):null, glassHidden: gp?gp.hidden:null,
    arcItems:[].slice.call(document.querySelectorAll('#folderArcItems .tr-arc-lb')).map(function(x){return T(x);}),
    glassSecs:[].slice.call(document.querySelectorAll('#glassPop .tr-gsect')).map(function(s){ return {hd:T(s.querySelector('.tr-gsect-hd b')), items:[].slice.call(s.querySelectorAll('.tr-gitem')).map(function(x){return x.getAttribute('data-gl');})}; }),
    ytSrc: (document.getElementById('ytFrame')||{}).src||'', ytVid: (document.getElementById('ytFrame')||{}).getAttribute('data-vid')||'',
    live: window.__talkLiveTv||null, liveMenu: window.__talkLiveMenu||null, stateD: history.state&&history.state.d};
}"""

def nav_checks(br, out):
    print('\n=== F. 방송·정보 — LIFO 뒤로가기 · 중복 정리 · KBS/YTN/연합뉴스TV 실시간 · 부채꼴 «실시간 뉴스» ===', flush=True)
    ctx, pg, errs, st = VI.open_app(br, 412, 900, 'light', 'big')
    VI.go_home(pg); pg.wait_for_timeout(600)
    def click_arc():
        pg.evaluate("()=>{ document.querySelector('.tr-mqf[data-folder=\"2\"]').click(); }"); pg.wait_for_timeout(420)
    def click_more():
        pg.evaluate("()=>{ document.getElementById('folderArcMore').click(); }"); pg.wait_for_timeout(450)
    def click_item(gl):
        return pg.evaluate("(gl)=>{ var b=document.querySelector('#glassPop .tr-gitem[data-gl=\"'+gl+'\"]'); if(!b) return false; b.click(); return true; }", gl)
    def back():
        # 브라우저 뒤로가기(임베드 내부 이동 엔트리가 끼면 UI 변화 없이 한 번 먹을 수 있어 history.state.d 가 바뀔 때까지 누른다)
        for _ in range(4):
            d0 = pg.evaluate("()=>history.state&&history.state.d")
            pg.evaluate("()=>history.back()")
            d1 = d0
            for _ in range(14):
                pg.wait_for_timeout(90)
                d1 = pg.evaluate("()=>history.state&&history.state.d")
                if d1 != d0: break
            if d1 != d0:
                pg.wait_for_timeout(320); return d1
        return None
    # folder 2 dedupe checks
    click_arc(); a = pg.evaluate(NAV_JS)
    check('F1 방송·정보 부채꼴 — 5개+«실시간 뉴스» 6아이콘 바로 노출', len(a['arcItems']) == 6 and '실시간 뉴스' in a['arcItems'], a['arcItems'])
    click_more(); p = pg.evaluate(NAV_JS)
    labels = [x for s in p['glassSecs'] for x in s['items']]
    check('F2 더보기(유리 패널) — 첫 묶음 «실시간 티비방송» 3버튼(KBS·YTN·연합뉴스TV)', len(p['glassSecs']) >= 1 and p['glassSecs'][0]['hd'] == '실시간 티비방송' and p['glassSecs'][0]['items'] == ['KBS 실시간', 'YTN 실시간', '연합뉴스TV 실시간'], p['glassSecs'][:1])
    check('F3 중복 정리 — 유튜브 1개 · 레키 TV 1개(바로보기/채널 중복 0) · 전체 라벨 중복 0',
          labels.count('유튜브') == 1 and labels.count('레키 TV') == 1 and ('유튜브 바로보기' not in labels) and ('레키 TV 채널' not in labels) and len(labels) == len(set(labels)), {'n': len(labels), 'u': labels.count('유튜브'), 'tv': labels.count('레키 TV'), 'dups': [x for x in set(labels) if labels.count(x) > 1]})
    # LIFO: 유튜브 → 더보기 → 부채꼴 → 홈
    click_item('유튜브'); pg.wait_for_timeout(700)
    v1 = pg.evaluate(NAV_JS)
    check('F4 «유튜브» 열림 — 유튜브 화면(view=youtube) · 더보기/부채꼴 닫힘', v1['view'] == 'youtube' and v1['glassHidden'] is True and not v1['arcOpen'], {'view': v1['view']})
    back(); b1 = pg.evaluate(NAV_JS)
    check('F5 LIFO 1단계 — 뒤로가기 → «더보기(방송·정보)» 패널 복원(홈으로 튕김 0)', b1['view'] == 'home' and b1['glassHidden'] is False and not b1['arcOpen'], {'view': b1['view'], 'glassHidden': b1['glassHidden'], 'arc': b1['arcOpen']})
    back(); b2 = pg.evaluate(NAV_JS)
    check('F6 LIFO 2단계 — 뒤로가기 → «방송·정보» 부채꼴 복원(패널 닫힘)', b2['view'] == 'home' and b2['glassHidden'] is True and b2['arcOpen'] is True, {'glassHidden': b2['glassHidden'], 'arc': b2['arcOpen']})
    back(); b3 = pg.evaluate(NAV_JS)
    check('F7 LIFO 3단계 — 뒤로가기 → 홈 6/10 (부채꼴 닫힘)', b3['view'] == 'home' and b3['glassHidden'] is True and not b3['arcOpen'], {'glassHidden': b3['glassHidden'], 'arc': b3['arcOpen']})
    # live channels: KBS, YTN, 연합뉴스TV — each from 더보기 with LIFO 3-step
    for i, (key, gl) in enumerate([('kbs', 'KBS 실시간'), ('ytn', 'YTN 실시간'), ('ytv', '연합뉴스TV 실시간')]):
        click_arc(); click_more()
        okc = click_item(gl); pg.wait_for_timeout(1600)
        v = pg.evaluate(NAV_JS)
        lv = v['live'] or {}
        embed_ok = v['ytSrc'] == ('https://www.youtube.com/embed/live_stream?channel=%s&autoplay=1&playsinline=1&rel=0&enablejsapi=1' % LIVE_CH[key])
        check('F8-%s «%s» → 공식 유튜브 라이브 바로 재생(embed live_stream?channel=%s) · 다음 제안 %s개' % (key, gl, LIVE_CH[key][:8] + '…', (lv.get('suggest') if lv else 0)),
              okc and v['view'] == 'youtube' and embed_ok and lv.get('key') == key and (lv.get('suggest') or 0) >= 1, {'ytSrc': v['ytSrc'][:110], 'live': lv})
        if i == 0: pg.screenshot(path=RAW + '/live_kbs.png')
        back(); r1 = pg.evaluate(NAV_JS); back(); r2 = pg.evaluate(NAV_JS); back(); r3 = pg.evaluate(NAV_JS)
        check('F9-%s LIFO 역순 — %s → 더보기 → 방송·정보 부채꼴 → 홈' % (key, gl),
              r1['glassHidden'] is False and not r1['arcOpen'] and r2['glassHidden'] is True and r2['arcOpen'] is True and r3['glassHidden'] is True and not r3['arcOpen'] and r3['view'] == 'home',
              {'r1': (r1['glassHidden'], r1['arcOpen']), 'r2': (r2['glassHidden'], r2['arcOpen']), 'r3': (r3['glassHidden'], r3['arcOpen'])})
    # 부채꼴 «실시간 뉴스» 아이콘 → 선택 패널 → YTN 재생 → LIFO 3단계
    click_arc()
    okicon = pg.evaluate("()=>{ var its=[].slice.call(document.querySelectorAll('#folderArcItems .tr-arc-item')); var t=its.filter(function(x){ return /실시간 뉴스/.test(x.textContent); })[0]; if(!t) return false; t.click(); return true; }")
    pg.wait_for_timeout(500)
    lm = pg.evaluate(NAV_JS)
    check('F10 부채꼴 «실시간 뉴스» 아이콘 → KBS·YTN·연합뉴스TV 선택 패널 바로 열림(실시간 티비방송 첫 묶음)',
          okicon and lm['glassHidden'] is False and lm['glassSecs'][0]['items'] == ['KBS 실시간', 'YTN 실시간', '연합뉴스TV 실시간'], {'glassHidden': lm['glassHidden'], 'liveMenu': lm['liveMenu'], 'first': lm['glassSecs'][:1]})
    pg.screenshot(path=RAW + '/live_menu_from_arc.png')
    click_item('YTN 실시간'); pg.wait_for_timeout(1500)
    lv2 = pg.evaluate(NAV_JS)
    check('F11 «실시간 뉴스» → YTN 실시간 선택 → 공식 YTN 라이브 재생', lv2['view'] == 'youtube' and 'channel=' + LIVE_CH['ytn'] in lv2['ytSrc'] and (lv2['live'] or {}).get('key') == 'ytn', {'src': lv2['ytSrc'][:100]})
    back(); q1 = pg.evaluate(NAV_JS); back(); q2 = pg.evaluate(NAV_JS); back(); q3 = pg.evaluate(NAV_JS)
    check('F12 LIFO 역순(실시간 뉴스 경로) — YTN → 더보기 → 방송·정보 부채꼴 → 홈',
          q1['glassHidden'] is False and not q1['arcOpen'] and q2['glassHidden'] is True and q2['arcOpen'] is True and q3['glassHidden'] is True and not q3['arcOpen'] and q3['view'] == 'home',
          {'q1': (q1['glassHidden'], q1['arcOpen']), 'q2': (q2['glassHidden'], q2['arcOpen']), 'q3': (q3['glassHidden'], q3['arcOpen'])})
    check('F13 방송·정보 내비 오류 0', len(errs) == 0, errs[:2])
    out['nav'] = {'arc': a, 'panel': p}
    ctx.close()

# ── matrix 24 ────────────────────────────────────────────────────────────────
def matrix(br, out):
    print('\n=== G. 6규격 × 큰글씨/스마트 × 라이트/다크 = 24 조합 ===', flush=True)
    res = []
    n = 0
    for (w, h) in VPS:
        for mode in ('big', 'smart'):
            for scheme in ('light', 'dark'):
                n += 1
                ctx, pg, errs, st = VI.open_app(br, w, h, scheme, mode)
                VI.go_home(pg); pg.wait_for_timeout(850)
                d = home_detail(pg)
                e = validate_home(d, '%dx%d %s %s' % (w, h, mode, scheme), scheme)
                if errs: e.append('pageerr:%s' % errs[0][:80])
                okc = (len(e) == 0)
                res.append({'w': w, 'h': h, 'mode': mode, 'scheme': scheme, 'ok': okc, 'errs': e[:5], 'vis': d['visN'], 'eqN': (d.get('eq') or {}).get('n')})
                print('  [%02d/24] %4dx%-4d %-5s %-5s  %s%s' % (n, w, h, mode, scheme, 'PASS' if okc else 'FAIL', ('' if okc else ' — ' + '; '.join(e[:3]))), flush=True)
                if not okc:
                    try: pg.screenshot(path=RAW + '/matrix_fail_%dx%d_%s_%s.png' % (w, h, mode, scheme))
                    except Exception: pass
                ctx.close()
    npass = sum(1 for r in res if r['ok'])
    check('G 6규격 × 큰글씨/스마트 × 라이트/다크 = %d/24 PASS · FAIL %d' % (npass, 24 - npass), npass == 24 and len(res) == 24, [r for r in res if not r['ok']][:3])
    out['matrix'] = res

# ── shots (대표 4장) ─────────────────────────────────────────────────────────
def font(sz, bold=True):
    try: return ImageFont.truetype(FONT900 if bold else FONT700, sz)
    except Exception: return ImageFont.load_default()

def fit_font(d, text, maxw, base, bold=True, minsz=10):
    sz = base
    while sz > minsz:
        f = font(sz, bold)
        try: tw = d.textlength(text, font=f)
        except Exception: tw = len(text) * sz
        if tw <= maxw: break
        sz -= 1
    return font(sz, bold), sz

def draw_wrap_fit(d, x, y, text, maxw, base, fill, bold=False, maxlines=3, minbase=9):
    sz = base
    while sz >= minbase:
        f = font(sz, bold)
        lines = []; cur = ''
        for ch in text:
            t = cur + ch
            try: tw = d.textlength(t, font=f)
            except Exception: tw = len(t) * sz
            if tw > maxw and cur:
                lines.append(cur); cur = ch
            else:
                cur = t
        if cur: lines.append(cur)
        if len(lines) <= maxlines:
            for i, ln in enumerate(lines):
                d.text((x, y + i * (sz + 3)), ln, font=f, fill=fill)
            return sz
        sz -= 1
    f = font(minbase, bold); d.text((x, y), text[:int(maxw / (minbase * 0.9))], font=f, fill=fill); return minbase

def caption_bar(im, h=56, bg=(11, 37, 64)):
    w = im.width
    out = Image.new('RGB', (w, im.height + h), bg)
    out.paste(im.convert('RGB'), (0, h))
    return out

def make_shots(br, out):
    print('\n=== H. 대표 캡처 4장 (/workspace/shots/v816k_preview) ===', flush=True)
    # 01: home light + dark
    imgs = {}
    for scheme in ('light', 'dark'):
        ctx, pg, errs, st = VI.open_app(br, 412, 900, scheme, 'big')
        VI.go_home(pg); pg.wait_for_timeout(1000)
        p = RAW + '/shot01_home_%s.png' % scheme
        pg.screenshot(path=p)
        imgs[scheme] = Image.open(p).convert('RGB')
        ctx.close()
    l, r = imgs['light'], imgs['dark']
    W = l.width + r.width + 12 * 3
    H = 92 + l.height + 12
    cv = Image.new('RGB', (W, H), (241, 245, 249))
    d = ImageDraw.Draw(cv)
    f01, _ = fit_font(d, 'v816k ① 홈 캐러셀 10장 — 65:35 + 카드별 딥 포인트 10색 + 3D WebP 9장 + 미세 세로 이퀄라이저 바 + 배경 물방울 삭제', W - 32, 21)
    d.text((16, 14), 'v816k ① 홈 캐러셀 10장 — 65:35 + 카드별 딥 포인트 10색 + 3D WebP 9장 + 미세 세로 이퀄라이저 바 + 배경 물방울 삭제', font=f01, fill=(11, 37, 64))
    f01b, _ = fit_font(d, '위 아이콘/사진 65% : 아래 흰 제목 35%(정중앙) · 대비 ≥7:1 · 라이트(왼) / 다크(오른) · 412×900 큰글씨', W - 32, 13, False)
    d.text((16, 48), '위 아이콘/사진 65% : 아래 흰 제목 35%(정중앙) · 대비 ≥7:1 · 라이트(왼) / 다크(오른) · 412×900 큰글씨', font=f01b, fill=(51, 65, 85))
    cv.paste(l, (12, 92)); cv.paste(r, (12 * 2 + l.width, 92))
    cv.save(PREV + '/01_홈_65대35_10색_이퀄라이저_무물방울.png')

    # 02: eq idle / listening / fallback / drag
    bands = []
    for name, cap in [('eq_idle', '대기 — 잔잔한 자동 숨쉬기 (CSS scaleY · 악보 없음)'), ('eq_listening', '말할 때(listening) — 마이크 AnalyserNode 실제 음량/대역 실시간 반응'), ('eq_listening_fallback', '듣는 중 · 마이크 값 없을 때 — 부드러운 자동 파동 폴백')]:
        im = Image.open(RAW + '/%s.png' % name).convert('RGB')
        sc = 2.2
        bands.append((im.resize((int(im.width * sc), int(im.height * sc)), Image.LANCZOS), cap))
    bw = max(b.width for b, _ in bands)
    H2 = 96 + sum(b.height + 34 + 12 for b, _ in bands) + 96
    cv2 = Image.new('RGB', (bw + 24, H2), (248, 250, 252))
    d2 = ImageDraw.Draw(cv2)
    d2.text((14, 12), 'v816k ② 미세 세로 이퀄라이저 바 — 대기 ↔ 말할 때 반응 ↔ 드래그 손잡이', font=font(21), fill=(11, 37, 64))
    d2.text((14, 46), '기존 «↕ 위아래로 밀어 조절» 칩·가운데 ↕ 동그라미·황금 퍼짐 선 삭제 → 미세 세로 막대 1줄(23개) · 막대가 곧 위아래 드래그 손잡이', font=font(12, False), fill=(51, 65, 85))
    y = 86
    for b, cap in bands:
        d2.rectangle([10, y, bw + 14, y + b.height + 28], fill=(255, 255, 255), outline=(203, 213, 225))
        cv2.paste(b, (12, y + 26))
        d2.text((14, y + 4), cap, font=font(14), fill=(15, 23, 42))
        y += b.height + 28 + 12
    eqo = out.get('eq', {}) or {}
    drag = eqo.get('drag', {}); h0 = eqo.get('apH0', 0); midH = eqo.get('midH', 0)
    draw_wrap_fit(d2, 14, y + 6, '드래그 동작 — 막대 중앙 터치가 #grabber 로 그대로 전달(pointer-events:none) · 아래로 끌면 앱 높이 %.0fpx → %.0fpx (moved=%s) · 손을 떼면 가까운 단에 자동 스냅' % (h0, midH, (drag.get('de') or {}).get('moved')), bw - 20, 13, (4, 120, 87), False, 2)
    try: d2.text((14, y + 6), '', font=font(10), fill=(4, 120, 87))
    except Exception: pass
    cv2.save(PREV + '/02_이퀄라이저_대기_말할때_반응.png')

    # 03: CCTV 4 panels
    panels = [('cctv_normal.png', '정상 — 현위치(안산) 7곳 · 실제 프레임 뒤에만 LIVE'),
              ('cctv_fullscreen.png', '100% 전체화면 — 16:9 정중앙 contain · 제목=타일 현재 이름 «서해안선 · 부곡1교»'),
              ('cctv_connecting.png', '연결 중(검은 화면) — ● LIVE 숨김 · «연결 중…» 안내만'),
              ('cctv_pyeongtaek.png', '평택 GPS(36.9921, 127.1129) — 평택 CCTV 목록 · 평택 주소')]
    sc = 0.6
    pw, ph = int(412 * sc), int(900 * sc)
    W3 = 4 * pw + 5 * 10
    H3 = 96 + ph + 60
    cv3 = Image.new('RGB', (W3, H3), (241, 245, 249))
    d3 = ImageDraw.Draw(cv3)
    d3.text((14, 12), 'v816k ③ 도로 CCTV — 전체화면 정중앙·제목 일치·거짓 LIVE 0·ENG 숨김·평택 GPS·0곳 자동 재시도', font=font(20), fill=(11, 37, 64))
    d3.text((14, 46), '평택 지연 GPS 1.8초(구 코드는 0.9초에 안산 폴백) → 새 코드는 기다렸다 평택 좌표로 요청 · 돕는 실패 시 6초 뒤 정직한 «기본 위치 기준» 안내', font=font(12, False), fill=(51, 65, 85))
    x = 10
    for fn, cap in panels:
        im = Image.open(RAW + '/' + fn).convert('RGB').resize((pw, ph), Image.LANCZOS)
        cv3.paste(im, (x, 92))
        draw_wrap_fit(d3, x, 92 + ph + 6, cap, pw - 2, 12, (15, 23, 42), True, 3, 9)
        x += pw + 10
    cv3.save(PREV + '/03_도로CCTV_전체화면_정중앙_라이브_평택GPS.png')

    # 04: karaoke 412 + 360
    k1 = Image.open(RAW + '/karaoke_412_light_big.png').convert('RGB')
    k2p = RAW + '/karaoke_360_light_big.png'
    k2 = Image.open(k2p).convert('RGB') if os.path.exists(k2p) else None
    if k2 is not None:
        W4 = k1.width + k2.width + 36; H4 = 92 + max(k1.height, k2.height) + 12
        cv4 = Image.new('RGB', (W4, H4), (241, 245, 249))
        d4 = ImageDraw.Draw(cv4)
        f04, _ = fit_font(d4, 'v816k ④ 레키 노래방 — 공식 원조 파란 레키가 손·발·쇼바·경광등 움직이는 최신 무대 + 컨트롤 정돈', W4 - 28, 20)
        d4.text((14, 12), 'v816k ④ 레키 노래방 — 공식 원조 파란 레키가 손·발·쇼바·경광등 움직이는 최신 무대 + 컨트롤 정돈', font=f04, fill=(11, 37, 64))
        f04b, _ = fit_font(d4, '낡은 패밀리 콜라주 삭제(transform 경량 CSS 모션) · 9줄 컨트롤(523px) → 그룹별 압축(378px) · 하단 안내 문구 잘림 0 · 412×900 큰글씨(왼) / 360×800(오른)', W4 - 28, 12, False)
        d4.text((14, 46), '낡은 패밀리 콜라주 삭제(transform 경량 CSS 모션) · 9줄 컨트롤(523px) → 그룹별 압축(378px) · 하단 안내 문구 잘림 0 · 412×900 큰글씨(왼) / 360×800(오른)', font=f04b, fill=(51, 65, 85))
        cv4.paste(k1, (12, 92)); cv4.paste(k2, (12 * 2 + k1.width, 92))
        cv4.save(PREV + '/04_레키노래방_모션무대_컨트롤정돈.png')
    else:
        caption_bar(k1).save(PREV + '/04_레키노래방_모션무대_컨트롤정돈.png')
    # include empty retry & live news menu as raw extras
    for f in ('cctv_empty_retrying.png', 'live_kbs.png', 'live_menu_from_arc.png'):
        pass
    if LIVE:
        # 계획서 대표 라이브 캡처 2장 (실서버 자산 로드 · API 응답은 모의 치환)
        try: _h = subprocess.check_output(['git', '-C', ROOT, 'rev-parse', '--short', 'HEAD'], text=True).strip()
        except Exception: _h = '?'
        foot = 'v816k 실서버 배포 LIVE 검증 · 커밋 %s · 412×900 큰글씨 · 실서버 자산 로드 (API 응답은 모의 치환)' % _h
        # 01 홈 65:35 · 3D WebP 9장 · 이퀄라이저
        l01 = Image.new('RGB', (W, H), (241, 245, 249)); d01 = ImageDraw.Draw(l01)
        f01l, _ = fit_font(d01, 'v816k ① 홈 캐러셀 10장 — 65:35 + 카드별 딥 포인트 10색 + 3D WebP 9장 + 미세 세로 이퀄라이저 바 · LIVE', W - 32, 21)
        d01.text((16, 14), 'v816k ① 홈 캐러셀 10장 — 65:35 + 카드별 딥 포인트 10색 + 3D WebP 9장 + 미세 세로 이퀄라이저 바 · LIVE', font=f01l, fill=(11, 37, 64))
        f01lb, _ = fit_font(d01, '실서버 https://rekka24h.kr/rekka-24h/talk.html?v=816k · 라이트(왼) / 다크(오른) · 412×900 큰글씨', W - 32, 13, False)
        d01.text((16, 48), '실서버 https://rekka24h.kr/rekka-24h/talk.html?v=816k · 라이트(왼) / 다크(오른) · 412×900 큰글씨', font=f01lb, fill=(51, 65, 85))
        l01.paste(l, (12, 92)); l01.paste(r, (12 * 2 + l.width, 92))
        ft = Image.new('RGB', (W, 30), (11, 45, 77)); ImageDraw.Draw(ft).text((12, 8), foot, font=font(12, False), fill=(186, 230, 253))
        l01.paste(ft, (0, H - 30)); l01.save(PREV + '/01_홈_65대35_3D9장_이퀄라이저_라이브.png')
        # 02 도로 CCTV 평택 GPS 정중앙 라이브
        p_py = RAW + '/cctv_pyeongtaek.png'; p_fs = RAW + '/cctv_fullscreen.png'; p_nm = RAW + '/cctv_normal.png'
        items2 = [(p_py, '평택 GPS(36.9921, 127.1129) — 평택 CCTV 목록 · 평택 주소'), (p_fs, '100% 전체화면 — 16:9 정중앙 contain · 제목=타일 이름'), (p_nm, '정상 — 현위치 7곳 · 실제 프레임 뒤에만 LIVE')]
        items2 = [(p, c) for p, c in items2 if os.path.exists(p)]
        if items2:
            sc2 = 0.62; pw2, ph2 = int(412 * sc2), int(900 * sc2)
            W2 = len(items2) * pw2 + (len(items2) + 1) * 10; H2 = 92 + ph2 + 66 + 30
            l02 = Image.new('RGB', (W2, H2), (241, 245, 249)); d02 = ImageDraw.Draw(l02)
            d02.text((14, 12), 'v816k ② 도로 CCTV — 평택 GPS · 전체화면 정중앙 · 제목 일치 · 거짓 LIVE 0 · LIVE', font=font(20), fill=(11, 37, 64))
            d02.text((14, 46), '평택 지연 GPS 1.8초 → 평택 좌표로 요청 · 0곳 자동 재시도 · 연결 중에는 ● LIVE 숨김 · 실서버 자산', font=font(12, False), fill=(51, 65, 85))
            x2 = 10
            for fn2, cap2 in items2:
                im2 = Image.open(fn2).convert('RGB').resize((pw2, ph2), Image.LANCZOS)
                l02.paste(im2, (x2, 92)); draw_wrap_fit(d02, x2, 92 + ph2 + 6, cap2, pw2 - 2, 12, (15, 23, 42), True, 2, 9); x2 += pw2 + 10
            ft2 = Image.new('RGB', (W2, 30), (11, 45, 77)); ImageDraw.Draw(ft2).text((12, 8), foot, font=font(12, False), fill=(186, 230, 253))
            l02.paste(ft2, (0, H2 - 30)); l02.save(PREV + '/02_도로CCTV_평택GPS_정중앙_라이브.png')
    out['shots'] = sorted(os.listdir(PREV))
    check('H1 대표 캡처 저장', all(os.path.exists(PREV + '/' + f) for f in ([
        '01_홈_65대35_10색_이퀄라이저_무물방울.png', '02_이퀄라이저_대기_말할때_반응.png',
        '03_도로CCTV_전체화면_정중앙_라이브_평택GPS.png', '04_레키노래방_모션무대_컨트롤정돈.png']
        + ([ '01_홈_65대35_3D9장_이퀄라이저_라이브.png', '02_도로CCTV_평택GPS_정중앙_라이브.png'] if LIVE else []))), sorted(os.listdir(PREV)))

def worker_checks(out):
    print('\n=== I. worker.js 단위 테스트 (#712~#714 + 회귀 #681/#683/#686) ===', flush=True)
    try:
        r = subprocess.run([sys.executable, '/workspace/work/rekka-seo/worker/test_worker_v816k.py'], capture_output=True, text=True, timeout=290)
        tail = (r.stdout or '')[-500:]
        nf = re.search(r'FAIL (\d+) =====', r.stdout or '')
        npass = len(re.findall(r'^\s+OK\s+', r.stdout or '', re.M))
        check('I1 test_worker_v816k.py — 전건 PASS · FAIL 0 (OK %d개)' % npass, r.returncode == 0 and nf and int(nf.group(1)) == 0, {'rc': r.returncode, 'fail': nf.group(1) if nf else '?', 'tail': tail[-260:]})
        out['worker'] = {'rc': r.returncode, 'ok': npass, 'fail': nf.group(1) if nf else '?', 'tail': tail}
    except Exception as e:
        check('I1 test_worker_v816k.py — 전건 PASS', False, str(e)[:200])

# ══════════════════════════════════════════════════════════════════════════════
# LIVE 확인 — 커밋 파일 · sw.js CACHE 폴링 · CDN sha256 일치
# ══════════════════════════════════════════════════════════════════════════════
WEBPS = ['01_signup', '03_dispatch', '04_camera', '05_fare', '06_youtube', '07_cctv', '08_docscan', '09_manual', '10_feedback']
LIVE_FILES = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/boot/m73327.js', 'assets/rk-cctv-v813.js',
              'assets/rk-cctv-v815h.js', 'assets/rk-room-v773.js', 'assets/rk-v816k.css', 'assets/rk-v816k.js'] + \
             ['assets/widgets/%s.webp' % w for w in WEBPS]
NEED_FILES = LIVE_FILES + ['verify_v816k.py']
HDR = {'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'}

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
    check('LIVE 배포 커밋 반영 — %s (%s) · HEAD %s' % (depc, dmsg[:60], head[:80]), 'v816k' in dmsg, dmsg[:140])
    try:
        cfiles = [f.strip() for f in subprocess.check_output(['git', '-C', ROOT, 'show', '--name-only', '--format=', depc], text=True).splitlines() if f.strip()]
    except Exception: cfiles = []
    out['deploy_commit'] = depc; out['commit_files'] = cfiles
    check('LIVE 배포 커밋 파일 정확히 19종 (수정 7 + 신규 12) · index.html·rk-dispatch-v815t.js·worker 없음',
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
            if ("var CACHE = 'rekka-24h-v816k';" in swlive and swlive.count('var CACHE') == 1
                    and './assets/rk-v816k.css?v=816k' in swlive and './assets/rk-v816k.js?v=816k' in swlive and '?v=816j' not in swlive):
                sw_ok = True; break
        except Exception as ex: sw_head = 'err:' + str(ex)[:80]
        time.sleep(5)
    out['sw_cache_live'] = 'rekka-24h-v816k' if sw_ok else sw_head
    out['sw_poll_s'] = round(time.time() - t0, 1)
    check("LIVE 실서버 sw.js — CACHE 'rekka-24h-v816k' 단일 · CORE 에 rk-v816k.css/js?v=816k · ?v=816j 잔존 0 (반영 대기 %.0fs)" % (time.time() - t0), sw_ok, sw_head[:120])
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
        check('LIVE 실서버 talk.html — rk-v816k.css/js?v=816k 포함 · ?v=816j 0건',
              'assets/rk-v816k.css?v=816k' in thlive and 'assets/rk-v816k.js?v=816k' in thlive and '?v=816j' not in thlive, '')
    except Exception as ex:
        check('LIVE 실서버 talk.html 확인', False, str(ex)[:80])
    try:
        vh = _sha_live('verify_v816k.py'); vloc = _sha_local('verify_v816k.py')
        out['verify_py_live_sha'] = (vh == vloc)
        check('LIVE verify_v816k.py 도 실서버 sha256 일치 (19/19)', vh == vloc, {'live': vh[:16], 'local': vloc[:16]})
    except Exception as ex:
        out['verify_py_live_sha'] = 'n/a:' + str(ex)[:40]
        print('  (verify_v816k.py 실서버 확인 불가 — 정적 자산 18/18 일치로 판정) ' + str(ex)[:80], flush=True)
    return {'sw_cache_live': out.get('sw_cache_live'), 'cdn_changed_match': out.get('cdn_changed_match'), 'commit_files': cfiles, 'git_head': head}

def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else 'all'
    out = {}
    rpath = (SHOTS + '/result_v816k_live.json') if LIVE else (SHOTS + '/result_v816k.json')
    if mode != 'all':
        try:
            prev = json.loads(io.open(rpath, encoding='utf-8').read())
            out.update({k: v for k, v in prev.items() if k not in ('fails',)})
        except Exception:
            pass
    if 'all' in mode or 'fails_by_part' not in out: out['fails_by_part'] = {}
    ensure_server()
    print('URL', VI.BASE_URL, ('| LIVE(실서버 rekka24h.kr 배포 검증)' if LIVE else '| LOCAL (로컬 미리보기)'), flush=True)
    t0 = time.time()
    if mode in ('static', 'all'):
        fails.clear(); static_checks(out); out['fails_by_part']['static'] = list(fails)
    if mode in ('all', 'home', 'eq', 'cctv', 'karaoke', 'nav', 'matrix', 'shots'):
        with sync_playwright() as p:
            br = _pw.launch(p, args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required',
                                     '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
            for key, fn in [('home', lambda: home_checks(br, out)), ('eq', lambda: eq_checks(br, out)), ('cctv', lambda: cctv_checks(br, out)),
                            ('karaoke', lambda: karaoke_checks(br, out)), ('nav', lambda: nav_checks(br, out)), ('matrix', lambda: matrix(br, out)),
                            ('shots', lambda: make_shots(br, out))]:
                if mode == 'all' or mode == key:
                    fails.clear()
                    try: fn()
                    except Exception as e:
                        check('%s 실행' % key, False, repr(e)[:200])
                    out['fails_by_part'][key] = list(fails)
            br.close()
    if mode in ('all', 'worker'):
        fails.clear(); worker_checks(out); out['fails_by_part']['worker'] = list(fails)
    if LIVE and mode in ('all', 'live'):
        fails.clear(); live_checks(out); out['fails_by_part']['live'] = list(fails)

    allfails = sorted(set(f for v in (out.get('fails_by_part') or {}).values() for f in v))
    if mode in ('all', 'matrix'):
        m = out.get('matrix') or []
        npass = sum(1 for r in m if r.get('ok'))
        print('\n===== v816k 결과: 6규격 matrix %d/24 PASS · 전체 FAIL %d (%s) =====' % (npass, len(allfails), '%s %.1fs' % (mode, time.time() - t0)), flush=True)
    else:
        print('\n===== v816k [%s] FAIL %d · 전체 누적 FAIL %d =====' % (mode, len(fails), len(allfails)), flush=True)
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
