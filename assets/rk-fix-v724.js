/* ══════════════════════════════════════════════════════════════════════════
   v724 (사장님 지시 #106399 · #106444 · #106458 · #106490) — 한 파일에 모은 세 가지 손질
     ① 멀티방(#rk-vs) 채널 칸 「좌우로 쓸어서 버리기」
     ② 대문 2×2 상황 카드 — 길게 눌러도 안드로이드 '동영상 다운로드' 메뉴가 뜨지 않게
     ③ 대화방 머리줄 [피드백] 단추 — 저절로 열리지 않고, 누를 때만 피드백 창

   무엇을 하나
     · 4채널(분할) 칸의 머리줄(또는 칸의 빈 바탕)을 손가락·마우스로 좌우로 쓸면
       카드가 손가락을 따라 부드럽게 밀리고, 임계점(76px)을 넘기면 슥 날아가며 닫힌다.
     · [닫기] 단추(X)는 예전 그대로 눌러서 닫는다(우리가 가로채지 않는다).
     · 지도·영상·스크롤 목록·입력칸 위에서 시작한 손짓은 건드리지 않는다
       (지도 끌기·목록 가로 스크롤·글자 입력이 먼저다). 머리줄에서 시작하면 언제나 된다.
     · 톡 누르기(탭)는 예전처럼 칸 확대다 — 쓸고 난 뒤에는 탭으로 새지 않게 막는다.
   이모지 금지 — 그림문자 없이 SVG/도형만.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkSwipe712) return;
  window.__rkSwipe712 = 1;

  var THRESH = 76;        /* 이만큼 넘기면 닫힌다(약 70~80px) */
  var VEL = 0.55;         /* 빠르게 튕기면(px/ms) 조금만 밀어도 닫힌다 */
  var START = 9;          /* 이만큼 움직여야 손짓으로 본다 */
  var ANIM = 220;         /* 날아가는 시간 */

  var G = null;           /* 진행 중인 손짓 */
  var lastSwipedAt = 0;

  function $(id) { return document.getElementById(id); }
  function wall() { return $('vs-wall'); }
  function vsOpen() { var v = $('rk-vs'); return !!(v && !v.hidden && v.classList.contains('on')); }
  function paneOf(el) { return (el && el.closest) ? el.closest('#vs-wall > .vs-tv') : null; }
  function titleOf(pane) {
    var t = pane.querySelector('.vs-tv-ttl');
    var s = t ? String(t.textContent || '').trim() : '';
    return s || '채널';
  }
  function isExtra(pane) { return !!(pane && pane.classList && pane.classList.contains('rk-extra')); }

  /* 쓸어서 닫을 수 있는 칸인가 — 레키(1)·나(대화) 칸은 확대 제스처가 있어 제외 */
  function swipeable(pane) {
    if (!pane || pane.hidden) return false;
    if (pane.classList.contains('rk-pip')) return false;         /* 전체화면 속 작은 창 */
    var app = pane.getAttribute('data-app') || '';
    if (!app) return false;
    if (app === 'main' || app === 'talk') return false;
    return true;
  }

  /* 손짓을 가로채면 안 되는 곳(지도·영상·스크롤·입력·단추) */
  var BLOCK = 'button,a,input,select,textarea,label,iframe,video,audio,canvas,object,embed,[contenteditable],'
    + '.leaflet-container,.leaflet-control,.leaflet-pane,.vt-scroll,.vt-tabs,.cctv-list,.yt-grid,.vt-inp,'
    + '.rk-vs-bd,.rk-vs-vid,.rk-pick,.rk-shot-imgwrap,.rk-shot-bd,.vt-cam,.vt-map,.rk-map,.rk-laser,'
    + '.vs-tv-hd button,.rk-dup-btns,.rkd-sheet,.rkd-body,.rk-sheet-in';
  function blocked(el) { return !!(el && el.closest && el.closest(BLOCK)); }
  function inHeader(el) {
    var hd = el && el.closest ? el.closest('.vs-tv-hd') : null;
    return !!hd;
  }

  /* ── 손짓 시작 ─────────────────────────────────────────────────────────── */
  function down(ev) {
    G = null;
    if (!vsOpen()) return;
    if (ev.button != null && ev.button !== 0) return;
    var pane = paneOf(ev.target);
    if (!swipeable(pane)) return;
    var hd = inHeader(ev.target);
    /* 머리줄이면 OK(단추 위는 단추가 먼저). 칸 바탕이면 '막는 곳'이 아닐 때만 */
    if (!hd && blocked(ev.target)) return;
    var r = pane.getBoundingClientRect();
    G = {
      pane: pane, app: pane.getAttribute('data-app') || '',
      id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, dx: 0, dy: 0,
      t0: (ev.timeStamp || Date.now()), last: ev.clientX, lastT: (ev.timeStamp || Date.now()),
      vx: 0, active: 0, dead: 0, w: Math.round(r.width)
    };
  }

  function move(ev) {
    if (!G || ev.pointerId !== G.id) return;
    var dx = ev.clientX - G.x0, dy = ev.clientY - G.y0;
    G.dx = dx; G.dy = dy;
    var now = ev.timeStamp || Date.now();
    var dt = now - G.lastT;
    if (dt > 8) { G.vx = (ev.clientX - G.last) / dt; G.last = ev.clientX; G.lastT = now; }
    if (G.dead) return;
    if (!G.active) {
      var ax = Math.abs(dx), ay = Math.abs(dy);
      if (ax < START && ay < START) return;
      /* 세로로 먼저 움직였으면 손을 뗀다 — 스크롤·지도가 먼저다 */
      if (ay > START && ay >= ax * 1.15) { G.dead = 1; return; }
      if (ax < START || ax < ay * 1.15) return;
      G.active = 1;
      try { G.pane.setPointerCapture && G.pane.setPointerCapture(ev.pointerId); } catch (e0) {}
      G.pane.classList.add('rk-swiping');
      G.pane.setAttribute('data-rk-sw', '1');
    }
    if (G.active) {
      try { ev.preventDefault(); } catch (e1) {}
      paint();
    }
  }

  function paint() {
    if (!G || !G.active) return;
    var w = G.w || 1;
    var p = Math.min(1, Math.abs(G.dx) / THRESH);
    var t = 'translate3d(' + Math.round(G.dx) + 'px,0,0)';
    if (Math.abs(G.dx) > 4) t += ' rotate(' + (G.dx / w * 5).toFixed(2) + 'deg)';
    G.pane.style.transform = t;
    G.pane.style.opacity = String(1 - p * 0.28);
    G.pane.style.setProperty('--rk-sw', p.toFixed(3));
    G.pane.setAttribute('data-rk-dir', G.dx < 0 ? 'l' : 'r');
  }

  function clear(pane) {
    if (!pane) return;
    pane.classList.remove('rk-swiping');
    pane.removeAttribute('data-rk-sw');
    pane.removeAttribute('data-rk-dir');
    pane.style.transform = '';
    pane.style.opacity = '';
    pane.style.transition = '';
    pane.style.zIndex = '';
    pane.style.setProperty('--rk-sw', '0');
  }

  /* ── 손을 뗐을 때 ───────────────────────────────────────────────────────── */
  function up(ev) {
    if (!G || (ev && ev.pointerId != null && ev.pointerId !== G.id)) return;
    var g = G; G = null;
    if (!g.active) return;
    var dx = g.dx, fast = Math.abs(g.vx) > VEL && Math.abs(dx) > 26;
    var pass = Math.abs(dx) >= THRESH || fast;
    /* 쓸고 난 뒤의 pointerup 이 칸 확대(탭)로 새지 않게 막는다 */
    lastSwipedAt = Date.now();
    try { if (ev && ev.stopPropagation) ev.stopPropagation(); } catch (e0) {}
    try { if (ev && ev.preventDefault) ev.preventDefault(); } catch (e1) {}
    if (pass) return fly(g);
    spring(g);
  }

  function spring(g) {
    var p = g.pane;
    p.style.transition = 'transform .19s cubic-bezier(.2,.9,.3,1), opacity .19s ease';
    p.style.transform = 'translate3d(0,0,0)';
    p.style.opacity = '';
    p.style.setProperty('--rk-sw', '0');
    setTimeout(function () { clear(p); }, 210);
  }

  function fly(g) {
    var p = g.pane, app = g.app, dir = g.dx < 0 ? -1 : 1;
    var name = titleOf(p);
    p.style.transition = 'transform ' + ANIM + 'ms cubic-bezier(.34,.06,.6,1), opacity ' + ANIM + 'ms ease';
    p.style.transform = 'translate3d(' + (dir * (g.w + 90)) + 'px,' + Math.round(g.dy * 0.12) + 'px,0) rotate('
      + (dir * 7) + 'deg)';
    p.style.opacity = '0.05';
    p.style.setProperty('--rk-sw', '1');
    p.style.zIndex = '26';
    setTimeout(function () { closePane(p, app, name); clear(p); }, ANIM + 10);
  }

  /* ── 실제로 닫기 — 앱의 원래 닫기 길을 그대로 쓴다 ─────────────────────── */
  function closePane(pane, app, name) {
    try {
      if (app === 'slot4') {
        pane.hidden = true;
        if (window.rkSplit && rkSplit.apply) rkSplit.apply();
      } else if (app === 'shot' || app === 'vision') {
        var b = pane.querySelector('[data-rka="close"]');
        if (b) b.click();
        else pane.hidden = true;
      } else if (typeof window.rkTvClose === 'function') {
        window.rkTvClose(app);
      } else {
        pane.hidden = true;
      }
    } catch (e) {
      try { pane.hidden = true; } catch (e2) {}
    }
    try { if (window.rkSplit && rkSplit.apply) setTimeout(function () { rkSplit.apply(); }, 30); } catch (e3) {}
    try {
      if (window.setToast) window.setToast('‘' + name + '’ 칸을 쓸어서 닫았어요 — 다시 열려면 아래 [4채널]이나 말로 켜 달라고 하세요.');
    } catch (e4) {}
  }

  /* ── 쓸고 난 직후의 '톡'이 칸 확대가 되지 않게 한 번 막는다 ─────────────── */
  function guardTap(ev) {
    if (Date.now() - lastSwipedAt > 380) return;
    var pane = paneOf(ev.target);
    if (!pane) return;
    try { ev.stopPropagation(); } catch (e) {}
    try { ev.stopImmediatePropagation && ev.stopImmediatePropagation(); } catch (e2) {}
  }

  function bind() {
    if (window.__rkSwipe712bind) return;
    window.__rkSwipe712bind = 1;
    /* 시작·진행은 캡처로 먼저 받아, 앱의 탭/드래그 처리보다 앞선다 */
    document.addEventListener('pointerdown', down, true);
    document.addEventListener('pointermove', move, { capture: true, passive: false });
    document.addEventListener('pointerup', up, true);
    document.addEventListener('pointercancel', up, true);
    /* 쓸고 난 직후 탭 차단 — document 캡처가 #vs-wall 캡처보다 먼저 온다 */
    document.addEventListener('pointerup', guardTap, true);
    document.addEventListener('click', guardTap, true);
    /* 카드 위 길게 누르기·오른쪽 단추 메뉴(브라우저 동영상 메뉴) 막기 */
    document.addEventListener('contextmenu', function (ev) {
      var p = paneOf(ev.target);
      if (p) { try { ev.preventDefault(); } catch (e) {} return; }
      if (ev.target && ev.target.closest && ev.target.closest('#gt-pages .gt-ch')) {
        try { ev.preventDefault(); } catch (e) {}
      }
    }, true);
    /* 대화방이 열릴 때마다 [피드백] 단추를 머리줄에 붙인다 */
    setInterval(fbChip, 900);
    /* 창이 닫히면 남은 흔적 정리 */
    try {
      new MutationObserver(function () {
        if (vsOpen()) return;
        var sw = document.querySelectorAll('#vs-wall > .vs-tv.rk-swiping');
        for (var i = 0; i < sw.length; i++) clear(sw[i]);
      }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    } catch (e) {}
  }

  /* ── ③ 대화방 머리줄 [피드백] 단추 ────────────────────────────────────────
     v724 (사장님 지시 #106444·#106458) — 피드백 창은 저절로 열지 않는다.
     사장님이 이 단추를 눌렀을 때만 연다. */
  function fbChip() {
    var head = document.querySelector('#rk-vs .vs-head');
    if (!head || head.querySelector('#rk-fb-open724')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'rk-fb-open724';
    b.className = 'vs-hbtn rk-fb-open724';
    b.setAttribute('aria-label', '피드백 — 불편한 점·개선할 점 남기기');
    b.setAttribute('title', '피드백 남기기');
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" '
      + 'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
      + '<path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.4 8.6 8.6 0 0 1-3.6-.8L3 21l1.9-5.6A8.4 8.4 0 0 1 12.5 3a8.4 8.4 0 0 1 8.5 8.5Z"/>'
      + '<path d="M8.6 11.6h6.8M8.6 14.6h4.2"/></svg>';
    b.addEventListener('click', function (ev) {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      var ok = false;
      try { ok = !!(window.openFeedback && window.openFeedback(false)); } catch (e) { ok = false; }
      if (!ok) {
        try { if (window.rkGateOpen) window.rkGateOpen('bill'); } catch (e2) {}
        try { if (window.rkGateShow) window.rkGateShow(); } catch (e3) {}
      }
    });
    try { head.appendChild(b); } catch (e) {}
  }

  /* 바깥에서도 쓸 수 있게 */
  window.rkSwipe712 = {
    close: function (app) {
      var pane = document.querySelector('#vs-wall > .vs-tv[data-app="' + app + '"]');
      if (!pane) return false;
      closePane(pane, app, titleOf(pane));
      return true;
    },
    threshold: THRESH
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();
