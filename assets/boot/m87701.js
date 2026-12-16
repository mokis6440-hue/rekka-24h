/* m87701 — index.html L87701 에서 분리 (v621) */
(function () {
  'use strict';
  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  var EYE = {
    greet:  { l: [38.5, 37.6], r: [49.0, 34.3], rx: 6.4, ry: 6.6 },
    listen: { l: [44.4, 31.9], r: [59.0, 29.8], rx: 7.8, ry: 8.2 },
    talk:   { l: [45.9, 30.6], r: [58.4, 33.5], rx: 6.4, ry: 6.6 }
  };
  function laceFace(key) {
    var face = $('vs-face');
    var e = EYE[key] || EYE.greet;
    if (!face) return;
    face.style.setProperty('--elx', e.l[0] + '%'); face.style.setProperty('--ely', e.l[1] + '%');
    face.style.setProperty('--erx2x', e.r[0] + '%'); face.style.setProperty('--erx2y', e.r[1] + '%');
    face.style.setProperty('--erx', e.rx + '%'); face.style.setProperty('--ery', e.ry + '%');
  }
  var _hero = window.rkVsHeroImg;
  if (typeof _hero === 'function') {
    window.rkVsHeroImg = function (s) {
      var r = _hero.apply(this, arguments);
      try { laceFace((typeof window.rkVsFaceKey === 'function') ? window.rkVsFaceKey(s) : 'greet'); } catch (e0) {}
      return r;
    };
  }
  function wow() {
    var box = $('rk-vs');
    if (!box || box.hidden) return;
    var els = [$('vs-eye-wow-l'), $('vs-eye-wow-r')];
    for (var i = 0; i < els.length; i++) {
      if (!els[i]) continue;
      els[i].classList.remove('wow');
      void els[i].offsetWidth;
      els[i].classList.add('wow');
      (function (el) { setTimeout(function () { try { el.classList.remove('wow'); } catch (e) {} }, 1150); })(els[i]);
    }
  }
  function smirk() {
    var b = $('vs-breathe'), box = $('rk-vs');
    if (!b || !box || box.hidden) return;
    if (box.getAttribute('data-st') !== 'idle' && box.getAttribute('data-st') !== 'listen') return;
    b.classList.remove('smirk');
    void b.offsetWidth;
    b.classList.add('smirk');
    setTimeout(function () { try { b.classList.remove('smirk'); } catch (e) {} }, 1700);
  }
  function wiggle() {
    var hero = $('vs-hero-in'), box = $('rk-vs');
    if (!hero || !box || box.hidden) return;
    /* 다른 무작위 모션이 도는 중이면 양보한다(두 애니메이션이 겹치면 딱딱해진다) */
    var cls = hero.className || '';
    if (/mo-(tilt|hop|swing|rumble|shiver|peek|wiggle)/.test(cls)) return;
    hero.classList.add('mo-wiggle');
    setTimeout(function () { try { hero.classList.remove('mo-wiggle'); } catch (e) {} }, 1560);
  }
  function loop() {
    var d1 = 9000 + Math.random() * 7000;
    var d2 = 11000 + Math.random() * 9000;
    var d3 = 15000 + Math.random() * 12000;
    setTimeout(function () { wow(); loop3(); }, d1);
    setTimeout(function () { smirk(); }, d2);
    setTimeout(function () { wiggle(); }, d3);
    function loop3() {}
  }
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', laceFaceStart);
    else laceFaceStart();
    function laceFaceStart() { try { laceFace('greet'); } catch (e) {} loop(); }
  } catch (e0) {}
  window.rkFaceWow = wow;
  window.rkFaceSmirk = smirk;
  window.rkFaceWiggle = wiggle;
  /* 듣기로 넘어가거나 질문을 알아들었을 때 — 눈이 한 번 번쩍 */
  var _set = window.rkVsSet;
  if (typeof _set === 'function') {
    window.rkVsSet = function (s) {
      var r = _set.apply(this, arguments);
      try { if (s === 'hear' || s === 'think') setTimeout(wow, 160); } catch (e1) {}
      return r;
    };
  }
})();