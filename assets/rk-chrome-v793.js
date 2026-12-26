/* ══════════════════════════════════════════════════════════════════════════
   v793 — 사장님 지시 (2026-12-18 실기기 1000034174 · 음성 지시)
     ① 상단 3방 슬림 1줄 인디케이터 — ◀ 유리 폴더 · ● 레키 TV · 멀티 모니터 ▶
        · 어느 방에서도 늘 보이게(sticky) · 현재 방만 또렷한 알약 · 양옆은 은은한 힌트
        · 톡 = 그 방으로 이동
     ② 본문 좌우 스와이프 — 유리 폴더 ↔ 레키 TV ↔ 멀티 모니터
        (안쪽 가로 스크롤 카드 줄·지도·입력칸 위에서는 받지 않는다)
     ③ 대문 하단 3버튼 → 도톰한 반투명 유리 «플로팅 조종 캡슐»(끌어서 이동 · 이 폰에 기억)
     ④ 순찰 레인 흰 막대·파란 네모 정리(CSS) · 오늘의 레키 알약이 비거나 깨지지 않게
   이모지 금지 — 그림문자 없이 도형과 SVG 만.
   ══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  if (global.__rkChrome793) return;
  global.__rkChrome793 = 1;

  var V = '793';
  var ROOMS = [
    { k: 'folders', t: '유리 폴더' },
    { k: 'fan', t: '레키 TV' },
    { k: 'multi', t: '멀티 모니터' }
  ];
  var SVG_GRID = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></svg>';
  var SVG_HOME = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10.6 12 4l8 6.6V20H4z"/></svg>';
  var SVG_BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4.5 7.5 12 15 19.5"/></svg>';

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return [].slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function shown(el) {
    if (!el || el.hidden) return false;
    try { if (getComputedStyle(el).display === 'none') return false; } catch (e) {}
    var r = el.getBoundingClientRect();
    return r.width > 4 && r.height > 4;
  }
  function roomNow() {
    try { if (global.rkLauncher753 && global.rkLauncher753.state) return global.rkLauncher753.state().style || 'folders'; } catch (e) {}
    var r = $('rkla');
    if (r && r.classList.contains('rkla-st-fan')) return 'fan';
    if (r && r.classList.contains('rkla-st-multi')) return 'multi';
    return 'folders';
  }
  function go(k) {
    if (!k) return false;
    try {
      var pt = global.rkLaserPoint || global.rkPointAt;
      if (pt) pt(q('.rkrs-b[data-room="' + k + '"]') || q('.rkla-sw-btn[data-style="' + k + ']'));
    } catch (eP) {}
    /* 전환 «김나는 모드» — 가운데 제목이 살짝 기울어져 미끄러지고 새 방이 옆에서 들어온다 */
    var s = $('rk-room-strip');
    if (s) { s.classList.remove('rkrs-in'); s.classList.add('rkrs-swap'); }
    var r = false;
    try { if (typeof global.rklaSetStyle === 'function') r = global.rklaSetStyle(k); } catch (e) {}
    if (!r) {
      var b = q('.rkla-sw-btn[data-style="' + k + ']') || q('[data-style="' + k + '"]');
      if (b) { try { b.click(); r = true; } catch (e2) {} }
    }
    setTimeout(swapIn, 260);
    return r;
  }
  function swapIn() {
    var s = $('rk-room-strip');
    if (s) {
      s.classList.remove('rkrs-swap'); s.classList.add('rkrs-in');
      setTimeout(function () { try { s.classList.remove('rkrs-in'); } catch (e) {} }, 520);
    }
    var host = roomNow() === 'multi' ? $('rk-gate') : $('rkla');
    if (host && shown(host)) {
      try { host.classList.remove('rkrs-enter'); void host.offsetWidth; host.classList.add('rkrs-enter'); } catch (e) {}
      setTimeout(function () { try { host.classList.remove('rkrs-enter'); } catch (e2) {} }, 520);
    }
  }

  /* ── ① 상단 3방 슬림 인디케이터 ──────────────────────────────────────── */
  var STRIP = null;

  function buildStrip() {
    var d = document.createElement('div');
    d.id = 'rk-room-strip';
    d.setAttribute('role', 'tablist');
    d.setAttribute('aria-label', '방 전환 — 유리 폴더 · 레키 TV · 멀티 모니터 (좌우로 밀어도 바뀝니다)');
    d.innerHTML = '<button type="button" class="rkrs-b side l" data-room=""><span class="rkrs-ar">◀</span><span class="rkrs-tx"></span></button>'
      + '<button type="button" class="rkrs-b cur" data-room="" role="tab" aria-selected="true">'
      + '<span class="rkrs-dot" aria-hidden="true"></span><span class="rkrs-tx"></span><i class="rkrs-n"></i></button>'
      + '<button type="button" class="rkrs-b side r" data-room=""><span class="rkrs-tx"></span><span class="rkrs-ar">▶</span></button>';
    d.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-room]') : null;
      if (!b) return;
      ev.preventDefault(); ev.stopPropagation();
      var k = b.getAttribute('data-room');
      if (k) go(k);
    }, true);
    return d;
  }
  function stripHost() {
    var style = roomNow();
    if (style === 'multi') {
      var gate = $('rk-gate');
      if (!shown(gate)) return null;
      var wrap = q('.gt-wrap', gate);
      if (!wrap) return null;
      var hd = q('.gt-hd', wrap);
      return { host: wrap, after: hd || null };
    }
    var home = $('rkla');
    if (!shown(home)) return null;
    var hw = q('.rkla-wrap', home);
    if (!hw) return null;
    var hhd = q('.rkla-hd', hw);
    return { host: hw, after: hhd || null };
  }
  function sheetOpen() {
    var ids = ['cam-sheet', 'rk-vs', 'tr-sheet', 'vision-sheet', 'cctv-sheet', 'rkd-scan', 'rkd-sheet',
      'admin-sheet', 'customer-reg-sheet', 'partner-reg-sheet', 'guide-sheet', 'rk-ntc-sheet', 'rkla-drawer',
      'rkla-folder', 'rkla-panel'];
    for (var i = 0; i < ids.length; i++) { if (shown($(ids[i]))) return true; }
    return false;
  }
  function paintStrip() {
    var style = roomNow();
    var ix = 0;
    for (var i = 0; i < ROOMS.length; i++) if (ROOMS[i].k === style) ix = i;
    var cur = ROOMS[ix], prev = ROOMS[(ix + ROOMS.length - 1) % ROOMS.length], next = ROOMS[(ix + 1) % ROOMS.length];
    var s = STRIP || $( 'rk-room-strip');
    if (!s) return;
    var bs = qa('.rkrs-b', s);
    if (bs.length < 3) return;
    var set = function (b, room, side) {
      b.setAttribute('data-room', room.k);
      var tx = q('.rkrs-tx', b);
      if (tx) tx.textContent = room.t;
      b.classList.toggle('cur', !side);
      if (side) b.setAttribute('aria-selected', 'false');
      else { b.setAttribute('aria-selected', 'true'); b.setAttribute('aria-label', '지금 이 방 — ' + room.t); }
    };
    set(bs[0], prev, true);
    set(bs[1], cur, false);
    set(bs[2], next, true);
    var n = q('.rkrs-n', bs[1]);
    if (n) n.textContent = (ix + 1) + '/3';
    s.setAttribute('data-room', style);
  }
  function ensureStrip() {
    var pos = stripHost();
    if (!pos) { var old = $('rk-room-strip'); if (old && old.parentNode) old.parentNode.removeChild(old); return; }
    var host = pos.host, after = pos.after;
    if (!STRIP || !STRIP.parentNode) STRIP = $('rk-room-strip') || buildStrip();
    if (STRIP.parentNode !== host || (after && STRIP.previousElementSibling !== after)) {
      try { host.insertBefore(STRIP, after ? after.nextSibling : host.firstChild); } catch (e) { return; }
    }
    paintStrip();
  }

  /* ── ② 본문 좌우 스와이프로 방 이동 ──────────────────────────────────── */
  /* v800u — 칸(8분할·4분할)·영상 위에서도 좌우로 쓸면 방이 넘어가게 막힘 구역을 줄인다.
     (지도 끌기·iframe·입력칸·가로 스크롤·줄바 위에서만 양보) */
  var SWIPE_BLOCK = '#rk-mmap, .rkt-mmap, .rmm-map, .rkn-map, .vt-map, .cctv-map, .leaflet-container, '
    + '.gt-scr, #gt-scr, .rkt-screen, #rkux-multi, .mx-cell, '
    + '#rkd-lane, .rkla-strip-row, .gt-chstrip, iframe, input, textarea, select, video[controls], '
    + '.rkla-folder, #rkla-folder, #rkla-drawer, #rkla-panel, #rkla-stylesheet, '
    + '.rkla-live-chips, .rkdb-barwrap, .rkdb-tabs, .cctv-panes, #cctv-map, #rk-cctv, .rk-cctv-stage';
  function inBlockedZone(el) {
    try { return !!(el && el.closest && el.closest(SWIPE_BLOCK)); } catch (e) { return false; }
  }
  function inHorizontalScroller(el, root) {
    var n = el;
    while (n && n !== root && n.nodeType === 1) {
      try {
        var cs = getComputedStyle(n);
        var ox = cs.overflowX;
        if ((ox === 'auto' || ox === 'scroll') && n.scrollWidth > n.clientWidth + 8) return true;
      } catch (e) {}
      n = n.parentElement;
    }
    return false;
  }
  function isField(el) {
    try {
      var t = el && el.tagName ? el.tagName.toLowerCase() : '';
      return /^(input|textarea|select)$/.test(t) || !!(el && el.isContentEditable) ||
        !!(el && el.closest && el.closest('[contenteditable="true"]'));
    } catch (e) { return false; }
  }
  var T = { x: 0, y: 0, t: 0, ok: 0, root: null, axis: '', tx: 0, ty: 0, swallow: 0 };
  function toast(t) { try { if (typeof global.setToast === 'function') global.setToast(t); } catch (e) {} }
  /* 스와이프·당김 뒤에 따라오는 click 한 번은 삼킨다(칸 확대·단추가 엉뚱하게 눌리지 않게) */
  try {
    global.addEventListener('click', function (ev) {
      if (Date.now() < T.swallow) {
        T.swallow = 0;
        try { ev.preventDefault(); } catch (e0) {}
        try { ev.stopPropagation(); } catch (e1) {}
        try { ev.stopImmediatePropagation(); } catch (e2) {}
      }
    }, true);
  } catch (eSw) {}

  /* 세로로 당기기 — 4분할 → 3분할 → 1분할 / 1분할 → 축소 / 2분할 비율(1:1→1:3→전체) */
  function pullAction(dy, tx, ty) {
    var grid = $('rkux-grid'), panes = $('rkla-live-panes');
    function shown(el) { if (!el) return false; try { var r = el.getBoundingClientRect(); return r.width > 8 && r.height > 8 && !el.hidden; } catch (e) { return false; } }
    var N797 = global.rkV797 || null;
    if (shown(grid) && N797) {
      if (grid.classList.contains('rk797-one')) { if (dy > 36) { N797.shrink(); toast('분할로 돌아왔어요'); } return true; }
      if (dy < -36) {
        var c = null;
        try { c = document.elementFromPoint(tx, ty); } catch (e) {}
        c = c && c.closest ? c.closest('.rkux-cell') : null;
        if (!c) c = grid.querySelector('.rkux-cell');
        if (c && N797.expand) { N797.expand(c); toast('1분할 크게 보기'); }
        return true;
      }
      return false;
    }
    if (panes && panes.classList.contains('rkh3-quad')) {
      if (panes.classList.contains('rk797-one')) { if (dy > 36 && N797) { N797.shrinkQuad(); toast('4분할로 돌아왔어요'); } return true; }
      if (dy < -36) {
        if (!panes.classList.contains('rk800u-tri')) { panes.classList.add('rk800u-tri'); toast('3분할 — 한 번 더 당기면 1분할'); }
        else {
          panes.classList.remove('rk800u-tri');
          var qc = null;
          try { qc = document.elementFromPoint(tx, ty); } catch (e2) {}
          qc = qc && qc.closest ? qc.closest('.rkh3-cell') : null;
          if (!qc || qc.id === 'rkh3-c-rk') qc = panes.querySelector('.rkh3-cell:not(#rkh3-c-rk)');
          if (qc && N797) { N797.expandQuad(qc); toast('1분할 크게 보기'); }
        }
        return true;
      }
      if (dy > 36 && panes.classList.contains('rk800u-tri')) { panes.classList.remove('rk800u-tri'); toast('4분할로 돌아왔어요'); return true; }
      return false;
    }
    if (shown(panes) && global.rkSplit13 && panes.getAttribute('data-r13')) {
      var order = ['11', '13', 'full'];
      var cur = global.rkSplit13.stage();
      var ix = order.indexOf(cur); if (ix < 0) ix = 0;
      if (dy < -36) { global.rkSplit13.set(order[Math.min(order.length - 1, ix + 1)]); return true; }
      if (dy > 36) { global.rkSplit13.set(order[Math.max(0, ix - 1)]); return true; }
    }
    return false;
  }

  function bindSwipe() {
    ['rkla', 'rk-gate'].forEach(function (id) {
      var root = $(id);
      if (!root || root.__rkSwipe793) return;
      root.__rkSwipe793 = 1;
      root.addEventListener('touchstart', function (ev) {
        var t = ev.touches && ev.touches[0];
        if (!t) return;
        T.ok = 0; T.axis = '';
        if (ev.touches.length !== 1) return;
        if (isField(ev.target) || inBlockedZone(ev.target) || inHorizontalScroller(ev.target, root)) return;
        T.x = t.clientX; T.y = t.clientY; T.tx = t.clientX; T.ty = t.clientY; T.t = Date.now(); T.ok = 1; T.root = root;
      }, { passive: true });
      root.addEventListener('touchmove', function (ev) {
        if (!T.ok) return;
        var t = ev.touches && ev.touches[0];
        if (!t) return;
        var dx = t.clientX - T.x, dy = t.clientY - T.y;
        if (!T.axis) {
          if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
          if (Math.abs(dx) > Math.abs(dy) * 1.25) T.axis = 'x';
          else if (Math.abs(dy) > Math.abs(dx) * 1.25) T.axis = 'y';
          else return;
        }
        try { ev.preventDefault(); } catch (e0) {}
      }, { passive: false });
      root.addEventListener('touchend', function (ev) {
        if (!T.ok) return;
        T.ok = 0;
        var axis = T.axis; T.axis = '';
        var t = (ev.changedTouches && ev.changedTouches[0]) || null;
        if (!t) return;
        var dx = t.clientX - T.x, dy = t.clientY - T.y, dt = Date.now() - T.t;
        T.last = { dx: Math.round(dx), dy: Math.round(dy), axis: axis, dt: dt };
        /* v800u — 무거운 영상이 많은 화면에서 손가락 이벤트가 몇 초 늦게 처리돼도
           «큰 이동»이면 넘긴다(예전 1.1초 제한 탓에 스와이프가 씹혔다) */
        if (dt > 6000) return;
        if (axis === 'x' || (Math.abs(dx) >= 48 && Math.abs(dx) >= Math.abs(dy) * 1.4)) {
          if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
          T.swallow = Date.now() + 380;
          var ix = 0;
          for (var i = 0; i < ROOMS.length; i++) if (ROOMS[i].k === roomNow()) ix = i;
          var to = dx < 0 ? (ix + 1) % ROOMS.length : (ix + ROOMS.length - 1) % ROOMS.length;
          go(ROOMS[to].k);
          return;
        }
        if (axis === 'y' && Math.abs(dy) >= 40) {
          T.swallow = Date.now() + 380;
          pullAction(dy, T.tx, T.ty);
        }
      }, { passive: true });
      root.addEventListener('touchcancel', function () { T.ok = 0; T.axis = ''; }, { passive: true });
    });
  }

  /* ── ③ 대문 하단 — 플로팅 조종 캡슐 ──────────────────────────────────── */
  var CAP_POS = 'rk-cap-pos-v793';
  function capPaint() {
    var cap = $('rk-cap');
    if (!cap) return;
    var gate = $('rk-gate');
    var on = shown(gate) && !sheetOpen();
    cap.hidden = !on;
    try { document.body.classList.toggle('rk-cap-on', on); } catch (e) {}
  }
  function capBuild() {
    var cap = $('rk-cap');
    if (cap) return cap;
    cap = document.createElement('div');
    cap.id = 'rk-cap';
    cap.setAttribute('role', 'group');
    cap.setAttribute('aria-label', '대문 조종 캡슐 — 4채널 · 홈 · 뒤로가기 (가운데를 끌어 옮길 수 있습니다)');
    cap.innerHTML = '<span class="rkcap-grip" aria-hidden="true"><i></i></span>'
      + '<button type="button" class="rkcap-b pri" data-cap="multi">' + SVG_GRID + '<span>4채널</span></button>'
      + '<button type="button" class="rkcap-b" data-cap="home">' + SVG_HOME + '<span>홈</span></button>'
      + '<button type="button" class="rkcap-b" data-cap="back">' + SVG_BACK + '<span>뒤로</span></button>';
    document.body.appendChild(cap);
    cap.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-cap]') : null;
      if (!b) return;
      ev.preventDefault(); ev.stopPropagation();
      var k = b.getAttribute('data-cap');
      var src = k === 'multi' ? 'gt-b-multi' : (k === 'home' ? 'gt-b-home' : 'gt-b-back');
      var t = $(src);
      if (t) { try { t.click(); } catch (e2) {} }
      else if (k === 'back') { try { history.back(); } catch (e3) {} }
    }, true);
    bindDrag(cap);
    return cap;
  }
  function capPosLoad(cap) {
    var p = null;
    try { p = JSON.parse(localStorage.getItem(CAP_POS) || 'null'); } catch (e) {}
    if (!p || typeof p.x !== 'number' || typeof p.y !== 'number') return;
    applyPos(cap, p.x, p.y);
  }
  function applyPos(cap, x, y) {
    var W = global.innerWidth || 393, H = global.innerHeight || 852;
    var r = cap.getBoundingClientRect();
    var w = r.width || 240, h = r.height || 56;
    x = Math.max(6, Math.min(W - w - 6, x));
    y = Math.max(6, Math.min(H - h - 6, y));
    cap.style.left = Math.round(x) + 'px';
    cap.style.top = Math.round(y) + 'px';
    cap.style.right = 'auto';
    cap.style.bottom = 'auto';
  }
  function bindDrag(cap) {
    var st = null;
    cap.addEventListener('pointerdown', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('.rkcap-b') : null;
      if (b) return;                       /* 단추는 그대로 누른다 */
      if (ev.target && ev.target.closest && !ev.target.closest('.rkcap-grip')) return;
      ev.preventDefault();
      var r = cap.getBoundingClientRect();
      st = { dx: ev.clientX - r.left, dy: ev.clientY - r.top, moved: 0 };
      try { cap.setPointerCapture(ev.pointerId); } catch (e) {}
    });
    cap.addEventListener('pointermove', function (ev) {
      if (!st) return;
      ev.preventDefault();
      st.moved = 1;
      applyPos(cap, ev.clientX - st.dx, ev.clientY - st.dy);
    });
    var end = function () {
      if (!st) return;
      var r = cap.getBoundingClientRect();
      try { localStorage.setItem(CAP_POS, JSON.stringify({ x: Math.round(r.left), y: Math.round(r.top) })); } catch (e) {}
      st = null;
    };
    cap.addEventListener('pointerup', end);
    cap.addEventListener('pointercancel', end);
  }

  /* ── ④ 오늘의 레키 알약 — 비거나 깨지지 않게 ──────────────────────────── */
  function fixDaily() {
    var pill = $('rkd-pill');
    if (!pill) return;
    var im = q('.rkd-pill-thumb img', pill);
    if (im && !im.__rkFall) {
      im.__rkFall = 1;
      im.addEventListener('error', function () {
        try { im.src = 'assets/opt/rekki-main-v848-448.webp?v=848'; } catch (e) {}
      });
    }
    var b = q('.rkd-pill-tx b', pill), em = q('.rkd-pill-tx em', pill);
    if (b && !String(b.textContent || '').trim()) b.textContent = '오늘의 레키';
    if (em && !String(em.textContent || '').trim()) em.textContent = '오늘의 변신';
    var dt = q('.rkd-pill-date', pill);
    if (dt && !String(dt.textContent || '').trim()) {
      try {
        var d = new Date();
        dt.textContent = (d.getMonth() + 1) + '/' + d.getDate() + ' ' + '일월화수목금토'.charAt(d.getDay());
      } catch (e2) {}
    }
  }

  /* ── ⑤ 바깥으로 ──────────────────────────────────────────────────────── */
  global.rkChrome793 = {
    v: V,
    room: roomNow,
    go: go,
    strip: function () { return $('rk-room-strip'); },
    cap: function () { return $('rk-cap'); },
    refresh: function () { try { ensureStrip(); capPaint(); fixDaily(); } catch (e) {} },
    _T: T
  };

  function tick() {
    try { ensureStrip(); } catch (e0) {}
    try { capBuild(); capPaint(); } catch (e1) {}
    try { fixDaily(); } catch (e2) {}
    try { bindSwipe(); } catch (e3) {}
  }
  try {
    capBuild();
    capPosLoad($('rk-cap'));
    tick();
    setInterval(tick, 700);
    global.addEventListener('resize', function () { try { tick(); } catch (e) {} });
    document.addEventListener('DOMContentLoaded', function () { setTimeout(tick, 300); });
    setTimeout(tick, 1500); setTimeout(tick, 4000);
  } catch (eB) {}
})(window);
