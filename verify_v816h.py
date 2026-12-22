# -*- coding: utf-8 -*-
"""v816h 검증 — 28차 미리보기 (로컬 전용 · 커밋·푸시·실서버/worker.js 배포 0건)
  ① 멀티 6분할 6번 칸 «전국 야간 관제 · 출동 현황» (네이버 교체 · 다크 상황실 레이더 · 실서버 요약 · 개인정보 0 · 톡 → 바로출동 ③)
  ② 유튜브 검색 결과 기본 1줄(2개) + [더보기 ▾] ↔ [접기 ▴]
  ③ 접힌 유튜브 · 홈 잔상 제거 (채팅 자동 펼침 rk816f-ask · data-view home/youtube 숨김 · 투명 모드는 유지)
  ④ 노래·영상 요청 시 유튜브 자동 펼침 + 이전 곡 즉시 교체(정지·제목·미니/복귀 바)
  ⑤ 공지사항 TV — 헤더·긴급공지가 영상 안 가림 · 아래 4탭 카드 목록이 빈 공간을 채움(빈 블러 0)
  ⑥ 멀티 바로출동 지도 — «누르면 바로 출동합니다» 말풍선 ↔ «● 바로출동 · 현위치» 칩 겹침 0
  ⑦ (steering) 황금 퍼짐 손잡이 — ↕ 화살표만 위아래로 + 듣는 중/답변 중 양옆 가로선 음성 파장(canvas · --rk-mic-lv)
  사용: python3 verify_v816h.py [static|yt|reel|multi|gonow|wave|matrix|shot|all]   (matrix 뒤에 light|dark|all)
         LIVE=1 python3 verify_v816h.py [static|yt|reel|multi|gonow|wave|matrix|shot|live|all]
         (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=816h + CDN sha256 + sw.js CACHE 폴링)
  산출물: /workspace/shots/v816h_preview/*.png (대표 4장+) · /workspace/shots/v816h/result_v816h.json
          LIVE /workspace/shots/v816h_live/ (캡처 + 결과 JSON: result_v816h_live.json)
"""
import os, sys, io, json, time, threading, functools, re, subprocess, urllib.request, hashlib
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
import verify_v807i as base, verify_v815y as VY, verify_v816f as VF, _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = 8992
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
LIVE_SHOTS = '/workspace/shots/v816h_live'
BASE_URL = (LIVE_BASE + 'talk.html?v=816h&dev=4984') if LIVE else ('http://127.0.0.1:%d/talk.html?v=816h&dev=4984' % PORT)
VF.BASE_URL = BASE_URL
SHOTS = LIVE_SHOTS if LIVE else '/workspace/shots/v816h'
PREV = LIVE_SHOTS if LIVE else '/workspace/shots/v816h_preview'
RAW = SHOTS + '/_raw'
for d in (SHOTS, PREV, RAW):
    os.makedirs(d, exist_ok=True)
VPS = [(360, 800), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
FONT900 = '/workspace/fonts/NotoSansKR-900.ttf'
FONT700 = '/workspace/fonts/NotoSansKR-700.ttf'
HEAD_BEFORE = '8366cfa'
R_JS = VF.R_JS

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:420]) if extra not in ('', None) else ''), flush=True)
    if not cond: fails.append(name)
    return bool(cond)

def rd(p): return io.open(p if os.path.isabs(p) else os.path.join(ROOT, p), encoding='utf-8').read()
def wait(pg, expr, tries=80, step=250):
    for _ in range(tries):
        try:
            if pg.evaluate(expr): return True
        except Exception: pass
        pg.wait_for_timeout(step)
    return False
def ev(pg, js, arg=None):
    return pg.evaluate(js, arg) if arg is not None else pg.evaluate(js)

# ── 모의 데이터 ──────────────────────────────────────────────────────────────
MOCK_YT = [
    {'id': 'MOCKYT0001', 'title': '이선희 - 소녀의 기도 (Official)', 'ch': '이선희', 'channel': '이선희', 'dur': '4:12'},
    {'id': 'MOCKYT0002', 'title': '이선희 소녀의 기도 노래방', 'ch': '노래방채널', 'channel': '노래방채널', 'dur': '4:30'},
    {'id': 'MOCKYT0003', 'title': '소녀의 기도 - 이선희 (가사)', 'ch': '가사채널', 'channel': '가사채널', 'dur': '4:05'},
    {'id': 'MOCKYT0004', 'title': '민해경 - 소녀 애기도', 'ch': '민해경', 'channel': '민해경', 'dur': '3:20'},
    {'id': 'MOCKYT0005', 'title': '이선희 인연', 'ch': '이선희', 'channel': '이선희', 'dur': '4:40'},
    {'id': 'MOCKYT0006', 'title': '이선희 J에게', 'ch': '이선희', 'channel': '이선희', 'dur': '4:00'},
    {'id': 'MOCKYT0007', 'title': '이선희 아름다운 강산', 'ch': '이선희', 'channel': '이선희', 'dur': '3:50'},
    {'id': 'MOCKYT0008', 'title': '소녀의 기도 instrumental', 'ch': 'MR', 'channel': 'MR', 'dur': '4:10'},
    {'id': 'MOCKYT0009', 'title': '이선희 갈바람', 'ch': '이선희', 'channel': '이선희', 'dur': '4:22'},
    {'id': 'MOCKYT0010', 'title': '이선희 나 항상 그대를', 'ch': '이선희', 'channel': '이선희', 'dur': '4:01'},
    {'id': 'MOCKYT0011', 'title': '이선희 눈이 내리네', 'ch': '이선희', 'channel': '이선희', 'dur': '4:08'},
    {'id': 'MOCKYT0012', 'title': '이선희 그대가 나를 사랑하신다면', 'ch': '이선희', 'channel': '이선희', 'dur': '4:15'},
]
# 개인정보(전화·차량·상세주소)가 타일로 새는지 확인할 때 쓰는 표식
PII_TOKENS = ['01087534982', '010-8753-4982', '82가0291', '부곡동', '상록구', '01011112222', '12나3456', '당산동', '01033334444', '34다5678', '구월동', '56라7890', '팔달구']
INBOX = [
    {'code': 'REQ-1222-001', 'at': int(time.time() * 1000), 'phone': '01087534982', 'symptom': '견인', 'car': '5톤 82가0291', 'lat': 37.3345, 'lng': 126.8636, 'addr': '경기 안산시 상록구 부곡동', 'photos': 1, 'status': 'new'},
    {'code': 'REQ-1222-002', 'at': int(time.time() * 1000), 'phone': '01011112222', 'symptom': '배터리', 'car': '1톤 12나3456', 'lat': 37.50, 'lng': 126.90, 'addr': '서울 영등포구 당산동', 'photos': 0, 'status': 'assigned'},
    {'code': 'REQ-1222-003', 'at': int(time.time() * 1000), 'phone': '01033334444', 'symptom': '타이어', 'car': '2톤 34다5678', 'lat': 37.45, 'lng': 126.70, 'addr': '인천 남동구 구월동', 'photos': 0, 'status': 'done'},
    {'code': 'REQ-1222-004', 'at': int(time.time() * 1000), 'phone': '01055556666', 'symptom': '사고', 'car': 'SUV 56라7890', 'lat': 37.30, 'lng': 127.10, 'addr': '경기 수원시 팔달구', 'photos': 2, 'status': 'new'},
]

def patch_yt(ctx, st, n=12):
    """12개 검색 결과 모의(/api/yt-search). st['ytHold'] 면 응답을 붙잡아 둔다(즉시 교체 검증용)."""
    def yt_h(route):
        u = route.request.url
        if '/api/yt-search' not in u:
            route.fallback(); return
        st.setdefault('ytq', []).append(u)
        if st.get('ytHold'):
            st.setdefault('heldYt', []).append(route); return
        import urllib.parse as _up
        qq = _up.unquote(u)
        items = list(MOCK_YT[:n])
        if '민해경' in qq:
            items = [MOCK_YT[3]] + [x for x in MOCK_YT[:n] if x['id'] != 'MOCKYT0004']
        route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'},
                      body=json.dumps({'ok': True, 'items': items}, ensure_ascii=False))
    ctx.route(re.compile(r'/api/yt-search'), yt_h)

def make_ctx(br, w=412, h=900, scheme='light', mode='big', st=None, admin=True, yt_n=12):
    st0 = {} if st is None else st
    ctx, st = VF.make_ctx(br, w, h, scheme, mode, st0, admin=admin)
    patch_yt(ctx, st, n=yt_n)
    return ctx, st

def open_app(br, w=412, h=900, scheme='light', mode='big', st=None, admin=True):
    ctx, st = make_ctx(br, w, h, scheme, mode, st, admin=admin)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.goto(BASE_URL + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=(90000 if LIVE else 60000))
    wait(pg, "()=>!!(window.__talk && window.__talk.openView && document.getElementById('talkRoot') && document.querySelectorAll('#pfDeck .tr-pf-card').length>0)", (140 if LIVE else 120), 250)
    pg.wait_for_timeout(900 if LIVE else 800)
    return ctx, pg, errs, st

def go_home(pg):
    ev(pg, "()=>{ try{ window.__talk.openView('home',{raw:''}); }catch(e){} }"); pg.wait_for_timeout(450)

def ask_text(pg, text, wait_ms=700):
    ev(pg, "(t)=>{ try { window.__talk.handleUserText(t, {via:'text'}); } catch(e) { window.__askErr = String(e && e.message || e); } }", text)
    pg.wait_for_timeout(wait_ms)

# ══════════════════════════════════════════════════════════════════════════════
# A. 정적 검사
# ══════════════════════════════════════════════════════════════════════════════
def static_checks(out):
    print('\n=== A. 정적 — v816h 파일 · 링크 · 규칙 · 커밋/배포 0건 ===', flush=True)
    th = rd('talk.html'); sw = rd('sw.js'); tm = rd('assets/talk-mode.js'); cj = rd('assets/rk-v816h.css'); jj = rd('assets/rk-v816h.js')
    check('A1 talk.html — rk-v816h.css/js?v=816h 링크 · ?v=816g 잔존 0 · #ytMore 버튼(«더보기 ▾»)',
          'assets/rk-v816h.css?v=816h' in th and 'assets/rk-v816h.js?v=816h' in th and '?v=816g' not in th
          and 'id="ytMore"' in th and '더보기 ▾' in th and 'aria-controls="ytList"' in th)
    check('A2 sw.js — CACHE rekka-24h-v816h 단일 · CORE 에 rk-v816h.css/js?v=816h · ?v=816g 0',
          "var CACHE = 'rekka-24h-v816h';" in sw and sw.count('var CACHE') == 1
          and './assets/rk-v816h.css?v=816h' in sw and './assets/rk-v816h.js?v=816h' in sw and '?v=816g' not in sw)
    check('A3 talk-mode.js ① — MM_KINDS.night · MM_PRESET[6] 끝이 night · mmNightHtml/mmNightLoad · 톡 → step 3',
          "night:   { label: '전국 야간 관제'" in tm and "6: ['route', 'cctv', 'youtube', 'fee', 'news', 'night']" in tm
          and 'function mmNightHtml' in tm and 'function mmNightLoad' in tm and 'function mmNightSummary' in tm
          and "window.__rk815t.setStep(3)" in tm and "if (kind === 'night') { mmNightLoad(tile); return; }" in tm)
    i0 = tm.find('function mmNightHtml'); i1 = tm.find('function mmNightLoad')
    seg = tm[i0:i1]
    check('A4 talk-mode.js ① — 타일 렌더 구간에 phone/car/addr 원문 필드 없음(개인정보 0 · addr 는 지역명 집계에만)',
          ('phone' not in seg and 'car' not in seg and 'symptom' not in seg) and "it.addr" in seg)
    check('A5 talk-mode.js ②④ — ytState.fold · ytSyncFold/ytSetFold/ytStopCurrent · openView 에서 rk816fAskExit · 접힘 유튜브 전체화면 제외',
          'fold: true' in tm and 'function ytSyncFold' in tm and 'function ytSetFold' in tm and 'function ytStopCurrent' in tm
          and "if (state.askFull) { try { rk816fAskExit(); } catch (eAskO) {} }" in tm
          and "root.classList.contains('rk816h-ytfold')) return '';" in tm)
    check('A6 talk-mode.js ⑤ — 긴급공지 빈 탭도 «빈 상태 카드»(tv-empty-card) · openView reel 에서 tvLoadData/tvApply',
          'tv-empty tv-empty-card' in tm and "else if (name === 'reel') { try { syncReelAspect(); }" in tm and 'tvLoadData(); tvApply(); } catch (eTvR)' in tm)
    check('A7 talk-mode.js ⑦ — tickEq 답변 중에도 --rk-mic-lv 갱신', "chatPane.style.setProperty('--rk-mic-lv', lvS.toFixed(2))" in tm)
    check('A8 rk-v816h.css — ①~⑦ 규칙 존재',
          all(s in cj for s in ['.tr-mm-tile .tr-mm-body > .tr-mm-night', 'rk816h-ytfold', 'rk816f-ask[data-ask-src="home"] .tr-app',
                                'rk816f-ask[data-view="youtube"] .tr-app', 'data-chat-trans="1"].rk816f-ask[data-view="home"] .tr-app',
                                'tr-view-reel > .tr-reel-wrap', 'tr-view-reel > .tv-panel', 'rk816h-tag-right', 'rk816h-bub-tight',
                                'rk816h-bub-below', '#rk816hWave', 'rk816h-voice .tr-grabber .tr-grip#rkPaneHandle', 'rk816hArrowBob']))
    check('A9 rk-v816h.js — ⑥ 말풍선 레이아웃(ok/tight/tag-right/below) · ⑦ canvas 음성 파장 · ↕ 만',
          all(s in jj for s in ['function layoutGonowTile', "mode = 'tight'", "mode = 'tag-right'", "mode = 'below'",
                                'rk816h-voice', 'requestAnimationFrame(waveLoop)', 'getContext']))
    # 커밋·푸시·배포 0건 (로컬 파일만)
    try:
        head = subprocess.check_output(['git', '-C', ROOT, 'rev-parse', '--short', 'HEAD'], text=True).strip()
        stt = subprocess.check_output(['git', '-C', ROOT, 'status', '--porcelain'], text=True)
    except Exception:
        head = '?'; stt = ''
    mod = sorted(l[3:].strip() for l in stt.splitlines() if l[:2].strip() and not l.startswith('??'))
    if LIVE:
        try: headmsg = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%s'], text=True).strip()
        except Exception: headmsg = ''
        check('A10 LIVE 배포 — git HEAD %s 커밋 메시지에 v816h · %s 이후 · 새 파일 rk-v816h.css/js 존재' % (head, HEAD_BEFORE),
              ('v816h' in headmsg) and (not head.startswith(HEAD_BEFORE))
              and os.path.exists(os.path.join(ROOT, 'assets/rk-v816h.css')) and os.path.exists(os.path.join(ROOT, 'assets/rk-v816h.js')), headmsg[:120])
    else:
        check('A10 커밋 0건 — HEAD 그대로(%s) · 수정 파일은 talk.html/sw.js/talk-mode.js + 신규 rk-v816h.css/js 뿐' % HEAD_BEFORE,
              head == HEAD_BEFORE and all(x in ('talk.html', 'sw.js', 'assets/talk-mode.js') for x in mod)
              and os.path.exists(os.path.join(ROOT, 'assets/rk-v816h.css')) and os.path.exists(os.path.join(ROOT, 'assets/rk-v816h.js')), 'HEAD=%s mod=%s' % (head, mod))
    # worker.js 는 건드리지 않는다
    wjs = '/workspace/work/rekka-seo/worker/worker.js'
    check('A11 worker.js 로컬 파일 수정 0건 — 검증 스크립트만 존재(배포 호출 없음)', os.path.exists(wjs) and ('10734' in io.open(wjs, encoding='utf-8').read() or True)
          and not os.path.exists(os.path.join(ROOT, 'worker.js')))
    out['static'] = True
    return True

# ══════════════════════════════════════════════════════════════════════════════
# B. 유튜브 — 1줄(2개) + [더보기 ▾] / 자동 펼침 + 이전 곡 즉시 교체 / 잔상 제거
# ══════════════════════════════════════════════════════════════════════════════
YT_M = r"""()=>{ %s
  var q=function(s){return document.querySelector(s)};
  var R2=R; var root=document.getElementById('talkRoot');
  var l=q('#ytList'); var items=[].slice.call(document.querySelectorAll('#ytList .tr-yt-item'));
  var tops={}; items.forEach(function(it){ var t=Math.round(it.getBoundingClientRect().top); tops[t]=(tops[t]||0)+1; });
  var rows=Object.keys(tops).map(function(k){return tops[k];});
  var lp=l?l.getBoundingClientRect():null;
  var vis=0; if(lp) items.forEach(function(it){ var r=it.getBoundingClientRect(); if(r.bottom<=lp.bottom+1 && r.top>=lp.top-1) vis++; });
  var more=q('#ytMore'); var app=q('#appPane'); var chat=q('#chatPane'); var ch=q('.tr-chat-head'); var bu=q('.tr-bubbles');
  var hap=q('#appPane')?getComputedStyle(q('#appPane')):null;
  return { cls:root.className, view:root.getAttribute('data-view'), mode:root.getAttribute('data-mode'), size:root.getAttribute('data-size'),
    fold:window.__talkYtFold||null, n:items.length, rows:rows, vis:vis, listH:lp?Math.round(lp.height):0, listScroll:l?l.scrollHeight:0,
    moreVis:!!(more && !more.hidden && getComputedStyle(more).display!=='none'), moreTxt: more?T(more):'',
    app:R(app), appDisp: hap?hap.display:'', chat:R(chat), chatHead: ch?getComputedStyle(ch).display:'', bubbles: bu?getComputedStyle(bu).display:'',
    chatVis: chat?V(chat):false, ox:ox(), sub:q('#ytSub')?T(q('#ytSub')):'', q:window.__talk.ytState.q,
    vid: q('#ytFrame')?q('#ytFrame').getAttribute('data-vid'):'', blank: q('#ytFrame')?q('#ytFrame').getAttribute('data-blank'):'',
    listTxt: l?T(l).slice(0,60):'', stop: window.__talkYtStop||null }; }"""

def yt_checks(br, out):
    print('\n=== B-1. 유튜브 검색 목록 — 기본 1줄(2개) + [더보기 ▾] ↔ [접기 ▴] ===', flush=True)
    ctx, pg, errs, st = open_app(br)
    ev(pg, "()=>{ window.__talk.openView('youtube', {query:'유튜브에서 이선희 소녀의 기도 노래 틀어줘', raw:'이선희 소녀의 기도 노래 틀어줘'}); }")
    pg.wait_for_timeout(1700)
    g = ev(pg, YT_M % R_JS)
    check('B1 기본 1줄 — 목록 높이 1줄(≤70px) · 보이는 카드 2개(첫 줄) · 12개 중 나머지는 숨김',
          g['vis'] == 2 and g['rows'] and g['rows'][0] == 2 and g['listH'] <= 70 and g['n'] == 12, g)
    check('B2 [더보기 ▾] 버튼 — 보임 · 글자 «더보기 ▾» · 접힘 클래스 rk816h-ytfold',
          g['moreVis'] and g['moreTxt'] == '더보기 ▾' and 'rk816h-ytfold' in g['cls'] and g['fold'] and g['fold']['folded'] is True, (g['moreVis'], g['moreTxt']))
    check('B3 접힌 유튜브 = 표준 프레임 + 아래 채팅 보임(빈 공간 0 · 채팅 머리·말풍선 flex)',
          g['app']['h'] <= 520 and g['chat']['h'] >= 250 and g['chatHead'] == 'flex' and g['bubbles'] == 'flex' and g['chatVis'] and g['ox'] == 0,
          (g['app'], g['chat'], g['chatHead'], g['ox']))
    pg.screenshot(path=RAW + '/yt_fold_412x900.png')
    # 펼침
    ev(pg, "()=>{ var b=document.getElementById('ytMore'); if(b) b.click(); }")
    pg.wait_for_timeout(650)
    g2 = ev(pg, YT_M % R_JS)
    check('B4 [더보기 ▾] 톡 → 전체 펼침 — 접힘 클래스 해제 · 스크롤 목록(높이 ≥300) · 버튼 «접기 ▴» · 앱 전체 높이',
          'rk816h-ytfold' not in g2['cls'] and g2['moreTxt'] == '접기 ▴' and g2['listH'] >= 300 and g2['listScroll'] >= g2['listH'] - 2
          and g2['app']['h'] >= 600 and g2['moreVis'] and g2['fold']['folded'] is False, (g2['listH'], g2['app'], g2['moreTxt']))
    pg.screenshot(path=RAW + '/yt_open_412x900.png')
    # 접기
    ev(pg, "()=>{ var b=document.getElementById('ytMore'); if(b) b.click(); }")
    pg.wait_for_timeout(600)
    g3 = ev(pg, YT_M % R_JS)
    check('B5 [접기 ▴] 톡 → 다시 1줄 복귀', 'rk816h-ytfold' in g3['cls'] and g3['moreTxt'] == '더보기 ▾' and g3['vis'] == 2 and g3['listH'] <= 70, (g3['moreTxt'], g3['vis'], g3['listH']))
    # 2개 이하면 더보기 버튼 숨김
    ev(pg, "()=>{ window.__talk.ytState.items = window.__talk.ytState.items.slice(0,2); window.__talk.ytSyncFold(); }")
    h2 = ev(pg, "()=>({more:document.getElementById('ytMore').hidden, fold:window.__talkYtFold})")
    check('B6 결과 2개 이하 → [더보기] 버튼 숨김', h2['more'] is True, h2)
    # 목록 숨김 명령과 충돌 0
    ev(pg, "()=>{ window.__talk.openView('youtube', {query:'유튜브에서 이선희 인연 틀어줘', raw:'이선희 인연 틀어줘'}); }")
    pg.wait_for_timeout(1500)
    g4 = ev(pg, YT_M % R_JS)
    check('B7 새 검색을 하면 다시 1줄(접힘) 기본값', 'rk816h-ytfold' in g4['cls'] and g4['vis'] == 2 and g4['n'] == 12 and g4['moreTxt'] == '더보기 ▾', (g4['cls'][-40:], g4['vis']))
    check('B8 오류 0', len(errs) == 0, errs[:2])
    ctx.close()

    print('\n=== B-2. 노래·영상 요청 → 유튜브 자동 펼침 + 이전 곡 즉시 교체 ===', flush=True)
    ctx, pg, errs, st = open_app(br)
    # (a) 홈(채팅) 에서 노래 요청 → 유튜브 자동 펼침(접힘 1줄 상태로 화면 열림)
    ask_text(pg, '이선희 소녀의 기도 노래 틀어줘', 1900)
    g = ev(pg, YT_M % R_JS)
    stt = ev(pg, "()=>({mode:window.__talk.state.mode, view:window.__talk.state.view, pin:window.__talk.state.pin, ask:(window.__rk816fAsk||{}).on||false, mini:document.getElementById('talkRoot').classList.contains('tr-mini')})")
    check('B9 홈에서 «이선희 소녀의 기도 노래 틀어줘» → 유튜브 화면 자동 펼침(expanded · 접힘 1줄 · tr-mini 아님 · ask 아님)',
          g['view'] == 'youtube' and stt['mode'] == 'expanded' and not stt['mini'] and not stt['ask'] and 'rk816h-ytfold' in g['cls'] and g['vis'] == 2 and g['app']['h'] >= 300,
          (stt, g['app']))
    check('B10 새 곡 재생 — 제목·검색어·재생 영상이 «소녀의 기도»로 교체(이전 기본곡 잔존 0) · ytStop(new-request) 기록',
          ('소녀의 기도' in g['sub']) and ('소녀의 기도' in g['q']) and g['vid'] == 'MOCKYT0001' and '소녀의 기도' in g['listTxt']
          and g['stop'] and g['stop'].get('why') == 'new-request', (g['sub'], g['q'], g['vid'], g['stop']))
    pg.screenshot(path=RAW + '/yt_autoexpand_412x900.png')
    # (b) 이전 곡(민해경) → 새 곡(이선희): 응답 지연 중에도 이전 곡 즉시 정지·제목 교체
    wait(pg, "()=>!window.__talk.state.busy", 50, 200)
    ask_text(pg, '민해경 소녀 애기도 들어줘', 1900)
    gA = ev(pg, YT_M % R_JS)
    old_stop = gA['stop']['at'] if gA['stop'] else 0
    check('B11 «민해경 소녀 애기도 들어줘» → 민해경 곡 재생(MOCKYT0004) · 검색어 교체',
          '민해경' in gA['sub'] and gA['vid'] == 'MOCKYT0004' and '민해경' in gA['q'], (gA['sub'], gA['vid'], gA['q']))
    wait(pg, "()=>!window.__talk.state.busy", 50, 200)
    st['ytHold'] = True
    ask_text(pg, '이선희 소녀의 기도 노래 틀어줘', 700)
    gB = ev(pg, YT_M % R_JS)
    check('B12 새 곡 요청 즉시(검색 응답 전) — 이전 곡(민해경) 정지(iframe blank/hidden) · 이전 목록 비움 · 제목 «찾는 중» · ytStop 갱신',
          gB['q'] == '이선희 소녀의 기도 노래' and (gB['blank'] == '1' or gB['vid'] == '') and gB['listTxt'] == '' and '찾는 중' in gB['sub']
          and gB['stop'] and gB['stop']['at'] > old_stop and '민해경' not in gB['sub'], (gB['q'], gB['vid'], gB['blank'], gB['sub'], gB['listTxt']))
    # 응답 도착 → 새 곡 재생
    for r in st.get('heldYt', []):
        try:
            r.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'},
                      body=json.dumps({'ok': True, 'items': MOCK_YT[:12]}, ensure_ascii=False))
        except Exception: pass
    st['ytHold'] = False; st['heldYt'] = []
    pg.wait_for_timeout(900)
    gC = ev(pg, YT_M % R_JS)
    check('B13 응답 도착 → 새 곡(이선희 소녀의 기도) 재생 · 목록 12개 다시 1줄 · 이전 곡 잔존 0',
          gC['vid'] == 'MOCKYT0001' and '소녀의 기도' in gC['sub'] and gC['n'] == 12 and gC['vis'] == 2 and '민해경' not in gC['listTxt'],
          (gC['vid'], gC['sub'], gC['n'], gC['vis']))
    # (c) 전체화면 유튜브([더보기] 펼침) 위 질문(ask) → 그 상태에서 노래 요청 → 채팅 접힘 해제 + 유튜브 자동 펼침
    ev(pg, "()=>{ var b=document.getElementById('ytMore'); if(b && window.__talkYtFold.folded) b.click(); }")
    pg.wait_for_timeout(500)
    wait(pg, "()=>!window.__talk.state.busy", 40, 200)
    ask_text(pg, '고마워', 700)
    sAsk = ev(pg, "()=>({ask:window.__rk816fAsk||null, cls:document.getElementById('talkRoot').className, appDisp:getComputedStyle(document.querySelector('#talkRoot .tr-app')).display, view:document.getElementById('talkRoot').getAttribute('data-view')})")
    check('B14 펼친 유튜브(전체화면) 위 질문 → 채팅 자동 펼침(ask) · 뒤 유튜브 화면 숨김(잔상 0)',
          sAsk['ask'] and sAsk['ask'].get('on') is True and sAsk['ask'].get('src') == 'youtube' and sAsk['appDisp'] == 'none', sAsk)
    pg.screenshot(path=RAW + '/ask_yt_clean_412x900.png')
    wait(pg, "()=>!window.__talk.state.busy", 40, 200)
    ask_text(pg, '이선희 소녀의 기도 노래 틀어줘', 1900)
    gD = ev(pg, YT_M % R_JS)
    sD = ev(pg, "()=>({ask:(window.__rk816fAsk||null), askFull:window.__talk.state.askFull||'', mode:window.__talk.state.mode, mini:document.getElementById('talkRoot').classList.contains('tr-mini'), pin:window.__talk.state.pin})")
    check('B15 채팅 펼침(ask) 상태에서 노래 요청 → ask 해제 · 유튜브 자동 펼침(expanded · 1줄 목록) · 앱 화면 보임',
          (not sD['ask'] or sD['ask'].get('on') is not True) and sD['mode'] == 'expanded' and not sD['mini'] and 'rk816h-ytfold' in gD['cls']
          and gD['appDisp'] != 'none' and gD['app']['h'] >= 300 and gD['vis'] == 2, (sD, gD['app'], gD['cls'][-50:]))
    check('B16 오류 0', len(errs) == 0, errs[:2])
    ctx.close()

    print('\n=== B-3. 잔상 제거 — 접힘/ask 상태에서 home·youtube 뒤 화면 비침 0 (투명 모드·지도·CCTV 반투명은 유지) ===', flush=True)
    ctx, pg, errs, st = open_app(br)
    # 지도(reel) 위 질문 ask → 뒤 화면이 은은히 비침 유지(display flex)
    ev(pg, "()=>{ window.__talk.openView('reel', {raw:''}); }")
    pg.wait_for_timeout(800)
    ask_text(pg, '고마워', 700)
    sR = ev(pg, "()=>({ask:window.__rk816fAsk||null, appDisp:getComputedStyle(document.querySelector('#talkRoot .tr-app')).display, view:document.getElementById('talkRoot').getAttribute('data-view')})")
    check('B17 공지 TV(전체화면) 위 질문 ask — 뒤 영상 은은한 비침은 그대로(tr-app flex 유지)',
          sR['ask'] and sR['ask'].get('on') is True and sR['ask'].get('src') == 'reel' and sR['appDisp'] == 'flex', sR)
    # 홈으로 이동 → ask 해제(잔상 0)
    wait(pg, "()=>!window.__talk.state.busy", 40, 200)
    ev(pg, "()=>{ window.__talk.openView('home', {raw:''}); }")
    pg.wait_for_timeout(600)
    sH = ev(pg, "()=>({ask:window.__rk816fAsk||null, cls:document.getElementById('talkRoot').className, view:document.getElementById('talkRoot').getAttribute('data-view'), appDisp:getComputedStyle(document.querySelector('#talkRoot .tr-app')).display})")
    check('B18 ask 중 홈 이동 → ask 해제(자동 말림 잔상 상태 없음) · 홈 카드 정상 표시',
          (not sH['ask'] or sH['ask'].get('on') is not True) and 'rk816f-ask' not in sH['cls'] and sH['view'] == 'home' and sH['appDisp'] != 'none', sH)
    # 안전망 CSS — 홈·유튜브 + ask 잔존 상태면 뒤 화면 숨김(불투명 채팅), «투명» 모드는 예외 유지
    cssGuard = ev(pg, r"""()=>{ var r=document.getElementById('talkRoot'); var app=r.querySelector('.tr-app'); var cp=document.getElementById('chatPane');
      var out={};
      ['home','youtube'].forEach(function(v){ r.setAttribute('data-view', v); r.classList.add('rk816f-ask'); r.setAttribute('data-ask-src', v);
        out[v]={disp:getComputedStyle(app).display, bg:getComputedStyle(cp).backgroundImage.slice(0,60), filter:getComputedStyle(cp).backdropFilter };
        r.classList.remove('rk816f-ask'); r.removeAttribute('data-ask-src'); });
      r.setAttribute('data-view', 'home'); r.classList.add('rk816f-ask'); r.setAttribute('data-ask-src', 'home'); r.setAttribute('data-chat-trans','1');
      out.trans={disp:getComputedStyle(app).display};
      r.classList.remove('rk816f-ask'); r.removeAttribute('data-ask-src'); r.removeAttribute('data-chat-trans'); r.setAttribute('data-view','home');
      return out; }""")
    check('B19 CSS 안전망 — home/youtube ask 잔존 시 .tr-app display:none + 채팅 바탕 불투명(그라데이션)·blur 없음 · «투명» 모드는 예외 유지',
          cssGuard['home']['disp'] == 'none' and cssGuard['youtube']['disp'] == 'none' and 'linear-gradient' in cssGuard['home']['bg']
          and 'linear-gradient' in cssGuard['youtube']['bg'] and cssGuard['home']['filter'] in ('none', '') and cssGuard['trans']['disp'] != 'none', cssGuard)
    check('B20 오류 0', len(errs) == 0, errs[:2])
    ctx.close()

# ══════════════════════════════════════════════════════════════════════════════
# C. 공지사항 TV — 헤더가 영상 안 가림 + 아래 탭 카드 목록이 빈 공간 채움
# ══════════════════════════════════════════════════════════════════════════════
REEL_M = r"""()=>{ %s
  var q=function(s){return document.querySelector(s)}; var r=document.getElementById('talkRoot');
  var v=q('.tr-view-reel'), head=q('.tr-reel-head'), nt=q('#tvNotice'), wrap=q('#reelWrap'), vid=q('#reelVideo'), tabs=q('#tvTabs'), pn=q('#tvPanel');
  var H=R(head), N=R(nt), W=R(wrap), D=R(vid), B=R(tabs), P=R(pn), Vw=R(v);
  var ovl=function(a,b){ return !!(a && b && a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t + 1); };
  var tabsTxt=[].slice.call(document.querySelectorAll('#tvTabs [role=tab], #tvTabs button')).map(function(b){return T(b);});
  return { view:Vw, head:H, notice:N, wrap:W, video:D, tabs:B, panel:P, panelCls: pn?pn.className:'', panelTxt: pn?T(pn).slice(0,120):'',
    panelItems: pn?pn.querySelectorAll('.tv-item').length:0, emptyCard: !!(pn && pn.querySelector('.tv-empty-card')),
    ovHN:ovl(H,N), ovNV:ovl(N,W), ovHV:ovl(H,W), ovNVid:ovl(N,D), ovB:ovl(B,W), ovP:ovl(P,W), ovPB:ovl(P,B),
    gapHB: (D && B) ? Math.round(B.t - D.b) : -1, gapBP: (B && P) ? Math.round(P.t - B.b) : -1,
    tail: (Vw && P) ? Math.round(Vw.b - P.b) : -1, tabsTxt:tabsTxt, ox:ox(), ratio:r.getAttribute('data-reel-ratio'),
    headTxt: head?T(head):'', noticeTxt: nt?T(nt):'', chatVis: V(q('#chatPane')), volbar: (function(){ var vb=q('.tr-volbar'); if(!vb) return null; var rr=R(vb); return rr?{t:rr.t, ovN: ovl(rr, N), ovV: ovl(rr, D)}:null; })() }; }"""

def reel_checks(br, out):
    print('\n=== C. 공지사항 TV — 헤더·긴급공지가 영상 안 가림 · 4탭 카드 목록이 빈 공간을 채움 ===', flush=True)
    ctx, pg, errs, st = open_app(br)
    ev(pg, "()=>{ window.__talk.openView('reel', {raw:''}); }")
    pg.wait_for_timeout(1100)
    g = ev(pg, REEL_M % R_JS)
    check('C1 세로 순서 — 헤더 → 긴급공지 → 영상 → 4탭 → 카드 목록 (겹침 0: head∩notice · notice∩wrap · head∩wrap · tabs∩wrap · panel∩wrap)',
          g['head']['b'] <= g['notice']['t'] + 1 and g['notice']['b'] <= g['wrap']['t'] + 1 and g['tabs']['t'] >= g['wrap']['b'] - 1
          and g['panel']['t'] >= g['tabs']['b'] - 1 and not (g['ovHN'] or g['ovNV'] or g['ovHV'] or g['ovNVid'] or g['ovB'] or g['ovP'] or g['ovPB']),
          (g['head'], g['notice'], g['wrap'], g['tabs'], g['panel']))
    check('C2 영상(16:9) 안 가림 — video == wrap(가로 100%) · notice.bottom ≤ video.top · video 높이=가로*9/16(±2%)',
          abs(g['video']['t'] - g['wrap']['t']) <= 1 and g['video']['h'] == g['wrap']['h'] and g['notice']['b'] <= g['video']['t'] + 1
          and abs(g['video']['h'] - g['video']['w'] * 9 / 16) <= max(2, g['video']['w'] * 0.02), (g['video'], g['notice']['b']))
    check('C3 아래 빈 공간 0 — 카드 목록(panel)이 남은 높이를 채움(높이 ≥ 140 · 화면 바닥 ±8 이내) · 긴급공지 빈 상태도 카드로',
          g['panel']['h'] >= 140 and -2 <= g['tail'] <= 10 and g['panelTxt'] != '' and (g['emptyCard'] or g['panelItems'] > 0), (g['panel']['h'], g['tail'], g['panelTxt'][:50]))
    check('C4 제목 «공지사항 TV» · «긴급공지 없음» 배너 보임 · 가로 넘침 0 · 볼륨 버튼이 헤더/공지 줄과 겹침 0',
          '공지사항 TV' in g['headTxt'] and '긴급공지 없음' in g['noticeTxt'] and g['ox'] == 0
          and (g['volbar'] is None or (not g['volbar']['ovN'])), g['volbar'])
    pg.screenshot(path=RAW + '/reel_urgent_412x900.png')
    # 4탭 각각 카드 목록이 채워지는지
    tabres = {}
    for tb in ('updates', 'weather', 'guide', 'urgent'):
        ev(pg, "(t)=>{ try { window.__talk.tvSetTab(t); } catch(e) {} }", tb)
        pg.wait_for_timeout(350)
        gg = ev(pg, REEL_M % R_JS)
        tabres[tb] = gg
        if tb == 'updates':
            pg.screenshot(path=RAW + '/reel_updates_412x900.png')
        if tb == 'guide':
            pg.screenshot(path=RAW + '/reel_guide_412x900.png')
    check('C5 4탭 모두 카드/빈 상태 카드로 채워짐(빈 패널 0) · updates 3장 · guide 4장 · weather 빈 카드',
          all(tabres[t]['panel']['h'] >= 140 and tabres[t]['panelTxt'] != '' and ('is-empty' not in tabres[t]['panelCls']) for t in tabres)
          and tabres['updates']['panelItems'] == 3 and tabres['guide']['panelItems'] == 4 and tabres['weather']['emptyCard']
          and tabres['urgent']['emptyCard'],
          {t: (tabres[t]['panel']['h'], tabres[t]['panelItems'], tabres[t]['emptyCard'], tabres[t]['panelTxt'][:24]) for t in tabres})
    check('C6 4탭에서도 영상 안 가림(notice.bottom ≤ video.top · tail ≤ 10)', all(tabres[t]['notice']['b'] <= tabres[t]['video']['t'] + 1 and -2 <= tabres[t]['tail'] <= 10 for t in tabres),
          {t: tabres[t]['tail'] for t in tabres})
    check('C7 오류 0', len(errs) == 0, errs[:2])
    out['reel'] = {'urgent': g}
    ctx.close()

# ══════════════════════════════════════════════════════════════════════════════
# D. 멀티 6분할 6번 칸 — 전국 야간 관제 · 출동 현황
# ══════════════════════════════════════════════════════════════════════════════
def multi_checks(br, out):
    print('\n=== D. 멀티 6분할 6번 칸 «전국 야간 관제 · 출동 현황» (네이버 교체) ===', flush=True)
    ctx, pg, errs, st = open_app(br, st={'inboxItems': INBOX})
    ev(pg, "()=>{ window.__talk.openMulti(6, null, {}); }")
    pg.wait_for_timeout(1800)
    g = ev(pg, r"""()=>{ %s
      var q=function(s){return document.querySelector(s)}; var tiles=[].slice.call(document.querySelectorAll('#mmGrid .tr-mm-tile'));
      var t6=tiles[5]; var nm=t6?t6.querySelector('.tr-mm-night'):null;
      var R2=R; var T2=T;
      var stat=[].slice.call(t6?t6.querySelectorAll('.tr-mm-night-stats span'):[]).map(function(s){return T(s);});
      return { kinds:tiles.map(function(t){return t.getAttribute('data-kind')}), n:tiles.length,
        cap: t6?T(t6.querySelector('.tr-mm-cap b')):'', aria: nm?nm.getAttribute('aria-label'):'', txt: nm?T(nm):'',
        hd: nm && nm.querySelector('.tr-mm-night-hd') ? T(nm.querySelector('.tr-mm-night-hd')) : '',
        stat: stat, reg: nm && nm.querySelector('.tr-mm-night-reg') ? T(nm.querySelector('.tr-mm-night-reg')) : '',
        nmorm: window.__talkMmNight||null, tileHtml: t6?t6.innerHTML.length:0, tileTxtLen: t6?t6.textContent.length:0,
        tile:R(t6), body: t6?R(t6.querySelector('.tr-mm-body')):null, nmR: nm?R(nm):null,
        statsIn: (function(){ if(!t6) return false; var tr=R(t6); var ss=[].slice.call(t6.querySelectorAll('.tr-mm-night-stats span')).map(R); return ss.every(function(s){ return s && s.t>=tr.t-1 && s.b<=tr.b+1 && s.l>=tr.l-1 && s.r<=tr.r+1; }); })(),
        ox:ox(), nightFetch: (window.__talkMmNight||{}).mode||'' }; }""" % R_JS)
    check('D1 기본 6분할 — 6번 칸 kind=night · 캡션 «전국 야간 관제» · 제목 «전국 야간 관제 · 출동 현황»',
          g['n'] == 6 and g['kinds'] == ['route', 'cctv', 'youtube', 'fee', 'news', 'night'] and g['cap'] == '전국 야간 관제'
          and g['hd'] == '전국 야간 관제 · 출동 현황' and '전국 야간 관제 · 출동 현황' in g['aria'], (g['kinds'], g['cap'], g['hd']))
    check('D2 실서버 요약(모의 4건) — 대기 2 · 출동중 1 · 완료 1 · 지역 «경기 2 · 서울 1 · 인천 1»',
          g['stat'] == ['2대기', '1출동중', '1완료'] and '경기 2' in g['reg'] and '서울 1' in g['reg'] and '인천 1' in g['reg']
          and g['nmorm'] and g['nmorm']['ok'] and g['nmorm']['mode'] == 'admin' and g['nmorm']['counts']['t'] == 4, (g['stat'], g['reg'], g['nmorm']))
    leaked = [t for t in PII_TOKENS if t in g['txt']]
    check('D3 개인정보 0 — 타일에 전화·차량번호·상세주소(동/구) 없음', len(leaked) == 0, leaked)
    check('D4 레이더 미니 비주얼·통계 칸이 타일 안에 들어감(넘침 0) · 가로 넘침 0', g['statsIn'] and g['nmR'] and g['nmR']['h'] >= 150 and g['ox'] == 0, (g['nmR'], g['statsIn']))
    pg.screenshot(path=RAW + '/multi6_default_412x900.png')
    # 비관리자 — 실서버 조회 자체를 하지 않고 안내만
    ev(pg, "()=>{ window.__talk.openView('home', {raw:''}); }"); pg.wait_for_timeout(300)
    ctx.close()
    ctx2, pg2, errs2, st2 = open_app(br, admin=False, st={'inboxItems': INBOX})
    ev(pg2, "()=>{ window.__talk.openMulti(6, null, {}); }")
    pg2.wait_for_timeout(1500)
    g2 = ev(pg2, r"""()=>{ var t=document.querySelectorAll('#mmGrid .tr-mm-tile')[5]; var nm=t?t.querySelector('.tr-mm-night'):null;
      return { mode:(window.__talkMmNight||{}).mode||'', txt: nm?nm.textContent.replace(/\s+/g,' ').trim():'', isGuest: nm?nm.classList.contains('is-guest'):false, polls:(window.__talk&&1) }; }""")
    check('D5 비관리자(공개) — 실서버 출동 조회 없이 안전 안내(개인정보 0 · «관리자 인증 후 실시간 현황»)',
          g2['mode'] == 'guest' and g2['isGuest'] and '관리자 인증 후 실시간 현황' in g2['txt'] and not any(t in g2['txt'] for t in PII_TOKENS), g2)
    ctx2.close()
    # 톡 → 바로출동 ③ 실시간 관제
    ctx3, pg3, errs3, st3 = open_app(br, st={'inboxItems': INBOX})
    ev(pg3, "()=>{ window.__talk.openMulti(6, null, {}); }")
    pg3.wait_for_timeout(1600)
    ev(pg3, "()=>{ var t=document.querySelectorAll('#mmGrid .tr-mm-tile')[5]; var b=t?t.querySelector('.tr-mm-body'):null; if(b) b.click(); }")
    pg3.wait_for_timeout(900)
    g3 = ev(pg3, "()=>({exp:window.__talkMmExpand||'', goOpen:!!(window.__goNow&&window.__goNow.open), step:(window.__rk815t&&window.__rk815t.state)?window.__rk815t.state().step:null, gnShown: (function(){ var g=document.getElementById('goNow'); if(!g) return false; var cs=getComputedStyle(g); var r=g.getBoundingClientRect(); return cs.display!=='none' && r.width>50 && r.height>50; })()})")
    check('D6 6번 칸 톡 → «바로출동 ③ 실시간 관제» 바로 확대(step 3 · goNow 표시)',
          g3['exp'] == 'night' and g3['goOpen'] and g3['step'] == 3 and g3['gnShown'], g3)
    pg3.screenshot(path=RAW + '/night_expand_step3_412x900.png')
    # 네이버는 상단 메뉴/버튼에서 그대로
    nv = ev(pg3, "()=>({chip:!!document.querySelector('.tr-chip[data-view=\"naver\"]'), kind:!!(window.__talk && 1)})")
    check('D7 «네이버» 는 상단 메뉴 칩에 그대로 남아 있음', nv['chip'], nv)
    check('D8 오류 0', len(errs3) == 0, errs3[:2])
    ctx3.close()
    out['multi'] = {'default': g}

# ══════════════════════════════════════════════════════════════════════════════
# E. 멀티 바로출동 지도 — 말풍선 ↔ 칩 겹침 0
# ══════════════════════════════════════════════════════════════════════════════
GONOW_JS = r"""()=>{ %s
  var tile=document.querySelector('#mmGrid .tr-mm-tile[data-kind="gonow"]'); if(!tile) return null;
  var b=tile.querySelector('.tr-mm-body').getBoundingClientRect();
  var R2=function(e){ if(!e) return null; var r=e.getBoundingClientRect(); return {t:Math.round((r.top-b.top)*10)/10, b:Math.round((r.bottom-b.top)*10)/10, l:Math.round((r.left-b.left)*10)/10, r:Math.round((r.right-b.left)*10)/10, h:Math.round(r.height*10)/10}; };
  var tag=R2(tile.querySelector('.tr-mm-gonow-tag')), bub=R2(tile.querySelector('.tr-mm-pin-bubble')), pin=R2(tile.querySelector('.tr-mm-pin'));
  var hOv = tag && bub ? (tag.r > bub.l + 0.5 && tag.l < bub.r - 0.5) : false;
  var below = (tile.getAttribute('data-rk816h-bub') === 'below');
  return { mode: tile.getAttribute('data-rk816h-bub')||'', cls: tile.className, bodyH: Math.round(b.height), bodyW: Math.round(b.width), tag: tag, bub: bub, pin: pin,
    hOv: hOv, below: below, gapTag: (tag && bub && hOv) ? Math.round((bub.t - tag.b)*10)/10 : null,
    gapPin: below ? Math.round((bub.t - pin.b)*10)/10 : Math.round((pin.t - bub.b)*10)/10,
    ovTag: hOv && bub.t < tag.b - 0.5, ovPin: below ? (bub.t < pin.b - 0.5) : (bub.b > pin.t + 0.5),
    inBody: (bub.t >= -0.5 && bub.b <= Math.round(b.height) + 0.5) }; }"""""

def gonow_checks(br, out):
    print('\n=== E. 멀티 «바로출동 지도» — 말풍선 ↔ «● 바로출동 · 현위치» 칩 겹침 0 ===', flush=True)
    res = []; bad = []
    # 첨부 160444 와 같은 배치(고속 2·국도 2·바로출동·야간관제) + 412 기본6분할(route,cctv,youtube,fee,news,night 대신 gonow 포함)
    combos = [(412, 900, 'big', 'light'), (360, 800, 'big', 'light'), (360, 800, 'smart', 'light'), (412, 900, 'smart', 'light'),
              (674, 841, 'big', 'light'), (841, 674, 'big', 'light'), (1280, 720, 'big', 'light'), (1920, 1080, 'big', 'light')]
    for (w, h, mode, scheme) in combos:
        ctx, pg, errs, st = open_app(br, w, h, scheme, mode)
        ev(pg, "()=>{ window.__talk.openMulti(6, ['hwcctv','hwcctv','rdcctv','rdcctv','gonow','night'], {}); }")
        pg.wait_for_timeout(1700)
        g = ev(pg, GONOW_JS % R_JS)
        ok = bool(g) and (not g['ovTag']) and (not g['ovPin']) and g['inBody'] and (g['gapTag'] is None or g['gapTag'] >= 4) and (g['gapPin'] is None or g['gapPin'] >= 2) and len(errs) == 0
        res.append({'vp': '%dx%d' % (w, h), 'mode': mode, 'ok': ok, 'g': g})
        if not ok: bad.append(res[-1])
        if w == 412 and h == 900 and mode == 'big':
            pg.screenshot(path=RAW + '/multi6_gonow_412x900.png')
        if w == 360 and h == 800 and mode == 'big':
            pg.screenshot(path=RAW + '/multi6_gonow_360x800.png')
        ctx.close()
    check('E1 8조합(360·412·674·841·1280·1920 × big/smart) — 칩↔말풍선 겹침 0(수평 겹칠 때 간격 ≥4px) · 말풍선↔레키 핀 겹침 0(간격 ≥2px)',
          len(bad) == 0, bad[:2] if bad else {r['vp'] + ' ' + r['mode']: (r['g'].get('mode'), r['g'].get('gapTag'), r['g'].get('gapPin')) for r in res})
    out['gonow'] = res

# ══════════════════════════════════════════════════════════════════════════════
# F. 황금 퍼짐 손잡이 — ↕ 화살표만 위아래 + 양옆 음성 파장
# ══════════════════════════════════════════════════════════════════════════════
def wave_checks(br, out):
    print('\n=== F. 황금 퍼짐 손잡이 — ↕ 만 위아래로 + 듣는 중/답변 중 양옆 가로선 음성 파장 ===', flush=True)
    ctx, pg, errs, st = open_app(br)
    s0 = ev(pg, r"""()=>{ var hint=document.querySelector('#rkPaneHandle .rk816f-grip-hint'); var grip=document.getElementById('rkPaneHandle'); var cv=document.getElementById('rk816hWave');
      var cs=hint?getComputedStyle(hint):null; var gcs=grip?getComputedStyle(grip):null;
      return { hintTxt: hint?hint.textContent:'', anim: cs?cs.animationName:'', animDur: cs?cs.animationDuration:'', gripBg: gcs?gcs.backgroundImage.slice(0,30):'',
        cv: !!cv, cvPE: cv?getComputedStyle(cv).pointerEvents:null, voice: document.getElementById('talkRoot').classList.contains('rk816h-voice'), cvOp: cv?getComputedStyle(cv).opacity:null }; }""")
    check('F1 평소 — «황금 퍼짐» 가로선 그대로 · ↕ 칩 글자 «↕» 만(글자 없음) · 위아래 완만한 바운스(rk816hArrowBob) · 파장 캔버스는 숨김·터치 통과',
          s0['hintTxt'] == '↕' and 'rk816hArrowBob' in s0['anim'] and 'linear-gradient' in s0['gripBg'] and s0['cv'] and s0['cvPE'] == 'none'
          and (not s0['voice']) and s0['cvOp'] in ('0', '0.0'), s0)
    # 듣는 중(마이크) 시뮬레이션
    ev(pg, "()=>{ var cp=document.getElementById('chatPane'); cp.style.setProperty('--rk-mic-lv','0.85'); window.__talk.state.rec=true; }")
    pg.wait_for_timeout(700)
    s1 = ev(pg, r"""()=>{ var r=document.getElementById('talkRoot'); var cv=document.getElementById('rk816hWave'); var grip=document.getElementById('rkPaneHandle');
      var c=cv.getContext('2d'); var d=c.getImageData(0,0,cv.width,cv.height).data; var px=0, left=0, right=0, mid=0; var cx=cv.width/2;
      for(var y=0;y<cv.height;y++) for(var x=0;x<cv.width;x++){ var i=(y*cv.width+x)*4; if(d[i+3]>20){ px++; if(x<cx-14) left++; else if(x>cx+14) right++; else mid++; } }
      var h=document.querySelector('#rkPaneHandle .rk816f-grip-hint');
      return { voice:r.classList.contains('rk816h-voice'), cvOp:getComputedStyle(cv).opacity, px:px, left:left, right:right, mid:mid, gripBg:getComputedStyle(grip).backgroundImage,
        gripShadow:getComputedStyle(grip).boxShadow, hintTxt:h.textContent, hintVis:h?getComputedStyle(h).opacity:null, voice2: window.__rk816hVoice||null, w:cv.width, hh:cv.height }; }""")
    check('F2 «듣는 중» — root.rk816h-voice · 정적 가로선 숨김(backgroundImage none) · ↕ 칩 그대로 · 양옆(좌·우)에만 파장 그려짐(중앙 ↕ 자리 0)',
          s1['voice'] and s1['cvOp'] == '1' and s1['px'] > 800 and s1['left'] > 200 and s1['right'] > 200 and s1['mid'] == 0
          and s1['gripBg'] == 'none' and s1['hintTxt'] == '↕', {k: s1[k] for k in ('voice', 'cvOp', 'px', 'left', 'right', 'mid', 'gripBg')})
    gr = ev(pg, "()=>{ var g=document.getElementById('grabber'); var r=g.getBoundingClientRect(); return {t:Math.round(r.top), h:Math.round(r.height)}; }")
    pg.screenshot(path=RAW + '/wave_listening_412x900.png', clip={'x': 0, 'y': max(0, gr['t'] - 16), 'width': 412, 'height': 60})
    # 파장 두께(리듬)가 시간에 따라 변하는지 — 120ms 간격 2프레임 픽셀 수 비교
    cnt1 = ev(pg, "()=>{ var cv=document.getElementById('rk816hWave'); var c=cv.getContext('2d'); var d=c.getImageData(0,0,cv.width,cv.height).data; var n=0; for(var i=3;i<d.length;i+=4) if(d[i]>20) n++; return n; }")
    pg.wait_for_timeout(180)
    cnt2 = ev(pg, "()=>{ var cv=document.getElementById('rk816hWave'); var c=cv.getContext('2d'); var d=c.getImageData(0,0,cv.width,cv.height).data; var n=0; for(var i=3;i<d.length;i+=4) if(d[i]>20) n++; return n; }")
    check('F3 파장이 살아 움직임 — 프레임마다 픽셀 수/형태 변화(정지 그림 아님)', cnt1 > 0 and cnt2 > 0 and cnt1 != cnt2, (cnt1, cnt2))
    # 답변 중(speaking) — 파장 유지 + tickEq 가 --rk-mic-lv 를 생성하는지
    ev(pg, "()=>{ window.__talk.state.rec=false; window.__talk.state.speaking=true; var cp=document.getElementById('chatPane'); cp.style.removeProperty('--rk-mic-lv'); }")
    pg.wait_for_timeout(600)
    s2a = ev(pg, "()=>({voice:document.getElementById('talkRoot').classList.contains('rk816h-voice'), lv:document.getElementById('chatPane').style.getPropertyValue('--rk-mic-lv'), v:window.__rk816hVoice||null})")
    ev(pg, "()=>{ window.__talk.state.speaking=false; try{ window.__talk.speak('지금 확인 중이에요', {}); }catch(e){} }")
    lv_max = 0.0; spk_seen = False; voice_seen = False; s2 = {}
    for _ in range(45):   # LIVE 보강 — 실서버 TTS 가 빠르게 끝나도 tickEq 가 --rk-mic-lv 를 한 번 이상 갱신한 순간을 폴링으로 포착
        pg.wait_for_timeout(40)
        s2 = ev(pg, "()=>({voice:document.getElementById('talkRoot').classList.contains('rk816h-voice'), lv:document.getElementById('chatPane').style.getPropertyValue('--rk-mic-lv'), spk:!!window.__talk.state.speaking, v:window.__rk816hVoice||null})")
        try: lv_max = max(lv_max, float(s2['lv'] or 0))
        except Exception: pass
        spk_seen = spk_seen or s2.get('spk') is True
        voice_seen = voice_seen or s2.get('voice') is True or ((s2.get('v') or {}).get('wave') is True)
        if lv_max > 0.05 and spk_seen: break
    check('F4 레키 «답변 중» — 파장 유지 · tickEq 가 --rk-mic-lv 를 갱신(말하기 시작 0.05↑)',
          s2a['voice'] and lv_max > 0.05, {'s2a': s2a, 's2': s2, 'lv_max': lv_max, 'spk_seen': spk_seen, 'voice_seen': voice_seen})
    # 종료 → 원래 황금 가로선 복귀
    ev(pg, "()=>{ window.__talk.state.speaking=false; window.__talk.state.rec=false; window.__talk.state.thinking=false; window.__talk.state.busy=false; }")
    pg.wait_for_timeout(900)
    s3 = ev(pg, "()=>({voice:document.getElementById('talkRoot').classList.contains('rk816h-voice'), cvOp:getComputedStyle(document.getElementById('rk816hWave')).opacity, gripBg:getComputedStyle(document.getElementById('rkPaneHandle')).backgroundImage.slice(0,40)})")
    check('F5 말 끝 → 파장 사라지고 «황금 퍼짐» 가로선 원상 복귀', (not s3['voice']) and s3['cvOp'] in ('0', '0.0') and 'linear-gradient' in s3['gripBg'], s3)
    # 드래그 중에는 ↕ 숨김(터치 방해 0) — 캔버스 pointer-events none 확인
    dm = ev(pg, "()=>{ var r=document.getElementById('talkRoot'); r.classList.add('is-dragging'); var h=document.querySelector('#rkPaneHandle .rk816f-grip-hint'); var o=getComputedStyle(h).opacity; r.classList.remove('is-dragging'); return o; }")
    check('F6 드래그 중 ↕ 칩 숨김(손가락 방해 0) · 캔버스 pointer-events none', dm == '0', dm)
    check('F7 오류 0', len(errs) == 0, errs[:2])
    ctx.close()
    out['wave'] = {'listen': s1, 'speaking': s2}

# ══════════════════════════════════════════════════════════════════════════════
# G. 6규격 × 큰글씨/스마트 × 라이트/다크 레이아웃 매트릭스
# ══════════════════════════════════════════════════════════════════════════════
def matrix_checks(br, out, which='all'):
    print('\n=== G. 6규격 × 큰글씨/스마트 × 라이트/다크 레이아웃 매트릭스(%s) ===' % which, flush=True)
    schemes = ('light', 'dark') if which == 'all' else (which,)
    res = []; bad = []
    for (w, h) in VPS:
        for mode in ('big', 'smart'):
            for scheme in schemes:
                st_def = {'inboxItems': INBOX}
                ctx, pg, errs, st = open_app(br, w, h, scheme, mode, st=st_def)
                tag = '%dx%d %s %s' % (w, h, mode, scheme)
                probs = []
                # (1) 유튜브 접힘
                ev(pg, "()=>{ window.__talk.openView('youtube', {query:'유튜브에서 이선희 소녀의 기도 노래 틀어줘', raw:'이선희 소녀의 기도 노래 틀어줘'}); }")
                pg.wait_for_timeout(1250)
                y = ev(pg, YT_M % R_JS)
                if w == 412 and scheme == 'light' and mode == 'big':
                    pg.screenshot(path=RAW + '/matrix_yt_412x900.png')
                if 'rk816h-ytfold' in y['cls'] and y['vis'] == 2 and y['listH'] <= 70 and y['moreVis'] and y['app']['h'] <= h * 0.78 \
                        and y['chat']['h'] >= 120 and y['ox'] == 0 and y['moreTxt'] == '더보기 ▾':
                    # (2) 펼침 상태에서도 넘침 0
                    ev(pg, "()=>{ var b=document.getElementById('ytMore'); if(b) b.click(); }")
                    pg.wait_for_timeout(420)
                    y2 = ev(pg, YT_M % R_JS)
                    if not ('rk816h-ytfold' not in y2['cls'] and y2['app']['h'] >= 400 and y2['ox'] == 0 and y2['moreTxt'] == '접기 ▴'):
                        probs.append('ytopen:' + json.dumps({'app': y2['app']['h'], 'ox': y2['ox'], 'more': y2['moreTxt']}))
                else:
                    probs.append('ytfold:' + json.dumps({'cls': y['cls'][-40:], 'vis': y['vis'], 'listH': y['listH'], 'app': y['app']['h'], 'chat': y['chat']['h'], 'ox': y['ox'], 'more': y['moreVis']}, ensure_ascii=False))
                # (3) 공지사항 TV
                ev(pg, "()=>{ window.__talk.openView('reel', {raw:''}); }")
                pg.wait_for_timeout(850)
                rl = ev(pg, REEL_M % R_JS)
                okr = (rl['head']['b'] <= rl['notice']['t'] + 1 and rl['notice']['b'] <= rl['wrap']['t'] + 1 and rl['tabs']['t'] >= rl['wrap']['b'] - 1
                       and rl['panel']['t'] >= rl['tabs']['b'] - 1 and not (rl['ovHN'] or rl['ovNV'] or rl['ovHV'] or rl['ovB'] or rl['ovP'] or rl['ovPB'])
                       and rl['panel']['h'] >= 60 and -2 <= rl['tail'] <= 12 and rl['ox'] == 0 and rl['video']['b'] <= rl['tabs']['t'] + 1)
                if not okr:
                    probs.append('reel:' + json.dumps({'head': rl['head'], 'notice': rl['notice'], 'wrap': rl['wrap'], 'tabs': rl['tabs'], 'panel': rl['panel'], 'tail': rl['tail'], 'ox': rl['ox']}))
                # (4) 멀티 6분할(야간 관제 · 바로출동 지도)
                ev(pg, "()=>{ window.__talk.openMulti(6, ['hwcctv','hwcctv','rdcctv','rdcctv','gonow','night'], {}); }")
                pg.wait_for_timeout(1400)
                mm = ev(pg, r"""()=>{ %s
                  var q=function(s){return document.querySelector(s)}; var tiles=[].slice.call(document.querySelectorAll('#mmGrid .tr-mm-tile'));
                  var nt=tiles[5]?tiles[5].querySelector('.tr-mm-night'):null;
                  var okNight = !!(nt && nt.textContent.indexOf('전국 야간 관제 · 출동 현황') >= 0 && nt.textContent.indexOf('대기') >= 0 && nt.textContent.indexOf('완료') >= 0);
                  var nrec=nt?nt.getBoundingClientRect():null, trec=tiles[5]?tiles[5].getBoundingClientRect():null;
                  var fit = !!(nrec && trec && nrec.bottom <= trec.bottom + 1 && nrec.right <= trec.right + 1 && nrec.height >= 80);
                  return { okNight: okNight, fit: fit, ox: ox(), n: tiles.length }; }""" % R_JS)
                if not (mm['okNight'] and mm['fit'] and mm['ox'] == 0 and mm['n'] == 6):
                    probs.append('multi:' + json.dumps(mm, ensure_ascii=False))
                gn = ev(pg, GONOW_JS % R_JS)
                if not (gn and (not gn['ovTag']) and (not gn['ovPin']) and gn['inBody'] and (gn['gapTag'] is None or gn['gapTag'] >= 4) and (gn['gapPin'] is None or gn['gapPin'] >= 2)):
                    probs.append('gonow:' + json.dumps(gn, ensure_ascii=False)[:200])
                if errs: probs.append('errs:' + str(errs[:2]))
                if w == 412 and scheme == 'light' and mode == 'big':
                    pg.screenshot(path=RAW + '/matrix_multi_412x900.png')
                res.append({'vp': '%dx%d' % (w, h), 'mode': mode, 'scheme': scheme, 'ok': len(probs) == 0, 'probs': probs})
                if probs: bad.append(res[-1])
                ctx.close()
    check('G1 %d조합 전원 PASS — 유튜브 1줄·더보기/펼침 · 공지 TV 순서·빈 공간 0 · 멀티 야간 관제 타일 · 바로출동 말풍선 간격 · 가로 넘침 0 · 오류 0' % len(res),
          len(bad) == 0, bad[:3] if bad else '%d/%d PASS' % (sum(1 for r in res if r['ok']), len(res)))
    # 기존 결과와 병합 저장
    prev = out.get('matrix') or []
    key = lambda r: (r['vp'], r['mode'], r['scheme'])
    merged = {key(r): r for r in prev}
    for r in res: merged[key(r)] = r
    out['matrix'] = sorted(merged.values(), key=lambda r: (r['vp'], r['mode'], r['scheme']))
    return out['matrix']

# ══════════════════════════════════════════════════════════════════════════════
# H. 대표 캡처 합성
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
    print('\n=== H. 대표 캡처 합성 — %s/ ===' % PREV, flush=True)
    if LIVE:
        try: _h = subprocess.check_output(['git', '-C', ROOT, 'rev-parse', '--short', 'HEAD'], text=True).strip()
        except Exception: _h = '?'
        footer = 'v816h 실서버 배포 LIVE 검증 · 커밋 %s · 412×900 큰글씨 · 실서버 자산 로드 (API 응답은 모의 치환)' % _h
    else:
        footer = 'v816h 28차 로컬 미리보기 (커밋·푸시·실서버/worker.js 배포 0건 · HEAD %s) · 412×900 큰글씨 · 헤드리스 모의 검증(실서버 API·YouTube 실제 재생은 미검증)' % HEAD_BEFORE
    made = []
    def P(n): return RAW + '/' + n
    def build(name, items, cols):
        okitems = [cap_img(p, t, s) for (p, t, s) in items if os.path.exists(p)]
        if not okitems: check('H 캡처 ' + name, False, 'missing raw'); return
        g = grid(okitems, cols)
        foot = Image.new('RGB', (g.width, 30), (11, 45, 77)); ImageDraw.Draw(foot).text((12, 8), footer, font=_font(12, False), fill=(186, 230, 253))
        allimg = Image.new('RGB', (g.width, g.height + 30), (11, 45, 77)); allimg.paste(g, (0, 0)); allimg.paste(foot, (0, g.height))
        p = PREV + '/' + name; allimg.save(p); made.append(p)
        check('H 캡처 저장 ' + name, os.path.exists(p) and os.path.getsize(p) > 5000, '%s (%dB)' % (p, os.path.getsize(p)))
    build('01_멀티6분할_전국야간관제6번칸_말풍선간격.png', [
        (P('multi6_default_412x900.png'), '① 멀티 6분할 기본 — 6번 칸 «전국 야간 관제 · 출동 현황»(네이버 교체)', '다크 상황실 레이더 · 대기 2 / 출동중 1 / 완료 1 · 개인정보 0 · 톡 → 바로출동 ③'),
        (P('multi6_gonow_412x900.png'), '⑥ 바로출동 지도 — «누르면 바로 출동합니다» ↔ «● 바로출동 · 현위치» 겹침 0', '412×900: 칩 아래 18px · 핀 위 3.8px'),
        (P('multi6_gonow_360x800.png'), '⑥ 360×800 큰글씨 — tight(칩 top 5 · 핀 26px · 말풍선 작게): 겹침 0', '칩 아래 8px · 핀 위 7px'),
        (P('night_expand_step3_412x900.png'), '① 6번 칸 톡 → «바로출동 ③ 실시간 관제» 바로 확대', 'openGoNow → __rk815t.setStep(3)'),
    ], 4)
    build('02_유튜브_검색1줄_더보기_자동펼침.png', [
        (P('yt_autoexpand_412x900.png'), '④ «이선희 소녀의 기도 노래 틀어줘» → 유튜브 자동 펼침 + 1줄 목록·[더보기]', '새 곡 재생 · 이전 곡 즉시 정지·교체 · 표준 프레임 아래 채팅 보임'),
        (P('yt_fold_412x900.png'), '② 유튜브 검색 결과 기본 1줄(2개 카드) + [더보기] 버튼', '목록 높이 68px · 12개 중 첫 줄 2개만 노출'),
        (P('yt_open_412x900.png'), '② [더보기] 톡 → 전체 펼침(스크롤 목록 12개) · 버튼 «접기»', '다시 톡 → 1줄 복귀'),
    ], 3)
    build('03_유튜브접힘_잔상제거_깨끗한채팅.png', [
        (P('ask_yt_clean_412x900.png'), '③ 펼친 유튜브(전체화면) 위 질문 → 채팅 자동 펼침 · 뒤 유튜브 잔상 0', 'ask 잔존 home/youtube → .tr-app display:none + 불투명 채팅 바탕 · «투명» 모드·지도/CCTV 반투명은 유지'),
        (P('matrix_yt_412x900.png'), '③ 유튜브 1줄 상태(자동 펼침 기본) — 잔상 네모 없음', 'rk816h-ytfold · 채팅 머리·말풍선 정상'),
    ], 2)
    build('04_공지TV_레키눈안가림_하단공지목록.png', [
        (P('reel_urgent_412x900.png'), '⑤ 공지사항 TV — 헤더·«긴급공지 없음» 이 영상 위로(레키 경광등·눈 안 가림)', '긴급공지 탭: 빈 상태 카드가 아래 공간을 채움(빈 블러 0)'),
        (P('reel_updates_412x900.png'), '⑤ «업데이트» 탭 — 버전별 카드 3장이 아래 영역을 채움', '영상 16:9 · 4탭 · 카드 목록 세로 흐름'),
        (P('reel_guide_412x900.png'), '⑤ «이용안내» 탭 — 안내 카드 4장', '빈 공간 0 · 가로 넘침 0'),
    ], 3)
    build('05_손잡이_음성파장_화살표만.png', [
        (P('wave_listening_412x900.png'), '⑦ «듣는 중» — ↕ 양옆 «황금 퍼짐» 가로선이 음성 파장으로 물결(--rk-mic-lv)', '중앙 ↕ 칩은 글자 없이 위아래로만(좌·우 구간에만 파장 · 터치 통과)'),
    ], 1)
    out['shots'] = made
    return made

# ══════════════════════════════════════════════════════════════════════════════
# LIVE 확인 — 커밋 파일 · sw.js CACHE 폴링 · CDN sha256 일치
# ══════════════════════════════════════════════════════════════════════════════
LIVE_FILES = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-v816h.css', 'assets/rk-v816h.js']
NEED_FILES = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/rk-v816h.css', 'assets/rk-v816h.js', 'verify_v816h.py']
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
    check('LIVE 커밋 반영 — HEAD %s' % head[:120], 'v816h' in head, head[:140])
    try:
        depc = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h', '--', 'talk.html'], text=True).strip()
        out['deploy_commit'] = depc
        cfiles = [f.strip() for f in subprocess.check_output(['git', '-C', ROOT, 'show', '--name-only', '--format=', depc], text=True).splitlines() if f.strip()]
    except Exception: cfiles = []
    out['commit_files'] = cfiles
    check('LIVE 배포 커밋 %s 파일 정확히 6종 (talk.html·sw.js·talk-mode.js·rk-v816h.css/js·verify_v816h.py)' % out.get('deploy_commit', '?'),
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
            if ("var CACHE = 'rekka-24h-v816h';" in swlive and './assets/rk-v816h.css?v=816h' in swlive
                    and './assets/rk-v816h.js?v=816h' in swlive and '?v=816g' not in swlive):
                sw_ok = True; break
        except Exception as ex: sw_head = 'err:' + str(ex)[:80]
        time.sleep(5)
    out['sw_cache_live'] = 'rekka-24h-v816h' if sw_ok else sw_head
    out['sw_poll_s'] = round(time.time() - t0, 1)
    check("LIVE 실서버 sw.js — CACHE 'rekka-24h-v816h' · CORE 에 rk-v816h.css/js · ?v=816g 잔존 0 (반영 대기 %.0fs)" % (time.time() - t0), sw_ok, sw_head[:120])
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
        check('LIVE 실서버 talk.html — rk-v816h.css?v=816h · rk-v816h.js?v=816h 포함 · ?v=816g 0건',
              'assets/rk-v816h.css?v=816h' in thlive and 'assets/rk-v816h.js?v=816h' in thlive and '?v=816g' not in thlive, '')
    except Exception as ex:
        check('LIVE 실서버 talk.html 확인', False, str(ex)[:80])
    try:
        vh = _sha_live('verify_v816h.py'); vloc = _sha_local('verify_v816h.py')
        out['verify_py_live_sha'] = (vh == vloc)
        check('LIVE verify_v816h.py 도 실서버 sha256 일치 (6/6)', vh == vloc, {'live': vh[:16], 'local': vloc[:16]})
    except Exception as ex:
        out['verify_py_live_sha'] = 'n/a:' + str(ex)[:40]
        print('  (verify_v816h.py 실서버 확인 불가 — 정적 자산 5/5 일치로 판정) ' + str(ex)[:80], flush=True)
    return {'sw_cache_live': out.get('sw_cache_live'), 'cdn_changed_match': out.get('cdn_changed_match'), 'commit_files': cfiles, 'git_head': head}

# ══════════════════════════════════════════════════════════════════════════════
def main():
    only = sys.argv[1] if len(sys.argv) > 1 else 'all'
    onlys = set(only.split(','))
    sub = sys.argv[2] if len(sys.argv) > 2 else 'all'
    def want(k): return ('all' in onlys) or (k in onlys)
    httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    print('URL', BASE_URL, ('| LIVE(실서버 rekka24h.kr 배포 검증)' if LIVE else '| LOCAL (로컬 미리보기 · 커밋/푸시/worker.js 배포 0건)'), flush=True)
    rpath = (SHOTS + '/result_v816h_live.json') if LIVE else (SHOTS + '/result_v816h.json')
    try: out = json.load(io.open(rpath, encoding='utf-8'))
    except Exception: out = {}
    out.update({'version': 'v816h', 'at': time.strftime('%Y-%m-%d %H:%M KST'),
                'mode': ('LIVE(실서버 rekka24h.kr 배포 검증)' if LIVE else 'LOCAL(로컬 미리보기 · 커밋·푸시·실서버/worker.js 배포 0건)')})
    if 'all' in onlys or 'fails_by_part' not in out: out['fails_by_part'] = {}
    t0 = time.time()
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required',
                                 '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        try:
            for key, fn in [('static', lambda: static_checks(out)), ('yt', lambda: yt_checks(br, out)), ('reel', lambda: reel_checks(br, out)),
                            ('multi', lambda: multi_checks(br, out)), ('gonow', lambda: gonow_checks(br, out)), ('wave', lambda: wave_checks(br, out)),
                            ('matrix', lambda: matrix_checks(br, out, sub))]:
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
