/* m98922 — index.html L98922 에서 분리 (v621) */
(function () {
  var f = window.handleUser;
  if (typeof f !== 'function') return;
  window.handleUser = function (raw, fromVoice) {
    try {
      var vs = document.getElementById('rk-vs');
      if (vs && !vs.hidden && window.rkTvVoiceCmd && rkTvVoiceCmd(raw)) return;
    } catch (e) {}
    return f.apply(this, arguments);
  };
})();