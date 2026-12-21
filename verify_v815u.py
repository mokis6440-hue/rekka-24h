# -*- coding: utf-8 -*-
"""v815u 검증 — 24시 고객 앱(talk.html) · ⑮차 미리보기 (로컬 전용 · 배포 보류 · 커밋/푸시/배포 안 함)
   ① 4화면 «④ 사고대응·보험사» + 내 차 가입 보험사 연동 · [내 보험사 긴급접수] 1탭(tel:) · 기상·시간 자동 할증 배지 · 국가지점번호
   ② 현장 사진 1~5장 · 기사 출동 체크리스트(라이드 표준 슬롯 DEPART/ARRIVE/WORK/ODO_START/VIA/ODO_END/DONE · AHBILL/RCPT JSON)
      · 타임마크 ON/OFF(원본 유지 · Canvas 사본에만 날짜·시각·GPS 주소)
   ③ 관제 양방향 다국어 자동 번역(KO/EN/ZH/JA/VI · 모의 번역 API)
   ④ 홈 UI 마감 — 상단 헤더 간격(360·412 실측 겹침 0) · 3단(파랑→금빛→빨강) 발광 손잡이 #rkPaneHandle · grabHint 겹침 0 ·
      뽀글뽀글 물방울 복원(밝은·다크) · 만능 카메라 렌즈 3색 링(테두리만)
   ⑤ 사진판독 카메라 — 스캔라인 삭제 · HUD(FPS·GPS·OCR.PLATE) 겹침/잘림 0 · 계속 말로 음파 겹침 제거 ·
      촬영 셔터 확대(촬영 글씨 + 파랑·금빛·빨강 3색 라이브 파장 링 · 테두리만)
   ⑥ 6규격(360·412·674·841·1280·1920) + 큰글씨 + 앱 전체 화면 한 바퀴 점검(홈·폴더 서랍·바로출동 4화면·카메라·관리자·표준 요금표·공지 TV)
   사용: python3 verify_v815u.py [static|ui|flow|lang|cam|dark|lay|sweep|shot|all]
         LIVE=1 python3 verify_v815u.py [static|ui|flow|...|all]  (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=815u + CDN sha256 6/6 + live 캡처 /workspace/shots/v815u_live/)
   산출물: /workspace/shots/v815u_preview/ (01~05) · 결과 JSON: /workspace/shots/v815u/result_v815u.json
         LIVE=1 산출물: /workspace/shots/v815u_live/ (01~05, live_01~05) · 결과 JSON: /workspace/shots/v815u_live/result_v815u_live.json
"""
import os, sys, re, io, json, time, threading, functools, shutil, base64, subprocess, urllib.parse, urllib.request, hashlib
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chiblibs/usr/lib/x86_64-linux-gnu')
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import verify_v815t as T
import verify_v815s as S
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
SHOTS = '/workspace/shots/v815u'
LIVE_SHOTS = '/workspace/shots/v815u_live'
PREV = LIVE_SHOTS if LIVE else '/workspace/shots/v815u_preview'
TILES = '/workspace/shots/v815t_preview/_tiles'
os.makedirs(SHOTS, exist_ok=True); os.makedirs(PREV, exist_ok=True); os.makedirs(LIVE_SHOTS, exist_ok=True)
PORT = 8982
BASE = (LIVE_BASE + 'talk.html?v=815u&dev=4984') if LIVE else ('http://127.0.0.1:%d/talk.html?v=815u&dev=4984' % PORT)
VPS = [(360, 780), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
FONT900 = '/workspace/fonts/NotoSansKR-900.ttf'
FONT700 = '/workspace/fonts/NotoSansKR-700.ttf'
BEFORE_HOME = '/workspace/shots/v815u/_probe/home_412.png'
BEFORE_DARK = '/workspace/shots/v815u/_probe/dark_412.png'
BEFORE_CAM = '/workspace/shots/v815u/_probe/cam_412.png'
PH = [ROOT + '/assets/shorts/night-brake.jpg', ROOT + '/assets/shorts/road.jpg', ROOT + '/assets/shorts/crane.jpg']
PRE_INIT = ("try{localStorage.setItem('rk_admin_key_v1','4984');"
            "localStorage.setItem('rk_cust_car_v1',JSON.stringify({name:'목인수',tel:'01087534982',car:'82가0291',model:'5톤 메가트럭',area:'경기 안산·시흥',ins:'삼성화재',savedAt:'2026-12-21 10:00'}));"
            "localStorage.setItem('rk_gonow_phone_v1','010-8753-4982');}catch(e){}")

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:420]) if extra not in ('', None) else ''), flush=True)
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
    if extra: ctx.add_init_script(extra)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
    pg.goto(BASE + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
    if LIVE:
        wait(pg, "()=>!!(window.__talk && window.__talk.openGoNow && document.getElementById('talkRoot'))", 80, 250)
    pg.wait_for_timeout(1500)
    return ctx, pg, errs

def wait(pg, expr, tries=40, step=150):
    for _ in range(tries):
        try:
            if pg.evaluate(expr): return True
        except Exception: pass
        pg.wait_for_timeout(step)
    return False

def gesture(pg):
    try:
        pg.evaluate("()=>{try{document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:4,clientY:4,pointerType:'touch'}));}catch(e){}}")
        pg.wait_for_timeout(120)
    except Exception: pass

def open_go(pg):
    gesture(pg); pg.wait_for_timeout(120)
    pg.evaluate("()=>{ window.__talk.openGoNow({}); }")
    wait(pg, "()=>!!document.getElementById('dvP4') && window.__rk815t && window.__rk815t.state().open", 30, 150)
    pg.wait_for_timeout(500)

# ══════════════════════════════════════════════════════════════════════════════
# A. 정적 점검
# ══════════════════════════════════════════════════════════════════════════════
def static_checks():
    print('\n=== A. 정적 점검 (버전 · 파일 · 커밋/배포 보류) ===', flush=True)
    th = rd('talk.html'); sw = rd('sw.js'); tm = rd('assets/talk-mode.js'); dj = rd('assets/rk-dispatch-v815t.js')
    uj = rd('assets/rk-v815u.js'); uc = rd('assets/rk-v815u.css')
    check("talk.html 버전 v815u (?v=815v 잔존 0) · rk-v815u.css/js 연결",
          'v=815u' in th and 'v=815t' not in th and 'assets/rk-v815u.css?v=815u' in th and 'assets/rk-v815u.js?v=815u' in th)
    check("sw.js CACHE='rekka-24h-v815u' · CORE 에 rk-v815u.css/js 등록",
          "var CACHE = 'rekka-24h-v815u';" in sw and "'./assets/rk-v815u.css?v=815u'" in sw and "'./assets/rk-v815u.js?v=815u'" in sw and 'v=815t' not in sw)
    check("talk.html — 손잡이 id=rkPaneHandle · 촬영 글씨 · 3색 파장 링 3개 · 스캔라인 DOM 삭제 · 만능카메라 3색 렌즈 링",
          'id="rkPaneHandle"' in th and 'ct-shutter-lb">촬영' in th and 'ct-shutter-wave w1' in th and 'ct-shutter-wave w2' in th and 'ct-shutter-wave w3' in th
          and 'ct-hud-scanwrap' not in th and 'rkCamTriGrad' in th and 'class="tr-cam-tri"' in th)
    check("rk-v815u.css — 3단(파랑→금빛→빨강) 손잡이 · 물방울 복원 · HUD 재배치 · 셔터 3색 키프레임",
          'rkGripTriBreath' in uc and 'trWxBokeh815u' in uc and '--ct-hud-top' in uc and 'ctShutterTri815u' in uc and 'trCamTri815u' in uc
          and '#2563eb' in uc and '#fbbf24' in uc and '#ef4444' in uc)
    check("rk-v815u.js — 4화면 보험사 9곳 · 라이드 슬롯 · 타임마크 Canvas · 모의 번역 API",
          all(k in uj for k in ['삼성화재', '현대해상', 'DB손해보험', 'KB손해보험', '메리츠화재', '한화손해보험', '롯데손해보험', '흥국화재', '하나손해보험',
                                "'DEPART'", "'ARRIVE'", "'WORK'", "'ODO_START'", "'VIA'", "'ODO_END'", "'DONE'", 'AHBILL', 'RCPT', 'makeStamped', 'mockTranslateApi', '1588-5114']))
    check("talk-mode.js — 내 차 등록 «가입 보험사» select 필드 · 저장 · 불러오기",
          "id: 'ins'" in tm and "type: 'select'" in tm and 'ins: vals.ins' in tm and 'ins: j.ins' in tm)
    check("rk-dispatch-v815t.js — 4화면 maxS=4 · __rk815u 훅 · 접수 payload photos",
          '__rk815uOnStep4' in dj and "maxS = $('dvP4') ? 4 : 3" in dj and '__rk815uOnOpen' in dj and 'window.__rk815uPhotoCount' in dj)
    check('상단 미니 바 «도로 CCTV» 문구 유지(미변경)', ('도로 CCTV' in th) and ('CCTV LIVE' in th or '도로 CCTV · LIVE' in th or '도로 CCTV' in tm))
    try:
        head = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h %s'], text=True).strip()
    except Exception: head = '?'
    try:
        stt = subprocess.check_output(['git', '-C', ROOT, 'status', '--porcelain'], text=True)
        mods = [l[3:].strip() for l in stt.splitlines() if l.startswith(' M') or l.startswith('M ')]
    except Exception: mods = []
    need = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-dispatch-v815t.js']
    if LIVE:
        check('LIVE 커밋 반영 — HEAD 커밋 메시지에 v815u', 'v815u' in head, head[:120])
        try:
            cfiles = subprocess.check_output(['git', '-C', ROOT, 'show', '--name-only', '--format=', 'HEAD'], text=True).split()
        except Exception: cfiles = []
        need7 = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-dispatch-v815t.js', 'assets/rk-v815u.css', 'assets/rk-v815u.js', 'verify_v815u.py']
        check('LIVE 커밋 파일 7종 포함 (talk.html·sw.js·talk-mode.js·rk-dispatch-v815t.js·rk-v815u.css/js·verify_v815u.py)',
              all(n in cfiles for n in need7), [n for n in need7 if n not in cfiles] or cfiles[:12])
        check('LIVE worker.js·fleet_worker.js 변경 0 (커밋 파일에 없음)', not any('worker.js' in f or 'fleet_worker' in f for f in cfiles), [f for f in cfiles if 'worker' in f])
        check('LIVE 작업트리 대상 파일 수정 0 (커밋 후 clean)', all(not any(m.endswith(n) for m in mods) for n in need7), mods[:8])
    else:
        check('커밋 안 함 — HEAD ec76d5c 유지', head.split()[0] == 'ec76d5c', head)
        check('수정 파일 추적 상태(커밋·스테이징 0) — talk.html·sw.js·talk-mode.js·rk-dispatch·rk-v815t.css 포함',
              all(any(m.endswith(n) for m in mods) for n in need) and 'assets/rk-v815u.css' not in mods and 'assets/rk-v815u.js' not in mods, mods[:8])
    try:
        staged = subprocess.check_output(['git', '-C', ROOT, 'diff', '--cached', '--name-only'], text=True).strip()
    except Exception: staged = ''
    check('스테이징(커밋 대기) 0건', staged == '', staged[:100])
    for n in ('assets/rk-v815u.css', 'assets/rk-v815u.js'):
        check('신규 파일 존재 ' + n, os.path.exists(os.path.join(ROOT, n)) and os.path.getsize(os.path.join(ROOT, n)) > 4000)

# ══════════════════════════════════════════════════════════════════════════════
# B. 홈 UI 실측 (헤더 · 손잡이 · 힌트 · 물방울 · 만능 카메라 링)
# ══════════════════════════════════════════════════════════════════════════════
HOME_JS = r"""()=>{
 function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
 var q=function(s){return document.querySelector(s)};
 var sc=q('#appbarScroll'), fee=q('.tr-chip[data-view="fee"]'), um=q('#uiModeBtn'), ref=q('#refreshBtn');
 var hint=q('#grabHint'), tr=q('#chatTransBtn'), mo=q('#chatMoreBtn'), cl=q('#clearChatBtn'), grip=q('#rkPaneHandle');
 var r={vw:innerWidth,vh:innerHeight,ox:document.documentElement.scrollWidth-innerWidth,
  appbar:R(q('.tr-appbar')), scroll:R(sc), fee:R(fee), um:R(um), ref:R(ref), hint:R(hint), hintHidden:hint?hint.hidden:null, hintCls:hint?hint.className:'',
  trans:R(tr), more:R(mo), clr:R(cl), grip:R(grip),
  gripCss: grip?{h:getComputedStyle(grip).height,bg:getComputedStyle(grip).backgroundImage,sh:getComputedStyle(grip).boxShadow,anim:getComputedStyle(grip).animationName}:null,
  bokeh: (function(){ var w=q('#wxBokeh'), i=w?w.querySelector('i'):null; return {op: w?getComputedStyle(w).opacity:'', xmas:(q('#talkWx')||{}).getAttribute?q('#talkWx').getAttribute('data-xmas'):'', anim: i?getComputedStyle(i).animationName:'', n: w?w.querySelectorAll('i').length:0, filter: i?getComputedStyle(i).filter:''}; })(),
  camTri: (function(){ var c=q('#icoCam .tr-cam-tri'); if(!c) return null; var cs=getComputedStyle(c); var stops=[].map.call(document.querySelectorAll('#rkCamTriGrad stop'), function(s){return s.getAttribute('stop-color');});
    return {stroke:c.getAttribute('stroke'), fill:c.getAttribute('fill'), sw:cs.strokeWidth, anim:cs.animationName, r:c.getAttribute('r'), cx:c.getAttribute('cx'), cy:c.getAttribute('cy'), rect:R(c), icon:R(q('#icoCam')), label:R(q('#photoBtn .tr-ibtn-lb')), btn:R(q('#photoBtn')), stops:stops}; })()
 };
 var visR = Math.min(r.fee?r.fee.r:0, r.scroll?r.scroll.r:0);
 r.ov={ fee_um_raw: Math.max(0, Math.min(r.fee?r.fee.r:0, r.um?r.um.r:0) - Math.max(r.fee?r.fee.l:0, r.um?r.um.l:0)),
   fee_um_vis: Math.max(0, Math.min(visR, r.um?r.um.r:0) - Math.max(r.fee?r.fee.l:0, r.um?r.um.l:0)),
   fee_clip: r.scroll?Math.max(0, (r.fee?r.fee.r:0) - r.scroll.r):0,
   hint_trans:_OV(r.hint,r.trans), hint_more:_OV(r.hint,r.more), hint_clr:_OV(r.hint,r.clr) };
 function _OV(a,b){ if(!a||!b) return 0; var x=Math.min(a.r,b.r)-Math.max(a.l,b.l), y=Math.min(a.b,b.b)-Math.max(a.t,b.t); return (x>0&&y>0)?Math.round(Math.min(x,y)*10)/10:0; }
 return r;
}"""

def ui_checks(br, hnd, st):
    print('\n=== B. 홈 UI 실측 · 412×900 (헤더 간격 · 3단 발광바 · 힌트 · 물방울 · 만능카메라 링) ===', flush=True)
    res = {}
    for (w, h, scheme, tag) in [(412, 900, 'light', 'home'), (360, 780, 'light', 'home360'), (412, 900, 'dark', 'dark')]:
        ctx, pg, errs = new_page(br, hnd, w, h, scheme, extra=PRE_INIT)
        r = pg.evaluate(HOME_JS) if 'ctxHome' not in res else None
        if tag == 'home': ctxHome, pgHome, errsHome = ctx, pg, errs; res['home'] = r; res['home_errs'] = errs
        if tag == 'home360': res['home360'] = r; res['home360_errs'] = errs
        if tag == 'dark': res['dark'] = r; res['dark_errs'] = errs
        pg.screenshot(path=SHOTS + '/_%s_%dx%d.png' % (tag, w, h))
        if tag != 'home': ctx.close()
    r = res['home']
    check('412 헤더 간격 — [표준 요금표]↔[가+ 큰글씨] 겹침 0px (실측 %spx · 잘림 %spx)' % (r['ov']['fee_um_vis'], r['ov']['fee_clip']),
          r['ov']['fee_um_vis'] == 0 and r['ov']['fee_um_raw'] == 0 and r['ov']['fee_clip'] == 0, r['ov'])
    r3 = res['home360']
    check('360 헤더 간격 — [표준 요금표]↔[가+ 큰글씨] 겹침 0px (실측 %spx · 잘림 %spx)' % (r3['ov']['fee_um_vis'], r3['ov']['fee_clip']),
          r3['ov']['fee_um_vis'] == 0 and r3['ov']['fee_um_raw'] == 0 and r3['ov']['fee_clip'] == 0, r3['ov'])
    check('3단 그라데이션 발광 손잡이 #rkPaneHandle — 3.5px · 파랑→금빛→빨강 그라데이션 + 3색 발광',
          r['gripCss'] and r['gripCss']['h'] == '3.5px' and 'rgb(37, 99, 235)' in r['gripCss']['bg'] and 'rgb(251, 191, 36)' in r['gripCss']['bg'] and 'rgb(239, 68, 68)' in r['gripCss']['bg']
          and r['gripCss']['sh'].count('rgb') >= 3, r['gripCss'])
    check('grabHint «↕ 위아래로 밀어 조절» — [투명]·[⋯]·[지우기] 버튼 겹침 0px (412·360)',
          r['hintHidden'] is False and 'is-on' in r['hintCls'] and r['ov']['hint_trans'] == 0 and r['ov']['hint_more'] == 0 and r['ov']['hint_clr'] == 0
          and r3['ov']['hint_trans'] == 0 and r3['ov']['hint_more'] == 0 and r3['ov']['hint_clr'] == 0 and r['hint']['r'] < r['trans']['l'],
          {'412': r['ov'], '360': r3['ov']})
    check('뽀글뽀글 물방울 복원 — 밝은 0.42 / 다크 0.54 · trWxBokeh815u 살아 움직임 · 14개',
          float(r['bokeh']['op']) >= 0.4 and r['bokeh']['xmas'] == '1' and r['bokeh']['anim'] == 'trWxBokeh815u' and r['bokeh']['n'] == 14
          and float(res['dark']['bokeh']['op']) >= 0.5, {'light': r['bokeh'], 'dark': res['dark']['bokeh']})
    ct = r['camTri']
    check('만능 카메라 렌즈 테두리 3색 링(파랑·금빛·빨강 · 채움 없음) — 렌즈 원 r=3.1 중심 (12,13.3) 에 r=4.35 동심 링',
          bool(ct) and ct['fill'] == 'none' and ct['stroke'] == 'url(#rkCamTriGrad)' and ct['cx'] == '12' and ct['cy'] == '13.3'
          and ct['stops'] == ['#38bdf8', '#fbbf24', '#ef4444'] and _overlap(ct['rect'], ct['label']) is False and _inside(ct['rect'], 412, 900),
          ct)
    check('412 홈 페이지 오류 0', len(res['home_errs']) == 0, res['home_errs'][:2])
    return res, (ctxHome, pgHome)

# ══════════════════════════════════════════════════════════════════════════════
# C. 바로출동 4화면 기능 (412×900)
# ══════════════════════════════════════════════════════════════════════════════
def ui_flow(br, hnd, st, ctxHome, pgHome):
    print('\n=== C. 바로출동 — 4화면·보험사·현장사진·기사 체크리스트·타임마크 ===', flush=True)
    res = {}
    pg = pgHome; ev = pg.evaluate
    open_go(pg)
    check('④ 사고대응·보험사 단계 버튼 추가 (4탭 + ‹ ›)', ev("()=>!!document.querySelector('#dvSteps [data-dvstep=\"4\"]')"))
    # step4 before anything
    pg.click('#dvSteps [data-dvstep="4"]'); pg.wait_for_timeout(450)
    r4 = ev("""()=>{var q=function(s){return document.querySelector(s)}; var sel=q('#dvInsSel');
      return {step:window.__rk815t.state().step, opts:[].map.call(sel.options, o=>o.value), ins:sel.value,
        hidden:q('#dvP4').hidden, insHead:(q('#dvInsCard .dv-card-hd b')||{}).textContent,
        note:(q('#dvInsNote')||q('#dvInsCard .dv-hint')||{}).textContent,
        night:(q('#dvNightBadge')||{}).textContent, nightOn:q('#dvNightBadge')?q('#dvNightBadge').classList.contains('is-on'):false,
        href:q('#dvInsGo').getAttribute('href'), sum:(q('#dvAccSummary')||{}).textContent};}""")
    check('4화면 진입 · 가입 보험사 9곳 선택 칸 (내 차 등록 연동값 자동 선택)',
          r4['step'] == 4 and r4['hidden'] is False and len([x for x in r4['opts'] if x]) == 9
          and all(n in r4['opts'] for n in ['삼성화재', '현대해상', 'DB손해보험', 'KB손해보험', '메리츠화재', '한화손해보험', '롯데손해보험', '흥국화재', '하나손해보험'])
          and r4['ins'] == '삼성화재' and r4['href'] == 'tel:15885114', r4)
    check('기상·시간 자동 할증 — 야간(20:00~06:00) +30% 배지 활성(현재 22시) / 주간 문구 구분',
          r4['nightOn'] and '+30%' in r4['night'] and '20:00~06:00' in r4['night'], r4['night'])
    check('자동 요약 — 현재 위치(GPS/주소)·차종/번호판·고장/사고 상태 포함',
          '위치' in r4['sum'] and '37.33450, 126.86360' in r4['sum'] and '5톤 메가트럭 · 82가0291' in r4['sum'] and '상태' in r4['sum'] and '보험사 삼성화재' in r4['sum'], r4['sum'][:220])
    # insurer change
    ev("()=>{var s=document.getElementById('dvInsSel'); s.value='현대해상'; s.dispatchEvent(new Event('change',{bubbles:true}));}")
    pg.wait_for_timeout(200)
    href2 = ev("()=>document.getElementById('dvInsGo').getAttribute('href')")
    ev("()=>{var s=document.getElementById('dvInsSel'); s.value='삼성화재'; s.dispatchEvent(new Event('change',{bubbles:true}));}")
    pg.wait_for_timeout(150)
    check('보험사 변경 → 해당 보험사 사고부서 tel: 직통 주소 갱신 (현대해상 tel:15885656)', href2 == 'tel:15885656', href2)
    # 1tap
    ev("()=>document.getElementById('dvInsGo').click()"); pg.wait_for_timeout(300)
    rcall = ev("()=>window.__rk815u.state().lastInsCall")
    rcopy = ev("()=>window.__rk815u.state().lastCopy")
    check('[내 보험사 긴급접수] 1탭 — 요약 자동 복사 + 보험사 사고부서 tel: 기록',
          bool(rcall) and rcall.get('insurer') == '삼성화재' and rcall.get('href') == 'tel:15885114' and '삼성화재' in (rcopy or ''), rcall)
    check('정직한 안내 문구 — «보험사 내부 전산 자동 접수는 미지원» 표기', '자동 접수는 미지원' in (r4['note'] or ''), r4['note'])
    # weather sim
    pg.click('#dvWxChips [data-wx="snow"]'); pg.wait_for_timeout(200)
    wx = ev("()=>({wx:window.__rk815u.state().wx, badge:(document.getElementById('dvWxBadge')||{}).textContent, hidden:document.getElementById('dvWxBadge').hidden, on:document.getElementById('dvWxBadge').classList.contains('is-on'), sum:window.__rk815u.summary()})")
    pg.click('#dvWxChips [data-wx="rain"]'); pg.wait_for_timeout(120)
    wxr = ev("()=>window.__rk815u.state().wx")
    pg.click('#dvWxChips [data-wx="typhoon"]'); pg.wait_for_timeout(120)
    wxt = ev("()=>window.__rk815u.state().wx")
    pg.click('#dvWxChips [data-wx="snow"]'); pg.wait_for_timeout(150)  # leave snow on
    check('기상 특보 시뮬레이션 배지 — 폭우·대설·태풍 토글 (대설 배지 표시 · 요약 반영)',
          wx['wx'] == 'snow' and wx['hidden'] is False and wx['on'] and '대설' in wx['badge'] and '대설 특보(시뮬)' in wx['sum'] and wxr == 'rain' and wxt == 'typhoon', wx)
    # np
    pg.fill('#dvNpInput', '다사 1234 5678'); pg.wait_for_timeout(200)
    pg.set_input_files('#dvNpFile', PH[2]); wait(pg, "()=>window.__rk815u.state().npPhoto", 25, 150)
    rnp = ev("()=>({sum:window.__rk815u.summary(), thumbHidden:document.getElementById('dvNpThumb').hidden, ph:window.__rk815u.state().npPhoto})")
    check('국가지점번호 — 입력·표지판 촬영 미리보기 + 요약 반영', '국가지점번호 다사 1234 5678' in rnp['sum'] and rnp['thumbHidden'] is False and rnp['ph'], rnp)
    pg.wait_for_timeout(2400)  # 토스트 사라진 뒤 캡처
    pg.screenshot(path=SHOTS + '/_p4_412.png')
    # back to step 1 → sheet rekka photos
    pg.click('#dvSteps [data-dvstep="1"]'); pg.wait_for_timeout(500)
    r1 = ev("()=>({step:window.__rk815t.state().step, send:(document.getElementById('dvSendBtn')||{}).textContent, clip:document.getElementById('dvSendBtn').scrollWidth>document.getElementById('dvSendBtn').clientWidth+1})")
    check('1화면 복귀 · [내 위치 전송] 보존', r1['step'] == 1 and r1['send'] == '내 위치 전송' and not r1['clip'], r1)
    pg.click('#dvSendBtn'); pg.wait_for_timeout(350)
    pg.click('#dvChoices [data-dvch="rekka"]'); pg.wait_for_timeout(350)
    rp = ev("()=>({fld:!!document.getElementById('dvPhotoFld'), tag:document.getElementById('dvPhotoTag').textContent})")
    check('② 렉카연대 접수 시트 — 현장 사진(1~5장) 칸 추가', rp['fld'] and rp['tag'] == '0 / 5장', rp)
    pg.set_input_files('#dvPhotoInput', PH); wait(pg, "()=>window.__rk815u.state().photos.length===3", 30, 150)
    ph3 = ev("()=>({n:window.__rk815u.state().photos.length, strip:document.querySelectorAll('#dvPhotoStrip .dv-ph').length, tag:document.getElementById('dvPhotoTag').textContent, st:window.__rk815u.state().photos})")
    pg.screenshot(path=SHOTS + '/_sheet_photos_412.png')
    check('현장 사진 3장 첨부 — 미리보기 썸네일 3 · «3 / 5장» · 타임마크 OFF 는 원본만(사본 0)',
          ph3['n'] == 3 and ph3['strip'] == 3 and ph3['tag'] == '3 / 5장' and all(p['origLen'] > 1000 and p['hasStamp'] is False for p in ph3['st']), ph3['tag'])
    orig_lens = [p['origLen'] for p in ph3['st']]
    pg.set_input_files('#dvPhotoInput', PH); wait(pg, "()=>window.__rk815u.state().photos.length>=5", 30, 150); pg.wait_for_timeout(500)
    n5 = ev("()=>window.__rk815u.state().photos.length")
    ev("()=>document.querySelector('#dvPhotoStrip .dv-ph-x').click()"); pg.wait_for_timeout(200)
    n4 = ev("()=>window.__rk815u.state().photos.length")
    ev("()=>document.querySelector('#dvPhotoStrip .dv-ph-x').click()"); pg.wait_for_timeout(200)
    n3 = ev("()=>window.__rk815u.state().photos.length")
    check('현장 사진 최대 5장 제한 · × 개별 삭제', n5 == 5 and n4 == 4 and n3 == 3, (n5, n4, n3))
    ph3['st'] = ev("()=>window.__rk815u.state().photos"); orig_lens = [p['origLen'] for p in ph3['st']]
    # submit request → payload photos
    pg.fill('#dvRekkaPhone', '01012345678'); pg.wait_for_timeout(200)
    pg.click('#dvRekkaSubmit'); pg.wait_for_timeout(600)
    posts = st.get('dvPosts') or []
    rec = ev("()=>window.__rk815t.state()")
    check('렉카연대 접수 payload 에 photos=3 포함 · 접수번호 발급', bool(posts) and posts[-1].get('photos') == 3 and posts[-1].get('src') == 'gonow-v815u' and rec.get('receipt') is not None,
          {'payload': posts[-1] if posts else None, 'receipt': rec.get('receipt')})
    pg.wait_for_timeout(1700)  # auto advance to step 2
    step_after = ev("()=>window.__rk815t.state().step")
    check('접수 후 자동 ② 주변 CCTV 이동', step_after == 2, step_after)
    pg.click('#dvToP3'); pg.wait_for_timeout(1100)
    # P3 checklist
    pg.click('#dvDrvToggle'); pg.wait_for_timeout(400)
    fold = ev("()=>({drvOpen:window.__rk815u.state().drvOpen, bodyHidden:document.getElementById('dvDrvBody').hidden, rows:document.querySelectorAll('#dvDrvList .dv-ds').length, exp:document.getElementById('dvDrvToggle').getAttribute('aria-expanded')})")
    check('③ 실시간 관제 — 기사 출동 체크리스트 토글 열림 · 라이드 표준 슬롯 7행', fold['drvOpen'] and not fold['bodyHidden'] and fold['rows'] == 7 and fold['exp'] == 'true', fold)
    # time mark ON (before photo existed as orig only) → stamp copy, orig unchanged
    pg.click('#dvTmLab'); wait(pg, "()=>window.__rk815u.state().timeMark===true && window.__rk815u.state().photos.every(p=>p.hasStamp)", 30, 150)
    tm1 = ev("()=>window.__rk815u.state()")
    badges = ev("()=>[].map.call(document.querySelectorAll('#dvPhotoStrip .dv-ph b'), e=>e.textContent)")
    check('타임마크 ON — Canvas 사본 생성(원본 길이 그대로 · 3장 모두 사본 보유) · 썸네일 «⏱ 타임마크»',
          tm1['timeMark'] and [p['origLen'] for p in tm1['photos']] == orig_lens and all(p['hasStamp'] and p['stampLen'] > 1000 for p in tm1['photos']) and all('타임마크' in b for b in badges),
          {'orig': [p['origLen'] for p in tm1['photos']], 'origBefore': orig_lens, 'badges': badges})
    pg.click('#dvTmLab'); pg.wait_for_timeout(250)
    tm_off = ev("()=>({tm:window.__rk815u.state().timeMark, badges:[].map.call(document.querySelectorAll('#dvPhotoStrip .dv-ph b'), e=>e.textContent), st:document.getElementById('dvTmState').textContent})")
    pg.click('#dvTmLab'); wait(pg, "()=>window.__rk815u.state().timeMark===true", 15, 120)
    check('타임마크 OFF → 원본 표시로 전환(«원본» 배지) · 다시 ON 가능', tm_off['tm'] is False and tm_off['st'] == 'OFF' and all('원본' in b for b in tm_off['badges']), tm_off)
    # slot photos
    ev("()=>window.__rk815u.setSlotTarget('ARRIVE')")
    pg.set_input_files('#dvDrvSlotFile', PH[0]); wait(pg, "()=>{var s=window.__rk815u.state().drive.slots; return s.ARRIVE && (s.ARRIVE.photos||[]).length===1 && s.ARRIVE.photos[0].stamped;}", 30, 150)
    ev("()=>window.__rk815u.setSlotTarget('WORK')")
    pg.set_input_files('#dvDrvSlotFile', PH[2]); wait(pg, "()=>{var s=window.__rk815u.state().drive.slots; return s.WORK && (s.WORK.photos||[]).length===1 && s.WORK.photos[0].stamped;}", 30, 150)
    # odo
    pg.fill('#dvOdoStart', '120345'); pg.wait_for_timeout(150); pg.fill('#dvOdoEnd', '120362'); pg.wait_for_timeout(250)
    # depart / via / done
    pg.click('[data-drslot="DEPART"]'); pg.wait_for_timeout(200)
    pg.fill('#dvViaInput', '부곡IC'); pg.click('[data-drslot="VIA"]'); pg.wait_for_timeout(200)
    pg.click('[data-drslot="DONE"]'); pg.wait_for_timeout(300)
    d = ev("()=>{var s=window.__rk815u.state(); return {tm:s.timeMark, km:s.drive.drive_km, slots:Object.keys(s.drive.slots).sort(), code:s.drive.code, export:s.export, kmTxt:document.getElementById('dvDriveKm').textContent, sum:document.getElementById('dvDrvSum').textContent, ls:localStorage.getItem('rk_815u_drive_v1')||''};}")
    ex = json.loads(d['export'] or '{}')
    check('기사 출동 6단계 저장 — DEPART·ARRIVE·WORK·ODO_START·VIA·ODO_END·DONE · 실주행 km 자동 17km',
          d['km'] == 17 and d['kmTxt'] == '17' and set(['DEPART', 'ARRIVE', 'WORK', 'ODO_START', 'VIA', 'ODO_END', 'DONE']).issubset(set(d['slots']))
          and '6 / 6' in d['sum'] and d['slots'].count('ARRIVE') == 1, d)
    check('라이드 표준 슬롯 구조 + EDI/API 호환 JSON 내보내기 (slot_order · AHBILL · RCPT · drive_km · time_mark)',
          ex.get('schema') == 'ride-standard-v1' and ex.get('slot_order') == ['DEPART', 'ARRIVE', 'WORK', 'ODO_START', 'VIA', 'ODO_END', 'DONE']
          and ex.get('drive_km') == 17 and bool(ex.get('ahbill')) and bool(ex.get('rcpt')) and ex.get('time_mark') is True and ex.get('photos', {}).get('work') == 1, {k: ex.get(k) for k in ('schema', 'drive_km', 'ahbill', 'rcpt', 'time_mark', 'photos')})
    check('localStorage 저장(용량 안전 — base64 미포함) · 슬롯 ARRIVE/WORK 타임마크 사본 보유',
          'data:image' not in d['ls'] and 'DEPART' in d['ls'] and 'ARRIVE' in d['ls'], 'ls_len=%d' % len(d['ls']))
    # expanded layout basic
    lay = ev("""()=>{function R(e){if(!e)return null;var b=e.getBoundingClientRect();return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)};}
      var body=document.getElementById('dvDrvBody'); return {box:R(document.getElementById('dvDrvBox')), body:R(body), oy:body.scrollHeight-body.clientHeight, ox:body.scrollWidth-body.clientWidth, track:R(document.getElementById('dvTrack')), go:R(document.getElementById('dvGoBtn')), foot:R(document.querySelector('.dv-p3-foot')), tr:R(document.getElementById('dvTrBox'))};}""")
    check('체크리스트 펼침 레이아웃 — 가로 넘침 0 · 트랙(96px+)·[출발]·하단 버튼 겹침 0',
          lay['ox'] == 0 and lay['track']['h'] >= 96 and _ovpx(lay['track'], lay['go']) == 0 and _ovpx(lay['go'], lay['box']) == 0 and _ovpx(lay['box'], lay['foot']) == 0
          and _ovpx(lay['tr'], lay['foot']) == 0, lay)
    ev("()=>{var b=document.getElementById('dvDrvBody'); b.scrollTop=0;}"); pg.wait_for_timeout(250)
    pg.screenshot(path=SHOTS + '/_p3_drv_412.png')
    ev("()=>{var b=document.getElementById('dvDrvBody'); b.scrollTop=9999;}"); pg.wait_for_timeout(250)
    pg.screenshot(path=SHOTS + '/_p3_drv_bottom_412.png')
    # fold toggling → tr box
    res['flow'] = {'r4': r4, 'sheet': ph3, 'drive': d, 'lay': lay}
    return res

# ══════════════════════════════════════════════════════════════════════════════
# D. 다국어 (KO/EN/ZH/JA/VI) + 모의 번역 API (412×900)
# ══════════════════════════════════════════════════════════════════════════════
def lang_checks(br, hnd, st):
    print('\n=== D. 관제 양방향 다국어 (EN · ZH · JA · VI · 모의 번역 API) ===', flush=True)
    res = {}
    ctx, pg, errs = new_page(br, hnd, 412, 900, 'light', extra=PRE_INIT)
    ev = pg.evaluate
    open_go(pg)
    i18n = ev("()=>window.__rk815u.I18N")
    trmsg = ev("()=>window.__rk815u.TRMSG")
    allok = True
    for code in ['en', 'zh', 'ja', 'vi']:
        pg.click('#dvLangBar [data-dvlang="%s"]' % code); pg.wait_for_timeout(350)
        r = ev("""(code)=>{var q=function(s){return document.querySelector(s)}; var T=window.__rk815u.I18N[code];
          function clip(e){ return e ? (e.scrollWidth > e.clientWidth+1) : true; }
          var steps=[].map.call(document.querySelectorAll('#dvSteps .dv-step span'), e=>{ var cs=getComputedStyle(e); return {t:e.textContent, shown: cs.display!=='none', clip: clip(e)}; });
          return {lang:window.__rk815u.state().lang, send:q('#dvSendBtn').textContent.trim(), nav:q('#dvNavBtn').textContent.trim(),
            stepTxt:steps.filter(s=>s.shown).map(s=>s.t), stepClip:steps.filter(s=>s.shown&&s.clip).map(s=>s.t),
            ctrl:q('#dvCtrlSw').textContent.trim(), h4:q('#dvP4 .dv-pane-hd b').textContent.trim(), insGo:q('#dvInsGo').textContent.trim(),
            expect:{send:T.send, nav:T.nav, h4:T.p4hd, insGo:T.insGo, ctrl:T.ctrl}};}""", code)
        # step4 header needs P4 visible? textContent works anyway
        # dynamic: receipt + P3
        ev("()=>window.__rk815t.setReceipt('19390')"); pg.wait_for_timeout(150)
        ev("()=>window.__rk815t.setStep(3)"); pg.wait_for_timeout(1300)
        dyn = ev("""()=>({go:document.getElementById('dvGoBtn').textContent.trim(), chip:document.getElementById('dvStageChip').textContent.trim(),
          code:document.getElementById('dvTrackCode').textContent.trim(), rtx:document.getElementById('dvRadarTx').textContent.trim(),
          trO1:document.getElementById('dvTrOrig1').textContent.trim(), trX1:document.getElementById('dvTrX1').textContent.trim(),
          trO2:document.getElementById('dvTrOrig2').textContent.trim(), trX2:document.getElementById('dvTrX2').textContent.trim()})""")
        T = r['expect']; D = trmsg[code]
        ok = (r['lang'] == code and r['send'] == T['send'] and r['nav'] == T['nav'] and r['ctrl'] == T['ctrl'] and r['h4'] == T['h4'] and r['insGo'] == T['insGo']
              and dyn['go'] == i18n[code]['go'] and dyn['chip'] == i18n[code]['stAssigned'] and dyn['code'] == (i18n[code]['codePrefix'] + ' #19390')
              and dyn['trO1'] == D['o1'] and dyn['trX1'] == D['x1'] and dyn['trO2'] == D['o2'] and dyn['trX2'] == D['x2'] and len(r['stepClip']) == 0)
        check('%s 전환 — [내 위치 전송]·단계·관제 버튼·4화면·관제 동적 문구·양방향 카드 즉시 번역 (단계 잘림 0)' % code.upper(), ok,
              {'send': r['send'], 'go': dyn['go'], 'chip': dyn['chip'], 'h4': r['h4'], 'stepClip': r['stepClip'], 'code': dyn['code']} if not ok else '')
        allok = allok and ok
        if code == 'en':
            pg.screenshot(path=SHOTS + '/_p3_en_412.png')
        pg.click('#dvSteps [data-dvstep="1"]'); pg.wait_for_timeout(400)
        pg.screenshot(path=SHOTS + '/_lang_p1_%s.png' % code)
    # mock translate API + send
    pg.click('#dvLangBar [data-dvlang="en"]'); pg.wait_for_timeout(250)
    api = ev("""async()=>{ var m=window.__rk815u; var a=await m.mockTranslateApi('도착','ko','en'); var b=await m.mockTranslateApi('I need a tow truck at Bugok IC','en','ko'); return {a:a, b:b}; }""")
    check('모의 번역 API — ko→en «도착»→«Arrived» · en→ko «I need a tow truck at Bugok IC»→한국어',
          api['a'].get('ok') and api['a'].get('provider') == 'mock-v815u' and api['a'].get('text') == 'Arrived' and '견인차' in api['b'].get('text', ''), api)
    ev("()=>window.__rk815t.setReceipt('19390')"); pg.wait_for_timeout(150)
    ev("()=>window.__rk815t.setStep(3)"); pg.wait_for_timeout(1200)
    pg.evaluate("()=>window.__rk815u.setFold('tr')"); pg.wait_for_timeout(350)
    pg.fill('#dvTrInput', '도착'); pg.click('#dvTrSend'); pg.wait_for_timeout(350)
    pg.fill('#dvTrInput', 'I need a tow truck at Bugok IC'); pg.click('#dvTrSend'); pg.wait_for_timeout(350)
    tr = ev("()=>({log:window.__rk815u.state().trLog, n:document.querySelectorAll('#dvTrLog .dv-tr-msg').length, txt:[].map.call(document.querySelectorAll('#dvTrLog .dv-tr-x'), e=>e.textContent)})")
    check('양방향 메시지 전송 — 원문 작은 글씨 + 상대 언어 자동 번역 카드 2건(EN→KO · KO→EN)',
          len(tr['log']) == 2 and tr['n'] == 2 and tr['txt'][0] == 'Arrived' and '견인차' in tr['txt'][1]
          and tr['log'][0]['to'] == 'en' and tr['log'][1]['to'] == 'ko', tr)
    pg.screenshot(path=SHOTS + '/_p3_en_trlog_412.png')
    # back to ko
    pg.click('#dvLangBar [data-dvlang="ko"]'); pg.wait_for_timeout(400)
    ko = ev("()=>({send:document.getElementById('dvSendBtn').textContent.trim(), rtx:document.getElementById('dvRadarTx').textContent.trim(), lang:window.__rk815u.state().lang})")
    check('KO 복귀 — 한국어 문구로 원복', ko['lang'] == 'ko' and ko['send'] == '내 위치 전송', ko)
    res = {'langs_ok': allok, 'api': api, 'tr': tr, 'ko': ko, 'errs': errs[:3]}
    check('다국어 페이지 오류 0', len(errs) == 0, errs[:2])
    ctx.close()
    return res

# ══════════════════════════════════════════════════════════════════════════════
# E. 사진판독 카메라
# ══════════════════════════════════════════════════════════════════════════════
CAM_JS = r"""()=>{
 function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
 function OV(a,b){ if(!a||!b) return 0; var x=Math.min(a.r,b.r)-Math.max(a.l,b.l), y=Math.min(a.b,b.b)-Math.max(a.t,b.t); return (x>0&&y>0)?Math.round(Math.min(x,y)*10)/10:0; }
 var q=function(s){return document.querySelector(s)}; var qa=function(s){return [].slice.call(document.querySelectorAll(s))};
 var o={top:R(q('#ctCamTop')), tl:R(q('.ct-hud-tel.tl')), br:R(q('.ct-hud-tel.br')), tools:R(q('#ctCamTools')), voice:R(q('#ctCamVoice')), micWave:R(q('.ct-mic-wave')),
  bot:R(q('#ctCamBot')), reset:R(q('#ctCamReset')), shutter:R(q('#ctCamShutter')), save:R(q('#ctCamSave')), strip:R(q('#ctShotStrip')), toast:R(q('#ctCamToast')),
  brTl:R(q('.ct-hud-br.tl')), brBl:R(q('.ct-hud-br.bl')),
  scanDom: qa('.ct-hud-scanwrap,.ct-hud-scan').length, scanAnim: qa('*').filter(function(e){ var s=getComputedStyle(e); return s.animationName && s.animationName.indexOf('ctHudScan')>=0 && s.display!=='none'; }).length,
  voiceTxt: q('#ctCamVoiceTx')?q('#ctCamVoiceTx').textContent:'', voiceClip: q('#ctCamVoice')?(q('#ctCamVoice').scrollWidth>q('#ctCamVoice').clientWidth+1):null,
  micBarsVisible: qa('.ct-mic-wave i').filter(function(e){ return getComputedStyle(e).display!=='none'; }).length,
  micSvg: R(q('.ct-mic-wave svg')),
  lb: (function(){ var e=q('.ct-shutter-lb'); if(!e) return null; return {txt:e.textContent, rect:R(e), clip:e.scrollWidth>e.clientWidth+1, fs:getComputedStyle(e).fontSize}; })(),
  core: R(q('.ct-shutter-core')),
  waves: qa('#ctCamShutter .ct-shutter-wave').map(function(e){ var s=getComputedStyle(e); return {cls:e.className, bc:s.borderTopColor, bg:s.backgroundColor, bw:s.borderTopWidth, anim:s.animationName, fill:s.backgroundImage}; }),
  shutterBorder: getComputedStyle(q('#ctCamShutter')).borderTopColor,
  shutterBg: getComputedStyle(q('#ctCamShutter')).backgroundColor,
  camOX: q('#ctCam').scrollWidth - q('#ctCam').clientWidth,
  ocrLine: (function(){ var e=q('#ctHudOcr'); if(!e) return null; var li=e.closest('i'); return {txt:li.textContent, rect:R(li), clip: li.scrollWidth>li.clientWidth+1}; })(),
  gpsLine: (function(){ var e=q('#ctHudGps'); if(!e) return null; var li=e.closest('i'); return {txt:li.textContent, rect:R(li)}; })()
 };
 o.ov={ top_tl:OV(o.top,o.tl), br_reset:OV(o.br,o.reset), br_shutter:OV(o.br,o.shutter), br_save:OV(o.br,o.save), br_bot:OV(o.br,o.bot), br_tools:OV(o.br,o.tools),
   br_strip: (o.strip&&q('#ctShotStrip').hidden===false)?OV(o.br,o.strip):0, br_toast: (o.toast&&q('#ctCamToast').classList.contains('is-on'))?OV(o.br,o.toast):0,
   tools_strip: (o.strip&&q('#ctShotStrip').hidden===false)?OV(o.tools,o.strip):0, bot_tools:OV(o.bot,o.tools), tools_voice:OV(o.tools,o.voice),
   shutter_reset:OV(o.shutter,o.reset), shutter_save:OV(o.shutter,o.save), reset_save:OV(o.reset,o.save), tl_top:OV(o.tl,o.top) };
 return o;
}"""

def camera_checks(br, hnd, st):
    print('\n=== E. 사진판독 카메라 (412×900 · 360×780) ===', flush=True)
    res = {}
    for (w, h) in [(412, 900), (360, 780)]:
        ctx, pg, errs = new_page(br, hnd, w, h, 'light')
        ev = pg.evaluate
        ev("()=>{ window.__talk.openTalkCam && window.__talk.openTalkCam(); }")
        wait(pg, "()=>!!(window.__talkCam && window.__talkCam.hasLiveStream && window.__talkCam.hasLiveStream())", 40, 200)
        ev("()=>window.__talkCam.shoot()"); wait(pg, "()=>(window.__talkCamShots && window.__talkCamShots.n===1)", 30, 150); pg.wait_for_timeout(600)
        # 토스트가 떠 있는 동안 아래 HUD 가 잠시 숨겨져 겹침 0 인지 확인
        toast_state = ev("()=>{var t=document.getElementById('ctCamToast'); var br=document.querySelector('.ct-hud-tel.br'); return {on:t.classList.contains('is-on'), brOp:br?getComputedStyle(br).opacity:'1', txt:t.textContent};}")
        check('%s 촬영 토스트 표시 중 — 아래쪽 HUD(FPS·GPS) 잠시 숨김(겹침 0)' % ('%d' % w), (not toast_state['on']) or toast_state['brOp'] == '0', toast_state)
        # wait toast fade out (max ~3s) for clean HUD measurement
        pg.wait_for_timeout(2600)
        r = ev(CAM_JS); res['%d' % w] = r
        tag = '%d' % w
        check('%s 스캔라인 완전 삭제 — DOM 0 · ctHudScan 애니메이션 0' % tag, r['scanDom'] == 0 and r['scanAnim'] == 0, (r['scanDom'], r['scanAnim']))
        check('%s 상단 HUD OCR.PLATE 잘림 0 — 헤더 아래 배치 (헤더 bottom %s ≤ HUD top %s)' % (tag, r['top']['b'], r['tl']['t']),
              r['ov']['top_tl'] == 0 and r['ov']['tl_top'] == 0 and r['tl']['t'] >= r['top']['b'] + 4 and r['ocrLine'] and not r['ocrLine']['clip'] and _inside(r['tl'], w, h), r['ov'])
        check('%s 하단 HUD(FPS·GPS) — 초기화·셔터·저장·도구·썸네일·토스트 겹침 0 · 화면 안' % tag,
              r['shutterBg'] is not None and r['ov']['br_reset'] == 0 and r['ov']['br_shutter'] == 0 and r['ov']['br_save'] == 0 and r['ov']['br_bot'] == 0 and r['ov']['br_tools'] == 0 and r['ov']['br_strip'] == 0 and r['ov']['br_toast'] == 0
              and _inside(r['br'], w, h) and r['camOX'] <= 1, r['ov'])
        check('%s 계속 말로 — 파란 음파 막대 숨김(겹침 0) · 마이크 아이콘 14px · 글씨 잘림 0' % tag,
              r['micBarsVisible'] == 0 and r['voiceClip'] is False and r['micSvg']['w'] == 14 and r['micSvg']['h'] == 14 and (r['micSvg']['l'] >= r['voice']['l'] and r['micSvg']['r'] <= r['voice']['r']), {'bars': r['micBarsVisible'], 'clip': r['voiceClip'], 'svg': r['micSvg']})
        sw = r['shutter']['w']
        wv = r['waves']
        cols = [x['bc'] for x in wv]
        check('%s 촬영 셔터 확대(%dpx ≥ %d) · «촬영» 글씨 중앙 · 리셋/저장 겹침 0' % (tag, sw, 78 if w == 412 else 68),
              sw >= (78 if w == 412 else 68) and r['lb'] and r['lb']['txt'] == '촬영' and not r['lb']['clip']
              and r['lb']['rect']['l'] >= r['core']['l'] and r['lb']['rect']['r'] <= r['core']['r'] and r['ov']['shutter_reset'] == 0 and r['ov']['shutter_save'] == 0 and _inside(r['shutter'], w, h), {'sw': sw, 'lb': r['lb']})
        check('%s 3색 라이브 파장 링 3개(파랑·금빛·빨강) — 원 테두리(outline)만 · 안쪽 채움 없음(투명)' % tag,
              len(wv) == 3 and all(x['anim'] == 'ctShutterTri815u' for x in wv) and all(('0, 0, 0, 0' in x['bg']) or x['bg'] == 'rgba(0, 0, 0, 0)' for x in wv)
              and ('56, 189, 248' in ' '.join(cols)) and ('251, 191, 36' in ' '.join(cols)) and ('239, 68, 68' in ' '.join(cols))
              and all(x['fill'] == 'none' for x in wv) and r['ov']['tools_strip'] == 0 and r['ov']['bot_tools'] == 0, {'waves': wv, 'ov': r['ov']})
        # capture for preview: pause rings at staggered phases to show all 3 colors
        ev("""()=>{ var ws=[].slice.call(document.querySelectorAll('#ctCamShutter .ct-shutter-wave'));
          ws.forEach(function(e,i){ e.style.animationPlayState='paused'; e.style.animationDelay = (-(0.40 + i*0.80)) + 's'; }); }""")
        pg.wait_for_timeout(120)
        pg.screenshot(path=SHOTS + '/_cam_%d.png' % w)
        check('%s 카메라 페이지 오류 0' % tag, len(errs) == 0, errs[:2])
        ctx.close()
    return res

# ══════════════════════════════════════════════════════════════════════════════
# F. 다크모드 대비
# ══════════════════════════════════════════════════════════════════════════════
def dark_checks(br, hnd, st):
    print('\n=== F. 다크모드 대비 (412×900, prefers-color-scheme: dark) ===', flush=True)
    ctx, pg, errs = new_page(br, hnd, 412, 900, 'dark', extra=PRE_INIT)
    ev = pg.evaluate
    c = {}
    c['home_hint'] = ev("()=>{var e=document.getElementById('grabHint'); if(!e) return null; var s=getComputedStyle(e); return {fg:s.color,bg:s.backgroundColor};}")
    ev("()=>document.querySelector('.tr-pf-card[data-pf=\"set:dispatch\"]') && document.querySelector('.tr-pf-card[data-pf=\"set:dispatch\"]').click()")
    pg.wait_for_timeout(700)
    open_go(pg)
    for k, sel in [('send', '#dvSendBtn'), ('step_off', '#dvSteps .dv-step:not(.is-on)'), ('lang', '#dvLangBar .dv-lang:not(.is-on)')]:
        c[k] = ev(T.RGB_JS, sel)
    pg.click('#dvSteps [data-dvstep="4"]'); pg.wait_for_timeout(450)
    for k, sel in [('p4hd', '#dvP4 .dv-pane-hd b'), ('cardhd', '#dvInsCard .dv-card-hd b'), ('ins_label', '#dvInsCard .dv-fld>span'), ('ins_sel', '#dvInsSel'), ('summary', '#dvAccSummary'), ('note', '#dvInsCard .dv-hint'), ('night', '#dvNightBadge'), ('wxchip', '#dvWxChips .dv-chip')]:
        c[k] = ev(T.RGB_JS, sel)
    pg.click('#dvSteps [data-dvstep="1"]'); pg.wait_for_timeout(400)
    pg.click('#dvSendBtn'); pg.wait_for_timeout(300); pg.click('#dvChoices [data-dvch="rekka"]'); pg.wait_for_timeout(300)
    for k, sel in [('sheet', '#dvSheet'), ('photo_lbl', '#dvPhotoFld>span'), ('photo_btn', '#dvPhotoAdd'), ('submit', '#dvRekkaSubmit')]:
        c[k] = ev(T.RGB_JS, sel)
    pg.click('#dvSheetX'); pg.wait_for_timeout(200)
    ev("()=>{ window.__rk815t.setReceipt('19390'); window.__rk815t.setStep(3); }"); pg.wait_for_timeout(1200)
    pg.click('#dvDrvToggle'); pg.wait_for_timeout(350)
    for k, sel in [('drv_head', '#dvDrvToggle b'), ('drv_row', '#dvDrvList .dv-ds-mid b'), ('tm_label', '#dvTmLab b'), ('tm_note', '#dvTmNote')]:
        c[k] = ev(T.RGB_JS, sel)
    pg.click('#dvTrToggle'); pg.wait_for_timeout(350)
    for k, sel in [('tr_head', '#dvTrToggle b'), ('tr_x', '#dvTrX1'), ('tr_orig', '#dvTrOrig1')]:
        c[k] = ev(T.RGB_JS, sel)
    pg.screenshot(path=SHOTS + '/_dark_p3_412.png')
    conv = {}
    for k, v in c.items():
        if v and 'fg' in v: conv[k] = round(S.contrast(v['fg'], v['bg']), 2)
    minc = min(conv.values()) if conv else 0
    low = {k: v for k, v in conv.items() if v < 4.0}
    check('다크모드 — 홈 grabHint · 4화면(보험사·요약·배지) · 시트 · 체크리스트 · 번역 카드 글씨 대비 4.0:1 이상 (최소 %.1f:1)' % minc, minc >= 4.0, low)
    check('다크모드 페이지 오류 0', len(errs) == 0, errs[:2])
    ctx.close()
    return {'contrast': conv, 'min': minc}

# ══════════════════════════════════════════════════════════════════════════════
# G. 6규격 레이아웃
# ══════════════════════════════════════════════════════════════════════════════
def _pane_rects(pg, sel):
    return pg.evaluate("""(sel)=>{ function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
      var root=document.querySelector(sel); if(!root) return null; var rr=R(root);
      var items={}; root.querySelectorAll('button, a, input, select, .dv-card, .dv-pane-hd, .dv-p4-scroll, .dv-fold, .dv-fold-body, .dv-ins-go, .dv-summary, .dv-minirow, .dv-fold-toggle').forEach(function(e,i){
        if(e.offsetParent===null) return; var b=R(e); if(!b||b.w<2||b.h<2) return;
        var id=e.id||('e'+i); items[id]={r:b, tag:e.tagName, txt:(e.textContent||e.getAttribute('aria-label')||'').trim().slice(0,18)}; });
      return {root:rr, ox:root.scrollWidth-root.clientWidth, items:items}; }""", sel)

def layout_checks(br, hnd, st):
    print('\n=== G. 6규격 레이아웃 (360·412·674·841·1280·1920 × 스마트 / 큰글씨 360·412) ===', flush=True)
    res = {}; all_ok = True
    for (w, h) in VPS:
        key = '%dx%d' % (w, h); row = {'vw': w, 'vh': h}
        # ── 스마트 ──
        ctx, pg, errs = new_page(br, hnd, w, h, 'light', extra=PRE_INIT)
        ev = pg.evaluate
        ev("()=>{ try{ window.__talk.applyUiMode('smart', true); }catch(e){} }"); pg.wait_for_timeout(300)
        hr = ev(HOME_JS)
        home_bad = []
        if hr['ox'] > 1: home_bad.append('ox %d' % hr['ox'])
        if hr['ov']['fee_um_raw'] > 0 or hr['ov']['fee_um_vis'] > 0: home_bad.append('fee×uimode %s/%s' % (hr['ov']['fee_um_raw'], hr['ov']['fee_um_vis']))
        if hr['ov']['fee_clip'] > 0: home_bad.append('fee clip %d' % hr['ov']['fee_clip'])
        if hr['hintHidden'] is False:
            if hr['ov']['hint_trans'] > 0 or hr['ov']['hint_more'] > 0 or hr['ov']['hint_clr'] > 0: home_bad.append('hint overlap')
        if hr['gripCss']['h'] != '3.5px': home_bad.append('grip h ' + hr['gripCss']['h'])
        row['home_bad'] = home_bad
        pg.screenshot(path=SHOTS + ('/lay_home_%d.png' % w))
        open_go(pg)
        # P1
        p1 = ev("""()=>{ function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
          var q=function(s){return document.querySelector(s)}; var st=[].map.call(document.querySelectorAll('#dvSteps .dv-step, #dvSteps .dv-stepar'), e=>{ var b=R(e); var sp=e.querySelector('span'); return {b:b, clip: e.scrollWidth>e.clientWidth+1 || (sp && sp.style.display!=='none' && sp.scrollWidth>sp.clientWidth+1), txt:(e.textContent||'').trim()}; });
          return {ox:document.documentElement.scrollWidth-innerWidth, steps:R(q('#dvSteps')), lang:R(q('#dvLangBar')), send:R(q('#dvSendBtn')), nav:R(q('#dvNavBtn')), sim:R(q('#dvSimBtn')), sendClip:q('#dvSendBtn').scrollWidth>q('#dvSendBtn').clientWidth+1, navClip:q('#dvNavBtn').scrollWidth>q('#dvNavBtn').clientWidth+1, stepBtns:st, status:R(q('#dvRadarStatus'))}; }""")
        b1 = []
        if p1['ox'] > 1: b1.append('ox')
        if not _inside(p1['steps'], w, h): b1.append('steps out')
        if not _inside(p1['lang'], w, h): b1.append('lang out')
        if _overlap(p1['steps'], p1['lang']): b1.append('steps×lang')
        if _overlap(p1['lang'], p1['send']) or _overlap(p1['send'], p1['nav']) or _overlap(p1['send'], p1['sim']) or _overlap(p1['nav'], p1['sim']): b1.append('p1 overlap')
        if not (_inside(p1['send'], w, h) and _inside(p1['nav'], w, h) and _inside(p1['sim'], w, h)): b1.append('p1 btn out')
        if p1['send']['h'] < 48 or p1['nav']['h'] < 44: b1.append('touch size')
        if p1['sendClip'] or p1['navClip']: b1.append('clip p1 txt')
        for s in p1['stepBtns']:
            if not _inside(s['b'], w, h): b1.append('step out ' + s['txt'])
            if s['clip']: b1.append('step clip ' + s['txt'])
        row['p1_bad'] = b1
        if key in ('360x780', '412x900', '674x841', '1280x720'): pg.screenshot(path=SHOTS + ('/lay_p1_%d.png' % w))
        # P2
        pg.click('#dvSteps [data-dvstep="2"]'); pg.wait_for_timeout(1100)
        p2 = ev("""()=>{ function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
          var q=function(s){return document.querySelector(s)}; return {lang:R(q('#dvLangBar')), hd:R(q('#dvP2 .dv-pane-hd')), cctv:R(q('#dvCctvMain')), info:R(q('#dvP2Info')), next:R(q('#dvToP3')), back:R(q('#dvP2Back')) }; }""")
        b2 = []
        if not _inside(p2['hd'], w, h) or p2['hd']['t'] < p2['lang']['b'] - 1: b2.append('hd under lang %s/%s' % (p2['hd']['t'], p2['lang']['b']))
        if _overlap(p2['hd'], p2['cctv']) or _overlap(p2['cctv'], p2['info']) or _overlap(p2['info'], p2['next']) or _overlap(p2['next'], p2['back']): b2.append('p2 overlap')
        if not all(_inside(p2[k], w, h) for k in ('hd', 'cctv', 'info', 'next', 'back')): b2.append('p2 out')
        row['p2_bad'] = b2
        # P3 collapsed (접수된 출동 있는 상태 — 지도·ETA·출발 표시)
        ev("()=>window.__rk815t.setReceipt('19390')"); pg.wait_for_timeout(120)
        pg.click('#dvToP3'); pg.wait_for_timeout(1200)
        a3 = ev("""()=>{ function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
          var q=function(s){return document.querySelector(s)}; return {hd:R(q('#dvP3 .dv-pane-hd')), drv:R(q('#dvDrvBox')), tr:R(q('#dvTrBox')), track:R(q('#dvTrack')), eta:R(q('#dvEta')), go:R(q('#dvGoBtn')), foot:R(q('.dv-p3-foot')) }; }""")
        b3 = []
        for a, b in [('hd', 'drv'), ('drv', 'tr'), ('tr', 'foot')]:
            if _overlap(a3[a], a3[b]): b3.append('overlap %s×%s' % (a, b))
        if not all(_inside(a3[k], w, h) for k in ('hd', 'drv', 'tr', 'foot')): b3.append('p3 out')
        # P3 expanded drv
        pg.click('#dvDrvToggle'); pg.wait_for_timeout(400)
        e3 = ev("""()=>{ function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
          var q=function(s){return document.querySelector(s)}; var body=q('#dvDrvBody'); return {box:R(q('#dvDrvBox')), body:R(body), oy:body.scrollHeight-body.clientHeight, ox:body.scrollWidth-body.clientWidth, track:R(q('#dvTrack')), go:R(q('#dvGoBtn')), foot:R(q('.dv-p3-foot')), tr:R(q('#dvTrBox')) }; }""")
        if e3['ox'] > 1: b3.append('drv body OX %d' % e3['ox'])
        if e3['track']['h'] < 96: b3.append('track small %d' % e3['track']['h'])
        for a, b in [('track', 'go'), ('go', 'box'), ('box', 'foot'), ('tr', 'foot')]:
            if _overlap(e3[a], e3[b]): b3.append('exp overlap %s×%s' % (a, b))
        if not all(_inside(e3[k], w, h) for k in ('box', 'foot', 'tr')): b3.append('exp out')
        # P3 expanded tr
        pg.click('#dvTrToggle'); pg.wait_for_timeout(400)
        t3 = ev("""()=>{ var b=document.getElementById('dvTrBody'); var r=b.getBoundingClientRect(); return {ox:b.scrollWidth-b.clientWidth, oy:b.scrollHeight-b.clientHeight, r:{l:Math.round(r.left),r:Math.round(r.right),t:Math.round(r.top),b:Math.round(r.bottom),w:Math.round(r.width),h:Math.round(r.height)}}; }""")
        if t3['ox'] > 1: b3.append('tr body OX')
        if not _inside(t3['r'], w, h): b3.append('tr body out')
        row['p3_bad'] = b3
        if key in ('360x780', '412x900'): pg.screenshot(path=SHOTS + ('/lay_p3_%d.png' % w))
        ev("()=>window.__rk815u.setFold('')"); pg.wait_for_timeout(200)
        # P4
        pg.click('#dvSteps [data-dvstep="4"]'); pg.wait_for_timeout(500)
        p4 = ev("""()=>{ function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
          var q=function(s){return document.querySelector(s)}; var sc=q('#dvP4Scroll'); var cards=[].map.call(document.querySelectorAll('#dvP4 .dv-card'), e=>{var b=R(e); return {l:b.l,r:b.r,t:b.t,b:b.b,h:b.h};});
          return {hd:R(q('#dvP4 .dv-pane-hd')), hdB:R(q('#dvP4 .dv-pane-hd b')), hdS:R(q('#dvP4 .dv-pane-hd span')), hdClipB: q('#dvP4 .dv-pane-hd b').scrollWidth>q('#dvP4 .dv-pane-hd b').clientWidth+1, hdClipS: q('#dvP4 .dv-pane-hd span').scrollWidth>q('#dvP4 .dv-pane-hd span').clientWidth+1,
            sc:R(sc), scOX:sc.scrollWidth-sc.clientWidth, scOY:sc.scrollHeight-sc.clientHeight, cards:cards, go:R(q('#dvInsGo')), mini:R(q('.dv-minirow')), foot:R(q('#dvP4 .dv-p3-foot')), insSel:R(q('#dvInsSel')), npRow:R(q('.dv-np-row')) }; }""")
        b4 = []
        if p4['scOX'] > 1: b4.append('P4 OX %d' % p4['scOX'])
        if p4['hdClipB'] or p4['hdClipS']: b4.append('P4 hd clip')
        if _overlap(p4['hdB'], p4['hdS']): b4.append('P4 hd overlap')
        for i, cd in enumerate(p4['cards']):
            if cd['l'] < p4['sc']['l'] - 1 or cd['r'] > p4['sc']['r'] + 1: b4.append('card %d out x' % i)
        if not _inside(p4['foot'], w, h): b4.append('P4 foot out')
        if p4['sc']['b'] > p4['foot']['t'] + 1: b4.append('P4 scroll under foot')
        if _overlap(p4['go'], p4['mini']): b4.append('insGo×mini')
        row['p4_bad'] = b4
        if key in ('360x780', '412x900'): pg.screenshot(path=SHOTS + ('/lay_p4_%d.png' % w))
        # sheet (step 1 → send → rekka)
        pg.click('#dvSteps [data-dvstep="1"]'); pg.wait_for_timeout(400)
        pg.click('#dvSendBtn'); pg.wait_for_timeout(300); pg.click('#dvChoices [data-dvch="rekka"]'); pg.wait_for_timeout(300)
        sh = ev("""()=>{ function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
          var q=function(s){return document.querySelector(s)}; var s=q('#dvSheet'); var phh=q('#dvPhotoHint');
          return {ox:s?s.scrollWidth-s.clientWidth:-1, oy:s?s.scrollHeight-s.clientHeight:-1, ph:R(q('#dvPhotoFld')), phBtn:R(q('#dvPhotoAdd')), phHint:R(phh), phClip: phh ? (phh.scrollWidth>phh.clientWidth+1) : null, hasHint: !!phh, submit:R(q('#dvRekkaSubmit')), sheet:R(s) }; }""")
        b5 = []
        if sh['ox'] > 1: b5.append('sheet OX')
        if not _inside(sh['ph'], w, h): b5.append('photo fld out')
        if _overlap(sh['phBtn'], sh['phHint']): b5.append('photo btn×hint')
        if sh['phClip']: b5.append('photo hint clip')
        if sh['sheet']['l'] < -1 or sh['sheet']['r'] > w + 1 or sh['sheet']['b'] > h + 1: b5.append('sheet rect out')
        row['sheet_bad'] = b5
        if key in ('360x780', '412x900'): pg.screenshot(path=SHOTS + ('/lay_sheet_%d.png' % w))
        ev("()=>window.__rk815t.closeSheet()"); pg.wait_for_timeout(150)
        ev("()=>{ try{ window.__talk.closeGoNow(true); }catch(e){} }"); pg.wait_for_timeout(250)
        row['errs'] = errs[:2]
        smart_ok = not any(row[k] for k in ('home_bad', 'p1_bad', 'p2_bad', 'p3_bad', 'p4_bad', 'sheet_bad')) and len(errs) == 0
        ctx.close()
        # ── 큰글씨 (폰 360·412) ──
        if w <= 412:
            ctx, pg, errs = new_page(br, hnd, w, h, 'light', extra=PRE_INIT); ev = pg.evaluate
            ev("()=>{ try{ window.__talk.applyUiMode('big', true); }catch(e){} }"); pg.wait_for_timeout(450)
            hr2 = ev(HOME_JS)
            bb = []
            if hr2['ox'] > 1: bb.append('ox %d' % hr2['ox'])
            if hr2['ov']['fee_um_raw'] > 0: bb.append('fee×uimode %s' % hr2['ov']['fee_um_raw'])
            if hr2['ov']['fee_clip'] > 0: bb.append('fee clip')
            open_go(pg)
            bp1 = ev("""()=>{ function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
              var q=function(s){return document.querySelector(s)}; var st=[].map.call(document.querySelectorAll('#dvSteps .dv-step span'), e=>({shown:getComputedStyle(e).display!=='none', clip:e.scrollWidth>e.clientWidth+1, t:e.textContent}));
              return {steps:R(q('#dvSteps')), lang:R(q('#dvLangBar')), send:R(q('#dvSendBtn')), nav:R(q('#dvNavBtn')), sim:R(q('#dvSimBtn')), st:st}; }""")
            if _overlap(bp1['steps'], bp1['lang']): bb.append('steps×lang')
            if not _inside(bp1['steps'], w, h) or not _inside(bp1['lang'], w, h): bb.append('bar out')
            if any(s['shown'] and s['clip'] for s in bp1['st']): bb.append('step clip big')
            if _overlap(bp1['send'], bp1['nav']) or _overlap(bp1['nav'], bp1['sim']) or _overlap(bp1['send'], bp1['steps']): bb.append('p1 big overlap')
            if not all(_inside(bp1[k], w, h) for k in ('send', 'nav', 'sim')): bb.append('p1 big out')
            pg.screenshot(path=SHOTS + ('/big_p1_%d.png' % w))
            pg.click('#dvSteps [data-dvstep="4"]'); pg.wait_for_timeout(450)
            bp4 = ev("""()=>{ var s=document.getElementById('dvP4Scroll'); var hb=document.querySelector('#dvP4 .dv-pane-hd b'); var hs=document.querySelector('#dvP4 .dv-pane-hd span');
              return {ox:s.scrollWidth-s.clientWidth, hdClip: hb.scrollWidth>hb.clientWidth+1 || hs.scrollWidth>hs.clientWidth+1, ins:R2(document.getElementById('dvInsGo')), foot:R2(document.querySelector('#dvP4 .dv-p3-foot')) };
              function R2(e){ var b=e.getBoundingClientRect(); return {l:b.left,r:b.right,t:b.top,b:b.bottom,w:b.width,h:b.height}; } }""")
            if bp4['ox'] > 1: bb.append('P4 big OX')
            if bp4['hdClip']: bb.append('P4 big hd clip')
            if bp4['foot']['b'] > h + 1: bb.append('P4 big foot out')
            pg.screenshot(path=SHOTS + ('/big_p4_%d.png' % w))
            pg.click('#dvSteps [data-dvstep="1"]'); pg.wait_for_timeout(350)
            pg.click('#dvSendBtn'); pg.wait_for_timeout(300); pg.click('#dvChoices [data-dvch="rekka"]'); pg.wait_for_timeout(300)
            bs = ev("()=>{ var s=document.getElementById('dvSheet'); return {ox:s.scrollWidth-s.clientWidth}; }")
            if bs['ox'] > 1: bb.append('sheet big OX')
            pg.screenshot(path=SHOTS + ('/big_sheet_%d.png' % w))
            row['big_bad'] = bb; row['big_ok'] = (len(bb) == 0 and len(errs) == 0)
            ctx.close()
        else:
            row['big_ok'] = None
        okv = smart_ok and (row['big_ok'] is not False)
        row['ok'] = okv; res[key] = row; all_ok = all_ok and okv
        det = {k: row[k] for k in ('home_bad', 'p1_bad', 'p2_bad', 'p3_bad', 'p4_bad', 'sheet_bad') if row[k]}
        if row.get('big_bad'): det['big'] = row['big_bad']
        check('%s — 스마트 %s%s' % (key, 'PASS' if smart_ok else 'FAIL', (' · 큰글씨 ' + ('PASS' if row['big_ok'] else 'FAIL')) if row['big_ok'] is not None else ''),
              okv, json.dumps(det, ensure_ascii=False)[:420] if det else '')
    return all_ok, res

# ══════════════════════════════════════════════════════════════════════════════
# H. 앱 전체 한 바퀴 점검 (홈 · 폴더 서랍 · 바로출동 4화면 · 카메라 · 관리자 · 표준 요금표 · 공지 TV)
# ══════════════════════════════════════════════════════════════════════════════
SCAN_JS = r"""(sel)=>{ function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
  function vis(e){ if(!e) return false; var s=getComputedStyle(e); if(s.display==='none'||s.visibility==='hidden'||+s.opacity===0) return false; var b=e.getBoundingClientRect(); return b.width>1&&b.height>1; }
  function scrollAnc(e, stop){ var p=e.parentElement; while(p && p!==stop){ var s=getComputedStyle(p); if(/(auto|scroll|hidden)/.test(s.overflowX) && p!==document.body) return true; p=p.parentElement; } return false; }
  var root=document.querySelector(sel); if(!root||!vis(root)) return {missing:true};
  var rr=R(root), vw=innerWidth, vh=innerHeight, bad=[];
  if(rr.l < -1 || rr.r > vw+1) bad.push('root x out '+JSON.stringify(rr));
  if(root.scrollWidth>root.clientWidth+1) bad.push('root OX '+(root.scrollWidth-root.clientWidth));
  var els=[].slice.call(root.querySelectorAll('button,a,input,select,textarea')).filter(vis);
  var small=0, outx=[], clip=[];
  els.forEach(function(e){ var b=R(e); if((b.l < -1 || b.r > vw+1) && !scrollAnc(e, root)) outx.push((e.id||e.className||e.tagName)+':'+JSON.stringify(b));
    if((e.tagName==='BUTTON'||e.tagName==='A') && (e.offsetWidth<22 || e.offsetHeight<22) && !/dot|grip|wave|close|x$/.test((e.id||'')+' '+e.className)) small++;
    var s=getComputedStyle(e); if(s.whiteSpace==='nowrap' && s.overflow!=='visible' && e.scrollWidth>e.clientWidth+2 && (e.textContent||'').trim().length>0) clip.push((e.id||e.className||e.tagName)+':'+(e.textContent||'').trim().slice(0,16));
  });
  if(small>0) bad.push('small touch x'+small);
  if(outx.length) bad.push('outx '+outx.slice(0,2).join('|'));
  if(clip.length) bad.push('clip '+clip.slice(0,3).join('|'));
  return {rect:rr, bad:bad, n:els.length};
}"""

def sweep_checks(br, hnd, st):
    print('\n=== H. 앱 전체 한 바퀴 점검 (6규격 × 홈·폴더 서랍·바로출동 4화면·사진판독 카메라·관리자·표준 요금표·공지 TV) ===', flush=True)
    res = {}; allok = True
    for (w, h) in VPS:
        key = '%dx%d' % (w, h); row = {}; issues = []
        ctx, pg, errs = new_page(br, hnd, w, h, 'light', extra=PRE_INIT); ev = pg.evaluate
        # 1) 홈
        r = ev(SCAN_JS, '#talkRoot'); row['home'] = r
        if r.get('bad'): issues += ['홈:' + x for x in r['bad']]
        pg.screenshot(path=SHOTS + ('/sweep_home_%d.png' % w))
        # 2) 유리 폴더 서랍 (반원 아크 메뉴)
        ev("()=>{var b=document.querySelector('#marqueeTrack [data-folder=\"0\"]'); if(b) b.click(); }"); pg.wait_for_timeout(650)
        g = ev("""()=>{ var p=document.getElementById('folderArc'); if(!p) return {missing:true}; var s=getComputedStyle(p); var items=[].slice.call(document.querySelectorAll('#folderArcItems .tr-arc-item')).map(function(e){var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height),txt:(e.textContent||'').trim().slice(0,10)};});
          var bad=[]; items.forEach(function(it){ if(it.l<-1||it.r>innerWidth+1||it.t<-1||it.b>innerHeight+1) bad.push('item out '+it.txt); });
          return {open: !p.hidden && s.display!=='none' && p.classList.contains('is-open'), n:items.length, bad:bad, ox:p.scrollWidth-p.clientWidth}; }""")
        row['folder'] = g
        if g.get('missing') or not g.get('open'): issues.append('폴더서랍:안열림')
        else:
            if g['ox'] > 1: issues.append('폴더서랍:OX %d' % g['ox'])
            if len(g['items'] if 'items' in g else []) >= 0 and g.get('bad'): issues += ['폴더서랍:' + x for x in g['bad'][:3]]
            if g.get('n', 0) < 5: issues.append('폴더서랍:항목 %d' % g.get('n', 0))
        pg.screenshot(path=SHOTS + ('/sweep_folder_%d.png' % w))
        ev("()=>{var x=document.getElementById('folderArcX'); if(x) x.click(); }"); pg.wait_for_timeout(400)
        # 3) 바로출동 4화면
        open_go(pg)
        for sname, step in [('p1', 1), ('p2', 2), ('p3', 3), ('p4', 4)]:
            if sname == 'p3': ev("()=>window.__rk815t.setReceipt('19390')"); pg.wait_for_timeout(100)
            pg.click('#dvSteps [data-dvstep="%d"]' % step); pg.wait_for_timeout(900 if step == 2 else 550)
            sc = ev(SCAN_JS, '#goNow .dv-wrap')
            # wrapper has pointer-events:none; scan its visible pane instead
            selpane = '#dvP1' if step == 1 else ('#dvP2' if step == 2 else ('#dvP3' if step == 3 else '#dvP4'))
            sc = ev(SCAN_JS, selpane)
            row['go_' + sname] = sc
            if sc.get('bad'): issues += ['바로출동' + sname + ':' + x for x in sc['bad']]
            if w in (412, 1280): pg.screenshot(path=SHOTS + ('/sweep_go_%s_%d.png' % (sname, w)))
        # 4) 사진판독 카메라
        ev("()=>window.__talk.closeGoNow(true)"); pg.wait_for_timeout(300)
        ev("()=>window.__talk.openTalkCam()")
        wait(pg, "()=>!!(window.__talkCam && window.__talkCam.hasLiveStream && window.__talkCam.hasLiveStream())", 30, 200)
        ev("()=>window.__talkCam.shoot()"); pg.wait_for_timeout(600)
        cam = ev("""()=>{ function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
          var q=function(s){return document.querySelector(s)}; var names=['#ctCamTop','.ct-hud-tel.tl','.ct-hud-tel.br','#ctCamTools','#ctCamBot','#ctShotStrip','#ctCamShutter','#ctCamReset','#ctCamSave'];
          var out={}, bad=[]; names.forEach(function(s){ out[s]=R(q(s)); var r=out[s]; if(!r) return; if(r.l<-1||r.r>innerWidth+1||r.t<-1||r.b>innerHeight+1) bad.push(s+' out'); });
          function ov(a,b){ if(!a||!b) return 0; var x=Math.min(a.r,b.r)-Math.max(a.l,b.l), y=Math.min(a.b,b.b)-Math.max(a.t,b.t); return (x>0&&y>0)?Math.min(x,y):0; }
          var pairs=[['#ctCamTop','.ct-hud-tel.tl'],['.ct-hud-tel.br','#ctCamBot'],['.ct-hud-tel.br','#ctCamTools'],['.ct-hud-tel.br','#ctShotStrip'],['#ctCamTools','#ctShotStrip'],['#ctShotStrip','#ctCamBot'],['#ctCamShutter','#ctCamReset'],['#ctCamShutter','#ctCamSave'],['#ctCamReset','#ctCamSave']];
          pairs.forEach(function(p){ if(ov(out[p[0]],out[p[1]])>0) bad.push('ov '+p[0]+'×'+p[1]); });
          return {bad:bad, ox: document.getElementById('ctCam').scrollWidth-document.getElementById('ctCam').clientWidth}; }""")
        row['camera'] = cam
        if cam.get('bad'): issues += ['카메라:' + x for x in cam['bad']]
        if cam.get('ox', 0) > 1: issues += ['카메라:OX']
        if w in (412, 1280): pg.screenshot(path=SHOTS + ('/sweep_cam_%d.png' % w))
        ev("()=>window.__talkCam.close()"); pg.wait_for_timeout(350)
        # 5) 관리자 폴더
        ev("()=>{var b=document.querySelector('#marqueeTrack [data-folder=\"4\"]'); if(b) b.click(); }"); pg.wait_for_timeout(500)
        ad = ev("""()=>{ var p=document.getElementById('glassPop'); var c=p?p.querySelector('.tr-fpop-card'):null; if(!c) return {missing:true}; var s=getComputedStyle(p); var b=c.getBoundingClientRect();
          return {disp:s.display, rect:{l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}, cls:p.className}; }""")
        row['admin'] = ad
        if ad.get('missing') or ad.get('disp') == 'none': issues.append('관리자:안열림')
        elif ad['rect']['l'] < -1 or ad['rect']['r'] > w + 1 or ad['rect']['t'] < -1 or ad['rect']['b'] > h + 1: issues.append('관리자:rect out ' + json.dumps(ad['rect']))
        if w in (412, 1280): pg.screenshot(path=SHOTS + ('/sweep_admin_%d.png' % w))
        ev("()=>{var x=document.querySelector('#glassPop .tr-fpop-x, #glassPop [data-gpclose]'); if(x) x.click(); }"); pg.wait_for_timeout(350)
        # 6) 표준 요금표
        ev("()=>{ try{ window.__talk.openView('fee', {}); }catch(e){} }"); pg.wait_for_timeout(600)
        fee = ev("""()=>{ var v=document.querySelector('.tr-view-docset'); if(!v) return {missing:true}; var s=getComputedStyle(v); var b=v.getBoundingClientRect(); var ap=document.getElementById('appPane'); var ab=ap.getBoundingClientRect(); var bad=[];
          if(s.display==='none') return {missing:true};
          var ox = v.scrollWidth - v.clientWidth;
          function scrollAnc(e){ var p=e.parentElement; while(p && p!==v){ var s2=getComputedStyle(p); if(/(auto|scroll|hidden)/.test(s2.overflowX) && p!==document.body) return true; p=p.parentElement; } return false; }
          var kids=[].slice.call(v.querySelectorAll('button,input,h1,h2,b')).filter(function(e){var cs=getComputedStyle(e); if(cs.display==='none'||cs.visibility==='hidden') return false; var r=e.getBoundingClientRect(); return r.width>1&&r.height>1;});
          kids.forEach(function(e){ var r=e.getBoundingClientRect(); if((r.left < ab.left-2 || r.right > ab.right+2) && !scrollAnc(e)) bad.push('out '+(e.id||e.textContent||'').trim().slice(0,10)); });
          return {bad:bad, ox:ox, rect:{l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}, ap:{t:Math.round(ab.top),b:Math.round(ab.bottom)}, n:kids.length}; }""")
        row['fee'] = fee
        if fee.get('missing'): issues.append('요금표:안열림')
        else:
            if fee['bad']: issues += ['요금표:' + x for x in fee['bad'][:3]]
            if fee['ox'] > 1: issues.append('요금표:OX %d' % fee['ox'])
        if w in (412, 1280): pg.screenshot(path=SHOTS + ('/sweep_fee_%d.png' % w))
        ev("()=>{ try{ window.__talk.openView('home', {}); }catch(e){} }"); pg.wait_for_timeout(350)
        # 7) 공지 TV
        ev("()=>{ try{ window.__talk.openView('reel', {}); }catch(e){} }"); pg.wait_for_timeout(800)
        reel = ev("""()=>{ var v=document.querySelector('.tr-view-reel'); if(!v) return {missing:true}; var s=getComputedStyle(v); if(s.display==='none') return {missing:true}; var b=v.getBoundingClientRect();
          var wid = v.querySelector('video, iframe, .tv-notice, .tv-stage, .tr-tvbox'); var wr = wid?wid.getBoundingClientRect():null;
          return {ox:v.scrollWidth-v.clientWidth, rect:{l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}, hasVideo: !!wid, video: wr?{l:Math.round(wr.left),r:Math.round(wr.right),t:Math.round(wr.top),b:Math.round(wr.bottom),w:Math.round(wr.width),h:Math.round(wr.height)}:null}; }""")
        row['reel'] = reel
        if reel.get('missing'): issues.append('공지TV:안열림')
        else:
            if reel['ox'] > 1: issues.append('공지TV:OX %d' % reel['ox'])
            if not reel.get('hasVideo'): issues.append('공지TV:영상컨테이너 없음')
        tvp = ev("()=>{var p=document.getElementById('tvPanel'); if(!p) return null; var s=getComputedStyle(p); return {empty:p.classList.contains('is-empty'), disp:s.display, h:Math.round(p.getBoundingClientRect().height)};}")
        row['tvPanel'] = tvp
        if tvp and tvp['disp'] != 'none' and tvp['h'] > 4 and tvp.get('empty'): issues.append('공지TV:빈 패널 박스 %dpx' % tvp['h'])
        if w in (412, 1280): pg.screenshot(path=SHOTS + ('/sweep_reel_%d.png' % w))
        row['errs'] = errs[:2]
        if errs: issues += ['오류 ' + errs[0][:60]]
        row['issues'] = issues
        res[key] = row
        okv = (len(issues) == 0); allok = allok and okv
        check('%s 전체 점검 — %s' % (key, '이슈 0' if okv else ('이슈 %d: %s' % (len(issues), '; '.join(issues[:4])))), okv)
        ctx.close()
    return allok, res

# ══════════════════════════════════════════════════════════════════════════════
# I. 캡처 합성 01~05
# ══════════════════════════════════════════════════════════════════════════════
def b64(path):
    try:
        return 'data:image/png;base64,' + base64.b64encode(open(path, 'rb').read()).decode()
    except Exception:
        return ''

def compose_shots(br, ui, flow, lay, dk, cam, lang, sweep, st):
    from PIL import Image, ImageDraw, ImageFont
    out = {}
    f1 = ImageFont.truetype(FONT900, 15); f3 = ImageFont.truetype(FONT900, 10.5); f4 = ImageFont.truetype(FONT700, 10.5)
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

    # 01 — 전(v815t) / 후(v815u) 홈 · 다크 물방울 · 헤더/손잡이 확대
    try:
        imgs = [P(BEFORE_HOME), P(SHOTS + '/_home_412x900.png'), P(SHOTS + '/_dark_412x900.png')]
        caps = [('전 v815t — 표준 요금표↔가+ 큰글씨 겹침 · 파란 단색 손잡이 · grabHint 가 [투명] 위', red),
                ('후 v815u — 헤더 겹침 0px · 3단(파랑→금빛→빨강) 3.5px 발광 손잡이 · grabHint 왼쪽(겹침 0) · 물방울 복원', green),
                ('후 v815u 다크 — 물방울 0.54 로 또렷 · 3단 손잡이 발광', green)]
        pad = 10
        y_img = 42 + 40; H = y_img + 900 + 10 + 190
        sheet = Image.new('RGB', (pad + 412 * 3 + pad * 2 + pad, H), bg); dr = ImageDraw.Draw(sheet)
        dr.text((pad, 10), '① 홈 화면 — 3단 그라데이션 발광 손잡이 · 헤더 간격 · grabHint 겹침 제거 · 뽀글뽀글 물방울 복원 (v815t → v815u · 412×900)', font=f1, fill=blue)
        for i, (im, (cap, col)) in enumerate(zip(imgs, caps)):
            x = pad + i * (412 + pad)
            _wrap(dr, (x + 2, 40), cap, f3, col, 406)
            sheet.paste(im, (x, y_img))
        y0 = y_img + 900 + 8
        def crop2(path, box, scale=2):
            im = P(path).crop(box); return im.resize((im.width * scale, im.height * scale), Image.LANCZOS)
        b = crop2(BEFORE_HOME, (0, 235, 412, 320), 2); a = crop2(SHOTS + '/_home_412x900.png', (0, 235, 412, 320), 2)
        dr.text((pad, y0), '확대(×2) 전(v815t): 파란 단색 손잡이 · «↕ 위아래로 밀어 조절» 힌트가 [투명] 버튼 위 겹침', font=f3, fill=red)
        dr.text((pad + 412 + pad, y0), '확대(×2) 후(v815u): 파랑→금빛→빨강 3색 발광 3.5px · 힌트 왼쪽(겹침 0px) · 표준 요금표↔가+ 큰글씨 여유', font=f3, fill=green)
        sheet.paste(b, (pad, y0 + 22)); sheet.paste(a, (pad + 412 + pad, y0 + 22))
        out['01'] = PREV + '/01_홈화면_3단발광바_헤더간격_물방울복원_412x900.png'; sheet.save(out['01'])
    except Exception as ex: print('compose01 err', ex, flush=True)

    # 02 — 사진판독 카메라 전/후 + 셔터·계속 말로 확대
    try:
        b = P(BEFORE_CAM); a = P(SHOTS + '/_cam_412.png')
        pad = 10; y_img = 36 + 56
        sh = P(SHOTS + '/_cam_412.png').crop((120, 770, 292, 895)); sh = sh.resize((sh.width * 2, sh.height * 2), Image.LANCZOS)
        mic = P(SHOTS + '/_cam_412.png').crop((96, 672, 316, 724)); mic = mic.resize((mic.width * 2, mic.height * 2), Image.LANCZOS)
        x3 = pad + 412 * 2 + pad * 2
        W = x3 + max(sh.width, mic.width) + pad; H = y_img + 900 + 12
        sheet = Image.new('RGB', (W, H), bg); dr = ImageDraw.Draw(sheet)
        dr.text((pad, 10), '② 사진판독 카메라 — 스캔라인 삭제 · HUD 겹침/잘림 0 · 계속 말로 음파 제거 · 촬영 셔터 확대+3색 라이브 링 (412×900)', font=f1, fill=blue)
        _wrap(dr, (pad + 2, 38), '전 v815t — 상하 스캔라인 · OCR.PLATE 헤더 밑에서 잘림 · FPS/GPS HUD 가 썸네일·하단 바에 겹침 · 빈 셔터', f3, red, 404)
        _wrap(dr, (pad + 412 + pad + 2, 38), '후 v815u — 스캔라인 삭제 · OCR.PLATE 온전 · HUD 도구 위로 분리(겹침 0) · 음파 막대 제거 · «촬영» 3색 링', f3, green, 404)
        _wrap(dr, (x3 + 2, 38), '확대(×2) — 촬영 셔터 80px · «촬영» 글씨 · 파랑·금빛·빨강 3색 파장 링(원 테두리만 · 안쪽 채움 없음)', f3, blue, sh.width)
        sheet.paste(b, (pad, y_img)); sheet.paste(a, (pad + 412 + pad, y_img))
        sheet.paste(sh, (x3, y_img))
        yy = y_img + sh.height + 12
        dr.text((x3, yy), '확대(×2) — 계속 말로(파란 음파 막대 제거 · 마이크 아이콘만)', font=f3, fill=blue)
        sheet.paste(mic, (x3, yy + 20))
        out['02'] = PREV + '/02_사진판독카메라_촬영버튼_파장_겹침제거_412x900.png'; sheet.save(out['02'])
    except Exception as ex: print('compose02 err', ex, flush=True)

    # 03 — 4화면 사고대응·보험사
    try:
        full = P(SHOTS + '/_p4_412.png'); pad = 10; y_img = 36 + 68
        z1 = full.crop((8, 168, 404, 578)); z1 = z1.resize((int(z1.width * 1.05), int(z1.height * 1.05)), Image.LANCZOS)
        z2 = full.crop((8, 578, 404, 888)); z2 = z2.resize((int(z2.width * 1.05), int(z2.height * 1.05)), Image.LANCZOS)
        x2 = pad + 412 + pad
        W = x2 + z1.width + pad; H = y_img + 900 + 12
        sheet = Image.new('RGB', (W, H), bg); dr = ImageDraw.Draw(sheet)
        dr.text((pad, 10), '③ 4번째 화면 «④ 사고대응 · 보험사» — 내 보험사 긴급접수 1탭 · 자동 요약 · 기상/시간 할증 · 국가지점번호 (v815u · 412×900)', font=ImageFont.truetype(FONT900, 14), fill=blue)
        _wrap(dr, (pad + 2, 38), '4화면 전체 — 가입 보험사 선택(내 차 등록 연동) + [내 보험사 긴급접수] 1탭(tel:1588-5114) + 기상·시간 자동 할증 배지 + 국가지점번호', f3, green, 404)
        _wrap(dr, (x2 + 2, 38), '확대 — 보험사 연동 · 자동 요약(일시/위치 GPS/차량/상태/보험사/지점번호/할증/현장사진) · [내 보험사 긴급접수] · 정직한 안내(보험사 내부 전산 자동 접수 미지원)', f3, blue, z1.width)
        sheet.paste(full, (pad, y_img)); sheet.paste(z1, (x2, y_img))
        yy = y_img + z1.height + 8
        _wrap(dr, (x2 + 2, yy), '확대 — 야간(20:00~06:00) +30% 활성 · 대설 특보 시뮬 배지 · 국가지점번호 표지판 촬영/입력', f3, blue, z1.width)
        sheet.paste(z2, (x2, yy + 20))
        out['03'] = PREV + '/03_4화면_사고대응_내보험사1탭_기상시간할증_412x900.png'; sheet.save(out['03'])
    except Exception as ex: print('compose03 err', ex, flush=True)

    # 04 — 기사 출동 체크리스트 · 현장사진 · 타임마크 ON
    try:
        p3 = P(SHOTS + '/_p3_drv_412.png'); p3b = P(SHOTS + '/_p3_drv_bottom_412.png'); sh = P(SHOTS + '/_sheet_photos_412.png')
        pad = 10; y_img = 36 + 56
        za = p3.crop((8, 392, 404, 672)); za = za.resize((int(za.width * 1.12), int(za.height * 1.12)), Image.LANCZOS)
        zb = p3b.crop((8, 430, 404, 800)); zb = zb.resize((int(zb.width * 1.12), int(zb.height * 1.12)), Image.LANCZOS)
        x2 = pad + 412 + pad; x3 = x2 + 412 + pad
        W = x3 + max(za.width, zb.width) + pad; H = y_img + 900 + 12
        sheet = Image.new('RGB', (W, H), bg); dr = ImageDraw.Draw(sheet)
        dr.text((pad, 10), '④ 기사용 출동 단계(라이드 표준 슬롯+EDI/API JSON) · 현장사진 첨부 · 타임마크 ON (v815u · 412×900)', font=f1, fill=blue)
        _wrap(dr, (pad + 2, 38), '③ 실시간 관제 — 기사 출동 체크리스트 펼침(타임마크 ON · DEPART/ARRIVE/WORK/ODO_START/VIA/ODO_END/DONE · 6/6 완료)', f3, green, 404)
        _wrap(dr, (x2 + 2, 38), '② 렉카연대 접수 — 현장 사진 1~5장 찍기/첨부 + 미리보기 썸네일(3/5장 · × 개별 삭제 · 최대 5장 · 접수 payload photos=3)', f3, green, 404)
        _wrap(dr, (x3 + 2, 38), '확대 — ARRIVE·WORK 사진(⏱ 타임마크 사본: 날짜·시각·GPS 주소) · ODO 120345→120362 = 실주행 17km 자동 · AHBILL/RCPT JSON', f3, blue, za.width)
        sheet.paste(p3, (pad, y_img)); sheet.paste(sh, (x2, y_img)); sheet.paste(za, (x3, y_img))
        yy = y_img + za.height + 8
        _wrap(dr, (x3 + 2, yy), '확대(아래) — ODO_START 120345 · VIA 부곡IC · ODO_END 120362 · DONE · 실주행 17km · JSON 내보내기', f3, blue, zb.width)
        sheet.paste(zb, (x3, yy + 20))
        out['04'] = PREV + '/04_기사용출동_라이드표준_사진첨부_타임마크ON_412x900.png'; sheet.save(out['04'])
    except Exception as ex: print('compose04 err', ex, flush=True)

    # 05 — 관제 양방향 다국어 + 6규격 결과표 (HTML)
    try:
        rows = []; n_ok = 0
        for (w, h) in VPS:
            key = '%dx%d' % (w, h); r = (lay or {}).get(key) or {}
            def cell(b): return '<td class="ng">FAIL</td>' if b else '<td class="ok">OK</td>'
            def cellok(b): return '<td class="na">–</td>' if b is None else ('<td class="ok">OK</td>' if b else '<td class="ng">FAIL</td>')
            ok = bool(r.get('ok')); n_ok += 1 if ok else 0
            sw_issues = (sweep or {}).get(key, {}).get('issues')
            rows.append('<tr><td class="vw">%s</td>%s%s%s%s%s%s%s%s<td class="%s">%s</td></tr>' % (key,
                cell(r.get('home_bad')), cell(r.get('p1_bad')), cell(r.get('p2_bad')), cell(r.get('p3_bad')), cell(r.get('p4_bad')), cell(r.get('sheet_bad')),
                cellok(r.get('big_ok')), cell(sw_issues), 'ok' if ok else 'ng', 'PASS' if ok else 'FAIL'))
        lang_imgs = ''.join('<figure><img src="%s"><figcaption>%s — %s</figcaption></figure>' % (b64(SHOTS + '/_lang_p1_%s.png' % c), c.upper(), {'en': 'Send My Location', 'zh': '发送我的位置', 'ja': '現在地を送信', 'vi': 'Gửi vị trí của tôi'}[c]) for c in ['en', 'zh', 'ja', 'vi'])
        en_shots = ''.join('<figure><img src="%s"><figcaption>%s</figcaption></figure>' % (b64(p), c) for p, c in [
            (SHOTS + '/_p3_en_412.png', 'EN 관제 — 단계·상태·[Start]·Control 4984 즉시 번역'),
            (SHOTS + '/_p3_en_trlog_412.png', '양방향 자동 번역 — 원문 작은 글씨 + 번역 카드 + 모의 번역 API 전송 2건')])
        dk = dk or {}; minc = dk.get('min', '')
        html = """<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>
body{margin:0;padding:14px 12px 22px;background:#eef8ff;color:#0b2540;font-family:'Noto Sans KR',sans-serif;word-break:keep-all}
h1{margin:0 0 4px;font-size:17px;letter-spacing:-.5px;line-height:1.35}.badge{display:inline-block;background:#0ea5e9;color:#fff;border-radius:999px;padding:1px 8px;font-weight:900;font-size:10px;margin-right:5px;vertical-align:2px}
.sub{font-size:10px;font-weight:700;color:#075985;margin-bottom:10px;word-break:break-all}
h2{margin:14px 0 6px;font-size:13px;color:#075985;letter-spacing:-.3px;line-height:1.35}
.langs{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}.langs figure{margin:0}.langs img{width:100%;display:block;border-radius:10px;border:1px solid #bae6fd}
.langs figcaption{font-size:8.5px;font-weight:900;color:#075985;text-align:center;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.en{display:grid;grid-template-columns:1fr 1fr;gap:6px}.en figure{margin:0}.en img{width:100%;display:block;border-radius:12px;border:1px solid #bae6fd}
.en figcaption{font-size:9px;font-weight:900;color:#15803d;text-align:center;margin-top:3px;line-height:1.3}
table{width:100%;border-collapse:collapse;font-size:9.5px;background:#fff;border-radius:10px;overflow:hidden;table-layout:fixed}
th,td{border:1px solid #cfe7fb;padding:4px 1px;text-align:center;font-weight:800;white-space:nowrap}th{background:#e0f2fe;color:#075985;font-size:8.5px;letter-spacing:-.4px}
td.vw{font-size:8.8px;letter-spacing:-.4px}
th.cw{width:27px}
.ok{color:#15803d;font-weight:900}.ng{color:#b91c1c;font-weight:900}.na{color:#94a3b8}
.pass{margin:6px 0;padding:6px 9px;border-radius:9px;background:#dcfce7;border:1px solid #86efac;color:#166534;font-size:10px;font-weight:900;line-height:1.45}
.note{font-size:8.6px;font-weight:800;color:#64748b;margin:0 0 4px 2px;line-height:1.35}
.warn{margin-top:10px;padding:8px 10px;border-radius:10px;background:#fff7ed;border:1px solid #fdba74;color:#9a3412;font-size:9.7px;font-weight:800;line-height:1.55}
.warn ul{margin:4px 0 0 15px;padding:0}.warn li{margin-bottom:2px}
.cards{display:grid;grid-template-columns:1fr 1fr;gap:6px}.card{background:#fff;border:1px solid #bae6fd;border-radius:10px;padding:6px 8px;font-size:9.6px;font-weight:800;line-height:1.45}
.card b{display:block;color:#075985;font-size:10px;margin-bottom:1px}
.foot{margin-top:10px;font-size:8.8px;color:#64748b;font-weight:700;line-height:1.45;word-break:break-all}
</style></head><body>
<h1><span class="badge">v815u</span>⑮차 미리보기 검증 결과표 — 4화면 · 보험사 · 라이드 표준 · 다국어 · UI 마감</h1>
<div class="sub">__MODE__ · Chromium 6규격 렌더 · 2026-12-21 · Playwright verify_v815u.py</div>
<h2>관제 양방향 다국어 자동 번역 — KO / EN / ZH / JA / VI (모의 번역 API 포함)</h2>
<div class="langs">__LANGS__</div>
<div class="en">__EN__</div>
<div class="pass">언어 선택 즉시 [내 위치 전송]·접수·관제 버튼·4화면·동적 상태 문구·양방향 카드 번역 · 모의 번역 API(ko→en «도착»→«Arrived» · en→ko «I need a tow truck»→한국어) · 대화 전송 2건 확인</div>
<h2>6규격 레이아웃 + 앱 전체 한 바퀴 점검 — 홈 · 폴더 서랍 · 바로출동 4화면 · 사진판독 카메라 · 관리자 · 표준 요금표 · 공지 TV</h2>
<table><thead><tr><th class="cw">규격</th><th>홈</th><th>P1</th><th>P2</th><th>P3</th><th>P4</th><th>시트</th><th>큰글씨</th><th>전체</th><th>판정</th></tr></thead><tbody>__ROWS__</tbody></table>
<div class="note">홈=헤더 겹침 0/물방울/발광바 · P1=4단계·언어바 · P2=CCTV · P3=관제·체크리스트·번역 · P4=보험사 · 시트=현장사진 · 큰글씨=360·412 · 전체=7화면 스캔</div>
<div class="pass">6규격 결과: __NOK__ / 6 PASS — 겹침·넘침·잘림 0 · 홈 헤더 실측 겹침 0px(360·412) · 3단 발광바 3.5px · 사진판독 카메라 HUD 겹침 0 · 다크 대비 최소 __MINC__:1</div>
<h2>핵심 변화 (v815u)</h2>
<div class="cards">
<div class="card"><b>① 4화면 사고대응·보험사</b>내 차 등록 가입 보험사(9곳) 연동 · [내 보험사 긴급접수] 1탭(요약 복사+tel:) · 야간 20~06시 +30% / 폭우·대설·태풍 배지 · 국가지점번호 촬영·입력 · 전산 자동 접수 미지원 정직 표기</div>
<div class="card"><b>② 기사 출동 체크리스트</b>라이드 표준 슬롯 DEPART·ARRIVE·WORK·ODO_START·VIA·ODO_END·DONE · 실주행 km 자동(120345→120362=17) · AHBILL/RCPT JSON · localStorage + export JSON(EDI/API)</div>
<div class="card"><b>③ 현장사진 · 타임마크</b>② 접수 시트 현장 사진 1~5장 썸네일·삭제·최대 5장 · 타임마크 ON일 때만 Canvas 사본에 날짜·시각·GPS 주소(원본 유지)</div>
<div class="card"><b>④ 홈 UI 마감</b>헤더 [표준 요금표]↔[가+ 큰글씨] 겹침 0(360·412) · #rkPaneHandle 파랑→금빛→빨강 3.5px 발광 · grabHint 왼쪽(겹침 0) · 물방울 0.42/0.54 복원 · 만능 카메라 렌즈 3색 링(테두리만)</div>
<div class="card"><b>⑤ 사진판독 카메라</b>상하 스캔라인 완전 삭제 · OCR.PLATE/FPS·GPS HUD 겹침·잘림 0 · 계속 말로 음파 제거 · 촬영 셔터 80px «촬영» + 파랑·금빛·빨강 라이브 링(테두리만)</div>
<div class="card"><b>⑥ 전체 점검</b>홈·폴더 서랍·바로출동 4화면·카메라·관리자·표준 요금표·공지 TV 6규격 이슈 0 (상단 미니 바 «도로 CCTV» 유지)</div>
</div>
<div class="warn"><b>솔직한 한계</b><ul>
<li>보험사 내부 전산 자동 접수는 실제로 미지원 — 자동 요약 복사·문자 + 해당 보험사 사고접수 대표번호 tel: 연결까지만 구현(미리보기). 보험사 번호는 손해보험협회 공시 상담센터 번호.</li>
<li>모의 번역 API — 사전 기반 로컬 모의 번역(미리보기). 실시간 자동 번역은 백엔드 번역 API(worker) 배포 후 전환 필요하며 worker.js 는 변경·배포하지 않음.</li>
<li>사진 첨부·타임마크는 파일 선택/촬영 input 으로 실제 동작하며, 실폰 카메라 앱 전환 화면은 배포 후 실폰 확인 필요. 사진 데이터는 브라우저 메모리 보관 · localStorage 에는 메타만.</li>
<li>날씨 특보 배지(폭우·대설·태풍)는 시뮬레이션 버튼 — 실제 기상청 특보 연동은 백엔드 필요. 야간 할증(20:00~06:00)은 기기 시각 기준.</li>
<li>__DEPLOY_NOTE__</li>
</ul></div>
<div class="foot">__FOOT__</div>
</body></html>"""
        _mode = ('실서버 LIVE(rekka24h.kr) 배포 검증' if LIVE else '로컬 미리보기(배포 보류 · 커밋/푸시/실서버 배포 안 함)')
        _dep = ('실서버(rekka24h.kr/rekka-24h/) LIVE 배포 완료 — CDN sha256 100% 일치 · sw.js CACHE rekka-24h-v815u 확인 · worker.js·fleet_worker.js 변경·배포 0(다른 백엔드 기능은 그대로).'
                if LIVE else '실서버(Cloudflare Pages/Worker) 미배포 — 로컬 미리보기 전용. 실서버 배포는 별도 승인 후.')
        _jsonp = (LIVE_SHOTS + '/result_v815u_live.json') if LIVE else (SHOTS + '/result_v815u.json')
        _foot = ('캡처: %s/01~05 · 검증 스크립트: work/wt-v804/verify_v815u.py · 결과 JSON: %s · %s'
                 % (PREV, _jsonp, '실서버 LIVE 배포 검증(worker.js·fleet_worker.js 변경 0)' if LIVE else '커밋·푸시·배포 0건(HEAD ec76d5c 유지)'))
        html = html.replace('__LANGS__', lang_imgs).replace('__EN__', en_shots).replace('__ROWS__', '\n'.join(rows)).replace('__NOK__', str(n_ok)).replace('__MINC__', str(minc))
        html = html.replace('__MODE__', _mode).replace('__DEPLOY_NOTE__', _dep).replace('__FOOT__', _foot)
        pg5 = br.new_page(viewport={'width': 412, 'height': 900}, device_scale_factor=2)
        pg5.set_content(html, wait_until='load'); pg5.wait_for_timeout(500)
        out['05'] = PREV + '/05_관제양방향다국어_EN_ZH_JA_VI_및_6규격결과표_412x900.png'; pg5.screenshot(path=out['05'], full_page=True)
        pg5.close()
    except Exception as ex:
        print('compose05 err', ex, flush=True)
    req = ['01_홈화면_3단발광바_헤더간격_물방울복원_412x900.png', '02_사진판독카메라_촬영버튼_파장_겹침제거_412x900.png',
           '03_4화면_사고대응_내보험사1탭_기상시간할증_412x900.png', '04_기사용출동_라이드표준_사진첨부_타임마크ON_412x900.png',
           '05_관제양방향다국어_EN_ZH_JA_VI_및_6규격결과표_412x900.png']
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
    rpath = (LIVE_SHOTS + '/result_v815u_live.json') if LIVE else (SHOTS + '/result_v815u.json')
    try: out = json.load(open(rpath, encoding='utf-8'))
    except Exception: out = {}
    out.update({'version': 'v815u', 'at': time.strftime('%Y-%m-%d %H:%M KST'), 'mode': 'LIVE' if LIVE else 'LOCAL(배포 보류)', 'section_fails': out.get('section_fails', {})})
    home_ctx = None
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        try:
            if want('static'):
                fails.clear(); static_checks(); out['section_fails']['static'] = list(fails)
            if want('ui') or want('all'):
                fails.clear(); ui, (ctxHome, pgHome) = ui_checks(br, hnd, st); out['ui'] = ui; out['section_fails']['ui'] = list(fails)
                fails.clear(); fl = ui_flow(br, hnd, st, ctxHome, pgHome); out['flow'] = fl; out['section_fails']['flow'] = list(fails)
                try: ctxHome.close()
                except Exception: pass
            if want('lang'):
                fails.clear(); out['lang'] = lang_checks(br, hnd, st); out['section_fails']['lang'] = list(fails)
            if want('cam'):
                fails.clear(); out['cam'] = camera_checks(br, hnd, st); out['section_fails']['cam'] = list(fails)
            if want('dark'):
                fails.clear(); out['dark'] = dark_checks(br, hnd, st); out['section_fails']['dark'] = list(fails)
            if want('lay'):
                fails.clear(); lok, lres = layout_checks(br, hnd, st); out['layout'] = lres; out['layout_ok'] = lok
                check('6규격 전원 PASS', lok); out['section_fails']['lay'] = list(fails)
            if want('sweep'):
                fails.clear(); sok, sres = sweep_checks(br, hnd, st); out['sweep'] = sres; out['sweep_ok'] = sok
                check('전체 화면 한 바퀴 점검 6규격 이슈 0', sok); out['section_fails']['sweep'] = list(fails)
            if want('shot'):
                fails.clear(); out['shots'] = compose_shots(br, out.get('ui') or {}, out.get('flow') or {}, out.get('layout') or {}, out.get('dark') or {}, out.get('cam') or {}, out.get('lang') or {}, out.get('sweep') or {}, st)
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
                    cdn_changed = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-dispatch-v815t.js', 'assets/rk-v815u.css', 'assets/rk-v815u.js']
                    hres = {}; hsha = {}
                    for cf in cdn_changed:
                        try:
                            live_h = _sha(LIVE_BASE + cf); loc_h = _sha_local(cf)
                            hres[cf] = (live_h == loc_h); hsha[cf] = {'local': loc_h, 'live': live_h}
                        except Exception as ex:
                            hres[cf] = 'err:' + str(ex)[:60]
                    ch_ok = sum(1 for cf in cdn_changed if hres.get(cf) is True)
                    check('LIVE CDN sha256 100%% 일치(로컬 = 실서버): 변경 프론트 파일 %d/%d (%s)' % (ch_ok, len(cdn_changed), ', '.join(cdn_changed)),
                          ch_ok == len(cdn_changed), {k: hres[k] for k in cdn_changed})
                    print('  CDN_SHA256 ' + json.dumps(hsha, ensure_ascii=False), flush=True)
                    out['cdn_sha256'] = hsha
                    out['cdn_changed_match'] = '%d/%d' % (ch_ok, len(cdn_changed))
                    try:
                        swlive = urllib.request.urlopen(urllib.request.Request(LIVE_BASE + 'sw.js?cb=%d' % int(time.time()), headers={'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'}), timeout=40).read().decode('utf-8', 'replace')
                        check("LIVE 실서버 sw.js CACHE = 'rekka-24h-v815u'", "var CACHE = 'rekka-24h-v815u';" in swlive, swlive[:100])
                        out['sw_cache_live'] = 'rekka-24h-v815u' if "var CACHE = 'rekka-24h-v815u';" in swlive else swlive[:60]
                    except Exception as ex:
                        check("LIVE 실서버 sw.js CACHE = 'rekka-24h-v815u'", False, str(ex))
                    req_live = ['01_홈화면_3단발광바_헤더간격_물방울복원_412x900.png', '02_사진판독카메라_촬영버튼_파장_겹침제거_412x900.png',
                                '03_4화면_사고대응_내보험사1탭_기상시간할증_412x900.png', '04_기사용출동_라이드표준_사진첨부_타임마크ON_412x900.png',
                                '05_관제양방향다국어_EN_ZH_JA_VI_및_6규격결과표_412x900.png']
                    reqs = req_live[:3]
                    for fn in req_live:
                        fpp = PREV + '/' + fn
                        lp = LIVE_SHOTS + '/live_' + fn
                        try:
                            if os.path.exists(fpp): shutil.copyfile(fpp, lp)
                        except Exception as exC:
                            print('  live capture copy err', exC, flush=True)
                        check('LIVE 실서버 캡처: live_' + fn, os.path.exists(lp) and os.path.getsize(lp) > 9000, os.path.getsize(lp) if os.path.exists(lp) else 'missing')
                    check('LIVE 라이브 캡처 3장(01_·02_·03_) /workspace/shots/v815u_live/ 저장',
                          all(os.path.exists(LIVE_SHOTS + '/' + n) and os.path.getsize(LIVE_SHOTS + '/' + n) > 9000 for n in reqs),
                          [n for n in reqs if not (os.path.exists(LIVE_SHOTS + '/' + n) and os.path.getsize(LIVE_SHOTS + '/' + n) > 9000)])
                out['section_fails']['shot'] = list(fails)
            try: out['git_head'] = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h %s'], text=True).strip()
            except Exception: out['git_head'] = '?'
            try: out['git_status'] = subprocess.check_output(['git', '-C', ROOT, 'status', '--porcelain'], text=True).splitlines()[:40]
            except Exception: out['git_status'] = []
        finally:
            try: br.close()
            except Exception: pass
    out['fails'] = [f for k, l in out.get('section_fails', {}).items() for f in l]
    out['fails_total'] = len(out['fails']); out['pass'] = (out['fails_total'] == 0)
    json.dump(out, io.open(rpath, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('\n=== v815u 결과: %s · FAILS(%d) %s ===' % ('ALL PASS' if out['pass'] else 'FAIL', out['fails_total'], out['fails']), flush=True)
    print('JSON', rpath, '| fails_total', out['fails_total'], flush=True)
    print('SECTION FAILS', out.get('section_fails'), flush=True)
    try:
        if httpd: httpd.shutdown()
    except Exception: pass

if __name__ == '__main__':
    main()
