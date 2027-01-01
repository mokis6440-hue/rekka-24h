/* m87111 — index.html L87111 에서 분리 (v621) */
(function () {
  'use strict';
  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function vsBox() { return $('rk-vs'); }
  function st() { var b = vsBox(); return (b && b.getAttribute('data-st')) || 'idle'; }

  /* ── 입 주변(micro mouth) 좌표 — 상태별 그림에서 실제 입 자리를 %로 (480×373 · 478×446) ── */
  var MOUTH_AT = {
    greet:  { cx: 41.5, cy: 71.9, rx: 12.6, ry: 10.6 },   /* v585 — 그릴을 지운 자리에 앉은 입 */
    listen: { cx: 57.6, cy: 72.2, rx: 12.5, ry: 6.4 },
    talk:   { cx: 41.5, cy: 71.9, rx: 12.6, ry: 10.6 }   /* v585 — greet 와 같은 자리 */
  };
  function paintMouthPlace(key) {
    var face = $('vs-face');
    var m = MOUTH_AT[key] || MOUTH_AT.greet;
    if (face) {
      face.style.setProperty('--mbx', m.cx + '%');
      face.style.setProperty('--mby', m.cy + '%');
      face.style.setProperty('--mrx', m.rx + '%');
      face.style.setProperty('--mry', m.ry + '%');
    }
  }
  /* 상태 그림이 바뀔 때마다 가만히 있을 때의 입 자리도 같이 옮긴다 */
  var _heroImg = window.rkVsHeroImg;
  if (typeof _heroImg === 'function') {
    window.rkVsHeroImg = function (s) {
      var r = _heroImg.apply(this, arguments);
      try {
        var k = (typeof window.rkVsFaceKey === 'function') ? window.rkVsFaceKey(s) : 'greet';
        paintMouthPlace(k);
        var bi = $('vs-breathe-img');
        var srcMap = { greet: 'assets/rekki-mascot/rekki_hair_official.webp?v=600', listen: 'assets/rekki-mascot/rekki_hair_official.webp?v=600', talk: 'assets/rekki-mascot/rekki_hair_official.webp?v=786' };
        if (bi && bi.getAttribute('src') !== srcMap[k]) bi.src = srcMap[k];
        var wi = $('vs-wave-img');
        if (wi && wi.getAttribute('src') !== srcMap[k]) wi.src = srcMap[k];
      } catch (e0) {}
      return r;
    };
  }

  /* ── ① 실제 목소리 크기 — 실시간 통화 오디오 또는 TTS 오디오의 AnalyserNode ── */
  var AUD = { buf: null };
  function activeAudio() {
    try {
      if (typeof rkRtAudio !== 'undefined' && rkRtAudio && rkRtAudio.srcObject && !rkRtAudio.paused) return rkRtAudio;
    } catch (e0) {}
    try {
      var t = window._rkTtsAudio;
      if (t && !t.paused && !t.ended && t.currentTime > 0) return t;
    } catch (e1) {}
    return null;
  }
  function audioLevel() {
    var el = activeAudio();
    if (!el) return { v: 0, live: false };
    var an = el.__rkAn || el.__rkEqSrc && el.__rkEq;
    if (!an) {
      try { if (typeof window.rkLoudBoost === 'function') { window.rkLoudBoost(el); an = el.__rkAn; } } catch (e0) {}
    }
    if (!an) return { v: 0, live: true };
    try {
      var n = an.fftSize || 512;
      if (!AUD.buf || AUD.buf.length !== n) AUD.buf = new Uint8Array(n);
      an.getByteTimeDomainData(AUD.buf);
      var sum = 0, d;
      for (var i = 0; i < n; i++) { d = (AUD.buf[i] - 128) / 128; sum += d * d; }
      var rms = Math.sqrt(sum / n);
      var v = Math.max(0, Math.min(1, (rms - 0.011) * 8.4));
      return { v: Math.pow(v, .72), live: true };
    } catch (e1) { return { v: 0, live: true }; }
  }
  /* 소리를 잴 수 없을 때(분석 불가·무음 요소) — 말하는 타이밍에 맞춘 자연스러운 입놀림 */
  function fakeLevel(t) {
    /* v583(#79831) — 11.2·21.5 라디안은 1초에 2~3번 파닥거려 어색했다.
       사람이 말할 때처럼 1초에 한 번 안팎으로 차분하게 오므렸다 벌린다. */
    var a = Math.sin(t * 4.2) * .46 + Math.sin(t * 2.5 + 1.1) * .26 + Math.sin(t * 1.3) * .12;
    var gate = 0.5 + 0.5 * Math.sin(t * .8);
    return Math.max(.06, Math.min(.92, .50 + a * .38 * (.55 + gate * .45)));
  }

  /* ── ② 립싱크 루프 — 입 벌림(scaleY)을 실제 소리에 맞춰 ── */
  var LIP = { raf: 0, last: 0, cur: .06, on: false, t0: 0, silentAt: 0 };
  function lipTarget() {
    var s = st();
    if (s !== 'answer' && s !== 'speak') return null;
    var L = audioLevel();
    var now = (window.performance && performance.now) ? performance.now() : Date.now();
    var speakingRecent = false;
    try { speakingRecent = !!window._rkAiSpeakAt && (Date.now() - window._rkAiSpeakAt) < 9000; } catch (e0) { speakingRecent = true; }
    var tt = (now - LIP.t0) / 1000;
    if (L.live) {
      if (L.v > 0.045) { LIP.silentAt = 0; return L.v; }
      /* 무음 — 입을 다물되, 말이 이어지는 중이면 아주 살짝만 벌린 채 대기 */
      if (speakingRecent) { if (!LIP.silentAt) LIP.silentAt = now; return (now - LIP.silentAt > 420) ? 0.05 : Math.max(0.05, fakeLevel(tt) * .35); }
      return 0.05;
    }
    /* 분석 불가 — 말하는 중이면 타이밍으로, 아니면 다문 입 */
    return speakingRecent ? fakeLevel(tt) : 0.05;
  }
  function lipLoop() {
    var box = vsBox(), mouth = $('vs-mouth'), inner = mouth && mouth.querySelector('i');
    if (!box || !inner) { LIP.raf = 0; LIP.on = false; return; }
    var now = (window.performance && performance.now) ? performance.now() : Date.now();
    var dt = LIP.last ? Math.min(120, now - LIP.last) : 16;
    LIP.last = now;
    var tgt = lipTarget();
    if (tgt == null) {          /* 말하기가 끝났다 — 부드럽게 다물고 멈춘다 */
      inner.style.opacity = '0';
      LIP.cur += (0.05 - LIP.cur) * Math.min(1, dt / 200);
      inner.style.transform = 'scaleY(' + LIP.cur.toFixed(3) + ')';
      if (LIP.cur < 0.09) { inner.style.transform = ''; box.classList.remove('lips-js'); LIP.raf = 0; LIP.on = false; LIP.last = 0; return; }
      LIP.raf = requestAnimationFrame(lipLoop);
      return;
    }
    /* 벌릴 때는 빠르게, 오므릴 때는 조금 느리게 — 사람 입과 같게 */
    /* v583 — 너무 빨리 튀지 않게(벌릴 때 150ms·오므릴 때 210ms) 부드럽게 따라간다 */
    var k = tgt > LIP.cur ? Math.min(1, dt / 150) : Math.min(1, dt / 210);
    LIP.cur += (tgt - LIP.cur) * k;
    var v = Math.max(0.30, Math.min(0.96, LIP.cur));
    /* 다물었을 때는 파란 가림막을 숨겨 그림의 미소가 그대로 보이게 */
    inner.style.opacity = '1';   /* v584 — 말하는 내내 입이 보이게(뒷그림이 드러나지 않게) */
    /* v582 — 소리가 크게 터지는 순간(피크)에는 입을 조금 더 넓게 — 가로 1.14까지(그릴을 덮지 않게) */
    var peak = Math.max(0, (v - 0.52) / 0.44);
    var sx = 1 + 0.14 * peak * peak;
    inner.style.transform = 'scale(' + sx.toFixed(3) + ', ' + v.toFixed(3) + ')';
    LIP.raf = requestAnimationFrame(lipLoop);
  }
  function lipStart() {
    var box = vsBox();
    if (!box) return;
    box.classList.add('lips-js');
    LIP.t0 = (window.performance && performance.now) ? performance.now() : Date.now();
    LIP.last = 0; LIP.silentAt = 0;
    if (!LIP.on) { LIP.on = true; LIP.raf = requestAnimationFrame(lipLoop); }
  }
  function lipStop() {
    if (LIP.raf) { try { cancelAnimationFrame(LIP.raf); } catch (e) {} }
    LIP.raf = 0; LIP.on = false; LIP.last = 0;
    var box = vsBox(), inner = $('vs-mouth') && $('vs-mouth').querySelector('i');
    if (inner) inner.style.transform = '';
    if (box) box.classList.remove('lips-js');
  }
  /* 상태가 바뀌면 입 루프도 따라 켜고 끈다 */
  var _setState = window.rkVsSet;
  if (typeof _setState === 'function') {
    window.rkVsSet = function (s) {
      var r = _setState.apply(this, arguments);
      try { if (s === 'answer' || s === 'speak') lipStart(); else lipStop(); } catch (e0) {}
      return r;
    };
  }
  try {
    var b0 = vsBox();
    if (b0) {
      new MutationObserver(function () {
        var s = st();
        if (s === 'answer' || s === 'speak') lipStart(); else if (!LIP.on) lipStop();
      }).observe(b0, { attributes: true, attributeFilter: ['data-st'] });
    }
  } catch (eM) {}
  window.rkLipsLevel = function () { return LIP.cur; };

  /* ── ③ 자막도 레키가 읽는 흐름대로 — 소리가 나는 동안 글자가 따라 내려온다 ── */
  var RV = { full: '', shown: 0, timer: 0, last: 0, waiting: 0, dur: 0, at: 0, quiet: 0 };
  function rvPick() {
   	var p = (typeof window.rkVsPaintAns === 'function') ? window.rkVsPaintAns : null;
    if (!p) return false;
    var n = Math.floor(RV.shown);
    p(RV.full.slice(0, n));
    return true;
  }
  function rvLoop() {
    RV.timer = 0;
    var now = (window.performance && performance.now) ? performance.now() : Date.now();
    var dt = Math.min(140, RV.last ? now - RV.last : 60);
    RV.last = now;
    if (RV.shown >= RV.full.length) { rvDone(); return; }
    var s = st();
    var L = audioLevel();
    var perSec = 26;                       /* 기본 읽기 속도(초당 글자) */
    if (RV.dur > 0) {
      /* ══ v589(#84624) — 실제 음성 길이(초) 대 글자 수로 1:1 맞춤 ══
         경과시간 / 전체 길이 비율만큼만 글자를 내보내 음성이 끝날 때 자막도 끝난다.
         말이 예상보다 길게 이어지면(느린 TTS) 남은 시간을 늘려 잡아 또 어긋나지 않게 한다. */
      var el = now - RV.at;
      if ((s === 'answer' || s === 'speak') && el > RV.dur && L.v > 0.03) {
        RV.dur = el + Math.max(400, (RV.full.length - RV.shown) * 1000 / 6);
      }
      if (L.live && L.v <= 0.02) {
        RV.quiet += dt;
        if (RV.quiet > 700 && (s === 'answer' || s === 'speak')) {   /* 말이 먼저 끝났으면 남은 글자는 마저 빠르게 */
          RV.shown += 60 * (dt / 1000);
        }
      } else {
        RV.quiet = 0;
        var target = RV.full.length * Math.min(1, el / RV.dur);
        /* 소리 크기를 재지 못하는 브라우저·경로에서는 예상보다 오래 끌지 않는다(음성 끝난 뒤 자막만 남는 일 방지) */
        if (!L.live && el > RV.dur * 1.45) target = RV.full.length;
        if (target > RV.shown) RV.shown = target;
      }
      if (s !== 'answer' && s !== 'speak' && RV.shown < RV.full.length) RV.shown += 60 * (dt / 1000);
    } else if (s === 'answer' || s === 'speak') {
      perSec = L.live ? (L.v > 0.04 ? 16 + L.v * 74 : 5) : 22;
      RV.shown += perSec * (dt / 1000);
    } else {
      perSec = 60;                         /* 말이 끝났으면 남은 글자는 빠르게 채운다 */
      RV.shown += perSec * (dt / 1000);
    }
    if (RV.shown > RV.full.length) RV.shown = RV.full.length;
    rvPick();
    RV.timer = setTimeout(rvLoop, 55);
  }
  function rvDone() {
    RV.shown = RV.full.length;
    rvPick();
    try { if (RV.full && typeof window.rkVsSuggest === 'function') window.rkVsSuggest(RV.full); } catch (e0) {}
    RV.full = ''; RV.shown = 0; RV.timer = 0; RV.last = 0; RV.dur = 0; RV.at = 0; RV.quiet = 0;
  }
  /* v589(#84624) — 실제 오디오 길이(ms)를 아는 경로(TTS 파일 등)가 알려 주면 그 길이에 정확히 맞춘다 */
  window.rkV589SubSync = function (ms) {
    try {
      var v = Math.round(Number(ms) || 0);
      if (v <= 0) return false;
      RV.dur = Math.max(300, v);
      RV.at = (window.performance && performance.now) ? performance.now() : Date.now();
      RV.quiet = 0;
      return true;
    } catch (e) { return false; }
  };
  function rvSet(body) {
    body = String(body == null ? '' : body);
    var head = function (t) { return String(t).replace(/\s+/g, '').slice(0, 10); };
    var fresh = !RV.full || (head(body) !== head(RV.full) && body.indexOf(RV.full.slice(0, Math.min(12, RV.full.length))) !== 0 && RV.full.indexOf(body.slice(0, Math.min(12, body.length))) !== 0);
    if (fresh) {
      RV.shown = 0; RV.last = 0; RV.quiet = 0;
      /* 글자 수 × 한 글자당 평균 발음 시간(약 167ms = 초당 6자)으로 전체 길이를 먼저 잡는다.
         실제 음성이 더 길면 위 rvLoop 가 끝까지 늘려 잡고, 짧으면 남은 글자를 마저 채운다. */
      var hint = 0;
      try { hint = (window.__rkVsDurHint > 0) ? window.__rkVsDurHint : 0; window.__rkVsDurHint = 0; } catch (eH) {}
      RV.dur = hint > 0 ? hint : Math.max(900, Math.round(body.length * 158));
      RV.at = (window.performance && performance.now) ? performance.now() : Date.now();
    } else {
      /* 글자가 이어 붙는 중 — 전체 길이도 같이 늘려 잡는다(자막이 음성보다 앞서지 않게) */
      RV.dur = Math.max(RV.dur, Math.round(body.length * 158));
    }
    RV.full = body;
    if (RV.shown > body.length) RV.shown = body.length;
    if (!RV.timer) RV.timer = setTimeout(rvLoop, 40);
  }
  var _sub = window.rkVsSub;
  if (typeof _sub === 'function') {
    window.rkVsSub = function (txt) {
      var s = String(txt == null ? '' : txt);
      if (/^\s*\[ai\]/.test(s)) {
        var body = s.replace(/^\s*\[ai\]\s*/, '');
        if (!body) return _sub.call(this, txt);
        try {
          if (st() !== 'answer' && st() !== 'speak') { if (typeof window.rkVsSet === 'function') window.rkVsSet('answer'); }
          if (typeof window.rkVsHideActs === 'function') window.rkVsHideActs();
          try { var hi = vsBox(); if (hi) hi.classList.add('vs-hi-off'); } catch (eHi) {}
        } catch (e0) {}
        rvSet(body);
        return;
      }
      if (/^\s*\[(?:mic|me|wait|idle)\b/.test(s) || /^\s*\[mic\]/.test(s)) {
        /* 내 말·대기로 넘어가면 남은 자막은 바로 다 보여 준다 */
        if (RV.full && RV.shown < RV.full.length) { RV.shown = RV.full.length; rvPick(); }
      }
      if (/^\s*\[ai\]/.test(s)) { }
      return _sub.call(this, txt);
    };
  }
  /* 말하기가 끝나면(자막 done) 남은 글자를 즉시 채운다 */
  var _speak = window.rkVsSpeak;
  if (typeof _speak === 'function') {
    window.rkVsSpeak = function (on) {
      var r = _speak.apply(this, arguments);
      try { if (on === false && RV.full && RV.shown < RV.full.length) { RV.shown = RV.full.length * 0.96; } } catch (e0) {}
      return r;
    };
  }
  try {
    var b1 = vsBox();
    if (b1) {
      new MutationObserver(function () {
        var s = st();
        if ((s === 'listen' || s === 'idle' || s === 'hear') && RV.full && RV.shown < RV.full.length) {
          RV.shown = Math.max(RV.shown, RV.full.length - 30);
        }
      }).observe(b1, { attributes: true, attributeFilter: ['data-st'] });
    }
  } catch (eM2) {}

  /* 처음 한 번 자리 잡기 */
  try {
    paintMouthPlace('greet');
    var pre = { greet: 'assets/rekki-mascot/rekki_hair_official.webp?v=600', listen: 'assets/rekki-mascot/rekki_hair_official.webp?v=600', talk: 'assets/rekki-mascot/rekki_hair_official.webp?v=786' };
    Object.keys(pre).forEach(function (k) { var im = new Image(); im.src = pre[k]; });
  } catch (eIn) {}
  try { window.rkMouthPlace = paintMouthPlace; } catch (eW) {}
})();