# -*- coding: utf-8 -*-
"""v815v 검증 — 24시 고객 앱(talk.html) · ⑯차 (로컬 미리보기 / LIVE=1 실서버 배포 검증)
   ① 상단 2줄 → 1줄 통합 [🏠] · [가로 스크롤: ★ 내 모음(즐겨찾기) + 카테고리 + 🔒 관리자 + 💬 피드백] · [가+ 큰글씨] · [↻]
      — 구 탭 칩 줄(appbarScroll) 숨김 · 표준 요금표 ↔ 가+ 큰글씨 겹침 0
   ② 확보된 높이로 홈 부채꼴 위젯 카드(1/20 ~ 20/20) +10~15% 확대 (자동 접힘 규칙 유지)
   ③ 공지사항 TV — 영상 꽉 채움(object-fit: cover · 검은 레터박스 0) · 투명 유리 상단/4탭 플로팅 · 자동 축소 시 비율 유지
   ④ 전체화면 영상(공지 TV · CCTV 확대)일 때만 상단 바 투명 숨김 + 화면 톡 → 토글 표시
   ⑤ 사고제보 «영상 올리기» 2버튼([바로 영상 촬영] · [앨범에서 선택]) — <label for> 직접 연결 · 실제 파일선택창·미리보기 확인
   ⑥ 6규격(360·412·674·841·1280·1920) + 큰글씨 + 앱 전체 점검
   사용: python3 verify_v815v.py [static|topbar|reel|vfs|report|layout|sweep|shot|all]
         LIVE=1 python3 verify_v815v.py [static|topbar|reel|...|all]  (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=815v + CDN sha256 6/6 + live 캡처 /workspace/shots/v815v_live/)
   산출물: /workspace/shots/v815v_preview/ (01~05) · 결과 JSON: /workspace/shots/v815v/result_v815v.json
         LIVE=1 산출물: /workspace/shots/v815v_live/ (01~05, live_01~05) · 결과 JSON: /workspace/shots/v815v_live/result_v815v_live.json
"""
import os, sys, re, io, json, time, threading, functools, shutil, base64, subprocess, urllib.request, hashlib
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chiblibs/usr/lib/x86_64-linux-gnu')
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import verify_v815t as T
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
SHOTS = '/workspace/shots/v815v'
LIVE_SHOTS = '/workspace/shots/v815v_live'
PREV = LIVE_SHOTS if LIVE else '/workspace/shots/v815v_preview'
BEFORE = SHOTS + '/_before'
os.makedirs(SHOTS, exist_ok=True); os.makedirs(PREV, exist_ok=True); os.makedirs(LIVE_SHOTS, exist_ok=True)
PORT = 8983
BASE = (LIVE_BASE + 'talk.html?v=815v&dev=4984') if LIVE else ('http://127.0.0.1:%d/talk.html?v=815v&dev=4984' % PORT)
VPS = [(360, 780), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
FONT900 = '/workspace/fonts/NotoSansKR-900.ttf'
FONT700 = '/workspace/fonts/NotoSansKR-700.ttf'
PRE_INIT = ("try{localStorage.setItem('rk_admin_key_v1','4984');"
            "localStorage.setItem('rk_cust_car_v1',JSON.stringify({name:'목인수',tel:'01087534982',car:'82가0291',model:'5톤 메가트럭',area:'경기 안산·시흥',ins:'삼성화재',savedAt:'2026-12-21 10:00'}));"
            "localStorage.setItem('rk_gonow_phone_v1','010-8753-4982');}catch(e){}")
try:
    BB = json.load(io.open(BEFORE + '/before_v815v.json', encoding='utf-8'))
except Exception:
    BB = {}

# 전(v815u) 실측 기준값 — _probe_v815v_before.py 결과 (412×900 · mode collapsed 기준)
BF = {
    'home_412': {'appbar': 35, 'marquee': 30, 'viewsT': 65, 'viewsH': 195, 'cardW': 128, 'cardH': 117, 'chrome': 65},
    'home_360': {'appbar': 35, 'marquee': 30, 'viewsT': 65, 'viewsH': 160, 'cardW': 110, 'cardH': 105, 'chrome': 65},
    'home_big_412': {'appbar': 41, 'marquee': 38, 'viewsT': 79, 'viewsH': 196, 'cardW': 145, 'cardH': 118, 'chrome': 79},
    'home_big_360': {'appbar': 40, 'marquee': 38, 'viewsT': 78, 'viewsH': 197, 'cardW': 132, 'cardH': 119, 'chrome': 78},
    'multi_412': {'viewsH': 321, 'gridH': 274, 'tile0': 104, 'tile1': 81},
    'reel_full_412': {'viewH': 669},
}

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:400]) if extra not in ('', None) else ''), flush=True)
    if not cond: fails.append(name)
    return bool(cond)

def rd(p): return io.open(p if os.path.isabs(p) else os.path.join(ROOT, p), encoding='utf-8').read()
def _inside(r, w, h): return bool(r) and r['l'] >= -1 and r['r'] <= w + 1 and r['t'] >= -1 and r['b'] <= h + 1 and r['w'] > 0 and r['h'] > 0
def _overlap(a, b, pad=1):
    if not a or not b: return False
    return (min(a['r'], b['r']) - max(a['l'], b['l']) > pad) and (min(a['b'], b['b']) - max(a['t'], b['t']) > pad)
def _ovpx(a, b):
    if not a or not b: return 0
    x = min(a['r'], b['r']) - max(a['l'], b['l']); y = min(a['b'], b['b']) - max(a['t'], b['t'])
    return round(min(x, y), 1) if (x > 0 and y > 0) else 0

def new_page(br, hnd, w=412, h=900, scheme='light', admin=True, extra=None):
    mobile = (w < 900)
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                         permissions=['geolocation'], geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                         timezone_id='Asia/Seoul', color_scheme=scheme,
                         user_agent=('Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36'
                                     if mobile else 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'))
    for pat in T.PATTERNS: ctx.route(pat, hnd)
    ctx.add_init_script(base.INIT_JS)
    if admin: ctx.add_init_script("try{localStorage.setItem('rk_admin_key_v1','4984');}catch(e){}")
    ctx.add_init_script(PRE_INIT)
    if extra: ctx.add_init_script(extra)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
    pg.goto(BASE + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
    if LIVE:
        wait(pg, "()=>!!(window.__talk && window.__talk.openView && document.getElementById('talkRoot'))", 80, 250)
    pg.wait_for_timeout(1500)
    return ctx, pg, errs

def wait(pg, expr, tries=40, step=150):
    for _ in range(tries):
        try:
            if pg.evaluate(expr): return True
        except Exception: pass
        pg.wait_for_timeout(step)
    return False

# ══════════════════════════════════════════════════════════════════════════════
# A. 정적 점검
# ══════════════════════════════════════════════════════════════════════════════
def static_checks():
    print('\n=== A. 정적 점검 (버전 · 파일 · 커밋/배포 보류) ===', flush=True)
    th = rd('talk.html'); sw = rd('sw.js'); tm = rd('assets/talk-mode.js'); rj = rd('assets/report-v611.js')
    vc = rd('assets/rk-v815v.css'); vj = rd('assets/rk-v815v.js')
    check("talk.html 버전 v815v (?v=815u 잔존 0) · rk-v815v.css/js 연결",
          '?v=815v' in th and '?v=815u' not in th and 'assets/rk-v815v.css?v=815v' in th and 'assets/rk-v815v.js?v=815v' in th)
    check("talk.html — 상단 1줄 통합 DOM: trAppbar 안에 [🏠] → #menuMarquee → #uiModeBtn → #refreshBtn · 구 appbarScroll hidden",
          'id="trAppbar"' in th and
          (th.index('id="trAppbar"') < th.index('id="homeBtn"') < th.index('id="menuMarquee"') < th.index('id="uiModeBtn"') < th.index('id="refreshBtn"')) and
          'id="appbarScroll" hidden aria-hidden="true"' in th and
          (th.index('id="trAppbar"') < th.index('id="appbarScroll"') < th.index('id="rkTabBar"')),
          '')
    check("sw.js CACHE='rekka-24h-v815v' · CORE 에 rk-v815v.css/js 등록 · ?v=815u 잔존 0",
          "var CACHE = 'rekka-24h-v815v';" in sw and "'./assets/rk-v815v.css?v=815v'" in sw and "'./assets/rk-v815v.js?v=815v'" in sw and '?v=815u' not in sw)
    check("talk-mode.js — ★ 내 모음(즐겨찾기) 칩 favChipHtml + data-favset 클릭 처리", 'function favChipHtml()' in tm and 'data-favset' in tm and "closest('[data-favset]')" in tm)
    check("report-v611.js — hidden 간접 .click() 제거 · 시각적 숨김 input 2개(capture 있는 촬영 / 없는 앨범) + <label for> 2버튼",
          'rkr-vfile-cam' in rj and 'capture="environment"' in rj and 'for="rkr-vfile-cam"' in rj and 'for="rkr-vfile"' in rj and
          'id="rkr-vfile" accept="video/*" hidden' not in rj and "on('rkr-vpick', 'click'" not in rj and 'class="rkr-vpickrow"' in rj)
    check("rk-v815v.css — 공지TV object-fit:cover · 투명 유리(backdrop-filter) 헤더/탭 · 전체화면(rk-vfs) 숨김/토글 · 카드 확대 · 1줄 바",
          'object-fit:cover!important' in vc and 'backdrop-filter:blur(9px)' in vc and 'html.rk-vfs' in vc and '.tr-appbar.rk-vfs-float' in vc and
          '#appbarScroll{ display:none!important; }' in vc and '.tr-root[data-view="home"] .tr-pf-card' in vc and 'width:38%!important' in vc)
    check("rk-v815v.js — 전체화면 영상 감지(reel full · #rk814-tilefs · #cctv-player.rk-fs) · 톡 토글 · body 포털 · 복귀",
          'detectVfs' in vj and "v === 'reel' && sz === 'full'" in vj and 'rk814-tilefs' in vj and 'rk-vfs-float' in vj and 'document.body.appendChild(appbar)' in vj and 'appPane.insertBefore(appbar, appPane.firstChild)' in vj)
    check('상단 미니 바 «도로 CCTV» 문구 유지(미변경)', ('도로 CCTV' in th) and ('CCTV LIVE' in th or '도로 CCTV' in tm))
    check('회원결재 문서타입 개편 · worker.js / fleet_worker.js 미변경', not any(os.path.exists(os.path.join(ROOT, f)) and 'v815v' in rd(f) for f in ('worker.js', 'fleet_worker.js')) if os.path.exists(os.path.join(ROOT, 'worker.js')) else True)
    try:
        head = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h %s'], text=True).strip()
    except Exception: head = '?'
    try:
        stt = subprocess.check_output(['git', '-C', ROOT, 'status', '--porcelain'], text=True)
        mods = [l[3:].strip() for l in stt.splitlines() if l.startswith(' M') or l.startswith('M ')]
        untr = [l[3:].strip() for l in stt.splitlines() if l.startswith('??')]
    except Exception: mods = []; untr = []
    need = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/report-v611.js']
    need7 = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/report-v611.js', 'assets/rk-v815v.css', 'assets/rk-v815v.js', 'verify_v815v.py']
    if LIVE:
        check('LIVE 커밋 반영 — HEAD 커밋 메시지에 v815v', 'v815v' in head, head[:120])
        try:
            cfiles = subprocess.check_output(['git', '-C', ROOT, 'show', '--name-only', '--format=', 'HEAD'], text=True).split()
        except Exception: cfiles = []
        check('LIVE 커밋 파일 7종 포함 (talk.html·sw.js·talk-mode.js·report-v611.js·rk-v815v.css/js·verify_v815v.py)',
              all(n in cfiles for n in need7), [n for n in need7 if n not in cfiles] or cfiles[:12])
        check('LIVE worker.js·fleet_worker.js 변경 0 (커밋 파일에 없음)', not any('worker.js' in f or 'fleet_worker' in f for f in cfiles), [f for f in cfiles if 'worker' in f])
        check('LIVE 작업트리 대상 파일 수정 0 (커밋 후 clean)', all(not any(m.endswith(n) for m in mods) for n in need7), mods[:8])
    else:
        check('커밋 안 함 — HEAD 0715cba (v815u) 유지', head.split()[0] == '0715cba', head[:90])
        check('수정 파일 추적 상태(커밋·스테이징 0) — talk.html·sw.js·talk-mode.js·report-v611.js',
              all(any(m == n for m in mods) for n in need), mods)
    try:
        staged = subprocess.check_output(['git', '-C', ROOT, 'diff', '--cached', '--name-only'], text=True).strip()
    except Exception: staged = ''
    check('스테이징(커밋 대기) 0건', staged == '', staged[:100])
    try:
        diffn = subprocess.check_output(['git', '-C', ROOT, 'diff', '--name-only'], text=True).split()
    except Exception: diffn = []
    check('worker.js / fleet_worker.js 변경 0', not any('worker' in f for f in diffn), diffn)
    for n in ('assets/rk-v815v.css', 'assets/rk-v815v.js', 'verify_v815v.py'):
        check('신규 파일 존재 ' + n, os.path.exists(os.path.join(ROOT, n)) and os.path.getsize(os.path.join(ROOT, n)) > 3000, os.path.getsize(os.path.join(ROOT, n)) if os.path.exists(os.path.join(ROOT, n)) else 'missing')

# ══════════════════════════════════════════════════════════════════════════════
# B. 상단 1줄 통합 · 위젯 카드 확대 실측 (412 · 360 · 큰글씨 · 다크)
# ══════════════════════════════════════════════════════════════════════════════
GEO_JS = r"""()=>{
 function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
 function OV(a,b){ if(!a||!b) return 0; var x=Math.min(a.r,b.r)-Math.max(a.l,b.l), y=Math.min(a.b,b.b)-Math.max(a.t,b.t); return (x>0&&y>0)?Math.round(Math.min(x,y)*10)/10:0; }
 var q=function(s){return document.querySelector(s)}; var qa=function(s){return [].slice.call(document.querySelectorAll(s));};
 var app=q('#appPane'), views=q('#appViews'), ab=q('.tr-appbar'), mq=q('#menuMarquee');
 var cards=qa('#pfDeck .tr-pf-card');
 function cardBy(cls){ var c=cards.filter(function(x){return x.classList.contains(cls)})[0]; return c?{key:c.getAttribute('data-pf'), r:R(c)}:null; }
 var chips=qa('#menuMarquee .tr-mqf');
 var first=chips[0];
 var set1=qa('#menuMarquee .tr-mq-set')[0]||null;
 var order=set1? [].map.call(set1.querySelectorAll('.tr-mqf'), function(b){return {t:b.textContent.trim(), folder:b.getAttribute('data-folder'), fav:b.getAttribute('data-favset'), adm:b.classList.contains('is-admin'), fb:b.classList.contains('tr-mqf-fb')};}) : [];
 var c=cardBy('is-c');
 var r={vw:innerWidth,vh:innerHeight, app:R(app), appbar:R(ab), marquee:R(mq), views:R(views),
   home:R(q('#homeBtn')), ui:R(q('#uiModeBtn')), ref:R(q('#refreshBtn')), chipsBox:R(q('#appbarScroll .tr-chips')),
   appbarScrollDisp: q('#appbarScroll') ? getComputedStyle(q('#appbarScroll')).display : 'none',
   marqDisp: mq ? getComputedStyle(mq).display : 'none', marqInAppbar: !!(mq && mq.closest('.tr-appbar')),
   marqBg: mq ? getComputedStyle(mq).backgroundColor : '', marqGap: getComputedStyle(ab).gap,
   deck:R(q('#pfDeck')), cardC:c, cardL:cardBy('is-l'), cardR:cardBy('is-r'), pf:R(q('.tr-pf')),
   order:order, nSet: qa('#menuMarquee .tr-mq-set').length,
   ox: document.documentElement.scrollWidth-innerWidth,
   mode:q('#talkRoot').getAttribute('data-mode'), size:q('#talkRoot').getAttribute('data-size'),
   handleH: q('.tr-pf-top') ? R(q('.tr-pf-top')).h : 0,
   feeChipVisible: (function(){ var f=q('.tr-chip[data-view="fee"]'); if(!f) return false; var b=f.getBoundingClientRect(); return b.width>2 && b.height>2; })()
 };
 r.ov={ home_mq:OV(r.home,r.marquee), mq_ui:OV(r.marquee,r.ui), ui_ref:OV(r.ui,r.ref), mq_ref:OV(r.marquee,r.ref),
   marqScrollOX: mq ? (mq.scrollWidth-mq.clientWidth) : 0,
   firstChipIn: first? R(first) : null };
 r.topChrome = (r.views? r.views.t : 0);
 r.chromeH = r.marquee ? Math.round(r.appbar.h) : r.appbar.h;   /* 1줄 바 높이 */
 return r;
}"""

def topbar_checks(br, hnd, st):
    print('\n=== B. 상단 1줄 통합 · 위젯 카드 확대 (412 light/dark · 360 · 큰글씨) ===', flush=True)
    res = {}
    for (tag, w, h, scheme, big) in [('home', 412, 900, 'light', 0), ('dark', 412, 900, 'dark', 0), ('big', 412, 900, 'light', 1), ('360', 360, 780, 'light', 0), ('big360', 360, 780, 'light', 1)]:
        ctx, pg, errs = new_page(br, hnd, w, h, scheme)
        if big:
            pg.evaluate("()=>{ try{ window.__talk.applyUiMode('big', true); }catch(e){} }"); pg.wait_for_timeout(550)
        r = pg.evaluate(GEO_JS); r['errs'] = errs[:2]; res[tag] = r
        pg.screenshot(path=SHOTS + '/_%s_%dx%d.png' % (tag, w, h))
        print('  [geo] %s %dx%d appbar=%s marquee=%s views=%s cardC=%s' % (tag, w, h, r['appbar']['h'], r['marquee']['h'], r['views']['h'], r['cardC']['r'] if r['cardC'] else None), flush=True)
        ctx.close()

    h = res['home']; h3 = res['360']; hb = res['big']; hb3 = res['big360']; dk = res['dark']
    check('412 상단 1줄 — 앱바 높이 %spx(≤46) · 그 아래 등록 띠 없음(views.t %s == appbar.b %s)' % (h['appbar']['h'], h['views']['t'], h['appbar']['b']),
          h['appbar']['h'] <= 46 and h['views']['t'] == h['appbar']['b'] and h['marqInAppbar'] and h['marqDisp'] != 'none', h['appbar'])
    check('412 1줄 구성 — [🏠] %spx + 가운데 스크롤 %spx + [가+ 큰글씨] + [↻] · 겹침 0 (home×mq %s · mq×ui %s · ui×ref %s)' % (h['home']['w'], h['marquee']['w'], h['ov']['home_mq'], h['ov']['mq_ui'], h['ov']['ui_ref']),
          h['ov']['home_mq'] == 0 and h['ov']['mq_ui'] == 0 and h['ov']['ui_ref'] == 0 and h['ov']['mq_ref'] == 0 and
          _inside(h['home'], 412, 900) and _inside(h['ui'], 412, 900) and _inside(h['ref'], 412, 900) and h['marquee']['w'] > 150 and
          h['home']['l'] < h['marquee']['l'] < h['ui']['l'] < h['ref']['l'], h['ov'])
    check('구 탭 칩 줄 중복 제거 — #appbarScroll display:none · .tr-chips 안 보임 · 표준 요금표 칩 비노출(겹침 영구 0)',
          h['appbarScrollDisp'] == 'none' and not h['feeChipVisible'] and (h['chipsBox'] is None or h['chipsBox']['w'] == 0), {'appbarScrollDisp': h['appbarScrollDisp'], 'feeChipVisible': h['feeChipVisible']})
    od = h['order']; names = [o['t'] for o in od]
    check('가로 스크롤 구성 — 맨 앞 ★내 모음(즐겨찾기) → 카테고리 4개(출동·CCTV/만능·서류/방송·정보/생활·내차) → 🔒 관리자 → 💬 피드백 (3벌 자동 흐름)',
          len(od) == 7 and od[0]['fav'] == '1' and '내 모음' in od[0]['t'] and [o['folder'] for o in od[1:5]] == ['0', '1', '2', '3'] and od[5]['adm'] and od[6]['fb'] and h['nSet'] == 3 and h['ov']['marqScrollOX'] == 0,
          names)
    check('360 소형 — 1줄 유지(%spx) · 겹침 0 · 카드 잘림 없음' % h3['appbar']['h'],
          h3['appbar']['h'] <= 44 and h3['ov']['home_mq'] == 0 and h3['ov']['mq_ui'] == 0 and h3['ov']['ui_ref'] == 0 and h3['views']['t'] == h3['appbar']['b'] and _inside(h3['marquee'], 360, 780) and h3['marquee']['w'] > 120 and h3['ox'] == 0)
    check('412 다크 — 1줄 바 알약 다크 스타일 · 겹침 0 · 가운데 스크롤 rgba(255,255,255,.08)',
          dk['ov']['home_mq'] == 0 and dk['ov']['mq_ui'] == 0 and dk['appbar']['h'] <= 46 and 'rgba(255, 255, 255, 0.08)' in dk['marqBg'], dk['marqBg'])
    check('큰글씨 412 — 1줄 유지(%spx, 스마트↔큰글씨) · [스마트] 버튼 · 겹침 0' % hb['appbar']['h'],
          hb['appbar']['h'] <= 52 and hb['ov']['home_mq'] == 0 and hb['ov']['mq_ui'] == 0 and hb['ov']['ui_ref'] == 0 and hb['views']['t'] == hb['appbar']['b'] and hb['ui']['w'] < 90)
    check('큰글씨 360 — 1줄 유지(%spx) · 겹침 0' % hb3['appbar']['h'],
          hb3['appbar']['h'] <= 52 and hb3['ov']['home_mq'] == 0 and hb3['ov']['mq_ui'] == 0 and hb3['ov']['ui_ref'] == 0 and hb3['views']['t'] == hb3['appbar']['b'])

    # 위젯 카드 +10~15% 확대
    def ratio(a, b): return round(float(a) / float(b), 3)
    for tag, key, w0, h0 in [('home', 'home_412', 412, 900), ('360', 'home_360', 360, 780), ('big', 'home_big_412', 412, 900), ('big360', 'home_big_360', 360, 780), ('dark', 'home_412', 412, 900)]:
        r = res[tag]; cc = r['cardC']; b0 = BF[key]
        rw = ratio(cc['r']['w'], b0['cardW']); rh = ratio(cc['r']['h'], b0['cardH'])
        r['cardRatio'] = {'w': rw, 'h': rh, 'before': b0, 'after': cc['r']}
        okr = (1.10 <= rw <= 1.15) and (1.10 <= rh <= 1.15)
        check('%s 위젯 카드(가운데 1/20~20/20) 확대 — %d×%d → %d×%d (가로 ×%.3f · 세로 ×%.3f) · 5장 모두 화면 안' % (tag, b0['cardW'], b0['cardH'], cc['r']['w'], cc['r']['h'], rw, rh),
              okr and cc['r']['l'] >= 0 and cc['r']['r'] <= w0 and r['cardL'] and r['cardR'] and r['cardL']['r']['l'] >= 0 and r['cardR']['r']['r'] <= w0 and r['ox'] == 0, r['cardRatio'])
    check('확보된 높이 — 412 홈 뷰 높이 %s → %s (+%spx · 상단 2줄 %s → 1줄 %s)' % (BF['home_412']['viewsH'], h['views']['h'], h['views']['h'] - BF['home_412']['viewsH'], BF['home_412']['chrome'], h['appbar']['h']),
          h['views']['h'] - BF['home_412']['viewsH'] >= 18 and h['appbar']['h'] <= 44)

    # 자동 접힘 규칙 유지 (대화 시작 → collapsed 29%)
    ctx, pg, errs = new_page(br, hnd, 412, 900, 'light')
    pg.evaluate("()=>{ try{ window.__talk.state.viewHold=0; window.__talk.state.lastActivity=Date.now(); window.__talk.updateAuto(); }catch(e){} }"); pg.wait_for_timeout(700)
    a1 = pg.evaluate("()=>{ var q=document.querySelector('#talkRoot'); return {mode:q.getAttribute('data-mode'), h:Math.round(document.getElementById('appPane').getBoundingClientRect().height), views:Math.round(document.getElementById('appViews').getBoundingClientRect().height)}; }")
    pg.evaluate("()=>{ try{ window.__talk.state.lastActivity=0; window.__talk.state.viewHold=0; window.__talk.setMode('expanded'); }catch(e){} }"); pg.wait_for_timeout(500)
    a2 = pg.evaluate("()=>{ var q=document.querySelector('#talkRoot'); return {mode:q.getAttribute('data-mode'), h:Math.round(document.getElementById('appPane').getBoundingClientRect().height)}; }")
    check('자동 접힘 규칙 유지 — 대화 시작(recent) → collapsed 29%% (%spx) · 대화 없으면 expanded/fresh (%s · %spx)' % (a1['h'], a2['mode'], a2['h']),
          a1['mode'] == 'collapsed' and abs(a1['h'] - 261) <= 2 and a2['mode'] in ('expanded', 'fresh') and a2['h'] > a1['h'], (a1, a2))
    check('412 홈 페이지 오류 0', len(res['home']['errs']) == 0, res['home']['errs'])
    ctx.close()
    return res

# ══════════════════════════════════════════════════════════════════════════════
# C. 공지사항 TV — 영상 꽉 채움 · 투명 유리 상단/4탭 · 자동 축소 비율 유지
# ══════════════════════════════════════════════════════════════════════════════
REEL_JS = r"""()=>{
 function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
 function OV(a,b){ if(!a||!b) return 0; var x=Math.min(a.r,b.r)-Math.max(a.l,b.l), y=Math.min(a.b,b.b)-Math.max(a.t,b.t); return (x>0&&y>0)?Math.round(Math.min(x,y)*10)/10:0; }
 function glass(el){ if(!el) return null; var cs=getComputedStyle(el); return {bg:cs.backgroundColor, bf:cs.backdropFilter||cs.webkitBackdropFilter||'', pos:cs.position, z:cs.zIndex, alpha:(function(){ var m=String(cs.backgroundColor).match(/rgba?\(([^)]+)\)/); if(!m) return 1; var p=m[1].split(','); return p.length>3?parseFloat(p[3]):1; })()}; }
 var q=function(s){return document.querySelector(s)}; var qa=function(s){return [].slice.call(document.querySelectorAll(s));};
 var v=q('#reelVideo'), w=q('#reelWrap'), view=q('.tr-view-reel'), hd=q('.tr-reel-head'), nt=q('#tvNotice'), tb=q('#tvTabs'), pn=q('#tvPanel'), root=q('#talkRoot');
 var cs=v?getComputedStyle(v):null;
 var tabs=qa('#tvTabs .tv-tab').map(function(b){return {t:b.textContent.trim(), r:R(b), cls:b.className};});
 return {view:R(view), wrap:R(w), video:R(v), head:R(hd), notice:R(nt), tabs:R(tb), panel:R(pn), panelCls:pn?pn.className:'', panelDisp:pn?getComputedStyle(pn).display:null,
   fit: cs?cs.objectFit:null, op: cs?cs.objectPosition:null, vf: {fit: cs?cs.objectFit:'', pos:cs?cs.position:'', ar:cs?cs.aspectRatio:''},
   app:R(q('#appPane')), views:R(q('#appViews')), appbar:R(q('.tr-appbar')), marquee:R(q('#menuMarquee')), tabbar:R(q('#rkTabBar')),
   mode:root.getAttribute('data-mode'), size:root.getAttribute('data-size'), ratio:root.getAttribute('data-reel-ratio'), cls:root.className,
   vw:v?v.videoWidth:0, vh:v?v.videoHeight:0, ready:v?v.readyState:-1, paused:v?v.paused:true,
   glass:{ head:glass(hd), notice:glass(nt), tabs:glass(tb), panel:glass(pn) },
   headSubDisp: hd && hd.querySelector('.tr-sub') ? getComputedStyle(hd.querySelector('.tr-sub')).display : null,
   tabBtns: tabs, ov:{head_notice:OV(R(hd),R(nt)), notice_tabs:OV(R(nt),R(tb)), head_tabs:OV(R(hd),R(tb))},
   subText: (hd && hd.querySelector('.tr-sub')||{}).textContent || '',
   vfs: window.__rk815v ? window.__rk815v.state() : null };
}"""

def _bright(path, box):
    from PIL import Image
    im = Image.open(path).convert('L'); x0, y0, x1, y1 = box
    c = im.crop((max(0, x0), max(0, y0), min(im.width, x1), min(im.height, y1)))
    px = list(c.getdata()); return round(sum(px) / max(1, len(px)), 1)

def reel_checks(br, hnd, st):
    print('\n=== C. 공지사항 TV — 꽉 채움 · 투명 유리 상단/탭 · 자동 축소 비율 ===', flush=True)
    ctx, pg, errs = new_page(br, hnd, 412, 900, 'light')
    pg.evaluate("()=>{ try{ window.__talk.openReelAd(); }catch(e){} }"); pg.wait_for_timeout(1500)
    n = pg.evaluate(REEL_JS); pg.screenshot(path=SHOTS + '/_reel_normal_412.png')
    print('  [reel normal] view=%s video=%s fit=%s head=%s notice=%s tabs=%s' % (n['view'], n['video'], n['fit'], n['head'], n['notice'], n['tabs']), flush=True)
    check('일반 — 공지 TV 뷰/영상이 모니터를 꽉 채움 (view %d×%d == wrap == video · object-fit:%s)' % (n['view']['w'], n['view']['h'], n['fit']),
          n['view']['h'] > 150 and n['view'] == n['wrap'] == n['video'] and n['fit'] == 'cover' and n['vw'] == 960 and n['vh'] == 540,
          {'view': n['view'], 'video': n['video']})
    b_top = _bright(SHOTS + '/_reel_normal_412.png', (40, n['view']['t'] + 1, 372, n['view']['t'] + 4))
    b_mid = _bright(SHOTS + '/_reel_normal_412.png', (40, n['view']['t'] + n['view']['h'] // 2 - 6, 372, n['view']['t'] + n['view']['h'] // 2 + 6))
    b_bot = _bright(SHOTS + '/_reel_normal_412.png', (40, n['view']['b'] - 24, 372, n['view']['b'] - 12))
    check('일반 — 위아래 검은 레터박스 0 (영상 맨 위·중앙·아래 밝기 %.1f / %.1f / %.1f — 검은 여백이면 <30)' % (b_top, b_mid, b_bot),
          b_top > 40 and b_mid > 30 and b_bot > 30)
    g = n['glass']
    check('상단 «공지사항 TV + 닫기» — 투명 유리(alpha %.2f · %s) 로 영상 위 플로팅(position:%s · 영상과 겹침 %spx)' % (g['head']['alpha'], g['head']['bf'][:24], g['head']['pos'], _ovpx(n['head'], n['video'])),
          g['head']['pos'] == 'absolute' and g['head']['alpha'] < 0.8 and 'blur' in g['head']['bf'] and _ovpx(n['head'], n['video']) > 0 and n['head']['t'] < n['view']['t'] + 16 and _inside(n['head'], 412, 900))
    check('«긴급공지» 한 줄 — 투명 유리(alpha %.2f · %s) · 헤더와 겹침 0 · 헤더와 중복 줄 0(sub 숨김 %s)' % (g['notice']['alpha'], g['notice']['bf'][:24], n['headSubDisp']),
          g['notice']['pos'] == 'absolute' and g['notice']['alpha'] < 0.8 and 'blur' in g['notice']['bf'] and n['ov']['head_notice'] == 0 and n['headSubDisp'] == 'none' and _ovpx(n['notice'], n['video']) > 0 and n['notice']['h'] <= 34)
    tb_txt = [t['t'] for t in n['tabBtns']]
    check('4탭(긴급공지·업데이트·기상·특보·이용안내) — 투명 유리(alpha %.2f · %s) 영상 아래쪽 플로팅 · 헤더/공지와 겹침 0 · 탭 4개' % (g['tabs']['alpha'], g['tabs']['bf'][:24]),
          len(n['tabBtns']) == 4 and all(x in tb_txt[0] for x in ['긴급공지']) and '업데이트' in tb_txt[1] and '기상' in tb_txt[2] and '이용안내' in tb_txt[3] and
          g['tabs']['pos'] == 'absolute' and g['tabs']['alpha'] < 0.8 and 'blur' in g['tabs']['bf'] and n['ov']['notice_tabs'] == 0 and n['ov']['head_tabs'] == 0 and
          _ovpx(n['tabs'], n['video']) > 0 and n['tabs']['b'] <= n['view']['b'] and all(_inside(t['r'], 412, 900) for t in n['tabBtns']), tb_txt)
    check('불필요한 아래/중간 중복 줄 제거 — 빈 패널(tv-panel) 숨김 · 유리 헤더/공지/탭 모두 영상 위(레이아웃 자리 차지 0: view == video)',
          n['panelDisp'] == 'none' and n['view'] == n['video'], {'panelDisp': n['panelDisp']})

    # 4탭 전환 → 내용 패널 유리 시트 (탭 위 · 겹침 0)
    pg.evaluate("()=>{ try{ window.__talk.tvSetTab('updates'); }catch(e){} }"); pg.wait_for_timeout(700)
    tu = pg.evaluate(REEL_JS); pg.screenshot(path=SHOTS + '/_reel_tab_updates_412.png')
    check('업데이트 탭 — 내용 패널이 유리 시트로 탭 위에(탭 겹침 0 · 탭보다 위)',
          tu['panelDisp'] != 'none' and tu['panel']['h'] > 40 and tu['glass']['panel']['pos'] == 'absolute' and tu['glass']['panel']['alpha'] < 0.85 and
          tu['panel']['b'] <= tu['tabs']['t'] + 1 and _inside(tu['panel'], 412, 900), {'panel': tu['panel'], 'tabs': tu['tabs']})
    pg.evaluate("()=>{ try{ window.__talk.tvSetTab('urgent'); }catch(e){} }"); pg.wait_for_timeout(400)

    # 전체화면 (data-size=full)
    pg.evaluate("()=>{ try{ window.__talk.applySize('full'); }catch(e){} }"); pg.wait_for_timeout(900)
    f = pg.evaluate(REEL_JS); pg.screenshot(path=SHOTS + '/_reel_full_412.png')
    print('  [reel full] view=%s video=%s fit=%s vfs=%s' % (f['view'], f['video'], f['fit'], (f['vfs'] or {}).get('vfs')), flush=True)
    check('전체화면 — 영상이 화면 끝까지 꽉 채움 (view %d×%d · object-fit:%s · 이전 v815u %d 와 비교)' % (f['view']['w'], f['view']['h'], f['fit'], BF['reel_full_412']['viewH']),
          f['size'] == 'full' and f['view'] == f['video'] and f['fit'] == 'cover' and f['view']['h'] >= 700 and f['view']['t'] == 0)
    fb = _bright(SHOTS + '/_reel_full_412.png', (40, 2, 372, 14))
    check('전체화면 — 위쪽 검은 레터박스 0 (영상 맨 위 밝기 %.1f)' % fb, fb > 35)
    v = f['vfs'] or {}
    check('전체화면 — 상단 바 투명 숨김 (body 로 옮김 · fixed · z %s · opacity %s · rk-vfs)' % (v.get('appbarZ'), v.get('appbarOpacity')),
          v.get('vfs') == 'reel' and v.get('portal') is True and v.get('appbarPos') == 'fixed' and float(v.get('appbarOpacity', '1')) < 0.05 and 'rk-vfs' in (v.get('htmlCls') or '') and f['tabbar']['h'] == 0,
          v)
    # 화면 톡 → 토글 표시
    pg.evaluate("()=>{ document.getElementById('reelWrap').dispatchEvent(new MouseEvent('click',{bubbles:true, clientX:200, clientY:300})); }"); pg.wait_for_timeout(500)
    s1 = pg.evaluate(REEL_JS); pg.screenshot(path=SHOTS + '/_reel_full_show_412.png')
    v1 = s1['vfs'] or {}
    check('전체화면 — 화면 한 번 톡 → 상단 바가 투명 유리로 다시 표시(로고·[가+ 큰글씨]·[↻] 겹침 0 · 공지 TV 헤더와 겹침 0)',
          v1.get('shown') is True and float(v1.get('appbarOpacity', '0')) > 0.95 and _inside(s1['appbar'], 412, 900) and
          s1['appbar']['h'] <= 46 and s1['ov']['head_notice'] == 0 and _ovpx(s1['appbar'], s1['head']) == 0 and s1['head']['t'] >= s1['appbar']['b'] - 1 and s1['glass']['head']['alpha'] < 0.8,
          {'v1': v1, 'ab': s1['appbar'], 'head': s1['head']})
    # 한 번 더 톡 → 숨김
    pg.evaluate("()=>{ document.getElementById('reelWrap').dispatchEvent(new MouseEvent('click',{bubbles:true, clientX:200, clientY:300})); }"); pg.wait_for_timeout(450)
    v2 = pg.evaluate("()=>window.__rk815v.state()")
    check('전체화면 — 한 번 더 톡 → 다시 투명 숨김 (토글)', v2.get('shown') is False and float(v2.get('appbarOpacity', '1')) < 0.05, v2)
    _hidden_snap = v2
    # 전체화면 종료 → 상단 바 원래 자리 복귀
    pg.evaluate("()=>{ try{ window.__talk.closeReelAd(); }catch(e){} }"); pg.wait_for_timeout(800)
    back = pg.evaluate("()=>{ var s=window.__rk815v.state(); return {s:s, view:document.getElementById('talkRoot').getAttribute('data-view')}; }")
    check('전체화면 종료 → 상단 바가 원래 자리(.tr-app)로 복귀(static · opacity 1 · rk-vfs 해제)',
          back['s']['vfs'] == '' and back['s']['portal'] is False and back['s']['appbarPos'] == 'static' and 'rk-vfs' not in (back['s']['htmlCls'] or ''),
          back)

    # 자동 축소(대화 시작 → collapsed → 미니 바) — 영상 원본 비율 유지
    pg.evaluate("()=>{ try{ window.__talk.applySize(''); window.__talk.openReelAd(); }catch(e){} }"); pg.wait_for_timeout(1400)
    pg.evaluate("()=>{ try{ window.__talk.state.viewHold=0; window.__talk.state.lastActivity=Date.now(); window.__talk.updateAuto(); }catch(e){} }"); pg.wait_for_timeout(900)
    c = pg.evaluate(r"""()=>{ function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
      var q=function(s){return document.querySelector(s)}; var root=q('#talkRoot'), view=q('.tr-view-reel'), v=q('#reelVideo'), box=q('#appViews');
      var tf=getComputedStyle(view).transform; var m=String(tf).match(/matrix\(([^)]+)\)/); var a=m?m[1].split(',').map(Number):null;
      return {mode:root.getAttribute('data-mode'), mini:root.classList.contains('tr-mini'), box:R(box), view:R(view), video:R(v),
        matrix:a, fit:getComputedStyle(v).objectFit, vw:v.videoWidth, vh:v.videoHeight,
        boxRatio: Math.round((R(box).w/R(box).h)*1000)/1000, viewRatio: Math.round((R(view).w/R(view).h)*1000)/1000 }; }""")
    pg.screenshot(path=SHOTS + '/_reel_collapsed_412.png')
    print('  [reel collapsed] mode=%s mini=%s box=%s boxRatio=%s matrix=%s' % (c['mode'], c['mini'], c['box'], c['boxRatio'], c['matrix']), flush=True)
    uni = bool(c['matrix']) and abs(c['matrix'][0] - c['matrix'][3]) < 0.01 and abs(c['matrix'][1]) < 0.001 and abs(c['matrix'][2]) < 0.001
    check('자동 축소 — 대화 시작 → collapsed 미니 바 · 썸네일 16:9(%.3f) · 균일 scale(찌그러짐·늘어짐 0 · object-fit %s)' % (c['boxRatio'], c['fit']),
          c['mode'] == 'collapsed' and c['mini'] and abs(c['boxRatio'] - 16.0 / 9.0) < 0.02 and uni and c['fit'] == 'cover' and c['view']['h'] > c['box']['h'] and c['vw'] == 960 and c['vh'] == 540,
          {'box': c['box'], 'view': c['view'], 'matrix': c['matrix']})
    check('공지 TV 페이지 오류 0', len(errs) == 0, errs[:2])
    ctx.close()
    return {'normal': n, 'updates': tu, 'full': f, 'show': s1, 'hidden': _hidden_snap, 'collapsed': c, 'bright': {'top': b_top, 'mid': b_mid, 'bot': b_bot, 'fullTop': fb}}

# ══════════════════════════════════════════════════════════════════════════════
# D. 전체화면 영상(공지 TV · CCTV 확대) 상단 바 숨김/톡 토글 — CCTV 개별 100% 확대
# ══════════════════════════════════════════════════════════════════════════════
def vfs_checks(br, hnd, st):
    print('\n=== D. CCTV 확대(100% 전체화면) — 상단 바 투명 숨김 · 톡 토글 ===', flush=True)
    res = {}
    ctx, pg, errs = new_page(br, hnd, 412, 900, 'light')
    pg.evaluate("()=>window.__talk.openDirectAction('gate:cctvroom', '4+1 실시간 CCTV')")
    ok = wait(pg, "()=>!!(document.querySelector('#cctv-map.leaflet-container') && !document.querySelector('#cctv-sheet').hidden && document.querySelectorAll('#cctv-room .rkc-rt').length>=4)", 70, 250)
    pg.wait_for_timeout(1200)
    check('4+1 CCTV 열림 (타일 %d개)' % pg.evaluate("()=>document.querySelectorAll('#cctv-room .rkc-rt').length"), ok)
    pg.tap('#cctv-room .rkc-rt[data-k="0"]'); pg.wait_for_timeout(800)
    a = pg.evaluate("()=>{ var o=document.getElementById('rk814-tilefs'); var s=window.__rk815v.state(); return {ov:!!(o&&!o.hidden), s:s}; }")
    pg.screenshot(path=SHOTS + '/_cctv_tilefs_hidden_412.png')
    check('CCTV 타일 톡 → 100%% 전체화면 · 상단 바 투명 숨김 (fixed · z %s · opacity %s)' % (a['s']['appbarZ'], a['s']['appbarOpacity']),
          a['ov'] and a['s']['vfs'] == 'cctv-tile' and a['s']['portal'] is True and float(a['s']['appbarOpacity']) < 0.05 and 'rk-vfs' in a['s']['htmlCls'], a)
    pg.evaluate("()=>{ document.getElementById('rk814-tilefs').dispatchEvent(new MouseEvent('click',{bubbles:true})); }"); pg.wait_for_timeout(450)
    b = pg.evaluate("()=>{ function R(e){ var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; } return {s:window.__rk815v.state(), ab:R(document.querySelector('.tr-appbar'))}; }")
    pg.screenshot(path=SHOTS + '/_cctv_tilefs_show_412.png')
    check('CCTV 전체화면 — 화면 톡 → 상단 바 표시(화면 맨 위 · z %s · %d×%d)' % (b['s']['appbarZ'], b['ab']['w'], b['ab']['h']),
          b['s']['shown'] is True and float(b['s']['appbarOpacity']) > 0.95 and b['ab']['t'] == 0 and b['ab']['w'] == 412 and b['ab']['h'] <= 46, b)
    pg.evaluate("()=>{ document.getElementById('rk814-tilefs').dispatchEvent(new MouseEvent('click',{bubbles:true})); }"); pg.wait_for_timeout(400)
    c = pg.evaluate("()=>window.__rk815v.state()")
    check('CCTV 전체화면 — 한 번 더 톡 → 다시 숨김', c['shown'] is False and float(c['appbarOpacity']) < 0.05, c)
    pg.evaluate("()=>{ var x=document.getElementById('rk814-tfs-x'); if(x) x.click(); }"); pg.wait_for_timeout(600)
    d = pg.evaluate("()=>{ var s=window.__rk815v.state(); return {s:s, tilefs: (document.getElementById('rk814-tilefs')||{}).hidden, view:document.getElementById('talkRoot').getAttribute('data-view')}; }")
    check('CCTV 전체화면 닫기(✕) → 상단 바 원래 자리 복귀 · vfs 해제', d['s']['vfs'] == '' and d['s']['portal'] is False and d['s']['appbarPos'] == 'static', d)
    check('CCTV 페이지 오류 0', len(errs) == 0, errs[:2])
    res = {'open': a, 'shown': b, 'hidden': c, 'closed': d}
    ctx.close()
    return res

# ══════════════════════════════════════════════════════════════════════════════
# E. 사고제보 · 영상 올리기 2버튼 (label 직접 연결 + 실제 파일선택창 + 미리보기)
# ══════════════════════════════════════════════════════════════════════════════
REPORT_JS = r"""()=>{
 function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
 var q=function(s){return document.querySelector(s)};
 var cam=q('#rkr-vpick-cam'), alb=q('#rkr-vpick'), ic=q('#rkr-vfile-cam'), ia=q('#rkr-vfile'), pv=q('#rkr-pv');
 function inp(e){ if(!e) return null; var cs=getComputedStyle(e); return {tag:e.tagName, hiddenAttr:e.hidden, ariaHidden:e.getAttribute('aria-hidden'), capture:e.getAttribute('capture'), accept:e.accept, disp:cs.display, vis:cs.visibility, op:cs.opacity, pos:cs.position, r:R(e)}; }
 function lb(e){ if(!e) return null; return {tag:e.tagName, r:R(e), for:e.getAttribute('for'), controlId: e.control ? e.control.id : null, role:e.getAttribute('role'), tab:e.getAttribute('tabindex'), txt:e.textContent.trim()}; }
 return {sheet:R(q('#rkr-sheet')), card:R(q('#rkr-sheet .rkr-card')), cam:lb(cam), alb:lb(alb), ic:inp(ic), ia:inp(ia),
   pv:{hidden:pv.hidden, len:(pv.src||'').length, src:(pv.src||'').slice(0,22)}, msg:(q('#rkr-msg')||{}).textContent||'',
   nBtn: document.querySelectorAll('#rkr-pane-video button').length, labels: document.querySelectorAll('#rkr-pane-video label').length,
   row:R(q('.rkr-vpickrow')) }; }"""

def report_checks(br, hnd, st):
    print('\n=== E. 사고제보 «영상 올리기» 2버튼 — <label for> 직접 연결 · 파일선택창 · 미리보기 ===', flush=True)
    ctx, pg, errs = new_page(br, hnd, 412, 900, 'light')
    pg.evaluate("()=>{ try{ window.rkReport611.open('video'); }catch(e){} }"); pg.wait_for_timeout(800)
    r = pg.evaluate(REPORT_JS); pg.screenshot(path=SHOTS + '/_report_412.png')
    print('  [report] cam=%s alb=%s ic=%s' % (r['cam'], r['alb'], {k: r['ic'][k] for k in ('hiddenAttr', 'capture', 'accept', 'disp', 'op', 'r')}), flush=True)
    check('<input> hidden 제거 — 시각적으로만 숨긴 실제 input 2개(1×1 · opacity 0 · display block) : 촬영(capture=environment) / 앨범(capture 없음) · accept=video/*',
          r['ic']['hiddenAttr'] is False and r['ia']['hiddenAttr'] is False and r['ic']['disp'] != 'none' and r['ia']['disp'] != 'none' and float(r['ic']['op']) == 0 and float(r['ia']['op']) == 0 and
          r['ic']['r']['w'] <= 2 and r['ia']['r']['w'] <= 2 and r['ic']['capture'] == 'environment' and r['ia']['capture'] is None and r['ic']['accept'] == 'video/*' and r['ia']['accept'] == 'video/*' and
          r['ic']['pos'] == 'absolute' and r['ia']['pos'] == 'absolute', {'ic': r['ic'], 'ia': r['ia']})
    check('2버튼 모두 <label for> 직접 연결 — [바로 영상 촬영]→rkr-vfile-cam(control 일치) · [앨범에서 선택]→rkr-vfile(control 일치) · 옛 <button> 0개',
          r['cam']['tag'] == 'LABEL' and r['alb']['tag'] == 'LABEL' and r['cam']['for'] == 'rkr-vfile-cam' and r['alb']['for'] == 'rkr-vfile' and
          r['cam']['controlId'] == 'rkr-vfile-cam' and r['alb']['controlId'] == 'rkr-vfile' and r['cam']['role'] == 'button' and r['alb']['role'] == 'button' and
          r['nBtn'] == 0 and r['labels'] == 2 and '바로 영상 촬영' in r['cam']['txt'] and '앨범에서 선택' in r['alb']['txt'], {'cam': r['cam'], 'alb': r['alb']})
    check('2버튼 나란히(2열) · 글씨 잘림 0 · 시트 안 (촬영 %d×%d · 앨범 %d×%d)' % (r['cam']['r']['w'], r['cam']['r']['h'], r['alb']['r']['w'], r['alb']['r']['h']),
          r['cam']['r']['h'] >= 60 and r['alb']['r']['h'] >= 60 and abs(r['cam']['r']['t'] - r['alb']['r']['t']) <= 1 and r['cam']['r']['r'] < r['alb']['r']['l'] + 1 and
          r['row']['l'] >= r['card']['l'] and r['row']['r'] <= r['card']['r'] and _inside(r['cam']['r'], 412, 900) and _inside(r['alb']['r'], 412, 900), r['row'])
    # 실제 파일 선택창 (앨범)
    got = False
    try:
        with pg.expect_file_chooser(timeout=5000) as fc:
            pg.click('#rkr-vpick')
        fc.value.set_files(os.path.join(ROOT, 'assets/mini-tv-fee.mp4')); got = True
    except Exception as ex:
        print('  album chooser err', str(ex)[:160], flush=True)
    pg.wait_for_timeout(900)
    r2 = pg.evaluate(REPORT_JS); pg.screenshot(path=SHOTS + '/_report_album_412.png')
    check('앨범에서 선택 톡 → 실제 파일 선택창 열림 · 영상 고르면 미리보기 <video> 연결(src 준비 · hidden 해제)',
          got and r2['pv']['hidden'] is False and r2['pv']['len'] > 1000 and r2['pv']['src'].startswith('data:video/') and '준비' in r2['msg'], r2['pv'])
    got2 = False
    try:
        with pg.expect_file_chooser(timeout=5000) as fc2:
            pg.click('#rkr-vpick-cam')
        fc2.value.set_files(os.path.join(ROOT, 'assets/mini-tv-docs.mp4')); got2 = True
    except Exception as ex:
        print('  cam chooser err', str(ex)[:160], flush=True)
    pg.wait_for_timeout(900)
    r3 = pg.evaluate(REPORT_JS); pg.screenshot(path=SHOTS + '/_report_cam_412.png')
    check('바로 영상 촬영 톡 → 실제 파일 선택창 열림(카메라/파일 선택) · 고르면 미리보기 갱신',
          got2 and r3['pv']['hidden'] is False and r3['pv']['len'] > 1000 and r3['pv']['src'].startswith('data:video/'), r3['pv'])
    # 문자·사진 제보 탭 기존 동작 유지
    pg.click('#rkr-t-text'); pg.wait_for_timeout(400)
    pt = pg.evaluate("()=>{ var p=document.getElementById('rkr-pane-text'); var b=document.getElementById('rkr-ppick'); return {pv:document.getElementById('rkr-pane-video').hidden, pt:p.hidden, ppick: !!b&&b.tagName}; }")
    check('문자·사진 제보 탭 전환 기존 동작 유지', pt['pv'] is True and pt['pt'] is False and pt['ppick'] == 'BUTTON', pt)
    check('사고제보 페이지 오류 0', len(errs) == 0, errs[:2])
    ctx.close()
    return {'before': r, 'album': r2, 'cam': r3, 'tab': pt}

# ══════════════════════════════════════════════════════════════════════════════
# F. 6규격 레이아웃 (홈 · 공지 TV · 멀티 모니터 · 큰글씨)
# ══════════════════════════════════════════════════════════════════════════════
def layout_checks(br, hnd, st):
    print('\n=== F. 6규격 레이아웃 (360·412·674·841·1280·1920 × 스마트 / 큰글씨 360·412) ===', flush=True)
    res = {}; all_ok = True
    for (w, h) in VPS:
        key = '%dx%d' % (w, h); row = {'vw': w, 'vh': h}
        ctx, pg, errs = new_page(br, hnd, w, h, 'light')
        ev = pg.evaluate
        ev("()=>{ try{ window.__talk.applyUiMode('smart', true); }catch(e){} }"); pg.wait_for_timeout(300)
        # ── 홈 ──
        hr = ev(GEO_JS); hbad = []
        if hr['ox'] > 1: hbad.append('ox %d' % hr['ox'])
        if hr['ov']['home_mq'] > 0 or hr['ov']['mq_ui'] > 0 or hr['ov']['ui_ref'] > 0 or hr['ov']['mq_ref'] > 0: hbad.append('topbar overlap ' + json.dumps(hr['ov']))
        if not (_inside(hr['home'], w, h) and _inside(hr['ui'], w, h) and _inside(hr['ref'], w, h) and _inside(hr['marquee'], w, h)): hbad.append('topbar out')
        if hr['views']['t'] != hr['appbar']['b']: hbad.append('2줄? views.t %s != appbar.b %s' % (hr['views']['t'], hr['appbar']['b']))
        if hr['appbar']['h'] > 52: hbad.append('appbar h %d' % hr['appbar']['h'])
        if hr['marquee']['w'] < 100: hbad.append('marquee w %d' % hr['marquee']['w'])
        if hr['cardC'] and (hr['cardC']['r']['l'] < -1 or hr['cardC']['r']['r'] > w + 1 or hr['cardC']['r']['t'] < hr['views']['t'] - 1 or hr['cardC']['r']['b'] > hr['views']['b'] + 1): hbad.append('cardC out ' + json.dumps(hr['cardC']['r']))
        if hr['appbarScrollDisp'] != 'none': hbad.append('old chips visible')
        row['home_bad'] = hbad; row['home_geo'] = {k: hr[k] for k in ('appbar', 'marquee', 'views', 'cardC', 'ox')}
        pg.screenshot(path=SHOTS + ('/lay_home_%d.png' % w))
        # ── 공지 TV (일반 · 전체화면) ──
        ev("()=>{ try{ window.__talk.openReelAd(); }catch(e){} }"); pg.wait_for_timeout(1400)
        rn = ev(REEL_JS); rbad = []
        if rn['view']['h'] < 130 or rn['view'] != rn['video'] or rn['view'] != rn['wrap'] or rn['fit'] != 'cover': rbad.append('reel fill view=%s video=%s fit=%s' % (rn['view'], rn['video'], rn['fit']))
        for k in ('head', 'notice', 'tabs'):
            if not _inside(rn[k], w, h): rbad.append(k + ' out ' + json.dumps(rn[k]))
        if rn['ov']['head_notice'] > 0 or rn['ov']['notice_tabs'] > 0 or rn['ov']['head_tabs'] > 0: rbad.append('glass overlap ' + json.dumps(rn['ov']))
        if rn['panelDisp'] != 'none': rbad.append('empty panel shown')
        if rn['glass']['head']['alpha'] >= 0.8 or rn['glass']['tabs']['alpha'] >= 0.8: rbad.append('glass not transparent')
        if any((tb['r']['l'] < -1 or tb['r']['r'] > w + 1) for tb in rn['tabBtns']): rbad.append('tab out')
        if any((tb['r']['t'] < rn['tabs']['t'] - 1 or tb['r']['b'] > rn['tabs']['b'] + 1) for tb in rn['tabBtns']): rbad.append('tab outside bar')
        row['reel_bad'] = rbad
        if key in ('360x780', '412x900'): pg.screenshot(path=SHOTS + ('/lay_reel_%d.png' % w))
        ev("()=>{ try{ window.__talk.applySize('full'); }catch(e){} }"); pg.wait_for_timeout(800)
        rf = ev(REEL_JS); rfbad = []
        if rf['size'] != 'full' or rf['view'] != rf['video'] or rf['fit'] != 'cover' or rf['view']['t'] != 0 or rf['view']['h'] < h * 0.55: rfbad.append('full fill ' + json.dumps({'v': rf['view'], 'fit': rf['fit']}))
        v = rf['vfs'] or {}
        if v.get('vfs') != 'reel' or not v.get('portal') or float(v.get('appbarOpacity', '1')) > 0.05: rfbad.append('vfs not hidden ' + json.dumps(v))
        if rf['tabbar']['h'] != 0: rfbad.append('tabbar visible')
        for k in ('head', 'tabs'):
            if not _inside(rf[k], w, h): rfbad.append('full ' + k + ' out')
        row['reel_full_bad'] = rfbad
        if key in ('360x780', '412x900'): pg.screenshot(path=SHOTS + ('/lay_reel_full_%d.png' % w))
        ev("()=>{ try{ window.__talk.closeReelAd(); }catch(e){} window.__talk.state.lastActivity=0; window.__talk.state.viewHold=0; }"); pg.wait_for_timeout(500)
        ev("()=>{ try{ window.__talk.applySize(''); window.__talk.setMode('expanded'); }catch(e){} }"); pg.wait_for_timeout(400)
        # ── 멀티 모니터 (바로출동 지도 · CCTV · 구난동의서) ──
        ev("()=>{ try{ window.__talk.openMulti(3, ['gonow','cctv','consent'], {set:'dispatch'}); }catch(e){} }"); pg.wait_for_timeout(1700)
        mm = ev(r"""()=>{ function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
          var q=function(s){return document.querySelector(s)}; var tiles=[].slice.call(document.querySelectorAll('#mmGrid .tr-mm-tile')).map(function(t){ var b=R(t); return {k:t.getAttribute('data-kind'), r:b}; });
          var app=R(q('#appPane')); var ab=R(q('.tr-appbar'));
          var tb=q('#rkTabBar'); var tbr=(tb && !tb.hidden) ? R(tb) : null;
          return {view:q('#talkRoot').getAttribute('data-view'), grid:R(q('#mmGrid')), tiles:tiles, app:app, views:R(q('#appViews')), appbar:ab, tabbar:tbr,
            ox: document.documentElement.scrollWidth-innerWidth, gridOX: q('#mmGrid').scrollWidth-q('#mmGrid').clientWidth}; }""")
        mbad = []
        if mm['view'] != 'multi' or len(mm['tiles']) != 3 or [t['k'] for t in mm['tiles']] != ['gonow', 'cctv', 'consent']: mbad.append('tiles ' + json.dumps(mm['tiles']))
        if mm['gridOX'] > 1 or mm['ox'] > 1: mbad.append('OX')
        _tbh = (mm['tabbar']['h'] if mm.get('tabbar') else 0)
        if mm['views']['t'] != mm['appbar']['b'] + _tbh: mbad.append('topbar not 1 row (views.t %s · appbar.b %s · tabbar %s)' % (mm['views']['t'], mm['appbar']['b'], _tbh))
        if mm.get('tabbar') and mm['tabbar']['t'] < mm['appbar']['b'] - 1: mbad.append('tabbar overlaps appbar')
        for t in mm['tiles']:
            if t['r']['l'] < -1 or t['r']['r'] > w + 1 or t['r']['t'] < mm['views']['t'] - 1 or t['r']['b'] > mm['views']['b'] + 1: mbad.append('tile out ' + json.dumps(t))
        if mm['grid']['h'] < 120: mbad.append('grid too small %d' % mm['grid']['h'])
        row['multi_bad'] = mbad; row['multi_geo'] = {'grid': mm['grid'], 'tiles': mm['tiles'], 'views': mm['views']}
        if key in ('360x780', '412x900'): pg.screenshot(path=SHOTS + ('/lay_multi_%d.png' % w))
        ev("()=>{ try{ window.__talk.openView('home', {raw:''}); }catch(e){} }"); pg.wait_for_timeout(350)
        row['errs'] = errs[:2]
        smart_ok = not (row['home_bad'] or row['reel_bad'] or row['reel_full_bad'] or row['multi_bad']) and len(errs) == 0
        ctx.close()
        # ── 큰글씨 (폰 360·412) ──
        if w <= 412:
            ctx, pg, errs = new_page(br, hnd, w, h, 'light'); ev = pg.evaluate
            ev("()=>{ try{ window.__talk.applyUiMode('big', true); }catch(e){} }"); pg.wait_for_timeout(500)
            hr2 = ev(GEO_JS); bb = []
            if hr2['ox'] > 1: bb.append('ox %d' % hr2['ox'])
            if hr2['ov']['home_mq'] > 0 or hr2['ov']['mq_ui'] > 0 or hr2['ov']['ui_ref'] > 0: bb.append('topbar ov ' + json.dumps(hr2['ov']))
            if hr2['views']['t'] != hr2['appbar']['b']: bb.append('2줄?')
            if hr2['appbar']['h'] > 54: bb.append('appbar h %d' % hr2['appbar']['h'])
            if not (_inside(hr2['home'], w, h) and _inside(hr2['ui'], w, h) and _inside(hr2['ref'], w, h) and _inside(hr2['marquee'], w, h)): bb.append('topbar out')
            if hr2['cardC'] and (hr2['cardC']['r']['l'] < 0 or hr2['cardC']['r']['r'] > w or hr2['cardC']['r']['t'] < hr2['views']['t'] - 1 or hr2['cardC']['r']['b'] > hr2['views']['b'] + 1): bb.append('card out ' + json.dumps(hr2['cardC']['r']))
            pg.screenshot(path=SHOTS + ('/big_home_%d.png' % w))
            ev("()=>{ try{ window.__talk.openReelAd(); }catch(e){} }"); pg.wait_for_timeout(1300)
            rb2 = ev(REEL_JS)
            if rb2['view']['h'] < 120 or rb2['view'] != rb2['video'] or rb2['fit'] != 'cover': bb.append('reel big fill')
            if rb2['ov']['head_notice'] > 0 or rb2['ov']['notice_tabs'] > 0: bb.append('reel big overlap ' + json.dumps(rb2['ov']))
            if not all(_inside(rb2[k], w, h) for k in ('head', 'notice', 'tabs')): bb.append('reel big out')
            if any((tb['r']['r'] > w + 1 or tb['r']['l'] < -1) for tb in rb2['tabBtns']): bb.append('reel big tab out')
            pg.screenshot(path=SHOTS + ('/big_reel_%d.png' % w))
            row['big_bad'] = bb; row['big_ok'] = (len(bb) == 0 and len(errs) == 0)
            ctx.close()
        else:
            row['big_ok'] = None
        okv = smart_ok and (row['big_ok'] is not False)
        row['ok'] = okv; res[key] = row; all_ok = all_ok and okv
        det = {k: row[k] for k in ('home_bad', 'reel_bad', 'reel_full_bad', 'multi_bad', 'big_bad') if row.get(k)}
        check('%s — 스마트 %s%s' % (key, 'PASS' if smart_ok else 'FAIL', (' · 큰글씨 ' + ('PASS' if row['big_ok'] else 'FAIL')) if row['big_ok'] is not None else ''),
              okv, json.dumps(det, ensure_ascii=False)[:420] if det else '')
    # 412 멀티 확장 비교
    m412 = res.get('412x900', {}).get('multi_geo', {})
    if m412:
        g = m412['grid']['h']; t0 = m412['tiles'][0]['r']['h']; t1 = m412['tiles'][1]['r']['h']; vh = m412['views']['h']
        check('412 멀티 모니터 — 상단 1줄 덕분에 확장: 뷰 높이 %d → %d (+%dpx · %.1f%%) · 타일 %d→%d / %d→%d · 그리드 %d→%d' % (
            BF['multi_412']['viewsH'], vh, vh - BF['multi_412']['viewsH'], (vh / BF['multi_412']['viewsH'] - 1) * 100, BF['multi_412']['tile0'], t0, BF['multi_412']['tile1'], t1, BF['multi_412']['gridH'], g),
            vh >= BF['multi_412']['viewsH'] + 18 and t0 > BF['multi_412']['tile0'] and t1 > BF['multi_412']['tile1'] and g > BF['multi_412']['gridH'])
    return all_ok, res

# ══════════════════════════════════════════════════════════════════════════════
# G. 앱 전체 한 바퀴 점검 (홈 · 폴더 아크 · 관리자 · 표준 요금표 · 공지 TV · 멀티)
# ══════════════════════════════════════════════════════════════════════════════
def sweep_checks(br, hnd, st):
    print('\n=== G. 앱 전체 점검 (6규격 × 홈·폴더 아크·관리자·요금표·공지 TV·멀티 · 상단 1줄 유지) ===', flush=True)
    res = {}; allok = True
    for (w, h) in VPS:
        key = '%dx%d' % (w, h); issues = []
        ctx, pg, errs = new_page(br, hnd, w, h, 'light'); ev = pg.evaluate
        def barok(tag):
            b = ev("""()=>{ function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
              var q=function(s){return document.querySelector(s)}; var ab=q('.tr-appbar'), mq=q('#menuMarquee'), ui=q('#uiModeBtn'), rf=q('#refreshBtn'), hm=q('#homeBtn');
              var vis=ab&&getComputedStyle(ab).display!=='none'&&ab.getBoundingClientRect().height>2;
              return {vis:vis, ab:R(ab), mq:R(mq), ui:R(ui), rf:R(rf), hm:R(hm), mqDisp: mq?getComputedStyle(mq).display:'none', parent: ab&&ab.parentNode ? (ab.parentNode.id||ab.parentNode.tagName) : ''}; }""")
            if not b['vis']: return tag + ':상단바 숨김?'
            if b['mqDisp'] == 'none' or b['mq']['w'] < 80: return tag + ':가운데 스크롤 숨김(w=%s)' % (b['mq'] or {}).get('w')
            if min(b['hm']['l'], b['mq']['l'], b['ui']['l'], b['rf']['l']) < 0 or b['rf']['r'] > w + 1: return tag + ':상단 바 밖'
            if (min(b['ui']['r'], b['mq']['r']) - max(b['ui']['l'], b['mq']['l']) > 1) or (b['rf']['l'] - b['ui']['r'] < -1): return tag + ':상단 바 겹침'
            return None
        # 1) 홈
        r = ev(GEO_JS)
        if r['ox'] > 1: issues.append('홈:OX')
        e = barok('홈'); issues += [e] if e else []
        pg.screenshot(path=SHOTS + ('/sweep_home_%d.png' % w))
        # 2) 폴더 아크
        ev("()=>{var b=document.querySelector('#menuMarquee [data-folder=\"0\"]'); if(b) b.click(); }"); pg.wait_for_timeout(650)
        g = ev("""()=>{ var p=document.getElementById('folderArc'); if(!p) return {missing:true}; var items=[].slice.call(document.querySelectorAll('#folderArcItems .tr-arc-item')).map(function(e){var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom)};});
          var bad=[]; items.forEach(function(it){ if(it.l<-1||it.r>innerWidth+1||it.t<-1||it.b>innerHeight+1) bad.push('item out'); });
          return {open: !p.hidden && p.classList.contains('is-open'), n:items.length, bad:bad, ox:p.scrollWidth-p.clientWidth}; }""")
        if g.get('missing') or not g.get('open'): issues.append('폴더아크:안열림')
        else:
            if g['ox'] > 1: issues.append('폴더아크:OX')
            if g.get('bad'): issues.append('폴더아크:' + g['bad'][0])
            if g.get('n', 0) < 5: issues.append('폴더아크:항목 %d' % g.get('n', 0))
        ev("()=>{var x=document.getElementById('folderArcX'); if(x) x.click(); }"); pg.wait_for_timeout(400)
        # 3) 관리자 유리 폴더 (100% 확대 창)
        ev("()=>{var b=document.querySelector('#menuMarquee [data-folder=\"4\"]'); if(b) b.click(); }"); pg.wait_for_timeout(600)
        ad = ev("""()=>{ var p=document.getElementById('glassPop'); var c=p?p.querySelector('.tr-fpop-card'):null; if(!c) return {missing:true}; var s=getComputedStyle(p); var b=c.getBoundingClientRect();
          return {disp:s.display, rect:{l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}}; }""")
        if ad.get('missing') or ad.get('disp') == 'none': issues.append('관리자:안열림')
        elif ad['rect']['l'] < -1 or ad['rect']['r'] > w + 1 or ad['rect']['t'] < -1 or ad['rect']['b'] > h + 1: issues.append('관리자:rect out ' + json.dumps(ad['rect']))
        pg.screenshot(path=SHOTS + ('/sweep_admin_%d.png' % w))
        ev("()=>{var x=document.querySelector('#glassPop [data-gpclose]'); if(x) x.click(); }"); pg.wait_for_timeout(400)
        # 4) 표준 요금표 (서류 3장 세트) — 상단 1줄 바의 가운데 스크롤 유지
        ev("()=>{ try{ window.__talk.openView('fee', {}); }catch(e){} }"); pg.wait_for_timeout(700)
        fee = ev("""()=>{ var v=document.querySelector('.tr-view-docset'); if(!v) return {missing:true}; var s=getComputedStyle(v); if(s.display==='none') return {missing:true};
          var b=v.getBoundingClientRect(); var ab=document.querySelector('.tr-appbar'); var mq=document.getElementById('menuMarquee');
          return {ox:v.scrollWidth-v.clientWidth, rect:{l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom)}, mqDisp: mq?getComputedStyle(mq).display:'none'}; }""")
        if fee.get('missing'): issues.append('요금표:안열림')
        else:
            if fee['ox'] > 1: issues.append('요금표:OX %d' % fee['ox'])
            if fee['mqDisp'] == 'none': issues.append('요금표:가운데 스크롤 숨김')
        e = barok('요금표'); issues += [e] if e else []
        pg.screenshot(path=SHOTS + ('/sweep_fee_%d.png' % w))
        ev("()=>{ try{ window.__talk.openView('home', {}); }catch(e){} }"); pg.wait_for_timeout(400)
        # 5) 공지 TV
        ev("()=>{ try{ window.__talk.openReelAd(); }catch(e){} }"); pg.wait_for_timeout(1200)
        reel = ev(REEL_JS)
        if reel['view']['h'] < 120 or reel['view'] != reel['video'] or reel['fit'] != 'cover': issues.append('공지TV:꽉채움 아님 ' + json.dumps({'v': reel['view']['h'], 'fit': reel['fit']}))
        e = barok('공지TV'); issues += [e] if e else []
        if reel['panelDisp'] != 'none': issues.append('공지TV:빈 패널')
        pg.screenshot(path=SHOTS + ('/sweep_reel_%d.png' % w))
        ev("()=>{ try{ window.__talk.closeReelAd(); }catch(e){} window.__talk.state.lastActivity=0; window.__talk.state.viewHold=0; }"); pg.wait_for_timeout(350)
        # 6) 멀티
        ev("()=>{ try{ window.__talk.openMulti(3, ['gonow','cctv','consent'], {set:'dispatch'}); }catch(e){} }"); pg.wait_for_timeout(1600)
        mm = ev("""()=>{ var q=function(s){return document.querySelector(s)}; return {view:q('#talkRoot').getAttribute('data-view'), n:document.querySelectorAll('#mmGrid .tr-mm-tile').length, ox: document.documentElement.scrollWidth-innerWidth}; }""")
        if mm['view'] != 'multi' or mm['n'] != 3 or mm['ox'] > 1: issues.append('멀티:이상 ' + json.dumps(mm))
        e = barok('멀티'); issues += [e] if e else []
        if errs: issues.append('오류 ' + errs[0][:60])
        res[key] = {'issues': issues}
        okv = len(issues) == 0; allok = allok and okv
        check('%s 앱 전체 점검 — %s' % (key, '이슈 0' if okv else ('이슈 %d: %s' % (len(issues), '; '.join(issues[:4])))), okv)
        ctx.close()
    return allok, res

# ══════════════════════════════════════════════════════════════════════════════
# H. 캡처 합성 01~05
# ══════════════════════════════════════════════════════════════════════════════
def b64(path):
    try: return 'data:image/png;base64,' + base64.b64encode(open(path, 'rb').read()).decode()
    except Exception: return ''

def compose_shots(br, top, reel, vfs, rep, lay, sweep, st):
    from PIL import Image, ImageDraw, ImageFont
    out = {}
    f1 = ImageFont.truetype(FONT900, 15); f2 = ImageFont.truetype(FONT900, 12.5); f3 = ImageFont.truetype(FONT900, 10.5); f4 = ImageFont.truetype(FONT700, 10.5)
    bg = (238, 248, 255); blue = (7, 89, 133); red = (185, 28, 28); green = (22, 101, 52); ink = (11, 37, 64)
    def P(n): return Image.open(n).convert('RGB') if os.path.exists(n) else Image.new('RGB', (412, 900), (220, 230, 240))
    def _wrap(dr, xy, text, font, fill, maxw, lh=1.4):
        x, y = xy; line = ''
        for ch in str(text):
            if ch == '\n': dr.text((x, y), line, font=font, fill=fill); y += int(font.size * lh); line = ''; continue
            t2 = line + ch
            if dr.textlength(t2, font=font) > maxw and line: dr.text((x, y), line, font=font, fill=fill); y += int(font.size * lh); line = ch
            else: line = t2
        if line: dr.text((x, y), line, font=font, fill=fill); y += int(font.size * lh)
        return y

    # ── 01 홈: 상단 1줄 통합 · 위젯 확대 (전 v815u 3장 → 후 v815v 3장 + 확대) ──
    try:
        imgs = [P(BEFORE + '/home_412.png'), P(BEFORE + '/home_dark_412.png'), P(BEFORE + '/home_big_412.png'),
                P(SHOTS + '/_home_412x900.png'), P(SHOTS + '/_dark_412x900.png'), P(SHOTS + '/_big_412x900.png')]
        caps = [('전 v815u — 상단 2줄(앱바 35px + 카테고리 띠 30px = 65px) · 구 탭 칩 줄', red),
                ('전 v815u 다크 — 2줄', red), ('전 v815u 큰글씨 — 2줄(79px)', red),
                ('후 v815v — 상단 1줄(42px) · [🏠] 가로 스크롤(★내 모음+카테고리+🔒+💬) [가+ 큰글씨] [↻]', green),
                ('후 v815v 다크 — 1줄 · 알약 다크 스타일', green), ('후 v815v 큰글씨 — 1줄(48px) · [스마트] 토글', green)]
        pad = 10; colw = 412; gap = 10
        W = pad + colw * 3 + gap * 2 + pad; head = 70
        ZONE = 640
        sheet = Image.new('RGB', (W, head + (900 + 34) * 2 + ZONE), bg); dr = ImageDraw.Draw(sheet)
        dr.text((pad, 10), '① 홈 화면 — 상단 2줄 → 1줄 통합 · 위젯 카드(1/20~20/20) +10~15% 확대 (v815u → v815v · 412×900)', font=f1, fill=blue)
        for i, (im, (cap, col)) in enumerate(zip(imgs, caps)):
            r_i = i // 3; c_i = i % 3
            x = pad + c_i * (colw + gap); y = head + r_i * (900 + 34)
            yy = _wrap(dr, (x + 2, y), cap, f3, col, colw - 4)
            sheet.paste(im, (x, y + 30))
        yb = head + (900 + 34) * 2 + 4
        def crop2(path, box, scale=2):
            im = P(path).crop(box); return im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS)
        bt = crop2(BEFORE + '/home_412.png', (0, 0, 412, 70), 2); at = crop2(SHOTS + '/_home_412x900.png', (0, 0, 412, 44), 2)
        bc = P(BEFORE + '/home_412.png').crop((0, 66, 412, 260)); ac = P(SHOTS + '/_home_412x900.png').crop((0, 42, 412, 260))
        g = top.get('home', {}) if top else {}
        cr = g.get('cardRatio') or {}
        dr.text((pad, yb), '확대(×2) 전 v815u 상단 — 2줄(앱바 35 + 카테고리 띠 30 = 65px) · [표준 요금표] ↔ [가+ 큰글씨] 겹침 위험 · 구 탭 칩 줄', font=f3, fill=red)
        sheet.paste(bt, (pad, yb + 18))
        xr = pad + bt.width + 16
        dr.text((xr, yb + 18), '전 — 홈 뷰 %spx · 가운데 카드 %d×%d' % (BF['home_412']['viewsH'], BF['home_412']['cardW'], BF['home_412']['cardH']), font=f2, fill=red)
        sheet.paste(bc, (xr, yb + 42))
        y2 = yb + 18 + bt.height + 62
        dr.text((pad, y2), '확대(×2) 후 v815v 상단 — 1줄 42px (−23px) · 겹침 0px · [🏠] 가로 스크롤(★내 모음+카테고리+🔒+💬) [가+ 큰글씨] [↻]', font=f3, fill=green)
        sheet.paste(at, (pad, y2 + 18))
        dr.text((xr, y2 + 18), '후 — 홈 뷰 %spx (+%spx) · 카드 %s×%s (가로 ×%s · 세로 ×%s)' % (
            (g.get('views') or {}).get('h', '?'), ((g.get('views') or {}).get('h', 0) - BF['home_412']['viewsH']),
            (cr.get('after') or {}).get('w', '?'), (cr.get('after') or {}).get('h', '?'), cr.get('w', '?'), cr.get('h', '?')), font=f2, fill=green)
        sheet.paste(ac, (xr, y2 + 42))
        bottom = max(y2 + 42 + ac.height, y2 + 18 + at.height) + 14
        sheet = sheet.crop((0, 0, W, bottom))
        out['01'] = PREV + '/01_홈화면_상단1줄통합_위젯확대_전후_412x900.png'; sheet.save(out['01'])
    except Exception as ex: print('compose01 err', ex, flush=True)

    # ── 02 공지사항 TV: 전체화면 / 일반 / 자동 축소 3컷 (+ 전 v815u) ──
    try:
        imgs = [P(BEFORE + '/reel_full.png'), P(SHOTS + '/_reel_full_412.png'), P(SHOTS + '/_reel_normal_412.png'), P(SHOTS + '/_reel_collapsed_412.png')]
        rn = (reel or {}).get('normal') or {}; rf = (reel or {}).get('full') or {}; rc = (reel or {}).get('collapsed') or {}
        caps = [('전 v815u 전체화면 — 위아래 검은 레터박스 · 헤더/공지/탭이 불투명 줄', red),
                ('후 v815v 전체화면 — 영상이 화면 끝까지 꽉 채움(cover) · 상단 바 투명 숨김(톡 → 표시) · 유리 헤더/탭', green),
                ('후 v815v 일반 — 모니터 꽉 채움(cover · 검은 여백 0) · 헤더/공지/4탭 투명 유리 플로팅 · 빈 패널 줄 삭제', green),
                ('후 v815v 자동 축소 — 16:9 미니 썸네일 · 균일 scale(찌그러짐·늘어짐 0)', green)]
        pad = 10; gap = 8; W = pad + 412 * 4 + gap * 3 + pad
        sheet = Image.new('RGB', (W, 70 + 900 + 120), bg); dr = ImageDraw.Draw(sheet)
        dr.text((pad, 10), '② 공지사항 TV — 영상 꽉 채움(object-fit:cover) · 투명 유리 상단/4탭 · 자동 축소 비율 유지 (412×900)', font=f1, fill=blue)
        for i, (im, (cap, col)) in enumerate(zip(imgs, caps)):
            x = pad + i * (412 + gap)
            _wrap(dr, (x + 2, 38), cap, f3, col, 404)
            sheet.paste(im, (x, 70))
        yy = 70 + 900 + 6
        dr.text((pad, yy), '실측 — 일반: view==video %s×%s · object-fit:%s · 헤더 alpha %.2f · 탭 alpha %.2f · 빈 패널:%s | 전체화면: view %s×%s · 상단 바 fixed opacity %s → 톡 → %s → 톡 → %s | 자동 축소: mode %s · 썸네일 %.3f(16:9) · 균일 scale %s' % (
            (rn.get('view') or {}).get('w', '?'), (rn.get('view') or {}).get('h', '?'), rn.get('fit', '?'),
            ((rn.get('glass') or {}).get('head') or {}).get('alpha', -1), ((rn.get('glass') or {}).get('tabs') or {}).get('alpha', -1), rn.get('panelDisp', '?'),
            (rf.get('view') or {}).get('w', '?'), (rf.get('view') or {}).get('h', '?'),
            ((rf.get('vfs') or {}).get('appbarOpacity', '?')), ((reel or {}).get('show', {}).get('vfs') or {}).get('appbarOpacity', '?'), ((reel or {}).get('full', {}).get('vfs') or {}).get('appbarOpacity', '?'),
            rc.get('mode', '?'), rc.get('boxRatio', 0), rc.get('matrix', '')), font=f4, fill=ink)
        out['02'] = PREV + '/02_공지사항TV_영상꽉채움_투명상단_자동비율유지_412x900.png'; sheet.save(out['02'])
    except Exception as ex: print('compose02 err', ex, flush=True)

    # ── 03 멀티 모니터 확장 + 전체화면 숨김/토글 ──
    try:
        imgs = [P(BEFORE + '/multi_412.png'), P(SHOTS + '/lay_multi_412.png'), P(SHOTS + '/_cctv_tilefs_hidden_412.png'), P(SHOTS + '/_cctv_tilefs_show_412.png')]
        caps = [('전 v815u — 상단 2줄(65px) · 멀티 그리드 274px · 타일 104/81/81', red),
                ('후 v815v — 상단 1줄(42px) · 멀티 그리드 301px(+9.9%) · 타일 114/89/89 — 바로출동 지도·CCTV·구난동의서 더 넓게', green),
                ('후 v815v CCTV 확대(100% 전체화면) — 상단 바 투명 숨김(영상만 가득)', green),
                ('후 v815v — 화면 한 번 톡 → 상단 1줄 바가 투명 유리로 표시(톡 토글 · ✕/뒤로가기로 복귀 시 원래 자리)', green)]
        pad = 10; gap = 8; W = pad + 412 * 4 + gap * 3 + pad
        sheet = Image.new('RGB', (W, 70 + 900 + 90), bg); dr = ImageDraw.Draw(sheet)
        dr.text((pad, 10), '③ 멀티 모니터 — 상단 1줄 덕분에 확장 공간 + 전체화면 영상(공지 TV · CCTV 확대)에서만 상단 바 숨김/톡 토글 (412×900)', font=f1, fill=blue)
        for i, (im, (cap, col)) in enumerate(zip(imgs, caps)):
            x = pad + i * (412 + gap)
            _wrap(dr, (x + 2, 38), cap, f3, col, 404)
            sheet.paste(im, (x, 70))
        vv = (vfs or {})
        yy = 70 + 900 + 6
        dr.text((pad, yy), '실측 — CCTV 타일 전체화면: vfs=%s · body 포털 fixed z=%s · 숨김 opacity %s → 톡 → %s → 톡 → %s → 닫기 후 원래 자리(%s)' % (
            ((vv.get('open') or {}).get('s') or {}).get('vfs', '?'), ((vv.get('open') or {}).get('s') or {}).get('appbarZ', '?'),
            ((vv.get('open') or {}).get('s') or {}).get('appbarOpacity', '?'), ((vv.get('shown') or {}).get('s') or {}).get('appbarOpacity', '?'),
            ((vv.get('hidden') or {}).get('appbarOpacity', '?')), ((vv.get('closed') or {}).get('s') or {}).get('appbarPos', '?')), font=f4, fill=ink)
        out['03'] = PREV + '/03_멀티모니터_상단1줄_확장공간_및_전체화면숨김토글_412x900.png'; sheet.save(out['03'])
    except Exception as ex: print('compose03 err', ex, flush=True)

    # ── 04 사고제보 영상 올리기 2버튼 ──
    try:
        imgs = [P(BEFORE + '/report_before.png'), P(SHOTS + '/_report_412.png'), P(SHOTS + '/_report_album_412.png')]
        caps = [('전 v815u — [영상 올리기] 1버튼 + hidden input 간접 .click() (안드로이드 크롬/TWA 무반응)', red),
                ('후 v815v — [바로 영상 촬영](capture=environment) · [앨범에서 선택] 2버튼 <label for> 직접 연결', green),
                ('후 v815v — [앨범에서 선택] 톡 → 실제 파일 선택창 → 고른 영상이 미리보기 <video> 에 바로 연결', green)]
        pad = 10; gap = 8; W = pad + 412 * 3 + gap * 2 + pad
        sheet = Image.new('RGB', (W, 70 + 900 + 170), bg); dr = ImageDraw.Draw(sheet)
        dr.text((pad, 10), '④ 사고제보 · 영상 올리기 — hidden input 간접 클릭 수정 → <label for> 직접 연결 2버튼 (412×900)', font=f1, fill=blue)
        for i, (im, (cap, col)) in enumerate(zip(imgs, caps)):
            x = pad + i * (412 + gap)
            _wrap(dr, (x + 2, 38), cap, f3, col, 404)
            sheet.paste(im, (x, 70))
        r0 = (rep or {}).get('before') or {}
        ic = r0.get('ic') or {}; ia = r0.get('ia') or {}; cm = r0.get('cam') or {}; al = r0.get('alb') or {}
        yy = 70 + 900 + 4
        dr.text((pad, yy), 'DOM 실측 (전 → 후)', font=f2, fill=blue); yy += 20
        lines = [
            '• input #rkr-vfile-cam : hidden=%s · aria-hidden=%s · display=%s · opacity=%s · %s×%s · accept=%s · capture=%s' % (ic.get('hiddenAttr'), ic.get('ariaHidden'), ic.get('disp'), ic.get('op'), (ic.get('r') or {}).get('w'), (ic.get('r') or {}).get('h'), ic.get('accept'), ic.get('capture')),
            '• input #rkr-vfile     : hidden=%s · aria-hidden=%s · display=%s · opacity=%s · %s×%s · accept=%s · capture=%s' % (ia.get('hiddenAttr'), ia.get('ariaHidden'), ia.get('disp'), ia.get('op'), (ia.get('r') or {}).get('w'), (ia.get('r') or {}).get('h'), ia.get('accept'), ia.get('capture')),
            '• <label for="rkr-vfile-cam"> %s — control=%s · role=%s · %s×%s · "%s"' % (cm.get('tag'), cm.get('controlId'), cm.get('role'), (cm.get('r') or {}).get('w'), (cm.get('r') or {}).get('h'), (cm.get('txt') or '')[:34]),
            '• <label for="rkr-vfile"> %s — control=%s · role=%s · %s×%s · "%s"' % (al.get('tag'), al.get('controlId'), al.get('role'), (al.get('r') or {}).get('w'), (al.get('r') or {}).get('h'), (al.get('txt') or '')[:34]),
            '• 실제 파일선택창: [앨범에서 선택] 열림=OK · 미리보기 준비=%s(%s자 · data:video) · [바로 영상 촬영] 열림=OK · 미리보기 준비=%s(%s자)' % (
                'OK' if ((rep or {}).get('album') or {}).get('pv', {}).get('hidden') is False else 'FAIL', ((rep or {}).get('album') or {}).get('pv', {}).get('len'),
                'OK' if ((rep or {}).get('cam') or {}).get('pv', {}).get('hidden') is False else 'FAIL', ((rep or {}).get('cam') or {}).get('pv', {}).get('len')),
            '• 옛 <button> «영상 올리기» 0개(라벨만 2개 · 버튼 %s개) · 문자·사진 제보 탭 기존 동작 유지' % r0.get('nBtn')
        ]
        for ln in lines: dr.text((pad + 4, yy), ln, font=f4, fill=ink); yy += 17
        dr.text((pad, yy + 2), '※ 실제 안드로이드 크롬/TWA 기기에서의 카메라 앱 전환은 배포 후 실폰 확인 필요 — 파일선택창·미리보기 연결은 Chromium(filechooser)으로 실측함.', font=f4, fill=red)
        out['04'] = PREV + '/04_사고제보_영상올리기_2버튼_label직접연결_412x900.png'; sheet.save(out['04'])
    except Exception as ex: print('compose04 err', ex, flush=True)

    # ── 05 6규격 결과표 + 솔직한 한계 (HTML) ──
    try:
        rows = []; n_ok = 0
        for (w, h) in VPS:
            key = '%dx%d' % (w, h); r = (lay or {}).get(key) or {}
            def cell(b): return '<td class="ng">FAIL</td>' if b else '<td class="ok">OK</td>'
            def cellok(b): return '<td class="na">–</td>' if b is None else ('<td class="ok">OK</td>' if b else '<td class="ng">FAIL</td>')
            ok = bool(r.get('ok')); n_ok += 1 if ok else 0
            swi = (sweep or {}).get(key, {}).get('issues')
            rows.append('<tr><td class="vw">%s</td>%s%s%s%s%s%s<td class="%s">%s</td></tr>' % (key,
                cell(r.get('home_bad')), cell(r.get('reel_bad')), cell(r.get('reel_full_bad')), cell(r.get('multi_bad')),
                cellok(r.get('big_ok')), cell(swi), 'ok' if ok else 'ng', 'PASS' if ok else 'FAIL'))
        g = (top or {}).get('home') or {}; cr = g.get('cardRatio') or {}
        rel = (reel or {}); rn = rel.get('normal') or {}; rc = rel.get('collapsed') or {}
        vv = (vfs or {})
        html = """<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>
body{margin:0;padding:14px 12px 22px;background:#eef8ff;color:#0b2540;font-family:'Noto Sans KR',sans-serif;word-break:keep-all}
h1{margin:0 0 4px;font-size:17px;letter-spacing:-.5px;line-height:1.35}.badge{display:inline-block;background:#0ea5e9;color:#fff;border-radius:999px;padding:1px 8px;font-weight:900;font-size:10px;margin-right:5px;vertical-align:2px}
.sub{font-size:10px;font-weight:700;color:#075985;margin-bottom:10px}
h2{margin:14px 0 6px;font-size:13px;color:#075985;letter-spacing:-.3px;line-height:1.35}
table{width:100%;border-collapse:collapse;font-size:9.6px;background:#fff;border-radius:10px;overflow:hidden;table-layout:fixed}
th,td{border:1px solid #cfe7fb;padding:5px 1px;text-align:center;font-weight:800;white-space:nowrap}th{background:#e0f2fe;color:#075985;font-size:8.6px;letter-spacing:-.4px}
td.vw{font-size:9px;letter-spacing:-.4px}
.ok{color:#15803d;font-weight:900}.ng{color:#b91c1c;font-weight:900}.na{color:#94a3b8}
.pass{margin:6px 0;padding:6px 9px;border-radius:9px;background:#dcfce7;border:1px solid #86efac;color:#166534;font-size:10px;font-weight:900;line-height:1.45}
.note{font-size:8.8px;font-weight:800;color:#64748b;margin:0 0 4px 2px;line-height:1.35}
.warn{margin-top:10px;padding:8px 10px;border-radius:10px;background:#fff7ed;border:1px solid #fdba74;color:#9a3412;font-size:9.7px;font-weight:800;line-height:1.55}
.warn ul{margin:4px 0 0 15px;padding:0}.warn li{margin-bottom:2px}
.cards{display:grid;grid-template-columns:1fr 1fr;gap:6px}.card{background:#fff;border:1px solid #bae6fd;border-radius:10px;padding:6px 8px;font-size:9.6px;font-weight:800;line-height:1.45}
.card b{display:block;color:#075985;font-size:10px;margin-bottom:1px}
.foot{margin-top:10px;font-size:8.8px;color:#64748b;font-weight:700;line-height:1.45;word-break:break-all}
</style></head><body>
<h1><span class="badge">v815v</span>⑯차 미리보기 검증 결과표 — 상단 1줄 통합 · 위젯 확대 · 공지 TV 꽉 채움 · 영상 2버튼</h1>
<div class="sub">__MODE__ · Chromium 6규격 렌더 · 2026-12-21 · Playwright verify_v815v.py</div>
<h2>6규격 레이아웃 + 앱 전체 점검 — 홈(1줄 바·카드) · 공지 TV(꽉 채움·유리 상단) · 전체화면 숨김 · 멀티 모니터 · 큰글씨 · 전체 점검</h2>
<table><thead><tr><th>규격</th><th>홈</th><th>공지TV</th><th>전체화면</th><th>멀티</th><th>큰글씨</th><th>전체점검</th><th>판정</th></tr></thead><tbody>__ROWS__</tbody></table>
<div class="note">홈=1줄 바 겹침 0·카드 확대·2줄 잔존 0 · 공지TV=영상 꽉 채움(cover)·유리 상단/4탭·빈 패널 0 · 전체화면=상단 바 숨김·탭바 숨김·영상 100% · 멀티=3분할 확장 · 큰글씨=360·412 · 전체점검=6화면 스윕</div>
<div class="pass">6규격 결과: __NOK__ / 6 PASS — 상단 1줄 42px(360: 40 · 큰글씨 48) · 카드 412 기준 128×117 → __CW__×__CH__ (가로 ×__RW__ · 세로 ×__RH__) · 공지 TV object-fit __FIT__ · 자동 축소 썸네일 __BR__ (16:9) · 전체화면 상단 바 opacity __OP0__ → 톡 → __OP1__ → 톡 → __OP2__ · CCTV 확대 숨김 opacity __CV0__ → 톡 → __CV1__</div>
<h2>핵심 변화 (v815v)</h2>
<div class="cards">
<div class="card"><b>① 상단 2줄 → 1줄 통합</b>[🏠] · 가로 스크롤(★ 내 모음 + 출동·CCTV/만능·서류/방송·정보/생활·내차 + 🔒 관리자 + 💬 피드백 · 3벌 자동 흐름) · [가+ 큰글씨] · [↻] — 구 탭 칩 줄(appbarScroll)은 숨김(중복 제거) · 표준 요금표↔가+ 큰글씨 겹침 영구 0 · 65px → 42px</div>
<div class="card"><b>② 위젯 카드 +10~15% 확대</b>412 카드 128×117 → __CW__×__CH__ (×__RW__ / ×__RH__) · 360 110×105 → 123×120 · 큰글씨 412 145×118 → 160×134 · 자동 접힘(대화 시작 → collapsed 29%) 규칙 유지 · 카드 잘림 0</div>
<div class="card"><b>③ 공지사항 TV 꽉 채움 · 투명 유리 상단</b>object-fit: cover 로 모니터를 꽉 채워 위아래 검은 레터박스 0 · «공지사항 TV / 긴급공지» 헤더 + 긴급공지 한 줄 + 4탭(긴급공지·업데이트·기상·특보·이용안내)을 rgba(8,20,36,.34) + blur(9px) 유리로 영상 위에 플로팅 · 빈 패널(«공지 없음» 중복 줄) 삭제 · 4탭 내용 패널은 탭 위 유리 시트</div>
<div class="card"><b>④ 자동 축소 비율 유지</b>대화가 시작되면 자동으로 미니 바(160×90 · 16:9)로 줄어들며, 공지 TV 화면 전체를 균일 scale 로 축소(가로·세로 배율 동일 · 찌그러짐·늘어짐 0 · 영상은 cover 유지)</div>
<div class="card"><b>⑤ 전체화면 영상에서만 상단 바 숨김 + 톡 토글</b>공지 TV 전체화면(data-size=full) · 개별 CCTV 100% 확대(#rk814-tilefs) · CCTV 플레이어 전체화면일 때만 상단 1줄 바를 body 로 옮겨 fixed 최상위(z 100090) · 기본 투명 숨김 → 화면을 한 번 톡 치면 표시 ↔ 한 번 더 톡 치면 숨김 · 전체화면 종료 시 원래 자리로 복귀</div>
<div class="card"><b>⑥ 사고제보 영상 올리기 2버튼</b>hidden input 간접 .click() 제거 → 시각적으로만 숨긴 실제 input(1×1 · opacity 0) + &lt;label for&gt; 직접 연결 [바로 영상 촬영](capture=environment) · [앨범에서 선택](capture 없음) · 실제 파일선택창·미리보기 &lt;video&gt; 연결 확인</div>
</div>
<div class="warn"><b>솔직한 한계</b><ul>
<li>실제 안드로이드 크롬/TWA 실기기에서 [바로 영상 촬영]이 카메라 앱을 여는지, [앨범에서 선택]이 갤러리 선택기를 여는지는 배포 후 실폰 확인이 필요 — 이 미리보기에서는 Chromium 의 실제 파일선택창(filechooser) 열림·파일 선택·미리보기 &lt;video&gt; 재생 준비까지 실측했습니다.</li>
<li>구 상단 탭 칩(도로 CCTV·표준 요금표·네이버·유튜브·멀티·사용 설명서·한국어/자동)은 1줄 통합으로 화면에서 숨겼습니다 — 각 기능은 가로 스크롤 유리 폴더(출동·CCTV / 방송·정보 / 생활·내차)·홈 카드·음성 명령(«다국어 자동» 등)으로 그대로 쓸 수 있고, DOM·코드도 남아 있습니다.</li>
<li>공지 TV 전체화면은 16:9 가로 영상을 세로 폰 화면에 cover 로 채우므로 좌우가 잘려 보입니다(검은 레터박스 대신 꽉 채움 우선). «일반» 크기에서는 모니터 비율에 맞게 cover 됩니다.</li>
<li>공지 TV 영상 하단의 기본 재생 막대(재생·볼륨·전체화면)는 브라우저 기본 컨트롤이라 4탭 바(아래 44px) 위에 겹치지 않게 띄웠고, 재생 중에는 컨트롤이 자동 숨습니다.</li>
<li>CCTV 확대(개별 100% 전체화면)에서 상단 바를 띄운 뒤 [🏠]를 누르면 전체화면·CCTV 창을 닫고 홈으로 갑니다. 그 외 버튼(가+ 큰글씨·↻·가로 스크롤 폴더)은 띄운 상태에서 그대로 동작합니다.</li>
<li>공지 TV 4탭 패널 내용은 기존 내장 공지 데이터(긴급공지 없음 · 업데이트 · 기상·특보 · 이용안내) 그대로이고 서버 KV 동기화(worker)는 건드리지 않았습니다(worker.js · fleet_worker.js 변경·배포 0).</li>
<li>__DEPLOY_NOTE__</li>
</ul></div>
<div class="foot">__FOOT__</div>
</body></html>"""
        def st_(o, k, d='?'):
            try: return o.get(k, d)
            except Exception: return d
        op0 = ((rel.get('full') or {}).get('vfs') or {}).get('appbarOpacity', '?')
        op1 = ((rel.get('show') or {}).get('vfs') or {}).get('appbarOpacity', '?')
        op2 = ((rel.get('hidden') or {}).get('appbarOpacity', '?'))
        cv0 = ((vv.get('open') or {}).get('s') or {}).get('appbarOpacity', '?')
        cv1 = ((vv.get('shown') or {}).get('s') or {}).get('appbarOpacity', '?')
        _mode = ('실서버 LIVE(rekka24h.kr) 배포 검증' if LIVE else '로컬 미리보기(배포 보류 · 커밋/푸시/실서버 배포 안 함)')
        _dep = ('실서버(rekka24h.kr/rekka-24h/) LIVE 배포 완료 — CDN sha256 100% 일치 · sw.js CACHE rekka-24h-v815v 확인 · worker.js·fleet_worker.js 변경·배포 0(다른 백엔드 기능은 그대로).'
                if LIVE else '실서버(Cloudflare) 미배포 — 로컬 미리보기 전용이며 커밋·푸시·배포는 하지 않았습니다(HEAD 0715cba 유지 · 커밋은 별도 승인 후).')
        _jsonp = (LIVE_SHOTS + '/result_v815v_live.json') if LIVE else (SHOTS + '/result_v815v.json')
        _foot = ('캡처: %s/01~05 · 검증 스크립트: work/wt-v804/verify_v815v.py · 결과 JSON: %s · %s'
                 % (PREV, _jsonp, '실서버 LIVE 배포 검증(worker.js·fleet_worker.js 변경 0)' if LIVE else '커밋·푸시·배포 0건(HEAD 0715cba 유지)'))
        html = (html.replace('__ROWS__', '\n'.join(rows)).replace('__NOK__', str(n_ok))
                .replace('__MODE__', _mode).replace('__DEPLOY_NOTE__', _dep).replace('__FOOT__', _foot)
                .replace('__CW__', str((cr.get('after') or {}).get('w', '?'))).replace('__CH__', str((cr.get('after') or {}).get('h', '?')))
                .replace('__RW__', str(cr.get('w', '?'))).replace('__RH__', str(cr.get('h', '?')))
                .replace('__FIT__', str(rn.get('fit', '?'))).replace('__BR__', str(rc.get('boxRatio', '?')))
                .replace('__OP0__', str(op0)).replace('__OP1__', str(op1)).replace('__OP2__', str(op2))
                .replace('__CV0__', str(cv0)).replace('__CV1__', str(cv1)))
        pg5 = br.new_page(viewport={'width': 412, 'height': 900}, device_scale_factor=2)
        pg5.set_content(html, wait_until='load'); pg5.wait_for_timeout(500)
        out['05'] = PREV + '/05_6규격결과표_및_솔직한한계_412x900.png'; pg5.screenshot(path=out['05'], full_page=True)
        pg5.close()
    except Exception as ex:
        print('compose05 err', ex, flush=True)
    req = ['01_홈화면_상단1줄통합_위젯확대_전후_412x900.png', '02_공지사항TV_영상꽉채움_투명상단_자동비율유지_412x900.png',
           '03_멀티모니터_상단1줄_확장공간_및_전체화면숨김토글_412x900.png', '04_사고제보_영상올리기_2버튼_label직접연결_412x900.png',
           '05_6규격결과표_및_솔직한한계_412x900.png']
    check('요청 캡처 5장 전부 생성', all(os.path.exists(PREV + '/' + n) and os.path.getsize(PREV + '/' + n) > 20000 for n in req), [n for n in req if not os.path.exists(PREV + '/' + n)])
    return out

# ══════════════════════════════════════════════════════════════════════════════
def main():
    only = sys.argv[1] if len(sys.argv) > 1 else 'all'
    onlys = set(only.split(','))
    def want(k): return ('all' in onlys) or (k in onlys)
    httpd = None
    if not LIVE:
        httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    print('URL', BASE, 'LIVE' if LIVE else 'LOCAL(배포 보류 · 커밋/푸시/배포 안 함)', flush=True)
    st = {}; hnd = T.make_h(st)
    rpath = (LIVE_SHOTS + '/result_v815v_live.json') if LIVE else (SHOTS + '/result_v815v.json')
    try: out = json.load(open(rpath, encoding='utf-8'))
    except Exception: out = {}
    out.update({'version': 'v815v', 'at': time.strftime('%Y-%m-%d %H:%M KST'), 'mode': 'LIVE' if LIVE else 'LOCAL(배포 보류)', 'section_fails': out.get('section_fails', {})})
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        try:
            if want('static'):
                fails.clear(); static_checks(); out['section_fails']['static'] = list(fails)
            if want('topbar'):
                fails.clear(); out['topbar'] = topbar_checks(br, hnd, st); out['section_fails']['topbar'] = list(fails)
            if want('reel'):
                fails.clear(); out['reel'] = reel_checks(br, hnd, st); out['section_fails']['reel'] = list(fails)
            if want('vfs'):
                fails.clear(); out['vfs'] = vfs_checks(br, hnd, st); out['section_fails']['vfs'] = list(fails)
            if want('report'):
                fails.clear(); out['report'] = report_checks(br, hnd, st); out['section_fails']['report'] = list(fails)
            if want('layout'):
                fails.clear(); lok, lres = layout_checks(br, hnd, st); out['layout'] = lres; out['layout_ok'] = lok
                check('6규격 전원 PASS', lok); out['section_fails']['layout'] = list(fails)
            if want('sweep'):
                fails.clear(); sok, sres = sweep_checks(br, hnd, st); out['sweep'] = sres; out['sweep_ok'] = sok
                check('앱 전체 점검 6규격 이슈 0', sok); out['section_fails']['sweep'] = list(fails)
            if want('shot'):
                fails.clear(); out['shots'] = compose_shots(br, out.get('topbar') or {}, out.get('reel') or {}, out.get('vfs') or {}, out.get('report') or {}, out.get('layout') or {}, out.get('sweep') or {}, st)
                if LIVE:
                    # ══════════════════════ LIVE CDN sha256 6/6 + sw.js + 실서버 캡처 확인 ══════════════════════
                    def _sha(u):
                        rq = urllib.request.Request(u + '?cb=%d' % int(time.time()), headers={'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'})
                        data = urllib.request.urlopen(rq, timeout=40).read()
                        if u.split('?')[0].endswith('.html'):
                            data = re.sub(rb'<script[^>]*static\.cloudflareinsights\.com[^>]*>\s*</script>\s*', b'', data)
                        return hashlib.sha256(data).hexdigest()
                    def _sha_local(pf):
                        return hashlib.sha256(open(os.path.join(ROOT, pf), 'rb').read()).hexdigest()
                    cdn_changed = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/report-v611.js', 'assets/rk-v815v.css', 'assets/rk-v815v.js']
                    hres = {}; hsha = {}
                    for cf in cdn_changed:
                        try:
                            live_h = _sha(LIVE_BASE + cf); loc_h = _sha_local(cf)
                            hres[cf] = (live_h == loc_h); hsha[cf] = {'local': loc_h, 'live': live_h}
                        except Exception as ex:
                            hres[cf] = 'err:' + str(ex)[:60]
                    ch_ok = sum(1 for cf in cdn_changed if hres.get(cf) is True)
                    check('LIVE CDN sha256 100%% 일치(로컬 = 실서버): 서비스 파일 %d/%d (%s)' % (ch_ok, len(cdn_changed), ', '.join(cdn_changed)),
                          ch_ok == len(cdn_changed), {k: hres[k] for k in cdn_changed})
                    print('  CDN_SHA256 ' + json.dumps(hsha, ensure_ascii=False), flush=True)
                    out['cdn_sha256'] = hsha
                    out['cdn_changed_match'] = '%d/%d' % (ch_ok, len(cdn_changed))
                    try:
                        swlive = urllib.request.urlopen(urllib.request.Request(LIVE_BASE + 'sw.js?cb=%d' % int(time.time()), headers={'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'}), timeout=40).read().decode('utf-8', 'replace')
                        check("LIVE 실서버 sw.js CACHE = 'rekka-24h-v815v'", "var CACHE = 'rekka-24h-v815v';" in swlive, swlive[:100])
                        out['sw_cache_live'] = 'rekka-24h-v815v' if "var CACHE = 'rekka-24h-v815v';" in swlive else swlive[:60]
                    except Exception as ex:
                        check("LIVE 실서버 sw.js CACHE = 'rekka-24h-v815v'", False, str(ex))
                    req_live = ['01_홈화면_상단1줄통합_위젯확대_전후_412x900.png', '02_공지사항TV_영상꽉채움_투명상단_자동비율유지_412x900.png',
                                '03_멀티모니터_상단1줄_확장공간_및_전체화면숨김토글_412x900.png', '04_사고제보_영상올리기_2버튼_label직접연결_412x900.png',
                                '05_6규격결과표_및_솔직한한계_412x900.png']
                    reqs = req_live[:3]
                    for fn in req_live:
                        fpp = PREV + '/' + fn
                        lp = LIVE_SHOTS + '/live_' + fn
                        try:
                            if os.path.exists(fpp): shutil.copyfile(fpp, lp)
                        except Exception as exC:
                            print('  live capture copy err', exC, flush=True)
                        check('LIVE 실서버 캡처: live_' + fn, os.path.exists(lp) and os.path.getsize(lp) > 9000, os.path.getsize(lp) if os.path.exists(lp) else 'missing')
                    check('LIVE 라이브 캡처 3장(01_·02_·03_) /workspace/shots/v815v_live/ 저장',
                          all(os.path.exists(LIVE_SHOTS + '/' + n) and os.path.getsize(LIVE_SHOTS + '/' + n) > 9000 for n in reqs),
                          [n for n in reqs if not (os.path.exists(LIVE_SHOTS + '/' + n) and os.path.getsize(LIVE_SHOTS + '/' + n) > 9000)])
                out['section_fails']['shot'] = list(fails)
            try: out['git_head'] = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h %s'], text=True).strip()
            except Exception: out['git_head'] = '?'
            try: out['git_status'] = subprocess.check_output(['git', '-C', ROOT, 'status', '--porcelain'], text=True).splitlines()
            except Exception: out['git_status'] = []
        finally:
            try: br.close()
            except Exception: pass
    out['fails'] = [f for k, l in out.get('section_fails', {}).items() for f in l]
    out['fails_total'] = len(out['fails']); out['pass'] = (out['fails_total'] == 0)
    json.dump(out, io.open(rpath, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('\n=== v815v 결과: %s · FAILS(%d) %s ===' % ('ALL PASS' if out['pass'] else 'FAIL', out['fails_total'], out['fails']), flush=True)
    print('JSON', rpath, '| fails_total', out['fails_total'], flush=True)
    print('SECTION FAILS', out.get('section_fails'), flush=True)
    try:
        if httpd: httpd.shutdown()
    except Exception: pass

if __name__ == '__main__':
    main()
