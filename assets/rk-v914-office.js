/*! rk-v914-office.js — v914 (149·150·151번) 관리자 사무실(관제 모니터) 모드
   · 사장님(관리자 4984)이 보는 화면에만 관제실 정리를 적용한다.
     판정: window.admKey() 또는 localStorage rk_admin_key_v1 === '4984'
     → html[data-rk914-office="1"] (rk-v914-office.css 가 실제 정리)
   · 고객·기사(비관리자) 화면은 아무것도 바꾸지 않는다.
   · 관제 지도(경로·지도)에서 내 위치 파란 핀·라벨 노드를 실제로 지운다(DOM 제거).
   검증 API: window.__rk914 = { office(), state(), tick() } */
(function () {
  'use strict';
  if (window.__rk914 && window.__rk914.ver === '914') return;
  var H = document.documentElement;
  var S = { ticks: 0, removed: 0, on: false };

  function office() {
    try { if (typeof window.admKey === 'function' && window.admKey()) return true; } catch (e0) {}
    try { if (localStorage.getItem('rk_admin_key_v1') === '4984') return true; } catch (e1) {}
    return false;
  }

  /* 경로·지도(관제 지도) — 내 위치 파란 핀·«내 위치» 라벨·«전국 도로 한눈에 보기» 글씨 노드 제거 */
  function pruneRoutePins() {
    if (!office()) return;
    try {
      var view = document.querySelector('.tr-view-route.is-on');
      if (!view) return;
      var pins = view.querySelectorAll('#routeMap .tr-map-pin');
      for (var i = 0; i < pins.length; i++) { if (pins[i].parentNode) { pins[i].parentNode.removeChild(pins[i]); S.removed++; } }
      var tags = view.querySelectorAll('#routeMap .tr-map-tag');
      for (var j = 0; j < tags.length; j++) { if (tags[j].parentNode) { tags[j].parentNode.removeChild(tags[j]); S.removed++; } }
    } catch (e) {}
  }

  function tick() {
    S.ticks++;
    var on = office();
    if (on !== S.on) {
      S.on = on;
      try { if (on) H.setAttribute('data-rk914-office', '1'); else H.removeAttribute('data-rk914-office'); } catch (e0) {}
    }
    pruneRoutePins();
    try {
      var root = document.getElementById('rkpb-root');
      if (root) root.classList.toggle('rk914-office', on);
    } catch (e1) {}
  }

  function init() {
    tick();
    setInterval(tick, 500);
    try { document.addEventListener('click', function () { setTimeout(tick, 80); setTimeout(tick, 500); }, true); } catch (e0) {}
    try { window.addEventListener('resize', tick); } catch (e1) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.__rk914 = {
    ver: '914', office: office, tick: tick,
    state: function () { return { on: S.on, attr: H.getAttribute('data-rk914-office') || '', ticks: S.ticks, removed: S.removed }; }
  };
})();
