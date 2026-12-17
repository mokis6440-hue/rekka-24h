#!/usr/bin/env python3
# v788 — 멀티 모니터「전국 관제 지도」 (사장님 실기기 제보 2026-12-18 05:12)
#   "서울특별시 지도 모니터 한 번의 터치 시 작동 안 됨, 지도 위치는 이미지?"
#   ① 짧은 톡 → 공개 라이브 전국관제 화면 바로 열기 (끌기·+/− 는 지도 조작)
#   ② 내 위치(3D 레키)·시·도 경계·관제 핀을 지도에 바로 그린다 (기본 초록 핀 하나만 보이던 것)
changed = []


def patch(path, pairs):
    s = open(path, encoding='utf-8').read()
    orig = s
    for old, new in pairs:
        if new in s:
            continue
        assert s.count(old) == 1, (path, s.count(old), old[:70])
        s = s.replace(old, new, 1)
    if s != orig:
        open(path, 'w', encoding='utf-8').write(s)
        changed.append(path)
    print('ok', path, len(orig), '->', len(s))


patch('assets/rk-ux786.js', [
    # ── 판본 표시 ────────────────────────────────────────────────────────
    ("""  var V = '786';""",
     """  var V = '788';"""),

    # ── 전국 관제 지도 — 실제 지도(Leaflet)로 그린다 ──────────────────────
    ("""  function multiCellHtml(k, i) {""",
     """  /* ══ ⑦-1 전국 관제 지도 판 — 사장님 지시(2026-12-18 05:12)
     "서울특별시 지도 모니터 한 번의 터치 시 작동 안 됨, 지도 위치는 이미지?"
     ① 바깥 지도(OpenStreetMap embed iframe)는 톡을 먹어 버려 아무 일도 일어나지 않았다
        → 우리 Leaflet 지도로 바꿔 «짧은 톡 = 공개 라이브 전국관제 열기»,
          끌기·+/− 는 그대로 지도 조작(톡으로 새지 않게 직접 가른다)
     ② 위치가 잡혀 있어도 기본 초록 핀만 보이던 것 → 내 위치(3D 레키)·시·도 경계·
        관제 핀(실시간·돌발·관제망)을 바로 그린다 ══ */
  var PMI = { map: null, me: null, prv: null, pin: null, ll: null, pid: 0 };
  function ensureLeaflet788(cb) {
    if (global.L && global.L.map) { cb(true); return; }
    if (ensureLeaflet788.st === 1) { (ensureLeaflet788.q = ensureLeaflet788.q || []).push(cb); return; }
    if (ensureLeaflet788.st === 2) { cb(false); return; }
    ensureLeaflet788.st = 1; ensureLeaflet788.q = [cb];
    function fin(ok) {
      ensureLeaflet788.st = ok ? 3 : 2;
      var qq = ensureLeaflet788.q || []; ensureLeaflet788.q = [];
      for (var i = 0; i < qq.length; i++) { try { qq[i](ok); } catch (e) {} }
    }
    if (!document.getElementById('rk-leaflet-css') && !document.getElementById('rkpb-leaflet-css')) {
      var css = document.createElement('link');
      css.id = 'rk-leaflet-css'; css.rel = 'stylesheet';
      css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(css);
    }
    var js = document.createElement('script');
    js.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    js.onload = function () { fin(!!(global.L && global.L.map)); };
    js.onerror = function () { fin(false); };
    document.head.appendChild(js);
    setTimeout(function () { if (ensureLeaflet788.st === 1) fin(!!(global.L && global.L.map)); }, 8000);
  }
  function pubMeIcon() {
    return global.L.divIcon({
      className: 'mx-pub-me', iconSize: [46, 56], iconAnchor: [23, 48],
      html: '<span class="mx-pub-mepin">'
        + '<img src="assets/opt/rekki-3d-pin-160.webp" width="160" height="160" alt="" decoding="async"'
        + " onerror=\\"this.onerror=null;this.src='assets/rekki-3d-pin.png'\\">"
        + '<b>내 위치</b></span>'
    });
  }
  function pubPinIcon(status) {
    var cls = 'st-' + (status || 'idle');
    return global.L.divIcon({ className: 'mx-pub-pinwrap', iconSize: [0, 0], iconAnchor: [0, 0],
      html: '<span class="mx-pub-pin ' + cls + '"><i></i></span>' });
  }
  function paintPubMe() {
    if (!PMI.map || !global.L) return;
    var ll = userLL();
    if (!PMI.me) PMI.me = global.L.layerGroup().addTo(PMI.map);
    PMI.me.clearLayers();
    try {
      global.L.circle([ll.la, ll.ln], { radius: 900, color: 'rgba(56,189,248,.85)', weight: 1.4, dashArray: '4 6',
        fillColor: 'rgba(56,189,248,.10)', fillOpacity: 1, interactive: false }).addTo(PMI.me);
      global.L.marker([ll.la, ll.ln], { icon: pubMeIcon(), keyboard: false, interactive: false, zIndexOffset: 900 }).addTo(PMI.me);
    } catch (e) {}
    if (!PMI.ll) { PMI.ll = ll; try { mapFitPub(); } catch (e1) {} }
  }
  function paintPubPins() {
    if (!PMI.map || !global.L) return;
    if (!PMI.pin) PMI.pin = global.L.layerGroup().addTo(PMI.map);
    PMI.pin.clearLayers();
    var list = [];
    try { list = (global.RK_PUB && global.RK_PUB.pins) ? (global.RK_PUB.pins() || []) : []; } catch (e) { list = []; }
    for (var i = 0; i < list.length && i < 80; i++) {
      var p = list[i];
      if (!p || p.lat == null || p.lng == null || !isFinite(p.lat) || !isFinite(p.lng)) continue;
      try { global.L.marker([+p.lat, +p.lng], { icon: pubPinIcon(p.status), keyboard: false, interactive: false }).addTo(PMI.pin); } catch (e2) {}
    }
    var n = q('.mx-pubcount');
    if (n) n.textContent = (list.length ? ('관제 ' + list.length + '곳') : '관제 대기');
  }
  function mapFitPub() {
    if (!PMI.map || !global.L) return;
    var ll = userLL();
    PMI.ll = ll;
    try { PMI.map.setView([ll.la, ll.ln], 11, { animate: false }); } catch (e) {}
  }
  function drawPubProv() {
    if (!PMI.map || !global.L) return;
    if (!PMI.prv) PMI.prv = global.L.layerGroup().addTo(PMI.map);
    PMI.prv.clearLayers();
    var GEO = global.RK_PUB_GEO || [];
    for (var i = 0; i < GEO.length; i++) {
      var g = GEO[i];
      if (!g || !g.r) continue;
      for (var j = 0; j < g.r.length; j++) {
        var pts = (g.r[j] || []).map(function (p) { return [p[1], p[0]]; });
        try { global.L.polygon(pts, { color: 'rgba(56,189,248,.45)', weight: 0.9, dashArray: '4 6', fill: false, interactive: false }).addTo(PMI.prv); } catch (e) {}
      }
    }
  }
  function bindPubTap(bd) {
    if (!bd || bd.__v788tap) return;
    bd.__v788tap = 1;
    var t0 = 0, x0 = 0, y0 = 0, moved = 0;
    bd.addEventListener('pointerdown', function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest('.mx-pubz')) return;
      t0 = Date.now(); x0 = ev.clientX; y0 = ev.clientY; moved = 0;
    }, true);
    bd.addEventListener('pointermove', function (ev) {
      if (!t0) return;
      if (Math.abs(ev.clientX - x0) > 9 || Math.abs(ev.clientY - y0) > 9) moved = 1;
    }, true);
    bd.addEventListener('pointerup', function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest('.mx-pubz')) { t0 = 0; return; }
      var dt = Date.now() - t0; t0 = 0;
      if (moved || dt > 420) return;          /* 끌기·길게 누르기는 지도 조작 */
      try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {}
      toast('공개 라이브 전국관제를 엽니다.');
      open('pub');
    }, true);
    bd.addEventListener('pointercancel', function () { t0 = 0; }, true);
  }
  function paintPubMini() {
    var el = $('rkux-multi');
    if (!el) return false;
    var bd = q('.mx-main .rkux-cell-bd', el);
    if (!bd) return false;
    var host = q('.mx-pubmap', bd);
    if (!host) {
      bd.innerHTML = '<div class="mx-pubmap"></div>'
        + '<span class="mx-pubz" role="集团" aria-label="전국 관제 지도 확대·축소">'
        + '<button type="button" data-pz="in" aria-label="지도 확대">+</button>'
        + '<button type="button" data-pz="out" aria-label="지도 축소">−</button></span>'
        + '<span class="mx-pubcount"></span>'
        + '<span class="mx-pubhint">톡 = 전국 관제</span>';
      bd.removeAttribute('data-ok');
      host = q('.mx-pubmap', bd);
    }
    bindPubTap(bd);
    if (host.getAttribute('data-ok') === '1') { paintPubMe(); paintPubPins(); return true; }
    ensureLeaflet788(function (ok) {
      if (!ok) {
        host.innerHTML = '<span class="mx-puboff">지도를 불러오지 못했습니다 — 톡 하면 전국 관제가 열립니다.</span>';
        return;
      }
      if (!PMI.map) {
        var ll = userLL();
        try {
          PMI.map = global.L.map(host, {
            center: [ll.la, ll.ln], zoom: 11, zoomControl: false, attributionControl: false,
            doubleClickZoom: false, tap: true, preferCanvas: true, worldCopyJump: true
          });
          global.L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
            { maxZoom: 18, crossOrigin: true }).addTo(PMI.map);
          drawPubProv();
          mapFitPub();
          setTimeout(function () { try { PMI.map.invalidateSize(); } catch (e) {} }, 220);
        } catch (eM) { PMI.map = null; host.innerHTML = '<span class="mx-puboff">지도를 열지 못했습니다 — 톡 하면 전국 관제가 열립니다.</span>'; return; }
      }
      host.setAttribute('data-ok', '1');
      paintPubMe();
      paintPubPins();
      setTimeout(function () { try { PMI.map.invalidateSize(); } catch (e) {} }, 180);
    });
    return true;
  }
  function pubZoom(d) {
    if (!PMI.map) return false;
    try { if (d > 0) PMI.map.zoomIn(); else PMI.map.zoomOut(); } catch (e) {}
    return false;
  }

  function multiCellHtml(k, i) {"""),

    # ── 엘리먼트 클릭 — 지도 칸·확대/축소 단추 구분 ──────────────────────
    ("""        var cell = t.closest('[data-uxk]');
        if (cell) { ev.preventDefault(); open(cell.getAttribute('data-uxk')); }
      }, true);""",
     """        var zb = t.closest('[data-pz]');
        if (zb) {
          ev.preventDefault(); ev.stopPropagation();
          pubZoom(zb.getAttribute('data-pz') === 'in' ? 1 : -1);
          return;
        }
        /* v788 — 지도 칸은 짧은 톡만 연다(끌기·핀치·확대/축소는 지도 몫, bindPubTap 이 가른다) */
        if (t.closest('.mx-pubmap')) return;
        var cell = t.closest('[data-uxk]');
        if (cell) { ev.preventDefault(); open(cell.getAttribute('data-uxk')); }
      }, true);"""),

    # ── 판을 그릴 때 지도 그리기 ────────────────────────────────────────
    ("""    var bd = q('.mx-main .rkux-cell-bd', el);
    if (bd && !bd.getAttribute('data-ok')) {
      var ll = userLL(), d = 0.9;
      bd.innerHTML = '<iframe loading="lazy" referrerpolicy="no-referrer" title="전국 관제 지도"'
        + ' src="https://www.openstreetmap.org/export/embed.html?bbox=' + (ll.ln - d) + ',' + (ll.la - d)
        + ',' + (ll.ln + d) + ',' + (ll.la + d) + '&layer=mapnik&marker=' + ll.la + ',' + ll.ln + '"></iframe>';
      bd.setAttribute('data-ok', '1');
    }""",
     """    /* v788 — iframe(정지 지도) 대신 우리 지도를 그린다 — 내 위치(3D 레키)·시·도 경계·관제 핀 */
    paintPubMini();"""),
])

# ── CSS ────────────────────────────────────────────────────────────────────
patch('assets/rk-ux786.css', [
    ("""#rkux-multi .mx-main iframe { width: 100%; height: 100%; border: 0; }""",
     """#rkux-multi .mx-main iframe { width: 100%; height: 100%; border: 0; }
/* v788 — 전국 관제 지도 판(우리 Leaflet 지도) · 톡 = 전국 관제 · +/− = 지도 확대/축소 */
#rkux-multi .mx-pubmap { position: absolute; inset: 0; z-index: 1; background: #071628; touch-action: none; }
#rkux-multi .mx-pubmap .leaflet-container,
#rkux-multi .mx-pubmap .leaflet-pane,
#rkux-multi .mx-pubmap .leaflet-tile { touch-action: none; background: #071628; }
#rkux-multi .mx-pubz { position: absolute; right: 4px; top: 4px; z-index: 640; display: inline-flex; flex-direction: column; gap: 3px; }
#rkux-multi .mx-pubz button { width: 22px; height: 22px; border-radius: 6px; border: 1px solid rgba(125, 211, 252, .45);
  background: rgba(8, 26, 46, .88); color: #e0f2fe; font-size: 14px; font-weight: 900; line-height: 1; padding: 0; }
#rkux-multi .mx-pubz button:active { background: #0ea5e9; color: #04121f; }
#rkux-multi .mx-pubcount { position: absolute; left: 4px; bottom: 4px; z-index: 640; font-size: 7.5px; font-weight: 800;
  color: #bae6fd; background: rgba(8, 26, 46, .78); border-radius: 5px; padding: 1px 4px; }
#rkux-multi .mx-pubhint { position: absolute; right: 4px; bottom: 4px; z-index: 640; font-size: 7.5px; font-weight: 800;
  color: #7dd3fc; background: rgba(8, 26, 46, .78); border-radius: 5px; padding: 1px 4px; }
#rkux-multi .mx-puboff { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  padding: 6px; text-align: center; font-size: 8.5px; font-weight: 800; color: #7dd3fc; }
#rkux-multi .mx-pub-me { background: none; border: 0; }
#rkux-multi .mx-pub-mepin { position: relative; display: block; width: 46px; height: 56px; }
#rkux-multi .mx-pub-mepin img { position: absolute; left: 50%; bottom: 0; width: 46px; height: 46px; margin-left: -23px;
  object-fit: contain; filter: drop-shadow(0 2px 4px rgba(0, 0, 0, .5)); }
#rkux-multi .mx-pub-mepin b { position: absolute; left: 50%; top: -9px; transform: translateX(-50%); white-space: nowrap;
  font-size: 7.5px; font-weight: 900; color: #04121f; background: #38bdf8; border-radius: 5px; padding: 0 3px; }
#rkux-multi .mx-pub-pinwrap { background: none; border: 0; }
#rkux-multi .mx-pub-pin { position: relative; display: block; width: 8px; height: 8px; border-radius: 50%;
  background: #38bdf8; box-shadow: 0 0 0 1.5px rgba(4, 18, 31, .8); }
#rkux-multi .mx-pub-pin.st-inc { background: #ef4444; }
#rkux-multi .mx-pub-pin.st-busy { background: #f59e0b; }
#rkux-multi .mx-pub-pin.st-idle { background: #22c55e; }"""),
])

print('changed:', changed)
