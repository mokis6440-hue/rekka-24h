/* m17915 — index.html L17915 에서 분리 (v621) */
(function () {
  try {
    var bar = document.getElementById('install-bar');
    if (!bar) return;
    var st = false;
    try {
      st = !!(window.matchMedia && (
        window.matchMedia('(display-mode: standalone)').matches ||
        window.matchMedia('(display-mode: fullscreen)').matches ||
        window.matchMedia('(display-mode: minimal-ui)').matches
      ));
    } catch (e) {}
    if (window.navigator && window.navigator.standalone) st = true;
    try { if (document.referrer && document.referrer.indexOf('android-app://') === 0) st = true; } catch (e) {}
    try { if (localStorage.getItem('rk_installed') === '1') st = true; } catch (e) {}
    var t = 0;
    try { t = parseInt(localStorage.getItem('rk_install_hide_at') || '0', 10); } catch (e) {}
    var snoozed = !!t && (Date.now() - t) < 7 * 24 * 3600 * 1000;
    if (st) document.body.classList.add('standalone');
    if (!st && !snoozed) bar.hidden = false;
    window.__rkBarEarly = 1;
  } catch (e) {}
})();