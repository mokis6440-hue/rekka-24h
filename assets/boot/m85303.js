/* m85303 — index.html L85303 에서 분리 (v621) */
var rkCmapMore = { cx: null, cy: null, z: null, busy: 0 };
function rkCmapMorePaint() {
  var b = document.getElementById('cctv-more');
  if (!b) return;
  b.classList.add('show');
  var box = document.getElementById('cctv-mapbox');
  if (box && box.hidden) b.classList.remove('show');
}
function rkCmapMoved() {
  var m = rkCmap.map;
  if (!m) return;
  var c = m.getCenter(), z = m.getZoom();
  var first = (rkCmapMore.cx == null);
  var far = first || Math.abs(c.lat - rkCmapMore.cx) > 0.004 || Math.abs(c.lng - rkCmapMore.cy) > 0.004 || z !== rkCmapMore.z;
  var b = document.getElementById('cctv-more');
  rkCmapMorePaint();
  if (b) b.classList.toggle('hot', !first && far);
}
function rkCctvMoreRadius(z) {
  z = (z == null) ? (rkCmap.map ? rkCmap.map.getZoom() : 13) : z;
  if (z >= 15.5) return 15;
  if (z >= 14) return 20;
  if (z >= 13) return 30;
  return 45;
}
function rkCctvLoadMore() {
  var m = rkCmap.map;
  if (!m) { try { rkCmapOpen(); } catch (e0) {} return false; }
  var c = m.getCenter(), la = Number(c.lat), ln = Number(c.lng);
  if (!isFinite(la) || !isFinite(ln)) return false;
  if (rkCmapMore.busy) return false;
  rkCmapMore.busy = 1;
  var km = rkCctvMoreRadius(m.getZoom());
  var b = document.getElementById('cctv-more');
  if (b) { b.disabled = true; b.classList.remove('hot'); }
  var tx = document.getElementById('cctv-more-tx');
  if (tx) tx.textContent = '이 지역 CCTV 불러오는 중…';
  rkCctvListNote('지도 중심 주변 CCTV를 최대 60곳까지 찾는 중…');
  var url = RK_CCTV_API + '/api/cctv?lat=' + la.toFixed(5) + '&lng=' + ln.toFixed(5) + '&radiusKm=' + km + '&limit=60';
  var done = false;
  var fin = function (j) {
    if (done) return;
    done = true;
    rkCmapMore.busy = 0;
    if (b) b.disabled = false;
    if (tx) tx.textContent = '이 지역 CCTV 더 보기';
    var items = (j && j.ok && j.items) ? j.items : null;
    if (!items) {
      rkCctvListNote('이 지역 CCTV를 불러오지 못했습니다 — 잠시 뒤 다시 눌러 주세요.');
      return;
    }
    if (!items.length) {
      rkCctvListNote('이 지역에는 실시간 도로 CCTV가 없습니다 — 지도를 조금 옮기거나 지역 이름으로 찾아보세요.');
      return;
    }
    rkCmapMore.cx = la; rkCmapMore.cy = ln; rkCmapMore.z = m.getZoom();
    rkCctv.items = items;
    try { rkCmap.ringKm = km; } catch (eRK1) {}   /* v620 — 불러온 반경을 지도 원에 그대로 반영 */
    rkCmap.noFit = 1;                      /* 보던 화면 그대로 — 불러온 핀만 새로 찍는다 */
    try { rkCctvRender(); } catch (e1) {}
    try { rkCmapPaint(); } catch (e2) {}
    rkCctvListNote(items.length + '곳 · 지도 중심 가까운 순 · 90초마다 자동 재연결');
    try { setToast('지도 중심 주변 CCTV ' + items.length + '곳을 불러왔습니다 — 핀이나 목록을 누르면 바로 재생됩니다.'); } catch (e3) {}
  };
  try {
    fetch(url, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(fin).catch(function () { fin(null); });
  } catch (e4) { fin(null); }
  return false;
}
function rkCmapFull(on) {
  var mapEl = document.getElementById('cctv-map');
  if (!mapEl) return false;
  var want = (on === false) ? false : !mapEl.classList.contains('full');
  mapEl.classList.toggle('full', want);
  try { document.body.classList.toggle('cctv-map-full', want); } catch (e0) {}
  var tx = document.getElementById('cctv-mapfull-tx');
  if (tx) tx.textContent = want ? '복원' : '확대';
  var ic = document.getElementById('cctv-mapfull-ico');
  if (ic) { var u = ic.querySelector('use'); if (u) u.setAttribute('href', want ? '#i-collapse' : '#i-expand'); }
  var btn = document.getElementById('cctv-mapfull');
  if (btn) { btn.setAttribute('aria-pressed', want ? 'true' : 'false'); btn.hidden = want; }
  var x = document.getElementById('cctv-mapfull-x');
  if (x) x.hidden = !want;
  setTimeout(function () {
    try { if (rkCmap.map) { rkCmap.map.invalidateSize(); rkCmapPaint(); } } catch (e1) {}
    try { rkCmapMorePaint(); } catch (e2) {}
  }, 70);
  return false;
}
try {
  window.rkCmapFull = rkCmapFull; window.rkCctvLoadMore = rkCctvLoadMore;
  window.rkCmapMoved = rkCmapMoved; window.rkCmapMorePaint = rkCmapMorePaint;
} catch (eW579) {}
try {
  document.addEventListener('keydown', function (ev) {
    if (ev && (ev.key === 'Escape' || ev.key === 'Esc')) {
      var mapEl = document.getElementById('cctv-map');
      if (mapEl && mapEl.classList.contains('full')) { rkCmapFull(false); }
    }
  });
} catch (eK579) {}
(function () {
  var el = document.getElementById('cctv-map');
  if (!el || el.__rkTapFs) return;
  el.__rkTapFs = 1;
  var BLOCK = '.cctv-mapctl, .cctv-more, .cctv-maplegend, .cctv-mapmsg, .leaflet-marker-icon, .leaflet-control, .leaflet-popup, .leaflet-marker-pane, .leaflet-popup-pane, .leaflet-shadow-pane, button, a, input, select, textarea';
  var touches = 0, sx = 0, sy = 0, moved = false, multi = false, t0 = 0, tgt = null;
  function isT(ev) { return ev.pointerType === 'touch' || ev.pointerType === 'pen'; }
  function blocked(t) {
    try { return !!(t && t.closest && t.closest(BLOCK)); } catch (e) { return true; }
  }
  el.addEventListener('pointerdown', function (ev) {
    if (isT(ev)) {
      touches++;
      if (touches > 1) { multi = true; return; }
    } else if (ev.button !== 0) { return; }
    sx = ev.clientX; sy = ev.clientY; moved = false; t0 = Date.now(); tgt = ev.target;
  }, true);
  el.addEventListener('pointermove', function (ev) {
    if (multi) { moved = true; return; }
    if (Math.abs(ev.clientX - sx) > 9 || Math.abs(ev.clientY - sy) > 9) moved = true;
  }, true);
  function down1(ev) {
    if (!isT(ev)) return;
    touches = Math.max(0, touches - 1);
    if (touches === 0) multi = false;
  }
  el.addEventListener('pointercancel', down1, true);
  el.addEventListener('pointerup', function (ev) {
    if (isT(ev)) {
      touches = Math.max(0, touches - 1);
      if (multi) { if (touches === 0) multi = false; return; }
    }
    if (moved) return;
    if (!t0 || Date.now() - t0 > 900) return;   /* 오래 눌러 머무는 건 누르기로 안 본다 */
    t0 = 0;
    if (blocked(tgt) || blocked(ev.target)) return;   /* 핀·단추·범례·더 보기는 원래 기능대로 */
    if (el.classList.contains('full')) return;        /* 전체화면은 [복원]·Esc 으로만 나온다 */
    try { rkCmapFull(true); } catch (e) {}
  }, true);
})();
var rkCctvZoom = { s: 1, x: 0, y: 0, on: 0 };
(function () {
  var st = document.getElementById('cctv-stage');
  if (!st) return;
  var d0 = 0, s0 = 1, cx0 = 0, cy0 = 0, x0 = 0, y0 = 0, panX = 0, panY = 0;
  var drag = 0, lastTap = 0, moved = 0;
  function vid() { return document.getElementById('cctv-video'); }
  function player() { return document.getElementById('cctv-player'); }
  function inFull() {
    var p = player();
    return !!(p && !p.hidden && (p.classList.contains('rk-fs') || p.classList.contains('rk-rot')));
  }
  function clamp() {
    if (rkCctvZoom.s < 1) rkCctvZoom.s = 1;
    if (rkCctvZoom.s > 3) rkCctvZoom.s = 3;   /* v812 — 100~300% (3배) 상한 */
    var w = st.clientWidth || 1, h = st.clientHeight || 1;
    var mx = (rkCctvZoom.s - 1) * w / 2, my = (rkCctvZoom.s - 1) * h / 2;
    if (rkCctvZoom.x > mx) rkCctvZoom.x = mx;
    if (rkCctvZoom.x < -mx) rkCctvZoom.x = -mx;
    if (rkCctvZoom.y > my) rkCctvZoom.y = my;
    if (rkCctvZoom.y < -my) rkCctvZoom.y = -my;
  }
  function apply() {
    var v = vid();
    if (!v) return;
    clamp();
    v.style.transformOrigin = 'center center';
    v.style.transform = rkCctvZoom.s === 1 ? '' : ('translate3d(' + rkCctvZoom.x.toFixed(1) + 'px,' + rkCctvZoom.y.toFixed(1) + 'px,0) scale(' + rkCctvZoom.s.toFixed(3) + ')');
    rkCctvZoom.on = rkCctvZoom.s > 1.02 ? 1 : 0;
  }
  window.rkCctvZoomReset = function () {
    rkCctvZoom.s = 1; rkCctvZoom.x = 0; rkCctvZoom.y = 0; rkCctvZoom.on = 0;
    apply();
  };
  window.rkCctvZoomState = function () { return rkCctvZoom.s; };
  function dist(t1, t2) {
    var dx = t1.clientX - t2.clientX, dy = t1.clientY - t2.clientY;
    return Math.sqrt(dx * dx + dy * dy) || 1;
  }
  st.addEventListener('touchstart', function (e) {
    if (!inFull()) return;
    if (e.target && e.target.closest && e.target.closest('button')) return;
    if (e.touches.length === 2) {
      d0 = dist(e.touches[0], e.touches[1]);
      s0 = rkCctvZoom.s;
      x0 = rkCctvZoom.x; y0 = rkCctvZoom.y;
      cx0 = (e.touches[0].clientX + e.touches[1].clientX) / 2;
      cy0 = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      drag = 0; moved = 1;
      try { e.preventDefault(); } catch (eP0) {}
      return;
    }
    if (e.touches.length === 1 && rkCctvZoom.s > 1.02) {
      drag = 1; moved = 0;
      panX = e.touches[0].clientX; panY = e.touches[0].clientY;
    }
  }, { passive: false });
  st.addEventListener('touchmove', function (e) {
    if (!inFull()) return;
    if (e.touches.length === 2) {
      var d = dist(e.touches[0], e.touches[1]);
      var s = s0 * (d / d0);
      if (s < 1) s = 1;
      if (s > 3) s = 3;   /* v812 — 100~300% */
      rkCctvZoom.s = s;
      /* 확대 중심을 손가락 사이에 두고 시야를 맞춘다 */
      var cx = (e.touches[0].clientX + e.touches[1].clientX) / 2;
      var cy = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      var r = st.getBoundingClientRect();
      var ox = (cx - (r.left + r.width / 2)), oy = (cy - (r.top + r.height / 2));
      var k = (s / (s0 || 1)) - 1;
      rkCctvZoom.x = x0 + ox * k;
      rkCctvZoom.y = y0 + oy * k;
      moved = 1;
      apply();
      try { e.preventDefault(); } catch (eP1) {}
      return;
    }
    if (e.touches.length === 1 && drag && rkCctvZoom.s > 1.02) {
      var t = e.touches[0];
      var dx = t.clientX - panX, dy = t.clientY - panY;
      if (Math.abs(dx) + Math.abs(dy) > 3) moved = 1;
      rkCctvZoom.x += dx; rkCctvZoom.y += dy;
      panX = t.clientX; panY = t.clientY;
      apply();
      try { e.preventDefault(); } catch (eP2) {}
    }
  }, { passive: false });
  st.addEventListener('touchend', function (e) {
    if (drag || moved) { try { rkCctv._panAt = Date.now(); } catch (e0) {} }
    drag = 0;
    if (e.touches && e.touches.length) return;
    /* v812 — 더블탭: 1배면 그 자리를 중심으로 2배 확대(100→200%) · 이미 확대 중이면 1배 원위치 */
    if (!moved) {
      var now = Date.now();
      if (now - lastTap < 340) {
        if (rkCctvZoom.s > 1.02) {
          window.rkCctvZoomReset();
          try { setToast('영상을 원래 크기(1배)로 되돌렸습니다.'); } catch (e1) {}
        } else {
          var tt = (e.changedTouches && e.changedTouches[0]) || null;
          var rr = st.getBoundingClientRect();
          var tcx = tt ? tt.clientX : (rr.left + rr.width / 2);
          var tcy = tt ? tt.clientY : (rr.top + rr.height / 2);
          var ss = 2;
          var ox2 = tcx - (rr.left + rr.width / 2), oy2 = tcy - (rr.top + rr.height / 2);
          rkCctvZoom.s = ss; rkCctvZoom.x = -ox2 * (ss - 1); rkCctvZoom.y = -oy2 * (ss - 1);
          apply();
          try { setToast('영상 2배 확대 — 다시 두 번 탭하면 1배로 돌아갑니다.'); } catch (e1b) {}
        }
        lastTap = 0;
        return;
      }
      lastTap = now;
    }
    moved = 0;
  }, { passive: true });
  st.addEventListener('touchcancel', function () { drag = 0; moved = 0; }, { passive: true });
  /* 창을 닫거나 세로로 되돌리면 확대도 함께 풀린다 */
  window.addEventListener('resize', function () { if (!inFull()) window.rkCctvZoomReset(); });
  try { window.rkCctvZoom812 = { state: function () { return { s: rkCctvZoom.s, x: rkCctvZoom.x, y: rkCctvZoom.y, on: !!rkCctvZoom.on }; }, max: 3 }; } catch (eZ812) {}
})();
function rkCctvMvDel(ev, k) {
  if (ev) { try { ev.stopPropagation(); } catch (e0) {} try { ev.preventDefault(); } catch (e1) {} }
  var fav = rkCctv.fav || [];
  var f = fav[k];
  if (!f) return false;
  var tiles = rkCctvMv.tiles || [];
  var t = tiles[k];
  if (t) {
    try { if (t.h) t.h.destroy(); } catch (e2) {}
    try { if (t.v) { t.v.pause(); t.v.removeAttribute('src'); t.v.load(); } } catch (e3) {}
  }
  fav.splice(k, 1);
  rkCctvFavSave();
  try { rkCctvFavRender(); } catch (e4) {}
  try { setToast('관심 CCTV에서 ' + rkCctvFavShort(f.name) + '를 지웠습니다.'); } catch (e5) {}
  if (!fav.length) { try { rkCctvMvClose(false); } catch (e6) {} return false; }
  var grid = document.getElementById('cctv-mv-grid');
  if (!grid) return false;
  var cells = grid.querySelectorAll('.mv-cell');
  if (cells[k]) grid.removeChild(cells[k]);
  var alive = [];
  for (var i = 0; i < tiles.length; i++) if (i !== k) alive.push(tiles[i]);
  var now = grid.children;
  for (i = 0; i < now.length && i < alive.length; i++) {
    var c = now[i];
    c.setAttribute('data-k', i);
    var num = c.querySelector('.mv-tag b');
    if (num) num.textContent = String(i + 1);   /* v579 — 번호도 1·2·3 으로 다시 매긴다 */
    alive[i].el = c;
    alive[i].v = c.querySelector('video');
    alive[i].st = c.querySelector('[data-st]');
    alive[i].i = i;
  }
  rkCctvMv.tiles = alive;
  var cnt = document.getElementById('cctv-mv-cnt');
  if (cnt) cnt.textContent = alive.length + '곳 동시 관제 · 화면에 보이는 칸부터 연결';
  return false;
}
try { window.rkCctvMvDel = rkCctvMvDel; } catch (eMv579) {}