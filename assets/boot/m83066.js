/* m83066 — index.html L83066 에서 분리 (v621) */
(function () {
  function lockX() {
    try { if (window.scrollX !== 0) window.scrollTo(0, window.scrollY); } catch (e) {}
    var list = [document.querySelector('.page'), document.querySelector('h1.sign'),
                document.documentElement, document.body], i, el;
    for (i = 0; i < list.length; i++) {
      el = list[i];
      try { if (el && el.scrollLeft) el.scrollLeft = 0; } catch (e2) {}
    }
  }
  window.addEventListener('scroll', lockX, true);
  window.addEventListener('resize', lockX);
  window.addEventListener('orientationchange', lockX);
  document.addEventListener('DOMContentLoaded', lockX);
  window.addEventListener('load', lockX);
  window.rkLockX = lockX;
})();