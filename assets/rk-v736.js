/* ══════════════════════════════════════════════════════════════════════════
   v736 — 폰 터치 보강: 대문 1번 모니터 「고무줄 높이 손잡이」(#rmm-rz)
   · 안드로이드 크롬에서 손가락으로 잡으면 페이지 스크롤이 먼저 먹어
     높이가 안 늘던 문제 → 손잡이 위 touchstart/touchmove 를 passive:false 로
     직접 막아 «끄는 동안 화면이 따라 스크롤되지 않게» 한다.
   · 포인터 이벤트(rk-map-v710.js)는 그대로 두고, 그 위에 안전망만 얹는다.
   이모지 금지.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkV736) return;
  window.__rkV736 = 1;

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }

  function touchGuard(h) {
    if (!h || h.__rkV736t) return;
    h.__rkV736t = 1;
    /* 손가락이 손잡이에 닿은 순간부터 스크롤을 잠근다(포인터 드래그는 그대로 살아 있다) */
    h.addEventListener('touchstart', function (ev) {
      try {
        if (ev.cancelable) ev.preventDefault();
        document.body.classList.add('rmm-rz-drag');
      } catch (e) {}
    }, { passive: false });
    h.addEventListener('touchmove', function (ev) {
      try { if (ev.cancelable) ev.preventDefault(); } catch (e) {}
    }, { passive: false });
    h.addEventListener('touchend', function () {
      try { document.body.classList.remove('rmm-rz-drag'); } catch (e) {}
    }, { passive: true });
    h.addEventListener('touchcancel', function () {
      try { document.body.classList.remove('rmm-rz-drag'); } catch (e) {}
    }, { passive: true });
  }

  function arm() {
    touchGuard($('rmm-rz'));
  }
  arm();
  /* 손잡이는 모니터가 다시 그려질 때 새로 생길 수 있다 */
  setInterval(arm, 1200);
  window.addEventListener('resize', function () { setTimeout(arm, 80); }, { passive: true });
})();
