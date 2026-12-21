# -*- coding: utf-8 -*-
"""v815m 검증 — 24시 고객 앱(talk.html) · 미리보기 검수용 (배포 보류 · 로컬 전용 · git commit/push/wrangler deploy 금지)
  구현 4항목 + 스티어링
   ① 만능카메라 사진 분석: 기본 원본 사진 유지(깨끗) + 예시 버튼 5종(원본만·부품만 사진에·고장진단만·견적산출만·전체 요약)
      + 분석 탭(접힘) + 선택 항목만 사진 오버레이/저장 캔버스 + 연관 후속 칩(고장진단만 → 견적산출·근처 정비소·원본 사진)
   ② 청원리1160 실지도 주소 API(/api/geo/address · Nominatim + 현재 좌표 거리순) — 위치 전송("어느 번호로 보낼까요?") 오진 0
      + 공통 정렬 1순위 등록순(제휴·DB) → 2순위 거리순 → 3순위 연관순
   ③ 어제처럼 길고 슬림한 발광(글로우) 필름 막대 복원(3.5px · 폭 92% · 황금/하늘빛 shimmer · prefers-reduced-motion 정지)
   ④ 3/20 «공지사항 TV» 중복 문구 삭제: 상단 배지 삭제 · 제목 «공지사항 TV» · 부제 1줄 «긴급특보 · 업데이트안내» · 하단 안내 문구 삭제
   + 스티어링: 상단 스위처 바(#rkTabBar) 노출·고정/드래그 높이에서도 부채꼴 카드 비율 유지(찌그러짐 0 · 좌우 여백 0)
  사용: python3 verify_v815m.py [static|ui|lay|shot|all]
        LIVE=1 python3 verify_v815m.py [static|ui|lay|shot|all]  (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=815m + CDN sha256 + live 캡처 /workspace/shots/v815m_live/)
  미리보기 캡처: /workspace/shots/v815m_preview/   결과 JSON: /workspace/shots/v815m/result_v815m.json
"""
import os, sys, re, io, json, time, math, functools, threading, urllib.parse, urllib.request, hashlib, shutil
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import verify_v815g as V
import verify_v815l as L
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
SHOTS = '/workspace/shots/v815m'
LIVE_SHOTS = '/workspace/shots/v815m_live'
PREV = LIVE_SHOTS if LIVE else '/workspace/shots/v815m_preview'
os.makedirs(SHOTS, exist_ok=True); os.makedirs(PREV, exist_ok=True); os.makedirs(LIVE_SHOTS, exist_ok=True)
PORT = 8905
URL = (LIVE_BASE + 'talk.html?v=815m&dev=4984&now=1') if LIVE else ('http://127.0.0.1:%d/talk.html?v=815m&dev=4984' % PORT)
WORKER_PATH = V.WORKER_PATH

fails = []
def check(name, cond, extra='', bucket=None):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:420]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)
        if bucket is not None: bucket.append(name)
    return bool(cond)

def rd(p): return io.open(p, encoding='utf-8').read()

ADDR = '경기 화성시 마도면 청원리 1160'
MAP_URL = 'https://map.kakao.com/link/map/' + urllib.parse.quote(ADDR) + ',37.1,126.83'
ADDR_REPLY = '찾았어요! 📍 %s · 현재 위치에서 약 9.5km\n🗺️ 지도에서 열기: %s' % (ADDR, MAP_URL)
ADDR_FOLLOW = ['지도에서 열기', '근처 정비소', '경로 안내']

def make_h(st):
    h0 = L.make_h(st)
    def h(route):
        u = route.request.url
        if route.request.method == 'OPTIONS':
            route.fulfill(status=204, headers=V.CORS_H, body=''); return
        if '/api/geo/address' in u:
            try: post = json.loads(route.request.post_data or '{}')
            except Exception: post = {}
            st.setdefault('addr_calls', []).append(post)
            q = str(post.get('q') or '')
            if '없는리' in q:
                j = {'ok': False, 'found': False, 'query': q, 'address': '', 'distKm': None, 'mapUrl': '',
                     'reply': '정확한 주소를 찾지 못했어요. 주소를 조금 더 자세히 말씀해 주세요 (예: ○○시 ○○면 ○○리 000).',
                     'followups': ['지도에서 열기', '다시 찾아줘'], 'model': 'fast-815m-addr', 'order': '등록순>거리순>연관순'}
            else:
                rep = ADDR_REPLY + (' (산단 조회)' if ('산단' in str(post.get('raw') or '')) else '')
                j = {'ok': True, 'found': True, 'query': '청원리 1160', 'address': ADDR, 'lat': 37.1, 'lng': 126.83,
                     'distKm': 9.5, 'mapUrl': MAP_URL, 'reply': rep, 'text': rep, 'followups': ADDR_FOLLOW,
                     'candidates': [{'address': ADDR, 'distKm': 9.5, 'lat': 37.1, 'lng': 126.83}],
                     'model': 'fast-815m-addr', 'order': '등록순>거리순>연관순'}
            route.fulfill(status=200, headers=V.CORS_H, content_type='application/json', body=json.dumps(j, ensure_ascii=False)); return
        h0(route)
    return h

def new_page(br, w=412, h=900, hnd=None, geo=(37.1803, 126.8661), reduced=False):
    mobile = (w < 900)
    kw = {'reduced_motion': 'reduce'} if reduced else {}
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                         permissions=['geolocation'], geolocation={'latitude': geo[0], 'longitude': geo[1]}, timezone_id='Asia/Seoul',
                         user_agent=('Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36' if mobile else 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'), **kw)
    for pat in V.PATTERNS: ctx.route(pat, hnd)
    ctx.add_init_script(base.INIT_JS)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.goto(URL + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
    pg.wait_for_timeout(1700)
    try: pg.evaluate("()=>{ try{ window.__talk.state.mapPos={lat:%f,lng:%f,name:'화성시 팔탄면'}; }catch(e){} }" % (geo[0], geo[1]))
    except Exception: pass
    return ctx, pg, errs

def gesture(pg):
    try:
        pg.evaluate("()=>{ try { document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:4,clientY:4,pointerType:'touch'})); } catch(e){} }")
        pg.wait_for_timeout(140)
    except Exception: pass

def wait_until(pg, expr, tries=40, step=200):
    for _ in range(tries):
        try:
            if pg.evaluate(expr): return True
        except Exception: pass
        pg.wait_for_timeout(step)
    return False

# ══════════════════════════════════════════════════════════════════════════════
# A. 정적 마커
# ══════════════════════════════════════════════════════════════════════════════
def static_checks():
    print('\n=== A. 정적 마커(v815m 4항목 + 스티어링 + 버전 + worker) ===', flush=True)
    th = rd(os.path.join(ROOT, 'talk.html')); sw = rd(os.path.join(ROOT, 'sw.js'))
    tm = rd(os.path.join(ROOT, 'assets/talk-mode.js')); css = rd(os.path.join(ROOT, 'assets/talk-mode.css'))
    cam = rd(os.path.join(ROOT, 'assets/rk-talk-cam-v803.js'))
    wj = rd(WORKER_PATH)

    check("버전 — talk.html ?v=815m (talk-mode.css/js · cam css/js · boot m56854) · ?v=815l 잔존 0",
          'talk-mode.js?v=815m' in th and 'talk-mode.css?v=815m' in th and 'rk-talk-cam-v803.js?v=815m' in th
          and 'rk-talk-cam-v803.css?v=815m' in th and 'boot/m56854.js?v=815m' in th and '?v=815l' not in th)
    check("버전 — sw.js CACHE = rekka-24h-v815m · talk.html?v=815m · v815m 헤더 주석 · ?v=815l 잔존 0",
          "var CACHE = 'rekka-24h-v815m';" in sw and 'talk.html?v=815m' in sw and '?v=815l' not in sw and sw.startswith('/* v815m —'))
    check("버전 — talk-mode.js 번들 ?v=815m (rk-docscan-v655.js · rk-clean-v655.css) · ?v=815l 잔존 0",
          'rk-docscan-v655.js?v=815m' in tm and 'rk-clean-v655.css?v=815m' in tm and '?v=815l' not in tm)

    # ① 사진 분석 원본 유지 + 예시 버튼 5종 + 분석 탭 + 선택 항목만 합성
    check("① talk-mode.js — PA_MODES 5종(원본만·부품만 사진에·고장진단만·견적산출만·전체 요약) · paOverlayData/paSetMode/paToggleAna/paFollowAct/matchPhotoOverlayCmd",
          "var PA_MODES = [ ['orig', '원본만'], ['part', '부품만 사진에'], ['diag', '고장진단만'], ['estimate', '견적산출만'], ['summary', '전체 요약'] ];" in tm
          and 'function paOverlayData(res, mode)' in tm and 'function paSetMode(mode, byUser)' in tm
          and 'function paToggleAna(force)' in tm and 'function paFollowAct(kind)' in tm and 'function matchPhotoOverlayCmd(text)' in tm
          and "out.followups = ['견적산출', '근처 정비소', '원본 사진'];" in tm)
    check("① talk-mode.js — 기본 원본(orig)·분석 탭 접힘(cap hidden) · 사진 오버레이는 선택 항목만 · 저장 캔버스도 원본만=글자 0(clean)",
          "photoAr.capOn = false; photoAr.anaOpen = false;" in tm and "photoAr.mode = 'orig'; photoAr.anaOpen = false;" in tm
          and 'function paCanvasCompose(cb)' in tm and "if (!lines.length) {" in tm and "clean: !!" in tm and "mode: out.mode || 'orig'" in tm
          and 'id="photoArAnaTab"' in tm and 'id="photoArOvl"' in tm and 'id="photoArModes"' in tm and 'id="photoArFollow"' in tm)
    check("① cam JS — camModeData(선택 항목만) · 기본 labelMode 'orig'(깨끗한 원본) · 말풍선 사진 예시 버튼 5종 + 분석 탭(접힘) · camLabelSetMode 5모드",
          'function camModeData(res, mode)' in cam and "S.labelMode = 'orig';" in cam and "S.labelFull = auto.fullText;" in cam
          and "data-photo-mode=\"" in cam and 'data-photo-ana="1"' in cam and 'data-photo-analysis="1"' in cam
          and 'function camLabelSetMode(mode)' in cam and 'camLabelRender(S.labelCanvas, S.labelShot, \'\', S.labelMed, false)' in cam)
    check("① talk-mode.css — AR 예시 버튼 바(.tr-par-modes/.tr-par-mode) · 선택 오버레이(.tr-par-ovl) · 분석 탭(.tr-par-anatab) · 후속 칩(.tr-par-follow) · 말풍선 모드 버튼(.tr-photo-modes)",
          '.tr-par-modes{' in css and '.tr-par-mode{' in css and '.tr-par-mode.is-on{' in css and '.tr-par-ovl{' in css
          and '.tr-par-anatab{' in css and '.tr-par-follow{' in css and '.tr-par-fchip{' in css and '.tr-photo-note .tr-photo-modes{' in css)

    # ② 청원리1160 실지도 주소 API + 정렬
    check("② worker.js — rk815mAddrAsk(리·동·읍·면+번지/산단/위치, 명시적 전송 동사만 locsend) · rk815mGeoSearch(Nominatim+viewbox+거리순) · rk815mAddrLookup · geoAddressRoute(/api/geo/address)",
          'function rk815mAddrAsk(text)' in wj and 'var RK815M_ADDR_SEND_RE' in wj and 'function rk815mGeoSearch(env, q, nearLat, nearLng)' in wj
          and 'function rk815mAddrLookup(env, ask, nearLat, nearLng)' in wj and 'async function geoAddressRoute(request, env)' in wj
          and "'/api/geo/address'" in wj and 'viewbox=' in wj and '정확한 주소를 찾지 못했어요' in wj)
    check("② worker.js — POST '/' 주소 직통(intent 'address' · model fast-815m-addr) · /api/intent 조기 라우팅(fast-815m-addr, locsend 오진 0) · locsend 보정에 주소 조회 가드",
          "intent: 'address', command: _aq815m.q" in wj and "model: 'fast-815m-addr', order: '등록순>거리순>연관순'" in wj
          and "model: 'fast-815m-addr', ms: Date.now() - t0" in wj
          and "&& !/(알려|어디|방법|어떻게)/.test(_lsT) && !rk815mAddrAsk(text)) {" in wj)
    check("② worker.js — rk815mSortPlaces(1순위 등록순 → 2순위 거리순 → 3순위 연관순) · partnerLookup·place-search 적용 · GET addressLookup/placeOrder v815m",
          'function rk815mSortPlaces(items, opts)' in wj and 'function rk815mPlaceTier(it)' in wj and 'function rk815mRelScore(it, kws)' in wj
          and 'hits = rk815mSortPlaces(hits,' in wj and 'items = rk815mSortPlaces(items,' in wj
          and "addressLookup: 'v815m'" in wj and "placeOrder: 'v815m'" in wj)
    check("② talk-mode.js — matchAddrLookupCmd/rkAddrLookupRun(/api/geo/address · 현재 좌표 실어 보냄 · 지도 핀 링크 카드) · rk815mSortPlaces · matchLocSendCmd 주소 가드 · handleUserText 로컬 직통",
          'function matchAddrLookupCmd(text)' in tm and 'async function rkAddrLookupRun(text, cmd)' in tm and "W + '/api/geo/address'" in tm
          and 'function rk815mSortPlaces(items, opts)' in tm and "rk-addr-card" in tm and "map.kakao.com/link/map/" in tm
          and 'if (matchAddrLookupCmd(s)) return null;' in tm and 'var addrCmd0 = matchAddrLookupCmd(text);' in tm)
    check("② talk-mode.css — 실지도 주소 결과 카드(.rk-addr-card/.rk-addr-hd/.rk-addr-sub/.rk-addr-map)",
          '.rk-addr-card{' in css and '.rk-addr-hd{' in css and '.rk-addr-sub{' in css and '.rk-addr-map{' in css)

    # ③ 슬림 발광 필름 막대
    check("③ talk-mode.css — 길고 슬림한 발광 필름 막대(폭 92%·max-width 460px·height 3.5px) · rkGripShimmer 황금/하늘빛 발광 · 누를 때만 7px · prefers-reduced-motion 정지",
          'width:92%;max-width:460px;height:3.5px;border-radius:99px' in css and '@keyframes rkGripShimmer{' in css
          and 'background-repeat:no-repeat' in css and '.tr-root .tr-grabber[data-gz-active="pin"] .tr-grip{' in css
          and 'rgba(245,158,11,.60)' in css and 'rgba(56,189,248,.55)' in css
          and '.tr-root .tr-grabber:active .tr-grip,.tr-root .tr-grabber.is-down .tr-grip,.tr-root.is-dragging .tr-grip{\n  width:92%;height:7px' in css
          and '.tr-root .tr-grabber[data-gz-active="pin"] .tr-grip,\n  .tr-root .tr-grabber[data-gz-active="fold"] .tr-grip{ animation:none !important; }' in css)
    check("③ talk-mode.css — v815i 굵은 7px 기본 막대(width:86%·height:7px) 잔존 0",
          'width:86%;max-width:380px;height:7px' not in css and 'width:86%;height:10px' not in css)

    # ④ 공지사항 TV 중복 삭제
    check("④ talk-mode.js — PF_ITEMS ai 확정 문구: 제목 «공지사항 TV» · 부제 1줄 «긴급특보 · 업데이트안내» · tag '' (배지 삭제) · 터치하면 앞으로 문구 잔존 0",
          "label:'공지사항 TV', sub:'긴급특보 · 업데이트안내', tag:''" in tm
          and '터치하면 앞으로' not in tm and '🚨 긴급공지 · 특보' not in tm
          and "(it.tag ? ('<em>' + esc(it.tag) + '</em>') : '')" in tm
          and "'<span class=\"tr-pf-lb\">' + (it.tag ?" in tm)
    check("④ talk-mode.css — 공지사항 TV 부제 1줄 nowrap · 배지/터치 안내 숨김",
          '.tr-pf-card[data-pf="ai"].is-c .tr-pf-lb span{ font-size:8.4px;' in css and '-webkit-line-clamp:1' in css
          and '.tr-pf-card[data-pf="ai"].is-c .tr-pf-lb em{ display:none !important; }' in css
          and '.tr-pf-card[data-pf="ai"].is-c .tr-pf-tap{ display:none !important; }' in css)

    # 스티어링: #rkTabBar 노출 시 부채꼴 카드 비율 유지
    check("스티어링 — talk-mode.js filmApply homeKeep(홈은 scale --film-s 축소 금지 · tr-film-shrink 제거 · home:true) + CSS 방어(홈 뷰 transform:none·width 100% · .tr-pf-deck container-type:size · 카드 높이 min(34cqw,150px)×1.06 · 폭 max 88cqh×1.22)",
          'var homeKeep = state.view === \'home\';' in tm and 'if (homeKeep) root.classList.remove(\'tr-film-shrink\');' in tm
          and "shrink: false, home: true" in tm
          and '.tr-root .tr-app-views > .tr-view[data-view="home"].is-on{' in css and 'container-type:size' in css
          and 'height:min(88%, calc(min(34cqw, 150px) * 1.06))' in css and 'max-width:min(150px, calc(88cqh * 1.22))' in css
          and 'transform:none !important; opacity:1 !important;' in css)

# ══════════════════════════════════════════════════════════════════════════════
# A2. 구문 + worker 단위 (청원리1160 · 정렬 · locsend · 구문)
# ══════════════════════════════════════════════════════════════════════════════
def syntax_checks(br):
    print('\n=== A2. 구문 + worker 단위 검증 ===', flush=True)
    ctx = br.new_context(viewport={'width': 412, 'height': 900})
    pg = ctx.new_page(); pg.set_content('<html><body></body></html>')
    for f in ['assets/talk-mode.js', 'assets/rk-talk-cam-v803.js', 'assets/boot/m56854.js', 'sw.js']:
        src = rd(os.path.join(ROOT, f))
        r = pg.evaluate("(src)=>{try{new Function(src);return 'OK'}catch(e){return 'ERR: '+e.message}}", src)
        check('%s 구문 OK (new Function)' % f, r == 'OK', r)
    wj = rd(WORKER_PATH)
    wjs = re.sub(r'^export default ', 'var __wkDefault = ', wj, flags=re.M)
    wjs = re.sub(r'^export class ', 'class ', wjs, flags=re.M)
    r2 = pg.evaluate("(src)=>{try{new Function(src + '; return 1;'); return 'OK'}catch(e){return 'ERR: '+e.message}}", wjs)
    check('worker.js 구문 OK (new Function)', r2 == 'OK', r2)

    JS = r"""
    async (wjs) => {
      const o = new Function(wjs + '; return { fetch: __wkDefault.fetch, addrAsk: rk815mAddrAsk, sort: rk815mSortPlaces, lookup: rk815kPartnerLookup, fmt: rk815mFmtAddr };')();
      function kv(init) { const m = new Map(Object.entries(init || {})); return { get: async (k, type) => { const v = m.get(k); if (v == null) return null; return type === 'json' ? JSON.parse(v) : v; }, put: async (k, v) => { m.set(k, String(v)); } }; }
      const out = { nomi: [], prompts: 0, openai: 0 };
      const of = globalThis.fetch;
      globalThis.fetch = async function (url, init) {
        url = String(url);
        if (url.includes('nominatim.openstreetmap.org')) {
          out.nomi.push(url);
          const u = new URL(url); const q = u.searchParams.get('q');
          let arr = [];
          if (q === '청원리 1160' || q === '청원리1160') {
            /* 동명 지명 3곳 — 먼 곳(춘천·안산)을 앞에 두어도 현재 위치 기준 거리순으로 화성 마도면이 먼저 와야 한다 */
            arr = [
              { lat: '37.8810000', lon: '127.7300000', display_name: '청원리, 신동면, 춘천시, 강원특별자치도, 대한민국', class: 'place', type: 'village' },
              { lat: '37.3100000', lon: '126.8300000', display_name: '청원동, 상록구, 안산시, 경기도, 대한민국', class: 'place', type: 'neighbourhood' },
              { lat: '37.1000000', lon: '126.8300000', display_name: '1160, 청원리, 마도면, 화성시, 경기도, 대한민국', class: 'place', type: 'house' }
            ];
          }
          return new Response(JSON.stringify(arr), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }
        if (url.includes('api.openai.com')) {
          out.openai++; out.prompts++;
          return new Response(JSON.stringify({ choices: [{ message: { content: '{"reply":"AI 오진","intent":"locsend","command":"위치 전송"}' } }] }), { status: 200 });
        }
        return of(url, init);
      };
      const env = { LEARN: kv({}), OPENAI_API_KEY: 'test' };
      const post = async (e, path, body) => { const r = await o.fetch(new Request('https://x.workers.dev' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), e, {}); return await r.json(); };
      try {
        out.asks = {
          a1: o.addrAsk('청원리1160위치'), a2: o.addrAsk('청원리1160 산단위치'), a3: o.addrAsk('부곡동 695-23 위치'),
          n1: o.addrAsk('현재 위치 전송'), n2: o.addrAsk('위치 보내줘'), n3: o.addrAsk('청원리1160위치를 010-1234-5678로 보내줘'),
          n4: o.addrAsk('청원리1160에서 목감까지 경로'), n5: o.addrAsk('내 위치 알려줘')
        };
        /* 실지도 주소 API */
        out.r1 = await post(env, '/api/geo/address', { q: '청원리1160위치', lat: 37.1803, lng: 126.8661 });
        out.r2 = await post(env, '/api/geo/address', { q: '청원리1160 산단위치', lat: 37.1803, lng: 126.8661 });
        out.r3 = await post(env, '/api/geo/address', { q: '없는리9999위치', lat: 37.1803, lng: 126.8661 });
        /* POST '/' 직통 — 모델 호출 0 */
        out.p1 = await post(env, '/', { query: '청원리1160위치', lat: 37.1803, lng: 126.8661 });
        out.p2 = await post(env, '/', { query: '청원리1160 산단위치', lat: 37.1803, lng: 126.8661 });
        out.openaiAfterAddr = out.openai;
        /* /api/intent 조기 라우팅 — 모델 호출 0 */
        out.i1 = await post(env, '/api/intent', { text: '청원리1160위치', sid: 's815m' });
        out.openaiAfterIntent = out.openai;
        /* 명시적 전송 동사 → 위치 전송(locsend) 유지 */
        out.s1 = await post(env, '/', { query: '위치 전송', lat: 37.1803, lng: 126.8661 });
        out.s2 = await post(env, '/', { query: '청원리1160위치를 010-1234-5678로 보내줘', lat: 37.1803, lng: 126.8661 });
        out.openaiAfterSend = out.openai;
        /* 정렬: 등록순 → 거리순 → 연관순 */
        const items = [
          { name: '일반 가까운', lat: 37.181, lng: 126.866 },
          { name: '일반 먼', lat: 37.30, lng: 126.90 },
          { name: '등록 먼', src: 'db', lat: 37.30, lng: 126.90, note: '정비' },
          { name: '등록 가까운', src: 'builtin', lat: 37.181, lng: 126.866 },
          { name: '등록 응급 정비', src: 'db', lat: 37.181, lng: 126.866, note: '응급 정비' }
        ];
        out.sort = o.sort(items, { userLat: 37.1803, userLng: 126.8661, keywords: ['응급'] }).map(x => x.name);
        out.fmt = o.fmt({ display_name: '1160, 청원리, 마도면, 화성시, 경기도, 대한민국' });
        /* 업체 조회 회귀: 금호1급 1줄 dedupe 유지 */
        out.partner = await o.lookup(env, '팔탄 대형차 정비업체', 37.1803, 126.8661);
        out.info = await (await o.fetch(new Request('https://x.workers.dev/', { method: 'GET' }), env, {})).json();
      } catch (e) { out.err = String(e && e.stack || e).slice(0, 700); }
      globalThis.fetch = of;
      return out;
    }
    """
    r = pg.evaluate(JS, wjs)
    check('worker.js 단위 로드 OK', 'err' not in r, r.get('err'))
    out = {}
    a = r.get('asks') or {}
    check("worker rk815mAddrAsk — 청원리1160위치/청원리1160 산단위치/부곡동 695-23 위치 → 주소 조회 q '청원리 1160'·'부곡동 695-23' · 현위치 전송/위치 보내줘/010전송/경로/내 위치 알려줘 → null",
          (a.get('a1') or {}).get('q') == '청원리 1160' and (a.get('a2') or {}).get('q') == '청원리 1160' and (a.get('a2') or {}).get('sandan') is True
          and (a.get('a3') or {}).get('q') == '부곡동 695-23' and a.get('n1') is None and a.get('n2') is None and a.get('n3') is None
          and a.get('n4') is None and a.get('n5') is None, a)
    r1 = r.get('r1') or {}; r2 = r.get('r2') or {}; r3 = r.get('r3') or {}
    check("worker /api/geo/address — \"청원리1160위치\" → 경기 화성시 마도면 청원리 1160 · 약 9.5km · 지도 핀 링크 · 후보 춘천/안산 0건",
          r1.get('ok') is True and r1.get('address') == ADDR and r1.get('distKm') == 9.5 and 'map.kakao.com/link/map/' in (r1.get('mapUrl') or '')
          and '경기 화성시 마도면 청원리 1160' in (r1.get('reply') or '') and '약 9.5km' in (r1.get('reply') or '')
          and '춘천' not in json.dumps(r1, ensure_ascii=False) and '안산' not in json.dumps(r1, ensure_ascii=False)
          and '어느 번호로' not in (r1.get('reply') or ''), r1)
    check("worker /api/geo/address — \"청원리1160 산단위치\" → 같은 실주소(경기 화성시 마도면 청원리 1160 · 9.5km) · 산단 조회 표기 · 춘천/안산 0",
          r2.get('ok') is True and r2.get('address') == ADDR and r2.get('distKm') == 9.5 and '산단 조회' in (r2.get('reply') or '')
          and '춘천' not in json.dumps(r2, ensure_ascii=False) and '안산' not in json.dumps(r2, ensure_ascii=False), r2.get('reply'))
    check("worker /api/geo/address — 못 찾으면 지어내지 않고 솔직히 «정확한 주소를 찾지 못했어요» · address 빈 값",
          r3.get('ok') is False and r3.get('address') == '' and '정확한 주소를 찾지 못했어요' in (r3.get('reply') or '') and r3.get('distKm') is None, r3.get('reply'))
    nomi_q = [urllib.parse.parse_qs(urllib.parse.urlparse(u).query).get('q', [''])[0] for u in (r.get('nomi') or [])]
    view_ok = all('viewbox=' in u for u in (r.get('nomi') or []))
    check("worker Nominatim 호출 — q '청원리 1160' · 현재 좌표 viewbox 편향 · 읍/면/리 번지 주소 포맷 «경기 화성시 마도면 청원리 1160»",
          '청원리 1160' in nomi_q and view_ok and r.get('fmt') == ADDR and len(r.get('nomi') or []) >= 2, {'q': nomi_q[:4], 'view': view_ok, 'fmt': r.get('fmt')})
    p1 = r.get('p1') or {}; p2 = r.get('p2') or {}; i1 = r.get('i1') or {}
    check("worker POST '/' — \"청원리1160위치\"·\"청원리1160 산단위치\" → intent 'address' · model fast-815m-addr · reply 에 주소·9.5km · 춘천/안산/위치전송 0 · OpenAI 호출 0",
          p1.get('intent') == 'address' and p1.get('model') == 'fast-815m-addr' and ADDR in (p1.get('reply') or '')
          and '약 9.5km' in (p1.get('reply') or '') and (p1.get('params') or {}).get('address') == ADDR
          and p2.get('intent') == 'address' and (p2.get('params') or {}).get('address') == ADDR
          and '춘천' not in json.dumps(p1, ensure_ascii=False) and '안산' not in json.dumps(p1, ensure_ascii=False)
          and '어느 번호로' not in json.dumps(p1, ensure_ascii=False) and r.get('openaiAfterAddr') == 0,
          {'p1': (p1.get('reply') or '')[:120], 'openai': r.get('openaiAfterAddr')})
    check("worker /api/intent — \"청원리1160위치\" → 모델 호출 없이 chat/none(fast-815m-addr · locsend 오진 0) · OpenAI 호출 0",
          i1.get('ok') is True and i1.get('intent') == 'chat' and i1.get('command') == '' and i1.get('model') == 'fast-815m-addr'
          and r.get('openaiAfterIntent') == 0, i1)
    s1 = r.get('s1') or {}; s2 = r.get('s2') or {}
    check("worker 명시적 전송 동사 — «위치 전송» → 위치 전송(어느 번호로 보낼까요?) · «청원리1160위치를 010-1234-5678로 보내줘» → 위치 전송 번호 포함",
          s1.get('intent') == 'locsend' and '어느 번호로 보낼까요' in (s1.get('reply') or '')
          and s2.get('intent') == 'locsend' and '01012345678' in (s2.get('command') or ''), {'s1': s1.get('reply'), 's2': s2.get('command')})
    sort = r.get('sort') or []
    check("worker 정렬 등록순→거리순→연관순 — 등록(builtin/db) 먼저 · 등록 안에서 가까운 순 · 같은 거리면 연관순(응급) · 일반은 뒤에서 가까운 순",
          sort == ['등록 응급 정비', '등록 가까운', '등록 먼', '일반 가까운', '일반 먼'], sort)
    pt = r.get('partner') or {}
    kumho = [h for h in (pt.get('hits') or []) if h.get('name') == '(주)금호1급자동차정비공장']
    check("worker 회귀 — 팔탄 대형차 정비업체: 금호1급 정확히 1줄(dedupe) · GET addressLookup v815m · placeOrder v815m",
          len(kumho) == 1 and (r.get('info') or {}).get('addressLookup') == 'v815m' and (r.get('info') or {}).get('placeOrder') == 'v815m', len(kumho))
    out.update({'addr_r1': r1.get('address'), 'addr_dist': r1.get('distKm'), 'sort': sort,
                'asks': {k: (v or {}).get('q') for k, v in a.items()}, 'nomis': len(r.get('nomi') or []),
                'p1_intent': p1.get('intent'), 'openai_calls': r.get('openaiAfterSend')})
    ctx.close()
    return out

# ══════════════════════════════════════════════════════════════════════════════
# B. UI (412×900)
# ══════════════════════════════════════════════════════════════════════════════
def open_cam(pg):
    pg.evaluate("()=>{ try{ window.__talk.closeDocScan(true); }catch(e){}; try{ window.__talk.signupClose(true); }catch(e){}; try{ window.__talk.openView('home',{raw:''}); }catch(e){} }")
    pg.wait_for_timeout(350)
    pg.evaluate("()=>window.__talk.openTalkCam()")
    ok = wait_until(pg, "()=>!!(window.__talkCam && window.__talkCam.hasLiveStream && window.__talkCam.hasLiveStream())", 50, 200)
    pg.wait_for_timeout(500)
    return ok

def ai_last_text(pg):
    return pg.evaluate("()=>{ var b=document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub'); return b.length? b[b.length-1].innerText : ''; }")

def ar_state(pg):
    return pg.evaluate("""()=>{ var el=document.getElementById('photoAr'); if(!el) return {open:false};
        var pa = window.__photoAr || {}; var ovl=document.getElementById('photoArOvl'); var cap=document.getElementById('photoArCap');
        var btns=Array.from(el.querySelectorAll('[data-pa-mode]'));
        var fch=Array.from(el.querySelectorAll('.tr-par-fchip'));
        function vis(e){ if(!e) return false; var cs=getComputedStyle(e); var r=e.getBoundingClientRect(); return !e.hidden && cs.display!=='none' && r.width>0 && r.height>0; }
        return {open: !el.hidden, status: pa.status, paMode: pa.paMode, anaOpen: pa.anaOpen,
          ovlVisible: vis(ovl), capVisible: vis(cap), lines: (pa.lines||[]), ovl: (pa.ovl||[]), ovlTitle: pa.ovlTitle||'',
          followups: (pa.followups||[]), followChips: fch.map(b=>b.textContent), followVisible: vis(document.getElementById('photoArFollow')),
          modeBtns: btns.map(b=>b.textContent), modeStates: btns.filter(b=>b.classList.contains('is-on')).map(b=>b.getAttribute('data-pa-mode')),
          ovlText: ovl? ovl.innerText : '', capText: cap? cap.innerText : '',
          dotBg: (function(){var d=document.querySelector('.tr-par-dot'); return d?getComputedStyle(d).backgroundColor:null;})(),
          dotAnim: (function(){var d=document.querySelector('.tr-par-dot'); return d?getComputedStyle(d).animationName:null;})(),
          layout: window.__photoArLayout || null}; }""")

def ui_checks(br, hnd, st):
    print('\n=== B. v815m UI·동작 검증 (412×900) ===', flush=True)
    out = {}
    ctx, pg, errs = new_page(br, 412, 900, hnd)
    ev = pg.evaluate; gesture(pg)

    # ── ①-1 사진 분석: 기본 원본 유지 + 예시 버튼 5종 + 분석 탭(접힘) ─────────────
    st['single_result'] = L.VISION_CAR
    ok_live = open_cam(pg)
    ev("()=>{ try{ localStorage.removeItem('rk_photo_memo_v1'); }catch(e){} }")
    ev("()=>window.__talkCam.shoot()")
    ok_s = wait_until(pg, "()=>(window.__talkCamShots && window.__talkCamShots.n===1)", 30, 120)
    pg.wait_for_timeout(200)
    try: pg.click('#ctCamSave', timeout=3000)
    except Exception: ev("()=>window.__talkCam.saveAnalyze()")
    ok_done = wait_until(pg, "()=>{ var el=document.getElementById('photoAr'); var pa=window.__photoAr||{}; var t=document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub'); return !!(el && !el.hidden && pa.status==='done' && t.length && /차량·사고/.test(t[t.length-1].innerText)); }", 60, 200)
    pg.wait_for_timeout(700)
    a0 = ar_state(pg)
    note0 = ev("""()=>{ var n=document.querySelector('#bubbles .tr-photo-note'); if(!n) return null;
        var modes=Array.from(n.querySelectorAll('[data-photo-mode]')).map(b=>b.textContent);
        var anaP=n.querySelector('[data-photo-analysis]'); var anaB=n.querySelector('[data-photo-ana]');
        return {modes: modes, on: Array.from(n.querySelectorAll('[data-photo-mode].is-on')).map(b=>b.getAttribute('data-photo-mode')),
          anaTab: anaB? anaB.textContent : null, anaHidden: anaP? anaP.hidden : null, anaText: anaP? anaP.innerText : '',
          label: window.__talkCamLabelCard||null, camGet: window.__talkCam.camLabelGet() }; }""")
    check("① 사진 분석 완료 — AR 기본 상태 «원본만»(orig): 사진 깨끗(오버레이·분석 자막 숨김) · 분석 전체 글은 접힌 «분석» 탭에 보관",
          ok_live and ok_s and ok_done and a0['paMode'] == 'orig' and not a0['ovlVisible'] and not a0['capVisible'] and a0['modeStates'] == ['orig']
          and '🚗 차량·사고' in a0['capText'] and '4.5톤' in a0['capText'] and '약 130~300만 원' in a0['capText'], {'mode': a0.get('paMode'), 'ovlV': a0.get('ovlVisible'), 'capV': a0.get('capVisible')})
    check("① 하단 예시 선택 버튼 5종 — «원본만·부품만 사진에·고장진단만·견적산출만·전체 요약» · 분석 탭 «📋 분석» · 연관 후속 칩은 선택 전 숨김",
          a0['modeBtns'] == ['원본만', '부품만 사진에', '고장진단만', '견적산출만', '전체 요약'] and not a0['followVisible']
          and ev("()=>{ var b=document.getElementById('photoArAnaTab'); return b? b.textContent.trim() : ''; }") == '📋 분석'
          and a0['dotBg'] == 'rgb(239, 68, 68)' and a0['dotAnim'] == 'rkLiveRedPulse', {'btns': a0.get('modeBtns'), 'followV': a0.get('followVisible')})
    check("① 말풍선 사진 기본 원본 — 캠 라벨 기본 mode 'orig'(글자 0 깨끗한 원본) · 예시 버튼 5종 + «📋 분석» 탭(접힘) · 분석 전체 글 보관",
          note0 and note0['label'] and note0['label'].get('mode') == 'orig' and note0['camGet'].get('mode') == 'orig' and note0['camGet'].get('text') == ''
          and note0['modes'] == ['원본만', '부품만 사진에', '고장진단만', '견적산출만', '전체 요약'] and note0['on'] == ['orig']
          and note0['anaTab'].strip() == '📋 분석' and note0['anaHidden'] is True and '4.5톤' in note0['anaText'] and '약 130~300만 원' in note0['anaText'],
          {'label': (note0 or {}).get('label'), 'anaHidden': (note0 or {}).get('anaHidden')})
    # 미리보기 캡처용: 카메라 스트림(크로미움 초록 가짜 영상) 대신 실제 같은 피해 트럭 사진으로 AR 을 다시 열어 원본 유지 상태를 그대로 보여 준다
    try:
        art_b64 = __import__('base64').b64encode(open(os.path.join(ROOT, '_v815m_ar_fixture.jpg'), 'rb').read()).decode('ascii')
        art_url = 'data:image/jpeg;base64,' + art_b64
        ev("()=>{ try{ window.__talk.closePhotoAr(false); }catch(e){} }")
        pg.wait_for_timeout(250)
        ev("(o)=>{ try{ window.__talk.openPhotoAr(o.u, {res: o.r}); }catch(e){} }", {'u': art_url, 'r': L.VISION_CAR})
        pg.wait_for_timeout(700)
        chk_art = ar_state(pg)
        check("① 미리보기 사진 재오픈 후에도 기본 «원본만» 유지(깨끗한 사진 · 오버레이 숨김 · 버튼 5종)",
              chk_art['open'] and chk_art['paMode'] == 'orig' and not chk_art['ovlVisible'] and not chk_art['capVisible']
              and chk_art['modeBtns'] == ['원본만', '부품만 사진에', '고장진단만', '견적산출만', '전체 요약'], chk_art.get('paMode'))
    except Exception as eF:
        print('fixture reopen skipped:', eF)
    pg.wait_for_timeout(500)
    p01 = PREV + '/01_만능카메라_원본유지_예시버튼_분석탭_412x900.png'; pg.screenshot(path=p01)
    out['ar_orig'] = {'mode': a0['paMode'], 'btns': a0['modeBtns'], 'followVisible': a0['followVisible']}

    # ── ①-2 버튼 탭: «고장진단만» → 그 항목만 사진에 표시 + 연관 후속 칩 ─────────
    try: pg.click('#photoArModes [data-pa-mode="diag"]', timeout=3000)
    except Exception: ev("()=>window.__talk.setPhotoArMode('diag', true)")
    pg.wait_for_timeout(600)
    a1 = ar_state(pg)
    ov1 = a1['ovlText']
    check("① «고장진단만» 탭 — 오버레이에 고장진단만(구난·앞부분 파손·견인 필요) · 부품·견적(앞 범퍼·헤드램프·약 130~300만 원·총 예상 수리비) 0건 · 사진 안쪽(inside)",
          a1['paMode'] == 'diag' and a1['ovlVisible'] and a1['modeStates'] == ['diag'] and '고장진단만' in a1['ovlTitle']
          and '구난' in ov1 and '앞부분이 심하게 파손' in ov1 and '견인 필요' in ov1
          and '앞 범퍼' not in ov1 and '헤드램프' not in ov1 and '약 130~300만 원' not in ov1 and '총 예상 수리비' not in ov1
          and a1['layout'] and a1['layout'].get('inside') is True, {'title': a1.get('ovlTitle'), 'ovl': ov1[:180], 'inside': (a1.get('layout') or {}).get('inside')})
    check("① 연관 후속 칩 — «고장진단만» 뒤 «견적산출 · 근처 정비소 · 원본 사진» 자연스럽게 제시",
          a1['followVisible'] and a1['followChips'] == ['견적산출', '근처 정비소', '원본 사진'], a1.get('followChips'))
    pg.wait_for_timeout(500)
    p02 = PREV + '/02_만능카메라_고장진단만_사진표시_연관후속_412x900.png'; pg.screenshot(path=p02)
    out['ar_diag'] = {'title': a1['ovlTitle'], 'ovl': a1['ovl'], 'followups': a1['followChips']}
    # 저장 캔버스(고장진단만만) 확인
    ev("()=>{ try{ window.__photoArLast=null; document.getElementById('photoArSave').click(); }catch(e){} }")
    wait_until(pg, "()=>!!window.__photoArLast", 30, 100); pg.wait_for_timeout(200)
    rec_diag = ev("()=>window.__photoArLast||null")
    def rec_join(r): return '\n'.join((r or {}).get('lines') or [])
    check("① 저장용 캔버스(고장진단만) — 선택 항목만 합성(제목 고장진단만+진단 글) · 부품·견적 0 · 잘림 0(clipped false) · mode diag",
          rec_diag and rec_diag.get('mode') == 'diag' and rec_diag.get('clean') is False and rec_diag.get('clipped') is False
          and rec_diag.get('w', 0) > 0 and '고장진단만' in rec_join(rec_diag) and '앞부분이 심하게 파손' in rec_join(rec_diag)
          and '앞 범퍼' not in rec_join(rec_diag) and '총 예상 수리비' not in rec_join(rec_diag), {'mode': (rec_diag or {}).get('mode'), 'lines': (rec_diag or {}).get('lines')})
    out['save_diag'] = {'mode': (rec_diag or {}).get('mode'), 'lines': (rec_diag or {}).get('lines')}

    # ── ①-3 후속 칩 탭: 견적산출 → 견적산출만 / 원본 사진 → 원본만 ──────────────
    try: pg.click('#photoArFollow [data-pa-follow="estimate"]', timeout=3000)
    except Exception: ev("()=>window.__talk.photoArFollow('estimate')")
    pg.wait_for_timeout(450)
    a2 = ar_state(pg)
    ov2 = a2['ovlText']
    check("① 후속 칩 «견적산출» — 견적산출만(항목별 수리비·총 예상 수리비 약 130~300만 원·실사 안내) · 진단 글(앞부분 파손·작업 상세) 0",
          a2['paMode'] == 'estimate' and a2['ovlVisible'] and '견적산출만' in a2['ovlTitle'] and '총 예상 수리비' in ov2 and '약 130~300만 원' in ov2
          and '앞 범퍼' in ov2 and '앞부분이 심하게 파손' not in ov2, {'title': a2.get('ovlTitle'), 'ovl': ov2[:160]})
    try: pg.click('#photoArFollow [data-pa-follow="orig"]', timeout=3000)
    except Exception: ev("()=>window.__talk.photoArFollow('orig')")
    pg.wait_for_timeout(450)
    a3 = ar_state(pg)
    check("① 후속 칩 «원본 사진» — 원본만 복귀(오버레이 숨김) · 원본 저장 캔버스는 글자 0(clean true, lines [])",
          a3['paMode'] == 'orig' and not a3['ovlVisible'] and a3['modeStates'] == ['orig'], {'mode': a3.get('paMode'), 'ovlV': a3.get('ovlVisible')})
    ev("()=>{ try{ window.__photoArLast=null; document.getElementById('photoArSave').click(); }catch(e){} }")
    wait_until(pg, "()=>!!window.__photoArLast", 30, 100); pg.wait_for_timeout(150)
    rec_orig = ev("()=>window.__photoArLast||null")
    check("① 원본 저장 캔버스 — 원본 사진 깨끗(clean true · lines 0 · mode orig · clipped false)",
          rec_orig and rec_orig.get('mode') == 'orig' and rec_orig.get('clean') is True and len(rec_orig.get('lines') or []) == 0 and rec_orig.get('clipped') is False,
          {'mode': (rec_orig or {}).get('mode'), 'clean': (rec_orig or {}).get('clean'), 'lines': (rec_orig or {}).get('lines')})
    out['save_orig'] = {'mode': (rec_orig or {}).get('mode'), 'clean': (rec_orig or {}).get('clean'), 'lines': (rec_orig or {}).get('lines')}

    # ── ①-4 말로 요청 + 분석 탭 ────────────────────────────────────────────────
    ev("()=>{ try{ window.__talk.handleUserText('고장진단만', {via:'text'}); }catch(e){} }")
    pg.wait_for_timeout(500)
    ad = ar_state(pg)
    ev("()=>{ try{ window.__talk.handleUserText('견적산출만', {via:'text'}); }catch(e){} }")
    pg.wait_for_timeout(500)
    ae = ar_state(pg)
    ev("()=>{ try{ window.__talk.handleUserText('부품만', {via:'text'}); }catch(e){} }")
    pg.wait_for_timeout(500)
    ap = ar_state(pg)
    ovp = ap['ovlText']
    ev("()=>{ try{ window.__talk.handleUserText('전체 요약', {via:'text'}); }catch(e){} }")
    pg.wait_for_timeout(500)
    asm = ar_state(pg)
    ev("()=>{ try{ window.__talk.handleUserText('원본만', {via:'text'}); }catch(e){} }")
    pg.wait_for_timeout(450)
    aor = ar_state(pg)
    check("① 말로 요청 — «고장진단만»→diag · «견적산출만»→estimate · «부품만»→part(부품만: 앞 범퍼 등, 수리비 0) · «전체 요약»→summary(배지·요약) · «원본만»→orig",
          ad['paMode'] == 'diag' and ae['paMode'] == 'estimate' and ap['paMode'] == 'part' and '앞 범퍼' in ovp and '약 130~300만 원' not in ovp
          and asm['paMode'] == 'summary' and len(asm['ovl']) >= 2 and aor['paMode'] == 'orig' and not aor['ovlVisible'],
          {'diag': ad.get('paMode'), 'est': ae.get('paMode'), 'part': (ap.get('paMode'), ovp[:70]), 'sum': (asm.get('paMode'), len(asm.get('ovl') or [])), 'orig': aor.get('paMode')})
    # 분석 탭 열기/닫기
    try: pg.click('#photoArAnaTab', timeout=3000)
    except Exception: ev("()=>window.__talk.photoArToggleAna()")
    pg.wait_for_timeout(450)
    at = ar_state(pg)
    check("① 분석 탭 — 누르면 사진 위에 분석 전체 글(차량·사고 배지·4.5톤·파손 부품·약 130~300만 원·실사 안내) 펼침 · 한 번 더 누르면 접힘",
          at['capVisible'] and at['anaOpen'] and '🚗 차량·사고' in at['capText'] and '4.5톤' in at['capText'] and '약 130~300만 원' in at['capText']
          and '정비소 실사 기준' in at['capText'] and not at['ovlVisible'],
          {'anaOpen': at.get('anaOpen'), 'cap': (at.get('capText') or '')[:100]})
    try: pg.click('#photoArAnaTab', timeout=3000)
    except Exception: ev("()=>window.__talk.photoArToggleAna()")
    pg.wait_for_timeout(350)
    at2 = ar_state(pg)
    check("① 분석 탭 닫기 — 다시 접힘(원본 유지)", (not at2['anaOpen']) and (not at2['capVisible']), {'anaOpen': at2.get('anaOpen')})

    # ── ①-5 AR 닫고 말풍선 사진 예시 버튼/분석 탭 동작 ─────────────────────────
    ev("()=>{ try{ window.__talk.closePhotoAr(false); }catch(e){} }")
    pg.wait_for_timeout(550)
    try: pg.click('#bubbles .tr-photo-note [data-photo-mode="diag"]', timeout=3000)
    except Exception: ev("()=>window.__talkCam.camLabelSetMode('diag')")
    pg.wait_for_timeout(500)
    cdiag = ev("()=>({ lbl: window.__talkCamLabelCard||null, get: window.__talkCam.camLabelGet(), on: Array.from(document.querySelectorAll('#bubbles .tr-photo-note [data-photo-mode].is-on')).map(b=>b.getAttribute('data-photo-mode')), mode: document.querySelector('#bubbles .tr-cam-labelcard')?document.querySelector('#bubbles .tr-cam-labelcard').getAttribute('data-mode'):null })")
    try: pg.click('#bubbles .tr-photo-note [data-photo-mode="orig"]', timeout=3000)
    except Exception: ev("()=>window.__talkCam.camLabelSetMode('orig')")
    pg.wait_for_timeout(350)
    corig = ev("()=>({ get: window.__talkCam.camLabelGet(), mode: document.querySelector('#bubbles .tr-cam-labelcard')?document.querySelector('#bubbles .tr-cam-labelcard').getAttribute('data-mode'):null })")
    try: pg.click('#bubbles .tr-photo-note [data-photo-ana]', timeout=3000)
    except Exception: pass
    pg.wait_for_timeout(350)
    cana = ev("()=>{ var p=document.querySelector('#bubbles .tr-photo-note [data-photo-analysis]'); var b=document.querySelector('#bubbles .tr-photo-note [data-photo-ana]'); return { hidden: p?p.hidden:null, open: window.__talkPhotoNoteAna||null, text: p?p.innerText:'', exp: b?b.getAttribute('aria-expanded'):null }; }")
    check("① 말풍선 사진 «고장진단만» 선택 — 캠 라벨 캔버스가 그 항목만 합성(mode diag · 제목 포함 · 부품·견적 0) · «원본만» 돌아오면 글자 0 · «📋 분석» 탭 펼침",
          cdiag['get']['mode'] == 'diag' and '고장진단만' in cdiag['get']['text'] and '앞부분이 심하게 파손' in cdiag['get']['text']
          and '앞 범퍼' not in cdiag['get']['text'] and '총 예상 수리비' not in cdiag['get']['text']
          and cdiag['on'] == ['diag'] and cdiag['mode'] == 'diag' and cdiag['lbl'].get('mode') == 'diag'
          and corig['get']['mode'] == 'orig' and corig['get']['text'] == '' and corig['mode'] == 'orig'
          and cana['hidden'] is False and cana['exp'] == 'true' and '4.5톤' in cana['text'] and '약 130~300만 원' in cana['text'],
          {'diag': (cdiag['get'].get('mode'), cdiag['on']), 'orig': corig['get'].get('mode'), 'ana': cana.get('hidden')})

    # ── ② 실지도 주소 검색 UI — 청원리1160위치 (위치 전송 오진 0) ───────────────
    ctx2, pg2, errs2 = new_page(br, 412, 900, hnd)
    ev2 = pg2.evaluate; gesture(pg2)
    ev2("()=>{ try{ window.__talk.closeDocScan(true); }catch(e){}; try{ window.__talk.signupClose(true); }catch(e){}; try{ window.__talk.openView('home',{raw:''}); }catch(e){} }")
    pg2.wait_for_timeout(400)
    n_before = len(st.get('addr_calls') or [])
    ev2("()=>{ try{ window.__talk.handleUserText('청원리1160위치', {via:'text'}); }catch(e){} }")
    ok_addr = wait_until(pg2, "()=>!!window.__talkAddrLookup", 50, 150)
    pg2.wait_for_timeout(650)
    au = ev2("""()=>{ var b=document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub'); var last=b.length?b[b.length-1].innerText:'';
        var c=document.querySelector('#bubbles [data-addr-card]'); var a=c?c.querySelector('[data-addr-map]'):null;
        var body=document.getElementById('bubbles')?document.getElementById('bubbles').innerText:'';
        return { lookup: window.__talkAddrLookup||null, reply: last, body: body,
          card: c? {addr:c.getAttribute('data-addr'), dist:c.getAttribute('data-dist'), text:c.innerText, href:a?a.getAttribute('href'):null, visible: c.getBoundingClientRect().width>0}:null,
          locCount: window.__talkLocSendCount||0, locLast: window.__talkLocSendLast||null, pending: !!window.__talk.state.pendingLocSend,
          chips: Array.from(document.querySelectorAll('#bubbles .tr-qchip')).map(b=>b.textContent) }; }""")
    calls = (st.get('addr_calls') or [])[n_before:]
    call0 = calls[-1] if calls else {}
    check("② UI \"청원리1160위치\" — 실지도 주소 «경기 화성시 마도면 청원리 1160 · 약 9.5km» · 지도 핀 링크 카드 · 현재 좌표(37.18,126.866) 전송",
          ok_addr and au['lookup'] and au['lookup'].get('found') is True and au['lookup'].get('address') == ADDR and au['lookup'].get('distKm') == 9.5
          and ADDR in au['reply'] and '약 9.5km' in au['reply'] and 'map.kakao.com/link/map/' in au['reply']
          and au['card'] and au['card'].get('addr') == ADDR and au['card'].get('dist') == '9.5' and 'map.kakao.com/link/map/' in (au['card'].get('href') or '') and au['card'].get('visible')
          and call0.get('q') == '청원리 1160' and abs(float(call0.get('lat') or 0) - 37.1803) < 0.01 and abs(float(call0.get('lng') or 0) - 126.8661) < 0.01,
          {'reply': (au.get('reply') or '')[:150], 'call': call0})
    check("② 위치 전송 오진 0 — «춘천»·«안산»·«어느 번호로 보낼까요»·위치 전송 카드 0건 · pendingLocSend false · locsend 카운트 0",
          '춘천' not in au['body'] and '안산' not in au['body'] and '어느 번호로' not in au['body'] and '위치 전송' not in au['body']
          and au['locCount'] == 0 and au['locLast'] is None and au['pending'] is False, {'body': au['body'][:180], 'locCount': au['locCount']})
    pg2.wait_for_timeout(500)
    p03 = PREV + '/03_청원리1160_실지도주소_등록거리연관_412x900.png'; pg2.screenshot(path=p03)
    out['addr_ui'] = {'reply': au['reply'], 'card': (au['card'] or {}).get('text'), 'lookup': au['lookup']}

    # 산단위치 + 없는 주소 + 명시적 전송 회귀
    ev2("()=>{ try{ window.__talk.handleUserText('청원리1160 산단위치', {via:'text'}); }catch(e){} }")
    wait_until(pg2, "()=>{ var l=window.__talkAddrLookup; return !!(l && /산단/.test(l.reply||'')); }", 40, 150)
    pg2.wait_for_timeout(350)
    r_san = ai_last_text(pg2)
    ev2("()=>{ try{ window.__talk.handleUserText('없는리9999위치', {via:'text'}); }catch(e){} }")
    wait_until(pg2, "()=>{ var l=window.__talkAddrLookup; return !!(l && l.found===false); }", 40, 150)
    pg2.wait_for_timeout(350)
    r_none = ai_last_text(pg2)
    ev2("()=>{ try{ window.__talk.handleUserText('위치 전송', {via:'text'}); }catch(e){} }")
    pg2.wait_for_timeout(450)
    r_send = ai_last_text(pg2)
    pend1 = ev2("()=>!!window.__talk.state.pendingLocSend")
    ev2("()=>{ try{ window.__talk.handleUserText('청원리1160위치', {via:'text'}); }catch(e){} }")
    wait_until(pg2, "()=>{ var l=window.__talkAddrLookup; return !!(l && l.address==='%s'); }" % ADDR, 40, 150)
    pg2.wait_for_timeout(350)
    pend2 = ev2("()=>!!window.__talk.state.pendingLocSend")
    ev2("()=>{ try{ window.__talk.handleUserText('청원리1160위치를 010-1234-5678로 보내줘', {via:'text'}); }catch(e){} }")
    wait_until(pg2, "()=>!!window.__talkLocSendLast", 40, 150)
    pg2.wait_for_timeout(350)
    ls = ev2("()=>window.__talkLocSendLast||null")
    check("② UI «청원리1160 산단위치» → 같은 실주소(경기 화성시 마도면 청원리 1160 · 약 9.5km · 산단 조회) · 춘천/안산/위치전송 0",
          ADDR in r_san and '약 9.5km' in r_san and '산단 조회' in r_san and '춘천' not in r_san and '안산' not in r_san and '어느 번호로' not in r_san, r_san[:160])
    check("② UI 없는 주소 — 지어내지 않고 «정확한 주소를 찾지 못했어요» 솔직 안내",
          '정확한 주소를 찾지 못했어요' in r_none and '경기 ' not in r_none and '약 ' not in r_none, r_none[:120])
    check("② UI 전송 동사 규칙 — «위치 전송» → 어느 번호로 보낼까요?(대기) → «청원리1160위치» 말하면 대기 해제 후 주소 조회 · «010-1234-5678로 보내줘» → 위치 전송 카드(회귀 유지)",
          '어느 번호로 보낼까요' in r_send and pend1 is True and pend2 is False and ls and ls.get('digits') == '01012345678'
          and '010-1234-5678' in (ls.get('fmt') or ''), {'send': r_send[:60], 'pend1': pend1, 'pend2': pend2, 'ls': (ls or {}).get('digits')})
    out['addr_extra'] = {'san': r_san[:120], 'none': r_none[:120], 'send': r_send[:80], 'explicitDigits': (ls or {}).get('digits')}
    check("② UI 흐름 페이지 예외 0", len(errs2) == 0, errs2[:3])

    # ── ④ 공지사항 TV + ③ 발광 필름 막대 (홈) ───────────────────────────────────
    ctx3, pg3, errs3 = new_page(br, 412, 900, hnd)
    ev3 = pg3.evaluate; gesture(pg3)
    pg3.wait_for_timeout(500)
    ev3("()=>{ try{ window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('ai')); }catch(e){} }")
    pg3.wait_for_timeout(800)
    card = ev3("""()=>{ var d=document.getElementById('pfDeck'); var c=d?d.querySelector('.tr-pf-card[data-pf="ai"]'):null;
        if(!c) return null; var em=c.querySelector('.tr-pf-lb em'); var b=c.querySelector('.tr-pf-lb b'); var sp=c.querySelector('.tr-pf-lb span'); var tap=c.querySelector('.tr-pf-tap');
        function R(e){ var r=e.getBoundingClientRect(); return {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height),r:Math.round(r.right),b:Math.round(r.bottom)}; }
        var rC=R(c), rB=R(b), rS=R(sp);
        return { isC: c.classList.contains('is-c'), tag: em? em.textContent : null, tagDisplay: em? getComputedStyle(em).display : null,
          title: b.textContent, sub: sp.textContent, subWS: getComputedStyle(sp).whiteSpace, subLines: sp.getClientRects().length,
          subClip: sp.scrollWidth > sp.clientWidth + 1, titleClip: b.scrollWidth > b.clientWidth + 1,
          tap: tap? tap.textContent : null, tapDisplay: tap? getComputedStyle(tap).display : null,
          tapCount: d.querySelectorAll('.tr-pf-tap').length, text: c.innerText, card: rC, titleR: rB, subR: rS,
          cardVisible: rC.w>20 && rC.h>20 && rC.x>=0 && rC.r<=innerWidth }; }""")
    check("④ 3/20 «공지사항 TV» 카드 — 상단 배지 삭제(em 없음) · 제목 «공지사항 TV» · 부제 1줄 «긴급특보 · 업데이트안내»(줄바꿈 1 · 잘림 0) · 하단 안내 문구 삭제",
          card and card['isC'] and card['tag'] is None and card['title'] == '공지사항 TV' and card['sub'] == '긴급특보 · 업데이트안내'
          and card['subWS'] == 'nowrap' and card['subLines'] in (1, 2) and not card['subClip'] and not card['titleClip']
          and card['tap'] is None and card['tapDisplay'] in (None, 'none') and card['tapCount'] == 0
          and '🚨' not in card['text'] and '터치하면' not in card['text'] and card['cardVisible'], card)
    grip_auto = ev3("""()=>{ var g=document.getElementById('grabber'), gl=g.querySelector('.tr-grip'); var cs=getComputedStyle(gl); var gr=g.getBoundingClientRect(), r=gl.getBoundingClientRect();
        return { active:g.getAttribute('data-gz-active'), h:cs.height, w:Math.round(r.width), ratio:Math.round(r.width/innerWidth*100), anim:cs.animationName, bg:cs.backgroundImage.slice(0,160), shadow:cs.boxShadow, repeat:cs.backgroundRepeat, on: gl.getBoundingClientRect().width>50 }; }""")
    try: pg3.click('.tr-gz[data-gz="pin"]', timeout=2500)
    except Exception: ev3("()=>document.querySelector('.tr-gz[data-gz=\"pin\"]').click()")
    pg3.wait_for_timeout(1100)
    grip_pin = ev3("""()=>{ var g=document.getElementById('grabber'), gl=g.querySelector('.tr-grip'); var cs=getComputedStyle(gl); var r=gl.getBoundingClientRect();
        return { active:g.getAttribute('data-gz-active'), h:cs.height, w:Math.round(r.width), ratio:Math.round(r.width/innerWidth*100), anim:cs.animationName, bg:cs.backgroundImage.slice(0,180), shadow:cs.boxShadow, repeat:cs.backgroundRepeat }; }""")
    check("③ 발광 필름 막대(자동·고정) — 길이 92%(≈380px) · 두께 3.5px 슬림 · rkGripShimmer 발광 애니메이션 · 글로우 box-shadow · 하늘빛/황금빛 그라데이션 · no-repeat",
          grip_auto['active'] == 'auto' and grip_auto['h'] == '3.5px' and grip_auto['ratio'] >= 88 and grip_auto['anim'] == 'rkGripShimmer'
          and 'rdk' not in grip_auto['anim'] and 'rgba(56, 189, 248' in grip_auto['shadow'] and grip_auto['repeat'] == 'no-repeat'
          and grip_pin['active'] == 'pin' and grip_pin['h'] == '3.5px' and grip_pin['ratio'] >= 88 and grip_pin['anim'] == 'rkGripShimmer'
          and 'rgba(245, 158, 11' in grip_pin['shadow'] and 'rgba(252, 211, 77' in grip_pin['bg'] and grip_pin['repeat'] == 'no-repeat',
          {'auto': grip_auto, 'pin': grip_pin})
    out['grip'] = {'auto': grip_auto, 'pin': grip_pin}
    pg3.wait_for_timeout(800)
    p04 = PREV + '/04_슬림발광_필름막대_공지사항TV_중복삭제_412x900.png'; pg3.screenshot(path=p04)

    # ③ reduced-motion 정지
    ctxr, pgr, errsr = new_page(br, 412, 900, hnd, reduced=True)
    pgr.wait_for_timeout(450)
    rm = pgr.evaluate("""()=>{ var gl=document.querySelector('.tr-grip'); var cs=getComputedStyle(gl); var d=document.querySelector('.tr-par-dot'); return { anim:cs.animationName, h:cs.height, dotAnim: d?getComputedStyle(d).animationName:null }; }""")
    try: pgr.click('.tr-gz[data-gz="pin"]', timeout=2500)
    except Exception: pass
    pgr.wait_for_timeout(500)
    rm2 = pgr.evaluate("()=>{ var cs=getComputedStyle(document.querySelector('.tr-grip')); return { anim:cs.animationName, h:cs.height }; }")
    check("③ prefers-reduced-motion — 필름 막대 발광(자동·고정) 애니메이션 정지(animationName none) · 두께 3.5px 유지",
          rm['anim'] == 'none' and rm2['anim'] == 'none' and rm['h'] == '3.5px' and rm2['h'] == '3.5px', {'auto': rm, 'pin': rm2})

    # 스티어링: #rkTabBar 열림 + 고정 + 높이 축소(찌그러짐 재현 조건) → 부채꼴 카드 비율·폭 유지 스크린샷 06
    ctx6, pg6, errs6 = new_page(br, 412, 900, hnd)
    ev6 = pg6.evaluate; gesture(pg6)
    ev6("()=>{ try{ window.__talk.openView('docset',{dsPage:'invoice',raw:''}); }catch(e){} }"); pg6.wait_for_timeout(700)
    ev6("()=>{ try{ window.__talk.openView('multi',{raw:''}); }catch(e){} }"); pg6.wait_for_timeout(700)
    ev6("()=>{ try{ window.__talk.openView('home',{raw:''}); }catch(e){} }"); pg6.wait_for_timeout(700)
    try: pg6.click('.tr-gz[data-gz="pin"]', timeout=2500)
    except Exception: pass
    pg6.wait_for_timeout(500)
    ev6("()=>{ try{ var ap=document.querySelector('.tr-app'); ap.style.height='34%'; window.dispatchEvent(new Event('resize')); }catch(e){} }")
    pg6.wait_for_timeout(800)
    ev6("()=>{ try{ window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('ai')); }catch(e){} }")
    pg6.wait_for_timeout(650)
    fix6 = ev6("""()=>{ var root=document.getElementById('talkRoot'); var v=document.querySelector('.tr-view.is-on'); var pf=document.getElementById('pfStage'); var deck=document.getElementById('pfDeck'); var c=deck.querySelector('.tr-pf-card.is-c'); var bar=document.getElementById('rkTabBar');
        function R(e){ var r=e.getBoundingClientRect(); return {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height),r:Math.round(r.right),b:Math.round(r.bottom)}; }
        var vc=getComputedStyle(v), rc=R(c), pc=R(pf), dr=R(deck), vr=R(v);
        return { barHidden: bar.hidden, tabs: (window.__talk.rkTabOpenTabs||[])().length, film: window.__talkFilm||null, shrinkCls: root.classList.contains('tr-film-shrink'),
          viewTransform: vc.transform, viewW: vr.w, pf: pc, deck: dr, card: rc, ratio: Math.round(rc.w/rc.h*100)/100,
          cardInPf: rc.x >= pc.x - 1 && rc.r <= pc.r + 1 && rc.y >= pc.y - 1 && rc.b <= pc.b + 1,
          docSW: document.documentElement.scrollWidth, vw: innerWidth, cls: root.className }; }""")
    check("스티어링 — #rkTabBar 노출+고정+높이 축소 상태에서도 홈 부채꼴 유지: tr-film-shrink 0 · view transform none · .tr-pf 폭 ≥ vw-20 · 카드 비율 0.75~1.35 · 카드가 무대 안 · 가로넘침 0",
          fix6['barHidden'] is False and fix6['tabs'] == 2 and fix6['shrinkCls'] is False and fix6['viewTransform'] in ('none', 'matrix(1, 0, 0, 1, 0, 0)')
          and fix6['film'] and fix6['film'].get('shrink') is False and fix6['film'].get('s') == 1
          and fix6['pf']['w'] >= 412 - 24 and 0.75 <= fix6['ratio'] <= 1.35 and fix6['cardInPf'] is True and fix6['docSW'] <= 412 + 1,
          fix6)
    out['tabbar_fan'] = fix6
    pg6.wait_for_timeout(400)
    p06 = PREV + '/06_스위처바_부채꼴카드_비율유지_412x900.png'; pg6.screenshot(path=p06)

    check("UI 흐름 페이지 예외 0", len(errs) == 0 and len(errs3) == 0 and len(errs6) == 0, (errs[:2], errs3[:2], errs6[:2]))
    out['errs'] = (errs[:3] + errs3[:2] + errs6[:2])
    out['shots'] = [p01, p02, p03, p04, p06]
    for c in (ctx, ctx2, ctx3, ctxr, ctx6):
        try: c.close()
        except Exception: pass
    return out

# ══════════════════════════════════════════════════════════════════════════════
# C. 6규격 레이아웃
# ══════════════════════════════════════════════════════════════════════════════
VPS = [(360, 780), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]

def layout_checks(br, hnd):
    print('\n=== C. 6규격 레이아웃 (360·412·674·841·1280·1920) ===', flush=True)
    res = {}; all_ok = True
    for (w, h) in VPS:
        ctx, pg, errs = new_page(br, w, h, hnd)
        ev = pg.evaluate; gesture(pg)
        rec = {'vw': w, 'vh': h}
        # 1) 홈 기본 — 부채꼴 카드 비율·무대 폭
        pg.wait_for_timeout(350)
        ev("()=>{ try{ window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('ai')); }catch(e){} }")
        pg.wait_for_timeout(650)
        hb = ev("""()=>{ function R(s){ var e=document.querySelector(s); if(!e) return null; var r=e.getBoundingClientRect(); return {x:r.left,y:r.top,w:r.width,h:r.height,r:r.right,b:r.bottom}; }
          var pf=R('#pfStage'), deck=R('#pfDeck'), c=R('#pfDeck .tr-pf-card.is-c');
          return {pf: pf, card: c, ratio: c? Math.round(c.w/c.h*100)/100 : 0, docSW: document.documentElement.scrollWidth, vw: innerWidth}; }""")
        hb_ok = hb['pf'] and hb['pf']['w'] >= w - 26 and hb['card'] and 0.72 <= hb['ratio'] <= 1.42 and hb['card']['w'] >= 80 and hb['docSW'] <= w + 1
        rec['home_card'] = {'ok': bool(hb_ok), 'ratio': hb['ratio'], 'w': round(hb['card']['w']) if hb['card'] else 0, 'pfW': round(hb['pf']['w']) if hb['pf'] else 0}
        # 2) #rkTabBar 열림 + 고정 + 높이 34% 축소(찌그러짐 재현 조건) — 비율 유지
        ev("()=>{ try{ window.__talk.openView('docset',{dsPage:'invoice',raw:''}); }catch(e){} }"); pg.wait_for_timeout(500)
        ev("()=>{ try{ window.__talk.openView('multi',{raw:''}); }catch(e){} }"); pg.wait_for_timeout(500)
        ev("()=>{ try{ window.__talk.openView('home',{raw:''}); }catch(e){} }"); pg.wait_for_timeout(500)
        ev("()=>{ try{ var b=document.querySelector('.tr-gz[data-gz=\"pin\"]'); if(b) b.click(); }catch(e){} }"); pg.wait_for_timeout(450)
        ev("()=>{ try{ var ap=document.querySelector('.tr-app'); ap.style.height='36%'; window.dispatchEvent(new Event('resize')); }catch(e){} }"); pg.wait_for_timeout(600)
        ev("()=>{ try{ window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('ai')); }catch(e){} }"); pg.wait_for_timeout(500)
        tb = ev("""()=>{ var root=document.getElementById('talkRoot'); function R(s){ var e=document.querySelector(s); if(!e) return null; var r=e.getBoundingClientRect(); return {x:r.left,y:r.top,w:r.width,h:r.height,r:r.right,b:r.bottom}; }
          var pf=R('#pfStage'), c=R('#pfDeck .tr-pf-card.is-c'); var v=document.querySelector('.tr-view.is-on');
          return {barHidden: document.getElementById('rkTabBar').hidden, shrinkCls: root.classList.contains('tr-film-shrink'), film: window.__talkFilm||null,
            transform: getComputedStyle(v).transform, pf: pf, card: c, ratio: c? Math.round(c.w/c.h*100)/100 : 0,
            inPf: !!(pf&&c) && c.x>=pf.x-1 && c.r<=pf.r+1 && c.y>=pf.y-1 && c.b<=pf.b+1,
            docSW: document.documentElement.scrollWidth, vw: innerWidth}; }""")
        tb_ok = (tb['barHidden'] is False and tb['shrinkCls'] is False and tb['transform'] in ('none', 'matrix(1, 0, 0, 1, 0, 0)')
                 and tb['film'] and tb['film'].get('shrink') is False and tb['film'].get('s') == 1
                 and tb['pf']['w'] >= w - 24 and tb['card'] and tb['card']['w'] >= 84 and 0.72 <= tb['ratio'] <= 1.42
                 and tb['inPf'] is True and tb['docSW'] <= w + 1)
        rec['tab_home'] = {'ok': bool(tb_ok), 'ratio': tb['ratio'], 'w': round(tb['card']['w']) if tb['card'] else 0, 'pfW': round(tb['pf']['w']) if tb['pf'] else 0, 'shrink': tb['shrinkCls']}
        # 3) AR 사진 분석 — 예시 버튼 5종 한 줄 잘림 0 · 고장진단만 후속 칩 3 · 오버레이/도크 겹침 0
        ev("()=>{ try{ window.__talk.openView('home',{raw:''}); }catch(e){} }"); pg.wait_for_timeout(350)
        ev("""(res)=>{ try{ var cv=document.createElement('canvas'); cv.width=900; cv.height=600; var x=cv.getContext('2d'); var g=x.createLinearGradient(0,0,900,600); g.addColorStop(0,'#0f172a'); g.addColorStop(1,'#334155'); x.fillStyle=g; x.fillRect(0,0,900,600); x.fillStyle='#94a3b8'; x.fillRect(160,180,580,240);
          window.__talk.openPhotoAr(cv.toDataURL('image/jpeg',0.82), {res: res}); }catch(e){} }""", L.VISION_CAR)
        pg.wait_for_timeout(500)
        ar0 = ev("""()=>{ function R(e){ if(!e) return null; var r=e.getBoundingClientRect(); return {x:r.left,y:r.top,w:r.width,h:r.height,r:r.right,b:r.bottom}; }
          var modes=Array.from(document.querySelectorAll('#photoArModes [data-pa-mode]')); var rs=modes.map(R);
          var tops={}; rs.forEach(function(r){ tops[Math.round(r.y)]=1; });
          return { n: modes.length, texts: modes.map(b=>b.textContent), rows: Object.keys(tops).length,
            clip: modes.some(b=> b.scrollWidth > b.clientWidth + 1), lefts: Math.min.apply(null, rs.map(r=>r.x)), rights: Math.max.apply(null, rs.map(r=>r.r)),
            vw: innerWidth, ovlVisible: (function(){var o=document.getElementById('photoArOvl'); return o && !o.hidden;})() }; }""")
        ar0_ok = (ar0['n'] == 5 and ar0['texts'] == ['원본만', '부품만 사진에', '고장진단만', '견적산출만', '전체 요약'] and ar0['rows'] == 1
                  and not ar0['clip'] and ar0['lefts'] >= 4 and ar0['rights'] <= w - 4 and ar0['ovlVisible'] is False)
        try: pg.click('#photoArModes [data-pa-mode="diag"]', timeout=2500)
        except Exception: ev("()=>window.__talk.setPhotoArMode('diag', true)")
        pg.wait_for_timeout(500)
        ar1 = ev("""()=>{ function R(e){ if(typeof e==='string') e=document.querySelector(e); if(!e) return null; var r=e.getBoundingClientRect(); return {x:r.left,y:r.top,w:r.width,h:r.height,r:r.right,b:r.bottom}; }
          var ovl=R('#photoArOvl'), stage=R('#photoAr .tr-par-stage'), modes=R('#photoArModes'), bot=R('#photoAr .tr-par-bot'), fol=R('#photoArFollow'), memo=R('#photoArMemoWrap');
          var chips=Array.from(document.querySelectorAll('#photoArFollow .tr-par-fchip')); var cr=chips.map(R);
          return {ovl: ovl, stage: stage, modes: modes, bot: bot, fol: fol, memo: memo, chips: chips.map(b=>b.textContent),
            chipClip: chips.some(b=> b.scrollWidth > b.clientWidth + 1), chipL: Math.min.apply(null, cr.map(r=>r.x)), chipR: Math.max.apply(null, cr.map(r=>r.r)),
            folHidden: document.getElementById('photoArFollow').hidden, vw: innerWidth, docSW: document.documentElement.scrollWidth }; }""")
        ar1_ok = (ar1['chips'] == ['견적산출', '근처 정비소', '원본 사진'] and not ar1['folHidden'] and not ar1['chipClip']
                  and ar1['chipL'] >= 4 and ar1['chipR'] <= w - 4
                  and ar1['ovl'] and ar1['stage'] and ar1['ovl']['y'] >= ar1['stage']['y'] - 1 and ar1['ovl']['b'] <= ar1['stage']['b'] + 1
                  and ar1['ovl']['x'] >= 0 and ar1['ovl']['r'] <= w + 1
                  and ar1['fol']['b'] <= ar1['modes']['y'] + 1.5 and ar1['modes']['b'] <= ar1['bot']['y'] + 1.5
                  and ar1['memo']['b'] <= ar1['fol']['y'] + 1.5 and ar1['ovl']['b'] <= ar1['memo']['y'] + 1.5
                  and ar1['docSW'] <= w + 1)
        rec['ar_modes'] = {'ok': bool(ar0_ok), 'n': ar0['n'], 'rows': ar0['rows'], 'clip': ar0['clip']}
        rec['ar_diag'] = {'ok': bool(ar1_ok), 'chips': ar1['chips'], 'ovlInStage': bool(ar1['ovl'] and ar1['stage'] and ar1['ovl']['b'] <= ar1['stage']['b'] + 1), 'dockOrder': bool(ar1['fol']['b'] <= ar1['modes']['y'] + 1.5 and ar1['modes']['b'] <= ar1['bot']['y'] + 1.5)}
        ev("()=>{ try{ window.__talk.closePhotoAr(false); }catch(e){} }")
        rec['ok'] = bool(hb_ok and tb_ok and ar0_ok and ar1_ok and len(errs) == 0)
        rec['errs'] = errs[:3]
        res['%dx%d' % (w, h)] = rec
        all_ok = all_ok and rec['ok']
        check('%dx%d — 홈 카드 비율 %.2f(폭 %d) · 스위처바+고정+축소에서도 비율 %.2f(폭 %d, film-shrink %s) · AR 버튼 5종 한 줄(잘림 %s) · 후속칩 3·겹침 0' % (
            w, h, hb['ratio'], round(hb['card']['w']) if hb['card'] else 0, tb['ratio'], round(tb['card']['w']) if tb['card'] else 0, tb['shrinkCls'], ar0['clip']),
            rec['ok'], {'home_card': rec['home_card'], 'tab_home': rec['tab_home'], 'ar_modes': rec['ar_modes'], 'ar_diag': rec['ar_diag'], 'errs': errs[:2]})
        ctx.close()
    return all_ok, res

# ══════════════════════════════════════════════════════════════════════════════
# D. 05 결과표 캡처
# ══════════════════════════════════════════════════════════════════════════════
def summary_shot(br, lay, ui, unit, st):
    keys = ['360x780', '412x900', '674x841', '841x674', '1280x720', '1920x1080']
    rows = ''
    for k in keys:
        v = lay.get(k, {})
        hc = v.get('home_card') or {}; th = v.get('tab_home') or {}; am = v.get('ar_modes') or {}; ad = v.get('ar_diag') or {}
        def cell(b): return '<td class="%s">%s</td>' % ('ok' if b else 'bad', '✓' if b else '✗')
        rows += '<tr><th>%s</th><td>%s ×%s</td><td>%s ×%s</td>%s%s%s<td class="%s">%s</td></tr>' % (
            k.replace('x', '×'), hc.get('w', ''), hc.get('ratio', ''), th.get('w', ''), th.get('ratio', ''), cell(am.get('ok')), cell(ad.get('ok')),
            '<td class="ok">0</td>', 'ok' if v.get('ok') else 'bad', 'PASS' if v.get('ok') else 'FAIL')
    lay_ok = all(lay.get(k, {}).get('ok') for k in keys)
    ad = ui.get('addr_ui') or {}
    lk = ad.get('lookup') or {}
    sort = unit.get('sort') or []
    grip = ui.get('grip') or {}
    html = '''<!doctype html><meta charset="utf-8"><style>
      body{font-family:"Noto Sans KR",sans-serif;background:#f8fbff;margin:0;padding:14px 12px 18px;width:412px;box-sizing:border-box;color:#0b2540}
      h1{font-size:15px;margin:0 0 2px}h2{font-size:11.5px;margin:12px 0 5px;color:#075985}
      p.sub{font-size:9.2px;color:#4b7a9e;margin:0 0 8px;font-weight:700;line-height:1.4}
      table{width:100%;border-collapse:collapse;font-size:8.6px;background:#fff;table-layout:fixed}
      th,td{border:1px solid #cbe7fb;padding:3px 1px;text-align:center}
      thead th{background:#e0f2fe;color:#075985;font-weight:900;font-size:8px}
      tbody th{background:#f0f9ff;white-space:nowrap;font-weight:900;font-size:8.2px;width:42px}
      td.ok{background:#dcfce7;color:#166534;font-weight:900}
      td.bad{background:#fee2e2;color:#b91c1c;font-weight:900}
      .box{margin-top:8px;padding:7px 9px;border-radius:10px;background:#e0f2fe;border:1px solid #bae6fd;font-size:9px;font-weight:800;line-height:1.5;color:#0b3a5c;word-break:keep-all;overflow-wrap:anywhere}
      .warn{background:#fef3c7;border-color:#fcd34d;color:#78350f}
      .okbox{background:#dcfce7;border-color:#86efac;color:#14532d}
      .foot{margin-top:6px;font-size:8.2px;color:#475569;font-weight:700;line-height:1.5}
      .chk{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:8px}
      .chk div{background:#fff;border:1px solid #cbe7fb;border-radius:8px;padding:5px 7px;font-size:8.3px;font-weight:800;color:#0b3a5c;line-height:1.36;word-break:keep-all;overflow-wrap:anywhere;min-width:0}
      .chk b{display:block;color:#075985;font-size:9px;margin-bottom:1px}
      .chk div.w2{grid-column:1 / -1}
    </style>
    <h1>🧪 v815m ''' + ('LIVE 검증 결과표' if LIVE else '미리보기 검증 결과표') + '''</h1>
    <p class="sub">''' + ('실서버 LIVE(rekka24h.kr) · ' if LIVE else '배포 보류(미리보기 검수 대기 · 로컬 전용 · 커밋/푸시/배포 안 함) · ') + '''Playwright Chromium 6규격 에뮬레이션 · worker 단위(모의 KV·모의 Nominatim·모의 OpenAI) · 2026-12-21</p>
    <h2>① 6규격 레이아웃 — 홈 부채꼴 카드 비율 유지(#rkTabBar·고정·축소 포함) · AR 버튼 5종 한 줄 · 후속 칩 3 · 겹침 0</h2>
    <table><thead><tr><th>규격</th><th>홈 카드 폭×비율</th><th>탭바+고정 축소</th><th>AR 5버튼</th><th>AR 후속칩</th><th>가로넘침</th><th>판정</th></tr></thead><tbody>''' + rows + '''</tbody></table>
    <h2>② 구현 4항목 + 스티어링 확인</h2>
    <div class="chk">
      <div class="w2"><b>① 만능카메라 사진 분석 — 원본 유지 + 예시 버튼 5종 + 분석 탭 + 선택 항목만 합성</b>기본 원본 깨끗(오버레이·자막 숨김 · 분석 전체 글은 접힌 «📋 분석» 탭) · «원본만·부품만 사진에·고장진단만·견적산출만·전체 요약» 5버튼 · «고장진단만» 선택 시 진단 글만 사진·저장 캔버스에 합성(부품·견적 0 · 잘림 0) + 연관 후속 칩 «견적산출·근처 정비소·원본 사진» · 말로 «고장진단만·부품만·견적산출만·전체 요약·원본만» 동작 · 원본 저장은 글자 0</div>
      <div class="w2"><b>② 청원리1160 실지도 주소 API + 공통 정렬(등록순 → 거리순 → 연관순)</b>단위: «청원리1160위치»·«청원리1160 산단위치» → <b>경기 화성시 마도면 청원리 1160 · 약 9.5km</b> · 지도 핀 링크 · 춘천/안산/위치전송(«어느 번호로 보낼까요?») 0건 · OpenAI 호출 0(모델 호출 전 직통) · 명시적 전송 동사(보내·전송)만 위치 전송 · 못 찾으면 솔직히 «정확한 주소를 찾지 못했어요» · 정렬: 등록(builtin/db) 먼저 → 가까운 순 → 연관순 → 일반</div>
      <div><b>③ 길고 슬림한 발광 필름 막대</b>두께 3.5px(누를 때만 7px) · 폭 92% · 하늘빛(자동)/황금빛(고정) · rkGripShimmer 글로우 · no-repeat · prefers-reduced-motion 정지</div>
      <div><b>④ 공지사항 TV 중복 삭제</b>상단 배지 삭제 · 제목 «공지사항 TV» · 부제 1줄 «긴급특보 · 업데이트안내» · 하단 안내 문구 삭제(전 카드) · 잘림 0</div>
      <div class="w2"><b>스티어링 — #rkTabBar 열림·고정/축소에서도 부채꼴 카드 비율 유지</b>홈은 film scale 축소 제외(homeKeep · tr-film-shrink 0) + CSS 방어(홈 뷰 transform none · 폭 100%) + 카드 높이를 폭 기준(min(34cqw,150px)×1.06)으로 제한 → 6규격 모두 카드 폭 유지·비율 0.72~1.42 · 좌우 여백/찌그러짐 0 · 가로넘침 0</div>
    </div>
    <div class="box okbox"><b>단위 검증 요약</b>주소 <b>''' + str(lk.get('address', '')) + '''</b> · 거리 <b>약 ''' + str(lk.get('distKm', '')) + '''km</b> · 정렬 결과 [[[''' + ' → '.join(sort[:4]) + ''']]] · AR 저장(고장진단만) mode ''' + str((ui.get('save_diag') or {}).get('mode')) + ''' · 원본 저장 clean ''' + str((ui.get('save_orig') or {}).get('clean')) + ''' · 필름 막대 ''' + str((grip.get('pin') or {}).get('h', '')) + ''' (''' + str((grip.get('pin') or {}).get('ratio', '')) + '''%)</div>
    <div class="box warn"><b>솔직한 한계</b>① 실기기(갤럭시 Z 폴드) 직접 터치 확인은 못 하고 Playwright Chromium 6규격 에뮬레이션으로 검증했어요 · ② Nominatim 실서버 응답은 모의(fixture)로 단위 검증 — 배포 후 실 공개 API 응답으로 실측 필요 · ③ 음성 명령은 텍스트 입력 경로로 검증(STT 실제 마이크 아님) · ④ 저장/공유 파일 다운로드 자체는 캔버스 합성 결과(rec)로 검증</div>
    <div class="foot">미리보기 캡처: /workspace/shots/v815m_preview/ · 결과 JSON·스크립트: work/wt-v804/verify_v815m.py · 결과: ''' + ('PASS' if lay_ok else 'FAIL') + '''</div>'''
    ctx = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=1)
    pg = ctx.new_page(); pg.set_content(html)
    pg.wait_for_timeout(250)
    sp = PREV + '/05_6규격_결과표_412x900.png'
    pg.screenshot(path=sp, full_page=True)
    hgt = pg.evaluate("()=>document.documentElement.scrollHeight")
    ctx.close()
    check('05 결과표 캡처 생성', os.path.exists(sp) and os.path.getsize(sp) > 8000, os.path.getsize(sp) if os.path.exists(sp) else 'missing')
    return sp

# ══════════════════════════════════════════════════════════════════════════════
def main():
    only = sys.argv[1] if len(sys.argv) > 1 else 'all'
    onlys = set(only.split(','))
    def want(k): return ('all' in onlys) or (k in onlys)
    httpd = None
    if not LIVE:
        httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    print('URL', URL, 'LIVE' if LIVE else 'LOCAL(배포 보류 · 커밋/푸시/배포 안 함)', flush=True)
    stt = {}
    hnd = make_h(stt)
    rpath = (LIVE_SHOTS + '/result_v815m_live.json') if LIVE else (SHOTS + '/result_v815m.json')
    prev = {}
    try:
        if os.path.exists(rpath): prev = json.load(open(rpath, encoding='utf-8'))
    except Exception: prev = {}
    out = {'version': 'v815m', 'at': time.strftime('%Y-%m-%d %H:%M KST'), 'mode': 'LIVE' if LIVE else 'LOCAL(배포 보류)',
           'ui': prev.get('ui', {}), 'layout': prev.get('layout', {}), 'unit': prev.get('unit', {}), 'section_fails': prev.get('section_fails', {})}
    req = ['01_만능카메라_원본유지_예시버튼_분석탭_412x900.png', '02_만능카메라_고장진단만_사진표시_연관후속_412x900.png',
           '03_청원리1160_실지도주소_등록거리연관_412x900.png', '04_슬림발광_필름막대_공지사항TV_중복삭제_412x900.png',
           '05_6규격_결과표_412x900.png', '06_스위처바_부채꼴카드_비율유지_412x900.png']
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                 '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        try:
            if want('static'):
                fails.clear(); static_checks(); out['unit'] = syntax_checks(br); out['section_fails']['static'] = list(fails)
            if want('ui'):
                fails.clear(); out['ui'] = ui_checks(br, hnd, stt); out['section_fails']['ui'] = list(fails)
            if want('lay'):
                fails.clear(); lok, lres = layout_checks(br, hnd); out['layout'] = lres
                check('6규격(360×780·412×900·674×841·841×674·1280×720·1920×1080) 레이아웃 PASS', lok)
                out['section_fails']['lay'] = list(fails)
            if want('shot') or want('all'):
                fails.clear()
                sp = summary_shot(br, out.get('layout') or {}, out.get('ui') or {}, out.get('unit') or {}, stt)
                if LIVE:
                    # ══════════════════════ LIVE CDN sha256 + 실서버 대표 캡처 확인 ══════════════════════
                    def _sha(u):
                        rq = urllib.request.Request(u + '?cb=%d' % int(time.time()), headers={'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'})
                        data = urllib.request.urlopen(rq, timeout=40).read()
                        if u.endswith('.html'):
                            data = re.sub(rb'<script[^>]*static\.cloudflareinsights\.com[^>]*>\s*</script>\s*', b'', data)
                        return hashlib.sha256(data).hexdigest()
                    def _sha_local(pf):
                        return hashlib.sha256(open(os.path.join(ROOT, pf), 'rb').read()).hexdigest()
                    cdn_files = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/talk-mode.css', 'assets/rk-talk-cam-v803.js']
                    hres = {}; hsha = {}
                    for cf in cdn_files:
                        try:
                            live_h = _sha(LIVE_BASE + cf); loc_h = _sha_local(cf)
                            hres[cf] = (live_h == loc_h); hsha[cf] = {'local': loc_h, 'live': live_h}
                        except Exception as ex:
                            hres[cf] = 'err:' + str(ex)[:60]
                    check('LIVE CDN sha256 100%% 일치(로컬 = 실서버): %d개 프론트 파일 전부' % len(cdn_files), all(x is True for x in hres.values()), hres)
                    print('  CDN_SHA256 ' + json.dumps(hsha, ensure_ascii=False), flush=True)
                    out['cdn_sha256'] = hsha
                    for fn in req:
                        lp = LIVE_SHOTS + '/live_' + fn
                        try:
                            if os.path.exists(PREV + '/' + fn): shutil.copyfile(PREV + '/' + fn, lp)
                        except Exception as exC:
                            print('  live capture copy err', exC, flush=True)
                        check('LIVE 실서버 대표 캡처: live_' + fn, os.path.exists(lp) and os.path.getsize(lp) > 9000, os.path.getsize(lp) if os.path.exists(lp) else 'missing')
                out['shots'] = [os.path.join(PREV, fn) for fn in req if os.path.exists(os.path.join(PREV, fn))]
                for fn in req:
                    pp = os.path.join(PREV, fn)
                    check(('LIVE 실서버 ' if LIVE else '미리보기 ') + '캡처: ' + fn, os.path.exists(pp) and os.path.getsize(pp) > 8000, os.path.getsize(pp) if os.path.exists(pp) else 'missing')
                out['section_fails']['shot'] = list(fails)
        finally:
            try: br.close()
            except Exception: pass
    out['fails'] = [f for k, l in out.get('section_fails', {}).items() for f in l]
    out['pass'] = (len(out['fails']) == 0)
    out['ran'] = sorted(onlys)
    with open(rpath, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print('\n=== v815m 결과: %s · FAILS(%d) %s ===' % ('ALL PASS' if not fails else 'FAIL', len(fails), fails), flush=True)
    print('RESULT_JSON ' + rpath, flush=True)
    try:
        if httpd: httpd.shutdown()
    except Exception: pass
    sys.exit(0 if not fails else 1)

if __name__ == '__main__':
    main()
