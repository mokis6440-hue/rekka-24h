/*! rk-v873-driver-photos.js — 79번 기사용 4단계 사진 수집 · 전체 상황실(관리자) 연동 모듈 [로컬 미리보기 전용 — 커밋·배포 금지]
   ──────────────────────────────────────────────────────────────────────────────
   · 관리자(admin) + 전체 상황실(control) 모드에서만 동작한다. 그 밖의 모드에서는
     관리자 막대(#rk873AdminBar)·패널(#rk873Panel)을 숨기고 openPanel/openLb/createLink 를 거부한다.
   · 1층 접수 카드마다 [기사용 링크 만들기(복사)] · [원본 라이드 URL 보관(비공개)] · [사진 4단계 보기] 버튼을 붙인다.
       - 기사용 링크: driver-photos.html?t=DEMO<접수번호> (로컬 모의 토큰) — 클립보드 복사 + 기록 생성
       - 원본 라이드 URL: 별도 비공개 키(rk873_dp_private_v1)에만 보관 · 패널에서만 확인·복사·열기
       - 사진 4단계 보기: ①→②→③→④ 사진 그리드 + 출발→도착 km(차이) + 고화질 확대 라이트박스(1x·2x·3x·핀치·좌우 넘김)
   · 로컬 모의 저장소: localStorage(rk873_dp_store_v1 — 기사용 레코드만) + BroadcastChannel('rk873_dp')
     → driver-photos.html 탭과 2탭 실시간 동기화. (실서버에서는 Worker API 로 대체 — summary_v873.md 설계 메모)
   · 뒤로가기 LIFO: 라이트박스 → 패널 → 전체 상황실 (history.pushState/popstate + Esc)
   검증 API: window.__rk873 = { version, state(), openPanel(id), closePanel(), openLb(step,idx), closeLb(),
              zoom(k), lbNav(d), createLink(id), setErp(id,url), erpOf(id), store(), priv(), reveal(b) }
   ────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk873 && window.__rk873.version === '873') return;

  var VERSION = '873';
  var H = document.documentElement;
  var API = String(window.RK44_API_BASE || 'https://rekka-ai-proxy.mokis6440.workers.dev').replace(/\/+$/, '');
  var SKEY = 'rk873_dp_store_v1';
  var PKEY = 'rk873_dp_private_v1';
  var BCH = 'rk873_dp';
  var DPAGE = 'driver-photos.html';
  var ADMIN_PIN = '4984';
  var LIVE = (location.protocol === 'https:');
  var API_ON = LIVE;   /* v873c — 실서버(LIVE https)는 Worker API /api/driver-photos, 로컬(http)은 localStorage 모의 */
  var TICK_MS = 150;
  var SVG_BACK = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M14.6 5.2 7.8 12l6.8 6.8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"></path></svg>';
  var STEPS = [
    { n: 1, key: 's1', num: '①', title: '출발 계기판' },
    { n: 2, key: 's2', num: '②', title: '현장 도착' },
    { n: 3, key: 's3', num: '③', title: '작업 중' },
    { n: 4, key: 's4', num: '④', title: '하차 완료' }
  ];

  var S = {
    built: false, gate: false, ticks: 0,
    panelOpen: false, lbOpen: false, erpOpen: false,
    curId: '', curToken: '', panelSig: '',
    zoom: 1, panX: 0, panY: 0, lbList: [], lbIdx: 0, lbStep: 0, lbMode: '',
    certSaves: 0, lastCertFile: '',
    erpRevealed: false, erpId: '',
    links: 0, lastLink: null, lastCopied: '', copiedCount: 0,
    erpSaves: 0, panelOpens: 0, lbOpens: 0, zoomClicks: 0, denied: 0,
    dispCache: null, dispAt: 0, dispBusy: false, dispErr: '',
    dpList: {}, dpListAt: 0, dpBusy: false, dpDetail: null, dpDetailAt: 0, dpDetailId: '', dpDetailBusy: false,
    suppressPop: false, moList: null, moPending: false,
    bc: null, toastTimer: 0, lastToast: '', errors: []
  };

  /* ── 작은 도구 ─────────────────────────────────────────────────────────── */
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function now() { return Date.now(); }
  function fmt(n) {
    if (n === null || n === undefined || !isFinite(n)) return '—';
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function numOrNull(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = Number(v);
    return isFinite(n) && n >= 0 ? Math.floor(n) : null;
  }
  function err(e) { if (S.errors.length < 12) S.errors.push(String((e && e.message) || e)); }

  /* ── 로컬 모의 저장소 (기사용) · 비공개 칸 (관리자 전용 — 다른 키) ────────── */
  function readStore() {
    try {
      var j = JSON.parse(localStorage.getItem(SKEY) || 'null');
      if (j && j.records && typeof j.records === 'object') return j;
    } catch (e) {}
    return { v: 1, records: {} };
  }
  function writeStore(st) {
    try { st.v = 1; st.updated = now(); localStorage.setItem(SKEY, JSON.stringify(st)); }
    catch (e) { err(e); }
  }
  function readPriv() {
    try {
      var j = JSON.parse(localStorage.getItem(PKEY) || 'null');
      if (j && typeof j === 'object') { j.tokens = j.tokens || {}; j.erp = j.erp || {}; return j; }
    } catch (e) {}
    return { v: 1, tokens: {}, erp: {} };
  }
  function writePriv(pv) {
    try { pv.v = 1; localStorage.setItem(PKEY, JSON.stringify(pv)); } catch (e) { err(e); }
  }
  function bcPost(token, kind) {
    try { if (S.bc) S.bc.postMessage({ t: BCH, token: token || '', kind: kind || 'admin', at: now() }); } catch (e) {}
  }

  /* 허용 항목만 (사진 data 포함) */
  function pickPhotoArr(a, max, pre) {
    var out = [];
    a = Array.isArray(a) ? a : [];
    for (var i = 0; i < a.length && out.length < max; i++) {
      var p = a[i] || {};
      var th = String(p.thumb || ''), fu = String(p.data || p.thumb || '');
      if (!th && !fu) continue;
      out.push({ id: String(p.id || ((pre || 'p') + i)), at: Number(p.at) || 0, w: Number(p.w) || 0, h: Number(p.h) || 0, thumb: th || fu, data: fu || th });
    }
    return out;
  }
  var NOTES_ADMIN = [
    ['rear', '후방견인'], ['national', '국도견인'],
    ['lower', '하체작업'], ['air', '에어공급'], ['chamber', '챔버해제'], ['axleshaft', '액슬샤프트탈착'], ['subetc', '기타', 'subetc', ''],
    ['cancel', '현장도착후취소'], ['wait', '장거리대기'], ['detour', '진입불가/우회'],
    ['camp', '적재물캠프하차'], ['via', '경유지추가'], ['drop', '하차지변경'], ['overload', '과적'], ['load12', '적재 12톤 이상'],
    ['crane', '구난장비(크레인/윈치)', 'crane', '대'], ['people', '추가 인력', 'people', '명'], ['tool', '특수 공구'],
    ['battery', '배터리 교체', 'battery', ''], ['tire', '타이어 교체', 'tire', '']
  ];
  var EXTRAS_ADMIN = { cargo: '일반카고', wing: '윙바디', top: '탑차', reefer: '냉동/냉장', dump: '덤프', tank: '탱크로리', etc: '특수/기타' };
  var NP_ADMIN = { weather: '폭우·폭설(악천후)', night: '야간·어두움', camfail: '카메라 고장·배터리', danger: '위험 구간·안전상' };
  function pickNoteVals(v) {
    var out = { crane: '', people: '', battery: '', tire: '', subetc: '' };
    if (v && typeof v === 'object') {
      ['crane', 'people', 'battery', 'tire', 'subetc'].forEach(function (k) {
        var s = String(v[k] == null ? '' : v[k]);
        out[k] = (k === 'crane' || k === 'people') ? s.replace(/[^0-9]/g, '').slice(0, 4) : s.slice(0, 24);
      });
    }
    return out;
  }
  function wText(w) { return String(Math.round(Number(w) * 10) / 10); }
  function extraLabelOf(rec) {
    if (!rec || !rec.extraKey) return '';
    if (rec.extraKey === 'etc') { var e = clean(rec.extraEtc); return e ? ('특수/기타 · ' + e) : '특수/기타'; }
    return EXTRAS_ADMIN[rec.extraKey] || '';
  }
  function cargoWeightLabelOf(rec) {
    if (!rec || !rec.cargo) return '';
    if (rec.cargo === 'none') return '적재 없음';
    return (rec.cargoWeight !== null && rec.cargoWeight !== undefined) ? ('적재 ' + wText(rec.cargoWeight) + 't') : '적재 미기재';
  }
  function specLineOf(rec) {
    return '차량 ' + (tonLabelOf(rec) || '미기재') + ' · 특장 ' + (extraLabelOf(rec) || '미기재') + ' · ' + (cargoWeightLabelOf(rec) || '적재 미기재');
  }
  function noPhotoLineOf(rec) {
    if (!rec || !rec.noPhoto) return '';
    var lb = NP_ADMIN[rec.noPhotoReason] || '사유 미선택';
    var s0 = '촬영 불가(' + lb + ') — 현장 담당자 서명 확인';
    var m = clean(rec.noPhotoMemo);
    return m ? (s0 + ' · ' + m) : s0;
  }
  function tonLabelOf(rec) {
    if (!rec || !rec.tonKey) return '';
    if (rec.tonKey === 'etc') { var e = clean(rec.tonEtc); return e ? ('기타 · ' + e) : '기타'; }
    return rec.tonKey;
  }
  function cargoLabelOf(rec) {
    if (!rec || !rec.cargo) return '';
    if (rec.cargo === 'none') return '없음';
    var m = clean(rec.cargoMemo);
    return m ? ('있음 · ' + m) : '있음';
  }
  function noteTextOf(rec) {
    var out = [];
    if (!rec) return '';
    (rec.notes || []).forEach(function (k) {
      for (var i = 0; i < NOTES_ADMIN.length; i++) {
        if (NOTES_ADMIN[i][0] !== k) continue;
        var lb = NOTES_ADMIN[i][1];
        if (NOTES_ADMIN[i][2]) {
          var v = clean(rec.noteVals && rec.noteVals[NOTES_ADMIN[i][2]]);
          if (v) lb = lb + ' ' + v + (NOTES_ADMIN[i][3] || '');
        }
        out.push(lb);
      }
    });
    var e = clean(rec.noteEtc);
    if (e) out.push(e);
    return out.join(' · ');
  }
  function pickRec(r) {
    if (!r || typeof r !== 'object') return null;
    var out = {
      token: String(r.token || ''), no: String(r.no || ''), car: String(r.car || ''), addr: String(r.addr || ''),
      lat: Number(r.lat) || 0, lng: Number(r.lng) || 0,
      kmStart: numOrNull(r.kmStart), kmEnd: numOrNull(r.kmEnd),
      submitted: !!r.submitted, submittedAt: Number(r.submittedAt) || 0, updatedAt: Number(r.updatedAt) || 0,
      photos: { s1: [], s2: [], s3: [], s4: [] },
      tonKey: String(r.tonKey || ''), tonEtc: String(r.tonEtc || ''),
      extraKey: String(r.extraKey || ''), extraEtc: String(r.extraEtc || ''),
      cargo: String(r.cargo || ''), cargoWeight: (r.cargoWeight === null || r.cargoWeight === undefined) ? null : Number(r.cargoWeight), cargoMemo: String(r.cargoMemo || ''),
      cargoPhotos: pickPhotoArr(r.cargoPhotos, 2, 'c'),
      notes: Array.isArray(r.notes) ? r.notes.slice(0, 24) : [],
      noteEtc: String(r.noteEtc || ''), noteVals: pickNoteVals(r.noteVals),
      load12Auto: !!r.load12Auto,
      meterBroken: !!r.meterBroken, tripKm: numOrNull(r.tripKm), viaKm: numOrNull(r.viaKm), destKm: numOrNull(r.destKm),
      noPhoto: !!r.noPhoto, noPhotoReason: String(r.noPhotoReason || ''), noPhotoMemo: String(r.noPhotoMemo || ''),
      signName: String(r.signName || ''), sign: String(r.sign || ''), signed: !!(r.signed || r.sign), signAt: Number(r.signAt) || 0,
      weather: String(r.weather || ''), whenText: String(r.whenText || ''),
      cert: (r.cert && r.cert.data) ? { data: String(r.cert.data), w: Number(r.cert.w) || 0, h: Number(r.cert.h) || 0, at: Number(r.cert.at) || 0 } : null
    };
    ['s1', 's2', 's3', 's4'].forEach(function (k) { out.photos[k] = pickPhotoArr(r.photos && r.photos[k], 3, 'p' + k); });
    return out;
  }
  function getCurRec() {
    if (API_ON) {
      if (S.dpDetail && String(S.dpDetail.id) === String(S.curId)) return recFromAdmin(S.dpDetail);
      return null;
    }
    if (!S.curToken) return null;
    var st = readStore();
    if (!Object.prototype.hasOwnProperty.call(st.records, S.curToken)) return null;
    var r = pickRec(st.records[S.curToken]);
    if (r) r.token = S.curToken;
    return r;
  }
  function recStats(rec) {
    if (!rec) return { prog: 0, counts: { s1: 0, s2: 0, s3: 0, s4: 0 }, total: 0, diff: null, neg: false, done: [false, false, false, false], kS: null, kE: null, broken: false, trip: null, via: null, dest: null, distDest: null, cargoCount: 0, hasSign: false, hasCert: false };
    var p = rec.photos || {};
    var c = { s1: (p.s1 || []).length, s2: (p.s2 || []).length, s3: (p.s3 || []).length, s4: (p.s4 || []).length };
    var kS = numOrNull(rec.kmStart), kE = numOrNull(rec.kmEnd);
    var broken = !!rec.meterBroken;
    var trip = numOrNull(rec.tripKm), via = numOrNull(rec.viaKm), dest = numOrNull(rec.destKm);
    var d = (!broken && kS !== null && kE !== null) ? (kE - kS) : null;
    var np = !!rec.noPhoto;
    var done1 = broken ? (trip !== null) : (c.s1 > 0 && kS !== null);
    var done4 = broken ? (c.s4 > 0 && dest !== null) : (c.s4 > 0 && kE !== null && (kS === null || kE >= kS));
    var done = [done1, c.s2 > 0, c.s3 > 0, done4];
    if (np) {
      done = [broken ? (trip !== null) : (kS !== null), true, true, broken ? (dest !== null) : (kE !== null && (kS === null || kE >= kS))];
    }
    var n = 0; for (var i = 0; i < 4; i++) if (done[i]) n++;
    return { prog: n, counts: c, total: c.s1 + c.s2 + c.s3 + c.s4, diff: d, neg: (!broken && d !== null && d < 0), done: done, kS: kS, kE: kE,
      broken: broken, trip: trip, via: via, dest: dest, distDest: broken ? dest : d,
      cargoCount: (rec.cargoPhotos || []).length, hasSign: !!(rec.sign || rec.signed),
      hasCert: !!(rec.cert && rec.cert.data) };
  }
  function tokenOf(idv) { return ('DEMO' + String(idv || '').replace(/[^0-9A-Za-z]/g, '').toUpperCase()).slice(0, 24); }
  function idOfToken(tok) { return /^DEMO/.test(String(tok || '')) ? String(tok).slice(4) : ''; }

  /* ── v873c — 실서버 Worker API 어댑터 (LIVE https) ───────────────────────── */
  function apiAdmin(method, path, body) {
    var key = ADMIN_PIN;
    try { key = localStorage.getItem('rk_admin_key_v1') || ADMIN_PIN; } catch (e) {}
    var opt = { method: method, cache: 'no-store', headers: { 'X-Rekka-Key': key } };
    if (body !== undefined) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
    return fetch(API + '/api/driver-photos/' + path, opt).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, json: j }; });
    });
  }
  function refreshDpList() {
    if (!API_ON || S.dpBusy || !gate()) return Promise.resolve();
    S.dpBusy = true;
    return apiAdmin('GET', 'admin/list').then(function (r) {
      if (r.status === 200 && r.json && r.json.ok && Array.isArray(r.json.items)) {
        var m = {};
        r.json.items.forEach(function (it) { if (it && it.id) m[String(it.id)] = it; });
        S.dpList = m; S.dpListAt = now();
      }
    }).catch(function () {}).then(function () { S.dpBusy = false; });
  }
  function fetchDetail(idv) {
    if (!API_ON || !idv) return Promise.resolve(null);
    if (S.dpDetailBusy) return Promise.resolve(S.dpDetail);
    S.dpDetailBusy = true;
    return apiAdmin('GET', 'admin/' + encodeURIComponent(idv)).then(function (r) {
      if (r.status === 200 && r.json && r.json.ok) {
        S.dpDetail = r.json; S.dpDetailAt = now(); S.dpDetailId = String(idv);
        return r.json;
      }
      return null;
    }).catch(function () { return null; }).then(function (j) { S.dpDetailBusy = false; return j; });
  }
  function recFromAdmin(j) {
    if (!j) return null;
    function mp(p) { return { id: p.id, at: p.at || 0, w: p.w || 0, h: p.h || 0, thumb: p.thumbUrl, data: p.fullUrl }; }
    var rec = {
      token: String(j.token || ''), no: String(j.id || j.no || ''), car: String(j.car || ''), addr: String(j.addr || ''),
      lat: Number(j.lat) || 0, lng: Number(j.lng) || 0,
      kmStart: numOrNull(j.kmStart), kmEnd: numOrNull(j.kmEnd),
      submitted: !!j.submitted, submittedAt: Number(j.submittedAt) || 0, updatedAt: Number(j.updatedAt) || 0,
      photos: { s1: [], s2: [], s3: [], s4: [] },
      tonKey: String(j.tonKey || ''), tonEtc: String(j.tonEtc || ''),
      extraKey: String(j.extraKey || ''), extraEtc: String(j.extraEtc || ''),
      cargo: String(j.cargo || ''), cargoWeight: (j.cargoWeight === null || j.cargoWeight === undefined) ? null : Number(j.cargoWeight), cargoMemo: String(j.cargoMemo || ''),
      cargoPhotos: (j.cargoPhotos || []).map(mp),
      notes: Array.isArray(j.notes) ? j.notes.slice(0, 24) : [],
      noteEtc: String(j.noteEtc || ''), noteVals: j.noteVals || {},
      load12Auto: !!j.load12Auto,
      meterBroken: !!j.meterBroken, tripKm: numOrNull(j.tripKm), viaKm: numOrNull(j.viaKm), destKm: numOrNull(j.destKm),
      noPhoto: !!j.noPhoto, noPhotoReason: String(j.noPhotoReason || ''), noPhotoMemo: String(j.noPhotoMemo || ''),
      signName: String(j.signName || ''), sign: j.signed ? String(j.signUrl || '') : '', signed: !!j.signed, signAt: Number(j.signAt) || 0,
      weather: String(j.weather || ''), whenText: String(j.whenText || ''),
      cert: j.cert ? { data: String(j.cert.url || ''), w: Number(j.cert.w) || 0, h: Number(j.cert.h) || 0, at: Number(j.cert.at) || 0 } : null,
      erpUrl: String(j.erpUrl || ''), erpSaved: !!j.erpSaved
    };
    ['s1', 's2', 's3', 's4'].forEach(function (k) { rec.photos[k] = ((j.photos && j.photos[k]) || []).map(mp); });
    return rec;
  }
  function renderPanelLoading() {
    if (id('rk873PanelNo')) id('rk873PanelNo').textContent = '#' + S.curId;
    if (id('rk873PanelProg')) id('rk873PanelProg').textContent = '…';
    if (id('rk873PanelBadges')) id('rk873PanelBadges').innerHTML = '<span class="rk873-badge">불러오는 중…</span>';
    if (id('rk873PanelGrid')) id('rk873PanelGrid').innerHTML = '';
    ['rk873CertOpen', 'rk873CertZoom', 'rk873CertSave'].forEach(function (bid) { var b = id(bid); if (b) b.disabled = true; });
  }

  /* ── 관리자 + 전체 상황실 게이트 ─────────────────────────────────────────── */
  function st866() { try { return (window.__rk866 && window.__rk866.state) ? window.__rk866.state() : null; } catch (e) { return null; } }
  function gate() {
    try {
      var s = st866(); if (!s) return false;
      if (!s.admin) return false;
      if (s.mode !== 'control') return false;
      if (!s.control || !s.control.open) return false;
      if (!id('rk870Root')) return false;
      return true;
    } catch (e) { return false; }
  }

  /* ── 접수 상세 (차량번호·좌표) — 기존 66번 목록 API 읽기 전용 ─────────────── */
  function refreshDispatch(cb) {
    if (S.dispBusy) { if (cb) cb(); return Promise.resolve(); }
    S.dispBusy = true;
    var key = ADMIN_PIN;
    try { key = localStorage.getItem('rk_admin_key_v1') || ADMIN_PIN; } catch (e) {}
    return fetch(API + '/api/dispatch/list?limit=100', { headers: { 'X-Rekka-Key': key }, cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.ok && Array.isArray(j.items)) { S.dispCache = j.items; S.dispAt = now(); S.dispErr = ''; }
        else { S.dispErr = (j && j.error) || 'list_error'; }
      })
      .catch(function (e) { S.dispErr = String((e && e.message) || e); })
      .then(function () { S.dispBusy = false; if (cb) cb(); });
  }
  function ensureDispatch() {
    if (S.dispCache && (now() - S.dispAt) < 8000) return Promise.resolve();
    return refreshDispatch();
  }
  function detailOf(idv) {
    var arr = S.dispCache || [];
    for (var i = 0; i < arr.length; i++) if (arr[i] && String(arr[i].id) === String(idv)) return arr[i];
    return null;
  }
  function domCardInfo(idv) {
    var out = { addr: '', sym: '' };
    var cards = qa('#rk870List1 .rk870-card[data-rk870-id]');
    for (var i = 0; i < cards.length; i++) {
      if (String(cards[i].getAttribute('data-rk870-id')) !== String(idv)) continue;
      var a = cards[i].querySelector('.rk870-addr');
      var s = cards[i].querySelector('.rk870-sym-tx');
      out.addr = a ? clean(a.textContent).replace(/^📍\s*/, '') : '';
      out.sym = s ? clean(s.textContent) : '';
      break;
    }
    return out;
  }

  /* ── 기록 만들기 / 링크 / 비공개 주소 ───────────────────────────────────── */
  function ensureRecord(idv) {
    idv = String(idv || '');
    var st = readStore(); var pv = readPriv();
    var tok = pv.tokens[idv] || tokenOf(idv);
    var det = detailOf(idv) || {};
    var card = domCardInfo(idv);
    var rec = st.records[tok];
    if (!rec) {
      rec = {
        token: tok, no: idv,
        car: clean(det.car || '') || '차량번호 미확인',
        addr: clean(det.addr_ko || '') || card.addr || '현장 주소 확인 중',
        lat: Number(det.lat) || 0, lng: Number(det.lng) || 0,
        symptom: clean(det.symptom || card.sym || ''),
        photos: { s1: [], s2: [], s3: [], s4: [] }, kmStart: null, kmEnd: null,
        tonKey: '', tonEtc: '', cargo: '', cargoMemo: '', cargoPhotos: [], notes: [], noteEtc: '',
        noteVals: { crane: '', people: '', battery: '', tire: '' }, meterBroken: false, tripKm: null, viaKm: null, destKm: null,
        signName: '', sign: '', weather: '', whenText: '', cert: null,
        submitted: false, submittedAt: 0, createdAt: now(), updatedAt: now()
      };
      st.records[tok] = rec; writeStore(st); bcPost(tok, 'created');
    } else {
      var ch = false;
      if (det.car && rec.car === '차량번호 미확인') { rec.car = clean(det.car); ch = true; }
      if (det.addr_ko && (!rec.addr || rec.addr === '현장 주소 확인 중')) { rec.addr = clean(det.addr_ko); ch = true; }
      if ((!rec.lat || !rec.lng) && (det.lat || det.lng)) { rec.lat = Number(det.lat) || 0; rec.lng = Number(det.lng) || 0; ch = true; }
      if (ch) { rec.updatedAt = now(); st.records[tok] = rec; writeStore(st); bcPost(tok, 'updated'); }
    }
    return rec;
  }
  function copyText(txt) {
    S.lastCopied = String(txt || ''); S.copiedCount++;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).catch(function () {}); return true; }
    } catch (e) {}
    try {
      var ta = document.createElement('textarea'); ta.value = txt;
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    } catch (e2) {}
    return true;
  }
  function createLink(idv) {
    if (!gate()) { S.denied++; return Promise.resolve(null); }
    idv = String(idv || '');
    if (!idv) return Promise.resolve(null);
    return ensureDispatch().then(function () {
      if (!gate()) { S.denied++; return null; }
      if (API_ON) {
        var det0 = detailOf(idv) || {};
        var card0 = domCardInfo(idv);
        return apiAdmin('POST', 'create', { id: idv, car: clean(det0.car || ''), addr: clean(det0.addr_ko || '') || card0.addr || '', lat: Number(det0.lat) || 0, lng: Number(det0.lng) || 0, symptom: clean(det0.symptom || card0.sym || '') })
          .then(function (r) {
            if (r.status !== 200 || !r.json || !r.json.token) { toast('기사용 링크를 만들지 못했어요'); return null; }
            var token = r.json.token;
            var url = '';
            try { url = new URL(DPAGE + '?t=' + encodeURIComponent(token), location.href).href; } catch (e) { url = DPAGE + '?t=' + token; }
            copyText(url);
            S.links++; S.lastLink = { id: idv, token: token, url: url, at: now() };
            if (!S.dpList[idv]) S.dpList[idv] = { id: idv, token: token, prog: 0, submitted: false, hasCert: false, erpSaved: false, updatedAt: now() };
            else S.dpList[idv].token = token;
            toast('기사용 링크 복사됨 · ' + token);
            S.panelSig = ''; decorate(true); updateAdminCount();
            if (S.panelOpen && String(S.curId) === idv) fetchDetail(idv).then(function () { renderPanel(true); });
            refreshDpList();
            return { token: token, url: url };
          }).catch(function () { toast('기사용 링크를 만들지 못했어요'); return null; });
      }
      var rec = ensureRecord(idv);
      var pv = readPriv(); pv.tokens[idv] = rec.token; writePriv(pv);
      var url = '';
      try { url = new URL(DPAGE + '?t=' + encodeURIComponent(rec.token), location.href).href; }
      catch (e) { url = DPAGE + '?t=' + rec.token; }
      copyText(url);
      S.links++;
      S.lastLink = { id: idv, token: rec.token, url: url, at: now() };
      toast('기사용 링크 복사됨 · ' + rec.token);
      S.panelSig = '';
      decorate(true);
      if (S.panelOpen && String(S.curId) === idv) renderPanel(true);
      updateAdminCount();
      return { token: rec.token, url: url };
    });
  }
  function erpOf(idv) {
    if (API_ON) return (S.dpDetail && String(S.dpDetail.id) === String(idv)) ? String(S.dpDetail.erpUrl || '') : '';
    var pv = readPriv(); return (pv.erp && pv.erp[String(idv)]) || '';
  }
  function setErp(idv, url) {
    if (!gate()) { S.denied++; return false; }
    idv = String(idv || '');
    url = clean(url);
    if (!idv || !url) return false;
    if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
    try { new URL(url); } catch (e) { return false; }
    if (API_ON) {
      apiAdmin('POST', 'admin/' + encodeURIComponent(idv) + '/erp', { url: url }).then(function (r) {
        if (r.status === 200 && r.json && r.json.erpSaved) {
          S.erpSaves++;
          if (!S.dpList[idv]) S.dpList[idv] = { id: idv, prog: 0, submitted: false, hasCert: false };
          S.dpList[idv].erpSaved = true;
          S.panelSig = ''; decorate(true); refreshDpList();
          if (S.panelOpen && String(S.curId) === idv) fetchDetail(idv).then(function () { renderPanel(true); });
        } else if (r.status === 404) {
          var det = detailOf(idv) || {}; var card = domCardInfo(idv);
          apiAdmin('POST', 'create', { id: idv, car: clean(det.car || ''), addr: clean(det.addr_ko || '') || card.addr || '', lat: Number(det.lat) || 0, lng: Number(det.lng) || 0, symptom: clean(det.symptom || card.sym || ''), erpUrl: url }).then(function (r2) {
            if (r2.status === 200 && r2.json && r2.json.token) {
              S.erpSaves++;
              S.dpList[idv] = Object.assign(S.dpList[idv] || { id: idv, prog: 0, submitted: false, hasCert: false }, { token: r2.json.token, erpSaved: true, updatedAt: now() });
              S.panelSig = ''; decorate(true); refreshDpList();
              if (S.panelOpen && String(S.curId) === idv) fetchDetail(idv).then(function () { renderPanel(true); });
              toast('비공개 보관 완료 · 접수 #' + idv);
            } else toast('주소를 보관하지 못했어요');
          });
        } else toast('주소를 보관하지 못했어요');
      }).catch(function () { toast('주소를 보관하지 못했어요'); });
      return true;
    }
    var pv = readPriv(); pv.erp[idv] = url; writePriv(pv);
    S.erpSaves++;
    S.panelSig = '';
    decorate(true);
    if (S.panelOpen && String(S.curId) === idv) renderPanel(true);
    return true;
  }
  function maskUrl(u) {
    try {
      var x = new URL(u);
      var segs = x.pathname.split('/').filter(Boolean);
      var last = segs.pop() || '';
      return x.protocol + '//' + x.host + (segs.length ? '/••••' : '') + (last ? '/' + last : '');
    } catch (e) { return '••••••'; }
  }

  /* ── 알림 토스트 ──────────────────────────────────────────────────────── */
  function toast(msg) {
    S.lastToast = String(msg || '');
    var t = id('rk873Toast'); if (!t) return;
    t.textContent = S.lastToast;
    t.classList.add('is-on');
    try { clearTimeout(S.toastTimer); } catch (e) {}
    S.toastTimer = setTimeout(function () { try { t.classList.remove('is-on'); } catch (e2) {} }, 2000);
  }

  /* ── DOM 생성 (관리자 전용 껍데기 — 데이터는 열 때만 채운다) ────────────────── */
  function ensureAdminDom() {
    if (S.built) return;
    S.built = true;

    if (!id('rk873Toast')) {
      var to = document.createElement('div'); to.id = 'rk873Toast'; to.className = 'rk873-toast';
      to.setAttribute('role', 'status'); to.setAttribute('aria-live', 'assertive');
      document.body.appendChild(to);
    }

    if (!id('rk873Panel')) {
      var p = document.createElement('div');
      p.id = 'rk873Panel'; p.className = 'rk873-panel'; p.hidden = true;
      p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true'); p.setAttribute('aria-label', '기사 사진 4단계 보기');
      p.innerHTML = ''
        + '<header class="rk873-ptop">'
        + '  <button type="button" class="rk873-pback" id="rk873PanelBack" aria-label="뒤로 — 전체 상황실">' + SVG_BACK + '</button>'
        + '  <b class="rk873-ptitle">사진 4단계</b>'
        + '  <span class="rk873-pno" id="rk873PanelNo">#—</span>'
        + '  <span class="rk873-pprog" id="rk873PanelProg">0/4</span>'
        + '</header>'
        + '<div class="rk873-pbody" id="rk873PanelBody">'
        + '  <div class="rk873-pinfo"><span class="rk873-pcar" id="rk873PanelCar">—</span><span class="rk873-paddr" id="rk873PanelAddr">—</span></div>'
        + '  <div class="rk873-pkm" id="rk873PanelKm"></div>'
        + '  <div class="rk873-pbadges" id="rk873PanelBadges"></div>'
        + '  <section class="rk873-certsec" id="rk873CertSec">'
        + '    <div class="rk873-certsechead"><span>📄 자동 확인서</span><span class="rk873-certtag" id="rk873CertState">생성 전</span></div>'
        + '    <button type="button" class="rk873-certview" id="rk873CertPrev" aria-label="자동 확인서 크게 보기" disabled><img id="rk873CertThumb" alt="현장 출동·인수 확인서" hidden><span id="rk873CertEmpty">제출 전 — 4단계 제출 시 확인서가 자동 생성됩니다</span></button>'
        + '    <div class="rk873-certbtns">'
        + '      <button type="button" class="rk873-certbtn is-main" id="rk873CertOpen" disabled>📄 자동 확인서 보기</button>'
        + '      <button type="button" class="rk873-certbtn" id="rk873CertZoom" disabled>🔍 확대</button>'
        + '      <button type="button" class="rk873-certbtn" id="rk873CertSave" disabled>💾 저장(PNG)</button>'
        + '    </div>'
        + '  </section>'
        + '  <section class="rk873-priv" id="rk873Priv">'
        + '    <div class="rk873-privhead"><span>🔒 비공개 · 원본 라이드 URL</span><span class="rk873-privtag">관리자만</span></div>'
        + '    <div class="rk873-privval" id="rk873PrivVal">—</div>'
        + '    <div class="rk873-privbtns" id="rk873PrivBtns">'
        + '      <button type="button" class="rk873-privbtn" id="rk873PrivReveal">👁 확인</button>'
        + '      <button type="button" class="rk873-privbtn" id="rk873PrivCopy">📋 복사</button>'
        + '      <a class="rk873-privbtn is-open is-off" id="rk873PrivOpen" target="_blank" rel="noopener noreferrer">↗ 열기</a>'
        + '    </div>'
        + '    <p class="rk873-privnote">기사 화면·기사용 데이터에는 이 주소가 0% 표시됩니다.</p>'
        + '  </section>'
        + '  <div class="rk873-pgrid" id="rk873PanelGrid"></div>'
        + '</div>'
        + '<footer class="rk873-pfoot"><button type="button" class="rk873-pfootback" id="rk873PanelClose">← 뒤로</button></footer>';
      document.body.appendChild(p);
    }

    if (!id('rk873Lb')) {
      var lb = document.createElement('div');
      lb.id = 'rk873Lb'; lb.className = 'rk873-lb'; lb.hidden = true;
      lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', '고화질 확대');
      lb.innerHTML = ''
        + '<header class="rk873-lbtop">'
        + '  <span class="rk873-lbcap" id="rk873LbCap">—</span>'
        + '  <span class="rk873-lbsrc" id="rk873Lbsrc">—</span>'
        + '  <button type="button" class="rk873-lbclose" id="rk873LbX" aria-label="확대 닫기">✕</button>'
        + '</header>'
        + '<div class="rk873-lbstage" id="rk873LbStage"><span class="rk873-lbzoomtx" id="rk873LbZoomTx">1x</span><img class="rk873-lbimg" id="rk873LbImg" alt="확대 사진" draggable="false"></div>'
        + '<div class="rk873-lbctrl">'
        + '  <button type="button" class="rk873-lbbtn is-nav" id="rk873LbPrev" aria-label="이전 사진">‹</button>'
        + '  <button type="button" class="rk873-lbbtn" data-rk873-zoom="1" aria-label="1배 확대">1x</button>'
        + '  <button type="button" class="rk873-lbbtn" data-rk873-zoom="2" aria-label="2배 확대">2x</button>'
        + '  <button type="button" class="rk873-lbbtn" data-rk873-zoom="3" aria-label="3배 확대">3x</button>'
        + '  <button type="button" class="rk873-lbbtn is-nav" id="rk873LbNext" aria-label="다음 사진">›</button>'
        + '</div>';
      document.body.appendChild(lb);
      bindLbStage();
    }

    if (!id('rk873ErpModal')) {
      var em = document.createElement('div'); em.id = 'rk873ErpModal'; em.className = 'rk873-ermodal'; em.hidden = true;
      em.innerHTML = ''
        + '<div class="rk873-erbackdrop" data-rk873-er="cancel"></div>'
        + '<div class="rk873-ersheet" role="dialog" aria-modal="true" aria-label="원본 라이드 URL 비공개 보관">'
        + '  <b class="rk873-ertitle">🔒 원본 라이드 URL 보관(비공개)</b>'
        + '  <p class="rk873-erdesc" id="rk873ErpFor">관리자만 볼 수 있어요</p>'
        + '  <input type="url" id="rk873ErpInput" class="rk873-erinput" placeholder="https://ridewithu.com/..." autocomplete="off" spellcheck="false">'
        + '  <div class="rk873-erbtns">'
        + '    <button type="button" class="rk873-erbtn is-cancel" data-rk873-er="cancel">취소</button>'
        + '    <button type="button" class="rk873-erbtn is-save" id="rk873ErpSave">보관</button>'
        + '  </div>'
        + '  <p class="rk873-ernote">기사 화면·기사용 데이터에는 전달되지 않아요.</p>'
        + '</div>';
      document.body.appendChild(em);
    }

    document.addEventListener('click', onDocClick, true);
    window.addEventListener('popstate', onPop);
    document.addEventListener('keydown', onKey);
    try {
      S.bc = new BroadcastChannel(BCH);
      S.bc.onmessage = function (ev) { var d = ev.data || {}; if (d && d.t === BCH) onStoreChanged(d); };
    } catch (eB) { S.bc = null; }
    try { window.addEventListener('storage', function (ev) { if (ev.key === SKEY || ev.key === PKEY || ev.key === null) onStoreChanged({}); }); } catch (eS) {}
  }

  function ensureAdminBar() {
    if (id('rk873AdminBar')) return;
    var layer1 = id('rk870Layer1'); if (!layer1) return;
    var bar = document.createElement('div'); bar.id = 'rk873AdminBar'; bar.className = 'rk873-adminbar';
    bar.innerHTML = '<button type="button" id="rk873AdminBtn" class="rk873-adminbtn" aria-label="기사 사진 4단계 보기 — 최근 배차">📷 기사 사진 4단계 보기 <em id="rk873AdminCnt">0건</em></button>';
    var sum = id('rk870Summary');
    if (sum && sum.parentNode === layer1) layer1.insertBefore(bar, sum.nextSibling);
    else layer1.appendChild(bar);
  }

  function attachListObserver() {
    var list = id('rk870List1'); if (!list || !window.MutationObserver) return;
    try {
      S.moList = new MutationObserver(function () {
        if (S.moPending) return;
        S.moPending = true;
        setTimeout(function () { S.moPending = false; try { if (gate()) decorate(true); } catch (e) {} }, 0);
      });
      S.moList.observe(list, { childList: true });
    } catch (e) {}
  }
  function detachListObserver() {
    try { if (S.moList) { S.moList.disconnect(); S.moList = null; } } catch (e) {}
  }

  function updateAdminCount() {
    var el = id('rk873AdminCnt'); if (!el) return;
    var total = 0, doneN = 0, i;
    if (API_ON) {
      var ks = Object.keys(S.dpList || {});
      total = ks.length;
      for (i = 0; i < ks.length; i++) if (S.dpList[ks[i]] && S.dpList[ks[i]].submitted) doneN++;
    } else {
      var st = readStore();
      var keys = Object.keys(st.records || {});
      total = keys.length;
      for (i = 0; i < keys.length; i++) if (st.records[keys[i]] && st.records[keys[i]].submitted) doneN++;
    }
    var tx = total + '건' + (doneN ? ' · 완료 ' + doneN : '');
    if (el.textContent !== tx) el.textContent = tx;
  }

  function decorate(force) {
    if (!gate()) return;
    var box = id('rk870List1'); if (!box) return;
    var cards = qa('.rk870-card[data-rk870-id]', box);
    if (!cards.length) return;
    var st = API_ON ? null : readStore(); var pv = API_ON ? null : readPriv();
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var idv = String(card.getAttribute('data-rk870-id') || ''); if (!idv) continue;
      var acts = card.querySelector('.rk873-cardacts');
      if (!acts) {
        acts = document.createElement('div'); acts.className = 'rk873-cardacts'; acts.setAttribute('data-rk873-for', idv);
        acts.innerHTML = ''
          + '<button type="button" class="rk873-cbtn" data-rk873-act="link" data-rk873-id="' + esc(idv) + '" aria-label="접수 ' + esc(idv) + ' 기사용 링크 만들기 복사"><span>🔗 기사용 링크 만들기(복사)</span><em data-rk873-el="link">발급 전</em></button>'
          + '<button type="button" class="rk873-cbtn" data-rk873-act="erp" data-rk873-id="' + esc(idv) + '" aria-label="접수 ' + esc(idv) + ' 원본 라이드 URL 보관 비공개"><span>🔒 원본 라이드 URL 보관(비공개)</span><em data-rk873-el="erp">미보관</em></button>'
          + '<button type="button" class="rk873-cbtn is-view" data-rk873-act="view" data-rk873-id="' + esc(idv) + '" aria-label="접수 ' + esc(idv) + ' 사진 4단계 보기"><span>📷 사진 4단계 보기</span><em data-rk873-el="view">0/4</em></button>';
        card.appendChild(acts);
      }
      var tok = '', rec = null, stt = null, erpHas = false;
      if (API_ON) {
        var it = (S.dpList && S.dpList[idv]) || null;
        tok = it ? (it.token || '') : '';
        rec = it ? { submitted: !!it.submitted } : null;
        stt = { prog: it ? (it.prog || 0) : 0 };
        erpHas = !!(it && it.erpSaved);
      } else {
        tok = (pv.tokens && pv.tokens[idv]) || '';
        rec = tok ? st.records[tok] : null;
        stt = recStats(rec);
        erpHas = !!(pv.erp && pv.erp[idv]);
      }
      var linkEm = acts.querySelector('[data-rk873-el="link"]');
      var erpEm = acts.querySelector('[data-rk873-el="erp"]');
      var viewEm = acts.querySelector('[data-rk873-el="view"]');
      if (linkEm) { var lt = rec ? ('✓ ' + tok) : '발급 전'; if (linkEm.textContent !== lt) linkEm.textContent = lt; }
      if (erpEm) { var et = erpHas ? '보관됨' : '미보관'; if (erpEm.textContent !== et) erpEm.textContent = et; }
      if (viewEm) { var vt = rec ? (stt.prog + '/4' + (rec.submitted ? ' 완료' : '')) : '0/4'; if (viewEm.textContent !== vt) viewEm.textContent = vt; }
      var linkB = acts.querySelector('[data-rk873-act="link"]');
      var erpB = acts.querySelector('[data-rk873-act="erp"]');
      if (linkB) linkB.classList.toggle('is-on', !!rec);
      if (erpB) erpB.classList.toggle('is-on', erpHas);
    }
  }

  /* ── 패널 ─────────────────────────────────────────────────────────────── */
  function renderPanel(force) {
    if (!S.panelOpen) return;
    var rec = getCurRec(); if (!rec) return;
    var st = recStats(rec);
    var erp = erpOf(S.curId);
    var sig = [rec.updatedAt, rec.submitted ? 1 : 0, rec.kmStart, rec.kmEnd, st.counts.s1, st.counts.s2, st.counts.s3, st.counts.s4, S.erpRevealed ? 1 : 0, erp, rec.car, rec.addr,
      rec.tonKey, rec.tonEtc, rec.extraKey, rec.extraEtc, rec.cargo, rec.cargoWeight, rec.cargoMemo, st.cargoCount, (rec.notes || []).join(','), rec.noteEtc,
      (rec.noteVals ? rec.noteVals.crane + rec.noteVals.people + rec.noteVals.battery + rec.noteVals.tire + (rec.noteVals.subetc || '') : ''),
      rec.meterBroken ? 1 : 0, rec.tripKm, rec.viaKm, rec.destKm, rec.noPhoto ? 1 : 0, rec.noPhotoReason, rec.noPhotoMemo,
      rec.signName, rec.sign ? rec.sign.length : 0, rec.signed ? 1 : 0,
      rec.cert && rec.cert.data ? rec.cert.data : '', rec.whenText, rec.weather].join('|');
    if (!force && sig === S.panelSig) return;
    S.panelSig = sig;

    if (id('rk873PanelNo')) id('rk873PanelNo').textContent = '#' + rec.no;
    var pg = id('rk873PanelProg');
    if (pg) {
      pg.textContent = rec.submitted ? '4/4 완료' : (st.prog + '/4');
      pg.classList.toggle('is-done', !!rec.submitted);
    }
    if (id('rk873PanelCar')) id('rk873PanelCar').textContent = rec.car || '차량번호 미확인';
    if (id('rk873PanelAddr')) id('rk873PanelAddr').textContent = rec.addr || '현장 주소 확인 중';

    if (id('rk873PanelKm')) {
      if (st.broken) {
        id('rk873PanelKm').innerHTML =
          '<div class="rk873-kmcell"><span>출동거리</span><b id="rk873KmTrip">' + (st.trip !== null ? fmt(st.trip) + ' km' : '—') + '</b></div>'
          + '<div class="rk873-kmcell"><span>경유지 거리</span><b id="rk873KmVia">' + (st.via !== null ? fmt(st.via) + ' km' : '—') + '</b></div>'
          + '<div class="rk873-kmcell is-diff"><span>도착지(견인) 거리</span><b id="rk873KmDest">' + (st.dest !== null ? fmt(st.dest) + ' km' : '—') + '</b></div>';
      } else {
        id('rk873PanelKm').innerHTML =
          '<div class="rk873-kmcell"><span>출발 km</span><b id="rk873KmStart">' + (st.kS !== null ? fmt(st.kS) + ' km' : '—') + '</b></div>'
          + '<div class="rk873-kmarrow" aria-hidden="true">→</div>'
          + '<div class="rk873-kmcell"><span>도착 km</span><b id="rk873KmEnd">' + (st.kE !== null ? fmt(st.kE) + ' km' : '—') + '</b></div>'
          + '<div class="rk873-kmcell is-diff"><span>' + (st.trip !== null || st.via !== null ? '출동 ' + (st.trip !== null ? fmt(st.trip) : '—') + ' · 경유 ' + (st.via !== null ? fmt(st.via) : '—') + ' · ' : '차이 ') + '</span><b id="rk873KmDiff">' + (st.diff !== null ? (st.neg ? '확인 필요' : fmt(st.diff) + ' km') : '—') + '</b></div>';
      }
    }

    if (id('rk873PanelBadges')) {
      var bh = '';
      bh += '<span class="rk873-badge is-spec" id="rk873BadgeSpec">차량 <b>' + esc(tonLabelOf(rec) || '미기재') + '</b> · 특장 <b>' + esc(extraLabelOf(rec) || '미기재') + '</b> · ' + esc(cargoWeightLabelOf(rec) || '적재 미기재') + '</span>';
      bh += '<span class="rk873-badge is-ton" id="rk873BadgeTon">톤수 <b>' + esc(tonLabelOf(rec) || '—') + '</b></span>';
      bh += '<span class="rk873-badge is-cargo" id="rk873BadgeCargo">적재물 <b>' + esc(cargoLabelOf(rec) || '—') + '</b>' + (rec.cargo === 'yes' && rec.cargoWeight !== null && rec.cargoWeight !== undefined ? ' <b>· ' + esc(wText(rec.cargoWeight)) + 't</b>' : '') + (st.cargoCount ? ' <b>· 사진 ' + st.cargoCount + '장</b>' : '') + '</span>';
      bh += '<span class="rk873-badge is-note" id="rk873BadgeNote">특이사항 <b>' + esc(noteTextOf(rec) || '없음') + '</b></span>';
      if (rec.noPhoto) bh += '<span class="rk873-badge is-np" id="rk873BadgeNoPhoto">' + esc(noPhotoLineOf(rec)) + '</span>';
      if (st.broken) bh += '<span class="rk873-badge is-brk" id="rk873BadgeBrk">계기판 고장 — 수기/내비 거리 기재</span>';
      bh += '<span class="rk873-badge is-dist" id="rk873BadgeDist">출동 <b>' + (st.trip !== null ? fmt(st.trip) : '—') + '</b> · 경유 <b>' + (st.via !== null ? fmt(st.via) : '—') + '</b> · 도착지(견인) <b>' + (st.distDest !== null ? fmt(st.distDest) : '—') + '</b> km</span>';
      bh += '<span class="rk873-badge is-when" id="rk873BadgeWhen">' + esc((rec.whenText || '제출 전') + (rec.weather ? ' · ' + rec.weather : '')) + '</span>';
      id('rk873PanelBadges').innerHTML = bh;
    }

    var cert = (rec.cert && rec.cert.data) ? rec.cert : null;
    var cs = id('rk873CertSec');
    if (cs) cs.classList.toggle('is-ready', !!cert);
    var cth = id('rk873CertThumb'), cemp = id('rk873CertEmpty'), cprev = id('rk873CertPrev');
    if (cth) {
      if (cert) { if (cth.getAttribute('src') !== cert.data) cth.setAttribute('src', cert.data); cth.hidden = false; }
      else { cth.hidden = true; cth.removeAttribute('src'); }
    }
    if (cemp) cemp.hidden = !!cert;
    if (cprev) cprev.disabled = !cert;
    ['rk873CertOpen', 'rk873CertZoom', 'rk873CertSave'].forEach(function (bid) { var b = id(bid); if (b) b.disabled = !cert; });
    var cst = id('rk873CertState');
    if (cst) cst.textContent = cert ? ('생성 완료 · ' + cert.w + '×' + cert.h) : '생성 전';

    if (id('rk873PanelGrid')) {
      var grid = '';
      for (var i = 0; i < STEPS.length; i++) {
        var sp = STEPS[i];
        var arr = rec.photos[sp.key] || [];
        var done = st.done[sp.n - 1];
        grid += '<section class="rk873-gstep" data-step="' + sp.n + '" data-done="' + (done ? '1' : '0') + '">'
          + '<div class="rk873-ghead"><span class="rk873-gnum" aria-hidden="true">' + sp.num + '</span><h3 class="rk873-gtitle">' + esc(sp.title) + '</h3><span class="rk873-gcnt">' + arr.length + '장</span></div>'
          + '<div class="rk873-gthumbs">' + (arr.length ? arr.map(function (p, k) {
            return '<button type="button" class="rk873-gthumb" data-rk873-lb-step="' + sp.n + '" data-rk873-lb-idx="' + k + '" aria-label="' + esc(sp.title) + ' 사진 ' + (k + 1) + ' 고화질 확대">'
              + '<img src="' + esc(p.thumb) + '" alt="' + esc(sp.title) + ' 사진 ' + (k + 1) + '" draggable="false"></button>';
          }).join('') : '<div class="rk873-gempty">아직 사진이 없어요</div>')
          + '</div></section>';
      }
      id('rk873PanelGrid').innerHTML = grid;
    }

    var val = id('rk873PrivVal');
    var rev = id('rk873PrivReveal');
    var cp = id('rk873PrivCopy');
    var op = id('rk873PrivOpen');
    if (val) {
      if (erp) {
        val.textContent = S.erpRevealed ? erp : maskUrl(erp);
        val.classList.toggle('is-masked', !S.erpRevealed);
        val.classList.remove('is-empty');
      } else {
        val.textContent = '아직 보관된 주소가 없어요';
        val.classList.add('is-empty'); val.classList.remove('is-masked');
      }
    }
    if (rev) rev.textContent = (erp && S.erpRevealed) ? '🙈 숨기기' : '👁 확인';
    if (cp) cp.classList.toggle('is-off', !erp);
    if (op) { op.classList.toggle('is-off', !erp); if (erp) op.setAttribute('href', erp); else op.removeAttribute('href'); }
  }

  function openPanel(idOrToken) {
    if (!gate()) { S.denied++; return false; }
    var key = String(idOrToken == null ? '' : idOrToken).replace(/^#/, '');
    if (!key) return false;
    if (API_ON) {
      var idv = key, it = (S.dpList && S.dpList[key]) || null;
      if (!it) {
        Object.keys(S.dpList || {}).forEach(function (k) { if (S.dpList[k] && S.dpList[k].token === key) { idv = k; it = S.dpList[k]; } });
      }
      if (S.lbOpen) closeLb(true);
      var wasOpenA = S.panelOpen;
      S.curId = String(idv); S.curToken = it ? String(it.token || '') : '';
      S.panelOpen = true; S.panelSig = ''; S.erpRevealed = false; S.panelOpens++;
      S.dpDetail = null; S.dpDetailId = '';
      var pa = id('rk873Panel'); if (pa) pa.hidden = false;
      renderPanelLoading();
      fetchDetail(idv).then(function (j) { if (j && S.panelOpen) { S.curToken = String(j.token || S.curToken); renderPanel(true); } });
      if (!wasOpenA) { try { history.pushState({ rk873: 'panel', id: S.curId }, ''); } catch (e) {} }
      return true;
    }
    var st = readStore(); var tok = '';
    if (st.records[key]) tok = key;
    else if (st.records[key.toUpperCase()]) tok = key.toUpperCase();
    else {
      var pv = readPriv();
      tok = (pv.tokens && pv.tokens[key]) || tokenOf(key);
      if (!st.records[tok]) { ensureRecord(key); st = readStore(); }
      if (!st.records[tok]) return false;
    }
    if (S.lbOpen) closeLb(true);
    var wasOpen = S.panelOpen;
    S.curToken = tok;
    var raw = st.records[tok] || {};
    S.curId = String(raw.no || idOfToken(tok) || key);
    S.panelOpen = true; S.panelSig = ''; S.erpRevealed = false;
    S.panelOpens++;
    var p = id('rk873Panel'); if (p) p.hidden = false;
    renderPanel(true);
    if (!wasOpen) { try { history.pushState({ rk873: 'panel', id: S.curId }, ''); } catch (e) {} }
    return true;
  }
  function closePanel(fromPop) {
    if (S.lbOpen) closeLb(true);
    if (S.erpOpen) closeErp();
    if (!S.panelOpen) return false;
    S.panelOpen = false; S.panelSig = '';
    var p = id('rk873Panel'); if (p) p.hidden = true;
    if (!fromPop) {
      try { if (history.state && history.state.rk873 === 'panel') { S.suppressPop = true; history.back(); } } catch (e) {}
    }
    return true;
  }

  /* ── 고화질 확대 라이트박스 ──────────────────────────────────────────────── */
  function allPhotos(rec) {
    var out = [];
    if (!rec) return out;
    for (var i = 0; i < STEPS.length; i++) {
      var sp = STEPS[i];
      var arr = rec.photos[sp.key] || [];
      for (var k = 0; k < arr.length; k++) out.push({ step: sp.n, num: sp.num, title: sp.title, idx: k, total: arr.length, photo: arr[k] });
    }
    return out;
  }
  function openLb(stepN, idx) {
    if (!gate() || !S.panelOpen) { S.denied++; return false; }
    var rec = getCurRec(); if (!rec) return false;
    var list = allPhotos(rec);
    var pos = -1;
    for (var i = 0; i < list.length; i++) {
      if (list[i].step === Number(stepN) && list[i].idx === Number(idx)) { pos = i; break; }
    }
    if (pos < 0) return false;
    S.lbList = list; S.lbIdx = pos; S.lbStep = Number(stepN); S.lbMode = 'photo';
    S.lbOpen = true; S.zoom = 1; S.panX = 0; S.panY = 0;
    S.lbOpens++;
    var lb = id('rk873Lb'); if (lb) lb.hidden = false;
    renderLb();
    try { history.pushState({ rk873: 'lb' }, ''); } catch (e) {}
    return true;
  }
  function closeLb(fromPop) {
    if (!S.lbOpen) return false;
    S.lbOpen = false; S.zoom = 1; S.panX = 0; S.panY = 0; S.lbMode = '';
    var lb = id('rk873Lb'); if (lb) lb.hidden = true;
    var img = id('rk873LbImg'); if (img) { try { img.removeAttribute('src'); img.style.transform = ''; } catch (e) {} }
    if (!fromPop) {
      try { if (history.state && history.state.rk873 === 'lb') { S.suppressPop = true; history.back(); } } catch (e2) {}
    }
    return true;
  }
  function renderLb() {
    var cur = S.lbList[S.lbIdx]; if (!cur) return;
    var img = id('rk873LbImg');
    if (img) img.src = cur.photo.data || cur.photo.thumb;
    if (id('rk873LbCap')) id('rk873LbCap').textContent = cur.num + ' ' + cur.title + ' · ' + (cur.idx + 1) + '/' + cur.total;
    if (id('rk873Lbsrc')) id('rk873Lbsrc').textContent = '고화질 ' + (cur.photo.w || '?') + '×' + (cur.photo.h || '?');
    applyZoom();
  }
  function clampPan() {
    var stg = id('rk873LbStage'); if (!stg) return;
    var r = stg.getBoundingClientRect();
    var mx = Math.max(0, (r.width * (S.zoom - 1)) / 2), my = Math.max(0, (r.height * (S.zoom - 1)) / 2);
    S.panX = Math.max(-mx, Math.min(mx, S.panX));
    S.panY = Math.max(-my, Math.min(my, S.panY));
  }
  function applyZoom() {
    var img = id('rk873LbImg'); if (!img) return;
    img.style.transform = 'translate(' + Math.round(S.panX) + 'px,' + Math.round(S.panY) + 'px) scale(' + S.zoom + ')';
    if (id('rk873LbZoomTx')) id('rk873LbZoomTx').textContent = (Math.round(S.zoom * 100) / 100) + 'x';
    qa('#rk873Lb [data-rk873-zoom]').forEach(function (b) {
      b.classList.toggle('is-on', Math.abs(Number(b.getAttribute('data-rk873-zoom')) - S.zoom) < 0.01);
    });
  }
  function setZoom(k) {
    k = Number(k); if (!isFinite(k)) return S.zoom;
    k = Math.max(1, Math.min(3, k));
    S.zoom = k; S.zoomClicks++;
    if (k === 1) { S.panX = 0; S.panY = 0; } else clampPan();
    applyZoom();
    return S.zoom;
  }
  function lbNav(d) {
    if (!S.lbOpen || !S.lbList.length) return S.lbIdx;
    d = Number(d) || 0;
    S.lbIdx = (S.lbIdx + d + S.lbList.length) % S.lbList.length;
    S.zoom = 1; S.panX = 0; S.panY = 0;
    renderLb();
    return S.lbIdx;
  }
  function bindLbStage() {
    var stg = id('rk873LbStage'); if (!stg) return;
    var ptrs = {}; var pinch = null; var drag = null;
    function keys() { return Object.keys(ptrs); }
    stg.addEventListener('pointerdown', function (e) {
      if (!S.lbOpen) return;
      try { stg.setPointerCapture(e.pointerId); } catch (e0) {}
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ks = keys();
      if (ks.length === 2) {
        var a = ptrs[ks[0]], b = ptrs[ks[1]];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: S.zoom };
      } else if (ks.length === 1) {
        drag = { x: e.clientX, y: e.clientY, px: S.panX, py: S.panY };
      }
      try { e.preventDefault(); } catch (e1) {}
    });
    stg.addEventListener('pointermove', function (e) {
      if (!S.lbOpen || !ptrs[e.pointerId]) return;
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ks = keys();
      if (ks.length === 2 && pinch) {
        var a = ptrs[ks[0]], b = ptrs[ks[1]];
        var d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        S.zoom = Math.max(1, Math.min(3, pinch.z * (d / pinch.d)));
        if (S.zoom === 1) { S.panX = 0; S.panY = 0; }
        clampPan(); applyZoom();
      } else if (ks.length === 1 && drag && S.zoom > 1) {
        S.panX = drag.px + (e.clientX - drag.x);
        S.panY = drag.py + (e.clientY - drag.y);
        clampPan(); applyZoom();
      }
      try { e.preventDefault(); } catch (e1) {}
    });
    function up(e) {
      delete ptrs[e.pointerId];
      if (keys().length < 2) pinch = null;
      if (keys().length === 0) drag = null;
    }
    stg.addEventListener('pointerup', up);
    stg.addEventListener('pointercancel', up);
  }

  function openCertLb(zoom) {
    if (!gate() || !S.panelOpen) { S.denied++; return false; }
    var rec = getCurRec(); if (!rec || !rec.cert || !rec.cert.data) return false;
    if (S.lbOpen) closeLb(true);
    S.lbList = [{ step: 0, num: '📄', title: '현장 출동·인수 확인서', idx: 0, total: 1,
      photo: { data: rec.cert.data, thumb: rec.cert.data, w: rec.cert.w, h: rec.cert.h } }];
    S.lbIdx = 0; S.lbStep = 0; S.lbMode = 'cert';
    S.lbOpen = true; S.zoom = 1; S.panX = 0; S.panY = 0;
    S.lbOpens++;
    var lb = id('rk873Lb'); if (lb) lb.hidden = false;
    renderLb();
    if (zoom && Number(zoom) > 1) setZoom(Number(zoom));
    try { history.pushState({ rk873: 'lb' }, ''); } catch (e) {}
    return true;
  }
  function saveCertPng() {
    if (!gate()) { S.denied++; return false; }
    var rec = getCurRec(); if (!rec || !rec.cert || !rec.cert.data) return false;
    var fn = '확인서_' + String(rec.no || '').replace(/[^0-9A-Za-z]/g, '') + '.png';
    if (API_ON) {
      fetch(rec.cert.data, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('dl'); return r.blob(); }).then(function (b) {
        var u = URL.createObjectURL(b);
        var a = document.createElement('a'); a.href = u; a.download = fn;
        a.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
        document.body.appendChild(a); a.click();
        setTimeout(function () { try { a.remove(); URL.revokeObjectURL(u); } catch (e0) {} }, 1500);
        S.certSaves++; S.lastCertFile = fn; toast('확인서 PNG 저장 · ' + fn);
      }).catch(function () { toast('확인서를 저장하지 못했어요'); });
      return true;
    }
    try {
      var a = document.createElement('a');
      a.href = rec.cert.data; a.download = fn;
      a.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.appendChild(a); a.click();
      setTimeout(function () { try { a.remove(); } catch (e0) {} }, 800);
      S.certSaves++; S.lastCertFile = fn;
      toast('확인서 PNG 저장 · ' + fn);
      return true;
    } catch (e) { err(e); return false; }
  }

  /* ── 비공개 주소 보관 시트 ──────────────────────────────────────────────── */
  function openErp(idv) {
    if (!gate()) { S.denied++; return false; }
    S.erpId = String(idv || ''); S.erpOpen = true;
    var m = id('rk873ErpModal'); if (!m) return false;
    if (id('rk873ErpFor')) id('rk873ErpFor').textContent = '접수 #' + S.erpId + ' · 관리자만 볼 수 있어요';
    var inp = id('rk873ErpInput');
    if (inp) { inp.value = erpOf(S.erpId) || ''; }
    m.hidden = false;
    try { if (inp) inp.focus(); } catch (e) {}
    return true;
  }
  function closeErp() {
    S.erpOpen = false;
    var m = id('rk873ErpModal'); if (m) m.hidden = true;
  }
  function saveErpFromModal() {
    var inp = id('rk873ErpInput'); if (!inp) return false;
    var v = clean(inp.value);
    if (!v) { toast('주소를 입력해 주세요'); return false; }
    if (!setErp(S.erpId, v)) { toast('주소를 확인해 주세요'); return false; }
    closeErp();
    toast('비공개 보관 완료 · 접수 #' + S.erpId);
    return true;
  }

  /* ── 이벤트 ──────────────────────────────────────────────────────────────── */
  function onAdminBtn() {
    if (!gate()) { S.denied++; return; }
    if (API_ON) {
      var bestA = null;
      Object.keys(S.dpList || {}).forEach(function (k) { var r = S.dpList[k]; if (!r) return; if (!bestA || (r.updatedAt || 0) > (bestA.updatedAt || 0)) bestA = r; });
      if (bestA) { openPanel(String(bestA.id)); return; }
      var cardsA = qa('#rk870List1 .rk870-card[data-rk870-id]');
      if (cardsA.length) { var idvA = cardsA[0].getAttribute('data-rk870-id'); createLink(idvA).then(function () { if (gate()) openPanel(idvA); }); }
      return;
    }
    var st = readStore(); var best = null;
    for (var k in st.records) {
      var r = st.records[k]; if (!r) continue;
      if (!best || (Number(r.updatedAt) || 0) > (Number(best.updatedAt) || 0)) best = r;
    }
    if (best) { openPanel(best.token); return; }
    var cards = qa('#rk870List1 .rk870-card[data-rk870-id]');
    if (cards.length) {
      var idv = cards[0].getAttribute('data-rk870-id');
      createLink(idv).then(function () { if (gate()) openPanel(idv); });
    }
  }

  function onDocClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk873AdminBtn')) { e.preventDefault(); e.stopPropagation(); onAdminBtn(); return; }
    var ab = t.closest('[data-rk873-act]');
    if (ab) {
      e.preventDefault(); e.stopPropagation();
      if (!gate()) { S.denied++; return; }
      var act = ab.getAttribute('data-rk873-act'), idv = ab.getAttribute('data-rk873-id');
      if (act === 'link') createLink(idv);
      else if (act === 'erp') openErp(idv);
      else if (act === 'view') openPanel(idv);
      return;
    }
    var gb = t.closest('[data-rk873-lb-step]');
    if (gb) {
      e.preventDefault(); e.stopPropagation();
      openLb(gb.getAttribute('data-rk873-lb-step'), gb.getAttribute('data-rk873-lb-idx'));
      return;
    }
    var zb = t.closest('[data-rk873-zoom]');
    if (zb) { e.preventDefault(); e.stopPropagation(); setZoom(Number(zb.getAttribute('data-rk873-zoom'))); return; }
    if (t.closest('#rk873CertOpen') || t.closest('#rk873CertPrev')) {
      e.preventDefault(); e.stopPropagation();
      if (!gate()) { S.denied++; return; }
      openCertLb(1); return;
    }
    if (t.closest('#rk873CertZoom')) {
      e.preventDefault(); e.stopPropagation();
      if (!gate()) { S.denied++; return; }
      openCertLb(2); return;
    }
    if (t.closest('#rk873CertSave')) {
      e.preventDefault(); e.stopPropagation();
      saveCertPng(); return;
    }
    if (t.closest('#rk873LbX')) { e.preventDefault(); e.stopPropagation(); closeLb(); return; }
    if (t.closest('#rk873LbPrev')) { e.preventDefault(); e.stopPropagation(); lbNav(-1); return; }
    if (t.closest('#rk873LbNext')) { e.preventDefault(); e.stopPropagation(); lbNav(1); return; }
    if (t.closest('#rk873PanelBack') || t.closest('#rk873PanelClose')) { e.preventDefault(); e.stopPropagation(); closePanel(); return; }
    if (t.closest('#rk873PrivReveal')) {
      e.preventDefault(); e.stopPropagation();
      if (!gate()) { S.denied++; return; }
      if (!erpOf(S.curId)) return;
      S.erpRevealed = !S.erpRevealed; S.panelSig = ''; renderPanel(true); return;
    }
    if (t.closest('#rk873PrivCopy')) {
      e.preventDefault(); e.stopPropagation();
      if (!gate()) { S.denied++; return; }
      var u = erpOf(S.curId); if (!u) return;
      copyText(u); toast('비공개 주소 복사됨'); return;
    }
    var er = t.closest('[data-rk873-er]');
    if (er) {
      e.preventDefault(); e.stopPropagation();
      if (er.getAttribute('data-rk873-er') === 'save') saveErpFromModal(); else closeErp();
      return;
    }
    if (t.closest('#rk873ErpSave')) { e.preventDefault(); e.stopPropagation(); saveErpFromModal(); return; }
  }

  function onKey(e) {
    try {
      if (e.key === 'Escape') {
        if (S.erpOpen) { closeErp(); e.preventDefault(); return; }
        if (S.lbOpen) { closeLb(); e.preventDefault(); return; }
        if (S.panelOpen) { closePanel(); e.preventDefault(); return; }
      }
      if (S.lbOpen) {
        if (e.key === 'ArrowLeft') { lbNav(-1); e.preventDefault(); }
        else if (e.key === 'ArrowRight') { lbNav(1); e.preventDefault(); }
        else if (e.key === '+' || e.key === '=') { setZoom(Math.min(3, S.zoom + 1)); e.preventDefault(); }
        else if (e.key === '-') { setZoom(Math.max(1, S.zoom - 1)); e.preventDefault(); }
      } else if (S.erpOpen && e.key === 'Enter') {
        var t = e.target;
        if (t && t.id === 'rk873ErpInput') { saveErpFromModal(); e.preventDefault(); }
      }
    } catch (e0) {}
  }

  function onPop(ev) {
    try {
      if (S.suppressPop) { S.suppressPop = false; return; }
      var st = ev && ev.state ? ev.state : null;
      if (S.erpOpen) { closeErp(); }
      if (S.lbOpen && (!st || st.rk873 !== 'lb')) { closeLb(true); return; }
      if (S.panelOpen && (!st || st.rk873 !== 'panel')) { closePanel(true); return; }
    } catch (e) {}
  }

  function onStoreChanged() {
    try {
      if (!gate()) return;
      decorate(true);
      updateAdminCount();
      S.panelSig = '';
      if (S.panelOpen) renderPanel(true);
    } catch (e) { err(e); }
  }

  /* ── 주기 틱 ─────────────────────────────────────────────────────────────── */
  function onGateOn() {
    ensureAdminBar();
    var bar = id('rk873AdminBar'); if (bar) bar.style.display = '';
    if (!S.moList) attachListObserver();
    refreshDispatch();
    if (API_ON) refreshDpList();
  }
  function onGateOff() {
    var bar = id('rk873AdminBar'); if (bar) bar.style.display = 'none';
    detachListObserver();
    if (S.lbOpen) closeLb(true);
    if (S.panelOpen) closePanel(true);
    if (S.erpOpen) closeErp();
    try { if (history.state && history.state.rk873) { S.suppressPop = true; history.back(); } } catch (e) {}
  }
  function tick() {
    S.ticks++;
    try {
      var g = gate();
      if (g !== S.gate) {
        S.gate = g;
        if (g) onGateOn(); else onGateOff();
      }
      if (g) {
        ensureAdminBar();
        if (!S.moList) attachListObserver();
        if (now() - S.dispAt > 8000 && !S.dispBusy) refreshDispatch();
        if (API_ON) {
          if (now() - S.dpListAt > 3000 && !S.dpBusy) refreshDpList();
          if (S.panelOpen && S.dpDetailId === String(S.curId) && now() - S.dpDetailAt > 1200 && !S.dpDetailBusy) {
            fetchDetail(S.curId).then(function (j) { if (j && S.panelOpen) renderPanel(false); });
          }
        }
        decorate(false);
        updateAdminCount();
        if (S.panelOpen) renderPanel(false);
      }
    } catch (e) { err(e); }
  }

  /* ── 검증 API ────────────────────────────────────────────────────────────── */
  function state() {
    var rec = S.curToken ? getCurRec() : null;
    var st = recStats(rec);
    var erp = S.curId ? erpOf(S.curId) : '';
    var p = id('rk873Panel'), lb = id('rk873Lb'), bar = id('rk873AdminBar');
    var s8 = st866();
    return {
      ver: VERSION, ticks: S.ticks, gate: gate(),
      admin: !!(s8 && s8.admin), mode: s8 ? s8.mode : '',
      panelOpen: S.panelOpen, lbOpen: S.lbOpen, erpOpen: S.erpOpen,
      panelHidden: p ? p.hidden : null, lbHidden: lb ? lb.hidden : null,
      barDisplay: bar ? getComputedStyle(bar).display : 'absent',
      barExists: !!bar, adminBtnExists: !!id('rk873AdminBtn'),
      cards: qa('#rk870List1 .rk873-cardacts').length,
      curId: S.curId, curToken: S.curToken,
      prog: st.prog, submitted: rec ? !!rec.submitted : false, submittedAt: rec ? rec.submittedAt : 0,
      kmStart: st.kS, kmEnd: st.kE, kmDiff: st.diff, neg: st.neg,
      counts: st.counts, totalPhotos: st.total,
      erpSaved: !!erp, erpRevealed: S.erpRevealed,
      erpShown: clean(id('rk873PrivVal') ? id('rk873PrivVal').textContent : ''),
      erpCopyShown: (id('rk873PrivOpen') && id('rk873PrivOpen').getAttribute('href')) || '',
      zoom: Math.round(S.zoom * 100) / 100, lbMode: S.lbMode,
      ton: rec ? (rec.tonKey || '') : '', tonLabel: rec ? tonLabelOf(rec) : '',
      extra: rec ? (rec.extraKey || '') : '', extraLabel: rec ? extraLabelOf(rec) : '', extraEtc: rec ? (rec.extraEtc || '') : '',
      cargo: rec ? (rec.cargo || '') : '', cargoWeight: rec ? rec.cargoWeight : null, cargoMemo: rec ? rec.cargoMemo : '', cargoLabel: rec ? cargoLabelOf(rec) : '',
      cargoWeightLabel: rec ? cargoWeightLabelOf(rec) : '', specLine: rec ? specLineOf(rec) : '',
      noPhoto: rec ? !!rec.noPhoto : false, noPhotoReason: rec ? (rec.noPhotoReason || '') : '', noPhotoMemo: rec ? (rec.noPhotoMemo || '') : '',
      noPhotoLine: rec ? noPhotoLineOf(rec) : '',
      cargoCount: st.cargoCount, notes: rec ? (rec.notes || []).slice() : [], noteText: rec ? noteTextOf(rec) : '', noteEtc: rec ? rec.noteEtc : '',
      meterBroken: rec ? !!rec.meterBroken : false, tripKm: rec ? rec.tripKm : null, viaKm: rec ? rec.viaKm : null, destKm: rec ? rec.destKm : null, distDest: st.distDest,
      signName: rec ? rec.signName : '', signLen: rec && rec.sign ? rec.sign.length : 0, hasSign: st.hasSign,
      certReady: st.hasCert, certW: rec && rec.cert ? rec.cert.w : 0, certH: rec && rec.cert ? rec.cert.h : 0, certSrc: rec && rec.cert ? String(rec.cert.data || '') : '', certLen: rec && rec.cert ? String(rec.cert.data).length : 0,
      whenText: rec ? rec.whenText : '', weather: rec ? rec.weather : '',
      certSaves: S.certSaves, lastCertFile: S.lastCertFile,
      panelBadges: qa('#rk873PanelBadges .rk873-badge').map(function (b) { return clean(b.textContent); }),
      certStateText: clean(id('rk873CertState') ? id('rk873CertState').textContent : ''),
      certThumbLen: (function () { var i = id('rk873CertThumb'); return i && i.getAttribute('src') ? String(i.getAttribute('src')).length : 0; })(),
      certThumbHidden: (function () { var i = id('rk873CertThumb'); return i ? !!i.hidden : null; })(),
      certBtns: qa('.rk873-certbtn').map(function (b) { return { id: b.id, dis: !!b.disabled, h: Math.round(b.getBoundingClientRect().height), t: clean(b.textContent) }; }),
      lbIdx: S.lbIdx, lbStep: S.lbOpen && S.lbList[S.lbIdx] ? S.lbList[S.lbIdx].step : 0,
      lbCap: clean(id('rk873LbCap') ? id('rk873LbCap').textContent : ''),
      lbImgLen: (function () { var i = id('rk873LbImg'); return i && i.src ? String(i.src).length : 0; })(),
      lbImgTransform: (function () { var i = id('rk873LbImg'); return i ? (i.style.transform || '') : ''; })(),
      panelProg: clean(id('rk873PanelProg') ? id('rk873PanelProg').textContent : ''),
      panelKmStart: clean(id('rk873KmStart') ? id('rk873KmStart').textContent : ''),
      panelKmEnd: clean(id('rk873KmEnd') ? id('rk873KmEnd').textContent : ''),
      panelKmDiff: clean(id('rk873KmDiff') ? id('rk873KmDiff').textContent : ''),
      gthumbs: qa('#rk873PanelGrid .rk873-gthumb').length,
      gsteps: qa('#rk873PanelGrid .rk873-gstep').map(function (s) {
        return { step: s.getAttribute('data-step'), done: s.getAttribute('data-done'), n: s.querySelectorAll('.rk873-gthumb').length };
      }),
      links: S.links, lastLink: S.lastLink, lastCopied: S.lastCopied, copiedCount: S.copiedCount,
      erpSaves: S.erpSaves, panelOpens: S.panelOpens, lbOpens: S.lbOpens, zoomClicks: S.zoomClicks,
      denied: S.denied, dispCount: (S.dispCache || []).length, dispErr: S.dispErr,
      apiOn: API_ON, dpCount: Object.keys(S.dpList || {}).length, dpList: S.dpList,
      toast: clean(id('rk873Toast') ? id('rk873Toast').textContent : ''),
      storeCount: API_ON ? Object.keys(S.dpList || {}).length : Object.keys((readStore().records) || {}).length,
      errors: S.errors.slice(0, 8)
    };
  }

  function boot() {
    ensureAdminDom();
    tick();
    try { setInterval(tick, TICK_MS); } catch (e0) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.__rk873 = {
    version: VERSION,
    state: state,
    openPanel: function (idOrToken) { return openPanel(idOrToken); },
    closePanel: function () { return closePanel(false); },
    openLb: function (step, idx) { return openLb(step, idx); },
    closeLb: function () { return closeLb(false); },
    zoom: function (k) { return setZoom(k); },
    lbNav: function (d) { return lbNav(d); },
    createLink: function (idv) { return createLink(idv); },
    setErp: function (idv, url) { return setErp(idv, url); },
    erpOf: erpOf,
    store: readStore,
    priv: readPriv,
    reveal: function (on) { S.erpRevealed = !!on; S.panelSig = ''; renderPanel(true); return S.erpRevealed; },
    refreshDispatch: refreshDispatch,
    refreshDpList: refreshDpList,
    fetchDetail: fetchDetail,
    decorate: function () { decorate(true); return true; }
  };
})();
