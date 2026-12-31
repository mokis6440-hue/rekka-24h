/*! rk-v909-map.js — v909 (#234580 «모든지도 레키삭제»)
   ──────────────────────────────────────────────────────────────────────────────
   · 앱 안 모든 지도 화면(레키로드뷰 지도 · 바로출동 1/3~4/4 지도 · 3/3 실시간 출동위치 ·
     전체 상황실 고객·기사 지도 · 기사님 화면 지도 · 경로 지도 · 멀티 모니터 · 공개 관제 등)이
     실제로 화면에 떠 있으면 html[data-rk909-map="1"] 을 걸어
     ① 떠다니는 레키 구슬 #rkOrb 숨김 (rk-v909-map.css)
     ② 지도 핀에 남은 레키 핀 이미지(src*="rekki_map_pin_red" 등)를 깨끗한 기본 핀(rk-v909-pin.svg)으로 교체
   · 홈·채팅방 등 지도가 아닌 화면에서는 아무것도 바꾸지 않는다(레키 그대로).
   검증 API: window.__rk909Map = { ver, tick(), mapActive(), state(), PIN }
   ────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk909Map && window.__rk909Map.ver === '909') return;
  var H = document.documentElement;
  var PIN = 'assets/rk-v909-pin.svg?v=909';
  var S = { on: false, why: '', ticks: 0, changed: 0, lastAt: 0 };

  /* 지도가 실제로 그려져 있는지 판정할 표면들 (Leaflet · 자체 타일 지도 · 레키로드뷰 · 경로 지도) */
  var SEL = ['.leaflet-container', '#gnMap .gn-map-inner', '#rk872Map .rk872-tile', '#routeMap .tr-map-inner', '.tr-mm-map', '.rmm-map', '#rkpb-map', '.mx-pubmap', '#cctv-map'];

  function shown(e) {
    try {
      if (!e || e.hidden) return false;
      var cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) return false;
      var r = e.getBoundingClientRect();
      if (r.width < 60 || r.height < 60) return false;
      if (r.bottom <= 0 || r.right <= 0 || r.top >= (window.innerHeight || 0) || r.left >= (window.innerWidth || 0)) return false;
      return true;
    } catch (e0) { return false; }
  }

  function mapActive() {
    for (var i = 0; i < SEL.length; i++) {
      var els = document.querySelectorAll(SEL[i]);
      for (var j = 0; j < els.length; j++) if (shown(els[j])) return SEL[i];
    }
    /* 3/3 실시간 출동위치 · 전체 상황실 · 기사님 화면 — 지도 화면 오버레이가 떠 있고 Leaflet 이 그 자리에 있으면 지도 화면 */
    var screens = ['rk907Ctrl', 'rk907Drv'];
    for (var k = 0; k < screens.length; k++) {
      var sc = document.getElementById(screens[k]);
      if (!sc || sc.hidden) continue;
      try {
        var cs = getComputedStyle(sc); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        var lc = sc.querySelector('.leaflet-container');
        if (lc && lc.offsetWidth > 40 && lc.offsetHeight > 40) return '#' + screens[k] + ' .leaflet-container';
      } catch (e1) {}
    }
    return '';
  }

  /* 지도 핀에 남은 레키 이미지 → 기본 핀으로 교체 (방어용 · 지도 핀 전용) */
  function sweep() {
    try {
      var imgs = document.querySelectorAll('img[src*="rekki_map_pin_red"], img[src*="rekki-3d-pin"], image[href*="rekki_map_pin_red"], image[*|href*="rekki_map_pin_red"]');
      for (var i = 0; i < imgs.length; i++) {
        var im = imgs[i];
        if (im.tagName && im.tagName.toLowerCase() === 'image') {
          im.setAttribute('href', PIN);
          try { im.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', PIN); } catch (e0) {}
        } else {
          im.setAttribute('src', PIN);
        }
        S.changed++;
      }
    } catch (e) {}
  }

  function tick() {
    S.ticks++;
    try { sweep(); } catch (e0) {}
    var why = '';
    try { why = mapActive(); } catch (e1) {}
    var on = !!why;
    if (on !== S.on) {
      S.on = on;
      S.lastAt = Date.now();
      try {
        if (on) H.setAttribute('data-rk909-map', '1'); else H.removeAttribute('data-rk909-map');
      } catch (e2) {}
    }
    S.why = why;
  }

  function init() {
    tick();
    setInterval(tick, 400);
    try { window.addEventListener('resize', tick); } catch (e0) {}
    try { document.addEventListener('click', function () { setTimeout(tick, 60); setTimeout(tick, 420); }, true); } catch (e1) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.__rk909Map = {
    ver: '909', PIN: PIN, tick: tick, mapActive: mapActive, sweep: sweep,
    state: function () {
      var orb = document.getElementById('rkOrb');
      return {
        on: S.on, why: S.why, attr: H.getAttribute('data-rk909-map') || '', ticks: S.ticks, changed: S.changed,
        orb: orb ? { disp: getComputedStyle(orb).display, vis: getComputedStyle(orb).visibility } : null
      };
    }
  };
})();
