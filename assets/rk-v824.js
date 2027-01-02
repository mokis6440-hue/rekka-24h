/*! rk-v824.js — v824 잔존 유효 기능만 유지 (옛 음성방 #rk816lRoom 레키·플로팅 톡 마이크·오로라 레이어 제거 — 2027-01-02 정리)
   ┌ ④ 실행 알림음 — window.rk824Beep('start'|'stop') · Web Audio 합성(외부 음원 0) · 막히면 조용히 스킵
   ├ 노래방 보강 — 가사 없는 곡이면 반주 영상으로 즉시 전환
   └ 도로 CCTV ‹ › 화살표 탭 보강 · «‹ 좌우 스와이프 ›» 힌트 */
(function () {
  'use strict';
  if (window.__rk824) return;
  var V = '824';
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function now() { return Date.now(); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function log(k, v) { try { window['__rk824' + k] = v; } catch (e) {} }
  function talk() { try { return window.__talk || null; } catch (e) { return null; } }
  function tstate() { try { var t = talk(); return (t && t.state) || {}; } catch (e) { return {}; } }

  /* ══════════════════════════════════════════════════════════════════════════
     ④ 실행 알림음 — Web Audio 합성 비프 (외부 음원 0 · 클릭 이벤트 안에서 재생)
     ══════════════════════════════════════════════════════════════════════════ */
  var AC = null;
  function audioCtx() {
    try {
      if (!AC) {
        var C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        AC = new C();
      }
      if (AC.state === 'suspended') { try { var pr = AC.resume(); if (pr && pr['catch']) pr['catch'](function () {}); } catch (e0) {} }
      return AC;
    } catch (e1) { return null; }
  }
  function beep(kind) {
    kind = kind || 'start';
    try {
      if (window.__rk824NoBeep) { log('BeepSkip', { kind: kind, why: 'muted-flag', at: now() }); return false; }
      var ctx = audioCtx();
      if (!ctx) { log('BeepSkip', { kind: kind, why: 'no-audiocontext', at: now() }); return false; }
      var t = ctx.currentTime + 0.01;
      function tone(f, t0, dur, type, gain) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(gain || 0.1, t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g); g.connect(ctx.destination);
        o.start(t0); o.stop(t0 + dur + 0.03);
      }
      if (kind === 'stop') {          /* 정지: 짧은 하강 톤 */
        tone(784, t, 0.11, 'sine', 0.085);
        tone(523, t + 0.09, 0.16, 'sine', 0.075);
      } else if (kind === 'live') {   /* LIVE 시작: 밝은 두 음 상승 */
        tone(880, t, 0.09, 'sine', 0.09);
        tone(1318, t + 0.08, 0.12, 'sine', 0.09);
      } else {                        /* 시작: 짧고 깔끔한 두 음 */
        tone(659, t, 0.09, 'sine', 0.09);
        tone(988, t + 0.085, 0.13, 'sine', 0.09);
      }
      var lg = window.__rk824BeepLog = window.__rk824BeepLog || [];
      lg.push({ kind: kind, at: now(), state: ctx.state });
      if (lg.length > 20) lg.splice(0, lg.length - 20);
      return true;
    } catch (e2) { log('BeepSkip', { kind: kind, why: 'error', at: now() }); return false; }
  }
  window.rk824Beep = beep;

  /* ══ 노래방 보강 (#166071) — 가사 없는 곡인데 «가사 무대»가 떠 있으면 반주 영상으로 즉시 전환 ══ */
  var KARA = { key: '', at: 0 };
  function syncKara() {
    try {
      if (!document.body || !document.body.classList.contains('rk-lyr796')) return;
      var box = id('rkk-lyr796'); if (!box || box.hidden) return;
      var none = id('rkl796-none');
      var body = box.querySelector('.rkl796-body');
      var noLyr = !!(none && !none.hidden) || !!(body && body.hidden);
      if (!noLyr) return;
      var song = id('rkl796-song'); var key = song ? String(song.textContent || '') : '';
      if (KARA.key === key && now() - KARA.at < 4000) return;
      KARA.key = key; KARA.at = now();
      var b = id('rkl796-vid2') || id('rkl796-vid');
      if (b) { try { b.click(); } catch (e0) {} }
      try { window.__rk824KaraAutoVid = { key: key, at: now() }; } catch (e1) {}
    } catch (e) {}
  }

  /* ══ 스와이프 보강 (#166130) — 도로 CCTV ‹ › 화살표 탭 가능 · CCTV 4+1 «‹ 좌우 스와이프 ›» 힌트 ══ */
  var SWK = { downT: 0, edgeN: 0 };
  function bindEdgeArrows() {
    ['edgeHoldL', 'edgeHoldR'].forEach(function (idn) {
      var el = id(idn); if (!el || el.__rk824) return;
      el.__rk824 = 1; el.setAttribute('aria-hidden', 'false');
      el.addEventListener('pointerdown', function () { SWK.downT = now(); }, true);
      el.addEventListener('click', function (e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        if (SWK.downT && now() - SWK.downT > 320) { SWK.downT = 0; return; }   /* 0.35초 꾹 누르기는 talk-mode 가 이미 처리 */
        SWK.downT = 0;
        var t = talk(); if (!t || typeof t.handleSwipe !== 'function') return;
        var dir = idn === 'edgeHoldL' ? 'right' : 'left';
        try { t.handleSwipe(dir); } catch (e1) {}
        SWK.edgeN++;
        try { window.__rk824EdgeClick = { side: idn, dir: dir, at: now(), n: SWK.edgeN }; } catch (e2) {}
      }, false);
    });
  }
  function ensureSwhint() {
    try {
      var sheet = id('cctv-sheet');
      var sheetVis = false;
      if (sheet && !sheet.hidden) { var scs = getComputedStyle(sheet); var sbr = sheet.getBoundingClientRect(); sheetVis = scs.display !== 'none' && scs.visibility !== 'hidden' && sbr.width > 100 && sbr.height > 100; }
      var view = String(tstate().view || '');
      var feat = /^(cctv|route|fee|youtube|naver)$/.test(view);
      var ch = id('rk824CctvHint');
      if (sheetVis) {
        if (!ch) {
          ch = document.createElement('div'); ch.id = 'rk824CctvHint'; ch.className = 'rk824-swhint rk824-swhint-sheet';
          ch.setAttribute('aria-hidden', 'true'); ch.textContent = '‹ 좌우 스와이프 ›';
          sheet.appendChild(ch);
        }
      } else if (ch) { try { ch.parentNode.removeChild(ch); } catch (e0) {} }
      var vh = id('rk824ViewHint');
      if (feat && !sheetVis) {
        var host = q('.tr-root');
        if (host && !vh) {
          vh = document.createElement('div'); vh.id = 'rk824ViewHint'; vh.className = 'rk824-swhint rk824-swhint-view';
          vh.setAttribute('aria-hidden', 'true'); vh.textContent = '‹ 좌우 스와이프 ›';
          host.appendChild(vh);
        }
        if (vh) { vh.hidden = !(view === 'cctv'); }
      } else if (vh && vh.parentNode) { try { vh.parentNode.removeChild(vh); } catch (e1) {} }
    } catch (e2) {}
  }

  function tick() {
    try { syncKara(); bindEdgeArrows(); ensureSwhint(); } catch (e0) {}
  }

  function init() {
    tick();
    setInterval(tick, 140);
    window.addEventListener('load', tick);
  }

  window.__rk824 = {
    ver: V,
    beep: beep,
    state: function () { return { ver: V, beepLog: window.__rk824BeepLog || [] }; }
  };
  log('Ready', { ver: V, at: now() });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
