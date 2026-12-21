/* ══════════════════════════════════════════════════════════════════════════
   v815v — 2026-12-21 ⑯차 미리보기 (로컬 전용 · 배포 보류 · 커밋/푸시/배포 안 함)
     ① 상단 1줄 통합 보조 — 가로 스크롤 ★ 내 모음(즐겨찾기) 칩 상태 미러
     ② 전체화면 영상(공지 TV data-size=full · CCTV 개별 100% 확대 #rk814-tilefs ·
        CCTV 플레이어 전체화면 #cctv-player.rk-fs)일 때만 상단 1줄 바를 투명 숨김 →
        화면을 한 번 톡 치면 다시 표시 ↔ 한 번 더 톡 치면 숨김 (토글)
        · 전체화면 동안 상단 바는 body 로 옮겨(position:fixed · 최상위 z) 영상 위에 띄운다
        · 전체화면이 끝나면 상단 바를 원래 자리(.tr-app 첫 칸)로 되돌린다
     (공지 TV 꽉 채움·투명 유리 상단/탭·카드 확대·영상 2버튼 스타일은 rk-v815v.css / report-v611.js)
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var root = document.getElementById('talkRoot');
  var html = document.documentElement;
  if (!root) return;
  var appPane = document.getElementById('appPane');
  var appbar = document.querySelector('.tr-appbar');
  var favBtn = document.getElementById('favBtn');
  var V = { active: '', shown: false, portal: false, since: 0, toggles: 0 };

  function $(id) { return document.getElementById(id); }

  /* ── ① ★ 내 모음(즐겨찾기) — 가로 스크롤 칩에도 favBtn 상태를 그대로 반영 ── */
  function syncFavChips() {
    if (!favBtn) return;
    var on = favBtn.classList.contains('is-on'), has = favBtn.classList.contains('has-fav');
    var chips = document.querySelectorAll('#menuMarquee [data-favset]');
    for (var i = 0; i < chips.length; i++) {
      chips[i].classList.toggle('is-on', on);
      chips[i].classList.toggle('has-fav', has);
    }
  }
  try {
    if (favBtn && window.MutationObserver) {
      new MutationObserver(function () { syncFavChips(); }).observe(favBtn, { attributes: true, attributeFilter: ['class', 'aria-label'] });
    }
    var mt = $('marqueeTrack');
    if (mt && window.MutationObserver) {
      new MutationObserver(function () { syncFavChips(); }).observe(mt, { childList: true });
    }
  } catch (e0) {}
  syncFavChips();

  /* ── ② 전체화면 영상 감지 ─────────────────────────────────────────────── */
  function detectVfs() {
    try {
      var v = root.getAttribute('data-view'), sz = root.getAttribute('data-size');
      if (v === 'reel' && sz === 'full') return 'reel';            /* 공지 TV 전체화면 */
      var tf = document.getElementById('rk814-tilefs');
      if (tf && !tf.hidden) return 'cctv-tile';                     /* 개별 CCTV 100% 전체화면 */
      if (document.querySelector('#cctv-sheet #cctv-player.rk-fs')) return 'cctv-player';
    } catch (e0) {}
    return '';
  }
  function setShown(on) {
    V.shown = !!on && !!V.active;
    try { if (html) html.classList.toggle('rk-vfs-show', V.shown); } catch (e0) {}
    try { window.__rk815vLastShown = { at: Date.now(), shown: V.shown, vfs: V.active }; } catch (e1) {}
  }
  function snapshot() {
    var ab = appbar || document.querySelector('.tr-appbar');
    var cs = ab ? getComputedStyle(ab) : null;
    return {
      vfs: V.active || '', shown: !!V.shown, portal: !!V.portal,
      appbarParent: ab && ab.parentNode ? (ab.parentNode.id || ab.parentNode.className || ab.parentNode.tagName) : '',
      appbarPos: cs ? cs.position : '', appbarZ: cs ? cs.zIndex : '', appbarOpacity: cs ? cs.opacity : '',
      appbarTransform: cs ? cs.transform : '',
      htmlCls: html ? html.className : '', rootCls: root.className,
      toggles: V.toggles, active: !!V.active
    };
  }
  function syncVfs() {
    var k = detectVfs();
    if (k === V.active) return k;
    var prev = V.active;
    V.active = k;
    if (k) {
      V.since = Date.now();
      try { html.classList.add('rk-vfs'); root.classList.add('rk-vfs'); } catch (e1) {}
      if (appbar && appPane && appbar.parentNode !== document.body) {
        try { document.body.appendChild(appbar); appbar.classList.add('rk-vfs-float'); V.portal = true; } catch (e2) {}
      }
      setShown(false);
    } else {
      try { html.classList.remove('rk-vfs', 'rk-vfs-show'); root.classList.remove('rk-vfs'); } catch (e3) {}
      V.shown = false;
      if (appbar && appbar.classList.contains('rk-vfs-float') && appPane) {
        try {
          appbar.classList.remove('rk-vfs-float');
          appPane.insertBefore(appbar, appPane.firstChild);
          V.portal = false;
        } catch (e4) {}
      }
    }
    try { window.__rk815vLast = { at: Date.now(), from: prev, to: k, portal: V.portal }; } catch (e5) {}
    return k;
  }

  /* 화면 톡 → 토글 (상단 바·공지 TV 유리 버튼·CCTV 전체화면 자체 버튼은 제외) */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    syncVfs();
    if (!V.active) return;
    if (appbar && appbar.contains(t)) {
      /* CCTV 전체화면에서 상단 바 [🏠] → 전체화면 닫고 홈으로 (바가 가리지 않게) */
      if (t.closest('#homeBtn') && (V.active === 'cctv-tile' || V.active === 'cctv-player')) {
        try { if (typeof window.rkCctvTileFsClose === 'function') window.rkCctvTileFsClose(); } catch (e0) {}
        try { if (typeof window.rkCctvClose === 'function') window.rkCctvClose(); } catch (e1) {}
      }
      return;
    }
    if (Date.now() - V.since < 350) return;   /* 전체화면을 연 그 톡으로는 토글하지 않는다 */
    if (t.closest('.tr-reel-head, .tv-notice, .tv-tabs, .tv-panel, .tv-cast-glass, .tv-full, .rk814-tfs-bar, #rk814-tfs-x')) return;
    var hit = t.closest('#reelWrap, .tr-reel-wrap, #rk814-tilefs, .rkc-rt.rk814-in-fs, #cctv-player.rk-fs');
    if (!hit) return;
    V.toggles++;
    setShown(!V.shown);
  }, true);

  /* 상태 변화 감시 — 루트 속성(공지 TV data-size) · 열린 창 전환 · 0.3초 안전망 */
  try {
    if (window.MutationObserver) {
      new MutationObserver(function () { syncVfs(); }).observe(root, { attributes: true, attributeFilter: ['data-view', 'data-size'] });
    }
  } catch (e6) {}
  try { setInterval(function () { syncVfs(); }, 300); } catch (e7) {}
  window.addEventListener('popstate', function () { setTimeout(syncVfs, 60); });
  window.addEventListener('resize', function () { /* 전체화면 바 위치는 CSS fixed 가 맡는다 */ });

  window.__rk815v = { state: snapshot, sync: syncVfs, detect: detectVfs, toggle: function () { if (V.active) setShown(!V.shown); return V.shown; }, syncFavChips: syncFavChips };
  setTimeout(syncVfs, 300);
})();
