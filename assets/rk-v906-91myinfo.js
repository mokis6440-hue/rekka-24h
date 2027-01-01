/*! rk-v906-91myinfo.js — 91번 «내 정보 = 나만 보는 자동 관제 + 내 자료 모음»
   ───────────────────────────────────────────────────────────────────────────────
   [로컬 미리보기 전용 — 커밋·푸시·배포 없음]  새 파일 독립 추가 (기존 파일 수정 0 · talk.html 2줄만 추가)
   91번 (2026-12-31 08:30 통화) 목인수 님 지시:
     "기사 가는 거. 고객 위치 다. 내 정보에다가 넣어놔라."
     "내 정보는 나밖에 못 보잖아. 관리자를 하지 말고 내 정보 들어가면 나는 내 거는 자동으로 해놔라."
     "메뉴 찾아서 들어가기 힘드니까 그냥 내 정보에다 딱 넣어놔. 내 거는 다 넣어놔라, 자동으로 다."
   ───────────────────────────────────────────────────────────────────────────────
   · 내 정보(#rk101Profile · #rkHubHubBody) 맨 위에 카드 2장을 자동으로 끼워 넣는다.
     ① 관리자(4984 · localStorage rk_admin_key_v1='4984' 또는 talk.state.adminUnlocked):
          - 내 출동 관제: 기사 이동 위치 + 고객 위치를 자체 SVG 관제 지도에 실시간 표시
              · 고객 접수(위치)  ← GET /api/dispatch/list?limit=100  (X-Rekka-Key: 4984)  [기존 66번 접수함 그대로]
              · 기사 위치(이동)  ← POST /api/admin/dispatch/login {pin:'4984'} → GET /api/admin/dispatch (X-Rekka-Admin: token)
                                      [기존 워커 전국 관제 API 그대로 · locOn=1 인 출동회원/기사만]
              · 배정된 고객 ↔ 가장 가까운 기사 이동선(점선) + 남은 거리 · 예상 시간
              · 1탭: [관제 상황실 열기] → 기존 __talk.runGlassItem('전국 관제 상황실'), [전국 관제 지도] → '전국 관제'
          - 내 자료 모음: 청구·견적 / 내 작업일보 / 라이드 청구·정산 / 출동 내역 — 건수 요약 + 1탭 바로가기
              · 청구·견적  ← 기존 __talk.rk819Quotes() (rk819_quotes_v1) — 앱에 이미 저장된 본인 견적/청구 기록
              · 내 작업일보 ← 이 폰 localStorage wl_entry_* (기존 work-log 미니앱 저장 그대로)
              · 라이드 정산 ← 이 폰 localStorage entry_ids / entry_* (기존 ride-ledger 저장 그대로)
              · 출동 내역  ← 위 /api/dispatch/list 의 total · 오늘 건수
              · 1탭 바로가기 → 기존 __talk.runGlassItem('청구서·견적서' | '내 작업일보' | '라이드 청구·정산' | '전국 관제 상황실')
              · 내부 단가 · 마진 · 회원결재 · 계좌 번호는 표시하지 않는다(0%).
     ② 일반 사용자(비관리자):
          - 내 출동 현황: 이 폰에 저장된 «내 접수»(rk815t_receipt_v1 · rk866_last_receipt_v1)만 표시
          - 관리자 API 호출 0 · 관리자 자료 DOM 0(내 자료 카드 자체를 만들지 않음) · 타인 위치·자료 0
   · 열림 감지: #rk101Profile hidden 속성 MutationObserver + 0.45초 티커(이중 안전)
   · 열려 있는 동안만 5초마다 자동 갱신(닫으면 폴링 중지)
   검증 API: window.__rk91 = { version, state(), refresh(), adminData(), go(label) }
   ─────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk91) return;

  var VER = '91';
  var PIN = '4984';
  var API = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var GEO = 'https://rekka-fleet.mokis6440.workers.dev/api/geo/where';
  var POLL_MS = 5000;
  var FETCH_MS = 8000;

  var S = {
    built: false, mode: '', open: false, opens: 0, busy: false, lastTryAt: 0, lastAt: 0,
    lastOk: false, listOk: false, memOk: false, list: [], listTotal: 0, members: [],
    token: '', trails: {}, clicks: {}, errs: [], ticks: 0, paintSeq: 0, sigMap: '', sigDocs: '', geo: {}
  };

  /* ── 작은 도우미 ─────────────────────────────────────────────────────── */
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function qa(sel, root) { try { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); } catch (e) { return []; } }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function cut(v, n) { var s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function won(n) { return Number(n || 0).toLocaleString('ko-KR'); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function lsJson(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function km(a, b) {
    if (!a || !b) return 1e9;
    var R = 6371, dLa = (b.lat - a.lat) * Math.PI / 180, dLn = (b.lng - a.lng) * Math.PI / 180;
    var s = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLn / 2) * Math.sin(dLn / 2);
    return 2 * R * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
  }
  function validLL(lat, lng) { return isFinite(lat) && isFinite(lng) && Math.abs(lat) > 0.5 && Math.abs(lng) > 0.5 && Math.abs(lat) <= 90 && Math.abs(lng) <= 180; }
  function validPoint(o) { return !!o && validLL(Number(o.lat), Number(o.lng)); }

  function isAdmin() {
    try { if (localStorage.getItem('rk_admin_key_v1') === PIN) return true; } catch (e0) {}
    try { var st = window.__talk && window.__talk.state; if (st && st.adminUnlocked) return true; } catch (e1) {}
    return false;
  }
  function logErr(tag, e) { try { S.errs.push(String(tag) + ':' + String((e && e.message) || e).slice(0, 80)); if (S.errs.length > 8) S.errs.shift(); } catch (e0) {} }

  /* 기존 메뉴 화면 열기 — 있는 그대로 재사용(새 화면 0) */
  function closeProfile() { try { if (window.__rk101 && typeof window.__rk101.close === 'function') window.__rk101.close(); } catch (e0) {} }
  var SAY = { '청구서·견적서': '청구 견적 열어줘', '내 작업일보': '작업일보 열어줘', '라이드 청구·정산': '라이드 청구 열어줘' };
  function go(label) {
    label = String(label || '');
    S.clicks[label] = (S.clicks[label] || 0) + 1;
    if (label === '__me_control') {
      /* v922 (169) — 옛 바로출동 3화면 마법사 삭제 → 고객은 v918 내 위치·출동차 한 화면 지도로 */
      closeProfile();
      try {
        var rc = myReceipt();
        if (rc && window.__rkV918 && typeof window.__rkV918.openCustomer === 'function' && validLL(Number(rc.lat), Number(rc.lng))) {
          var d = rc.driver || {}; var dla = Number(d.lat), dln = Number(d.lng);
          window.__rkV918.openCustomer({ my: { lat: Number(rc.lat), lng: Number(rc.lng) },
            driver: (validLL(dla, dln) ? { lat: dla, lng: dln, name: d.name || '', vehicle: d.vehicle_no || '', phone: d.phone || '' } : null),
            type: '', symptom: rc.sym || '출동' });
          return true;
        }
      } catch (eC918) { logErr('me_control', eC918); }
      try { if (window.__rk867 && typeof window.__rk867.openWip === 'function' && window.__rk867.openWip()) return true; } catch (eW) {}
      try { window.__talk.openGoNow && window.__talk.openGoNow({}); } catch (e0) {}
      return true;
    }
    if (label === '__me_dispatch') { closeProfile(); try { if (window.__rk867 && typeof window.__rk867.openWip === 'function' && window.__rk867.openWip()) return true; } catch (eW2) {} try { window.__talk.openGoNow && window.__talk.openGoNow({}); } catch (e2) {} return true; }
    if (!isAdmin()) return false;   /* 관리자 전용 화면은 관리자만(이중 잠금) */
    /* v922 (167) — 옛 «전국 관제 / 전국 관제 상황실(공개 라이브 전국관제)» 삭제 → v918 새 전국 관제 지도·상황실로 직행
       v938 (242) — 내 정보를 먼저 닫지 않는다(닫으면 history.back pop 이 새 겹을 먹어 뒤로가기 1번에 홈으로 튕김).
       내 정보 겹 위에 지도를 한 겹으로 올려 → 뒤로 1번 = 지도 닫힘 → 내 정보 복귀 */
    if (label === '전국 관제 상황실' || label === 'v918:room' || label === '전국 관제' || label === 'v918:map') {
      var tab918 = /상황실|room/.test(label) ? 'room' : 'map';
      try { if (window.__rkV918 && typeof window.__rkV918.open === 'function') return window.__rkV918.open(tab918) !== false; } catch (e918) { logErr('go918', e918); }
      return false;
    }
    /* v938 (242) — 관리자 자료 타일(청구·견적 / 내 작업일보 / 라이드 청구·정산):
       내 정보는 스택에 남긴 채 화면만 잠시 가리고(subOpen) 하위 화면을 연다.
       → 하위 화면을 닫으면(뒤로가기·✕) talk-mode rkStackPop 이 내 정보를 다시 보여 준다. */
    try { if (window.__rk101 && typeof window.__rk101.subOpen === 'function') window.__rk101.subOpen(); } catch (eSO91) {}
    try {
      if (window.__talk && typeof window.__talk.runGlassItem === 'function') {
        if (window.__talk.runGlassItem(label)) return true;
      }
    } catch (e3) { logErr('go', e3); }
    try { if (window.__talk && SAY[label] && typeof window.__talk.handleUserText === 'function') { window.__talk.handleUserText(SAY[label]); return true; } } catch (e4) { logErr('go2', e4); }
    try { if (window.__rk101 && typeof window.__rk101.subReveal === 'function') window.__rk101.subReveal('go-fail'); } catch (eSR91) {}
    return false;
  }

  /* ── 아이콘 (최신 선 SVG) ─────────────────────────────────────────────── */
  var IC = {
    radar: '<svg class="rk91-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.2"/><path d="M12 12l5.2-5.2"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/></svg>',
    truck: '<svg class="rk91-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 6.5h11v10h-11z"/><path d="M13.5 10h4l3.2 3.2v3.3h-7.2z"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/></svg>',
    receipt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg>',
    note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 4h13v16h-13z"/><path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4.5"/></svg>',
    money: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M8.8 8l3.2 4 3.2-4M9 12.2h6M9 15h6M12 12v5.4"/></svg>',
    dispatch: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6.5h11v10H3z"/><path d="M14 9.5h4l3 3v4h-7z"/><circle cx="7" cy="18" r="1.7"/><circle cx="17" cy="18" r="1.7"/></svg>',
    map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s6.2-5.8 6.2-10.5A6.2 6.2 0 0 0 5.8 10.5C5.8 15.2 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.2"/></svg>',
    car: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 13l1.8-5.2A2 2 0 0 1 7.7 6.5h8.6a2 2 0 0 1 1.9 1.3L20 13v4.5h-2.2v-1.4H6.2v1.4H4z"/><circle cx="7.5" cy="14.5" r="1.1"/><circle cx="16.5" cy="14.5" r="1.1"/></svg>'
  };

  /* ══ 데이터 — 관리자: 기존 워커 API 그대로 / 일반: 이 폰 저장소만 ════════ */
  function fetchJson(url, opt, ms) {
    var ac = null, to = null;
    opt = opt || {};
    try { if (typeof AbortController === 'function') { ac = new AbortController(); opt.signal = ac.signal; to = setTimeout(function () { try { ac.abort(); } catch (e0) {} }, ms || FETCH_MS); } } catch (e1) {}
    return fetch(url, opt).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, status: r.status, j: j || {} }; });
    })['finally'](function () { if (to) clearTimeout(to); });
  }
  function ensureToken() {
    if (S.token) return Promise.resolve(S.token);
    return fetchJson(API + '/api/admin/dispatch/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin: PIN }), cache: 'no-store' })
      .then(function (r) { if (r.ok && r.j && r.j.token) { S.token = String(r.j.token); return S.token; } return ''; })
      .catch(function () { return ''; });
  }
  function applyMembers(r) {
    if (r && r.ok && r.j && r.j.ok && Array.isArray(r.j.items)) { S.members = r.j.items; S.memOk = true; return true; }
    S.memOk = false; return false;
  }
  function refreshAdmin() {
    if (!isAdmin()) { S.list = []; S.members = []; S.token = ''; return; }
    if (S.busy) return;
    S.busy = true; S.lastTryAt = Date.now();
    var t0 = Date.now();
    var pList = fetchJson(API + '/api/dispatch/list?limit=100', { headers: { 'X-Rekka-Key': PIN }, cache: 'no-store' })
      .then(function (r) {
        if (r.ok && r.j && r.j.ok && Array.isArray(r.j.items)) {
          S.list = r.j.items; S.listTotal = num(r.j.total) || S.list.length; S.listOk = true; return true;
        }
        S.listOk = false; return false;
      })['catch'](function (e) { logErr('list', e); S.listOk = false; return false; });
    var pMem = ensureToken().then(function (tok) {
      if (!tok) return false;
      return fetchJson(API + '/api/admin/dispatch', { headers: { 'X-Rekka-Admin': tok }, cache: 'no-store' }).then(function (r) {
        if (r.status === 401) {
          S.token = '';
          return ensureToken().then(function (t2) {
            if (!t2) { S.memOk = false; return false; }
            return fetchJson(API + '/api/admin/dispatch', { headers: { 'X-Rekka-Admin': t2 }, cache: 'no-store' }).then(applyMembers)['catch'](function () { S.memOk = false; return false; });
          });
        }
        return applyMembers(r);
      });
    })['catch'](function (e) { logErr('mem', e); S.memOk = false; return false; });
    Promise.all([pList, pMem]).then(function (res) {
      S.busy = false; S.lastAt = Date.now();
      S.lastOk = !!(res[0] || res[1]);
      if (res[1]) pushTrails();
      if (S.mode === 'admin') { paintAdmin(); paintDocs(); }
    })['catch'](function (e) { logErr('all', e); S.busy = false; });
  }

  function driversOnline() {
    var out = [], a = S.members || [];
    for (var i = 0; i < a.length; i++) {
      var m = a[i]; if (!m) continue;
      if (Number(m.disabled) === 1) continue;
      if (Number(m.locOn) !== 1) continue;
      if (!validLL(Number(m.lat), Number(m.lng))) continue;
      out.push({ id: String(m.id || ('d' + i)), name: String(m.name || '기사'), plate: String(m.vehicleNo || m.truck || ''), lat: Number(m.lat), lng: Number(m.lng), at: m.locUpdatedAt || '', area: String(m.addr || m.area || '') });
    }
    return out;
  }
  function customersActive() {
    var out = [], a = S.list || [];
    for (var i = 0; i < a.length; i++) {
      var it = a[i]; if (!it) continue;
      var st = String(it.status || 'NEW').toUpperCase();
      if (st !== 'NEW' && st !== 'ASSIGNED') continue;
      if (!validLL(Number(it.lat), Number(it.lng))) continue;
      out.push({ id: String(it.id || it.code || i), code: String(it.code || it.id || ''), sym: String(it.symptom || '출동'), addr: String(it.addr_ko || ''), status: st, at: num(it.at), ts: String(it.ts || ''), lat: Number(it.lat), lng: Number(it.lng) });
    }
    return out;
  }
  function pushTrails() {
    var drv = driversOnline(), keep = {};
    for (var i = 0; i < drv.length; i++) {
      var d = drv[i]; keep[d.id] = 1;
      var tr = S.trails[d.id] || [];
      var last = tr[tr.length - 1];
      if (!last || km(last, d) > 0.03) { tr.push({ lat: d.lat, lng: d.lng, at: Date.now() }); if (tr.length > 6) tr.shift(); }
      S.trails[d.id] = tr;
    }
    for (var k in S.trails) if (S.trails.hasOwnProperty(k) && !keep[k]) delete S.trails[k];
  }
  function nearestDriver(drv, c) {
    var best = null, bd = 1e9;
    for (var i = 0; i < drv.length; i++) { var d = km(drv[i], c); if (d < bd) { bd = d; best = drv[i]; } }
    return best ? { d: best, km: bd } : null;
  }

  /* 이 폰에 저장된 «내 자료» (관리자 본인 기록) */
  function loadQuotes() {
    try { if (window.__talk && typeof window.__talk.rk819Quotes === 'function') { var a = window.__talk.rk819Quotes(); if (Object.prototype.toString.call(a) === '[object Array]') return a; } } catch (e0) {}
    var b = lsJson('rk819_quotes_v1', []); return Object.prototype.toString.call(b) === '[object Array]' ? b : [];
  }
  function loadWorklog() {
    var out = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i); if (!k || k.indexOf('wl_entry_') !== 0) continue;
        var o = lsJson(k, null); if (o && o.id) out.push(o);
      }
    } catch (e0) {}
    out.sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')) || String(b.id || '').localeCompare(String(a.id || '')); });
    return out;
  }
  function loadRide() {
    var out = [], ids = lsJson('entry_ids', null), seen = {};
    try {
      if (Object.prototype.toString.call(ids) === '[object Array]') {
        for (var i = 0; i < ids.length; i++) { var o = lsJson('entry_' + ids[i], null); if (o && o.id) { out.push(o); seen[o.id] = 1; } }
      }
      for (var j = 0; j < localStorage.length; j++) {
        var k = localStorage.key(j); if (!k || k.indexOf('entry_') !== 0) continue;
        var id2 = k.slice(6); if (seen[id2]) continue;
        var o2 = lsJson(k, null); if (o2 && o2.id) { out.push(o2); seen[o2.id] = 1; }
      }
    } catch (e1) {}
    return out;
  }
  function docsState() {
    var now = new Date(), ym = now.getFullYear() + '-' + pad2(now.getMonth() + 1);
    var q = loadQuotes(), wl = loadWorklog(), ride = loadRide();
    var qSort = q.slice().sort(function (a, b) { return num(b.at) - num(a.at); });
    var lastQ = qSort[0] || null;
    var wlUnpaid = 0, wlMonth = 0;
    for (var i = 0; i < wl.length; i++) { if (!wl[i].paid) wlUnpaid++; if (String(wl[i].date || '').slice(0, 7) === ym) wlMonth++; }
    var rideMonth = 0;
    for (var j = 0; j < ride.length; j++) { if (String(ride[j].month || '').slice(0, 7) === ym) rideMonth++; }
    var qMonth = 0;
    for (var k = 0; k < q.length; k++) { if (String(q[k].date || '').slice(0, 7) === ym) qMonth++; }
    return {
      quotes: q.length, quotesMonth: qMonth, lastQuote: lastQ ? { date: String(lastQ.date || ''), total: num(lastQ.total), carNo: String(lastQ.carNo || '') } : null,
      worklog: wl.length, worklogUnpaid: wlUnpaid, worklogMonth: wlMonth,
      ride: ride.length, rideMonth: rideMonth,
      dispatchTotal: S.listTotal || 0, dispatchToday: dispatchTodayCount(), dispatchDone: dispatchDoneCount(), dispatchActive: customersActive().length
    };
  }
  function todayKst() {
    var d = new Date(Date.now() + 9 * 3600 * 1000);
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  }
  function dispatchTodayCount() {
    var y = todayKst(), n = 0, a = S.list || [];
    for (var i = 0; i < a.length; i++) { var ts = String((a[i] && a[i].ts) || ''); if (ts.slice(0, 10) === y) n++; }
    return n;
  }
  function dispatchDoneCount() {
    var n = 0, a = S.list || [];
    for (var i = 0; i < a.length; i++) { var st = String((a[i] && a[i].status) || '').toUpperCase(); if (st === 'DONE') n++; }
    return n;
  }

  /* 이 폰의 «내 접수» (일반 사용자 — 자기 것만) */
  function myReceipt() {
    var out = null;
    var r815 = lsJson('rk815t_receipt_v1', null);
    if (r815 && typeof r815 === 'object' && r815.code) {
      out = { code: String(r815.code), sym: String(r815.sym || '출동'), status: String(r815.status || ''), addr: String(r815.addr || ''), at: num(r815.at), driver: r815.driver || null, lat: Number(r815.lat), lng: Number(r815.lng) };
    }
    var r866 = lsJson('rk866_last_receipt_v1', null);
    if (r866 && r866.ok && r866.id) {
      if (!out || num(r866.at) > out.at) out = { code: String(r866.id), sym: String(r866.symptom || '출동'), status: String(r866.status || 'NEW'), addr: String(r866.addr_ko || ''), at: num(r866.at), driver: null, lat: null, lng: null };
    }
    return out;
  }
  /* 내 접수 좌표 → 한글 지명 (기존 geo/where 그대로 · 공개 조회) */
  function ensureGeo(code, lat, lng) {
    if (!validLL(lat, lng)) return;
    if (Object.prototype.hasOwnProperty.call(S.geo, code)) return;
    S.geo[code] = '';
    fetchJson(GEO + '?lat=' + encodeURIComponent(lat) + '&lng=' + encodeURIComponent(lng), { cache: 'no-store' }, 5000).then(function (r) {
      var j = r.j || {};
      var parts = [j.city || j.province || '', j.gu || '', j.name || j.dong || ''], uniq = [];
      for (var i = 0; i < parts.length; i++) { var pv = String(parts[i] || '').trim(); if (pv && uniq.indexOf(pv) < 0) uniq.push(pv); }
      var nm = uniq.join(' ').replace(/\s+/g, ' ').trim();
      S.geo[code] = nm || '';
      if (S.mode === 'user' && S.open) paintUser();
    })['catch'](function () { S.geo[code] = ''; });
  }
  var STATUS_LB = { searching: '기사 배정 대기', assigned: '기사 배정됨', moving: '기사 이동 중', working: '작업 중', done: '완료', NEW: '접수 대기', ASSIGNED: '기사 배정됨', DONE: '완료', CANCEL: '취소' };
  function hm(ms) { try { var d = new Date(num(ms)); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); } catch (e) { return ''; } }

  /* ══ 지도 — 자체 SVG 관제판(타일·외부 라이브러리 0) ═══════════════════════ */
  var MW = 360, MH = 200;
  function mapBg() {
    return '<defs>'
      + '<linearGradient id="rk91bgG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#071e33"/><stop offset=".55" stop-color="#0b2c48"/><stop offset="1" stop-color="#0e3a57"/></linearGradient>'
      + '<radialGradient id="rk91glowG" cx=".5" cy=".5" r=".62"><stop offset="0" stop-color="#38bdf8" stop-opacity=".18"/><stop offset="1" stop-color="#38bdf8" stop-opacity="0"/></radialGradient>'
      + '</defs>'
      + '<rect width="360" height="200" fill="url(#rk91bgG)"/>'
      + '<rect width="360" height="200" fill="url(#rk91glowG)"/>'
      + '<g fill="#103a5c" opacity=".72"><rect x="18" y="16" width="72" height="42" rx="7"/><rect x="120" y="12" width="88" height="36" rx="7"/><rect x="266" y="22" width="80" height="48" rx="7"/><rect x="30" y="124" width="94" height="60" rx="7"/><rect x="156" y="132" width="76" height="54" rx="7"/><rect x="272" y="124" width="70" height="58" rx="7"/></g>'
      + '<g fill="none" stroke="#1e5a82" stroke-linecap="round" opacity=".88">'
      + '<path d="M-10 100 C60 88 140 112 230 96 S330 84 372 102" stroke-width="11"/>'
      + '<path d="M92 -8 C100 50 78 120 96 210" stroke-width="9"/>'
      + '<path d="M242 -8 C232 60 256 130 246 210" stroke-width="9"/>'
      + '</g>'
      + '<g fill="none" stroke="#4ea3cf" stroke-linecap="round" opacity=".55" stroke-dasharray="2 9">'
      + '<path d="M-10 100 C60 88 140 112 230 96 S330 84 372 102" stroke-width="1.4"/>'
      + '<path d="M92 -8 C100 50 78 120 96 210" stroke-width="1.2"/>'
      + '<path d="M242 -8 C232 60 256 130 246 210" stroke-width="1.2"/>'
      + '</g>';
  }
  function makeProject(pts) {
    if (!pts.length) return null;
    var minLa = pts[0].lat, maxLa = pts[0].lat, minLn = pts[0].lng, maxLn = pts[0].lng;
    for (var i = 1; i < pts.length; i++) { minLa = Math.min(minLa, pts[i].lat); maxLa = Math.max(maxLa, pts[i].lat); minLn = Math.min(minLn, pts[i].lng); maxLn = Math.max(maxLn, pts[i].lng); }
    var cLa = (minLa + maxLa) / 2, cLn = (minLn + maxLn) / 2;
    var cos = Math.cos(cLa * Math.PI / 180) || 1;
    var spanX = (maxLn - minLn) * 111 * cos, spanY = (maxLa - minLa) * 111;
    var span = Math.max(spanX, spanY, 1.6) * 1.28;
    var sc = Math.min((MW - 76) / span, (MH - 62) / span);
    return function (lat, lng) {
      var x = MW / 2 + (lng - cLn) * 111 * cos * sc;
      var y = MH / 2 - (lat - cLa) * 111 * sc;
      x = Math.max(26, Math.min(MW - 26, x));
      y = Math.max(28, Math.min(MH - 28, y));
      return { x: x, y: y };
    };
  }
  function pathCurve(a, b) {
    var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    var dx = b.x - a.x, dy = b.y - a.y, len = Math.sqrt(dx * dx + dy * dy) || 1;
    var nx = -dy / len, ny = dx / len, bow = Math.min(26, len * 0.16);
    var cx = mx + nx * bow, cy = my + ny * bow;
    return 'M' + a.x.toFixed(1) + ' ' + a.y.toFixed(1) + ' Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + b.x.toFixed(1) + ' ' + b.y.toFixed(1);
  }
  function drawMap(drv, cust) {
    var svg = id('rk91Svg'); if (!svg) return { pts: 0 };
    var pts = [];
    var i;
    for (i = 0; i < drv.length; i++) pts.push({ lat: drv[i].lat, lng: drv[i].lng });
    for (i = 0; i < cust.length; i++) pts.push({ lat: cust[i].lat, lng: cust[i].lng });
    var h = mapBg();
    if (!pts.length) { svg.innerHTML = h; return { pts: 0 }; }
    var P = makeProject(pts);
    /* 이동 궤적(기사 위치가 움직인 최근 점들) */
    for (i = 0; i < drv.length; i++) {
      var tr = S.trails[drv[i].id] || [];
      if (tr.length >= 2) {
        var dstr = '';
        for (var t = 0; t < tr.length; t++) { var pp = P(tr[t].lat, tr[t].lng); dstr += (t ? ' L' : 'M') + pp.x.toFixed(1) + ' ' + pp.y.toFixed(1); }
        h += '<path class="rk91-trail" d="' + dstr + '"/>';
      }
    }
    /* 배정된 고객 ↔ 가장 가까운 기사 — 점선 이동선 + 남은 거리/예상 시간 */
    var links = [];
    for (i = 0; i < cust.length; i++) {
      if (cust[i].status !== 'ASSIGNED') continue;
      var nd = nearestDriver(drv, cust[i]);
      if (!nd) continue;
      var a = P(nd.d.lat, nd.d.lng), b = P(cust[i].lat, cust[i].lng);
      var dpath = pathCurve(a, b);
      h += '<path class="rk91-route-glow" d="' + dpath + '"/><path class="rk91-route" d="' + dpath + '"/>';
      var rkm = nd.km * 1.25, mins = Math.max(1, Math.round(rkm / 42 * 60));
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 - 7;
      h += '<text class="rk91-eta-lb" x="' + mx.toFixed(1) + '" y="' + my.toFixed(1) + '">' + (rkm < 1 ? Math.max(50, Math.round(rkm * 1000 / 10) * 10) + 'm' : rkm.toFixed(1) + 'km') + ' · 약 ' + mins + '분</text>';
      links.push({ cust: cust[i].id, drv: nd.d.id, km: rkm, min: mins });
    }
    /* 기사 핀 */
    for (i = 0; i < drv.length; i++) {
      var pd = P(drv[i].lat, drv[i].lng);
      h += '<g class="rk91-pin rk91-drv" data-rk91pin="drv" data-id="' + esc(drv[i].id) + '" transform="translate(' + pd.x.toFixed(1) + ',' + pd.y.toFixed(1) + ')">'
        + '<circle class="ring" r="12"/><circle class="c" r="12"/>'
        + '<circle cx="0" cy="-2" r="6.4" fill="#0ea5e9"/><path d="M-4.4 -4.6h3.4v4.6h-3.4z M-1 -2.6h2l1.4 1.6v1h-3.4z" fill="#fff"/><text class="lb" y="25">' + esc(cut(drv[i].name || '기사', 5)) + '</text></g>';
    }
    /* 고객 핀 */
    for (i = 0; i < cust.length; i++) {
      var pc = P(cust[i].lat, cust[i].lng);
      h += '<g class="rk91-pin rk91-cust' + (cust[i].status === 'ASSIGNED' ? ' is-assigned' : '') + '" data-rk91pin="cust" data-id="' + esc(cust[i].id) + '" transform="translate(' + pc.x.toFixed(1) + ',' + pc.y.toFixed(1) + ')">'
        + '<circle class="ring" r="12"/><circle class="c" r="12"/>'
        + '<circle cx="0" cy="-2" r="6.4" fill="#ef4444"/><path d="M-4 -2.6l1-2.2h6l1 2.2v2.6h-1v-1h-6v1h-1z" fill="#fff"/><text class="lb" y="25">#' + esc(cut(cust[i].code, 7)) + '</text></g>';
    }
    svg.innerHTML = h;
    try { window.__rk91LastMap = { at: Date.now(), drivers: drv.length, customers: cust.length, links: links.length, linksData: links }; } catch (e0) {}
    return { pts: pts.length, links: links };
  }

  /* ══ 화면 만들기 ═══════════════════════════════════════════════════════════ */
  function buildSkeleton() {
    var body = id('rkHubHubBody'); if (!body) return false;
    var cardA = id('rk91Card'), cardB = id('rk91Docs');
    if (!cardA) {
      cardA = document.createElement('section'); cardA.id = 'rk91Card'; cardA.className = 'rk101-pcard rk91-card'; cardA.setAttribute('aria-label', '내 출동 관제'); cardA.setAttribute('data-rk91', '1');
      body.insertBefore(cardA, body.firstChild);
    }
    if (!cardB) {
      cardB = document.createElement('section'); cardB.id = 'rk91Docs'; cardB.className = 'rk101-pcard rk91-card'; cardB.setAttribute('aria-label', '내 자료 모음'); cardB.setAttribute('data-rk91', '1');
      body.insertBefore(cardB, cardA.nextSibling);
    }
    if (S.mode === 'admin') {
      cardA.innerHTML =
        '<div class="rk91-hd">' + IC.radar + '<b>내 출동 관제</b><span class="rk91-auto is-adm">관리자 자동</span>'
        + '<span class="rk91-live is-off" id="rk91Live"><i></i><span id="rk91LiveTx">연결 중</span></span></div>'
        + '<div class="rk91-mapbox" id="rk91MapBox">'
        + '<svg id="rk91Svg" viewBox="0 0 ' + MW + ' ' + MH + '" preserveAspectRatio="xMidYMid slice" role="img" aria-label="기사 이동 위치와 고객 위치 관제 지도"></svg>'
        + '<span class="rk91-mapchip is-off" id="rk91MapChip"><i></i><span id="rk91MapChipTx">불러오는 중…</span></span>'
        + '<div class="rk91-map-empty" id="rk91MapEmpty" hidden><b>지금 표시할 기사 · 고객 위치가 없어요</b><span>위치를 켠 기사님이나 새 접수가 들어오면 여기에 자동으로 떠요.</span></div>'
        + '<span class="rk91-map-tag">관제 지도 · 5초 자동 갱신</span>'
        + '</div>'
        + '<div class="rk91-stat" id="rk91Stat"></div>'
        + '<div class="rk91-list" id="rk91List"></div>'
        + '<div class="rk91-acts">'
        + '<button type="button" class="rk101-btn is-primary" data-rk91go="v918:room">' + IC.radar + '<span>관제 상황실 열기</span></button>'
        + '<button type="button" class="rk101-btn" data-rk91go="v918:map">' + IC.map + '<span>전국 관제 지도</span></button>'
        + '</div>';
      cardB.hidden = false;
      cardB.innerHTML =
        '<div class="rk91-hd">' + IC.note + '<b>내 자료 모음</b><span class="rk91-auto is-adm">자동</span><span class="rk91-sync" id="rk91DocsSync"></span></div>'
        + '<div class="rk91-tiles" id="rk91Tiles">'
        + tileHtml('quotes', IC.receipt, '청구·견적')
        + tileHtml('worklog', IC.note, '내 작업일보')
        + tileHtml('ride', IC.money, '라이드 청구·정산')
        + tileHtml('dispatch', IC.dispatch, '출동 내역')
        + '</div>';
    } else {
      cardB.hidden = true; cardB.innerHTML = '';
      cardA.innerHTML =
        '<div class="rk91-hd">' + IC.truck + '<b>내 출동 현황</b><span class="rk91-auto">내 것만</span><span class="rk91-sync" id="rk91MeSync"></span></div>'
        + '<div id="rk91MeBody"></div>'
        + '<div class="rk91-acts" id="rk91MeActs"></div>'
        + '<p class="rk91-me-note">내 접수 현황만 보여요 · 다른 사람 위치나 자료는 보이지 않아요.</p>';
    }
    return true;
  }
  function tileHtml(key, icon, label) {
    return '<button type="button" class="rk91-tile is-empty" data-rk91go="' + ({ quotes: '청구서·견적서', worklog: '내 작업일보', ride: '라이드 청구·정산', dispatch: 'v918:map' })[key]
      + '" data-rk91tile="' + key + '" aria-label="' + esc(label) + ' 열기">'
      + '<span class="t">' + icon + esc(label) + '</span><span class="n">0<small>건</small></span><span class="s">기록 없음</span><span class="go" aria-hidden="true">›</span></button>';
  }

  function pulseClass(st) { var s = String(st || '').toUpperCase(); return s === 'NEW' ? 'is-new' : s === 'ASSIGNED' ? 'is-assigned' : s === 'DONE' ? 'is-done' : s === 'CANCEL' ? 'is-cancel' : 'is-new'; }
  function chipHtml(st) { var s = String(st || '').toUpperCase(); var lb = STATUS_LB[s] || s || '접수'; return '<span class="rk91-chip ' + pulseClass(s) + '">' + esc(lb) + '</span>'; }

  function paintAdmin() {
    if (S.mode !== 'admin') return;
    var drv = driversOnline(), cust = customersActive();
    var live = S.lastOk;
    var lv = id('rk91Live'); if (lv) { lv.classList.toggle('is-off', !live); var tx = id('rk91LiveTx'); if (tx && tx.textContent !== (live ? '실서버' : '대기')) tx.textContent = live ? '실서버' : '대기'; }
    var chip = id('rk91MapChip'), chipTx = id('rk91MapChipTx');
    if (chip) chip.classList.toggle('is-off', !live);
    if (chipTx) chipTx.textContent = (live ? '실시간' : '연결 대기') + ' · 기사 ' + drv.length + ' · 고객 ' + cust.length;

    /* 지도 */
    var res = drawMap(drv, cust);
    var empty = id('rk91MapEmpty'); if (empty) empty.hidden = res.pts > 0;

    /* 요약 알약 */
    var stat = id('rk91Stat');
    if (stat) {
      var newN = 0, asgN = 0;
      for (var i = 0; i < cust.length; i++) { if (cust[i].status === 'NEW') newN++; else asgN++; }
      var today = dispatchTodayCount();
      var h = '';
      h += '<span class="rk91-pill ' + (drv.length ? 'is-drv' : 'is-mute') + '"><i></i>기사 위치 켜짐 ' + drv.length + '명</span>';
      h += '<span class="rk91-pill ' + (cust.length ? 'is-new' : 'is-mute') + '"><i></i>진행 중 고객 ' + cust.length + '건</span>';
      h += '<span class="rk91-pill is-new"><i></i>신규 ' + newN + '</span>';
      h += '<span class="rk91-pill is-asg"><i></i>배정 ' + asgN + '</span>';
      h += '<span class="rk91-pill is-done"><i></i>오늘 접수 ' + today + '건</span>';
      if (!live) h += '<span class="rk91-pill is-mute"><i></i>관제 서버 연결 대기 중 · 잠시 뒤 자동 재연결</span>';
      stat.innerHTML = h;
    }

    /* 최근 출동 접수 목록 (진행 중 우선, 최대 3줄) */
    var list = id('rk91List');
    if (list) {
      var rows = [], seen = {};
      for (var j = 0; j < cust.length && rows.length < 3; j++) { rows.push({ it: cust[j], code: cust[j].code, sym: cust[j].sym, addr: cust[j].addr, st: cust[j].status, at: cust[j].at, ts: cust[j].ts }); seen[cust[j].id] = 1; }
      for (var k = 0; k < S.list.length && rows.length < 3; k++) {
        var it = S.list[k]; if (!it || seen[String(it.id || it.code)]) continue;
        rows.push({ code: String(it.code || it.id), sym: String(it.symptom || '출동'), addr: String(it.addr_ko || ''), st: String(it.status || 'NEW').toUpperCase(), at: num(it.at), ts: String(it.ts || '') }); seen[String(it.id || it.code)] = 1;
      }
      var lh = '';
      if (rows.length) {
        lh += '<div class="rk91-list-hd"><span>최근 출동 접수</span><em>' + (S.listTotal || S.list.length) + '건 중</em></div>';
        for (var r = 0; r < rows.length; r++) {
          var x = rows[r];
          var when = x.ts ? String(x.ts).slice(11, 16) || String(x.ts).slice(0, 16) : (x.at ? hm(x.at) : '');
          lh += '<div class="rk91-row"><span class="ic">' + IC.dispatch + '</span>'
            + '<span class="tx"><b>#' + esc(x.code) + ' · ' + esc(x.sym) + (when ? (' · ' + esc(when)) : '') + '</b><span>' + esc(x.addr || '주소 확인 중') + '</span></span>'
            + chipHtml(x.st) + '</div>';
        }
      } else {
        lh += '<div class="rk91-list-hd"><span>최근 출동 접수</span><em>' + (live ? '접수 0건' : '연결 대기') + '</em></div>';
      }
      list.innerHTML = lh;
    }
  }

  function paintDocs() {
    if (S.mode !== 'admin') return;
    var d = docsState();
    setTile('quotes', d.quotes, d.lastQuote ? (d.lastQuote.date ? d.lastQuote.date.slice(5).replace('-', '.') : '') + (d.lastQuote.total ? ' · ' + won(d.lastQuote.total) + '원' : '') : (d.quotesMonth ? '이번 달 ' + d.quotesMonth + '건' : '기록 없음'));
    setTile('worklog', d.worklog, d.worklog ? '미수 ' + d.worklogUnpaid + '건 · 이번 달 ' + d.worklogMonth + '건' : '기록 없음');
    /* v910 (#235316) — 라이드 청구·정산: 이 폰에 저장된 라이드 장부(entry_*)가 0이면 «가짜 0건» 대신 «동기화 확인 필요» */
    setTile('ride', d.ride, d.ride ? '이번 달 ' + d.rideMonth + '건' : '동기화 확인 필요');
    setTile('dispatch', d.dispatchTotal, d.dispatchTotal ? '오늘 ' + d.dispatchToday + '건 · 진행 ' + d.dispatchActive + '건' : (S.listOk ? '접수 0건' : '기록 없음'));
    var sy = id('rk91DocsSync'); if (sy) sy.textContent = S.lastAt ? hm(S.lastAt) + ' 갱신' : '';
  }
  function setTile(key, n, sub) {
    var el = null; qa('#rk101Profile [data-rk91tile]').forEach(function (b) { if (b.getAttribute('data-rk91tile') === key) el = b; });
    if (!el) return;
    el.classList.toggle('is-empty', !n);
    var nEl = el.querySelector('.n'), sEl = el.querySelector('.s');
    var needSync = (!n && sub && /확인 필요/.test(String(sub)));
    if (nEl) nEl.innerHTML = needSync ? '<small>동기화 확인</small>' : (won(n) + '<small>건</small>');
    if (sEl) sEl.textContent = sub || (n ? '' : '기록 없음');
  }

  function paintUser() {
    if (S.mode !== 'user') return;
    var r = myReceipt();
    var body = id('rk91MeBody'), acts = id('rk91MeActs'), sy = id('rk91MeSync');
    if (!body) return;
    if (sy) sy.textContent = r ? '이 폰 저장' : '';
    if (!r) {
      body.innerHTML = '<div class="rk91-me-empty"><b>아직 내 출동 접수가 없어요</b><p>출동이 필요하면 아래 버튼으로 바로 접수하면 돼요. 접수하면 이 자리에 내 접수 현황이 자동으로 보여요.</p></div>';
      if (acts) acts.innerHTML = '<button type="button" class="rk101-btn is-primary rk91-wide" data-rk91go="__me_dispatch">' + IC.dispatch + '<span>출동 접수하기</span></button>';
      return;
    }
    var st = String(r.status || '').toUpperCase();
    var lb = STATUS_LB[st] || STATUS_LB[String(r.status || '')] || '접수됨';
    var drv = r.driver && (r.driver.name || r.driver.vehicle_no) ? [r.driver.name, r.driver.vehicle_no].filter(Boolean).join(' · ') : '';
    var addr = r.addr || S.geo[r.code] || '';
    if (!addr) { if (validLL(r.lat, r.lng)) { ensureGeo(r.code, r.lat, r.lng); addr = '접수 위치 확인 중…'; } else addr = '주소 확인 중'; }
    var h = '<div class="rk91-row"><span class="ic">' + IC.dispatch + '</span><span class="tx"><b>#' + esc(r.code) + ' · ' + esc(r.sym) + (r.at ? (' · ' + esc(hm(r.at))) : '') + '</b><span>' + esc(addr) + '</span></span>'
      + '<span class="rk91-chip ' + (st === 'DONE' ? 'is-done' : st === 'CANCEL' ? 'is-cancel' : 'is-move') + '">' + esc(lb) + '</span></div>';
    if (drv) h += '<div class="rk91-row"><span class="ic">' + IC.truck + '</span><span class="tx"><b>담당 기사 · ' + esc(drv) + '</b><span>' + (st === 'moving' ? '기사님이 나에게 오고 있어요' : '배정된 기사 정보') + '</span></span></div>';
    body.innerHTML = h;
    if (acts) acts.innerHTML = '<button type="button" class="rk101-btn is-primary" data-rk91go="__me_control">' + IC.map + '<span>실시간 관제 화면 열기</span></button>'
      + '<button type="button" class="rk101-btn" data-rk91go="__me_dispatch">' + IC.dispatch + '<span>새 출동 접수</span></button>';
  }

  /* ══ 열림/닫힘 감지 · 5초 자동 갱신 ═══════════════════════════════════════ */
  function ensureMode() {
    var mode = isAdmin() ? 'admin' : 'user';
    if (mode !== 'admin') { S.list = []; S.members = []; S.token = ''; S.trails = {}; S.listOk = false; S.memOk = false; S.lastOk = false; }
    if (S.mode === mode && S.built) return;
    S.mode = mode;
    S.built = buildSkeleton();
    if (mode === 'admin') { paintAdmin(); paintDocs(); } else paintUser();
  }
  function onOpen() {
    S.opens++;
    ensureMode();
    if (S.mode === 'admin') { refreshAdmin(); paintDocs(); } else paintUser();
  }
  function tick() {
    S.ticks++;
    var p = id('rk101Profile');
    if (!p) { if (!S.built) ensureMode(); return; }
    var open = !p.hidden;
    if (open !== S.open) { S.open = open; if (open) onOpen(); }
    if (open && isAdmin() && !S.busy && (Date.now() - S.lastTryAt) >= POLL_MS) refreshAdmin();
    if (open && S.mode === 'user') { /* 이 폰 접수는 다른 화면에서 바뀔 수 있어 열려 있는 동안 가볍게 반영 */ if (S.ticks % 6 === 0) paintUser(); }
  }

  /* ══ 클릭 · 초기화 ════════════════════════════════════════════════════════ */
  function onClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    var goEl = t.closest('[data-rk91go]');
    if (goEl) {
      e.preventDefault(); e.stopPropagation();
      go(goEl.getAttribute('data-rk91go'));
      return;
    }
  }
  function init() {
    try {
      document.addEventListener('click', onClick, true);
      var p = id('rk101Profile');
      if (p && window.MutationObserver) {
        try { var mo = new MutationObserver(function () { tick(); }); mo.observe(p, { attributes: true, attributeFilter: ['hidden'] }); } catch (e0) {}
      }
    } catch (e1) { logErr('init', e1); }
    ensureMode();
    setInterval(tick, 450);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.__rk91 = {
    version: VER,
    state: function () {
      var d = docsState();
      return {
        version: VER, mode: S.mode, open: S.open, opens: S.opens, admin: isAdmin(), busy: S.busy,
        lastOk: S.lastOk, listOk: S.listOk, memOk: S.memOk, lastAt: S.lastAt,
        drivers: driversOnline().length, customers: customersActive().length,
        listCount: (S.list || []).length, listTotal: S.listTotal, memberCount: (S.members || []).length,
        docs: d, clicks: JSON.parse(JSON.stringify(S.clicks)), errs: S.errs.slice(), map: window.__rk91LastMap || null
      };
    },
    refresh: function () { S.lastTryAt = 0; S.busy = false; if (S.mode === 'admin') refreshAdmin(); else paintUser(); return true; },
    adminData: function () { return isAdmin() ? { list: (S.list || []).slice(), members: (S.members || []).slice(), total: S.listTotal } : null; },
    go: go
  };
})();
