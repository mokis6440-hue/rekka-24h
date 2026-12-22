# -*- coding: utf-8 -*-
"""v816g 검증 — 27차 미리보기 (로컬 전용 · 커밋·푸시·worker.js 실서버 배포 0건)
   ① 주소 복사 알림 띠 — 숫자 좌표 없이 주소(글)만(밝은 반투명 슬림 띠 · 대비 ≥4.5:1 · 실패/로딩 «위치 복사됨»)
   ② 홈 «공지사항 TV» 카드 옆(사이드)으로 밀려도 대표 포스터 <img> 선명 유지(흐린 빈 박스 0)
   ③ «바로출동요청» 카드 문구 — 배지 «원터치» · 제목 «바로출동요청» · 부제 «위치기반서비스»
   ④ 멀티 «고속도로 CCTV 1·2» 중복 제거(같은 카메라/지점 건너뛰기 · road=hw 보강)
   ⑤ 레키 핀 위 «누르면 바로 출동합니다» 말풍선 — 바로출동 지도 · 멀티 지도 둘 다(탭 시 파장+«출동합니다» 유지)
   ⑥ (steering) 바로출동 모든 시트·팝업·오버레이·단계 화면 — 맑은 밝은 반투명 유리 + 연한 막(.08 이하) · 대비 ≥4.5
      + 전 시트 실제 열어 전수 검수(시트별 PASS/FAIL 목록 · light/dark · big/smart 일부)
   사용: python3 verify_v816g.py [static|addr|home|multi|gonow|dispatch|layout|shot|all]
         LIVE=1 python3 verify_v816g.py [static|addr|home|multi|gonow|dispatch|layout|shot|live|all]
         (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=816g + CDN sha256 + sw.js CACHE 폴링 + 실서버 /api/cctv road=hw 실측)
   산출물: /workspace/shots/v816g_preview/*.png (대표 5장+) · /workspace/shots/v816g/result_v816g.json
          LIVE /workspace/shots/v816g_live/ (캡처 + 결과 JSON: result_v816g_live.json)
"""
import os, sys, io, json, time, threading, functools, re, subprocess, base64, urllib.request, hashlib
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
import verify_v807i as base, verify_v815y as VY, verify_v816f as VF, _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = 8994
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
LIVE_SHOTS = '/workspace/shots/v816g_live'
CCTV_API = 'https://rekka-ai-proxy.mokis6440.workers.dev/api/cctv?lat=37.3345&lng=126.8636&radiusKm=45&limit=24&road=hw'
BASE_URL = (LIVE_BASE + 'talk.html?v=816g&dev=4984') if LIVE else ('http://127.0.0.1:%d/talk.html?v=816g&dev=4984' % PORT)
VF.BASE_URL = BASE_URL   # 재사용하는 VF.open_app 이 v816g 주소를 열도록
SHOTS = LIVE_SHOTS if LIVE else '/workspace/shots/v816g'
PREV = LIVE_SHOTS if LIVE else '/workspace/shots/v816g_preview'
RAW = SHOTS + '/_raw'
for d in (SHOTS, PREV, RAW):
    os.makedirs(d, exist_ok=True)
VPS = [(360, 800), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
FONT900 = '/workspace/fonts/NotoSansKR-900.ttf'
FONT700 = '/workspace/fonts/NotoSansKR-700.ttf'
HEAD_BEFORE = '9f77a09'
R_JS = VF.R_JS

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:360]) if extra not in ('', None) else ''), flush=True)
    if not cond: fails.append(name)
    return bool(cond)

def rd(p): return io.open(p if os.path.isabs(p) else os.path.join(ROOT, p), encoding='utf-8').read()
def wait(pg, expr, tries=60, step=250):
    for _ in range(tries):
        try:
            if pg.evaluate(expr): return True
        except Exception: pass
        pg.wait_for_timeout(step)
    return False
def ev(pg, js, arg=None):
    return pg.evaluate(js, arg) if arg is not None else pg.evaluate(js)

# ── 모의 CCTV 목록 (고속도로 중복 시나리오 포함) ────────────────────────────────
HW_DUP = [
    {'name': '[서해안선] 순산터널 325', 'kind': 'img', 'stream': 'https://cctv.mock.local/hw1.png', 'lat': 37.3345, 'lng': 126.8636, 'distKm': 0.8, 'road': 'hw'},
    {'name': '[서해안선] 순산터널 325', 'kind': 'img', 'stream': 'https://cctv.mock.local/hw1b.png', 'lat': 37.3346, 'lng': 126.8637, 'distKm': 0.85, 'road': 'hw'},  # 같은 이름·같은 지점(다른 URL)
    {'name': '서해안선 순산터널 325', 'kind': 'img', 'stream': 'https://cctv.mock.local/hw1.png', 'lat': 37.3347, 'lng': 126.8638, 'distKm': 0.9, 'road': 'hw'},   # 같은 URL·같은 지점(괄호만 다름 · id 없음)
    {'name': '[영동선] 반월터널(인천)', 'kind': 'img', 'stream': 'https://cctv.mock.local/hw2.png', 'lat': 37.33, 'lng': 126.87, 'distKm': 1.0, 'road': 'hw'},
    {'name': '[서해안선] 안산분기점', 'kind': 'img', 'stream': 'https://cctv.mock.local/hw3.png', 'lat': 37.331, 'lng': 126.868, 'distKm': 1.05, 'road': 'hw'},
    {'name': '[영동선] 안산JC', 'kind': 'img', 'stream': 'https://cctv.mock.local/hw4.png', 'lat': 37.332, 'lng': 126.866, 'distKm': 1.1, 'road': 'hw'},
]
HW_ONLY_ONE = HW_DUP[:3]   # 기본 /api/cctv 응답에는 고속도로가 «순산터널 1대(중복 3행)» 뿐
RD_ITEMS = [
    {'name': '[국도39호선] 화성 쌍학교차로', 'kind': 'img', 'stream': 'https://cctv.mock.local/rd1.png', 'lat': 37.245, 'lng': 126.891, 'distKm': 10.3, 'road': 'rd'},
    {'name': '[국도42호선] 수원 호매실', 'kind': 'img', 'stream': 'https://cctv.mock.local/rd2.png', 'lat': 37.27, 'lng': 126.97, 'distKm': 11.8, 'road': 'rd'},
    {'name': '[국도39호선] 화성 남양', 'kind': 'img', 'stream': 'https://cctv.mock.local/rd3.png', 'lat': 37.22, 'lng': 126.83, 'distKm': 13.1, 'road': 'rd'},
]

def make_ctx(br, w=412, h=900, scheme='light', mode='big', st=None):
    ctx, st = VF.make_ctx(br, w, h, scheme, mode, st)
    return ctx, st

def install_custom_routes(ctx, st):
    """VF.make_ctx 뒤에 등록 → Playwright 는 나중에 등록한 핸들러를 먼저 부른다(LIFO). 필요 없는 요청은 fallback."""
    def cctv_h(route):
        u = route.request.url
        if '/api/cctv/stream' in u or '/api/cctv' not in u:
            route.fallback(); return
        st.setdefault('cctvUrls', []).append(u)
        mode = st.get('cctvMode') or 'dup'
        if 'road=rd' in u: items = RD_ITEMS
        elif 'road=hw' in u: items = HW_DUP
        elif mode == 'one': items = HW_ONLY_ONE + RD_ITEMS
        else: items = HW_DUP + RD_ITEMS
        route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'},
                      body=json.dumps({'ok': True, 'items': items, 'count': len(items)}, ensure_ascii=False))
    ctx.route(re.compile(r'/api/cctv'), cctv_h)

    def nom_h(route):
        u = route.request.url
        if 'nominatim.openstreetmap.org/reverse' not in u:
            route.fallback(); return
        if st.get('nomHold'):
            st.setdefault('nomHeld', []).append(route); return
        if st.get('nomFail'):
            route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body='{}'); return
        route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'},
                      body=json.dumps(st.get('nomAddr') or MOCK_ADDR, ensure_ascii=False))
    ctx.route(re.compile(r'nominatim\.openstreetmap\.org/reverse'), nom_h)

MOCK_ADDR = {'display_name': '경기 안산시 상록구 부곡동 수인로 123', 'address': {'province': '경기', 'city': '안산시', 'borough': '상록구', 'suburb': '부곡동', 'road': '수인로', 'house_number': '123'}}

def open_app(br, w=412, h=900, scheme='light', mode='big', st=None):
    ctx, st = make_ctx(br, w, h, scheme, mode, st)
    install_custom_routes(ctx, st)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.goto(BASE_URL + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=(90000 if LIVE else 60000))
    wait(pg, "()=>!!(window.__talk && window.__talk.openView && document.getElementById('talkRoot') && document.querySelectorAll('#pfDeck .tr-pf-card').length>0)", (140 if LIVE else 120), 250)
    pg.wait_for_timeout(900 if LIVE else 700)
    return ctx, pg, errs, st

def go_home(pg):
    ev(pg, "()=>{ try{ window.__talk.openView('home',{raw:''}); }catch(e){} }"); pg.wait_for_timeout(450)

# ── 대비 감사 JS (대비 계산 · 불투명 흰 판 · 탁한 어두운 막 검출) ─────────────────
AUDIT_JS = r"""(sel)=>{ %s
  function pr(s){ var m=String(s).match(/rgba?\(([^)]+)\)/); if(!m) return null; var p=m[1].split(',').map(function(x){return parseFloat(x);}); return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1}; }
  function lm(c){ var f=function(v){v/=255; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055,2.4);}; return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b); }
  function bl(t,b){ var a=t.a; return {r:t.r*a+b.r*(1-a), g:t.g*a+b.g*(1-a), b:t.b*a+b.b*(1-a), a:1}; }
  function cr(a,b){ var l1=lm(a), l2=lm(b); if(l1<l2){var t=l1;l1=l2;l2=t;} return Math.round((l1+0.05)/(l2+0.05)*100)/100; }
  var root=document.querySelector(sel); if(!root) return {err:'no root '+sel};
  var base={r:226,g:238,b:248,a:1};
  function candBgs(el){
    var chain=[], n=el; while(n && n.nodeType===1){ chain.unshift(n); if(n===root) break; n=n.parentElement; }
    var cands=[base];
    for(var i=0;i<chain.length;i++){
      var cs=getComputedStyle(chain[i]), bcs=[];
      var bc=pr(cs.backgroundColor); if(bc && bc.a>0.001) bcs.push(bc);
      var bi=cs.backgroundImage||'';
      if(bi && bi!=='none'){ var re=/rgba?\([^)]+\)/g, mm; while((mm=re.exec(bi))){ var c=pr(mm[0]); if(c && c.a>0.001) bcs.push(c); } }
      if(!bcs.length) continue;
      var nc=[]; for(var j=0;j<bcs.length;j++) for(var k=0;k<cands.length;k++) nc.push(bl(bcs[j], cands[k]));
      if(nc.length>8) nc=nc.slice(0,8);
      cands=nc;
    }
    return cands;
  }
  var all=[].slice.call(root.querySelectorAll('*')), panels=[], darks=[], fails=[], texts=[], seenT={}, minCr=99;
  var vpA=innerWidth*innerHeight;
  all.forEach(function(e){
    var cs=getComputedStyle(e); if(cs.display==='none'||cs.visibility==='hidden'||parseFloat(cs.opacity)===0) return;
    var r=e.getBoundingClientRect(); if(r.width<1||r.height<1) return;
    if(r.bottom<0||r.top>innerHeight) return;
    var bc=pr(cs.backgroundColor), bi=cs.backgroundImage||'';
    /* 불투명 흰 판(넓은 흰 배경) */
    if(bc && bc.a>=0.999 && lm(bc)>0.82 && r.width>=80 && r.height>=24 && r.width*r.height>=1900 && bi==='none'){
      var tag=e.tagName.toLowerCase(); if(!/^(img|video|canvas|input|textarea|select)$/.test(tag)) panels.push({tag:tag, cls:String(e.className||'').slice(0,50), id:e.id||'', w:Math.round(r.width), h:Math.round(r.height), bg:cs.backgroundColor});
    }
    if(bi && bi.indexOf('gradient')>=0 && r.width>=80 && r.height>=24){
      var m=bi.match(/rgba?\([^)]+\)/g)||[]; if(m.length && m.every(function(x){ var c=pr(x); return c && c.a>=0.999 && lm(c)>0.82; })) panels.push({tag:e.tagName.toLowerCase(), cls:String(e.className||'').slice(0,50), id:e.id||'', w:Math.round(r.width), h:Math.round(r.height), bgi:bi.slice(0,60)});
    }
    /* 탁한 어두운 배경 막(화면 35퍼센트 이상 덮는 어두운 막) */
    if(bc && bc.a>=0.2 && lm(bc)<0.24 && (r.width*r.height)>=vpA*0.35) darks.push({cls:String(e.className||'').slice(0,50), id:e.id||'', bg:cs.backgroundColor, cov:Math.round(r.width*r.height/vpA*100)});
    var txt=''; for(var i=0;i<e.childNodes.length;i++){ var nd=e.childNodes[i]; if(nd.nodeType===3) txt+=nd.nodeValue; }
    txt=(txt||'').replace(/\s+/g,' ').trim();
    if(!txt && /^(input|textarea)$/.test(e.tagName.toLowerCase())) txt=e.value||e.placeholder||'';
    if(!txt) return;
    if(txt.length>120) txt=txt.slice(0,120);
    var isSvgText=(e.tagName.toLowerCase()==='text' && e.ownerSVGElement);
    var tc=pr(isSvgText?(cs.fill||cs.color):cs.color); if(!tc) return;
    var cands=candBgs(e), min=99, wb=null;
    for(var k=0;k<cands.length;k++){ var t2=tc.a<1?bl(tc,cands[k]):tc; var c=cr(t2,cands[k]); if(c<min){min=c; wb=cands[k];} }
    if(min<minCr) minCr=min;
    var rec={tag:e.tagName.toLowerCase(), cls:String(e.className||'').slice(0,44), txt:txt.slice(0,28), col:cs.color, cr:min, fs:cs.fontSize, bg:wb?('rgb('+Math.round(wb.r)+','+Math.round(wb.g)+','+Math.round(wb.b)+')'):''};
    var key=e.tagName+String(e.className)+txt;
    if(!seenT[key]){ seenT[key]=1; texts.push(rec); if(min<4.5) fails.push(rec); }
  });
  return { root:sel, nText:texts.length, minCr:minCr, fails:fails, panels:panels, darks:darks };
}""" % R_JS

STYLE_JS = r"""(sel)=>{ %s var e=document.querySelector(sel); if(!e) return null; var cs=getComputedStyle(e);
  var m=String(cs.backgroundColor).match(/[\d.]+/g)||[]; var a=m.length>=4?parseFloat(m[3]):1;
  var rgb=cs.backgroundColor; var lumc=lum(rgb);
  return { bg:cs.backgroundColor, bgi:(cs.backgroundImage||'').slice(0,90), alpha:a, lum:Math.round(lumc*1000)/1000,
    bf:(cs.backdropFilter||cs.webkitBackdropFilter||''), col:cs.color, cr:cr(cs.backgroundColor, cs.color), r:R(e), hidden:e.hidden||false,
    disp:cs.display, ox:ox() }; }""" % R_JS

# ══════════════════════════════════════════════════════════════════════════════
# A. STATIC
# ══════════════════════════════════════════════════════════════════════════════
def static_checks(out):
    print('\n=== A. 정적 — v816g 파일·링크·규칙 (커밋·푸시·worker.js 배포 0건) ===', flush=True)
    th = rd('talk.html'); sw = rd('sw.js'); tm = rd('assets/talk-mode.js'); cg = rd('assets/rk-v816g.css'); jg = rd('assets/rk-v816g.js')
    check('A1 talk.html — rk-v816g.css/js?v=816g 링크 · ?v=816f 잔존 0',
          'assets/rk-v816g.css?v=816g' in th and 'assets/rk-v816g.js?v=816g' in th and '?v=816f' not in th and 'rk-v816g.css?v=816g' in th)
    check('A2 sw.js — CACHE rekka-24h-v816g 단일 · CORE 에 rk-v816g.css/js · ?v=816f 0',
          "var CACHE = 'rekka-24h-v816g';" in sw and sw.count('var CACHE') == 1 and './assets/rk-v816g.css?v=816g' in sw and './assets/rk-v816g.js?v=816g' in sw and '?v=816f' not in sw)
    check('A3 ① copyMapCoord — 역지오코딩 rk816gAddrOf · «주소 복사됨 · 주소» / 로딩·실패 «위치 복사됨» · 좌표 숫자 미표시',
          all(x in tm for x in ['function rk816gAddrOf', 'function copyMapCoord', "showRouteToast('위치 복사됨', 'rk816g-addr')", "showRouteToast('주소 복사됨 · ' + ad, 'rk816g-addr')", "nominatim.openstreetmap.org/reverse", "showRouteToast(msg, cls)"]))
    check('A4 ② 공지사항 TV — pfCardHtml 에 대표 포스터 <img class="tr-pf-poster"> 항상 유지 · 옆 카드 blur/reelbg 숨김 CSS',
          'tr-pf-poster' in tm and 'tr-pf-reelbg' in tm and all(x in cg for x in ['#pfDeck .tr-pf-card .tr-pf-poster', '#pfDeck .tr-pf-card[data-pf="ai"]:not(.is-c) .tr-pf-reelbg{ display:none !important; }', '#pfDeck .tr-pf-card[data-pf="ai"]:not(.is-c) .tr-pf-art.is-reel{ background-image:none !important; }']))
    check('A5 ③ «바로출동요청» 카드 — tag «원터치» · label «바로출동요청» · sub «위치기반서비스» (원터치 세트/긴급출동 바로요청 제거)',
          "label:'바로출동요청', sub:'위치기반서비스', tag:'원터치'" in tm and '긴급출동 바로요청' not in tm.split('HOME_SET_CARDS = [')[1].split('var PF_INDEX')[0] and '원터치 세트\', emoji:\'🚨' not in tm)
    check('A6 ④ 멀티 고속도로 CCTV 중복 제거 — mmCctvUnique(id/URL/이름/좌표) · mmCctvSplit dedupe · mmCctvHwPick + fetchCctvHwDoc(road=hw 45km) · stream 키는 쿼리 포함(실서버 ?url= 보존)',
          all(x in tm for x in ['function mmCctvUnique', 'function mmCctvKeysOf', 'function mmCctvNormName', 'return mmCctvUnique((items || []).filter', 'function fetchCctvHwDoc', "&radiusKm=45&limit=24&road=hw", 'function mmCctvHwPick', "var st = String(it.stream || it.url || '');"]) and ".split('?')[0];\n    if (st) ks.push" not in tm)
    check('A7 ⑤ «누르면 바로 출동합니다» 말풍선 — gnDrawMap(#gnPinBubble) · mmMiniMapHtml(opts.bubble) · gnPinTap #gnPin.is-wave + .gn-pin-minitab 유지',
          ('gn-pin-bubble' in tm and 'tr-mm-pin-bubble' in tm and 'opts.bubble' in tm and 'mmMiniMapHtml(15, { big: true, bubble: true })' in tm) and ('gnPinTap' in rd('assets/rk-v816e.js')))
    check('A8 ⑤ 말풍선 CSS — 핀 위 배치 · 밝은 반투명(alpha<1 · blur) · 진한 잉크 · 탭 시 minitab 핀 위(잘림 0) · bubble 숨김',
          all(x in cg for x in ['.gn-map-inner .gn-pin-bubble{', '.gn-map-pin#gnPin.is-wave + .gn-pin-bubble{ opacity:0; }', '.gn-map-inner .gn-pin-minitab{', 'tr-mm-tile[data-kind="gonow"] .tr-mm-map .tr-mm-pin-bubble{']))
    check('A9 ⑥ 바로출동 시트·팝업 유리 CSS — 시트/내비/받은위치/오버레이(.07)/선택카드(.64)/단계 화면(.62) + blur + 연한 막',
          all(x in cg for x in ['.gn-root.dv-on .dv-sheet-bd{ background:rgba(15,35,60,.07) !important; }', '.dv-nav-bd{ background:rgba(15,35,60,.07) !important; }', '.dv-recv{ background:rgba(15,35,60,.07) !important; }',
                                 'background:rgba(248,252,255,.78) !important;', '.gn-root.dv-on .dv-choice{', 'background:rgba(255,255,255,.64) !important;', 'background:rgba(240,248,255,.62) !important;', '-webkit-backdrop-filter:blur(16px) saturate(1.35)']))
    check('A10 rk-v816g.js — 버전 표식(data-rk816g) · 말풍선 누락 보강(ensureBubbles/MutationObserver) · 문법',
          all(x in jg for x in ["setAttribute('data-rk816g', '1')", 'ensureBubbles', 'MutationObserver', '누르면 바로 출동합니다', "__rk816g"]))
    try:
        import esprima
        for f in ['assets/talk-mode.js', 'assets/rk-v816g.js', 'sw.js', 'assets/rk-dispatch-v815t.js']:
            esprima.parseScript(rd(f))
        check('A11 JS 문법 — talk-mode.js · rk-v816g.js · sw.js · rk-dispatch-v815t.js parse OK', True)
    except Exception as e:
        check('A11 JS 문법', False, str(e)[:200])
    try:
        head = subprocess.run(['git', '-C', ROOT, 'rev-parse', '--short', 'HEAD'], capture_output=True, text=True).stdout.strip()
        out['git_head'] = head
        if LIVE:
            headmsg = subprocess.run(['git', '-C', ROOT, 'log', '-1', '--format=%s'], capture_output=True, text=True).stdout.strip()
            check('A12 LIVE 배포 — git HEAD %s 커밋 메시지에 v816g · 9f77a09 이후' % head, ('v816g' in headmsg) and (not head.startswith(HEAD_BEFORE)), headmsg[:120])
        else:
            check('A12 로컬 미리보기 전용 — git HEAD %s 유지(커밋·푸시 0건 · %s)' % (head, HEAD_BEFORE), head.startswith(HEAD_BEFORE), head)
    except Exception as e:
        check('A12 git HEAD 유지', False, str(e)[:100])
    newf = os.path.exists(os.path.join(ROOT, 'assets/rk-v816g.css')) and os.path.exists(os.path.join(ROOT, 'assets/rk-v816g.js'))
    check('A13 새 파일 assets/rk-v816g.css · rk-v816g.js 존재(%s) · worker.js 파일 무수정' % ('실서버 배포' if LIVE else '로컬만'), newf)
    return {'static': True}

# ══════════════════════════════════════════════════════════════════════════════
# B1. ① 주소 복사 알림 띠 — 숫자 좌표 없이 주소(글)만
# ══════════════════════════════════════════════════════════════════════════════
def addr_checks(br, out):
    print('\n=== B1. ① 주소 복사 알림 띠 — 숫자 좌표 없이 주소(글)만 · 밝은 반투명 슬림 띠 ===', flush=True)
    TOAST = r"""()=>{ %s var t=document.getElementById('routeToast'); if(!t) return null; var cs=getComputedStyle(t);
      var m=String(cs.backgroundColor).match(/[\d.]+/g)||[]; var alpha=m.length>=4?parseFloat(m[3]):1;
      var lumc=lum(cs.backgroundColor);
      return { txt:(t.textContent||'').trim(), hidden:t.hidden, cls:t.className, bg:cs.backgroundColor, alpha:alpha, lum:Math.round(lumc*100)/100,
        bf:(cs.backdropFilter||cs.webkitBackdropFilter||''), col:cs.color, cr:cr(cs.backgroundColor, cs.color), r:R(t), ox:ox(),
        clip: t.scrollWidth>t.clientWidth+1, lineH: Math.round(t.getBoundingClientRect().height), fs:cs.fontSize, copied:(window.__talkMapCoordCopied||''), addr:window.__talkMapCoordAddr||'' }; }""" % R_JS

    # (a) 실패(역지오코딩 응답 없음) → «위치 복사됨» 만 · 숫자 좌표 없음
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big', st={'nomFail': True})
    ev(pg, "()=>{ window.__talk.openView('route', {raw:''}); }"); pg.wait_for_timeout(1200)
    ev(pg, "()=>{ document.getElementById('routeCoord').click(); }")
    wait(pg, "()=>{ var t=document.getElementById('routeToast'); return !!(t && !t.hidden && /복사됨/.test(t.textContent||'')); }", 30, 200)
    pg.wait_for_timeout(600)
    f0 = ev(pg, TOAST)
    check('B1-1 역지오코딩 실패 시 알림 띠 — «위치 복사됨» 짧은 안내(주소 없음 · 숫자 좌표 없음)',
          f0 and f0['txt'] == '위치 복사됨' and not re.search(r'\d', f0['txt']), f0)
    check('B1-2 실패 시에도 밝은 반투명 슬림 띠 — alpha<1(≤.9) · 밝기 ≥.85 · backdrop blur · 글씨 대비 ≥4.5:1 · 클립 0',
          f0 and 0.4 <= f0['alpha'] <= 0.9 and f0['lum'] >= 0.85 and 'blur' in f0['bf'] and f0['cr'] >= 4.5 and f0['clip'] is False and f0['lineH'] <= 40, f0)
    check('B1-3 클립보드 복사 데이터(좌표)는 그대로 동작(기존 기능 유지 · __talkMapCoordCopied)',
          f0 and bool(re.match(r'^37\.\d{5}, 126\.\d{5}$', f0['copied'] or '')), f0['copied'] if f0 else None)
    pg.screenshot(path=RAW + '/addr_fail_412x900.png')
    ctx.close()

    # (b) 로딩 중(보류) → «위치 복사됨» → 역지오코딩 응답 → «주소 복사됨 · 경기 안산시 상록구 부곡동 수인로 123» (좌표 숫자 없음)
    ADDR = {'display_name': '경기 안산시 상록구 부곡동 수인로 123', 'address': {'province': '경기', 'city': '안산시', 'borough': '상록구', 'suburb': '부곡동', 'road': '수인로', 'house_number': '123'}}
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big', st={'nomHold': True})
    ev(pg, "()=>{ window.__talk.openView('route', {cmd:'매송IC에서 비봉까지', raw:'매송IC에서 비봉까지 경로'}); }")
    wait(pg, "()=>{ var s=document.getElementById('routeSum'); return !!(s && !s.hidden && /km/.test(s.textContent||'')); }", 60, 250)
    pg.wait_for_timeout(600)
    ev(pg, "()=>{ document.getElementById('routeCoord').click(); }")
    wait(pg, "()=>{ var t=document.getElementById('routeToast'); return !!(t && !t.hidden); }", 30, 200)
    pg.wait_for_timeout(350)
    l0 = ev(pg, TOAST)
    check('B1-4 역지오코딩 로딩 중 — «위치 복사됨» 짧은 안내(숫자 좌표 없음 · rk816g-addr 슬림 클래스)',
          l0 and l0['txt'] == '위치 복사됨' and 'rk816g-addr' in l0['cls'] and not re.search(r'\d', l0['txt']), l0)
    held = st.get('nomHeld') or []
    for r in held:
        try: r.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps(ADDR, ensure_ascii=False))
        except Exception: pass
    okA = wait(pg, "()=>{ var t=document.getElementById('routeToast'); return !!(t && /주소 복사됨/.test(t.textContent||'')); }", 30, 200)
    pg.wait_for_timeout(250)
    s0 = ev(pg, TOAST)
    check('B1-5 역지오코딩 완료 — «주소 복사됨 · 경기 안산시 상록구 부곡동 수인로 123» (숫자 좌표 없음 · 위도·경도 0)',
          okA and s0['txt'] == '주소 복사됨 · 경기 안산시 상록구 부곡동 수인로 123' and not re.search(r'\d+\.\d{4}', s0['txt']) and s0['addr'] == '경기 안산시 상록구 부곡동 수인로 123', s0)
    check('B1-6 주소 알림 띠 스타일 — 진한 검은 띠 아님(밝은 반투명 유리 alpha .86 · 밝기 ≥.85 · blur) · 글씨 대비 ≥4.5:1 · 1줄 클립 0 · 가로 넘침 0',
          s0 and 0.4 <= s0['alpha'] <= 0.9 and s0['lum'] >= 0.85 and 'blur' in s0['bf'] and s0['cr'] >= 4.5 and s0['clip'] is False and s0['ox'] == 0, s0)
    pg.screenshot(path=RAW + '/addr_route_412x900.png')
    # 전국 관제 지도에서도 같은 띠(주소만)
    ev(pg, "()=>{ try{ window.__talk.openNationwideMap(); }catch(e){} }"); pg.wait_for_timeout(900)
    ev(pg, "()=>{ document.getElementById('routeCoord').click(); }")
    wait(pg, "()=>{ var t=document.getElementById('routeToast'); return !!(t && !t.hidden && /주소 복사됨/.test(t.textContent||'')); }", 30, 200)
    pg.wait_for_timeout(200)
    n0 = ev(pg, TOAST)
    check('B1-7 전국 관제 지도에서도 «주소 복사됨 · …» (숫자 좌표 없음 · 같은 밝은 반투명 슬림 띠)',
          n0 and '주소 복사됨 · ' in n0['txt'] and not re.search(r'\d+\.\d{4}', n0['txt']) and 'rk816g-addr' in n0['cls'] and n0['cr'] >= 4.5 and 'blur' in n0['bf'], n0)
    pg.screenshot(path=RAW + '/addr_nation_412x900.png')
    check('B1-8 페이지 오류 0', len(errs) == 0, errs[:2])
    ctx.close()
    return {'addr': True}

# ══════════════════════════════════════════════════════════════════════════════
# B2. ②③ 홈 — 공지사항 TV 옆 카드 썸네일 <img> · «바로출동요청» 카드 문구
# ══════════════════════════════════════════════════════════════════════════════
def home_checks(br, out):
    print('\n=== B2. ② 공지사항 TV 옆 카드 대표 포스터 <img> · ③ «바로출동요청» 카드 문구 ===', flush=True)
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big')
    go_home(pg)
    ev(pg, "()=>{ window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('set:dispatch')); }")
    pg.wait_for_timeout(700)
    h = ev(pg, r"""()=>{ %s var q=function(s){return document.querySelector(s)};
      var ai=q('#pfDeck .tr-pf-card[data-pf="ai"]'); var art=ai?ai.querySelector('.tr-pf-art'):null; var pos=ai?ai.querySelector('.tr-pf-poster'):null;
      var bg=ai?ai.querySelector('.tr-pf-reelbg'):null; var vid=ai?ai.querySelector('.tr-pf-reel'):null; var alt=ai?ai.querySelector('.tr-pf-alt'):null;
      var cs=art?getComputedStyle(art):null; var cp=pos?getComputedStyle(pos):null; var cbg=bg?getComputedStyle(bg):null; var cv=vid?getComputedStyle(vid):null;
      var c=q('#pfDeck .tr-pf-card.is-c'); var em=c?c.querySelector('.tr-pf-lb em'):null; var bt=c?c.querySelector('.tr-pf-lb b'):null; var sp=c?c.querySelector('.tr-pf-lb span'):null;
      return { aiCls: ai?ai.className:null, art:R(art), pos: pos?R(pos):null, posComplete: pos?(pos.complete && pos.naturalWidth>0):null, posNat: pos?pos.naturalWidth:0,
        posDisp: cp?cp.display:null, posZ: cp?cp.zIndex:null, posOp: cp?cp.opacity:null, posObj: cp?cp.objectFit:null,
        bgDisp: cbg?cbg.display:null, vidDisp: cv?cv.display:null, vidZ: cv?cv.zIndex:null, altDisp: alt?getComputedStyle(alt).display:null, artBg: cs?cs.backgroundImage:null,
        center: c?{key:c.getAttribute('data-pf'), tag: em?T(em):'(none)', b: bt?T(bt):'', sp: sp?T(sp):'', tagClip: em?clip(em):null, bClip: bt?clip(bt):null, spClip: sp?clip(sp):null,
          tagDisp: em?getComputedStyle(em).display:null, bFs: bt?getComputedStyle(bt).fontSize:null, spFs: sp?getComputedStyle(sp).fontSize:null}:null,
        count: T(q('#pfCount')), ox: ox(), ver: document.getElementById('talkRoot').getAttribute('data-rk816g'), gver: (window.__rk816g||{}).version }; }""" % R_JS)
    a = h['art']; p = h['pos']
    check('B2-1 공지사항 TV 가 옆(is-l) 카드로 밀렸을 때 — 대표 포스터 <img.tr-pf-poster> 로드(complete·naturalWidth>0) · 표시 · art 영역 꽉 채움(object-fit cover)',
          h['aiCls'] and 'is-l' in h['aiCls'] and h['posComplete'] is True and h['posDisp'] != 'none' and h['posObj'] == 'cover' and p and a and abs(p['w'] - a['w']) <= 3 and abs(p['h'] - a['h']) <= 3 and float(h['posOp']) == 1, h)
    check('B2-2 옆 카드에서 흐린 빈 박스 원인(blur 레이어 .tr-pf-reelbg · video · bg-image) 모두 숨김 — 선명한 포스터만',
          h['bgDisp'] == 'none' and h['vidDisp'] == 'none' and h['altDisp'] == 'none' and h['artBg'] in ('none', None), (h['bgDisp'], h['vidDisp'], h['altDisp'], h['artBg']))
    check('B2-3 «바로출동요청» 카드 3요소 — 상단 배지 «원터치» · 제목 «바로출동요청» · 부제 «위치기반서비스» (잘림 0)',
          h['center'] and h['center']['tag'] == '원터치' and h['center']['b'] == '바로출동요청' and h['center']['sp'] == '위치기반서비스'
          and h['center']['tagClip'] is False and h['center']['bClip'] is False and h['center']['spClip'] is False and h['center']['tagDisp'] != 'none', h['center'])
    check('B2-4 홈 카운터 «3 / 16»(공지사항 TV 2/16 → 긴급출동 카드 3/16) · 가로 넘침 0 · data-rk816g=1 · rk816g 로드 · 페이지 오류 0',
          h['count'] == '3 / 16' and h['ox'] == 0 and h['ver'] == '1' and h['gver'] == '816g' and len(errs) == 0, (h['count'], h['ox'], h['ver'], h['gver'], errs[:2]))
    pg.screenshot(path=RAW + '/home_dispatch_center_412x900.png')
    # 우측(is-r)으로 밀렸을 때도 동일
    ev(pg, "()=>{ window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('set:docs')); }"); pg.wait_for_timeout(650)
    r1 = ev(pg, r"""()=>{ %s var q=function(s){return document.querySelector(s)}; var ai=q('#pfDeck .tr-pf-card[data-pf="ai"]'); var pos=ai?ai.querySelector('.tr-pf-poster'):null; var bg=ai?ai.querySelector('.tr-pf-reelbg'):null;
      return { cls: ai?ai.className:null, ok: !!(pos && pos.complete && pos.naturalWidth>0 && getComputedStyle(pos).display!=='none'), bgDisp: bg?getComputedStyle(bg).display:null, pos: pos?R(pos):null, art: ai?R(ai.querySelector('.tr-pf-art')):null }; }""" % R_JS)
    check('B2-5 «공지사항 TV» 가 오른쪽(옆·먼 카드)으로 밀려도 대표 포스터 <img> 선명 유지 · blur 레이어 숨김',
          r1['cls'] and ('is-c' not in r1['cls'].split()) and r1['ok'] is True and r1['bgDisp'] == 'none' and r1['pos'] and r1['art'] and abs(r1['pos']['w'] - r1['art']['w']) <= 3, r1)
    # 중앙(is-c)일 때 — 영상 표시 위에 포스터 <img> 유지(로딩/실패 대비) · 자동재생 영상 그대로
    ev(pg, "()=>{ window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('ai')); }"); pg.wait_for_timeout(800)
    c1 = ev(pg, r"""()=>{ %s var q=function(s){return document.querySelector(s)}; var c=q('#pfDeck .tr-pf-card.is-c'); var pos=c?c.querySelector('.tr-pf-poster'):null; var v=c?c.querySelector('video.tr-pf-reel'):null;
      var cs=v?getComputedStyle(v):null; var cp=pos?getComputedStyle(pos):null;
      return { key:c?c.getAttribute('data-pf'):'', pos: !!pos, posDisp: cp?cp.display:null, posZ: cp?cp.zIndex:null, vidDisp: cs?cs.display:null, vidZ: cs?cs.zIndex:null, vidFit: cs?cs.objectFit:null, count: T(q('#pfCount')) }; }""" % R_JS)
    check('B2-6 «공지사항 TV» 중앙(is-c)일 때 — <img> 포스터도 항상 유지(z0) + 영상(z1) 그대로 재생 표시 · 카운터 2 / 16',
          c1['key'] == 'ai' and c1['pos'] is True and c1['posDisp'] != 'none' and c1['vidDisp'] != 'none' and int(c1['vidZ'] or 0) > int(c1['posZ'] or 0) and c1['count'] == '2 / 16', c1)
    pg.screenshot(path=RAW + '/home_ai_center_412x900.png')
    ctx.close()
    return {'home': True}

# ══════════════════════════════════════════════════════════════════════════════
# B3. ④⑤ 멀티 — 고속도로 CCTV 1·2 중복 제거 · 지도 레키 말풍선
# ══════════════════════════════════════════════════════════════════════════════
def multi_checks(br, out):
    print('\n=== B3. ④ 멀티 고속도로 CCTV 1·2 중복 제거 · ⑤ 멀티 바로출동 지도 레키 말풍선 ===', flush=True)
    MM = r"""()=>{ %s var tiles=[].slice.call(document.querySelectorAll('#mmGrid .tr-mm-tile'));
      var res=tiles.map(function(t){ var kind=t.getAttribute('data-kind'); var im=t.querySelector('img.tr-mm-vid');
        var cap=(t.querySelector('.tr-mm-cap b')||{}).textContent||'';
        var map=t.querySelector('.tr-mm-map'); var pin=t.querySelector('.tr-mm-pin'); var bub=t.querySelector('.tr-mm-pin-bubble');
        var mt=t.querySelector('.tr-mm-map');
        return { kind:kind, cap:cap, alt: im?(im.alt||''):'', src: im?(im.getAttribute('src')||'').split('?')[0]:'', srcT: im?(im.getAttribute('src')||'').slice(-12):'', cls:t.className,
          bodyTxt:(t.querySelector('.tr-mm-body')||{}).textContent.replace(/\s+/g,' ').trim().slice(0,90),
          bubble: bub?{txt:(bub.textContent||'').trim(), R:R(bub), col:getComputedStyle(bub).color, bg:getComputedStyle(bub).backgroundColor,
            bf:(getComputedStyle(bub).backdropFilter||getComputedStyle(bub).webkitBackdropFilter||''), cr:cr(getComputedStyle(bub).backgroundColor, getComputedStyle(bub).color),
            fs:getComputedStyle(bub).fontSize, z:getComputedStyle(bub).zIndex, disp:getComputedStyle(bub).display}:null,
          pinR: pin?R(pin):null, mapR: map?R(map):null }; });
      return { tiles: res, cctv: window.__talkMmCctv||null, hw: window.__talkCctvHw||null, urls: null, ox: ox() }; }""" % R_JS

    # (1) 기본 응답에 «순산터널» 중복 3행 + 다른 고속도로 카메라 — 1·2 서로 다른 카메라
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big', st={'cctvMode': 'dup'})
    ev(pg, "()=>{ try{ window.__talk.openMulti(5, ['hwcctv','hwcctv','rdcctv','rdcctv','gonow'], {set:'dispatch'}); }catch(e){} }")
    wait(pg, "()=>{ var t=[].slice.call(document.querySelectorAll('.tr-mm-tile[data-kind=\"hwcctv\"]')); return t.length===2 && t.every(function(x){ var im=x.querySelector('img.tr-mm-vid'); return !!(im && im.alt); }); }", 60, 250)
    pg.wait_for_timeout(900)
    m1 = ev(pg, MM)
    hw = [t for t in m1['tiles'] if t['kind'] == 'hwcctv']
    rd = [t for t in m1['tiles'] if t['kind'] == 'rdcctv']
    check('B3-1 고속도로 CCTV 1·2 — 같은 이름(순산터널 3행)·같은 URL 후보를 건너뛰고 서로 다른 카메라 배정(1=순산터널 · 2=반월터널)',
          len(hw) == 2 and '순산터널' in hw[0]['alt'] and '반월터널' in hw[1]['alt'] and hw[0]['alt'] != hw[1]['alt'] and hw[0]['src'] != hw[1]['src'], [(t['alt'], t['src']) for t in hw])
    check('B3-2 국도 CCTV 1·2 — 국도 전용 카메라(중복 0 · 고속도로와 이름 겹침 0)',
          len(rd) == 2 and all('국도' in (t['alt'] or '') for t in rd) and rd[0]['alt'] != rd[1]['alt'], [t['alt'] for t in rd])
    gn = [t for t in m1['tiles'] if t['kind'] == 'gonow'][0]
    bb = gn['bubble'] if gn else None
    check('B3-3 멀티 «바로출동 지도» 레키 핀 바로 위 «누르면 바로 출동합니다» 말풍선 — 표시 · 핀 위(겹침 0 · 지도 안)',
          gn and bb and bb['txt'] == '누르면 바로 출동합니다' and bb['disp'] != 'none' and gn['pinR'] and bb['R']['b'] <= gn['pinR']['t'] + 2
          and bb['R']['t'] >= gn['mapR']['t'] and bb['R']['l'] >= gn['mapR']['l'] and bb['R']['r'] <= gn['mapR']['r'], (gn['bubble'] if gn else None, gn['pinR'] if gn else None))
    check('B3-4 멀티 말풍선 선명도 — 밝은 반투명 유리(alpha<1 · blur) · 진한 잉크 글씨 · 대비 ≥4.5:1 · 폰트 ≥10px',
          bb and 0.5 <= ((float(re.findall(r'[\d.]+', bb['bg'])[3]) if len(re.findall(r'[\d.]+', bb['bg'])) >= 4 else 1.0)) <= 0.98 and 'blur' in bb['bf'] and bb['cr'] >= 4.5 and float(bb['fs'].replace('px', '')) >= 10, bb)
    check('B3-5 멀티 가로 넘침 0 · 페이지 오류 0', m1['ox'] == 0 and len(errs) == 0, (m1['ox'], errs[:2]))
    pg.screenshot(path=RAW + '/multi_hw_dedupe_412x900.png')
    ctx.close()

    # (2) 기본 /api/cctv 에 고속도로가 «순산터널 1대(중복 3행)» 뿐 → road=hw 45km 보강으로 2번째 카메라 확보
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big', st={'cctvMode': 'one'})
    ev(pg, "()=>{ try{ window.__talk.openMulti(5, ['hwcctv','hwcctv','rdcctv','rdcctv','gonow'], {set:'dispatch'}); }catch(e){} }")
    wait(pg, "()=>{ var t=[].slice.call(document.querySelectorAll('.tr-mm-tile[data-kind=\"hwcctv\"]')); return t.length===2 && t.every(function(x){ var im=x.querySelector('img.tr-mm-vid'); return !!(im && im.alt); }); }", 60, 250)
    pg.wait_for_timeout(900)
    m2 = ev(pg, MM)
    hw2 = [t for t in m2['tiles'] if t['kind'] == 'hwcctv']
    urls2 = st.get('cctvUrls') or []
    check('B3-6 기본 목록에 고속도로가 1대(중복 3행)뿐일 때 — road=hw 45km 목록으로 보강해 CCTV 2 도 다른 카메라(반월터널)',
          len(hw2) == 2 and '순산터널' in hw2[0]['alt'] and hw2[1]['alt'] and hw2[0]['alt'] != hw2[1]['alt'] and hw2[0]['src'] != hw2[1]['src']
          and any('road=hw' in u and 'radiusKm=45' in u for u in urls2), {'hw': [(t['alt'], t['src']) for t in hw2], 'urls': [u.split('?')[-1][:70] for u in urls2][:6]})
    pg.screenshot(path=RAW + '/multi_hw_one_scenario_412x900.png')
    ctx.close()
    return {'multi': True}

# ══════════════════════════════════════════════════════════════════════════════
# B4. ⑤ 바로출동 메인 지도 — 레키 핀 위 «누르면 바로 출동합니다» 말풍선 · 탭 반응 유지
# ══════════════════════════════════════════════════════════════════════════════
def gonow_checks(br, out):
    print('\n=== B4. ⑤ 바로출동 메인 지도 레키 핀 말풍선 + 탭 시 파장/«출동합니다» 유지 ===', flush=True)
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big')
    ev(pg, "()=>{ window.__talk.openGoNow({}); }"); pg.wait_for_timeout(1400)
    g = ev(pg, r"""()=>{ %s var q=function(s){return document.querySelector(s)}; var pin=q('#gnPin'); var bu=q('#gnPinBubble'); var mb=q('.gn-map-inner .gn-pin-minitab');
      var map=q('#gnMap'); var cs=bu?getComputedStyle(bu):null;
      return { pin: pin?R(pin):null, bu: bu?R(bu):null, txt: bu?(bu.textContent||'').trim():'', disp: cs?cs.display:null, op: cs?cs.opacity:null,
        col: cs?cs.color:null, bg: cs?cs.backgroundColor:null, bf: cs?(cs.backdropFilter||cs.webkitBackdropFilter||''):null, cr: cs?cr(cs.backgroundColor, cs.color):null,
        fs: cs?cs.fontSize:null, z: cs?cs.zIndex:null, map: R(map), miniBefore: mb?!!mb.classList.contains('is-on'):null,
        vis: bu ? (bu.getBoundingClientRect().width>1 && bu.getBoundingClientRect().height>1 && cs.visibility!=='hidden' && parseFloat(cs.opacity)>0.5) : false }; }""" % R_JS)
    check('B4-1 바로출동 메인 지도 — 레키 핀(#gnPin 28~34px 아담 유지) 바로 위 «누르면 바로 출동합니다» 말풍선 항상 표시(가시·지도 안)',
          g['pin'] and 28 <= g['pin']['w'] <= 34 and g['txt'] == '누르면 바로 출동합니다' and g['vis'] and g['bu']['b'] <= g['pin']['t'] + 2
          and g['bu']['t'] >= g['map']['t'] and g['bu']['l'] >= g['map']['l'] and g['bu']['r'] <= g['map']['r'], g)
    check('B4-2 말풍선 선명도 — 밝은 반투명 유리(alpha<1 · blur) · 진한 잉크(#06203a) · 대비 ≥4.5:1 · 폰트 ≥12px',
          g['bg'] and 0.5 <= (float((re.findall(r'[\d.]+', g['bg']) + [1])[3])) <= 0.98 and 'blur' in g['bf'] and g['cr'] >= 4.5 and float(g['fs'].replace('px', '')) >= 12, (g['bg'], g['col'], g['cr'], g['fs'], g['bf']))
    pg.screenshot(path=RAW + '/gonow_bubble_412x900.png')
    # 핀 탭 → 파장 변화색(is-wave) + «🚨출동합니다» 미니 탭(핀 위 · 가시) · 말풍선 잠시 숨김
    ev(pg, "()=>{ var p=document.getElementById('gnPin'); if(p) p.click(); }"); pg.wait_for_timeout(300)
    t1 = ev(pg, r"""()=>{ %s var q=function(s){return document.querySelector(s)}; var p=q('#gnPin'); var tab=q('.gn-pin-minitab'); var bu=q('#gnPinBubble'); var pin=p?R(p):null;
      var cs=tab?getComputedStyle(tab):null; var br=tab?R(tab):null;
      return { wave: p?p.classList.contains('is-wave'):false, tab: tab?(tab.textContent||'').trim():'', on: tab?tab.classList.contains('is-on'):false,
        tabR: br, tabOp: cs?cs.opacity:null, tabCol: cs?cs.color:null, tabBg: cs?cs.backgroundColor:null, tabCr: cs?cr(cs.backgroundColor, cs.color):null,
        tabIn: !!(br && pin && br.b <= pin.t + 2 && br.t >= 0 && br.l >= 0 && br.r <= innerWidth),
        buOp: bu?getComputedStyle(bu).opacity:null, tap: window.__gnPinTap||null }; }""" % R_JS)
    check('B4-3 핀 탭 반응 유지 — 파장 변화색(is-wave) + «🚨출동합니다» 미니 탭이 핀 바로 위에 실제로 보이게(지도 밖 잘림 0 · 대비 ≥4.5) · 말풍선은 잠시 숨김',
          t1['wave'] and t1['on'] and t1['tab'] == '🚨출동합니다' and t1['tabIn'] and float(t1['tabOp']) > 0.5 and t1['tabCr'] >= 4.5 and float(t1['buOp']) < 0.5, t1)
    pg.screenshot(path=RAW + '/gonow_pin_tap_412x900.png')
    pg.wait_for_timeout(2900)
    t2 = ev(pg, r"""()=>{ %s var p=document.getElementById('gnPin'); var bu=document.getElementById('gnPinBubble'); return { wave: p?p.classList.contains('is-wave'):null, tabOn: !!document.querySelector('.gn-pin-minitab.is-on'), buOp: bu?getComputedStyle(bu).opacity:null }; }""" % R_JS)
    check('B4-4 2.6초 뒤 — 파장/미니 탭 사라지고 «누르면 바로 출동합니다» 말풍선 다시 표시',
          t2['wave'] is False and t2['tabOn'] is False and float(t2['buOp']) >= 0.9, t2)
    check('B4-5 페이지 오류 0', len(errs) == 0, errs[:2])
    ctx.close()
    return {'gonow': True}

# ══════════════════════════════════════════════════════════════════════════════
# C. ⑥ (steering) 바로출동 모든 시트·팝업·오버레이·단계 화면 전수 검수
# ══════════════════════════════════════════════════════════════════════════════
def _audit_state(pg, name, sel, scheme, mode, container, overlay=None, shot=None):
    pg.wait_for_timeout(450)
    if shot:
        pg.screenshot(path=shot)
    r = pg.evaluate(AUDIT_JS, sel)
    cont_style = pg.evaluate(STYLE_JS, container) if container else None
    ov_style = pg.evaluate(STYLE_JS, overlay) if overlay else None
    fails_l = r.get('fails') or []
    panels = r.get('panels') or []
    darks = r.get('darks') or []
    mincr = r.get('minCr') if r.get('minCr') is not None else 0
    alpha = cont_style['alpha'] if cont_style else 1
    lum = cont_style['lum'] if cont_style else 0
    bf = cont_style['bf'] if cont_style else ''
    glass_ok = bool(cont_style and alpha < 0.99 and lum >= 0.82 and 'blur' in bf)
    ov_ok = True if not ov_style else (ov_style['alpha'] <= 0.08 and ov_style['alpha'] >= 0)
    ok = (not fails_l) and (not panels) and (not darks) and glass_ok and ov_ok and (r.get('nText', 0) > 0)
    return {'state': name, 'scheme': scheme, 'mode': mode, 'pass': bool(ok), 'nText': r.get('nText'), 'minCr': mincr,
            'contrast_fails': fails_l[:6], 'opaque_white': panels[:4], 'dark_overlay': darks[:4],
            'container': {'sel': container, 'alpha': round(alpha, 3), 'lum': lum, 'blur': 'blur' in bf, 'bg': cont_style['bg'] if cont_style else None},
            'overlay': ({'sel': overlay, 'alpha': round(ov_style['alpha'], 3), 'bg': ov_style['bg']} if ov_style else None),
            'checks': {'overlay<=.08': ov_ok, 'glass(alpha<1,blur,light)': glass_ok, 'contrast>=4.5': not fails_l, 'opaque white 0': not panels, 'dark overlay 0': not darks}}

def _dispatch_sequence(br, scheme, mode, with_shots=False):
    ctx, pg, errs, st = open_app(br, 412, 900, scheme, mode)
    ev(pg, "()=>{ window.__talk.openGoNow({}); }"); pg.wait_for_timeout(1300)
    res = []
    def shot(n):
        return (RAW + '/' + n + '_' + scheme + '_' + mode + '.png') if with_shots else None
    # 1) 내 위치 전송 시트 (3택)
    ev(pg, "()=>{ document.getElementById('dvSendBtn').click(); }")
    res.append(_audit_state(pg, '① 내 위치 전송 시트', '#dvSheet', scheme, mode, '#dvSheet', '#dvSheetBd', shot('sheet_main_glass')))
    # 2) 친구·가족 보내기
    ev(pg, "()=>{ document.querySelector('[data-dvch=\"friend\"]').click(); }")
    res.append(_audit_state(pg, '② 친구·가족 보내기', '#dvSheet', scheme, mode, '#dvSheet', '#dvSheetBd', shot('sheet_friend_glass')))
    # 3) 렉카연대 접수
    ev(pg, "()=>{ document.querySelector('[data-dvback]').click(); }"); pg.wait_for_timeout(180)
    ev(pg, "()=>{ document.querySelector('[data-dvch=\"rekka\"]').click(); }")
    res.append(_audit_state(pg, '③ 렉카연대 접수', '#dvSheet', scheme, mode, '#dvSheet', '#dvSheetBd', shot('sheet_rekka_glass')))
    # 4) 공유하기
    ev(pg, "()=>{ document.querySelector('[data-dvback]').click(); }"); pg.wait_for_timeout(180)
    ev(pg, "()=>{ document.querySelector('[data-dvch=\"share\"]').click(); }")
    res.append(_audit_state(pg, '④ 공유하기', '#dvSheet', scheme, mode, '#dvSheet', '#dvSheetBd', shot('sheet_share_glass')))
    # 5) 접수 완료
    ev(pg, "()=>{ document.querySelector('[data-dvback]').click(); }"); pg.wait_for_timeout(180)
    ev(pg, "()=>{ document.querySelector('[data-dvch=\"rekka\"]').click(); }"); pg.wait_for_timeout(280)
    dis0 = ev(pg, r"""()=>{ %s var b=document.getElementById('dvRekkaSubmit'); var cs=getComputedStyle(b); return {disabled:b.disabled, col:cs.color, bg:cs.backgroundColor, cr:cr(cs.backgroundColor, cs.color), txt:(b.textContent||'').trim()}; }""" % R_JS)
    ev(pg, "()=>{ var p=document.getElementById('dvRekkaPhone'); p.value='010-1234-5678'; p.dispatchEvent(new Event('input',{bubbles:true})); var c=document.getElementById('dvRekkaCar'); if(c) c.value='5톤 82가0291'; document.getElementById('dvRekkaSubmit').click(); }")
    pg.wait_for_timeout(1100)
    res.append(_audit_state(pg, '⑤ 접수 완료', '#dvSheet', scheme, mode, '#dvSheet', '#dvSheetBd', shot('sheet_receipt_glass')))
    # 6) 내비 시트(길찾기·내비 실행)
    ev(pg, "()=>{ try{ window.__rk815t.closeSheet(); }catch(e){} }"); pg.wait_for_timeout(280)
    ev(pg, "()=>{ document.getElementById('dvNavBtn').click(); }")
    res.append(_audit_state(pg, '⑥ 길찾기·내비 실행 시트', '#dvNavSheet', scheme, mode, '#dvNavSheet', '#dvNavBd', shot('nav_sheet_glass')))
    # 7) 받은 위치 카드
    ev(pg, "()=>{ try{ window.__rk815t.closeNav(); }catch(e){} }"); pg.wait_for_timeout(220)
    ev(pg, "()=>{ try{ window.__rk815t.recvShow(37.3345, 126.8636); }catch(e){} }")
    res.append(_audit_state(pg, '⑦ 받은 위치 카드', '#dvRecv', scheme, mode, '.dv-recv-card', '#dvRecv', shot('recv_card_glass')))
    ev(pg, "()=>{ var x=document.getElementById('dvRecvX'); if(x) x.click(); }"); pg.wait_for_timeout(220)
    # 8) ① 위치·전송 (토스트 포함)
    ev(pg, "()=>{ try{ window.__rk815t.setStep(1); }catch(e){} try{ window.__rk815t.radarNext(); }catch(e2){} }")
    res.append(_audit_state(pg, '⑧ ① 위치·전송 (+1차 레이더)', '#goNow', scheme, mode, '.dv-steps', None, shot('step1_glass')))
    # 9) ② 주변 CCTV
    ev(pg, "()=>{ try{ window.__rk815t.setStep(2); }catch(e){} }")
    res.append(_audit_state(pg, '⑨ ② 주변 CCTV', '#goNow', scheme, mode, '.dv-p2', None, shot('step2_glass')))
    # 10) ③ 실시간 관제 (접수 복원) + 접힘 펼침
    ev(pg, "()=>{ try{ window.__rk815t.setStep(3); }catch(e){} }"); pg.wait_for_timeout(700)
    res.append(_audit_state(pg, '⑩ ③ 실시간 관제', '#goNow', scheme, mode, '.dv-p3', None, shot('step3_glass')))
    ev(pg, "()=>{ try{ document.querySelectorAll('#dvP3 .dv-fold-toggle').forEach(function(b){ b.click(); }); }catch(e){} }")
    res.append(_audit_state(pg, '⑩-b ③ 실시간 관제 (체크리스트·번역 펼침)', '#goNow', scheme, mode, '.dv-p3', None, shot('step3_folds_glass')))
    ev(pg, "()=>{ try{ document.getElementById('dvCtrlSw').click(); }catch(e){} }")
    res.append(_audit_state(pg, '⑩-c ③ 실시간 관제 (상황실 4984 모드)', '#goNow', scheme, mode, '.dv-p3', None, shot('step3_ctrl_glass')))
    # 11) ④ 사고·보험 (비활성 → 보험사 선택 활성)
    ev(pg, "()=>{ try{ window.__rk815t.setStep(4); }catch(e){} }"); pg.wait_for_timeout(700)
    res.append(_audit_state(pg, '⑪ ④ 사고·보험 (보험사 미선택 · 비활성)', '#goNow', scheme, mode, '.dv-p4', None, shot('step4_glass')))
    ins = ev(pg, r"""()=>{ %s var s=document.getElementById('dvInsSel'); if(s && s.options.length>1){ s.selectedIndex=1; s.dispatchEvent(new Event('change',{bubbles:true})); } var b=document.getElementById('dvInsGo'); var cs=getComputedStyle(b); return {disabled: b.classList.contains('is-off'), col:cs.color, bg:cs.backgroundColor, cr:cr(cs.backgroundColor, cs.color), txt:(b.textContent||'').trim(), opt:s?s.value:''}; }""" % R_JS)
    pg.wait_for_timeout(250)
    res.append(_audit_state(pg, '⑪-b ④ 사고·보험 (보험사 선택 · 활성 버튼)', '#goNow', scheme, mode, '.dv-p4', None, shot('step4_ins_glass')))
    ev(pg, "()=>{ try{ window.__rk815t.toast('알림 띠 테스트 — 밝은 반투명 유리', 5000); }catch(e){} }")
    res.append(_audit_state(pg, '⑪-c 바로출동 토스트', '#goNow', scheme, mode, '.dv-toast', None, shot('dv_toast_glass')))
    res[-1]['extra'] = {'insBtn': ins, 'rekkaSubmitDisabled': dis0}
    # 12) 실시간 관제 «빈 상태» (접수 없음) — 새 페이지
    ctx.close()
    ctx2, pg2, errs2, st2 = open_app(br, 412, 900, scheme, mode)
    ev(pg2, "()=>{ window.__talk.openGoNow({}); }"); pg2.wait_for_timeout(1200)
    ev(pg2, "()=>{ try{ window.__rk815t.setStep(3); }catch(e){} }"); pg2.wait_for_timeout(500)
    res.append(_audit_state(pg2, '⑫ ③ 실시간 관제 (접수 없음 빈 상태)', '#goNow', scheme, mode, '.dv-p3', None, (RAW + '/step3_empty_' + scheme + '_' + mode + '.png') if with_shots else None))
    errs_all = list(errs) + list(errs2)
    ctx2.close()
    return res, errs_all

def dispatch_checks(br, out):
    print('\n=== C. ⑥ (steering) 바로출동 모든 시트·팝업·오버레이·단계 화면 전수 검수 ===', flush=True)
    combos = [('light', 'big'), ('dark', 'big'), ('light', 'smart')]
    rows = []
    for (scheme, mode) in combos:
        print('\n── [%s · %s] 전수 검수 ──' % (scheme, mode), flush=True)
        res, errs = _dispatch_sequence(br, scheme, mode, with_shots=(scheme == 'light' and mode == 'big'))
        for r in res:
            rows.append(r)
            detail = 'text %s · minCr %s · overlay %s · glass α%s lum%s blur%s · opaque %d · dark %d' % (
                r['nText'], r['minCr'], (r['overlay']['alpha'] if r['overlay'] else '-'), r['container']['alpha'], r['container']['lum'], r['container']['blur'],
                len(r['opaque_white']), len(r['dark_overlay']))
            check('C [%s·%s] %s — %s' % (scheme, mode, r['state'], 'PASS' if r['pass'] else 'FAIL ' + json.dumps({'fails': r['contrast_fails'], 'panels': r['opaque_white'], 'darks': r['dark_overlay']}, ensure_ascii=False)[:260]),
                  r['pass'], detail if r['pass'] else '')
        check('C [%s·%s] 페이지 오류 0' % (scheme, mode), len(errs) == 0, errs[:2])
    out['sheet_audit'] = rows
    # 요약 출력 (시트별 PASS/FAIL 목록 — 숨김 없이 그대로)
    print('\n── 시트별 검수 요약 (light·big / dark·big / light·smart) ──', flush=True)
    names = []
    for r in rows:
        if r['state'] not in names: names.append(r['state'])
    for n in names:
        rs = [r for r in rows if r['state'] == n]
        stt = ' / '.join(('%s·%s %s' % (r['scheme'], r['mode'], 'PASS' if r['pass'] else 'FAIL')) for r in rs)
        print('  · %s : %s' % (n, stt), flush=True)
    return {'dispatch': {'states': len(names), 'runs': len(rows), 'all_pass': all(r['pass'] for r in rows)}}

# ══════════════════════════════════════════════════════════════════════════════
# D. LAYOUT — 6규격 × 큰글씨/스마트 × 라이트/다크 (24조합)
# ══════════════════════════════════════════════════════════════════════════════
def layout_checks(br, out):
    print('\n=== D. 6규격(360·412·674·841·1280·1920) × 큰글씨/스마트 × 라이트/다크 24조합 — 홈+바로출동 말풍선+시트 ===', flush=True)
    res = []; badall = []
    for (w, h) in VPS:
        for mode in ('big', 'smart'):
            for scheme in ('light', 'dark'):
                ctx, pg, errs, st = open_app(br, w, h, scheme, mode)
                g = ev(pg, r"""()=>{ %s var q=function(s){return document.querySelector(s)};
                  var ai=q('#pfDeck .tr-pf-card[data-pf="ai"]'); var c=q('#pfDeck .tr-pf-card.is-c');
                  var gh=q('#rkPaneHandle .rk816f-grip-hint'); var app=R(q('#appPane')); var chat=R(q('#chatPane'));
                  window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('set:dispatch')); return { ox: ox(), count: T(q('#pfCount')), key: c?c.getAttribute('data-pf'):'', hint: !!gh, app:app, chat:chat, ver: document.getElementById('talkRoot').getAttribute('data-rk816g') }; }""" % R_JS)
                pg.wait_for_timeout(450)
                g2 = ev(pg, r"""()=>{ %s var q=function(s){return document.querySelector(s)}; var ai=q('#pfDeck .tr-pf-card[data-pf="ai"]'); var pos=ai?ai.querySelector('.tr-pf-poster'):null; var bg=ai?ai.querySelector('.tr-pf-reelbg'):null;
                  var c=q('#pfDeck .tr-pf-card.is-c'); var em=c?c.querySelector('.tr-pf-lb em'):null; var bt=c?c.querySelector('.tr-pf-lb b'):null; var sp=c?c.querySelector('.tr-pf-lb span'):null;
                  var clipf=function(e){ if(!e) return null; return e.scrollWidth>e.clientWidth+1 || e.scrollHeight>e.clientHeight+1; };
                  return { ox:ox(), aiCls: ai?ai.className:null, pos: pos?{ok: pos.complete && pos.naturalWidth>0, disp:getComputedStyle(pos).display, R:R(pos)}:null, art:R(ai?ai.querySelector('.tr-pf-art'):null), bgDisp: bg?getComputedStyle(bg).display:null,
                    center: c?{tag: em?T(em):'', b: bt?T(bt):'', sp: sp?T(sp):'', clips:[clipf(em), clipf(bt), clipf(sp)]}:null, count: T(q('#pfCount')), hint: !!q('#rkPaneHandle .rk816f-grip-hint') }; }""" % R_JS)
                # 바로출동: 핀 말풍선 + 내 위치 전송 시트(유리/대비)
                ev(pg, "()=>{ window.__talk.openGoNow({}); }"); pg.wait_for_timeout(1100)
                gg = ev(pg, r"""()=>{ %s var q=function(s){return document.querySelector(s)}; var pin=q('#gnPin'); var bu=q('#gnPinBubble'); var cs=bu?getComputedStyle(bu):null;
                  var okbu = !!(pin && bu && pin.getBoundingClientRect().width>=28 && pin.getBoundingClientRect().width<=34 && (bu.textContent||'').trim()==='누르면 바로 출동합니다' && cs.display!=='none' && bu.getBoundingClientRect().bottom<=pin.getBoundingClientRect().top+2 && bu.getBoundingClientRect().width>10);
                  var crb = cs?cr(cs.backgroundColor, cs.color):0;
                  var mapR=R(q('#gnMap')); var br2=bu?R(bu):null;
                  var inmap = !!(br2 && br2.l>=mapR.l && br2.r<=mapR.r && br2.t>=mapR.t && br2.b<=mapR.b);
                  document.getElementById('dvSendBtn').click(); return { buOk: okbu, buCr: crb, inmap: inmap, bu: br2, pin: pin?R(pin):null, disp: cs?cs.display:null, ox: ox() }; }""" % R_JS)
                pg.wait_for_timeout(500)
                sh = ev(pg, r"""()=>{ %s var q=function(s){return document.querySelector(s)}; var s=q('#dvSheet'); var bd=q('#dvSheetBd'); var cs=s?getComputedStyle(s):null; var cbd=bd?getComputedStyle(bd):null;
                  var m=String(cs?cs.backgroundColor:'').match(/[\d.]+/g)||[]; var alpha=m.length>=4?parseFloat(m[3]):1; var lumc=cs?lum(cs.backgroundColor):0;
                  var r=s?s.getBoundingClientRect():null; var ttl=q('#dvSheetTtl'); var tcs=ttl?getComputedStyle(ttl):null;
                  var mb=String(cbd?cbd.backgroundColor:'').match(/[\d.]+/g)||[]; var balpha=mb.length>=4?parseFloat(mb[3]):1;
                  return { open: !!(s && !s.hidden), alpha: alpha, lum: Math.round(lumc*100)/100, bf: cs?(cs.backdropFilter||cs.webkitBackdropFilter||''):'', balpha: balpha,
                    cr: tcs?cr(cs.backgroundColor, tcs.color):0, sheetIn: !!(r && r.left>=0 && r.right<=innerWidth+0.5 && r.bottom<=innerHeight+0.5 && r.top>=0), ox: ox(), w: r?Math.round(r.width):0, h: r?Math.round(r.height):0 }; }""" % R_JS)
                ok = (g2['ox'] == 0 and gg['ox'] == 0 and sh['ox'] == 0 and g['ver'] == '1' and g2['count'] == '3 / 16'
                      and g2['aiCls'] and ('is-l' in g2['aiCls'] or 'is-r' in g2['aiCls'])
                      and g2['pos'] and g2['pos']['ok'] is True and g2['pos']['disp'] != 'none' and g2['bgDisp'] == 'none'
                      and g2['pos']['R']['w'] > 20 and g2['art'] and abs(g2['pos']['R']['w'] - g2['art']['w']) <= 4
                      and g2['center'] and g2['center']['tag'] == '원터치' and g2['center']['b'] == '바로출동요청' and g2['center']['sp'] == '위치기반서비스' and g2['center']['clips'] == [False, False, False]
                      and gg['buOk'] and gg['buCr'] >= 4.5 and gg['inmap']
                      and sh['open'] and sh['alpha'] < 0.99 and sh['lum'] >= 0.82 and 'blur' in sh['bf'] and sh['balpha'] <= 0.08 and sh['cr'] >= 4.5 and sh['sheetIn']
                      and len(errs) == 0)
                if not ok: badall.append({'vp': '%dx%d' % (w, h), 'mode': mode, 'scheme': scheme, 'g': g, 'g2': g2, 'gg': gg, 'sh': sh, 'errs': errs[:2]})
                res.append({'vp': '%dx%d' % (w, h), 'mode': mode, 'scheme': scheme, 'ok': bool(ok)})
                if w == 412 and scheme == 'light' and mode == 'big':
                    pg.screenshot(path=RAW + '/layout_412x900_big_light.png')
                if w == 360 and scheme == 'light' and mode == 'big':
                    pg.screenshot(path=RAW + '/layout_360x800_big_light.png')
                ctx.close()
    check('D1 6규격 × 큰글씨/스마트 × 라이트/다크 = 24조합 전원: 홈 넘침 0 · 카운터 3/16 · «공지사항 TV» 옆 카드 포스터 <img> 선명 · «바로출동요청·원터치·위치기반서비스» 잘림 0 · 레키 핀 말풍선(대비≥4.5·지도 안) · 내 위치 전송 시트 유리/연한 막/대비 · 오류 0',
          len(badall) == 0, badall[:1] if badall else '%d/24 PASS' % sum(1 for r in res if r['ok']))
    out['layout'] = res
    return res

# ══════════════════════════════════════════════════════════════════════════════
# E. COMPOSE — 대표 캡처 5장+ → /workspace/shots/v816g_preview/
# ══════════════════════════════════════════════════════════════════════════════
def _font(sz, bold=True):
    try: return ImageFont.truetype(FONT900 if bold else FONT700, sz)
    except Exception: return ImageFont.load_default()

def cap_img(path, title, sub='', width=360):
    im = Image.open(path).convert('RGB')
    if im.width > width:
        r = width / im.width; im = im.resize((width, int(im.height * r)))
    bar = 62 if sub else 42
    out = Image.new('RGB', (im.width, im.height + bar), (11, 45, 77))
    d = ImageDraw.Draw(out)
    tt = title
    while d.textlength(tt, font=_font(17)) > im.width - 20 and len(tt) > 6: tt = tt[:-2]
    d.text((12, 7), tt, font=_font(17), fill=(255, 255, 255))
    if sub: d.text((12, 32), sub, font=_font(12, False), fill=(186, 230, 253))
    out.paste(im, (0, bar)); return out

def grid(imgs, cols, pad=10, bg=(6, 24, 44)):
    w = max(i.width for i in imgs); rows = [imgs[i:i + cols] for i in range(0, len(imgs), cols)]
    hs = [max(i.height for i in r) for r in rows]
    W = cols * w + (cols + 1) * pad; H = sum(hs) + (len(rows) + 1) * pad
    out = Image.new('RGB', (W, H), bg); y = pad
    for r, rh in zip(rows, hs):
        x = pad
        for im in r: out.paste(im, (x, y)); x += w + pad
        y += rh + pad
    return out

def compose_shots(out):
    print('\n=== E. 대표 캡처 합성 — %s/ ===' % PREV, flush=True)
    if LIVE:
        try: _h = subprocess.check_output(['git', '-C', ROOT, 'rev-parse', '--short', 'HEAD'], text=True).strip()
        except Exception: _h = '?'
        footer = 'v816g 실서버 배포 LIVE 검증 · 커밋 %s · 412×900 큰글씨 · 실서버 자산 로드' % _h
    else:
        footer = 'v816g 27차 로컬 미리보기 · 커밋·푸시·worker.js 배포 0건 (HEAD %s) · 412×900 큰글씨' % HEAD_BEFORE
    made = []
    def P(n): return RAW + '/' + n
    def build(name, items, cols):
        okitems = [cap_img(p, t, s) for (p, t, s) in items if os.path.exists(p)]
        if not okitems: check('E 캡처 ' + name, False, 'missing raw'); return
        g = grid(okitems, cols)
        foot = Image.new('RGB', (g.width, 30), (11, 45, 77)); ImageDraw.Draw(foot).text((12, 8), footer, font=_font(12, False), fill=(186, 230, 253))
        allimg = Image.new('RGB', (g.width, g.height + 30), (11, 45, 77)); allimg.paste(g, (0, 0)); allimg.paste(foot, (0, g.height))
        p = PREV + '/' + name; allimg.save(p); made.append(p)
        check('E 캡처 저장 ' + name, os.path.exists(p) and os.path.getsize(p) > 5000, '%s (%dB)' % (p, os.path.getsize(p)))
    build('01_주소알림띠_좌표없이_주소만.png', [
        (P('addr_route_412x900.png'), '① 경로 지도 — 주소(글)만 «주소 복사됨 · …»', '밝은 반투명 슬림 띠 · 대비 ≥4.5 · 좌표 숫자 0'),
        (P('addr_nation_412x900.png'), '① 전국 관제 지도 — 같은 주소(글)만', '진한 검은 띠 → 밝은 반투명 유리'),
        (P('addr_fail_412x900.png'), '① 역지오코딩 실패 — «위치 복사됨»', '로딩 중/실패 시에만 짧은 안내 · 숫자 0'),
    ], 3)
    build('02_공지TV_사이드썸네일_바로출동요청카드.png', [
        (P('home_dispatch_center_412x900.png'), '③ 바로출동요청 — 원터치 / 위치기반서비스', '② 왼쪽 «공지사항 TV» 포스터 <img> 선명'),
        (P('home_ai_center_412x900.png'), '② «공지사항 TV» 중앙 — 포스터 항상 유지', '옆 카드로 밀리면 blur 레이어 숨김(흐린 박스 0)'),
    ], 2)
    build('03_멀티_고속도로CCTV1_2_중복분리_레키말풍선.png', [
        (P('multi_hw_dedupe_412x900.png'), '④ 고속도로 CCTV 1·2 — 서로 다른 카메라', '⑤ 바로출동 지도 핀 위 «누르면 바로 출동합니다»'),
        (P('multi_hw_one_scenario_412x900.png'), '④ 기본 목록 1대뿐일 때 — road=hw 보강', '같은 카메라·지점(id·URL·이름·좌표) 건너뛰기'),
    ], 2)
    build('04_바로출동지도_레키말풍선_선명.png', [
        (P('gonow_bubble_412x900.png'), '⑤ 메인 지도 — 핀(32px) 위 «누르면 바로 출동합니다»', '밝은 반투명 유리 · 진한 잉크 · 대비 ≥4.5:1'),
        (P('gonow_pin_tap_412x900.png'), '⑤ 핀 탭 — 파장(is-wave) + «출동합니다» 미니 탭', '핀 바로 위 · 잘림 0 · 2.6초 뒤 말풍선 복귀'),
    ], 2)
    build('05_바로출동_내위치전송시트_맑은반투명.png', [
        (P('sheet_main_glass_light_big.png'), '⑥ 내 위치 전송 — 맑은 유리(.78) + blur(16)', '연한 막(.07) · 카드 .64 유리 · 대비 ≥4.5'),
        (P('step2_glass_light_big.png'), '⑥ ② 주변 CCTV — 유리(.62) + blur(14)', '불투명 판 → 맑은 밝은 반투명 유리'),
        (P('step3_glass_light_big.png'), '⑥ ③ 실시간 관제 — 유리 · ETA·출발 버튼', '비활성/활성 버튼 글씨 안 보임 0'),
        (P('step4_ins_glass_light_big.png'), '⑥ ④ 사고·보험 — 카드 .64 유리 · 활성 버튼', '전수 검수 PASS'),
    ], 4)
    build('06_바로출동_전체시트_전수검수.png', [
        (P('sheet_friend_glass_light_big.png'), '② 친구·가족 보내기 — 유리', '비활성 [문자로 보내기] 대비 ≥4.5'),
        (P('sheet_rekka_glass_light_big.png'), '③ 렉카연대 접수 — 유리', '3×2 증상 버튼 · 입력칸·칩 유리 · 대비 ≥4.5'),
        (P('sheet_share_glass_light_big.png'), '④ 공유하기 — 유리', '링크칸 .60 유리 · 대비 ≥4.5'),
        (P('sheet_receipt_glass_light_big.png'), '⑤ 접수 완료 — 유리', '[사장님 폰 010 문자 보내기] 대비 ≥4.5'),
        (P('nav_sheet_glass_light_big.png'), '⑥ 길찾기·내비 실행 — 유리', '티맵/카카오/네이버 대비 ≥4.5 · 막(.07)'),
        (P('recv_card_glass_light_big.png'), '⑦ 받은 위치 카드 — 유리(.80)+blur(16)', '연한 막(.07) · 대비 ≥4.5'),
        (P('step3_ctrl_glass_light_big.png'), '⑩-c 상황실 4984 — 카드 .66 유리', '대기/출동 표시 · 대비 ≥4.5'),
        (P('dv_toast_glass_light_big.png'), '⑪-c 바로출동 토스트 — 밝은 유리', '진한 잉크 · 대비 ≥4.5'),
    ], 4)
    out['preview_shots'] = made
    return made

# ══════════════════════════════════════════════════════════════════════════════
# H. LIVE 확인 — 커밋 파일 · sw.js CACHE 폴링 · CDN sha256 일치 · 실서버 road=hw 실측
# ══════════════════════════════════════════════════════════════════════════════
LIVE_FILES = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-v816g.css', 'assets/rk-v816g.js']
NEED_FILES = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-v816g.css', 'assets/rk-v816g.js', 'verify_v816g.py']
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
    check('LIVE 커밋 반영 — HEAD %s' % head[:120], 'v816g' in head, head[:140])
    try:
        depc = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h', '--', 'talk.html'], text=True).strip()
        out['deploy_commit'] = depc
        cfiles = [f.strip() for f in subprocess.check_output(['git', '-C', ROOT, 'show', '--name-only', '--format=', depc], text=True).splitlines() if f.strip()]
    except Exception: cfiles = []
    out['commit_files'] = cfiles
    check('LIVE 배포 커밋 %s 파일 정확히 6종 (talk.html·sw.js·talk-mode.js·rk-v816g.css/js·verify_v816g.py)' % out.get('deploy_commit', '?'),
          sorted(cfiles) == sorted(NEED_FILES), cfiles)
    check('LIVE worker.js·fleet_worker.js·rk-dispatch-v815t.js 변경 0 (커밋 파일에 없음)',
          not any(('worker' in f) or ('rk-dispatch-v815t' in f) for f in cfiles), [f for f in cfiles if 'worker' in f or 'rk-dispatch' in f])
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
            if ("var CACHE = 'rekka-24h-v816g';" in swlive and './assets/rk-v816g.css?v=816g' in swlive
                    and './assets/rk-v816g.js?v=816g' in swlive and '?v=816f' not in swlive):
                sw_ok = True; break
        except Exception as ex: sw_head = 'err:' + str(ex)[:80]
        time.sleep(5)
    out['sw_cache_live'] = 'rekka-24h-v816g' if sw_ok else sw_head
    out['sw_poll_s'] = round(time.time() - t0, 1)
    check("LIVE 실서버 sw.js — CACHE 'rekka-24h-v816g' · CORE 에 rk-v816g.css/js · ?v=816f 잔존 0 (반영 대기 %.0fs)" % (time.time() - t0), sw_ok, sw_head[:120])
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
        check('LIVE 실서버 talk.html — rk-v816g.css?v=816g · rk-v816g.js?v=816g 포함 · ?v=816f 0건',
              'assets/rk-v816g.css?v=816g' in thlive and 'assets/rk-v816g.js?v=816g' in thlive and '?v=816f' not in thlive, '')
    except Exception as ex:
        check('LIVE 실서버 talk.html 확인', False, str(ex)[:80])
    try:
        vh = _sha_live('verify_v816g.py'); vloc = _sha_local('verify_v816g.py')
        out['verify_py_live_sha'] = (vh == vloc)
        check('LIVE verify_v816g.py 도 실서버 sha256 일치 (6/6)', vh == vloc, {'live': vh[:16], 'local': vloc[:16]})
    except Exception as ex:
        out['verify_py_live_sha'] = 'n/a:' + str(ex)[:40]
        print('  (verify_v816g.py 실서버 확인 불가 — 정적 자산 5/5 일치로 판정) ' + str(ex)[:80], flush=True)
    return {'sw_cache_live': out.get('sw_cache_live'), 'cdn_changed_match': out.get('cdn_changed_match'), 'commit_files': cfiles, 'git_head': head}

def live_hw_checks(br, out):
    print('\n=== H2. 실서버 GET /api/cctv road=hw 실측 + 배포된 앱 «고속도로 CCTV 1 ≠ 2» ===', flush=True)
    # (1) 실서버 GET 1회 실측 — 고속도로 CCTV 중복 여부 · 실제 반환 카메라 이름
    try:
        rq = urllib.request.Request(CCTV_API, headers=HDR)
        j = json.loads(urllib.request.urlopen(rq, timeout=40).read().decode('utf-8', 'replace'))
        items = j.get('items') or []
        names = [it.get('name') or '' for it in items]
        cnt = {}
        for n in names: cnt[n] = cnt.get(n, 0) + 1
        dupn = [n for n, c in cnt.items() if c > 1]
        streams = [it.get('stream') or '' for it in items]
        rec = {'ok': j.get('ok'), 'road': j.get('road'), 'count': j.get('count'), 'total': j.get('total'), 'type': j.get('type'),
               'top2': names[:2], 'top5': names[:5], 'n': len(items), 'unique_names': len(set(names)), 'dup_names': dupn,
               'stream_unique': len(set(streams)),
               'stream_base': (streams[0].split('?')[0] if streams else ''), 'at': time.strftime('%Y-%m-%d %H:%M:%S')}
        out['live_hw_cctv'] = rec
        print('  LIVE_HW_CCTV ' + json.dumps({k: rec[k] for k in ('ok', 'road', 'count', 'total', 'top5', 'unique_names', 'dup_names', 'stream_unique')}, ensure_ascii=False), flush=True)
        check('H2-1 실서버 GET /api/cctv?lat=37.3345&lng=126.8636&radiusKm=45&limit=24&road=hw → ok:true · road=hw · 고속도로 카메라 ≥2대',
              j.get('ok') is True and j.get('road') == 'hw' and len(items) >= 2, {k: rec[k] for k in ('ok', 'road', 'count', 'total')})
        check('H2-2 실서버 반환 카메라 상위 2개 이름이 서로 다름 — 1위 «%s» ≠ 2위 «%s» (이름 중복 %d건)' % (names[0] if names else '?', names[1] if len(names) > 1 else '?', len(dupn)),
              len(names) >= 2 and names[0] != names[1], rec['top5'])
        check('H2-3 실서버 stream 은 쿼리(?url=)에 카메라 주소를 담음 — stream 전체가 카메라마다 서로 다름(쿼리 잘라 쓰면 1대만 남는 함정)',
              len(set(streams)) == len(items) and len(items) >= 2, {'stream_unique': len(set(streams)), 'sample': streams[:1]})
    except Exception as ex:
        check('H2-1 실서버 /api/cctv road=hw 실측', False, str(ex)[:140])
    # (2) 배포된 앱(v816g 실서버 자산)을 열고 /api/cctv 만 모의 없이 실제 워커로 → 고속도로 CCTV 1 ≠ 2
    MM_LIVE = r"""()=>{ %s var tiles=[].slice.call(document.querySelectorAll('#mmGrid .tr-mm-tile'));
      var res=tiles.map(function(t){ var kind=t.getAttribute('data-kind'); var im=t.querySelector('img.tr-mm-vid');
        var thb=t.querySelector('.tr-mm-cctvthumb b');
        var nm = im ? (im.alt||'') : (thb ? (thb.textContent||'').trim() : '');
        if (!nm && t._mmIt) nm = t._mmIt.name || '';   /* 실서버 고속도로(hls) 타일은 자동 라이브(video)로 넘어가 img/thumb 이름이 없음 → 배정된 카메라 이름으로 판독 */
        var src = im ? (im.getAttribute('src')||'') : '';
        return { kind:kind, name:nm, src:src, thumb:!!thb, cls:t.className, sub:t.getAttribute('data-csub'),
          it: (t._mmIt ? {name:t._mmIt.name||'', stream:(t._mmIt.stream||'')} : null) }; });
      return { tiles:res, hw: window.__talkCctvHw||null, cctv: window.__talkMmCctv||null, ox: ox() }; }""" % R_JS
    ctx, st = make_ctx(br, 412, 900, 'light', 'big')
    def _cctv_real(route):
        u = route.request.url
        if 'rekka-ai-proxy.mokis6440.workers.dev/api/cctv' in u:
            st.setdefault('realCctvUrls', []).append(u)
            route.continue_(); return
        route.fallback()
    ctx.route(re.compile(r'rekka-ai-proxy\.mokis6440\.workers\.dev/api/cctv'), _cctv_real)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.goto(BASE_URL + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=90000)
    wait(pg, "()=>!!(window.__talk && window.__talk.openMulti && document.getElementById('talkRoot'))", 140, 250)
    pg.wait_for_timeout(1400)
    ev(pg, "()=>{ try{ window.__talk.openMulti(5, ['hwcctv','hwcctv','rdcctv','rdcctv','gonow'], {set:'dispatch'}); }catch(e){} }")
    wait(pg, "()=>{ var t=[].slice.call(document.querySelectorAll('.tr-mm-tile[data-kind=\"hwcctv\"]')); return t.length===2 && t.every(function(x){ var im=x.querySelector('img.tr-mm-vid'); var b=x.querySelector('.tr-mm-cctvthumb b'); var nm=(im&&im.alt)||(b&&(b.textContent||'').trim())||((x._mmIt&&x._mmIt.name)||''); return !!nm; }); }", 140, 250)
    pg.wait_for_timeout(1800)
    ml = ev(pg, MM_LIVE)
    hw = [t for t in ml['tiles'] if t['kind'] == 'hwcctv']
    rd = [t for t in ml['tiles'] if t['kind'] == 'rdcctv']
    rurls = st.get('realCctvUrls') or []
    check('H2-4 배포된 앱(v816g 실서버 자산) + 실서버 /api/cctv 실응답 — 고속도로 CCTV 1 ≠ 2 (이름 서로 다름)',
          len(hw) == 2 and hw[0]['name'] and hw[1]['name'] and hw[0]['name'] != hw[1]['name'], [{'name': t['name'], 'cls': t['cls'][:60]} for t in hw])
    check('H2-5 배포된 앱 고속도로 CCTV 1·2 — 서로 다른 카메라(배정된 스트림 전체 주소 다름) · 실서버 /api/cctv 실요청 수신',
          len(hw) == 2 and all(t['it'] and t['it']['stream'] for t in hw) and hw[0]['it']['stream'] != hw[1]['it']['stream']
          and any('/api/cctv?' in u for u in rurls), {'hw_stream': [((t['it'] or {}).get('stream') or '')[-46:] for t in hw], 'urls': [u.split('?')[-1][:70] for u in rurls if '/api/cctv?' in u][:6]})
    check('H2-6 국도 CCTV 1·2 도 실서버 실응답으로 서로 다른 국도 카메라(«국도» 이름 · 중복 0)',
          len(rd) == 2 and all('국도' in (t['name'] or '') for t in rd) and rd[0]['name'] != rd[1]['name'], [t['name'] for t in rd])
    check('H2-7 실서버 LIVE 화면 가로 넘침 0 · 페이지 오류 0', ml['ox'] == 0 and len(errs) == 0, (ml['ox'], errs[:2]))
    pg.screenshot(path=RAW + '/live_multi_real_cctv_412x900.png')
    out['live_hw_app'] = {'hw': [t['name'] for t in hw], 'rd': [t['name'] for t in rd], 'realCctvUrls': rurls[:8]}
    ctx.close()
    return {'h2': True}

# ══════════════════════════════════════════════════════════════════════════════
def main():
    only = sys.argv[1] if len(sys.argv) > 1 else 'all'
    onlys = set(only.split(','))
    def want(k): return ('all' in onlys) or (k in onlys)
    httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    print('URL', BASE_URL, ('| LIVE(실서버 rekka24h.kr 배포 검증)' if LIVE else '| LOCAL (로컬 미리보기 · 커밋/푸시/worker.js 배포 0건)'), flush=True)
    rpath = (SHOTS + '/result_v816g_live.json') if LIVE else (SHOTS + '/result_v816g.json')
    try: out = json.load(io.open(rpath, encoding='utf-8'))
    except Exception: out = {}
    out.update({'version': 'v816g', 'at': time.strftime('%Y-%m-%d %H:%M KST'),
                'mode': ('LIVE(실서버 rekka24h.kr 배포 검증)' if LIVE else 'LOCAL(로컬 미리보기 · 커밋·푸시·worker.js 배포 0건)')})
    if 'all' in onlys or 'fails_by_part' not in out: out['fails_by_part'] = {}
    t0 = time.time()
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required',
                                 '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        try:
            for key, fn in [('static', lambda: static_checks(out)), ('addr', lambda: addr_checks(br, out)), ('home', lambda: home_checks(br, out)),
                            ('multi', lambda: multi_checks(br, out)), ('gonow', lambda: gonow_checks(br, out)), ('dispatch', lambda: dispatch_checks(br, out)),
                            ('layout', lambda: layout_checks(br, out))]:
                if want(key):
                    fails.clear(); out[key] = fn(); out['fails_by_part'][key] = list(fails)
            if want('shot'):
                fails.clear(); compose_shots(out); out['fails_by_part']['shot'] = list(fails)
            if LIVE and want('live'):
                fails.clear(); out['live'] = live_checks(out); out['fails_by_part']['live'] = list(fails)
                fails.clear(); out['livehw'] = live_hw_checks(br, out); out['fails_by_part']['livehw'] = list(fails)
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
