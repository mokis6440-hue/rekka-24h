/*! rk-v907-dispatch.js — 108·109번 : 양방향 실시간 + 거짓 표시 0% + 밝은 전체 상황실 + 기사 화면
 *  [로컬 v907 워크트리 · 실서버 배포 전]  새 파일 독립 추가(기존 파일 수정 0 · talk.html 2줄만 추가)
 *  ──────────────────────────────────────────────────────────────────────────
 *  108 ① 거짓 상태 0% — 서버 status=ASSIGNED 전엔 «기사 배정됨·출발 대기»·가짜 기사 핀·점선 0
 *        · 고객 접수 완료(rk67 4단계)·실시간 관제(3/3)가 2초마다 GET /api/dispatch/item?id= 로
 *          진짜 상태를 조회 → NEW «접수 완료 · 기사 배정 대기 중» / ASSIGNED 실제 기사 이름·연락처 / DONE «출동 완료»
 *        · 로컬 모의 자동 배정(dvAssignDriver 900ms 타이머 «김기사») 차단
 *  108 ② 양방향 실시간 — 관리자 전역 폴링(상황실 미오픈 때도) → 딩동·음성·알림 권한 UI·Web Notification
 *        · 홈/상황실 아이콘 미확인 NEW 빨간 배지 · 알림 클릭 시 ?control=1&id=번호 직행
 *        · 솔라피 문자 알림은 «고정 IP 확보 전» 준비 자리·토글만(발송 0)
 *  108 ③ 바로출동 UX — 지도 30% : 접수 카드 70% · 지도 터치 → 하단 한 줄 칩 «▲ 접수 계속하기» + 지도 100%
 *        · 현위치 둥근 버튼 제거 → 한 손가락 톡 = 내 위치 복귀 / 두 손가락 핀치 = 자유 확대·축소(기존)
 *        · 상단 < 중복 제거 · 옛 #dvSheet 비침 0 · 뒤로 = LIFO 홈
 *  109 ① 밝은 화이트·블루 100dvh · 상단 가로 1줄 탭(우측 1/2/3 세로 띠 제거)
 *      ② 일반 접수 바로 표시 + ▸ 라이드 / ▸ 금룡종합물류 / ▸ 삼성화재 한 줄 접이 바 기본 접힘
 *      ③ 카드 3줄(증상·지역 / 시각·번호 / 전화·배정·완료) + ▸ 기사용 링크·원본 URL / ▸ 사진 4단계 / ▸ 추가 설정 접힘
 *      ④ [배정] → 기사 선택 시트(정회원 우선) → ① 서버 배정·앱 알림 + ② 문자·카톡 링크 복사 동시 제공
 *      ⑤ 배정 후 [출동 끝내기]·[배정 취소] · 고객 📍 주소 탭 → 지도 핀 + [티맵 길안내]
 *      ⑥ 기사님 화면 — 실제 Leaflet 지도 + [티맵 길안내]·[고객 전화]·[사진 4단계]·[출동 끝내기]
 *      ⑦ 3분할 — PC: 고객 지도 | 배정·상태 | 기사 위치·사진 (폰: 상단 1줄 탭 전환)
 *  검증 API: window.__rk907 = { v, state(), openControl(id), openDriver(), refresh(), customer() }
 *  ────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk907 && window.__rk907.v === '907') return;
  var V = '907';
  var API = String(window.RK44_API_BASE || 'https://rekka-ai-proxy.mokis6440.workers.dev');
  var PIN = '4984';
  var TEL = '1599-4984';
  var PARTNERS = ['라이드', '금룡종합물류', '삼성화재'];
  var STATUS_LB = { NEW: '신규', ASSIGNED: '배정', DONE: '완료', CANCEL: '취소' };
  var MODE_LB = { member: '회원', guest: '비회원', personal: '개인' };
  var SYM_ICO = { '사고': '💥', '정비': '🔧', '방전': '🔋', '빵구': '🛞', '잠금해제': '🔑', '비상급유': '⛽', '구난': '🆘', '견인': '🚛', '기타': '➕' };
  var DRIVERS_KEY = 'rk907_drivers_v1';
  var DEFAULT_DRIVERS = [
    { id: 'd1', name: '김민수', phone: '010-2222-3333', vehicle: '5톤 윙바디 · 82가0291', member: true, level: '정회원' },
    { id: 'd2', name: '박성호', phone: '010-3333-4444', vehicle: '1톤 탑차 · 31바4082', member: true, level: '정회원' },
    { id: 'd3', name: '이정훈', phone: '010-4444-5555', vehicle: '25톤 트레일러 · 87더9902', member: false, level: '비회원' }
  ];

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function now() { return Date.now(); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtHM(ms) { try { var d = new Date(Number(ms) || now()); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); } catch (e) { return ''; } }
  function fmtClock(ms) { try { var d = new Date(Number(ms) || now()); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds()); } catch (e) { return ''; } }
  function digits(s) { return String(s == null ? '' : s).replace(/[^0-9]/g, ''); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function H() { return document.documentElement; }
  function shortAddr(s) {
    var x = clean(s).replace(/^\uD83D\uDCCD\s*/, '');
    var p = x.split(' ');
    if (p.length >= 3 && /[시군구]$/.test(p[0] + p[1])) return p.slice(0, 3).join(' ');
    if (p.length >= 2) return p.slice(0, 2).join(' ');
    return x || '위치 정보 없음';
  }
  function symIcon(it) {
    var c = String((it && (it.symptom_code || '')) || ''), s = String((it && it.symptom) || '');
    if (SYM_ICO[c]) return SYM_ICO[c];
    if (/사고/.test(s)) return '💥'; if (/정비|고장/.test(s)) return '🔧'; if (/방전|배터리/.test(s)) return '🔋';
    if (/빵구|타이어/.test(s)) return '🟞'; if (/잠금|키/.test(s)) return '🔑'; if (/급유|연료/.test(s)) return '⛽';
    if (/구난/.test(s)) return '🆘'; if (/견인/.test(s)) return '🚛'; return '➕';
  }
  function statusOf(it) { return String((it && it.status) || 'NEW').toUpperCase(); }
  /* 257 — 옛 테스트용 미배정 더미 판별: 24시간 넘은 NEW·ASSIGNED 는 진행 중 목록·배지·알림에서 제외 */
  function isStaleTest(it) {
    if (!it) return false;
    var st = statusOf(it);
    if (st !== 'NEW' && st !== 'ASSIGNED') return false;
    var t = Number(it.at) || Number(it.created_at) || Number(it.createdAt) || Number(it.updatedAt) || 0;
    if (!t && it.ts) { try { t = new Date(String(it.ts).replace(' ', 'T')).getTime() || 0; } catch (e) { t = 0; } }
    if (!t) return false;
    if (t < 1e12) t *= 1000;
    return (now() - t) >= 24 * 60 * 60000;
  }
  function isAdmin() {
    try { if (lsGet('rk_admin_key_v1') === PIN) return true; } catch (e) {}
    try { var s = window.__talk && window.__talk.state; if (s && s.adminUnlocked) return true; } catch (e2) {}
    return false;
  }
  function partnerOf(it) {
    var p = clean((it && (it.partner || it.company || it.client || it.channel || '')) || '');
    if (!p) return '';
    if (/라이드|ride/i.test(p)) return '라이드';
    if (/금룡|금룡종합물류|golddragon|geumryong/i.test(p)) return '금룡종합물류';
    if (/삼성|samsung/i.test(p)) return '삼성화재';
    return '';
  }
  function tmapHref(lat, lng, name) {
    var la = Number(lat) || 0, ln = Number(lng) || 0;
    return 'tmap://route?goalx=' + ln + '&goaly=' + la + '&goalname=' + encodeURIComponent(name || '고객 위치')
      + '&reqCoordType=WGS84&resCoordType=WGS84';
  }
  function osmHref(lat, lng) {
    return 'https://www.openstreetmap.org/?mlat=' + Number(lat || 0).toFixed(5) + '&mlon=' + Number(lng || 0).toFixed(5) + '#map=16/' + Number(lat || 0).toFixed(5) + '/' + Number(lng || 0).toFixed(5);
  }
  function driverLink(idv) { return 'driver-photos.html?t=DEMO' + digits(idv).slice(0, 18); }

  var S = {
    mode: '', admin: false, items: [], listAt: 0, listErr: false, loaded: false, fetchBusy: false,
    seen: {}, ack: {}, fresh: {}, selId: '', view: 'list', expanded: {}, folds: {}, partnerOpen: {},
    picker: { id: '', sel: '' }, deliver: null, sheetMode: '',
    cust: { code: '', status: '', item: null, at: 0, busy: false, err: false },
    drvOnline: lsGet('rk907_drv_online_v1') !== '0', drvStep: {}, notifyPerm: 'default',
    lastNewIds: [], mapMode: false, _recentering: false, focusId: '',
    drag: { down: false, x: 0, y: 0, t: 0, touched: false },
    tick: 0, lastMode: '', lastCustCode: '', lastCustPollAt: 0, toastAt: 0,
    lastAlert: null, listTimer: 0, maps: { cust: null, drv: null, dcust: null }, leafletWait: 0, orbDelta: { dx: 0, dy: 0 }, pipDelta: { dx: 0, dy: 0 }
  };
  try { var a = JSON.parse(lsGet('rk907_ack_v1') || '{}'); if (a && typeof a === 'object') S.ack = a.ids || {}; } catch (e0) {}
  try { var ids0 = new URLSearchParams(location.search || ''); if (ids0.get('control') === '1' && ids0.get('id')) S.focusId = String(ids0.get('id')); } catch (e1) {}
  try { if (window.Notification && Notification.permission) S.notifyPerm = Notification.permission; } catch (e2) {}

  /* ── API ─────────────────────────────────────────────────────────────── */
  function apiGet(path) {
    var headers = { 'Content-Type': 'application/json', 'X-Rekka-Key': PIN };
    return fetch(API + path, { headers: headers, cache: 'no-store' }).then(function (r) {
      return r.json().then(function (j) { return { s: r.status, j: j }; });
    });
  }
  function apiPost(path, body) {
    return fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Rekka-Key': PIN }, body: JSON.stringify(body || {}), cache: 'no-store' })
      .then(function (r) { return r.json().then(function (j) { return { s: r.status, j: j }; }); });
  }

  /* ── 소리(딩동 + 레키 음성) ──────────────────────────────────────────── */
  function alertOn() { try { return lsGet('rk866_alert_on_v1') !== '0'; } catch (e) { return true; } }
  var AC = null;
  function actx() { try { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; if (!AC) AC = new C(); if (AC.state === 'suspended') AC.resume(); return AC; } catch (e) { return null; } }
  function beep(freq, t0, dur, vol) {
    var c = actx(); if (!c) return; try {
      var o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0, c.currentTime + t0); g.gain.linearRampToValueAtTime(vol || 0.16, c.currentTime + t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + dur);
      o.connect(g); g.connect(c.destination); o.start(c.currentTime + t0); o.stop(c.currentTime + t0 + dur + 0.03);
    } catch (e) {}
  }
  function dingdong() { if (!alertOn()) return; beep(987.8, 0, 0.32, 0.16); beep(783.99, 0.22, 0.5, 0.16); }
  function voice(msg) {
    if (!alertOn()) return;
    try { if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return; var u = new SpeechSynthesisUtterance(msg); u.lang = 'ko-KR'; u.rate = 1.02; u.pitch = 1.05; window.speechSynthesis.speak(u); } catch (e) {}
  }
  function vibrate(ms) { try { if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(ms || 8); } catch (e) {} }

  /* ── 알림 권한(Web Notification / Web Push 자리) ───────────────────────── */
  function shortLoc(s) { var c = clean(s || ''); if (!c) return ''; var p = c.split(/\s+/); return p.length > 1 ? (p[p.length - 2] + ' ' + p[p.length - 1]) : c; }
  function paintNotifyBtn() {
    var b = id('rk907Notify'); if (!b) return;
    var p = S.notifyPerm;
    b.classList.toggle('is-on', p === 'granted'); b.classList.toggle('is-off', p === 'denied');
    b.textContent = p === 'granted' ? '🔔 알림' : (p === 'denied' ? '🔕 알림' : '🔔 알림');
    b.setAttribute('aria-label', p === 'granted' ? '새 접수 휴대폰 알림 켜짐' : '새 접수 휴대폰 알림 허용');
  }
  function askNotify() {
    try {
      if (!window.Notification) { toast('이 브라우저는 알림을 지원하지 않아요'); return; }
      if (Notification.permission === 'granted') { S.notifyPerm = 'granted'; paintNotifyBtn(); toast('알림이 이미 허용돼 있어요 · 새 접수 시 딩동+음성+휴대폰 알림'); return; }
      if (Notification.permission === 'denied') { S.notifyPerm = 'denied'; paintNotifyBtn(); toast('알림이 꺼져 있어요 — 브라우저 설정에서 알림을 허용해 주세요'); return; }
      var pr = Notification.requestPermission(function (res) { S.notifyPerm = res; paintNotifyBtn(); if (res === 'granted') toast('알림 허용 완료 — 새 접수 시 바로 알려드려요'); });
      if (pr && pr.then) pr.then(function (res) { S.notifyPerm = res; paintNotifyBtn(); });
    } catch (e) { toast('알림 권한을 요청할 수 없어요'); }
  }
  function systemNotify(it) {
    if (S.notifyPerm !== 'granted') return;
    try {
      var n = new Notification('🚨 새 출동 접수 #' + it.id, { body: (it.symptom || '출동') + ' · ' + (it.addr_ko || '위치 확인 중'), tag: 'rk907-' + it.id, renotify: true });
      n.onclick = function () { try { window.focus(); } catch (e) {} try { n.close(); } catch (e2) {} openControlWith(it.id); };
    } catch (e) {}
  }

  /* ── 전체 상황실(108·109) DOM ─────────────────────────────────────────── */
  function ensureCtrl() {
    if (id('rk907Ctrl')) return;
    var d = document.createElement('div');
    d.id = 'rk907Ctrl'; d.hidden = true; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', '전체 상황실 — 밝은 출동 관제');
    d.setAttribute('data-view', 'list');
    d.innerHTML =
      '<header class="rk907-hd">'
      + ' <button type="button" class="bk" id="rk907Back" aria-label="고객 화면으로 돌아가기">‹</button>'
      + ' <div class="ttl"><b>전체 상황실</b><span id="rk907Sync"><i></i>연결 중…</span></div>'
      + ' <span class="locbtn" id="rk907Loc" aria-label="내 위치">📍 <span>위치</span></span>'
      + ' <button type="button" class="bell" id="rk907GoDrv" aria-label="기사님 화면으로 전환">🚛</button>'
      + ' <button type="button" class="bell" id="rk907Notify">🔔 알림</button>'
      + '</header>'
      + '<nav class="rk907-tabs" id="rk907Tabs" role="tablist" aria-label="상황실 화면 전환 — 배정·상태 · 고객 지도 · 기사 위치·사진">'
      + ' <button type="button" data-rk907-tab="list" class="is-on" role="tab">📋 배정·상태<i class="nb" data-n="0" id="rk907TabN">0</i></button>'
      + ' <button type="button" data-rk907-tab="map" role="tab">🗺 고객 지도</button>'
      + ' <button type="button" data-rk907-tab="drv" role="tab">🚛 기사 위치·사진</button>'
      + '</nav>'
      + '<main class="rk907-panes" id="rk907Panes">'
      + ' <section class="rk907-pane rk907-pane-map" data-rk907-pane="map" aria-label="고객 지도">'
      + '   <div class="rk907-map" id="rk907MapCust"></div>'
      + '   <div class="rk907-mapinfo" id="rk907MapInfo"></div>'
      + ' </section>'
      + ' <section class="rk907-pane rk907-pane-list" data-rk907-pane="list" aria-label="배정·상태">'
      + '   <div class="rk907-sum" id="rk907Sum"></div>'
      + '   <div class="rk907-sec"><h3>일반 접수 <em id="rk907GenN">0건</em></h3><div class="rk907-cards" id="rk907GenList" aria-live="polite"></div></div>'
      + '   <div class="rk907-partners" id="rk907Partners"></div>'
      + ' </section>'
      + ' <section class="rk907-pane rk907-pane-drv" data-rk907-pane="drv" aria-label="기사 위치·사진">'
      + '   <div class="rk907-map" id="rk907MapDrv"></div>'
      + '   <div class="rk907-mapinfo" id="rk907DrvInfo"></div>'
      + '   <div class="rk907-sec"><h3>배정 기사 · 사진 4단계</h3><div class="rk907-drvlist" id="rk907DrvPaneList"></div></div>'
      + ' </section>'
      + '</main>';
    document.body.appendChild(d);

    var sh = document.createElement('div');
    sh.id = 'rk907Sheet'; sh.hidden = true; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true'); sh.setAttribute('aria-label', '기사 선택 · 전달');
    sh.innerHTML = '<div class="sheet" id="rk907SheetBox"></div>';
    document.body.appendChild(sh);

    var tc = document.createElement('div');
    tc.id = 'rk907Toast'; tc.setAttribute('role', 'status'); tc.setAttribute('aria-live', 'assertive');
    document.body.appendChild(tc);
  }

  function ensureDrv() {
    if (id('rk907Drv')) return;
    var d = document.createElement('div');
    d.id = 'rk907Drv'; d.hidden = true; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', '기사님 — 콜·출동');
    d.innerHTML =
      '<header class="rk907-hd">'
      + ' <button type="button" class="bk" id="rk907DrvBack" aria-label="고객 화면으로">‹</button>'
      + ' <div class="ttl"><b>기사님</b><span id="rk907DrvSt"><i></i>온라인</span></div>'
      + ' <span class="locbtn" id="rk907DrvLoc">📍 <span>위치 확인 중…</span></span>'
      + ' <button type="button" class="bell" id="rk907GoCtrl" aria-label="전체 상황실로 전환">🛰</button>'
      + ' <button type="button" class="bell" id="rk907DrvOnline">● 온라인</button>'
      + '</header>'
      + '<div class="rk907-drvmap" id="rk907DrvMap"><span class="ovl" id="rk907DrvMapTag">📍 내 위치 · 고객 위치</span></div>'
      + '<div class="rk907-drvsht">'
      + ' <section class="rk907-dsec"><h3>내 출동 <em id="rk907DrvJobN">0</em></h3><div class="rk907-cards" id="rk907DrvJobs"></div></section>'
      + ' <section class="rk907-dsec"><h3 id="rk907DrvCallH">새 콜 요청 <em id="rk907DrvCallN">0</em></h3><div class="rk907-cards" id="rk907DrvCalls"></div></section>'
      + '</div>';
    document.body.appendChild(d);
  }

  /* ── 지도 (Leaflet · 실제 지도 핀) ─────────────────────────────────────── */
  function ensureLeaflet(cb) {
    if (window.L && window.L.map) { cb(true); return; }
    try {
      if (!id('rk907LeafletCss')) { var l = document.createElement('link'); l.id = 'rk907LeafletCss'; l.rel = 'stylesheet'; l.href = 'assets/vendor/leaflet/leaflet.css?v=820'; document.head.appendChild(l); }
      if (!id('rk907LeafletJs')) {
        var s = document.createElement('script'); s.id = 'rk907LeafletJs'; s.src = 'assets/vendor/leaflet/leaflet.js?v=820';
        s.onload = function () { cb(!!(window.L && window.L.map)); }; s.onerror = function () { cb(false); };
        document.head.appendChild(s); return;
      }
    } catch (e) {}
    if (S.leafletWait < 40) { S.leafletWait++; setTimeout(function () { ensureLeaflet(cb); }, 120); return; }
    cb(false);
  }
  function mapInit(which, el) {
    if (!el) return null;
    if (S.maps[which]) { try { S.maps[which].invalidateSize(); } catch (e) {} return S.maps[which]; }
    if (!(window.L && window.L.map)) return null;
    try {
      var m = window.L.map(el, { zoomControl: false, attributionControl: false, dragging: true, touchZoom: true, scrollWheelZoom: false, doubleClickZoom: false });
      m.setView([37.3343, 126.864], 14);
      window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(m);
      m.__lgCust = window.L.layerGroup().addTo(m); m.__lgDrv = window.L.layerGroup().addTo(m);
      S.maps[which] = m;
      return m;
    } catch (e) { return null; }
  }
  function pinIcon(cls, txt) {
    /* v941 (#260649) — 지도 핀의 옛 이모지(🚗·🚛) → 최신형 컬러 SVG 지도 핀 */
    try {
      if (window.RK941Pin && window.RK941Pin.isEmoji(txt)) txt = window.RK941Pin.svgFor(txt);
    } catch (e0) {}
    return window.L.divIcon({ className: '', iconSize: [30, 38], iconAnchor: [15, 36], html: '<span class="rk907-pin ' + cls + '">' + txt + '</span>' });
  }
  function paintMaps() {
    if (!(window.L && window.L.map)) return;
    var items = S.items || [];
    var cur = currentItem();
    var cEl = id('rk907MapCust'), dEl = id('rk907MapDrv');
    if (S.mode === 'control' && S.view) { /* maps sized */ }
    var mc = (cEl && cEl.offsetWidth) ? mapInit('cust', cEl) : null;
    var md = (dEl && dEl.offsetWidth) ? mapInit('drv', dEl) : null;
    var dd = (id('rk907Drv') && !id('rk907Drv').hidden && id('rk907DrvMap')) ? mapInit('dcust', id('rk907DrvMap')) : null;
    [mc, md, dd].forEach(function (m) { if (m) { try { m.invalidateSize(); } catch (e) {} } });

    if (mc) {
      mc.__lgCust.clearLayers(); mc.__lgDrv.clearLayers();
      var la = Number(cur && cur.lat), ln = Number(cur && cur.lng);
      if (cur && isFinite(la) && isFinite(ln) && la) {
        window.L.marker([la, ln], { icon: pinIcon('cust', '🚗') }).addTo(mc.__lgCust).bindTooltip('고객 · ' + (cur.symptom || '출동'));
        var dr = cur.driver;
        if (dr && dr.lat && dr.lng) window.L.marker([Number(dr.lat), Number(dr.lng)], { icon: pinIcon('drv', '🚛') }).addTo(mc.__lgDrv).bindTooltip('기사 · ' + (dr.name || ''));
        if (S._mcSel !== String(cur.id) + ':' + statusOf(cur)) { S._mcSel = String(cur.id) + ':' + statusOf(cur); mc.setView([la, ln], 15); }
      }
    }
    if (md) {
      md.__lgCust.clearLayers(); md.__lgDrv.clearLayers();
      var asg = null, i;
      for (i = 0; i < items.length; i++) if (statusOf(items[i]) === 'ASSIGNED') { asg = items[i]; break; }
      var tgt = asg || cur;
      var la2 = Number(tgt && tgt.lat), ln2 = Number(tgt && tgt.lng);
      if (tgt && isFinite(la2) && isFinite(ln2) && la2) {
        window.L.marker([la2, ln2], { icon: pinIcon('cust', '🚗') }).addTo(md.__lgCust).bindTooltip('고객 · ' + (tgt.symptom || ''));
        var dr2 = tgt.driver;
        var dla = (dr2 && dr2.lat) ? Number(dr2.lat) : la2 + 0.012, dln = (dr2 && dr2.lng) ? Number(dr2.lng) : ln2 - 0.014;
        if (statusOf(tgt) === 'ASSIGNED') window.L.marker([dla, dln], { icon: pinIcon('drv', '🚛') }).addTo(md.__lgDrv).bindTooltip('기사 · ' + ((dr2 && dr2.name) || ''));
        var mk2 = String(tgt.id) + ':' + statusOf(tgt);
        if (S._mdSel !== mk2) { S._mdSel = mk2; md.setView([la2, ln2], 13); }
      }
    }
    if (dd) {
      dd.__lgCust.clearLayers(); dd.__lgDrv.clearLayers();
      var asg2 = null, k;
      for (k = 0; k < items.length; k++) if (statusOf(items[k]) === 'ASSIGNED') { asg2 = items[k]; break; }
      var t2 = asg2 || cur;
      var la3 = Number(t2 && t2.lat), ln3 = Number(t2 && t2.lng);
      if (t2 && isFinite(la3) && isFinite(ln3) && la3) {
        window.L.marker([la3, ln3], { icon: pinIcon('cust', '🚗') }).addTo(dd.__lgCust).bindTooltip('고객 · ' + (t2.addr_ko || ''));
        if (asg2) window.L.marker([la3 + 0.010, ln3 - 0.012], { icon: pinIcon('drv', '🚛') }).addTo(dd.__lgDrv).bindTooltip('내 위치');
        var mk3 = String(t2.id) + ':' + statusOf(t2);
        if (S._ddSel !== mk3) { S._ddSel = mk3; dd.setView([la3 + 0.004, ln3 - 0.006], 13); }
      }
    }
  }
  function currentItem() {
    var items = S.items || [];
    if (S.selId) { for (var i = 0; i < items.length; i++) if (String(items[i].id) === String(S.selId)) return items[i]; }
    for (var j = 0; j < items.length; j++) if (statusOf(items[j]) === 'ASSIGNED') return items[j];
    for (var k = 0; k < items.length; k++) if (statusOf(items[k]) === 'NEW' && !partnerOf(items[k])) return items[k];
    for (var m = 0; m < items.length; m++) if (statusOf(items[m]) === 'NEW') return items[m];
    return items[0] || null;
  }

  /* ── 상황실 렌더 ─────────────────────────────────────────────────────── */
  function countOf(items) {
    var n = { NEW: 0, ASSIGNED: 0, DONE: 0, CANCEL: 0 };
    for (var i = 0; i < items.length; i++) { var st = statusOf(items[i]); if (n[st] == null) n[st] = 0; n[st]++; }
    return n;
  }
  function foldHtml(it, kind) {
    var key = it.id + ':' + kind;
    var open = !!S.folds[key];
    var drv = it.driver;
    if (kind === 'link') {
      var link = driverLink(it.id);
      var partner = partnerOf(it);
      return '<div class="rk907-fold' + (open ? ' is-open' : '') + '" data-fold="' + esc(key) + '">'
        + '<button type="button" class="fh" data-rk907-fold="' + esc(key) + '"><span class="cv">▸</span>기사용 링크 · 원본 URL</button>'
        + '<div class="fb">'
        + '<code id="rk907Link-' + esc(it.id) + '">' + esc(link) + '</code>'
        + '<button type="button" class="mini" data-rk907-copy="link" data-rk907-id="' + esc(it.id) + '">📋 기사용 링크 복사</button>'
        + (partner === '라이드' ? '<span class="rk907-pnote">라이드 접수 — 원본 라이드 URL은 숨김(기사에게도 비노출) · 기사용 링크 + 사진 4단계만 전달</span>'
          : '<span class="rk907-pnote">원본 URL 보관 없음(일반 접수) — 내부 단가·타 고객 정보 노출 0</span>')
        + '</div></div>';
    }
    if (kind === 'photo') {
      var step = Number(it.photoStep) || (statusOf(it) === 'DONE' ? 4 : (statusOf(it) === 'ASSIGNED' ? 1 : 0));
      var labels = ['① 현장', '② 차량', '③ 적재', '④ 계기판'];
      var st = '';
      for (var i = 0; i < 4; i++) st += '<span class="' + (i < step ? 'is-on' : '') + '">' + labels[i] + '</span>';
      return '<div class="rk907-fold' + (open ? ' is-open' : '') + '" data-fold="' + esc(key) + '">'
        + '<button type="button" class="fh" data-rk907-fold="' + esc(key) + '"><span class="cv">▸</span>사진 4단계 <em style="font-style:normal;color:#145cb8;margin-left:4px">' + step + ' / 4</em></button>'
        + '<div class="fb"><div class="rk907-steps">' + st + '</div>'
        + '<a class="mini" style="text-decoration:none" href="' + esc(driverLink(it.id)) + '" target="_blank" rel="noopener">📷 사진 4단계 열기</a>'
        + '</div></div>';
    }
    /* 추가 설정 */
    return '<div class="rk907-fold' + (open ? ' is-open' : '') + '" data-fold="' + esc(key) + '">'
      + '<button type="button" class="fh" data-rk907-fold="' + esc(key) + '"><span class="cv">▸</span>추가 설정</button>'
      + '<div class="fb">'
      + '<div class="rk907-pnote">📵 문자 알림(솔라피 1599-4984) — 고정 IP 확보 전 준비 중 · 자동 발송 꺼짐(과금 0원)</div>'
      + '<div class="rk907-pnote">📍 고객 📍 주소를 누르면 지도 핀 + [티맵 길안내] 1터치가 열려요</div>'
      + '</div></div>';
  }
  function cardHtml(it) {
    var st = statusOf(it), md = it.mode || 'guest';
    var fresh = S.fresh[it.id] && S.fresh[it.id] > now();
    var cls = 'rk907-card is-' + st.toLowerCase() + (fresh ? ' is-fresh' : '') + (String(S.selId) === String(it.id) ? ' is-sel' : '');
    var ph = it.phone ? esc(it.phone) : (it.phone_masked ? esc(it.phone_masked) : '번호 없음');
    var telHref = it.phone ? ('tel:' + digits(it.phone)) : '';
    var acts = '';
    var telBtn = telHref ? '<a class="rk907-btn is-tel" href="' + telHref + '" data-rk907-stop="1">📞 전화</a>' : '<span class="rk907-btn is-tel" style="opacity:.5">📞 없음</span>';
    if (st === 'NEW') {
      acts = telBtn
        + '<button type="button" class="rk907-btn is-assign" data-rk907-act="pick" data-rk907-id="' + esc(it.id) + '">배정</button>'
        + '<button type="button" class="rk907-btn is-done" data-rk907-act="done" data-rk907-id="' + esc(it.id) + '">완료</button>';
    } else if (st === 'ASSIGNED') {
      acts = telBtn
        + '<button type="button" class="rk907-btn is-done" data-rk907-act="done" data-rk907-id="' + esc(it.id) + '">출동 끝내기</button>'
        + '<button type="button" class="rk907-btn is-cancel" data-rk907-act="unassign" data-rk907-id="' + esc(it.id) + '">배정 취소</button>';
    } else if (st === 'DONE') {
      acts = telBtn + '<span class="rk907-btn" style="flex:1;background:#ecf9f2;border-color:#a9e3c6;color:#0c7a4e;pointer-events:none">✅ 출동 완료</span>';
    } else {
      acts = telBtn + '<span class="rk907-btn" style="flex:1;pointer-events:none">취소됨</span>';
    }
    var drvLine = (it.driver && it.driver.name)
      ? '<div class="rk907-l2 dline" style="color:#0c7a4e">🚛 배정 기사 <b>' + esc(it.driver.name) + '</b>' + (it.driver.phone ? ' · ' + esc(it.driver.phone) : '') + (it.driver.vehicle ? ' · ' + esc(it.driver.vehicle) : '') + '</div>'
      : '';
    return '<article class="' + cls + '" data-rk907-card="' + esc(it.id) + '" data-status="' + esc(st) + '">'
      + '<div class="rk907-l1"><span class="sym">' + symIcon(it) + ' ' + esc(it.symptom || '출동') + '</span><span class="addr">' + esc(shortAddr(it.addr_ko)) + '</span><span class="rk907-bdg is-' + st.toLowerCase() + '">' + esc(STATUS_LB[st] || st) + '</span></div>'
      + '<div class="rk907-l2"><span>' + esc(fmtHM(it.at)) + '</span><span class="num">#' + esc(it.id) + '</span><span>' + esc(MODE_LB[md] || '비회원') + '</span><span class="telno">' + ph + '</span></div>'
      + drvLine
      + '<div class="rk907-l3">' + acts + '</div>'
      + foldHtml(it, 'link') + foldHtml(it, 'photo') + foldHtml(it, 'cfg')
      + '</article>';
  }
  function renderCtrl() {
    if (S.mode !== 'control') return;
    var items = S.items || [];
    var c = countOf(items);
    var sum = id('rk907Sum');
    if (sum) sum.innerHTML = '<span class="rk907-chip is-new">새 접수 <b>' + c.NEW + '</b></span>'
      + '<span class="rk907-chip is-asg">배정 <b>' + c.ASSIGNED + '</b></span>'
      + '<span class="rk907-chip is-done">완료 <b>' + c.DONE + '</b></span>';
    var gen = [], byP = {}, i;
    for (i = 0; i < PARTNERS.length; i++) byP[PARTNERS[i]] = [];
    for (i = 0; i < items.length; i++) {
      var p = partnerOf(items[i]);
      if (p && byP[p]) byP[p].push(items[i]); else gen.push(items[i]);
    }
    var gl = id('rk907GenList');
    if (gl) gl.innerHTML = gen.length ? gen.map(cardHtml).join('') : '<div class="rk907-empty">대기 중인 일반 접수가 없어요.<br>새 접수가 들어오면 딩동+음성으로 알려드려요.</div>';
    if (id('rk907GenN')) id('rk907GenN').textContent = gen.length + '건';
    var wp = id('rk907Partners');
    if (wp) {
      wp.innerHTML = PARTNERS.map(function (pn) {
        var arr = byP[pn] || [], open = !!S.partnerOpen[pn];
        var note = pn === '라이드' ? '라이드 전용 칸 — 기사용 링크 + 사진 4단계 전달 · 원본 라이드 URL 숨김'
          : (pn === '금룡종합물류' ? '금룡종합물류 전용 칸 — 거래처 접수만 모아 표시' : '삼성화재 전용 칸 — 보험 접수만 모아 표시');
        return '<div class="rk907-pbar' + (open ? ' is-open' : '') + '" data-pbar="' + esc(pn) + '">'
          + '<button type="button" class="ph" data-rk907-pbar="' + esc(pn) + '" aria-expanded="' + (open ? 'true' : 'false') + '"><span class="cv">▸</span>' + esc(pn) + ' <span class="cnt">(' + arr.length + '건)</span><span class="tag">거래처</span></button>'
          + '<div class="pb"><div class="rk907-pnote">' + esc(note) + '</div>'
          + (arr.length ? arr.map(cardHtml).join('') : '<div class="rk907-empty">' + esc(pn) + ' 접수가 없어요.</div>')
          + '</div></div>';
      }).join('');
    }
    var nb = id('rk907TabN'); if (nb) { nb.textContent = String(c.NEW); nb.setAttribute('data-n', String(c.NEW)); }
    /* 지도 칸 정보 */
    var cur = currentItem();
    var info = id('rk907MapInfo');
    if (info) {
      if (!cur) info.innerHTML = '<div class="addr">선택된 접수가 없어요</div><div class="meta">새 접수가 들어오면 이 지도에 핀으로 표시돼요.</div>';
      else info.innerHTML = '<button type="button" class="addr" data-rk907-act="pin" data-rk907-id="' + esc(cur.id) + '" style="border:0;background:none;text-align:left;padding:0;cursor:pointer;font-family:inherit">📍 ' + esc(cur.addr_ko || '위치 정보 없음') + '</button>'
        + '<div class="meta">' + symIcon(cur) + ' ' + esc(cur.symptom || '출동') + ' · #' + esc(cur.id) + ' · ' + esc(STATUS_LB[statusOf(cur)] || statusOf(cur)) + (cur.driver && cur.driver.name ? ' · 기사 ' + esc(cur.driver.name) : '') + '</div>'
        + '<div class="row"><a class="rk907-btn rk907-tmap" href="' + esc(tmapHref(cur.lat, cur.lng, cur.addr_ko || '고객 위치')) + '">🧭 티맵 길안내</a>'
        + (cur.phone ? '<a class="rk907-btn is-tel" href="tel:' + digits(cur.phone) + '">📞 고객 전화</a>' : '') + '</div>';
    }
    /* 3분할 3번째 칸 — 기사 위치·사진 */
    var drvInfo = id('rk907DrvInfo');
    var asg = null;
    for (i = 0; i < items.length; i++) if (statusOf(items[i]) === 'ASSIGNED') { asg = items[i]; break; }
    if (drvInfo) {
      if (!asg) drvInfo.innerHTML = '<div class="addr">배정된 기사가 아직 없어요</div><div class="meta">[배정]을 누르면 기사 위치와 사진 4단계가 여기에 실시간으로 표시돼요.</div>';
      else drvInfo.innerHTML = '<div class="addr">🚛 ' + esc((asg.driver && asg.driver.name) || '기사') + ' · #' + esc(asg.id) + '</div>'
        + '<div class="meta">' + esc((asg.driver && asg.driver.vehicle) || '') + ' · ' + esc(shortAddr(asg.addr_ko)) + '</div>'
        + '<div class="row"><a class="rk907-btn rk907-tmap" href="' + esc(tmapHref(asg.lat, asg.lng, asg.addr_ko || '고객 위치')) + '">🧭 티맵 길안내</a>'
        + (asg.driver && asg.driver.phone ? '<a class="rk907-btn is-tel" href="tel:' + digits(asg.driver.phone) + '">📞 기사 전화</a>' : '') + '</div>';
    }
    var dl = id('rk907DrvPaneList');
    if (dl) {
      if (!asg) dl.innerHTML = '<div class="rk907-empty">배정 후 이곳에 기사 위치·사진 4단계가 보여요.</div>';
      else {
        var step = Number(asg.photoStep) || 1;
        var labels = ['① 현장', '② 차량', '③ 적재', '④ 계기판'], stt = '';
        for (i = 0; i < 4; i++) stt += '<span class="' + (i < step ? 'is-on' : '') + '">' + labels[i] + '</span>';
        dl.innerHTML = '<div class="rk907-drvcard is-asg"><div class="rk907-l1"><b class="sym">' + symIcon(asg) + ' ' + esc(asg.symptom || '출동') + '</b><span class="rk907-bdg is-assigned">배정</span></div>'
          + '<div class="rk907-l2"><span>' + esc(asg.addr_ko || '') + '</span></div>'
          + '<div class="rk907-steps">' + stt + '</div>'
          + '<div class="rk907-l3"><a class="rk907-btn is-tmap" href="' + esc(tmapHref(asg.lat, asg.lng, asg.addr_ko || '고객 위치')) + '">🧭 티맵</a>'
          + (asg.phone ? '<a class="rk907-btn is-tel" href="tel:' + digits(asg.phone) + '">📞 고객 전화</a>' : '')
          + '<a class="rk907-btn is-photo" href="' + esc(driverLink(asg.id)) + '" target="_blank" rel="noopener">📷 사진 4단계</a></div></div>';
      }
    }
    paintMaps();
  }

  /* ── 기사님 화면 렌더 ─────────────────────────────────────────────────── */
  function driverRoster() {
    try { var a = JSON.parse(lsGet(DRIVERS_KEY) || 'null'); if (Array.isArray(a) && a.length) return a; } catch (e) {}
    return DEFAULT_DRIVERS.slice();
  }
  function renderDrv() {
    if (S.mode !== 'driver') return;
    var items = S.items || [];
    var calls = [], jobs = [], i;
    for (i = 0; i < items.length; i++) {
      var st = statusOf(items[i]);
      if (st === 'NEW') calls.push(items[i]);
      else if (st === 'ASSIGNED' || st === 'DONE') jobs.push(items[i]);
    }
    if (id('rk907DrvCallN')) id('rk907DrvCallN').textContent = String(calls.length);
    if (id('rk907DrvJobN')) id('rk907DrvJobN').textContent = String(jobs.length);
    var cb = id('rk907DrvCalls');
    if (cb) cb.innerHTML = calls.length ? calls.map(function (it) {
      return '<article class="rk907-card is-new" data-rk907-dcard="' + esc(it.id) + '">'
        + '<div class="rk907-l1"><span class="sym">' + symIcon(it) + ' ' + esc(it.symptom || '출동') + '</span><span class="addr">' + esc(shortAddr(it.addr_ko)) + '</span></div>'
        + '<div class="rk907-l2"><span>' + esc(fmtHM(it.at)) + '</span><span class="num">#' + esc(it.id) + '</span><span>' + esc(MODE_LB[it.mode] || '비회원') + '</span></div>'
        + '<div class="rk907-l3"><button type="button" class="rk907-btn is-assign is-wide" data-rk907-drvact="take" data-rk907-id="' + esc(it.id) + '">콜 받기</button></div>'
        + '</article>';
    }).join('') : '<div class="rk907-empty">대기 중인 새 콜 요청이 없어요.</div>';
    var jb = id('rk907DrvJobs');
    if (jb) jb.innerHTML = jobs.length ? jobs.map(function (it) {
      var st = statusOf(it);
      if (st === 'DONE') {
        return '<article class="rk907-card is-done" data-rk907-dcard="' + esc(it.id) + '">'
          + '<div class="rk907-l1"><span class="sym">' + symIcon(it) + ' ' + esc(it.symptom || '출동') + '</span><span class="addr">' + esc(shortAddr(it.addr_ko)) + '</span><span class="rk907-bdg is-done">완료</span></div>'
          + '<div class="rk907-l2"><span>#' + esc(it.id) + '</span><span class="telno">출동 완료</span></div></article>';
      }
      return '<article class="rk907-card is-assigned" data-rk907-dcard="' + esc(it.id) + '">'
        + '<div class="rk907-l1"><span class="sym">' + symIcon(it) + ' ' + esc(it.symptom || '출동') + '</span><span class="addr">' + esc(shortAddr(it.addr_ko)) + '</span><span class="rk907-bdg is-assigned">배정</span></div>'
        + '<div class="rk907-l2"><span>#' + esc(it.id) + '</span><span class="telno">' + esc(it.phone || it.phone_masked || '번호 없음') + '</span></div>'
        + '<div class="rk907-l2"><span>📍 ' + esc(it.addr_ko || '') + '</span></div>'
        + '<div class="rk907-grid2">'
        + '<a class="rk907-btn is-tmap" href="' + esc(tmapHref(it.lat, it.lng, it.addr_ko || '고객 위치')) + '">🧭 티맵 길안내</a>'
        + (it.phone ? '<a class="rk907-btn is-call" href="tel:' + digits(it.phone) + '">📞 고객 전화</a>' : '<span class="rk907-btn" style="opacity:.5">📞 번호 없음</span>')
        + '<a class="rk907-btn is-photo" href="' + esc(driverLink(it.id)) + '" target="_blank" rel="noopener">📷 사진 4단계</a>'
        + '<button type="button" class="rk907-btn is-end" data-rk907-drvact="end" data-rk907-id="' + esc(it.id) + '">🏁 출동 끝내기</button>'
        + '</div></article>';
    }).join('') : '<div class="rk907-empty">배정된 출동이 없어요. 콜을 받으면 여기에 표시돼요.</div>';
    /* 온라인 토글 */
    var ob = id('rk907DrvOnline'), os = id('rk907DrvSt');
    if (ob) { ob.textContent = S.drvOnline ? '● 온라인' : '⏸ 일시정지'; ob.classList.toggle('is-on', S.drvOnline); ob.classList.toggle('is-off', !S.drvOnline); }
    if (os) { os.innerHTML = '<i></i>' + (S.drvOnline ? '콜 받는 중' : '일시정지'); os.classList.toggle('is-err', !S.drvOnline); }
    var loc = id('rk907DrvLoc'); if (loc) loc.innerHTML = '📍 <span>' + esc(clean(S.loc || '') || '위치 확인 중…') + '</span>';
    paintMaps();
  }

  /* ── 시트: 기사 선택 → 2가지 전달 ─────────────────────────────────────── */
  function openPicker(idv) {
    var it = findItem(idv); if (!it) return;
    S.picker = { id: String(idv), sel: '' };
    S.deliver = null; S.sheetMode = 'pick';
    renderSheet();
    var sh = id('rk907Sheet'); if (sh) sh.hidden = false;
  }
  function findItem(idv) { var items = S.items || []; for (var i = 0; i < items.length; i++) if (String(items[i].id) === String(idv)) return items[i]; return null; }
  function renderSheet() {
    var box = id('rk907SheetBox'); if (!box) return;
    var it = findItem(S.picker.id);
    if (!it) { box.innerHTML = '<div class="sh-hd"><b>접수를 찾을 수 없어요</b><button class="sh-x" data-rk907-shx="1">✕</button></div>'; return; }
    if (S.sheetMode === 'pick') {
      var ds = driverRoster().slice().sort(function (a, b) { return (b.member ? 1 : 0) - (a.member ? 1 : 0); });
      box.innerHTML = '<div class="sh-hd"><b>기사 선택 · #' + esc(it.id) + '</b><button type="button" class="sh-x" data-rk907-shx="1" aria-label="닫기">✕</button></div>'
        + '<p class="sh-sub">' + symIcon(it) + ' ' + esc(it.symptom || '출동') + ' · ' + esc(shortAddr(it.addr_ko)) + ' — 정회원 기사가 먼저 나와요.</p>'
        + ds.map(function (d) {
          return '<button type="button" class="rk907-dopt' + (S.picker.sel === d.id ? ' is-on' : '') + '" data-rk907-drvpick="' + esc(d.id) + '">'
            + '<span class="av">' + esc(String(d.name || '기').slice(0, 1)) + '</span>'
            + '<span class="tx"><b>' + esc(d.name) + '</b><small>' + esc(d.vehicle || '') + ' · ' + esc(d.phone || '') + '</small></span>'
            + '<span class="mem' + (d.member ? '' : ' is-n') + '">' + esc(d.level || (d.member ? '정회원' : '비회원')) + '</span></button>';
        }).join('')
        + '<button type="button" class="rk907-sh-go" id="rk907AssignGo" ' + (S.picker.sel ? '' : 'disabled') + '>이 기사로 배정</button>';
    } else {
      var d = S.deliver && S.deliver.driver ? S.deliver.driver : (it.driver || {});
      var partner = partnerOf(it);
      var link = driverLink(it.id);
      var msg = '';
      if (partner === '라이드') {
        msg = '[렉카연대 배정 #' + it.id + ']\n라이드 접수 · ' + (it.symptom || '출동') + ' · ' + (it.addr_ko || '') + '\n기사: ' + (d.name || '') + ' (' + (d.phone || '') + ' · ' + (d.vehicle || '') + ')\n기사용 링크: ' + link + '\n사진 4단계: ①현장 ②차량 ③적재 ④계기판\n※ 원본 라이드 URL은 보안상 생략';
      } else {
        msg = '[렉카연대 배정 #' + it.id + ']\n' + (it.symptom || '출동') + ' · ' + (it.addr_ko || '') + '\n고객: ' + (it.phone || it.phone_masked || '번호 없음') + '\n기사: ' + (d.name || '') + ' (' + (d.phone || '') + ' · ' + (d.vehicle || '') + ')\n위치: ' + osmHref(it.lat, it.lng);
      }
      box.innerHTML = '<div class="sh-hd"><b>배정 완료 · #' + esc(it.id) + '</b><button type="button" class="sh-x" data-rk907-shx="1" aria-label="닫기">✕</button></div>'
        + '<p class="sh-sub">' + esc(d.name || '') + ' 기사 · ' + esc(d.vehicle || '') + ' — 2가지 전달을 동시에 보냈어요.</p>'
        + '<div class="rk907-deliver">'
        + '<div class="dl"><b>① 앱 알림 · 서버 배정 기록</b><p>서버 status=ASSIGNED 저장 완료 · 기사 앱에 새 배정 알림이 표시돼요 · 고객 화면이 2초 안에 «기사 배정됨»으로 바뀌어요.</p></div>'
        + '<div class="dl is-2"><b>② 문자/카톡 링크 복사</b><p>' + (partner === '라이드' ? '라이드 접수 — 기사용 링크 + 사진 4단계만 · 원본 URL 숨김' : '일반 접수 — 위치 · 연락처 · 증상') + '</p>'
        + '<textarea id="rk907ShareMsg" readonly aria-label="문자 카톡 링크 내용">' + esc(msg) + '</textarea>'
        + '<div class="row"><button type="button" class="rk907-btn is-assign" id="rk907CopyMsg">📋 문자·카톡 링크 복사</button>'
        + '<button type="button" class="rk907-btn" id="rk907CopyLink">📋 기사용 링크만 복사</button></div></div>'
        + '</div>'
        + '<button type="button" class="rk907-sh-go" data-rk907-shx="1">확인 · 닫기</button>';
    }
  }
  function assignGo() {
    var it = findItem(S.picker.id); if (!it || !S.picker.sel) return;
    var d = null, ds = driverRoster();
    for (var i = 0; i < ds.length; i++) if (ds[i].id === S.picker.sel) d = ds[i];
    if (!d) return;
    var btn = id('rk907AssignGo'); if (btn) { btn.disabled = true; btn.textContent = '배정 중…'; }
    var payload = { id: String(it.id), status: 'ASSIGNED', driver: { id: d.id, name: d.name, phone: d.phone, vehicle: d.vehicle, member: !!d.member, level: d.level || '' } };
    apiPost('/api/dispatch/status', payload).then(function (x) {
      if (x.s === 200 && x.j && x.j.ok) {
        it.status = 'ASSIGNED'; it.driver = payload.driver; it.updatedAt = now();
        S.deliver = { id: String(it.id), driver: payload.driver }; S.sheetMode = 'deliver'; renderSheet();
        toast('배정 완료 · ' + d.name + ' 기사 — 앱 알림 + 문자/카톡 링크 준비');
        vibrate(12);
        refreshList();
      } else {
        if (btn) { btn.disabled = false; btn.textContent = '이 기사로 배정'; }
        toast('배정에 실패했어요 — ' + ((x.j && x.j.error) || x.s));
      }
    })['catch'](function () {
      if (btn) { btn.disabled = false; btn.textContent = '이 기사로 배정'; }
      toast('배정에 실패했어요 — 연결을 확인해 주세요');
    });
  }
  function copyText(t, okMsg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(t).then(function () { toast(okMsg || '복사했어요'); }, function () { fallbackCopy(t, okMsg); });
        return;
      }
    } catch (e) {}
    fallbackCopy(t, okMsg);
  }
  function fallbackCopy(t, okMsg) {
    try {
      var ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast(okMsg || '복사했어요');
    } catch (e) { toast('복사할 수 없어요 — 길게 눌러 복사해 주세요'); }
  }

  /* ── 접수 상태 변경 ──────────────────────────────────────────────────── */
  function doAction(act, idv) {
    var it = findItem(idv); if (!it) return;
    if (act === 'pick') { openPicker(idv); return; }
    var st = act === 'done' ? 'DONE' : (act === 'unassign' ? 'NEW' : null);
    if (!st) return;
    var body = { id: String(idv), status: st };
    if (act === 'unassign') body.driver = null;
    apiPost('/api/dispatch/status', body).then(function (x) {
      if (x.s === 200 && x.j && x.j.ok) {
        it.status = st; if (act === 'unassign') it.driver = null; it.updatedAt = now();
        if (st === 'DONE') it.photoStep = 4;
        toast(st === 'DONE' ? '출동 완료 처리했어요 · 고객 화면에 «출동 완료» 표시' : '배정을 취소했어요 — 새 접수로 되돌림');
        vibrate(10);
        refreshList(); renderCtrl(); renderDrv();
      } else toast('상태 변경 실패 — ' + ((x.j && x.j.error) || x.s));
    })['catch'](function () { toast('상태 변경 실패 — 연결을 확인해 주세요'); });
  }

  /* ── 데이터 폴링(전역) ────────────────────────────────────────────────── */
  function refreshList(done) {
    if (S.fetchBusy) { if (done) done(); return; }
    if (!isAdmin()) { if (done) done(); return; }
    S.fetchBusy = true;
    apiGet('/api/dispatch/list?limit=100').then(function (x) {
      S.fetchBusy = false;
      if (x.s === 200 && x.j && x.j.ok) {
        processItems(x.j.items || []);
        S.listErr = false; S.listAt = now(); S.loaded = true;
      } else { S.listErr = true; }
      if (done) done();
    })['catch'](function () { S.fetchBusy = false; S.listErr = true; if (done) done(); });
  }
  function processItems(items) {
    /* 257 — 오래된 테스트 더미 접수(미배정 3060분·3170분 등) 정리: 24시간 넘은 NEW·ASSIGNED 는 숨김 */
    var rawN = (items || []).length;
    items = (items || []).filter(function (x) { return !isStaleTest(x); });
    S.staleHidden = rawN - items.length;
    var first = !S.loaded;
    var arrivals = [], i;
    for (i = 0; i < items.length; i++) {
      var it = items[i]; if (!it || !it.id) continue;
      if (!S.seen[it.id]) { S.seen[it.id] = 1; if (!first && statusOf(it) === 'NEW') arrivals.push(it); }
    }
    S.items = items;
    /* 배지 계산(미확인 NEW) */
    var un = 0; for (i = 0; i < items.length; i++) if (statusOf(items[i]) === 'NEW' && !S.ack[items[i].id]) un++;
    paintBadges(un);
    if (arrivals.length) {
      var latest = arrivals[0];
      S.fresh[latest.id] = now() + 5000;
      S.lastNewIds = arrivals.map(function (a) { return String(a.id); });
      S.lastAlert = { id: String(latest.id), at: now(), symptom: latest.symptom || '', addr: latest.addr_ko || '' };
      dingdong(); voice('새 출동 접수가 들어왔어요!');
      vibrate(30);
      systemNotify(latest);
      if (S.mode === 'control') toast('🔔 새 출동 접수! #' + latest.id + ' · ' + (latest.symptom || '출동') + ' · ' + shortAddr(latest.addr_ko), 5000);
    }
    if (S.mode === 'control') { renderCtrl(); paintSync(); }
    if (S.mode === 'driver') renderDrv();
    try { paintSitCounts(); } catch (ePSC) {}
  }
  function paintSync() {
    var el = id('rk907Sync'); if (!el) return;
    el.classList.toggle('is-err', !!S.listErr);
    el.innerHTML = '<i></i>' + (S.listErr ? '재연결 중…' : (S.listAt ? '실시간 동기화 · ' + fmtClock(S.listAt) : '연결 중…'));
  }
  function paintBadges(un) {
    if (un == null) {
      un = 0; var items = S.items || [];
      for (var i = 0; i < items.length; i++) if (statusOf(items[i]) === 'NEW' && !S.ack[items[i].id]) un++;
    }
    S.unack = un;
    H().setAttribute('data-rk907-newpill', un > 0 ? '1' : '0');
    var pill = id('rk907NewPill'); if (pill) pill.innerHTML = '🚨 새 접수 <b>' + un + '</b>건';
    [id('rk907HomeBadge'), id('rk907BarBadge')].forEach(function (b) { if (!b) return; b.textContent = String(un); b.setAttribute('data-hide', un > 0 ? '0' : '1'); });
    paintMeBadge(un);
  }
  /* ══ v908 — 하단 4탭 «내 정보»: 관제상황불빛 3단계 (관리자 전용) ══
     1단계 0건·일반 고객 → 기본 아이콘 그대로(숫자·불빛 0)
     2단계 새 접수(NEW) 있음 → 주황/노랑 경고 불빛(부드러운 pulse)
     3단계 강제관제 필요(NEW 중 사고 또는 2분 이상 미배정) → 빨강 긴급 불빛(강한 pulse)
     v909 (#234558 «숫자만 밖으로 빼자 · 불빛알림은 그대로 두고») — 몸통 안 <text> 숫자 제거 →
     «내 정보» 아이콘 오른쪽 위 바깥 큰 둥근 숫자 배지(#rk909MeOutNum)로 꺼냄. 불빛(halo·glow)은 v908 그대로. */
  var ME_ST3_MS = 120000;
  var ME_BASE_ARIA = '내 정보 — 프로필 · 내 차량 · 연락처 백업';
  function meBadgeText(un) { return un > 99 ? '99+' : String(un); }
  function meItemAt(it) {
    var t = Number(it && it.at) || Number(it && it.updatedAt) || 0;
    if (!t && it && it.ts) { try { t = new Date(String(it.ts).replace(' ', 'T')).getTime() || 0; } catch (e) {} }
    return t;
  }
  function meAlertLevel(un) {
    if (!isAdmin() || !(un > 0)) return 0;
    var items = S.items || [], tnow = now(), i, it, sym, t0;
    for (i = 0; i < items.length; i++) {
      it = items[i]; if (!it) continue;
      if (statusOf(it) !== 'NEW' || S.ack[it.id]) continue;
      sym = String(it.symptom_code || '') + ' ' + String(it.symptom || '');
      if (/사고|추돌|전복|충돌|교통사고/.test(sym)) return 3;
      t0 = meItemAt(it);
      if (t0 && (tnow - t0) >= ME_ST3_MS) return 3;
    }
    return 2;
  }
  function paintMeBadge(un) {
    var tb = q('#rk101Tab .rk101-tb[data-tab="profile"]');
    if (!tb) return;
    if (un == null) un = S.unack || 0;
    var lvl = meAlertLevel(un);
    var txt = lvl > 0 ? meBadgeText(un) : '';
    /* v909 — 몸통 안 <text> 숫자는 제거하고 바깥 배지에만 표시 */
    var oldT = id('rk907MeNum'); if (oldT && oldT.parentNode) oldT.parentNode.removeChild(oldT);
    var b = id('rk909MeOutNum');
    if (b) {
      if (b.textContent !== txt) b.textContent = txt;
      var ln = String(txt.length);
      if (b.getAttribute('data-len') !== ln) b.setAttribute('data-len', ln);
    }
    var cur = tb.getAttribute('data-rk907-melvl') || '0';
    if (cur !== String(lvl)) tb.setAttribute('data-rk907-melvl', String(lvl));
    var aria = lvl > 0 ? (ME_BASE_ARIA + ' · 새 접수 ' + un + '건' + (lvl === 3 ? ' · 긴급' : '')) : ME_BASE_ARIA;
    if (tb.getAttribute('aria-label') !== aria) tb.setAttribute('aria-label', aria);
  }
  function ensureMeBadge() {
    var tb = q('#rk101Tab .rk101-tb[data-tab="profile"]');
    if (!tb) return;
    var svg = tb.querySelector('svg');
    if (svg) {
      if (!id('rk907MeHalo')) {
        var hl = document.createElement('i'); hl.id = 'rk907MeHalo'; hl.className = 'rk907-me-halo'; hl.setAttribute('aria-hidden', 'true');
        tb.insertBefore(hl, svg);
      }
    }
    var oldT = id('rk907MeNum'); if (oldT && oldT.parentNode) oldT.parentNode.removeChild(oldT);
    if (!id('rk909MeOutNum')) {
      var b = document.createElement('span');
      b.id = 'rk909MeOutNum'; b.className = 'rk909-me-out'; b.setAttribute('aria-hidden', 'true');
      tb.appendChild(b);
    }
    paintMeBadge(S.unack || 0);
  }
  function ensureBadges() {
    ensureMeBadge();
    var hb = id('homeBtn');
    if (hb && !id('rk907HomeBadge')) {
      var i = document.createElement('i'); i.id = 'rk907HomeBadge'; i.className = 'rk907-badge-dot'; i.setAttribute('data-hide', '1'); hb.appendChild(i);
    }
    var mb = q('#rk866ModeBar [data-rk866-setmode="control"]');
    if (mb && !id('rk907BarBadge')) {
      var b = document.createElement('i'); b.id = 'rk907BarBadge'; b.className = 'rk907-badge-dot'; b.setAttribute('data-hide', '1'); mb.appendChild(b);
    }
    if (!id('rk907NewPill')) {
      var p = document.createElement('button'); p.type = 'button'; p.id = 'rk907NewPill'; p.setAttribute('aria-label', '새 출동 접수 확인 — 전체 상황실 열기');
      p.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); openControlWith(S.lastNewIds[0] || ''); });
      document.body.appendChild(p);
    }
  }
  function ackAll() {
    var items = S.items || [], ch = false;
    for (var i = 0; i < items.length; i++) if (statusOf(items[i]) === 'NEW' && !S.ack[items[i].id]) { S.ack[items[i].id] = 1; ch = true; }
    if (ch) { try { lsSet('rk907_ack_v1', JSON.stringify({ ids: S.ack, at: now() })); } catch (e) {} }
    paintBadges();
  }

  /* ── 모드 전환/열기 ──────────────────────────────────────────────────── */
  function openControlWith(idv) {
    if (!isAdmin()) return;
    if (idv) S.focusId = String(idv);
    try { window.__rk866.setMode('control'); } catch (e) { setLocalMode('control'); }
    syncControlFocus();
  }
  function syncControlFocus() {
    if (S.focusId) {
      S.selId = S.focusId;
      var it = findItem(S.focusId);
      if (it) { var p = partnerOf(it); if (p) S.partnerOpen[p] = true; }
      try { var u = new URL(location.href); u.searchParams.set('control', '1'); u.searchParams.set('id', S.focusId); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (e) {}
      setTimeout(function () {
        var c = q('#rk907Ctrl .rk907-card[data-rk907-card="' + S.focusId + '"]');
        if (c) { try { c.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {} }
        S.focusId = '';
      }, 120);
    }
  }
  function setLocalMode(m) {
    S.mode = m;
    H().setAttribute('data-rk866-mode', m);
    applyMode();
  }
  function applyMode() {
    var m = H().getAttribute('data-rk866-mode') || 'customer';
    ensureCtrl(); ensureDrv();
    var c = id('rk907Ctrl'), d = id('rk907Drv');
    if (m === 'control' && isAdmin()) {
      if (c) c.hidden = false;
      if (S.view !== 'map' && S.view !== 'drv') S.view = 'list';
      if (c) c.setAttribute('data-view', S.view);
      ackAll(); paintNotifyBtn(); paintSync();
      ensureLeaflet(function (ok) { paintMaps(); });
    } else if (c) c.hidden = true;
    if (m === 'driver') { if (d) d.hidden = false; renderDrv(); var ds = q('#rk907Drv .rk907-drvsht'); if (ds) { try { ds.scrollTop = 0; } catch (eD) {} } ensureLeaflet(function (ok) { paintMaps(); }); }
    else if (d) d.hidden = true;
  }

  /* ── 고객(rk67) — 거짓 표시 0% · 2초 상태 조회 · 지도 접힘 ─────────────── */
  function blockFakeAssignTimer() {
    if (window.__rk907TMW) return; window.__rk907TMW = 1;
    var orig = window.setTimeout;
    window.setTimeout = function (fn, ms) {
      try { if (Number(ms) === 900 && typeof fn === 'function' && String(fn).indexOf('dvAssignDriver') >= 0) return 0; } catch (e) {}
      return orig.apply(window, arguments);
    };
  }
  function rk67State() { try { return (window.__rk67 && window.__rk67.state) ? window.__rk67.state() : null; } catch (e) { return null; } }
  function goNowOpen() { var g = id('goNow'); return !!(g && !g.hidden); }
  function ensureCustDom() {
    if (!id('rk907MapChip')) {
      var c = document.createElement('button'); c.type = 'button'; c.id = 'rk907MapChip'; c.setAttribute('aria-label', '접수 계속하기 — 접수 카드 다시 펼치기');
      c.innerHTML = '<span>▲</span> 접수 계속하기'; document.body.appendChild(c);
      c.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); setMapMode(false); });
    }
  }
  function setMapMode(on) {
    if (on) { H().setAttribute('data-rk907-map', '1'); S.mapMode = true; }
    else { H().removeAttribute('data-rk907-map'); S.mapMode = false; }
    try { window.__rk907MapMode = { on: !!on, at: now() }; } catch (e) {}
  }
  function mercX(lng, world) { return (lng + 180) / 360 * world; }
  function mercY(lat, world) { var s = Math.sin(lat * Math.PI / 180); s = Math.max(-0.9999, Math.min(0.9999, s)); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * world; }
  function recenterGoNow() {
    try {
      var gps = window.__goNowPos, cur = window.__goNowMap;
      if (gps && isFinite(gps.lat) && isFinite(gps.lng) && cur && isFinite(cur.lat) && isFinite(cur.lng)) {
        var z = Number(cur.z) || 15, world = 256 * Math.pow(2, z);
        var dx = mercX(Number(gps.lng), world) - mercX(Number(cur.lng), world);
        var dy = mercY(Number(gps.lat), world) - mercY(Number(cur.lat), world);
        var gm = id('gnMap');
        if (gm && (Math.abs(dx) > 1 || Math.abs(dy) > 1)) {
          var cx = window.innerWidth / 2, cy = window.innerHeight * 0.25;
          S._recentering = true;
          try {
            gm.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', button: 0, clientX: cx, clientY: cy }));
            window.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', clientX: cx + dx, clientY: cy + dy }));
            window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse', clientX: cx + dx, clientY: cy + dy }));
          } catch (e0) {}
          S._recentering = false;
          try { window.__rk907Recenter = { at: now(), dx: Math.round(dx), dy: Math.round(dy) }; } catch (e1) {}
        }
      }
      var g = id('rk67Gps'); if (g) g.click();
      try { window.__rk907RecenterClicks = (window.__rk907RecenterClicks || 0) + 1; } catch (e2) {}
    } catch (e) {}
  }
  function bindCustMap() {
    var gm = id('gnMap'); if (!gm || gm.__rk907bound) return; gm.__rk907bound = 1;
    gm.addEventListener('pointerdown', function (e) {
      if (S._recentering) return;
      var st = rk67State(); if (!st || !st.open || st.stage >= 3) return;
      S.drag.down = true; S.drag.x = e.clientX; S.drag.y = e.clientY; S.drag.t = now(); S.drag.moved = false; S.drag.touch = e.pointerType === 'touch' || e.pointerType === 'pen';
      if (!S.mapMode) setMapMode(true);
    }, true);
    window.addEventListener('pointermove', function (e) {
      if (!S.drag.down) return; if (Math.abs(e.clientX - S.drag.x) + Math.abs(e.clientY - S.drag.y) > 8) S.drag.moved = true;
    }, true);
    window.addEventListener('pointerup', function (e) {
      if (!S.drag.down) return; var wasTap = !S.drag.moved && (now() - S.drag.t) < 600; S.drag.down = false;
      var st = rk67State(); if (!st || !st.open) return;
      if (wasTap) recenterGoNow();
    }, true);
    window.addEventListener('pointercancel', function () { S.drag.down = false; }, true);
  }
  function bindCustStatic() {
    if (document.__rk907CustBound) return; document.__rk907CustBound = 1;
    /* 뒤로 — LIFO 홈 직행 · 옛 #dvSheet 절대 비침 차단 */
    document.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#rk67Back')) {
        var st = rk67State(); if (!st || !st.open) return;
        if (st.stage === 0) {
          try { e.preventDefault(); e.stopImmediatePropagation(); e.stopPropagation(); } catch (e0) {}
          closeCustomerAll(); return;
        }
      }
      if (t.closest('#rk67Loc')) {
        try { e.preventDefault(); e.stopImmediatePropagation(); e.stopPropagation(); } catch (e1) {}
        recenterGoNow(); return;
      }
    }, true);
  }
  function closeCustomerAll() {
    setMapMode(false);
    try { if (window.__rk866 && window.__rk866.hidePip) window.__rk866.hidePip(); } catch (e) {}
    try { if (window.__rk67 && window.__rk67.close) window.__rk67.close(); } catch (e2) {}
    try { if (window.__815tNo) {} } catch (e3) {}
    try { var dv = id('dvSheet'); if (dv) dv.style.display = 'none'; } catch (e4) {}
    try { window.__talk.closeGoNow(); } catch (e5) {}
    try { if (window.__rk815t && window.__rk815t.closeSheet) window.__rk815t.closeSheet(true); } catch (e6) {}
    try { window.__rk907Closed = { at: now() }; } catch (e7) {}
  }
  function custCode() {
    var st = rk67State();
    if (st && st.open && st.code) return String(st.code);
    try { var r = window.__rk815t && window.__rk815t.state ? window.__rk815t.state() : null; if (r && r.receipt && r.receipt.code && !r.receipt.mock) return String(r.receipt.code); } catch (e) {}
    try { var ls = window.__rk866LastSubmit; if (ls && ls.ok && ls.id) return String(ls.id); } catch (e2) {}
    try { var rc = JSON.parse(lsGet('rk866_last_receipt_v1') || 'null'); if (rc && rc.ok && rc.id) return String(rc.id); } catch (e3) {}
    return '';
  }
  function pollCust(force) {
    if (!goNowOpen()) return;
    var code = custCode(); if (!code) return;
    if (S.cust.busy && !force) return;
    if (!force && now() - S.cust.at < 1900) return;
    S.cust.busy = true; S.cust.code = code;
    fetch(API + '/api/dispatch/item?id=' + encodeURIComponent(code), { cache: 'no-store' })
      .then(function (r) { return r.json().then(function (j) { return { s: r.status, j: j }; }); })
      .then(function (x) {
        S.cust.busy = false; S.cust.at = now();
        if (x.s === 200 && x.j && x.j.ok && x.j.item) {
          var it = x.j.item; S.cust.item = it; S.cust.err = false;
          var st = String(it.status || 'NEW').toUpperCase();
          if (st !== S.cust.status) {
            S.cust.status = st;
            if (st === 'ASSIGNED') { dingdong(); voice('기사님이 배정됐어요'); vibrate(40); }
            else if (st === 'DONE') { dingdong(); voice('출동이 완료됐어요'); vibrate(40); }
            try { window.__rk907CustLast = { code: code, status: st, at: now(), driver: it.driver || null }; } catch (e) {}
          }
          H().setAttribute('data-rk907-cust', st);
        } else { S.cust.err = true; }
        paintCust();
      })['catch'](function () { S.cust.busy = false; S.cust.err = true; paintCust(); });
  }
  function custTxt(st, it) {
    var d = (it && it.driver) || {};
    if (st === 'ASSIGNED') return { h: '기사 배정됨 · ' + (d.name || '기사'), sub: '곧 출발해요 — 기사님께 전화로 위치를 확인하세요.' };
    if (st === 'DONE') return { h: '✅ 출동 완료', sub: '출동이 완료됐어요. 이용해 주셔서 감사합니다.' };
    if (st === 'CANCEL') return { h: '접수가 취소됐어요', sub: '다시 필요하시면 접수해 주세요.' };
    return { h: '접수 완료 · 기사 배정 대기 중', sub: '상황실에서 기사를 찾고 있어요. 배정되면 이 화면에 바로 표시돼요.' };
  }
  function paintCust() {
    var st = S.cust.status || 'NEW', it = S.cust.item || {};
    var code = S.cust.code || custCode();
    var tx = custTxt(st, it), d = it.driver || {};
    var html = '<div class="rk907-cs-top"><i></i><b>' + esc(tx.h) + '</b></div>'
      + '<p class="rk907-cs-sub">' + esc(tx.sub) + '</p>';
    if (st === 'ASSIGNED' && (d.name || d.phone)) {
      html += '<div class="rk907-cs-driver"><span class="nm">🚛 ' + esc(d.name || '기사') + '</span>' + (d.vehicle ? '<span class="veh">' + esc(d.vehicle) + '</span>' : '') + '</div>';
      if (d.phone) html += '<a class="rk907-cs-call" href="tel:' + digits(d.phone) + '">📞 ' + esc(d.phone) + ' 전화</a>';
    }
    html += '<div class="rk907-cs-code">접수번호 <strong>#' + esc(code || '—') + '</strong>' + (S.cust.err ? ' · <span style="color:#c47a09">재연결 중…</span>' : '') + '</div>';
    /* rk67 4단계(done) 카드 안 */
    var body = id('rk67Body');
    if (body && rk67State() && rk67State().open && rk67State().stage === 4) {
      var cs = id('rk907CustStatus');
      if (!cs) { cs = document.createElement('div'); cs.id = 'rk907CustStatus'; cs.setAttribute('role', 'status'); cs.setAttribute('aria-live', 'polite'); body.insertBefore(cs, body.firstChild); }
      cs.className = 'is-' + st.toLowerCase(); cs.innerHTML = html;
      var old = q('.rk866-done-live'); if (old) old.style.display = 'none';
      var sub = q('#rk67Wait .rk67-sub'); if (sub) sub.style.display = 'none';
    } else { var cs2 = id('rk907CustStatus'); if (cs2) cs2.remove(); }
    /* 3/3 실시간 관제 상단 바 */
    var p3 = id('dvP3');
    if (p3 && (goNowOpen() || rk67State())) {
      var mini = id('rk907CustMini');
      if (!mini) { mini = document.createElement('div'); mini.id = 'rk907CustMini'; mini.setAttribute('role', 'status'); p3.insertBefore(mini, p3.firstChild); }
      mini.className = 'is-' + st.toLowerCase();
      mini.innerHTML = '<i></i>' + esc(tx.h) + (st === 'ASSIGNED' && d.phone ? ' <a href="tel:' + digits(d.phone) + '" style="color:#0c7a4e;font-weight:900">📞 ' + esc(d.phone) + '</a>' : '') + '<small>#' + esc(code || '—') + ' · 2초 실시간</small>';
      try { mini.title = tx.h; } catch (eMT) {}
    }
    /* 3/3 단계 — 거짓 텍스트 즉시 교정 */
    var chip = id('dvStageChip');
    if (chip && goNowOpen() && !isAdminControlMode()) {
      var want = st === 'ASSIGNED' ? '기사님 출발 대기' : (st === 'DONE' ? '출동 완료' : '접수 완료 · 기사 배정 대기 중');
      try { chip.style.setProperty('white-space', 'nowrap', 'important'); } catch (eWS) {}
      if (clean(chip.textContent) !== want) { chip.textContent = want; chip.className = 'dv-stagechip is-' + (st === 'DONE' ? 'gray' : (st === 'ASSIGNED' ? 'teal' : 'blue')); }
    }
    /* 3/3 트랙 — 기사 이름 미니 리벨(배정) · 완료 표시(완료) · PIP 문구 */
    try {
      var trk = id('dvTrack');
      if (trk) {
        var lbl = id('rk907TrackLbl'); if (!lbl) { lbl = document.createElement('div'); lbl.id = 'rk907TrackLbl'; lbl.className = 'rk907-trklbl'; trk.appendChild(lbl); }
        if (st === 'ASSIGNED' && (d.name || d.phone)) { lbl.hidden = false; lbl.textContent = '🚛 ' + (d.name || '기사') + ' 기사님 · 출동 중'; } else { lbl.hidden = true; }
        var dn = id('rk907TrackDone'); if (!dn) { dn = document.createElement('div'); dn.id = 'rk907TrackDone'; dn.className = 'rk907-trkdone'; dn.textContent = '✅ 출동 완료'; trk.appendChild(dn); }
        dn.hidden = st !== 'DONE';
      }
      var ptx = q('#rk866Pip .rk867-pip-tx, #rk866Pip .rk866-pip-tx');
      if (ptx) { if (!ptx.getAttribute('data-orig')) ptx.setAttribute('data-orig', ptx.innerHTML); if (st === 'DONE') ptx.innerHTML = '완료 · #<i id="rk866PipCode">' + esc(code || '') + '</i>'; else ptx.innerHTML = ptx.getAttribute('data-orig'); }
    } catch (eTrk) {}
    /* 가짜 «기사님이 배정됐어요» 토스트 차단 */
    try {
      var dt = id('dvToast');
      if (dt && /기사님이 배정됐어요/.test(dt.textContent || '') && st !== 'ASSIGNED') { dt.textContent = ''; dt.classList.remove('is-on'); }
      var g2 = id('rk866Toast');
    } catch (e0) {}
  }
  function isAdminControlMode() { return H().getAttribute('data-rk866-mode') === 'control'; }
  function custTick() {
    var st = rk67State();
    var open = !!(st && st.open), gopen = goNowOpen();
    if (open || gopen) {
      if (st && st.open && st.stage >= 3 && S.mapMode) setMapMode(false);
      bindCustMap();
      ensureCustDom();
      /* 참고: 고객 실시간 관제(3/3) 중 분할/자물쇠 FAB 숨김 */
      if (!open) H().setAttribute('data-rk907-track', '1'); else H().removeAttribute('data-rk907-track');
      var code = custCode();
      if (code && code !== S.lastCustCode) { S.lastCustCode = code; S.cust.status = ''; S.cust.item = null; S.cust.at = 0; pollCust(true); }
      if (code && now() - S.cust.at > 1900) pollCust();
      if (S.cust.status) paintCust();
    } else {
      if (S.mapMode) setMapMode(false);
      H().removeAttribute('data-rk907-track');
      var cs = id('rk907CustStatus'); if (cs) cs.remove();
      var mm = id('rk907CustMini'); if (mm) mm.remove();
    }
  }

  /* ══ 구슬 레키(#rkOrb) 자동 빈자리 탐지 배치 (2026-12-31 13:01 통화 지시) ══
     · 화면마다 좌표를 손으로 박지 않는다 — 글씨·버튼의 실제 bounding box 를 측정해
       겹침 0px 인 빈 자리(상단 여백·헤더 빈칸 → 하단 안전 여백 → 사이드·일반 격자)에 자동 배치
     · 빈 자리가 없으면 그 화면에선 콩 구슬을 숨김(rk907-ap-hide) */
  var ORB_SEL = 'button,a,input,textarea,select,label,b,strong,p,span,h1,h2,h3,h4,h5,h6,li,em,small,code,td,th,summary,legend,figcaption,caption,img,canvas,video,dt,dd,[role="button"]';
  function orbScopes() {
    var sc = [];
    try {
      var c = id('rk907Ctrl'); if (c && !c.hidden) { sc.push(c); var sh = id('rk907Sheet'); if (sh && !sh.hidden) sc.push(sh); return sc; }
      var d = id('rk907Drv'); if (d && !d.hidden) { sc.push(d); return sc; }
      var st = rk67State();
      if (st && st.open && H().getAttribute('data-rk67') === '1') { var r = id('rk67'); if (r) sc.push(r); return sc; }
      try { if (window.__rk122 && window.__rk122.state) { var s1 = window.__rk122.state(); if (s1 && s1.open) { var r1 = id('rk122Root'); if (r1 && !r1.hidden) sc.push(r1); return sc; } } } catch (e1) {}
      try { if (window.__rk906Admin && window.__rk906Admin.state) { var s2 = window.__rk906Admin.state(); if (s2 && s2.open) { var r2 = id('rk99Page'); if (r2 && !r2.hidden) sc.push(r2); return sc; } } } catch (e2) {}
      var v = (window.__talk && window.__talk.state && window.__talk.state.view) || '';
      if (['fee', 'simpfee', 'docset'].indexOf(v) >= 0) { var tr = id('talkRoot'); if (tr) sc.push(tr); return sc; }
      /* goNow 는 «실제로 맨 위에 보일 때»만 — 컨트롤·홈 등 다른 화면 아래에 깔려 있으면 제외 */
      var g = id('goNow');
      if (g && !g.hidden) {
        var topEl = document.elementFromPoint(Math.round(innerWidth / 2), Math.round(innerHeight * 0.3));
        if (topEl && topEl.closest && topEl.closest('#goNow')) { sc.push(g); return sc; }
      }
      var b = id('rk99Board'); if (b && !b.hidden) sc.push(b);
    } catch (e) {}
    return sc;
  }
  function orbObstacles(scopes) {
    var out = [], vw = innerWidth, vh = innerHeight;
    if (!scopes || !scopes.length) return out;
    var seen = {};
    for (var s = 0; s < scopes.length; s++) {
      var root = scopes[s]; if (!root) continue;
      var all = root.querySelectorAll(ORB_SEL);
      for (var i = 0; i < all.length; i++) {
        var e = all[i];
        if (seen[e.__rk907id]) continue;
        try { if (e.closest && e.closest('#rkOrb')) continue; } catch (e0) { continue; }
        var r = e.getBoundingClientRect(); if (r.width < 3 || r.height < 3) continue;
        if (r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;
        var cs; try { cs = getComputedStyle(e); } catch (e1) { continue; }
        if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.08) continue;
        try { if (e.classList && (e.classList.contains('gn-tile') || e.classList.contains('dv-tile') || e.classList.contains('leaflet-tile') || e.classList.contains('leaflet-container'))) continue; } catch (eT) {}
        var isCtl = /^(BUTTON|A|INPUT|TEXTAREA|SELECT|IMG|CANVAS|VIDEO)$/.test(e.tagName) || e.getAttribute('role') === 'button';
        if (!isCtl) { var tx = ''; try { tx = (e.innerText || e.textContent || '').trim(); } catch (e2) {} if (!tx) continue; }
        var key = Math.round(r.left) + ',' + Math.round(r.top) + ',' + Math.round(r.width) + ',' + Math.round(r.height);
        if (seen[key]) continue; seen[key] = 1;
        out.push({ x0: Math.max(0, r.left), y0: Math.max(0, r.top), x1: Math.min(vw, r.right), y1: Math.min(vh, r.bottom) });
      }
    }
    return out;
  }
  function orbCandidates(w, h, vw, vh) {
    var c = [], hw = w / 2 + 3, hh = h / 2 + 3, x, y, i;
    var xs = []; for (x = hw + 4; x <= vw - hw - 4; x += 28) xs.push(x);
    xs.sort(function (a, b) { return Math.abs(a - vw / 2) - Math.abs(b - vw / 2); });
    [hh + 2, hh + 30, hh + 62, hh + 96].forEach(function (yy) { xs.forEach(function (xx) { c.push([xx, yy]); }); });
    [vh - 10 - hh, vh - 44 - hh, vh - 88 - hh].forEach(function (yy) { xs.forEach(function (xx) { c.push([xx, yy]); }); });
    for (y = hh + 110; y <= vh - hh - 60; y += 32) { c.push([vw - 8 - hw, y]); c.push([8 + hw, y]); }
    for (y = hh + 40; y <= vh - hh - 40; y += 38) xs.forEach(function (xx) { c.push([xx, y]); });
    return c;
  }
  function origRemoveVars() {
    var orb = id('rkOrb'); if (!orb) return;
    try { orb.style.removeProperty('--rk907-dx'); orb.style.removeProperty('--rk907-dy'); } catch (e) {}
  }
  function autoPlaceOrb(force) {
    var orb = id('rkOrb'); if (!orb) return;
    var st67 = rk67State();
    if (st67 && st67.open && H().getAttribute('data-rk67') === '1' && !(id('rk907Ctrl') && !id('rk907Ctrl').hidden)) {
      /* 바로출동 화면 — 지도 현위치 캐릭터와 겹쳐 2개로 보이지 않게 구슬은 숨김(마커 하나만) */
      H().setAttribute('data-rk907-orb', 'hide'); S.orb = { hidden: true, x: 0, y: 0, at: now() }; try { window.__rk907Orb = S.orb; } catch (e67) {}
      return;
    }
    var scopes = orbScopes();
    /* 요금표·동의서 등 빽빽한 화면에서 «관제 중» 알약이 떠 있으면 구슬은 숨김(알약이 빈자리 차지 · 겹침 0) */
    try { var ppz = id('rk866Pip'); if (scopes.length && scopes[0] === id('talkRoot') && ppz && ppz.classList.contains('is-on')) { H().setAttribute('data-rk907-orb', 'hide'); S.orb = { hidden: true, x: 0, y: 0, at: now() }; try { window.__rk907Orb = S.orb; } catch (eZ) {} return; } } catch (eZ2) {}
    if (!scopes.length) {
      var ha = H().getAttribute('data-rk907-orb');
      if (ha === 'ap' || ha === 'hide') {
        H().removeAttribute('data-rk907-orb');
        origRemoveVars();
        S.orbDelta = { dx: 0, dy: 0 };
      }
      return;
    }
    if (now() - (S.orbDragAt || 0) < 4000) return;
    try { var os = window.__rkOrb && window.__rkOrb.state ? window.__rkOrb.state() : null; if (os && os.mode === 'user' && os.dragging) return; } catch (e0) {}
    var w = orb.offsetWidth || 36, h = orb.offsetHeight || 36;
    var rNow = null; try { rNow = orb.getBoundingClientRect(); } catch (eR) {}
    if (rNow && rNow.width > 8) { w = rNow.width; h = rNow.height; }
    if (w < 8 || h < 8) { w = 36; h = 36; }
    w = Math.max(w, 30); h = Math.max(h, 30);
    /* 개별 translate(dx,dy) 로 절대 위치 보정 — 자연 위치(orb 자체 도크) = 현재 rect - 보정값 */
    var natCx = rNow && rNow.width > 0 ? (rNow.left + rNow.right) / 2 - S.orbDelta.dx : innerWidth / 2;
    var natCy = rNow && rNow.height > 0 ? (rNow.top + rNow.bottom) / 2 - S.orbDelta.dy : 40;
    var vw = innerWidth, vh = innerHeight;
    var obs = orbObstacles(scopes);
    try { var ppx = id('rk866Pip'); if (ppx && ppx.classList.contains('is-on') && H().getAttribute('data-rk907-pip') !== 'hide') { var prx = ppx.getBoundingClientRect(); if (prx.width > 2) obs.push({ x0: prx.left - 2, y0: prx.top - 2, x1: prx.right + 2, y1: prx.bottom + 2 }); } } catch (ePX) {}
    var cand = orbCandidates(w, h, vw, vh);
    /* 구슬의 반짝임·크레인·팝아트가 박스 밖으로 나오는 만큼 여유(히트박스)를 더 크게 잡는다 */
    var hw = Math.max(w / 2 + 8, w), hh = Math.max(h / 2 + 8, h), pick = null, i, j;
    for (i = 0; i < cand.length; i++) {
      var cx = cand[i][0], cy = cand[i][1];
      var x0 = cx - hw, x1 = cx + hw, y0 = cy - hh, y1 = cy + hh;
      if (x0 < 0 || y0 < 0 || x1 > vw || y1 > vh) continue;
      var hit = false;
      for (j = 0; j < obs.length; j++) {
        var o = obs[j];
        if (Math.min(x1, o.x1) - Math.max(x0, o.x0) > 0.5 && Math.min(y1, o.y1) - Math.max(y0, o.y0) > 0.5) { hit = true; break; }
      }
      if (!hit) { pick = [cx, cy]; break; }
    }
    if (pick) {
      var ndx = Math.round((pick[0] - natCx) * 10) / 10, ndy = Math.round((pick[1] - natCy) * 10) / 10;
      S.orbDelta = { dx: ndx, dy: ndy };
      orb.style.setProperty('--rk907-dx', ndx + 'px'); orb.style.setProperty('--rk907-dy', ndy + 'px');
      H().setAttribute('data-rk907-orb', 'ap');
      S.orb = { hidden: false, x: Math.round(pick[0]), y: Math.round(pick[1]), w: Math.round(w), h: Math.round(h), dx: ndx, dy: ndy, obs: obs.length, at: now() };
    } else {
      H().setAttribute('data-rk907-orb', 'hide');
      S.orb = { hidden: true, x: 0, y: 0, w: Math.round(w), h: Math.round(h), obs: obs.length, at: now() };
    }
    try { window.__rk907Orb = S.orb; } catch (e1) {}
  }
  function autoPlacePip() {
    var pip = id('rk866Pip'); if (!pip) return;
    if (!pip.classList.contains('is-on')) {
      var pa0 = H().getAttribute('data-rk907-pip');
      if (pa0 === 'ap' || pa0 === 'hide') {
        H().removeAttribute('data-rk907-pip');
        try { pip.style.removeProperty('--rk907-px'); pip.style.removeProperty('--rk907-py'); } catch (e0) {}
        S.pip = null;
      }
      return;
    }
    var scopes = orbScopes();
    if (!scopes.length) {
      var pa1 = H().getAttribute('data-rk907-pip');
      if (pa1 === 'ap' || pa1 === 'hide') {
        H().removeAttribute('data-rk907-pip');
        try { pip.style.removeProperty('--rk907-px'); pip.style.removeProperty('--rk907-py'); } catch (e1) {}
        S.pip = null;
      }
      return;
    }
    if (H().getAttribute('data-rk907-pip') === 'hide') return;
    var r = pip.getBoundingClientRect(); var w = Math.max(r.width || 0, 110), h = Math.max(r.height || 0, 28);
    var vw = innerWidth, vh = innerHeight;
    var obs = orbObstacles(scopes);
    try { var orbX = id('rkOrb'); if (orbX && H().getAttribute('data-rk907-orb') !== 'hide') { var orx = orbX.getBoundingClientRect(); if (orx.width > 2) obs.push({ x0: orx.left - 2, y0: orx.top - 2, x1: orx.right + 2, y1: orx.bottom + 2 }); } } catch (eOX) {}
    var cand = orbCandidates(w, h, vw, vh);
    var hw = w / 2 + 4, hh = h / 2 + 4, pick = null, i, j;
    for (i = 0; i < cand.length; i++) {
      var cx = cand[i][0], cy = cand[i][1];
      var x0 = cx - hw, x1 = cx + hw, y0 = cy - hh, y1 = cy + hh;
      if (x0 < 0 || y0 < 0 || x1 > vw || y1 > vh) continue;
      var hit = false;
      for (j = 0; j < obs.length; j++) {
        var o = obs[j];
        if (Math.min(x1, o.x1) - Math.max(x0, o.x0) > 0.5 && Math.min(y1, o.y1) - Math.max(y0, o.y0) > 0.5) { hit = true; break; }
      }
      if (!hit) { pick = [cx, cy]; break; }
    }
    function tryGrid(ww, hh0) {
      var gx = ww / 2 + 1, gy = hh0 / 2 + 1;
      for (var yy = gy; yy <= vh - gy; yy += 18) {
        for (var xx = gx; xx <= vw - gx; xx += 18) {
          var a0 = xx - gx, a1 = xx + gx, b0 = yy - gy, b1 = yy + gy, ht = false;
          for (var k = 0; k < obs.length; k++) { var oo = obs[k]; if (Math.min(a1, oo.x1) - Math.max(a0, oo.x0) > 0.5 && Math.min(b1, oo.y1) - Math.max(b0, oo.y0) > 0.5) { ht = true; break; } }
          if (!ht) return [xx, yy];
        }
      }
      return null;
    }
    if (!pick) pick = tryGrid(Math.min(w, 96), h);
    if (pick) {
      pip.style.setProperty('--rk907-px', Math.round(pick[0] - Math.min(w, 96) / 2) + 'px'); pip.style.setProperty('--rk907-py', Math.round(pick[1] - h / 2) + 'px');
      H().setAttribute('data-rk907-pip', 'ap');
      S.pip = { x: Math.round(pick[0]), y: Math.round(pick[1]), w: Math.round(Math.min(w, 96)), h: Math.round(h), at: now() };
    } else {
      /* 빈 자리가 정말 없으면 요금표 화면에선 숨김(가림 0) */
      H().setAttribute('data-rk907-pip', 'hide');
      S.pip = { hidden: true, at: now() };
    }
    try { window.__rk907Pip = S.pip || null; } catch (e2) {}
  }
  function pipOverlapCount() {
    var pip = id('rk866Pip'); if (!pip || !pip.classList.contains('is-on')) return 0;
    if (H().getAttribute('data-rk907-pip') === 'hide') return 0;
    var r = pip.getBoundingClientRect(); if (r.width < 2) return 0;
    var obs = orbObstacles(orbScopes()), n = 0;
    try { var orbY = id('rkOrb'); if (orbY && H().getAttribute('data-rk907-orb') !== 'hide') { var oy2 = orbY.getBoundingClientRect(); if (oy2.width > 2) obs.push({ x0: oy2.left, y0: oy2.top, x1: oy2.right, y1: oy2.bottom }); } } catch (eOY) {}
    for (var i = 0; i < obs.length; i++) { var o = obs[i]; if (Math.min(r.right, o.x1) - Math.max(r.left, o.x0) > 0.5 && Math.min(r.bottom, o.y1) - Math.max(r.top, o.y0) > 0.5) { n++; if (n <= 3) (S.pipHits = S.pipHits || []).push(Math.round(o.x0) + ',' + Math.round(o.y0) + ',' + Math.round(o.x1) + 'x' + Math.round(o.y1)); } }
    return n;
  }

  function orbOverlapCount() {
    var orb = id('rkOrb'); if (!orb) return 0;
    if (H().getAttribute('data-rk907-orb') === 'hide') return 0;
    var r = orb.getBoundingClientRect(); if (r.width < 2) return 0;
    var obs = orbObstacles(orbScopes()), n = 0;
    try { var pp9 = id('rk866Pip'); if (pp9 && pp9.classList.contains('is-on') && H().getAttribute('data-rk907-pip') !== 'hide') { var pq = pp9.getBoundingClientRect(); if (pq.width > 2) obs.push({ x0: pq.left, y0: pq.top, x1: pq.right, y1: pq.bottom }); } } catch (eO9) {}
    for (var i = 0; i < obs.length; i++) {
      var o = obs[i];
      if (Math.min(r.right, o.x1) - Math.max(r.left, o.x0) > 0.5 && Math.min(r.bottom, o.y1) - Math.max(r.top, o.y0) > 0.5) n++;
    }
    return n;
  }

  /* ══ 13:35·13:38 통화 지시 — 홈 정리(순서 바꾸기·3모드 탭·별 제거, FAB → 내 정보) + 내 정보 «지금 돌아가는 상황» ══ */
  function stripHomeExtras() {
    try {
      var favs = document.querySelectorAll('#pfDeck .tr-pf-fav, #pfStage .tr-pf-fav, .tr-pf-fav');
      for (var i = 0; i < favs.length; i++) { if (favs[i].parentNode) favs[i].parentNode.removeChild(favs[i]); }
    } catch (e0) {}
    try { var ob = id('rk860zOrderBtn'); if (ob && ob.parentNode) ob.parentNode.removeChild(ob); } catch (e1) {}
    try { var mb = id('rk866ModeBar'); if (mb && mb.parentNode) mb.parentNode.removeChild(mb); } catch (e2) {}
  }
  function homeFxActive() {
    try {
      var v = (window.__talk && window.__talk.state && window.__talk.state.view) || 'home';
      var m = H().getAttribute('data-rk866-mode') || 'customer';
      if (m !== 'customer') return false;
      if (v !== 'home') return false;
      var st = rk67State(); if (st && st.open) return false;
      if (goNowOpen()) return false;
      var c = id('rk907Ctrl'), d = id('rk907Drv');
      if (c && !c.hidden) return false;
      if (d && !d.hidden) return false;
      var pf = id('rk101Profile'); if (pf && !pf.hidden) return false;
      return true;
    } catch (e) { return false; }
  }
  var SIT_FLOW = [
    ['1', '고객 접수', '바로출동 2/3 증상 9칸 → 3/3 접수 확인 → 접수번호가 나와요.'],
    ['2', '관제실 알림', '전체 상황실에 새 접수가 바로 떠요 — 딩동·알림·빨간 배지.'],
    ['3', '기사 배정', '기사를 고르면 기사 앱 알림 + 문자·카톡 링크 복사 → 고객 화면엔 2초 안에 «기사 배정됨 · 기사 이름 · 전화번호»가 떠요.'],
    ['4', '기사 출동', '지도·티맵 길안내로 출발, 현장 사진 4단계(출발 계기판 → 현장 도착 → 작업 중 → 하차 완료)를 찍어요.'],
    ['5', '완료 마감', '기사가 4/4 제출 → 고객 화면 [출동 완료] → 전체 상황실 [완료]로 마무리돼요.']
  ];
  function sitCounts() {
    var n = { nw: 0, asg: 0, run: 0, done: 0 };
    try {
      (S.items || []).forEach(function (it) {
        var st = String(it.status || '').toUpperCase();
        if (st === 'DONE') { n.done++; return; }
        if (st === 'ASSIGNED') { var ps = Number(it.photoStep || 0); if (ps >= 1) n.run++; else n.asg++; return; }
        if (st === 'NEW') n.nw++;
      });
    } catch (e) {}
    return n;
  }
  function buildSitCard() {
    var pf = id('rk101Profile'); if (!pf || pf.hidden) return;
    var body = id('rkHubHubBody'); if (!body) return;
    var card = id('rk907SitCard');
    if (!card) {
      card = document.createElement('section');
      card.id = 'rk907SitCard'; card.className = 'rk101-pcard rk907-sit'; card.setAttribute('aria-label', '지금 돌아가는 상황');
      body.insertBefore(card, body.firstChild);
    }
    var adm = isAdmin();
    card.setAttribute('data-admin', adm ? '1' : '0');
    var html = adm
      ? '<div class="rk907-sit-hd"><b>🚦 지금 돌아가는 상황</b><span class="rk907-sit-sub" id="rk907SitSub">관리자 · 실시간</span></div>'
      : '<div class="rk907-sit-hd"><b>🔧 관리 도구</b><span class="rk907-sit-sub">내 정보</span></div>';
    if (adm) {
      html += '<div class="rk907-sit-cnt" id="rk907SitCnt">'
        + '<div class="c is-nw"><b>새 접수</b><em id="rk907CN">0</em></div>'
        + '<div class="c is-asg"><b>배정</b><em id="rk907CA">0</em></div>'
        + '<div class="c is-run"><b>출동 중</b><em id="rk907CR">0</em></div>'
        + '<div class="c is-done"><b>완료</b><em id="rk907CD">0</em></div></div>'
        + '<ol class="rk907-sit-flow" id="rk907SitFlow" hidden>' + SIT_FLOW.map(function (x) {
          return '<li><span class="num">' + x[0] + '</span><div><b>' + x[1] + '</b><p>' + x[2] + '</p></div></li>';
        }).join('') + '</ol>'
        + '<button type="button" class="rk910-flowtoggle" id="rk907FlowToggle" aria-expanded="false" aria-controls="rk907SitFlow"><span>▸ 출동 진행 순서 보기</span><i class="rk910-far">1~5 쉬운 설명</i></button>';
    } else {
      /* 일반 고객에게는 «지금 돌아가는 상황» 판 0% — 도구 버튼만 */
      html += '';
    }
    html += '<div class="rk907-sit-tools">'
      + '<button type="button" data-rk907-tool="split" id="rk907ToolSplit">◫ 원터치 분할</button>'
      + '<button type="button" data-rk907-tool="lock" id="rk907ToolLock">🔒 관리자 실행</button>'
      + (adm ? '<button type="button" data-rk907-tool="mode-customer" id="rk907ToolCust">👤 고객 화면</button>'
             + '<button type="button" data-rk907-tool="mode-driver" id="rk907ToolDrv">🚛 기사 화면</button>'
             + '<button type="button" data-rk907-tool="mode-control" id="rk907ToolCtrl">🛰 전체 상황실</button>' : '')
      + '</div>';
    if (card.getAttribute('data-sig') !== html) { card.innerHTML = html; card.setAttribute('data-sig', html); }
    paintSitCounts();
  }
  function paintSitCounts() {
    try {
      var adm = isAdmin();
      if (!adm) return;
      var n = sitCounts();
      var a = id('rk907CN'), b = id('rk907CA'), c = id('rk907CR'), d = id('rk907CD'), s = id('rk907SitSub');
      if (a) a.textContent = String(n.nw);
      if (b) b.textContent = String(n.asg);
      if (c) c.textContent = String(n.run);
      if (d) d.textContent = String(n.done);
      if (s) s.textContent = '관리자 · ' + (n.nw + n.asg + n.run + n.done) + '건';
    } catch (e) {}
  }
  function onSitTool(act) {
    /* v938 (242) — «원터치 분할·관리자 실행» 은 내 정보를 닫지 않고 그 위에 한 겹으로 연다
       (예전처럼 먼저 닫으면 history.back pop 이 새 화면 겹을 먹어 뒤로가기 1번에 홈으로 튕겼다).
       화면 모드 전환(mode-*)은 히스토리 겹이 아니라 기존처럼 내 정보를 닫고 전환한다. */
    var isMode = String(act || '').indexOf('mode-') === 0;
    if (isMode) { try { if (window.__rk101 && window.__rk101.close) window.__rk101.close(); } catch (e0) {} }
    else { try { if (window.__rk101 && typeof window.__rk101.subOpen === 'function') window.__rk101.subOpen(); } catch (eS0) {} }
    setTimeout(function () {
      try {
        if (act === 'split') { if (window.__rk906Split && window.__rk906Split.press) window.__rk906Split.press(); }
        else if (act === 'lock') { var f = id('rk99EntryFab'); if (f) f.click(); }
        else if (isMode) { try { window.__rk866.setMode(act.slice(5)); } catch (e1) {} }
      } catch (e2) {}
    }, 180);
  }
  function steerTick() {
    /* 홈 정리 — 순서 바꾸기 알약·3모드 탭·별 버튼 제거 */
    if (S.tick % 8 === 0) stripHomeExtras();
    var hf = homeFxActive();
    if (hf) H().setAttribute('data-rk907-home', '1'); else H().removeAttribute('data-rk907-home');
    /* 내 정보 «지금 돌아가는 상황» 카드 — 프로필 열림 감지 */
    var pf = id('rk101Profile'); var po = !!(pf && !pf.hidden);
    if (po) buildSitCard(); else if (S.sitOpen === true) { S.sitOpen = false; }
    S.sitOpen = po;
  }

  /* ── 토스트 ──────────────────────────────────────────────────────────── */
  function toast(tx, ms) {
    var t = id('rk907Toast'); if (!t) { try { var c = document.createElement('div'); c.id = 'rk907Toast'; document.body.appendChild(c); t = c; } catch (e) { return; } }
    t.textContent = tx; t.classList.add('is-on'); S.toastAt = now() + (ms || 2600);
  }

  /* ── 클릭 위임(상황실·기사) ───────────────────────────────────────────── */
  function onCtrlClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk907SitCard [data-rk907-tool]')) { var tb = t.closest('[data-rk907-tool]'); onSitTool(tb.getAttribute('data-rk907-tool')); return; }
    if (t.closest('#rk866DonePip')) {
      /* v906 «관제 미니창» 1탭 → 실시간 관제(3/3) 유지 · 홈 튕김 0:
         rk866 이 이미 __rk906PipTap·closeG67 한 뒤 — rk867 on67Closed 가 cleanToPip(홈) 하지 않게 «방금 닫힘» 표시 */
      try {
        var cc = String((S.cust && S.cust.code) || custCode() || '');
        window.__rk906PipTap = { at: now(), code: cc };
        /* rk86 은 900ms 미만을 «자동닫힘(홈 정리)»으로, rk867 은 2500ms 미만+fromPipTap 이면 «관제 직행»으로 판정 →
           1000ms 전 시각으로 표시해 홈 정리 0 · 관제 직행 유지 */
        window.__rk67Closed = { code: cc, at: now() - 1000 };
      } catch (eP) {}
      return;
    }
    if (t.closest('#rk907Back')) { e.preventDefault(); try { window.__rk866.setMode('customer'); } catch (e0) { setLocalMode('customer'); } return; }
    if (t.closest('#rk907Notify')) { e.preventDefault(); askNotify(); return; }
    if (t.closest('#rk907GoDrv')) { e.preventDefault(); try { window.__rk866.setMode('driver'); } catch (eG0) { setLocalMode('driver'); } return; }
    if (t.closest('#rk907Loc')) {
      e.preventDefault();
      try { var lb = q('#rk907Loc span'); if (lb) lb.textContent = shortLoc(S.loc) || '위치'; } catch (eL) {}
      return;
    }
    var tb = t.closest('[data-rk907-tab]');
    if (tb) {
      e.preventDefault(); S.view = tb.getAttribute('data-rk907-tab');
      var c = id('rk907Ctrl'); if (c) c.setAttribute('data-view', S.view);
      qa('#rk907Tabs button').forEach(function (b) { b.classList.toggle('is-on', b === tb); });
      try { window.__rk907View = { view: S.view, at: now() }; } catch (e1) {}
      ensureLeaflet(function () { paintMaps(); });
      return;
    }
    var pb = t.closest('[data-rk907-pbar]');
    if (pb) { e.preventDefault(); var pn = pb.getAttribute('data-rk907-pbar'); S.partnerOpen[pn] = !S.partnerOpen[pn]; vibrate(8); renderCtrl(); return; }
    var fh = t.closest('[data-rk907-fold]');
    if (fh) { e.preventDefault(); e.stopPropagation(); var k = fh.getAttribute('data-rk907-fold'); S.folds[k] = !S.folds[k]; vibrate(8); renderCtrl(); return; }
    var cp = t.closest('[data-rk907-copy]');
    if (cp) {
      e.preventDefault(); e.stopPropagation();
      var cid = cp.getAttribute('data-rk907-id'); var codeEl = id('rk907Link-' + cid);
      var link = codeEl ? clean(codeEl.textContent) : driverLink(cid);
      try { link = new URL(link, location.href).href; } catch (e2) {}
      copyText(link, '기사용 링크 복사됨'); return;
    }
    var ab = t.closest('[data-rk907-act]');
    if (ab) {
      e.preventDefault(); e.stopPropagation();
      var act = ab.getAttribute('data-rk907-act');
      doAction(act, ab.getAttribute('data-rk907-id'));
      return;
    }
    var stop = t.closest('[data-rk907-stop]'); if (stop) return;
    var card = t.closest('[data-rk907-card]');
    if (card) {
      var cid2 = card.getAttribute('data-rk907-card');
      S.selId = String(cid2);
      try { window.__rk907Sel = { id: S.selId, at: now() }; } catch (e3) {}
      /* 카드 탭 = 고객 지도 핀 위치로 선택(지도·기사 칸 갱신) */
      qa('#rk907Ctrl .rk907-card').forEach(function (x) { x.classList.toggle('is-sel', x === card); });
      paintMaps(); renderCtrl();
      return;
    }
  }
  function onSheetClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk907Sheet') && !t.closest('.sheet')) { closeSheet(); return; }
    if (t.closest('[data-rk907-shx]')) { closeSheet(); return; }
    var dp = t.closest('[data-rk907-drvpick]');
    if (dp) { S.picker.sel = dp.getAttribute('data-rk907-drvpick'); renderSheet(); return; }
    if (t.closest('#rk907AssignGo')) { assignGo(); return; }
    if (t.closest('#rk907CopyMsg')) { var ta = id('rk907ShareMsg'); copyText(ta ? ta.value : '', '문자·카톡 링크 복사됨'); return; }
    if (t.closest('#rk907CopyLink')) { copyText(new URL(driverLink(S.picker.id), location.href).href, '기사용 링크만 복사됨'); return; }
  }
  function closeSheet() { var sh = id('rk907Sheet'); if (sh) sh.hidden = true; S.sheetMode = ''; S.deliver = null; }
  function onDrvClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk907DrvBack')) { e.preventDefault(); try { window.__rk866.setMode('customer'); } catch (e0) { setLocalMode('customer'); } return; }
    if (t.closest('#rk907GoCtrl')) { e.preventDefault(); try { window.__rk866.setMode('control'); } catch (eG1) { setLocalMode('control'); } return; }
    if (t.closest('#rk907DrvOnline')) { e.preventDefault(); S.drvOnline = !S.drvOnline; lsSet('rk907_drv_online_v1', S.drvOnline ? '1' : '0'); vibrate(8); renderDrv(); return; }
    var da = t.closest('[data-rk907-drvact]');
    if (da) {
      e.preventDefault(); var act = da.getAttribute('data-rk907-drvact'), idv = da.getAttribute('data-rk907-id');
      if (act === 'take') {
        if (!S.drvOnline) { toast('일시정지 중이에요 — 온라인으로 바꾸면 콜을 받아요'); return; }
        var self = driverRoster()[0];
        apiPost('/api/dispatch/status', { id: idv, status: 'ASSIGNED', driver: { id: self.id, name: self.name, phone: self.phone, vehicle: self.vehicle, member: !!self.member } }).then(function (x) {
          if (x.s === 200 && x.j && x.j.ok) { var it = findItem(idv); if (it) { it.status = 'ASSIGNED'; it.driver = self; } toast('콜 수락 완료 · #' + idv); vibrate(10); refreshList(); renderDrv(); renderCtrl(); }
          else toast('콜 수락 실패 — ' + ((x.j && x.j.error) || x.s));
        })['catch'](function () { toast('콜 수락 실패 — 연결을 확인해 주세요'); });
      } else if (act === 'end') { doAction('done', idv); }
      return;
    }
  }

  /* ── 주기 틱 ─────────────────────────────────────────────────────────── */
  function tick() {
    S.tick++;
    try {
      ensureBadges();
      var m = H().getAttribute('data-rk866-mode') || 'customer';
      if (m !== S.mode) { S.mode = m; applyMode(); if (m === 'control' || m === 'driver') { S.view = S.view || 'list'; refreshList(); } }
      /* URL ?control=1&id= 직행 */
      if (S.mode === 'control' && S.focusId && S.loaded) syncControlFocus();
      /* 요금표 FAB 접기 */
      var fee = false; try { fee = ['fee', 'simpfee', 'docset'].indexOf((window.__talk && window.__talk.state && window.__talk.state.view) || '') >= 0; } catch (e0) {}
      if (fee) H().setAttribute('data-rk907-fee', '1'); else H().removeAttribute('data-rk907-fee');
      /* 위치 표시(상황실·기사) */
      if (S.mode === 'control' || S.mode === 'driver') {
        var l = clean(S.loc || '');
        if (!l) { try { l = clean(window.__goNowAddr || ''); } catch (e1) {} }
        if (!l && S.tick % 20 === 0) fetchLoc();
      }
      /* 관리자 전역 폴링 — 상황실을 안 열어도 새 접수 감지 */
      if (isAdmin() && document.visibilityState !== 'hidden') {
        var iv = (S.mode === 'control' || S.mode === 'driver') ? 2000 : 4000;
        if (now() - S.listAt > iv) refreshList();
      }
      /* 고객 상태 2초 조회 + rk67 */
      ensureCustDom(); bindCustStatic();
      /* 구난동의서 화면 FAB 숨김 표시 */
      var k122 = false; try { k122 = !!(window.__rk122 && window.__rk122.state && window.__rk122.state().open); } catch (eK122) {}
      if (k122) H().setAttribute('data-rk907-consent', '1'); else H().removeAttribute('data-rk907-consent');
      /* rk67 attr 유지 보조 */
      var st = rk67State();
      if (st && st.open && !goNowOpen()) { /* goNow가 닫히면 rk67도 정리 */ try { window.__rk67.close(); } catch (e2) {} }
      steerTick();
      custTick();
      try { var chN = id('dvStageChip'); if (chN && chN.style.getPropertyValue('white-space') !== 'nowrap') chN.style.setProperty('white-space', 'nowrap', 'important'); } catch (eChN) {}
      /* 구슬 레키 자동 빈자리 배치(약 0.55초마다 · 화면 전환 시 즉시) */
      if ((S._orbForce || S.tick % 4 === 0) && now() - (S.orbAt || 0) > 320) { S._orbForce = false; S.orbAt = now(); autoPlaceOrb(); autoPlacePip(); }
      /* 토스트 내림 */
      var tt = id('rk907Toast'); if (tt && tt.classList.contains('is-on') && S.toastAt && now() > S.toastAt) tt.classList.remove('is-on');
    } catch (e) {}
  }
  function fetchLoc() {
    try {
      if (!navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition(function (p) {
        var la = p.coords.latitude, ln = p.coords.longitude;
        fetch('https://rekka-fleet.mokis6440.workers.dev/api/geo/where?lat=' + la + '&lng=' + ln).then(function (r) { return r.json(); }).then(function (j) {
          var nm = clean([(j && (j.city || j.province || '')), (j && (j.gu || '')), (j && (j.name || j.dong || ''))].filter(Boolean).join(' '));
          if (nm) { S.loc = nm; paintLocAll(); }
        })['catch'](function () {});
      }, function () {}, { enableHighAccuracy: false, timeout: 5000, maximumAge: 60000 });
    } catch (e) {}
  }
  function paintLocAll() {
    var l = q('#rk907Loc span'); if (l) l.textContent = shortLoc(S.loc) || '위치';
    var d = q('#rk907DrvLoc span'); if (d) d.textContent = clean(S.loc || '') || '위치 확인 중…';
  }

  function init() {
    blockFakeAssignTimer();
    ensureCtrl(); ensureDrv(); ensureBadges();
    H().setAttribute('data-rk907', '1');
    document.addEventListener('click', onCtrlClick, true);
    document.addEventListener('click', onSheetClick, true);
    document.addEventListener('click', onDrvClick, true);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && isAdmin()) refreshList(); });
    /* 구슬 손으로 끌기 중에는 자동 배치 양보 */
    document.addEventListener('pointerdown', function (e) { try { if (e.target && e.target.closest && e.target.closest('#rkOrb')) S.orbDragAt = now(); } catch (e0) {} }, true);
    document.addEventListener('pointerup', function () { if (S.orbDragAt && now() - S.orbDragAt < 600) S.orbDragAt = now(); }, true);
    /* 화면 전환(단계·모드·시트) 때 즉시 재배치 */
    try { new MutationObserver(function () { S._orbForce = true; }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-rk67', 'data-rk67-stage', 'data-rk866-mode', 'data-rk907-fee'], subtree: false }); } catch (eM) {}
    try { new MutationObserver(function () { S._orbForce = true; }).observe(document.body, { childList: true, subtree: true }); } catch (eM2) {}
    paintNotifyBtn(); paintLocAll();
    if (isAdmin()) refreshList();
    tick();
    setInterval(tick, 140);
    setInterval(function () { if (isAdmin() && document.visibilityState !== 'hidden' && S.mode !== 'control' && S.mode !== 'driver' && now() - S.listAt > 4000) refreshList(); }, 1200);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.__rk907 = {
    v: V, api: API,
    state: function () {
      return {
        v: V, mode: S.mode, admin: isAdmin(), unack: S.unack || 0, count: (S.items || []).length, listAt: S.listAt, listErr: S.listErr,
        view: S.view, selId: S.selId, picker: S.picker, sheetMode: S.sheetMode, deliver: S.deliver ? { id: S.deliver.id, driver: S.deliver.driver } : null,
        partnerOpen: S.partnerOpen, folds: S.folds, mapMode: S.mapMode, notifyPerm: S.notifyPerm,
        cust: { code: S.cust.code, status: S.cust.status, at: S.cust.at, item: S.cust.item, err: S.cust.err },
        lastAlert: S.lastAlert, drvOnline: S.drvOnline, ack: Object.keys(S.ack).length
      };
    },
    items: function () { return (S.items || []).slice(); },
    refresh: function () { refreshList(); },
    openControl: function (idv) { openControlWith(idv); },
    openDriver: function () { try { window.__rk866.setMode('driver'); } catch (e) { setLocalMode('driver'); } },
    setView: function (v) { S.view = v; var c = id('rk907Ctrl'); if (c) c.setAttribute('data-view', v); qa('#rk907Tabs button').forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-rk907-tab') === v); }); ensureLeaflet(function () { paintMaps(); }); },
    customer: function () { return { status: S.cust.status, item: S.cust.item, code: S.cust.code, mapMode: S.mapMode, at: S.cust.at }; },
    pollCust: function () { pollCust(true); },
    orb: function () { return { st: S.orb || null, overlap: orbOverlapCount(), attr: H().getAttribute('data-rk907-orb') || '', cls: (id('rkOrb') || {}).className || '' }; },
    orbPlace: function () { autoPlaceOrb(true); return S.orb || null; },
    sit: function () { paintSitCounts(); var c = id('rk907SitCard'); return c ? { exists: true, admin: c.getAttribute('data-admin') === '1', txt: c.innerText.replace(/\s+/g, ' '), counts: sitCounts(), tools: Array.prototype.map.call(c.querySelectorAll('[data-rk907-tool]'), function (b) { return b.getAttribute('data-rk907-tool'); }) } : { exists: false }; },
    stripHomeExtras: stripHomeExtras,
    meBadge: function () {
      var tb = q('#rk101Tab .rk101-tb[data-tab="profile"]');
      var t = id('rk909MeOutNum'), hl = id('rk907MeHalo');
      var rr = t ? t.getBoundingClientRect() : null;
      var tcs = t ? getComputedStyle(t) : null;
      return { level: Number(tb ? (tb.getAttribute('data-rk907-melvl') || 0) : 0), text: t ? t.textContent : '',
        aria: tb ? tb.getAttribute('aria-label') : '', haloDisp: hl ? getComputedStyle(hl).display : null,
        unack: S.unack || 0,
        inText: !!id('rk907MeNum'),
        out: t ? { disp: tcs.display, w: Math.round(rr.width * 10) / 10, h: Math.round(rr.height * 10) / 10, bg: tcs.backgroundColor, color: tcs.color, border: tcs.borderTopWidth, font: tcs.fontWeight, fs: tcs.fontSize,
          rect: [Math.round(rr.left * 10) / 10, Math.round(rr.top * 10) / 10, Math.round(rr.right * 10) / 10, Math.round(rr.bottom * 10) / 10] } : null };
    },
    orbDebug: function () { var sc = orbScopes(); var ob = orbObstacles(sc); return { scopes: sc.map(function (x) { return x.id || x.tagName; }), n: ob.length, sample: ob.slice(0, 8) }; },
    orbOverlap: orbOverlapCount,
    pip: function () { S.pipHits = []; var ov = pipOverlapCount(); var pp = id('rk866Pip'); var rr = pp ? pp.getBoundingClientRect() : null; return { overlap: ov, hits: S.pipHits || [], rect: rr ? [Math.round(rr.left), Math.round(rr.top), Math.round(rr.width), Math.round(rr.height)] : null, st: S.pip || null, attr: H().getAttribute('data-rk907-pip') || '' }; },
    toast: toast
  };
})();
