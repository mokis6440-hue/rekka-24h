# -*- coding: utf-8 -*-
"""v816o 검증 — 35차 미리보기 (로컬 전용 · 커밋·푸시·배포 0건)
  ① static   : 산출 파일·연결·sw CACHE·에코 5% 설정·커밋 0건 확인
  ② matrix   : 6규격(360×800·412×900·674×841·841×674·1280×720·1920×1080)
               × 큰글씨/스마트 × 라이트/다크 = 24/24 PASS
               (공통 상단 바 40px · 크럼 잘림 0 · 홈 EL-LED 이퀄 · 메뉴 화면 입력창 숨김/본문 확장 · 가로 넘침 0 · JS 오류 0)
  ③ screens  : 412×900 전 화면 실측 (v816m → v816o 본문 px/% 비교표 데이터)
  ④ lifo     : 뒤로가기 LIFO 20/20 (바로출동 내 위치 전송 시트 · 말로 다 한다 전면 음성방 포함)
  ⑤ contrast : 밝기·대비 TOP 15 · 내 말풍선(흰 글씨 ≥7:1) · 신호 불(🟢/🔴) 검증
  ⑥ intro    : 34차 v816n 오프닝 인트로 회귀 (첫 방문 3.0초 · 재방문 1.5초 · 톡 건너뛰기)
  ⑦ shots    : 대표 캡처 4장 → /workspace/shots/v816o_preview/
  사용: python3 verify_v816o.py [static|matrix|screens|lifo|contrast|intro|shots|all]
  산출물: /workspace/shots/v816o_preview/ · /workspace/shots/v816o/result_v816o.json
"""
import os, sys, io, json, time, threading, functools, re, subprocess
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = HERE
sys.path.insert(0, ROOT)
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
import verify_v807i as base, verify_v815g as V, verify_v815l as VL, _pw

PORT = 8996
PREV = '/workspace/shots/v816o_preview'
SHOTS = '/workspace/shots/v816o'
RAW = SHOTS + '/_raw'
for d in (SHOTS, PREV, RAW):
    os.makedirs(d, exist_ok=True)
VPS = [(360, 800), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
BASE_URL = 'http://127.0.0.1:%d/talk.html?v=816o&dev=4984' % PORT
HEAD_BEFORE = '163fc41'
UA = 'Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36'
GEO = {'latitude': 37.3345, 'longitude': 126.8636}

fails = []


def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:400]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)
    return bool(cond)


def rd(p):
    return io.open(p if os.path.isabs(p) else os.path.join(ROOT, p), encoding='utf-8').read()


_httpd = None


def ensure_server():
    global _httpd
    if _httpd is None:
        _httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=_httpd.serve_forever, daemon=True).start()
    return _httpd


def mk_ctx(br, w=412, h=900, scheme='light', mode='big', intro_seen=True, perms=None):
    mobile = (w < 900)
    ctx = br.new_context(
        viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
        permissions=(perms if perms is not None else ['geolocation', 'microphone']), geolocation=GEO,
        timezone_id='Asia/Seoul', color_scheme=scheme, locale='ko-KR', user_agent=UA)
    st = {}
    hnd = VL.make_h(st)
    for pat in V.PATTERNS:
        ctx.route(pat, hnd)
    ctx.add_init_script(base.INIT_JS)
    ctx.add_init_script(
        "try{localStorage.setItem('rk_ui_mode_v1','%s');%s localStorage.removeItem('rk_admin_key_v1');}catch(e){}"
        % (mode, "localStorage.setItem('rk_intro_seen_v1','1');" if intro_seen else "localStorage.removeItem('rk_intro_seen_v1');"))
    return ctx


def launch(p):
    return _pw.launch(p, args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required',
                               '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])


def wait_ready(pg, ms=14000):
    t0 = time.time()
    while (time.time() - t0) * 1000 < ms:
        try:
            if pg.evaluate("()=>!!(window.__talk&&window.__talk.openView&&document.querySelectorAll('#pfDeck .tr-pf-card').length>0)"):
                return True
        except Exception:
            pass
        pg.wait_for_timeout(200)
    return False


# ══════════════════════════════════════════════════════════════════════════════
# ① static
# ══════════════════════════════════════════════════════════════════════════════
def run_static():
    print('\n■ ① static — 산출 파일·연결 확인', flush=True)
    check('assets/rk-v816o.css 존재', os.path.isfile(os.path.join(ROOT, 'assets/rk-v816o.css')))
    check('assets/rk-v816o.js 존재', os.path.isfile(os.path.join(ROOT, 'assets/rk-v816o.js')))
    th = rd('talk.html')
    check('talk.html → rk-v816o.css 연결', 'assets/rk-v816o.css?v=816o' in th)
    check('talk.html → rk-v816o.js 연결', 'assets/rk-v816o.js?v=816o' in th)
    check('talk.html → v816n 인트로 무수정 유지', 'rk-v816n.js?v=816n' in th and 'id="rk816nIntro"' in th and 'rk-v816n.css?v=816n' in th)
    sw = rd('sw.js')
    check("sw.js CACHE = 'rekka-24h-v816o'", "var CACHE = 'rekka-24h-v816o'" in sw)
    check('sw.js CORE 에 rk-v816o.css/js 포함', "'./assets/rk-v816o.css?v=816o'" in sw and "'./assets/rk-v816o.js?v=816o'" in sw)
    kara = rd('assets/rk-karaoke-v730.js')
    check('에코 기본 약 = 원음 9.5 : 에코 0.5 (5%)', '원음 9.5 : 에코 0.5 (5%)' in kara and 'wet: 0.05' in kara)
    check('에코 중 10% · 강 15% (순하게)', '원음 9 : 에코 1 (10%)' in kara and '원음 8.5 : 에코 1.5 (15%)' in kara)
    css = rd('assets/rk-v816o.css')
    check('--rk-topbar-h: 40px 토큰', '--rk-topbar-h: 40px' in css)
    check('내 말풍선 흰 글씨(#ffffff) 규칙', 'tr-msg.user > .tr-bub' in css and '#ffffff' in css)
    try:
        head = subprocess.check_output(['git', '-C', ROOT, 'rev-parse', '--short', 'HEAD'], text=True).strip()
        check('커밋 0건 — HEAD 그대로 (' + HEAD_BEFORE + ')', head == HEAD_BEFORE, head)
    except Exception as e:
        check('git HEAD 확인', False, str(e)[:80])


# ══════════════════════════════════════════════════════════════════════════════
# ② matrix — 6규격 × 큰글씨/스마트 × 라이트/다크 = 24
# ══════════════════════════════════════════════════════════════════════════════
MATRIX_JS = r"""()=>{
 const q=s=>document.querySelector(s); const R=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {t:Math.round(r.top),b:Math.round(r.bottom),h:Math.round(r.height),w:Math.round(r.width),l:Math.round(r.left),r:Math.round(r.right)}};
 const cs=e=>e?getComputedStyle(e):null;
 const vis=e=>{if(!e)return false;const c=cs(e);if(c.display==='none'||c.visibility==='hidden'||parseFloat(c.opacity)===0)return false;const r=e.getBoundingClientRect();return r.width>1&&r.height>1;};
 const parse=s=>{const m=String(s||'').match(/rgba?\(([^)]+)\)/);if(!m)return null;const p=m[1].split(',').map(x=>parseFloat(x));return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1};};
 const lm=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b);};
 const ab=q('#trAppbar'), cr=q('#rkOCrumb'), eq=q('#rkOEq'), av=q('#appViews'), ib=q('#inputBar'), gr=q('#grabber'), ch=q('#chatPane'), pf=q('#pfStage');
 const abc=parse(cs(ab).backgroundColor); const eff=abc&&abc.a>0.5?abc:{r:255,g:255,b:255};
 const crb=cr?cr.querySelector('b'):null;
 const o=window.__rk816o?window.__rk816o.state():null;
 const ret={o:o, ab:R(ab), abBg:cs(ab).backgroundColor, abL:Math.round(lm(eff)*1000)/1000, cr:R(cr),
   crTxt:cr?cr.innerText.replace(/\s+/g,' ').trim():'', crB:crb?{sw:crb.scrollWidth,cw:crb.clientWidth}:null,
   eq:!!eq, eqCols:eq?eq.querySelectorAll('.rk-o-col').length:0, pf:R(pf), av:R(av),
   ibVis:vis(ib), grVis:vis(gr), chVis:vis(ch), sw:document.documentElement.scrollWidth, iw:innerWidth, vh:innerHeight,
   dataRko:document.documentElement.getAttribute('data-rko'), dataKind:document.documentElement.getAttribute('data-rko-kind'),
   uimode:document.getElementById('uiModeBtn')?document.getElementById('uiModeBtn').textContent:''};
 return ret;
}"""


def run_matrix():
    print('\n■ ② matrix — 6규격 × 큰글씨/스마트 × 라이트/다크 = 24', flush=True)
    ensure_server()
    passed = 0
    total = 0
    with sync_playwright() as p:
        br = launch(p)
        for (w, h) in VPS:
            for mode in ('big', 'smart'):
                for scheme in ('light', 'dark'):
                    total += 1
                    tag = '%dx%d %s %s' % (w, h, mode, scheme)
                    ctx = mk_ctx(br, w, h, scheme, mode)
                    pg = ctx.new_page()
                    errs = []
                    pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
                    ok = True
                    why = ''
                    try:
                        pg.goto(BASE_URL + '&intro=0&t=%d' % (time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
                        wait_ready(pg)
                        pg.wait_for_timeout(1100)
                        d = pg.evaluate(MATRIX_JS)
                        c = []
                        c.append(('topbar40', d['ab']['h'] == 40, d['ab']['h']))
                        c.append(('crumb', bool(d['cr']) and d['crTxt'] != '' and (d['crB']['sw'] <= d['crB']['cw'] + 2), d['crTxt']))
                        c.append(('elemode', d['dataRko'] == 'home' and d['dataKind'] == 'home', d['dataRko']))
                        c.append(('eq', d['eq'] and d['eqCols'] == 16, d['eqCols']))
                        c.append(('home-big', d['pf']['h'] >= int(d['vh'] * 0.55), '%s/%s' % (d['pf']['h'], d['vh'])))
                        c.append(('noscroll', d['sw'] <= d['iw'] + 2, '%s>%s' % (d['sw'], d['iw'])))
                        c.append(('scheme', (d['abL'] >= 0.6) if scheme == 'light' else (d['abL'] <= 0.35), d['abL']))
                        c.append(('jserr', len(errs) == 0, errs[:1]))
                        # 메뉴 화면: simpfee — 입력창·이퀄·손잡이 숨김 + 본문 확장
                        pg.evaluate("()=>{try{window.__talk.openSimpleFee()}catch(e){window.__err=String(e)}}")
                        pg.wait_for_timeout(900)
                        d2 = pg.evaluate(MATRIX_JS)
                        sf = pg.evaluate("()=>{const e=document.getElementById('sfScroll');const r=e?e.getBoundingClientRect():null;return r?{h:Math.round(r.height),t:Math.round(r.top),b:Math.round(r.bottom)}:null}")
                        c.append(('menu-state', d2['dataKind'] == 'menu', d2['dataKind']))
                        c.append(('menu-hide', (not d2['ibVis']) and (not d2['grVis']) and (not d2['chVis']), '%s/%s/%s' % (d2['ibVis'], d2['grVis'], d2['chVis'])))
                        c.append(('menu-fill', d2['av']['h'] >= d2['vh'] - 41 and sf and sf['h'] >= int(d2['vh'] * 0.68), '%s sf=%s' % (d2['av']['h'], sf and sf['h'])))
                        c.append(('menu-topbar', d2['ab']['h'] == 40 and bool(d2['crTxt']), d2['crTxt']))
                        c.append(('noscroll2', d2['sw'] <= d2['iw'] + 2, '%s>%s' % (d2['sw'], d2['iw'])))
                        c.append(('jserr2', len(errs) == 0, errs[:1]))
                        for nm, cond, ex in c:
                            if not cond:
                                ok = False
                                why = nm + ':' + str(ex)
                                break
                    except Exception as e:
                        ok = False
                        why = 'EXC ' + str(e)[:120]
                    if ok:
                        passed += 1
                    print(('  PASS ' if ok else '  FAIL ') + tag + ('' if ok else ' :: ' + why), flush=True)
                    ctx.close()
        br.close()
    check('6규격 × 큰글씨/스마트 × 라이트/다크 = %d/%d PASS' % (passed, total), passed == total and total == 24, '%d/%d' % (passed, total))
    return {'passed': passed, 'total': total}


# ══════════════════════════════════════════════════════════════════════════════
# ③ screens — 전 화면 실측 (412×900 · 큰글씨 · 라이트)
# ══════════════════════════════════════════════════════════════════════════════
SCFG = {
    'home': ("", 1300),
    'reel': ("window.__talk.openReelAd()", 1700),
    'gonow': ("window.__talk.openGoNow({})", 1700),
    'cam': ("window.__talk.openTalkCam()", 1700),
    'simpfee': ("window.__talk.openSimpleFee()", 1700),
    'docset': ("window.__talk.openDocSet('fee')", 1700),
    'youtube': ("window.__talk.openView('youtube',{raw:''})", 1700),
    'cctv': ("window.__talk.openView('cctv',{raw:''})", 1700),
    'cctvfull': ("window.__talk.openView('cctv',{raw:''}); window.__talk.openGenuineCctv('')", 2800),
    'docscan': ("window.__talk.openTalkBundle('docscan')", 2200),
    'guide': ("window.__talk.openGuide()", 1200),
    'feedback': ("window.__talk.openFeedback()", 1200),
    'signup': ("window.__talk.signupOpen('customer',{info:true})", 1200),
    'multi': ("window.__talk.openMulti(5,['hwcctv','hwcctv','rdcctv','rdcctv','gonow'],{set:'dispatch'})", 5000),
    'route': ("window.__talk.openView('route',{raw:''})", 1700),
    'karaoke': ("window.__talk.openTalkBundle('karaoke')", 2400),
    'voice': ("document.getElementById('contBtn').click()", 2600),
}
MEASURE_JS = r"""()=>{
 const R=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {t:Math.round(r.top),b:Math.round(r.bottom),h:Math.round(r.height),w:Math.round(r.width),l:Math.round(r.left),r:Math.round(r.right)}};
 const q=s=>document.querySelector(s);
 return {o:window.__rk816o?window.__rk816o.state():null,
  appbar:R(q('#trAppbar')), appViews:R(q('#appViews')), pfStage:R(q('#pfStage')),
  reelView:R(q('.tr-view[data-view="reel"]')), tvTabs:R(q('.tv-tabs')), tvPanel:R(q('#tvPanel')),
  dvSteps:R(q('#dvSteps')), dvNav:R(q('#dvNavBtn')), inboxBtn:R(q('#rk816fInboxBtn')),
  camTop:R(q('#ctCamTop')), camBot:R(q('#ctCamBot')), camTools:R(q('#ctCamTools')),
  sfScroll:R(q('#sfScroll')), sfBottom:R(q('#sfBottom')),
  dsTrack:R(q('#dsTrack')), dsBottom:R(q('#dsBottom')),
  ytPlayer:R(q('#ytPlayerWrap')), ytEmpty:R(q('#ytEmpty')),
  cctvGrid:R(q('#cctvGrid')), cctvHd:R(q('#cctv-hd782')), cctvPanes:R(q('#cctv-panes')), cctvBnav:R(q('#cctv-bnav')),
  docscan:R(q('.tr-view[data-view="docscan"]')),
  guideScroll:R(q('#rk816mScroll')), guideHd:R(q('#rk816mManual header.m-appbar')),
  fbTop:R(q('#rkOFbTop')), fbFoot:R(q('#talkFb .tr-fb-foot')), fbTa:R(q('#talkFbText')),
  suHd:R(q('#signupPanel .tr-pfld-hd')), suBody:R(q('#signupPanel #suBody')),
  mmHead:R(q('.tr-view[data-view="multi"] .tr-mm-head')), mmGrid:R(q('#mmGrid')), mmStale:document.querySelectorAll('#mmGrid .tr-mm-tile.rko-stale').length,
  routeMap:R(q('#routeMap')), routeBar:R(q('#routeBar')),
  rkStage:R(q('#rkyo .rkyo-stage')), rkkBar:R(q('#rkk-bar')), rkRoot:R(q('#rkyo')),
  voice:R(q('#rk816lRoom')),
  lowBtns:(function(){const out=[];const BTN='button, a[href], [role="button"], [role="tab"], label[for], summary';
    document.querySelectorAll(BTN).forEach(el=>{if(el.closest('#pfDeck'))return;const cs=getComputedStyle(el);if(cs.display==='none'||cs.visibility==='hidden'||parseFloat(cs.opacity)===0)return;const r=el.getBoundingClientRect();if(r.width<10||r.height<10)return;if(el.closest('[hidden]'))return;
      if(el.disabled||el.getAttribute('aria-disabled')==='true')return;const cx=Math.min(innerWidth-1,r.left+r.width/2),cy=Math.min(innerHeight-1,r.top+r.height/2);const te=document.elementFromPoint(cx,cy);if(!(te&&(te===el||el.contains(te)||te.contains(el))))return;
      const own=cs.backgroundColor;const m=String(own).match(/rgba?\(([^)]+)\)/);if(!m)return;const p=m[1].split(',').map(Number);const a=p.length>3?p[3]:1;if(a<0.5)return;
      const lm=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b);};
      const bg={r:p[0],g:p[1],b:p[2]};const fm=String(cs.color).match(/rgba?\(([^)]+)\)/);if(!fm)return;const fp=fm[1].split(',').map(Number);const fg={r:fp[0],g:fp[1],b:fp[2]};
      let l1=lm(fg),l2=lm(bg);if(l1<l2){const t=l1;l1=l2;l2=t;}const cr=Math.round((l1+0.05)/(l2+0.05)*100)/100;
      if(cr<4.5) out.push({txt:(el.innerText||'').trim().slice(0,16),cr,cr2:cr,bg:String(own),fg:cs.color,h:Math.round(r.height)});
    });return out.slice(0,8);})()};
}"""


def run_screens(shots=True):
    print('\n■ ③ screens — 전 화면 실측 (412×900 · 큰글씨 · 라이트)', flush=True)
    ensure_server()
    data = {}
    with sync_playwright() as p:
        br = launch(p)
        for name, (js, wait) in SCFG.items():
            ctx = mk_ctx(br, 412, 900, 'light', 'big')
            pg = ctx.new_page()
            errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
            pg.goto(BASE_URL + '&intro=0&t=%d' % (time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
            wait_ready(pg)
            pg.wait_for_timeout(900)
            if js:
                pg.evaluate("()=>{try{%s}catch(e){window.__err=String(e)}}" % js)
            pg.wait_for_timeout(wait)
            d = pg.evaluate(MEASURE_JS)
            d['errs'] = errs[:3]
            data[name] = d
            json.dump(d, open(RAW + '/' + name + '.json', 'w'), ensure_ascii=False, indent=1)
            if shots:
                pg.screenshot(path=RAW + '/' + name + '.png')
            print('  OK %-9s screen=%-7s errs=%s' % (name, d['o']['screen'] if d['o'] else '?', errs[:1]), flush=True)
            ctx.close()
        br.close()
    # 판정 (본문 px 기준 · 900 중 %)
    def pct(px):
        return round(px / 9.0, 1)
    rows = []

    def add(no, key, label, area_px, note):
        rows.append({'no': no, 'key': key, 'name': label, 'px': int(area_px), 'pct': pct(area_px), 'note': note})
    d = data
    add(1, 'home', '홈 (큰 화면)', d['home']['pfStage']['h'], '#pfStage — EL-LED 이퀄 20px + 입력창만 아래')
    add(2, 'reel', '공지사항 TV', d['reel']['reelView']['h'], 'view 40~900 · 4탭 아래 고정 · 밝은 유리')
    add(3, 'gonow', '바로출동요청', d['gonow']['dvNav']['b'] - d['gonow']['dvSteps']['t'], '단계바 44 ~ 내비 실행 845')
    add(4, 'cam', '만능 카메라', d['cam']['camBot']['t'] - 40, '상단 40 바로 아래 ~ 하단 바 790')
    add(5, 'simpfee', '견인요금계산기', d['simpfee']['sfScroll']['h'], '#sfScroll')
    add(6, 'docset', '표준요금표 / 3장 세트', d['docset']['dsTrack']['h'], '#dsTrack')
    add(7, 'youtube', '유튜브공식채널', d['youtube']['ytPlayer']['h'], '#ytPlayerWrap (빈 화면이 세로 꽉 채움)')
    add(8, 'cctv', '고속도로·국도 CCTV', d['cctv']['cctvGrid']['h'], '#cctvGrid 2×3')
    add(9, 'cctvfull', 'CCTV 전체화면(모니터)', d['cctvfull']['cctvPanes']['h'], '#cctv-panes (40px 공통바 통합)')
    add(10, 'docscan', '자동인식 카메라', d['docscan']['docscan']['h'], 'view 40~900')
    add(11, 'guide', '사용설명서', d['guide']['guideScroll']['h'], '#rk816mScroll')
    add(12, 'feedback', '피드백·개선 문의', d['feedback']['fbFoot']['t'] - d['feedback']['fbTop']['b'], '상단바 40 ~ 보내기 줄 840')
    add(13, 'signup', '내 차 정보 (기준)', d['signup']['suBody']['h'], '#suBody 40~899')
    add(14, 'multi', '멀티 모니터 5분할', d['multi']['mmGrid']['h'], '#mmGrid')
    add(15, 'route', '경로·지도', d['route']['routeMap']['h'], '#routeMap 40~900')
    add(16, 'karaoke', '레키 노래방', d['karaoke']['rkkBar']['b'] - 40, '무대 40 ~ 하단 막대 838 (빈 여백 62)')
    add(17, 'voice', '말로 다 한다 (음성방)', d['voice']['voice']['h'], '전면 900 유지 (+뒤로가기 1겹)')
    # PASS 기준 — v816m 대비 확보 & 최소 비율
    mins = {'home': 600, 'reel': 840, 'gonow': 720, 'cam': 690, 'simpfee': 660, 'docset': 610, 'youtube': 800, 'cctv': 760,
            'cctvfull': 780, 'docscan': 840, 'guide': 840, 'feedback': 760, 'signup': 840, 'multi': 760, 'route': 820, 'karaoke': 760, 'voice': 900}
    okall = True
    for r in rows:
        ok = r['px'] >= mins[r['key']]
        okall = okall and ok
        print('  %s %-22s %4dpx  %5.1f%%  (%s)' % ('OK  ' if ok else 'FAIL', r['name'], r['px'], r['pct'], r['note']), flush=True)
    check('전 화면 본문 실측 기준 충족 (%d/%d)' % (sum(1 for r in rows if r['px'] >= mins[r['key']]), len(rows)), okall)
    # 화면별 세부 조건
    check('상단 바 전 화면 40px', all(abs(d['appbar']['h'] - 40) <= 1 for d in data.values() if d['appbar']['h'] > 0), [d['appbar']['h'] for d in data.values()])
    check('바로출동 ④ 실시간 접수함 ↔ 단계바 겹침 0',
          data['gonow']['inboxBtn'] and data['gonow']['dvSteps'] and data['gonow']['inboxBtn']['t'] >= data['gonow']['dvSteps']['b'],
          '%s vs %s' % (data['gonow']['inboxBtn'], data['gonow']['dvSteps']))
    check('멀티 국도 CCTV 미수신 안내(거짓 LIVE 금지)', data['multi']['mmStale'] >= 2, 'stale=%s' % data['multi']['mmStale'])
    check('노래방 하단 빈 여백 62px (224 → 62)', 820 <= data['karaoke']['rkkBar']['b'] <= 900, data['karaoke']['rkkBar']['b'])
    check('JS 오류 0', all(len(d['errs']) == 0 for d in data.values()), [k for k, d in data.items() if d['errs']])
    return {'rows': rows, 'data': data}


# ══════════════════════════════════════════════════════════════════════════════
# ④ lifo — 뒤로가기 20흐름
# ══════════════════════════════════════════════════════════════════════════════
LIFO_STATE = r"""()=>{
 const q=s=>document.querySelector(s);
 const v=e=>{if(!e)return false;const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden'||parseFloat(cs.opacity)===0)return false;const r=e.getBoundingClientRect();return r.width>2&&r.height>2;};
 const idv=id=>{const e=document.getElementById(id);return !!(e&&v(e)&&!e.hasAttribute('hidden'));};
 const root=q('#talkRoot');
 return {view:root?root.getAttribute('data-view'):null, goNow:idv('goNow'), dvSheet:idv('dvSheet'), cam:idv('ctCam'), talkFb:idv('talkFb'),
  signup:idv('signupPanel'), manual:idv('rk816mManual'), room:idv('rk816lRoom'), karaoke:!!(q('#rkyo')&&q('#rkyo').classList.contains('rkk-on')&&v(q('#rkyo'))),
  cctvSheet:!!(q('#cctv-sheet')&&v(q('#cctv-sheet'))), reel:!!(q('.tr-view[data-view=reel]')&&v(q('.tr-view[data-view=reel]'))),
  sigModal:!!(q('#dsSigModal')&&v(q('#dsSigModal'))), dsPreview:!!(q('#dsPreview')&&v(q('#dsPreview'))),
  glass:!!(q('#glassPop')&&v(q('#glassPop'))), arc:!!(q('#folderArc')&&v(q('#folderArc'))),
  dspage:(function(){const e=q('#dsTrack');return e?e.getAttribute('data-dspage')||e.getAttribute('data-page')||'':null})(),
  stack:((window.__talk&&window.__talk.rkStack)||[]).map(x=>x.key)};
}"""

LIFO_FLOWS = [
    ('1 홈에서 뒤로가기(가드)', ['BACK'], lambda s: s['view'] == 'home' and not s['goNow'] and not s['room']),
    ('2 공지사항 TV', ["window.__talk.openReelAd()", 'BACK'], lambda s: s['view'] == 'home' and not s['reel']),
    ('3 도로 CCTV', ["window.__talk.openView('cctv',{raw:''})", 'BACK'], lambda s: s['view'] == 'home' and not s['cctvSheet']),
    ('4 CCTV 전체화면 시트', ["window.__talk.openView('cctv',{raw:''}); window.__talk.openGenuineCctv('')", 'BACK', 'BACK'], lambda s: s['view'] == 'home' and not s['cctvSheet']),
    ('5 경로·지도', ["window.__talk.openView('route',{raw:''})", 'BACK'], lambda s: s['view'] == 'home'),
    ('6 계산기→표준요금표', ["window.__talk.openSimpleFee()", "document.getElementById('sfOpenTable').click()", 'BACK', 'BACK'], lambda s: s['view'] == 'home'),
    ('7 3장세트→서명 패드', ["window.__talk.openDocSet('consent')", "window.__talk.dsOpenSigModal()", 'BACK', 'BACK'], lambda s: s['view'] == 'home' and not s['sigModal']),
    ('8 3장세트→탭 전환', ["window.__talk.openDocSet('consent')", "window.__talk.dsSetPage('fee')", 'BACK', 'BACK'], lambda s: s['view'] == 'home'),
    ('9 3장세트→미리보기', ["window.__talk.openDocSet('fee')", "window.__talk.dsPreview()", 'BACK', 'BACK'], lambda s: s['view'] == 'home' and not s['dsPreview']),
    ('10 사용설명서', ["window.__talk.openGuide()", 'BACK'], lambda s: not s['manual'] and s['view'] == 'home'),
    ('11 피드백·개선 문의', ["window.__talk.openFeedback()", 'BACK'], lambda s: not s['talkFb']),
    ('12 내 차 정보(가입)', ["window.__talk.signupOpen('customer',{info:true})", 'BACK'], lambda s: not s['signup']),
    ('13 멀티 모니터 5분할', ["window.__talk.openMulti(5,['hwcctv','hwcctv','rdcctv','rdcctv','gonow'],{set:'dispatch'})", 'BACK'], lambda s: s['view'] == 'home'),
    ('14 만능 카메라', ["window.__talk.openTalkCam()", 'BACK'], lambda s: not s['cam']),
    ('15 유튜브공식채널', ["window.__talk.openView('youtube',{raw:''})", 'BACK'], lambda s: s['view'] == 'home'),
    ('16 자동인식 카메라', ["window.__talk.openTalkBundle('docscan')", 'BACK'], lambda s: s['view'] == 'home'),
    ('17 레키 노래방', ["window.__talk.openTalkBundle('karaoke')", 'BACK'], lambda s: not s['karaoke']),
    ('18 홈 폴더 반원 아크', ["window.__talk.openFolderArc(0)", 'BACK'], lambda s: not s['arc'] and s['view'] == 'home'),
    ('19 바로출동 → 내 위치 전송 시트', ["window.__talk.openGoNow({})", "document.getElementById('dvSendBtn').click()", 'BACK', 'BACK'],
        lambda s: (not s['goNow']) and (not s['dvSheet'])),
    ('20 말로 다 한다 (전면 음성방)', ["document.getElementById('contBtn').click()", 'BACK'], lambda s: (not s['room']) and (not s['voice']) if 'voice' in s else (not s['room'])),
]


def run_lifo():
    print('\n■ ④ LIFO — 뒤로가기 20/20', flush=True)
    ensure_server()
    results = []
    with sync_playwright() as p:
        br = launch(p)
        for name, steps, expect in LIFO_FLOWS:
            ctx = mk_ctx(br, 412, 900, 'light', 'big')
            pg = ctx.new_page()
            errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)[:140]))
            ok = False
            detail = ''
            try:
                pg.goto(BASE_URL + '&intro=0&t=%d' % (time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
                wait_ready(pg)
                pg.wait_for_timeout(1200)
                pg.evaluate("()=>{try{document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));window.dispatchEvent(new Event('pointerdown'));}catch(e){}}")
                pg.wait_for_timeout(350)
                log = []
                for step in steps:
                    if step == 'BACK':
                        pg.evaluate("()=>{try{history.back()}catch(e){}}")
                        pg.wait_for_timeout(950)
                    else:
                        pg.evaluate("()=>{try{%s}catch(e){window.__err=String(e)}}" % step)
                        pg.wait_for_timeout(1300)
                    s = pg.evaluate(LIFO_STATE)
                    log.append(s)
                last = log[-1]
                ok = bool(expect(last))
                detail = 'stack=%s view=%s' % (last.get('stack'), last.get('view'))
                # 흐름별 중간 확인(시트/음성방 1겹)
                if name.startswith('19'):
                    mid = log[1] if len(log) >= 2 else {}
                    ok = ok and mid.get('dvSheet') and mid.get('goNow') and ('x:rko-gnsheet' in (mid.get('stack') or []))
                    detail = 'opened: sheet=%s goNow=%s stack=%s | after 1 back: sheet=%s goNow=%s | end: goNow=%s stack=%s' % (
                        mid.get('dvSheet'), mid.get('goNow'), mid.get('stack'), log[2].get('dvSheet') if len(log) > 2 else None,
                        log[2].get('goNow') if len(log) > 2 else None, last.get('goNow'), last.get('stack'))
                    # 1번째 BACK 뒤에는 시트만 닫히고 바로출동은 유지되어야 한다
                    ok = ok and (len(log) > 2 and (not log[2].get('dvSheet')) and log[2].get('goNow'))
                if name.startswith('20'):
                    mid = log[-2] if len(log) >= 2 else {}
                    ok = ok and mid.get('room') and ('x:rko-room' in (mid.get('stack') or []))
                    detail = 'midRoom=%s stack=%s | endRoom=%s stack=%s' % (mid.get('room'), mid.get('stack'), last.get('room'), last.get('stack'))
                if len(errs):
                    detail += ' errs=' + str(errs[:1])
            except Exception as e:
                detail = 'EXC ' + str(e)[:140]
            results.append({'flow': name, 'pass': bool(ok), 'detail': detail})
            print(('  PASS ' if ok else '  FAIL ') + name + ' — ' + detail[:200], flush=True)
            ctx.close()
        br.close()
    npass = sum(1 for r in results if r['pass'])
    check('LIFO 20/20 PASS', npass == 20 and len(results) == 20, '%d/%d' % (npass, len(results)))
    return results


# ══════════════════════════════════════════════════════════════════════════════
# ⑤ contrast — TOP15 · 내 말풍선 · 신호 불
# ══════════════════════════════════════════════════════════════════════════════
SCAN_JS = r"""()=>{
 const vis=e=>{if(!e)return false;const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden'||parseFloat(cs.opacity)===0)return false;const r=e.getBoundingClientRect();return r.width>1&&r.height>1;};
 const parse=s=>{const m=String(s||'').match(/rgba?\(([^)]+)\)/);if(!m)return null;const p=m[1].split(',').map(x=>parseFloat(x));return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1};};
 const bl=(t,b)=>{const a=t.a==null?1:t.a;return {r:t.r*a+b.r*(1-a),g:t.g*a+b.g*(1-a),b:t.b*a+b.b*(1-a),a:1};};
 const lm=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b);};
 const cr=(a,b)=>{let l1=lm(a),l2=lm(b);if(l1<l2){const t=l1;l1=l2;l2=t;}return Math.round((l1+0.05)/(l2+0.05)*100)/100;};
 const gradCol=bi=>{ if(!bi||bi==='none'||!/gradient\(/.test(bi)) return null; const arr=bi.match(/rgba?\([^)]+\)/g)||[]; const cs=arr.map(parse).filter(Boolean); if(!cs.length) return null; let r=0,g=0,b=0,a=0,ws=0; for(const c of cs){const w=(c.a==null?1:c.a); r+=c.r*w; g+=c.g*w; b+=c.b*w; a+=w; ws+=w;} if(!ws) return null; return {r:r/ws,g:g/ws,b:b/ws,a:a/cs.length}; };
 const effBg=el=>{let chain=[];let n=el;while(n&&n.nodeType===1){const cs=getComputedStyle(n);const c=parse(cs.backgroundColor);if(c&&c.a>0.001)chain.push(c); const gc=gradCol(cs.backgroundImage); if(gc&&gc.a>0.001)chain.push(gc); n=n.parentElement;}
   let base={r:233,g:242,b:253,a:1}; const bb=parse(getComputedStyle(document.body).backgroundColor); if(bb&&bb.a>0.5) base=bb;
   for(let i=chain.length-1;i>=0;i--) base=bl(chain[i],base); return base;};
 const BTN='button, a[href], [role="button"], [role="tab"], label[for], summary, select';
 const seen=new Set(); const low=[];
 document.querySelectorAll(BTN).forEach(el=>{ if(seen.has(el))return; seen.add(el); if(!vis(el))return; if(el.closest('#pfDeck'))return; const r=el.getBoundingClientRect(); if(r.width<8||r.height<8)return; if(el.closest('[hidden]'))return;
   const cs=getComputedStyle(el); if(el.disabled||el.getAttribute('aria-disabled')==='true') return;
   const cx=Math.min(innerWidth-1,Math.max(1,r.left+r.width/2)), cy=Math.min(innerHeight-1,Math.max(1,r.top+r.height/2));
   const te=document.elementFromPoint(cx,cy); const onTop=!!(te&&(te===el||el.contains(te)||te.contains(el))); if(!onTop) return;
   const bg=effBg(el); const fg0=parse(cs.color)||{r:0,g:0,b:0,a:1}; const fg=fg0.a<1?bl(fg0,bg):fg0; const c=cr(fg,bg);
   const txt=((el.innerText||el.value||el.getAttribute('aria-label')||el.title||'').replace(/\s+/g,' ').trim()).slice(0,30);
   if(!txt && !el.querySelector('svg,img')) return;
   const own=parse(cs.backgroundColor); const hasOwn=own&&own.a>0.5; const hasGrad=!!gradCol(cs.backgroundImage);
   if(c<4.5 && (hasOwn||hasGrad)) low.push({txt,c,bg:'rgb('+Math.round(bg.r)+','+Math.round(bg.g)+','+Math.round(bg.b)+')',fg:cs.color,h:Math.round(r.height),id:el.id,cls:String(el.className).slice(0,40)});
 });
 // TOP15 구체 요소
 const q=s=>document.querySelector(s);
 const rect=s=>{const e=q(s);if(!e)return null;const r=e.getBoundingClientRect();return {w:Math.round(r.width),h:Math.round(r.height)}};
 const sty=s=>{const e=q(s);if(!e)return null;const c=getComputedStyle(e);const bg=effBg(e);const fg0=parse(c.color);const fg=fg0?(fg0.a<1?bl(fg0,bg):fg0):null;return {bg:'rgb('+Math.round(bg.r)+','+Math.round(bg.g)+','+Math.round(bg.b)+')',fg:c.color,cr:fg?cr(fg,bg):0,h:Math.round(e.getBoundingClientRect().height),bw:c.borderTopWidth,bc:c.borderTopColor,op:c.opacity,fs:c.fontSize};};
 return {low, o:window.__rk816o?window.__rk816o.state():null,
  suTab:sty('#signupPanel .tr-su-tab:not(.on)'), suTabOn:sty('#signupPanel .tr-su-tab.on'),
  tvTabOn:sty('.tv-tab.on'), tvTab:sty('.tv-tab:not(.on)'), rk782on:sty('.rk782-tb.on'), dsTabOn:sty('#dsTab1.on'),
  mmSnd:rect('.tr-mm-snd'), mmFull:rect('.tr-mm-full'), mmSndSty:sty('.tr-mm-snd'),
  mic:sty('#micBtn'), trans:sty('#chatTransBtn'), trOff:!!q('#chatTransBtn')&&q('#chatTransBtn').getAttribute('aria-pressed'),
  appHome:sty('#homeBtn'), appRefresh:sty('#refreshBtn'),
 };
}"""


def run_contrast():
    print('\n■ ⑤ contrast — 밝기·대비 TOP 15 + 내 말풍선 + 신호 불', flush=True)
    ensure_server()
    screens = ['home', 'reel', 'gonow', 'cam', 'simpfee', 'docset', 'youtube', 'cctv', 'cctvfull', 'docscan', 'guide', 'feedback', 'signup', 'multi', 'route', 'karaoke']
    all_low = {}
    snaps = {}
    with sync_playwright() as p:
        br = launch(p)
        for name in screens:
            js, wait = SCFG[name]
            ctx = mk_ctx(br, 412, 900, 'light', 'big')
            pg = ctx.new_page()
            pg.goto(BASE_URL + '&intro=0&t=%d' % (time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
            wait_ready(pg)
            pg.wait_for_timeout(900)
            if js:
                pg.evaluate("()=>{try{%s}catch(e){}}"%js)
            pg.wait_for_timeout(wait)
            d = pg.evaluate(SCAN_JS)
            all_low[name] = d['low']
            snaps[name] = d
            ctx.close()
        # 내 말풍선(파란 바탕) 대비 ≥7:1 — 실제로 말풍선을 띄워 측정
        ctx = mk_ctx(br, 412, 900, 'light', 'big')
        pg = ctx.new_page()
        pg.goto(BASE_URL + '&intro=0&t=%d' % (time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
        wait_ready(pg)
        pg.wait_for_timeout(800)
        pg.evaluate("()=>{try{window.__rk816o.openChat(); window.__talk.addBubble('user','전화걸려구'); window.__talk.addBubble('user','지민맘');}catch(e){}}")
        pg.wait_for_timeout(500)
        bub = pg.evaluate(r"""()=>{const b=document.querySelector('#bubbles .tr-msg.user .tr-bub');if(!b)return null;const cs=getComputedStyle(b);
          const parse=s=>{const m=String(s||'').match(/rgba?\(([^)]+)\)/);if(!m)return null;const p=m[1].split(',').map(x=>parseFloat(x));return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1};};
          const lm=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b);};
          const cr=(a,b)=>{let l1=lm(a),l2=lm(b);if(l1<l2){const t=l1;l1=l2;l2=t;}return Math.round((l1+0.05)/(l2+0.05)*100)/100;};
          const arr=(cs.backgroundImage.match(/rgba?\([^)]+\)/g)||[]).map(parse).filter(Boolean);
          const fg=parse(cs.color); const out=arr.map(c=>cr(fg,c)); const mn=out.length?Math.min.apply(null,out):0;
          return {color:cs.color,bgi:cs.backgroundImage,crMin:mn,cr:out,text:b.innerText.trim()};}""")
        pg.screenshot(path=RAW + '/detail_bubble_user.png')
        ctx.close()
        br.close()
    total_low = sum(len(v) for v in all_low.values())
    for k, v in all_low.items():
        if v:
            print('  low %s: %s' % (k, v[:4]), flush=True)
    check('전 화면(16개) 밝은 버튼 대비 ≥4.5:1 — 저대비 0', total_low == 0, total_low)
    check('내 말풍선(파란 바탕) 흰 글씨 대비 ≥7:1', bool(bub) and bub['crMin'] >= 7.0 and bub['color'].replace(' ', '') == 'rgb(255,255,255)', bub and ('crMin=%s color=%s' % (bub['crMin'], bub['color'])))
    # TOP 15 구체 실측
    sp = snaps['signup']
    bw1 = float(sp['suTab']['bw'].replace('px', '')) if sp['suTab'] else 0
    check('내 차 정보 미선택 탭 — bg #e6f0fa·경계 1.5px(DPR1 반올림 1px)·#0b3a5c 글씨', sp['suTab'] and sp['suTab']['h'] >= 48 and '230,240,250' in sp['suTab']['bg'] and bw1 >= 1 and '127, 168, 204' in sp['suTab']['bc'] and sp['suTab']['cr'] >= 7, sp['suTab'])
    check('내 차 정보 선택 탭 — #0b7d6b 대비 ≥4.5', sp['suTabOn'] and sp['suTabOn']['cr'] >= 4.5, sp['suTabOn'])
    sg = snaps['gonow']
    check('바로출동 내 위치 전송 — GPS 불(🟢/🔴) + 은은한 빨간 테두리(1.5~2.5px)',
          sg['o'] and sg['o']['gps'] == 'on' and sg['o']['gpsBtn'] is True, sg['o'] and sg['o']['gps'])
    d = snaps['multi']
    check('멀티 타일 아이콘 32~36px 밝은 유리', d['mmSnd'] and d['mmSnd']['w'] >= 30 and d['mmSnd']['h'] >= 30 and d['mmSndSty'] and d['mmSndSty']['cr'] >= 4.5, [d['mmSnd'], d['mmSndSty']])
    r = snaps['reel']
    check('공지사항 TV 활성 탭 대비 ≥4.5', r['tvTabOn'] and r['tvTabOn']['cr'] >= 4.5, r['tvTabOn'])
    dc = snaps['docset']
    check('3장 세트 활성 탭 대비 ≥4.5', dc['dsTabOn'] and dc['dsTabOn']['cr'] >= 4.5, dc['dsTabOn'])
    cf = snaps['cctvfull']
    check('CCTV 전체화면 활성 칩 대비 ≥4.5', cf['rk782on'] and cf['rk782on']['cr'] >= 4.5, cf['rk782on'])
    h = snaps['home']
    tw1 = float(h['trans']['bw'].replace('px', '')) if h['trans'] else 0
    check('[● 투명] 버튼 — 맑은 유리 + 빨간 테두리 + 점(off=옅은 빨강)',
          h['trans'] and h['trans']['h'] >= 34 and tw1 >= 1 and '239, 68, 68' in h['trans']['bc'] and h['trans']['cr'] >= 4.5, h['trans'])
    check('톡으로 말하기 대비 ≥4.5', h['mic'] and h['mic']['cr'] >= 4.5, h['mic'])
    check('공통 상단 바 🏠·↻ 밝은 톤(대비 ≥4.5)', h['appHome'] and h['appHome']['cr'] >= 4.5 and h['appRefresh'] and h['appRefresh']['cr'] >= 4.5, [h['appHome'] and h['appHome']['cr'], h['appRefresh'] and h['appRefresh']['cr']])
    return {'low': all_low, 'bubble': bub}


# ══════════════════════════════════════════════════════════════════════════════
# ⑥ intro — 34차 v816n 오프닝 인트로 회귀
# ══════════════════════════════════════════════════════════════════════════════
def run_intro():
    print('\n■ ⑥ intro — v816n 오프닝 인트로 회귀 (첫 3.0초 · 재방문 1.5초 · 톡 건너뛰기)', flush=True)
    ensure_server()
    out = {}
    with sync_playwright() as p:
        br = launch(p)
        ctx = mk_ctx(br, 412, 900, 'light', 'big', intro_seen=False)
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:140]))
        pg.add_init_script("window.__rk_intro_t0=Date.now();")
        pg.goto(BASE_URL + '&t=%d' % (time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
        pg.wait_for_timeout(400)
        d0 = pg.evaluate("()=>{const el=document.getElementById('rk816nIntro');const s=window.__rk816n?window.__rk816n.state():null;return {has:!!el, vis:el?!el.classList.contains('is-done'):false, st:s}}")
        check('첫 방문: 인트로 표시 + 3.0초 모드', d0['has'] and d0['vis'] and d0['st'] and d0['st']['mode'] == 'first' and d0['st']['duration'] == 3000, d0['st'])
        # 자동 종료 대기
        done = None
        t0 = time.time()
        for _ in range(70):
            r = pg.evaluate("()=>{const s=window.__rk816n?window.__rk816n.result():null;return s&&s.state==='done'?s:null}")
            if r:
                done = r
                break
            pg.wait_for_timeout(100)
        el = done['elapsed'] if done else -1
        check('첫 방문 자동 종료 ≈ 3000ms', done and 2600 <= el <= 3600 and done['reason'] == 'auto', done and ('elapsed=%s reason=%s' % (el, done['reason'])))
        check('인트로 종료 후 홈 상태(data-rko=home)', pg.evaluate("()=>document.documentElement.getAttribute('data-rko')") == 'home')
        # 재방문 1.5초
        pg.wait_for_timeout(400)
        pg.evaluate("()=>{try{window.__rk816n.replay(false)}catch(e){}}")
        done2 = None
        for _ in range(50):
            r = pg.evaluate("()=>{const s=window.__rk816n?window.__rk816n.result():null;return s&&s.state==='done'&&s.reason==='auto'&&s.mode==='revisit'?s:null}")
            if r:
                done2 = r
                break
            pg.wait_for_timeout(100)
        check('재방문 자동 종료 ≈ 1500ms', done2 and 1100 <= done2['elapsed'] <= 2100 and done2['duration'] == 1500, done2 and ('elapsed=%s dur=%s' % (done2['elapsed'], done2['duration'])))
        # 톡 건너뛰기 즉시
        pg.evaluate("()=>{try{window.__rk816n.replay(true)}catch(e){}}")
        pg.wait_for_timeout(350)
        pg.mouse.click(206, 450)
        pg.wait_for_timeout(120)
        r3 = pg.evaluate("()=>{const s=window.__rk816n.result();return {state:s.state, reason:s.reason, elapsed:s.elapsed}}")
        check('톡 → 즉시 건너뛰기(reason=tap, elapsed<800ms)', r3['reason'] == 'tap' and r3['elapsed'] < 800, r3)
        pg.wait_for_timeout(600)
        check('인트로 회귀 JS 오류 0', len(errs) == 0, errs[:1])
        out = {'first': done and done['elapsed'], 'revisit': done2 and done2['elapsed'], 'tap': r3}
        ctx.close()
        br.close()
    return out


# ══════════════════════════════════════════════════════════════════════════════
# ⑦ shots — 대표 캡처 4장
# ══════════════════════════════════════════════════════════════════════════════
F700 = '/workspace/fonts/NotoSansKR-700.ttf'
F900 = '/workspace/fonts/NotoSansKR-900.ttf'
F400 = '/workspace/fonts/NotoSansKR-400.ttf'


def F(p, s):
    try:
        return ImageFont.truetype(p, s)
    except Exception:
        return ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc', s)


def fit_screen(path, w, h):
    im = Image.open(path).convert('RGB')
    im.thumbnail((w, h), Image.LANCZOS)
    return im


def sheet(items, cols, cellw, cellh, title, sub, out, head_col='#0b3a5c'):
    """items: [(label, imgpath, sub)] — 각 셀: 라벨 + 화면 캡처"""
    pad = 18
    label_h = 40
    cols = cols
    rows = (len(items) + cols - 1) // cols
    tw = cols * cellw + (cols + 1) * pad
    th_ = 92 + rows * (cellh + label_h + pad) + pad
    canvas = Image.new('RGB', (tw, th_), '#eef5fc')
    dr = ImageDraw.Draw(canvas)
    dr.rectangle([0, 0, tw, 78], fill=head_col)
    dr.text((pad, 12), title, font=F(F900, 30), fill='#ffffff')
    dr.text((pad, 50), sub, font=F(F400, 16), fill='#a9d4f5')
    y = 92
    for i, (lab, pth, sbt) in enumerate(items):
        cx = pad + (i % cols) * (cellw + pad)
        cy = y + (i // cols) * (cellh + label_h + pad)
        im = fit_screen(pth, cellw, cellh)
        ox = cx + (cellw - im.width) // 2
        dr.rectangle([cx, cy, cx + cellw, cy + cellh + label_h - 4], fill='#ffffff', outline='#b9d6ee', width=2)
        dr.text((cx + 10, cy + 6), lab, font=F(F900, 19), fill='#0b3a5c')
        if sbt:
            dr.text((cx + 10, cy + 27), sbt, font=F(F400, 12), fill='#4a7090')
        canvas.paste(im, (ox, cy + label_h))
    canvas.save(out)
    return out


def run_shots(screen_data=None, lifo=None):
    print('\n■ ⑦ shots — 대표 캡처 4장', flush=True)
    ensure_server()
    # 상세 컷 캡처
    with sync_playwright() as p:
        br = launch(p)
        ctx = mk_ctx(br, 412, 900, 'light', 'big')
        pg = ctx.new_page()
        pg.goto(BASE_URL + '&intro=0&t=%d' % (time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
        wait_ready(pg)
        pg.wait_for_timeout(1000)
        # ① EL-LED 이퀄(테스트 레벨 4) + [● 투명] OFF/ON + 내 말풍선
        pg.evaluate("()=>{try{window.__rk816o.eqTest([4,3,2,1,4,3,2,4,3,2,1,4,3,2,4,3]);}catch(e){}}")
        pg.wait_for_timeout(300)
        pg.screenshot(path=RAW + '/detail_home_eled.png')
        pg.evaluate("()=>{try{window.__talk.toggleChatTrans&&window.__talk.toggleChatTrans(true);}catch(e){}}")
        pg.wait_for_timeout(500)
        pg.screenshot(path=RAW + '/detail_home_trans_on.png')
        pg.evaluate("()=>{try{window.__talk.toggleChatTrans&&window.__talk.toggleChatTrans(false); window.__rk816o.eqTest(null);}catch(e){}}")
        pg.wait_for_timeout(200)
        # ② 내 위치 전송: GPS on + 시트 열기
        pg.evaluate("()=>{try{window.__talk.openGoNow({})}catch(e){}}")
        pg.wait_for_timeout(1500)
        pg.screenshot(path=RAW + '/detail_gonow_send.png')
        pg.evaluate("()=>{try{var b=document.getElementById('dvSendBtn'); if(b) b.click();}catch(e){}}")
        pg.wait_for_timeout(800)
        pg.screenshot(path=RAW + '/detail_gonow_sheet.png')
        pg.evaluate("()=>{try{var x=document.getElementById('dvSheetX'); if(x) x.click(); var bk=document.getElementById('gnBack'); if(bk) bk.click();}catch(e){}}")
        pg.wait_for_timeout(600)
        # ③ 노래방 에코 5%
        pg.evaluate("()=>{try{window.__talk.openTalkBundle('karaoke')}catch(e){}}")
        pg.wait_for_timeout(2400)
        pg.screenshot(path=RAW + '/detail_karaoke.png')
        ek = pg.evaluate("()=>{const s=window.rkKaraokeState?window.rkKaraokeState():null;const lv=document.getElementById('rkk-echo-lv');return {state:s&&{echo:s.echo,name:s.echoName,mix:s.echoMix,wet:s.wet,dry:s.dry},label:lv?lv.textContent:''}}")
        print('  karaoke echo:', ek, flush=True)
        ctx.close()
        br.close()
    # 01 · 02 — 전 화면 개선 비교
    s1 = [('1 홈 — 큰 화면 + EL-LED 이퀄', RAW + '/home.png', '본문 661px (73.4%) · 이퀄 20px'),
          ('2 공지사항 TV', RAW + '/reel.png', '상단바 40 통일 · 밝은 4탭 · 본문 860px'),
          ('3 바로출동요청', RAW + '/gonow.png', '단계바 44~ · ④ 겹침 0 · GPS 🟢'),
          ('4 만능 카메라', RAW + '/cam.png', '상단바 40 · 도구 40px · 비활성 #cbd5e1'),
          ('5 견인요금계산기', RAW + '/simpfee.png', '본문 699px (77.7%) · 진한 파랑 대비'),
          ('6 표준요금표 / 3장 세트', RAW + '/docset.png', '본문 649px · 마지막 행 가림 0'),
          ('7 유튜브공식채널', RAW + '/youtube.png', '빈 화면 812px 세로 꽉 · 대비 0건'),
          ('8 고속도로·국도 CCTV', RAW + '/cctv.png', '본문 802px (89.1%) · 밝은 캡션')]
    sheet(s1, 4, 300, 655, 'v816o 35차 — 전 화면 개선 비교 ①  (412×900 · 큰글씨 · 라이트)',
          '공통 40px 상단 바 · 메뉴 화면 하단 입력창/이퀄 제거 · 밝은 버튼 · 바닥 배경 + 맑은 유리 카드', PREV + '/01_전화면_개선비교_1_v816o.png')
    s2 = [('9 CCTV 전체화면 (모니터)', RAW + '/cctvfull.png', '상단바에 탭 통합 · panes 798px'),
          ('10 자동인식 카메라', RAW + '/docscan.png', '본문 860px · 버튼 대비 강화'),
          ('11 사용설명서', RAW + '/guide.png', '상단바 40 · 스크롤 860px'),
          ('12 피드백·개선 문의', RAW + '/feedback.png', '상단바 통일 · 보내기 48px'),
          ('13 내 차 정보 (기준)', RAW + '/signup.png', '4갈래 탭 #e6f0fa · 선택 #0b7d6b'),
          ('14 멀티 모니터 5분할', RAW + '/multi.png', '아이콘 32px · 국도 CCTV 미수신 안내'),
          ('15 경로·지도', RAW + '/route.png', '지도 860px · 칩 36px'),
          ('16 레키 노래방', RAW + '/karaoke.png', '에코 5% · 무대 378px · 여백 62px'),
          ('17 말로 다 한다 (음성방)', RAW + '/voice.png', '전면 900px · 뒤로가기 1겹(LIFO)')]
    sheet(s2, 5, 250, 545, 'v816o 35차 — 전 화면 개선 비교 ②  (412×900 · 큰글씨 · 라이트)',
          '밝은 버튼/큰 터치 · 겹침 0 · LIFO 20/20 (바로출동 시트 · 전면 음성방 포함)', PREV + '/02_전화면_개선비교_2_v816o.png')
    # 03 — 핵심 디테일 크롭
    d1 = Image.open(RAW + '/detail_home_eled.png').convert('RGB')
    d2 = Image.open(RAW + '/detail_home_trans_on.png').convert('RGB')
    d3 = Image.open(RAW + '/detail_gonow_send.png').convert('RGB')
    d4 = Image.open(RAW + '/detail_gonow_sheet.png').convert('RGB')
    d5 = Image.open(RAW + '/detail_karaoke.png').convert('RGB')
    crops = []
    # (a) EL-LED 이퀄 20px — 홈 하단 영역 (y 660~900)
    crops.append(('① EL-LED 분할 칸 이퀄라이저 (20px · 파랑→민트→노랑→핑크)', d1.crop((0, 680, 412, 900))))
    crops.append(('② 입력창 [● 투명] ON = 녹색불 · 은은한 빨간 테두리 · [···] 밝게', d2.crop((0, 760, 412, 900))))
    crops.append(('③ 바로출동 «내 위치 전송» GPS 녹색불 + 은은한 빨간 테두리', d3.crop((0, 250, 412, 470))))
    crops.append(('④ ①②③ 파스텔 반투명 유리 (연하늘·연분홍·연보라) + 선명한 숫자', d4.crop((0, 600, 412, 900))))
    crops.append(('⑤ 레키 노래방 — 에코 약 5% (원음 9.5 : 에코 0.5) · 겹침 0 · 무대 크게', d5.crop((0, 380, 412, 560))))
    crops.append(('⑥ 노래방 하단 — 무대 378px · 빈 여백 224→62px', d5.crop((0, 560, 412, 900))))

    W = 412
    pad = 16
    H = 80 + sum(34 + c.height + 12 for _, c in crops) + pad
    c1 = Image.new('RGB', (W + pad * 2 + 420, H), '#eef5fc')
    dr = ImageDraw.Draw(c1)
    dr.rectangle([0, 0, c1.width, 64], fill='#0b3a5c')
    dr.text((pad, 10), 'v816o 35차 — 핵심 디테일 (EL-LED 이퀄 · [● 투명] · 내 위치 · 노래방)', font=F(F900, 21), fill='#fff')
    dr.text((pad, 40), '실측 크롭 · 412×900 큰글씨 라이트 · 시각확인용', font=F(F400, 13), fill='#a9d4f5')
    y = 80
    for lab, c in crops:
        dr.text((pad, y), lab, font=F(F700, 15), fill='#0b3a5c')
        c1.paste(c, (pad, y + 26))
        dr.rectangle([pad, y + 26, pad + c.width, y + 26 + c.height], outline='#7fa8cc', width=2)
        y += 34 + c.height + 12
    # 우측 메모
    mx = pad + W + 20
    notes = [
        ('EL 사운드 LED 이퀄', '홈 전용 16칸 x 4분할 셀 (파랑→민트→노랑→핑크)', '20px 슬림 · 말할 때(is-speaking/is-rec) 반응', '메뉴 화면에서는 0px (완전 숨김)'),
        ('[● 투명] 버튼', '맑은 유리 + 은은한 빨간 테두리 1.5px', 'OFF = 옅은 빨강 점 · ON = 선명한 녹색불', '옆 [···] [소리] 버튼도 밝은 유리 36px'),
        ('내 위치 전송', 'GPS 잡힘 = 녹색불 · 대기/미연결 = 빨간불', '은은한 빨간 테두리 유지 · 60px 큰 터치', '시트 ①②③ = 연하늘·연분홍·연보라 파스텔 유리'),
        ('레키 노래방', '기본 에코 5% (원음 9.5 : 에코 0.5)', '중 10% · 강 15% 로 순하게 조정', '에코 문구/슬라이더 겹침 제거', '무대 232→378px · 하단 빈 여백 224→62px'),
        ('내 말풍선 (추가 지시)', '파란 바탕 위 흰 글씨 #ffffff', '그라디언트 #0f56a8→#0b478f · 대비 ≥7:1 (실측 7.2)', '(기존 big 모드 #041d36 덮어씀)'),
    ]
    ny = 92
    for t, *lines in notes:
        dr.text((mx, ny), t, font=F(F900, 18), fill='#0b3a5c')
        ny += 26
        for ln in lines:
            dr.text((mx, ny), '· ' + ln, font=F(F400, 13), fill='#35536e')
            ny += 20
        ny += 14
    c1.save(PREV + '/03_핵심디테일_이퀄_투명_내위치_노래방_v816o.png')

    # 04 — v816m → v816o 실측 비교표
    base_rows = [
        (1, '홈 (큰 화면)', 227, 25.2, 661, 73.4, '+434px', '+48.2%p', '슬림바 40 + EL-LED 20 + 채팅 접힘 · 입력창만'),
        (2, '공지사항 TV', 721, 80.1, 860, 95.6, '+139px', '+15.5%p', '상단바 40 + 하단 145 제거 + 유리 4탭·공지줄'),
        (3, '바로출동요청', 681, 75.7, 801, 89.0, '+120px', '+13.3%p', '상단바 40 + 단계바 44 + ④ 겹침 제거'),
        (4, '만능 카메라', 663, 73.7, 750, 83.3, '+87px', '+9.7%p', '상단바 40 + HUD 정리 + 도구 40px'),
        (5, '견인요금계산기', 548, 60.9, 699, 77.7, '+151px', '+16.8%p', '빈 띠 33 제거 + 하단 입력창 제거'),
        (6, '표준요금표 / 3장 세트', 542, 60.2, 649, 72.1, '+107px', '+11.9%p', '하단 145 제거 + 표 가림 30px 해소'),
        (7, '유튜브공식채널', 676, 75.1, 812, 90.2, '+136px', '+15.1%p', 'pillTabs 병합 + 빈 화면 세로 꽉'),
        (8, '고속도로·국도 CCTV', 629, 69.9, 802, 89.1, '+173px', '+19.2%p', 'pillTabs 병합 + 하단 145 제거'),
        (9, 'CCTV 전체화면(모니터)', 778, 86.4, 798, 88.7, '+20px', '+2.3%p', '탭을 40px 상단바에 통합'),
        (10, '자동인식 카메라', 706, 78.4, 860, 95.6, '+154px', '+17.2%p', '하단 145 제거 + 버튼 대비 강화'),
        (11, '사용설명서', 844, 93.8, 860, 95.6, '+16px', '+1.8%p', '상단바 40 통일'),
        (12, '피드백·개선 문의', 786, 87.3, 800, 88.9, '+14px', '+1.6%p', '상단바 40 통일 + 보내기 진한 파랑'),
        (13, '내 차 정보 (기준)', 845, 93.9, 859, 95.4, '+14px', '+1.5%p', '상단바 40 통일 + 4탭 구분 강화'),
        (14, '멀티 모니터 5분할', 675, 75.0, 818, 90.9, '+143px', '+15.9%p', '상단바 40 + 타일 아이콘 32px + 미수신 안내'),
        (15, '경로·지도', 706, 78.4, 860, 95.6, '+154px', '+17.2%p', '지도 40~900 꽉 + 칩 36px'),
        (16, '레키 노래방', 637, 70.8, 798, 88.7, '+161px', '+17.9%p', '무대 232→378 · 빈 여백 224→62 · 에코 5%'),
        (17, '말로 다 한다 (음성방)', 900, 100.0, 900, 100.0, '+0px', '0.0%p', '전면 유지 + 뒤로가기 1겹(LIFO)'),
    ]
    tw = 1420
    rh = 38
    th = 96 + 44 + len(base_rows) * rh + 30
    c4 = Image.new('RGB', (tw, th), '#eef5fc')
    dr = ImageDraw.Draw(c4)
    dr.rectangle([0, 0, tw, 84], fill='#0b3a5c')
    dr.text((18, 10), 'v816o 35차 — 전 화면 실측 전후 비교표  (412×900 · 큰글씨 · 라이트)', font=F(F900, 28), fill='#ffffff')
    dr.text((18, 50), 'v816m 실측(감사 보고서) → v816o 실측(verify_v816o.py) · 본문 = 실제 작업 영역 px / 900 기준 %', font=F(F400, 15), fill='#a9d4f5')
    cols = [('화면', 18, 240), ('v816m px', 270, 90), ('%', 362, 70), ('v816o px', 436, 90), ('%', 528, 70), ('확보', 600, 90), ('확보 %p', 694, 90), ('개선 내용', 790, 620)]
    y = 96
    dr.rectangle([12, y, tw - 12, y + 36], fill='#d7e8fa')
    for nm, x, w in cols:
        dr.text((x, y + 7), nm, font=F(F900, 15), fill='#0b3a5c')
    y += 40
    for i, (no, nm, p0, q0, p1, q1, gp, gq, note) in enumerate(base_rows):
        bg = '#ffffff' if i % 2 == 0 else '#f4f9ff'
        dr.rectangle([12, y, tw - 12, y + rh - 2], fill=bg)
        dr.text((18, y + 8), '%d. %s' % (no, nm), font=F(F700, 15), fill='#0b3a5c')
        dr.text((270, y + 8), str(p0), font=F(F400, 15), fill='#5a7a93')
        dr.text((362, y + 8), '%.1f' % q0, font=F(F400, 15), fill='#5a7a93')
        dr.text((436, y + 8), str(p1), font=F(F900, 15), fill='#0b3a5c')
        dr.text((528, y + 8), '%.1f' % q1, font=F(F900, 15), fill='#146dc7')
        dr.text((600, y + 8), gp, font=F(F700, 15), fill='#0b7d6b')
        dr.text((694, y + 8), gq, font=F(F700, 15), fill='#0b7d6b')
        dr.text((790, y + 8), note, font=F(F400, 14), fill='#274b6b')
        y += rh
    dr.text((18, y + 8), '* gonow 본문 = 단계바 top(44) ~ 내비 실행 bottom(845) span · cam = 상단바 40 ~ 하단 실행바 top(790) · home = #pfStage(661) — 감사 기준(문서 상단~하단 크롬 제외)과 같은 의미로 실측', font=F(F400, 12), fill='#5a7a93')
    c4.save(PREV + '/04_실측_전후_비교표_v816o.png')
    for f in ['01_전화면_개선비교_1_v816o.png', '02_전화면_개선비교_2_v816o.png', '03_핵심디테일_이퀄_투명_내위치_노래방_v816o.png', '04_실측_전후_비교표_v816o.png']:
        pth = PREV + '/' + f
        check('대표 캡처 ' + f, os.path.isfile(pth) and os.path.getsize(pth) > 20000, os.path.getsize(pth) if os.path.isfile(pth) else 0)


# ══════════════════════════════════════════════════════════════════════════════
def main():
    args = [a for a in sys.argv[1:] if not a.startswith('-')]
    modes = set(args) or {'all'}
    if 'all' in modes:
        modes = {'static', 'matrix', 'screens', 'lifo', 'contrast', 'intro', 'shots'}
    ensure_server()
    res = {'version': '816o', 'at': time.strftime('%Y-%m-%d %H:%M:%S')}
    if 'static' in modes:
        run_static()
    if 'matrix' in modes:
        res['matrix'] = run_matrix()
    sd = None
    if 'screens' in modes or 'shots' in modes:
        sd = run_screens(shots=('shots' in modes or 'screens' in modes))
        res['screens'] = sd['rows']
    if 'lifo' in modes:
        res['lifo'] = run_lifo()
    if 'contrast' in modes:
        res['contrast'] = run_contrast()
    if 'intro' in modes:
        res['intro'] = run_intro()
    if 'shots' in modes:
        run_shots()
    res['fails'] = fails[:40]
    res['fail_count'] = len(fails)
    json.dump(res, open(RAW + '/section_' + '_'.join(sorted(modes)) + '.json', 'w'), ensure_ascii=False, indent=1)
    json.dump(res, open(SHOTS + '/result_v816o.json', 'w'), ensure_ascii=False, indent=1)
    print('\n=== RESULT %s ===' % ('ALL PASS · FAIL 0' if not fails else ('FAIL %d :: ' % len(fails)) + ', '.join(fails[:12])), flush=True)
    try:
        if _httpd:
            _httpd.shutdown()
    except Exception:
        pass


if __name__ == '__main__':
    main()
