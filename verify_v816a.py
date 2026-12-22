# -*- coding: utf-8 -*-
"""v816a 검증 — 24시 고객 앱(talk.html) · 21차 (로컬 미리보기 / LIVE=1 실서버 배포 검증)
  ① 홈 시작 화면(15장 위젯):
     · 상단 빈 여백 축소 + 카드 스테이지 상향 · 실행선(3단 발광 손잡이 바) 상향
     · 중앙 카드 확대 + 양옆(사이드) 카드 폭 축소
     · 15장 카드 제목 영역 높이/글자/줄 간격 확대 — 15장 전부 제목 잘림 0
  ② 톡방 입력칸 왼쪽 [사진(갤러리)] 버튼(<label for> 직접 연결) → 썸네일 + 레키 사진 판독 파이프라인
  ③ 도로 CCTV [+ 화면 추가]: 4→6→7→8… 실제 칸 추가 · 16:9 비율 유지 · 2창/1창/4+1 무충돌
  ④ 도로 CCTV 모든 탭·버튼 터치 반응(:active / .rk-act scale .95 + 밝기·배경 하이라이트)
  사용: python3 verify_v816a.py [static|home|gallery|cctv|layout|shot|all]
         LIVE=1 python3 verify_v816a.py [static|home|gallery|cctv|layout|shot|live|all]  (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=816a + CDN sha256 + sw.js 확인)
  산출물: /workspace/shots/v816a_preview/01~06 *.png · 결과 JSON /workspace/shots/v816a/result_v816a.json
          LIVE /workspace/shots/v816a_live/ (캡처 + 결과 JSON: result_v816a_live.json)
          BEFORE(v815z) 캡처: /workspace/shots/v816a_preview/_before/  (worktree /workspace/tmp/wt-v815z-before)
"""
import os, sys, io, json, time, threading, functools, re, subprocess, hashlib, urllib.request
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
import verify_v807i as base, verify_v815y as VY, verify_v815f as VF, _pw

LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
LIVE_SHOTS = '/workspace/shots/v816a_live'
ROOT = os.path.dirname(os.path.abspath(__file__))
BEFORE_ROOT = '/workspace/tmp/wt-v815z-before'
SHOTS = LIVE_SHOTS if LIVE else '/workspace/shots/v816a'
PREV = LIVE_SHOTS if LIVE else '/workspace/shots/v816a_preview'
BEFORE = '/workspace/shots/v816a_preview/_before'
for d in (SHOTS, PREV, BEFORE):
    os.makedirs(d, exist_ok=True)
PORT = 8991
BPORT = 8992
BASE = (LIVE_BASE + 'talk.html?v=816a&dev=4984') if LIVE else ('http://127.0.0.1:%d/talk.html?v=816a&dev=4984' % PORT)
BBASE = 'http://127.0.0.1:%d/talk.html?v=815z&dev=4984' % BPORT
VPS = [(360, 780), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
FONT900 = '/workspace/fonts/NotoSansKR-900.ttf'
FONT700 = '/workspace/fonts/NotoSansKR-700.ttf'
EXPECT_VISIBLE = ['set:dispatch', 'set:docs', 'ai', 'set:move', 'set:rest', 'cam', 'cctv', 'scan', 'multi', 'youtube', 'karaoke', 'naver', 'car', 'life', 'guide']

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:460]) if extra not in ('', None) else ''), flush=True)
    if not cond: fails.append(name)
    return bool(cond)

def rd(p): return io.open(p if os.path.isabs(p) else os.path.join(ROOT, p), encoding='utf-8').read()

# ══════════════════════════════════════════════════════════════════════════════
# 공용 — 페이지 열기 / 스냅샷 JS
# ══════════════════════════════════════════════════════════════════════════════
def _ctx(br, w, h, scheme, mode, mobile):
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                         permissions=['geolocation'], geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                         timezone_id='Asia/Seoul', color_scheme=scheme,
                         user_agent=('Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36'
                                     if mobile else 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'))
    ctx.add_init_script(base.INIT_JS)
    ctx.add_init_script("try{localStorage.setItem('rk_admin_key_v1','4984');}catch(e){}")
    ctx.add_init_script("try{localStorage.setItem('rk_gonow_phone_v1','010-8753-4982');}catch(e){}")
    if mode in ('big', 'smart'):
        ctx.add_init_script("try{localStorage.setItem('rk_ui_mode_v1','%s');}catch(e){}" % mode)
    return ctx

def open_home(br, hnd, w=412, h=900, scheme='light', mode='big', root=ROOT, port=PORT):
    mobile = (w < 900)
    ctx = _ctx(br, w, h, scheme, mode, mobile)
    for pat in VY.VX.T.PATTERNS: ctx.route(pat, hnd)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
    is_live_after = LIVE and root == ROOT
    if is_live_after:
        pg.goto(LIVE_BASE + 'talk.html?v=816a&dev=4984&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=90000)
    else:
        pg.goto('http://127.0.0.1:%d/talk.html?v=%s&dev=4984&t=%d' % (port, '816a' if port == PORT else '815z', int(time.time() * 1000)),
                wait_until='domcontentloaded', timeout=60000)
    wait(pg, "()=>!!(window.__talk && window.__talk.openView && document.getElementById('talkRoot') && document.querySelectorAll('#pfDeck .tr-pf-card').length>0)", tries=(140 if is_live_after else 80), step=250)
    pg.wait_for_timeout(900 if is_live_after else 700)
    return ctx, pg, errs

def wait(pg, expr, tries=60, step=250):
    for _ in range(tries):
        try:
            if pg.evaluate(expr): return True
        except Exception: pass
        pg.wait_for_timeout(step)
    return False

def ev(pg, js): return pg.evaluate(js)

def home_fresh(pg):
    """첫 화면(fresh) 상태로 — 말하기/최근활동 해제 후 자동 높이 복귀"""
    ev(pg, "()=>{ try{ window.__talk.stopSpeak(false); }catch(e){} window.__talk.state.lastActivity=0; window.__talk.state.started=false; window.__talk.state.turns=0; window.__talk.updateAuto(); }")
    pg.wait_for_timeout(700)

def home_bigsize(pg):
    """크게 보기(data-size=big, 58%) + 첫 화면(fresh) — 실폰 캡처(Screenshot_20261222_075659)와 같은 상태"""
    ev(pg, "()=>{ try{ window.__talk.stopSpeak(false); }catch(e){} window.__talk.state.lastActivity=0; window.__talk.state.started=false; window.__talk.state.turns=0; window.__talk.updateAuto(); window.__talk.applySize('big'); }")
    pg.wait_for_timeout(800)

HOME_JS = r"""()=>{
 function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
 function V(e){ if(!e) return false; var s=getComputedStyle(e); if(s.display==='none'||s.visibility==='hidden'||s.opacity==='0') return false; var b=e.getBoundingClientRect(); return b.width>1&&b.height>1; }
 function T(e){ return e?(e.textContent||'').replace(/\s+/g,' ').trim():''; }
 var q=function(s){return document.querySelector(s)};
 var root=q('#talkRoot');
 var cards=[].slice.call(document.querySelectorAll('#pfDeck .tr-pf-card')).filter(function(c){return !c.classList.contains('is-far')&&!c.classList.contains('is-hidden')}).map(function(c){
   var lb=c.querySelector('.tr-pf-lb'), b=c.querySelector('.tr-pf-lb b'), sp=c.querySelector('.tr-pf-lb span:not(.tr-pf-foot2)'), em=c.querySelector('.tr-pf-lb em'), f2=c.querySelector('.tr-pf-foot2'), art=c.querySelector('.tr-pf-art');
   function clip(e){ return e ? (e.scrollWidth>e.clientWidth+1 || e.scrollHeight>e.clientHeight+1) : null; }
   return {key:c.getAttribute('data-pf'), cls:c.className.replace('tr-pf-card','').trim(), r:R(c), art:R(art), lb:V(lb)?R(lb):null,
     b:V(b)?R(b):null, bTxt:T(b), bFs:V(b)?getComputedStyle(b).fontSize:null, bClip:V(b)?clip(b):null,
     sp:V(sp)?R(sp):null, spTxt:T(sp), spFs:V(sp)?getComputedStyle(sp).fontSize:null, spClip:V(sp)?clip(sp):null,
     em:V(em)?R(em):null, f2:V(f2)?R(f2):null, lbClip:V(lb)?clip(lb):null};
 });
 var ti=q('#textInput'), tw=q('#typeWrap'), ph=q('#typePh'), gl=q('#typeGalBtn'), gi=q('#chatGalleryInput'), tt=q('#typeText');
 var cs=ti?getComputedStyle(ti):null;
 var pcs=ph?getComputedStyle(ph):null;
 var phW=0;
 try { var c=document.createElement('canvas').getContext('2d'); c.font=(pcs.fontWeight||'700')+' '+(pcs.fontSize||'16px')+' '+pcs.fontFamily; phW=Math.ceil(c.measureText(T(tt)).width); } catch(e0){}
 return {vw:innerWidth, vh:innerHeight, ox:document.documentElement.scrollWidth-innerWidth,
   rootCls:document.documentElement.className, mode:root.getAttribute('data-mode'), size:root.getAttribute('data-size'), view:root.getAttribute('data-view'),
   app:R(q('#appPane')), appbar:R(q('#trAppbar')), pf:R(q('#pfStage')), pftop:R(q('.tr-pf-top')), deck:R(q('#pfDeck')), foot:R(q('.tr-pf-foot')), count:T(q('#pfCount')),
   grab:R(q('#grabber')), grip:R(q('#rkPaneHandle')), chat:R(q('#chatPane')), head:R(q('.tr-chat-head')), inputbar:R(q('#inputBar')),
   tw:R(tw), ti:R(ti), padL:cs?parseFloat(cs.paddingLeft):null, padR:cs?parseFloat(cs.paddingRight):null,
   trans:R(q('#chatTransBtn')), more:R(q('#chatMoreBtn')), ks:R(q('#typeSndBtn')),
   gal:{r:R(gl), tag:gl?gl.tagName:null, forAttr:gl?gl.getAttribute('for'):null, svg:gl?!!gl.querySelector('svg'):null, vis:V(gl)},
   gi:{tag:gi?gi.tagName:null, type:gi?gi.getAttribute('type'):null, accept:gi?gi.getAttribute('accept'):null, multiple:gi?gi.hasAttribute('multiple'):null,
       disp:gi?getComputedStyle(gi).display:null, labels:gi&&gi.labels?Array.prototype.map.call(gi.labels,function(l){return l.id;}):[]},
   ph:{r:R(ph), fs:pcs?pcs.fontSize:null, txt:T(tt), w:phW, clip:ph?(ph.scrollWidth>ph.clientWidth+1):null, el:tt?R(tt):null},
   textAreaW: (ti&&cs) ? Math.round(ti.getBoundingClientRect().width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) : null,
   lbBg: (function(){ var e=q('.tr-pf-lb'); return e?getComputedStyle(e).backgroundColor:''; })(),
   cards:cards, nCards:cards.length,
   chatGap:(q('.tr-chat-head')?Math.round(q('.tr-chat-head').getBoundingClientRect().top - q('#grabber').getBoundingClientRect().bottom):null)
 };
}"""

def metrics_slim(g):
    cc=[c for c in g['cards'] if 'is-c' in c['cls'].split()]
    ll=[c for c in g['cards'] if 'is-l' in c['cls'].split()]; rr=[c for c in g['cards'] if 'is-r' in c['cls'].split()]
    c=cc[0] if cc else {}
    return {'ox':g['ox'], 'mode':g['mode'], 'size':g['size'], 'app':g['app'], 'pf':g['pf'], 'deck':g['deck'], 'grab':g['grab'], 'grip':g['grip'],
            'center':c.get('r'), 'centerArt':(c.get('art') or {}).get('h'), 'centerLb':(c.get('lb') or {}).get('h'), 'centerB':(c.get('b') or {}).get('h'),
            'centerBFs':c.get('bFs'), 'centerSpFs':c.get('spFs'), 'centerBClip':c.get('bClip'), 'centerSpClip':c.get('spClip'),
            'sideL':(ll[0]['r'] if ll else None), 'sideR':(rr[0]['r'] if rr else None),
            'topBlank': (c.get('r',{}).get('t',0) - g['pf']['t']) if c else None,
            'padL':g['padL'], 'padR':g['padR'], 'gal':g['gal'], 'ph':g['ph'], 'textAreaW':g['textAreaW'], 'pftop':g['pftop'], 'foot':g['foot']}

# ══════════════════════════════════════════════════════════════════════════════
# A. static
# ══════════════════════════════════════════════════════════════════════════════
def static_checks(out):
    print('\n=== A. 정적 검사 — talk.html · rk-v816a.css/js · rk-room-v773.js · rk-talk-cam-v803.js · sw.js ===', flush=True)
    th = rd('talk.html'); css = rd('assets/rk-v816a.css'); js = rd('assets/rk-v816a.js'); sw = rd('sw.js')
    cam = rd('assets/rk-talk-cam-v803.js'); room = rd('assets/rk-room-v773.js')
    check('① talk.html — rk-v816a.css?v=816a 링크(rk-v815z.css 뒤) + rk-v816a.js?v=816a 스크립트(rk-v815v.js 뒤)',
          '<link rel="stylesheet" href="assets/rk-v816a.css?v=816a">' in th and th.find('rk-v815z.css?v=816a') < th.find('rk-v816a.css?v=816a') < th.find('</head>') and
          '<script src="assets/rk-v816a.js?v=816a"></script>' in th and th.find('rk-v815v.js?v=816a') < th.find('rk-v816a.js?v=816a'), '')
    check('① talk.html — 모든 자산 ?v=816a 통일 (?v=815z 잔존 0 · ?v=816a %d개)' % th.count('?v=816a'),
          '?v=815z' not in th and th.count('?v=816a') >= 20 and '<link rel="stylesheet" href="assets/rk-v816a.css?v=816a">' in th, th.count('?v=816a'))
    i_in = th.find('id="typeWrap"'); i_ti = th.find('id="textInput"'); i_gal = th.find('id="typeGalBtn"'); i_gi = th.find('id="chatGalleryInput"')
    seg = th[i_in:i_gi+700]
    check('② talk.html — 입력칸(#typeWrap) 안 왼쪽 [사진(갤러리)] <label id="typeGalBtn" for="chatGalleryInput"> + 인라인 SVG(이모지 0) + <input id="chatGalleryInput" type="file" accept="image/*" multiple>',
          i_in > 0 and i_gal > i_in and i_gal < i_ti and i_gi > i_gal and 'for="chatGalleryInput"' in seg and
          '<rect x="3" y="5"' in seg and 'id="chatGalleryInput" class="tr-galinput" type="file" accept="image/*" multiple' in seg and
          not re.search(r'[\U0001F300-\U0001FAFF]', seg[seg.find('id="typeGalBtn"')-50:seg.find('</label>')]), '')
    check('② talk.html — 갤러리 input display:none 아님(화면 밖 1px) · JS 간접 .click() 에 의존 안 함',
          'class="tr-galinput" type="file"' in th and 'hidden' not in th[i_gi-3:i_gi+80].split('>')[0], th[i_gi-3:i_gi+80])
    check('② rk-v816a.css — 왼쪽 버튼(.tr-galbtn) · padding-left 38/44px(≤380 38) · 오른쪽 3버튼 여백 유지(128~140px) · 스마트/큰글씨/다크/투명',
          all(x in css for x in ['.tr-galbtn{', 'padding-left:38px !important', 'padding-left:44px !important', 'padding-right:128px !important',
                                 'prefers-color-scheme: dark', 'data-chat-trans="1"', 'left:-9999px !important', 'opacity:0 !important']), '')
    check('② rk-v816a.js — 갤러리 change → 썸네일(#attachRow/#attachThumb) → window.__talkCam.pickGallery(urls) · pick 실패 시 analyzeShot',
          'chatGalleryInput' in js and 'attachThumb' in js and 'pickGallery(urls)' in js and 'analyzeShot(urls[0]' in js, '')
    check('② rk-talk-cam-v803.js — pickGallery(urls) 추가(1장 analyzeShot · 여러 장 analyzeBundle) + window.__talkCam.pickGallery 노출',
          'function pickGallery(urls)' in cam and 'analyzeBundle(shots);' in cam and 'pickGallery: pickGallery' in cam, '')
    check('① rk-v816a.css — 홈: 실행선·스테이지 상향(앱 40.5%/54% · padding-top 1~2px) · 중앙 확대(is-c 50%/46% · 86%/88%) · 양옆 축소(40%/36% · 74%)',
          all(x in css for x in ['[data-view="home"][data-mode="fresh"] .tr-app{ height:40.5%; }', '[data-view="home"][data-size="big"]:not([data-mode="collapsed"]) .tr-app{ height:54%; }',
                                 'width:50% !important', 'width:40% !important', 'width:46% !important; max-width:196px !important; height:88% !important',
                                 'width:36% !important; max-width:152px !important']), '')
    check('① rk-v816a.css — 15장 제목: 2줄 허용(white-space normal · keep-all · line-clamp 2) · 글자 19.5~21px/13~14px · 줄간격 1.2~1.3 · 제목 밴드 패딩 6~8px',
          'white-space:normal !important; word-break:keep-all' in css and '-webkit-line-clamp:2 !important' in css and
          'font-size:21px !important' in css and 'font-size:19.5px !important' in css and 'padding:7px 5px 8px !important' in css, '')
    check('③ rk-room-v773.js — 모바일 [+ 화면 추가] 6칸 이후 +1칸씩 실제 추가(최대 12) · 새 칸 강조 · 스크롤 아래로 · R.mobWant(4+1 복귀 시 칸 수 유지)',
          'var MOB_MAX = 12;' in room and 'var next = cur < 6 ? 6 : cur + 1;' in room and 'R.mobWant = next;' in room and
          'rk816-new' in room and 'g816.scrollTop = g816.scrollHeight' in room and "R.count = (R.mobWant && R.mobWant > 4) ? R.mobWant : 4;" in room, '')
    check('③ rk-v816a.css — CCTV 칸 6~12: data-wall 6·7·8·9·10·11·12 → aspect-ratio 16/9 · grid-auto-rows max-content · max-height 30vh 스크롤 · align-content start',
          all(('data-wall="%d"' % n) in css for n in (6, 7, 8, 9, 10, 11, 12)) and 'aspect-ratio: 16 / 9 !important;' in css and
          'grid-auto-rows: max-content !important;' in css and 'max-height: 30vh !important;' in css and 'align-content: start !important;' in css, '')
    check('④ rk-v816a.css — CCTV 탭·버튼 터치 반응: .rk782-tb/rk782-x/cctv-tab/duotoggle/rk814-tbtn/cnvb/rk815h-tg/rb-search :active, .rk-act → scale(.95) + brightness(.9) + inset 하이라이트 + transition',
          '.rk782-tb:active' in css and '.rk782-tb.rk-act' in css and 'transform: scale(.95) !important;' in css and
          'filter: brightness(.9) saturate(1.18) !important;' in css and 'inset 0 0 0 999px rgba(14,165,233,.14)' in css and
          'transition: transform .09s ease' in css and '#cctv-bnav .cnvb:active' in css and '.rk782-x:active' in css, '')
    check('④ rk-v816a.js — pointerdown 즉시 .rk-act 부착(터치 300ms 지연 없이) · pointerup/cancel/blur 해제',
          "el.classList.add('rk-act')" in js and "'pointerdown'" in js and "addEventListener('pointerup'" in js and "'pointercancel'" in js, '')
    check("sw.js — CACHE = 'rekka-24h-v816a' · CORE 에 rk-v816a.css/js?v=816a · ?v=815z 잔존 0",
          "var CACHE = 'rekka-24h-v816a';" in sw and "'./assets/rk-v816a.css?v=816a','./assets/rk-v816a.js?v=816a'" in sw and '?v=815z' not in sw, sw.count('?v=816a'))
    try:
        head = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h'], text=True).strip()
        headmsg = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%s'], text=True).strip()
        mods = [l[3:] for l in subprocess.check_output(['git', '-C', ROOT, 'status', '--porcelain'], text=True).splitlines() if not l.startswith('??')]
        if LIVE:
            check('LIVE 커밋 반영 — HEAD %s 메시지에 v816a · 추적 파일 수정 0' % head, 'v816a' in headmsg and len(mods) == 0, {'head': headmsg[:140], 'mods': mods})
        else:
            check('커밋·푸시·실서버 배포 0건 — HEAD %s 유지 · 로컬 수정 파일 %d개' % (head, len(mods)), head == '8c6466d', mods)
        out['git'] = {'head': head, 'mods': mods}
    except Exception as e:
        check('git 상태 확인', False, str(e))

# ══════════════════════════════════════════════════════════════════════════════
# B. home — 412·360 전/후 실측 + 15장 제목 잘림 0
# ══════════════════════════════════════════════════════════════════════════════
def home_checks(br, sh):
    print('\n=== B. 홈 위젯 — 상단 여백 축소 · 실행선 상향 · 중앙 확대/양옆 축소 · 15장 제목 ===', flush=True)
    out = {}
    st = {}; hnd = VY.make_h(st)
    bh = VY.make_h({})   # before 도 같은 모의 응답

    def snap(w, h, mode, kind, port, hnd_):
        root = ROOT if port == PORT else BEFORE_ROOT
        ctx, pg, errs = open_home(br, hnd_, w, h, 'light', mode, root, port)
        if kind == 'big': home_bigsize(pg)
        else: home_fresh(pg)
        g = ev(pg, HOME_JS)
        tag = '%s_%dx%d_%s_%s' % ('after' if port == PORT else 'before', w, h, mode, kind)
        pg.screenshot(path=(SHOTS if port == PORT else BEFORE) + '/home_%s.png' % tag)
        ctx.close()
        return g

    # ── 412×900 큰글씨(fresh·big) 전/후 ─────────────────────────────────────
    a412f = snap(412, 900, 'big', 'fresh', PORT, hnd); b412f = snap(412, 900, 'big', 'fresh', BPORT, bh)
    a412b = snap(412, 900, 'big', 'big', PORT, hnd); b412b = snap(412, 900, 'big', 'big', BPORT, bh)
    a412s = snap(412, 900, 'smart', 'fresh', PORT, hnd); b412s = snap(412, 900, 'smart', 'fresh', BPORT, bh)
    a360f = snap(360, 780, 'big', 'fresh', PORT, hnd); b360f = snap(360, 780, 'big', 'fresh', BPORT, bh)
    a360b = snap(360, 780, 'big', 'big', PORT, hnd); b360b = snap(360, 780, 'big', 'big', BPORT, bh)
    out['m'] = {'412_big_fresh': [metrics_slim(b412f), metrics_slim(a412f)], '412_big_big': [metrics_slim(b412b), metrics_slim(a412b)],
                '412_smart_fresh': [metrics_slim(b412s), metrics_slim(a412s)], '360_big_fresh': [metrics_slim(b360f), metrics_slim(a360f)],
                '360_big_big': [metrics_slim(b360b), metrics_slim(a360b)]}

    def M(k): return out['m'][k]
    # ①-1 실행선(손잡이) 상향 · 앱 높이 축소
    check('① 360×780 큰글씨 첫 화면(fresh) — 앱 높이 %d → %dpx (손잡이 바 %d → %d, ▲%dpx)' % (
            M('360_big_fresh')[0]['app']['h'], M('360_big_fresh')[1]['app']['h'], M('360_big_fresh')[0]['grab']['t'], M('360_big_fresh')[1]['grab']['t'],
            M('360_big_fresh')[0]['grab']['t'] - M('360_big_fresh')[1]['grab']['t']),
          M('360_big_fresh')[1]['app']['h'] == 316 and M('360_big_fresh')[0]['app']['h'] == 335 and M('360_big_fresh')[1]['grab']['t'] < M('360_big_fresh')[0]['grab']['t'],
          {'before': M('360_big_fresh')[0]['app'], 'after': M('360_big_fresh')[1]['app']})
    check('① 360×780 큰글씨 크게 보기(data-size=big, 실폰 캡처 상태) — 앱 %d → %dpx · 실행선 %d → %dpx (▲%dpx)' % (
            M('360_big_big')[0]['app']['h'], M('360_big_big')[1]['app']['h'], M('360_big_big')[0]['grab']['t'], M('360_big_big')[1]['grab']['t'],
            M('360_big_big')[0]['grab']['t'] - M('360_big_big')[1]['grab']['t']),
          M('360_big_big')[1]['app']['h'] == 421 and M('360_big_big')[0]['app']['h'] == 452 and M('360_big_big')[1]['size'] == 'big', {'before': M('360_big_big')[0]['app'], 'after': M('360_big_big')[1]['app']})
    check('① 412×900 큰글씨 첫 화면 — 앱 %d → %dpx · 실행선 %d → %dpx (▲%dpx)' % (
            M('412_big_fresh')[0]['app']['h'], M('412_big_fresh')[1]['app']['h'], M('412_big_fresh')[0]['grab']['t'], M('412_big_fresh')[1]['grab']['t'],
            M('412_big_fresh')[0]['grab']['t'] - M('412_big_fresh')[1]['grab']['t']),
          M('412_big_fresh')[1]['app']['h'] == 365 and M('412_big_fresh')[0]['app']['h'] == 387, {'before': M('412_big_fresh')[0]['app'], 'after': M('412_big_fresh')[1]['app']})
    check('① 412×900 큰글씨 크게 보기 — 앱 %d → %dpx · 실행선 %d → %dpx (▲%dpx)' % (
            M('412_big_big')[0]['app']['h'], M('412_big_big')[1]['app']['h'], M('412_big_big')[0]['grab']['t'], M('412_big_big')[1]['grab']['t'],
            M('412_big_big')[0]['grab']['t'] - M('412_big_big')[1]['grab']['t']),
          M('412_big_big')[1]['app']['h'] == 486 and M('412_big_big')[0]['app']['h'] == 522, {'before': M('412_big_big')[0]['app'], 'after': M('412_big_big')[1]['app']})
    # ①-2 위쪽 빈 여백 축소(스테이지 상단→카드 상단)
    for k, lim in (('360_big_fresh', 24), ('360_big_big', 30), ('412_big_fresh', 30), ('412_big_big', 50)):
        b, a = M(k)[0]['topBlank'], M(k)[1]['topBlank']
        check('① %s — 위쪽 빈 여백(스테이지 상단→카드 상단) %d → %dpx (▼%dpx)' % (k.replace('_', ' '), b, a, b - a),
              a is not None and b is not None and a < b and (b - a) >= 8, {'before': b, 'after': a})
    # ①-3 중앙 카드 확대 · 양옆 축소
    for k in ('412_big_fresh', '360_big_fresh', '360_big_big'):
        bc, ac = M(k)[0]['center'], M(k)[1]['center']; bs, as_ = M(k)[0]['sideL'], M(k)[1]['sideL']
        check('① %s — 중앙 카드 %dx%d → %dx%d (폭 +%d) · 양옆 카드 폭 %d → %d (축소) · 중앙>양옆' % (
                k.replace('_', ' '), bc['w'], bc['h'], ac['w'], ac['h'], ac['w'] - bc['w'], bs['w'], as_['w']),
              ac['w'] > bc['w'] and as_['w'] < bs['w'] and ac['w'] > as_['w'] and ac['h'] >= bc['h'] - 4,
              {'before_center': bc, 'after_center': ac, 'before_side': bs, 'after_side': as_})
    # ①-4 제목 높이·글자
    b0, a0 = M('412_big_fresh')[0], M('412_big_fresh')[1]
    b3, a3 = M('360_big_fresh')[0], M('360_big_fresh')[1]
    check('① 15장 제목 밴드 높이·글자 — 412 중앙 lb %s→%s · 제목 %s→%s · 부제 %s→%s / 360 중앙 lb %s→%s · 제목 %s→%s' % (
            b0['centerLb'], a0['centerLb'], b0['centerBFs'], a0['centerBFs'], b0['centerSpFs'], a0['centerSpFs'],
            b3['centerLb'], a3['centerLb'], b3['centerBFs'], a3['centerBFs']),
          a0['centerLb'] > b0['centerLb'] and a0['centerBFs'] != b0['centerBFs'] and a3['centerLb'] > b3['centerLb'] and a3['centerBFs'] != b3['centerBFs'],
          {'412': [b0['centerLb'], a0['centerLb']], '360': [b3['centerLb'], a3['centerLb']]})
    # ①-5 15장 전부 — 각 카드를 중앙에 놓고 제목·부제 잘림 0 (큰글씨 · 스마트 둘 다)
    def scan15(mode, tag):
        ctx, pg, errs = open_home(br, hnd, 360, 780, 'light', mode, ROOT, PORT)
        home_fresh(pg)
        seen = []; clips = []
        for i in range(20):
            pg.evaluate("(i)=>window.__talk.setPfIdx(i)", i)
            pg.wait_for_timeout(mode == 'big' and 500 or 500)
            cur = ev(pg, "()=>{ var c=document.querySelector('#pfDeck .tr-pf-card.is-c'); return c?c.getAttribute('data-pf'):null; }")
            if not cur or cur in seen: continue
            seen.append(cur)
            g = ev(pg, HOME_JS)
            c = [x for x in g['cards'] if 'is-c' in x['cls'].split()][0]
            sides = [x for x in g['cards'] if ('is-l' in x['cls'].split() or 'is-r' in x['cls'].split())]
            clips.append({'key': cur, 'bClip': c['bClip'], 'spClip': c['spClip'], 'lbClip': c['lbClip'], 'bFs': c['bFs'], 'spFs': c['spFs'], 'bTxt': c['bTxt'],
                          'lbH': (c['lb'] or {}).get('h'), 'sideClip': [s['bClip'] for s in sides], 'sideKeys': [s['key'] for s in sides]})
            if tag == 'big' and cur in ('cctv', 'scan', 'set:docs', 'ai'):
                pg.screenshot(path=SHOTS + '/card_%s_360.png' % cur.replace(':', '_'))
            if tag == 'smart' and cur in ('cctv', 'scan'):
                pg.screenshot(path=SHOTS + '/card_%s_360_smart.png' % cur.replace(':', '_'))
        ctx.close()
        return clips, errs
    clips, errs = scan15('big', 'big')
    bad = [c for c in clips if c['bClip'] or c['spClip'] or c['lbClip'] or any(c['sideClip'])]
    check('① 「15장」 전부 중앙 배치(360 큰글씨) — 카드 %d장 순회 · 제목/부제/밴드 잘림 0 (양옆 카드 포함) · 잘림 %d건' % (len(clips), len(bad)),
          len(clips) == 15 and len(bad) == 0 and [c['key'] for c in clips] == EXPECT_VISIBLE, bad[:3] or [c['key'] for c in clips])
    check('① 360 큰글씨 15장 중앙 제목 글자 크기 — 전 카드 %s · 부제 %s' % (sorted(set(c['bFs'] for c in clips)), sorted(set(c['spFs'] for c in clips))),
          all(c['bFs'] == '19.5px' for c in clips) and all(c['spFs'] == '13px' for c in clips), [c['bFs'] for c in clips][:3])
    clips_s, errs_s = scan15('smart', 'smart')
    bad_s = [c for c in clips_s if c['bClip'] or c['spClip'] or c['lbClip'] or any(c['sideClip'])]
    check('① 「15장」 전부 중앙 배치(360 스마트) — 카드 %d장 순회 · 잘림 %d건 · 제목 %s · 부제 %s' % (
            len(clips_s), len(bad_s), sorted(set(c['bFs'] for c in clips_s)), sorted(set(c['spFs'] for c in clips_s))),
          len(clips_s) == 15 and len(bad_s) == 0 and all(c['bFs'] == '17px' for c in clips_s), bad_s[:3] or [c['bFs'] for c in clips_s][:3])
    out['cards15'] = clips
    out['cards15_smart'] = clips_s
    out['errs_home'] = (errs + errs_s)[:3]
    

    # 다크 모드(412 큰글씨 fresh)
    ctx, pg, errs = open_home(br, hnd, 412, 900, 'dark', 'big', ROOT, PORT)
    home_fresh(pg); gdk = ev(pg, HOME_JS); pg.screenshot(path=SHOTS + '/home_412_dark.png'); ctx.close()
    out['dark'] = {'ox': gdk['ox'], 'lbBg': gdk['lbBg'], 'app': gdk['app'], 'center': [c for c in gdk['cards'] if 'is-c' in c['cls'].split()][0]['r']}
    check('① 412×900 다크 모드 — 가로 넘침 %d · 제목 밴드 배경 %s(다크) · 앱 높이 %d' % (gdk['ox'], gdk['lbBg'], gdk['app']['h']),
          gdk['ox'] == 0 and gdk['app']['h'] == 365, out['dark'])
    return out

# ══════════════════════════════════════════════════════════════════════════════
# C. gallery — 입력칸 왼쪽 [사진(갤러리)] · <label for> · 판독 파이프라인
# ══════════════════════════════════════════════════════════════════════════════
GAL_JS = r"""()=>{
 function T(e){ return e?(e.textContent||'').replace(/\s+/g,' ').trim():''; }
 var bubs=[].slice.call(document.querySelectorAll('#bubbles .tr-msg')).map(function(m){ return {cls:m.className, txt:T(m).slice(0,70), img:!!m.querySelector('img.tr-bub-img'), photo:!!m.querySelector('.tr-bub-photo'), grid:!!m.querySelector('.tr-bundle-grid'), gridN:m.querySelectorAll('.tr-bundle-th').length}; });
 var row=document.getElementById('attachRow'), th=document.getElementById('attachThumb'), gi=document.getElementById('chatGalleryInput');
 return {bubbles:bubs, n:bubs.length, pick:window.__talkGalleryPick||null, pickStart:window.__talkGalleryPickStart||null,
   attachHidden: row?row.hidden:null, attachSrc: th?String(th.getAttribute('src')||'').slice(0,22):null,
   arHidden: (document.getElementById('photoAr')||{}).hidden, arImg: !!((document.getElementById('photoArImg')||{}).src),
   bundleRes: window.__talkBundleResult?{count:window.__talkBundleResult.count}:null,
   inputValue: gi?gi.value:null, filesN: gi&&gi.files?gi.files.length:0};
}"""

def gallery_checks(br, out):
    print('\n=== C. 입력칸 왼쪽 [사진(갤러리)] — label for · 파일 선택 → 썸네일/사진 판독 파이프라인 ===', flush=True)
    g = {}
    VISION = {'ok': True, 'result': {'category': 'everyday', 'name': '장미', 'kind': '꽃·식물', 'features': ['빨간 꽃잎'], 'care': ['물주기'],
                                     'price_range': '1~3만 원', 'summary': '화분에 심긴 빨간 장미입니다.', 'suggestions': ['장미 키우는 법']}}
    BUNDLE = {'ok': True, 'result': {'category': 'everyday', 'summary': '사진 2장 묶음 — 빨간 장미와 파란 배경입니다.', 'features': ['빨간 꽃잎', '파란 배경'], 'name': '장미', 'kind': '꽃·식물', 'suggestions': ['장미']}}
    st = {}; h0 = VY.make_h(st)
    def h(route):
        u = route.request.url
        if 'rekka-ai-proxy.mokis6440.workers.dev' in u and '/api/vision' in u:
            body = route.request.post_data or ''
            st['vision'] = st.get('vision', 0) + 1
            st.setdefault('visionReq', []).append(len(body))
            r = BUNDLE if '"mode":"bundle"' in body or '"mode": "bundle"' in body else VISION
            route.fulfill(status=200, headers={'Access-Control-Allow-Origin': '*'}, content_type='application/json', body=json.dumps(r, ensure_ascii=False)); return
        h0(route)
    im1 = Image.new('RGB', (640, 480), (220, 40, 60)); im1.save(SHOTS + '/_test_photo1.png')
    im2 = Image.new('RGB', (640, 480), (40, 120, 220)); im2.save(SHOTS + '/_test_photo2.png')

    # before(412) 입력칸 캡처
    ctx, pg, _ = open_home(br, VY.make_h({}), 412, 900, 'light', 'big', BEFORE_ROOT, BPORT); home_fresh(pg)
    pg.screenshot(path=BEFORE + '/input_412_before.png'); ctx.close()

    ctx, pg, errs = open_home(br, h, 412, 900, 'light', 'big', ROOT, PORT); home_fresh(pg)
    gm = ev(pg, HOME_JS); g['m'] = metrics_slim(gm)
    gm0 = ev(pg, HOME_JS)
    gal, gi, ti, tr, mo, ks, ph = gm['gal'], gm['gi'], gm['ti'], gm['trans'], gm['more'], gm['ks'], gm['ph']
    check('② <label id="typeGalBtn" for="chatGalleryInput"> ↔ input.labels 연결 · 인라인 SVG · 화면에 보임',
          gal['tag'] == 'LABEL' and gal['forAttr'] == 'chatGalleryInput' and 'typeGalBtn' in gi['labels'] and gal['svg'] and gal['vis'], {'gal': gal, 'labels': gi['labels']})
    check('② input — type=file · accept=image/* · multiple · display=%s(≠none) · 위치 화면 밖 1px(opacity 0)' % gi['disp'],
          gi['type'] == 'file' and gi['accept'] == 'image/*' and gi['multiple'] is True and gi['disp'] != 'none', gi)
    check('② 412 큰글씨 — 왼쪽 [사진] 버튼 %s · 입력칸 안(왼쪽 가장자리) · 글씨 시작 전에 안 겹침 (버튼 right %d ≤ ti.left+padL %d)' % (gal['r'], gal['r']['r'], ti['l'] + int(gm['padL'])),
          gal['r']['l'] >= ti['l'] and gal['r']['r'] <= ti['l'] + gm['padL'] and gal['r']['r'] < gm['trans']['l'], {'gal': gal['r'], 'padL': gm['padL'], 'trans': gm['trans'], 'ti': ti})
    check('② 412 큰글씨 — 오른쪽 3버튼 [투명](%d)→[⋯](%d)→[🔊](%d) 그대로 · 겹침 0 · padR %d' % (tr['l'], mo['l'], ks['l'], gm['padR']),
          tr['r'] < mo['l'] and mo['r'] < ks['l'] and ks['r'] <= ti['r'] and gm['padR'] in (131, 140), {'trans': tr, 'more': mo, 'ks': ks})
    check('② 412 큰글씨 — 글자 영역 %d ≥ 타자기 안내문 %d · 안내문 잘림 %s' % (gm['textAreaW'], ph['w'], ph['clip']),
          gm['textAreaW'] >= ph['w'] + 6 and not ph['clip'], {'area': gm['textAreaW'], 'ph': ph})
    pg.screenshot(path=SHOTS + '/_g_412_before_pick.png')

    # ── 파일 선택 창: label 클릭 → filechooser ────────────────────────────
    fc = {}
    def on_fc(f):
        fc['opened'] = True
        try: f.set_files(SHOTS + '/_test_photo1.png')
        except Exception as e: fc['err'] = str(e)
    pg.on('filechooser', on_fc)
    pg.click('#typeGalBtn'); pg.wait_for_timeout(1000)
    mid = ev(pg, GAL_JS)
    g['mid'] = mid
    pg.wait_for_timeout(2300)
    s1 = ev(pg, GAL_JS); g['single'] = s1
    pg.screenshot(path=SHOTS + '/_g_412_ar_single.png')
    check('② [사진] 라벨 톡 → 파일 선택 창 열림(filechooser %s) · 1장 선택 → attach 썸네일(data:) → 사진 판독 파이프라인' % fc.get('opened'),
          fc.get('opened') is True and s1['pick'] and s1['pick']['n'] == 1 and 'data:image' in (s1['attachSrc'] or '') and st.get('vision', 0) == 1 and
          any(b['photo'] and b['img'] for b in s1['bubbles']) and any('판독' in b['txt'] for b in s1['bubbles']),
          {'fc': fc, 'pick': s1['pick'], 'vision': st.get('vision'), 'bubbles': [(b['cls'], b['txt'][:26], b['photo']) for b in s1['bubbles']]})
    check('② 1장 선택 — AR 사진 판독 집중 뷰 열림(arHidden %s) · 분석 글 표시' % s1['arHidden'], s1['arHidden'] is False and s1['arImg'] is True, '')
    pg.click('#photoArClose'); pg.wait_for_timeout(500)
    s1c = ev(pg, GAL_JS); g['single_closed'] = s1c
    pg.screenshot(path=SHOTS + '/_g_412_chat_single.png')
    check('② AR 닫기 → 채팅에 사진 말풍선(썸네일) + 레키 판독 답 말풍선 %d개' % s1c['n'],
          s1c['arHidden'] is True and any(b['photo'] for b in s1c['bubbles']) and any('판독' in b['txt'] for b in s1c['bubbles']), [(b['cls'], b['txt'][:24]) for b in s1c['bubbles']])
    # ── 여러 장 선택(multiple) → 묶음 판독 ────────────────────────────────
    pg.set_input_files('#chatGalleryInput', [SHOTS + '/_test_photo1.png', SHOTS + '/_test_photo2.png'])
    pg.wait_for_timeout(2600)
    s2 = ev(pg, GAL_JS); g['multi'] = s2
    pg.screenshot(path=SHOTS + '/_g_412_ar_multi.png')
    pg.click('#photoArClose'); pg.wait_for_timeout(400)
    pg.screenshot(path=SHOTS + '/_g_412_chat_multi.png')
    s2b = ev(pg, GAL_JS); g['multi_closed'] = s2b
    check('② 여러 장(multiple 2장) 선택 → 묶음 썸네일 그리드(%s장) + 종합 묶음 판독 · vision %d회' % (
            next((b['gridN'] for b in s2['bubbles'] if b['grid']), 0), st.get('vision', 0)),
          s2['pick'] and s2['pick']['n'] == 2 and any(b['grid'] and b['gridN'] == 2 for b in s2b['bubbles']) and st.get('vision', 0) == 2 and
          any('묶음 판독' in b['txt'] for b in s2b['bubbles']), {'pick': s2['pick'], 'vision': st.get('vision')})
    check('② 파일 선택 후 input.value 초기화(같은 사진 다시 선택 가능) · 페이지 오류 0', s2['inputValue'] == '' and len(errs) == 0, {'val': s2['inputValue'], 'errs': errs[:3]})
    # 360 큰글씨 입력칸 실측
    ctx, pg, errs2 = open_home(br, h, 360, 780, 'light', 'big', ROOT, PORT); home_fresh(pg)
    g3 = ev(pg, HOME_JS); g['m360'] = metrics_slim(g3)
    m3 = g['m360']
    check('② 360 큰글씨 — 버튼 right %d ≤ 글씨 시작 %d · 안내문 %d ≤ 글자영역 %d · 잘림 %s · padL %d padR %d' % (
            m3['gal']['r']['r'], g3['ti']['l'] + int(m3['padL']), m3['ph']['w'], m3['textAreaW'], m3['ph']['clip'], m3['padL'], m3['padR']),
          m3['gal']['r']['r'] <= g3['ti']['l'] + m3['padL'] and m3['textAreaW'] >= m3['ph']['w'] + 4 and not m3['ph']['clip'], m3)
    pg.screenshot(path=SHOTS + '/_g_360_fresh.png'); ctx.close()
    out['gallery'] = g
    return g

# ══════════════════════════════════════════════════════════════════════════════
# D. cctv — [+ 화면 추가] 4→6→7→8 · 16:9 · 2창/1창/4+1 · 탭 터치 반응
# ══════════════════════════════════════════════════════════════════════════════
CCTV_JS = r"""()=>{
 function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height)}; }
 function T(e){ return e?(e.textContent||'').replace(/\s+/g,' ').trim():''; }
 function cs(e,p){ if(!e) return null; var c=getComputedStyle(e); return c[p]; }
 var q=function(s){return document.querySelector(s)};
 var qa=function(s){return [].slice.call(document.querySelectorAll(s))};
 var room=q('#cctv-room'); var cells=qa('#cctv-room .rkc-rt');
 return {vw:innerWidth, vh:innerHeight, ox:document.documentElement.scrollWidth-innerWidth,
   sheet: q('#cctv-sheet')?{hidden:q('#cctv-sheet').hidden}:null,
   room: room?{wall:room.getAttribute('data-wall'), h:Math.round(room.getBoundingClientRect().height), sh:room.scrollHeight, ch:room.clientHeight, top:room.scrollTop, ov:cs(room,'overflowY'), cols:cs(room,'gridTemplateColumns'), n:cells.length}:null,
   cells: cells.map(function(c){ var b=c.getBoundingClientRect(); return {w:Math.round(b.width),h:Math.round(b.height),ratio:+((b.width||0)/(b.height||1)).toFixed(2), nm:T(c.querySelector('.rkc-rt-nm')), num:T(c.querySelector('.rkc-rt-num')), live:c.classList.contains('is-live')}; }),
   add: q('#rk814-add')?{r:R(q('#rk814-add')), txt:T(q('#rk814-add'))}:null,
   topTabs: qa('.rk782-tb').map(function(b){return {id:b.id, txt:T(b), on:b.classList.contains('on'), r:R(b)};}),
   x782: q('.rk782-x')?R(q('.rk782-x')):null,
   bnav: q('#cctv-bnav')?qa('#cctv-bnav .cnvb').map(function(b){return {id:b.id, txt:T(b), r:R(b)};}):null,
   duo: qa('#cctv-duotoggle button').map(function(b){return {id:b.id, txt:T(b), on:b.getAttribute('aria-pressed')};}),
   roomState: window.rkRoomState?window.rkRoomState():null,
   addLog: window.__rkRoom814add||null,
   toast: T(q('#cctv-toast')||q('.cctv-toast')||q('#cctvToast')),
   page: (function(){ var p=q('#cctv-pane1'); return p?(p.hidden?'hidden':'pane1'):null; })()
 };
}"""

def cctv_open(pg):
    pg.evaluate("()=>{ try{ window.__talk.state.lastActivity=0; window.__talk.applySize('big'); window.__talk.openGenuineCctv(''); }catch(e){} }")
    ok = wait(pg, "()=>!!(document.querySelector('#cctv-sheet') && !document.querySelector('#cctv-sheet').hidden && document.querySelectorAll('#cctv-room .rkc-rt').length>0)", tries=40, step=500)
    pg.wait_for_timeout(2300)
    return ok

def cctv_checks(br, out):
    print('\n=== D. 도로 CCTV — [+ 화면 추가] 4→6→7→8 실제 칸 추가 · 16:9 · 2창/1창/4+1 · 탭 터치 반응 ===', flush=True)
    g = {}
    st = {}; hnd = VF.make_h(st)
    # before(v815z) — 4칸 → +화면추가(6칸, 찌그러짐) → 한 번 더(무반응)
    ctxb, pgb, _ = open_home(br, VF.make_h({}), 360, 780, 'light', 'big', BEFORE_ROOT, BPORT)
    if cctv_open(pgb):
        pgb.screenshot(path=BEFORE + '/cctv_360_4wall.png')
        bb = pgb.evaluate(CCTV_JS)
        pgb.click('#rk814-add'); pgb.wait_for_timeout(1600)
        pgb.screenshot(path=BEFORE + '/cctv_360_6wall_squish.png')
        b6 = pgb.evaluate(CCTV_JS)
        pgb.click('#rk814-add'); pgb.wait_for_timeout(1200)
        b7 = pgb.evaluate(CCTV_JS)
        g['before'] = {'n4': bb['room']['n'], 'n6': b6['room']['n'], 'n7after2ndclick': b7['room']['n'], 'r6': b6['cells'][:1], 'addLog': b7['addLog']}
        check('③ (전 v815z) 6칸 후 [+ 화면 추가] 무반응 확인 — 4→6→다시 눌러도 %d칸 · 칸 비율 %s (찌그러짐)' % (b7['room']['n'], (b6['cells'][0] if b6['cells'] else {}).get('ratio')),
              b7['room']['n'] == 6, g['before'])
    ctxb.close()

    ctx, pg, errs = open_home(br, hnd, 360, 780, 'light', 'big', ROOT, PORT)
    ok = cctv_open(pg)
    check('④ 도로 CCTV 열림(4+1)', ok, '')
    c0 = pg.evaluate(CCTV_JS)
    pg.screenshot(path=SHOTS + '/_cctv_360_4wall.png')
    check('③ 시작 — 4+1 4칸(2×2) · 상단 [모니터/2-1 목록/2-2 설명서] 3탭 · 하단 5버튼 [4채널/+화면/채팅/홈/뒤로] · [+ 화면 추가] 버튼 보임',
          c0['room']['n'] == 4 and [t['txt'] for t in c0['topTabs']] == ['모니터', '2-1 목록', '2-2 설명서'] and c0['bnav'] and len(c0['bnav']) == 5 and c0['add'] is not None,
          {'n': c0['room']['n'], 'tabs': [t['txt'] for t in c0['topTabs']], 'bnav': [b['txt'] for b in (c0['bnav'] or [])]})
    # 1) 실제 좌표 톡(+ 화면 추가) → 6칸
    box = c0['add']['r']; pg.mouse.click(box['l'] + box['w'] / 2, box['t'] + box['h'] / 2); pg.wait_for_timeout(1600)
    c6 = pg.evaluate(CCTV_JS); pg.screenshot(path=SHOTS + '/_cctv_360_6wall.png')
    # 2) 한 번 더 → 7칸
    pg.mouse.click(box['l'] + box['w'] / 2, box['t'] + box['h'] / 2); pg.wait_for_timeout(1600)
    c7 = pg.evaluate(CCTV_JS); pg.screenshot(path=SHOTS + '/_cctv_360_7wall.png')
    # 3) 한 번 더 → 8칸
    pg.mouse.click(box['l'] + box['w'] / 2, box['t'] + box['h'] / 2); pg.wait_for_timeout(1600)
    c8 = pg.evaluate(CCTV_JS); pg.screenshot(path=SHOTS + '/_cctv_360_8wall.png')
    g['after'] = {'4': c0, '6': c6, '7': c7, '8': c8}
    check('③ [+ 화면 추가] 톡 → 칸 수 4 → %d → %d → %d 실제 증가 (data-wall %s→%s→%s→%s)' % (c6['room']['n'], c7['room']['n'], c8['room']['n'], c0['room']['wall'], c6['room']['wall'], c7['room']['wall'], c8['room']['wall']),
          c6['room']['n'] == 6 and c7['room']['n'] == 7 and c8['room']['n'] == 8 and c7['room']['wall'] == '7' and c8['room']['wall'] == '8', {'n': [c0['room']['n'], c6['room']['n'], c7['room']['n'], c8['room']['n']]})
    for k, cc in (('6', c6), ('7', c7), ('8', c8)):
        rs = [x['ratio'] for x in cc['cells']]
        check('③ %s칸 — 전 칸 16:9 비율 유지(비율 %s) · 2열 그리드 · 칸 수 %d = 셀 수 %d' % (k, rs, cc['room']['n'], len(cc['cells'])),
              len(cc['cells']) == int(k) and all(1.7 <= r <= 1.86 for r in rs) and len(cc['room']['cols'].split()) == 2, rs)
    check('③ 7·8칸 — 새 칸에 CCTV 배정(빈칸 0 · 풀 8곳 소진) · 스크롤 컨테이너(max 30vh=%dpx) · 칸 1개 크기 %dx%d' % (
            c8['room']['ch'], c8['cells'][0]['w'], c8['cells'][0]['h']),
          all(x['nm'] and x['nm'] != '—' for x in c8['cells']) and c8['room']['ov'] == 'auto' and c8['room']['sh'] > c8['room']['ch'] and
          c8['cells'][0]['w'] >= 150 and c8['cells'][0]['h'] >= 85, {'nm': [x['nm'] for x in c8['cells']], 'room': c8['room']})
    check('③ 새 칸이 보이도록 아래로 스크롤됨(scrollTop %d) · 추가 기록 %s' % (c8['room']['top'], c8['addLog']),
          c8['room']['top'] > 0 and c8['addLog'] and c8['addLog']['n'] == 8, c8['addLog'])
    # 4) 1창·2창·4+1 토글 — 충돌 없음 · 4+1 복귀 시 8칸 유지
    ev(pg, "()=>{ var b=document.getElementById('cctv-duo-off'); if(b) b.click(); }"); pg.wait_for_timeout(900)
    d1 = pg.evaluate(CCTV_JS)
    ev(pg, "()=>{ var b=document.getElementById('cctv-duo-on'); if(b) b.click(); }"); pg.wait_for_timeout(900)
    d2 = pg.evaluate(CCTV_JS)
    ev(pg, "()=>{ var b=document.getElementById('cctv-room-on'); if(b) b.click(); }"); pg.wait_for_timeout(1200)  # 4+1 다시 켜기
    d4 = pg.evaluate(CCTV_JS); pg.screenshot(path=SHOTS + '/_cctv_360_8wall_after_toggle.png')
    g['toggles'] = {'1창': d1['duo'], '2창': d2['duo'], '4+1 on': d4['room']['n'], 'roomOn': d4['roomState']['on'], 'onDup': d4['duo']}
    check('③ [1창]·[2창]·[4+1] 토글｜충돌 없음 — 1창/2창 눌러도 페이지 유지(ox %d) · 4+1 다시 켜면 %d칸 유지(4+1 보기로 복귀)' % (d2['ox'], d4['room']['n']),
          d2['ox'] == 0 and d1['duo'][1]['on'] == 'true' and d2['duo'][0]['on'] == 'true' and d4['room']['n'] == 8 and d4['roomState']['on'] == 1 and d4['duo'][2]['on'] == 'true', g['toggles'])
    # 5) 탭 터치 반응(:active/.rk-act) — pointerdown 즉시 scale(.95) + 필터
    react = {}
    def press(sel):
        pg.evaluate("""(sel)=>{ var el=document.querySelector(sel); if(!el) return; var r=el.getBoundingClientRect(); window.__actProbeW = r.width; el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerId:1,pointerType:'touch',clientX:r.left+r.width/2,clientY:r.top+r.height/2})); }""", sel)
        pg.wait_for_timeout(130)
        r2 = pg.evaluate("""(sel)=>{ var el=document.querySelector(sel); if(!el) return null; var c=getComputedStyle(el); var w2=el.getBoundingClientRect().width; var bw=window.__actProbeW||w2; return {has: el.classList.contains('rk-act'), tr:c.transform, filter:c.filter, before:Math.round(bw), after:Math.round(w2), scale:+(w2/(bw||1)).toFixed(3)}; }""", sel)
        pg.evaluate("()=>document.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1,pointerType:'touch'}))")
        pg.wait_for_timeout(240)
        r3 = pg.evaluate("(sel)=>{ var el=document.querySelector(sel); return el?el.classList.contains('rk-act'):null; }", sel)
        return {'down': r2, 'afterUp': r3} if r2 else None
    for nm, sel in (('모니터 탭', '#cctv-tb782-1'), ('2-1 목록 탭', '#cctv-tb782-2'), ('2-2 설명서 탭', '#cctv-tb782-3'), ('닫기 버튼', '.rk782-x'),
                    ('＋ 화면 추가', '#rk814-add'), ('하단 ＋화면', '#cnvb-add'), ('하단 4채널', '#cnvb-tv'), ('2창', '#cctv-duo-on'), ('새로고침', '#rk814-refresh')):
        r = press(sel)
        if r is None: react[nm] = None; continue
        react[nm] = r
    g['react'] = react
    # 스크린샷: 2-1 목록 탭 누른 순간(.rk-act)
    pg.evaluate("()=>{ var el=document.querySelector('#cctv-tb782-2'); var r=el.getBoundingClientRect(); el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerId:2,pointerType:'touch',clientX:r.left+10,clientY:r.top+10})); }")
    pg.wait_for_timeout(120)
    pg.screenshot(path=SHOTS + '/_cctv_360_tab_pressed.png')
    pr2 = pg.evaluate("()=>{ var el=document.querySelector('#cctv-tb782-2'); var c=getComputedStyle(el); return {cls:el.className, tr:c.transform, filter:c.filter, bg:c.backgroundImage.slice(0,60)}; }")
    pg.evaluate("()=>document.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:2,pointerType:'touch'}))")
    pg.wait_for_timeout(200)
    pg.click('#cctv-tb782-2'); pg.wait_for_timeout(900)
    pg.screenshot(path=SHOTS + '/_cctv_360_pane_list.png')
    pg.click('#cctv-tb782-3'); pg.wait_for_timeout(900)
    pg.screenshot(path=SHOTS + '/_cctv_360_pane_manual.png')
    pane = pg.evaluate("()=>({p2: !document.getElementById('cctv-pane2').hidden || document.getElementById('cctv-pane2').classList.contains('on'), p3: !document.getElementById('cctv-pane3').hidden || document.getElementById('cctv-pane3').classList.contains('on'), t3on: document.getElementById('cctv-tb782-3').classList.contains('on')})")
    g['pressShot'] = pr2; g['pane'] = pane
    bad = [k for k, v in react.items() if not v or not v['down']['has'] or not ('0.95' in (v['down']['tr'] or '')) or v['afterUp'] is True]
    check('④ 탭·버튼 터치 즉시 반응 — 9곳 전부 pointerdown 순간 .rk-act + scale .95(행렬 %s) + 필터 · 뗀 뒤 해제 (미반응 %s)' % (
            next((v['down']['tr'] for v in react.values() if v and v['down']), ''), bad),
          len(bad) == 0, {k: (v['down']['tr'], v['down']['filter'][:28]) if v else None for k, v in react.items()})
    check('④ 2-2 설명서 탭 전환 동작 · 2-1 목록 탭 전환 동작(클릭 정상 · 터치 반응과 무충돌) · 눌린 순간 배경 하이라이트',
          pane['t3on'] is True and 'matrix(0.95' in (pr2['tr'] or '') and 'brightness' in (pr2['filter'] or ''), {'pane': pane, 'press': pr2})
    check('④ 도로 CCTV 페이지 오류 0', len(errs) == 0, errs[:3])
    g['errs'] = errs[:3]
    out['cctv'] = g
    ctx.close()
    return g

# ══════════════════════════════════════════════════════════════════════════════
# E. layout — 6규격 × (큰글씨·스마트) + 다크
# ══════════════════════════════════════════════════════════════════════════════
def layout_checks(br, out):
    print('\n=== E. 6규격(360·412·674·841·1280·1920) × 큰글씨/스마트 + 다크 ===', flush=True)
    st = {}; hnd = VY.make_h(st)
    res = {}
    for (w, h) in VPS:
        r = {}
        for mode in ('big', 'smart'):
            ctx, pg, errs = open_home(br, hnd, w, h, 'light', mode, ROOT, PORT); home_fresh(pg)
            g = ev(pg, HOME_JS)
            cc = [c for c in g['cards'] if 'is-c' in c['cls'].split()][0]
            sides = [c for c in g['cards'] if ('is-l' in c['cls'].split() or 'is-r' in c['cls'].split())]
            gal, ti, tw, tr, mo, ks = g['gal'], g['ti'], g['tw'], g['trans'], g['more'], g['ks']
            gapL = gal['r']['l'] - ti['l']
            overlapL = not (gal['r']['r'] <= ti['l'] + g['padL'] + 1)
            overlapR = not (tr['r'] < mo['l'] and mo['r'] < ks['l'] and ks['r'] <= ti['r'] + 1)
            r[mode] = {'ox': g['ox'], 'app': g['app']['h'], 'grab': g['grab']['t'], 'center': cc['r'], 'centerB': cc['bFs'], 'centerSp': cc.get('spFs'), 'lb': (cc['lb'] or {}).get('h'),
                       'clip': bool(cc['bClip'] or cc['spClip'] or cc['lbClip']), 'sideClip': [s['bClip'] for s in sides], 'sideW': [s['r']['w'] for s in sides],
                       'padL': g['padL'], 'padR': g['padR'], 'textAreaW': g['textAreaW'], 'phW': g['ph']['w'], 'phClip': g['ph']['clip'],
                       'galL': gal['r']['l'], 'galR': gal['r']['r'], 'tiL': ti['l'], 'tiR': ti['r'], 'trL': tr['l'], 'ksR': ks['r'],
                       'overlapL': overlapL, 'overlapR': overlapR, 'txtClip': bool(g['textAreaW'] and g['ph']['w'] and g['textAreaW'] < g['ph']['w'] - 1),
                       'nCards': g['nCards'], 'errs': errs[:2]}
            if mode == 'big' and w in (674, 841, 1280, 1920):
                pg.screenshot(path=SHOTS + '/_home_%dx%d_big.png' % (w, h))
            if mode == 'smart' and w in (360, 412):
                pg.screenshot(path=SHOTS + '/_home_%dx%d_smart.png' % (w, h))
            ctx.close()
        res['%dx%d' % (w, h)] = r
    # 다크(412)
    ctx, pg, errs = open_home(br, hnd, 412, 900, 'dark', 'big', ROOT, PORT); home_fresh(pg)
    gd = ev(pg, HOME_JS); ctx.close()
    dk = {'ox': gd['ox'], 'lbBg': gd['lbBg'], 'app': gd['app']['h']}
    res['dark_412'] = dk
    out['layout'] = res
    for (w, h) in VPS:
        r = res['%dx%d' % (w, h)]
        for mode in ('big', 'smart'):
            x = r[mode]
            ok = (x['ox'] == 0 and not x['clip'] and not any(x['sideClip']) and not x['overlapL'] and not x['overlapR'] and not x['txtClip']
                  and x['textAreaW'] >= x['phW'] + 4 and x['app'] > 200 and x['nCards'] == 5)
            check('E %dx%d %s — 넘침 %d · 앱 %d · 중앙카드 %dx%d · 제목 %s · 잘림 %s · 갤러리겹침 %s · 오른쪽겹침 %s · 글자영역 %d≥%d · padL %d padR %d' % (
                    w, h, mode, x['ox'], x['app'], x['center']['w'], x['center']['h'], x['centerB'], x['clip'], x['overlapL'], x['overlapR'], x['textAreaW'], x['phW'], x['padL'], x['padR']), ok, x)
    check('E 412 다크 — 넘침 %d · 제목밴드 %s' % (dk['ox'], dk['lbBg']), dk['ox'] == 0 and dk['lbBg'] != '', dk)
    return res

# ══════════════════════════════════════════════════════════════════════════════
# F. compose shots
# ══════════════════════════════════════════════════════════════════════════════
def compose_shots(out):
    print('\n=== F. 미리보기 캡처 01~06 구성 ===', flush=True)
    from PIL import ImageFont
    try: _head = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h'], text=True).strip()
    except Exception: _head = '?'
    FOOT = (('실서버 배포 LIVE 검증 · 커밋 %s · worker.js·fleet_worker.js 무수정 · 검증 work/wt-v804/verify_v816a.py' % _head) if LIVE
            else '커밋·푸시·실서버 배포 0건 (HEAD 8c6466d 유지 · 로컬 미리보기 전용) · 검증 work/wt-v804/verify_v816a.py')
    FOOT_PLAIN = (('실서버 배포 LIVE 검증 · 커밋 %s · worker.js·fleet_worker.js 무수정' % _head) if LIVE
            else '커밋·푸시·실서버 배포 0건 (HEAD 8c6466d 유지 · 로컬 미리보기 전용)')
    bg = (244, 248, 252); ink = (16, 32, 48); blue = (14, 96, 168); green = (4, 120, 72); red = (190, 30, 40); orange = (168, 90, 8); purple = (94, 54, 170)
    f1 = ImageFont.truetype(FONT900, 19); f2 = ImageFont.truetype(FONT900, 15); f3 = ImageFont.truetype(FONT700, 13); f4 = ImageFont.truetype(FONT700, 11.5)
    def _wrap(dr, xy, text, font, fill, maxw, lh=1.35):
        x, y = xy; line = ''
        for ch in str(text):
            if ch == '\n': dr.text((x, y), line, font=font, fill=fill); y += int(font.size * lh); line = ''; continue
            t2 = line + ch
            if dr.textlength(t2, font=font) > maxw and line: dr.text((x, y), line, font=font, fill=fill); y += int(font.size * lh); line = ch
            else: line = t2
        if line: dr.text((x, y), line, font=font, fill=fill); y += int(font.size * lh)
        return y
    def crop2(path, box, scale=2):
        im = Image.open(path).crop(box); return im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS)
    def P(p): return Image.open(p)
    out_shots = {}
    m = out['home']['m']

    # ── 01 홈화면 전/후 비교 — 412×900 ────────────────────────────────────
    try:
        pad = 12; colw = 412; gap = 14; W = pad * 2 + colw * 2 + gap
        H = 2500
        sh = Image.new('RGB', (W, H), bg); dr = ImageDraw.Draw(sh)
        y = _wrap(dr, (pad, 8), '① 홈 시작 화면 — 상단 빈 여백 축소 · 실행선(3단 발광 손잡이 바) 상향 · 중앙 카드 확대 / 양옆 축소 · 15장 제목 확대 (412×900 큰글씨)', f1, blue, W - pad * 2) + 4
        y = _wrap(dr, (pad, y), '전 v815z: 앱 387px(43%) · 위쪽 빈 여백 큼 · 중앙 카드 160×224 · 양옆 160폭 · 제목 19.5/12.5px', f3, red, W - pad * 2)
        y = _wrap(dr, (pad, y), '후 v816a: 앱 365px(40.5%%) · 실행선 ▲22px · 위쪽 여백 57→%spx · 중앙 카드 %d×%d · 양옆 %d폭(축소) · 제목 %s/%spx · 잘림 0' % (
            m['412_big_fresh'][1]['topBlank'], m['412_big_fresh'][1]['center']['w'], m['412_big_fresh'][1]['center']['h'],
            m['412_big_fresh'][1]['sideL']['w'], m['412_big_fresh'][1]['centerBFs'], m['412_big_fresh'][1]['centerSpFs']), f3, green, W - pad * 2)
        y += 2
        capb = _wrap(dr, (pad, y), '전 v815z (412×900 · 첫 화면 fresh)', f3, red, colw - 4)
        capa = _wrap(dr, (pad + colw + gap, y), '후 v816a (412×900 · 첫 화면 fresh)', f3, green, colw - 4)
        y = max(capb, capa) + 4
        sh.paste(P(BEFORE + '/home_before_412x900_big_fresh.png'), (pad, y))
        sh.paste(P(SHOTS + '/home_after_412x900_big_fresh.png'), (pad + colw + gap, y))
        y += 900 + 10
        # 360×780 크게 보기(data-size=big — 실폰 캡처 상태) 전/후
        y = _wrap(dr, (pad, y), '실폰 캡처 상태(360×780 · 크게 보기 data-size=big 58%%): 전 앱 452px · 실행선 467 · 위쪽 여백 %s → 후 앱 421px(54%%) · 실행선 436 · 위쪽 여백 %s' % (
            m['360_big_big'][0]['topBlank'], m['360_big_big'][1]['topBlank']), f3, ink, W - pad * 2)
        y += 2
        sh.paste(P(BEFORE + '/home_before_360x780_big_big.png'), (pad, y))
        sh.paste(P(SHOTS + '/home_after_360x780_big_big.png'), (pad + colw + gap, y))
        y += 780 + 10
        # 확대 — 제목 밴드 + 위 여백 (전/후 ×1.5)
        zA = crop2(BEFORE + '/home_before_412x900_big_fresh.png', (60, 60, 352, 350), 1.3)
        zB = crop2(SHOTS + '/home_after_412x900_big_fresh.png', (60, 60, 352, 350), 1.3)
        h1 = _wrap(dr, (pad, y), '확대 전 v815z — 위쪽 빈 여백 · 제목 밴드 48px', f3, red, zA.width)
        h2 = _wrap(dr, (pad + zA.width + 14, y), '확대 후 v816a — 여백 축소 · 제목 밴드 %spx · 글자 확대(잘림 0)' % m['412_big_fresh'][1]['centerLb'], f3, green, zB.width)
        zy = max(h1, h2) + 4
        sh.paste(zA, (pad, zy)); sh.paste(zB, (pad + zA.width + 14, zy))
        y = zy + max(zA.height, zB.height) + 8
        y = _wrap(dr, (pad, y), '실측 412 큰글씨 fresh — 앱 %d→%d · 실행선 %d→%d(A▲%d) · 위 여백 %s→%s · 중앙 %dx%d→%dx%d · 양옆폭 %d→%d · 중앙lb %s→%s · 제목 %s→%s · 부제 %s→%s' % (
            m['412_big_fresh'][0]['app']['h'], m['412_big_fresh'][1]['app']['h'], m['412_big_fresh'][0]['grab']['t'], m['412_big_fresh'][1]['grab']['t'],
            m['412_big_fresh'][0]['grab']['t'] - m['412_big_fresh'][1]['grab']['t'], m['412_big_fresh'][0]['topBlank'], m['412_big_fresh'][1]['topBlank'],
            m['412_big_fresh'][0]['center']['w'], m['412_big_fresh'][0]['center']['h'], m['412_big_fresh'][1]['center']['w'], m['412_big_fresh'][1]['center']['h'],
            m['412_big_fresh'][0]['sideL']['w'], m['412_big_fresh'][1]['sideL']['w'], m['412_big_fresh'][0]['centerLb'], m['412_big_fresh'][1]['centerLb'],
            m['412_big_fresh'][0]['centerBFs'], m['412_big_fresh'][1]['centerBFs'], m['412_big_fresh'][0]['centerSpFs'], m['412_big_fresh'][1]['centerSpFs']), f4, ink, W - pad * 2)
        y = _wrap(dr, (pad, y + 2), '360 큰글씨 fresh — 앱 %d→%d · 실행선 %d→%d · 위 여백 %s→%s · 중앙 %dx%d→%dx%d · 양옆폭 %d→%d · 중앙lb %s→%s' % (
            m['360_big_fresh'][0]['app']['h'], m['360_big_fresh'][1]['app']['h'], m['360_big_fresh'][0]['grab']['t'], m['360_big_fresh'][1]['grab']['t'],
            m['360_big_fresh'][0]['topBlank'], m['360_big_fresh'][1]['topBlank'], m['360_big_fresh'][0]['center']['w'], m['360_big_fresh'][0]['center']['h'],
            m['360_big_fresh'][1]['center']['w'], m['360_big_fresh'][1]['center']['h'], m['360_big_fresh'][0]['sideL']['w'], m['360_big_fresh'][1]['sideL']['w'],
            m['360_big_fresh'][0]['centerLb'], m['360_big_fresh'][1]['centerLb']), f4, ink, W - pad * 2)
        y = _wrap(dr, (pad, y + 2), FOOT, f4, blue, W - pad * 2)
        sh = sh.crop((0, 0, W, y + 8)); out_shots['01'] = PREV + '/01_홈화면_전후비교_위젯상향_중앙확대_412x900.png'; sh.save(out_shots['01'])
    except Exception as ex: print('compose01 err', ex, flush=True)

    # ── 02 입력칸 [사진] 버튼 + 선택 동작 ─────────────────────────────────
    try:
        pad = 12; colw = 412; gap = 14; W = pad * 2 + colw * 4 + gap * 3
        sh = Image.new('RGB', (W, 2300), bg); dr = ImageDraw.Draw(sh)
        gm = out['gallery']['m']; g3 = out['gallery'].get('m360', {})
        y = _wrap(dr, (pad, 8), '② 입력칸 왼쪽 [사진(갤러리)] 버튼 — <label for> 파일 선택 → 썸네일 → 레키 사진 판독 파이프라인 (412×900 · 큰글씨)', f1, blue, W - pad * 2) + 4
        y = _wrap(dr, (pad, y), '왼쪽에 인라인 SVG 사진 아이콘 버튼(<label id="typeGalBtn" for="chatGalleryInput"> · display:none+JS.click 금지) · 오른쪽 [투명]·[⋯]·[소리] 그대로 · 글씨 안 겹침', f3, green, W - pad * 2)
        y = _wrap(dr, (pad, y), '412 큰글씨: padL %spx padding-left · padR %spx · 글자영역 %s ≥ 안내문 %s · 360 큰글씨: padL %spx padR %spx · 글자영역 %s ≥ 안내문 %s' % (
            gm['padL'], gm['padR'], gm['textAreaW'], gm['ph']['w'], g3.get('padL'), g3.get('padR'), g3.get('textAreaW'), (g3.get('ph') or {}).get('w')), f3, ink, W - pad * 2)
        y += 2
        caps = [
            (SHOTS + '/_g_412_before_pick.png', '① 홈 412 — 입력칸 왼쪽 [사진] 버튼(글씨·오른쪽 3버튼 겹침 0)', green),
            (SHOTS + '/_g_412_ar_single.png', '② [사진] 톡 → 앨범에서 1장 선택 → 레키 판독(AR 사진 판독 집중 뷰) · 판독 글', green),
            (SHOTS + '/_g_412_chat_single.png', '③ AR 닫기 → 채팅에 사진 썸네일 말풍선 + 레키 판독 답', green),
            (SHOTS + '/_g_412_chat_multi.png', '④ 여러 장(2장) 선택 → 묶음 썸네일 그리드 + 종합 묶음 판독', purple),
        ]
        cmax = 0
        for i, (p, cap, c) in enumerate(caps):
            xx = pad + i * (colw + gap); hh = _wrap(dr, (xx + 2, y), cap, f3, c, colw - 4); cmax = max(cmax, hh - y)
        y2 = y + cmax + 4
        for i, (p, cap, c) in enumerate(caps):
            xx = pad + i * (colw + gap)
            im = P(p)
            if im.width != 412: im = im.resize((412, int(im.height * 412 / im.width)), Image.LANCZOS)
            sh.paste(im, (xx, y2))
        y = y2 + 900 + 10
        # 확대 — 입력칸 전/후(x1.6)
        zA = crop2(BEFORE + '/input_412_before.png', (0, 780, 412, 856), 1.35)
        zB = crop2(SHOTS + '/_g_412_before_pick.png', (0, 780, 412, 856), 1.35)
        zC = crop2(SHOTS + '/_g_360_fresh.png', (0, 664, 360, 736), 1.35)
        y3 = 0; xx = pad
        for im, cap, c in ((zA, '전 v815z — 입력칸 왼쪽 빈칸(글씨가 바로 시작)', red), (zB, '후 v816a 412 — [사진] 버튼 + 글씨 44px 여백 + [투명][⋯][소리]', green), (zC, '후 v816a 360 — 30px [사진] 버튼 · padL 38 · 안내문 잘림 0', green)):
            hh = _wrap(dr, (xx + 2, y), cap, f3, c, im.width - 4); y3 = max(y3, hh); xx += im.width + 14
        xx = pad
        for im, cap, c in ((zA, '', red), (zB, '', green), (zC, '', green)):
            sh.paste(im, (xx, y3 + 4)); xx += im.width + 14
        y = y3 + 4 + max(zA.height, zB.height, zC.height) + 8
        gl = out['gallery']
        y = _wrap(dr, (pad, y), '실측 — label[for="chatGalleryInput"] → 파일 선택 창 열림 %s · 1장: pick %s · vision %s회 · 사진 말풍선+판독 답 · 여러 장(2장): 묶음 그리드 2 + 묶음 판독 결과 %s' % (
            gl['single']['pick'] is not None, gl['single']['pick'], 1 if gl['single']['pick'] else 0, gl.get('multi', {}).get('bundleRes')), f4, ink, W - pad * 2)
        y = _wrap(dr, (pad, y + 2), '※ 기존 만능 카메라 앨범 선택과 같은 «사진 판독 파이프라인»(analyzeShot/analyzeBundle · /api/vision) — 썸네일은 #attachThumb + 채팅 사진 말풍선으로 표시', f4, ink, W - pad * 2)
        y = _wrap(dr, (pad, y + 2), FOOT_PLAIN, f4, blue, W - pad * 2)
        sh = sh.crop((0, 0, W, y + 8)); out_shots['02'] = PREV + '/02_입력칸_갤러리사진버튼_및_선택동작_412x900.png'; sh.save(out_shots['02'])
    except Exception as ex: print('compose02 err', ex, flush=True)

    # ── 03 15장 위젯 제목 높이 + 다크모드 ────────────────────────────────
    try:
        pad = 12; colw = 412; gap = 14; W = pad * 2 + colw * 4 + gap * 3
        sh = Image.new('RGB', (W, 2300), bg); dr = ImageDraw.Draw(sh)
        y = _wrap(dr, (pad, 8), '③ 15장 위젯 카드 — 하단 흰 제목 영역 높이·글자 크기·줄 간격 확대 (제목 잘림 0) · 다크 모드 (412×900 · 360×780)', f1, blue, W - pad * 2) + 4
        cards15 = out['home']['cards15']
        y = _wrap(dr, (pad, y), '15장 전부 중앙 배치 순회 — 제목 19.5px(360 큰글씨) · 부제 13px · 밴드 패딩 6~7px · 2줄 허용(keep-all · line-clamp 2) · 잘림 %d건 (제목·부제·밴드·양옆 포함)' % sum(1 for c in cards15 if c['bClip'] or c['spClip'] or c['lbClip']), f3, green, W - pad * 2)
        y += 2
        cc = [c for c in out['home']['cards15'] if c['key'] == 'cctv'][0]
        caps = [
            (SHOTS + '/home_412_dark.png', '① 412×900 다크 모드 — 제목 밴드 다크(#12253a) · 글자 밝게 · 잘림 0', purple),
            (SHOTS + '/card_cctv_360.png', '② «전국고속도로 국도 CCTV» 중앙 — 긴 제목 2줄(잘림 0 · 글자 %s)' % cc['bFs'], green),
            (SHOTS + '/card_scan_360.png', '③ «자동인식 카메라» 중앙 — 제목·부제 2줄 + 하단 안내줄', green),
            (SHOTS + '/card_ai_360.png', '④ «공지사항 TV» 중앙 — 제목 19.5px · 부제 13px (긴급특보 · 업데이트안내)', green),
        ]
        cmax = 0
        for i, (p, cap, c) in enumerate(caps):
            xx = pad + i * (colw + gap); hh = _wrap(dr, (xx + 2, y), cap, f3, c, colw - 4); cmax = max(cmax, hh - y)
        y2 = y + cmax + 4
        for i, (p, cap, c) in enumerate(caps):
            im = P(p)
            if im.width != colw: im = im.resize((colw, int(im.height * colw / im.width)), Image.LANCZOS)
            sh.paste(im, (pad + i * (colw + gap), y2))
        y = y2 + 900 + 10
        # 15장 표
        dr.text((pad, y), '15장 카드 제목 실측 (360×780 큰글씨 · 각 카드 중앙) — 제목 크기 · 밴드 높이 · 잘림', font=f2, fill=blue); y += 24
        xs = [pad, pad + 46, pad + 250, pad + 400, pad + 480, pad + 600, pad + 780, pad + 900]
        for x, hh in zip(xs, ['#', '카드', '제목', '제목px', '밴드px', '부제px', '제목잘림', '결과']):
            dr.text((x, y), hh, font=f3, fill=blue)
        y += 20
        for i, c in enumerate(cards15):
            okc = not (c['bClip'] or c['spClip'] or c['lbClip'])
            cells = [str(i + 1), c['key'], c['bTxt'][:18], c['bFs'], str(c['lbH']), str(c.get('spFs')), str(c['bClip']), 'PASS' if okc else 'FAIL']
            for x, v in zip(xs, cells):
                dr.text((x, y), v, font=f4, fill=(green if v == 'PASS' else (red if v == 'FAIL' else ink)))
            y += 19
        y += 6
        y = _wrap(dr, (pad, y), FOOT_PLAIN, f4, blue, W - pad * 2)
        sh = sh.crop((0, 0, W, y + 8)); out_shots['03'] = PREV + '/03_15장위젯_제목높이_다크모드_412x900.png'; sh.save(out_shots['03'])
    except Exception as ex: print('compose03 err', ex, flush=True)

    # ── 04 6규격 결과표 ──────────────────────────────────────────────────
    try:
        pad = 12; W = 1340
        lay = out['layout']; rows = []
        for (w, h) in VPS:
            r = lay.get('%dx%d' % (w, h)) or {}
            b = r.get('big') or {}; s = r.get('smart') or {}
            ok = all((r.get(mo) or {}).get('ox') == 0 and not (r.get(mo) or {}).get('clip') and not (r.get(mo) or {}).get('overlapL') and
                     not (r.get(mo) or {}).get('overlapR') and (r.get(mo) or {}).get('textAreaW', 0) >= (r.get(mo) or {}).get('phW', 0) + 4
                     for mo in ('big', 'smart')) and not any(b.get('sideClip') or []) and not any(s.get('sideClip') or [])
            rows.append((w, h, b, s, ok))
        H = 90 + len(rows) * 60 + 210
        sh = Image.new('RGB', (W, H), bg); dr = ImageDraw.Draw(sh)
        y0 = _wrap(dr, (pad, 8), '④ 6규격 결과표 — 360 · 412 · 674 · 841 · 1280 · 1920 (큰글씨 · 스마트 · 다크) 412×900', f1, blue, W - pad * 2) + 2
        dr.text((pad, y0), '각 규격: 가로 넘침 0 · 중앙 카드 확대/양옆 축소 · 15장 제목 잘림 0 · 입력칸 왼쪽 [사진] ↔ 글씨 ↔ [투명][⋯][소리] 겹침 0 · 글자영역 ≥ 안내문', font=f3, fill=ink)
        dr.text((pad, y0 + 18), '① 홈 위젯 상향·확대 ② [사진(갤러리)] 버튼 ③ CCTV [+ 화면 추가] ④ CCTV 탭 터치 반응 — 전부 PASS 일 때만 PASS', font=f3, fill=orange)
        y = y0 + 48
        hdr = ['규격', '모드', '앱높이', '넘침', '중앙카드', '양옆폭', '제목/부제px(큰글)', '밴드px', '잘림', 'padL/R', '글자영역≥안내문', '겹침', '결과']
        xs = [pad, pad + 100, pad + 170, pad + 252, pad + 312, pad + 430, pad + 520, pad + 640, pad + 710, pad + 772, pad + 860, pad + 1000, pad + 1080]
        for x, hh in zip(xs, hdr): dr.text((x, y), hh, font=f3, fill=blue)
        y += 22
        for (w, h, b, s, ok) in rows:
            cells = ['%dx%d' % (w, h), 'big/smart', '%s/%s' % (b.get('app'), s.get('app')), '%s/%s' % (b.get('ox'), s.get('ox')),
                     '%dx%d' % ((b.get('center') or {}).get('w', 0), (b.get('center') or {}).get('h', 0)), str(b.get('sideW')),
                     '%s / %s' % (b.get('centerB'), b.get('centerSp')), str(b.get('lb')), ('0' if not b.get('clip') else '1'),
                     '%s / %s' % (b.get('padL'), b.get('padR')), '%s≥%s' % (b.get('textAreaW'), b.get('phW')),
                     '0' if not (b.get('overlapL') or b.get('overlapR')) else '1', 'PASS' if ok else 'FAIL']
            for x, c in zip(xs, cells):
                dr.text((x, y), str(c), font=f4 if c not in ('PASS', 'FAIL') else f3, fill=(green if c == 'PASS' else (red if c == 'FAIL' else ink)))
            y += 24; dr.line((pad, y - 4, W - pad, y - 4), fill=(200, 224, 240)); y += 14
        y += 6
        dk = lay.get('dark_412') or {}
        dr.text((pad, y), '다크 모드(412) — 제목밴드 %s · 넘침 %s · 결과 %s' % (dk.get('lbBg'), dk.get('ox'), 'PASS' if dk.get('ox') == 0 else 'FAIL'), font=f2, fill=green if dk.get('ox') == 0 else red); y += 22
        c = out.get('cctv') or {}; a = c.get('after') or {}
        if a:
            dr.text((pad, y), '③ 도로 CCTV [+ 화면 추가] — 4 → %s → %s → %s칸 · 16:9 비율 %s · 새 칸 CCTV 배정 · 2창/1창/4+1 무충돌 · 탭 터치 반응 .rk-act scale .95 (05·06 캡처)' % (
                (a.get('6') or {}).get('room', {}).get('n'), (a.get('7') or {}).get('room', {}).get('n'), (a.get('8') or {}).get('room', {}).get('n'),
                (a.get('8') or {}).get('cells', [{}])[0].get('ratio')), font=f4, fill=ink); y += 18
        dr.text((pad, y), '② 입력칸 [사진(갤러리)] — label for → 파일 선택 창 → 썸네일 → /api/vision 판독(1장) · 묶음 판독(여러 장) (02 캡처)', font=f4, fill=ink); y += 18
        dr.text((pad, y), FOOT, font=f4, fill=blue); y += 16
        sh = sh.crop((0, 0, W, y + 8)); out_shots['04'] = PREV + '/04_6규격결과표_412x900.png'; sh.save(out_shots['04'])
    except Exception as ex: print('compose04 err', ex, flush=True)

    # ── 05 도로 CCTV [+ 화면 추가] 전/후 ────────────────────────────────
    try:
        pad = 12; colw = 360; gap = 12; W = pad * 2 + colw * 4 + gap * 3
        sh = Image.new('RGB', (W, 1900), bg); dr = ImageDraw.Draw(sh)
        c = out['cctv']; a = c['after']; b = c['before']
        y = _wrap(dr, (pad, 8), '⑤ 도로 CCTV [+ 화면 추가] — 4 → 6 → 7 → 8칸 실제 추가 · 16:9 비율 유지 · 자동 그리드 (360×780)', f1, blue, W - pad * 2) + 4
        y = _wrap(dr, (pad, y), '전 v815z: [+ 화면 추가] 1번(4→6칸)은 되지만 6칸은 2×3 찌그러짐(비율 %s) · 2번째부터는 «무반응(6칸 그대로)»' % (b.get('r6') or [{}])[0].get('ratio'), f3, red, W - pad * 2)
        y = _wrap(dr, (pad, y), '후 v816a: 4 → %s → %s → %s칸(실제 칸 추가 · data-wall %s→%s→%s) · 전 칸 16:9(비율 %s) · 새 칸에 CCTV 자동 배정 · 칸 안 스크롤(max 30vh)' % (
            a['6']['room']['n'], a['7']['room']['n'], a['8']['room']['n'], a['6']['room']['wall'], a['7']['room']['wall'], a['8']['room']['wall'],
            a['8']['cells'][0]['ratio']), f3, green, W - pad * 2)
        y += 2
        caps = [
            (BEFORE + '/cctv_360_4wall.png', '전 4칸(2×2)', red),
            (BEFORE + '/cctv_360_6wall_squish.png', '전 6칸 — 찌그러짐(비율 %s) · 한 번 더 누르면 무반응' % (b.get('r6') or [{}])[0].get('ratio'), red),
            (SHOTS + '/_cctv_360_8wall.png', '후 8칸 — 16:9 비율 %s · 새 칸(7·8) CCTV 배정 · 아래로 스크롤' % a['8']['cells'][0]['ratio'], green),
            (SHOTS + '/_cctv_360_8wall_after_toggle.png', '후 4+1 껐다 켜도 8칸 유지 · 1창/2창/4+1 무충돌', green),
        ]
        cmax = 0
        for i, (p, cap, cc_) in enumerate(caps):
            xx = pad + i * (colw + gap); hh = _wrap(dr, (xx + 2, y), cap, f3, cc_, colw - 4); cmax = max(cmax, hh - y)
        y2 = y + cmax + 4
        for i, (p, cap, cc_) in enumerate(caps):
            try: sh.paste(P(p), (pad + i * (colw + gap), y2))
            except Exception as e: print('paste05', i, e)
        y = y2 + 780 + 10
        y = _wrap(dr, (pad, y), '실측 — 칸 수: 4→%s→%s→%s · 비율(6칸) %s · (7칸) %s · (8칸) %s · 칸 크기 %dx%d · room scrollHeight %d > clientHeight %d · scrollTop %d' % (
            a['6']['room']['n'], a['7']['room']['n'], a['8']['room']['n'], a['6']['cells'][0]['ratio'], a['7']['cells'][0]['ratio'], a['8']['cells'][0]['ratio'],
            a['8']['cells'][0]['w'], a['8']['cells'][0]['h'], a['8']['room']['sh'], a['8']['room']['ch'], a['8']['room']['top']), f4, ink, W - pad * 2)
        y = _wrap(dr, (pad, y + 2), '8칸 CCTV: %s · 추가기록: n=%s(prev %s)' % (', '.join(x['nm'] for x in a['8']['cells']), (a['8'].get('addLog') or {}).get('n'), (a['8'].get('addLog') or {}).get('prev')), f4, ink, W - pad * 2)
        y = _wrap(dr, (pad, y + 2), FOOT_PLAIN, f4, blue, W - pad * 2)
        sh = sh.crop((0, 0, W, y + 8)); out_shots['05'] = PREV + '/05_도로CCTV_화면추가_전후_360x780.png'; sh.save(out_shots['05'])
    except Exception as ex: print('compose05 err', ex, flush=True)

    # ── 06 도로 CCTV 탭 터치 반응 ───────────────────────────────────────
    try:
        pad = 12; colw = 360; gap = 12; W = pad * 2 + colw * 4 + gap * 3
        sh = Image.new('RGB', (W, 1900), bg); dr = ImageDraw.Draw(sh)
        y = _wrap(dr, (pad, 8), '⑥ 도로 CCTV 모든 탭·버튼 터치 반응 — :active / .rk-act scale .95 + 밝기·배경 하이라이트 (360×780)', f1, blue, W - pad * 2) + 4
        y = _wrap(dr, (pad, y), '모니터 / 2-1 목록 / 2-2 설명서 · [닫기] · [2창][1창][4+1] · [녹화][캡처][＋ 화면 추가][새로고침] · 하단 5버튼 [4채널][＋화면][채팅][홈][뒤로] 전부', f3, green, W - pad * 2)
        rc = c['react']
        y = _wrap(dr, (pad, y), 'pointerdown 즉시 .rk-act + transform matrix(0.95…) + filter brightness(.9) — %d곳 실측 · 뗀 뒤 해제 · 전환 클릭 정상 동작' % len([k for k, v in rc.items() if v and v['down']['has']]), f3, ink, W - pad * 2)
        y += 2
        caps = [
            (SHOTS + '/_cctv_360_4wall.png', '① 평소 — 탭·버튼 대기 상태', ink),
            (SHOTS + '/_cctv_360_tab_pressed.png', '② «2-1 목록» 탭 누른 순간 — .rk-act · scale .95(행렬 %s) · 하이라이트' % (c.get('pressShot', {}).get('tr', '')[:20]), green),
            (SHOTS + '/_cctv_360_pane_list.png', '③ «2-1 목록» 탭 전환 — 페이지 정상(터치 반응과 무충돌)', green),
            (SHOTS + '/_cctv_360_pane_manual.png', '④ «2-2 설명서» 탭 전환 — 페이지 정상', green),
        ]
        cmax = 0
        for i, (p, cap, cc_) in enumerate(caps):
            xx = pad + i * (colw + gap); hh = _wrap(dr, (xx + 2, y), cap, f3, cc_, colw - 4); cmax = max(cmax, hh - y)
        y2 = y + cmax + 4
        for i, (p, cap, cc_) in enumerate(caps):
            try: sh.paste(P(p), (pad + i * (colw + gap), y2))
            except Exception as e: print('paste06', i, e)
        y = y2 + 780 + 10
        for k, v in rc.items():
            if not v: continue
            y = _wrap(dr, (pad, y), '· %s — down: .rk-act %s · transform %s · filter %s · 폭 %d→%d(×%s) · 뗀 뒤 해제 %s' % (
                k, v['down']['has'], v['down']['tr'], v['down']['filter'][:30], v['down']['before'], v['down']['after'], v['down']['scale'], v['afterUp'] is False), f4, ink, W - pad * 2, 1.3)
        y = _wrap(dr, (pad, y + 2), FOOT_PLAIN, f4, blue, W - pad * 2)
        sh = sh.crop((0, 0, W, y + 8)); out_shots['06'] = PREV + '/06_도로CCTV_탭터치반응_360x780.png'; sh.save(out_shots['06'])
    except Exception as ex: print('compose06 err', ex, flush=True)

    req = ['01_홈화면_전후비교_위젯상향_중앙확대_412x900.png', '02_입력칸_갤러리사진버튼_및_선택동작_412x900.png',
           '03_15장위젯_제목높이_다크모드_412x900.png', '04_6규격결과표_412x900.png',
           '05_도로CCTV_화면추가_전후_360x780.png', '06_도로CCTV_탭터치반응_360x780.png']
    check('요청 캡처 6장 전부 생성', all(os.path.exists(PREV + '/' + n) and os.path.getsize(PREV + '/' + n) > 20000 for n in req),
          [n for n in req if not os.path.exists(PREV + '/' + n)])
    return out_shots

# ══════════════════════════════════════════════════════════════════════════════
# G. LIVE 확인 — 커밋 파일 · sw.js CACHE 폴링 · CDN sha256 일치
# ══════════════════════════════════════════════════════════════════════════════
LIVE_FILES = ['talk.html', 'sw.js', 'assets/rk-v816a.css', 'assets/rk-v816a.js', 'assets/rk-talk-cam-v803.js', 'assets/rk-room-v773.js']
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
    print('\n=== G. LIVE 확인 — 커밋 · sw.js CACHE · CDN sha256 ===', flush=True)
    try:
        head = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h %s'], text=True).strip()
    except Exception: head = '?'
    out['git_head'] = head
    check('LIVE 커밋 반영 — HEAD %s' % head[:120], 'v816a' in head, head[:140])
    try:
        cfiles = [f.strip() for f in subprocess.check_output(['git', '-C', ROOT, 'show', '--name-only', '--format=', 'HEAD'], text=True).splitlines() if f.strip()]
    except Exception: cfiles = []
    out['commit_files'] = cfiles
    need = ['talk.html', 'sw.js', 'assets/rk-v816a.css', 'assets/rk-v816a.js', 'verify_v816a.py', 'assets/rk-talk-cam-v803.js', 'assets/rk-room-v773.js']
    check('LIVE 커밋 파일 정확히 7종 (talk.html·sw.js·rk-v816a.css/js·verify_v816a.py·rk-talk-cam-v803.js·rk-room-v773.js)',
          sorted(cfiles) == sorted(need), cfiles)
    check('LIVE worker.js·fleet_worker.js 변경 0 (커밋 파일에 없음)', not any('worker' in f for f in cfiles), [f for f in cfiles if 'worker' in f])
    try:
        stt = subprocess.check_output(['git', '-C', ROOT, 'status', '--porcelain'], text=True)
        mods = [l[3:].strip() for l in stt.splitlines() if l.startswith(' M') or l.startswith('M ')]
    except Exception: mods = []
    out['worktree_modified'] = mods
    check('LIVE 작업트리 대상 파일 수정 0 (커밋 후 clean)', len(mods) == 0, mods[:8])
    sw_ok = False; sw_head = ''
    t0 = time.time()
    while time.time() - t0 < 300:
        try:
            swlive = urllib.request.urlopen(urllib.request.Request(LIVE_BASE + 'sw.js?cb=%d' % int(time.time() * 1000), headers=HDR), timeout=30).read().decode('utf-8', 'replace')
            sw_head = swlive[:120]
            if "var CACHE = 'rekka-24h-v816a';" in swlive and './assets/rk-v816a.css?v=816a' in swlive and './assets/rk-v816a.js?v=816a' in swlive and '?v=815z' not in swlive:
                sw_ok = True; break
        except Exception as ex:
            sw_head = 'err:' + str(ex)[:80]
        time.sleep(5)
    out['sw_cache_live'] = 'rekka-24h-v816a' if sw_ok else sw_head
    check("LIVE 실서버 sw.js — CACHE 'rekka-24h-v816a' · CORE 에 rk-v816a.css/js?v=816a · ?v=815z 잔존 0 (반영 대기 %.0fs)" % (time.time() - t0), sw_ok, sw_head[:120])
    hsha = {}; hres = {}
    for f in LIVE_FILES:
        try:
            lh = _sha_live(f); fh = _sha_local(f)
            hres[f] = (lh == fh); hsha[f] = {'local': fh, 'live': lh}
        except Exception as ex:
            hres[f] = 'err:' + str(ex)[:60]
    ch_ok = sum(1 for f in LIVE_FILES if hres.get(f) is True)
    out['cdn_sha256'] = hsha; out['cdn_changed_match'] = '%d/%d' % (ch_ok, len(LIVE_FILES))
    check('LIVE CDN sha256 100%% 일치(로컬 = 실서버): 변경 파일 %d/%d (%s)' % (ch_ok, len(LIVE_FILES), ', '.join(LIVE_FILES)),
          ch_ok == len(LIVE_FILES), {k: hres[k] for k in LIVE_FILES})
    print('  CDN_SHA256 ' + json.dumps(hsha, ensure_ascii=False), flush=True)
    try:
        thlive = urllib.request.urlopen(urllib.request.Request(LIVE_BASE + 'talk.html?cb=%d' % int(time.time() * 1000), headers=HDR), timeout=30).read().decode('utf-8', 'replace')
        check('LIVE 실서버 talk.html — rk-v816a.css?v=816a · rk-v816a.js?v=816a 포함',
              'assets/rk-v816a.css?v=816a' in thlive and 'assets/rk-v816a.js?v=816a' in thlive, '')
    except Exception as ex:
        check('LIVE 실서버 talk.html 확인', False, str(ex)[:80])
    return {'sw_cache_live': out.get('sw_cache_live'), 'cdn_changed_match': out.get('cdn_changed_match'), 'commit_files': cfiles, 'git_head': head}

# ══════════════════════════════════════════════════════════════════════════════
def main():
    only = sys.argv[1] if len(sys.argv) > 1 else 'all'
    onlys = set(only.split(','))
    def want(k): return ('all' in onlys) or (k in onlys)
    httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    bhttpd = base.TS(('127.0.0.1', BPORT), functools.partial(base.H, directory=BEFORE_ROOT))
    threading.Thread(target=bhttpd.serve_forever, daemon=True).start()
    print('URL', BASE, '| BEFORE', BBASE, ('| LIVE(실서버 rekka24h.kr 배포 검증)' if LIVE else '| LOCAL'), flush=True)
    rpath = (LIVE_SHOTS + '/result_v816a_live.json') if LIVE else (SHOTS + '/result_v816a.json')
    try: out = json.load(io.open(rpath, encoding='utf-8'))
    except Exception: out = {}
    out.update({'version': 'v816a', 'at': time.strftime('%Y-%m-%d %H:%M KST'),
                'mode': ('LIVE(실서버 rekka24h.kr 배포 검증)' if LIVE else 'LOCAL(로컬 미리보기 · 커밋/푸시/배포 0건)')})
    out.setdefault('section_fails', {})
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required',
                                 '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        try:
            if want('static'):
                fails.clear(); static_checks(out); out['section_fails']['static'] = list(fails)
            if want('home'):
                fails.clear(); out['home'] = home_checks(br, {}); out['section_fails']['home'] = list(fails)
            if want('gallery'):
                fails.clear(); out['gallery'] = gallery_checks(br, out); out['section_fails']['gallery'] = list(fails)
            if want('cctv'):
                fails.clear(); out['cctv'] = cctv_checks(br, out); out['section_fails']['cctv'] = list(fails)
            if want('layout'):
                fails.clear(); out['layout'] = layout_checks(br, out); out['section_fails']['layout'] = list(fails)
            if want('shot'):
                fails.clear(); out['shots'] = compose_shots(out); out['section_fails']['shot'] = list(fails)
            if LIVE and (want('live') or 'all' in onlys):
                fails.clear(); out['live'] = live_checks(out); out['section_fails']['live'] = list(fails)
                print('LIVE_FAILS', fails, flush=True)
            try: out['git_head'] = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h %s'], text=True).strip()
            except Exception: out['git_head'] = '?'
        finally:
            try: br.close()
            except Exception: pass
    out['fails'] = [f for k, l in out.get('section_fails', {}).items() for f in l]
    out['fails_total'] = len(out['fails']); out['pass'] = (out['fails_total'] == 0)
    txt = json.dumps(out, ensure_ascii=False, indent=1)
    io.open(rpath, 'w', encoding='utf-8').write(txt)
    print('\n=== v816a 결과: %s · FAILS(%d) %s ===' % ('ALL PASS' if out['pass'] else 'FAIL', out['fails_total'], out['fails']), flush=True)
    print('JSON', rpath, flush=True)
    print('SECTION FAILS', out.get('section_fails'), flush=True)
    try: httpd.shutdown(); bhttpd.shutdown()
    except Exception: pass

if __name__ == '__main__':
    main()
