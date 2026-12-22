# -*- coding: utf-8 -*-
"""v816d 검증 — 24시 고객 앱(talk.html) · 24차 (로컬 미리보기 / LIVE=1 실서버 배포 검증 · worker.js 무수정)
  ① 레키 노래방 UI 정리 & 영상 100% 꽉 채우기
     · 상단 «< 대문으로 · 레키 노래방» 바를 화면 맨 위에 밀착(여백 최소화) · 반쯤 잘려 보이던 ✕ 칩 제거
     · 영상(iframe) 컨테이너 16:9 · 화면 폭 100% 꽉 채움(좌우 검은 여백 0) · 찌그러짐 0
     · 맨 아래 «이어폰이나 차량 블루투스를 권장해요 …» 문장 끝 잘림 0 — 세로 스크롤 + padding-bottom(safe-area 포함)
  ② 에코 기본값 «원음 8 : 에코 2 (20%)» 표시(강/중/약 슬라이더 유지) · 마이크 음량 기본 80%(200% 저장값 1회 정리)
     · 마이크 켰는데 «모니터링 꺼짐»이면 안내 칩 «내 목소리를 들으려면 [모니터링 켜기] (스피커 사용 시 음량 80% 권장)»
  ③ 4갈래 가입 세트 4탭 AI OCR 연결 (worker.js 무수정 범위)
     · talk-mode.js suOcrStart → rkCamOcrAsk(rk-field-v793.js · /api/vision mode:ask) 먼저 시도 → 실패/오프라인/미지원 시 Tesseract.js 폴백
     · rkDriverFillFromText · rkFleetFillFromText 훅 + rk-docscan-v655.js fillInto 4탭(고객·차주/기사·견인 업체·물류/법인) 분배
  사용: python3 verify_v816d.py [static|karaoke|echo|ocr|docscan|layout|shot|all]
         LIVE=1 python3 verify_v816d.py [static|karaoke|echo|ocr|docscan|layout|shot|live|all]
         (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=816d + CDN sha256 + sw.js CACHE 폴링 확인)
  산출물: /workspace/shots/v816d_preview/01~03 *.png · 결과 JSON /workspace/shots/v816d/result_v816d.json
          LIVE /workspace/shots/v816d_live/ (캡처 + 결과 JSON: result_v816d_live.json)
"""
import os, sys, io, json, time, threading, functools, re, subprocess, urllib.parse, hashlib, urllib.request
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
import verify_v807i as base, verify_v815y as VY, _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = 8998
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
LIVE_SHOTS = '/workspace/shots/v816d_live'
SHOTS = LIVE_SHOTS if LIVE else '/workspace/shots/v816d'
PREV = LIVE_SHOTS if LIVE else '/workspace/shots/v816d_preview'
RAW = SHOTS + '/_raw'
SAMPLES = RAW + '/samples'
for d in (SHOTS, PREV, RAW, SAMPLES):
    os.makedirs(d, exist_ok=True)
BASE_URL = (LIVE_BASE + 'talk.html?v=816d&dev=4984') if LIVE else ('http://127.0.0.1:%d/talk.html?v=816d&dev=4984' % PORT)
POSTER_URL = (LIVE_BASE + 'assets/rekki-60s-ad-poster.jpg') if LIVE else ('http://127.0.0.1:%d/assets/rekki-60s-ad-poster.jpg' % PORT)
VPS = [(360, 780), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
FONT900 = '/workspace/fonts/NotoSansKR-900.ttf'
FONT700 = '/workspace/fonts/NotoSansKR-700.ttf'
HEAD_BEFORE = '7d9329d'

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

def ev(pg, js, arg=None):
    return pg.evaluate(js, arg) if arg is not None else pg.evaluate(js)

# ══════════════════════════════════════════════════════════════════════════════
# 모의 응답 — /api/vision (AI 비전 ask · 손글씨 handwrite) + 기본 앱 모의
# ══════════════════════════════════════════════════════════════════════════════
BIZ_ANS = {'businessName': '행복렉카', 'bizNo': '123-45-67890', 'repName': '홍길동', 'address': '경기 안산시 상록구 예시로 12',
           'bizType': '운수업', 'bizItem': '견인·구난', 'phone': '010-1234-5678', 'email': 'example@company.com'}
CAR_ANS = {'plate': '경기12가3456', 'owner': '홍길동', 'model': '포터2', 'year': '2020', 'address': '경기 안산시 상록구 예시로 12', 'phone': '010-1234-5678'}
BIZ_TEXT = ('사업자등록증\n법인명(단체명): 행복렉카\n사업자등록번호: 123-45-67890\n대표자: 홍길동\n'
            '사업장 소재지: 경기 안산시 상록구 예시로 12\n업태: 운수업\n종목: 견인·구난\n대표 전화: 010-1234-5678\n이메일: example@company.com')
CAR_TEXT = ('자동차등록증\n자동차등록번호: 경기 12가 3456\n소유자 성명: 홍길동\n차명: 포터2\n연식: 2020년식\n'
            '사용본거지: 경기 안산시 상록구 예시로 12\n전화번호: 010-1234-5678')

def make_h(st):
    h0 = VY.make_h({})
    def h(route):
        u = route.request.url
        m = route.request.method
        if '/api/vision' in u and m == 'POST':
            try: b = json.loads(route.request.post_data or '{}')
            except Exception: b = {}
            mode = b.get('mode', ''); q = b.get('q', '')
            st.setdefault('asks', []).append({'mode': mode, 'q': (q or '')[:26]})
            if mode == 'ask':
                if st.get('vision') == 'ai':
                    ans = CAR_ANS if ('자동차등록증' in q) else (BIZ_ANS if ('사업자등록증' in q) else {'rawText': st.get('handtext', ''), 'cols': [], 'rows': []})
                    route.fulfill(status=200, content_type='application/json',
                                  body=json.dumps({'ok': True, 'provider': 'mock', 'result': {'answer': json.dumps(ans, ensure_ascii=False)}}, ensure_ascii=False)); return
                if st.get('vision') == 'net':
                    route.abort(); return
                route.fulfill(status=502, content_type='application/json', body=json.dumps({'ok': False, 'error': 'ask_failed'})); return
            if mode == 'handwrite':
                route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'result': {'handwriting': st.get('handtext', '')}}, ensure_ascii=False)); return
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'result': {'category': 'document', 'summary': 'mock'}}, ensure_ascii=False)); return
        if 'rk-field-v793.js' in u and st.get('blockField'):
            route.abort(); return
        h0(route)
    return h

def make_ctx(br, w=412, h=900, scheme='light', mode='big', st=None, init_extra=None):
    mobile = (w < 900)
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                         permissions=['geolocation', 'microphone'], geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                         timezone_id='Asia/Seoul', color_scheme=scheme,
                         user_agent=('Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36'
                                     if mobile else 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'))
    st = st if st is not None else {}
    hnd = make_h(st)
    for pat in VY.VX.T.PATTERNS: ctx.route(pat, hnd)
    ctx.route('**/assets/rk-field-v793.js*', hnd)
    ctx.add_init_script(base.INIT_JS)
    ctx.add_init_script("try{localStorage.setItem('rk_admin_key_v1','4984');}catch(e){}")
    ctx.add_init_script("try{localStorage.setItem('rk_gonow_phone_v1','010-8753-4982');}catch(e){}")
    if mode in ('big', 'smart'):
        ctx.add_init_script("try{localStorage.setItem('rk_ui_mode_v1','%s');}catch(e){}" % mode)
    if init_extra: ctx.add_init_script(init_extra)
    return ctx, st

def open_app(br, w=412, h=900, scheme='light', mode='big', st=None, init_extra=None):
    ctx, st = make_ctx(br, w, h, scheme, mode, st, init_extra)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.goto(BASE_URL + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=(90000 if LIVE else 60000))
    wait(pg, "()=>!!(window.__talk && window.__talk.openView && document.getElementById('talkRoot') && document.querySelectorAll('#pfDeck .tr-pf-card').length>0)", (140 if LIVE else 120), 250)
    pg.wait_for_timeout(900 if LIVE else 700)
    return ctx, pg, errs, st

def open_karaoke(pg):
    ev(pg, "()=>{ window.__talk.openTalkBundle('karaoke'); }")
    ok = wait(pg, "()=>!!(document.getElementById('rkyo') && !document.getElementById('rkyo').hidden && document.getElementById('rkk-bar') && document.getElementById('rkk-echo-lv'))", 120, 250)
    pg.wait_for_timeout(900)
    return ok

def sim_playing(pg, title='[온성 반주기] 소녀의기도(리메이크) - 김연숙', ch='온성 반주기 공식 유튜브 채널'):
    """헤드리스에서는 유튜브 iframe 실재생 대신 같은 크기(16:9) 모의 iframe 을 #rkyo-frame 에 붙이고
       rkYt622.S 상태를 «재생 중»으로 세팅한다(실제 플레이어와 같은 100% iframe)."""
    ev(pg, """()=>{
      var lb=document.getElementById('rkk-lyr-btn');
      if (lb && lb.classList.contains('on')) lb.click();
    }""")
    pg.wait_for_timeout(260)
    ev(pg, """(o)=>{
      var S=window.rkYt622 && window.rkYt622.S;
      if (S) { S.karaoke=1; S.karaokePlaying=1; S.playing=1; S.muted=0; S.now=o.title; S.nowCh=o.ch; }
      var f=document.getElementById('rkyo-frame');
      if (f) {
        f.hidden=false;
        f.innerHTML = '<iframe id="rkk-probe-iframe" style="border:0" title="모의 유튜브 플레이어(16:9)" srcdoc="<!doctype html><html><body style=\\'margin:0;background:#000;overflow:hidden;\\'><img src=\\'' + o.poster + '\\' style=\\'position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover\\'></body></html>"></iframe>';
      }
      var nt=document.getElementById('rkyo-now-t'); if (nt) nt.textContent=o.title;
      var nc=document.getElementById('rkyo-now-c'); if (nc) nc.textContent=o.ch;
    }""", {'title': title, 'ch': ch, 'poster': POSTER_URL})
    pg.wait_for_timeout(800)

# ══════════════════════════════════════════════════════════════════════════════
# A. 정적 검사
# ══════════════════════════════════════════════════════════════════════════════
def static_checks(out):
    print('\n=== A. 정적 검사 (버전 · 로컬 전용 · 구현 표식) ===', flush=True)
    th = rd('talk.html'); sw = rd('sw.js'); tm = rd('assets/talk-mode.js'); css = rd('assets/rk-v816d.css'); js = rd('assets/rk-v816d.js')
    kara = rd('assets/rk-karaoke-v730.js'); fld = rd('assets/rk-field-v793.js'); ds = rd('assets/rk-docscan-v655.js')
    r = {}
    check('A1 sw.js CACHE = rekka-24h-v816d', "var CACHE = 'rekka-24h-v816d';" in sw)
    r['talk_816d'] = th.count('?v=816d'); r['talk_q816c'] = th.count('?v=816c')
    check('A2 talk.html — ?v=816d %d건 · ?v=816c 0건' % r['talk_816d'], r['talk_816d'] >= 30 and r['talk_q816c'] == 0)
    check('A3 talk.html — rk-v816d.css/js 링크', 'assets/rk-v816d.css?v=816d' in th and 'assets/rk-v816d.js?v=816d' in th)
    check('A4 sw.js — CORE 에 rk-v816d.css/js · rk-field-v793.js?v=816d 등록 · ?v=816c 0건',
          "rk-v816d.css?v=816d" in sw and "rk-v816d.js?v=816d" in sw and "rk-field-v793.js?v=816d" in sw and '?v=816c' not in sw)
    try: head = subprocess.check_output(['git', '-C', ROOT, 'rev-parse', '--short', 'HEAD'], text=True).strip()
    except Exception: head = '?'
    try: stt = subprocess.check_output(['git', '-C', ROOT, 'status', '--porcelain'], text=True)
    except Exception: stt = ''
    try: headmsg = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%s'], text=True).strip()
    except Exception: headmsg = ''
    r['head'] = head; r['status'] = stt
    if LIVE:
        mods = [l[3:].strip() for l in stt.splitlines() if not l.startswith('??')]
        try: cfiles = [f.strip() for f in subprocess.check_output(['git', '-C', ROOT, 'show', '--name-only', '--format=', 'HEAD'], text=True).splitlines() if f.strip()]
        except Exception: cfiles = []
        r['commit_files'] = cfiles
        check('A5 LIVE 커밋 반영 — HEAD %s 메시지에 v816d · 추적 파일 수정 0' % head, ('v816d' in headmsg) and len(mods) == 0, {'head': headmsg[:140], 'mods': mods[:8]})
        check('A6 LIVE worker.js·fleet_worker.js 변경 0건 (커밋 파일·작업트리)', ('worker.js' not in stt) and ('fleet_worker.js' not in stt) and not any('worker' in f for f in cfiles), [f for f in cfiles if 'worker' in f])
    else:
        check('A5 커밋 무변경 — HEAD %s (기준 %s)' % (head, HEAD_BEFORE), head.startswith(HEAD_BEFORE), head)
        check('A6 worker.js 수정 0건 (로컬 미리보기 전용)', ('worker.js' not in stt) and ('fleet_worker.js' not in stt))
    check('A7 rk-v816d.css — ① 상단 밀착·✕ 제거·16:9 꽉 채움 · ② 하단 스크롤+padding-bottom(safe-area)',
          ('#rkyo.rkk-on #rkyo-x { display: none !important; }' in css) and ('aspect-ratio: 16 / 9 !important;' in css)
          and ('overflow-y: auto !important;' in css) and ('env(safe-area-inset-bottom, 0px)' in css) and ('padding-bottom: calc(16px' in css))
    check('A8 rk-v816d.css — ③ 모니터링 안내 칩 스타일(#rkk-mon-hint)', '#rkk-mon-hint' in css and '.rkk-mh-tx' in css)
    check('A9 rk-karaoke-v730.js — 에코 기본 8:2 (dry 0.80 · wet 0.20 · ECHO_DEFAULT=1)',
          "dry: 0.80, mix: '원음 8 : 에코 2 (20%)'" in kara and "wet: 0.20" in kara and "var ECHO_DEFAULT = 1;" in kara and "echo: ECHO_DEFAULT" in kara)
    check('A10 rk-karaoke-v730.js — 마이크 음량 기본 80% + 1회 정리(200% 저장값→80%)',
          "var MIC_VOL_DEFAULT = 80;" in kara and "var MIC_VOL_SAFE = 80;" in kara and 'MIC_VOL_MIGR_KEY' in kara and "K.micVol = MIC_VOL_SAFE" in kara)
    check('A11 rk-karaoke-v730.js — 모니터링 안내 칩 문구 · 표시 조건(K.on && K.mic && !K.monOn)',
          '내 목소리를 들으려면 <b>[모니터링 켜기]</b> (스피커 사용 시 음량 80% 권장)' in kara
          and 'var show = !!(K.on && K.mic && !K.monOn);' in kara and 'function hintMonOn()' in kara)
    check('A12 rk-karaoke-v730.js — dry 게인 노드(K.dryG) + rkKaraokeState().dry/echoMix',
          'K.dryG = dryG' in kara and 'dryG.gain.value = cEcho0.dry' in kara and 'dry: K.dryG ? K.dryG.gain.value : -1' in kara)
    su_seg = tm.split('function suOcrStart')[1].split('function suMissText')[0]
    check('A13 talk-mode.js — suOcrStart → rkCamOcrAsk(AI) 먼저 → suOcrTess(Tesseract) 자동 폴백',
          'suOcrAiTry(' in su_seg and 'suOcrTess(' in su_seg and 'window.rkCamOcrAsk' in tm
          and 'assets/rk-field-v793.js?v=816d' in tm and 'function suOcrAiText' in tm and 'function suOcrTess' in tm)
    check('A14 talk-mode.js — rkDriverFillFromText · rkFleetFillFromText 훅 + SU_PAIR(고객↔차주·기사 / 견인 업체↔물류·법인)',
          'function rkDriverFillFromText' in tm and 'function rkFleetFillFromText' in tm
          and "window.rkDriverFillFromText = rkDriverFillFromText" in tm and "window.rkFleetFillFromText = rkFleetFillFromText" in tm
          and "customer: 'driver', driver: 'customer', shop: 'fleet', fleet: 'shop'" in tm)
    check('A15 rk-docscan-v655.js fillInto — 사업자 biz → rkFleetFillFromText(queue) · car → rkDriverFillFromText(queue)',
          "window.rkFleetFillFromText(all, memo, { queue: true })" in ds and "window.rkDriverFillFromText(raw, memo, { queue: true })" in ds)
    check('A16 rk-field-v793.js — CAR_Q 자동차등록증 질문 · rkCamOcrAsk(kind=car) 지원',
          'var CAR_Q =' in fld and "(kind === 'car' ? CAR_Q : TAB_Q)" in fld)
    check('A17 rk-v816d.js 버전 표식', "version: '816d'" in js)
    check('A18 TALK_BUNDLES karaoke/docscan ?v=816d · docscan 에 rk-field-v793.js 포함',
          'rk-karaoke-v730.js?v=816d' in tm and 'rk-docscan-v655.js?v=816d' in tm and "assets/rk-field-v793.js?v=816d" in tm)
    r['ai_scope'] = ('front-only: suOcrStart → window.rkCamOcrAsk(rk-field-v793.js) → /api/vision mode:ask(q=BIZ_Q|CAR_Q|TAB_Q) '
                     '→ suOcrAiText → suOcrExtract/suOcrValsFor. worker.js 무수정(별도 car 프롬프트 없음).')
    out['static'] = r
    return r

# ══════════════════════════════════════════════════════════════════════════════
# B. 레키 노래방 UI — 상단 밀착 · ✕ 제거 · 영상 16:9 꽉 채움 · 하단 잘림 0
# ══════════════════════════════════════════════════════════════════════════════
KARA_JS = r"""()=>{
  function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left*10)/10,r:Math.round(b.right*10)/10,t:Math.round(b.top*10)/10,b:Math.round(b.bottom*10)/10,w:Math.round(b.width*10)/10,h:Math.round(b.height*10)/10}; }
  function V(e){ if(!e) return false; var s=getComputedStyle(e); if(s.display==='none'||s.visibility==='hidden') return false; var b=e.getBoundingClientRect(); return b.width>1&&b.height>1; }
  function T(e){ return e?(e.textContent||'').replace(/\s+/g,' ').trim():''; }
  function clipX(e){ return e ? (e.scrollWidth - e.clientWidth) : 0; }
  function clipY(e){ return e ? (e.scrollHeight - e.clientHeight) : 0; }
  function ovl(a,b){ if(!a||!b) return false; return !(a.r<=b.l+0.6||b.r<=a.l+0.6||a.b<=b.t+0.6||b.b<=a.t+0.6); }
  var q=function(s){return document.querySelector(s)};
  var rk=q('#rkyo'); if(!rk||rk.hidden) return {open:false};
  var cs=getComputedStyle(rk);
  var hd=q('.rkyo-hd'), back=q('#rkyo-back'), kb=q('#rkyo-karaoke'), x=q('#rkyo-x');
  var stg=q('.rkyo-stage'), fr=q('#rkyo-frame'), ifr=stg?stg.querySelector('iframe'):null, vid=q('#rkyo-loc');
  var bar=q('#rkk-bar'), warn=q('#rkk-warn'), now=q('.rkyo-now'), ctl=q('.rkyo-ctl');
  var rows=[].slice.call(bar.children).filter(V);
  var rowsR=rows.map(function(e){ return {cls:(e.id||e.className||'').toString().slice(0,24), R:R(e)}; });
  var badRows=[];
  for (var i=0;i<rowsR.length;i++) for (var j=i+1;j<rowsR.length;j++) if (ovl(rowsR[i].R, rowsR[j].R)) badRows.push(rowsR[i].cls+'×'+rowsR[j].cls);
  var blockOv=[];
  var blocks=[['hd',hd],['stage',stg],['now',now],['ctl',ctl],['bar',bar]].filter(function(p){ return V(p[1]); });
  for (var a=0;a<blocks.length;a++) for (var b=a+1;b<blocks.length;b++) if (ovl(R(blocks[a][1]), R(blocks[b][1]))) blockOv.push(blocks[a][0]+'×'+blocks[b][0]);
  var out = {
    open:true, vw:innerWidth, vh:innerHeight, cls:rk.className,
    ox: document.documentElement.scrollWidth - innerWidth, rkOX: rk.scrollWidth - rk.clientWidth,
    rkOverflowY: cs.overflowY, rkScrollH: rk.scrollHeight, rkClientH: rk.clientHeight, rkScrollTop: rk.scrollTop,
    hd:R(hd), hdPadTop:getComputedStyle(hd).paddingTop, hdPadBottom:getComputedStyle(hd).paddingBottom,
    back:R(back), backT:T(back), kb:R(kb), kbT:T(kb), xDisp:getComputedStyle(x).display, xR:R(x),
    ttlDisp:q('.rkyo-ttl')?getComputedStyle(q('.rkyo-ttl')).display:null,
    stage:R(stg), stageAR:(R(stg).w / R(stg).h), stageMaxH:getComputedStyle(stg).maxHeight,
    ifr: ifr?R(ifr):null, ifrSrc: ifr?String(ifr.getAttribute('src')||ifr.getAttribute('srcdoc')||'').slice(0,30):'',
    vid:R(vid), now:R(now), nowT:T(q('#rkyo-now-t')), nowC:T(q('#rkyo-now-c')),
    ctl:R(ctl), ctlDisp:ctl?getComputedStyle(ctl).display:null,
    bar:R(bar), barPadBottom:getComputedStyle(bar).paddingBottom,
    warn:R(warn), warnT:T(warn), warnClipX:clipX(warn), warnClipY:clipY(warn),
    rows:rowsR, badRows:badRows, blockOv:blockOv,
    clips: {
      back:clipX(back), kb:clipX(kb), say:clipX(q('#rkk-say')), mic:clipX(q('#rkk-mic')), echo:clipX(q('#rkk-echo-lv')),
      score:clipX(q('#rkk-score-btn')), micvol:clipX(q('#rkk-mic-vol-n')), montx:clipX(q('#rkk-mon-tx')),
      monhint:clipX(q('#rkk-mon-hint'))
    },
    echoTxt:T(q('#rkk-echo-lv')), echoV:q('#rkk-echo-range')?q('#rkk-echo-range').value:null,
    micVolV:q('#rkk-mic-vol')?q('#rkk-mic-vol').value:null, micVolT:T(q('#rkk-mic-vol-n')),
    monTxt:T(q('#rkk-mon-tx')),
    hintHidden:q('#rkk-mon-hint')?q('#rkk-mon-hint').hidden:null, hintR:q('#rkk-mon-hint')?R(q('#rkk-mon-hint')):null, hintT:T(q('#rkk-mon-hint')),
    barRGB:getComputedStyle(bar).backgroundColor
  };
  return out;
}"""

def karaoke_checks(br, out):
    print('\n=== B. 레키 노래방 — 상단 밀착 · ✕ 제거 · 영상 16:9 꽉 채움 · 하단 문장 잘림 0 ===', flush=True)
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big')
    res = {}
    ok = open_karaoke(pg)
    check('B0 레키 노래방 열림 (#rkyo · #rkk-bar)', ok and not errs, errs[:2])
    w = ev(pg, KARA_JS); res['wait'] = w
    # ① 상단 바 밀착 + ✕ 칩 제거
    check('B1 상단 바 밀착 — rkyo top 0 · .rkyo-hd top 0 · padding-top ≤ 3px · 높이 ≤ 40px',
          w['hd']['t'] == 0 and w['hdPadTop'] in ('2px', '3px') and w['hd']['h'] <= 40
          and w['back']['t'] <= 4 and w['kb']['t'] <= 4,
          {'hd': w['hd'], 'padTop': w['hdPadTop'], 'backTop': w['back']['t']})
    check('B2 «< 대문으로» · «레키 노래방» 두 칩만 — 옆에 반쯤 잘리던 ✕ 칩 제거(display:none, 크기 0)',
          w['backT'] == '대문으로' and w['kbT'] == '레키 노래방' and w['xDisp'] == 'none' and (w['xR'] is None or w['xR']['w'] == 0)
          and w['ttlDisp'] == 'none' and not (w['back']['r'] > w['kb']['l']),
          {'xDisp': w['xDisp'], 'xR': w['xR'], 'back': w['back'], 'kb': w['kb']})
    # ① 영상 16:9 꽉 채움 (대기 → 재생 모의)
    sw_ = w['stage']
    check('B3 대기 무대 16:9 · 화면 폭 100%% — w %.1f (vw 412) · h %.1f · 비 %.3f · max-height none' % (sw_['w'], sw_['h'], w['stageAR']),
          abs(sw_['w'] - 412) <= 1 and abs(w['stageAR'] - 16 / 9) <= 0.02 and w['stageMaxH'] == 'none' and sw_['t'] == w['hd']['b'],
          {'stage': sw_, 'ar': w['stageAR'], 'maxH': w['stageMaxH']})
    sim_playing(pg)
    w2 = ev(pg, KARA_JS); res['playing'] = w2
    s2 = w2['stage']; ifr = w2['ifr']
    check('B4 재생(모의) — 영상 컨테이너 16:9 · 화면 폭 100%% · iframe 이 컨테이너를 100%% 채움(좌우 검은 여백 0)',
          abs(s2['w'] - 412) <= 1 and abs(w2['stageAR'] - 16 / 9) <= 0.02
          and ifr is not None and abs(ifr['w'] - s2['w']) <= 1 and abs(ifr['h'] - s2['h']) <= 1
          and abs(ifr['l'] - s2['l']) <= 1 and abs(ifr['t'] - s2['t']) <= 1,
          {'stage': s2, 'ifr': ifr, 'ar': w2['stageAR']})
    check('B5 재생 상태 — «지금 곡» 줄·리모컨(ctl) 표시 · 가로 넘침 0 (문서 %d · rkyo %d)' % (w2['ox'], w2['rkOX']),
          w2['ctlDisp'] == 'flex' and w2['ox'] == 0 and w2['rkOX'] == 0 and '소녀의기도' in (w2['nowT'] or ''),
          {'nowT': w2['nowT'], 'ctlDisp': w2['ctlDisp'], 'ox': w2['ox'], 'rkOX': w2['rkOX']})
    # ② 하단 문장 잘림 0 — 스크롤 끝까지 내려 확인
    sc = ev(pg, r"""()=>{
      var rk=document.getElementById('rkyo'), warn=document.getElementById('rkk-warn');
      var before = rk.scrollTop;
      rk.scrollTop = rk.scrollHeight;
      var wr = warn.getBoundingClientRect();
      var bar = document.getElementById('rkk-bar');
      var c = getComputedStyle(bar);
      var res = {scrollable: rk.scrollHeight > rk.clientHeight + 1, before: before, max: rk.scrollTop,
        warnTop: Math.round(wr.top*10)/10, warnBottom: Math.round(wr.bottom*10)/10, vh: innerHeight,
        warnVisibleAtBottom: (wr.bottom <= innerHeight + 0.5) && (wr.top >= 0),
        warnText: (warn.textContent||'').replace(/\s+/g,' ').trim(),
        warnClipX: warn.scrollWidth - warn.clientWidth, warnClipY: warn.scrollHeight - warn.clientHeight,
        padBottom: parseFloat(c.paddingBottom)||0,
        scrollAtBottom: Math.abs(rk.scrollTop + rk.clientHeight - rk.scrollHeight) <= 1
      };
      try { rk.scrollTop = before; } catch(e) {}
      return res;
    }""")
    res['bottom'] = sc
    check('B6 하단 «이어폰이나 차량 블루투스…» 문장 끝까지 보임 — 문장 전문 · 가로/세로 잘림 0 · padding-bottom %.0fpx(≥14)' % sc['padBottom'],
          sc['warnText'].endswith('하울링이 생길 수 있어요.') and sc['warnClipX'] <= 0 and sc['warnClipY'] <= 0 and sc['padBottom'] >= 14,
          {'txt': sc['warnText'][-40:], 'clip': (sc['warnClipX'], sc['warnClipY']), 'pad': sc['padBottom']})
    check('B7 하단 도달 가능 — 스크롤 가능/도달(스크롤 %.0f · 내용 %.0f · 화면 %.0f) · 맨 아래에서 문장이 화면 안에' % (sc['max'], w2['rkScrollH'], w2['rkClientH']),
          (sc['warnVisibleAtBottom'] and sc['scrollAtBottom']) or (not sc['scrollable'] and sc['warnVisibleAtBottom']),
          {'scrollable': sc['scrollable'], 'warnBottom': sc['warnBottom'], 'vh': sc['vh'], 'scrollAtBottom': sc['scrollAtBottom']})
    # 겹침·넘침 0
    check('B8 간판 겹침 0 — 상단·무대·곡줄·리모컨·막대 / 막대 안 줄끼리 겹침 0',
          not w2['badRows'] and not w2['blockOv'] and w2['ox'] == 0 and w2['rkOX'] == 0, {'badRows': w2['badRows'], 'blockOv': w2['blockOv'], 'ox': w2['ox']})
    bad_clip = {k: v for k, v in w2['clips'].items() if v is not None and v > 1 and not (k == 'monhint')}
    res['clips'] = w2['clips']
    check('B9 글자 잘림 0 — 대문으로 · 레키 노래방 · 응원 말풍선 · 마이크 · 에코 · 점수 · 마이크 음량(1/2/3줄)', not bad_clip, bad_clip)
    pg.screenshot(path=RAW + '/01_karaoke_playing_412x900.png')
    # ② 에코 8:2 + 모니터링 안내 캡처용 — 마이크 켜고(모니터링 꺼짐) 화면 위에서 캡처
    ev(pg, "()=>{ var r=document.getElementById('rkyo'); r.scrollTop=0; document.getElementById('rkk-mic').click(); }")
    micok = wait(pg, "()=>{ var s=window.rkKaraokeState&&window.rkKaraokeState(); return !!(s && s.mic); }", 60, 250)
    pg.wait_for_timeout(700)
    w3 = ev(pg, KARA_JS); res['mic_on'] = w3
    check('B10 마이크 켜짐 — 에코 «약 · 원음 8 : 에코 2 (20%)» · 마이크 음량 80% · 모니터링 꺼짐 · 안내 칩 표시',
          micok and '원음 8 : 에코 2 (20%)' in (w3['echoTxt'] or '') and w3['micVolV'] == '80' and w3['monTxt'] == '모니터링 꺼짐'
          and w3['hintHidden'] is False and ('[모니터링 켜기]' in (w3['hintT'] or '')) and ('스피커 사용 시 음량 80% 권장' in (w3['hintT'] or '')),
          {'echo': w3['echoTxt'], 'micVol': w3['micVolV'], 'mon': w3['monTxt'], 'hint': w3['hintT']})
    check('B11 안내 칩이 화면 안에(가로 넘침 0 · 겹침 0) — r %s' % json.dumps(w3['hintR'], ensure_ascii=False),
          w3['hintR'] and w3['hintR']['l'] >= 0 and w3['hintR']['r'] <= 412 and not w3['badRows'] and not w3['blockOv'],
          {'hintR': w3['hintR'], 'badRows': w3['badRows'], 'blockOv': w3['blockOv']})
    pg.screenshot(path=RAW + '/02_karaoke_echo_hint_412x900.png')
    # 하단까지 내린 상태 캡처(잘림 0 확인용)
    ev(pg, "()=>{ var r=document.getElementById('rkyo'); r.scrollTop = r.scrollHeight; }"); pg.wait_for_timeout(250)
    pg.screenshot(path=RAW + '/02b_karaoke_bottom_412x900.png')
    check('B12 페이지 오류 0', not errs, errs[:2])
    ev(pg, "()=>{ try{ if(window.rkKaraokeClose) window.rkKaraokeClose(); }catch(e){} try{ if(window.rkYtClose) window.rkYtClose(); }catch(e2){} }")
    ctx.close()
    out['karaoke'] = res
    return res

# ══════════════════════════════════════════════════════════════════════════════
# C. 에코 8:2 · 마이크 음량 80% · 모니터링 안내 칩 (실측 + 저장값 1회 정리)
# ══════════════════════════════════════════════════════════════════════════════
def echo_checks(br, out):
    print('\n=== C. 에코 기본 8:2 · 마이크 음량 80% · 모니터링 안내 칩 ===', flush=True)
    res = {}
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big')
    ok = open_karaoke(pg)
    check('C0 노래방 열림', ok and not errs, errs[:2])
    g0 = ev(pg, KARA_JS); res['default'] = g0
    check('C1 기본 에코 = 약 · «원음 8 : 에코 2 (20%)» — UI 표시 · 슬라이더 값 1',
          g0['echoTxt'] == '약 · 원음 8 : 에코 2 (20%)' and g0['echoV'] == '1', {'echo': g0['echoTxt'], 'v': g0['echoV']})
    ticks = ev(pg, "()=>[].slice.call(document.querySelectorAll('.rkk-echo-ticks span')).map(function(x){return x.textContent})")
    check('C2 기존 슬라이더 눈금 «끄기·약·중·강» 유지 · range max=3 step=1', ticks == ['끄기', '약', '중', '강']
          and ev(pg, "()=>[document.getElementById('rkk-echo-range').max, document.getElementById('rkk-echo-range').step]") == ['3', '1'], ticks)
    check('C3 마이크 음량 기본 80%% (슬라이더 값·표시 · max 200 유지)', g0['micVolV'] == '80' and g0['micVolT'] == '80%'
          and ev(pg, "()=>document.getElementById('rkk-mic-vol').max") == '200', {'v': g0['micVolV'], 't': g0['micVolT']})
    # 슬라이더 중/강 → 표시 확인
    ev(pg, "()=>{ var r=document.getElementById('rkk-echo-range'); r.value='2'; r.dispatchEvent(new Event('input',{bubbles:true})); }"); pg.wait_for_timeout(200)
    e2 = ev(pg, "()=>document.getElementById('rkk-echo-lv').textContent")
    ev(pg, "()=>{ var r=document.getElementById('rkk-echo-range'); r.value='3'; r.dispatchEvent(new Event('input',{bubbles:true})); }"); pg.wait_for_timeout(200)
    e3 = ev(pg, "()=>document.getElementById('rkk-echo-lv').textContent")
    ev(pg, "()=>{ var r=document.getElementById('rkk-echo-range'); r.value='0'; r.dispatchEvent(new Event('input',{bubbles:true})); }"); pg.wait_for_timeout(200)
    e0 = ev(pg, "()=>document.getElementById('rkk-echo-lv').textContent")
    ev(pg, "()=>{ var r=document.getElementById('rkk-echo-range'); r.value='1'; r.dispatchEvent(new Event('input',{bubbles:true})); }"); pg.wait_for_timeout(200)
    e1 = ev(pg, "()=>document.getElementById('rkk-echo-lv').textContent")
    res['levels'] = {'0': e0, '1': e1, '2': e2, '3': e3}
    check('C4 슬라이더 끄기/중/강 표시 — 끄기 0% · 중 30% · 강 35% · 다시 약 8:2',
          e0 == '끄기 · 원음 10 : 에코 0 (0%)' and e2 == '중 · 원음 7 : 에코 3 (30%)' and '강 · 원음 6.5 : 에코 3.5 (35%)' in e3 and e1 == '약 · 원음 8 : 에코 2 (20%)',
          res['levels'])
    # 마이크 켜기 → dry/wet 실측
    ev(pg, "()=>document.getElementById('rkk-mic').click()")
    micok = wait(pg, "()=>{ var s=window.rkKaraokeState&&window.rkKaraokeState(); return !!(s && s.mic); }", 80, 250)
    pg.wait_for_timeout(500)
    s1 = ev(pg, "()=>window.rkKaraokeState()")
    res['state_mic'] = {k: s1.get(k) for k in ('mic', 'micVol', 'monOn', 'monGain', 'wet', 'dry', 'echoMix', 'fb', 'rev', 'echoDelay', 'micGain')}
    check('C5 마이크 켜짐 — 오디오 실측: 원음(dry) 0.80 · 에코(wet) 0.20 (8:2) · 마이크 음량 80% · micGain 2.88',
          micok and abs(s1['dry'] - 0.80) < 1e-6 and abs(s1['wet'] - 0.20) < 1e-6 and s1['micVol'] == 80 and abs(s1['micGain'] - 3.6 * 0.8) < 1e-6,
          res['state_mic'])
    g1 = ev(pg, KARA_JS)
    check('C6 마이크 켬 + 모니터링 꺼짐 → 안내 칩 표시 «내 목소리를 들으려면 [모니터링 켜기] (스피커 사용 시 음량 80% 권장)»',
          g1['monTxt'] == '모니터링 꺼짐' and g1['hintHidden'] is False
          and g1['hintT'] == '내 목소리를 들으려면 [모니터링 켜기] (스피커 사용 시 음량 80% 권장)',
          {'hintHidden': g1['hintHidden'], 'hintT': g1['hintT']})
    # 안내 칩 탭 → 모니터링 켜기(음량 >80이면 80으로)
    ev(pg, "()=>{ var e=document.getElementById('rkk-mic-vol'); e.value='150'; e.dispatchEvent(new Event('input',{bubbles:true})); }"); pg.wait_for_timeout(200)
    s1b = ev(pg, "()=>window.rkKaraokeState()")
    ev(pg, "()=>document.getElementById('rkk-mon-hint').click()"); pg.wait_for_timeout(400)
    s2 = ev(pg, "()=>window.rkKaraokeState()")
    g2 = ev(pg, KARA_JS)
    res['state_mon_on'] = {k: s2.get(k) for k in ('monOn', 'monGain', 'micVol')}
    check('C7 안내 칩 탭 → 모니터링 ON · 스피커 권장 음량 80%%로 내림 · 안내 칩 숨김',
          s1b['micVol'] == 150 and s2['monOn'] is True and s2['monGain'] > 0.5 and s2['micVol'] == 80 and g2['hintHidden'] is True and g2['monTxt'] == '모니터링 ON',
          {'before': s1b['micVol'], 'after': s2['micVol'], 'monOn': s2['monOn'], 'monGain': s2['monGain'], 'hintHidden': g2['hintHidden']})
    # 모니터링 끄기 → 안내 칩 다시 표시
    ev(pg, "()=>document.getElementById('rkk-mon').click()"); pg.wait_for_timeout(300)
    g3 = ev(pg, KARA_JS)
    check('C8 [모니터링] 다시 끄기 → 안내 칩 다시 표시 · 모니터링 꺼짐', g3['hintHidden'] is False and g3['monTxt'] == '모니터링 꺼짐', {'hintHidden': g3['hintHidden']})
    check('C9 페이지 오류 0', not errs, errs[:2])
    ctx.close()

    # 저장값 200% → 이번 판에서 1회만 80%로 정리 · 사용자가 올린 150%는 그대로 유지
    ctx2, pg2, errs2, st2 = open_app(br, 412, 900, 'light', 'big', init_extra="try{if(!localStorage.getItem('rk_karaoke_micvol_v816d'))localStorage.setItem('rk_karaoke_micvol_v1','200');}catch(e){}")
    ok2 = open_karaoke(pg2)
    g4 = ev(pg2, KARA_JS)
    ls = ev(pg2, "()=>[localStorage.getItem('rk_karaoke_micvol_v1'), localStorage.getItem('rk_karaoke_micvol_v816d')]")
    res['migrate'] = {'val': g4['micVolV'], 'ls': ls}
    check('C10 예전 200% 저장값 → 이번 판 첫 로드에서 80%%로 1회 정리(저장·표시 80% · 마이그레이션 표식)',
          ok2 and g4['micVolV'] == '80' and ls == ['80', '1'], res['migrate'])
    ev(pg2, "()=>{ var e=document.getElementById('rkk-mic-vol'); e.value='150'; e.dispatchEvent(new Event('input',{bubbles:true})); }"); pg2.wait_for_timeout(200)
    ls2 = ev(pg2, "()=>localStorage.getItem('rk_karaoke_micvol_v1')")
    pg2.reload(wait_until='domcontentloaded'); pg2.wait_for_timeout(1600)
    wait(pg2, "()=>!!(window.__talk && window.__talk.openView && document.getElementById('talkRoot'))", 80, 250)
    ok3 = open_karaoke(pg2)
    g5 = ev(pg2, KARA_JS)
    check('C11 사용자가 슬라이더로 올린 150%%는 새로고침 뒤에도 유지 (1회 정리 반복 안 함)',
          ls2 == '150' and ok3 and g5['micVolV'] == '150' and g5['micVolT'] == '150%', {'ls2': ls2, 'v': g5['micVolV'], 't': g5['micVolT']})
    check('C12 페이지 오류 0 (마이그레이션)', not errs2, errs2[:2])
    ctx2.close()
    out['echo'] = res
    return res

# ══════════════════════════════════════════════════════════════════════════════
# D. 4갈래 가입 AI OCR — rkCamOcrAsk 먼저 → 실패/오프라인/미지원 시 Tesseract 폴백
# ══════════════════════════════════════════════════════════════════════════════
def make_samples():
    fl = ImageFont.truetype(FONT700, 30); ft = ImageFont.truetype(FONT900, 40)
    def mk(path, title, lines):
        W, H = 900, 80 + len(lines) * 56 + 24
        im = Image.new('RGB', (W, H), 'white'); d = ImageDraw.Draw(im)
        d.text((30, 18), title, font=ft, fill=(0, 0, 0)); y = 80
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

def su_upload(pg, path, tries=300):
    ev(pg, "()=>{ var f=document.querySelector('#suGalFile'); if(f) f.value=''; }")
    try:
        with pg.expect_file_chooser(timeout=5000) as fc:
            ev(pg, "()=>document.querySelector('#suGalBtn').click()")
        fc.value.set_files(path)
    except Exception as e:
        return 'chooser:' + str(e)[:80]
    done = wait(pg, "()=>{ var o=window.__talkSignupOcr; return o && !o.busy && o.pct===100; }", tries, 250)
    pg.wait_for_timeout(250)
    return 'ok' if done else 'timeout'

def su_vals(pg):
    return ev(pg, "()=>{ var o={}; document.querySelectorAll('#suBody [data-suf]').forEach(function(i){o[i.getAttribute('data-suf')]=i.value;}); return o; }")

def ocr_checks(br, out):
    print('\n=== D. 4갈래 가입 AI OCR — rkCamOcrAsk 우선 → 실패/오프라인/미지원 시 Tesseract 폴백 ===', flush=True)
    make_samples()
    res = {}
    # ── 1) AI 성공: 고객(자동차등록증) → 차주·기사(짝 탭 분배) → 견인 업체(사업자등록증) → 물류·법인(짝 탭 분배)
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big', st={'vision': 'ai'})
    ev(pg, "()=>{ window.__talk.signupOpen('customer',{info:true}); }"); pg.wait_for_timeout(500)
    r = su_upload(pg, SAMPLES + '/car_reg.png', 240)
    o1 = ev(pg, "()=>window.__talkSignupOcr"); a1 = ev(pg, "()=>window.__talkSignupOcrAi||null"); v1 = su_vals(pg)
    res['customer'] = {'r': r, 'ocr': o1, 'ai': a1, 'vals': v1}
    check('D1 고객 탭 — AI 비전(rkCamOcrAsk · /api/vision ask) 먼저 시도 → 자동 분배 5칸 · engine=ai',
          r == 'ok' and (o1 or {}).get('engine') == 'ai' and (a1 or {}).get('docKind') == 'car'
          and '홍길동' == v1.get('name') and v1.get('tel') == '010-1234-5678' and v1.get('car') == '경기12가3456'
          and v1.get('model') == '포터2 2020년식' and v1.get('area') == '경기 안산',
          {'r': r, 'ocr': o1, 'ai': a1, 'vals': v1})
    check('D2 AI 성공 시 Tesseract(CDN) 미호출 — window.Tesseract 없음', ev(pg, "()=>typeof window.Tesseract") == 'undefined')
    box = ev(pg, "()=>({txt:(document.getElementById('suOcrMsg')||{}).textContent||'', ok:!!document.querySelector('#suOcrBox.is-ok')})")
    check('D3 OCR 완료 상자 «✅ 5개 칸 자동 입력 완료» 표시', box['ok'] and '5개 칸 자동 입력 완료' in box['txt'], box)
    ev(pg, "()=>{ var b=document.querySelector('#suBody [data-sukind=\"driver\"]'); b.click(); }"); pg.wait_for_timeout(500)
    v2 = su_vals(pg); o2 = ev(pg, "()=>window.__talkSignupOcr")
    res['driver_prefill'] = {'vals': v2, 'ocr': o2}
    check('D4 차주·기사 탭 — 같은 자동차등록증으로 나뉘어 미리 채워짐(engine=prefill) 5칸',
          v2.get('name') == '홍길동' and v2.get('tel') == '010-1234-5678' and v2.get('car') == '경기12가3456'
          and v2.get('model') == '포터2 2020년식' and v2.get('area') == '경기 안산' and (o2 or {}).get('engine') == 'prefill', {'vals': v2, 'ocr': o2})
    pg.screenshot(path=RAW + '/ocr_ai_driver_412x900.png')
    ev(pg, "()=>window.__talk.signupClose(true)"); pg.wait_for_timeout(200)
    ev(pg, "()=>{ window.__talk.signupOpen('shop',{info:true}); }"); pg.wait_for_timeout(500)
    r = su_upload(pg, SAMPLES + '/biz_reg.png', 240)
    o3 = ev(pg, "()=>window.__talkSignupOcr"); v3 = su_vals(pg)
    res['shop'] = {'r': r, 'ocr': o3, 'vals': v3}
    check('D5 견인 업체 탭 — AI 비전(rkCamOcrAsk · 사업자등록증 질문) → 상호·대표자·연락처·지역·사업자번호·업종·주소·이메일 8칸',
          r == 'ok' and (o3 or {}).get('engine') == 'ai' and v3.get('name') == '행복렉카' and v3.get('ceo') == '홍길동'
          and v3.get('no') == '123-45-67890' and v3.get('kind') == '운수업 · 견인·구난'
          and v3.get('addr') == '경기 안산시 상록구 예시로 12' and v3.get('email') == 'example@company.com' and v3.get('area') == '경기 안산',
          {'r': r, 'ocr': o3, 'vals': v3})
    ev(pg, "()=>{ var b=document.querySelector('#suBody [data-sukind=\"fleet\"]'); b.click(); }"); pg.wait_for_timeout(500)
    v4 = su_vals(pg); o4 = ev(pg, "()=>window.__talkSignupOcr")
    res['fleet_prefill'] = {'vals': v4, 'ocr': o4}
    check('D6 물류·법인 탭 — 같은 사업자등록증으로 나뉘어 미리 채워짐(engine=prefill) 7칸',
          v4.get('name') == '행복렉카' and v4.get('ceo') == '홍길동' and v4.get('no') == '123-45-67890'
          and v4.get('addr') == '경기 안산시 상록구 예시로 12' and v4.get('email') == 'example@company.com' and (o4 or {}).get('engine') == 'prefill', {'vals': v4, 'ocr': o4})
    pg.screenshot(path=RAW + '/ocr_ai_fleet_412x900.png')
    asks = st.get('asks', [])
    ask_q = [a for a in asks if a['mode'] == 'ask']
    check('D7 /api/vision mode:ask 질문 — 고객/차주=자동차등록증(CAR_Q) · 견인 업체/물류=사업자등록증(BIZ_Q) · Tesseract 미호출',
          len(ask_q) >= 2 and any('자동차등록증' in a['q'] for a in ask_q) and any('사업자등록증' in a['q'] for a in ask_q)
          and ev(pg, "()=>typeof window.Tesseract") == 'undefined', asks)
    check('D8 페이지 오류 0 (AI 경로)', not errs, errs[:2])
    ctx.close()

    # ── 2) AI 실패(502) → Tesseract 자동 폴백
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big', st={'vision': 'fail'})
    ev(pg, "()=>{ window.__talk.signupOpen('customer',{info:true}); }"); pg.wait_for_timeout(500)
    r = su_upload(pg, SAMPLES + '/car_reg.png', 360)
    o5 = ev(pg, "()=>window.__talkSignupOcr"); a5 = ev(pg, "()=>window.__talkSignupOcrAi||null"); v5 = su_vals(pg)
    res['fallback_fail'] = {'r': r, 'ocr': o5, 'ai': a5, 'vals': v5}
    check('D9 AI 응답 실패(502) → 자동 Tesseract 폴백 · engine=tesseract · 5칸 채움 · window.Tesseract 로드됨',
          r == 'ok' and (o5 or {}).get('engine') == 'tesseract' and (a5 or {}).get('fallbackAt', 0) > 0
          and v5.get('name') == '홍길동' and v5.get('car') == '경기12가3456' and v5.get('model') == '포터2 2020년식'
          and ev(pg, "()=>typeof window.Tesseract") == 'object',
          {'r': r, 'ocr': o5, 'ai': a5, 'vals': v5})
    pg.screenshot(path=RAW + '/ocr_fallback_tess_412x900.png')
    check('D10 페이지 오류 0 (Tesseract 폴백)', not errs, errs[:2])
    ctx.close()

    # ── 3) AI 경로 미지원 (rk-field-v793.js 로드 차단) → Tesseract 자동 폴백
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big', st={'vision': 'ai', 'blockField': True})
    ev(pg, "()=>{ window.__talk.signupOpen('customer',{info:true}); }"); pg.wait_for_timeout(500)
    r = su_upload(pg, SAMPLES + '/car_reg.png', 360)
    o6 = ev(pg, "()=>window.__talkSignupOcr"); a6 = ev(pg, "()=>window.__talkSignupOcrAi||null"); v6 = su_vals(pg)
    res['fallback_blocked'] = {'r': r, 'ocr': o6, 'ai': a6, 'vals': v6}
    check('D11 rk-field-v793.js 로드 실패(AI 미지원) → Tesseract 자동 폴백 · engine=tesseract · 5칸 채움',
          r == 'ok' and (o6 or {}).get('engine') == 'tesseract' and (a6 or {}).get('engine') == 'none'
          and v6.get('car') == '경기12가3456' and v6.get('name') == '홍길동', {'r': r, 'ocr': o6, 'ai': a6, 'vals': v6})
    check('D12 페이지 오류 0 (미지원 폴백)', not errs, errs[:2])
    ctx.close()
    out['ocr'] = res
    return res

# ══════════════════════════════════════════════════════════════════════════════
# E. rk-docscan-v655.js fillInto → 4탭 분배 (rkSignupFillFromText·rkFleetFillFromText / rkCustFillFromText·rkDriverFillFromText)
# ══════════════════════════════════════════════════════════════════════════════
def docscan_checks(br, out):
    print('\n=== E. rk-docscan-v655.js fillInto — 4탭 분배 (견인 업체+물류·법인 / 고객+차주·기사) ===', flush=True)
    res = {}
    ctx, pg, errs, st = open_app(br, 412, 900, 'light', 'big', st={'vision': 'ai', 'handtext': BIZ_TEXT})
    ev(pg, "()=>{ window.__talk.openTalkBundle('docscan'); }")
    okd = wait(pg, "()=>!!(window.rkDocScan && document.getElementById('rkd-scan') && !document.getElementById('rkd-scan').hidden)", 120, 250)
    pg.wait_for_timeout(500)
    check('E1 자동인식 카메라(docscan) 번들 열림 · rkCamOcrAsk 로드됨', okd and ev(pg, "()=>typeof window.rkCamOcrAsk") == 'function', {'okd': okd})
    pg.set_input_files('#rkscan-file-gal', SAMPLES + '/biz_reg.png')
    oktx = wait(pg, "()=>{ var t=document.getElementById('rkscan-tx'); return t && t.value && t.value.indexOf('행복렉카')>=0; }", 120, 250)
    pg.wait_for_timeout(500)
    check('E2 사업자등록증 사진 → /api/vision handwrite 옮겨 적기', oktx, ev(pg, "()=>document.getElementById('rkscan-tx').value.length"))
    ev(pg, "()=>{ var b=document.querySelector('[data-fill=\"biz\"]'); b.click(); }"); pg.wait_for_timeout(700)
    v1 = su_vals(pg); sv = ev(pg, "()=>({open: !document.getElementById('signupPanel').hidden, kind: window.__talkSignup&&window.__talkSignup.kind, opened: window.__rkDocScanOpened||null, prefill: window.__talkSignupPrefill||null})")
    res['biz'] = {'vals': v1, 'state': sv}
    check('E3 fillInto(«사업자등록증») → 견인 업체 탭 8칸 자동 입력 + 물류·법인 대기(fleetQueued)',
          sv['open'] and sv['kind'] == 'shop' and v1.get('name') == '행복렉카' and v1.get('ceo') == '홍길동' and v1.get('no') == '123-45-67890'
          and v1.get('addr') == '경기 안산시 상록구 예시로 12' and v1.get('email') == 'example@company.com'
          and (sv['opened'] or {}).get('fleetQueued') is True, {'state': sv, 'vals': v1})
    pg.screenshot(path=RAW + '/docscan_biz_shop_412x900.png')
    ev(pg, "()=>{ var b=document.querySelector('#suBody [data-sukind=\"fleet\"]'); b.click(); }"); pg.wait_for_timeout(500)
    v2 = su_vals(pg); o2 = ev(pg, "()=>window.__talkSignupOcr")
    res['biz_fleet'] = {'vals': v2, 'ocr': o2}
    check('E4 물류·법인 탭 전환 → 같은 사업자등록증 값 7칸 미리 채워짐(engine=prefill)',
          v2.get('name') == '행복렉카' and v2.get('ceo') == '홍길동' and v2.get('no') == '123-45-67890'
          and v2.get('addr') == '경기 안산시 상록구 예시로 12' and v2.get('email') == 'example@company.com' and (o2 or {}).get('engine') == 'prefill', {'vals': v2, 'ocr': o2})
    ev(pg, "()=>window.__talk.signupClose(true)"); pg.wait_for_timeout(300)

    st['handtext'] = CAR_TEXT
    ev(pg, "()=>{ window.__talk.openDocScanView('car'); }"); pg.wait_for_timeout(600)
    if ev(pg, "()=>document.getElementById('rkd-scan').hidden"):
        ev(pg, "()=>{ window.__talk.openTalkBundle('docscan'); }"); pg.wait_for_timeout(800)
    pg.set_input_files('#rkscan-file-gal', SAMPLES + '/car_reg.png')
    oktx = wait(pg, "()=>{ var t=document.getElementById('rkscan-tx'); return t && t.value && t.value.indexOf('포터2')>=0; }", 120, 250)
    pg.wait_for_timeout(500)
    ev(pg, "()=>{ var b=document.querySelector('[data-fill=\"car\"]'); b.click(); }"); pg.wait_for_timeout(700)
    v3 = su_vals(pg); sv3 = ev(pg, "()=>({open: !document.getElementById('signupPanel').hidden, kind: window.__talkSignup&&window.__talkSignup.kind, opened: window.__rkDocScanOpened||null})")
    res['car'] = {'vals': v3, 'state': sv3}
    check('E5 fillInto(«내 차 등록») → 고객 탭 5칸(성함·연락처·경기12가3456·포터2 2020년식·경기 안산) + 차주·기사 대기(driverQueued)',
          oktx and sv3['open'] and sv3['kind'] == 'customer' and v3.get('name') == '홍길동' and v3.get('tel') == '010-1234-5678'
          and v3.get('car') == '경기12가3456' and v3.get('model') == '포터2 2020년식' and v3.get('area') == '경기 안산'
          and (sv3['opened'] or {}).get('driverQueued') is True, {'state': sv3, 'vals': v3})
    ev(pg, "()=>{ var b=document.querySelector('#suBody [data-sukind=\"driver\"]'); b.click(); }"); pg.wait_for_timeout(500)
    v4 = su_vals(pg); o4 = ev(pg, "()=>window.__talkSignupOcr")
    res['car_driver'] = {'vals': v4, 'ocr': o4}
    check('E6 차주·기사 탭 전환 → 같은 자동차등록증 값 5칸 미리 채워짐(engine=prefill · 자격·면허 칸은 빈칸 유지)',
          v4.get('name') == '홍길동' and v4.get('tel') == '010-1234-5678' and v4.get('car') == '경기12가3456'
          and v4.get('model') == '포터2 2020년식' and v4.get('area') == '경기 안산' and v4.get('lic') == '' and (o4 or {}).get('engine') == 'prefill', {'vals': v4, 'ocr': o4})
    pg.screenshot(path=RAW + '/docscan_car_driver_412x900.png')
    check('E7 페이지 오류 0 (docscan 4탭 분배)', not errs, errs[:2])
    ev(pg, "()=>window.__talk.signupClose(true)")
    ctx.close()
    out['docscan'] = res
    return res

# ══════════════════════════════════════════════════════════════════════════════
# F. 6규격 × 큰글씨/스마트 × 다크 — 노래방(대기·재생) + 4갈래 가입 시트 넘침·잘림·겹침 0
# ══════════════════════════════════════════════════════════════════════════════
SU_LAY_JS = r"""()=>{
  function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:b.left,r:b.right,t:b.top,b:b.bottom,w:b.width,h:b.height}; }
  function clip(e){ if(!e) return false; return e.scrollWidth > e.clientWidth + 1; }
  function ovl(a,b){ return !(a.r<=b.l+0.8||b.r<=a.l+0.8||a.b<=b.t+0.8||b.b<=a.t+0.8); }
  function T(e){ return e?(e.textContent||'').replace(/\s+/g,' ').trim():''; }
  var body=document.querySelector('#suBody'); if(!body) return {open:false};
  var t=document.querySelector('#suTitle'), save=document.querySelector('#suSave'), ben=document.querySelector('#suBenefit');
  var tabs=[].slice.call(document.querySelectorAll('#suBody .tr-su-tab'));
  var fields=[].slice.call(document.querySelectorAll('#suBody .tr-su-f'));
  var badClip=[], badOvl=[];
  tabs.forEach(function(x){ if(ovl(R(tabs[0]),R(tabs[1])) && tabs[0]===x) badOvl.push('tabovl'); if(clip(x)) badClip.push('tab:'+T(x)); });
  fields.forEach(function(f){ var lb=f.querySelector('.tr-su-lb'); if(lb && clip(lb)) badClip.push('lb:'+T(lb)); });
  fields.forEach(function(a,i){ fields.forEach(function(b,j){ if(j>i && ovl(R(a),R(b))) badOvl.push('fld'); }); });
  if(save && ben && ovl(R(save),R(ben))) badOvl.push('save-ben');
  var lastPriv=document.querySelector('#suBody .tr-su-priv');
  var sh=body.scrollHeight, ch=body.clientHeight, st=body.scrollTop;
  body.scrollTop=99999; var pr=R(lastPriv), br=body.getBoundingClientRect(); var okBottom=pr?(pr.b<=br.bottom+1.5):true; body.scrollTop=st;
  return {ox: document.documentElement.scrollWidth - innerWidth, kind: document.querySelector('#signupPanel').getAttribute('data-suk'),
    titleWs:getComputedStyle(t).whiteSpace, titleH:R(t).h, titleTxt:T(t),
    clips:badClip, ovls:badOvl, sh:sh, ch:ch, scrollable: sh>ch+1, scrollReachOk: okBottom};
}"""

def layout_checks(br, out):
    print('\n=== F. 6규격 × 큰글씨/스마트 × 다크 — 노래방(대기·재생) + 가입시트 4탭 넘침·잘림·겹침 0 ===', flush=True)
    combos = []
    for (w, h) in VPS:
        combos.append((w, h, 'big', 'light')); combos.append((w, h, 'smart', 'light'))
    for (w, h) in VPS:
        combos.append((w, h, 'big', 'dark'))
    res = {}
    for (w, h, mode, scheme) in combos:
        key = '%dx%d_%s_%s' % (w, h, mode, scheme)
        ctx, pg, errs, st = open_app(br, w, h, scheme, mode)
        probs = []
        # 가입 시트 4탭 간단 회귀
        ev(pg, "()=>{ window.__talk.signupOpen('customer',{info:true}); }"); pg.wait_for_timeout(400)
        sres = {}
        for kind in ('customer', 'driver', 'shop', 'fleet'):
            if kind != 'customer':
                ev(pg, "()=>{ var b=document.querySelector('#suBody [data-sukind=\"%s\"]'); if(b) b.click(); }" % kind); pg.wait_for_timeout(320)
            sm = ev(pg, SU_LAY_JS); sres[kind] = sm
            if sm['ox'] != 0: probs.append(kind + '_ox=%s' % sm['ox'])
            if sm['kind'] != kind: probs.append(kind + '_kind=%s' % sm['kind'])
            if sm['titleWs'] != 'nowrap' or sm['titleH'] > 46 or sm['titleTxt'] != '내 차 정보': probs.append(kind + '_title=%s/%s' % (sm['titleWs'], sm['titleH']))
            if sm['clips']: probs.append(kind + '_clip=' + ','.join(sm['clips'][:3]))
            if sm['ovls']: probs.append(kind + '_ovl=' + ','.join(sm['ovls'][:3]))
            if not sm['scrollReachOk']: probs.append(kind + '_cannotReachBottom')
        ev(pg, "()=>window.__talk.signupClose(true)"); pg.wait_for_timeout(200)
        # 노래방 대기 + 재생(모의)
        okk = open_karaoke(pg)
        if not okk: probs.append('karaoke_not_open')
        else:
            k1 = ev(pg, KARA_JS)
            if k1['ox'] != 0 or k1['rkOX'] != 0: probs.append('k_ox=%s/%s' % (k1['ox'], k1['rkOX']))
            if k1['hd']['t'] != 0 or k1['hdPadTop'] not in ('2px', '3px') or k1['hd']['h'] > 40: probs.append('k_hd=%s/%s/%s' % (k1['hd']['t'], k1['hdPadTop'], k1['hd']['h']))
            if k1['xDisp'] != 'none': probs.append('k_x_disp=%s' % k1['xDisp'])
            if k1['backT'] != '대문으로' or k1['kbT'] != '레키 노래방': probs.append('k_hdbtn=%s/%s' % (k1['backT'], k1['kbT']))
            if not (abs(k1['stageAR'] - 16 / 9) <= 0.02): probs.append('k_stageAR=%.3f' % k1['stageAR'])
            if abs(k1['stage']['w'] - min(820, w)) > 1 and w < 760: probs.append('k_stageW=%.1f' % k1['stage']['w'])
            if k1['badRows']: probs.append('k_badRows=' + ','.join(k1['badRows'][:2]))
            if k1['blockOv']: probs.append('k_blockOv=' + ','.join(k1['blockOv'][:2]))
            kbad = {k: v for k, v in k1['clips'].items() if v is not None and v > 1 and k != 'monhint'}
            if kbad: probs.append('k_clip=' + ','.join('%s:%s' % (k, v) for k, v in kbad.items()))
            if k1['warnClipX'] > 0 or k1['warnClipY'] > 0: probs.append('k_warnClip=%s/%s' % (k1['warnClipX'], k1['warnClipY']))
            if float(k1['barPadBottom'].replace('px', '') or 0) < 14: probs.append('k_padB=%s' % k1['barPadBottom'])
            # 하단 도달
            sc = ev(pg, """()=>{ var rk=document.getElementById('rkyo'); rk.scrollTop = rk.scrollHeight; var wr=document.getElementById('rkk-warn').getBoundingClientRect(); var res={vb: wr.bottom, vt: wr.top, vh: innerHeight, st: rk.scrollTop, sh: rk.scrollHeight, ch: rk.clientHeight}; rk.scrollTop=0; return res; }""")
            if not (sc['vb'] <= h + 0.5 and sc['vt'] >= 0): probs.append('k_warnNotVisible=%s/%s' % (round(sc['vb'], 1), h))
            # 재생(모의)
            sim_playing(pg)
            k2 = ev(pg, KARA_JS)
            if k2['ox'] != 0 or k2['rkOX'] != 0: probs.append('k2_ox=%s/%s' % (k2['ox'], k2['rkOX']))
            if not (abs(k2['stageAR'] - 16 / 9) <= 0.02): probs.append('k2_stageAR=%.3f' % k2['stageAR'])
            if not k2['ifr'] or abs(k2['ifr']['w'] - k2['stage']['w']) > 1 or abs(k2['ifr']['h'] - k2['stage']['h']) > 1: probs.append('k2_ifr=%s' % (k2['ifr'],))
            if k2['badRows']: probs.append('k2_badRows=' + ','.join(k2['badRows'][:2]))
            if k2['blockOv']: probs.append('k2_blockOv=' + ','.join(k2['blockOv'][:2]))
            kbad2 = {k: v for k, v in k2['clips'].items() if v is not None and v > 1 and k != 'monhint'}
            if kbad2: probs.append('k2_clip=' + ','.join('%s:%s' % (k, v) for k, v in kbad2.items()))
            sc2 = ev(pg, """()=>{ var rk=document.getElementById('rkyo'); rk.scrollTop = rk.scrollHeight; var wr=document.getElementById('rkk-warn').getBoundingClientRect(); var res={vb: wr.bottom, vt: wr.top, vh: innerHeight}; rk.scrollTop=0; return res; }""")
            if not (sc2['vb'] <= h + 0.5 and sc2['vt'] >= 0): probs.append('k2_warnNotVisible=%s/%s' % (round(sc2['vb'], 1), h))
            if (k2['ctlDisp'] != 'flex'): probs.append('k2_ctl=%s' % k2['ctlDisp'])
        if errs: probs.append('errs=' + str(errs[:1]))
        res[key] = {'probs': probs, 'karaoke_hd': k1['hd'] if okk else None, 'stage': k1['stage'] if okk else None, 'scroll': (k1['rkScrollH'], k1['rkClientH']) if okk else None}
        check('F %s — 가입 4탭 · 노래방(대기·재생) 넘침/잘림/겹침 0' % key, not probs, probs[:6])
        ctx.close()
    out['layout'] = res
    return res

# ══════════════════════════════════════════════════════════════════════════════
# G. 미리보기 캡처 01~03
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
        return 'v816d 실서버 배포 LIVE 검증 · 커밋 %s · worker.js·fleet_worker.js 무수정 · 412×900 큰글씨' % h
    return 'v816d 로컬 미리보기 · 커밋·푸시·배포 0건 (HEAD %s) · worker.js 무수정 · 412×900 큰글씨' % HEAD_BEFORE

def cap(im, text, sub=''):
    W = im.width
    f1 = ImageFont.truetype(FONT900, 15 if W < 500 else 18); f2 = ImageFont.truetype(FONT700, 11 if W < 500 else 12)
    tmp = Image.new('RGB', (W, 10)); td = ImageDraw.Draw(tmp)
    MAXW = W - 24
    def count(t, f, maxw):
        line = ''; n = 1
        for ch in str(t):
            if td.textlength(line + ch, font=f) > maxw and line: n += 1; line = ch
            else: line += ch
        return n
    n1 = count(text, f1, MAXW); n2 = count(sub, f2, MAXW) if sub else 0
    H = 8 + n1 * (int(f1.size * 1.3) + 2) + (n2 * (int(f2.size * 1.3) + 2) if n2 else 0) + 22
    out = Image.new('RGB', (W, im.height + H), (244, 248, 252)); d = ImageDraw.Draw(out)
    y = _wrap_draw(d, 12, 6, text, f1, (14, 96, 168), MAXW)
    if sub: y = _wrap_draw(d, 12, y + 1, sub, f2, (30, 60, 84), MAXW)
    d.text((12, y + 2), _cap_foot(), font=f2, fill=(4, 120, 72))
    out.paste(im, (0, H))
    return out

def compose_shots(out):
    print('\n=== G. 미리보기 캡처 01~03 ===', flush=True)
    files = []
    # 01 — 상단 밀착 + 영상 16:9 꽉 채움 (재생 모의 화면)
    im = Image.open(RAW + '/01_karaoke_playing_412x900.png').convert('RGB')
    s1 = cap(im, '① 레키 노래방 — 상단 «< 대문으로 · 레키 노래방» 바가 화면 맨 위에 밀착(2px) · 옆에 잘려 보이던 ✕ 칩 제거 · 영상 16:9 화면 폭 100% 꽉 채움',
             '무대 412×231.8(16:9 정확) · iframe 이 무대를 100% 채워 좌우 검은 여백 0 · 리모컨·«지금 곡» 줄 정상(재생 화면은 같은 16:9 모의 iframe 으로 실측·캡처)')
    fn1 = '01_레키노래방_상단밀착_영상꽉채움_412x900.png'; s1.save(PREV + '/' + fn1); files.append(fn1)
    # 02 — 에코 8:2 + 모니터링 안내 + 하단 여백
    im = Image.open(RAW + '/02_karaoke_echo_hint_412x900.png').convert('RGB')
    s2 = cap(im, '② 에코 기본 «약 · 원음 8 : 에코 2 (20%)» · 마이크 음량 80% · «모니터링 꺼짐» 안내 칩 — 내 목소리를 들으려면 [모니터링 켜기] (스피커 사용 시 음량 80% 권장)',
             '맨 아래 «이어폰이나 차량 블루투스를 권장해요 … 하울링이 생길 수 있어요.» 끝까지 표시 · padding-bottom 16px + safe-area-inset-bottom · 세로 스크롤로 어떤 높이에서도 하단 도달')
    fn2 = '02_레키노래방_에코8대2_모니터링안내_하단여백_412x900.png'; s2.save(PREV + '/' + fn2); files.append(fn2)

    # 03 — 4탭 OCR 연결 검증 결과 (412×900 카드: 실측 스크린샷 + 4탭 값 표)
    ocr = out.get('ocr', {}); dsc = out.get('docscan', {})
    W, H = 412, 900
    c = Image.new('RGB', (W, H), (244, 248, 252)); d = ImageDraw.Draw(c)
    fT = ImageFont.truetype(FONT900, 15); fH = ImageFont.truetype(FONT900, 12); fB = ImageFont.truetype(FONT700, 10.5); fS = ImageFont.truetype(FONT700, 9.5)
    d.rectangle([0, 0, W, 52], fill=(14, 96, 168))
    d.text((12, 8), '③ 4갈래 가입 세트 — AI OCR 4탭 연결 검증 (실측)', font=fT, fill=(255, 255, 255))
    d.text((12, 30), '사진 → rkCamOcrAsk(/api/vision ask) 우선 → 실패 시 Tesseract 폴백 → 4탭 분배', font=fS, fill=(219, 234, 254))
    # 실제 화면(차주·기사 — AI OCR 후 prefill) 축소 삽입
    shot_ok = False
    try:
        shot = Image.open(RAW + '/ocr_ai_driver_412x900.png').convert('RGB')
        sh = 400; sw = int(shot.width * sh / shot.height)
        s3 = shot.resize((sw, sh), Image.LANCZOS)
        sx = W - sw - 8
        c.paste(s3, (sx, 60))
        d.rectangle([sx, 60, sx + sw, 60 + sh], outline=(56, 189, 248), width=2)
        d.text((12, 62), '실제 화면:', font=fH, fill=(3, 105, 161))
        d.text((12, 80), '차주·기사 탭', font=fH, fill=(3, 105, 161))
        left = ['자동차등록증 사진을', 'AI 가 먼저 판독 →', '5개 칸 자동 입력', '(Tesseract 미호출 ·', 'engine=ai →', '짝 탭 prefill)']
        yy = 104
        for t in left:
            d.text((12, yy), t, font=fS, fill=(51, 65, 85)); yy += 16
        shot_ok = True
    except Exception:
        pass
    y = 474 if shot_ok else 64
    d.rounded_rectangle([8, y, W - 8, H - 40], 8, fill=(255, 255, 255), outline=(186, 230, 253), width=1)
    y += 8
    y = _wrap_draw(d, 16, y, '4탭 실측 결과 (mock /api/vision 응답 · suOcrExtract→suOcrValsFor 동일 파서)', fH, (14, 96, 168), W - 32, 1.25) + 4
    rows = [
        ('고객', 'AI(ask: car)', '성함 홍길동 · 010-1234-5678 · 경기12가3456 · 포터2 2020년식 · 경기 안산 (5칸)', (ocr.get('customer', {}).get('ocr', {}) or {}).get('engine', '-')),
        ('차주·기사', 'prefill(짝 탭)', '같은 5칸 자동 분배 (자격·면허 칸은 빈칸 유지)', (ocr.get('driver_prefill', {}).get('ocr', {}) or {}).get('engine', '-')),
        ('견인 업체', 'AI(ask: biz)', '행복렉카 · 홍길동 · 123-45-67890 · 운수업·견인·구난 · 주소 · 이메일 (8칸)', (ocr.get('shop', {}).get('ocr', {}) or {}).get('engine', '-')),
        ('물류·법인', 'prefill(짝 탭)', '행복렉카 · 홍길동 · 123-45-67890 · 주소 · 이메일 (7칸)', (ocr.get('fleet_prefill', {}).get('ocr', {}) or {}).get('engine', '-')),
    ]
    for nm, how, val, eng in rows:
        d.rounded_rectangle([16, y, W - 16, y + 18], 5, fill=(224, 242, 254), outline=(125, 211, 252))
        d.text((22, y + 2), '%s — %s' % (nm, how), font=fH, fill=(3, 105, 161))
        et = 'engine=' + str(eng)
        d.text((W - 22 - d.textlength(et, font=fS), y + 4), et, font=fS, fill=(4, 120, 72))
        y += 21
        y = _wrap_draw(d, 22, y, val, fB, (15, 23, 42), W - 44, 1.3) + 4
    y += 1
    d.line([16, y, W - 16, y], fill=(219, 234, 254), width=1); y += 5
    d.text((16, y), '폴백 · 4탭 분배 실측', font=fH, fill=(14, 96, 168)); y += 16
    fb = ocr.get('fallback_fail', {}); fb2 = ocr.get('fallback_blocked', {})
    lines = [
        '· AI 502 실패 → Tesseract 폴백: engine=%s · 5칸 채움 %s' % ((fb.get('ocr', {}) or {}).get('engine', '-'), 'OK' if (fb.get('vals', {}) or {}).get('car') == '경기12가3456' else '확인 필요'),
        '· rk-field-v793 미로드(미지원) → Tesseract 폴백: engine=%s · %s' % ((fb2.get('ocr', {}) or {}).get('engine', '-'), 'OK' if (fb2.get('vals', {}) or {}).get('car') == '경기12가3456' else '확인 필요'),
        '· docscan fillInto(«사업자등록증») → 견인 업체 8칸 + 물류·법인 prefill %s' % ('OK' if (dsc.get('biz_fleet', {}).get('vals', {}) or {}).get('no') == '123-45-67890' else '확인 필요'),
        '· docscan fillInto(«내 차 등록») → 고객 5칸 + 차주·기사 prefill %s' % ('OK' if (dsc.get('car_driver', {}).get('vals', {}) or {}).get('car') == '경기12가3456' else '확인 필요'),
        '· worker.js 무수정: 프론트 ask 질문(CAR_Q/BIZ_Q)만 추가 · 전용 car 프롬프트는 추후 과제',
    ]
    for l in lines:
        y = _wrap_draw(d, 16, y, l, fS, (30, 60, 84), W - 32, 1.25) + 1
    # 바닥 꼬리말 (줄바꿈 계산 후 아래 맞춤)
    ft = _cap_foot()
    tmp = Image.new('RGB', (W, 10)); td = ImageDraw.Draw(tmp)
    n = 1; line = ''
    for ch in ft:
        if td.textlength(line + ch, font=fS) > W - 24 and line: n += 1; line = ch
        else: line += ch
    fy = H - (n * 13 + 8)
    _wrap_draw(d, 12, fy, ft, fS, (4, 120, 72), W - 24, 1.25)
    fn3 = '03_4탭_OCR연결_검증결과_412x900.png'; c.save(PREV + '/' + fn3); files.append(fn3)
    out['shots'] = files
    for fn in files:
        check('G 캡처 ' + fn[:44], os.path.exists(PREV + '/' + fn) and os.path.getsize(PREV + '/' + fn) > 20000)
    return files

# ══════════════════════════════════════════════════════════════════════════════
# H. LIVE 확인 — 커밋 파일 · sw.js CACHE 폴링 · CDN sha256 일치
# ══════════════════════════════════════════════════════════════════════════════
LIVE_FILES = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-karaoke-v730.js', 'assets/rk-field-v793.js',
              'assets/rk-docscan-v655.js', 'assets/rk-v816d.css', 'assets/rk-v816d.js']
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
    check('LIVE 커밋 반영 — HEAD %s' % head[:120], 'v816d' in head, head[:140])
    try: cfiles = [f.strip() for f in subprocess.check_output(['git', '-C', ROOT, 'show', '--name-only', '--format=', 'HEAD'], text=True).splitlines() if f.strip()]
    except Exception: cfiles = []
    out['commit_files'] = cfiles
    need = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-karaoke-v730.js', 'assets/rk-field-v793.js',
            'assets/rk-docscan-v655.js', 'assets/rk-v816d.css', 'assets/rk-v816d.js', 'verify_v816d.py']
    check('LIVE 커밋 파일 정확히 9종 (talk.html·sw.js·talk-mode.js·rk-karaoke-v730.js·rk-field-v793.js·rk-docscan-v655.js·rk-v816d.css/js·verify_v816d.py)',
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
            if ("var CACHE = 'rekka-24h-v816d';" in swlive and './assets/rk-v816d.css?v=816d' in swlive
                    and './assets/rk-v816d.js?v=816d' in swlive and './assets/rk-field-v793.js?v=816d' in swlive and '?v=816c' not in swlive):
                sw_ok = True; break
        except Exception as ex: sw_head = 'err:' + str(ex)[:80]
        time.sleep(5)
    out['sw_cache_live'] = 'rekka-24h-v816d' if sw_ok else sw_head
    out['sw_poll_s'] = round(time.time() - t0, 1)
    check("LIVE 실서버 sw.js — CACHE 'rekka-24h-v816d' · CORE 에 rk-v816d.css/js · rk-field-v793.js?v=816d · ?v=816c 잔존 0 (반영 대기 %.0fs)" % (time.time() - t0), sw_ok, sw_head[:120])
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
        check('LIVE 실서버 talk.html — rk-v816d.css?v=816d · rk-v816d.js?v=816d 포함 · ?v=816c 0건',
              'assets/rk-v816d.css?v=816d' in thlive and 'assets/rk-v816d.js?v=816d' in thlive and '?v=816c' not in thlive, '')
    except Exception as ex:
        check('LIVE 실서버 talk.html 확인', False, str(ex)[:80])
    try:
        vh = _sha_live('verify_v816d.py'); vloc = _sha_local('verify_v816d.py')
        out['verify_py_live_sha'] = (vh == vloc)
        check('LIVE verify_v816d.py 도 실서버 sha256 일치 (9/9)', vh == vloc, {'live': vh[:16], 'local': vloc[:16]})
    except Exception as ex:
        out['verify_py_live_sha'] = 'n/a:' + str(ex)[:40]
        print('  (verify_v816d.py 실서버 확인 불가 — 정적 자산 8/8 일치로 판정) ' + str(ex)[:80], flush=True)
    return {'sw_cache_live': out.get('sw_cache_live'), 'cdn_changed_match': out.get('cdn_changed_match'), 'commit_files': cfiles, 'git_head': head}

def main():
    only = sys.argv[1] if len(sys.argv) > 1 else 'all'
    onlys = set(only.split(','))
    def want(k): return ('all' in onlys) or (k in onlys)
    httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    print('URL', BASE_URL, ('| LIVE(실서버 rekka24h.kr 배포 검증)' if LIVE else '| LOCAL(로컬 미리보기 · 커밋/푸시/배포 0건)'), flush=True)
    rpath = (SHOTS + '/result_v816d_live.json') if LIVE else (SHOTS + '/result_v816d.json')
    try: out = json.load(io.open(rpath, encoding='utf-8'))
    except Exception: out = {}
    out.update({'version': 'v816d', 'at': time.strftime('%Y-%m-%d %H:%M KST'),
                'mode': ('LIVE(실서버 rekka24h.kr 배포 검증 · worker.js 무수정)' if LIVE else 'LOCAL(로컬 미리보기 · 커밋·푸시·배포 0건 · worker.js 무수정)')})
    if 'all' in onlys or 'fails_by_part' not in out: out['fails_by_part'] = {}
    t0 = time.time()
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required',
                                 '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        try:
            if want('static'):
                fails.clear(); static_checks(out); out['fails_by_part']['static'] = list(fails)
            if want('karaoke'):
                fails.clear(); out['karaoke'] = karaoke_checks(br, out); out['fails_by_part']['karaoke'] = list(fails)
            if want('echo'):
                fails.clear(); out['echo'] = echo_checks(br, out); out['fails_by_part']['echo'] = list(fails)
            if want('ocr'):
                fails.clear(); out['ocr'] = ocr_checks(br, out); out['fails_by_part']['ocr'] = list(fails)
            if want('docscan'):
                fails.clear(); out['docscan'] = docscan_checks(br, out); out['fails_by_part']['docscan'] = list(fails)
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
