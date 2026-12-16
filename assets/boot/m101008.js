/* m101008 — index.html L101008 에서 분리 (v621) */
(function () {
  'use strict';
  var MUTE_LS = 'rk_meet_mute_v1';
  var DONE = 0, T0 = Date.now();

  /* ── ① 회의 모드(음소거) ─────────────────────────────────────────────── */
  function muted() { try { return localStorage.getItem(MUTE_LS) === '1'; } catch (e) { return false; } }
  function setMuted(on) {
    try { localStorage.setItem(MUTE_LS, on ? '1' : '0'); } catch (e) {}
    if (on) { try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e0) {} }
    paintMute();
  }
  window.rk607Muted = muted;
  window.rk607SetMuted = setMuted;
  /* 회의 모드인 동안에는 앱 어디서든 말소리(speechSynthesis)가 나지 않게 막는다 */
  (function () {
    try {
      var ss = window.speechSynthesis;
      if (!ss || ss.__rk607) return;
      var orig = ss.speak;
      ss.speak = function (u) {
        if (muted()) { try { ss.cancel(); } catch (e) {} return; }
        return orig.apply(ss, arguments);
      };
      ss.__rk607 = 1;
    } catch (e) {}
  })();
  function paintMute() {
    var b = document.getElementById('gt-meet');
    if (!b) return;
    var on = muted();
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.setAttribute('data-on', on ? '1' : '0');
    var t = b.querySelector('.gt-meet-tx');
    if (t) t.textContent = on ? '회의 모드 ON' : '회의 모드';
  }

  /* ── ② 환영 바 — [🎤 음성 대화] 옆에 [🔇 회의 모드] ───────────────────── */
  function addMeetBtn() {
    var say = document.getElementById('gt-hello-say');
    if (!say) return false;
    if (document.getElementById('gt-meet')) { paintMute(); return true; }
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'gt-meet';
    b.className = 'gt-hello-meet';
    b.setAttribute('aria-label', '회의 모드 — 소리를 모두 끕니다. 누를 때마다 켜고 끕니다');
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
      + '<path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path d="m16 9 5 6"/><path d="m21 9-5 6"/></svg>'
      + '<span class="gt-meet-tx">회의 모드</span>';
    b.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      setMuted(!muted());
    }, true);
    say.parentNode.insertBefore(b, say);   /* v607 — 오른손잡이 기준: 회의(왼쪽) · 음성 대화(오른쪽) */
    paintMute();
    return true;
  }

  /* ── ③ 오프닝 — 잔잔하고 신비한 차임(말소리 아님) ─────────────────────── */
  function chime() {
    if (muted()) return;                                /* 회의 모드 = 완전 무음 */
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var ac = new AC();
      var go = function () {
        try {
          var t0 = ac.currentTime + 0.02;
          [[523.25, 0.02], [659.25, 0.26], [783.99, 0.55], [1046.5, 0.92]].forEach(function (n, i) {
            var o = ac.createOscillator(), g = ac.createGain();
            o.type = i % 2 ? 'triangle' : 'sine';
            o.frequency.setValueAtTime(n[0], t0 + n[1]);
            g.gain.setValueAtTime(0.0001, t0 + n[1]);
            g.gain.exponentialRampToValueAtTime(0.045, t0 + n[1] + 0.10);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + n[1] + 1.05);
            o.connect(g); g.connect(ac.destination);
            o.start(t0 + n[1]); o.stop(t0 + n[1] + 1.1);
          });
          setTimeout(function () {
            try {
              if (ac.state !== 'closed') { var pr = ac.close(); if (pr && pr.catch) pr.catch(function () {}); }
            } catch (e) {}
          }, 2800);
        } catch (e) {
          try { if (ac.state !== 'closed') { var pr2 = ac.close(); if (pr2 && pr2.catch) pr2.catch(function () {}); } } catch (e2) {}
        }
      };
      if (ac.state === 'suspended') {
        /* 자동재생 정책에 막히면 — 재생 가능해지는 첫 터치 순간에만(6초 안) 울린다 */
        var fired = 0;
        var once = function () {
          if (fired) return;
          fired = 1;
          try { ac.resume(); } catch (e) {}
          setTimeout(function () { try { if (ac.state === 'running') go(); } catch (e) {} }, 80);
          document.removeEventListener('pointerdown', once, true);
        };
        document.addEventListener('pointerdown', once, true);
        setTimeout(function () { document.removeEventListener('pointerdown', once, true); }, 6500);
        try { ac.resume().then(function () { if (ac.state === 'running') { fired = 1; go(); document.removeEventListener('pointerdown', once, true); } }).catch(function () {}); } catch (e) {}
      } else go();
    } catch (e0) {}
  }

  /* ── ④ 먼지 연기 · 뭉게구름 파티클 ──────────────────────────────────── */
  function spawnDust(host) {
    if (!host) return;
    var d = document.createElement('span');
    d.className = 'rk607-dust';
    d.setAttribute('aria-hidden', 'true');
    var h = '';
    for (var i = 0; i < 14; i++) {
      h += '<i style="--dx:' + (-12 - Math.round(Math.random() * 30)) + 'px;--dy:' + (-3 - Math.round(Math.random() * 18)) + 'px;'
        + 'animation-delay:' + (i * 0.07).toFixed(2) + 's;width:' + (6 + Math.round(Math.random() * 7)) + 'px;height:' + (6 + Math.round(Math.random() * 7)) + 'px"></i>';
    }
    d.innerHTML = h;
    host.appendChild(d);
    setTimeout(function () { try { if (d.parentNode) d.parentNode.removeChild(d); } catch (e) {} }, 3200);
  }
  function spawnSmoke(host) {
    if (!host) return;
    var s = document.createElement('span');
    s.className = 'rk607-smoke';
    s.setAttribute('aria-hidden', 'true');
    var h = '';
    for (var i = 0; i < 7; i++) {
      var a = (i * 51) % 360;
      h += '<i style="--ax:' + Math.round(Math.cos(a * Math.PI / 180) * 18) + 'px;--ay:' + Math.round(Math.sin(a * Math.PI / 180) * 14) + 'px;'
        + 'animation-delay:' + (i * 0.045).toFixed(2) + 's;width:' + (18 + (i % 3) * 9) + 'px;height:' + (18 + (i % 3) * 9) + 'px"></i>';
    }
    s.innerHTML = h;
    host.appendChild(s);
    setTimeout(function () { try { if (s.parentNode) s.parentNode.removeChild(s); } catch (e) {} }, 2200);
  }

  /* ── ⑤ 오프닝 시퀀스 ─────────────────────────────────────────────────── */
  function runIntro() {
    if (DONE) return true;
    var gate = document.getElementById('rk-gate');
    var rk = document.getElementById('gt-rk');
    if (!gate || !rk) return false;
    if (gate.hidden) return false;
    DONE = 1;
    addMeetBtn();
    var bar = rk.parentNode;
    try {
      gate.classList.add('rk607-intro');
      rk.style.pointerEvents = 'none';
      rk.classList.remove('rk607-roll', 'rk607-puff');
      void rk.offsetWidth;
      /* v615 — 사장님 확정("모두 다 적용"): 레키가 화면을 가로질러 휙 지나가 연기처럼 사라지던 연출을 없앤다.
         이제는 왼쪽에서 반갑게 달려와 제자리에 정착하고, 그대로 계속 살아 있다(숨쉬기· 날씨 반응· 터치). */
      rk.classList.add('rk615-arrive');
      spawnDust(rk);
      chime();
      setTimeout(function () { try { spawnDust(rk); } catch (e) {}
      }, 1700);
      setTimeout(function () { try { gate.classList.remove('rk607-intro'); } catch (e) {} }, 2300);
      setTimeout(function () {
        try {
          rk.classList.remove('rk615-arrive');
          rk.style.pointerEvents = '';
        } catch (e) {}
      }, 3300);
    } catch (e1) {}
    return true;
  }

  /* ── ⑥ 대문 → 앱 전체 → [← 대문으로] ─────────────────────────────────── */
  function backBtn() { return document.getElementById('rk-gate-back'); }
  function showBack(on) {
    try {
      var b = backBtn();
      if (!b) return;
      b.hidden = !on;
      document.body.classList.toggle('rk-gate-back-on', !!on);
    } catch (e) {}
  }
  window.rkGateBackToGate = function () {
    showBack(false);
    try { if (typeof window.rkGateShow === 'function') window.rkGateShow(); } catch (e) {}
    return false;
  };
  /* 대문의 [앱 전체]·다른 진입 버튼을 눌러 대문이 숨겨지면 버튼을 보인다 */
  function vsOpen() {
    try { var v = document.getElementById('rk-vs'); return !!(v && !v.hidden); } catch (e) { return false; }
  }
  function watchGate() {
    var gate = document.getElementById('rk-gate');
    if (!gate || gate.__rk607Obs) return !!gate;
    gate.__rk607Obs = 1;
    var sync = function () { showBack(!!gate.hidden && !vsOpen()); };
    try {
      new MutationObserver(sync).observe(gate, { attributes: true, attributeFilter: ['hidden'] });
    } catch (e) {}
    /* 음성방(#rk-vs)이 열려 있는 동안에는 [대문으로] 를 숨긴다(방 머리줄을 가리지 않게) */
    try {
      var vs = document.getElementById('rk-vs');
      if (vs && !vs.__rk607Obs) {
        vs.__rk607Obs = 1;
        new MutationObserver(sync).observe(vs, { attributes: true, attributeFilter: ['hidden'] });
      }
    } catch (e2) {}
    sync();
    return true;
  }

  /* ── ⑥-a (#94209) 안내 펼치기로 열린 초록 안내 박스 — 질문 칩만 빼고 아무 곳이나 탭하면 접힌다 ── */
  try {
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      var vs = document.getElementById('rk-vs');
      if (!vs || vs.classList.contains('rk-hi-fold')) return;      /* 이미 접혀 있으면 그대로 */
      var box = t.closest('#vs-hi');
      if (!box) return;
      /* 안의 질문 칩·링크·입력칸 자체를 누른 것은 그 기능대로 둔다 */
      if (t.closest('button, a, input, select, textarea, .vs-hi-chips > *')) return;
      var chip = document.querySelector('#vs-hifold .rktog-chip');
      if (chip) { try { chip.click(); return; } catch (e0) {} }
      vs.classList.add('rk-hi-fold');
    }, true);
  } catch (eHi) {}

  /* ── ⑥-b (#94174) 글 입력창을 터치하면 조용한 글 모드(마이크·소리 잠시 끔), 파형을 누르면 음성 모드로 복귀 ── */
  function quietText(on) {
    try {
      var vs = document.getElementById('rk-vs');
      if (!vs) return;
      var st = vs.getAttribute('data-st') || '';
      var micOn = (st === 'listen' || st === 'hear');
      if (on) {
        if (window.rk607SetMuted) window.rk607SetMuted(true);
        if (micOn) { try { if (window.rkVsMicTap) window.rkVsMicTap(); } catch (e0) {} }
        document.body.classList.add('rk-quiet-text');
        try { if (typeof setToast === 'function') setToast('글로 묻는 조용한 모드 — 마이크와 소리를 잠시 껐습니다. 다시 말하려면 아래 파형을 누르세요.'); } catch (e1) {}
      } else {
        if (window.rk607SetMuted) window.rk607SetMuted(false);
        document.body.classList.remove('rk-quiet-text');
        /* 파형 박스 자체가 마이크를 켜고 끄므로, 여기서는 소리만 되살린다 */
        try { if (typeof setToast === 'function') setToast('음성 대화 모드로 돌아왔습니다.'); } catch (e2) {}
      }
    } catch (e) {}
  }
  window.rk607QuietText = quietText;
  try {
    document.addEventListener('focusin', function (ev) {
      var t = ev.target;
      if (t && t.id === 'vs-qi') quietText(true);
    }, true);
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      try {
        if (t && t.closest && t.closest('#vs-eq')) quietText(false);
      } catch (e0) {}
    }, true);
  } catch (eQ) {}

  /* ── ⑦ 부팅 — 대문과 레키가 화면에 뜨는 순간 한 번만 ──────────────────── */
  (function boot() {
    var iv = setInterval(function () {
      addMeetBtn();
      watchGate();
      if (runIntro() || Date.now() - T0 > 20000) clearInterval(iv);
    }, 100);
  })();
})();