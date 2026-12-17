/* ══════════════════════════════════════════════════════════════════════════
   v773 (사장님 지시 2026-12-17 13:34 캡처 · 13:4x 추가 지시)
     ① 01 고속도로 CCTV 1창·2창 — [● LIVE] 배지와 지점 이름이 1px도 겹치지 않게
        오른쪽 [‹ 좌우 스와이프 ›]·[✕] 왼쪽 끝을 실제로 재어(--rkc-hd-r) 이름 칸을 그 앞에서 끊는다.
     ② [상황실 4+1] — 위 큰 메인 모니터 1 + 아래 4창 2×2.
        · 아래 칸 톡 → 그 CCTV가 메인으로 올라온다(기존 메인은 아래 칸으로 내려온다)
        · 아래 칸을 손으로 끌어 위 메인 창에 놓아도 같은 일이 일어난다
        · 올라오면 메인 창이 한 단계 큼직하게 펴지고 하늘색 테두리가 잠깐 번진다
   기존 rkCctv* 기능은 건드리지 않고, 화면을 만들고 얹기만 한다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkRoom773) return;
  window.__rkRoom773 = 1;

  var ROOM_KEY = 'rk-cctv-room';
  var R = {
    on: 0, built: 0, cells: [], timer: 0, bootTimer: 0,
    sig: '', glowT: 0, drag: null, obs: 0, lastFit: 0
  };

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function cctv() { try { return window.rkCctv || null; } catch (e) { return null; } }
  function itemsAll() { var C = cctv(); return (C && C.items) || []; }
  function mainItem() { var C = cctv(); return (C && C.sel) || null; }
  function toast(m) { try { if (typeof setToast === 'function') setToast(m); } catch (e) {} }
  function shortName(n) {
    return String(n || '').replace(/^\[[^\]]*\]\s*/, '').replace(/_/g, ' ').trim() || 'CCTV';
  }
  function roadName(n) {
    var m = String(n || '').match(/^\s*\[([^\]]*)\]/);
    return m ? m[1].trim() : '';
  }
  function distTxt(km) {
    km = Number(km);
    if (!isFinite(km) || km < 0) return '';
    return km < 1 ? Math.round(km * 1000) + 'm' : km.toFixed(1) + 'km';
  }

  /* ── ① 머리줄 — 오른쪽 [‹ 좌우 스와이프 ›]·[✕] 왼쪽 끝을 재어 이름 칸을 끊는다 ── */
  function hdFit(st) {
    if (!st) return;
    var r = st.getBoundingClientRect();
    if (r.width < 40) return;
    var minL = r.right - 8;
    var pl = $('cctv-player');
    var sels = ['.cctv-swhint', '.cctv-slotx'];
    var nodes = [];
    for (var i = 0; i < sels.length; i++) {
      var el = st.querySelector(sels[i]);
      if (el) nodes.push(el);
    }
    /* 전체화면 — 오른쪽 위 [실시간 보기 / 지난 녹화] 탭도 피한다 */
    if (pl && pl.classList.contains('rk-fs')) {
      var tabs = $('cctv-tabs');
      if (tabs) nodes.push(tabs);
    }
    for (var j = 0; j < nodes.length; j++) {
      var el2 = nodes[j], cs = null;
      try { cs = getComputedStyle(el2); } catch (e0) {}
      if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) continue;
      var b = el2.getBoundingClientRect();
      if (b.width > 0 && b.height > 0 && b.left < minL) minL = b.left;
    }
    var inset = Math.max(64, Math.round(r.right - minL + 6));
    try {
      if (st.style.getPropertyValue('--rkc-hd-r') !== inset + 'px') st.style.setProperty('--rkc-hd-r', inset + 'px');
    } catch (e1) {}
  }
  function hdFitAll(force) {
    var now = Date.now();
    if (!force && now - R.lastFit < 220) return;
    R.lastFit = now;
    hdFit($('cctv-stage'));
    hdFit($('cctv-stage2'));
  }

  /* ── ② 화면 만들기 — [상황실 4+1] 단추 · 아래 4창 그리드 ─────────────────── */
  function ensureUI() {
    var tg = $('cctv-duotoggle');
    if (tg && !$('cctv-room-on')) {
      var b = document.createElement('button');
      b.type = 'button';
      b.id = 'cctv-room-on';
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', '상황실 4+1 — 위에 큰 메인 모니터 1개, 아래에 가까운 CCTV 4개를 2×2로 함께 봅니다');
      b.innerHTML = '<span class="rkc-rb-dot" aria-hidden="true"></span>상황실 4+1';
      b.onclick = function (ev) {
        if (ev) { ev.preventDefault(); ev.stopPropagation(); }
        return rkRoomSet(!R.on);
      };
      tg.appendChild(b);
    }
    var duo = $('cctv-duo');
    if (duo && duo.parentNode && !$('cctv-room')) {
      var g = document.createElement('div');
      g.id = 'cctv-room';
      g.hidden = true;
      g.setAttribute('role', 'group');
      g.setAttribute('aria-label', '상황실 4+1 아래 4창 — 칸을 톡 누르거나 위 메인 창으로 끌어 올리면 그 CCTV가 메인으로 올라옵니다');
      var html = '', i;
      for (i = 0; i < 4; i++) {
        html += '<div class="rkc-rt" data-k="' + i + '" role="button" tabindex="0" aria-label="아래 ' + (i + 1) + '번 CCTV — 톡 누르거나 위 메인 창으로 끌어 올리면 크게 재생">'
          + '<video class="rkc-rt-v" playsinline muted preload="none" aria-hidden="true"></video>'
          + '<span class="rkc-rt-hd"><i class="rkc-rt-live"><i aria-hidden="true"></i>LIVE</i><em class="rkc-rt-road"></em><b class="rkc-rt-nm">—</b></span>'
          + '<span class="rkc-rt-st" data-st hidden></span>'
          + '<span class="rkc-rt-num" aria-hidden="true">' + (i + 1) + '</span>'
          + '</div>';
      }
      g.innerHTML = html;
      duo.parentNode.insertBefore(g, duo.nextSibling);
      var tip = document.createElement('p');
      tip.id = 'cctv-room-tip';
      tip.hidden = true;
      tip.textContent = '아래 4창을 톡 누르거나 위 메인 창으로 끌어 올리면 그 CCTV가 메인으로 올라오고, 메인 창이 커집니다.';
      g.parentNode.insertBefore(tip, g.nextSibling);
      bindTiles(g);
      R.cells = [];
    }
    /* 2창 · 1창 단추를 누르면 상황실은 접는다(단추 자체 동작은 그대로) */
    var d1 = $('cctv-duo-on'), d0 = $('cctv-duo-off');
    if (d1 && !d1.__rkRoomTick) { d1.__rkRoomTick = 1; d1.addEventListener('click', function () { if (R.on) setRoom(false, true); }); }
    if (d0 && !d0.__rkRoomTick) { d0.__rkRoomTick = 1; d0.addEventListener('click', function () { if (R.on) setRoom(false, true); }); }
    var pl = $('cctv-player');
    if (pl && !R.obs) {
      try {
        R.obs = new MutationObserver(function () { hdFitAll(true); });
        R.obs.observe(pl, { attributes: true, attributeFilter: ['class'] });
      } catch (eO) { R.obs = 0; }
    }
    R.built = ($('cctv-room') && $('cctv-room-on')) ? 1 : 0;
    hdFitAll(true);
    return R.built;
  }

  /* ── ③ 아래 4창 — 칸마다 CCTV 하나 ──────────────────────────────────────── */
  function candidates() {
    var all = itemsAll(), main = mainItem(), out = [], i;
    for (i = 0; i < all.length; i++) {
      var it = all[i];
      if (!it || !it.stream) continue;
      if (main && it.name === main.name) continue;
      out.push(it);
      if (out.length >= 4) break;
    }
    return out;
  }
  function cellsInit() {
    if (R.cells.length) return;
    var g = $('cctv-room');
    if (!g) return;
    var els = g.querySelectorAll('.rkc-rt');
    for (var i = 0; i < els.length; i++) {
      R.cells.push({
        el: els[i], v: els[i].querySelector('.rkc-rt-v'),
        nm: els[i].querySelector('.rkc-rt-nm'), rd: els[i].querySelector('.rkc-rt-road'),
        st: els[i].querySelector('[data-st]'), item: null, h: null,
        lastT: 0, lastMove: 0, tries: 0, hook: 0
      });
    }
  }
  function cellPaint(c, i) {
    if (!c) return;
    var it = c.item;
    if (c.nm) c.nm.textContent = it ? shortName(it.name) : '—';
    if (c.rd) {
      var rd = it ? roadName(it.name) : '';
      c.rd.textContent = rd;
      c.rd.hidden = !rd;
    }
    try {
      c.el.setAttribute('aria-label', it
        ? shortName(it.name) + ' ' + distTxt(it.distKm) + ' — 톡 누르거나 위 메인 창으로 끌어 올리면 크게 재생'
        : '아래 ' + (i + 1) + '번 CCTV — 아직 고를 CCTV가 없습니다');
      c.el.setAttribute('aria-disabled', it ? 'false' : 'true');
    } catch (e0) {}
  }
  function paintRoom(force) {
    if (!R.on) return;
    ensureUI();
    cellsInit();
    var want = candidates(), main = mainItem();
    var sig = (main ? main.name : '') + '|' + want.map(function (x) { return x.name; }).join(',');
    if (!force && sig === R.sig) return;
    R.sig = sig;
    for (var i = 0; i < R.cells.length; i++) {
      var c = R.cells[i], it = want[i] || null;
      var same = (c.item && it && c.item.name === it.name);
      if (!same) {
        c.item = it;
        c.tries = 0;
        c.lastT = 0;
        c.lastMove = 0;
      }
      cellPaint(c, i);
      if (same) continue;
      cellBind(c);
    }
  }
  function playSafe(v) {
    try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
  }
  function withHls(cb) {
    if (window.Hls) { cb(); return; }
    try { if (typeof window.rkCctvHls === 'function') { window.rkCctvHls(cb); return; } } catch (e0) {}
    var s = document.createElement('script');
    s.src = 'assets/hls.min.js?v=557';
    s.async = true;
    s.onload = cb;
    s.onerror = cb;
    document.head.appendChild(s);
  }
  function cellBind(c) {
    var v = c.v, it = c.item;
    try { if (c.h) { c.h.destroy(); c.h = null; } } catch (e0) {}
    if (!v) return;
    try { v.pause(); } catch (e1) {}
    try { v.removeAttribute('src'); v.load(); } catch (e2) {}
    if (!it) {
      if (c.st) { c.st.textContent = '주변 CCTV를 찾는 중…'; c.st.hidden = false; }
      return;
    }
    if (c.st) { c.st.textContent = '연결 중…'; c.st.hidden = false; }
    if (!c.hook) {
      c.hook = 1;
      v.addEventListener('playing', function () {
        if (c.st) c.st.hidden = true;
        c.lastMove = Date.now();
        c.tries = 0;
      });
      v.addEventListener('canplay', function () { if (c.st) c.st.hidden = true; });
    }
    var src = it.stream;
    if (it.kind !== 'hls') {
      try {
        v.loop = true;
        v.src = src + (src.indexOf('?') >= 0 ? '&' : '?') + 't=' + Date.now();
        playSafe(v);
        c.lastMove = Date.now();
      } catch (e3) {}
      return;
    }
    if (v.canPlayType && v.canPlayType('application/vnd.apple.mpegurl')) {
      try { v.src = src; playSafe(v); c.lastMove = Date.now(); } catch (e4) {}
      return;
    }
    withHls(function () {
      if (!R.on || c.item !== it) return;
      if (!window.Hls || !Hls.isSupported()) {
        try { v.src = src; playSafe(v); c.lastMove = Date.now(); } catch (e5) {}
        return;
      }
      try {
        var h = new Hls({
          enableWorker: true, lowLatencyMode: false,
          maxBufferLength: 24, backBufferLength: 20,
          liveSyncDurationCount: 5, liveMaxLatencyDurationCount: 16,
          manifestLoadingTimeOut: 12000, fragLoadingTimeOut: 18000,
          manifestLoadingMaxRetry: 1, fragLoadingMaxRetry: 2
        });
        c.h = h;
        h.on(Hls.Events.ERROR, function (ev, d) {
          if (!(d && d.fatal)) return;
          if (c.st) { c.st.textContent = '다시 연결 중…'; c.st.hidden = false; }
          if (c.tries < 4 && R.on) {
            c.tries++;
            setTimeout(function () { if (R.on && c.item === it) cellBind(c); }, 1400 + c.tries * 900);
          } else if (c.st) {
            c.st.textContent = '연결 실패 — 톡 누르면 크게';
          }
        });
        h.on(Hls.Events.MANIFEST_PARSED, function () { try { playSafe(v); } catch (e6) {} });
        h.attachMedia(v);
        h.loadSource(src);
        h.startLoad();
        playSafe(v);
        c.lastMove = Date.now();
      } catch (e7) {
        try { v.src = src; playSafe(v); } catch (e8) {}
      }
    });
  }

  /* ── ④ 메인으로 올리기 (톡 · 끌어다 놓기 둘 다) ─────────────────────────── */
  function promote(k, how) {
    if (!R.on) return false;
    cellsInit();
    var c = R.cells[k];
    if (!c || !c.item) { toast('아직 이 칸에 올릴 CCTV가 없습니다 — 잠시 뒤 다시 눌러 주세요.'); return false; }
    var it = c.item, all = itemsAll(), at = -1, i;
    for (i = 0; i < all.length; i++) { if (all[i] && all[i].name === it.name) { at = i; break; } }
    if (at < 0) { toast('이 CCTV의 새 영상 주소를 받는 중입니다 — 잠시 뒤 다시 눌러 주세요.'); return false; }
    try { if (typeof window.rkCctvPlay === 'function') window.rkCctvPlay(at); } catch (e0) {}
    var p = $('cctv-player');
    if (p) {
      p.classList.add('rkc-big');
      p.classList.add('rkc-glow');
      try { clearTimeout(R.glowT); } catch (e1) {}
      R.glowT = setTimeout(function () { try { p.classList.remove('rkc-glow'); } catch (e2) {} }, 2200);
    }
    toast((how === 'drag' ? '끌어 올렸습니다 — ' : '') + shortName(it.name) + '를 위 메인 창으로 올렸습니다.');
    /* 올라온 CCTV는 아래에서 빠지고, 내려온 메인 CCTV가 그 자리에 들어온다 */
    setTimeout(function () { if (R.on) { R.sig = ''; paintRoom(true); } }, 520);
    return false;
  }

  /* ── ⑤ 칸 조작 — 손가락·마우스로 끌어 올리기 + 톡 ────────────────────────── */
  function hitMain(x, y) {
    var st = $('cctv-stage');
    if (!st) return false;
    var r = st.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  }
  function bindTiles(g) {
    if (g.__rkRoomBound) return;
    g.__rkRoomBound = 1;
    var clear = function (el) {
      if (!el) return;
      el.classList.remove('rkc-drag');
      el.style.transform = '';
      var st = $('cctv-stage');
      if (st) { st.classList.remove('rkc-drop-on'); st.classList.remove('rkc-drop-hot'); }
    };
    g.addEventListener('pointerdown', function (ev) {
      var el = ev.target && ev.target.closest ? ev.target.closest('.rkc-rt') : null;
      if (!el) return;
      var k = parseInt(el.getAttribute('data-k'), 10) || 0;
      R.drag = { k: k, el: el, x0: ev.clientX, y0: ev.clientY, id: ev.pointerId, active: 0, over: 0 };
      try { el.setPointerCapture(ev.pointerId); } catch (e0) {}
    });
    g.addEventListener('pointermove', function (ev) {
      var d = R.drag;
      if (!d || d.id !== ev.pointerId) return;
      var dx = ev.clientX - d.x0, dy = ev.clientY - d.y0;
      if (!d.active && Math.abs(dx) + Math.abs(dy) > 10) {
        d.active = 1;
        d.el.classList.add('rkc-drag');
        var s0 = $('cctv-stage');
        if (s0) s0.classList.add('rkc-drop-on');
      }
      if (!d.active) return;
      try { ev.preventDefault(); } catch (e1) {}
      d.el.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(.84)';
      d.over = hitMain(ev.clientX, ev.clientY) ? 1 : 0;
      var s = $('cctv-stage');
      if (s) s.classList.toggle('rkc-drop-hot', !!d.over);
    }, { passive: false });
    g.addEventListener('pointerup', function (ev) {
      var d = R.drag;
      if (!d || d.id !== ev.pointerId) return;
      R.drag = null;
      clear(d.el);
      if (d.active) { if (d.over) promote(d.k, 'drag'); }
      else promote(d.k, 'tap');
    });
    g.addEventListener('pointercancel', function (ev) {
      var d = R.drag;
      if (!d || d.id !== ev.pointerId) return;
      R.drag = null;
      clear(d.el);
    });
    g.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      var el = ev.target && ev.target.closest ? ev.target.closest('.rkc-rt') : null;
      if (!el) return;
      ev.preventDefault();
      promote(parseInt(el.getAttribute('data-k'), 10) || 0, 'tap');
    });
  }

  /* ── ⑥ 모드 켜기 / 끄기 ─────────────────────────────────────────────────── */
  /* 2번 창을 화면에서만 접는다 — 저장된 '2창 동시 보기' 설정은 그대로 두고 돌아가면 되살아난다 */
  function collapseDuo() {
    var C = cctv();
    try { if (typeof rkCctvStop2 === 'function') rkCctvStop2(); } catch (e0) {}
    if (C) C.duo = false;
    var s2 = $('cctv-slot2');
    if (s2) s2.hidden = true;
    var p = $('cctv-player');
    if (p) p.classList.remove('duo');
    try { if (typeof rkCctvDuoPaint === 'function') rkCctvDuoPaint(); } catch (e1) {}
  }
  function stopAll() {    for (var i = 0; i < R.cells.length; i++) {
      var c = R.cells[i];
      try { if (c.h) { c.h.destroy(); c.h = null; } } catch (e0) {}
      try { c.v.pause(); c.v.removeAttribute('src'); c.v.load(); } catch (e1) {}
      c.item = null;
    }
    R.sig = '';
  }
  function startTimer() {
    if (R.timer) return;
    R.timer = setInterval(tick, 1200);
  }
  function stopTimer() {
    if (!R.timer) return;
    try { clearInterval(R.timer); } catch (e0) {}
    R.timer = 0;
  }
  function tick() {
    if (!R.on) { stopTimer(); return; }
    var sh = $('cctv-sheet');
    if (!sh || sh.hidden) { setRoom(false, true); return; }
    var C = cctv();
    /* 다시 찾기 등으로 2번 창이 되살아나면 상황실 화면을 지키기 위해 화면만 다시 접는다 */
    if (C && C.duo) collapseDuo();
    if (!R.built) ensureUI();
    hdFitAll();
    paintRoom(false);
    /* 「지난 녹화 영상 검색하기」 탭 동안은 아래 4창을 잠시 멈춘다(숨은 채로 대역폭을 쓰지 않게) */
    var pl = $('cctv-player');
    var arch = !!(pl && pl.classList.contains('tab-arch'));
    if (arch !== R.arch) {
      R.arch = arch;
      for (var a = 0; a < R.cells.length; a++) {
        var ca = R.cells[a];
        if (!ca.item || !ca.v) continue;
        if (arch) { try { ca.v.pause(); } catch (eA) {} }
        else { try { playSafe(ca.v); } catch (eA2) {} }
      }
      return;
    }
    if (arch) return;
    var now = Date.now();
    for (var i = 0; i < R.cells.length; i++) {
      var c = R.cells[i];
      if (!c.item || !c.v) continue;
      if (c.v.readyState >= 3 && c.st && !c.st.hidden) c.st.hidden = true;
      if (c.v.currentTime > c.lastT + 0.05) { c.lastT = c.v.currentTime; c.lastMove = now; c.tries = 0; continue; }
      if (!c.lastMove) { c.lastMove = now; continue; }
      if (now - c.lastMove > 26000) { c.lastMove = now; cellBind(c); }
    }
  }
  function setRoom(on, silent) {
    on = (on !== false);
    ensureUI();
    R.on = on ? 1 : 0;
    try { localStorage.setItem(ROOM_KEY, R.on ? '1' : '0'); } catch (eL) {}
    var p = $('cctv-player');
    if (p) {
      p.classList.toggle('room', !!R.on);
      if (!R.on) { p.classList.remove('rkc-big'); p.classList.remove('rkc-glow'); }
    }
    var g = $('cctv-room');
    if (g) g.hidden = !R.on;
    var tip = $('cctv-room-tip');
    if (tip) tip.hidden = !R.on;
    var b = $('cctv-room-on');
    if (b) { b.classList.toggle('on', !!R.on); b.setAttribute('aria-pressed', R.on ? 'true' : 'false'); }
    if (!R.on) {
      stopAll();
      stopTimer();
      hdFitAll(true);
      if (!silent) toast('1창만 보기·2창 동시 보기로 돌아갔습니다.');
      return false;
    }
    /* 위 메인 모니터는 1창으로 — 2번 창은 화면에서만 접는다(saved 2창 설정은 건드리지 않는다) */
    collapseDuo();
    /* 메인 창이 비어 있으면 가까운 CCTV를 바로 올린다 — 검은 화면으로 두지 않는다 */
    try {
      if (typeof rkCctvFocusSet === 'function') rkCctvFocusSet(0, true);
      var mm = mainItem();
      if ((!mm || !mm.stream) && itemsAll().length && typeof window.rkCctvPlay === 'function') window.rkCctvPlay(0);
    } catch (eM0) {}
    cellsInit();
    R.sig = '';
    paintRoom(true);
    startTimer();
    setTimeout(function () { hdFitAll(true); }, 280);
    if (!silent) toast('상황실 4+1 — 위 메인 1창 + 아래 4창. 아래 칸을 톡 누르거나 위로 끌어 올리면 그 CCTV가 메인으로 올라옵니다.');
    return false;
  }
  function rkRoomSet(on) {
    ensureUI();
    if (on === undefined) on = !R.on;
    return setRoom(on);
  }

  /* ── ⑦ 준비 — 화면 조각이 늦게 붙어도 계속 확인해 만들고 폭을 잰다 ────────── */
  function boot() {
    ensureUI();
    if (!R.bootTimer) {
      R.bootTimer = setInterval(function () {
        if (!R.built) { ensureUI(); return; }
        var sh = $('cctv-sheet');
        if (sh && !sh.hidden) hdFitAll();
        if (R.built) { try { clearInterval(R.bootTimer); } catch (e0) {} R.bootTimer = 0; }
      }, 900);
    }
    try {
      window.addEventListener('resize', function () { hdFitAll(true); });
      window.addEventListener('orientationchange', function () { setTimeout(function () { hdFitAll(true); }, 320); });
    } catch (eR) {}
  }

  try {
    window.rkRoomSet = rkRoomSet;
    window.rkRoomState = function () {
      var s1 = $('cctv-stage'), s2 = $('cctv-stage2');
      return {
        on: R.on,
        sig: R.sig,
        big: !!($('cctv-player') && $('cctv-player').classList.contains('rkc-big')),
        roomClass: !!($('cctv-player') && $('cctv-player').classList.contains('room')),
        cells: R.cells.map(function (c) { return c.item ? c.item.name : null; }),
        states: R.cells.map(function (c) { return { t: c.st ? c.st.textContent : '', hidden: c.st ? !!c.st.hidden : null, w: c.v ? c.v.videoWidth : 0, ct: c.v ? +c.v.currentTime.toFixed(1) : 0 }; }),
        inset1: s1 ? s1.style.getPropertyValue('--rkc-hd-r') : '',
        inset2: s2 ? s2.style.getPropertyValue('--rkc-hd-r') : ''
      };
    };
  } catch (eX) {}

  if (document.readyState === 'loading') {
    try { document.addEventListener('DOMContentLoaded', boot); } catch (eB) {}
  } else { boot(); }
})();
