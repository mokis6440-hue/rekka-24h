/* m82433 — index.html L82433 에서 분리 (v621) */
(function () {
  var EQ = { ctx: null, an: null, src: null, stream: null, raf: 0, bars: null, last: 0, gain: 0 };
  function barsEl() { return document.getElementById('vs-bars'); }
  function vsState() {
    var v = document.getElementById('rk-vs');
    return (v && v.getAttribute('data-st')) || 'idle';
  }
  function ensureCtx() {
    /* v563 — 안드로이드 크롬은 다른 앱을 다녀오거나 창을 다시 열면 AudioContext 가
       'suspended' 로 남아 getByteFrequencyData() 가 전부 0 을 준다(이퀼라이저가 죽는다).
       만들 때에도, 이미 있을 때에도 resume() 을 걸어 살려 둔다. */
    if (EQ.ctx) {
      try { if (EQ.ctx.state === 'suspended') EQ.ctx.resume(); } catch (e0) {}
      return EQ.ctx;
    }
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try { EQ.ctx = new C(); } catch (e) { EQ.ctx = null; }
    try { if (EQ.ctx && EQ.ctx.state === 'suspended') EQ.ctx.resume(); } catch (e1) {}
    return EQ.ctx;
  }
  function bins(n) {
    /* 20개 막대에 저음~고음을 로그로 나눠 담당 대역을 준다 */
    var out = [], i;
    for (i = 0; i < n; i++) {
      var a = Math.pow(i / n, 1.7), b = Math.pow((i + 1) / n, 1.7);
      out.push([Math.max(1, Math.round(a * 240)), Math.max(2, Math.round(b * 240))]);
    }
    return out;
  }
  var RANGES = null;
  /* v563 — 실제 소리가 0 일 때(안드로이드 크롬 suspended · 무음 마이크 · 멈춘 오디오)에도
     막대를 바닥에 붙여 두지 않고 상태별 파동으로 계속 살아 움직이게 한다.
       answer            : 오렌지·로즈 막대가 말하는 리듬으로 크게 출렁(0.25 ~ 0.92)
       hear·listen·think : 무지개 막대가 조용히 숨 쉬듯(0.14 ~ 0.48) — 실제 신호가 잡히면 그 에너지로
       idle·error        : 잔잔한 대기 파동(0.10 ~ 0.24) */
  function waveAt(st, i, t) {
    if (st === 'answer') {
      var e1 = Math.sin(t * 3.15 + i * 0.55) * 0.50
             + Math.sin(t * 1.72 + i * 0.94) * 0.31
             + Math.sin(t * 6.05 - i * 0.33) * 0.17;
      var env = 0.5 + 0.5 * Math.sin(t * 1.31 + i * 0.17);   /* 말하는 숨 고르기 — 천천히 커졌다 작아진다 */
      var rnd = Math.sin(t * 11.3 + i * 7.13) * 0.09;        /* 잘게 떠는 랜덤 리듬 */
      return Math.max(0.25, Math.min(0.92, 0.58 + e1 * 0.23 + env * 0.15 - 0.09 + rnd));
    }
    var a = Math.sin(t * 1.92 + i * 0.62) * 0.55 + Math.sin(t * 1.06 - i * 0.47) * 0.45;
    var b = Math.sin(t * 3.68 + i * 0.28) * 0.34 + Math.sin(t * 5.31 - i * 0.19) * 0.18;
    if (st === 'idle' || st === 'error' || !st) {
      return Math.max(0.10, Math.min(0.24, 0.17 + a * 0.05 + b * 0.02));
    }
    return Math.max(0.14, Math.min(0.48, 0.30 + a * 0.11 + b * 0.05));
  }
  function draw() {
    var box = EQ.bars || barsEl();
    if (!box) { EQ.raf = 0; return; }
    var items = box.querySelectorAll('i');
    if (!RANGES) RANGES = bins(items.length || 20);
    /* v563 — 컨텍스트가 잠들어 있으면 0.8초에 한 번씩 깨워 본다 */
    if (EQ.ctx && EQ.ctx.state === 'suspended') {
      var tn = (window.performance && performance.now) ? performance.now() : Date.now();
      if (!EQ.wakeAt || tn - EQ.wakeAt > 800) { EQ.wakeAt = tn; try { EQ.ctx.resume(); } catch (eR) {} }
    }
    var arr = null;
    if (EQ.an) {
      try {
        if (!EQ.buf || EQ.buf.length !== EQ.an.frequencyBinCount) EQ.buf = new Uint8Array(EQ.an.frequencyBinCount);
        EQ.an.getByteFrequencyData(EQ.buf);
        arr = EQ.buf;
      } catch (e) { arr = null; }
    }
    var st = vsState();
    var t = ((window.performance && performance.now) ? performance.now() : Date.now()) / 1000;
    /* 실제 음향 에너지의 최대값 — 2 이하면 '무음·분석 불가'로 보고 폴백 파동을 돌린다 */
    var maxBin = 0;
    if (arr) { for (var m = 0; m < arr.length; m++) { if (arr[m] > maxBin) maxBin = arr[m]; } }
    var hasSound = !!(arr && maxBin > 2);
    for (var i = 0; i < items.length; i++) {
      var w = waveAt(st, i, t);
      var v, sm;
      if (hasSound) {
        var r = RANGES[i] || [1, 2], sum = 0, cnt = 0;
        for (var k = r[0]; k < r[1] && k < arr.length; k++) { sum += arr[k]; cnt++; }
        var e = cnt ? (sum / cnt) / 255 : 0;
        e = Math.pow(e, 0.72) * 1.35;
        /* 실제 에너지에 파동을 조금 섞어 막대 사이가 딱딱 끊기지 않게 */
        v = Math.max(0.08, Math.min(0.98, e * 0.92 + w * 0.22));
        sm = 0.55;
      } else {
        v = w;
        sm = 0.45;
      }
      /* 살짝 부드럽게(이전 값과 섞어 튀지 않게) */
      var prev = parseFloat(items[i].getAttribute('data-v') || '0.3');
      var now = prev * sm + v * (1 - sm);
      items[i].setAttribute('data-v', now.toFixed(3));
      items[i].style.transform = 'scaleY(' + now.toFixed(3) + ')';
    }
    EQ.raf = requestAnimationFrame(draw);
  }
  function startLoop() {
    /* v563 — 루프를 시작할 때도 잠든 컨텍스트를 깨운다(안드로이드 크롬 무반응 방지) */
    if (EQ.ctx && EQ.ctx.state === 'suspended') { try { EQ.ctx.resume(); } catch (e0) {} }
    if (!EQ.raf) EQ.raf = requestAnimationFrame(draw);
    var box = barsEl();
    if (box) box.setAttribute('data-live', '1');
  }
  function stopLoop() {
    if (EQ.raf) { try { cancelAnimationFrame(EQ.raf); } catch (e) {} EQ.raf = 0; }
    var box = barsEl();
    if (box) {
      box.removeAttribute('data-live');
      var it = box.querySelectorAll('i');
      for (var i = 0; i < it.length; i++) { it[i].style.transform = ''; it[i].removeAttribute('data-v'); }
    }
  }
  function stopAll() {
    stopLoop();
    try { if (EQ.owns && EQ.stream) EQ.stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} }); } catch (e0) {}
    EQ.stream = null;
    EQ.owns = false;
    try { if (EQ.src) EQ.src.disconnect(); } catch (e1) {}
    try { if (EQ.an) EQ.an.disconnect(); } catch (e2) {}
    EQ.src = null; EQ.an = null;
    EQ.el = null;
  }
  function useStream(stream, owned) {
    var ctx = ensureCtx();
    if (!ctx || !stream) return false;
    try { if (ctx.state === 'suspended') ctx.resume(); } catch (eR) {}
    try {
      if (EQ.src) EQ.src.disconnect();
      if (EQ.an) EQ.an.disconnect();
      EQ.src = ctx.createMediaStreamSource(stream);
      EQ.an = ctx.createAnalyser();
      EQ.an.fftSize = 512; EQ.an.smoothingTimeConstant = 0.72;
      EQ.src.connect(EQ.an);            /* 스피커로는 연결하지 않는다(하울링 방지) */
      EQ.buf = null;
      EQ.owns = !!owned;
      startLoop();
      return true;
    } catch (e) { EQ.src = null; EQ.an = null; return false; }
  }
  function useElement(el) {
    var ctx = ensureCtx();
    if (!ctx || !el) return false;
    /* v557 — 이미 붙어 있는 분석 노드를 그대로 쓴다(다른 AudioContext 에 소스를 두 번 만들면 던진다) */
    if (el.__rkAn) {
      try {
        if (EQ.an && EQ.an !== el.__rkAn) EQ.an.disconnect();
        EQ.an = el.__rkAn;
        EQ.buf = null;
        EQ.el = el;
        startLoop();
        return true;
      } catch (eA) {}
    }
    /* v565 — 실시간 대화 목소리(#rk-rt-audio)는 EQ 컨텍스트로 새로 우회시키지 않는다.
       우회시키면 그 컨텍스트가 잠들 때 목소리가 통째로 무음이 된다(제보된 무음 원인).
       이미 부스트 그래프에 붙어 있으면(__rkAn) 그 분석 노드만 그대로 쓴다. */
    if (el.id === 'rk-rt-audio') return false;
    try { if (ctx.state === 'suspended') ctx.resume(); } catch (eR) {}
    try {
      if (!el.__rkEqSrc) {
        el.__rkEqSrc = ctx.createMediaElementSource(el);   /* 원격 오디오도 이 그래프를 거쳐 스피커로 */
        el.__rkEqSrc.connect(ctx.destination);
      }
      if (EQ.an) EQ.an.disconnect();
      EQ.an = ctx.createAnalyser();
      EQ.an.fftSize = 512; EQ.an.smoothingTimeConstant = 0.75;
      el.__rkEqSrc.connect(EQ.an);
      EQ.buf = null;
      EQ.el = el;
      startLoop();
      return true;
    } catch (e) { try { if (EQ.an) EQ.an.disconnect(); } catch (e2) {} EQ.an = null; return false; }
  }
  function startMic() {
    if (EQ.stream) { EQ.owns = true; startLoop(); return; }
    /* v557 — 실시간 통화가 마이크를 이미 쥐고 있으면 그 스트림을 그대로 쓴다(마이크 두 번 열지 않게) */
    var rs = null;
    try { if (typeof rkRtStream !== 'undefined' && rkRtStream) rs = rkRtStream; } catch (eR2) {}
    if (rs && rs.getAudioTracks && rs.getAudioTracks().some(function (t) { return t.readyState === 'live'; })) {
      if (useStream(rs, false)) { EQ.stream = rs; return; }
    }
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
      navigator.mediaDevices.getUserMedia({audio: true}).then(function (st) {
        if (!document.getElementById('rk-vs') || document.getElementById('rk-vs').hidden) { st.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} }); return; }
        EQ.stream = st;
        if (!useStream(st, true)) { st.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} }); EQ.stream = null; EQ.owns = false; }
      }).catch(function () {});
    } catch (e) {}
  }
  /* 상태가 바뀔 때마다: 듣는 중이면 마이크, 답변 중이면 출력 소리, 그 밖에는 잔잔 */
  function sync() {
    var v = document.getElementById('rk-vs');
    if (!v || v.hidden) { stopAll(); return; }
    var st = vsState();
    if (st === 'hear' || st === 'listen' || st === 'think') {
      if (!EQ.stream) startMic(); else startLoop();
    } else if (st === 'answer') {
      /* v557 — 레키 목소리(#rk-rt-audio)의 실제 파형으로 오렌지·로즈 막대가 움직인다 */
      var a = document.getElementById('rk-rt-audio');
      try { if (a) rkLoudBoost(a); } catch (eLB) {}
      if (!(a && useElement(a))) { startLoop(); }
    } else {
      stopAll();
    }
  }
  try {
    var obs = new MutationObserver(function () { try { sync(); } catch (e) {} });
    var vv = document.getElementById('rk-vs');
    if (vv) obs.observe(vv, {attributes: true, attributeFilter: ['data-st', 'hidden']});
  } catch (eO) {}
  try { window.rkEqSync = sync; window.rkEqStop = stopAll; } catch (eW) {}
  /* 다른 스크립트가 rkVsSet 을 호출하면 곧바로 따라간다 */
  var _set = window.rkVsSet;
  if (typeof _set === 'function') {
    window.rkVsSet = function (st) { var r = _set.apply(this, arguments); try { sync(); } catch (e) {} return r; };
  }
})();