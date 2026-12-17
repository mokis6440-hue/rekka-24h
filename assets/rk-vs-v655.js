/* ══════════════════════════════════════════════════════════════════════════
   v655 (사장님 긴급 제보) — 레키 상담방(#rk-vs)이 열리면
     ① 레키가 먼저 인사·안내를 말하고 ② 말이 끝나면 저절로 듣기(마이크)로 넘어간다
     ③ 1 말하기 / 2 듣기 / 3 확인 — 글씨가 아니라 '진짜 누를 수 있는 단추'로 만든다
        · 1 말하기 = 마이크 켜기(다시 누르면 끄기)
        · 2 듣기   = 레키의 마지막 답변을 다시 읽어 준다
        · 3 확인   = 알아들은 내 말을 확인하고 글로도 적을 수 있게 입력칸으로
     ④ 마이크가 2.5초 안에 안 열리면 한 번 더 시도하고, 화면에 이유를 적어 준다
   · 이모지 금지 — 그림문자 없이 SVG/도형만.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkVoice655) return;
  window.__rkVoice655 = 1;

  var GREET = '안녕하세요, 24시 레키입니다! \'견인비 얼마야\', \'내 차 좀 봐 줘\', \'지금 내 위치\'처럼 편하게 말하시면 화면도 바로 띄워 드릴게요.';
  var greeted = 0, greetT = 0, wired = 0;

  function $(id) { return document.getElementById(id); }
  function vsBox() { return $('rk-vs'); }
  function openNow() { var v = vsBox(); return !!(v && !v.hidden); }
  function liveNow() {
    try {
      if (typeof rkRtActive !== 'undefined' && rkRtActive) return true;
      if (typeof listening !== 'undefined' && listening) return true;
      if (typeof rkRtConnecting !== 'undefined' && rkRtConnecting) return true;
    } catch (e) {}
    return false;
  }
  function speakingNow() {
    try { return !!(window.speechSynthesis && window.speechSynthesis.speaking); } catch (e) { return false; }
  }
  function tip(t) {
    try { var el = $('vs-tip'); if (el) el.textContent = t; } catch (e) {}
  }

  /* ── ① 마이크 켜기 — 앱이 쓰는 길 그대로 부른다 ───────────────────────── */
  function micOn(force) {
    /* v785 — 다시 연결하는 중에는 새 세션을 열지 않는다(상태가 '듣기'로 튀던 원인) */
    try { if (window._rkLinking) return true; } catch (eLk) {}
    if (liveNow() && !force) return true;
    try {
      if (typeof window.rkVsMicTap === 'function') { window.rkVsMicTap(); return true; }
    } catch (e) {}
    try {
      if (typeof window.rkRtStart === 'function') { window.rkRtStart(); return true; }
    } catch (e1) {}
    try {
      if (typeof window.rkModeStartVoice === 'function') { window.rkModeStartVoice(); return true; }
    } catch (e2) {}
    try {
      if (typeof window.startListening === 'function') { window.startListening(); return true; }
    } catch (e3) {}
    tip('마이크를 열지 못했습니다 — 폰 설정에서 마이크를 허용해 주세요');
    return false;
  }

  /* 마이크가 실제로 열렸는지 2.5초 살펴보고, 안 열렸으면 한 번 더 */
  function watchMic(tries) {
    var n = tries || 0;
    setTimeout(function () {
      if (!openNow()) return;
      if (liveNow()) return;
      if (n === 0) { micOn(true); watchMic(1); return; }
      tip('마이크가 아직 안 열렸습니다 — [터치해서 말하기]를 한 번 눌러 주세요');
    }, 2500);
  }

  /* ── ② 인사 → 저절로 듣기 ─────────────────────────────────────────────── */
  function greet() {
    if (!openNow()) return;
    if (liveNow()) { wire(); return; }
    if (greeting()) return;
    greeted = 1;
    try {
      if (typeof window.rkVsSpeak === 'function') window.rkVsSpeak(GREET);
      else if (typeof window.say === 'function') window.say(GREET);
      else if (typeof window.speak === 'function') window.speak(GREET);
    } catch (e) {}
    /* 말이 끝나기를 기다렸다가(최대 6초) 마이크를 켠다 */
    var started = 0;
    clearInterval(greetT);
    greetT = setInterval(function () {
      started += 400;
      if (!openNow()) { clearInterval(greetT); greetT = 0; return; }
      if (liveNow()) { clearInterval(greetT); greetT = 0; return; }
      if (started >= 1200 && !speakingNow()) {
        clearInterval(greetT); greetT = 0;
        micOn(false);
        watchMic(0);
        return;
      }
      if (started >= 6000) {
        clearInterval(greetT); greetT = 0;
        micOn(false);
        watchMic(0);
      }
    }, 400);
  }
  function greeting() { return !!greetT; }

  /* ── ③ 1 말하기 · 2 듣기 · 3 확인 — 누를 수 있는 단추로 ─────────────────── */
  function lastAnswer() {
    try {
      var body = $('vt-body');
      if (!body) return '';
      var bubs = body.querySelectorAll('.vt-bub.ai');
      if (!bubs.length) return '';
      return String(bubs[bubs.length - 1].textContent || '').replace(/\s+/g, ' ').trim();
    } catch (e) { return ''; }
  }
  function heardNow() {
    try {
      var h = $('vs-heard');
      return h ? String(h.textContent || '').replace(/\s+/g, ' ').trim() : '';
    } catch (e) { return ''; }
  }
  function wire() {
    var box = document.querySelector('#rk-vs .vt-steps');
    if (!box) return;
    var s1 = $('vt-s1'), s2 = $('vt-s2'), s3 = $('vt-s3');
    if (!s1 || !s2 || !s3) return;
    if (!wired) {
      wired = 1;
      [[s1, '1 말하기 — 마이크 켜기'], [s2, '2 듣기 — 레키 답변 다시 읽기'], [s3, '3 확인 — 알아들은 말 확인하고 글로 적기']]
        .forEach(function (p) {
          p[0].setAttribute('role', 'button');
          p[0].setAttribute('tabindex', '0');
          p[0].setAttribute('aria-label', p[1]);
          p[0].setAttribute('title', p[1]);
          p[0].addEventListener('keydown', function (ev) {
            if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); p[0].click(); }
          });
        });
      s1.addEventListener('click', function () {
        if (liveNow()) {
          try { if (typeof window.rkVsMicTap === 'function') window.rkVsMicTap(); } catch (e) {}
          return;
        }
        var ok = micOn(false);
        if (ok) watchMic(0);
        else tip('마이크를 열지 못했습니다 — 폰 설정에서 마이크를 허용해 주세요');
      });
      s2.addEventListener('click', function () {
        var t = lastAnswer();
        if (!t) { tip('아직 레키가 한 말이 없습니다 — 먼저 말을 걸어 주세요'); return; }
        try { if (typeof window.rkVsSpeak === 'function') window.rkVsSpeak(t); } catch (e) {}
      });
      s3.addEventListener('click', function () {
        var h = heardNow();
        var inp = $('vt-in');
        if (inp) {
          try { if (h && !inp.value) inp.value = h; inp.focus(); } catch (e) {}
        }
        tip(h ? ('알아들은 말: ' + h) : '글로 적어 [보내기]를 눌러도 됩니다');
      });
    }
  }

  /* ── 창이 열리고 닫힐 때 ─────────────────────────────────────────────── */
  function onOpen() {
    greeted = 0;
    wire();
    setTimeout(wire, 700);
    setTimeout(greet, 650);
  }
  function onClose() {
    clearInterval(greetT); greetT = 0;
    greeted = 0; wired = 0;
  }

  var prevOpen = window.rkVsOpen;
  if (typeof prevOpen === 'function') {
    window.rkVsOpen = function () {
      var r = prevOpen.apply(this, arguments);
      try { setTimeout(onOpen, 520); } catch (e) {}
      return r;
    };
  }
  try {
    var v = vsBox();
    if (v) {
      new MutationObserver(function () {
        if (!v.hidden && v.classList.contains('on')) onOpen(); else onClose();
      }).observe(v, { attributes: true, attributeFilter: ['hidden', 'class'] });
    }
  } catch (e) {}

  /* 세금계산서·상담방 밖에서 불러도 쓰게 */
  window.rkGreetLekki = greet;
  window.rkMicOnLekki = micOn;
})();
