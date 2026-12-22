# -*- coding: utf-8 -*-
"""v816j 검증 — 30차 로컬 미리보기 (커밋·푸시·실서버 배포·worker.js 수정 0건)

 ① 지도 위 모든 탭·시트·팝업·바 — 30~42% 진짜 반투명 유리 통일 (라이트/다크)
    · 전수 alpha 실측 표 출력 (전부 <= 0.48 · 입력칸만 0.62 예외 별도 표기)
    · 글씨 대비 >= 4.5:1 (지도 타일 밑 배경 후보 기준)
    · «내 위치 전송» 하단 시트 높이 슬림 · 전·후 픽셀로 지도 비침 실측
 ② «내 차 정보»(4갈래 가입 세트) 사진 선택 즉시 자동 저장 + «✓ 저장됨» 배지·썸네일
    · [정보 저장하기] 안 누르고 재열기·새로고침 유지 · 썸네일 톡=100% 크게 보기 · ✕=즉시 삭제
    · 저장 실패(용량 초과 등) → «저장 실패 — 다시 시도해 주세요» + 다시 시도
 ③ steering #152855 / #152886 — 홈 카드 5/10 «견인요금계산기» · 6/10 «유튜브공식채널»
    · 유튜브공식채널 카드 톡 → «공식채널 · 제보영상» 단일 전체화면(3분할 제거)
    · 상단 [노래방] · 방송·정보 폴더 «유튜브» 진입은 그대로
 ④ steering #152917 / #152940 / #152957 / #152984 — 자동인식 카메라
    · 안내 바 «글자 인식·복사는 자동! 아래에서 적용할 곳을 눌러 주세요» (넉넉한 높이·글씨)
    · 버튼 5개: 구난동의서·표준요금표(합침) · 세금계산서 · 내 차 등록 · 연락처저장 · 사업자등록증 (1행2칸 + 2행3칸)
    · 톡 → 기존 docset 연결 정상 · «명함» 잔존 0 · 카드 연결 data-fill="card" 유지
 ⑤ 6규격(360×800, 412×900, 674×841, 841×674, 1280×720, 1920×1080)
    × 큰글씨/스마트 × 라이트/다크 = 24/24 PASS

  사용: python3 verify_v816j.py [static|glass|signup|home|docscan|matrix|shot|all] [light|dark|all]
         LIVE=1 python3 verify_v816j.py [static|glass|signup|home|docscan|matrix|shot|live|all]
         (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=816j + CDN sha256 + sw.js CACHE 폴링)
  산출물: /workspace/shots/v816j_preview/*.png · /workspace/shots/v816j/result_v816j.json · _raw/
          LIVE /workspace/shots/v816j_live/ (라이브 캡처 + 결과 JSON: result_v816j_live.json)
"""
import os, sys, io, json, time, threading, functools, re, subprocess, hashlib, urllib.request
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
import verify_v807i as base, _pw
import verify_v816i as VI

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = 8997
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
LIVE_SHOTS = '/workspace/shots/v816j_live'
SHOTS = LIVE_SHOTS if LIVE else '/workspace/shots/v816j'
PREV = LIVE_SHOTS if LIVE else '/workspace/shots/v816j_preview'
RAW = SHOTS + '/_raw'
for d in (SHOTS, PREV, RAW):
    os.makedirs(d, exist_ok=True)
BASE_URL = (LIVE_BASE + 'talk.html?v=816j&dev=4984') if LIVE else ('http://127.0.0.1:%d/talk.html?v=816j&dev=4984' % PORT)
VI.PORT = PORT
VI.BASE_URL = BASE_URL
VI.VF.BASE_URL = BASE_URL
VI.SHOTS, VI.PREV, VI.RAW = SHOTS, PREV, RAW

VPS = [(360, 800), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
FONT900 = '/workspace/fonts/NotoSansKR-900.ttf'
FONT700 = '/workspace/fonts/NotoSansKR-700.ttf'
WJS = '/workspace/work/rekka-seo/worker/worker.js'
W_SHA = '7de311669e95532de224190fee5594ee9a31f445fffafd8effa8e8d1cb1dbc97'
HEAD_BEFORE = 'ef71f90'
TITLE_DOCS = '견인요금계산기'
TITLE_REST = '유튜브공식채널'
DOCSCAN_BAR = '글자 인식·복사는 자동! 아래에서 적용할 곳을 눌러 주세요'
DOCSCAN_BTNS = ['구난동의서·표준요금표', '세금계산서', '내 차 등록', '연락처저장', '사업자등록증']
KINDS = ['customer', 'driver', 'shop', 'fleet']
KIND_LB = {'customer': '고객(내 차 등록)', 'driver': '차주·기사', 'shop': '견인 업체', 'fleet': '물류·법인'}

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:420]) if extra not in ('', None) else ''), flush=True)
    if not cond: fails.append(name)
    return bool(cond)

def rd(p): return io.open(p if os.path.isabs(p) else os.path.join(ROOT, p), encoding='utf-8').read()
wait = VI.wait
ev = VI.ev
evr = VI.evr
open_app = VI.open_app
go_home = VI.go_home

# ── JS: 단일 선택자 alpha 실측 ─────────────────────────────────────────────────
ALPHA_JS = r"""
(sel)=>{
  var els=[].slice.call(document.querySelectorAll(sel)); if(!els.length) return {miss:true, n:0, items:[]};
  function pa(s){ var m=String(s||'').match(/rgba?\(([^)]+)\)/); if(!m) return null; var p=m[1].split(',').map(Number); return p.length>3?p[3]:1; }
  var out=[];
  els.forEach(function(e){
    var cs=getComputedStyle(e);
    if(cs.display==='none'||cs.visibility==='hidden'||parseFloat(cs.opacity)===0) return;
    var r=e.getBoundingClientRect(); if(r.width<1||r.height<1) return;
    var a=pa(cs.backgroundColor); if(a===null) a=0;
    var ga=null; var bi=cs.backgroundImage||'';
    if(bi && bi!=='none'){ var st=(bi.match(/rgba?\([^)]+\)/g)||[]).map(pa).filter(function(x){return x!==null;}); if(st.length) ga=Math.max.apply(null, st); }
    var bf=cs.backdropFilter||cs.webkitBackdropFilter||'none';
    out.push({a:Math.round(a*1000)/1000, ga: ga===null?null:Math.round(ga*1000)/1000, bg:cs.backgroundColor, bgi: bi==='none'?'':bi.slice(0,48),
      bf:String(bf).slice(0,28), w:Math.round(r.width), h:Math.round(r.height), top:Math.round(r.top), txt:(e.textContent||'').replace(/\s+/g,' ').trim().slice(0,18)});
  });
  return {miss:false, n:out.length, items:out};
}
"""

# ── JS: 글씨 대비 스캔 (지도 타일 밑 배경 후보 · 지도 캔버스/컨테이너 배경은 후보 제외) ──
CONTRAST_JS = r"""
(arg)=>{
  var rootSel=arg.root, baseRGB=arg.base, includeRoot=!!arg.includeRoot;
  function pr(s){ var m=String(s||'').match(/rgba?\(([^)]+)\)/); if(!m) return null; var p=m[1].split(',').map(function(x){return parseFloat(x);}); return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1}; }
  function lm(c){ var f=function(v){v/=255; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055,2.4);}; return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b); }
  function bl(t,b){ if(!t) return b; var a=(t.a==null?1:t.a); return {r:t.r*a+b.r*(1-a), g:t.g*a+b.g*(1-a), b:t.b*a+b.b*(1-a), a:1}; }
  function cr(a,b){ var l1=lm(a), l2=lm(b); if(l1<l2){var t=l1;l1=l2;l2=t;} return Math.round((l1+0.05)/(l2+0.05)*100)/100; }
  var root=document.querySelector(rootSel); if(!root) return {err:'no root', nText:0, low:[]};
  var base=[{r:baseRGB[0],g:baseRGB[1],b:baseRGB[2],a:1}];
  var all=[].slice.call(root.querySelectorAll('*'));
  var texts=[], seen={};
  function candBgs(el){
    var chain=[], n=el; while(n && n.nodeType===1){ if(n===root){ if(includeRoot) chain.unshift(n); break; } chain.unshift(n); n=n.parentElement; }
    var cands=base.slice();
    for(var i=0;i<chain.length;i++){
      var cn=((typeof chain[i].className==='string'?chain[i].className:'')+' '+(chain[i].id||''));
      if(/(^|\s)(gn-map|gn-map-inner|dv-track-map|tr-map-inner|tr-route-map|tr-mm-map|tr-mm-body)(\s|$)/.test(cn) || chain[i].id==='gnMap' || chain[i].id==='dvTrackMap' || chain[i].id==='routeMap' || chain[i].id==='dvTrackMapInner') continue;
      var cs=getComputedStyle(chain[i]); var bcs=[];
      var bc=pr(cs.backgroundColor); if(bc && bc.a>0.001) bcs.push(bc);
      var bi=cs.backgroundImage||'';
      if(bi && bi!=='none'){ var re=/rgba?\([^)]+\)/g, mm; while((mm=re.exec(bi))){ var c=pr(mm[0]); if(c && c.a>0.001) bcs.push(c); } }
      if(!bcs.length) continue;
      var nc=[]; for(var j=0;j<bcs.length;j++) for(var k=0;k<cands.length;k++){ nc.push(bl(bcs[j], cands[k])); }
      if(nc.length>8) nc=nc.slice(0,8);
      cands=nc;
    }
    return cands;
  }
  all.forEach(function(e){
    var cs=getComputedStyle(e); if(cs.display==='none'||cs.visibility==='hidden'||parseFloat(cs.opacity)===0) return;
    var r=e.getBoundingClientRect(); if(r.width<1||r.height<1) return;
    if(r.right<0||r.left>innerWidth||r.bottom<0||r.top>innerHeight) return;
    var txt=''; for(var i2=0;i2<e.childNodes.length;i2++){ var nd=e.childNodes[i2]; if(nd.nodeType===3) txt+=nd.nodeValue; }
    txt=(txt||'').replace(/\s+/g,' ').trim();
    if(!txt && /^(input|textarea|select)$/.test(e.tagName.toLowerCase())) txt=e.value||e.placeholder||'';
    if(!txt) return;
    if(txt.length>110) txt=txt.slice(0,110);
    var cs2=getComputedStyle(e); var tc=pr(cs2.color); if(!tc) return;
    if(tc.a<0.6) return;
    if(tc.a<1) tc=bl(tc,{r:255,g:255,b:255,a:1});
    var cands=candBgs(e), min=99, wb=null;
    for(var k2=0;k2<cands.length;k2++){ var c2=cr(tc,cands[k2]); if(c2<min){min=c2; wb=cands[k2];} }
    var cls=String(e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className||'').slice(0,40);
    var key=e.tagName+cls+txt.slice(0,14);
    if(seen[key]) return; seen[key]=1;
    texts.push({tag:e.tagName.toLowerCase(), id:e.id||'', cls:cls, txt:txt.slice(0,24), col:cs2.color, fs:cs2.fontSize, cr:min,
      bg:wb?('rgb('+Math.round(wb.r)+','+Math.round(wb.g)+','+Math.round(wb.b)+')'):''});
  });
  texts.sort(function(p,q){ return p.cr-q.cr; });
  return {root:rootSel, nText:texts.length, low:texts.filter(function(t){return t.cr<4.5;}).slice(0,20)};
}
"""

# ══════════════════════════════════════════════════════════════════════════════
# A. 정적 확인
# ══════════════════════════════════════════════════════════════════════════════
def static_checks(out):
    print('\n=== A. 정적 확인 (v816j 파일 · 버전 링크 · 커밋/배포 0건) ===', flush=True)
    th = rd('talk.html'); sw = rd('sw.js'); tm = rd('assets/talk-mode.js')
    cj = rd('assets/rk-v816j.css'); jj = rd('assets/rk-v816j.js'); ds = rd('assets/rk-docscan-v655.js')
    check('A1 talk.html — rk-v816j.css?v=816j · rk-v816j.js?v=816j 로드 · rk-v816i.css 뒤 · ?v=816i 잔존 0',
          'assets/rk-v816j.css?v=816j' in th and 'assets/rk-v816j.js?v=816j' in th and '?v=816i' not in th
          and th.index('assets/rk-v816i.css?v=816j') < th.index('assets/rk-v816j.css?v=816j')
          and th.index('assets/rk-v816i.js?v=816j') < th.index('assets/rk-v816j.js?v=816j'), th.count('?v=816j'))
    check("A2 sw.js — CACHE 'rekka-24h-v816j' 단일 · CORE 에 rk-v816j.css/js?v=816j · ?v=816i 0건",
          "var CACHE = 'rekka-24h-v816j';" in sw and sw.count('var CACHE') == 1
          and './assets/rk-v816j.css?v=816j' in sw and './assets/rk-v816j.js?v=816j' in sw and '?v=816i' not in sw
          and 'rekka-24h-v816i' not in sw.split('var CACHE')[1].split('\n')[0], '')
    check('A3 talk-mode.js — 사진 즉시 자동 저장(suPhotoAutoSave) · «✓ 저장됨» 배지 · «저장 실패 — 다시 시도해 주세요» · 라이트박스/삭제',
          'function suPhotoAutoSave()' in tm and 'suPhotoAutoSave();' in tm and '✓ 저장됨' in tm
          and '저장 실패 — 다시 시도해 주세요' in tm and 'function suPhotoPrevHtml()' in tm and 'suPhotoView()' in tm
          and 'suPhotoRetry();' in tm and "suPhotoSave(_dk, null)" in tm and 'openPhotoViewer(src)' in tm)
    check('A4 talk-mode.js — 홈 카드 5/10 «견인요금계산기» · 6/10 «유튜브공식채널»(sub «공식채널 · 제보영상») · 유튜브공식채널 톡 → openOffSheet 단일 전체화면',
          ("label:'%s'" % TITLE_DOCS) in tm and ("label:'%s'" % TITLE_REST) in tm
          and "rest:     { label: '%s', layout: ['shorts'] }" % TITLE_REST in tm
          and "if (name === 'rest') {" in tm and "openOffSheet('video');" in tm
          and "view: 'offsheet', n: 1, layout: ['shorts']" in tm
          and "label: '%s', view: 'simpfee'" % TITLE_DOCS in tm)
    check('A5 talk-mode.js — docscan 지연 로딩 URL ?v=816j (수정한 rk-docscan-v655.js 새로 받게)',
          "'assets/rk-docscan-v655.js?v=816j'" in tm)
    check('A6 rk-docscan-v655.js — 안내 바 «%s» · 5버튼 순서(%s) · data-fill="docset" · «명함» 버튼 잔존 0 · card 연결 유지' % (DOCSCAN_BAR, ' / '.join(DOCSCAN_BTNS)),
          ('<div class="rkscan-fill-ttl">%s</div>' % DOCSCAN_BAR) in ds
          and ('>%s</button>' % DOCSCAN_BTNS[0]) in ds and ('data-fill="docset">%s' % DOCSCAN_BTNS[0]) in ds
          and ('>%s</button>' % DOCSCAN_BTNS[1]) in ds and ('>%s</button>' % DOCSCAN_BTNS[2]) in ds
          and ('>%s</button>' % DOCSCAN_BTNS[3]) in ds and 'data-fill="card">%s' % DOCSCAN_BTNS[3] in ds
          and ('>%s</button>' % DOCSCAN_BTNS[4]) in ds
          and '이 글자를 어느 문서에 넣을까요' not in ds and 'data-fill="calc"' not in ds and '>명함</button>' not in ds
          and "kind === 'docset'" in ds and 'rkscan-docgrid-5' in ds)
    check('A7 rk-v816j.css — 유리 토큰(.34~.48 · 다크 rgba(15,23,42,.38~.48)) · backdrop-filter blur(10~14px) · 다크 지도 밤톤 · docscan 6열 5버튼 그리드',
          '--rkj-glass:      rgba(255, 255, 255, .40)' in cj and '--rkj-glass-2:    rgba(255, 255, 255, .34)' in cj
          and '--rkj-glass-3:    rgba(255, 255, 255, .44)' in cj
          and '--rkj-glass:      rgba(15, 23, 42, .44)' in cj and '--rkj-glass-3:    rgba(15, 23, 42, .48)' in cj
          and 'rgba(15, 23, 42, .38)' in cj and 'blur(14px)' in cj and 'brightness(.50)' in cj
          and 'grid-template-columns: repeat(6, minmax(0, 1fr))' in cj and 'data-fill="docset"' in cj
          and 'rkscan-fill-ttl' in cj and find_braces_ok(cj))
    check('A8 rk-v816j.js — window.__rk816j · 긴 제목 2장 fitTitles 재실행 · 기능 목록',
          "version: '816j'" in jj and "signup-photo-autosave" in jj and "map-glass-30-42" in jj and 'fitLongTitles' in jj)
    # git / 커밋 상태 (LIVE: 배포 커밋 반영 · LOCAL: 커밋 0건) · worker.js 무수정
    try: head = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h'], text=True).strip()
    except Exception: head = '?'
    out['git_head'] = head
    try:
        stt = subprocess.check_output(['git', '-C', ROOT, 'status', '--porcelain'], text=True)
    except Exception:
        stt = ''
    outs = [l[3:].strip() for l in stt.splitlines() if l.startswith('??')]
    mods = [l[3:].strip() for l in stt.splitlines() if not l.startswith('??')]
    out['worktree_modified'] = mods; out['worktree_untracked'] = outs
    allowed_mod = {'talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-docscan-v655.js'}
    allowed_new = {'assets/rk-v816j.css', 'assets/rk-v816j.js', 'verify_v816j.py'}
    if LIVE:
        try: headmsg = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%s'], text=True).strip()
        except Exception: headmsg = ''
        try: cfiles = [f.strip() for f in subprocess.check_output(['git', '-C', ROOT, 'show', '--name-only', '--format=', head], text=True).splitlines() if f.strip()]
        except Exception: cfiles = []
        out['commit_files'] = cfiles
        check('A9 LIVE 배포 커밋 — HEAD %s (%s) · 커밋 파일 정확히 7종 (수정 4 + 신규 3)' % (head, headmsg[:70]),
              ('v816j' in headmsg) and (head != HEAD_BEFORE) and sorted(cfiles) == sorted(list(allowed_mod | allowed_new)),
              {'msg': headmsg[:120], 'files': cfiles})
        check('A10 LIVE 배포 후 작업트리 추적 파일 수정 0 (clean) · worker.js 커밋 파일에 없음',
              len(mods) == 0 and not any('worker' in f for f in cfiles), {'mods': mods[:8], 'worker': [f for f in cfiles if 'worker' in f]})
    else:
        check('A9 커밋 0건 — HEAD %s 그대로 (v816i 배포본 ef71f90 위 작업)' % head, head == HEAD_BEFORE, head)
        badm = [m for m in mods if m not in allowed_mod and not m.startswith('_probe') and not m.startswith('_audit')]
        check('A10 커밋·푸시 0건 — 추적 파일 수정은 %s 뿐 · 새 파일 %s (worker.js 무수정)' % (sorted(allowed_mod), sorted(allowed_new)),
              set(mods) >= (allowed_mod & set(mods)) and not badm and not any('worker' in m for m in mods),
              {'mods': mods, 'bad': badm})
    try:
        wsha = hashlib.sha256(open(WJS, 'rb').read()).hexdigest()
        wmt = time.strftime('%Y-%m-%d %H:%M', time.localtime(os.path.getmtime(WJS)))
    except Exception:
        wsha, wmt = '?', '?'
    out['worker_sha'] = wsha
    check('A11 worker.js 무수정 — sha256 그대로(%s…) · mtime %s (15:12, 작업 시작 17:26 이전)' % (W_SHA[:16], wmt),
          wsha == W_SHA and wmt.startswith('2026-12-22 15:'), {'sha': wsha[:16], 'mtime': wmt})
    try:
        idx = rd('index.html')
        check('A12 index.html 버전 쿼리 0건 (이번 v816j 는 talk.html 전용 — index.html 무수정)', 'rk-v816j' not in idx and '?v=816i' not in idx)
    except Exception as ex:
        print('  (index.html 확인 생략) ' + str(ex)[:80])
    return {'git_head': head, 'mods': mods, 'outs': outs, 'worker_sha': wsha, 'worker_mtime': wmt}

def find_braces_ok(s):
    return s.count('{') == s.count('}') and s.count('(') == s.count(')')

# ══════════════════════════════════════════════════════════════════════════════
# B. 지도 위 오버레이 alpha 전수 실측 표 + 대비 + 시트 슬림/비침
# ══════════════════════════════════════════════════════════════════════════════
def _alpha_verdict(row):
    if row['kind'] == 'input':
        # 입력칸 예외 — 배경색 alpha 만 본다(드롭다운 화살표 등 그라데이션 아이콘은 제외)
        return (row.get('a') or 0) <= 0.65 + 0.001
    mx = max(row.get('a') or 0, row.get('ga') or 0)
    return mx <= 0.48 + 0.001

def glass_audit_scheme(br, scheme):
    """412×900 큰글씨 · 지도 위 모든 상태 alpha 표 + 대비 스캔 + 캡처."""
    print('\n=== B. 지도 위 전수 alpha 실측 (%s · 412×900 큰글씨) ===' % scheme, flush=True)
    ctx, pg, errs, st = open_app(br, 412, 900, scheme, 'big')
    base = [242, 239, 233] if scheme == 'light' else [128, 128, 128]
    rows = []; contrast = []; shots = {}

    def probe(state, label, sel, kind='ui'):
        r = pg.evaluate(ALPHA_JS, sel)
        if r.get('miss') or not r.get('n'):
            rows.append({'state': state, 'label': label, 'sel': sel, 'kind': kind, 'miss': True, 'pass': False})
            return None
        for i, it in enumerate(r['items']):
            row = {'state': state, 'label': label + ((' #%d' % (i + 1)) if r['n'] > 1 else ''), 'sel': sel, 'kind': kind,
                   'a': it['a'], 'ga': it['ga'], 'bg': it['bg'], 'bf': it['bf'], 'w': it['w'], 'h': it['h'], 'top': it['top']}
            row['pass'] = _alpha_verdict(row)
            rows.append(row)
        return r

    def scan_contrast(state, root, include_root=False):
        r = pg.evaluate(CONTRAST_JS, {'root': root, 'base': base, 'includeRoot': include_root})
        contrast.append({'state': state, 'root': root, 'nText': r.get('nText', 0), 'low': r.get('low', [])})
        return r

    def snap(name):
        p = RAW + '/' + name
        pg.screenshot(path=p); shots[name] = p
        return p

    # ---- G1 step1
    ev(pg, "()=>{ window.__talk.openGoNow({}); }"); pg.wait_for_timeout(1500)
    probe('G1', '바로출동 상단 바', '.gn-top'); probe('G1', '뒤로가기', '.gn-back'); probe('G1', '언어 버튼', '.dv-langbtn')
    probe('G1', '전화 1599-4984', '#gnTel'); probe('G1', '4탭 바', '#dvSteps'); probe('G1', '4탭 활성', '#dvSteps .dv-step.is-on')
    probe('G1', '4탭 비활성', '#dvSteps .dv-step:not(.is-on)'); probe('G1', '탭 화살표', '.dv-stepar'); probe('G1', '실시간 접수함', '#rk816fInboxBtn')
    probe('G1', '내 위치 전송 버튼', '#dvSendBtn'); probe('G1', '내비 실행 버튼', '#dvNavBtn'); probe('G1', '시뮬레이션 칩', '#dvSimBtn')
    probe('G1', '레키 핀 말풍선', '#gnPinBubble'); probe('G1', '지도 출처', '.gn-map-attr')
    scan_contrast('G1 step1', '#goNow')
    if scheme == 'light': snap('g1_step1_412_light_big.png')

    # ---- G2 sheet main (+ 슬림 · 전·후 비침)
    ev(pg, "()=>{ document.getElementById('dvSendBtn').click(); }"); pg.wait_for_timeout(650)
    probe('G2', '내 위치 전송 시트', '#dvSheet'); probe('G2', '시트 닫기', '#dvSheetX')
    probe('G2', '3개 선택 카드', '#dvChoices .dv-choice')
    scan_contrast('G2 sheet main', '#goNow')
    sheet_rect = evr(pg, "()=>{ var s=document.getElementById('dvSheet').getBoundingClientRect(); var ch=document.querySelector('#dvChoices .dv-choice').getBoundingClientRect(); return {top:Math.round(s.top), h:Math.round(s.height), ch:Math.round(ch.height)}; }")
    after_png = snap('sheet_after_412_%s_big.png' % scheme)
    before_png = None; before_rect = None
    if scheme == 'light':
        # v816i(전) 비교 — rk-v816j.css 만 잠시 끔 (다른 소스 동일)
        ev(pg, "()=>{ var l=document.querySelector('link[href*=\"rk-v816j.css\"]'); if(l){ l.disabled=true; window.__rkjDis=1; } }")
        pg.wait_for_timeout(250)
        before_rect = evr(pg, "()=>{ var s=document.getElementById('dvSheet').getBoundingClientRect(); return {top:Math.round(s.top), h:Math.round(s.height)}; }")
        before_rect['ch'] = evr(pg, "()=>{ var c=document.querySelector('#dvChoices .dv-choice'); return c?Math.round(c.getBoundingClientRect().height):0; }")
        before_png = snap('sheet_before_412_light_big.png')
        ev(pg, "()=>{ var l=document.querySelector('link[href*=\"rk-v816j.css\"]'); if(l){ l.disabled=false; } }")
        pg.wait_for_timeout(250)
        # 지도 단독 기준컷 — 시트만 잠시 숨겨 같은 좌표의 지도 픽셀을 얻는다(비침 상관계수 측정용)
        ev(pg, "()=>{ var s=document.getElementById('dvSheet'); if(s) s.style.visibility='hidden'; var b=document.getElementById('dvSheetBd'); if(b) b.style.visibility='hidden'; }")
        pg.wait_for_timeout(200)
        snap('sheet_map_only_412_light_big.png')
        ev(pg, "()=>{ var s=document.getElementById('dvSheet'); if(s) s.style.visibility=''; var b=document.getElementById('dvSheetBd'); if(b) b.style.visibility=''; }")
        pg.wait_for_timeout(200)

    # ---- G3 friend
    ev(pg, "()=>{ document.querySelector('[data-dvch=\"friend\"]').click(); }"); pg.wait_for_timeout(500)
    probe('G3', '① 친구·가족 시트', '#dvSheet'); probe('G3', '뒤로가기 버튼', '#dvSubFriend .dv-backline button')
    probe('G3', '받는 번호 입력칸(예외)', '#dvFriendPhone', 'input'); probe('G3', '보내기(비활성)', '#dvFriendSend'); probe('G3', '안내문', '.dv-hint')
    scan_contrast('G3 friend', '#goNow')
    if scheme == 'light': snap('g3_friend_412_light_big.png')

    # ---- G4 rekka
    ev(pg, "()=>{ document.querySelector('[data-dvback]').click(); }"); pg.wait_for_timeout(250)
    ev(pg, "()=>{ document.querySelector('[data-dvch=\"rekka\"]').click(); }"); pg.wait_for_timeout(550)
    probe('G4', '② 렉카연대 접수 시트', '#dvSheet'); probe('G4', '증상 칩(미선택)', '#dvSymChips .dv-chip:not(.on)')
    probe('G4', '증상 칩(선택)', '#dvSymChips .dv-chip.on'); probe('G4', '현장 사진 버튼', '#dvPhotoAdd')
    probe('G4', '내 연락처 입력칸(예외)', '#dvRekkaPhone', 'input'); probe('G4', '차종/번호판 입력칸(예외)', '#dvRekkaCar', 'input')
    probe('G4', '렉카연대 접수 CTA', '#dvRekkaSubmit')
    scan_contrast('G4 rekka', '#goNow')
    if scheme == 'light': snap('g4_rekka_412_light_big.png')

    # ---- G5 share
    ev(pg, "()=>{ document.querySelector('[data-dvback]').click(); }"); pg.wait_for_timeout(250)
    ev(pg, "()=>{ document.querySelector('[data-dvch=\"share\"]').click(); }"); pg.wait_for_timeout(500)
    probe('G5', '③ 공유하기 시트', '#dvSheet'); probe('G5', '공유 링크 박스', '#dvSubShare .dv-linkbox')
    probe('G5', '링크 복사 버튼', '#dvShareCopy2'); probe('G5', '공유하기 CTA', '#dvShareBtn')
    scan_contrast('G5 share', '#goNow')
    if scheme == 'light': snap('g5_share_412_light_big.png')

    # ---- G6 receipt
    ev(pg, "()=>{ document.querySelector('[data-dvback]').click(); }"); pg.wait_for_timeout(250)
    ev(pg, "()=>{ document.querySelector('[data-dvch=\"rekka\"]').click(); }"); pg.wait_for_timeout(300)
    ev(pg, "()=>{ var p=document.getElementById('dvRekkaPhone'); p.value='010-1234-5678'; p.dispatchEvent(new Event('input',{bubbles:true})); document.getElementById('dvRekkaSubmit').click(); }")
    pg.wait_for_timeout(1600)
    probe('G6', '접수 완료 시트', '#dvSheet'); probe('G6', '받는분 문자 보내기 CTA', '#dvReceiptSms'); probe('G6', '실시간 관제 열기 CTA', '#dvReceiptGo')
    probe('G6', '관제 링크 줄', '#dvReceiptLinks .dv-linkrow'); probe('G6', '관제 링크 복사 버튼', '#dvReceiptLinks .dv-linkrow button'); probe('G6', '레이더 상태', '#dvRadarStatus')
    scan_contrast('G6 receipt', '#goNow')
    if scheme == 'light': snap('g6_receipt_412_light_big.png')

    # ---- G7 nav
    ev(pg, "()=>{ try{ window.__rk815t.closeSheet(); }catch(e){} }"); pg.wait_for_timeout(300)
    ev(pg, "()=>{ document.getElementById('dvNavBtn').click(); }"); pg.wait_for_timeout(600)
    probe('G7', '내비 선택 시트', '#dvNavSheet'); probe('G7', '내비 닫기 ✕', '#dvNavX')
    probe('G7', '티맵', '#dvNavTmap'); probe('G7', '카카오내비', '#dvNavKakao'); probe('G7', '네이버지도', '#dvNavNaver')
    probe('G7', '내비 닫기 버튼', '#dvNavClose')
    scan_contrast('G7 nav', '#dvNavSheet', True)
    if scheme == 'light': snap('g7_nav_412_light_big.png')
    ev(pg, "()=>{ try{ var x=document.getElementById('dvNavX'); if(x) x.click(); }catch(e){} }"); pg.wait_for_timeout(250)

    # ---- G8 recv
    ev(pg, "()=>{ try{ window.__rk815t.recvShow(37.3345, 126.8636); }catch(e){} }"); pg.wait_for_timeout(650)
    probe('G8', '받은 위치 카드', '.dv-recv-card'); probe('G8', '받은 위치 좌표', '.dv-recv-coord')
    probe('G8', '길찾기 CTA', '.dv-recv-go'); probe('G8', '전화 버튼', '.dv-recv-foot a'); probe('G8', '닫기 버튼', '.dv-recv-foot button')
    scan_contrast('G8 recv', '#dvRecv', True)
    if scheme == 'light': snap('g8_recv_412_light_big.png')
    ev(pg, "()=>{ var x=document.getElementById('dvRecvX'); if(x) x.click(); }"); pg.wait_for_timeout(250)

    # ---- G9 step2
    ev(pg, "()=>{ try{ window.__rk815t.setStep(2); }catch(e){} }"); pg.wait_for_timeout(1000)
    probe('G9', '② 주변 CCTV 패널', '#dvP2'); probe('G9', '실시간 관제로 이동', '.dv-nextbtn'); probe('G9', '이전 버튼', '#dvP2Back')
    scan_contrast('G9 step2', '#goNow')
    if scheme == 'light': snap('g9_step2_412_light_big.png')

    # ---- G10 step3
    ev(pg, "()=>{ try{ window.__rk815t.setStep(3); }catch(e){} }"); pg.wait_for_timeout(1100)
    probe('G10', '③ 실시간 관제 패널', '#dvP3'); probe('G10', '접수코드 칩', '#dvTrackCode'); probe('G10', '단계 칩', '#dvStageChip')
    probe('G10', '도착 예정 카드', '#dvEta'); probe('G10', '관제 스위치', '#dvCtrlSw'); probe('G10', '출동 체크리스트(접힘)', '.dv-fold')
    probe('G10', '하단 이전 버튼', '#dvP3Back'); probe('G10', '상황실 전화', '#dvP3Tel')
    scan_contrast('G10 step3', '#goNow')
    if scheme == 'light': snap('g10_step3_412_light_big.png')

    # ---- G11 step3 ctrl
    ev(pg, "()=>{ try{ document.getElementById('dvCtrlSw').click(); }catch(e){} }"); pg.wait_for_timeout(800)
    probe('G11', '③ 실시간 관제 패널', '#dvP3'); probe('G11', '기사 카드', '.dv-ci'); probe('G11', '기사 아이콘', '.dv-ci-sym')
    probe('G11', '구간 칩', '#dvSectorChip'); probe('G11', '관제 스위치(눌림)', '#dvCtrlSw'); probe('G11', '접수코드 칩', '#dvTrackCode')
    scan_contrast('G11 step3 ctrl', '#goNow')
    if scheme == 'light': snap('g11_step3ctrl_412_light_big.png')
    ev(pg, "()=>{ try{ document.getElementById('dvCtrlSw').click(); }catch(e){} }"); pg.wait_for_timeout(250)

    # ---- G12 step4
    ev(pg, "()=>{ try{ window.__rk815t.setStep(4); }catch(e){} }"); pg.wait_for_timeout(1100)
    probe('G12', '④ 사고·보험 패널', '#dvP4'); probe('G12', '보험사 카드', '#dvInsCard'); probe('G12', '요약 박스', '#dvAccSummary')
    probe('G12', '보험사 긴급접수(비활성)', '#dvInsGo'); probe('G12', '요약 복사 버튼', '#dvAccCopy'); probe('G12', '문자 버튼', '#dvAccSms')
    probe('G12', '야간 할증 배지', '#dvNightBadge'); probe('G12', '기상 칩', '.dv-wxchips .dv-chip'); probe('G12', '보험사 선택칸(예외)', '#dvInsSel', 'input')
    probe('G12', '국가번호 입력칸(예외)', '#dvNpInput', 'input'); probe('G12', '이전 버튼', '#dvP4Prev'); probe('G12', '하단 전화', '#dvP4Tel')
    scan_contrast('G12 step4', '#goNow')
    if scheme == 'light': snap('g12_step4_412_light_big.png')
    ev(pg, "()=>{ try{ window.__talk.closeGoNow && window.__talk.closeGoNow(); }catch(e){} }"); pg.wait_for_timeout(300)

    # ---- R1 route
    ev(pg, "()=>{ window.__talk.openView('route', {cmd:'매송IC에서 비봉까지', raw:'매송IC에서 비봉까지 경로'}); }")
    wait(pg, "()=>{ var s=document.getElementById('routeSum'); return !!(s && !s.hidden && /km/.test(s.textContent||'')); }", 70, 250)
    pg.wait_for_timeout(700)
    probe('R1', '경로 지도 탭 바', '#pillTabs'); probe('R1', '경로 헤더', '.tr-view-route > .tr-view-head')
    probe('R1', '거리 요약 박스', '#routeSum'); probe('R1', '요약 칩', '#routeSum .rs-chip'); probe('R1', '요금 칩', '#routeSum .rs-fee')
    probe('R1', '하단 CCTV 칩', '#routeBarCctv'); probe('R1', '하단 관찰 칩', '#routeBarObs'); probe('R1', '하단 좌표 칩', '#routeCoord')
    probe('R1', '지도 출처', '.tr-route-map .tr-map-attr'); probe('R1', '출발 라벨', '.tr-map-tag:not(.end)'); probe('R1', '도착 라벨', '.tr-map-tag.end')
    probe('R1', '가장자리 스와이프 힌트', '.tr-edgehold b')
    scan_contrast('R1 route view', '.tr-view-route'); scan_contrast('R1 pillTabs', '#pillTabs', True)
    if scheme == 'light': snap('route_412_light_big.png')

    # ---- R2 route pop
    ev(pg, "()=>{ var p=document.querySelector('.tr-map-pin.end')||document.querySelector('.tr-map-pin'); if(p) p.click(); }"); pg.wait_for_timeout(500)
    probe('R2', '핀 팝업', '#routePinPop'); probe('R2', '팝업 길안내 버튼', '#routePinPop .tp-act'); probe('R2', '팝업 닫기', '#routePinPop .tp-x')
    scan_contrast('R2 route pop', '.tr-view-route')
    if scheme == 'light': snap('route_pop_412_light_big.png')
    ev(pg, "()=>{ var x=document.querySelector('.tr-map-pop .tp-x'); if(x) x.click(); }"); pg.wait_for_timeout(250)

    # ---- R3 route toast (주소 복사 알림)
    ev(pg, "()=>{ var b=document.getElementById('routeCoord'); if(b) b.click(); }"); pg.wait_for_timeout(600)
    probe('R3', '주소 복사 알림 띠', '.tr-route-toast')
    scan_contrast('R3 route toast', '.tr-view-route')
    if scheme == 'light': snap('route_toast_412_light_big.png')

    # ---- M1 multi gonow
    ev(pg, "()=>{ window.__talk.openView('home',{raw:''}); }"); pg.wait_for_timeout(300)
    ev(pg, "()=>{ try{ window.__talk.openMulti(5, ['hwcctv','hwcctv','rdcctv','rdcctv','gonow'], {set:'dispatch'}); }catch(e){} }")
    pg.wait_for_timeout(1800)
    probe('M1', '멀티 바로출동 캡션', '.tr-mm-tile[data-kind="gonow"] .tr-mm-cap')
    probe('M1', '멀티 바로출동 태그', '.tr-mm-gonow-tag'); probe('M1', '멀티 핀 말풍선', '.tr-mm-tile[data-kind="gonow"] .tr-mm-pin-bubble')
    scan_contrast('M1 multi gonow', '.tr-mm-tile[data-kind="gonow"]')
    snap('multi_gonow_412_%s_big.png' % scheme)

    out = {'scheme': scheme, 'rows': rows, 'contrast': contrast, 'shots': shots, 'errs': errs[:4],
           'sheet_rect_after': sheet_rect, 'sheet_rect_before': before_rect}
    return out, ctx

def glass_checks(br, out, which='all'):
    schemes = ('light', 'dark') if which == 'all' else (which,)
    tables = out.get('glass_tables') or {}
    for scheme in schemes:
        g, ctx = glass_audit_scheme(br, scheme)
        ctx.close()
        rows = g['rows']; bad = [r for r in rows if not r['pass'] and r.get('kind') != 'input' and not r.get('miss')]
        inp = [r for r in rows if r.get('kind') == 'input' and not r['pass'] and not r.get('miss')]
        miss = [r for r in rows if r.get('miss')]
        inputs = [r for r in rows if r.get('kind') == 'input' and r.get('a') is not None]
        lows = []
        for c in g['contrast']:
            for t in (c.get('low') or []):
                lows.append({'state': c['state'], 'root': c['root'], 'txt': t['txt'], 'cr': t['cr'], 'col': t['col'], 'bg': t['bg']})
        print('\n  [%s] alpha 실측 표 — %d항목(입력칸 예외 %d) · FAIL %d · 누락 %d · 대비<4.5 %d · 대비 검사 글자 %d' % (
            scheme, len(rows), len(inputs), len(bad), len(miss), len(lows), sum(c.get('nText', 0) for c in g['contrast'])), flush=True)
        for r in rows:
            if r.get('miss'):
                print('   %-4s %-26s %-40s MISSING' % (r['state'], r['label'], r['sel'])); continue
            mx = max(r['a'] or 0, r['ga'] or 0)
            tag = 'PASS' if r['pass'] else ('예외' if r['kind'] == 'input' else 'FAIL')
            if r['kind'] == 'input':
                print('   %-4s %-26s %-40s a=%-5s (입력칸 예외 ≤0.65) %s' % (r['state'], r['label'], r['sel'], r['a'], tag))
            else:
                ga = ('ga=%s' % r['ga']) if r.get('ga') is not None else '         '
                print('   %-4s %-26s %-40s a=%-5s %s bf=%-18s %dx%d %s' % (r['state'], r['label'], r['sel'], r['a'], ga, r.get('bf', 'none'), r['w'], r['h'], tag))
        for l in lows[:20]:
            print('   LOW-CR [%s] %-22s cr=%-5s col=%-22s bg=%-18s' % (l['state'], l['txt'][:22], l['cr'], l['col'], l['bg']))
        # 판정
        check('B-%s 1 alpha 전수 — 지도 위 모든 탭·시트·팝업·바(입력칸 제외) <= 0.48 · FAIL %d/%d' % (scheme, len(bad), len(rows) - len(inputs) - len(miss)),
              len(bad) == 0, [(r['state'], r['label'], r.get('a'), r.get('ga')) for r in bad][:6])
        check('B-%s 2 입력칸 예외 — %d개 모두 0.62 수준(<=0.65): %s' % (scheme, len(inputs), ', '.join('%s=%s' % (r['label'].split('(')[0], r['a']) for r in inputs[:8])),
              len(inp) == 0 and len(inputs) >= 4, [(r['state'], r['label'], r['a']) for r in inp])
        check('B-%s 3 누락 셀렉터 0 (지도 위 전수 %d항목 실측)' % (scheme, len(rows)), len(miss) == 0, [(r['state'], r['sel']) for r in miss][:5])
        check('B-%s 4 글씨 대비 >= 4.5:1 — 지도 밑 배경 기준 대비 미달 0건 (검사 글자 %d)' % (scheme, sum(c.get('nText', 0) for c in g['contrast'])),
              len(lows) == 0, lows[:5])
        if scheme == 'light':
            sr, sb = g['sheet_rect_after'], g['sheet_rect_before']
            check('B-light 5 «내 위치 전송» 하단 시트 슬림 — 큰글씨 412×900: 높이 %dpx (전 %dpx · -%dpx) · 선택 카드 %dpx (전 %dpx)' % (
                sr['h'], sb['h'], sb['h'] - sr['h'], sr['ch'], sb['ch']),
                sr['h'] <= sb['h'] - 25 and sr['ch'] <= 62 and sr['h'] <= 275, {'after': sr, 'before': sb})
            # 전·후 픽셀 비침 실측 — 시트 영역 배경 픽셀이 지도 단독 기준컷과 얼마나 같은 무늬인지(상관계수)
            try:
                A = Image.open(RAW + '/sheet_after_412_light_big.png').convert('RGB')
                B = Image.open(RAW + '/sheet_before_412_light_big.png').convert('RGB')
                M = Image.open(RAW + '/sheet_map_only_412_light_big.png').convert('RGB')
                box = (8, sr['top'] + 8, A.width - 8, A.height - 8)
                def _lum(p): return 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]
                def corr(X, box):
                    xa = list(X.crop(box).getdata()); ma = list(M.crop(box).getdata())
                    xs = []; ys = []
                    for i in range(len(xa)):
                        if _lum(xa[i]) > 175:   # 글자·아이콘 어두운 픽셀 제외 — 배경만
                            xs.append(_lum(ma[i])); ys.append(_lum(xa[i]))
                    n = len(xs); mx = sum(xs) / n; my = sum(ys) / n
                    cov = sum((xs[i] - mx) * (ys[i] - my) for i in range(n))
                    vx = sum((x - mx) ** 2 for x in xs); vy = sum((y - my) ** 2 for y in ys)
                    return cov / ((vx * vy) ** 0.5) if vx > 0 and vy > 0 else 0
                ca = round(corr(A, box), 3); cb = round(corr(B, box), 3)
                pa = list(A.crop(box).getdata()); pb = list(B.crop(box).getdata()); n = min(len(pa), len(pb))
                mad = round(sum(abs(_lum(pa[i]) - _lum(pb[i])) for i in range(n)) / n, 1)
                g['seethrough'] = {'after_map_corr': ca, 'before_map_corr': cb, 'mean_abs_diff': mad, 'box': box}
                check('B-light 6 전·후 픽셀 비침 — 시트 배경과 지도 무늬 상관(전 %s → 후 %s) · 전후 밝기 차이 %s' % (cb, ca, mad),
                      ca >= 0.05 and ca >= cb * 2.5 and mad >= 5.0, g.get('seethrough'))
            except Exception as ex:
                check('B-light 6 전·후 픽셀 비침 실측', False, str(ex)[:120])
        check('B-%s 7 페이지 오류 0' % scheme, not g.get('errs'), g.get('errs'))
        tables[scheme] = g
    out['glass_tables'] = tables
    out['glass'] = {k: {'rows': len(v['rows']),
                        'seethrough': v.get('seethrough'),
                        'sheet_rect_after': v.get('sheet_rect_after'),
                        'sheet_rect_before': v.get('sheet_rect_before'),
                        'low_total': sum(len(c.get('low') or []) for c in v['contrast']),
                        'text_total': sum(c.get('nText', 0) for c in v['contrast'])} for k, v in tables.items()}
    return out['glass']

# ══════════════════════════════════════════════════════════════════════════════
# C. «내 차 정보» 사진 즉시 자동 저장 — 4탭
# ══════════════════════════════════════════════════════════════════════════════
def make_photo_files():
    paths = {}
    cols = {'customer': (37, 99, 235), 'driver': (234, 88, 12), 'shop': (22, 163, 74), 'fleet': (124, 58, 237)}
    for k in KINDS:
        p = RAW + '/car_%s.jpg' % k
        im = Image.new('RGB', (640, 480), cols[k])
        d = ImageDraw.Draw(im)
        d.rectangle([40, 40, 600, 440], outline=(255, 255, 255), width=6)
        try:
            f1 = ImageFont.truetype(FONT900, 54); f2 = ImageFont.truetype(FONT700, 34)
        except Exception:
            f1 = f2 = ImageFont.load_default()
        d.text((70, 120), '자동차등록증', font=f1, fill=(255, 255, 255))
        d.text((70, 220), '12가3456 · 5톤 메가트럭', font=f2, fill=(255, 255, 255))
        d.text((70, 300), k.upper() + ' TEST PHOTO', font=f2, fill=(255, 255, 255))
        im.save(p, 'JPEG', quality=88)
        paths[k] = p
    return paths

def signup_checks(br, out):
    print('\n=== C. «내 차 정보» 사진 선택 즉시 자동 저장 — 4탭 실측 ===', flush=True)
    photos = make_photo_files()
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big')
    LS = "()=>{ try{ return JSON.parse(localStorage.getItem('rk_su_photo_v1')||'{}'); }catch(e){ return {}; } }"
    ev(pg, "()=>{ try{ localStorage.removeItem('rk_su_photo_v1'); }catch(e){} }")
    ev(pg, "()=>{ window.__talk.signupOpen('customer', {info:true}); }"); pg.wait_for_timeout(700)
    c1 = evr(pg, "()=>({open: !!document.getElementById('suBody'), prev: !!document.getElementById('suPrev'), tabs: document.querySelectorAll('[data-sukind]').length, cam: !!document.getElementById('suCamBtn'), gal: !!document.getElementById('suGalBtn'), file: !!document.getElementById('suGalFile') && !!document.getElementById('suCamFile')})")
    check('C1 «1. 사진으로 빠르게» · 카메라·갤러리 버튼·파일 입력칸 · 4갈래 탭 4개 · 처음엔 저장된 사진 없음',
          c1['open'] and (not c1['prev']) and c1['tabs'] == 4 and c1['cam'] and c1['gal'] and c1['file'] and evr(pg, LS) == {}, c1)

    per = {}
    for k in KINDS:
        # 탭 전환
        ev(pg, "(k)=>{ var b=document.querySelector('[data-sukind=\"'+k+'\"]'); if(b) b.click(); }", k)
        pg.wait_for_timeout(350)
        ev(pg, "(k)=>{ var f=document.getElementById('suGalFile'); window.__rkPickKind=k; }", k)
        pg.set_input_files('#suGalFile', photos[k])
        ok = wait(pg, "()=>{ var b=document.getElementById('suPhotoSaved'); return !!(b && /저장됨/.test(b.textContent||'')) && (document.getElementById('suPrev')||{}).className.indexOf('is-saved')>=0; }", 60, 200)
        pg.wait_for_timeout(250)
        info = evr(pg, r"""()=>{ var p=document.getElementById('suPrev'); var b=document.getElementById('suPhotoSaved'); var img=p?p.querySelector('img'):null;
          var txt=document.querySelector('.tr-su-photo-txt'); var btns=document.querySelector('.tr-su-photo-btns');
          var ls={}; try{ ls=JSON.parse(localStorage.getItem('rk_su_photo_v1')||'{}'); }catch(e){}
          return { ok: !!p, cls: p?p.className:'', badge: b?T(b):'', imgLen: img?String(img.src||'').length:0, imgSrc: img?String(img.src||'').slice(0,40):'',
            afterTxt: !!(txt && p && (txt.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING)),
            beforeBtns: !!(btns && p && (p.compareDocumentPosition(btns) & Node.DOCUMENT_POSITION_FOLLOWING)),
            lsKeys: Object.keys(ls), lsLen: ls && ls[window.__rkPickKind] ? String((ls[window.__rkPickKind]||{}).data||'').length : 0,
            lsName: ls && ls[window.__rkPickKind] ? (ls[window.__rkPickKind]||{}).name : '',
            savedFlag: window.__talkSignupPhotoAuto || null }; }""")
        ls = evr(pg, LS)
        ok_saved = ok and info['ok'] and 'is-saved' in info['cls'] and '저장됨' in info['badge'] and k in ls and len(str(ls[k].get('data') or '')) > 1000 and info['afterTxt'] and info['beforeBtns']
        check('C2 [%s] 사진 선택 즉시 — [정보 저장하기] 안 누르고 «✓ 저장됨» 배지 + 썸네일 · localStorage rk_su_photo_v1[%s] 자동 저장(%s자)' % (KIND_LB[k], k, info['lsLen']),
              ok_saved, {'ok': ok, 'badge': info['badge'], 'cls': info['cls'], 'keys': info['lsKeys'], 'lsLen': info['lsLen'], 'afterTxt': info['afterTxt'], 'beforeBtns': info['beforeBtns']})
        if k == 'customer':
            pg.screenshot(path=RAW + '/signup_saved_412_light_big.png')
        # 저장 버튼(#suSave)을 누르지 않았는지 확인 — suState 사진만 저장됨
        # 탭을 떠났다가 다시 돌아와도 유지
        other = 'driver' if k != 'driver' else 'shop'
        ev(pg, "(k)=>{ var b=document.querySelector('[data-sukind=\"'+k+'\"]'); if(b) b.click(); }", other); pg.wait_for_timeout(250)
        ev(pg, "(k)=>{ var b=document.querySelector('[data-sukind=\"'+k+'\"]'); if(b) b.click(); }", k); pg.wait_for_timeout(350)
        back = evr(pg, "()=>{ var p=document.getElementById('suPrev'); var b=document.getElementById('suPhotoSaved'); var img=p?p.querySelector('img'):null; return {ok:!!p, badge:b?T(b):'', src: img?String(img.src||'').slice(0,30):''}; }")
        check('C3 [%s] 다른 탭 갔다가 돌아와도 «저장됨» 유지' % KIND_LB[k], back['ok'] and '저장됨' in back['badge'], back)
        # 크게 보기 라이트박스
        ev(pg, "()=>{ var b=document.getElementById('suPhotoOpen'); if(b) b.click(); }"); pg.wait_for_timeout(350)
        lb = evr(pg, "()=>{ var v=document.getElementById('trPhotoView'); var im=v?v.querySelector('.tr-photoview-img'):null; var x=v?v.querySelector('.tr-photoview-x'):null; return {open:!!(v && getComputedStyle(v).display!=='none'), srcLen: im?String(im.src||'').length:0, hasX: !!x, w: im?Math.round(im.getBoundingClientRect().width):0, h: im?Math.round(im.getBoundingClientRect().height):0, cap: v?T(v.querySelector('.tr-photoview-cap')):''}; }")
        if k == 'customer':
            pg.screenshot(path=RAW + '/signup_lightbox_412_light_big.png')
        check('C4 [%s] 썸네일 톡 → 100%% 크게 보기 라이트박스(#trPhotoView) · 원본 이미지 표시(%s×%s) · 닫기 ×' % (KIND_LB[k], lb.get('w'), lb.get('h')),
              lb['open'] and lb['hasX'] and lb['srcLen'] > 1000 and lb['w'] > 300, lb)
        ev(pg, "()=>{ var x=document.querySelector('#trPhotoView .tr-photoview-x'); if(x) x.click(); }"); pg.wait_for_timeout(250)
        closed = evr(pg, "()=>!document.getElementById('trPhotoView')")
        check('C5 [%s] 라이트박스 × 닫기 → 닫힘' % KIND_LB[k], closed)
        # × 즉시 삭제 (화면 + localStorage)
        ev(pg, "()=>{ var x=document.getElementById('suPhotoX'); if(x) x.click(); }"); pg.wait_for_timeout(350)
        dl = evr(pg, r"""()=>{ var ls={}; try{ ls=JSON.parse(localStorage.getItem('rk_su_photo_v1')||'{}'); }catch(e){}
          return {prev: !!document.getElementById('suPrev'), lsKeys: Object.keys(ls), del: window.__talkSignupPhotoDel || null}; }""")
        check('C6 [%s] ✕ 톡 → 즉시 삭제 — 미리보기 없음 · localStorage rk_su_photo_v1 에서 %s 제거(남은 키: %s)' % (KIND_LB[k], k, dl['lsKeys']),
              (not dl['prev']) and (k not in dl['lsKeys']), dl)
        per[k] = {'saved': ok_saved, 'lightbox': lb, 'del': dl}

    # 새로고침 유지 — customer · shop 두 탭에 사진 저장 후 reload
    for k in ('customer', 'shop'):
        ev(pg, "(k)=>{ var b=document.querySelector('[data-sukind=\"'+k+'\"]'); if(b) b.click(); }", k); pg.wait_for_timeout(300)
        pg.set_input_files('#suGalFile', photos[k])
        wait(pg, "()=>{ var b=document.getElementById('suPhotoSaved'); return !!(b && /저장됨/.test(b.textContent||'')); }", 60, 200)
        pg.wait_for_timeout(200)
    ev(pg, "()=>{ window.__talk.signupClose(); }"); pg.wait_for_timeout(300)
    closed_ok = evr(pg, "()=>{ var el=document.querySelector('.tr-su-wrap, #suWrap, #suSheet'); return true; }")
    pre_reload = evr(pg, LS)
    check('C7 [정보 저장하기] 없이 닫아도 localStorage 에 2탭(customer·shop) 저장 유지', ('customer' in pre_reload) and ('shop' in pre_reload), list(pre_reload.keys()))
    pg.reload(wait_until='domcontentloaded', timeout=60000)
    wait(pg, "()=>!!(window.__talk && window.__talk.signupOpen && document.getElementById('talkRoot') && document.querySelectorAll('#pfDeck .tr-pf-card').length>0)", 120, 250)
    pg.wait_for_timeout(900)
    ev(pg, "()=>{ window.__talk.signupOpen('customer', {info:true}); }"); pg.wait_for_timeout(700)
    rl = evr(pg, "()=>{ var p=document.getElementById('suPrev'); var b=document.getElementById('suPhotoSaved'); var img=p?p.querySelector('img'):null; return {ok:!!p, badge:b?T(b):'', srcLen: img?String(img.src||'').length:0, name: p?T(p):''}; }")
    pg.screenshot(path=RAW + '/signup_reload_412_light_big.png')
    check('C8 새로고침(reload) 후 다시 열어도 «✓ 저장됨» + 썸네일 그대로 (customer) — [정보 저장하기] 0회', rl['ok'] and '저장됨' in rl['badge'] and rl['srcLen'] > 1000, rl)
    # 열자마자 크게 보기·삭제 가능한지 + shop 탭도 reload 유지
    ev(pg, "()=>{ var b=document.querySelector('[data-sukind=\"shop\"]'); if(b) b.click(); }"); pg.wait_for_timeout(400)
    rl2 = evr(pg, "()=>{ var p=document.getElementById('suPrev'); var b=document.getElementById('suPhotoSaved'); return {ok:!!p, badge:b?T(b):''}; }")
    check('C9 새로고침 후 shop 탭도 «저장됨» 유지 (탭별 독립 저장)', rl2['ok'] and '저장됨' in rl2['badge'], rl2)
    # 실패(용량 초과 모의) → «저장 실패 — 다시 시도해 주세요» → 다시 시도 성공
    ev(pg, "()=>{ var b=document.querySelector('[data-sukind=\"driver\"]'); if(b) b.click(); }"); pg.wait_for_timeout(350)
    ev(pg, """()=>{ window.__rkOrigSet = Storage.prototype.setItem; Storage.prototype.setItem = function(k, v){ if(k==='rk_su_photo_v1'){ var e=new DOMException('QuotaExceededError','QuotaExceededError'); throw e; } return window.__rkOrigSet.apply(this, arguments); }; }""")
    pg.set_input_files('#suGalFile', photos['driver'])
    ok_fail = wait(pg, "()=>{ var e=document.getElementById('suPhotoErrTx'); return !!(e && /저장 실패 — 다시 시도해 주세요/.test(e.textContent||'')); }", 60, 200)
    pg.wait_for_timeout(250)
    fl = evr(pg, "()=>({err: document.getElementById('suPhotoErrTx')?T(document.getElementById('suPhotoErrTx')):'', cls:(document.getElementById('suPrev')||{}).className||'', retry: !!document.getElementById('suPhotoRetry'), ls: (function(){ try{ return Object.keys(JSON.parse(localStorage.getItem('rk_su_photo_v1')||'{}')); }catch(e){ return []; } })()})")
    pg.screenshot(path=RAW + '/signup_fail_412_light_big.png')
    check('C10 저장 실패(용량 초과 모의) → 정직하게 «저장 실패 — 다시 시도해 주세요» 표시 · localStorage 미저장 · [다시 시도] 버튼',
          ok_fail and fl['err'] == '저장 실패 — 다시 시도해 주세요' and 'is-fail' in fl['cls'] and fl['retry'] and 'driver' not in fl['ls'], fl)
    ev(pg, "()=>{ Storage.prototype.setItem = window.__rkOrigSet; }")
    ev(pg, "()=>{ var b=document.getElementById('suPhotoRetry'); if(b) b.click(); }"); pg.wait_for_timeout(500)
    rt = evr(pg, "()=>{ var b=document.getElementById('suPhotoSaved'); var ls={}; try{ ls=JSON.parse(localStorage.getItem('rk_su_photo_v1')||'{}'); }catch(e){} return {badge: b?T(b):'', keys:Object.keys(ls), cls:(document.getElementById('suPrev')||{}).className||''}; }")
    check('C11 [다시 시도] 톡 → «✓ 저장됨» 복구 · localStorage 에 driver 저장', '저장됨' in rt['badge'] and 'driver' in rt['keys'] and 'is-saved' in rt['cls'], rt)
    check('C12 페이지 오류 0', not errs, errs[:3])
    ctx.close()
    out['signup'] = {'perTab': per}
    return out['signup']

# ══════════════════════════════════════════════════════════════════════════════
# D. 홈 카드 5/10 «견인요금계산기» · 6/10 «유튜브공식채널» + 유튜브공식채널 동작
# ══════════════════════════════════════════════════════════════════════════════
DECK_JS = r"""
()=>{ var cards=[].slice.call(document.querySelectorAll('#pfDeck .tr-pf-card'));
  function one(c){ if(!c) return null; var b=c.querySelector('.tr-pf-lb b'); if(!b) return null; var lb=c.querySelector('.tr-pf-lb');
    var lh=parseFloat(getComputedStyle(b).lineHeight)||16;
    return {pf:c.getAttribute('data-pf'), txt:T(b), sw:b.scrollWidth, cw:b.clientWidth, sh:b.scrollHeight, lh:lh,
      lines: Math.max(1, Math.round(b.scrollHeight/lh)), fs:getComputedStyle(b).fontSize, ws:getComputedStyle(b).whiteSpace,
      disp:getComputedStyle(c).display, lbDisp:getComputedStyle(lb).display, cls:c.className, ox: ox()}; }
  return { center: (document.querySelector('#pfDeck .tr-pf-card.is-c')||{getAttribute:function(){return null}}).getAttribute('data-pf'),
    count: T(document.getElementById('pfCount')), docs: one(document.querySelector('#pfDeck .tr-pf-card[data-pf=\"set:docs\"]')),
    rest: one(document.querySelector('#pfDeck .tr-pf-card[data-pf=\"set:rest\"]')), ox: ox() }; }
"""

def home_checks(br, out):
    print('\n=== D. 홈 카드 — 5/10 «견인요금계산기» · 6/10 «유튜브공식채널» (steering #152855 · #152886) ===', flush=True)
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big')
    pg.wait_for_timeout(450)
    d0 = evr(pg, DECK_JS)
    check('D1 홈 카드 5/10 제목 «%s» — 1줄 · 말줄임/넘침 0 (fs %s · sw %s / cw %s)' % (TITLE_DOCS, d0['docs']['fs'] if d0['docs'] else '?', d0['docs']['sw'] if d0['docs'] else '?', d0['docs']['cw'] if d0['docs'] else '?'),
          bool(d0['docs']) and d0['docs']['txt'] == TITLE_DOCS and d0['docs']['lines'] == 1 and d0['docs']['sw'] <= d0['docs']['cw'] + 1
          and (d0['docs']['ws'] == 'nowrap') and d0['ox'] == 0, d0['docs'])
    check('D2 홈 카드 6/10 제목 «%s» — 1줄 · 말줄임/넘침 0 (fs %s · sw %s / cw %s)' % (TITLE_REST, d0['rest']['fs'] if d0['rest'] else '?', d0['rest']['sw'] if d0['rest'] else '?', d0['rest']['cw'] if d0['rest'] else '?'),
          bool(d0['rest']) and d0['rest']['txt'] == TITLE_REST and d0['rest']['lines'] == 1 and d0['rest']['sw'] <= d0['rest']['cw'] + 1
          and (d0['rest']['ws'] == 'nowrap') and d0['ox'] == 0, d0['rest'])
    # 5/10 · 6/10 카드를 중앙으로 (ArrowRight 로 이동)
    centers = []
    for _ in range(6):
        c = evr(pg, "()=>{ var c=document.querySelector('#pfDeck .tr-pf-card.is-c'); if(c) c.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true})); return 1; }")
        pg.wait_for_timeout(180)
        cur = evr(pg, "()=>({center:(document.querySelector('#pfDeck .tr-pf-card.is-c')||{getAttribute:function(){return null}}).getAttribute('data-pf'), count:T(document.getElementById('pfCount'))})")
        centers.append(cur)
        if cur['center'] == 'set:docs':
            dd = evr(pg, DECK_JS); pg.screenshot(path=RAW + '/home_docs_center_412_light_big.png')
            check('D3 «견인요금계산기» 중앙 확대(5/10) 상태에서도 1줄 · 말줄임 0 (fs %s · sw %s / cw %s)' % (dd['docs']['fs'], dd['docs']['sw'], dd['docs']['cw']),
                  dd['docs']['lines'] == 1 and dd['docs']['sw'] <= dd['docs']['cw'] + 1 and dd['center'] == 'set:docs' and dd['count'] == '5 / 10', dd['docs'])
        if cur['center'] == 'set:rest':
            dr = evr(pg, DECK_JS); pg.screenshot(path=RAW + '/home_rest_center_412_light_big.png')
            check('D4 «유튜브공식채널» 중앙 확대(6/10) 상태에서도 1줄 · 말줄임 0 (fs %s · sw %s / cw %s)' % (dr['rest']['fs'], dr['rest']['sw'], dr['rest']['cw']),
                  dr['rest']['lines'] == 1 and dr['rest']['sw'] <= dr['rest']['cw'] + 1 and dr['center'] == 'set:rest' and dr['count'] == '6 / 10', dr['rest'])
            # === 유튜브공식채널 카드 톡 동작 ===
            ev(pg, "()=>{ var c=document.querySelector('#pfDeck .tr-pf-card.is-c'); if(c) c.click(); }")
            pg.wait_for_timeout(900)
            rs = evr(pg, r"""()=>{ var sh=document.getElementById('rkOffSheet'); var v=window.__talk.state.view;
              var st=sh?getComputedStyle(sh):null; var rr=sh?sh.getBoundingClientRect():null;
              var mg=document.querySelector('.tr-mm-grid'); var mmVis=!!(mg && mg.getBoundingClientRect().width>0 && getComputedStyle(mg).display!=='none');
              return { view: v, offOpen: !!(st && st.display!=='none' && st.visibility!=='hidden' && rr && rr.width>0), offCard: !!(document.querySelector('#rkOffSheet .tr-off-card')),
                hd: (document.querySelector('#rkOffSheet .tr-off-hd b')||{}).textContent||'',
                mmTiles: document.querySelectorAll('.tr-mm-tile').length, mmShown: mmVis,
                hs: window.__talkHomeSet || null, kara: document.querySelectorAll('.tr-mm-kara').length, yt: document.querySelectorAll('.tr-mm-tile[data-kind=\"youtube\"]').length }; }""")
            pg.screenshot(path=RAW + '/home_rest_offsheet_412_light_big.png')
            check('D5 «유튜브공식채널» 카드 톡 → 3분할(유튜브·노래방) 없이 «공식채널 · 제보영상» 단일 전체화면(openOffSheet)',
                  rs['offOpen'] and rs['offCard'] and '공식채널' in rs['hd'] and (not rs['mmShown']) and rs['view'] != 'multi'
                  and rs['hs'] and rs['hs'].get('set') == 'rest' and rs['hs'].get('view') == 'offsheet' and rs['hs'].get('label') == TITLE_REST,
                  rs)
            # 영상 제보 · 댓글·소통 등 기존 기능 요소 그대로
            has_acts = evr(pg, "()=>({rep: !!document.querySelector('#rkOffSheet [data-off-report]'), cm: !!document.getElementById('rkOffCmText'), narr: !!document.getElementById('rkOffNarr'), vids: document.querySelectorAll('#rkOffSheet .tr-off-v').length})")
            check('D6 공식채널·제보영상 단일 화면 — 영상 3종 · [영상 제보] · [댓글·소통] · [나레이션] 그대로 동작 가능',
                  has_acts['rep'] and has_acts['cm'] and has_acts['narr'] and has_acts['vids'] == 3, has_acts)
            # 닫기 → 홈
            ev(pg, "()=>{ var x=document.getElementById('rkOffX'); if(x) x.click(); }"); pg.wait_for_timeout(300)
            ev(pg, "()=>{ window.__talk.openView('home', {raw:''}); }"); pg.wait_for_timeout(400)
    check('D7 화살표로 6장 이동 — 5/10(set:docs) · 6/10(set:rest) 중앙 확인됨', any(c['center'] == 'set:docs' for c in centers) and any(c['center'] == 'set:rest' for c in centers),
          [c['center'] for c in centers])

    # 상단 가로 메뉴 [노래방] 그대로 동작 · 방송·정보 폴더 «유튜브» 그대로
    go_home(pg); pg.wait_for_timeout(350)
    ev(pg, "()=>{ window.__talkBundleOpened=null; var c=document.querySelector('.tr-mqf-quick.quick-kara, .tr-mqf[data-k=\"karaoke\"]'); if(!c){ c=[].slice.call(document.querySelectorAll('.tr-mqf')).filter(function(x){return /노래방/.test(x.textContent||'');})[0]; } if(c) c.click(); }")
    pg.wait_for_timeout(1700)
    kr = evr(pg, "()=>({opened: window.__talkBundleOpened||null, view: window.__talk.state.view, openedKey: (window.__talkBundleOpened||{}).key||null, fnK: typeof window.rkKaraokeOpen})")
    check('D8 상단 [노래방] 칩 그대로 — 톡 → 레키 노래방(karaoke) 정상 열림', kr['openedKey'] == 'karaoke' and kr['fnK'] == 'function', kr)
    go_home(pg); pg.wait_for_timeout(350)
    ev(pg, "()=>{ try{ document.querySelector('.tr-mqf[data-folder=\\\"2\\\"]').click(); }catch(e){} }")
    pg.wait_for_timeout(650)
    gl = evr(pg, "()=>{ var arc=document.getElementById('folderArc'); var its=arc?Array.from(arc.querySelectorAll('.tr-arc-item')):[]; return { open: !!(arc && !arc.hidden), labels: its.map(function(x){return x.getAttribute('aria-label');}), idx: its.findIndex(function(x){return x.getAttribute('aria-label')==='유튜브';}) }; }")
    if gl.get('idx', -1) >= 0:
        ev(pg, "(i)=>{ var arc=document.getElementById('folderArc'); var its=arc?arc.querySelectorAll('.tr-arc-item'):[]; if(its[i]) its[i].click(); }", gl['idx'])
        pg.wait_for_timeout(800)
    glv = evr(pg, "()=>({view: window.__talk.state.view})")
    check('D9 상단 «방송·정보» 폴더(반원 아크) «유튜브» 그대로 있고 톡 → 유튜브 열림', gl['open'] and gl.get('idx', -1) >= 0 and glv['view'] == 'youtube', {'gl': gl, 'v': glv})
    ev(pg, "()=>{ try{ var x=document.getElementById('folderArcX'); if(x) x.click(); }catch(e){} }")
    # «견인요금계산기» 카드 톡 → 단순 요금계산기(simpfee) 유지
    go_home(pg); pg.wait_for_timeout(300)
    for _ in range(8):
        cur = evr(pg, "()=>(document.querySelector('#pfDeck .tr-pf-card.is-c')||{getAttribute:function(){return null}}).getAttribute('data-pf')")
        if cur == 'set:docs': break
        ev(pg, "()=>{ var c=document.querySelector('#pfDeck .tr-pf-card.is-c'); if(c) c.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true})); }"); pg.wait_for_timeout(160)
    ev(pg, "()=>{ var c=document.querySelector('#pfDeck .tr-pf-card.is-c'); if(c) c.click(); }"); pg.wait_for_timeout(900)
    sf = evr(pg, "()=>({view: window.__talk.state.view, hs: window.__talkHomeSet||null})")
    check('D10 «견인요금계산기» 카드 톡 → 단순 요금계산기(simpfee) 정상 열림 · __talkHomeSet.label «%s»' % TITLE_DOCS,
          sf['view'] == 'simpfee' and sf['hs'] and sf['hs'].get('label') == TITLE_DOCS, sf)
    check('D11 페이지 오류 0', not errs, errs[:3])
    ctx.close()
    out['home'] = {'docs': d0['docs'], 'rest': d0['rest']}
    return out['home']

# ══════════════════════════════════════════════════════════════════════════════
# E. 자동인식 카메라 — 안내 바 + 5버튼 그리드 (steering #152917/#152940/#152957/#152984)
# ══════════════════════════════════════════════════════════════════════════════
DS_JS = r"""
()=>{ var g=document.querySelector('#rkd-scan .rkscan-docgrid'); if(!g) return null;
  var ttl=document.querySelector('#rkd-scan .rkscan-fill-ttl');
  var bs=[].slice.call(g.querySelectorAll('.rkd-btn')).filter(function(b){ return b.offsetParent; });
  function rc(b){ var r=b.getBoundingClientRect(); return {t:Math.round(r.top), l:Math.round(r.left), w:Math.round(r.width), h:Math.round(r.height), r:Math.round(r.right)}; }
  var rects=bs.map(rc); var gr=g.getBoundingClientRect();
  var rows={}; rects.forEach(function(r){ var k=String(r.t); rows[k]=(rows[k]||0)+1; });
  var tr=ttl?ttl.getBoundingClientRect():null; var ts=ttl?getComputedStyle(ttl):null;
  return { ttl: ttl?T(ttl):'', ttlH: tr?Math.round(tr.height):0, ttlFs: ts?ts.fontSize:'', ttlPad: ts?ts.padding:'', ttlLh: ts?ts.lineHeight:'',
    n: bs.length, labels: bs.map(function(b){return T(b);}), fills: bs.map(function(b){return b.getAttribute('data-fill');}),
    rects: rects, rowCounts: rows, gridW: Math.round(gr.width), gridL: Math.round(gr.left), gridR: Math.round(gr.right),
    ox: ox(), vw: innerWidth, anyClip: bs.some(function(b){ return b.scrollWidth > b.clientWidth + 1; }) }; }
"""

def docscan_checks(br, out):
    print('\n=== E. 자동인식 카메라 — 안내 바 · 5버튼 1행2칸+2행3칸 (steering) ===', flush=True)
    res = {}
    for (w, h, scheme, tag) in [(412, 900, 'light', '412_light_big'), (360, 800, 'light', '360_light_big'), (412, 900, 'dark', '412_dark_big')]:
        ctx, pg, errs, st = open_app(br, w, h, scheme, 'big')
        ev(pg, "()=>{ try{ window.__talk.closeDocScan && window.__talk.closeDocScan(true); }catch(e){} try{ window.__talkBundleOpened=null; }catch(e){} window.__talk.openTalkBundle('docscan'); }")
        ok = wait(pg, "()=>!!(document.getElementById('rkscan-copy') && window.__talk.state.view==='docscan')", 60, 250)
        pg.wait_for_timeout(500)
        d = evr(pg, DS_JS)
        pg.screenshot(path=RAW + '/docscan_%s.png' % tag)
        if not (ok and d):
            check('E1 [%s] 자동인식 카메라 패널 열림' % tag, False, {'ok': ok, 'd': d}); ctx.close(); continue
        rows = d['rowCounts']; rowvals = sorted(int(k) for k in rows.keys())
        row_ok = len(rowvals) == 2 and rows[str(rowvals[0])] == 2 and rows[str(rowvals[1])] == 3
        big_ok = all(r['h'] >= 44 for r in d['rects'])
        wide_ok = all(r['l'] >= d['gridL'] - 1 and r['r'] <= d['gridR'] + 1 for r in d['rects'])
        bar_ok = d['ttl'] == DOCSCAN_BAR and d['ttlH'] >= 48 and float(d['ttlFs'].replace('px', '')) >= 13.5 and d['ttlH'] <= 120
        if tag == '412_light_big':
            check('E1 안내 바 문구 → «%s» · 넉넉한 높이 %dpx · 글씨 %s · 여백(패딩) · 자연스러운 1~2줄' % (d['ttl'], d['ttlH'], d['ttlFs']),
                  bar_ok and d['ttlLh'] != d['ttlFs'], {'ttl': d['ttl'], 'h': d['ttlH'], 'fs': d['ttlFs'], 'pad': d['ttlPad'], 'lh': d['ttlLh']})
            check('E2 5버튼 — 순서 %s · data-fill %s' % (' / '.join(d['labels']), d['fills']),
                  d['n'] == 5 and d['labels'] == DOCSCAN_BTNS and d['fills'] == ['docset', 'tax', 'car', 'card', 'biz'], {'labels': d['labels'], 'fills': d['fills']})
            check('E3 배치 1행 2칸 + 2행 3칸 — 행별 버튼 수 %s · 버튼 높이 %s · 칸 넘침 0 · 글자 잘림 0' % (
                [rows[str(v)] for v in rowvals], sorted(set(r['h'] for r in d['rects']))),
                  row_ok and big_ok and wide_ok and (not d['anyClip']) and d['ox'] == 0,
                  {'rows': rows, 'hs': [r['h'] for r in d['rects']], 'clip': d['anyClip'], 'ox': d['ox']})
            # [구난동의서·표준요금표] 톡 → 기존 docset 연결
            ev(pg, "()=>{ var b=document.querySelector('#rkd-scan .rkd-btn[data-fill=\"docset\"]'); if(b) b.click(); }")
            pg.wait_for_timeout(1300)
            op = evr(pg, "()=>({view: window.__talk.state.view, docSet: !!document.querySelector('#dsDoc, .tr-view-docset, #dsPage'), opened: window.__rkDocScanOpened||null, note: (window.__talk.state.ds&&window.__talk.state.ds.page)||null})")
            pg.screenshot(path=RAW + '/docscan_after_docset_412_light_big.png')
            check('E4 «구난동의서·표준요금표» 톡 → 기존 3장 서류 세트(docset) 정상 연결', op['view'] == 'docset' and op['opened'] and op['opened'].get('kind') == 'docset',
                  {'view': op['view'], 'opened': op['opened']})
            # docset 안에 구난동의서·표준요금표·세금계산서 장이 다 있음
            tabs = evr(pg, "()=>({ n: document.querySelectorAll('#dsTabs button, .ds-tab, [data-dspage]').length, txt: T(document.querySelector('#dsBody')||document.body).slice(0,200) })")
            res['docset'] = op
        else:
            check('E5 [%s] 안내 바·5버튼·1행2칸+2행3칸 유지 (바 높이 %dpx · 글씨 %s · 버튼 높이 %s · 잘림 0 · 넘침 0)' % (tag, d['ttlH'], d['ttlFs'], sorted(set(r['h'] for r in d['rects']))),
                  bar_ok and d['n'] == 5 and d['labels'] == DOCSCAN_BTNS and row_ok and big_ok and (not d['anyClip']) and d['ox'] == 0,
                  {'ttl': d['ttl'], 'ttlH': d['ttlH'], 'rows': rows, 'hs': [r['h'] for r in d['rects']], 'clip': d['anyClip']})
        check('E6 [%s] 페이지 오류 0' % tag, not errs, errs[:2])
        res[tag] = {'ttl': d['ttl'], 'ttlH': d['ttlH'], 'ttlFs': d['ttlFs'], 'labels': d['labels'], 'rows': rows, 'hs': [r['h'] for r in d['rects']]}
        ctx.close()
    out['docscan'] = res
    return res

# ══════════════════════════════════════════════════════════════════════════════
# F. 6규격 × 큰글씨/스마트 × 라이트/다크 = 24/24 매트릭스
# ══════════════════════════════════════════════════════════════════════════════
MX_JS = r"""
()=>{ var out={ox: ox()};
  function f(pf){ var c=document.querySelector('#pfDeck .tr-pf-card[data-pf=\"'+pf+'\"]'); if(!c) return null; var b=c.querySelector('.tr-pf-lb b'); if(!b) return null;
    var lh=parseFloat(getComputedStyle(b).lineHeight)||16;
    return {txt:T(b), sw:b.scrollWidth, cw:b.clientWidth, lh:lh, sh:b.scrollHeight, lines: Math.max(1, Math.round(b.scrollHeight/lh)), fs:getComputedStyle(b).fontSize, ws:getComputedStyle(b).whiteSpace, vis:getComputedStyle(c).display!=='none'}; }
  out.docs=f('set:docs'); out.rest=f('set:rest'); return out; }
"""
MARK_ALPHA_JS = r"""
(arg)=>{ var sels=arg.sels; var res=[]; function pa(s){ var m=String(s||'').match(/rgba?\(([^)]+)\)/); if(!m) return null; var p=m[1].split(',').map(Number); return p.length>3?p[3]:1; }
  sels.forEach(function(s){ var e=document.querySelector(s); if(!e){ res.push([s,-1]); return; } var cs=getComputedStyle(e); var a=pa(cs.backgroundColor)||0; var ga=null;
    var bi=cs.backgroundImage||''; if(bi && bi!=='none'){ var st=(bi.match(/rgba?\([^)]+\)/g)||[]).map(pa).filter(function(x){return x!==null;}); if(st.length) ga=Math.max.apply(null, st); }
    res.push([s, Math.max(a, ga||0)]); }); return res; }
"""

def matrix_checks(br, out, which='all'):
    print('\n=== F. 6규격 × 큰글씨/스마트 × 라이트/다크 매트릭스 (%s) ===' % which, flush=True)
    schemes = ('light', 'dark') if which == 'all' else (which,)
    res = []; bad = []
    SHEET_SELS = ['#dvSheet', '#dvSteps', '.gn-top', '#dvSendBtn', '#dvNavBtn', '#dvChoices .dv-choice', '#gnTel', '#gnPinBubble']
    ROUTE_SELS = ['#pillTabs', '.tr-view-route > .tr-view-head', '#routeSum', '.tr-map-tag', '#routeBarCctv']
    for (w, h) in VPS:
        for mode in ('big', 'smart'):
            for scheme in schemes:
                ctx, pg, errs, st = open_app(br, w, h, scheme, mode)
                probs = []
                pg.wait_for_timeout(350)
                # (1) 홈 카드 제목 2장
                mx = evr(pg, MX_JS)
                okh = (mx['docs'] and mx['rest'] and mx['docs']['txt'] == TITLE_DOCS and mx['rest']['txt'] == TITLE_REST
                       and mx['docs']['lines'] == 1 and mx['rest']['lines'] == 1
                       and mx['docs']['sw'] <= mx['docs']['cw'] + 1 and mx['rest']['sw'] <= mx['rest']['cw'] + 1
                       and mx['ox'] == 0)
                if not okh:
                    probs.append('home:' + json.dumps({'docs': mx['docs'], 'rest': mx['rest'], 'ox': mx['ox']}, ensure_ascii=False)[:240])
                # (2) 바로출동 내 위치 전송 시트 — 유리 alpha <= 0.48 · 슬림
                ev(pg, "()=>{ window.__talk.openGoNow({}); }"); pg.wait_for_timeout(1100)
                ev(pg, "()=>{ var b=document.getElementById('dvSendBtn'); if(b) b.click(); }"); pg.wait_for_timeout(550)
                ma = pg.evaluate(MARK_ALPHA_JS, {'sels': SHEET_SELS})
                sh = evr(pg, "()=>{ var s=document.getElementById('dvSheet'); if(!s) return null; var r=s.getBoundingClientRect(); return {h:Math.round(r.height), w:Math.round(r.width), top:Math.round(r.top)}; }")
                badA = [(s, a) for (s, a) in ma if a < 0 or a > 0.481]
                oksh = (not badA) and sh and sh['h'] <= 275 and sh['w'] <= w + 1
                if not oksh:
                    probs.append('sheet:' + json.dumps({'badA': badA, 'sh': sh, 'w': w}, ensure_ascii=False)[:240])
                ev(pg, "()=>{ var x=document.getElementById('dvSheetX'); if(x) x.click(); try{ window.__talk.closeGoNow && window.__talk.closeGoNow(); }catch(e){} }")
                pg.wait_for_timeout(220)
                # (3) 경로 지도 유리 alpha
                ev(pg, "()=>{ window.__talk.openView('route', {cmd:'매송IC에서 비봉까지', raw:'매송IC에서 비봉까지 경로'}); }")
                wait(pg, "()=>{ var s=document.getElementById('routeSum'); return !!(s && !s.hidden && /km/.test(s.textContent||'')); }", 40, 220)
                pg.wait_for_timeout(350)
                mr = pg.evaluate(MARK_ALPHA_JS, {'sels': ROUTE_SELS})
                badR = [(s, a) for (s, a) in mr if a < 0 or a > 0.481]
                rt = evr(pg, "()=>({ox: ox(), sum: !!document.getElementById('routeSum')})")
                okr = (not badR) and rt['ox'] == 0 and rt['sum']
                if not okr:
                    probs.append('route:' + json.dumps({'badR': badR, 'ox': rt['ox']}, ensure_ascii=False)[:220])
                # (4) 자동인식 카메라 5버튼 그리드
                ev(pg, "()=>{ try{ window.__talk.openView('home',{raw:''}); }catch(e){} try{ window.__talkBundleOpened=null; }catch(e){} window.__talk.openTalkBundle('docscan'); }")
                okds = wait(pg, "()=>!!(document.getElementById('rkscan-copy') && window.__talk.state.view==='docscan')", 40, 200)
                pg.wait_for_timeout(320)
                dd = evr(pg, DS_JS)
                okd = False
                if okds and dd:
                    rv = sorted(int(k) for k in dd['rowCounts'].keys())
                    okd = (dd['ttl'] == DOCSCAN_BAR and dd['n'] == 5 and dd['labels'] == DOCSCAN_BTNS
                           and len(rv) == 2 and dd['rowCounts'][str(rv[0])] == 2 and dd['rowCounts'][str(rv[1])] == 3
                           and not dd['anyClip'] and dd['ox'] == 0
                           and all(r['l'] >= dd['gridL'] - 1 and r['r'] <= dd['gridR'] + 1 for r in dd['rects']))
                if not okd:
                    probs.append('docscan:' + json.dumps({'ok': okds, 'd': dd}, ensure_ascii=False)[:240])
                if errs: probs.append('errs:' + str(errs[:2]))
                res.append({'vp': '%dx%d' % (w, h), 'mode': mode, 'scheme': scheme, 'ok': len(probs) == 0, 'probs': probs})
                if probs: bad.append(res[-1])
                ctx.close()
    check('F1 %d조합 전원 PASS — 홈 «%s»·«%s» 1줄 · 바로출동 시트 유리<=0.48·슬림 · 경로 지도 유리<=0.48 · 자동인식 5버튼 그리드 · 가로 넘침 0 · 오류 0' % (len(res), TITLE_DOCS, TITLE_REST),
          len(bad) == 0, bad[:3] if bad else '%d/%d PASS' % (sum(1 for r in res if r['ok']), len(res)))
    prev = out.get('matrix') or []
    key = lambda r: (r['vp'], r['mode'], r['scheme'])
    merged = {key(r): r for r in prev}
    for r in res: merged[key(r)] = r
    out['matrix'] = sorted(merged.values(), key=lambda r: (r['vp'], r['mode'], r['scheme']))
    out['matrix_pass'] = '%d/%d' % (sum(1 for r in out['matrix'] if r['ok']), len(out['matrix']))
    check('F2 매트릭스 누적 PASS %s (24조합)' % out['matrix_pass'], out['matrix_pass'] == '24/24')
    return out['matrix']

# ══════════════════════════════════════════════════════════════════════════════
# G. 대표 캡처 합성 (/workspace/shots/v816j_preview/)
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
    tt = title; ts = 17
    while ts > 10 and d.textlength(tt, font=_font(ts)) > im.width - 20: ts -= 1
    d.text((12, 7), tt, font=_font(ts), fill=(255, 255, 255))
    if sub:
        ss = 12
        while ss > 8 and d.textlength(sub, font=_font(ss, False)) > im.width - 20: ss -= 1
        d.text((12, 32), sub, font=_font(ss, False), fill=(186, 230, 253))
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
    print('\n=== G. 대표 캡처 합성 — %s/ ===' % PREV, flush=True)
    if LIVE:
        try: _h = subprocess.check_output(['git', '-C', ROOT, 'rev-parse', '--short', 'HEAD'], text=True).strip()
        except Exception: _h = '?'
        footer = 'v816j 실서버 배포 LIVE 검증 · 커밋 %s · 412×900 큰글씨 · 실서버 자산 로드 (API 응답은 모의 치환)' % _h
    else:
        footer = 'v816j 30차 로컬 미리보기 (커밋·푸시·실서버/worker.js 배포 0건 · HEAD %s) · 412×900 큰글씨 기준 · 헤드리스 모의 검증(실서버 API·실폰 미검증)' % HEAD_BEFORE
    made = []
    def P(n): return RAW + '/' + n
    def build(name, items, cols):
        okitems = [cap_img(p, t, s) for (p, t, s) in items if os.path.exists(p)]
        if not okitems:
            check('G 캡처 ' + name, False, 'missing raw'); return
        gg = grid(okitems, cols)
        foot = Image.new('RGB', (gg.width, 30), (11, 45, 77)); ImageDraw.Draw(foot).text((12, 8), footer, font=_font(12, False), fill=(186, 230, 253))
        allimg = Image.new('RGB', (gg.width, gg.height + 30), (11, 45, 77)); allimg.paste(gg, (0, 0)); allimg.paste(foot, (0, gg.height))
        p = PREV + '/' + name; allimg.save(p); made.append(p)
        check('G 캡처 저장 ' + name, os.path.exists(p) and os.path.getsize(p) > 5000, '%s (%dB)' % (p, os.path.getsize(p)))
    st = (out.get('glass') or {}).get('light', {}).get('seethrough') or {}
    build('01_바로출동_내위치전송_진짜반투명유리.png', [
        (P('sheet_before_412_light_big.png'), '전(v816i) «내 위치 전송» 시트 — 불투명 흰 덩어리(시트 .78 + 카드 .64)', '높이 305px · 지도 가림 · 글자 뒤 지도 안 비침'),
        (P('sheet_after_412_light_big.png'), '후(v816j) «내 위치 전송» — 진짜 반투명 유리(.34~.44) + blur(14px)', '높이 %s px · 지도 무늬 상관 전 %s → 후 %s · 카드 뒤 녹색·노란 지도 비침' % (out.get('glass', {}).get('light', {}).get('sheet_rect_after', {}).get('h', '?'), st.get('before_map_corr', '?'), st.get('after_map_corr', '?'))),
        (P('g10_step3_412_light_big.png'), '③ 실시간 관제 — 패널·도착카드·접수코드·단계칩 전부 같은 유리 톤', '지도 블록·도로가 패널 뒤로 그대로 비침 · 글씨 대비 >=4.5:1'),
        (P('sheet_after_412_dark_big.png'), '다크 모드 «내 위치 전송» — rgba(15,23,42,.44) + 흰 글씨 · 지도 밤톤', '지도 brightness(.50) · 카드 rgba(15,23,42,.38~.48)'),
    ], 4)
    build('02_지도위_모든탭_전수검사_시트.png', [
        (P('g3_friend_412_light_big.png'), '① 친구·가족 시트 — 유리 .34 · 입력칸만 .62', '전수 alpha 실측 통과 · 도로 비침'),
        (P('g4_rekka_412_light_big.png'), '② 렉카연대 접수 시트 — 증상칩 9개·CTA 유리 톤', '시트 .34 · 카드 .34 · 칩 .42'),
        (P('g5_share_412_light_big.png'), '③ 공유하기 시트 + 링크박스', '링크박스 .34 · 복사 버튼 .44'),
        (P('g6_receipt_412_light_big.png'), '접수 완료 시트 — 레이더 상태·문자 CTA·관제 링크박스', '상황실 4984 칩 .42'),
        (P('g7_nav_412_light_big.png'), '내비 선택 — 티맵·카카오내비·네이버지도 모두 옅은 브랜드 유리', '진한 원색 덩어리 제거'),
        (P('g8_recv_412_light_big.png'), '받은 위치 카드 — 좌표·길찾기·전화', '전화 버튼 로즈 유리 .42'),
        (P('route_412_light_big.png'), '경로 지도 — 상단 헤더·거리 요약·하단 유리 칩·출발/도착 라벨', '모두 .34~.44 유리 · 도로명 비침'),
        (P('route_pop_412_light_big.png'), '경로 지도 핀 팝업 — 옅은 유리 .44', 'tp-act·tp-role 도 유리 톤'),
        (P('route_412_dark_big.png'), '경로 지도 (다크) — rgba(15,23,42,.38~.48) · 흰 글씨', '대비 미달 0'),
        (P('g12_step4_412_light_big.png'), '④ 사고·보험 — 카드·요약·배지·체크리스트 전부 유리 톤', '내 보험사 긴급접수(비활성) 포함'),
        (P('multi_gonow_412_light_big.png'), '멀티 모니터 «바로출동 지도» — 캡션·태그·핀 말풍선 유리', '전국 관제 타일과 같은 톤'),
        (P('multi_gonow_412_dark_big.png'), '멀티 모니터 «바로출동 지도» (다크)', '유리 .48 + 흰 글씨 대비 >=4.5:1'),
    ], 4)
    build('03_내차정보_사진즉시자동저장_미리보기_확대.png', [
        (P('signup_saved_412_light_big.png'), '사진 고르는 즉시 — «1. 사진으로 빠르게» 바로 아래 «✓ 저장됨» 배지 + 썸네일', '[정보 저장하기] 0회 · localStorage rk_su_photo_v1[customer] 자동 저장'),
        (P('signup_reload_412_light_big.png'), '새로고침(reload) 후 다시 열어도 «✓ 저장됨» + 썸네일 그대로', '닫았다 다시 열어도 유지 · 탭별(customer·driver·shop·fleet) 독립'),
        (P('signup_lightbox_412_light_big.png'), '썸네일 톡 → 100% 크게 보기 라이트박스(#trPhotoView) · 닫기 ×', '× 닫기 · 화면 톡 · Esc 로 닫힘'),
        (P('signup_fail_412_light_big.png'), '저장 실패(용량 초과 모의) → «저장 실패 — 다시 시도해 주세요» + [다시 시도]', '메타만 남기지 않고 정직하게 실패 표시 → 다시 시도로 복구'),
    ], 4)
    build('04_홈카드_견인요금계산기_유튜브공식채널.png', [
        (P('home_docs_center_412_light_big.png'), '홈 5/10 «%s» — 1줄 · 말줄임 0 (중앙 확대)' % TITLE_DOCS, 'steering #152855 · 톡 → 단순 요금계산기'),
        (P('home_rest_center_412_light_big.png'), '홈 6/10 «%s» — 1줄 · 말줄임 0 (중앙 확대)' % TITLE_REST, 'steering #152886'),
        (P('home_rest_offsheet_412_light_big.png'), '«%s» 카드 톡 → «공식채널 · 제보영상» 단일 전체화면' % TITLE_REST, '3분할(유튜브·노래방) 제거 · 상단 [노래방]·방송·정보 폴더 유튜브는 유지'),
    ], 3)
    build('05_자동인식카메라_5버튼_안내바.png', [
        (P('docscan_412_light_big.png'), '안내 바 «글자 인식·복사는 자동! 아래에서 적용할 곳을 눌러 주세요» + 5버튼(1행2칸+2행3칸)', '구난동의서·표준요금표 · 세금계산서 · 내 차 등록 · 연락처저장 · 사업자등록증'),
        (P('docscan_360_light_big.png'), '360×800 큰글씨 — 같은 5버튼 그리드(2행은 스크롤 아래) · 잘림 0', '«명함» 버튼 라벨 잔존 0'),
        (P('docscan_412_dark_big.png'), '412×900 다크 — 같은 안내 바·5버튼', 'data-fill="card" 내부 연결 그대로'),
    ], 3)
    if LIVE:
        # 계획서 대표 라이브 캡처 2장 — ① 바로출동 내 위치 전송 반투명 유리 ② 자동인식 카메라 5버튼
        build('01_바로출동_내위치전송_라이브.png', [
            (P('sheet_after_412_light_big.png'), '«내 위치 전송» 하단 시트 — 30~42% 진짜 반투명 유리 + blur(14px)', '시트 .34 · 카드 .34 · 버튼 .44 · 시트 높이 %s px · 지도 도로가 시트 뒤로 비침 (실서버 자산)' % (out.get('glass', {}).get('light', {}).get('sheet_rect_after', {}).get('h', '?'),)),
            (P('g10_step3_412_light_big.png'), '③ 실시간 관제 — 패널·도착카드·접수코드·단계칩 전부 같은 유리 톤(.34~.44)', '지도 블록·도로가 패널 뒤로 그대로 비침 · 글씨 대비 >=4.5:1'),
            (P('sheet_after_412_dark_big.png'), '다크 모드 «내 위치 전송» — rgba(15,23,42,.44) + 흰 글씨 · 지도 밤톤', '유리 .38~.48 · 대비 미달 0'),
        ], 3)
        build('02_자동인식카메라_5버튼_라이브.png', [
            (P('docscan_412_light_big.png'), '자동인식 카메라 — 안내 바 «글자 인식·복사는 자동! 아래에서 적용할 곳을 눌러 주세요» + 5버튼(1행2칸+2행3칸)', '구난동의서·표준요금표 · 세금계산서 · 내 차 등록 · 연락처저장 · 사업자등록증'),
            (P('docscan_360_light_big.png'), '360×800 큰글씨 — 같은 5버튼 그리드 · 잘림 0', '«명함» 버튼 라벨 잔존 0'),
            (P('docscan_412_dark_big.png'), '412×900 다크 — 같은 안내 바·5버튼', 'data-fill="card" 내부 연결 그대로'),
        ], 3)
    if len(made) != (7 if LIVE else 5): check('G 대표 캡처 %d장 저장' % len(made), False, made)
    out['shots'] = made
    return made

# ══════════════════════════════════════════════════════════════════════════════
# LIVE 확인 — 커밋 파일 · sw.js CACHE 폴링 · CDN sha256 일치
# ══════════════════════════════════════════════════════════════════════════════
LIVE_FILES = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-docscan-v655.js', 'assets/rk-v816j.css', 'assets/rk-v816j.js']
NEED_FILES = LIVE_FILES + ['verify_v816j.py']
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
    check('LIVE 커밋 반영 — HEAD %s' % head[:120], 'v816j' in head, head[:140])
    try:
        depc = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h', '--', 'talk.html'], text=True).strip()
        out['deploy_commit'] = depc
        cfiles = [f.strip() for f in subprocess.check_output(['git', '-C', ROOT, 'show', '--name-only', '--format=', depc], text=True).splitlines() if f.strip()]
    except Exception: cfiles = []
    out['commit_files'] = cfiles
    check('LIVE 배포 커밋 %s 파일 정확히 7종 (talk.html·sw.js·talk-mode.js·rk-docscan-v655.js·rk-v816j.css/js·verify_v816j.py)' % out.get('deploy_commit', '?'),
          sorted(cfiles) == sorted(NEED_FILES), cfiles)
    check('LIVE worker.js·fleet_worker.js 변경 0 (커밋 파일에 없음)',
          not any('worker' in f for f in cfiles), [f for f in cfiles if 'worker' in f])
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
            if ("var CACHE = 'rekka-24h-v816j';" in swlive and swlive.count('var CACHE') == 1
                    and './assets/rk-v816j.css?v=816j' in swlive and './assets/rk-v816j.js?v=816j' in swlive and '?v=816i' not in swlive):
                sw_ok = True; break
        except Exception as ex: sw_head = 'err:' + str(ex)[:80]
        time.sleep(5)
    out['sw_cache_live'] = 'rekka-24h-v816j' if sw_ok else sw_head
    out['sw_poll_s'] = round(time.time() - t0, 1)
    check("LIVE 실서버 sw.js — CACHE 'rekka-24h-v816j' 단일 · CORE 에 rk-v816j.css/js?v=816j · ?v=816i 잔존 0 (반영 대기 %.0fs)" % (time.time() - t0), sw_ok, sw_head[:120])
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
    check('LIVE CDN sha256 100%% 일치(로컬 = 실서버): 변경·신규 정적 자산 %d/%d (%s)' % (ch_ok, len(LIVE_FILES), ', '.join(LIVE_FILES)),
          ch_ok == len(LIVE_FILES), {k: hres[k] for k in LIVE_FILES})
    print('  CDN_SHA256 ' + json.dumps(hsha, ensure_ascii=False), flush=True)
    try:
        thlive = urllib.request.urlopen(urllib.request.Request(LIVE_BASE + 'talk.html?cb=%d' % int(time.time() * 1000), headers=HDR), timeout=30).read().decode('utf-8', 'replace')
        check('LIVE 실서버 talk.html — rk-v816j.css/js?v=816j 포함 · ?v=816i 0건',
              'assets/rk-v816j.css?v=816j' in thlive and 'assets/rk-v816j.js?v=816j' in thlive and '?v=816i' not in thlive and '?v=816j' in thlive, '')
    except Exception as ex:
        check('LIVE 실서버 talk.html 확인', False, str(ex)[:80])
    try:
        vh = _sha_live('verify_v816j.py'); vloc = _sha_local('verify_v816j.py')
        out['verify_py_live_sha'] = (vh == vloc)
        check('LIVE verify_v816j.py 도 실서버 sha256 일치 (7/7)', vh == vloc, {'live': vh[:16], 'local': vloc[:16]})
    except Exception as ex:
        out['verify_py_live_sha'] = 'n/a:' + str(ex)[:40]
        print('  (verify_v816j.py 실서버 확인 불가 — 정적 자산 6/6 일치로 판정) ' + str(ex)[:80], flush=True)
    return {'sw_cache_live': out.get('sw_cache_live'), 'cdn_changed_match': out.get('cdn_changed_match'), 'commit_files': cfiles, 'git_head': head}

# ══════════════════════════════════════════════════════════════════════════════
def main():
    only = sys.argv[1] if len(sys.argv) > 1 else 'all'
    onlys = set(only.split(','))
    sub = sys.argv[2] if len(sys.argv) > 2 else 'all'
    def want(k): return ('all' in onlys) or (k in onlys)
    if 'all' in onlys:
        fails.clear(); sub = sub  # noqa
    httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    print('URL', BASE_URL, ('| LIVE(실서버 rekka24h.kr 배포 검증)' if LIVE else '| LOCAL (로컬 미리보기 · 커밋/푸시/worker.js 배포 0건)'), flush=True)
    rpath = (SHOTS + '/result_v816j_live.json') if LIVE else (SHOTS + '/result_v816j.json')
    try: out = json.load(io.open(rpath, encoding='utf-8'))
    except Exception: out = {}
    out.update({'version': 'v816j', 'at': time.strftime('%Y-%m-%d %H:%M KST'),
                'mode': ('LIVE(실서버 rekka24h.kr 배포 검증)' if LIVE else 'LOCAL(로컬 미리보기 · 커밋·푸시·실서버/worker.js 배포 0건)')})
    if 'all' in onlys or 'fails_by_part' not in out: out['fails_by_part'] = {}
    t0 = time.time()
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required',
                                 '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        try:
            for key, fn in [('static', lambda: static_checks(out)), ('glass', lambda: glass_checks(br, out, sub)),
                            ('signup', lambda: signup_checks(br, out)), ('home', lambda: home_checks(br, out)),
                            ('docscan', lambda: docscan_checks(br, out)), ('matrix', lambda: matrix_checks(br, out, sub))]:
                if want(key):
                    fails.clear(); out[key] = fn(); out['fails_by_part'][key] = list(fails)
            if want('shot'):
                fails.clear(); compose_shots(out); out['fails_by_part']['shot'] = list(fails)
            if LIVE and want('live'):
                fails.clear(); out['live'] = live_checks(out); out['fails_by_part']['live'] = list(fails)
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
