/* ══════════════════════════════════════════════════════════════════════════════
   v817d — 49차 미리보기 보조 (로컬 전용 · 배포 보류 · 커밋·푸시 금지 · worker.js 무수정)
     ① 멀티 모니터 진입 기본 = 2/3 중앙 «바로출동 지도 + [전국 관제]»
        · v817c(rk-v817c.js) 는 진입 시 1/3(CCTV 4칸) 또는 6분할(3/3)을 먼저 적용한다.
          이 파일은 __talk.mmRender 를 감싸(호출 가로채기) 그 «진입 첫 적용» 직후
          마이크로태스크로 __rk817c.multiApply(1) 를 불러 2/3 중앙으로 넘긴다(화면 깜빡임 전).
        · 진입 1회만(세션당 1번) 적용 → 이후 좌우 스와이프는 그대로:
          좌측 스와이프 1/3 CCTV 4칸 ↔ 중앙 2/3 바로출동 지도 ↔ 우측 스와이프 3/3 6분할 CCTV
        · rk-v817c.js 무수정 · 스와이프/＋분할/6분할 CCTV/닫기/LIFO 동작 무수정
     ② [전국 관제] 유리 알약 확대 — rk-v817d.css
     ③ 3/3 표준요금 계산서 원본 표 잘림 0 — rk-v817d.css
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk817d) return;
  var V = '817d';

  function now() { return Date.now(); }
  function T() { try { return window.__talk || null; } catch (e) { return null; } }
  function view() { try { return (T() && T().state && T().state.view) || ''; } catch (e) { return ''; } }
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }

  /* v817c MPAGES 와 같은 3장 레이아웃 (1/3 CCTV 4칸 · 2/3 바로출동 지도 · 3/3 6분할 CCTV) */
  var PAGE_CCTV4 = ['hwcctv', 'hwcctv', 'rdcctv', 'rdcctv'];
  var PAGE_CCTV6 = ['hwcctv', 'hwcctv', 'rdcctv', 'rdcctv', 'hwcctv', 'rdcctv'];
  var CENTER = 1;   /* 2/3 중앙 = 인덱스 1 */

  var S = { lastView: '', session: 0, redirected: -1, pending: false, at: 0 };
  var LOG = { renders: [], redirects: [] };

  function sameLayout(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }
  function isCctvPage(layout) { return sameLayout(layout, PAGE_CCTV4) || sameLayout(layout, PAGE_CCTV6); }

  function onTransition(v) {
    if (v === S.lastView) return;
    if (v === 'multi') {
      S.session++; S.pending = true; S.redirected = -1; S.at = now();
    } else if (S.lastView === 'multi') {
      S.pending = false;
    }
    S.lastView = v;
    try { window.__rk817dEntry = { view: v, session: S.session, pending: S.pending, at: now() }; } catch (e0) {}
  }

  function isEntryPending() {
    if (view() !== 'multi') return false;
    if (S.redirected === S.session) return false;
    return true;   /* 진입 세션에서 아직 중앙으로 넘기지 않음 (pending 또는 전환 감지 직전) */
  }

  /* 진입 첫 적용(CCTV 4칸/6분할) 직후 → 2/3 중앙(바로출동 지도)으로 */
  function redirectNow() {
    try {
      if (view() !== 'multi') return false;
      if (S.lastView !== 'multi') onTransition('multi');   /* 전환 감지 전에 불려도 세션을 먼저 연다 */
      if (S.redirected === S.session) return false;
      var rc = window.__rk817c;
      if (!rc || typeof rc.multiApply !== 'function' || typeof rc.multiPage !== 'function') return false;
      var p = rc.multiPage();
      if (p !== 0 && p !== 2) return false;      /* 이미 중앙(1)이거나 적용 전 */
      S.redirected = S.session; S.pending = false;
      rc.multiApply(CENTER);
      LOG.redirects.push({ from: p, to: CENTER, session: S.session, at: now() });
      if (LOG.redirects.length > 12) LOG.redirects.shift();
      try { window.__rk817dMulti = { page: CENTER, via: 'default-center', from: p, total: 3, at: now() }; } catch (e1) {}
      return true;
    } catch (e) { return false; }
  }

  /* __talk.mmRender 가로채기 — rk817c applyMultiPage 가 진입 첫 페이지를 그린 직후를 잡는다 */
  function hook() {
    var t = T(); if (!t) return false;
    if (t.__rk817dHookedRender === true) return true;
    var orig = t.mmRender;
    if (typeof orig !== 'function') return false;
    t.mmRender = function () {
      var out = orig.apply(this, arguments);
      try {
        var mm = t.mm;
        var layout = (mm && mm.layout) ? mm.layout.slice() : [];
        LOG.renders.push({ layout: layout.join('+'), view: view(), at: now() });
        if (LOG.renders.length > 40) LOG.renders.shift();
        if (view() === 'multi' && isEntryPending() && isCctvPage(layout)) {
          Promise.resolve().then(function () { try { redirectNow(); } catch (e0) {} });
        }
      } catch (e1) {}
      return out;
    };
    t.__rk817dHookedRender = true;
    try { window.__rk817dHooked = { at: now() }; } catch (e2) {}
    return true;
  }

  function sync() {
    try { hook(); } catch (e0) {}
    var v = view();
    onTransition(v);
    /* 안전망: 진입 세션인데 rk817c 가 이미 1/3·3/3 으로 적용해 둔 경우 한 번 더 확인 */
    try {
      if (v === 'multi' && isEntryPending()) {
        var rc = window.__rk817c;
        if (rc && typeof rc.multiPage === 'function' && (rc.multiPage() === 0 || rc.multiPage() === 2)) redirectNow();
      }
    } catch (e1) {}
  }

  function init() {
    hook();
    sync();
    try {
      var root = id('talkRoot') || document.documentElement;
      if (window.MutationObserver && root) {
        var mo = new MutationObserver(function () { sync(); });
        mo.observe(root, { attributes: true, attributeFilter: ['data-view'] });
      }
    } catch (e0) {}
    try { setInterval(sync, 90); } catch (e1) {}
    try { window.addEventListener('load', sync); } catch (e2) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.__rk817d = {
    ver: V,
    state: function () { return { lastView: S.lastView, session: S.session, redirected: S.redirected, pending: S.pending, page: (window.__rk817c && window.__rk817c.multiPage) ? window.__rk817c.multiPage() : -9 }; },
    renders: function () { return LOG.renders.slice(); },
    redirects: function () { return LOG.redirects.slice(); },
    redirectNow: redirectNow, hook: hook, sync: sync
  };
})();
