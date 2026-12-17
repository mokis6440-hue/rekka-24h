#!/usr/bin/env python3
# v788 — 내 위치 지도 줌이 저절로 복귀하던 문제 (사장님 실기기 제보 2026-12-18 05:45)
#   ① rk-map-v710 — 손으로 줌·이동하면 자동 중심 복귀(fitMap·loadMe setView) 중지, [내위치]에서만 복귀
#   ② 지도 안 두 손가락 핀치 = 지도 몫 (모니터 분할 핀치와 겹치지 않게)
#   ③ m73327(현위치 시트) — +/− 줌도 '사용자가 직접 본 화면' 으로 기록해 GPS 갱신이 되돌리지 않게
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


MAP = 'assets/rk-map-v710.js'

# ── ① 사용자 조작 감지 + 자동 복귀 중지 ────────────────────────────────────
patch(MAP, [
    ("""  var M = { map: null, layers: null, marks: [], me: null, meMarker: null, meCircle: null, tileOk: 0, lstate: 0, lcbs: [], fitKey: '' };""",
     """  var M = { map: null, layers: null, marks: [], me: null, meMarker: null, meCircle: null, tileOk: 0, lstate: 0, lcbs: [], fitKey: '' };
  /* v788 — 사장님 실기기 제보(2026-12-18 05:45 "내 위치 줌 확대 안 됨, 복귀하려고만 함"):
     손가락 핀치·+/−·끌기로 사장님이 직접 지도를 옮기면 그 화면을 지킨다.
     자동 중심 복귀(fitMap · loadMe · 채널 다시 그리기)는 멈추고, [내위치]·[새로고침]·채널을
     새로 열 때만 내 위치·기본 배율로 돌아간다. */
  var MU = { user: false, prog: 0, said: 0 };
  function mapProgView(ll, z) {
    if (!M.map) return;
    MU.prog++;
    try { M.map.setView(ll, z, { animate: false }); } catch (e0) {}
    finally { MU.prog = 0; }
  }
  function mapProgFit(b) {
    if (!M.map || !window.L) return;
    MU.prog++;
    try { M.map.fitBounds(b, { padding: [22, 22], maxZoom: 16, animate: false }); } catch (e0) {}
    finally { MU.prog = 0; }
  }
  function mapUserMark() {
    if (MU.prog > 0) return;                 /* 앱이 스스로 옮긴 것은 사용자 조작이 아니다 */
    if (MU.user) return;
    MU.user = true;
    if (MU.said) return;
    MU.said = 1;
    try { setToast('지도를 직접 옮기면 자동 복귀를 멈춥니다. [내위치]를 누르면 내 위치로 다시 옵니다.'); } catch (e1) {}
  }
  function mapBindUser() {
    if (!M.map || M.map.__v788u) return false;
    M.map.__v788u = 1;
    try { M.map.on('dragstart', mapUserMark); M.map.on('zoomstart', mapUserMark); } catch (e0) {}
    return true;
  }"""),

    # 지도 만들 때 바로 사용자 조작 감지를 붙인다
    ("""          }).setView([C.geo ? C.geo.lat : 36.4, C.geo ? C.geo.lng : 127.8], C.geo ? 15 : 7);""",
     """          }).setView([C.geo ? C.geo.lat : 36.4, C.geo ? C.geo.lng : 127.8], C.geo ? 15 : 7);
          mapBindUser();"""),

    # MutationObserver — 사장님이 옮긴 화면은 건드리지 않는다
    ("""          try { M.map.invalidateSize(); if (C.mode === 'me') fitMap(); } catch (e0) {}""",
     """          try { M.map.invalidateSize(); if (C.mode === 'me' && !MU.user) fitMap(); } catch (e0) {}"""),

    # fitMap — 사용자 조작 뒤에는 자동 복귀하지 않는다
    ("""  function fitMap() {
    if (!M.map || !window.L) return;""",
     """  function fitMap() {
    if (!M.map || !window.L) return;
    if (MU.user) return;   /* v788 — 사장님이 직접 옮긴 화면은 지킨다([내위치]로만 복귀) */"""),
    ("""      if (pts.length === 1) { M.map.setView(pts[0], 16); return; }
      M.map.fitBounds(L.latLngBounds(pts), { padding: [22, 22], maxZoom: 16, animate: false });""",
     """      if (pts.length === 1) { mapProgView(pts[0], 16); return; }
      mapProgFit(L.latLngBounds(pts));"""),

    # loadMe — 처음 잡을 때만 내 위치·기본 배율로 맞춘다
    ("""        paintMe();
        M.map.setView([C.geo.lat, C.geo.lng], 15);
        loadWhere(C.geo, function () { if (C.open && C.ch === 'map') { loadShops(); } });
        setTimeout(function () { try { M.map.invalidateSize(); } catch (e0) {} M.map.setView([C.geo.lat, C.geo.lng], C.geo && M.map.getZoom() > 17 ? 17 : 15); }, 260);""",
     """        paintMe();
        /* v788 — 사장님이 이미 지도를 옮겼으면 배율·중심을 되돌리지 않는다(핀만 갱신) */
        if (!MU.user) mapProgView([C.geo.lat, C.geo.lng], 15);
        loadWhere(C.geo, function () { if (C.open && C.ch === 'map') { loadShops(); } });
        setTimeout(function () {
          try { if (!M.map) return; M.map.invalidateSize(); } catch (e0) {}
          if (!MU.user) mapProgView([C.geo.lat, C.geo.lng], (M.map && M.map.getZoom() > 17) ? 17 : 15);
        }, 260);"""),

    # +/−/내위치 단추
    ("""      var k = b.getAttribute('data-mz');
      if (k === 'in') M.map.zoomIn();
      else if (k === 'out') M.map.zoomOut();
      else if (k === 'me') { if (C.geo) M.map.setView([C.geo.lat, C.geo.lng], 16); }""",
     """      var k = b.getAttribute('data-mz');
      if (k === 'in') { M.map.zoomIn(); }
      else if (k === 'out') { M.map.zoomOut(); }
      else if (k === 'me') {
        /* v788 — [내위치]를 눌렀을 때만 내 위치·기본 배율로 되돌린다 */
        MU.user = false; MU.said = 0;
        if (C.geo) mapProgView([C.geo.lat, C.geo.lng], 16);
        else loadMe(true);
      }"""),

    # 새로고침 — 버튼을 직접 눌렀을 때도 내 위치로 (명시적 조작)
    ("""      C.geo = null;
      loadMe(true);""",
     """      C.geo = null;
      MU.user = false; MU.said = 0;   /* v788 — 새로고침은 사장님이 직접 누른 것이라 내 위치로 되돌린다 */
      loadMe(true);"""),

    # 채널을 새로 열면 내 위치부터 (새 화면)
    ("""    C.open = 1; C.ch = ch;
    C.mode = (ch === 'search') ? 'sr' : (ch === 'map' ? 'me' : 'wx');""",
     """    C.open = 1; C.ch = ch;
    C.mode = (ch === 'search') ? 'sr' : (ch === 'map' ? 'me' : 'wx');
    if (ch !== (C.prevCh || '')) { MU.user = false; MU.said = 0; }   /* v788 — 채널을 바꿔 열면 내 위치부터 */
    C.prevCh = ch;"""),

    # 검색 모드의 프로그램 이동은 사용자 조작으로 기록되지 않게
    ("""        if (ok && pos) { C.geo = C.geo || pos; paintMe(); if (M.map) M.map.setView([pos.lat, pos.lng], 14); }""",
     """        if (ok && pos) { C.geo = C.geo || pos; paintMe(); if (M.map) mapProgView([pos.lat, pos.lng], 14); }"""),
    ("""      try { M.map.setView([+it.lat, +it.lng], Math.max(16, M.map.getZoom()), { animate: false }); } catch (e1) {}""",
     """      try { MU.prog++; M.map.setView([+it.lat, +it.lng], Math.max(16, M.map.getZoom()), { animate: false }); } catch (e1) {} finally { MU.prog = 0; }"""),
    ("""        try { M.map.setView([pos.lat, pos.lng], 14); } catch (e0) {}
        loadWhere(pos);""",
     """        try { mapProgView([pos.lat, pos.lng], 14); } catch (e0) {}
        loadWhere(pos);"""),

    # 손잡이 — 검사·디버깅용
    ("""    state: function () {
      return {
        auto: {""",
     """    user: function () { return { moved: !!MU.user, prog: MU.prog, zoom: M.map ? M.map.getZoom() : null, lat: M.map ? M.map.getCenter().lat : null, lng: M.map ? M.map.getCenter().lng : null }; },
    state: function () {
      return {
        auto: {"""),
])

# ── ② 지도 안 핀치는 지도 몫 ───────────────────────────────────────────────
patch('assets/rk-map-v710.css', [
    ("""#rk-tv611 .rmm-map { position: absolute; inset: 0; z-index: 1; background: #0b2a44; }""",
     """#rk-tv611 .rmm-map { position: absolute; inset: 0; z-index: 1; background: #0b2a44; }
/* v788 — 지도 «안» 두 손가락 핀치·끌기는 지도 몫 — 모니터 분할 핀치·페이지 확대와 겹치지 않게 */
#rk-tv611 .rmm-map, #rk-tv611 .rmm-map .leaflet-container, #rk-tv611 .rmm-map .leaflet-pane,
#rk-tv611 .rmm-map .leaflet-map-pane, #rk-tv611 .rmm-map .leaflet-tile { touch-action: none; }"""),
])

# ── ③ 모니터 분할 핀치가 지도 칸을 가로채지 않게 ───────────────────────────
patch('assets/rk-ux786.js', [
    ("""      if (t && t.closest && t.closest('iframe, .leaflet-container, .rk-cctv-stage, #cctv-player')) return;""",
     """      /* v788 — 지도 칸(내 위치·주변·CCTV 지도)은 그쪽 핀치가 맡는다 */
      if (t && t.closest && t.closest('iframe, .leaflet-container, .rk-cctv-stage, #cctv-player, .rmm-map, .rkn-map, .vt-map, .cctv-map')) return;"""),
])

# ── ④ 현위치 시트(손으로 만든 지도) — +/− 줌도 '사장님이 본 화면' ───────────
patch('assets/boot/m73327.js', [
    ("""function rkNowZoom(d) {
  var z = rkMvZoom('rkn-map', d);""",
     """function rkNowZoom(d) {
  /* v788 — 단추로 확대·축소한 화면도 사장님이 직접 고른 화면이다 — GPS 갱신이 기본 배율로 돌리지 않게 */
  try { var _zv = rkMvOf('rkn-map'); _zv.user = true; } catch (eZv) {}
  var z = rkMvZoom('rkn-map', d);"""),
    ("""function rkNowRecenter() {
  var v = rkMvOf('rkn-map');
  v.user = false;""",
     """function rkNowRecenter() {
  var v = rkMvOf('rkn-map');
  v.user = false;   /* v788 — [내위치]를 눌렀을 때만 자동 복귀를 다시 켠다 */"""),
    ("""  var z = (v.z || 16) < 16 ? 16 : (v.z || 16);
  rkMvGlide('rkn-map', rkn.lat, rkn.lng, z, 320);""",
     """  var z = (v.z || 16) < 16 ? 16 : (v.z || 16);
  rkn.z = z;
  rkMvGlide('rkn-map', rkn.lat, rkn.lng, z, 320);"""),
])

print('changed:', changed)
