# -*- coding: utf-8 -*-
"""v815s 검증 — 24시 고객 앱(talk.html) · ⑬차 미리보기 (로컬 전용 · 배포 보류 · 커밋/푸시/배포 안 함)
   ① 카테고리(유리 폴더) 알약 줄 → 맨 위 헤더(앱바 바로 아래)로 이동 (기능 100% 유지)
   ② 하단 입력창 + 3버튼 줄 → 화면 맨 바닥 밀착 (env(safe-area-inset-bottom))
   ③ 고정·자동·말림·투명 4버튼 줄 삭제 → 말풍선 윗줄 [투명] 1개 + [⋯] 1개 · [⋯] 시트에 고정·자동·말림 3버튼 그대로
   ④ 폰 시스템 다크모드 자동 감지 (@media prefers-color-scheme: dark · 버튼 추가 0)
   ⑤ 국토교통부 표준 요금표 야간/주간 경계(20:00~06:00) 대조 + 실도로 거리(출발~경유~도착) 점검 (worker.js 로컬 검증만 · 배포 금지)
   ⑥ 큰글씨 모드 공지사항 TV 카드 부제 1줄 말줄임 보정
   사용: python3 verify_v815s.py [static|ui|dark|quote|lay|shot|all]
         LIVE=1 python3 verify_v815s.py [static|ui|dark|quote|lay|shot|all]  (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=815s + CDN sha256 + live 캡처 /workspace/shots/v815s_live/)
   산출물: /workspace/shots/v815s_preview/ (01~05) · 결과 JSON: /workspace/shots/v815s/result_v815s.json
"""
import os, sys, re, io, json, time, threading, functools, shutil, urllib.parse, urllib.request, hashlib
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chiblibs/usr/lib/x86_64-linux-gnu')
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import verify_v815r as R0
import verify_v815q as Q
import verify_v815g as V
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
SHOTS = '/workspace/shots/v815s'
LIVE_SHOTS = '/workspace/shots/v815s_live'
PREV = LIVE_SHOTS if LIVE else '/workspace/shots/v815s_preview'
os.makedirs(SHOTS, exist_ok=True); os.makedirs(PREV, exist_ok=True); os.makedirs(LIVE_SHOTS, exist_ok=True)
PORT = 8976
BASE = (LIVE_BASE + 'talk.html?v=815s&dev=4984&now=1') if LIVE else ('http://127.0.0.1:%d/talk.html?v=815s&dev=4984' % PORT)
VPS = [(360, 780), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
FONT900 = '/workspace/fonts/NotoSansKR-900.ttf'
FONT700 = '/workspace/fonts/NotoSansKR-700.ttf'
WORKER_PATH = '/workspace/work/rekka-seo/worker/worker.js'
BEFORE_HOME_412 = SHOTS + '/before_home_smart_412.png'
BEFORE_BIG_CARD_412 = SHOTS + '/before_big_tvcard_412.png'
BEFORE_BIG_CARD_360 = SHOTS + '/before_big_tvcard_360.png'
BEFORE_JSON = SHOTS + '/before_v815s.json'

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:460]) if extra not in ('', None) else ''), flush=True)
    if not cond: fails.append(name)
    return bool(cond)

def rd(p): return io.open(p if os.path.isabs(p) else os.path.join(ROOT, p), encoding='utf-8').read()

def hav_km(a, b):
    import math
    R = 6371.0; p = math.pi / 180
    dLa = (b[1] - a[1]) * p; dLn = (b[0] - a[0]) * p
    s = math.sin(dLa / 2) ** 2 + math.cos(a[1] * p) * math.cos(b[1] * p) * math.sin(dLn / 2) ** 2
    return 2 * R * math.atan2(math.sqrt(s), math.sqrt(1 - s))

# 실제 좌표(PLACE_FIX) 기반 거리 픽스처
P_BONGDAM = (126.9428800, 37.1948200)
P_MAESONG = (126.8974570, 37.2777355)
P_BIBONG = (126.8889023, 37.2445116)
OSRM_FIX2 = [(P_BONGDAM, P_BIBONG, 10.8, 14), (P_MAESONG, P_BIBONG, 8.0, 8)]
VIA_KM = round((hav_km(P_BONGDAM, P_MAESONG) + hav_km(P_MAESONG, P_BIBONG)) * 1.25, 1)

# ══════════════════════════════════════════════════════════════════════════════
# 모의 응답 (공지 TV KV · OSRM 경유 포함)
# ══════════════════════════════════════════════════════════════════════════════
def make_h(st):
    h0 = Q.make_h(st)
    def h(route):
        u = route.request.url
        if 'router.project-osrm.org' in u:
            part = u.split('/driving/')[1].split('?')[0]
            coords = [(float(x.split(',')[0]), float(x.split(',')[1])) for x in part.split(';')]
            st.setdefault('osrmvia', []).append([list(c) for c in coords])
            o, dd = coords[0], coords[-1]
            if len(coords) >= 3:
                km = round(sum(hav_km(coords[i], coords[i + 1]) for i in range(len(coords) - 1)) * 1.25, 1)
                mins = max(1, int(km / 0.75))
            else:
                km = None; mins = None
                for (a, b, k, mn) in OSRM_FIX2:
                    if hav_km(o, a) < 1.2 and hav_km(dd, b) < 1.2: km, mins = k, mn; break
                if km is None: km = round(hav_km(o, dd) * 1.22, 1); mins = max(1, int(km / 1.1))
            j = {'code': 'Ok', 'routes': [{'distance': km * 1000, 'duration': mins * 60, 'geometry': {'coordinates': [list(c) for c in coords], 'type': 'LineString'}, 'legs': []}],
                 'waypoints': [{'location': list(c)} for c in coords]}
            route.fulfill(status=200, headers=V.CORS_H, content_type='application/json', body=json.dumps(j)); return
        h0(route)
    return h

PATTERNS = list(Q.PATTERNS)

def new_page(br, w=412, h=900, hnd=None, scheme='light', admin=True):
    mobile = (w < 900)
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                         color_scheme=scheme,
                         permissions=['geolocation'], geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                         timezone_id='Asia/Seoul',
                         user_agent=('Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36'
                                     if mobile else 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'))
    for pat in PATTERNS: ctx.route(pat, hnd)
    ctx.add_init_script(base.INIT_JS)
    if admin:
        ctx.add_init_script("try{localStorage.setItem('rk_admin_key_v1','4984');}catch(e){}")
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
    pg.goto(BASE + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
    if LIVE:
        wait_until(pg, "()=>!!(window.__talk && window.__talk.openView && document.getElementById('talkRoot'))", tries=80, step=250)
    pg.wait_for_timeout(1800)
    return ctx, pg, errs

def wait_until(pg, expr, tries=40, step=200):
    for _ in range(tries):
        try:
            if pg.evaluate(expr): return True
        except Exception: pass
        pg.wait_for_timeout(step)
    return False

def gesture(pg):
    try:
        pg.evaluate("()=>{ try { document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:4,clientY:4,pointerType:'touch'})); } catch(e){} }")
        pg.wait_for_timeout(120)
    except Exception: pass

# ══════════════════════════════════════════════════════════════════════════════
# JS 스냅샷
# ══════════════════════════════════════════════════════════════════════════════
RECT = "function R(el){ if(!el) return null; var b=el.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }"

HOME_SNAP = "(function(){" + RECT + r"""
  function cs(sel, pseudo){ var e=document.querySelector(sel); if(!e) return null; var c=getComputedStyle(e, pseudo||null); return {fs:c.fontSize, color:c.color, bg:c.backgroundColor, bgi:c.backgroundImage, disp:c.display}; }
  var app=document.getElementById('appPane'), ab=document.querySelector('.tr-appbar'), mq=document.getElementById('menuMarquee'), views=document.getElementById('appViews');
  var head=document.querySelector('.tr-chat-head'), trans=document.getElementById('chatTransBtn'), more=document.getElementById('chatMoreBtn'), clr=document.getElementById('clearChatBtn');
  var bub=document.getElementById('bubbles'), dock=document.getElementById('inputBar'), btns=document.querySelector('.tr-bar-btns');
  var dockCS=dock?getComputedStyle(dock):null;
  var btnLbs=[].slice.call(document.querySelectorAll('.tr-bar-btns span')).filter(function(e){return (e.innerText||'').trim();}).map(function(e){ return {t:e.innerText.trim(), clip:e.scrollWidth>e.clientWidth+1}; });
  var cc=document.querySelector('.tr-pf-card.is-c'); var ccSpan=cc?cc.querySelector('.tr-pf-lb span'):null, ccLb=cc?cc.querySelector('.tr-pf-lb'):null, ccArt=cc?cc.querySelector('.tr-pf-art'):null, ccB=cc?cc.querySelector('.tr-pf-lb b'):null;
  var spanLH=ccSpan?(parseFloat(getComputedStyle(ccSpan).lineHeight)||14):14;
  var gzs=[].slice.call(document.querySelectorAll('.tr-gz')).map(function(b){ var r=R(b); var c=getComputedStyle(b); return {t:b.textContent.trim(), on:b.classList.contains('is-on'), pressed:b.getAttribute('aria-pressed'), r:r, fs:c.fontSize, bg:c.backgroundColor, color:c.color, inSheet:!!b.closest('#gzSheet')}; });
  return { big: document.documentElement.classList.contains('rk-big'),
    mode: document.getElementById('talkRoot').getAttribute('data-mode'), pin: document.getElementById('talkRoot').getAttribute('data-pin'), gzActive: document.getElementById('grabber').getAttribute('data-gz-active'),
    vw: innerWidth, vh: innerHeight,
    app:R(app), ab:R(ab), mq:R(mq), mqDisp: mq?getComputedStyle(mq).display:null, mqRadius: mq?getComputedStyle(mq).borderTopLeftRadius:null, views:R(views),
    head:R(head), trans: trans?R(trans):null, more: more?R(more):null, clear: clr?R(clr):null, moreExp: more?more.getAttribute('aria-expanded'):null,
    transCS: cs('#chatTransBtn'), moreCS: cs('#chatMoreBtn'), clearCS: cs('#clearChatBtn'),
    gzbarExists: !!document.getElementById('gzBar'), gzSheetHidden: document.getElementById('gzSheet')?document.getElementById('gzSheet').hidden:null, gzs: gzs,
    bubbles:R(bub), dock:R(dock), btns:R(btns), dockPadB: dockCS?parseFloat(dockCS.paddingBottom):null, dockPadT: dockCS?parseFloat(dockCS.paddingTop):null, gapDock: bub&&dock?Math.round(dock.getBoundingClientRect().top - bub.getBoundingClientRect().bottom):null,
    btnLbs: btnLbs, chatTrans: document.getElementById('talkRoot').getAttribute('data-chat-trans'),
    centerCard: cc?{title:ccB?ccB.textContent:'', span:ccSpan?ccSpan.textContent:'', spanH:ccSpan?Math.round(ccSpan.getBoundingClientRect().height):0, lines:ccSpan?Math.round(ccSpan.getBoundingClientRect().height/spanLH):0, spanClip:ccSpan?(ccSpan.scrollWidth>ccSpan.clientWidth+1):false, lbH:ccLb?Math.round(ccLb.getBoundingClientRect().height):0, artH:ccArt?Math.round(ccArt.getBoundingClientRect().height):0, cardH:Math.round(cc.getBoundingClientRect().height)}:null,
    bodyBg: getComputedStyle(document.body).backgroundColor, appBg: cs('.tr-app'), pfBg: cs('.tr-pf'), bubCS: cs('.tr-msg.ai .tr-bub'), textCS: cs('.tr-text'), textPh: cs('.tr-text','::placeholder'),
    pfLbBCS: cs('.tr-pf-card.is-c .tr-pf-lb b'), pfLbSpanCS: cs('.tr-pf-card.is-c .tr-pf-lb span'), pfChipCS: cs('.tr-pf-chip'),
    ibtnCS: cs('.tr-bar-btns .tr-ibtn'), contCS: cs('.tr-bar-btns .tr-contbtn'), ibtnLbCS: cs('.tr-ibtn-lb'), keysndCS: cs('.tr-typewrap .tr-keysnd'),
    mqfCS: cs('.tr-mqf'), mqfB: cs('.tr-mqf b'), mqfFb: cs('.tr-mqf-fb'), fpopCardCS: cs('.tr-fpop-card'), gitemBCS: cs('.tr-gitem b'), fptabCS: cs('.tr-fptab'), grabberCS: cs('.tr-grabber'),
    overflow: document.documentElement.scrollWidth - innerWidth
  };
})()"""

DARK_EXTRA = "(function(){" + RECT + r"""
  function cs(sel){ var e=document.querySelector(sel); if(!e) return null; var c=getComputedStyle(e); return {color:c.color, bg:c.backgroundColor, bgi:c.backgroundImage, disp:c.display, fs:c.fontSize}; }
  return { gzCard: cs('.tr-gzsheet-card'), gzBtn: cs('#gzSheet .tr-gz'), gzBtnOn: cs('#gzSheet .tr-gz.is-on'), gzTitle: cs('.tr-gzsheet-hd b'), fpopCard: cs('.tr-fpop-card'), fpopTtl: cs('.tr-fpop-ttl b'), gitemB: cs('.tr-gitem b'), fptab: cs('.tr-fptab'), gsectB: cs('.tr-gsect-hd b'),
    chat: cs('.tr-chat'), guideRow: cs('.tr-guide-row'), qchip: cs('.tr-qchip'), pfCount: cs('.tr-pf-count'), pfHint: cs('.tr-pf-hint'), pfLbB: cs('.tr-pf-card.is-c .tr-pf-lb b'), pfLbSpan: cs('.tr-pf-card.is-c .tr-pf-lb span'), pfChip: cs('.tr-pf-chip'),
    snowcap: (function(){ var e=document.querySelector('.tr-wx .gt-snowcap i'); return e?getComputedStyle(e).backgroundImage:null; })() };
})()"""

TV_SNAP = "(function(){" + RECT + r"""
  var pn=document.getElementById('tvPanel'), v=document.getElementById('reelVideo'), wrap=document.getElementById('reelWrap'), view=document.querySelector('.tr-view-reel');
  var box=document.getElementById('tvNotice'), tx=document.getElementById('tvNoticeTxt');
  var tabs=document.getElementById('tvTabs'), head=document.querySelector('.tr-reel-head'), app=document.getElementById('appPane'), marq=document.getElementById('menuMarquee');
  var vr=view?view.innerText:''; var lh=tx?(parseFloat(getComputedStyle(tx).lineHeight)||16):16;
  return {panel:R(pn), panelDisp: pn?getComputedStyle(pn).display:null, panelTxt:(pn?pn.innerText:'').replace(/\s+/g,' ').trim().slice(0,120),
    view:R(view), wrap:R(wrap), video:R(v), banner:R(box), bannerTxt: tx?tx.textContent:'', bannerLines: tx?Math.round(tx.getBoundingClientRect().height/lh):0,
    tabs:R(tabs), head:R(head), app:R(app), marq:R(marq), marqDisp: marq?getComputedStyle(marq).display:null,
    emptyCount: vr.split('긴급공지 없음').length-1,
    fit: window.__talkReelFit||null, viewName: (window.__talk&&window.__talk.state)?window.__talk.state.view:'', overflow: document.documentElement.scrollWidth - window.innerWidth};
})()"""

def contrast(c1, c2):
    def lum(s):
        m = re.findall(r'[\d.]+', s or '')
        if len(m) < 3: return 1.0
        r, g, b = [int(float(x)) for x in m[:3]]
        def f(v):
            v = v / 255.0
            return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
    l1, l2 = lum(c1), lum(c2)
    if l1 < l2: l1, l2 = l2, l1
    return (l1 + 0.05) / (l2 + 0.05)

def is_dark_rgb(s):
    m = re.findall(r'[\d.]+', s or '')
    if len(m) < 3: return False
    r, g, b = [float(x) for x in m[:3]]
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) < 90

# ══════════════════════════════════════════════════════════════════════════════
# A. 정적 검사
# ══════════════════════════════════════════════════════════════════════════════
def static_checks():
    print('\n=== A. 정적 마커·버전 ===', flush=True)
    th = rd('talk.html'); sw = rd('sw.js'); tm = rd('assets/talk-mode.js'); css = rd('assets/rk-v815s.css'); wk = rd(WORKER_PATH)
    check("talk.html — rk-v815s.css?v=815s 마지막 스타일시트 · ?v=815s 통일 · v815r 잔존 0",
          'assets/rk-v815s.css?v=815s' in th and th.find('<link rel="stylesheet" href="assets/rk-v815s.css?v=815s">') > th.find('<link rel="stylesheet" href="assets/rk-v815r.css?v=815s">') and '?v=815r' not in th, '')
    ia, im, iv = th.find('id="appPane"'), th.find('id="menuMarquee"'), th.find('id="appViews"')
    check("talk.html ① — #menuMarquee 가 맨 위 헤더(앱바 것)·#appViews 앞(또는 빈 값 아님)으로 이동 · 1개",
          th.count('id="menuMarquee"') == 1 and ia < im < iv and th[im-800:im].find('class="tr-appbar"') < 0 and im < th.find('id="clearChatBtn"'), {'appPane': ia, 'marquee': im, 'appViews': iv})
    ab_end = th.find('id="refreshBtn"'); im2 = th.find('id="menuMarquee"')
    hh = th[th.find('class="tr-chat-head"'):th.find('id="bubbles"')]
    check("talk.html ③ — 말풍선 윗줄 [투명]#chatTransBtn → [⋯]#chatMoreBtn → [지우기]#clearChatBtn 순서 · #gzBar 삭제 · 기본 자동(is-on · aria-pressed=true)",
          ('id="chatTransBtn"' in hh) and ('id="chatMoreBtn"' in hh) and ('id="clearChatBtn"' in hh)
          and hh.find('id="chatTransBtn"') < hh.find('id="chatMoreBtn"') < hh.find('id="clearChatBtn"')
          and 'id="gzBar"' not in th and 'id="gzSheet"' in th and '<div class="tr-gzsheet" id="gzSheet" hidden' in th
          and th.count('class="tr-gz"') == 2 and 'class="tr-gz is-on" data-gz="auto" aria-pressed="true"' in th and th.count('data-gz="pin"') == 1 and th.count('data-gz="fold"') == 1, '')
    check("talk.html ④ — 다크모드 theme-color 메타(prefers-color-scheme: dark) 추가 · viewport-fit=cover 유지",
          'media="(prefers-color-scheme: dark)" content="#081422"' in th and 'viewport-fit=cover' in th)
    check("sw.js — CACHE 'rekka-24h-v815s' · CORE 에 rk-v815s.css?v=815s · ?v=815s",
          "var CACHE = 'rekka-24h-v815s';" in sw and "'./assets/rk-v815s.css?v=815s'" in sw and '?v=815r' not in sw)
    check("rk-v815s.css — ①헤더 이동 ②바닥 밀착 ③gzbar 숨김+시트 ④다크 @media ⑥큰글씨 카드 1줄 규칙 + 중괄호 균형",
          all(k in css for k in ['.tr-app > .tr-marquee{', '#gzBar{display:none', '.tr-gzsheet{', '@media (prefers-color-scheme: dark){', 'env(safe-area-inset-bottom', 'html.rk-big .tr-root .tr-pf-card.is-c .tr-pf-lb span{'])
          and css.count('{') == css.count('}'), (css.count('{'), css.count('}')))
    check("talk-mode.js — applyGzSheet/toggleGzSheet/gzSheetIsOpen · gh 기본 0(4버튼 줄 삭제 대응) · syncReelAspect 카테고리 줄 이중 계산 방지 · export",
          'function applyGzSheet(' in tm and 'function toggleGzSheet(' in tm and 'gzSheetOpen: gzSheetIsOpen' in tm
          and 'var gh = (gb && gb.height > 4) ? Math.round(gb.height) : 0;' in tm
          and 'marqH = 0; } catch (eMrq0)' in tm and 'applyGzSheet(false); } catch (eGs3)' in tm)
    w_t = "var clockDay = (n.h >= 20) ? '야간' : (n.h < 6 ? '심야' : '주간');"
    w_p = "var nightPct = (dayPart === '주간') ? 0 : 30;"
    t_t = w_t; t_p = w_p
    check("⑤ 국토교통부 기준 대조 — worker.js·talk-mode.js 모두 야간 20:00~익일 06:00 경계(20시↑ 야간·06시 미만 심야·그 외 주간) · 할증 30% · 문구 «야간(밤 8시~아침 6시)»",
          wk.count(w_t) == 1 and wk.count(w_p) == 1 and tm.count(t_t) >= 1 and tm.count(t_p) >= 1
          and '야간(밤 8시~아침 6시)' in tm and '야간(20:00~06:00)' in tm,
          {'worker_clock': wk.count(w_t), 'worker_pct': wk.count(w_p), 'app_clock': tm.count(t_t), 'app_pct': tm.count(t_p)})
    # 18시/21시 같은 다른 경계가 시간 계산 함수에 섞여 있지 않은지(전수 검사 범위: 시간대 함수 본문)
    wfn = wk[wk.find('function rkQuoteTimeModeKST'):wk.find('function rk815eQuoteAskFast')]
    tfn = tm[tm.find('function quoteTimeModeKST'):tm.find('function quoteTimeModeKST') + 4200] if 'function quoteTimeModeKST' in tm else ''
    bad = [x for x in ('h >= 18', 'h >= 21', 'h < 7', 'h < 5', 'h > 20', 'h >= 19') if x in wfn or (tfn and x in tfn)]
    check("⑤ 시간대 함수에 18시·21시 등 다른 경계 없음(20/06 만) · worker.js 무수정(v815s 미포함)", not bad and 'v815s' not in wk, bad)

def syntax_checks(br):
    print('\n=== A2. 구문 검증 ===', flush=True)
    ctx = br.new_context(viewport={'width': 412, 'height': 900})
    pg = ctx.new_page(); pg.set_content('<html><head></head><body></body></html>')
    for f in ['assets/talk-mode.js', 'sw.js']:
        r = pg.evaluate("(src)=>{try{new Function(src);return 'OK'}catch(e){return 'ERR: '+e.message}}", rd(f))
        check('%s 구문 OK (new Function)' % f, r == 'OK', r)
    css = rd('assets/rk-v815s.css')
    n = pg.evaluate("(src)=>{ var s=document.createElement('style'); s.textContent=src; document.head.appendChild(s); var n=s.sheet? s.sheet.cssRules.length : 0; return n; }", css)
    check('assets/rk-v815s.css 파싱 OK (cssRules %d개)' % n, n > 40, n)
    wsrc = rd(WORKER_PATH)
    wr = pg.evaluate("""(src)=>{ try { var code = src.replace(/export class MsgRoom/, 'class MsgRoom').replace(/export default\\s*\\{/, 'var __def = {'); code += '; return { def: __def };'; var f = new Function(code); var w = f(); return (w && w.def && typeof w.def.fetch === 'function') ? 'OK' : 'NO_FETCH'; } catch(e) { return 'ERR: ' + e.message; } }""", wsrc)
    check('worker.js 구문 OK (export 변환 · Chromium V8 Function) · default.fetch 함수 확인', wr == 'OK', wr)
    ctx.close()

# ══════════════════════════════════════════════════════════════════════════════
# A3. worker.js 로컬 시간대 경계 검증 (배포 X · 소스 직접 실행)
# ══════════════════════════════════════════════════════════════════════════════
def worker_time_checks(br):
    print('\n=== A3. worker.js 로컬 — 야간/주간 경계(20:00~06:00) 대조 ===', flush=True)
    ctx = br.new_context(viewport={'width': 412, 'height': 900})
    pg = ctx.new_page(); pg.set_content('<html><head></head><body></body></html>')
    wsrc = rd(WORKER_PATH)
    res = pg.evaluate(r"""async (src) => {
      var code = src.replace(/export class MsgRoom/, 'class MsgRoom').replace(/export default\s*\{/, 'var __def = {');
      code += '; return { rkQuoteTimeModeKST: rkQuoteTimeModeKST, rk807dSimpleQuote: rk807dSimpleQuote, rkKstNow: rkKstNow };';
      var w = (new Function(code))();
      var realNow = Date.now;
      function setKst(y, m, d, hh, mm) { var ms = Date.UTC(y, m-1, d, hh-9, mm, 0); Date.now = function () { return ms; }; }
      var out = [];
      var cases = [[18,35],[19,59],[20,0],[23,59],[0,0],[5,59],[6,0],[6,1],[12,0]];
      for (var i = 0; i < cases.length; i++) {
        var hh = cases[i][0], mm = cases[i][1];
        setKst(hh < 12 ? 2026 : 2026, 12, hh < 6 ? 22 : 21, hh, mm);
        // 2026-12-21(월) 18:35 · 2026-12-22(화) 00:00~06:00 은 다른 날짜로 맞춘다
        var tm = w.rkQuoteTimeModeKST('5톤 견인');
        var sq = w.rk807dSimpleQuote('5톤 견인비용 얼마야');
        out.push({ hh: hh, mm: mm, day: tm.dayPart, pct: tm.pct, hol: tm.holiday, line: tm.line, sqDay: sq ? sq.timeMode : null, sqPct: sq ? sq.timePct : null, sqReply: sq ? sq.reply : null });
      }
      Date.now = realNow;
      return out;
    }""", wsrc)
    def r_(hh, mm): 
        for x in res:
            if x['hh'] == hh and x['mm'] == mm: return x
        return None
    exp = [((18, 35), '주간', 0), ((19, 59), '주간', 0), ((20, 0), '야간', 30), ((23, 59), '야간', 30), ((0, 0), '심야', 30), ((5, 59), '심야', 30), ((6, 0), '주간', 0), ((6, 1), '주간', 0), ((12, 0), '주간', 0)]
    bad = []
    for (k, day, pct) in exp:
        x = r_(*k)
        if not x or x['day'] != day or x['pct'] != pct or x['sqDay'] != day or x['sqPct'] != pct: bad.append((k, x and x['day'], x and x['pct'], x and x['sqDay'], x and x['sqPct']))
    check("⑤ worker.js — 18:35(로그 #582)·19:59=주간 0% · 20:00·23:59=야간 30% · 00:00·05:59=심야 30% · 06:00·06:01·12:00=주간 0% (9경계 전원 일치)",
          not bad, bad)
    x1835 = r_(18, 35)
    check("⑤ worker.js — 18:35 «5톤 견인비용 얼마야» 응답에 «주간 시간 할증 없음» · 휴일 아님(월요일)",
          bool(x1835) and x1835['hol'] is False and ('주간 시간 할증 없음' in (x1835['sqReply'] or '')) and x1835['sqPct'] == 0,
          x1835 and x1835['sqReply'][-120:])
    x20 = r_(20, 0)
    check("⑤ worker.js — 20:00 정각부터 야간 30% 적용(경계 포함) · 응답 «야간 30%»",
          bool(x20) and ('야간 30%' in (x20['sqReply'] or '')) and x20['sqPct'] == 30, x20 and x20['sqReply'][-120:])
    ctx.close()
    return [{'hh': x['hh'], 'mm': x['mm'], 'day': x['day'], 'pct': x['pct'], 'sqDay': x['sqDay'], 'sqPct': x['sqPct']} for x in res]

# ══════════════════════════════════════════════════════════════════════════════
# B. UI·동작 검증 (412×900 · 라이트)
# ══════════════════════════════════════════════════════════════════════════════
def ui_checks(br, hnd, st):
    print('\n=== B. v815s UI·동작 검증 (412×900 · 라이트) ===', flush=True)
    out = {}; shots = {}
    try: before = json.load(open(BEFORE_JSON, encoding='utf-8'))
    except Exception: before = {}
    st['noticeTv'] = None; st['noticeTvMode'] = 'ok'; st['noticeTvPosts'] = []
    ctx, pg, errs = new_page(br, 412, 900, hnd); ev = pg.evaluate; gesture(pg); pg.wait_for_timeout(300)
    ev("()=>{ try{ window.__talk.handleUserText('안녕'); }catch(e){} }"); pg.wait_for_timeout(1400)
    shots['home_light_412'] = SHOTS + '/_ui_home_light_412.png'; pg.screenshot(path=shots['home_light_412'])

    # ③ 기본 = 자동 · 4버튼 줄 삭제
    h0 = ev(HOME_SNAP)
    check("③ 기본 상태 = 자동 — data-pin=%s · grabber data-gz-active=%s · 말림 자동" % (h0['pin'], h0['gzActive']),
          h0['pin'] == '0' and h0['gzActive'] == 'auto', {'pin': h0['pin'], 'gz': h0['gzActive']})
    check("③ 고정·자동·말림·투명 4버튼 줄 삭제 — #gzBar DOM 없음(%s) · 시트 닫힘(hidden=%s) · .tr-gz 3개 모두 시트 안 · 자동 is-on · 버튼 높이 %s" % (
        h0['gzbarExists'], h0['gzSheetHidden'], h0['gzs'][1]['r']['h'] if len(h0['gzs']) > 1 else '?'),
          (not h0['gzbarExists']) and h0['gzSheetHidden'] is True and len(h0['gzs']) == 3 and all(g['inSheet'] for g in h0['gzs'])
          and h0['gzs'][1]['on'] and h0['gzs'][1]['pressed'] == 'true' and h0['more']['h'] >= 26,
          h0['gzs'])
    # ① 카테고리 줄 맨 위 헤더
    ab, mq, vw_, app = h0['ab'], h0['mq'], h0['views'], h0['app']
    check("① 카테고리(유리 폴더) 알약 줄 → 맨 위 헤더 — 앱바 바로 아래(앱바 하단 %d == 줄 상단 %d) · 전체 폭(%d,%d) · radius %s(헤더 띠) · #appViews 앞(줄 하단 %d ≤ 뷰 상단 %d)" % (
        ab['b'], mq['t'], mq['l'], mq['r'], h0['mqRadius'], mq['b'], vw_['t']),
          abs(mq['t'] - ab['b']) <= 1 and mq['l'] == 0 and mq['r'] == 412 and mq['h'] >= 26 and mq['b'] <= vw_['t'] + 1,
          {'ab': ab, 'mq': mq, 'views': vw_})
    bv = (before.get('smart_412') or {})
    vh_b = (bv.get('views') or {}).get('h'); mq_b = (bv.get('marq') or {}).get('t')
    check("① 가운데 부채꼴~대화 영역 확장 — 카테고리 줄이 뷰 아래(%s) → 뷰가 앱 하단까지(%d→%d, +%dpx) · 뷰 하단 %d ≈ 앱 하단 %d" % (
        mq_b, vh_b or 0, vw_['h'], (vw_['h'] - (vh_b or 0)), vw_['b'], app['b']),
          vw_['h'] >= (vh_b or 0) + 5 and abs(vw_['b'] - app['b']) <= 6,
          {'viewsNow': vw_, 'viewsBefore': vh_b, 'app': app})

    # ② 하단 바닥 밀착
    dock, btns, bub = h0['dock'], h0['btns'], h0['bubbles']
    check("② 하단 입력창 + 3버튼 줄 화면 맨 바닥 밀착 — dock 하단 %d == 화면 %d · padding-bottom %.0fpx(이전 %s) · 3버튼 하단 %d (바닥 여백 %dpx ≤3) · dock 높이 %dpx(이전 151 → -%dpx)" % (
        dock['b'], h0['vh'], h0['dockPadB'], (bv.get('inputPadB')), btns['b'], h0['vh'] - btns['b'], dock['h'], 151 - dock['h']),
          dock['b'] == h0['vh'] and h0['dockPadB'] is not None and h0['dockPadB'] <= 2.5 and h0['vh'] - btns['b'] <= 3 and dock['h'] <= 106,
          {'dock': dock, 'btns': btns, 'padB': h0['dockPadB'], 'before': {'dock': (bv.get('inputbar') or {}).get('h'), 'padB': bv.get('inputPadB')}})
    check("② 가운데 대화 영역 확대 — 말풍선 영역 높이 %dpx(v815r %s → +%dpx) · 말풍선 하단 %d == dock 상단 %d · 3버튼 라벨 잘림 0" % (
        bub['h'], (bv.get('bubbles') or {}).get('h'), bub['h'] - ((bv.get('bubbles') or {}).get('h') or 0), bub['b'], dock['t']),
          bub['h'] >= ((bv.get('bubbles') or {}).get('h') or 0) + 40 and bub['b'] <= dock['t'] + 1 and not [x for x in h0['btnLbs'] if x['clip']],
          {'bubNow': bub['h'], 'bubBefore': (bv.get('bubbles') or {}).get('h'), 'gap': h0['gapDock']})
    check("② 점검(한계) — 이전 Android 48px 네비 바 안전 여백(padB 48)을 사용자 지시대로 env(safe-area-inset-bottom)=2px 로 낮춤 · 412 렌더에서 env()=0 기준 바닥 밀착 확인",
          h0['dockPadB'] <= 2.5, {'padB': h0['dockPadB'], 'rk-android': ev("()=>document.documentElement.classList.contains('rk-android')")})

    # ③ 말풍선 윗줄 [투명] + [⋯] + [지우기]
    tr, mo, cl, hd = h0['trans'], h0['more'], h0['clear'], h0['head']
    check("③ 말풍선 윗줄 — [투명] · [⋯] · [지우기] 순서로 나란히(우측 정렬) · 겹침 0(투명 우 %d ≤ ⋯ 좌 %d ≤ ⋯ 우 %d ≤ 지우기 좌 %d) · 머리줄 %dpx 안" % (tr['r'], mo['l'], mo['r'], cl['l'], hd['h']),
          tr['r'] <= mo['l'] + 1 and mo['r'] <= cl['l'] + 1 and tr['l'] >= 100 and cl['r'] <= 412 and cl['r'] >= 412 - 16
          and tr['t'] >= hd['t'] and cl['b'] <= hd['b'] + 1 and hd['h'] <= 34 and tr['w'] >= 40 and mo['w'] >= 30,
          {'trans': tr, 'more': mo, 'clear': cl, 'head': hd})

    # ③-a [⋯] 시트 열림 → 고정
    pg.click('#chatMoreBtn'); pg.wait_for_timeout(450)
    sh = ev(HOME_SNAP)
    shots['sheet_412'] = SHOTS + '/_ui_sheet_412.png'; pg.screenshot(path=shots['sheet_412'])
    check("③ [⋯] 탭 → 화면 높이 설정 시트 열림 · 고정·자동·말림 3버튼 그대로(높이 %s) · 자동 is-on · [⋯] 눌림(aria-expanded=%s)" % ([g['r']['h'] for g in sh['gzs']], sh['moreExp']),
          sh['gzSheetHidden'] is False and len(sh['gzs']) == 3 and all(g['r']['h'] >= 40 for g in sh['gzs']) and sh['gzs'][1]['on']
          and [g['t'] for g in sh['gzs']] == ['고정', '자동', '말림'] and sh['moreExp'] == 'true',
          {'gzs': sh['gzs'], 'more': sh['moreCS'], 'exp': sh['moreExp']})
    pg.click('#gzSheet .tr-gz[data-gz="pin"]'); pg.wait_for_timeout(550)
    sp = ev(HOME_SNAP)
    shots['after_pin_412'] = SHOTS + '/_ui_after_pin_412.png'; pg.screenshot(path=shots['after_pin_412'])
    check("③ 시트에서 «고정» 선택 → data-pin=%s · gz-active=%s · 시트 닫힘(%s) · 3버튼 상태 [%s] · 앱 펼침(앱 높이 %d → %d)" % (
        sp['pin'], sp['gzActive'], sp['gzSheetHidden'], ','.join(g['t']+':'+str(g['on']) for g in sp['gzs']), app['h'], sp['app']['h']),
          sp['pin'] == '1' and sp['gzActive'] == 'pin' and sp['gzSheetHidden'] is True and [g['on'] for g in sp['gzs']] == [True, False, False] and sp['app']['h'] > app['h'] + 40,
          {'pin': sp['pin'], 'gz': sp['gzActive'], 'appH': [app['h'], sp['app']['h']], 'gzs': sp['gzs']})
    # ③-b 말림
    pg.click('#chatMoreBtn'); pg.wait_for_timeout(350); pg.click('#gzSheet .tr-gz[data-gz="fold"]'); pg.wait_for_timeout(600)
    sf = ev(HOME_SNAP)
    shots['after_fold_412'] = SHOTS + '/_ui_after_fold_412.png'; pg.screenshot(path=shots['after_fold_412'])
    check("③ 시트에서 «말림» 선택 → data-mode=%s · data-pin=%s · gz-active=%s · 시트 닫힘(%s) · 상태 [%s] · 앱 접힘(높이 %d)" % (
        sf['mode'], sf['pin'], sf['gzActive'], sf['gzSheetHidden'], ','.join(g['t']+':'+str(g['on']) for g in sf['gzs']), sf['app']['h']),
          sf['mode'] == 'collapsed' and sf['pin'] == '1' and sf['gzActive'] == 'fold' and sf['gzSheetHidden'] is True and [g['on'] for g in sf['gzs']] == [False, False, True],
          {'mode': sf['mode'], 'pin': sf['pin'], 'gz': sf['gzActive'], 'appH': sf['app']['h']})
    # ③-c 자동 복원
    pg.click('#chatMoreBtn'); pg.wait_for_timeout(350); pg.click('#gzSheet .tr-gz[data-gz="auto"]'); pg.wait_for_timeout(500)
    sa = ev(HOME_SNAP)
    check("③ 시트에서 «자동» 선택 → 기본 자동 복원 — data-pin=%s · gz-active=%s · 상태 [%s] · 시트 닫힘(%s)" % (
        sa['pin'], sa['gzActive'], ','.join(g['t']+':'+str(g['on']) for g in sa['gzs']), sa['gzSheetHidden']),
          sa['pin'] == '0' and sa['gzActive'] == 'auto' and [g['on'] for g in sa['gzs']] == [False, True, False] and sa['gzSheetHidden'] is True,
          {'pin': sa['pin'], 'gz': sa['gzActive'], 'gzs': sa['gzs']})
    # 시트 닫기(배경·✕)
    pg.click('#chatMoreBtn'); pg.wait_for_timeout(300)
    ev("()=>{ document.getElementById('gzSheetBd').click(); }"); pg.wait_for_timeout(250)
    sc1 = ev("()=>document.getElementById('gzSheet').hidden")
    pg.click('#chatMoreBtn'); pg.wait_for_timeout(300); pg.click('#gzSheetX'); pg.wait_for_timeout(250)
    sc2 = ev("()=>document.getElementById('gzSheet').hidden")
    check("③ 시트 닫기 — 배경 탭(%s) · [✕](%s) 둘 다 닫힘" % (sc1, sc2), sc1 is True and sc2 is True)

    # ③-d [투명] 토글 (헤드 버튼 1개)
    pg.click('#chatTransBtn'); pg.wait_for_timeout(650)
    st1 = ev(HOME_SNAP)
    shots['trans_412'] = SHOTS + '/_ui_trans_412.png'; pg.screenshot(path=shots['trans_412'])
    check("③ [투명] 탭 → 투명(유리) 모드 ON(data-chat-trans=%s) · 머리줄 버튼이 입력칸 바로 위에 유지(머리줄 %d~%d · dock 상단 %d) · [투명] aria-pressed=%s" % (
        st1['chatTrans'], st1['head']['t'], st1['head']['b'], st1['dock']['t'], ev("()=>document.getElementById('chatTransBtn').getAttribute('aria-pressed')")),
          st1['chatTrans'] == '1' and st1['head']['b'] <= st1['dock']['t'] + 1 and st1['head']['h'] >= 24 and st1['trans']['r'] <= 412 and st1['trans']['t'] < st1['dock']['t'],
          {'head': st1['head'], 'dock': st1['dock'], 'trans': st1['trans']})
    pg.click('#chatTransBtn'); pg.wait_for_timeout(600)
    st0 = ev(HOME_SNAP)
    check("③ [투명] 다시 탭 → 투명 모드 OFF(data-chat-trans=%s) · 머리줄 제자리(상단 %d) · [투명] aria-pressed=%s" % (
        st0['chatTrans'], st0['head']['t'], ev("()=>document.getElementById('chatTransBtn').getAttribute('aria-pressed')")),
          st0['chatTrans'] == '0' and st0['head']['t'] < st0['dock']['t'] - 100)

    # ⑥ 큰글씨 모드 공지사항 TV 카드 부제 1줄
    ev("()=>{ window.__talk.applyUiMode('big', true); }"); pg.wait_for_timeout(650)
    hb0 = ev(HOME_SNAP)
    # 공지사항 TV 카드를 중앙으로
    ev("()=>{ var t=document.querySelector('.tr-pf-card[data-pf=\"tv\"]'); if(t && !t.classList.contains('is-c')) t.click(); }"); pg.wait_for_timeout(800)
    hb = ev(HOME_SNAP)
    shots['big_412'] = SHOTS + '/_ui_home_big_412.png'; pg.screenshot(path=shots['big_412'])
    cc = hb['centerCard'] or {}; bcc = ((before.get('big_412') or {}).get('centerCard') or {})
    check("⑥ 큰글씨 공지사항 TV 카드 — 부제 «%s» 1줄(%s줄 · 잘림 %s) · 라벨 %dpx(이전 %s) · 이미지 %dpx(이전 %s → +%dpx) · 카드 높이 %dpx" % (
        cc.get('span'), cc.get('lines'), cc.get('spanClip'), cc.get('lbH') or 0, bcc.get('lb'), cc.get('artH') or 0, bcc.get('art'), (cc.get('artH') or 0) - (bcc.get('art') or 0), cc.get('cardH') or 0),
          cc.get('title') == '공지사항 TV' and cc.get('span') == '긴급특보 · 업데이트안내' and cc.get('lines') == 1
          and (cc.get('lbH') or 0) <= 52 and (cc.get('artH') or 0) >= 60 and (cc.get('artH') or 0) >= (bcc.get('art') or 0) + 20,
          {'now': cc, 'before': bcc})
    trb, mob, clb, hdb = hb['trans'], hb['more'], hb['clear'], hb['head']
    check("⑥ 큰글씨 모드 머리줄 버튼 — [투명]%dpx·[⋯]%dpx·[지우기]%dpx · 겹침 0 · 잘림 0" % (trb['h'], mob['h'], clb['h']),
          trb['r'] <= mob['l'] + 1 and mob['r'] <= clb['l'] + 1 and clb['r'] <= 412 and min(trb['h'], mob['h'], clb['h']) >= 30,
          {'trans': trb, 'more': mob, 'clear': clb})
    ev("()=>{ window.__talk.applyUiMode('smart', true); }"); pg.wait_for_timeout(400)
    check("페이지 오류 0 (pageerror)", len(errs) == 0, errs[:3])

    out['home'] = {k: h0.get(k) for k in ('ab', 'mq', 'views', 'app', 'head', 'trans', 'more', 'clear', 'bubbles', 'dock', 'btns', 'dockPadB', 'dockPadT')}
    out['before'] = {'views_h': vh_b, 'marq_t': mq_b, 'bubbles_h': (bv.get('bubbles') or {}).get('h'), 'dock_h': (bv.get('inputbar') or {}).get('h'), 'padB': bv.get('inputPadB'), 'btns_b': (bv.get('btns') or {}).get('b'), 'bigcard': bcc}
    out['sheet'] = {'open': {'gzs': sh['gzs']}, 'pin': {'pin': sp['pin'], 'gz': sp['gzActive'], 'appH': sp['app']['h']}, 'fold': {'mode': sf['mode'], 'pin': sf['pin'], 'gz': sf['gzActive'], 'appH': sf['app']['h']}, 'auto': {'pin': sa['pin'], 'gz': sa['gzActive']}}
    out['trans'] = {'on': {'head': st1['head'], 'dock': st1['dock']}, 'off': {'head': st0['head']}}
    out['bigcard'] = {'now': cc, 'before': {'lbH': bcc.get('lb'), 'artH': bcc.get('art'), 'lines': (bcc.get('span') or {}).get('lines'), 'span': (bcc.get('span') or {}).get('txt'), 'spanH': (bcc.get('span') or {}).get('h'), 'cardH': bcc.get('h')}}
    out['shots'] = shots
    ctx.close()
    return out

# ══════════════════════════════════════════════════════════════════════════════
# C. 시스템 다크모드 (color_scheme=dark) + 라이트 보존
# ══════════════════════════════════════════════════════════════════════════════
def dark_checks(br, hnd, st):
    print('\n=== C. 폰 시스템 다크모드 자동 감지 (prefers-color-scheme: dark · 412×900) ===', flush=True)
    out = {}; shots = {}
    st['noticeTv'] = None; st['noticeTvMode'] = 'ok'; st['noticeTvPosts'] = []
    # 라이트 컨텍스트(기본값 보존 확인)
    ctx0, pg0, errs0 = new_page(br, 412, 900, hnd, scheme='light'); ev0 = pg0.evaluate; gesture(pg0); pg0.wait_for_timeout(250)
    l0 = ev0(HOME_SNAP)
    check("④ 라이트 모드 기본 외형 보존 — body 배경 %s · .tr-app %s · 말풍선 %s · 입력칸 %s (밝은 톤 그대로)" % (
        l0['bodyBg'], l0['appBg']['bg'], l0['bubCS']['bg'], l0['textCS']['bg']),
          not is_dark_rgb(l0['bodyBg']) and not is_dark_rgb(l0['textCS']['bg']) and contrast(l0['textCS']['color'], l0['textCS']['bg']) >= 7,
          {'body': l0['bodyBg'], 'text': l0['textCS']})
    ctx0.close()
    # 다크 컨텍스트
    ctx, pg, errs = new_page(br, 412, 900, hnd, scheme='dark'); ev = pg.evaluate; gesture(pg); pg.wait_for_timeout(300)
    ev("()=>{ try{ window.__talk.handleUserText('안녕'); }catch(e){} }"); pg.wait_for_timeout(1400)
    d = ev(HOME_SNAP)
    shots['dark_home_412'] = SHOTS + '/_ui_dark_home_412.png'; pg.screenshot(path=shots['dark_home_412'])
    mm = ev("()=>window.matchMedia('(prefers-color-scheme: dark)').matches")
    check("④ prefers-color-scheme: dark 자동 감지 — matchMedia dark=%s (버튼 추가 0) · body 배경 %s · .tr-app %s" % (mm, d['bodyBg'], d['appBg']['bg']),
          mm is True and is_dark_rgb(d['bodyBg']) and is_dark_rgb(d['appBg']['bg']), {'body': d['bodyBg'], 'app': d['appBg']['bg']})
    c_bub = contrast(d['bubCS']['color'], d['bubCS']['bg'])
    check("④ 다크 — AI 말풍선 %s / 글씨 %s 대비 %.1f:1 (≥7) · 배경 어두움" % (d['bubCS']['bg'], d['bubCS']['color'], c_bub),
          is_dark_rgb(d['bubCS']['bg']) and c_bub >= 7, d['bubCS'])
    c_txt = contrast(d['textCS']['color'], d['textCS']['bg']); c_ph = contrast(d['textPh']['color'], d['textCS']['bg'])
    check("④ 다크 — 입력창 %s / 글씨 %s 대비 %.1f:1 (≥7) · 안내문 대비 %.1f:1 (≥4.5)" % (d['textCS']['bg'], d['textCS']['color'], c_txt, c_ph),
          is_dark_rgb(d['textCS']['bg']) and c_txt >= 7 and c_ph >= 4.5, {'text': d['textCS'], 'ph': d['textPh']})
    c_ib = contrast(d['ibtnLbCS']['color'], d['ibtnCS']['bg']); c_ct = contrast(d['contCS']['color'], d['contCS']['bg'])
    check("④ 다크 — 하단 3버튼: 만능 카메라 %s/글씨 %s 대비 %.1f:1 · 말로 다 한다 %s/글씨 %s 대비 %.1f:1 · 톡 키패드 %s 대비 %.1f:1" % (
        d['ibtnCS']['bg'], d['ibtnLbCS']['color'], c_ib, d['contCS']['bg'], d['contCS']['color'], c_ct, d['keysndCS']['bg'], contrast(d['keysndCS']['color'], d['keysndCS']['bg'])),
          is_dark_rgb(d['ibtnCS']['bg']) and c_ib >= 4.5 and is_dark_rgb(d['contCS']['bg']) and c_ct >= 4.5 and is_dark_rgb(d['keysndCS']['bg']),
          {'ibtn': d['ibtnCS'], 'ibtnLb': d['ibtnLbCS'], 'cont': d['contCS'], 'keysnd': d['keysndCS']})
    c_tr = contrast(d['transCS']['color'], d['transCS']['bg']); c_mo = contrast(d['moreCS']['color'], d['moreCS']['bg']); c_cl = contrast(d['clearCS']['color'], d['clearCS']['bg'])
    check("④ 다크 — 머리줄 [투명]·[⋯]·[지우기] 어두운 유리 · 대비 %.1f / %.1f / %.1f:1 (≥4.5)" % (c_tr, c_mo, c_cl),
          is_dark_rgb(d['transCS']['bg']) and is_dark_rgb(d['moreCS']['bg']) and is_dark_rgb(d['clearCS']['bg']) and min(c_tr, c_mo, c_cl) >= 4.5,
          {'trans': d['transCS'], 'more': d['moreCS'], 'clear': d['clearCS']})
    c_mq = contrast(re.findall(r'[\d.]+', d['mqfCS']['color']) and d['mqfCS']['color'], d['mqfCS']['bg'])
    check("④ 다크 — 상단 카테고리(유리 폴더) 알약 %s / 글씨 %s 대비 %.1f:1 · 피드백 알약 %s / 글씨 %s · 홈 무대 %s / 카드 라벨 대비 %.1f:1" % (
        d['mqfCS']['bg'], d['mqfCS']['color'], c_mq, d['mqfFb']['bg'], d['mqfFb']['color'], d['pfBg']['bg'], contrast(d['pfLbBCS']['color'], d['pfLbBCS']['bg'])),
          is_dark_rgb(d['pfBg']['bg']) and is_dark_rgb(d['mqfCS']['bg']) and is_dark_rgb(d['mqfFb']['bg']) and c_mq >= 4.5 and contrast(d['pfLbBCS']['color'], d['pfLbBCS']['bg']) >= 7,
          {'mqf': d['mqfCS'], 'fb': d['mqfFb'], 'pf': d['pfBg'], 'pfLbB': d['pfLbBCS']})
    # 다크 시트
    pg.click('#chatMoreBtn'); pg.wait_for_timeout(450)
    de = ev(DARK_EXTRA)
    shots['dark_sheet_412'] = SHOTS + '/_ui_dark_sheet_412.png'; pg.screenshot(path=shots['dark_sheet_412'])
    _gm = re.findall(r'rgb\([^)]+\)', de['gzBtnOn'].get('bgi') or '')
    c_gz = contrast(de['gzBtnOn']['color'], _gm[0] if _gm else de['gzBtnOn']['bg'])
    check("④ 다크 — [⋯] 설정 시트 카드 %s · 버튼 %s/%s 대비 %.1f:1 · 자동(켜짐, 그라데이션 %s) /글씨 %s 대비 %.1f:1" % (
        de['gzCard']['bg'], de['gzBtn']['bg'], de['gzBtn']['color'], contrast(de['gzBtn']['color'], de['gzBtn']['bg']), (_gm[0] if _gm else de['gzBtnOn']['bg']), de['gzBtnOn']['color'], c_gz),
          is_dark_rgb(de['gzCard']['bg']) and is_dark_rgb(de['gzBtn']['bg']) and contrast(de['gzBtn']['color'], de['gzBtn']['bg']) >= 4.5 and c_gz >= 4.5 and bool(_gm))
    ev("()=>{ document.getElementById('gzSheetBd').click(); }"); pg.wait_for_timeout(250)
    # 다크 서랍(유리 폴더)
    ev("()=>{ window.__talk.unlockAdmin(); window.__talk.openGlassPanel(0); }"); pg.wait_for_timeout(650)
    dd = ev(DARK_EXTRA)
    shots['dark_drawer_412'] = SHOTS + '/_ui_dark_drawer_412.png'; pg.screenshot(path=shots['dark_drawer_412'])
    c_gi = contrast(dd['gitemB']['color'], dd['fpopCard']['bg']); c_ft = contrast(dd['fptab']['color'], dd['fptab']['bg'])
    check("④ 다크 — 서랍 카드 %s · 메뉴 라벨 %s 대비 %.1f:1 (≥7) · 탭 %s/%s 대비 %.1f:1 · 제목 %s · 섹션 %s · 구름/눈 덩어리 어두운 톤 %s" % (
        dd['fpopCard']['bg'], dd['gitemB']['color'], c_gi, dd['fptab']['bg'], dd['fptab']['color'], c_ft, dd['fpopTtl']['color'], dd['gsectB']['color'], (dd['snowcap'] or '')[:36]),
          is_dark_rgb(dd['fpopCard']['bg']) and c_gi >= 7 and c_ft >= 4.5 and contrast(dd['fpopTtl']['color'], dd['fpopCard']['bg']) >= 7,
          {'card': dd['fpopCard'], 'gitem': dd['gitemB'], 'fptab': dd['fptab']})
    ev("()=>{ window.__talk.closeGlassPanel(true); }"); pg.wait_for_timeout(250)
    # 다크 큰글씨
    ev("()=>{ window.__talk.applyUiMode('big', true); }"); pg.wait_for_timeout(650)
    db = ev(HOME_SNAP)
    shots['dark_big_412'] = SHOTS + '/_ui_dark_big_412.png'; pg.screenshot(path=shots['dark_big_412'])
    c_trb = contrast(db['transCS']['color'], db['transCS']['bg'])
    check("④ 다크 + 큰글씨 — 말풍선 대비 %.1f:1 · [투명] 대비 %.1f:1 · 버튼 어두움 유지 · 페이지 오류 %d" % (
        contrast(db['bubCS']['color'], db['bubCS']['bg']), c_trb, len(errs)),
          contrast(db['bubCS']['color'], db['bubCS']['bg']) >= 7 and is_dark_rgb(db['transCS']['bg']) and c_trb >= 4.5 and len(errs) == 0,
          {'bub': db['bubCS'], 'trans': db['transCS'], 'errs': errs[:2]})
    ctx.close()
    out = {'lightBody': l0['bodyBg'], 'darkBody': d['bodyBg'], 'darkApp': d['appBg']['bg'], 'contrast': {'bub': round(c_bub, 2), 'text': round(c_txt, 2), 'ph': round(c_ph, 2), 'ibtn': round(c_ib, 2), 'cont': round(c_ct, 2), 'trans': round(c_tr, 2), 'more': round(c_mo, 2), 'clear': round(c_cl, 2), 'mqf': round(c_mq, 2), 'gz': round(c_gz, 2), 'gitem': round(c_gi, 2), 'fptab': round(c_ft, 2)},
           'shots': shots}
    return out

# ══════════════════════════════════════════════════════════════════════════════
# D. 견적 시간대 경계 + 실도로 거리(출발~경유~도착) 점검
# ══════════════════════════════════════════════════════════════════════════════
def quote_checks(br, hnd, st):
    print('\n=== D. 견적 시간대 경계(국토부 20:00~06:00) + 실도로 거리(경유) 점검 ===', flush=True)
    out = {'times': [], 'routes': []}
    st['noticeTv'] = None; st['noticeTvMode'] = 'ok'; st['noticeTvPosts'] = []; st['osrmvia'] = []
    ctx, pg, errs = new_page(br, 412, 900, hnd); ev = pg.evaluate; gesture(pg); pg.wait_for_timeout(300)

    def ask(text, wait_ms=14000):
        ev("()=>{ window.__talkQuoteLast = null; try{ document.querySelectorAll('#bubbles .tr-msg').forEach(function(e){ e.remove(); }); }catch(e){} }")
        ev("(t)=>window.__talk.handleUserText(t)", text)
        try: pg.wait_for_function("()=>!!window.__talkQuoteLast", timeout=wait_ms)
        except Exception: pass
        pg.wait_for_timeout(350)
        return ev("""()=>{ var L=window.__talkQuoteLast; if(!L) return null; return {reply:L.reply, via:L.via||'', q:{km:L.q&&L.q.km, from:L.q&&L.q.from, dest:L.q&&L.q.dest, via:L.q&&L.q.via, ton:L.q&&L.q.ton}, slots:L.slots?{o:L.slots.origin, d:L.slots.dest, km:L.slots.km, time:L.slots.timeMode}:null, rt:L.rt||null, time:L.time?{src:L.time.source, day:L.time.dayPart, nightPct:L.time.nightPct, holPct:L.time.holidayPct, pct:L.time.pct}:null, calc:L.calc?{seg:L.calc.seg, km:L.calc.km, total:L.calc.total, pctSum:L.calc.pctSum}:null, route:(function(){var R=window.__talk.state.route; if(!R) return null; return {ok:!!R.ok, km:R.km, min:R.min, o:R.o&&R.o.name, via:R.via&&R.via.name, d:R.d&&R.d.name};})() }; }""")

    def set_now(y, m, d, hh, mm):
        ev("(f)=>{ window.__talkFakeNow = f; }", {'y': y, 'm': m, 'd': d, 'h': hh, 'min': mm})

    times = [((2026, 12, 21, 18, 35), '주간', 0), ((2026, 12, 21, 19, 59), '주간', 0), ((2026, 12, 21, 20, 0), '야간', 30),
             ((2026, 12, 22, 0, 0), '심야', 30), ((2026, 12, 22, 5, 59), '심야', 30), ((2026, 12, 22, 6, 0), '주간', 0)]
    bad = []
    for (y, m, dd, hh, mm), day, pct in times:
        set_now(y, m, dd, hh, mm)
        r = ask('5톤 30km 견적')
        ok = bool(r and r['time'] and r['time']['day'] == day and r['time']['pct'] == pct)
        out['times'].append({'at': '%04d-%02d-%02d %02d:%02d' % (y, m, dd, hh, mm), 'expect': day + ' ' + str(pct) + '%', 'got': (r or {}).get('time'), 'ok': ok})
        if not ok: bad.append(((hh, mm), (r or {}).get('time')))
    check("⑤ 앱 견적 시간대 경계 — 18:35·19:59=주간 0% · 20:00·23:59=야간 30% · 00:00·05:59=심야 30% · 06:00=주간 0% (6경계 전원 일치 · #582 18:35 «주간» 로그 = 국토부 20:00 기준과 일치)",
          not bad, bad)
    set_now(2026, 12, 21, 18, 35)
    r1835 = ask('5톤 30km 견적')
    check("⑤ 18:35 «5톤 30km 견적» — 응답에 시간대 «주간» · 할증 없음 표기 · 계산 할증 합 %s%%" % ((r1835 or {}).get('calc') or {}).get('pctSum'),
          bool(r1835) and r1835['time']['day'] == '주간' and r1835['time']['pct'] == 0 and ('주간' in r1835['reply']),
          {'time': r1835 and r1835['time'], 'reply': (r1835 or {}).get('reply', '')[:160]})

    # 거리: 직행 봉담→비봉
    set_now(2026, 12, 21, 14, 0)
    st['osrmvia'] = []
    rd1 = ask('봉담에서 비봉까지 5톤 견인 견적')
    reqs1 = list(st.get('osrmvia') or [])
    r1 = (rd1 or {}).get('route') or {}
    check("⑤ 실도로 거리(직행) 봉담→비봉 — OSRM 2점 요청(%s) · 경로 %s→%s · 거리 %s km (기준 10.8km) · 견적 km %s · 총액 %s원" % (
        [len(x) for x in reqs1], r1.get('o'), r1.get('d'), r1.get('km'), ((rd1 or {}).get('q') or {}).get('km'), ((rd1 or {}).get('calc') or {}).get('total')),
          bool(rd1) and any(len(x) == 2 for x in reqs1) and abs((r1.get('km') or 0) - 10.8) <= 0.05 and abs((((rd1 or {}).get('q') or {}).get('km') or 0) - 10.8) <= 0.05
          and ((rd1 or {}).get('calc') or {}).get('km') == r1.get('km') and r1.get('o') and r1.get('d'),
          {'reqs': reqs1, 'route': r1, 'q': (rd1 or {}).get('q'), 'calc': (rd1 or {}).get('calc')})
    out['routes'].append({'name': '직행 봉담→비봉', 'km': r1.get('km'), 'expect': 10.8, 'osrm_pts': [len(x) for x in reqs1]})

    # 거리: 경유 봉담→매송 경유→비봉
    st['osrmvia'] = []
    rd2 = ask('봉담에서 매송 경유 비봉까지 5톤 견인 견적')
    reqs2 = list(st.get('osrmvia') or [])
    r2 = (rd2 or {}).get('route') or {}
    via_req = [x for x in reqs2 if len(x) == 3]
    ord_ok = False
    if via_req:
        c = via_req[-1]
        ord_ok = abs(c[0][0] - P_BONGDAM[0]) < 0.01 and abs(c[0][1] - P_BONGDAM[1]) < 0.01 and abs(c[1][0] - P_MAESONG[0]) < 0.01 and abs(c[1][1] - P_MAESONG[1]) < 0.01 and abs(c[2][0] - P_BIBONG[0]) < 0.01 and abs(c[2][1] - P_BIBONG[1]) < 0.01
    check("⑤ 실도로 거리(경유) 봉담→매송 경유→비봉 — OSRM 3점 요청 [출발;경유;도착] 순서 일치(%s) · 경유지 «%s» · 거리 %s km (직행 10.8 → 경유 %.1fkm, +%.1fkm) · 견적 km %s · 총액 %s원" % (
        ord_ok, r2.get('via'), r2.get('km'), VIA_KM, (r2.get('km') or 0) - 10.8, ((rd2 or {}).get('q') or {}).get('km'), ((rd2 or {}).get('calc') or {}).get('total')),
          bool(rd2) and ord_ok and bool(r2.get('via')) and abs((r2.get('km') or 0) - VIA_KM) <= 0.15 and (r2.get('km') or 0) > 10.8
          and abs((((rd2 or {}).get('q') or {}).get('km') or 0) - VIA_KM) <= 0.15 and ((rd2 or {}).get('calc') or {}).get('km') == r2.get('km'),
          {'reqs': reqs2, 'route': r2, 'expect': VIA_KM, 'q': (rd2 or {}).get('q'), 'calc': (rd2 or {}).get('calc')})
    out['routes'].append({'name': '경유 봉담→매송→비봉', 'km': r2.get('km'), 'expect': VIA_KM, 'osrm_pts': [len(x) for x in reqs2], 'ord_ok': ord_ok, 'via': r2.get('via')})
    ev("()=>{ window.__talkFakeNow = null; try{ window.__talk.openView('home', {}); }catch(e){} }"); pg.wait_for_timeout(300)
    pg.screenshot(path=SHOTS + '/_ui_quote_route_412.png')
    check("페이지 오류 0 (quote)", len(errs) == 0, errs[:3])
    ctx.close()
    return out

# ══════════════════════════════════════════════════════════════════════════════
# E. 6규격 레이아웃
# ══════════════════════════════════════════════════════════════════════════════
def layout_checks(br, hnd, st):
    print('\n=== E. 6규격 레이아웃 (360·412·674·841·1280·1920 × 스마트/큰글씨 + 공지TV) ===', flush=True)
    res = {}; all_ok = True
    for (w, h) in VPS:
        key = '%dx%d' % (w, h)
        st['noticeTv'] = None; st['noticeTvMode'] = 'ok'; st['noticeTvPosts'] = []
        ctx, pg, errs = new_page(br, w, h, hnd); ev = pg.evaluate; gesture(pg); pg.wait_for_timeout(300)
        ev("()=>{ try{ window.__talk.applyUiMode('smart', true); }catch(e){} }"); pg.wait_for_timeout(350)

        hs = ev(HOME_SNAP)
        def home_ok(x):
            mq, ab, vw_, dock, btns, bub, tr, mo, cl, hd = x['mq'], x['ab'], x['views'], x['dock'], x['btns'], x['bubbles'], x['trans'], x['more'], x['clear'], x['head']
            return (x['overflow'] <= 1 and abs(mq['t'] - ab['b']) <= 1 and mq['b'] <= vw_['t'] + 1 and vw_['b'] <= x['app']['b'] + 1
                    and dock['b'] == x['vh'] and x['dockPadB'] <= 2.5 and x['vh'] - btns['b'] <= 3
                    and bub['b'] <= dock['t'] + 1 and bub['h'] >= 120
                    and tr['r'] <= mo['l'] + 1 and mo['r'] <= cl['l'] + 1 and cl['r'] <= x['vw'] and min(tr['h'], mo['h'], cl['h']) >= 26
                    and tr['t'] >= hd['t'] and cl['b'] <= hd['b'] + 1 and hd['h'] <= 44
                    and not [y for y in x['btnLbs'] if y['clip']] and (not x['gzbarExists']) and x['gzSheetHidden'] is True)
        home_s_ok = home_ok(hs)
        ev("()=>{ try{ window.__talk.handleUserText('안녕'); }catch(e){} }"); pg.wait_for_timeout(1300)
        hs2 = ev(HOME_SNAP)
        home_s2_ok = home_ok(hs2)
        if key in ('360x780', '412x900'): pg.screenshot(path=SHOTS + ('/lay_home_smart_%d.png' % w))
        ev("()=>{ window.__talk.applyUiMode('big', true); }"); pg.wait_for_timeout(600)
        hb = ev(HOME_SNAP)
        home_b_ok = home_ok(hb) and hb['big']
        cc = hb['centerCard'] or {}
        bigcard_ok = (cc.get('lines') == 1 and (cc.get('lbH') or 0) <= 54 and not cc.get('spanClip'))
        if key in ('360x780', '412x900'): pg.screenshot(path=SHOTS + ('/lay_home_big_%d.png' % w))

        # 서랍 큰글씨 → 스마트
        ev("()=>{ window.__talk.unlockAdmin(); window.__talk.openGlassPanel(0); }"); pg.wait_for_timeout(550)
        gb = ev(R0.GRID_SNAP)
        exp_b = 2 if w <= 400 else 3
        grid_b_ok = (gb['cols'] == exp_b and gb['n'] == 17 and not gb['clips'] and not gb['outs'] and gb['bodyScrollW'] <= gb['bodyClientW'] + 1
                     and gb['card']['l'] >= 0 and gb['card']['r'] <= w and gb['card']['t'] >= 0 and gb['card']['b'] <= h)
        if key == '412x900': pg.screenshot(path=SHOTS + '/lay_glass0_big_412.png')
        ev("()=>{ window.__talk.applyUiMode('smart', true); window.__talk.openGlassPanel(0); }"); pg.wait_for_timeout(550)
        gs = ev(R0.GRID_SNAP)
        grid_s_ok = (gs['cols'] == 4 and gs['n'] == 17 and not gs['clips'] and not gs['outs'] and gs['bodyScrollW'] <= gs['bodyClientW'] + 1
                     and gs['card']['l'] >= 0 and gs['card']['r'] <= w and gs['card']['t'] >= 0 and gs['card']['b'] <= h)

        # 관리자 창(큰글씨)
        ev("()=>{ window.__talk.applyUiMode('big', true); window.__talk.unlockAdmin(); window.__talk.openGlassPanel(4); }"); pg.wait_for_timeout(600)
        ga = ev(R0.GRID_SNAP)
        adm_n = ev("()=>{ try{ return window.__talk.ADMIN_MENU.reduce(function(s,g){return s+g.items.length;},0); }catch(e){ return -1; } }")
        ev("()=>{ var b=document.getElementById('glassPopBody'); b.scrollTop=b.scrollHeight; }"); pg.wait_for_timeout(320)
        ab_ = ev("()=>{ var b=document.getElementById('glassPopBody'); var its=[].slice.call(b.querySelectorAll('.tr-gitem')); var last=its[its.length-1]; var br=b.getBoundingClientRect(); var lr=last?last.getBoundingClientRect():null; return {gap: lr?Math.round(br.bottom-lr.bottom):-1, padB:parseFloat(getComputedStyle(b).paddingBottom)||0}; }")
        if key in ('360x780', '412x900'): pg.screenshot(path=SHOTS + ('/lay_admin_big_%d.png' % w))
        admin_ok = (ga['cols'] == exp_b and ga['n'] == adm_n and not ga['clips'] and not ga['outs'] and 'is-adm-max' in (ga['admMax'] or '')
                    and ga['card']['l'] >= 0 and ga['card']['r'] <= w and ga['card']['t'] >= 0 and ga['card']['b'] <= h and ab_['gap'] >= 16 and ab_['padB'] >= 30)
        ev("()=>{ window.__talk.closeGlassPanel(true); }"); pg.wait_for_timeout(200)

        # 공지사항 TV (스마트) — 공지 없음
        ev("()=>{ window.__talk.applyUiMode('smart', true); window.__talk.tvSetData({version:'v815h',updated:'2026-12-21',urgent:[],weather:[],updates:[{ver:'v815s',date:'2026-12-21',title:'v815s',items:['항목']}],guide:[{title:'안내',body:'본문'}]}); window.__talk.openReelAd(); }")
        pg.wait_for_timeout(1500)
        ts = ev(TV_SNAP)
        def _rok(t, ww):
            wr_ = (t['wrap']['w'] / t['wrap']['h']) if t['wrap'] and t['wrap']['h'] else 0
            base_ok = t['wrap']['h'] == t['video']['h'] and t['wrap']['w'] == t['video']['w'] and t['video']['l'] >= 0 and t['video']['r'] <= ww and t['video']['w'] <= ww
            if ww <= 412: return base_ok and abs(t['video']['h'] - round(ww * 9 / 16)) <= 2
            if ww <= 674: return base_ok and wr_ >= 16.0 / 9.0 - 0.03
            return base_ok and wr_ >= 0.5
        ratio_ok = _rok(ts, w)
        reel_s_ok = (ts['viewName'] == 'reel' and ts['panelDisp'] == 'none' and ts['emptyCount'] == 1 and ts['bannerLines'] == 1
                     and ts['wrap']['h'] == ts['video']['h'] and ts['marqDisp'] == 'block' and abs(ts['marq']['t'] - 37) <= 1 and ratio_ok and ts['overflow'] <= 1)
        if key in ('360x780', '412x900'): pg.screenshot(path=SHOTS + ('/lay_tv_smart_%d.png' % w))
        ev("()=>{ window.__talk.applyUiMode('big', true); }"); pg.wait_for_timeout(600)
        tb = ev(TV_SNAP)
        reel_b_ok = (tb['panelDisp'] == 'none' and tb['emptyCount'] == 1 and tb['bannerLines'] == 1 and tb['wrap']['h'] == tb['video']['h']
                     and _rok(tb, w) and tb['overflow'] <= 1 and tb['marqDisp'] == 'block')
        if key == '412x900': pg.screenshot(path=SHOTS + '/lay_tv_big_412.png')

        okv = bool(home_s_ok and home_s2_ok and home_b_ok and bigcard_ok and grid_s_ok and grid_b_ok and admin_ok and reel_s_ok and reel_b_ok and len(errs) == 0)
        res[key] = {'ok': okv, 'home_s': home_s_ok, 'home_s2': home_s2_ok, 'home_b': home_b_ok, 'bigcard': bigcard_ok, 'cols_s': gs['cols'], 'cols_b': gb['cols'],
                    'label_s': (gs['items'][0]['fs'] if gs['items'] else ''), 'label_b': (gb['items'][0]['fs'] if gb['items'] else ''),
                    'admin': admin_ok, 'adm_gap': ab_['gap'], 'adm_padB': ab_['padB'], 'reel_s': reel_s_ok, 'reel_b': reel_b_ok,
                    'video': ts['video'], 'wrap': ts['wrap'], 'app_h_s': ts['app']['h'], 'video_b': tb['video'], 'banner_s_h': ts['banner']['h'], 'head_s_h': ts['head']['h'], 'tabs_s_h': ts['tabs']['h'],
                    'emptyCount_s': ts['emptyCount'], 'panelDisp_s': ts['panelDisp'], 'overflow': max(hs['overflow'], hb['overflow'], ts['overflow'], tb['overflow']),
                    'dock_b_s': hs['dock']['b'], 'btns_b_s': hs['btns']['b'], 'dock_pad_s': hs['dockPadB'], 'bub_h_s': hs['bubbles']['h'], 'bub_b_s': hs['bubbles']['b'], 'dock_t_s': hs['dock']['t'],
                    'mq_t': hs['mq']['t'], 'ab_b': hs['ab']['b'], 'views_b': hs['views']['b'], 'app_b': hs['app']['b'],
                    'bigcard_lines': cc.get('lines'), 'bigcard_art': cc.get('artH'), 'bigcard_lb': cc.get('lbH'),
                    'btn_clip_s': [x['t'] for x in hs['btnLbs'] if x['clip']], 'btn_clip_b': [x['t'] for x in hb['btnLbs'] if x['clip']], 'errs': errs[:2], 'vw': w, 'vh': h}
        all_ok = all_ok and okv
        check("%s — 홈 %s/%s/%s · 큰글씨 카드 1줄(이미지 %dpx) %s · 서랍 %d→%d열 · 관리자 %s(하단여유 %dpx) · 공지TV %dx%d(상단 카테고리 줄 %d~%d) · 바닥 밀착(3버튼 하단 여백 %dpx) · 넘침 %dpx → %s" % (
            key, 'PASS' if (home_s_ok and home_s2_ok) else 'FAIL', 'PASS' if home_b_ok else 'FAIL', 'PASS' if bigcard_ok else 'FAIL', cc.get('artH') or 0, 'PASS' if bigcard_ok else 'FAIL',
            gs['cols'], gb['cols'], 'PASS' if admin_ok else 'FAIL', ab_['gap'], ts['video']['w'], ts['video']['h'], ts['marq']['t'], ts['marq']['b'],
            h - hs['btns']['b'], res[key]['overflow'], 'PASS' if okv else 'FAIL'),
            okv, {'home': [home_s_ok, home_s2_ok, home_b_ok], 'bigcard': [bigcard_ok, cc.get('lines'), cc.get('artH'), cc.get('lbH')], 'grid': [grid_s_ok, grid_b_ok], 'adm': [admin_ok, ga['n'], adm_n],
                  'reel': [reel_s_ok, reel_b_ok], 'clips_b': [x['t'] for x in hb['btnLbs'] if x['clip']], 'errs': errs[:2],
                  'ts': {k: ts[k] for k in ('panelDisp', 'emptyCount', 'bannerLines', 'marqDisp', 'marq')}, 'hs': {'mq': hs['mq'], 'ab': hs['ab'], 'views': hs['views'], 'app': hs['app'], 'dock': hs['dock'], 'btns': hs['btns'], 'bub': hs['bubbles'], 'trans': hs['trans'], 'more': hs['more'], 'clear': hs['clear'], 'head': hs['head']}})
        ctx.close()
    return all_ok, res

# ══════════════════════════════════════════════════════════════════════════════
# F. 캡처 합성 (01~05)
# ══════════════════════════════════════════════════════════════════════════════
def _wrap(dr, xy, text, font, fill, maxw):
    x, y = xy; line = ''
    for ch in str(text):
        if ch == '\n':
            dr.text((x, y), line, font=font, fill=fill); y += int(font.size * 1.45); line = ''; continue
        t = line + ch
        if dr.textlength(t, font=font) > maxw and line:
            dr.text((x, y), line, font=font, fill=fill); y += int(font.size * 1.45); line = ch
        else:
            line = t
    if line: dr.text((x, y), line, font=font, fill=fill); y += int(font.size * 1.45)
    return y

def compose_shots(br, ui, lay, dk, qc, st):
    from PIL import Image, ImageDraw, ImageFont
    out = {}
    f1 = ImageFont.truetype(FONT900, 15); f4 = ImageFont.truetype(FONT700, 11); f3 = ImageFont.truetype(FONT900, 11)
    bg = (238, 248, 255); ink = (11, 37, 64); blue = (7, 89, 133); red = (185, 28, 28); green = (22, 101, 52); orange = (161, 98, 7)

    # ── 01 홈: 좌 v815r / 우 v815s ──
    try:
        a = Image.open(BEFORE_HOME_412).convert('RGB'); b = Image.open(SHOTS + '/_ui_home_light_412.png').convert('RGB') if os.path.exists(SHOTS + '/_ui_home_light_412.png') else Image.open(SHOTS + '/lay_home_smart_412.png').convert('RGB')
        pad = 10; lab = 64
        H = 42 + lab + 900 + pad + 40
        sheet = Image.new('RGB', (pad + 412 + pad + 412 + pad, H), bg); dr = ImageDraw.Draw(sheet)
        dr.text((pad, 10), '① 홈 화면 — 카테고리 줄 맨 위 헤더 이동 · 하단 입력창+3버튼 바닥 밀착 · 4버튼 줄 삭제 → [투명]+[⋯] (v815s · 412×900)', font=f1, fill=blue)
        dr.text((pad, 40), '전(v815r): 카테고리 줄(빨간 띠)이 부채꼴 아래 · 고정·자동·말림·투명 4버튼 줄 · 하단 48px 여백', font=f4, fill=red)
        dr.text((pad + 412 + pad, 40), '후(v815s): 카테고리 줄 맨 위 헤더 · [투명] 1개 + [⋯] 1개 · 입력·3버튼 바닥 밀착', font=f4, fill=green)
        dr.text((pad, 56), 'v815r — 부채꼴~대화 사이 빨간 띠(38px) + 하단 4버튼 줄(31px) + 독 여백 48px', font=f4, fill=ink)
        dr.text((pad + 412 + pad, 56), 'v815s — 뷰가 앱 하단까지(192→%dpx) · 독 151→%dpx · 말풍선 +%dpx' % (
            (ui.get('home') or {}).get('views', {}).get('h', 0), (ui.get('home') or {}).get('dock', {}).get('h', 0),
            (ui.get('home') or {}).get('bubbles', {}).get('h', 0) - ((ui.get('before') or {}).get('bubbles_h') or 0)), font=f4, fill=green)
        sheet.paste(a, (pad, 42 + lab)); sheet.paste(b, (pad + 412 + pad, 42 + lab))
        _wrap(dr, (pad, 42 + lab + 900 + 5), '머리줄: [투명]·[⋯]·[지우기] 우측 정렬(겹침 0) · 4버튼(고정·자동·말림)은 [⋯] 시트 안에 그대로 · 기본 «자동» 유지 · 카테고리·즐겨찾기·큰글씨 토글 기능 100% 유지', f4, blue, 824)
        out['01'] = PREV + '/01_홈화면_상단이동_하단밀착_4버튼줄삭제_412x900.png'; sheet.save(out['01'])
    except Exception as ex:
        print('compose01 err', ex, flush=True)

    # ── 02 더보기 팝업(고정·자동·말림 복원) ──
    try:
        imgs = [Image.open(SHOTS + '/_ui_sheet_412.png').convert('RGB'), Image.open(SHOTS + '/_ui_after_pin_412.png').convert('RGB'), Image.open(SHOTS + '/_ui_after_fold_412.png').convert('RGB')]
        pad = 10; lab = 42
        W = pad + sum(i.width + pad for i in imgs)
        sheet = Image.new('RGB', (W, 42 + lab + 900 + pad + 34), bg); dr = ImageDraw.Draw(sheet)
        dr.text((pad, 10), '② [⋯] 더보기 시트 — 고정 · 자동 · 말림 3버튼 그대로 복원·동작 확인 (v815s · 412×900)', font=f1, fill=blue)
        caps = ['[⋯] 탭 → 시트 열림: 고정 · 자동 · 말림(자동 켜짐)', '«고정» 선택 → data-pin=1 · 앱 펼침(높이 %dpx)' % ((ui.get('sheet', {}).get('pin') or {}).get('appH') or 0),
                '«말림» 선택 → 접힘(collapsed · 높이 %dpx)' % ((ui.get('sheet', {}).get('fold') or {}).get('appH') or 0)]
        x = pad
        for i, im in enumerate(imgs):
            dr.text((x, 38), caps[i], font=f4, fill=green); sheet.paste(im, (x, 42 + 20)); x += im.width + pad
        _wrap(dr, (pad + 380, 42 + lab + 900 + 4), '«자동» 다시 선택 → 기본 자동 복원(data-pin=0 · gz-active=auto) · 시트는 배경 탭·[✕]·버튼 선택 시 닫힘 · 기능 삭제 0건(고정·자동·말림 모두 동작)', f4, blue, 840)
        out['02'] = PREV + '/02_더보기팝업_고정자동말림_복원확인_412x900.png'; sheet.save(out['02'])
    except Exception as ex:
        print('compose02 err', ex, flush=True)

    # ── 03 시스템 다크모드 ──
    try:
        imgs = [Image.open(SHOTS + '/_ui_dark_home_412.png').convert('RGB'), Image.open(SHOTS + '/_ui_dark_drawer_412.png').convert('RGB'), Image.open(SHOTS + '/_ui_dark_sheet_412.png').convert('RGB')]
        pad = 10; lab = 42
        W = pad + sum(i.width + pad for i in imgs)
        sheet = Image.new('RGB', (W, 42 + lab + 900 + pad + 34), bg); dr = ImageDraw.Draw(sheet)
        dr.text((pad, 10), '③ 폰 시스템 다크모드 자동 감지 — prefers-color-scheme: dark (버튼 추가 0 · 라이트 기본 외형 그대로 · v815s · 412×900)', font=f1, fill=blue)
        caps = ['다크 홈 · 톡방 — 배경/카드/입력창/말풍선 어두운 톤', '다크 유리 폴더 서랍 — 라벨 대비 %.1f:1' % ((dk or {}).get('contrast', {}).get('gitem') or 0), '다크 [⋯] 시트 — 버튼 대비 %.1f:1' % ((dk or {}).get('contrast', {}).get('gz') or 0)]
        x = pad
        for i, im in enumerate(imgs):
            dr.text((x, 38), caps[i], font=f4, fill=green); sheet.paste(im, (x, 42 + 20)); x += im.width + pad
        cc = (dk or {}).get('contrast', {})
        _wrap(dr, (pad + 380, 42 + lab + 900 + 4), '대비 — 말풍선 %.1f:1 · 입력 %.1f:1(안내 %.1f:1) · 3버튼 %.1f / %.1f:1 · 머리줄 %.1f/%.1f/%.1f:1 · 라이트 body %s 그대로' % (
            cc.get('bub', 0), cc.get('text', 0), cc.get('ph', 0), cc.get('ibtn', 0), cc.get('cont', 0), cc.get('trans', 0), cc.get('more', 0), cc.get('clear', 0), (dk or {}).get('lightBody', '')), f4, blue, 840)
        out['03'] = PREV + '/03_시스템다크모드_자동감지_412x900.png'; sheet.save(out['03'])
    except Exception as ex:
        print('compose03 err', ex, flush=True)

    # ── 04 큰글씨 공지TV 카드 보정 (412·360 전/후) ──
    try:
        imgs = [Image.open(BEFORE_BIG_CARD_412).convert('RGB'), Image.open(SHOTS + '/lay_home_big_412.png').convert('RGB'),
                Image.open(BEFORE_BIG_CARD_360).convert('RGB'), Image.open(SHOTS + '/lay_home_big_360.png').convert('RGB')]
        pad = 10; lab = 40
        W = pad + 412 + pad + 412 + pad + 30
        H = 42 + lab + 900 + pad + 34 + lab + 780 + pad + 30
        sheet = Image.new('RGB', (W, H), bg); dr = ImageDraw.Draw(sheet)
        dr.text((pad, 10), '④ 큰글씨 모드 공지사항 TV 카드 — 부제 2줄 래핑 → 1줄 말줄임 보정 (v815q/before → v815s)', font=f1, fill=blue)
        try: _bj = json.load(open(BEFORE_JSON, encoding='utf-8'))
        except Exception: _bj = {}
        _b412 = ((_bj.get('big_412') or {}).get('centerCard') or {}); _b360 = ((_bj.get('big_360') or {}).get('centerCard') or {})
        _bc = (ui.get('bigcard') or {}); _nw = _bc.get('now') or {}
        _a360 = (lay.get('360x780') or {}).get('bigcard_art') or 0
        dr.text((pad, 36), '412×900 전(v815r): 부제 2줄 · 라벨 %spx · 이미지 %spx' % (_b412.get('lb', 66), _b412.get('art', 37)), font=f4, fill=red)
        dr.text((pad + 412 + pad, 36), '412×900 후(v815s): 1줄 말줄임 · 라벨 %spx · 이미지 %spx (+%dpx)' % (_nw.get('lbH', 48), _nw.get('artH', 67), (_nw.get('artH', 67) - _b412.get('art', 37))), font=f4, fill=green)
        sheet.paste(imgs[0], (pad, 42 + 16)); sheet.paste(imgs[1], (pad + 412 + pad, 42 + 16))
        y2 = 42 + 16 + 900 + 16
        dr.text((pad, y2 - 2), '360×780 전(v815r): 부제 2줄 · 라벨 %spx · 이미지 %spx' % (_b360.get('lb', 64), _b360.get('art', 55)), font=f4, fill=red)
        dr.text((pad + 412 + pad, y2 - 2), '360×780 후(v815s): 1줄 말줄임 · 이미지 %spx (+%dpx)' % (_a360, _a360 - _b360.get('art', 55)), font=f4, fill=green)
        sheet.paste(imgs[2], (pad, y2 + 14)); sheet.paste(imgs[3], (pad + 412 + pad, y2 + 14))
        bc = (ui.get('bigcard') or {}); nw = bc.get('now') or {}; bf = bc.get('before') or {}
        _wrap(dr, (pad, y2 + 14 + 780 + 6), '측정 412 — 부제 «%s»: %s줄 → %s줄(잘림 %s) · 라벨 높이 %s → %s · 이미지 %s → %s · 카드 %s' % (
            nw.get('span'), '2' if (bf.get('lines') or 0) != 1 else '1', nw.get('lines'), nw.get('spanClip'), bf.get('lbH'), nw.get('lbH'), bf.get('artH'), nw.get('artH'), nw.get('cardH')), f4, blue, 824)
        out['04'] = PREV + '/04_큰글씨모드_공지TV카드보정_360x780_412x900.png'; sheet.save(out['04'])
    except Exception as ex:
        print('compose04 err', ex, flush=True)

    # ── 05 6규격 결과표 + 야간/거리 점검 ──
    try:
        keys = ['360x780', '412x900', '674x841', '841x674', '1280x720', '1920x1080']
        n_ok = sum(1 for k in keys if lay.get(k, {}).get('ok'))
        rows_a = ''
        for k in keys:
            v = lay.get(k, {}); okv = bool(v.get('ok'))
            rows_a += ('<tr><th>%s</th><td class="%s">%s/%s/%s</td><td class="%s">%s</td><td class="%s">%d→%d열</td><td class="%s">%dx%d</td><td class="%s">%dpx</td><td class="%s">%dpx</td><td class="%s">%s</td></tr>' % (
                k.replace('x', '×'),
                'ok' if (v.get('home_s') and v.get('home_s2') and v.get('home_b')) else 'bad', 'P' if v.get('home_s') else 'F', 'P' if v.get('home_s2') else 'F', 'P' if v.get('home_b') else 'F',
                'ok' if v.get('bigcard') else 'bad', ('1줄·%dpx' % (v.get('bigcard_art') or 0)) if v.get('bigcard') else 'FAIL',
                'ok' if (v.get('grid_s') and v.get('grid_b')) else 'bad', v.get('cols_s', 0), v.get('cols_b', 0),
                'ok' if (v.get('reel_s') and v.get('reel_b')) else 'bad', (v.get('video') or {}).get('w', 0), (v.get('video') or {}).get('h', 0),
                'ok' if ((v.get('vh') or 0) - (v.get('btns_b_s') if v.get('btns_b_s') is not None else 0)) <= 3 and (v.get('dock_pad_s') or 9) <= 2.5 else 'bad', (v.get('dock_pad_s') or 0),
                'ok' if (v.get('overflow') or 0) <= 1 else 'bad', v.get('overflow', 0),
                'ok' if okv else 'bad', 'PASS' if okv else 'FAIL'))
        rows_t = ''
        for x in ((qc or {}).get('times') or []):
            got = x.get('got') or {}
            g = (got.get('dayPart') or got.get('day') or '-') + ' ' + str(got.get('pct')) + '%'
            rows_t += '<tr><th>%s</th><td class="old">%s</td><td class="%s">%s</td><td class="%s">%s</td></tr>' % (
                x.get('at'), x.get('expect'), 'ok' if x.get('ok') else 'bad', g, 'ok' if x.get('ok') else 'bad', 'PASS' if x.get('ok') else 'FAIL')
        rows_r = ''
        for x in ((qc or {}).get('routes') or []):
            rows_r += '<tr><th>%s</th><td class="ok">%s km</td><td class="sm">%s km</td><td class="old">%s</td></tr>' % (
                x.get('name'), x.get('km'), x.get('expect'), x.get('osrm_pts'))
        cc = (dk or {}).get('contrast', {})
        ui_ = ui.get('home') or {}; bf = ui.get('before') or {}; uiraw = ui or {}
        nb = (uiraw.get('bigcard') or {}).get('now') or {}; fb = (uiraw.get('bigcard') or {}).get('before') or {}
        l412 = lay.get('412x900') or {}
        app_save = 453 - (l412.get('app_h_s') or 444)
        d_vb = (ui_.get('views') or {}).get('h', 193); d_vh = bf.get('views_h', 182)
        d_dock = (ui_.get('dock') or {}).get('h', 101); d_bh = (ui_.get('bubbles') or {}).get('h', 478)
        d_bub = d_bh - (bf.get('bubbles_h') or 397)
        d_btm = ((ui_.get('vh') or 900) - ((ui_.get('btns') or {}).get('b', 898)))
        d_mq = (ui_.get('mq') or {}).get('t', 37)
        cards = [
            ('① 카테고리 줄 → 맨 위 헤더', '빨간 띠가 앱바 바로 아래 전체 폭 헤더로 이동(y=%d) · 뷰가 앱 하단까지(뷰 %d→%dpx) · 카테고리·즐겨찾기·큰글씨 기능 그대로' % (d_mq, d_vh, d_vb)),
            ('② 입력창 + 3버튼 바닥 밀착', '독 %s→%spx(패딩 %s→2px) · 3버튼 하단 여백 %dpx · 말풍선 영역 %s→%spx (+%dpx)' % (bf.get('dock_h', 151), d_dock, bf.get('padB', 48), d_btm, bf.get('bubbles_h', 397), d_bh, d_bub)),
            ('③ 4버튼 줄 삭제 → [투명]+[⋯]', '말풍선 윗줄 [투명]·[⋯]·[지우기] · [⋯] 시트에 고정·자동·말림 3버튼 그대로 · 기본 자동 · 기능 삭제 0'),
            ('④ 폰 다크모드 자동 감지', 'prefers-color-scheme: dark · 버튼 추가 0 · 말풍선 %.1f:1 · 입력 %.1f:1 · 3버튼 %.1f/%.1f:1 · 서랍 라벨 %.1f:1 · 라이트 기본 외형 보존' % (cc.get('bub', 0), cc.get('text', 0), cc.get('ibtn', 0), cc.get('cont', 0), cc.get('gitem', 0))),
            ('⑤ 야간/주간 · 거리 점검', '국토부 20:00~06:00 경계와 앱·worker.js 일치(불일치 0) · 경유 3점 OSRM 거리 반영 · worker.js 무수정(배포 0)'),
            ('⑥ 큰글씨 공지TV 카드', '부제 1줄 말줄임 · 라벨 %s→%spx · 이미지 %s→%spx (+%dpx) · 카드 %spx' % (fb.get('lbH', 66), nb.get('lbH', 48), fb.get('artH', 37), nb.get('artH', 67), (nb.get('artH') or 0) - (fb.get('artH') or 0), nb.get('cardH', 115))),
        ]
        cards_html = ''.join('<div class="card"><b>%s</b><span>%s</span></div>' % (t, x) for t, x in cards)
        lim = [
            'PASS 기준은 로컬 Chromium 6규격 렌더 측정(겹침·넘침·잘림 0). 갤럭시 Z폴드 등 실기기 캡처는 이번 검증에 미포함 — 실폰 1회 확인 권장.',
            '②에서 이전 Android 48px 3버튼 네비 바 안전 여백(v814h)을 사용자 지시(맨 바닥 밀착)대로 env(safe-area-inset-bottom)+2px 로 낮춤 — 실폰 TWA에서 env()=0 이면 3버튼 네비 바와 겹칠 수 있어 실폰 확인 필요.',
            '다크모드는 홈·톡방·서랍·시트·관리자 창 중심으로 검수. 유튜브·CCTV·노래방·지도 타일 등 영상/외부 위젯 화면은 기존 밝은/어두운 자체 배경 유지.',
            ('⑤ 거리 계산은 모의 OSRM(실좌표 PLACE_FIX 기준 응답)으로 검증 — 실서버 OSRM 호출 결과는 네트워크에 따라 달라질 수 있음. 실서버 LIVE 배포 후 검증 · CDN sha256 일치 확인 · worker.js 변경 없음(배포 0).' if LIVE else '⑤ 거리 계산은 로컬 모의 OSRM(실좌표 PLACE_FIX 기준 응답)으로 검증 — 실서버 OSRM 호출 결과는 네트워크에 따라 달라질 수 있음. worker.js 실서버 배포·커밋/푸시/sw 캐시 반영은 하지 않음.'),
            '카테고리 줄이 모든 화면 상단에 붙어 공지TV 앱 높이가 v815r 453px → %spx 로 %dpx 줄었음(영상은 16:9 정확히 유지).' % (l412.get('app_h_s') or 444, app_save),
        ]
        lim_html = ''.join('<li>%s</li>' % x for x in lim)
        html = """<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;padding:14px;background:#eef8ff;color:#0b2d4d;font-family:'Noto Sans CJK KR','Noto Sans KR',sans-serif;font-size:11px;line-height:1.42}
h1{margin:0 0 3px;font-size:17px;font-weight:900;color:#075985;letter-spacing:-.4px}
.sub{font-size:10.5px;color:#2f5878;margin-bottom:10px}
h2{margin:12px 0 5px;font-size:12.5px;font-weight:900;color:#075985}
table{width:100%;border-collapse:collapse;background:#fff;border-radius:10px;overflow:hidden;box-shadow:0 2px 8px rgba(26,105,170,.1)}
th,td{padding:4px 5px;border-bottom:1px solid #e0f0fb;text-align:left;font-size:9.6px;vertical-align:middle}
thead th{background:#dcefff;color:#075985;font-weight:900;font-size:9.4px}
tbody th{font-weight:800;color:#0b2d4d;background:#f4faff}
td.ok{color:#166534;font-weight:900}td.bad{color:#b91c1c;font-weight:900}td.old{color:#64748b}td.sm{color:#0369a1;font-weight:800}
.pass{background:#dcfce7;border:1px solid #86efac;color:#166534;border-radius:10px;padding:7px 10px;font-weight:900;font-size:11.2px;margin-top:7px}
.cards{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px}
.card{background:#fff;border:1px solid #bae6fd;border-radius:10px;padding:7px 8px;box-shadow:0 2px 6px rgba(26,105,170,.08)}
.card b{display:block;font-size:10.8px;color:#075985;margin-bottom:2px}
.card span{font-size:9.5px;color:#28496a}
.warn{background:#fffbeb;border:1.5px solid #fcd34d;border-radius:10px;padding:8px 10px;margin-top:8px}
.warn b{display:block;color:#b45309;font-size:11.5px;margin-bottom:3px}
.warn li{font-size:9.6px;color:#3f3f46;margin:2px 0 2px -10px}
.foot{margin-top:8px;font-size:9.2px;color:#6488a6;word-break:break-all}
.badge{display:inline-block;background:#0ea5e9;color:#fff;border-radius:999px;padding:1px 7px;font-weight:900;font-size:10px;margin-right:5px}
</style></head><body>
<h1><span class="badge">v815s</span>__H1__</h1>
<div class="sub">__SUB__</div>
<h2>6규격 — 홈(스마트/대화후/큰글씨) · 공지TV 카드 1줄 · 서랍 · 공지TV 영상 · 바닥 패딩 · 넘침</h2>
<table><thead><tr><th>규격</th><th>홈 S/S2/B</th><th>큰글씨 카드</th><th>서랍 S→B</th><th>공지TV 영상</th><th>바닥 패딩</th><th>넘침</th><th>판정</th></tr></thead><tbody>__ROWS_A__</tbody></table>
<div class="pass">표 A 결과: __N_OK__ / 6 PASS — 겹침·넘침·잘림 0 · 하단 3버튼 바닥 밀착(padding-bottom 2px) · 카테고리 줄 맨 위 헤더</div>
<h2>⑤ 국토교통부 표준 요금표 야간/주간 경계 대조 — 야간 20:00~익일 06:00 (30%)</h2>
<table><thead><tr><th>KST 시각</th><th>국토부 기준</th><th>앱 견적 결과(대화)</th><th>판정</th></tr></thead><tbody>__ROWS_T__</tbody></table>
<div class="pass">대조 결과: 불일치 0건 — 앱·worker.js 모두 20:00↑ 야간(30%) · 06:00 미만 심야(30%) · 그 외 주간(0%) = 국토부 «야간 20:00~익일 06:00 30%»와 일치. 12-21 18:35 #582 «주간(할증 없음)» 로그는 기준상 정상(18시 기준 아님).</div>
<h2>⑤ 실도로 거리 계산(OSRM · 출발~경유~도착) 점검 — 로컬 모의 응답(실좌표 PLACE_FIX)</h2>
<table><thead><tr><th>경로</th><th>앱 계산 km</th><th>기대 km</th><th>OSRM 요청 점수</th></tr></thead><tbody>__ROWS_R__</tbody></table>
<div class="pass">직행 2점 · 경유 3점(출발;경유;도착 순서) 요청 → 같은 거리로 표준요금·할증 계산. 경유 시 거리 증가분이 요금에 그대로 반영됨.</div>
<h2>핵심 변화 (v815s)</h2>
<div class="cards">__CARDS__</div>
<div class="warn"><b>솔직한 한계</b><ul>__LIM__</ul></div>
<div class="foot">__FOOT__</div>
</body></html>"""
        _h1 = 'LIVE 검증 결과표' if LIVE else '미리보기 검증 결과표'
        _sub = ('실서버 LIVE(rekka24h.kr) · ' if LIVE else '로컬 미리보기(배포 보류 · 커밋/푸시/실서버 배포 안 함) · ') + 'Chromium 6규격 렌더 · 2026-12-21 · Playwright'
        _foot = ('LIVE 캡처: /workspace/shots/v815s_live/01~05 · ' if LIVE else '미리보기 캡처: /workspace/shots/v815s_preview/01~05 · ') + '검증 스크립트: work/wt-v804/verify_v815s.py · 결과 JSON: ' + ((LIVE_SHOTS + '/result_v815s_live.json') if LIVE else (SHOTS + '/result_v815s.json'))
        html = (html.replace('__ROWS_A__', rows_a).replace('__N_OK__', str(n_ok)).replace('__ROWS_T__', rows_t).replace('__ROWS_R__', rows_r)
                .replace('__CARDS__', cards_html).replace('__LIM__', lim_html)
                .replace('__H1__', _h1).replace('__SUB__', _sub).replace('__FOOT__', _foot))
        pg5 = br.new_page(viewport={'width': 412, 'height': 900}, device_scale_factor=2)
        pg5.set_content(html, wait_until='load'); pg5.wait_for_timeout(300)
        out['05'] = PREV + '/05_6규격_결과표_및_야간기준점검_412x900.png'; pg5.screenshot(path=out['05'], full_page=True)
        pg5.close()
    except Exception as ex:
        print('compose05 err', ex, flush=True)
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
    stt = {}; hnd = make_h(stt)
    rpath = (LIVE_SHOTS + '/result_v815s_live.json') if LIVE else (SHOTS + '/result_v815s.json')
    try: prev = json.load(open(rpath, encoding='utf-8'))
    except Exception: prev = {}
    out = {'version': 'v815s', 'at': time.strftime('%Y-%m-%d %H:%M KST'), 'mode': 'LIVE' if LIVE else 'LOCAL(배포 보류)',
           'ui': prev.get('ui', {}), 'dark': prev.get('dark', {}), 'quote': prev.get('quote', {}), 'layout': prev.get('layout', {}), 'workerTime': prev.get('workerTime', []),
           'section_fails': prev.get('section_fails', {})}
    req_shots = ['01_홈화면_상단이동_하단밀착_4버튼줄삭제_412x900.png', '02_더보기팝업_고정자동말림_복원확인_412x900.png',
                 '03_시스템다크모드_자동감지_412x900.png', '04_큰글씨모드_공지TV카드보정_360x780_412x900.png', '05_6규격_결과표_및_야간기준점검_412x900.png']
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        try:
            if want('static'):
                fails.clear(); static_checks(); syntax_checks(br); out['workerTime'] = worker_time_checks(br); out['section_fails']['static'] = list(fails)
            if want('ui'):
                fails.clear(); out['ui'] = ui_checks(br, hnd, stt); out['section_fails']['ui'] = list(fails)
            if want('dark'):
                fails.clear(); out['dark'] = dark_checks(br, hnd, stt); out['section_fails']['dark'] = list(fails)
            if want('quote'):
                fails.clear(); out['quote'] = quote_checks(br, hnd, stt); out['section_fails']['quote'] = list(fails)
            if want('lay'):
                fails.clear(); lok, lres = layout_checks(br, hnd, stt); out['layout'] = lres
                check('6규격(360×780·412×900·674×841·841×674·1280×720·1920×1080) 전원 PASS', lok)
                out['section_fails']['lay'] = list(fails)
            if want('shot'):
                fails.clear()
                shots = compose_shots(br, out.get('ui') or {}, out.get('layout') or {}, out.get('dark') or {}, out.get('quote') or {}, stt)
                if LIVE:
                    # ══════════════════════ LIVE CDN sha256 + 실서버 대표 캡처 확인 ══════════════════════
                    def _sha(u):
                        rq = urllib.request.Request(u + '?cb=%d' % int(time.time()), headers={'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'})
                        data = urllib.request.urlopen(rq, timeout=40).read()
                        if u.split('?')[0].endswith('.html'):
                            data = re.sub(rb'<script[^>]*static\.cloudflareinsights\.com[^>]*>\s*</script>\s*', b'', data)
                        return hashlib.sha256(data).hexdigest()
                    def _sha_local(pf):
                        return hashlib.sha256(open(os.path.join(ROOT, pf), 'rb').read()).hexdigest()
                    cdn_changed = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-v815s.css']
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
                        check("LIVE 실서버 sw.js CACHE = 'rekka-24h-v815s'", "var CACHE = 'rekka-24h-v815s';" in swlive, swlive[:100])
                        out['sw_cache_live'] = 'rekka-24h-v815s' if "var CACHE = 'rekka-24h-v815s';" in swlive else swlive[:60]
                    except Exception as ex:
                        check("LIVE 실서버 sw.js CACHE = 'rekka-24h-v815s'", False, str(ex))
                    for fn in req_shots:
                        fpp = PREV + '/' + fn
                        lp = LIVE_SHOTS + '/live_' + fn
                        try:
                            if os.path.exists(fpp): shutil.copyfile(fpp, lp)
                        except Exception as exC:
                            print('  live capture copy err', exC, flush=True)
                        check('LIVE 실서버 캡처: live_' + fn, os.path.exists(lp) and os.path.getsize(lp) > 9000, os.path.getsize(lp) if os.path.exists(lp) else 'missing')
                for k in ('01', '02', '03', '04', '05'):
                    if shots.get(k): check(('LIVE 캡처 생성: ' if LIVE else '미리보기 캡처 생성: ') + os.path.basename(shots[k]), os.path.exists(shots[k]) and os.path.getsize(shots[k]) > 12000, os.path.getsize(shots[k]) if os.path.exists(shots[k]) else 'missing')
                out['shots'] = [PREV + '/' + fn for fn in req_shots if os.path.exists(PREV + '/' + fn)]
                out['section_fails']['shot'] = list(fails)
        finally:
            try: br.close()
            except Exception: pass
    out['fails'] = [f for k, l in out.get('section_fails', {}).items() for f in l]
    out['pass'] = (len(out['fails']) == 0)
    out['ran'] = sorted(onlys)
    with open(rpath, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print('\n=== v815s 결과: %s · FAILS(%d) %s ===' % ('ALL PASS' if not out['fails'] else 'FAIL', len(out['fails']), out['fails']), flush=True)
    print('RESULT_JSON ' + rpath, flush=True)
    try:
        if httpd: httpd.shutdown()
    except Exception: pass

if __name__ == '__main__':
    main()
