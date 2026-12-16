/* m17451 — index.html L17451 에서 분리 (v621) */
(function () {
  function hideVeil() {
    try {
      var v = document.getElementById('rk-boot-veil');
      if (!v) { document.body.classList.remove('booting'); return; }
      if (v.getAttribute('data-out')) return;
      v.setAttribute('data-out', '1');
      /* v560 — 네모 박스가 튀지 않게 아주 짧게 자리를 바꿔 걷는다(아래 화면은 이미 완성) */
      v.style.animation = 'rkBootOut .16s ease forwards';
      setTimeout(function () {
        try { v.style.display = 'none'; } catch (e2) {}
        try { document.body.classList.remove('booting'); } catch (e3) {}
      }, 170);
    } catch (e) {
      try { document.body.classList.remove('booting'); } catch (e4) {}
    }
  }
  window._rkBootHide = hideVeil;
  setTimeout(function () {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(hideVeil, 400); });
    else setTimeout(hideVeil, 400);
  }, 3000);
  setTimeout(hideVeil, 12000);
})();