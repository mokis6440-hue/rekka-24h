/*! rk-v898-fixes.js — v898 묶음 실동작
 *  ────────────────────────────────────────────────────────────────────────────
 *  4c (#221788) 홈 «⇄ 순서 바꾸기» 배지 ↔ 카드 우상단 ★ 겹침 0
 *     · 배지는 body 직속 fixed 버튼(#rk860zOrderBtn)이라 env(safe-area-inset-top) 이 있는 실폰에서
 *       카드(무대 레이아웃 기준)보다 아래로 밀려 ★ 를 덮었다.
 *     · 그래서 매 틱 실제 화면 좌표를 재서 «렉카연대 · 24시 / 🔔 톡» 윗줄(tr-pf-top) 의
 *       🔔 톡 칩 오른쪽 · 카드 ★ 열(카드 우상단) 왼쪽 안전 자리에 top/left 를 고정한다.
 *     · «● 관제 중» PIP 가 같은 줄에 있으면 PIP 오른쪽으로 붙인다. (PIP 최대폭은 CSS 가 220px 예약)
 *     · 줄이 숨는 짧은 화면(높이 ≤780)에선 앱바 바로 아래 왼쪽(8px)에 둔다 — ★ 와 가로로 겹침 0.
 *  검증 API: window.__rk898 = { version, state() }
 *  ──────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk898 && window.__rk898.version === '898') return;
  var H = document.documentElement;
  var S = { ticks: 0, placed: 0, last: null, fails: 0 };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function R(e) {
    if (!e) return null;
    var b = e.getBoundingClientRect();
    return { l: Math.round(b.left * 10) / 10, t: Math.round(b.top * 10) / 10, w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10, r: Math.round(b.right * 10) / 10, b: Math.round(b.bottom * 10) / 10 };
  }
  function inter(a, b) {
    if (!a || !b) return 0;
    var w = Math.min(a.r, b.r) - Math.max(a.l, b.l), h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
    return (w > 0 && h > 0) ? Math.round(w * h * 10) / 10 : 0;
  }
  function homeOn() {
    return H.getAttribute('data-rko') === 'home' && H.classList.contains('rko-home-full');
  }

  function place() {
    var btn = id('rk860zOrderBtn');
    if (!btn) return;
    if (!homeOn() || btn.hidden) return;
    var vw = window.innerWidth || 412;
    var bh = Math.round(btn.getBoundingClientRect().height) || 26;
    var bw = Math.round(btn.getBoundingClientRect().width) || 89;
    var top = null, left = null;

    /* ① 윗줄(tr-pf-top) — «렉카연대 · 24시» 칩과 «🔔 톡» 칩 오른쪽 */
    var topRow = q('#pfStage .tr-pf-top');
    var brand = q('#pfStage .tr-pf-top .tr-pf-chip.brand');
    var snd = id('rk860xSndBtn');
    var br = brand ? brand.getBoundingClientRect() : null;
    var rowShown = !!(topRow && br && br.height > 0 && getComputedStyle(topRow).display !== 'none');
    if (rowShown) {
      top = Math.round(br.top + br.height / 2 - bh / 2);
      var sr = snd ? snd.getBoundingClientRect() : null;
      var anchorRight = (sr && sr.width > 0 && sr.height > 0) ? sr.right : br.right;
      left = Math.round(anchorRight + 8);
    } else {
      /* 짧은 화면 — tr-pf-top 숨김: 앱바 바로 아래 왼쪽(카드 ★ 열과 가로로 겹침 0) */
      var ab = id('trAppbar');
      var ar = ab ? ab.getBoundingClientRect() : null;
      top = Math.round((ar && ar.height ? ar.bottom : 46) + 1);
      left = 8;
    }

    /* ② «● 관제 중» PIP 가 같은 줄에 떠 있으면 그 오른쪽으로 */
    var pip = id('rk866Pip');
    if (pip && pip.classList.contains('is-on') && pip.classList.contains('rk892-pip-row')) {
      var pr = pip.getBoundingClientRect();
      if (pr.width > 0 && pr.top < top + bh && pr.bottom > top) left = Math.round(pr.right + 6);
    }

    if (left + bw > vw - 6) left = Math.max(8, vw - 6 - bw);
    if (top < 0) top = 0;
    try {
      btn.style.setProperty('top', top + 'px', 'important');
      btn.style.setProperty('left', left + 'px', 'important');
      btn.style.setProperty('right', 'auto', 'important');
    } catch (e0) {}
    S.placed++;
    S.last = { top: top, left: left, w: bw, h: bh, row: rowShown, at: Date.now() };
  }

  function tick() {
    S.ticks++;
    try { place(); } catch (e) { S.fails++; }
  }

  function init() {
    tick();
    try { setInterval(tick, 140); } catch (e0) {}
    try { window.addEventListener('resize', tick); } catch (e1) {}
    try { window.addEventListener('orientationchange', function () { setTimeout(tick, 120); }); } catch (e2) {}
    try {
      if (window.MutationObserver) {
        new MutationObserver(function () { try { place(); } catch (e3) {} })
          .observe(H, { attributes: true, attributeFilter: ['data-rko', 'class'] });
      }
    } catch (e4) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rk898 = {
    version: '898',
    place: place,
    state: function () {
      var btn = id('rk860zOrderBtn');
      var orr = btn ? R(btn) : null;
      var shown = !!(btn && !btn.hidden && orr && orr.w > 0);
      var stars = [];
      if (shown) {
        qa('#pfDeck .tr-pf-card .tr-pf-fav').forEach(function (s) {
          var r = R(s);
          if (r && r.w > 0 && r.h > 0) stars.push({ rect: r, overlap: inter(orr, r), card: (s.closest('.tr-pf-card') || {}).getAttribute ? s.closest('.tr-pf-card').getAttribute('data-pf') : '' });
        });
      }
      var maxOv = 0;
      stars.forEach(function (s) { if (s.overlap > maxOv) maxOv = s.overlap; });
      var topRow = q('#pfStage .tr-pf-top');
      var brand = q('#pfStage .tr-pf-top .tr-pf-chip.brand');
      var snd = id('rk860xSndBtn');
      var pip = id('rk866Pip');
      return {
        ticks: S.ticks, placed: S.placed, fails: S.fails, last: S.last,
        order: orr, orderShown: shown,
        stars: stars.length, maxStarOverlap: maxOv, starList: stars.slice(0, 6),
        row: R(topRow), brand: R(brand), snd: R(snd),
        pip: (pip && pip.classList.contains('is-on')) ? { rect: R(pip), row: pip.classList.contains('rk892-pip-row'), overlap: inter(orr, R(pip)) } : null
      };
    }
  };
})();
