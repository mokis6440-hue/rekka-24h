/*! rk-v899-fixes.js — v899 묶음 실동작
 *  ────────────────────────────────────────────────────────────────────────────
 *  C) 홈 전용 «⇄ 순서 바꾸기» 배지(#rk860zOrderBtn) — 홈 루트 카드 뷰가 아닐 때
 *     (음성 화면 rk104-on · 레키로드뷰 rk872-on · 보관함/내 정보 rk101-screen-open ·
 *      레키톡 rk71-min · 그 밖의 data-rko≠home · rko-home-full 아님) 는 무조건 display:none.
 *     → CSS(rk-v899-fixes.css §C)와 같은 규칙을 JS 로도 한 겹 더 잠근다(틱 160ms 경쟁 방어).
 *  검증 API: window.__rk899 = { version, state() }
 *  ──────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk899 && window.__rk899.version === '899') return;
  var H = document.documentElement;
  var S = { ticks: 0, hiddenByGuard: 0, last: null };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function blocked() {
    try {
      if (H.classList.contains('rk104-on')) return 'rk104';
      if (H.classList.contains('rk872-on')) return 'rk872';
      if (H.classList.contains('rk101-screen-open')) return 'rk101';
      if (H.classList.contains('rk71-min')) return 'rk71-min';
      if (H.classList.contains('rk876-on')) return 'rk876';
      if (H.getAttribute('data-rko') !== 'home') return 'rko';
      if (!H.classList.contains('rko-home-full')) return 'not-full';
      var tr = id('talkRoot');
      if (tr && tr.classList.contains('is-cont')) return 'cont';
    } catch (e0) {}
    return '';
  }

  function tick() {
    S.ticks++;
    var btn = id('rk860zOrderBtn');
    if (!btn) return;
    var why = blocked();
    if (why) {
      S.hiddenByGuard++;
      if (btn.style.getPropertyValue('display') !== 'none') {
        try { btn.style.setProperty('display', 'none', 'important'); } catch (e1) {}
      }
    } else if (btn.style.getPropertyValue('display') === 'none') {
      try { btn.style.removeProperty('display'); } catch (e2) {}
    }
    S.last = { why: why, at: Date.now() };
  }

  function init() {
    tick();
    try { setInterval(tick, 160); } catch (e0) {}
    try { window.addEventListener('resize', tick); } catch (e1) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rk899 = {
    version: '899',
    state: function () {
      var btn = id('rk860zOrderBtn');
      var cs = btn ? getComputedStyle(btn) : null;
      var r = btn ? btn.getBoundingClientRect() : null;
      return {
        ticks: S.ticks, hiddenByGuard: S.hiddenByGuard, last: S.last,
        blockReason: blocked(),
        htmlCls: H.className, rko: H.getAttribute('data-rko'),
        orderBtn: btn ? { exists: true, hidden: !!btn.hidden, display: cs.display, visibility: cs.visibility, opacity: cs.opacity, w: Math.round((r.width || 0) * 10) / 10, h: Math.round((r.height || 0) * 10) / 10 } : { exists: false, display: 'none', hidden: true, w: 0, h: 0, visibility: 'hidden', opacity: '0' }
      };
    }
  };
})();
