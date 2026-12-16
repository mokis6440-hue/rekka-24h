/* m83029 — index.html L83029 에서 분리 (v621) */
(function () {
  var KEY = 'rk-chat-fs';
  var OKS = {small: 1, normal: 1, large: 1};
  function apply(v) {
    if (!OKS[v]) v = 'normal';
    try {
      var log = document.getElementById('v-log');
      if (log) log.setAttribute('data-rkfs', v);
    } catch (e) {}
    try {
      var bs = document.querySelectorAll('.rk-fs-btn');
      for (var i = 0; i < bs.length; i++) {
        var on = bs[i].getAttribute('data-rkfs') === v;
        bs[i].classList.toggle('on', on);
        bs[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      }
    } catch (e2) {}
  }
  window.rkChatFsPick = function (ev, el) {
    try { if (ev) { ev.preventDefault(); ev.stopPropagation(); } } catch (e) {}
    var v = el ? el.getAttribute('data-rkfs') : 'normal';
    if (!OKS[v]) v = 'normal';
    apply(v);
    try { localStorage.setItem(KEY, v); } catch (e3) {}
    return false;
  };
  function boot() {
    var v = 'normal';
    try { v = localStorage.getItem(KEY) || 'normal'; } catch (e) {}
    apply(v);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();