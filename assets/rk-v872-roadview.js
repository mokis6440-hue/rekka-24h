/*! rk-v872-roadview.js — 78번 [작업중] 레키로드뷰 (로컬 미리보기 전용 · v891 118번 3단 세로 배치)
   v891 118번 — ① 3단 세로: 상단(~65%) 지도(경로 노선 레이어) · 중간 목적지 검색창 · 하단 정중앙 원형 레키 마이크
     ② onItems 전방 ±60° 후보 0건이면 필터 해제 후 최단거리순 폴백
     ③ 도착지 = 검색/음성으로 고른 목적지만 · 비었거나 현위치 50m 이내면 «길안내 시작» 차단 + 안내(에러코드 022004)
     ④ 검색·음성·키보드 말림(visualViewport)은 rk-v891-roadview-118.js / .css 가 맡는다
   ──────────────────────────────────────────────────────────────────────────
   · 홈 캐러셀 [작업중] 레키로드뷰 위젯(wiproadview) 1장 추가 → 탭 시 레키로드뷰 오버레이(#rk872Root) 오픈.
     기존 위젯 11장·순서는 그대로(새 카드는 가시 순서 맨 끝에만 추가).
   · 상단 중앙 고정 실시간 CCTV 레이어 (기존 내비·음성·길안내 구조 0수정):
       1화면 #rk872Mini  16:9 둥근 미니 창 (가로 210px · 위→아래 카펫 펼침) — 1탭 전체화면 ↔ 재탭 미니 복귀
       2화면 #rk872Pill  슬림 가로 알약 «● 영상 대기 중 · 재시도» (검은 박스 0) — 1탭 수동 재시도
     · 자동 2화면 전환: 3초 히스테리시스. 끊김 3초 지속 → 다음 CCTV 자동 전환 → 모두 없으면 알약 축소.
     · 자동 복귀: 재연결이 3초 유지되면 다시 1화면 자동 펼침.
   · 실서버 CCTV 목록 재사용: GET {API}/api/cctv?lat&lng&radiusKm=45&limit=40&road=  (고속도로·전용도로·시내도로 통합)
     · heading 유효(주행 중) 시 전방 ±60° 이내 가까운 실영상 CCTV 1순위 / 정차 중엔 최단 거리순 (뒤쪽 제외)
   · 하단: [TMAP](기본 · 화물차) · [카카오] · [네이버] 칩(localStorage 기억) + [길안내 시작] → 외부 내비 앱 링크
   · 56번 8ms 진동·톡(전역 훅) · ← 뒤로 56px · 안드로이드 뒤로가기 LIFO(전체화면 → 오버레이)
   검증 API: window.__rk872 = { version, state(), open(), close(), openFs(), closeFs(), refresh(), retry(),
              selectNav(k), navHref(k), setMotion(m), order(items, pos, heading), ensureWidget() }
   ────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk872 && window.__rk872.version === '872') return;

  var VERSION = '872';
  var WIP_KEY = 'wiproadview';
  var RKV899DBG = []; function dbg899(k, v) { try { RKV899DBG.push([now(), k, v || '']); if (RKV899DBG.length > 80) RKV899DBG.shift(); window.__rk872Dbg = RKV899DBG; } catch (e0) {} }
  var FIRST_HYST = 9000;      /* v899c — 첫 프레임 유예: ITS HLS(개별 세그먼트 지연 8~10초)도 검은 화면 대신 «연결 중» 안내로 기다렸다가 재생 */
  var HYST = 3000;            /* 3초 히스테리시스 (끊김 → 축소 / 재연결 유지 → 펼침) */
  var BAD_TTL = 12000;        /* 실패 칸 재시도 유예 */
  var FWD_DEG = 60;           /* 주행 중 전방 ±60° */
  var TICK_MS = 200;
  var NAV_KEY = 'rk872_nav_app_v1';
  var API = String(window.RK44_API_BASE || 'https://rekka-ai-proxy.mokis6440.workers.dev').replace(/\/+$/, '');
  var REKKI_PIN = 'assets/rekki-mascot/rekki_map_pin_red.webp?v=905';   /* v905(#229041) — 레키로드뷰 지도 중앙 내 위치 핀 = 공식 지도 핀 «렛츠고 레키» 빨간 핀 */
  var NAV_DEFS = {
    tmap: { label: 'TMAP', sub: '화물차' },
    kakao: { label: '카카오', sub: '지도' },
    naver: { label: '네이버', sub: '지도' }
  };
  /* v897 (1c · #221434·#221446) — Android 는 intent:// 정석 스킴(앱 없으면 웹 폴백), iOS·기타는 앱 스킴 */
  function isAndroid() { try { return /Android/i.test(String(navigator.userAgent || '')); } catch (e0) { return false; } }
  var DAY_NAMES = null;

  var S = {
    built: false, open: false, opens: 0, closes: 0,
    phase: 'idle',                    /* idle | connecting | mini | pill */
    fs: false,
    items: [], orderList: [], orderIds: [],
    bad: {}, fails: {},
    attempt: null, cur: null, hls: null, fsHls: null,
    fsDeadSince: 0, fsEverAlive: 0, fsLastT: -1, fsLastAdv: 0, fsRetryAt: 0, fsRetries: 0,   /* v899d — 전체화면 상태/재연결 */
    fetching: false, fetchCount: 0, lastFetchAt: 0, fetchErr: '', http: 0,
    posOverride: null, headingOverride: null, geoHeading: null, destOverride: null,
    nav: 'tmap', reorderKey: '',
    retries: 0, manualRetries: 0, pillTaps: 0, miniTaps: 0,
    counters: { expand: 0, collapse: 0, switch: 0, fsOpen: 0, fsClose: 0, navStarts: 0 },
    lastTransition: null, lastFail: null, lastAttach: null,
    healthTimer: 0, retryTimer: 0, reorderTimer: 0, mapRetry: 0,
    histPushed: false, fsPushed: false,
    lastRetryAt: 0, attachCount: 0,
    pre: null, preCount: 0, preWins: 0, lastPre: null,   /* v874 — 1·2순위 병렬 프리로드 */
    split: null, splitSwitches: 0, splitStartAt: 0,      /* v899 — hw+rd 동시 감지 시 2분할(50:50) */
    cctvHidden: false, lastGlitch: null,                 /* v900 50번 — 뒤로가기로 CCTV 접음 · 글리치 프레임 감지 기록 */
    geoId: 0, toastTimer: 0, fbTimer: 0,
    widget: { added: false }
  };

  /* ── 0. 작은 도구 ──────────────────────────────────────────────────────── */
  function now() { return Date.now(); }
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function qsel(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qall(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function clone(o) { try { return JSON.parse(JSON.stringify(o)); } catch (e) { return o; } }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function shortSrc(s) { s = String(s || ''); return s.length > 90 ? s.slice(0, 90) + '…' : s; }
  function rectOf(el) {
    if (!el) return null;
    try {
      var r = el.getBoundingClientRect();
      return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) };
    } catch (e) { return null; }
  }
  function fmtDist(d) {
    d = Number(d) || 0;
    if (d < 1) return Math.max(0, Math.round(d * 1000)) + 'm';
    return Math.round(d * 10) / 10 + 'km';
  }
  function pulse() {
    try { if (window.RkAuroraShell && window.RkAuroraShell.pulse) return window.RkAuroraShell.pulse(); } catch (e0) {}
    try { if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(8); } catch (e1) {}
    return false;
  }

  /* ── v900 50번 → 55번 — 역순(LIFO) 뒤로가기 ─────────────────────────────────
     talk-mode 공통 스택(window.__talk.rkStack)에 «ro» 1겹만 올린다.
     뒤로가기(상단 < 칩 · Esc · 브라우저/안드로이드 back → popstate → rkOnPop)가 오면
     깊은 레이어부터 딱 1개씩 역순으로 되감고, 아직 레이어가 남아 있으면 «ro» 겹을 다시 세운다:
       ① CCTV 100% 확장(#rk872Fs) → 닫고 2분할/1화면으로
       ② 2분할/1화면(미니창 표시) → 접어서(앞길 CCTV 다시 보기 알약) 칩/기본 화면으로
       ③ 목적지 검색(검색어 입력값·포커스) → 검색어만 비우고 길안내(목적지·경로 카드)는 유지
       ④ 길안내(목적지 확정·경로 노선·도착지 카드) → 지우고 레키로드뷰 기본 화면으로
       ⑤ 레키로드뷰 → 닫고 홈으로
     55번 — 50번은 ③+④(검색·도착지)를 한 단계로 합쳤으나, 브리프의
       «CCTV 100% → 2분할/1화면/칩 → 목적지 검색 → 길안내 → 레키로드뷰 닫기 → 홈» 5단계에 맞춰 분리.
     상단 < 칩(goBack)과 브라우저 뒤로가기(onRoPop)는 같은 unwindOneLayer() 를 쓴다. */
  var RO_KEY = 'ro';
  function rkStackArr() { try { return (window.__talk && window.__talk.rkStack) || null; } catch (e0) { return null; } }
  function roStackIndex() {
    var st = rkStackArr(); if (!st) return -1;
    for (var i = 0; i < st.length; i++) if (st[i] && st[i].key === RO_KEY) return i;
    return -1;
  }
  function roStackSync() {
    try {
      var st = rkStackArr(); if (!st) return;
      window.__talkNavDepth = st.length;
      window.__talkNavPath = st.map(function (x) { return x.key; });
    } catch (e0) {}
  }
  function roStackPush() {
    var st = rkStackArr(); if (!st) return false;
    var i0 = roStackIndex();
    if (i0 >= 0) { st[i0].closeFn = onRoPop; roStackSync(); return true; }
    st.push({ key: RO_KEY, closeFn: onRoPop });
    try { history.pushState({ rkTalk: 1, d: st.length, k: RO_KEY }, '', location.href); } catch (e0) {}
    roStackSync();
    return true;
  }
  function roStackRemove() {
    var st = rkStackArr(); if (!st) return false;
    var i = roStackIndex(); if (i < 0) return false;
    var wasTop = (i === st.length - 1);
    st.splice(i, 1);
    roStackSync();
    if (wasTop) { try { history.back(); } catch (e0) {} }
    else {
      var top = st.length ? st[st.length - 1].key : '';
      try { history.replaceState({ rkTalk: 1, d: st.length, k: top }, '', location.href); } catch (e1) {}
    }
    return true;
  }
  function cctvExpanded() {
    var mini = id('rk872Mini');
    return !!(S.phase === 'mini' && mini && !mini.hidden);
  }
  function searchQueryActive() {
    /* ③ 목적지 검색 레이어 — 검색어 입력값이 있거나 입력칸에 포커스 */
    var q = id('rk891Q');
    if (q && (document.activeElement === q || String(q.value || '').length)) return true;
    return false;
  }
  function guideLayerActive() {
    /* ④ 길안내 레이어 — 목적지 확정(경로 노선·도착지 카드·[길안내 시작]) */
    return !!dest();
  }
  /* 현재 되감을 수 있는 레이어 목록(깊은 순) — 검증 state() 용 */
  function layersNow() {
    var a = [];
    if (S.fs) a.push('fs');
    if (cctvExpanded()) a.push('cctv');
    if (searchQueryActive()) a.push('search');
    if (guideLayerActive()) a.push('guide');
    return a;
  }
  function clearSearchQuery() {
    /* ③ 목적지 검색 → 검색어만 비운다: 도착지·경로 노선·카드(길안내 레이어)는 그대로 유지 */
    var q = id('rk891Q');
    if (q) { try { q.value = ''; q.blur(); } catch (e0) {} }
    var clr = id('rk891Clear'); if (clr) clr.hidden = true;
    if (S.destOverride) updateDest();
    return true;
  }
  function collapseCctv() {
    /* ② 2분할/미니 → 접힘: 스트림 정리 + 알약 «앞길 CCTV 다시 보기» (자동 재펼침·자동 재시도 멈춤) */
    S.cctvHidden = true;
    teardownPre();
    if (splitActive()) stopSplit();
    if (S.attempt) { teardownAttempt(); S.attempt = null; }
    setPhase('pill', 'back-collapse');
    paintPhase();
    return true;
  }
  function clearSearchLayer() {
    /* ④ 길안내(목적지 확정·경로 노선·도착지 카드) → 레키로드뷰 기본 화면 */
    var hadDest = !!dest();
    var q = id('rk891Q');
    if (q) { try { q.value = ''; q.blur(); } catch (e0) {} }
    var clr = id('rk891Clear'); if (clr) clr.hidden = true;
    if (window.__rk891 && typeof window.__rk891.clear === 'function') {
      try { window.__rk891.clear(!hadDest); } catch (e1) {}
    } else {
      S.destOverride = null; updateDest();
    }
    return true;
  }
  /* 1개 레이어만 되감는다. 되감았으면 true · 레키로드뷰 자체를 닫을 차례면 false */
  function unwindOneLayer() {
    if (S.fs) { closeFs(); return true; }                        /* ① CCTV 100% 확장 닫기 → 2분할/1화면 */
    if (cctvExpanded()) return collapseCctv();                    /* ② 2분할/1화면 → 접힘 알약 «앞길 CCTV 다시 보기» */
    if (searchQueryActive()) return clearSearchQuery();           /* ③ 목적지 검색(검색어·포커스) → 비움(길안내 유지) */
    if (guideLayerActive()) return clearSearchLayer();            /* ④ 길안내(목적지·경로 카드) → 기본 로드뷰 */
    return false;                                                 /* ⑤ 레키로드뷰 닫기 → 홈 */
  }
  /* talk-mode rkOnPop → rkStackPop 이 «ro» 겹을 꺼내며 부른다 */
  function onRoPop() {
    if (!S.open) return;
    if (unwindOneLayer()) { roStackPush(); return; }   /* 레이어가 남음 → 다음 뒤로가기를 위해 «ro» 겹 다시 세움 */
    closeInternal();
  }
  /* 상단 < 유리 칩 · Esc — 브라우저 뒤로가기와 완전히 같은 역순 동작 */
  function goBack() {
    if (!S.open) return false;
    if (unwindOneLayer()) return true;
    roStackRemove();
    closeInternal();
    return true;
  }

  /* ── v900 50번 — CCTV 글리치 프레임(보라색 세로줄) 감지 ──────────────────────
     v899 LIVE 캡처: 2분할 우측 국도 화면이 보라색 세로줄 반복 프레임으로 깨짐.
     현재 프레임을 32×18 로 축소 복사해 ① 고채도 보라/자홍 비율 ② 이웃 열 평균색 차이(세로줄)
     ③ 열 안 세로 균일도 를 재서 «보라 세로줄» 패턴일 때만 glitch=true.
     · 캔버스가 오염(tainted)·영상 준비 전이면 null → 판정하지 않음(오탐 0).
     · 같은 칸에서 2회 연속 glitch 일 때만 불량 처리(일시적 한 프레임 오탐 0). */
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
          /* 자홍·보라 계열(v899 LIVE 글리치 프레임 실측 R≈170 G≈140 B≈178): R·B가 G보다 크고 B가 R에 가깝다 */
          if (mx >= 70 && sat >= 0.12 && r >= gg * 1.08 && b >= gg * 1.08 && b >= r * 0.85) purple++;
        }
        colR.push(sr / CH); colG.push(sg / CH); colB.push(sb / CH);
      }
      var purpleRatio = purple / total;
      /* 이웃 열 평균색 차이(세로줄) — 정상 영상 실측 2.8~3.3 · 글리치 실측 13.1 */
      var colDiff = 0, rowVar = 0;
      for (x = 1; x < CW; x++) {
        colDiff += Math.abs(colR[x] - colR[x - 1]) + Math.abs(colG[x] - colG[x - 1]) + Math.abs(colB[x] - colB[x - 1]);
      }
      colDiff = colDiff / ((CW - 1) * 3);          /* 0~255 */
      /* 열 안 위→아래 편차 (정상 22~56 · 글리치 5.5 — 낮을수록 세로줄) */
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
      var glitch = purpleStripe || solidPurple;
      return {
        glitch: glitch,
        purpleRatio: Math.round(purpleRatio * 100) / 100,
        colDiff: Math.round(colDiff * 10) / 10,
        rowVar: Math.round(rowVar * 10) / 10,
        w: vw, h: vh
      };
    } catch (e0) { return null; }
  }

  /* ── 1. 거리·방위 계산 (전방 ±60° 우선 선택) ────────────────────────────── */
  function rad(d) { return d * Math.PI / 180; }
  function haversine(a, b) {
    var R = 6371, dLa = rad(b.lat - a.lat), dLn = rad(b.lng - a.lng);
    var s = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLn / 2) * Math.sin(dLn / 2);
    return 2 * R * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
  }
  function bearingTo(a, b) {
    var p1 = rad(a.lat), p2 = rad(b.lat), dl = rad(b.lng - a.lng);
    var y = Math.sin(dl) * Math.cos(p2);
    var x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }
  function angDiff(b, h) { return ((b - h + 540) % 360) - 180; }

  function catOf(it) {
    var nm = String((it && it.name) || '');
    var rd = String((it && it.road) || '').toLowerCase();
    if (rd === 'hw' || /고속|경부|서해안|영동|중부|호남|남해|중앙|동해|서울외곽|제2경인|인천대교|외곽순환|수원광명|IC|JC|TG|휴게소|분기점|나들목/.test(nm)) return { k: 'hw', label: '고속도로' };
    if (/전용도로|자동차전용|도시고속|올림픽대로|강변북로|내부순환|북부간선|분당수서|수서간선|경인로|제물포|노들로/.test(nm)) return { k: 'ex', label: '전용도로' };
    if (rd === 'rd' || /국도|지방도|호선/.test(nm)) return { k: 'rd', label: '일반국도' };
    return { k: 'city', label: '시내도로' };
  }

  /* 목록 → 통합 후보 정리 (실영상/데모 구분 · 거리 · 방위각) */
  function normalize(arr, pos) {
    var out = [], i;
    for (i = 0; i < (arr || []).length; i++) {
      var it = arr[i] || {};
      var la = Number(it.lat), ln = Number(it.lng);
      var stream = String(it.stream || '');
      if (!stream) stream = String(it.url || '');
      if (!isFinite(la) || !isFinite(ln) || !stream) continue;
      var dist = (it.distKm != null && isFinite(Number(it.distKm))) ? Number(it.distKm) : haversine(pos, { lat: la, lng: ln });
      var demo = (it.demo === true) || /mockcam|demo/i.test(stream);
      out.push({
        id: String(it.id || ('c' + i) + '_' + la.toFixed(3) + '_' + ln.toFixed(3)),
        name: clean(it.name || '도로 CCTV'), lat: la, lng: ln,
        distKm: Math.round(dist * 10) / 10,
        kind: String(it.kind || 'mp4'),
        stream: stream,
        srcKind: demo ? 'demo' : 'live',
        cat: catOf(it).k, catLabel: catOf(it).label,
        bearing: Math.round(bearingTo(pos, { lat: la, lng: ln }) * 10) / 10
      });
    }
    return out;
  }

  /* 전방 우선 정렬: heading 유효 → ±60° 이내만(뒤쪽 제외) 거리순 / 정차 → 최단 거리순
     v891 118번 — 전방 ±60° 안에 후보가 0이면(예: 부곡동 210~225° 남남서) 필터를 풀고
     받은 CCTV 전체를 최단거리순으로 폴백한다(«영상 대기 중 · 재시도» 빈 후보 막다른 길 제거). */
  function orderCandidates(items, pos, heading) {
    var list = [], i;
    for (i = 0; i < (items || []).length; i++) {
      var it = items[i];
      if (!it || !isFinite(it.lat) || !isFinite(it.lng)) continue;
      list.push({ it: it, d: haversine(pos, it), b: bearingTo(pos, it) });
    }
    var usedFb = false;
    if (heading !== null && heading !== undefined && isFinite(Number(heading))) {
      var h = Number(heading);
      var fwd = list.filter(function (x) { return Math.abs(angDiff(x.b, h)) <= FWD_DEG; });
      if (fwd.length) list = fwd;
      else if (list.length) { usedFb = true; S.forwardFallback = (S.forwardFallback || 0) + 1; }
    }
    list.sort(function (a, b) { return a.d - b.d; });
    S.forwardFallbackUsed = usedFb;
    S.forwardFallbackAt = usedFb ? now() : S.forwardFallbackAt;
    return list.map(function (x) { return x.it; });
  }
  function orderIdsOf(items, pos, heading) {
    return orderCandidates(items, pos, heading).map(function (x) { return x.id; });
  }

  /* ── 2. 위치·방향 ──────────────────────────────────────────────────────── */
  function curPos() {
    if (S.posOverride) return S.posOverride;
    try {
      var mp = window.__talk && window.__talk.state && window.__talk.state.mapPos;
      if (mp && isFinite(Number(mp.lat)) && isFinite(Number(mp.lng))) return { lat: Number(mp.lat), lng: Number(mp.lng), name: String(mp.name || '') };
    } catch (e0) {}
    try {
      var j = JSON.parse(localStorage.getItem('rk_cctv_pos_v1') || 'null');
      if (j && isFinite(Number(j.lat)) && isFinite(Number(j.lng))) return { lat: Number(j.lat), lng: Number(j.lng), name: String(j.name || '') };
    } catch (e1) {}
    return { lat: 37.3345, lng: 126.8636, name: '' };
  }
  function curHeading() {
    if (S.headingOverride !== null && S.headingOverride !== undefined && isFinite(Number(S.headingOverride))) return Number(S.headingOverride);
    try {
      var h = window.__talk && window.__talk.state && window.__talk.state.heading;
      if (h !== null && h !== undefined && isFinite(Number(h))) return Number(h);
    } catch (e0) {}
    if (S.geoHeading !== null && S.geoHeading !== undefined && isFinite(Number(S.geoHeading))) return Number(S.geoHeading);
    return null;
  }
  function startGeoWatch() {
    if (S.geoId) return;
    try {
      if (!navigator.geolocation || !navigator.geolocation.watchPosition) return;
      S.geoId = navigator.geolocation.watchPosition(function (p) {
        try {
          var c = p && p.coords; if (!c) return;
          if (c.heading !== null && c.heading !== undefined && isFinite(c.heading) && (Number(c.speed) || 0) > 1.5) S.geoHeading = Number(c.heading);
          else S.geoHeading = null;
        } catch (e0) {}
      }, function () {}, { enableHighAccuracy: true, maximumAge: 5000, timeout: 9000 });
    } catch (e1) {}
  }
  function stopGeoWatch() {
    try { if (S.geoId && navigator.geolocation && navigator.geolocation.clearWatch) navigator.geolocation.clearWatch(S.geoId); } catch (e0) {}
    S.geoId = 0; S.geoHeading = null;
  }

  /* ── 3. DOM 만들기 ─────────────────────────────────────────────────────── */
  var ROOT_HTML = ''
    + '<header class="rk-shell-topbar rk872-top" id="rk872Top">'
    +   '<button type="button" class="rk-shell-backbtn" id="rk872TopBack" aria-label="뒤로 — 레키로드뷰 닫기">'
    +     '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5.5 8.5 12 15 18.5"/></svg>'
    +   '</button>'
    +   '<div class="rk872-id"><b class="rk872-tit">레키로드뷰</b><span class="rk872-sub">실시간 앞길 CCTV</span></div>'
    +   '<span class="rk872-loc" id="rk872Loc">현위치</span>'
    + '</header>'
    /* v891 118번 — 3단 세로 배치: ① 상단(약 65%) 지도 + 경로 노선 ② 중간 목적지 검색창 ③ 하단 정중앙 원형 레키 마이크 */
    + '<div class="rk872-stage" id="rk872Stage">'
    +   '<div class="rk872-map" id="rk872Map" aria-hidden="true"></div>'
    +   '<div class="rk891-route" id="rk891Route" aria-hidden="true" hidden></div>'
    +   '<div class="rk872-layer" id="rk872Layer">'
    +     '<div class="rk872-mini" id="rk872Mini" role="button" tabindex="0" aria-label="앞길 실시간 CCTV — 탭하면 전체화면" hidden>'
    +       '<video class="rk872-vid" id="rk872Vid" muted playsinline loop preload="auto" tabindex="-1" aria-hidden="true" disablepictureinpicture></video>'
    +       '<video class="rk872-vid rk872-vidpre" id="rk872PreVid" muted playsinline loop preload="auto" tabindex="-1" aria-hidden="true" disablepictureinpicture></video>'
    +       '<img class="rk872-img" id="rk872Img" alt="" hidden>'
    +       '<span class="rk872-expand" aria-hidden="true">⤢</span>'
    +       '<div class="rk872-cap">'
    +         '<b class="rk872-name" id="rk872Name">도로 CCTV</b>'
    +         '<span class="rk872-meta"><i class="rk872-livedot" aria-hidden="true"></i><span>LIVE</span>'
    +           '<span class="rk872-cat" id="rk872Cat">고속도로</span>'
    +           '<span class="rk872-dist" id="rk872Dist">0km</span>'
    +           '<span class="rk872-srcbadge" id="rk872Src">실영상</span></span>'
    +       '</div>'
    /* v899 — 상단 CCTV 2분할(50:50): 반경 내 고속·전용도로(hw) + 국도(rd) CCTV 가 둘 다 잡히면 가로 나란히 */
    +       '<div class="rk899-split" id="rk872Split" hidden>'
    +         '<div class="rk899-spl" data-spl="hw" id="rk872SplA">'
    +           '<video class="rk899-spl-vid" id="rk872SplVidA" muted playsinline loop preload="auto" tabindex="-1" aria-hidden="true" disablepictureinpicture></video>'
    +           '<img class="rk899-spl-img" id="rk872SplImgA" alt="" hidden>'
    +           '<div class="rk899-spl-st" id="rk872SplStA" hidden><i class="rk899-spl-spin" aria-hidden="true"></i><b id="rk872SplStTxA">영상 연결 중…</b><span id="rk872SplStSubA">잠시만 기다려 주세요</span><button type="button" class="rk899-spl-retry" id="rk872SplRetryA" hidden>↻ 다시 시도</button></div>'
    +           '<div class="rk899-spl-cap">'
    +             '<b class="rk899-spl-chip" id="rk872SplChipA">도로 CCTV</b>'
    +             '<span class="rk899-spl-meta"><i class="rk872-livedot" aria-hidden="true"></i><span>LIVE</span>'
    +               '<span class="rk872-cat" id="rk872SplCatA">고속도로</span>'
    +               '<span id="rk872SplDistA"></span></span>'
    +           '</div>'
    +         '</div>'
    +         '<div class="rk899-spl" data-spl="rd" id="rk872SplB">'
    +           '<video class="rk899-spl-vid" id="rk872SplVidB" muted playsinline loop preload="auto" tabindex="-1" aria-hidden="true" disablepictureinpicture></video>'
    +           '<img class="rk899-spl-img" id="rk872SplImgB" alt="" hidden>'
    +           '<div class="rk899-spl-st" id="rk872SplStB" hidden><i class="rk899-spl-spin" aria-hidden="true"></i><b id="rk872SplStTxB">영상 연결 중…</b><span id="rk872SplStSubB">잠시만 기다려 주세요</span><button type="button" class="rk899-spl-retry" id="rk872SplRetryB" hidden>↻ 다시 시도</button></div>'
    +           '<div class="rk899-spl-cap">'
    +             '<b class="rk899-spl-chip" id="rk872SplChipB">도로 CCTV</b>'
    +             '<span class="rk899-spl-meta"><i class="rk872-livedot" aria-hidden="true"></i><span>LIVE</span>'
    +               '<span class="rk872-cat" id="rk872SplCatB">일반국도</span>'
    +               '<span id="rk872SplDistB"></span></span>'
    +           '</div>'
    +         '</div>'
    +       '</div>'
    +     '</div>'
    +     '<button type="button" class="rk872-pill" id="rk872Pill" aria-label="영상 대기 중 — 탭하면 다시 연결" hidden>'
    +       '<i class="rk872-pilldot" aria-hidden="true"></i><span id="rk872PillTx">영상 대기 중 · 재시도</span>'
    +     '</button>'
    +   '</div>'
    /* 경로 노선 미니 확인 카드 (도착지 확정 시 지도 아래쪽에 뜸) */
    +   '<div class="rk891-card" id="rk891RouteCard" hidden>'
    +     '<div class="rk891-card-head"><span class="rk891-card-k">도착지</span><b class="rk891-card-name" id="rk872Dest">목적지</b><span class="rk891-card-meta" id="rk891Meta"></span></div>'
    +     '<div class="rk872-navrow" id="rk872NavRow" role="tablist" aria-label="기본 내비 앱">'
    +       '<button type="button" class="rk872-navchip" data-nav="tmap" role="tab" aria-selected="false">TMAP<small>화물차</small></button>'
    +       '<button type="button" class="rk872-navchip is-on" data-nav="kakao" role="tab" aria-selected="true">카카오<small>지도</small></button>'
    +       '<button type="button" class="rk872-navchip" data-nav="naver" role="tab" aria-selected="false">네이버<small>지도</small></button>'
    +     '</div>'
    +     '<a class="rk872-navi" id="rk872NavGo" href="#" role="button" aria-label="선택한 내비 앱으로 길안내 시작">길안내 시작 <span aria-hidden="true">→</span></a>'
    +   '</div>'
    +   '<button type="button" class="rk891-now" id="rk891Now" hidden aria-label="지금 내비 앱 열기 — 한 번 누르면 바로 열립니다">'
    +     '<span class="rk891-now-tx" id="rk891NowTx">지금 TMAP 열기</span><span class="rk891-now-ar" aria-hidden="true">→</span>'
    +   '</button>'
    +   '<div class="rk872-toast" id="rk872Toast" role="status" aria-live="polite" hidden></div>'
    +   '<a class="rk872-fb" id="rk872Fb" href="#" hidden>내비 앱이 안 열리면 · 웹 지도로 열기 →</a>'
    +   '<div class="rk872-fbmore" id="rk872FbMore" hidden>'
    +     '<a class="rk872-fbl rk872-fbl-tmap" id="rk872FbTmap" href="#" hidden>TMAP 앱으로 직접 다시 열기 (tmap://) →</a>'
    +     '<a class="rk872-fbl" id="rk872FbKakao" href="#">카카오맵 웹 →</a>'
    +     '<a class="rk872-fbl" id="rk872FbNaver" href="#">네이버지도 웹 →</a>'
    +     '<a class="rk872-fbl" id="rk872FbGoogle" href="#">구글지도 웹 →</a>'
    +   '</div>'
    + '</div>'
    + '<div class="rk891-search" id="rk891Search">'
    +   '<div class="rk891-search-pill" id="rk891SearchPill">'
    +     '<span class="rk891-search-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.8" cy="10.8" r="6.3"/><path d="m15.6 15.6 4.4 4.4"/></svg></span>'
    +     '<input class="rk891-q" id="rk891Q" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="목적지 검색 (주소·장소)" aria-label="목적지 검색" maxlength="60">'
    +     '<button type="button" class="rk891-clear" id="rk891Clear" aria-label="검색어 지우기" hidden>✕</button>'
    +     '<button type="button" class="rk891-sbtn" id="rk891SearchBtn" aria-label="목적지 검색">검색</button>'
    +   '</div>'
    +   '<div class="rk891-hint" id="rk891Hint" role="alert" hidden></div>'
    +   '<div class="rk891-cd" id="rk891Cd" hidden><span class="rk891-cd-tx" id="rk891CdTx">길안내 시작</span><button type="button" class="rk891-cd-x" id="rk891CdX" aria-label="자동 길안내 취소">취소</button></div>'
    + '</div>'
    + '<div class="rk891-foot" id="rk891Foot">'
    +   '<button type="button" class="rk891-mic" id="rk891Mic" aria-label="레키 마이크 — 목적지를 말로 찾기" aria-pressed="false">'
    +     '<span class="rk891-wave w1" aria-hidden="true"></span><span class="rk891-wave w2" aria-hidden="true"></span><span class="rk891-wave w3" aria-hidden="true"></span>'
    +     '<span class="rk891-clip" aria-hidden="true">'
    +       '<img class="rk891-mfb" src="assets/rekki-mascot/01_wave_greet.webp?v=904" alt="" draggable="false">'
    +       '<video class="rk891-mvid" muted loop playsinline autoplay preload="auto" disablepictureinpicture tabindex="-1" aria-hidden="true"><source src="assets/rekki-mascot/01_wave_greet.webm?v=904" type="video/webm"></video>'
    +     '</span>'
    +     '<span class="rk891-siren" aria-hidden="true"></span>'
    +     '<span class="rk891-ring" aria-hidden="true"></span>'
    +   '</button>'
    +   '<span class="rk891-mic-lb" id="rk891MicLb">레키에게 말해요</span>'
    +   '<button type="button" class="rk-shell-back rk891-back" id="rk872Back">← 뒤로</button>'
    + '</div>'
    + '<div class="rk872-fs" id="rk872Fs" hidden role="dialog" aria-modal="true" aria-label="앞길 CCTV 전체화면">'
    +   '<video class="rk872-fs-vid" id="rk872FsVid" muted playsinline loop preload="auto"></video>'
    +   '<img class="rk872-fs-img" id="rk872FsImg" alt="" hidden>'
    +   '<div class="rk872-fs-st" id="rk872FsSt" hidden><i class="rk899-spl-spin" aria-hidden="true"></i><b id="rk872FsStTx">영상 연결 중…</b><span id="rk872FsStSub">잠시만 기다려 주세요</span><button type="button" class="rk872-fs-retry" id="rk872FsRetry" hidden>↻ 다시 시도</button></div>'
    +   '<div class="rk872-fs-top"><i class="rk872-livedot" aria-hidden="true"></i><b id="rk872FsName">도로 CCTV</b>'
    +     '<button type="button" class="rk872-fs-x" id="rk872FsX" aria-label="전체화면 닫기">✕</button></div>'
    +   '<span class="rk872-fs-hint">탭하면 미니창으로 돌아가요</span>'
    + '</div>';

  function buildDom() {
    if (S.built) return;
    S.built = true;
    var root = document.createElement('div');
    root.id = 'rk872Root';
    root.className = 'rk-shell rk-shell-light rk872-root';
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', '레키로드뷰 — 실시간 앞길 CCTV');
    root.innerHTML = ROOT_HTML;
    document.body.appendChild(root);

    var topBack = id('rk872TopBack'), bottomBack = id('rk872Back');
    /* v900 50번 — 상단 < 칩 · (숨긴) 하단 ← 뒤로 모두 역순(LIFO) 1단계 되감기 */
    if (topBack) topBack.addEventListener('click', function (e) { e.preventDefault(); goBack(); });
    if (bottomBack) bottomBack.addEventListener('click', function (e) { e.preventDefault(); goBack(); });

    var mini = id('rk872Mini');
    if (mini) {
      /* v899b — 2분할 상태에선 «누른 칸»의 카메라를 100% 전체화면으로 확장 (다시 터치 → 원복) */
      mini.addEventListener('click', function (e) {
        var t = e.target;
        try {
          if (t && t.closest && t.closest('.rk899-spl-retry')) return;   /* 다시 시도 버튼은 자체 처리 */
          var tile = (t && t.closest) ? t.closest('.rk899-spl') : null;
          if (tile && splitActive()) {
            S.cur = (tile.getAttribute('data-spl') === 'rd') ? S.split.b : S.split.a;
            updateCaption(S.cur);
          }
        } catch (eT) {}
        e.preventDefault(); openFs();
      });
      mini.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openFs(); } });
      ['a', 'b'].forEach(function (w) {
        var rb = id(w === 'a' ? 'rk872SplRetryA' : 'rk872SplRetryB');
        if (rb) rb.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} splitSkip(w); });
      });
    }
    var pill = id('rk872Pill');
    if (pill) pill.addEventListener('click', function (e) { e.preventDefault(); pillClick(); });

    var fs = id('rk872Fs');
    if (fs) fs.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.closest && t.closest('#rk872FsX')) { e.preventDefault(); e.stopPropagation(); closeFs(); return; }
      if (t && t.closest && t.closest('#rk872FsRetry')) { e.preventDefault(); e.stopPropagation(); S.fsRetryAt = now(); fsReattach(); return; }
      e.preventDefault(); closeFs();
    });
    var fsX = id('rk872FsX');
    if (fsX) fsX.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); closeFs(); });

    var navrow = id('rk872NavRow');
    if (navrow) navrow.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('.rk872-navchip') : null;
      if (!b) return;
      e.preventDefault();
      selectNav(b.getAttribute('data-nav'));
    });
    var go = id('rk872NavGo');
    if (go) go.addEventListener('click', function (e) { onNavGo(e); });

    window.addEventListener('resize', function () { if (S.open) renderMap(); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !S.open) return;
      goBack();
    });
  }

  /* ── 4. 홈 [작업중] 레키로드뷰 위젯 (12번째 슬롯 · 기존 11장 순서 무변경) ── */
  var WIP_ITEM = {
    key: WIP_KEY, label: '[작업중] 레키로드뷰', sub: '실시간 앞길 CCTV · 내비 연동', tag: '작업중',
    emoji: '📹', ico: 'i-route',
    grad: 'linear-gradient(160deg,#22d3ee 0%,#0ea5e9 46%,#1e3a8a 100%)', act: ''
  };
  function wipCardHtml() {
    return '<div class="tr-pf-card is-wip" role="button" tabindex="-1" data-pf="' + WIP_KEY + '" aria-label="작업중 레키로드뷰 — 톡 하면 레키로드뷰 열기">'
      + '<span class="tr-pf-art" style="background:linear-gradient(160deg,#22d3ee 0%,#0ea5e9 46%,#1e3a8a 100%)">'
      + '<span class="rk872-wip-emoji" aria-hidden="true">📹</span>'
      + '<span class="rk872-wip-tag" aria-hidden="true">NEW · 작업중</span>'
      + '</span>'
      + '<span class="tr-pf-lb"><b>[작업중] 레키로드뷰</b></span>'
      + '<button type="button" class="tr-pf-fav" data-pf="' + WIP_KEY + '" aria-pressed="false" aria-label="[작업중] 레키로드뷰 즐겨찾기">☆</button>'
      + '</div>';
  }
  function ensureWidget() {
    try {
      var T = window.__talk;
      if (!T || !T.PF_DECK_ORDER || !T.PF_DECK_ITEMS || !T.PF_VISIBLE_ORDER || !T.PF_DECK_INDEX || !T.PF_INDEX) return false;
      var deck = id('pfDeck'); if (!deck) return false;
      var ord = T.PF_DECK_ORDER, items = T.PF_DECK_ITEMS, vis = T.PF_VISIBLE_ORDER;
      if (!T.PF_DECK_INDEX[WIP_KEY]) T.PF_DECK_INDEX[WIP_KEY] = WIP_ITEM;
      if (!T.PF_INDEX[WIP_KEY]) T.PF_INDEX[WIP_KEY] = WIP_ITEM;
      var changed = false;
      if (ord.indexOf(WIP_KEY) < 0) { ord.push(WIP_KEY); changed = true; }
      var hasItem = false;
      for (var i = 0; i < items.length; i++) if (items[i] && items[i].key === WIP_KEY) { hasItem = true; break; }
      if (!hasItem) { items.push(WIP_ITEM); changed = true; }
      if (vis.indexOf(WIP_KEY) < 0) { vis.push(WIP_KEY); changed = true; }
      var card = deck.querySelector('.tr-pf-card[data-pf="' + WIP_KEY + '"]');
      if (!card) {
        var wrap = document.createElement('div');
        wrap.innerHTML = wipCardHtml();
        card = wrap.firstChild;
        deck.appendChild(card);
        changed = true;
      }
      if (card.classList.contains('is-hidden')) { card.classList.remove('is-hidden'); changed = true; }
      var dots = id('pfDots');
      if (dots) {
        if (dots.children.length === ord.length - 1) {
          var di = document.createElement('i');
          var idx = ord.indexOf(WIP_KEY);
          dots.insertBefore(di, dots.children[idx] || null); changed = true;
        } else if (dots.children.length !== ord.length) {
          dots.innerHTML = ord.map(function () { return '<i></i>'; }).join(''); changed = true;
        }
      }
      if (changed && typeof T.renderPf === 'function') { try { T.renderPf(); } catch (eR) {} }
      S.widget.added = !!deck.querySelector('.tr-pf-card[data-pf="' + WIP_KEY + '"]');
      return changed;
    } catch (e0) { return false; }
  }
  function onDocClickCapture(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var wc = t.closest('#pfDeck .tr-pf-card[data-pf="' + WIP_KEY + '"]');
    if (!wc) return;
    if (t.closest('.tr-pf-fav')) return;
    /* v874 — 카드 안 3칸 바(24시 접수·전화·▦ 전체)는 v848 이 카드로 옮겨 놓은 공용 컨트롤 → 가로채지 않는다(전체 메뉴 진입 복구) */
    if (t.closest('#rk816sCallWrap') || t.closest('.rk848-bar')) return;
    try { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); } catch (e0) {}
    if (!wc.classList.contains('is-c')) {
      try { window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf(WIP_KEY)); } catch (e1) {}
      return;
    }
    open();
  }

  /* ══ v901 — 레키로드뷰 지도 «현위치» 레키 핀 = 공식 마스코트 행동 모션 ══════
     · 56px 투명 VP9 alpha <video> 순환: 01_wave_greet · 02_run_dispatch · 03_peek_a_boo ·
       04_cheer_beacon · 05_typing_laptop · 10_wink (assets/rekki-mascot/)
     · 비/눈 날씨(html[data-rk846-wx])면 v2 장면 06_rain / 07_snow_cold(애니메이션 WebP)를
       원형 핀으로 먼저 보여 준다 · 핀 탭 = 다음 모션 + 짧은 진동 · 폴백 = 01_wave_greet.webp */
  var RP = {
    BASE: 'assets/rekki-mascot/',
    /* v905(#229041 steering) — 지도 중앙 내 위치 핀 = «렛츠고 레키» 빨간 지도 핀(정지 컷아웃).
       옛 01_wave_greet 알파 영상 순환은 끈다(POOL 비움 · dead=true → 영상 0 · 빨간 핀 이미지만 표시) */
    POOL: [],
    WX: { rain: '06_rain.webp', snow: '07_snow_cold.webp' },
    host: null, v: null, ix: -1, cur: '', ok: false, timer: 0, vib: 0, changes: 0, taps: 0, log: [], errs: 0, dead: true
  };
  function rvPinWx() {
    try {
      var fx = (document.documentElement.getAttribute('data-rk846-wx') || '').trim();
      if (!fx) { var w = document.getElementById('talkWx'); if (w) fx = (w.getAttribute('data-fx') || '').trim(); }
      if (!fx) { var st = window.__rk846 && window.__rk846.state ? window.__rk846.state() : null; fx = (st && st.say && st.say.fx) || ''; }
      if (!fx) fx = (window.__talkBgFx && window.__talkBgFx.fx) || '';
      return (fx === 'rain' || fx === 'snow') ? fx : '';
    } catch (e0) { return ''; }
  }
  function rvPinPool() {
    var wx = rvPinWx();
    var p = RP.dead ? [] : RP.POOL.slice();
    if (wx && RP.WX[wx]) p.unshift('wx:' + RP.WX[wx]);
    return p;
  }
  function rvPinState() {
    var v = RP.v, host = RP.host;
    var R = function (el) { if (!el) return null; var r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), l: Math.round(r.left), t: Math.round(r.top) }; };
    return {
      on: !!host, ok: RP.ok, cur: RP.cur, ix: RP.ix, changes: RP.changes, taps: RP.taps, vib: RP.vib, running: !!RP.timer,
      wx: rvPinWx(), dead: RP.dead, errs: RP.errs, pool: rvPinPool(),
      log: RP.log.slice(-12), box: R(host),
      video: v ? { w: v.videoWidth, h: v.videoHeight, ready: v.readyState, paused: v.paused, t: Math.round((v.currentTime || 0) * 100) / 100, rect: R(v), src: String(v.getAttribute('data-src') || '') } : null
    };
  }
  function rvPinAlphaOk(v) {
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
  function rvPinVibrate() {
    try { if (navigator && typeof navigator.vibrate === 'function') { navigator.vibrate(12); RP.vib++; } } catch (e) {}
  }
  function rvPinWxShow(host, file, on) {
    if (!host) return;
    try { host.classList.toggle('rk901-pin-wx', !!on); } catch (eH) {}
    var img = host.querySelector('.rk901-pinwx');
    if (!img) return;
    if (on) {
      var src = RP.BASE + file.slice(3);
      if (img.getAttribute('data-src') !== src) { img.setAttribute('data-src', src); img.src = src; }
      img.hidden = false;
    } else { img.hidden = true; }
  }
  function rvPinPlay(file, byTap) {
    var v = RP.v; if (!v || !file) return;
    RP.cur = file;
    if (RP.timer) { clearTimeout(RP.timer); RP.timer = 0; }
    var host = RP.host || id('rk872Map');
    var isWx = String(file).indexOf('wx:') === 0;
    rvPinWxShow(host, file, isWx);
    if (isWx) {
      try { v.pause(); } catch (eP) {}
      RP.timer = setTimeout(function () { if (RP.cur === file) rvPinNext(false); }, 4200);
    } else {
      try { v.setAttribute('data-src', file); v.src = RP.BASE + file; v.load(); } catch (e) {}
      var p = null; try { p = v.play(); } catch (e2) {}
      if (p && p.catch) p.catch(function () {});
    }
    RP.log.push({ f: file, at: Date.now(), tap: byTap ? 1 : 0 });
    if (RP.log.length > 30) RP.log.shift();
    RP.changes++;
  }
  function rvPinKeep(file) {
    var v = RP.v; if (!v || !file) return;
    RP.cur = file;
    if (RP.timer) { clearTimeout(RP.timer); RP.timer = 0; }
    var host = RP.host || id('rk872Map');
    var isWx = String(file).indexOf('wx:') === 0;
    rvPinWxShow(host, file, isWx);
    if (isWx) {
      try { v.pause(); } catch (eP) {}
      RP.timer = setTimeout(function () { if (RP.cur === file) rvPinNext(false); }, 4200);
      return;
    }
    try { v.setAttribute('data-src', file); v.src = RP.BASE + file; v.load(); } catch (e) {}
    var p = null; try { p = v.play(); } catch (e2) {}
    if (p && p.catch) p.catch(function () {});
  }
  function rvPinNext(byTap) {
    if (!RP.host || !RP.v) return '';
    var pool = rvPinPool();
    if (!pool.length) return '';
    RP.ix = (RP.ix + 1) % pool.length;
    rvPinPlay(pool[RP.ix], byTap);
    return RP.cur;
  }
  function rvPinArm(v) {
    if (RP.timer) { clearTimeout(RP.timer); RP.timer = 0; }
    if (String(RP.cur || '').indexOf('wx:') === 0) return;   /* 날씨 장면은 자체 4.2초 타이머 사용 */
    var dur = 5;
    try { if (isFinite(v.duration) && v.duration > 0) dur = v.duration; } catch (e0) {}
    var ms = Math.min(Math.max(dur * 1000 + 700, 3000), 12000);
    RP.timer = setTimeout(function () {
      if (RP.v !== v) return;
      if (document.hidden || !S.open) { RP.timer = setTimeout(rvPinNext, 1500); return; }
      rvPinNext(false);
    }, ms);
  }
  function rvPinStop() {
    if (RP.timer) { clearTimeout(RP.timer); RP.timer = 0; }
    try { if (RP.v) RP.v.pause(); } catch (e) {}
  }
  function rvPinMount() {
    var host = id('rk872Map'); if (!host) return;
    var v = host.querySelector('.rk872-pinv'); if (!v) return;
    if (RP.host === host && RP.v === v) { if (!RP.timer && !RP.dead) rvPinArm(v); return; }
    rvPinStop();
    var first = RP.ix < 0;
    RP.host = host; RP.v = v; RP.ok = false; RP.errs = 0;
    host.classList.remove('rk872-pin-vok');
    v.addEventListener('loadeddata', function () {
      if (RP.v !== v) return;
      if (rvPinAlphaOk(v)) { RP.ok = true; RP.errs = 0; host.classList.add('rk872-pin-vok'); }
      else { RP.ok = false; host.classList.remove('rk872-pin-vok'); }
    });
    v.addEventListener('error', function () {
      if (RP.v !== v) return;
      if (String(RP.cur || '').indexOf('wx:') === 0) return;
      RP.ok = false; try { host.classList.remove('rk872-pin-vok'); } catch (e) {}
      RP.errs++;
      if (RP.errs >= 2) { RP.dead = true; rvPinStop(); return; }   /* VP9 alpha 미지원/실패 → 폴백 webp 유지(반복 다운로드 0) */
      if (RP.timer) clearTimeout(RP.timer);
      RP.timer = setTimeout(function () { if (RP.v === v) rvPinNext(false); }, 1200);
    });
    v.addEventListener('loadedmetadata', function () { if (RP.v === v) rvPinArm(v); });
    if (first) { RP.ix = -1; rvPinNext(false); }
    else { var pl = rvPinPool(); rvPinKeep(pl.length ? pl[RP.ix % pl.length] : ''); }
  }
  try {
    document.addEventListener('pointerdown', function (ev) {
      var t = ev.target && ev.target.closest ? ev.target.closest('#rk872Map .rk872-pin, #rk872Map .rk872-pinv, #rk872Map .rk901-pinwx') : null;
      if (t) { try { ev.stopPropagation(); } catch (e0) {} }
    }, true);
    document.addEventListener('click', function (ev) {
      var t = ev.target && ev.target.closest ? ev.target.closest('#rk872Map .rk872-pin, #rk872Map .rk872-pinv, #rk872Map .rk901-pinwx') : null;
      if (!t) return;
      ev.preventDefault(); ev.stopPropagation();
      RP.taps++; rvPinVibrate(); rvPinNext(true);
    }, true);
  } catch (eRP) {}

  /* ── 5. 지도 (OSM 타일 · 현재 위치 핀) ──────────────────────────────────── */
  function mercX(lng, world) { return ((lng + 180) / 360) * world; }
  function mercY(lat, world) {
    var s = Math.sin(rad(lat)); s = Math.max(-0.9999, Math.min(0.9999, s));
    return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * world;
  }
  function renderMap() {
    var host = id('rk872Map'); if (!host) return;
    var W = host.clientWidth, H = host.clientHeight;
    if (W < 40 || H < 40) {
      if (!S.mapRetry) S.mapRetry = setTimeout(function () { S.mapRetry = 0; renderMap(); }, 140);
      return;
    }
    var p = curPos(), z = 13;
    var world = 256 * Math.pow(2, z);
    var cx = mercX(p.lng, world), cy = mercY(p.lat, world);
    var left = cx - W / 2, top = cy - H / 2;
    var tx0 = Math.floor(left / 256), tx1 = Math.floor((left + W) / 256);
    var ty0 = Math.floor(top / 256), ty1 = Math.floor((top + H) / 256);
    var n = Math.pow(2, z), html = '';
    for (var ty = ty0; ty <= ty1; ty++) {
      if (ty < 0 || ty >= n) continue;
      for (var tx = tx0; tx <= tx1; tx++) {
        var wx = ((tx % n) + n) % n;
        var lx = tx * 256 - left - 0.5, ly = ty * 256 - top - 0.5;
        html += '<img class="rk872-tile" alt="" draggable="false" src="https://tile.openstreetmap.org/' + z + '/' + wx + '/' + ty + '.png" style="left:' + lx.toFixed(1) + 'px;top:' + ly.toFixed(1) + 'px">';
      }
    }
    html += '<span class="rk872-pinring" aria-hidden="true"></span>';
    html += '<video class="rk872-pinv" muted loop playsinline autoplay preload="metadata" disablepictureinpicture tabindex="-1" aria-hidden="true"></video>';
    html += '<img class="rk901-pinwx" alt="" draggable="false" hidden>';
    html += '<img class="rk872-pin" alt="" draggable="false" src="' + REKKI_PIN + '">';
    html += '<span class="rk872-mapattr">© OpenStreetMap</span>';
    host.innerHTML = html;
    S.mapTiles = (html.match(/rk872-tile/g) || []).length;
    try { rvPinMount(); } catch (ePM) {}
    setTimeout(function () { try { rvPinMount(); } catch (ePM2) {} }, 140);
  }

  /* ── 6. 캡션·상태 표시 ─────────────────────────────────────────────────── */
  function updateCaption(it) {
    if (!it) return;
    var nm = id('rk872Name'), cat = id('rk872Cat'), dist = id('rk872Dist'), src = id('rk872Src'), mini = id('rk872Mini');
    if (nm) nm.textContent = it.name;
    if (cat) cat.textContent = it.catLabel || catOf(it).label;
    if (dist) dist.textContent = fmtDist(it.distKm);
    if (src) {
      var demo = it.srcKind === 'demo';
      src.textContent = demo ? '데모 스트림' : '실영상';
      src.classList.toggle('is-demo', demo);
    }
    if (mini) { mini.setAttribute('data-src-kind', it.srcKind); mini.setAttribute('data-cat', it.cat || ''); }
    var fsn = id('rk872FsName');
    if (fsn) fsn.textContent = it.name + ' · ' + fmtDist(it.distKm) + ' · ' + (it.catLabel || catOf(it).label) + (it.srcKind === 'demo' ? ' · 데모 스트림' : ' · 실영상');
  }
  function updateLoc() {
    var el = id('rk872Loc'); if (!el) return;
    var p = curPos();
    el.textContent = (p && p.name) ? p.name : '현위치';
  }
  /* v891 118번 — 도착지는 로드뷰 검색창·레키 마이크로 확정한 목적지만 인정한다.
     (예전엔 목적지가 비면 현위치를 도착지로 삼아 «현위치 → 현위치» TMAP 022004 오류를 냈다) */
  function dest() {
    var d = S.destOverride;
    if (d && isFinite(Number(d.lat)) && isFinite(Number(d.lng))) return d;
    return null;
  }
  /* v891 118번 — 022004 중복 가드: 도착지 없음(empty) / 현위치 50m 이내(near) → 외부 내비 실행 금지 */
  function destBlocked(d) {
    d = d || dest();
    if (!d || !isFinite(Number(d.lat)) || !isFinite(Number(d.lng)) || !String(d.name || '').trim()) return 'empty';
    var p = curPos();
    if (haversine(p, { lat: Number(d.lat), lng: Number(d.lng) }) < 0.05) return 'near';
    return '';
  }
  function updateDest() {
    var d = dest(), blocked = destBlocked(d);
    var el = id('rk872Dest'); if (el) el.textContent = d ? String(d.name || '도착지') : '목적지';
    var go = id('rk872NavGo');
    if (go) {
      go.setAttribute('href', blocked ? '#' : navHref(S.nav));
      go.setAttribute('data-nav', S.nav);
      if (blocked) go.setAttribute('data-blocked', blocked); else go.removeAttribute('data-blocked');
      go.classList.toggle('is-off', !!blocked);
    }
    refreshFbLinks();
    var card = id('rk891RouteCard');
    if (card) card.hidden = !d;
  }

  /* ── v902 (66번) — TMAP·내비가 안 열렸을 때 폴백 링크들 ─────────────────────
     · #rk872Fb          : 선택한 내비의 웹 지도 (기존 그대로)
     · #rk872FbTmap      : TMAP tmap://route?... 직접 재시도 (크롬이 intent:// 를 막아도 1탭)
     · #rk872FbKakao/Naver/Google : 카카오맵 · 네이버지도 · 구글지도 웹 지도 */
  function tmapDirectHref(d) {
    d = d || dest(); if (!d) return '#';
    var nm = encodeURIComponent(d.name);
    var la = Number(d.lat).toFixed(5), ln = Number(d.lng).toFixed(5);
    /* v906 (107①) — 티맵 빈 검색창 방지: rGoName·rGoX·rGoY(목적지명·경도·위도)도 함께 넘겨 1터치 직행 */
    return 'tmap://route?rGoName=' + nm + '&rGoX=' + ln + '&rGoY=' + la + '&goalname=' + nm + '&goalx=' + ln + '&goaly=' + la + '&reqCoordType=WGS84&resCoordType=WGS84';
  }
  function webHrefFor(k, d) {
    k = k || 'kakao';
    d = d || dest(); if (!d) return '#';
    var la = Number(d.lat).toFixed(5), ln = Number(d.lng).toFixed(5);
    var nm = encodeURIComponent(d.name);
    if (k === 'kakao') return 'https://map.kakao.com/link/to/' + nm + ',' + la + ',' + ln;
    if (k === 'naver') return 'https://map.naver.com/v5/directions/-/-/' + ln + ',' + la + ',' + nm + '/-/car';
    return 'https://www.google.com/maps/dir/?api=1&destination=' + la + ',' + ln + '&travelmode=driving';
  }
  function refreshFbLinks() {
    var d = dest(), blocked = destBlocked(d);
    var fb = id('rk872Fb');
    if (fb) fb.setAttribute('href', blocked ? '#' : webHref(S.nav));
    var tm = id('rk872FbTmap');
    if (tm) {
      tm.hidden = !(S.nav === 'tmap' && !blocked);
      tm.setAttribute('href', blocked ? '#' : tmapDirectHref(d));
    }
    var kk = id('rk872FbKakao'); if (kk) kk.setAttribute('href', blocked ? '#' : webHrefFor('kakao', d));
    var nv = id('rk872FbNaver'); if (nv) nv.setAttribute('href', blocked ? '#' : webHrefFor('naver', d));
    var gg = id('rk872FbGoogle'); if (gg) gg.setAttribute('href', blocked ? '#' : webHrefFor('google', d));
    return { fb: fb ? fb.getAttribute('href') : '', tmap: tm && !tm.hidden ? tm.getAttribute('href') : '', kakao: kk ? kk.getAttribute('href') : '', naver: nv ? nv.getAttribute('href') : '', google: gg ? gg.getAttribute('href') : '' };
  }
  function showFb(on) {
    var fb = id('rk872Fb'); if (fb) fb.hidden = !on;
    var more = id('rk872FbMore'); if (more) more.hidden = !on;
    if (on) refreshFbLinks();
  }

  /* ── 7. 기본 내비 3칩 (localStorage 기억) + 길안내 시작 링크 ────────────── */
  function loadNav() {
    var v = '';
    try { v = String(localStorage.getItem(NAV_KEY) || ''); } catch (e) {}
    S.nav = NAV_DEFS[v] ? v : 'kakao';   /* v897 — 첫 사용자 기본은 광고 적은 카카오맵(지도) */
    return S.nav;
  }
  function selectNav(k) {
    if (!NAV_DEFS[k]) return S.nav;
    S.nav = k;
    try { localStorage.setItem(NAV_KEY, k); } catch (e) {}
    updateNavUI(); updateDest();
    return S.nav;
  }
  function updateNavUI() {
    qall('#rk872NavRow .rk872-navchip').forEach(function (b) {
      var on = b.getAttribute('data-nav') === S.nav;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }
  /* v897 (1c) — 내비 3사 Android intent:// 정석 교체
     · 카카오맵  : intent://route?ep={lat},{lng}&by=car#Intent;scheme=kakaomap;package=net.daum.android.map;S.browser_fallback_url={web};end
     · 네이버지도: intent://route/car?dlat=..&dlng=..&dname=..&appname=kr.rekka24h.rekka24h#Intent;scheme=nmap;package=com.nhn.android.nmap;S.browser_fallback_url={web};end
     · TMAP      : intent://route?goalname=..&goalx={lng}&goaly={lat}#Intent;scheme=tmap;package=com.skt.tmap.ku;S.browser_fallback_url={web};end
     iOS·비Android → kakaomap://route?ep=..&by=car / nmap://route/car?... / tmap://route?... + 웹 폴백 */
  function navHref(k) {
    k = k || S.nav; var d = dest();
    if (!d) return '#';
    var nm = encodeURIComponent(d.name);
    var la = Number(d.lat).toFixed(5), ln = Number(d.lng).toFixed(5);
    var web = encodeURIComponent(webHref(k));
    var and = isAndroid();
    if (k === 'kakao') {
      if (and) return 'intent://route?ep=' + la + ',' + ln + '&by=car#Intent;scheme=kakaomap;package=net.daum.android.map;S.browser_fallback_url=' + web + ';end';
      return 'kakaomap://route?ep=' + la + ',' + ln + '&by=car';
    }
    if (k === 'naver') {
      if (and) return 'intent://route/car?dlat=' + la + '&dlng=' + ln + '&dname=' + nm + '&appname=kr.rekka24h.rekka24h#Intent;scheme=nmap;package=com.nhn.android.nmap;S.browser_fallback_url=' + web + ';end';
      return 'nmap://route/car?dlat=' + la + '&dlng=' + ln + '&dname=' + nm + '&appname=kr.rekka24h.rekka24h';
    }
    /* v902 (66번) — TMAP 좌표계 WGS84 명시(goalx=경도, goaly=위도) — 안드로이드 크롬 실폰 «티맵 연동안됨» 수리 */
    var rgo = 'rGoName=' + nm + '&rGoX=' + ln + '&rGoY=' + la + '&goalname=' + nm + '&goalx=' + ln + '&goaly=' + la + '&reqCoordType=WGS84&resCoordType=WGS84';
    if (and) return 'intent://route?' + rgo + '#Intent;scheme=tmap;package=com.skt.tmap.ku;S.browser_fallback_url=' + web + ';end';
    return 'tmap://route?' + rgo;
  }
  function webHref(k) {
    return webHrefFor(k || S.nav, dest());
  }
  function onNavGo(ev) {
    var d = dest(), why = destBlocked(d);
    if (why) {
      /* v891 118번 — 022004 («기존 지점과 중복됩니다») 차단: 현위치→현위치 등 외부 내비 앱을 아예 열지 않는다 */
      if (ev && ev.preventDefault) ev.preventDefault();
      if (ev && ev.stopPropagation) ev.stopPropagation();
      S.counters.navBlocked = (S.counters.navBlocked || 0) + 1;
      var p0 = curPos();
      S.lastNavBlocked = { why: why, at: now(), dest: d ? String(d.name || '') : '', distKm: d ? Math.round(haversine(p0, { lat: Number(d.lat), lng: Number(d.lng) }) * 1000) / 1000 : null, nav: S.nav };
      var goEl = id('rk872NavGo'); if (goEl) goEl.setAttribute('href', '#');
      try {
        if (window.__rk891 && typeof window.__rk891.guardPrompt === 'function') window.__rk891.guardPrompt(why);
        else toast('목적지를 먼저 입력하거나 레키 마이크로 말씀해 주세요', 2600);   /* v891 모듈이 없을 때만 자체 토스트(문구 중복 0) */
      } catch (eG0) { toast('목적지를 먼저 입력하거나 레키 마이크로 말씀해 주세요', 2600); }
      return false;
    }
    S.counters.navStarts++;
    S.lastNavBlocked = null;
    S.lastNavTry = { k: S.nav, href: navHref(S.nav), at: now(), dest: String(d.name || ''), lat: Number(d.lat), lng: Number(d.lng), tmapDirect: tmapDirectHref(d) };
    /* 폴백: 1.6초 뒤에도 화면이 그대로면 내비 앱이 안 열린 것 → 웹 지도 + TMAP tmap:// 직접 재시도 + 카카오/네이버/구글 웹 지도 */
    clearTimeout(S.fbTimer);
    showFb(false); refreshFbLinks();
    S.fbTimer = setTimeout(function () {
      if (!S.open || document.visibilityState === 'hidden') return;
      showFb(true);
      try { window.__rk872FbShown = { at: now(), nav: S.nav, links: refreshFbLinks() }; } catch (eFs) {}
    }, 1600);
    return true;
  }
  function toast(msg, ms) {
    var el = id('rk872Toast'); if (!el) return;
    el.textContent = msg; el.hidden = false;
    clearTimeout(S.toastTimer);
    S.toastTimer = setTimeout(function () { try { el.hidden = true; } catch (e0) {} }, ms || 2200);
  }

  /* ── 8. 상태 전환 (1화면 미니 ↔ 2화면 알약) ─────────────────────────────── */
  function paintPhase() {
    var mini = id('rk872Mini'), pill = id('rk872Pill'), tx = id('rk872PillTx');
    if (mini) {
      if (S.phase === 'mini') {
        var wasHidden = mini.hidden;
        mini.hidden = false;
        if (wasHidden) { mini.classList.remove('is-unfold'); void mini.offsetWidth; mini.classList.add('is-unfold'); }
      } else if (!mini.hidden) { mini.hidden = true; mini.classList.remove('is-unfold'); }
    }
    if (pill) {
      var wantPill = (S.phase === 'pill' || S.phase === 'connecting');
      pill.hidden = !wantPill;
      if (wantPill) {
        var hiddenC = (!!S.cctvHidden && S.phase === 'pill');
        pill.classList.toggle('is-wait', S.phase === 'connecting');
        pill.classList.toggle('is-hidden-cctv', hiddenC);
        if (tx) tx.textContent = S.phase === 'connecting' ? '영상 연결 중…' : (hiddenC ? '앞길 CCTV 다시 보기' : '영상 대기 중 · 재시도');
        pill.setAttribute('aria-label', S.phase === 'connecting' ? '앞길 영상 연결 중' : (hiddenC ? '앞길 CCTV 다시 보기 — 탭하면 다시 연결' : '영상 대기 중 — 탭하면 다시 연결'));
      }
    }
  }
  function setPhase(ph, why) {
    var prev = S.phase;
    if (prev === ph) { paintPhase(); return; }
    S.phase = ph;
    S.lastTransition = { from: prev, to: ph, why: why || '', at: now() };
    if (ph === 'mini') S.counters.expand++;
    if (prev === 'mini' && ph === 'pill') S.counters.collapse++;
    if (ph === 'pill') S.lastRetryAt = now();
    paintPhase();
  }

  function expireBad(t) {
    for (var k in S.bad) { if (S.bad.hasOwnProperty(k) && (t - S.bad[k]) > BAD_TTL) delete S.bad[k]; }
  }
  function nextCandidate() {
    expireBad(now());
    for (var i = 0; i < S.orderList.length; i++) {
      var it = S.orderList[i];
      if (!S.bad[it.id]) return it;
    }
    return null;
  }

  /* ── 8b. v899 — 상단 CCTV 2분할(50:50) ──────────────────────────────────────
     현 위치 반경 내 hw(고속·전용도로: cat hw/ex) + rd(국도: cat rd) 가 둘 다 잡히면
     상단 CCTV 미니를 가로 50:50 두 칸(각 도로명/카메라명 칩 · object-fit: cover)으로.
     한 종류만 잡히면 기존 1화면 풀폭 그대로. */
  function splitGroupOf(it) {
    if (!it) return '';
    if (it.cat === 'hw' || it.cat === 'ex') return 'hw';
    if (it.cat === 'rd') return 'rd';
    return '';
  }
  function pickSplit() {
    var list = (S.items || []).slice().sort(function (a, b) { return (a.distKm || 0) - (b.distKm || 0); });
    var a = null, b = null;
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      if (S.bad[it.id]) continue;
      var g = splitGroupOf(it);
      if (g === 'hw' && !a) a = it;
      else if (g === 'rd' && !b) b = it;
      if (a && b) break;
    }
    if (a && b) return { a: a, b: b };
    return null;
  }
  function splitActive() { return !!(S.split && S.split.on); }
  function splitTileEls(which) {
    if (which === 'a') return { vid: id('rk872SplVidA'), img: id('rk872SplImgA'), chip: id('rk872SplChipA'), cat: id('rk872SplCatA'), dist: id('rk872SplDistA') };
    return { vid: id('rk872SplVidB'), img: id('rk872SplImgB'), chip: id('rk872SplChipB'), cat: id('rk872SplCatB'), dist: id('rk872SplDistB') };
  }
  function splitLoadTile(which, it) {
    var el = splitTileEls(which);
    if (S.split && S.split.hls && S.split.hls[which]) { try { S.split.hls[which].destroy(); } catch (e0) {} S.split.hls[which] = null; }
    var att = { it: it, startedAt: now(), aliveSince: 0, lastT: -1, lastAdv: 0, deadSince: 0, kind: it.kind === 'img' ? 'img' : 'video' };
    if (it.kind === 'img') {
      if (el.vid) { try { el.vid.pause(); } catch (e1) {} el.vid.hidden = true; try { el.vid.removeAttribute('src'); } catch (e1b) {} }
      if (el.img) { el.img.hidden = false; try { el.img.src = it.stream; } catch (e2) {} }
    } else {
      if (el.img) { el.img.hidden = true; try { el.img.removeAttribute('src'); } catch (e3) {} }
      var v = el.vid;
      if (v) {
        v.hidden = false;
        v.muted = true; v.defaultMuted = true; v.playsInline = true; v.loop = true;
        try { v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('loop', ''); } catch (e4) {}
        try { v.crossOrigin = 'anonymous'; } catch (e4b) {}
        try { v.pause(); } catch (e5) {}
        if (it.kind === 'hls' && window.Hls && window.Hls.isSupported && window.Hls.isSupported()) {
          try {
            var h = new window.Hls({ capLevelToPlayerSize: true, liveSyncDurationCount: 2 });
            h.loadSource(it.stream); h.attachMedia(v);
            S.split.hls[which] = h;
          } catch (eH) { try { v.src = it.stream; } catch (eH2) {} }
        } else {
          try { v.src = it.stream; } catch (e6) {}
        }
        try { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e7) {}
        try { v.onended = function () { try { v.currentTime = 0; var p3 = v.play(); if (p3 && p3.catch) p3.catch(function () {}); } catch (eEnd) {} }; } catch (eEnd0) {}
      }
    }
    if (el.chip) el.chip.textContent = it.name;
    if (el.cat) el.cat.textContent = it.catLabel || catOf(it).label;
    if (el.dist) el.dist.textContent = fmtDist(it.distKm);
    return att;
  }
  function splitApplyDom(on) {
    var mini = id('rk872Mini'), sp = id('rk872Split');
    if (mini) mini.classList.toggle('is-split', !!on);
    if (sp) sp.hidden = !on;
  }
  function startSplit(sp) {
    if (!S.open || !sp) return false;
    dbg899('startSplit', (sp.a ? sp.a.id : '') + '/' + (sp.b ? sp.b.id : ''));
    if (!S.split) S.split = { on: false, a: null, b: null, att: { a: null, b: null }, hls: {} };
    if (splitActive() && S.split.a && S.split.b && S.split.a.id === sp.a.id && S.split.b.id === sp.b.id) { splitApplyDom(true); return true; }
    if (splitActive()) S.splitSwitches = (S.splitSwitches || 0) + 1;
    S.split.on = true;
    S.split.a = sp.a; S.split.b = sp.b;
    S.attempt = null;
    teardownAttempt();
    teardownPre();
    S.cur = sp.a;
    S.split.att.a = splitLoadTile('a', sp.a);
    S.split.att.b = splitLoadTile('b', sp.b);
    S.splitStartAt = now();
    splitApplyDom(true);
    updateCaption(sp.a);
    if (S.phase !== 'mini') setPhase('mini', 'split-both');
    S.counters.split = (S.counters.split || 0) + 1;
    S.lastAttach = { id: sp.a.id, name: sp.a.name, at: now(), needsHold: false, via: 'split' };
    try { window.__rk899Split = { a: sp.a.id, b: sp.b.id, at: now() }; } catch (eS) {}
    return true;
  }
  function stopSplit() {
    if (!S.split) return;
    dbg899('stopSplit', (S.split.a ? S.split.a.id : '') + '/' + (S.split.b ? S.split.b.id : '') + ' why=' + (S.lastTransition ? S.lastTransition.why : ''));
    for (var k in (S.split.hls || {})) { try { S.split.hls[k].destroy(); } catch (e0) {} }
    S.split.hls = {};
    ['a', 'b'].forEach(function (w) {
      var el = splitTileEls(w);
      if (el.vid) { try { el.vid.pause(); } catch (e1) {} try { el.vid.removeAttribute('src'); } catch (e2) {} try { el.vid.load(); } catch (e2b) {} }
      if (el.img) { el.img.hidden = true; try { el.img.removeAttribute('src'); } catch (e3) {} }
    });
    S.split.on = false; S.split.a = null; S.split.b = null; S.split.att = { a: null, b: null };
    splitApplyDom(false);
  }
  function splitTileAlive(w, att) {
    if (!att) return false;
    var el = splitTileEls(w), t = now();
    if (att.kind === 'img') return !!(el.img && !el.img.hidden && el.img.complete && el.img.naturalWidth > 0);
    var v = el.vid;
    if (!v || v.hidden) return false;
    if (v.error) return false;
    if (v.currentTime !== att.lastT) { att.lastT = v.currentTime; att.lastAdv = t; }
    if (!att.lastAdv) att.lastAdv = att.startedAt;
    return (v.readyState >= 2) && ((t - att.lastAdv) < 1200);
  }
  function splitNextOf(group, excludeId) {
    var list = (S.items || []).slice().sort(function (a, b) { return (a.distKm || 0) - (b.distKm || 0); });
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      if (it.id === excludeId) continue;
      if (splitGroupOf(it) !== group) continue;
      if (S.bad[it.id]) continue;
      return it;
    }
    return null;
  }
  /* v899b — 검은 화면 대신 상태 안내(+다시 시도)·자동 재연결 */
  function splitPaintStatus() {
    if (!splitActive()) return;
    var t = now();
    ['a', 'b'].forEach(function (w) {
      var att = S.split.att[w];
      var st = id(w === 'a' ? 'rk872SplStA' : 'rk872SplStB');
      if (!st || !att) return;
      var alive = splitTileAlive(w, att);
      if (alive) { if (!st.hidden) st.hidden = true; return; }
      var dead = att.deadSince ? (t - att.deadSince) : 0;
      var elW = splitTileEls(w), errW = !!(elW.vid && elW.vid.error);
      var graceW = att.everAlive ? HYST : (errW ? 2500 : FIRST_HYST);
      var waiting = dead < (graceW - 900);
      var tx = id(w === 'a' ? 'rk872SplStTxA' : 'rk872SplStTxB');
      var sb = id(w === 'a' ? 'rk872SplStSubA' : 'rk872SplStSubB');
      var rb = id(w === 'a' ? 'rk872SplRetryA' : 'rk872SplRetryB');
      if (tx) tx.textContent = waiting ? '영상 연결 중…' : '영상이 나오지 않아요';
      if (sb) sb.textContent = waiting ? '잠시만 기다려 주세요' : '다음 카메라로 자동 재연결 중…';
      if (rb) rb.hidden = waiting;
      st.classList.toggle('is-dead', !waiting);
      if (st.hidden) st.hidden = false;
    });
  }
  function splitSkip(w) {
    if (!splitActive()) return;
    dbg899('splitSkip', w);
    var att = S.split.att[w]; if (!att) return;
    var grp = splitGroupOf(att.it);
    S.bad[att.it.id] = now();
    var nx = splitNextOf(grp, att.it.id);
    if (nx) {
      if (w === 'a') S.split.a = nx; else S.split.b = nx;
      S.split.att[w] = splitLoadTile(w, nx);
      S.splitSwitches = (S.splitSwitches || 0) + 1;
      S.cur = S.split.a;
      updateCaption(S.cur);
      splitPaintStatus();
    } else {
      stopSplit();
      var c = nextCandidate();
      if (c) attach(c, false); else setPhase('pill', 'split-fail');
    }
  }
  function splitHealth() {
    if (!splitActive()) return;
    var t = now();
    var ws = ['a', 'b'];
    for (var i = 0; i < ws.length; i++) {
      var w = ws[i], att = S.split.att[w];
      if (!att) continue;
      if (splitTileAlive(w, att)) {
        att.deadSince = 0; att.everAlive = 1; att.aliveSince = att.aliveSince || t;
        /* v900 — 보라색 세로줄 글리치 프레임: 1초 간격 샘플 · 2회 연속이면 그 칸만 다음 후보로 교체 */
        if (!att.gAt || (t - att.gAt) >= 1000) {
          att.gAt = t;
          var elG = splitTileEls(w), vG = elG && elG.vid;
          var gf = (vG && !vG.hidden) ? frameGlitch(vG) : null;
          if (gf && gf.glitch) {
            att.gHits = (att.gHits || 0) + 1;
            if (att.gHits >= 2) {
              att.gHits = 0;
              S.counters.glitch = (S.counters.glitch || 0) + 1;
              S.lastGlitch = { w: w, id: att.it.id, name: att.it.name, at: t, info: gf };
              dbg899('glitch-split', w + ' ' + att.it.id + ' p=' + gf.purpleRatio + ' cd=' + gf.colDiff + ' rv=' + gf.rowVar);
              S.bad[att.it.id] = t;
              var grpG = splitGroupOf(att.it);
              var nxG = splitNextOf(grpG, att.it.id);
              if (nxG) {
                if (w === 'a') S.split.a = nxG; else S.split.b = nxG;
                S.split.att[w] = splitLoadTile(w, nxG);
                S.splitSwitches = (S.splitSwitches || 0) + 1;
                S.cur = S.split.a;
                updateCaption(S.cur);
                splitPaintStatus();
                continue;
              }
              stopSplit();
              var cG = nextCandidate();
              if (cG) attach(cG, false); else setPhase('pill', 'split-glitch');
              return;
            }
          } else {
            att.gHits = 0;
          }
        }
        continue;
      }
      if (!att.deadSince) att.deadSince = t;
      var elS = splitTileEls(w), errS = !!(elS.vid && elS.vid.error);
      var graceS = att.everAlive ? HYST : (errS ? 2500 : FIRST_HYST);
      if (t - att.deadSince < graceS) continue;
      var grp = splitGroupOf(att.it);
      S.bad[att.it.id] = t;
      var nx = splitNextOf(grp, att.it.id);
      if (nx) {
        if (w === 'a') S.split.a = nx; else S.split.b = nx;
        S.split.att[w] = splitLoadTile(w, nx);
        S.splitSwitches = (S.splitSwitches || 0) + 1;
        S.cur = S.split.a;
        updateCaption(S.cur);
      } else {
        /* 더 이상 그 분류 후보가 없다 → 1화면 풀폭으로 폴백 */
        stopSplit();
        var c = nextCandidate();
        if (c) attach(c, false); else setPhase('pill', 'split-fail');
        return;
      }
    }
    splitPaintStatus();
  }

  function teardownAttempt() {
    teardownPre();
    try { if (S.hls) { S.hls.destroy(); S.hls = null; } } catch (e0) {}
    var v = id('rk872Vid'), im = id('rk872Img');
    if (v) { try { v.pause(); } catch (e1) {} try { v.removeAttribute('src'); } catch (e2) {} }
    if (im) { im.hidden = true; try { im.removeAttribute('src'); } catch (e3) {} }
  }

  /* v874 — 1·2순위 병렬 프리로드 (1순위 대기 중 2순위를 숨은 영상으로 동시에 연결) ── */
  function teardownPre() {
    var p = S.pre; if (!p) return;
    S.pre = null;
    try { if (p.hls) p.hls.destroy(); } catch (e0) {}
    if (p.el) {
      try { p.el.pause(); } catch (e1) {}
      try { p.el.removeAttribute('src'); } catch (e2) {}
    }
    if (p.isImg && p.img) { try { p.img.src = ''; } catch (e3) {} }
  }
  function nextAfterCurrent() {
    expireBad(now());
    var curId = S.cur ? S.cur.id : null, start = 0, i, j;
    if (curId) { for (i = 0; i < S.orderList.length; i++) if (S.orderList[i].id === curId) { start = i + 1; break; } }
    for (j = start; j < S.orderList.length; j++) {
      var it = S.orderList[j];
      if (!it) continue;
      if (curId && it.id === curId) continue;
      if (!S.bad[it.id]) return it;
    }
    return null;
  }
  function startPreload() {
    if (S.pre || !S.open || S.fs) return null;
    if (S.phase !== 'connecting' && S.phase !== 'pill') return null;
    var it = nextAfterCurrent(); if (!it) return null;
    var t = now();
    if (it.kind === 'img') {
      var im = new Image();
      S.pre = { it: it, kind: 'img', isImg: true, img: im, hls: null, startedAt: t, aliveSince: 0, lastT: -1, lastAdv: 0 };
      try { im.src = it.stream; } catch (eI) {}
      S.preCount++; S.lastPre = { id: it.id, name: it.name, at: t };
      return S.pre;
    }
    var v = id('rk872PreVid'); if (!v) return null;
    try { v.pause(); } catch (eP) {}
    if (it.kind === 'hls' && window.Hls && window.Hls.isSupported && window.Hls.isSupported()) {
      var h = null;
      try {
        h = new window.Hls({ capLevelToPlayerSize: true, liveSyncDurationCount: 2 });
        h.loadSource(it.stream); h.attachMedia(v);
      } catch (eH) { h = null; }
      S.pre = { it: it, kind: 'video', isImg: false, el: v, hls: h, startedAt: t, aliveSince: 0, lastT: -1, lastAdv: 0 };
      if (!h) { try { v.src = it.stream; } catch (eH2) {} }
    } else {
      try { v.src = it.stream; } catch (eS) {}
      S.pre = { it: it, kind: 'video', isImg: false, el: v, hls: null, startedAt: t, aliveSince: 0, lastT: -1, lastAdv: 0 };
    }
    try { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (eP2) {}
    S.preCount++; S.lastPre = { id: it.id, name: it.name, at: t };
    return S.pre;
  }
  function preAlive() {
    var p = S.pre; if (!p) return false;
    var t = now();
    if (p.isImg) return !!(p.img && p.img.complete && p.img.naturalWidth > 0);
    var v = p.el; if (!v || v.error) return false;
    if (v.currentTime !== p.lastT) { p.lastT = v.currentTime; p.lastAdv = t; }
    if (!p.lastAdv) p.lastAdv = p.startedAt;
    return (v.readyState >= 2) && ((t - p.lastAdv) < 900);
  }
  function promotePreload(why) {
    var p = S.pre; if (!p) return false;
    S.pre = null;
    var it = p.it;
    teardownAttempt();   /* S.pre 는 이미 비웠으니 1순위만 정리되고 프리로드 영상은 살아 있다 */
    if (p.isImg) {
      var v0 = id('rk872Vid'), im = id('rk872Img');
      if (v0) v0.hidden = true;
      if (im) { im.hidden = false; try { im.src = it.stream; } catch (e0) {} }
      S.cur = it;
      S.attempt = { it: it, startedAt: p.startedAt, deadSince: 0, aliveSince: p.aliveSince || now(), needsHold: false, kind: 'img', lastT: -1, lastAdv: 0 };
    } else {
      var mainV = id('rk872Vid'), pv = p.el;
      if (mainV) { mainV.id = 'rk872PreVid'; mainV.classList.add('rk872-vidpre'); }
      if (pv) { pv.id = 'rk872Vid'; pv.classList.remove('rk872-vidpre'); }
      var im2 = id('rk872Img'); if (im2) im2.hidden = true;
      S.hls = p.hls || null;
      S.cur = it;
      S.attempt = { it: it, startedAt: p.startedAt, deadSince: 0, aliveSince: p.aliveSince || now(), needsHold: false, kind: 'video', lastT: p.lastT, lastAdv: p.lastAdv };
    }
    S.attachCount++; S.preWins++; S.counters.switch++;
    S.lastAttach = { id: it.id, name: it.name, at: now(), needsHold: false, via: 'parallel' };
    updateCaption(it);
    if (S.phase !== 'mini') setPhase('mini', why || 'parallel-first');
    return true;
  }

  function attach(it, needsHold) {
    if (splitActive()) stopSplit();
    teardownAttempt();
    S.cur = it;
    S.attempt = { it: it, startedAt: now(), deadSince: 0, aliveSince: 0, needsHold: !!needsHold, kind: it.kind === 'img' ? 'img' : 'video', lastT: -1, lastAdv: 0 };
    S.attachCount++;
    S.lastAttach = { id: it.id, name: it.name, at: now(), needsHold: !!needsHold };
    updateCaption(it);
    var v = id('rk872Vid'), im = id('rk872Img');
    if (it.kind === 'img') {
      if (v) v.hidden = true;
      if (im) { im.hidden = false; try { im.src = it.stream; } catch (e0) {} }
      return;
    }
    if (im) im.hidden = true;
    if (!v) return;
    v.hidden = false;
    v.muted = true; v.defaultMuted = true; v.playsInline = true; v.loop = true;
    try { v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('loop', ''); } catch (e1) {}
    try { v.crossOrigin = 'anonymous'; } catch (e2) {}
    if (it.kind === 'hls' && window.Hls && window.Hls.isSupported && window.Hls.isSupported()) {
      try {
        var h = new window.Hls({ capLevelToPlayerSize: true, liveSyncDurationCount: 2 });
        h.loadSource(it.stream); h.attachMedia(v);
        S.hls = h;
      } catch (eH) { try { v.src = it.stream; } catch (eH2) {} }
    } else {
      try { v.src = it.stream; } catch (e3) {}
    }
    try { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e4) {}
    /* v899c — 전용도로 등 단일 6초 세그먼트 HLS(끝나면 멈춤) → 끝나면 처음으로 되감아 반복(계속 보이게) */
    try { v.onended = function () { try { v.currentTime = 0; var p2 = v.play(); if (p2 && p2.catch) p2.catch(function () {}); } catch (eEnd) {} }; } catch (eEnd0) {}
    startPreload();   /* v874 — 1순위가 첫 프레임을 잡는 동안 2순위도 동시에 연결 */
  }

  function aliveNow() {
    var a = S.attempt; if (!a) return false;
    var t = now();
    if (a.kind === 'img') {
      var im = id('rk872Img');
      return !!(im && !im.hidden && im.complete && im.naturalWidth > 0);
    }
    var v = id('rk872Vid');
    if (!v || v.hidden) return false;
    if (v.error) return false;
    if (v.currentTime !== a.lastT) { a.lastT = v.currentTime; a.lastAdv = t; }
    if (!a.lastAdv) a.lastAdv = a.startedAt;
    return (v.readyState >= 2) && ((t - a.lastAdv) < 900);
  }

  /* v899d — 전체화면(100%) 상태 안내 + 다시 시도 + 자동 재연결 (까만 화면 금지) */
  function fsReattach() {
    if (!S.fs || !S.cur) return false;
    var fv = id('rk872FsVid'), fi = id('rk872FsImg');
    try { if (S.fsHls) { S.fsHls.destroy(); S.fsHls = null; } } catch (e0) {}
    S.fsDeadSince = 0; S.fsLastT = -1; S.fsLastAdv = 0; S.fsRetries = (S.fsRetries || 0) + 1;
    var st = id('rk872FsSt'); if (st) st.hidden = true;
    if (!fv) return false;
    if (S.cur.kind === 'img') {
      if (fi) { try { fi.src = S.cur.stream + (S.cur.stream.indexOf('?') >= 0 ? '&' : '?') + '_r=' + now(); } catch (eImg) {} }
      dbg899('fsRetry', S.cur.id);
      return true;
    }
    try { fv.pause(); } catch (e1) {}
    try { fv.removeAttribute('src'); } catch (e2) {}
    try { fv.load(); } catch (e2b) {}
    if (S.cur.kind === 'hls' && window.Hls && window.Hls.isSupported && window.Hls.isSupported()) {
      try { var h = new window.Hls({ capLevelToPlayerSize: true }); h.loadSource(S.cur.stream); h.attachMedia(fv); S.fsHls = h; } catch (eH) { try { fv.src = S.cur.stream; } catch (eH2) {} }
    } else { try { fv.src = S.cur.stream; } catch (e3) {} }
    try { var pr = fv.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e4) {}
    dbg899('fsRetry', S.cur.id);
    return true;
  }
  /* v900 — 전체화면 글리치 프레임: 전체화면을 닫고 그 카메라를 건너뛴다 */
  function fsGlitchSkip() {
    var c = S.cur; if (!c) { closeFs(true); return; }
    var w = null;
    if (splitActive()) {
      if (S.split.a && S.split.a.id === c.id) w = 'a';
      else if (S.split.b && S.split.b.id === c.id) w = 'b';
    }
    closeFs(true);
    S.bad[c.id] = now();
    if (w) { splitSkip(w); return; }
    if (S.attempt && S.attempt.it && S.attempt.it.id === c.id) { failCurrent('glitch-frame'); return; }
    var nx = nextAfterCurrent();
    if (nx) attach(nx, false);
  }
  function fsHealth() {
    if (!S.fs) return;
    var fv = id('rk872FsVid');
    if (!fv || fv.hidden) return;
    var t = now();
    var st = id('rk872FsSt'), tx = id('rk872FsStTx'), sb = id('rk872FsStSub'), rb = id('rk872FsRetry');
    var alive = (fv.readyState >= 2 && fv.videoWidth > 0 && !fv.error);
    if (alive) {
      if (fv.currentTime !== S.fsLastT) { S.fsLastT = fv.currentTime; S.fsLastAdv = t; }
      if (!S.fsLastAdv) S.fsLastAdv = t;
      alive = (t - S.fsLastAdv) < 1200;
    }
    if (alive) {
      S.fsDeadSince = 0; S.fsEverAlive = 1;
      if (st && !st.hidden) st.hidden = true;
      /* v900 — 전체화면 글리치 프레임(보라 세로줄): 2회 연속이면 닫고 그 카메라를 건너뛴다 */
      if (!S.fsGAt || (t - S.fsGAt) >= 1200) {
        S.fsGAt = t;
        var gfF = frameGlitch(fv);
        if (gfF && gfF.glitch) {
          S.fsGHits = (S.fsGHits || 0) + 1;
          if (S.fsGHits >= 2) {
            S.fsGHits = 0;
            S.counters.glitch = (S.counters.glitch || 0) + 1;
            S.lastGlitch = { w: 'fs', id: S.cur ? S.cur.id : '', name: S.cur ? S.cur.name : '', at: t, info: gfF };
            dbg899('glitch-fs', (S.cur ? S.cur.id : '') + ' p=' + gfF.purpleRatio + ' cd=' + gfF.colDiff);
            fsGlitchSkip();
            return;
          }
        } else { S.fsGHits = 0; }
      }
      return;
    }
    if (!S.fsDeadSince) S.fsDeadSince = t;
    var err = !!fv.error;
    var grace = S.fsEverAlive ? HYST : (err ? 2500 : FIRST_HYST);
    if (t - S.fsDeadSince < grace) {
      if (st && st.hidden) {
        st.hidden = false; st.classList.remove('is-dead');
        if (tx) tx.textContent = '영상 연결 중…';
        if (sb) sb.textContent = '잠시만 기다려 주세요';
        if (rb) rb.hidden = true;
      }
      return;
    }
    if (!S.fsRetryAt) S.fsRetryAt = t;
    if (st) {
      if (st.hidden) st.hidden = false;
      if (!st.classList.contains('is-dead')) st.classList.add('is-dead');
      if (tx) tx.textContent = '영상이 나오지 않아요';
      if (sb) sb.textContent = '자동으로 다시 연결하고 있어요…';
      if (rb) rb.hidden = false;
    }
    if (t - S.fsRetryAt >= 6000) { S.fsRetryAt = t; fsReattach(); }
  }
  function healthTick() {
    if (!S.open || document.hidden) return;
    if (S.fs) { fsHealth(); return; }
    if (splitActive()) { splitHealth(); return; }
    var t = now();
    var a = S.attempt;
    if (!a) return;
    if (aliveNow()) {
      a.deadSince = 0; a.everAlive = 1;
      if (!a.aliveSince) a.aliveSince = t;
      teardownPre();   /* 1순위가 살아 있음 → 2순위 프리로드 정리 */
      /* v900 — 보라색 세로줄 글리치 프레임 가드 (1.2초 간격 샘플 · 2회 연속이면 다음 후보) */
      if (!a.gAt || (t - a.gAt) >= 1200) {
        a.gAt = t;
        var vG1 = id('rk872Vid');
        var gf1 = (vG1 && !vG1.hidden && a.kind === 'video') ? frameGlitch(vG1) : null;
        if (gf1 && gf1.glitch) {
          a.gHits = (a.gHits || 0) + 1;
          if (a.gHits >= 2) {
            a.gHits = 0;
            S.counters.glitch = (S.counters.glitch || 0) + 1;
            S.lastGlitch = { w: 'main', id: a.it.id, name: a.it.name, at: t, info: gf1 };
            dbg899('glitch-main', a.it.id + ' p=' + gf1.purpleRatio + ' cd=' + gf1.colDiff + ' rv=' + gf1.rowVar);
            failCurrent('glitch-frame');
            return;
          }
        } else { a.gHits = 0; }
      }
      if (S.phase === 'mini') return;
      if (!a.needsHold) { setPhase('mini', S.phase === 'pill' ? 'manual-reconnect' : 'first-frame'); return; }
      if (t - a.aliveSince >= HYST) { setPhase('mini', S.phase === 'pill' ? 'reconnect-3s' : 'stable-3s'); return; }
    } else {
      a.aliveSince = 0;
      if (!a.deadSince) a.deadSince = t;
      /* v874 — 연결 대기 중이면 1순위 3초를 기다리지 않고, 먼저 살아난 2순위를 바로 표시 */
      if (S.phase !== 'mini' && preAlive()) { promotePreload('parallel-first'); return; }
      /* v899c — 아직 첫 프레임 전(로딩 중)이면 9초까지 기다려 준다(오류면 2.5초). 재생 중 끊김은 3초 그대로 */
      var v0 = id('rk872Vid'), err0 = !!(v0 && v0.error);
      var grace = a.everAlive ? HYST : (err0 ? 2500 : FIRST_HYST);
      if (t - a.deadSince >= grace) failCurrent('signal-lost');
    }
  }

  function failCurrent(reason) {
    var a = S.attempt; if (!a) return;
    var it = a.it;
    S.bad[it.id] = now();
    S.fails[it.id] = (S.fails[it.id] || 0) + 1;
    S.lastFail = { id: it.id, name: it.name, reason: reason || '', at: now() };
    teardownAttempt();
    S.attempt = null;
    var prev = S.phase;
    var c = nextCandidate();
    if (c) {
      if (prev === 'mini') { S.counters.switch++; setPhase('connecting', 'switch-next'); }
      attach(c, prev === 'pill');
      return;
    }
    setPhase('pill', 'all-failed');
  }

  /* ── 9. 실서버 CCTV 목록 재사용 (고속도로·전용도로·시내도로 통합) ───────── */
  function fetchCandidates(reason) {
    if (S.fetching) return;
    var p = curPos();
    S.fetching = true; S.fetchErr = ''; S.http = 0; S.lastFetchAt = now(); S.fetchCount++;
    S.lastFetchReason = reason || '';
    var u = API + '/api/cctv?lat=' + Number(p.lat).toFixed(5) + '&lng=' + Number(p.lng).toFixed(5) + '&radiusKm=45&limit=40&road=&_=' + now();
    S.lastUrl = u;
    fetch(u, { cache: 'no-store' }).then(function (r) {
      S.http = r.status;
      if (!r.ok) { var er = new Error('http ' + r.status); er.http = r.status; throw er; }
      return r.json();
    }).then(function (j) {
      S.fetching = false;
      if (j && j.ok === false && !(j.items && j.items.length)) {
        var code = j.needLoc ? 'needLoc' : (j.timeout ? 'timeout' : String(j.error || (j.delayed ? 'delayed' : 'fail')));
        S.fetchErr = code;
        onItems([], code);
        return;
      }
      if (j && j.needLoc) { S.fetchErr = 'needLoc'; onItems([], 'needLoc'); return; }
      onItems((j && j.items) || [], '');
    })['catch'](function (e) {
      S.fetching = false;
      S.fetchErr = (e && e.http) ? ('http' + e.http) : String((e && e.message) || e || 'fetch');
      onItems([], S.fetchErr);
    });
  }

  function onItems(list, err) {
    dbg899('onItems', (list ? list.length : 0) + ' err=' + (err || ''));
    var p = curPos();
    S.pos = p; S.headingNow = curHeading();
    S.items = normalize(list, p);
    S.orderList = orderCandidates(S.items, p, S.headingNow);
    S.orderIds = S.orderList.map(function (x) { return x.id; });
    S.reorderKey = p.lat.toFixed(4) + ',' + p.lng.toFixed(4) + ',' + (S.headingNow == null ? '-' : Math.round(S.headingNow / 10));
    updateDest();
    if (err === 'needLoc') toast('위치 권한을 허용하면 주변 CCTV를 찾을 수 있어요');
    if (S.phase === 'idle') return;
    if (S.cctvHidden) return;   /* v900 — 뒤로 접힘 상태: 자동 재펼침 0 */
    var spI = pickSplit();
    if (spI) { startSplit(spI); return; }
    if (splitActive()) {
      stopSplit();
      if (S.phase === 'mini' && S.items.length) {
        var cS = nextCandidate();
        if (cS) { attach(cS, false); return; }
        setPhase('pill', 'split-off'); return;
      }
    }
    if (S.attempt) return;
    if (S.phase === 'connecting' || S.phase === 'pill') {
      var c = nextCandidate();
      if (c) attach(c, S.phase === 'pill');
      else setPhase('pill', err || 'empty');
    }
  }

  function pillRetryTick() {
    if (!S.open || S.fs || S.phase !== 'pill' || S.attempt || S.fetching) return;
    if (S.cctvHidden) return;   /* v900 — 뒤로가기로 접어 둔 CCTV 는 사용자가 알약을 탭할 때만 다시 펻침 */
    var t = now();
    if (t - S.lastRetryAt < HYST) return;
    S.lastRetryAt = t; S.retries++;
    if (!S.items.length || (t - S.lastFetchAt) > 15000) { fetchCandidates('pill-retry'); return; }
    expireBad(t);
    var c = nextCandidate();
    if (!c) { S.bad = {}; c = nextCandidate(); }
    if (c) attach(c, true);
    else if ((t - S.lastFetchAt) > 15000) fetchCandidates('pill-retry');
  }

  function pillClick() {
    S.pillTaps++;
    if (!S.open) return;
    if (S.cctvHidden && S.phase === 'pill') {
      /* v900 — 뒤로가기로 접어 둔 CCTV 다시 펼치기 (검색 결과/입력 화면에서 알약 탭) */
      S.cctvHidden = false;
      S.manualRetries++;
      S.bad = {};
      S.lastRetryAt = now();
      var spH = pickSplit();
      if (spH) { startSplit(spH); return; }
      var cH = nextCandidate();
      if (cH) { attach(cH, false); return; }
      setPhase('connecting', 'pill-tap');
      fetchCandidates('manual');
      return;
    }
    if (S.phase === 'connecting') {
      if (!S.fetching && !S.attempt) fetchCandidates('pill-tap');
      return;
    }
    if (S.phase !== 'pill') return;
    S.manualRetries++;
    if (S.fetching) return;
    if (S.attempt && aliveNow()) { setPhase('mini', 'pill-tap'); return; }
    S.bad = {};
    var c = nextCandidate();
    if (c) { attach(c, false); S.lastRetryAt = now(); }
    else { S.lastRetryAt = 0; fetchCandidates('manual'); }
  }

  /* ── 10. 위치·방향 변화 시 재정렬 ───────────────────────────────────────── */
  function reorder(reason) {
    if (!S.open) return;
    dbg899('reorder', reason || '');
    var p = curPos(), h = curHeading();
    var key = p.lat.toFixed(4) + ',' + p.lng.toFixed(4) + ',' + (h == null ? '-' : Math.round(h / 10));
    if (reason !== 'force' && key === S.reorderKey) return;
    S.reorderKey = key; S.pos = p; S.headingNow = h;
    S.orderList = orderCandidates(S.items, p, h);
    S.orderIds = S.orderList.map(function (x) { return x.id; });
    updateLoc(); updateDest();
    if (S.cctvHidden) return;   /* v900 — 뒤로 접힘 상태: 위치 갱신만 하고 자동 재펼침 0 */
    var spR = pickSplit();
    if (spR) { startSplit(spR); return; }
    if (splitActive()) {
      stopSplit();
      if (S.phase === 'mini' && S.orderList.length) { attach(S.orderList[0], false); return; }
    }
    if (!S.orderList.length) {
      /* 전방 ±60° 안에 실영상 CCTV가 없다 → 2화면 알약 */
      if (S.attempt) {
        teardownAttempt(); S.attempt = null;
        setPhase('pill', 'no-forward');
      }
      return;
    }
    var top1 = S.orderList[0];
    if (S.attempt) {
      var curId = S.attempt.it.id;
      var stillIn = false;
      for (var i = 0; i < S.orderList.length; i++) if (S.orderList[i].id === curId) { stillIn = true; break; }
      var mustSwitch = (reason === 'force') ? (top1.id !== curId) : (!stillIn);
      if (mustSwitch) {
        S.counters.switch++;
        teardownAttempt(); S.attempt = null;
        if (S.phase === 'mini') setPhase('connecting', 'heading-switch');
        attach(top1, S.phase === 'pill');
      }
    } else if (reason === 'force' && (S.phase === 'pill' || S.phase === 'connecting') && S.items.length) {
      attach(top1, false);
    }
  }

  /* ── 11. 전체화면 확대 ↔ 재탭 복귀 ──────────────────────────────────────── */
  function openFs() {
    if (!S.open || S.fs || !S.cur) return;
    S.miniTaps++;
    S.fs = true; S.counters.fsOpen++;
    S.fsDeadSince = 0; S.fsEverAlive = 0; S.fsLastT = -1; S.fsLastAdv = 0; S.fsRetryAt = 0;
    S.fsGAt = 0; S.fsGHits = 0;
    var fs = id('rk872Fs'); if (!fs) return;
    var fst = id('rk872FsSt'); if (fst) { fst.hidden = true; fst.classList.remove('is-dead'); }
    var fv = id('rk872FsVid'), fi = id('rk872FsImg');
    updateCaption(S.cur);
    try { if (S.fsHls) { S.fsHls.destroy(); S.fsHls = null; } } catch (e0) {}
    if (S.cur.kind === 'img') {
      if (fv) fv.hidden = true;
      if (fi) { fi.hidden = false; try { fi.src = S.cur.stream; } catch (e1) {} }
    } else {
      if (fi) fi.hidden = true;
      if (fv) {
        fv.hidden = false; fv.muted = true; fv.playsInline = true; fv.loop = true;
        try { fv.crossOrigin = 'anonymous'; } catch (e2) {}
        if (S.cur.kind === 'hls' && window.Hls && window.Hls.isSupported && window.Hls.isSupported()) {
          try {
            var h = new window.Hls({ capLevelToPlayerSize: true });
            h.loadSource(S.cur.stream); h.attachMedia(fv); S.fsHls = h;
          } catch (eH) { try { fv.src = S.cur.stream; } catch (eH2) {} }
        } else { try { fv.src = S.cur.stream; } catch (e3) {} }
        try { var pr = fv.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e4) {}
      }
    }
    var mv = id('rk872Vid'); if (mv) { try { mv.pause(); } catch (e5) {} }
    fs.hidden = false;
    var rootFs = id('rk872Root'); if (rootFs) rootFs.classList.add('rk872-fs-on');   /* v900 — 100% 확장 위로 상단 < 칩(뒤로) 유지 */
    fs.classList.remove('is-unfold'); void fs.offsetWidth; fs.classList.add('is-unfold');
  }
  function closeFs(fromPop) {
    if (!S.fs) return;
    S.fs = false; S.counters.fsClose++;
    try { if (S.fsHls) { S.fsHls.destroy(); S.fsHls = null; } } catch (e0) {}
    var fv = id('rk872FsVid'), fi = id('rk872FsImg'), fs = id('rk872Fs');
    if (fv) { try { fv.pause(); } catch (e1) {} try { fv.removeAttribute('src'); } catch (e2) {} try { fv.load(); } catch (e3b) {} }
    if (fi) { fi.hidden = true; try { fi.removeAttribute('src'); } catch (e3) {} }
    if (fs) { fs.hidden = true; fs.classList.remove('is-unfold'); }
    var rootFs2 = id('rk872Root'); if (rootFs2) rootFs2.classList.remove('rk872-fs-on');
    var fst2 = id('rk872FsSt'); if (fst2) { fst2.hidden = true; fst2.classList.remove('is-dead'); }
    S.fsDeadSince = 0; S.fsLastT = -1; S.fsLastAdv = 0;
    S.fsGAt = 0; S.fsGHits = 0;
    var mv = id('rk872Vid');
    if (mv && S.phase === 'mini') {
      try { var pr = mv.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e4) {}
      if (S.attempt) S.attempt.lastAdv = now();
    }
    paintPhase();
    if (S.open) renderMap();
  }

  /* ── 12. 열기 / 닫기 (← 뒤로 LIFO) ───────────────────────────────────────── */
  function open() {
    buildDom();
    if (S.open) return;
    loadNav();
    S.open = true; S.opens++;
    S.bad = {}; S.fails = {};
    S.phase = 'idle'; S.attempt = null; S.cur = null; S.items = []; S.orderList = []; S.orderIds = [];
    stopSplit(); S.split = null; splitApplyDom(false); S.splitSwitches = 0;
    S.fetchErr = ''; S.fetching = false; S.http = 0; S.fs = false; S.lastRetryAt = 0;
    S.destOverride = null; S.lastNavBlocked = null; S.forwardFallbackUsed = false;   /* v891 — 열 때마다 목적지 초기화 */
    S.cctvHidden = false; S.lastGlitch = null;   /* v900 — 열 때마다 CCTV 펼침 상태로 */
    teardownPre();
    S.reorderKey = ''; S.lastTransition = null; S.lastFail = null; S.lastAttach = null;
    S.pos = curPos(); S.headingNow = curHeading();
    var root = id('rk872Root'); if (root) root.hidden = false;
    document.documentElement.classList.add('rk872-on');
    updateLoc(); updateNavUI(); updateDest();
    S.phase = 'connecting'; paintPhase();
    renderMap(); updateDest();
    fetchCandidates('open');
    if (!S.healthTimer) S.healthTimer = setInterval(healthTick, TICK_MS);
    if (!S.retryTimer) S.retryTimer = setInterval(pillRetryTick, 700);
    if (!S.reorderTimer) S.reorderTimer = setInterval(function () { if (S.open) reorder('watch'); }, 1200);
    startGeoWatch();
    roStackPush();   /* v900 — 공통 LIFO 스택에 «ro» 1겹 (뒤로가기 역순 복귀) */
  }
  function closeInternal() {
    if (!S.open) return;
    if (S.fs) closeFs(true);
    if (splitActive()) stopSplit();
    S.open = false; S.closes++;
    S.cctvHidden = false;
    clearInterval(S.healthTimer); S.healthTimer = 0;
    clearInterval(S.retryTimer); S.retryTimer = 0;
    clearInterval(S.reorderTimer); S.reorderTimer = 0;
    stopGeoWatch();
    teardownAttempt(); S.attempt = null; S.cur = null;
    S.phase = 'idle'; paintPhase();
    clearTimeout(S.fbTimer);
    showFb(false);
    var root = id('rk872Root'); if (root) root.hidden = true;
    document.documentElement.classList.remove('rk872-on');
    try { rvPinStop(); } catch (ePS) {}
  }
  function close(fromPop) {
    if (!S.open) return;
    /* v900 — 코드·UI 로 직접 닫을 때(기본)만 스택 겹을 정리한다. onRoPop/goBack 는 이미 정리됨 */
    if (fromPop !== 'back' && fromPop !== true) roStackRemove();
    closeInternal();
  }

  /* ── 13. 검증 API ──────────────────────────────────────────────────────── */
  function state() {
    var root = id('rk872Root'), top = id('rk872Top'), mini = id('rk872Mini'), pill = id('rk872Pill'), fs = id('rk872Fs'), v = id('rk872Vid');
    var T = window.__talk || {};
    var wc = null;
    try { wc = document.querySelector('#pfDeck .tr-pf-card[data-pf="' + WIP_KEY + '"]'); } catch (e0) {}
    return {
      version: VERSION, open: S.open, opens: S.opens, closes: S.closes, phase: S.phase, fs: S.fs,
      heading: curHeading(), pos: curPos(), orderIds: S.orderIds.slice(), items: S.items.length,
      cur: S.cur ? { id: S.cur.id, name: S.cur.name, distKm: S.cur.distKm, cat: S.cur.cat, catLabel: S.cur.catLabel, srcKind: S.cur.srcKind, kind: S.cur.kind, stream: shortSrc(S.cur.stream), bearing: S.cur.bearing } : null,
      attempt: S.attempt ? { id: S.attempt.it.id, name: S.attempt.it.name, needsHold: S.attempt.needsHold, kind: S.attempt.kind, aliveSince: S.attempt.aliveSince, deadSince: S.attempt.deadSince } : null,
      fetch: { count: S.fetchCount, loading: S.fetching, err: S.fetchErr, http: S.http, lastUrl: shortSrc(S.lastUrl || '') },
      counters: clone(S.counters), retries: S.retries, manualRetries: S.manualRetries, pillTaps: S.pillTaps, miniTaps: S.miniTaps,
      nav: S.nav, href: navHref(S.nav), dest: dest(), blocked: destBlocked(dest()), web: webHref(S.nav), lastNavTry: S.lastNavTry || null, lastNavBlocked: S.lastNavBlocked || null,
      forwardFallback: S.forwardFallback || 0, forwardFallbackUsed: !!S.forwardFallbackUsed, orderCount: S.orderIds.length,
      lastTransition: S.lastTransition ? clone(S.lastTransition) : null, lastFail: S.lastFail ? clone(S.lastFail) : null,
      lastAttach: S.lastAttach ? clone(S.lastAttach) : null,
      pre: S.pre ? { id: S.pre.it.id, name: S.pre.it.name, alive: preAlive(), startedAt: S.pre.startedAt, readyState: S.pre.el ? S.pre.el.readyState : 0, kind: S.pre.kind, isImg: !!S.pre.isImg } : null,
      preCount: S.preCount, preWins: S.preWins, lastPre: S.lastPre ? clone(S.lastPre) : null,
      mini: { shown: !!(mini && !mini.hidden), rect: rectOf(mini), anim: mini ? getComputedStyle(mini).animationName : '', srcKind: mini ? (mini.getAttribute('data-src-kind') || '') : '', split: !!(mini && mini.classList.contains('is-split')) },
      split: { on: splitActive(), switches: S.splitSwitches || 0, rect: rectOf(id('rk872Split')),
        a: (S.split && S.split.a) ? { id: S.split.a.id, name: S.split.a.name, cat: S.split.a.cat, catLabel: S.split.a.catLabel, distKm: S.split.a.distKm, stream: shortSrc(S.split.a.stream) } : null,
        b: (S.split && S.split.b) ? { id: S.split.b.id, name: S.split.b.name, cat: S.split.b.cat, catLabel: S.split.b.catLabel, distKm: S.split.b.distKm, stream: shortSrc(S.split.b.stream) } : null },
      pill: { shown: !!(pill && !pill.hidden), rect: rectOf(pill), text: clean(pill ? pill.textContent : ''), wait: !!(pill && pill.classList.contains('is-wait')) },
      video: v ? { ready: v.readyState, paused: v.paused, t: Math.round((v.currentTime || 0) * 100) / 100, w: v.videoWidth, h: v.videoHeight, err: !!v.error, src: shortSrc(v.currentSrc || v.src || '') } : null,
      fsEl: fs ? { hidden: fs.hidden } : null,
      rootHidden: root ? root.hidden : null,
      cctvHidden: !!S.cctvHidden,
      layers: layersNow(),
      lastGlitch: S.lastGlitch ? clone(S.lastGlitch) : null,
      stack: (function () { var st = rkStackArr(); return st ? st.map(function (x) { return x.key; }) : null; })(),
      top: top ? { h: Math.round(top.getBoundingClientRect().height), disp: getComputedStyle(top).display } : null,
      stage: rectOf(id('rk872Stage')),
      toast: (function () { var t = id('rk872Toast'); return t ? { hidden: t.hidden, text: clean(t.textContent) } : null; })(),
      fb: (function () { var a = id('rk872Fb'); return a ? { hidden: a.hidden, href: a.getAttribute('href') } : null; })(),
      fbMore: (function () { var m = id('rk872FbMore'); if (!m) return null; return { hidden: m.hidden,
          tmap: (function () { var x = id('rk872FbTmap'); return x ? { hidden: x.hidden, href: x.getAttribute('href') } : null; })(),
          kakao: (function () { var x = id('rk872FbKakao'); return x ? x.getAttribute('href') : null; })(),
          naver: (function () { var x = id('rk872FbNaver'); return x ? x.getAttribute('href') : null; })(),
          google: (function () { var x = id('rk872FbGoogle'); return x ? x.getAttribute('href') : null; })() }; })(),
      tmapDirect: tmapDirectHref(dest()),
      navGoHref: (function () { var a = id('rk872NavGo'); return a ? a.getAttribute('href') : ''; })(),
      widget: (function () {
        try {
          var c = wc;
          return { added: !!c, inOrder: (T.PF_DECK_ORDER || []).indexOf(WIP_KEY), inVis: (T.PF_VISIBLE_ORDER || []).indexOf(WIP_KEY), centered: !!(c && c.classList.contains('is-c')), rect: rectOf(c), dots: document.querySelectorAll('#pfDots i').length, visOrder: (T.PF_VISIBLE_ORDER || []).slice() };
        } catch (e2) { return { added: false }; }
      })(),
      mapTiles: S.mapTiles || 0, attachCount: S.attachCount
    };
  }

  /* ── 14. 시작 ───────────────────────────────────────────────────────────── */
  function init() {
    loadNav();
    try { document.addEventListener('click', onDocClickCapture, true); } catch (e0) {}
    ensureWidget();
    setTimeout(ensureWidget, 350);
    setTimeout(ensureWidget, 1100);
    setInterval(function () { if (!S.widget.added) ensureWidget(); }, 900);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rk872 = {
    version: VERSION, WIP_KEY: WIP_KEY, HYST: HYST, FIRST_HYST: FIRST_HYST, FWD_DEG: FWD_DEG, NAV_KEY: NAV_KEY, NAV_DEFS: NAV_DEFS,
    pinState: rvPinState, pinNext: function () { RP.taps++; rvPinVibrate(); return rvPinNext(true); },
    open: open, close: close, goBack: goBack, frameGlitch: frameGlitch, ensureWidget: ensureWidget, buildDom: buildDom,
    renderMap: renderMap,   /* v892 118b — 무대 크기 변할 때 지도 타일 재그리기 (rk-v891-roadview-118.js 가 Remize 후 호출) */
    openFs: openFs, closeFs: closeFs,
    selectNav: selectNav, navHref: navHref, webHref: webHref, webHrefFor: webHrefFor, tmapDirectHref: tmapDirectHref, showFb: showFb,
    refresh: function (why) { reorder('force'); renderMap(); if (S.open && !S.attempt && S.phase !== 'mini') { if (S.items.length) { var c = nextCandidate(); if (c) attach(c, S.phase === 'pill'); } else fetchCandidates(why || 'refresh'); } return state(); },
    retry: function () { pillClick(); return state(); },
    simulateFetch: function () { fetchCandidates('api'); },
    setMotion: function (m) {
      m = m || {};
      if (m.lat != null && m.lng != null && isFinite(Number(m.lat)) && isFinite(Number(m.lng))) S.posOverride = { lat: Number(m.lat), lng: Number(m.lng), name: String(m.name || '') };
      if ('heading' in m) S.headingOverride = (m.heading == null ? null : Number(m.heading));
      if (m.dest) S.destOverride = { name: String(m.dest.name || '도착지'), lat: Number(m.dest.lat), lng: Number(m.dest.lng) };
      if (m.clearDest) S.destOverride = null;
      if (S.open) { reorder('force'); renderMap(); updateDest(); }
      return state();
    },
    order: function (items, pos, heading) {
      var list = (items || []).map(function (it, i) {
        return { id: String(it.id || ('c' + i)), name: it.name || '', lat: Number(it.lat), lng: Number(it.lng), distKm: it.distKm, road: it.road || '', kind: it.kind || 'mp4', stream: it.stream || 'x' };
      });
      return orderIdsOf(list, { lat: Number(pos.lat), lng: Number(pos.lng) }, (heading === undefined ? null : heading));
    },
    state: state
  };
})();
