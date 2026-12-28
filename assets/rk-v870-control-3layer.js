/*! rk-v870-control-3layer.js — 73번 전체 상황실 3층 세로 자석 스냅(폰) / 가로 3열 멀티뷰(PC·TV)
    [로컬 미리보기 전용 — 커밋·배포 금지]
   ──────────────────────────────────────────────────────────────────────────
   · 관리자(admin) + 전체 상황실(control) 모드일 때만 #rk870Root 를 띄우고 기존 #rk866Control 은 숨긴다.
   · 1층 전체 상황실 → 2층 출동 기사 → 3층 고객 화면  (폰: scroll-snap-type: y mandatory 세로 자석 스냅)
     PC·TV(≥1024px): 같은 3층이 가로 3열 나란히 · 열마다 독립 스크롤 · 상단 50px 막대 1개 공유
   · 데이터는 기존 66번 접수함 그대로: window.__rk866.state().control.items (2초 폴링 결과)
     · 테스트 접수 생성·제출 0 — 접수 제출 API 호출 없음
     · [배정][완료][취소][수락][도착]은 기존 전체 상황실의 숨은 버튼(data-rk866-act)을 눌러
       같은 66번 상태 변경 API 경로를 그대로 탄다.
   · 56번: 버튼은 기존 전역 pointerdown 훅이 잡고, 스크롤 스냅으로 층이 바뀔 때는
     RkAuroraShell.pulse() 로 같은 8ms 진동·톡 엔진을 1회 울린다.
   · 71번 흰 대화방이 열려 있을 때 부유형 3모드 탭 숨김은 CSS(rk-v870-control-3layer.css).
   검증 API: window.__rk870 = { version, state(), render(), gotoLayer(i), open(), close() }
   ────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk870) return;

  var VERSION = '870';
  var H = document.documentElement;
  var TEL = '1599-4984';
  var TEL_HREF = 'tel:15994984';
  var POLL_MS = 150;

  var STATUS_LB = { NEW: 'NEW', ASSIGNED: '배정', DONE: '완료', CANCEL: '취소' };
  var MODE_LB = { member: '회원', guest: '비회원', personal: '개인' };

  var S = {
    built: false, on: false, layer: 0, sig: '', ticks: 0,
    opens: 0, closes: 0, dotClicks: 0, statusClicks: 0, sndClicks: 0,
    scrollPulses: 0, pulses: 0, drvStep: {}, lastAct: null, lastSndAt: 0, errors: [],
    cur3: null, ctrl: null, lastSnd: null
  };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function now() { return Date.now(); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtClock(d) {
    d = d || new Date();
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
  }
  function digitsOf(s) { return String(s == null ? '' : s).replace(/[^0-9]/g, ''); }
  function ico(href, cls) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"' + (cls ? ' class="' + cls + '"' : '') + '><use href="' + href + '"></use></svg>';
  }
  function st866() {
    try { return (window.__rk866 && window.__rk866.state) ? window.__rk866.state() : null; } catch (e) { return null; }
  }
  function pulse() {
    try {
      if (window.RkAuroraShell && window.RkAuroraShell.pulse) { window.RkAuroraShell.pulse(); return true; }
    } catch (e) {}
    try { if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(8); } catch (e2) {}
    return false;
  }

  /* ── 증상 SVG 아이콘 (최신 라인 아이콘만) ─────────────────────────────── */
  function symHref(it) {
    var s = String((it && it.symptom) || '');
    if (/사고/.test(s)) return '#i-siren';
    if (/정비|고장/.test(s)) return '#i-wrench';
    if (/방전|배터리/.test(s)) return '#i-battery';
    if (/빵구|타이어/.test(s)) return '#i-tire';
    if (/잠금|키/.test(s)) return '#i-key';
    if (/급유|연료/.test(s)) return '#i-fuel';
    if (/구난/.test(s)) return '#i-tow';
    if (/견인/.test(s)) return '#i-truck';
    return '#i-plus';
  }
  function statusOf(it) { return String((it && it.status) || 'NEW').toUpperCase(); }
  function modeOf(it) { var m = it && it.mode; return MODE_LB[m] ? m : 'guest'; }

  function timeOf(idStr) {
    try {
      var e = q('#rk866CtrlList .rk866-card[data-rk866-id="' + idStr + '"] .rk866-time');
      return e ? clean(e.textContent) : '';
    } catch (e0) { return ''; }
  }

  /* ── DOM 만들기 ──────────────────────────────────────────────────────── */
  function ensureDom() {
    if (S.built) return;
    S.built = true;
    var root = document.createElement('div');
    root.id = 'rk870Root';
    root.className = 'rk-shell rk-shell-dark rk870-root';
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', '전체 상황실 3층 — 전체 상황실 · 출동 기사 · 고객 화면');

    root.innerHTML =
      '<div class="rk-shell-bubbles" id="rk870Bubbles" aria-hidden="true"></div>'
      + '<header class="rk-shell-topbar" id="rk870Top">'
      + '  <button type="button" class="rk-shell-backbtn" id="rk870TopBack" aria-label="고객 화면으로 돌아가기">'
      + '    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M14.6 5.2 7.8 12l6.8 6.8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"></path></svg>'
      + '  </button>'
      + '  <span class="rk-shell-title" id="rk870Title">상황실 3층</span>'
      + '  <span class="rk-shell-loc" id="rk870LocWrap">' + ico('#i-target') + '<b id="rk870Loc">위치 확인 중…</b></span>'
      + '  <span class="rk-shell-live" id="rk870Live"><i></i>LIVE</span>'
      + '  <button type="button" class="rk-shell-snd" id="rk870Snd" aria-label="알림음성 켜짐 — 누르면 끄기" aria-pressed="true">' + ico('#i-sound') + '</button>'
      + '</header>'
      + '<div class="rk-shell-stage">'
      + '  <div class="rk-shell-snap-stack" id="rk870Stack" role="region" aria-label="전체 상황실 3층 — 위로 올려 이동" tabindex="-1">'
      /* 1층 */
      + '    <section class="rk-shell-layer rk870-layer" id="rk870Layer1" data-rk870-layer="0" aria-label="1층 전체 상황실">'
      + '      <header class="rk-shell-layer-head"><span class="rk870-floor"><span class="rk870-only-phone">1층</span><span class="rk870-only-wide">1열</span></span><h2 class="rk870-h2">전체 상황실</h2><span class="rk870-sub" id="rk870Sub1">연결 중…</span></header>'
      + '      <div class="rk870-summary" id="rk870Summary">'
      + '        <span class="rk870-pill is-new"><b id="rk870NNew">0</b> 새 접수</span>'
      + '        <span class="rk870-pill is-assign"><b id="rk870NAssign">0</b> 배정</span>'
      + '        <span class="rk870-pill is-done"><b id="rk870NDone">0</b> 완료</span>'
      + '      </div>'
      + '      <div class="rk870-list" id="rk870List1" aria-live="polite"></div>'
      + '      <div class="rk-shell-hint" id="rk870Hint1"><span>↑ 위로 올려 출동 기사 보기</span></div>'
      + '    </section>'
      /* 2층 */
      + '    <section class="rk-shell-layer rk870-layer" id="rk870Layer2" data-rk870-layer="1" aria-label="2층 출동 기사">'
      + '      <header class="rk-shell-layer-head"><span class="rk870-floor"><span class="rk870-only-phone">2층</span><span class="rk870-only-wide">2열</span></span><h2 class="rk870-h2">출동 기사</h2><span class="rk870-sub is-on" id="rk870DrvStatus">● 온라인</span></header>'
      + '      <div class="rk870-drvloc" id="rk870DrvLoc">' + ico('#i-target') + '<span id="rk870DrvLocTx">위치 확인 중…</span></div>'
      + '      <div class="rk870-list" id="rk870List2" aria-live="polite"></div>'
      + '      <div class="rk-shell-hint" id="rk870Hint2"><span>↑ 위로 올려 고객 화면 보기</span></div>'
      + '    </section>'
      /* 3층 */
      + '    <section class="rk-shell-layer rk870-layer" id="rk870Layer3" data-rk870-layer="2" aria-label="3층 고객 화면">'
      + '      <header class="rk-shell-layer-head"><span class="rk870-floor"><span class="rk870-only-phone">3층</span><span class="rk870-only-wide">3열</span></span><h2 class="rk870-h2">고객 화면</h2><span class="rk870-sub">고객이 보는 화면 미리보기</span></header>'
      + '      <div class="rk870-cust" id="rk870Cust"></div>'
      + '      <div class="rk-shell-hint" id="rk870Hint3"><span>↓ 내려서 상황실로</span></div>'
      + '    </section>'
      + '  </div>'
      + '  <nav class="rk-shell-dots" id="rk870Dots" role="tablist" aria-label="층 이동">'
      + '    <button type="button" class="rk-shell-dot" data-rk870-dot="0" role="tab" aria-selected="true" aria-label="1층 전체 상황실로 이동"><span>1</span></button>'
      + '    <button type="button" class="rk-shell-dot" data-rk870-dot="1" role="tab" aria-selected="false" aria-label="2층 출동 기사로 이동"><span>2</span></button>'
      + '    <button type="button" class="rk-shell-dot" data-rk870-dot="2" role="tab" aria-selected="false" aria-label="3층 고객 화면으로 이동"><span>3</span></button>'
      + '  </nav>'
      + '</div>'
      + '<footer class="rk-shell-foot"><button type="button" class="rk-shell-back" id="rk870Back" aria-label="뒤로 — 고객 화면으로">← 뒤로</button></footer>';

    document.body.appendChild(root);

    /* 배경 산소방울 1겹 */
    try { if (window.RkAuroraShell && window.RkAuroraShell.bubbles) window.RkAuroraShell.bubbles(id('rk870Bubbles'), 26); } catch (eB) {}

    /* 스냅 컨트롤러 — 스크롤로 층이 바뀌면 56번 진동·톡 1회 */
    try {
      S.ctrl = window.RkAuroraShell.attachSnapStack(id('rk870Stack'), {
        onChange: function (i, prev, kind) {
          S.layer = i;
          updateDots(i);
          try { window.__rk870Layer = { idx: i, prev: prev, kind: kind, at: now() }; } catch (e0) {}
          if (kind === 'scroll') { S.scrollPulses++; S.pulses++; pulse(); }
        }
      });
    } catch (eC) { S.ctrl = null; }

    root.addEventListener('click', onClick);
    paintSound();
  }

  function updateDots(i) {
    var r = id('rk870Root');
    if (r) r.setAttribute('data-rk870-layer', String(i));
    qa('#rk870Dots .rk-shell-dot').forEach(function (b, k) {
      b.setAttribute('aria-selected', k === i ? 'true' : 'false');
    });
  }

  /* ── 클릭 위임 ───────────────────────────────────────────────────────── */
  function onClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk870TopBack') || t.closest('#rk870Back')) {
      e.preventDefault(); e.stopPropagation(); goBack(); return;
    }
    if (t.closest('#rk870Snd')) {
      e.preventDefault(); e.stopPropagation(); toggleSnd(); return;
    }
    var dot = t.closest('[data-rk870-dot]');
    if (dot) {
      e.preventDefault(); e.stopPropagation();
      var i = Number(dot.getAttribute('data-rk870-dot')) || 0;
      S.dotClicks++;
      try { window.__rk870Dot = { idx: i, at: now(), n: S.dotClicks }; } catch (e0) {}
      if (S.ctrl) S.ctrl.goto(i, true); else jumpRaw(i);
      S.layer = i; updateDots(i);
      return;
    }
    var step = t.closest('[data-rk870-drvstep]');
    if (step) {
      e.preventDefault(); e.stopPropagation();
      var sid = step.getAttribute('data-rk870-id') || '';
      if (sid) { S.drvStep[sid] = 'go'; render(true); }
      return;
    }
    var ab = t.closest('[data-rk870-act]');
    if (ab) {
      e.preventDefault(); e.stopPropagation();
      doAct(ab.getAttribute('data-rk870-id'), ab.getAttribute('data-rk870-act'));
      return;
    }
  }

  function jumpRaw(i) {
    var stack = id('rk870Stack'); if (!stack) return;
    var ls = qa('#rk870Stack > .rk-shell-layer'); if (!ls[i]) return;
    var sr = stack.getBoundingClientRect(), lr = ls[i].getBoundingClientRect();
    stack.scrollTop = Math.round(lr.top - sr.top + stack.scrollTop);
  }

  function goBack() {
    try { if (window.__rk866 && window.__rk866.setMode) window.__rk866.setMode('customer'); } catch (e) {}
  }

  function toggleSnd() {
    S.sndClicks++; S.lastSndAt = now();
    try { var b = id('rk866CtrlAlertToggle'); if (b) b.click(); } catch (e0) {}
    paintSound();
    try { window.__rk870Snd = { at: S.lastSndAt, n: S.sndClicks, on: S.lastSnd }; } catch (e1) {}
  }

  function paintSound() {
    var b = id('rk870Snd'); if (!b) return;
    var st = st866();
    var on = true;
    try { if (st && st.alert) on = !!st.alert.on; } catch (e0) {}
    S.lastSnd = on;
    b.classList.toggle('is-off', !on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    var wantAria = on ? '알림음성 켜짐 — 누르면 끄기' : '알림음성 꺼짐 — 누르면 켜기 (미리듣기 1회)';
    if (b.getAttribute('aria-label') !== wantAria) b.setAttribute('aria-label', wantAria);
    var u = b.querySelector('use');
    if (u) { var want = on ? '#i-sound' : '#i-mute'; if (u.getAttribute('href') !== want) u.setAttribute('href', want); }
  }

  /* ── 상태 변경 — 기존 66번 전체 상황실 숨은 버튼을 눌러 같은 API 경로 ── */
  function doAct(idv, act) {
    if (!idv || !act) return false;
    S.statusClicks++;
    S.lastAct = { id: idv, act: act, at: now(), via: 'rk866' };
    var b = null;
    try { b = q('#rk866CtrlList [data-rk866-act="' + act + '"][data-rk866-id="' + idv + '"]'); } catch (e0) {}
    if (b) {
      try { b.click(); } catch (e1) {}
      try { window.__rk870LastAct = S.lastAct; } catch (e2) {}
      return true;
    }
    /* 숨은 버튼이 아직 없으면 같은 66번 상태 API 를 직접 호출 (접수 생성·제출 아님) */
    try {
      var base = String(window.RK44_API_BASE || 'https://rekka-ai-proxy.mokis6440.workers.dev');
      S.lastAct.via = 'fetch';
      window.fetch(base + '/api/dispatch/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Rekka-Key': '4984' },
        body: JSON.stringify({ id: idv, status: act })
      }).then(function () { try { if (window.__rk866.refresh) window.__rk866.refresh(); } catch (e4) {} });
      window.__rk870LastAct = S.lastAct;
      return true;
    } catch (e3) { return false; }
  }

  /* ── 렌더 ────────────────────────────────────────────────────────────── */
  function countOf(items) {
    var n = { NEW: 0, ASSIGNED: 0, DONE: 0, CANCEL: 0 };
    for (var i = 0; i < items.length; i++) {
      var st = statusOf(items[i]); if (n[st] == null) n[st] = 0; n[st]++;
    }
    return n;
  }

  function btnHtml(act, idv, cls, label) {
    return '<button type="button" class="rk870-btn ' + cls + '" data-rk870-act="' + esc(act) + '" data-rk870-id="' + esc(idv) + '" aria-label="접수 ' + esc(idv) + ' ' + esc(label) + '">' + esc(label) + '</button>';
  }

  function card1(it) {
    var st = statusOf(it), md = modeOf(it);
    var acts = '';
    if (st === 'NEW') {
      acts = '<div class="rk870-actions">' + btnHtml('ASSIGNED', it.id, 'is-assign', '배정') + btnHtml('DONE', it.id, 'is-done', '완료') + '</div>';
    } else if (st === 'ASSIGNED') {
      acts = '<div class="rk870-actions">' + btnHtml('DONE', it.id, 'is-done', '완료') + btnHtml('CANCEL', it.id, 'is-cancel', '취소') + '</div>';
    }
    var tel = it.phone
      ? '<a class="rk870-tel" href="tel:' + digitsOf(it.phone) + '">' + ico('#i-phone') + ' ' + esc(it.phone) + '</a>'
      : (it.phone_masked ? '<span class="rk870-tel">' + ico('#i-phone') + ' ' + esc(it.phone_masked) + '</span>'
        : '<span class="rk870-tel is-nophone">' + ico('#i-phone') + ' 번호 없음</span>');
    var tm = timeOf(it.id);
    return '<article class="rk870-card is-' + st.toLowerCase() + '" data-rk870-id="' + esc(it.id) + '" data-rk870-status="' + esc(st) + '">'
      + '<div class="rk870-card-top">'
      + '  <span class="rk870-badge is-' + st.toLowerCase() + '"><i></i>' + esc(STATUS_LB[st] || st) + '</span>'
      + '  <span class="rk870-mode is-' + md + '">' + esc(MODE_LB[md]) + '</span>'
      + '  <span class="rk870-code">#' + esc(it.id) + '</span>'
      + (tm ? '<span class="rk870-time">' + esc(tm) + '</span>' : '')
      + '</div>'
      + '<div class="rk870-card-main">'
      + '  <span class="rk870-sym">' + ico(symHref(it)) + '</span>'
      + '  <b class="rk870-sym-tx">' + esc(it.symptom || '출동') + '</b>'
      + '  <span class="rk870-addr">📍 ' + esc(it.addr_ko || '위치 정보 없음') + '</span>'
      + '</div>'
      + '<div class="rk870-card-meta">' + tel + '</div>'
      + acts
      + '</article>';
  }

  function empty1() {
    return '<div class="rk870-empty"><div class="rk870-empty-ico">' + ico('#i-dispatch') + '</div>'
      + '<b>현재 대기 중인 새 출동 접수가 없어요.</b>'
      + '<p>새 접수가 들어오면 알림음과 레키 음성으로<br>바로 알려드려요.</p></div>';
  }

  function card2(it) {
    var st = statusOf(it), md = modeOf(it);
    var top, acts = '', cls = 'rk870-card rk870-dcard';
    if (st === 'NEW') {
      top = '<span class="rk870-badge is-new"><i></i>대기 콜</span>';
      cls += ' is-new';
      acts = '<div class="rk870-actions">' + btnHtml('ASSIGNED', it.id, 'is-take', '수락') + '</div>';
    } else if (st === 'ASSIGNED') {
      if (S.drvStep[it.id] === 'go') {
        top = '<span class="rk870-badge is-assigned"><i></i>이동 중</span>';
        cls += ' is-move is-assigned';
        acts = '<div class="rk870-actions">' + btnHtml('DONE', it.id, 'is-done', '도착') + '</div>';
      } else {
        top = '<span class="rk870-badge is-assigned"><i></i>배정 완료</span>';
        cls += ' is-assigned';
        acts = '<div class="rk870-actions">'
          + '<button type="button" class="rk870-btn is-go" data-rk870-drvstep="go" data-rk870-id="' + esc(it.id) + '" aria-label="접수 ' + esc(it.id) + ' 출발">출발</button>'
          + btnHtml('DONE', it.id, 'is-done', '도착') + '</div>';
      }
    } else {
      top = '<span class="rk870-badge is-' + st.toLowerCase() + '"><i></i>' + esc(STATUS_LB[st] || st) + '</span>';
      cls += ' is-' + st.toLowerCase();
    }
    var tel = it.phone ? '<a class="rk870-tel" href="tel:' + digitsOf(it.phone) + '">' + ico('#i-phone') + ' ' + esc(it.phone) + '</a>'
      : (it.phone_masked ? '<span class="rk870-tel">' + ico('#i-phone') + ' ' + esc(it.phone_masked) + '</span>' : '');
    return '<article class="' + cls + '" data-rk870-id="' + esc(it.id) + '" data-rk870-status="' + esc(st) + '">'
      + '<div class="rk870-card-top">' + top
      + '  <span class="rk870-mode is-' + md + '">' + esc(MODE_LB[md]) + '</span>'
      + '  <span class="rk870-code">#' + esc(it.id) + '</span></div>'
      + '<div class="rk870-card-main">'
      + '  <span class="rk870-sym">' + ico(symHref(it)) + '</span>'
      + '  <b class="rk870-sym-tx">' + esc(it.symptom || '출동') + '</b>'
      + '  <span class="rk870-addr">📍 ' + esc(it.addr_ko || '위치 정보 없음') + '</span>'
      + '</div>'
      + (tel ? '<div class="rk870-card-meta">' + tel + '</div>' : '')
      + acts + '</article>';
  }

  function empty2() {
    return '<div class="rk870-empty"><div class="rk870-empty-ico">' + ico('#i-truck') + '</div>'
      + '<b>대기 중인 콜 요청이 없어요.</b>'
      + '<p>새 접수가 들어오면 이곳에 «수락» 버튼과 함께<br>바로 올라와요.</p></div>';
  }

  function pickCustomer(items) {
    var i;
    for (i = 0; i < items.length; i++) if (statusOf(items[i]) === 'NEW') return items[i];
    for (i = 0; i < items.length; i++) if (statusOf(items[i]) === 'ASSIGNED') return items[i];
    return items[0] || null;
  }

  function custHtml(it) {
    if (!it) {
      return '<div class="rk870-phone is-empty">'
        + '<div class="rk870-phone-top"><span class="rk870-brand">렉카연대</span><span class="rk870-phone-live"><i></i>LIVE</span></div>'
        + '<div class="rk870-cust-title">바로출동</div>'
        + '<div class="rk870-cust-empty"><div class="rk870-cust-empty-ico">' + ico('#i-dispatch') + '</div>'
        + '<b>지금은 고객 화면에 표시할 접수가 없어요.</b>'
        + '<p>고객이 «바로출동»을 열면 이 화면에서<br>접수 상태를 보게 돼요.</p></div>'
        + '<a class="rk870-call" href="' + TEL_HREF + '">' + ico('#i-phone') + ' ' + TEL + ' 전화</a>'
        + '</div>';
    }
    var st = statusOf(it);
    var step = st === 'NEW' ? 1 : (st === 'ASSIGNED' ? 2 : (st === 'DONE' ? 4 : 1));
    var stateTx = st === 'NEW' ? '접수 완료 — 기사 배정 중이에요'
      : (st === 'ASSIGNED' ? '기사님이 배정됐어요 — 곧 출발해요'
        : (st === 'DONE' ? '출동이 완료됐어요' : '접수가 취소됐어요'));
    var steps = '';
    var labels = ['접수', '배정', '출동', '완료'];
    for (var k = 0; k < 4; k++) {
      var cls = (k < step - 1) ? 'is-done' : (k === step - 1 ? 'is-on' : '');
      steps += '<li class="' + cls + '"><i>' + (k + 1) + '</i><span>' + labels[k] + '</span></li>';
    }
    return '<div class="rk870-phone">'
      + '<div class="rk870-phone-top"><span class="rk870-brand">렉카연대</span><span class="rk870-phone-live"><i></i>LIVE</span></div>'
      + '<div class="rk870-cust-title">바로출동 접수 현황</div>'
      + '<ol class="rk870-steps">' + steps + '</ol>'
      + '<div class="rk870-cust-card">'
      + '  <b>#' + esc(it.id) + ' · ' + esc(it.symptom || '출동') + '</b>'
      + '  <span>📍 ' + esc(it.addr_ko || '위치 정보 없음') + '</span>'
      + '  <span class="rk870-cust-state">' + esc(stateTx) + '</span>'
      + '</div>'
      + '<div class="rk870-pip" id="rk870CustPip"><i></i><span><b>● 관제 중 · 접수 #' + esc(it.id) + '</b><em>탭하면 실시간 관제 화면 열기</em></span></div>'
      + '<a class="rk870-call" href="' + TEL_HREF + '">' + ico('#i-phone') + ' ' + TEL + ' 전화</a>'
      + '</div>';
  }

  function sigOf(items, st) {
    var p = [], i;
    for (i = 0; i < items.length; i++) {
      p.push(items[i].id + ':' + statusOf(items[i]) + ':' + (items[i].symptom || '') + ':' + (items[i].addr_ko || '') + ':' + (items[i].phone || '') + ':' + (items[i].phone_masked || '') + ':' + (items[i].mode || ''));
      var tm = timeOf(items[i].id); if (tm) p.push('t=' + tm);
    }
    var steps = Object.keys(S.drvStep).sort().map(function (k) { return k + '=' + S.drvStep[k]; }).join(',');
    var drvOn = st && st.driver ? (st.driver.online ? '1' : '0') : '1';
    return p.join('|') + '||' + steps + '||' + drvOn;
  }

  function render(force) {
    if (!S.on) return;
    var st = st866(); if (!st) return;
    var items = (st.control && st.control.items) || [];
    var sig = sigOf(items, st);
    if (!force && sig === S.sig) { paintCounts(items, st); return; }
    S.sig = sig;

    /* 1층 — 전체 상황실 */
    var box1 = id('rk870List1');
    if (box1) box1.innerHTML = items.length ? items.map(card1).join('') : empty1();

    /* 2층 — 출동 기사 */
    var box2 = id('rk870List2');
    if (box2) {
      var drv = [], i;
      for (i = 0; i < items.length; i++) { if (statusOf(items[i]) !== 'CANCEL') drv.push(items[i]); }
      box2.innerHTML = drv.length ? drv.map(card2).join('') : empty2();
    }

    /* 3층 — 고객 화면 미리보기 */
    var cur = pickCustomer(items);
    S.cur3 = cur ? { id: cur.id, status: statusOf(cur), symptom: cur.symptom || '' } : null;
    var box3 = id('rk870Cust');
    if (box3) box3.innerHTML = custHtml(cur);

    paintCounts(items, st);
  }

  function paintCounts(items, st) {
    var c = countOf(items || []);
    if (id('rk870NNew')) id('rk870NNew').textContent = String(c.NEW);
    if (id('rk870NAssign')) id('rk870NAssign').textContent = String(c.ASSIGNED);
    if (id('rk870NDone')) id('rk870NDone').textContent = String(c.DONE);
    var sub = id('rk870Sub1');
    if (sub) {
      var ctrl = (st && st.control) || {};
      var tx = ctrl.err ? '● 재연결 중…' : (ctrl.lastSync ? '실시간 동기화 · ' + fmtClock(new Date(ctrl.lastSync)) : '연결 중…');
      if (sub.textContent !== tx) sub.textContent = tx;
    }
    var live = id('rk870Live');
    if (live) {
      var err = !!(st && st.control && st.control.err);
      if (live.classList.contains('is-err') !== err) live.classList.toggle('is-err', err);
    }
    var ds = id('rk870DrvStatus');
    if (ds) {
      var on = !(st && st.driver && st.driver.online === false);
      var t2 = on ? '● 온라인' : '⏸ 일시정지';
      if (ds.textContent !== t2) { ds.textContent = t2; ds.classList.toggle('is-on', on); }
    }
    var loc = clean((st && st.loc) || '') || '위치 확인 중…';
    var l1 = id('rk870Loc'); if (l1 && l1.textContent !== loc) l1.textContent = loc;
    var l2 = id('rk870DrvLocTx'); if (l2 && l2.textContent !== loc) l2.textContent = loc;
  }

  /* ── 켜기 / 끄기 ─────────────────────────────────────────────────────── */
  function shouldShow() {
    try {
      var s = st866(); if (!s) return false;
      if (!s.admin) return false;
      if (s.mode !== 'control') return false;
      if (!s.control || !s.control.open) return false;
      return true;
    } catch (e) { return false; }
  }

  function activate() {
    ensureDom();
    var root = id('rk870Root'); if (!root) return;
    S.on = true; S.opens++;
    S.sig = ''; S.drvStep = S.drvStep || {};
    S.layer = 0;
    root.hidden = false;
    H.setAttribute('data-rk870', '1');
    var stack = id('rk870Stack');
    try { if (stack) stack.scrollTop = 0; } catch (e0) {}
    updateDots(0);
    paintSound();
    render(true);
    try { window.__rk870Open = { on: true, at: now(), n: S.opens }; } catch (e1) {}
  }

  function deactivate() {
    if (!S.on) return;
    S.on = false; S.closes++;
    var root = id('rk870Root'); if (root) root.hidden = true;
    H.removeAttribute('data-rk870');
    try { window.__rk870Open = { on: false, at: now(), n: S.closes }; } catch (e1) {}
  }

  function tick() {
    S.ticks++;
    try {
      var show = shouldShow();
      if (show && !S.on) activate();
      else if (!show && S.on) deactivate();
      if (S.on) { paintSound(); render(false); }
    } catch (e) { if (S.errors.length < 10) S.errors.push(String(e && e.message || e)); }
  }

  /* ── 검증 API ────────────────────────────────────────────────────────── */
  function rectOf(el) {
    if (!el) return null;
    var r = el.getBoundingClientRect();
    return { t: Math.round(r.top), b: Math.round(r.bottom), l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width), h: Math.round(r.height) };
  }

  function state() {
    var st = st866();
    var root = id('rk870Root');
    var stack = id('rk870Stack');
    var layers = qa('#rk870Stack > .rk-shell-layer');
    var out = {
      ver: VERSION, on: S.on, ticks: S.ticks, layer: S.layer,
      admin: !!(st && st.admin), mode: st ? st.mode : '',
      rootHidden: root ? root.hidden : null,
      htmlAttr: H.getAttribute('data-rk870'),
      opens: S.opens, closes: S.closes,
      dotClicks: S.dotClicks, statusClicks: S.statusClicks, sndClicks: S.sndClicks,
      scrollPulses: S.scrollPulses, pulses: S.pulses, lastSnd: S.lastSnd,
      lastAct: S.lastAct, drvStep: JSON.parse(JSON.stringify(S.drvStep)),
      cur3: S.cur3, errors: S.errors.slice(0, 5),
      topbar: rectOf(id('rk870Top')), back: rectOf(id('rk870Back')), foot: rectOf(q('.rk-shell-foot')),
      loc: (id('rk870Loc') || {}).textContent || '',
      live: (id('rk870Live') || {}).textContent || '',
      title: (id('rk870Title') || {}).textContent || '',
      dots: qa('#rk870Dots .rk-shell-dot').map(function (b) { return { sel: b.getAttribute('aria-selected'), r: rectOf(b) }; }),
      dotsBox: rectOf(id('rk870Dots')),
      hints: [1, 2, 3].map(function (k) { return rectOf(id('rk870Hint' + k)); }),
      bubbles: qa('#rk870Bubbles .b').length,
      bubbleSets: qa('#rk870Root .rk-shell-bubbles').length,
      counts: {
        NEW: Number((id('rk870NNew') || {}).textContent || 0),
        ASSIGNED: Number((id('rk870NAssign') || {}).textContent || 0),
        DONE: Number((id('rk870NDone') || {}).textContent || 0)
      },
      cards1: qa('#rk870List1 .rk870-card').length,
      cards2: qa('#rk870List2 .rk870-card').length,
      btns1: qa('#rk870List1 .rk870-btn').map(function (b) { return { tx: clean(b.textContent), act: b.getAttribute('data-rk870-act'), id: b.getAttribute('data-rk870-id'), h: Math.round(b.getBoundingClientRect().height) }; }),
      btns2: qa('#rk870List2 .rk870-btn').map(function (b) { return { tx: clean(b.textContent), act: b.getAttribute('data-rk870-act') || ('step:' + b.getAttribute('data-rk870-drvstep')), id: b.getAttribute('data-rk870-id'), h: Math.round(b.getBoundingClientRect().height) }; }),
      empty1: clean((q('#rk870List1 .rk870-empty') || {}).textContent || ''),
      empty2: clean((q('#rk870List2 .rk870-empty') || {}).textContent || ''),
      cust: {
        pip: !!id('rk870CustPip'),
        pipTx: clean((id('rk870CustPip') || {}).textContent || ''),
        callHref: (function () { var a = q('#rk870Cust .rk870-call'); return a ? a.getAttribute('href') : ''; })(),
        callTx: clean((q('#rk870Cust .rk870-call') || {}).textContent || ''),
        steps: qa('#rk870Cust .rk870-steps li').map(function (li) { return li.className; }),
        stateTx: clean((q('#rk870Cust .rk870-cust-state') || {}).textContent || ''),
        empty: !!q('#rk870Cust .rk870-cust-empty')
      }
    };
    if (stack) {
      var cs = getComputedStyle(stack);
      out.stack = {
        display: cs.display, snapType: cs.scrollSnapType,
        scrollTop: Math.round(stack.scrollTop), clientHeight: stack.clientHeight, scrollHeight: stack.scrollHeight,
        rect: rectOf(stack)
      };
    }
    out.layers = layers.map(function (el) {
      var cs = getComputedStyle(el);
      return {
        id: el.id, rect: rectOf(el), snapAlign: cs.scrollSnapAlign, snapStop: cs.scrollSnapStop,
        overflowY: cs.overflowY, scrollTop: Math.round(el.scrollTop), scrollHeight: el.scrollHeight, clientHeight: el.clientHeight
      };
    });
    return out;
  }

  /* ── 부팅 ────────────────────────────────────────────────────────────── */
  function boot() {
    ensureDom();
    tick();
    try { setInterval(tick, POLL_MS); } catch (e0) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.__rk870 = {
    version: VERSION,
    state: state,
    render: function () { S.sig = ''; render(true); return true; },
    gotoLayer: function (i) {
      if (S.ctrl) S.ctrl.goto(Number(i) || 0, false);
      return true;
    },
    open: function () { try { window.__rk866.setMode('control'); } catch (e) {} return true; },
    close: goBack
  };
})();
