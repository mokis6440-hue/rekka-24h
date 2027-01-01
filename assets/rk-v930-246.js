/*! rk-v930-246.js — v930 «246번» 레키 기본 지침 · 일반 고객 개인 비서 + 사생활 완전 격리 (로컬 전용 · 푸시/배포 없음 · 외부 전송 0)
   ──────────────────────────────────────────────────────────────────────────────
   · «내 정보»(#rkHubHubBody)에 «레키 기본 지침» 카드 1장 추가 (모든 계정 · 비회원 포함)
   · 전체 화면 시트(100dvh 밝은 하늘빛 · 위→아래 큰 글씨 · 원터치 · 뒤로가기 LIFO):
       허브 → 업무 정리 / 메일·문자 초안 / 일정·리마인더 / 동의 범위 / 사생활 격리
   · 일반 고객 기본 지침: 렉카·화물 상담뿐 아니라 간단한 업무 정리 · 메일/문자 초안 · 일정(.ics) · 리마인더
   · 실행 동의 범위: 정리·초안·일정 준비는 바로 실행 / 외부 발송·계정 연동은 건별(또는 설정별) 동의 /
       결제·삭제는 항상 건별 확인(미리 허용 불가)
   · 사생활 완전 격리: 자료는 계정(전화번호)별로 이 폰(localStorage)에만 저장 · 서버 전송 0 ·
       관리자(대표·PIN) 화면에서 읽는 코드 경로 0 — 앱 관리자도 개별 회원의 메일·일정·개인 대화·파일에 접근 금지
   검증 API: window.__rkV930 = { ver, state(), open(), close(), go(page), back(), data(), addTask(text), addDraft(o),
              addEvent(o), addReminder(o), icsOf(id), consentOf(k), setConsent(k, v), isAdminView: false }
   ────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rkV930 && window.__rkV930.ver === '930') return;

  var VER = '930';
  var LS = 'rk246_246_v1_';
  var CARD_ID = 'rk246Card';
  var SHEET_ID = 'rk246Sheet';
  var STACK_KEY = 'rk246';

  /* 현대적 둥근 컬러 아이콘 (옅은 선·옛 이모지 금지) */
  var IC = {
    book: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="4" fill="#38bdf8"/><path d="M8 9h8M8 13h6" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    work: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="17" rx="4" fill="#0ea5e9"/><path d="M8.5 9.5h7M8.5 13h7M8.5 16.5h4.5" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/></svg>',
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="4" fill="#38bdf8"/><path d="M4.5 8l7.5 5.5L19.5 8" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4.5" width="18" height="16.5" rx="4" fill="#6366f1"/><path d="M3 9.5h18" stroke="#ffffff" stroke-width="2"/><path d="M8 3v3.5M16 3v3.5" stroke="#c7d2fe" stroke-width="2.4" stroke-linecap="round"/></svg>',
    shield: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l7.5 3v6c0 4.6-3.1 8.3-7.5 10-4.4-1.7-7.5-5.4-7.5-10v-6z" fill="#22c55e"/><path d="M8.5 12l2.5 2.5L15.5 9.5" fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="10" width="15" height="11" rx="3.2" fill="#0ea5e9"/><path d="M8 10V7.6a4 4 0 0 1 8 0V10" fill="none" stroke="#0b4a70" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="15.6" r="1.7" fill="#ffffff"/></svg>',
    chev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M9.5 7V5.2h5V7M7 7l.8 12.2A1.6 1.6 0 0 0 9.4 20.6h5.2a1.6 1.6 0 0 0 1.6-1.4L17 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
    save: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h11l3 3v13H5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8 4v5h7V4M8 15h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    open: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 5h6v6M19 5l-8 8M11 7H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    bell: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.6 2H4.4z" fill="currentColor"/><path d="M10 20a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
  };

  var PAGES = {
    hub:     { t: '레키 기본 지침',  s: '일반 고객 · 나만 보기 · 이 폰에만' },
    work:    { t: '업무 정리',        s: '내 할 일만 · 이 폰에만' },
    draft:   { t: '메일·문자 초안',   s: '보내기 전에 내가 꼭 확인해요' },
    sched:   { t: '일정 · 리마인더',  s: '달력 파일(.ics) · 리마인더' },
    consent: { t: '동의 범위',        s: '내가 동의한 것만 실행해요' },
    privacy: { t: '사생활 격리',      s: '앱 관리자를 포함해 아무도 못 봐요' }
  };

  /* 동의 범위 기본값 — prep(정리·초안·일정 준비)=바로 실행 / send·connect=건별 확인 / pay·del=항상 건별 확인 */
  var CONSENT_DEF = { prep: 'auto', send: 'each', connect: 'each', pay: 'each', del: 'each' };
  var CONSENT_ROWS = [
    { k: 'prep',    lb: '정리 · 초안 · 일정 준비', desc: '업무 정리, 메일·문자 초안, 일정(.ics), 리마인더 만들기' },
    { k: 'send',    lb: '외부 발송',               desc: '메일·문자 실제 보내기' },
    { k: 'connect', lb: '계정 연동',               desc: '내 메일·캘린더 계정 연결' },
    { k: 'pay',     lb: '결제',                    desc: '돈이 나가는 결제' },
    { k: 'del',     lb: '삭제',                    desc: '내 자료 지우기' }
  ];
  var PRIVACY_RULES = [
    '내 메일 · 일정 · 개인 대화 · 파일은 나만 봐요. 앱 관리자도 볼 수 없어요.',
    '관리자 전용 정보, 다른 회원의 자료, 업체 단가 · 정산은 절대 접근하지도 알려 주지도 않아요.',
    '바깥에 안내할 때는 20% 맛보기(기본 소개 · 대표 서비스 · 일반 안내)와 공식 주소만 보여 줘요.',
    '나머지 80%(내부 단가 · 계약 · 회원 연락처 · 계좌 · API 원본 키 · 타인 · 관리자 사생활)는 절대 보여 주지 않아요.',
    '외부 AI에 내 자료를 함부로 넘기지 않아요. 꼭 필요한 것만 가려서 보내요.',
    '결제 · 외부 발송 · 계정 연동 · 삭제는 건별 또는 설정별로 내가 동의한 뒤에만 실행해요.',
    '이 폰에 저장된 내 자료는 밖으로 자동 전송하지 않아요.'
  ];
  var PERM_URL = 'https://rekka24h.kr/rekka-24h/talk.html';
  /* 고객 공개 안내용 출장정비·출장빵구 잠정 요금 범위 (2027-01-01 확정 · 추후 사장님 변경 시 즉시 교체 · 내부 회원 단가는 절대 비공개) */
  var FIELD_FEE = [
    { lb: '출장기본', val: '15만~20만 원' },
    { lb: '펑크(빵구)', val: '5만~10만 원' },
    { lb: '응급(전기·에어·연료)', val: '10만~15만 원' },
    { lb: '할증(야간·공휴일·악천후)', val: '+20~50%' }
  ];
  var FIELD_FEE_NOTE = '실제 현장 상황·거리에 따라 달라질 수 있어요. · 내부 회원 단가는 비공개예요.';
  /* 관리자 승격 권한 원칙 (2027-01-01 확정) — 최상위 관리자(앱의 주인)만 제휴 업체 승격/해제 · 승격 업체 관리자는 «자기 회사» 안으로만 */
  var PARTNER_RULES = [
    '최상위 관리자(앱의 주인)만 물류회사 같은 제휴 업체를 관리자로 승격·해제할 수 있어요.',
    '일반 고객과 제휴되지 않은 업체는 관리자로 승격할 수 없어요.',
    '승격된 제휴 업체 관리자는 자기 회사 안에서만 일해요 — 차량 관리 · 직원(기사) 관리 · 배차 · 차량 이상/고장 알림 확인.',
    '타 회사 자료, 개인 사생활(메일·일정·개인 대화·파일), 전체 운영 설정 · 내부 단가 · 회원 계좌 · 원본 API 키 · 타 업체 승격/해제는 금지·완전 격리예요.'
  ];
  var PARTNER_ALLOW = ['자기 회사 차량 관리', '자기 회사 직원(기사) 관리', '자기 회사 배차', '차량 이상·고장 알림 확인'];
  var PARTNER_DENY = ['타 회사 자료', '개인 사생활(메일·일정·개인 대화·파일)', '전체 운영 설정', '내부 단가', '회원 계좌', '원본 API 키', '타 업체 승격·해제'];
  /* 승격 가능 여부 규칙 — actor: owner(최상위 관리자) · partnerAdmin(승격된 제휴 업체 관리자) · member · guest / target: partner(제휴 업체) · nonpartner · individual */
  function canPromote(actor, target) { return actor === 'owner' && target === 'partner'; }

  var S = {
    acct: '', tasks: [], drafts: [], events: [], reminders: [], consents: copy(CONSENT_DEF),
    page: 'hub', built: false, sheetBuilt: false, ticks: 0, errors: [],
    taskTxt: '', dform: { kind: 'mail', to: '', subject: '', body: '', editId: '' },
    eform: { title: '', date: '', time: '', place: '', memo: '' },
    sigCard: '', lastToast: '', lastOpenUrl: '', lastIcs: '', lastCopied: ''
  };

  function copy(o) { var r = {}; for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) r[k] = o[k]; return r; }
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function trim(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function mkId(p) { return (p || 'x') + Date.now().toString(36) + Math.floor(Math.random() * 1e5).toString(36); }
  function logErr(tag, e) { try { S.errors.push(String(tag) + ':' + String((e && e.message) || e).slice(0, 90)); if (S.errors.length > 10) S.errors.shift(); } catch (e0) {} }
  function toast(msg) {
    S.lastToast = String(msg || '');
    try { if (window.__rk101 && typeof window.__rk101.toast === 'function') { window.__rk101.toast(msg); return; } } catch (e0) {}
    try { if (window.__talk && typeof window.__talk.toast === 'function') { window.__talk.toast(msg); return; } } catch (e1) {}
  }
  function fmtDate(ts) { try { var d = new Date(ts || Date.now()); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; } catch (e) { return ''; } }
  function fmtWhen(ts) { try { var d = new Date(ts || Date.now()); return fmtDate(ts) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()); } catch (e) { return ''; } }
  function fmtWhenKr(w) {
    var s = String(w || '').trim(); if (!s) return '';
    var p = s.split(/\s+/), dp = String(p[0] || '').split('-'), out = dp.length === 3 ? (parseInt(dp[1], 10) + '월 ' + parseInt(dp[2], 10) + '일') : s;
    if (p[1]) out += ' ' + p[1].slice(0, 5);
    return out;
  }

  /* ── 계정별 · 이 폰에만 저장 (서버로 보내지 않는다 · 관리자 조회 경로 없음) ─────────── */
  function profile() { try { return (window.__rk101 && window.__rk101.profile && window.__rk101.profile()) || {}; } catch (e) { return {}; } }
  function acctOf() {
    var p = profile();
    var ph = String(p.phone || '').replace(/\D/g, '');
    if (ph.length >= 9) return 'p' + ph;
    var nm = String(p.name || p.nick || '').replace(/\s+/g, '').toLowerCase();
    if (nm) return 'n' + encodeURIComponent(nm).slice(0, 24);
    return 'guest';
  }
  function load(k, def) {
    try { var raw = localStorage.getItem(LS + k + '_' + S.acct); if (!raw) return def; var v = JSON.parse(raw); return v == null ? def : v; } catch (e) { return def; }
  }
  function save(k, v) {
    try { localStorage.setItem(LS + k + '_' + S.acct, JSON.stringify(v)); return true; }
    catch (e) { logErr('save:' + k, e); toast('저장 공간이 부족해요 · 내용을 줄여 주세요'); return false; }
  }
  function clampConsents(c) {
    var out = copy(CONSENT_DEF);
    if (c && typeof c === 'object') {
      out.send = c.send === 'pre' ? 'pre' : 'each';
      out.connect = c.connect === 'pre' ? 'pre' : 'each';
    }
    out.prep = 'auto'; out.pay = 'each'; out.del = 'each';   /* 결제·삭제는 미리 허용 불가 */
    return out;
  }
  function loadAll() {
    var t = load('tasks', []); S.tasks = Array.isArray(t) ? t : [];
    var d = load('drafts', []); S.drafts = Array.isArray(d) ? d : [];
    var e = load('events', []); S.events = Array.isArray(e) ? e : [];
    var r = load('reminders', []); S.reminders = Array.isArray(r) ? r : [];
    S.consents = clampConsents(load('consents', null));
  }
  function syncAcct() {
    var a = acctOf(); if (a === S.acct) return false;
    S.acct = a; loadAll(); S.sigCard = ''; return true;
  }

  /* ── 내 정보 카드 ─────────────────────────────────────────────────────────── */
  function buildCard() {
    var b = id('rkHubHubBody'); if (!b || id(CARD_ID)) return;
    var sec = document.createElement('section');
    sec.id = CARD_ID; sec.className = 'rk101-pcard rk246-card';
    sec.setAttribute('aria-label', '레키 기본 지침');
    sec.innerHTML = '<div class="rk246-chd"><span class="rk246-chd-ico">' + IC.book + '</span><b>레키 기본 지침</b><em class="rk246-lockem">나만 보기</em></div>' +
      '<div class="rk246-sum" id="rk246Sum"></div>' +
      '<p class="rk246-line">간단한 업무 정리 · 메일·문자 초안 · 일정(.ics) · 리마인더까지 기본으로 도와드려요.</p>' +
      '<div class="rk246-privacy"><i>' + IC.lock + '</i><p>내 자료는 이 폰에만 저장돼요. 앱 관리자도 내 메일·일정·개인 대화·파일을 볼 수 없어요.</p></div>' +
      '<button type="button" class="rk101-btn is-primary is-wide" id="rk246Open">' + IC.book + '<span>레키 기본 지침 열기</span></button>';
    b.appendChild(sec);
    sec.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#rk246Open')) { e.preventDefault(); e.stopPropagation(); open('hub'); }
    });
  }
  function sumSig() {
    var open = 0; for (var i = 0; i < S.tasks.length; i++) if (!S.tasks[i].done) open++;
    var rem = 0; for (var j = 0; j < S.reminders.length; j++) if (!S.reminders[j].done) rem++;
    return S.acct + '|' + open + '|' + S.tasks.length + '|' + S.drafts.length + '|' + S.events.length + '|' + rem + '|' + S.reminders.length;
  }
  function paintCard(force) {
    var sec = id(CARD_ID); if (!sec) return;
    var sg = sumSig(); if (!force && sg === S.sigCard) return; S.sigCard = sg;
    var open = 0; for (var i = 0; i < S.tasks.length; i++) if (!S.tasks[i].done) open++;
    var rem = 0; for (var j = 0; j < S.reminders.length; j++) if (!S.reminders[j].done) rem++;
    var sum = id('rk246Sum');
    if (sum) sum.innerHTML =
      '<span>남은 일 <b>' + open + '</b></span>' +
      '<span>초안 <b>' + S.drafts.length + '</b></span>' +
      '<span>일정 <b>' + S.events.length + '</b></span>' +
      '<span>리마인더 <b>' + rem + '</b></span>';
  }

  /* ── 전체 화면 시트 ──────────────────────────────────────────────────────── */
  function buildSheet() {
    if (id(SHEET_ID)) return;
    var d = document.createElement('div');
    d.id = SHEET_ID; d.className = 'rk246-sheet'; d.hidden = true;
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', '레키 기본 지침');
    d.innerHTML = '<header class="rk246-hd">' +
        '<button type="button" class="rk246-icbtn" id="rk246Back" data-rk246-back="1" aria-label="뒤로 — 레키 기본 지침">' + IC.back + '</button>' +
        '<div class="rk246-hdtx"><b id="rk246Title">레키 기본 지침</b><span id="rk246Sub">일반 고객 · 나만 보기 · 이 폰에만</span></div>' +
      '</header>' +
      '<div class="rk246-body" id="rk246Body"></div>';
    document.body.appendChild(d);
    d.addEventListener('click', onSheetClick);
    d.addEventListener('input', onSheetInput);
    d.addEventListener('change', onSheetInput);
    d.addEventListener('keydown', onSheetKey);
    S.sheetBuilt = true;
  }

  function open(page) {
    buildSheet();
    syncAcct();
    S.page = (page && PAGES[page]) ? page : 'hub';
    var sh = id(SHEET_ID); if (!sh) return false;
    sh.hidden = false;
    try { if (window.rkHistPushFn) window.rkHistPushFn(STACK_KEY, onHistBack); } catch (e0) {}
    render();
    return true;
  }
  function closeSheet(fromHist) {
    var sh = id(SHEET_ID); if (!sh || sh.hidden) return;
    sh.hidden = true; S.page = 'hub';
    if (!fromHist) { try { if (window.rkHistWithdraw) window.rkHistWithdraw(STACK_KEY); } catch (e0) {} }
  }
  /* 하드웨어/브라우저 뒤로가기 1번 = 하위 화면 → 허브 → (한 번 더) 닫기 (LIFO) */
  function onHistBack() {
    if (S.page !== 'hub') {
      S.page = 'hub';
      try { render(); } catch (e) {}
      try {
        setTimeout(function () {
          try { var sh = id(SHEET_ID); if (sh && !sh.hidden && window.rkHistPushFn) window.rkHistPushFn(STACK_KEY, onHistBack); } catch (e0) {}
        }, 0);
      } catch (e1) {}
      return;
    }
    closeSheet(true);
  }
  function go(page) {
    if (!PAGES[page]) return false;
    S.page = page; render(); return true;
  }
  function back() {
    if (S.page !== 'hub') { S.page = 'hub'; render(); return; }
    closeSheet(false);
  }

  /* ── 렌더 ───────────────────────────────────────────────────────────────── */
  function render() {
    var sh = id(SHEET_ID); if (!sh || sh.hidden) return;
    var meta = PAGES[S.page] || PAGES.hub;
    var tt = id('rk246Title'), ss = id('rk246Sub'), body = id('rk246Body');
    if (tt) tt.textContent = meta.t;
    if (ss) ss.textContent = meta.s;
    if (!body) return;
    var html = '';
    if (S.page === 'work') html = workHTML();
    else if (S.page === 'draft') html = draftHTML();
    else if (S.page === 'sched') html = schedHTML();
    else if (S.page === 'consent') html = consentHTML();
    else if (S.page === 'privacy') html = privacyHTML();
    else html = hubHTML();
    body.innerHTML = html;
    try { body.scrollTop = 0; } catch (e0) {}
  }

  function countOpenTasks() { var n = 0; for (var i = 0; i < S.tasks.length; i++) if (!S.tasks[i].done) n++; return n; }
  function countOpenRem() { var n = 0; for (var i = 0; i < S.reminders.length; i++) if (!S.reminders[i].done) n++; return n; }

  function hubHTML() {
    var open = countOpenTasks(), rem = countOpenRem();
    return '<section class="rk246-hero">' +
        '<span class="rk246-pill">' + IC.book + '<span>레키 기본 지침</span></span>' +
        '<h2>렉카 상담만이 아니라,<br>일상 업무도 도와드려요</h2>' +
        '<p>간단한 업무 정리 · 메일·문자 초안 · 일정(.ics) · 리마인더까지 기본으로 함께해요.</p>' +
      '</section>' +
      '<button type="button" class="rk246-tile" data-go="work">' +
        '<span class="rk246-ico">' + IC.work + '</span>' +
        '<span class="rk246-tt"><b>업무 정리</b><span>할 일을 적고 하나씩 지워요</span></span>' +
        '<span class="rk246-cnt' + (open ? '' : ' is-zero') + '">' + open + '</span>' +
      '</button>' +
      '<button type="button" class="rk246-tile" data-go="draft">' +
        '<span class="rk246-ico">' + IC.mail + '</span>' +
        '<span class="rk246-tt"><b>메일 · 문자 초안</b><span>초안을 쓰면 메일·문자 앱으로 열어요</span></span>' +
        '<span class="rk246-cnt' + (S.drafts.length ? '' : ' is-zero') + '">' + S.drafts.length + '</span>' +
      '</button>' +
      '<button type="button" class="rk246-tile" data-go="sched">' +
        '<span class="rk246-ico">' + IC.cal + '</span>' +
        '<span class="rk246-tt"><b>일정 · 리마인더</b><span>달력 파일(.ics)로 내려받고 리마인더로 담아요</span></span>' +
        '<span class="rk246-cnt' + ((S.events.length + rem) ? '' : ' is-zero') + '">' + (S.events.length + rem) + '</span>' +
      '</button>' +
      '<button type="button" class="rk246-link" data-go="consent">' +
        '<span class="rk246-ico">' + IC.shield + '</span>' +
        '<span class="rk246-tt"><b>동의 범위</b><span>외부 발송·계정 연동·결제·삭제는 내가 동의할 때만</span></span>' +
        '<span class="rk246-chev">' + IC.chev + '</span>' +
      '</button>' +
      '<button type="button" class="rk246-link" data-go="privacy">' +
        '<span class="rk246-ico">' + IC.lock + '</span>' +
        '<span class="rk246-tt"><b>사생활 격리</b><span>내 메일·일정·대화·파일은 앱 관리자도 못 봐요</span></span>' +
        '<span class="rk246-chev">' + IC.chev + '</span>' +
      '</button>' +
      '<div class="rk246-perm">' +
        '<div class="rk246-perm-tx"><b>맛보기 20% · 공식 주소</b><span>밖에 안내할 때는 기본 소개·대표 서비스·일반 안내와 이 주소만 보여 줘요.</span><code id="rk246PermUrl">' + esc(PERM_URL) + '</code></div>' +
        '<button type="button" class="rk246-pill is-each" id="rk246CopyUrl" aria-label="공식 주소 복사">주소 복사</button>' +
      '</div>' +
      '<section class="rk246-fee" aria-label="출장정비·출장빵구 잠정 요금">' +
        '<div class="rk246-fee-hd"><b>출장정비 · 출장빵구 잠정 요금</b><em>고객 안내용</em></div>' +
        '<div class="rk246-fee-grid">' + FIELD_FEE.map(function (r) { return '<div class="rk246-fee-row"><span>' + esc(r.lb) + '</span><b>' + esc(r.val) + '</b></div>'; }).join('') + '</div>' +
        '<p class="rk246-fee-note">' + esc(FIELD_FEE_NOTE) + '</p>' +
      '</section>' +
      '<p class="rk246-note">이 화면의 내 자료(업무·초안·일정·리마인더)는 이 폰에만 저장되고 서버로 보내지 않아요.</p>';
  }

  function taskRow(t) {
    return '<div class="rk246-item' + (t.done ? ' is-done' : '') + '" data-task="' + esc(t.id) + '">' +
      '<button type="button" class="rk246-chk" data-task-toggle="' + esc(t.id) + '" aria-label="' + (t.done ? '완료 취소' : '완료 표시') + '" aria-pressed="' + (t.done ? 'true' : 'false') + '">' + (t.done ? IC.check : '') + '</button>' +
      '<div class="rk246-tx"><b>' + esc(t.text) + '</b><span>' + esc(fmtWhen(t.ts)) + ' 적음</span></div>' +
      '<button type="button" class="rk246-x" data-task-del="' + esc(t.id) + '" aria-label="할 일 삭제">' + IC.trash + '</button>' +
    '</div>';
  }
  function workHTML() {
    var arr = S.tasks.slice().sort(function (a, b) { return (a.done ? 1 : 0) - (b.done ? 1 : 0) || (b.ts || 0) - (a.ts || 0); });
    var open = countOpenTasks(), done = S.tasks.length - open;
    return '<div class="rk246-form">' +
        '<label class="rk246-f"><span>할 일 적기</span>' +
          '<input type="text" id="rk246TaskInp" class="rk246-inp" maxlength="120" autocomplete="off" placeholder="예: 수요일 병원 예약 전화" value="' + esc(S.taskTxt) + '">' +
        '</label>' +
        '<div class="rk246-acts"><button type="button" class="rk246-btn is-primary" id="rk246TaskAdd">' + IC.plus + '<span>추가</span></button></div>' +
      '</div>' +
      '<h3 class="rk246-sec">할 일 목록<em>남은 일 ' + open + ' · 완료 ' + done + '</em></h3>' +
      (arr.length ? '<div class="rk246-list">' + arr.map(taskRow).join('') + '</div>'
        : '<div class="rk246-empty">아직 적은 일이 없어요.<br>위에 할 일을 적고 [추가]를 눌러 보세요.</div>');
  }

  function draftRow(d) {
    var title = d.kind === 'mail' ? (trim(d.subject) || '(제목 없음)') : (trim(String(d.body || '').replace(/\s+/g, ' ')).slice(0, 22) || '(내용 없음)');
    return '<div class="rk246-card2" data-draft="' + esc(d.id) + '">' +
      '<div class="rk246-card2-top"><span class="rk246-chip' + (d.kind === 'sms' ? ' is-sms' : '') + '">' + (d.kind === 'sms' ? '문자' : '메일') + '</span><b>' + esc(title) + '</b></div>' +
      '<p class="rk246-card2-meta">' + esc(d.to || '받는 사람 없음') + ' · ' + esc(fmtWhen(d.ts)) + '</p>' +
      '<p class="rk246-card2-sub">' + esc(String(d.body || '').slice(0, 120)) + '</p>' +
      '<div class="rk246-acts">' +
        '<button type="button" class="rk246-btn is-sm is-soft" data-dload="' + esc(d.id) + '">불러오기</button>' +
        '<button type="button" class="rk246-btn is-sm is-danger" data-ddel="' + esc(d.id) + '">삭제</button>' +
      '</div>' +
    '</div>';
  }
  function draftHTML() {
    var f = S.dform, kind = f.kind === 'sms' ? 'sms' : 'mail';
    var rows = S.drafts.slice().sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    return '<div class="rk246-seg" role="tablist" aria-label="초안 종류">' +
        '<button type="button" role="tab" aria-selected="' + (kind === 'mail' ? 'true' : 'false') + '" class="' + (kind === 'mail' ? 'is-on' : '') + '" data-dkind="mail">메일 초안</button>' +
        '<button type="button" role="tab" aria-selected="' + (kind === 'sms' ? 'true' : 'false') + '" class="' + (kind === 'sms' ? 'is-on' : '') + '" data-dkind="sms">문자 초안</button>' +
      '</div>' +
      '<div class="rk246-form">' +
        '<label class="rk246-f"><span>' + (kind === 'mail' ? '받는 사람 이메일' : '받는 사람 전화번호') + '</span>' +
          '<input type="text" id="rk246DraftTo" class="rk246-inp" maxlength="80" autocomplete="off" inputmode="' + (kind === 'mail' ? 'email' : 'tel') + '" placeholder="' + (kind === 'mail' ? 'example@mail.com' : '010-0000-0000') + '" value="' + esc(f.to) + '"></label>' +
        (kind === 'mail' ? '<label class="rk246-f"><span>제목</span><input type="text" id="rk246DraftSubj" class="rk246-inp" maxlength="120" autocomplete="off" placeholder="제목을 적어 주세요" value="' + esc(f.subject) + '"></label>' : '') +
        '<label class="rk246-f"><span>내용</span><textarea id="rk246DraftBody" class="rk246-area" rows="4" maxlength="2000" placeholder="보낼 내용을 적어 주세요">' + esc(f.body) + '</textarea></label>' +
        '<div class="rk246-acts">' +
          '<button type="button" class="rk246-btn" id="rk246DraftSave">' + IC.save + '<span>초안 저장</span></button>' +
          '<button type="button" class="rk246-btn is-primary" id="rk246DraftOpen">' + IC.open + '<span>' + (kind === 'mail' ? '메일 앱으로 열기' : '문자 앱으로 열기') + '</span></button>' +
        '</div>' +
      '</div>' +
      '<p class="rk246-note">레키는 몰래 보내지 않아요 — 실제 보내기는 메일·문자 앱에서 내가 눌러요. (외부 발송은 건별 확인)</p>' +
      '<h3 class="rk246-sec">저장한 초안<em>' + rows.length + '개</em></h3>' +
      (rows.length ? '<div class="rk246-list">' + rows.map(draftRow).join('') + '</div>'
        : '<div class="rk246-empty">저장한 초안이 없어요.<br>위에서 초안을 쓰고 [초안 저장]을 눌러 보세요.</div>');
  }

  function evSort(a, b) { var ka = String(a.date || '') + ' ' + String(a.time || ''), kb = String(b.date || '') + ' ' + String(b.time || ''); return ka < kb ? -1 : ka > kb ? 1 : 0; }
  function remSort(a, b) { var ka = String(a.when || ''), kb = String(b.when || ''); return (a.done ? 1 : 0) - (b.done ? 1 : 0) || (ka < kb ? -1 : ka > kb ? 1 : 0); }

  function evCard(e) {
    var meta = fmtDateStr(e.date) + (e.time ? ' ' + e.time : '') + (e.place ? ' · ' + e.place : '');
    return '<div class="rk246-card2" data-ev="' + esc(e.id) + '">' +
      '<div class="rk246-card2-top"><span class="rk246-chip is-cal">일정</span><b>' + esc(e.title) + '</b></div>' +
      '<p class="rk246-card2-meta">' + esc(meta) + '</p>' +
      (e.memo ? '<p class="rk246-card2-sub">' + esc(e.memo) + '</p>' : '') +
      '<div class="rk246-acts">' +
        '<button type="button" class="rk246-btn is-sm is-soft" data-ev-ics="' + esc(e.id) + '">' + IC.down + '<span>달력(.ics)</span></button>' +
        '<button type="button" class="rk246-btn is-sm is-soft" data-ev-rem="' + esc(e.id) + '">' + IC.bell + '<span>리마인더</span></button>' +
        '<button type="button" class="rk246-btn is-sm is-danger" data-ev-del="' + esc(e.id) + '">삭제</button>' +
      '</div>' +
    '</div>';
  }
  function fmtDateStr(ds) { if (!ds) return '날짜 없음'; var p = String(ds).split('-'); if (p.length !== 3) return String(ds); return parseInt(p[1], 10) + '월 ' + parseInt(p[2], 10) + '일'; }
  function remRow(r) {
    return '<div class="rk246-item' + (r.done ? ' is-done' : '') + '">' +
      '<button type="button" class="rk246-chk" data-rem-toggle="' + esc(r.id) + '" aria-label="' + (r.done ? '완료 취소' : '완료 표시') + '" aria-pressed="' + (r.done ? 'true' : 'false') + '">' + (r.done ? IC.check : '') + '</button>' +
      '<div class="rk246-tx"><b>' + esc(r.text) + '</b><span>' + esc(fmtWhenKr(r.when)) + '</span></div>' +
      '<button type="button" class="rk246-x" data-rem-del="' + esc(r.id) + '" aria-label="리마인더 삭제">' + IC.trash + '</button>' +
    '</div>';
  }
  function schedHTML() {
    var f = S.eform;
    var evs = S.events.slice().sort(evSort);
    var rems = S.reminders.slice().sort(remSort);
    return '<div class="rk246-form">' +
        '<label class="rk246-f"><span>일정 제목</span><input type="text" id="rk246EvTitle" class="rk246-inp" maxlength="100" autocomplete="off" placeholder="예: 치과 정기검진" value="' + esc(f.title) + '"></label>' +
        '<div class="rk246-two">' +
          '<label class="rk246-f"><span>날짜</span><input type="date" id="rk246EvDate" class="rk246-inp" value="' + esc(f.date) + '"></label>' +
          '<label class="rk246-f"><span>시간<em>선택</em></span><input type="time" id="rk246EvTime" class="rk246-inp" value="' + esc(f.time) + '"></label>' +
        '</div>' +
        '<label class="rk246-f"><span>장소<em>선택</em></span><input type="text" id="rk246EvPlace" class="rk246-inp" maxlength="80" autocomplete="off" placeholder="예: 부곡동 ○○치과" value="' + esc(f.place) + '"></label>' +
        '<label class="rk246-f"><span>메모<em>선택</em></span><textarea id="rk246EvMemo" class="rk246-area" rows="2" maxlength="500" placeholder="챙길 것 · 연락처 등">' + esc(f.memo) + '</textarea></label>' +
        '<div class="rk246-acts"><button type="button" class="rk246-btn is-primary" id="rk246EvSave">' + IC.save + '<span>일정 저장</span></button></div>' +
      '</div>' +
      '<p class="rk246-note">[달력(.ics)]를 누르면 아이폰·안드로이드 달력 앱에 바로 넣을 수 있는 파일을 내려받아요.</p>' +
      '<h3 class="rk246-sec">저장한 일정<em>' + evs.length + '개</em></h3>' +
      (evs.length ? '<div class="rk246-list">' + evs.map(evCard).join('') + '</div>'
        : '<div class="rk246-empty">아직 저장한 일정이 없어요.<br>위에 일정을 적고 [일정 저장]을 눌러 보세요.</div>') +
      '<h3 class="rk246-sec">리마인더<em>' + rems.length + '개</em></h3>' +
      (rems.length ? '<div class="rk246-list">' + rems.map(remRow).join('') + '</div>'
        : '<div class="rk246-empty">리마인더가 없어요. 일정 카드의 [리마인더]를 누르면 여기에 담겨요.</div>');
  }

  function consentHTML() {
    var rows = CONSENT_ROWS.map(function (r) {
      var right;
      if (r.k === 'prep') right = '<span class="rk246-pill is-auto">바로 실행</span>';
      else if (r.k === 'pay' || r.k === 'del') right = '<span class="rk246-pill is-lock">' + IC.lock + '<span>항상 건별 확인</span></span>';
      else {
        var pre = S.consents[r.k] === 'pre';
        right = '<button type="button" class="rk246-pill ' + (pre ? 'is-pre' : 'is-each') + '" data-consent="' + r.k + '" aria-pressed="' + (pre ? 'true' : 'false') + '" aria-label="' + esc(r.lb) + ' 동의 범위 바꾸기 — 지금 ' + (pre ? '미리 허용' : '건별 확인') + '">' + (pre ? '미리 허용' : '건별 확인') + '</button>';
      }
      return '<div class="rk246-crow">' +
        '<div class="rk246-ct"><b>' + esc(r.lb) + '</b><span>' + esc(r.desc) + '</span></div>' + right +
      '</div>';
    }).join('');
    return '<div class="rk246-list">' + rows + '</div>' +
      '<p class="rk246-prfoot">정리·초안·일정 준비는 바로 실행해요.<br>외부 발송·계정 연동은 [건별 확인]과 [미리 허용] 중 내가 고를 수 있고,<br>결제·삭제는 언제나 건별로 한 번 더 확인해요.</p>';
  }

  function privacyHTML() {
    return '<section class="rk246-prhero">' +
        '<span class="rk246-prlock">' + IC.lock + '</span>' +
        '<h2>내 사생활은 나만 봐요</h2>' +
        '<p>앱 관리자(대표)도 개별 회원의 메일·일정·개인 대화·파일을 볼 수 없어요.</p>' +
      '</section>' +
      '<ol class="rk246-rules" id="rk246PrivRules">' +
        PRIVACY_RULES.map(function (line, i) { return '<li><span class="rk246-n">' + (i + 1) + '</span><p>' + esc(line) + '</p></li>'; }).join('') +
      '</ol>' +
      '<h3 class="rk246-sec rk246-partner-hd">관리자 승격 권한<em>제휴 업체만 · 자기 회사 안으로만</em></h3>' +
      '<ol class="rk246-rules" id="rk246PartnerRules">' +
        PARTNER_RULES.map(function (line, i) { return '<li><span class="rk246-n">' + (i + 1) + '</span><p>' + esc(line) + '</p></li>'; }).join('') +
      '</ol>' +
      '<div class="rk246-scope">' +
        '<p class="rk246-scope-t is-ok"><b>제휴 업체 관리자 허용 — 자기 회사 안에서만</b></p>' +
        '<div class="rk246-scope-chips">' + PARTNER_ALLOW.map(function (c) { return '<span class="rk246-scope-chip is-ok">' + esc(c) + '</span>'; }).join('') + '</div>' +
        '<p class="rk246-scope-t is-no"><b>금지 · 완전 격리</b></p>' +
        '<div class="rk246-scope-chips">' + PARTNER_DENY.map(function (c) { return '<span class="rk246-scope-chip is-no">' + esc(c) + '</span>'; }).join('') + '</div>' +
      '</div>' +
      '<p class="rk246-prfoot">내 자료 보관: 이 폰 저장소 · 계정별 분리<br>관리자 화면에서 읽는 기능 없음 · 서버 자동 전송 0</p>';
  }

  /* ── 동작 ───────────────────────────────────────────────────────────────── */
  function changed() { S.sigCard = ''; if (!id(SHEET_ID) || id(SHEET_ID).hidden) return; render(); }

  function addTask(text) {
    var s = trim(text); if (!s) return null;
    var t = { id: mkId('t'), text: s, done: false, ts: Date.now() };
    S.tasks.push(t); save('tasks', S.tasks); changed(); return t.id;
  }
  function addTaskFromInput() {
    if (!trim(S.taskTxt)) { toast('할 일을 먼저 적어 주세요'); return; }
    addTask(S.taskTxt); S.taskTxt = ''; render(); toast('할 일을 추가했어요');
  }
  function toggleTask(tid) {
    for (var i = 0; i < S.tasks.length; i++) if (S.tasks[i].id === tid) { S.tasks[i].done = !S.tasks[i].done; save('tasks', S.tasks); changed(); return; }
  }
  function delTask(tid) {
    S.tasks = S.tasks.filter(function (t) { return t.id !== tid; }); save('tasks', S.tasks); changed(); toast('할 일을 지웠어요');
  }

  function addDraft(o) {
    o = o || {}; var kind = o.kind === 'sms' ? 'sms' : 'mail';
    var to = trim(o.to), body = String(o.body == null ? '' : o.body).trim(), subject = kind === 'mail' ? trim(o.subject) : '';
    if (!to || !body) return null;
    var d = { id: mkId('d'), kind: kind, to: to, subject: subject, body: body, ts: Date.now() };
    S.drafts.push(d); save('drafts', S.drafts); changed(); return d.id;
  }
  function saveDraft() {
    var f = S.dform;
    if (!trim(f.to)) { toast(f.kind === 'sms' ? '받는 사람 전화번호를 적어 주세요' : '받는 사람 이메일을 적어 주세요'); return; }
    if (!String(f.body || '').trim()) { toast('보낼 내용을 적어 주세요'); return; }
    var id2 = addDraft({ kind: f.kind, to: f.to, subject: f.subject, body: f.body });
    if (id2) { S.dform = { kind: f.kind, to: '', subject: '', body: '', editId: '' }; render(); toast('초안을 저장했어요'); }
  }
  function loadDraft(did) {
    for (var i = 0; i < S.drafts.length; i++) if (S.drafts[i].id === did) {
      var d = S.drafts[i];
      S.dform = { kind: d.kind, to: d.to, subject: d.subject || '', body: d.body || '', editId: d.id };
      render(); toast('초안을 불러왔어요'); return;
    }
  }
  function delDraft(did) {
    S.drafts = S.drafts.filter(function (d) { return d.id !== did; }); save('drafts', S.drafts); changed(); toast('초안을 지웠어요');
  }
  function openDraftApp() {
    var f = S.dform, kind = f.kind === 'sms' ? 'sms' : 'mail', to = trim(f.to), body = String(f.body || '').trim();
    if (!to) { toast(kind === 'sms' ? '받는 사람 전화번호를 적어 주세요' : '받는 사람 이메일을 적어 주세요'); return; }
    if (!body) { toast('보낼 내용을 적어 주세요'); return; }
    var url;
    if (kind === 'mail') url = 'mailto:' + encodeURI(to) + '?subject=' + encodeURIComponent(trim(f.subject)) + '&body=' + encodeURIComponent(body);
    else url = 'sms:' + to.replace(/[^0-9+]/g, '') + '?body=' + encodeURIComponent(body);
    S.lastOpenUrl = url;
    try {
      var a = document.createElement('a');
      a.href = url; a.style.display = 'none'; a.setAttribute('aria-hidden', 'true');
      document.body.appendChild(a); a.click();
      setTimeout(function () { try { if (a.parentNode) a.parentNode.removeChild(a); } catch (e0) {} }, 40);
    } catch (e) { logErr('openDraftApp', e); }
    toast((kind === 'mail' ? '메일' : '문자') + ' 앱을 열게요 — 보내기는 내가 확인하고 눌러요');
  }

  function addEvent(o) {
    o = o || {};
    var title = trim(o.title), date = trim(o.date), time = trim(o.time);
    if (!title || !date) return null;
    var e = { id: mkId('e'), title: title, date: date, time: time, place: trim(o.place), memo: String(o.memo == null ? '' : o.memo).trim(), ts: Date.now() };
    S.events.push(e); save('events', S.events); changed(); return e.id;
  }
  function saveEvent() {
    var f = S.eform;
    if (!trim(f.title) || !trim(f.date)) { toast('일정 제목과 날짜를 적어 주세요'); return; }
    var id2 = addEvent(f);
    if (id2) { S.eform = { title: '', date: '', time: '', place: '', memo: '' }; render(); toast('일정을 저장했어요'); }
  }
  function delEvent(eid) {
    S.events = S.events.filter(function (e) { return e.id !== eid; }); save('events', S.events); changed(); toast('일정을 지웠어요');
  }
  function addReminder(o) {
    o = o || {};
    var text = trim(o.text || o.title), when = trim(o.when || o.date);
    if (!text || !when) return null;
    var r = { id: mkId('r'), text: text, when: when, done: false, ts: Date.now() };
    S.reminders.push(r); save('reminders', S.reminders); changed(); return r.id;
  }
  function remindFromEvent(eid) {
    for (var i = 0; i < S.events.length; i++) if (S.events[i].id === eid) {
      var e = S.events[i];
      var rid = addReminder({ text: e.title, when: e.date + (e.time ? ' ' + e.time : '') });
      if (rid) { render(); toast('리마인더로 담았어요'); }
      return;
    }
  }
  function toggleRem(rid) {
    for (var i = 0; i < S.reminders.length; i++) if (S.reminders[i].id === rid) { S.reminders[i].done = !S.reminders[i].done; save('reminders', S.reminders); changed(); return; }
  }
  function delRem(rid) {
    S.reminders = S.reminders.filter(function (r) { return r.id !== rid; }); save('reminders', S.reminders); changed(); toast('리마인더를 지웠어요');
  }

  function icsEsc(s) { return String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function icsLocal(date, time) {
    var dp = String(date || '').split('-'), tp = String(time || '09:00').split(':');
    if (dp.length !== 3) return '';
    return dp[0] + pad2(parseInt(dp[1], 10)) + pad2(parseInt(dp[2], 10)) + 'T' + pad2(parseInt(tp[0] || '9', 10)) + pad2(parseInt(tp[1] || '0', 10)) + '00';
  }
  function icsOf(eid) {
    var ev = null; for (var i = 0; i < S.events.length; i++) if (S.events[i].id === eid) ev = S.events[i];
    if (!ev) return '';
    var start = icsLocal(ev.date, ev.time || '09:00');
    var d = new Date(parseInt(ev.date.slice(0, 4), 10), parseInt(ev.date.slice(5, 7), 10) - 1, parseInt(ev.date.slice(8, 10), 10),
      parseInt((ev.time || '09:00').split(':')[0], 10) + 1, parseInt((ev.time || '09:00').split(':')[1], 10) || 0, 0);
    var end = d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + 'T' + pad2(d.getHours()) + pad2(d.getMinutes()) + '00';
    var stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    var lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Rekka24h//Reki Basic 246//KO', 'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      'UID:' + ev.id + '@rekka24h.kr',
      'DTSTAMP:' + stamp,
      'DTSTART;TZID=Asia/Seoul:' + start,
      'DTEND;TZID=Asia/Seoul:' + end,
      'SUMMARY:' + icsEsc(ev.title),
      'LOCATION:' + icsEsc(ev.place || ''),
      'DESCRIPTION:' + icsEsc(ev.memo || ''),
      'END:VEVENT', 'END:VCALENDAR'
    ];
    return lines.join('\r\n') + '\r\n';
  }
  function downloadIcs(eid) {
    var ev = null; for (var i = 0; i < S.events.length; i++) if (S.events[i].id === eid) ev = S.events[i];
    if (!ev) return;
    var text = icsOf(eid); S.lastIcs = text;
    try {
      var blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = '일정_' + String(ev.date).replace(/-/g, '') + '.ics';
      a.style.display = 'none'; document.body.appendChild(a); a.click();
      setTimeout(function () { try { URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a); } catch (e0) {} }, 800);
    } catch (e) { logErr('ics', e); }
    toast('달력 파일(.ics)을 만들었어요 — 달력 앱에서 열어 주세요');
  }

  function setConsent(k, v) {
    if (k !== 'send' && k !== 'connect') return false;   /* prep·pay·del 은 바꿀 수 없음 */
    S.consents[k] = v === 'pre' ? 'pre' : 'each';
    save('consents', S.consents); S.sigCard = ''; changed(); return true;
  }
  function toggleConsent(k) {
    if (k !== 'send' && k !== 'connect') return;
    var nv = S.consents[k] === 'pre' ? 'each' : 'pre';
    setConsent(k, nv);
    var lb = k === 'send' ? '외부 발송' : '계정 연동';
    toast(lb + ': ' + (nv === 'pre' ? '미리 허용' : '건별 확인') + '으로 바꿨어요');
  }

  function copyPermUrl() {
    S.lastCopied = PERM_URL;
    var done = function () { toast('공식 주소를 복사했어요'); };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(PERM_URL).then(done, function () { legacyCopy(); });
        return;
      }
    } catch (e0) {}
    legacyCopy();
    function legacyCopy() {
      try {
        var ta = document.createElement('textarea'); ta.value = PERM_URL; ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.left = '-9999px'; document.body.appendChild(ta);
        ta.select(); var ok = false;
        try { ok = document.execCommand('copy'); } catch (e1) {}
        if (ta.parentNode) ta.parentNode.removeChild(ta);
        toast(ok ? '공식 주소를 복사했어요' : '주소를 길게 눌러 복사해 주세요');
      } catch (e2) { toast('주소를 길게 눌러 복사해 주세요'); }
    }
  }

  function onSheetClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    var el;
    if (t.closest('#rk246CopyUrl')) { e.preventDefault(); copyPermUrl(); return; }
    if ((el = t.closest('[data-rk246-back]'))) { e.preventDefault(); back(); return; }
    if ((el = t.closest('[data-go]'))) { e.preventDefault(); go(el.getAttribute('data-go')); return; }
    if (t.closest('#rk246TaskAdd')) { e.preventDefault(); addTaskFromInput(); return; }
    if ((el = t.closest('[data-task-toggle]'))) { e.preventDefault(); toggleTask(el.getAttribute('data-task-toggle')); return; }
    if ((el = t.closest('[data-task-del]'))) { e.preventDefault(); delTask(el.getAttribute('data-task-del')); return; }
    if ((el = t.closest('[data-dkind]'))) { e.preventDefault(); S.dform.kind = el.getAttribute('data-dkind') === 'sms' ? 'sms' : 'mail'; render(); return; }
    if (t.closest('#rk246DraftSave')) { e.preventDefault(); saveDraft(); return; }
    if (t.closest('#rk246DraftOpen')) { e.preventDefault(); openDraftApp(); return; }
    if ((el = t.closest('[data-dload]'))) { e.preventDefault(); loadDraft(el.getAttribute('data-dload')); return; }
    if ((el = t.closest('[data-ddel]'))) { e.preventDefault(); delDraft(el.getAttribute('data-ddel')); return; }
    if (t.closest('#rk246EvSave')) { e.preventDefault(); saveEvent(); return; }
    if ((el = t.closest('[data-ev-ics]'))) { e.preventDefault(); downloadIcs(el.getAttribute('data-ev-ics')); return; }
    if ((el = t.closest('[data-ev-rem]'))) { e.preventDefault(); remindFromEvent(el.getAttribute('data-ev-rem')); return; }
    if ((el = t.closest('[data-ev-del]'))) { e.preventDefault(); delEvent(el.getAttribute('data-ev-del')); return; }
    if ((el = t.closest('[data-rem-toggle]'))) { e.preventDefault(); toggleRem(el.getAttribute('data-rem-toggle')); return; }
    if ((el = t.closest('[data-rem-del]'))) { e.preventDefault(); delRem(el.getAttribute('data-rem-del')); return; }
    if ((el = t.closest('[data-consent]'))) { e.preventDefault(); toggleConsent(el.getAttribute('data-consent')); return; }
  }
  function onSheetInput(e) {
    var t = e.target; if (!t) return;
    var v = t.value == null ? '' : String(t.value);
    switch (t.id) {
      case 'rk246TaskInp': S.taskTxt = v; break;
      case 'rk246DraftTo': S.dform.to = v; break;
      case 'rk246DraftSubj': S.dform.subject = v; break;
      case 'rk246DraftBody': S.dform.body = v; break;
      case 'rk246EvTitle': S.eform.title = v; break;
      case 'rk246EvDate': S.eform.date = v; break;
      case 'rk246EvTime': S.eform.time = v; break;
      case 'rk246EvPlace': S.eform.place = v; break;
      case 'rk246EvMemo': S.eform.memo = v; break;
    }
  }
  function onSheetKey(e) {
    if (e.key !== 'Enter') return;
    var t = e.target; if (!t || !t.id) return;
    if (t.id === 'rk246TaskInp') { e.preventDefault(); addTaskFromInput(); }
  }

  /* ── tick ───────────────────────────────────────────────────────────────── */
  function tick() {
    S.ticks++;
    try {
      syncAcct();
      var pf = id('rk101Profile');
      if ((pf && !pf.hidden) || id(CARD_ID)) {
        if (!id(CARD_ID)) buildCard();
        paintCard();
      }
    } catch (e) { logErr('tick', e); }
  }
  function init() {
    syncAcct();
    tick();
    setTimeout(tick, 300); setTimeout(tick, 900); setTimeout(tick, 1800); setTimeout(tick, 3200);
    setInterval(tick, 400);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  /* ── 검증 API ───────────────────────────────────────────────────────────── */
  function stateOf() {
    var sh = id(SHEET_ID), card = id(CARD_ID);
    return {
      ver: VER, key: LS, acct: S.acct, page: S.page, sheetOpen: !!(sh && !sh.hidden), built: !!card,
      tasks: S.tasks.length, openTasks: countOpenTasks(), drafts: S.drafts.length, events: S.events.length,
      reminders: S.reminders.length, openReminders: countOpenRem(),
      consents: copy(S.consents), lastToast: S.lastToast, lastOpenUrl: S.lastOpenUrl,
      lastIcs: S.lastIcs, lastCopied: S.lastCopied, permUrl: PERM_URL, fieldFee: FIELD_FEE, fieldFeeNote: FIELD_FEE_NOTE,
      partnerRules: PARTNER_RULES, partnerAllow: PARTNER_ALLOW, partnerDeny: PARTNER_DENY, promoteMatrix: { ownerPartner: canPromote('owner', 'partner'), ownerNonpartner: canPromote('owner', 'nonpartner'), ownerIndividual: canPromote('owner', 'individual'), partnerAdminPartner: canPromote('partnerAdmin', 'partner'), memberPartner: canPromote('member', 'partner'), guestPartner: canPromote('guest', 'partner') },
      adminView: false, errors: S.errors.slice(),
      sheetGeom: sh ? (function () { var r = sh.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y) }; })() : null,
      cardGeom: card ? (function () { var r = card.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y) }; })() : null
    };
  }
  window.__rkV930 = {
    ver: VER, LS: LS, PAGES: PAGES,
    state: stateOf, tick: tick,
    open: function (p) { return open(p || 'hub'); },
    close: function () { closeSheet(false); },
    go: go, back: back,
    data: function () { return JSON.parse(JSON.stringify({ acct: S.acct, tasks: S.tasks, drafts: S.drafts, events: S.events, reminders: S.reminders, consents: S.consents })); },
    addTask: addTask, addDraft: addDraft, addEvent: addEvent, addReminder: addReminder,
    icsOf: icsOf, consentOf: function (k) { return S.consents[k]; }, setConsent: setConsent,
    canPromote: canPromote, partnerRules: PARTNER_RULES, partnerAllow: PARTNER_ALLOW, partnerDeny: PARTNER_DENY,
    isAdminView: false
  };
})();
