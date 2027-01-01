/*! rk-v880-dispatch-86.js — 86번 [작업중] 출동접수 지도 UI 리디자인 + 접수 완료 겹침/번호 수리
 *  [로컬 미리보기 전용 — 커밋·푸시·배포 금지]  새 파일 독립 추가 (기존 파일 수정 0 · talk.html 2줄만 추가)
 *  ① 빨간 📍 핀 삭제 → ● 초록 점등(실시간 GPS 수신 펄스)
 *  ② 우상단 스피커 → 부드러운 파장(웨이브) 아이콘 (ON 파동 · OFF 잔잔한 음소거)
 *  ③ 우하단 현위치 → 레이더 스캔 파동 원형 버튼 (평소 은은한 링 · 탭 1회 스캔 파동)
 *  ④ 도로명·지번 상세주소 1줄(● 옆 · 말줄임 · 탭 시 전체 확인/수정)
 *  ⑤ 글씨 대비 3곳 (비회원 버튼 진한 주황 · LIVE · 상세주소 배지)  ⑥ 아주 연한 투명 유리 #213471
 *  ⑦ 연락처 010- 기본값 + 자동 하이픈 · 동의 문구 1줄  ⑧ 시트 열림 중 지도 핀치·드래그
 *  ⑨ 접수 완료 겹침 0 · 접수번호 단일화 · 빈 공간 0 · 하단 잘림 0
 *  ⑩ 1/3 [← 뒤로] → 전체 지도 → 다시 [← 뒤로] → 홈
 *  검증 API: window.__rk86.state() */
(function () {
  'use strict';
  if (window.__rk86) return;
  var V = 'rk880-dispatch86-20261229';
  var H = document.documentElement;
  try { H.setAttribute('data-rk86', '1'); } catch (eH0) {}

  var S = {
    ticks: 0, errors: [],
    curKey: '', addrFull: '', addrRoad: '', addrNum: '', addrSrc: '', addrAt: 0, addrManual: '', detailTriedKey: '', detailBusy: '', addrFetches: 0,
    locPainted: 0, locRebuilds: 0, sndPainted: 0, gpsPainted: 0,
    scans: 0, lastScanAt: 0,
    phoneDefaults: 0, phoneFormats: 0, lastPhone: '',
    consentPatched: 0, waitPatched: 0, donePatched: 0,
    lastCode: '', pipHides: 0, pipFixes: 0, closedHandled: 0, lastAutoClosedAt: 0,
    backSteps: 0, stackPatched: 0, addrPopOpens: 0,
    addrLockOn: false, addrLockVal: '',
    wasOpen: false, wasStage: -1, lastAttr: '', moBody: null, moAttr: null, moT: 0
  };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function now() { return Date.now(); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function st67() { try { return (window.__rk67 && window.__rk67.state) ? window.__rk67.state() : null; } catch (e) { return null; } }
  function isOpen() { var s = st67(); return !!(s && s.open); }
  function stageNow() { var s = st67(); return (s && s.open) ? s.stage : -1; }
  function alertOn() {
    try { var s = (window.__rk866 && window.__rk866.state) ? window.__rk866.state() : null; if (s && s.alert) return !!s.alert.on; } catch (e0) {}
    try { return localStorage.getItem('rk866_alert_on_v1') !== '0'; } catch (e1) { return true; }
  }
  function posLL() {
    try { var p = window.__goNowPos; if (p && isFinite(Number(p.lat)) && isFinite(Number(p.lng)) && Number(p.lat)) return { lat: Number(p.lat), lng: Number(p.lng) }; } catch (e0) {}
    try { var g = window.__goNowGps; if (g && isFinite(g.lat) && isFinite(g.lng)) return { lat: Number(g.lat), lng: Number(g.lng) }; } catch (e1) {}
    return null;
  }

  /* ── ②③ 아이콘 SVG ─────────────────────────────────────────────────── */
  /* v915 (158번 ⑤) — 지도 오른쪽 위 «옛 검정 스피커» → 최신형 둥근 SVG 스피커(켜짐/꺼짐) */
  var SND_SVG_ON = '<svg class="rk86-new-snd" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
    + '<path d="M4 9.6h3.2L12 5.6v12.8L7.2 14.4H4z"/>'
    + '<path d="M15.4 9.2a4 4 0 0 1 0 5.6M17.8 6.8a7.2 7.2 0 0 1 0 10.4"/>'
    + '</svg>';
  var SND_SVG_OFF = '<svg class="rk86-new-snd" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
    + '<path d="M4 9.6h3.2L12 5.6v12.8L7.2 14.4H4z"/>'
    + '<path d="m15.6 9.6 4.8 4.8M20.4 9.6l-4.8 4.8"/>'
    + '</svg>';
  var RADAR_SVG = '<svg class="rk86-radar-svg" viewBox="0 0 48 48" aria-hidden="true" focusable="false">'
    + '<circle class="rk86-rring" cx="24" cy="24" r="19"></circle>'
    + '<circle class="rk86-rring r2" cx="24" cy="24" r="12.5"></circle>'
    + '<circle class="rk86-rring" cx="24" cy="24" r="6.5"></circle>'
    + '<g class="rk86-rsweep"><path d="M24 24 L24 5 A19 19 0 0 1 37.4 10.6 Z" fill="rgba(14,165,233,.22)"></path>'
    + '<path d="M24 24 L24 5" fill="none" stroke="#0ea5e9" stroke-width="1.9" stroke-linecap="round"></path></g>'
    + '<circle class="rk86-rdot" cx="24" cy="24" r="2.6"></circle>'
    + '</svg>';

  function ensureSnd() {
    var b = id('rk8681Snd'); if (!b) return;
    var off = b.classList.contains('is-off');
    var want = off ? 'off' : 'on';
    if (b.getAttribute('data-rk915-snd') !== want) {
      b.innerHTML = off ? SND_SVG_OFF : SND_SVG_ON;
      b.setAttribute('data-rk915-snd', want);
      S.sndPainted++;
    }
  }
  function ensureGps() {
    var g = id('rk67Gps'); if (!g) return;
    if (!g.querySelector('.rk86-radar-svg')) { g.innerHTML = RADAR_SVG; S.gpsPainted++; }
  }

  /* ── ①④ 좌상단 상세주소 배지 (● + 1줄 말줄임) ──────────────────────── */
  function addrText() {
    if (S.addrManual) return S.addrManual;
    if (S.addrFull) return S.addrFull;
    var a = clean(window.__goNowAddr || '');
    if (a) return a;
    try { var al = id('rk859AddrLine'); if (al) { var t = clean(String(al.textContent || '').replace(/^[^\s]*\s*/, '')); if (t) return t; } } catch (e0) {}
    /* v926 (212번) — 위치 미허용(GPS 없음 · 주소 없음): «위치 미연결» 로 통일 */
    return '위치 미연결';
  }
  function patchLocProp(loc) {
    if (!loc || loc.__rk86Prop) return;
    loc.__rk86Prop = 1;
    try {
      Object.defineProperty(loc, 'textContent', {
        configurable: true,
        get: function () { var t = loc.querySelector('.rk86-loc-tx'); return t ? t.textContent : ''; },
        set: function (v) {
          var t = loc.querySelector('.rk86-loc-tx'); if (!t) return;
          var s = clean(String(v == null ? '' : v)).replace(/^\uD83D\uDCCD\s*/, '');
          if (t.textContent !== s) t.textContent = s;
        }
      });
    } catch (e1) {}
  }
  function ensureLoc() {
    var loc = id('rk67Loc'); if (!loc) return;
    if (!loc.querySelector('.rk86-loc-tx') || !loc.querySelector('.rk86-gpsdot')) {
      loc.innerHTML = '<i class="rk86-gpsdot" aria-hidden="true"></i><span class="rk86-loc-tx"></span>';
      S.locRebuilds++;
    }
    patchLocProp(loc);
    var tx = loc.querySelector('.rk86-loc-tx');
    var want = addrText();
    if (tx && tx.textContent !== want) tx.textContent = want;
    if (loc.getAttribute('data-rk86-addr') !== want) {
      loc.setAttribute('data-rk86-addr', want);
      loc.setAttribute('title', want);
      loc.setAttribute('aria-label', '현재 위치 ' + want + ' — 탭하면 전체 주소 확인·수정');
      S.locPainted++;
    }
  }

  /* ── ④ 상세주소 lock — 다른 레이어가 동 단위로 덮어써도 상세주소 유지 (rk67 열린 동안만) ── */
  function lockAddrProp() {
    if (S.addrLockOn) return;
    try {
      S.addrLockVal = clean(window.__goNowAddr || '');
      Object.defineProperty(window, '__goNowAddr', {
        configurable: true, enumerable: true,
        get: function () { return S.addrManual || S.addrFull || S.addrLockVal; },
        set: function (v) { if (S.addrManual || S.addrFull) return; S.addrLockVal = clean(v || ''); }
      });
      S.addrLockOn = true;
    } catch (e0) {}
  }
  function unlockAddrProp() {
    if (!S.addrLockOn) return;
    try { delete window.__goNowAddr; } catch (e0) {}
    try { window.__goNowAddr = S.addrManual || S.addrFull || S.addrLockVal; } catch (e1) {}
    S.addrLockOn = false;
  }

  /* ── ④ 상세주소 조회(도로명·지번) ─────────────────────────────────── */
  function syncAddr() {
    if (S.addrManual) {
      if (clean(window.__goNowAddr || '') !== S.addrManual) { try { window.__goNowAddr = S.addrManual; } catch (eM0) {} }
      return;
    }
    var p = posLL(); if (!p) return;
    var key = p.lat.toFixed(5) + ',' + p.lng.toFixed(5);
    if (S.curKey !== key) { S.curKey = key; S.addrFull = ''; S.addrRoad = ''; S.addrNum = ''; S.addrSrc = ''; S.detailTriedKey = ''; S.detailBusy = ''; }
    if (S.addrFull) {
      if (clean(window.__goNowAddr || '') !== S.addrFull) { try { window.__goNowAddr = S.addrFull; } catch (eM1) {} }
      return;
    }
    if (S.detailTriedKey === key || S.detailBusy === key) return;
    if (!window.__rk859 || typeof window.__rk859.addrFetch !== 'function') return;
    S.detailTriedKey = key; S.detailBusy = key; S.addrFetches++;
    var done = function (f) {
      if (S.detailBusy === key) S.detailBusy = '';
      if (!f || !f.address) return;
      if (S.curKey !== key) return;
      S.addrFull = clean(f.address); S.addrRoad = f.road || ''; S.addrNum = f.num || ''; S.addrSrc = f.src || ''; S.addrAt = now();
      var cur = clean(window.__goNowAddr || '');
      if (f.road || f.hasNumber || S.addrFull.length > cur.length) { try { window.__goNowAddr = S.addrFull; } catch (eM2) {} }
      ensureLoc();
    };
    try {
      var pr = window.__rk859.addrFetch(p.lat, p.lng);
      if (pr && typeof pr.then === 'function') pr.then(done, function () { if (S.detailBusy === key) S.detailBusy = ''; });
      else done(pr);
    } catch (eA) { S.detailBusy = ''; }
  }

  /* ── ⑦ 연락처 010- 기본값 + 자동 하이픈 · 동의 1줄 ────────────────── */
  function nativeSet(el, v) {
    try { var d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'); if (d && d.set) d.set.call(el, v); else el.value = v; } catch (e0) { el.value = v; }
  }
  function fmtPhone(raw) {
    var d = String(raw || '').replace(/\D/g, '');
    if (!d) return '';
    if (d.indexOf('010') === 0) {
      d = d.slice(0, 11);
      if (d.length <= 3) return d;
      if (d.length <= 7) return '010-' + d.slice(3);
      return '010-' + d.slice(3, 7) + '-' + d.slice(7);
    }
    d = d.slice(0, 11);
    if (d.length <= 3) return d;
    if (d.length <= 7) return d.slice(0, 3) + '-' + d.slice(3);
    return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  }
  function ensurePhoneDefault() {
    if (stageNow() !== 2) return;
    var ph = id('rk67Phone'); if (!ph) return;
    if (ph.__rk86Def) return;
    ph.__rk86Def = 1;
    if (!clean(ph.value)) {
      nativeSet(ph, '010-');
      try { ph.setSelectionRange(4, 4); } catch (e0) {}
      S.phoneDefaults++;
      try { window.__rk86LastPhone = { value: ph.value, kind: 'default', at: now() }; } catch (e1) {}
    }
  }
  function onPhoneInput(e) {
    var t = e.target; if (!t || t.id !== 'rk67Phone') return;
    var raw = t.value;
    var v = fmtPhone(raw);
    if (v !== t.value) {
      nativeSet(t, v);
      try { if (t.setSelectionRange) t.setSelectionRange(v.length, v.length); } catch (e0) {}
      S.phoneFormats++;
    }
    S.lastPhone = t.value;
    try { window.__rk86LastPhone = { value: t.value, raw: raw, kind: 'input', at: now() }; } catch (e1) {}
  }
  function ensureConsent() {
    if (stageNow() !== 2) return;
    var lb = id('rk67ConsentLb'); if (!lb) return;
    var sp = lb.querySelector('span'); if (!sp) return;
    if (sp.getAttribute('data-rk86') === '1') return;
    sp.setAttribute('data-rk86', '1');
    sp.innerHTML = '<b>[필수]</b> 개인정보 이용 동의 — 배정된 기사님 연락처에만 사용';
    S.consentPatched++;
  }

  /* ── ⑨ 연결 중 · 접수 완료 ─────────────────────────────────────────── */
  function ensureWait() {
    if (stageNow() !== 3) return;
    var sub = q('#rk67Wait .rk67-sub');
    if (!sub) return;
    var want = '잠시만 기다려 주세요 — 연결되면 접수번호를 띄워 드려요.';
    if (sub.textContent !== want) { sub.textContent = want; S.waitPatched++; }
  }
  function latestCode() {
    var s = st67() || {};
    var c = clean(s.code || '');
    if (c && c !== 'MOCK') return c;
    try { var r = window.__rk815t && window.__rk815t.state ? window.__rk815t.state().receipt : null; if (r && r.code) return clean(r.code); } catch (e0) {}
    try { var j = window.__rk866 && window.__rk866.state().lastSubmit; if (j && j.ok && j.id) return clean(j.id); } catch (e1) {}
    return c;
  }
  function ensureDone() {
    if (stageNow() !== 4) return;
    var code = latestCode();
    if (code) S.lastCode = code;
    var el = id('rk67DoneCode'); if (!el) return;
    var cur = el.querySelector('.rk86-dc-no');
    if (!el.classList.contains('rk86-donecode') || !cur || clean(cur.textContent) !== code) {
      el.classList.add('rk86-donecode');
      el.innerHTML = '<span class="rk86-dc-lb">접수 완료 · 번호</span><b class="rk86-dc-no">' + esc(code || '—') + '</b>';
      S.donePatched++;
    }
  }
  function hidePipDuring() {
    var p = id('rk866Pip');
    if (p && p.classList.contains('is-on')) {
      try { if (window.__rk866 && window.__rk866.hidePip) window.__rk866.hidePip(); } catch (e0) {}
      S.pipHides++;
    }
  }
  function fixPipCode() {
    if (!S.lastCode) return;
    var p = id('rk866Pip'); if (!p || !p.classList.contains('is-on')) return;
    var el = id('rk866PipCode');
    if (el && clean(el.textContent) !== S.lastCode) { el.textContent = S.lastCode; S.pipFixes++; }
    try { if (window.__rk866Pip && window.__rk866Pip.code !== S.lastCode) window.__rk866Pip = { on: true, code: S.lastCode, at: now() }; } catch (e0) {}
  }
  function cleanToPip(code) {
    try { if (window.__rk815t && window.__rk815t.closeSheet) window.__rk815t.closeSheet(true); } catch (e0) {}
    try { if (window.__talk && window.__talk.closeGoNow) window.__talk.closeGoNow(); } catch (e1) {}
    try { if (window.__rk866 && window.__rk866.showPip) window.__rk866.showPip(code); } catch (e2) {}
    fixPipCode();
  }
  function onJustClosed(closedInfo) {
    if (S.wasStage === 4 && closedInfo && closedInfo.auto && closedInfo.code) {
      cleanToPip(closedInfo.code);
      S.closedHandled++;
      try { window.__rk86CloseClean = { code: closedInfo.code, at: now() }; } catch (e0) {}
    }
  }

  /* ── ⑩ 1/3 뒤로 → 전체 지도 → 다시 뒤로 → 홈 ──────────────────────── */
  function findStackIdx(key) {
    try { var s = window.__talk && window.__talk.rkStack ? window.__talk.rkStack : null; if (!s) return -1; for (var i = 0; i < s.length; i++) if (s[i] && s[i].key === key) return i; } catch (e) {}
    return -1;
  }
  /* v925 (item 6) — 1/3(증상 9칸)에서 «← 뒤로» = rk67 + 옛 바로출동 전체지도(#goNow)를 함께 닫고 홈 복귀.
     (v922 주석은 있었지만 rk-v880 캡처 핸들러가 먼저 stopImmediatePropagation 으로 backToFullMap 만 처리해
      옛 바로출동 지도가 남던 버그 → closeGoNow 먼저(스택·히스토리 정리) → rk67 닫기) */
  function close67ToHome() {
    try { if (window.__talk && window.__talk.closeGoNow) window.__talk.closeGoNow(); } catch (e0) {}
    try { window.__rk67.close(); } catch (e1) {}
    try { var dv = id('dvSheet'); if (dv) dv.style.display = 'none'; } catch (e2) {}
    S.backSteps++;
    try { window.__rk86Back = { to: 'home', via: 'button', at: now(), stack: (window.__talk && window.__talk.rkStack) ? window.__talk.rkStack.map(function (x) { return x.key; }) : [] }; } catch (e3) {}
  }
  function backToFullMap() {
    var s = st67(); if (!s || !s.open || s.stage !== 0) return false;
    var stack = null; try { stack = window.__talk && window.__talk.rkStack ? window.__talk.rkStack : null; } catch (e0) {}
    var i = findStackIdx('rk67');
    var wasTop = !!(stack && i >= 0 && i === stack.length - 1);
    if (stack && i >= 0) stack.splice(i, 1);
    try { window.__rk67.close(); } catch (e1) {}       /* rk67 만 닫음 → 바로출동 전체 지도 유지 */
    if (wasTop) { try { history.back(); } catch (e2) {} }
    S.backSteps++;
    try { window.__rk86Back = { to: 'fullmap', at: now(), stack: stack ? stack.map(function (x) { return x.key; }) : [] }; } catch (e3) {}
    return true;
  }
  /* v892 120번 — 접수 연결 중(3)·완료(4)에는 뒤로가기로도 안 닫힌다(시트 잠금).
     연결 중 뒤로가기는 막고 스택 한 겹을 다시 깔아 다음 뒤로가기까지 막는다. */
  function relock67() {
    try {
      var t = window.__talk; if (!t || !t.rkStack) return;
      var s = st67(); if (!s || !s.open || s.stage !== 3) return;
      if (findStackIdx('rk67') < 0) t.rkStack.push({ key: 'rk67', closeFn: stackClose67 });
      try { if (history && history.pushState) history.pushState({ rkTalk: 1, d: t.rkStack.length, k: 'rk67' }, '', location.href); } catch (eP) {}
    } catch (e0) {}
  }
  function stackClose67() {
    var s = st67(); if (!s || !s.open) return;
    if (s.stage === 0) {
      /* v922 (168⑦) — 출동접수 첫 화면에서 뒤로가기 1번 = 홈 복귀.
         (이전: rk67 만 닫고 옛 바로출동 전체지도(#goNow)가 남아 홈 위에 겹쳤다 → goNow 도 함께 닫는다) */
      try { window.__rk67.close(); } catch (e0) {}
      try { if (window.__talk && window.__talk.closeGoNow) window.__talk.closeGoNow(); } catch (e1b) {}
      S.backSteps++;
      try { window.__rk86Back = { to: 'home', via: 'history', at: now(), stack: (window.__talk && window.__talk.rkStack) ? window.__talk.rkStack.map(function (x) { return x.key; }) : [] }; } catch (e1) {}
      return;
    }
    if (s.stage > 0 && s.stage < 3) { try { window.__rk67.back(); } catch (e2) {} return; }
    if (s.stage === 3) {   /* 접수 연결 중 — 잘못된 뒤로가기로 홈에 튕기지 않게 잠금 */
      try { window.__rk86Locked = { at: now(), stage: 3 }; } catch (eL) {}
      setTimeout(relock67, 40);
      return;
    }
    /* 완료(4) — 사용자가 직접 뒤로가기 : [← 뒤로] 버튼과 같은 정리 */
    try { if (window.__rk866 && window.__rk866.hidePip) window.__rk866.hidePip(); } catch (eP2) {}
    try { window.__rk67.close(); } catch (e3) {}
    try { if (window.__talk && window.__talk.closeGoNow) window.__talk.closeGoNow(); } catch (e4) {}
  }
  function patchStack() {
    try {
      var s = window.__talk && window.__talk.rkStack; if (!s) return;
      for (var i = 0; i < s.length; i++) {
        if (s[i] && s[i].key === 'rk67' && s[i].closeFn !== stackClose67) { s[i].closeFn = stackClose67; S.stackPatched++; }
      }
    } catch (e0) {}
  }

  /* ── ③ 레이더 1회 스캔 파동 ───────────────────────────────────────── */
  function scanPulse() {
    var g = id('rk67Gps'); if (!g) return;
    try { g.classList.remove('is-scan'); void g.offsetWidth; g.classList.add('is-scan'); } catch (e0) {}
    S.scans++; S.lastScanAt = now();
    try { window.__rk86Scan = { n: S.scans, at: S.lastScanAt }; } catch (e1) {}
    setTimeout(function () { try { g.classList.remove('is-scan'); } catch (e2) {} }, 1000);
    /* 새 GPS 좌표 → 상세주소 다시 조회 */
    S.addrFull = ''; S.detailTriedKey = ''; S.detailBusy = ''; S.curKey = '';
  }

  /* ── ④ 주소 전체 확인/수정 팝오버 ──────────────────────────────────── */
  function ensureAddrPop() {
    if (id('rk86AddrPop')) return;
    var d = document.createElement('div');
    d.id = 'rk86AddrPop'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', '현재 위치 주소 확인·수정');
    d.innerHTML = '<div class="rk86-ap-hd"><b>현재 위치</b><button type="button" id="rk86AddrClose" aria-label="닫기">✕</button></div>'
      + '<div class="rk86-ap-full" id="rk86AddrFull">—</div>'
      + '<label class="rk86-ap-lb" for="rk86AddrInput">주소 직접 수정</label>'
      + '<input type="text" id="rk86AddrInput" autocomplete="off" placeholder="주소를 입력하세요">'
      + '<div class="rk86-ap-btns"><button type="button" id="rk86AddrSave">저장</button>'
      + '<button type="button" id="rk86AddrGps">현재 위치 다시 잡기</button></div>';
    document.body.appendChild(d);
  }
  function openAddrPop() {
    ensureAddrPop();
    var p = id('rk86AddrPop'); if (!p) return;
    var cur = addrText();
    var f = id('rk86AddrFull'); if (f) f.textContent = cur;
    var inp = id('rk86AddrInput'); if (inp) inp.value = S.addrManual || cur;
    p.classList.add('is-on');
    S.addrPopOpens++;
    try { if (inp) inp.focus(); } catch (e0) {}
  }
  function closeAddrPop() { var p = id('rk86AddrPop'); if (p) p.classList.remove('is-on'); }

  /* ── 클릭(캡처) — 상세주소 팝오버 · 레이더 스캔 · 1/3 뒤로 2단계 ──── */
  function onDocClickCapture(e) {
    try {
      var t = e.target; if (!t || !t.closest) return;
      var pop = id('rk86AddrPop');
      if (pop && pop.classList.contains('is-on') && t.closest('#rk86AddrPop')) {
        if (t.closest('#rk86AddrClose')) { e.preventDefault(); e.stopPropagation(); closeAddrPop(); return; }
        if (t.closest('#rk86AddrSave')) {
          e.preventDefault(); e.stopPropagation();
          var inp = id('rk86AddrInput'); var v = clean(inp ? inp.value : '');
          if (v) { S.addrManual = v; try { window.__goNowAddr = v; } catch (e1) {} ensureLoc(); }
          closeAddrPop(); return;
        }
        if (t.closest('#rk86AddrGps')) {
          e.preventDefault(); e.stopPropagation(); closeAddrPop();
          var g = id('rk67Gps'); if (g) { try { g.click(); } catch (e2) {} }
          return;
        }
        return;
      }
      if (pop && pop.classList.contains('is-on') && !t.closest('#rk86AddrPop') && !t.closest('#rk67Loc')) { closeAddrPop(); }
      if (t.closest('#rk67Loc')) { e.preventDefault(); e.stopPropagation(); openAddrPop(); return; }
      if (t.closest('#rk67Gps')) { scanPulse(); return; }
      if (t.closest('#rk67Back') || t.closest('#rk67TopBack')) {
        var s = st67();
        if (s && s.open && s.stage === 0) {
          e.preventDefault(); e.stopPropagation();
          try { e.stopImmediatePropagation(); } catch (e3) {}
          close67ToHome();
        }
      }
    } catch (e) {}
  }

  /* ── 옵저버 ────────────────────────────────────────────────────────── */
  function onAttrChange() {
    try {
      var open = H.getAttribute('data-rk67') === '1';
      var st = stageNow();
      if (!open && S.wasOpen) {
        var closed = null; try { closed = window.__rk67Closed || null; } catch (e0) {}
        var auto = !!(closed && closed.code && closed.at && (now() - closed.at) < 900 && closed.at !== S.lastAutoClosedAt);
        if (auto) S.lastAutoClosedAt = closed.at;
        unlockAddrProp();
        onJustClosed({ auto: auto, code: auto ? closed.code : '' });
      }
      S.wasOpen = open; S.wasStage = st;
    } catch (e1) {}
  }
  function ensureObservers() {
    try {
      if (!S.moAttr) {
        S.moAttr = new MutationObserver(function () { onAttrChange(); schedulePatch(); });
        S.moAttr.observe(H, { attributes: true, attributeFilter: ['data-rk67', 'data-rk67-stage'] });
      }
      if (!S.moBody) {
        S.moBody = new MutationObserver(function () { schedulePatch(); });
        S.moBody.observe(document.body, { childList: true, subtree: true });
      }
    } catch (e0) {}
  }
  function schedulePatch() {
    if (S.moT) return;
    S.moT = setTimeout(function () { S.moT = 0; try { patchOpen(); } catch (e0) {} }, 30);
  }
  function patchOpen() {
    if (!isOpen()) { fixPipCode(); return; }
    lockAddrProp();
    ensureSnd(); ensureGps(); ensureLoc(); ensureConsent(); ensurePhoneDefault(); ensureWait(); ensureDone();
    hidePipDuring(); patchStack();
  }

  function tick() {
    S.ticks++;
    try {
      ensureObservers();
      var open = isOpen();
      if (open) {
        var stage = stageNow();
        if (S.wasOpen !== true || S.wasStage !== stage) { onAttrChange(); }
        patchOpen();
        syncAddr();
      } else {
        if (S.wasOpen) { onAttrChange(); }
        fixPipCode();
      }
    } catch (e) { if (S.errors.length < 10) S.errors.push(String(e && e.message || e)); }
  }

  function init() {
    ensureObservers();
    try { document.addEventListener('click', onDocClickCapture, true); } catch (e0) {}
    try { document.addEventListener('input', onPhoneInput, true); } catch (e1) {}
    tick();
    try { setInterval(tick, 110); } catch (e2) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* ── 검수용 상태 ───────────────────────────────────────────────────── */
  window.__rk86 = {
    version: V,
    state: function () {
      var s = st67() || {};
      var loc = id('rk67Loc'), tx = loc && loc.querySelector('.rk86-loc-tx'), dot = loc && loc.querySelector('.rk86-gpsdot');
      var snd = id('rk8681Snd'), svg = snd && snd.querySelector('.rk86-snd-svg');
      var gps = id('rk67Gps'), radar = gps && gps.querySelector('.rk86-radar-svg');
      var ph = id('rk67Phone'), lb = id('rk67ConsentLb'), lsp = lb && lb.querySelector('span');
      var dc = id('rk67DoneCode');
      var csLoc = loc ? getComputedStyle(loc) : null;
      var csLive = id('rk67LiveRow') ? getComputedStyle(id('rk67LiveRow')) : null;
      var wv = svg ? svg.querySelector('.rk86-wv') : null;
      return {
        version: V, ticks: S.ticks, errors: S.errors.slice(0, 5),
        open: !!s.open, stage: s.stage, code: s.code,
        attr: H.getAttribute('data-rk67') || '', attrStage: H.getAttribute('data-rk67-stage') || '',
        loc: {
          text: tx ? tx.textContent : (loc ? loc.textContent : ''),
          html: loc ? loc.innerHTML.slice(0, 200) : '',
          hasDot: !!dot, dotBg: dot ? getComputedStyle(dot).backgroundColor : '', dotAnim: dot ? getComputedStyle(dot).animationName : '',
          whiteSpace: tx ? getComputedStyle(tx).whiteSpace : '', textOverflow: tx ? getComputedStyle(tx).textOverflow : '',
          ellipsis: !!(tx && tx.scrollWidth > tx.clientWidth),
          color: csLoc ? csLoc.color : '', bg: csLoc ? csLoc.backgroundColor : '',
          blur: csLoc ? (csLoc.backdropFilter || csLoc.webkitBackdropFilter || '') : '',
          addrFull: S.addrFull, addrRoad: S.addrRoad, addrNum: S.addrNum, addrSrc: S.addrSrc, addrManual: S.addrManual,
          goNowAddr: clean(window.__goNowAddr || ''), rebuilds: S.locRebuilds, painted: S.locPainted
        },
        live: id('rk67LiveRow') ? { color: csLive.color, bg: csLive.backgroundColor, blur: csLive.backdropFilter || csLive.webkitBackdropFilter || '', text: clean(id('rk67LiveRow').textContent) } : null,
        snd: {
          hasWave: !!(svg && svg.querySelectorAll('.rk86-wv').length >= 3), waves: svg ? svg.querySelectorAll('.rk86-wv').length : 0,
          on: alertOn(), isOff: !!(snd && snd.classList.contains('is-off')),
          anim: wv ? getComputedStyle(wv).animationName : '', op: wv ? getComputedStyle(wv).opacity : '', painted: S.sndPainted
        },
        gps: {
          hasRadar: !!radar, scan: !!(gps && gps.classList.contains('is-scan')), scans: S.scans, lastScanAt: S.lastScanAt,
          sweepAnim: radar ? getComputedStyle(radar.querySelector('.rk86-rsweep')).animationName : '', disp: gps ? getComputedStyle(gps).display : '',
          w: gps ? Math.round(gps.getBoundingClientRect().width) : 0
        },
        phone: ph ? {
          value: ph.value, def: !!ph.__rk86Def, placeholder: ph.getAttribute('placeholder') || '',
          selStart: (function () { try { return ph.selectionStart; } catch (e) { return -1; } })(),
          selEnd: (function () { try { return ph.selectionEnd; } catch (e) { return -1; } })()
        } : null,
        phoneDefaults: S.phoneDefaults, phoneFormats: S.phoneFormats, lastPhone: S.lastPhone,
        consent: lsp ? {
          text: clean(lsp.textContent), h: Math.round(lsp.getBoundingClientRect().height),
          sw: lsp.scrollWidth, cw: lsp.clientWidth, fs: getComputedStyle(lsp).fontSize
        } : null,
        done: {
          patched: !!(dc && dc.classList.contains('rk86-donecode')),
          lb: dc && dc.querySelector('.rk86-dc-lb') ? dc.querySelector('.rk86-dc-lb').textContent : '',
          no: dc && dc.querySelector('.rk86-dc-no') ? dc.querySelector('.rk86-dc-no').textContent : '',
          noH: dc && dc.querySelector('.rk86-dc-no') ? Math.round(dc.querySelector('.rk86-dc-no').getBoundingClientRect().height) : 0,
          noFs: dc && dc.querySelector('.rk86-dc-no') ? getComputedStyle(dc.querySelector('.rk86-dc-no')).fontSize : '',
          lbH: dc && dc.querySelector('.rk86-dc-lb') ? Math.round(dc.querySelector('.rk86-dc-lb').getBoundingClientRect().height) : 0
        },
        pip: {
          el: !!id('rk866Pip'), on: !!(id('rk866Pip') && id('rk866Pip').classList.contains('is-on')),
          disp: id('rk866Pip') ? getComputedStyle(id('rk866Pip')).display : 'none',
          code: id('rk866PipCode') ? clean(id('rk866PipCode').textContent) : '',
          hides: S.pipHides, fixes: S.pipFixes
        },
        lastCode: S.lastCode, closedHandled: S.closedHandled,
        backSteps: S.backSteps, stackPatched: S.stackPatched,
        stack: (function () { try { return (window.__talk.rkStack || []).map(function (x) { return x.key; }); } catch (e) { return []; } })(),
        addrPop: !!(id('rk86AddrPop') && id('rk86AddrPop').classList.contains('is-on')),
        dvSheetDisp: (function () { var d = id('dvSheet'); return d ? getComputedStyle(d).display : 'none'; })(),
        hist: (function () { try { return history.state; } catch (e) { return null; } })()
      };
    },
    scanPulse: scanPulse, backToFullMap: backToFullMap, openAddrPop: openAddrPop, closeAddrPop: closeAddrPop,
    patchOpen: patchOpen
  };
})();
