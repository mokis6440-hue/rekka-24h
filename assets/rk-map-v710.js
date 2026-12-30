/* ══════════════════════════════════════════════════════════════════════════
   v710 — 대문 메인 모니터 「내 위치 · 주변·검색 · 날씨」 채널 + 레이저 조준 →
          메인 모니터로 올려 쏘는 전환 + 아래 메뉴 자동 순환/자동 스크롤/확대

   사장님 확정 지시 (#105035·#105040·#105052·#105063·#105076·#105087·#105105)
     · 메인 모니터 채널 줄(• 내 주변 CCTV 옆)에  • 내 위치  • 주변·검색  • 날씨  채널 추가
     · • 내 위치  : 내 GPS + 레키 핀 + 주변 도로·업체 지도 (메인 모니터 창 안, ⛶ 확장 지원)
     · • 주변·검색: 검색어 → 실제 장소 핀 + 리스트(이름·업종·거리·전화) 메인 모니터 지도 위에
     · 말이나 터치로 "유튜브 화면 / 라디오 틀어 / 내 위치 보여줘 / CCTV 켜줘 / 주변 검색 /
       안산 부곡동 맛집 / 근처 공업사 찾아줘 / 시흥 목감동 렉카" → 레이저 사각 포커스가
       채널 버튼·타일을 먼저 조준해 빛나다가 → 위쪽 1번 메인 모니터(#rk-tv611)로 올려 쏘아 연다.
     · 복잡한 서류·상담(표준계산서·세금계산서·구난동의서·AI 카메라 판독·1:1 상담)은
       레이저 조준 뒤 1:1 레키 대화방(#rk-vs)으로 부드럽게 전환해 그 칸을 연다.
     · 아래 멀티 모니터(01~20)·하단 메뉴 칩은 가만히 있지 않고 알아서 다음 차례로
       부드럽게 스크롤(장 넘김·가로 칩 이동)하며 레이저로 조준하고, 쏜 카드/칩은 약간 커진다.
       손으로 누르거나 스와이프하는 동안에는 자동 스크롤이 멈춰 손가락과 싸우지 않는다.
     · 대화방(#rk-vs)에서도 기존 「딴 모니터」 규칙(한 화면만·위치 지시어·치워)을 건드리지 않고
       같은 말이 대화방 칸으로 열리게 이어 준다.
   이모지 금지 — 그림문자 없이 SVG/도형만 쓴다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkMapCh710) return;
  window.__rkMapCh710 = 1;

  var API = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var GEO = 'https://rekka-fleet.mokis6440.workers.dev';

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function nosp(s) { return String(s == null ? '' : s).toLowerCase().replace(/\s+/g, '').replace(/[.,!?~"'“”‘’()\[\]]/g, ''); }
  function trimS(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, ''); }
  function distKm(la1, lo1, la2, lo2) {
    var R = 6371, r = Math.PI / 180;
    var a = Math.sin((la2 - la1) * r / 2) * Math.sin((la2 - la1) * r / 2)
      + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.sin((lo2 - lo1) * r / 2) * Math.sin((lo2 - lo1) * r / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
  }
  function distTxt(km) {
    km = Number(km);
    if (!isFinite(km) || km < 0) return '';
    return km < 1 ? Math.max(10, Math.round(km * 1000 / 10) * 10) + 'm' : km.toFixed(1) + 'km';
  }

  var C = { built: 0, open: 0, ch: '', mode: '', items: [], ix: -1, seq: 0, geo: null, query: '', busy: 0, timer: 0, placesSeq: 0 };
  var M = { map: null, layers: null, marks: [], me: null, meMarker: null, meCircle: null, tileOk: 0, lstate: 0, lcbs: [], fitKey: '' };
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
  }
  var W = { seq: 0, busy: 0, data: null, aq: null };
  var PEND = { q: '' };

  var QUICK = ['맛집', '공업사', '렉카', '주유소', '편의점', '약국', '병원', '카페'];

  /* ══ ① 채널 버튼 (• 내 주변 CCTV 옆) + 판 만들기 ═════════════════════ */
  function tvBox() { return $('rk-tv611'); }

  function ensureChip() {
    var tv = tvBox();
    if (!tv) return false;
    var chs = tv.querySelector('#rkt-chs');
    if (!chs) return false;
    var ref = chs.querySelector('.rkt-ch[data-ch="cctv"]');
    if (!ref) return false;                 /* 내 주변 CCTV 옆에 붙는다 — CCTV 단추가 생긴 뒤에 */
    function put(k, label, aria) {
      var b = chs.querySelector('.rkt-ch[data-ch="' + k + '"]');
      if (!b) {
        b = document.createElement('button');
        b.type = 'button'; b.className = 'rkt-ch'; b.setAttribute('data-ch', k);
        b.setAttribute('aria-label', aria);
        b.innerHTML = '<span class="rkt-ch-dot"></span>' + esc(label);
        if (ref && ref.parentNode === chs) chs.insertBefore(b, ref.nextSibling);
        else chs.appendChild(b);
      }
      ref = b;
      return b;
    }
    put('map', '내 위치', '내 위치 — 지금 위치와 주변 도로·업체 지도');
    put('search', '주변·검색', '주변·검색 — 주변 맛집·공업사·렉카를 지도 핀과 목록으로');
    put('wx', '날씨', '날씨 — 지금 위치의 기온·비·미세먼지');
    ensurePanel(tv);
    return true;
  }

  function ensurePanel(tv) {
    if (C.built && $('rk-mmap')) return true;
    tv = tv || tvBox();
    if (!tv) return false;
    var scr = tv.querySelector('.rkt-screen');
    if (!scr) return false;
    if ($('rk-mmap')) { C.built = 1; return true; }
    var p = document.createElement('div');
    p.id = 'rk-mmap';
    p.className = 'rkt-mmap';
    p.hidden = true;
    p.setAttribute('role', 'region');
    p.setAttribute('aria-label', '메인 모니터 내 위치 · 주변 검색 · 날씨');
    p.innerHTML =
      '<div class="rmm-hd">'
      + '<span class="rmm-badge"><i></i>MAP</span>'
      + '<b id="rmm-ttl">내 위치</b>'
      + '<span class="rmm-where" id="rmm-where" hidden></span>'
      + '<span class="rmm-sp"></span>'
      + '<span class="rmm-tabs" id="rmm-tabs" role="group" aria-label="내 위치 · 주변 검색">'
      + '<button type="button" class="rmm-tb on" data-m="me" id="rmm-tb-me">내 위치</button>'
      + '<button type="button" class="rmm-tb" data-m="sr" id="rmm-tb-sr">주변·검색</button>'
      + '</span>'
      + '<button type="button" class="rmm-btn" id="rmm-rf" aria-label="다시 찾기">새로고침</button>'
      + '</div>'
      + '<div class="rmm-srow" id="rmm-srow" hidden>'
      + '<input id="rmm-q" type="search" enterkeyhint="search" autocomplete="off" placeholder="장소 검색 — 예) 안산 부곡동 맛집" aria-label="장소 검색어">'
      + '<button type="button" class="rmm-go" id="rmm-go">검색</button>'
      + '</div>'
      + '<div class="rmm-chips" id="rmm-chips" hidden role="group" aria-label="빠른 검색"></div>'
      + '<div class="rmm-msg" id="rmm-msg" hidden role="status" aria-live="polite"><b id="rmm-msg-b"></b><span id="rmm-msg-s"></span></div>'
      + '<div class="rmm-stage" id="rmm-stage">'
      + '  <div class="rmm-mappane">'
      + '    <div class="rmm-map" id="rmm-map"></div>'
      + '    <span class="rmm-loc" id="rmm-loc" hidden></span>'
      + '    <span class="rmm-mapmsg" id="rmm-mapmsg"></span>'
      + '    <span class="rmm-mzoom" id="rmm-mzoom" role="group" aria-label="지도 확대·축소">'
      + '      <button type="button" data-mz="in" aria-label="지도 확대">+</button>'
      + '      <button type="button" data-mz="out" aria-label="지도 축소">−</button>'
      + '      <button type="button" data-mz="me" aria-label="내 위치로 이동">내위치</button>'
      + '    </span>'
      + '    <span class="rmm-count" id="rmm-count" hidden></span>'
      + '  </div>'
      + '  <div class="rmm-list" id="rmm-list" hidden></div>'
      + '</div>'
      + '<div class="rmm-wxv" id="rmm-wxv" hidden></div>';
    scr.appendChild(p);
    C.built = 1;
    bindPanel(p);
    try {
      new MutationObserver(function () {
        if (!M.map || !C.open || C.ch === 'wx') return;
        setTimeout(function () {
          if (!M.map) return;
          try { M.map.invalidateSize(); if (C.mode === 'me' && !MU.user) fitMap(); } catch (e0) {}
        }, 140);
      }).observe(tv, { attributes: true, attributeFilter: ['class'] });
    } catch (eObs) {}
    window.addEventListener('resize', function () {
      if (!M.map || !C.open || C.ch === 'wx') return;
      setTimeout(function () { try { M.map.invalidateSize(); } catch (eR) {} }, 180);
    });
    window.addEventListener('orientationchange', function () {
      if (!M.map || !C.open || C.ch === 'wx') return;
      setTimeout(function () { try { M.map.invalidateSize(); } catch (eO) {} }, 320);
    });
    return true;
  }

  function bindPanel(p) {
    var q = $('rmm-q');
    if (q) q.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); doSearch(q.value); }
      ev.stopPropagation();
    });
    if (q) q.addEventListener('input', function () {
      if (String(q.value || '').trim()) return;
      if (!C.open || C.ch !== 'search') return;
      C.seq++; C.items = []; C.ix = -1; C.query = '';
      paintPins(); paintList(); paintCount(); clearMsg(); showSearchIdle();
    });
    var go = $('rmm-go');
    if (go) go.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); doSearch(q ? q.value : ''); });
    var tabs = $('rmm-tabs');
    if (tabs) tabs.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('.rmm-tb') : null;
      if (!b) return;
      ev.preventDefault(); ev.stopPropagation();
      var m = b.getAttribute('data-m');
      if (m === 'me') playCh('map'); else playCh('search');
    });
    var rf = $('rmm-rf');
    if (rf) rf.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      if (C.ch === 'wx') { loadWeather(true); return; }
      if (C.mode === 'sr' && C.query) { doSearch(C.query); return; }
      C.geo = null;
      MU.user = false; MU.said = 0;   /* v788 — 새로고침은 사장님이 직접 누른 것이라 내 위치로 되돌린다 */
      loadMe(true);
    });
    var chips = $('rmm-chips');
    if (chips) {
      chips.innerHTML = QUICK.map(function (t) { return '<button type="button" class="rmm-qc" data-q="' + esc(t) + '">' + esc(t) + '</button>'; }).join('');
      chips.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('.rmm-qc') : null;
        if (!b) return;
        ev.preventDefault(); ev.stopPropagation();
        var word = b.getAttribute('data-q') || '';
        var qq = quickQuery(word);
        if (q) { try { q.value = qq; } catch (e0) {} }
        doSearch(qq);
      });
    }
    var list = $('rmm-list');
    if (list) list.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('.rmm-it') : null;
      if (!b) return;
      ev.preventDefault(); ev.stopPropagation();
      selectItem(parseInt(b.getAttribute('data-ix'), 10) || 0, true);
    });
    var mz = $('rmm-mzoom');
    if (mz) mz.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('button') : null;
      if (!b) return;
      ev.preventDefault(); ev.stopPropagation();
      if (!M.map) return;
      var k = b.getAttribute('data-mz');
      if (k === 'in') { M.map.zoomIn(); }
      else if (k === 'out') { M.map.zoomOut(); }
      else if (k === 'me') {
        /* v788 — [내위치]를 눌렀을 때만 내 위치·기본 배율로 되돌린다 */
        MU.user = false; MU.said = 0;
        if (C.geo) mapProgView([C.geo.lat, C.geo.lng], 16);
        else loadMe(true);
      }
    });
  }

  /* ══ ② 위치 · 행정동 ══════════════════════════════════════════════════ */
  function getPos(cb, force) {
    if (!force && C.geo && Date.now() - C.geo.t < 45000) { cb(C.geo); return; }
    var done = false;
    function fin(p) {
      if (done) return; done = true;
      if (p && p.coords) {
        C.geo = { lat: Number(p.coords.latitude), lng: Number(p.coords.longitude), t: Date.now() };
        try { localStorage.setItem('rk-tv-lastpos-v625', JSON.stringify({ lat: C.geo.lat, lng: C.geo.lng })); } catch (eS) {}
        cb(C.geo); return;
      }
      try {
        var sv = localStorage.getItem('rk-tv-lastpos-v625') || localStorage.getItem('rk-map-lastpos-v710');
        if (sv) { var o = JSON.parse(sv); if (o && isFinite(o.lat) && isFinite(o.lng)) { C.geo = { lat: +o.lat, lng: +o.lng, t: 0 }; cb(C.geo); return; } }
      } catch (e0) {}
      cb(null);
    }
    if (navigator.geolocation) {
      try {
        navigator.geolocation.getCurrentPosition(fin, function () { fin(null); },
          { enableHighAccuracy: false, timeout: 7000, maximumAge: 60000 });
      } catch (e1) { fin(null); }
    } else fin(null);
    setTimeout(function () { fin(null); }, 7500);
  }

  function applyWhere(j) {
    var loc = $('rmm-loc'), wh = $('rmm-where');
    var parts = [];
    [j && j.city, j && j.gu, j && j.name].forEach(function (x) { x = String(x || '').trim(); if (x && parts.indexOf(x) < 0) parts.push(x); });
    if (!parts.length) { if (loc) loc.hidden = true; if (wh) wh.hidden = true; return; }
    C.where = parts.join(' ');
    C.whereFull = parts.join(' ');
    C.whereName = String(j.name || '').trim() || parts[parts.length - 1];
    if (loc) { loc.hidden = false; loc.textContent = C.where; }
    if (wh) { wh.hidden = false; wh.textContent = C.where; }
  }
  function loadWhere(me, cb) {
    if (!me) { if (cb) cb(); return; }
    if (C.where) { if (cb) cb(); return; }
    var key = 'rkgeo:where:' + Number(me.lat).toFixed(3) + ',' + Number(me.lng).toFixed(3);
    try {
      var c = JSON.parse(localStorage.getItem(key) || 'null');
      if (c && c.ok && (Date.now() - c.ms) < 86400000) { applyWhere(c); if (cb) cb(); return; }
    } catch (e0) {}
    var done = false;
    function fin(j) { if (done) return; done = true; if (j && j.ok) { j.ms = Date.now(); try { localStorage.setItem(key, JSON.stringify(j)); } catch (e2) {} applyWhere(j); } if (cb) cb(); }
    try {
      fetch(GEO + '/api/geo/where?lat=' + Number(me.lat).toFixed(5) + '&lng=' + Number(me.lng).toFixed(5), { cache: 'no-store' })
        .then(function (r) { return r.json(); }).then(fin).catch(function () { fin(null); });
    } catch (e1) { fin(null); }
    setTimeout(function () { fin(null); }, 5000);
  }

  /* ══ ③ 지도(Leaflet + OSM) ═══════════════════════════════════════════ */
  function leaf(cb) {
    if (window.L && window.L.map) { cb(true); return; }
    if (M.lstate === 2) { cb(false); return; }
    if (M.lstate === 1) { M.lcbs.push(cb); return; }
    M.lstate = 1; M.lcbs = [cb];
    var done = 0;
    function fin(ok) {
      if (done) return; done = 1;
      M.lstate = ok ? 3 : 2;
      var arr = M.lcbs || []; M.lcbs = [];
      for (var i = 0; i < arr.length; i++) { try { arr[i](ok); } catch (e0) {} }
    }
    try {
      if (!document.getElementById('rk-leaflet-css')) {
        var css = document.createElement('link'); css.id = 'rk-leaflet-css'; css.rel = 'stylesheet';
        css.href = 'assets/vendor/leaflet/leaflet.css?v=820';
        document.head.appendChild(css);
      }
    } catch (eC) {}
    var js = document.createElement('script');
    js.src = 'assets/vendor/leaflet/leaflet.js?v=820';
    js.onload = function () { fin(!!(window.L && window.L.map)); };
    js.onerror = function () { fin(false); };
    document.head.appendChild(js);
    setTimeout(function () { if (!done) fin(!!(window.L && window.L.map)); }, 8000);
  }

  function buildMap(cb) {
    var host = $('rmm-map');
    if (!host) { if (cb) cb(false); return; }
    var msg = $('rmm-mapmsg');
    if (msg && !M.map) msg.textContent = '지도를 불러오는 중…';
    leaf(function (ok) {
      if (!ok) { if (msg) msg.textContent = '지도를 불러오지 못했습니다 — 잠시 뒤 다시 열어 주세요'; if (cb) cb(false); return; }
      if (msg) msg.textContent = '';
      if (!M.map) {
        try {
          M.map = L.map(host, {
            zoomControl: false, attributionControl: false, minZoom: 6, maxZoom: 19,
            zoomSnap: 0.5, zoomDelta: 1, dragging: true, touchZoom: true, scrollWheelZoom: true,
            doubleClickZoom: false, boxZoom: false, keyboard: false, tap: false, inertia: true
          }).setView([C.geo ? C.geo.lat : 36.4, C.geo ? C.geo.lng : 127.8], C.geo ? 15 : 7);
          mapBindUser();
          var tl = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 });
          tl.on('load', function () { M.tileOk = 1; });
          tl.addTo(M.map);
          M.layers = {
            me: L.layerGroup().addTo(M.map),
            pins: L.layerGroup().addTo(M.map),
            shops: L.layerGroup().addTo(M.map)
          };
        } catch (e0) { if (msg) msg.textContent = '지도를 열지 못했습니다'; if (cb) cb(false); return; }
      }
      setTimeout(function () { try { M.map.invalidateSize(); } catch (e1) {} if (cb) cb(true); }, 60);
    });
  }

  /* ══ v901 — 지도 «내 위치» 레키 핀: 공식 마스코트 행동 모션 ══════════════════
     · 56px 투명 VP9 alpha <video> 순환: 01_wave_greet · 02_run_dispatch · 03_peek_a_boo ·
       04_cheer_beacon · 05_typing_laptop · 10_wink (assets/rekki-mascot/)
     · 비/눈 날씨(html[data-rk846-wx])면 v2 장면 06_rain / 07_snow_cold(애니메이션 WebP)를
       원형 핀으로 먼저 보여 준다 · 탭 = 다음 모션 + 짧은 진동 · 폴백 = 01_wave_greet.webp */
  var MP = {
    BASE: 'assets/rekki-mascot/',
    POOL: [
      '01_wave_greet.webm', '02_run_dispatch.webm', '03_peek_a_boo.webm',
      '04_cheer_beacon.webm', '05_typing_laptop.webm', '10_wink.webm'
    ],
    WX: { rain: '06_rain.webp', snow: '07_snow_cold.webp' },
    host: null, v: null, ix: -1, cur: '', ok: false, timer: 0, vib: 0, changes: 0, taps: 0,
    started: 0, log: [], lastAt: 0, errs: 0, dead: false
  };
  function mpWx() {
    try {
      var fx = (document.documentElement.getAttribute('data-rk846-wx') || '').trim();
      if (!fx) { var w = document.getElementById('talkWx'); if (w) fx = (w.getAttribute('data-fx') || '').trim(); }
      if (!fx) { var st = window.__rk846 && window.__rk846.state ? window.__rk846.state() : null; fx = (st && st.say && st.say.fx) || ''; }
      if (!fx) fx = (window.__talkBgFx && window.__talkBgFx.fx) || '';
      return (fx === 'rain' || fx === 'snow') ? fx : '';
    } catch (e0) { return ''; }
  }
  function mpPool() {
    var wx = mpWx();
    var p = MP.dead ? [] : MP.POOL.slice();
    if (wx && MP.WX[wx]) p.unshift('wx:' + MP.WX[wx]);
    return p;
  }
  function mpState() {
    var v = MP.v, host = MP.host;
    var R = function (el) { if (!el) return null; var r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), l: Math.round(r.left), t: Math.round(r.top) }; };
    return {
      on: !!host, ok: MP.ok, cur: MP.cur, ix: MP.ix, changes: MP.changes, taps: MP.taps, vib: MP.vib,
      running: !!MP.timer, pool: mpPool(), wx: mpWx(), dead: MP.dead, errs: MP.errs,
      log: MP.log.slice(-14), started: MP.started, lastAt: MP.lastAt,
      video: v ? { w: v.videoWidth, h: v.videoHeight, ready: v.readyState, paused: v.paused, t: Math.round((v.currentTime || 0) * 100) / 100, rect: R(v), src: String(v.getAttribute('data-src') || '') } : null,
      box: R(host)
    };
  }
  function mpAlphaOk(v) {
    try {
      if (!v || v.readyState < 2 || !v.videoWidth) return false;
      var c = document.createElement('canvas'); c.width = 24; c.height = 24;
      var x = c.getContext('2d', { willReadFrequently: true }); if (!x) return false;
      x.clearRect(0, 0, 24, 24); x.drawImage(v, 0, 0, 24, 24);
      var p = x.getImageData(0, 0, 1, 1).data, q = x.getImageData(23, 23, 1, 1).data, r = x.getImageData(23, 0, 1, 1).data, s = x.getImageData(0, 23, 1, 1).data;
      var z = 0, a = [p[3], q[3], r[3], s[3]]; for (var i = 0; i < 4; i++) if (a[i] <= 16) z++;
      return z >= 2;
    } catch (e) { return false; }
  }
  function mpVibrate() {
    try { if (navigator && typeof navigator.vibrate === 'function') { navigator.vibrate(12); MP.vib++; } } catch (e) {}
  }
  function mpWxShow(host, file, on) {
    if (!host) return;
    try { host.classList.toggle('rk901-pin-wx', !!on); } catch (eH) {}
    var img = host.querySelector('.rk901-pinwx');
    if (!img) return;
    if (on) {
      var src = MP.BASE + file.slice(3);
      if (img.getAttribute('data-src') !== src) { img.setAttribute('data-src', src); img.src = src; }
      img.hidden = false;
    } else { img.hidden = true; }
  }
  function mpTimerWx(file) {
    if (MP.timer) clearTimeout(MP.timer);
    MP.timer = setTimeout(function () { if (MP.cur === file) mpNext(false); }, 4200);
  }
  function mpPlay(file, byTap) {
    var v = MP.v; if (!v || !file) return;
    MP.cur = file;
    if (MP.timer) { clearTimeout(MP.timer); MP.timer = 0; }
    var host = MP.host;
    var isWx = String(file).indexOf('wx:') === 0;
    mpWxShow(host, file, isWx);
    if (isWx) {
      try { v.pause(); } catch (eP) {}
      mpTimerWx(file);
    } else {
      try { v.setAttribute('data-src', file); v.src = MP.BASE + file; v.load(); } catch (e) {}
      var p = null; try { p = v.play(); } catch (e2) {}
      if (p && p.catch) p.catch(function () {});   /* 자동재생 차단 → 폴백 유지 · 탭 때 다시 시도 */
    }
    MP.log.push({ f: file, at: Date.now(), tap: byTap ? 1 : 0 });
    if (MP.log.length > 30) MP.log.shift();
    MP.changes++; MP.lastAt = Date.now();
  }
  function mpNext(byTap) {
    if (!MP.host || !MP.v) return '';
    var pool = mpPool();
    if (!pool.length) return '';
    MP.ix = (MP.ix + 1) % pool.length;
    mpPlay(pool[MP.ix], byTap);
    return MP.cur;
  }
  function mpArmTimer(v) {
    if (MP.timer) { clearTimeout(MP.timer); MP.timer = 0; }
    if (String(MP.cur || '').indexOf('wx:') === 0) return;   /* 날씨 장면은 자체 4.2초 타이머 사용 */
    var dur = 5;
    try { if (isFinite(v.duration) && v.duration > 0) dur = v.duration; } catch (e0) {}
    var ms = Math.min(Math.max(dur * 1000 + 700, 3000), 12000);
    MP.timer = setTimeout(function () {
      if (MP.v !== v) return;
      if (document.hidden) { MP.timer = setTimeout(mpNext, 1500); return; }
      mpNext(false);
    }, ms);
  }
  function mpStop() {
    if (MP.timer) { clearTimeout(MP.timer); MP.timer = 0; }
    try { if (MP.v) MP.v.pause(); } catch (e) {}
  }
  function mpPlayKeep(file) {
    var v = MP.v; if (!v || !file) return;
    MP.cur = file;
    if (MP.timer) { clearTimeout(MP.timer); MP.timer = 0; }
    var host = MP.host;
    var isWx = String(file).indexOf('wx:') === 0;
    mpWxShow(host, file, isWx);
    if (isWx) {
      try { v.pause(); } catch (eP) {}
      mpTimerWx(file);
      return;
    }
    try { v.setAttribute('data-src', file); v.src = MP.BASE + file; v.load(); } catch (e) {}
    var p = null; try { p = v.play(); } catch (e2) {}
    if (p && p.catch) p.catch(function () {});
  }
  function mpMount() {
    var host = document.querySelector('#rk-mmap .rmm-mepin');
    if (!host) return;
    var v = host.querySelector('.rmm-mepin-v');
    if (!v) return;
    if (MP.host === host && MP.v === v) { if (!MP.timer && !MP.dead) mpArmTimer(v); return; }
    mpStop();
    var first = MP.ix < 0;
    MP.host = host; MP.v = v; MP.ok = false; MP.started = MP.started || Date.now(); MP.errs = 0;
    host.classList.remove('rk-pin-vok');
    v.addEventListener('loadeddata', function () {
      if (MP.v !== v) return;
      if (mpAlphaOk(v)) { MP.ok = true; MP.errs = 0; host.classList.add('rk-pin-vok'); }
      else { MP.ok = false; host.classList.remove('rk-pin-vok'); }
    });
    v.addEventListener('error', function () {
      if (MP.v !== v) return;
      if (String(MP.cur || '').indexOf('wx:') === 0) return;
      MP.ok = false; try { host.classList.remove('rk-pin-vok'); } catch (e) {}
      MP.errs++;
      if (MP.errs >= 2) { MP.dead = true; mpStop(); return; }   /* VP9 alpha 미지원/실패 → 폴백 webp 유지(반복 다운로드 0) */
      if (MP.timer) clearTimeout(MP.timer);
      MP.timer = setTimeout(function () { if (MP.v === v) mpNext(false); }, 1200);
    });
    v.addEventListener('loadedmetadata', function () { if (MP.v === v) mpArmTimer(v); });
    if (first) { MP.ix = -1; mpNext(false); }        /* 첫 모션 = 01_wave_greet(인사) → 다음 02_run_dispatch … */
    else { var pl = mpPool(); mpPlayKeep(pl.length ? pl[MP.ix % pl.length] : ''); }
  }
  try {
    document.addEventListener('pointerdown', function (ev) {
      var t = ev.target && ev.target.closest ? ev.target.closest('.rmm-mepin') : null;
      if (t) { try { ev.stopPropagation(); } catch (e0) {} }
    }, true);
    document.addEventListener('click', function (ev) {
      var t = ev.target && ev.target.closest ? ev.target.closest('.rmm-mepin') : null;
      if (!t) return;
      ev.preventDefault(); ev.stopPropagation();
      MP.taps++; mpVibrate(); mpNext(true);
    }, true);
  } catch (eTX) {}

  function meIcon() {
    return L.divIcon({
      className: 'rmm-me-wrap',
      html: '<span class="rmm-mepin" role="button" aria-label="내 위치 레키 — 탭하면 다음 모션"><video class="rmm-mepin-v" muted loop playsinline autoplay preload="metadata" disablepictureinpicture tabindex="-1" aria-hidden="true"></video><img class="rmm-mepin-fb" src="assets/rekki-mascot/01_wave_greet.webp?v=901" alt=""><img class="rk901-pinwx" alt="" draggable="false" hidden><i></i></span>',
      iconSize: [56, 56], iconAnchor: [28, 49]
    });
  }

  function paintMe() {
    if (!M.map || !window.L) return;
    try { M.layers.me.clearLayers(); } catch (e0) {}
    if (!C.geo) return;
    try {
      M.meMarker = L.marker([C.geo.lat, C.geo.lng], { icon: meIcon(), keyboard: false, interactive: true, zIndexOffset: 800 }).addTo(M.layers.me);
      M.meCircle = L.circle([C.geo.lat, C.geo.lng], { radius: 90, color: '#0ea5e9', weight: 1, opacity: .5, fillColor: '#38bdf8', fillOpacity: .14, interactive: false }).addTo(M.layers.me);
    } catch (e1) {}
    try { mpMount(); } catch (eM) {}
    setTimeout(function () { try { mpMount(); } catch (eM2) {} }, 160);
  }

  /* 결과 핀 (번호) + 주변 업체 점 */
  function pinIcon(ix, on) {
    return L.divIcon({
      className: 'rmm-pin-wrap',
      html: '<span class="rmm-pin' + (on ? ' on' : '') + '">' + (ix + 1) + '</span>',
      iconSize: [26, 26], iconAnchor: [13, 13]
    });
  }
  function paintPins() {
    if (!M.map || !window.L) return;
    try { M.layers.pins.clearLayers(); } catch (e0) {}
    M.marks = [];
    for (var i = 0; i < C.items.length && i < 12; i++) {
      (function (ix, it) {
        if (!it || !isFinite(it.lat) || !isFinite(it.lng) || it.lat == null || it.lng == null) { M.marks.push(null); return; }
        var mk = L.marker([+it.lat, +it.lng], { icon: pinIcon(ix, ix === C.ix), keyboard: false, zIndexOffset: 400 }).addTo(M.layers.pins);
        try { mk.bindTooltip(esc(it.name + (it.km != null ? ' · ' + distTxt(it.km) : '')), { direction: 'top', offset: [0, -12] }); } catch (e1) {}
        mk.on('click', function (ev) {
          try { if (ev && ev.originalEvent) L.DomEvent.stopPropagation(ev.originalEvent); } catch (e2) {}
          selectItem(ix, false);
        });
        M.marks[ix] = mk;
      })(i, C.items[i]);
    }
  }
  function paintPinSel() {
    if (!M.map || !window.L) return;
    for (var i = 0; i < M.marks.length; i++) {
      var mk = M.marks[i]; if (!mk) continue;
      try { mk.setIcon(pinIcon(i, i === C.ix)); } catch (e0) {}
    }
    var l = $('rmm-list');
    if (l) [].slice.call(l.querySelectorAll('.rmm-it')).forEach(function (b) {
      b.classList.toggle('on', parseInt(b.getAttribute('data-ix'), 10) === C.ix);
    });
  }
  function paintShops() {
    if (!M.map || !window.L) return;
    try { M.layers.shops.clearLayers(); } catch (e0) {}
    var list = C.shops || [];
    for (var i = 0; i < list.length && i < 16; i++) {
      (function (it) {
        if (!it || it.lat == null || it.lng == null) return;
        var ic = L.divIcon({ className: 'rmm-shop-wrap', html: '<span class="rmm-shop-pin"></span>', iconSize: [14, 14], iconAnchor: [7, 7] });
        var mk = L.marker([+it.lat, +it.lng], { icon: ic, keyboard: false }).addTo(M.layers.shops);
        try { mk.bindTooltip(esc(it.name || '업체'), { direction: 'top', offset: [0, -8] }); } catch (e1) {}
      })(list[i]);
    }
  }
  function fitMap() {
    if (!M.map || !window.L) return;
    if (MU.user) return;   /* v788 — 사장님이 직접 옮긴 화면은 지킨다([내위치]로만 복귀) */
    var pts = [], i;
    if (C.geo && isFinite(C.geo.lat)) pts.push([C.geo.lat, C.geo.lng]);
    for (i = 0; i < C.items.length && i < 12; i++) {
      var it = C.items[i];
      if (it && it.lat != null && it.lng != null && isFinite(it.lat) && isFinite(it.lng)) pts.push([+it.lat, +it.lng]);
    }
    if (!pts.length) return;
    try {
      if (pts.length === 1) { mapProgView(pts[0], 16); return; }
      mapProgFit(L.latLngBounds(pts));
    } catch (e0) {}
  }

  /* ══ ④ 내 위치 모드 ══════════════════════════════════════════════════ */
  function loadMe(force) {
    setMsg('내 위치를 확인하는 중…', '지금 계신 곳과 주변 도로·업체를 지도에 표시합니다.', false);
    getPos(function (pos) {
      if (!C.open || C.ch !== 'map') return;
      if (!pos) {
        setMsg('위치를 확인하지 못했습니다', '위치 권한을 허용하면 지금 계신 곳과 주변 지도를 바로 보여 드립니다.', true);
        return;
      }
      clearMsg();
      buildMap(function (ok) {
        if (!ok) return;
        paintMe();
        /* v788 — 사장님이 이미 지도를 옮겼으면 배율·중심을 되돌리지 않는다(핀만 갱신) */
        if (!MU.user) mapProgView([C.geo.lat, C.geo.lng], 15);
        loadWhere(C.geo, function () { if (C.open && C.ch === 'map') { loadShops(); } });
        setTimeout(function () {
          try { if (!M.map) return; M.map.invalidateSize(); } catch (e0) {}
          if (!MU.user) mapProgView([C.geo.lat, C.geo.lng], (M.map && M.map.getZoom() > 17) ? 17 : 15);
        }, 260);
      });
    }, !!force);
  }

  /* 주변 업체(정비·공업사·주유소) — OSM Overpass(짧게, 실패하면 조용히 넘어감) */
  function loadShops() {
    if (!C.geo || (C.shops && C.shops.length)) return;
    var la = C.geo.lat, ln = C.geo.lng;
    var q = '[out:json][timeout:8];nwr["shop"~"car_repair|car_parts|tyres"](around:3500,' + la.toFixed(5) + ',' + ln.toFixed(5) + ');'
      + 'nwr["amenity"="fuel"](around:3500,' + la.toFixed(5) + ',' + ln.toFixed(5) + ');out center 16;';
    var eps = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
    var done = 0, ok = 0;
    function fin(j) {
      if (ok || done >= eps.length) return;
      if (!j || !j.elements || !j.elements.length) { done++; return; }
      ok = 1;
      var out = [], seen = {};
      for (var i = 0; i < j.elements.length && out.length < 16; i++) {
        var e = j.elements[i] || {}, tg = e.tags || {};
        var nm = String(tg['name:ko'] || tg.name || '').replace(/\s+/g, ' ').trim();
        if (!nm || seen[nm]) continue;
        var lat = typeof e.lat === 'number' ? e.lat : (e.center && e.center.lat);
        var lng = typeof e.lon === 'number' ? e.lon : (e.center && e.center.lon);
        if (typeof lat !== 'number' || typeof lng !== 'number') continue;
        seen[nm] = 1;
        var km = distKm(la, ln, lat, lng);
        var kind = /fuel/.test(String(tg.amenity || '')) ? '주유소' : (/car_repair/.test(String(tg.shop || '')) ? '정비·공업사' : '자동차 부품');
        out.push({ name: nm, kind: kind, lat: lat, lng: lng, km: km, tel: String(tg.phone || tg['contact:phone'] || '').trim() });
      }
      out.sort(function (a, b) { return a.km - b.km; });
      if (!out.length) return;
      C.shops = out;
      if (C.ch === 'map' && C.open) {
        /* 내 위치 모드에서는 주변 업체를 목록·핀으로 함께 (결과 목록과 같은 자리) */
        if (!C.items.length) { C.items = out.slice(); C.ix = -1; }
        paintShops();
        paintPins();
        paintList();
        paintCount();
        fitMap();
      }
    }
    for (var i = 0; i < eps.length; i++) {
      (function (base) {
        try {
          var ctl = (typeof AbortController === 'function') ? new AbortController() : null;
          var opt = { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q) };
          if (ctl) { opt.signal = ctl.signal; setTimeout(function () { try { ctl.abort(); } catch (e) {} }, 7000); }
          fetch(base, opt).then(function (r) { return r.ok ? r.json() : null; }).then(fin).catch(function () { done++; });
        } catch (e0) { done++; }
      })(eps[i]);
    }
    setTimeout(function () { done = 99; }, 8000);
  }

  /* ══ ⑤ 주변·검색 모드 ═════════════════════════════════════════════════ */
  var REGION_RE = /(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주|수원|성남|용인|화성|평택|안산|시흥|고양|부천|김포|이천|안성|파주|남양주|광명|군포|오산|의왕|과천|하남|양평|동두천|포천|연천|가평|목감|부곡|초지|원곡|선부|월피|본오|사리|해양|대부)/;

  function quickQuery(word) {
    word = String(word || '').trim();
    if (!word) return '';
    if (REGION_RE.test(word)) return word;
    if (C.where) return C.where + ' ' + word;
    return word;
  }

  function areaFor(q) {
    if (REGION_RE.test(q)) return '';
    return C.where || C.whereName || '';
  }

  function doSearch(raw) {
    var q = trimS(raw);
    if (!q) { setMsg('검색어를 말해 주세요', '예) 안산 부곡동 맛집 · 근처 공업사 · 시흥 목감동 렉카', false); return; }
    C.query = q;
    var seq = ++C.seq;
    C.items = []; C.ix = -1; C.shops = null;
    paintList(); paintCount();
    setMsg('“' + q + '” 찾는 중…', '지금 위치 주변에서 실제 장소를 찾아 지도에 핀으로 표시합니다.', false);
    var inp = $('rmm-q'); if (inp && inp.value !== q) { try { inp.value = q; } catch (e0) {} }
    var go = function (pos) {
      if (seq !== C.seq || !C.open || C.ch !== 'search') return;
      var body = { query: q, want: 'shop' };
      var ar = areaFor(q);
      if (ar) body.area = ar;
      if (pos) { body.lat = +Number(pos.lat).toFixed(5); body.lng = +Number(pos.lng).toFixed(5); body.near = body.lat + ',' + body.lng; }
      var done = false;
      var to = setTimeout(function () { if (!done) { done = true; if (seq === C.seq) setMsg('검색이 늦어지고 있습니다', '잠시 뒤 [새로고침]을 눌러 다시 찾아 주세요.', true); } }, 40000);
      try {
        fetch(API + '/api/place-search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
          .then(function (r) { return r.json(); })
          .then(function (j) {
            if (done) return; done = true; clearTimeout(to);
            if (seq !== C.seq) return;
            if (!j || !j.ok) { setMsg('검색 결과를 받지 못했습니다', '잠시 뒤 [새로고침]을 눌러 다시 찾아 주세요.', true); return; }
            var items = (j.items || []).filter(function (it) { return it && it.name; }).slice(0, 8);
            if (pos) items.forEach(function (it) { if (it.lat != null && it.lng != null) { it.km = distKm(pos.lat, pos.lng, +it.lat, +it.lng); } });
            /* 좌표 있는 핀을 앞쪽으로 살짝(같은 내용 유지) */
            C.items = items; C.ix = items.length ? 0 : -1;
            window._lastNearby = items.map(function (it, i) { return { no: i + 1, name: it.name, km: it.km, tel: it.phone || '', lat: it.lat, lng: it.lng, label: q, area: ar || '' }; });
            try { window._lastSearchKw = q; window._lastSearchAt = Date.now(); } catch (eL) {}
            paintPins(); paintList(); paintCount(); fitMap();
            if (!items.length) {
              setMsg(j.comment || ('“' + q + '” 검색 결과가 없습니다'), j.text || '다른 말로 찾아보시거나 주변을 넓혀 보세요.', true);
            } else {
              if (j.comment) setMsg(j.comment, '', false); else clearMsg();
              setTimeout(function () { if (seq === C.seq) clearMsg(); }, 2600);
              var pinN = 0; items.forEach(function (it) { if (it.lat != null && it.lng != null) pinN++; });
              var cnt = $('rmm-count');
              if (cnt) { cnt.hidden = false; cnt.textContent = '결과 ' + items.length + '곳 · 핀 ' + pinN + '개'; }
            }
          })['catch'](function () {
            if (done) return; done = true; clearTimeout(to);
            if (seq === C.seq) setMsg('검색 결과를 받지 못했습니다', '인터넷 연결을 확인하고 잠시 뒤 [새로고침]을 눌러 주세요.', true);
          });
      } catch (e) { if (seq === C.seq) setMsg('검색 결과를 받지 못했습니다', '', true); }
    };
    getPos(function (pos) {
      if (seq !== C.seq) return;
      buildMap(function (ok) {
        if (seq !== C.seq) return;
        if (ok && pos) { C.geo = C.geo || pos; paintMe(); if (M.map) mapProgView([pos.lat, pos.lng], 14); }
        loadWhere(pos || C.geo, function () { if (seq === C.seq) go(pos || C.geo); });
      });
    });
  }

  /* ══ ⑥ 목록 · 상태 ═══════════════════════════════════════════════════ */
  function paintList() {
    var l = $('rmm-list'); if (!l) return;
    var p = $('rk-mmap'); if (p) p.classList.toggle('rmm-hasres', !!(C.items && C.items.length));
    if (!C.items || !C.items.length) { l.hidden = true; l.innerHTML = ''; return; }
    l.hidden = false;
    l.innerHTML = C.items.slice(0, 8).map(function (it, i) {
      var d = it.km != null ? distTxt(it.km) : '';
      var sub = [it.kind || '', d].filter(Boolean).join(' · ');
      return '<button type="button" class="rmm-it' + (i === C.ix ? ' on' : '') + '" data-ix="' + i + '" aria-label="' + esc(it.name + (sub ? ' — ' + sub : '')) + '">'
        + '<b class="rmm-no">' + (i + 1) + '</b><span class="rmm-nm">' + esc(it.name) + '</span>' + (sub ? '<em>' + esc(sub) + '</em>' : '') + '</button>';
    }).join('');
  }
  function paintCount() {
    var c = $('rmm-count'); if (!c) return;
    if (C.ch === 'map' && C.items && C.items.length) { c.hidden = false; c.textContent = '주변 업체 ' + C.items.length + '곳'; return; }
    if (C.ch === 'search' && C.items && C.items.length) return;
    c.hidden = true;
  }
  function setMsg(b, s, showRetry) {
    var m = $('rmm-msg'), bb = $('rmm-msg-b'), ss = $('rmm-msg-s');
    if (!m) return;
    if (bb) bb.textContent = b || '';
    if (ss) ss.textContent = s || '';
    m.hidden = false;
  }
  function clearMsg() { var m = $('rmm-msg'); if (m) m.hidden = true; }

  function selectItem(ix, pan) {
    if (!C.items || !C.items[ix]) return;
    C.ix = ix;
    paintPinSel();
    var l = $('rmm-list');
    if (l) {
      var b = l.querySelector('.rmm-it[data-ix="' + ix + '"]');
      if (b) { try { b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); } catch (e0) {} }
    }
    var it = C.items[ix];
    if (pan && M.map && it && it.lat != null && it.lng != null) {
      try { MU.prog++; M.map.setView([+it.lat, +it.lng], Math.max(16, M.map.getZoom()), { animate: false }); } catch (e1) {} finally { MU.prog = 0; }
    }
  }

  /* ══ ⑦ 날씨 모드 ═════════════════════════════════════════════════════ */
  var WMO = { 0: '맑음', 1: '대체로 맑음', 2: '구름 조금', 3: '흐림', 45: '안개', 48: '서리 안개', 51: '약한 이슬비', 53: '이슬비', 55: '짙은 이슬비', 56: '어는 이슬비', 57: '어는 이슬비', 61: '약한 비', 63: '비', 65: '강한 비', 66: '어는 비', 67: '어는 비', 71: '약한 눈', 73: '눈', 75: '많은 눈', 77: '눈 알갱이', 80: '소나기', 81: '소나기', 82: '강한 소나기', 85: '소낙눈', 86: '많은 소낙눈', 95: '뇌우', 96: '뇌우·우박', 99: '뇌우·우박' };
  var WX_SVG = {
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.6M12 18.8v2.6M2.6 12h2.6M18.8 12h2.6M5.4 5.4l1.8 1.8M16.8 16.8l1.8 1.8M18.6 5.4l-1.8 1.8M7.2 16.8l-1.8 1.8"/></svg>',
    cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7.4 18.4h9.8a3.8 3.8 0 0 0 .5-7.6 5.6 5.6 0 0 0-10.8-1.5 4.6 4.6 0 0 0 .5 9.1Z"/></svg>',
    rain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7.4 14.6h9.8a3.8 3.8 0 0 0 .5-7.6 5.6 5.6 0 0 0-10.8-1.5 4.6 4.6 0 0 0 .5 9.1Z"/><path d="M8.6 18.2l-.9 2.4M12.4 18.2l-.9 2.4M16.2 18.2l-.9 2.4"/></svg>',
    snow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7.4 14.6h9.8a3.8 3.8 0 0 0 .5-7.6 5.6 5.6 0 0 0-10.8-1.5 4.6 4.6 0 0 0 .5 9.1Z"/><path d="M8.6 18.4v2.4M12.4 18.4v2.4M16.2 18.4v2.4M7.6 19.6h2M11.4 19.6h2M15.2 19.6h2"/></svg>',
    fog: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M4 10h16M5.6 13.4h12.8M4.8 16.8h14.4"/></svg>'
  };
  function wxIcon(code) {
    code = Number(code);
    if (code === 0 || code === 1) return WX_SVG.sun;
    if (code >= 71 && code <= 77 || code === 85 || code === 86) return WX_SVG.snow;
    if (code >= 51 && code <= 67 || code >= 80 && code <= 82 || code >= 95) return WX_SVG.rain;
    if (code === 45 || code === 48) return WX_SVG.fog;
    return WX_SVG.cloud;
  }
  function pm10Txt(v) { v = Number(v); if (!isFinite(v)) return ''; return (v <= 30 ? '좋음' : v <= 80 ? '보통' : v <= 150 ? '나쁨' : '매우나쁨'); }
  function pm25Txt(v) { v = Number(v); if (!isFinite(v)) return ''; return (v <= 15 ? '좋음' : v <= 35 ? '보통' : v <= 75 ? '나쁨' : '매우나쁨'); }

  function paintWeather() {
    var box = $('rmm-wxv'); if (!box) return;
    if (W.busy || !W.data) { box.innerHTML = '<div class="rmm-wx-note">지금 위치의 날씨를 불러오는 중…</div>'; return; }
    var cur = W.data.current || {}, day = (W.data.daily || {});
    var tmax = day.temperature_2m_max && day.temperature_2m_max[0];
    var tmin = day.temperature_2m_min && day.temperature_2m_min[0];
    var rain = day.precipitation_probability_max && day.precipitation_probability_max[0];
    var aq = W.aq && W.aq.current ? W.aq.current : null;
    var wcode = cur.weather_code;
    var temp = cur.temperature_2m != null ? Math.round(Number(cur.temperature_2m)) + '℃' : '—';
    var label = WMO[wcode] || '날씨';
    var area = C.whereName || C.where || '내 위치';
    box.innerHTML =
      '<div class="rmm-wx-top">'
      + '<span class="rmm-wx-ico">' + wxIcon(wcode) + '</span>'
      + '<span class="rmm-wx-t">' + esc(temp) + '</span>'
      + '<span class="rmm-wx-lb">' + esc(label) + ' · ' + esc(area) + '<em>체감 ' + (cur.apparent_temperature != null ? Math.round(Number(cur.apparent_temperature)) + '℃' : '—') + (rain != null ? ' · 강수확률 ' + Math.round(Number(rain)) + '%' : '') + '</em></span>'
      + '</div>'
      + '<div class="rmm-wx-grid">'
      + cell('최고', tmax != null ? Math.round(Number(tmax)) + '℃' : '—')
      + cell('최저', tmin != null ? Math.round(Number(tmin)) + '℃' : '—')
      + cell('바람', cur.wind_speed_10m != null ? Math.round(Number(cur.wind_speed_10m)) + ' km/h' : '—')
      + cell('습도', cur.relative_humidity_2m != null ? Math.round(Number(cur.relative_humidity_2m)) + '%' : '—')
      + cell('미세먼지', aq && aq.pm10 != null ? Math.round(Number(aq.pm10)) + ' ' + pm10Txt(aq.pm10) : '—')
      + cell('초미세', aq && aq.pm2_5 != null ? Math.round(Number(aq.pm2_5)) + ' ' + pm25Txt(aq.pm2_5) : '—')
      + cell('강수확률', rain != null ? Math.round(Number(rain)) + '%' : '—')
      + cell('날씨', label)
      + '</div>'
      + '<div class="rmm-wx-note">기상청·Open-Meteo 지금 위치 기준 · ' + new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) + ' 갱신</div>';
    function cell(k, v) { return '<div class="rmm-wx-cell"><em>' + esc(k) + '</em><b>' + esc(v) + '</b></div>'; }
  }
  function loadWeather(force) {
    var box = $('rmm-wxv'); if (box) box.innerHTML = '<div class="rmm-wx-note">지금 위치의 날씨를 불러오는 중…</div>';
    var key = 'rk-map-wx-v710';
    if (!force) {
      try {
        var c = JSON.parse(localStorage.getItem(key) || 'null');
        if (c && c.data && (Date.now() - c.ms) < 600000) { W.data = c.data; W.aq = c.aq; W.busy = 0; paintWeather(); return; }
      } catch (e0) {}
    }
    var seq = ++W.seq;
    getPos(function (pos) {
      if (seq !== W.seq || C.ch !== 'wx' || !C.open) return;
      if (!pos) { if (box) box.innerHTML = '<div class="rmm-wx-note">위치를 확인하지 못했습니다 — 위치 권한을 허용해 주세요.</div>'; return; }
      W.busy = 1;
      loadWhere(pos);
      var fu = 'https://api.open-meteo.com/v1/forecast?latitude=' + pos.lat.toFixed(4) + '&longitude=' + pos.lng.toFixed(4)
        + '&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m'
        + '&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=1';
      var au = 'https://air-quality-api.open-meteo.com/v1/air-quality?latitude=' + pos.lat.toFixed(4) + '&longitude=' + pos.lng.toFixed(4) + '&current=pm10,pm2_5&timezone=auto';
      var got = { d: 0, a: 0 }, failed = 0;
      function one() { if (got.d && got.a && seq === W.seq) { W.busy = 0; paintWeather(); try { localStorage.setItem(key, JSON.stringify({ data: W.data, aq: W.aq, ms: Date.now() })); } catch (e1) {} } }
      try {
        fetch(fu).then(function (r) { return r.json(); }).then(function (j) { got.d = 1; if (j && j.current) W.data = j; else failed++; one(); }).catch(function () { got.d = 1; failed++; one(); });
      } catch (e2) { got.d = 1; failed++; one(); }
      try {
        fetch(au).then(function (r) { return r.json(); }).then(function (j) { got.a = 1; W.aq = (j && j.current) ? j : null; one(); }).catch(function () { got.a = 1; one(); });
      } catch (e3) { got.a = 1; one(); }
      setTimeout(function () {
        if (seq !== W.seq) return;
        if (W.busy) { W.busy = 0; if (W.data) paintWeather(); else if (box) box.innerHTML = '<div class="rmm-wx-note">날씨를 불러오지 못했습니다 — 잠시 뒤 [새로고침]을 눌러 주세요.</div>'; }
      }, 9000);
    });
  }

  /* ══ ⑧ 열기 / 닫기 / 모드 ═════════════════════════════════════════════ */
  function playCh(ch) {
    try {
      if (window.rkTV611 && window.rkTV611.play) { window.rkTV611.play(ch); return true; }
    } catch (e0) {}
    open(ch);
    return false;
  }

  function paintMode() {
    var p = $('rk-mmap'); if (!p) return;
    var wx = (C.ch === 'wx');
    var tabs = $('rmm-tabs'), sr = $('rmm-srow'), chips = $('rmm-chips');
    var stage = $('rmm-stage'), wxv = $('rmm-wxv'), hd = p.querySelector('.rmm-hd');
    var ttl = $('rmm-ttl'), rh = $('rmm-rf');
    if (stage) stage.hidden = wx;
    if (wxv) wxv.hidden = !wx;
    if (tabs) tabs.style.display = wx ? 'none' : '';
    var isSr = (!wx && C.mode === 'sr');
    if (sr) sr.hidden = !isSr;
    if (chips) chips.hidden = !isSr;
    if (ttl) ttl.textContent = wx ? '날씨' : (isSr ? '주변·검색' : '내 위치');
    if (rh) rh.textContent = wx ? '새로고침' : (isSr ? '다시 찾기' : '새로고침');
    if (hd) hd.setAttribute('data-ch', C.ch || '');
    p.classList.toggle('rmm-mode-me', !wx && !isSr);
    p.classList.toggle('rmm-mode-sr', isSr);
    p.classList.toggle('rmm-mode-wx', wx);
    var bm = $('rmm-tb-me'), bs = $('rmm-tb-sr');
    if (bm) bm.classList.toggle('on', !isSr);
    if (bs) bs.classList.toggle('on', isSr);
    var wh = $('rmm-where');
    if (wh) wh.hidden = wx || !C.where;
  }

  function open(ch, opts) {
    opts = opts || {};
    var tv = tvBox();
    if (!ensureChip()) {
      var n = 0;
      var t = setInterval(function () { n++; if (ensureChip()) { clearInterval(t); open(ch, opts); } else if (n > 40) clearInterval(t); }, 150);
      return true;
    }
    var p = $('rk-mmap'); if (!p) return false;
    if (ch !== 'map' && ch !== 'search' && ch !== 'wx') ch = 'map';
    C.open = 1; C.ch = ch;
    C.mode = (ch === 'search') ? 'sr' : (ch === 'map' ? 'me' : 'wx');
    if (ch !== (C.prevCh || '')) { MU.user = false; MU.said = 0; }   /* v788 — 채널을 바꿔 열면 내 위치부터 */
    C.prevCh = ch;
    p.hidden = false; void p.offsetWidth; p.classList.add('on');
    paintMode();
    if (ch === 'wx') { loadWeather(false); return true; }
    if (ch === 'search') {
      var qq = (opts && opts.q != null) ? String(opts.q) : (PEND.q || '');
      PEND.q = '';
      var inp = $('rmm-q');
      if (inp && qq) { try { inp.value = qq; } catch (e0) {} }
      if (qq) doSearch(qq);
      else {
        C.items = []; C.ix = -1; C.query = ''; paintList(); paintCount();
        showSearchIdle();
      }
      return true;
    }
    /* 내 위치 */
    loadMe(false);
    return true;
  }

  function showSearchIdle() {
    clearMsg();          /* 검색창·카테고리 버튼을 가리지 않는다 — 안내는 입력창 placeholder 와 빠른 검색 칩이 맡는다 */
    getPos(function (pos) {
      if (!C.open || C.ch !== 'search') return;
      buildMap(function (ok) {
        if (!ok || !pos || !M.map) return;
        if (!C.geo) C.geo = pos;
        paintMe();
        try { mapProgView([pos.lat, pos.lng], 14); } catch (e0) {}
        loadWhere(pos);
      });
    });
  }

  function close() {
    C.open = 0; C.seq++; C.seq++;
    var p = $('rk-mmap');
    if (p) { p.classList.remove('on'); p.hidden = true; }
    try { mpStop(); } catch (eP) {}
    return true;
  }

  window.rkMapCh = {
    open: open,
    close: close,
    pinState: mpState,
    pinNext: function () { MP.taps++; mpVibrate(); return mpNext(true); },
    search: function (q) { PEND.q = String(q || '').trim(); return playCh('search'); },
    runSearch: function (q) { C.query = ''; if (!C.open || C.ch !== 'search') { PEND.q = String(q || '').trim(); return; } doSearch(q); },
    state: function () {
      return {
        open: !!C.open, ch: C.ch, mode: C.mode, n: (C.items || []).length, ix: C.ix, query: C.query,
        items: (C.items || []).map(function (x) { return { name: x.name, lat: x.lat, lng: x.lng, km: x.km }; }),
        pins: (M.marks || []).filter(function (x) { return !!x; }).length,
        map: M.map ? { zoom: M.map.getZoom(), lat: M.map.getCenter().lat, lng: M.map.getCenter().lng, tile: M.tileOk, me: !!(C.geo) } : null,
        where: C.where || '', shops: (C.shops || []).length, wx: !!(W.data), pin: mpState(),
        msg: ($('rmm-msg') && !$('rmm-msg').hidden) ? ((($('rmm-msg-b') || {}).textContent || '') + ' ' + (($('rmm-msg-s') || {}).textContent || '')).trim() : '',
        chip: !!document.querySelector('#rk-tv611 .rkt-ch[data-ch="search"]')
      };
    }
  };

  /* ══ ⑨ 말·글 해석 — 가벼운 채널 vs 복잡한 서류·상담 ══════════════════ */
  var WAKE = /^(?:레키야|레키|렉키야|렉키|렉카야|레카야|네키야|네키|내키야|내키|내가|래키야|래키|리키야|리키|레끼야|레끼|렉끼|레기|백희야|백희|백기야|백이야|배기야|내거야|내꺼야|내거|내꺼)\s*/;

  var COMPLEX = [
    { re: /(세금\s*계산서|세금계산|전자세금|부가세|부가가치세|홈택스)/, app: 'doc', tab: 'tax', k: 'tax', msg: '세금계산서 발행 도우미예요. 공급자·공급받는자·금액을 적으면 칸마다 복사해서 홈택스에 바로 붙여 넣을 수 있어요.' },
    { re: /(표준\s*(계산서|게산서|요금)|요금\s*계산서|운임\s*(계산서|요금)|국토\s*부?\s*(요금표|계산서)|견인\s*요금표|견인\s*계산서|차량\s*견인\s*요금|구난\s*요금|요금\s*계산기|견인\s*요금\s*계산기|계산기|견인비\s*얼마|견적서\s*(양식|작성)|청구서\s*양식)/, app: 'doc', tab: 'calc', k: 'fee', msg: '차량 견인·구난 운임 요금 표준계산서예요. 톤수·거리·출동유형을 고르시면 국토교통부 표준요금으로 바로 계산해 드려요.' },
    { re: /(구난\s*동의서|견인\s*동의서|구난\s*견인\s*동의서|작업\s*동의서|동의서)/, app: 'doc', tab: 'consent', k: 'docs', msg: '구난동의서예요. 차주 서명·음성 동의까지 그 자리에서 받을 수 있어요.' },
    { re: /(사고\s*확인서|출동\s*확인서|확인서)/, app: 'doc', tab: 'check', k: 'docs', msg: '사고·출동 확인서예요. 차량번호와 내용을 적으면 바로 서류로 만들어 드려요.' },
    { re: /(만능\s*문서|문서\s*(만들기|작성)|새\s*문서)/, app: 'doc', tab: 'all', k: 'docs', msg: '만능 문서를 열었어요. 표준요금계산서·구난동의서·사고 확인서를 한 곳에서 만들 수 있어요.' },
    { re: /(명함)/, app: 'doc', tab: 'card', k: 'card', msg: '명함 저장 칸이에요. 명함을 찍으면 이름·회사·전화를 읽어 연락처로 저장해 드려요.' },
    { re: /(내\s*차\s*등록|차량\s*등록|등록증\s*등록)/, app: 'doc', tab: 'car', k: 'carreg', msg: '내 차 등록이에요. 자동차등록증을 찍으면 차량번호·차종이 저절로 채워져요.' },
    { re: /(ai\s*카메라|에이아이\s*카메라|카메라\s*(판독|켜|열어|화면|보여|실행|준비)|현장\s*카메라|사진\s*(판독|분석)|차\s*좀\s*봐|찍어\s*(줘|봐)?$)/, app: 'cam', k: 'cam', msg: 'AI 카메라 판독이에요. 현장 사진을 찍거나 올리시면 차종·톤수·파손 부위를 읽어 드려요.' },
    { re: /(레키\s*상담|상담\s*(좀|해|받|하|을)|1대1|1:1|일대일|긴\s*상담|얘기\s*하자|이야기\s*하자|수다\s*떨자)/, app: 'room', k: 'talk', msg: '네, 1:1 대화로 이어갈게요. 편하게 말씀해 주세요.' }
  ];

  function extractQuery(raw) {
    var q = String(raw || '').trim();
    q = q.replace(WAKE, '');
    q = q.replace(/(메인\s*모니터에?|메인\s*모니터|1번\s*모니터|위쪽\s*모니터|티비에?|tv에?)\s*/gi, ' ');
    q = q.replace(/(보여\s*줘|보여줘|띄워\s*줘|띄워줘|띄워|띄어\s*줘|띄어줘|켜\s*줘|켜줘|찾아\s*줘|찾아줘|찾아\s*봐|찾아봐|검색해\s*줘|검색해줘|검색해|검색|알려\s*줘|알려줘|해\s*줘|해줘|주세요|좀)\s*$/g, ' ');
    q = q.replace(/\s+/g, ' ').trim();
    return q;
  }
  function cleanSearchQ(raw) {
    var q = extractQuery(raw);
    var bare = nosp(q);
    if (!q || /^(주변|근처|내주변|내근처|주변검색|주변업체|근처업체|주변맛집|주변에|근처에|검색)$/.test(bare)) return '';
    return q;
  }

  function parseCmd(raw) {
    var text = trimS(raw);
    if (!text) return null;
    var s = nosp(text.replace(WAKE, ''));
    if (!s) return null;
    /* ① 복잡한 서류·상담 → 1:1 대화방 */
    for (var i = 0; i < COMPLEX.length; i++) {
      if (COMPLEX[i].re.test(s)) return { kind: 'complex', app: COMPLEX[i].app, tab: COMPLEX[i].tab || '', k: COMPLEX[i].k, msg: COMPLEX[i].msg };
    }
    /* ② 가벼운 채널 — 유튜브 */
    if (/(유튜브|유투브|유트브|유튭|youtube)/.test(s)) {
      var yq = '';
      var m = String(raw).match(/(?:유튜브|유투브|유튭|youtube)\s*(?:에서|로|에)?\s*(.+?)\s*(?:틀어|보여|찾아|검색|재생|켜|띄워|열어)?\s*(?:줘|줘요|주세요)?$/i);
      if (m && m[1]) { yq = trimS(m[1]); if (/^(화면|영상|tv|티비|틀어|켜줘|보여줘)$/.test(nosp(yq))) yq = ''; }
      return { kind: 'light', ch: 'yt', q: yq, label: '유튜브' };
    }
    /* ③ 라디오 */
    if (/라디오|음악방송/.test(s) || /^(음악|노래)?틀어(줘)?$/.test(s) || /^(음악|노래)\s*틀어/.test(text)) {
      return { kind: 'light', ch: 'radio', q: '', label: '라디오' };
    }
    /* ④ CCTV */
    if (/(cctv|씨씨티비|씨시티비|시시티비|도로\s*(영상|상황|카메라)|교통\s*(cctv|상황))/.test(s)) {
      return { kind: 'light', ch: 'cctv', q: '', label: '내 주변 CCTV' };
    }
    /* 5 내 위치 */
    if (/(내\s*위치|현\s*위치|현위치|지금\s*위치|실시간\s*위치|위치\s*(보여|띄워|띄어|켜|메인)|지도\s*(보여|띄워|띄어|켜|열어)|주변\s*도로|내\s*주변\s*지도)/.test(s)) {
      return { kind: 'light', ch: 'map', q: '', label: '내 위치' };
    }
    /* ⑥ 주변·검색 (맛집·공업사·렉카 등 장소 검색) */
    if (/(주변\s*검색|주변\s*업체|근처\s*업체|맛집|공업사|정비소|카센터|렉카|주유소|편의점|약국|병원|카페|식당|국밥|치킨|고기|횟집|고깃집|분식|한식|중식|일식|양식|피자|떡볶이|베이커리|빵집|미용실|세차|타이어|부품|마트|휴게소|주차장|은행|모텔|호텔|숙소|세탁|철물|찾아\s*(줘|봐|주세요)|검색해|검색$)/.test(s)
      || /(주변|근처)\s*(에서)?\s*(찾|검색|보여|띄워|알아봐)/.test(s)) {
      return { kind: 'light', ch: 'search', q: cleanSearchQ(raw), label: '주변·검색' };
    }
    /* ⑦ 날씨 */
    if (/(날씨|기상|미세먼지|초미세먼지|기온|우산|비\s*(와|오|올)|눈\s*(와|오|올)|더워|추워)/.test(s)) {
      return { kind: 'light', ch: 'wx', q: '', label: '날씨' };
    }
    /* ⑦-b 지역 이름 + 찾기/보여주기 — "안산 부곡동 ○○ 보여줘" 같은 장소 찾기 */
    if (REGION_RE.test(s) && /(보여|띄워|띄어|찾|검색|추천|어디)/.test(s) && !/(얼마|요금|견적|비용|전화|번호|시간|몇\s*시|날씨|주가|시세)/.test(s)) {
      return { kind: 'light', ch: 'search', q: cleanSearchQ(raw), label: '주변·검색' };
    }
    return null;
  }

  /* ══ ⑩ 레이저 조준 · 메인 모니터로 올려 쏘기 ═════════════════════════ */
  var LZ = { boxes: [], holdScrollUntil: 0 };

  function noteUser() {
    AUTO.lastUser = Date.now();
    AUTO.hold = Date.now() + CH_HOLD_MS;
    cancelScrolls();
    restoreAutoMute();
  }
  /* 자동 전환 무음 처리 — 라디오 자동 진입 때만 잠깐 전역 음소거를 빌려 왔다가(autoMuteOn) 되돌린다 */
  function withQuietToast(fn) {
    var old = window.setToast, had = ('setToast' in window);
    try { window.setToast = function () {}; } catch (e0) {}
    try { fn(); } catch (e1) {}
    try { if (had) window.setToast = old; else delete window.setToast; } catch (e2) {}
  }
  function autoMuteOn() {
    if (AUTO.weMuted) return;
    try {
      var rs = window.rkTVRemote && window.rkTVRemote.state ? window.rkTVRemote.state() : null;
      if (!rs || rs.muted) return;
      if (window.rkTVRemote && window.rkTVRemote.toggleMute) {
        withQuietToast(function () { window.rkTVRemote.toggleMute(); });
        AUTO.weMuted = 1;
      }
    } catch (e0) {}
  }
  function restoreAutoMute() {
    if (!AUTO.weMuted) return;
    AUTO.weMuted = 0;
    try {
      var rs = window.rkTVRemote && window.rkTVRemote.state ? window.rkTVRemote.state() : null;
      if (rs && rs.muted && window.rkTVRemote && window.rkTVRemote.toggleMute) {
        withQuietToast(function () { window.rkTVRemote.toggleMute(); });
      }
    } catch (e0) {}
  }
  function cancelScrolls() {
    /* 우리가 시작한 부드러운 스크롤 애니메이션을 멈춘다(손가락과 싸우지 않게) */
    for (var i = 0; i < SMOOTHS.length; i++) { try { SMOOTHS[i](); } catch (e) {} }
    SMOOTHS.length = 0;
  }
  var SMOOTHS = [];
  function smoothScrollLeft(box, toLeft, ms, done) {
    if (!box) { if (done) done(); return; }
    var from = box.scrollLeft, to = Math.max(0, Math.min(box.scrollWidth - box.clientWidth, Math.round(toLeft)));
    if (Math.abs(to - from) < 2) { if (done) done(); return; }
    var t0 = performance.now(), dur = ms || 320, stopped = false, raf = 0;
    function stop() { stopped = true; if (raf) cancelAnimationFrame(raf); }
    SMOOTHS.push(stop);
    function step(now) {
      if (stopped) return;
      var k = Math.min(1, (now - t0) / dur);
      var e = 1 - Math.pow(1 - k, 3);
      box.scrollLeft = from + (to - from) * e;
      if (k < 1) raf = requestAnimationFrame(step);
      else { if (done) done(); }
    }
    raf = requestAnimationFrame(step);
    setTimeout(function () { if (!stopped && Math.abs(box.scrollLeft - to) > 3) box.scrollLeft = to; }, dur + 120);
  }
  function revealX(box, el, ms, done) {
    if (!box || !el) { if (done) done(); return; }
    var br = box.getBoundingClientRect(), er = el.getBoundingClientRect();
    if (er.width < 1) { if (done) done(); return; }
    if (er.left >= br.left + 4 && er.right <= br.right - 4) { if (done) done(); return; }
    var target = box.scrollLeft + (er.left - br.left) - (br.width - er.width) / 2;
    smoothScrollLeft(box, target, ms || 300, done);
  }

  function laserBox(el, ms, onGone) {
    if (!el) { if (onGone) onGone(); return null; }
    var r = el.getBoundingClientRect();
    var b = document.createElement('div');
    b.className = 'rmm-lz';
    b.setAttribute('aria-hidden', 'true');
    b.style.left = Math.round(r.left) + 'px'; b.style.top = Math.round(r.top) + 'px';
    b.style.width = Math.round(r.width) + 'px'; b.style.height = Math.round(r.height) + 'px';
    b.innerHTML = '<i class="tl"></i><i class="tr"></i><i class="bl"></i><i class="br"></i><i class="sw"></i>';
    document.body.appendChild(b);
    var dead = 0, tm = 0, iv = 0;
    function cleanup() {
      if (dead) return; dead = 1;
      clearTimeout(tm); clearInterval(iv);
      try { b.classList.add('out'); } catch (e0) {}
      setTimeout(function () { try { if (b.parentNode) b.parentNode.removeChild(b); } catch (e1) {} }, 180);
      if (onGone) { try { onGone(); } catch (e2) {} }
    }
    iv = setInterval(function () {
      if (!el.isConnected) { cleanup(); return; }
      var rr = el.getBoundingClientRect();
      if (rr.width < 2 || rr.height < 2) { cleanup(); return; }
      b.style.left = Math.round(rr.left) + 'px'; b.style.top = Math.round(rr.top) + 'px';
      b.style.width = Math.round(rr.width) + 'px'; b.style.height = Math.round(rr.height) + 'px';
      if (rr.bottom < 0 || rr.top > (window.innerHeight || 900)) { /* 스크롤로 사라지면 그만 */ }
    }, 80);
    tm = setTimeout(cleanup, ms || 800);
    return { el: b, stop: cleanup };
  }

  function shotChip(el, on) { if (el) el.classList.toggle('rmm-shot', !!on); }

  function riseToMonitor(srcEl, cb) {
    var tv = $('rk-tv611');
    if (!tv) { if (cb) cb(); return; }
    var r0 = srcEl ? srcEl.getBoundingClientRect() : null;
    var r1 = tv.getBoundingClientRect();
    if (r0 && r0.width > 8 && r1.width > 8) {
      try {
        var g = document.createElement('div');
        g.className = 'rmm-ghost';
        g.setAttribute('aria-hidden', 'true');
        g.style.left = r0.left + 'px'; g.style.top = r0.top + 'px';
        g.style.width = r0.width + 'px'; g.style.height = r0.height + 'px';
        document.body.appendChild(g);
        var anim = null;
        if (g.animate) {
          anim = g.animate([
            { left: r0.left + 'px', top: r0.top + 'px', width: r0.width + 'px', height: r0.height + 'px', opacity: .95, borderRadius: '14px' },
            { left: r1.left + 'px', top: r1.top + 'px', width: r1.width + 'px', height: r1.height + 'px', opacity: .2, borderRadius: '14px' }
          ], { duration: 400, easing: 'cubic-bezier(.22,.9,.28,1)', fill: 'forwards' });
          if (anim && anim.finished && anim.finished.then) anim.finished.then(function () { try { g.remove(); } catch (e0) {} }).catch(function () { try { g.remove(); } catch (e0) {} });
        }
        setTimeout(function () { try { g.remove(); } catch (e1) {} }, 520);
      } catch (eG) {}
    }
    try {
      tv.classList.remove('rmm-rise'); void tv.offsetWidth; tv.classList.add('rmm-rise');
      setTimeout(function () { try { tv.classList.remove('rmm-rise'); } catch (e2) {} }, 720);
    } catch (eR) {}
    setTimeout(function () { if (cb) cb(); }, 360);
  }

  function gateFrontNow() {
    var g = $('rk-gate');
    if (!g || g.hidden) return false;
    if (document.body.classList.contains('rk-gate-back-on')) return false;
    if (document.documentElement.classList.contains('rk-tv-big')) return false;
    var v = $('rk-vs'); if (v && !v.hidden && v.classList.contains('on')) return false;
    var rkm = $('rkm'); if (rkm && !rkm.hidden) return false;
    var apps = $('rk-apps'); if (apps && !apps.hidden) return false;
    return true;
  }
  function roomOpenNow() {
    var v = $('rk-vs');
    return !!(v && !v.hidden && v.classList.contains('on'));
  }

  function ensureGateTV(cb) {
    var tv = $('rk-tv611');
    if (tv && !tv.hidden && tv.classList.contains('on') && tv.getBoundingClientRect().width > 10) { cb(); return; }
    var g = $('rk-gate');
    if (g && g.classList.contains('rkl-wide')) {
      var hb = $('rkl-hdtv'); if (hb) { try { hb.click(); } catch (e0) {} }
    } else if (tv) {
      try { if (window.rkTV611 && window.rkTV611.open) window.rkTV611.open('promo'); } catch (e1) {}
    }
    var n = 0;
    var t = setInterval(function () {
      n++;
      var t2 = $('rk-tv611');
      if (t2 && !t2.hidden && t2.classList.contains('on') && t2.getBoundingClientRect().width > 10) { clearInterval(t); setTimeout(cb, 140); }
      else if (n > 30) { clearInterval(t); cb(); }
    }, 80);
  }

  /* 가벼운 채널: (1) 채널 버튼을 부드럽게 보이게 스크롤 → 레이저 조준 → (2) 메인 모니터로 올려 쏘기 → (3) 채널 켜기 */
  /* 말·타일 공통 — 레이저 사각 테두리는 «아래 멀티 모니터 카드 1개»에만 1:1로 맞춰 비추고,
     위쪽 1번 메인 모니터(#rk-tv611)에는 레이저 테두리를 두르지 않고 화면만 깔끔히 전환한다(#105605·#105627) */
  var CH_TILE = { map: 'now', search: 'search', cctv: 'cctv', yt: 'search2', wx: 'life', radio: '' };
  function goTile(tileKey, text, cb) {
    /* 가려진 장이면 부드럽게 넘겨 도착한 뒤에 조준한다 */
    var tile = tileKey ? (tileOf(tileKey) || document.querySelector('#gt-pages .gt-ch[data-k="' + tileKey + '"]')) : null;
    if (!tile) { cb(null); return; }
    var pg = tile.closest ? tile.closest('.gt-page') : null, pages = $('gt-pages');
    var all = pages ? [].slice.call(pages.querySelectorAll(':scope > .gt-page')).filter(function (p) { return !p.hidden; }) : [];
    var pi = pg ? all.indexOf(pg) : -1, cur = {};
    try { cur = window.rkLaser675 && window.rkLaser675.state ? window.rkLaser675.state() : {}; } catch (eS) {}
    if (pi >= 0 && pi !== cur.page && window.rkLaser675 && window.rkLaser675.goto) {
      try { window.rkLaser675.goto(pi); } catch (eG) {}
      var dock = $('rkl-chips'), dchip = dock && dock.querySelector('.rkl-chip[data-k="' + tileKey + '"]');
      if (dock && dchip && dock.scrollWidth > dock.clientWidth + 4) revealX(dock, dchip, 280);
      setTimeout(function () {
        if (window.rkLaser675 && window.rkLaser675.focus) { try { window.rkLaser675.focus(tileKey, text || '', { speak: false }); } catch (e0) {} }
        cb(tile);
      }, 380);
      return;
    }
    if (window.rkLaser675 && window.rkLaser675.focus) { try { window.rkLaser675.focus(tileKey, text || '', { speak: false }); } catch (e0) {} }
    setTimeout(function () { cb(tile); }, 40);
  }
  function runLightOnGate(c, opts) {
    opts = opts || {};
    AUTO.busy = 1; AUTO.lastUser = Date.now(); AUTO.hold = Date.now() + CH_HOLD_MS; restoreAutoMute();
    ensureGateTV(function () {
      var tv = $('rk-tv611');
      var tk = CH_TILE[c.ch] || '';
      if (!tk) {
        /* 라디오처럼 아래 카드가 없는 채널은 테두리 없이 화면만 전환 */
        riseToMonitor(tv, function () { startChannel(c); setTimeout(function () { AUTO.busy = 0; }, 260); });
        return;
      }
      goTile(tk, opts.text || '', function (tile) {
        if (!tile) { riseToMonitor(tv, function () { startChannel(c); setTimeout(function () { AUTO.busy = 0; }, 260); }); return; }
        setTimeout(function () {
          if (opts.noRise) { startChannel(c); setTimeout(function () { AUTO.busy = 0; }, 200); return; }
          riseToMonitor(tile, function () {
            startChannel(c);
            setTimeout(function () {
              AUTO.busy = 0;
              try { if (window.rkLaser675) window.rkLaser675.clear(); } catch (e2) {}
            }, 420);
          });
        }, 620);
      });
    });
  }
  function startChannel(c) {
    if (c.ch === 'search') { PEND.q = c.q || ''; }
    if (c.ch === 'yt' && c.q) PEND.yq = c.q;
    try { if (window.rkTV611 && window.rkTV611.play) window.rkTV611.play(c.ch); } catch (e0) { open(c.ch === 'wx' ? 'wx' : (c.ch === 'search' ? 'search' : 'map')); return; }
    if (c.ch === 'yt' && c.q) {
      setTimeout(function () { try { if (window.rkYtOpen) window.rkYtOpen({ q: c.q }); } catch (e1) {} }, 420);
    }
  }

  /* 복잡한 서류·상담: 타일 레이저 조준 → 1:1 대화방(#rk-vs)으로 전환 → 그 칸 열기 */
  function roomSay(msg) {
    if (!msg) return;
    try { if (window.rkVsSub) window.rkVsSub('[ai] ' + msg); } catch (e0) {}
    try { if (typeof window.say === 'function') window.say(msg); } catch (e1) {}
    try { if (window.rkSpeakMark) window.rkSpeakMark(8000); } catch (e2) {}
  }
  function openRoomPane(c) {
    if (!c || c.app === 'room') return;
    try { if (window.rkSplit && window.rkTvState && (window.rkTvState() || {}).solo) { window.rkTvUnSolo && window.rkTvUnSolo(); } } catch (e0) {}
    var ok = false;
    try {
      if (window.rkTvOpenSlot) ok = !!window.rkTvOpenSlot(c.app, c.tab ? { tab: c.tab } : {});
    } catch (e1) { ok = false; }
    if (!ok) { try { if (window.rkTvOpen) window.rkTvOpen(c.app, c.tab ? { tab: c.tab } : {}); } catch (e2) {} }
    setTimeout(function () { try { if (c.app === 'doc' && c.tab && window.rkTvOpenSlot) window.rkTvOpenSlot('doc', { tab: c.tab }); } catch (e3) {} }, 160);
  }
  function runComplexOnGate(c, raw) {
    AUTO.busy = 1; AUTO.lastUser = Date.now(); AUTO.hold = Date.now() + CH_HOLD_MS; restoreAutoMute();
    var tile = document.querySelector('#gt-pages .gt-ch[data-k="' + (c.k || 'fee') + '"]');
    var fire = function () {
      if (tile && window.rkLaser675 && window.rkLaser675.focus) {
        try { window.rkLaser675.focus(c.k, raw || '', { speak: false }); } catch (e0) {}
      }
      setTimeout(function () {
        try { if (window.rkVsOpen) window.rkVsOpen(); } catch (e1) {}
        setTimeout(function () {
          openRoomPane(c);
          roomSay(c.msg || '');
          try { if (window.rkLaser675) window.rkLaser675.clear(); } catch (e2) {}
          setTimeout(function () { AUTO.busy = 0; }, 400);
        }, 200);
      }, 640);
    };
    if (tile) {
      var pg = tile.closest ? tile.closest('.gt-page') : null;
      var pages = $('gt-pages');
      if (pg && pages) {
        var all = [].slice.call(pages.querySelectorAll(':scope > .gt-page')).filter(function (p) { return !p.hidden; });
        var pi = all.indexOf(pg);
        var st = {};
        try { st = window.rkLaser675 ? window.rkLaser675.state() : {}; } catch (eS) {}
        if (pi >= 0 && pi !== st.page) {
          try { window.rkLaser675.goto(pi); } catch (eG) {}
          var dock = $('rkl-chips'), chip = dock && dock.querySelector('.rkl-chip[data-k="' + c.k + '"]');
          if (dock && chip && dock.scrollWidth > dock.clientWidth + 4) revealX(dock, chip, 260);
          setTimeout(fire, 360);
          return;
        }
      }
    }
    fire();
  }

  /* 대화방에서 같은 말 → 대화방 자기 칸으로 (기존 「딴 모니터」 규칙을 그대로 지켜 onlyScreen 경로 사용) */
  var ROOM_APP = { map: 'map', cctv: 'cctv', yt: 'youtube', radio: 'radio', search: 'naver', wx: 'wx' };
  function runCmdInRoom(c, raw) {
    if (!c || c.kind !== 'light') return false;
    var app = ROOM_APP[c.ch];
    if (!app) return false;
    var opts = {};
    if (c.ch === 'search' && c.q) opts = { q: c.q };
    if (c.ch === 'yt' && c.q) opts = { q: c.q };
    try {
      if (window.rkRoom678 && typeof window.rkRoom678.only === 'function') window.rkRoom678.only(app, 'one');
      else if (window.rkTvOpenSlot) window.rkTvOpenSlot(app, opts);
      else if (window.rkTvOpen) window.rkTvOpen(app, opts);
    } catch (e0) { return false; }
    if (opts.q) setTimeout(function () { try { if (window.rkTvOpen) window.rkTvOpen(app, opts); } catch (e1) {} }, 180);
    var msg = c.ch === 'map' ? '실시간 위치 칸을 열었어요. 지도에 내 위치와 주변을 바로 보여 드려요.'
      : c.ch === 'cctv' ? '도로 CCTV 칸을 열었어요. 가까운 곳부터 바로 재생됩니다.'
      : c.ch === 'yt' ? ('유튜브 칸을 열었어요.' + (c.q ? ' “' + c.q + '” 찾아볼게요.' : ''))
      : c.ch === 'radio' ? '라디오 칸을 열었어요. 듣고 싶은 방송을 톡 누르면 바로 나와요.'
      : c.ch === 'wx' ? '날씨·노면 칸을 열었어요.'
      : ('주변·검색 결과를 칸에 띄웠어요.' + (c.q ? ' “' + c.q + '” 찾아봤어요.' : ''));
    roomSay(msg);
    return true;
  }

  /* ══ ⑪ 대문 말 명령 진입 (rk-laser handleHeard → window.rkGateSay) ═══ */
  window.rkGateSay = function (raw) {
    try {
      if (!gateFrontNow()) return false;
      var text = trimS(raw);
      if (!text) return false;
      AUTO.lastVoice = Date.now(); AUTO.hold = Date.now() + VOICE_HOLD_MS; AUTO.lastUser = Date.now();
      cancelScrolls(); restoreAutoMute();
      var c = parseCmd(text);
      if (!c) return false;
      if (c.kind === 'complex') runComplexOnGate(c, text);
      else runLightOnGate(c);
      return true;
    } catch (e) { return false; }
  };

  /* ══ ⑫ rkSmartCmd(응답·글) 흐름 — 대문이면 위와 같은 동작, 대화방이면 방 칸으로 ══ */
  var PREV_SMART = null;
  function onSmart(raw, from) {
    var text = trimS(raw);
    if (!text) return false;
    if (from === 'respond') { AUTO.lastVoice = Date.now(); AUTO.hold = Date.now() + VOICE_HOLD_MS; }
    var c = parseCmd(text);
    if (!c) return false;
    if (roomOpenNow()) {
      if (c.kind === 'light') return runCmdInRoom(c, text);
      return false;                       /* 복잡한 서류·상담은 대화방 기존 흐름에 맡긴다 */
    }
    if (from === 'respond' && gateFrontNow()) {
      if (c.kind === 'complex') runComplexOnGate(c, text);
      else runLightOnGate(c);
      return true;
    }
    if (c.kind === 'light' && c.ch === 'search') {
      /* 대화방 밖 다른 화면 위에서도: 메인 모니터 검색 데이터만 조용히 데워 둔다(화면은 건드리지 않음) */
      try { warmSearch(c.q); } catch (eW) {}
    }
    return false;
  }
  function warmSearch(q) {
    if (!q) return;
    var body = { query: q, want: 'shop' };
    var ar = (C.where || '');
    if (ar && !REGION_RE.test(q)) body.area = ar;
    if (C.geo) { body.lat = +C.geo.lat.toFixed(5); body.lng = +C.geo.lng.toFixed(5); body.near = body.lat + ',' + body.lng; }
    try { fetch(API + '/api/place-search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(function () {}); } catch (e0) {}
  }
  function wrapSmart() {
    var f = window.rkSmartCmd;
    if (typeof f !== 'function' || f.__rkMap710) return;
    PREV_SMART = f;
    var w = function (raw, from) {
      var r = false;
      try { r = onSmart(raw, from); } catch (e) { r = false; }
      if (r === true) return true;
      return f.apply(this, arguments);
    };
    w.__rkMap710 = 1;
    /* v711 — 여기서 rk-laser·rk-room 의 표시를 빌려 쓰지 않는다.
       (그 표시 때문에 두 모듈의 규칙 감싸기(싹 지워·둘만 얘기·긴급/화면 정리)가 통째로 꺼지던 회귀 수정.
        이제 각자 자기 표시만 달고, 앞 모듈의 표시는 이어받아 재감싸기 반복을 막는다.) */
    window.rkSmartCmd = w;
  }

  /* ══ ⑬ 대문 타일·하단 칩 터치 → 살짝 커짐(레이저) → 메인 모니터로 올려 쏴 / 1:1 대화방 ══ */
  var TILE_LIGHT = { cctv: 'cctv', now: 'map', search: 'search', search2: 'yt', life: 'wx' };
  var TILE_CPLX = {
    fee: { app: 'doc', tab: 'calc', k: 'fee', msg: COMPLEX[1].msg },
    tax: { app: 'doc', tab: 'tax', k: 'tax', msg: COMPLEX[0].msg },
    docs: { app: 'doc', tab: 'check', k: 'docs', msg: COMPLEX[3].msg },
    cam: { app: 'cam', tab: '', k: 'cam', msg: COMPLEX[7].msg },
    talk: { app: 'room', tab: '', k: 'talk', msg: COMPLEX[8].msg }
  };

  /* #105847 — 2단계 터치: ① 첫 터치/위로 끌기 = 레이저 + 1번 메인 모니터 미리보기
     ② 두 번째 터치(더블 탭, 또는 이미 선택돼 메인 모니터에 떠 있는 카드를 한 번 더 터치)
        = 그 메뉴의 실제 개별 화면(개별창·모달·시트 — CCTV 시트·표준요금계산기·AI 카메라·세금계산서·모임방 등)으로 바로 진입 */
  var LASTTAP = { k: '', t: 0 };
  function previewOn(k) {
    try {
      if (TILE_LIGHT[k]) {
        var st = (window.rkTV611 && window.rkTV611.state) ? window.rkTV611.state() : null;
        return !!(st && st.ch === TILE_LIGHT[k]);
      }
      if (TILE_CPLX[k]) return roomOpenNow();
    } catch (e0) {}
    return false;
  }
  function openIndividual(k) {
    try {
      AUTO.lastUser = Date.now(); AUTO.hold = Date.now() + CH_HOLD_MS; restoreAutoMute();
      try { if (window.rkLaser675) window.rkLaser675.clear(); } catch (e0) {}
      var ok = false;
      /* 메뉴 안내(openByKey) → [바로 실행](runNow) 사이에 closeFeatures 가 rkVsEnd 를 부르면
         rk-room 의 작별 인사(피드백 시트)가 끼어든다 — 이 두 호출 동안만 rkVsEnd 를 잠가 둔다 */
      var origEnd = window.rkVsEnd;
      try { window.rkVsEnd = function () { return false; }; } catch (eSh0) {}
      try {
        try { if (typeof window.rkMenuOpenKey === 'function') ok = !!window.rkMenuOpenKey(k, 'gate'); } catch (e1) { ok = false; }
        if (ok) { try { if (typeof window.rkMenuRun === 'function') window.rkMenuRun(); } catch (e2) {} }
        else { try { if (typeof window.rkGateOpen === 'function') window.rkGateOpen(k); } catch (e3) {} }
      } finally {
        try { window.rkVsEnd = origEnd; } catch (eSh1) {}
      }
      return ok;
    } catch (e) { return false; }
  }
  function handleTileTap(tile, k, forceFirst) {
    /* v723 — 1·2·3단계 멀티비전(#106146·#106163)
       ① 1번째 터치 = 위 1번 모니터(아래 기존 흐름 그대로)
       ② 2번째 터치 = 아래 2×2 를 하나로 합친 «하단 통화면» 에 그 메뉴 화면
       ③ 3번째 터치 = 위 1번 모니터까지 좌·우 2분할 → 위 2개 + 아래 1개
       위로 끌어 올리기(forceFirst)는 언제나 ①로 친다. */
    try { if (window.rkMV723 && window.rkMV723.tap(k, !!forceFirst)) return true; } catch (eMV) {}
    if (AUTO.tapping) return true;
    AUTO.lastUser = Date.now(); AUTO.hold = Date.now() + CH_HOLD_MS; restoreAutoMute();
    var nowTap = Date.now();
    if (!forceFirst && LASTTAP.k === k && ((nowTap - LASTTAP.t) < 8000 || previewOn(k))) {
      LASTTAP.k = ''; LASTTAP.t = 0;
      return openIndividual(k);
    }
    LASTTAP.k = k; LASTTAP.t = nowTap;
    var rectNow = tile.getBoundingClientRect();
    var pages = $('gt-pages');
    var off = false;
    if (pages) { var pr = pages.getBoundingClientRect(); off = rectNow.left < pr.left - 2 || rectNow.right > pr.right + 2; }
    var delay = off ? 320 : 0;            /* 장 넘김 스크롤이 도착한 뒤에 조준 */
    AUTO.tapping = 1;
    setTimeout(function () {
      var tl = document.querySelector('#gt-pages .gt-ch[data-k="' + k + '"]') || tile;
      /* ① 터치한 카드가 먼저 살짝 커짐 + 레이저 조준 빛 */
      var hadFocus = false;
      try { if (window.rkLaser675 && window.rkLaser675.focus) { window.rkLaser675.focus(k, '', { speak: false }); hadFocus = true; } } catch (e0) {}
      var chip = document.querySelector('#rkl-chips .rkl-chip[data-k="' + k + '"]');
      if (chip) chip.classList.add('rmm-shot');
      setTimeout(function () { if (chip) chip.classList.remove('rmm-shot'); }, 760);
      var cplx = TILE_CPLX[k];
      if (cplx) {
        setTimeout(function () {
          try { if (window.rkVsOpen) window.rkVsOpen(); } catch (e1) {}
          setTimeout(function () {
            openRoomPane(cplx);
            roomSay(cplx.msg || '');
            try { if (window.rkLaser675) window.rkLaser675.clear(); } catch (e2) {}
            AUTO.tapping = 0;
          }, 200);
        }, 600);
        return;
      }
      var ch = TILE_LIGHT[k];
      if (!ch) { setTimeout(function () { AUTO.tapping = 0; }, 200); return; }
      var c = { kind: 'light', ch: ch, q: '' };
      if (ch === 'search') c.q = '';
      setTimeout(function () {
        if (!hadFocus) { /* laser675 없음 */ }
        riseToMonitor(tl, function () {
          startChannel(c);
          setTimeout(function () { AUTO.tapping = 0; try { if (window.rkLaser675) window.rkLaser675.clear(); } catch (e3) {} }, 420);
        });
      }, 520);
    }, delay);
    return true;
  }

  /* ⚠ window 캡처 단계 — 메뉴 안내(bundle gate)의 document 캡처 클릭 처리보다 먼저 잡아야
     타일 터치가 옛 메뉴 안내 화면(#rkm)으로 새지 않고 「커짐 → 1번 모니터 / 1:1 대화방」으로 간다 */
  window.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('#gt-pages .gt-ch[data-k]') : null;
    if (!t) return;
    if (!gateFrontNow()) return;
    var k = t.getAttribute('data-k');
    if (!TILE_LIGHT[k] && !TILE_CPLX[k]) return;
    ev.preventDefault(); ev.stopPropagation();
    handleTileTap(t, k);
  }, true);

  /* ── 카드를 손으로 잡고 위로 쓱 끌어 올리기(#105710) ──────────────────────
     |Δy| > |Δx| 이고 위로 35px 이상이면, 톡 눌렀을 때와 똑같이 살짝 커짐 + 레이저 조준 →
     위쪽 1번 메인 모니터로 올라가 열린다. 좌우 스와이프(|Δx|>|Δy|)는 기존 장 넘김 그대로. */
  var UD = { on: 0, x: 0, y: 0, k: '', tile: null, id: null, fired: 0, axis: '' };
  window.addEventListener('pointerdown', function (ev) {
    try {
      if (!gateFrontNow()) return;
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      var t = ev.target && ev.target.closest ? ev.target.closest('#gt-pages .gt-ch[data-k]') : null;
      if (!t) return;
      UD.on = 1; UD.x = ev.clientX; UD.y = ev.clientY; UD.id = ev.pointerId;
      UD.k = t.getAttribute('data-k'); UD.tile = t; UD.fired = 0; UD.axis = '';
    } catch (e0) {}
  }, true);
  window.addEventListener('pointermove', function (ev) {
    try {
      if (!UD.on || UD.fired) return;
      if (UD.id !== null && ev.pointerId !== UD.id) return;
      var dx = ev.clientX - UD.x, dy = ev.clientY - UD.y;
      if (!UD.axis && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) UD.axis = Math.abs(dy) > Math.abs(dx) ? 'y' : 'x';
      if (UD.axis !== 'y') return;                 /* 좌우 스와이프는 장 넘김에 맡긴다 */
      if (dy <= -35 && Math.abs(dy) > Math.abs(dx)) {
        UD.fired = 1;
        var k = UD.k;
        if (TILE_LIGHT[k] || TILE_CPLX[k]) {
          if (ev.cancelable) ev.preventDefault();
          handleTileTap(UD.tile, k, true);
        }
      }
    } catch (e1) {}
  }, { capture: true, passive: false });
  function udEnd(ev) {
    if (UD.id === null || ev.pointerId === undefined || ev.pointerId === UD.id) { UD.on = 0; UD.id = null; }
  }
  window.addEventListener('pointerup', udEnd, true);
  window.addEventListener('pointercancel', udEnd, true);

  /* ══ ⑭ 아래 멀티 모니터·하단 메뉴 — 알아서 순환 + 자동 스크롤 + 레이저/확대 ══ */
  var AUTO = { on: true, idx: -1, lastStep: 0, lastUser: Date.now(), busy: 0, tapping: 0, ptrs: 0,
    hold: 0, lastVoice: 0, lastChAt: 0, chIdx: -1, chCur: '', weMuted: 0 };
  var STEP_MS = 4200, IDLE_MS = 2800;
  var AUTO_CH = ['map', 'search', 'cctv', 'wx', 'promo', 'radio'];
  var CH_STEP_MS = 7600, CH_HOLD_MS = 15000, VOICE_HOLD_MS = 30000;

  function dockChip(k) { var d = $('rkl-chips'); return d ? d.querySelector('.rkl-chip[data-k="' + k + '"]') : null; }
  function tileOf(k) { return document.querySelector('#gt-pages .gt-ch[data-k="' + k + '"]'); }

  function autoStep() {
    if (AUTO.busy || AUTO.tapping) return;
    AUTO.busy = 1;
    var items = (window.rkLaser675 && window.rkLaser675.items) || [];
    if (!items.length) { AUTO.busy = 0; return; }
    AUTO.idx = (AUTO.idx + 1) % items.length;
    var it = items[AUTO.idx];
    var k = it.k;
    var tile = tileOf(k);
    if (!tile) { AUTO.busy = 0; return; }
    var pages = $('gt-pages');
    var pg = tile.closest ? tile.closest('.gt-page') : null;
    var all = pages ? [].slice.call(pages.querySelectorAll(':scope > .gt-page')).filter(function (p) { return !p.hidden; }) : [];
    var pi = pg ? all.indexOf(pg) : -1;
    var cur = {};
    try { cur = window.rkLaser675.state ? window.rkLaser675.state() : {}; } catch (e0) {}
    var doFocus = function () {
      try { if (window.rkLaser675 && window.rkLaser675.focus) window.rkLaser675.focus(k, it.name + ' 보여 줘', { speak: false }); } catch (e1) {}
      /* v725 — 레이저가 잡은 메뉴를 1번 메인 모니터에도 같이 올린다(말풍선·레이저·모니터가 서로 맞게) */
      try { if (window.rkMenuPreview) window.rkMenuPreview(k, it.chip || it.name, ''); } catch (eMv) {}
      var chip = dockChip(k);
      if (chip) {
        chip.classList.add('rmm-shot');
        setTimeout(function () { chip.classList.remove('rmm-shot'); }, 1500);
      }
      AUTO.lastStep = Date.now();
      setTimeout(function () { AUTO.busy = 0; }, 320);
    };
    if (pi >= 0 && pi !== cur.page && window.rkLaser675 && window.rkLaser675.goto) {
      try { window.rkLaser675.goto(pi); } catch (e2) {}
      var chip0 = dockChip(k);
      if (chip0) { var d = $('rkl-chips'); if (d && d.scrollWidth > d.clientWidth + 4) revealX(d, chip0, 280); }
      setTimeout(doFocus, 380);
    } else {
      doFocus();
    }
  }

  /* 메인 모니터 자동 전환(#105248) — 아무도 손대지 않은 대기 상태에서만.
     · 무음 채널(내 위치 → 주변·검색 → 내 주변 CCTV → 날씨 → 홍보영상)을 돌고,
       라디오는 잠깐 음소거를 빌려 «무음 진입»으로만 켠다.
     · 손가락 터치·스크롤·말 걸기 → 즉시 멈추고 사용자 선택을 우선(holdUntil). */
  function tvIsOpenAtGate() {
    var tv = $('rk-tv611');
    if (!tv || tv.hidden || !tv.classList.contains('on')) return false;
    var r = tv.getBoundingClientRect();
    return r.width > 40 && r.height > 30;
  }
  function autoSwitchChannel() {
    if (AUTO.busy || AUTO.tapping) return;
    AUTO.busy = 1;
    /* v725 — 1번 모니터가 채널로 넘어가면, 메뉴 레이저 미리보기·말풍선은 함께 지운다.
       (남겨 두면 "05번 … 열었습니다" 말풍선 아래 모니터만 주변·검색으로 바뀌어 어긋난다) */
    try { if (window.rkMenuPreviewOff) window.rkMenuPreviewOff(); } catch (eMv0) {}
    try { if (window.rkLaser675 && window.rkLaser675.state && window.rkLaser675.state().laser) window.rkLaser675.clear(); } catch (eMv1) {}
    AUTO.chIdx = (AUTO.chIdx + 1) % AUTO_CH.length;
    var ch = AUTO_CH[AUTO.chIdx];
    AUTO.chCur = ch;
    AUTO.lastChAt = Date.now();
    try {
      if (ch === 'radio') {
        autoMuteOn();                      /* 자동 진입은 무음 — 소리 켜는 건 사용자가 🔊 로 */
        if (window.rkTV611 && window.rkTV611.play) window.rkTV611.play('radio');
      } else if (ch === 'promo') {
        if (window.rkTV611 && window.rkTV611.play) window.rkTV611.play('promo');
        setTimeout(function () {           /* 진입 무음 자동재생 — 첫 터치·▶ 때 소리가 깨어난다 */
          try {
            var v = $('rkt-v');
            if (v && AUTO.chCur === 'promo') { v.__rkAutoMuted = true; v.muted = true; }
          } catch (eP) {}
        }, 60);
      } else {
        restoreAutoMute();
        if (ch === 'search') PEND.q = '';
        if (window.rkTV611 && window.rkTV611.play) window.rkTV611.play(ch);
      }
    } catch (e0) {}
    setTimeout(function () { AUTO.busy = 0; }, 600);
  }
  function autoChannelTick(now) {
    if (!AUTO.on || document.hidden) return;
    if (!gateFrontNow()) return;
    if (AUTO.busy || AUTO.tapping || AUTO.ptrs > 0) return;
    if (now < AUTO.hold) return;
    if (now - AUTO.lastVoice < VOICE_HOLD_MS) return;
    if (now - AUTO.lastUser < CH_HOLD_MS) return;
    if (!tvIsOpenAtGate()) return;
    try { if (window.rkLaser675 && window.rkLaser675.state && window.rkLaser675.state().listening) return; } catch (e0) {}
    try { var ae = document.activeElement; if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return; } catch (e1) {}
    if (now - AUTO.lastChAt < CH_STEP_MS) return;
    autoSwitchChannel();
  }

  function autoTick() {
    if (!AUTO.on) return;
    if (document.hidden) return;
    if (!gateFrontNow()) return;
    if (AUTO.busy || AUTO.tapping) return;
    if (AUTO.ptrs > 0) return;
    var now = Date.now();
    try { if (window.rkLaser675 && window.rkLaser675.state && window.rkLaser675.state().listening) return; } catch (e0v) {}
    /* 입력칸에 포커스가 있으면 멈춤 */
    try { var ae = document.activeElement; if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return; } catch (e1) {}
    autoChannelTick(now);
    if (AUTO.busy || AUTO.tapping) return;
    if (now - AUTO.lastUser < IDLE_MS) return;
    if (now - AUTO.lastStep < STEP_MS) return;
    autoStep();
  }

  ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach(function (evn) {
    try { document.addEventListener(evn, function () { AUTO.lastUser = Date.now(); AUTO.hold = Date.now() + CH_HOLD_MS; cancelScrolls(); restoreAutoMute(); }, { capture: true, passive: true }); } catch (e0) {}
  });
  try {
    document.addEventListener('pointerdown', function (ev) { AUTO.ptrs++; AUTO.lastUser = Date.now(); AUTO.hold = Date.now() + CH_HOLD_MS; cancelScrolls(); restoreAutoMute(); }, true);
    document.addEventListener('pointerup', function () { AUTO.ptrs = Math.max(0, AUTO.ptrs - 1); AUTO.lastUser = Date.now(); }, true);
    document.addEventListener('pointercancel', function () { AUTO.ptrs = Math.max(0, AUTO.ptrs - 1); }, true);
    document.addEventListener('scroll', function () { AUTO.lastUser = Date.now(); AUTO.hold = Date.now() + CH_HOLD_MS; }, true);
  } catch (e1) {}

  /* 레이저 타깃이 된 타일·칩 — 1:1 로 딱 맞는 사각 테두리(.rmm-tframe)를 그 카드 안에 심는다.
     카드가 커질 때(scale) 테두리도 카드와 함께 똑같이 커지고, 둥근 모서리도 그대로 따라간다(#105605).
     rk-laser 가 따로 그리던 모서리 꺾쇠(.rkl-br, 살짝 어긋남)는 CSS 로 숨긴다. */
  var LAST_CHIP = null;
  function clearFrames() {
    try { [].slice.call(document.querySelectorAll('.rmm-tframe')).forEach(function (f) { if (f.parentNode) f.parentNode.removeChild(f); }); } catch (e0) {}
  }
  function putFrame(el) {
    if (!el || !el.appendChild) return;
    try { if (el.querySelector(':scope > .rmm-tframe')) return; } catch (e1) {}
    var f = document.createElement('i');
    f.className = 'rmm-tframe';
    f.setAttribute('aria-hidden', 'true');
    el.appendChild(f);
  }
  function wrapLaser() {
    var L = window.rkLaser675;
    if (!L || typeof L.focus !== 'function' || L.focus.__rkMapShot) return;
    var f0 = L.focus;
    var w = function (kOrNo, text, opts) {
      var r = f0.apply(this, arguments);
      try {
        var kk = '';
        if (typeof kOrNo === 'number') kk = ((L.items || [])[kOrNo - 1] || {}).k || '';
        else if (L.items && L.items.filter(function (it) { return it.k === kOrNo; }).length) kk = kOrNo;
        else if (typeof L.match === 'function') kk = L.match(String(kOrNo || '')) || '';
        if (LAST_CHIP) LAST_CHIP.classList.remove('rmm-shot');
        var ch = kk ? dockChip(kk) : null;
        if (ch) { ch.classList.add('rmm-shot'); LAST_CHIP = ch; }
        clearFrames();
        if (r && kk) {
          var t = tileOf(kk) || document.querySelector('#gt-pages .gt-ch[data-k="' + kk + '"]');
          if (t && t.classList.contains('rkl-laser')) putFrame(t);
          if (ch) putFrame(ch);
          /* 레이저 테두리는 위쪽 1번 메인 모니터에는 두르지 않는다(#105627) */
        }
      } catch (e0) {}
      return r;
    };
    w.__rkMapShot = 1;
    try { L.focus = w; } catch (e1) {}
  }
  function wrapLaserClear() {
    var L = window.rkLaser675;
    if (!L || typeof L.clear !== 'function' || L.clear.__rkMapShot) return;
    var f0 = L.clear;
    var w = function () {
      if (LAST_CHIP) { LAST_CHIP.classList.remove('rmm-shot'); LAST_CHIP = null; }
      clearFrames();
      return f0.apply(this, arguments);
    };
    w.__rkMapShot = 1;
    try { L.clear = w; } catch (e0) {}
  }

  /* ══ ⑭-b 메인 모니터 아래 테두리 손잡이 — 잡고 당기면 고무줄처럼 실시간 크기 조절 ══════
     #105655·#105673 — 하단 테두리 리사이즈 핸들(채널 접기 손잡이와 구분되는 맨 아래 막대):
       · 아래로 당기면 손가락을 따라 부드럽게 커지고(기본 높이 → 화면 65%까지 그대로 따라옴)
       · 65%를 넘어 더 끝까지 깊게 당기면 고무줄 저항 뒤 손을 뗄 때 전체화면(⛶)으로 딱 붙는다
       · 위로 밀면 저항이 걸리다 손을 떼면 기본 높이로 복원 / 그 밖에 손을 뗀 높이는 그대로 유지
       · PC 마우스 드래그 · 모바일 터치 드래그 모두 같은 포인터 이벤트로 동작 */
  var RZ = { on: 0, pid: null, startY: 0, baseH: 0, natH: 0, midH: 0, maxH: 0, fullAt: 0, curH: 0, rawH: 0, savedH: 0, moved: 0 };

  function natStageH(tv, stage) {
    var scr = $('gt-scr');
    var cs = null;
    try { cs = getComputedStyle(stage); } catch (e0) {}
    var pad = cs ? ((parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0)) : 0;
    var sh = scr ? scr.getBoundingClientRect().height : 0;
    if (sh > 80) return Math.round(sh + pad);
    return Math.round(stage.offsetHeight || (tv.offsetHeight + 14));
  }
  function applyStageH(hpx) {
    var tv = tvBox(); if (!tv) return;
    var stage = tv.closest ? tv.closest('.gt-stage') : null; if (!stage) return;
    stage.style.height = Math.max(80, Math.round(hpx)) + 'px';
    try { window.dispatchEvent(new Event('resize')); } catch (e0) {}
    try { if (M.map && C.open && C.ch !== 'wx') M.map.invalidateSize(); } catch (e1) {}
  }
  function clearStageH() {
    var tv = tvBox(); if (!tv) return;
    var stage = tv.closest ? tv.closest('.gt-stage') : null; if (!stage) return;
    stage.style.height = '';
    try { window.dispatchEvent(new Event('resize')); } catch (e0) {}
    try { if (M.map && C.open && C.ch !== 'wx') M.map.invalidateSize(); } catch (e1) {}
  }
  function rzEnd(commit) {
    if (!RZ.on) return;
    RZ.on = 0; RZ.pid = null;
    var tv = tvBox();
    if (tv) tv.classList.remove('rmm-rz-on');
    try { document.body.classList.remove('rmm-rz-drag'); } catch (e0) {}
    if (!commit || !RZ.moved) return;
    if (RZ.rawH >= RZ.fullAt) {
      /* 끝까지 깊게 당김 → 전체화면(⛶)으로 딱 붙임 */
      RZ.savedH = 0; clearStageH();
      try { if (window.rkTV611 && window.rkTV611.big) window.rkTV611.big(true); } catch (e1) {}
      return;
    }
    /* v768 — 위로 밀면(줄이기) 손가락을 따라 줄어들고 그 높이를 그대로 지킨다.
       예전에는 위로 밀면 42px 풀림 뒤 기본으로 튀어올라 «위로 안 올라가는» 느낌이었다. */
    if (RZ.rawH <= RZ.minH + 2) { RZ.savedH = Math.max(90, Math.round(RZ.minH)); applyStageH(RZ.savedH); return; }
    /* 손을 뗀 높이를 그대로 유지 (고무줄처럼 늘고 줄다 멈춘 그 자리) */
    RZ.savedH = Math.round(RZ.curH);
    applyStageH(RZ.savedH);
  }
  /* v768 — 두 번 톡(더블탭) 하면 기본 높이로 되돌린다 */
  function rzReset() {
    RZ.savedH = 0;
    clearStageH();
    try { setToast('메인 모니터 높이를 기본으로 되돌렸습니다.'); } catch (e0) {}
  }
  function bindResize(h) {
    if (!h || h.__rkRz) return;
    h.__rkRz = 1;
    var lastTapAt = 0;
    function begin(ev, pid, y) {
      var tv = tvBox(); if (!tv || tv.classList.contains('big')) return false;
      var stage = tv.closest ? tv.closest('.gt-stage') : null; if (!stage) return false;
      RZ.on = 1; RZ.pid = pid; RZ.moved = 0;
      RZ.startY = y;
      RZ.natH = natStageH(tv, stage);
      RZ.baseH = RZ.savedH || RZ.natH;
      RZ.curH = RZ.baseH; RZ.rawH = RZ.baseH;
      RZ.vh = window.innerHeight || 800;
      RZ.minH = Math.max(96, Math.min(RZ.baseH, Math.round(RZ.vh * 0.14)));
      RZ.midH = Math.max(RZ.natH, Math.round(RZ.vh * 0.65));
      RZ.maxH = Math.round(RZ.vh * 0.92);
      RZ.fullAt = Math.max(Math.round(RZ.vh * 0.80), RZ.midH + 40);
      tv.classList.add('rmm-rz-on');
      try { document.body.classList.add('rmm-rz-drag'); } catch (e1) {}
      return true;
    }
    function drag(y) {
      if (!RZ.on) return;
      var dy = y - RZ.startY;
      if (!RZ.moved && Math.abs(dy) < 3) return;
      RZ.moved = 1;
      var startH = RZ.savedH || RZ.natH;
      var raw = startH + dy;
      RZ.rawH = raw;
      var hpx;
      if (raw <= RZ.midH) {
        /* 위로 밀면 줄고(최소 minH), 아래로 당기면 65%까지 손가락을 1:1 로 따라온다 */
        hpx = Math.max(RZ.minH, raw);
      } else {
        /* 65% 넘어서는 고무줄 저항 — 한계(92%)에 닿지 않고 점점 둔해진다 */
        var ex = raw - RZ.midH, room = RZ.maxH - RZ.midH;
        hpx = RZ.midH + room * (1 - Math.exp(-ex / Math.max(90, room * 0.55)));
      }
      RZ.curH = hpx;
      applyStageH(hpx);
    }
    h.addEventListener('pointerdown', function (ev) {
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      if (RZ.on) return;
      ev.preventDefault(); ev.stopPropagation();
      if (!begin(ev, ev.pointerId, ev.clientY)) return;
      try { h.setPointerCapture(ev.pointerId); } catch (e0) {}
    });
    h.addEventListener('pointermove', function (ev) {
      if (!RZ.on) return;
      if (RZ.pid !== null && ev.pointerId !== RZ.pid) return;
      if (ev.cancelable) ev.preventDefault();
      drag(ev.clientY);
    });
    h.addEventListener('pointerup', function (ev) {
      if (RZ.pid === null || ev.pointerId === RZ.pid) {
        if (!RZ.moved) { var t = Date.now(); if (t - lastTapAt < 380) { rzReset(); lastTapAt = 0; } else lastTapAt = t; }
        rzEnd(true);
      }
    });
    h.addEventListener('pointercancel', function (ev) { if (RZ.pid === null || ev.pointerId === RZ.pid) rzEnd(true); });
    h.addEventListener('lostpointercapture', function () { if (RZ.on) rzEnd(true); });
    /* v768 — 혹시 Pointer 이벤트가 안 오는 기기용 터치 폴백 (pointer 로 이미 잡았으면 건너뜀) */
    h.addEventListener('touchstart', function (ev) {
      var t0 = ev.touches && ev.touches[0]; if (!t0 || RZ.on) return;
      if (!begin(ev, 'touch', t0.clientY)) return;
    }, { passive: true });
    h.addEventListener('touchmove', function (ev) {
      if (!RZ.on || RZ.pid !== 'touch') return;
      var t0 = ev.touches && ev.touches[0]; if (!t0) return;
      if (ev.cancelable) { try { ev.preventDefault(); } catch (eTm) {} }
      drag(t0.clientY);
    }, { passive: false });
    h.addEventListener('touchend', function () { if (RZ.pid === 'touch') rzEnd(true); }, { passive: true });
    h.addEventListener('touchcancel', function () { if (RZ.pid === 'touch') rzEnd(true); }, { passive: true });
    /* 데스크톱 — 키보드(위/아래 화살표)로도 높이 조절 */
    h.addEventListener('keydown', function (ev) {
      var tv = tvBox(); if (!tv || tv.classList.contains('big')) return;
      if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return;
      ev.preventDefault(); ev.stopPropagation();
      var stage = tv.closest ? tv.closest('.gt-stage') : null; if (!stage) return;
      RZ.natH = natStageH(tv, stage);
      RZ.vh = window.innerHeight || 800;
      RZ.midH = Math.max(RZ.natH, Math.round(RZ.vh * 0.65));
      RZ.maxH = Math.round(RZ.vh * 0.92);
      var cur = RZ.savedH || RZ.natH;
      var nxt = cur + (ev.key === 'ArrowDown' ? 30 : -30);
      if (nxt >= RZ.midH + 40 && ev.key === 'ArrowDown') {
        RZ.savedH = 0; clearStageH();
        try { if (window.rkTV611 && window.rkTV611.big) window.rkTV611.big(true); } catch (eK) {}
        return;
      }
      if (nxt <= 96) { RZ.savedH = 96; applyStageH(96); return; }
      RZ.savedH = Math.min(RZ.maxH, nxt);
      applyStageH(RZ.savedH);
    });
  }
  function ensureResize() {
    var tv = tvBox(); if (!tv) return false;
    var h = tv.querySelector('#rmm-rz');
    if (!h) {
      h = document.createElement('div');
      h.id = 'rmm-rz';
      h.className = 'rmm-rz';
      h.setAttribute('role', 'separator');
      h.setAttribute('aria-orientation', 'horizontal');
      h.setAttribute('aria-label', '메인 모니터 높이 조절 — 아래로 당기면 커지고 끝까지 당기면 전체화면, 위로 밀면 기본 크기');
      h.setAttribute('aria-valuemin', '0');
      h.setAttribute('aria-valuemax', '100');
      h.setAttribute('tabindex', '0');
      h.innerHTML = '<span class="rmm-rz-grip" aria-hidden="true"></span><span class="rmm-rz-tx" aria-hidden="true">높이 조절</span>';
      tv.appendChild(h);
    }
    bindResize(h);
    return true;
  }

  /* ══ ⑭-c CCTV 전체화면(⛶) 뷰어 보완 (#105794·#105800·#105807) ═══════════
     · 우측 상단 [✕] 전체화면 닫기 — 뒤로가기 없이 한 번에 닫는다(축소 → 이전 화면)
     · 좌상단 「실시간 재생 중 · 순산터널」 잘림 해제 · 하단 제목 바는 좌상단 배지로 올려
       도로공사 원본 영상 맨 아래 글씨를 덮지 않게 한다(CSS) */
  function ensureBigX() {
    var tv = tvBox(); if (!tv) return;
    if (tv.querySelector('#rmm-bigx')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'rmm-bigx'; b.className = 'rmm-bigx';
    b.setAttribute('aria-label', '전체화면 닫기 — 이전 화면으로 돌아갑니다');
    b.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    b.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      try {
        if (window.rkTV611 && window.rkTV611.shrink) window.rkTV611.shrink();
        else if (window.rkTV611 && window.rkTV611.big) window.rkTV611.big(false);
      } catch (e0) {}
      try { setToast('전체화면을 닫았습니다.'); } catch (e1) {}
    });
    tv.appendChild(b);
  }
  function syncCctvBig() {
    var tv = tvBox(); if (!tv) return;
    var isBig = tv.classList.contains('big');
    var copen = false;
    try { copen = !!(window.rkCctvCh && window.rkCctvCh.state && window.rkCctvCh.state().open); } catch (e0) {}
    tv.classList.toggle('rmm-cctv-big', !!(isBig && copen));
  }

  /* ══ ⑮ 시작 ══════════════════════════════════════════════════════════ */
  var chipTimer = setInterval(function () {
    var tv = tvBox();
    if (tv && tv.querySelector('#rkt-chs')) { ensureChip(); ensureResize(); ensureBigX(); syncCctvBig(); }
  }, 400);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { ensureChip(); ensureResize(); ensureBigX(); syncCctvBig(); });
  else { ensureChip(); ensureResize(); ensureBigX(); syncCctvBig(); }

  wrapSmart(); wrapLaser(); wrapLaserClear();
  setInterval(function () {
    try { wrapSmart(); wrapLaser(); wrapLaserClear(); } catch (e0) {}
  }, 700);
  setInterval(autoTick, 1000);

  window.rkMap710 = {
    parse: parseCmd,
    gateSay: window.rkGateSay,
    gateFront: gateFrontNow,
    tap: function (k, forceFirst) { var t = tileOf(k) || document.querySelector('#gt-pages .gt-ch[data-k="' + k + '"]'); return t ? handleTileTap(t, k, !!forceFirst) : false; },
    individual: openIndividual,
    light: function (ch, q) { runLightOnGate({ kind: 'light', ch: ch, q: q || '' }); },
    complex: function (c, raw) { runComplexOnGate(c, raw || ''); },
    autoStep: function () { AUTO.lastStep = 0; autoStep(); },
    autoChannel: function () { AUTO.lastChAt = 0; AUTO.hold = 0; AUTO.lastUser = 0; autoSwitchChannel(); },
    auto: function (on) { AUTO.on = on !== false; return AUTO.on; },
    user: function () { return { moved: !!MU.user, prog: MU.prog, zoom: M.map ? M.map.getZoom() : null, lat: M.map ? M.map.getCenter().lat : null, lng: M.map ? M.map.getCenter().lng : null }; },
    state: function () {
      return {
        auto: { on: AUTO.on, idx: AUTO.idx, lastStep: AUTO.lastStep, busy: AUTO.busy, tapping: AUTO.tapping, ptrs: AUTO.ptrs, lastUser: AUTO.lastUser, hold: AUTO.hold, lastChAt: AUTO.lastChAt, chIdx: AUTO.chIdx, chCur: AUTO.chCur, weMuted: AUTO.weMuted, list: AUTO_CH.slice() },
        resize: { on: RZ.on, savedH: RZ.savedH, natH: RZ.natH, curH: Math.round(RZ.curH), rawH: Math.round(RZ.rawH), midH: RZ.midH, fullAt: RZ.fullAt, handle: !!document.getElementById('rmm-rz') },
        chip: !!document.querySelector('#rk-tv611 .rkt-ch[data-ch="map"]'),
        laser: (function () { try { return window.rkLaser675 ? window.rkLaser675.state() : null; } catch (e) { return null; } })()
      };
    }
  };
})();
