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
  /* v814f — 지도 전체확대(.full) 오버레이: 우상단 [✕ 닫기] 버튼을 항상 보장(누르면 즉시 원래 4+1 복귀) */
  function syncMapFullBtn() {
    var map = mapEl(); if (!map) return;
    var full = map.classList.contains('full');
    var b = $('rk814-mapx');
    if (!b) {
      b = document.createElement('button');
      b.id = 'rk814-mapx'; b.type = 'button'; b.className = 'rk814-mapx'; b.hidden = true;
      b.setAttribute('aria-label', '지도 전체화면 닫기 — 4+1 CCTV 화면으로 돌아갑니다');
      b.innerHTML = '<span aria-hidden="true">✕</span> 닫기';
      b.addEventListener('click', function (e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        try { window.rkCmapFull(false); } catch (e1) {}
        try { if (typeof window.__talkSyncHistory === 'function') window.__talkSyncHistory(); } catch (e2) {}
      });
      try { map.appendChild(b); } catch (e3) {}
    }
    b.hidden = !full;
    try { window.__rkCmapFullState = { full: full, btn: !!b, btnHidden: !!b.hidden, at: Date.now() }; } catch (e4) {}
  }
  function watchMapFull() {
    var map = mapEl(); if (!map) return;
    if (obsMap && obsMap.__el === map) return;
    try { if (obsMap) obsMap.disconnect(); } catch (eD) {}
    obsMap = new MutationObserver(function () { notifyHist(); try { syncMapFullBtn(); } catch (eB0) {} });
    obsMap.__el = map;
    obsMap.observe(map, { attributes: true, attributeFilter: ['class'] });
    notifyHist();
    try { syncMapFullBtn(); } catch (eB1) {}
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

  /* ══ v814 ① 메인 CCTV 영상 바로 아래 1줄 도구 바 (흰 배경) ══════════════════
     [● 녹화] · [📷 캡처] · [＋ 화면 추가] · [↻ 새로고침] — #cctv-duo 바로 뒤·#cctv-room 앞 */
  var TB_ID = 'rk814-cctvtools';
  function ensureToolbar() {
    var pl = $('cctv-player'); if (!pl) return;
    var duo = $('cctv-duo'); if (!duo || !duo.parentNode) return;
    var tb = $(TB_ID);
    if (!tb) {
      tb = document.createElement('div');
      tb.id = TB_ID; tb.className = 'rk814-tb';
      tb.setAttribute('role', 'group'); tb.setAttribute('aria-label', 'CCTV 도구 — 녹화 · 캡처 · 화면 추가 · 새로고침');
      tb.innerHTML = '<button type="button" class="rk814-tbtn rec" id="rk814-rec" aria-label="실시간 영상 녹화 시작·중지"><i class="rk814-dot" aria-hidden="true"></i><span id="rk814-rec-tx">녹화</span></button>'
        + '<button type="button" class="rk814-tbtn" id="rk814-shot" aria-label="지금 화면 캡처(이미지 저장)">📷 캡처</button>'
        + '<button type="button" class="rk814-tbtn" id="rk814-add" aria-label="화면 추가 — 4+1 칸을 늘리기">＋ 화면 추가</button>'
        + '<button type="button" class="rk814-tbtn" id="rk814-refresh" aria-label="주변 CCTV 새로고침">↻ 새로고침</button>';
      tb.addEventListener('click', function (e) {
        var t = e.target; if (!t || !t.closest) return;
        var b = t.closest('.rk814-tbtn'); if (!b) return;
        e.preventDefault(); e.stopPropagation();
        var id = b.id;
        if (id === 'rk814-rec') { try { if (window.rkCctvRecToggle) window.rkCctvRecToggle(); else if (typeof rkCctvRecToggle === 'function') rkCctvRecToggle(); } catch (e0) {} }
        else if (id === 'rk814-shot') { try { if (window.rkCctvShot) window.rkCctvShot(); else if (typeof rkCctvShot === 'function') rkCctvShot(); } catch (e1) {} }
        else if (id === 'rk814-add') { try { if (typeof window.rkRoomAdd === 'function') window.rkRoomAdd(); else if (window.rkRoomSet) window.rkRoomSet(true); } catch (e2) {} }
        else if (id === 'rk814-refresh') { try { if (window.rkCctvAgain) window.rkCctvAgain(); else if (typeof rkCctvAgain === 'function') rkCctvAgain(); } catch (e3) {} }
        try { window.__rk814tb = { id: id, at: Date.now() }; } catch (e4) {}
        paintToolbar();
      });
    }
    /* 위치 고정: #cctv-duo 바로 뒤 · #cctv-room 바로 앞 */
    if (duo.nextSibling !== tb && !(tb.parentNode === duo.parentNode && duo.nextElementSibling === tb)) {
      try { duo.parentNode.insertBefore(tb, duo.nextSibling); } catch (e5) {}
    }
    paintToolbar();
  }
  function paintToolbar() {
    var tb = $(TB_ID); if (!tb) return;
    var rec = false;
    try { rec = !!(window.rkCctv && rkCctv.rec); } catch (e0) {}
    var b = $('rk814-rec'), tx = $('rk814-rec-tx');
    if (b) { b.classList.toggle('on', rec); b.setAttribute('aria-pressed', rec ? 'true' : 'false'); b.setAttribute('aria-label', rec ? '녹화 중지 — 지금 녹화를 멈추고 저장' : '실시간 영상 녹화 시작'); }
    if (tx) tx.textContent = rec ? '녹화 중' : '녹화';
    try { window.__rk814tbState = { rec: rec, shown: !tb.hidden }; } catch (e1) {}
  }

  /* ══ v814 ② 메인 창 에러 안내 문구 딱 1장만 ══════════════════════════════════ */
  function patchStateOnce() {
    if (typeof window.rkCctvState !== 'function' || window.rkCctvState.__rk814) return;
    var orig = window.rkCctvState;
    var w = function (txt) {
      try {
        var st = $('cctv-stage');
        if (txt && st && st.querySelector('.cctv-pane1-fallback')) {
          var b = $('cctv-state'); if (b) b.hidden = true;
          var bl0 = $('cctv-blank'); if (bl0) bl0.hidden = true;
          return;
        }
      } catch (e0) {}
      return orig.apply(this, arguments);
    };
    w.__rk814 = 1;
    try { window.rkCctvState = w; } catch (e1) {}
  }
  function dedupeErr() {
    var st = $('cctv-stage'); if (!st) return;
    var fbs = st.querySelectorAll('.cctv-pane1-fallback');
    for (var i = 1; i < fbs.length; i++) { try { fbs[i].parentNode.removeChild(fbs[i]); } catch (e0) {} }
    if (fbs.length) {
      var s1 = $('cctv-state'); if (s1 && !s1.hidden) s1.hidden = true;
      var bl = $('cctv-blank'); if (bl && !bl.hidden) bl.hidden = true;
    }
  }

  /* ══ v814 ③ 초기 로딩 지연 시 위치 확인 필요 안내 (v829 — 부곡동 기본 좌표·옛 다른지역 좌표로 대신 조회하지 않는다) ══════ */
  var LASTPOS_KEY = 'rk_cctv_lastpos_v1';
  var DEFAULT_POS = { lat: 37.3345, lng: 126.8636, label: '경기 안산시 상록구 부곡동' };
  var geoOpenAt = 0, geoFbTried = false, geoNeedLocAt = 0;
  function posOk(p) { return !!(p && p.lat != null && p.lng != null && isFinite(Number(p.lat)) && isFinite(Number(p.lng)) && Number(p.lat) !== 0 && Number(p.lng) !== 0); }
  function geoFallbackTick() {
    var C = window.rkCctv; if (!C) return;
    if (!sheetOpen()) { geoOpenAt = 0; geoFbTried = false; geoNeedLocAt = 0; return; }
    if (!geoOpenAt) { geoOpenAt = Date.now(); geoFbTried = false; }
    if (posOk(C.point)) {
      if (C.items && C.items.length && !C.point.fallback) {
        try {
          var prevS = localStorage.getItem(LASTPOS_KEY) || '';
          var curObj = { lat: Number(C.point.lat), lng: Number(C.point.lng), label: C.point.label || '', at: Date.now() };
          var prevJ = null; try { prevJ = JSON.parse(prevS || 'null'); } catch (eP) {}
          if (!(prevJ && Math.abs(Number(prevJ.lat) - curObj.lat) < 0.00001 && Math.abs(Number(prevJ.lng) - curObj.lng) < 0.00001 && (Date.now() - Number(prevJ.at || 0)) < 30000)) localStorage.setItem(LASTPOS_KEY, JSON.stringify(curObj));
        } catch (e0) {}
      }
      return;
    }
    if (geoFbTried) return;
    /* v829 — GPS 응답을 6초(권한 확인 중이면 16초) 기다린 뒤에도 못 잡았으면
       안산 부곡동(37.3345,126.8636)이나 30분 전 옛 좌표(다른 지역일 수 있음)로 조회하지 않고,
       «위치 확인 필요 · [현위치] 허용/재시도 · 지역 이름 검색» 안내만 정직하게 띄운다 */
    if (Date.now() - geoOpenAt < 6000) return;
    if (C._geoBusy && (Date.now() - geoOpenAt) < 16000) return;
    geoFbTried = true; geoNeedLocAt = Date.now();
    C.point = null;
    C.items = [];
    try { if (typeof window.rkCctvRender === 'function') window.rkCctvRender(); } catch (eR0) {}
    try { if (typeof window.rkCctvPaint === 'function') window.rkCctvPaint(); } catch (e2) {}
    try {
      var addrEl = $('cctv-addr'); if (addrEl) addrEl.textContent = '위치 확인 필요';
      var couEl = $('cctv-coord'); if (couEl) couEl.textContent = '위도 —, 경도 —';
      if (typeof window.rkCctvListNote === 'function') window.rkCctvListNote('위치 확인 필요 — [현위치]를 눌러 허용하거나 지역 이름(예: 수원)으로 검색해 주세요.');
      if (typeof window.rkCctvBlank === 'function') window.rkCctvBlank(true, '현재 위치를 확인할 수 없어요', '[현위치]를 눌러 위치를 허용하거나, 지역 이름(예: 수원)으로 검색해 주세요.');
    } catch (e2b) {}
    try { window.__rkCctvGeoFb = { at: Date.now(), needLoc: true, honest: true }; } catch (e4) {}
  }

  /* ══ v814 ④ 개별 CCTV 화면 톡 터치 → 100% 전체화면 확대 (구성·비율 그대로) ══════
     · 같은 DOM 요소를 그대로 고정 확대(transform scale) → 글씨·버튼·LIVE 배지·번호 위치 100% 유지
     · [✕]·뒤로가기 → 원래 4+1 자리로 역순 복귀 (talk.html history 'cctv-tile-fs') */
  var TFS = { el: null, k: '0', w0: 0, h0: 0, ov: null, barH: 46, down: null };
  function ensureTfs() {
    if (TFS.ov) return TFS.ov;
    var ov = document.createElement('div');
    ov.id = 'rk814-tilefs'; ov.className = 'rk814-tfs'; ov.hidden = true;
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'CCTV 개별 화면 100% 크게 보기');
    ov.innerHTML = '<div class="rk814-tfs-bar"><b id="rk814-tfs-nm">CCTV</b><span>100% 전체화면 · [✕] 또는 뒤로가기로 원래 자리</span>'
      + '<button type="button" id="rk814-tfs-x" class="rk814-tfs-x" aria-label="크게 보기 닫고 원래 4+1 자리로">✕</button></div>'
      + '<div class="rk814-tfs-measure" id="rk814-tfs-measure" aria-hidden="true"></div>';
    ov.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#rk814-tfs-x')) { e.preventDefault(); e.stopPropagation(); tfsClose(); return; }
      e.preventDefault(); e.stopPropagation();
    });
    /* #cctv-sheet(.reg-sheet z-index 128) 같은 스태킹 컨텍스트 안에 두어야 확대한 타일(z 100060)이 덮개(z 100040) 위에 보인다 */
    var hostOv = $('cctv-sheet') || document.body;
    hostOv.appendChild(ov);
    TFS.ov = ov;
    return ov;
  }
  function tfsLayout() {
    if (!TFS.el || !TFS.ov || TFS.ov.hidden) return;
    var bar = TFS.ov.querySelector('.rk814-tfs-bar');
    var bh = bar ? Math.round(bar.getBoundingClientRect().height) : 46;
    TFS.barH = bh;
    var vw = window.innerWidth || 400, vh = window.innerHeight || 800;
    var availH = Math.max(80, vh - bh);
    var w0 = TFS.w0 || 180, h0 = TFS.h0 || 100;
    var k = Math.min(vw / w0, availH / h0);
    if (!isFinite(k) || k <= 0) k = 1;
    var x = Math.max(0, (vw - w0 * k) / 2), y = bh + Math.max(0, (availH - h0 * k) / 2);
    var el = TFS.el;
    el.style.setProperty('--tfs-w', w0 + 'px');
    el.style.setProperty('--tfs-h', h0 + 'px');
    el.style.setProperty('--tfs-k', k.toFixed(4));
    el.style.setProperty('--tfs-x', x.toFixed(1) + 'px');
    el.style.setProperty('--tfs-y', y.toFixed(1) + 'px');
    try { window.__rkCctvTileFs = { open: true, k: Number(k.toFixed(3)), w0: Math.round(w0), h0: Math.round(h0), vw: vw, vh: vh, name: (el.querySelector('.rkc-rt-nm') || {}).textContent || '' }; } catch (e0) {}
  }
  function tfsOpen(tile) {
    if (!tile || TFS.el) return false;
    var r = tile.getBoundingClientRect();
    if (r.width < 30 || r.height < 20) return false;
    var ov = ensureTfs();
    TFS.el = tile; TFS.w0 = Math.round(r.width); TFS.h0 = Math.round(r.width * 9 / 16);   /* 16:9 표준 화면 프레임(비율 유지 확대) */
    var nm = tile.querySelector('.rkc-rt-nm');
    var nmEl = ov.querySelector('#rk814-tfs-nm'); if (nmEl) nmEl.textContent = (nm && nm.textContent) || 'CCTV 화면';
    ov.hidden = false;
    tile.classList.add('rk814-in-fs');
    tfsLayout();
    try { window.rkHistPushFn('cctv-tile-fs', function () { tfsClose(true); }); } catch (e1) {}
    try { window.__rkCctvTileFsOpen = { k: tile.getAttribute('data-k'), at: Date.now() }; } catch (e2) {}
    return true;
  }
  function tfsClose(silent) {
    var el = TFS.el;
    if (el) {
      el.classList.remove('rk814-in-fs');
      ['--tfs-w', '--tfs-h', '--tfs-k', '--tfs-x', '--tfs-y'].forEach(function (p) { try { el.style.removeProperty(p); } catch (e0) {} });
    }
    TFS.el = null; TFS.down = null;
    if (TFS.ov) TFS.ov.hidden = true;
    try { window.__rkCctvTileFs = { open: false, at: Date.now() }; } catch (e1) {}
    if (!silent) { try { window.rkHistWithdraw('cctv-tile-fs'); } catch (e2) {} }
  }
  function bindTileFs() {
    if (window.__rk814tileBind) return;
    window.__rk814tileBind = 1;
    window.addEventListener('pointerdown', function (e) {
      if (!sheetOpen() || TFS.el) { TFS.down = null; return; }
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('[data-rk900-re]')) { TFS.down = null; return; }   /* v900 — 칸 [↻ 다시 시도] 버튼은 100% 확장 제외 */
      var tile = t.closest('#cctv-room .rkc-rt');
      if (!tile) { TFS.down = null; return; }
      /* v900 — «연동 준비 중(시내도로)» 안내 칸은 100% 확장 금지(까만 화면 방지) */
      if (tile.classList.contains('rkc-city-wait') || tile.getAttribute('data-rk860-kind') === '시내도로') { TFS.down = null; return; }
      TFS.down = { el: tile, x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId };
    }, true);
    window.addEventListener('pointerup', function (e) {
      var d = TFS.down; if (!d) return;
      if (e.target && e.target.closest && e.target.closest('[data-rk900-re]')) { TFS.down = null; return; }
      if (d.id != null && e.pointerId != null && d.id !== e.pointerId) return;
      TFS.down = null;
      var dx = Math.abs(e.clientX - d.x), dy = Math.abs(e.clientY - d.y);
      if (dx > 10 || dy > 10 || (Date.now() - d.t) > 900) return;   /* 드래그(메인으로 끌기)는 기존 유지 */
      if (!d.el || !d.el.parentNode || !d.el.closest('#cctv-room')) return;
      if (d.el.classList.contains('rkc-city-wait') || d.el.getAttribute('data-rk860-kind') === '시내도로') return;
      var ok = tfsOpen(d.el);
      if (ok) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} }
    }, true);
    window.addEventListener('pointercancel', function () { TFS.down = null; }, true);
    window.addEventListener('resize', function () { try { if (TFS.el) tfsLayout(); } catch (e0) {} });
    window.addEventListener('orientationchange', function () { setTimeout(function () { try { if (TFS.el) tfsLayout(); } catch (e0) {} }, 320); });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && TFS.el) { try { ev.preventDefault(); tfsClose(); } catch (e0) {} } }, true);
  }
  window.rkCctvTileFsClose = function () { tfsClose(true); return false; };

  /* ══ v814d ② — 4+1 CCTV 하단 바 [4채널 · ＋화면 · 채팅 · 홈 · 뒤로] 1줄 5버튼 ══
     · ＋화면: rkRoomAdd() — 모바일 4+1 → 6칸(2×3) 화면 추가
     · 채팅: CCTV 창을 접고(rkCctvClose) 바로 레키 채팅 입력칸(#textInput)으로 이동·포커스(투명 모드면 유리 자판도 열림)
     · 4채널 · 홈 · 뒤로: 기존 rkCctvNavGo 그대로 */
  function cctvChatGo() {
    try { if (typeof window.rkCctvClose === 'function') window.rkCctvClose(); } catch (e0) {}
    var focusNow = function () {
      try {
        var inp = document.getElementById('textInput');
        if (!inp) { try { window.__rk814dChatFocus = { at: Date.now(), found: false }; } catch (e5) {} return; }
        try { inp.scrollIntoView({ block: 'center' }); } catch (e1) {}
        try { inp.focus(); } catch (e2) {}
        try { inp.click(); } catch (e3) {}
        var gkb = document.getElementById('glassKb'), rootEl = document.getElementById('talkRoot');
        try { window.__rk814dChatFocus = { at: Date.now(), found: true, active: document.activeElement === inp, gkb: !!(gkb && !gkb.hidden) || !!(rootEl && rootEl.classList.contains('gkb-open')) }; } catch (e4) {}
      } catch (e6) {}
    };
    setTimeout(focusNow, 60);
    setTimeout(focusNow, 260);
    return false;
  }
  function wrapBottomNav() {
    if (typeof window.rkCctvNavGo !== 'function' || window.rkCctvNavGo.__rk814d) return;
    var cur = window.rkCctvNavGo;
    var w = function (k) {
      if (k === 'add') {
        var ok = false;
        try { if (typeof window.rkRoomAdd === 'function') ok = !!window.rkRoomAdd(); } catch (e0) {}
        try { window.__rk814dNav = { key: 'add', at: Date.now(), ok: ok, n: (window.rkRoomState ? window.rkRoomState().count : 0) }; } catch (e1) {}
        return false;
      }
      if (k === 'chat') {
        try { window.__rk814dNav = { key: 'chat', at: Date.now() }; } catch (e2) {}
        return cctvChatGo();
      }
      return cur.apply(this, arguments);
    };
    w.__rk814d = 1;
    window.rkCctvNavGo = w;
  }
  function bottomNavState() {
    var nav = $('cctv-bnav'); if (!nav) return null;
    var R = function (e) { var b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) }; };
    var bs = Array.prototype.slice.call(nav.querySelectorAll('.cnvb'));
    return {
      hidden: !!nav.hidden, rect: R(nav), count: bs.length,
      labels: bs.map(function (b) { return ((b.querySelector('.cnvb-lb') || {}).textContent || b.textContent || '').trim(); }),
      buttons: bs.map(function (b) { return { id: b.id, lb: ((b.querySelector('.cnvb-lb') || {}).textContent || '').trim(), rect: R(b), ic: R(b.querySelector('.cnvb-ic')), oc: b.getAttribute('onclick') || '' }; }),
      vw: window.innerWidth, vh: window.innerHeight,
      sw: document.documentElement.scrollWidth,
      last: window.__rk814dNav || null, chatFocus: window.__rk814dChatFocus || null
    };
  }

  function tick() {
    try { window.__rkCctv813ticks = (window.__rkCctv813ticks || 0) + 1; } catch (eTk) {}
    try { wrapBottomNav(); } catch (eWbn) {}
    try { cleanupControls(); } catch (e0) {}
    try { watchMapFull(); } catch (e1) {}
    try { wrapPaint(); } catch (e2) {}
    try { patchStateOnce(); } catch (e2a) {}
    try { bindTileFs(); } catch (e2b) {}
    if (sheetOpen()) {
      try { ensureToolbar(); } catch (e2c) {}
      try { dedupeErr(); } catch (e2d) {}
      try { syncCounts(); } catch (e3) {}
      try { syncFilter(); } catch (e4) {}
      try { if (window.rkCmap && rkCmap.map && rkCmap.pins && !(rkCmap.clusters && rkCmap.clusters.getLayers().length)) { /* 맵 열린 직후 첫 묶음은 paint 래퍼가 함 */ } } catch (e5) {}
      try { alignControls(); } catch (e6) {}
    } else {
      try { if (TFS.el) tfsClose(); } catch (e2f) {}
    }
    try { geoFallbackTick(); } catch (e2e) {}   /* 닫힘 감지·폴백 재설정까지 매 틱(시트 닫혀도 호출) */
  }
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick); else tick();
    setInterval(tick, 500);
    window.addEventListener('resize', function () { try { alignControls(); } catch (e0) {} });
  } catch (eInit) {}

  /* ══ v814c (steering 153500) — 메인 창 «지금은 어렵습니다»/폴백이면 바로 다음 정상 영상으로 자동 교체 ══ */
  var autoCctv = { since: 0, lastAt: 0, failed: {}, attempts: 0 };
  function cctvMainVideo() { return $('cctv-video'); }
  function cctvFallbackEl() { return document.querySelector('.cctv-pane1-fallback'); }
  function cctvMainHealthy(v) { try { var si = document.getElementById('cctv-still'); if (v && v.style && v.style.display === 'none' && si && si.style.display !== 'none' && si.complete && si.naturalWidth > 0) return true; return !!(v && !v.error && v.readyState >= 2 && (v.currentTime > 0.05 || !v.paused)); } catch (e) { return false; } }
  function clearCctvFallback() {
    try {
      var fbs = document.querySelectorAll('.cctv-pane1-fallback');
      for (var i = 0; i < fbs.length; i++) { if (fbs[i].parentNode) fbs[i].parentNode.removeChild(fbs[i]); }
      var st = $('cctv-state'); if (st && !st.hidden) { try { if (window.rkCctvState) window.rkCctvState(''); } catch (e0) {} }
      var bl = $('cctv-blank'); if (bl && !bl.hidden) bl.hidden = true;
    } catch (e) {}
  }
  function cctvAutoTick() {
    try {
      var sh = $('cctv-sheet');
      if (!sh || sh.hidden || !sheetOpen()) { autoCctv.since = 0; autoCctv.failed = {}; autoCctv.attempts = 0; return; }
      var C = window.rkCctv || null; if (!C) return;
      /* v815n ① — 메인이 4+1 방 칸과 같은 영상을 공유(미러) 중이면 자동 교체하지 않는다
         v818b — 칸이 준비될 때까지 기다리는 중(waiting)에도 교체·오류 표시 금지 */
      if (window.__rkRoomMirror && (window.__rkRoomMirror.on || window.__rkRoomMirror.waiting)) { autoCctv.since = 0; return; }
      var v = cctvMainVideo(), fb = cctvFallbackEl();
      var st = $('cctv-state');
      var tx = (st && !st.hidden) ? String((($('cctv-state-tx') || {}).textContent || '')) : '';
      var badTx = /어렵습니다|어려워요|응답하지\s*않|영상이\s*어렵|다시\s*연결|목록을\s*받지/.test(tx);
      /* v814c — 폴백 카드·«어렵습니다» 표시가 있으면 영상 요소가 옛 프레임을 물고 있어도 실패로 본다 */
      if (!fb && !badTx && cctvMainHealthy(v)) {
        var st0 = $('cctv-state');
        if (st0 && !st0.hidden && /다시 연결|영상 준비/.test((($('cctv-state-tx') || {}).textContent || ''))) { try { if (window.rkCctvState) window.rkCctvState(''); } catch (e1) {} }
        autoCctv.since = 0; autoCctv.failed = {};
        return;
      }
      var bad = !!fb || badTx;
      if (!bad) { autoCctv.since = 0; return; }
      if (!autoCctv.since) autoCctv.since = Date.now();
      if (Date.now() - autoCctv.since < 1500) return;
      if (Date.now() - autoCctv.lastAt < 2600) return;
      var items = C.items || []; if (items.length < 2) return;
      var cur = (C.sel && C.sel.name) ? C.sel.name : '';
      if (cur) autoCctv.failed[cur] = 1;
      var idx = -1, i, pass;
      /* v815h ③ — 정상 스트림 우선 교체: 방에서 살아 있는 칸(healthy) → 정지영상(img) → 다음 순서 */
      var healthyNames = {};
      try {
        var roomSt = (typeof window.rkRoomState === 'function') ? window.rkRoomState() : null;
        if (roomSt && roomSt.states && roomSt.cells) {
          for (i = 0; i < roomSt.cells.length; i++) {
            var stt = roomSt.states[i];
            if (roomSt.cells[i] && stt && (stt.img || stt.w > 0 || stt.ct > 0)) healthyNames[roomSt.cells[i]] = 1;
          }
        }
        var hm = window.__rkRoomHealthy || {};
        for (var hk in hm) { if (hm[hk]) healthyNames[hk] = 1; }
      } catch (eHp) {}
      for (pass = 0; pass < 3 && idx < 0; pass++) {
        for (i = 0; i < items.length; i++) {
          var itc = items[i], nm = itc && itc.name; if (!nm || nm === cur || autoCctv.failed[nm]) continue;
          if (pass === 0 && !healthyNames[nm]) continue;
          if (pass === 1 && !(itc.kind === 'img' || /\.(jpg|jpeg|png)(\?|$)/i.test(String(itc.stream || '')))) continue;
          idx = i; break;
        }
      }
      if (idx < 0) {
        autoCctv.failed = {}; if (cur) autoCctv.failed[cur] = 1;
        for (i = 0; i < items.length; i++) { if (items[i] && items[i].name && items[i].name !== cur) { idx = i; break; } }
      }
      if (idx < 0) return;
      autoCctv.since = Date.now(); autoCctv.lastAt = Date.now(); autoCctv.attempts++;
      clearCctvFallback();
      try { if (window.rkCctvState) window.rkCctvState(''); } catch (e2) {}
      try { window.rkCctvPlay(idx); } catch (e3) {}
      try { window.__rk814cCctvAuto = { at: Date.now(), from: cur, to: (items[idx] && items[idx].name) || '', idx: idx, attempts: autoCctv.attempts, healthy: Object.keys(healthyNames) }; } catch (e4) {}
    } catch (eAll) {}
  }
  try { setInterval(cctvAutoTick, 900); window.rk814cCctvAutoTick = cctvAutoTick; } catch (eAc) {}

  /* 검증용 핸들 */
  window.__rkCctv813api = {
    stats: function () { return { ticks: window.__rkCctv813ticks || 0, lastFilter: lastFilter, open: sheetOpen() }; },
    cluster: function () { return window.__rkCctvCluster || null; },
    clusterPaint: clusterPaint,
    align: alignControls,
    toolbar: function () { return window.__rk814tbState || null; },
    tileFs: function () { return window.__rkCctvTileFs || null; },
    geoFb: function () { return window.__rkCctvGeoFb || null; },
    geoNeedLoc: function () { return geoNeedLocAt || 0; },
    autoSwitch: function () { return window.__rk814cCctvAuto || null; },
    autoState: function () { return { since: autoCctv.since, lastAt: autoCctv.lastAt, attempts: autoCctv.attempts, failed: Object.keys(autoCctv.failed || {}) }; },
    autoTick: cctvAutoTick,
    bottomNav: bottomNavState,
    navGo: function (k) { try { return window.rkCctvNavGo(k); } catch (e0) { return false; } },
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
