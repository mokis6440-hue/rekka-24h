/* ══════════════════════════════════════════════════════════════════════════
   v753 — 📖 문서 책장 넘기기(CSS 3D 페이지 플립)
   사장님 지시(2026-12-17): "문서 볼때도 책장넘기는 시물레이션"
   · 사용설명서(#guide-sheet · 사용탭)의 탭·섹션을 넘길 때 툭 바뀌지 않고
     실제 책장을 넘기듯 3D(rotateY)로 넘어간다 — 책등 그림자 · 넘김 그림자 · 페이지 번호.
   · 화면(탭) 위에서 손가락을 좌우로 쓸면 이전/다음 장으로 넘긴다.
   · window.rkFlipTo(tabId) / window.rkFlipStep(dir) 로 어디서든 부를 수 있다.
   이모지 금지 — SVG 만.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkFlip753) return;
  window.__rkFlip753 = 1;

  var TABS = ['tv', 'install', 'talk', 'call', 'photo', 'fee', 'role', 'settle', 'foreign', 'all', 'video'];
  var NAMES = { tv: '시작 · TV', install: '설치', talk: '레키와 대화', call: '전화·출동', photo: '사진 판독', fee: '요금 계산', role: '회원 구분', settle: '정산', foreign: '외국어', all: '기능 전체', video: '안내 영상' };
  var CSS =
    '.rkflip-stage{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:60;perspective:1200px;border-radius:inherit}' +
    '.rkflip-ghost{position:absolute;inset:0;transform-origin:left center;transform-style:preserve-3d;will-change:transform;animation:rkflipout .52s cubic-bezier(.3,.1,.3,1) forwards;overflow:hidden;border-radius:inherit}' +
    '.rkflip-ghost.rev{transform-origin:right center;animation-name:rkflipin}' +
    '@keyframes rkflipout{0%{transform:rotateY(0) translateZ(0);box-shadow:none;opacity:1}18%{transform:rotateY(-28deg)}55%{transform:rotateY(-84deg)}100%{transform:rotateY(-108deg) translateZ(2px);opacity:.0}}' +
    '@keyframes rkflipin{0%{transform:rotateY(0)}18%{transform:rotateY(28deg)}55%{transform:rotateY(84deg)}100%{transform:rotateY(108deg);opacity:0}}' +
    '.rkflip-ghost .rkflip-sh{position:absolute;inset:0;background:linear-gradient(90deg,rgba(8,20,40,.42) 0%,rgba(8,20,40,.14) 18%,rgba(8,20,40,0) 46%);animation:rkflipsh .52s ease forwards}' +
    '.rkflip-ghost.rev .rkflip-sh{background:linear-gradient(270deg,rgba(8,20,40,.42) 0%,rgba(8,20,40,.14) 18%,rgba(8,20,40,0) 46%)}' +
    '@keyframes rkflipsh{0%{opacity:0}35%{opacity:1}100%{opacity:.1}}' +
    '.rkflip-spine{position:absolute;left:0;top:0;bottom:0;width:14px;background:linear-gradient(90deg,rgba(30,58,96,.5),rgba(30,58,96,.08));box-shadow:inset -2px 0 6px rgba(8,20,40,.35)}' +
    '.rkflip-ghost.rev .rkflip-spine{left:auto;right:0;background:linear-gradient(270deg,rgba(30,58,96,.5),rgba(30,58,96,.08))}' +
    '.rkflip-no{position:absolute;right:10px;bottom:8px;z-index:3;font-size:10px;font-weight:900;letter-spacing:-.2px;color:#0b2540;background:rgba(255,255,255,.92);border:1px solid #bae6fd;border-radius:999px;padding:2px 9px;box-shadow:0 3px 8px -3px rgba(15,40,80,.35)}' +
    '.rkflip-hint{position:absolute;left:50%;bottom:6px;transform:translateX(-50%);z-index:61;font-size:9.5px;font-weight:800;color:#476684;background:rgba(240,249,255,.92);border:1px solid #bae6fd;border-radius:999px;padding:2px 10px;pointer-events:none;white-space:nowrap}' +
    '#guide-sheet .rg-card{position:relative}';
  function addCss() {
    if (document.getElementById('rk-flip-753-css')) return;
    var st = document.createElement('style'); st.id = 'rk-flip-753-css'; st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  var busy = false;
  function sheet() { return document.getElementById('guide-sheet'); }
  function card() { return sheet() ? sheet().querySelector('.rg-card') : null; }
  function curPane() {
    var ps = document.querySelectorAll('#guide-sheet .gd-pane');
    for (var i = 0; i < ps.length; i++) { if (!ps[i].hidden && ps[i].style.display !== 'none') return ps[i]; }
    return null;
  }
  function tabOfPane(p) { var m = /gd-p-([a-z]+)/.exec(p && p.id || ''); return m ? m[1] : null; }

  /* 장(탭) 넘기기 — dir: +1 다음, -1 이전 */
  function step(dir) {
    if (busy) return false;
    var cur = curPane(); if (!cur) return false;
    var t = tabOfPane(cur); if (!t) return false;
    var ix = TABS.indexOf(t); if (ix < 0) ix = 0;
    var nx = ix + dir;
    if (nx < 0) nx = TABS.length - 1; if (nx >= TABS.length) nx = 0;
    return to(TABS[nx], dir);
  }

  /* 특정 장으로 넘기기 — 넘기는 장면을 연출한 뒤 실제 탭을 바꾼다 */
  function to(tabId, dirHint) {
    if (busy) return false;
    var s = sheet(), c = card();
    if (!s || s.hidden || !c) { /* 닫혀 있으면 바로 탭만 */ try { if (typeof window.guideTab === 'function') window.guideTab.__raw ? window.guideTab.__raw(tabId) : null; } catch (e0) {} return false; }
    var cur = curPane(); if (!cur) return false;
    var fromT = tabOfPane(cur);
    if (fromT === tabId) return false;
    var dir = dirHint || (TABS.indexOf(tabId) > TABS.indexOf(fromT) ? 1 : -1);
    busy = true;
    addCss();
    /* 무대 */
    var stage = c.querySelector('.rkflip-stage');
    if (!stage) { stage = document.createElement('div'); stage.className = 'rkflip-stage'; c.appendChild(stage); }
    /* 넘어가는 페이지(유령) — 현재 장을 그대로 복사해 왼쪽(책등) 축으로 넘긴다 */
    var ghost = document.createElement('div');
    ghost.className = 'rkflip-ghost' + (dir < 0 ? ' rev' : '');
    var clone = cur.cloneNode(true);
    clone.removeAttribute('id');
    clone.style.cssText = 'position:absolute;inset:0;display:flex;background:#fff;';
    ghost.appendChild(clone);
    var sh = document.createElement('div'); sh.className = 'rkflip-sh'; ghost.appendChild(sh);
    var sp = document.createElement('div'); sp.className = 'rkflip-spine'; ghost.appendChild(sp);
    var no = document.createElement('span'); no.className = 'rkflip-no';
    var ix = TABS.indexOf(fromT), nix = TABS.indexOf(tabId);
    no.textContent = (ix + 1) + '쪽 → ' + (nix + 1) + '쪽 · ' + (NAMES[tabId] || tabId);
    ghost.appendChild(no);
    stage.appendChild(ghost);
    /* 실제 전환 — 넘기기 중간에 탭을 바꿔 아래에서 다음 장이 드러난다 */
    setTimeout(function () {
      try {
        var f = window.guideTab;
        if (f) { if (f.__raw) f.__raw(tabId); else f(tabId); }
      } catch (e) {}
    }, 180);
    setTimeout(function () {
      try { if (ghost && ghost.parentNode) ghost.parentNode.removeChild(ghost); } catch (e1) {}
      busy = false;
    }, 560);
    return true;
  }

  /* guideTab 포장 — 앱의 다른 곳에서 탭을 바꿀 때도 책장이 넘어가게 */
  function hookGuideTab() {
    var f = window.guideTab;
    if (typeof f !== 'function' || f.__rkflip) return false;
    var wrapped = function (id) {
      var cur = curPane();
      var fromT = tabOfPane(cur);
      if (fromT && id && fromT !== id && !busy && !document.getElementById('rk-pin-ask') && sheet() && !sheet().hidden) {
        return to(id);
      }
      return f.apply(this, arguments);
    };
    wrapped.__raw = f; wrapped.__rkflip = 1;
    try { window.guideTab = wrapped; } catch (e) {}
    return true;
  }

  /* 사용설명서에서 좌우 스와이프 → 이전/다음 장 */
  function hookSwipe() {
    var s = sheet(); if (!s || s.__rkflipsw) return;
    s.__rkflipsw = 1;
    var t0 = null;
    s.addEventListener('touchstart', function (ev) {
      if (!ev.touches || ev.touches.length !== 1) return;
      var gd = ev.target && ev.target.closest ? !!ev.target.closest('.gd-pane, .rg-card') : false;
      if (!gd) return;
      t0 = { x: ev.touches[0].clientX, y: ev.touches[0].clientY, t: Date.now() };
    }, { passive: true });
    s.addEventListener('touchend', function (ev) {
      if (!t0) return;
      var tc = (ev.changedTouches && ev.changedTouches[0]) || null; var st0 = t0; t0 = null;
      if (!tc) return;
      var dx = tc.clientX - st0.x, dy = tc.clientY - st0.y, dt = Date.now() - st0.t;
      if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.3 || dt > 900) return;
      try {
        if (ev.cancelable) ev.preventDefault();
        step(dx < 0 ? 1 : -1);
      } catch (e) {}
    }, { passive: false });
  }

  /* 안내 문구(한 번) */
  var hintShown = false;
  function showHint() {
    if (hintShown) return;
    var s = sheet(); if (!s || s.hidden) return;
    hintShown = true;
    try {
      var c = card(); if (!c) return;
      var h = document.createElement('div'); h.className = 'rkflip-hint';
      h.textContent = '책장처럼 좌우로 쓸어 넘기세요';
      c.appendChild(h);
      setTimeout(function () { try { if (h && h.parentNode) h.parentNode.removeChild(h); } catch (e) {} }, 4200);
    } catch (e) {}
  }

  function boot() {
    if (!document.getElementById('guide-sheet') || typeof window.guideTab !== 'function') { setTimeout(boot, 300); return; }
    addCss();
    hookGuideTab();
    hookSwipe();
    /* 열림 감시 — 열릴 때 안내 문구 */
    try {
      var s = sheet();
      new MutationObserver(function () { if (s && !s.hidden) { showHint(); } }).observe(s, { attributes: true, attributeFilter: ['hidden', 'style'] });
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  setTimeout(boot, 1200);

  window.rkFlipTo = to;
  window.rkFlipStep = step;
  window.rkFlipState = function () {
    var p = curPane();
    return { busy: busy, tab: tabOfPane(p), ix: TABS.indexOf(tabOfPane(p)), total: TABS.length, hooked: !!(window.guideTab && window.guideTab.__rkflip) };
  };
})();
