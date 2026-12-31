/* ══════════════════════════════════════════════════════════════════════════════
   rk-v900-cctv4fix.js — v900 ① 도로 CCTV 4+1 창(#cctv-sheet) 미로딩 근본 수리
   (로컬 미리보기 전용 — 커밋·푸시·실서버 배포 금지 · worker 무수정)

   ■ v899 실측 증상
     · #cctv-sheet 를 열면 메인·4+1 칸이 «CCTV 목록 불러오는 중…» is-wait 에서 47초+ 멈춤
     · 전용도로/시내도로 탭만 동작, 일반국도 탭 클릭 시 탭 상태 불변 · 렌더러 크래시
   ■ 원인 (코드 + 실 API 응답)
     1) m73327.js 의 rkCctvLoad 가 목록을 `/api/cctv?lat&lng&radiusKm=15` (road 없음) 로 요청
        → worker(/api/cctv) 는 road 가 없으면 ITS 'all'(고속) + ITS 'its'(국도) 를 합쳐 응답.
        지금 국도 ITS(its) 업스트림이 간헐 20초 타임아웃/522 → worker 가 최대 40초(타임아웃 20초×2)를
        기다린 뒤에야 응답(빈 목록이면 15초 캐시). 그래서 시트의 단일 목록 요청이 20~47초+ 지연.
     2) rk-v842.js 의 fetch 래퍼(25초)가 그 요청을 타임아웃 → m73327 이 1.2초 뒤 무한 재시도 →
        목록이 0곳이면 rk-room-v773 의 4+1 칸은 «CCTV 목록 다시 찾는 중…» → rk842 가
        «CCTV 목록 불러오는 중…» 으로 덮어쓰며 is-wait 고정(검은 빈 칸).
     3) 도로 탭 4개(rk860hRoadRow) 는 rk-v853 의 옛 클릭 핸들러가 시트를 닫고 6분할 화면(rk869 스냅)으로
        튀게 되어 있었고, rk-v860 은 ex/city 안내 오버레이만 붙임. 고속도로/일반국도는 시트 목록을
        road=hw / road=rd 로 다시 불러오는 경로 자체가 없었고 활성(on) 표시도 없었음.
     4) 4+1 칸(rk-room-v773) 은 모바일 liveCap=2 + 9초 순환 교체 → 칸이 «연결 중…» ↔ «다음 차례»
        사이를 오가며 첫 프레임(ITS HLS 9~14초)을 끝내 못 받는 칸이 생기고, 실패/지연 시
        «영상이 나오지 않아요» + 재시도 버튼이 없었음(검은 칸 방치).

   ■ 수정 (이 파일 + rk-room-v773.js 소폭 + rk-cctv-v813.js 2줄 + talk.html/sw.js 등록)
     A) 목록 로더 — v872 로더 패턴: road=hw(기본) / road=rd 를 직접 요청.
        · 첫 시도 유예 9s, 지연 시 1회 더 24s(ITS 20s 타임아웃+stale 응답을 받을 수 있게) → 그래도
          실패면 정직한 오버레이 + [↻ 다시 시도] + 8초 자동 재시도.
        · 레거시 rkCctvLoad 의 road 없는 요청은 fetch 래퍼에서 가로채(swallow) 우리 목록 응답으로
          그대로 돌려준다 → 기존 목록 렌더·지도 핀·메인 재생·4+1 방 로직은 한 줄도 안 건드린다.
     B) 도로 탭 4개 — document 캡처 클릭으로 기존(옛) 핸들러를 차단하고 직접 제어.
        · 고속도로→road=hw 목록 / 일반국도→road=rd 목록 / 전용도로·시내도로→rk860 정직 안내 오버레이.
        · 활성 탭(.on + aria-selected) 항상 정확히 1개.
     C) 메인 창 상태 — v872·v899d 패턴: «영상 연결 중…» → (9s 유예 후) «영상이 나오지 않아요»
        + «자동으로 다시 연결하고 있어요…» + [↻ 다시 시도] · 6초 자동 재연결.
     D) 4+1 칸 상태(rk-room-v773) — 모바일 4+1 은 시내 1칸을 뺀 3칸 전부 라이브(메인 포함 4),
        순환 교체 제거 · 실패 칸은 «영상이 나오지 않아요 · 자동 재연결» + [↻ 다시 시도] ·
        6초 자동 재연결. 타일 클릭 100% 확장(rk-v813)은 그대로, 재시도 버튼만 확장 제외.

   ■ 검증 API: window.__rk900cctv4 = { version, state(), selectRoad(code), retryList(), retryMain() }
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk900cctv4) return;

  var V = '900';
  var API = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var LIST_TIMEOUT_1 = 9000;    /* 첫 유예 9초 (v899d 유예 9s 패턴) */
  var LIST_TIMEOUT_2 = 24000;   /* 재시도 1회 — worker ITS 20초 타임아웃 + stale 응답까지 대기 */
  var LIST_RETRY_GAP = 600;
  var AUTO_RETRY_MS = 8000;     /* 목록 실패 후 자동 재시도 간격 */
  var FIRST_GRACE = 9000;       /* 영상 첫 프레임 유예 (ITS HLS 9~14초) */
  var ERR_GRACE = 2500;         /* 명시적 video.error 는 2.5초 */
  var LOST_GRACE = 9000;        /* 재생 중 끊김 유예 */
  var RECONNECT_MS = 6000;      /* 6초 자동 재연결 */
  var ROAD_NAME = { hw: '고속도로', rd: '일반국도', ex: '전용도로', city: '시내도로' };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function txt(e) { return e ? String(e.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
  function urlOf(input) { try { return (typeof input === 'string') ? input : ((input && input.url) || ''); } catch (e) { return ''; } }

  var S = {
    open: false,
    road: 'hw',
    listState: 'idle',       /* idle | loading | ok | fail | needloc | honest(ex·city) */
    attempt: 0,
    seq: 0,
    loading: false,
    listFailAt: 0,
    listClicks: 0, listRetries: 0, mainRetries: 0, tileRetries: 0,
    lastOkAt: 0, lastOkN: 0, lastFail: '',
    mainAlive: false, mainEverAlive: false, mainDead: false,
    m: { deadSince: 0, retryAt: 0, lastT: -1, lastAdv: 0 },
    pending: [],
    ticks: 0, tabClicks: 0, err: ''
  };

  /* ══════════════════════════════════════════════════════════════════════════
     A. fetch 래퍼 — 레거시 시트 목록 요청(road 없는 /api/cctv?...radiusKm=15)을
        가로채 우리 로더의 응답으로 돌려준다. (rk842·rk829·rk860k 래퍼는 그대로 통과)
     ══════════════════════════════════════════════════════════════════════════ */
  var prevFetch = (typeof window.fetch === 'function') ? window.fetch.bind(window) : null;

  function isLegacySheetList(url) {
    if (!url || url.indexOf('/api/cctv?') < 0) return false;
    if (url.indexOf('/api/cctv/stream') >= 0) return false;
    if (/[?&]road=/.test(url)) return false;    /* rk872 roadview(road=) 등은 건드리지 않는다 */
    if (/[?&]limit=/.test(url)) return false;   /* 홈 미니(limit=6)·rk860x 프리페치(limit=12&road=hw) 등 */
    return url.indexOf('radiusKm=15') >= 0;     /* m73327 rkCctvLoad 전용 주소 */
  }
  function buildDoc(items) {
    return { ok: true, at: now(), radiusKm: 15, road: S.road, type: 1,
      items: items || [], total: (items || []).length, count: (items || []).length, note: '' };
  }
  function resolvePending(doc) {
    var list = S.pending; S.pending = [];
    var body = JSON.stringify(doc);
    for (var i = 0; i < list.length; i++) {
      try { list[i](new Response(body, { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8' } })); } catch (e) {}
    }
  }
  if (prevFetch) {
    window.fetch = function (input, init) {
      var u = urlOf(input);
      if (isLegacySheetList(u)) {
        return new Promise(function (res) {
          S.pending = [res];
          setTimeout(function () {
            if (!S.open) return;
            if (S.loading) return;                       /* 우리 로더가 진행 중 → 끝나면 resolvePending */
            var C = window.rkCctv;
            if (S.listState === 'ok' && C && C.items && C.items.length && samePlaceKey()) {
              /* 95초 자동 갱신·rkCctvReconnect 등 — 지금 목록을 그대로 돌려준다(재생 재연결만) */
              resolvePending(buildDoc(C.items.slice()));
            } else if (S.listState === 'idle' || S.listState === 'fail' || S.listState === 'needloc') {
              startLoad(S.road, { force: true });
            }
          }, 0);
        });
      }
      return prevFetch(input, init);
    };
  }

  /* ══════════════════════════════════════════════════════════════════════════
     위치 · 키
     ══════════════════════════════════════════════════════════════════════════ */
  function curPoint() {
    try {
      var C = window.rkCctv;
      if (C && C.point && C.point.lat != null && C.point.lng != null && isFinite(Number(C.point.lat)) && isFinite(Number(C.point.lng))) {
        return { lat: Number(C.point.lat), lng: Number(C.point.lng) };
      }
    } catch (e) {}
    return null;
  }
  function keyOf(p) { return p ? (p.lat.toFixed(2) + ',' + p.lng.toFixed(2)) : ''; }
  function samePlaceKey() {
    var p = curPoint(); if (!p) return false;
    return S.okKey === keyOf(p) + '|' + S.road;
  }
  function ensurePos(seq, cb) {
    var p = curPoint();
    if (p) { cb(true); return; }
    if (!navigator.geolocation) { cb(false); return; }
    var done = false;
    function fin(ok) { if (done) return; done = true; try { cb(ok); } catch (e) {} }
    var timer = setTimeout(function () { fin(false); }, 8000);
    try {
      navigator.geolocation.getCurrentPosition(function (pos) {
        clearTimeout(timer);
        try {
          var la = Number(pos.coords.latitude), ln = Number(pos.coords.longitude);
          if (isFinite(la) && isFinite(ln) && Math.abs(la) > 0.001 && Math.abs(ln) > 0.001) {
            var C = window.rkCctv; if (C) C.point = { lat: la, lng: ln, label: '현위치', fresh: 1 };
            try { if (window.rkCctvPaint) window.rkCctvPaint(); } catch (e0) {}
            fin(true);
          } else fin(false);
        } catch (e1) { fin(false); }
      }, function () { clearTimeout(timer); fin(false); }, { enableHighAccuracy: true, timeout: 7000, maximumAge: 10000 });
    } catch (e2) { clearTimeout(timer); fin(false); }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     B. 목록 로더 (road=hw / road=rd) — 9s → 24s 재시도 → 정직한 실패 + 자동 재시도
     ══════════════════════════════════════════════════════════════════════════ */
  function stopMainVideo() {
    try { var C = window.rkCctv; if (C) { if (C.hls) { try { C.hls.destroy(); } catch (e0) {} C.hls = null; } C.sel = null; C.fails = 0; C.busy = false; C.still = 0; } } catch (e1) {}
    try { var v = id('cctv-video'); if (v) { v.pause(); try { v.removeAttribute('src'); v.load(); } catch (e2) {} } } catch (e3) {}
    try { var si = id('cctv-still'); if (si) { si.style.display = 'none'; try { si.removeAttribute('src'); } catch (e4) {} } } catch (e5) {}
    try { if (window.rkCctvState) window.rkCctvState(''); } catch (e6) {}
  }
  function resetMainHealth() {
    S.mainAlive = false; S.mainEverAlive = false; S.mainDead = false;
    S.m.deadSince = 0; S.m.retryAt = 0; S.m.lastT = -1; S.m.lastAdv = 0;
    hideMainDeadUI();
  }
  function resetForSwitch(road) {
    var C = window.rkCctv;
    if (C) { try { C.items = []; C.sel = null; } catch (e0) {} }
    stopMainVideo();
    resetMainHealth();
    try { if (window.rkRoomReset) window.rkRoomReset(); } catch (e1) {}
    try { var nm = id('cctv-now-name'); if (nm) nm.textContent = (ROAD_NAME[road] || '') + ' CCTV 확인 중…'; } catch (e2) {}
  }
  function resolveLegacyLoad() {
    /* 레거시 rkCctvLoad 를 실행해 두면 fetch 가로채기(pending)가 걸리고,
       우리가 응답을 resolvePending 하면 기존 finish(rkCctv.items·렌더·지도핀·메인 재생)가 그대로 돈다 */
    try { if (typeof window.rkCctvLoad === 'function') window.rkCctvLoad({ restart: true }); } catch (e) {}
  }
  function startLoad(road, opts) {
    opts = opts || {};
    road = (road === 'rd') ? 'rd' : 'hw';
    var seq = ++S.seq;
    S.road = road; S.loading = true; S.listState = 'loading'; S.listFailAt = 0; S.attempt = 0; S.lastFail = '';
    paintTabs();
    resetForSwitch(road);
    paintListStatus();
    ensurePos(seq, function (ok) {
      if (seq !== S.seq) return;
      if (!ok) { S.loading = false; S.listState = 'needloc'; S.listFailAt = now(); paintListStatus(); return; }
      resolveLegacyLoad();
      doAttempt(road, seq, 0);
    });
  }
  function doAttempt(road, seq, n) {
    if (seq !== S.seq) return;
    S.attempt = n;
    paintListStatus();
    var p = curPoint();
    if (!p) { failList(road, seq, 'needloc'); return; }
    var timeout = (n === 0) ? LIST_TIMEOUT_1 : LIST_TIMEOUT_2;
    var url = API + '/api/cctv?lat=' + encodeURIComponent(Number(p.lat).toFixed(5)) +
      '&lng=' + encodeURIComponent(Number(p.lng).toFixed(5)) +
      '&radiusKm=15&limit=12&road=' + road + '&rk900=1&_=' + now();
    var ctl = null; try { if (typeof AbortController === 'function') ctl = new AbortController(); } catch (e0) {}
    var timer = setTimeout(function () { try { if (ctl) ctl.abort(); } catch (e1) {} }, timeout);
    var done = false;
    function fin(j, err) {
      if (done) return; done = true; clearTimeout(timer);
      if (seq !== S.seq) return;
      var items = (j && j.ok !== false && Array.isArray(j.items)) ? j.items : [];
      if (items.length) { onListOk(road, seq, items, j); return; }
      var code = err || (j && (j.error || (j.timeout ? 'timeout' : (j.upstream ? String(j.upstream).slice(0, 40) : (j.ok ? 'empty' : 'fail'))))) || 'empty';
      if (n === 0) {
        S.attempt = 1;
        paintListStatus();
        setTimeout(function () { if (seq === S.seq) doAttempt(road, seq, 1); }, LIST_RETRY_GAP);
        return;
      }
      failList(road, seq, code);
    }
    try {
      prevFetch(url, { cache: 'no-store', signal: ctl ? ctl.signal : undefined }).then(function (r) {
        if (!r) { fin(null, 'noresp'); return; }
        if (!r.ok) { fin(null, 'http' + r.status); return; }
        return r.json().then(function (j) { fin(j, ''); }, function () { fin(null, 'badjson'); });
      })['catch'](function (e) {
        var ab = !!(e && (e.name === 'AbortError' || /abort/i.test(String(e.message || e))));
        fin(null, ab ? 'timeout' : 'neterr');
      });
    } catch (e) { fin(null, 'exception'); }
  }
  function onListOk(road, seq, items, j) {
    S.loading = false; S.listState = 'ok'; S.listFailAt = 0; S.lastFail = '';
    S.lastOkAt = now(); S.lastOkN = items.length;
    var p = curPoint(); S.okKey = keyOf(p) + '|' + road;
    hideListOv();
    resolvePending(buildDoc(items));
    setTimeout(function () { if (seq !== S.seq) return; try { if (window.rkRoomRefresh) window.rkRoomRefresh(); } catch (e) {} paintListStatus(); }, 120);
    setTimeout(function () { if (seq === S.seq) paintListStatus(); }, 520);
  }
  function failList(road, seq, code) {
    if (seq !== S.seq) return;
    S.loading = false; S.listState = (code === 'needloc') ? 'needloc' : 'fail';
    S.lastFail = String(code || 'fail'); S.listFailAt = now();
    paintListStatus();
  }

  /* ══════════════════════════════════════════════════════════════════════════
     C. 도로 탭 (고속도로 · 일반국도 · 전용도로 · 시내도로)
     ══════════════════════════════════════════════════════════════════════════ */
  function tabOf(el) {
    if (!el) return '';
    if (el.id === 'rk853CctvHw') return 'hw';
    if (el.id === 'rk853CctvRd') return 'rd';
    if (el.id === 'rk860CctvEx') return 'ex';
    if (el.id === 'rk860CctvCity') return 'city';
    return '';
  }
  function paintTabs() {
    var hw = id('rk853CctvHw'), rd = id('rk853CctvRd');
    var showRoad = (S.road === 'hw' || S.road === 'rd');
    if (hw) {
      var onH = showRoad && S.road === 'hw';
      if (hw.classList.contains('on') !== onH) hw.classList.toggle('on', onH);
      hw.setAttribute('aria-selected', onH ? 'true' : 'false');
    }
    if (rd) {
      var onR = showRoad && S.road === 'rd';
      if (rd.classList.contains('on') !== onR) rd.classList.toggle('on', onR);
      rd.setAttribute('aria-selected', onR ? 'true' : 'false');
    }
  }
  function selectRoad(code) {
    code = (code === 'rd' || code === 'ex' || code === 'city') ? code : 'hw';
    S.tabClicks++;
    S.road = code;
    hideListOv();
    if (code === 'ex' || code === 'city') {
      S.seq++; S.loading = false; S.listState = 'honest'; S.attempt = 0;
      resetForSwitch(code);
      paintTabs();
      try {
        var lnx = id('cctv-listnote');
        if (lnx) lnx.textContent = (code === 'city') ? '시내도로 — 공개 연동 준비 중(거짓 재생 없음)' : '전용도로 — 공개 실시간 영상 연동 없음';
      } catch (eLn) {}
      try { if (window.__rk860 && typeof window.__rk860.setSheetRoad === 'function') window.__rk860.setSheetRoad(code); } catch (e) {}
      try { if (window.rkCctvState) window.rkCctvState(''); } catch (e1) {}
      return;
    }
    try { if (window.__rk860 && typeof window.__rk860.setSheetRoad === 'function') window.__rk860.setSheetRoad(''); } catch (e2) {}
    startLoad(code, {});
  }
  function retryList() {
    S.listRetries++;
    if (S.road === 'ex' || S.road === 'city') { selectRoad('hw'); return; }
    startLoad(S.road, { force: true });
  }

  /* ══════════════════════════════════════════════════════════════════════════
     D. 목록 상태 UI (목록 안내줄 · 칸 문구 · 실패 오버레이)
     ══════════════════════════════════════════════════════════════════════════ */
  function ensureListOv() {
    var ov = id('rk900ListOv');
    if (ov) return ov;
    ov = document.createElement('div');
    ov.id = 'rk900ListOv'; ov.className = 'rk900-ov'; ov.hidden = true;
    ov.setAttribute('role', 'alert');
    ov.innerHTML = '<div class="rk900-list-card">'
      + '<b id="rk900ListT">목록을 불러오지 못했어요</b>'
      + '<p id="rk900ListS">통신이 잠시 불안정해요. 자동으로 다시 시도합니다.</p>'
      + '<button type="button" id="rk900ListRe">↻ 다시 시도</button></div>';
    var host = id('cctv-sheet') || document.body;
    try { host.appendChild(ov); } catch (e) { document.body.appendChild(ov); }
    return ov;
  }
  function showListOv(road, kind) {
    var ov = ensureListOv();
    var rn = ROAD_NAME[road] || '도로';
    var t = id('rk900ListT'), s = id('rk900ListS');
    if (kind === 'needloc') {
      if (t) t.textContent = '현재 위치를 확인할 수 없어요';
      if (s) s.textContent = '위치 권한을 허용하거나 [현위치]를 눌러 주세요.';
    } else {
      if (t) t.textContent = rn + ' CCTV 목록을 불러오지 못했어요';
      if (s) s.textContent = '국가교통정보센터 응답이 지연되고 있어요 — 8초마다 자동으로 다시 시도합니다.';
    }
    ov.setAttribute('data-road', road);
    /* 메인 창(#cctv-stage) 위에만 띄운다 — 4+1 칸·탭·목록은 그대로 보인다 */
    try {
      var stg = id('cctv-stage');
      if (stg) {
        var rr = stg.getBoundingClientRect();
        ov.style.top = Math.round(rr.top) + 'px';
        ov.style.left = Math.round(rr.left) + 'px';
        ov.style.width = Math.round(rr.width) + 'px';
        ov.style.height = Math.round(rr.height) + 'px';
        ov.style.bottom = 'auto';
        ov.style.right = 'auto';
      }
    } catch (eL) {}
    if (ov.hidden) ov.hidden = false;
  }
  function hideListOv() {
    var ov = id('rk900ListOv');
    if (ov && !ov.hidden) ov.hidden = true;
  }
  function paintListStatus() {
    var sh = id('cctv-sheet');
    if (!sh || sh.hidden) { hideListOv(); return; }
    var road = S.road, rn = ROAD_NAME[road] || '';
    if (road === 'ex' || road === 'city') { hideListOv(); return; }
    var ln = id('cctv-listnote');
    var C = window.rkCctv;
    var hasItems = !!(C && C.items && C.items.length);
    if (S.listState === 'loading') {
      hideListOv();
      if (ln) {
        var tl = rn + ' CCTV 목록 확인하는 중…' + (S.attempt > 0 ? ' (2차 확인)' : '');
        if (txt(ln) !== tl) ln.textContent = tl;
      }
      if (!hasItems) {
        var tt = rn + ' 영상 목록 불러오는 중…' + (S.attempt > 0 ? ' · 다시 확인' : '');
        qa('#cctv-room .rkc-rt').forEach(function (c) {
          if (c.classList.contains('rkc-city-wait')) return;
          var st = c.querySelector('.rkc-rt-st'); if (!st) return;
          if (st.hidden) st.hidden = false;
          if (txt(st) !== tt) st.textContent = tt;
        });
        var nm = id('cctv-now-name'); if (nm && txt(nm) !== rn + ' CCTV 찾는 중…') nm.textContent = rn + ' CCTV 찾는 중…';
      }
      var stEl = id('cctv-state'), stx = id('cctv-state-tx');
      if (stEl && !stEl.hidden && !S.mainDead && stx) {
        var ctxt = rn + ' 목록 확인 중…';
        if (txt(stx) !== ctxt) stx.textContent = ctxt;
      }
      return;
    }
    if (S.listState === 'fail' || S.listState === 'needloc') {
      showListOv(road, S.listState);
      /* v922 (168⑥) — 빈 화면 «↻ 다시 시도» 버튼은 위 오버레이 1곳에만 둔다.
         목록 안내줄·4+1 각 칸에는 같은 재시도 문구를 반복하지 않고 짧은 안내만 남긴다. */
      var lt = (S.listState === 'needloc') ? '위치 확인 필요 — [현위치]' : (rn + ' 목록 응답 지연 — 잠시 뒤 자동으로 다시 확인해요');
      if (ln) { if (txt(ln) !== lt) ln.textContent = lt; }
      if (!hasItems) {
        var tf = (S.listState === 'needloc') ? '위치 확인 필요' : '목록 응답 지연';
        qa('#cctv-room .rkc-rt').forEach(function (c) {
          if (c.classList.contains('rkc-city-wait')) return;
          var st = c.querySelector('.rkc-rt-st'); if (!st) return;
          if (st.hidden) st.hidden = false;
          if (txt(st) !== tf) st.textContent = tf;
        });
      }
      if (S.listState === 'fail' && (now() - S.listFailAt) >= AUTO_RETRY_MS) startLoad(road, { force: true });
      return;
    }
    if (S.listState === 'ok') {
      if (!hasItems) {
        /* 레거시 95초 자등 갱신이 빈 응답을 덜어 목록이 지는 경우 — «ok + 0곳» 모순 상태 금지 */
        S.listState = 'fail'; S.lastFail = S.lastFail || 'empty'; S.listFailAt = S.listFailAt || now();
        paintListStatus();
        return;
      }
      hideListOv();
      var n = C.items.length;
      var tl2 = rn + ' ' + n + '곳 · 가까운 순 · 자동 갱신';
      if (ln && txt(ln) !== tl2) ln.textContent = tl2;
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     E. 메인 창 상태 — «영상 연결 중…» → «영상이 나오지 않아요» + [↻ 다시 시도]
     ══════════════════════════════════════════════════════════════════════════ */
  function ensureMainDeadUI() {
    var stEl = id('cctv-state'); if (!stEl) return;
    if (!id('rk900MainSub')) {
      var sub = document.createElement('span');
      sub.id = 'rk900MainSub'; sub.className = 'rk900-st-sub';
      sub.textContent = '자동으로 다시 연결하고 있어요…';
      stEl.appendChild(sub);
    }
    if (!id('rk900MainRe')) {
      var b = document.createElement('button');
      b.id = 'rk900MainRe'; b.type = 'button'; b.className = 'rk900-re';
      b.textContent = '↻ 다시 시도';
      b.setAttribute('aria-label', '지금 CCTV 영상 다시 연결');
      stEl.appendChild(b);
    }
    if (!stEl.classList.contains('rk900-main-dead')) stEl.classList.add('rk900-main-dead');
  }
  function hideMainDeadUI() {
    var stEl = id('cctv-state');
    if (stEl && stEl.classList.contains('rk900-main-dead')) stEl.classList.remove('rk900-main-dead');
    if (stEl) {
      try { delete stEl.dataset.rk816kConn; } catch (eH0) {}
      ['position', 'left', 'top', 'width', 'height', 'transform'].forEach(function (k) { try { stEl.style.removeProperty(k); } catch (eH1) {} });
    }
    var sub = id('rk900MainSub'); if (sub && !sub.hidden) sub.hidden = true;
    var b = id('rk900MainRe'); if (b && !b.hidden) b.hidden = true;
  }
  function showMainDeadUI() {
    ensureMainDeadUI();
    var stEl = id('cctv-state');
    /* v816k cctvLiveGate(250ms)가 «live» 로 잡으면 .cctv-state 를 hidden 으로 되돌린다 →
       매 틱(300ms)마다 안내를 다시 보이는 상태로 되돌린다(버튼이 자식이라 부모가 hidden 이면 안 보임).
       ※ rk816k-conn 클래스는 쓰지 않는다 — rk-v856.css 가 .rk816k-conn > #cctv-state-tx 를 display:none 하기 때문 */
    if (stEl) {
      if (stEl.hidden) stEl.hidden = false;
      if (stEl.classList.contains('rk816k-conn')) stEl.classList.remove('rk816k-conn');
      try { delete stEl.dataset.rk816kConn; } catch (eS0) {}
      /* v900 — 무대(#cctv-stage) 좌표에 딱 고정(레이아웃마다 컨테이닝 블록이 달라도 «공중에 뜨는» 일 0) */
      try {
        var stg = id('cctv-stage');
        if (stg) {
          var rr = stg.getBoundingClientRect();
          stEl.style.position = 'fixed';
          stEl.style.left = Math.round(rr.left) + 'px';
          stEl.style.top = Math.round(rr.top) + 'px';
          stEl.style.width = Math.round(rr.width) + 'px';
          stEl.style.height = Math.round(rr.height) + 'px';
          stEl.style.transform = 'none';
        }
      } catch (eS1) {}
    }
    var sub = id('rk900MainSub'); if (sub && sub.hidden) sub.hidden = false;
    var b = id('rk900MainRe'); if (b && b.hidden) b.hidden = false;
    var stx = id('cctv-state-tx');
    if (stx && txt(stx) !== '영상이 나오지 않아요') stx.textContent = '영상이 나오지 않아요';
  }
  function pickMainIdx() {
    var C = window.rkCctv;
    if (!C || !C.items || !C.items.length) return -1;
    var nm = C.sel && C.sel.name;
    for (var i = 0; i < C.items.length; i++) { if (C.items[i] && C.items[i].name === nm) return i; }
    return 0;
  }
  function retryMain(why) {
    var C = window.rkCctv;
    var idx = pickMainIdx();
    if (idx < 0) return false;
    S.mainRetries++;
    /* v900 — 자동 재연결은 «영상이 나오지 않아요» 안내를 끄지 않는다(깜박임 0).
       프레임이 실제로 들어오면 mainTick 이 alive 로 판정해 안내를 내린다. */
    S.m.lastT = -1; S.m.lastAdv = 0; S.m.retryAt = now();
    if (!S.mainDead) { S.m.deadSince = 0; hideMainDeadUI(); }
    else { showMainDeadUI(); }
    try { C.fails = 0; C.busy = false; } catch (e0) {}
    if (!S.mainDead) { try { if (window.rkCctvState) window.rkCctvState(''); } catch (e1) {} }
    try { if (window.rkCctvPlay) window.rkCctvPlay(idx); } catch (e2) {}
    try { window.__rk900MainRetry = { idx: idx, why: why || 'auto', at: now(), n: S.mainRetries }; } catch (e3) {}
    return true;
  }
  /* ══════════════════════════════════════════════════════════════════════════
     v900 — 보라색 세로줄 글리치 프레임 자동 감지·건너뛰기 가드 (50번 rv50 과 동일 알고리즘 공통 적용)
       · 96×54 로 축소 복사해 ① 고채도 보라/자홍 비율 ② 이웃 열 평균색 차이(세로줄) ③ 열 안 세로 균일도
       · 캔버스 오염(tainted)·준비 전이면 null(오탐 0) · 같은 칸 2회 연속 glitch 일 때만 불량 처리
     ══════════════════════════════════════════════════════════════════════════ */
  var glitchCanvas = null;
  function frameGlitch(v) {
    try {
      if (!v) return null;
      var vw = (v.videoWidth || v.naturalWidth) | 0, vh = (v.videoHeight || v.naturalHeight) | 0;
      if (vw < 16 || vh < 16 || (v.readyState !== undefined && v.readyState < 2) || v.error) return null;
      if (!glitchCanvas) glitchCanvas = document.createElement('canvas');
      var CW = 96, CH = 54;
      if (glitchCanvas.width !== CW) { glitchCanvas.width = CW; glitchCanvas.height = CH; }
      var g = glitchCanvas.getContext('2d', { willReadFrequently: true });
      if (!g) return null;
      g.drawImage(v, 0, 0, CW, CH);
      var d = g.getImageData(0, 0, CW, CH).data;
      var colR = [], colG = [], colB = [];
      var purple = 0, total = CW * CH, x, y;
      for (x = 0; x < CW; x++) {
        var sr = 0, sg = 0, sb = 0;
        for (y = 0; y < CH; y++) {
          var i = (y * CW + x) * 4, r = d[i], gg = d[i + 1], b = d[i + 2];
          sr += r; sg += gg; sb += b;
          var mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
          var sat = mx ? (mx - mn) / mx : 0;
          if (mx >= 70 && sat >= 0.12 && r >= gg * 1.08 && b >= gg * 1.08 && b >= r * 0.85) purple++;
        }
        colR.push(sr / CH); colG.push(sg / CH); colB.push(sb / CH);
      }
      var purpleRatio = purple / total;
      var colDiff = 0, rowVar = 0;
      for (x = 1; x < CW; x++) {
        colDiff += Math.abs(colR[x] - colR[x - 1]) + Math.abs(colG[x] - colG[x - 1]) + Math.abs(colB[x] - colB[x - 1]);
      }
      colDiff = colDiff / ((CW - 1) * 3);
      for (x = 0; x < CW; x++) {
        var sd = 0;
        for (y = 0; y < CH; y++) {
          var j = (y * CW + x) * 4;
          sd += Math.abs(d[j] - colR[x]) + Math.abs(d[j + 1] - colG[x]) + Math.abs(d[j + 2] - colB[x]);
        }
        rowVar += sd / (CH * 3);
      }
      rowVar = rowVar / CW;
      var purpleStripe = purpleRatio >= 0.50 && colDiff >= 8 && rowVar <= 24;
      var solidPurple = purpleRatio >= 0.78;
      return {
        glitch: (purpleStripe || solidPurple),
        purpleRatio: Math.round(purpleRatio * 100) / 100,
        colDiff: Math.round(colDiff * 10) / 10,
        rowVar: Math.round(rowVar * 10) / 10,
        w: vw, h: vh
      };
    } catch (e0) { return null; }
  }
  try { window.__rk900Glitch = frameGlitch; } catch (eGl) {}
  var glitchBad = {};
  function skipMainGlitch(gf, t) {
    var Cx = window.rkCctv, cur = Cx && Cx.sel ? String(Cx.sel.name || '') : '';
    var items = (Cx && Cx.items) || [];
    if (cur) glitchBad[cur] = t;
    S.glitchCount = (S.glitchCount || 0) + 1;
    S.lastGlitch = { where: 'main', from: cur, at: t, info: gf };
    try { window.__rk900MainGlitch = { from: cur, at: t, info: gf, n: S.glitchCount }; } catch (eG1) {}
    var healthy = [];
    try {
      var st2 = (typeof window.rkRoomState === 'function') ? window.rkRoomState() : null;
      if (st2 && st2.states) {
        for (var hi = 0; hi < st2.cells.length; hi++) {
          var hs = st2.states[hi];
          if (st2.cells[hi] && hs && (hs.w > 0 || hs.ct > 0 || hs.img)) healthy.push(st2.cells[hi]);
        }
      }
    } catch (eG2) {}
    var tried = S.switchTried || (S.switchTried = {});
    tried[cur] = 1;
    var cand = -1;
    for (var ii = 0; ii < items.length; ii++) {
      if (!items[ii] || items[ii].name === cur || tried[items[ii].name] || glitchBad[items[ii].name]) continue;
      if (healthy.indexOf(items[ii].name) >= 0) { cand = ii; break; }
    }
    if (cand < 0) {
      for (var jj = 0; jj < items.length; jj++) {
        if (items[jj] && items[jj].name !== cur && !tried[items[jj].name] && !glitchBad[items[jj].name]) { cand = jj; break; }
      }
    }
    if (cand >= 0) {
      S.allowSwitchAt = t; S.mainEverAlive = false;
      S.m.deadSince = t; S.m.retryAt = t; S.m.lastT = -1; S.m.lastAdv = 0; S.mainRetries = 0; S.gAt = 0; S.gHits = 0;
      try { if (window.rkCctvPlay) window.rkCctvPlay(cand); } catch (eSw) {}
      try { window.__rk900MainSwitch = { from: cur, to: items[cand].name, at: t, healthy: healthy.indexOf(items[cand].name) >= 0, why: 'glitch' }; } catch (eSw2) {}
    } else {
      S.gAt = 0; S.gHits = 0;
      retryMain('glitch');
    }
  }
  /* 메인 영상 요소 — 2창 모드에서 포커스가 2번 창이면 #cctv-video2 가 실제 재생 창이다 */
  function mainVideoEl() {
    try {
      var C = window.rkCctv;
      if (C && C.duo && typeof window.rkCctvFocusSlot === 'function' && window.rkCctvFocusSlot() === 1) {
        var v2 = id('cctv-video2'); if (v2) return v2;
      }
    } catch (e0) {}
    return id('cctv-video');
  }
  function mainTick() {
    var sh = id('cctv-sheet'); if (!sh || sh.hidden) return;
    if (S.road === 'ex' || S.road === 'city') { resetMainHealth(); return; }
    var C = window.rkCctv;
    var hasSel = !!(C && C.sel && C.items && C.items.length);
    if (!hasSel) {
      /* 목록은 있는데 메인 선택이 비어 있는 경우(전환 직후) — 6초 뒤 한 번만 첫 카메라를 붙인다 */
      if (C && C.items && C.items.length && !S.autoPickAt) {
        S.autoPickAt = now();
        setTimeout(function () {
          var C2 = window.rkCctv;
          if (!S.open) return;
          if (C2 && !C2.sel && C2.items && C2.items.length) { try { if (window.rkCctvPlay) window.rkCctvPlay(0); } catch (eA0) {} }
        }, 6000);
      }
      resetMainHealth(); return;
    }
    S.autoPickAt = 0;
    var v = mainVideoEl();
    var t = now();
    var alive = !!(v && v.readyState >= 2 && v.videoWidth > 0 && !v.error);
    if (alive) {
      if (S.m.lastT < 0) S.m.lastT = 0;
      if (Math.abs(v.currentTime - S.m.lastT) > 0.001) { S.m.lastT = v.currentTime; S.m.lastAdv = t; }
      if (!S.m.lastAdv) S.m.lastAdv = t;
      alive = (t - S.m.lastAdv) < 2500;
    }
    if (alive) {
      S.mainAlive = true; S.mainEverAlive = true; S.mainDead = false;
      S.m.deadSince = 0; S.m.retryAt = 0;
      hideMainDeadUI();
      /* v900 — 보라색 세로줄 글리치 프레임: 1.2초 간격 샘플 · 2회 연속이면 그 카메라를 건너뛰고 다음 카메라로 */
      if (!S.gAt || (t - S.gAt) >= 1200) {
        S.gAt = t;
        var gfM = frameGlitch(v);
        if (gfM && gfM.glitch) {
          S.gHits = (S.gHits || 0) + 1;
          if (S.gHits >= 2) { S.gHits = 0; skipMainGlitch(gfM, t); return; }
        } else { S.gHits = 0; }
      }
      return;
    }
    S.mainAlive = false;
    if (!S.m.deadSince) S.m.deadSince = t;
    var err = !!(v && v.error);
    var grace = S.mainEverAlive ? LOST_GRACE : (err ? ERR_GRACE : FIRST_GRACE);
    if (err && !S.mainEverAlive) grace = Math.min(grace, ERR_GRACE);
    if (S.mainDead) grace = 0;   /* 이미 죽음 안내 중이면 다시 살아날 때까지 그대로 보여 준다 */
    if ((t - S.m.deadSince) < grace) {
      /* 연결 중 — v816k «연결 중…» 을 «영상 연결 중…» 으로 */
      hideMainDeadUI();
      var stEl = id('cctv-state'), stx = id('cctv-state-tx');
      if (stEl && !stEl.hidden && stx && txt(stx) !== '영상 연결 중…') stx.textContent = '영상 연결 중…';
      return;
    }
    S.mainDead = true;
    showMainDeadUI();
    if (!S.m.retryAt) S.m.retryAt = t;
    if ((t - S.m.retryAt) >= RECONNECT_MS) { S.m.retryAt = t; retryMain('auto'); }
    /* v900 — 같은 카메라 재연결을 2번까지 해도 안 살아나면: 4+1 칸에서 실제로 재생 중인 다른 카메라로 한 번만 옮긴다
       (안내는 그대로 띄운 채, 바뀐 이름과 재생만 보여 준다 · 작업 중 화면이 완전히 죽는 일 방지) */
    if (S.mainRetries >= 2 && (t - S.m.deadSince) > 15000) {
      var healthy = [];
      var st2 = (typeof window.rkRoomState === 'function') ? window.rkRoomState() : null;
      if (st2 && st2.states) {
        for (var hi = 0; hi < st2.cells.length; hi++) {
          var hs = st2.states[hi];
          if (!st2.cells[hi] || !hs) continue;
          if (hs.w > 0 || hs.ct > 0 || hs.img) healthy.push(st2.cells[hi]);
        }
      }
      var Cx = window.rkCctv, cur = Cx && Cx.sel ? String(Cx.sel.name || '') : '';
      var items = (Cx && Cx.items) || [];
      var tried = S.switchTried || {};
      var cand = -1, viaHealthy = false;
      for (var ii = 0; ii < items.length; ii++) {
        if (!items[ii] || items[ii].name === cur || tried[items[ii].name]) continue;
        if (healthy.indexOf(items[ii].name) >= 0) { cand = ii; viaHealthy = true; break; }
      }
      if (cand < 0 && (t - S.m.deadSince) > 25000) {
        for (var jj = 0; jj < items.length; jj++) {
          if (items[jj] && items[jj].name !== cur && !tried[items[jj].name]) { cand = jj; break; }
        }
      }
      if (cand >= 0) {
        S.switchTried = tried; tried[items[cand].name] = 1;
        S.allowSwitchAt = t; S.mainEverAlive = false;
        S.m.deadSince = t; S.m.retryAt = t; S.m.lastT = -1; S.m.lastAdv = 0; S.mainRetries = 0;
        try { if (window.rkCctvPlay) window.rkCctvPlay(cand); } catch (eSw) {}
        try { window.__rk900MainSwitch = { from: cur, to: items[cand].name, at: t, healthy: viaHealthy }; } catch (eSw2) {}
      }
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     E-2. v815f 「메인 5.5초 무프레임 워치독」 = 미로딩의 두 번째 원인
        ITS HLS 첫 프레임은 9~14초인데 워치독이 5.6초에 다른 CCTV 로 갈아타기를 반복 → 47초가 지나도
        첫 프레임을 못 받는다(칸은 720px 인데 메인만 계속 바뀌던 실측).
        → 사용자가 직접 고른 톡(pointer 1.2초 내)만 통과시키고, 자동 갈아타기는 같은 카메라 재연결로 막는다.
     ══════════════════════════════════════════════════════════════════════════ */
  var lastPointer = 0, playWrap = null, playSkips = 0;
  function wrapCctvPlay() {
    if (playWrap || typeof window.rkCctvPlay !== 'function') return;
    var orig = window.rkCctvPlay;
    playWrap = function (i) {
      try {
        var C = window.rkCctv;
        var cur = C && C.sel ? String(C.sel.name || '') : '';
        var want = (C && C.items && C.items[i | 0]) ? String(C.items[i | 0].name || '') : '';
        var userTap = (now() - lastPointer) < 1200;
        var allow = (now() - (S.allowSwitchAt || 0)) < 1500;
        if (cur && want && cur !== want && !userTap && !allow) {
          playSkips++; S.playSkips = playSkips;
          try { window.__rk900PlayGuard = { at: now(), skipped: cur + ' -> ' + want, n: playSkips }; } catch (e0) {}
          return false;
        }
      } catch (e1) {}
      return orig.apply(this, arguments);
    };
    try { window.rkCctvPlay = playWrap; } catch (e2) {}
  }
  try { document.addEventListener('pointerdown', function () { lastPointer = now(); }, true); } catch (eP) {}

  /* ══════════════════════════════════════════════════════════════════════════
     F-2. 4+1 칸 100% 확장 닫기 버튼 — 확장한 타일(z 100060)이 #rk814-tilefs 바의 ✕(100040)를 덮어 누를 수 없던 문제
        → 같은 스테킹 컨텍스트에서 타일보다 위(z 100085)에 [✕] 을 띄운다. 백·LIFO 는 기존 그대로.
     ══════════════════════════════════════════════════════════════════════════ */
  function tfsIsOpen() {
    var ov = id('rk814-tilefs');
    return !!(ov && !ov.hidden && q('#cctv-room .rkc-rt.rk814-in-fs'));
  }
  function syncTfsX() {
    var open = tfsIsOpen();
    var b = id('rk900TfsX');
    if (!open) { if (b && !b.hidden) b.hidden = true; return; }
    if (!b) {
      b = document.createElement('button');
      b.id = 'rk900TfsX'; b.type = 'button';
      b.textContent = '✕';
      b.setAttribute('aria-label', '크게 보기 닫고 원래 4+1 자리로');
      var host = id('cctv-sheet') || document.body;
      try { host.appendChild(b); } catch (e0) { document.body.appendChild(b); }
    }
    if (b.hidden) b.hidden = false;
    if (b.parentNode !== id('cctv-sheet') && id('cctv-sheet')) { try { id('cctv-sheet').appendChild(b); } catch (e1) {} }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     F. 시트 열기/닫기 · rkCctvOpen 래핑 · 탭 클릭 가로채기
     ══════════════════════════════════════════════════════════════════════════ */
  function sheetOpen() {
    var sh = id('cctv-sheet');
    if (!sh || sh.hidden) return false;
    try { var cs = getComputedStyle(sh); if (cs.display === 'none' || cs.visibility === 'hidden') return false; } catch (e0) {}
    return true;
  }
  function onSheetOpen() {
    S.switchTried = {};
    glitchBad = {}; S.gAt = 0; S.gHits = 0;
    var sh = id('cctv-sheet'); if (!sh || sh.hidden) { S.open = false; return; }
    var first = !S.open;
    S.open = true;
    if (!first && S.listState !== 'idle') { paintTabs(); return; }
    /* 열 때는 항상 고속도로 탭부터 (default) */
    S.road = 'hw';
    S.listState = 'idle'; S.loading = false; S.attempt = 0; S.seq++;
    paintTabs();
    try { if (window.__rk860 && typeof window.__rk860.setSheetRoad === 'function') window.__rk860.setSheetRoad(''); } catch (e0) {}
    S.tabClicks = 0;
    startLoad('hw', {});
  }
  function wrapCctvOpen() {
    try {
      if (typeof window.rkCctvOpen === 'object' || window.rkCctvOpen === undefined || window.rkCctvOpen === null) { /* not yet */ }
      var cur = window.rkCctvOpen;
      if (typeof cur === 'function' && !cur.__rk900) {
        var w = function () {
          var r = cur.apply(this, arguments);
          try { setTimeout(onSheetOpen, 0); } catch (e0) {}
          return r;
        };
        w.__rk900 = 1;
        try { window.rkCctvOpen = w; } catch (e1) {}
      }
    } catch (e2) {}
  }
  function onDocClick(e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t) return;
    /* 4+1 칸 [↻ 다시 시도] · 메인 [↻ 다시 시도] · 목록 실패 [↻ 다시 시도] */
    if (t.closest('#rk900TfsX')) {
      e.preventDefault(); e.stopPropagation(); try { e.stopImmediatePropagation(); } catch (e4) {}
      try { if (typeof window.rkCctvTileFsClose === 'function') window.rkCctvTileFsClose(); } catch (e5) {}
      var xb = id('rk900TfsX'); if (xb) xb.hidden = true;
      return;
    }
    if (t.closest('#rk900MainRe')) {
      e.preventDefault(); e.stopPropagation(); try { e.stopImmediatePropagation(); } catch (e0) {}
      retryMain('button');
      return;
    }
    if (t.closest('#rk900ListRe')) {
      e.preventDefault(); e.stopPropagation(); try { e.stopImmediatePropagation(); } catch (e1) {}
      retryList();
      return;
    }
    if (t.closest('#rk860CityWait [data-rk860-city-back]')) {
      e.preventDefault(); e.stopPropagation(); try { e.stopImmediatePropagation(); } catch (e2) {}
      selectRoad('hw');
      return;
    }
    var tb = t.closest('#rk860hRoadRow .rk860h-roadbox, #rk860hRoadRow button.rk853-ctab, #cctv-tabs #rk853CctvHw, #cctv-tabs #rk853CctvRd, #cctv-tabs #rk860CctvEx, #cctv-tabs #rk860CctvCity');
    if (tb) {
      var code = tabOf(tb);
      if (!code) return;
      e.preventDefault(); e.stopPropagation(); try { e.stopImmediatePropagation(); } catch (e3) {}
      if (S.road === code && S.listState === 'ok') return;     /* 같은 탭 재클릭 — 유지 */
      selectRoad(code);
      return;
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     G. 틱 — 열림 감지 · 상태 문구 · 메인 건강 · rkCctvState 래핑 · rkCctvOpen 래핑
     ══════════════════════════════════════════════════════════════════════════ */
  var obs = null;
  function attachObserver() {
    if (obs) return;
    var sh = id('cctv-sheet'); if (!sh || !window.MutationObserver) return;
    try {
      obs = new MutationObserver(function () {
        var openNow = !!(sh && !sh.hidden);
        if (openNow && !S.open) onSheetOpen();
        if (!openNow && S.open) { S.open = false; hideListOv(); hideMainDeadUI(); }
      });
      obs.observe(sh, { attributes: true, attributeFilter: ['hidden'] });
    } catch (e0) {}
  }
  function wrapStateFn() {
    try {
      if (typeof window.rkCctvState === 'function' && !window.rkCctvState.__rk900) {
        var o = window.rkCctvState;
        var w = function (t) { if (S.mainDead && t) return; return o.apply(this, arguments); };
        w.__rk900 = 1;
        window.rkCctvState = w;
      }
    } catch (e0) {}
  }
  function onTileRetryClick(e) {
    var t = e.target && e.target.closest ? e.target : null;
    if (!t || !t.closest('[data-rk900-re]')) return;
    /* rk-room-v773 이 직접 처리 — 여기서는 카운터만 */
    S.tileRetries++;
  }
  function tick() {
    S.ticks++;
    try { attachObserver(); } catch (e0) {}
    try { wrapCctvOpen(); } catch (e1) {}
    try { wrapStateFn(); } catch (e2) {}
    try { wrapCctvPlay(); } catch (e2b) {}
    var open = sheetOpen();
    if (open && !S.open) { onSheetOpen(); }
    if (!open && S.open) { S.open = false; hideListOv(); hideMainDeadUI(); }
    if (!open) { var xb0 = id('rk900TfsX'); if (xb0 && !xb0.hidden) xb0.hidden = true; }
    try { paintTabs(); } catch (e3) {}
    try { paintListStatus(); } catch (e4) {}
    try { mainTick(); } catch (e5) {}
    try { syncTfsX(); } catch (e6) {}
  }

  document.addEventListener('click', onDocClick, true);
  document.addEventListener('click', onTileRetryClick, false);
  try { setInterval(tick, 300); } catch (eT) {}
  try { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick); else tick(); } catch (eD) {}

  window.__rk900cctv4 = {
    version: V,
    road: function () { return S.road; },
    selectRoad: selectRoad,
    retryList: retryList,
    retryMain: retryMain,
    state: function () {
      var C = window.rkCctv || {};
      var tabs = ['rk853CctvHw', 'rk853CctvRd', 'rk860CctvEx', 'rk860CctvCity'].map(function (x) {
        var b = id(x);
        return b ? { id: x, on: b.classList.contains('on'), sel: b.getAttribute('aria-selected') } : null;
      });
      var ov = id('rk900ListOv');
      var stEl = id('cctv-state');
      return {
        version: V, open: S.open, road: S.road, listState: S.listState, attempt: S.attempt,
        loading: S.loading, items: (C.items || []).length, lastOkN: S.lastOkN, lastOkAt: S.lastOkAt,
        lastFail: S.lastFail, listFailAt: S.listFailAt,
        listOv: ov ? { shown: !ov.hidden, text: txt(ov).slice(0, 120) } : null,
        tabs: tabs,
        main: {
          alive: S.mainAlive, everAlive: S.mainEverAlive, dead: S.mainDead,
          stateShown: stEl ? !stEl.hidden : null, stateTx: txt(id('cctv-state-tx')),
          retryShown: !!(id('rk900MainRe') && !id('rk900MainRe').hidden),
          subTxt: txt(id('rk900MainSub')), sel: C.sel ? C.sel.name : null
        },
        counters: { ticks: S.ticks, tabClicks: S.tabClicks, listRetries: S.listRetries, mainRetries: S.mainRetries, tileRetries: S.tileRetries, playSkips: S.playSkips || 0, glitch: S.glitchCount || 0 },
        lastGlitch: S.lastGlitch || null,
        roadWait: (function () { var o = id('rk860CityWait'); return o ? { shown: !o.hidden, text: txt(o).slice(0, 100) } : null; })(),
        listnote: txt(id('cctv-listnote')),
        err: S.err
      };
    }
  };
})();
