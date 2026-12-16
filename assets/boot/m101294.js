/* m101294 — index.html L101294 에서 분리 (v621) */
(function () {
  'use strict';
  window.rkLegacyShow = function () { try { document.body.classList.add('rk-legacy-on'); } catch (e) {} return true; };
  window.rkLegacyHide = function () { try { document.body.classList.remove('rk-legacy-on'); } catch (e) {} return true; };
  function gateEl() { return document.getElementById('rk-gate'); }
  /* 옛 화면 본문이 실제로 화면에 그려졌는지 — 검사에도 쓰는 값 */
  window.rkLegacyExposed = function () {
    try {
      if (document.body.classList.contains('rk-legacy-on')) return false;   /* 일부러 켠 상태 */
      var g = gateEl();
      var on = !!(g && !g.hidden);
      var parts = document.querySelectorAll('.page > header.top, .page > main.center, .page > section.bottom');
      for (var i = 0; i < parts.length; i++) {
        var r = parts[i].getBoundingClientRect();
        if (r.width > 2 && r.height > 2 && getComputedStyle(parts[i]).display !== 'none') return !on;
      }
      return false;
    } catch (e) { return false; }
  };
  var t = null;
  function guard() {
    try {
      if (document.body.classList.contains('rk-legacy-on')) return;
      if (document.documentElement.classList.contains('rk-firstpaint')) return;
      var g = gateEl();
      if (!g || !g.hidden) return;                       /* 대문이 떠 있으면 그대로 */
      var d = null;
      try { d = window.rkGateDbg ? window.rkGateDbg() : null; } catch (e0) { d = null; }
      if (d && d.any) return;                            /* 다른 창이 떠 있으면 그 창이 앞이다 */
      /* v725 — 방·창을 여는 중이면 기다린다(대문을 되살려 방이 튕기는 일 없게) */
      try { if (window.rkGateHoldActive && window.rkGateHoldActive()) return; } catch (eH) { return; }
      if (t) clearTimeout(t);
      t = setTimeout(function () {
        try { if (window.rkGateHoldActive && window.rkGateHoldActive()) return; } catch (eH2) {}
        try { if (window.rkGateShow) window.rkGateShow(); else g.hidden = false; } catch (e1) { try { g.hidden = false; } catch (e2) {} }
      }, 120);
    } catch (e) {}
  }
  setInterval(guard, 700);
  try { document.addEventListener('DOMContentLoaded', guard); } catch (e3) {}
})();