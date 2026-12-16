/* ══════════════════════════════════════════════════════════════════════════
   v675 (사장님 지시 2026-12-16) — 12 실시간 출동 위치: TV 모니터 한 화면 + 2단 터치 확대
     · 처음: 위 공통 실시간 지도(#rkl-map-s) 1개 + 아래 좌[고객용]·우[기사님용] 두 칸
     · 좌/우 칸 1번 터치 → 해당 모드 + 지도 1분할(rkl-pane)
     · 그 상태에서 지도 한 번 더 터치(또는 [전체화면] 버튼) → 전면(전체)화면
       · [축소] 또는 [닫기] 로 복귀
     · 공통 지도의 +/−·내 위치 버튼도 여기서 연결한다.
   이모지 금지 — SVG/도형(아이콘은 index.html 의 rk-ico 심볼)만.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkRkl675) return;
  window.__rkRkl675 = 1;

  function $(id) { return document.getElementById(id); }

  /* ── 전면(전체)화면 켜고 끄기 ─────────────────────────────────────────── */
  window.rkRklFull = function (on) {
    var sh = $('rkl-sheet'); if (!sh) return false;
    var cust = $('rkl-pane-cust'), drv = $('rkl-pane-driver');
    var role = (cust && !cust.hidden) ? 'cust' : ((drv && !drv.hidden) ? 'driver' : '');
    if (on && !role) return false;
    if (on) sh.setAttribute('data-rkl-full', '1'); else sh.removeAttribute('data-rkl-full');
    var ttl = $('rkl-fs-ttl');
    if (ttl) ttl.textContent = role === 'driver' ? '기사님용 · 내 위치 보내기' : (role === 'cust' ? '고객용 · 기사님 위치 보기' : '실시간 출동 위치');
    try { document.body.classList.toggle('rkl-full-open', !!on); } catch (e0) {}
    function redraw() {
      try { if (typeof rkLocPaint === 'function') rkLocPaint(); } catch (e1) {}
      try { if (typeof rkLocMapDraw === 'function' && role) rkLocMapDraw(role); } catch (e2) {}
      try { if (typeof rkMvDraw === 'function') { rkMvDraw('rkl-map-c', true); rkMvDraw('rkl-map-d', true); } } catch (e3) {}
    }
    setTimeout(redraw, 50);
    setTimeout(redraw, 240);
    setTimeout(redraw, 520);
    return true;
  };

  /* ── 공통 지도(#rkl-map-s) 확대·축소·내 위치 ─────────────────────────── */
  window.rkLocZoomS = function (d) {
    try {
      var z = rkMvZoom('rkl-map-s', d);
      if (z === -1) { setToast('지도는 ' + (d > 0 ? '최대 ' : '최소 ') + '단계까지 됩니다.'); return false; }
      if (!z) { setToast('아직 표시할 위치가 없습니다.'); return false; }
      setToast('지도 ' + (d > 0 ? '확대' : '축소') + ' (' + z + '단계)');
      return true;
    } catch (e) { return false; }
  };
  window.rkLocRecenterS = function () {
    try {
      var st = window.rkLocMiniSt;
      if (!st || st.lat == null) { setToast('아직 표시할 위치가 없습니다.'); return false; }
      var v = rkMvOf('rkl-map-s');
      if (v) { v.user = false; v.centered = true; }
      try { rkLocMiniSt.centered = true; } catch (e0) {}
      rkMvGlide('rkl-map-s', st.lat, st.lng, 15, 260);
      setToast('내 위치로 지도를 맞췄습니다.');
      return true;
    } catch (e) { return false; }
  };

  /* ── 2단 터치: 1분할 지도 한 번 더 톡 → 전면(전체)화면 ────────────────── */
  var st = { x: 0, y: 0, t: 0 };
  function down(e) {
    try {
      if (e && e.touches && e.touches.length > 1) { st.t = 0; return; }
      var t = (e && e.touches && e.touches[0]) || e;
      if (!t || t.clientX == null) return;
      st.x = t.clientX; st.y = t.clientY; st.t = Date.now();
    } catch (err) {}
  }
  function up(e) {
    try {
      if (!st.t) return;
      if (e && e.touches && e.touches.length) return;   /* 다른 손가락 아직 닿음 = 핀치 */
      var t = (e && e.changedTouches && e.changedTouches[0]) || e;
      var dt = Date.now() - st.t; st.t = 0;
      if (!t || dt > 380) return;
      if (Math.abs(t.clientX - st.x) > 12 || Math.abs(t.clientY - st.y) > 12) return;
      var sh = $('rkl-sheet');
      if (!sh || sh.hidden) return;
      if (sh.getAttribute('data-rkl-full') === '1') return;
      var tg = e.target;
      if (!tg || !tg.closest) return;
      if (tg.closest('button, a, input, .rkn-zoom, .rkn-now, .rkl-fsbtn, .rkl-fsbar')) return;
      var inMap = tg.closest('#rkl-map-c, #rkl-map-d');
      if (!inMap) return;
      var paneOpen = sh.querySelector('#rkl-pane-cust:not([hidden]), #rkl-pane-driver:not([hidden])');
      if (!paneOpen) return;
      if (typeof window.rkRklFull === 'function') window.rkRklFull(true);
    } catch (err2) {}
  }
  document.addEventListener('touchstart', down, { passive: true, capture: true });
  document.addEventListener('touchend', up, { passive: true, capture: true });
  document.addEventListener('touchcancel', function () { st.t = 0; }, { passive: true, capture: true });
  document.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') return; down(e); }, true);
  document.addEventListener('pointerup', function (e) { if (e.pointerType === 'touch') return; up(e); }, true);

})();
