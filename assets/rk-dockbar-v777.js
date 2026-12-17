/* ══════════════════════════════════════════════════════════════════════════
   v777 — 📊 고정 카테고리 탭(1줄째) + 가로 스크롤 막대바(2줄째) → 위 LIVE TV 모니터
   사장님 지시(2026-12-17):
     "고정 카테고리 탭 · 가로로 쓸어 넘기는 막대바 · 톡 누르면 위 큰 모니터로"
     "자주 누른 게 앞쪽으로 오게" · "63개 메뉴를 다 넣어라"
     "맥락이 같은것끼리 묶자 / 연관성 있는것끼리"
     "화면은 전체 짤리지 않게 채우고" · "네비게이션도 위치와 연관 있는데"
     "동의서 표준요금계산서 만능도 셋트" · "세금계산서도 포함되겠다"
     "외국인도 출동·관제·카메라·내비·요금을 바로 쓸 수 있게 다국어 통역 빠른 전환"

   · 자리   : LIVE TV 모니터「바로 아래」 — 아래로 쓸어 내려도 탭 줄은 화면 위에 붙어 있다(sticky)
   · 1줄째 : 고정 카테고리 탭 — 자주·전체 + 6대 맥락 세트
              관제·현장 / 요금·서류 / 방송·즐길거리 / 소통·영상 / 긴급·안심 / 내 차·생활
              + 오른쪽 끝 «통역» 단추(5개국어 빠른 전환 · 길게 누르면 언어가 바뀐다)
   · 2줄째 : 가로 막대바 — 63개 메뉴 전체를 손가락으로 쓸어 넘긴다(LIVE TV 채널 줄과 같은 모양)
              「자주·전체」는 많이 누른 메뉴가 앞쪽으로 자동 정렬(localStorage 에 횟수·최근 시각)
   · 맥락 세트(탭 안의 순서 = 현장 일의 흐름)
      관제·현장   : 전국 미니맵 → 내 주변 관제 → 도로 CCTV → 만능 카메라 → 위치/내비 → 레키 음성
                   → 사고 증거 카메라 → 도로 주의보 → 업체 검색 → 물류 ERS → 업체 등록
      요금·서류   : 만능/사업자 OCR → 표준요금계산서 → 견인·구난 동의서 → 청구·세금계산서
                   → 문서 → 문서함 → 계약서 체크 → 라이드청구(관리자)
      방송·즐길거리: LIVE TV(YTN·KBS) → 유튜브 → 레키 노래방 → 라디오 → 네이버 → 유튜브·네이버 검색
      소통·영상   : 레키 숏폼 → 레키 메신저 → 모임방 → 5개국어 통역 → 홈페이지 → 블로그
                   → 안내영상 → 이용안내 → 명함 → 광고·제휴 → 사장 홍보
      긴급·안심   : 긴급 비상콜 → 전화 → 1599-4984 → 문자 → 보험·비상연락처
                   → 안심위치 → 사고 증거 카메라 → 사고 제보 유튜브
      내 차·생활  : 내 차 등록 → 내 차 정보 → 소모품·검사 → 주차 → 세차 → 날씨 → 생활편의
                   → 차 가계부 → 운전 운세 → 생활편의 10종 → 휴게소
   · 한 세트 연결(모니터 안에서 바로 옆 단계로)
      ① 위치·이동 : 내 위치·위치전송 ↔ 내비게이션 ↔ 주변 CCTV · 휴게소 · 주유소
      ② 서류·요금 : 만능 카메라 → 표준요금계산서 → 견인·구난 동의서 → 청구·세금계산서
   · 톡    : 위 큰 모니터에 그 메뉴 화면(미리보기 카드)이 뜬다 — 모니터가 화면 밖이면 부드럽게 끌어 올린다
   · 두 번 톡 : 그 화면이 모니터 가득(전체화면)
   · 잠금   : 관리자·전국 관제는 자물쇠 표시, 열 때 4984 비밀번호(기존 잠금 그대로)
   이모지 금지 — 그림문자는 앱의 SVG(#rk-ico-sprite)만 쓴다.
   독립 모듈: 대문(#rkla)이 다시 그려져도 스스로 자리를 되찾는다. 대문 코드는 건드리지 않는다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkDock776) return;
  window.__rkDock776 = 1;

  var USE_KEY = 'rk-dock-use-v777';
  var CAT_KEY = 'rk-dock-cat-v777';
  var TR_KEY = 'rk-tr-lang-v1';                 /* 앱의 통역 언어 열쇠(외국인 통역 창과 같은 값) */

  /* ── 1줄째 : 고정 카테고리 탭 — 자주·전체 + 6대 맥락 세트 ─────────────── */
  var CATS = [
    { k: 'hot', t: '자주·전체', d: '많이 누른 메뉴부터 — 63개 전체' },
    { k: 'field', t: '관제·현장', d: '전국 미니맵 · 내 주변 관제 · 도로 CCTV · 만능 카메라 · 위치/내비' },
    { k: 'doc', t: '요금·서류', d: '만능·사업자 OCR · 표준요금계산서 · 견인 동의서 · 청구·세금계산서' },
    { k: 'fun', t: '방송·즐길거리', d: 'LIVE TV(YTN·KBS) · 유튜브 · 레키 노래방 · 라디오 · 네이버' },
    { k: 'soc', t: '소통·영상', d: '레키 숏폼 · 레키 메신저 · 모임방 · 5개국어 통역' },
    { k: 'safe', t: '긴급·안심', d: '5대 긴급신고 · 3터치 비밀 SOS · 안심위치 · 사고 제보' },
    { k: 'car', t: '내 차·생활', d: '내 차 소모품·검사 · 주유·충전·주차 · 세차·날씨 · 생활편의' }
  ];
  var FIELDS = ['field', 'doc', 'fun', 'soc', 'safe', 'car'];

  /* 탭 안 순서 = 현장 일의 흐름 (한 메뉴가 두 맥락에 들어갈 수 있다 — 카메라·위치·유튜브) */
  var CAT_ORDER = {
    field: ['obs', 'meet', 'cctv', 'cam', 'now', 'navi', 'talk', 'stampcam', 'roadwarn', 'search', 'erp', 'reg'],
    doc: ['cam', 'km', 'fee', 'consent', 'tax', 'docs', 'docsbox', 'lf_contract', 'bill'],
    fun: ['tv', 'yt', 'karaoke', 'radio', 'naver', 'search2'],
    soc: ['shorts', 'messenger', 'grp', 'lf_translate', 'site', 'blog', 'guidevideo', 'faq', 'card', 'promo', 'lf_biz'],
    safe: ['sos', 'call', 'tel1599', 'sms1599', 'insurnote', 'now', 'stampcam', 'yt'],
    car: ['carreg', 'carinfo', 'consum', 'lf_inspect', 'fuel', 'parking', 'wash', 'life', 'lifeconv', 'carledger', 'luck',
      'lf_proof', 'lf_sos', 'lf_ledger', 'lf_ripoff', 'lf_sleep', 'lf_pillar', 'lf_dinner', 'lf_medicine', 'lf_school', 'lf_roulette', 'reststop']
  };

  /* 모니터 안에서 «바로 옆 단계»로 넘어가는 한 세트 */
  var SETS = [
    {
      k: 'loc', t: '위치·이동',
      title: '위치·이동 한 세트 — 내 위치·위치전송 ↔ 내비게이션 ↔ 주변 CCTV·휴게소·주유소',
      ids: ['now', 'navi', 'cctv', 'reststop', 'fuel'],
      lb: { now: '내 위치·위치전송', navi: '내비게이션(티맵·카카오·네이버)', cctv: '주변 CCTV', reststop: '휴게소·졸음쉼터', fuel: '주유·충전소' },
      sh: { now: '내 위치', navi: '내비', cctv: '주변 CCTV', reststop: '휴게소', fuel: '주유소' }
    },
    {
      k: 'docset', t: '서류·요금',
      title: '서류·요금 한 세트 — 만능 카메라 → 표준요금계산서 → 견인·구난 동의서 → 청구·세금계산서',
      ids: ['cam', 'km', 'fee', 'consent', 'tax'],
      lb: { cam: '만능/사업자 OCR 카메라', fee: '표준요금계산서', consent: '견인·구난 동의서', tax: '청구·세금계산서' },
      sh: { cam: '만능 카메라', km: '거리계산 지도', fee: '표준요금', consent: '동의서', tax: '세금계산서' }
    }
  ];
  function setOf(id) { for (var i = 0; i < SETS.length; i++) if (SETS[i].ids.indexOf(id) >= 0) return SETS[i]; return null; }
  function inSet(id) { return !!setOf(id); }

  /* 대문 63개에는 따로 없는 «견인차 거리계산 지도» — 요금 계산 안의 거리 산정(지도)을 단독 칸으로 */
  var KM = { id: 'km', label: '거리계산', name: '견인차 거리계산 지도', ico: 'i-map', g: ['#22c55e', '#15803d'] };

  /* 5개국어 통역 — 앱의 외국인 통역 창(openBfTranslate)과 같은 언어 열쇠를 쓴다 */
  var LANGS = [{ k: 'ko', lb: '한국어', sh: 'KO' }, { k: 'en', lb: 'English', sh: 'EN' }, { k: 'zh', lb: '中文', sh: '中文' },
    { k: 'ja', lb: '日本語', sh: '日本語' }, { k: 'vi', lb: 'Tiếng Việt', sh: 'VI' }];

  var S = { cat: 'hot', apps: [], order: [], catOf: {}, use: {}, picked: '', t: 0, lastTap: { id: '', at: 0 }, scroll: {}, q: '', find: 0 };

  function $(s) { try { return document.querySelector(s); } catch (e) { return null; } }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function svgIco(id) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#' + id + '"/></svg>'; }
  function sLock() { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.4"/><path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5"/></svg>'; }
  function sGlobe() { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.4"/><path d="M3.6 12h16.8M12 3.6c2.2 2.3 3.3 5.2 3.3 8.4s-1.1 6.1-3.3 8.4c-2.2-2.3-3.3-5.2-3.3-8.4S9.8 5.9 12 3.6z"/></svg>'; }
  function sPen() { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4.2L20 8.2a2.3 2.3 0 0 0-3.2-3.2L5 16.8z"/><path d="M14.6 6.6 17.4 9.4"/></svg>'; }
  function sX() { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'; }
  function svgLink() { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M10 13.5a3.6 3.6 0 0 0 5.1 0l2.3-2.3a3.6 3.6 0 0 0-5.1-5.1L11 7.4"/><path d="M14 10.5a3.6 3.6 0 0 0-5.1 0l-2.3 2.3a3.6 3.6 0 0 0 5.1 5.1L13 16.6"/></svg>'; }
  function toast(m) {
    try { var t = $('#rkla-toast'); if (!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('on'); }, 2200); } catch (e) {}
  }

  /* ── 2. 자주 누른 순서 ────────────────────────────────────────────────── */
  function readUse() {
    var o = null;
    try { o = JSON.parse(lsGet(USE_KEY) || 'null'); } catch (e) {}
    if (!o || typeof o !== 'object') o = {};
    S.use = o; return o;
  }
  function bumpUse(id) {
    if (!id) return;
    var u = S.use[id];
    if (!u || typeof u !== 'object') u = { n: 0, t: 0 };
    u.n = (Number(u.n) || 0) + 1;
    u.t = Date.now();
    S.use[id] = u;
    lsSet(USE_KEY, JSON.stringify(S.use));
  }
  function score(id) {
    var u = S.use[id]; if (!u) return -1;
    var n = Number(u.n) || 0, t = Number(u.t) || 0;
    return n + ((Date.now() - t) < 7 * 86400000 ? 1.5 : 0);
  }
  function sortByUse(list) {
    var base = {}; for (var i = 0; i < S.order.length; i++) base[S.order[i]] = i;
    return list.slice().sort(function (a, b) {
      var sa = score(a.id), sb = score(b.id);
      if (sb !== sa) return sb - sa;
      var ta = (S.use[a.id] && Number(S.use[a.id].t)) || 0, tb = (S.use[b.id] && Number(S.use[b.id].t)) || 0;
      if (tb !== ta) return tb - ta;
      return (base[a.id] == null ? 999 : base[a.id]) - (base[b.id] == null ? 999 : base[b.id]);
    });
  }

  /* ── 3. 앱 목록(대문이 준비 전이면 잠시 뒤 다시) ────────────────────────── */
  function buildCatMap() {
    var m = {};
    for (var f = 0; f < FIELDS.length; f++) {
      var arr = CAT_ORDER[FIELDS[f]] || [];
      for (var i = 0; i < arr.length; i++) {
        var id = arr[i];
        if (!m[id]) m[id] = [];
        if (m[id].indexOf(FIELDS[f]) < 0) m[id].push(FIELDS[f]);
      }
    }
    return m;
  }
  function buildBaseOrder() {
    var out = [], seen = {};
    for (var f = 0; f < FIELDS.length; f++) {
      var arr = CAT_ORDER[FIELDS[f]] || [];
      for (var i = 0; i < arr.length; i++) { if (seen[arr[i]]) continue; seen[arr[i]] = 1; out.push(arr[i]); }
    }
    return out;
  }
  function loadApps() {
    var api = window.rkLauncher753;
    if (!api || typeof api.apps !== 'function') return false;
    var raw = api.apps() || [];
    if (!raw.length) return false;
    var cmap = buildCatMap(), cio = {};
    for (var cf = 0; cf < FIELDS.length; cf++) {
      var ca = CAT_ORDER[FIELDS[cf]] || [];
      for (var ci = 0; ci < ca.length; ci++) {
        if (!cio[ca[ci]]) cio[ca[ci]] = {};
        if (cio[ca[ci]][FIELDS[cf]] == null) cio[ca[ci]][FIELDS[cf]] = ci;
      }
    }
    var base = buildBaseOrder(), bix = {};
    for (var b = 0; b < base.length; b++) bix[base[b]] = b;
    var out = [];
    for (var i = 0; i < raw.length; i++) {
      var a = raw[i]; if (!a || !a.id) continue;
      var m = null; try { m = window.rklaAppMeta ? window.rklaAppMeta(a.id) : null; } catch (e) {}
      out.push({
        id: a.id, label: a.label || a.name || a.id, name: a.name || a.label || a.id,
        lock: !!a.lock, cats: cmap[a.id] || [], cio: cio[a.id] || {},
        ix: bix[a.id] == null ? 900 + i : bix[a.id],
        ico: (m && m.ico) || 'i-grid', g: (m && m.g) || ['#38bdf8', '#2563eb']
      });
    }
    /* 거리계산 지도를 요금·서류 흐름에 끼워 넣는다(만능 카메라 다음, 표준요금계산서 앞) */
    if (!out.some(function (x) { return x.id === KM.id; })) {
      out.push({ id: KM.id, label: KM.label, name: KM.name, lock: false, cats: ['doc'], cio: { doc: 1 },
        ix: -1, ico: KM.ico, g: KM.g });
    }
    S.catOf = cmap;
    S.apps = out;
    S.order = out.slice().sort(function (x, y) { return x.ix - y.ix; }).map(function (a) { return a.id; });
    return true;
  }

  /* 견인차 거리계산 지도 — 요금 계산 창을 열고 «견인거리 산정(출발지→도착지·지도)» 칸을 펼쳐 준다 */
  function runKm() {
    var opened = false;
    try { if (typeof window.openCalculator === 'function') { window.openCalculator(); opened = true; } } catch (e0) {}
    if (!opened) {
      try { if (typeof window.openCalcWithKm === 'function') { window.openCalcWithKm(); opened = true; } } catch (e1) {}
    }
    setTimeout(function () {
      var box = document.getElementById('calc-dist-box');
      if (box) { try { box.open = true; } catch (e) {} try { if (typeof window.calcScrollTo === 'function') window.calcScrollTo(box, 'start'); } catch (e2) {} }
      var mp = document.getElementById('cd-map');
      if (mp) { try { mp.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e3) {} }
      var to = document.getElementById('cd-to');
      if (to) { try { to.focus(); } catch (e4) {} }
    }, 700);
    if (!opened) toast('거리계산 지도를 여는 중입니다 — 요금계산에서 [견인거리 산정]을 펼쳐 주세요');
    return opened;
  }
  /* 대문 앱 목록에 없는 «거리계산 지도» 칸도 모니터에 제대로 뜨게 — 메타·실행을 감싼다 */
  function wrapKm() {
    try {
      var pm = window.rklaAppMeta;
      if (pm && !pm.__rkKm) {
        var nm = function (id) {
          if (id === KM.id) return { id: KM.id, name: KM.name, label: KM.label, ico: KM.ico, g: KM.g };
          return pm(id);
        };
        nm.__rkKm = 1;
        window.rklaAppMeta = nm;
      }
    } catch (e) {}
    try {
      var pr = window.rklaRunApp;
      if (pr && !pr.__rkKm) {
        var nr = function (id) { if (id === KM.id) return runKm(); return pr(id); };
        nr.__rkKm = 1;
        window.rklaRunApp = nr;
      }
    } catch (e2) {}
  }

  /* ── 4. 그리기 ─────────────────────────────────────────────────────────── */
  function matchQ(a, q) {
    if (!q) return true;
    var t = String(q).toLowerCase().replace(/\s+/g, '');
    var hay = (a.label + ' ' + a.name).toLowerCase().replace(/\s+/g, '');
    if (hay.indexOf(t) >= 0) return true;
    try { if (window.rklaFindApp && window.rklaFindApp(q) === a.id) return true; } catch (e) {}
    return false;
  }
  function listOf(cat, noQ) {
    /* 글로 찾는 중이면 분야를 넘어 63개 전체에서 찾는다 */
    if (S.q && !noQ) return sortByUse(S.apps).filter(function (a) { return matchQ(a, S.q); });
    if (cat === 'hot') return sortByUse(S.apps);
    var l = [], unmapped = [], k = cat;
    for (var i = 0; i < S.apps.length; i++) {
      var a = S.apps[i];
      if (a.cats && a.cats.length) { if (a.cats.indexOf(cat) >= 0) l.push(a); }
      else if (cat === 'car') unmapped.push(a);        /* 어디에도 안 끼인 새 메뉴는 내 차·생활 끝에 */
    }
    if (unmapped.length) { unmapped.sort(function (x, y) { return x.ix - y.ix; }); l = l.concat(unmapped); }
    l.sort(function (x, y) {
      var a = (x.cio && x.cio[k] != null) ? x.cio[k] : 900, b = (y.cio && y.cio[k] != null) ? y.cio[k] : 900;
      if (a !== b) return a - b;
      return x.ix - y.ix;
    });
    return l;
  }
  function catName() { for (var i = 0; i < CATS.length; i++) if (CATS[i].k === S.cat) return CATS[i].t; return '전체'; }
  function tabsHtml() {
    var h = '';
    for (var i = 0; i < CATS.length; i++) {
      var c = CATS[i];
      h += '<button type="button" class="rkdb-tab' + (S.cat === c.k ? ' on' : '') + '" data-rkdb-cat="' + c.k + '"'
        + ' role="tab" aria-selected="' + (S.cat === c.k ? 'true' : 'false') + '" title="' + esc(c.d) + '">'
        + esc(c.t) + '<i>' + listOf(c.k, 1).length + '</i></button>';
    }
    return h;
  }
  function itemHtml(a, inGroup) {
    var on = S.picked === a.id;
    return '<button type="button" class="rkdb-item' + (on ? ' on' : '') + (a.lock ? ' locked' : '') + (inGroup ? ' in-set' : '') + '"'
      + ' data-rkdb-app="' + esc(a.id) + '" role="option" aria-selected="' + (on ? 'true' : 'false') + '"'
      + ' aria-label="' + esc(a.name + (a.lock ? ' — 4984 잠금' : '') + ' — 위 모니터에서 열기, 두 번 톡 하면 가득 보기') + '"'
      + ' title="' + esc(a.name) + '">'
      + '<i class="rkdb-ic" style="--g1:' + a.g[0] + ';--g2:' + a.g[1] + '">' + svgIco(a.ico) + '</i>'
      + '<b>' + esc(a.label) + '</b>'
      + (a.lock ? '<span class="rkdb-lk" aria-hidden="true">' + sLock() + '</span>' : '')
      + '</button>';
  }
  function paintBar() {
    var bar = $('#rk-dock-bar'); if (!bar) return;
    /* 다시 그리기 전에 «지금 왼쪽 끝에 보이던 칸»을 기억 — 순서가 바뀌어도 보던 자리가 튀지 않게 */
    var anchor = '', oldItems = bar.querySelectorAll('.rkdb-item'), rb0 = bar.getBoundingClientRect();
    for (var q = 0; q < oldItems.length; q++) {
      if (oldItems[q].getBoundingClientRect().right > rb0.left + 2) { anchor = oldItems[q].getAttribute('data-rkdb-app'); break; }
    }
    var list = listOf(S.cat), h = '', run = [], runSet = null;
    function flush() {
      if (!run.length) return;
      if (run.length > 1 && runSet && run.length === runSet.ids.length) {   /* 세트가 통째로 한 줄에 모였을 때만 묶음 */
        h += '<span class="rkdb-setgroup" role="group" aria-label="' + esc(runSet.title) + '"><i class="rkdb-settag">' + svgLink() + esc(runSet.t) + '</i>'
          + run.map(function (a) { return itemHtml(a, 1); }).join('') + '</span>';
      } else { for (var ri = 0; ri < run.length; ri++) h += itemHtml(run[ri]); }   /* 세트가 다 모이지 않았으면 그냥 한 칸씩 */
      run = []; runSet = null;
    }
    for (var i = 0; i < list.length; i++) {
      var a = list[i], st = setOf(a.id);
      if (st) { if (runSet !== st) flush(); runSet = st; run.push(a); continue; }
      flush();
      h += itemHtml(a);
    }
    flush();
    bar.innerHTML = h;
    bar.setAttribute('data-n', String(list.length));
    bar.setAttribute('aria-label', catName() + ' 메뉴 ' + list.length + '개 — 좌우로 쓸어 넘기고 톡 누르면 위 모니터에서 열립니다');
    try {
      var keep = S.scroll[S.cat] || 0;
      if (anchor) {
        var el0 = bar.querySelector('[data-rkdb-app="' + anchor + '"]');
        if (el0) keep = bar.scrollLeft + (el0.getBoundingClientRect().left - bar.getBoundingClientRect().left) - 6;
      }
      bar.scrollLeft = Math.max(0, keep);
    } catch (e) {}
    paintEdge();
  }
  /* 탭 줄 그리기 — 처음 열 때는 «맨 왼쪽 탭부터»(스크롤 0), 탭을 직접 눌렀을 때만 그 탭이 보이게 맞춘다 */
  function paintTabs(opt) {
    var box = $('#rk-dock-tabs'); if (!box) return;
    var sl = box.scrollLeft;
    box.innerHTML = tabsHtml();
    if (opt && opt.left) { try { box.scrollLeft = 0; } catch (e0) {} return; }
    if (opt && opt.keep) { try { box.scrollLeft = sl; } catch (e1) {} return; }
    var on = box.querySelector('.rkdb-tab.on');
    var first = box.querySelector('.rkdb-tab');
    /* 켜진 탭이 왼쪽 끝의 첫 탭이면 굳이 움직이지 않는다 */
    if (on && first && on === first) { try { box.scrollLeft = 0; } catch (e2) {} return; }
    if (on) {
      try {
        var br = box.getBoundingClientRect(), ar = on.getBoundingClientRect();
        if (ar.left < br.left + 2 || ar.right > br.right - 2) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      } catch (e3) {}
    }
  }
  function paintEdge() {
    var bar = $('#rk-dock-bar'), root = $('#rk-dock');
    if (!bar || !root) return;
    var max = bar.scrollWidth - bar.clientWidth;
    root.classList.toggle('rkdb-at-l', bar.scrollLeft <= 2);
    root.classList.toggle('rkdb-at-r', max <= 2 || bar.scrollLeft >= max - 2);
  }
  function paintPicked() {
    var st = null;
    try { st = (window.rklaLive && window.rklaLive.state) ? window.rklaLive.state() : null; } catch (e) {}
    var on = st && st.order && st.order.length ? st.order[st.order.length - 1] : '';
    if (on && on !== S.picked) S.picked = on;
    paintSetBar();
    var chips = document.querySelectorAll('#rk-dock-bar .rkdb-item');
    for (var i = 0; i < chips.length; i++) {
      var b = chips[i].getAttribute('data-rkdb-app') === S.picked;
      chips[i].classList.toggle('on', b);
      chips[i].setAttribute('aria-selected', b ? 'true' : 'false');
    }
  }

  /* ── 4-b. 5개국어 통역 — 탭 줄 오른쪽 끝 «통역» 단추 ───────────────────── */
  function trLang() {
    var k = lsGet(TR_KEY) || 'en';
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i].k === k) return LANGS[i];
    return LANGS[1];
  }
  function paintTr() {
    var b = $('#rk-dock-tr'); if (!b) return;
    var l = trLang();
    b.innerHTML = sGlobe() + '<span>' + esc(l.sh) + '</span>';
    b.setAttribute('aria-label', '통역 — 지금 ' + l.lb + ' · 톡하면 통역 창, 길게 누르면 언어가 바뀝니다');
    b.setAttribute('title', '통역 ' + l.lb + ' · 길게 누르면 언어 전환');
  }
  function cycleTr() {
    var cur = trLang().k, ix = 0;
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i].k === cur) ix = i;
    var nx = LANGS[(ix + 1) % LANGS.length];
    lsSet(TR_KEY, nx.k);
    try { if (typeof window.rkTrLangSet === 'function') window.rkTrLangSet(nx.k); } catch (e) {}
    paintTr(); paintSetBar();
    toast('통역 언어 — ' + nx.lb + (nx.k === 'ko' ? '' : ' (위 외국어 / 아래 한국어)'));
  }
  function openTr(lang) {
    var l = lang || trLang().k;
    try { if (l !== 'ko') lsSet(TR_KEY, l); } catch (eT) {}
    try { if (typeof window.openBfTranslate === 'function') { window.openBfTranslate(l === 'ko' ? undefined : l); return true; } } catch (e0) {}
    try { if (typeof window.rkTrOpen === 'function') { window.rkTrOpen(l === 'ko' ? undefined : l); return true; } } catch (e1) {}
    try {
      var sh = document.getElementById('tr-sheet');
      if (sh) { sh.hidden = false; document.body.classList.add('tr-open'); return true; }
    } catch (e2) {}
    toast('통역 창을 여는 중입니다 — 잠시만요');
    return false;
  }

  function shellHtml() {
    return '<div class="rkdb-tabbar" id="rk-dock-tabbar">'
        + '<div class="rkdb-tabs" id="rk-dock-tabs" role="tablist" aria-label="고정 메뉴 분야 — 탭을 누르면 아래 막대바가 그 분야만 걸러집니다"></div>'
        + '<button type="button" class="rkdb-tr" id="rk-dock-tr" aria-label="통역 — 5개국어 빠른 전환"></button>'
        + '<button type="button" class="rkdb-pen" id="rk-dock-pen" aria-label="글로 쓰기 — 목소리가 안 될 때 여기에 써서 찾거나 레키에게 보냅니다" title="글로 쓰기(목소리가 안 될 때)">' + sPen() + '</button>'
      + '</div>'
      + '<div class="rkdb-find" id="rk-dock-find" hidden>'
        + '<span class="rkdb-find-ic" aria-hidden="true">' + sPen() + '</span>'
        + '<input type="text" id="rk-dock-q" autocomplete="off" enterkeyhint="search" aria-label="글로 찾기 — 메뉴 이름·레키에게 물어보기" placeholder="글로 찾기 — 메뉴 이름 · 레키에게 물어보기">'
        + '<button type="button" class="rkdb-find-go" id="rk-dock-ask" aria-label="레키에게 보내기">레키에게</button>'
        + '<button type="button" class="rkdb-find-x" id="rk-dock-qx" aria-label="글 찾기 닫기">' + sX() + '</button>'
      + '</div>'
      + '<div class="rkdb-barwrap">'
        + '<div class="rkdb-bar" id="rk-dock-bar" role="listbox" aria-label="메뉴 막대바 — 좌우로 쓸어 넘기고 톡 누르면 위 모니터에서 열립니다"></div>'
        + '<span class="rkdb-fade l" aria-hidden="true"></span><span class="rkdb-fade r" aria-hidden="true"></span>'
      + '</div>';
  }

  function node() { return $('#rk-dock'); }

  /* ── 5. 대문 안 제자리에 끼워 넣기 ─────────────────────────────────────── */
  function place() {
    var card = $('#rkla-live');
    if (!card) return false;
    var anchor = null;
    try { anchor = card.closest('.rkla-tv') || card; } catch (e) { anchor = card; }
    var host = anchor && anchor.parentElement;
    if (!host || !host.closest('#rkla')) return false;
    var el = node();
    if (!el) {
      el = document.createElement('section');
      el.id = 'rk-dock';
      el.className = 'rkdb';
      el.setAttribute('aria-label', '고정 메뉴 탭과 가로 막대바 — 톡 누르면 위 모니터에서 열립니다');
      el.innerHTML = shellHtml();
      el.addEventListener('click', onClick);
      el.addEventListener('scroll', onScroll, true);
      el.addEventListener('keydown', onKey);
      wireTr(el); wirePen(el);
    }
    if (el.parentElement !== host || el.previousElementSibling !== anchor) host.insertBefore(el, anchor.nextSibling);
    if (!el.getAttribute('data-ready')) {
      el.setAttribute('data-ready', '1');
      paintTabs({ left: 1 }); paintBar(); paintPicked(); paintTr();
    }
    return true;
  }

  /* 통역 단추 — 톡 = 통역 창 · 길게 누르면 언어가 바뀐다 */
  var trHold = null, trLong = 0;
  function wireTr(root) {
    var b = root.querySelector('#rk-dock-tr');
    if (!b || b.getAttribute('data-wired')) return;
    b.setAttribute('data-wired', '1');
    function down(ev) {
      trLong = 0;
      clearTimeout(trHold);
      trHold = setTimeout(function () { trLong = 1; cycleTr(); }, 520);
    }
    function up() { clearTimeout(trHold); }
    b.addEventListener('pointerdown', down);
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('pointerleave', up);
    b.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    b.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      if (trLong) { trLong = 0; return; }        /* 길게 눌러 언어를 바꾼 뒤에는 창을 열지 않는다 */
      openTr();
    });
  }

  /* 글쓰기 — 목소리가 안 될 때 언제든 타자로: 메뉴 찾기 + 레키에게 보내기 */
  function openFind(on) {
    var row = $('#rk-dock-find'); if (!row) return false;
    var want = (on == null) ? !!row.hidden : !!on;
    row.hidden = !want;
    S.find = want ? 1 : 0;
    var pen = $('#rk-dock-pen'); if (pen) pen.classList.toggle('on', want);
    if (want) {
      setTimeout(function () { var q = $('#rk-dock-q'); if (q) { try { q.focus(); } catch (e) {} } }, 40);
    } else {
      S.q = ''; var q2 = $('#rk-dock-q'); if (q2) q2.value = '';
      paintBar();
    }
    return want;
  }
  function roomHas(t) {
    try { var vs = document.getElementById('rk-vs'); return !!(vs && (vs.innerText || '').indexOf(t) >= 0); } catch (e) { return false; }
  }
  function fillV(t) {
    var i = document.getElementById('v-input'); if (!i) return false;
    try { i.value = t; i.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}
    try { i.focus(); } catch (e2) {}
    return true;
  }
  function askReki(text) {
    var t = String(text || '').trim(); if (!t) return false;
    toast('레키에게 보냅니다 — ' + (t.length > 18 ? t.slice(0, 18) + '…' : t));
    try { if (typeof window.rkVsOpen === 'function') window.rkVsOpen(); } catch (e0) {}
    try { var vs = document.getElementById('rk-vs'); if (vs && vs.hidden) vs.hidden = false; } catch (eV) {}
    setTimeout(function () {
      try { if (typeof window.rkTypeFocus === 'function') window.rkTypeFocus(); } catch (eT) {}
      if (!fillV(t)) {
        try { if (typeof window.rkAiRun === 'function') { window.rkAiRun(t); return; } } catch (e6) {}
        toast('레키 대화방을 열었습니다 — 입력창에 붙여 넣어 주세요');
        return;
      }
      /* 보내기 — 앱의 공식 전송 경로를 차례로 시도한다 */
      var sent = false;
      try { if (typeof window.submitVoiceForm === 'function') { window.submitVoiceForm({ preventDefault: function () {} }); sent = true; } } catch (e1) { sent = false; }
      if (!sent) { try { var f = document.querySelector('form.ask'); if (f && f.requestSubmit) { f.requestSubmit(); sent = true; } } catch (e2) {} }
      if (!sent) { try { var sd = document.getElementById('v-send'); if (sd) { sd.click(); sent = true; } } catch (e3) {} }
      /* 방에 글이 안 보이면 입력칸에 다시 채워 둔다 — «Enter(보내기) 한 번»이면 그대로 문의가 된다 */
      var tries = 0;
      (function again() {
        tries++;
        if (roomHas(t)) return;
        var j = document.getElementById('v-input');
        if (j && !String(j.value || '').trim()) fillV(t);
        if (tries < 4) setTimeout(again, 700);
      })();
    }, 480);
    return true;
  }
  function submitFind() {
    var q = ($('#rk-dock-q') || {}).value || S.q || '';
    q = String(q).trim();
    if (!q) { var i0 = $('#rk-dock-q'); if (i0) { try { i0.focus(); } catch (e) {} } return; }
    var hits = sortByUse(S.apps).filter(function (a) { return matchQ(a, q); });
    if (hits.length === 1) {                     /* 한 메뉴만 걸리면 바로 모니터로 */
      pick(hits[0].id, false, true);
      S.q = ''; var q1 = $('#rk-dock-q'); if (q1) q1.value = '';
      paintBar(); openFind(false);
      return;
    }
    askReki(q);                                  /* 여러 개거나 없으면 레키에게 물어본다 */
  }
  function wirePen(root) {
    var pen = root.querySelector('#rk-dock-pen');
    if (pen && !pen.getAttribute('data-wired')) {
      pen.setAttribute('data-wired', '1');
      pen.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        openFind(!S.find);
      });
    }
    var q = root.querySelector('#rk-dock-q');
    if (q && !q.getAttribute('data-wired')) {
      q.setAttribute('data-wired', '1');
      q.addEventListener('input', function () {
        S.q = String(q.value || '').trim();
        paintTabs({ keep: 1 }); paintBar();
      });
      q.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') { ev.preventDefault(); submitFind(); }
        else if (ev.key === 'Escape') { ev.preventDefault(); openFind(false); }
      });
      q.addEventListener('focus', function () { try { if (window.rkTypeBlur) window.rkTypeBlur(); } catch (e) {} });
    }
    var go = root.querySelector('#rk-dock-ask');
    if (go && !go.getAttribute('data-wired')) {
      go.setAttribute('data-wired', '1');
      go.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); submitFind(); });
    }
    var qx = root.querySelector('#rk-dock-qx');
    if (qx && !qx.getAttribute('data-wired')) {
      qx.setAttribute('data-wired', '1');
      qx.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); openFind(false); });
    }
  }

  function boot() {
    if (!loadApps()) { setTimeout(boot, 260); return; }
    readUse();
    wrapKm();
    var c = lsGet(CAT_KEY);
    if (c) { for (var i = 0; i < CATS.length; i++) if (CATS[i].k === c) S.cat = c; }
    place();
    try {
      new MutationObserver(function () { schedule(); }).observe(document.documentElement, { childList: true, subtree: true });
    } catch (e) {}
    [300, 1200, 2600, 5000].forEach(function (ms) { setTimeout(function () { if (!node()) place(); }, ms); });
    try {
      var lv = $('#rkla-live');
      if (lv) {
        var sv = 0;
        new MutationObserver(function () {
          if (sv) return;
          sv = setTimeout(function () { sv = 0; paintSetBar(); }, 70);
        }).observe(lv, { childList: true, subtree: true });
      }
    } catch (e2) {}
  }
  var waiting = 0;
  function schedule() {
    if (waiting) return;
    waiting = setTimeout(function () {
      waiting = 0;
      if (!node()) { place(); return; }
      var el = node();
      if (!el.parentElement || !el.parentElement.closest('#rkla')) place();
    }, 90);
  }

  /* ── 6. 누르기 — 톡 = 모니터로 · 두 번 톡 = 모니터 가득 ────────────────── */
  function onClick(ev) {
    var t = ev.target; if (!t || !t.closest) return;
    var tab = t.closest('[data-rkdb-cat]');
    if (tab) {
      ev.preventDefault(); ev.stopPropagation();
      var k = tab.getAttribute('data-rkdb-cat');
      if (!k || k === S.cat) return;
      var b0 = $('#rk-dock-bar'); S.scroll[S.cat] = b0 ? b0.scrollLeft : 0;
      S.cat = k; lsSet(CAT_KEY, k);
      paintTabs(); paintBar();
      return;
    }
    var item = t.closest('[data-rkdb-app]');
    if (item) {
      ev.preventDefault(); ev.stopPropagation();
      var id = item.getAttribute('data-rkdb-app'); if (!id) return;
      var now = Date.now();
      var dbl = (S.lastTap.id === id) && (now - S.lastTap.at < 420);
      S.lastTap = { id: id, at: dbl ? 0 : now };
      pick(id, dbl, true);   /* 막대바에서 직접 눌렀으면 바를 움직이지 않는다(손가락 밑에서 칸이 흐르면 두 번 톡이 어긋난다) */
      return;
    }
  }
  function onScroll(ev) {
    var t = ev.target;
    if (!t || !t.id || t.id !== 'rk-dock-bar') return;
    S.scroll[S.cat] = t.scrollLeft;
    paintEdge();
  }
  function onKey(ev) {
    var t = ev.target; if (!t || !t.closest) return;
    if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
    var bar = $('#rk-dock-bar'); if (!bar) return;
    if (bar.scrollWidth <= bar.clientWidth) return;
    ev.preventDefault();
    bar.scrollLeft += (ev.key === 'ArrowRight' ? 1 : -1) * Math.round(bar.clientWidth * 0.7);
  }

  function pick(id, full, fromBar) {
    var wasFull = false;
    try { var st0 = (window.rklaLive && window.rklaLive.state) ? window.rklaLive.state() : null; if (st0) wasFull = (st0.full === id); } catch (e0) {}
    var wantFull = full ? !wasFull : wasFull;   /* 두 번 톡 = 가득 ↔ 원래대로 · 한 번 톡 = 보던 그대로 */
    var ok = false;
    if (window.rklaLive && typeof window.rklaLive.pick === 'function') {
      try { ok = window.rklaLive.pick(id); } catch (e) { ok = false; }
    }
    if (!ok) {
      try { if (window.rklaRunApp) window.rklaRunApp(id); } catch (e2) {}
      return;
    }
    bumpUse(id);
    S.picked = id;
    paintPicked();
    if (id === KM.id) { wrapKm(); runKm(); }
    if (inSet(id) && !fromBar) showSetInBar();
    if (wantFull) {
      setTimeout(function () {
        var b = document.querySelector('#rkla-live [data-pane="' + id + '"] .rkla-live-exp');
        if (b && b.getAttribute('data-rkl') === 'fill') { try { b.click(); } catch (e) {} }
      }, 30);
    }
    showMonitor();
    clearTimeout(S.t);
    (function sched(ms) {
      S.t = setTimeout(function () {
        if (!node()) return;
        if (Date.now() - S.lastTap.at < 900) { sched(700); return; }
        paintTabs({ keep: 1 }); paintBar(); paintPicked();
        try {
          var bar = $('#rk-dock-bar'), b = bar && bar.querySelector('[data-rkdb-app="' + S.picked + '"]');
          if (b) {
            var br = b.getBoundingClientRect(), ar = bar.getBoundingClientRect();
            if (br.left < ar.left + 2 || br.right > ar.right - 2) b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          }
        } catch (eE) {}
      }, ms);
    })(2600);
  }

  function showSetInBar() {
    try {
      var bar = $('#rk-dock-bar'); if (!bar) return;
      var g = null, grps = bar.querySelectorAll('.rkdb-setgroup');
      for (var i = 0; i < grps.length; i++) if (grps[i].querySelector('[data-rkdb-app="' + S.picked + '"]')) { g = grps[i]; break; }
      if (!g) return;
      var gl = g.offsetLeft, gw = g.offsetWidth;
      if (gl < bar.scrollLeft + 4 || gl + gw > bar.scrollLeft + bar.clientWidth - 4) {
        bar.scrollTo({ left: Math.max(0, gl - 8), behavior: 'smooth' });
      }
    } catch (e) {}
  }
  function showMonitor() {
    try {
      var live = $('#rkla-live'), root = $('#rkla');
      if (!live || !root) return;
      var lr = live.getBoundingClientRect(), rr = root.getBoundingClientRect();
      if (lr.top < rr.top + 40 || lr.bottom > rr.bottom) {
        root.scrollTo({ top: Math.max(0, root.scrollTop + (lr.top - rr.top) - 40), behavior: 'smooth' });
      }
    } catch (e) {}
  }

  /* ── 7. 한 세트 — 모니터 안에서 바로 옆 단계로 ─────────────────────────── */
  function setRowHtml(set, cur) {
    var h = '<div class="rkdb-paneset" role="group" aria-label="' + esc(set.title) + '"><b>' + svgLink() + esc(set.t) + '</b>';
    for (var i = 0; i < set.ids.length; i++) {
      var id = set.ids[i];
      h += '<button type="button" data-rkdb-set="' + id + '"' + (id === cur ? ' class="on"' : '')
        + ' aria-pressed="' + (id === cur ? 'true' : 'false') + '" title="' + esc(set.lb[id] || id) + '">'
        + esc(set.sh[id] || id) + '</button>';
    }
    /* 현장에서 외국인 손님과 바로 — 세트 줄에서 통역 창으로 */
    h += '<button type="button" class="rkdb-pset-tr" data-rkdb-tr="1" title="통역 창 — 5개국어(English·中文·日本語·Tiếng Việt)">'
      + sGlobe() + '통역 ' + esc(trLang().sh) + '</button>';
    return h + '</div>';
  }
  function paintSetBar() {
    var host = $('#rkla-live'); if (!host) return;
    var panes = host.querySelectorAll('.rkla-live-pane');
    for (var i = 0; i < panes.length; i++) {
      var p = panes[i], k = p.getAttribute('data-pane'), st = setOf(k);
      var old = p.querySelector('.rkdb-paneset');
      if (!st) { if (old) old.remove(); continue; }
      if (!old) { p.insertAdjacentHTML('beforeend', setRowHtml(st, k)); }
      else if (old.getAttribute('data-cur') !== k || old.getAttribute('data-tr') !== trLang().sh) { old.outerHTML = setRowHtml(st, k); }
      var row = p.querySelector('.rkdb-paneset');
      if (row) { row.setAttribute('data-cur', k); row.setAttribute('data-tr', trLang().sh); }
    }
  }
  /* 세트 단추 · 모니터 통역 단추 */
  document.addEventListener('click', function (ev) {
    var t = ev.target; if (!t || !t.closest) return;
    var tr = t.closest('[data-rkdb-tr]');
    if (tr) { ev.preventDefault(); ev.stopPropagation(); openTr(); return; }
    var b = t.closest('[data-rkdb-set]');
    if (!b) return;
    ev.preventDefault(); ev.stopPropagation();
    var id = b.getAttribute('data-rkdb-set');
    if (id) pick(id, false);
  }, true);

  /* ── 8. 밖에서 부르기 · 상태 ──────────────────────────────────────────── */
  window.rkDock = {
    open: function (cat) {
      if (cat) { for (var i = 0; i < CATS.length; i++) if (CATS[i].k === cat) { S.cat = cat; lsSet(CAT_KEY, cat); } }
      if (!node()) place();
      paintTabs({ keep: 1 }); paintBar(); paintPicked(); paintTr();
      return !!node();
    },
    cat: function () { return S.cat; },
    find: function (on) { return openFind(on); },
    ask: function (text) { return askReki(text); },
    trans: function (lang) { if (lang) { lsSet(TR_KEY, lang); paintTr(); paintSetBar(); } else openTr(); return trLang().k; },
    state: function () {
      return {
        mounted: !!node(), cat: S.cat, cats: CATS.map(function (c) { return { k: c.k, t: c.t, n: listOf(c.k).length }; }),
        n: listOf(S.cat).length, all: S.apps.length, picked: S.picked,
        top: (function () { var a = listOf(S.cat); return a.length ? a[0].id : ''; })(),
        lang: trLang().k, use: S.use, q: S.q, find: S.find,
        sets: SETS.map(function (s) { return { k: s.k, t: s.t, ids: s.ids.slice() }; })
      };
    },
    tap: function (id, full) { pick(String(id || ''), !!full); return true; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 120); });
  else setTimeout(boot, 120);
  setTimeout(boot, 1500);
})();
