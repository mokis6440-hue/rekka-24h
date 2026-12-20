/* ══════════════════════════════════════════════════════════════════════════════
   rk-cctv-v813.js — CCTV 전체 통일 마감 (2026-12-20 v813)
     ① 지도 우측 상단: [⤢ 확대]·[⤡ 축소] 버그 버튼 삭제 → [◎ 내 위치]만 [일반|위성] 옆에 바짝
     ② 지도 톡 확대(.full) → 안드로이드 뒤로가기 1번에 정확히 원래 4+1 CCTV 화면 복귀
        (talk.html 히스토리 스택 seg 'mf' 와 연동 · index.html 에서는 무해)
     ③ 지도 핀 뭉침 해소 — 줌아웃(<14)이면 가까운 핀끼리 «숫자 원 클러스터», 확대하면 펼침
     ④ 필터 탭 [전체·고속도로·국도] 카메라 아이콘 + 실시간 개수 동기화(틱)
     ⑤ 지도 우측 상단 [일반|위성]·[◎] 나란히 정렬(--rk-tabs-w 측정)
   ★ 프론트 전용 · 새 모듈 없음 — 기존 rkCctv812·rkCmap(rkCmapPaint)·rkRoom773 위에 얹기만 한다.
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkCctv813) return;
  window.__rkCctv813 = 1;

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function mapEl() { return $('cctv-map'); }
  function sheetOpen() {
    var s = $('cctv-sheet'); if (!s || s.hidden) return false;
    try { var cs = getComputedStyle(s); if (cs.display === 'none' || cs.visibility === 'hidden') return false; var r = s.getBoundingClientRect(); return r.width > 0 && r.height > 0; } catch (e) { return false; }
  }

  /* ── ① 지도 우측 상단 버그 버튼 삭제 · [◎ 내 위치]만 남김 ─────────────── */
  function cleanupControls() {
    var map = mapEl(); if (!map) return;
    /* 확대·복원 버그 버튼 2개 완전 삭제(원천 제거) */
    ['cctv-mapfull', 'cctv-mapfull-x'].forEach(function (id) {
      var b = $(id); if (b && b.parentNode) b.parentNode.removeChild(b);
    });
    var ctl = map.querySelector('.cctv-mapctl'); if (!ctl) return;
    /* 혹시 남아 있는 확대/축소 버튼들도 모두 제거 */
    Array.prototype.slice.call(ctl.querySelectorAll('button')).forEach(function (b) {
      var oc = b.getAttribute('onclick') || '';
      if (/rkCmapZoom|rkCmapFull/.test(oc)) { try { b.parentNode.removeChild(b); } catch (e0) {} }
    });
    var here = ctl.querySelector('button');
    if (here && here.id !== 'cctv-herebtn') {
      here.id = 'cctv-herebtn';
      here.setAttribute('aria-label', '현재 위치로 지도 이동 — 내 위치 보기');
      here.setAttribute('title', '내 위치');
    }
    if (ctl.getAttribute('data-rk813') !== '1') {
      ctl.setAttribute('data-rk813', '1');
      ctl.classList.add('rk813-ctl');
    }
    alignControls();
  }
  function alignControls() {
    var map = mapEl(); if (!map) return;
    var tabs = map.querySelector('.cctv-maptabs');
    var ctl = map.querySelector('.cctv-mapctl');
    if (!tabs || !ctl) return;
    var tw = Math.round(tabs.getBoundingClientRect().width);
    if (tw > 0) {
      map.style.setProperty('--rk-tabs-w', tw + 'px');
      ctl.style.right = '';
    }
  }

  /* ── ② 지도 톡 확대 → 뒤로가기: talk 히스토리('mf') 와 연동 ────────────── */
  var obsMap = null, histT = 0;
  function notifyHist() {
    if (histT) return;
    histT = setTimeout(function () {
      histT = 0;
      try { if (typeof window.__talkSyncHistory === 'function') window.__talkSyncHistory(); } catch (e0) {}
    }, 24);
  }
  function watchMapFull() {
    var map = mapEl(); if (!map) return;
    if (obsMap && obsMap.__el === map) return;
    try { if (obsMap) obsMap.disconnect(); } catch (eD) {}
    obsMap = new MutationObserver(function () { notifyHist(); });
    obsMap.__el = map;
    obsMap.observe(map, { attributes: true, attributeFilter: ['class'] });
    notifyHist();
  }

  /* ── ③ 핀 클러스터(줌아웃 묶음 · 확대 펼침) ─────────────────────────────── */
  var CLUSTER_MAX_ZOOM = 14;     /* 이 줌보다 작으면(멀리 보면) 묶음 */
  var CLUSTER_RADIUS = 48;       /* 화면 픽셀 반경 안의 핀끼리 한 묶음 */

  function ensureClusterLayer(m) {
    try {
      if (!window.L || !m) return null;
      if (!rkCmap.clusters) {
        rkCmap.clusters = L.layerGroup().addTo(m);
        m.on('zoomend', function () { setTimeout(function () { try { window.rkCmapPaint(); } catch (e0) {} }, 40); });
        m.on('moveend', function () {
          var mm = mapEl();
          if (mm && mm.classList.contains('full') === false && rkCmap && rkCmap.clusters && rkCmap.clusters.getLayers().length) {
            /* 이동이 끝나면 묶음을 다시 계산(보이는 위치 기준) */
            setTimeout(function () { try { clusterPaint(); } catch (e0) {} }, 40);
          }
        });
      }
      if (!m.hasLayer(rkCmap.clusters)) rkCmap.clusters.addTo(m);
      return rkCmap.clusters;
    } catch (e) { return null; }
  }

  function clusterPaint() {
    var m = rkCmap && rkCmap.map;
    if (!m || !window.L || !rkCmap.pins) return;
    var layer = ensureClusterLayer(m);
    if (!layer) return;
    var map = mapEl();
    var filter = (map && map.getAttribute('data-roadfilter')) || 'all';
    var markers = (rkCmap.pins.getLayers ? rkCmap.pins.getLayers() : []);
    var i, j;
    /* 이전 숨김 해제 */
    for (i = 0; i < markers.length; i++) {
      var el0 = markers[i].getElement && markers[i].getElement();
      if (el0) el0.classList.remove('rk813-cl');
    }
    layer.clearLayers();
    var z = m.getZoom();
    var pts = [];
    for (i = 0; i < markers.length; i++) {
      var mk = markers[i], el = mk.getElement && mk.getElement();
      if (!el) continue;
      var pe = el.querySelector ? el.querySelector('.cctv-pin') : null;
      var rd = pe ? (pe.getAttribute('data-road') || 'etc') : 'etc';
      if (filter !== 'all' && rd !== filter) continue;
      var ll = mk.getLatLng ? mk.getLatLng() : null; if (!ll) continue;
      var p = m.latLngToLayerPoint(ll);
      pts.push({ mk: mk, el: el, p: p, lat: ll.lat, lng: ll.lng });
    }
    window.__rkCctvCluster = { on: z < CLUSTER_MAX_ZOOM, zoom: z, clusters: 0, pins: pts.length, filter: filter };
    if (z >= CLUSTER_MAX_ZOOM || pts.length < 2) return;
    var used = new Array(pts.length);
    var groups = [];
    for (i = 0; i < pts.length; i++) {
      if (used[i]) continue;
      var grp = [i]; used[i] = true;
      for (j = i + 1; j < pts.length; j++) {
        if (used[j]) continue;
        var dx = pts[i].p.x - pts[j].p.x, dy = pts[i].p.y - pts[j].p.y;
        if (Math.sqrt(dx * dx + dy * dy) <= CLUSTER_RADIUS) { grp.push(j); used[j] = true; }
      }
      groups.push(grp);
    }
    groups.forEach(function (g) {
      if (g.length < 2) return;
      var sLat = 0, sLng = 0;
      g.forEach(function (gi) { pts[gi].el.classList.add('rk813-cl'); sLat += pts[gi].lat; sLng += pts[gi].lng; });
      var clat = sLat / g.length, clng = sLng / g.length;
      var cnt = g.length;
      var cmk = L.marker([clat, clng], {
        keyboard: false, zIndexOffset: 600,
        icon: L.divIcon({
          className: 'cctv-clusterwrap',
          html: '<span class="cctv-cluster" role="button" aria-label="CCTV ' + cnt + '곳 묶음 — 톡 하면 펼쳐 보기"><b>' + cnt + '</b><i>곳</i></span>',
          iconSize: [42, 42], iconAnchor: [21, 21]
        })
      });
      cmk.on('click', (function (gg) {
        return function () {
          var b = [];
          gg.forEach(function (gi) { b.push([pts[gi].lat, pts[gi].lng]); });
          try { m.fitBounds(b, { padding: [56, 56], maxZoom: 16 }); } catch (eFb) {}
          return false;
        };
      })(g));
      (function (gg) {
        var elc = cmk.getElement && cmk.getElement();
        if (!elc || elc.__rkClTap) return;
        elc.__rkClTap = 1;
        elc.addEventListener('touchstart', function (e) { try { e.stopPropagation(); } catch (e0) {} }, { passive: true });
        elc.addEventListener('touchend', function (e) {
          try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
          var b = []; gg.forEach(function (gi) { b.push([pts[gi].lat, pts[gi].lng]); });
          try { m.fitBounds(b, { padding: [56, 56], maxZoom: 16 }); } catch (eFb) {}
        }, { passive: false });
      })(g);
      cmk.addTo(layer);
    });
    window.__rkCctvCluster.clusters = layer.getLayers().length;
  }

  function wrapPaint() {
    var cur = window.rkCmapPaint;
    if (typeof cur !== 'function' || cur.__rk813w) return;
    /* v812 래퍼(__rk812w)가 먼저 씌워진 뒤에 우리 래퍼를 씌운다(개수 갱신 유지) */
    if (!cur.__rk812w) return;
    var w = function () {
      var r = cur.apply(this, arguments);
      try { clusterPaint(); } catch (e0) {}
      try { syncCounts(); } catch (e1) {}
      return r;
    };
    w.__rk813w = 1; w.__rk812w = 1;
    window.rkCmapPaint = w;
  }

  /* ── ④ 필터 탭 실시간 개수 동기화 ───────────────────────────────────────── */
  function syncCounts() {
    var box = $('cctv-roadtabs'); if (!box) return;
    var items = (window.rkCctv && rkCctv.items) || [];
    var api = window.__rkCctv812api;
    var rk = (api && api.roadKind) ? api.roadKind : function (n) { var s = String(n || ''); if (/국도/.test(s)) return 'natl'; if (/선\]|고속도로|고속|IC|JC/.test(s)) return 'hi'; return 'etc'; };
    var c = { all: 0, hi: 0, natl: 0 };
    for (var i = 0; i < items.length; i++) {
      if (!isFinite(Number(items[i].lat)) || !isFinite(Number(items[i].lng))) continue;
      c.all++;
      var k = rk(items[i].name || '');
      if (k === 'hi') c.hi++; else if (k === 'natl') c.natl++;
    }
    var bs = box.querySelectorAll('button[data-road]');
    for (var j = 0; j < bs.length; j++) {
      var b = bs[j], key = b.getAttribute('data-road') || 'all';
      var ce = b.querySelector('.rt-cnt'); if (ce && ce.textContent !== String(c[key] || 0)) ce.textContent = String(c[key] || 0);
      if (!b.querySelector('.rt-ico')) {
        var svgNS = 'http://www.w3.org/2000/svg';
        var sv = document.createElementNS(svgNS, 'svg');
        sv.setAttribute('class', 'rk-ico rt-ico'); sv.setAttribute('width', '11'); sv.setAttribute('height', '11'); sv.setAttribute('aria-hidden', 'true');
        var us = document.createElementNS(svgNS, 'use'); us.setAttribute('href', '#i-cctv'); sv.appendChild(us);
        b.insertBefore(sv, b.firstChild);
      }
      if (!b.querySelector('.rt-lb')) {
        var lb = document.createElement('span'); lb.className = 'rt-lb';
        lb.textContent = b.textContent.replace(/\d+/g, '').trim();
        b.insertBefore(lb, b.querySelector('.rt-cnt') || null);
      }
      if (!b.querySelector('.rt-cnt')) { var cn = document.createElement('b'); cn.className = 'rt-cnt'; cn.textContent = String(c[key] || 0); b.appendChild(cn); }
    }
    var map = mapEl(); var f = (map && map.getAttribute('data-roadfilter')) || 'all';
    var camN = $('cctv-cam-n'); if (camN) { var want = String(c[f === 'hi' ? 'hi' : (f === 'natl' ? 'natl' : 'all')]); if (camN.textContent !== want) camN.textContent = want; }
  }

  /* 필터 변경 시 클러스터 다시 계산(필터된 핀만 묶음) */
  var lastFilter = '';
  function syncFilter() {
    var map = mapEl(); if (!map) return;
    var f = map.getAttribute('data-roadfilter') || 'all';
    if (f !== lastFilter) { lastFilter = f; try { clusterPaint(); } catch (e0) {} }
  }

  function tick() {
    try { window.__rkCctv813ticks = (window.__rkCctv813ticks || 0) + 1; } catch (eTk) {}
    try { cleanupControls(); } catch (e0) {}
    try { watchMapFull(); } catch (e1) {}
    try { wrapPaint(); } catch (e2) {}
    if (sheetOpen()) {
      try { syncCounts(); } catch (e3) {}
      try { syncFilter(); } catch (e4) {}
      try { if (window.rkCmap && rkCmap.map && rkCmap.pins && !(rkCmap.clusters && rkCmap.clusters.getLayers().length)) { /* 맵 열린 직후 첫 묶음은 paint 래퍼가 함 */ } } catch (e5) {}
      try { alignControls(); } catch (e6) {}
    }
  }
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick); else tick();
    setInterval(tick, 500);
    window.addEventListener('resize', function () { try { alignControls(); } catch (e0) {} });
  } catch (eInit) {}

  /* 검증용 핸들 */
  window.__rkCctv813api = {
    stats: function () { return { ticks: window.__rkCctv813ticks || 0, lastFilter: lastFilter, open: sheetOpen() }; },
    cluster: function () { return window.__rkCctvCluster || null; },
    clusterPaint: clusterPaint,
    align: alignControls,
    controls: function () {
      var map = mapEl(); if (!map) return null;
      var ctl = map.querySelector('.cctv-mapctl');
      return {
        buttons: ctl ? Array.prototype.map.call(ctl.querySelectorAll('button'), function (b) { return b.id || (b.getAttribute('onclick') || ''); }) : [],
        zoomBtns: document.querySelectorAll('#cctv-sheet .cctv-mapctl button[onclick*="rkCmapZoom"]').length,
        fullBtn: !!$('cctv-mapfull'), fullX: !!$('cctv-mapfull-x'),
        here: !!$('cctv-herebtn')
      };
    }
  };
})();
