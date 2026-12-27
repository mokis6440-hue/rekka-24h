/*! rk-v820.js — v820 미리보기 (로컬 전용 · 커밋·푸시·배포 없음 · worker.js 무수정)
   · 멀티 모니터 상단 통합 바 (rk-v820.css 와 함께)
       - Chrome 바(«멀티 모니터») 아래 중복 «멀티 모니터» 제목 제거
       - 탭 라벨 `2/3 · 바로출동` + `[6분할 CCTV ›]` + `[닫기]` 한 줄 정렬 (#mmSub 는 data-rk820 속성으로 표시)
       - 좌우 스와이프 표시줄 #rk820Swipe — 1/3·2/3·3/3 모두 표시, 2/3 에서 왼쪽 «CCTV 4칸» · 오른쪽 «6분할 CCTV»
   · 바로출동 통합 버튼 — [내 위치 전송] + [누르면 바로 출동합니다] 를 하나로 합침
       - 바로출동 화면: #dvSendBtn (문구 «내 위치 전송 · 바로 출동») · 옛 말풍선 #gnPinBubble 숨김(CSS)
       - 멀티 2/3 바로출동 지도: 제목 줄 #rk820UniTile · 옛 태그·말풍선 숨김(CSS)
       - 누르면: 내 위치를 보낸 뒤 렉카연대 접수(출동 요청) 시트를 바로 연다 (3가지 선택은 «‹ 3가지 선택으로» 로 그대로)
   · rk-v817c.js / rk-v817d.js / talk-mode.js 무수정 — 이 파일은 덧씌우는 보조 레이어만 담당 */
(function () {
  'use strict';
  if (window.__rk820) return;
  var V = '820';
  var UNI_TEXT = '내위치공유하기';   /* v859 — 사장님 지시(#187142): 빨강 영역 «내위치공유하기» */
  var PAGE_SHORT = ['CCTV 4칸', '바로출동', '6분할 CCTV'];
  var PAGE_LABEL = ['1/3 · CCTV 4칸', '2/3 · 바로출동', '3/3 · 6분할 CCTV'];
  var S = { lastView: '', page: -1, bypass: false, t: 0 };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function view() { try { return (window.__talk && window.__talk.state && window.__talk.state.view) || ''; } catch (e) { return ''; } }
  function log(k, v) { try { window['__rk820' + k] = v; } catch (e) {} }

  /* ══════════════════════════════════════════════════════════════════════════
     ① 멀티 모니터 — 상단 통합 바 · 좌우 스와이프 표시줄
     ══════════════════════════════════════════════════════════════════════════ */
  function ensureSwipe() {
    var viewEl = q('.tr-view-multi'); if (!viewEl) return null;
    var bar = id('rk820Swipe');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'rk820Swipe'; bar.className = 'rk820-swipe';
      bar.setAttribute('role', 'group');
      bar.setAttribute('aria-label', '좌우로 넘겨 멀티 모니터 화면 바꾸기 — 이전 화면 · 다음 화면');
      bar.innerHTML = '<button type="button" class="rk820-sw rk820-prev" data-rk820-go="prev" aria-label="이전 화면으로 넘기기"></button>'
        + '<span class="rk820-dots" aria-hidden="true"><i></i><i></i><i></i></span>'
        + '<button type="button" class="rk820-sw rk820-next" data-rk820-go="next" aria-label="다음 화면으로 넘기기"></button>';
      bar.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-rk820-go]') : null;
        if (!b) return;
        e.preventDefault(); e.stopPropagation();
        if (b.disabled || b.classList.contains('is-off')) return;
        var rc = window.__rk817c;
        if (rc && typeof rc.multiGo === 'function') {
          var dir = b.getAttribute('data-rk820-go');
          rc.multiGo(dir === 'prev' ? 'right' : 'left');
        }
      });
    }
    if (bar.parentNode !== viewEl) viewEl.appendChild(bar);
    /* #164336 — «‹ 좌우 스와이프 ›» 얇은 반투명 유리 배지 (화면 안 · 가려지지 않게 반투명 + 선명한 글씨) */
    var hint = id('rk820SwipeHint');
    if (!hint) {
      hint = document.createElement('div');
      hint.id = 'rk820SwipeHint'; hint.className = 'rk820-swhint';
      hint.setAttribute('aria-hidden', 'true');
      hint.textContent = '‹ 좌우 스와이프 ›';
    }
    if (hint.parentNode !== viewEl) viewEl.appendChild(hint);
    return bar;
  }

  function ensureEdges() {
    var viewEl = q('.tr-view-multi'); if (!viewEl) return null;
    var prev = id('rk820EdgePrev'), next = id('rk820EdgeNext');
    if (!prev) {
      prev = document.createElement('button');
      prev.type = 'button'; prev.id = 'rk820EdgePrev'; prev.className = 'rk820-edge rk820-edge-prev';
      prev.setAttribute('data-rk820-edge', 'prev');
      prev.setAttribute('aria-label', '이전 화면으로 넘기기');
      prev.innerHTML = '<span aria-hidden="true">‹</span>';
    }
    if (!next) {
      next = document.createElement('button');
      next.type = 'button'; next.id = 'rk820EdgeNext'; next.className = 'rk820-edge rk820-edge-next';
      next.setAttribute('data-rk820-edge', 'next');
      next.setAttribute('aria-label', '다음 화면으로 넘기기');
      next.innerHTML = '<span aria-hidden="true">›</span>';
    }
    if (prev.parentNode !== viewEl) viewEl.appendChild(prev);
    if (next.parentNode !== viewEl) viewEl.appendChild(next);
    return { prev: prev, next: next };
  }
  function updateEdges(page) {
    var e = ensureEdges(); if (!e) return;
    var prevOff = (page === 0), nextOff = (page === 2);
    e.prev.classList.toggle('is-off', prevOff);
    e.prev.setAttribute('aria-hidden', prevOff ? 'true' : 'false');
    e.prev.tabIndex = prevOff ? -1 : 0;
    e.next.classList.toggle('is-off', nextOff);
    e.next.setAttribute('aria-hidden', nextOff ? 'true' : 'false');
    e.next.tabIndex = nextOff ? -1 : 0;
    e.prev.setAttribute('aria-label', prevOff ? '첫 화면(이전 없음)' : '왼쪽 화살표 — 이전 화면(' + (page === 2 ? '바로출동 지도' : 'CCTV 4칸') + ')으로 넘기기');
    e.next.setAttribute('aria-label', nextOff ? '마지막 화면(다음 없음)' : '오른쪽 화살표 — 다음 화면(' + (page === 0 ? '바로출동 지도' : '6분할 CCTV') + ')으로 넘기기');
  }

  function updateSwipe(page) {
    var bar = ensureSwipe(); if (!bar) return;
    updateEdges(page);
    var prevTx = (page === 2) ? '‹ 바로출동 지도' : '‹ CCTV 4칸';
    var nextTx = (page === 0) ? '바로출동 지도 ›' : '6분할 CCTV ›';
    var prevOff = (page === 0), nextOff = (page === 2);
    var prev = bar.querySelector('.rk820-prev'), next = bar.querySelector('.rk820-next');
    if (prev) {
      if (prev.textContent !== prevTx) prev.textContent = prevTx;
      prev.classList.toggle('is-off', prevOff);
      prev.disabled = prevOff;
      prev.setAttribute('aria-label', prevOff ? '첫 화면' : ('왼쪽으로 넘기기 — ' + prevTx.replace(/^‹\s*/, '')));
    }
    if (next) {
      if (next.textContent !== nextTx) next.textContent = nextTx;
      next.classList.toggle('is-off', nextOff);
      next.disabled = nextOff;
      next.setAttribute('aria-label', nextOff ? '마지막 화면' : ('오른쪽으로 넘기기 — ' + nextTx.replace(/\s*›$/, '')));
    }
    var dots = bar.querySelectorAll('.rk820-dots i');
    for (var i = 0; i < dots.length; i++) dots[i].classList.toggle('on', i === page);
    bar.setAttribute('data-page', String(page));
    bar.setAttribute('data-prev', prevOff ? '' : prevTx);
    bar.setAttribute('data-next', nextOff ? '' : nextTx);
    log('Swipe', { page: page, prev: prevOff ? '' : prevTx, next: nextOff ? '' : nextTx, at: now() });
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ② 바로출동 통합 버튼 — 멀티 2/3 «바로출동 지도» 제목 줄 · 바로출동 화면
     ══════════════════════════════════════════════════════════════════════════ */
  function ensureTileUni() {
    var tile = q('#mmGrid .tr-mm-tile[data-kind="gonow"]'); if (!tile) return null;
    var cap = tile.querySelector('.tr-mm-cap'); if (!cap) return null;
    var b = id('rk820UniTile');
    if (!b) {
      b = document.createElement('button');
      b.type = 'button'; b.id = 'rk820UniTile'; b.className = 'rk820-uni rk820-uni-tile';
      b.setAttribute('aria-label', '내 위치 전송 · 바로 출동 — 누르면 내 위치를 보내고 렉카연대 출동을 요청합니다');
      b.innerHTML = '<i aria-hidden="true"></i><span>' + UNI_TEXT + '</span>';
    }
    if (b.parentNode !== cap) {
      var bb = cap.querySelector('b');
      if (bb && bb.nextSibling) cap.insertBefore(b, bb.nextSibling); else cap.appendChild(b);
    }
    try {
      var capW = cap.clientWidth || 0, tileW = tile.clientWidth || 0;
      b.classList.toggle('is-compact', tileW > 0 && tileW < 300 && (cap.scrollWidth > capW + 1));
    } catch (e0) {}
    return b;
  }

  function syncGonowUni() {
    var b = id('dvSendBtn'); if (!b) return;
    var cur = String(b.textContent || '').replace(/\s+/g, ' ').trim();
    if (cur !== UNI_TEXT) b.textContent = UNI_TEXT;
    if (!b.classList.contains('rk820-uni-main')) b.classList.add('rk820-uni-main');
    if (b.getAttribute('data-rk820-uni') !== '1') b.setAttribute('data-rk820-uni', '1');
  }

  function openDispatchSheet() {
    var ok = false;
    try {
      if (window.__rk815t && typeof window.__rk815t.openSheet === 'function') {
        window.__rk815t.openSheet('rekka');
        ok = true;
      }
    } catch (e0) {}
    if (!ok) {
      try { if (typeof window.__rk815tOpenSheet === 'function') { window.__rk815tOpenSheet('견인'); ok = true; } } catch (e1) {}
    }
    return ok;
  }

  /* 클릭 가로채기(캡처) — 통합 버튼 1번 = 내 위치 전송 + 바로 출동(렉카연대 접수) */
  /* 멀티 타일은 pointerdown 에서 setPointerCapture 를 걸어 클릭 대상을 타일로 바꿔버린다 → 통합 버튼 pointerdown 은 타일로 전달하지 않는다 */
  function cctvTileOf(t) { return (t && t.closest) ? t.closest('#mmGrid .tr-mm-tile') : null; }
  function isCctvKind(k) { return k === 'hwcctv' || k === 'rdcctv' || k === 'cctv'; }

  /* #164347 — 개별 타일 터치: 정지 썸네일이면 먼저 라이브 전환(mmGrid 기존 핸들러) 후 100% 전체화면 */
  function activateCctvTile(tile) {
    if (!tile) return false;
    if (tile.classList.contains('is-thumb')) {
      if (S.activating !== tile) {
        S.activating = tile;
        S.bypassClickUntil = now() + 500;
        S.cctvTap = null; S.tileDown = null;
        var bodyEl = tile.querySelector('.tr-mm-body');
        try { if (bodyEl) bodyEl.click(); } catch (e0) {}
        setTimeout(function () {
          if (S.activating !== tile) return;
          S.activating = null; S.bypassClickUntil = 0;
          if (tile && tile.isConnected && view() === 'multi') openCctvFull(tile);
        }, 850);
      }
      log('CctvActivate', { thumb: true, at: now() });
      return true;
    }
    return openCctvFull(tile);
  }

  function onPointerDownCapture(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk820UniTile')) { try { e.stopPropagation(); } catch (e0) {} return; }
    /* 멀티 CCTV 타일 — 탭(짧은 누름·이동 적음)은 손을 떼는 순간 바로 전체화면, 드래그·길게 누르기(자리 바꾸기)는 제외 */
    var tile = cctvTileOf(t);
    if (tile) {
      S.tileDown = { x: e.clientX, y: e.clientY, t: now(), moved: false, id: e.pointerId };
      if (view() === 'multi' && isCctvKind(tile.getAttribute('data-kind')) && !t.closest('.tr-mm-snd') && e.isPrimary !== false) {
        S.cctvTap = { id: e.pointerId, x: e.clientX, y: e.clientY, t: now(), moved: false, tile: tile };
      } else { S.cctvTap = null; }
    }
  }
  function onPointerMoveCapture(e) {
    var d = S.tileDown; if (d && (Math.abs(e.clientX - d.x) > 12 || Math.abs(e.clientY - d.y) > 12)) d.moved = true;
    var c = S.cctvTap; if (c && e.pointerId === c.id && (Math.abs(e.clientX - c.x) > 14 || Math.abs(e.clientY - c.y) > 14)) c.moved = true;
  }
  function onPointerUpCapture(e) {
    var c = S.cctvTap; if (!c || e.pointerId !== c.id) return;
    S.cctvTap = null;
    if (e.type === 'pointercancel' || c.moved) return;
    if (now() - c.t > 600) return;   /* 길게 누르기 = 자리 바꾸기 → 확대 안 함 */
    var tile = c.tile; if (!tile || !tile.isConnected) return;
    if (view() !== 'multi' || !isCctvKind(tile.getAttribute('data-kind'))) return;
    /* 탭 확정: pointer capture 로 click 대상이 타일로 바뀌거나 click 이 지연·삼켜져도 여기서 바로 연다 */
    S.lastCctvTapAt = now();
    try { e.preventDefault(); } catch (eP0) {}
    activateCctvTile(tile);
  }
  function onClickCapture(e) {
    if (S.bypass) return;
    var t = e.target; if (!t || !t.closest) return;

    var uni = t.closest('#rk820UniTile');
    if (uni) {
      e.preventDefault();
      try { e.stopPropagation(); } catch (e0) {}
      try { if (e.stopImmediatePropagation) e.stopImmediatePropagation(); } catch (e1) {}
      var opened = false;
      try {
        if (window.__talk && typeof window.__talk.openGoNow === 'function') {
          /* sym 을 넘기면 openGoNow 가 바로 렉카연대 접수(출동 요청) 시트를 함께 연다 */
          window.__talk.openGoNow({ sym: '견인' });
          opened = true;
        }
      } catch (e2) {}
      log('UniTileTap', { opened: opened, at: now() });
      return;
    }

    /* 멀티 CCTV 타일 — 본문 또는 ⤢ 터치 → 해당 CCTV 100% 전체화면 확대 (#164170) */
    if (view() === 'multi') {
      var tileEl = t.closest('#mmGrid .tr-mm-tile');
      if (!tileEl && typeof e.clientX === 'number' && e.clientX > 0) {
        try { var und = document.elementFromPoint(e.clientX, e.clientY); if (und && und.closest) tileEl = und.closest('#mmGrid .tr-mm-tile'); } catch (eU0) {}
      }
      if (tileEl) {
        var kd = tileEl.getAttribute('data-kind') || '';
        if (isCctvKind(kd)) {
          /* 썸네일→라이브 전환용(bodyEl.click)은 그대로 통과 */
          if (S.bypassClickUntil && now() < S.bypassClickUntil) return;
          /* 이미 pointerup 탭으로 열었으면 뒤따라오는 click 은 중복 실행 금지 */
          if (S.lastCctvTapAt && (now() - S.lastCctvTapAt) < 800) {
            e.preventDefault();
            try { e.stopPropagation(); } catch (eP2) {}
            try { if (e.stopImmediatePropagation) e.stopImmediatePropagation(); } catch (eP3) {}
            return;
          }
          var onSnd = t.closest('.tr-mm-snd');
          var dn = S.tileDown;
          var dragLike = !!(dn && (dn.moved || (now() - dn.t) > 520));
          if (!onSnd && !dragLike) {
            var fullBtn = t.closest('.tr-mm-full');
            var be = tileEl.querySelector('.tr-mm-body');
            var inBody = false;
            if (be) { var br = be.getBoundingClientRect(); inBody = (e.clientX >= br.left - 1 && e.clientX <= br.right + 1 && e.clientY >= br.top - 1 && e.clientY <= br.bottom + 1); }
            if (fullBtn || inBody) {
              e.preventDefault();
              try { e.stopPropagation(); } catch (eS0) {}
              try { if (e.stopImmediatePropagation) e.stopImmediatePropagation(); } catch (eS1) {}
              S.lastCctvTapAt = now();
              activateCctvTile(tileEl);
              return;
            }
          }
        }
      }
    }

    /* 1/3 구난동의서 — 사고 차량·공급자 정보 접이식 머리줄 (탭하면 펼침/접힘) */
    var foldH = t.closest('.rk820-fold-h');
    if (foldH) {
      e.preventDefault();
      try { e.stopPropagation(); } catch (eF0) {}
      var card = foldH.closest('.rk820-fold');
      if (card) {
        card.classList.toggle('open');
        foldH.setAttribute('aria-expanded', card.classList.contains('open') ? 'true' : 'false');
        log('FoldTap', { key: card.getAttribute('data-rk820fold'), open: card.classList.contains('open'), at: now() });
      }
      return;
    }

    /* 멀티 모니터 좌우 가장자리 반투명 화살표 — 탭하면 이전/다음 화면 */
    var edge = t.closest('[data-rk820-edge]');
    if (edge) {
      e.preventDefault();
      try { e.stopPropagation(); } catch (eE0) {}
      try { if (e.stopImmediatePropagation) e.stopImmediatePropagation(); } catch (eE1) {}
      if (edge.classList.contains('is-off')) return;
      var rcE = window.__rk817c;
      if (rcE && typeof rcE.multiGo === 'function') {
        rcE.multiGo(edge.getAttribute('data-rk820-edge') === 'prev' ? 'right' : 'left');
        log('EdgeTap', { dir: edge.getAttribute('data-rk820-edge'), at: now() });
      }
      return;
    }

    var sb = t.closest('#dvSendBtn');
    if (sb) {
      e.preventDefault();
      try { e.stopPropagation(); } catch (e3) {}
      try { if (e.stopImmediatePropagation) e.stopImmediatePropagation(); } catch (e4) {}
      var ok = openDispatchSheet();
      if (!ok) {
        /* v815t 시트가 아직 준비 전일 때만 옛 3택 시트로 안전 폴백 */
        try { S.bypass = true; sb.click(); } catch (e5) {} finally { S.bypass = false; }
      }
      log('UniMainTap', { opened: ok, at: now() });
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ⑤ 멀티 모니터 CCTV 타일 전체화면 확대 (#164170)
        · 타일 본문 또는 ⤢ 터치 → 해당 CCTV를 100% 전체화면 (영상 계속 재생 · 부모로 이동 후 복귀)
        · 핀치 줌(1~5배) · 더블탭 확대/축소(1↔2.2배) · 드래그 이동 · 휠/버튼 확대
        · 닫기/뒤로가기(LIFO key 'x:rk820ctvfull') → 원래 보던 멀티 페이지(1/3·2/3·3/3) 그대로 복귀
     ══════════════════════════════════════════════════════════════════════════ */
  var CF = { open: false, tile: null, media: null, parent: null, next: null, z: 1, tx: 0, ty: 0, ptrs: {}, pinch: null, lastTap: 0, lastTapX: 0, lastTapY: 0, moved: false, down: null, pinchUsed: false };

  function stackPushV(key, closeFn) {
    var t = window.__talk; if (!t || !t.rkStack) return -1;
    var st = t.rkStack; for (var i = 0; i < st.length; i++) if (st[i].key === key) { if (closeFn) st[i].closeFn = closeFn; return i; }
    st.push({ key: key, closeFn: closeFn || function () {} });
    try { history.pushState({ rkTalk: 1, d: st.length, k: key }, '', location.href); } catch (e0) {}
    try { window.__talkNavDepth = st.length; window.__talkNavPath = st.map(function (x) { return x.key; }); } catch (e1) {}
    return st.length - 1;
  }
  function stackRemoveV(key) {
    var t = window.__talk; if (!t || !t.rkStack) return false;
    var st = t.rkStack; var i = -1; for (var k = 0; k < st.length; k++) if (st[k].key === key) { i = k; break; }
    if (i < 0) return false;
    var wasTop = (i === st.length - 1); st.splice(i, 1);
    try { window.__talkNavDepth = st.length; window.__talkNavPath = st.map(function (x) { return x.key; }); } catch (e1) {}
    if (wasTop) { try { history.back(); } catch (e2) {} }
    return true;
  }

  function ensureCctvFull() {
    var ov = id('rk820CctvFull'); if (ov) return ov;
    ov = document.createElement('div');
    ov.id = 'rk820CctvFull'; ov.className = 'rk820-cctvfull'; ov.hidden = true;
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'CCTV 전체화면');
    ov.innerHTML = '<div class="rk820-cfv-top">'
      + ' <button type="button" id="rk820CctvClose" class="rk820-cfv-close" aria-label="전체화면 닫기">✕</button>'
      + ' <b id="rk820CctvTitle">CCTV</b>'
      + ' <span id="rk820CctvZoomChip" class="rk820-cfv-chip">100%</span>'
      + '</div>'
      + '<div class="rk820-cfv-stage" id="rk820CctvStage"><div class="rk820-cfv-wrap" id="rk820CctvWrap"></div></div>'
      + '<div class="rk820-cfv-tools">'
      + ' <button type="button" id="rk820CctvZoomOut" aria-label="축소">−</button>'
      + ' <button type="button" id="rk820CctvZoomReset" aria-label="배율 100% 으로 되돌리기">1:1</button>'
      + ' <button type="button" id="rk820CctvZoomIn" aria-label="확대">＋</button>'
      + ' <span class="rk820-cfv-hint">두 손가락으로 벌리거나 화면을 두 번 탭 → 확대 · 닫기 ✕</span>'
      + '</div>';
    document.body.appendChild(ov);
    var stage = id('rk820CctvStage');

    function apply() {
      var wr = id('rk820CctvWrap'); if (!wr) return;
      wr.style.transform = 'translate(' + CF.tx.toFixed(1) + 'px,' + CF.ty.toFixed(1) + 'px) scale(' + CF.z.toFixed(3) + ')';
      var chip = id('rk820CctvZoomChip'); if (chip) chip.textContent = Math.round(CF.z * 100) + '%';
      var cl = ov.querySelector('.rk820-cfv-stage'); if (cl) cl.classList.toggle('is-zoomed', CF.z > 1.02);
    }
    function clampPan() {
      var st = stage.getBoundingClientRect();
      var mx = Math.max(0, (st.width * (CF.z - 1)) / 2), my = Math.max(0, (st.height * (CF.z - 1)) / 2);
      CF.tx = Math.max(-mx, Math.min(mx, CF.tx)); CF.ty = Math.max(-my, Math.min(my, CF.ty));
    }
    function setZoom(z, cx, cy) {
      var old = CF.z;
      z = Math.max(1, Math.min(5, z));
      if (cx != null && cy != null) {
        var r = stage.getBoundingClientRect();
        var ox = cx - (r.left + r.width / 2), oy = cy - (r.top + r.height / 2);
        var k = z / old;
        CF.tx = ox - (ox - CF.tx) * k; CF.ty = oy - (oy - CF.ty) * k;
      }
      CF.z = z; if (z <= 1.0001) { CF.z = 1; CF.tx = 0; CF.ty = 0; } else clampPan();
      apply();
      log('CctvZoom', { z: Math.round(CF.z * 100) / 100, at: now() });
    }

    function stagePt(e) { var r = stage.getBoundingClientRect(); return { x: e.clientX, y: e.clientY, rx: e.clientX - r.left, ry: e.clientY - r.top }; }

    stage.addEventListener('pointerdown', function (e) {
      try { stage.setPointerCapture(e.pointerId); } catch (e0) {}
      var pt = stagePt(e); CF.ptrs[e.pointerId] = pt;
      var ids = Object.keys(CF.ptrs);
      if (ids.length === 1) {
        CF.down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: now(), tx: CF.tx, ty: CF.ty, moved: false };
      } else if (ids.length === 2) {
        var a = CF.ptrs[ids[0]], b = CF.ptrs[ids[1]];
        var dx = a.x - b.x, dy = a.y - b.y;
        CF.pinch = { d: Math.sqrt(dx * dx + dy * dy) || 1, z: CF.z, tx: CF.tx, ty: CF.ty, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, used: true };
        CF.pinchUsed = true; CF.down = null;
      }
    });
    stage.addEventListener('pointermove', function (e) {
      if (!CF.ptrs[e.pointerId]) return;
      CF.ptrs[e.pointerId] = stagePt(e);
      var ids = Object.keys(CF.ptrs);
      if (ids.length >= 2 && CF.pinch) {
        var a = CF.ptrs[ids[0]], b = CF.ptrs[ids[1]];
        var dx = a.x - b.x, dy = a.y - b.y; var d = Math.sqrt(dx * dx + dy * dy) || 1;
        var nz = Math.max(1, Math.min(5, CF.pinch.z * (d / CF.pinch.d)));
        CF.z = nz;
        var mx = (a.x + b.x) / 2 - CF.pinch.cx, my = (a.y + b.y) / 2 - CF.pinch.cy;
        CF.tx = CF.pinch.tx + mx; CF.ty = CF.pinch.ty + my;
        if (CF.z <= 1.0001) { CF.z = 1; CF.tx = 0; CF.ty = 0; } else clampPan();
        apply();
        log('CctvZoom', { z: Math.round(CF.z * 100) / 100, at: now(), pinch: true });
        return;
      }
      if (CF.down && CF.down.id === e.pointerId) {
        var mvx = e.clientX - CF.down.x, mvy = e.clientY - CF.down.y;
        if (Math.abs(mvx) > 10 || Math.abs(mvy) > 10) CF.down.moved = true;
        if (CF.z > 1.02 && CF.down.moved) {
          CF.tx = CF.down.tx + mvx; CF.ty = CF.down.ty + mvy; clampPan(); apply();
        }
      }
    });
    function endPtr(e) {
      var pt = CF.ptrs[e.pointerId]; delete CF.ptrs[e.pointerId];
      var ids = Object.keys(CF.ptrs);
      if (ids.length < 2) { CF.pinch = null; }
      if (ids.length === 0) { CF.pinchUsed = false; }
      if (CF.down && CF.down.id === e.pointerId && pt) {
        var d = CF.down; CF.down = null;
        var dur = now() - d.t, dist = Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y);
        if (e.type === 'pointerup' && dur < 320 && dist < 16 && !CF.pinchUsed) {
          var tt = now();
          if (tt - CF.lastTap < 340 && Math.abs(e.clientX - CF.lastTapX) < 40 && Math.abs(e.clientY - CF.lastTapY) < 40) {
            /* 더블탭 → 1배 ↔ 2.2배 (탭한 지점 중심) */
            CF.lastTap = 0;
            if (CF.z > 1.05) setZoom(1); else setZoom(2.2, e.clientX, e.clientY);
            log('CctvDblTap', { z: CF.z, at: now() });
          } else { CF.lastTap = tt; CF.lastTapX = e.clientX; CF.lastTapY = e.clientY; }
        }
      }
    }
    stage.addEventListener('pointerup', endPtr);
    stage.addEventListener('pointercancel', endPtr);
    stage.addEventListener('wheel', function (e) {
      e.preventDefault();
      var f = e.deltaY < 0 ? 1.18 : (1 / 1.18);
      setZoom(CF.z * f, e.clientX, e.clientY);
    }, { passive: false });

    var bIn = id('rk820CctvZoomIn'), bOut = id('rk820CctvZoomOut'), bRst = id('rk820CctvZoomReset'), bCls = id('rk820CctvClose');
    if (bIn) bIn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); setZoom(CF.z * 1.5); });
    if (bOut) bOut.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); setZoom(CF.z / 1.5); });
    if (bRst) bRst.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); setZoom(1); });
    if (bCls) bCls.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); closeCctvFull(false); });
    return ov;
  }

  function openCctvFull(tile) {
    if (!tile) return false;
    var ov = ensureCctvFull();
    var bodyEl = tile.querySelector('.tr-mm-body');
    var wrap = id('rk820CctvWrap'); if (!wrap) return false;
    if (CF.open) closeCctvFull(true);
    CF.open = true; CF.tile = tile; CF.z = 1; CF.tx = 0; CF.ty = 0; CF.ptrs = {}; CF.pinch = null; CF.down = null; CF.lastTap = 0;
    var media = bodyEl ? bodyEl.querySelector('video, img.tr-mm-vid, img.tr-mm-thumb') : null;
    CF.media = media || null; CF.parent = null; CF.next = null;
    wrap.innerHTML = '';
    wrap.className = 'rk820-cfv-wrap';
    if (media) {
      CF.parent = media.parentNode; CF.next = media.nextSibling;
      media.classList.add('rk820-cfv-media');
      wrap.appendChild(media);
      wrap.classList.add('has-media');
    } else if (bodyEl) {
      var cl = document.createElement('div'); cl.className = 'rk820-cfv-clone'; cl.innerHTML = bodyEl.innerHTML;
      var inner = cl.firstElementChild; if (inner) inner.classList.add('rk820-cfv-cloned');
      wrap.appendChild(cl);
    }
    var capB = tile.querySelector('.tr-mm-cap b');
    var ttl = id('rk820CctvTitle'); if (ttl) ttl.textContent = ((capB && capB.textContent) || 'CCTV').trim();
    ov.hidden = false;
    ov.classList.add('is-on');
    try { document.documentElement.classList.add('rk820-cfv-open'); } catch (e0) {}
    var wr = id('rk820CctvWrap'); if (wr) wr.style.transform = 'translate(0px,0px) scale(1)';
    var chip = id('rk820CctvZoomChip'); if (chip) chip.textContent = '100%';
    stackPushV('x:rk820ctvfull', function () { closeCctvFull(true); });
    var rc = window.__rk817c;
    log('CctvFull', { open: true, title: (ttl && ttl.textContent) || '', kind: tile.getAttribute('data-kind'), fromPage: (rc && rc.multiPage) ? rc.multiPage() : -1, hasMedia: !!media, at: now() });
    return true;
  }

  function closeCctvFull(fromBack) {
    var ov = id('rk820CctvFull'); if (!ov || ov.hidden || !CF.open) return false;
    var wrap = id('rk820CctvWrap');
    if (CF.media && wrap && CF.media.parentNode === wrap) {
      try { CF.media.classList.remove('rk820-cfv-media'); } catch (e0) {}
      try {
        if (CF.parent && CF.parent.isConnected && CF.parent.closest && CF.parent.closest('#mmGrid')) CF.parent.insertBefore(CF.media, CF.next && CF.next.parentNode === CF.parent ? CF.next : null);
        else { var tb = CF.tile && CF.tile.querySelector('.tr-mm-body'); if (tb) tb.appendChild(CF.media); }
      } catch (e1) {}
    }
    if (wrap) wrap.innerHTML = '';
    ov.hidden = true; ov.classList.remove('is-on');
    try { document.documentElement.classList.remove('rk820-cfv-open'); } catch (e2) {}
    CF.open = false; CF.media = null; CF.parent = null; CF.next = null; CF.tile = null; CF.z = 1; CF.tx = 0; CF.ty = 0;
    if (!fromBack) stackRemoveV('x:rk820ctvfull');
    var rc = window.__rk817c;
    log('CctvFull', { open: false, fromBack: !!fromBack, page: (rc && rc.multiPage) ? rc.multiPage() : -1, at: now() });
    return true;
  }

  function cctvTileClickGuard() {
    /* 드래그·길게 누르기 뒤에 오는 클릭은 무시(자리 바꾸기 중 오확대 방지) */
    if (!CF.down || CF.down.tile !== 1) return false;
    return false;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ③ 문서 세트 3장 공통 — 미입력만 펼침 · 채워지면 자동 접힘 (#163939·#164003·#164018)
     ══════════════════════════════════════════════════════════════════════════ */
  var F = { done: {}, page: -1, pageAt: 0 };

  function docsetOn() {
    try { return !!(window.__talk && window.__talk.state && window.__talk.state.view === 'docset'); } catch (e) { return false; }
  }
  function dsData() {
    try {
      var t = window.__talk;
      var d = t && t.dsState;
      var c = (t && typeof t.dsCalc === 'function') ? t.dsCalc() : null;
      return { d: d || null, c: c || null };
    } catch (e) { return { d: null, c: null }; }
  }
  function setFold(el, key, done) {
    if (!el) return;
    var prev = F.done[key];
    if (prev === undefined) {
      F.done[key] = !!done;
      el.classList.toggle('open', !done);
      el.classList.toggle('is-done', !!done);
    } else if (done && !prev) {
      F.done[key] = true; el.classList.remove('open'); el.classList.add('is-done');
      log('AutoFold', { key: key, at: now() });
    } else if (!done && prev) {
      F.done[key] = false; el.classList.add('open'); el.classList.remove('is-done');
    }
    var h = el.querySelector('.rk820-fold-h, .bh');
    if (h) h.setAttribute('aria-expanded', el.classList.contains('open') ? 'true' : 'false');
  }
  function collapseSync() {
    if (!docsetOn()) return;
    var st = dsData(), d = st.d, c = st.c; if (!d || !c) return;
    /* 페이지 진입 시 맨 위로 — 2/2 계산서 제목 배너가 탭 바 밑에서 반 토막 잘리지 않게 (#163928) */
    var page = (window.__rk819 && window.__rk819.state) ? window.__rk819.state().page : 0;
    if (page !== F.page) {
      F.page = page; F.pageAt = now();
      for (var pi = 0; pi < 2; pi++) { var scp = id('r819Sc' + pi); if (scp) scp.scrollTop = 0; }
    }
    var sc2 = id('r819Sc1');
    if (page === 1 && sc2 && (now() - F.pageAt) < 900 && sc2.scrollTop > 0 && sc2.scrollTop < 160) sc2.scrollTop = 0;

    /* 1/3 구난동의서 — 사고 차량·공급자 정보 카드 */
    var carDone = !!(String(d.carNo || '').trim() && String(d.carType || '').trim() && String((d.biz && d.biz.name) || '').trim() && String((d.biz && d.biz.reg) || '').trim());
    var carEl = id('r819ConsentCar');
    if (carEl) {
      setFold(carEl, 'car', carDone);
      var cs = id('rk820CarSum');
      if (cs) {
        var sum = (String(d.carNo || '').trim() || '차량번호 미입력') + ' · ' + (String((d.biz && d.biz.name) || '').trim() || '공급자 미입력');
        if (cs.textContent !== sum) cs.textContent = sum;
      }
    }
    /* 3/3 계산서 — 피견인차 / 공급자 / 견인차 입력 바 */
    var ownDone = !!(String(d.carNo || '').trim() && String(d.carType || '').trim());
    var supDone = !!(String((d.biz && d.biz.name) || '').trim() && String((d.biz && d.biz.reg) || '').trim());
    var wk = 0; try { wk = qa('#r819WorkerNames .nmchip').length; } catch (eW0) {}
    var trkDone = !!(String(d.truck || '').trim() && String(d.tripType || '').trim() && wk > 0 && String(d.towTo || '').trim());
    setFold(q('.r819-big[data-r819big="own"]'), 'own', ownDone);
    setFold(q('.r819-big[data-r819big="sup"]'), 'sup', supDone);
    setFold(q('.r819-big[data-r819big="trk"]'), 'trk', trkDone);
    /* 2/3 요금표 — 입력 아코디언 (채워지면 자동 접힘) */
    var craneOn = !!((c.crane && (c.crane.on || c.crane.amount > 0)) || (c.winch && (c.winch.on || c.winch.amount > 0)) || (c.dolly && (c.dolly.on || c.dolly.amount > 0)) || (c.store && (c.store.on || c.store.amount > 0)));
    setFold(q('.r819-acc[data-r819acc="f-tow"]'), 'f-tow', !!c.tow.on);
    setFold(q('.r819-acc[data-r819acc="f-sur"]'), 'f-sur', !!(c.pctSum > 0 || (c.turn && c.turn.on) || c.surAmt > 0));
    setFold(q('.r819-acc[data-r819acc="f-body"]'), 'f-body', !!c.body.on);
    setFold(q('.r819-acc[data-r819acc="f-crane"]'), 'f-crane', craneOn);
    setFold(q('.r819-acc[data-r819acc="f-safety"]'), 'f-safety', !!c.safety.on);
    /* 1/3 결과(요금 세부) 아코디언 — 적용·완료된 항목만 노출 (#164018) */
    var feeOn = {
      'c-tow': !!c.tow.on,
      'c-crane': !!(craneOn || (c.craneOt && (c.craneOt.on || c.craneOt.amount > 0))),
      'c-body': !!c.body.on,
      'c-sur': !!(c.pctSum > 0 || (c.turn && (c.turn.on || c.turn.amount > 0)) || c.surAmt > 0),
      'c-extra': !!(c.extras && c.extras.length)
    };
    Object.keys(feeOn).forEach(function (k) {
      var el = q('.r819-acc[data-r819acc="' + k + '"]'); if (!el) return;
      var show = feeOn[k];
      if (el.hidden === show) el.hidden = !show;
      if (el.hidden && el.classList.contains('open')) el.classList.remove('open');
    });
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ④ 동기화 틱 — 멀티 페이지 변경 감지 → 탭 라벨·스와이프·통합 버튼 갱신
     ══════════════════════════════════════════════════════════════════════════ */
  function sync() {
    try {
      var v = view();
      if (v !== 'multi') {
        if (S.lastView === 'multi') { S.lastView = ''; S.page = -1; }
        if (CF.open) { try { closeCctvFull(true); } catch (eCf0) {} }
        syncGonowUni();
        collapseSync();
        return;
      }
      S.lastView = 'multi';
      var rc = window.__rk817c;
      var page = (rc && typeof rc.multiPage === 'function') ? rc.multiPage() : -1;
      if (page < 0 || page > 2) return;
      var sub = id('mmSub');
      if (sub) {
        var txt = PAGE_LABEL[page];
        if (sub.getAttribute('data-rk820') !== txt) sub.setAttribute('data-rk820', txt);
      }
      var viewEl = q('.tr-view-multi');
      if (viewEl) viewEl.setAttribute('data-rk820-page', String(page));
      updateSwipe(page);
      ensureTileUni();
      syncGonowUni();
      if (S.page !== page) {
        S.page = page;
        log('Page', { page: page, short: PAGE_SHORT[page], at: now() });
      }
    } catch (e) {}
  }

  function init() {
    document.addEventListener('pointerdown', onPointerDownCapture, true);
    document.addEventListener('pointermove', onPointerMoveCapture, true);
    document.addEventListener('pointerup', onPointerUpCapture, true);
    document.addEventListener('pointercancel', onPointerUpCapture, true);
    document.addEventListener('click', onClickCapture, true);
    sync();
    try { setInterval(sync, 80); } catch (e0) {}
    try { window.addEventListener('load', sync); } catch (e1) {}
    try { window.addEventListener('resize', function () { try { ensureTileUni(); } catch (e2) {} }); } catch (e3) {}
    log('Ready', { at: now(), ver: V });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rk820 = {
    ver: V,
    sync: sync,
    state: function () {
      var rc = window.__rk817c;
      return {
        view: view(),
        page: (rc && typeof rc.multiPage === 'function') ? rc.multiPage() : -1,
        subAttr: (id('mmSub') && id('mmSub').getAttribute('data-rk820')) || '',
        swipe: (function () { var b = id('rk820Swipe'); return b ? { page: b.getAttribute('data-page'), prev: b.getAttribute('data-prev'), next: b.getAttribute('data-next') } : null; })(),
        uniTile: !!id('rk820UniTile'),
        uniMain: (function () { var b = id('dvSendBtn'); return b ? { text: String(b.textContent || '').trim(), uni: b.getAttribute('data-rk820-uni') } : null; })()
      };
    },
    uniText: UNI_TEXT
  };
})();
