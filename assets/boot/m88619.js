/* m88619 — index.html L88619 에서 분리 (v621) */
(function () {
  function camCard() { return document.querySelector('#cam-sheet .cam-card'); }
  function schedFolded() { try { return localStorage.getItem('rk_cam_sched_fold') !== '0'; } catch (e) { return true; } }
  function setFolded(off) {
    var card = camCard(); if (!card) return;
    card.classList.toggle('rk-camfold', !!off);
    try { localStorage.setItem('rk_cam_sched_fold', off ? '1' : '0'); } catch (e) {}
  }
  function buildChip() {
    var card = camCard(); if (!card || card.__rkCamChip) return;
    var sched = document.getElementById('cam-sched'); if (!sched) return;
    card.__rkCamChip = 1;
    if (!window.rkMakeFoldChip) return;
    /* v594(#86668) — 칩을 하단이 아니라 상단 용도 칩 줄 끝으로 올린다(뷰파인더 확장) */
    var topRow = document.getElementById('cam-modes') || card;
    var chip = rkMakeFoldChip('예약 녹화',
      function () { return !!(camCard() && camCard().classList.contains('rk-camfold')); },
      function (off) { setFolded(off); },
      topRow, null);
    setFolded(schedFolded());
    try { chip.__rkPaint(); } catch (e) {}
  }
  function initCam() {
    try {
      /* ① 기본값 — 사진 모드 · 자동(만능) · 타임마크 ON */
      if (document.getElementById('cam-tab-video') && document.getElementById('cam-tab-video').classList.contains('on')) {
        try { rkCamMode('photo'); } catch (e0) {}
      }
      var modes = document.querySelectorAll('#cam-modes .cam-mode');
      for (var i = 0; i < modes.length; i++) {
        var on = modes[i].classList.contains('on');
        var isAuto = String(modes[i].getAttribute('data-p') || '') === '';
        if (isAuto && !on) { try { rkCamSetPurpose(''); } catch (e1) {} break; }
        if (!isAuto && on) { try { rkCamSetPurpose(''); } catch (e2) {} break; }
      }
      var wm = document.getElementById('cam-wm-btn');
      if (wm && !wm.classList.contains('on')) { try { wmToggle(); } catch (e3) {} }
      /* ② 예약 녹화는 처음부터 접힘 */
      buildChip();
      setFolded(schedFolded());
    } catch (e) {}
  }
  var orig = window.rkCamOpen;
  window.rkCamOpen = function () {
    var r = orig ? orig.apply(this, arguments) : undefined;
    setTimeout(initCam, 80);
    return r;
  };
  try { document.addEventListener('DOMContentLoaded', function () { setTimeout(function () { try { buildChip(); } catch (e) {} }, 1200); }); } catch (e) {}
})();