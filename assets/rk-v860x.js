/*! rk-v860x.js — v860x 「53·55·56·58·59·60·61」 + 척척이 4항목 + #202614/#202636 로그 보강 — 로컬 미리보기 전용 (커밋·푸시·배포 금지)
   53 내 주변 CCTV — 카드 실행 시 고속도로 기본 즉시 · 반경 15→30→45 자동 확장 · 홈에서 주소목록만 프리페치(영상 스트림 0)
   55 도로 CCTV 상단 1줄 좌우 스크롤 바 + 실행 중 불빛점 + 🔍 검색 슬라이드 오픈 + 하단 중복 버튼 정리
   56 전역 미세 진동(8ms) + Web Audio 작은 톡 소리 + 무음 토글 스위치
   58 톡방/대화방 홈 튕김 차단(LIFO) · 톡방 글 누락 로그 보강
   59 레키 채팅·대화방 아이콘 최신 움직이는 투명 레키로 교체(폴백 rekki-mascot/rekki_hair_official.webp)
   60 직전 사진 컨텍스트(photoContext) 를 채팅 API 에 실어 보냄 · ui_err 로그
   61 만능 카메라 낱장 연속 촬영 · [패스/취소] [다시 찍기] · 제목 알약 겹침 해소 (카메라 본체 패치는 rk-talk-cam-v803/rk-v844)
   검증용: window.__rk860x = { ver, state(), tick(), prefetchCctv(), toggleSound(), cancelCam(), reshootCam(), logUiErr() } */
(function () {
  'use strict';
  if (window.__rk860x) return;
  var V = '860x';
  var H = document.documentElement;
  var API = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var REKKI_PNG = 'assets/rekki-mascot/rekki_hair_official.webp?v=860x';
  var REKKI_WEBM = 'assets/rekki-mascot/01_wave_greet.webm?v=860x';
  var REKKI_ROOM_WEBM = 'assets/rekki-mascot/01_wave_greet.webm?v=860x';
  var SND_KEY = 'rk860x_sound_v1';

  var X = {
    ticks: 0, errs: [],
    cctv: { pref: null, prefBusy: 0, prefFetches: 0, prefHits: 0, radiusTries: [], lastRadius: 0, lastKey: '', lastItems: -1, emptyShown: 0, cardHw: 0, loadingAt: 0, watchDone: 0 },
    sndOn: true, toks: 0, vibs: 0, lastQuiet: 0, sndClicks: 0,
    bounceBlocked: 0, lastBounce: null, openViewWrapped: false,
    stepsTop: 0, camRowBuilt: false,
    avVideos: 0, avStatic: 0, avFixes: 0,
    searchOpen: false, barBuilt: false, barClicks: 0,
    photoCtx: null, photoCtxAt: 0,
    sid: '', chatTurns: 0, chatFallbackLogs: 0, lastTurn: null,
    errThr: {}, errThrSkip: 0, errSent: 0, errWindowAt: 0, errCount: 0
  };
  try { X.sndOn = localStorage.getItem(SND_KEY) !== '0'; } catch (eS0) {}

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function rectOf(el) { try { if (!el) return null; var r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; } catch (e) { return null; } }
  function vis(el) { var r = rectOf(el); return !!(r && r.w > 0 && r.h > 0); }
  function viewNow() { try { return (window.__talk && window.__talk.state && window.__talk.state.view) || ''; } catch (e) { return ''; } }
  function clickId(x) { var e = id(x); if (e) { try { e.click(); return true; } catch (e1) {} } return false; }
  function setHA(k, v) { try { if (v == null || v === '') H.removeAttribute(k); else H.setAttribute(k, v); } catch (e) {} }

  /* ══════════════════════════════════════════════════════════════════════════
     #202636 — UI 오류 1줄 로그(kind:'ui_err' · throttle) + 개인번호 마스킹은 서버 chatMask
     ══════════════════════════════════════════════════════════════════════════ */
  function logUiErr(code, detail) {
    try {
      var t = now();
      code = String(code || 'err').replace(/[^a-z0-9_\-]/gi, '').slice(0, 40) || 'err';
      if (X.errThr[code] && (t - X.errThr[code]) < 20000) { X.errThrSkip++; return false; }
      if ((t - X.errWindowAt) > 60000) { X.errWindowAt = t; X.errCount = 0; }
      if (X.errCount >= 15) { X.errThrSkip++; return false; }
      X.errThr[code] = t; X.errCount++; X.errSent++;
      var det = String(detail == null ? '' : detail).replace(/\s+/g, ' ').slice(0, 180);
      var payload = JSON.stringify({ sid: X.sid || 'ui', ts: t, kind: 'ui_err', user: 'UI 오류 ' + code, reply: det || code, action: code, intent: 'ui_err', via: 'rule', ver: V });
      try {
        var of = window.__rk860xOrigFetch || window.fetch;
        var p = of.call(window, API + '/api/chat-log', { method: 'POST', mode: 'cors', keepalive: true, cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: payload });
        if (p && p.catch) p.catch(function () {});
      } catch (e0) {}
      return true;
    } catch (e1) { return false; }
  }
  function installErrorHooks() {
    try {
      window.addEventListener('error', function (ev) {
        try {
          var m = (ev && (ev.message || (ev.error && ev.error.message))) || 'error';
          /* v879 — ResizeObserver 루프 알림은 브라우저 경고(실제 JS 오류 아님) → js_error 수집기에서 무시 */
          if (/ResizeObserver loop (?:completed with undelivered notifications|limit exceeded)/i.test(String(m))) return;
          var src = (ev && ev.filename) ? (' @ ' + String(ev.filename).split('/').pop() + ':' + (ev.lineno || 0)) : '';
          logUiErr('js_error', String(m) + src);
        } catch (e0) {}
      });
      window.addEventListener('unhandledrejection', function (ev) {
        try { var r = ev && ev.reason; logUiErr('promise', (r && (r.message || r)) || 'rejection'); } catch (e0) {}
      });
    } catch (e1) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     53 — /api/cctv 반경 자동 확장(15→30→45) + 홈 프리페치(주소 목록만, 스트림 0)
     ══════════════════════════════════════════════════════════════════════════ */
  function cctvParseUrl(u) {
    try {
      var x = new URL(u, location.href);
      var g = function (k) { return x.searchParams.get(k) || ''; };
      return { base: x.origin + x.pathname, lat: g('lat'), lng: g('lng'), radius: Number(g('radiusKm') || 15), limit: g('limit') || '12', kw: g('kw'), road: g('road') };
    } catch (e) { return null; }
  }
  function cctvKeyOf(p) { return [p.lat, p.lng, p.road, p.kw, p.limit].join('|'); }
  function cctvUrl(p, radius) {
    return p.base + '?lat=' + encodeURIComponent(p.lat) + '&lng=' + encodeURIComponent(p.lng) + '&radiusKm=' + radius + '&limit=' + encodeURIComponent(p.limit)
      + (p.kw ? ('&kw=' + encodeURIComponent(p.kw)) : '') + (p.road ? ('&road=' + encodeURIComponent(p.road)) : '');
  }
  function jsonResp(obj, status) {
    try { return new Response(JSON.stringify(obj), { status: status || 200, headers: { 'Content-Type': 'application/json; charset=utf-8' } }); }
    catch (e) { return { ok: true, json: function () { return Promise.resolve(obj); }, text: function () { return Promise.resolve(JSON.stringify(obj)); }, status: 200 }; }
  }
  function cctvFetchRadius(p, r, of) {
    var u = cctvUrl(p, r);
    var pr;
    try { pr = of.call(window, u, { method: 'GET', cache: 'no-store' }); } catch (e0) { return Promise.resolve(null); }
    return Promise.resolve(pr).then(function (res) {
      if (!res || !res.ok) return null;
      return res.json().catch(function () { return null; }).then(function (j) {
        if (j) { X.cctv.radiusTries.push(r); X.cctv.lastRadius = r; }
        return j;
      });
    }).catch(function () { return null; });
  }
  function cctvCount(j) { return (j && j.items && j.items.length) ? j.items.length : 0; }
  function cctvSmartFetch(url, init, of) {
    var p = cctvParseUrl(url);
    if (!p) return of.call(window, url, init);
    var key = cctvKeyOf(p);
    X.cctv.lastKey = key;
    if (X.cctv.pref && X.cctv.pref.key === key && (now() - X.cctv.pref.at) < 300000) {
      X.cctv.prefHits++;
      X.cctv.lastItems = cctvCount(X.cctv.pref.body);
      return Promise.resolve(jsonResp(X.cctv.pref.body));
    }
    return cctvFetchRadius(p, p.radius, of).then(function (j0) {
      if (!j0) return null;
      if (cctvCount(j0) >= 2 || p.kw || p.radius >= 45) return j0;
      return cctvFetchRadius(p, 30, of).then(function (j30) {
        if (cctvCount(j30) >= 2) return j30;
        return cctvFetchRadius(p, 45, of).then(function (j45) {
          if (cctvCount(j45) >= 2) return j45;
          var best = j0;
          [j30, j45].forEach(function (a) { if (cctvCount(a) > cctvCount(best)) best = a; });
          return best;
        });
      });
    }).then(function (j) {
      if (!j) return jsonResp({ ok: false, items: [], delayed: true });
      X.cctv.lastItems = cctvCount(j);
      if (p.road === 'hw' && p.radius === 15 && !X.cctv.pref) {
        X.cctv.pref = { key: key, at: now(), body: j };
      }
      return jsonResp(j);
    });
  }
  function cctvPos() {
    try { if (window.__rk829 && window.__rk829.pos && isFinite(window.__rk829.pos.lat)) return { lat: window.__rk829.pos.lat, lng: window.__rk829.pos.lng }; } catch (e0) {}
    try {
      var j = JSON.parse(localStorage.getItem('rk_cctv_pos_v1') || 'null');
      if (j && isFinite(Number(j.lat)) && isFinite(Number(j.lng))) return { lat: Number(j.lat), lng: Number(j.lng) };
    } catch (e1) {}
    return null;
  }
  function prefetchCctv() {
    if (X.cctv.pref && (now() - X.cctv.pref.at) < 300000) return false;
    if (X.cctv.prefBusy) return false;
    var pos = cctvPos();
    if (!pos) return false;
    var p = { base: API + '/api/cctv', lat: Number(pos.lat).toFixed(5), lng: Number(pos.lng).toFixed(5), limit: '12', kw: '', road: 'hw' };
    var key = cctvKeyOf(p);
    if (X.cctv.pref && X.cctv.pref.key === key && (now() - X.cctv.pref.at) < 300000) return false;
    X.cctv.prefBusy = 1; X.cctv.prefFetches++;
    var of = window.__rk860xOrigFetch || window.fetch;
    var pr;
    try { pr = of.call(window, cctvUrl(p, 15), { method: 'GET', cache: 'no-store' }); } catch (e0) { X.cctv.prefBusy = 0; return false; }
    Promise.resolve(pr).then(function (res) { return res && res.ok ? res.json() : null; }).then(function (j) {
      X.cctv.prefBusy = 0;
      if (j && j.ok && cctvCount(j) > 0) {
        X.cctv.pref = { key: key, at: now(), body: j };
        try { window.__rk860xPrefetch = { at: now(), n: cctvCount(j), key: key }; } catch (eP0) {}
      }
    }).catch(function () { X.cctv.prefBusy = 0; });
    return true;
  }
  function wrapFetch() {
    if (window.__rk860xFetchWrap) return;
    var of = window.fetch;
    if (typeof of !== 'function') return;
    window.__rk860xOrigFetch = of;
    window.__rk860xFetchWrap = 1;
    window.fetch = function (input, init) {
      var url = '', method = 'GET', bodyStr = '', changed = false;
      try {
        url = (typeof input === 'string') ? input : ((input && input.url) || '');
        method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
        if (init && typeof init.body === 'string') bodyStr = init.body;
      } catch (e0) {}
      /* 세션 ID 를 요청 본문에서 기억해 ui_err/vision 로그에 붙인다 */
      try {
        if (bodyStr && bodyStr.indexOf('"sid"') >= 0) {
          var bj = JSON.parse(bodyStr);
          if (bj && bj.sid) X.sid = String(bj.sid).slice(0, 40);
        }
      } catch (eS) {}
      /* 사진 판독 /AI 에는 sid 를 붙인다 (#202614 판독 로그 세션 연결) */
      if (method === 'POST' && /\/api\/vision\b/.test(url) && bodyStr && bodyStr.indexOf('{"') === 0) {
        try {
          var vb = JSON.parse(bodyStr);
          if (vb && !vb.sid && X.sid) { vb.sid = X.sid; var nb = JSON.stringify(vb); init = Object.assign({}, init, { body: nb }); bodyStr = nb; changed = true; }
        } catch (eV) {}
      }
      /* 58·60 — 채팅·의도 요청에 직전 업로드 사진 컨텍스트를 실어 보낸다(사진 재요청 없이 후속 질답) */
      if (method === 'POST' && X.photoCtx && (now() - X.photoCtxAt) < 600000 && bodyStr && bodyStr.indexOf('"query"') >= 0) {
        try {
          var cb = JSON.parse(bodyStr);
          if (cb && cb.query && !cb.photoContext) {
            cb.photoContext = X.photoCtx;
            var nb2 = JSON.stringify(cb);
            init = Object.assign({}, init, { body: nb2 });
            bodyStr = nb2;
            changed = true;   /* v906 101번 — 고친 본문을 실제 전송에 실어 보낸다(기존: 로컬 init 만 바꾸고 원래 arguments 를 보내 photoContext 가 빠졌음) */
            X.photoCtxSends = (X.photoCtxSends || 0) + 1;
          }
        } catch (eC) {}
      }
      if (method === 'GET' && /\/api\/cctv\?/.test(url) && !/\/api\/cctv\/stream/.test(url)) {
        try { return cctvSmartFetch(url, init, of); } catch (e1) {}
      }
      var pr;
      try { pr = changed ? of.call(this, input, init) : of.apply(this, arguments); } catch (e2) { return Promise.reject(e2); }
      /* AI 스트리밍/일반 응답이 오면 서버가 chat-logs 에 남긴 것으로 표시 */
      if (method === 'POST' && /^(?:https:\/\/[^/]+)?\/$/.test(url.replace(/^https?:\/\/[^/]+/, '')) && X.lastTurn) {
        // URL 이 루트(/) 인 채팅 요청
      }
      try {
        if (method === 'POST' && X.lastTurn && /\/api\/vision\b/.test(url)) {
          pr.then(function (res) { if (!res || !res.ok) logUiErr('vision_http_' + (res ? res.status : 'x'), 'vision fetch not ok'); return res; }).catch(function (e) { logUiErr('vision_net', String((e && e.message) || e)); throw e; });
          return pr;
        }
      } catch (e3) {}
      return pr;
    };
  }

  /* ══════════════════════════════════════════════════════════════════════════
     53 — 카드 실행 시 고속도로 기본 즉시 · 빈 탭 [전체 보기] · 로딩 워치독
     ══════════════════════════════════════════════════════════════════════════ */
  function forceCctvHw() {
    try {
      if (window.__rk860 && typeof window.__rk860.setCctvFilter === 'function') {
        window.__rk860.setCctvFilter('hw', { resetPlace: false });
        return true;
      }
    } catch (e0) {}
    return false;
  }
  function installCctvCardHook() {
    try {
      document.addEventListener('click', function (e) {
        var t = e.target; if (!t || !t.closest) return;
        var card = t.closest('.tr-pf-card[data-pf="cctv"]');
        if (!card) return;
        if (t.closest('.tr-pf-fav')) return;
        if (!card.classList.contains('is-c')) return;
        X.cctv.cardHw++;
        try { window.__rk860xCardHw = { at: now(), road: 'hw' }; } catch (eH0) {}
        forceCctvHw();
      }, true);
    } catch (e1) {}
  }
  function tickCctvView() {
    if (viewNow() !== 'cctv') { X.cctv.loadingAt = 0; return; }
    var grid = id('cctvGrid'); if (!grid) return;
    /* 주소 목록만 있는 빈 탭이면 [전체 보기 (고속도로)] 버튼을 붙인다(빈 탭 방지) */
    var emp = q('.tr-cctv-empty', grid);
    if (emp && !q('.rk860x-allbtn', emp)) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'rk860x-allbtn'; b.textContent = '전체 보기 (고속도로)';
      b.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); X.cctv.emptyShown++; forceCctvHw(); });
      emp.appendChild(b);
      X.cctv.emptyShown++;
    }
    /* 로딩이 8초 넘게 남아 있으면(빈 탭 스피너 잠금) 전체 보기로 풀어 준다 */
    var ld = q('.tr-cctv-loading', grid) || q('[data-cctv-loading]', grid);
    if (ld && !grid.querySelector('.tr-cctv-card')) {
      if (!X.cctv.loadingAt) X.cctv.loadingAt = now();
      if (now() - X.cctv.loadingAt > 8000) {
        X.cctv.loadingAt = 0; X.cctv.watchDone++;
        grid.innerHTML = '<div class="tr-cctv-empty rk860x-empty">주변 도로 영상이 아직 없어요.<button type="button" class="rk860x-allbtn" data-rk860x-all="1">전체 보기 (고속도로)</button></div>';
        var ab = q('.rk860x-allbtn', grid);
        if (ab) ab.addEventListener('click', function (ev) { ev.preventDefault(); forceCctvHw(); });
      }
    } else if (!ld) { X.cctv.loadingAt = 0; }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     55 — 도로 CCTV 상단 1줄 좌우 스크롤 바 + 실행 중 불빛점 + 🔍 검색 슬라이드
     ══════════════════════════════════════════════════════════════════════════ */
  var CTOP_DEFS = [
    ['live', '실시간'], ['arch', '녹화 검색'], ['fav', '＋ 관심 CCTV'], ['mv', '상황실'],
    ['mon', '모니터'], ['add', '＋ 화면'], ['list', '2-1 목록'], ['chat', '채팅'], ['search', '🔍 검색'], ['guide', '2-2 설명서']
  ];
  function cctvSheetOpen() {
    var s = id('cctv-sheet');
    if (!s) return false;
    if (s.hidden) return false;
    return vis(s);
  }
  function onCtopClick(e) {
    var b = e.target && e.target.closest ? e.target.closest('.rk860x-ctop-btn') : null;
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var a = b.getAttribute('data-xact'); X.barClicks++;
    X.lastBarAct = { act: a, at: now() };
    if (a === 'live') clickId('cctv-tab-live');
    else if (a === 'arch') clickId('cctv-tab-arch');
    else if (a === 'fav') clickId('cctv-favadd');
    else if (a === 'mv') clickId('cctv-mvbtn');
    else if (a === 'mon') clickId('cctv-tb782-1');
    else if (a === 'add') clickId('cnvb-add');
    else if (a === 'list') clickId('cctv-tb782-2');
    else if (a === 'chat') clickId('cnvb-chat');
    else if (a === 'guide') clickId('cctv-tb782-3');
    else if (a === 'search') toggleSearchRow(!X.searchOpen);
  }
  function toggleSearchRow(open) {
    X.searchOpen = !!open;
    var row = id('rk860xSearchRow');
    if (row) {
      row.hidden = !X.searchOpen;
      row.classList.toggle('is-open', X.searchOpen);
      if (X.searchOpen) { try { var inp = id('rk860xQ'); if (inp) setTimeout(function () { try { inp.focus(); } catch (e0) {} }, 60); } catch (e1) {} }
    }
    try { window.__rk860xSearch = { open: X.searchOpen, at: now() }; } catch (e2) {}
  }
  function ensureCctvTopBar() {
    if (!cctvSheetOpen()) { setHA('data-rk860x-cctv', ''); return; }
    setHA('data-rk860x-cctv', '1');
    var tabs = id('cctv-tabs'); if (!tabs) return;
    var bar = id('rk860xCctvTopBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'rk860xCctvTopBar'; bar.className = 'rk860x-ctopbar';
      bar.setAttribute('role', 'toolbar');
      bar.setAttribute('aria-label', '도로 CCTV 통합 메뉴 — 좌우로 밀어 보세요');
      var h = '<div class="rk860x-ctop-scroll" id="rk860xCtopScroll">';
      CTOP_DEFS.forEach(function (d) {
        h += '<button type="button" class="rk860x-ctop-btn" data-xact="' + d[0] + '" aria-pressed="false">'
          + '<i class="rk860x-dot" aria-hidden="true"></i><span>' + esc(d[1]) + '</span>'
          + (d[0] === 'arch' ? '<b class="rk860x-cnt" id="rk860xArchN">0</b>' : '') + '</button>';
      });
      h += '</div>';
      bar.innerHTML = h;
      bar.addEventListener('click', onCtopClick);
      try { tabs.parentNode.insertBefore(bar, tabs.nextSibling); } catch (e0) {}
      X.barBuilt = true;
    }
    if (!id('rk860xSearchRow')) {
      var row = document.createElement('div');
      row.id = 'rk860xSearchRow'; row.className = 'rk860x-srow'; row.hidden = !X.searchOpen;
      row.innerHTML = '<input id="rk860xQ" type="search" autocomplete="off" placeholder="예) 세류사거리" aria-label="지역 이름으로 도로 CCTV 찾기">'
        + '<button type="button" class="rk860x-sbtn" data-sx="qgo">찾기</button>'
        + '<button type="button" class="rk860x-sbtn" data-sx="qhere">현위치</button>';
      row.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-sx]') : null; if (!b) return;
        e.preventDefault(); e.stopPropagation();
        var sx = b.getAttribute('data-sx');
        if (sx === 'qgo') {
          var v = ''; try { v = (id('rk860xQ').value || '').trim(); } catch (e1) {}
          var oq = id('cctv-q'); if (oq) oq.value = v;
          try { if (typeof window.rkCctvSearch === 'function') window.rkCctvSearch(); } catch (e2) {}
          X.lastSearch = { q: v, at: now() };
        } else if (sx === 'qhere') {
          try { if (typeof window.rkCctvHereAgain === 'function') window.rkCctvHereAgain(); else if (typeof window.rkCctvHere === 'function') window.rkCctvHere(); } catch (e3) {}
          X.lastSearch = { q: '현위치', at: now() };
        }
      });
      try { bar.parentNode.insertBefore(row, bar.nextSibling); } catch (e4) {}
    }
    syncCctvTopBar();
  }
  function cctvBtnOn(el) {
    if (!el) return false;
    try { return el.classList.contains('on') || el.classList.contains('is-on') || el.classList.contains('active') || el.getAttribute('aria-selected') === 'true' || el.getAttribute('aria-pressed') === 'true'; } catch (e) { return false; }
  }
  function syncCctvTopBar() {
    var bar = id('rk860xCctvTopBar'); if (!bar) return;
    var split = 0;
    try { var st = window.__rk860t && window.__rk860t.state ? window.__rk860t.state() : null; split = st ? (Number(st.cctvSplit) || 0) : 0; } catch (e0) {}
    var S = {
      live: cctvBtnOn(id('cctv-tab-live')), arch: cctvBtnOn(id('cctv-tab-arch')), fav: cctvBtnOn(id('cctv-favadd')),
      mv: cctvBtnOn(id('cctv-mvbtn')), mon: cctvBtnOn(id('cctv-tb782-1')), list: cctvBtnOn(id('cctv-tb782-2')),
      guide: cctvBtnOn(id('cctv-tb782-3')), search: !!X.searchOpen, add: split > 0, chat: !!X.chatDeep
    };
    if (!S.live && !S.arch && !id('cctv-tab-live')) S.live = true;
    qa('.rk860x-ctop-btn', bar).forEach(function (b) {
      var k = b.getAttribute('data-xact');
      var on = !!S[k];
      if (b.classList.contains('is-run') !== on) b.classList.toggle('is-run', on);
      if (b.getAttribute('aria-pressed') !== (on ? 'true' : 'false')) b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var n = id('rk860xArchN'), an = id('cctv-arch-n');
    if (n && an) { var tx = (an.textContent || '0').trim(); if (n.textContent !== tx) n.textContent = tx; }
    var sb = q('.rk860x-ctop-btn[data-xact="search"]', bar);
    if (sb) sb.classList.toggle('is-run', !!X.searchOpen);
  }

  /* ══════════════════════════════════════════════════════════════════════════
     56 — 전역 미세 진동(8ms) + Web Audio 작은 톡 소리 + 무음 토글
     ══════════════════════════════════════════════════════════════════════════ */
  var AC = null;
  function voiceBusy() {
    try {
      var s = window.__talk && window.__talk.state;
      if (s && (s.rec || s.speaking)) return true;
      var rm = id('rk816lRoom'); if (rm && rm.classList.contains('is-on')) return true;
      if (H.getAttribute('data-rk848-call') === '1') return true;
      if (window.__talkVoiceActive === true) return true;
    } catch (e) {}
    return false;
  }
  function tokSound() {
    try {
      var C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
      if (!AC) AC = new C();
      if (AC.state === 'suspended') { try { AC.resume(); } catch (e0) {} }
      var t0 = AC.currentTime;
      var o = AC.createOscillator(), g = AC.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(1150, t0);
      o.frequency.exponentialRampToValueAtTime(620, t0 + 0.045);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.045, t0 + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.055);
      o.connect(g); g.connect(AC.destination);
      o.start(t0); o.stop(t0 + 0.07);
      X.toks++; try { window.__rk860xToks = X.toks; } catch (e1) {}
      return true;
    } catch (e2) { return false; }
  }
  function feedback() {
    if (!X.sndOn) return false;
    var quiet = voiceBusy();
    if (quiet) { X.lastQuiet = now(); return false; }
    try { if (navigator && typeof navigator.vibrate === 'function') { navigator.vibrate(8); X.vibs++; try { window.__rk860xVibs = X.vibs; } catch (e0) {} } } catch (e1) {}
    tokSound();
    return true;
  }
  function toggleSound() {
    X.sndOn = !X.sndOn; X.sndClicks++;
    try { localStorage.setItem(SND_KEY, X.sndOn ? '1' : '0'); } catch (e0) {}
    paintSoundBtn();
    if (X.sndOn) feedback();
    try { window.__rk860xSound = { on: X.sndOn, at: now() }; } catch (e1) {}
    return X.sndOn;
  }
  function paintSoundBtn() {
    var b = id('rk860xSndBtn'); if (!b) return;
    b.setAttribute('aria-pressed', X.sndOn ? 'true' : 'false');
    b.setAttribute('aria-label', X.sndOn ? '톡 소리·진동 켜짐 — 누르면 무음' : '톡 소리·진동 꺼짐 — 누르면 켜기');
    b.setAttribute('title', '버튼 미세 진동 · 작은 톡 소리');
    var sndSvg = X.sndOn
      ? '<svg viewBox="0 0 24 24" width="14" height="14" style="width:14px;height:14px;vertical-align:-2px" aria-hidden="true" focusable="false"><path d="M12 3.2c-3 0-5 2.4-5 5.2v3.4L5.2 15h13.6L17 11.8V8.4c0-2.8-2-5.2-5-5.2z" fill="#2563eb"/><path d="M9.8 17.2a2.4 2.4 0 0 0 4.4 0" fill="none" stroke="#2563eb" stroke-width="1.8" stroke-linecap="round"/></svg>'
      : '<svg viewBox="0 0 24 24" width="14" height="14" style="width:14px;height:14px;vertical-align:-2px" aria-hidden="true" focusable="false"><path d="M12 3.2c-3 0-5 2.4-5 5.2v3.4L5.2 15h13.6L17 11.8V8.4c0-2.8-2-5.2-5-5.2z" fill="#94a3b8"/><path d="M4.6 4.4l14.8 15.2" fill="none" stroke="#64748b" stroke-width="2" stroke-linecap="round"/><path d="M9.8 17.2a2.4 2.4 0 0 0 4.4 0" fill="none" stroke="#94a3b8" stroke-width="1.8" stroke-linecap="round"/></svg>';
    b.innerHTML = sndSvg + '<span>' + (X.sndOn ? '톡' : '무음') + '</span>';
  }
  function ensureSoundBtn() {
    if (id('rk860xSndBtn')) return id('rk860xSndBtn');
    var top = q('#pfStage .tr-pf-top');
    if (!top) return null;
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'rk860xSndBtn'; b.className = 'tr-pf-chip rk860x-sndbtn';
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); toggleSound(); });
    var brand = q('.tr-pf-chip.brand', top);
    try { if (brand && brand.nextSibling) top.insertBefore(b, brand.nextSibling); else top.appendChild(b); } catch (e0) { top.appendChild(b); }
    paintSoundBtn();
    return b;
  }
  function installFeedbackHook() {
    try {
      document.addEventListener('pointerdown', function (e) {
        try {
          if (!X.sndOn) return;
          var t = e.target; if (!t || !t.closest) return;
          var it = t.closest('button, a, [role="button"], .tr-pf-card, .rk860-roadchip, .rk860x-ctop-btn, .rk860x-sbtn, .rk860x-allbtn, .ct-gbtn, label, input[type="checkbox"], .tr-chat-chip');
          if (!it) return;
          if (it.closest('#rk860xSndBtn')) return;
          if (it.disabled || it.getAttribute('aria-disabled') === 'true') return;
          feedback();
        } catch (e0) {}
      }, true);
    } catch (e1) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     58 — 톡방/대화방 홈 튕김 차단 (LIFO · 명시적 [홈] 만 허용) + 톡방 글 로그 보강
     ══════════════════════════════════════════════════════════════════════════ */
  function inChat() {
    try { return H.getAttribute('data-rko') === 'home' && !H.classList.contains('rko-home-full'); } catch (e) { return false; }
  }
  function inChatOrRoom() {
    try {
      if (inChat()) return true;
      if (H.getAttribute('data-rko') === 'voice') return true;
      var rm = id('rk816lRoom'); if (rm && rm.classList.contains('is-on')) return true;
    } catch (e) {}
    return false;
  }
  function wrapOpenView() {
    try {
      var T = window.__talk; if (!T || typeof T.openView !== 'function' || T.openView.__rk860xWrap) return false;
      var orig = T.openView;
      var w = function (name, opts) {
        try {
          if (name === 'home' && inChatOrRoom() && !X.allowHome) {
            X.bounceBlocked++;
            X.lastBounce = { at: now(), prev: viewNow(), raw: String((opts && opts.raw) || '').slice(0, 40) };
            try { window.__rk860xBounce = X.lastBounce; } catch (e0) {}
            return;
          }
        } catch (e1) {}
        return orig.apply(this, arguments);
      };
      w.__rk860xWrap = 1;
      T.openView = w;
      X.openViewWrapped = true;
      var hb = id('homeBtn');
      if (hb) hb.addEventListener('click', function () { X.allowHome = true; setTimeout(function () { X.allowHome = false; }, 80); }, true);
      return true;
    } catch (e) { return false; }
  }
  function chatScrollSnap() {
    try {
      if (!inChat()) return;
      var b = id('bubbles');
      if (b && typeof b.scrollTop === 'number') {
        if (X.chatScroll == null) X.chatScroll = b.scrollTop;
        if (Math.abs(b.scrollTop - X.chatScroll) > 0 && X.chatScroll > 0) {
          /* 뷰 재렌더로 스크롤이 튀었으면 원래 위치 복원 */
          if (X.restoreOnce) { b.scrollTop = X.chatScroll; X.chatScrollRestored = (X.chatScrollRestored || 0) + 1; X.restoreOnce = 0; }
        } else { X.chatScroll = b.scrollTop; }
      }
    } catch (e0) {}
  }
  function wrapHandleUserText() {
    try {
      var T = window.__talk; if (!T || typeof T.handleUserText !== 'function' || T.handleUserText.__rk860xWrap) return false;
      var orig = T.handleUserText;
      var w = function (text, opts) {
        var via = '';
        try { via = (T.state && T.state.lastVia) || ''; } catch (e0) {}
        X.chatTurns++;
        X.lastTurn = { text: String(text || '').slice(0, 300), at: now(), sent0: (window.__talkChatLogSent || 0), via: via, fallbackSent: 0, aiSeen0: countAiRows() };
        try { window.__rk860xTurn = X.lastTurn; } catch (eLt) {}
        return orig.apply(this, arguments);
      };
      w.__rk860xWrap = 1;
      T.handleUserText = w;
      return true;
    } catch (e) { return false; }
  }
  function countAiRows() { try { return qa('#bubbles .tr-msg.ai').length; } catch (e) { return 0; } }
  function lastUserBubbleText() {
    try { var ur = qa('#bubbles .tr-msg.user'); if (!ur.length) return ''; var el = ur[ur.length - 1]; return String(el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 240); } catch (e) { return ''; }
  }
  function lastAiBubbleText() {
    try { var ar = qa('#bubbles .tr-msg.ai'); if (!ar.length) return ''; var el = ar[ar.length - 1]; return String(el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 400); } catch (e) { return ''; }
  }
  /* talkLogTurn 도 worker 도 남기지 않은 톡방 답변이면 1건 보강 로그 */
  function tickChatLogGap() {
    var t = X.lastTurn; if (!t || t.fallbackSent || t.logged) return;
    var age = now() - t.at; if (age < 1800 || age > 12000) return;
    var sentNow = (window.__talkChatLogSent || 0);
    var aiNow = countAiRows();
    if (sentNow > t.sent0) { t.logged = 1; return; }            /* finishWithReply→talkLogTurn 이 남겼다 */
    if (aiNow <= (t.aiSeen0 || 0)) return;                        /* 아직 답변 말풍선이 없다 */
    var reply = lastAiBubbleText();
    if (!reply || /사진을 찍었어요/.test(reply)) { t.logged = 1; return; }
    if (X.aiServerLoggedAt && X.aiServerLoggedAt > t.at) { t.logged = 1; return; }   /* worker 가 남겼다 */
    t.fallbackSent = 1; X.chatFallbackLogs++;
    try {
      var payload = JSON.stringify({ sid: X.sid || 'ui', ts: now(), kind: 'chat', user: t.text, reply: reply, action: '', intent: 'chat', via: (t.via === 'voice' ? 'voice' : 'rule'), voice: (t.via === 'voice' ? 1 : 0), ver: V });
      var of = window.__rk860xOrigFetch || window.fetch;
      var p = of.call(window, API + '/api/chat-log', { method: 'POST', mode: 'cors', keepalive: true, cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: payload });
      if (p && p.catch) p.catch(function () {});
    } catch (e0) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     59 — 레키 채팅·대화방 아이콘을 최신 움직이는 투명 레키로 전수 교체
     ══════════════════════════════════════════════════════════════════════════ */
  var OLD_AV_RE = /(rekki-avatar-blue|rekki-avatar-work|rekka-mascot|rekki-state-greet|rekki-3d-body\.png|rk-alpha-idle\.png|rk-alpha-off\.png|rekki-3d-base-512)/i;
  function alphaOk() { try { return window.__rk860w && typeof window.__rk860w.state === 'function' ? (window.__rk860w.state().alphaOk !== false) : true; } catch (e) { return true; } }
  function makeAvVideo(cls, src) {
    var v = document.createElement('video');
    v.className = 'rk860x-av-v ' + (cls || '');
    v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.setAttribute('preload', 'auto');
    v.setAttribute('poster', REKKI_PNG);
    v.setAttribute('aria-hidden', 'true');
    v.src = src || REKKI_WEBM;
    v.addEventListener('error', function () { try { v.style.display = 'none'; } catch (e0) {} }, true);
    try { v.play && v.play().catch(function () {}); } catch (e1) {}
    return v;
  }
  function upgradeHost(host, cls, src, img) {
    if (!host) return false;
    if (host.querySelector(':scope > video.rk860x-av-v')) return false;
    if (img) { if (img.getAttribute('src') !== REKKI_PNG) img.setAttribute('src', REKKI_PNG); }
    if (!alphaOk()) { X.avStatic++; return false; }
    var v = makeAvVideo(cls, src);
    host.appendChild(v);
    X.avVideos++;
    return true;
  }
  function tickAvatars() {
    /* 1) 음성 대화방 큰 레키 (#rk816lRekkiImg) */
    try {
      var big = id('rk816lRekkiImg');
      if (big && big.parentNode) {
        if (big.getAttribute('src') !== REKKI_PNG) big.setAttribute('src', REKKI_PNG);
        if (!big.parentNode.querySelector('video.rk860x-room-v')) {
          var rv = makeAvVideo('rk860x-room-v', REKKI_ROOM_WEBM);
          big.parentNode.insertBefore(rv, big.nextSibling);
          big.classList.add('rk860x-av-under');
          X.avVideos++;
        }
      }
    } catch (e0) {}
    /* 2) 음성 대화방 상단 작은 아바타 (#rk816uAv) */
    try {
      var ua = id('rk816uAv');
      if (ua && ua.parentNode) {
        if (ua.getAttribute('src') !== REKKI_PNG) ua.setAttribute('src', REKKI_PNG);
        if (!ua.parentNode.querySelector('video.rk860x-uav-v')) {
          var uv = makeAvVideo('rk860x-uav-v', REKKI_WEBM);
          ua.parentNode.appendChild(uv);
          X.avVideos++;
        }
      }
    } catch (e1) {}
    /* 3) 통화 바 아바타 (.rk848-fimg) */
    qa('img.rk848-fimg').forEach(function (im) {
      try {
        if (im.getAttribute('src') !== REKKI_PNG) im.setAttribute('src', REKKI_PNG);
        var fw = im.parentNode;
        if (fw && !fw.querySelector('video.rk860x-fav-v')) { fw.appendChild(makeAvVideo('rk860x-fav-v', REKKI_WEBM)); X.avVideos++; }
      } catch (e2) {}
    });
    /* 4) 대화방 상단 레키 알약(#rk860g-ava 안 img) */
    qa('.rk860g-ava img, .rk860w-ava img').forEach(function (im) {
      try { if (im.getAttribute('src') !== REKKI_PNG) im.setAttribute('src', REKKI_PNG); X.avStatic++; } catch (e3) {}
    });
    /* 5) 말풍선 옆 아바타 — 오래된 정지/파란 아바타를 폴백 rekki-3d-base 로 (움직이는 영상은 syncBubbleVideos 가 맡는다) */
    try {
      qa('#bubbles .tr-msg.ai img.tr-av').forEach(function (av) {
        var s = av.getAttribute('src') || '';
        if (OLD_AV_RE.test(s)) { av.setAttribute('src', REKKI_PNG); X.avStatic++; }
      });
    } catch (e6) {}
  }
  /* rk-v836 이 오래된 말풍선 정지 아바타를 rekki_hair_official.webp 로 되돌리는 것을 즉시 잡아 최신 폴백(rekki-mascot/rekki_hair_official.webp)으로 고정 */
  function observeBubblesAv() {
    try {
      var b = id('bubbles');
      if (!b || b.__rk860xObs) return;
      b.__rk860xObs = 1;
      new MutationObserver(function (ms) {
        try {
          ms.forEach(function (m) {
            if (m.type === 'attributes' && m.attributeName === 'src') {
              var el = m.target;
              if (el && el.tagName === 'IMG' && OLD_AV_RE.test(el.getAttribute('src') || '')) {
                el.setAttribute('src', REKKI_PNG); X.avStatic++;
              }
            }
          });
        } catch (e0) {}
      }).observe(b, { subtree: true, attributes: true, attributeFilter: ['src'] });
    } catch (e1) {}
  }
  /* rk-v836 은 마지막 답변에 자기 웹엠(video.tr-av)을 따로 붙인다 → 중복 영상 0, 그 하나만 최신 perk-up 웹엠으로 통일 */
  function syncBubbleVideos() {
    try {
      var rows = qa('#bubbles .tr-msg.ai');
      rows.forEach(function (row, i) {
        var vid = row.querySelector('video.tr-av');
        if (vid) {
          var wantSrc = REKKI_ROOM_WEBM;
          try { if (typeof window.__rk860zBubbleSrc === 'function') wantSrc = window.__rk860zBubbleSrc(row, i) || REKKI_ROOM_WEBM; } catch (eZb0) {}
          var vs = vid.getAttribute('src') || '';
          if (vs !== wantSrc) {
            try {
              vid.setAttribute('src', wantSrc);
              vid.setAttribute('poster', REKKI_PNG);
              vid.muted = true; vid.loop = true; vid.setAttribute('muted', ''); vid.setAttribute('playsinline', '');
              var pp = vid.play && vid.play(); if (pp && pp.catch) pp.catch(function () {});
              X.avVideos++;
            } catch (e0) {}
          }
          /* 같은 줄의 다른 영상 중 우리가 끼워 넣은 중복(rk860x-bub-v)만 정리 */
          qa('video.rk860x-bub-v', row).forEach(function (d) { if (d !== vid) { try { d.parentNode.removeChild(d); } catch (e1) {} } });
          var im = row.querySelector('img.tr-av');
          if (im) { if (im.getAttribute('src') !== REKKI_PNG) im.setAttribute('src', REKKI_PNG); if (!im.hidden) { im.hidden = true; im.classList.add('rk860x-av-under'); } }
          row.__rk860xAv = 1;
          return;
        }
        if (i === rows.length - 1 && !row.__rk860xAv) {
          /* 영상이 아직 없으면(정지 아바타만) 홈 입력창 우측과 같은 최신 3D perk-up 웹엠을 붙인다 */
          var img = row.querySelector('img.tr-av');
          if (img && !alphaOk()) return;
          try {
            var bsrc = REKKI_ROOM_WEBM;
            try { if (typeof window.__rk860zBubbleSrc === 'function') bsrc = window.__rk860zBubbleSrc(row, i) || REKKI_ROOM_WEBM; } catch (eZb1) {}
            var vv = makeAvVideo('rk860x-bub-v', bsrc);
            vv.classList.add('tr-av', 'rk836-av-vid');
            img.parentNode.insertBefore(vv, img.nextSibling);
            img.classList.add('rk860x-av-under'); img.hidden = true;
            row.__rk860xAv = 1; X.avVideos++;
          } catch (e2) {}
        }
      });
    } catch (e3) {}
  }

  /* ══ 58 — 프런트 fast() 4·6·7·8 직답 (worker rk860tFastAsk 와 같은 문구 · rk-v860v 보험사 래핑 위에 체인) ══ */
  var X_INS_COMPARE = [
    '■ 보험사 긴급출동 vs 렉카연대 24시 차이',
    '· 보험사 긴급출동: 가입 특약 범위 안에서만 무료/할인 — 연간 횟수 제한(보통 연 1~5회) · 거리 제한(10~20km 초과 시 km당 추가요금) · 차종 제한(화물차·대형·특장차는 특약이 없거나 거절될 수 있음) · 사고·전복 구난·크레인은 보통 제외',
    '· 렉카연대 24시(1599-4984): 보험 특약과 무관하게 전국 24시 출동 — 승용·화물·대형·특장차 모두 가능, 사고·전복 구난·크레인·장거리·고속도로도 바로 배차. 요금은 국토교통부 표준요금표(거리·톤수·할증) 기준으로 현장에서 안내'
  ];
  function xWon(n) { return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function xFastCases(text) {
    var s = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (!s || s.length > 140) return null;
    var t = s.replace(/^(?:레키야?|렉키야?|렉카야?|레카야?)[,]?\s*/, '').replace(/[?!.,~…。！？]+$/g, '').trim();
    if (!t) return null;
    if (/(에어|바퀴\s*잠|잠겼|챔버)/.test(t) && /(하체|작업비|구난비|따로|붙어|붙는|얼마)/.test(t)) {
      return { intent: 'chat', command: '에어 잠김 하체작업·구난비', run: null, reply: [
        '15톤(5구간 · 12톤 이상)은 하체작업비 104,000원이 기본견인 10km(174,500원)에 1건 기본 포함돼요 — 따로 더하지 않아요.',
        '· 에어 빠짐 복구·바퀴 잠김(챔버해제)은 하체작업 1건으로 처리해요. 추가 하체작업이 생기면 현장 확인 후 사전 협의해서 청구해요.',
        '· 구난비(구난 장비)는 별도예요: 크레인(5구간) 804,800원 · 윈치 321,900원 · 작업보조 150,000원 — 바퀴가 잠겨 굴러가지 않으면 윈치·크레인이 필요해요.',
        '· 하체작업 미실시·후방견인(구동륜 리프트)이면 하체작업비는 빠져요.',
        '· 야간·휴일·고속도로 할증과 12톤 이상 할증(30%)은 할증률을 합산해 기본요금에 1회만 곱해요.',
        '※ 견인·구난만 국토교통부 고시(2020.10.1 시행) 적용 / 출장정비·출장빵구는 법정 고시 없음(업체 시세 참고)'
      ].join('\n') };
    }
    if (/(배터리|방전)/.test(t) && /(출장\s*정비|출장|부르면|기본)/.test(t) && /(얼마|요금|비용)/.test(t)) {
      return { intent: 'chat', command: '배터리 방전 출장정비·견인 전환', run: null, reply: [
        '배터리 방전 출장정비 기본요금은 15만~20만 원 정도예요 (20km 내외 · 출장 기본비 기준).',
        '· 점프(부스터)만 하면 보통 그 안에서 끝나고, 배터리 교환이면 배터리 값(실비 8만~25만 원)이 따로 붙어요.',
        '· 안 되면 견인 전환: 승용차 1구간(2.5톤 미만) 10km 기본 72,200원 · 2.5~4톤 100,300원 · 12톤 이상 278,500원(하체작업 포함)',
        '· 야간·심야·휴일·고속도로 할증 +20~30% 별도 · 10km 넘으면 추가운임.',
        '출장정비는 법정 요금표가 없어 업체 시세 기준이에요 — 정확한 금액은 출장 업체·현장 확인이 필요해요.',
        '※ 견인·구난만 국토교통부 고시(2020.10.1 시행) 적용 / 출장정비·출장빵구는 법정 고시 없음(업체 시세 참고)'
      ].join('\n') };
    }
    if (/(구난|빠졌|빠져|빠짐|고립|수렁|눈길|빙판)/.test(t) && /(작업비|구난비|비용|요금|얼마나|얼마|견적|들어|드는)/.test(t) && !/(유튜브|노래|전화|번호)/.test(t)) {
      return { intent: 'chat', command: '구난 작업비 안내', run: null, reply: [
        '구난 작업비는 «기본견인(10km) + 구난 장비 + 할증» 구조로 붙어요.',
        '· 기본견인 10km: 1구간 72,200원 · 2구간 100,300원 · 3구간 194,100원(하체작업 포함) · 4구간 235,000원(포함) · 5구간 278,500원(포함)',
        '· 구난 장비(별도): 윈치 321,900원 · 크레인(5구간) 804,800원 · 작업보조 150,000원 · 돌리 241,400원 (장비 1대 기준, 2대 이상이면 대수만큼)',
        '· 눈길·악천후·야간·휴일·고속도로 할증 +20~30% — 할증률을 합산해 기본요금에 1회만 곱해요.',
        '· 1톤 포터(1구간) 눈길 구난 예: 윈치를 쓰면 72,200 + 321,900 = 394,100원, 악천후 30% 할증이면 약 51만 원대 — 크레인이 들어가면 100만 원 이상도 나와요.',
        '정확한 금액은 실제 거리·톤수·장비 대수 확인 후 국토교통부 표준요금표로 계산해 드려요.',
        '※ 견인·구난만 국토교통부 고시(2020.10.1 시행) 적용 / 출장정비·출장빵구는 법정 고시 없음(업체 시세 참고)'
      ].join('\n') };
    }
    return null;
  }
  function wrapFastX() {
    try {
      var tt = window.__rk860t;
      if (!tt || typeof tt.fast !== 'function' || tt.fast.__rk860xWrap) return false;
      var prev = tt.fast;
      var w = function (text) {
        var r = null;
        try { r = prev(text); } catch (e0) {}
        if (r) {
          try {
            if (r.command === '보험사 긴급출동 번호' && /(다르|차이|비교|달라|다른|뭐가\s*다|무엇이\s*다|어떻게\s*다|장단점)/.test(String(text || '').replace(/\s+/g, '')) && String(r.reply || '').indexOf('보험사 긴급출동 vs 렉카연대') < 0) {
              r = Object.assign({}, r, { reply: String(r.reply || '') + '\n' + X_INS_COMPARE.join('\n'), command: '보험사 긴급출동 번호·차이' });
            }
          } catch (e1) {}
          return r;
        }
        try { return xFastCases(text); } catch (e2) { return null; }
      };
      w.__rk860xWrap = 1;
      try { w.__rk860vWrap = prev.__rk860vWrap || 0; } catch (e4) {}   /* rk-v860v 가 다시 감싸 덮어쓰지 않게 */
      tt.fast = w;
      X.fastOurs = w;
      X.fastWrapped = true;
      return true;
    } catch (e3) { return false; }
  }
  function countOldAvatars() {
    try {
      var n = 0;
      qa('#bubbles img, #bubbles video, #rk816lRoom img, #rk816lRoom video, .rk848-fwrap img, .rk860g-ava img, .rk860w-ava img, .tr-chat-head img, .tr-appbar img').forEach(function (e) {
        var s = e.getAttribute('src') || '';
        if (s && /rekki-avatar-blue|rekki-avatar-work|rekka-mascot|rekki-state-greet|rekki-3d-body\.png|rk-alpha-idle\.png/i.test(s) && vis(e)) n++;
      });
      return n;
    } catch (e) { return -1; }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     60 — 직전 사진 판독 컨텍스트(photoContext) 캡처 · 61 — 카메라 [패스/취소]·[다시 찍기]·헤더 겹침
     ══════════════════════════════════════════════════════════════════════════ */
  function capturePhotoCtx() {
    try {
      var r = window.__talkCamLastRes;
      if (!r || typeof r !== 'object') return;
      if (window.__rk860xCtxFrom === r) return;
      window.__rk860xCtxFrom = r;
      var ctx = {
        summary: String(r.summary || r.answer || '').replace(/\s+/g, ' ').slice(0, 400),
        category: String(r.category || ''), carType: String(r.carType || '').slice(0, 60),
        tilt: String(r.tilt || '').slice(0, 100), workType: String(r.workType || '').slice(0, 40),
        hazmat: r.hazmat === true, hazmatWarn: String(r.hazmatWarn || '').slice(0, 80),
        winchVisible: r.winchVisible === true, winchNeeded: r.winchNeeded === true,
        cranes: parseInt(r.cranes, 10) || 0,
        damaged_parts: Array.isArray(r.damaged_parts) ? r.damaged_parts.filter(Boolean).slice(0, 6) : [],
        vehicles: Array.isArray(r.vehicles) ? r.vehicles.slice(0, 6).map(function (v) { return { carType: (v && (v.carType || v.label)) || '' }; }) : [],
        cost_range: String(r.cost_range || '').slice(0, 60),
        /* v906 101번 — 사진 속 원문 글자(ocrText)도 함께 저장해 "한 문장만/첫 문장만/한 줄만 가져와" 말 질문에 원문 그대로 답한다 */
        ocrText: String(r.ocrText || r.docText || r.rawText || r.originalText || '').replace(/\r\n?/g, '\n').trim().slice(0, 1500)
      };
      X.photoCtx = ctx; X.photoCtxAt = now();
      try { window.__rk860xPhotoCtx = { at: X.photoCtxAt, n: ctx.vehicles.length, carType: ctx.carType, tilt: ctx.tilt, ocr: (ctx.ocrText || '').length }; } catch (e0) {}
    } catch (e1) {}
  }
  function camOpenNow() {
    try { var c = id('ctCam'); return !!(c && !c.hidden && vis(c)); } catch (e) { return false; }
  }
  function ensureCamRow() {
    var open = camOpenNow();
    setHA('data-rk860x-cam', open ? '1' : '');
    var row = id('rk860xCamRow');
    if (!open) { if (row) row.hidden = true; return; }
    if (!row) {
      row = document.createElement('div'); row.id = 'rk860xCamRow'; row.className = 'rk860x-camrow';
      row.setAttribute('role', 'group'); row.setAttribute('aria-label', '사진 판독 패스·취소 / 다시 찍기');
      row.innerHTML = '<span class="rk860x-cst" id="rk860xCamState">실시간</span>'
        + '<button type="button" id="rk860xCamSkip" class="rk860x-cmb rk860x-skip" aria-label="분석 패스·취소 — 라이브 카메라로 바로 복귀">⟲ 패스/취소</button>'
        + '<button type="button" id="rk860xCamAgain" class="rk860x-cmb rk860x-again" aria-label="다시 찍기 — 지금 바로 다음 사진 촬영">📷 다시 찍기</button>';
      document.body.appendChild(row);
      X.camRowBuilt = true;
      row.addEventListener('click', function (e) {
        var t = e.target; if (!t || !t.closest) return;
        if (t.closest('#rk860xCamSkip')) { e.preventDefault(); e.stopPropagation(); cancelCam(); }
        else if (t.closest('#rk860xCamAgain')) { e.preventDefault(); e.stopPropagation(); reshootCam(); }
      });
    }
    row.hidden = false;
    /* 61 — 하단 카메라 툴바·토스트를 가리지 않게 그 바로 위에 실측 배치 */
    try {
      var topLimit = window.innerHeight - 96;
      var barT = id('rk844Bar');
      if (barT) { var btr = barT.getBoundingClientRect(); if (btr.height > 10 && btr.top > 120) topLimit = Math.min(topLimit, btr.top); }
      ['rk854AlbToast', 'rk845Toast', 'rk860wRecToast'].forEach(function (tid) {
        var te = id(tid); if (!te) return;
        var tc = getComputedStyle(te); if (tc.display === 'none' || tc.visibility === 'hidden' || Number(tc.opacity) < 0.05) return;
        var tr = te.getBoundingClientRect(); if (tr.width < 40 || tr.height < 10) return;
        topLimit = Math.min(topLimit, tr.top);
      });
      var wantB = Math.max(78, Math.round(window.innerHeight - topLimit + 8)) + 'px';
      if (row.style.getPropertyValue('bottom') !== wantB) row.style.setProperty('bottom', wantB, 'important');
      X.camRowBottom = wantB;
    } catch (eCR) {}
    /* 상태 표시 */
    var st = id('rk860xCamState');
    if (st) {
      var bg = window.__talkCamBg || null;
      var tx = '실시간';
      if (bg && bg.active) tx = '판독 중… ' + (bg.queued ? ('대기 ' + bg.queued) : '');
      else if (bg && bg.last === 'fail' && (now() - (bg.at || 0)) < 15000) tx = '판독 실패 — 다시 찍기';
      else if (bg && bg.last === 'done' && (now() - (bg.at || 0)) < 6000) tx = '판독 완료';
      else if (bg && bg.last === 'cancelled' && (now() - (bg.at || 0)) < 4000) tx = '패스 — 라이브 복귀';
      if (st.textContent !== tx) st.textContent = tx;
      st.setAttribute('data-bg', bg ? (bg.last || '') : '');
      if (row.classList.contains('is-busy') !== !!(bg && bg.active)) row.classList.toggle('is-busy', !!(bg && bg.active));
    }
    /* 61 — ① 분석 → ② 저장 → ③ 분류별 자동 이동 알약을 만능 카메라 제목 아래 줄로 내려 겹침 0 */
    try {
      var bar = id('rk860CamBar'), steps = id('rk844Steps');
      if (bar && steps) {
        var br = bar.getBoundingClientRect();
        var topPx = Math.max(72, Math.round(br.bottom + 6));
        var wantTop = topPx + 'px';
        /* rk-v847 camTick 이 «스탬프 아래(74px)» 로 inline !important 를 다시 쓰므로 매 틱 재장착 (그쪽 __t847 가드는 건드리지 않는다) */
        if (steps.style.getPropertyValue('top') !== wantTop || X.stepsTop !== topPx) {
          X.stepsTop = topPx;
          steps.style.setProperty('--rk860x-steps-top', wantTop);
          steps.style.setProperty('top', wantTop, 'important');
        }
      }
    } catch (e1) {}
    /* 61 — 낱장 연속 촬영 중에는 옛 사진 판독 패널(#ctCamAnaPanel)이 카메라를 가리지 않게 닫는다 */
    try {
      if (window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen()) hideCamAna();
    } catch (e1b) {}
    /* (v860x 검증 메모) reshoot() 는 startCamera() 를 타서 촬영칸·백그라운드 큐까지 초기화하므로
       스트림 복구용으로 자동 호출하지 않는다 — 판독은 finishAi(..., true) 로 스트림을 지키는 게 본체. */
    /* 카메라 스트림이 끊겼는데 열려 있으면 ui_err 1줄 (throttle) */
    try {
      if (window.__talkCam && window.__talkCam.hasLiveStream && !window.__talkCam.hasLiveStream()) {
        var S = window.__talkCam.state || {};
        var gumX = Math.max(S.openedAt || 0, S.gumAt || 0);
        /* v942 — 카메라 준비 요청이 아직 진행 중(gumPending)이면 오류로 말하지 않고, 유예도 마지막 요청 시각 기준 6초 */
        if (S.open && !S.streamOff && !S.gumPending && gumX && (now() - gumX > 6000)) logUiErr('cam_no_stream', '카메라 권한을 확인하거나 잠깐 뒤 다시 눌러 주세요 — 앨범에서 고르기로 사진을 고를 수 있어요');
      }
    } catch (e2) {}
  }
  /* #202878 — 만능 카메라 분석 중 «생각하는 중…(rk855Mini)» + «레키·분석 중…(rk860gPill)» 알약 2개가
     ① 분석→② 저장→③ 이동 알약·모드 탭(자동/사고·부품)을 덮지 않게: 1) rk855Mini 숨김(CSS) 2) 남은 rk860gPill 은
     단계 알약·모드 탭 아래로 내린다 */
  function tickCamPills() {
    try {
      var open = camOpenNow();
      var pill = id('rk860gPill');
      if (!pill) return;
      if (open) {
        var bottom = 0;
        var steps = id('rk844Steps');
        if (steps && !steps.hidden) { var sr = steps.getBoundingClientRect(); if (sr.height > 0) bottom = Math.max(bottom, sr.bottom); }
        var tabs = id('rk853ModeTabs');
        if (tabs) { var tr = tabs.getBoundingClientRect(); if (tr.height > 0 && tr.width > 0) bottom = Math.max(bottom, tr.bottom); }
        if (!bottom) { var bar = id('rk860CamBar'); if (bar) { var br = bar.getBoundingClientRect(); if (br.height > 0) bottom = br.bottom; } }
        var want = Math.round((bottom || 137) + 6) + 'px';
        if (pill.dataset.rk860xCam !== '1' || pill.style.getPropertyValue('top') !== want) {
          pill.dataset.rk860xCam = '1';
          pill.style.setProperty('top', want, 'important');
        }
        X.camPillTop = want;
      } else if (pill.dataset.rk860xCam === '1') {
        delete pill.dataset.rk860xCam;
        pill.style.removeProperty('top');
        X.camPillTop = '';
      }
    } catch (e0) {}
  }
  /* rk-v853 «찍는 순간 자동 AI 분석(camAutoAnalyze)» 은 비동기 흐름과 별도로 2번째 판독 호출·스트림 자동 OFF 를 일으킨다
     → v860x 61 연속 촬영 모드에서는 차단 (판독은 백그라운드 큐에서 한 번만) */
  function wrapAnalyzeShot() {
    try {
      var tc = window.__talkCam;
      if (!tc || typeof tc.analyzeShot !== 'function' || tc.analyzeShot.__rk860xWrap) return false;
      var prev = tc.analyzeShot;
      var w = function (dataUrl, keepCam, opts) {
        try {
          var bg = !!(opts && opts.bg);
          var aa = window.__rk853_autoAnalyze || null;
          var auto = !!(aa && (Date.now() - (aa.at || 0)) < 900);
          if (!bg && auto && camOpenNow()) { X.autoBlocked = (X.autoBlocked || 0) + 1; return false; }
        } catch (e0) {}
        return prev.apply(this, arguments);
      };
      w.__rk860xWrap = 1;
      tc.analyzeShot = w;
      return true;
    } catch (e1) { return false; }
  }
  function hideCamAna() {
    /* rk-v853 의 anaTab 클릭은 토글(열림↔닫힘·재분석)이라 건드리지 않는다 — DOM 숨김만 (CSS 도 함께 숨김) */
    try {
      var p = id('ctCamAnaPanel'); if (!p) return false;
      if (p.hidden && !p.classList.contains('rk853-open')) return false;
      p.classList.remove('rk853-open'); p.hidden = true;
      X.anaHid = (X.anaHid || 0) + 1;
      return true;
    } catch (e1) { return false; }
  }
  function cancelCam() {
    try {
      hideCamAna();
      if (window.__talkCam && typeof window.__talkCam.cancelPending === 'function') window.__talkCam.cancelPending({ kind: 'skip' });
      else if (window.__talk && typeof window.__talk.closePhotoAr === 'function') window.__talk.closePhotoAr(false);
      X.lastCamAct = { act: 'skip', at: now() };
      return true;
    } catch (e0) { return false; }
  }
  function reshootCam() {
    try {
      cancelCam();
      setTimeout(function () {
        try { if (window.__talkCam && typeof window.__talkCam.shoot === 'function') window.__talkCam.shoot(); } catch (e1) {}
      }, 220);
      X.lastCamAct = { act: 'again', at: now() };
      return true;
    } catch (e0) { return false; }
  }
  function stepsOverlapPx() {
    try {
      var s = id('rk844Steps'); if (!s || s.hidden) return 0;
      var sr = s.getBoundingClientRect(); if (sr.width < 1) return 0;
      var bar = id('rk860CamBar'); if (!bar) return 0;
      var ttl = q('b, strong, .rk860-cam-ttl, .rk860-cam-title', bar) || bar;
      /* 제목 줄(텍스트가 있는 첫 줄)과의 교차 면적 */
      var tr = ttl.getBoundingClientRect();
      var iw = Math.max(0, Math.min(sr.right, tr.right) - Math.max(sr.left, tr.left));
      var ih = Math.max(0, Math.min(sr.bottom, tr.bottom) - Math.max(sr.top, tr.top));
      return Math.round(iw * ih);
    } catch (e) { return 0; }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     tick / init
     ══════════════════════════════════════════════════════════════════════════ */
  function tick() {
    X.ticks++;
    try { setHA('data-rk860x', V); } catch (e0) {}
    try { ensureSoundBtn(); } catch (e1) {}
    try { ensureCctvTopBar(); tickCctvView(); } catch (e2) {}
    try {
      if (!X.openViewWrapped) wrapOpenView();
      if (!window.__rk860TalkWrapped) { window.__rk860TalkWrapped = wrapHandleUserText(); }
      if (!X.fastWrapped) wrapFastX();
      else if (window.__rk860t && X.fastOurs && window.__rk860t.fast !== X.fastOurs) wrapFastX();   /* 다른 레이어가 다시 감쌌으면 맨 위로 재장착 */
    } catch (e3) {}
    try { capturePhotoCtx(); ensureCamRow(); tickCamPills(); wrapAnalyzeShot(); } catch (e4) {}
    try { observeBubblesAv(); tickAvatars(); syncBubbleVideos(); } catch (e5) {}
    try {
      var pl = id('rk860gPill');
      var pon = !!(pl && pl.classList.contains('is-on'));
      if (pon !== (H.getAttribute('data-rk860x-pill') === '1')) setHA('data-rk860x-pill', pon ? '1' : '');
    } catch (ePill) {}
    try { tickChatLogGap(); } catch (e6) {}
    try { chatScrollSnap(); } catch (e7) {}
    try {
      if (viewNow() === 'home' && X.ticks % 4 === 0) prefetchCctv();
    } catch (e8) {}
  }
  function state() {
    var bar = id('rk860xCctvTopBar'), sc = id('rk860xCtopScroll');
    var actives = qa('.rk860x-ctop-btn.is-run', bar).map(function (b) { return b.getAttribute('data-xact'); });
    var snd = rectOf(id('rk860xSndBtn'));
    var skip = rectOf(id('rk860xCamSkip')), again = rectOf(id('rk860xCamAgain'));
    return {
      ver: V, ticks: X.ticks,
      cctv: { pref: X.cctv.pref ? { at: X.cctv.pref.at, n: cctvCount(X.cctv.pref.body), key: X.cctv.pref.key } : null, prefFetches: X.cctv.prefFetches, prefHits: X.cctv.prefHits,
        radiusTries: X.cctv.radiusTries.slice(-12), lastRadius: X.cctv.lastRadius, lastItems: X.cctv.lastItems, cardHw: X.cctv.cardHw, emptyShown: X.cctv.emptyShown, watchDone: X.cctv.watchDone },
      cctvBar: { built: !!bar, btns: qa('.rk860x-ctop-btn', bar).map(function (b) { return b.textContent.trim(); }), actives: actives,
        scrollable: !!(sc && sc.scrollWidth > sc.clientWidth + 2), sw: sc ? sc.scrollWidth : 0, cw: sc ? sc.clientWidth : 0, built: X.barBuilt, clicks: X.barClicks, lastBarAct: X.lastBarAct || null },
      search: { open: X.searchOpen, rowVis: vis(id('rk860xSearchRow')), last: X.lastSearch || null },
      sound: { on: X.sndOn, toks: X.toks, vibs: X.vibs, clicks: X.sndClicks, lastQuiet: X.lastQuiet, btn: snd ? { w: Math.round(snd.w), h: Math.round(snd.h), t: Math.round(snd.t) } : null },
      bounceBlocked: X.bounceBlocked, lastBounce: X.lastBounce, openViewWrapped: X.openViewWrapped, chatScrollRestored: X.chatScrollRestored || 0,
      cam: { open: camOpenNow(), rowVis: vis(id('rk860xCamRow')), skip: skip ? { w: Math.round(skip.w), h: Math.round(skip.h) } : null, again: again ? { w: Math.round(again.w), h: Math.round(again.h) } : null,
        stepsTop: X.stepsTop, overlapPx: stepsOverlapPx(), anaHid: X.anaHid || 0, autoBlocked: X.autoBlocked || 0, camPillTop: X.camPillTop || '', bg: window.__talkCamBg || null, lastAct: X.lastCamAct || null,
        open: !!(window.__talkCam && window.__talkCam.state && window.__talkCam.state.open), stream: !!(window.__talkCam && window.__talkCam.hasLiveStream && window.__talkCam.hasLiveStream()) },
      avatars: { videos: X.avVideos, static: X.avStatic, old: countOldAvatars() },
      photoCtx: X.photoCtx ? { at: X.photoCtxAt, carType: X.photoCtx.carType, tilt: X.photoCtx.tilt, n: X.photoCtx.vehicles.length } : null, photoCtxSends: X.photoCtxSends || 0,
      chat: { turns: X.chatTurns, fallbackLogs: X.chatFallbackLogs, sid: X.sid },
      err: { sent: X.errSent, skipped: X.errThrSkip, codes: Object.keys(X.errThr) }
    };
  }

  /* 카메라 스트림 실패/비전 API 오류 신호 보강: 비전 응답 ok:false JSON 도 1줄 오류로 */
  function hookVisionResult() {
    try {
      if (window.__rk860xVisionHooked) return;
      var of = window.fetch;
      if (typeof of !== 'function') return;
      window.__rk860xVisionHooked = 1;
    } catch (e0) {}
  }

  /* init */
  try { H.setAttribute('data-rk860x', V); } catch (eI0) {}
  try { wrapFetch(); } catch (eI1) { X.errs.push('fetch:' + eI1); }
  try { installCctvCardHook(); } catch (eI2) {}
  try { installFeedbackHook(); } catch (eI3) {}
  try { installErrorHooks(); } catch (eI4) {}
  try { wrapOpenView(); } catch (eI5) {}
  try { wrapHandleUserText(); } catch (eI6) {}
  try { wrapFastX(); } catch (eI6b) {}
  try { observeBubblesAv(); } catch (eI6c) {}
  try { wrapAnalyzeShot(); } catch (eI6d) {}
  try { hookVisionResult(); } catch (eI7) {}
  try {
    window.__rk860x = {
      ver: V, state: state, tick: tick, prefetchCctv: prefetchCctv, toggleSound: toggleSound, setSound: function (on) { if (!!on !== X.sndOn) toggleSound(); return X.sndOn; },
      cancelCam: function () { return cancelCam(); }, reshootCam: function () { return reshootCam(); }, logUiErr: logUiErr, forceCctvHw: forceCctvHw,
      clearPref: function () { X.cctv.pref = null; return true; }
    };
  } catch (eI8) {}

  function boot() {
    tick();
    try { setInterval(tick, 320); } catch (eB0) {}
    try { setTimeout(prefetchCctv, 900); } catch (eB1) {}
    try { setTimeout(prefetchCctv, 2400); } catch (eB2) {}
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }
})();
