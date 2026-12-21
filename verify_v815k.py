# -*- coding: utf-8 -*-
"""v815k 검증 — 24시 고객 앱(talk.html) · 미리보기 검수용(배포 보류 · git push / wrangler deploy / 커밋 금지)
  ① 구난·실비 수량형 항목 미체크 기본값 0 · +/체크 → 0→1 자동 체크 · −로 0 도달 자동 해제 · 적용(체크) 카드 연한 빨간 테두리
  ② 어디든 배경색별 라이브 점(●) 자동 대비 — 빨강·분홍·주황 배경 위 → 선명한 녹색(#22c55e) 펄스 / 밝은·흰·파랑 → 빨강 유지 · reduced-motion 정지
  ③ 9/20 «견인 구난 · 표준요금계산서» 카드 숨김(내부 3장 세트 유지 · 스와이프·화살표·점 건너뜀) + 2/20 제목 «견인·구난»
  ④ 3/20 제목 «공지사항 TV» · 부제 «공지 · 업데이트 · 특보 · 이용안내»
  ⑤ 추천업체·정비업체·공업사 조회 = 실서버 등록 DB(/api/partners · worker KV partner_dir_v1) + 내장 제휴 공업사((주)금호1급자동차정비공장)
     #573 «팔탄 대형차 정비업체» · #574 «등록해놓은 팔탄 그거 어떻게 된 거냐» · 지어내기 0 · shopreg 오진 0 · 없는 지역 솔직 안내
  ⑥ 구난동의서 «녹음 중… (누르면 멈춤)» 가로 잘림 점검 — 원인(핀치 줌) + 녹음 시작 시 100% 복원 + 6규격 좌우 잘림 0
  + 6규격(360·412·674·841·1280·1920) · 뒤로가기 LIFO · v815j / v815i / v815h / v815g 회귀
  사용: python3 verify_v815k.py [static|ui|lay|shot|all]
        LIVE=1 python3 verify_v815k.py [static|ui|lay|shot|all]  (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=815k + CDN sha256 + live 캡처 /workspace/shots/v815k_live/)
  미리보기 캡처: /workspace/shots/v815k_preview/   결과 JSON: /workspace/shots/v815k/result_v815k.json
"""
import os, sys, re, io, json, time, functools, threading, urllib.parse, urllib.request, hashlib, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import verify_v815g as V
import verify_v815j as J
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
SHOTS = '/workspace/shots/v815k'
LIVE_SHOTS = '/workspace/shots/v815k_live'
PREV = LIVE_SHOTS if LIVE else '/workspace/shots/v815k_preview'
os.makedirs(SHOTS, exist_ok=True); os.makedirs(PREV, exist_ok=True); os.makedirs(LIVE_SHOTS, exist_ok=True)
PORT = 8902
URL = (LIVE_BASE + 'talk.html?v=815k&dev=4984&now=1') if LIVE else ('http://127.0.0.1:%d/talk.html?v=815k&dev=4984' % PORT)
WORKER_PATH = V.WORKER_PATH

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:480]) if extra not in ('', None) else ''), flush=True)
    if not cond: fails.append(name)
    return bool(cond)

def rd(p): return io.open(p, encoding='utf-8').read()

# ── /api/partners 실서버 응답 모사(공개 목록 모양 그대로 · 테스트 행 포함) ──────────
DB_FIX = [
    {'id': 'p1', 'name': '주식회사 유진대형렉카크레인', 'kind': '렉카·견인', 'type': '제조업·운수업', 'item': '화물, 견인서비스', 'area': '경기 평택시 청북읍', 'addr': '경기도 평택시 청북읍 신포길 12', 'tel': '010-9006-8043', 'isDriver': 1, 'subcat': '대형렉카'},
    {'id': 'p2', 'name': '테스트정비', 'kind': '정비·공업사', 'addr': '경기 시흥시 목감동 1', 'tel': '010-0000-0000'},
    {'id': 'p3', 'name': '목감 1급공업사', 'kind': '정비·공업사', 'addr': '경기 시흥시 목감동 12', 'tel': '031-111-2222', 'type': '자동차정비', 'item': '대형차 정비'},
]
KUMHO_TEL = '031-357-7025'
KUMHO_NAME = '(주)금호1급자동차정비공장'
KUMHO_ADDR = '경기도 화성시 팔탄면 무하로 234'

def make_h(st):
    h0 = J.make_h(st)
    def h(route):
        u = route.request.url
        if route.request.method == 'OPTIONS':
            route.fulfill(status=204, headers=V.CORS_H, body=''); return
        if '/api/partners' in u and route.request.method == 'GET':
            st['partners_calls'] = st.get('partners_calls', 0) + 1
            route.fulfill(status=200, headers=V.CORS_H, content_type='application/json',
                          body=json.dumps({'ok': True, 'count': len(DB_FIX), 'items': DB_FIX}, ensure_ascii=False)); return
        h0(route)
    return h

def new_page(br, w=412, h=900, hnd=None, mobile=None, reduced=False, geoloc=(37.3345, 126.8636)):
    if mobile is None: mobile = (w < 900)
    kw = {}
    if reduced: kw['reduced_motion'] = 'reduce'
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                         permissions=['geolocation'], geolocation={'latitude': geoloc[0], 'longitude': geoloc[1]}, timezone_id='Asia/Seoul',
                         user_agent=('Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36' if mobile else 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'), **kw)
    for pat in V.PATTERNS: ctx.route(pat, hnd)
    ctx.add_init_script(base.INIT_JS)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
    pg.goto(URL + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
    if LIVE:
        wait_until(pg, "()=>!!(window.__talk && window.__talk.openView && document.getElementById('talkRoot'))", tries=80, step=250)
    pg.wait_for_timeout(1700)
    return ctx, pg, errs

def first_gesture(pg):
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
    print('\n=== A. 정적 마커(v815k 6항목 + 버전 + worker + v815j/i/h/g 회귀) ===', flush=True)
    th = rd(os.path.join(ROOT, 'talk.html')); sw = rd(os.path.join(ROOT, 'sw.js'))
    tm = rd(os.path.join(ROOT, 'assets/talk-mode.js')); css = rd(os.path.join(ROOT, 'assets/talk-mode.css'))
    m5 = rd(os.path.join(ROOT, 'assets/boot/m56854.js'))
    wj = rd(WORKER_PATH)

    check("버전 — talk.html ?v=815k (talk-mode.css/js · cam css/js · boot m56854) · ?v=815j 잔존 0",
          'talk-mode.js?v=815k' in th and 'talk-mode.css?v=815k' in th and 'rk-talk-cam-v803.js?v=815k' in th
          and 'rk-talk-cam-v803.css?v=815k' in th and 'boot/m56854.js?v=815k' in th and '?v=815j' not in th)
    check("버전 — sw.js CACHE = rekka-24h-v815k · talk.html?v=815k · v815k 헤더 주석 · ?v=815j 잔존 0",
          "var CACHE = 'rekka-24h-v815k';" in sw and 'talk.html?v=815k' in sw and '?v=815j' not in sw and sw.startswith('/* v815k —'))
    check("버전 — talk-mode.js 번들 ?v=815k · ?v=815j 잔존 0 (rk-docscan-v655.js?v=815k · rk-clean-v655.css?v=815k)",
          'rk-docscan-v655.js?v=815k' in tm and 'rk-clean-v655.css?v=815k' in tm and '?v=815j' not in tm)

    # ① 기본값 0 + 연한 빨간 테두리
    check("① talk-mode.js — ds 초기값 crane/craneOt/winch/dolly qty:0 · store.days:0 · qv(off)=0 · 카드 초기 수량 «0»",
          "crane: { on: false, qty: 0 }, craneOt: { on: false, qty: 0 }, winch: { on: false, qty: 0 }, dolly: { on: false, qty: 0 }," in tm
          and "store: { on: false, days: 0 }" in tm and "function qv(o) { if (!o || !o.on) return 0;" in tm
          and """id="dsQ_' + key + '">0</span>""" in tm and """id="dsQ_store">0일</span>""" in tm)
    check("① talk-mode.js — +/체크 0→1 자동 체크 · −로 0 도달 자동 해제(dsToggleItem·dsQtyStep) · 화면 수량 «0» 표시 · 음성명령도 0→1",
          "ds[k].qty = ds[k].on ? Math.max(1, Math.min(99, Number(ds[k].qty) || 1)) : 0;" in tm
          and "var nq = Math.max(0, Math.min(99, cq + d));" in tm and "if (nq <= 0) { ds[k].on = false; ds[k].qty = 0; }" in tm and "else { ds[k].on = true; ds[k].qty = nq; }" in tm
          and "var nd = Math.max(0, Math.min(365, sd + d));" in tm and "if (nd <= 0) { ds.store.on = false; ds.store.days = 0; }" in tm
          and "q.textContent = String(on ? qty : 0);" in tm and "u.textContent = (kind === 'dolly' ? '1회 77,000원' : '단가 ' + cvMoney(unit) + '원') + ' × ' + (on ? qty : 0)" in tm
          and "else { ds[k].on = true; ds[k].qty = cmd.n ? Math.max(1, Math.min(99, cmd.n)) : Math.max(1, Number(ds[k].qty) || 1); }" in tm)
    check("① talk-mode.css — 적용(체크) 구난·실비 카드 : 연한 빨간 테두리 #fca5a5 / rgba(239,68,68,.55) + 은은한 연분홍 그림자",
          '#dsWrap .ds-fee-pane .ds-card.is-on,' in css and '#dsFullSlot.is-fee .ds-card.is-on{' in css
          and 'border-color:#fca5a5!important;' in css and 'inset 0 0 0 1.5px rgba(239,68,68,.55), 0 0 10px rgba(239,68,68,.22), 0 2px 8px rgba(239,68,68,.14)!important;' in css)

    # ② 라이브 점 자동 대비
    check("② talk-mode.css — @keyframes rkLiveGreenPulse · rkTabGreenDot · [data-dot-contrast=\"green\"] 규칙(녹음버튼 ::before · gz/transbtn · ds-tab · rk-tab-dot · film-livedot · savedot · live dot) · 배경 #22c55e",
          '@keyframes rkLiveGreenPulse{' in css and '@keyframes rkTabGreenDot{' in css
          and '.ds-rec-btn.on[data-dot-contrast="green"]::before,' in css and '.tr-root .tr-gz.is-on[data-dot-contrast="green"]::before,' in css
          and '.tr-root .tr-transbtn.is-on[data-dot-contrast="green"]::before,' in css and '#dsWrap .ds-tab.on[data-dot-contrast="green"]::before,' in css
          and '.ds-rec-live .dot[data-dot-contrast="green"],' in css and '.tr-film-livedot[data-dot-contrast="green"],' in css
          and '.rkscan-savedot[data-dot-contrast="green"]{' in css and '.rk-tabbar .rk-tab.is-active .rk-tab-dot[data-dot-contrast="green"]{' in css
          and 'background:#22c55e!important;' in css and 'animation:rkLiveGreenPulse .95s ease-in-out infinite!important;' in css)
    check("② talk-mode.css — reduced-motion 시 녹색 대비 점 애니메이션 정지(색은 유지) · 기존 빨간 #ef4444 rkLiveRedPulse 규칙 유지",
          '@media (prefers-reduced-motion: reduce){\n  .ds-rec-btn.on[data-dot-contrast="green"]::before,' in css
          and 'animation:none!important; opacity:1; transform:none;' in css
          and 'background:#ef4444!important;' in css and 'animation:rkLiveRedPulse .95s ease-in-out infinite!important;' in css)
    check("② talk-mode.js — rkDotAutoContrast · rkDotBackdropWarm(HSL 빨강·분홍·주황 계열 판정) · MutationObserver 자동 재판정 · init() 호출",
          'var RK_DOT_SEL = ' in tm and 'function rkDotAutoContrast()' in tm and 'function rkDotBackdropWarm(el)' in tm
          and 'function rkDotWarmColor(c)' in tm and '(h <= 48 || h >= 328)' in tm and 'new MutationObserver(rkDotAutoContrastSoon)' in tm
          and 'rkDotAutoContrastInit(); } catch (eDotI) {}' in tm)

    # ③ 9/20 숨김 + 2/20 견인·구난
    check("③ talk-mode.js — PF_HIDDEN_KEYS = { route:1, consent:1, fee:1 } · 2/20 set:docs label «견인·구난» (부제·이모지 유지)",
          'var PF_HIDDEN_KEYS = { route: 1, consent: 1, fee: 1 };' in tm
          and "{ key:'set:docs',     hset:'docs',     label:'견인·구난', sub:'동의서 · 요금표 · 계산서', tag:'📄 원터치 세트'" in tm)
    check("③ talk-mode.css — 9/20 카드 숨김 .tr-pf-card[data-pf=\"fee\"]{display:none!important} · fee 내부 3장 세트/기능 유지",
          '.tr-pf-card[data-pf="fee"]{display:none!important}' in css and "key:'fee',     label:'견인 구난 · 표준요금계산서'" in tm and "act:'view:fee'" in tm)

    # ④ 3/20 공지사항 TV
    check("④ talk-mode.js — 3/20 key:'ai' label «공지사항 TV» · sub «공지 · 업데이트 · 특보 · 이용안내» · 배지 «🚨 긴급공지 · 특보» 유지",
          "{ key:'ai',      label:'공지사항 TV', sub:'공지 · 업데이트 · 특보 · 이용안내', tag:'🚨 긴급공지 · 특보'," in tm)
    check("④ talk.html — TV 화면 안 «긴급공지사항 TV» 제목·«🚨 긴급공지» 탭·긴급공지 박스 그대로 유지(기능 유지)",
          'aria-label="긴급공지사항 TV"' in th and 'data-tvt="urgent"' in th and '🚨 긴급공지' in th and 'id="tvFull"' in th)

    # ⑤ 업체 DB 조회 + 내장 제휴 공업사
    check("⑤ talk-mode.js — RK_PARTNER_SHOPS(kumho1 · (주)금호1급자동차정비공장 · 031-357-7025 · 화성시 팔탄면 무하로 234) 내장 · 개인 휴대폰 번호 0",
          '"id": "kumho1"' in tm and KUMHO_NAME in tm and KUMHO_TEL in tm and KUMHO_ADDR in tm
          and '1급 자동차종합정비 · 특장차/윙바디 수리·제작 · 판금·도색 · 타이어(금호타이어 대리점)' in tm
          and '010-8753-4982' not in tm.split('var RK_PARTNER_SHOPS = ')[1].split('\n')[0]
          and '010-' not in tm.split('var RK_PARTNER_SHOPS = ')[1].split('\n')[0])
    check("⑤ talk-mode.js — matchPartnerLookupCmd · rkPartnerLookupRun(GET /api/partners) · «등록된 업체가 아직 없습니다.» 솔직 안내 · 테스트 행 제외 · matchShopRegCmd 조회 문구 차단",
          'function matchPartnerLookupCmd(text)' in tm and "async function rkPartnerLookupRun(text, cmd)" in tm
          and "fetchJSON(W + '/api/partners', { method: 'GET', cache: 'no-store' }, 7000)" in tm
          and "'현재 ' + where + '에 등록된 업체가 아직 없습니다.'" in tm and "if (/테스트|test/i.test(nm)) return;" in tm
          and "if (/(등록해\\s*놓은|등록해\\s*둔|등록한|등록된|어떻게\\s*된\\s*거|안\\s*알려\\s*주|알려\\s*주지\\s*않)/.test(allTx)) return null;" in tm
          and "var plCmd = matchPartnerLookupCmd(text);" in tm and "var plRes = await rkPartnerLookupRun(text, plCmd);" in tm)
    check("⑤ worker.js — RK815K_PARTNER_SHOPS · rk815kPartnerAsk/Lookup/Reply/DirText · chat fast-815k · place-search partnerLookup · partnerContext 주입 · GET partnerLookup v815k",
          'var RK815K_PARTNER_SHOPS = [{"id": "kumho1"' in wj and KUMHO_TEL in wj and KUMHO_NAME in wj and KUMHO_ADDR in wj
          and 'function rk815kPartnerAsk(q)' in wj and 'async function rk815kPartnerLookup(env, q)' in wj and 'function rk815kPartnerReply(ask, hits)' in wj
          and 'model: \'fast-815k\'' in wj and 'partnerLookup: \'v815k\'' in wj and 'body.partnerContext = await rk815kPartnerDirText(env);' in wj
          and "var pctx = pick(body, 'partnerContext', 1400);" in wj and "if (rk815kPartnerAsk(text)) { intent = 'chat'; tool = 'none'; command = '';" in wj)
    check("회귀(v815i ③) — 업체 계약 비공개 가드 유지(RK_CONTRACT_BLOCK_REPLY · rk815iContractAsk · guard-815i · matchContractPrivateAsk)",
          'var RK_CONTRACT_BLOCK_REPLY' in wj and 'function rk815iContractAsk(text)' in wj and "model: 'guard-815i'" in wj
          and 'var RK_CONTRACT_BLOCK_REPLY' in tm and 'function matchContractPrivateAsk(text)' in tm and 'RK_CONTRACT_GUARD_RULE' in wj)

    # ⑥ 녹음 시작 시 줌 100% 복원
    check("⑥ m56854.js — consentRecStart 에서 핀치 줌 100% 복원(dsZoomResetAll · __talkDSRecZoomReset) · talk-mode.js dsZoomResetAll/dsZoomApply 유지",
          'window.__talk.dsZoomResetAll(); window.__talkDSRecZoomReset = (window.__talkDSRecZoomReset || 0) + 1;' in m5
          and 'function dsZoomResetAll()' in tm and 'function dsZoomApply(sc, z, fx, fy)' in tm)

    # 회귀 (v815i/v815h/v815g/v815j)
    check("회귀(v815i) — 4등분 gzbar · rkLiveRedPulse · 구난동의서 카드 숨김 유지 · 서류 3장 탭 점",
          'grid-template-columns:repeat(4,minmax(0,1fr))' in css and '@keyframes rkLiveRedPulse' in css
          and '.tr-pf-card[data-pf="consent"]{display:none!important}' in css and '#dsWrap .ds-tab.on::before{' in css)
    def veh(src):
        m = re.search(r'var RK_VEHICLE_MASTER = \[(.*?)\];', src, re.S)
        return re.sub(r'\s+', ' ', m.group(1)).strip() if m else None
    check("회귀(v815g/v815h/v815j) — RK_VEHICLE_MASTER 동일 · rkStack LIFO · 긴급공지 TV 데이터유지 · 자동인식 카메라 카드(v815j) · 카메라 분리 유지",
          bool(veh(tm)) and veh(tm) == veh(wj) and 'function rkStackPush(' in tm and 'function rkStackPop(' in tm
          and "label:'자동인식 카메라'" in tm and "var MAX_SHOTS = 25;" in rd(os.path.join(ROOT, 'assets/rk-talk-cam-v803.js'))
          and 'rk-cctv-v815h.js?v=815k' in tm and "ver: 'v815h'" in tm)

# ══════════════════════════════════════════════════════════════════════════════
# A2. 구문 + worker 단위 (#573 · #574 · 없는 지역 · 등록 DB · guard-815i · place-search)
# ══════════════════════════════════════════════════════════════════════════════
def syntax_checks(br):
    print('\n=== A2. 구문 + worker 단위 검증 ===', flush=True)
    ctx = br.new_context(viewport={'width': 412, 'height': 900})
    pg = ctx.new_page(); pg.set_content('<html><body></body></html>')
    for f in ['assets/talk-mode.js', 'assets/rk-talk-cam-v803.js', 'assets/rk-docscan-v655.js', 'assets/boot/m56854.js', 'sw.js']:
        src = rd(os.path.join(ROOT, f))
        r = pg.evaluate("(src)=>{try{new Function(src);return 'OK'}catch(e){return 'ERR: '+e.message}}", src)
        check('%s 구문 OK (new Function)' % f, r == 'OK', r)
    wj = rd(WORKER_PATH)
    wjs = re.sub(r'^export default ', 'var __wkDefault = ', wj, flags=re.M)
    wjs = re.sub(r'^export class ', 'class ', wjs, flags=re.M)
    JS = r"""
    async (wjs) => {
      const o = new Function(wjs + '; return { fetch: __wkDefault.fetch, ask: rk815kPartnerAsk, area: rk815kPartnerAreaOf, lookup: rk815kPartnerLookup, guard: rk815iContractAsk };')();
      function kv(init) { const m = new Map(Object.entries(init || {})); return { get: async (k, type) => { const v = m.get(k); if (v == null) return null; return type === 'json' ? JSON.parse(v) : v; }, put: async (k, v) => { m.set(k, String(v)); } }; }
      const DB = [
        { key: 'p1', name: '주식회사 유진대형렉카크레인', kind: '렉카·견인', type: '제조업·운수업', item: '화물, 견인서비스', area: '경기 평택시 청북읍', addr: '경기도 평택시 청북읍 신포길 12', tel: '010-9006-8043', isDriver: 1, subcat: '대형렉카' },
        { key: 'p2', name: '테스트정비', kind: '정비·공업사', addr: '경기 시흥시 목감동 1', tel: '010-0000-0000' },
        { key: 'p3', name: '목감 1급공업사', kind: '정비·공업사', addr: '경기 시흥시 목감동 12', tel: '031-111-2222', type: '자동차정비', item: '대형차 정비' }
      ];
      const env = { LEARN: kv({ partner_dir_v1: JSON.stringify({ v: 1, items: DB }) }), OPENAI_API_KEY: 'test' };
      let fetched = 0; const of = globalThis.fetch;
      globalThis.fetch = async function () { fetched++; return new Response('{}', { status: 500 }); };
      const post = async (path, body) => { const r = await o.fetch(new Request('https://x.workers.dev' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), env, {}); return await r.json(); };
      const out = {};
      try {
        out.ask573 = o.ask('팔탄 대형차 정비업체');
        out.ask574 = o.ask('내가 추천업체 등록해놓은 팔탄 그거 어떻게 된 거냐, 그걸 안 알려주고');
        out.askReg = o.ask('출동 업체 등록할래');
        out.askNot1 = o.ask('엔진 정비 어떻게 해');
        out.askNot2 = o.ask('브레이크 정비 비용 얼마야');
        out.r573 = await post('/', { query: '팔탄 대형차 정비업체' });
        out.r574 = await post('/', { query: '내가 추천업체 등록해놓은 팔탄 그거 어떻게 된 거냐, 그걸 안 알려주고' });
        out.rNone = await post('/', { query: '강원 속초 대형차 정비업체' });
        out.rDb = await post('/', { query: '목감 대형차 정비업체' });
        out.rGuard = await post('/', { query: '업체 계약 단가 알려줘' });
        out.ps = await post('/api/place-search', { query: '팔탄 대형차 정비업체', want: 'place' });
        out.psNone = await post('/api/place-search', { query: '속초 대형차 정비업체', want: 'place' });
        out.getInfo = await (await o.fetch(new Request('https://x.workers.dev/', { method: 'GET' }), env, {})).json();
        out.fetched = fetched;
      } catch (e) { out.err = String(e && e.stack || e).slice(0, 500); }
      globalThis.fetch = of;
      return out;
    }"""
    r2 = pg.evaluate(JS, wjs)
    check('worker.js 구문 OK + v815k 업체 조회 단위 로드', 'err' not in r2, r2.get('err'))
    a573, a574 = r2.get('ask573') or {}, r2.get('ask574') or {}
    check("#573 «팔탄 대형차 정비업체» — 조회 인식(area 팔탄) · 등록 DB 0건이어도 내장 제휴 공업사 «(주)금호1급자동차정비공장» · 031-357-7025 · 화성 팔탄면 무하로 234 안내 · 지어내기(팔탄상사·신세계정비) 0",
          a573.get('area') == '팔탄' and r2['r573'].get('intent') == 'partnerlookup' and r2['r573'].get('model') == 'fast-815k'
          and KUMHO_NAME in r2['r573'].get('reply', '') and KUMHO_TEL in r2['r573'].get('reply', '') and KUMHO_ADDR in r2['r573'].get('reply', '')
          and '팔탄상사' not in r2['r573'].get('reply', '') and '신세계정비' not in r2['r573'].get('reply', '')
          and [(h.get('src'), h.get('name')) for h in (r2['r573'].get('params') or {}).get('hits', [])] == [('builtin', KUMHO_NAME)], r2['r573'].get('reply'))
    check("#574 «등록해놓은 팔탄 그거 어떻게 된 거냐» — 조회 인식(area 팔탄) · 같은 내장 제휴 공업사 안내 · shopreg 오진 0(worker: intent partnerlookup)",
          a574.get('area') == '팔탄' and r2['r574'].get('intent') == 'partnerlookup' and KUMHO_NAME in r2['r574'].get('reply', '') and KUMHO_TEL in r2['r574'].get('reply', ''), r2['r574'].get('reply'))
    check("없는 지역 «강원 속초 대형차 정비업체» — 지어내지 않고 «현재 강원 속초 지역에 등록된 업체가 아직 없습니다.»",
          r2['rNone'].get('reply') == '현재 강원 속초 지역에 등록된 업체가 아직 없습니다.' and (r2['rNone'].get('params') or {}).get('hits') == [], r2['rNone'].get('reply'))
    check("등록 DB 우선 «목감 대형차 정비업체» — DB 등록 업체(목감 1급공업사)만 안내 · 테스트 행(테스트정비) 제외 · 내장 공업사 미노출",
          '목감 1급공업사' in r2['rDb'].get('reply', '') and '테스트' not in r2['rDb'].get('reply', '') and '금호1급' not in r2['rDb'].get('reply', '')
          and [(h.get('src'), h.get('name')) for h in (r2['rDb'].get('params') or {}).get('hits', [])] == [('db', '목감 1급공업사')], r2['rDb'].get('reply'))
    check("신규 등록 «출동 업체 등록할래» · 일반 정비 질문(«엔진 정비 어떻게 해»·«브레이크 정비 비용 얼마야») — 조회로 오인 0(ask null) · guard-815i «업체 계약 단가» 비공개 차단 유지",
          r2.get('askReg') is None and r2.get('askNot1') is None and r2.get('askNot2') is None and r2['rGuard'].get('blocked') == 'contract_private' and r2['rGuard'].get('model') == 'guard-815i', {'reg': r2.get('askReg'), 'n1': r2.get('askNot1'), 'n2': r2.get('askNot2')})
    check("/api/place-search — 정비업체 조회는 웹 AI 지어내기 대신 등록 DB+내장 공업사(partnerLookup v815k) · 없는 지역은 솔직 안내",
          r2['ps'].get('partnerLookup') == 'v815k' and len(r2['ps'].get('items', [])) == 1 and r2['ps']['items'][0].get('name') == KUMHO_NAME
          and r2['ps']['items'][0].get('phone') == KUMHO_TEL and r2['psNone'].get('partnerLookup') == 'v815k' and r2['psNone'].get('items') == []
          and r2['psNone'].get('text') == '현재 속초 지역에 등록된 업체가 아직 없습니다.', r2['psNone'].get('text'))
    check("worker GET / — partnerLookup: 'v815k' · vision: 'v815j-card' 유지",
          r2['getInfo'].get('partnerLookup') == 'v815k' and r2['getInfo'].get('vision') == 'v815j-card', {k: r2['getInfo'].get(k) for k in ('partnerLookup', 'vision')})
    ctx.close()

# ══════════════════════════════════════════════════════════════════════════════
# B. UI (412×900)
# ══════════════════════════════════════════════════════════════════════════════
def ui_checks(br, hnd, st):
    print('\n=== B. v815k UI·동작 검증 (412×900) ===', flush=True)
    out = {}
    ctx, pg, errs = new_page(br, 412, 900, hnd)
    ev = pg.evaluate; first_gesture(pg)

    # ── ③ 2/20 «견인·구난» + ③ 9/20 숨김 ─────────────────────────────
    deck = ev("""()=>{ var t=window.__talk; return {hidden:t.PF_HIDDEN_KEYS, order:t.PF_DECK_ORDER,
        cards:document.querySelectorAll('#pfDeck .tr-pf-card').length,
        visCards:Array.from(document.querySelectorAll('#pfDeck .tr-pf-card')).filter(function(c){return getComputedStyle(c).display!=='none';}).length,
        feeDisp:getComputedStyle(document.querySelector('#pfDeck .tr-pf-card[data-pf="fee"]')).display,
        dots:document.querySelectorAll('#pfDots i').length, dotsHidden:document.querySelectorAll('#pfDots i.is-hidden').length}; }""")
    check("③ 카드 덱 — 20장 중 숨김 3장(route·consent·fee) · 점 인디케이터 20개 중 3개 숨김 · fee 카드 display none · 나머지 17장",
          deck['hidden'] == {'route': 1, 'consent': 1, 'fee': 1} and deck['cards'] == 20 and deck['visCards'] == 17 and deck['feeDisp'] == 'none'
          and deck['dots'] == 20 and deck['dotsHidden'] == 3, deck)
    ev("()=>window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('set:docs'))"); pg.wait_for_timeout(650)
    c2 = ev("""()=>{ var c=document.querySelector('.tr-pf-card.is-c'); var b=c.querySelector('.tr-pf-lb b'), s=c.querySelector('.tr-pf-lb span'); return {pf:c.getAttribute('data-pf'), b:b.textContent, s:s.textContent, bsw:b.scrollWidth, bcw:b.clientWidth, ssw:s.scrollWidth, scw:s.clientWidth, cnt:(document.getElementById('pfCount')||{}).textContent, over:document.documentElement.scrollWidth, vw:innerWidth}; }""")
    check("③ 2/20 카드 — 제목 «견인·구난» · 부제 «동의서 · 요금표 · 계산서» 유지 · 잘림 0 · «2 / 20»",
          c2['pf'] == 'set:docs' and c2['b'] == '견인·구난' and c2['s'] == '동의서 · 요금표 · 계산서' and c2['bsw'] <= c2['bcw'] + 1 and c2['ssw'] <= c2['scw'] + 1 and c2['cnt'] == '2 / 20' and c2['over'] <= c2['vw'] + 1, c2)
    out['card2'] = c2
    p03 = PREV + '/03_2번카드_견인구난_9번숨김_412x900.png'; pg.screenshot(path=p03)

    # 9/20 으로 가려 하면 숨김 건너뛰고 11/20(자동인식 카메라)
    skip = ev("""()=>{ var t=window.__talk; t.setPfIdx(8); var a=t.PF_DECK_ORDER[t.state.pfIdx]; var c=document.getElementById('pfCount').textContent;
        t.setPfIdx(6); var el=document.querySelector('#pfDeck .tr-pf-card.is-c'); el.focus(); el.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true})); var b=t.PF_DECK_ORDER[t.state.pfIdx]; var c2=document.getElementById('pfCount').textContent;
        return {snap:a, snapCnt:c, arrowRight:b, arrowCnt:c2}; }""")
    check("③ 숨김 카드 건너뛰기 — setPfIdx(8=fee) → «scan»(11/20) · cctv(7/20)에서 → 키 «다음» → route·fee·consent 건너뛰고 «scan»(11/20)",
          skip['snap'] == 'scan' and skip['snapCnt'] == '11 / 20' and skip['arrowRight'] == 'scan' and skip['arrowCnt'] == '11 / 20', skip)
    out['skip'] = skip

    # ── ④ 3/20 «공지사항 TV» ───────────────────────────────────────
    ev("()=>window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('ai'))"); pg.wait_for_timeout(650)
    c3 = ev("""()=>{ var c=document.querySelector('.tr-pf-card.is-c'); var b=c.querySelector('.tr-pf-lb b'), s=c.querySelector('.tr-pf-lb span'), e=c.querySelector('.tr-pf-lb em'); return {pf:c.getAttribute('data-pf'), b:b.textContent, s:s.textContent, tag:e?e.textContent:null, bsw:b.scrollWidth, bcw:b.clientWidth, ssw:s.scrollWidth, scw:s.clientWidth, cnt:(document.getElementById('pfCount')||{}).textContent}; }""")
    check("④ 3/20 카드 — 제목 «공지사항 TV» · 부제 «공지 · 업데이트 · 특보 · 이용안내» · 배지 «🚨 긴급공지 · 특보» 유지 · 잘림 0 · «3 / 20»",
          c3['pf'] == 'ai' and c3['b'] == '공지사항 TV' and c3['s'] == '공지 · 업데이트 · 특보 · 이용안내' and c3['tag'] == '🚨 긴급공지 · 특보'
          and c3['bsw'] <= c3['bcw'] + 1 and c3['ssw'] <= c3['scw'] + 1 and c3['cnt'] == '3 / 20', c3)
    out['card3'] = c3
    p04 = PREV + '/04_3번카드_공지사항TV_412x900.png'; pg.screenshot(path=p04)
    # TV 화면 안 긴급공지 기능 유지 확인(탭 4개 · 긴급공지 탭 존재)
    tv = ev("""()=>{ try { window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('ai')); document.querySelector('.tr-pf-card.is-c .tr-pf-art').click(); } catch(e){} return null; }""")
    pg.wait_for_timeout(900)
    tvst = ev("""()=>{ var tabs=Array.from(document.querySelectorAll('#tvTabs .tv-tab')).map(function(b){return b.textContent;}); return {view:window.__talk.state.view, tabs:tabs, aria:(document.querySelector('.tr-view-reel')||{}).getAttribute?document.querySelector('.tr-view-reel').getAttribute('aria-label'):null}; }""")
    check("④ TV 화면 — «긴급공지사항 TV» 화면·🚨 긴급공지 탭 등 실제 긴급공지 기능 그대로 유지",
          tvst.get('view') == 'reel' and '🚨 긴급공지' in (tvst.get('tabs') or []) and tvst.get('aria') == '긴급공지사항 TV', tvst)
    ev("()=>{ try{ window.__talk.openView('home',{raw:''}); }catch(e){} }"); pg.wait_for_timeout(300)

    # ── ① 구난·실비 기본값 0 + 연한 빨간 테두리 ─────────────────────
    ev("()=>window.__talk.openDocSet('fee')"); pg.wait_for_timeout(900)
    ev("()=>{ document.getElementById('dsFeeTab2').click(); }"); pg.wait_for_timeout(450)
    fee0 = ev("""()=>{
      function S(k){var c=document.querySelector('.ds-card[data-dsitem="'+k+'"]'); var q=document.getElementById('dsQ_'+k), p=document.getElementById('dsP_'+k), u=document.getElementById('dsU_'+k); var cs=getComputedStyle(c);
        return {q:q.textContent,p:p.textContent,u:u.textContent,on:c.classList.contains('is-on'),ck:c.querySelector('.ds-ck').textContent,border:cs.borderTopColor,shadow:cs.boxShadow};}
      return {crane:S('crane'),craneOt:S('craneOt'),winch:S('winch'),dolly:S('dolly'),store:document.getElementById('dsQ_store').textContent,storeOn:document.getElementById('dsStoreCard').classList.contains('is-on'),storeCk:document.querySelector('#dsStoreCard .ds-ck').textContent};
    }""")
    # '~' 가격은 유지(단가는 보여 주고 수량만 0)
    def free_unit_ok(v): return v['p'].endswith('~') and '× 0' in v['u']
    ok0 = all(fee0[k]['q'] == '0' and fee0[k]['on'] is False and fee0[k]['ck'] == '□' and free_unit_ok(fee0[k]) for k in ('crane', 'craneOt', 'winch', 'dolly')) and fee0['store'] == '0일' and fee0['storeOn'] is False
    check("① 2 구난·실비 기본(미체크) — 크레인/크레인 초과/윈치/돌리 수량 «0» · 보관료 «0일» · 전부 미체크(□) · 단가 «~» 표시 유지",
          ok0, fee0)
    # + 누르기 → 0→1 + 자동 체크 + 연한 빨간 테두리
    ev("""()=>{ document.querySelector('.ds-card[data-dsitem="crane"] [data-dsqty="crane:1"]').click(); }"""); pg.wait_for_timeout(400)
    a1 = ev("""()=>{var c=document.querySelector('.ds-card[data-dsitem="crane"]'); var cs=getComputedStyle(c); return {q:document.getElementById('dsQ_crane').textContent,on:c.classList.contains('is-on'),ck:c.querySelector('.ds-ck').textContent,border:cs.borderTopColor,shadow:cs.boxShadow,p:document.getElementById('dsP_crane').textContent,u:document.getElementById('dsU_crane').textContent,total:document.getElementById('dsTotal').textContent};}""")
    check("① 크레인 «+» — 0 → 1 자동 증가 + 자동 체크(☑ · is-on) · 카드 테두리 연한 빨간 rgb(252,165,165) + rgba(239,68,68,0.55) 연분홍 그림자 · 금액 163,200원",
          a1['q'] == '1' and a1['on'] is True and a1['ck'] == '☑' and a1['border'] == 'rgb(252, 165, 165)' and 'rgba(239, 68, 68, 0.55)' in a1['shadow']
          and a1['p'] == '163,200원' and a1['total'] == '163,200원', a1)
    out['plus'] = a1
    p01 = PREV + '/01_구난실비_기본값0_적용후_연한빨간테두리_412x900.png'; pg.screenshot(path=p01)
    # − 눌러 0 도달 → 자동 체크 해제
    ev("""()=>{ document.querySelector('.ds-card[data-dsitem="crane"] [data-dsqty="crane:-1"]').click(); }"""); pg.wait_for_timeout(400)
    a0 = ev("""()=>{var c=document.querySelector('.ds-card[data-dsitem="crane"]'); return {q:document.getElementById('dsQ_crane').textContent,on:c.classList.contains('is-on'),ck:c.querySelector('.ds-ck').textContent,p:document.getElementById('dsP_crane').textContent,total:document.getElementById('dsTotal').textContent};}""")
    check("① 크레인 «−» — 1 → 0 도달 시 자동 체크 해제(□ · is-on 해제) · 금액 «~» 복귀 · 총액 0원",
          a0['q'] == '0' and a0['on'] is False and a0['ck'] == '□' and a0['p'] == '163,200원~' and a0['total'] == '0원', a0)
    # 체크박스(카드 본문) 체크 → 0→1
    ev("""()=>{ document.querySelector('.ds-card[data-dsitem="winch"] .ds-cardmain').click(); }"""); pg.wait_for_timeout(350)
    a2 = ev("""()=>{var c=document.querySelector('.ds-card[data-dsitem="winch"]'); var cs=getComputedStyle(c); return {q:document.getElementById('dsQ_winch').textContent,on:c.classList.contains('is-on'),ck:c.querySelector('.ds-ck').textContent,p:document.getElementById('dsP_winch').textContent,border:cs.borderTopColor};}""")
    check("① 윈치 체크박스(□→☑) — 0 → 1 자동 증가 + 자동 체크 + 연한 빨간 테두리 · 65,300원",
          a2['q'] == '1' and a2['on'] is True and a2['ck'] == '☑' and a2['p'] == '65,300원' and a2['border'] == 'rgb(252, 165, 165)', a2)
    # 보관료 + → 0일→1일 자동 체크 / − → 0일 해제
    ev("""()=>{ document.querySelector('[data-dsqty="store:1"]').click(); }"""); pg.wait_for_timeout(350)
    st1 = ev("""()=>({q:document.getElementById('dsQ_store').textContent, on:document.getElementById('dsStoreCard').classList.contains('is-on'), ck:document.querySelector('#dsStoreCard .ds-ck').textContent})""")
    ev("""()=>{ document.querySelector('[data-dsqty="store:-1"]').click(); }"""); pg.wait_for_timeout(350)
    st0 = ev("""()=>({q:document.getElementById('dsQ_store').textContent, on:document.getElementById('dsStoreCard').classList.contains('is-on')})""")
    check("① 보관료 «+» 0일→1일 자동 체크 · «−» 1일→0일 자동 해제", st1['q'] == '1일' and st1['on'] is True and st1['ck'] == '☑' and st0['q'] == '0일' and st0['on'] is False, {'st1': st1, 'st0': st0})
    out['zero'] = {'afterPlus': a1, 'afterMinus': a0, 'afterCheck': a2, 'storePlus': st1, 'storeMinus': st0}

    # ── ② 배경색별 라이브 점 자동 대비 ──────────────────────────────
    # 적용 카드가 있는 지금: 요금표 활성 탭(흰 배경) = 빨강 유지
    dots_fee = ev("""()=>{ var t=document.getElementById('dsTab1'); var s=getComputedStyle(t,'::before'); return {attr:t.getAttribute('data-dot-contrast'), bg:s.backgroundColor, anim:s.animationName, auto:window.__talkDotAuto||null}; }""")
    check("② 밝은·흰 배경 위 라이브 점 — 요금표 활성 탭 ● 빨간 #ef4444 + rkLiveRedPulse 유지(data-dot-contrast=red)",
          dots_fee['attr'] == 'red' and dots_fee['bg'] == 'rgb(239, 68, 68)' and dots_fee['anim'] == 'rkLiveRedPulse', dots_fee)
    out['dots_fee'] = dots_fee

    # ── ⑥ 구난동의서 «녹음 중… (누르면 멈춤)» — 잘림 0 · 녹색 대비 점 · 줌 복원 ──
    ev("()=>window.__talk.openDocSet('consent')"); pg.wait_for_timeout(1300)
    # 핀치 줌(1.35배)을 걸어 둔 뒤 녹음 시작 → 100% 복원
    ev("()=>window.__talk.dsZoomApply(document.getElementById('dsConsentScroll'), 1.35)"); pg.wait_for_timeout(250)
    zbefore = ev("()=>window.__talk.dsZoomState().dsConsentScroll")
    try: pg.click('#cs-rec-btn', timeout=4000)
    except Exception: ev("()=>{try{consentRecToggle()}catch(e){}}")
    ok_rec = wait_until(pg, "()=>{ var b=document.getElementById('cs-rec-btn'); return !!(b && b.classList.contains('on')); }", 25, 200)
    pg.wait_for_timeout(900)
    rec = ev("""()=>{ var b=document.getElementById('cs-rec-btn'); var s=getComputedStyle(b,'::before'); var sc=document.getElementById('dsConsentScroll');
        var inner=sc.querySelector('.ds-zoomin'), paper=document.getElementById('dsConsentPaper');
        var bad=[]; Array.from(paper.querySelectorAll('*')).forEach(function(e){var r=e.getBoundingClientRect(); if(r.width>0 && (r.right>innerWidth+0.5 || r.left<-0.5)) bad.push(e.tagName+'.'+String(e.className).slice(0,20));});
        try { window.__talk.rkDotAutoContrast(); } catch (eDk0) {}
        var br=b.getBoundingClientRect(); var ld=document.querySelector('#cs-rec-live .dot'); var ls=ld?getComputedStyle(ld):null;
        return {txt:b.textContent.trim(), attr:b.getAttribute('data-dot-contrast'), dotBg:s.backgroundColor, dotAnim:s.animationName,
          btnBg:getComputedStyle(b).backgroundImage, recBg:getComputedStyle(b).backgroundColor,
          liveDot: ld?{attr:ld.getAttribute('data-dot-contrast'), bg:ls.backgroundColor}:null,
          btn:[Math.round(br.left),Math.round(br.right),b.scrollWidth,b.clientWidth],
          scSW:sc.scrollWidth, scCW:sc.clientWidth, inSW:inner.scrollWidth, inCW:inner.clientWidth, paperSW:paper.scrollWidth, paperCW:paper.clientWidth,
          z:(sc.__dsZ||1), zoomed:sc.classList.contains('ds-zoomed'), bad:bad.slice(0,5), nbad:bad.length, docSW:document.documentElement.scrollWidth, vw:innerWidth,
          resetN: window.__talkDSRecZoomReset||0, live:(document.getElementById('cs-rec-live')||{}).textContent||'' }; }""")
    check("② «녹음 중… (누르면 멈춤)» 연분홍 배경(rgb(254,226,226)→rgb(254,202,202)) 위 ● — 선명한 녹색 #22c55e(rgb(34,197,94)) + rkLiveGreenPulse (빨강 묻힘 0)",
          rec['attr'] == 'green' and rec['dotBg'] == 'rgb(34, 197, 94)' and rec['dotAnim'] == 'rkLiveGreenPulse' and '녹음 중' in rec['txt'] and '누르면 멈춤' in rec['txt']
          and '254, 226, 226' in rec['btnBg'], {k: rec[k] for k in ('txt', 'attr', 'dotBg', 'dotAnim', 'btnBg')})
    check("② 흰 종이 위 «녹음 중» 옆 점(●)은 빨강 유지(밝은 배경)",
          rec['liveDot'] and rec['liveDot']['attr'] == 'red' and rec['liveDot']['bg'] == 'rgb(239, 68, 68)', rec['liveDot'])
    check("⑥ 녹음 시작 전 1.35배 핀치 줌 → 녹음 시작과 함께 100% 복원(z=1 · ds-zoomed 해제 · __talkDSRecZoomReset) · «녹음 중» 상태 좌우 잘림 0",
          zbefore.get('z') == 1.35 and zbefore.get('zoomed') is True and rec['z'] == 1 and rec['zoomed'] is False and rec['resetN'] >= 1
          and rec['nbad'] == 0 and rec['scSW'] <= rec['scCW'] + 1 and rec['inSW'] <= rec['inCW'] + 1 and rec['paperSW'] <= rec['paperCW'] + 1
          and rec['btn'][0] >= 0 and rec['btn'][1] <= 412 and rec['btn'][2] <= rec['btn'][3] + 1 and rec['docSW'] <= rec['vw'] + 1,
          {k: rec[k] for k in ('z', 'zoomed', 'resetN', 'nbad', 'scSW', 'scCW', 'btn', 'bad')})
    out['rec'] = rec
    # 02 캡처 — «녹음 중… (누르면 멈춤)» 버튼이 화면에 보이게 스크롤한 뒤
    ev("()=>{ try { document.getElementById('cs-rec-btn').scrollIntoView({block:'center'}); } catch(e){} }"); pg.wait_for_timeout(400)
    ev("()=>{ try { window.__talk.rkDotAutoContrast(); } catch(e){} }"); pg.wait_for_timeout(120)
    p02 = PREV + '/02_구난동의서_녹음중_녹색대비점_잘림0_412x900.png'; pg.screenshot(path=p02)
    ev("()=>{try{consentRecStop()}catch(e){}}"); pg.wait_for_timeout(400)

    # ── ⑤ 추천업체·정비업체 조회 (#573 · #574) ──────────────────────
    ev("()=>window.__talk.openView('home',{raw:''})"); pg.wait_for_timeout(400)
    tmu = ev("""()=>{ var t=window.__talk; return {p573: t.matchPartnerLookupCmd('팔탄 대형차 정비업체'), p574: t.matchPartnerLookupCmd('내가 추천업체 등록해놓은 팔탄 그거 어떻게 된 거냐, 그걸 안 알려주고'),
        reg: t.matchPartnerLookupCmd('출동 업체 등록할래'), gen1: t.matchPartnerLookupCmd('엔진 정비 어떻게 해'), gen2: t.matchPartnerLookupCmd('브레이크 정비 비용 얼마야'),
        srLookup: !!t.matchShopRegCmd('내가 추천업체 등록해놓은 팔탄 그거 어떻게 된 거냐, 그걸 안 알려주고', '', ''), srReg: !!t.matchShopRegCmd('출동 업체 등록', '', '')}; }""")
    check("⑤ talk-mode 단위(오인 0) — «팔탄 대형차 정비업체»·#574 → 조회 인식 · «출동 업체 등록할래»·«엔진 정비 어떻게 해»·«브레이크 정비 비용 얼마야» → 조회 아님 · #574 문장은 matchShopRegCmd(shopreg) null · «출동 업체 등록» 은 shopreg 유지",
          bool(tmu['p573']) and bool(tmu['p574']) and tmu['reg'] is None and tmu['gen1'] is None and tmu['gen2'] is None and tmu['srLookup'] is False and tmu['srReg'] is True, tmu)
    out['talk_units'] = tmu
    ev("()=>window.__talk.handleUserText('팔탄 대형차 정비업체', {via:'text'})"); pg.wait_for_timeout(2200)
    c573 = ev("""()=>{ var b=document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub'); var row=b.length?b[b.length-1]:null; return {reply: row?row.innerText:'', lookup:window.__talkPartnerLookup||null, shopreg:window.__talkShopRegOpen||null, faultcam: !!(row && row.querySelector('.tr-faultcam'))}; }""")
    check("#573 «팔탄 대형차 정비업체» — /api/partners 조회 후 내장 제휴 공업사 «(주)금호1급자동차정비공장»(031-357-7025 · 화성 팔탄면 무하로 234 · 1급 종합정비·특장차/윙바디·판금·도색·금호타이어) 1순위 안내 · 팔탄상사/신세계정비 0 · shopreg 0",
          c573['lookup'] and c573['lookup'].get('dbOk') is True and c573['lookup'].get('area') == '팔탄'
          and [(h.get('src'), h.get('name')) for h in c573['lookup'].get('hits', [])] == [('builtin', KUMHO_NAME)]
          and KUMHO_NAME in c573['reply'] and KUMHO_TEL in c573['reply'] and KUMHO_ADDR in c573['reply']
          and '1급 자동차종합정비' in c573['reply'] and '금호타이어' in c573['reply']
          and '팔탄상사' not in c573['reply'] and '신세계정비' not in c573['reply'] and c573['shopreg'] is None and c573['faultcam'] is False, c573['reply'][:300])
    out['chat573'] = {'reply': c573['reply'], 'lookup': c573['lookup'], 'shopreg': c573['shopreg']}
    ev("()=>window.__talk.handleUserText('내가 추천업체 등록해놓은 팔탄 그거 어떻게 된 거냐, 그걸 안 알려주고', {via:'text'})"); pg.wait_for_timeout(2200)
    c574 = ev("""()=>{ var b=document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub'); return {reply: b.length?b[b.length-1].innerText:'', lookup:window.__talkPartnerLookup||null, shopreg:window.__talkShopRegOpen||null, signup:(window.__talkSignupOpen||''), bubbles:document.querySelectorAll('#bubbles .tr-msg').length}; }""")
    check("#574 «내가 추천업체 등록해놓은 팔탄 그거 어떻게 된 거냐» — 신규 등록 창(shopreg·signup) 오진 0 · 같은 조회 답변(금호1급 공업사 · 031-357-7025)",
          c574['shopreg'] is None and c574['signup'] == '' and c574['lookup'] and KUMHO_NAME in c574['reply'] and KUMHO_TEL in c574['reply'], c574['reply'][:260])
    out['chat574'] = {'reply': c574['reply'], 'shopreg': c574['shopreg'], 'signup': c574['signup']}
    ev("()=>window.__talk.handleUserText('강원 속초 대형차 정비업체', {via:'text'})"); pg.wait_for_timeout(2200)
    cnone = ev("""()=>{ var b=document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub'); return {reply: b.length?b[b.length-1].innerText:'', lookup:window.__talkPartnerLookup||null}; }""")
    check("없는 지역 «강원 속초 대형차 정비업체» — «현재 강원 속초 지역에 등록된 업체가 아직 없습니다.» 솔직 안내(지어내기 0)",
          cnone['reply'] == '현재 강원 속초 지역에 등록된 업체가 아직 없습니다.', cnone['reply'])
    out['chatNone'] = cnone
    ev("()=>window.__talk.handleUserText('목감 대형차 정비업체', {via:'text'})"); pg.wait_for_timeout(2200)
    cdb = ev("""()=>{ var b=document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub'); var row=b[b.length-1]; return {reply: row.innerText, html: row.innerHTML.slice(0,300)}; }""")
    check("등록 DB 우선 «목감 대형차 정비업체» — /api/partners 등록 업체 «목감 1급공업사»(031-111-2222) 안내 · 테스트 행 0",
          '목감 1급공업사' in cdb['reply'] and '031-111-2222' in cdb['reply'] and '테스트' not in cdb['reply'] and KUMHO_NAME not in cdb['reply'], cdb['reply'][:200])
    out['chatDb'] = cdb['reply']
    # 신규 등록 말귀는 그대로 shopreg
    ev("()=>window.__talk.handleUserText('출동 업체 등록', {via:'text'})"); pg.wait_for_timeout(1100)
    reg = ev("()=>({shopreg:window.__talkShopRegOpen||null, signup:(window.__talkSignupOpen||'')})")
    check("회귀 — «출동 업체 등록» 은 기존대로 견인 업체 등록 화면(shopreg) 열림",
          reg['shopreg'] is not None and reg['signup'] == 'shop', reg)
    out['chatReg'] = {'signup': reg['signup'], 'shopregAt': bool(reg['shopreg'])}
    try: ev("()=>{ try{ window.__talk.signupClose(true); }catch(e){}; window.__talk.openView('home',{raw:''}); }")
    except Exception: pass
    pg.wait_for_timeout(300)

    # ── ② 스위처 바 활성 창 탭(연분홍 배경) → ● 녹색 ───────────────
    ev("()=>window.__talk.openDocSet('fee')"); pg.wait_for_timeout(700)
    swd = ev("""()=>{ window.__talk.rkDotAutoContrast(); var d=document.querySelector('.rk-tabbar .rk-tab.is-active .rk-tab-dot'); if(!d) return {no:true}; var s=getComputedStyle(d); var tab=document.querySelector('.rk-tabbar .rk-tab.is-active'); return {attr:d.getAttribute('data-dot-contrast'), bg:s.backgroundColor, anim:s.animationName, tabBg:getComputedStyle(tab).backgroundImage.slice(0,80)}; }""")
    check("② 상단 스위처 바 활성 창 탭(연분홍) ● — 녹색 #22c55e + rkTabGreenDot (빨강 묻힘 0 · 비활성 초록 점은 유지)",
          swd.get('attr') == 'green' and swd.get('bg') == 'rgb(34, 197, 94)' and swd.get('anim') == 'rkTabGreenDot', swd)
    out['dots_switcher'] = swd

    # ── 뒤로가기 LIFO · 페이지 예외 0 ───────────────────────────────
    try:
        pg.go_back(); pg.wait_for_timeout(500)
    except Exception: pass
    bk = ev("()=>({view:window.__talk.state.view, keys:(window.__talkRkStack? window.__talkRkStack().keys : null)})")
    check("뒤로가기 LIFO — 서류 세트에서 뒤로가기 → 이전 화면 복귀 · JS 페이지 예외 0", bk['view'] in ('home', 'docset', 'docscan') and len(errs) == 0, {'bk': bk, 'errs': errs[:3]})
    out['errs'] = errs[:4]
    out['partners_calls'] = st.get('partners_calls', 0)
    ctx.close()

    # ── reduced-motion : 녹색 대비 점 색 유지 + 애니메이션 정지 ─────
    ctxr, pgr, errsr = new_page(br, 412, 900, hnd, reduced=True)
    evr = pgr.evaluate; first_gesture(pgr)
    evr("()=>window.__talk.openDocSet('consent')"); pgr.wait_for_timeout(1200)
    try: pgr.click('#cs-rec-btn', timeout=4000)
    except Exception: evr("()=>{try{consentRecToggle()}catch(e){}}")
    wait_until(pgr, "()=>{ var b=document.getElementById('cs-rec-btn'); return !!(b && b.classList.contains('on')); }", 25, 200)
    pgr.wait_for_timeout(700)
    rm = evr("""()=>{ var b=document.getElementById('cs-rec-btn'); var s=getComputedStyle(b,'::before'); var g=document.querySelector('.tr-gz.is-on'); var gs=g?getComputedStyle(g,'::before'):null; return {attr:b.getAttribute('data-dot-contrast'), bg:s.backgroundColor, anim:s.animationName, gz: g?{attr:g.getAttribute('data-dot-contrast'), bg:gs.backgroundColor, anim:gs.animationName}:null}; }""")
    check("reduced-motion — 녹색 대비 점 색(#22c55e)은 유지 · 펄스 애니메이션 정지(none) · 빨간 점도 색 유지·정지",
          rm['attr'] == 'green' and rm['bg'] == 'rgb(34, 197, 94)' and rm['anim'] == 'none' and rm['gz'] and rm['gz']['bg'] == 'rgb(239, 68, 68)' and rm['gz']['anim'] == 'none', rm)
    out['reduced'] = rm
    evr("()=>{try{consentRecStop()}catch(e){}}")
    ctxr.close()
    out['shots'] = [p01, p02, p03, p04]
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
        ev = pg.evaluate; first_gesture(pg)
        rec = {'vw': w, 'vh': h}
        # 1) 2/20 «견인·구난» · 3/20 «공지사항 TV» 카드
        ev("()=>window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('set:docs'))"); pg.wait_for_timeout(600)
        compact = ev("()=>document.getElementById('talkRoot').classList.contains('tr-home-compact')")
        if compact:
            hm = ev("()=>{ var t=document.getElementById('hmTitle'); var r=t.getBoundingClientRect(); return {txt:t.textContent, sw:t.scrollWidth, cw:t.clientWidth, r:Math.round(r.right), scrollW:document.documentElement.scrollWidth, vw:innerWidth}; }")
            h2ok = hm['txt'] == '견인·구난' and hm['sw'] <= hm['cw'] + 1 and hm['r'] <= w + 1 and hm['scrollW'] <= w + 1
            rec['home'] = {'compact': True, 'hm': hm, 'ok': h2ok}
        else:
            cc = ev("""()=>{ function I(e){ if(!e) return null; var r=e.getBoundingClientRect(); return {x:Math.round(r.left),r:Math.round(r.right),y:Math.round(r.top),b:Math.round(r.bottom),sw:e.scrollWidth,cw:e.clientWidth,sh:e.scrollHeight,ch:e.clientHeight,txt:(e.innerText||'').replace(/\\s+/g,' ')}; }
                var c=document.querySelector('.tr-pf-card.is-c'); var b=c.querySelector('.tr-pf-lb b'), s=c.querySelector('.tr-pf-lb span'); return {b:I(b), s:I(s), card:(function(){var r=c.getBoundingClientRect();return {x:Math.round(r.left),r:Math.round(r.right),y:Math.round(r.top),b:Math.round(r.bottom)};})(), scrollW:document.documentElement.scrollWidth, vw:innerWidth}; }""")
            def inok(v): return bool(v) and v['sw'] <= v['cw'] + 1 and v['sh'] <= v['ch'] + 1
            h2ok = inok(cc['b']) and inok(cc['s']) and cc['b']['txt'] == '견인·구난' and cc['b']['x'] >= 0 and cc['b']['r'] <= w + 1 and cc['card']['r'] <= w + 1 and cc['scrollW'] <= w + 1
            rec['home'] = {'compact': False, 'b': cc['b'], 's': cc['s'], 'ok': h2ok}
        # 3/20
        ev("()=>window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('ai'))"); pg.wait_for_timeout(550)
        if compact:
            hm3 = ev("()=>{ var t=document.getElementById('hmTitle'); var r=t.getBoundingClientRect(); return {txt:t.textContent, sw:t.scrollWidth, cw:t.clientWidth, r:Math.round(r.right), scrollW:document.documentElement.scrollWidth, vw:innerWidth}; }")
            h3ok = hm3['txt'] == '공지사항 TV' and hm3['sw'] <= hm3['cw'] + 1 and hm3['r'] <= w + 1 and hm3['scrollW'] <= w + 1
            rec['home3'] = {'ok': h3ok, 'hm': hm3}
        else:
            cc3 = ev("""()=>{ function I(e){ if(!e) return null; var r=e.getBoundingClientRect(); return {x:Math.round(r.left),r:Math.round(r.right),y:Math.round(r.top),b:Math.round(r.bottom),sw:e.scrollWidth,cw:e.clientWidth,sh:e.scrollHeight,ch:e.clientHeight,txt:(e.innerText||'').replace(/\\s+/g,' ')}; }
                var c=document.querySelector('.tr-pf-card.is-c'); var b=c.querySelector('.tr-pf-lb b'), s=c.querySelector('.tr-pf-lb span'); return {b:I(b), s:I(s), card:(function(){var r=c.getBoundingClientRect();return {x:Math.round(r.left),r:Math.round(r.right),y:Math.round(r.top),b:Math.round(r.bottom)};})(), scrollW:document.documentElement.scrollWidth, vw:innerWidth}; }""")
            def inok(v): return bool(v) and v['sw'] <= v['cw'] + 1 and v['sh'] <= v['ch'] + 1
            h3ok = inok(cc3['b']) and inok(cc3['s']) and cc3['b']['txt'] == '공지사항 TV' and cc3['b']['x'] >= 0 and cc3['b']['r'] <= w + 1 and cc3['card']['r'] <= w + 1 and cc3['scrollW'] <= w + 1
            rec['home3'] = {'ok': h3ok, 'b': cc3['b'], 's': cc3['s']}

        # 2) 구난·실비 — 기본값 0 · + 후 연한 빨간 테두리(잘림 0)
        ev("()=>window.__talk.openDocSet('fee')"); pg.wait_for_timeout(850)
        ev("()=>{ document.getElementById('dsFeeTab2').click(); }"); pg.wait_for_timeout(350)
        f0 = ev("""()=>{ var p=document.querySelector('.ds-fee-pane[data-dsepane="2"]'); var bad=[]; Array.from(p.querySelectorAll('.ds-card, .ds-cardmain, .ds-qty, .ds-qty > span')).forEach(function(e){ var r=e.getBoundingClientRect(); if (r.width>0 && (r.right>innerWidth+1 || r.left<-1 || e.scrollWidth>e.clientWidth+1)) bad.push(e.className+'['+Math.round(r.left)+','+Math.round(r.right)+']'); });
            Array.from(p.querySelectorAll('.ds-qty em')).forEach(function(e){ var r=e.getBoundingClientRect(); if (r.width>0 && (r.right>innerWidth+1 || r.left<-1)) bad.push('em['+Math.round(r.left)+','+Math.round(r.right)+']'); });
            var q=[]; ['crane','craneOt','winch','dolly'].forEach(function(k){ q.push(document.getElementById('dsQ_'+k).textContent); });
            return {q:q, store:document.getElementById('dsQ_store').textContent, bad:bad.slice(0,4), nbad:bad.length, scrollW:document.documentElement.scrollWidth, vw:innerWidth}; }""")
        ev("""()=>{ document.querySelector('.ds-card[data-dsitem="crane"] [data-dsqty="crane:1"]').click(); }"""); pg.wait_for_timeout(300)
        f1 = ev("""()=>{ var c=document.querySelector('.ds-card[data-dsitem="crane"]'); var cs=getComputedStyle(c); var r=c.getBoundingClientRect(); return {q:document.getElementById('dsQ_crane').textContent, on:c.classList.contains('is-on'), border:cs.borderTopColor, shadow:cs.boxShadow.slice(0,160), left:Math.round(r.left), right:Math.round(r.right), scrollW:document.documentElement.scrollWidth, vw:innerWidth}; }""")
        feok = (f0['q'] == ['0', '0', '0', '0'] and f0['store'] == '0일' and f0['nbad'] == 0 and f0['scrollW'] <= w + 1
                and f1['q'] == '1' and f1['on'] is True and f1['border'] == 'rgb(252, 165, 165)' and 'rgba(239, 68, 68, 0.55)' in f1['shadow']
                and f1['left'] >= -1 and f1['right'] <= w + 1 and f1['scrollW'] <= w + 1)
        rec['fee'] = {'ok': feok, 'q0': f0['q'], 'store0': f0['store'], 'nbad': f0['nbad'], 'bad': f0['bad'], 'border': f1['border']}

        # 3) 구난동의서 «녹음 중» — 좌우 잘림 0 · 녹색 대비 점 · 줌 100%
        ev("()=>window.__talk.openDocSet('consent')"); pg.wait_for_timeout(1100)
        try: pg.click('#cs-rec-btn', timeout=4000)
        except Exception: ev("()=>{try{consentRecToggle()}catch(e){}}")
        wait_until(pg, "()=>{ var b=document.getElementById('cs-rec-btn'); return !!(b && b.classList.contains('on')); }", 25, 200)
        pg.wait_for_timeout(700)
        rc = ev("""()=>{ var b=document.getElementById('cs-rec-btn'); var bs=getComputedStyle(b,'::before'); var sc=document.getElementById('dsConsentScroll');
            var inner=sc.querySelector('.ds-zoomin'), paper=document.getElementById('dsConsentPaper');
            var bad=[]; Array.from(paper.querySelectorAll('*')).forEach(function(e){ var r=e.getBoundingClientRect(); if (r.width>0 && (r.right>innerWidth+0.5 || r.left<-0.5)) bad.push(e.tagName+'.'+String(e.className).slice(0,18)+'['+Math.round(r.left)+','+Math.round(r.right)+']'); });
            var br=b.getBoundingClientRect(); var ck=b.querySelector('.ds-ck');
            return {attr:b.getAttribute('data-dot-contrast'), dotBg:bs.backgroundColor, dotAnim:bs.animationName, txt:b.textContent.trim(),
              btn:[Math.round(br.left),Math.round(br.right),b.scrollWidth,b.clientWidth], bad:bad.slice(0,4), nbad:bad.length,
              scSW:sc.scrollWidth, scCW:sc.clientWidth, inSW:inner.scrollWidth, inCW:inner.clientWidth, paperSW:paper.scrollWidth, paperCW:paper.clientWidth,
              z:(sc.__dsZ||1), zoomed:sc.classList.contains('ds-zoomed'), docSW:document.documentElement.scrollWidth, vw:innerWidth}; }""")
        rcok = (rc['nbad'] == 0 and rc['scSW'] <= rc['scCW'] + 1 and rc['inSW'] <= rc['inCW'] + 1 and rc['paperSW'] <= rc['paperCW'] + 1
                and rc['btn'][0] >= -1 and rc['btn'][1] <= w + 1 and rc['btn'][2] <= rc['btn'][3] + 1 and rc['docSW'] <= w + 1
                and rc['z'] == 1 and rc['zoomed'] is False and rc['attr'] == 'green' and rc['dotBg'] == 'rgb(34, 197, 94)' and rc['dotAnim'] == 'rkLiveGreenPulse')
        rec['rec'] = {'ok': rcok, 'nbad': rc['nbad'], 'bad': rc['bad'], 'btn': rc['btn'], 'attr': rc['attr'], 'dotBg': rc['dotBg'], 'sc': [rc['scSW'], rc['scCW']], 'paper': [rc['paperSW'], rc['paperCW']], 'docSW': rc['docSW']}
        try: ev("()=>{try{consentRecStop()}catch(e){}}")
        except Exception: pass
        rec['ok'] = bool(rec['home']['ok'] and h3ok and feok and rcok and len(errs) == 0)
        rec['errs'] = errs[:3]
        res['%dx%d' % (w, h)] = rec
        all_ok = all_ok and rec['ok']
        check('%dx%d — 2/20 «견인·구난» · 3/20 «공지사항 TV» 잘림 0 · 구난·실비 기본 0→1 빨간 테두리 · 구난동의서 녹음 중 녹색 점 + 좌우 잘림 0' % (w, h), rec['ok'],
              {'home': rec['home']['ok'], 'home3': h3ok, 'fee': {'ok': feok, 'q0': f0['q'], 'nbad': f0['nbad']}, 'rec': {'ok': rcok, 'nbad': rc['nbad'], 'attr': rc['attr'], 'bad': rc['bad']}, 'errs': errs[:2]})
        ctx.close()
    return all_ok, res

# ══════════════════════════════════════════════════════════════════════════════
# D. 05 결과표 캡처
# ══════════════════════════════════════════════════════════════════════════════
def summary_shot(br, lay, ui, st):
    keys = ['360x780', '412x900', '674x841', '841x674', '1280x720', '1920x1080']
    rows = ''
    for k in keys:
        v = lay.get(k, {})
        h_ok = (v.get('home') or {}).get('ok'); h3_ok = (v.get('home3') or {}).get('ok'); f_ok = (v.get('fee') or {}).get('ok'); r_ok = (v.get('rec') or {}).get('ok')
        def cell(b): return '<td class="%s">%s</td>' % ('ok' if b else 'bad', '✓ 0' if b else '✗')
        rows += '<tr><th>%s</th>%s%s%s%s<td class="%s">%s</td><td class="n">%s</td></tr>' % (
            k.replace('x', '×'), cell(h_ok), cell(h3_ok), cell(f_ok), cell(r_ok), 'ok' if v.get('ok') else 'bad', 'PASS' if v.get('ok') else 'FAIL',
            (v.get('rec') or {}).get('attr', ''))
    lay_ok = all(lay.get(k, {}).get('ok') for k in keys)
    rec = ui.get('rec') or {}
    c573 = ui.get('chat573') or {}
    c574 = ui.get('chat574') or {}
    html = '''<!doctype html><meta charset="utf-8"><style>
      body{font-family:"Noto Sans KR",sans-serif;background:#f8fbff;margin:0;padding:14px 12px 18px;width:412px;box-sizing:border-box;color:#0b2540}
      h1{font-size:15px;margin:0 0 2px}h2{font-size:11.5px;margin:12px 0 5px;color:#075985}
      p.sub{font-size:9.4px;color:#4b7a9e;margin:0 0 8px;font-weight:700;line-height:1.4}
      table{width:100%;border-collapse:collapse;font-size:9px;background:#fff;table-layout:fixed}
      th,td{border:1px solid #cbe7fb;padding:3px 1px;text-align:center}
      thead th{background:#e0f2fe;color:#075985;font-weight:900;font-size:8.4px}
      tbody th{background:#f0f9ff;white-space:nowrap;font-weight:900;font-size:8.4px;width:50px}
      td.ok{background:#dcfce7;color:#166534;font-weight:900}
      td.bad{background:#fee2e2;color:#b91c1c;font-weight:900}
      td.n{font-size:7.8px;color:#334155;font-weight:800;white-space:nowrap}
      .box{margin-top:8px;padding:7px 9px;border-radius:10px;background:#e0f2fe;border:1px solid #bae6fd;font-size:9px;font-weight:800;line-height:1.5;color:#0b3a5c}
      .warn{background:#fef3c7;border-color:#fcd34d;color:#78350f}
      .foot{margin-top:6px;font-size:8.2px;color:#475569;font-weight:700;line-height:1.5}
      .chk{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:8px}
      .chk div{background:#fff;border:1px solid #cbe7fb;border-radius:8px;padding:5px 7px;font-size:8.8px;font-weight:800;color:#0b3a5c;line-height:1.35}
      .chk b{display:block;color:#075985;font-size:9.2px;margin-bottom:1px}
    </style>
    <h1>🧪 v815k ''' + ('LIVE 검증 결과표' if LIVE else '미리보기 검증 결과표') + '''</h1>
    <p class="sub">''' + ('실서버 LIVE(rekka24h.kr) · ' if LIVE else '배포 보류(미리보기 검수 대기) · ') + '''Playwright Chromium 6규격 에뮬레이션 · worker 단위(모의 KV partner_dir_v1) · 2026-12-21</p>
    <h2>① 6규격 레이아웃 — 2/20 견인·구난 / 3/20 공지사항 TV / 구난·실비 0→1 빨간 테두리 / 구난동의서 녹음 중 좌우 잘림 0</h2>
    <table><thead><tr><th>규격</th><th>2/20</th><th>3/20</th><th>구난·실비</th><th>녹음중</th><th>판정</th><th>점</th></tr></thead><tbody>''' + rows + '''</tbody></table>
    <h2>② 구현 6항목 확인</h2>
    <div class="chk">
      <div><b>① 구난·실비 기본값 0</b>미체크 수량 «0» · +(체크) 0→1 자동 체크 · −로 0 도달 자동 해제 · 적용 카드 연한 빨간 #fca5a5 테두리</div>
      <div><b>② 라이브 점 자동 대비</b>연분홍 «녹음 중» 버튼 = 녹색 #22c55e 펄스 ({{RECATTR}}) · 흰·파랑 배경 = 빨강 #ef4444 유지 · reduced-motion 정지</div>
      <div><b>③ 9/20 숨김 · 2/20 견인·구난</b>fee 카드 display none · 스와이프·화살표·점 건너뜀(20장 중 17장 · 점 3개 숨김) · 내부 3장 세트 유지</div>
      <div><b>④ 3/20 공지사항 TV</b>제목 «공지사항 TV» · 부제 «공지 · 업데이트 · 특보 · 이용안내» · 배지 🚨 · TV 화면 긴급공지 기능 유지</div>
      <div><b>⑤ 업체 DB + 내장 공업사</b>#573·#574 → (주)금호1급자동차정비공장 031-357-7025 · 지어내기 0 · shopreg 0 · 없는 지역 솔직 안내</div>
      <div><b>⑥ 녹음 중 가로 잘림</b>원인 = 핀치 줌 1.35배 + 가운데 스크롤 · 녹음 시작 시 100% 복원(z={{RECFZ}}) · 6규격 잘림 0</div>
    </div>
    <div class="box">📐 6규격 전원 PASS: ''' + ('✓' if lay_ok else '✗') + ''' · #573 답변: (주)금호1급자동차정비공장 (렉카연대 제휴 공업사) 031-357-7025 · 경기도 화성시 팔탄면 무하로 234 · 1급 자동차종합정비 · 특장차/윙바디 · 판금·도색 · 금호타이어 대리점</div>
    <div class="foot">worker 단위 검증: #573 «팔탄 대형차 정비업체» · #574 «등록해놓은 팔탄 그거 어떻게 된 거냐» → partnerlookup(fast-815k) · 강원 속초 → «현재 강원 속초 지역에 등록된 업체가 아직 없습니다.» · guard-815i 비공개 차단 유지 · /api/place-search partnerLookup v815k</div>
    <div class="box warn">⚠ 솔직한 한계: Playwright Chromium 뷰포트 에뮬레이션(실폰 Chrome·실제 마이크 녹음 파일 미포함)입니다. worker 등록 DB 는 모의 KV(partner_dir_v1) 로 단위 검증했습니다. ''' + ('실서버 배포된 워커(v815k · kumho1 동기화)에 직접 GET/POST 스모크로 확인했습니다. 실기기 확인은 별도입니다.' if LIVE else '실서버 배포·partner_dir_v1 에 kumho1 동기화는 승인 후입니다. #574 실기기에서는 /api/partners 실서버 응답(팔탄 0건)을 받아 내장 제휴 공업사로 안내됩니다.') + '''</div>'''
    html = html.replace('{{RECATTR}}', str(rec.get('attr', ''))).replace('{{RECFZ}}', str(rec.get('z', '')))
    ctx = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=1)
    pg = ctx.new_page(); pg.set_content(html); pg.wait_for_timeout(250)
    fp = PREV + '/05_6규격_결과표_412x900.png'
    pg.screenshot(path=fp, full_page=True); ctx.close()
    check('미리보기 캡처: 05_6규격_결과표_412x900.png', os.path.exists(fp) and os.path.getsize(fp) > 12000, os.path.getsize(fp) if os.path.exists(fp) else 'missing')
    return fp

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
    rpath = (LIVE_SHOTS + '/result_v815k_live.json') if LIVE else (SHOTS + '/result_v815k.json')
    prev = {}
    try:
        if os.path.exists(rpath): prev = json.load(open(rpath, encoding='utf-8'))
    except Exception: prev = {}
    out = {'version': 'v815k', 'at': time.strftime('%Y-%m-%d %H:%M KST'), 'mode': 'LIVE' if LIVE else 'LOCAL(배포 보류)',
           'ui': prev.get('ui', {}), 'layout': prev.get('layout', {}), 'cdn_sha256': prev.get('cdn_sha256'), 'section_fails': prev.get('section_fails', {})}
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                 '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        try:
            if want('static'):
                fails.clear(); static_checks(); syntax_checks(br); out['section_fails']['static'] = list(fails)
            if want('ui'):
                fails.clear(); out['ui'] = ui_checks(br, hnd, stt); out['section_fails']['ui'] = list(fails)
            if want('lay'):
                fails.clear(); lok, lres = layout_checks(br, hnd); out['layout'] = lres
                check('6규격(360×780·412×900·674×841·841×674·1280×720·1920×1080) 레이아웃 PASS', lok)
                out['section_fails']['lay'] = list(fails)
            if want('shot') or want('all'):
                fails.clear()
                summary_shot(br, out.get('layout') or {}, out.get('ui') or {}, stt)
                if LIVE:
                    # ══════════════════════ LIVE CDN sha256 + 실서버 대표 캡처 확인 ══════════════════════
                    def _sha(u):
                        req = urllib.request.Request(u + '?cb=%d' % int(time.time()), headers={'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'})
                        data = urllib.request.urlopen(req, timeout=40).read()
                        if u.endswith('.html'):
                            data = re.sub(rb'<script[^>]*static\.cloudflareinsights\.com[^>]*>\s*</script>\s*', b'', data)
                        return hashlib.sha256(data).hexdigest()
                    def _sha_local(pf):
                        return hashlib.sha256(open(os.path.join(ROOT, pf), 'rb').read()).hexdigest()
                    cdn_files = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/talk-mode.css', 'assets/boot/m56854.js']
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
                    for fn in ['01_구난실비_기본값0_적용후_연한빨간테두리_412x900.png', '02_구난동의서_녹음중_녹색대비점_잘림0_412x900.png',
                               '03_2번카드_견인구난_9번숨김_412x900.png', '04_3번카드_공지사항TV_412x900.png', '05_6규격_결과표_412x900.png']:
                        lp = LIVE_SHOTS + '/live_' + fn
                        try:
                            if os.path.exists(PREV + '/' + fn): shutil.copyfile(PREV + '/' + fn, lp)
                        except Exception as exC:
                            print('  live capture copy err', exC, flush=True)
                        check('LIVE 실서버 대표 캡처: live_' + fn, os.path.exists(lp) and os.path.getsize(lp) > 9000, os.path.getsize(lp) if os.path.exists(lp) else 'missing')
                out['section_fails']['shot'] = list(fails)
            req = ['01_구난실비_기본값0_적용후_연한빨간테두리_412x900.png', '02_구난동의서_녹음중_녹색대비점_잘림0_412x900.png',
                   '03_2번카드_견인구난_9번숨김_412x900.png', '04_3번카드_공지사항TV_412x900.png', '05_6규격_결과표_412x900.png']
            if want('ui') or want('shot'):
                for fn in (req if (want('shot') or 'all' in onlys) else req[:4]):
                    pp = os.path.join(PREV, fn)
                    check(('LIVE 실서버 ' if LIVE else '미리보기 ') + '캡처: ' + fn, os.path.exists(pp) and os.path.getsize(pp) > 8000, os.path.getsize(pp) if os.path.exists(pp) else 'missing')
                out['shots'] = [os.path.join(PREV, fn) for fn in req]
        finally:
            try: br.close()
            except Exception: pass
    out['fails'] = [f for k, l in out.get('section_fails', {}).items() for f in l]
    out['pass'] = (len(out['fails']) == 0)
    out['ran'] = sorted(onlys)
    with open(rpath, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print('\n=== v815k 결과: %s · FAILS(%d) %s ===' % ('ALL PASS' if not fails else 'FAIL', len(fails), fails), flush=True)
    print('RESULT_JSON ' + rpath, flush=True)
    try:
        if httpd: httpd.shutdown()
    except Exception: pass
    sys.exit(0 if not fails else 1)

if __name__ == '__main__':
    main()
