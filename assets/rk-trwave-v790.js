/* ══════════════════════════════════════════════════════════════════════════
   v790 — 「외국인 집중 모드」 살아 움직이는 음성 파형 (사장님 지시 2026-12-18)
     · [외국어 말하기]·[한국어 말하기]로 듣는 동안 → 듣기(파란) 파형이 실시간으로 출렁
     · 통역 음성을 읽어 주는 동안 → 말하기(보라) 파형이 출렁
     · 마이크 실제 음량(AnalyserNode)을 잡을 수 있으면 그 값으로, 못 잡으면
       자연스러운 호흡 애니메이션으로 — 어느 경우에도 «멈춰 있는 막대»가 되지 않는다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkTrWave790) return;
  window.__rkTrWave790 = 1;

  var N = 18;
  var S = { mode: 'idle', lvl: 0, wrap: null, bars: [], t: 0, raf: 0, ctx: null, an: null, stream: null, lastPan: 0 };

  function $(id) { return document.getElementById(id); }
  function sheet() { return $('tr-sheet'); }
  function open() { var s = sheet(); return !!(s && !s.hidden); }

  function build() {
    var sh = sheet();
    if (!sh || S.wrap) return;
    var head = sh.querySelector('.tr-head');
    if (!head) return;
    var w = document.createElement('div');
    w.className = 'tr-wave';
    w.id = 'tr-wave';
    w.setAttribute('role', 'img');
    w.setAttribute('aria-label', '음성 입력·재생 파형');
    var h = '<span class="trw-lb" id="trw-lb">대기</span><span class="trw-bars">';
    for (var i = 0; i < N; i++) h += '<i></i>';
    h += '</span>';
    w.innerHTML = h;
    head.parentNode.insertBefore(w, head.nextSibling);
    S.wrap = w;
    S.bars = [].slice.call(w.querySelectorAll('.trw-bars i'));
  }

  function label(m) {
    var el = $('trw-lb');
    if (!el) return;
    el.textContent = m === 'listen' ? '듣는 중' : (m === 'speak' ? '읽는 중' : '대기');
  }

  function setMode(m) {
    if (S.mode === m) return;
    S.mode = m;
    build();
    if (S.wrap) {
      S.wrap.classList.toggle('listen', m === 'listen');
      S.wrap.classList.toggle('speak', m === 'speak');
    }
    label(m);
    if (m === 'listen') startMic();
    else stopMic();
    if (m !== 'idle' && !S.raf) loop();
  }

  /* 실제 마이크 음량 — 잡히면 그 값, 못 잡으면 애니메이션만 */
  function startMic() {
    if (S.stream) return;
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (st) {
        if (S.mode !== 'listen') { try { st.getTracks().forEach(function (t) { t.stop(); }); } catch (e0) {} return; }
        S.stream = st;
        try {
          var AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          S.ctx = new AC();
          var src = S.ctx.createMediaStreamSource(st);
          S.an = S.ctx.createAnalyser();
          S.an.fftSize = 512;
          S.an.smoothingTimeConstant = 0.72;
          src.connect(S.an);
        } catch (e1) {}
      })['catch'](function () {});
    } catch (e2) {}
  }
  function stopMic() {
    try { if (S.stream) S.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e0) {}
    S.stream = null;
    try { if (S.ctx && S.ctx.close) S.ctx.close(); } catch (e1) {}
    S.ctx = null; S.an = null;
  }
  var BUF = null;
  function micLevel() {
    if (!S.an) return -1;
    try {
      if (!BUF) BUF = new Uint8Array(S.an.frequencyBinCount);
      S.an.getByteFrequencyData(BUF);
      var sum = 0, n = 0;
      for (var i = 2; i < 60 && i < BUF.length; i++) { sum += BUF[i] * BUF[i]; n++; }
      return n ? Math.min(1, Math.sqrt(sum / n) / 120) : -1;
    } catch (e) { return -1; }
  }

  function loop() {
    S.raf = requestAnimationFrame(loop);
    S.t += 0.09;
    var lv = S.mode === 'listen' ? micLevel() : -1;
    if (lv >= 0) S.lvl = S.lvl * 0.55 + lv * 0.45;
    var base = S.mode === 'listen' ? 0.42 : (S.mode === 'speak' ? 0.34 : 0.10);
    var t = S.t;
    for (var i = 0; i < S.bars.length; i++) {
      var b = S.bars[i];
      if (!b) continue;
      var ph = t * (1.5 + (i % 5) * 0.22) + i * 0.62;
      var w1 = Math.sin(ph) * 0.5 + 0.5;
      var w2 = Math.sin(ph * 2.3 + 1.7) * 0.5 + 0.5;
      var mix = 0.6 * w1 + 0.4 * w2;
      var amp = S.mode === 'idle' ? 0.10 + mix * 0.10 : base * (0.55 + mix * 0.75) + S.lvl * 0.7;
      if (amp > 1.9) amp = 1.9;
      b.style.transform = 'scaleY(' + amp.toFixed(3) + ')';
      b.style.opacity = S.mode === 'idle' ? '0.45' : '1';
    }
    if (S.mode === 'idle' && S.wrap && !open()) { cancelAnimationFrame(S.raf); S.raf = 0; S.wrap = null; }
  }

  /* 듣기 상태 — 마이크 단추의 on 클래스를 지켜본다 */
  function watch() {
    if (!open()) return;
    build();
    var a = $('tr-mic-fore'), b = $('tr-mic-ko');
    var on = (a && a.classList.contains('on')) || (b && b.classList.contains('on'));
    var speaking = false;
    try { speaking = !!(window.speechSynthesis && window.speechSynthesis.speaking); } catch (e) {}
    var want = on ? 'listen' : (speaking ? 'speak' : 'idle');
    setMode(want);
  }

  /* 읽어 주기 — speechSynthesis 사용 중에는 'speak' */
  function patchSpeech() {
    try {
      var s = window.speechSynthesis;
      if (!s || s.speak.__rkTrWave) return;
      var o = s.speak.bind(s);
      var f = function (u) {
        try {
          setMode('speak');
          var prevEnd = u.onend, prevErr = u.onerror;
          u.onend = function () { try { prevEnd && prevEnd.apply(this, arguments); } catch (e0) {} setTimeout(watch, 60); };
          u.onerror = function () { try { prevErr && prevErr.apply(this, arguments); } catch (e1) {} setTimeout(watch, 60); };
        } catch (e2) {}
        return o(u);
      };
      f.__rkTrWave = 1;
      s.speak = f;
    } catch (e3) {}
  }

  setInterval(function () {
    if (!open()) {
      if (S.mode !== 'idle') setMode('idle');
      if (S.wrap && !open()) { try { if (S.wrap.parentNode) S.wrap.parentNode.removeChild(S.wrap); } catch (e0) {} S.wrap = null; S.bars = []; }
      return;
    }
    patchSpeech();
    watch();
  }, 260);
  setTimeout(function () { if (open()) { build(); label('idle'); } }, 2000);
  window.rkTrWave = { state: function () { return S.mode; } };
})();
