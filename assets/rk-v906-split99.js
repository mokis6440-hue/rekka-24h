/*! rk-v906-split99.js — 99번 «원터치 분할» 공통 컨트롤러 (로컬 v906 · 배포 전)
   ─────────────────────────────────────────────────────────────────────────────
   목인수 님 지시(2026-12-31 10:04~10:05 · 최우선): «원터치 분할»을 상황별로 전부.
     · 화면 오른쪽에 48px 원터치 분할 버튼(#rk99SplitFab) — 한 번 누르면 다음 분할 단계,
       다시 누르면 100% 전체 확장으로 돌아온다 (원터치 1 → 2 → 3 → 1 · LIFO 뒤로가기 1겹)
     · ① 관리자방(#rk99Page)  → 관리자 페이지 안에서 직접 분할(대화 | AI 장단점 표 | 담당 현황)
          — 관리자 페이지 헤더의 분할 버튼(#rk99SplitBtn)이 담당, FAB 는 숨김
     · ② 관제(고객/기사/상황실 3분할) → 분할 보드 2칸(고객·기사) → 3칸(고객·기사·상황실) + 각 칸 원터치 열기(__rk866)
     · ③ CCTV(1/2분할) → 한 번 누르면 __rk904Hub.openCctv(2)(내 주변 CCTV 2분할) · 다시 누르면 1분할 복귀
     · ④ 레키로드뷰(지도 + 레키로드뷰) → 분할 보드 2칸(지도·레키로드뷰) → 3칸(+도로 CCTV)
     · ⑤ 출동 접수(신규·진행·완료 목록 분할) → 분할 보드 2칸(신규·진행) → 3칸(+완료)
     · ⑥ 청구·견적 → 분할 보드 2칸(견적서·청구서) → 3칸(+표준요금계산서)
     · ⑦ 톡방 → 분할 보드 2칸(대화·음성) → 3칸(+AI 장단점 표)
     · 그 밖의 화면 → 기본 분할 보드 2칸(레키 대화·도로 CCTV) → 3칸(+출동 접수)
   검증 API: window.__rk906Split = { version, context(), state(), press(), setStage(n), openBoard(ctx), closeBoard(), FAB: ... }
   ───────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk906Split && window.__rk906Split.version === '906') return;

  var VER = '906';
  var STK = { board: 'rk99board' };
  var S = { stage: 0, ctx: '', open: false, presses: 0, cctvStage: 0, built: false };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function pulse(ms) { try { if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(ms || 8); } catch (e) {} }
  function now() { return Date.now(); }
  function vis(el) { try { if (!el) return false; var r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(el).display !== 'none' && !el.hidden; } catch (e) { return false; } }

  /* ── LIFO 1겹 ─────────────────────────────────────────────────────────── */
  function stk() { try { var s = window.__talk && window.__talk.rkStack; return (s && typeof s.push === 'function') ? s : null; } catch (e) { return null; } }
  function stkIdx(key) { var st = stk(); if (!st) return -1; for (var i = st.length - 1; i >= 0; i--) if (st[i] && st[i].key === key) return i; return -1; }
  function stkPush(key, closeFn) {
    var st = stk(); if (!st) return false;
    var i = stkIdx(key);
    if (i >= 0) { st[i].closeFn = closeFn; return true; }
    st.push({ key: key, closeFn: closeFn });
    try { history.pushState({ rkTalk: 1, d: st.length, k: key }, '', location.href); } catch (e) {}
    return true;
  }
  function stkRemove(key) {
    var st = stk(); if (!st) return false;
    var i = stkIdx(key); if (i < 0) return false;
    var wasTop = (i === st.length - 1);
    st.splice(i, 1);
    if (wasTop) { try { history.back(); } catch (e) {} }
    return true;
  }

  /* ── 상황 판별 ─────────────────────────────────────────────────────────── */
  function adminOpen() {
    try { var s = window.__rk906Admin && window.__rk906Admin.state(); return !!(s && s.open && s.authorized); } catch (e) { return false; }
  }
  function cctvBoardOpen() { var el = id('rk904Cctv'); return !!(el && !el.hidden); }
  function rk866State() { try { return (window.__rk866 && window.__rk866.state) ? window.__rk866.state() : null; } catch (e) { return null; } }
  function context() {
    if (adminOpen()) return 'admin';
    if (cctvBoardOpen()) return 'cctv';
    var s866 = rk866State();
    if (s866 && s866.control && s866.control.open) return 'control';
    if (s866 && s866.mode === 'control') return 'control';
    try { if (window.__rk903 && window.__rk903.state && window.__rk903.state().open) return 'docs'; } catch (e1) {}
    var v = ''; try { v = (window.__talk && window.__talk.state && window.__talk.state.view) || ''; } catch (e2) {}
    if (v === 'cctv') return 'cctv';
    if (v === 'route') return 'roadview';
    if (v === 'docset' || v === 'fee' || v === 'simpfee') return 'docs';
    if (roomVisible()) return 'room';
    if (s866 && s866.mode === 'driver') return 'dispatch';
    return 'home';
  }
  function roomVisible() {
    try { if (window.__rk71Chat && window.__rk71Chat.state && window.__rk71Chat.state().inChat) return true; } catch (e0) {}
    try { var r = id('rk871Room'); if (r && vis(r)) return true; } catch (e1) {}
    return false;
  }

  /* ── 분할 보드(상황별 2칸/3칸) 정의 ──────────────────────────────────────── */
  var BOARD_TITLE = {
    control: '관제 · 고객 / 기사 / 상황실', roadview: '레키로드뷰 · 지도 + 레키로드뷰',
    dispatch: '출동 접수 · 신규 / 진행 / 완료', docs: '청구·견적 · 좌우 분할',
    room: '톡방 · 대화 / 음성', home: '원터치 분할', cctv: 'CCTV · 1 / 2분할'
  };
  function paneDefs(ctx) {
    if (ctx === 'control') {
      var st = rk866State() || {};
      return [
        { k: 'customer', ico: '🚗', tone: '#0ea5e9', title: '고객', sub: '고객 접수·요청 화면',
          live: function () { return '접수 대기 ' + ((st.control && st.control.count) || 0) + '건 · 지금 모드 ' + (st.mode || 'customer'); },
          act: '고객 화면 열기', run: function () { try { window.__rk866.setMode('customer'); } catch (e) {} closeBoard(false); } },
        { k: 'driver', ico: '🛻', tone: '#0d9488', title: '기사', sub: '기사님 콜·출동내역',
          live: function () { return '기사 온라인 ' + ((st.driver && st.driver.online) ? 'ON' : 'OFF') + ' · 콜 ' + ((st.driver && st.driver.count) || 0) + '건'; },
          act: '기사 화면 열기', run: function () { try { window.__rk866.setMode('driver'); } catch (e) {} closeBoard(false); } },
        { k: 'control', ico: '🛰️', tone: '#1d4ed8', title: '상황실', sub: '전체 상황실 실시간 관제',
          live: function () { return '전체 접수 ' + ((st.control && st.control.count) || 0) + '건 · 실시간 갱신'; },
          act: '상황실 열기', run: function () { try { window.__rk866.setMode('control'); } catch (e) {} closeBoard(false); } }
      ];
    }
    if (ctx === 'roadview') {
      return [
        { k: 'map', ico: '🗺️', tone: '#2563eb', title: '지도', sub: '경로 지도 · 출발지·도착지',
          live: function () { var q = ''; try { var d = window.__rk891 && window.__rk891.state && window.__rk891.state().dest; q = d ? (d.name || d.addr || '') : ''; } catch (e) {} return q ? ('도착지 ' + q) : '도착지를 넣거나 말로 말하세요'; },
          act: '경로 지도 열기', run: function () { closeBoard(false); try { window.__talk && window.__talk.openView && window.__talk.openView('route'); } catch (e) {} } },
        { k: 'road', ico: '🛣️', tone: '#0d9488', title: '레키로드뷰', sub: '도로 사진 + 경로 노선',
          live: function () { return '레키로드뷰 · 지도와 같은 도착지로 이어서'; },
          act: '레키로드뷰 열기', run: function () { closeBoard(false); try { window.__talk && window.__talk.openView && window.__talk.openView('route'); } catch (e) {} } },
        { k: 'cctv', ico: '📹', tone: '#0284c7', title: '도로 CCTV', sub: '내 주변 2분할',
          live: function () { return '내 주변 실시간 CCTV 2분할'; },
          act: 'CCTV 2분할 열기', run: function () { closeBoard(false); try { window.__rk904Hub && window.__rk904Hub.openCctv && window.__rk904Hub.openCctv(2); } catch (e) {} } }
      ];
    }
    if (ctx === 'dispatch') {
      var st6 = rk866State() || {};
      var items = (st6.control && st6.control.items) || [];
      function cnt(want) { var n = 0; for (var i = 0; i < items.length; i++) { var s = String(items[i].status || '').toUpperCase(); if (want.indexOf(s) >= 0) n++; } return n; }
      return [
        { k: 'new', ico: '🆕', tone: '#e11d48', title: '신규', sub: '새로 들어온 출동 접수',
          live: function () { return '신규 접수 ' + cnt(['NEW', 'RECEIVED', 'PENDING', '']) + '건'; },
          act: '상황실 열기', run: function () { try { window.__rk866.setMode('control'); } catch (e) {} closeBoard(false); } },
        { k: 'ing', ico: '🚛', tone: '#0d9488', title: '진행', sub: '배차·출동 중',
          live: function () { return '진행 중 ' + cnt(['ACCEPTED', 'ASSIGNED', 'MOVING', 'IN_PROGRESS', 'GOING', 'ARRIVED']) + '건'; },
          act: '상황실 열기', run: function () { try { window.__rk866.setMode('control'); } catch (e) {} closeBoard(false); } },
        { k: 'done', ico: '✅', tone: '#475569', title: '완료', sub: '작업 끝난 접수',
          live: function () { return '완료 ' + cnt(['DONE', 'COMPLETED', 'FINISHED', 'CLOSED']) + '건'; },
          act: '상황실 열기', run: function () { try { window.__rk866.setMode('control'); } catch (e) {} closeBoard(false); } }
      ];
    }
    if (ctx === 'docs') {
      return [
        { k: 'estimate', ico: '🧾', tone: '#0284c7', title: '견적서', sub: '견적서 3단계 원터치',
          live: function () { return '견적서 · 내 차·요금 자동 채움'; },
          act: '견적서 열기', run: function () { closeBoard(false); try { window.__rk903 && window.__rk903.open('estimate'); } catch (e) {} } },
        { k: 'invoice', ico: '📄', tone: '#2563eb', title: '청구서', sub: '청구서 3단계 원터치',
          live: function () { return '청구서 · 견적과 같은 흐름'; },
          act: '청구서 열기', run: function () { closeBoard(false); try { window.__rk903 && window.__rk903.open('invoice'); } catch (e) {} } },
        { k: 'fare', ico: '💰', tone: '#0d9488', title: '표준요금계산서', sub: '국토부 표준 요금 계산서',
          live: function () { return '표준요금계산서 · 1~5구간 원화'; },
          act: '표준요금계산서 열기', run: function () { closeBoard(false); try { window.__rk903 && window.__rk903.open('fare'); } catch (e) {} } }
      ];
    }
    if (ctx === 'room') {
      return [
        { k: 'talk', ico: '💬', tone: '#0ea5e9', title: '대화', sub: '레키 톡방 대화',
          live: function () { return '레키와 대화 중'; },
          act: '대화 입력으로', run: function () { closeBoard(false); try { var i = id('rk71Input'); if (i) i.focus(); } catch (e) {} } },
        { k: 'voice', ico: '🎤', tone: '#dc2626', title: '음성', sub: '말로 다 한다',
          live: function () { return '음성으로 이어서 말하기'; },
          act: '음성 시작', run: function () { closeBoard(false); try { window.__talk && window.__talk.setContinuous && window.__talk.setContinuous(true); } catch (e) {} } },
        { k: 'ai', ico: '🤖', tone: '#7c3aed', title: 'AI 장단점 표', sub: '40종 담당·장단점',
          live: function () { return '어느 AI가 무엇을 잘하는지'; },
          act: 'AI 표 보기', run: function () { closeBoard(false); try { window.__rk906Admin && window.__rk906Admin.isAdmin && window.__rk906Admin.isAdmin() && window.__rk906Admin.open && window.__rk906Admin.open(); } catch (e) {} } }
      ];
    }
    /* home · 그 밖의 화면 — 기본 분할 보드 */
    return [
      { k: 'talk', ico: '💬', tone: '#0ea5e9', title: '레키 대화', sub: '말로 다 한다 · 상담',
        live: function () { return '레키에게 말하거나 적어 주세요'; },
        act: '대화 열기', run: function () { closeBoard(false); try { var c = id('rk71Input'); if (c) c.focus(); } catch (e) {} } },
      { k: 'cctv', ico: '📹', tone: '#0284c7', title: '도로 CCTV', sub: '내 주변 실시간',
        live: function () { return '내 주변 도로 CCTV'; },
        act: 'CCTV 열기', run: function () { closeBoard(false); try { window.__talk && window.__talk.openView && window.__talk.openView('cctv'); } catch (e) {} } },
      { k: 'dispatch', ico: '🚨', tone: '#e11d48', title: '출동 접수', sub: '신규·진행·완료',
        live: function () { return '실시간 출동 접수 상황'; },
        act: '출동 상황실', run: function () { closeBoard(false); try { window.__rk866 && window.__rk866.setMode && window.__rk866.setMode('control'); } catch (e) {} } }
    ];
  }

  /* ── DOM ───────────────────────────────────────────────────────────────── */
  var fab = null, board = null;
  var SPR = '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true">' +
    '<symbol id="rk99sp-split" viewBox="0 0 24 24"><rect x="3" y="4.6" width="18" height="14.8" rx="2.6" fill="none" stroke="currentColor" stroke-width="2.1"/><path d="M10 4.9v14.2M15.2 4.9v14.2" fill="none" stroke="currentColor" stroke-width="2"/></symbol></svg>';

  function ensureFab() {
    if (fab && fab.parentNode) return fab;
    fab = id('rk99SplitFab');
    if (!fab) {
      fab = document.createElement('button');
      fab.type = 'button'; fab.id = 'rk99SplitFab'; fab.className = 'rk99sp-fab';
      fab.setAttribute('aria-label', '원터치 분할 — 누르면 다음 분할 단계, 다시 누르면 100% 전체');
      fab.innerHTML = SPR + '<svg class="rk99sp-fico" aria-hidden="true"><use href="#rk99sp-split"/></svg><i class="rk99sp-badge" id="rk99SplitFabN">1</i>';
      document.body.appendChild(fab);
      fab.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); press(); });
    }
    return fab;
  }
  function ensureBoard() {
    if (board && board.parentNode) return board;
    board = id('rk99Board');
    if (!board) {
      board = document.createElement('div');
      board.id = 'rk99Board'; board.hidden = true; board.setAttribute('role', 'dialog'); board.setAttribute('aria-modal', 'true');
      document.body.appendChild(board);
      board.addEventListener('click', function (e) {
        var t = e.target; if (!t || !t.closest) return;
        if (t.closest('#rk99BoardSplit')) { e.preventDefault(); e.stopPropagation(); press(); return; }
        if (t.closest('#rk99BoardClose') || t === board) { e.preventDefault(); pulse(8); closeBoard(false); return; }
        var act = t.closest('[data-sp-act]');
        if (act) {
          pulse(8);
          var k = act.getAttribute('data-sp-act'), list = paneDefs(S.ctx);
          for (var i = 0; i < list.length; i++) if (list[i].k === k) { try { list[i].run(); } catch (e0) {} return; }
        }
      });
    }
    return board;
  }

  function boardHtml() {
    var defs = paneDefs(S.ctx);
    var n = S.stage === 3 ? 3 : 2;
    var panes = defs.slice(0, n).map(function (d) {
      var live = ''; try { live = d.live(); } catch (e) {}
      return '<section class="rk99sp-pane" data-pane="' + d.k + '">' +
        '<span class="rk99sp-pico" style="background:' + esc(d.tone) + '" aria-hidden="true">' + d.ico + '</span>' +
        '<b class="rk99sp-ptt">' + esc(d.title) + '</b>' +
        '<em class="rk99sp-psub">' + esc(d.sub) + '</em>' +
        '<p class="rk99sp-plive">' + esc(live) + '</p>' +
        '<button type="button" class="rk99sp-pbtn" data-sp-act="' + d.k + '">' + esc(d.act) + '</button>' +
        '</section>';
    }).join('');
    return '<div class="rk99sp-card">' +
      '<header class="rk99sp-hd"><div class="rk99sp-tt"><b>원터치 분할</b><em>' + esc(BOARD_TITLE[S.ctx] || BOARD_TITLE.home) + ' · ' + n + '분할</em></div>' +
      '<button type="button" class="rk99sp-x rk99sp-sbtn" id="rk99BoardSplit" aria-label="원터치 분할 — 다음 분할 단계, 다시 누르면 100% 전체"><svg class="rk99sp-sico" aria-hidden="true"><use href="#rk99sp-split"/></svg><i class="rk99sp-sbadge" id="rk99BoardSplitN">' + n + '</i></button>' +
      '<button type="button" class="rk99sp-x" id="rk99BoardClose" aria-label="분할 닫기 — 100% 전체로">✕</button></header>' +
      '<div class="rk99sp-grid" data-n="' + n + '" data-ctx="' + esc(S.ctx) + '">' + panes + '</div>' +
      '<footer class="rk99sp-ft" id="rk99SplitFoot">분할 버튼을 다시 누르면 다음 단계 · 100% 전체로 · 뒤로가기 1번 = 전체</footer>' +
      '</div>';
  }
  function paintBoard() {
    if (!board || board.hidden) return;
    board.innerHTML = boardHtml();
  }
  function openBoard(ctx) {
    ctx = ctx || context();
    if (ctx === 'admin') return false;   /* 관리자방은 페이지 안 분할(#rk99SplitBtn)이 담당 */
    if (ctx === 'cctv' && cctvBoardOpen()) return false;
    ensureBoard();
    S.ctx = ctx; S.stage = 2; S.open = true;
    board.hidden = false;
    paintBoard();
    document.documentElement.classList.add('rk99sp-on');
    stkPush(STK.board, function () { closeBoard(true); });
    paintFab();
    return true;
  }
  function closeBoard(fromPop) {
    if (!board || board.hidden) { S.open = false; S.stage = 0; if (!fromPop) stkRemove(STK.board); paintFab(); return false; }
    board.hidden = true; board.innerHTML = '';
    S.open = false; S.stage = 0;
    document.documentElement.classList.remove('rk99sp-on');
    if (!fromPop) stkRemove(STK.board);
    paintFab();
    return true;
  }
  function setStage(n) {
    if (!S.open) return false;
    S.stage = n;
    if (board) { board.innerHTML = ''; paintBoard(); }
    paintFab();
    return true;
  }

  function snapOpen() {
    /* v906 — 도로 CCTV 5분할(세로 자석 스냅)이 실제로 보이면 FAB 숨김(칸 REC ● 버튼 가림 0) */
    try {
      var sn = id('rk869Snap'); if (!sn) return false;
      var r = sn.getBoundingClientRect(); if (r.width < 20 || r.height < 20) return false;
      var cs = getComputedStyle(sn); if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) return false;
      return sn.getClientRects().length > 0;
    } catch (e0) { return false; }
  }
  function paintFab() {
    if (!fab) return;
    /* 관리자 페이지가 열려 있으면 관리자 헤더의 분할 버튼이 담당 → FAB 숨김 */
    var hide = adminOpen() || snapOpen();
    fab.style.display = hide ? 'none' : '';
    var b = id('rk99SplitFabN');
    var cur = S.open ? S.stage : 1;
    if (b) b.textContent = String(cur);
    fab.setAttribute('aria-pressed', (S.open || cctvBoardOpen()) ? 'true' : 'false');
    try { window.__rk99Split = { stage: cur, open: S.open, ctx: S.ctx || context(), cctv: cctvBoardOpen(), at: now() }; } catch (e) {}
  }

  /* ── 한 번 누르기 = 다음 단계 / 다시 누르면 100% 전체 ───────────────────── */
  function press() {
    pulse(8);
    S.presses++;
    var ctx = context();
    if (ctx === 'admin') {
      try { return window.__rk906Admin.split(); } catch (e) { return false; }
    }
    if (ctx === 'cctv') {
      if (cctvBoardOpen()) { try { window.__rk904Hub.closeCctv(); } catch (e0) {} S.stage = 0; paintFab(); return true; }
      try { window.__rk904Hub.openCctv(2); } catch (e1) {}
      S.stage = 2; S.ctx = 'cctv'; paintFab();
      return true;
    }
    if (!S.open) return openBoard(ctx);
    if (S.stage === 2) return setStage(3);
    return closeBoard(false);
  }

  function state() {
    return {
      stage: S.open ? S.stage : (cctvBoardOpen() ? 2 : (adminOpen() ? ((window.__rk906Admin.state().split || 0) + 1) : 1)),
      open: S.open || cctvBoardOpen() || adminOpen(),
      ctx: context(), presses: S.presses,
      boardHidden: board ? board.hidden : null,
      ctxTitle: BOARD_TITLE[context()] || BOARD_TITLE.home,
      fabDisplay: fab ? getComputedStyle(fab).display : '',
      fab: fab ? (function () { var r = fab.getBoundingClientRect(); return { w: r.width, h: r.height, l: r.left, t: r.top, r: r.right, b: r.bottom }; })() : null,
      stack: (function () { var st = stk(); return st ? st.map(function (x) { return x.key; }) : []; })()
    };
  }

  window.__rk906Split = {
    version: VER,
    context: context, state: state, press: press, sync: paintFab,
    setStage: setStage, openBoard: openBoard, closeBoard: function () { return closeBoard(false); },
    panes: function (c) { return paneDefs(c || context()).map(function (d) { return { k: d.k, title: d.title, sub: d.sub, act: d.act }; }); }
  };

  function boot() {
    ensureFab(); paintFab();
    setInterval(function () {
      try { if (fab) paintFab(); } catch (e) {}
      try {
        /* CCTV 분할 오버레이가 뒤로가기로 닫히면 FAB 단계 동기화 */
        if (!cctvBoardOpen() && S.ctx === 'cctv' && !S.open && S.stage === 2) { S.stage = 0; paintFab(); }
      } catch (e1) {}
    }, 700);
    window.addEventListener('resize', function () { try { paintFab(); } catch (e) {} });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  setTimeout(boot, 1200);
})();
