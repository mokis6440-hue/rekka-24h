# -*- coding: utf-8 -*-
"""v816c 검증 — 24시 고객 앱(talk.html) · 23차 (로컬 미리보기 / LIVE=1 실서버 배포 검증 · worker.js 무수정)
  ① 4갈래 가입 세트 — 탭별 고유 색상 (고객=에메랄드 / 차주·기사=블루 / 견인 업체=앰버·오렌지 / 물류·법인=인디고·퍼플)
     선택 탭 · [정보 저장하기] · 혜택 배지/체크 포인트가 탭 전환 즉시 바뀌고 흰 글씨 대비 ≥ 4.5:1 (큰글씨·스마트·다크)
  ② 헤더 «내 차 정보» 1줄 고정(white-space:nowrap · flex-shrink:0) + 부제 ellipsis · «가입 보험사» 기본 옵션 «보험사 선택»(안 잘림)
  ③ 홈 «긴급출동 바로요청» — 빨간 칸은 큼직한 🚨 경광등만(이중 글 0) · 흰 칸에만 «원터치 세트 / 긴급출동 바로요청 / 견인·구난·사고·정비·빵구 / 위치기반 서비스» 한 번
  ④ 홈 «공지사항 TV» — 중앙 밖(사이드)에서도 레키 포스터 썸네일 유지 (빈 파란 카메라 아이콘 0)
  ⑤ [카메라] 반투명 촬영 안내 가이드 — 탭별 문구 4종 · [다시 보지 않기] · [촬영 시작] → <input type=file capture>
  +(조종) 견인 업체·물류·법인 선택칸 2개(사업장 주소·세금계산서 이메일 · 비어도 저장 통과) · 사업자등록번호 inputmode=numeric · maxlength=12 · 자동 하이픈
  +(조종) 사진 첨부 즉시 «사진 첨부됨» 썸네일 · [정보 저장하기] 때 이 폰에 보관 → 닫았다 열기·새로고침 유지 · 4탭 OCR 자동 분배 실측
  사용: python3 verify_v816c.py [static|home|signup|camguide|photo|layout|shot|all]
         LIVE=1 python3 verify_v816c.py [static|home|signup|camguide|photo|layout|shot|live|all]
         (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=816c + CDN sha256 + sw.js CACHE 폴링 확인)
  산출물: /workspace/shots/v816c_preview/01~05 *.png · 결과 JSON /workspace/shots/v816c/result_v816c.json
          LIVE /workspace/shots/v816c_live/ (캡처 + 결과 JSON: result_v816c_live.json)
"""
import os, sys, io, json, time, threading, functools, re, subprocess, hashlib, urllib.request
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
import verify_v807i as base, verify_v815y as VY, _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = 8993
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
LIVE_SHOTS = '/workspace/shots/v816c_live'
SHOTS = LIVE_SHOTS if LIVE else '/workspace/shots/v816c'
PREV = LIVE_SHOTS if LIVE else '/workspace/shots/v816c_preview'
RAW = SHOTS + '/_raw'
SAMPLES = RAW + '/samples'
for d in (SHOTS, PREV, RAW, SAMPLES):
    os.makedirs(d, exist_ok=True)
BASE_URL = (LIVE_BASE + 'talk.html?v=816c&dev=4984') if LIVE else ('http://127.0.0.1:%d/talk.html?v=816c&dev=4984' % PORT)
VPS = [(360, 780), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
FONT900 = '/workspace/fonts/NotoSansKR-900.ttf'
FONT700 = '/workspace/fonts/NotoSansKR-700.ttf'
HEAD_BEFORE = 'f78c460'

CAM_GUIDES = {
    'customer': '자동차등록증 네 모서리가 다 보이게 정면으로 찍어 주세요.',
    'driver': '차량번호판 또는 운전자 등록 서류가 선명하게 보이게 찍어 주세요.',
    'shop': '사업자등록증 네 모서리가 다 보이게 밝은 곳에서 찍어 주세요.',
    'fleet': '사업자등록증 또는 제휴 담당 서류를 정면으로 찍어 주세요.',
}
TAB_LABELS = {'customer': '고객', 'driver': '차주·기사', 'shop': '견인 업체', 'fleet': '물류·법인'}
OPT_LABELS = ['사업장 주소 (선택)', '세금계산서 이메일 (선택)']
OPT_PH = {'addr': '예) 경기 안산시 상록구 …', 'email': '예) example@company.com'}
DISPATCH_SUB = '견인·구난·사고·정비·빵구 / 위치기반 서비스'

fails = []

def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:420]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)
    return bool(cond)

def rd(p): return io.open(p if os.path.isabs(p) else os.path.join(ROOT, p), encoding='utf-8').read()

def wait(pg, expr, tries=120, step=250):
    for _ in range(tries):
        try:
            if pg.evaluate(expr): return True
        except Exception:
            pass
        pg.wait_for_timeout(step)
    return False

def make_ctx(br, w=412, h=900, scheme='light', mode='big'):
    mobile = (w < 900)
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                         permissions=['geolocation'], geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                         timezone_id='Asia/Seoul', color_scheme=scheme,
                         user_agent=('Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36'
                                     if mobile else 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'))
    hnd = VY.make_h({})
    for pat in VY.VX.T.PATTERNS:
        ctx.route(pat, hnd)
    ctx.add_init_script(base.INIT_JS)
    ctx.add_init_script("try{localStorage.setItem('rk_admin_key_v1','4984');}catch(e){}")
    ctx.add_init_script("try{localStorage.setItem('rk_gonow_phone_v1','010-8753-4982');}catch(e){}")
    if mode in ('big', 'smart'):
        ctx.add_init_script("try{localStorage.setItem('rk_ui_mode_v1','%s');}catch(e){}" % mode)
    return ctx

def open_app(br, w=412, h=900, scheme='light', mode='big'):
    ctx = make_ctx(br, w, h, scheme, mode)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
    pg.goto(BASE_URL + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=(90000 if LIVE else 60000))
    wait(pg, "()=>!!(window.__talk && window.__talk.openView && document.getElementById('talkRoot') && document.querySelectorAll('#pfDeck .tr-pf-card').length>0)", (140 if LIVE else 100), 250)
    pg.wait_for_timeout(900 if LIVE else 700)
    return ctx, pg, errs

def ev(pg, js): return pg.evaluate(js)

# ── 모의 문서 샘플 이미지(가상의 인물·번호 — OCR 실측용) ──────────────────────
def make_samples():
    fl = ImageFont.truetype(FONT700, 30); ft = ImageFont.truetype(FONT900, 40)
    def mk(path, title, lines):
        W, H = 900, 80 + len(lines) * 56 + 24
        im = Image.new('RGB', (W, H), 'white'); d = ImageDraw.Draw(im)
        d.text((30, 18), title, font=ft, fill=(0, 0, 0))
        y = 80
        for l in lines:
            d.text((30, y), l, font=fl, fill=(0, 0, 0)); y += 56
        im.save(path, quality=95)
    mk(SAMPLES + '/car_reg.png', '자 동 차 등 록 증', [
        '자동차등록번호: 경기 12가 3456', '소유자 성명: 홍길동', '차명: 포터2', '연식: 2020년식',
        '사용본거지: 경기 안산시 상록구 예시로 12', '전화번호: 010-1234-5678'])
    mk(SAMPLES + '/biz_reg.png', '사 업 자 등 록 증', [
        '사업자등록번호: 123-45-67890', '법인명(단체명): 행복렉카', '대표자: 홍길동',
        '사업장 소재지: 경기 안산시 상록구 예시로 12', '업태: 운수업', '종목: 견인·구난',
        '대표 전화: 010-1234-5678', '이메일: example@company.com'])

def R_JS():
    return r"""function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left*10)/10,r:Math.round(b.right*10)/10,t:Math.round(b.top*10)/10,b:Math.round(b.bottom*10)/10,w:Math.round(b.width*10)/10,h:Math.round(b.height*10)/10}; }
function T(e){ return e?(e.textContent||'').replace(/\s+/g,' ').trim():''; }
function V(e){ if(!e) return false; var s=getComputedStyle(e); if(s.display==='none'||s.visibility==='hidden'||s.opacity==='0') return false; var b=e.getBoundingClientRect(); return b.width>1&&b.height>1; }
function clip(e){ return e ? (e.scrollWidth>e.clientWidth+1 || e.scrollHeight>e.clientHeight+1) : null; }
function ovl(a,b){ if(!a||!b) return false; return !(a.r<=b.l+0.5||b.r<=a.l+0.5||a.b<=b.t+0.5||b.b<=a.t+0.5); }
function ox(){ var de=document.documentElement; return Math.max(de.scrollWidth, document.body.scrollWidth) - window.innerWidth; }
function RGB(s){ var out=[], m, re=/rgba?\(([^)]+)\)/g; while((m=re.exec(String(s||'')))){ var p=m[1].split(',').map(function(x){return parseFloat(x);}); out.push([p[0],p[1],p[2]]); } return out; }
function lum(c){ var a=c.map(function(v){v/=255; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055,2.4);}); return 0.2126*a[0]+0.7152*a[1]+0.0722*a[2]; }
function cr(a,b){ var la=lum(a), lb=lum(b); var hi=Math.max(la,lb), lo=Math.min(la,lb); return Math.round(((hi+0.05)/(lo+0.05))*100)/100; }
function minCr(stops, c){ if(!stops||!stops.length || !c) return 0; return Math.min.apply(null, stops.map(function(x){ return cr(x, c); })); }
"""

HOME_JS = "()=>{ %s\n" % R_JS() + r"""
 var ds=[].slice.call(document.querySelectorAll('#pfDeck .tr-pf-card'));
 var out={ox:ox()};
 var iA=ds.findIndex(function(c){return c.getAttribute('data-pf')==='ai';});
 var iD=ds.findIndex(function(c){return c.getAttribute('data-pf')==='set:dispatch';});
 var iC=ds.findIndex(function(c){return c.getAttribute('data-pf')==='cam';});
 window.__talk.setPfIdx(iA); 
 var aic0=document.querySelector('#pfDeck .tr-pf-card[data-pf="ai"]');
 out.aiCenter={cls:aic0.className.replace('tr-pf-card','').trim(), reelDisp:getComputedStyle(aic0.querySelector('.tr-pf-reel')).display, altDisp:getComputedStyle(aic0.querySelector('.tr-pf-alt')).display, video:!!aic0.querySelector('video.tr-pf-reel')};
 window.__talk.setPfIdx(iD);
 var d=document.querySelector('#pfDeck .tr-pf-card[data-pf="set:dispatch"]'); var art=d.querySelector('.tr-pf-art'), sir=d.querySelector('.tr-pf-siren'), lb=d.querySelector('.tr-pf-lb');
 var a=R(art), sr=R(sir), b=lb.querySelector('b'), sp=lb.querySelector('span'), em=lb.querySelector('em');
 var cardTxt=T(d);
 out.disp={cls:d.className.replace('tr-pf-card','').trim(), art:a, sir:sr, sirenFs: parseFloat(getComputedStyle(sir).fontSize),
   inside: !!(sr && sr.t>=a.t-1 && sr.b<=a.b+1 && sr.l>=a.l-1 && sr.r<=a.r+1),
   dlines: d.querySelectorAll('.tr-pf-dlines, .tr-pf-dl').length, artTxt:T(art),
   tag:T(em), bTxt:T(b), spTxt:T(sp), bClip:clip(b), spClip:clip(sp), lbClip:clip(lb),
   onceTitle: cardTxt.split('긴급출동 바로요청').length-1, onceSub: cardTxt.split('위치기반 서비스').length-1, onceJeongbi: cardTxt.split('정비·빵구').length-1};
 var ai=document.querySelector('#pfDeck .tr-pf-card[data-pf="ai"]'); var aart=ai.querySelector('.tr-pf-art');
 out.aiSide={cls:ai.className.replace('tr-pf-card','').trim(), bg:getComputedStyle(aart).backgroundImage.slice(0,400), altDisp:getComputedStyle(ai.querySelector('.tr-pf-alt')).display, reelDisp:getComputedStyle(ai.querySelector('.tr-pf-reel')).display, artR:R(aart)};
 window.__talk.setPfIdx(iC);
 var ai2=document.querySelector('#pfDeck .tr-pf-card[data-pf="ai"]'); var a2=ai2.querySelector('.tr-pf-art');
 out.aiSide2={cls:ai2.className.replace('tr-pf-card','').trim(), bg:getComputedStyle(a2).backgroundImage.slice(0,400), altDisp:getComputedStyle(ai2.querySelector('.tr-pf-alt')).display};
 window.__talk.setPfIdx(iD);
 return out; }
"""

SWEEP_JS = "()=>{ %s\n" % R_JS() + r"""
 var keys=window.__talk.PF_VISIBLE_ORDER, out=[], oxmax=0;
 var ds=[].slice.call(document.querySelectorAll('#pfDeck .tr-pf-card'));
 for (var vi=0; vi<keys.length; vi++){
   var k=keys[vi]; var i=ds.findIndex(function(c){return c.getAttribute('data-pf')===k;});
   window.__talk.setPfIdx(i);
   var c=document.querySelector('#pfDeck .tr-pf-card.is-c');
   var b=c.querySelector('.tr-pf-lb b'), sp=c.querySelector('.tr-pf-lb span:not(.tr-pf-foot2)'), lb=c.querySelector('.tr-pf-lb');
   out.push({k:k, cls:c.className.replace('tr-pf-card','').trim(), bClip:V(b)?clip(b):false, spClip:V(sp)?clip(sp):false, lbClip:V(lb)?clip(lb):false, ox:ox(), cnt:T(document.getElementById('pfCount'))});
   if (ox()>oxmax) oxmax=ox();
 }
 return {rows:out, oxmax:oxmax, last:out[out.length-1].cnt}; }
"""

SIGNUP_TAB_JS = "()=>{ %s\n" % R_JS() + r"""
 var p=document.querySelector('#signupPanel');
 var kind=p.getAttribute('data-suk');
 var tab=document.querySelector('#suBody .tr-su-tab.on');
 var save=document.querySelector('#suSave');
 var ben=document.querySelector('#suBenefit');
 var badge=ben?ben.querySelector('.tr-su-ben-badge'):null;
 var benB=ben?ben.querySelector('.tr-su-ben-list b'):null;
 var ck=ben?ben.querySelector('.tr-su-ben-ck'):null;
 var title=document.querySelector('#suTitle'), sub=document.querySelector('#suSub');
 function st(e){ return RGB(getComputedStyle(e).backgroundImage); }
 function cl(e){ return RGB(getComputedStyle(e).color)[0]; }
 var tabStops=st(tab), saveStops=st(save), badgeStops=st(badge), benStops=st(ben);
 var texts=[].slice.call(document.querySelectorAll('#suBody .tr-su-tab')).map(function(x){return {t:T(x), on:x.classList.contains('on'), bg:RGB(getComputedStyle(x).backgroundImage), color:T(getComputedStyle(x).color)}});
 var fields=[].slice.call(document.querySelectorAll('#suBody .tr-su-f'));
 var sel=document.querySelector('#su-ins');
 var telIn=[].slice.call(document.querySelectorAll('#suBody input[type="tel"]')).map(function(i){return i.getAttribute('inputmode');});
 var noEl=document.querySelector('#su-no');
 return {ox:ox(), kind:kind, tabBg:tabStops, saveBg:saveStops, badgeBg:badgeStops,
   tabCr:minCr(tabStops,cl(tab)), saveCr:minCr(saveStops,cl(save)), badgeCr:minCr(badgeStops,cl(badge)), benCr:minCr(benStops,cl(benB)),
   ckBg:getComputedStyle(ck).backgroundColor,
   tabs:texts,
   title:{t:T(title), ws:getComputedStyle(title).whiteSpace, h:R(title).h, lh:parseFloat(getComputedStyle(title).lineHeight)||0, clip:clip(title), r:R(title)},
   sub:{t:T(sub), sw:sub.scrollWidth, cw:sub.clientWidth, to:getComputedStyle(sub).textOverflow, ws:getComputedStyle(sub).whiteSpace, r:R(sub), ovl:ovl(R(title),R(sub))},
   sel: sel?{txt:sel.options[sel.selectedIndex].text, sw:sel.scrollWidth, cw:sel.clientWidth, clip:sel.scrollWidth>sel.clientWidth+1, opts:sel.options.length, r:R(sel)}:null,
   labels: fields.map(function(f){ var lb=f.querySelector('.tr-su-lb'); return {t:T(lb), req:!!lb.querySelector('.tr-su-req'), clip:clip(lb), r:R(lb)}; }),
   flds: fields.map(function(f){ var i=f.querySelector('input,select'); return {id:i?i.getAttribute('data-suf'):null, ph:i?i.getAttribute('placeholder'):null, type:i?i.type:null, im:i?i.getAttribute('inputmode'):null, ml:i?i.getAttribute('maxlength'):null, ac:i?i.getAttribute('autocomplete'):null}; }),
   noAttrs: noEl?{im:noEl.getAttribute('inputmode'), ml:noEl.getAttribute('maxlength'), ac:noEl.getAttribute('autocomplete'), type:noEl.type}:null,
   telIn: telIn,
   card:R(p.querySelector('.tr-su-card')), body:{sh:document.querySelector('#suBody').scrollHeight, ch:document.querySelector('#suBody').clientHeight}
 }; }
"""

# ══════════════════════════════════════════════════════════════════════════════
# A. 정적 검사
# ══════════════════════════════════════════════════════════════════════════════
def static_checks(out):
    print('\n=== A. 정적 검사 (버전 · 로컬 전용 · 구현 표식)', flush=True)
    th = rd('talk.html'); sw = rd('sw.js'); tm = rd('assets/talk-mode.js'); css = rd('assets/rk-v816c.css'); js = rd('assets/rk-v816c.js'); ds = rd('assets/rk-docscan-v655.js')
    r = {}
    check('A1 sw.js CACHE = rekka-24h-v816c', "var CACHE = 'rekka-24h-v816c';" in sw)
    r['talk_816c'] = th.count('?v=816c'); r['talk_816b'] = th.count('?v=816b')
    check('A2 talk.html — ?v=816c %d건 · ?v=816b 0건' % r['talk_816c'], r['talk_816c'] >= 30 and r['talk_816b'] == 0)
    check('A3 talk.html — rk-v816c.css/js 링크', 'assets/rk-v816c.css?v=816c' in th and 'assets/rk-v816c.js?v=816c' in th)
    check('A4 sw.js — CORE 에 rk-v816c 등록 · ?v=816b 0건', "rk-v816c.css?v=816c" in sw and "rk-v816c.js?v=816c" in sw and '?v=816b' not in sw)
    try: head = subprocess.check_output(['git', '-C', ROOT, 'rev-parse', '--short', 'HEAD'], text=True).strip()
    except Exception: head = '?'
    r['head'] = head
    try: headmsg = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%s'], text=True).strip()
    except Exception: headmsg = ''
    try: stt = subprocess.check_output(['git', '-C', ROOT, 'status', '--porcelain'], text=True)
    except Exception: stt = ''
    r['status'] = stt
    if LIVE:
        mods = [l[3:].strip() for l in stt.splitlines() if not l.startswith('??')]
        try: cfiles = [f.strip() for f in subprocess.check_output(['git', '-C', ROOT, 'show', '--name-only', '--format=', 'HEAD'], text=True).splitlines() if f.strip()]
        except Exception: cfiles = []
        r['commit_files'] = cfiles
        check('A5 LIVE 커밋 반영 — HEAD %s 메시지에 v816c · 추적 파일 수정 0' % head, ('v816c' in headmsg) and len(mods) == 0, {'head': headmsg[:140], 'mods': mods[:8]})
        check('A6 LIVE worker.js·fleet_worker.js 변경 0건 (커밋 파일·작업트리)', ('worker.js' not in stt) and ('fleet_worker.js' not in stt) and not any('worker' in f for f in cfiles), [f for f in cfiles if 'worker' in f])
    else:
        check('A5 커밋 무변경 — HEAD %s (기준 %s)' % (head, HEAD_BEFORE), head.startswith(HEAD_BEFORE), head)
        check('A6 worker.js 수정 0건 (로컬 미리보기 전용)', ('worker.js' not in stt) and ('fleet_worker.js' not in stt))
    check('A7 rk-v816c.css — 4탭 고유 팔레트 변수(customer/driver/shop/fleet)', all(('data-suk="%s"' % k) in css for k in ('customer','driver','shop','fleet')) and '--su1:' in css)
    check('A8 헤더 «내 차 정보» nowrap + 부제 ellipsis + «보험사 선택»', ('white-space:nowrap !important; flex:0 0 auto !important; flex-shrink:0 !important' in css) and ('text-overflow:ellipsis' in css) and ("'<option value=\"\">보험사 선택</option>'" in tm) and ('보험사 선택 (선택 안 함)' not in tm))
    check('A9 긴급출동 카드 — 경광등 단일(이중 글 제거) · 태그 «원터치 세트»', ("tag:'원터치 세트'" in tm) and ('class="tr-pf-dlines"' not in tm) and ('tr-pf-dlines' not in tm.split('function pfCardHtml')[1].split('function updateHomeMini')[0]))
    check('A10 공지 TV 사이드 썸네일 — 포스터 url · 사이드 tr-pf-alt 숨김', "rekki-60s-silent-poster.jpg?v=816c" in css and ':not(.is-c) .tr-pf-alt{ display:none !important; }' in css)
    check('A11 카메라 반투명 가이드 — 탭별 문구 4종 · [다시 보지 않기] · [촬영 시작]', all(x in tm for x in CAM_GUIDES.values()) and 'tr-su-camguide' in tm and 'suCamGuideSkip' in tm and 'suCamGuideStart' in tm)
    check('A12 (조종) 견인 업체·물류·법인 선택칸 2개 — 사업장 주소 · 세금계산서 이메일', tm.count("label: '사업장 주소 (선택)'") == 2 and tm.count("label: '세금계산서 이메일 (선택)'") == 2 and tm.count("ph: '예) 경기 안산시 상록구 …'") == 2 and tm.count("ph: '예) example@company.com'") == 2)
    check('A13 (조종) 사업자등록번호 numeric·maxlength 12·bizno 자동 하이픈', tm.count("mode: 'numeric', maxlength: 12, fmt: 'bizno'") == 2 and "data-sufmt" in tm and "rk_su_photo_v1" in tm and 'suPhotoSave' in tm and '사진 첨부됨' in tm)
    check('A14 rk-v816c.js 버전 표식', "version: '816c'" in js)
    # rk-docscan-v655.js 연결 여부 (정직 확인)
    su_seg = tm.split('function suOcrStart')[1].split('function suMissText')[0]
    connect = ('window.Tesseract.recognize' in su_seg) and ('/api/vision' not in su_seg) and ('rkCamOcrAsk' not in su_seg) and ('rk-docscan' not in su_seg)
    r['ocr_pipeline'] = 'talk-mode.js 내장 Tesseract.js(kor+eng) — suOcrStart → suOcrDone → suOcrExtract → suOcrValsFor'
    r['rk_docscan_connected'] = not connect
    r['rk_docscan_hooks'] = ('rkSignupFillFromText' in ds and 'rkCustFillFromText' in ds)
    check('A15 [카메라]/[갤러리] OCR 은 talk-mode.js 내장 Tesseract 경로 (rk-docscan-v655 미연결 — 정직 기록)', connect and r['rk_docscan_hooks'])
    out['static'] = r
    return r

# ══════════════════════════════════════════════════════════════════════════════
# B. 홈 — ③ 긴급출동 단일 글 · ④ 공지 TV 사이드 썸네일
# ══════════════════════════════════════════════════════════════════════════════
def home_checks(br, out):
    print('\n=== B. 홈 — ③ 긴급출동 단일 글(경광등만) · ④ 공지 TV 사이드 썸네일 ===', flush=True)
    res = {}
    for (w, h, mode, scheme) in [(412, 900, 'big', 'light'), (360, 780, 'big', 'light'), (412, 900, 'smart', 'light'), (412, 900, 'big', 'dark'), (360, 780, 'smart', 'light')]:
        key = '%dx%d_%s_%s' % (w, h, mode, scheme)
        ctx, pg, errs = open_app(br, w, h, scheme, mode)
        g = ev(pg, HOME_JS); res[key] = g
        d = g['disp']
        check('B1 %s — 중앙 «긴급출동 바로요청» 빨간 칸 = 🚨 경광등만 (이중 글 0)' % key,
              d['dlines'] == 0 and d['artTxt'] == '🚨' and d['onceTitle'] == 1 and d['onceSub'] == 1 and d['onceJeongbi'] == 1,
              {'artTxt': d['artTxt'], 'dlines': d['dlines'], 'once': (d['onceTitle'], d['onceSub'], d['onceJeongbi'])})
        check('B2 %s — 흰 칸 «원터치 세트 / 긴급출동 바로요청 / 부제» · 잘림 0' % key,
              d['tag'] == '원터치 세트' and d['bTxt'] == '긴급출동 바로요청' and d['spTxt'] == DISPATCH_SUB and not d['bClip'] and not d['spClip'],
              {'tag': d['tag'], 'b': d['bTxt'], 'sp': d['spTxt'], 'clip': (d['bClip'], d['spClip'])})
        check('B3 %s — 경광등 art 안(겹침·넘침 0) · 크기 %.0fpx' % (key, d['sirenFs']), d['inside'] and d['sirenFs'] >= 26, {'sir': d['sir'], 'art': d['art']})
        check('B4 %s — 공지 TV 중앙일 때 영상 카드(대체 아이콘 숨김)' % key, g['aiCenter']['video'] and g['aiCenter']['reelDisp'] != 'none' and g['aiCenter']['altDisp'] == 'none', g['aiCenter'])
        check('B5 %s — 공지 TV 사이드(is-l/l2) — 레키 포스터 썸네일 유지 · 빈 카메라 아이콘 0' % key,
              ('poster.jpg' in g['aiSide']['bg']) and g['aiSide']['altDisp'] == 'none' and g['aiSide']['reelDisp'] == 'none' and 'poster.jpg' in g['aiSide2']['bg'] and g['aiSide2']['altDisp'] == 'none',
              {'side': g['aiSide'], 'side2': g['aiSide2']})
        check('B6 %s — 가로 넘침 0 · 페이지 오류 0' % key, g['ox'] == 0 and not errs, (g['ox'], errs[:1]))
        sw = ev(pg, SWEEP_JS)
        bad = [r['k'] for r in sw['rows'] if r['bClip'] or r['spClip'] or r['lbClip'] or r['ox'] != 0]
        check('B7 %s — 15장 전수(중앙 순환) 제목·부제 잘림 0 · 넘침 0 · 끝 «15 / 15»' % key, not bad and sw['oxmax'] == 0 and sw['last'] == '15 / 15', {'bad': bad, 'last': sw['last']})
        ev(pg, "()=>{ var ds=[].slice.call(document.querySelectorAll('#pfDeck .tr-pf-card')); var i=ds.findIndex(function(c){return c.getAttribute('data-pf')==='set:dispatch';}); window.__talk.setPfIdx(i); }")
        pg.wait_for_timeout(400)
        if w == 412 and h == 900 and mode == 'big' and scheme == 'light':
            pg.screenshot(path=RAW + '/home_412x900_big.png')
        ctx.close()
    out['home'] = res
    return res

# ══════════════════════════════════════════════════════════════════════════════
# C. 4갈래 가입 세트 — ① 탭별 색 · ② 헤더 1줄·보험사 선택 · (조종) 선택칸 2개·사업자번호
# ══════════════════════════════════════════════════════════════════════════════
def signup_checks(br, out):
    print('\n=== C. 4갈래 가입 세트 — ① 탭별 색(대비 4.5) · ② 내 차 정보 1줄 · 보험사 선택 · (조종) 선택칸/사업자번호 ===', flush=True)
    ctx, pg, errs = open_app(br, 412, 900, 'light', 'big')
    ev(pg, "()=>{ window.__talk.signupOpen('customer',{info:true}); }"); pg.wait_for_timeout(600)
    res = {'tabs': {}}
    sig = {}
    for kind in ('customer', 'driver', 'shop', 'fleet'):
        if kind != 'customer':
            ev(pg, "()=>{ var b=document.querySelector('#suBody [data-sukind=\"%s\"]'); if(b) b.click(); }" % kind); pg.wait_for_timeout(450)
        g = ev(pg, SIGNUP_TAB_JS); res['tabs'][kind] = g
        sig[kind] = {'tab': g['tabBg'], 'save': g['saveBg'], 'badge': g['badgeBg']}
        pg.screenshot(path=RAW + '/tab_%s_412x900_big.png' % kind)
        check('C1-① %s — 선택 탭 고유 색 · 흰 글씨 대비 %.2f (≥4.5)' % (kind, g['tabCr']), g['kind'] == kind and g['tabCr'] >= 4.5 and g['saveCr'] >= 4.5 and g['badgeCr'] >= 4.5 and g['benCr'] >= 4.5,
              {'tabCr': g['tabCr'], 'saveCr': g['saveCr'], 'badgeCr': g['badgeCr'], 'benCr': g['benCr'], 'tabBg': g['tabBg'], 'saveBg': g['saveBg']})
        check('C2-① %s — 탭·저장 버튼·혜택 배지 같은 팔레트 공유(서로 다른 탭 색)' % kind,
              g['tabBg'] == g['saveBg'] == g['badgeBg'] and len(g['tabBg']) == 3, {'tab': g['tabBg'], 'save': g['saveBg'], 'badge': g['badgeBg']})
        check('C3-② %s — «내 차 정보» 1줄 고정 (nowrap · 높이 %.1f)' % (kind, g['title']['h']),
              g['title']['t'] == '내 차 정보' and g['title']['ws'] == 'nowrap' and g['title']['h'] <= 40 and g['title']['h'] <= g['title']['lh'] + 10 and not g['title']['clip'] and not g['sub']['ovl'] and g['sub']['to'] == 'ellipsis',
              g['title'])
        check('C4-② %s — 탭 라벨 잘림 0 · 가로 넘침 0' % kind, all(not t['clip'] for t in g['labels']) and g['ox'] == 0, [t['t'] for t in g['labels'] if t['clip']])
        if kind == 'customer':
            check('C5-② «가입 보험사» 기본 옵션 «보험사 선택» — 잘림 0 (선택 안 함 문구 제거)', g['sel'] and g['sel']['txt'] == '보험사 선택' and not g['sel']['clip'] and g['sel']['opts'] == 10, g['sel'])
            pg.screenshot(path=RAW + '/signup_customer_412x900_big.png')
        if kind in ('shop', 'fleet'):
            labels = [x['t'] for x in g['labels']]
            has2 = all(any(x.startswith(o) for x in labels) for o in OPT_LABELS)
            reqs = [x['req'] for x in g['labels'] if x['t'].startswith('사업장 주소') or x['t'].startswith('세금계산서 이메일')]
            phs = {f['id']: f['ph'] for f in g['flds']}
            check('C6 %s — (조종) 선택칸 2개 «사업장 주소 (선택)·세금계산서 이메일 (선택)» · 필수 아님 · placeholder 일치' % kind,
                  has2 and reqs == [False, False] and phs.get('addr') == OPT_PH['addr'] and phs.get('email') == OPT_PH['email'],
                  {'labels': labels, 'reqs': reqs, 'ph': {k: phs.get(k) for k in ('addr', 'email')}})
            na = g['noAttrs']
            check('C7 %s — 사업자등록번호 inputmode=numeric · maxlength=12 · autocomplete=off' % kind,
                  na and na['im'] == 'numeric' and na['ml'] == '12' and na['ac'] == 'off', na)
            # 자동 하이픈 실측
            ev(pg, "()=>{ var e=document.querySelector('#su-no'); e.value=''; e.focus(); }")
            pg.keyboard.type('3481203479', delay=10); pg.wait_for_timeout(150)
            v1 = ev(pg, "()=>document.querySelector('#su-no').value")
            ev(pg, "()=>{ var e=document.querySelector('#su-no'); e.value=''; e.focus(); }")
            pg.keyboard.type('348120347999', delay=8); pg.wait_for_timeout(150)
            v2 = ev(pg, "()=>document.querySelector('#su-no').value")
            ev(pg, "()=>{ var e=document.querySelector('#su-no'); e.value=''; e.focus(); }")
            pg.keyboard.type('1234', delay=10); pg.wait_for_timeout(120)
            v3 = ev(pg, "()=>document.querySelector('#su-no').value")
            check('C8 %s — 사업자등록번호 자동 하이픈 실측 «3481203479»→«%s» · 10자리 초과 무시 · 부분 «1234»→«%s»' % (kind, v1, v3),
                  v1 == '348-12-03479' and v2 == '348-12-03479' and v3 == '123-4', {'v1': v1, 'v2': v2, 'v3': v3})
            ev(pg, "()=>{ var e=document.querySelector('#su-no'); e.value=''; e.dispatchEvent(new Event('input',{bubbles:true})); }")
            pg.screenshot(path=RAW + '/signup_shop_412x900_big.png' if kind == 'shop' else RAW + '/signup_fleet_412x900_big.png')
        check('C9 %s — 전화 입력칸 inputmode=tel 누락 0' % kind, len(g['telIn']) > 0 and all(x == 'tel' for x in g['telIn']), g['telIn'])
    # 탭별 색 서로 다름
    uniq_t = len({json.dumps(sig[k]['tab']) for k in sig})
    uniq_s = len({json.dumps(sig[k]['save']) for k in sig})
    uniq_b = len({json.dumps(sig[k]['badge']) for k in sig})
    check('C10-① 4탭 색 서로 다름 실측 — 탭 %.0f/4 · 저장 %.0f/4 · 배지 %.0f/4' % (uniq_t, uniq_s, uniq_b), uniq_t == 4 and uniq_s == 4 and uniq_b == 4)
    # 색 계열 확인 (고객=에메랄드, 차주·기사=블루, 견인 업체=앰버/오렌지, 물류·법인=인디고/퍼플)
    mid = {k: sig[k]['tab'][1] for k in sig}
    hue_ok = (mid['customer'][1] > mid['customer'][0] and mid['customer'][1] > mid['customer'][2]
              and mid['driver'][2] > mid['driver'][0] and mid['driver'][2] > mid['driver'][1]
              and mid['shop'][0] > mid['shop'][1] > mid['shop'][2]
              and mid['fleet'][2] > mid['fleet'][0] and mid['fleet'][2] > mid['fleet'][1] and mid['fleet'][0] > mid['fleet'][1])
    check('C11-① 색 계열 — 고객 초록 · 차주·기사 블루 · 견인 업체 주황 · 물류·법인 인디고/퍼플', hue_ok, mid)
    # (조종) 선택칸 비운 채 저장 통과 + 필수 누락 팝업에 선택칸 없음
    ev(pg, "()=>{ var b=document.querySelector('#suBody [data-sukind=\"shop\"]'); if(b) b.click(); }"); pg.wait_for_timeout(400)
    ev(pg, "()=>{ var set=function(id,v){var e=document.querySelector('#su-'+id); e.value=v; e.dispatchEvent(new Event('input',{bubbles:true}));}; set('name','행복렉카'); set('ceo','홍길동'); }")
    ev(pg, "()=>{ var e=document.querySelector('#su-tel'); e.value='010-1234-5678'; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true})); var a=document.querySelector('#su-area'); a.value='경기 안산'; a.dispatchEvent(new Event('input',{bubbles:true})); }")
    ev(pg, "()=>document.querySelector('#suSave').click()"); pg.wait_for_timeout(500)
    miss = ev(pg, "()=>({pop: window.__talkSignupPop||null, signed: window.__talkSignup||null, hidden: (document.querySelector('#suMissPop')||{}).hidden})")
    check('C12 (조종) 견인 업체 — 선택칸 비운 채 저장 통과 (필수 누락 팝업 안 뜸)', bool(miss['signed'] and miss['signed'].get('saved')) and miss['hidden'] is True, {'saved': (miss['signed'] or {}).get('saved'), 'pop': miss['pop']})
    ls1 = ev(pg, "()=>JSON.parse(localStorage.getItem('rk-partner-last-v1')||'null')")
    check('C13 (조종) 견인 업체 저장값 — addr·email·no 빈 문자열로 통과', bool(ls1) and ls1.get('addr') == '' and ls1.get('email') == '' and ls1.get('no') == '' and ls1.get('name') == '행복렉카', {k: (ls1 or {}).get(k) for k in ('name', 'addr', 'email', 'no')})
    # 물류·법인: 필수 누락 팝업에 선택칸 없음 → 채워 저장 통과
    ev(pg, "()=>{ var b=document.querySelector('#suBody [data-sukind=\"fleet\"]'); if(b) b.click(); }"); pg.wait_for_timeout(400)
    ev(pg, "()=>document.querySelector('#suSave').click()"); pg.wait_for_timeout(400)
    pop = ev(pg, "()=>window.__talkSignupPop||null")
    check('C14 물류·법인 — 필수 누락 팝업 missing 에 선택칸(no·addr·email) 미포함', bool(pop) and pop.get('open') and ('addr' not in pop.get('missing', [])) and ('email' not in pop.get('missing', [])) and ('no' not in pop.get('missing', [])), (pop or {}).get('missing'))
    ev(pg, "()=>{ document.querySelector('#suPopBd').click(); }"); pg.wait_for_timeout(200)
    ev(pg, "()=>{ var set=function(id,v){var e=document.querySelector('#su-'+id); e.value=v; e.dispatchEvent(new Event('input',{bubbles:true}));}; set('name','한진물류'); set('ceo','홍길동'); var t=document.querySelector('#su-tel'); t.value='010-2222-3333'; t.dispatchEvent(new Event('input',{bubbles:true})); set('area','경기 안산'); }")
    ev(pg, "()=>document.querySelector('#suSave').click()"); pg.wait_for_timeout(500)
    fleetSaved = ev(pg, "()=>{ var s=JSON.parse(localStorage.getItem('rk_fleet_reg_v1')||'null'); return {s:s, saved:(window.__talkSignup||{}).saved}; }")
    check('C15 (조종) 물류·법인 — 선택칸 비운 채 저장 통과 (addr·email·no 빈 값)', bool(fleetSaved['s'] and fleetSaved['s'].get('name') == '한진물류' and fleetSaved['s'].get('addr') == '' and fleetSaved['s'].get('email') == '' and fleetSaved['s'].get('no') == ''), {k: (fleetSaved['s'] or {}).get(k) for k in ('name','addr','email','no')})
    check('C16 가로 넘침 0 · 페이지 오류 0', ev(pg, "()=>Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)-window.innerWidth") == 0 and not errs, errs[:2])
    ev(pg, "()=>window.__talk.signupClose(true)")
    out['signup'] = res
    ctx.close()
    return res

# ══════════════════════════════════════════════════════════════════════════════
# D. ⑤ [카메라] 반투명 촬영 안내 가이드
# ══════════════════════════════════════════════════════════════════════════════
def camguide_checks(br, out):
    print('\n=== D. ⑤ [카메라] 반투명 촬영 안내 가이드 — 탭별 문구 · [다시 보지 않기] ===', flush=True)
    ctx, pg, errs = open_app(br, 412, 900, 'light', 'big')
    ev(pg, "()=>{ window.__talk.signupOpen('customer',{info:true}); }"); pg.wait_for_timeout(500)
    res = {}
    for kind in ('customer', 'driver', 'shop', 'fleet'):
        if kind != 'customer':
            ev(pg, "()=>{ var b=document.querySelector('#suBody [data-sukind=\"%s\"]'); if(b) b.click(); }" % kind); pg.wait_for_timeout(400)
        ev(pg, "()=>document.querySelector('#suCamBtn').click()"); pg.wait_for_timeout(400)
        g = ev(pg, r"""()=>{ %s
          var g=document.querySelector('#suCamGuide'), bd=document.querySelector('#suCamBd'), t=document.querySelector('#suCamGuideTxt');
          var cs=getComputedStyle(bd), gs=getComputedStyle(g); var r=R(g);
          return {open: !g.hidden && V(g), bdOpen: !bd.hidden && V(bd), txt:T(t), ttl:T(document.querySelector('#suCamGuideTtl')),
            bdColor:cs.backgroundColor, bdBlur:cs.backdropFilter||cs.webkitBackdropFilter, gBg:gs.backgroundColor, gBlur:gs.backdropFilter||gs.webkitBackdropFilter,
            inside: r.l>=0 && r.r<=window.innerWidth+1 && r.t>=0 && r.b<=window.innerHeight+1, r:r,
            skipChk: !!document.querySelector('#suCamGuideSkip') && !document.querySelector('#suCamGuideSkip').checked,
            goTxt: T(document.querySelector('#suCamGo')), state: window.__talkSignupCamGuide||null}; }""" % R_JS())
        res[kind] = g
        alpha = 1.0
        m = re.search(r'rgba?\([^,]+,[^,]+,[^,]+,\s*([0-9.]+)\)', g['bdColor'] or '')
        if m: alpha = float(m.group(1))
        check('D1 %s — 반투명 가이드 열림 · 문구 일치 «%s»' % (kind, CAM_GUIDES[kind][:22]),
              g['open'] and g['bdOpen'] and g['txt'] == CAM_GUIDES[kind] and g['inside'] and alpha < 0.95 and ('blur' in (g['bdBlur'] or '')), {'txt': g['txt'], 'alpha': alpha, 'blur': g['bdBlur'], 'inside': g['inside']})
        check('D2 %s — 제목 «%s 촬영 안내» · [촬영 시작] 버튼 · [다시 보지 않기] 체크박스' % (kind, TAB_LABELS[kind]),
              g['ttl'] == TAB_LABELS[kind] + ' 촬영 안내' and g['goTxt'] == '촬영 시작' and g['skipChk'], {'ttl': g['ttl'], 'go': g['goTxt'], 'skipChk': g['skipChk']})
        if kind == 'customer':
            pg.screenshot(path=RAW + '/camguide_412x900_big.png')
        # X 닫기
        ev(pg, "()=>document.querySelector('.tr-su-camguide-x').click()"); pg.wait_for_timeout(250)
        closed = ev(pg, "()=>document.querySelector('#suCamGuide').hidden && document.querySelector('#suCamBd').hidden")
        check('D3 %s — ✕ 닫기 → 가이드·배경 숨김' % kind, closed is True)
    # [다시 보지 않기] → [촬영 시작] → 파일 선택기 · 이후 [카메라]는 가이드 건너뛰고 바로 선택기
    ev(pg, "()=>{ var b=document.querySelector('#suBody [data-sukind=\"shop\"]'); if(b) b.click(); }"); pg.wait_for_timeout(350)
    ev(pg, "()=>document.querySelector('#suCamBtn').click()"); pg.wait_for_timeout(350)
    ev(pg, "()=>{ var c=document.querySelector('#suCamGuideSkip'); c.checked=true; }")
    chooser_ok = False
    try:
        with pg.expect_file_chooser(timeout=5000) as fc:
            ev(pg, "()=>document.querySelector('#suCamGo').click()")
        chooser_ok = True
    except Exception:
        chooser_ok = False
    pg.wait_for_timeout(400)
    st1 = ev(pg, "()=>({skip: localStorage.getItem('rk_su_camguide_skip_v1'), start: window.__talkSignupCamStart||null, guideHidden: document.querySelector('#suCamGuide').hidden})")
    check('D4 [다시 보지 않기] 체크 + [촬영 시작] → 파일 선택기 열림 · skip 기억 · 가이드 닫힘', chooser_ok and st1['skip'] == '1' and (st1['start'] or {}).get('skip') is True and st1['guideHidden'] is True, st1)
    chooser2 = False
    try:
        with pg.expect_file_chooser(timeout=5000) as fc2:
            ev(pg, "()=>document.querySelector('#suCamBtn').click()")
        chooser2 = True
    except Exception:
        chooser2 = False
    pg.wait_for_timeout(300)
    st2 = ev(pg, "()=>({hidden: document.querySelector('#suCamGuide').hidden, st: window.__talkSignupCamGuide||null})")
    check('D5 [다시 보지 않기] 후 [카메라] → 가이드 건너뛰고 바로 선택기 열림', chooser2 and st2['hidden'] is True, st2)
    ev(pg, "()=>{ try{ localStorage.removeItem('rk_su_camguide_skip_v1'); }catch(e){} }")
    ev(pg, "()=>document.querySelector('#suCamBtn').click()"); pg.wait_for_timeout(350)
    reOpen = ev(pg, "()=>!document.querySelector('#suCamGuide').hidden")
    check('D6 skip 해제 후 [카메라] → 가이드 다시 표시', reOpen is True)
    ev(pg, "()=>document.querySelector('.tr-su-camguide-x').click()")
    check('D7 페이지 오류 0', not errs, errs[:2])
    ev(pg, "()=>window.__talk.signupClose(true)")
    out['camguide'] = res
    ctx.close()
    return res

# ══════════════════════════════════════════════════════════════════════════════
# E. (조종) 사진 첨부 → 썸네일/«사진 첨부됨» → 저장 → 재열기·새로고침 유지 · 4탭 OCR 분배
# ══════════════════════════════════════════════════════════════════════════════
def photo_checks(br, out):
    print('\n=== E. (조종) 사진 첨부 → «사진 첨부됨» → 저장 → 재열기·새로고침 유지 · 4탭 OCR 실측 ===', flush=True)
    make_samples()
    res = {}
    # ── 1) 고객 탭: [카메라] 가이드 → [촬영 시작] → 파일 선택 → 썸네일 → OCR → 저장 → 재열기 → 새로고침
    ctx, pg, errs = open_app(br, 412, 900, 'light', 'big')
    ev(pg, "()=>{ window.__talk.signupOpen('customer',{info:true}); }"); pg.wait_for_timeout(500)
    ev(pg, "()=>document.querySelector('#suCamBtn').click()"); pg.wait_for_timeout(350)
    t0 = time.time()
    chooser_ok = False
    try:
        with pg.expect_file_chooser(timeout=5000) as fc:
            ev(pg, "()=>document.querySelector('#suCamGo').click()")
        fc.value.set_files(SAMPLES + '/car_reg.png'); chooser_ok = True
    except Exception as e:
        res['chooser_err'] = str(e)[:120]
    thumb_ok = wait(pg, "()=>{ var p=document.querySelector('.tr-su-prev'); var i=p?p.querySelector('img'):null; return !!(i && i.complete && i.naturalWidth>0); }", 40, 100)
    t_thumb = round((time.time() - t0) * 1000)
    pg.wait_for_timeout(250)
    prev = ev(pg, "()=>{ %s var p=document.querySelector('.tr-su-prev'); var tx=p?p.querySelector('.tr-su-prevtx'):null; var im=p?p.querySelector('img'):null; return {txt:tx?T(tx):'', badge: tx&&tx.querySelector('b')?T(tx.querySelector('b')):'', name: tx&&tx.querySelector('i')?T(tx.querySelector('i')):'', img: im?{w:im.naturalWidth,h:im.naturalHeight,src:(im.getAttribute('src')||'').slice(0,30)}:null}; }" % R_JS())
    check('E1 고객 — [카메라] 안내 → [촬영 시작] → 파일 선택기 열림', chooser_ok and not errs, res.get('chooser_err', ''))
    check('E2 고객 — 사진 선택 즉시 시트 안 썸네일 + «사진 첨부됨» 배지 (%dms)' % t_thumb, thumb_ok and prev['badge'] == '사진 첨부됨' and prev['name'] == 'car_reg.png' and prev['img'] and prev['img']['w'] > 0, {'prev': prev, 'ms': t_thumb})
    pg.screenshot(path=RAW + '/photo_attach_412x900_big.png')
    ocr_done = wait(pg, "()=>{ var o=window.__talkSignupOcr; return o && !o.busy && o.pct===100; }", 240, 250)
    pg.wait_for_timeout(300)
    ocr = ev(pg, "()=>window.__talkSignupOcr")
    vals = ev(pg, "()=>{ var o={}; document.querySelectorAll('#suBody [data-suf]').forEach(function(i){o[i.getAttribute('data-suf')]=i.value;}); return o; }")
    res['customer_ocr'] = {'ocr': ocr, 'vals': vals}
    ok_c = ('12가3456' in (vals.get('car') or '')) and vals.get('name') == '홍길동' and ('포터2' in (vals.get('model') or '')) and ('경기 안산' in (vals.get('area') or '')) and vals.get('tel') == '010-1234-5678'
    check('E3 고객 — 실제 OCR 자동 분배 (성함·연락처·차량번호·차종·운행지역)', ocr_done and not (ocr or {}).get('err') and ok_c, {'msg': (ocr or {}).get('msg'), 'err': (ocr or {}).get('err'), 'vals': vals})
    pg.screenshot(path=RAW + '/photo_ocr_customer_412x900_big.png')
    # 저장
    ev(pg, "()=>document.querySelector('#suSave').click()"); pg.wait_for_timeout(700)
    sv = ev(pg, r"""()=>{ var done=document.querySelector('#suDone'); var ph=null; try{ ph=JSON.parse(localStorage.getItem('rk_su_photo_v1')||'null'); }catch(e){}
      var key=null; try{ key=JSON.parse(localStorage.getItem('rk_cust_car_v1')||'null'); }catch(e){}
      var st=window.__talkSignup||null;
      return {done: !!done, doneTxt: done?done.innerText.replace(/\s+/g,' ').trim():'', saved: st?!!st.saved:false, photoField: st?st.photo:null,
        photo: ph && ph.customer ? {name: ph.customer.name, len: (ph.customer.data||'').length, head:(ph.customer.data||'').slice(0,23), at: ph.customer.at} : null,
        key: key?{car:key.car, name:key.name, savedAt:key.savedAt}:null}; }""")
    res['customer_save'] = sv
    check('E4 고객 — [정보 저장하기] → 완료 카드 «사진 1장 첨부됨 · 이 폰에 보관» · 본문 저장', sv['done'] and sv['saved'] and ('1장 첨부됨 · 이 폰에 보관' in sv['doneTxt']) and sv['key'] and ('12가3456' in (sv['key'].get('car') or '')), sv)
    check('E5 고객 — 사진 데이터가 이 폰(localStorage rk_su_photo_v1)에 실제 보관됨', bool(sv['photo']) and sv['photo']['len'] > 2000 and sv['photo']['head'].startswith('data:image/jpeg') and sv['photo']['name'] == 'car_reg.png', sv['photo'])
    pg.screenshot(path=RAW + '/photo_saved_412x900_big.png')
    # 닫았다 다시 열기
    ev(pg, "()=>window.__talk.signupClose(true)"); pg.wait_for_timeout(300)
    ev(pg, "()=>window.__talk.signupOpen('customer',{info:true})"); pg.wait_for_timeout(500)
    re1 = ev(pg, r"""()=>{ var p=document.querySelector('.tr-su-prev'); var i=p?p.querySelector('img'):null;
      var o={}; document.querySelectorAll('#suBody [data-suf]').forEach(function(x){o[x.getAttribute('data-suf')]=x.value;});
      return {prev:!!p, txt:p?p.innerText.replace(/\s+/g,' ').trim():'', imgOk:!!(i&&i.complete&&i.naturalWidth>0), vals:o}; }""")
    res['reopen'] = re1
    check('E6 고객 — 시트 닫았다 다시 열기 → 사진 썸네일·«사진 첨부됨»·입력값 유지', re1['prev'] and re1['imgOk'] and ('사진 첨부됨' in re1['txt']) and ('12가3456' in (re1['vals'].get('car') or '')), {'txt': re1['txt'], 'imgOk': re1['imgOk'], 'car': re1['vals'].get('car')})
    # 새로고침
    pg.reload(wait_until='domcontentloaded'); pg.wait_for_timeout(2200)
    wait(pg, "()=>!!(window.__talk && window.__talk.openView && document.querySelectorAll('#pfDeck .tr-pf-card').length>0)", 100, 250)
    ev(pg, "()=>window.__talk.signupOpen('customer',{info:true})"); pg.wait_for_timeout(500)
    re2 = ev(pg, r"""()=>{ var p=document.querySelector('.tr-su-prev'); var i=p?p.querySelector('img'):null;
      var o={}; document.querySelectorAll('#suBody [data-suf]').forEach(function(x){o[x.getAttribute('data-suf')]=x.value;});
      return {prev:!!p, txt:p?p.innerText.replace(/\s+/g,' ').trim():'', imgOk:!!(i&&i.complete&&i.naturalWidth>0), vals:o}; }""")
    res['reload'] = re2
    check('E7 고객 — 새로고침 후에도 사진 썸네일·«사진 첨부됨»·입력값 유지', re2['prev'] and re2['imgOk'] and ('사진 첨부됨' in re2['txt']) and ('12가3456' in (re2['vals'].get('car') or '')), {'txt': re2['txt'], 'imgOk': re2['imgOk'], 'car': re2['vals'].get('car')})
    pg.screenshot(path=RAW + '/photo_after_reload_412x900_big.png')
    # ✕ 빼기 → 보관 사진도 삭제
    ev(pg, "()=>{ var b=document.querySelector('#suPhotoX'); if(b) b.click(); }"); pg.wait_for_timeout(350)
    rm = ev(pg, "()=>{ var ph=null; try{ ph=JSON.parse(localStorage.getItem('rk_su_photo_v1')||'null'); }catch(e){} return {prev:!!document.querySelector('.tr-su-prev'), has: !!(ph&&ph.customer)}; }")
    check('E8 고객 — 사진 빼기(✕) → 썸네일 제거 · 보관함에서도 삭제', rm['prev'] is False and rm['has'] is False, rm)
    ev(pg, "()=>window.__talk.signupClose(true)")
    ctx.close()

    # ── 2) 4탭 OCR 자동 분배 실측 (새 컨텍스트 — 저장값 없음)
    ctx2, pg2, errs2 = open_app(br, 412, 900, 'light', 'big')
    ev(pg2, "()=>{ window.__talk.signupOpen('customer',{info:true}); }"); pg2.wait_for_timeout(500)
    ocr_res = {}
    plan = [('customer', 'car_reg.png', ['name', 'tel', 'car', 'model', 'area']),
            ('driver', 'car_reg.png', ['name', 'tel', 'car', 'model', 'area']),
            ('shop', 'biz_reg.png', ['name', 'ceo', 'tel', 'area', 'no', 'kind', 'addr', 'email']),
            ('fleet', 'biz_reg.png', ['name', 'ceo', 'tel', 'area', 'no', 'addr', 'email'])]
    for kind, img, want in plan:
        if kind != 'customer':
            ev(pg2, "()=>{ var b=document.querySelector('#suBody [data-sukind=\"%s\"]'); if(b) b.click(); }" % kind); pg2.wait_for_timeout(400)
        ev(pg2, "()=>{ var f=document.querySelector('#suGalFile'); f.value=''; }")
        try:
            with pg2.expect_file_chooser(timeout=4000) as fc2:
                ev(pg2, "()=>document.querySelector('#suGalBtn').click()")
            fc2.value.set_files(SAMPLES + '/' + img)
        except Exception as e:
            ocr_res[kind] = {'err': 'chooser ' + str(e)[:80]}; continue
        done = wait(pg2, "()=>{ var o=window.__talkSignupOcr; return o && !o.busy && o.pct===100; }", 240, 250)
        pg2.wait_for_timeout(250)
        o = ev(pg2, "()=>window.__talkSignupOcr")
        v = ev(pg2, "()=>{ var o={}; document.querySelectorAll('#suBody [data-suf]').forEach(function(i){o[i.getAttribute('data-suf')]=i.value;}); return o; }")
        doc_used = ev(pg2, "()=>({docscan: typeof window.__rkDocScanOpened, doc: (window.__talkSignupOcr||{}).doc})")
        ocr_res[kind] = {'msg': (o or {}).get('msg'), 'err': (o or {}).get('err'), 'doc': (o or {}).get('doc'), 'filled': (o or {}).get('filled'), 'vals': v, 'docscan': doc_used}
        if kind == 'shop':
            pg2.screenshot(path=RAW + '/ocr_shop_412x900_big.png')
    # 판정
    c = ocr_res.get('customer', {})
    d = ocr_res.get('driver', {})
    s = ocr_res.get('shop', {})
    f = ocr_res.get('fleet', {})
    check('E9 고객 탭 OCR 자동 분배 — 사진 → 성함·연락처·차량번호·차종·운행지역 (실제 Tesseract)',
          '홍길동' in (c.get('vals', {}).get('name') or '') and '12가3456' in (c.get('vals', {}).get('car') or '') and '포터2' in (c.get('vals', {}).get('model') or '') and '경기 안산' in (c.get('vals', {}).get('area') or '') and '010-1234-5678' in (c.get('vals', {}).get('tel') or ''), c)
    check('E10 차주·기사 탭 OCR 자동 분배 — 사진 → 성함·연락처·차량번호·차종·활동지역',
          '홍길동' in (d.get('vals', {}).get('name') or '') and '12가3456' in (d.get('vals', {}).get('car') or '') and '포터2' in (d.get('vals', {}).get('model') or '') and '경기 안산' in (d.get('vals', {}).get('area') or '') and '010-1234-5678' in (d.get('vals', {}).get('tel') or ''), d)
    check('E11 견인 업체 탭 OCR 자동 분배 — 사진 → 상호·대표자·연락처·지역·사업자번호·업종·주소·이메일',
          '행복렉카' in (s.get('vals', {}).get('name') or '') and '홍길동' in (s.get('vals', {}).get('ceo') or '') and '123-45-67890' in (s.get('vals', {}).get('no') or '') and '운수업' in (s.get('vals', {}).get('kind') or '') and '경기 안산시 상록구' in (s.get('vals', {}).get('addr') or '') and 'example@company.com' in (s.get('vals', {}).get('email') or '') and '경기 안산' in (s.get('vals', {}).get('area') or ''), s)
    check('E12 물류·법인 탭 OCR 자동 분배 — 사진 → 회사명·담당자·연락처·지역·사업자번호·주소·이메일',
          '행복렉카' in (f.get('vals', {}).get('name') or '') and '홍길동' in (f.get('vals', {}).get('ceo') or '') and '123-45-67890' in (f.get('vals', {}).get('no') or '') and '경기 안산시 상록구' in (f.get('vals', {}).get('addr') or '') and 'example@company.com' in (f.get('vals', {}).get('email') or '') and '경기 안산' in (f.get('vals', {}).get('area') or ''), f)
    ds_used = any((v.get('docscan', {}).get('docscan') != 'undefined') for v in ocr_res.values())
    res['ocr4'] = ocr_res
    res['rkDocScanConnected'] = False
    res['rkDocScanNote'] = ('가입 시트 [카메라]/[갤러리] 사진은 talk-mode.js 내장 Tesseract.js(kor+eng) 경로(suOcrStart→suOcrDone→suOcrExtract→suOcrValsFor)로 동작한다. '
                            'rk-docscan-v655.js(/api/vision + rk-field-v793 rkCamOcrAsk 구조화)는 [자동인식 카메라] 화면에서만 수동 연결(견인 업체 rkSignupFillFromText · 고객 rkCustFillFromText)이고 '
                            '가입 시트 [카메라] 버튼과는 미연결이다. 이번 검증 중 rk-docscan 경로 호출 0건(docscan=%s).' % ds_used)
    check('E13 4탭 OCR 은 talk-mode 내장 Tesseract 경로 (rk-docscan 호출 0) · 오류 0', (not ds_used) and not errs2, {'docscan_used': ds_used, 'errs': errs2[:2]})
    ev(pg2, "()=>window.__talk.signupClose(true)")
    ctx2.close()
    out['photo'] = res
    return res

# ══════════════════════════════════════════════════════════════════════════════
# F. 6규격 × 큰글씨/스마트 × 다크 — 넘침·잘림·겹침 0
# ══════════════════════════════════════════════════════════════════════════════
LAY_HOME_JS = "()=>{ %s\n" % R_JS() + r"""
 var ds=[].slice.call(document.querySelectorAll('#pfDeck .tr-pf-card'));
 var iD=ds.findIndex(function(c){return c.getAttribute('data-pf')==='set:dispatch';});
 window.__talk.setPfIdx(iD);
 var d=document.querySelector('#pfDeck .tr-pf-card[data-pf="set:dispatch"]'); var art=d.querySelector('.tr-pf-art'), sir=d.querySelector('.tr-pf-siren'), lb=d.querySelector('.tr-pf-lb');
 var a=R(art), sr=R(sir);
 var aic=document.querySelector('#pfDeck .tr-pf-card[data-pf="ai"]'); var aart=aic.querySelector('.tr-pf-art');
 return {ox:ox(), center:d.classList.contains('is-c'), sirenInside: sr && sr.t>=a.t-1 && sr.b<=a.b+1 && sr.l>=a.l-1 && sr.r<=a.r+1,
   bClip:clip(lb.querySelector('b')), spClip:clip(lb.querySelector('span')), dlines:d.querySelectorAll('.tr-pf-dlines').length,
   aiBg: getComputedStyle(aart).backgroundImage, aiAlt: getComputedStyle(aic.querySelector('.tr-pf-alt')).display, aiCls: aic.className};
}
"""
LAY_SU_JS = "()=>{ %s\n" % R_JS() + r"""
 var body=document.querySelector('#suBody');
 var t=document.querySelector('#suTitle'), save=document.querySelector('#suSave'), ben=document.querySelector('#suBenefit');
 var tabs=[].slice.call(document.querySelectorAll('#suBody .tr-su-tab'));
 var fields=[].slice.call(document.querySelectorAll('#suBody .tr-su-f'));
 var badClip=[], badOvl=[];
 tabs.forEach(function(x){ if(clip(x)) badClip.push('tab:'+T(x)); });
 fields.forEach(function(f){ var lb=f.querySelector('.tr-su-lb'); if(lb && clip(lb)) badClip.push('lb:'+T(lb)); });
 fields.forEach(function(a,i){ fields.forEach(function(b,j){ if(j>i && ovl(R(a),R(b))) badOvl.push('fld'); }); });
 tabs.forEach(function(a,i){ tabs.forEach(function(b,j){ if(j>i && ovl(R(a),R(b))) badOvl.push('tabovl'); }); });
 if(save && ben && ovl(R(save),R(ben))) badOvl.push('save-ben');
 var lastPriv=document.querySelector('#suBody .tr-su-priv');
 var sh=body.scrollHeight, ch=body.clientHeight, st=body.scrollTop;
 body.scrollTop=99999; var st2=body.scrollTop; var pr=R(lastPriv), br=body.getBoundingClientRect(); var okBottom=pr?(pr.b<=br.bottom+1.5):true; body.scrollTop=st;
 var scr = getComputedStyle(body).overflowY;
 return {ox:ox(), kind:document.querySelector('#signupPanel').getAttribute('data-suk'),
   titleWs:getComputedStyle(t).whiteSpace, titleH:R(t).h, titleTxt:T(t), subOvl:ovl(R(t),R(document.querySelector('#suSub'))),
   clips:badClip, ovls:badOvl, sh:sh, ch:ch, scrollable: sh>ch+1, scrollReachOk: okBottom, overflowY: scr,
   guide: (function(){ var g=document.querySelector('#suCamGuide'); return g && !g.hidden ? true : false; })()};
}
"""
LAY_GUIDE_JS = "()=>{ %s\n" % R_JS() + r"""
 var g=document.querySelector('#suCamGuide'), t=document.querySelector('#suCamGuideTxt');
 var r=R(g);
 return {open: !g.hidden, inside: r.l>=0 && r.r<=window.innerWidth+1 && r.t>=0 && r.b<=window.innerHeight+1, clipT: clip(t), txt:T(t), r:r, ox:ox()};
}
"""

def layout_checks(br, out):
    print('\n=== F. 6규격 × 큰글씨/스마트 × 다크 — 홈·4탭 가입시트·카메라 가이드 넘침·잘림·겹침 0 ===', flush=True)
    combos = []
    for (w, h) in VPS:
        combos.append((w, h, 'big', 'light')); combos.append((w, h, 'smart', 'light'))
    for (w, h) in VPS:
        combos.append((w, h, 'big', 'dark'))
    res = {}
    for (w, h, mode, scheme) in combos:
        key = '%dx%d_%s_%s' % (w, h, mode, scheme)
        ctx, pg, errs = open_app(br, w, h, scheme, mode)
        probs = []
        hm = ev(pg, LAY_HOME_JS)
        if hm['ox'] != 0: probs.append('home_ox=%s' % hm['ox'])
        if not hm['center']: probs.append('disp_not_center')
        if hm['dlines'] != 0: probs.append('dlines=%s' % hm['dlines'])
        if not hm['sirenInside']: probs.append('siren_out')
        if hm['bClip']: probs.append('disp_bClip')
        if hm['spClip']: probs.append('disp_spClip')
        if 'poster.jpg' not in hm['aiBg']: probs.append('aiSideNoPoster')
        if hm['aiAlt'] != 'none': probs.append('aiAltDisp=%s' % hm['aiAlt'])
        ev(pg, "()=>{ window.__talk.signupOpen('customer',{info:true}); }"); pg.wait_for_timeout(400)
        sres = {}
        for kind in ('customer', 'driver', 'shop', 'fleet'):
            if kind != 'customer':
                ev(pg, "()=>{ var b=document.querySelector('#suBody [data-sukind=\"%s\"]'); if(b) b.click(); }" % kind); pg.wait_for_timeout(350)
            sm = ev(pg, LAY_SU_JS); sres[kind] = sm
            if sm['ox'] != 0: probs.append(kind + '_ox=%s' % sm['ox'])
            if sm['kind'] != kind: probs.append(kind + '_kind=%s' % sm['kind'])
            if sm['titleWs'] != 'nowrap' or sm['titleH'] > 46 or sm['titleTxt'] != '내 차 정보': probs.append(kind + '_title=%s/%s' % (sm['titleWs'], sm['titleH']))
            if sm['subOvl']: probs.append(kind + '_subOvl')
            if sm['clips']: probs.append(kind + '_clip=' + ','.join(sm['clips'][:3]))
            if sm['ovls']: probs.append(kind + '_ovl=' + ','.join(sm['ovls'][:3]))
            if not sm['scrollReachOk']: probs.append(kind + '_cannotReachBottom')
            if sm['scrollable'] and sm['overflowY'] in ('visible', 'hidden'): probs.append(kind + '_scrollHidden')
        # 카메라 가이드
        ev(pg, "()=>{ window.__talk.signupClose(true); window.__talk.signupOpen('customer',{info:true}); }"); pg.wait_for_timeout(350)
        ev(pg, "()=>document.querySelector('#suCamBtn').click()"); pg.wait_for_timeout(350)
        gm = ev(pg, LAY_GUIDE_JS)
        if not gm['open']: probs.append('guide_not_open')
        if not gm['inside']: probs.append('guide_out')
        if gm['clipT']: probs.append('guide_txt_clip')
        if gm['ox'] != 0: probs.append('guide_ox=%s' % gm['ox'])
        if errs: probs.append('errs=' + str(errs[:1]))
        res[key] = {'probs': probs, 'home': hm, 'tabs': sres, 'guide': gm,
                    'scroll': {k: sres[k]['sh'] - sres[k]['ch'] for k in sres}}
        check('F %s — 홈·4탭·가이드 넘침/잘림/겹침 0 (스크롤 %s)' % (key, {k: max(0, res[key]['scroll'][k]) for k in res[key]['scroll']}),
              not probs, probs)
        ctx.close()
    out['layout'] = {k: {'probs': v['probs'], 'scroll': v['scroll']} for k, v in res.items()}
    return res

# ══════════════════════════════════════════════════════════════════════════════
# G. 미리보기 캡처 01~05
# ══════════════════════════════════════════════════════════════════════════════
def _wrap_draw(d, x, y, text, font, fill, maxw, lh=1.3):
    line = ''
    for ch in str(text):
        if d.textlength(line + ch, font=font) > maxw and line:
            d.text((x, y), line, font=font, fill=fill); y += int(font.size * lh) + 2; line = ch
        else:
            line += ch
    if line:
        d.text((x, y), line, font=font, fill=fill); y += int(font.size * lh) + 2
    return y

def _cap_foot():
    if LIVE:
        try: h = subprocess.check_output(['git', '-C', ROOT, 'rev-parse', '--short', 'HEAD'], text=True).strip()
        except Exception: h = '?'
        return 'v816c 실서버 배포 LIVE 검증 · 커밋 %s · worker.js·fleet_worker.js 무수정 · 412×900 큰글씨' % h
    return 'v816c 로컬 미리보기 · 커밋·푸시·배포 0건 (HEAD %s) · worker.js 무수정 · 412×900 큰글씨' % HEAD_BEFORE

def cap(im, text, sub=''):
    W = im.width
    f1 = ImageFont.truetype(FONT900, 15 if W < 500 else 18); f2 = ImageFont.truetype(FONT700, 11 if W < 500 else 12)
    tmp = Image.new('RGB', (W, 10)); td = ImageDraw.Draw(tmp)
    MAXW = W - 56
    def count(t, f, maxw):
        line = ''; n = 1
        for ch in str(t):
            if td.textlength(line + ch, font=f) > maxw and line: n += 1; line = ch
            else: line += ch
        return n
    n1 = count(text, f1, MAXW); n2 = count(sub, f2, MAXW) if sub else 0
    H = 10 + n1 * (int(f1.size * 1.3) + 2) + (n2 * (int(f2.size * 1.3) + 2) if n2 else 0) + 22
    out = Image.new('RGB', (W, im.height + H), (244, 248, 252)); d = ImageDraw.Draw(out)
    y = _wrap_draw(d, 12, 8, text, f1, (14, 96, 168), MAXW)
    if sub: y = _wrap_draw(d, 12, y + 1, sub, f2, (30, 60, 84), MAXW)
    d.text((12, y + 2), _cap_foot(), font=f2, fill=(4, 120, 72))
    out.paste(im, (0, H))
    return out

def side_by_side(a, b, gap=12, bg=(244, 248, 252)):
    H = max(a.height, b.height)
    out = Image.new('RGB', (a.width + gap + b.width, H), bg)
    out.paste(a, (0, 0)); out.paste(b, (a.width + gap, 0))
    return out

def compose_shots(out):
    print('\n=== G. 미리보기 캡처 01~05 ===', flush=True)
    s = {}
    im = Image.open(RAW + '/home_412x900_big.png').convert('RGB')
    s['01'] = cap(im, '① 홈 «긴급출동 바로요청» — 빨간 칸은 큼직한 경광등 아이콘만(이중 글 0) · 흰 칸에만 제목·부제 한 번',
                  '«원터치 세트 / 긴급출동 바로요청 / 견인·구난·사고·정비·빵구 / 위치기반 서비스» · 옆 «공지사항 TV» 카드에 레키 포스터 썸네일 유지(빈 카메라 아이콘 0)')
    s['01'].save(PREV + '/01_홈_긴급출동단일글_공지TV썸네일유지_412x900.png')
    im = Image.open(RAW + '/signup_customer_412x900_big.png').convert('RGB')
    s['02'] = cap(im, '② 4갈래 가입 세트 «고객» — 에메랄드/그린 탭 색 · «내 차 정보» 1줄 고정 · «가입 보험사» 기본 «보험사 선택» 안 잘림',
                  '선택 탭 · [정보 저장하기] · 이용 혜택 배지/체크가 고객 초록으로 통일 (흰 글씨 대비 ≥4.5:1)')
    s['02'].save(PREV + '/02_가입시트_고객초록_가입보험사안잘림_412x900.png')
    im = Image.open(RAW + '/signup_shop_412x900_big.png').convert('RGB')
    s['03'] = cap(im, '③ 4갈래 가입 세트 «견인 업체» — 앰버/오렌지 탭 색 · «내 차 정보» 1줄 고정 · (조종) 선택칸 2개 추가',
                  '사업장 주소 (선택) · 세금계산서 이메일 (선택) — 비어 있어도 저장 통과 · 사업자등록번호(선택) inputmode=numeric · «3481203479»→«348-12-03479» 자동 하이픈')
    s['03'].save(PREV + '/03_가입시트_견인업체주황_내차정보1줄_412x900.png')
    im = Image.open(RAW + '/camguide_412x900_big.png').convert('RGB')
    s['04'] = cap(im, '④ [카메라] 반투명 촬영 안내 가이드 — 앱 안 오버레이 먼저 → [촬영 시작] → <input capture> 카메라',
                  '탭별 문구 4종 · «사업자등록증 네 모서리가 다 보이게 밝은 곳에서 찍어 주세요.» · [다시 보지 않기] 체크박스')
    s['04'].save(PREV + '/04_가입시트_카메라반투명안내가이드_412x900.png')
    # 4탭 나란히 비교
    tabs = [('customer', '고객 — 에메랄드/그린'), ('driver', '차주·기사 — 블루'), ('shop', '견인 업체 — 앰버/오렌지'), ('fleet', '물류·법인 — 인디고/퍼플')]
    ims = [Image.open(RAW + '/tab_%s_412x900_big.png' % k).convert('RGB') for k, _ in tabs]
    gap = 10
    W = sum(i.width for i in ims) + gap * (len(ims) - 1)
    strip = Image.new('RGB', (W, ims[0].height), (244, 248, 252))
    x = 0
    for i in ims:
        strip.paste(i, (x, 0)); x += i.width + gap
    # 각 탭 라벨 머리글
    d = ImageDraw.Draw(strip)
    f = ImageFont.truetype(FONT900, 15); x = 0
    for k, lbl in tabs:
        d.rectangle([x, 0, x + ims[0].width, 26], fill=(255, 255, 255))
        d.text((x + 10, 4), lbl, font=f, fill=(14, 96, 168)); x += ims[0].width + gap
    d.rectangle([0, 0, W - 1, strip.height - 1], outline=(186, 230, 253), width=1)
    s['05'] = cap(strip, '⑤ 4갈래 가입 세트 — 4탭 색상 비교 (고객 초록 · 차주·기사 블루 · 견인 업체 주황 · 물류·법인 인디고/퍼플)',
                  '탭 전환 즉시 선택 탭 · [정보 저장하기] · 혜택 배지/체크 포인트가 각 탭 고유 색으로 바뀜 (흰 글씨 대비 ≥4.5:1)')
    s['05'].save(PREV + '/05_가입시트_4탭색상비교_412x900.png')
    out['shots'] = ['01_홈_긴급출동단일글_공지TV썸네일유지_412x900.png', '02_가입시트_고객초록_가입보험사안잘림_412x900.png',
                    '03_가입시트_견인업체주황_내차정보1줄_412x900.png', '04_가입시트_카메라반투명안내가이드_412x900.png',
                    '05_가입시트_4탭색상비교_412x900.png']
    for fn in out['shots']:
        check('G 캡처 ' + fn[:40], os.path.exists(PREV + '/' + fn) and os.path.getsize(PREV + '/' + fn) > 20000)
    return out['shots']

# ══════════════════════════════════════════════════════════════════════════════
# H. LIVE 확인 — 커밋 파일 · sw.js CACHE 폴링 · CDN sha256 일치
# ══════════════════════════════════════════════════════════════════════════════
LIVE_FILES = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-v816c.css', 'assets/rk-v816c.js']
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
    print('\n=== H. LIVE 확인 — 커밋 · sw.js CACHE · CDN sha256 ===', flush=True)
    try: head = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h %s'], text=True).strip()
    except Exception: head = '?'
    out['git_head'] = head
    check('LIVE 커밋 반영 — HEAD %s' % head[:120], 'v816c' in head, head[:140])
    try: cfiles = [f.strip() for f in subprocess.check_output(['git', '-C', ROOT, 'show', '--name-only', '--format=', 'HEAD'], text=True).splitlines() if f.strip()]
    except Exception: cfiles = []
    out['commit_files'] = cfiles
    need = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-v816c.css', 'assets/rk-v816c.js', 'verify_v816c.py']
    check('LIVE 커밋 파일 정확히 6종 (talk.html·sw.js·talk-mode.js·rk-v816c.css/js·verify_v816c.py)',
          sorted(cfiles) == sorted(need), cfiles)
    check('LIVE worker.js·fleet_worker.js 변경 0 (커밋 파일에 없음)', not any('worker' in f for f in cfiles), [f for f in cfiles if 'worker' in f])
    try:
        stt = subprocess.check_output(['git', '-C', ROOT, 'status', '--porcelain'], text=True)
        mods = [l[3:].strip() for l in stt.splitlines() if not l.startswith('??')]
    except Exception: mods = []
    out['worktree_modified'] = mods
    check('LIVE 작업트리 대상 파일 수정 0 (커밋 후 clean)', len(mods) == 0, mods[:8])
    sw_ok = False; sw_head = ''; t0 = time.time()
    while time.time() - t0 < 360:
        try:
            swlive = urllib.request.urlopen(urllib.request.Request(LIVE_BASE + 'sw.js?cb=%d' % int(time.time() * 1000), headers=HDR), timeout=30).read().decode('utf-8', 'replace')
            sw_head = swlive[:120]
            if ("var CACHE = 'rekka-24h-v816c';" in swlive and './assets/rk-v816c.css?v=816c' in swlive and './assets/rk-v816c.js?v=816c' in swlive and '?v=816b' not in swlive):
                sw_ok = True; break
        except Exception as ex: sw_head = 'err:' + str(ex)[:80]
        time.sleep(5)
    out['sw_cache_live'] = 'rekka-24h-v816c' if sw_ok else sw_head
    out['sw_poll_s'] = round(time.time() - t0, 1)
    check("LIVE 실서버 sw.js — CACHE 'rekka-24h-v816c' · CORE 에 rk-v816c.css/js?v=816c · ?v=816b 잔존 0 (반영 대기 %.0fs)" % (time.time() - t0), sw_ok, sw_head[:120])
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
    check('LIVE CDN sha256 100%% 일치(로컬 = 실서버): 변경 파일 %d/%d (%s)' % (ch_ok, len(LIVE_FILES), ', '.join(LIVE_FILES)),
          ch_ok == len(LIVE_FILES), {k: hres[k] for k in LIVE_FILES})
    print('  CDN_SHA256 ' + json.dumps(hsha, ensure_ascii=False), flush=True)
    try:
        thlive = urllib.request.urlopen(urllib.request.Request(LIVE_BASE + 'talk.html?cb=%d' % int(time.time() * 1000), headers=HDR), timeout=30).read().decode('utf-8', 'replace')
        check('LIVE 실서버 talk.html — rk-v816c.css?v=816c · rk-v816c.js?v=816c 포함 · ?v=816b 0건',
              'assets/rk-v816c.css?v=816c' in thlive and 'assets/rk-v816c.js?v=816c' in thlive and '?v=816b' not in thlive, '')
    except Exception as ex:
        check('LIVE 실서버 talk.html 확인', False, str(ex)[:80])
    try:
        vh = _sha_live('verify_v816c.py'); vloc = _sha_local('verify_v816c.py')
        out['verify_py_live_sha'] = (vh == vloc)
        check('LIVE verify_v816c.py 도 실서버 sha256 일치 (6/6)', vh == vloc, {'live': vh[:16], 'local': vloc[:16]})
    except Exception as ex:
        out['verify_py_live_sha'] = 'n/a:' + str(ex)[:40]
        print('  (verify_v816c.py 실서버 확인 불가 — 정적 자산 5/5 일치로 판정) ' + str(ex)[:80], flush=True)
    return {'sw_cache_live': out.get('sw_cache_live'), 'cdn_changed_match': out.get('cdn_changed_match'), 'commit_files': cfiles, 'git_head': head}

def main():
    only = sys.argv[1] if len(sys.argv) > 1 else 'all'
    onlys = set(only.split(','))
    def want(k): return ('all' in onlys) or (k in onlys)
    httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    print('URL', BASE_URL, ('| LIVE(실서버 rekka24h.kr 배포 검증)' if LIVE else '| LOCAL(로컬 미리보기 · 커밋/푸시/배포 0건)'), flush=True)
    rpath = (LIVE_SHOTS + '/result_v816c_live.json') if LIVE else (SHOTS + '/result_v816c.json')
    try: out = json.load(io.open(rpath, encoding='utf-8'))
    except Exception: out = {}
    out.update({'version': 'v816c', 'at': time.strftime('%Y-%m-%d %H:%M KST'),
                'mode': ('LIVE(실서버 rekka24h.kr 배포 검증 · worker.js 무수정)' if LIVE else 'LOCAL(로컬 미리보기 · 커밋/푸시/배포 0건 · worker.js 무수정)')})
    if 'all' in onlys or 'fails_by_part' not in out: out['fails_by_part'] = {}
    t0 = time.time()
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required',
                                 '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        try:
            if want('static'):
                fails.clear(); static_checks(out); out['fails_by_part']['static'] = list(fails)
            if want('home'):
                fails.clear(); out['home'] = home_checks(br, out); out['fails_by_part']['home'] = list(fails)
            if want('signup'):
                fails.clear(); out['signup'] = signup_checks(br, out); out['fails_by_part']['signup'] = list(fails)
            if want('camguide'):
                fails.clear(); out['camguide'] = camguide_checks(br, out); out['fails_by_part']['camguide'] = list(fails)
            if want('photo'):
                fails.clear(); out['photo'] = photo_checks(br, out); out['fails_by_part']['photo'] = list(fails)
            if want('layout'):
                fails.clear(); out['layout'] = layout_checks(br, out); out['fails_by_part']['layout'] = list(fails)
            if want('shot'):
                fails.clear(); compose_shots(out); out['fails_by_part']['shot'] = list(fails)
            if LIVE and want('live'):
                fails.clear(); out['live'] = live_checks(out); out['fails_by_part']['live'] = list(fails)
                print('LIVE_FAILS', fails, flush=True)
        finally:
            try: br.close()
            except Exception: pass
    try: httpd.shutdown()
    except Exception: pass
    _fb = out.get('fails_by_part') or {}
    out['fails'] = sorted(set(f for v in _fb.values() for f in v))
    out['fails_total'] = len(out['fails']); out['pass'] = (out['fails_total'] == 0)
    out['elapsed_s'] = round(time.time() - t0, 1)
    io.open(rpath, 'w', encoding='utf-8').write(json.dumps(out, ensure_ascii=False, indent=1))
    print('\n══ 결과 — FAIL %d건 · %.1fs · %s' % (out['fails_total'], time.time() - t0, rpath), flush=True)
    print('SECTION FAILS', {k: len(v) for k, v in _fb.items()}, flush=True)
    if out['fails']: print('FAILS:', out['fails'], flush=True)
    return 0 if out['fails_total'] == 0 else 1

if __name__ == '__main__':
    sys.exit(main())
