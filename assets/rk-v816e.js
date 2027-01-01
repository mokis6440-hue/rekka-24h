/* v816e — 25차 미리보기 보조 (로컬 전용 · 배포 보류 · 커밋/푸시 안 함 · worker.js 배포 금지)
   · 구현 본체:
       ① C1 경로 지도 타임아웃·재시도·직선거리 폴백 → assets/talk-mode.js (rkFetchAbort · computeRoute · runRouteFromText · rkShowRouteFail)
       ② C2 상단 탭 1줄 통합 → talk-mode.js rkTabRender + rk-v816e.css
       ③ C3 영상 contain + 블러 배경 → rk-v816e.css + talk-mode.js(pfCardHtml reelbg) + 이 파일(배경 변수)
       ④ C4 비활성 버튼 대비 → rk-v816e.css
       ⑤ C5 보험사 공용 목록 → talk-mode.js(window.RK_INSURERS_SHARED) · rk-v815u.js
       ⑥ 모니터 전용 로딩 레이더 + 로딩 중 레키 좌우 움직임 → rk-v816e.css + 이 파일(.rk-ld-walk 주입)
       ⑦ 홈 «피드백·개선 문의» 카드 → talk-mode.js (PF_ITEMS · 16장)
       ⑧ 가입 앱 카메라 네 모서리 틀 → talk-mode.js (suLiveCamOpen · #suLiveCam)
       ⑨ [내 위치] GPS · 4탭 연한 톤 · 탭별 제목 · aria-required → talk-mode.js + rk-v816e.css
       ⑩ 대문 밝은 유리 톤 · #gnPin 탭 파장 변화색 + «출동합니다» 미니 탭 → rk-v816e.css + 이 파일
       ⑪ 상단 가로 스크롤 일반 메뉴 칩 → talk-mode.js (renderGlassFolders) · 물방울/황금 퍼짐 → rk-v816e.css · talk-mode.js
       ⑫ 대비·서류 세트·카메라 비활성·말풍선 페이드·P2 LIVE·P3 제목·④ 라벨 → rk-v816e.css · talk-mode.js · rk-v815u.js
*/
(function () {
  'use strict';

  var REKKI_WALK_SRC = 'assets/rekki-mascot/rekki_hair_official.webp';

  function walkEl() {
    var s = document.createElement('span');
    s.className = 'rk-ld-walk';
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<img src="' + REKKI_WALK_SRC + '" alt="" draggable="false">';
    return s;
  }

  /* 로딩 중 레키 좌우 움직임 — CCTV · 지도 모니터 타일 로딩에만 주입 */
  var MM_ALLOW = { cctv: 1, hwcctv: 1, rdcctv: 1, gonow: 1, route: 1 };
  function ensureWalk(el, key) {
    if (!el || !el.nodeType) return;
    if (el.__rkWalkFor === key) return;
    el.__rkWalkFor = key;
    if (el.querySelector(':scope > .rk-ld-walk')) return;
    var w = walkEl();
    el.insertBefore(w, el.firstChild);
  }
  function scanLoaders() {
    try {
      var grids = document.querySelectorAll('.tr-cctv-loading');
      for (var i = 0; i < grids.length; i++) ensureWalk(grids[i], 'grid');
      var loads = document.querySelectorAll('.tr-cctv-card .tr-cctv-load');
      for (var j = 0; j < loads.length; j++) ensureWalk(loads[j], 'tile');
      var states = document.querySelectorAll('#cctv-state, #cctv-state2');
      for (var k = 0; k < states.length; k++) if (!states[k].hidden) ensureWalk(states[k], 'state');
      var phs = document.querySelectorAll('.tr-mm-tile .tr-mm-ph');
      for (var m = 0; m < phs.length; m++) {
        var tile = phs[m].closest ? phs[m].closest('.tr-mm-tile') : null;
        var kind = tile ? (tile.getAttribute('data-kind') || '') : '';
        if (MM_ALLOW[kind]) ensureWalk(phs[m], 'mm-' + kind);
      }
    } catch (e0) {}
  }
  var scanT = 0;
  function scheduleScan() {
    if (scanT) return;
    scanT = setTimeout(function () { scanT = 0; scanLoaders(); }, 40);
  }

  /* 배경(블러) 변수 — 영상/썸네일 주소를 타일/카드에 전달 */
  function setBg(el, prop, url) {
    if (!el || !url) return;
    try { el.style.setProperty(prop, 'url("' + String(url).replace(/"/g, '\\"') + '")'); } catch (e0) {}
  }
  function paintMediaBg(media) {
    try {
      if (!media || !media.closest) return;
      var card = media.closest('.tr-cctv-card');
      var body = media.closest('.tr-mm-body');
      var host = card || body;
      if (!host) return;
      var prop = card ? '--cctv-bg' : '--mm-bg';
      var img = media.querySelector('img');
      var vid = media.querySelector('video');
      var src = '';
      if (img && img.src) src = img.src;
      else if (vid) {
        if (vid.poster) src = vid.poster;
        src = captureVideoFrame(vid) || src;
      }
      if (src) setBg(host, prop, src);
    } catch (e1) {}
  }
  function captureVideoFrame(v) {
    try {
      if (!v || v.readyState < 2 || !v.videoWidth) return '';
      var c = document.createElement('canvas');
      c.width = 32; c.height = 18;
      c.getContext('2d').drawImage(v, 0, 0, 32, 18);
      return c.toDataURL('image/jpeg', 0.55);
    } catch (e0) { return ''; }
  }
  function scanBgs() {
    try {
      var cards = document.querySelectorAll('.tr-cctv-card .tr-cctv-media');
      for (var i = 0; i < cards.length; i++) paintMediaBg(cards[i]);
      var mm = document.querySelectorAll('.tr-mm-tile .tr-mm-body');
      for (var j = 0; j < mm.length; j++) paintMediaBg(mm[j]);
    } catch (e0) {}
  }

  /* 바로출동 지도 레키 마커 #gnPin — 탭 시 파장 변화색 + «출동합니다» 미니 탭 */
  var pinTabTimer = 0;
  function gnPinTap(pin) {
    try {
      pin.classList.remove('is-wave');
      void pin.offsetWidth;
      pin.classList.add('is-wave');
      var wrap = pin.parentNode;
      var tab = wrap ? wrap.querySelector('.gn-pin-minitab') : null;
      if (!tab && wrap) {
        tab = document.createElement('span');
        tab.className = 'gn-pin-minitab';
        tab.setAttribute('role', 'status');
        tab.innerHTML = '<i>🚨</i>출동합니다';
        wrap.appendChild(tab);
      }
      if (tab) {
        tab.classList.add('is-on');
        clearTimeout(pinTabTimer);
        pinTabTimer = setTimeout(function () { try { tab.classList.remove('is-on'); pin.classList.remove('is-wave'); } catch (e0) {} }, 2600);
      }
      try { window.__gnPinTap = { at: Date.now(), wave: true }; } catch (e1) {}
    } catch (e2) {}
  }
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var pin = t.closest('#gnPin');
    if (!pin) return;
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
    gnPinTap(pin);
  }, true);
  document.addEventListener('pointerdown', function (e) {
    var t = e.target;
    if (t && t.closest && t.closest('#gnPin')) { try { e.stopPropagation(); } catch (e0) {} }
  }, true);

  /* MutationObserver — 로딩 타일·영상이 바뀔 때마다 레키·배경 갱신 */
  function startObs() {
    try {
      var mo = new MutationObserver(function () { scheduleScan(); scanBgs(); });
      mo.observe(document.body, { childList: true, subtree: true });
      scanLoaders(); scanBgs();
      setInterval(function () { scanLoaders(); scanBgs(); }, 1200);
      window.addEventListener('resize', function () { scheduleScan(); });
    } catch (e0) {}
  }

  function mark() {
    try {
      var root = document.getElementById('talkRoot');
      if (root) root.setAttribute('data-rk816e', '1');
    } catch (e1) {}
    try { window.__rkVersion = window.__rkVersion || '816e'; } catch (e2) {}
    try {
      window.__rk816e = {
        version: '816e', at: Date.now(),
        features: ['route-timeout-retry', 'tabs-one-row', 'video-contain-blur', 'dv-submit-disabled',
          'insurer-shared', 'cctv-map-radar-only', 'rekki-walk-loading', 'feedback-card-16',
          'signup-livecam-corners', 'signup-gps-loc', 'signup-light-tabs-title', 'glass-coral-telephone',
          'gnpin-tap-wavetab', 'quick-menu-marquee', 'bokeh-size', 'gold-handle', 'contrast-docset']
      };
    } catch (e3) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { mark(); startObs(); });
  else { mark(); startObs(); }
})();
