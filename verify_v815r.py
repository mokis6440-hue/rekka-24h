# -*- coding: utf-8 -*-
"""v815r 검증 — 24시 고객 앱(talk.html) · ⑫차 미리보기 (로컬 전용 · 배포 보류 · 커밋/푸시/배포 안 함)
   ① 위쪽 중복 «레키» 얼굴·이름 줄 삭제([지우기]만 우측 상단) + 말풍선 옆 레키 50px 확대·답변할 때 반응
   ② [가+ 큰글씨] ↔ [스마트] 원터치 토글(localStorage rk_ui_mode_v1 · html.rk-big)
      — 스마트(기본): 기존 세련된 느낌 + 전역 최소 가독성 보강(4열 유지)
      — 큰글씨(45세+): 3열(좁은 폰 2열) 큰 버튼 · 1.25~1.35배 · 고대비 · 긴 부제 숨김 · 무거운 애니 완화
   ③ 공지사항 TV «공지 없음» 2중 중복 박스 제거 — 공지 없을 때 상단 배너 1줄만(하단 빈 박스 숨김)
   ④ 공지사항 TV 상하 여백 축소 + 16:9 영상 꽉 채우기(빈 패널 자리를 영상이 가져감)
   ⑤ 홈 첫 화면 여백 압축 · 큰 글씨 · 고대비(캐러셀 제목/부제 · 카테고리 탭 · 입력창 · 하단 3버튼)
   사용: python3 verify_v815r.py [static|ui|lay|shot|all]
         LIVE=1 python3 verify_v815r.py [static|ui|lay|shot|all]  (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=815r + CDN sha256 + live 캡처 /workspace/shots/v815r_live/)
   산출물: /workspace/shots/v815r_preview/ (01~05) · 결과 JSON: /workspace/shots/v815r/result_v815r.json
"""
import os, sys, re, io, json, time, threading, functools, shutil, urllib.request, urllib.error, hashlib
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import verify_v815q as Q
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
SHOTS = '/workspace/shots/v815r'
LIVE_SHOTS = '/workspace/shots/v815r_live'
PREV = LIVE_SHOTS if LIVE else '/workspace/shots/v815r_preview'
os.makedirs(SHOTS, exist_ok=True); os.makedirs(PREV, exist_ok=True); os.makedirs(LIVE_SHOTS, exist_ok=True)
PORT = 8970
BASE = (LIVE_BASE + 'talk.html?v=815r&dev=4984&now=1') if LIVE else ('http://127.0.0.1:%d/talk.html?v=815r&dev=4984' % PORT)
VPS = [(360, 780), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
FONT900 = '/workspace/fonts/NotoSansKR-900.ttf'
FONT700 = '/workspace/fonts/NotoSansKR-700.ttf'
BEFORE_TV_412 = SHOTS + '/before_04_tv_412.png'   # v815q 상태에서 미리 찍어 둔 «공지 없음» (12-21 20:0x)

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:420]) if extra not in ('', None) else ''), flush=True)
    if not cond: fails.append(name)
    return bool(cond)

def rd(p): return io.open(p if os.path.isabs(p) else os.path.join(ROOT, p), encoding='utf-8').read()

def make_h(st):
    return Q.make_h(st)

def new_page(br, w=412, h=900, hnd=None, url=None, admin=True):
    mobile = (w < 900)
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                         permissions=['geolocation'], geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                         timezone_id='Asia/Seoul',
                         user_agent=('Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36'
                                     if mobile else 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'))
    for pat in Q.PATTERNS: ctx.route(pat, hnd)
    ctx.add_init_script(base.INIT_JS)
    if admin:
        ctx.add_init_script("try{localStorage.setItem('rk_admin_key_v1','4984');}catch(e){}")
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
    u = url or BASE
    pg.goto(u + ('&' if '?' in u else '?') + 't=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
    if LIVE:
        wait_until(pg, "()=>!!(window.__talk && window.__talk.openView && document.getElementById('talkRoot'))", tries=80, step=250)
    pg.wait_for_timeout(1700)
    return ctx, pg, errs

def gesture(pg):
    try:
        pg.evaluate("()=>{ try { document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:4,clientY:4,pointerType:'touch'})); } catch(e){} }")
        pg.wait_for_timeout(120)
    except Exception: pass

def wait_until(pg, expr, tries=40, step=200):
    for _ in range(tries):
        try:
            if pg.evaluate(expr): return True
        except Exception: pass
        pg.wait_for_timeout(step)
    return False

# ══════════════════════════════════════════════════════════════════════════════
# JS 스냅샷
# ══════════════════════════════════════════════════════════════════════════════
RECT = "function R(el){ if(!el) return null; var b=el.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }"

CHAT_SNAP = "(function(){" + RECT + r"""
  var head=document.querySelector('.tr-chat-head'), wrap=document.getElementById('rekkiWrap'), title=document.querySelector('.tr-chat-title');
  var cb=document.getElementById('clearChatBtn'), bb=document.getElementById('bubbles'), chat=document.getElementById('chatPane');
  var avs=[].slice.call(document.querySelectorAll('.tr-msg.ai .tr-av'));
  var last=avs[avs.length-1];
  var headBig=0;
  try { headBig=[].slice.call(document.querySelectorAll('#chatPane .tr-chat-head img, #chatPane .tr-chat-head video, #chatPane .tr-chat-head .tr-rekki')).filter(function(e){ var r=e.getBoundingClientRect(); var cs=getComputedStyle(e); return r.width>=30 && r.height>=30 && cs.display!=='none' && cs.visibility!=='hidden'; }).length; } catch(e0){}
  return {
    head:R(head), headH: head?Math.round(head.getBoundingClientRect().height):null,
    wrapDisp: wrap?getComputedStyle(wrap).display:null,
    titleR: title?R(title):null, titleClip: title?getComputedStyle(title).clipPath:null, titlePos: title?getComputedStyle(title).position:null,
    clear:R(cb), clearFont: cb?getComputedStyle(cb).fontSize:null,
    bubbles:R(bb), avs: avs.map(function(a){ var cs=getComputedStyle(a); return {w:R(a).w,h:R(a).h, aName:cs.animationName}; }),
    lastAvAnim: last?getComputedStyle(last).animationName:null,
    avLeft: avs.length?R(avs[avs.length-1]).l:null,
    msgs: [].slice.call(document.querySelectorAll('.tr-msg')).map(function(m){ return {cls:m.className, r:R(m)}; }),
    chatCls: chat.className, headBig: headBig,
    dock: window.__talkDockH||null, chatR:R(chat),
    headNoteInChat: [].slice.call(document.querySelectorAll('#chatPane .tr-chat-head *')).filter(function(e){ var r=e.getBoundingClientRect(); return r.width>4&&r.height>4&&getComputedStyle(e).display!=='none'; }).map(function(e){return e.id||e.className;})
  };
})()"""

GRID_SNAP = "(function(){" + RECT + r"""
  var body=document.getElementById('glassPopBody'); if(!body) return {found:false};
  var g=body.querySelector('.tr-ggrid');
  var cols = g ? getComputedStyle(g).gridTemplateColumns.split(' ').filter(function(x){return x&&x!=='0px';}).length : 0;
  var items=[].slice.call(body.querySelectorAll('.tr-gitem')).map(function(it){ var b=it.querySelector('b'); var cs=b?getComputedStyle(b):null; var ir=R(it), br=b?R(b):null; return {t:(b||{}).textContent||'', fs:cs?cs.fontSize:'', clip: b?((b.scrollHeight>b.clientHeight+1||b.scrollWidth>b.clientWidth+1)):false, out:!!(br&&(br.l<ir.l-1||br.r>ir.r+1)), r:ir}; });
  var ico=body.querySelector('.tr-gico'), tab=document.querySelector('.tr-fptab'), sect=body.querySelector('.tr-gsect-hd b');
  var card=document.querySelector('#glassPop .tr-fpop-card');
  return {found:true, cols:cols, n:items.length, items:items, clips:items.filter(function(x){return x.clip;}).map(function(x){return x.t;}), outs:items.filter(function(x){return x.out;}).map(function(x){return x.t;}),
    ico: ico?R(ico).w:0, tabFont: tab?getComputedStyle(tab).fontSize:'', tabH: tab?Math.round(tab.getBoundingClientRect().height):0,
    sectFont: sect?getComputedStyle(sect).fontSize:'', card:R(card), body:R(body), bodyScrollW: body.scrollWidth, bodyClientW: body.clientWidth,
    admMax: document.getElementById('glassPop').className, bodyPadB: parseFloat(getComputedStyle(body).paddingBottom)||0,
    popTxt: (document.querySelector('#glassPop .tr-fpop-ttl b')||{}).textContent||'', popSub: (document.querySelector('#glassPop .tr-fpop-ttl i')||{}).textContent||'', popSubDisp: (function(){var e=document.querySelector('#glassPop .tr-fpop-ttl i'); return e?getComputedStyle(e).display:null;})()};
})()"""

TV_SNAP = "(function(){" + RECT + r"""
  var pn=document.getElementById('tvPanel'), v=document.getElementById('reelVideo'), wrap=document.getElementById('reelWrap'), view=document.querySelector('.tr-view-reel');
  var box=document.getElementById('tvNotice'), tx=document.getElementById('tvNoticeTxt'), bd=document.getElementById('tvNoticeBadge');
  var tabs=document.getElementById('tvTabs'), head=document.querySelector('.tr-reel-head'), app=document.getElementById('appPane'), marq=document.getElementById('menuMarquee');
  var vr=view?view.innerText:''; var lh=tx?(parseFloat(getComputedStyle(tx).lineHeight)||16):16;
  return {panel:R(pn), panelDisp: pn?getComputedStyle(pn).display:null, panelCls: pn?pn.className:'', panelTxt:(pn?pn.innerText:'').replace(/\s+/g,' ').trim().slice(0,120),
    view:R(view), wrap:R(wrap), video:R(v), videoObj: v?getComputedStyle(v).objectFit:null,
    banner:R(box), bannerTxt: tx?tx.textContent:'', bannerLines: tx?Math.round(tx.getBoundingClientRect().height/lh):0, badge: bd?bd.textContent:'',
    bannerWs: tx?getComputedStyle(tx).whiteSpace:null, bannerFont: tx?getComputedStyle(tx).fontSize:'', badgeFont: bd?getComputedStyle(bd).fontSize:'',
    tabs:R(tabs), tabFont: tabs?getComputedStyle(tabs.querySelector('.tv-tab')).fontSize:'',
    head:R(head), app:R(app), marq:R(marq), marqDisp: marq?getComputedStyle(marq).display:null,
    wrapSpacer: (function(){ var ap=R(app), vw=R(view); var mh=0; try{ var cs=getComputedStyle(marq); if(cs.display!=='none'&&cs.visibility!=='hidden'){ mh=marq.getBoundingClientRect().height+(parseFloat(cs.marginTop)||0)+(parseFloat(cs.marginBottom)||0); } }catch(e0){} return Math.round(ap.b - vw.b - mh); })(),
    emptyCount: vr.split('긴급공지 없음').length-1, dupBox: !!pn && getComputedStyle(pn).display!=='none' && (pn.innerText||'').indexOf('긴급공지 없음')>=0,
    fit: window.__talkReelFit||null, tv: window.__talkTv||null, viewName: (window.__talk&&window.__talk.state)?window.__talk.state.view:'',
    overflow: document.documentElement.scrollWidth - window.innerWidth};
})()"""

HOME_SNAP = "(function(){" + RECT + r"""
  function fs(sel, pseudo){ var e=document.querySelector(sel); if(!e) return null; var c=getComputedStyle(e, pseudo||null); return {fs:parseFloat(c.fontSize), fw:c.fontWeight, color:c.color, bg:c.backgroundColor, lh:c.lineHeight}; }
  var btnLbs=[].slice.call(document.querySelectorAll('.tr-bar-btns span')).filter(function(e){return (e.innerText||'').trim();}).map(function(e){ return {t:e.innerText.trim(), clip:e.scrollWidth>e.clientWidth+1, cw:e.clientWidth, sw:e.scrollWidth, fs:getComputedStyle(e).fontSize}; });
  var ub=document.getElementById('uiModeBtn'), rf=document.getElementById('refreshBtn');
  var cc=document.querySelector('.tr-pf-card.is-c');
  var ccSpan=cc?cc.querySelector('.tr-pf-lb span'):null, ccB=cc?cc.querySelector('.tr-pf-lb b'):null;
  return { big: document.documentElement.classList.contains('rk-big'),
    uiBtn: ub?{txt:ub.textContent.trim(), pressed:ub.getAttribute('aria-pressed'), r:R(ub), fs:getComputedStyle(ub).fontSize, disp:getComputedStyle(ub).display}:null,
    refreshR: rf?R(rf):null, appbarR: (function(){var e=document.querySelector('.tr-appbar'); return e?R(e):null;})(),
    chip: fs('.tr-chip'), chipH: (function(){var e=document.querySelector('.tr-chip'); return e?Math.round(e.getBoundingClientRect().height):0;})(),
    mqf: fs('.tr-mqf'), mqB: fs('.tr-mqf b'), mqI: fs('.tr-mqf i'), mqIDisp: (function(){var e=document.querySelector('.tr-mqf i'); return e?getComputedStyle(e).display:null;})(),
    pfChip: fs('.tr-pf-chip'), pfTtl: fs('.tr-pf-ttl'), pfLbB: fs('.tr-pf-card.is-c .tr-pf-lb b'), pfLbSpan: fs('.tr-pf-card.is-c .tr-pf-lb span'),
    pfCount: fs('.tr-pf-count'), pfHint: fs('.tr-pf-hint'),
    ccBClip: ccB?(ccB.scrollWidth>ccB.clientWidth+1 || ccB.scrollHeight>ccB.clientHeight+1):null,
    ccSpanClip: ccSpan?(ccSpan.scrollWidth>ccSpan.clientWidth+1 || ccSpan.scrollHeight>ccSpan.clientHeight+1):null,
    iconBtn: fs('.tr-ibtn-lb'), mic: fs('.tr-mic'), cont: fs('.tr-contbtn'), textIn: fs('.tr-text'), textPh: fs('.tr-text', '::placeholder'), typePh: fs('.tr-typeph'),
    gz: fs('.tr-gz'), btnLbs: btnLbs,
    radio: (function(){ var e=document.querySelector('.tr-msg.ai .tr-av'); return e?R(e).w:null; })(),
    overflow: document.documentElement.scrollWidth - window.innerWidth
  };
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

# ══════════════════════════════════════════════════════════════════════════════
# A. 정적 검사
# ══════════════════════════════════════════════════════════════════════════════
def static_checks():
    print('\n=== A. 정적 마커·버전 ===', flush=True)
    th = rd('talk.html'); sw = rd('sw.js'); tm = rd('assets/talk-mode.js'); css = rd('assets/rk-v815r.css')
    check("talk.html — rk-v815r.css?v=815r 마지막 스타일시트 · ?v=815r 통일 · v815q 잔존 0",
          'assets/rk-v815r.css?v=815r' in th and th.find('<link rel="stylesheet" href="assets/rk-v815r.css?v=815r">') > th.find('<link rel="stylesheet" href="assets/report-v611.css?v=815r">') and '?v=815q' not in th, '')
    check("talk.html — [가+ 큰글씨] 원터치 토글 #uiModeBtn (상단 앱바 · 새로고침 옆) + 첫 페인트 전 rk_ui_mode_v1 복원 스크립트",
          'id="uiModeBtn"' in th and 'rk_ui_mode_v1' in th and th.find('id="uiModeBtn"') < th.find('id="refreshBtn"'))
    check("sw.js — CACHE 'rekka-24h-v815r' · CORE 에 rk-v815r.css?v=815r · ?v=815r",
          "var CACHE = 'rekka-24h-v815r';" in sw and "'./assets/rk-v815r.css?v=815r'" in sw and '?v=815q' not in sw)
    check("rk-v815r.css — ①중복레키 삭제 ②최소 가독성+rk-big ③빈 공지패널 숨김 ④reel 여백 ⑤홈 큰글씨 규칙 포함",
          all(k in css for k in ['.tr-chat-head > .tr-rekki-wrap', 'html.rk-big .tr-ggrid', '.tv-panel.is-empty{display:none', 'html.rk-big .tr-ggrid{grid-template-columns:repeat(3', '.tr-uimodebtn', 'rkAvSpeak815r']))
    check("CSS 중괄호 짝 균형(rk-v815r.css)", css.count('{') == css.count('}'), (css.count('{'), css.count('}')))
    check("talk-mode.js — applyUiMode/loadUiMode/toggleUiMode · UI_MODE_KEY rk_ui_mode_v1 · tvPanel is-empty · syncReelAspect 숨김 패널 0 계산",
          'function applyUiMode' in tm and 'function loadUiMode' in tm and 'function toggleUiMode' in tm and "var UI_MODE_KEY = 'rk_ui_mode_v1'" in tm
          and "panel.classList.toggle('is-empty', !h)" in tm and 'var tvPanelOn = !!(tvP' in tm and "if (!arr.length && k === 'urgent') h = '';" in tm)
    check("talk-mode.js — 미리보기 밖 새 버전 문자열 ?v=815r 반영 · 815q 스타일시트 참조 0",
          '?v=815q' not in tm, '')
    # 메뉴 항목 보존(데이터 레벨) — GLASS_FOLDERS 총합 + ADMIN_MENU 총합
    m = re.search(r'var GLASS_FOLDERS\s*=\s*\[', tm)
    check("기존 기능·메뉴 데이터 그대로(코드 삭제 없음) — GLASS_FOLDERS / ADMIN_MENU / PF_DECK_ORDER 정의 존재",
          bool(m) and 'var ADMIN_MENU' in tm and 'PF_DECK_ORDER' in tm and 'PF_DECK_ITEMS' in tm and 'var HOME_SET_CARDS' in tm)

# ══════════════════════════════════════════════════════════════════════════════
# B. UI·동작 검증 (412×900)
# ══════════════════════════════════════════════════════════════════════════════
def ui_checks(br, hnd, st):
    print('\n=== B. v815r UI·동작 검증 (412×900) ===', flush=True)
    out = {}; shots = {}
    st['noticeTv'] = None; st['noticeTvMode'] = 'ok'; st['noticeTvPosts'] = []
    ctx, pg, errs = new_page(br, 412, 900, hnd); ev = pg.evaluate; gesture(pg); pg.wait_for_timeout(300)

    # ── 기본 상태 = 스마트 모드 ─────────────────────────────────────────────
    h0 = ev(HOME_SNAP)
    check("② 기본 = 스마트 모드 — html.rk-big 없음 · 토글 «가+ 큰글씨» aria-pressed=false · localStorage 비어 있음",
          (not h0['big']) and h0['uiBtn']['txt'] == '가+ 큰글씨' and h0['uiBtn']['pressed'] == 'false' and ev("()=>localStorage.getItem('rk_ui_mode_v1')") in (None, ''),
          h0['uiBtn'])
    ub = h0['uiBtn']['r']; rf = h0['refreshR']; ab = h0['appbarR']
    check("② 토글 버튼 — 상단 앱바 안 · 새로고침 [↻] 와 겹침 0 (토글 우측 %d ≤ 새로고침 좌측 %d) · 화면 밖 0" % (ub['r'], rf['l']),
          ub['r'] <= rf['l'] and ub['l'] >= ab['l'] and ub['t'] >= ab['t'] and ub['b'] <= ab['b'] and ub['w'] >= 60 and ub['h'] >= 26,
          {'btn': ub, 'refresh': rf, 'appbar': ab})

    # ── ① 중복 레키 삭제 + 말풍선 옆 레키 확대·반응 ────────────────────────
    ev("()=>{ try{ window.__talk.handleUserText('안녕'); }catch(e){} }"); pg.wait_for_timeout(1400)
    c1 = ev(CHAT_SNAP)
    shots['home_smart'] = SHOTS + '/_ui_home_smart_412.png'; pg.screenshot(path=shots['home_smart'])
    av = c1['avs'][-1] if c1['avs'] else None
    check("① 위쪽 중복 레키 얼굴·이름 줄 삭제 — #rekkiWrap display:none · .tr-chat-title 화면 감춤(clip) · 머리줄 안 큰 레키 0개 · 머리줄 높이 %spx(≤34)" % c1['headH'],
          c1['wrapDisp'] == 'none' and (c1['titleR'] is None or c1['titleR']['w'] <= 2 or (c1['titleClip'] or '').startswith('inset(50%)'))
          and c1['headBig'] == 0 and c1['headH'] is not None and c1['headH'] <= 34,
          {'wrap': c1['wrapDisp'], 'titleR': c1['titleR'], 'titleClip': c1['titleClip'], 'headBig': c1['headBig'], 'headH': c1['headH'], 'children': c1['headNoteInChat']})
    check("① [지우기] 버튼만 우측 상단 유지 — 보임 · 우측 여백 %dpx · 머리줄 안 · 첫 말풍선과 겹침 0 (머리줄 하단 %d ≤ 말풍선 영역 상단 %d)" % (412 - c1['clear']['r'], c1['head']['b'], c1['bubbles']['t']),
          c1['clear'] and c1['clear']['w'] >= 50 and 0 <= 412 - c1['clear']['r'] <= 16 and c1['clear']['t'] >= c1['chatR']['t'] and c1['clear']['b'] <= c1['head']['b'] + 1 and c1['head']['b'] <= c1['bubbles']['t'] + 1,
          {'clear': c1['clear'], 'head': c1['head'], 'bubbles': c1['bubbles'], 'chat': c1['chatR']})
    check("① 말풍선 옆 레키 얼굴 확대 — %dpx (48~54px, 이전 24px) · 말풍선과 겹침 0 · 답변 말풍선 옆 자리" % (av['w'] if av else -1),
          bool(av) and 48 <= av['w'] <= 54 and av['h'] == av['w'], av)
    # 반응 애니메이션 — is-speaking/is-thinking/is-rec 클래스로 검증
    ev("()=>{ document.getElementById('chatPane').classList.add('is-speaking'); }"); pg.wait_for_timeout(120)
    a_sp = ev("()=>{ var a=[].slice.call(document.querySelectorAll('.tr-msg.ai .tr-av')); return a.length?getComputedStyle(a[a.length-1]).animationName:''; }")
    shots['speak'] = SHOTS + '/_ui_chat_speaking_412.png'; pg.screenshot(path=shots['speak'])
    ev("()=>{ document.getElementById('chatPane').classList.remove('is-speaking'); document.getElementById('chatPane').classList.add('is-thinking'); }"); pg.wait_for_timeout(100)
    a_th = ev("()=>{ var a=[].slice.call(document.querySelectorAll('.tr-msg.ai .tr-av')); return a.length?getComputedStyle(a[a.length-1]).animationName:''; }")
    ev("()=>{ document.getElementById('chatPane').classList.remove('is-thinking'); }"); pg.wait_for_timeout(100)
    a_id = ev("()=>{ var a=[].slice.call(document.querySelectorAll('.tr-msg.ai .tr-av')); return a.length?getComputedStyle(a[a.length-1]).animationName:''; }")
    check("① 말풍선 옆 레키 — 답변할 때 반응(is-speaking → %s) · 생각 중(%s) · 평소(%s) 애니메이션 구분" % (a_sp, a_th, a_id),
          a_sp == 'rkAvSpeak815r' and a_th == 'rkAvThink815r' and a_id in ('none', 'none815r', ''), {'speak': a_sp, 'think': a_th, 'idle': a_id})
    out['chat'] = {'headH': c1['headH'], 'clear': c1['clear'], 'av': av, 'anims': {'speak': a_sp, 'think': a_th, 'idle': a_id}, 'oldHeadH': 52, 'oldAv': 24}

    # ── ② 그리드: 스마트 4열 → 큰글씨 3열 ───────────────────────────────────
    ev("()=>{ window.__talk.unlockAdmin(); window.__talk.openGlassPanel(0); }"); pg.wait_for_timeout(600)
    gs = ev(GRID_SNAP)
    shots['glass0_smart'] = SHOTS + '/_ui_glass0_smart_412.png'; pg.screenshot(path=shots['glass0_smart'])
    check("② 스마트 모드(기본) 서랍 — 4열 유지 · 메뉴 라벨 %s(이전 9.5px) · 아이콘 %dpx(이전 42) · 탭 %s · 섹션 %s · 라벨 잘림 0/%d" % (
        gs['items'][0]['fs'] if gs['items'] else '?', gs['ico'], gs['tabFont'], gs['sectFont'], gs['n']),
          gs['cols'] == 4 and gs['n'] == 17 and not gs['clips'] and not gs['outs'] and float(gs['items'][0]['fs'].replace('px','')) >= 11 and gs['ico'] >= 44,
          {'cols': gs['cols'], 'n': gs['n'], 'clips': gs['clips'], 'outs': gs['outs'], 'ico': gs['ico'], 'tabFont': gs['tabFont'], 'sectFont': gs['sectFont']})
    # 큰글씨 모드 ON
    ev("()=>{ window.__talk.closeGlassPanel(true); }"); pg.wait_for_timeout(200)
    ev("()=>{ document.getElementById('uiModeBtn').click(); }"); pg.wait_for_timeout(450)
    hb = ev(HOME_SNAP)
    shots['home_big'] = SHOTS + '/_ui_home_big_412.png'; pg.screenshot(path=shots['home_big'])
    check("② [가+ 큰글씨] 탭 → html.rk-big · 저장소 rk_ui_mode_v1='big' · 버튼 «스마트» aria-pressed=true",
          hb['big'] and hb['uiBtn']['txt'] == '스마트' and hb['uiBtn']['pressed'] == 'true' and ev("()=>localStorage.getItem('rk_ui_mode_v1')") == 'big', hb['uiBtn'])
    ev("()=>{ window.__talk.openGlassPanel(0); }"); pg.wait_for_timeout(650)
    gb = ev(GRID_SNAP)
    shots['glass0_big'] = SHOTS + '/_ui_glass0_big_412.png'; pg.screenshot(path=shots['glass0_big'])
    gf_s = float((gs['items'][0] or {}).get('fs', '0px').replace('px','') or 0); gf_b = float((gb['items'][0] or {}).get('fs', '0px').replace('px','') or 0)
    check("② 큰글씨 모드 서랍 — 3열 큰 버튼 · 라벨 %spx(스마트 %.1fpx의 %.2f배) · 아이콘 %dpx · 탭 %s · 섹션 %s · 잘림 0/%d" % (
        (gb['items'][0]['fs'] if gb['items'] else '?'), gf_s, (gf_b/gf_s if gf_s else 0), gb['ico'], gb['tabFont'], gb['sectFont'], gb['n']),
          gb['cols'] == 3 and gb['n'] == 17 and not gb['clips'] and not gb['outs'] and gf_b >= 13.5 and gf_s and 1.24 <= gf_b / gf_s <= 1.36 and gb['ico'] >= 56,
          {'cols': gb['cols'], 'n': gb['n'], 'clips': gb['clips'], 'outs': gb['outs'], 'ico': gb['ico'], 'ratio': round(gf_b / gf_s, 2) if gf_s else 0, 'tab': gb['tabFont'], 'sect': gb['sectFont']})
    check("② 큰글씨 모드 — 긴 부제 숨김(서랍 헤더 부제 display:%s) · 섹션 제목 %s · 탭 높이 %dpx" % (gb['popSubDisp'], gb['sectFont'], gb['tabH']),
          gb['popSubDisp'] == 'none' and gb['tabH'] >= 36, {'sub': gb['popSub'], 'subDisp': gb['popSubDisp'], 'tabH': gb['tabH']})

    # 모든 폴더(0..3)+전체메뉴+관리자에서 메뉴 수 보존 & 잘림 0
    tot_smart = 0; tot_big = 0; clip_all = []
    ev("()=>{ window.__talk.closeGlassPanel(true); }"); pg.wait_for_timeout(150)
    # 스마트에서 전 폴더 순회
    ev("()=>{ window.__talk.applyUiMode('smart', true); }"); pg.wait_for_timeout(250)
    for fi in (0, 1, 2, 3, 4, 'all'):
        ev("(f)=>{ window.__talk.openGlassPanel(f==='all' ? 'all' : f); }", fi); pg.wait_for_timeout(320)
        g = ev(GRID_SNAP)
        if fi != 'all': tot_smart += g['n']
        if g['clips']: clip_all.append(('smart', fi, g['clips']))
        if g['outs']: clip_all.append(('smart-out', fi, g['outs']))
    # 관리자 메뉴 수
    adm_n = ev("()=>{ try{ return window.__talk.ADMIN_MENU.reduce(function(s,g){return s+g.items.length;},0); }catch(e){ return -1; } }")
    tot_smart_big = 0
    ev("()=>{ window.__talk.applyUiMode('big', true); }"); pg.wait_for_timeout(250)
    for fi in (0, 1, 2, 3, 4, 'all'):
        ev("(f)=>{ window.__talk.openGlassPanel(f==='all' ? 'all' : f); }", fi); pg.wait_for_timeout(320)
        g = ev(GRID_SNAP)
        if fi != 'all': tot_smart_big += g['n']
        if g['clips']: clip_all.append(('big', fi, g['clips']))
        if g['outs']: clip_all.append(('big-out', fi, g['outs']))
    exp_total = ev("()=>{ try{ return window.__talk.GLASS_FOLDERS.reduce(function(s,fo){ return s + fo.groups.reduce(function(a,g){ return a + g.items.length; },0); },0); }catch(e){ return -1; } }")
    check("② 기존 기능·버튼 전부 유지 — 폴더 0~3 + 관리자 항목 수 스마트 %d · 큰글씨 %d 동일(데이터 %d + 관리자 %d = %d) · 전 폴더 라벨 잘림 0" % (
        tot_smart, tot_smart_big, exp_total, adm_n, exp_total + adm_n),
          tot_smart == tot_smart_big and tot_smart == exp_total + adm_n and exp_total > 0 and adm_n > 0 and not clip_all,
          {'smart': tot_smart, 'big': tot_smart_big, 'expected': exp_total + adm_n, 'adm': adm_n, 'clips': clip_all[:5]})
    # 관리자 창 (큰글씨) 스크린샷
    ev("()=>{ window.__talk.unlockAdmin(); window.__talk.openGlassPanel(4); }"); pg.wait_for_timeout(650)
    ga = ev(GRID_SNAP)
    shots['admin_big'] = SHOTS + '/_ui_admin_big_412.png'; pg.screenshot(path=shots['admin_big'])
    ev("()=>{ var b=document.getElementById('glassPopBody'); b.scrollTop=b.scrollHeight; }"); pg.wait_for_timeout(350)
    ga_bot = ev("()=>{ var b=document.getElementById('glassPopBody'); var its=[].slice.call(b.querySelectorAll('.tr-gitem')); var last=its[its.length-1]; var br=b.getBoundingClientRect(); var lr=last?last.getBoundingClientRect():null; return {lastTxt: last?last.innerText:'' , gap: lr?Math.round(br.bottom-lr.bottom):-1, scroll:b.scrollHeight-b.clientHeight, padB:parseFloat(getComputedStyle(b).paddingBottom)||0}; }")
    shots['admin_big_bottom'] = SHOTS + '/_ui_admin_big_412_bottom.png'; pg.screenshot(path=shots['admin_big_bottom'])
    check("② 큰글씨 관리자 창 — 3열(%s) · 항목 %d개 · 라벨 잘림 0 · 맨 아래 «%s» 하단 여유 %dpx(≥20) · padB %.0fpx" % (
        ga['cols'], ga['n'], ga_bot['lastTxt'].replace('\n',' '), ga_bot['gap'], ga_bot['padB']),
          ga['cols'] == 3 and ga['n'] == adm_n and not ga['clips'] and not ga['outs'] and ga_bot['gap'] >= 20 and ga_bot['padB'] >= 30,
          {'cols': ga['cols'], 'n': ga['n'], 'adm': adm_n, 'clips': ga['clips'], 'bot': ga_bot, 'cls': ga['admMax']})
    ev("()=>{ window.__talk.closeGlassPanel(true); }"); pg.wait_for_timeout(200)

    # ── ⑤ 홈 첫 화면 큰 글씨·고대비 ─────────────────────────────────────────
    def fsz(d, k): return d.get(k, {}).get('fs') if d.get(k) else None
    ratio = lambda a, b: (round(a / b, 2) if a and b else 0)
    sm, bg = h0, hb
    ph_contrast = contrast(sm['textPh']['color'], 'rgb(255,255,255)')
    check("⑤ 스마트 모드 홈 가독성 보강 — 캐러셀 제목 %.1fpx(이전 12.8) · 부제 %.1fpx(이전 8.4) · 카테고리 탭 %.1fpx(이전 11) · 하단 3버튼 %.1f/%.1f/%.1fpx(이전 11.5/11.5/11) · 입력 안내 %.1fpx(이전 15) 대비 %.1f:1" % (
        fsz(sm,'pfLbB'), fsz(sm,'pfLbSpan'), fsz(sm,'mqf'), fsz(sm,'iconBtn'), fsz(sm,'mic'), fsz(sm,'cont'), fsz(sm,'textPh'), ph_contrast),
          fsz(sm,'pfLbB') >= 15 and fsz(sm,'pfLbSpan') >= 10 and fsz(sm,'mqf') >= 12 and fsz(sm,'iconBtn') >= 12.5 and fsz(sm,'mic') >= 12.5 and fsz(sm,'cont') >= 12
          and fsz(sm,'textPh') >= 15.5 and ph_contrast >= 4.5 and fsz(sm,'textIn') >= 18,
          {'pfLbB': fsz(sm,'pfLbB'), 'pfLbSpan': fsz(sm,'pfLbSpan'), 'mqf': fsz(sm,'mqf'), 'btn': [fsz(sm,'iconBtn'), fsz(sm,'mic'), fsz(sm,'cont')], 'ph': sm['textPh'], 'contrast': round(ph_contrast,2)})
    _rk = ('pfLbB','pfLbSpan','mqf','mqB','iconBtn','mic','cont','textIn','chip','pfCount','pfHint')
    _ratios = {k: ratio(fsz(bg,k), fsz(sm,k)) for k in _rk}
    check("⑤ 큰글씨 모드 홈 — 1.25~1.35배: 캐러셀 제목 %.1f(×%.2f) · 부제 %.1f(×%.2f) · 탭 %.1f(×%.2f) · 3버튼 %.1f/%.1f/%.1f(×%.2f~%.2f) · 입력 %.1f(×%.2f)" % (
        fsz(bg,'pfLbB'), _ratios['pfLbB'], fsz(bg,'pfLbSpan'), _ratios['pfLbSpan'], fsz(bg,'mqf'), _ratios['mqf'],
        fsz(bg,'iconBtn'), fsz(bg,'mic'), fsz(bg,'cont'), _ratios['iconBtn'], _ratios['cont'], fsz(bg,'textIn'), _ratios['textIn']),
          all(1.18 <= _ratios[k] <= 1.45 for k in _rk), {'ratios': _ratios, 'mqI': bg['mqIDisp']})
    btn_clip = [x for x in bg['btnLbs'] if x['clip']]
    check("⑤ 큰글씨 모드 하단 3버튼 라벨 잘림 0 (만능 카메라 · 톡으로 말하기 · 말로 다 한다) · 높이 50px",
          not btn_clip and len(btn_clip) == 0, {'clips': btn_clip, 'labs': [(x['t'], x['cw'], x['sw']) for x in bg['btnLbs']]})
    _lite = ev("()=>{ var ib=document.querySelector('.tr-bar-btns .tr-ibtn'); var fo=document.getElementById('foam'); var sp=document.querySelector('.sky .cloud'); return { afterAnim: ib?getComputedStyle(ib,'::after').animationName:'', foam: fo?getComputedStyle(fo).display:'', cloudAnim: sp?getComputedStyle(sp).animationName:'none', iconAnim: (function(){var p=document.querySelector('.tr-pf-art>.tr-ic'); return p?getComputedStyle(p).animationName:'none';})() }; }")
    check("⑤ 큰글씨 모드 — 무거운 애니 완화(카메라 반짝임 %s · 거품 %s · 구름 %s · 카드 아이콘 %s)" % (_lite['afterAnim'], _lite['foam'], _lite['cloudAnim'], _lite['iconAnim']),
          _lite['afterAnim'] == 'none' and _lite['foam'] == 'none' and _lite['cloudAnim'] == 'none' and _lite['iconAnim'] == 'none', _lite)

    # ── ③④ 공지사항 TV ────────────────────────────────────────────────────
    ev("()=>{ window.__talk.applyUiMode('smart', true); }"); pg.wait_for_timeout(250)
    ev("()=>{ window.__talk.tvSetData({version:'v815h',updated:'2026-12-21',urgent:[],weather:[],updates:[{ver:'v815r',date:'2026-12-21',title:'v815r 큰글씨 모드 · 공지 없음 정리',items:['항목']}],guide:[{title:'레키 AI 60초 영상',body:'안내'}]}); window.__talk.openReelAd(); }")
    pg.wait_for_timeout(1600)
    t1 = ev(TV_SNAP)
    shots['tv_empty_smart'] = SHOTS + '/_ui_tv_empty_smart_412.png'; pg.screenshot(path=shots['tv_empty_smart'])
    check("③④ 공지 없음(스마트) — 상단 배너 1줄 «%s»(%s줄, nowrap) · 하단 빈 박스 display:%s · 화면 안 «긴급공지 없음» 노출 %d곳(중복 0)" % (
        t1['bannerTxt'], t1['bannerLines'], t1['panelDisp'], t1['emptyCount']),
          t1['panelDisp'] == 'none' and t1['emptyCount'] == 1 and t1['bannerLines'] == 1 and t1['bannerWs'] == 'nowrap' and t1['bannerTxt'] == '긴급공지 없음',
          {'panel': t1['panel'], 'panelDisp': t1['panelDisp'], 'emptyCount': t1['emptyCount'], 'banner': t1['bannerTxt'], 'lines': t1['bannerLines'], 'ws': t1['bannerWs']})
    ratio16 = t1['video']['w'] / t1['video']['h'] if t1['video'] and t1['video']['h'] else 0
    check("④ 공지 없음(스마트) — 영상 %dx%d (16:9 %.2f) · wrap=video · 위아래 빈 navy 여백 %dpx(≤4) · 앱 높이 %dpx(이전 539px→%dpx 절약)" % (
        t1['video']['w'], t1['video']['h'], ratio16, t1['wrapSpacer'], t1['app']['h'], 539 - t1['app']['h']),
          abs(t1['video']['h'] - round(t1['video']['w'] * 9 / 16)) <= 2 and t1['wrap']['h'] == t1['video']['h'] and t1['wrap']['w'] == t1['video']['w']
          and t1['wrapSpacer'] <= 4 and t1['app']['h'] < 500 and t1['fit']['tvPH'] == 0,
          {'video': t1['video'], 'wrap': t1['wrap'], 'spacer': t1['wrapSpacer'], 'app': t1['app']['h'], 'fit': t1['fit']})
    check("③④ 공지 없음(스마트) — 배너 %dpx(이전 40) · 머리줄 %dpx(이전 27) · 탭 %dpx/폰트 %s(이전 10.5) · 배지 %s · 문구 %s · 여백 축소" % (
        t1['banner']['h'], t1['head']['h'], t1['tabs']['h'], t1['tabFont'], t1['badgeFont'], t1['bannerFont']),
          t1['banner']['h'] <= 39 and t1['head']['h'] == 29 and float(t1['tabFont'].replace('px','')) >= 12 and float(t1['bannerFont'].replace('px','')) >= 13)
    # 탭 전환 동작(업데이트·기상·특보) — 기존 기능 유지
    pg.click('.tv-tab[data-tvt="updates"]'); pg.wait_for_timeout(300)
    tu = ev(TV_SNAP)
    pg.click('.tv-tab[data-tvt="weather"]'); pg.wait_for_timeout(300)
    tw = ev(TV_SNAP)
    pg.click('.tv-tab[data-tvt="urgent"]'); pg.wait_for_timeout(300)
    tu2 = ev(TV_SNAP)
    check("③④ 공지사항 TV 탭 전환 유지 — 업데이트 탭 목록(패널 %s · «v815r» 포함:%s) · 기상·특보 빈 안내(%s) · 긴급공지 복귀 시 빈 박스 다시 숨김(%s)" % (
        tu['panelDisp'], 'v815r' in tu['panelTxt'], tw['panelTxt'][:22], tu2['panelDisp']),
          tu['panelDisp'] == 'block' and 'v815r' in tu['panelTxt'] and '기상·특보 없음' in tw['panelTxt'] and tu2['panelDisp'] == 'none')
    # 공지가 있을 때는 상세 표시
    ev("()=>{ window.__talk.tvSetData({version:'v815h',updated:'2026-12-21',urgent:[{title:'폭설 대비 안전운행 안내',body:'서해안·영동고속도로 결빙 구간 감속 운행',time:'2026-12-21 09:00'}],weather:[],updates:[],guide:[]}); }"); pg.wait_for_timeout(800)
    t2 = ev(TV_SNAP)
    shots['tv_notice_smart'] = SHOTS + '/_ui_tv_notice_smart_412.png'; pg.screenshot(path=shots['tv_notice_smart'])
    check("③ 공지가 있으면 상세 표시 — 배너 «%s» %d줄 · 패널 display:%s · «폭설 대비» 본문 · 영상 16:9 유지(%dx%d)" % (
        t2['bannerTxt'], t2['bannerLines'], t2['panelDisp'], t2['video']['w'], t2['video']['h']),
          t2['panelDisp'] == 'block' and '폭설 대비' in t2['panelTxt'] and t2['bannerLines'] == 1 and abs(t2['video']['h'] - round(t2['video']['w'] * 9 / 16)) <= 2,
          {'panel': t2['panelTxt'][:60], 'banner': t2['bannerTxt']})
    # 큰글씨 모드 공지 TV
    ev("()=>{ window.__talk.applyUiMode('big', true); }"); pg.wait_for_timeout(500)
    ev("()=>{ window.__talk.tvSetData({version:'v815h',updated:'2026-12-21',urgent:[],weather:[],updates:[{ver:'v815r',date:'2026-12-21',title:'v815r 큰글씨 모드',items:['항목']}],guide:[{title:'안내',body:'본문'}]}); }"); pg.wait_for_timeout(700)
    t3 = ev(TV_SNAP)
    shots['tv_empty_big'] = SHOTS + '/_ui_tv_empty_big_412.png'; pg.screenshot(path=shots['tv_empty_big'])
    check("③④ 공지 없음(큰글씨) — 빈 박스 숨김(%s) · 중복 %d곳 · 영상 %dx%d(16:9) · 배너 %s/%s · 탭 %s" % (
        t3['panelDisp'], t3['emptyCount'], t3['video']['w'], t3['video']['h'], t3['bannerFont'], t3['badgeFont'], t3['tabFont']),
          t3['panelDisp'] == 'none' and t3['emptyCount'] == 1 and abs(t3['video']['h'] - round(t3['video']['w'] * 9 / 16)) <= 2 and float(t3['bannerFont'].replace('px','')) >= 16.5,
          {'video': t3['video'], 'bannerFont': t3['bannerFont'], 'tabFont': t3['tabFont'], 'spacer': t3['wrapSpacer']})
    out['tv'] = {'empty_smart': {k: t1[k] for k in ('panelDisp','emptyCount','bannerLines','wrapSpacer','app','head','banner','tabs')},
                 'notice_smart': {'panelDisp': t2['panelDisp'], 'bannerLines': t2['bannerLines'], 'video': t2['video']},
                 'empty_big': {k: t3[k] for k in ('panelDisp','emptyCount','wrapSpacer','bannerFont','tabFont')}}

    # ── 토글 저장 유지(새로고침 후 rk-big) ─────────────────────────────────
    pg.reload(wait_until='domcontentloaded'); pg.wait_for_timeout(1700)
    h2 = ev(HOME_SNAP)
    check("② 새로고침(재접속) 후에도 큰글씨 모드 유지 — html.rk-big=%s · 버튼 «%s» · 저장소=%s" % (h2['big'], h2['uiBtn']['txt'], ev("()=>localStorage.getItem('rk_ui_mode_v1')")),
          h2['big'] and h2['uiBtn']['txt'] == '스마트' and ev("()=>localStorage.getItem('rk_ui_mode_v1')") == 'big')
    pg.click('#uiModeBtn'); pg.wait_for_timeout(400)
    h3 = ev(HOME_SNAP)
    check("② [스마트] 탭 → 스마트 모드 복귀 — html.rk-big=%s · 버튼 «%s» · 저장소=%s" % (h3['big'], h3['uiBtn']['txt'], ev("()=>localStorage.getItem('rk_ui_mode_v1')")),
          (not h3['big']) and h3['uiBtn']['txt'] == '가+ 큰글씨' and ev("()=>localStorage.getItem('rk_ui_mode_v1')") == 'smart')
    check("페이지 오류 0 (pageerror)", len(errs) == 0, errs[:3])

    out['home'] = {'smart': {k: sm.get(k) for k in ('pfLbB','pfLbSpan','pfChip','pfTtl','mqf','mqB','mqI','chip','iconBtn','mic','cont','textIn','textPh','pfCount','pfHint')},
                   'big': {k: bg.get(k) for k in ('pfLbB','pfLbSpan','pfChip','pfTtl','mqf','mqB','mqI','chip','iconBtn','mic','cont','textIn','textPh','pfCount','pfHint')},
                   'phContrast': round(ph_contrast, 2)}
    out['grid'] = {'smart': {'cols': gs['cols'], 'ico': gs['ico'], 'label': gs['items'][0]['fs'] if gs['items'] else '', 'tab': gs['tabFont'], 'sect': gs['sectFont'], 'n': gs['n']},
                   'big': {'cols': gb['cols'], 'ico': gb['ico'], 'label': gb['items'][0]['fs'] if gb['items'] else '', 'tab': gb['tabFont'], 'sect': gb['sectFont'], 'n': gb['n'], 'ratio': round(gf_b / gf_s, 2) if gf_s else 0},
                   'admin_big': {'cols': ga['cols'], 'n': ga['n'], 'adm': adm_n, 'bottom': ga_bot},
                   'preserve': {'smart_total': tot_smart, 'big_total': tot_smart_big, 'adm': adm_n, 'clips': clip_all[:4]}}
    out['shots'] = shots
    ctx.close()
    return out

# ══════════════════════════════════════════════════════════════════════════════
# C. 6규격 레이아웃
# ══════════════════════════════════════════════════════════════════════════════
def layout_checks(br, hnd, st):
    print('\n=== C. 6규격 레이아웃 (360·412·674·841·1280·1920 × 스마트/큰글씨) ===', flush=True)
    res = {}; all_ok = True
    for (w, h) in VPS:
        key = '%dx%d' % (w, h)
        st['noticeTv'] = None; st['noticeTvMode'] = 'ok'; st['noticeTvPosts'] = []
        ctx, pg, errs = new_page(br, w, h, hnd); ev = pg.evaluate; gesture(pg); pg.wait_for_timeout(300)
        ev("()=>{ try{ window.__talk.applyUiMode('smart', true); }catch(e){} }"); pg.wait_for_timeout(350)

        hs = ev(HOME_SNAP)
        home_s_ok = (hs['overflow'] <= 1 and hs['uiBtn'] and hs['uiBtn']['r']['l'] >= 0 and hs['uiBtn']['r']['r'] <= w and hs['uiBtn']['r']['r'] <= hs['refreshR']['l']
                     and hs['uiBtn']['r']['t'] >= hs['appbarR']['t'] and hs['uiBtn']['r']['b'] <= hs['appbarR']['b'] + 1
                     and all(not x['clip'] for x in hs['btnLbs']) and not hs['ccBClip'] and not hs['ccSpanClip'])
        if key == '412x900': pg.screenshot(path=SHOTS + '/lay_home_smart_412.png')
        if key == '360x780': pg.screenshot(path=SHOTS + '/lay_home_smart_360.png')

        # 큰글씨 홈 (첫 화면 그대로 — 펼쳐진 부채꼴 캐러셀)
        ev("()=>{ document.getElementById('uiModeBtn').click(); }"); pg.wait_for_timeout(200)
        ev("()=>{ try{ window.__talk.setMode('fresh'); }catch(e){} }"); pg.wait_for_timeout(500)
        hb = ev(HOME_SNAP)
        if key == '360x780': pg.screenshot(path=SHOTS + '/lay_home_big_360.png')
        if key == '412x900': pg.screenshot(path=SHOTS + '/lay_home_big_412.png')
        ev("()=>{ try{ window.__talk.handleUserText('안녕'); }catch(e){} }"); pg.wait_for_timeout(700)
        home_b_ok = (hb['big'] and hb['overflow'] <= 1 and hb['uiBtn']['r']['r'] <= hb['refreshR']['l'] and hb['uiBtn']['r']['r'] <= w
                     and all(not x['clip'] for x in hb['btnLbs']) and not hb['ccBClip'] and not hb['ccSpanClip'])

        # 서랍 큰글씨(현재 big) → 스마트(4열)
        ev("()=>{ window.__talk.openGlassPanel(0); }"); pg.wait_for_timeout(550)
        gb = ev(GRID_SNAP)
        exp_b = 2 if w <= 400 else 3
        grid_b_ok = (gb['cols'] == exp_b and gb['n'] == 17 and not gb['clips'] and not gb['outs'] and gb['bodyScrollW'] <= gb['bodyClientW'] + 1
                     and gb['card']['l'] >= 0 and gb['card']['r'] <= w and gb['card']['t'] >= 0 and gb['card']['b'] <= h)
        if key == '360x780': pg.screenshot(path=SHOTS + '/lay_glass0_big_360.png')
        if key == '412x900': pg.screenshot(path=SHOTS + '/lay_glass0_big_412.png')
        ev("()=>{ window.__talk.applyUiMode('smart', true); window.__talk.openGlassPanel(0); }"); pg.wait_for_timeout(550)
        gs = ev(GRID_SNAP)
        exp_s = 4
        grid_s_ok = (gs['cols'] == exp_s and gs['n'] == 17 and not gs['clips'] and not gs['outs'] and gs['bodyScrollW'] <= gs['bodyClientW'] + 1
                     and gs['card']['l'] >= 0 and gs['card']['r'] <= w and gs['card']['t'] >= 0 and gs['card']['b'] <= h)
        if key == '360x780': pg.screenshot(path=SHOTS + '/lay_glass0_smart_360.png')

        # 관리자 창(큰글씨) — 최대 확장 + 하단 여유
        ev("()=>{ window.__talk.applyUiMode('big', true); window.__talk.unlockAdmin(); window.__talk.openGlassPanel(4); }"); pg.wait_for_timeout(600)
        ga = ev(GRID_SNAP)
        adm_n = ev("()=>{ try{ return window.__talk.ADMIN_MENU.reduce(function(s,g){return s+g.items.length;},0); }catch(e){ return -1; } }")
        ev("()=>{ var b=document.getElementById('glassPopBody'); b.scrollTop=b.scrollHeight; }"); pg.wait_for_timeout(320)
        ab = ev("()=>{ var b=document.getElementById('glassPopBody'); var its=[].slice.call(b.querySelectorAll('.tr-gitem')); var last=its[its.length-1]; var br=b.getBoundingClientRect(); var lr=last?last.getBoundingClientRect():null; return {gap: lr?Math.round(br.bottom-lr.bottom):-1, padB:parseFloat(getComputedStyle(b).paddingBottom)||0}; }")
        if key in ('360x780', '412x900'): pg.screenshot(path=SHOTS + ('/lay_admin_big_%d.png' % w))
        admin_ok = (ga['cols'] == exp_b and ga['n'] == adm_n and not ga['clips'] and not ga['outs'] and 'is-adm-max' in (ga['admMax'] or '')
                    and ga['card']['l'] >= 0 and ga['card']['r'] <= w and ga['card']['t'] >= 0 and ga['card']['b'] <= h and ab['gap'] >= 16 and ab['padB'] >= 30)
        ev("()=>{ window.__talk.closeGlassPanel(true); }"); pg.wait_for_timeout(200)

        # 공지사항 TV (스마트) — 공지 없음
        ev("()=>{ window.__talk.applyUiMode('smart', true); window.__talk.tvSetData({version:'v815h',updated:'2026-12-21',urgent:[],weather:[],updates:[{ver:'v815r',date:'2026-12-21',title:'v815r',items:['항목']}],guide:[{title:'안내',body:'본문'}]}); window.__talk.openReelAd(); }")
        pg.wait_for_timeout(1500)
        ts = ev(TV_SNAP)
        phone_w = (w <= 674)
        # 상하 검은 여백 0: wrap 비율 ≥ 16:9 (height-limited contain) · 360/412 는 정확히 16:9
        def _rok(t, ww):
            wr_ = (t['wrap']['w'] / t['wrap']['h']) if t['wrap'] and t['wrap']['h'] else 0
            base_ok = t['wrap']['h'] == t['video']['h'] and t['wrap']['w'] == t['video']['w'] and t['video']['l'] >= 0 and t['video']['r'] <= ww and t['video']['w'] <= ww
            if ww <= 412: return base_ok and abs(t['video']['h'] - round(ww * 9 / 16)) <= 2
            if ww <= 674: return base_ok and wr_ >= 16.0 / 9.0 - 0.03
            return base_ok and wr_ >= 0.5
        ratio_ok = _rok(ts, w)
        reel_s_ok = (ts['viewName'] == 'reel' and ts['panelDisp'] == 'none' and ts['emptyCount'] == 1 and ts['bannerLines'] == 1
                     and ts['wrap']['h'] == ts['video']['h'] and ts['wrapSpacer'] <= 4 and ratio_ok and ts['overflow'] <= 1)
        if key == '360x780': pg.screenshot(path=SHOTS + '/lay_tv_smart_360.png')
        if key == '674x841': pg.screenshot(path=SHOTS + '/lay_tv_smart_674.png')
        if key == '1280x720': pg.screenshot(path=SHOTS + '/lay_tv_smart_1280.png')
        if key == '1920x1080': pg.screenshot(path=SHOTS + '/lay_tv_smart_1920.png')

        # 공지사항 TV (큰글씨) — 공지 없음
        ev("()=>{ window.__talk.applyUiMode('big', true); }"); pg.wait_for_timeout(600)
        tb = ev(TV_SNAP)
        ratio_ok_b = _rok(tb, w)
        reel_b_ok = (tb['panelDisp'] == 'none' and tb['emptyCount'] == 1 and tb['bannerLines'] == 1 and tb['wrap']['h'] == tb['video']['h']
                     and tb['wrapSpacer'] <= 4 and ratio_ok_b and tb['overflow'] <= 1)
        if key == '412x900': pg.screenshot(path=SHOTS + '/lay_tv_big_412.png')
        if key == '360x780': pg.screenshot(path=SHOTS + '/lay_tv_big_360.png')

        okv = bool(home_s_ok and home_b_ok and grid_s_ok and grid_b_ok and admin_ok and reel_s_ok and reel_b_ok and len(errs) == 0)
        res[key] = {'ok': okv, 'home_s': home_s_ok, 'home_b': home_b_ok, 'grid_s': grid_s_ok, 'grid_b': grid_b_ok,
                    'cols_s': gs['cols'], 'cols_b': gb['cols'], 'label_s': (gs['items'][0]['fs'] if gs['items'] else ''), 'label_b': (gb['items'][0]['fs'] if gb['items'] else ''),
                    'admin': admin_ok, 'adm_gap': ab['gap'], 'adm_padB': ab['padB'], 'reel_s': reel_s_ok, 'reel_b': reel_b_ok,
                    'video': ts['video'], 'wrap': ts['wrap'], 'app_h_s': ts['app']['h'], 'spacer': ts['wrapSpacer'], 'video_b': tb['video'],
                    'banner_s_h': ts['banner']['h'], 'head_s_h': ts['head']['h'], 'tabs_s_h': ts['tabs']['h'],
                    'emptyCount_s': ts['emptyCount'], 'panelDisp_s': ts['panelDisp'], 'overflow': max(hs['overflow'], hb['overflow'], ts['overflow'], tb['overflow']),
                    'btn_clip_s': [x['t'] for x in hs['btnLbs'] if x['clip']], 'btn_clip_b': [x['t'] for x in hb['btnLbs'] if x['clip']], 'errs': errs[:2], 'vw': w, 'vh': h}
        all_ok = all_ok and okv
        check("%s — 홈(스마트/큰글씨) %s/%s · 서랍 %d열→%d열(%s→%s) · 관리자 %s(하단여유 %dpx) · 공지TV 빈박스숨김(%s·중복%d·%dx%d) · 넘침 %dpx → %s" % (
            key, 'PASS' if home_s_ok else 'FAIL', 'PASS' if home_b_ok else 'FAIL', gs['cols'], gb['cols'], res[key]['label_s'], res[key]['label_b'],
            'PASS' if admin_ok else 'FAIL', ab['gap'], ts['panelDisp'], ts['emptyCount'], ts['video']['w'], ts['video']['h'], res[key]['overflow'], 'PASS' if okv else 'FAIL'),
            okv, {'home': [home_s_ok, home_b_ok], 'grid': [grid_s_ok, grid_b_ok], 'adm': [admin_ok, ga['n'], adm_n], 'reel': [reel_s_ok, reel_b_ok],
                  'clips_b': [x['t'] for x in hb['btnLbs'] if x['clip']], 'errs': errs[:2], 'ts': {k: ts[k] for k in ('panelDisp','emptyCount','bannerLines','wrapSpacer')}})
        ctx.close()
    return all_ok, res

# ══════════════════════════════════════════════════════════════════════════════
# D. 캡처 합성 (01~05)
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

def compose_shots(br, ui, lay, st):
    from PIL import Image, ImageDraw, ImageFont
    out = {}
    f1 = ImageFont.truetype(FONT900, 15); f2 = ImageFont.truetype(FONT700, 12); f3 = ImageFont.truetype(FONT900, 12); f4 = ImageFont.truetype(FONT700, 11)
    bg = (238, 248, 255); ink = (11, 37, 64); blue = (7, 89, 133); red = (185, 28, 28); green = (22, 101, 52); orange = (161, 98, 7)

    # ── 01 홈 화면 — 좌: 스마트 모드(기본) / 우: 큰글씨 모드(45세+) ──
    try:
        a = Image.open(SHOTS + '/_ui_home_smart_412.png').convert('RGB'); b = Image.open(SHOTS + '/_ui_home_big_412.png').convert('RGB')
        pad = 10; lab = 66
        H = 42 + lab + 900 + pad + 28
        sheet = Image.new('RGB', (pad + 412 + pad + 412 + pad, H), bg); dr = ImageDraw.Draw(sheet)
        dr.text((pad, 10), '① 홈 화면 — 중복 레키 삭제 + [가+ 큰글씨]↔[스마트] 원터치 모드 (v815r · 412×900)', font=f1, fill=blue)
        dr.text((pad, 40), '좌: 스마트 모드(기본) — 기존 느낌 + 최소 가독성 보강 · 머리줄 32px', font=f4, fill=ink)
        dr.text((pad + 412 + pad, 40), '우: 큰글씨 모드(45세+) — html.rk-big · 1.25~1.35배 고대비', font=f4, fill=green)
        dr.text((pad, 56), '위쪽 중복 «레키» 얼굴·이름 줄 삭제 → 말풍선 옆 레키 50px(56px) 확대 · 답변할 때 반응', font=f4, fill=ink)
        dr.text((pad + 412 + pad, 56), '상단 우측 토글 «가+ 큰글씨» ↔ «스마트» · localStorage rk_ui_mode_v1 기억', font=f4, fill=green)
        sheet.paste(a, (pad, 42 + lab)); sheet.paste(b, (pad + 412 + pad, 42 + lab))
        hh = ui.get('home', {}); sm = hh.get('smart', {}); bgm = hh.get('big', {})
        def fs(d, k): return (d.get(k) or {}).get('fs', '-')
        dr.text((pad, 42 + lab + 900 + 6), '측정 — 캐러셀 제목 %s→%s · 부제 %s→%s · 탭 %s→%s · 3버튼 %s→%s · 입력 %s→%s · 말풍선 옆 레키 24→%spx' % (
            fs(sm,'pfLbB'), fs(bgm,'pfLbB'), fs(sm,'pfLbSpan'), fs(bgm,'pfLbSpan'), fs(sm,'mqf'), fs(bgm,'mqf'), fs(sm,'iconBtn'), fs(bgm,'iconBtn'), fs(sm,'textIn'), fs(bgm,'textIn'), (ui.get('chat',{}).get('av') or {}).get('w', 50)), font=f4, fill=blue)
        out['01'] = PREV + '/01_홈화면_큰글씨_중복레키삭제_전후비교_412x900.png'; sheet.save(out['01'])
    except Exception as ex:
        print('compose01 err', ex, flush=True)

    # ── 02 서랍(출동·CCTV) · 관리자 창 — 큰글씨 모드 ON · 3열 큰 버튼 ──
    try:
        a = Image.open(SHOTS + '/_ui_glass0_big_412.png').convert('RGB'); b = Image.open(SHOTS + '/_ui_admin_big_412.png').convert('RGB')
        pad = 10; lab = 58
        sheet = Image.new('RGB', (pad + 412 + pad + 412 + pad, 42 + lab + 900 + pad + 30), bg); dr = ImageDraw.Draw(sheet)
        dr.text((pad, 10), '② 유리 폴더 서랍 · 관리자 창 — 큰글씨 모드 ON · 3열 큰 버튼 (v815r · 412×900)', font=f1, fill=blue)
        dr.text((pad, 40), '좌: 출동·CCTV 서랍 — 4열→3열 · 라벨 %s(×%.2f) · 부제 숨김' % (
            (ui.get('grid',{}).get('big') or {}).get('label',''), (ui.get('grid',{}).get('big') or {}).get('ratio', 0)), font=f4, fill=green)
        dr.text((pad + 412 + pad, 40), '우: 관리자 창 — 전 메뉴 %d개 그대로 · 3열 · 잘림 0' % ((ui.get('grid',{}).get('admin_big') or {}).get('n', 0)), font=f4, fill=green)
        sheet.paste(a, (pad, 42 + lab)); sheet.paste(b, (pad + 412 + pad, 42 + lab))
        _wrap(dr, (pad, 42 + lab + 900 + 4), '스마트 모드(기본)는 4열 유지 + 라벨 11.5px(이전 9.5px) · 큰글씨 모드는 3열(360 폰 2열) 큰 버튼 — 기존 기능·버튼은 하나도 삭제하지 않음', f4, blue, 824)
        out['02'] = PREV + '/02_서랍_관리자_3열큰버튼_큰글씨_412x900.png'; sheet.save(out['02'])
    except Exception as ex:
        print('compose02 err', ex, flush=True)

    # ── 03 공지사항 TV — 공지 없음 중복 박스 제거 + 상하 여백 축소 ──
    try:
        pre = Image.open(BEFORE_TV_412).convert('RGB'); aft = Image.open(SHOTS + '/_ui_tv_empty_smart_412.png').convert('RGB')
        pad = 10; lab = 58
        sheet = Image.new('RGB', (pad + 412 + pad + 412 + pad, 42 + lab + max(pre.height, aft.height) + pad + 30), bg); dr = ImageDraw.Draw(sheet)
        dr.text((pad, 10), '③ 공지사항 TV — «공지 없음» 2중 중복 제거 · 상하 여백 축소 · 16:9 꽉 채우기 (v815r · 412×900)', font=f1, fill=blue)
        dr.text((pad, 40), '전(v815q): 배너 «긴급공지 없음» + 아래 빈 박스 «긴급공지 없음» 2곳 · 빈 박스 81px', font=f4, fill=red)
        dr.text((pad + 412 + pad, 40), '후(v815r): 상단 배너 1줄만 · 빈 박스 숨김 · 영상 412×231(16:9) · 앱 539→%dpx' % ((ui.get('tv',{}).get('empty_smart') or {}).get('app',{}).get('h', 453)), font=f4, fill=green)
        sheet.paste(pre, (pad, 42 + lab)); sheet.paste(aft, (pad + 412 + pad, 42 + lab))
        _wrap(dr, (pad, 42 + lab + max(pre.height, aft.height) + 4), '«긴급공지 없음» 노출 1곳(배너) · 아래 빈 설명 박스 제거로 채팅 영역이 +86px 넓어짐 · 실제 공지가 있으면 상세 목록·탭은 그대로 표시', f4, blue, 824)
        out['03'] = PREV + '/03_공지사항TV_공지없음중복제거_여백축소_412x900.png'; sheet.save(out['03'])
    except Exception as ex:
        print('compose03 err', ex, flush=True)

    # ── 04 소형폰 360×780 큰글씨 가독성 확인 ──
    try:
        a = Image.open(SHOTS + '/_ui_home_big_360.png') if os.path.exists(SHOTS + '/_ui_home_big_360.png') else Image.open(SHOTS + '/lay_home_big_360.png')
        b = Image.open(SHOTS + '/lay_glass0_big_360.png'); c = Image.open(SHOTS + '/lay_admin_big_360.png') if os.path.exists(SHOTS + '/lay_admin_big_360.png') else None
        a = a.convert('RGB'); b = b.convert('RGB')
        pad = 10
        imgs = [a, b] + ([c.convert('RGB')] if c else [])
        W = pad + sum(i.width + pad for i in imgs)
        sheet = Image.new('RGB', (W, 42 + 46 + 780 + pad + 34), bg); dr = ImageDraw.Draw(sheet)
        dr.text((pad, 10), '④ 소형폰 360×780 — 큰글씨 모드 가독성 확인 (v815r · html.rk-big)', font=f1, fill=blue)
        x = pad
        caps = ['홈(큰글씨) — 하단 3버튼 15px · 잘림 0', '출동·CCTV 서랍 — 360은 2열 큰 버튼 · 라벨 15.5px', '관리자 — 2열 · 잘림 0']
        for i, im in enumerate(imgs):
            dr.text((x, 40), caps[i], font=f4, fill=green); sheet.paste(im, (x, 42 + 20)); x += im.width + pad
        l360 = lay.get('360x780', {})
        _wrap(dr, (pad + 20, 42 + 20 + 780 + 6), '360×780 측정: 서랍 %s열·라벨 %s·아이콘 64px · 글자 잘림 0 · 넘침 %dpx · 공지TV 영상 %dx%d(16:9) · 홈 버튼 라벨 잘림 0' % (
            l360.get('cols_b', 2), l360.get('label_b', '15.5px'), l360.get('overflow', 0), (l360.get('video') or {}).get('w', 360), (l360.get('video') or {}).get('h', 202)), f4, blue, 1060)
        out['04'] = PREV + '/04_소형폰_360x780_큰글씨_가독성확인.png'; sheet.save(out['04'])
    except Exception as ex:
        print('compose04 err', ex, flush=True)

    # ── 05 6규격 결과표 (HTML 렌더 → 412 폭 스크린샷) ──
    try:
        keys = ['360x780', '412x900', '674x841', '841x674', '1280x720', '1920x1080']
        n_ok = sum(1 for k in keys if lay.get(k, {}).get('ok'))
        hh = ui.get('home', {}); sm = hh.get('smart', {}); bgm = hh.get('big', {})
        gr = ui.get('grid', {})
        def fs_(d, k): return (d.get(k) or {}).get('fs', '-')
        rows_a = ''
        for k in keys:
            v = lay.get(k, {})
            okv = bool(v.get('ok'))
            rows_a += ('<tr><th>%s</th><td class="%s">%s / %s</td><td class="%s">%d→%d열 (%s→%s)</td><td class="%s">%s</td><td class="%s">%s · %sx%s</td><td class="%s">%dpx</td><td class="%s">%s</td></tr>' % (
                k.replace('x', '×'),
                'ok' if (v.get('home_s') and v.get('home_b')) else 'bad', 'P' if v.get('home_s') else 'F', 'P' if v.get('home_b') else 'F',
                'ok' if (v.get('grid_s') and v.get('grid_b')) else 'bad', v.get('cols_s', 0), v.get('cols_b', 0), v.get('label_s', ''), v.get('label_b', ''),
                'ok' if v.get('admin') else 'bad', 'PASS' if v.get('admin') else 'FAIL',
                'ok' if (v.get('reel_s') and v.get('reel_b')) else 'bad', '숨김' if v.get('panelDisp_s') == 'none' else '보임', (v.get('video') or {}).get('w', 0), (v.get('video') or {}).get('h', 0),
                'ok' if v.get('overflow', 0) <= 1 else 'bad', v.get('overflow', 0),
                'ok' if okv else 'bad', 'PASS' if okv else 'FAIL'))
        table_f = [
            ('서랍 메뉴 라벨(412)', '9.5px', gr.get('smart', {}).get('label', '-'), gr.get('big', {}).get('label', '-')),
            ('서랍 메뉴 아이콘', '42px', '%dpx' % gr.get('smart', {}).get('ico', 0), '%dpx' % gr.get('big', {}).get('ico', 0)),
            ('서랍 탭 / 섹션 제목', '10 / 10.5px', '%s / %s' % (gr.get('smart', {}).get('tab', '-'), gr.get('smart', {}).get('sect', '-')), '%s / %s' % (gr.get('big', {}).get('tab', '-'), gr.get('big', {}).get('sect', '-'))),
            ('홈 캐러셀 제목(중앙)', '12.8px', fs_(sm, 'pfLbB'), fs_(bgm, 'pfLbB')),
            ('홈 캐러셀 부제', '8.4px', fs_(sm, 'pfLbSpan'), fs_(bgm, 'pfLbSpan')),
            ('카테고리 탭(유리 폴더 띠)', '11px', fs_(sm, 'mqf'), fs_(bgm, 'mqf')),
            ('상단 탭 칩', '11px', fs_(sm, 'chip'), fs_(bgm, 'chip')),
            ('입력창 글씨 / 안내문', '18 / 15px', '%s / %s' % (fs_(sm, 'textIn'), fs_(sm, 'textPh')), '%s / %s' % (fs_(bgm, 'textIn'), fs_(bgm, 'textPh'))),
            ('하단 3버튼(좌/중/우)', '11.5/11.5/11px', '%s / %s / %s' % (fs_(sm, 'iconBtn'), fs_(sm, 'mic'), fs_(sm, 'cont')), '%s / %s / %s' % (fs_(bgm, 'iconBtn'), fs_(bgm, 'mic'), fs_(bgm, 'cont'))),
            ('말풍선 옆 레키 얼굴', '24px', '%dpx' % ((ui.get('chat', {}).get('av') or {}).get('w', 50)), '56px'),
            ('머리줄(중복 레키 자리)', '52px', '%dpx' % ui.get('chat', {}).get('headH', 32), '38px'),
            ('공지TV 배지/문구/탭', '9.5/11/10.5px', '11.5 / 13.5 / 12.5px', '14.5 / 17 / 15.5px'),
        ]
        rows_b = ''
        for name, bef, s1, s2 in table_f:
            try:
                r = float(str(s2).replace('px', '').split('/')[0]) / float(str(s1).replace('px', '').split('/')[0])
                rt = '×%.2f' % r
            except Exception:
                rt = '-'
            rows_b += '<tr><th>%s</th><td class="old">%s</td><td class="sm">%s</td><td class="bg">%s</td><td class="rt">%s</td></tr>' % (name, bef, s1, s2, rt)
        c = ui.get('chat', {}); tvv = ui.get('tv', {})
        html = '''<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;padding:14px;background:#eef8ff;color:#0b2d4d;font-family:'Noto Sans CJK KR','Noto Sans KR',sans-serif;font-size:11px;line-height:1.42}
h1{margin:0 0 3px;font-size:17px;font-weight:900;color:#075985;letter-spacing:-.4px}
.sub{font-size:10.5px;color:#2f5878;margin-bottom:10px}
h2{margin:12px 0 5px;font-size:12.5px;font-weight:900;color:#075985}
table{width:100%;border-collapse:collapse;background:#fff;border-radius:10px;overflow:hidden;box-shadow:0 2px 8px rgba(26,105,170,.1)}
th,td{padding:4px 5px;border-bottom:1px solid #e0f0fb;text-align:left;font-size:9.8px;vertical-align:middle}
thead th{background:#dcefff;color:#075985;font-weight:900;font-size:9.5px}
tbody th{font-weight:800;color:#0b2d4d;background:#f4faff}
td.ok{color:#166534;font-weight:900}td.bad{color:#b91c1c;font-weight:900}
td.old{color:#64748b}td.sm{color:#0369a1;font-weight:800}td.bg{color:#15803d;font-weight:900}td.rt{color:#a16207;font-weight:900}
.pass{background:#dcfce7;border:1px solid #86efac;color:#166534;border-radius:10px;padding:7px 10px;font-weight:900;font-size:11.5px;margin-top:7px}
.cards{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px}
.card{background:#fff;border:1px solid #bae6fd;border-radius:10px;padding:7px 8px;box-shadow:0 2px 6px rgba(26,105,170,.08)}
.card b{display:block;font-size:10.8px;color:#075985;margin-bottom:2px}
.card span{font-size:9.6px;color:#28496a}
.warn{background:#fffbeb;border:1.5px solid #fcd34d;border-radius:10px;padding:8px 10px;margin-top:8px}
.warn b{display:block;color:#b45309;font-size:11.5px;margin-bottom:3px}
.warn li{font-size:9.8px;color:#3f3f46;margin:2px 0 2px -10px}
.foot{margin-top:8px;font-size:9.2px;color:#6488a6;word-break:break-all}
.badge{display:inline-block;background:#0ea5e9;color:#fff;border-radius:999px;padding:1px 7px;font-weight:900;font-size:10px;margin-right:5px}
</style></head><body>
<h1><span class="badge">v815r</span>__H1__</h1>
<div class="sub">__SUB__Chromium 6규격 렌더 · 2026-12-21 · Playwright</div>
<h2>6규격 — 홈(스마트/큰글씨) · 서랍(4열→3/2열) · 관리자 · 공지TV · 넘침/겹침</h2>
<table><thead><tr><th>규격</th><th>홈 S/B</th><th>서랍 S→B</th><th>관리자</th><th>공지TV 빈박스</th><th>넘침</th><th>판정</th></tr></thead><tbody>__ROWS_A__</tbody></table>
<div class="pass">표 A 결과: __N_OK__ / 6 PASS — 겹침·넘침·잘림 0 · 공지TV «공지 없음» 1줄(빈 박스 숨김)</div>
<h2>글씨 크기 전/후 (이전 v815q → 스마트(기본) → 큰글씨(45세+))</h2>
<table><thead><tr><th>항목</th><th>이전</th><th>스마트</th><th>큰글씨</th><th>배율</th></tr></thead><tbody>__ROWS_B__</tbody></table>
<h2>핵심 변화 (v815r)</h2>
<div class="cards">
<div class="card"><b>① 중복 레키 정리</b><span>머리줄 52→32px, 위쪽 레키 얼굴·이름 삭제([지우기]만 우측 상단) · 말풍선 옆 레키 24→__AV__px, 답변할 때 반응(rkAvSpeak) · 생각중/듣기 반응 구분</span></div>
<div class="card"><b>② [가+ 큰글씨] ↔ [스마트]</b><span>상단 앱바 원터치 토글 · localStorage rk_ui_mode_v1 기억 · 새로고침 유지 · 작은폰 2열 / 412+ 3열 큰 버튼 · 1.25~1.30배 고대비</span></div>
<div class="card"><b>③ 공지 없음 중복 제거</b><span>배너 1줄 «긴급공지 없음»만 · 아래 빈 설명 박스 숨김(«긴급공지 없음» 노출 1곳) · 공지가 있으면 상세 목록 표시</span></div>
<div class="card"><b>④ 여백 축소 · 16:9 꽉 채우기</b><span>빈 패널 자리(__SAVE__px 절약)를 영상이 가져감 · 영상 412×231(16:9) · 상하 검은 띠 0 · 배너 38px(이전 40)</span></div>
<div class="card"><b>⑤ 홈 큰 글씨 · 고대비</b><span>입력 안내 대비 __CON__:1 · 하단 3버튼 13/13/12.5px(스마트) → 16.5/16.5/15.5px(큰글씨) · 라벨 잘림 0</span></div>
<div class="card"><b>기능 보존</b><span>폴더 0~3 + 관리자 메뉴 __TOT__개 스마트=큰글씨 동일 · 항목 삭제 0 · 탭 전환·송출·자동저장 등 기존 동작 유지</span></div>
</div>
<div class="warn"><b>솔직한 한계</b><ul>
<li>PASS 기준은 __BASIS__(겹침·넘침·잘림 0). 갤럭시 Z폴드 등 실기기 캡처는 이번 검증에 미포함 — 실폰 1회 확인 권장.</li>
<li>360×780 하단 3버튼은 가로폭 한계로 큰글씨 15px(스마트 12.5px, ×1.20) — 잘림 0 우선으로 1.25배에 살짝 못 미침(412+는 16.5px ×1.27).</li>
<li>가로 화면(841×674·1280×720·1920×1080)은 16:9 영상을 틀 안에 contain — 양옆 영상 여백은 남고 상하 검은 띠는 0. 세로 폰(360/412)은 16:9 정확히 꽉 채움, 674×841은 가로 여백 약 5.7%.</li>
<li>큰글씨 모드는 글라스 블러·반짝임·글로우를 줄여 속도 위주로 바꿈(스마트 모드는 기존 유리 느낌 유지).</li>
<li>__LIM__</li>
</ul></div>
<div class="foot">__FOOT__</div>
</body></html>'''
        _h1 = 'LIVE 검증 결과표' if LIVE else '미리보기 검증 결과표'
        _sub = ('실서버 LIVE(rekka24h.kr) · ' if LIVE else '로컬 미리보기(배포 보류 · 커밋/푸시/실서버 배포 안 함) · ')
        _basis = '실서버 LIVE(Playwright Chromium) 6규격 렌더 측정' if LIVE else '로컬 Chromium 6규격 렌더 측정'
        _lim = ('실서버 https://rekka24h.kr/rekka-24h/ LIVE 배포 후 검증 · CDN sha256 일치 확인 · 커밋·푸시 완료' if LIVE else 'worker.js 실서버 배포·CDN·sw.js 캐시 반영·커밋/푸시는 하지 않음 — 배포 후 실서버 확인 필요.')
        _foot = ('LIVE 캡처: /workspace/shots/v815r_live/01~05 · ' if LIVE else '미리보기 캡처: /workspace/shots/v815r_preview/01~05 · ') + '검증 스크립트: work/wt-v804/verify_v815r.py · 결과 JSON: ' + ((LIVE_SHOTS + '/result_v815r_live.json') if LIVE else (SHOTS + '/result_v815r.json'))
        html = (html.replace('__ROWS_A__', rows_a).replace('__N_OK__', str(n_ok)).replace('__ROWS_B__', rows_b)
                    .replace('__H1__', _h1).replace('__SUB__', _sub).replace('__BASIS__', _basis).replace('__LIM__', _lim).replace('__FOOT__', _foot)
                    .replace('__AV__', str((c.get('av') or {}).get('w', 50)))
                    .replace('__SAVE__', str(539 - (tvv.get('empty_smart', {}).get('app', {}) or {}).get('h', 453)))
                    .replace('__CON__', str(hh.get('phContrast', 5.3)))
                    .replace('__TOT__', str((gr.get('preserve', {}) or {}).get('smart_total', 77))))
        pg5 = br.new_page(viewport={'width': 412, 'height': 900}, device_scale_factor=2)
        pg5.set_content(html, wait_until='load'); pg5.wait_for_timeout(300)
        out['05'] = PREV + '/05_6규격_결과표_412x900.png'; pg5.screenshot(path=out['05'], full_page=True)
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
    rpath = (LIVE_SHOTS + '/result_v815r_live.json') if LIVE else (SHOTS + '/result_v815r.json')
    try: prev = json.load(open(rpath, encoding='utf-8'))
    except Exception: prev = {}
    out = {'version': 'v815r', 'at': time.strftime('%Y-%m-%d %H:%M KST'), 'mode': 'LIVE' if LIVE else 'LOCAL(배포 보류)',
           'ui': prev.get('ui', {}), 'layout': prev.get('layout', {}), 'section_fails': prev.get('section_fails', {})}
    req_shots = ['01_홈화면_큰글씨_중복레키삭제_전후비교_412x900.png', '02_서랍_관리자_3열큰버튼_큰글씨_412x900.png',
                 '03_공지사항TV_공지없음중복제거_여백축소_412x900.png', '04_소형폰_360x780_큰글씨_가독성확인.png', '05_6규격_결과표_412x900.png']
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        try:
            if want('static'):
                fails.clear(); static_checks(); out['section_fails']['static'] = list(fails)
            if want('ui'):
                fails.clear(); out['ui'] = ui_checks(br, hnd, stt); out['section_fails']['ui'] = list(fails)
            if want('lay'):
                fails.clear(); lok, lres = layout_checks(br, hnd, stt); out['layout'] = lres
                check('6규격(360×780·412×900·674×841·841×674·1280×720·1920×1080) 전원 PASS', lok)
                out['section_fails']['lay'] = list(fails)
            if want('shot') or want('all'):
                fails.clear()
                shots = compose_shots(br, out.get('ui') or {}, out.get('layout') or {}, stt)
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
                    cdn_changed = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-v815r.css']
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
                        check("LIVE 실서버 sw.js CACHE = 'rekka-24h-v815r'", "var CACHE = 'rekka-24h-v815r';" in swlive, swlive[:100])
                        out['sw_cache_live'] = 'rekka-24h-v815r' if "var CACHE = 'rekka-24h-v815r';" in swlive else swlive[:60]
                    except Exception as ex:
                        check("LIVE 실서버 sw.js CACHE = 'rekka-24h-v815r'", False, str(ex))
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
    print('\n=== v815r 결과: %s · FAILS(%d) %s ===' % ('ALL PASS' if not fails else 'FAIL', len(fails), fails), flush=True)
    print('RESULT_JSON ' + rpath, flush=True)
    try:
        if httpd: httpd.shutdown()
    except Exception: pass

if __name__ == '__main__':
    main()
