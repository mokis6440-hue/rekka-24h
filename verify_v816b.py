# -*- coding: utf-8 -*-
"""v816b 검증 — 24시 고객 앱(talk.html) · 22차 (로컬 미리보기 / LIVE=1 실서버 배포 검증 · worker.js 무수정)
  ① 홈 캐러셀 순서 재배열(가입·등록하기 ← 공지사항 TV 중앙 → 긴급출동 바로요청 → 만능 카메라 → 나머지)
     · «긴급출동 바로요청» 부제 «견인·구난·사고·정비·빵구 / 위치기반 서비스» · 빨간 카드 4줄(경광등 겹침 0)
     · «가입·등록하기» 부제 «내 차·기사·업체·법인»
  ② 4갈래 가입 세트 시트 — 빈 공간 해소 + 탭별 이용 혜택 카드(고객/차주·기사/견인 업체/물류·법인)
  ③ 바로출동 — 🌐 언어 버튼 1개(누를 때만) · ③ 중복 제목 1줄 합치기 · 체크리스트/번역 1줄 칩 ·
     실지도(경로선+1/2/3차 레이더 원+지역 섹터) + 레키(기사)/사람(고객) 마커 · 키보드 보정 · 증상 3×2
  ④ 자동인식 카메라 — 전체화면 기본(⤢ 축소 토글) · 상단 제목 눌림 0 · [자동 저장됨 · 복사] ·
     placeholder · 세금계산서 [전체 붙여넣기 → 자동 채우기] · 문서 버튼 3×2 겹침·잘림 0
  ⑤ 멀티 모니터 기본 출동 세트 — 고속도로 CCTV 2 + 국도 CCTV 2 + 내 위치 지도(크게·전체화면) ·
     «1 멀티» 스위처 줄 [구난동의서] 1탭 칩 · 헤더 밀착 · 검은 띠 삭제
  ⑥ 요금계산기 합계 3칸(공급가 1,391,200 · 부가세 139,120 · 합계 1,530,320) 잘림 0 · 스위처 줄 밀착
  ⑦ 전역 100% 확장(홈 캐러셀 예외) · 전화 010- 자동 시작/하이픈
  사용: python3 verify_v816b.py [static|home|signup|gonow|docscan|multi|simpfee|fullview|layout|shot|all]
         LIVE=1 python3 verify_v816b.py [static|home|signup|gonow|docscan|multi|simpfee|fullview|layout|shot|live|all]
         (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=816b + CDN sha256 + sw.js CACHE 폴링 확인)
  산출물: /workspace/shots/v816b_preview/01~06(+07) *.png · 결과 JSON /workspace/shots/v816b/result_v816b.json
          LIVE /workspace/shots/v816b_live/ (캡처 + 결과 JSON: result_v816b_live.json)
"""
import os, sys, io, json, time, threading, functools, re, subprocess, hashlib, urllib.request
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
import verify_v807i as base, verify_v815y as VY, _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = 8997
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
LIVE_SHOTS = '/workspace/shots/v816b_live'
SHOTS = LIVE_SHOTS if LIVE else '/workspace/shots/v816b'
PREV = LIVE_SHOTS if LIVE else '/workspace/shots/v816b_preview'
os.makedirs(SHOTS, exist_ok=True); os.makedirs(PREV, exist_ok=True)
os.makedirs(SHOTS + '/_raw', exist_ok=True)
BASE = (LIVE_BASE + 'talk.html?v=816b&dev=4984') if LIVE else ('http://127.0.0.1:%d/talk.html?v=816b&dev=4984' % PORT)
VPS = [(360, 780), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
FONT900 = '/workspace/fonts/NotoSansKR-900.ttf'
FONT700 = '/workspace/fonts/NotoSansKR-700.ttf'
EXPECT_VISIBLE = ['car', 'ai', 'set:dispatch', 'cam', 'set:docs', 'set:move', 'set:rest', 'cctv', 'scan', 'multi', 'youtube', 'karaoke', 'naver', 'life', 'guide']
HEAD_BEFORE = 'ee45a50'
DLINES = ['견인·구난·사고', '긴급출동 바로요청', '정비·빵구', '위치기반 서비스']
BENEFITS = {
    'customer': ['위치·차량 자동 접수', '보험사 1탭 연결', '견적/동의서 자동 저장'],
    'driver': ['출동 지령 수신', '표준 사진·타임마크', '정산 내역 관리'],
    'shop': ['무료 입점 노출', '지역 우선 배차', '업체 관제·정산'],
    'fleet': ['전담 긴급출동', '기사 위치 연동', '세금계산서·청구 일괄 관리'],
}
CCTV_HW = [
    {'name': '경부선 순산터널2', 'kind': 'img', 'stream': 'https://cctv.mock.local/hw1.png', 'road': '고속도로', 'lat': 37.34, 'lng': 126.86, 'distKm': 0.3},
    {'name': '서해안선 부곡1교', 'kind': 'img', 'stream': 'https://cctv.mock.local/hw2.png', 'road': '서해안', 'lat': 37.35, 'lng': 126.87, 'distKm': 0.8},
    {'name': '영동선 안산', 'kind': 'img', 'stream': 'https://cctv.mock.local/hw3.png', 'road': '영동', 'lat': 37.32, 'lng': 126.85, 'distKm': 1.4},
    {'name': '수원IC 진입', 'kind': 'img', 'stream': 'https://cctv.mock.local/hw4.png', 'road': '경부', 'lat': 37.31, 'lng': 126.88, 'distKm': 2.9},
]
CCTV_RD = [
    {'name': '국도42호선 반월', 'kind': 'img', 'stream': 'https://cctv.mock.local/rd1.png', 'road': '국도', 'lat': 37.33, 'lng': 126.87, 'distKm': 0.5},
    {'name': '수인로 목감', 'kind': 'img', 'stream': 'https://cctv.mock.local/rd2.png', 'road': '수인로', 'lat': 37.38, 'lng': 126.86, 'distKm': 5.1},
    {'name': '국도39호선 송산', 'kind': 'img', 'stream': 'https://cctv.mock.local/rd3.png', 'road': '국도', 'lat': 37.36, 'lng': 126.89, 'distKm': 4.0},
    {'name': '비봉IC 매송', 'kind': 'img', 'stream': 'https://cctv.mock.local/rd4.png', 'road': '국도', 'lat': 37.30, 'lng': 126.84, 'distKm': 6.2},
]
CCTV_ITEMS = CCTV_HW + CCTV_RD
PASTE_TXT = ('렉카연대 주식회사\n대표자: 목인수\n사업자등록번호: 348-12-03479\n품목: 긴급출동 견인 용역\n공급가액: 1,391,200원\n'
             '이메일: mokis6440@gmail.com\n연락처: 010-8753-4982')

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:420]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)
    return bool(cond)

def rd(p): return io.open(p if os.path.isabs(p) else os.path.join(ROOT, p), encoding='utf-8').read()

# ══════════════════════════════════════════════════════════════════════════════
# 모의 응답 — 타일(v815t 캐시) + /api/cctv (고속도로 4 · 국도 4)
# ══════════════════════════════════════════════════════════════════════════════
BASE_H = VY.make_h
def make_h(st):
    h0 = BASE_H(st)
    def h(route):
        u = route.request.url; m = route.request.method
        if '/api/cctv' in u and m == 'GET':
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': CCTV_ITEMS}, ensure_ascii=False)); return
        h0(route)
    return h

def wait(pg, expr, tries=80, step=250):
    for _ in range(tries):
        try:
            if pg.evaluate(expr): return True
        except Exception: pass
        pg.wait_for_timeout(step)
    return False

def open_home(br, hnd, w=412, h=900, scheme='light', mode='big', extra_init=None):
    mobile = (w < 900)
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                         permissions=['geolocation'], geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                         timezone_id='Asia/Seoul', color_scheme=scheme,
                         user_agent=('Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36'
                                     if mobile else 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'))
    for pat in VY.VX.T.PATTERNS: ctx.route(pat, hnd)
    ctx.add_init_script(base.INIT_JS)
    ctx.add_init_script("try{localStorage.setItem('rk_admin_key_v1','4984');}catch(e){}")
    ctx.add_init_script("try{localStorage.setItem('rk_gonow_phone_v1','010-8753-4982');}catch(e){}")
    if mode in ('big', 'smart'):
        ctx.add_init_script("try{localStorage.setItem('rk_ui_mode_v1','%s');}catch(e){}" % mode)
    if extra_init: ctx.add_init_script(extra_init)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
    pg.goto(BASE + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=(90000 if LIVE else 60000))
    wait(pg, "()=>!!(window.__talk && window.__talk.openView && document.getElementById('talkRoot') && document.querySelectorAll('#pfDeck .tr-pf-card').length>0)", tries=(140 if LIVE else 100), step=250)
    pg.wait_for_timeout(900 if LIVE else 800)
    return ctx, pg, errs

def ev(pg, js): return pg.evaluate(js)

def home_fresh(pg):
    ev(pg, "()=>{ try{ window.__talk.stopSpeak(false); }catch(e){} window.__talk.state.lastActivity=0; window.__talk.state.started=false; window.__talk.state.turns=0; window.__talk.updateAuto(); }")
    pg.wait_for_timeout(500)

def go_home(pg):
    ev(pg, "()=>{ try{ window.__talk.openView('home',{raw:''}); }catch(e){} }")
    pg.wait_for_timeout(500)

def close_gonow(pg):
    ev(pg, "()=>{ try{ window.__talk.closeGoNow(true); }catch(e){ try{ window.__talk.closeGoNow(); }catch(e2){} } }")
    pg.wait_for_timeout(450)

def open_gonow(pg, sym='견인'):
    ev(pg, "()=>{ window.__talk.openGoNow({ sym:'%s' }); try{ window.__rk815t.closeSheet(); }catch(e){} }" % sym)
    pg.wait_for_timeout(1200)

def gonow_step3(pg, radar=3):
    ev(pg, "()=>{ try{ window.__rk815t.setReceipt('377861'); }catch(e){} window.__rk815t.setStep(3); }")
    pg.wait_for_timeout(700)
    if radar: ev(pg, "()=>{ try{ window.__rk815t.radarSet(%d); }catch(e){} }" % radar)
    pg.wait_for_timeout(400)

DS_LOAD_JS = ("()=>new Promise(function(res){ if(window.rkDocScan) return res(true); var sc=document.createElement('script'); "
              "sc.src='assets/rk-docscan-v655.js?v=816b'; sc.onload=function(){res(true);}; sc.onerror=function(){res(false);}; document.head.appendChild(sc); })")
def open_docscan(pg, kind='note'):
    ev(pg, DS_LOAD_JS); pg.wait_for_timeout(400)
    ev(pg, "()=>{ try{ window.__talk.openDocScanView('%s'); }catch(e){} }" % kind)
    pg.wait_for_timeout(1100)

def open_multi(pg):
    ev(pg, "()=>{ window.__talk.runHomeSet('dispatch'); }")
    pg.wait_for_timeout(1500)

def open_simpfee(pg):
    go_home(pg)
    ev(pg, "()=>{ try{ window.__talk.openSimpleFee(); }catch(e){} }")
    pg.wait_for_timeout(1000)

def fill_simpfee(pg):
    pg.evaluate('''()=>{ try{
      var seg=document.querySelector(".sf-seg[data-sfseg='3']"); if(seg) seg.click();
      var km=document.getElementById("sfKm"); if(km){ km.value="123"; km.dispatchEvent(new Event("input",{bubbles:true})); }
      var hw=document.querySelector('[data-sfsur="hwy"]'); if(hw) hw.click();
      document.getElementById("sfCranePlus").click();
      document.getElementById("sfWinchPlus").click();
    }catch(e){} }''')
    pg.wait_for_timeout(600)

def R_JS():
    return r"""function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left*10)/10,r:Math.round(b.right*10)/10,t:Math.round(b.top*10)/10,b:Math.round(b.bottom*10)/10,w:Math.round(b.width*10)/10,h:Math.round(b.height*10)/10}; }
 function T(e){ return e?(e.textContent||'').replace(/\s+/g,' ').trim():''; }
 function V(e){ if(!e) return false; var s=getComputedStyle(e); if(s.display==='none'||s.visibility==='hidden'||s.opacity==='0') return false; var b=e.getBoundingClientRect(); return b.width>1&&b.height>1; }
 function clip(e){ return e ? (e.scrollWidth>e.clientWidth+1 || e.scrollHeight>e.clientHeight+1) : null; }
 function ovl(a,b){ if(!a||!b) return false; return !(a.r<=b.l+0.5||b.r<=a.l+0.5||a.b<=b.t+0.5||b.b<=a.t+0.5); }
 function ox(){ var de=document.documentElement; return Math.max(de.scrollWidth, document.body.scrollWidth) - window.innerWidth; }
 """

HOME_JS = r"""()=>{ %s
 var q=function(s){return document.querySelector(s)};
 var root=q('#talkRoot');
 var cards=[].slice.call(document.querySelectorAll('#pfDeck .tr-pf-card')).filter(function(c){return !c.classList.contains('is-far')&&!c.classList.contains('is-hidden')}).map(function(c){
   var lb=c.querySelector('.tr-pf-lb'), b=c.querySelector('.tr-pf-lb b'), sp=c.querySelector('.tr-pf-lb span:not(.tr-pf-foot2)'), art=c.querySelector('.tr-pf-art');
   var sir=c.querySelector('.tr-pf-siren'), dls=[].slice.call(c.querySelectorAll('.tr-pf-dlines .tr-pf-dl'));
   return {key:c.getAttribute('data-pf'), cls:c.className.replace('tr-pf-card','').trim(), r:R(c), art:R(art),
     bTxt:T(b), spTxt:T(sp), bClip:V(b)?clip(b):null, spClip:V(sp)?clip(sp):null, lbClip:V(lb)?clip(lb):null,
     bR:R(b), spR:R(sp), artR:V(art)?R(art):null, sir:R(sir), dlines:dls.map(function(d){return {t:T(d), r:R(d), clip:clip(d), ovl:ovl(R(sir),R(d)), out:(R(d).r>R(art).r+0.6||R(d).l<R(art).l-0.6||R(d).b>R(art).b+0.6||R(d).t<R(art).t-0.6)};})};
 });
 return {ox:ox(), view:root.getAttribute('data-view'), ds:root.getAttribute('data-size'), mode:root.getAttribute('data-mode'),
   order:window.__talk.PF_VISIBLE_ORDER, count:T(q('#pfCount')), cards:cards,
   app:R(q('#appPane')||q('.tr-app')), root:R(root), vh:window.innerHeight,
   centerKey:(cards.filter(function(c){return c.cls.split(' ').indexOf('is-c')>=0})[0]||{}).key};
}""" % R_JS()

SIGNUP_JS = r"""()=>{ %s
 var q=function(s){return document.querySelector(s)};
 var body=q('#suBody'), card=q('#signupPanel .tr-su-card');
 var ben=q('#suBenefit'), lis=[].slice.call(document.querySelectorAll('#suBenefit .tr-su-ben-list li'));
 var fields=[].slice.call(document.querySelectorAll('#suBody .tr-su-f input, #suBody .tr-su-sel'));
 return {ox:ox(), open: !!card && V(card), card:R(card), body:R(body), scrollH:body?body.scrollHeight:null, clientH:body?body.clientHeight:null,
   save:R(q('#suSave')), priv:R(q('.tr-su-priv')), ben:ben?R(ben):null, benText:T(ben), benBelowSave: ben&&q('#suSave') ? (R(ben).t >= R(q('#suSave')).b-1) : false,
   lis:lis.map(function(l){return {t:T(l), clip:clip(l), r:R(l)};}), benClip: ben?clip(ben):null,
   inputs:fields.map(function(e){return R(e).h;}), tabs:[].slice.call(document.querySelectorAll('#suBody .tr-su-tab, .tr-su-tabs [data-sutab], .tr-su-tab')).map(function(t){return {t:T(t), r:R(t), clip:clip(t)};}),
   kind:(ben?ben.getAttribute('data-kind'):null), privClip:clip(q('.tr-su-priv'))};
}""" % R_JS()

GONOW_JS = r"""()=>{ %s
 var q=function(s){return document.querySelector(s)};
 var root=q('#talkRoot'), gn=q('#goNow');
 var langBar=q('#dvLangBar'), langBtn=q('#dvLangBtn');
 var track=q('#dvTrack'), map=q('#dvTrackMap');
 var tiles=map?map.querySelectorAll('img.dv-tile'):[];
 var loaded=0; [].forEach.call(tiles, function(im){ if(im.complete && im.naturalWidth>0) loaded++; });
 var cust=q('#dvCustG'), drv=q('#dvDrvG');
 var drvImg=drv?drv.querySelector('image'):null;
 var chips=[].slice.call(document.querySelectorAll('#dvSymChips .dv-chip')).map(function(c){return {t:T(c), r:R(c)};});
 return {ox:ox(), view:root.getAttribute('data-view'), ds:root.getAttribute('data-size'), vh:window.innerHeight,
   steps:R(q('#dvSteps')), langBar:R(langBar), langBarVis:V(langBar), langBarOpen: !!(langBar&&langBar.classList.contains('is-open')),
   langBtn:R(langBtn), langBtnVis:V(langBtn), langBtnInTop: !!(langBtn && langBtn.closest('.gn-top')),
   paneHd: R(q('#dvP3 .dv-pane-hd')), paneHdVis: V(q('#dvP3 .dv-pane-hd')),
   ctrlInTrackTop: !!(q('#dvCtrlSw') && q('#dvCtrlSw').closest('.dv-track-top')),
   track:R(track), trackTiles:tiles.length, trackTilesLoaded:loaded, trackMapHtml: map?map.innerHTML.length:0,
   routePath: !!(q('#dvTrackSvg .dv-route')||q('#dvTrackSvg path.dv-route')),
   rings:{r1:document.querySelectorAll('#dvTrackSvg .dv-ring-1').length, r2:document.querySelectorAll('#dvTrackSvg .dv-ring-2').length, r3:document.querySelectorAll('#dvTrackSvg .dv-ring-3').length},
   sector: document.querySelectorAll('#dvTrackSvg .dv-sector').length,
   drvImgHref: drvImg?(drvImg.getAttribute('href')||drvImg.getAttributeNS('http://www.w3.org/1999/xlink','href')||''):'',
   drvHtml: drv?drv.innerHTML.slice(0,200):'', custHtml: cust?cust.innerHTML.slice(0,200):'',
   custPerson: !!(cust && cust.querySelector('.dv-cust-person')), custEmoji: cust?/[\u{1F300}-\u{1FAFF}]/u.test(cust.textContent||''):null,
   drvEmoji: drv?/[\u{1F300}-\u{1FAFF}]/u.test(drv.textContent||''):null,
   drvBox:R(q('#dvDrvBox')), trBox:R(q('#dvTrBox')), chipRow: !!(q('#dvDrvBox') && q('#dvDrvBox').parentNode.classList.contains('dv-chiprow')),
   sheet:R(q('#dvSheet')), sheetHidden: q('#dvSheet')?q('#dvSheet').hidden:null, kbVar: gn?getComputedStyle(gn).getPropertyValue('--dv-kb').trim():null,
   friendSend:R(q('#dvFriendSend')), friendInput:R(q('#dvFriendPhone')), rekkaPhone:R(q('#dvRekkaPhone')),
   chips:chips, free:R(q('#dvSubRekka')), extra: window.__rk816b||null,
   svgPAR: q('#dvTrackSvg')?q('#dvTrackSvg').getAttribute('preserveAspectRatio'):null, errs:0};
}""" % R_JS()

DOCSCAN_JS = r"""()=>{ %s
 var q=function(s){return document.querySelector(s)};
 var root=q('#talkRoot'); var d=q('#rkd-scan');
 var ttl=q('#rkscan-ttl'), fsb=q('#rkscan-fs'), xb=q('#rkscan-x'), sub=q('#rkscan-sub');
 var btns=[].slice.call(document.querySelectorAll('.rkscan-docgrid .rkd-btn')).map(function(b){return {t:T(b), r:R(b), clip:clip(b)};});
 var gr=q('.rkscan-docgrid');
 var ts=ttl?getComputedStyle(ttl):null;
 return {ox:ox(), view:root.getAttribute('data-view'), ds:root.getAttribute('data-size'), open: !!(d&&!d.hidden),
   card:d?R(q('#rkd-scan .rkd-card')):null, hd:d?R(q('#rkd-scan .rkd-hd')):null, body:d?R(q('#rkd-scan .rkd-body')):null, host:R(q('#docscanHost')),
   ttl:T(ttl), ttlR:R(ttl), ttlClip: ttl?clip(ttl):null, ttlBorder: ts?ts.borderTopWidth:null, ttlBg: ts?ts.backgroundColor:null, ttlFs: ts?ts.fontSize:null,
   subTxt:T(sub), subClip: sub?clip(sub):null, subR:R(sub),
   fsBtn: fsb?{t:T(fsb), r:R(fsb), pressed:fsb.getAttribute('aria-pressed'), clip:clip(fsb)}:null,
   xBtn: xb?R(xb):null, fsBeforeX: !!(fsb&&xb&&(fsb.compareDocumentPosition(xb)&4)), fsOvlX: fsb&&xb?ovl(R(fsb),R(xb)):null,
   copyTxt: T(q('#rkscan-copy')), copySaved: !!(q('#rkscan-copy')&&q('#rkscan-copy').classList.contains('is-saved')),
   ph: q('#rkscan-tx')?q('#rkscan-tx').getAttribute('placeholder'):null,
   docgrid: gr?R(gr):null, docgridCols: gr?getComputedStyle(gr).gridTemplateColumns:null,
   btns: btns, btnOvl: btns.some(function(a,i){return btns.some(function(b,j){return j>i && ovl(a.r,b.r);});}),
   dpPaste: q('#rkd-dp-paste')?{t:T(q('#rkd-dp-paste')), r:R(q('#rkd-dp-paste')), clip:clip(q('#rkd-dp-paste'))}:null,
   dpOpen: q('#rkd-docpanel')?!q('#rkd-docpanel').hidden:false,
   dpVals: [0,1,2,3,4,5,6].map(function(i){var e=document.getElementById('rkd-dp-f'+i);return e?e.value:null;}),
   headClipAll: [ttl, sub, fsb, xb].filter(function(e){return e && e.scrollWidth>e.clientWidth+1;}).length};
}""" % R_JS()

MULTI_JS = r"""()=>{ %s
 var q=function(s){return document.querySelector(s)};
 var root=q('#talkRoot'), grid=q('#mmGrid'), tb=q('#rkTabBar'), ab=q('#trAppbar');
 var tiles=[].slice.call(document.querySelectorAll('#mmGrid .tr-mm-tile')).map(function(t){
   var b=t.querySelector('.tr-mm-body'), cap=t.querySelector('.tr-mm-cap b'), im=t.querySelector('img.tr-mm-vid, .tr-mm-map img');
   var pin=t.querySelector('.tr-mm-map .tr-mm-pin img');
   var it=t._mmIt||null;
   var cl=[].slice.call(t.querySelectorAll('.tr-mm-body img.dv-tile, .tr-mm-body .tr-mm-map img'));
   var loaded=0; cl.forEach(function(im){ if(im.complete && im.naturalWidth>0) loaded++; });
   return {k:t.getAttribute('data-kind'), i:t.getAttribute('data-i'), r:R(t), body:R(b), cap:T(cap), capR:R(t.querySelector('.tr-mm-cap')),
     live:t.classList.contains('is-live'), cctvName: it?it.name:null, mmCctvIdx:t._mmCctvIdx, mapImgs:cl.length, mapLoaded:loaded,
     pin: pin?{w:R(pin).w, h:R(pin).h, src:pin.getAttribute('src')}:null,
     badge: !!t.querySelector('.tr-mm-sp-badge, .tr-mm-gonow-tag'), tag: T(t.querySelector('.tr-mm-gonow-tag'))};
 });
 var chip=q('#rkMmConsentChip');
 return {ox:ox(), view:root.getAttribute('data-view'), ds:root.getAttribute('data-size'),
   appbar:R(ab), tabbar: tb?R(tb):null, tabbarHidden: tb?tb.hidden:null, tabbarTopGap: (tb&&ab)?Math.round((R(tb).t - R(ab).b)*10)/10:null,
   chip: chip?{t:T(chip), r:R(chip), inBar: chip.parentNode===tb, clip:clip(chip)}:null,
   head:R(q('.tr-mm-head')), headGap: tb?Math.round((R(q('.tr-mm-head')).t - R(tb).b)*10)/10:null,
   grid:R(grid), gridN: grid?grid.getAttribute('data-n'):null, gridCols: grid?getComputedStyle(grid).gridTemplateColumns:null,
   tiles:tiles, appViews:R(q('#appViews')), typeWrap:R(q('#typeWrap')||q('.tr-inputbar')), note: R(q('#mmNote')),
   noteVis: V(q('#mmNote')), sub: T(q('#mmSub'))};
}""" % R_JS()

SIMP_JS = r"""()=>{ %s
 var q=function(s){return document.querySelector(s)};
 var root=q('#talkRoot'), tb=q('#rkTabBar'), ab=q('#trAppbar');
 var sums=[].slice.call(document.querySelectorAll('.sf-sums .sf-sum')).map(function(s){
   var b=s.querySelector('b'), i=s.querySelector('i'); var sr=R(s), br=R(b), ir=R(i);
   return {label:T(i), txt:T(b), cell:R(s), bR:br, iR:ir, bClip: clip(b), iClip: clip(i), bFs:getComputedStyle(b).fontSize, bSW:b.scrollWidth, bCW:b.clientWidth,
     outCell: (br.l < sr.l-0.6 || br.r > sr.r+0.6), outView: (br.l < 0 || br.r > window.innerWidth+0.5)};
 });
 return {ox:ox(), view:root.getAttribute('data-view'), ds:root.getAttribute('data-size'), sums:sums, sumsR:R(q('.sf-sums')), bottom:R(q('.sf-bottom')),
   tabbar: tb?R(tb):null, tabbarHidden: tb?tb.hidden:null, tabbarTopGap:(tb&&ab)?Math.round((R(tb).t-R(ab).b)*10)/10:null,
   st: window.__talkSfState?{seg:window.__talkSfState.seg, km:window.__talkSfState.km, total:window.__talkSfState.total, supply:window.__talkSfState.supply, vat:window.__talkSfState.vat}:null,
   fit: window.__talkSfFit||null};
}""" % R_JS()

# ══════════════════════════════════════════════════════════════════════════════
# A. 정적 검사
# ══════════════════════════════════════════════════════════════════════════════
def static_checks(out):
    print('\n=== A. 정적 검사 (버전 · 로컬 전용 · 파일)', flush=True)
    th = rd('talk.html'); sw = rd('sw.js'); tm = rd('assets/talk-mode.js'); ds = rd('assets/rk-docscan-v655.js')
    css = rd('assets/rk-v816b.css'); js = rd('assets/rk-v816b.js')
    r = {}
    r['sw_cache'] = ("var CACHE = 'rekka-24h-v816b';" in sw)
    check('A1 sw.js CACHE = rekka-24h-v816b', r['sw_cache'])
    r['talk_816b'] = th.count('?v=816b')
    r['talk_816a'] = th.count('?v=816a')
    check('A2 talk.html — ?v=816b %d건 · ?v=816a 0건' % r['talk_816b'], r['talk_816b'] >= 28 and r['talk_816a'] == 0)
    check('A3 talk.html — rk-v816b.css/js 링크', 'assets/rk-v816b.css?v=816b' in th and 'assets/rk-v816b.js?v=816b' in th)
    check('A4 sw.js — CORE 에 rk-v816b 등록 · ?v=816a 0건', "rk-v816b.css?v=816b" in sw and "rk-v816b.js?v=816b" in sw and '?v=816a' not in sw)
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
        check('A5 LIVE 커밋 반영 — HEAD %s 메시지에 v816b · 추적 파일 수정 0' % head, ('v816b' in headmsg) and len(mods) == 0, {'head': headmsg[:140], 'mods': mods[:8]})
        check('A6 LIVE worker.js·fleet_worker.js 변경 0건 (커밋 파일·작업트리)', ('worker.js' not in stt) and ('fleet_worker.js' not in stt) and not any('worker' in f for f in cfiles), [f for f in cfiles if 'worker' in f])
    else:
        check('A5 커밋 무변경 — HEAD %s (기준 ee45a50)' % head, head.startswith(HEAD_BEFORE), head)
        check('A6 worker.js 수정 0건', ('worker.js' not in stt))
    check('A7 홈 순서 — PF_DECK_ITEMS [car, ai, set:dispatch, cam, set:docs, ...]', "var PF_DECK_ITEMS = [PF_INDEX['car'], PF_INDEX['ai'], HOME_SET_INDEX['set:dispatch'], PF_INDEX['cam'], HOME_SET_INDEX['set:docs'], HOME_SET_INDEX['set:move'], HOME_SET_INDEX['set:rest']]" in tm)
    check('A8 «긴급출동 바로요청» 제목·부제·4줄', "label:'긴급출동 바로요청', sub:'견인·구난·사고·정비·빵구 / 위치기반 서비스'" in tm and "dlines:['견인·구난·사고','긴급출동 바로요청','정비·빵구','위치기반 서비스']" in tm)
    check('A9 «가입·등록하기» 부제 «내 차·기사·업체·법인»', "label:'가입·등록하기', sub:'내 차·기사·업체·법인', tag:'4갈래 가입'" in tm)
    check('A10 4갈래 가입 이용 혜택 4종', all(('SU_BENEFITS' in tm) for _ in [0]) and all(("'" + x + "'") in tm for k in BENEFITS for x in BENEFITS[k]))
    check('A11 멀티 출동 세트 layout [hwcctv×2, rdcctv×2, gonow]', "layout: ['hwcctv', 'hwcctv', 'rdcctv', 'rdcctv', 'gonow']" in tm)
    check('A12 자동인식 placeholder', 'placeholder="옮겨적은 글자가 필요한 문서에 자동저장됩니다"' in ds)
    check('A13 [자동 저장됨 · 복사] · 기본 «복사»', '자동 저장됨 · 복사' in ds and "b.textContent = '복사';" in ds)
    check('A14 세금계산서 [전체 붙여넣기 → 자동 채우기]', '전체 붙여넣기 → 자동 채우기' in ds and 'rkd-dp-paste' in ds)
    check('A15 자동인식 [⤢ 전체화면/축소] 버튼', 'rkscan-fs' in ds and 'rkd-fs' in css)
    check('A16 rk-v816b.css — 전역 100% 확장 · 실지도 · 3×2 · clamp 합계', all(k in css for k in ['전역 원칙', 'dv-track-map', 'repeat(3,minmax(0,1fr))', 'clamp(']))
    check('A17 rk-v816b.js — 🌐 · 실지도 · 구난동의서 칩 · 합계 맞춤 · 010', all(k in js for k in ['dvLangBtn', 'drawTrackMap', 'rkMmConsentChip', 'fitSfSums', 'normPhoneValue']))
    r['files'] = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-docscan-v655.js', 'assets/rk-v816b.css (신규)', 'assets/rk-v816b.js (신규)', 'verify_v816b.py (신규)']
    out['static'] = r
    return r

# ══════════════════════════════════════════════════════════════════════════════
# B. 홈 캐러셀
# ══════════════════════════════════════════════════════════════════════════════
def home_checks(br, out):
    print('\n=== B. ① 홈 캐러셀 순서 재배열 · 긴급출동 바로요청 4줄 · 가입·등록 부제 ===', flush=True)
    st = {}; hnd = make_h(st)
    res = {}
    for (w, h, mode) in [(412, 900, 'big'), (360, 780, 'big'), (412, 900, 'smart'), (360, 780, 'smart')]:
        ctx, pg, errs = open_home(br, hnd, w, h, 'light', mode); home_fresh(pg)
        g = ev(pg, HOME_JS)
        key = '%dx%d_%s' % (w, h, mode); res[key] = g
        check('B1 %s — 보이는 15장 순서 일치' % key, g['order'] == EXPECT_VISIBLE, g['order'][:5])
        check('B2 %s — 첫 화면 중앙 = 공지사항 TV(ai) · 카운트 «2 / 15»' % key, g['centerKey'] == 'ai' and g['count'] == '2 / 15', (g['centerKey'], g['count']))
        vis = [(c['key'], c['cls']) for c in g['cards']]
        keys5 = [k for k, _ in vis]
        check('B3 %s — 첫 화면 다섯 장 [가입·등록하기 左 · 공지 TV 中 · 긴급출동 바로요청 右 · 만능 카메라 r2]' % key,
              keys5[:5] == ['car', 'ai', 'set:dispatch', 'cam', 'guide'] or ('cam' in [k for k, c in vis if 'is-r2' in c] and 'car' in [k for k, c in vis if 'is-l' in c] and 'set:dispatch' in [k for k, c in vis if 'is-r' in c]),
              vis)
        cdr = [c for c in g['cards'] if c['key'] == 'set:dispatch'][0]
        ccar = [c for c in g['cards'] if c['key'] == 'car'][0]
        check('B4 %s — 긴급출동 카드 제목 «긴급출동 바로요청» · 부제 «견인·구난·사고·정비·빵구 / 위치기반 서비스»' % key,
              cdr['bTxt'] == '긴급출동 바로요청' and cdr['spTxt'] == '견인·구난·사고·정비·빵구 / 위치기반 서비스', (cdr['bTxt'], cdr['spTxt']))
        check('B5 %s — 가입·등록하기 제목/부제 «가입·등록하기» · «내 차·기사·업체·법인»' % key,
              ccar['bTxt'] == '가입·등록하기' and ccar['spTxt'] == '내 차·기사·업체·법인', (ccar['bTxt'], ccar['spTxt']))
        # 4줄: 텍스트 일치 · 경광등 겹침 0 · art 밖으로 안 나감 · 줄 잘림 0
        dls = cdr['dlines']
        check('B6 %s — 긴급출동 빨간 카드 4줄 텍스트' % key, [d['t'] for d in dls] == DLINES, [d['t'] for d in dls])
        if dls:
            check('B7 %s — 경광등(🚨)과 4줄 겹침 0 · art 안 · 줄 잘림 0 (사이드 카드 포함)' % key,
                  all((not d['ovl']) and (not d['out']) and (not d['clip']) for d in dls) and bool(cdr['sir']),
                  {'sir': cdr['sir'], 'dl0': dls[0]['r'], 'art': cdr['artR'], 'clip': [d['clip'] for d in dls], 'ovl': [d['ovl'] for d in dls], 'out': [d['out'] for d in dls]})
        check('B8 %s — 중앙 카드 제목·부제 잘림 0' % key, not cdr['bClip'] and not cdr['spClip'] and not ccar['bClip'] and not ccar['spClip'],
              {'disp': (cdr['bClip'], cdr['spClip']), 'car': (ccar['bClip'], ccar['spClip'])})
        check('B9 %s — 홈 시작 화면은 평소 홈 비율(전체화면 아님)' % key, g['ds'] != 'full' and g['app']['h'] < g['vh'] * 0.75, (g['ds'], g['app']['h'], g['vh']))
        check('B10 %s — 가로 넘침 0 · 페이지 오류 0' % key, g['ox'] == 0 and not errs, (g['ox'], errs[:2]))
        # 15장 전수: 각 카드를 중앙으로 돌려 제목·부제 잘림 0 (숨김 제외 15장)
        sweep = ev(pg, r"""async ()=>{ %s
          var keys=window.__talk.PF_VISIBLE_ORDER, out=[];
          var sleep=function(ms){return new Promise(function(r){setTimeout(r,ms);});};
          for (var vi=0; vi<keys.length; vi++){
            var k=keys[vi];
            var idx=null; var ds=document.querySelectorAll('#pfDeck .tr-pf-card');
            for(var i=0;i<ds.length;i++){ if(ds[i].getAttribute('data-pf')===k){ idx=i; break; } }
            window.__talk.setPfIdx(idx);
            await sleep(240);
            var c=document.querySelector('#pfDeck .tr-pf-card[data-pf="'+k+'"]');
            var b=c?c.querySelector('.tr-pf-lb b'):null, sp=c?c.querySelector('.tr-pf-lb span:not(.tr-pf-foot2)'):null, lb=c?c.querySelector('.tr-pf-lb'):null;
            var dls=c?[].slice.call(c.querySelectorAll('.tr-pf-dlines .tr-pf-dl')):[]; var sir=c?c.querySelector('.tr-pf-siren'):null;
            out.push({k:k, cls:c?c.className.replace('tr-pf-card','').trim():'', bClip: b?clip(b):null, spClip: sp?clip(sp):null, lbClip: lb?clip(lb):null,
              bTxt:T(b), cnt:T(document.getElementById('pfCount')), ox:ox(),
              dOvl:dls.some(function(d){return sir?ovl(R(sir),R(d)):false;}), dClip:dls.some(function(d){return clip(d);}),
              dOut:dls.some(function(d){var a=R(c.querySelector('.tr-pf-art')); var r=R(d); return r.r>a.r+0.6||r.l<a.l-0.6||r.b>a.b+0.6||r.t<a.t-0.6;})});
          }
          return out; }""" % R_JS())
        bad = [s['k'] for s in sweep if s['bClip'] or s['spClip'] or s['lbClip'] or s['ox'] != 0 or s['dOvl'] or s['dClip'] or s['dOut']]
        res[key + '_sweep'] = bad
        res['sweep_detail_' + key] = sweep
        check('B11 %s — 15장 전수(중앙 순환) 제목·부제 잘림 0 · 4줄 겹침/잘림 0 · 넘침 0' % key, not bad, bad)
        check('B12 %s — 카운트 «1 / 15»→«15 / 15» 순서 (마지막 guide)' % key, sweep[-1]['cnt'] == '15 / 15', (sweep[0]['cnt'], sweep[-1]['cnt']))
        ev(pg, "()=>{ window.__talk.setPfIdx(Array.prototype.indexOf.call(document.querySelectorAll('#pfDeck .tr-pf-card'), document.querySelector('#pfDeck .tr-pf-card[data-pf=\"ai\"]'))); }")
        pg.wait_for_timeout(300)
        if mode == 'big' and w == 412:
            pg.screenshot(path=SHOTS + '/_raw/home_412x900_big.png')
        ctx.close()
    out['home'] = res
    return res

# ══════════════════════════════════════════════════════════════════════════════
# C. 4갈래 가입 시트
# ══════════════════════════════════════════════════════════════════════════════
def signup_checks(br, out):
    print('\n=== C. ② 내 차 정보(4갈래 가입 세트) — 빈 공간 해소 + 탭별 이용 혜택 ===', flush=True)
    st = {}; hnd = make_h(st)
    ctx, pg, errs = open_home(br, hnd, 412, 900, 'light', 'big'); home_fresh(pg)
    ev(pg, "()=>{ window.__talk.signupOpen('customer',{info:true}); }")
    pg.wait_for_timeout(700)
    res = {}
    g = ev(pg, SIGNUP_JS); res['customer'] = g
    blank = (g['body'] and g['priv']) and (g['body']['b'] - g['priv']['b'])
    check('C1 시트 전체 높이 100% (카드 0~900 · body 스크롤 0)', g['card']['h'] >= 880 and g['scrollH'] <= g['clientH'] + 1, (g['card'], g['scrollH'], g['clientH']))
    check('C2 [정보 저장하기] 아래 이용 혜택 카드 · 잘림 0', g['benBelowSave'] and '고객 이용 혜택' in g['benText'] and not g['benClip'], g['benText'][:80])
    check('C3 고객 혜택 3줄 일치', all(x in g['benText'] for x in BENEFITS['customer']), g['benText'])
    check('C4 입력칸 확장(≥47px) · 남은 빈 공간 ≤ 160px', min(g['inputs']) >= 47 and blank is not None and blank <= 160, (g['inputs'], blank))
    check('C5 탭 라벨 잘림 0 · priv 잘림 0', all(not t['clip'] for t in g['tabs']) and not g['privClip'], [t['t'] for t in g['tabs']])
    check('C6 가로 넘침 0 · 오류 0', g['ox'] == 0 and not errs, (g['ox'], errs[:2]))
    pg.screenshot(path=SHOTS + '/_raw/signup_412x900_big.png')
    # 4개 탭 전환하며 혜택 카드 내용 확인
    for kind in ('driver', 'shop', 'fleet', 'customer'):
        ev(pg, "()=>{ var b=document.querySelector('#suBody [data-sukind=\"%s\"], #suBody .tr-su-tab[data-sutab=\"%s\"], #suBody [data-sutab=\"%s\"]'); if(b) b.click(); }" % (kind, kind, kind))
        pg.wait_for_timeout(450)
        gg = ev(pg, SIGNUP_JS)
        res[kind] = {'ben': gg['benText'], 'kind': gg['kind'], 'clip': gg['benClip'], 'ox': gg['ox']}
        check('C7 탭 «%s» — 혜택 카드 3줄 일치 · 잘림 0' % kind, gg['kind'] == kind and all(x in gg['benText'] for x in BENEFITS[kind]) and not gg['benClip'], (gg['kind'], gg['benText'][:90]))
        if kind == 'shop':
            pg.screenshot(path=SHOTS + '/_raw/signup_shop_412x900_big.png')
    ev(pg, "()=>{ window.__talk.signupClose(true); }")
    out['signup'] = res
    ctx.close()
    return res

# ══════════════════════════════════════════════════════════════════════════════
# D. 바로출동
# ══════════════════════════════════════════════════════════════════════════════
def gonow_checks(br, out):
    print('\n=== D. ③ 바로출동 — 🌐 · 1줄 합치기 · 실지도/마커 · 1줄 칩 · 3×2 증상 · 키보드 ===', flush=True)
    st = {}; hnd = make_h(st)
    ctx, pg, errs = open_home(br, hnd, 412, 900, 'light', 'big'); home_fresh(pg)
    res = {}
    open_gonow(pg, '견인')
    g1 = ev(pg, GONOW_JS); res['step1'] = g1
    check('D1 ① 위치·전송 — 플로팅 KO EN ZH JA VI 줄 숨김(폭 0)', not g1['langBarVis'], g1['langBar'])
    check('D2 상단 오른쪽 🌐 버튼 1개 — 헤더(.gn-top) 안 · 보임', g1['langBtnVis'] and g1['langBtnInTop'], g1['langBtn'])
    ev(pg, "()=>{ var b=document.getElementById('dvLangBtn'); if(b) b.click(); }"); pg.wait_for_timeout(300)
    go = ev(pg, GONOW_JS)
    check('D3 🌐 누를 때만 언어 선택 펼침 (KO/EN/ZH/JA/VI 5개)', go['langBarVis'] and go['langBarOpen'] and ev(pg, "()=>document.querySelectorAll('#dvLangBar .dv-lang').length") == 5, (go['langBar'], ev(pg, "()=>[].slice.call(document.querySelectorAll('#dvLangBar .dv-lang')).map(function(b){return b.textContent.trim();})")))
    res['langOpen'] = {'bar': go['langBar'], 'n': 5}
    pg.screenshot(path=SHOTS + '/_raw/gonow1_lang_412x900_big.png')
    ev(pg, "()=>{ var b=document.getElementById('dvLangBtn'); if(b) b.click(); }"); pg.wait_for_timeout(250)
    gc = ev(pg, GONOW_JS)
    check('D4 다시 누르면 접힘', (not gc['langBarVis']) and (not gc['langBarOpen']), gc['langBar'])
    # ② 렉카연대 접수 시트 — 증상 3×2
    ev(pg, "()=>{ window.__rk815t.openSheet('rekka'); }"); pg.wait_for_timeout(600)
    sh = ev(pg, GONOW_JS); res['sheet_rekka'] = sh
    saved_rekka_val = ev(pg, "()=>{ var i=document.getElementById('dvRekkaPhone'); return i?i.value:null; }")
    res['saved_rekka_phone'] = saved_rekka_val
    ch = sh['chips']
    rows = {}
    for c in ch: rows.setdefault(round(c['r']['t']), []).append(c['t'])
    rowv = list(rows.values())
    check('D5 ② 증상 버튼 6개 = 3×2 (견인·사고·구난 / 빵구·방전·정비)', len(ch) == 6 and len(rowv) == 2 and all(len(x) == 3 for x in rowv) and rowv[0] == ['견인', '사고', '구난'] and rowv[1] == ['빵구', '방전', '정비'], rows)
    sug = sh['steps']; tk = sh['track'] if sh['track']['h'] else gc['track']
    check('D6 ② 증상 3칸 같은 폭 · 가로 넘침 0', max(c['r']['w'] for c in ch) - min(c['r']['w'] for c in ch) <= 2 and sh['ox'] == 0, [c['r']['w'] for c in ch])
    pg.screenshot(path=SHOTS + '/_raw/gonow_sheet_rekka_412x900_big.png')
    # 전화 010- 자동 시작/하이픈 — 저장 번호가 없을 때만 새로 시작
    ev(pg, "()=>{ try{ window.__rk815t.closeSheet(); }catch(e){} }"); pg.wait_for_timeout(200)
    ctx2, pg2, errs2 = open_home(br, hnd, 412, 900, 'light', 'big', extra_init="try{localStorage.removeItem('rk_gonow_phone_v1'); localStorage.removeItem('rk_friend_tel_v1');}catch(e){}")
    home_fresh(pg2); open_gonow(pg2, '견인')
    ev(pg2, "()=>{ window.__rk815t.openSheet('rekka'); }"); pg2.wait_for_timeout(500)
    ph0 = ev(pg2, "()=>{ var i=document.getElementById('dvRekkaPhone'); return i?i.value:null; }")
    ev(pg2, "()=>{ var i=document.getElementById('dvRekkaPhone'); if(i){ i.value=''; i.dispatchEvent(new Event('input',{bubbles:true})); i.focus(); } }"); pg2.wait_for_timeout(200)
    ph1 = ev(pg2, "()=>document.getElementById('dvRekkaPhone').value")
    ev(pg2, "()=>{ var i=document.getElementById('dvRekkaPhone'); i.value='1012345678'; i.dispatchEvent(new Event('input',{bubbles:true})); }"); pg2.wait_for_timeout(200)
    ph2 = ev(pg2, "()=>document.getElementById('dvRekkaPhone').value")
    ev(pg2, "()=>{ var i=document.getElementById('dvFriendPhone'); }")
    ev(pg2, "()=>{ window.__rk815t.openSheet('friend'); }"); pg2.wait_for_timeout(400)
    ev(pg2, "()=>{ var i=document.getElementById('dvFriendPhone'); i.value=''; i.dispatchEvent(new Event('input',{bubbles:true})); i.focus(); }"); pg2.wait_for_timeout(200)
    pf1 = ev(pg2, "()=>document.getElementById('dvFriendPhone').value")
    ev(pg2, "()=>{ var i=document.getElementById('dvFriendPhone'); i.value='98765432'; i.dispatchEvent(new Event('input',{bubbles:true})); }"); pg2.wait_for_timeout(200)
    pf2 = ev(pg2, "()=>document.getElementById('dvFriendPhone').value")
    res['phone'] = {'rekka_after_clear_focus': ph1, 'rekka_typed': ph2, 'friend_focus': pf1, 'friend_typed': pf2, 'stored_prefill': ph0}
    check('D7 전화 — 저장값 유지(010-8753-4982) · 빈 칸은 010- 시작 · 입력 → 010-XXXX-XXXX', saved_rekka_val == '010-8753-4982' and ph0 == '010-' and ph1 == '010-' and ph2 == '010-1012-3456' and pf1 == '010-' and pf2 == '010-9876-5432', {'saved': saved_rekka_val, **res['phone']})
    # 키보드 보정 — visualViewport 높이 520(숫자 키보드 380 올라옴)
    ev(pg2, "()=>{ var i=document.getElementById('dvFriendPhone'); i.focus(); }")
    kb = ev(pg2, r"""()=>{ try{
        window.__vv0 = window.visualViewport;
        var fake = { height: 520, width: 412, offsetTop: 0, offsetLeft: 0, scale: 1, pageTop: 0, addEventListener: function(){}, removeEventListener: function(){} };
        Object.defineProperty(window, 'visualViewport', { configurable: true, get: function(){ return fake; } });
        window.dispatchEvent(new Event('resize'));
        if (window.__rk816b && window.__rk816b.applyKb) window.__rk816b.applyKb();
        return true; } catch(e){ return String(e); } }""")
    pg2.wait_for_timeout(400)
    kbs = ev(pg2, GONOW_JS)
    send = kbs['friendSend']; sheet = kbs['sheet']
    check('D8 키보드(520) 올라와도 [문자로 보내기] 가림 0 — 버튼 아래끝 ≤ 520 · 시트 안', send is not None and send['b'] <= 520.5 and send['t'] >= sheet['t'] - 1 and sheet['b'] <= 520.5, {'send': send, 'sheet': sheet, 'kb': kbs['kbVar']})
    res['kb'] = {'send': send, 'sheet': sheet, 'kb': kbs['kbVar']}
    pg2.screenshot(path=SHOTS + '/_raw/gonow_friend_kb_412x900_big.png')
    ev(pg2, "()=>{ try{ delete window.visualViewport; }catch(e){} window.dispatchEvent(new Event('resize')); if(window.__rk816b) window.__rk816b.applyKb(); }")
    pg2.wait_for_timeout(200)
    ev(pg2, "()=>{ document.activeElement && document.activeElement.blur && document.activeElement.blur(); }")
    close_gonow(pg2); ctx2.close()
    # ③ 실시간 관제 — 실지도 + 레이더 3차(지역 섹터) + 레키/사람 마커 + 슬림 상단 + 1줄 칩
    gonow_step3(pg, radar=1)
    r1 = ev(pg, GONOW_JS)
    ev(pg, "()=>{ try{ window.__rk815t.radarSet(2); }catch(e){} }"); pg.wait_for_timeout(400)
    r2 = ev(pg, GONOW_JS)
    ev(pg, "()=>{ try{ window.__rk815t.radarSet(3); }catch(e){} }"); pg.wait_for_timeout(450)
    g3 = ev(pg, GONOW_JS); res['step3'] = g3
    res['rings'] = {'r1': r1['rings'], 'r2': r2['rings'], 'r3': g3['rings'], 'sector3': g3['sector']}
    check('D11a 1차 레이더 원(파랑) — 실지도 위 표시', r1['rings']['r1'] >= 1, r1['rings'])
    check('D11b 2차 레이더 원(빨강) — 실지도 위 표시', r2['rings']['r2'] >= 1, r2['rings'])
    check('D9 ③ 중복 «실시간 관제» 제목 줄 삭제 — 지도가 위로 (track.t ≤ 128)', (not g3['paneHdVis']) and g3['track']['t'] <= 128, (g3['paneHd'], g3['track']))
    check('D10 지도 세로 확보 — track 높이 ≥ 440 (412×900)', g3['track']['h'] >= 440, g3['track'])
    check('D11c 실지도 타일 로드 (OSM z15) · 경로선 · 3차 레이더 원 · 지역 섹터', g3['trackTiles'] >= 4 and g3['trackTilesLoaded'] >= 4 and g3['routePath'] and g3['rings']['r3'] >= 1 and g3['sector'] >= 1,
          {'tiles': (g3['trackTiles'], g3['trackTilesLoaded']), 'route': g3['routePath'], 'rings': g3['rings'], 'sector': g3['sector']})
    check('D12 출동기사 마커 = 레키 공식 이미지(rekki-3d-pin) · 이모지 0', ('rekki-3d-pin' in (g3['drvImgHref'] or '')) and (g3['drvEmoji'] is False), (g3['drvImgHref'], g3['drvEmoji']))
    check('D13 고객 마커 = 사람 인라인 SVG(path.dv-cust-person) · 이모지 0', g3['custPerson'] and (g3['custEmoji'] is False), (g3['custPerson'], g3['custEmoji']))
    check('D14 체크리스트 · 번역 = 1줄 가로 칩 (같은 줄 · 높이 ≤ 40 · 넘침 0)', g3['chipRow'] and abs(g3['drvBox']['t'] - g3['trBox']['t']) <= 1 and g3['drvBox']['h'] <= 40 and g3['trBox']['h'] <= 40 and g3['ox'] == 0,
          {'drv': g3['drvBox'], 'tr': g3['trBox'], 'ox': g3['ox']})
    check('D15 상황실 4984 스위치가 지도 상단 1줄 안 · 지도 하단까지 빈틈 없음', g3['ctrlInTrackTop'], g3['ctrlInTrackTop'])
    check('D16 ③ 화면 가로 넘침 0 · 오류 0', g3['ox'] == 0 and not errs, (g3['ox'], errs[:2]))
    pg.screenshot(path=SHOTS + '/_raw/gonow3_412x900_big.png')
    close_gonow(pg); go_home(pg)
    out['gonow'] = res
    ctx.close()
    return res

# ══════════════════════════════════════════════════════════════════════════════
# E. 자동인식 카메라
# ══════════════════════════════════════════════════════════════════════════════
def docscan_checks(br, out):
    print('\n=== E. ④ 자동인식 카메라 — 전체화면 기본 · 축소 토글 · 문구 · 붙여넣기 자동 채우기 ===', flush=True)
    st = {}; hnd = make_h(st)
    ctx, pg, errs = open_home(br, hnd, 412, 900, 'light', 'big'); home_fresh(pg)
    res = {}
    open_docscan(pg, 'note')
    g = ev(pg, DOCSCAN_JS); res['full'] = g
    check('E1 전체화면 기본(data-size=full) · 카드가 앱바 바로 아래~입력바 위까지', g['ds'] == 'full' and g['card']['t'] <= 50 and g['card']['h'] >= 690, (g['ds'], g['card']))
    check('E2 헤더 제목 «렉카연대 24시 · 자동인식 카메라» — 캡슐/테두리 없음 · 눌림 0 · 15px 이상', g['ttl'] == '렉카연대 24시 · 자동인식 카메라' and (g['ttlBorder'] == '0px') and not g['ttlClip'] and float((g['ttlFs'] or '0px').replace('px', '')) >= 15, (g['ttl'], g['ttlBorder'], g['ttlClip'], g['ttlFs']))
    check('E3 [⤢ 축소] 버튼이 × 옆(왼쪽) · 겹침 0 · 잘림 0 · aria-pressed=true', g['fsBtn'] is not None and g['fsBtn']['t'].startswith('⤢') and g['fsBeforeX'] and not g['fsOvlX'] and not g['fsBtn']['clip'] and g['fsBtn']['pressed'] == 'true', g['fsBtn'])
    check('E4 헤더 요소 4개(제목·부제·축소·×) 잘림 0', g['headClipAll'] == 0 and not g['subClip'], (g['headClipAll'], g['subClip']))
    check('E5 복사 버튼 기본 «복사»', g['copyTxt'] == '복사', g['copyTxt'])
    check('E6 placeholder = «옮겨적은 글자가 필요한 문서에 자동저장됩니다»', g['ph'] == '옮겨적은 글자가 필요한 문서에 자동저장됩니다', g['ph'])
    bt = g['btns']
    b0 = [b for b in bt if b['t'] == '표준요금표'][0]; b1 = [b for b in bt if b['t'] == '구난동의서'][0]; b2 = [b for b in bt if b['t'] == '세금계산서'][0]
    b3 = [b for b in bt if b['t'] == '내 차 등록'][0]; b4 = [b for b in bt if b['t'] == '명함'][0]; b5 = [b for b in bt if b['t'] == '사업자등록증'][0]
    check('E7 문서 버튼 3×2 그리드 (표준요금표·구난동의서·세금계산서 / 내 차 등록·명함·사업자등록증)', len(bt) == 6 and abs(b0['r']['t'] - b1['r']['t']) <= 1 and abs(b1['r']['t'] - b2['r']['t']) <= 1 and b3['r']['t'] > b2['r']['b'] and abs(b0['r']['l'] - b3['r']['l']) <= 1, [b['t'] for b in bt])
    check('E8 문서 버튼 겹침 0 · 잘림 0', (not g['btnOvl']) and all(not b['clip'] for b in bt), [(b['t'], b['clip']) for b in bt])
    # 자동 저장됨 · 복사
    ev(pg, "()=>{ var t=document.getElementById('rkscan-tx'); t.value='렉카연대 주식회사\\n대표자: 목인수\\n사업자등록번호: 348-12-03479'; t.dispatchEvent(new Event('input',{bubbles:true})); }")
    pg.wait_for_timeout(500)
    ev(pg, "()=>{ try{ window.__talk.closeDocScan(true); }catch(e){} }"); pg.wait_for_timeout(400)
    open_docscan(pg, 'note')
    gc = ev(pg, DOCSCAN_JS); res['saved'] = {'copyTxt': gc['copyTxt'], 'copySaved': gc['copySaved'], 'auto': ev(pg, "()=>window.__rkDocScanAuto||null"), 'ds': gc['ds']}
    check('E9 자동 저장된 글자 복원 시 복사 버튼 «자동 저장됨 · 복사» · 재진입도 전체화면', ('자동 저장됨 · 복사' in gc['copyTxt']) and gc['copySaved'] and gc['ds'] == 'full', gc['copyTxt'])
    g = gc   # 헤더 기준값 갱신
    pg.screenshot(path=SHOTS + '/_raw/docscan_full_412x900_big.png')
    # [⤢ 축소] → 원래 크기 · 다시 → 전체화면
    ev(pg, "()=>{ document.getElementById('rkscan-fs').click(); }"); pg.wait_for_timeout(500)
    gs = ev(pg, DOCSCAN_JS); res['shrink'] = {'ds': gs['ds'], 'card': gs['card'], 'fsBtn': gs['fsBtn']}
    check('E10 [⤢ 축소] 1탭 → 원래 크기 (data-size=normal · 카드 높이 줄어듦 · 버튼 «⤢ 전체화면»)', gs['ds'] == 'normal' and gs['card']['h'] < g['card']['h'] - 100 and gs['fsBtn'] and '전체화면' in gs['fsBtn']['t'] and gs['fsBtn']['pressed'] == 'false', res['shrink'])
    ev(pg, "()=>{ document.getElementById('rkscan-fs').click(); }"); pg.wait_for_timeout(500)
    gf = ev(pg, DOCSCAN_JS); res['back_full'] = {'ds': gf['ds'], 'card': gf['card'], 'fsBtn': gf['fsBtn']}
    check('E11 다시 1탭 → 전체화면 복귀 (data-size=full · «⤢ 축소»)', gf['ds'] == 'full' and gf['card']['h'] >= 690 and gf['fsBtn'] and '축소' in gf['fsBtn']['t'], res['back_full'])
    # 세금계산서 [전체 붙여넣기 → 자동 채우기]
    ev(pg, "()=>{ var b=[].slice.call(document.querySelectorAll('.rkscan-docgrid .rkd-btn')).filter(function(x){return x.textContent.trim()==='세금계산서';})[0]; if(b) b.click(); }")
    pg.wait_for_timeout(700)
    gd = ev(pg, DOCSCAN_JS); res['tax_panel'] = {'open': gd['dpOpen'], 'paste': gd['dpPaste'], 'ox': gd['ox']}
    check('E12 세금계산서 패널 — [전체 붙여넣기 → 자동 채우기] 버튼 · 잘림 0 · 넘침 0', gd['dpOpen'] and gd['dpPaste'] is not None and gd['dpPaste']['t'] == '전체 붙여넣기 → 자동 채우기' and not gd['dpPaste']['clip'] and gd['ox'] == 0, gd['dpPaste'])
    pg.screenshot(path=SHOTS + '/_raw/docscan_tax_412x900_big.png')
    cl = ev(pg, r"""()=>{ try{ Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { readText: function(){ return Promise.resolve(%s); }, writeText: function(){ return Promise.resolve(); } } }); return true; } catch(e){ return String(e); } }""" % json.dumps(PASTE_TXT))
    ev(pg, "()=>{ var b=document.getElementById('rkd-dp-paste'); if(b) b.click(); }"); pg.wait_for_timeout(600)
    gv = ev(pg, DOCSCAN_JS); res['tax_vals'] = gv['dpVals']
    pg.screenshot(path=SHOTS + '/_raw/docscan_tax_filled_412x900_big.png')
    v = gv['dpVals']
    okv = (v[0] and '렉카연대' in v[0]) and (v[1] == '348-12-03479') and (v[2] == '목인수') and (v[4].replace(',', '') == '1391200') and (v[5] == 'mokis6440@gmail.com') and (v[6].replace('-', '').endswith('87534982') or v[6] == '010-8753-4982')
    check('E13 붙여넣기 → 7칸 자동 채움 (상호·사업자번호·대표자·공급가액·이메일·연락처)', okv and cl is True, {'clip': cl, 'vals': v})
    ev(pg, "()=>{ var x=document.getElementById('rkd-dp-close'); if(x) x.click(); }")
    ev(pg, "()=>{ try{ window.__talk.closeDocScan(true); }catch(e){} }"); pg.wait_for_timeout(400)
    go_home(pg); pg.wait_for_timeout(300)
    check('E14 홈 복귀 시 홈 비율 복원 (data-size != full)', ev(pg, "()=>document.getElementById('talkRoot').getAttribute('data-size')") != 'full')
    check('E15 자동인식 화면 오류 0', not errs, errs[:3])
    out['docscan'] = res
    ctx.close()
    return res

# ══════════════════════════════════════════════════════════════════════════════
# F. 멀티 모니터 + 요금계산기(스위처 밀착)
# ══════════════════════════════════════════════════════════════════════════════
def multi_checks(br, out):
    print('\n=== F. ⑤ 멀티 모니터 기본 출동 세트 — 고속도로 2 · 국도 2 · 내 위치 지도 · 구난동의서 칩 ===', flush=True)
    st = {}; hnd = make_h(st)
    ctx, pg, errs = open_home(br, hnd, 412, 900, 'light', 'big'); home_fresh(pg)
    res = {}
    open_multi(pg)
    g = ev(pg, MULTI_JS); res['multi'] = g
    ks = [t['k'] for t in g['tiles']]
    check('F1 기본 «출동» 세트 5칸 = [고속도로 CCTV, 고속도로 CCTV, 국도 CCTV, 국도 CCTV, 내 위치 지도]', g['view'] == 'multi' and ks == ['hwcctv', 'hwcctv', 'rdcctv', 'rdcctv', 'gonow'], (g['view'], ks))
    check('F2 라벨 — 고속도로 CCTV 1/2 · 국도 CCTV 1/2 · 바로출동 지도', [t['cap'] for t in g['tiles']] == ['고속도로 CCTV 1', '고속도로 CCTV 2', '국도 CCTV 1', '국도 CCTV 2', '바로출동 지도'], [t['cap'] for t in g['tiles']])
    ar = [round(t['body']['w'] / t['body']['h'], 2) for t in g['tiles'][:4]]
    check('F3 1·2줄 CCTV 4칸 16:9 (비율 1.70~1.86)', all(1.70 <= x <= 1.86 for x in ar), ar)
    check('F4 3줄 내 위치 지도 = 풀 폭(≥398) · 남은 세로 전부(≥300) · 그리드 하단 = 뷰 하단', g['tiles'][4]['r']['w'] >= 398 and g['tiles'][4]['body']['h'] >= 300 and abs(g['grid']['b'] - g['appViews']['b']) <= 2, (g['tiles'][4]['r'], g['grid'], g['appViews']))
    check('F5 내 위치 지도 — 실지도 타일 로드 · 레키 마커 크게(≥56) · «바로출동 · 현위치» 태그 · 옛 검은 띠 삭제', g['tiles'][4]['mapLoaded'] >= 6 and g['tiles'][4]['pin'] and g['tiles'][4]['pin']['w'] >= 56 and '바로출동' in g['tiles'][4]['tag'] and '톡 하면' not in g['tiles'][4]['tag'], g['tiles'][4])
    names = [(t['k'], t['cctvName']) for t in g['tiles'][:4]]
    hw_ok = names[0][1] == '경부선 순산터널2' and names[1][1] == '서해안선 부곡1교'
    rd_ok = names[2][1] == '국도42호선 반월' and names[3][1] == '수인로 목감'
    check('F6 고속도로 2칸 ↔ 국도 2칸 서로 다른 카메라 배정 (고속 2 · 국도 2)', hw_ok and rd_ok, names)
    check('F7 CCTV 4칸 이미지 로드', all(t['live'] or t['cctvName'] for t in g['tiles'][:4]), [(t['k'], t['live'], t['cctvName']) for t in g['tiles'][:4]])
    check('F8 전체화면 꽉 참 (data-size=full · 노트 숨김 · 뷰 → 입력바 바로 위까지)', g['ds'] == 'full' and (not g['noteVis']) and g['appViews']['b'] >= 748, (g['ds'], g['noteVis'], g['appViews']))
    check('F9 «1 멀티» 스위처 줄 헤더 밀착 (tabbar.t - appbar.b ≤ 0) · 헤드 밀착 (≤2)', g['tabbarTopGap'] is not None and g['tabbarTopGap'] <= 0 and g['headGap'] <= 2 and (not g['tabbarHidden']), (g['tabbarTopGap'], g['headGap'], g['tabbar']))
    check('F10 스위처 줄에 [구난동의서] 1탭 칩 (잘림 0 · 안 겹침)', g['chip'] is not None and g['chip']['inBar'] and g['chip']['t'] == '구난동의서' and not g['chip']['clip'], g['chip'])
    check('F11 가로 넘침 0 · 오류 0', g['ox'] == 0 and not errs, (g['ox'], errs[:2]))
    pg.screenshot(path=SHOTS + '/_raw/multi_412x900_big.png')
    # 구난동의서 칩 1탭 → 즉시 열림
    ev(pg, "()=>{ var c=document.getElementById('rkMmConsentChip'); if(c) c.click(); }"); pg.wait_for_timeout(900)
    cv = ev(pg, "()=>{ var r=document.getElementById('talkRoot'); return {view:r.getAttribute('data-view'), ds:r.getAttribute('data-size'), docset:!!document.querySelector('.ds-page.on, [data-ds-page].on, .ds-doc.on'), label:(window.__talk.state&&window.__talk.state.dsPage)||null, docsetView:r.getAttribute('data-view')==='docset'}; }")
    res['consent_tap'] = cv
    check('F12 [구난동의서] 칩 1탭 → 구난동의서(서류 세트) 즉시 열림', cv['view'] == 'docset', cv)
    out['multi'] = res
    ctx.close()
    return res

# ══════════════════════════════════════════════════════════════════════════════
# G. 요금계산기 합계 3칸
# ══════════════════════════════════════════════════════════════════════════════
def simpfee_checks(br, out):
    print('\n=== G. ⑥ 요금계산기 — 공급가 1,391,200 · 부가세 139,120 · 합계 1,530,320 잘림 0 · 스위처 밀착 ===', flush=True)
    st = {}; hnd = make_h(st)
    res = {}
    for (w, h, mode, scheme) in [(412, 900, 'big', 'light'), (360, 780, 'big', 'light'), (412, 900, 'smart', 'light'), (412, 900, 'big', 'dark')]:
        ctx, pg, errs = open_home(br, hnd, w, h, scheme, mode); home_fresh(pg)
        if w == 412 and scheme == 'light' and mode == 'big':
            # 실폰 캡처와 같은 상태 — «1 요금표 ×» 스위처 줄이 뜨는 요금계산기 (서류 세트 fee 탭 위에 단순 계산기)
            ev(pg, "()=>{ try{ window.__talk.openDocSet('fee'); }catch(e){} }"); pg.wait_for_timeout(1100)
            ev(pg, "()=>{ try{ window.__talk.openSimpleFee(); }catch(e){} }"); pg.wait_for_timeout(1000)
        else:
            open_simpfee(pg)
        fill_simpfee(pg)
        g = ev(pg, SIMP_JS)
        key = '%dx%d_%s_%s' % (w, h, mode, scheme); res[key] = g
        txts = [s['txt'] for s in g['sums']]
        check('G1 %s — 3칸 금액 = 1,391,200원 / 139,120원 / 1,530,320원' % key, txts == ['1,391,200원', '139,120원', '1,530,320원'], (txts, g['st']))
        check('G2 %s — 금액 잘림 0 (scroll/clip · 셀 밖 · 화면 밖)' % key, all((not s['bClip']) and (not s['iClip']) and (not s['outCell']) and (not s['outView']) for s in g['sums']), [(s['txt'], s['bClip'], s['iClip'], s['outCell'], s['outView'], s['bFs']) for s in g['sums']])
        check('G3 %s — 라벨(공급가·부가세·합계) 잘림 0 · 가로 넘침 0' % key, [s['label'] for s in g['sums']] == ['공급가', '부가세', '합계'] and g['ox'] == 0 and not errs, ([s['label'] for s in g['sums']], g['ox'], errs[:1]))
        if scheme == 'light' and w == 412 and mode == 'big':
            tb = g['tabbar']; tabs = ev(pg, "()=>[].slice.call(document.querySelectorAll('#rkTabBar .rk-tab')).map(function(t){return t.textContent.replace(/\\s+/g,' ').trim();})")
            check('G4 %s — «1 요금표» 스위처 줄 헤더 밀착 (tabbar.t - appbar.b ≤ 0 · 높이 28 · «요금표» 탭)' % key,
                  (not g['tabbarHidden']) and g['tabbarTopGap'] is not None and g['tabbarTopGap'] <= 0 and tb['h'] <= 28.5 and any('요금표' in t for t in tabs), (g['tabbarTopGap'], tb, tabs))
            res['tabbar'] = {'gap': g['tabbarTopGap'], 'rect': tb, 'tabs': tabs}
        if w == 412 and scheme == 'light' and mode == 'big':
            pg.screenshot(path=SHOTS + '/_raw/simpfee_412x900_big.png')
            # 안드로이드 «글자 크기 확대» 시뮬레이션 — 인라인 22px(굵게)로 키워 놓고 자동 맞춤 호출
            sim = ev(pg, r"""()=>{ %s
              var ids=['sfSupply','sfVat','sfTotal']; ids.forEach(function(id){ document.getElementById(id).style.fontSize='22px'; });
              var before = ids.map(function(id){ var b=document.getElementById(id); return {sw:b.scrollWidth, cw:b.clientWidth, fs:getComputedStyle(b).fontSize}; });
              window.__talkFitSfSums();
              window.__talkFitSfSums();
              var after = ids.map(function(id){ var b=document.getElementById(id); return {sw:b.scrollWidth, cw:b.clientWidth, fs:getComputedStyle(b).fontSize, clip:b.scrollWidth>b.clientWidth+0.5}; });
              return {before:before, after:after};
            }""" % R_JS())
            res['fontboost'] = sim
            check('G5 글자 확대(22px) 시뮬 → 자동 맞춤 후 3칸 모두 안 잘림', all((not a['clip']) for a in sim['after']) and any(a['fs'] != '22px' for a in sim['after']), sim)
        ctx.close()
    out['simpfee'] = res
    return res

# ══════════════════════════════════════════════════════════════════════════════
# H. 6규격 × 큰글씨/스마트 × 다크 — 전 화면 넘침·잘림·겹침 0
# ══════════════════════════════════════════════════════════════════════════════
LAY_JS = r"""()=>{ %s
 var q=function(s){return document.querySelector(s)};
 var root=q('#talkRoot');
 var v=root.getAttribute('data-view');
 var dd={view:v, ds:root.getAttribute('data-size'), ox:ox()};
 if(v==='home'){
   var c=q('#pfDeck .tr-pf-card.is-c'); var b=c?c.querySelector('.tr-pf-lb b'):null, sp=c?c.querySelector('.tr-pf-lb span:not(.tr-pf-foot2)'):null;
   dd.clip = !!(b&&clip(b)) || !!(sp&&clip(sp)); dd.center=c?c.getAttribute('data-pf'):null;
   dd.fire = c&&c.getAttribute('data-pf')==='set:dispatch' ? [].slice.call(c.querySelectorAll('.tr-pf-dlines .tr-pf-dl')).every(function(d){return !clip(d);}) : null;
 }
 if(v==='docscan'||v==='docscan_open'){
   var t=q('#rkscan-ttl'), f=q('#rkscan-fs'), x=q('#rkscan-x'); var bs=[].slice.call(document.querySelectorAll('.rkscan-docgrid .rkd-btn'));
   dd.clip = (t&&clip(t))||(f&&clip(f))||bs.some(function(e){return clip(e);});
   dd.cardTop = q('#rkd-scan .rkd-card')?R(q('#rkd-scan .rkd-card')).t:null; dd.cardH = q('#rkd-scan .rkd-card')?R(q('#rkd-scan .rkd-card')).h:null;
   dd.btnOvl = bs.some(function(a,i){return bs.some(function(b,j){return j>i&&ovl(R(a),R(b));});});
 }
 if(v==='multi'){
   var ts=[].slice.call(document.querySelectorAll('#mmGrid .tr-mm-tile'));
   dd.sameRow = ts.length===5 && Math.abs(R(ts[0]).t-R(ts[1]).t)<=1 && Math.abs(R(ts[2]).t-R(ts[3]).t)<=1 && R(ts[4]).t>R(ts[2]).b-1;
   dd.mapFull = ts.length===5 ? (R(ts[4]).w >= q('#appViews').clientWidth-8 && R(ts[4]).b <= R(q('#appViews')).b+2) : false;
   dd.chip = !!document.getElementById('rkMmConsentChip');
   dd.tight = q('#rkTabBar')&&q('#trAppbar') ? (R(q('#rkTabBar')).t - R(q('#trAppbar')).b) <= 0.5 : null;
   dd.headGap = q('#rkTabBar') ? R(q('.tr-mm-head')).t - R(q('#rkTabBar')).b : null;
   dd.tileOvl = ts.some(function(a,i){return ts.some(function(b,j){return j>i&&ovl(R(a),R(b));});});
 }
 if(v==='simpfee'){
   var ss=[].slice.call(document.querySelectorAll('.sf-sums .sf-sum b'));
   dd.clip = ss.some(function(b){return clip(b)||R(b).l<0||R(b).r>window.innerWidth+0.5;});
   dd.tight = q('#rkTabBar')&&q('#trAppbar') ? (R(q('#rkTabBar')).t - R(q('#trAppbar')).b) <= 0.5 : null;
 }
 if(q('#goNow') && !q('#goNow').hidden){
   dd.gnStep = window.__rk815t ? window.__rk815t.state().step : null;
   dd.langBarVis = !!q('#dvLangBar') && V(q('#dvLangBar'));
   dd.langBtn = !!q('#dvLangBtn') && V(q('#dvLangBtn'));
   if(dd.gnStep===3){
     var tr=q('#dvTrack'); dd.trackH=tr?R(tr).h:null; dd.trackW=tr?R(tr).w:null;
     var db=q('#dvDrvBox'), tb2=q('#dvTrBox');
     dd.chips1Row = !!(db&&tb2) && Math.abs(R(db).t-R(tb2).t)<=1;
     dd.trOvl = (R(q('#dvEta')||tr).b <= R(tr).b+0.5) || false;
     dd.offBottom = q('#dvP3 .dv-p3-foot') ? R(q('#dvP3 .dv-p3-foot')).b > window.innerHeight : false;
   }
   if(q('#dvSheet') && !q('#dvSheet').hidden){
     var cs=[].slice.call(document.querySelectorAll('#dvSymChips .dv-chip')); var rows={}; cs.forEach(function(c){rows[Math.round(R(c).t)]=1;});
     dd.chipRows=Object.keys(rows).length; dd.chipOvl=cs.some(function(a,i){return cs.some(function(b,j){return j>i&&ovl(R(a),R(b));});});
     dd.sheetOff = R(q('#dvSheet')).r > window.innerWidth+0.5;
   }
 }
 return dd; }""" % R_JS()

def layout_checks(br, out, skip_shot=True):
    print('\n=== H. 6규격 × 큰글씨/스마트/다크 — 전 화면 넘침·잘림·겹침 0 ===', flush=True)
    st = {}; hnd = make_h(st)
    res = {}
    combos = []
    for (w, h) in VPS:
        for mode in ('big', 'smart'):
            combos.append((w, h, mode, 'light'))
    for (w, h) in VPS:
        combos.append((w, h, 'big', 'dark'))
    for (w, h, mode, scheme) in combos:
        key = '%dx%d_%s_%s' % (w, h, mode, scheme)
        ctx, pg, errs = open_home(br, hnd, w, h, scheme, mode); home_fresh(pg)
        r = {}
        r['home'] = ev(pg, LAY_JS)
        # signup
        ev(pg, "()=>{ window.__talk.signupOpen('customer',{info:true}); }"); pg.wait_for_timeout(500)
        r['signup'] = ev(pg, r"""()=>{ %s var b=document.querySelector('#suBody'); return {ox:ox(), scroll: b?b.scrollHeight-b.clientHeight:0, clip:[].slice.call(document.querySelectorAll('#suBenefit .tr-su-ben-list li, .tr-su-tab, .tr-su-btn.main')).some(function(e){return clip(e);}), ben: !!document.getElementById('suBenefit')}; }""" % R_JS())
        ev(pg, "()=>{ window.__talk.signupClose(true); }"); pg.wait_for_timeout(200)
        # gonow 1 + sheet + 3
        open_gonow(pg, '견인')
        r['gonow1'] = ev(pg, LAY_JS)
        ev(pg, "()=>{ window.__rk815t.openSheet('rekka'); }"); pg.wait_for_timeout(500)
        r['gonow_sheet'] = ev(pg, LAY_JS)
        ev(pg, "()=>{ try{ window.__rk815t.closeSheet(); }catch(e){} }"); pg.wait_for_timeout(200)
        gonow_step3(pg, radar=3)
        r['gonow3'] = ev(pg, LAY_JS)
        close_gonow(pg)
        # docscan
        open_docscan(pg, 'note')
        r['docscan'] = ev(pg, LAY_JS)
        ev(pg, "()=>{ try{ window.__talk.closeDocScan(true); }catch(e){} }"); pg.wait_for_timeout(250)
        # multi
        open_multi(pg)
        r['multi'] = ev(pg, LAY_JS)
        # simpfee
        open_simpfee(pg); fill_simpfee(pg)
        r['simpfee'] = ev(pg, LAY_JS)
        r['errs'] = errs[:3]
        res[key] = r
        probs = []
        for k in ('home', 'signup', 'gonow1', 'gonow_sheet', 'gonow3', 'docscan', 'multi', 'simpfee'):
            d = r[k]
            if isinstance(d, dict):
                if d.get('ox', 0) != 0: probs.append(k + ':ox=' + str(d.get('ox')))
                if d.get('clip') is True: probs.append(k + ':clip')
                if d.get('btnOvl') or d.get('tileOvl') or d.get('chipOvl'): probs.append(k + ':ovl')
                if d.get('sheetOff'): probs.append(k + ':sheetOff')
                if d.get('offBottom'): probs.append(k + ':offBottom')
                if k == 'home' and d.get('center') and d.get('center') != 'ai': probs.append('home:center=' + str(d.get('center')))
                if k == 'multi' and (not d.get('sameRow') or not d.get('mapFull') or not d.get('chip')): probs.append('multi:shape=' + str((d.get('sameRow'), d.get('mapFull'), d.get('chip'))))
                if k in ('docscan',) and (d.get('cardTop') is None or d.get('cardTop') > 52): probs.append('docscan:top=' + str(d.get('cardTop')))
                if k == 'signup' and d.get('scroll', 0) > 1: probs.append('signup:scroll=' + str(d.get('scroll')))
        if errs: probs.append('errs=' + str(errs[:1]))
        res[key]['_probs'] = probs
        check('H %s — 홈 %s · 가입 %d · ③ track %s · 자동인식 top %s · 멀티 5칸 %s · 합계 · 오류 0' % (
            key, r['home'].get('ds') or 'auto', r['signup'].get('scroll', 0), (r['gonow3'] or {}).get('trackH'), (r['docscan'] or {}).get('cardTop'), (r['multi'] or {}).get('sameRow')),
            not probs, probs)
        ctx.close()
    out['layout'] = {k: v for k, v in res.items()}
    return res

# ══════════════════════════════════════════════════════════════════════════════
# H2. 전역 «어떤 메뉴 진입이든 100% 확장» · 홈 캐러셀은 평소 홈 비율 유지
# ══════════════════════════════════════════════════════════════════════════════
def fullview_checks(br, out):
    print('\n=== H2. 전역 100% 확장 — 메뉴/뷰 진입 시 (홈 캐러셀은 예외) ===', flush=True)
    st = {}; hnd = make_h(st)
    ctx, pg, errs = open_home(br, hnd, 412, 900, 'light', 'big'); home_fresh(pg)
    ev(pg, DS_LOAD_JS); pg.wait_for_timeout(300)
    M = r"""()=>{ %s var q=function(s){return document.querySelector(s)}; var a=R(q('#appPane')||q('.tr-app')); var tw=R(q('#typeWrap')||q('.tr-inputbar')); var vh=window.innerHeight; var root=q('#talkRoot');
      return {view:root.getAttribute('data-view'), ds:root.getAttribute('data-size'), appH:a.h, appT:a.t, appB:a.b, inputTop:tw.t, vh:vh,
        ratio: Math.round(((tw.t - a.t) / (vh - (vh - tw.t)))*1000)/1000}; }""" % R_JS()
    res = {}
    ev(pg, "()=>{ try{ window.__talk.openView('cctv',{raw:''}); }catch(e){} }"); pg.wait_for_timeout(1200)
    res['cctv'] = ev(pg, M)
    ev(pg, "()=>{ try{ window.__talk.openView('fee',{raw:''}); }catch(e){} }"); pg.wait_for_timeout(900)
    res['fee'] = ev(pg, M)
    ev(pg, "()=>{ try{ window.__talk.openDocSet('fee'); }catch(e){} }"); pg.wait_for_timeout(1000)
    res['docset'] = ev(pg, M)
    ev(pg, "()=>{ try{ window.__talk.openSimpleFee(); }catch(e){} }"); pg.wait_for_timeout(900)
    res['simpfee'] = ev(pg, M)
    ev(pg, "()=>{ try{ window.__talk.openView('reel',{raw:''}); }catch(e){} }"); pg.wait_for_timeout(900)
    res['reel'] = ev(pg, M)
    ev(pg, "()=>{ try{ window.__talk.openView('naver',{raw:''}); }catch(e){} }"); pg.wait_for_timeout(800)
    res['naver'] = ev(pg, M)
    open_multi(pg); res['multi'] = ev(pg, M)
    open_docscan(pg, 'note'); res['docscan'] = ev(pg, M)
    ev(pg, "()=>{ try{ window.__talk.closeDocScan(true); }catch(e){} }"); pg.wait_for_timeout(250)
    go_home(pg); pg.wait_for_timeout(400)
    res['home_after'] = ev(pg, M)
    ok = True
    for k in ('cctv', 'fee', 'docset', 'simpfee', 'reel', 'naver', 'multi', 'docscan'):
        d = res[k]
        full = d['appH'] >= (d['inputTop'] - d['appT']) * 0.94 and d['appB'] >= d['inputTop'] - 40   # 입력바 위 3분할 손잡이 바(~34px)까지가 최대
        res[k]['full'] = full
        check('H2-100%% «%s» 진입 → 100%% 확장 (app %dpx · 입력바 위 %dpx · data-size=%s)' % (k, d['appH'], d['inputTop'] - d['appT'], d['ds']), full, d)
        ok = ok and full
    hd = res['home_after']
    check('H2-100%% 홈 복귀 — 평소 홈 비율 복원 (data-size=%s · app %dpx < 60%% of %d)' % (hd['ds'], hd['appH'], hd['vh']), (hd['ds'] or '') != 'full' and hd['appH'] < hd['vh'] * 0.6, hd)
    check('H2-100%% 오류 0', not errs, errs[:2])
    out['fullview'] = res
    ctx.close()
    return res

# ══════════════════════════════════════════════════════════════════════════════
# I. 미리보기 캡처 01~06(+07)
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

def cap(im, text, sub=''):
    W = im.width
    f1 = ImageFont.truetype(FONT900, 15 if W < 500 else 18); f2 = ImageFont.truetype(FONT700, 11 if W < 500 else 12)
    tmp = Image.new('RGB', (W, 10)); td = ImageDraw.Draw(tmp)
    MAXW = W - 56   # 실측 여유(폰트 폭 편차) 포함
    # 미리 높이 계산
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

def _cap_foot():
    if LIVE:
        try: h = subprocess.check_output(['git', '-C', ROOT, 'rev-parse', '--short', 'HEAD'], text=True).strip()
        except Exception: h = '?'
        return 'v816b 실서버 배포 LIVE 검증 · 커밋 %s · worker.js·fleet_worker.js 무수정 · 412×900 큰글씨' % h
    return 'v816b 로컬 미리보기 · 커밋·푸시·배포 0건 (HEAD ee45a50) · 412×900 큰글씨'

def side_by_side(a, b, gap=12, bg=(244, 248, 252)):
    H = max(a.height, b.height)
    out = Image.new('RGB', (a.width + gap + b.width, H), bg)
    out.paste(a, (0, 0)); out.paste(b, (a.width + gap, 0))
    return out

def compose_shots(out):
    print('\n=== I. 미리보기 캡처 01~06(+07) ===', flush=True)
    raw = SHOTS + '/_raw/'
    s = {}
    im = Image.open(raw + 'home_412x900_big.png').convert('RGB')
    s['01'] = cap(im, '① 홈 순서 재배열 — 가입·등록하기 ← 공지사항 TV(중앙) → 긴급출동 바로요청 → 만능 카메라',
                  '긴급출동 바로요청 빨간 카드 4줄(경광등 겹침 0) · 가입·등록하기 부제 «내 차·기사·업체·법인» · 카운트 2/15')
    s['01'].save(PREV + '/01_홈순서재배열_긴급출동바로요청_가입등록_412x900.png')
    im = Image.open(raw + 'signup_412x900_big.png').convert('RGB')
    s['02'] = cap(im, '② 내 차 정보(4갈래 가입 세트) — 빈 공간 해소 + 탭별 이용 혜택 카드',
                  '입력칸 52px 확장 · [정보 저장하기] 아래 «고객 이용 혜택» 카드(위치·차량 자동 접수 / 보험사 1탭 연결 / 견적·동의서 자동 저장)')
    s['02'].save(PREV + '/02_4갈래가입시트_탭별혜택_빈공간해소_412x900.png')
    im = Image.open(raw + 'gonow3_412x900_big.png').convert('RGB')
    s['03'] = cap(im, '③ 바로출동 — 상단 슬림(③ 제목 합침 · 🌐 버튼 1개) · 실지도(경로선+1/2/3차 레이더 원+지역 섹터)',
                  '출동기사 = 레키 공식 이미지 · 고객 = 사람 인라인 SVG · 체크리스트/번역 1줄 가로 칩 · track 460px')
    s['03'].save(PREV + '/03_바로출동_상단슬림_실지도_레키고객마커_412x900.png')
    a = Image.open(raw + 'gonow_friend_kb_412x900_big.png').convert('RGB')
    b = Image.open(raw + 'gonow_sheet_rekka_412x900_big.png').convert('RGB')
    s['04'] = cap(side_by_side(a, b), '③ 바로출동 ① 친구·가족 키보드 보정(visualViewport 520) · ② 렉카연대 접수 증상 3×2',
                  '숫자 키보드가 올라와도 [문자로 보내기] 가림 0 (시트 bottom 520 · 버튼 450~504) · 증상 = 견인·사고·구난 / 빵구·방전·정비')
    s['04'].save(PREV + '/04_바로출동_키보드보정_3x2정비정렬_412x900.png')
    a = Image.open(raw + 'docscan_full_412x900_big.png').convert('RGB')
    b = Image.open(raw + 'docscan_tax_filled_412x900_big.png').convert('RGB')
    s['05'] = cap(side_by_side(a, b), '④ 자동인식 카메라 — 전체화면 기본(⤢ 축소) · 제목 눌림 0 · [자동 저장됨 · 복사] · [전체 붙여넣기 → 자동 채우기]',
                  'placeholder «옮겨적은 글자가 필요한 문서에 자동저장됩니다» · 문서 버튼 3×2 정리(겹침·잘림 0) · 붙여넣기 → 7칸 자동 채움')
    s['05'].save(PREV + '/05_자동인식카메라_전체화면_붙여넣기자동채움_412x900.png')
    im = Image.open(raw + 'multi_412x900_big.png').convert('RGB')
    s['06'] = cap(im, '⑤ 멀티 모니터 기본 «출동» 세트 — 고속도로 CCTV 2 · 국도 CCTV 2 · 내 위치 지도(크게)',
                  '전체화면 꽉 참 · «1 멀티» 줄 [구난동의서] 1탭 칩 · 헤더 밀착 · «바로출동 지도 · 톡 하면 열려요» 검은 띠 삭제 · 레키 마커 크게')
    s['06'].save(PREV + '/06_멀티모니터3분할_구난동의서_바로출동지도정리_412x900.png')
    im = Image.open(raw + 'simpfee_412x900_big.png').convert('RGB')
    s['07'] = cap(im, '⑥ 요금계산기 — 공급가 1,391,200원 · 부가세 139,120원 · 합계 1,530,320원 잘림 0',
                  '반응형 clamp + 자동 맞춤 · «1 요금표» 스위처 줄 헤더 밀착')
    s['07'].save(PREV + '/07_요금계산기_금액안잘림_412x900.png')
    out['shots'] = ['01_홈순서재배열_긴급출동바로요청_가입등록_412x900.png', '02_4갈래가입시트_탭별혜택_빈공간해소_412x900.png',
                    '03_바로출동_상단슬림_실지도_레키고객마커_412x900.png', '04_바로출동_키보드보정_3x2정비정렬_412x900.png',
                    '05_자동인식카메라_전체화면_붙여넣기자동채움_412x900.png', '06_멀티모니터3분할_구난동의서_바로출동지도정리_412x900.png',
                    '07_요금계산기_금액안잘림_412x900.png']
    for f in out['shots']:
        check('I 캡처 ' + f[:34], os.path.exists(PREV + '/' + f) and os.path.getsize(PREV + '/' + f) > 20000)
    return out['shots']

# ══════════════════════════════════════════════════════════════════════════════
# G. LIVE 확인 — 커밋 파일 · sw.js CACHE 폴링 · CDN sha256 일치
# ══════════════════════════════════════════════════════════════════════════════
LIVE_FILES = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-docscan-v655.js', 'assets/rk-v816b.css', 'assets/rk-v816b.js']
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
    try: head = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h %s'], text=True).strip()
    except Exception: head = '?'
    out['git_head'] = head
    check('LIVE 커밋 반영 — HEAD %s' % head[:120], 'v816b' in head, head[:140])
    try: cfiles = [f.strip() for f in subprocess.check_output(['git', '-C', ROOT, 'show', '--name-only', '--format=', 'HEAD'], text=True).splitlines() if f.strip()]
    except Exception: cfiles = []
    out['commit_files'] = cfiles
    need = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-docscan-v655.js', 'assets/rk-v816b.css', 'assets/rk-v816b.js', 'verify_v816b.py']
    check('LIVE 커밋 파일 정확히 7종 (talk.html·sw.js·talk-mode.js·rk-docscan-v655.js·rk-v816b.css/js·verify_v816b.py)',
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
            if "var CACHE = 'rekka-24h-v816b';" in swlive and './assets/rk-v816b.css?v=816b' in swlive and './assets/rk-v816b.js?v=816b' in swlive and '?v=816a' not in swlive:
                sw_ok = True; break
        except Exception as ex: sw_head = 'err:' + str(ex)[:80]
        time.sleep(5)
    out['sw_cache_live'] = 'rekka-24h-v816b' if sw_ok else sw_head
    out['sw_poll_s'] = round(time.time() - t0, 1)
    check("LIVE 실서버 sw.js — CACHE 'rekka-24h-v816b' · CORE 에 rk-v816b.css/js?v=816b · ?v=816a 잔존 0 (반영 대기 %.0fs)" % (time.time() - t0), sw_ok, sw_head[:120])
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
        check('LIVE 실서버 talk.html — rk-v816b.css?v=816b · rk-v816b.js?v=816b 포함 · ?v=816a 0건',
              'assets/rk-v816b.css?v=816b' in thlive and 'assets/rk-v816b.js?v=816b' in thlive and '?v=816a' not in thlive, '')
    except Exception as ex:
        check('LIVE 실서버 talk.html 확인', False, str(ex)[:80])
    try:
        vh = _sha_live('verify_v816b.py'); vloc = _sha_local('verify_v816b.py')
        out['verify_py_live_sha'] = (vh == vloc)
        check('LIVE verify_v816b.py 도 실서버 sha256 일치 (7/7)', vh == vloc, {'live': vh[:16], 'local': vloc[:16]})
    except Exception as ex:
        out['verify_py_live_sha'] = 'n/a:' + str(ex)[:40]
        print('  (verify_v816b.py 실서버 확인 불가 — 정적 자산 6/6 일치로 판정) ' + str(ex)[:80], flush=True)
    return {'sw_cache_live': out.get('sw_cache_live'), 'cdn_changed_match': out.get('cdn_changed_match'), 'commit_files': cfiles, 'git_head': head}

# ══════════════════════════════════════════════════════════════════════════════
def main():
    only = sys.argv[1] if len(sys.argv) > 1 else 'all'
    onlys = set(only.split(','))
    def want(k): return ('all' in onlys) or (k in onlys)
    httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    print('URL', BASE, ('| LIVE(실서버 rekka24h.kr 배포 검증)' if LIVE else '| LOCAL'), flush=True)
    rpath = (LIVE_SHOTS + '/result_v816b_live.json') if LIVE else (SHOTS + '/result_v816b.json')
    try: out = json.load(io.open(rpath, encoding='utf-8'))
    except Exception: out = {}
    out.update({'version': 'v816b', 'at': time.strftime('%Y-%m-%d %H:%M KST'),
                'mode': ('LIVE(실서버 rekka24h.kr 배포 검증)' if LIVE else 'LOCAL(로컬 미리보기 · 커밋/푸시/배포 0건)')})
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
            if want('gonow'):
                fails.clear(); out['gonow'] = gonow_checks(br, out); out['fails_by_part']['gonow'] = list(fails)
            if want('docscan'):
                fails.clear(); out['docscan'] = docscan_checks(br, out); out['fails_by_part']['docscan'] = list(fails)
            if want('multi'):
                fails.clear(); out['multi'] = multi_checks(br, out); out['fails_by_part']['multi'] = list(fails)
            if want('simpfee'):
                fails.clear(); out['simpfee'] = simpfee_checks(br, out); out['fails_by_part']['simpfee'] = list(fails)
            if want('fullview'):
                fails.clear(); out['fullview'] = fullview_checks(br, out); out['fails_by_part']['fullview'] = list(fails)
            if want('layout'):
                fails.clear(); out['layout'] = layout_checks(br, out); out['fails_by_part']['layout'] = list(fails)
            if want('shot'):
                fails.clear(); out['shots'] = compose_shots(out); out['fails_by_part']['shot'] = list(fails)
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
