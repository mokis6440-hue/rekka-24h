/*! rk-home103.js — 103번 홈 하단 3버튼(로컬 미리보기 전용 · 커밋·배포 전 아님)

   홈 큰화면(html[data-rko="home"].rko-home-full) 맨 아래 상자의 새 3버튼을
   «원래 있던 버튼 그대로» 눌러 준다 — 기능 복제 없음.
     · [말로 다 한다] (#rk103Talk) → #contBtn.click()   (연속 대화 = 말로 다 한다 방)
     · [카메라]       (#rk103Cam)  → #photoBtn.click()  (LIVE · 만능 카메라)
     · [레키톡]       (#rk103Rekki)→ #rk860vRekki.click() (레키 톡대화 = 톡방 열림)

   「말로 다 한다」 안 원형 레키 배지(#rk103Badge):
     assets/rekki-mascot/rekki_hair_official.webp 폴백 + assets/rekki-mascot/01_wave_greet.webm 알파 영상.
     VP9 알파가 실제로 투명한 브라우저일 때만(is-vok) 영상을 보이고
     아니면 PNG 폴백 유지 — rk-v860w.js 와 같은 알파 검사.
   검증용: window.__rk103.state()
*/
(function () {
  'use strict';
  if (window.__rk103 && window.__rk103.ver === '103') return;
  var VER = '103';
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function now() { return Date.now(); }
  function reduced() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }

  var S = { talks: 0, cams: 0, rekkis: 0, last: null, fallbacks: 0, badgeTries: 0, badgeVok: false };
  function log(what, extra) {
    S.last = { what: what, at: now() };
    try { if (extra) { for (var k in extra) S.last[k] = extra[k]; } } catch (e) {}
  }

  /* ── 새 3버튼 → 원래 버튼 클릭 ──────────────────────────────────────────── */
  function press(sel, key, label) {
    var el = id(sel);
    if (!el) return false;
    try { el.click(); } catch (e) { return false; }
    if (key) S[key]++;
    log(label || key || sel, { sel: sel });
    return true;
  }

  function bind() {
    var t = id('rk103Talk');
    if (t && !t.__rk103b) {
      t.__rk103b = 1;
      t.addEventListener('click', function (e) {
        try { e.preventDefault(); } catch (e0) {}
        press('contBtn', 'talks', 'talk');
      });
    }
    var c = id('rk103Cam');
    if (c && !c.__rk103b) {
      c.__rk103b = 1;
      c.addEventListener('click', function (e) {
        try { e.preventDefault(); } catch (e0) {}
        press('photoBtn', 'cams', 'cam');
      });
    }
    var r = id('rk103Rekki');
    if (r && !r.__rk103b) {
      r.__rk103b = 1;
      r.addEventListener('click', function (e) {
        try { e.preventDefault(); } catch (e0) {}
        var ok = press('rk860vRekki', null, 'rekki');
        if (!ok) {
          /* 아직 원형 레키 버튼이 없으면 같은 함수를 직접 */
          try {
            if (window.__rk860v && typeof window.__rk860v.openTalk === 'function') { window.__rk860v.openTalk(); ok = true; }
            else if (window.__rk843 && typeof window.__rk843.homeToTalk === 'function') { ok = !!window.__rk843.homeToTalk('rekki'); }
            else if (window.__rk816o && typeof window.__rk816o.openChat === 'function') { window.__rk816o.openChat(); ok = true; }
          } catch (e1) {}
          if (!ok) { S.fallbacks++; log('rekki-fallback', { ok: false }); return; }
        }
        S.rekkis++;
      });
    }
  }

  /* ── 원형 레키 배지 — 알파 영상 재생/폴백 ───────────────────────────────── */
  function alphaOk(v) {
    try {
      var vw = v.videoWidth | 0, vh = v.videoHeight | 0;
      if (!vw || !vh) return false;
      var c = document.createElement('canvas'); c.width = 24; c.height = 24;
      var x = c.getContext('2d', { willReadFrequently: true });
      if (!x) return false;
      x.clearRect(0, 0, 24, 24);
      x.drawImage(v, 0, 0, 24, 24);
      var d = x.getImageData(0, 0, 1, 1).data, d2 = x.getImageData(23, 23, 1, 1).data,
          d3 = x.getImageData(23, 0, 1, 1).data, d4 = x.getImageData(0, 23, 1, 1).data;
      var a = Math.max(d[3], d2[3], d3[3], d4[3]);
      return a <= 16;
    } catch (e) { return false; }
  }
  function tryPlay(v) { try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }

  function badgeInit() {
    var b = id('rk103Badge'); if (!b || b.__rk103b) return;
    b.__rk103b = 1;
    var v = b.querySelector('.rk103-badge-vid');
    if (!v) return;
    function check() {
      if (reduced()) { b.classList.remove('is-vok'); return; }
      if (b.classList.contains('is-vok')) return;
      if (v.readyState < 2) return;
      S.badgeTries++;
      if (alphaOk(v)) { b.classList.add('is-vok'); S.badgeVok = true; tryPlay(v); }
    }
    v.addEventListener('loadeddata', check);
    v.addEventListener('playing', check);
    v.addEventListener('canplay', check);
    v.addEventListener('error', function () { b.classList.remove('is-vok'); S.badgeVok = false; }, true);
    tryPlay(v);
    var tries = 0;
    var tm = setInterval(function () {
      tries++; check();
      if (b.classList.contains('is-vok') || tries > 40) clearInterval(tm);
    }, 150);
    /* 영상이 멈춰 있으면 가끔 다시 재생 시도 */
    setInterval(function () {
      if (!b.classList.contains('is-vok')) return;
      if (v.paused) tryPlay(v);
    }, 2500);
  }

  function init() { bind(); badgeInit(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rk103 = {
    ver: VER,
    state: function () {
      var b = id('rk103Badge'), v = b ? b.querySelector('.rk103-badge-vid') : null, fb = b ? b.querySelector('.rk103-badge-fb') : null;
      var t = id('rk103Talk'), c = id('rk103Cam'), r = id('rk103Rekki');
      function R(el) { if (!el) return null; var x = el.getBoundingClientRect(); return [Math.round(x.left), Math.round(x.top), Math.round(x.width), Math.round(x.height)]; }
      return {
        ver: VER, talks: S.talks, cams: S.cams, rekkis: S.rekkis, last: S.last, fallbacks: S.fallbacks,
        badge: !!b, badgeVok: !!(b && b.classList.contains('is-vok')), badgeTries: S.badgeTries,
        vidReady: v ? v.readyState : -1, vidPaused: v ? v.paused : null, vidW: v ? v.videoWidth : 0, vidH: v ? v.videoHeight : 0,
        fbSrc: fb ? fb.getAttribute('src') : null,
        rects: { talk: R(t), cam: R(c), rekki: R(r), badge: R(b) },
        homeFull: document.documentElement.classList.contains('rko-home-full')
      };
    }
  };
})();
