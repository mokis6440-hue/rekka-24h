/* ══════════════════════════════════════════════════════════════════════════════
   v816x — 43차 미리보기 보조 (로컬 전용 · 배포 보류 · 커밋·푸시·배포 금지)
     ③ 무중단 오로라 로딩 + EL-LED 상태별 색 테마(기본·로딩·미디어·지도·실패·다중=빨강)
     ④ «유튜브 실행해줘» → 유튜브 100% 전체화면 · 말로 2분할(네이버 간편 검색 링크 카드 + X-Frame-Options 안내)
        · «말로 다 한다» 상단 미니탭(1차 안내) → 탭하면 100% 전체화면
     ⑥ 멀티 모니터 — 실시간 GPS 좌표를 미니 «바로출동 지도» + 고속/국도 CCTV API 호출 좌표에 동기화(부곡동 고정 0)
        · 국도 CCTV 자동 라이브 시도 · ITS 지연 시 마지막 정상 캐시 폴백 + «외부 도로공사 서버 일시 지연 중» 안내
     ⑩ «동영상 렉카 장터» 오픈 예정 가벼운 틀 (카테고리 · 키워드 검색 → 매물 + 연관 영상 · 한바퀴 360° · 등록증 사진 · 직거래 안내)
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk816x) return;
  var V = '816x';
  var html = document.documentElement;
  var $ = function (s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } };
  var $$ = function (s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } };
  var id = function (x) { try { return document.getElementById(x); } catch (e) { return null; } };
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function T() { try { return window.__talk || null; } catch (e) { return null; } }
  function now() { return Date.now(); }

  var X = {
    ledTheme: 'default', ledManualUntil: 0,
    loading: false, loadingCue: '', lastReplyAt: 0, lastReply: '', failUntil: 0,
    multiRequestUntil: 0,
    gps: null, gpsAt: 0, gpsWatchId: 0, gpsAppliedAt: 0, gpsRenderCount: 0,
    cctvReqs: [], cctvFallback: null
  };
  try { window.__rk816xGps = null; } catch (e0) {}

  /* ══ ③ EL-LED 상태별 색 테마 ═══════════════════════════════════════════════════ */
  function setLedTheme(name, why) {
    var room = id('rk816lRoom');
    if (!room) return false;
    var prev = room.getAttribute('data-led-theme') || '';
    if (prev !== name) {
      room.setAttribute('data-led-theme', name);
      X.ledTheme = name;
      try { window.__rk816xLedLog = (window.__rk816xLedLog || []).concat([{ theme: name, why: why || '', at: now() }]).slice(-20); } catch (e1) {}
    }
    return true;
  }
  function autoLedTheme() {
    var room = id('rk816lRoom');
    if (!room) return;
    if (now() < X.ledManualUntil) return;              /* 테스트·수동 고정 */
    var st = {};
    try { st = (T() && T().state) || {}; } catch (e0) {}
    var view = st.view || 'home';
    var th = 'default';
    var loadingOn = X.loading;
    if (now() < X.failUntil) th = 'fail';
    else if (loadingOn) th = (X.multiRequestUntil > now()) ? 'multi' : 'loading';
    else if (view === 'multi' || now() < X.multiRequestUntil) th = 'multi';
    else if (view === 'youtube') th = 'media';
    else if (view === 'route' || view === 'cctv' || view === 'gonow') th = 'map';
    else if (view === 'home' && (st.speaking || st.rec)) th = 'default';
    setLedTheme(th, 'auto:' + view);
  }

  /* ══ ③-b 무중단 오로라 로딩 — 흰 화면 번쩍임 제거 · 박스 없는 자막 ═══════════════ */
  function cueLoading() {
    var al = id('appLoading'), lt = id('loadTitle'), ls = id('loadSub');
    if (!al) return;
    var visible = !al.hidden && !al.classList.contains('out');
    if (visible !== X.loading) {
      X.loading = visible;
      html.classList.toggle('rk816x-loading', visible);
    }
    if (!visible || !lt) return;
    var orig = lt.getAttribute('data-rk816x-orig');
    if (orig == null) { orig = lt.textContent || ''; lt.setAttribute('data-rk816x-orig', orig); }
    /* 앱이 문구를 새로 넣으면(data-rk816x-orig 와 다르면) 원문으로 갱신 */
    if (lt.textContent && lt.textContent !== X.loadingShown && lt.textContent !== (lt.getAttribute('data-rk816x-cue') || '')) {
      orig = lt.textContent; lt.setAttribute('data-rk816x-orig', orig);
    }
    var isYt = /유튜브|유투브|영상/.test(orig);
    var cue = isYt ? '영상을 찾는 중입니다…' : '준비 중입니다…';
    if (lt.textContent !== cue) {
      lt.textContent = cue;
      lt.setAttribute('data-rk816x-cue', cue);
      X.loadingCue = cue;
      X.loadingShown = cue;
    }
    if (ls) {
      if (orig && orig !== cue) { if (ls.textContent !== orig) ls.textContent = orig; }
      else if (ls.textContent !== '잠시만 기다려 주세요') ls.textContent = '잠시만 기다려 주세요';
    }
    /* «말로 다 한다» 방이 떠 있으면 박스 없는 자막에도 같은 안내 */
    try {
      if (window.__rk816s && typeof window.__rk816s.setSub === 'function') {
        var room = id('rk816lRoom');
        if (room && room.classList.contains('is-on')) {
          var cur = window.__rk816s.state();
          if (cur && cur.roomOn && (cur.lastAi || '') !== cue && !cur.lastAi) window.__rk816s.setSub(undefined, cue);
        }
      }
    } catch (e2) {}
  }
  function watchLoading() {
    var al = id('appLoading');
    if (!al || al.__rk816xW) return;
    al.__rk816xW = 1;
    try {
      var mo = new MutationObserver(function () { setTimeout(cueLoading, 0); });
      mo.observe(al, { attributes: true, attributeFilter: ['hidden', 'class'] });
      var lt = id('loadTitle');
      if (lt) mo.observe(lt, { childList: true, characterData: true, subtree: true });
    } catch (e0) {}
    cueLoading();
  }

  /* ══ ④ «말로 다 한다» 상단 미니탭 — 1차 안내 → 탭하면 100% 전체화면 ══════════════ */
  var MINI = { kind: '', label: '', view: '', q: '' };
  var SCREEN_OF = [
    { re: /(유튜브|유투브|youtube|노래|음악|틀어|들려)/i, kind: 'youtube', view: 'youtube', label: '▶ 유튜브' },
    { re: /(cctv|씨씨티비|씨씨티브이|도로\s*영상)/i, kind: 'cctv', view: 'cctv', label: '📹 도로 CCTV' },
    { re: /(지도|경로|길안내|길찾기|까지)/, kind: 'route', view: 'route', label: '🗺️ 경로 지도' },
    { re: /(요금표|계산서|견적|요금|계산기)/, kind: 'fee', view: 'fee', label: '🧾 표준 요금표' }
  ];
  function ensureMiniTab() {
    var room = id('rk816lRoom');
    if (!room) return null;
    var mt = id('rk816xMiniTab');
    if (!mt) {
      mt = document.createElement('button');
      mt.type = 'button'; mt.id = 'rk816xMiniTab'; mt.hidden = true;
      mt.setAttribute('aria-label', '1차 안내 미니탭 — 탭하면 100% 전체화면으로 열기');
      mt.innerHTML = '<b id="rk816xMiniTabTx"></b><em>전체화면</em>';
      room.appendChild(mt);
      mt.addEventListener('click', function (e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        openMiniFull();
      });
    }
    return mt;
  }
  function showMiniTab(label, info) {
    var mt = ensureMiniTab();
    if (!mt) return false;
    MINI = Object.assign({}, MINI, info || {}, { label: label || (info && info.label) || MINI.label });
    var tx = id('rk816xMiniTabTx');
    if (tx) tx.textContent = MINI.label || label || '';
    mt.hidden = false;
    mt.setAttribute('data-kind', MINI.kind || '');
    try { window.__rk816xMini = Object.assign({}, MINI, { shown: true, at: now() }); } catch (e1) {}
    return true;
  }
  function hideMiniTab() {
    var mt = id('rk816xMiniTab');
    if (mt) mt.hidden = true;
  }
  function openMiniFull() {
    var t = T(); if (!t) return false;
    var view = MINI.view || 'youtube';
    hideMiniTab();
    try { if (window.__rk816lRoom && window.__rk816lRoom.end) window.__rk816lRoom.end(); } catch (e0) {}
    try {
      if (view === 'youtube' && MINI.q) t.openView('youtube', { query: MINI.q, raw: MINI.q });
      else t.openView(view, { raw: MINI.label || '' });
    } catch (e1) {}
    try { if (t.applyExpandViewCmd) t.applyExpandViewCmd({}, '미니탭 전체화면'); } catch (e2) {}
    try { window.__rk816xMini = Object.assign({}, window.__rk816xMini || {}, { opened: view, openedAt: now(), full: true }); } catch (e3) {}
    return true;
  }
  function autoMiniTab() {
    var room = id('rk816lRoom');
    if (!room || !room.classList.contains('is-on')) { hideMiniTab(); return; }
    var cur = {};
    try { cur = (window.__rk816s && window.__rk816s.state && window.__rk816s.state()) || {}; } catch (e0) {}
    var u = String(cur.lastUser || '').trim();
    if (!u) { hideMiniTab(); return; }
    var hit = null;
    for (var i = 0; i < SCREEN_OF.length; i++) if (SCREEN_OF[i].re.test(u)) { hit = SCREEN_OF[i]; break; }
    if (!hit) { hideMiniTab(); return; }
    if (MINI.shownFor === u && MINI.label) return;
    MINI.shownFor = u; MINI.kind = hit.kind; MINI.view = hit.view; MINI.label = hit.label; MINI.q = '';
    if (hit.kind === 'youtube') {
      try { var p = (T() && T().parseYoutubeQuery) ? T().parseYoutubeQuery(u) : null; MINI.q = (p && p.kw) ? p.kw : ''; } catch (e1) {}
    }
    showMiniTab(hit.label, { kind: hit.kind, view: hit.view, q: MINI.q });
  }

  /* ══ ④-b «유튜브 실행해줘» → 100% 전체화면 · «말로 2분할(네이버+CCTV)» ══════════ */
  var YT_RUN_RE = /^(?:레키야?\s*[,，]?\s*)?(?:유튜브|유투브|youtube)\s*(?:를|좀|한\s*번)?\s*(?:실행|켜|켜줘|열어|열어줘|틀어|틀어줘|보여|보여줘|전체화면|전체\s*화면|크게|크게\s*열어|풀화면|풀\s*스크린)(?:\s*(?:줘|줘요|라|라고|주세요|해|해줘|해줘요|!!|!|\.))*$/i;
  var NV_CT_RE = /(?:네이버|naver)/i;
  var CT_RE = /(?:cctv|씨씨티비|씨씨티브이|씨티비|시티비)/i;
  var SPLIT2_RE = /(2\s*분할|이\s*분할|두\s*개|둘\s*다|둘\s*만|나란히|나눠|나누어|반반|중간\s*크기|같이\s*띄|함께\s*띄|띄워|띄워줘|보여줘|틀어)/;

  function enhanceNaverTiles() {
    $$('.tr-mm-tile[data-kind="naver"]').forEach(function (tile) {
      var host = $('.tr-mm-naver', tile);
      if (!host || host.getAttribute('data-rk816x') === '1') return;
      host.setAttribute('data-rk816x', '1');
      host.innerHTML =
        '<div class="rk816x-nv-hd"><i aria-hidden="true"></i><b>네이버 간편 검색</b></div>'
        + '<input type="search" class="rk816x-nv-q" id="rk816xNvQ" placeholder="검색어 · 장소 (예: 평택 렉카)" aria-label="네이버 간편 검색어">'
        + '<button type="button" class="rk816x-nv-go" id="rk816xNvGo">네이버에서 검색 ↗</button>'
        + '<div class="rk816x-nv-links"><a id="rk816xNvMap" target="_blank" rel="noopener" href="https://map.naver.com/p/search/">네이버 지도</a><a id="rk816xNvHome" target="_blank" rel="noopener" href="https://www.naver.com/">네이버 홈</a></div>'
        + '<p class="rk816x-nv-note">네이버는 보안 정책(X-Frame-Options)으로 앱 안 분할창에 직접 표시할 수 없어요 — 간편 검색 링크 카드로 열어요.</p>';
      var q = $('.rk816x-nv-q', host), go = $('.rk816x-nv-go', host), mp = $('.rk816x-nv-map', host) || $('.rk816x-nv-links a', host);
      var mk = function () {
        var kw = q ? clean(q.value) : '';
        var u = 'https://search.naver.com/search.naver?query=' + encodeURIComponent(kw || '렉카연대');
        if (go) go.onclick = function () { try { window.open(u, '_blank', 'noopener'); } catch (e0) {} try { window.__rk816xNvSearch = { kw: kw || '렉카연대', url: u, at: now() }; } catch (e1) {} };
        if (mp) mp.href = 'https://map.naver.com/p/search/' + encodeURIComponent(kw || '렉카연대');
      };
      mk();
      if (q) q.addEventListener('change', mk);
    });
  }
  function openNaverCctvSplit() {
    var t = T(); if (!t || !t.openMulti) return false;
    try { t.openMulti(2, ['cctv', 'naver'], {}); } catch (e0) { return false; }
    setTimeout(enhanceNaverTiles, 30);
    setTimeout(enhanceNaverTiles, 240);
    try { window.__rk816xSplit2 = { layout: ['cctv', 'naver'], at: now() }; } catch (e1) {}
    return true;
  }
  function hookHandleUserText() {
    var t = T();
    if (!t || t.__rk816xHook) return false;
    var orig = t.handleUserText;
    t.handleUserText = function (text, opts) {
      try {
        var s = clean(text);
        if (s && s.length <= 40) {
          if (YT_RUN_RE.test(s)) {
            try { if (window.__rk816lRoom && window.__rk816lRoom.end) window.__rk816lRoom.end(); } catch (e0a) {}
            try { t.openView('youtube', { query: s, raw: s }); } catch (e0b) {}   /* v837 — 검색어 없는 «유튜브보여줘»도 기본(최근 시청/최신 라이브 뉴스) 검색이 실제로 돌게 query 전달 */
            try { if (t.applyExpandViewCmd) t.applyExpandViewCmd({}, s); } catch (e0c) {}
            try { window.__rk816xYtFull = { text: s, full: true, at: now() }; } catch (e0d) {}
            return Promise.resolve('youtube-full');
          }
          if (NV_CT_RE.test(s) && CT_RE.test(s) && SPLIT2_RE.test(s) && !/(끄|꺼|닫|치워|지워)/.test(s)) {
            if (openNaverCctvSplit()) return Promise.resolve('split2:naver+cctv');
          }
          if (/(4\s*분할|4\s*채널|3\s*분할|3\s*채널|유튜브\s*(하나|한\s*개)?\s*더|멀티\s*(모니터)?\s*(열어|띄워|보여)|다중\s*화면|여러\s*개\s*띄|네\s*개\s*띄)/.test(s)) X.multiRequestUntil = now() + 9000;
        }
      } catch (eX) {}
      return orig.apply(this, arguments);
    };
    t.__rk816xHook = 1;
    return true;
  }

  /* ══ ⑥ 멀티 모니터 GPS 동기화 (지도 + 고속/국도 CCTV API 좌표 둘 다 현위치로) ══ */
  function gpsFresh() { return !!(X.gps && (now() - X.gpsAt) < 15 * 60000); }
  var gpsWaiters = [];
  function flushGpsWaiters() { var ws = gpsWaiters.slice(); gpsWaiters = []; ws.forEach(function (fn) { try { fn(); } catch (e) {} }); }
  /* CCTV 호출 전 GPS 확보 — 멀티/바로출동/CCTV 화면이면 최대 4.5초 기다려 현위치로 재작성 (v829 1.6s→4.5s) */
  function ensureGpsForCctv() {
    if (gpsFresh()) return Promise.resolve(true);
    var t = T(); var v = (t && t.state && t.state.view) || '';
    if (v !== 'multi' && v !== 'gonow' && v !== 'cctv' && v !== '') return Promise.resolve(false);
    startGpsWatch();
    return new Promise(function (resolve) {
      var done = false;
      var fin = function (ok) { if (done) return; done = true; resolve(!!ok); };
      gpsWaiters.push(function () { fin(gpsFresh()); });
      setTimeout(function () { fin(gpsFresh()); }, 4500);
    });
  }
  function applyGps(lat, lng, src) {
    lat = Number(lat); lng = Number(lng);
    if (!isFinite(lat) || !isFinite(lng)) return false;
    var prev = X.gps;
    var moved = !prev || Math.abs(prev.lat - lat) > 0.0004 || Math.abs(prev.lng - lng) > 0.0004;
    X.gps = { lat: lat, lng: lng, src: src || 'gps' }; X.gpsAt = now();
    try { window.__rk816xGps = { lat: lat, lng: lng, src: X.gps && src, at: X.gpsAt }; } catch (e0) {}
    flushGpsWaiters();
    try { if (T() && T().state) T().state.mapPos = { lat: lat, lng: lng, name: '현위치' }; } catch (e1) {}
    try { localStorage.setItem('rk_cctv_pos_v1', JSON.stringify({ lat: lat, lng: lng, name: '현위치' })); } catch (e2) {}
    if (moved && now() - X.gpsAppliedAt > 1500) {
      X.gpsAppliedAt = now(); X.gpsRenderCount++;
      try { var t = T(); if (t && t.state && t.state.view === 'multi' && t.mmRender) setTimeout(function () { try { t.mmRender(); afterMultiRender(); } catch (e3) {} }, 60); } catch (e4) {}
      /* v829 — 늦은 GPS 도착: 도로 CCTV 화면도 즉시 새 현위치로 재조회(전에는 multi 만) */
      try {
        var t2 = T();
        if (t2 && t2.state && t2.state.view === 'cctv' && t2.cctvState && !t2.cctvState.place) {
          setTimeout(function () { try { var rb = document.getElementById('cctvRefresh'); if (rb) rb.click(); } catch (e6a) {} }, 90);
        }
      } catch (e6) {}
      try { if (window.__rk829 && window.__rk829.onGps) window.__rk829.onGps(lat, lng, src || 'gps-watch'); } catch (e7) {}
      try { window.__rk816xMultiGps = { lat: lat, lng: lng, at: now(), renders: X.gpsRenderCount }; } catch (e5) {}
    }
    return true;
  }
  function startGpsWatch() {
    if (!navigator.geolocation) return false;
    try {
      navigator.geolocation.getCurrentPosition(function (p) { applyGps(p.coords.latitude, p.coords.longitude, 'gps'); }, function () {}, { enableHighAccuracy: false, timeout: 4500, maximumAge: 30000 });
    } catch (e0) {}
    if (!X.gpsWatchId) {
      try {
        X.gpsWatchId = navigator.geolocation.watchPosition(function (p) { applyGps(p.coords.latitude, p.coords.longitude, 'gps-watch'); }, function () {}, { enableHighAccuracy: false, maximumAge: 15000, timeout: 30000 });
      } catch (e1) {}
    }
    return true;
  }
  function stopGpsWatch() {
    if (X.gpsWatchId) { try { navigator.geolocation.clearWatch(X.gpsWatchId); } catch (e0) {} X.gpsWatchId = 0; }
  }
  function multiNeedsGps() {
    var t = T();
    if (!t || !t.state || t.state.view !== 'multi') return false;
    return !!$('#mmGrid .tr-mm-tile[data-kind="gonow"], #mmGrid .tr-mm-tile[data-kind="hwcctv"], #mmGrid .tr-mm-tile[data-kind="rdcctv"]');
  }
  function afterMultiRender() {
    if (!multiNeedsGps()) return;
    startGpsWatch();
    /* 국도 CCTV 1·2 — 고속처럼 자동 라이브 시도 (썸네일 정지 상태면 라이브로) */
    setTimeout(function () {
      var rd = $$('#mmGrid .tr-mm-tile[data-kind="rdcctv"]');
      rd.forEach(function (tile, i) {
        if (!tile.parentNode) return;
        if (tile.classList.contains('is-live')) return;
        var ph = $('.tr-mm-loadtx', tile);
        if (ph) return;                              /* 아직 불러오는 중이면 나중에 */
        setTimeout(function () {
          try { if (T() && T().mmGoLive && tile.parentNode && !tile.classList.contains('is-live')) T().mmGoLive(tile); } catch (e0) {}
        }, 300 + i * 500);
      });
    }, 900);
  }

  /* ── /api/cctv 캐시 폴백 + GPS 좌표 재작성 래퍼 ──
     v829 — 캐시를 «0.05° 격자 키 + road» 로 구분하고 현재 중심과 20km 이상 차이 나면 절대 재사용하지 않고 폐기한다 */
  var CCTX_KEY = 'rk816x_cctv_cache_v1';
  function cacheRead() { try { return JSON.parse(localStorage.getItem(CCTX_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function cacheWrite(o) { try { localStorage.setItem(CCTX_KEY, JSON.stringify(o)); } catch (e) {} }
  function roadKeyOf(u) { try { var p = new URL(u, location.href).searchParams; return p.get('road') || 'all'; } catch (e) { return 'all'; } }
  function gridKey829(ll) { return ll ? (Math.round(ll.lat * 20) + ',' + Math.round(ll.lng * 20)) : ''; }
  function distKm829(a, b) {
    if (!a || !b) return 1e9;
    var R = 6371, p = Math.PI / 180, dLa = (b.lat - a.lat) * p, dLn = (b.lng - a.lng) * p;
    var s = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a.lat * p) * Math.cos(b.lat * p) * Math.sin(dLn / 2) * Math.sin(dLn / 2);
    return 2 * R * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
  }
  function cacheKeyOf(u, ll) { var rk = roadKeyOf(u); return ll ? (gridKey829(ll) + '|' + rk) : (rk + '|legacy'); }
  function purgeOldRegionCache(ll) {
    var c = cacheRead(), ch = false;
    Object.keys(c).forEach(function (k) {
      var hit = c[k];
      if (!hit || !hit.items || !hit.items.length) { delete c[k]; ch = true; return; }
      if (k.indexOf('|') < 0 || k.indexOf('|legacy') >= 0 || hit.lat == null || hit.lng == null) { delete c[k]; ch = true; return; }   /* 좌표 없는 옛 캐시 폐기 */
      if (ll && distKm829({ lat: Number(hit.lat), lng: Number(hit.lng) }, ll) > 20) { delete c[k]; ch = true; }   /* 20km↑ 다른 지역 폐기 */
    });
    if (ch) cacheWrite(c);
  }
  function saveCctvCache(u, j, ll) {
    if (!j || !j.ok || !Array.isArray(j.items) || !j.items.length) return;
    if (!ll || !isFinite(ll.lat) || !isFinite(ll.lng)) return;   /* 좌표 없는 캐시는 저장하지 않는다 */
    purgeOldRegionCache(ll);
    var c = cacheRead(); c[cacheKeyOf(u, ll)] = { at: now(), items: j.items.slice(0, 24), lat: Number(ll.lat), lng: Number(ll.lng), grid: gridKey829(ll), road: roadKeyOf(u) }; cacheWrite(c);
  }
  function readCctvCache(u, ll) {
    if (!ll || !isFinite(ll.lat) || !isFinite(ll.lng)) return null;
    purgeOldRegionCache(ll);
    var c = cacheRead(); var hit = c[cacheKeyOf(u, ll)] || null;   /* 같은 격자·같은 road 만 */
    if (!hit || !hit.items || !hit.items.length) return null;
    if (hit.lat == null || hit.lng == null) return null;
    if (distKm829({ lat: Number(hit.lat), lng: Number(hit.lng) }, ll) > 20) return null;
    return hit;
  }
  function jsonResp(obj, extra) {
    var h = Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, extra || {});
    try { return new Response(JSON.stringify(obj), { status: 200, headers: h }); }
    catch (e) { return null; }
  }
  function installFetchWrap() {
    if (window.fetch.__rk816x) return;
    var of = window.fetch.bind(window);
    var wrapped = function (input, init) {
      var url = (typeof input === 'string') ? input : ((input && input.url) || '');
      if (url.indexOf('/api/cctv?') < 0) return of(input, init);
      return ensureGpsForCctv().then(function () { return doCctvFetch(of, input, init, url); });
    };
    var doCctvFetch = function (of, input, init, url) {
      var u2 = url, rewritten = false, qLat = null, qLng = null;
      try {
        var U = new URL(url, location.href);
        var oLat = parseFloat(U.searchParams.get('lat')), oLng = parseFloat(U.searchParams.get('lng'));
        qLat = oLat; qLng = oLng;
        /* v829 — 검색(kw)·지역 부근(4+1 검색) 요청은 현위치 GPS로 덮지 않는다 */
        var isSearchKw = !!U.searchParams.get('kw');
        var Cpt = (window.rkCctv && window.rkCctv.point) || null;
        var isPlaceSearch = !!(Cpt && Cpt.lat != null && !Cpt.fallback && /부근|검색|지도/.test(String(Cpt.label || '')));
        if (gpsFresh() && !isSearchKw && !isPlaceSearch) {
          var v = (T() && T().state && T().state.view) || '';
          if (v === 'multi' || v === 'gonow' || v === 'cctv' || v === '') {
            if (isFinite(oLat) && isFinite(oLng) && (Math.abs(oLat - X.gps.lat) > 0.0005 || Math.abs(oLng - X.gps.lng) > 0.0005)) {
              U.searchParams.set('lat', X.gps.lat.toFixed(5));
              U.searchParams.set('lng', X.gps.lng.toFixed(5));
              u2 = U.toString(); rewritten = true;
              qLat = X.gps.lat; qLng = X.gps.lng;
            }
          }
        }
        try { X.cctvReqs.push({ url: url.slice(0, 160), lat: qLat, lng: qLng, rewritten: rewritten, toLat: qLat, toLng: qLng, at: now() }); if (X.cctvReqs.length > 16) X.cctvReqs.shift(); } catch (eR) {}
      } catch (eU) {}
      var inp2 = (u2 !== url) ? u2 : input;
      var ll = (isFinite(qLat) && isFinite(qLng) && qLat && qLng) ? { lat: Number(qLat), lng: Number(qLng) } : null;
      var fallback = function (reason) {
        var hit = readCctvCache(url, ll);   /* v829 — 같은 권역(≤20km) 캐시만 */
        if (hit) {
          X.cctvFallback = { at: now(), reason: reason || 'fail', road: roadKeyOf(url), n: hit.items.length, cachedAt: hit.at, lat: hit.lat, lng: hit.lng };
          try { window.__rk816xCctvFallback = X.cctvFallback; } catch (eF) {}
          noteItsDelay('현재 위치 기준 도로공사 서버 응답 지연 — 같은 권역 마지막 정상 목록 표시 중');
          var out = { ok: true, items: hit.items, cached: true, stale: true, rk816x: 'cache-fallback', xlat: hit.lat, xlng: hit.lng };
          return jsonResp(out);
        }
        return null;
      };
      return of(inp2, init).then(function (resp) {
        if (!resp.ok) { var fb = fallback('http_' + resp.status); if (fb) return fb; return resp; }
        return resp.clone().json().then(function (j) {
          if (j && j.ok && Array.isArray(j.items) && j.items.length) { saveCctvCache(url, j, ll); X.itsPending = ''; return resp; }
          var fb2 = fallback('empty');
          if (fb2) return fb2;
          return resp;
        }).catch(function () { return resp; });
      }).catch(function (e) {
        var fb3 = fallback('network');
        if (fb3) return fb3;
        throw e;
      });
    };
    wrapped.__rk816x = 1;
    window.fetch = wrapped;
  }
  /* ITS 지연 안내 — 멀티 타일에 «외부 도로공사 서버 일시 지연 중» 배지 */
  function noteItsDelay(msg) {
    var grid = id('mmGrid');
    msg = msg || '외부 도로공사 서버 일시 지연 중 — 마지막 정상 목록으로 표시';
    X.itsPending = msg;
    if (!grid) return;
    var tiles = $$('.tr-mm-tile[data-kind="hwcctv"], .tr-mm-tile[data-kind="rdcctv"], .tr-mm-tile[data-kind="cctv"]', grid);
    if (!tiles.length) return;
    tiles.forEach(function (tile) {
      if ($('.rk816x-its-note', tile)) return;
      var n = document.createElement('span');
      n.className = 'rk816x-its-note';
      n.setAttribute('role', 'status');
      n.textContent = msg || '외부 도로공사 서버 일시 지연 중 — 마지막 정상 목록으로 표시';
      tile.appendChild(n);
    });
    try { window.__rk816xItsNote = { at: now(), msg: msg || '외부 도로공사 서버 일시 지연 중 — 마지막 정상 목록으로 표시' }; } catch (e0) {}
  }

  /* ══ 채팅 버블 관찰 — 마지막 답변(실패 감지) + 사용자 말(다중 화면 요청) ═══════════ */
  var seen = (typeof WeakSet !== 'undefined') ? new WeakSet() : null;
  function watchBubbles() {
    var box = id('bubbles'); if (!box || box.__rk816xW) return;
    box.__rk816xW = 1;
    var scan = function () {
      try {
        $$('.tr-msg .tr-bub', box).forEach(function (b) {
          if (seen && seen.has(b)) return;
          if (seen) seen.add(b);
          if (b.hasAttribute('data-rk816x-old')) return;
          var tx = clean(b.textContent);
          if (!$('.tr-bub', b)) { /* noop */ }
          var isAi = !!(b.closest && b.closest('.tr-msg.ai'));
          if (isAi) {
            X.lastReply = tx; X.lastReplyAt = now();
            if (/(못\s*찾|찾지\s*못|불러오지\s*못|불러올\s*수\s*없|연결이?\s*안|실패|오류|지연\s*중|타임아웃)/.test(tx)) X.failUntil = now() + 5000;
          }
        });
      } catch (e0) {}
    };
    try {
      $$('.tr-msg .tr-bub', box).forEach(function (b) { b.setAttribute('data-rk816x-old', '1'); if (seen) seen.add(b); });
      new MutationObserver(function () { setTimeout(scan, 60); }).observe(box, { childList: true, subtree: true });
    } catch (e1) {}
  }

  /* ══ ⑩ «동영상 렉카 장터» 오픈 예정 가벼운 틀 ══════════════════════════════════ */
  var MKT_CATS = ['견인차·특장', '크레인·붐', '부품·유압', '공구·용품', '구해요'];
  var MKT_ITEMS = [
    { cat: '견인차·특장', ico: '🚛', name: '25톤 윙바디 견인차 매물', sub: '2019년식 · 40만km · 특장 양호', won: '협의', vid: '한 바퀴 360°' },
    { cat: '견인차·특장', ico: '🚚', name: '5톤 카고 윈치 견인차', sub: '2021년식 · 12만km · 윈치 신품', won: '협의', vid: '한 바퀴 360°' },
    { cat: '크레인·붐', ico: '🏗️', name: '카고크레인 4.5m 붐', sub: '장비 상태 좋음 · 영상 확인', won: '협의', vid: '한 바퀴 360°' },
    { cat: '부품·유압', ico: '⚙️', name: '윙바디 유압 실린더 (중고)', sub: '5톤용 · 누유 없음', won: '협의', vid: '동작 영상' },
    { cat: '공구·용품', ico: '🧰', name: '전동 윈치 · 체인블록 세트', sub: '현장 출동용 공구 일체', won: '협의', vid: '사용 영상' },
    { cat: '구해요', ico: '🙋', name: '포터 윈치 견인차 구해요', sub: '경기 화성·안산 · 예산 협의', won: '구해요', vid: '요청' }
  ];
  function mktHtml() {
    var cats = MKT_CATS.map(function (c, i) { return '<button type="button" class="mkt-cat' + (i === 0 ? ' on' : '') + '" data-mktcat="' + c + '">' + c + '</button>'; }).join('');
    var items = MKT_ITEMS.map(function (it) {
      return '<div class="mkt-item" data-mktcat="' + it.cat + '" data-mktname="' + it.name + '">'
        + '<div class="mkt-thumb">' + it.ico + '<em>' + it.cat + '</em><span class="mkt-play">▶ ' + it.vid + '</span></div>'
        + '<div class="mkt-tx"><b>' + it.name + '</b><span>' + it.sub + '</span><span class="mkt-won">가격 ' + it.won + '</span></div>'
        + '</div>';
    }).join('');
    return ''
      + '<div class="mkt-hd"><button type="button" class="mkt-back" id="rk816xMktBack" aria-label="동영상 렉카 장터 닫기">‹</button><b>동영상 렉카 장터</b><span class="mkt-soon">오픈 예정</span></div>'
      + '<div class="mkt-body">'
      +   '<div class="mkt-hero"><span class="mkt-hero-tag">🎬 영상으로 사고 팔고 · 오픈 예정 틀</span><b>동영상 렉카 장터</b><p>견인차·특장, 크레인·붐, 부품·유압, 공구·용품을 <b>한 바퀴 360° 영상과</b> 함께 사고팔아요. 키워드로 검색하면 매물 + 연관 영상이 함께 나와요.</p></div>'
      +   '<div class="mkt-search"><input type="search" id="rk816xMktQ" placeholder="예) 윙바디 · 윈치 · 유압 실린더" aria-label="동영상 렉카 장터 키워드 검색"><button type="button" id="rk816xMktGo">검색</button></div>'
      +   '<div class="mkt-cats" role="tablist" aria-label="동영상 렉카 장터 카테고리">' + cats + '</div>'
      +   '<div class="mkt-sec"><b>매물</b><span id="rk816xMktCnt">' + MKT_ITEMS.length + '건 · 매물 + 연관 영상</span></div>'
      +   '<div class="mkt-items" id="rk816xMktItems">' + items + '</div>'
      +   '<div class="mkt-empty" id="rk816xMktEmpty">검색 결과가 없어요 — 다른 키워드로 찾아보세요.</div>'
      +   '<div class="mkt-360"><div class="mkt-360-art">🔄</div><div><b>한 바퀴 360° 영상 + 핀치 확대</b><span>실물을 한 바퀴 돌려 찍은 영상을 손가락으로 핀치 확대해 흠집·상태까지 확인해요.</span></div></div>'
      +   '<div class="mkt-doc"><div class="mkt-doc-art">📄</div><div><b>등록증 사진 첨부 (개인정보 가림 안내)</b><span>차량등록증·사업자등록증은 사진으로 첨부해요. 주민번호·주소·연락처 등 개인정보는 가리고 올려 주세요.</span></div></div>'
      +   '<p class="mkt-note"><b>직거래 안내</b> — 렉카연대는 매물 정보를 중개하지 않으며 거래 당사자 간 직거래의 책임은 당사자에게 있어요. 사기·불량 매물은 신고 버튼으로 알려 주세요. 이 화면은 <b>오픈 예정 가벼운 틀</b>이에요.</p>'
      + '</div>';
  }
  function filterMkt() {
    var panel = id('rk816xMkt'); if (!panel) return;
    var q = clean((id('rk816xMktQ') || {}).value || '').toLowerCase();
    var onCat = ($('.mkt-cat.on', panel) || {}).getAttribute ? $('.mkt-cat.on', panel).getAttribute('data-mktcat') : '';
    var n = 0;
    $$('.mkt-item', panel).forEach(function (el) {
      var name = (el.getAttribute('data-mktname') || '').toLowerCase();
      var cat = el.getAttribute('data-mktcat') || '';
      var okCat = !onCat || cat === onCat;
      var okQ = !q || name.indexOf(q) >= 0 || cat.toLowerCase().indexOf(q) >= 0;
      var show = q ? okQ : okCat;
      el.style.display = show ? '' : 'none';
      if (show) n++;
    });
    var cnt = id('rk816xMktCnt'), emp = id('rk816xMktEmpty');
    if (cnt) cnt.textContent = n + '건 · 매물 + 연관 영상';
    if (emp) emp.classList.toggle('is-on', n === 0);
    try { window.__rk816xMarketFilter = { q: q, cat: onCat, n: n, at: now() }; } catch (e0) {}
  }
  function ensureMarket() {
    var el = id('rk816xMkt');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'rk816xMkt'; el.className = 'mkt-root';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '동영상 렉카 장터 — 오픈 예정');
    el.innerHTML = mktHtml();
    document.body.appendChild(el);
    $('.mkt-back', el).addEventListener('click', function (e) { e.preventDefault(); closeMarket(); });
    $('.mkt-cats', el).addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('.mkt-cat') : null; if (!b) return;
      $$('.mkt-cat', el).forEach(function (x) { x.classList.toggle('on', x === b); });
      var q = id('rk816xMktQ'); if (q) q.value = '';
      filterMkt();
    });
    var go = id('rk816xMktGo'), qi = id('rk816xMktQ');
    if (go) go.addEventListener('click', function (e) { e.preventDefault(); filterMkt(); });
    if (qi) qi.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); filterMkt(); } });
    if (qi) qi.addEventListener('input', function () { /* 입력 중엔 필터 안 함 — 검색 버튼/Enter */ });
    return el;
  }
  function openMarket() {
    var el = ensureMarket();
    el.classList.add('is-on');
    html.classList.add('rk816x-mkt-on');
    filterMkt();
    try { if (window.rkHistPushFn) window.rkHistPushFn('rk816x-market', function () { closeMarket(); }); } catch (e0) {}
    try { window.__rk816xMarket = { open: true, at: now() }; } catch (e1) {}
    return true;
  }
  function closeMarket() {
    var el = id('rk816xMkt');
    if (el) el.classList.remove('is-on');
    html.classList.remove('rk816x-mkt-on');
    try { window.__rk816xMarket = { open: false, at: now() }; } catch (e0) {}
    return true;
  }
  try { window.rk816xMarketOpen = openMarket; } catch (e0) {}

  /* ══ 부팅 · 틱 ═════════════════════════════════════════════════════════════════ */
  var lastView = '';
  function tick() {
    try { autoLedTheme(); } catch (e0) {}
    try { cueLoading(); } catch (e1) {}
    try { autoMiniTab(); } catch (e2) {}
    try {
      var t = T(); var v = t && t.state ? t.state.view : '';
      if (v !== lastView) {
        var prev = lastView; lastView = v;
        if (v === 'multi') { startGpsWatch(); setTimeout(function () { try { afterMultiRender(); enhanceNaverTiles(); } catch (eA) {} }, 120); }
        else if (v === 'cctv' || v === 'gonow' || v === '') startGpsWatch();   /* v829 — 도로 CCTV·바로출동에서도 현위치 감시 */
        else stopGpsWatch();
        try { window.__rk816xViewLog = (window.__rk816xViewLog || []).concat([{ from: prev, to: v, at: now() }]).slice(-10); } catch (eV) {}
      }
      if (v === 'multi' || v === 'cctv' || v === 'gonow') {
        if (!gpsFresh() && (now() - X.gpsAppliedAt > 3000)) startGpsWatch();
      }
      if (v === 'multi') {
        if (X.itsPending) { try { noteItsDelay(X.itsPending); } catch (eIt) {} }
        $$('.tr-mm-tile[data-kind="naver"] .tr-mm-naver').forEach(function (h) { if (!h.getAttribute('data-rk816x')) enhanceNaverTiles(); });
      }
    } catch (e3) {}
  }
  function init() {
    try { watchLoading(); } catch (e0) {}
    try { hookHandleUserText(); } catch (e1) {}
    try { installFetchWrap(); } catch (e2) {}
    try { watchBubbles(); } catch (e3) {}
    try { ensureMiniTab(); } catch (e4) {}
    try { if (T() && T().state && T().state.view === 'multi') { startGpsWatch(); afterMultiRender(); } } catch (e5) {}
    tick();
    setInterval(tick, 240);
    window.addEventListener('load', function () { try { watchLoading(); hookHandleUserText(); tick(); } catch (e0) {} });
  }
  window.__rk816x = {
    ver: V,
    setLedTheme: function (name) { X.ledManualUntil = now() + 2500; setLedTheme(name, 'manual'); },
    clearLedManual: function () { X.ledManualUntil = 0; autoLedTheme(); },
    showMiniTab: showMiniTab, hideMiniTab: hideMiniTab, openMiniFull: openMiniFull,
    openMarket: openMarket, closeMarket: closeMarket, filterMkt: filterMkt,
    enhanceNaverTiles: enhanceNaverTiles, openNaverCctvSplit: openNaverCctvSplit,
    applyGps: applyGps, startGpsWatch: startGpsWatch,
    state: function () {
      return {
        ver: V, ledTheme: X.ledTheme, loading: X.loading, loadingCue: X.loadingCue, failUntil: X.failUntil,
        gps: X.gps, gpsAt: X.gpsAt, gpsRenderCount: X.gpsRenderCount,
        cctvReqs: X.cctvReqs.slice(), cctvFallback: X.cctvFallback,
        mini: window.__rk816xMini || null, ytFull: window.__rk816xYtFull || null, split2: window.__rk816xSplit2 || null,
        market: window.__rk816xMarket || null, ledLog: (window.__rk816xLedLog || []).slice(-6)
      };
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
