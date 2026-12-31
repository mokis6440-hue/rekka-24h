/* ══════════════════════════════════════════════════════════════════════════
   rk-v866-dispatch.js — 66번 실서버 실시간 출동 접수함 + 3모드 분리 + 67번 보정
   [로컬 미리보기 전용 — 커밋·배포 전용 아님]  새 파일 독립 추가 (기존 파일 수정/삭제 0)
   ──────────────────────────────────────────────────────────────────────────
   ① 실서버 API (worker_dispatch_routes.js — 로컬 미리보기에서는 Playwright 가 로컬 서버로 중계)
        POST /api/dispatch/submit   ← 67번 [렉카연대 접수하기] 를 실서버 접수로 연결(6자리 숫자 코드)
        GET  /api/dispatch/list     ← 관리자(X-Rekka-Key: 4984) 전용 · 2초 폴링
        POST /api/dispatch/status   ← [배정] ASSIGNED · [완료] DONE · 취소 CANCEL
   ② 전체 상황실 (?control=1 · 관리자 전용 독립 1페이지 · 다크 미래형)
        배경 🫧 산소방울 / ✨ 별·우주 / ❄️ 눈 · ● LIVE · 실시간 관제 연결됨 · 현재 시각 · 한글 위치
        미니 위젯 [🗺 지도] [📹 CCTV] [📞 1599-4984] · [🔔 알림음·음성 ON] [알림 테스트]
        새 NEW 도착 → 딩동(Web Audio 0KB) → 레키 음성 "새 출동 접수가 들어왔어요!" · 카드 큰 글씨 15px+
        허위 데이터 0 — 서버에서 내려온 건만 표시, 0건이면 "현재 대기 중인 새 출동 접수가 없어요."
   ③ 3모드 분리 (최고 관리자만 상단 1탭 전환)  고객 | 기사 | 전체 상황실
        일반 고객: 관리자 탭 자체가 없음(기사·상황실 메뉴 비노출) · ?control=1 은 기존 PIN 잠금
        기사용: 큰 지도 + 온라인/일시정지 + 내 콜 요청 + 내 출동내역
   ④ 67번 보정: 1/3·2/3·3/3·done 카드 높이 통일 · 하단 엄지 존 밀착 · done [전화][관제 PIP][← 뒤로]
        큰 버튼 56px+ · 17px+ bold · :active scale(.965) 60ms + 탭 지점 ripple 280ms
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var V = 'rk866-v1-20261228';
  var API = String(window.RK44_API_BASE || 'https://rekka-ai-proxy.mokis6440.workers.dev');
  var GEO_WHERE = 'https://rekka-fleet.mokis6440.workers.dev/api/geo/where';
  var ADMIN_PIN = '4984';
  var POLL_MS = 2000;
  var TEL = '1599-4984';

  function id(x) { return document.getElementById(x); }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function now() { return Date.now(); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtClock(d) { d = d || new Date(); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds()); }
  function fmtHM(ms) { try { var d = new Date(ms || now()); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); } catch (e) { return ''; } }
  function digitsOf(s) { return String(s == null ? '' : s).replace(/[^0-9]/g, ''); }
  /* 주소 간결 표시 — 꼬리 중복만 정리("경기도 안산시 상록구 부곡동 부곡:" → "경기도 안산시 상록구 부곡동") · 전체 주소는 그대로 보이게 (#204623 ① + 19:49 보정) */
  function shortAddr(s) {
    var x = clean(s).replace(/^\uD83D\uDCCD\s*/, '');
    var m = x.match(/^(.+?동)\s+(.+)$/);
    if (m) {
      var tail = clean(m[2]).replace(/[:\-·].*$/, '').trim();
      var stem = m[1].replace(/동$/, '').split(/\s+/).pop();
      if (tail && (m[1].indexOf(tail) === 0 || (stem && tail.indexOf(stem) === 0))) x = m[1];
    }
    return x;
  }
  function normalize67Addr() {
    try {
      var a = window.__goNowAddr ? clean(window.__goNowAddr) : '';
      if (a) {
        var sh = shortAddr(a);
        if (sh && sh !== a) { window.__rk866FullAddr = a; window.__goNowAddr = sh; }
        else if (!window.__rk866FullAddr) window.__rk866FullAddr = a;
      }
      if (window.__goNowPos && window.__goNowPos.addr) {
        var b = clean(window.__goNowPos.addr); var sb = shortAddr(b);
        if (sb && sb !== b) window.__goNowPos.addr = sb;
      }
    } catch (e) {}
  }
  function fix67LivePill() {
    try {
      var lr = id('rk67LiveRow');
      if (lr && lr.getAttribute('data-rk866') !== '1') { lr.setAttribute('data-rk866', '1'); lr.innerHTML = '<i></i>LIVE'; }
    } catch (e) {}
  }
  function htmlEl() { return document.documentElement; }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  var BG_LIST = ['bubbles', 'stars', 'snow'];
  var BG_LB = { bubbles: '🫧 산소방울', stars: '✨ 별·우주', snow: '❄️ 눈' };
  var MODE_LB = { member: '회원', guest: '비회원', personal: '개인' };
  var STATUS_LB = { NEW: 'NEW', ASSIGNED: '배정', DONE: '완료', CANCEL: '취소' };
  var SYM_ICO = { '사고': '💥', '정비': '🔧', '방전': '🔋', '빵구': '🛞', '잠금해제': '🔑', '비상급유': '⛽', '구난': '🆘', '견인': '🚛', '기타': '➕' };
  function symIcon(it) {
    var c = String(it && (it.symptom_code || '')), s = String((it && it.symptom) || '');
    if (SYM_ICO[c]) return SYM_ICO[c];
    if (/사고/.test(s)) return '💥';
    if (/정비|고장/.test(s)) return '🔧';
    if (/방전|배터리/.test(s)) return '🔋';
    if (/빵구|타이어/.test(s)) return '🛞';
    if (/잠금|키/.test(s)) return '🔑';
    if (/급유|연료/.test(s)) return '⛽';
    if (/구난/.test(s)) return '🆘';
    if (/견인/.test(s)) return '🚛';
    return '➕';
  }

  var S = {
    mode: 'customer',
    bg: (function () { var v = lsGet('rk866_ctrl_bg_v1'); return BG_LIST.indexOf(v) >= 0 ? v : 'bubbles'; })(),
    alert: { on: lsGet('rk866_alert_on_v1') !== '0', ctx: null, log: [], last: null },
    ctrl: { open: false, items: [], seen: {}, loaded: false, sig: '', lastSync: 0, err: false, timer: null, fresh: {}, toastAt: 0, toastTx: '' },
    drv: { open: false, online: true, items: [], seen: {}, loaded: false, sig: '', lastSync: 0, err: false, timer: null },
    loc: '',
    lastSubmit: null,
    prev67Stage: -1,
    wantedControl: false,
    busy: {},
    ticks: 0,
    pendingOpenControl: false
  };
  try { var rc = JSON.parse(lsGet('rk866_last_receipt_v1') || 'null'); if (rc && rc.ok && rc.id) S.lastSubmit = rc; } catch (e0) {}

  function isAdmin() {
    try { if (lsGet('rk_admin_key_v1') === ADMIN_PIN) return true; } catch (e) {}
    try { var s = window.__talk && window.__talk.state; if (s && s.adminUnlocked) return true; } catch (e2) {}
    return false;
  }

  /* ── API ─────────────────────────────────────────────────────────────── */
  function apiFetch(path, opts) {
    opts = opts || {};
    var headers = { 'Content-Type': 'application/json' };
    if (opts.admin) headers['X-Rekka-Key'] = ADMIN_PIN;
    if (opts.headers) { for (var k in opts.headers) headers[k] = opts.headers[k]; }
    return fetch(API + path, {
      method: opts.method || 'GET', headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      cache: 'no-store'
    });
  }

  /* ── 위치(한글) ──────────────────────────────────────────────────────── */
  function geoWhere(lat, lng, cb) {
    try {
      fetch(GEO_WHERE + '?lat=' + encodeURIComponent(lat) + '&lng=' + encodeURIComponent(lng), { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          var nm = clean([(j && (j.city || j.province || '')), (j && (j.gu || j.city || j.dong || '')), (j && (j.name || j.dong || ''))].filter(Boolean).join(' '));
          if (nm) cb(nm);
        })['catch'](function () {});
    } catch (e) {}
  }
  function kickLoc() {
    try { if (window.__goNowAddr) { var a = clean(window.__goNowAddr); if (a && a !== S.loc) { S.loc = a; paintLoc(); return; } } } catch (e) {}
    if (S.loc) return;
    try {
      if (window.__goNowPos && window.__goNowPos.lat) { geoWhere(window.__goNowPos.lat, window.__goNowPos.lng, function (nm) { S.loc = nm; paintLoc(); }); return; }
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(function (p) {
          geoWhere(p.coords.latitude, p.coords.longitude, function (nm) { S.loc = nm; paintLoc(); });
        }, function () {}, { enableHighAccuracy: false, timeout: 6000, maximumAge: 60000 });
      }
    } catch (e2) {}
  }
  function paintLoc() {
    var t = '📍 ' + (S.loc || '위치 확인 중…');
    var a = id('rk866CtrlLoc'); if (a) a.textContent = t;
    var b = id('rk866DrvLoc'); if (b) b.textContent = t;
  }

  /* ── 배경 연출 ───────────────────────────────────────────────────────── */
  function bgLayerHtml() {
    var h = '';
    for (var i = 0; i < 26; i++) {
      var x = (i * 37 + 11) % 100, y = (i * 53 + 7) % 100;
      var s = 5 + ((i * 7) % 10), ss = 4 + ((i * 3) % 6);
      var d = (7 + ((i * 13) % 11)); var dl = '-' + ((i * 17) % 20) * 0.5;
      h += '<i class="b" style="--x:' + x + '%;--y:' + y + '%;--s:' + s + 'px;--ss:' + ss + 'px;--d:' + d + 's;--dl:' + dl + 's"></i>';
    }
    return h;
  }
  function paintBg() {
    qa('#rk866Control .rk866-bg').forEach(function (g) { if (!g.firstChild) g.innerHTML = bgLayerHtml(); });
    var c = id('rk866Control'); if (c) c.setAttribute('data-rk866-bg', S.bg);
    var b = id('rk866CtrlBg'); if (b) b.textContent = BG_LB[S.bg] || BG_LB.bubbles;
  }
  function cycleBg() {
    S.bg = BG_LIST[(BG_LIST.indexOf(S.bg) + 1) % BG_LIST.length];
    lsSet('rk866_ctrl_bg_v1', S.bg);
    paintBg();
    try { window.__rk866Bg = { bg: S.bg, at: now() }; } catch (e) {}
  }

  /* ── 알림 (딩동 + 레키 음성) ──────────────────────────────────────────── */
  function actx() {
    try {
      if (!S.alert.ctx) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; S.alert.ctx = new AC(); }
      if (S.alert.ctx.state === 'suspended') { try { S.alert.ctx.resume(); } catch (e0) {} }
      return S.alert.ctx;
    } catch (e1) { return null; }
  }
  function beep(freq, t0, dur, gainV) {
    var c = S.alert.ctx; if (!c) return;
    try {
      var o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gainV, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(c.destination);
      o.start(t0); o.stop(t0 + dur + 0.03);
    } catch (e) {}
  }
  function dingdong() {
    var c = actx(); if (!c) return false;
    try {
      var t = c.currentTime + 0.03;
      for (var b = 0; b < 2; b++) { var tt = t + b * 0.5; beep(880, tt, 0.16, 0.16); beep(1318.5, tt + 0.15, 0.22, 0.16); }
      return true;
    } catch (e) { return false; }
  }
  function voice(msg) {
    try {
      var syn = window.speechSynthesis;
      if (syn && window.SpeechSynthesisUtterance) {
        try { if (syn.cancel) syn.cancel(); } catch (e0) {}
        var u = new window.SpeechSynthesisUtterance(msg);
        u.lang = 'ko-KR'; u.rate = 1.02; u.pitch = 1.03;
        try { var vv = syn.getVoices ? syn.getVoices() : []; for (var i = 0; i < vv.length; i++) { if (/ko/i.test(vv[i].lang || '')) { u.voice = vv[i]; break; } } } catch (e1) {}
        syn.speak(u);
        return true;
      }
    } catch (e2) {}
    return false;
  }
  function playAlert(kind, info) {
    info = info || {};
    var msg;
    if (kind === 'new') {
      var area = clean(info.area || ''), sym = clean(info.symptom || '');
      msg = '새 출동 접수가 들어왔어요!' + (area ? ' ' + area : '') + (sym ? ' ' + sym + ' 요청입니다.' : '');
    } else {
      msg = '알림 테스트입니다. 새 출동 접수가 들어오면 이렇게 알려드려요.';
    }
    var sound = false;
    if (S.alert.on) sound = dingdong();
    var spoke = S.alert.on ? voice(msg) : false;
    var rec = { kind: kind || 'test', code: info.code || '', msg: msg, sound: sound, spoke: spoke, on: S.alert.on, at: now() };
    S.alert.log.push(rec); if (S.alert.log.length > 40) S.alert.log.shift();
    S.alert.last = rec;
    try { window.__rk866Alert = { last: rec, log: S.alert.log.slice(-8), count: (window.__rk866AlertCount || 0) + 1 }; window.__rk866AlertCount = (window.__rk866AlertCount || 0) + 1; window.__rk866AlertTts = msg; } catch (e) {}
    return rec;
  }
  function paintAlertToggle() {
    var b = id('rk866CtrlAlertToggle'); if (b) {
      b.classList.toggle('is-off', !S.alert.on);
      b.setAttribute('aria-pressed', S.alert.on ? 'true' : 'false');
      b.textContent = S.alert.on ? '🔔 알림음성 ON' : '🔕 알림음성 OFF';
    }
    paintAlert67();
  }
  function toggleAlert() {
    S.alert.on = !S.alert.on;
    lsSet('rk866_alert_on_v1', S.alert.on ? '1' : '0');
    paintAlertToggle();
    if (S.alert.on) { actx(); playAlert('new', {}); }   /* 켜는 순간 미리듣기 1회 — 알림 테스트 버튼 대신 (#19:50) */
    else { try { if (window.speechSynthesis && window.speechSynthesis.cancel) window.speechSynthesis.cancel(); } catch (e) {} }
    try { window.__rk866AlertOn = S.alert.on; } catch (e2) {}
  }

  /* ── 공통: 토스트 ────────────────────────────────────────────────────── */
  function ctrlToast(tx, ms) {
    var t = id('rk866Toast'); if (!t) return;
    S.ctrl.toastTx = tx; S.ctrl.toastAt = now() + (ms || 4200);
    t.innerHTML = '<span>' + tx + '</span>';
    t.classList.remove('is-on'); void t.offsetWidth; t.classList.add('is-on');
  }

  /* ══════════════════════════════════════════════════════════════════════
     전체 상황실 — DOM
     ══════════════════════════════════════════════════════════════════════ */
  function ensureControl() {
    if (id('rk866Control')) return;
    var d = document.createElement('div');
    d.id = 'rk866Control';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', '전체 상황실 — 실시간 출동 관제');
    d.innerHTML =
      '<div class="rk866-bg" aria-hidden="true"></div>'
      + '<header class="rk866-head">'
      + '  <div class="rk866-hrow">'
      + '    <button type="button" id="rk866CtrlBack" aria-label="상황실 나가기">← 상황실</button>'
      + '    <span class="rk866-live" id="rk866CtrlLive"><i></i>LIVE · 실시간 관제 연결됨</span>'
      + '    <span class="rk866-clock" id="rk866CtrlClock">' + fmtClock() + '</span>'
      + '  </div>'
      + '  <div class="rk866-hrow">'
      + '    <span class="rk866-loc" id="rk866CtrlLoc">📍 위치 확인 중…</span>'
      + '    <span class="rk866-widgets">'
      + '      <button type="button" class="rk866-widget" id="rk866WMap" aria-label="지도 열기">🗺 지도</button>'
      + '      <button type="button" class="rk866-widget" id="rk866WCctv" aria-label="CCTV 열기">📹 CCTV</button>'
      + '      <a class="rk866-widget" id="rk866WTel" href="tel:15994984" aria-label="1599-4984 전화">📞 1599-4984</a>'
      + '    </span>'
      + '  </div>'
      + '  <div class="rk866-hrow">'
      + '    <span class="rk866-tools">'
      + '      <button type="button" class="rk866-bgfxtog" id="rk866CtrlBg" aria-label="배경 연출 바꾸기 — 산소방울·별·우주·눈">' + BG_LB[S.bg] + '</button>'
      + '      <button type="button" class="rk866-alert-tg" id="rk866CtrlAlertToggle" aria-pressed="true">🔔 알림음성 ON</button>'
      + '    </span>'
      + '  </div>'
      + '  <div class="rk866-hrow" id="rk866CdModeSlot" style="justify-content:center"></div>'
      + '</header>'
      + '<main class="rk866-body" id="rk866CtrlBody">'
      + '  <div class="rk866-summary" id="rk866CtrlSummary">'
      + '    <span class="rk866-pill is-new"><b id="rk866CNew">0</b> 새 접수</span>'
      + '    <span class="rk866-pill"><b id="rk866CAssigned">0</b> 배정</span>'
      + '    <span class="rk866-pill"><b id="rk866CDone">0</b> 완료</span>'
      + '    <span class="rk866-sync" id="rk866CtrlSync">연결 중…</span>'
      + '  </div>'
      + '  <div id="rk866CtrlList" class="rk866-list" aria-live="polite"></div>'
      + '</main>'
      + '<div id="rk866Toast" role="status" aria-live="assertive"></div>';
    document.body.appendChild(d);
    paintBg();
    paintAlertToggle();
    d.addEventListener('click', onControlClick);
  }

  function emptyHtml() {
    return '<div class="rk866-empty"><div class="rk866-empty-ico">📡</div>'
      + '<b>현재 대기 중인 새 출동 접수가 없어요.</b>'
      + '<p>새 접수가 들어오면 알림음과 레키 음성으로<br>바로 알려드려요.</p></div>';
  }

  function modeLabel(it) {
    var m = it && it.mode;
    if (m === 'personal') return '개인 (번호 없음 · 전화 확인 필요)';
    return MODE_LB[m] || '비회원';
  }
  function cardHtml(it) {
    var st = String(it.status || 'NEW').toUpperCase();
    var cls = 'rk866-card is-' + st.toLowerCase() + (S.ctrl.fresh[it.id] && now() < S.ctrl.fresh[it.id] ? ' is-fresh' : '');
    var sym = esc(it.symptom || '출동');
    var addr = esc(it.addr_ko || '위치 정보 없음');
    var ph = it.phone ? esc(it.phone) : (it.phone_masked ? esc(it.phone_masked) : '');
    var telHref = it.phone ? ('tel:' + digitsOf(it.phone)) : '';
    var mdKey = it.mode || 'guest';
    var mdTxt = modeLabel(it);
    var acts = '';
    if (st === 'NEW') {
      acts = '<div class="rk866-actions">'
        + '<button type="button" class="rk866-btn rk866-btn-assign" data-rk866-act="ASSIGNED" data-rk866-id="' + esc(it.id) + '" aria-label="접수 ' + esc(it.id) + ' 배정">배정</button>'
        + '<button type="button" class="rk866-btn rk866-btn-done" data-rk866-act="DONE" data-rk866-id="' + esc(it.id) + '" aria-label="접수 ' + esc(it.id) + ' 완료">완료</button>'
        + '</div>';
    } else if (st === 'ASSIGNED') {
      acts = '<div class="rk866-actions">'
        + '<button type="button" class="rk866-btn rk866-btn-done" data-rk866-act="DONE" data-rk866-id="' + esc(it.id) + '" aria-label="접수 ' + esc(it.id) + ' 완료">완료</button>'
        + '<button type="button" class="rk866-btn rk866-btn-cancel" data-rk866-act="CANCEL" data-rk866-id="' + esc(it.id) + '" aria-label="접수 ' + esc(it.id) + ' 취소">취소</button>'
        + '</div>';
    }
    return '<article class="' + cls + '" data-rk866-id="' + esc(it.id) + '" data-rk866-status="' + esc(st) + '" data-rk866-mode="' + esc(mdKey) + '">'
      + '<div class="rk866-card-top">'
      + '  <span class="rk866-badge is-' + st.toLowerCase() + '"><i></i>' + esc(STATUS_LB[st] || st) + '</span>'
      + '  <span class="rk866-modechip is-' + esc(mdKey) + '">' + esc(mdTxt) + '</span>'
      + '  <span class="rk866-code">#' + esc(it.id) + '</span>'
      + '  <span class="rk866-time">' + esc(fmtHM(it.at)) + '</span>'
      + '</div>'
      + '<div class="rk866-card-main">'
      + '  <div class="rk866-sym"><span class="rk866-sym-ico" aria-hidden="true">' + symIcon(it) + '</span><b>' + sym + '</b></div>'
      + '  <div class="rk866-addr">📍 ' + addr + '</div>'
      + '</div>'
      + '<div class="rk866-card-meta">'
      + (telHref ? '<a class="rk866-tel" href="' + telHref + '">📞 ' + ph + '</a>'
        : (ph ? '<span class="rk866-tel">📞 ' + ph + '</span>'
          : '<span class="rk866-tel is-nophone">' + (mdKey === 'personal' ? '📞 번호 없음 — 관제에서 전화 확인' : '📞 번호 없음') + '</span>'))
      + '  <span class="rk866-tsrc">' + esc(it.ts || '') + '</span>'
      + '</div>'
      + acts
      + '</article>';
  }

  function ctrlRender() {
    var list = id('rk866CtrlList'); if (!list) return;
    var items = S.ctrl.items || [];
    var nNew = 0, nAs = 0, nDn = 0, i;
    for (i = 0; i < items.length; i++) {
      var st = String(items[i].status || '').toUpperCase();
      if (st === 'NEW') nNew++; else if (st === 'ASSIGNED') nAs++; else if (st === 'DONE') nDn++;
    }
    if (id('rk866CNew')) id('rk866CNew').textContent = String(nNew);
    if (id('rk866CAssigned')) id('rk866CAssigned').textContent = String(nAs);
    if (id('rk866CDone')) id('rk866CDone').textContent = String(nDn);
    var sig = items.map(function (x) { return x.id + ':' + x.status + ':' + (x.updatedAt || 0); }).join('|');
    if (sig === S.ctrl.sig) return;
    S.ctrl.sig = sig;
    var body = id('rk866CtrlBody'); var st0 = body ? body.scrollTop : 0;
    if (!items.length) list.innerHTML = emptyHtml();
    else list.innerHTML = items.map(cardHtml).join('');
    if (body) body.scrollTop = st0;
    paintSync();
  }
  function paintSync() {
    var el = id('rk866CtrlSync'); if (!el) return;
    if (S.ctrl.err) el.textContent = '● 재연결 중…';
    else if (!S.ctrl.lastSync) el.textContent = '연결 중…';
    else el.textContent = '실시간 동기화 · ' + fmtClock(new Date(S.ctrl.lastSync));
    var live = id('rk866CtrlLive');
    if (live) {
      live.classList.toggle('is-err', !!S.ctrl.err);
      live.innerHTML = '<i></i>' + (S.ctrl.err ? '재연결 중…' : 'LIVE · 실시간 관제 연결됨');
    }
  }

  function fetchList(cb) {
    apiFetch('/api/dispatch/list?limit=100', { admin: true })
      .then(function (r) { return r.json().then(function (j) { cb(null, r.status, j); }); })
      ['catch'](function (e) { cb(e || new Error('network')); });
  }

  function processItems(kind, items, status) {
    var store = kind === 'control' ? S.ctrl : S.drv;
    var first = !store.loaded;
    var arrivals = [];
    var i;
    if (status === 200 && Array.isArray(items)) {
      store.err = false;
      store.lastSync = now();
      for (i = 0; i < items.length; i++) {
        var it = items[i]; if (!it || !it.id) continue;
        if (first) { store.seen[it.id] = 1; continue; }
        if (!store.seen[it.id]) {
          store.seen[it.id] = 1;
          if (String(it.status || '').toUpperCase() === 'NEW') arrivals.push(it);
        }
      }
      store.items = items;
      store.loaded = true;
      if (arrivals.length) {
        var latest = arrivals[0];
        S.ctrl.fresh[latest.id] = now() + 4000;
        S.drv.fresh = S.drv.fresh || {}; S.drv.fresh[latest.id] = now() + 4000;
        var rec = playAlert('new', { code: latest.id, area: latest.addr_ko, symptom: latest.symptom });
        if (kind === 'control') {
          var areaShort = clean(latest.addr_ko || '').split(' ').slice(0, 2).join(' ');
          ctrlToast('🔔 새 출동 접수! <b>#' + esc(latest.id) + '</b> · ' + esc(latest.symptom || '출동') + (areaShort ? ' · ' + esc(areaShort) : ''), 5000);
        }
        try { window.__rk866LastAlertFor = { kind: kind, id: latest.id, msg: rec && rec.msg, at: now() }; } catch (e) {}
      }
    } else {
      store.err = true;
    }
    if (kind === 'control') { ctrlRender(); paintSync(); paintAlertToggle(); }
    else { driverRender(); }
  }

  function ctrlPoll() {
    if (!S.ctrl.open) return;
    if (document.visibilityState === 'hidden') return;   /* 탭이 가려지면 폴링 중지 — KV 읽기·Worker 요청 절감 */
    fetchList(function (err, status, j) {
      if (!S.ctrl.open) return;
      if (err || !j || !j.ok) { processItems('control', null, status || 0); return; }
      processItems('control', j.items || [], status);
    });
  }
  function drvPoll() {
    if (!S.drv.open) return;
    if (document.visibilityState === 'hidden') return;
    fetchList(function (err, status, j) {
      if (!S.drv.open) return;
      if (err || !j || !j.ok) { processItems('driver', null, status || 0); return; }
      processItems('driver', j.items || [], status);
    });
  }

  function setStatus(cardId, act, btn) {
    if (!cardId || !act || S.busy[cardId]) return;
    S.busy[cardId] = 1;
    if (btn) { btn.disabled = true; }
    apiFetch('/api/dispatch/status', { method: 'POST', admin: true, body: { id: cardId, status: act } })
      .then(function (r) { return r.json().then(function (j) { return { s: r.status, j: j }; }); })
      .then(function (x) {
        delete S.busy[cardId];
        if (btn) btn.disabled = false;
        if (x.s === 200 && x.j && x.j.ok) {
          try { window.__rk866LastStatus = { id: cardId, status: act, at: now(), ok: true }; } catch (e) {}
          if (S.ctrl.open) ctrlPoll(); else if (S.drv.open) drvPoll();
        } else {
          try { window.__rk866LastStatus = { id: cardId, status: act, at: now(), ok: false, error: (x.j && x.j.error) || x.s }; } catch (e1) {}
          if (S.ctrl.open) ctrlToast('상태 변경에 실패했어요 — 잠시 후 다시 시도해 주세요.', 3000);
        }
      })
      ['catch'](function () {
        delete S.busy[cardId];
        if (btn) btn.disabled = false;
        if (S.ctrl.open) ctrlToast('상태 변경에 실패했어요 — 연결을 확인해 주세요.', 3000);
      });
  }

  function onControlClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk866CtrlBack')) { e.preventDefault(); e.stopPropagation(); setMode('customer'); return; }
    if (t.closest('#rk866CtrlBg')) { e.preventDefault(); e.stopPropagation(); cycleBg(); return; }
    if (t.closest('#rk866CtrlAlertToggle')) { e.preventDefault(); e.stopPropagation(); toggleAlert(); return; }
    if (t.closest('#rk866WMap')) { e.preventDefault(); e.stopPropagation(); setMode('customer'); try { window.__talk.openGoNow({}); } catch (e0) {} return; }
    if (t.closest('#rk866WCctv')) { e.preventDefault(); e.stopPropagation(); setMode('customer'); try { window.__talk.openView('cctv', { raw: '' }); } catch (e1) {} return; }
    var ab = t.closest('[data-rk866-act]');
    if (ab) {
      e.preventDefault(); e.stopPropagation();
      setStatus(ab.getAttribute('data-rk866-id'), ab.getAttribute('data-rk866-act'), ab);
      return;
    }
  }

  function openControl() {
    ensureControl();
    S.ctrl.open = true;
    S.ctrl.loaded = false; S.ctrl.seen = {}; S.ctrl.sig = '@init'; S.ctrl.items = []; S.ctrl.err = false;
    htmlEl().setAttribute('data-rk866-mode', 'control');
    htmlEl().setAttribute('data-rk866-nc', '1');
    try { if (typeof window.rkNcClose === 'function') window.rkNcClose(); } catch (e0) {}
    var d = id('rk866Control'); if (d) d.setAttribute('data-rk866-bg', S.bg);
    paintBg(); paintAlertToggle(); paintLoc(); ctrlRender(); paintSync();
    if (S.ctrl.timer) clearInterval(S.ctrl.timer);
    S.ctrl.timer = setInterval(ctrlPoll, POLL_MS);
    kickLoc();
    setTimeout(ctrlPoll, 60);
    placeModeBar();
    syncUrl();
    try { window.__rk866Ctrl = Object.assign(window.__rk866Ctrl || {}, { open: true, at: now() }); } catch (e1) {}
  }
  function closeControl() {
    S.ctrl.open = false;
    if (S.ctrl.timer) { clearInterval(S.ctrl.timer); S.ctrl.timer = null; }
    try { window.__rk866Ctrl = Object.assign(window.__rk866Ctrl || {}, { open: false, at: now() }); } catch (e) {}
  }

  /* ══════════════════════════════════════════════════════════════════════
     기사용 화면 — 큰 지도 · 온라인/일시정지 · 내 콜 요청 · 내 출동내역
     ══════════════════════════════════════════════════════════════════════ */
  function driverMapSvg() {
    return '<svg viewBox="0 0 412 392" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
      + '<rect width="412" height="392" fill="#dcecf9"/>'
      + '<rect x="-24" y="34" width="156" height="112" rx="20" fill="#cde6d3" opacity=".85"/>'
      + '<rect x="252" y="16" width="190" height="124" rx="20" fill="#d7e7f6"/>'
      + '<rect x="26" y="232" width="156" height="136" rx="20" fill="#e6eef7"/>'
      + '<rect x="252" y="248" width="180" height="130" rx="20" fill="#d9ecd9" opacity=".9"/>'
      + '<path d="M-12 326 C 86 292, 168 352, 262 322 S 398 300, 430 332" fill="none" stroke="#a9d8f5" stroke-width="26" opacity=".9"/>'
      + '<g fill="none" stroke-linecap="round">'
      + '<path d="M-12 172 L 424 150" stroke="#b9cde0" stroke-width="24"/><path d="M-12 172 L 424 150" stroke="#ffffff" stroke-width="16"/>'
      + '<path d="M 208 -10 L 226 404" stroke="#b9cde0" stroke-width="22"/><path d="M 208 -10 L 226 404" stroke="#ffffff" stroke-width="14"/>'
      + '<path d="M -12 92 L 140 92 L 208 168" stroke="#c9d9e8" stroke-width="12"/><path d="M -12 92 L 140 92 L 208 168" stroke="#ffffff" stroke-width="7"/>'
      + '<path d="M 226 242 L 330 250 L 424 212" stroke="#c9d9e8" stroke-width="12"/><path d="M 226 242 L 330 250 L 424 212" stroke="#ffffff" stroke-width="7"/>'
      + '</g>'
      + '<circle cx="206" cy="192" r="54" fill="none" stroke="#0ea5e9" stroke-width="1.6" opacity=".5"/>'
      + '<circle cx="206" cy="192" r="98" fill="none" stroke="#0ea5e9" stroke-width="1.4" opacity=".32"/>'
      + '<circle cx="206" cy="192" r="142" fill="none" stroke="#0ea5e9" stroke-width="1.2" opacity=".2"/>'
      + '<path d="M 206 192 C 258 162, 296 142, 338 122" fill="none" stroke="#0ea5e9" stroke-width="4" stroke-dasharray="8 8" opacity=".7" stroke-linecap="round"/>'
      + '<g font-family="Pretendard, Noto Sans KR, sans-serif" font-size="12.5" font-weight="800" fill="#5d7993">'
      + '<text x="58" y="206">역삼동</text><text x="282" y="112">서초동</text><text x="300" y="356">물왕동</text>'
      + '<text x="62" y="358">잠실동</text><text x="294" y="178">강남IC</text>'
      + '</g>'
      + '</svg>';
  }
  function ensureDriver() {
    if (id('rk866Driver')) return;
    var d = document.createElement('div');
    d.id = 'rk866Driver';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', '기사용 — 콜 요청·내 출동내역');
    d.innerHTML =
      '<header class="rk866-dhead">'
      + '  <div class="rk866-dhead-row">'
      + '    <button type="button" id="rk866DrvBack" aria-label="고객 화면으로">← 고객</button>'
      + '    <b class="rk866-dtitle">기사님</b>'
      + '    <span class="rk866-dstatus" id="rk866DrvStatus"><i></i>온라인</span>'
      + '  </div>'
      + '  <div id="rk866DvModeSlot"></div>'
      + '</header>'
      + '<div class="rk866-dmap" id="rk866DrvMap">' + driverMapSvg()
      + '  <div class="rk866-dmap-chip" id="rk866DrvLoc">📍 위치 확인 중…</div>'
      + '  <div class="rk866-dmap-live"><i></i>LIVE</div>'
      + '  <div class="rk866-dmap-pin" aria-hidden="true">🚛</div>'
      + '</div>'
      + '<div class="rk866-dsheet">'
      + '  <button type="button" id="rk866DrvOnline" class="is-on" aria-pressed="true"><b>● 온라인</b><span>콜 받는 중 · 누르면 일시정지</span></button>'
      + '  <section class="rk866-dsec"><h3>내 콜 요청 <span id="rk866DrvReqN">0</span></h3><div id="rk866DrvReqs"></div></section>'
      + '  <section class="rk866-dsec"><h3>내 출동내역 <span id="rk866DrvHistN">0</span></h3><div id="rk866DrvHist"></div></section>'
      + '</div>';
    document.body.appendChild(d);
    d.addEventListener('click', onDriverClick);
  }
  function paintOnline() {
    var b = id('rk866DrvOnline'), st = id('rk866DrvStatus');
    if (b) {
      b.classList.toggle('is-off', !S.drv.online);
      b.classList.toggle('is-on', !!S.drv.online);
      b.setAttribute('aria-pressed', S.drv.online ? 'true' : 'false');
      b.innerHTML = S.drv.online
        ? '<b>● 온라인</b><span>콜 받는 중 · 누르면 일시정지</span>'
        : '<b>⏸ 일시정지</b><span>콜 안 받음 · 누르면 온라인</span>';
    }
    if (st) {
      st.classList.toggle('is-paused', !S.drv.online);
      st.innerHTML = '<i></i>' + (S.drv.online ? '온라인' : '일시정지');
    }
  }
  function driverRender() {
    var items = S.drv.items || [];
    var reqs = [], hist = [], i;
    for (i = 0; i < items.length; i++) {
      var st = String(items[i].status || '').toUpperCase();
      if (st === 'NEW') reqs.push(items[i]);
      else if (st === 'ASSIGNED' || st === 'DONE') hist.push(items[i]);
    }
    var reqBox = id('rk866DrvReqs'), histBox = id('rk866DrvHist');
    if (id('rk866DrvReqN')) id('rk866DrvReqN').textContent = String(reqs.length);
    if (id('rk866DrvHistN')) id('rk866DrvHistN').textContent = String(hist.length);
    if (reqBox) {
      reqBox.innerHTML = reqs.length ? reqs.map(function (it) {
        return '<div class="rk866-drow" data-rk866-id="' + esc(it.id) + '">'
          + '<span class="rk866-drow-ico" aria-hidden="true">' + symIcon(it) + '</span>'
          + '<span class="rk866-drow-tx"><b>' + esc(it.symptom || '출동') + ' · ' + esc(it.addr_ko || '위치 정보 없음') + '</b>'
          + '<span>#' + esc(it.id) + ' · ' + esc(fmtHM(it.at)) + ' · ' + esc(MODE_LB[it.mode] || '비회원') + '</span></span>'
          + '<button type="button" class="rk866-btn-take" data-rk866-act="ASSIGNED" data-rk866-id="' + esc(it.id) + '" aria-label="접수 ' + esc(it.id) + ' 콜 받기">콜 받기</button>'
          + '</div>';
      }).join('') : '<div class="rk866-dempty">대기 중인 새 콜 요청이 없어요.</div>';
    }
    if (histBox) {
      histBox.innerHTML = hist.length ? hist.slice(0, 5).map(function (it) {
        var st = String(it.status || '').toUpperCase();
        return '<div class="rk866-drow" data-rk866-id="' + esc(it.id) + '">'
          + '<span class="rk866-drow-ico" aria-hidden="true">' + symIcon(it) + '</span>'
          + '<span class="rk866-drow-tx"><b>' + esc(it.symptom || '출동') + ' · ' + esc(it.addr_ko || '위치 정보 없음') + '</b>'
          + '<span>' + esc(it.ts || '') + ' · ' + esc(MODE_LB[it.mode] || '비회원') + '</span></span>'
          + '<span class="rk866-badge is-' + st.toLowerCase() + '"><i></i>' + esc(STATUS_LB[st] || st) + '</span>'
          + '</div>';
      }).join('') : '<div class="rk866-dempty">최근 출동 내역이 없어요.</div>';
    }
    try { window.__rk866Drv = Object.assign(window.__rk866Drv || {}, { online: S.drv.online, reqs: reqs.length, hist: hist.length, at: now() }); } catch (e) {}
  }
  function onDriverClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk866DrvBack')) { e.preventDefault(); e.stopPropagation(); setMode('customer'); return; }
    if (t.closest('#rk866DrvOnline')) {
      e.preventDefault(); e.stopPropagation();
      S.drv.online = !S.drv.online;
      paintOnline();
      try { window.__rk866DrvOnline = { online: S.drv.online, at: now() }; } catch (e0) {}
      if (typeof navigator.vibrate === 'function') { try { navigator.vibrate(8); } catch (e1) {} }
      return;
    }
    var ab = t.closest('[data-rk866-act]');
    if (ab) {
      e.preventDefault(); e.stopPropagation();
      if (!S.drv.online) return;
      setStatus(ab.getAttribute('data-rk866-id'), ab.getAttribute('data-rk866-act'), ab);
      return;
    }
  }
  function openDriver() {
    ensureDriver();
    S.drv.open = true;
    S.drv.loaded = false; S.drv.seen = {}; S.drv.sig = ''; S.drv.items = []; S.drv.err = false;
    htmlEl().setAttribute('data-rk866-mode', 'driver');
    htmlEl().setAttribute('data-rk866-nc', '1');
    paintOnline(); paintLoc(); driverRender();
    if (S.drv.timer) clearInterval(S.drv.timer);
    S.drv.timer = setInterval(drvPoll, POLL_MS);
    kickLoc();
    setTimeout(drvPoll, 60);
    placeModeBar();
    syncUrl();
    try { window.__rk866Drv = Object.assign(window.__rk866Drv || {}, { open: true, at: now() }); } catch (e1) {}
  }
  function closeDriver() {
    S.drv.open = false;
    if (S.drv.timer) { clearInterval(S.drv.timer); S.drv.timer = null; }
    try { window.__rk866Drv = Object.assign(window.__rk866Drv || {}, { open: false, at: now() }); } catch (e) {}
  }

  /* ══════════════════════════════════════════════════════════════════════
     3모드 전환 (관리자 전용)  고객 | 기사 | 전체 상황실
     ══════════════════════════════════════════════════════════════════════ */
  function ensureModeBar() {
    if (id('rk866ModeBar')) return;
    var b = document.createElement('div');
    b.id = 'rk866ModeBar';
    b.setAttribute('role', 'tablist');
    b.setAttribute('aria-label', '관리자 화면 전환 — 고객 · 기사 · 전체 상황실');
    b.innerHTML = '<button type="button" role="tab" data-rk866-setmode="customer">고객</button>'
      + '<button type="button" role="tab" data-rk866-setmode="driver">기사</button>'
      + '<button type="button" role="tab" data-rk866-setmode="control">전체 상황실</button>';
    b.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var bt = t.closest('[data-rk866-setmode]'); if (!bt) return;
      e.preventDefault(); e.stopPropagation();
      setMode(bt.getAttribute('data-rk866-setmode'));
    });
    document.body.appendChild(b);
  }
  function paintModeBar() {
    var b = id('rk866ModeBar'); if (!b) return;
    /* v907 (13:35 통화) — 홈 고객 화면에 «고객|기사|전체 상황실» 탭 줄 노출 0. 전환은 내 정보(관리자)에서만 */
    var adm = isAdmin() && S.mode !== 'customer';
    b.classList.toggle('is-on', adm);
    if (!adm) return;
    qa('[data-rk866-setmode]', b).forEach(function (x) {
      var on = x.getAttribute('data-rk866-setmode') === S.mode;
      x.classList.toggle('is-on', on);
      x.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }
  function placeModeBar() {
    var b = id('rk866ModeBar'); if (!b) return;
    if (S.mode === 'control') {
      var slot = id('rk866CdModeSlot');
      if (slot && b.parentNode !== slot) slot.appendChild(b);
      b.classList.remove('is-float'); b.classList.add('in-dark');
    } else if (S.mode === 'driver') {
      var slot2 = id('rk866DvModeSlot');
      if (slot2 && b.parentNode !== slot2) slot2.appendChild(b);
      b.classList.remove('is-float'); b.classList.remove('in-dark');
    } else {
      /* 홈(고객 모드)에서는 바를 아예 두지 않는다 — 내 정보 «관리 도구»에서 전환 */
      if (b.parentNode) b.parentNode.removeChild(b);
      b.classList.remove('is-float'); b.classList.remove('is-on'); b.classList.remove('in-dark');
      return;
    }
    paintModeBar();
  }
  function setMode(m) {
    if (m !== 'customer' && !isAdmin()) m = 'customer';
    if (m === 'control') { closeDriver(); S.mode = 'control'; openControl(); }
    else if (m === 'driver') { closeControl(); S.mode = 'driver'; openDriver(); }
    else { S.mode = 'customer'; closeControl(); closeDriver(); htmlEl().setAttribute('data-rk866-mode', 'customer'); try { if (window.rkNcClose && id('rk-nc') && !id('rk-nc').hidden) window.rkNcClose(); } catch (e0) {} syncUrl(); placeModeBar(); }
    htmlEl().setAttribute('data-rk866-mode', S.mode);
    placeModeBar();
    try { window.__rk866Mode = { mode: S.mode, at: now() }; } catch (e1) {}
  }
  function syncUrl() {
    try {
      var u = new URL(location.href);
      if (S.mode === 'control') u.searchParams.set('control', '1'); else u.searchParams.delete('control');
      if (S.mode === 'driver') u.searchParams.set('mode', 'driver'); else u.searchParams.delete('mode');
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    } catch (e) {}
  }

  /* ══════════════════════════════════════════════════════════════════════
     67번 [렉카연대 접수하기] → 실서버 POST /api/dispatch/submit
     ══════════════════════════════════════════════════════════════════════ */
  function installFetchHook() {
    if (window.__rk866FetchWrapped) return;
    window.__rk866FetchWrapped = true;
    var orig = window.fetch.bind(window);
    window.fetch = function (input, init) {
      try {
        var url = (typeof input === 'string') ? input : (input && input.url) || '';
        var path = url.replace(/^https?:\/\/[^/]+/i, '').split('?')[0].replace(/\/+$/, '');
        if (path === '/api/dispatch/request' && init && String(init.method || 'GET').toUpperCase() === 'POST') {
          var st = null;
          try { st = window.__rk67 && window.__rk67.state ? window.__rk67.state() : null; } catch (e0) {}
          if (st && st.open && st.stage === 3) return submitVia66(orig, init, st);
        }
      } catch (e1) {}
      return orig.apply(window, arguments);
    };
  }
  function submitVia66(orig, init, st) {
    var p = {}; try { p = JSON.parse(init.body || '{}'); } catch (e) {}
    var addr = clean(p.addr || window.__rk866FullAddr || '') || clean(window.__goNowAddr || '');
    if (!addr) { try { addr = clean(String((id('rk67Loc') || {}).textContent || '').replace(/^[^\s]*\s*/, '')); } catch (e2) {} }
    var lat = Number(p.lat), lng = Number(p.lng);
    if (!isFinite(lat) || !lat) { try { var gp = window.__goNowPos || {}; lat = Number(gp.lat) || 0; lng = Number(gp.lng) || 0; } catch (e3) {} }
    var mode = st.mode || 'guest';
    var sp = mode === 'member' ? savedProfile() : { name: '', phone: '', car: '' };
    var payload = {
      mode: mode,
      symptom: st.symptomLabel || st.symptom || p.symptom || '출동',
      symptom_code: st.symptom || '',
      addr_ko: addr, lat: lat, lng: lng,
      phone: mode === 'personal' ? '' : (clean(p.phone || '') || sp.phone || ''),
      name: clean(p.name || '') || sp.name || '',
      car: clean(p.car || '') || sp.car || '',
      src: 'rk67-v866'
    };
    try { window.__rk866LastSubmit = { ok: false, pending: true, at: now(), payload: payload }; } catch (e4) {}
    return orig(API + '/api/dispatch/submit', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), cache: 'no-store'
    }).then(function (r) {
      return r.json().then(function (j) { return { s: r.status, j: j }; });
    }).then(function (x) {
      var j = x.j;
      if (x.s === 200 && j && j.ok && j.id) {
        S.lastSubmit = { ok: true, id: String(j.id), at: now(), mode: payload.mode, symptom: payload.symptom, addr_ko: payload.addr_ko, ts: j.ts };
        lsSet('rk866_last_receipt_v1', JSON.stringify(S.lastSubmit));
        try { window.__rk866LastSubmit = S.lastSubmit; } catch (e5) {}
        return new Response(JSON.stringify({ ok: true, code: String(j.id), status: 'NEW', at: j.at, ts: j.ts }), { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
      }
      S.lastSubmit = { ok: false, at: now(), error: (j && j.error) || ('http_' + x.s) };
      try { window.__rk866LastSubmit = S.lastSubmit; } catch (e6) {}
      throw new Error('rk866_submit_failed');
    });
  }

  /* ══════════════════════════════════════════════════════════════════════
     67번 3모드 실제 차이 (#19:48 · #19:47) — 등록 고객 / 비회원 / 개인
     ══════════════════════════════════════════════════════════════════════ */
  function savedProfile() {
    var out = { name: '', phone: '', car: '' };
    try {
      var p = JSON.parse(lsGet('rk853_profile_v1') || 'null') || {};
      var c = JSON.parse(lsGet('rk_cust_car_v1') || 'null') || {};
      out.name = clean(p.name || c.name || '');
      out.phone = clean(p.phone || c.tel || c.phone || '');
      out.car = clean([p.car || c.model || c.car || '', p.plate || c.plate || c.number || ''].filter(Boolean).join(' · '));
    } catch (e) {}
    return out;
  }
  function hasLoc67() {
    try { var p = window.__goNowPos; if (p && isFinite(Number(p.lat)) && isFinite(Number(p.lng)) && Math.abs(Number(p.lat)) > 0.0001) return true; } catch (e) {}
    return false;
  }
  function loc67Text() {
    var a = clean(window.__goNowAddr || '');
    if (a) return a;
    try { return clean(String((id('rk67Loc') || {}).textContent || '').replace(/^[^\s]*\s*/, '')); } catch (e) { return ''; }
  }
  function enhance67Stage0() {
    var m = id('rk67Modes'); if (!m || m.getAttribute('data-rk866') === '1') return;
    m.setAttribute('data-rk866', '1');
    var a = id('rk67ModeMember'), b = id('rk67ModeGuest'), c = id('rk67ModePersonal');
    if (a) { var s1 = a.querySelector('small'); if (s1) s1.textContent = '정회원 우선 배정 · 내 차 자동 채움'; }
    if (b) { var s2 = b.querySelector('small'); if (s2) s2.textContent = '전화번호로 접수 · 1599-4984 통화 접수'; }
    if (c) { var s3 = c.querySelector('small'); if (s3) s3.textContent = '번호 없이 간단 접수'; }
  }
  function enhance67Stage2(st) {
    var body = id('rk67Body'); if (!body) return;
    var mode = st.mode || 'guest';
    /* v892 120번 — 3/3 이 다시 그려지면(data-rk866-mode 속성은 남아 있음) 비회원 안내 박스가 사라져
       50% 카드에 어색한 빈 틈이 생기던 버그 수정: 안내 박스(#rk866ModeNotice)가 없으면 다시 넣는다 */
    if (body.getAttribute('data-rk866-mode') !== mode || !id('rk866ModeNotice')) {
      body.setAttribute('data-rk866-mode', mode);
      var oldN = id('rk866ModeNotice'); if (oldN) oldN.remove();
      var sum = id('rk67Sum');
      var anchor = (sum && sum.nextSibling) ? sum.nextSibling : (id('rk67Fields') || null);
      var note = document.createElement('div');
      note.id = 'rk866ModeNotice';
      if (mode === 'personal') {
        note.className = 'rk866-mnotice is-personal';
        var fields = id('rk67Fields'); if (fields) fields.style.display = 'none';
        var ph0 = id('rk67Phone'); if (ph0) ph0.value = '01000000000';   /* gn67Submit 통과용 내부값 — 서버에는 번호 없이 보냄 */
        var nm0 = id('rk67Name'); if (nm0) nm0.value = '';
        note.innerHTML = '<b>개인 · 간단 접수</b>'
          + '<em>번호 입력 없이 1탭 접수 — 관제에서 전화로 확인드려요</em>'
          + '<div class="rk866-mloc">📍 현재 위치 <span id="rk866MLoc">' + esc(loc67Text() || '확인 중…') + '</span></div>'
          + '<button type="button" class="rk866-mretry" id="rk866RetryGps" style="display:' + (hasLoc67() ? 'none' : 'inline-flex') + '">📍 위치 다시 잡기</button>';
      } else if (mode === 'member') {
        note.className = 'rk866-mnotice is-member';
        var sp = savedProfile();
        var phm = id('rk67Phone'), carm = id('rk67Car');
        if (phm && !clean(phm.value) && sp.phone) phm.value = sp.phone;
        if (carm && !clean(carm.value) && sp.car) carm.value = sp.car;
        note.innerHTML = '<b>✓ 회원 확인' + (sp.name ? ' · ' + esc(sp.name) : '') + '</b>'
          + '<em>회원 우선 배정 · 회원 정산 기준으로 접수돼요</em>'
          + '<div class="rk866-mloc">📍 현재 위치 <span id="rk866MLoc">' + esc(loc67Text() || '확인 중…') + '</span></div>';
      } else {
        note.className = 'rk866-mnotice is-guest';
        note.innerHTML = '<b>비회원 접수</b>'
          + '<em>비회원 견적 · 연락처(010) 필수</em>'
          + '<a class="rk866-gcall" id="rk866GuestCall" href="tel:15994984">📞 전화로 접수 1599-4984</a>';
      }
      if (anchor && anchor.parentNode === body) body.insertBefore(note, anchor); else body.appendChild(note);
    }
    var ml = id('rk866MLoc'); if (ml) { var lt = clean(loc67Text() || ''); if (lt && ml.textContent !== lt) ml.textContent = lt; }
    var rb = id('rk866RetryGps'); if (rb) rb.style.display = hasLoc67() ? 'none' : 'inline-flex';
    if (mode === 'member') { var err = id('rk67Err'); if (err && !err.hidden && /비회원/.test(err.textContent || '')) err.textContent = '회원 연락처를 확인해 주세요 — 내 연락처를 입력하면 다음부터 자동 채워요.'; }
  }

  /* 67 상단 우측 — 🫧 산소방울 · 🔔 알림음성 → 반투명 검정 유리 박스 1개에 한 줄로 (19:49 ② · 19:50) */
  function bgfx67() { try { var v = lsGet('rk860z_bgfx_v1') || 'bubbles'; return BG_LIST.indexOf(v) >= 0 ? v : 'bubbles'; } catch (e) { return 'bubbles'; } }
  function paintAlert67() {
    var b = id('rk86667Alert'); if (!b) return;
    b.classList.toggle('is-off', !S.alert.on);
    b.setAttribute('aria-pressed', S.alert.on ? 'true' : 'false');
    b.textContent = S.alert.on ? '🔔 알림음성 ON' : '🔕 알림음성 OFF';
  }
  function ensureTopBox67() {
    var box = id('rk866TopBox');
    if (!box) {
      box = document.createElement('div');
      box.id = 'rk866TopBox'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', '배경 연출 · 알림음성');
      box.innerHTML = '<button type="button" id="rk86667Bg" aria-label="배경 연출 바꾸기">' + BG_LB[S.bg] + '</button>'
        + '<button type="button" id="rk86667Alert" aria-pressed="true">🔔 알림음성 ON</button>';
      box.addEventListener('click', onTopBox67Click);
      document.body.appendChild(box);
    }
    paintAlert67();
    var b = id('rk86667Bg'); if (b) { var cur = bgfx67(); var lb = BG_LB[cur] || BG_LB.bubbles; if (b.textContent !== lb) b.textContent = lb; }
  }
  function onTopBox67Click(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk86667Bg')) {
      e.preventDefault(); e.stopPropagation();
      try { var fx = id('rk67FxBtn'); if (fx) fx.click(); } catch (e0) {}
      var cur = bgfx67(); var lb = id('rk86667Bg'); if (lb) lb.textContent = BG_LB[cur] || BG_LB.bubbles;
      return;
    }
    if (t.closest('#rk86667Alert')) { e.preventDefault(); e.stopPropagation(); toggleAlert(); return; }
  }

  function onDocCapture(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk866RetryGps')) {
      e.preventDefault(); e.stopImmediatePropagation(); e.stopPropagation();
      try { var g = id('rk67Gps'); if (g) g.click(); } catch (e0) {}
      var err1 = id('rk67Err'); if (err1) { err1.hidden = false; err1.textContent = '위치 권한을 허용하고 다시 잡아 주세요 — 잡히면 바로 접수돼요.'; }
      return;
    }
    if (t.closest('#rk67Submit')) {
      var st = null; try { st = window.__rk67 && window.__rk67.state ? window.__rk67.state() : null; } catch (e2) {}
      if (st && st.open && st.stage === 2 && st.mode === 'personal' && !hasLoc67()) {
        e.preventDefault(); e.stopImmediatePropagation(); e.stopPropagation();
        var err2 = id('rk67Err'); if (err2) { err2.hidden = false; err2.textContent = '현재 위치를 확인할 수 없어요 — [📍 위치 다시 잡기]를 눌러 주세요.'; }
        var rb2 = id('rk866RetryGps'); if (rb2) rb2.style.display = 'inline-flex';
        return;
      }
    }
  }

  /* ── 67 done 카드 보정 : ● LIVE · 접수 번호 · 상태 + 하단 [전화][관제 PIP][← 뒤로] ── */
  function enhance67() {
    var st = null;
    try { st = window.__rk67 && window.__rk67.state ? window.__rk67.state() : null; } catch (e0) {}
    if (!st || !st.open) {
      if (S.prev67Stage === 4) {
        /* done 카드가 자동으로 내려간 뒤(2초) — 실서버 접수였으면 관제 PIP 를 우측 상단에 올린다 */
        try { var gn = id('goNow'); if (gn && !gn.hidden && S.lastSubmit && S.lastSubmit.ok) showPip(S.lastSubmit.id); } catch (e1) {}
      }
      S.prev67Stage = -1;
      return;
    }
    S.prev67Stage = st.stage;
    ensureTopBox67();
    if (st.stage === 0) { enhance67Stage0(); return; }
    if (st.stage === 2) { enhance67Stage2(st); return; }
    if (st.stage !== 4) return;
    var body = id('rk67Body'); if (!body) return;
    var wait = id('rk67Wait');
    var real = !!(S.lastSubmit && S.lastSubmit.ok && String(S.lastSubmit.id) === String(st.code));
    if (real && wait) {
      var sub = wait.querySelector('.rk67-sub');
      if (sub && sub.getAttribute('data-rk866') !== '1') {
        sub.setAttribute('data-rk866', '1');
        sub.innerHTML = '<span class="rk866-done-live"><i></i>LIVE · 접수 번호 <b>' + esc(st.code) + '</b> · <em>상태 NEW · 상황실 대기 중</em></span>';
      }
    }
    if (!id('rk866DoneBar')) {
      var personal = !!(real && S.lastSubmit.mode === 'personal');
      var bar = document.createElement('div');
      bar.id = 'rk866DoneBar';
      var barCls = 'rk866-donebar' + (personal ? ' is-personal' : '');
      bar.className = barCls;
      bar.innerHTML = '<a class="rk866-dbtn rk866-dbtn-call" id="rk866DoneCall" href="tel:15994984" aria-label="1599-4984 전화 연결">' + (personal ? '📞 1599-4984 전화 연결' : '📞 전화') + '</a>'
        + '<button type="button" class="rk866-dbtn rk866-dbtn-pip" id="rk866DonePip" aria-label="관제 미니창 열기">🖥 관제 미니창</button>'
        + '<button type="button" class="rk866-dbtn rk866-dbtn-back" id="rk866DoneBack" aria-label="뒤로 — 홈으로">← 뒤로</button>';
      body.appendChild(bar);
    }
  }
  function onDoneBarClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk866DoneBack')) {
      e.preventDefault(); e.stopPropagation();
      hidePip();
      try { window.__rk67.close(); } catch (e0) {}
      try { window.__talk.closeGoNow(); } catch (e1) {}
      return;
    }
    if (t.closest('#rk866DonePip')) {
      e.preventDefault(); e.stopPropagation();
      var code = ''; try { code = String(window.__rk67.state().code || ''); } catch (e2) {}
      /* v906 — [관제 미니창] 1탭: 홈으로 튕기지 않고 바로 실시간 관제 화면(③)을 연다.
         rk867 on67Closed 가 «자동 닫힘»으로 오인해 cleanToPip(홈 튕김)하지 않도록 표시를 남긴다. */
      try { window.__rk906PipTap = { at: Date.now(), code: code || '' }; } catch (e6) {}
      try { if (window.__rk815t && window.__rk815t.closeSheet) window.__rk815t.closeSheet(true); } catch (e4) {}
      try { window.__talk.openGoNow({}); } catch (e7) {}
      try { if (window.__rk815t && window.__rk815t.setStep) window.__rk815t.setStep(3); } catch (e5) {}
      try { window.__rk67.close(); } catch (e3) {}
      showPip(code || (S.lastSubmit && S.lastSubmit.id) || '');
      return;
    }
  }

  /* ── 관제 PIP (우측 상단 미니 관제 창) ───────────────────────────────── */
  function ensurePip() {
    if (id('rk866Pip')) return;
    var d = document.createElement('div');
    d.id = 'rk866Pip';
    d.setAttribute('role', 'button');
    d.setAttribute('tabindex', '0');
    d.setAttribute('aria-label', '관제 미니창 — 실시간 관제 화면 열기');
    d.innerHTML = '<span class="rk866-pip-dot"></span><span><b>● 관제 중 · 접수 #<i id="rk866PipCode">—</i></b><span>탭하면 실시간 관제 화면 열기</span></span>'
      + '<button type="button" class="rk866-pip-x" id="rk866PipX" aria-label="관제 미니창 닫기">✕</button>';
    document.body.appendChild(d);
    d.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.closest && t.closest('#rk866PipX')) { e.preventDefault(); e.stopPropagation(); hidePip(); return; }
      e.preventDefault(); e.stopPropagation();
      hidePip();
      try { window.__talk.openGoNow({}); } catch (e0) {}
      try { if (window.__rk815t && window.__rk815t.setStep) window.__rk815t.setStep(3); } catch (e1) {}
    });
  }
  function showPip(code) {
    ensurePip();
    var p = id('rk866Pip'); if (!p) return;
    if (id('rk866PipCode')) id('rk866PipCode').textContent = code || '—';
    p.classList.add('is-on');
    try { window.__rk866Pip = { on: true, code: code || '', at: now() }; } catch (e) {}
  }
  function hidePip() {
    var p = id('rk866Pip'); if (p) p.classList.remove('is-on');
    try { window.__rk866Pip = { on: false, at: now() }; } catch (e) {}
  }

  /* ── 촉각 ripple (탭 지점에서 번지는 280ms 반투명 물결) ──────────────── */
  var RIP_SEL = '#rk866Control button, #rk866Control a, #rk866Driver button, #rk866Driver a, #rk866ModeBar button, #rk866Pip, #rk866Pip button, #rk866DoneBar button, #rk866DoneBar a, #rk67Submit, #rk67Back, #rk67Modes button, #rk67SymGrid button';
  function installRipple() {
    document.addEventListener('pointerdown', function (e) {
      try {
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        var t = e.target; if (!t || !t.closest) return;
        var b = t.closest(RIP_SEL); if (!b) return;
        var r = b.getBoundingClientRect();
        var x = (e.clientX || 0) - r.left, y = (e.clientY || 0) - r.top;
        if (!(x > 0 && y > 0 && x < r.width && y < r.height)) { x = r.width / 2; y = r.height / 2; }
        var d = Math.max(r.width, r.height) * 1.5;
        var sp = document.createElement('span');
        sp.className = 'rk866-ripple';
        sp.style.left = x + 'px'; sp.style.top = y + 'px'; sp.style.width = d + 'px'; sp.style.height = d + 'px';
        b.appendChild(sp);
        setTimeout(function () { try { sp.remove(); } catch (e0) {} }, 300);
        try { window.__rk866Ripples = (window.__rk866Ripples || 0) + 1; } catch (e1) {}
      } catch (e2) {}
    }, { capture: true, passive: true });
  }

  /* ── 주기 틱 ─────────────────────────────────────────────────────────── */
  function tick() {
    S.ticks++;
    try {
      var clk = id('rk866CtrlClock'); if (clk) { var t = fmtClock(); if (clk.textContent !== t) clk.textContent = t; }
      /* 토스트 자동 내림 */
      var to = id('rk866Toast');
      if (to && to.classList.contains('is-on') && S.ctrl.toastAt && now() > S.ctrl.toastAt) { to.classList.remove('is-on'); S.ctrl.toastAt = 0; }
      /* 배경 기본값(첫 생성) */
      if (id('rk866Control') && !id('rk866Control').getAttribute('data-rk866-bg')) paintBg();
      /* 모드바 — 관리자만 표시 */
      ensureModeBar(); placeModeBarIfNeeded();
      /* 관리자 인증 후 ?control=1 이면 전체 상황실 열기 */
      if (S.wantedControl && isAdmin() && !S.ctrl.open && !S._openedOnce) {
        S._openedOnce = true;
        setMode('control');
      }
      /* ?control=1 인데 일반 고객이면 기존 PIN 잠금에 맡기고 아무것도 열지 않는다 */
      normalize67Addr(); fix67LivePill();
      enhance67();
      /* 오래된 fresh 정리 */
      var k; for (k in S.ctrl.fresh) if (S.ctrl.fresh[k] && now() > S.ctrl.fresh[k]) delete S.ctrl.fresh[k];
      if (S.drv.fresh) for (k in S.drv.fresh) if (S.drv.fresh[k] && now() > S.drv.fresh[k]) delete S.drv.fresh[k];
    } catch (e) {}
  }
  var _lastAdmin = null;
  function placeModeBarIfNeeded() {
    var a = isAdmin();
    if (a !== _lastAdmin) {
      _lastAdmin = a;
      var b = id('rk866ModeBar'); if (b) { b.classList.toggle('is-on', a); }
      if (a) placeModeBar();
    }
  }

  function init() {
    try {
      var sp = new URLSearchParams(location.search || '');
      if (String(sp.get('control') || '') === '1') S.wantedControl = true;
    } catch (e0) {}
    installFetchHook();
    ensureModeBar();
    ensureControl();
    ensureDriver();
    installRipple();
    document.addEventListener('click', onDoneBarClick, true);
    document.addEventListener('click', onDocCapture, true);
    try {
      var mo = new MutationObserver(function () { try { enhance67(); } catch (e) {} });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-rk67', 'data-rk67-stage'] });
    } catch (e1) {}
    paintBg(); paintAlertToggle();
    tick();
    setInterval(tick, 140);
    try {
      window.addEventListener('pointerdown', function () { try { actx(); } catch (e) {} }, { capture: true, passive: true });
    } catch (e2) {}
    try {
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible') { try { ctrlPoll(); drvPoll(); } catch (e3) {} }
      });
    } catch (e4) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* ── 테스트·검수용 상태 노출 ─────────────────────────────────────────── */
  window.__rk866 = {
    version: V, api: API,
    isAdmin: isAdmin, shortAddr: shortAddr,
    state: function () {
      return {
        version: V, mode: S.mode, ticks: S.ticks,
        admin: isAdmin(),
        bg: S.bg, loc: S.loc,
        alert: { on: S.alert.on, last: S.alert.last, log: S.alert.log.slice(-6), ctxState: S.alert.ctx ? S.alert.ctx.state : 'none' },
        control: { open: S.ctrl.open, count: (S.ctrl.items || []).length, lastSync: S.ctrl.lastSync, err: S.ctrl.err,
          items: (S.ctrl.items || []).map(function (x) { return { id: x.id, status: x.status, symptom: x.symptom, addr_ko: x.addr_ko, phone: x.phone, phone_masked: x.phone_masked, mode: x.mode }; }) },
        driver: { open: S.drv.open, online: S.drv.online, count: (S.drv.items || []).length, lastSync: S.drv.lastSync, err: S.drv.err,
          items: (S.drv.items || []).map(function (x) { return { id: x.id, status: x.status, symptom: x.symptom, addr_ko: x.addr_ko }; }) },
        lastSubmit: S.lastSubmit,
        lastStatus: window.__rk866LastStatus || null
      };
    },
    setMode: setMode, openControl: function () { setMode('control'); }, closeControl: function () { setMode('customer'); },
    openDriver: function () { setMode('driver'); }, closeDriver: function () { setMode('customer'); },
    cycleBg: cycleBg, alertTest: function () { actx(); return playAlert('test', {}); },
    refresh: function () { if (S.ctrl.open) ctrlPoll(); if (S.drv.open) drvPoll(); },
    hidePip: hidePip, showPip: showPip
  };
})();
