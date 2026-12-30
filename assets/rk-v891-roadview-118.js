/*! rk-v891-roadview-118.js — v891 118번 레키로드뷰 «3단 세로 배치 + 목적지 검색 · 레키 마이크 · 경로 노선 미니 확인 · 022004 중복 가드 · 키보드 말림»

   #219614 손글씨 스케치(상단 지도 · 중간 검색 · 아래 레키 마이크) · #219549 · #219512 · #219619 «바로 실행되게»
   · 검색창(#rk891Q) : 입력 → [검색]/엔터 → 기존 지오코더(__talk.geocodePlace · Nominatim 폴백)로 도착지 확정
       → 지도 위 경로 노선 레이어(#rk891Route: OSRM 노선 + 타일 + 출발점·도착 핀) + 미니 확인 카드(#rk891RouteCard) + [길안내 시작]
   · 레키 마이크(#rk891Mic) : Web Speech API(ko-KR) → 지번·도로명·장소명 즉시 확정 → 2초 카운트다운(취소 가능) 뒤 자동 길안내
   · 022004 중복 가드 : 도착지 없음 / 현위치 50m 이내면 외부 내비(TMAP·카카오·네이버) 실행 안 함
       → «목적지를 먼저 입력하거나 레키 마이크로 말씀해 주세요» + 검색창 펄스·포커스
   · 키보드 말림(#219650) : visualViewport resize/scroll + 검색창 focus/blur → html.rk891-kb
       지도 --rk891-map-h 를 «남은 높이»로 줄이고(transition height .2s) 하단 마이크 줄 숨김 → 검색창이 자판 바로 위에 딱
   v892 118b — 실폰 버그 3종 수정:
     · 검색 안내문(#rk891Hint) = 지도 위 플로팅 토스트 (흐름 높이 0 → 레키 마이크·← 뒤로 안 밀림)
     · 한국 도로명·지번 지오코딩 정규화(«정재로1길14» → «정재로1길 14» · «목감동 204-8» → «목감동 204-8» + 현위치 시군 접두 + 동→시군 추론) · 전체 8초 타임아웃
     · 지도 타일 100% 채움 — 무대 크기 변할 때마다 __rk872.renderMap() 재그리기(ResizeObserver + 220ms 디바운스)
   검증 API: window.__rk891 = { ver, state(), search(t), voiceText(t), clear(), setDest(d), launch(src, dry), guardPrompt(why), vvApply(), norm(q) }
*/
(function () {
  'use strict';
  if (window.__rk891 && window.__rk891.ver === '892') return;
  var VER = '892';
  var GEO_WHEN = 'https://rekka-fleet.mokis6440.workers.dev/api/geo/where';
  var HINT_GUARD = '목적지를 먼저 입력하거나 레키 마이크로 말씀해 주세요';

  var S = {
    open: false, dest: null, route: null, routeKey: '', routeLoading: false, routeSeq: 0,
    geocoding: false, hintTimer: 0,
    guardCount: 0, lastGuard: null,
    listening: false, rec: null, recStartedAt: 0, voiceLast: '', voiceErr: '',
    cdLeft: 0, cdTimer: 0, cdActive: false, cdDone: false, nowShown: 0, nowClicks: 0, lastNowClick: null,
    fullH: 0, kb: false, vv: null, mapH: 0, lastZoom: 0, drewKey: '', mapTiles: 0,
    alphaTries: 0, micVok: false,
    searchSeq: 0, region: null, regionAt: 0, geoInfo: null,
    renderedKey: '', mapRedraws: 0
  };

  /* ── 0. 작은 도구 ──────────────────────────────────────────────────────── */
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function now() { return Date.now(); }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rad(d) { return d * Math.PI / 180; }
  function haversine(a, b) {
    var R = 6371, dLa = rad(b.lat - a.lat), dLn = rad(b.lng - a.lng);
    var s = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLn / 2) * Math.sin(dLn / 2);
    return 2 * R * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
  }
  function fmtKm(km) {
    km = Number(km) || 0;
    if (km < 1) return Math.max(0, Math.round(km * 1000)) + 'm';
    return (Math.round(km * 10) / 10) + 'km';
  }
  function reduced() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function pulse() {
    try { if (window.RkAuroraShell && window.RkAuroraShell.pulse) return window.RkAuroraShell.pulse(); } catch (e0) {}
    try { if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(8); } catch (e1) {}
    return false;
  }
  function fetchAbort(url, opts, ms) {
    var ctl = null;
    try { if (typeof AbortController === 'function') ctl = new AbortController(); } catch (eC0) {}
    var o = opts ? Object.assign({}, opts) : {};
    if (ctl) o.signal = ctl.signal;
    var p = fetch(url, o);
    if (!ctl) return p;
    return new Promise(function (res, rej) {
      var tid = setTimeout(function () { try { ctl.abort(); } catch (eC1) {} rej(new Error('timeout')); }, ms || 7000);
      p.then(function (r) { clearTimeout(tid); res(r); }, function (e) { clearTimeout(tid); rej(e); });
    });
  }
  function curPos() {
    try { var s = window.__rk872 && window.__rk872.state ? window.__rk872.state() : null; if (s && s.pos && isFinite(Number(s.pos.lat))) return { lat: Number(s.pos.lat), lng: Number(s.pos.lng) }; } catch (e0) {}
    try { var j = JSON.parse(localStorage.getItem('rk_cctv_pos_v1') || 'null'); if (j && isFinite(Number(j.lat)) && isFinite(Number(j.lng))) return { lat: Number(j.lat), lng: Number(j.lng) }; } catch (e1) {}
    return { lat: 37.3345, lng: 126.8636 };
  }

  /* ── 1. 안내문 (지도 아래쪽 플로팅 토스트 — 흐름 높이 0) ──────────────── */
  function hintLift() {
    var card = id('rk891RouteCard');
    if (!card || card.hidden) return 0;
    var r = card.getBoundingClientRect();
    return (r.height > 1) ? Math.round(r.height) + 10 : 0;
  }
  function syncHintLift() {
    var el = id('rk891Hint'); if (!el || el.hidden) return;
    var lf = hintLift();
    if (el.getAttribute('data-lift') !== String(lf)) {
      el.setAttribute('data-lift', String(lf));
      el.style.setProperty('--rk891-hint-lift', lf + 'px');
    }
  }
  function showHint(msg, kind, ms) {
    var el = id('rk891Hint'); if (!el) return;
    clearTimeout(S.hintTimer);
    if (!msg) { el.hidden = true; el.textContent = ''; el.className = 'rk891-hint'; return; }
    el.textContent = msg; el.hidden = false;
    el.className = 'rk891-hint' + (kind === 'err' ? ' is-err' : (kind === 'ok' ? ' is-ok' : ''));
    el.setAttribute('data-lift', '');
    syncHintLift();
    if (ms) S.hintTimer = setTimeout(function () { var e2 = id('rk891Hint'); if (e2 && e2.textContent === msg) e2.hidden = true; }, ms);
    vvApply();
  }
  function updateClear() {
    var q = id('rk891Q'), c = id('rk891Clear');
    if (c) c.hidden = !(q && q.value && q.value.length);
  }

  /* ── 2. 022004 중복 가드 문구 + 검색창 펄스·포커스 ──────────────────────── */
  function guardPrompt(why) {
    S.guardCount++;
    S.lastGuard = { why: why || '', at: now(), text: HINT_GUARD };
    cancelCountdown(true);
    showHint(HINT_GUARD, 'err', 5200);
    var pill = id('rk891SearchPill');
    if (pill) { pill.classList.remove('is-pulse'); void pill.offsetWidth; pill.classList.add('is-pulse'); }
    var q = id('rk891Q');
    if (q) { try { q.focus({ preventScroll: true }); } catch (e0) { try { q.focus(); } catch (e1) {} } }
    pulse();
    return true;
  }

  /* ── 3. 지오코딩 ──────────────────────────────────────────────────────────
     v892 — 실폰 버그 수정:
       · 한국 도로명·지번 붙여쓰기 정규화 («정재로1길14» → «정재로1길 14» · «목감동204-8» → «목감동 204-8»)
       · 변형 질의 순차 시도: 띄어쓴 것 → 원문 → 현위치 시군 접두(«안산시 정재로1길 14») →
         동/읍/면 이름으로 시군 추론(«목감동 204-8» → «목감동» → «시흥시 목감동 204-8»)
       · 전체 예산 8초 — «목적지 찾는 중…» 무한 대기 0
       · 장소명(안산역 등)은 기존 앱 지오코더 __talk.geocodePlace 우선(기존 동작 유지) */
  function raceTimeout(p, ms) {
    return new Promise(function (res) {
      var done = false, tid = setTimeout(function () { if (!done) { done = true; res(null); } }, Math.max(200, ms || 0));
      Promise.resolve(p).then(function (v) { if (!done) { done = true; clearTimeout(tid); res(v || null); } }, function () { if (!done) { done = true; clearTimeout(tid); res(null); } });
    });
  }
  function addrLike(q) {
    var s = clean(q).replace(/\s+/g, '');
    if (/(로|길)\d+/.test(s)) return true;            /* 정재로1길14 · 성호로28 */
    if (/(동|읍|면|리)\d/.test(s)) return true;       /* 목감동204-8 */
    if (/\d{1,4}-\d{1,4}/.test(s)) return true;       /* 204-8 */
    if (/^[가-힣]{1,6}\d{1,4}$/.test(s)) return true; /* 부곡동20 */
    return false;
  }
  function normalizeKoAddr(q) {
    var s = clean(q);
    s = s.replace(/([가-힣]+(?:로|길)\d+길)\s*(\d+(?:-\d+)?)/g, '$1 $2');       /* 정재로1길14 → 정재로1길 14 */
    s = s.replace(/([가-힣]+(?:로|길))\s*(\d+(?:-\d+)?)(?!\s*길)/g, '$1 $2');   /* 성호로28 → 성호로 28 (…길 은 그대로) */
    s = s.replace(/([가-힣]{2,}(?:동|읍|면|리))\s*(\d+(?:-\d+)?)/g, '$1 $2');  /* 목감동204-8 → 목감동 204-8 */
    s = s.replace(/([가-힣])(\d+(?:-\d+)?)\s*$/, '$1 $2');                     /* 끝에 붙은 번호(정재로 1길14 → 정재로 1길 14) */
    return s.replace(/\s+/g, ' ').trim();
  }
  function regionPrefixes() {
    var w = S.region, out = [];
    if (!w || !w.city) return out;
    var city = clean(w.city), gu = clean(w.gu || '');
    if (gu && /(구|군)$/.test(gu)) { out.push(city + ' ' + gu); out.push(city); }
    else out.push(city);
    return out;
  }
  function loadRegion() {
    if (S.region && (now() - S.regionAt) < 300000) return Promise.resolve(S.region);
    var cur = curPos();
    var u = GEO_WHEN + '?lat=' + Number(cur.lat).toFixed(5) + '&lng=' + Number(cur.lng).toFixed(5);
    return raceTimeout(fetchAbort(u, { cache: 'no-store', headers: { 'Accept': 'application/json' } }, 2200).then(function (r) { return r.ok ? r.json() : null; }), 2400).then(function (j) {
      if (j && j.ok !== false && (j.city || j.name)) {
        S.region = { city: clean(j.city || ''), gu: clean(j.gu || ''), name: clean(j.name || '') };
        S.regionAt = now();
      }
      return S.region;
    }).catch(function () { return S.region; });
  }
  function niceAddrName(dn, fb) {
    var t = String(dn || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    var num = '', road = '', dong = '', city = '', gu = '';
    for (var i = 0; i < t.length; i++) {
      var x = t[i];
      if (!num && /^\d+(-\d+)?$/.test(x)) num = x;
      else if (!road && /(로|길)$/.test(x)) road = x;
      else if (!dong && /(동|읍|면|리)$/.test(x) && x.length >= 2) dong = x;
      else if (!gu && /구$/.test(x) && x.length >= 2) gu = x;
      else if (!city && /(시|군)$/.test(x) && x.length >= 2) city = x;
    }
    if (road) return clean([city, dong, road, num].filter(Boolean).join(' ')) || fb;
    if (dong) return clean([city, dong].filter(Boolean).join(' ')) || fb;
    return t[0] || fb;
  }
  function nominatimOne(term, ms) {
    var u = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=ko&countrycodes=kr&q=' + encodeURIComponent(term);
    return fetchAbort(u, { headers: { 'Accept': 'application/json' } }, ms || 5000).then(function (r) { return r.ok ? r.json() : null; }).then(function (arr) {
      if (!arr || !arr.length) return null;
      var best = null, bestScore = 1e9, cur = curPos();
      for (var i = 0; i < arr.length; i++) {
        var b = arr[i], la = parseFloat(b.lat), ln = parseFloat(b.lon != null ? b.lon : b.lng);
        if (!isFinite(la) || !isFinite(ln)) continue;
        var cls = String(b.class || b.category || ''), typ = String(b.type || '');
        var score = haversine(cur, { lat: la, lng: ln });
        if (cls === 'natural' || /^(peak|mountain|volcano|hill|ridge)$/.test(typ)) score += 200;
        if (typ === 'administrative') score += 4;   /* 동·면 중심보다 건물·도로 주소를 우선 */
        if (score < bestScore) { bestScore = score; best = b; best._la = la; best._ln = ln; }
      }
      if (!best) return null;
      return { lat: best._la, lng: best._ln, name: niceAddrName(best.display_name, term), _dn: String(best.display_name || ''), _q: term, _via: 'nominatim' };
    }).catch(function () { return null; });
  }
  function geocodeAddr(q, budgetMs) {
    var started = now();
    var dl = started + (budgetMs || 6500);
    var left = function () { return dl - now(); };
    var spaced = normalizeKoAddr(q);
    var info = { q: q, spaced: spaced, tried: [], variants: [], via: '', at: started };
    S.geoInfo = info;
    function step(term, ms) {
      if (left() < 350) return Promise.resolve(null);
      term = clean(term);
      if (!term || info.tried.indexOf(term) >= 0) return Promise.resolve(null);
      info.tried.push(term);
      /* Nominatim 공개 정책(초당 1회) — 질의 사이 최소 450ms 간격 */
      var wait = Math.max(0, 450 - (now() - (S.geoLastAt || 0)));
      return new Promise(function (res) { setTimeout(res, wait); }).then(function () {
        if (left() < 300) return null;
        S.geoLastAt = now();
        return nominatimOne(term, Math.max(500, Math.min(ms || 3500, left())));
      });
    }
    var dongM = q.match(/([가-힣]{2,}(?:동|읍|면|리))(?![가-힣])/);
    var dong = dongM ? dongM[1] : '';
    var hasLot = /(동|읍|면|리)\s*\d/.test(spaced);   /* «목감동 204-8» 식 지번 — 다른 시·군 동일 수 있어 접두 생략 */
    return loadRegion().then(function () {
      var variants = [];
      function add(v) { v = clean(v); if (v && variants.indexOf(v) < 0) variants.push(v); }
      add(spaced);
      if (!hasLot) {
        var pref = regionPrefixes();
        for (var i = 0; i < pref.length; i++) add(pref[i] + ' ' + spaced);
      }
      if (q !== spaced) add(q);
      info.variants = variants.slice();
      var chain = Promise.resolve(null);
      variants.forEach(function (v) {
        chain = chain.then(function (f) { if (f) return f; return step(v, 3500); });
      });
      return chain.then(function (f) {
        if (f) return f;
        /* 동/읍/면 이름으로 시·군 추론 («목감동 204-8» → «목감동» → 시흥시 → «시흥시 목감동 204-8») */
        if (!dong) return null;
        return step(dong, 2800).then(function (r) {
          if (!r) return null;
          var dnToks = String(r._dn || '').split(',').map(function (s) { return s.trim(); });
          var city = '';
          for (var k = 0; k < dnToks.length; k++) if (/(시|군)$/.test(dnToks[k]) && dnToks[k].length >= 2) { city = dnToks[k]; break; }
          if (!city) return null;
          var v2 = [city + ' ' + spaced];
          if (q !== spaced) v2.push(city + ' ' + q);
          var c2 = Promise.resolve(null);
          v2.forEach(function (v) { c2 = c2.then(function (x) { if (x) return x; return step(v, 2800); }); });
          return c2;
        });
      });
    }).then(function (g) {
      info.result = g ? { name: g.name, lat: g.lat, lng: g.lng } : null;
      info.ms = now() - started;
      return g;
    });
  }
  function geocodePlaceFast(q, ms) {
    var t = window.__talk;
    if (!t || typeof t.geocodePlace !== 'function') return Promise.resolve(null);
    try {
      return raceTimeout(Promise.resolve().then(function () { return t.geocodePlace(q, curPos()); }), ms || 6000).then(function (g) {
        return (g && isFinite(Number(g.lat)) && isFinite(Number(g.lng))) ? g : null;
      });
    } catch (e0) { return Promise.resolve(null); }
  }
  function geocode(q) {
    q = clean(q);
    if (!q) return Promise.resolve(null);
    if (addrLike(q)) {
      /* 주소형 — 정규화 질의를 먼저 6.5초 예산으로, 실패하면 기존 지오코더 1.2초 */
      return geocodeAddr(q, 6500).then(function (g) {
        if (g) return g;
        return geocodePlaceFast(normalizeKoAddr(q), 1200);
      });
    }
    return geocodePlaceFast(q, 6000).then(function (g) {
      if (g) return g;
      return geocodeAddr(q, 2200);
    });
  }

  /* ── 4. 도착지 확정 · 경로 노선 · 미니 확인 카드 ────────────────────────── */
  function setDestination(d, src) {
    if (!d || !isFinite(Number(d.lat)) || !isFinite(Number(d.lng))) return null;
    S.dest = { name: clean(d.name || '도착지'), lat: Number(d.lat), lng: Number(d.lng) };
    S.route = null; S.routeKey = ''; S.drewKey = ''; S.routeLoading = true;
    try { window.__rk872.setMotion({ dest: S.dest }); } catch (e0) {}
    var name = id('rk872Dest'); if (name) name.textContent = S.dest.name;
    var meta = id('rk891Meta'); if (meta) meta.textContent = '경로 확인 중…';
    showHint('', '', 0);
    pulse();
    computeRoute(S.dest);
    return S.dest;
  }

  function computeRoute(d) {
    var o = curPos(), seq = ++S.routeSeq;
    S.routeKey = o.lat.toFixed(5) + ',' + o.lng.toFixed(5) + '>' + d.lat.toFixed(5) + ',' + d.lng.toFixed(5);
    S.routeLoading = true;
    var straightKm = Math.round(haversine(o, d) * 100) / 100;
    var u = 'https://router.project-osrm.org/route/v1/driving/' + o.lng.toFixed(5) + ',' + o.lat.toFixed(5) + ';' + d.lng.toFixed(5) + ',' + d.lat.toFixed(5) + '?overview=full&geometries=geojson&alternatives=false&steps=false';
    function fallback() {
      if (seq !== S.routeSeq) return;
      S.routeLoading = false;
      S.route = { ok: true, km: straightKm, min: null, coords: [[o.lng, o.lat], [d.lng, d.lat]], straight: true };
      paintMeta(); drawRoute(true);
    }
    fetchAbort(u, null, 7000).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (seq !== S.routeSeq) return;
      if (j && j.routes && j.routes[0] && j.routes[0].geometry && j.routes[0].geometry.coordinates && j.routes[0].geometry.coordinates.length > 1) {
        var rt = j.routes[0];
        S.routeLoading = false;
        S.route = { ok: true, km: Math.round(rt.distance / 100) / 10, min: Math.round((rt.duration || 0) / 60), coords: rt.geometry.coordinates, straight: false };
        paintMeta(); drawRoute(true);
      } else fallback();
    })['catch'](fallback);
  }

  function paintMeta() {
    var meta = id('rk891Meta'); if (!meta) return;
    var r = S.route; if (!r) { meta.textContent = S.routeLoading ? '경로 확인 중…' : ''; return; }
    var t = (r.straight ? '직선 ' : '') + fmtKm(r.km);
    if (r.min != null) t += ' · ' + r.min + '분';
    meta.textContent = t;
  }

  function clearDestination(silent) {
    S.dest = null; S.route = null; S.routeKey = ''; S.drewKey = ''; S.routeSeq++; S.routeLoading = false;
    cancelCountdown(true);
    try { window.__rk872.setMotion({ clearDest: true }); } catch (e0) {}
    var host = id('rk891Route'); if (host) { host.hidden = true; host.innerHTML = ''; }
    var meta = id('rk891Meta'); if (meta) meta.textContent = '';
    S.mapTiles = 0;
    if (!silent) showHint('목적지를 지웠어요.', 'ok', 1400);
  }

  /* 경로 노선 미니 지도 — 타일 + SVG 노선 + 출발점·도착 핀 (상단 지도 무대 위 레이어) */
  function mercN(lat) { var s = Math.sin(rad(lat)); s = Math.max(-0.9999, Math.min(0.9999, s)); return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); }
  function drawRoute(force) {
    var host = id('rk891Route'), stage = id('rk872Stage'), root = id('rk872Root');
    if (!host || !stage) return;
    var d = S.dest, r = S.route;
    if (!d || !r || !r.coords || r.coords.length < 2) { host.hidden = true; S.mapTiles = 0; return; }
    var W = stage.clientWidth, H = stage.clientHeight;
    if (W < 60 || H < 60) return;
    var isKb = !!(root && root.classList.contains('rk891-kb'));
    var key = S.routeKey + '|' + W + 'x' + H + '|' + (isKb ? 'kb' : 'ok');
    if (!force && key === S.drewKey) return;
    S.drewKey = key;
    var o = curPos();
    var minNx = 9, maxNx = -9, minNy = 9, maxNy = -9, i;
    var ptsIn = r.coords.slice();
    ptsIn.push([o.lng, o.lat], [d.lng, d.lat]);
    for (i = 0; i < ptsIn.length; i++) {
      var nx = (Number(ptsIn[i][0]) + 180) / 360, ny = mercN(Number(ptsIn[i][1]));
      if (nx < minNx) minNx = nx; if (nx > maxNx) maxNx = nx;
      if (ny < minNy) minNy = ny; if (ny > maxNy) maxNy = ny;
    }
    var padL = 26, padR = 26;
    var padT = Math.min(isKb ? 92 : 136, Math.round(H * 0.34));
    var padB = Math.min(isKb ? 110 : 172, Math.round(H * 0.46));
    var availW = Math.max(80, W - padL - padR), availH = Math.max(80, H - padT - padB);
    var spanX = Math.max(1e-6, maxNx - minNx), spanY = Math.max(1e-6, maxNy - minNy);
    var zf = Math.min(availW / (256 * spanX), availH / (256 * spanY));
    var z = Math.floor(Math.log(zf) / Math.LN2);
    if (!isFinite(z)) z = 12;
    z = Math.max(6, Math.min(17, z));
    var world = 256 * Math.pow(2, z);
    var cx = ((minNx + maxNx) / 2) * world, cy = ((minNy + maxNy) / 2) * world;
    var left = cx - (padL + availW / 2), top = cy - (padT + availH / 2);
    var n = Math.pow(2, z), html = '';
    var tx0 = Math.floor(left / 256), tx1 = Math.floor((left + W) / 256);
    var ty0 = Math.floor(top / 256), ty1 = Math.floor((top + H) / 256);
    for (var ty = ty0; ty <= ty1; ty++) {
      if (ty < 0 || ty >= n) continue;
      for (var tx = tx0; tx <= tx1; tx++) {
        var wx = ((tx % n) + n) % n;
        html += '<img class="rk891-tile" alt="" draggable="false" src="https://tile.openstreetmap.org/' + z + '/' + wx + '/' + ty + '.png" style="left:' + (tx * 256 - left).toFixed(1) + 'px;top:' + (ty * 256 - top).toFixed(1) + 'px">';
      }
    }
    var pts = [];
    for (i = 0; i < r.coords.length; i++) {
      var cc = r.coords[i];
      var px = ((Number(cc[0]) + 180) / 360) * world - left;
      var py = mercN(Number(cc[1])) * world - top;
      pts.push(px.toFixed(1) + ',' + py.toFixed(1));
    }
    var ptStr = pts.join(' ');
    html += '<svg class="rk891-rsvg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">'
      + '<polyline points="' + ptStr + '" fill="none" stroke="rgba(255,255,255,.95)" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>'
      + '<polyline points="' + ptStr + '" fill="none" stroke="' + (r.straight ? '#f59e0b' : '#0ea5e9') + '" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"' + (r.straight ? ' stroke-dasharray="10 8"' : '') + '/>'
      + '</svg>';
    var sx = ((o.lng + 180) / 360) * world - left, sy = mercN(o.lat) * world - top;
    var dx = ((d.lng + 180) / 360) * world - left, dy = mercN(d.lat) * world - top;
    html += '<span class="rk891-spin" style="left:' + sx.toFixed(1) + 'px;top:' + sy.toFixed(1) + 'px"></span>';
    html += '<span class="rk891-dpin" style="left:' + dx.toFixed(1) + 'px;top:' + dy.toFixed(1) + 'px"><i></i></span>';
    html += '<span class="rk891-dlab" style="left:' + dx.toFixed(1) + 'px;top:' + dy.toFixed(1) + 'px">' + esc(d.name) + '</span>';
    html += '<span class="rk872-mapattr">© OpenStreetMap</span>';
    host.innerHTML = html;
    host.hidden = false;
    S.mapTiles = (html.match(/rk891-tile/g) || []).length;
    S.lastZoom = z;
  }

  /* ── 5. 검색 (타자) ────────────────────────────────────────────────────── */
  function doSearch(term) {
    var q = id('rk891Q');
    var text = clean(term != null ? term : (q ? q.value : ''));
    if (q && term != null) q.value = term;
    updateClear();
    if (!text) { showHint(HINT_GUARD, 'err', 2600); return Promise.resolve(null); }
    var seq = ++S.searchSeq;
    S.geocoding = true;
    S.lastSearch = { term: text, norm: normalizeKoAddr(text), addr: addrLike(text), at: now() };
    showHint('목적지 찾는 중…', 'ok', 9000);
    return raceTimeout(geocode(text), 8600).then(function (g) {
      if (seq !== S.searchSeq) return null;
      S.geocoding = false;
      if (!g || !isFinite(Number(g.lat)) || !isFinite(Number(g.lng))) { showHint('목적지를 찾지 못했어요. 주소·지번·장소명을 다시 확인해 주세요.', 'err', 3600); return null; }
      var d = { name: clean(g.name || text), lat: Number(g.lat), lng: Number(g.lng) };
      if (q) q.value = d.name;
      updateClear();
      setDestination(d, 'search');
      return d;
    });
  }

  /* ── 6. 레키 마이크 (Web Speech API · ko-KR) → 즉시 확정 → 2초 뒤 자동 길안내 ── */
  function recSupported() { return !!(window.SpeechRecognition || window.webkitSpeechRecognition); }
  function setListening(on, err) {
    S.listening = !!on;
    var b = id('rk891Mic'), lb = id('rk891MicLb');
    if (b) { b.classList.toggle('is-list', S.listening); b.setAttribute('aria-pressed', S.listening ? 'true' : 'false'); }
    if (lb) lb.textContent = S.listening ? '듣고 있어요…' : (err ? '다시 눌러 말해요' : '레키에게 말해요');
  }
  function startVoice() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { showHint('이 기기에서는 음성 인식을 쓸 수 없어요. 검색창에 입력해 주세요.', 'err', 3200); return false; }
    if (S.rec) { try { S.rec.abort(); } catch (e0) {} S.rec = null; }
    var rec;
    try { rec = new SR(); } catch (e1) { showHint('음성 인식을 시작하지 못했어요.', 'err', 2600); return false; }
    rec.lang = 'ko-KR'; rec.continuous = false; rec.interimResults = false; rec.maxAlternatives = 1;
    S.rec = rec; S.voiceErr = '';
    rec.onstart = function () { if (S.rec === rec) setListening(true); };
    rec.onresult = function (ev) {
      var t = '';
      try { t = ev.results[0][0].transcript || ''; } catch (e2) {}
      S.rec = null; setListening(false);
      handleVoiceText(t);
    };
    rec.onerror = function (ev) {
      S.voiceErr = String((ev && ev.error) || 'error');
      if (S.rec === rec) S.rec = null;
      setListening(false, true);
      if (S.voiceErr === 'no-speech' || S.voiceErr === 'aborted') showHint('잘 듣지 못했어요. 레키 마이크를 다시 눌러 말씀해 주세요.', 'err', 2600);
      else if (S.voiceErr === 'not-allowed' || S.voiceErr === 'service-not-allowed') showHint('마이크 권한을 허용해 주세요. (크롬 설정 → 마이크)', 'err', 3200);
      else showHint('음성 인식이 잠시 안 돼요(' + S.voiceErr + '). 검색창에 입력해 주세요.', 'err', 3200);
    };
    rec.onend = function () { if (S.rec === rec) { S.rec = null; setListening(false); } };
    try { rec.start(); S.recStartedAt = now(); pulse(); setListening(true); return true; }
    catch (e3) { S.rec = null; setListening(false); showHint('음성 인식을 시작하지 못했어요.', 'err', 2600); return false; }
  }
  function stopVoice() {
    if (S.rec) { try { S.rec.stop(); } catch (e0) {} }
    setListening(false);
  }
  function toggleVoice() { if (S.listening) stopVoice(); else startVoice(); }

  function cleanVoiceQuery(raw) {
    var s = clean(raw).replace(/[.!?~]+$/g, '');
    s = s.replace(/\s*(까지|으로|로)\s*$/, '');
    s = s.replace(/\s+(가자|가줘|안내해줘|안내|길\s*안내|이동|출발)\s*$/, '');
    s = s.replace(/^(길\s*안내|목적지|도착지|검색)\s+/, '');
    return s || clean(raw);
  }
  function handleVoiceText(text) {
    var raw = clean(text);
    S.voiceLast = raw;
    cancelCountdown(true);
    if (!raw) { showHint('잘 듣지 못했어요. 레키 마이크를 다시 눌러 말씀해 주세요.', 'err', 2600); return Promise.resolve(null); }
    var q = cleanVoiceQuery(raw);
    var input = id('rk891Q'); if (input) input.value = q;
    updateClear();
    var seq = ++S.searchSeq;
    S.geocoding = true;
    showHint('«' + q + '» 찾는 중…', 'ok', 9000);
    return raceTimeout(geocode(q), 8600).then(function (g) {
      if (seq !== S.searchSeq) return null;
      S.geocoding = false;
      if (!g || !isFinite(Number(g.lat)) || !isFinite(Number(g.lng))) { showHint('«' + q + '» 목적지를 찾지 못했어요. 다시 말씀해 주세요.', 'err', 3200); return null; }
      var d = { name: clean(g.name || q), lat: Number(g.lat), lng: Number(g.lng) };
      if (input) input.value = d.name;
      updateClear();
      setDestination(d, 'voice');
      startCountdown(2);
      return d;
    });
  }

  /* ── 7. 음성 «2초 뒤 자동 길안내» 카운트다운 (취소 가능) ─────────────────── */
  function cdPaint() {
    var tx = id('rk891CdTx'); if (!tx) return;
    tx.textContent = (S.dest ? S.dest.name : '목적지') + ' · ' + S.cdLeft + '초 뒤 길안내 시작';
  }
  function startCountdown(sec) {
    cancelCountdown(true);
    S.cdLeft = sec || 2; S.cdActive = true;
    var cd = id('rk891Cd'); if (cd) cd.hidden = false;
    cdPaint();
    S.cdTimer = setInterval(function () {
      S.cdLeft--;
      if (S.cdLeft <= 0) {
        /* v902 (66번) — setInterval 안의 go.click() 자동 호출은 안드로이드 크롬이 «사용자 제스처 없음»으로
           intent:// 를 차단한다. 카운트다운이 끝나면 조용히 막히는 대신 «[지금 TMAP 열기 →]» 큰 원터치
           버튼을 띄워 사용자가 1탭으로 직접 열게 한다(진짜 클릭 = 사용자 제스처 → intent:// 통과). */
        cancelCountdown(true);
        showNowBtn('countdown');
        return;
      }
      cdPaint();
    }, 1000);
  }
  function cancelCountdown(silent) {
    if (S.cdTimer) { clearInterval(S.cdTimer); S.cdTimer = 0; }
    var was = S.cdActive;
    S.cdActive = false;
    var cd = id('rk891Cd'); if (cd) cd.hidden = true;
    hideNowBtn();   /* v902 — 카운트다운 취소·재시작·목적지 지움·화면 닫기 때 원터치 버튼도 숨김 */
    if (!silent && was && S.dest) showHint('길안내를 멈췄어요. [길안내 시작]을 누르면 출발해요.', 'ok', 2400);
  }

  /* ── 7b. v902 (66번) — 카운트다운 종료 후 «지금 TMAP 열기 →» 큰 원터치 버튼 ── */
  function nowNavLabel() {
    var st = (window.__rk872 && window.__rk872.state) ? window.__rk872.state() : null;
    var k = (st && st.nav) ? st.nav : 'tmap';
    return k === 'tmap' ? 'TMAP' : (k === 'kakao' ? '카카오맵' : (k === 'naver' ? '네이버지도' : k));
  }
  function showNowBtn(from) {
    var b = id('rk891Now'); if (!b || !S.dest) return false;
    var st = (window.__rk872 && window.__rk872.state) ? window.__rk872.state() : null;
    if (st && st.blocked) return false;
    var k = (st && st.nav) ? st.nav : '';
    b.setAttribute('data-nav', k);
    var tx = id('rk891NowTx'); if (tx) tx.textContent = '지금 ' + nowNavLabel() + ' 열기';
    S.nowShown++; S.cdDone = true; S.nowFrom = from || 'countdown';
    b.hidden = false; b.classList.remove('is-in'); void b.offsetWidth; b.classList.add('is-in');
    try { window.__rk891Now = { at: now(), nav: k, label: '지금 ' + nowNavLabel() + ' 열기', shown: S.nowShown, from: S.nowFrom }; } catch (e0) {}
    pulse();
    return true;
  }
  function hideNowBtn() {
    var b = id('rk891Now'); if (b) { b.hidden = true; b.classList.remove('is-in'); }
    S.cdDone = false;
  }
  function syncNowBtn() {
    var b = id('rk891Now'); if (!b || b.hidden) return;
    if (!S.dest) { hideNowBtn(); return; }
    var st = (window.__rk872 && window.__rk872.state) ? window.__rk872.state() : null;
    var k = (st && st.nav) ? st.nav : '';
    if (b.getAttribute('data-nav') !== k) {
      b.setAttribute('data-nav', k);
      var tx = id('rk891NowTx'); if (tx) tx.textContent = '지금 ' + nowNavLabel() + ' 열기';
    }
  }

  /* ── 8. 길안내 시작 (가드 통과 시에만 · dry=true 면 실제 클릭 없이 확인) ── */
  function tryLaunch(src, dry) {
    var st = window.__rk872 && window.__rk872.state ? window.__rk872.state() : null;
    if (!st) return { ok: false, error: 'no872' };
    if (st.blocked) { guardPrompt(st.blocked); return { ok: false, blocked: st.blocked }; }
    if (dry) return { ok: true, dry: true, href: st.href, dest: st.dest, nav: st.nav, via: src || '' };
    var go = id('rk872NavGo');
    var before = (st.counters && st.counters.navStarts) || 0;
    if (go) { try { go.click(); } catch (e0) {} }
    var after = window.__rk872.state();
    return { ok: !!(after.counters && after.counters.navStarts > before), href: after.href, navStarts: after.counters ? after.counters.navStarts : 0, dest: after.dest, via: src || '' };
  }

  /* ── 9. 지도 무대 크기 추적 — 타일 100% 채움 (v892) ────────────────────────
     무대(#rk872Stage) 높이가 CSS 변수(--rk891-map-h · transition .2s)로 바뀔 때
     기존 renderMap 타일은 옛 높이만큼만 그려져 지도 아래가 창백한 하늘색으로 남았다.
     ResizeObserver + 220ms 디바운스로 크기가 «멈춘» 순간 __rk872.renderMap() 재그리기. */
  var redrawT = 0;
  function stageKey() {
    var st = id('rk872Stage'); if (!st) return '';
    return st.clientWidth + 'x' + st.clientHeight;
  }
  function redrawMap(forceRoute) {
    if (!S.open) return;
    try { if (window.__rk872 && typeof window.__rk872.renderMap === 'function') window.__rk872.renderMap(); } catch (e0) {}
    if (forceRoute && S.dest) { try { drawRoute(true); } catch (e1) {} }
  }
  function scheduleRedraw() {
    if (redrawT) { clearTimeout(redrawT); redrawT = 0; }
    redrawT = setTimeout(function () {
      redrawT = 0;
      if (!S.open) return;
      var k = stageKey(); if (!k || k === '0x0') return;
      if (k === S.renderedKey) return;
      S.renderedKey = k;
      S.mapRedraws++;
      redrawMap(true);
    }, 220);
  }
  function installStageRO() {
    var st = id('rk872Stage');
    if (!st || !window.ResizeObserver || st.__rk891ro) return;
    st.__rk891ro = 1;
    try { new ResizeObserver(function () { scheduleRedraw(); }).observe(st); } catch (e0) {}
  }

  /* ── 9b. 키보드 말림 — visualViewport 실측으로 지도 높이(--rk891-map-h) 계산 ── */
  function vvApply() {
    try {
      var root = id('rk872Root'); if (!root || !S.open) return;
      var vv = window.visualViewport;
      var vh = Math.round((vv && vv.height) || window.innerHeight || 0);
      var vt = Math.round((vv && vv.offsetTop) || 0);
      if (vh < 80) return;
      var q = id('rk891Q');
      var focused = !!(q && document.activeElement === q);
      if (!S.kb) S.fullH = Math.max(S.fullH || 0, vh);
      var shrunk = ((S.fullH || 0) - vh) > 80;
      var kb = !!(shrunk && (focused || S.kb));
      var stage = id('rk872Stage'), search = id('rk891Search');
      var rootTop = root.getBoundingClientRect().top;
      var stTop = stage ? (stage.getBoundingClientRect().top - rootTop) : 58;
      var mTop = 0;
      if (search) { var cs = getComputedStyle(search); mTop = parseFloat(cs.marginTop) || 0; }
      var searchH = search ? search.getBoundingClientRect().height : 62;
      /* v898 (#222456) — 하단 중복 «← 뒤로» 제거로 회수한 높이를 지도 무대에 그대로 배정
         (foot 은 CSS flex:0 0 auto → 자연 높이 실측 · 자판 열림이면 foot 숨김이라 0) */
      var foot = id('rk891Foot');
      var footH = 0;
      if (foot && getComputedStyle(foot).display !== 'none') footH = Math.round(foot.getBoundingClientRect().height) || 0;
      /* v900 50번 — TMAP 100% 풀스크린: 지도 무대(#rk872Stage)가 보이는 화면(visualViewport)을
         위~아래·좌~우 끝까지 덮는다(inset:0). 검색바·레키 마이크는 지도 위 플로팅이라 높이를 빼지 않는다. */
      var h = Math.max(120, Math.round(vh));
      var prevH = S.mapH;
      root.style.setProperty('--rk891-vvh', vh + 'px');
      root.style.setProperty('--rk891-vvt', vt + 'px');
      root.style.setProperty('--rk891-map-h', h + 'px');
      if (root.classList.contains('rk891-kb') !== kb) root.classList.toggle('rk891-kb', kb);
      S.kb = kb; S.mapH = h;
      S.vv = { h: vh, top: vt, kb: kb, mapH: h, topH: Math.round(stTop), searchH: Math.round(searchH), footH: footH, fullH: S.fullH, focused: focused };
      if (prevH !== h || kb) scheduleRedraw();
      if (S.dest && !kb && S.drewKey.indexOf('|kb') > 0) drawRoute(false);
    } catch (e0) {}
  }

  /* ── 10. 레키 마이크 영상(투명 알파 webm) 검사 — rk-home103 / rk-camrekki 와 같은 규칙 ── */
  function alphaOk(v) {
    try {
      var vw = v.videoWidth | 0, vh = v.videoHeight | 0;
      if (!vw || !vh) return false;
      var c = document.createElement('canvas'); c.width = 24; c.height = 24;
      var x = c.getContext('2d', { willReadFrequently: true });
      if (!x) return false;
      x.clearRect(0, 0, 24, 24);
      x.drawImage(v, 0, 0, 24, 24);
      var d = x.getImageData(0, 0, 1, 1).data, d2 = x.getImageData(23, 23, 1, 1).data,
          d3 = x.getImageData(23, 0, 1, 1).data, d4 = x.getImageData(0, 23, 1, 1).data;
      return Math.max(d[3], d2[3], d3[3], d4[3]) <= 16;
    } catch (e) { return false; }
  }
  function tryPlay(v) { try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
  function micInit() {
    /* v904 — bind() 의 클릭 가드(__rk891b)와 같은 이름을 써서 micInit 이 늘 조기 반환하던 충돌 수리:
       별도 가드(__rk891mic)로 분리 → 원형 마이크의 공식 레키 알파 영상(.rk891-mvid)이 실제로 재생된다 */
    var b = id('rk891Mic'); if (!b || b.__rk891mic) return;
    b.__rk891mic = 1;
    var v = b.querySelector('.rk891-mvid');
    if (!v) return;
    function check() {
      if (reduced()) { b.classList.remove('rk891-vok'); return; }
      if (b.classList.contains('rk891-vok')) return;
      if (v.readyState < 2) return;
      S.alphaTries++;
      if (alphaOk(v)) { b.classList.add('rk891-vok'); S.micVok = true; tryPlay(v); }
    }
    v.addEventListener('loadeddata', check);
    v.addEventListener('playing', check);
    v.addEventListener('canplay', check);
    v.addEventListener('error', function () { b.classList.remove('rk891-vok'); S.micVok = false; }, true);
    tryPlay(v);
    var tries = 0;
    var tm = setInterval(function () { tries++; check(); if (b.classList.contains('rk891-vok') || tries > 40) clearInterval(tm); }, 150);
    setInterval(function () { if (b.classList.contains('rk891-vok') && v.paused) tryPlay(v); }, 2500);
  }

  /* ── 11. 열림/닫힘 ─────────────────────────────────────────────────────── */
  function onOpen() {
    if (S.open) return;
    S.open = true;
    S.fullH = Math.round((window.visualViewport && window.visualViewport.height) || window.innerHeight || 0);
    S.kb = false;
    S.voiceLast = ''; S.voiceErr = '';
    var root = id('rk872Root'); if (root) root.classList.remove('rk891-kb');
    clearDestination(true);
    var q = id('rk891Q'); if (q) q.value = '';
    showHint('', '', 0); updateClear(); cancelCountdown(true); setListening(false);
    bind();      /* rk872.open() → buildDom() 이 끝난 뒤에야 검색창·마이크·길안내 요소가 생기므로 여기서 다시 바인딩(idempotent) */
    micInit();
    installStageRO();
    S.renderedKey = '';
    vvApply();
    setTimeout(vvApply, 60); setTimeout(vvApply, 350);
    setTimeout(scheduleRedraw, 80); setTimeout(scheduleRedraw, 420); setTimeout(scheduleRedraw, 720);
  }
  function onClose() {
    if (!S.open) return;
    S.open = false; S.kb = false;
    stopVoice(); cancelCountdown(true); clearDestination(true);
    var root = id('rk872Root'); if (root) root.classList.remove('rk891-kb');
  }
  function wrap872() {
    var r = window.__rk872; if (!r || r.__rk891w) return;
    var o = r.open, c = r.close;
    r.open = function () { var out = o.apply(this, arguments); try { onOpen(); } catch (e0) {} return out; };
    r.close = function () { var out = c.apply(this, arguments); try { onClose(); } catch (e1) {} return out; };
    r.__rk891w = 1;
  }
  /* rk872 쪽에서 목적지가 바뀐 경우(검증 API setMotion 등)도 우리 상태·경로와 맞춘다 */
  function syncDest() {
    var st = (window.__rk872 && window.__rk872.state) ? window.__rk872.state() : null;
    if (!st || !st.open) return;
    var d = st.dest;
    if (!d) {
      if (S.dest) { S.dest = null; S.route = null; S.routeKey = ''; S.drewKey = ''; S.routeSeq++; var host = id('rk891Route'); if (host) { host.hidden = true; host.innerHTML = ''; } }
      return;
    }
    if (!S.dest || Number(S.dest.lat).toFixed(5) !== Number(d.lat).toFixed(5) || Number(S.dest.lng).toFixed(5) !== Number(d.lng).toFixed(5)) {
      S.dest = { name: clean(d.name || '도착지'), lat: Number(d.lat), lng: Number(d.lng) };
      S.route = null; S.routeKey = ''; S.drewKey = '';
      computeRoute(S.dest);
    }
  }
  function watch() {
    var root = id('rk872Root');
    var openNow = !!(root && !root.hidden);
    if (openNow && !S.open) onOpen();
    else if (!openNow && S.open) onClose();
    if (S.open) { vvApply(); syncDest(); syncHintLift(); syncNowBtn(); }
  }

  /* ── 12. 이벤트 ────────────────────────────────────────────────────────── */
  function bind() {
    var q = id('rk891Q');
    if (q && !q.__rk891b) {
      q.__rk891b = 1;
      q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); try { q.blur(); } catch (e0) {} doSearch(q.value); } });
      q.addEventListener('input', function () { updateClear(); });
      q.addEventListener('focus', function () { setTimeout(vvApply, 30); setTimeout(vvApply, 220); });
      q.addEventListener('blur', function () { setTimeout(vvApply, 30); setTimeout(vvApply, 220); });
    }
    var sbtn = id('rk891SearchBtn');
    if (sbtn && !sbtn.__rk891b) {
      sbtn.__rk891b = 1;
      sbtn.addEventListener('click', function (e) { e.preventDefault(); var qq = id('rk891Q'); if (qq) { try { qq.blur(); } catch (e0) {} } doSearch(qq ? qq.value : ''); });
    }
    var clr = id('rk891Clear');
    if (clr && !clr.__rk891b) {
      clr.__rk891b = 1;
      clr.addEventListener('click', function (e) { e.preventDefault(); var qq = id('rk891Q'); if (qq) qq.value = ''; updateClear(); clearDestination(false); });
    }
    var mic = id('rk891Mic');
    if (mic && !mic.__rk891b) {
      mic.__rk891b = 1;
      mic.addEventListener('click', function (e) { e.preventDefault(); toggleVoice(); });
    }
    var cdx = id('rk891CdX');
    if (cdx && !cdx.__rk891b) {
      cdx.__rk891b = 1;
      cdx.addEventListener('click', function (e) { e.preventDefault(); cancelCountdown(false); });
    }
    /* v902 (66번) — «[지금 TMAP 열기 →]» 큰 원터치 버튼: 직접 클릭이라야 안드로이드 크롬이 intent:// 를 통과시킨다 */
    var nowB = id('rk891Now');
    if (nowB && !nowB.__rk891b) {
      nowB.__rk891b = 1;
      nowB.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        S.nowClicks++;
        var res = tryLaunch('now');
        S.lastNowClick = { at: now(), ok: !!(res && res.ok), href: (res && res.href) ? res.href : '', navStarts: (res && res.navStarts) ? res.navStarts : 0, via: 'now' };
        try { window.__rk891NowClick = S.lastNowClick; } catch (eN0) {}
        if (res && res.ok) hideNowBtn();
      });
    }
    if (window.visualViewport) {
      try { window.visualViewport.addEventListener('resize', vvApply); window.visualViewport.addEventListener('scroll', vvApply); } catch (e0) {}
    }
    window.addEventListener('resize', function () { vvApply(); if (S.dest) drawRoute(true); });
    window.addEventListener('orientationchange', function () { setTimeout(function () { vvApply(); if (S.dest) drawRoute(true); }, 80); });
  }

  /* ── 13. 상태 (검증용) ─────────────────────────────────────────────────── */
  function state() {
    var root = id('rk872Root');
    var r872 = (window.__rk872 && window.__rk872.state) ? window.__rk872.state() : null;
    var q = id('rk891Q'), mic = id('rk891Mic'), pill = id('rk891SearchPill'), hint = id('rk891Hint'), card = id('rk891RouteCard'), rl = id('rk891Route'), cd = id('rk891Cd'), search = id('rk891Search'), foot = id('rk891Foot'), stage = id('rk872Stage');
    function R(el) { if (!el) return null; var r = el.getBoundingClientRect(); return [Math.round(r.left * 10) / 10, Math.round(r.top * 10) / 10, Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10, Math.round(r.right * 10) / 10, Math.round(r.bottom * 10) / 10]; }
    function vis(el) { if (!el) return false; var c = getComputedStyle(el); var r = el.getBoundingClientRect(); return !el.hidden && c.display !== 'none' && c.visibility !== 'hidden' && r.width > 1 && r.height > 1; }
    return {
      ver: VER, open: !!(r872 && r872.open), kb: !!(root && root.classList.contains('rk891-kb')),
      q: q ? q.value : '', dest: S.dest, route: S.route ? { km: S.route.km, min: S.route.min, straight: !!S.route.straight, pts: S.route.coords.length } : null,
      routeLoading: S.routeLoading, geocoding: S.geocoding,
      meta: (id('rk891Meta') || {}).textContent || '', destLabel: (id('rk872Dest') || {}).textContent || '',
      hint: hint ? { shown: vis(hint), text: clean(hint.textContent), cls: hint.className, lift: hint.getAttribute('data-lift') || '', pos: (function () { var c = hint ? getComputedStyle(hint) : null; return c ? c.position : ''; })() } : null,
      geo: S.geoInfo, lastSearch: S.lastSearch || null, region: S.region || null,
      map: { redraws: S.mapRedraws, renderedKey: S.renderedKey, stageKey: stageKey(), tiles: (document.querySelectorAll('#rk872Map .rk872-tile').length), mapEl: (function () { var m = id('rk872Map'); if (!m) return null; return [m.clientWidth, m.clientHeight]; })() },
      card: { shown: vis(card), rect: R(card) },
      routeLayer: { shown: vis(rl), tiles: (rl ? rl.querySelectorAll('.rk891-tile').length : 0), polylines: (rl ? rl.querySelectorAll('polyline').length : 0), pins: (rl ? rl.querySelectorAll('.rk891-dpin').length : 0), zoom: S.lastZoom || 0, key: S.drewKey },
      rects: { root: R(root), top: R(id('rk872Top')), stage: R(stage), search: R(search), pill: R(pill), foot: R(foot), mic: R(mic), hint: R(hint), card: R(card) },
      mic: { shown: vis(mic), listening: S.listening, vok: !!(mic && mic.classList.contains('rk891-vok')), pressed: mic ? mic.getAttribute('aria-pressed') : null, lb: (id('rk891MicLb') || {}).textContent || '', waves: mic ? Array.prototype.slice.call(mic.querySelectorAll('.rk891-wave')).map(function (w) { return getComputedStyle(w).animationName; }) : [] },
      back: { shown: !!id('rk872Back'), rect: R(id('rk872Back')) },
      pillPulse: !!(pill && pill.classList.contains('is-pulse')), activeEl: document.activeElement ? (document.activeElement.id || document.activeElement.tagName) : null,
      voice: { last: S.voiceLast, err: S.voiceErr, supported: recSupported() },
      countdown: { active: S.cdActive, left: S.cdLeft, shown: vis(cd), text: cd ? clean(cd.textContent) : '', done: S.cdDone },
      now: (function () { var nb = id('rk891Now'); return { shown: vis(nb), hidden: nb ? !!nb.hidden : null, text: nb ? clean(nb.textContent) : '', nav: nb ? (nb.getAttribute('data-nav') || '') : '', rect: R(nb), shownCount: S.nowShown, clicks: S.nowClicks, lastClick: S.lastNowClick || null, z: nb ? (getComputedStyle(nb).zIndex || '') : '' }; })(),
      guard: { count: S.guardCount, last: S.lastGuard },
      vv: S.vv, mapH: S.mapH,
      r872: r872 ? { dest: r872.dest, blocked: r872.blocked, href: r872.blocked ? '#' : r872.href, nav: r872.nav, counters: r872.counters, lastNavTry: r872.lastNavTry, lastNavBlocked: r872.lastNavBlocked, forwardFallback: r872.forwardFallback, forwardFallbackUsed: r872.forwardFallbackUsed, orderCount: r872.orderCount, items: r872.items, phase: r872.phase, navGoHref: r872.navGoHref } : null,
      docSW: document.documentElement.scrollWidth, vw: window.innerWidth, vh: window.innerHeight,
      vvh: window.visualViewport ? Math.round(window.visualViewport.height) : window.innerHeight
    };
  }

  /* ── 14. 시작 ──────────────────────────────────────────────────────────── */
  function init() {
    wrap872();
    bind();
    micInit();
    watch();
    setInterval(watch, 250);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 0); });
  else setTimeout(init, 0);

  window.__rk891 = {
    ver: VER, HINT_GUARD: HINT_GUARD,
    state: state, search: function (t) { return doSearch(t); }, voiceText: handleVoiceText, clear: clearDestination,
    setDest: setDestination, launch: tryLaunch, guardPrompt: guardPrompt, vvApply: vvApply,
    startVoice: startVoice, stopVoice: stopVoice, toggleVoice: toggleVoice, cancelCountdown: cancelCountdown,
    startCountdown: startCountdown, drawRoute: function () { drawRoute(true); return state(); },
    showNowBtn: showNowBtn, hideNowBtn: hideNowBtn,
    norm: normalizeKoAddr, addrLike: addrLike, geocode: geocode, scheduleRedraw: scheduleRedraw
  };
})();
