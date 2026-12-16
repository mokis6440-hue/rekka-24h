/* ══════════════════════════════════════════════════════════════════════════
   v686 (#104572 · #104653) — 🌙 야간 전용 「레키 경광등 · 쌍라이트 · 뾱뾱」
     · 밤(야간모드)에만 동작한다.
     · 고객이 아무 말 없이 조용할 때(대기·듣기·알아듣기) 12~21초 사이 간헐적으로
       전조등을 두 번 번쩍(쌍라이트)이고 아주 작은 「뾱뾱」 두 소리를 낸다.
     · 회의 모드·음소거(볼륨 0)면 소리는 내지 않는다(불빛은 그대로).
     · 레키가 말하는 동안에는 불빛만 반짝이고(경광등은 CSS), 뾱뾱은 울리지 않는다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkn686) return;
  window.__rkn686 = 1;

  var AC = null, nextAt = 0, timer = null;

  function room() { return document.getElementById('rk-vs'); }
  function night() {
    var g = room();
    return !!(g && !g.hidden && g.getAttribute('data-part') === 'night');
  }
  function quiet() {
    try {
      var m = document.getElementById('vs-meet-btn');
      if (m && m.getAttribute('data-on') === '1') return true;
      var b = document.body;
      if (b && (b.classList.contains('rk-meet-on') || b.classList.contains('vs-meet-on'))) return true;
      if (typeof window.rkVoiceMuted === 'function' && window.rkVoiceMuted()) return true;
      if (typeof window.rkGetVoiceVol === 'function' && Number(window.rkGetVoiceVol()) <= 0) return true;
    } catch (e) {}
    return false;
  }
  function restful() {
    var g = room();
    if (!g) return false;
    var st = g.getAttribute('data-st') || 'idle';
    return st === 'idle' || st === 'listen' || st === 'hear' || st === 'think';
  }
  function ctx() {
    if (AC) return AC;
    try {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      AC = new C();
    } catch (e) { AC = null; }
    return AC;
  }
  /* 아주 작은 두 음 — 부드러운 사인파, 살짝 올라가는 「뾱 · 뾱」 */
  function beep() {
    if (quiet()) return;
    var ac = ctx();
    if (!ac) return;
    try { if (ac.state === 'suspended') ac.resume(); } catch (e) {}
    try {
      var t0 = ac.currentTime + 0.02;
      var notes = [[784, 0.00], [988, 0.17]];
      for (var i = 0; i < notes.length; i++) {
        var f = notes[i][0], d = notes[i][1];
        var o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f, t0 + d);
        o.frequency.exponentialRampToValueAtTime(f * 1.05, t0 + d + 0.09);
        g.gain.setValueAtTime(0.0001, t0 + d);
        g.gain.exponentialRampToValueAtTime(0.045, t0 + d + 0.018);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.13);
        o.connect(g);
        g.connect(ac.destination);
        o.start(t0 + d);
        o.stop(t0 + d + 0.15);
      }
    } catch (e) {}
  }
  function beam() {
    var hero = document.getElementById('vs-hero-in');
    if (!hero) return;
    try { hero.classList.remove('rk-hi-beam'); void hero.offsetWidth; } catch (e) {}
    hero.classList.add('rk-hi-beam');
    setTimeout(function () { try { hero.classList.remove('rk-hi-beam'); } catch (e) {} }, 2100);
  }
  function schedule() {
    nextAt = Date.now() + 12000 + Math.floor(Math.random() * 9000);
  }
  function tick() {
    var g = room();
    if (g) {
      /* 대화방 뼈대(#rk-vs-nav)도 같은 밤 톤을 쓰도록 시각 표시를 함께 맞춘다 */
      var part = g.getAttribute('data-part') || 'day';
      var nav = document.getElementById('rk-vs-nav');
      if (nav && nav.getAttribute('data-part') !== part) nav.setAttribute('data-part', part);
    }
    if (!night() || !restful()) return;
    if (!nextAt) { schedule(); return; }
    if (Date.now() < nextAt) return;
    schedule();
    beam();
    beep();
  }
  function loop() {
    if (timer) clearInterval(timer);
    schedule();
    timer = setInterval(tick, 2000);
    setTimeout(tick, 6000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', loop);
  else loop();
  ['pointerdown', 'touchstart', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, function () {
      var ac = ctx();
      if (ac && ac.state === 'suspended') { try { ac.resume(); } catch (e) {} }
    }, { passive: true });
  });
})();
