/* ══════════════════════════════════════════════════════════════════════════════
   rk-v829.js — 56차 미리보기 보조 레이어 (로컬 전용 · 배포 보류 · 커밋/푸시 금지 · worker.js 무수정)
   테스터 제보 "수원인데 CCTV가 다른 지역으로 나옴" 3원인 근본 수정
     ① 위치: 권한이 prompt 여도 실제로 현위치를 묻고(6초·maximumAge 60초), 거부/실패 시
        안산 부곡동(37.3345,126.8636) 고정 좌표로 조회·저장하지 않고
        «위치 확인 필요 · [현위치 허용/재시도] · 지역 검색» 안내만 정직하게 표시
     ② 캐시 격리: /api/cctv 요청 좌표를 0.05° 격자 키로 구분 · 현재 중심과 20km 이상 차이 나면
        이전 지역 목록(rk816x_cctv_cache_v1 · rk_cctv_last_doc_v1)은 절대 재사용하지 않고 폐기
        (늦게 잡힌 GPS → 도로 CCTV · 4+1 · 멀티 전 화면 즉시 재조회)
     ③ 정직 표시/타임아웃: /api/cctv 25초 · 실패/지연 시 다른 지역 목록을 가짜 정상으로 보여 주지 않고
        «현재 위치 기준 CCTV 서버 응답 지연 — 잠시 후 [다시 시도]» 표시
     ④ 헤더 명확화: «수원 인근 도로 CCTV (가까운 순) · N곳» (인접 시/군 포함 안내)
   검증용 API: window.__rk829.pos · geo · region · reqLog() · lastOutcome() · flags() · askGeo() · state()
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk829) return;
  var VERSION = '829';
  var DEFAULT_LOC = { lat: 37.3345, lng: 126.8636 };
  var K_POS = 'rk_cctv_pos_v1', K_LASTPOS = 'rk_cctv_lastpos_v1', K_LASTDOC = 'rk_cctv_last_doc_v1', K_XCACHE = 'rk816x_cctv_cache_v1';
  var W_FLEET = 'https://rekka-fleet.mokis6440.workers.dev';
  var MM_NOTE_ORIG = '';

  var V = {
    pos: null, geoState: 'idle', perm: 'unknown', geoErr: 0, geoAt: 0, geoAskAt: 0, geoAskCnt: 0, geoPromise: null,
    region: '', regionFor: '', regionAt: 0,
    reqLog: [], lastOutcome: null, lastOkAt: 0, lastDelayAt: 0, lastStaleAt: 0, lastNeedLocAt: 0,
    autoRefreshAt: 0, reloadTimer: 0, startedAt: 0
  };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function qs(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function now() { return Date.now(); }
  function safeParse(s) { try { return JSON.parse(s || 'null'); } catch (e) { return null; } }

  function distKm(a, b) {
    if (!a || !b || !isFinite(a.lat) || !isFinite(a.lng) || !isFinite(b.lat) || !isFinite(b.lng)) return 1e9;
    var R = 6371, p = Math.PI / 180, dLa = (b.lat - a.lat) * p, dLn = (b.lng - a.lng) * p;
    var s = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a.lat * p) * Math.cos(b.lat * p) * Math.sin(dLn / 2) * Math.sin(dLn / 2);
    return 2 * R * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
  }
  function isDefaultLL(lat, lng) {
    return isFinite(lat) && isFinite(lng) && Math.abs(Number(lat) - DEFAULT_LOC.lat) < 0.001 && Math.abs(Number(lng) - DEFAULT_LOC.lng) < 0.001;
  }
  function gridKey(lat, lng) { return Math.round(Number(lat) * 20) + ',' + Math.round(Number(lng) * 20); }   /* 0.05° 격자 */

  function synth(obj, status) {
    try {
      return new Response(JSON.stringify(obj), { status: status || 200, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
    } catch (e) { return null; }
  }

  /* ── 저장소·앱 상태에 확인된 «실제» 현위치 반영 ─────────────────────────── */
  function writeStores(p) {
    try { localStorage.setItem(K_POS, JSON.stringify({ lat: p.lat, lng: p.lng, name: '현위치' })); } catch (e0) {}
    try { localStorage.setItem(K_LASTPOS, JSON.stringify({ lat: p.lat, lng: p.lng, label: '현위치', at: now() })); } catch (e1) {}
    try { localStorage.setItem('rk-loc-lat', String(p.lat)); localStorage.setItem('rk-loc-lng', String(p.lng)); } catch (e2) {}
    try { if (window.__talk && window.__talk.state) window.__talk.state.mapPos = { lat: p.lat, lng: p.lng, name: '현위치' }; } catch (e3) {}
    try { if (window.__talk && window.__talk.cctvState) window.__talk.cctvState.lastPos = { lat: p.lat, lng: p.lng, name: '현위치' }; } catch (e4) {}
  }

  /* ── 다른 권역·좌표 없는 옛 캐시 폐기 ─────────────────────────────────── */
  function purgeLegacyCaches(force) {
    try {
      var rp = safeParse(localStorage.getItem(K_POS));
      if (rp && isDefaultLL(rp.lat, rp.lng) && !/현위치|내 위치|현재 위치/.test(String(rp.name || ''))) localStorage.removeItem(K_POS);
      var lj = safeParse(localStorage.getItem(K_LASTPOS));
      if (lj && isDefaultLL(lj.lat, lj.lng)) localStorage.removeItem(K_LASTPOS);
      var dj = safeParse(localStorage.getItem(K_LASTDOC));
      if (dj) {
        if (!dj._pos || !isFinite(dj._pos.lat) || !isFinite(dj._pos.lng)) localStorage.removeItem(K_LASTDOC);
        else if (V.pos && distKm(dj._pos, V.pos) > 20) localStorage.removeItem(K_LASTDOC);
        else if (force && !V.pos) localStorage.removeItem(K_LASTDOC);
      }
      var x = safeParse(localStorage.getItem(K_XCACHE));
      if (x && typeof x === 'object') {
        var ch = false;
        Object.keys(x).forEach(function (k) {
          var hit = x[k];
          if (!hit || !hit.items || !hit.items.length || hit.lat == null || hit.lng == null || !V.pos || distKm({ lat: Number(hit.lat), lng: Number(hit.lng) }, V.pos) > 20) { delete x[k]; ch = true; }
        });
        if (ch) { if (Object.keys(x).length) localStorage.setItem(K_XCACHE, JSON.stringify(x)); else localStorage.removeItem(K_XCACHE); }
      }
      var la = parseFloat(localStorage.getItem('rk-loc-lat') || ''), ln = parseFloat(localStorage.getItem('rk-loc-lng') || '');
      if (isFinite(la) && isFinite(ln) && isDefaultLL(la, ln) && !V.pos) { localStorage.removeItem('rk-loc-lat'); localStorage.removeItem('rk-loc-lng'); }
    } catch (e) {}
  }
  function clearTalkLastGood() {
    try { if (window.__talk && window.__talk.cctvState) window.__talk.cctvState.lastGood = null; } catch (e0) {}
    try { localStorage.removeItem(K_LASTDOC); } catch (e1) {}
    purgeLegacyCaches(true);
  }

  /* ── 현위치 묻기: prompt 여도 실제 getCurrentPosition 호출 ─────────────── */
  function setGeoFail(kind, code) {
    V.geoState = kind || 'unavailable'; V.geoErr = code || 0; V.geoAt = now();
    if (!V.pos) V.lastNeedLocAt = now();
    /* 자기학습 후보: 좌표·주소는 남기지 않고 실패 종류만 기록한다. 승인 전에는 동작을 바꾸지 않는다. */
    try {
      if (window.RkCommandRouter && window.RkCommandRouter.recordLearningEvent) {
        var type = kind === 'denied' ? 'geo-denied' : 'geo-stale-or-weak';
        var text = kind === 'denied' ? 'CCTV 위치 권한 거부' : 'CCTV 위치 확인 실패';
        window.RkCommandRouter.recordLearningEvent(type, text, { expected: { id: 'location' }, regression: { input: '위치 권한 거부했어', expected: { id: 'location' } } });
      }
    } catch (eLearn) {}
  }
  function askGeo(fresh) {
    if (V.geoPromise) return V.geoPromise;
    if (!navigator.geolocation) { setGeoFail('unavailable', 0); return Promise.resolve(null); }
    V.geoState = 'asking'; V.geoAskAt = now(); V.geoAskCnt++;
    var p = new Promise(function (resolve) {
      var done = false;
      function fin(pos) { if (done) return; done = true; V.geoPromise = null; resolve(pos || null); }
      function fail(kind, code) { setGeoFail(kind, code); fin(null); }
      try {
        var opts = fresh ? { enableHighAccuracy: true, timeout: 6000, maximumAge: 0 }
                         : { enableHighAccuracy: false, timeout: 6000, maximumAge: 60000 };
        navigator.geolocation.getCurrentPosition(function (pos) {
          var lat = Number(pos.coords.latitude), lng = Number(pos.coords.longitude);
          if (!isFinite(lat) || !isFinite(lng) || !lat || !lng) { fail('unavailable', 0); return; }
          onGeoSuccess(lat, lng, 'v829');
          fin(V.pos);
        }, function (err) {
          var code = (err && err.code) || 0;
          fail(code === 1 ? 'denied' : (code === 3 ? 'timeout' : 'unavailable'), code);
        }, opts);
        setTimeout(function () { if (!done) fail('timeout', 3); }, 7000);
      } catch (e) { fail('unavailable', 0); }
    });
    V.geoPromise = p;
    return p;
  }
  function ensureGeo() {
    if (V.pos) return Promise.resolve(V.pos);
    if (V.geoPromise) return V.geoPromise;
    return new Promise(function (resolve) {
      try {
        if (navigator.permissions && navigator.permissions.query) {
          navigator.permissions.query({ name: 'geolocation' }).then(function (st) {
            V.perm = (st && st.state) || 'unknown';
            if (V.perm === 'denied') { setGeoFail('denied', 1); resolve(null); return; }
            resolve(askGeo(false));
          }).catch(function () { resolve(askGeo(false)); });
        } else resolve(askGeo(false));
      } catch (e) { resolve(askGeo(false)); }
    });
  }

  /* ── 역지오코딩: 권역 짧은 이름(수원·안산·화성 …) ───────────────────────── */
  function shortRegionOf(name) {
    var s = clean(name);
    if (!s) return '';
    var m = s.match(/([가-힣]{2,5}?(?:시|군))/);
    if (m) return m[1].replace(/(시|군)$/, '');
    return s.replace(/\s*(특별시|광역시|특별자치시|도)$/, '').replace(/(시|군|구)$/, '').trim() || s;
  }
  function regionFromNominatim(j) {
    if (!j) return '';
    var a = j.address || {};
    var cands = [a.city, a.county, a.town, a.municipality, a.city_district, a.borough, a.village, String(j.display_name || '')];
    for (var i = 0; i < cands.length; i++) {
      var r = shortRegionOf(cands[i]);
      if (r && r.length >= 2) return r;
    }
    return '';
  }
  function regionFromFleet(j) {
    if (!j) return '';
    var all = [j.gu, j.city, j.name, j.addr, j.address].filter(Boolean).join(' ');
    return shortRegionOf(all);
  }
  function requestRegion(p) {
    var key = gridKey(p.lat, p.lng);
    if (V.region && V.regionFor === key) return;
    V.regionFor = key;
    var done = false;
    function apply(r) {
      if (done || !r) return false;
      done = true;
      if (V.regionFor === key) { V.region = r; V.regionAt = now(); }
      return true;
    }
    /* ① 렉카 fleet 실지도 주소 API(빠름) → ② Nominatim reverse(공개) */
    var pFleet = Promise.resolve().then(function () {
      if (typeof fetch !== 'function') return null;
      var u = W_FLEET + '/api/geo/where?lat=' + Number(p.lat).toFixed(5) + '&lng=' + Number(p.lng).toFixed(5);
      return fetch(u, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        if (apply(regionFromFleet(j))) return true;
        return false;
      }).catch(function () { return false; });
    });
    pFleet.then(function (ok) {
      if (ok || done) return;
      var u2 = 'https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=ko&zoom=14&addressdetails=1&lat=' + Number(p.lat).toFixed(5) + '&lon=' + Number(p.lng).toFixed(5);
      return fetch(u2, { headers: { 'Accept': 'application/json' }, cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        apply(regionFromNominatim(j));
      }).catch(function () {});
    }).catch(function () {});
  }

  /* ── 현위치 성공 처리 ──────────────────────────────────────────────────── */
  function onGeoSuccess(lat, lng, src) {
    lat = Number(lat); lng = Number(lng);
    if (!isFinite(lat) || !isFinite(lng) || !lat || !lng) return;
    var prev = V.pos;
    var moved = !prev || distKm(prev, { lat: lat, lng: lng }) > 0.3;
    var farMove = !!prev && distKm(prev, { lat: lat, lng: lng }) > 20;
    V.pos = { lat: lat, lng: lng, at: now(), src: src || 'gps' };
    V.geoState = 'ok'; V.geoErr = 0; V.geoAt = now(); V.lastNeedLocAt = 0;
    writeStores(V.pos);
    if (farMove) clearTalkLastGood(); else purgeLegacyCaches(true);
    if (moved) {
      requestRegion(V.pos);
    }
    if (src !== 'v816x' && window.__rk816x && window.__rk816x.applyGps) {
      try { window.__rk816x.applyGps(lat, lng, 'v829'); } catch (e0) {}
    }
    if (moved) scheduleReload('gps:' + (src || ''));
  }
  function onGps(lat, lng, src) {
    var s = String(src || '');
    if (s === 'v829') return;   /* applyGps 되울림 방지 */
    var from816x = (s === 'gps' || s === 'gps-watch');
    onGeoSuccess(lat, lng, from816x ? 'v816x' : (s || 'gps'));
  }
  function onGeoFail(kind, code) {
    if (V.pos) return;   /* 이미 확인된 현위치는 유지 */
    setGeoFail(kind || 'unavailable', code || 0);
  }

  /* ── 늦은 GPS 도착·이동 시 전 화면 재조회 ──────────────────────────────── */
  function scheduleReload(reason) {
    if (V.reloadTimer) clearTimeout(V.reloadTimer);
    V.reloadTimer = setTimeout(function () { V.reloadTimer = 0; reloadForPos(reason); }, 180);
  }
  function reloadForPos(reason) {
    var st = (window.__talk && window.__talk.state) || {};
    var view = st.view || '';
    if (view === 'cctv' && window.__talk && window.__talk.cctvState && !window.__talk.cctvState.place) {
      V.autoRefreshAt = now();
      try { var b = id('cctvRefresh'); if (b) b.click(); } catch (e0) {}
    }
    var sh = id('cctv-sheet');
    if (sh && !sh.hidden && window.rkCctv) {
      var C = window.rkCctv;
      var lb = String((C.point && C.point.label) || '');
      var mine = !C.point || C.point.fallback || C.point.lat == null || /^(현위치|현재\s*위치|내\s*위치)$/.test(lb.trim());
      if (mine && V.pos) {
        C.point = { lat: V.pos.lat, lng: V.pos.lng, label: '현위치', fresh: 1 };
        try { if (window.rkCctvBlank) window.rkCctvBlank(false); } catch (e1) {}
        try { if (window.rkCctvPaint) window.rkCctvPaint(); } catch (e2) {}
        try { if (window.rkCctvListNote) window.rkCctvListNote('현위치 기준으로 가까운 CCTV를 찾는 중…'); } catch (e3) {}
        try { if (window.rkCctvLoad) window.rkCctvLoad({ restart: true, geoTried: 1 }); } catch (e4) {}
        V.lastDelayAt = 0;
      }
    }
  }

  /* ── /api/cctv 요청 래퍼: 좌표 격리 · 부곡동 고정 차단 · 정직 지연 ──────── */
  function parseCctvUrl(u) {
    try {
      var U = new URL(u, location.href);
      if (U.pathname.slice(-9) !== '/api/cctv') return null;
      var la = parseFloat(U.searchParams.get('lat')), ln = parseFloat(U.searchParams.get('lng'));
      return { U: U, lat: la, lng: ln, kw: U.searchParams.get('kw') || '', road: U.searchParams.get('road') || '' };
    } catch (e) { return null; }
  }
  function isExplicitPlace(info) {
    if (info.kw) return true;
    try {
      var C = window.rkCctv;
      if (C && C.point && C.point.lat != null && !C.point.fallback) {
        var lb = String(C.point.label || '');
        if (/부근|검색|지도/.test(lb)) return true;   /* 4+1 지역 검색 결과 */
      }
    } catch (e) {}
    return false;
  }
  function installFetch() {
    if (window.fetch && window.fetch.__rk829) return;
    var prev = window.fetch.bind(window);
    var wrapped = function (input, init) {
      var url = (typeof input === 'string') ? input : ((input && input.url) || '');
      var info = parseCctvUrl(url);
      if (!info) return prev(input, init);
      var orig = (isFinite(info.lat) && isFinite(info.lng) && info.lat && info.lng) ? { lat: info.lat, lng: info.lng } : null;
      var explicit = isExplicitPlace(info);
      var meta = { url: url.slice(0, 170), lat: info.lat, lng: info.lng, kw: info.kw, road: info.road, explicit: explicit, at: now(), mode: explicit ? 'explicit' : 'mine' };
      V.reqLog.push(meta); if (V.reqLog.length > 40) V.reqLog.shift(); V.lastOutcome = meta;
      if (explicit) {
        return prev(input, init).then(function (resp) {
          try {
            if (resp && resp.ok) resp.clone().json().then(function (j) {
              if (j && j.ok && j.items && j.items.length) { meta.outcome = 'ok'; meta.n = j.items.length; V.lastOkAt = now(); }
              else if (j && j.upstream) { meta.outcome = 'delay'; V.lastDelayAt = now(); }
            }).catch(function () {});
          } catch (e) {}
          return resp;
        }).catch(function (e) { meta.outcome = 'network'; V.lastDelayAt = now(); throw e; });
      }
      return ensureGeo().then(function (pos) {
        if (!pos) {
          clearTalkLastGood();
          V.lastNeedLocAt = now();
          meta.mode = 'needLoc'; meta.outcome = 'blocked'; meta.blocked = true;
          return synth({ ok: false, items: [], needLoc: true, rk829: 'need-loc' });
        }
        var ll = { lat: Number(pos.lat), lng: Number(pos.lng) };
        var use = orig, rewritten = false;
        if (!orig || isDefaultLL(orig.lat, orig.lng) || distKm(orig, ll) > 20) {
          use = ll; rewritten = true;
          info.U.searchParams.set('lat', ll.lat.toFixed(5));
          info.U.searchParams.set('lng', ll.lng.toFixed(5));
        }
        meta.lat = use.lat; meta.lng = use.lng; meta.rewritten = rewritten;
        var inp2 = rewritten ? info.U.toString() : input;
        return prev(inp2, init).then(function (resp) {
          if (!resp) return resp;
          var ct = '';
          try { ct = resp.headers.get('content-type') || ''; } catch (eCt) {}
          if (ct.indexOf('json') < 0) { meta.outcome = 'nonjson'; return resp; }
          return resp.clone().json().then(function (j) {
            if (j && j.rk816x === 'cache-fallback') {
              var cll = (j.xlat != null && j.xlng != null) ? { lat: Number(j.xlat), lng: Number(j.xlng) } : null;
              if (cll && gridKey(cll.lat, cll.lng) === gridKey(use.lat, use.lng) && distKm(cll, use) <= 20) {
                meta.outcome = 'stale-same'; V.lastStaleAt = now(); V.lastDelayAt = now();
                return resp;   /* 같은 권역 캐시만 정직 안내와 함께 통과 */
              }
              clearTalkLastGood();
              meta.outcome = 'stale-cross-blocked'; V.lastDelayAt = now();
              return synth({ ok: false, items: [], delayed: true, rk829: 'delay', blockedCache: true });
            }
            if (j && j.ok && j.items && j.items.length) {
              meta.outcome = 'ok'; meta.n = j.items.length; V.lastOkAt = now(); V.lastDelayAt = 0; V.lastStaleAt = 0;
              return resp;
            }
            meta.outcome = 'fail'; meta.upstream = (j && j.upstream) || '';
            if (j && (j.needLoc || j.delayed)) return resp;
            if (j && (j.empty || j.upstream || !j.items || !j.items.length)) { V.lastDelayAt = now(); }
            return resp;
          }).catch(function () { return resp; });
        }).catch(function (e) {
          V.lastDelayAt = now();
          meta.outcome = 'network'; meta.err = String((e && e.name) || e);
          return synth({ ok: false, items: [], delayed: true, rk829: 'delay' });
        });
      });
    };
    wrapped.__rk829 = 1;
    window.fetch = wrapped;
  }

  /* ── UI: 위치 확인 필요 · 지연/재시도 바 · 헤더 ─────────────────────────── */
  function needLocNow() {
    if (V.pos) return false;
    if (V.geoState === 'denied' || V.geoState === 'timeout' || V.geoState === 'unavailable' || V.geoState === 'error') return true;
    return !!(V.lastNeedLocAt && (now() - V.lastNeedLocAt) < 120000);
  }
  function delayNow() { return !!(V.lastDelayAt && (now() - V.lastDelayAt) < 45000); }
  function staleNow() { return !!(V.lastStaleAt && (now() - V.lastStaleAt) < 45000); }

  function locBarHost(key) {
    if (key === 'road') {
      var sec = qs('.tr-view[data-view="cctv"]'); if (!sec) return null;
      var head = qs('.tr-view-head', sec);
      var host = qs('#rk829LocRoad', sec);
      if (!host) {
        host = document.createElement('div'); host.id = 'rk829LocRoad'; host.className = 'rk829-locbar'; host.hidden = true;
        host.setAttribute('role', 'status'); host.setAttribute('aria-live', 'polite');
        if (head && head.parentNode === sec) sec.insertBefore(host, head.nextSibling); else sec.insertBefore(host, sec.firstChild);
        host.innerHTML = '<span class="rk829-locbar-ic" aria-hidden="true">📍</span><span class="rk829-locbar-tx"></span>'
          + '<span class="rk829-locbar-acts"><button type="button" class="rk829-lb-btn rk829-lb-go" data-rk829="geo">위치 허용하고 다시 찾기</button>'
          + '<button type="button" class="rk829-lb-btn" data-rk829="search">지역 이름으로 찾기</button>'
          + '<button type="button" class="rk829-lb-btn rk829-lb-retry" data-rk829="retry">다시 시도</button></span>';
      }
      return host;
    }
    if (key === 'sheet') {
      var sh = id('cctv-sheet'); if (!sh) return null;
      var card = qs('#cctv-sheet .rg-card', sh) || sh;
      var h2 = qs('#rk829LocSheet', card);
      if (!h2) {
        h2 = document.createElement('div'); h2.id = 'rk829LocSheet'; h2.className = 'rk829-locbar rk829-locbar-sheet'; h2.hidden = true;
        h2.setAttribute('role', 'status'); h2.setAttribute('aria-live', 'polite');
        h2.innerHTML = '<span class="rk829-locbar-ic" aria-hidden="true">📍</span><span class="rk829-locbar-tx"></span>'
          + '<span class="rk829-locbar-acts"><button type="button" class="rk829-lb-btn rk829-lb-go" data-rk829="geo">위치 허용하고 다시 찾기</button>'
          + '<button type="button" class="rk829-lb-btn" data-rk829="retry">다시 시도</button></span>';
        var rgHead = qs('.rg-head', card);
        if (rgHead && rgHead.parentNode === card) card.insertBefore(h2, rgHead.nextSibling);
        else if (card.firstChild) card.insertBefore(h2, card.firstChild); else card.appendChild(h2);
      }
      return h2;
    }
    if (key === 'multi') {
      var msec = qs('.tr-view[data-view="multi"]'); if (!msec) return null;
      var h3 = qs('#rk829LocMulti', msec);
      if (!h3) {
        h3 = document.createElement('div'); h3.id = 'rk829LocMulti'; h3.className = 'rk829-locbar rk829-locbar-multi'; h3.hidden = true;
        h3.setAttribute('role', 'status'); h3.setAttribute('aria-live', 'polite');
        h3.innerHTML = '<span class="rk829-locbar-ic" aria-hidden="true">📍</span><span class="rk829-locbar-tx"></span>'
          + '<span class="rk829-locbar-acts"><button type="button" class="rk829-lb-btn rk829-lb-go" data-rk829="geo">위치 허용하고 다시 찾기</button>'
          + '<button type="button" class="rk829-lb-btn rk829-lb-retry" data-rk829="retry">다시 시도</button></span>';
        var mn = id('mmNote');
        if (mn && mn.parentNode === msec) msec.insertBefore(h3, mn); else msec.appendChild(h3);
      }
      return h3;
    }
    return null;
  }
  function showLocBar(key, mode) {
    var host = locBarHost(key); if (!host) return;
    var tx = qs('.rk829-locbar-tx', host);
    var bGo = qs('.rk829-lb-go', host), bSearch = qs('[data-rk829="search"]', host), bRetry = qs('.rk829-lb-retry', host);
    var msg = '';
    if (mode === 'need') msg = '지금 위치를 확인하지 못했어요. 위치를 거부해도 괜찮아요. [지역 이름으로 찾기]에서 수원처럼 지역 이름을 넣어 주세요.';
    else if (mode === 'delay-stale') msg = 'CCTV 목록이 늦게 오고 있어요. 마지막으로 확인한 목록을 보여드리는 중이에요. 잠시 후 [다시 시도]를 눌러 주세요.';
    else msg = 'CCTV 목록이 늦게 오고 있어요. 잠시 후 [다시 시도]를 눌러 주세요.';
    if (tx && tx.textContent !== msg) tx.textContent = msg;
    if (bGo) bGo.hidden = !(mode === 'need');
    if (bSearch) bSearch.hidden = !(mode === 'need');
    if (bRetry) bRetry.hidden = (mode === 'need');
    host.setAttribute('data-rk829-mode', mode);
    host.hidden = false;
  }
  function hideLocBar(key) {
    var host = (key === 'road') ? id('rk829LocRoad') : (key === 'sheet' ? id('rk829LocSheet') : (key === 'multi' ? id('rk829LocMulti') : null));
    if (host && !host.hidden) { host.hidden = true; host.removeAttribute('data-rk829-mode'); }
  }
  function regionLabelForPlace(place) {
    var s = clean(place);
    if (!s) return '';
    try { if (window.__talk && window.__talk.cctvKwCore) s = window.__talk.cctvKwCore(s); } catch (e) {}
    s = s.replace(/\s*(CCTV|씨씨티비|실시간|영상|보여줘|틀어줘|켜줘)$/gi, '').trim();
    return s;
  }

  function uiRoad() {
    var st = (window.__talk && window.__talk.state) || {};
    if (st.view !== 'cctv') { hideLocBar('road'); return; }
    var cs = window.__talk && window.__talk.cctvState;
    if (!cs) return;
    var sub = id('cctvSub'), note = id('cctvNote');
    var need = needLocNow() && !cs.place;
    if (need) {
      if (sub) sub.textContent = '지역 이름을 넣어 주세요';
      showLocBar('road', 'need');
      if (note) { note.textContent = '위치를 거부해도 지역 이름으로 CCTV를 찾을 수 있어요'; note.classList.add('warn'); }
      return;
    }
    var all = (cs.doc && cs.doc.items) ? cs.doc.items : [];
    var n = Math.min(all.length, 6);
    var isStale = !!(cs.doc && (cs.doc.stale || cs.doc.cached));
    if (n === 0 && delayNow()) {
      showLocBar('road', 'delay');
      if (sub && sub.textContent !== 'CCTV 서버 응답 지연') sub.textContent = 'CCTV 서버 응답 지연';
      return;
    }
    if (n > 0 && (isStale || staleNow())) { showLocBar('road', 'delay-stale'); }
    else hideLocBar('road');
    if (sub) {
      if (n > 0) {
        var reg = regionLabelForPlace(cs.place) || V.region || '현위치';
        var want = reg + ' 인근 도로 CCTV (가까운 순) · ' + n + '곳';
        if (sub.textContent !== want) sub.textContent = want;
      } else if (delayNow()) {
        sub.textContent = 'CCTV 서버 응답 지연';
      }
    }
    if (note && n > 0 && (isStale || staleNow())) {
      note.textContent = 'CCTV 목록이 늦게 오고 있어요. 마지막으로 확인한 목록을 보여드리는 중이에요.';
      note.classList.add('warn');
    }
  }

  function uiSheet() {
    var sh = id('cctv-sheet');
    if (!sh || sh.hidden) { hideLocBar('sheet'); return; }
    var C = window.rkCctv;
    if (!C) return;
    var need = needLocNow() && (!C.point || C.point.lat == null || C.point.fallback);
    if (need) {
      var addr0 = id('cctv-addr');
      if (addr0 && !/위치 확인 필요/.test(addr0.textContent || '')) addr0.textContent = '지역 이름을 넣어 주세요';
      showLocBar('sheet', 'need');
      return;
    }
    var n = (C.items && C.items.length) || 0;
    if (n === 0 && delayNow()) { showLocBar('sheet', 'delay'); return; }
    hideLocBar('sheet');
    if (n > 0) {
      var lb = String((C.point && C.point.label) || '');
      var reg = '';
      var m = lb.match(/[‘'"]([^’'"]+)[’'"]/);
      if (m) reg = clean(m[1]);
      if (!reg && /현위치|현재\s*위치|내\s*위치/.test(lb)) reg = V.region || '현위치';
      if (!reg) reg = V.region || '';
      if (reg) {
        var a = id('cctv-addr');
        var want = reg + ' 인근 도로 CCTV (가까운 순)';
        if (a && a.textContent !== want) a.textContent = want;
      }
    }
  }

  function uiMulti() {
    var st = (window.__talk && window.__talk.state) || {};
    if (st.view !== 'multi') { hideLocBar('multi'); return; }
    var note = id('mmNote');
    var need = needLocNow();
    var delaying = delayNow() || staleNow();
    if (need) {
      showLocBar('multi', 'need');
      if (note) { note.textContent = '위치를 거부해도 지역 이름으로 CCTV를 찾을 수 있어요'; note.classList.add('warn'); }
    } else if (delaying) {
      showLocBar('multi', 'delay');
      if (note) { note.textContent = 'CCTV 목록이 늦게 오고 있어요. 잠시 후 다시 시도해 주세요.'; note.classList.add('warn'); }
    } else {
      hideLocBar('multi');
      if (note) { if (MM_NOTE_ORIG) note.textContent = MM_NOTE_ORIG; note.classList.remove('warn'); }
    }
  }

  function syncStores() {
    if (V.pos) {
      try {
        var r = safeParse(localStorage.getItem(K_POS));
        if (!r || isDefaultLL(r.lat, r.lng) || distKm({ lat: Number(r.lat), lng: Number(r.lng) }, V.pos) > 20) {
          localStorage.setItem(K_POS, JSON.stringify({ lat: V.pos.lat, lng: V.pos.lng, name: '현위치' }));
        }
      } catch (e0) {}
      try {
        var cs = window.__talk && window.__talk.cctvState;
        if (cs) {
          if (!cs.lastPos || isDefaultLL(cs.lastPos.lat, cs.lastPos.lng) || distKm(cs.lastPos, V.pos) > 20) cs.lastPos = { lat: V.pos.lat, lng: V.pos.lng, name: '현위치' };
          if (cs.lastGood && (!cs.lastGood._pos || distKm(cs.lastGood._pos, V.pos) > 20)) { cs.lastGood = null; }
          if (cs.pos && cs.pos.lat != null && !cs.place && distKm(cs.pos, V.pos) > 20) { /* maybeAutoRefresh 가 처리 */ }
        }
        var st = window.__talk && window.__talk.state;
        if (st && (!st.mapPos || !isFinite(st.mapPos.lat) || isDefaultLL(st.mapPos.lat, st.mapPos.lng) || distKm(st.mapPos, V.pos) > 20)) st.mapPos = { lat: V.pos.lat, lng: V.pos.lng, name: '현위치' };
      } catch (e1) {}
    } else {
      try {
        var rd = safeParse(localStorage.getItem(K_POS));
        if (rd && isDefaultLL(rd.lat, rd.lng) && !/현위치|내 위치/.test(String(rd.name || ''))) localStorage.removeItem(K_POS);
      } catch (e2) {}
    }
  }

  function maybeAutoRefresh() {
    var st = (window.__talk && window.__talk.state) || {};
    if (st.view !== 'cctv') return;
    var cs = window.__talk && window.__talk.cctvState;
    if (!cs || cs.place || !V.pos) return;
    var o = V.lastOutcome;
    var farDoc = !!(cs.pos && cs.pos.lat != null && distKm(cs.pos, V.pos) > 20);
    var farReq = !!(o && !o.explicit && isFinite(o.lat) && o.lat && distKm({ lat: o.lat, lng: o.lng }, V.pos) > 20 && (now() - o.at) < 60000);
    if ((farDoc || farReq) && (now() - V.autoRefreshAt > 3000)) {
      V.autoRefreshAt = now();
      try { var b = id('cctvRefresh'); if (b) b.click(); } catch (e) {}
    }
  }

  function onDocClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var b = t.closest('[data-rk829]');
    if (!b) return;
    var act = b.getAttribute('data-rk829');
    e.preventDefault(); e.stopPropagation();
    if (act === 'geo') { try { V.lastNeedLocAt = now(); askGeo(true); } catch (e0) {} return; }
    if (act === 'search') {
      try { if (window.rkCctvOpen) window.rkCctvOpen(); } catch (e1) {}
      setTimeout(function () { try { var q = id('cctv-q'); if (q) { q.focus(); try { q.select(); } catch (e2) {} } } catch (e3) {} }, 420);
      return;
    }
    if (act === 'retry') {
      V.lastDelayAt = 0; V.lastStaleAt = 0;
      var st = (window.__talk && window.__talk.state) || {};
      if (st.view === 'cctv') { try { var rb = id('cctvRefresh'); if (rb) rb.click(); } catch (e4) {} }
      else if (st.view === 'multi') { try { if (window.__talk && window.__talk.mmRender) window.__talk.mmRender(); } catch (e5) {} }
      var sh = id('cctv-sheet');
      if (sh && !sh.hidden) { try { if (window.rkCctvAgain) window.rkCctvAgain(); else if (window.rkCctvLoad) window.rkCctvLoad({ restart: true, geoTried: 1 }); } catch (e6) {} }
      return;
    }
  }

  function tick() {
    try { syncStores(); } catch (e0) {}
    try { uiRoad(); } catch (e1) {}
    try { uiSheet(); } catch (e2) {}
    try { uiMulti(); } catch (e3) {}
    try { maybeAutoRefresh(); } catch (e4) {}
  }

  function watchPermission() {
    try {
      if (!navigator.permissions || !navigator.permissions.query) return;
      navigator.permissions.query({ name: 'geolocation' }).then(function (st) {
        if (!st) return;
        V.perm = st.state || 'unknown';
        try {
          st.onchange = function () {
            V.perm = st.state || 'unknown';
            if (st.state === 'granted' && !V.pos) askGeo(true);
          };
        } catch (e0) {}
      }).catch(function () {});
    } catch (e) {}
  }

  function init() {
    V.startedAt = now();
    try { purgeLegacyCaches(false); } catch (e0) {}
    try { installFetch(); } catch (e1) {}
    try { watchPermission(); } catch (e2) {}
    try { var mn = id('mmNote'); if (mn) MM_NOTE_ORIG = mn.textContent || ''; } catch (e3) {}
    try { document.addEventListener('click', onDocClick, true); } catch (e4) {}
    tick();
    try { setInterval(tick, 200); } catch (e5) {}
    try {
      window.addEventListener('load', function () {
        try { purgeLegacyCaches(false); } catch (e6) {}
        tick();
      });
    } catch (e7) {}
  }

  window.__rk829 = {
    ver: VERSION,
    get pos() { return V.pos ? { lat: V.pos.lat, lng: V.pos.lng, at: V.pos.at, src: V.pos.src } : null; },
    get geo() { return { state: V.geoState, perm: V.perm, err: V.geoErr, asks: V.geoAskCnt, at: V.geoAt }; },
    get region() { return V.region; },
    reqLog: function () { return V.reqLog.slice(); },
    lastOutcome: function () { try { return JSON.parse(JSON.stringify(V.lastOutcome || null)); } catch (e) { return null; } },
    flags: function () { return { needLoc: needLocNow(), delaying: delayNow(), stale: staleNow() }; },
    askGeo: function (fresh) { return askGeo(fresh !== false); },
    ensureGeo: ensureGeo,
    onGps: onGps,
    onGeoFail: onGeoFail,
    reload: function () { scheduleReload('manual'); },
    state: function () {
      return { ver: VERSION, pos: this.pos, geo: this.geo, region: V.region, regionFor: V.regionFor, flags: this.flags(),
        lastOutcome: this.lastOutcome(), reqLog: this.reqLog().slice(-12) };
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
