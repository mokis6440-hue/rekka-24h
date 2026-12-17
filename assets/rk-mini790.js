/* ══════════════════════════════════════════════════════════════════════════
   v790 — 첫 화면 미니 카드 3건 (사장님 실기기 캡처 2026-12-18 · 08:02)
     ① 미니 지도(내 위치)에 OpenStreetMap 저작권 박스가 지도를 덮던 것 → 잘라내고 지도만
     ② `• 네이버` 카드 → 실제 네이버 검색창 느낌의 미니 프리뷰
     ③ `• 유튜브` 미니 카드(영상이 없는 텍스트 카드) → 같은 프리뷰

   v791 (사장님 지시 2026-12-18 08:31 · 08:4x) — 미니 카드 프리뷰를 «완전 투명» 위에
     처음 제목 크기만큼 조그맣게:
       · 네이버 : 굵은 초록 `NAVER` + 굵은 초록 직사각형 입력칸(오른쪽 작은 ▼) + [검색]
       · 유튜브 : 빨간 `▶ YouTube` + 입력칸 + [검색]
     · 배경 박스·유리 캡슐·그림자 없음(transparent / border: none)
     · 톡 하면 카드의 원래 클릭 처리(검색 실행)를 그대로 둔다

   v791 — 레키 TV 머리줄이 오른쪽 비율 칩(1:1·1:3·전체 ⤢)과 겹치지 않게
     #rkla-live 에 `rk791-has-ratio` 를 붙인다(CSS 가 오른쪽 여백을 비워 줌).
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkMini790 && window.__rkMini790.v === '791') return;
  window.__rkMini790 = { v: '791' };

  function qa(s, r) { try { return [].slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }

  /* ── ① 미니 지도 — 저작권 박스·확대단추 숨김 ─────────────────────────── */
  function fixMaps() {
    qa('iframe[title="내 위치 지도"], iframe[src*="openstreetmap.org/export/embed"]').forEach(function (f) {
      var host = f.parentElement;
      if (!host) return;
      host.classList.add('rk3-minimap');
      f.style.setProperty('height', 'calc(100% + 34px)', 'important');
      f.style.setProperty('width', '100%', 'important');
    });
    qa('.rk3-minimap .leaflet-control-attribution, .rk3-minimap .leaflet-control-zoom').forEach(function (e) {
      try { e.style.display = 'none'; } catch (e0) {}
    });
  }

  /* ── ② 네이버 미니 프리뷰 (v791 — 완전 투명 · 조그맣게 · NAVER + 입력칸 + 검색) ── */
  var NAV = '<div class="rk-nv" aria-hidden="true">'
    + '<span class="rk-nv-logo">NAVER</span>'
    + '<span class="rk-nv-inp"><i></i><b>▼</b></span>'
    + '<span class="rk-nv-btn">검색</span>'
    + '</div>';

  /* ③ 유튜브 미니 프리뷰 — 영상이 재생 중이지 않은 «글자만 있는» 카드 자리 */
  var YT = '<div class="rk-nv rk-yt" aria-hidden="true">'
    + '<span class="rk-nv-logo"><em>▶</em>YouTube</span>'
    + '<span class="rk-nv-inp"><i></i><b>▼</b></span>'
    + '<span class="rk-nv-btn">검색</span>'
    + '</div>';

  function naverCell(cell) {
    if (!cell) return;
    var host = cell.querySelector('.rkux-cell-bd, .rkla-live-pane, .rkla-live-body') || cell;
    if (!host) return;
    if (host.getAttribute('data-rknv') === '1') return;
    try {
      host.innerHTML = NAV;
      host.setAttribute('data-rknv', '1');
      cell.setAttribute('data-rknv', '1');
    } catch (e) {}
  }
  function fixNaver() {
    qa('[data-uxk="naver"], [data-pane="naver"], .rkla-live-pane[data-pane="naver"]').forEach(naverCell);
  }

  function ytCell(cell) {
    if (!cell) return;
    var host = cell.querySelector('.rkux-cell-bd');
    if (!host) return;
    /* 영상이 이미 재생 중이면(iframe·video) 손대지 않는다 */
    if (host.querySelector('iframe, video')) return;
    if (host.getAttribute('data-rkyt') === '1') return;
    try {
      host.innerHTML = YT;
      host.setAttribute('data-rkyt', '1');
      cell.setAttribute('data-rkyt', '1');
    } catch (e) {}
  }
  function fixYt() {
    qa('.rkux-cell[data-uxk="yt"], .mx-cell[data-uxk="yt"]').forEach(ytCell);
  }

  /* ── ④ 레키 TV 머리줄 ↔ 비율 칩(1:1 · 1:3 · 전체 ⤢) 겹침 0 ───────────── */
  function syncRatioSpace() {
    try {
      var live = document.getElementById('rkla-live');
      var c = document.getElementById('rks13-ctl');
      if (!live) return;
      var on = false;
      if (c && !c.hidden) {
        var cs = getComputedStyle(c);
        var r = c.getBoundingClientRect();
        on = cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 10;
      }
      live.classList.toggle('rk791-has-ratio', on);
    } catch (e) {}
  }

  function tick() { fixMaps(); fixNaver(); fixYt(); syncRatioSpace(); }
  var iv = setInterval(tick, 1400);
  function boot() { tick(); setTimeout(tick, 1200); setTimeout(tick, 3000); setTimeout(tick, 6000); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.addEventListener('resize', function () { setTimeout(tick, 400); }, { passive: true });
  window.rkMini790 = tick;
})();
