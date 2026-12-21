/* ══════════════════════════════════════════════════════════════════════════
   v789 — [이 지역 CCTV 더 보기] 단추를 지도 밖 «지도 아래 줄»로 옮긴다.
     · cctv-sheet.html 의 단추(#cctv-more)는 지도(#cctv-map) 안에 절대 배치로 있어
       가운데를 떠서 지도를 가렸다 → 같은 .cctv-mapbox 안, 지도 바로 뒤 형제로 옮긴다.
     · 옮기기만 한다 — 누르면 하는 일(rkCctvLoadMore)·보였다 숨는 규칙(.show/.hot)은 그대로.
     · 화면이 늦게 만들어져도(창을 처음 열 때) 한 번 붙으면 다시 붙이지 않는다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkCctvMore789) return;
  window.__rkCctvMore789 = 1;

  function move() {
    var b = document.getElementById('cctv-more');
    var box = document.getElementById('cctv-mapbox');
    var map = document.getElementById('cctv-map');
    if (!b || !box || !map) return false;
    if (map.parentNode !== box) return false;         /* 지도 상자가 아직 안 만들어졌다 */
    /* v815h — [이 지역 CCTV 더 보기] 는 v815h 묶음(rk815hTools) 안으로 이동 — 여기서 다시 옮기지 않는다 */
    if (b.getAttribute('data-rkbelow') === '815h' || (b.closest && b.closest('#rk815hTools'))) return true;
    if (b.parentNode === box && b.previousElementSibling === map) return true;
    try {
      box.insertBefore(b, map.nextSibling);
      b.setAttribute('data-rkbelow', '789');
      return true;
    } catch (e) { return false; }
  }

  var n = 0;
  var iv = setInterval(function () {
    if (move() || ++n > 1200) { try { clearInterval(iv); } catch (e0) {} }
  }, 250);

  function boot() { move(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
