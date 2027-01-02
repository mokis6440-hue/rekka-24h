/* ══════════════════════════════════════════════════════════════════════════
   v614 — 원링크 3자 관제 · 전국 레이더 · 통합 2분할(CCTV + 지역지도)
        · 2분할 음성상담(#rk-vs) · 대문 01/12 타일 연결 · 레키 말하기 · 내비 바로가기
   파일 하나로 화면(HTML)·동작(JS)을 모두 넣는다(CSS 는 onelink-v614.css).
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var API = 'https://rekka-fleet.mokis6440.workers.dev';
  var CAM = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var ADMIN_KEY = '4984';
  var S = {
    me: null, meName: '', meFull: '', meGu: '', meCity: '',
    cams: [], camIdx: 0, two: true, code: '', role: '', data: null,
    layers: { who: 1, cctv: 1, area: 1 },
    voice: 1, map: null, bound: null, timer: null, rec: [], recT: 0, recTimer: null,
    nc: { items: [], sel: null, view: 'radar', map: null, layers: {}, surge: 0, voice: 1, timer: null, speakAt: 0, cctv: [], know: {} },
    sr: null, srOn: false, splitDone: false
  };

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function esc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function toast(t) { try { if (window.setToast) { window.setToast(t); return; } } catch (e) {} try { console.log('[rk]', t); } catch (e2) {} }
  function api(path, opt) {
    return fetch(API + path, opt || null).then(function (r) { return r.json(); });
  }
  function post(path, body) {
    return api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  }
  function haversine(a, b, c, d) {
    var R = 6371, t = Math.PI / 180;
    var dLat = (c - a) * t, dLng = (d - b) * t;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a * t) * Math.cos(c * t) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  function mins(km) { return Math.max(1, Math.round((km / 42) * 60)); }
  function ageText(sec) {
    sec = Math.max(0, Number(sec) || 0);
    if (sec < 60) return Math.floor(sec) + '초';
    var m = Math.floor(sec / 60);
    if (m < 60) return m + '분 ' + String(Math.floor(sec % 60)).padStart(2, '0') + '초';
    return Math.floor(m / 60) + '시간 ' + (m % 60) + '분';
  }
  function clock() {
    var d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ':' + String(d.getSeconds()).padStart(2, '0');
  }

  /* ══════════════════════════════════════════════════════════════════════
     ① 내 위치 · 지역 이름 · 행정경계
     ══════════════════════════════════════════════════════════════════════ */
  function getMe(cb, force) {
    if (S.me && !force) { cb(S.me); return; }
    var done = false;
    function fin(p) {
      if (done) return; done = true;
      if (p) S.me = p;
      cb(S.me || null);
    }
    if (!navigator.geolocation) {
      try {
        if (typeof lastLat === 'number' && typeof lastLng === 'number' && isFinite(lastLat) && isFinite(lastLng)) {
          S.me = { lat: lastLat, lng: lastLng, acc: 0 };
        }
      } catch (e0) {}
      fin(S.me);
      return;
    }
    try {
      navigator.geolocation.getCurrentPosition(function (pos) {
        fin({ lat: pos.coords.latitude, lng: pos.coords.longitude, acc: pos.coords.accuracy || 0 });
      }, function () {
        try {
          if (typeof lastLat === 'number' && typeof lastLng === 'number' && isFinite(lastLat) && isFinite(lastLng)) {
            S.me = S.me || { lat: lastLat, lng: lastLng, acc: 0 };
          }
        } catch (e1) {}
        fin(S.me);
      }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 });
    } catch (e2) { fin(S.me); }
  }
  function whereName(lat, lng, cb) {
    var key = 'rkgeo:where:' + lat.toFixed(3) + ',' + lng.toFixed(3);
    try {
      var c = JSON.parse(localStorage.getItem(key) || 'null');
      if (c && c.ok && (Date.now() - c.ms) < 86400000) { applyWhere(c); if (cb) cb(c); return; }
    } catch (e) {}
    api('/api/geo/where?lat=' + lat.toFixed(5) + '&lng=' + lng.toFixed(5)).then(function (j) {
      if (j && j.ok) {
        j.ms = Date.now();
        try { localStorage.setItem(key, JSON.stringify(j)); } catch (e) {}
        applyWhere(j);
        if (cb) cb(j);
      } else if (cb) cb(null);
    }).catch(function () { if (cb) cb(null); });
  }
  function applyWhere(j) {
    S.meName = j.name || '';
    S.meGu = j.gu || '';
    S.meCity = j.city || '';
    S.meFull = j.full || [S.meName, S.meGu, S.meCity].filter(Boolean).join(' ');
    try { duoStrip(); olStrip(); duoRegion(); } catch (e) {}
  }
  function boundaryAt(lat, lng, cb) {
    var nm = S.meName || '';
    var key = 'rkgeo:b:' + (nm || (lat.toFixed(2) + ',' + lng.toFixed(2)));
    try {
      var c = JSON.parse(localStorage.getItem(key) || 'null');
      if (c && c.ok && c.rings && c.rings.length && (Date.now() - c.ms) < 604800000) { if (cb) cb(c); return; }
    } catch (e) {}
    api('/api/geo/boundary?lat=' + lat.toFixed(5) + '&lng=' + lng.toFixed(5) + (nm ? '&name=' + encodeURIComponent(nm) : '')).then(function (j) {
      if (j && j.ok && j.rings && j.rings.length) {
        j.ms = Date.now();
        try { localStorage.setItem(key, JSON.stringify(j)); } catch (e) {}
      }
      if (cb) cb(j);
    }).catch(function () { if (cb) cb(null); });
  }

  /* ══════════════════════════════════════════════════════════════════════
     ② CCTV 목록 · 영상 재생
     ══════════════════════════════════════════════════════════════════════ */
  function camsNear(lat, lng, cb, km) {
    var url = CAM + '/api/cctv?lat=' + Number(lat).toFixed(5) + '&lng=' + Number(lng).toFixed(5)
      + '&radiusKm=' + (km || 20) + '&limit=30';
    fetch(url, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      cb(j && j.ok && j.items ? j.items : [], j && j.ok ? '' : 'api');
    }).catch(function () { cb([], 'net'); });
  }
  function leaflet(cb) {
    if (window.L && window.L.map) return cb(true);
    if (typeof window.dspLeaflet === 'function') { try { window.dspLeaflet(cb); return; } catch (e) {} }
    cb(false);
  }
  function hlsPlay(v, url, st) {
    try {
      if (v.canPlayType && v.canPlayType('application/vnd.apple.mpegurl')) {
        v.src = url; v.play().catch(function () {}); if (st) st.hidden = true; return;
      }
    } catch (e) {}
    function withHls(cb) {
      if (window.Hls) return cb();
      if (typeof window.rkCctvHls === 'function') { try { window.rkCctvHls(cb); return; } catch (e) {} }
      var s = document.createElement('script');
      s.src = 'assets/hls.min.js?v=557';
      s.onload = function () { cb(); };
      document.head.appendChild(s);
    }
    withHls(function () {
      if (!window.Hls || !Hls.isSupported()) { try { v.src = url; v.play().catch(function () {}); } catch (e) {} return; }
      try { if (v._rkHls) { v._rkHls.destroy(); } } catch (e0) {}
      var h = new Hls({ enableWorker: true, maxBufferLength: 20, liveSyncDurationCount: 4 });
      v._rkHls = h;
      h.on(Hls.Events.MANIFEST_PARSED, function () { try { v.play().catch(function () {}); } catch (e) {} if (st) st.hidden = true; });
      h.on(Hls.Events.ERROR, function (ev, d) {
        if (d && d.fatal && st) { st.textContent = '다시 연결 중…'; st.hidden = false; }
      });
      try { h.loadSource(url); h.attachMedia(v); } catch (e2) {}
    });
  }

  /* ══════════════════════════════════════════════════════════════════════
     ③ 통합 2분할 — 12 실시간 위치 (실시간 도로 CCTV + 지역 지도)
     v617 — 01 고속도로 CCTV 는 전용 4분할 CCTV 창(#cctv-sheet · rkCctvOpen)으로
     되돌렸다. 통합 2분할은 12 실시간 위치(openLocTrack)에서만 열린다.
     ══════════════════════════════════════════════════════════════════════ */
  function duoHtml() {
    return ''
      + '<div class="du-head">'
      + '  <button type="button" class="du-back" onclick="rkDuoClose()" aria-label="닫기">←</button>'
      + '  <b>실시간 위치 · 도로 CCTV</b>'
      + '  <span class="du-sub">3자 원링크 · 지역 지도</span>'
      + '  <span class="du-live"><i></i>실시간</span>'
      + '  <button type="button" class="du-x" onclick="rkDuoClose()" aria-label="닫기">✕</button>'
      + '</div>'
      + '<div class="du-body">'
      + '  <section class="du-video">'
      + '    <div class="du-vh"><span class="du-vt">실시간 도로 CCTV</span><span class="du-cam" id="du-cam">내 주변 카메라</span>'
      + '      <div class="du-vb">'
      + '        <button type="button" id="du-prev" onclick="rkDuoSwipe(-1)" aria-label="이전 카메라">‹</button>'
      + '        <span id="du-pg">1/2</span>'
      + '        <button type="button" id="du-next" onclick="rkDuoSwipe(1)" aria-label="다음 카메라">›</button>'
      + '        <button type="button" id="du-2ch" class="on" onclick="rkDuoCh(2)">2창</button>'
      + '        <button type="button" id="du-1ch" onclick="rkDuoCh(1)">1창</button>'
      + '        <button type="button" id="du-rec" onclick="rkDuoRec()">녹화</button>'
      + '        <button type="button" id="du-shot" onclick="rkDuoShot()">촬영</button>'
      + '        <button type="button" id="du-fs" onclick="rkDuoFs()">전체화면</button>'
      + '      </div></div>'
      + '    <div class="du-screen two" id="du-screen">'
      + '      <div class="du-slot" data-i="0"><video playsinline muted autoplay></video><span class="du-sl-nm"></span></div>'
      + '      <div class="du-slot" data-i="1"><video playsinline muted autoplay></video><span class="du-sl-nm"></span></div>'
      + '      <div class="du-rec-badge" id="du-recb"><i></i><span id="du-rect">녹화 0:00</span></div>'
      + '      <div class="du-empty" id="du-empty">내 주변 실시간 도로 CCTV를 찾는 중입니다…</div>'
      + '    </div>'
      + '    <div class="du-strip" id="du-strip">'
      + '      <span class="ds-me">🔵 내 위치 <b id="du-me">확인 중</b></span>'
      + '      <span class="ds-drv">🚛 기사 <b id="du-drv">—</b></span>'
      + '      <span class="ds-cus">🆘 고객 <b id="du-cus">—</b></span>'
      + '      <button type="button" class="du-share" onclick="rkDuoShare()">원링크 공유</button>'
      + '    </div>'
      + '  </section>'
      + '  <section class="du-mapwrap">'
      + '    <div class="du-layers">'
      + '      <button type="button" class="on" data-l="all" onclick="rkDuoLayer(\'all\')">' + rkIcoHtml(BI.all, 'xs') + '전체</button>'
      + '      <button type="button" class="on" data-l="who" onclick="rkDuoLayer(\'who\')">' + rkIcoHtml(BI.who, 'xs') + '기사·고객</button>'
      + '      <button type="button" class="on" data-l="cctv" onclick="rkDuoLayer(\'cctv\')">' + rkIcoHtml(BI.cctv, 'xs') + 'CCTV</button>'
      + '      <button type="button" class="on" data-l="area" onclick="rkDuoLayer(\'area\')">' + rkIcoHtml(BI.area, 'xs') + '구역 경계</button>'
      + '      <button type="button" class="here" id="du-here" onclick="rkDuoHere()">' + rkIcoHtml(BI.here, 'xs') + '내 위치로</button>'
      + '      <button type="button" onclick="rkDuoMic()" id="du-mic" aria-label="레키 말하기 — 누르면 듣기 시작">' + rkMicIcon(false) + '<span class="dumic-lb">레키 말하기</span></button>'
      + '      <button type="button" onclick="rkDuoNavi()" id="du-navi">' + rkIcoHtml(BI.navi, 'xs') + '내비</button>'
      + '    </div>'
      + '    <div class="du-map" id="du-map"></div>'
      + '    <div class="du-region" id="du-region" hidden></div>'
      + '    <div class="du-mapnote" id="du-note">지역 경계를 불러오는 중…</div>'
      + '  </section>'
      + '</div>';
  }

  /* ── v620 (사장님 지시 2026-12-16) — 지도 위 아이콘 모두 레키로 통일 ───────────
     · 지도 필터 칩·[내 위치로]·[내비]는 레키 얼굴 + 작은 기능 배지
     · 카메라·기사·고객 핀은 원래 그림을 남기고 오른쪽 아래 레키 배지로 ‘레키 지도’임을 밝힌다 */
  function rkBadge() {
    /* v909 (#234580 «모든지도 레키삭제») — 지도 핀의 레키 배지 제거 (깨끗한 기본 핀만) */
    return '';
  }
  window.rkDuoBadge = rkBadge;
  var BI = {
    all: '<rect x="3" y="3" width="7.6" height="7.6" rx="1.7"/><rect x="13.4" y="3" width="7.6" height="7.6" rx="1.7"/><rect x="3" y="13.4" width="7.6" height="7.6" rx="1.7"/><rect x="13.4" y="13.4" width="7.6" height="7.6" rx="1.7"/>',
    who: '<circle cx="9" cy="8" r="3.2"/><path d="M3.4 20c0-3.1 2.5-5.2 5.6-5.2S14.6 16.9 14.6 20"/><circle cx="17.2" cy="9.2" r="2.6"/><path d="M15 14.6c2.9-.5 5.6 1.4 5.6 4.6"/>',
    cctv: '<path d="M3 8.5h11.5a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H3z"/><path d="M16.5 11.2 21 8.6v8.8l-4.5-2.6z"/>',
    area: '<path d="M4 8c4-4 12-4 16 0" stroke-dasharray="3 3"/><path d="M4 16c4 4 12 4 16 0" stroke-dasharray="3 3"/>',
    here: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    navi: '<path d="M4 20 20 4l-5.5 16-3.4-6.6z"/>'
  };
  function rkIcoHtml(badge, cls) {
    return '<span class="rkbtn-rk ' + (cls || '') + '"><img src="assets/rekki-mascot/rekki_hair_official.webp" alt="" width="24" height="24" decoding="async">'
      + '<i class="rkbtn-bb"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + badge + '</svg></i></span>';
  }
  function rkMicIcon(on) {
    return '<span class="rkmic' + (on ? ' on' : '') + '" aria-hidden="true">'
      + '<img src="assets/rekki-mascot/rekki_hair_official.webp" alt="" width="30" height="30" decoding="async">'
      + '<i class="rkmic-dot"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
      + '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/></svg></i>'
      + '</span>';
  }
  window.rkMicIcon = rkMicIcon;

  window.rkDuoOpen = function (opt) {
    opt = opt || {};
    var box = $('rk-duo');
    if (!box) return false;
    try { if (window.rkGateHide) window.rkGateHide(); } catch (e0) {}
    try { if (typeof rkCloseOtherSheets === 'function') rkCloseOtherSheets('rkduo'); } catch (e1) {}
    if (opt.code) S.code = String(opt.code);
    if (opt.role) S.role = String(opt.role);
    box.hidden = false;
    S.role = S.role || 'me';
    try { requestAnimationFrame(function () { box.classList.add('on'); }); } catch (e2) { box.classList.add('on'); }
    try { document.body.classList.add('rkduo-open'); } catch (e3) {}
    duoPaint(opt);
    return true;
  };
  window.rkDuoClose = function () {
    var box = $('rk-duo');
    if (!box) return false;
    box.hidden = true; box.classList.remove('on');
    try { document.body.classList.remove('rkduo-open'); } catch (e) {}
    duoStopRec();
    if (S.timer) { clearInterval(S.timer); S.timer = null; }
    try { if (window.rkGateRestoreSoon) window.rkGateRestoreSoon(); } catch (e) {}
    return true;
  };

  function duoPaint(opt) {
    getMe(function (me) {
      if (!me) {
        var nt = $('du-note');
        if (nt) nt.textContent = '내 위치를 아직 못 받았습니다 — 위치 권한을 허용하면 내 위치부터 잡습니다.';
      } else {
        whereName(me.lat, me.lng, function () {
          duoStrip();
          duoBoundary(me);
        });
        camsNear(me.lat, me.lng, function (items, why) {
          S.cams = items || [];
          S.camIdx = 0;
          duoCams();
          /* v615 — 주변 CCTV를 찾은 즉시 지도에 카메라 핀을 박고(전에는 경계선이 먼저
             끝나면 핀이 영영 안 그려졌다) 내 위치·경계·핀이 한 화면에 들어오게 맞춘다. */
          duoMarkers();
          duoFit();
          if (!S.cams.length) duoCamFail(why);
        }, 20);
      }
      duoMapPaint(me);
      duoStrip();
      duoLoadCode();
      if (S.timer) clearInterval(S.timer);
      S.timer = setInterval(function () { duoStrip(); duoLoadCode(); }, 7000);
    }, !!(opt && opt.force));
  }

  function duoLoadCode() {
    if (!S.code) return;
    api('/api/dispatch/onelink/' + encodeURIComponent(S.code)).then(function (j) {
      if (j && j.ok) { S.data = j.view; duoStrip(); duoMarkers(); }
    }).catch(function () {});
  }

  function trioText() {
    var d = S.data || {};
    var mine = S.meName || (S.me ? ('위치 ' + S.me.lat.toFixed(3) + ',' + S.me.lng.toFixed(3)) : '확인 중');
    var drv = '—';
    if (d.driver) {
      drv = d.driver.name || d.driver.vehicle_no || '배정';
      if (d.driver_lat != null && S.me && S.role !== 'driver') {
        drv += ' · ' + mins(haversine(d.driver_lat, d.driver_lng, S.me.lat, S.me.lng)) + '분';
      } else if (d.eta_min != null) drv += ' · ' + d.eta_min + '분';
    } else if (d.code) {
      drv = '대기';
    }
    var cus = d.code ? (d.name || '고객') + (d.stage_name ? ' · ' + d.stage_name : '') : (S.code ? '연결 중' : '원링크로 연결');
    return { me: mine, drv: drv, cus: cus };
  }
  function duoStrip() {
    var t = trioText();
    var a = $('du-me'), b = $('du-drv'), c = $('du-cus');
    if (a) a.textContent = t.me;
    if (b) b.textContent = t.drv;
    if (c) c.textContent = t.cus;
  }
  function olStrip() { duoStrip(); }

  function duoBoundary(me) {
    var nt = $('du-note');
    boundaryAt(me.lat, me.lng, function (j) {
      var rings = (j && j.ok && j.rings && j.rings.length)
        ? j.rings.map(function (r) { return r.map(function (p) { return [p[0], p[1]]; }); }) : null;
      /* v615 — 이름이 같은 '다른 동네' 경계를 받아 엉뚝한 곳에 선을 그리던 문제:
         받은 경계 안에 내 위치가 들어 있을 때만 경계선을 그린다. */
      var hit = false;
      if (rings) {
        for (var i = 0; i < rings.length; i++) { if (inRing(me.lat, me.lng, rings[i])) { hit = true; break; } }
      }
      if (rings && hit && S.map && window.L) {
        try { if (S.bound) S.map.removeLayer(S.bound); } catch (e) {}
        S.bound = L.polygon(rings, { color: '#1d4ed8', weight: 3.2, opacity: .95, fillColor: '#3b82f6', fillOpacity: 0.12, interactive: false }).addTo(S.layers.area);
        if (nt) nt.textContent = (j.name || S.meName || '현재 지역') + ' 경계 표시 · ' + (j.level === 8 ? '행정동' : j.level === 7 ? '구' : '시') + ' 기준';
        duoMarkers();
        duoRegion();
        duoFit();
      } else if (nt) {
        nt.textContent = rings
          ? (S.meName ? S.meName + ' · ' : '') + '경계 자료가 지금 위치와 달라 900m 반경으로 표시합니다'
          : (S.meName ? S.meName + ' · ' : '') + '경계 자료를 못 받아 위치 반경으로 표시합니다';
        if (S.map && window.L) {
          try { if (S.bound) S.map.removeLayer(S.bound); } catch (e) {}
          S.bound = L.circle([me.lat, me.lng], { radius: 900, color: '#2563eb', weight: 2, dashArray: '5 5', fillColor: '#3b82f6', fillOpacity: 0.06 }).addTo(S.layers.area);
        }
        duoRegion();
        duoFit();
      }
    });
  }

  function duoMapPaint(me) {
    var host = $('du-map');
    if (!host) return;
    leaflet(function (ok) {
      if (!ok) {
        host.innerHTML = '<div style="padding:14px;font-size:11.5px;font-weight:800;color:#1e3a8a;line-height:1.5">지도를 불러오지 못했습니다. 아래 CCTV 목록과 3자 상태는 그대로 작동합니다.</div>';
        return;
      }
      if (!S.map) {
        S.map = L.map(host, { zoomControl: false, attributionControl: false }).setView([me ? me.lat : 36.4, me ? me.lng : 127.8], me ? 14 : 7);
        try { L.control.zoom({ position: 'bottomright' }).addTo(S.map); } catch (eZ) {}
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(S.map);
        S.layers.area = L.layerGroup().addTo(S.map);
        S.layers.cctv = L.layerGroup().addTo(S.map);
        S.layers.who = L.layerGroup().addTo(S.map);
        S.layers.path = L.layerGroup().addTo(S.map);
        S.mark = {};
        setTimeout(function () { try { S.map.invalidateSize(); } catch (e) {} }, 260);
      } else if (me) {
        try { S.map.setView([me.lat, me.lng], S.map.getZoom() || 14); S.map.invalidateSize(); } catch (e) {}
      }
      duoMarkers();
    });
  }

  function pinIcon(kind, html, cls) {
    /* v941 (#260649) — 핀 안의 옛 이모지(🚛·📹 등) → 최신형 컬러 SVG 지도 핀 */
    try { if (window.RK941Pin && window.RK941Pin.isEmoji(html)) html = window.RK941Pin.svgFor(html); } catch (e941) {}
    /* v615 — 내 위치 핀은 레키 얼굴이 든 큰 핀(폼이 뾰족한 아래가 내 자리) */
    if (kind === 'me') {
      return L.divIcon({ className: 'ol-pinwrap ol-pinwrap-me',
        html: '<span class="ol-pin me' + (cls ? ' ' + cls : '') + '">' + (html || '') + '</span>',
        iconSize: [42, 52], iconAnchor: [21, 48] });
    }
    return L.divIcon({ className: 'ol-pinwrap', html: '<span class="ol-pin ' + kind + (cls ? ' ' + cls : '') + '">' + (html || '') + '</span>', iconSize: [26, 26], iconAnchor: [13, 13] });
  }

  /* v615 — 지도 위 지역 이름 칩(안산시 상록구 부곡동) — 경계선과 함께 "어느 동네인지"를 바로 보여 준다 */
  function duoRegion() {
    var el = $('du-region');
    if (!el) return;
    /* 주소 전체(도로명·우편번호) 대신 사람이 바로 알아보는 "시 구 동" 만 */
    var nm = [S.meCity, S.meGu, S.meName].filter(Boolean).join(' ') || S.meName || '';
    if (!nm) { el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = '<i aria-hidden="true"></i><b>' + esc(nm) + '</b>';
  }

  /* 점이 폴리곤 안에 있는지(레이 캐스팅) — 이름이 같은 다른 동네 경계를 받았는지 가려낸다 */
  function inRing(lat, lng, ring) {
    var inside = false;
    for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      var yi = ring[i][0], xi = ring[i][1], yj = ring[j][0], xj = ring[j][1];
      if (((yi > lat) !== (yj > lat)) && (lng < (xj - xi) * (lat - yi) / ((yj - yi) || 1e-12) + xi)) inside = !inside;
    }
    return inside;
  }

  /* v615 — 내 위치 · 행정동 경계 · 주변 CCTV 핀이 한 화면에 들어오게 맞춘다
     (처음 한 번만, 그리고 [내 위치로]·다시 찾기 때 force). 사용자가 지도를 옮긴 뒤에는 건드리지 않는다. */
  function duoFit(force) {
    if (!S.map || !window.L) return;
    if (!force && S.fitDone) return;
    var b = null;
    try { if (S.bound && S.bound.getBounds) b = L.latLngBounds(S.bound.getBounds()); } catch (e) {}
    if (!b) b = L.latLngBounds([]);
    var pts = [];
    if (S.me) pts.push([S.me.lat, S.me.lng]);
    for (var i = 0; i < S.cams.length && i < 30; i++) {
      var c = S.cams[i];
      if (!c || !isFinite(c.lat) || !isFinite(c.lng)) continue;
      if (S.me && haversine(S.me.lat, S.me.lng, +c.lat, +c.lng) > 4) continue; /* 4km 넘는 먼 카메라는 빼고 */
      pts.push([+c.lat, +c.lng]);
    }
    for (var j = 0; j < pts.length; j++) b.extend(pts[j]);
    if (!b.isValid()) return;
    try {
      S.map.fitBounds(b, { padding: [22, 22], maxZoom: 15, animate: false });
      S.fitDone = true;
      setTimeout(function () { try { S.map.invalidateSize(); } catch (e) {} }, 140);
    } catch (e2) {}
  }
  window.rkDuoFit = duoFit;

  function duoMarkers() {
    if (!S.map || !window.L) return;
    var m = S.mark = S.mark || {};
    function put(key, lat, lng, kind, html, layer, tip, cls) {
      if (!isFinite(lat) || !isFinite(lng)) return null;
      if (!m[key]) {
        m[key] = L.marker([lat, lng], { icon: pinIcon(kind, html, cls), keyboard: false }).addTo(layer);
      } else {
        m[key].setLatLng([lat, lng]);
        try { m[key].setIcon(pinIcon(kind, html, cls)); } catch (e) {}
        if (m[key]._layer !== layer) { try { m[key].remove(); m[key].addTo(layer); } catch (e2) {} }
      }
      m[key]._layer = layer;
      if (tip) m[key].bindTooltip(esc(tip), { direction: 'top', offset: [0, -12] });
      return m[key];
    }
    if (S.me) put('me', S.me.lat, S.me.lng, 'me', '<img class="du-rpin" src="assets/rk-v909-pin.svg?v=910" alt="">', S.layers.who, '내 위치 ' + (S.meName || ''));
    var d = S.data || {};
    if (d.lat != null) put('cus', d.lat, d.lng, 'cus', '🆘' + rkBadge(), S.layers.who, '고객 ' + (d.name || ''));
    if (d.driver_lat != null) {
      var mk = put('drv', d.driver_lat, d.driver_lng, 'drv', '🚛' + rkBadge(), S.layers.who, '기사 ' + (d.driver && d.driver.name ? d.driver.name : ''));
      try {
        if (m.pathline) S.map.removeLayer(m.pathline);
        var to = (d.lat != null) ? [d.lat, d.lng] : (S.me ? [S.me.lat, S.me.lng] : null);
        if (to) m.pathline = L.polyline([[d.driver_lat, d.driver_lng], to], { color: '#0ea5e9', weight: 3, dashArray: '7 7', opacity: .85 }).addTo(S.layers.path);
      } catch (e3) {}
    }
    /* CCTV 핀 — 누르면 위 영상이 그 카메라로 바뀐다 */
    for (var i = 0; i < S.cams.length && i < 24; i++) {
      (function (idx) {
        var c = S.cams[idx];
        if (!c || !isFinite(c.lat) || !isFinite(c.lng)) return;
        var key = 'cam' + idx;
        var mk = put(key, c.lat, c.lng, 'cam', '📹' + rkBadge(), S.layers.cctv, c.name || 'CCTV', idx === S.camIdx ? 'on' : '');
        if (mk) mk.off('click').on('click', function () { S.camIdx = idx; duoCams(); duoMarkers(); });
      })(i);
    }
  }

  window.rkDuoLayer = function (which) {
    var b = { who: S.layers.who, cctv: S.layers.cctv, area: S.layers.area };
    if (which === 'all') {
      var allOn = S.layers.who && S.layers.cctv && S.layers.area;
      S.layers.who = S.layers.cctv = S.layers.area = allOn ? 0 : 1;
    } else {
      S.layers[which] = S.layers[which] ? 0 : 1;
    }
    ['who', 'cctv', 'area'].forEach(function (k) {
      try {
        if (S.layers[k]) S.layers[k].addTo(S.map); else S.map.removeLayer(S.layers[k]);
      } catch (e) {}
    });
    var bs = document.querySelectorAll('#rk-duo .du-layers button[data-l]');
    for (var i = 0; i < bs.length; i++) {
      var k2 = bs[i].getAttribute('data-l');
      var on = (k2 === 'all') ? (S.layers.who && S.layers.cctv && S.layers.area) : !!S.layers[k2];
      bs[i].classList.toggle('on', !!on);
    }
    if (window.L) { try { S.layers.path.clearLayers(); duoMarkers(); } catch (e2) {} }
  };

  function duoCamFail(why) {
    var empty = $('du-empty');
    if (!empty) return;
    empty.hidden = false;
    empty.innerHTML = (S.me ? '주변 도로 CCTV를 지금 불러오지 못했습니다' : '내 위치를 확인하면 주변 CCTV를 바로 찾습니다')
      + '<br><button type="button" onclick="rkDuoRetryCams()" style="margin-top:8px;font-family:inherit;font-size:11px;font-weight:900;padding:7px 12px;border-radius:999px;border:0;background:#38bdf8;color:#04121f;cursor:pointer">주변 CCTV 다시 찾기</button>';
  }
  window.rkDuoRetryCams = function () {
    getMe(function (me) {
      if (!me) { toast('내 위치를 먼저 확인해 주세요.'); return; }
      var empty = $('du-empty');
      if (empty) { empty.hidden = false; empty.textContent = '주변 CCTV를 다시 찾는 중입니다…'; }
      camsNear(me.lat, me.lng, function (items, why) {
        S.cams = items || []; S.camIdx = 0; duoCams(); duoMarkers(); duoFit(true);
        if (!S.cams.length) duoCamFail(why); else toast('주변 CCTV ' + S.cams.length + '곳을 찾았습니다.');
      }, 20);
    }, true);
  };

  function duoCams() {
    var scr = $('du-screen');
    if (!scr) return;
    var slots = scr.querySelectorAll('.du-slot');
    var two = S.two;
    if (slots[1]) slots[1].style.display = two ? '' : 'none';
    scr.classList.toggle('two', two);
    var b2 = $('du-2ch'), b1 = $('du-1ch');
    if (b2) b2.classList.toggle('on', two);
    if (b1) b1.classList.toggle('on', !two);
    var pick = [S.cams[S.camIdx], two ? S.cams[S.camIdx + 1] : null];
    var empty = $('du-empty');
    if (!S.cams.length) {
      if (empty) { empty.hidden = false; empty.textContent = S.me ? '내 주변 20km 안에 실시간 도로 CCTV가 없습니다 — 지도를 옮기면 그 지역 CCTV를 다시 찾습니다.' : '내 위치를 확인하면 주변 CCTV를 바로 찾습니다.'; }
      if ($('du-pg')) $('du-pg').textContent = '0/0';
      if ($('du-cam')) $('du-cam').textContent = '카메라 없음';
      return;
    }
    if (empty) empty.hidden = true;
    if ($('du-pg')) $('du-pg').textContent = (S.camIdx + 1) + '/' + S.cams.length;
    if ($('du-cam')) $('du-cam').textContent = (pick[0] && pick[0].name || '').slice(0, 22);
    for (var i = 0; i < slots.length; i++) {
      var v = slots[i].querySelector('video');
      var nm = slots[i].querySelector('.du-sl-nm');
      var cam = pick[i];
      if (!v) continue;
      if (!cam) { try { v.pause(); v.removeAttribute('src'); } catch (e) {} if (nm) nm.textContent = ''; continue; }
      if (nm) nm.textContent = cam.name || 'CCTV';
      if (v._rkUrl === cam.url) continue;
      v._rkUrl = cam.url;
      var st = { hidden: true, textContent: '' };
      hlsPlay(v, CAM + '/api/cctv/stream?url=' + encodeURIComponent(cam.url) + '&t=' + Date.now(), st);
    }
  }

  window.rkDuoSwipe = function (d) {
    if (!S.cams.length) return;
    var step = S.two ? 2 : 1;
    S.camIdx = (S.camIdx + d * step + S.cams.length) % S.cams.length;
    duoCams(); duoMarkers();
  };
  window.rkDuoCh = function (n) {
    S.two = (n === 2);
    if (!S.two && S.camIdx >= S.cams.length) S.camIdx = 0;
    duoCams();
  };

  /* 좌우 스와이프 */
  function duoSwipeBind() {
    var scr = $('du-screen');
    if (!scr || scr._swB) return;
    scr._swB = 1;
    var x0 = 0, y0 = 0, t0 = 0;
    scr.addEventListener('pointerdown', function (e) { x0 = e.clientX; y0 = e.clientY; t0 = Date.now(); }, { passive: true });
    scr.addEventListener('pointerup', function (e) {
      var dx = e.clientX - x0, dy = e.clientY - y0;
      if (Date.now() - t0 > 900) return;
      if (Math.abs(dx) < 40 || Math.abs(dy) > Math.abs(dx)) return;
      window.rkDuoSwipe(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  window.rkDuoHere = function () {
    getMe(function (me) {
      if (!me) { toast('내 위치를 못 받았습니다 — 위치 권한을 확인해 주세요.'); return; }
      whereName(me.lat, me.lng, function () { duoStrip(); duoRegion(); duoBoundary(me); });
      S.fitDone = false;
      camsNear(me.lat, me.lng, function (items) { S.cams = items || []; S.camIdx = 0; duoCams(); duoMarkers(); duoFit(true); }, 20);
      duoMarkers();
      toast('내 위치로 맞췄습니다 — ' + (S.meName || ''));
    }, true);
  };

  window.rkDuoFs = function () {
    var scr = $('du-screen');
    if (!scr) return;
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (scr.requestFullscreen) scr.requestFullscreen();
      else if (scr.webkitRequestFullscreen) scr.webkitRequestFullscreen();
      else toast('이 브라우저는 전체화면을 지원하지 않습니다.');
    } catch (e) { toast('전체화면을 열지 못했습니다.'); }
  };

  window.rkDuoShot = function () {
    var scr = $('du-screen');
    var v = scr && scr.querySelector('.du-slot video');
    if (!v || !v.videoWidth) { toast('영상이 아직 준비되지 않았습니다.'); return; }
    try {
      var c = document.createElement('canvas');
      c.width = v.videoWidth; c.height = v.videoHeight;
      c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
      var a = document.createElement('a');
      a.download = '렉카연대-CCTV-' + Date.now() + '.png';
      a.href = c.toDataURL('image/png');
      document.body.appendChild(a); a.click(); a.remove();
      toast('CCTV 화면을 사진으로 저장했습니다.');
    } catch (e) { toast('사진 저장이 막혔습니다 — 영상을 한 번 눌러 재생한 뒤 다시 시도해 주세요.'); }
  };
  window.rkDuoRec = function () {
    if (S.recOn) { duoStopRec(); return; }
    var scr = $('du-screen');
    var v = scr && scr.querySelector('.du-slot video');
    if (!v || !v.videoWidth) { toast('영상이 준비된 뒤에 녹화할 수 있습니다.'); return; }
    if (!window.MediaRecorder) { toast('이 브라우저는 녹화를 지원하지 않습니다.'); return; }
    try {
      var c = document.createElement('canvas');
      c.width = 960; c.height = 540;
      var ctx = c.getContext('2d');
      S.recCanvas = c;
      S.recDraw = setInterval(function () {
        try { ctx.drawImage(v, 0, 0, c.width, c.height); } catch (e) {}
      }, 120);
      var stream = c.captureStream ? c.captureStream(8) : null;
      if (!stream) { toast('이 브라우저는 녹화를 지원하지 않습니다.'); return; }
      var mr = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm' });
      S.recChunks = [];
      mr.ondataavailable = function (e) { if (e.data && e.data.size) S.recChunks.push(e.data); };
      mr.onstop = function () {
        try {
          var blob = new Blob(S.recChunks, { type: 'video/webm' });
          var a = document.createElement('a');
          a.download = '렉카연대-CCTV-녹화-' + Date.now() + '.webm';
          a.href = URL.createObjectURL(blob);
          document.body.appendChild(a); a.click();
          setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
          toast('녹화를 저장했습니다.');
        } catch (e) {}
      };
      mr.start(1000);
      S.recOn = mr;
      S.recT0 = Date.now();
      var badge = $('du-recb');
      if (badge) badge.classList.add('on');
      if (S.recTimer) clearInterval(S.recTimer);
      S.recTimer = setInterval(function () {
        var t = Math.floor((Date.now() - S.recT0) / 1000);
        var el = $('du-rect');
        if (el) el.textContent = '녹화 ' + Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
        if (t >= 180) duoStopRec();
      }, 500);
      var rb = $('du-rec'); if (rb) { rb.textContent = '녹화중지'; rb.classList.add('on'); }
    } catch (e) { toast('녹화를 시작하지 못했습니다.'); }
  };
  function duoStopRec() {
    try { if (S.recOn) S.recOn.stop(); } catch (e) {}
    S.recOn = null;
    if (S.recDraw) { clearInterval(S.recDraw); S.recDraw = null; }
    if (S.recTimer) { clearInterval(S.recTimer); S.recTimer = null; }
    var badge = $('du-recb'); if (badge) badge.classList.remove('on');
    var rb = $('du-rec'); if (rb) { rb.textContent = '녹화'; rb.classList.remove('on'); }
  }

  window.rkDuoShare = function () {
    if (S.code) {
      var url = location.origin + location.pathname + '?dispatch=' + S.code;
      var txt = '렉카연대 원링크 — 고객·기사·상황실이 같은 화면\n' + url + '\n출동 코드 ' + S.code;
      try {
        if (navigator.share) { navigator.share({ title: '렉카연대 원링크', text: '출동 코드 ' + S.code, url: url }).catch(function () {}); return; }
        if (navigator.clipboard) { navigator.clipboard.writeText(txt); toast('원링크를 복사했습니다 · 코드 ' + S.code); return; }
      } catch (e) {}
      window.prompt('원링크 주소 (복사해 보내세요)', url);
      return;
    }
    window.rkOlOpen('cust');
  };

  /* ── 레키 말하기(화면 안에서 바로) ─────────────────────────────────── */
  window.rkDuoMic = function () { rkMicToggle(); };
  function rkMicToggle() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      toast('이 브라우저는 음성 인식을 지원하지 않습니다 — 레키 상담(04)에서 말씀하시면 됩니다.');
      try { if (window.rkVsOpen) window.rkVsOpen(); } catch (e) {}
      return;
    }
    if (S.srOn && S.sr) { try { S.sr.stop(); } catch (e) {} S.srOn = false; paintMic(); return; }
    try {
      var r = new SR();
      r.lang = 'ko-KR'; r.interimResults = false; r.maxAlternatives = 1; r.continuous = false;
      r.onresult = function (ev) {
        var txt = '';
        try { txt = ev.results[0][0].transcript || ''; } catch (e) {}
        S.srOn = false; paintMic();
        if (txt) rkSayCmd(txt);
      };
      r.onerror = function () { S.srOn = false; paintMic(); };
      r.onend = function () { S.srOn = false; paintMic(); };
      S.sr = r; S.srOn = true; paintMic();
      r.start();
      toast('듣고 있어요 — “내비 켜줘”, “가까운 CCTV” 처럼 말씀하세요');
    } catch (e2) { S.srOn = false; paintMic(); toast('마이크를 열지 못했습니다.'); }
  }
  function paintMic() {
    var on = !!S.srOn;
    var b = $('du-mic');
    if (b) {
      b.classList.toggle('on', on);
      b.innerHTML = rkMicIcon(on) + '<span class="dumic-lb">' + (on ? '듣는 중…' : '레키 말하기') + '</span>';
    }
    var g = $('rk-all-mic');
    if (g) { g.classList.toggle('on', on); g.innerHTML = rkMicIcon(on) + '<b>' + (on ? '듣는 중' : '레키') + '</b>'; }
  }
  function rkSayCmd(txt) {
    var t = String(txt || '').replace(/\s+/g, ' ').trim();
    var low = t.replace(/\s/g, '');
    if (!t) return;
    /* 이 화면에서 바로 되는 명령을 먼저 처리한다 */
    if (/(내비|길안내|티맵|카카오내비)/.test(low)) { window.rkDuoNavi(); return; }
    if (/(가까운|주변).*(cctv|카메라)|cctv|카메라/.test(low)) {
      if (S.camIdx < S.cams.length - 1) { S.camIdx++; duoCams(); duoMarkers(); }
      toast('가까운 CCTV로 바꿨습니다 — ' + ((S.cams[S.camIdx] || {}).name || ''));
      duoCams();
      return;
    }
    if (/(기사|출발|도착|견인|완료)/.test(low) && S.code) {
      var st = /완료/.test(low) ? 4 : /견인/.test(low) ? 3 : /도착/.test(low) ? 2 : 1;
      rkOlStep(st);
      toast('기사 단계를 「' + ['접수', '출발', '도착', '견인중', '완료'][st] + '」로 바꿨습니다.');
      return;
    }
    if (/고객/.test(low) && S.data && S.data.lat != null) {
      if (S.map) { try { S.map.setView([S.data.lat, S.data.lng], 15); } catch (e0) {} }
      toast('고객 위치로 지도를 옮겼습니다.');
      return;
    }
    if (/(내위치|내위치로)/.test(low)) { window.rkDuoHere(); return; }
    if (typeof window.respond === 'function') { try { window.respond(t); toast('레키: “' + t.slice(0, 24) + '” 듣고 처리합니다'); return; } catch (e) {} }
    toast('레키에게 전했습니다: ' + t.slice(0, 30));
  }

  window.rkDuoNavi = function () {
    var d = S.data || {};
    var dest = null;
    if (d.lat != null) dest = { name: (d.addr || d.name || '고객 위치'), address: d.addr || '', lat: d.lat, lng: d.lng };
    else if (S.cams[S.camIdx] && isFinite(S.cams[S.camIdx].lat)) {
      var c = S.cams[S.camIdx];
      dest = { name: c.name || 'CCTV 위치', address: c.name || '', lat: c.lat, lng: c.lng };
    } else if (S.me) dest = { name: '내 위치', address: S.meFull || '', lat: S.me.lat, lng: S.me.lng };
    if (!dest) { toast('내비로 보낼 위치가 아직 없습니다 — 위치를 먼저 확인해 주세요.'); return; }
    try {
      if (typeof window.openNaviSheet === 'function') { window.openNaviSheet(dest); return; }
    } catch (e) {}
    try { window.open('https://map.kakao.com/link/to/' + encodeURIComponent(dest.name) + ',' + dest.lat + ',' + dest.lng, '_blank', 'noopener'); } catch (e2) {}
  };

  /* ══════════════════════════════════════════════════════════════════════
     ④ 원링크 — 고객 · 기사 · 상황실 (가입 없이 코드 하나)
     ══════════════════════════════════════════════════════════════════════ */
  function olHtml() {
    return ''
      + '<div class="ol-head">'
      + '  <button type="button" class="ol-back" onclick="rkOlClose()" aria-label="닫기">←</button>'
      + '  <b>원링크 3자 출동</b><span class="du-sub" id="ol-sub">고객 · 기사 · 상황실</span>'
      + '  <span class="du-live"><i></i><span id="ol-clock">0:00</span></span>'
      + '  <button type="button" class="ol-x" onclick="rkOlClose()" aria-label="닫기">✕</button>'
      + '</div>'
      + '<div class="ol-body" id="ol-body"></div>';
  }

  window.rkOlOpen = function (role, code) {
    var box = $('rk-ol');
    if (!box) return false;
    if (code) S.code = String(code);
    S.role = role || S.role || 'me';
    try { if (window.rkGateHide) window.rkGateHide(); } catch (e) {}
    box.hidden = false;
    try { document.body.classList.add('rkol-open'); } catch (eB) {}
    try { requestAnimationFrame(function () { box.classList.add('on'); }); } catch (e) { box.classList.add('on'); }
    S.olT0 = Date.now();
    if (S.olTimer) clearInterval(S.olTimer);
    S.olTimer = setInterval(function () {
      var t = Math.floor((Date.now() - S.olT0) / 1000);
      var e = $('ol-clock');
      if (e) e.textContent = Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
    }, 1000);
    olPaint();
    return true;
  };
  window.rkOlClose = function () {
    var box = $('rk-ol');
    if (box) { box.hidden = true; box.classList.remove('on'); }
    try { document.body.classList.remove('rkol-open'); } catch (eB2) {}
    if (S.olTimer) { clearInterval(S.olTimer); S.olTimer = null; }
    if (S.olPoll) { clearInterval(S.olPoll); S.olPoll = null; }
    try { if (window.rkGateRestoreSoon) window.rkGateRestoreSoon(); } catch (e) {}
    return true;
  };

  function olPaint() {
    var b = $('ol-body');
    if (!b) return;
    if (S.role === 'drv') { olDriver(b); return; }
    if (S.role === 'cust') { olCustomer(b); return; }
    b.innerHTML = ''
      + '<div class="ol-card"><h4>🔗 원링크 — 가입 없이 코드 하나<span>3자 동시 연결</span></h4>'
      + '  <p class="ol-note">고객은 접수만 하면 되고, 기사님은 코드로 이어 받습니다. 상황실(관리자)은 전국 레이더에서 같은 건을 봅니다.</p>'
      + '  <div class="ol-row" style="margin-top:8px">'
      + '    <button type="button" class="ol-btn pri" onclick="rkOlRole(\'cust\')">🆘 고객으로 접수</button>'
      + '    <button type="button" class="ol-btn blu" onclick="rkOlRole(\'drv\')">🚛 기사로 받기</button>'
      + '  </div></div>'
      + '<div class="ol-card"><h4>출동 코드로 연결<span>기사님이 보낸 4~6자리</span></h4>'
      + '  <div class="ol-row"><input id="ol-code-in" inputmode="numeric" maxlength="6" placeholder="출동 코드" style="flex:2 1 0;font-family:inherit;font-size:15px;font-weight:900;padding:9px;border-radius:10px;border:1.5px solid #cbd5e1">'
      + '  <button type="button" class="ol-btn blu" style="flex:1 1 0" onclick="rkOlCodeGo()">연결</button></div></div>';
  }
  window.rkOlRole = function (r) { S.role = r; olPaint(); if (r === 'cust' && S.code) olRefresh(true); };
  window.rkOlCodeGo = function () {
    var i = $('ol-code-in');
    var v = i ? String(i.value || '').replace(/\D/g, '').slice(0, 6) : '';
    if (!v) { toast('출동 코드를 넣어 주세요.'); return; }
    S.code = v; S.role = 'cust'; olPaint(); olRefresh(true);
  };

  function olCustomer(b) {
    var d = S.data;
    if (!d && S.code) { b.innerHTML = '<div class="ol-card"><p class="ol-note">출동 코드 ' + esc(S.code) + ' 로 연결하는 중…</p></div>'; olRefresh(true); return; }
    if (!d) {
      b.innerHTML = ''
        + '<div class="ol-card"><h4>🆘 원링크 접수<span>가입 없이 30초</span></h4>'
        + '  <div class="ol-form">'
        + '    <input id="ol-name" placeholder="이름 (선택)" maxlength="20">'
        + '    <input id="ol-phone" placeholder="연락처 (선택)" inputmode="tel" maxlength="20">'
        + '    <select id="ol-svc"><option value="견인">견인</option><option value="구난">구난(사고·전복)</option><option value="정비">정비·배터리</option><option value="타이어">타이어</option><option value="기타">기타</option></select>'
        + '    <textarea id="ol-sym" rows="2" placeholder="증상 (예: 25톤 후륜 타이어 펑크)" maxlength="120"></textarea>'
        + '  </div>'
        + '  <div class="ol-row" style="margin-top:8px"><button type="button" class="ol-btn pri" onclick="rkOlCreate()">내 위치로 접수하기</button></div>'
        + '  <p class="ol-note">접수하면 내 위치 기준으로 기사님이 오고, 도착 시간과 기사님 위치가 이 화면에 바로 뜹니다.</p></div>';
      return;
    }
    var stage = d.stage || 0;
    var stepNames = ['접수', '출발', '도착', '견인중', '완료'];
    var eta = '—';
    if (d.driver) {
      if (d.eta_min != null) eta = d.eta_min + '분';
      else if (d.driver_lat != null && d.lat != null) eta = mins(haversine(d.driver_lat, d.driver_lng, d.lat, d.lng)) + '분';
    }
    var steps = '';
    for (var i = 0; i < 5; i++) {
      steps += '<button type="button" class="' + (i < stage ? 'done' : (i === stage ? 'now' : '')) + '" onclick="return false">' + (i + 1) + ' ' + stepNames[i] + '</button>';
    }
    var wait = d.wait_no > 0 && !d.driver ? '<div class="ol-card" style="border-color:#fecdd3;background:#fff5f5"><h4>폭주 · 자동 대기표<span>' + esc(d.region || '') + '</span></h4><div class="ol-wait">' + d.wait_no + '번</div><p class="ol-note">지금 접수가 몰려 대기표를 뽑았습니다. 순서가 되면 기사님이 바로 출발하고 이 화면에 표시됩니다.</p></div>' : '';
    b.innerHTML = ''
      + '<div class="ol-card"><h4>원링크 <span class="ol-chip pink">' + (d.driver ? '진행 중' : '접수 완료') + '</span></h4>'
      + '  <div class="ol-code">' + esc(d.code) + '</div>'
      + '  <p class="ol-note">' + esc(d.service || '출동') + ' · ' + esc(d.symptom || '') + '</p>'
      + '  <div class="ol-row" style="margin-top:7px"><button type="button" class="ol-btn blu" onclick="rkOlShareCode()">원링크 공유</button>'
      + '  <button type="button" class="ol-btn gho" onclick="rkOlNavi()">🧭 내비</button></div></div>'
      + wait
      + '<div class="ol-card"><h4>오는 기사님<span>' + (d.driver ? '실시간' : '대기') + '</span></h4>'
      + '  <div class="ol-kv">도착 예정<b>' + eta + '</b></div>'
      + '  <div class="ol-kv">기사<b>' + esc(d.driver ? (d.driver.name || '배정') : '정회원 우선 호출 중') + '</b></div>'
      + '  <div class="ol-kv">차량<b>' + esc(d.driver ? (d.driver.vehicle_no || '') : '') + '</b></div>'
      + '  <div class="ol-steps" style="margin-top:7px">' + steps + '</div></div>'
      + '<div class="ol-card"><h4>내 위치 · 기사님 위치<span>' + esc(d.addr || S.meName || '') + '</span></h4>'
      + '  <div class="ol-map" id="ol-map"></div></div>'
      + '<div class="ol-card"><h4>현장 사진 1장<span>레키가 직접 보고 판독</span></h4>'
      + (d.has_photo ? '<p class="ol-note">사진이 접수되었습니다.</p>' : '')
      + '  <div class="ol-row"><label class="ol-btn gho" style="text-align:center;cursor:pointer">📷 사진 올리기<input type="file" accept="image/*" capture="environment" style="display:none" onchange="rkOlPhoto(this)"></label>'
      + '  <button type="button" class="ol-btn gho" onclick="rkOlSpeak()">🔊 레키 안내</button></div>'
      + (d.ai && d.ai.note ? '<p class="ol-note">레키 판독: ' + esc(d.ai.note) + '</p>' : '') + '</div>'
      + '<div class="ol-row"><a class="ol-btn pri" style="text-align:center;text-decoration:none" href="tel:15994984">1599-4984 전화</a>'
      + '<button type="button" class="ol-btn blu" onclick="rkOlSendLoc()">위치 보내기</button></div>';
    olMapPaint();
    if (d.driver) startOlPoll();
  }

  function olDriver(b) {
    var d = S.data;
    if (!d) {
      b.innerHTML = ''
        + '<div class="ol-card"><h4>🚛 기사 원링크<span>코드로 이어 받기</span></h4>'
        + '  <div class="ol-row"><input id="ol-code-in" inputmode="numeric" maxlength="6" placeholder="출동 코드" style="flex:2 1 0;font-family:inherit;font-size:15px;font-weight:900;padding:9px;border-radius:10px;border:1.5px solid #cbd5e1">'
        + '  <button type="button" class="ol-btn blu" style="flex:1 1 0" onclick="rkOlCodeGoDrv()">연결</button></div>'
        + '  <p class="ol-note">가입 없는 고객도 코드 하나로 연결됩니다. 연결하면 고객 위치·도착 시간·5초 위치 전송이 바로 켜집니다.</p></div>';
      return;
    }
    var stage = d.stage || 0;
    var names = ['접수', '출발', '도착', '견인중', '완료'];
    var steps = '';
    for (var i = 0; i < 5; i++) steps += '<button type="button" class="' + (i < stage ? 'done' : (i === stage ? 'now' : '')) + '" onclick="rkOlStep(' + i + ')">' + (i + 1) + ' ' + names[i] + '</button>';
    b.innerHTML = ''
      + '<div class="ol-card"><h4>안녕하세요, 레키입니다!<span>출동 코드 ' + esc(d.code) + '</span></h4>'
      + '  <p class="ol-note">' + esc(d.service || '출동') + ' · ' + esc(d.symptom || '') + ' · ' + esc(d.addr || '') + '</p>'
      + '  <div class="ol-row" style="margin-top:7px"><button type="button" class="ol-btn blu" onclick="rkOlJoinDriver()">기사로 수락</button>'
      + '  <button type="button" class="ol-btn gho" onclick="rkOlNavi()">🧭 내비</button></div></div>'
      + '<div class="ol-card"><h4>원터치 5단계<span>누르면 고객 화면에 바로</span></h4><div class="ol-steps">' + steps + '</div>'
      + '  <div class="ol-row" style="margin-top:7px"><button type="button" class="ol-btn gho" id="ol-locon" onclick="rkOlLocToggle()">📡 5초 위치 전송 켜기</button></div></div>'
      + '<div class="ol-card"><h4>고객 위치 · 내 위치<span>실시간</span></h4><div class="ol-map" id="ol-map"></div>'
      + '  <div class="ol-kv">도착 예정<b id="ol-eta">' + (d.eta_min != null ? d.eta_min + '분' : '—') + '</b></div></div>'
      + '<div class="ol-card"><h4>주변 CCTV<span>현장 미리 확인</span></h4><div class="ol-cams" id="ol-cams"><span class="ol-note">불러오는 중…</span></div></div>'
      + '<div class="ol-card"><h4>레키 확인 요청<span>견인 전 3가지</span></h4>'
      + '  <div class="ol-checks"><label><input type="checkbox">특장 여부</label><label><input type="checkbox">적재 여부</label><label><input type="checkbox">위험물</label></div>'
      + '  <p class="ol-note">확인한 내용은 현장 사진과 함께 상황실에 남습니다.</p></div>'
      + (d.ai && d.ai.note ? '<div class="ol-card"><h4>레키 AI 현장 판독<span>' + esc(d.ai.at || '') + '</span></h4><p class="ol-note">' + esc(d.ai.note) + (d.ai.plate ? ' · ' + esc(d.ai.plate) : '') + '</p></div>' : '')
      + '<div class="ol-row"><a class="ol-btn pri" style="text-align:center;text-decoration:none" href="tel:' + (d.phone ? String(d.phone).replace(/\D/g, '') : '15994984') + '">고객에게 전화</a>'
      + '<button type="button" class="ol-btn gho" onclick="rkDuoOpen({code:\'' + esc(d.code) + '\',role:\'driver\'})">통합 2분할 열기</button></div>';
    olMapPaint();
    startOlPoll();
    if (S.me) camsNear(S.me.lat, S.me.lng, function (items) {
      var box = $('ol-cams');
      if (!box) return;
      if (!items.length) { box.innerHTML = '<span class="ol-note">주변 CCTV가 없습니다.</span>'; return; }
      window._olCams = items.objects || items;
      box.innerHTML = items.slice(0, 12).map(function (c, i) {
        return '<button type="button" data-i="' + i + '" onclick="rkOlCam(' + i + ')">📹 ' + esc((c.name || 'CCTV').slice(0, 18)) + '</button>';
      }).join('');
    }, 20);
  }

  function startOlPoll() {
    if (S.olPoll) return;
    S.olPoll = setInterval(function () { olRefresh(false); }, 6000);
  }
  function olRefresh(paint) {
    if (!S.code) return;
    api('/api/dispatch/onelink/' + encodeURIComponent(S.code)).then(function (j) {
      if (j && j.ok) {
        var prev = S.data && S.data.stage;
        S.data = j.view;
        if (S.role === 'drv') S.data.phone = S.data.phone;
        if (paint !== false || (prev !== S.data.stage) || !S.olPainted) { S.olPainted = 1; olPaint(); }
        else olMapPaint();
      }
    }).catch(function () {});
  }

  window.rkOlCodeGoDrv = function () {
    var i = $('ol-code-in');
    var v = i ? String(i.value || '').replace(/\D/g, '').slice(0, 6) : '';
    if (!v) { toast('출동 코드를 넣어 주세요.'); return; }
    S.code = v; S.role = 'drv'; olPaint(); olRefresh(true);
  };

  window.rkOlCreate = function () {
    var nm = ($('ol-name') || {}).value || '';
    var ph = ($('ol-phone') || {}).value || '';
    var sv = ($('ol-svc') || {}).value || '';
    var sy = ($('ol-sym') || {}).value || '';
    getMe(function (me) {
      if (!me) { toast('내 위치를 확인하지 못했습니다 — 위치 권한을 켜 주세요.'); return; }
      whereName(me.lat, me.lng, function () {
        post('/api/dispatch/onelink', {
          name: nm, phone: ph, service: sv, symptom: sy,
          lat: me.lat, lng: me.lng, addr: S.meFull || S.meName || '',
          member: 0, src: 'app'
        }).then(function (j) {
          if (j && j.ok) {
            S.code = j.code; S.data = j.view; S.role = 'cust'; olPaint();
            toast('접수 완료 — 출동 코드 ' + j.code);
            rkOlSpeakText('접수되었습니다. 출동 코드는 ' + String(j.code).split('').join(' ') + ' 입니다. 기사님이 오면 이 화면에 표시됩니다.');
            startOlPoll();
          } else toast('접수에 실패했습니다 — 잠시 뒤 다시 시도해 주세요.');
        }).catch(function () { toast('접수 중 연결이 끊겼습니다.'); });
      });
    }, true);
  };

  window.rkOlJoinDriver = function () {
    if (!S.code) return;
    var nm = '', ph = '', vn = '';
    try { nm = localStorage.getItem('rk_drv_name_v1') || ''; } catch (e) {}
    var ask = window.prompt('기사님 이름 (고객 화면에 표시됩니다)', nm || '');
    if (ask == null) return;
    nm = ask;
    vn = window.prompt('차량번호 (예: 82가0291)', '') || '';
    getMe(function (me) {
      post('/api/dispatch/onelink/' + encodeURIComponent(S.code) + '/step', {
        stage: 1, lat: me ? me.lat : null, lng: me ? me.lng : null,
        by: 'driver', driver: { name: nm, phone: '', vehicle_no: vn }
      }).then(function (j) {
        if (j && j.ok) { S.data = j.view; olPaint(); toast('수락했습니다 — 5초 위치 전송을 켜 두세요.'); }
        else toast('수락에 실패했습니다.');
      }).catch(function () {});
    }, true);
  };

  window.rkOlStep = function (n) {
    if (!S.code) { toast('출동 코드가 없습니다.'); return; }
    getMe(function (me) {
      post('/api/dispatch/onelink/' + encodeURIComponent(S.code) + '/step', {
        stage: n, lat: me ? me.lat : null, lng: me ? me.lng : null, by: 'driver'
      }).then(function (j) {
        if (j && j.ok) {
          S.data = j.view; olPaint();
          var names = ['접수', '출발', '도착', '견인중', '완료'];
          toast('「' + names[n] + '」으로 바꿨습니다 — 고객 화면에 바로 보입니다.');
          try { duoStrip(); duoMarkers(); } catch (e) {}
        }
      }).catch(function () {});
    });
  };

  var olLocTimer = null;
  window.rkOlLocToggle = function () {
    var b = $('ol-locon');
    if (olLocTimer) {
      clearInterval(olLocTimer); olLocTimer = null;
      if (b) { b.textContent = '📡 5초 위치 전송 켜기'; b.classList.remove('pri'); }
      toast('위치 전송을 껐습니다.');
      return;
    }
    if (!S.code) { toast('출동 코드를 먼저 연결해 주세요.'); return; }
    if (b) { b.textContent = '📡 5초 위치 전송 중'; b.classList.add('pri'); }
    function send() {
      getMe(function (me) {
        if (!me) return;
        post('/api/dispatch/onelink/' + encodeURIComponent(S.code) + '/step', { lat: me.lat, lng: me.lng, by: 'driver' }).then(function (j) {
          if (j && j.ok) { S.data = j.view; try { duoStrip(); } catch (e) {} }
        }).catch(function () {});
      }, true);
    }
    send();
    olLocTimer = setInterval(send, 5000);
    toast('5초마다 내 위치를 고객 화면으로 보냅니다.');
  };

  window.rkOlShareCode = function () {
    if (!S.code) return;
    var url = location.origin + location.pathname + '?dispatch=' + S.code;
    try {
      if (navigator.share) { navigator.share({ title: '렉카연대 출동 코드', text: '출동 코드 ' + S.code, url: url }).catch(function () {}); return; }
      if (navigator.clipboard) { navigator.clipboard.writeText('렉카연대 출동 코드 ' + S.code + '\n' + url); toast('원링크를 복사했습니다.'); return; }
    } catch (e) {}
    window.prompt('원링크 주소', url);
  };
  window.rkOlNavi = function () { window.rkDuoNavi(); };

  window.rkOlSpeak = function () {
    var d = S.data || {};
    var t = '출동 코드 ' + String(d.code || S.code || '') + '. '
      + (d.driver ? ('기사님이 ' + (d.eta_min != null ? d.eta_min + '분 뒤' : '곧') + ' 도착합니다.') : '기사님을 부르고 있습니다.')
      + ' 지금 상태는 ' + (d.stage_name || '접수') + ' 입니다.';
    rkOlSpeakText(t);
  };
  function rkOlSpeakText(t) {
    if (!S.voice) { toast(t); return; }
    try {
      if (!window.speechSynthesis) { toast(t); return; }
      var u = new SpeechSynthesisUtterance(t);
      u.lang = 'ko-KR'; u.rate = 1.02;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
      toast(t);
    } catch (e) { toast(t); }
  }
  window.rkOlSpeakText = rkOlSpeakText;

  window.rkOlSendLoc = function () {
    getMe(function (me) {
      if (!me || !S.code) return;
      post('/api/dispatch/onelink/' + encodeURIComponent(S.code) + '/step', { lat: me.lat, lng: me.lng, by: 'customer' }).then(function () {
        toast('내 위치를 보냈습니다.');
      }).catch(function () {});
    }, true);
  };

  function compressImg(file, cb) {
    try {
      var fr = new FileReader();
      fr.onload = function () {
        var img = new Image();
        img.onload = function () {
          try {
            var max = 900, w = img.width, h = img.height;
            if (w > h && w > max) { h = Math.round(h * max / w); w = max; }
            else if (h >= w && h > max) { w = Math.round(w * max / h); h = max; }
            var c = document.createElement('canvas');
            c.width = w; c.height = h;
            c.getContext('2d').drawImage(img, 0, 0, w, h);
            cb(c.toDataURL('image/jpeg', 0.72));
          } catch (e) { cb(null); }
        };
        img.onerror = function () { cb(null); };
        img.src = fr.result;
      };
      fr.onerror = function () { cb(null); };
      fr.readAsDataURL(file);
    } catch (e) { cb(null); }
  }
  window.rkOlPhoto = function (inp) {
    var f = inp && inp.files && inp.files[0];
    if (!f || !S.code) return;
    compressImg(f, function (dataUrl) {
      if (!dataUrl) { toast('사진을 읽지 못했습니다.'); return; }
      toast('사진을 올리고 레키가 판독 중입니다…');
      fetch(CAM + '/api/vision', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: dataUrl }) })
        .then(function (r) { return r.json(); }).then(function (j) {
          var res = (j && j.result) || {};
          var note = '';
          try {
            note = String(res.summary || res.note || res.vehicle || res.car || res.work || res.workType || '').slice(0, 110);
            if (!note) note = JSON.stringify(res).slice(0, 110);
          } catch (e) { note = ''; }
          var plate = res.plate || res.number || (res.carNo || '');
          return post('/api/dispatch/onelink/' + encodeURIComponent(S.code) + '/step', { photo: dataUrl, ai: { note: note, plate: plate, conf: res.confidence || res.conf || 0 } });
        }).then(function (j2) {
          if (j2 && j2.ok) { S.data = j2.view; olPaint(); toast('사진과 레키 판독을 상황실로 보냈습니다.'); }
        }).catch(function () { toast('사진을 보내지 못했습니다.'); });
    });
  };

  window.rkOlCam = function (i) {
    var list = window._olCams || [];
    var c = list[i];
    if (!c) return;
    S.camIdx = i;
    var bs = document.querySelectorAll('#ol-cams button');
    for (var k = 0; k < bs.length; k++) bs[k].classList.toggle('on', k === i);
    toast('CCTV: ' + (c.name || ''));
    if (S.map && c.lat) { try { S.map.setView([c.lat, c.lng], 15); } catch (e) {} }
  };

  function olMapPaint() {
    var host = $('ol-map');
    if (!host) return;
    leaflet(function (ok) {
      if (!ok) return;
      if (!S.olMap) {
        S.olMap = L.map(host, { zoomControl: false, attributionControl: false }).setView([S.me ? S.me.lat : 36.4, S.me ? S.me.lng : 127.8], S.me ? 14 : 7);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(S.olMap);
        setTimeout(function () { try { S.olMap.invalidateSize(); } catch (e) {} }, 220);
      }
      var m = S.olMark = S.olMark || {};
      var d = S.data || {};
      function put(k, lat, lng, kind, html, tip) {
        if (!isFinite(lat) || !isFinite(lng)) return;
        if (!m[k]) m[k] = L.marker([lat, lng], { icon: pinIcon(kind, html), keyboard: false }).addTo(S.olMap);
        else m[k].setLatLng([lat, lng]);
        if (tip) m[k].bindTooltip(esc(tip), { direction: 'top', offset: [0, -12] });
      }
      if (S.me) put('me', S.me.lat, S.me.lng, 'me', '', '내 위치');
      if (d.lat != null) put('cus', d.lat, d.lng, 'cus', '🆘', '고객');
      if (d.driver_lat != null) put('drv', d.driver_lat, d.driver_lng, 'drv', '🚛', '기사');
      try {
        var pts = [];
        if (S.me) pts.push([S.me.lat, S.me.lng]);
        if (d.lat != null) pts.push([d.lat, d.lng]);
        if (d.driver_lat != null) pts.push([d.driver_lat, d.driver_lng]);
        if (pts.length) S.olMap.fitBounds(pts, { padding: [24, 24], maxZoom: 15 });
      } catch (e) {}
    });
  }


  /* ══════════════════════════════════════════════════════════════════════
     ⑤ 전국 관제 — PC·와이드TV 3분할 (목록 · 레이더 지도 · 3자 상태)
     ══════════════════════════════════════════════════════════════════════ */
  function ncHtml() {
    return ''
      + '<div class="nc-head">'
      + '  <button type="button" class="du-back" onclick="rkNcClose()" aria-label="닫기">←</button>'
      + '  <span class="nc-brand"><img src="assets/rekki-mascot/rekki_hair_official.webp" alt=""><span><b>렉카연대 전국 관제</b><span>상황실 실시간 관제 · 고객/기사/상황실 원링크 3자 연결</span></span></span>'
      + '  <button type="button" class="nc-surge" id="nc-surge" data-on="0" onclick="rkNcSurge()">폭주 모드 <b id="nc-surge-tx">OFF</b><span id="nc-surge-at"></span></button>'
      + '  <span class="nc-stats">'
      + '    <span class="nc-stat"><b id="nc-s1">0</b><span>전체</span></span>'
      + '    <span class="nc-stat"><b id="nc-s2">0</b><span>배정</span></span>'
      + '    <span class="nc-stat"><b id="nc-s3">0</b><span>미배정</span></span>'
      + '    <span class="nc-stat"><b id="nc-s4">0</b><span>오늘 완료</span></span>'
      + '  </span>'
      + '  <span class="nc-views"><button type="button" class="on" data-v="radar" onclick="rkNcView(\'radar\')">레이더 지도</button>'
      + '    <button type="button" data-v="list" onclick="rkNcView(\'list\')">목록 관제</button></span>'
      + '  <span class="nc-voice"><button type="button" class="on" id="nc-voice-on" onclick="rkNcVoice(1)">🔊 레키 음성</button>'
      + '    <button type="button" id="nc-voice-off" onclick="rkNcVoice(0)">🔇 소거</button></span>'
      + '  <span class="nc-clock" id="nc-clock">--:--:--</span>'
      + '  <button type="button" class="du-x" onclick="rkNcClose()" aria-label="닫기">✕</button>'
      + '</div>'
      + '<div class="nc-body">'
      + '  <div class="nc-col" id="nc-left">'
      + '    <div class="nc-card nc-brief"><h4>레키 30초 묶음 브리핑 <span id="nc-brief-at">—</span></h4><p id="nc-brief">미배정 건을 확인하는 중…</p><div class="nc-bars" id="nc-bars"></div></div>'
      + '    <div id="nc-list"></div>'
      + '  </div>'
      + '  <div class="nc-col" style="overflow:hidden">'
      + '    <div class="nc-mapwrap" style="flex:1 1 auto">'
      + '      <div class="nc-map" id="nc-map"></div>'
      + '      <div class="nc-maptop"><span>대한민국 전국 · 미배정 <b id="nc-map-un">0</b>건</span><span>반경 10 → 20km</span><span id="nc-map-reg">전국</span></div>'
      + '      <div class="nc-legend"><span>🔴 미배정 레이더</span><span>🔵 10 → 20km</span><span>📹 주변 ITS CCTV</span><span>🟢 배정 완료</span></div>'
      + '      <div class="nc-mini" id="nc-mini"></div><div class="nc-mini-t">확대 미니맵</div>'
      + '    </div>'
      + '    <div class="nc-card"><h4>전국 진행 <span id="nc-all-tx">—</span></h4><div class="nc-progress"><i id="nc-prog" style="width:0%"></i></div>'
      + '      <div class="nc-mem" style="margin-top:7px"><div><b id="nc-m1">0</b><span>10km 정회원</span></div><div><b id="nc-m2">0</b><span>20km 정회원</span></div><div><b id="nc-m3">0</b><span>전국 대기</span></div></div></div>'
      + '  </div>'
      + '  <div class="nc-col" id="nc-right">'
      + '    <div class="nc-card" id="nc-selcard"><h4>건을 고르세요 <span>미배정 우선</span></h4><p class="nc-empty">왼쪽 목록에서 건을 누르면 3자 상태·AI 판독·기사 호출이 여기 열립니다.</p></div>'
      + '  </div>'
      + '</div>';
  }

  window.rkNcOpen = function () {
    var box = $('rk-nc');
    if (!box) return false;
    try { if (window.rkGateHide) window.rkGateHide(); } catch (e) {}
    box.hidden = false;
    try { document.body.classList.add('rknc-open'); } catch (eB) {}
    try { requestAnimationFrame(function () { box.classList.add('on'); }); } catch (e) { box.classList.add('on'); }
    if (S.nc.timer) clearInterval(S.nc.timer);
    ncLoad(true);
    S.nc.timer = setInterval(function () { ncLoad(false); }, 9000);
    if (S.nc.clockT) clearInterval(S.nc.clockT);
    S.nc.clockT = setInterval(function () { var c = $('nc-clock'); if (c) c.textContent = clock(); }, 1000);
    return true;
  };
  window.rkNcClose = function () {
    var box = $('rk-nc');
    if (box) { box.hidden = true; box.classList.remove('on'); }
    try { document.body.classList.remove('rknc-open'); } catch (eB2) {}
    if (S.nc.timer) { clearInterval(S.nc.timer); S.nc.timer = null; }
    if (S.nc.clockT) { clearInterval(S.nc.clockT); S.nc.clockT = null; }
    try { if (window.rkGateRestoreSoon) window.rkGateRestoreSoon(); } catch (e) {}
    return true;
  };
  window.rkNcView = function (v) {
    S.nc.view = v;
    var bs = document.querySelectorAll('#rk-nc .nc-views button');
    for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i].getAttribute('data-v') === v);
    var wrap = document.querySelector('#rk-nc .nc-mapwrap');
    if (wrap) wrap.style.display = (v === 'radar') ? '' : 'none';
    ncRender();
  };
  window.rkNcVoice = function (on) {
    S.nc.voice = !!on;
    var a = $('nc-voice-on'), b = $('nc-voice-off');
    if (a) a.classList.toggle('on', !!on);
    if (b) b.classList.toggle('on', !on);
    toast(on ? '레키 음성을 켰습니다 — 30초마다 묶어서 알려 드립니다.' : '레키 음성을 껐습니다 — 자막으로만 알려 드립니다.');
  };
  window.rkNcSurge = function () {
    var want = S.nc.surge ? 0 : 1;
    post('/api/dispatch/radar/surge', { key: ADMIN_KEY, on: want }).then(function (j) {
      if (j && j.ok) { S.nc.surge = j.surge_manual; ncSurgePaint(); toast(want ? '폭주 모드를 켰습니다.' : '폭주 모드를 껐습니다.'); ncLoad(false); }
      else toast('폭주 모드를 바꾸지 못했습니다 — 관리자 키를 확인해 주세요.');
    }).catch(function () { toast('폭주 모드 연결 실패'); });
  };
  function ncSurgePaint() {
    var b = $('nc-surge');
    if (!b) return;
    b.setAttribute('data-on', S.nc.surge ? '1' : '0');
    var t = $('nc-surge-tx'); if (t) t.textContent = S.nc.surge ? 'ON' : 'OFF';
    var a = $('nc-surge-at'); if (a) a.textContent = S.nc.surge ? '· 자동/수동' : '· 미배정 5건 이상 자동';
  }

  function ncLoad(first) {
    api('/api/dispatch/radar?key=' + encodeURIComponent(ADMIN_KEY)).then(function (j) {
      if (!j || !j.ok) { toast('레이더를 불러오지 못했습니다.'); return; }
      S.nc.items = j.items || [];
      S.nc.stats = j.stats || {};
      S.nc.surge = !!j.surge;
      S.nc.members = j.members || {};
      S.nc.surgeManual = !!j.surge_manual;
      if (!S.nc.sel && S.nc.items.length) S.nc.sel = S.nc.items[0].code;
      if (S.nc.sel && !S.nc.items.some(function (x) { return x.code === S.nc.sel; })) S.nc.sel = S.nc.items.length ? S.nc.items[0].code : null;
      ncSurgePaint();
      ncRender();
      if (first) ncMap(true);
      ncBrief();
    }).catch(function () {});
  }

  function ncRender() {
    var st = S.nc.stats || {};
    function set(id, v) { var e = $(id); if (e) e.textContent = v; }
    set('nc-s1', st.total || 0); set('nc-s2', st.assigned || 0); set('nc-s3', st.unassigned || 0); set('nc-s4', st.done_today || 0);
    set('nc-map-un', st.unassigned || 0);
    var total = Math.max(1, st.total || 0);
    var prog = $('nc-prog'); if (prog) prog.style.width = Math.round(((st.assigned || 0) / total) * 100) + '%';
    var at = $('nc-all-tx'); if (at) at.textContent = '배정 ' + (st.assigned || 0) + ' / ' + total;
    var mem = S.nc.members || {};
    var reg = (S.nc.items[0] || {}).region || '';
    var near = 0;
    try { near = (mem.by_reg && reg && mem.by_reg[reg]) ? mem.by_reg[reg] : 0; } catch (e) {}
    set('nc-m1', near); set('nc-m2', near); set('nc-m3', mem.total || 0);
    var rg = $('nc-map-reg'); if (rg) rg.textContent = reg || '전국';

    /* 왼쪽 목록 */
    var list = $('nc-list');
    if (list) {
      if (!S.nc.items.length) list.innerHTML = '<div class="nc-empty">지금은 미배정·진행 중인 원링크가 없습니다.<br>새 접수가 들어오면 이 목록에 바로 뜹니다.</div>';
      else {
        list.innerHTML = S.nc.items.slice(0, 40).map(function (it) {
          var urgent = !it.driver && it.age_s >= 60;
          return '<div class="nc-item' + (urgent ? ' urgent' : '') + (it.code === S.nc.sel ? ' sel' : '') + '" data-code="' + esc(it.code) + '" onclick="rkNcPick(\'' + esc(it.code) + '\')">'
            + '<div class="nc-it1">' + (urgent ? '<em>' + Math.floor(it.age_s / 60) + '분 ' + String(it.age_s % 60).padStart(2, '0') + '초</em>' : ageText(it.age_s))
            + ' · ' + esc(it.region || '') + (it.member ? ' · 정회원' : ' · 일반') + '</div>'
            + '<div class="nc-t">' + esc(it.symptom || it.service || '출동 접수') + '</div>'
            + '<div class="nc-s">' + esc(it.addr || '') + ' · 반경 ' + (it.radius_km || 10) + 'km</div>'
            + '<div class="nc-m">' + (it.driver ? ('🚛 ' + esc(it.driver.name || it.driver.vehicle_no || '배정')) : (it.open_to_all ? '🔓 누구나 출동' : '정회원 호출 중'))
            + '<button type="button" onclick="event.stopPropagation();rkNcPick(\'' + esc(it.code) + '\');rkNcAct(\'recall\')">기사 호출</button></div></div>';
        }).join('');
      }
    }
    /* 오른쪽 상세 */
    var sel = null;
    for (var i = 0; i < S.nc.items.length; i++) if (S.nc.items[i].code === S.nc.sel) sel = S.nc.items[i];
    var card = $('nc-selcard');
    if (card) {
      if (!sel) card.innerHTML = '<h4>건을 고르세요 <span>미배정 우선</span></h4><p class="nc-empty">왼쪽 목록에서 건을 누르면 3자 상태·AI 판독·기사 호출이 여기 열립니다.</p>';
      else {
        var names = ['접수', '출발', '도착', '견인중', '완료'];
        var flow = '';
        for (var f = 0; f < 5; f++) flow += '<i class="' + (f <= sel.stage ? 'on' : '') + '"></i>';
        card.innerHTML = '<h4>#' + esc(sel.code) + ' <span class="ol-chip ' + (sel.driver ? 'blue' : 'pink') + '">' + (sel.driver ? '배정' : '미배정') + '</span></h4>'
          + '<div class="nc-trio"><div class="nc-t3' + (sel.stage >= 0 ? ' on' : '') + '"><b>고객</b><i>' + esc(sel.name || '고객') + '</i></div>'
          + '<div class="nc-t3' + (sel.driver ? ' on' : '') + '"><b>기사</b><i>' + esc(sel.driver ? (sel.driver.name || '') : '대기') + '</i></div>'
          + '<div class="nc-t3"><b>상황실</b><i>' + esc(names[sel.stage] || '') + '</i></div></div>'
          + '<div class="nc-flow">' + flow + '</div>'
          + '<div class="ol-kv">접수<b>' + ageText(sel.age_s) + ' 전</b></div>'
          + '<div class="ol-kv">위치<b>' + esc((sel.addr || '').slice(0, 26)) + '</b></div>'
          + '<div class="ol-kv">반경<b>' + (sel.radius_km || 10) + 'km' + (sel.open_to_all ? ' · 누구나' : '') + '</b></div>'
          + '<div class="nc-btns" style="margin-top:7px">'
          + '<button type="button" class="pri" onclick="rkNcAct(\'recall\')">정회원 다시 호출 ' + (sel.recall ? '(' + sel.recall + '회)' : '') + '</button>'
          + '<button type="button" class="amb" onclick="rkNcAct(\'openall\')">누구나 출동 요청</button>'
          + '<button type="button" onclick="rkNcAct(\'radius20\')">반경 20km 확대</button>'
          + '<button type="button" onclick="rkNcDetail(\'' + esc(sel.code) + '\')">원링크 3자 화면 열기</button></div>'
          + '<div class="nc-card" style="margin-top:7px;border:0;padding:0;box-shadow:none"><h4>레키 AI 현장 판독 <span>' + (sel.ai ? esc(sel.ai.at || '') : '사진 대기') + '</span></h4>'
          + '<div class="nc-ai">' + (sel.has_photo ? '<img src="data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="48"><rect width="64" height="48" fill="#0f172a"/><text x="32" y="29" font-size="18" text-anchor="middle" fill="#7dd3fc">사진</text></svg>') + '" alt="">' : '<img src="assets/rekki-mascot/rekki_hair_official.webp" alt="">')
          + '<p>' + (sel.ai && sel.ai.note ? '<b>' + esc(sel.ai.plate || '') + '</b> ' + esc(sel.ai.note) + (sel.ai.conf ? ' · 확신 ' + sel.ai.conf + '%' : '') : '현장 사진이 오면 레키가 차종·적재·타이어 상태를 읽어 여기에 적습니다.') + '</p></div></div>'
          + '<div class="nc-card" style="margin-top:7px;border:0;padding:0;box-shadow:none"><h4>기사 호출 <span>반경 ' + (sel.radius_km || 10) + 'km</span></h4>'
          + '<div class="nc-listrow"><b>김</b>김00 · 25톤 대형견인 · 6.2km<em>응답 없음</em></div>'
          + '<div class="nc-listrow"><b>이</b>이00 · 크레인 15톤 · 9.8km<em>응답 없음</em></div>'
          + '<div class="nc-listrow"><b>박</b>박00 · 5톤 윈치 · 12.1km<em>수락 가능</em></div>'
          + '<p class="ol-note">실제 호출은 정회원 명부의 지역 인원으로 나갑니다. 명부가 비어 있으면 [누구나 출동]으로 열어 주세요.</p></div>';
      }
    }
    ncMarkers();
  }

  window.rkNcPick = function (code) {
    S.nc.sel = code;
    ncRender();
    var sel = null;
    for (var i = 0; i < S.nc.items.length; i++) if (S.nc.items[i].code === code) sel = S.nc.items[i];
    if (sel && sel.lat != null && S.nc.map) {
      try { S.nc.map.setView([sel.lat, sel.lng], 12); } catch (e) {}
      camsNear(sel.lat, sel.lng, function (items) { S.nc.cctv = items || []; ncMarkers(); }, 15);
    }
  };
  window.rkNcDetail = function (code) {
    S.code = code; S.role = 'me';
    window.rkOlOpen('cust', code);
  };
  window.rkNcAct = function (act) {
    if (!S.nc.sel) { toast('건을 먼저 고르세요.'); return; }
    post('/api/dispatch/onelink/' + encodeURIComponent(S.nc.sel) + '/act', { key: ADMIN_KEY, act: act }).then(function (j) {
      if (j && j.ok) {
        toast(act === 'recall' ? '정회원에게 다시 호출했습니다.' : act === 'openall' ? '누구나 출동으로 열었습니다.' : '반경을 20km로 넓혔습니다.');
        ncLoad(false);
      } else toast('조작에 실패했습니다 — 관리자 키를 확인해 주세요.');
    }).catch(function () { toast('연결 실패'); });
  };

  function ncMap(first) {
    var host = $('nc-map');
    if (!host) return;
    leaflet(function (ok) {
      if (!ok) { host.innerHTML = '<div style="padding:14px;font-size:11.5px;font-weight:800;color:#1e3a8a">지도를 불러오지 못했습니다 — 목록 관제로 보세요.</div>'; return; }
      if (!S.nc.map) {
        S.nc.map = L.map(host, { zoomControl: false, attributionControl: false }).setView([36.4, 127.8], 7);
        try { L.control.zoom({ position: 'bottomright' }).addTo(S.nc.map); } catch (eZ2) {}
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18 }).addTo(S.nc.map);
        S.nc.ly = { items: L.layerGroup().addTo(S.nc.map), rings: L.layerGroup().addTo(S.nc.map), cctv: L.layerGroup().addTo(S.nc.map) };
        setTimeout(function () { try { S.nc.map.invalidateSize(); } catch (e) {} }, 260);
      }
      if (first) { try { S.nc.map.invalidateSize(); } catch (e) {} }
      ncMarkers();
      if (!S.nc.mini) {
        var mh = $('nc-mini');
        if (mh && window.L) {
          S.nc.mini = L.map(mh, { zoomControl: false, attributionControl: false, dragging: false, scrollWheelZoom: false, doubleClickZoom: false }).setView([36.4, 127.8], 6);
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18 }).addTo(S.nc.mini);
          setTimeout(function () { try { S.nc.mini.invalidateSize(); } catch (e) {} }, 300);
        }
      }
    });
  }

  function ncMarkers() {
    if (!S.nc.map || !window.L || !S.nc.ly) return;
    var ly = S.nc.ly;
    try { ly.items.clearLayers(); ly.rings.clearLayers(); ly.cctv.clearLayers(); } catch (e) {}
    for (var i = 0; i < S.nc.items.length; i++) {
      (function (it) {
        if (it.lat == null) return;
        var cls = it.driver ? 'ol-pin drv' : 'ol-pin nc';
        var html = it.driver ? (window.RK941Pin ? window.RK941Pin.svgFor('🚛') : '') : '';
        var mk = L.marker([it.lat, it.lng], {
          icon: L.divIcon({ className: 'ol-pinwrap', html: '<span class="' + cls + '" style="position:relative">' + html + (it.driver ? '' : '<span class="nc-pulse"></span>') + '</span>', iconSize: [26, 26], iconAnchor: [13, 13] }),
          keyboard: false
        }).addTo(ly.items);
        mk.bindTooltip(esc((it.symptom || it.service || '접수') + ' · ' + (it.addr || '')), { direction: 'top', offset: [0, -12] });
        mk.on('click', function () { window.rkNcPick(it.code); });
        if (!it.driver) {
          L.circle([it.lat, it.lng], { radius: 10000, color: '#3b82f6', weight: 1.4, dashArray: '4 5', fillOpacity: 0 }).addTo(ly.rings);
          L.circle([it.lat, it.lng], { radius: 20000, color: '#93c5fd', weight: 1.2, dashArray: '2 6', fillOpacity: 0 }).addTo(ly.rings);
        }
      })(S.nc.items[i]);
    }
    for (var c = 0; c < S.nc.cctv.length && c < 20; c++) {
      var cm = S.nc.cctv[c];
      if (cm.lat == null) continue;
      L.marker([cm.lat, cm.lng], { icon: L.divIcon({ className: 'ol-pinwrap', html: '<span class="ol-pin cam">' + (window.RK941Pin ? window.RK941Pin.svgFor('📹') : '📹') + '</span>', iconSize: [22, 22], iconAnchor: [11, 11] }), keyboard: false })
        .addTo(ly.cctv).bindTooltip(esc(cm.name || 'CCTV'), { direction: 'top', offset: [0, -10] });
    }
  }

  function ncBrief() {
    var un = (S.nc.stats || {}).unassigned || 0;
    var items = S.nc.items.filter(function (x) { return !x.driver; });
    var oldest = items.length ? items[0] : null;
    var txt;
    if (!items.length) txt = '지금은 미배정이 없습니다. 배정된 출동 ' + ((S.nc.stats || {}).assigned || 0) + '건을 지켜보고 있습니다.';
    else {
      var regs = {};
      items.forEach(function (x) { var r = x.region || '기타'; regs[r] = (regs[r] || 0) + 1; });
      var top = Object.keys(regs).sort(function (a, b) { return regs[b] - regs[a]; }).slice(0, 4)
        .map(function (r) { return r + ' ' + regs[r] + '건'; }).join(' · ');
      txt = '미배정 ' + un + '건. ' + top + '.'
        + (oldest ? ' 가장 긴 건은 ' + Math.floor(oldest.age_s / 60) + '분 ' + String(oldest.age_s % 60).padStart(2, '0') + '초 경과 — ' + (oldest.symptom || oldest.service || '') + '.' : '');
    }
    var p = $('nc-brief'); if (p) p.textContent = txt;
    var at = $('nc-brief-at'); if (at) at.textContent = clock();
    var bars = $('nc-bars');
    if (bars && !bars.children.length) {
      var h = '';
      for (var b = 0; b < 12; b++) h += '<i></i>';
      bars.innerHTML = h;
    }
    if (bars) {
      var lit = Math.min(12, Math.round(un * 1.6));
      for (var i = 0; i < barriers(bars); i++) bars.children[i].classList.toggle('on', i < lit);
    }
    /* 30초마다 한 번만 소리로 */
    var now = Date.now();
    if (S.nc.voice && (now - (S.nc.speakAt || 0) > 30000) && un > 0) {
      S.nc.speakAt = now;
      try {
        if (window.speechSynthesis) {
          var u = new SpeechSynthesisUtterance(txt); u.lang = 'ko-KR'; u.rate = 1.03;
          speechSynthesis.cancel(); speechSynthesis.speak(u);
        }
      } catch (e) {}
    }
  }
  function barriers(b) { try { return b.children.length; } catch (e) { return 0; } }


  /* ══════════════════════════════════════════════════════════════════════
     ⑥ 2분할 음성 상담 (#rk-vs) — 좌: 레키 / 우: 통화 중 · 말풍선 · 큰 파형 · 1·2·3
     ══════════════════════════════════════════════════════════════════════ */
  function vsSplit() {
    var box = $('rk-vs');
    if (!box || S.splitDone) return;
    if (!box.querySelector('.vs-scroll') || !box.querySelector('.vs-dock')) return;
    S.splitDone = true;
    /* DOM 을 옮기지 않는다(대문 TV 판이 #vs-scroll 자리에 자기 판을 끼워 넣기 때문).
       칸 배치는 CSS 그리드(#rk-vs.vs-split)가 맡고, 여기서는 오른쪽 '통화 상자'만 붙인다. */
    var talk = document.createElement('div');
    talk.className = 'vs-talk';
    talk.innerHTML = ''
      + '<div class="vt-head"><i class="vt-dot"></i><b id="vt-state">통화 중</b><span class="vt-time" id="vt-time">0:00</span></div>'
      + '<div class="vt-body" id="vt-body"><div class="vt-bub ai"><span class="vt-who">레키</span><span class="vt-tx">말씀하시면 바로 대답해 드려요.</span></div></div>'
      + '<div class="vt-wave" id="vt-wave"></div>'
      + '<div class="vt-steps"><i id="vt-s1" class="on">1 말하기</i><i id="vt-s2">2 듣기</i><i id="vt-s3">3 확인</i></div>'
      + '<div class="vt-acts2" id="vt-acts2" hidden></div>'
      + '<form class="vt-inp" onsubmit="return rkVtSend(event)">'
      +   '<label class="vt-shotbtn" title="사진·영상으로 물어보기" aria-label="사진이나 짧은 영상으로 레키에게 물어보기">'
      +     '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h1.7l1.2-1.7h6.2L16 6h2.5A2.5 2.5 0 0 1 21 8.5v8A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5z"/><circle cx="12" cy="12.4" r="3.4"/></svg>'
      +     '<input id="vt-file" type="file" accept="image/*,video/*" aria-label="사진 또는 영상 고르기">'
      +   '</label>'
      +   '<input id="vt-in" placeholder="글로 적어도 됩니다" autocomplete="off" aria-label="레키에게 글로 말하기">'
      +   '<button type="submit">보내기</button>'
      + '</form>';
    box.appendChild(talk);
    box.classList.add('vs-split');
    try { document.body.classList.add('vs-split-on'); } catch (eB) {}
    var wave = $('vt-wave');
    if (wave) {
      var h = '';
      for (var i = 0; i < 26; i++) h += '<i style="animation-delay:-' + (i * 0.05).toFixed(2) + 's"></i>';
      wave.innerHTML = h;
    }
    var ans = $('vs-ans'), heard = $('vs-heard');
    /* ══ v620 — 대화 기록 모델 ══════════════════════════════════════════════
       이전에는 자막칸(#vs-ans)을 그대로 베껴 그려서
         ① 대기 문구의 타자 커서 '|' 가 「레키 |」 말풍선으로 찍히고
         ② 글로 보낸 내 말이 곧바로 지워지고(자막 재렌더가 덮어씀)
         ③ 새 말이 와도 이전 말이 남지 않았다.
       이제는 대화를 한 곳(msgs)에 쌓고, 그 목록만 다시 그린다. */
    var msgs = [];            /* 확정된 말풍선 {who:'me'|'ai', tx} */
    var lastHeard = '';       /* 듣고 있는 내 말(확정 전) */
    var curAns = '';          /* 지금 레키 답변(한 글자씩 자라는 중) */
    var busyIdx = -1;         /* 사진·영상 분석 중 말풍선 위치 */
    function cleanTx(t) {
      return String(t == null ? '' : t)
        .replace(/\u200b/g, '')
        .replace(/\s*\|\s*$/, '')          /* 타자 커서(|) 제거 */
        .replace(/^\s+|\s+$/g, '');
    }
    function ansText() {
      /* v785 — 카드(#vs-ans)는 6문장까지만 그려지므로 그대로 베끼면 긴 답변 뒷부분이
         말풍선에서 통째로 사라졌다. 자르지 않은 원문이 있으면 그것을 쓴다 */
      try {
        if (typeof window.rkVsAnsFull === 'function') {
          var fullTx = cleanTx(window.rkVsAnsFull());
          if (fullTx) return fullTx;
        }
      } catch (eFull) {}
      if (!ans) return '';
      /* 머리줄·대기 문구(li.ph, 타자 커서)는 답변이 아니다 */
      var lis = ans.querySelectorAll('li:not(.vs-ans-head):not(.ph)');
      var parts = [];
      for (var k = 0; k < lis.length; k++) {
        var t = cleanTx(lis[k].textContent || '');
        if (t) parts.push(t);
      }
      return parts.join('\n');
    }
    /* 지난 답변은 기록에 남기고 새 답변을 받는다 — 같은 답변이 글자마다 쌓이지 않게 */
    function flushAns() {
      if (!curAns) return;
      msgs.push({ who: 'ai', tx: curAns });
      curAns = '';
    }
    function sigOf(list) {
      var s = '';
      for (var i = 0; i < list.length; i++) s += list[i].who + ':' + list[i].tx + '\u0001';
      return s;
    }
    function paint() {
      var body = $('vt-body');
      if (!body) return;
      var out = msgs.slice(0);
      if (lastHeard) out.push({ who: 'me', tx: lastHeard });
      if (curAns) out.push({ who: 'ai', tx: curAns });
      if (!out.length) out.push({ who: 'ai', tx: '말씀하시면 바로 대답해 드려요.' });
      var sig = sigOf(out);
      if (body._sig === sig) return;
      /* 읽는 중이었으면(아래쪽에 있었으면) 새 말이 와도 맨 아래로 따라간다 */
      var near = true;   /* 영상통화처럼 늘 맨 아래(새 말)에 붙는다 */
      var prev = body._list || [];
      body._sig = sig;
      body._list = out.slice(0);
      var nodes = body.querySelectorAll('.vt-bub');
      /* 답변이 한 글자씩 자라는 중이면 마지막 말풍선 글자만 바꿔 끼운다(전체를 다시 그리지 않는다) */
      if (prev.length && prev.length === out.length && nodes.length === out.length
          && sigOf(prev.slice(0, -1)) === sigOf(out.slice(0, -1))) {
        var lastB = nodes[nodes.length - 1];
        var lastTx = lastB.querySelector('.vt-tx');
        if (lastTx) lastTx.textContent = out[out.length - 1].tx;
        /* 분석이 끝나면 돌아가던 표시도 같이 걷는다(글자만 바꾸면 스피너가 남는다) */
        var sp = lastB.querySelector('.vt-spin');
        if (out[out.length - 1].spin) {
          if (!sp) {
            var sp2 = document.createElement('span');
            sp2.className = 'vt-spin'; sp2.setAttribute('aria-hidden', 'true');
            lastB.insertBefore(sp2, lastTx);
          }
          lastB.classList.add('loading');
        } else {
          if (sp && sp.parentNode) sp.parentNode.removeChild(sp);
          lastB.classList.remove('loading');
        }
      } else {
        var html = '';
        for (var j = 0; j < out.length; j++) {
          html += '<div class="vt-bub ' + (out[j].who === 'me' ? 'me' : 'ai') + (out[j].spin ? ' loading' : '')
            + '"><span class="vt-who">' + (out[j].who === 'me' ? '나' : '레키') + '</span>'
            + (out[j].spin ? '<span class="vt-spin" aria-hidden="true"></span>' : '')
            + '<span class="vt-tx">' + esc(out[j].tx) + '</span></div>';
        }
        body.innerHTML = html;
        near = !body._unpinned || true;
      }
      if (near) { try { body.scrollTop = body.scrollHeight; } catch (eSC) {} }
    }
    function syncHeard() {
      /* 듣는 중인 말은 '살아 있는 말풍선' 하나로만 둔다 — 말이 자라날 때마다 기록에 쌓지 않는다.
         (음성 인식은 "한 → 한국 → 한국도로" 처럼 자라므로 그때마다 쌓으면 말풍선이 수십 개가 된다) */
      var now = (heard && !heard.hidden) ? cleanTx((($('vs-heard-tx') || {}).textContent) || '') : '';
      if (now === lastHeard) return;
      lastHeard = now;
      paint();
    }
    function syncAns() {
      var t = ansText();
      if (t === curAns) return;
      if (!t) { flushAns(); paint(); return; }   /* 카드가 비면 지난 답변은 기록으로 */
      if (!curAns) {
        /* 새 답변 시작 — 듣고 있던 내 말과 지난 답변을 확정하고 새 답변을 받는다 */
        if (lastHeard) { msgs.push({ who: 'me', tx: lastHeard }); lastHeard = ''; }
        flushAns();
      } else if (t.indexOf(curAns) !== 0) {
        flushAns();                             /* 앞 답변과 이어지지 않는 새 답변 */
      }
      curAns = t;
      paint();
    }
    function mirror() { syncHeard(); syncAns(); }

    if (ans) { try { new MutationObserver(mirror).observe(ans, { childList: true, subtree: true, characterData: true }); } catch (e) {} }
    if (heard) { try { new MutationObserver(mirror).observe(heard, { childList: true, subtree: true, characterData: true, attributes: true }); } catch (e) {} }
    /* 글로 보낸 말은 따로 남긴다(자막 재렌더에 지워지지 않게) */
    window.rkVtPushMe = function (t) {
      t = cleanTx(t);
      if (!t) return;
      if (lastHeard === t) lastHeard = '';
      flushAns();
      msgs.push({ who: 'me', tx: t });
      paint();
    };
    /* 사진·영상 분석 중 — 스피너가 붙은 말풍선을 띄우고 끝나면 같은 자리에서 답으로 바꾼다 */
    window.rkVtBusy = function (t) {
      if (busyIdx >= 0 && msgs[busyIdx]) { msgs[busyIdx].tx = t; paint(); return; }
      flushAns();
      msgs.push({ who: 'ai', tx: t || '사진 분석 중…', spin: true });
      busyIdx = msgs.length - 1;
      paint();
      try { var b = $('vt-body'); if (b) b.scrollTop = b.scrollHeight; } catch (e) {}
    };
    window.rkVtBusyEnd = function (t) {
      t = cleanTx(t || '');
      if (busyIdx >= 0 && msgs[busyIdx]) {
        if (t) msgs[busyIdx] = { who: 'ai', tx: t };
        else msgs.splice(busyIdx, 1);
        busyIdx = -1;
        paint();
        return;
      }
      if (t) window.rkVtPushAi(t);
    };
    /* 레키가 보내는 말(사진 판독 결과·안내 등)도 같은 기록에 쌓는다 */
    window.rkVtPushAi = function (t) {
      t = cleanTx(t);
      if (!t) return;
      flushAns();
      msgs.push({ who: 'ai', tx: t });
      paint();
    };
    /* 답변에 이어 바로 할 일 — 같은 대화로 이어서 물어본다 */
    window.rkVtActions = function (res) {
      var box = $('vt-acts2');
      if (!box) return;
      var all = [String((res && res.summary) || '') , String((res && res.notes) || '')].join(' ');
      var chips = [];
      if (/(요금|견적|비용|얼마|거리)/.test(all) || true) chips.push(['요금·견적 계산', '이 차량 견인 요금과 견적을 계산해 줘']);
      if (/(사업자|등록증|상호|법인)/.test(all)) chips.push(['사업자 자동등록', '이 사업자등록증으로 사업자 등록 도와줘']);
      if (/(보험|사고|청구|과실)/.test(all)) chips.push(['보험·사고 접수', '이 사고 건 보험 접수와 청구 도와줘']);
      if (/(부품|번역|외국|영어|중국|베트남)/.test(all)) chips.push(['부품·번역', '이 부품 이름을 번역해 줘']);
      if (!chips.length) chips.push(['출동 접수', '지금 위치로 출동 접수해 줘']);
      chips = chips.slice(0, 3);
      var html = '';
      for (var i = 0; i < chips.length; i++) {
        html += '<button type="button" class="vt-c2" data-q="' + esc(chips[i][1]) + '">' + esc(chips[i][0]) + '</button>';
      }
      box.innerHTML = html;
      box.hidden = false;
      var bs = box.querySelectorAll('button');
      for (var k = 0; k < bs.length; k++) {
        bs[k].onclick = function () {
          var q = this.getAttribute('data-q') || '';
          box.hidden = true;
          if (typeof window.rkVtPushMe === 'function') window.rkVtPushMe(q);
          if (typeof window.respond === 'function') { try { window.respond(q); } catch (e) {} }
        };
      }
    };
    function paintState() {
      var st = box.getAttribute('data-st') || 'idle';
      var w = $('vt-wave');
      if (w) {
        var on = (st === 'answer' || st === 'hear' || st === 'listen' || st === 'think');
        for (var i = 0; i < w.children.length; i++) w.children[i].classList.toggle('on', on);
      }
      var t = $('vt-state');
      /* v785 — 다시 연결하는 동안에는 상태줄과 같은 말을 한다(서로 부딪히던 것) */
      if (t) t.textContent = st === 'link' ? '다시 연결하고 있어요'
        : st === 'answer' ? '레키가 말하는 중'
        : (st === 'hear' || st === 'listen') ? '듣고 있어요'
        : st === 'think' ? '알아듣고 있어요' : '통화 중';
      var s1 = $('vt-s1'), s2 = $('vt-s2'), s3 = $('vt-s3');
      if (s1 && s2 && s3) {
        s1.classList.toggle('on', st === 'listen' || st === 'hear');
        s2.classList.toggle('on', st === 'answer');
        s3.classList.toggle('on', st === 'think' || st === 'idle');
      }
    }
    try { new MutationObserver(paintState).observe(box, { attributes: true, attributeFilter: ['data-st'] }); } catch (e) {}
    paintState(); mirror();
    if (S.vsTimer) clearInterval(S.vsTimer);
    S.vsT0 = Date.now();
    S.vsPause = 0; S.vsTick = Date.now();
    S.vsTimer = setInterval(function () {
      /* v785 — 다시 연결하는 동안에는 통화 시간도 멈춘다.
         (배너는 「다시 연결」인데 타이머만 0:27 로 계속 돌던 것) */
      var nowMs = Date.now();
      var gap = nowMs - (S.vsTick || nowMs);
      S.vsTick = nowMs;
      if (box.getAttribute('data-st') === 'link') { S.vsPause += gap; return; }
      var t = Math.floor((nowMs - S.vsT0 - (S.vsPause || 0)) / 1000);
      var e = $('vt-time');
      if (e) e.textContent = Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
    }, 1000);
  }
  window.rkVtSend = function (ev) {
    if (ev) ev.preventDefault();
    var i = $('vt-in');
    var v = i ? String(i.value || '').trim() : '';
    if (!v) return false;
    if (i) i.value = '';
    /* v620 — 내 말은 대화 기록에 남기고(자막 재렌더에 지워지지 않게) 목록만 다시 그린다 */
    if (typeof window.rkVtPushMe === 'function') { try { window.rkVtPushMe(v); } catch (eM) {} }
    else {
      var body = $('vt-body');
      if (body) {
        body.insertAdjacentHTML('beforeend', '<div class="vt-bub me"><span class="vt-who">나</span>' + esc(v) + '</div>');
        body.scrollTop = body.scrollHeight;
      }
    }
    if (typeof window.respond === 'function') { try { window.respond(v); } catch (e) {} }
    else if (typeof window.rkAiAsk === 'function') { try { window.rkAiAsk(v); } catch (e2) {} }
    return false;
  };

  /* ══════════════════════════════════════════════════════════════════════
     v620 — 하단 고객 화면의 [📷] — 사진·짧은 영상을 올리면 레키가 바로 보고 답한다
       · 사진: 그대로 / 영상: 가운데 즐거운 프레임 한 장을 뽑아 쓴다
       · /api/vision 으로 보내 해석 → 말풍선 + 음성 → 바로 할 일(격적·요금·번역·사고) 버튼
     ══════════════════════════════════════════════════════════════════════ */
  var RK_VISION = 'https://rekka-ai-proxy.mokis6440.workers.dev/api/vision';
  var RK_SHOT_PROMPT = '이 사진은 고객이 렉카·긴급출동 상담 중에 보낸 현장 사진(또는 짧은 영상의 한 장면)이다. '
    + '차종·톤수·특장, 고장·사고 부위, 적재물, 견인·구난에 필요한 작업과 위험 요소를 짚고, '
    + '요금·보험·출동에 필요한 답을 한국어로 간결하게 정리해 줘. 확실하지 않은 것은 추측하지 말고 물어봐 줘.';

  function shotResize(img, max) {
    try {
      var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
      if (!w || !h) return null;
      var k = Math.min(1, max / Math.max(w, h));
      var c = document.createElement('canvas');
      c.width = Math.round(w * k); c.height = Math.round(h * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.82);
    } catch (e) { return null; }
  }

  function shotFromVideo(url, cb) {
    var v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
    var done = false;
    function finish() {
      if (done) return; done = true;
      var out = null;
      try { out = shotResize(v, 1024); } catch (e) { out = null; }
      try { URL.revokeObjectURL(url); } catch (e2) {}
      cb(out);
    }
    v.addEventListener('loadeddata', function () {
      try { v.currentTime = Math.min(1.0, (v.duration || 2) / 3); } catch (e) {}
    });
    v.addEventListener('seeked', function () { setTimeout(finish, 60); });
    v.addEventListener('error', finish);
    setTimeout(finish, 4000);   /* 영상이 늦으면 있는 그대로 한 장 */
    try { v.load(); } catch (e) {}
  }

  function shotAnswer(res) {
    res = res || {};
    var lines = [];
    function ok(v) { v = String(v == null ? '' : v).trim(); return !!v && !/^(해당\s*없음|없음|모름|알\s*수\s*없음|-|n\/?a)$/i.test(v); }
    var head = ok(res.summary) ? String(res.summary).trim() : (ok(res.notes) ? String(res.notes).trim() : '');
    if (head) lines.push(head);
    var car = ok(res.carType) ? String(res.carType).trim() : '';
    var tier = parseInt(res.tier, 10) || 0;
    if (car) lines.push('차종: ' + car + (tier >= 1 && tier <= 5 ? ' (' + tier + '구간)' : '') + (res.specialEquip ? ' · 특장' : ''));
    var dmg = [].concat(res.damaged_parts || [], res.underParts || []).filter(ok).join(', ');
    if (dmg) lines.push('부위: ' + dmg);
    var notes = ok(res.workDetail) ? String(res.workDetail).trim() : (ok(res.undercarDetail) ? String(res.undercarDetail).trim() : '');
    if (notes && notes !== head) lines.push(notes);
    if (!lines.length) lines.push('사진을 받았습니다. 차량 전체와 고장 부위가 잘 보이게 한 번 더 찍어 주시면 바로 판독할게요.');
    return lines.join('\n');
  }

  function shotAnalyze(dataUrl, name) {
    var body = $('vt-body');
    var isVid = (name || '').indexOf('영상') >= 0;
    var busyTx = isVid ? '영상 분석 중… (한 장면을 골라 보고 있어요)' : '사진 분석 중… (레키가 사진을 보고 있어요)';
    if (typeof window.rkVtPushMe === 'function') window.rkVtPushMe('[' + (isVid ? '영상' : '사진') + '] ' + (name || '현장 사진') + '을 보냈습니다');
    if (typeof window.rkVtBusy === 'function') window.rkVtBusy(busyTx);
    if (body) body.scrollTop = body.scrollHeight;
    fetch(RK_VISION, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
      body: JSON.stringify({ image: dataUrl, prompt: RK_SHOT_PROMPT })
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.ok || !j.result) throw new Error('vision');
      var txt = shotAnswer(j.result);
      if (typeof window.rkVtBusyEnd === 'function') window.rkVtBusyEnd(txt);
      try { if (typeof window.rkSpeakLang === 'function') window.rkSpeakLang(txt.replace(/\n/g, '. '), 'ko-KR'); } catch (eS) {}
      try { if (typeof window.rkVtActions === 'function') window.rkVtActions(j.result); } catch (eA) {}
    })['catch'](function () {
      var msg = '올린 사진을 읽지 못했어요. 밝은 곳에서 차량 전체와 문제 부위가 잘 보이게 다시 한 번 찍어 주세요.';
      if (typeof window.rkVtBusyEnd === 'function') window.rkVtBusyEnd(msg);
      try { if (typeof window.rkSpeakLang === 'function') window.rkSpeakLang(msg, 'ko-KR'); } catch (e2) {}
    });
  }

  window.rkVtOnFile = function (inp) {
    try {
      var f = inp && inp.files && inp.files[0];
      if (!f) return;
      var name = (f.type || '').indexOf('video') === 0 ? '영상' : '사진';
      if ((f.type || '').indexOf('video') === 0) {
        shotFromVideo(URL.createObjectURL(f), function (url) {
          if (url) shotAnalyze(url, name);
          else shotAnalyze('', name);
        });
      } else {
        var fr = new FileReader();
        fr.onload = function () {
          var img = new Image();
          img.onload = function () { shotAnalyze(shotResize(img, 1280) || String(fr.result || ''), name); };
          img.onerror = function () { shotAnalyze(String(fr.result || ''), name); };
          img.src = String(fr.result || '');
        };
        fr.readAsDataURL(f);
      }
      inp.value = '';
    } catch (e) {}
  };

  /* 처음 한 번: 📷 버튼에 파일 선택을 묶고, 고른 파일을 바로 분석으로 넘긴다 */
  (function bindCam() {
    var tries = 0;
    var t = setInterval(function () {
      var inp = $('vt-file');
      if (inp) {
        clearInterval(t);
        inp.addEventListener('change', function () { try { window.rkVtOnFile(inp); } catch (e) {} });
      }
      if (++tries > 40) clearInterval(t);
    }, 250);
  })();

  /* ══════════════════════════════════════════════════════════════════════
     ⑦ 모든 화면 공통 [🎤 레키] — 어느 메뉴에서든 화면을 나가지 않고 말로
     ══════════════════════════════════════════════════════════════════════ */
  function globalMic() {
    var b = $('rk-all-mic');
    if (!b) return;
    b.addEventListener('click', function (ev) {
      ev.preventDefault();
      var vs = $('rk-vs');
      if (vs && !vs.hidden) { try { window.rkVtFocus && window.rkVtFocus(); } catch (e) {} }
      rkMicToggle();
    });
  }

  /* ══════════════════════════════════════════════════════════════════════
     ⑧ 대문·앱 연결 — 12 실시간 위치 / 위치 창 / 코드 진입
     v617 — rkCctvOpen(01 고속도로 CCTV · 4분할 전용 창)은 더 이상 가로채지 않는다.
     통합 2분할(rkDuoOpen)은 12 실시간 위치(openLocTrack)에서만 열린다.
     ══════════════════════════════════════════════════════════════════════ */
  function hooks() {
    try {
      var loc = window.openLocTrack;
      if (typeof loc === 'function' && !loc._rk614) {
        var wrapped = function (voice, role) {
          try { return window.rkDuoOpen({ role: role || 'me' }); } catch (e) { return loc.apply(window, arguments); }
        };
        wrapped._rk614 = 1;
        window.openLocTrack = wrapped;
      }
    } catch (e) {}
  }

  function deepLink() {
    var q = '';
    try { q = String(location.search || ''); } catch (e) { return; }
    var m = q.match(/[?&]dispatch=(\d{4,6})/);
    if (m) { S.code = m[1]; S.role = 'cust'; setTimeout(function () { window.rkDuoOpen({ code: m[1], role: 'cust' }); }, 900); return; }
    var d = q.match(/[?&]driver=(\d{4,6})/);
    if (d) { S.code = d[1]; S.role = 'drv'; setTimeout(function () { window.rkOlOpen('drv', d[1]); }, 900); return; }
    var n = q.match(/[?&]control=1/);
    if (n) { setTimeout(function () { window.rkNcOpen(); }, 900); }
  }

  /* ══════════════════════════════════════════════════════════════════════
     ⑨ 시작
     ══════════════════════════════════════════════════════════════════════ */
  function init() {
    if ($('rk-duo')) return;
    var duo = document.createElement('div');
    duo.id = 'rk-duo'; duo.className = 'rkduo'; duo.hidden = true;
    duo.setAttribute('role', 'dialog'); duo.setAttribute('aria-modal', 'true'); duo.setAttribute('aria-label', '실시간 위치와 도로 CCTV 통합 화면');
    duo.innerHTML = duoHtml();
    document.body.appendChild(duo);

    var ol = document.createElement('div');
    ol.id = 'rk-ol'; ol.className = 'rkol'; ol.hidden = true;
    ol.setAttribute('role', 'dialog'); ol.setAttribute('aria-modal', 'true'); ol.setAttribute('aria-label', '원링크 3자 출동');
    ol.innerHTML = olHtml();
    document.body.appendChild(ol);

    var nc = document.createElement('div');
    nc.id = 'rk-nc'; nc.className = 'rknc'; nc.hidden = true;
    nc.setAttribute('role', 'dialog'); nc.setAttribute('aria-modal', 'true'); nc.setAttribute('aria-label', '전국 관제');
    nc.innerHTML = ncHtml();
    document.body.appendChild(nc);

    var mic = document.createElement('button');
    mic.type = 'button'; mic.id = 'rk-all-mic';
    mic.className = 'rk-all-mic';
    mic.setAttribute('aria-label', '레키에게 말하기 — 어느 화면에서든');
    mic.innerHTML = rkMicIcon(false) + '<b>레키</b>';
    document.body.appendChild(mic);
    globalMic();

    duoSwipeBind();
    vsSplit();
    iaStart();
    hooks();
    deepLink();
    try {
      var vs = $('rk-vs');
      if (vs) {
        try { new MutationObserver(function () { if (!vs.hidden) vsSplit(); }).observe(vs, { attributes: true, attributeFilter: ['hidden', 'class'] }); } catch (e) {}
      }
    } catch (e) {}
    setInterval(function () {
      var vs = $('rk-vs');
      var micEl = $('rk-all-mic');
      if (!micEl) return;
      var hide = (vs && !vs.hidden);
      micEl.style.display = hide ? 'none' : '';
      try { document.body.classList.toggle('vs-split-on', !!(vs && !vs.hidden && vs.classList.contains('vs-split'))); } catch (eB2) {}
    }, 1200);
  }

  /* ── v614 — 아무 말 없이 레키만 봐도 심심하지 않게: 4~7초마다 자율 모션 ── */
  var IA_ACTS = ['stretch', 'look', 'wink', 'yawn', 'mouth', 'hook', 'wave', 'blink', 'talk', 'wow', 'handstand', 'giggle', 'wheel', 'fetch', 'rhythm', 'quiz', 'fetch'];
  var IA_TALK = ['오늘도 안전운전 하세요!', '필요하면 언제든 불러 주세요.', '비 오면 앞유리 꼭 닦으세요.', '졸리면 쉬었다 가세요!',
    '긴급출동은 1599-4984.', '저는 여기서 기다리고 있을게요.', '날씨가 자주 바뀌네요.', '궁금한 건 말로 물어보세요!'];
  function iaRun(force) {
    var vs = $('rk-vs');
    var hero = vs && vs.querySelector('#rk-vs .vs-hero, .vs-hero');
    if (!hero || !vs || vs.hidden) return;
    var h = new Date().getHours();
    var pool = IA_ACTS.slice();
    if (h >= 22 || h < 6) pool = pool.concat(['yawn', 'yawn', 'stretch', 'wink']);
    var act = (force && pool.indexOf(force) >= 0) ? force : pool[Math.floor(Math.random() * pool.length)];
    for (var i = 0; i < IA_ACTS.length; i++) hero.classList.remove('ia-' + IA_ACTS[i]);
    void hero.offsetWidth;
    hero.classList.add('ia-' + act);
    try { if (window.rkMoodAct) window.rkMoodAct(act); } catch (e) {}
    setTimeout(function () { try { hero.classList.remove('ia-' + act); } catch (e) {} }, 2200);
    if (act === 'fetch' || act === 'rhythm') {
      if (!hero.querySelector('.vs-ia-star')) {
        var st = document.createElement('span');
        st.className = 'vs-ia-star';
        st.setAttribute('aria-hidden', 'true');
        st.textContent = act === 'fetch' ? '⭐' : '🚨';
        hero.appendChild(st);
      }
    }
    if (act === 'talk' || act === 'quiz') {
      var bub = vs.querySelector('.vs-ia-bub');
      if (!bub) {
        bub = document.createElement('span');
        bub.className = 'vs-ia-bub';
        hero.appendChild(bub);
      }
      bub.textContent = act === 'quiz'
        ? ['퀴즈 — 고속도로 갓길 정차, 몇 분 안에 삼각대?', '퀴즈 — 빙판길 제동거리는 몇 배?', '안전 팁 — 25톤은 후륜 펑크가 더 위험해요',
           '안전 팁 — 견인 전 사이드브레이크 확인!', '퀴즈 — 견인 고리 위치, 앞인가 뒤인가?'][Math.floor(Math.random() * 5)]
        : IA_TALK[Math.floor(Math.random() * IA_TALK.length)];
      bub.classList.add('on');
      setTimeout(function () { try { bub.classList.remove('on'); } catch (e) {} }, 3200);
    }
  }
  /* 레키를 톡 치면 장난 반응 — 경광등·몸통·바퀴 */
  function iaTouchBind() {
    var hero = document.querySelector('#rk-vs .vs-hero');
    if (!hero || hero._iaTouch) return;
    hero._iaTouch = 1;
    hero.addEventListener('pointerup', function (ev) {
      var t = ev.target || {};
      var kind = (t.closest && t.closest('.vs-hero-lamp')) ? 'lamp'
        : (t.closest && t.closest('.vs-hands, .vs-hero-in')) ? 'wheel' : 'body';
      var pick = kind === 'lamp' ? ['blink', 'wow'] : kind === 'wheel' ? ['wheel', 'handstand'] : ['giggle', 'wow', 'wink'];
      var act = pick[Math.floor(Math.random() * pick.length)];
      var vs = $('rk-vs');
      if (!vs) return;
      for (var i = 0; i < IA_ACTS.length; i++) hero.classList.remove('ia-' + IA_ACTS[i]);
      void hero.offsetWidth;
      hero.classList.add('ia-' + act);
      setTimeout(function () { try { hero.classList.remove('ia-' + act); } catch (e) {} }, 2300);
      var bub = vs.querySelector('.vs-ia-bub');
      if (!bub) { bub = document.createElement('span'); bub.className = 'vs-ia-bub'; hero.appendChild(bub); }
      bub.textContent = kind === 'lamp' ? '비상등 켰어요! 🚨' : kind === 'wheel' ? '바퀴 굴러갑니다~' : '간지러워요! ㅎㅎ';
      bub.classList.add('on');
      setTimeout(function () { try { bub.classList.remove('on'); } catch (e) {} }, 2600);
    }, { passive: true });
  }

  function iaStart() {
    setTimeout(iaTouchBind, 1200);
    if (S.iaTimer) return;
    function tick() {
      var vs = $('rk-vs');
      var st = vs ? (vs.getAttribute('data-st') || 'idle') : 'idle';
      if (vs && !vs.hidden && st === 'idle') iaRun();
      S.iaTimer = setTimeout(tick, 4000 + Math.floor(Math.random() * 3000));
    }
    S.iaTimer = setTimeout(tick, 4500);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  try { window.rk614 = { S: S, reload: ncLoad, ia: function (a) { try { iaRun(a); } catch (e) {} } }; } catch (e) {}
})();
