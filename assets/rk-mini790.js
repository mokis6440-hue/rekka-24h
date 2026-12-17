/* ══════════════════════════════════════════════════════════════════════════
   v790 — 첫 화면 미니 카드 3건 (사장님 실기기 캡처 2026-12-18 · 08:02)
     ① 미니 지도(내 위치)에 OpenStreetMap 저작권 박스가 지도를 덮던 것 → 잘라내고 지도만
     ② `• 네이버` 카드 → 실제 네이버 검색창 느낌의 밝은 미니 프리뷰(초록 N + 검색바 + 칩)
        · 톡 하면 그대로 네이버 검색 실행(카드의 원래 클릭 처리를 그대로 둔다)
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkMini790) return;
  window.__rkMini790 = 1;

  function qa(s, r) { try { return [].slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }

  /* ── ① 미니 지도 — 저작권 박스·확대단추 숨김 ─────────────────────────── */
  function fixMaps() {
    qa('iframe[title="내 위치 지도"], iframe[src*="openstreetmap.org/export/embed"]').forEach(function (f) {
      var host = f.parentElement;
      if (!host) return;
      host.classList.add('rk3-minimap');
      /* iframe 아래쪽 저작권 줄을 잘라낸다(지도는 그대로, 박스만 가려짐) */
      f.style.setProperty('height', 'calc(100% + 34px)', 'important');
      f.style.setProperty('width', '100%', 'important');
    });
    qa('.rk3-minimap .leaflet-control-attribution, .rk3-minimap .leaflet-control-zoom').forEach(function (e) {
      try { e.style.display = 'none'; } catch (e0) {}
    });
  }

  /* ── ② 네이버 미니 프리뷰 ─────────────────────────────────────────────── */
  var NAV = '<div class="rk-nv">'
    + '<div class="rk-nv-bar"><span class="rk-nv-n">N</span>'
    + '<span class="rk-nv-in"><i>요금·업체·뉴스를 검색</i><b>검색</b></span></div>'
    + '<div class="rk-nv-chips"><span>날씨</span><span>뉴스</span><span>업체</span><span>견인요금</span></div>'
    + '<div class="rk-nv-foot"><i class="rk-nv-dot"></i>톡 하면 네이버 검색이 열립니다</div>'
    + '</div>';

  function naverCell(cell) {
    if (!cell || cell.getAttribute('data-rknv') === '1') return;
    var bd = cell.querySelector('.rkux-cell-bd, .rkla-live-pane, .rkla-live-body');
    var host = bd || cell;
    if (!host) return;
    try {
      host.innerHTML = NAV;
      host.setAttribute('data-rknv', '1');
      cell.setAttribute('data-rknv', '1');
    } catch (e) {}
  }
  function fixNaver() {
    qa('[data-uxk="naver"], [data-pane="naver"], .rkla-live-pane[data-pane="naver"]').forEach(naverCell);
  }

  function tick() { fixMaps(); fixNaver(); }
  var iv = setInterval(tick, 1400);
  function boot() { tick(); setTimeout(tick, 1200); setTimeout(tick, 3000); setTimeout(tick, 6000); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.addEventListener('resize', function () { setTimeout(tick, 400); }, { passive: true });
  window.rkMini790 = tick;
})();
