/* ══════════════════════════════════════════════════════════════════════════
   v778 — 01 고속도로 CCTV «2페이지 가로 넘김» 동작 (사장님 확정 2026-12-17)
     · 위 [모니터 | 목록·안내] 탭 · 좌우로 밀어 넘기기 (화면 어디서나)
     · 1페이지 = 검색줄 + 4분할 + 메인 1화면 + 지도 (순수 모니터)
     · 2페이지 = 예약·연속 녹화 · 무료 입점 · 가까운 CCTV 목록 · 국토부/도시 CCTV ·
                 위치 주소 복사 · 상세 사용 안내
     · 「다시 연결 중…」이 8초를 넘으면 다음 가까운 CCTV로 스스로 넘어간다
   기존 rkCctv* 기능은 건드리지 않고 화면만 다시 묶는다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkCctv2p778) return;
  window.__rkCctv2p778 = 1;

  var PAGE_KEY = 'rk-cctv-page';
  var S = { page: 1, built: 0, swipe: null, hop: 0, hopAt: 0, stuckAt: 0, lastSel: null };

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function q(sel, root) { try { return (root || document).querySelector(sel); } catch (e) { return null; } }
  function qa(sel, root) { try { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); } catch (e) { return []; } }
  function toast(m) { try { if (typeof setToast === 'function') setToast(m); } catch (e) {} }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ── ① 페이지 탭 만들기 ─────────────────────────────────────────────────── */
  function ensurePager(card) {
    var pager = $('cctv-pager');
    if (pager) return pager;
    if (!card) return null;
    pager = document.createElement('div');
    pager.className = 'cctv-pager';
    pager.id = 'cctv-pager';
    pager.setAttribute('role', 'tablist');
    pager.setAttribute('aria-label', 'CCTV 창 — 1페이지 모니터 / 2페이지 목록·안내');
    pager.innerHTML =
      '<button type="button" class="on" id="cctv-pg-b1" role="tab" aria-selected="true" aria-controls="cctv-pane1" onclick="return rkCctvPage(1)">'
      + '<svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-eye"/></svg>모니터</button>'
      + '<button type="button" id="cctv-pg-b2" role="tab" aria-selected="false" aria-controls="cctv-pane2" onclick="return rkCctvPage(2)">'
      + '<svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-folder"/></svg>목록·안내</button>'
      + '<span class="cctv-pg-dot" aria-hidden="true"><i class="on"></i><i></i></span>';
    var head = q('.rg-head', card);
    if (head && head.parentNode === card) card.insertBefore(pager, head.nextSibling);
    else card.insertBefore(pager, card.firstChild);
    return pager;
  }

  /* ── ② 두 페이지 상자 만들기 + 원래 있던 것들 옮겨 담기 ────────────────── */
  function ensurePanes(card) {
    var panes = $('cctv-panes');
    if (panes) return panes;
    if (!card) return null;
    panes = document.createElement('div');
    panes.className = 'cctv-panes';
    panes.id = 'cctv-panes';

    var p1 = document.createElement('div');
    p1.className = 'cctv-pane on';
    p1.id = 'cctv-pane1';
    p1.setAttribute('role', 'tabpanel');
    p1.setAttribute('aria-label', '1페이지 — 실시간 모니터 (4분할 · 메인 1화면 · 지도)');

    var p2 = document.createElement('div');
    p2.className = 'cctv-pane';
    p2.id = 'cctv-pane2';
    p2.setAttribute('role', 'tabpanel');
    p2.setAttribute('aria-label', '2페이지 — 녹화 설정 · 가까운 도로 CCTV 목록 · 상세 안내');
    p2.innerHTML = '<div class="cctv-p2head">'
      + '<svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-cctv"/></svg>'
      + '녹화 설정 · 가까운 CCTV 목록 · 상세 안내<span>— 왼쪽으로 밀면 모니터로 돌아갑니다</span></div>';

    panes.appendChild(p1);
    panes.appendChild(p2);
    card.appendChild(panes);
    return panes;
  }

  function moveInto(el, host) {
    if (!el || !host || el.parentNode === host) return;
    try { host.appendChild(el); } catch (e) {}
  }

  /* 1페이지 — 검색줄 · 영상(플레이어) · 지도  /  2페이지 — 그 밖의 모든 글·목록 */
  function arrange(card, panes) {
    var p1 = $('cctv-pane1'), p2 = $('cctv-pane2');
    if (!p1 || !p2) return false;
    var moved = 0;

    /* 상단 묶음(접기 상자) 안에 있던 것들을 꺼낸다 — 접힘 설정과 무관하게 늘 보이게 */
    var search = q('.cctv-search', card);
    var vhint = $('cctv-vhint');
    var now = q('.cctv-now', card);
    var favhead = q('.cctv-favhead', card);
    var chips = $('cctv-chips');
    var favacts = q('.cctv-favacts', card);

    if (search && search.parentNode !== p1) { moveInto(search, p1); moved++; }
    if (vhint && vhint.parentNode !== p1) { moveInto(vhint, p1); moved++; }
    var player = $('cctv-player');
    if (player && player.parentNode !== p1) {
      /* 영상은 검색줄 바로 아래로 */
      p1.appendChild(player);
      if (search && search.nextSibling !== player) { p1.insertBefore(player, search.nextSibling); }
      moved++;
    }
    var mapbox = $('cctv-mapbox');
    if (mapbox && mapbox.parentNode !== p1) { moveInto(mapbox, p1); moved++; }

    /* 2페이지 — 순서: 주소 · 관심 CCTV · (관심 추가/상황실) · 녹화 · 입점 · 목록 · 링크 · 복사 · 안내 */
    var head = q('.cctv-p2head', p2);
    var anchor = head ? head : null;
    function into2(el) {
      if (!el) return;
      if (el.parentNode === p2) { anchor = el; return; }
      p2.insertBefore(el, anchor ? anchor.nextSibling : null);
      anchor = el;
      moved++;
    }
    into2(now);
    into2(favhead);
    if (favacts && !(q('#cctv-tabs', player) && q('#cctv-tabs', player).contains(favacts))) into2(favacts);
    into2(chips);
    into2($('cctv-sched'));
    into2($('cctv-long'));
    into2($('cctv-freejoin'));
    into2(q('.cctv-listhead', card));
    into2($('cctv-list'));
    into2(q('.cctv-acts', card));
    into2($('cctv-copy'));
    qa('.cctv-tip', card).forEach(into2);
    into2(q('.cctv-note', card));

    /* 1페이지에는 검색줄·영상·지도만 남긴다 — 다른 모듈이 나중에 끼워 넣은
       펼치기 칩·안내 띠·읽어 주기 줄은 전부 2페이지로 */
    var ALLOW1 = { 'cctv-search': 1, 'cctv-vhint': 1, 'cctv-player': 1, 'cctv-mapbox': 1 };
    qa(':scope > *', p1).forEach(function (el) {
      if (!el) return;
      if (el.id && ALLOW1[el.id]) return;
      if (el.classList.contains('cctv-search') || el.classList.contains('cctv-vhint')) return;
      if (el.id === 'cctv-player' || el.id === 'cctv-mapbox') return;
      if (el.contains(player) && player) return;
      moveInto(el, p2);
      moved++;
    });

    /* 카드에 남아 있던 «펼치기 칩 · 안내 띠 · 읽어 주기 줄» 도 2페이지로 —
       1페이지는 모니터만 남겨 화면에 꽉 차게 (사장님 캡처: 위쪽 글이 1페이지를 잡아먹었다) */
    var keep = ['rg-grip', 'rg-head'];
    qa(':scope > *', card).forEach(function (el) {
      if (!el || !el.id && !el.className) return;
      var id = el.id || '';
      var cls = String(el.className || '');
      if (id === 'cctv-pager' || id === 'cctv-panes') return;
      if (el.classList.contains('rg-grip') || el.classList.contains('rg-head')) return;
      if (el.classList.contains('sheet-fb') || el.classList.contains('bfg-fb') || el.classList.contains('rk-fb-bar')) return;
      if (el.classList.contains('rg-sub')) return;
      if (p1.contains(el)) return;
      /* 이미 2페이지 안이면 그대로 */
      if (p2.contains(el)) return;
      /* 페이지 상자·탭은 그대로 */
      if (el.classList.contains('cctv-panes') || el.classList.contains('cctv-pager')) return;
      moveInto(el, p2);
      moved++;
    });

    /* 빈 접기 상자는 감춘다 */
    var fold = $('cctv-topfold');
    if (fold && !fold.querySelector('.cctv-search, .cctv-now, .cctv-chips, .cctv-favhead')) {
      try { fold.hidden = true; fold.style.display = 'none'; } catch (e) {}
    }
    return moved > 0;
  }

  /* ── ③ 페이지 넘기기 ───────────────────────────────────────────────────── */
  function paint() {
    var panes = $('cctv-panes');
    if (!panes) return;
    var p2 = S.page === 2;
    try { document.body.classList.toggle('cctv-p2', p2); } catch (e0) {}
    var pane1 = $('cctv-pane1'), pane2 = $('cctv-pane2');
    if (pane1) pane1.classList.toggle('on', !p2);
    if (pane2) pane2.classList.toggle('on', p2);
    var b1 = $('cctv-pg-b1'), b2 = $('cctv-pg-b2');
    if (b1) { b1.classList.toggle('on', !p2); b1.setAttribute('aria-selected', p2 ? 'false' : 'true'); }
    if (b2) { b2.classList.toggle('on', p2); b2.setAttribute('aria-selected', p2 ? 'true' : 'false'); }
    var dots = qa('#cctv-pager .cctv-pg-dot i');
    dots.forEach(function (d, i) { d.classList.toggle('on', (i === 0) ? !p2 : p2); });
    try { localStorage.setItem(PAGE_KEY, p2 ? '2' : '1'); } catch (e1) {}
    var pane = $('cctv-pane' + S.page);
    if (pane && p2) { try { pane.scrollTop = 0; } catch (e2) {} }
    setTimeout(fitPage1, 120);
    /* 지도가 페이지를 넘어가도 크기를 다시 잰다(안 보이던 동안 0 이었을 수 있다) */
    setTimeout(function () {
      try { if (rkCmap && rkCmap.map) { rkCmap.map.invalidateSize(); rkCmapPaint(); } } catch (e3) {}
    }, 90);
  }
  function setPage(n, silent) {
    S.page = (n === 2) ? 2 : 1;
    paint();
    if (!silent) {
      try {
        toast(S.page === 2
          ? '2페이지 — 녹화 설정 · 가까운 도로 CCTV 목록 · 상세 안내입니다. 왼쪽으로 밀면 모니터로 돌아갑니다.'
          : '1페이지 — 실시간 모니터입니다. 오른쪽으로 밀면 목록·안내가 나옵니다.');
      } catch (e) {}
    }
    return false;
  }

  /* ── ④ 손가락으로 넘기기 (화면 어디서나, 지도·4분할 칸 제외) ────────────── */
  function bindSwipe(panes) {
    if (!panes || panes.__rkSw2) return;
    panes.__rkSw2 = 1;
    var t0 = 0, x0 = 0, y0 = 0, dx = 0, dy = 0, lock = 0, skip = 0;
    function noSwipe(t) {
      try {
        if (!t || !t.closest) return false;
        return !!t.closest('#cctv-map, #cctv-room, .cctv-vbar, .cctv-grip, input, textarea, select');
      } catch (e) { return false; }
    }
    panes.addEventListener('touchstart', function (ev) {
      if (ev.touches.length !== 1) { skip = 1; return; }
      skip = noSwipe(ev.target) ? 1 : 0;
      if (skip) return;
      t0 = Date.now(); lock = 0; dx = 0; dy = 0;
      x0 = ev.touches[0].clientX; y0 = ev.touches[0].clientY;
    }, { passive: true });
    panes.addEventListener('touchmove', function (ev) {
      if (skip || ev.touches.length !== 1) return;
      dx = ev.touches[0].clientX - x0;
      dy = ev.touches[0].clientY - y0;
      if (!lock) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dx) > Math.abs(dy) * 1.35) lock = 1;
        else { skip = 1; return; }
      }
      try { ev.preventDefault(); } catch (e0) {}
    }, { passive: false });
    function end() {
      if (skip) { skip = 0; return; }
      var moved = Math.abs(dx) > Math.abs(dy) * 1.35;
      if (moved && (Math.abs(dx) > 48 || Math.abs(dx) > 14 && Date.now() - t0 < 260)) {
        if (dx < 0) setPage(2); else setPage(1);
      }
      dx = 0; dy = 0; lock = 0;
    }
    panes.addEventListener('touchend', end);
    panes.addEventListener('touchcancel', end);
    /* 마우스(PC)에서도 끌어 넘길 수 있게 */
    var md = 0, mx0 = 0;
    panes.addEventListener('pointerdown', function (ev) {
      if (ev.pointerType !== 'mouse' || ev.button !== 0) return;
      if (noSwipe(ev.target)) return;
      md = 1; mx0 = ev.clientX;
    });
    panes.addEventListener('pointerup', function (ev) {
      if (!md || ev.pointerType !== 'mouse') return;
      md = 0;
      var d = ev.clientX - mx0;
      if (Math.abs(d) > 90) { if (d < 0) setPage(2); else setPage(1); }
    });
  }

  /* ── ⑤ 「다시 연결 중…」이 길면 다음 가까운 CCTV로 ─────────────────────── */
  /* 지도 전체화면이 풀리면 페이지 넘김 상태를 원래대로 되살린다 */
  function watchMapFull() {
    var m = $('cctv-map');
    if (!m || m.__rkP2Fs) return;
    m.__rkP2Fs = 1;
    try {
      new MutationObserver(function () { paint(); }).observe(m, { attributes: true, attributeFilter: ['class'] });
    } catch (e) {}
  }

  function watchStuck() {
    if (S.timer) return;
    S.timer = setInterval(function () {
      var sh = $('cctv-sheet');
      if (!sh || sh.hidden) { S.stuckAt = 0; return; }
      var st = $('cctv-state');
      var C = window.rkCctv || {};
      if (!st || st.hidden) { S.stuckAt = 0; S.hop = 0; return; }
      var tx = (($('cctv-state-tx') || {}).textContent || '');
      if (tx.indexOf('다시 연결') < 0 && tx.indexOf('연결 중') < 0) { S.stuckAt = 0; return; }
      if (!S.stuckAt) S.stuckAt = Date.now();
      var wait = 8000;
      if (Date.now() - S.stuckAt < wait) return;
      S.stuckAt = 0;
      /* 8초 넘게 검은 화면이면 바로 다음 CCTV로 넘어가 본다 (두 번까지) */
      var items = (C.items || []);
      var now2 = Date.now();
      if (S.hop < 2 && items.length > 1 && (now2 - S.hopAt) > 3000) {
        S.hop++; S.hopAt = now2;
        try { toast('이 CCTV가 응답하지 않아 다음 가까운 CCTV로 넘어갑니다.'); } catch (e0) {}
        try { if (typeof window.rkCctvStep === 'function') window.rkCctvStep(1); } catch (e1) {}
      } else if (S.hop >= 2) {
        try {
          if (typeof window.rkCctvState === 'function') {
            rkCctvState('지금은 이 지역 영상이 어렵습니다 — [다시 찾기]를 누르거나 목록·안내에서 다른 CCTV를 골라 주세요.');
          }
        } catch (e2) {}
      }
    }, 1500);
  }

  /* ── ⑥ 시트가 열릴 때마다: 1페이지부터 ──────────────────────────────────── */
  function onOpen() {
    var sh = $('cctv-sheet');
    if (!sh || sh.hidden) return;
    build();
    setPage(1, true);
    try { if (window.rkRoomRefresh) rkRoomRefresh(); } catch (e) {}
  }
  function watchSheet() {
    var sh = $('cctv-sheet');
    if (!sh || sh.__rkP2Watch) return;
    sh.__rkP2Watch = 1;
    try {
      new MutationObserver(function () {
        if (!sh.hidden) setTimeout(onOpen, 30);
      }).observe(sh, { attributes: true, attributeFilter: ['hidden'] });
    } catch (e) {}
  }

  /* ── ⑦ 만들기 ──────────────────────────────────────────────────────────── */
  function build() {
    var card = q('#cctv-sheet .rg-card.cctv-card');
    if (!card) return false;
    /* 시트 안쪽(부분 HTML)이 아직 안 왔으면 기다린다 */
    if (!$('cctv-player') && !$('cctv-mapbox')) return false;
    ensurePager(card);
    var panes = ensurePanes(card);
    arrange(card, panes);
    bindSwipe(panes);
    watchFit();
    paint();
    watchStuck();
    watchMapFull();
    fitPage1();
    setTimeout(fitPage1, 260);
    setTimeout(fitPage1, 900);
    S.built = 1;
    return true;
  }


  /* 위에 배너·안내 줄이 붙어 1페이지 높이가 줄면 지도를 그만큼 줄인다 */
  function watchFit() {
    if (S.ro || !window.ResizeObserver) return;
    try {
      S.ro = new ResizeObserver(function () { fitPage1(); });
      var c = q('#cctv-sheet .rg-card.cctv-card');
      if (c) S.ro.observe(c);
      var p = $('cctv-pane1');
      if (p) S.ro.observe(p);
    } catch (e) { S.ro = 0; }
  }

  /* ── ⑧ 1페이지 지도 높이 «남는 만큼» — 위에 무엇이 붙어도 화면에 꼭 맞춘다 ───── */
  function fitPage1() {
    try {
      var p1 = $('cctv-pane1'), map = $('cctv-map'), mb = $('cctv-mapbox');
      if (!p1 || !map || !mb) return;
      if (!p1.classList.contains('on')) return;
      if (map.classList.contains('rkc-sized')) return;   /* 손으로 키운 크기는 존중 */
      if (!p1.clientHeight) return;
      var used = 0;
      Array.prototype.forEach.call(p1.children, function (c) {
        if (c === mb) return;
        var cs = null;
        try { cs = getComputedStyle(c); } catch (e0) { return; }
        if (!cs || cs.display === 'none') return;
        var r = c.getBoundingClientRect();
        if (!r.height) return;
        used += r.height + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0);
      });
      var extra = 18;   /* 사이 여백 + 지도 아래 칩 줄 숨통 */
      var h = Math.floor(p1.clientHeight - used - extra);
      if (h < 96) h = 96;
      if (Math.abs((parseFloat(map.style.height) || 0) - h) > 2) {
        map.style.height = h + 'px';
        map.style.minHeight = '0px';
        setTimeout(function () {
          try { if (window.rkCmap && rkCmap.map) { rkCmap.map.invalidateSize(); } } catch (e1) {}
        }, 60);
      }
    } catch (e) {}
  }
  try { window.rkCctvFitPage1 = fitPage1; } catch (eF) {}

  function boot() {
    watchSheet();
    build();
    var n = 0;
    var t = setInterval(function () {
      n++;
      if (build() || n > 40) { try { clearInterval(t); } catch (e) {} }
    }, 400);
    /* 시트 안쪽이 나중에 채워지는 경우(부분 HTML) — 채워지면 다시 묶는다 */
    try {
      var card = q('#cctv-sheet .rg-card.cctv-card');
      if (card && window.MutationObserver) {
        var pend = 0;
        new MutationObserver(function () {
          if (pend) return;
          pend = 1;
          setTimeout(function () { pend = 0; build(); }, 220);
        }).observe(card, { childList: true });
      }
    } catch (e) {}
  }

  try {
    window.rkCctvPage = function (n) { build(); return setPage(n); };
    window.rkCctvPageSet = function (n) { build(); return setPage(n, true); };
    window.rkCctvPageNow = function () { return S.page; };
    window.rkCctv2pBuild = build;
  } catch (e) {}

  if (document.readyState === 'loading') {
    try { document.addEventListener('DOMContentLoaded', boot); } catch (e) {}
  } else { boot(); }
})();
