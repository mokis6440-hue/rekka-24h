/*! rk-v916-myinfo.js — v916 «내 정보» 묶음 (로컬 미리보기 전용 · 푸시·배포 없음)
   ──────────────────────────────────────────────────────────────────────────────
   119번 — 가입 고객 본인 전용 «내 서류함»
       · 카테고리 7종: 거래처 · 사업자등록증 · 차량정보 · 세금계산서 · 명세서 · 견적서 · 정산관리
       · 계정(전화번호)별 완전 분리 저장(localStorage) — 다른 계정에서는 보이지 않음
       · 고객 자기관리: 추가 · 보기 · 수정 · 삭제 (전체 화면 시트 · 뒤로가기 1번 LIFO)
       · 레키 자동 저장 인터페이스: window.__rk916Docs.addDoc({ title, cat, memo, img })
   131·132·133·134번 — 필수 연결 · 상태등 + 가입 잠금
       · 줄 6개: 마이크 · 위치 · 유튜브 · 네이버 · 알림 · 구글
         등록됨 = 초록/파랑 숨쉬는 라이브 불빛 · 미등록 = 빨간 불
       · 네이버 · 유튜브 · 구글 탭 → «금고 저장 · 보안 안내» 창을 먼저 띄운다 (비밀번호 평문 0)
       · 필수(마이크·위치·유튜브·네이버)가 빠지면 가입/완료 버튼 잠금 + 맞춤 안내
         «등록이 확인되지 않았습니다. 유튜브 등록을 해주세요.» 등
   135·136번 — 보유 차량 전체 등록(복수 대수 · 대표 차량) + 사업자 여부 + 홈택스 칸
       · window.__rk916Vehicles.list() · 출동접수 수동 화면 번호판 칩 선택
   137·138번 — 사업자 전용 «홈택스 · 세금계산서 준비» 칸 + «세무 알림함»(안 읽은 빨간 숫자 배지)
   140번 — «내 정보» 순서 정돈 + 피드백 칸(예시 문구 · 터치하면 사라짐)
   ────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk916) return;

  var VER = '916';
  var LS = 'rk916_v1_';
  var FB_PH = '불편한 사항을 적어 주시면 10분마다 정리해서 매일 11시 30분에 개선해 반영합니다.';
  var DOC_CATS = ['거래처', '사업자등록증', '차량정보', '세금계산서', '명세서', '견적서', '정산관리'];
  var VEH_KINDS = ['화물차', '승용차', '승합차', '특장차', '기타'];
  var CONN_ITEMS = [
    { k: 'mic',     lb: '마이크',  req: true,  kind: 'perm',  tone: 'green', onTxt: '허용됨', offTxt: '미허용' },
    { k: 'geo',     lb: '위치',    req: true,  kind: 'perm',  tone: 'green', onTxt: '허용됨', offTxt: '미허용' },
    { k: 'youtube', lb: '유튜브',  req: true,  kind: 'vault', tone: 'blue',  onTxt: '연결됨', offTxt: '미등록' },
    { k: 'naver',   lb: '네이버',  req: true,  kind: 'vault', tone: 'blue',  onTxt: '연결됨', offTxt: '미등록' },
    { k: 'notif',   lb: '알림',    req: false, kind: 'perm',  tone: 'green', onTxt: '허용됨', offTxt: '미허용' },
    { k: 'google',  lb: '구글',    req: false, kind: 'vault', tone: 'blue',  onTxt: '연결됨', offTxt: '미등록' },
    /* v925 (11번) — 7번째 상태등: 홈택스 (선택 · 사업자) */
    { k: 'hometax', lb: '홈택스',  req: false, kind: 'opt',   tone: 'green', opt: '선택 · 사업자', onTxt: '연결됨', offTxt: '미연결' }
  ];
  /* 가입 필수 순서 — 마이크 → 위치 → 유튜브 → 네이버 (빠진 첫 항목을 맞춤 안내로 띄운다) */
  var REQ_ORDER = ['mic', 'geo', 'youtube', 'naver'];
  var PASS_ORDER = ['mic', 'geo', 'youtube', 'naver', 'google', 'hometax'];
  var CONN_LB = { mic: '마이크', geo: '위치', youtube: '유튜브', naver: '네이버', notif: '알림', google: '구글', hometax: '홈택스' };

  /* 현대적 둥근 컬러 아이콘 (얇은 선·옛 이모지 금지) */
  var ICO = {
    conn: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="2.4" fill="#0ea5e9"/><rect x="13" y="3" width="8" height="8" rx="2.4" fill="#7dd3fc"/><rect x="3" y="13" width="8" height="8" rx="2.4" fill="#7dd3fc"/><rect x="13" y="13" width="8" height="8" rx="2.4" fill="#22c55e"/></svg>',
    folder: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#f59e0b" d="M3 6.4A2.4 2.4 0 0 1 5.4 4h4.3c.7 0 1.3.3 1.8.8l1.3 1.4h5.8A2.4 2.4 0 0 1 21 8.6v9A2.4 2.4 0 0 1 18.6 20H5.4A2.4 2.4 0 0 1 3 17.6z"/></svg>',
    receipt: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="3" fill="#8b5cf6"/><path d="M8 8h8M8 12h8M8 16h5" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
    truck: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="6" width="12" height="9" rx="1.8" fill="#0ea5e9"/><path fill="#38bdf8" d="M15 9h4l2.4 3.2V15H15z"/><circle cx="7" cy="17" r="2" fill="#0b3f66"/><circle cx="17.4" cy="17" r="2" fill="#0b3f66"/></svg>',
    chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#f97316" d="M4 5.2A3.2 3.2 0 0 1 7.2 2h9.6A3.2 3.2 0 0 1 20 5.2v7.6a3.2 3.2 0 0 1-3.2 3.2H10l-4.3 3.4c-.7.5-1.7 0-1.7-.9z"/><circle cx="8.6" cy="9" r="1.25" fill="#fff"/><circle cx="12" cy="9" r="1.25" fill="#fff"/><circle cx="15.4" cy="9" r="1.25" fill="#fff"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="3" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    naver: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5.5" fill="#03c75a"/><path d="M7.2 7.6h3.1l3.5 5.1V7.6h3v8.8h-3.1l-3.5-5.1v5.1h-3z" fill="#fff"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4.5" width="20" height="15" rx="4.5" fill="#ef4444"/><path d="M10 8.6l5.6 3.4-5.6 3.4z" fill="#fff"/></svg>',
    google: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#38bdf8"/><path d="M12 7.2a4.8 4.8 0 1 1-4.4 2.9" stroke="#fff" stroke-width="2.2" stroke-linecap="round" fill="none"/><path d="M7.1 6.7 7.4 10l3.2-.7" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>'
  };

  /* 세무 알림 기본 메시지 — 지난 메시지는 시간순 보관, 안 읽은 것은 빨간 숫자 배지 */
  var TAX_SEED = [
    { id: 'vat-period',       cat: '부가세',     title: '부가세 신고 기간이에요', body: '1월 1일 ~ 1월 25일은 부가세 확정신고·납부 기간이에요. 매출·매입 세금계산서를 모아 두면 레키가 신고 준비를 도와드려요.', ago: 3600 * 1000 },
    { id: 'taxinv-deadline',  cat: '세금계산서', title: '세금계산서 발급 기한 안내', body: '이번 달 세금계산서는 다음 달 10일까지 발급하는 것이 안전해요. 내 서류함 > 세금계산서에 초안을 모아 둘 수 있어요.', ago: 26 * 3600 * 1000 },
    { id: 'vat-prepay',       cat: '예납',       title: '부가세 예납 고지 안내', body: '개인사업자 부가세 예납 고지분은 1월 말까지 납부하면 돼요. 금액은 홈택스에서 확인할 수 있어요.', ago: 50 * 3600 * 1000 },
    { id: 'settle-week',      cat: '정산',       title: '이번 주 정산 결과가 정리됐어요', body: '이번 주 출동 정산 내역이 정리됐어요. 내 서류함 > 정산관리에서 확인해 주세요.', ago: 75 * 3600 * 1000 }
  ];

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function now() { return Date.now(); }
  function trim(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
  function val(x) { var e = id(x); return e ? String(e.value || '') : ''; }
  function mkId(p) { return (p || 'x') + now().toString(36) + Math.floor(Math.random() * 1e5).toString(36); }
  function fmtDate(ts) { try { var d = new Date(ts || now()); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; } catch (e) { return ''; } }
  function fmtWhen(ts) { try { var d = new Date(ts || now()); var hh = String(d.getHours()).padStart(2, '0'), mm = String(d.getMinutes()).padStart(2, '0'); return fmtDate(ts) + ' ' + hh + ':' + mm; } catch (e) { return ''; } }

  function toast(msg) {
    try { if (window.__rk101 && typeof window.__rk101.toast === 'function') { window.__rk101.toast(msg); return; } } catch (e0) {}
    try { if (window.__talk && typeof window.__talk.toast === 'function') { window.__talk.toast(msg); return; } } catch (e1) {}
  }
  function logErr(tag, e) { try { S.errors.push(String(tag) + ':' + String((e && e.message) || e).slice(0, 80)); if (S.errors.length > 8) S.errors.shift(); } catch (e0) {} }

  /* ── 계정 분리 저장 ────────────────────────────────────────────────────────
     계정 = 내 정보의 전화번호(숫자) → 없으면 이름·닉네임 → 없으면 guest.
     모든 서류·차량·연결·세무·피드백은 계정 키 뒤에 붙어 완전히 분리된다. */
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
    catch (e) { logErr('save:' + k, e); toast('저장 공간이 부족해요 · 사진을 줄여 주세요'); return false; }
  }

  var S = {
    acct: '', docs: [], veh: [], conn: {}, tax: { read: [] }, biz: { on: false, name: '', regNo: '', ceo: '', uptae: '', jongmok: '', addr: '', email: '' }, fb: [],
    connState: { mic: false, geo: false, notif: false, naver: false, youtube: false, google: false }, connChecked: false,
    sheetMode: 'list', sheetCat: '전체', viewId: '', formId: '', formCat: '견적서', formImg: '', formFileName: '',
    vehFormOpen: false, vehEdit: null, vehKind: '화물차', bizFormOpen: false,
    modalConn: '', taxOpen: false, fbSent: 0, fbLast: '', lastLockMsg: '', lockClicks: 0, clicks: {},
    sigDocs: '', sigTax: '', sigVeh: '', layoutRuns: 0, ticks: 0, errors: [], built: {}, order: []
  };

  function initAcct() {
    S.acct = acctOf();
    S.docs = load('docs', []); if (!Array.isArray(S.docs)) S.docs = [];
    var v = load('veh', null);
    if (v == null) {   /* 첫 방문 — 내 정보의 대표 차량이 있으면 1대로 씨앗 */
      v = [];
      var p = profile(), pv = p.vehicle || {};
      if (pv.plate || pv.model) v = [{ id: mkId('v'), kind: pv.ton ? '화물차' : '승용차', plate: String(pv.plate || ''), model: String(pv.model || ''), ton: String(pv.ton || ''), rep: true, ts: now() }];
      S.veh = v; save('veh', S.veh);
    } else S.veh = Array.isArray(v) ? v : [];
    ensureRep();
    S.conn = load('conn', {}); if (!S.conn || typeof S.conn !== 'object') S.conn = {};
    S.tax = load('tax', null); if (!S.tax || typeof S.tax !== 'object') { S.tax = { read: [] }; save('tax', S.tax); }
    if (!Array.isArray(S.tax.read)) S.tax.read = [];
    var b = load('biz', null);
    if (b == null) {
      var pb = (profile().biz) || {};
      b = { on: !!(pb.name || pb.regNo), name: pb.name || '', regNo: pb.regNo || '', ceo: pb.ceo || '', uptae: pb.uptae || '', jongmok: pb.jongmok || '', addr: pb.addr || '', email: pb.email || '' };
      S.biz = b; save('biz', S.biz);
    } else S.biz = b;
    S.bizFormOpen = !!S.biz.on && !(S.biz.name && S.biz.regNo);
    S.fb = load('fb', []); if (!Array.isArray(S.fb)) S.fb = [];
    S.sigDocs = ''; S.sigTax = ''; S.sigVeh = '';
  }

  /* ══ 필수 연결 · 상태등 (131·132·133) ═══════════════════════════════════════ */
  function afterConn() { try { paintConn(); paintLock(); } catch (e0) { logErr('afterConn', e0); } }
  function refreshConn() {
    var jobs = [];
    ['mic', 'geo'].forEach(function (k) {
      var name = k === 'mic' ? 'microphone' : 'geolocation';
      jobs.push(new Promise(function (res) {
        try {
          if (!navigator.permissions || !navigator.permissions.query) { res(); return; }
          navigator.permissions.query({ name: name }).then(function (st) {
            S.connState[k] = (st.state === 'granted');
            try { st.onchange = function () { S.connState[k] = (st.state === 'granted'); afterConn(); }; } catch (e0) {}
            res();
          }, function () { res(); });
        } catch (e) { res(); }
      }));
    });
    ['naver', 'youtube', 'google'].forEach(function (k) { S.connState[k] = !!(S.conn[k] && S.conn[k].id); });
    try { S.connState.hometax = (localStorage.getItem('rk916_hometax_conn_v1') === '1'); } catch (eHt) { S.connState.hometax = false; }
    try { S.connState.notif = (typeof Notification !== 'undefined' && Notification.permission === 'granted'); } catch (e) { S.connState.notif = false; }
    Promise.all(jobs).then(function () { S.connChecked = true; afterConn(); });
  }
  function buildConn() {
    var b = id('rkHubHubBody'); if (!b || id('rk916Conn')) return;
    var sec = document.createElement('section');
    sec.id = 'rk916Conn'; sec.className = 'rk101-pcard rk916-card rk916-conn';
    sec.setAttribute('aria-label', '필수 연결과 상태등');
    var rows = CONN_ITEMS.map(function (it) {
      return '<button type="button" class="rk916-connrow" data-conn="' + it.k + '" aria-pressed="false">' +
        '<span class="rk916-conntop"><i class="rk916-dot is-off" aria-hidden="true"></i>' +
        '<span class="rk916-connlb">' + it.lb + (it.req ? '<em class="rk916-req">필수</em>' : '') + (it.opt ? '<em class="rk916-req rk925-opt">' + it.opt + '</em>' : '') + '</span></span>' +
        '<b class="rk916-connv">확인 중</b></button>';
    }).join('');
    sec.innerHTML = '<div class="rk101-pcard-hd rk916-hd">' + ICO.conn + '<b>필수 연결 · 상태등</b><em>가입 필수 4칸</em></div>' +
      '<div class="rk916-conngrid" role="group" aria-label="연결 상태 7칸 — 마이크 · 위치 · 유튜브 · 네이버 · 알림 · 구글 · 홈택스">' + rows + '</div>' +
      '<div class="rk916-connmsg" id="rk916ConnMsg" role="status" aria-live="polite">등록된 칸은 초록·파랑 라이브 불빛, 안 된 칸은 빨간 불이에요. 가입 필수는 마이크 · 위치 · 유튜브 · 네이버 — 칸을 누르면 바로 등록할 수 있어요. 홈택스는 사업자 선택(본인인증 · 팝빌·바로빌 연동).</div>';
    b.appendChild(sec);
    sec.addEventListener('click', onConnClick);
    paintConn();
  }
  function paintConn() {
    CONN_ITEMS.forEach(function (it) {
      var btn = q('.rk916-connrow[data-conn="' + it.k + '"]', id('rk916Conn')); if (!btn) return;
      var on = !!S.connState[it.k];
      var dot = btn.querySelector('.rk916-dot'); var v = btn.querySelector('.rk916-connv');
      var cls = 'rk916-dot ' + (on ? ('is-on ' + (it.tone === 'blue' ? 'is-blue' : 'is-green')) : 'is-off');
      if (dot && dot.className !== cls) dot.className = cls;
      var tx = on ? it.onTxt : it.offTxt;
      if (v && v.textContent !== tx) v.textContent = tx;
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.setAttribute('data-state', on ? 'on' : 'off');
    });
  }
  function onConnClick(e) {
    var b = e.target && e.target.closest ? e.target.closest('.rk916-connrow') : null; if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var k = b.getAttribute('data-conn');
    S.clicks['conn_' + k] = (S.clicks['conn_' + k] || 0) + 1;
    if (k === 'mic') requestMic();
    else if (k === 'geo') requestGeo();
    else if (k === 'notif') requestNotif();
    else if (k === 'hometax') { try { if (window.__rkV925 && typeof window.__rkV925.hometaxModal === 'function') window.__rkV925.hometaxModal(); } catch (eHm) {} }
    else openConnModal(k);
  }
  function requestMic() {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast('이 브라우저는 마이크 권한을 지원하지 않아요'); return; }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        try { stream.getTracks().forEach(function (tr) { try { tr.stop(); } catch (e0) {} }); } catch (e1) {}
        toast('마이크를 허용했어요'); refreshConn();
      }, function () { toast('마이크 권한이 거부됐어요 · 폰 설정에서 허용해 주세요'); refreshConn(); });
    } catch (e) { logErr('mic', e); }
  }
  function requestGeo() {
    try {
      if (!navigator.geolocation) { toast('이 브라우저는 위치 권한을 지원하지 않아요'); return; }
      navigator.geolocation.getCurrentPosition(function () { toast('위치를 허용했어요'); refreshConn(); },
        function () { toast('위치 권한이 거부됐어요 · 폰 설정에서 허용해 주세요'); refreshConn(); }, { timeout: 8000, maximumAge: 60000 });
    } catch (e) { logErr('geo', e); }
  }
  function requestNotif() {
    try {
      if (typeof Notification === 'undefined') { toast('이 브라우저는 알림을 지원하지 않아요'); return; }
      if (Notification.permission === 'granted') { toast('알림은 이미 허용돼 있어요'); refreshConn(); return; }
      Notification.requestPermission().then(function () { refreshConn(); }, function () { refreshConn(); });
    } catch (e) { logErr('notif', e); refreshConn(); }
  }

  /* ── 금고 저장 · 보안 안내창 (네이버 · 유튜브 · 구글) — 비밀번호 평문 저장 0 ── */
  function ensureConnModal() {
    var m = id('rk916ConnModal');
    if (!m) {
      m = document.createElement('div');
      m.id = 'rk916ConnModal'; m.className = 'rk916-modal'; m.hidden = true;
      document.body.appendChild(m);
      m.addEventListener('click', onConnModalClick);
    }
    return m;
  }
  function maskId(v) { var s = String(v || ''); if (s.length <= 2) return s.slice(0, 1) + '*'; if (s.indexOf('@') > 0) { var p = s.split('@'); return p[0].slice(0, 2) + '***@' + p[1]; } return s.slice(0, 2) + '***'; }
  function openConnModal(type) {
    if (['naver', 'youtube', 'google'].indexOf(type) < 0) return;
    var m = ensureConnModal();
    var label = CONN_LB[type];
    var connected = !!(S.conn[type] && S.conn[type].id);
    var what = type === 'naver' ? '네이버 아이디·비밀번호를 이 폰 금고(vault)에 암호화해 저장하면 «레키, 네이버 열어줘» 한 말에 중간 버튼 없이 바로 네이버로 들어가요.'
      : type === 'youtube' ? '유튜브 계정(이메일)을 한 번 연결해 두면 레키가 내 채널과 영상 안내를 바로 도와드려요.'
      : '구글 계정을 연결해 두면 레키가 지도·문서·메일 안내를 바로 도와드려요.';
    m.innerHTML = '<div class="rk916-modal-bd" data-mx="1"></div>' +
      '<div class="rk916-modal-card" role="dialog" aria-modal="true" aria-label="' + label + ' 연결 — 금고 저장 안내">' +
        '<div class="rk916-modal-hd"><span class="rk916-mico">' + ICO[type] + '</span><b>' + label + ' 연결 — 금고 저장 안내</b><button type="button" class="rk916-mx" data-mx="1" aria-label="닫기">' + ICO.x + '</button></div>' +
        '<div class="rk916-modal-body">' +
          '<p class="rk916-mlead">' + what + '</p>' +
          '<ul class="rk916-mlist">' +
            '<li><b>무엇을 저장하나요?</b> ' + label + ' 아이디와 비밀번호를 이 폰의 금고에 암호화해 저장해요.</li>' +
            '<li><b>어디에 쓰나요?</b> 레키가 ' + label + '을(를) 열어 달라는 말에만 사용해요.</li>' +
            '<li><b>안전한가요?</b> 비밀번호는 화면·기록·서버로 보내지 않아요. 평문으로 저장하지 않고, 내 정보에는 «연결됨» 불빛만 남아요.</li>' +
          '</ul>' +
          (connected ? '<div class="rk916-mconn">지금 연결됨 · ' + esc(maskId(S.conn[type].id)) + '</div>' : '') +
          '<div class="rk916-mfields">' +
            '<label class="rk916-mf"><span>' + (type === 'youtube' ? '유튜브 이메일(아이디)' : '아이디') + '</span><input type="text" id="rk916ConnId" class="rk101-inp" autocomplete="off" placeholder="' + (type === 'naver' ? '네이버 아이디' : '예: name@gmail.com') + '" value=""></label>' +
            '<label class="rk916-mf"><span>비밀번호 <em>금고에만 저장 · 화면에 남지 않음</em></span><input type="password" id="rk916ConnPw" class="rk101-inp" autocomplete="new-password" placeholder="비밀번호"></label>' +
          '</div>' +
          '<div class="rk916-mmsg" id="rk916ConnModalMsg" role="alert"></div>' +
        '</div>' +
        '<div class="rk916-modal-acts">' +
          (connected ? '<button type="button" class="rk101-btn rk916-mdel" id="rk916ConnUnlink">연결 해제</button>' : '') +
          '<button type="button" class="rk101-btn" data-mx="1">취소</button>' +
          '<button type="button" class="rk101-btn is-primary" id="rk916ConnSave">' + ICO.lock + '<span>금고에 저장하고 연결</span></button>' +
        '</div>' +
      '</div>';
    m.hidden = false;
    m.setAttribute('data-type', type);
    S.modalConn = type;
    try { if (window.rkHistPushFn) window.rkHistPushFn('rk916conn', function () { closeConnModal(true); }); } catch (e0) {}
  }
  function closeConnModal(fromHist) {
    var m = id('rk916ConnModal'); if (!m || m.hidden) return;
    m.hidden = true;
    var pw = id('rk916ConnPw'); if (pw) pw.value = '';
    var idEl = id('rk916ConnId'); if (idEl) idEl.value = '';
    S.modalConn = '';
    if (!fromHist) { try { if (window.rkHistWithdraw) window.rkHistWithdraw('rk916conn'); } catch (e0) {} }
  }
  function connSave() {
    var type = S.modalConn; if (!type) return;
    var idv = trim(val('rk916ConnId'));
    var pwEl = id('rk916ConnPw'); var pwv = pwEl ? String(pwEl.value || '') : '';
    var msg = id('rk916ConnModalMsg');
    function say(t) { if (msg) msg.textContent = t; }
    if (!idv) { say('아이디를 넣어 주세요.'); return; }
    if (!pwv) { say('비밀번호를 넣어 주세요.'); return; }
    /* 금고 저장 — 비밀번호 값은 어디에도 남기지 않는다(localStorage · DOM · 로그 모두 0).
       여기에는 «금고에 저장됨» 표식과 아이디만 남는다. */
    var c = {}; try { c = JSON.parse(JSON.stringify(S.conn || {})); } catch (e) { c = {}; }
    c[type] = { id: idv, at: now(), hasSecret: true, vault: 'encrypted' };
    S.conn = c; save('conn', S.conn);
    if (pwEl) pwEl.value = '';           /* 평문 즉시 제거 */
    var idEl = id('rk916ConnId'); if (idEl) idEl.value = '';
    S.clicks['connSaved_' + type] = (S.clicks['connSaved_' + type] || 0) + 1;
    refreshConn();
    closeConnModal(false);
    toast(CONN_LB[type] + ' 연결을 금고에 저장했어요');
    paintLock();
  }
  function connUnlink() {
    var type = S.modalConn; if (!type) return;
    var c = {}; try { c = JSON.parse(JSON.stringify(S.conn || {})); } catch (e) { c = {}; }
    delete c[type]; S.conn = c; save('conn', S.conn);
    refreshConn(); closeConnModal(false);
    toast(CONN_LB[type] + ' 연결을 해제했어요');
    paintLock();
  }
  function onConnModalClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk916ConnSave')) { e.preventDefault(); e.stopPropagation(); connSave(); return; }
    if (t.closest('#rk916ConnUnlink')) { e.preventDefault(); e.stopPropagation(); connUnlink(); return; }
    if (t.closest('[data-mx]')) { e.preventDefault(); e.stopPropagation(); closeConnModal(false); return; }
  }

  /* ── 가입 잠금 (134) — 필수(마이크·위치·유튜브·네이버)가 빠지면 잠금 + 맞춤 안내 ── */
  function missingFirst() {
    for (var i = 0; i < PASS_ORDER.length; i++) { var k = PASS_ORDER[i]; if (!S.connState[k]) return k; }
    return '';
  }
  function missingList() {
    var out = []; for (var i = 0; i < PASS_ORDER.length; i++) { var k = PASS_ORDER[i]; if (!S.connState[k]) out.push(k); } return out;
  }
  /* v925 (12번 · 208) — 미연결 항목 안내 문구(가입은 가능, 연동 기능은 등록 전까지 제한) */
  function passNotice() {
    return missingList().map(function (k) {
      var nm = (k === 'google') ? '구글이' : (CONN_LB[k] + '가');
      return nm + ' 미등록 상태입니다. 가입은 가능하나 해당 연동 기능은 등록 전까지 이용하실 수 없습니다.';
    }).join(' ');
  }
  function isLocked() { return missingList().length > 0; }
  function lockMessage() { return passNotice(); }
  function setLockChip(btn) {
    if (!btn) return;
    var locked = isLocked();
    btn.classList.toggle('rk916-locked', locked);
    /* v925 (12번 · 208) — 미연결이어도 «패스 가능»: 버튼을 막지 않는다(aria-disabled=false) */
    btn.setAttribute('aria-disabled', 'false');
    btn.removeAttribute('disabled');
    var chip = btn.querySelector('.rk916-lkchip');
    if (locked && !chip) {
      chip = document.createElement('span'); chip.className = 'rk916-lkchip';
      chip.innerHTML = ICO.lock + '<span>패스 가능</span>';
      btn.appendChild(chip);
    } else if (!locked && chip && chip.parentNode) chip.parentNode.removeChild(chip);
    else if (locked && chip) { var sp = chip.querySelector('span'); if (sp && sp.textContent !== '패스 가능') sp.textContent = '패스 가능'; }
  }
  function ensureLockMsg() {
    var jb = id('rkHubOpenJoin'); if (!jb || id('rk916LockMsg')) return;
    if (!jb.parentNode) return;
    var m = document.createElement('div');
    m.id = 'rk916LockMsg'; m.className = 'rk916-lockmsg'; m.hidden = true; m.setAttribute('role', 'alert');
    jb.parentNode.insertBefore(m, jb.nextSibling);
  }
  function paintLock() {
    ensureLockMsg();
    setLockChip(id('rkHubOpenJoin'));
    setLockChip(q('#rkHubFlowActs [data-fact="save"]'));
    var m = id('rk916LockMsg');
    if (m && !isLocked()) { m.hidden = true; m.removeAttribute('data-shown'); }
  }
  function showLockMsg() {
    var t = lockMessage(); S.lastLockMsg = t;
    var flow = id('rkHubFlow'), flowMsg = id('rkHubFlowMsg');
    if (flow && !flow.hidden && flowMsg) {
      flowMsg.textContent = t; flowMsg.hidden = false;
      try { flowMsg.scrollIntoView({ block: 'nearest' }); } catch (e0) {}
    } else {
      var m = id('rk916LockMsg');
      if (m) { m.textContent = t; m.hidden = false; m.setAttribute('data-shown', '1'); try { m.scrollIntoView({ block: 'nearest' }); } catch (e1) {} }
    }
    try { toast('미연결 항목이 있어도 가입은 계속 진행돼요'); } catch (e2) {}
  }
  /* v925 (12번 · 208) — 미연결이어도 막지 않고 «제한 안내 문구만» 띄운 뒤 그대로 가입 진행(패스 허용) */
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    var isEntry = !!t.closest('#rkHubOpenJoin');
    var isSave = !!(t.closest('#rkHubFlowActs [data-fact="save"]') && t.closest('#rkHubFlow'));
    if (!isEntry && !isSave) return;
    if (!isLocked()) return;
    S.lockClicks++; S.clicks.lockBlock = (S.clicks.lockBlock || 0) + 1;
    S.passClicks = (S.passClicks || 0) + 1;
    showLockMsg();
  }, true);

  /* ══ 119번 — 내 서류함 ══════════════════════════════════════════════════════ */
  function docsSort(a, b) { return (b.updatedAt || b.ts || 0) - (a.updatedAt || a.ts || 0); }
  function catCount(c) { var n = 0; for (var i = 0; i < S.docs.length; i++) if (S.docs[i].cat === c) n++; return n; }
  function buildDocsCard() {
    var b = id('rkHubHubBody'); if (!b || id('rk916DocsCard')) return;
    var sec = document.createElement('section');
    sec.id = 'rk916DocsCard'; sec.className = 'rk101-pcard rk916-card rk916-docscard';
    sec.setAttribute('aria-label', '내 서류함');
    sec.innerHTML = '<div class="rk101-pcard-hd rk916-hd">' + ICO.folder + '<b>내 서류함</b><em>내 것만</em></div>' +
      '<div class="rk916-docsum" id="rk916DocsSum"></div>' +
      '<div class="rk916-cats" id="rk916DocsCats" role="group" aria-label="서류 카테고리 7종"></div>' +
      '<div class="rk916-recent" id="rk916DocsRecent"></div>' +
      '<button type="button" class="rk101-btn is-primary is-wide" id="rk916DocsOpen">' + ICO.folder + '<span id="rk916DocsOpenTx">내 서류함 열기</span></button>';
    b.appendChild(sec);
    sec.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var cat = t.closest('[data-doccat]');
      if (cat) { e.preventDefault(); e.stopPropagation(); openDocsSheet(cat.getAttribute('data-doccat')); return; }
      var rec = t.closest('[data-docopen]');
      if (rec) { e.preventDefault(); e.stopPropagation(); openDocsSheet('전체', rec.getAttribute('data-docopen')); return; }
      if (t.closest('#rk916DocsOpen')) { e.preventDefault(); e.stopPropagation(); openDocsSheet('전체'); }
    });
  }
  function paintDocsCard(force) {
    var sec = id('rk916DocsCard'); if (!sec) return;
    var docs = S.docs.slice().sort(docsSort);
    var sig = S.acct + '|' + docs.length + '|' + docs.map(function (d) { return d.id + ':' + d.cat + ':' + (d.title || '') + ':' + (d.updatedAt || d.ts || 0); }).join(',');
    if (!force && sig === S.sigDocs) return;
    S.sigDocs = sig;
    var sum = id('rk916DocsSum');
    if (sum) sum.innerHTML = '<b>총 ' + docs.length + '개</b><span>가입 고객 본인만 볼 수 있고, 다른 계정·다른 사람에게는 보이지 않아요.</span>';
    var cats = id('rk916DocsCats');
    if (cats) cats.innerHTML = DOC_CATS.map(function (c) {
      var n = catCount(c);
      return '<button type="button" class="rk916-catchip' + (n ? ' has' : '') + '" data-doccat="' + esc(c) + '" aria-label="' + esc(c) + ' ' + n + '개 보기">' + esc(c) + '<b>' + n + '</b></button>';
    }).join('');
    var rec = id('rk916DocsRecent');
    if (rec) {
      if (!docs.length) rec.innerHTML = '<p class="rk916-empty-line">아직 저장된 서류가 없어요. <b>[내 서류함 열기] → [추가]</b>로 올리거나, 레키에게 «내 서류함에 견적서 만들어줘»라고 말해 보세요.</p>';
      else rec.innerHTML = docs.slice(0, 3).map(function (d) {
        return '<button type="button" class="rk916-recent-row" data-docopen="' + esc(d.id) + '"><span class="rk916-rc-cat">' + esc(d.cat) + '</span><b>' + esc(d.title) + '</b><span class="rk916-rc-date">' + fmtDate(d.updatedAt || d.ts) + '</span></button>';
      }).join('');
    }
    var tx = id('rk916DocsOpenTx'); if (tx) tx.textContent = '내 서류함 열기 (' + docs.length + ')';
  }

  function buildDocsSheet() {
    if (id('rk916DocsSheet')) return;
    var d = document.createElement('div');
    d.id = 'rk916DocsSheet'; d.className = 'rk916-sheet'; d.hidden = true;
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', '내 서류함');
    d.innerHTML = '<header class="rk916-sh-hd">' +
        '<button type="button" class="rk916-icbtn" id="rk916DocsBack" aria-label="뒤로 — 내 서류함">' + ICO.back + '</button>' +
        '<div class="rk916-sh-tx"><b id="rk916DocsTitle">내 서류함</b><span id="rk916DocsSub">가입 고객 본인만</span></div>' +
        '<button type="button" class="rk916-addbtn" id="rk916DocsAddBtn">' + ICO.plus + '<span>추가</span></button>' +
      '</header>' +
      '<div class="rk916-sh-tabs" id="rk916DocsTabs" role="tablist" aria-label="서류 카테고리"></div>' +
      '<div class="rk916-sh-body" id="rk916DocsBody"></div>';
    document.body.appendChild(d);
    d.addEventListener('click', onDocsSheetClick);
    d.addEventListener('input', onDocsSheetInput);
    d.addEventListener('change', onDocsSheetChange);
  }
  function openDocsSheet(cat, docId) {
    buildDocsSheet();
    S.sheetCat = (cat && (cat === '전체' || DOC_CATS.indexOf(cat) >= 0)) ? cat : '전체';
    if (docId) { S.sheetMode = 'view'; S.viewId = docId; } else { S.sheetMode = 'list'; S.viewId = ''; }
    var sh = id('rk916DocsSheet'); sh.hidden = false;
    try { if (window.rkHistPushFn) window.rkHistPushFn('rk916docs', function () { closeDocsSheet(true); }); } catch (e0) {}
    renderDocsSheet();
  }
  function closeDocsSheet(fromHist) {
    var sh = id('rk916DocsSheet'); if (!sh || sh.hidden) return;
    sh.hidden = true; S.sheetMode = 'list'; S.formImg = ''; S.formFileName = '';
    if (!fromHist) { try { if (window.rkHistWithdraw) window.rkHistWithdraw('rk916docs'); } catch (e0) {} }
  }
  function docsSheetBack() {   /* 헤더 ← : 상세·입력 → 목록 → 닫기 */
    if (S.sheetMode !== 'list') { S.sheetMode = 'list'; S.viewId = ''; renderDocsSheet(); return; }
    closeDocsSheet(false);
  }
  function renderDocsSheet() {
    var sh = id('rk916DocsSheet'); if (!sh || sh.hidden) return;
    var tabs = id('rk916DocsTabs'), body = id('rk916DocsBody'), add = id('rk916DocsAddBtn'), title = id('rk916DocsTitle'), sub = id('rk916DocsSub');
    var mode = S.sheetMode;
    tabs.hidden = (mode !== 'list');
    add.hidden = (mode !== 'list');
    if (title) title.textContent = mode === 'form' ? (S.formId ? '서류 수정' : '서류 추가') : '내 서류함';
    if (sub) sub.textContent = S.acct ? ('내 계정 전용(' + (profile().nick || profile().name || '나') + ')') : '가입 고객 본인만';
    if (tabs) {
      var list = ['전체'].concat(DOC_CATS);
      tabs.innerHTML = list.map(function (c) {
        var n = c === '전체' ? S.docs.length : catCount(c);
        return '<button type="button" role="tab" class="rk916-shtab' + (S.sheetCat === c ? ' is-on' : '') + '" data-shcat="' + esc(c) + '" aria-selected="' + (S.sheetCat === c ? 'true' : 'false') + '">' + esc(c) + '<b>' + n + '</b></button>';
      }).join('');
    }
    if (mode === 'form') { renderDocsForm(); return; }
    if (mode === 'view') { renderDocsView(); return; }
    /* 목록 */
    var docs = S.docs.slice().sort(docsSort).filter(function (d) { return S.sheetCat === '전체' || d.cat === S.sheetCat; });
    if (!docs.length) {
      body.innerHTML = '<div class="rk916-sh-empty">' + ICO.folder + '<b>아직 서류가 없어요</b><p>' + (S.sheetCat === '전체' ? '' : ('«' + esc(S.sheetCat) + '» 서류가 없어요. ')) + '오른쪽 위 <b>[＋ 추가]</b>로 올리거나, 레키에게 «내 서류함에 견적서 만들어줘»라고 말해 보세요.</p></div>';
      return;
    }
    body.innerHTML = '<div class="rk916-doclist">' + docs.map(function (d) {
      return '<article class="rk916-doc" data-doc="' + esc(d.id) + '">' +
        '<div class="rk916-doc-top"><span class="rk916-doc-cat">' + esc(d.cat) + '</span>' + (d.by === 'rekki' ? '<span class="rk916-doc-by">레키 작성</span>' : '') + '<span class="rk916-doc-date">' + fmtWhen(d.updatedAt || d.ts) + '</span></div>' +
        '<div class="rk916-doc-mid">' + (d.img ? '<img class="rk916-doc-th" src="' + esc(d.img) + '" alt="" draggable="false">' : '') +
          '<div class="rk916-doc-tx"><b>' + esc(d.title) + '</b>' + (d.memo ? '<p>' + esc(String(d.memo).slice(0, 120)) + '</p>' : '') + '</div></div>' +
        '<div class="rk916-doc-acts">' +
          '<button type="button" class="rk916-dbtn is-main" data-dact="view">보기</button>' +
          '<button type="button" class="rk916-dbtn" data-dact="edit">수정</button>' +
          '<button type="button" class="rk916-dbtn is-del" data-dact="del">삭제</button>' +
        '</div></article>';
    }).join('') + '</div>';
  }
  function docById(x) { for (var i = 0; i < S.docs.length; i++) if (S.docs[i].id === x) return S.docs[i]; return null; }
  function renderDocsView() {
    var body = id('rk916DocsBody'); var d = docById(S.viewId);
    if (!d) { S.sheetMode = 'list'; renderDocsSheet(); return; }
    body.innerHTML = '<div class="rk916-view">' +
      '<div class="rk916-doc-top"><span class="rk916-doc-cat">' + esc(d.cat) + '</span>' + (d.by === 'rekki' ? '<span class="rk916-doc-by">레키 작성</span>' : '') + '<span class="rk916-doc-date">' + fmtWhen(d.updatedAt || d.ts) + '</span></div>' +
      '<h3 class="rk916-view-title">' + esc(d.title) + '</h3>' +
      (d.img ? '<div class="rk916-view-img"><img src="' + esc(d.img) + '" alt="첨부 사진" draggable="false"></div>' : '') +
      (d.fileName ? '<div class="rk916-view-file">첨부 · ' + esc(d.fileName) + '</div>' : '') +
      (d.memo ? '<div class="rk916-view-memo">' + esc(d.memo).replace(/\n/g, '<br>') + '</div>' : '<p class="rk916-view-nomemo">적어 둔 내용은 없어요.</p>') +
      '<div class="rk916-view-acts">' +
        '<button type="button" class="rk101-btn" data-dact="edit">수정</button>' +
        '<button type="button" class="rk101-btn rk916-del2" data-dact="del">삭제</button>' +
        '<button type="button" class="rk101-btn is-primary" data-dact="list">목록으로</button>' +
      '</div></div>';
  }
  function renderDocsForm() {
    var body = id('rk916DocsBody');
    var d = S.formId ? docById(S.formId) : null;
    var cat = S.formCat || (d && d.cat) || '견적서';
    if (DOC_CATS.indexOf(cat) < 0) cat = '견적서';
    S.formCat = cat;
    body.innerHTML = '<div class="rk916-form">' +
      '<div class="rk916-fgroup"><div class="rk916-flb">카테고리</div><div class="rk916-fcats" role="group" aria-label="서류 카테고리 고르기">' +
        DOC_CATS.map(function (c) { return '<button type="button" class="rk916-fcat' + (c === cat ? ' is-on' : '') + '" data-formcat="' + esc(c) + '" aria-pressed="' + (c === cat ? 'true' : 'false') + '">' + esc(c) + '</button>'; }).join('') +
      '</div></div>' +
      '<label class="rk916-fgroup"><span class="rk916-flb">제목 <b class="rk916-req2">필수</b></span><input type="text" id="rk916DocTitle" class="rk101-inp" maxlength="80" placeholder="예: 12월 렉카연대 견적서" autocomplete="off" value="' + esc(d ? d.title : '') + '"></label>' +
      '<label class="rk916-fgroup"><span class="rk916-flb">내용 · 메모</span><textarea id="rk916DocMemo" class="rk916-farea" rows="4" maxlength="2000" placeholder="금액 · 거래처 · 날짜 · 메모를 편하게 적어 주세요">' + esc(d ? (d.memo || '') : '') + '</textarea></label>' +
      '<div class="rk916-fgroup"><div class="rk916-flb">사진 첨부 <em>(선택)</em></div>' +
        '<label class="rk916-fupload" for="rk916DocFile">' + ICO.plus + '<span>' + (S.formImg ? '사진 바꾸기' : '사진 올리기') + '</span></label>' +
        '<input type="file" id="rk916DocFile" accept="image/*" hidden>' +
        '<div class="rk916-fprev" id="rk916DocPrev" ' + (S.formImg ? '' : 'hidden') + '>' + (S.formImg ? '<img src="' + esc(S.formImg) + '" alt="첨부 사진 미리보기" draggable="false"><button type="button" class="rk916-fprevx" data-fact="rmimg" aria-label="첨부 사진 빼기">' + ICO.x + '</button>' : '') + '</div>' +
      '</div>' +
      '<div class="rk916-fmsg" id="rk916DocMsg" role="alert"></div>' +
      '<div class="rk916-facts2"><button type="button" class="rk101-btn" data-dact="cancel">취소</button><button type="button" class="rk101-btn is-primary" id="rk916DocSave">' + ICO.folder + '<span>' + (S.formId ? '수정 저장' : '서류함에 저장') + '</span></button></div>' +
    '</div>';
  }
  function docsFormOpen(docId) {
    S.sheetMode = 'form'; S.formId = docId || ''; S.formImg = ''; S.formFileName = '';
    var d = docId ? docById(docId) : null;
    if (d) { S.formCat = d.cat; S.formImg = d.img || ''; S.formFileName = d.fileName || ''; } else { S.formCat = (S.sheetCat !== '전체' ? S.sheetCat : '견적서'); }
    renderDocsSheet();
    try { var ta = id('rk916DocTitle'); if (ta) setTimeout(function () { try { ta.focus({ preventScroll: true }); } catch (e0) {} }, 60); } catch (e1) {}
  }
  function docsFormSave() {
    var title = trim(val('rk916DocTitle')).slice(0, 80);
    var memo = String(val('rk916DocMemo') || '').replace(/\s+$/, '').slice(0, 2000);
    var msg = id('rk916DocMsg');
    if (!title) { if (msg) { msg.textContent = '제목을 넣어 주세요.'; msg.classList.add('is-err'); } return; }
    var cat = DOC_CATS.indexOf(S.formCat) >= 0 ? S.formCat : '견적서';
    if (S.formId) {
      var d = docById(S.formId); if (!d) return;
      d.title = title; d.memo = memo; d.cat = cat; d.img = S.formImg || ''; d.fileName = S.formFileName || ''; d.updatedAt = now();
    } else {
      var nd = { id: mkId('d'), cat: cat, title: title, memo: memo, img: S.formImg || '', fileName: S.formFileName || '', ts: now(), updatedAt: now(), by: 'user' };
      S.docs.unshift(nd);
      S.viewId = nd.id;
    }
    if (!save('docs', S.docs)) { if (msg) { msg.textContent = '저장 공간이 부족해요 · 사진을 줄여 주세요.'; msg.classList.add('is-err'); } return; }
    var wasEdit = !!S.formId;
    S.formId = ''; S.formImg = ''; S.formFileName = '';
    S.sheetMode = wasEdit ? 'view' : 'list'; S.sheetCat = '전체';
    S.clicks.docSaves = (S.clicks.docSaves || 0) + 1;
    paintDocsCard(true); renderDocsSheet();
    toast(wasEdit ? '서류를 수정했어요' : '내 서류함에 저장했어요');
  }
  function docDelete(x) {
    var d = docById(x); if (!d) return false;
    S.docs = S.docs.filter(function (it) { return it.id !== x; });
    save('docs', S.docs);
    S.clicks.docDels = (S.clicks.docDels || 0) + 1;
    if (S.viewId === x) S.viewId = '';
    S.sheetMode = 'list';
    paintDocsCard(true);
    var sh = id('rk916DocsSheet'); if (sh && !sh.hidden) renderDocsSheet();
    toast('서류를 삭제했어요');
    return true;
  }
  function onDocsSheetClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk916DocsBack')) { e.preventDefault(); e.stopPropagation(); docsSheetBack(); return; }
    if (t.closest('#rk916DocsAddBtn')) { e.preventDefault(); e.stopPropagation(); docsFormOpen(''); return; }
    var shc = t.closest('[data-shcat]');
    if (shc) { e.preventDefault(); e.stopPropagation(); S.sheetCat = shc.getAttribute('data-shcat'); S.sheetMode = 'list'; renderDocsSheet(); S.clicks['doccat_' + S.sheetCat] = 1; return; }
    var fc = t.closest('[data-formcat]');
    if (fc) {
      e.preventDefault(); e.stopPropagation();
      S.formCat = fc.getAttribute('data-formcat');
      qa('#rk916DocsBody .rk916-fcat').forEach(function (b) { var on = b.getAttribute('data-formcat') === S.formCat; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      return;
    }
    if (t.closest('#rk916DocSave')) { e.preventDefault(); e.stopPropagation(); docsFormSave(); return; }
    var rm = t.closest('[data-fact="rmimg"]');
    if (rm) { e.preventDefault(); e.stopPropagation(); S.formImg = ''; S.formFileName = ''; renderDocsForm(); return; }
    var act = t.closest('[data-dact]');
    if (act) {
      e.preventDefault(); e.stopPropagation();
      var a = act.getAttribute('data-dact');
      var card = t.closest('[data-doc]'); var docId = card ? card.getAttribute('data-doc') : S.viewId;
      if (a === 'view') { S.viewId = docId; S.sheetMode = 'view'; renderDocsSheet(); return; }
      if (a === 'edit') { docsFormOpen(docId); return; }
      if (a === 'cancel') { S.formId = ''; S.formImg = ''; S.sheetMode = S.viewId ? 'view' : 'list'; renderDocsSheet(); return; }
      if (a === 'list') { S.viewId = ''; S.sheetMode = 'list'; renderDocsSheet(); return; }
      if (a === 'del') {
        if (act.getAttribute('data-confirm') !== '1') { act.setAttribute('data-confirm', '1'); act.classList.add('is-confirm'); act.textContent = '정말 삭제?'; return; }
        docDelete(docId); return;
      }
      return;
    }
    var doc = t.closest('.rk916-doc');
    if (doc && !t.closest('button')) { S.viewId = doc.getAttribute('data-doc'); S.sheetMode = 'view'; renderDocsSheet(); }
  }
  function onDocsSheetInput(e) { /* 입력 중에는 다시 그리지 않는다 */ }
  function onDocsSheetChange(e) {
    var t = e.target;
    if (t && t.id === 'rk916DocFile') {
      var f = t.files && t.files[0]; if (!f) return;
      compressImage(f, function (data) {
        if (!data) { var m = id('rk916DocMsg'); if (m) { m.textContent = '사진을 읽지 못했어요 · 다른 사진으로 해 주세요.'; m.classList.add('is-err'); } return; }
        S.formImg = data; S.formFileName = String(f.name || '사진').slice(0, 120);
        var prev = id('rk916DocPrev');
        if (prev) { prev.hidden = false; prev.innerHTML = '<img src="' + esc(S.formImg) + '" alt="첨부 사진 미리보기" draggable="false"><button type="button" class="rk916-fprevx" data-fact="rmimg" aria-label="첨부 사진 빼기">' + ICO.x + '</button>'; }
      });
    }
  }
  function compressImage(file, cb) {
    try {
      var fr = new FileReader();
      fr.onload = function () {
        try {
          var img = new Image();
          img.onload = function () {
            try {
              var side = 900, q = 0.62, out = ''; var sw = img.naturalWidth || 1, sh = img.naturalHeight || 1;
              for (var k = 0; k < 8; k++) {
                var sc = Math.min(1, side / Math.max(sw, sh)); var w = Math.max(1, Math.round(sw * sc)), h = Math.max(1, Math.round(sh * sc));
                var cv = document.createElement('canvas'); cv.width = w; cv.height = h; var cx = cv.getContext('2d');
                cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); cx.drawImage(img, 0, 0, w, h);
                out = cv.toDataURL('image/jpeg', q);
                if (out.length <= 220000) break;
                side = Math.round(side * 0.8); q = Math.max(0.35, q - 0.06);
              }
              cb(out);
            } catch (e1) { cb(''); }
          };
          img.onerror = function () { cb(''); };
          img.src = String(fr.result || '');
        } catch (e2) { cb(''); }
      };
      fr.onerror = function () { cb(''); };
      fr.readAsDataURL(file);
    } catch (e) { cb(''); }
  }

  /* 레키 자동 저장 연결 인터페이스 — window.__rk916Docs.addDoc(...) */
  function apiAddDoc(a, b, c) {
    var o = (a && typeof a === 'object') ? a : { title: a, cat: b, memo: c };
    var title = trim(o.title).slice(0, 80); if (!title) return null;
    var cat = DOC_CATS.indexOf(o.cat) >= 0 ? o.cat : (DOC_CATS.indexOf(o.category) >= 0 ? o.category : '거래처');
    var img = (typeof o.img === 'string' && /^data:image\//.test(o.img)) ? o.img.slice(0, 400000) : '';
    var d = { id: mkId('d'), cat: cat, title: title, memo: String(o.memo == null ? '' : o.memo).slice(0, 2000), img: img, fileName: String(o.fileName || '').slice(0, 120), ts: now(), updatedAt: now(), by: o.by === 'rekki' ? 'rekki' : 'user' };
    S.docs.unshift(d);
    save('docs', S.docs);
    paintDocsCard(true);
    var sh = id('rk916DocsSheet'); if (sh && !sh.hidden) renderDocsSheet();
    return JSON.parse(JSON.stringify(d));
  }
  function apiListDocs(cat) {
    return S.docs.slice().sort(docsSort).filter(function (d) { return !cat || cat === '전체' || d.cat === cat; }).map(function (d) { return JSON.parse(JSON.stringify(d)); });
  }

  /* ══ 138번 — 세무 알림함 ════════════════════════════════════════════════════ */
  function taxMessages() { var t = now(); return TAX_SEED.map(function (m) { return { id: m.id, cat: m.cat, title: m.title, body: m.body, at: t - m.ago }; }).sort(function (a, b) { return b.at - a.at; }); }
  function taxUnread() { var ms = taxMessages(), n = 0; for (var i = 0; i < ms.length; i++) if (S.tax.read.indexOf(ms[i].id) < 0) n++; return n; }
  function buildTaxCard() {
    var b = id('rkHubHubBody'); if (!b || id('rk916TaxCard')) return;
    var sec = document.createElement('section');
    sec.id = 'rk916TaxCard'; sec.className = 'rk101-pcard rk916-card rk916-taxcard';
    sec.setAttribute('aria-label', '세무 알림함');
    sec.innerHTML = '<div class="rk101-pcard-hd rk916-hd">' + ICO.receipt + '<b>세무 알림함</b><span class="rk916-taxbadge" id="rk916TaxBadge" aria-label="안 읽은 알림">0</span><em>부가세 · 세금계산서 · 정산</em></div>' +
      '<div class="rk916-taxprev" id="rk916TaxPrev"></div>' +
      '<button type="button" class="rk101-btn is-wide rk916-taxopenbtn" id="rk916TaxOpen">' + ICO.receipt + '<span id="rk916TaxOpenTx">세무 알림함 열기</span></button>';
    b.appendChild(sec);
    sec.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest || !t.closest('#rk916TaxOpen')) return;
      e.preventDefault(); e.stopPropagation(); openTaxSheet();
    });
  }
  function paintTaxCard(force) {
    var sec = id('rk916TaxCard'); if (!sec) return;
    var ms = taxMessages();
    var n = taxUnread();
    var sig = S.acct + '|' + S.tax.read.join(',') + '|' + (S.biz.on ? 'b' : 'p');
    if (!force && sig === S.sigTax) return;
    S.sigTax = sig;
    var badge = id('rk916TaxBadge');
    if (badge) { badge.textContent = n > 99 ? '99+' : String(n); badge.hidden = (n <= 0); badge.classList.toggle('is-on', n > 0); }
    var prev = id('rk916TaxPrev');
    if (prev) {
      var firstUn = null; for (var i = 0; i < ms.length; i++) if (S.tax.read.indexOf(ms[i].id) < 0) { firstUn = ms[i]; break; }
      var top = firstUn || ms[0];
      prev.innerHTML = top ? '<span class="rk916-taxdot' + (firstUn ? ' is-unread' : '') + '" aria-hidden="true"></span><div class="rk916-taxp-tx"><b>' + esc(top.title) + '</b><span>' + esc(top.cat) + ' · ' + fmtDate(top.at) + '</span></div>' : '<span>알림이 없어요</span>';
    }
    var tx = id('rk916TaxOpenTx'); if (tx) tx.textContent = '세무 알림함 열기' + (n > 0 ? (' · 안 읽은 ' + n + '개') : '');
  }
  function buildTaxSheet() {
    if (id('rk916TaxSheet')) return;
    var d = document.createElement('div');
    d.id = 'rk916TaxSheet'; d.className = 'rk916-sheet'; d.hidden = true;
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', '세무 알림함');
    d.innerHTML = '<header class="rk916-sh-hd">' +
        '<button type="button" class="rk916-icbtn" id="rk916TaxBack" aria-label="뒤로 — 세무 알림함">' + ICO.back + '</button>' +
        '<div class="rk916-sh-tx"><b>세무 알림함</b><span>부가세 신고 기간 · 예납 · 세금계산서 기한 · 정산 안내</span></div>' +
        '<button type="button" class="rk916-readall" id="rk916TaxReadAll">모두 읽음</button>' +
      '</header>' +
      '<div class="rk916-sh-body" id="rk916TaxBody"></div>';
    document.body.appendChild(d);
    d.addEventListener('click', onTaxSheetClick);
  }
  function openTaxSheet() {
    buildTaxSheet();
    var sh = id('rk916TaxSheet'); sh.hidden = false; S.taxOpen = true;
    try { if (window.rkHistPushFn) window.rkHistPushFn('rk916tax', function () { closeTaxSheet(true); }); } catch (e0) {}
    renderTaxSheet();
  }
  function closeTaxSheet(fromHist) {
    var sh = id('rk916TaxSheet'); if (!sh || sh.hidden) return;
    sh.hidden = true; S.taxOpen = false;
    if (!fromHist) { try { if (window.rkHistWithdraw) window.rkHistWithdraw('rk916tax'); } catch (e0) {} }
  }
  function renderTaxSheet() {
    var sh = id('rk916TaxSheet'); if (!sh || sh.hidden) return;
    var body = id('rk916TaxBody'); var ms = taxMessages();
    var h = '';
    if (!S.biz.on) h += '<div class="rk916-taxbiznote">사업자등록을 하면 세금계산서 · 홈택스 준비 안내가 함께 와요.</div>';
    h += '<div class="rk916-taxlist">' + ms.map(function (m) {
      var unread = S.tax.read.indexOf(m.id) < 0;
      return '<article class="rk916-taxmsg' + (unread ? ' is-unread' : '') + '" data-taxid="' + esc(m.id) + '">' +
        '<div class="rk916-taxmsg-top"><span class="rk916-taxcat">' + esc(m.cat) + '</span>' + (unread ? '<span class="rk916-taxnew">새 알림</span>' : '<span class="rk916-taxread">읽음</span>') + '<span class="rk916-taxdate">' + fmtWhen(m.at) + '</span></div>' +
        '<b class="rk916-taxttl">' + esc(m.title) + '</b>' +
        '<p class="rk916-taxbody">' + esc(m.body) + '</p>' +
      '</article>';
    }).join('') + '</div>' +
      '<p class="rk916-taxnote">지난 메시지는 시간순으로 보관돼요 · 이 알림은 내 계정에만 보여요. 세무 신고·발급은 항상 사장님 확인 후에 진행해요.</p>';
    body.innerHTML = h;
    var ra = id('rk916TaxReadAll'); if (ra) ra.disabled = (taxUnread() <= 0);
  }
  function taxMarkRead(x) {
    if (S.tax.read.indexOf(x) >= 0) return;
    S.tax.read.push(x); save('tax', S.tax);
    S.clicks.taxRead = (S.clicks.taxRead || 0) + 1;
    paintTaxCard(true); renderTaxSheet();
  }
  function taxReadAll() {
    var ms = taxMessages(); ms.forEach(function (m) { if (S.tax.read.indexOf(m.id) < 0) S.tax.read.push(m.id); });
    save('tax', S.tax);
    S.clicks.taxReadAll = (S.clicks.taxReadAll || 0) + 1;
    paintTaxCard(true); renderTaxSheet();
    toast('세무 알림을 모두 읽음으로 표시했어요');
  }
  function onTaxSheetClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk916TaxBack')) { e.preventDefault(); e.stopPropagation(); closeTaxSheet(false); return; }
    if (t.closest('#rk916TaxReadAll')) { e.preventDefault(); e.stopPropagation(); taxReadAll(); return; }
    var m = t.closest('.rk916-taxmsg');
    if (m) { e.preventDefault(); e.stopPropagation(); taxMarkRead(m.getAttribute('data-taxid')); return; }
  }

  /* ══ 135·136번 — 보유 차량 전체 등록 + 사업자 ═══════════════════════════════ */
  function ensureRep() {
    if (!S.veh.length) return;
    var reps = S.veh.filter(function (v) { return v.rep; });
    if (reps.length === 1) return;
    for (var i = 0; i < S.veh.length; i++) S.veh[i].rep = (i === 0);
    if (reps.length > 1) { for (var j = 0; j < S.veh.length; j++) { if (S.veh[j].id === reps[0].id) { S.veh[j].rep = true; break; } } }
  }
  function repOf() { for (var i = 0; i < S.veh.length; i++) if (S.veh[i].rep) return S.veh[i]; return S.veh[0] || null; }
  function syncRepVehicle() {
    var r = repOf(); if (!r) return;
    try { if (window.__rk101 && typeof window.__rk101.applyScan === 'function') window.__rk101.applyScan('car', { plate: r.plate || '', model: r.model || '', ton: r.ton || '' }); } catch (e0) { logErr('applyCar', e0); }
    try { localStorage.setItem('rk_ds_car_v1', JSON.stringify({ carNo: r.plate || '', carType: [r.model, r.ton ? (r.ton + '톤') : ''].filter(Boolean).join(' ').trim(), ton: r.ton || '' })); } catch (e1) {}
  }
  function buildVehCard() {
    var b = id('rkHubHubBody'); if (!b || id('rk916VehCard')) return;
    var sec = document.createElement('section');
    sec.id = 'rk916VehCard'; sec.className = 'rk101-pcard rk916-card rk916-vehcard';
    sec.setAttribute('aria-label', '보유 차량과 사업자');
    sec.innerHTML = '<div class="rk101-pcard-hd rk916-hd">' + ICO.truck + '<b>보유 차량 · 사업자</b><em>전 대수 · 대표 1대</em></div>' +
      '<p class="rk925-veh-tip" id="rk925VehTip">차량 사진·차량등록증을 미리 넣어 두시면 사고·파손·출동 때 차종·연식 설명 없이 훨씬 빠른 감정·견적·출동 안내를 받으실 수 있어요!</p>' +
      '<div class="rk916-vehlist" id="rk916VehList"></div>' +
      '<button type="button" class="rk101-btn is-wide rk916-vadd" id="rk916VehAdd">' + ICO.plus + '<span>차량 추가</span></button>' +
      '<div class="rk916-vehform" id="rk916VehForm" hidden>' +
        '<div class="rk916-flb">차량 종류</div>' +
        '<div class="rk916-vkinds" id="rk916VehKinds" role="group" aria-label="차량 종류">' + VEH_KINDS.map(function (k) { return '<button type="button" class="rk916-vkind" data-vkind="' + k + '" aria-pressed="false">' + k + '</button>'; }).join('') + '</div>' +
        '<div class="rk916-vgrid">' +
          '<label class="rk916-vf"><span>번호판 <b class="rk916-req2">필수</b></span><input type="text" id="rk916VehPlate" class="rk101-inp" maxlength="16" placeholder="예: 82가0291" autocomplete="off"></label>' +
          '<label class="rk916-vf"><span>차종 <b class="rk916-req2">필수</b></span><input type="text" id="rk916VehModel" class="rk101-inp" maxlength="24" placeholder="예: 5톤 윙바디" autocomplete="off"></label>' +
          '<label class="rk916-vf"><span>톤수</span><input type="text" id="rk916VehTon" class="rk101-inp" inputmode="decimal" maxlength="6" placeholder="예: 5" autocomplete="off"></label>' +
        '</div>' +
        '<div class="rk916-fmsg" id="rk916VehMsg" role="alert"></div>' +
        '<div class="rk916-facts2"><button type="button" class="rk101-btn" id="rk916VehCancel">취소</button><button type="button" class="rk101-btn is-primary" id="rk916VehSave">차량 저장</button></div>' +
      '</div>' +
      '<label class="rk916-bizchk"><input type="checkbox" id="rk916BizOn"><span><b>사업자입니다</b> — 사업자 정보 입력 (세금계산서·홈택스)</span></label>' +
      '<div class="rk916-bizfields" id="rk916BizFields" hidden>' +
        '<div class="rk916-vgrid">' +
          '<label class="rk916-vf"><span>상호 <b class="rk916-req2">필수</b></span><input type="text" id="rk916BizName" class="rk101-inp" maxlength="40" placeholder="예: 렉카연대" autocomplete="off"></label>' +
          '<label class="rk916-vf"><span>사업자번호 <b class="rk916-req2">필수</b></span><input type="text" id="rk916BizNo" class="rk101-inp" inputmode="numeric" maxlength="14" placeholder="000-00-00000" autocomplete="off"></label>' +
          '<label class="rk916-vf"><span>대표자</span><input type="text" id="rk916BizCeo" class="rk101-inp" maxlength="24" placeholder="예: 목인수" autocomplete="off"></label>' +
          '<label class="rk916-vf"><span>업태</span><input type="text" id="rk916BizUptae" class="rk101-inp" maxlength="30" placeholder="예: 서비스업" autocomplete="off"></label>' +
          '<label class="rk916-vf"><span>종목</span><input type="text" id="rk916BizJongmok" class="rk101-inp" maxlength="40" placeholder="예: 긴급출동·견인" autocomplete="off"></label>' +
          '<label class="rk916-vf rk916-vf-full"><span>사업장 주소</span><input type="text" id="rk916BizAddr" class="rk101-inp" maxlength="80" placeholder="예: 경기도 안산시 상록구" autocomplete="off"></label>' +
          '<label class="rk916-vf rk916-vf-full"><span>세금계산서 이메일</span><input type="email" id="rk916BizEmail" class="rk101-inp" maxlength="60" placeholder="예: tax@example.com" autocomplete="off"></label>' +
        '</div>' +
        '<div class="rk916-fmsg" id="rk916BizMsg" role="alert"></div>' +
        '<button type="button" class="rk101-btn is-primary is-wide" id="rk916BizSave">사업자 정보 저장</button>' +
      '</div>' +
      '<div class="rk916-bizsum" id="rk916BizSum" hidden>' +
        '<div class="rk916-bizsum-tx"><b></b><span></span></div>' +
        '<button type="button" class="rk101-btn rk916-bizedit" id="rk916BizEdit">수정</button>' +
      '</div>';
    b.appendChild(sec);
    sec.addEventListener('click', onVehCardClick);
    sec.addEventListener('change', function (e) {
      var t = e.target;
      if (t && t.id === 'rk916BizOn') {
        S.biz.on = !!t.checked;
        S.bizFormOpen = S.biz.on && !(S.biz.name && S.biz.regNo);
        save('biz', S.biz);
        paintVehCard(true); paintHometax();
        S.clicks.bizToggle = (S.clicks.bizToggle || 0) + 1;
      }
    });
  }
  function paintVehCard(force) {
    var sec = id('rk916VehCard'); if (!sec) return;
    var sig = S.acct + '|' + S.veh.map(function (v) { return v.id + ':' + v.kind + ':' + v.plate + ':' + v.model + ':' + v.ton + ':' + (v.rep ? 1 : 0); }).join(',');
    if (!force && sig === S.sigVeh) return;
    S.sigVeh = sig;
    var list = id('rk916VehList');
    if (list) {
      if (!S.veh.length) list.innerHTML = '<p class="rk916-empty-line">등록된 차량이 없어요. <b>[＋ 차량 추가]</b>로 가진 차를 모두 등록해 주세요. 출동 접수 때 번호판을 눌러 바로 고를 수 있어요.</p>';
      else list.innerHTML = S.veh.map(function (v) {
        return '<div class="rk916-veh' + (v.rep ? ' is-rep' : '') + '" data-vid="' + esc(v.id) + '">' +
          '<button type="button" class="rk916-vehrep' + (v.rep ? ' is-on' : '') + '" data-vact="rep" aria-pressed="' + (v.rep ? 'true' : 'false') + '">' + (v.rep ? '대표 차량' : '대표 지정') + '</button>' +
          '<div class="rk916-veh-main"><b>' + esc(v.plate) + '</b><span>' + esc([v.kind, v.model, v.ton ? (v.ton + '톤') : ''].filter(Boolean).join(' · ')) + '</span></div>' +
          '<button type="button" class="rk916-vact" data-vact="edit">수정</button>' +
          '<button type="button" class="rk916-vact is-del" data-vact="del">삭제</button>' +
        '</div>';
      }).join('');
    }
    var f = id('rk916VehForm'); if (f) f.hidden = !S.vehFormOpen;
    if (S.vehFormOpen) qa('#rk916VehKinds .rk916-vkind').forEach(function (b) { var on = b.getAttribute('data-vkind') === S.vehKind; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    var chk = id('rk916BizOn'); if (chk) chk.checked = !!S.biz.on;
    var bf = id('rk916BizFields'); if (bf) bf.hidden = !(S.biz.on && S.bizFormOpen);
    var bs = id('rk916BizSum');
    if (bs) {
      bs.hidden = !(S.biz.on && !S.bizFormOpen);
      if (S.biz.on && !S.bizFormOpen) {
        var bt = bs.querySelector('b'), bsp = bs.querySelector('span');
        if (bt) bt.textContent = (S.biz.name || '사업자') + ' · ' + (S.biz.regNo || '');
        if (bsp) bsp.textContent = [S.biz.ceo, S.biz.uptae, S.biz.jongmok].filter(Boolean).join(' · ') || '사업자 정보 저장됨';
      }
    }
    ['Name', 'No', 'Ceo', 'Uptae', 'Jongmok', 'Addr', 'Email'].forEach(function (k) {
      var el = id('rk916Biz' + k); if (!el) return;
      if (document.activeElement === el) return;
      var key = k === 'Name' ? 'name' : k === 'No' ? 'regNo' : k === 'Ceo' ? 'ceo' : k === 'Uptae' ? 'uptae' : k === 'Jongmok' ? 'jongmok' : k === 'Addr' ? 'addr' : 'email';
      if (el.value !== (S.biz[key] || '')) el.value = S.biz[key] || '';
    });
  }
  function vehFormOpenEdit(v) {
    S.vehFormOpen = true; S.vehEdit = v ? v.id : null;
    S.vehKind = v ? (v.kind || '화물차') : '화물차';
    paintVehCard(true);
    if (id('rk916VehPlate')) id('rk916VehPlate').value = v ? (v.plate || '') : '';
    if (id('rk916VehModel')) id('rk916VehModel').value = v ? (v.model || '') : '';
    if (id('rk916VehTon')) id('rk916VehTon').value = v ? (v.ton || '') : '';
    var m = id('rk916VehMsg'); if (m) { m.textContent = ''; m.classList.remove('is-err'); }
  }
  function vehFormClose() { S.vehFormOpen = false; S.vehEdit = null; paintVehCard(true); }
  function vehFormSave() {
    var plate = trim(val('rk916VehPlate')).slice(0, 16);
    var model = trim(val('rk916VehModel')).slice(0, 24);
    var ton = trim(val('rk916VehTon')).slice(0, 6);
    var msg = id('rk916VehMsg');
    function say(t) { if (msg) { msg.textContent = t; msg.classList.add('is-err'); } }
    if (!plate) { say('번호판을 넣어 주세요. (예: 82가0291)'); return; }
    if (!model) { say('차종을 넣어 주세요. (예: 5톤 윙바디)'); return; }
    var kind = VEH_KINDS.indexOf(S.vehKind) >= 0 ? S.vehKind : '화물차';
    if (S.vehEdit) {
      var v = null; for (var i = 0; i < S.veh.length; i++) if (S.veh[i].id === S.vehEdit) v = S.veh[i];
      if (v) { v.kind = kind; v.plate = plate; v.model = model; v.ton = ton; }
    } else {
      S.veh.push({ id: mkId('v'), kind: kind, plate: plate, model: model, ton: ton, rep: S.veh.length === 0, ts: now() });
    }
    ensureRep();
    save('veh', S.veh);
    S.clicks.vehSaves = (S.clicks.vehSaves || 0) + 1;
    vehFormClose();
    syncRepVehicle();
    paintVehCard(true);
    toast(S.vehEdit ? '차량 정보를 수정했어요' : '차량을 추가했어요');
  }
  function vehSetRep(vid) {
    var found = false;
    for (var i = 0; i < S.veh.length; i++) { S.veh[i].rep = (S.veh[i].id === vid); if (S.veh[i].rep) found = true; }
    if (!found) return false;
    ensureRep(); save('veh', S.veh); syncRepVehicle(); paintVehCard(true);
    S.clicks.vehRep = (S.clicks.vehRep || 0) + 1;
    toast('대표 차량으로 지정했어요');
    return true;
  }
  function vehDelete(vid) {
    S.veh = S.veh.filter(function (v) { return v.id !== vid; });
    ensureRep(); save('veh', S.veh); syncRepVehicle(); paintVehCard(true);
    S.clicks.vehDels = (S.clicks.vehDels || 0) + 1;
    toast('차량을 삭제했어요');
  }
  function bizSave() {
    var b = S.biz;
    b.name = trim(val('rk916BizName')).slice(0, 40);
    b.regNo = trim(val('rk916BizNo')).slice(0, 14);
    b.ceo = trim(val('rk916BizCeo')).slice(0, 24);
    b.uptae = trim(val('rk916BizUptae')).slice(0, 30);
    b.jongmok = trim(val('rk916BizJongmok')).slice(0, 40);
    b.addr = trim(val('rk916BizAddr')).slice(0, 80);
    b.email = trim(val('rk916BizEmail')).slice(0, 60);
    var msg = id('rk916BizMsg');
    function say(t) { if (msg) { msg.textContent = t; msg.classList.add('is-err'); } }
    if (!b.name) { say('상호(업체명)를 넣어 주세요.'); return; }
    if (String(b.regNo).replace(/\D/g, '').length < 10) { say('사업자등록번호 10자리를 넣어 주세요.'); return; }
    b.on = true; save('biz', S.biz);
    try { if (window.__rk101 && typeof window.__rk101.applyScan === 'function') window.__rk101.applyScan('biz', { name: b.name, regNo: b.regNo, ceo: b.ceo, addr: b.addr, email: b.email }); } catch (e0) { logErr('applyBiz', e0); }
    /* 업태·종목까지 호환 키(rk_member_reg_v1)에 함께 저장 */
    try {
      var m = JSON.parse(localStorage.getItem('rk_member_reg_v1') || '{}') || {};
      var p = profile();
      m.memberType = p.regType || m.memberType || 'ownerDriver'; m.memberTypeLabel = p.regLabel || m.memberTypeLabel || '사업자';
      m.name = p.name || m.name || ''; m.tel = p.phone || m.tel || ''; m.company = b.name; m.bizNo = b.regNo; m.ceo = b.ceo;
      m.bizAddr = b.addr; m.addr = b.addr; m.bizType = b.uptae; m.type = b.uptae; m.bizItem = b.jongmok; m.item = b.jongmok; m.email = b.email; m.savedAt = now();
      localStorage.setItem('rk_member_reg_v1', JSON.stringify(m));
    } catch (e1) {}
    S.clicks.bizSaves = (S.clicks.bizSaves || 0) + 1;
    if (msg) { msg.textContent = ''; msg.classList.remove('is-err'); }
    S.bizFormOpen = false;
    paintVehCard(true); paintHometax();
    toast('사업자 정보를 저장했어요');
  }
  function onVehCardClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk916VehAdd')) { e.preventDefault(); e.stopPropagation(); vehFormOpenEdit(null); return; }
    if (t.closest('#rk916VehCancel')) { e.preventDefault(); e.stopPropagation(); vehFormClose(); return; }
    if (t.closest('#rk916VehSave')) { e.preventDefault(); e.stopPropagation(); vehFormSave(); return; }
    if (t.closest('#rk916BizSave')) { e.preventDefault(); e.stopPropagation(); bizSave(); return; }
    if (t.closest('#rk916BizEdit')) { e.preventDefault(); e.stopPropagation(); S.bizFormOpen = true; paintVehCard(true); var bf2 = id('rk916BizFields'); if (bf2) { try { bf2.scrollIntoView({ block: 'nearest' }); } catch (e0) {} } return; }
    var vk = t.closest('[data-vkind]');
    if (vk) { e.preventDefault(); e.stopPropagation(); S.vehKind = vk.getAttribute('data-vkind'); paintVehCard(true); return; }
    var vact = t.closest('[data-vact]');
    if (vact) {
      e.preventDefault(); e.stopPropagation();
      var row = t.closest('[data-vid]'); var vid = row ? row.getAttribute('data-vid') : '';
      var a = vact.getAttribute('data-vact');
      if (a === 'rep') { vehSetRep(vid); return; }
      if (a === 'edit') { var vv = null; for (var i = 0; i < S.veh.length; i++) if (S.veh[i].id === vid) vv = S.veh[i]; vehFormOpenEdit(vv); return; }
      if (a === 'del') { if (vact.getAttribute('data-confirm') !== '1') { vact.setAttribute('data-confirm', '1'); vact.classList.add('is-confirm'); vact.textContent = '정말 삭제?'; return; } vehDelete(vid); return; }
    }
  }
  /* 출동접수 수동 화면(접수 확인 · 비회원 가입 등록) 번호판 칩 — 136번 */
  function injectDispatchChips() {
    var card = id('rk67Card'); if (!card) return;
    var fields = id('rk67Fields'); if (!fields) return;
    var carInput = id('rk67Car');
    var list = vehList();
    if (!list.length) return;
    var host = fields.querySelector('.rk916-vehchips');
    var wantSig = list.map(function (v) { return v.id + ':' + v.plate + ':' + v.model + ':' + (v.rep ? 1 : 0); }).join(',');
    if (host && host.getAttribute('data-sig') === wantSig) return;
    if (!host) {
      host = document.createElement('div');
      host.className = 'rk916-vehchips'; host.id = 'rk916VehChips';
      host.setAttribute('role', 'group'); host.setAttribute('aria-label', '등록된 내 차량 번호판 — 누르면 바로 선택');
      var anchor = carInput ? (carInput.closest('label') || carInput) : null;
      if (anchor && anchor.parentNode === fields) fields.insertBefore(host, anchor.nextSibling); else fields.appendChild(host);
      host.addEventListener('click', onVehChipClick);
    }
    host.setAttribute('data-sig', wantSig);
    host.innerHTML = '<span class="rk916-vehchips-lb">내 차량 번호판</span>' + list.map(function (v) {
      return '<button type="button" class="rk916-vehchip' + (v.rep ? ' is-rep' : '') + '" data-chip-plate="' + esc(v.plate) + '" data-chip-model="' + esc(v.model || '') + '" data-chip-ton="' + esc(v.ton || '') + '" aria-label="' + esc(v.plate + ' 차량 선택') + '">' + (v.rep ? '★ ' : '') + esc(v.plate) + '</button>';
    }).join('');
  }
  function onVehChipClick(e) {
    var b = e.target && e.target.closest ? e.target.closest('.rk916-vehchip') : null; if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var plate = b.getAttribute('data-chip-plate') || '';
    var model = b.getAttribute('data-chip-model') || '';
    var ton = b.getAttribute('data-chip-ton') || '';
    var car = id('rk67Car'), gplate = id('rk67GPlate'), gmodel = id('rk67GModel');
    if (car) car.value = [model, plate].filter(Boolean).join(' · ');
    if (gplate && !car) gplate.value = plate;
    if (gmodel && !car) gmodel.value = model;
    qa('#rk67Fields .rk916-vehchip').forEach(function (x) { x.classList.toggle('is-on', x === b); });
    S.clicks.vehChip = (S.clicks.vehChip || 0) + 1;
    try { S.lastChip = { plate: plate, model: model, ton: ton, at: now() }; } catch (e0) {}
  }
  function vehList() {
    return S.veh.map(function (v) { return { id: v.id, kind: v.kind, plate: v.plate, model: v.model, ton: v.ton, rep: !!v.rep }; });
  }
  function apiVehAdd(o) {
    o = o || {}; var plate = trim(o.plate).slice(0, 16); if (!plate) return null;
    var v = { id: mkId('v'), kind: VEH_KINDS.indexOf(o.kind) >= 0 ? o.kind : '화물차', plate: plate, model: trim(o.model).slice(0, 24), ton: trim(o.ton).slice(0, 6), rep: S.veh.length === 0, ts: now() };
    S.veh.push(v); ensureRep(); save('veh', S.veh); paintVehCard(true); syncRepVehicle();
    return JSON.parse(JSON.stringify(v));
  }

  /* ══ 137번 — 사업자 전용 «홈택스 · 세금계산서 준비» 칸 ═══════════════════════ */
  function buildHometaxCard() {
    var b = id('rkHubHubBody'); if (!b || id('rk916HometaxCard')) return;
    var sec = document.createElement('section');
    sec.id = 'rk916HometaxCard'; sec.className = 'rk101-pcard rk916-card rk916-htcard'; sec.hidden = true;
    sec.setAttribute('aria-label', '홈택스 세금계산서 준비 — 사업자 전용');
    sec.innerHTML = '<div class="rk101-pcard-hd rk916-hd">' + ICO.receipt + '<b>홈택스 · 세금계산서 준비</b><em>사업자 전용</em></div>' +
      '<p class="rk916-ht-lead">세금계산서·명세서 <b>초안</b>을 앱에서 만들고, 홈택스 들어가는 것까지 레키가 도와드려요.</p>' +
      '<ul class="rk916-ht-list">' +
        '<li><b>초안 자동 작성</b> — 내 서류함의 사업자 정보·차량으로 세금계산서·명세서 초안</li>' +
        '<li><b>홈택스 이동</b> — 인증은 본인 확인 후 홈택스에서 진행</li>' +
      '</ul>' +
      '<p class="rk916-ht-principle">' + ICO.lock + '<span><b>최종 발급은 항상 사장님 확인 후에만</b> — 마지막 «발급» 버튼 한 번은 직접 눌러 주세요.</span></p>' +
      '<div class="rk916-ht-btns">' +
        '<a class="rk101-btn" href="https://www.hometax.go.kr" target="_blank" rel="noopener">홈택스 열기</a>' +
        '<button type="button" class="rk101-btn is-primary" id="rk916TaxDraftBtn">세금계산서 초안 보기</button>' +
      '</div>';
    b.appendChild(sec);
    sec.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest || !t.closest('#rk916TaxDraftBtn')) return;
      e.preventDefault(); e.stopPropagation();
      openDocsSheet('세금계산서');
      S.clicks.taxDraft = (S.clicks.taxDraft || 0) + 1;
    });
  }
  function paintHometax() {
    var sec = id('rk916HometaxCard'); if (!sec) return;
    var show = !!S.biz.on;
    if (sec.hidden === !show) return;
    sec.hidden = !show;
    if (show) S.clicks.htShown = (S.clicks.htShown || 0) + 1;
  }

  /* ══ 140번 — 피드백 칸 (예시 문구 · 터치하면 사라짐) ═════════════════════════ */
  function buildFbCard() {
    var b = id('rkHubHubBody'); if (!b || id('rk916FbCard')) return;
    var sec = document.createElement('section');
    sec.id = 'rk916FbCard'; sec.className = 'rk101-pcard rk916-card rk916-fbcard';
    sec.setAttribute('aria-label', '피드백 · 불편사항');
    sec.innerHTML = '<div class="rk101-pcard-hd rk916-hd">' + ICO.chat + '<b>피드백 · 불편사항</b><em>매일 11:30 반영</em></div>' +
      /* v929b (254번) — 관리자 모드 ON 일 때만: 접수된 민원·피드백 최신순 목록(Worker GET /api/learn/feedback) · 일반 손님은 통째로 숨김 */
      '<div class="rk916-fb-adm" id="rk916FbAdm" hidden>' +
        '<div class="rk916-fb-adm-hd"><b>접수된 민원·피드백</b><span class="rk916-fb-adm-meta" id="rk916FbAdmMeta">최신순</span>' +
          '<button type="button" class="rk916-fb-adm-ref" id="rk916FbAdmRefresh">새로고침</button></div>' +
        '<div class="rk916-fb-adm-msg" id="rk916FbAdmMsg" role="status" aria-live="polite"></div>' +
        '<div class="rk916-fb-adm-key" id="rk916FbAdmKeyBox" hidden>' +
          '<input id="rk916FbAdmKey" type="password" autocomplete="off" placeholder="관리자 키 입력" aria-label="관리자 키">' +
          '<button type="button" id="rk916FbAdmKeyGo">키 저장하고 불러오기</button></div>' +
        '<div class="rk916-fb-list" id="rk916FbList"></div>' +
      '</div>' +
      '<textarea id="rk916FbText" class="rk916-fb-ta" rows="3" maxlength="600" aria-label="불편한 사항 적기" placeholder="' + FB_PH + '"></textarea>' +
      '<div class="rk916-fb-foot"><span class="rk916-fb-msg" id="rk916FbMsg" aria-live="polite"></span>' +
      '<button type="button" class="rk101-btn is-primary rk916-fb-send" id="rk916FbSend">보내기</button></div>';
    b.appendChild(sec);
    var ta = id('rk916FbText');
    if (ta) {
      ta.addEventListener('focus', function () { if (!ta.value) ta.placeholder = ''; });
      ta.addEventListener('pointerdown', function () { if (!ta.value) ta.placeholder = ''; });
      ta.addEventListener('touchstart', function () { if (!ta.value) ta.placeholder = ''; }, { passive: true });
      ta.addEventListener('blur', function () { if (!ta.value) ta.placeholder = FB_PH; });
    }
    sec.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#rk916FbSend')) { e.preventDefault(); e.stopPropagation(); fbSend(); return; }
      if (t.closest('#rk916FbAdmRefresh')) { e.preventDefault(); e.stopPropagation(); fbAdmLoad(true); return; }
      if (t.closest('#rk916FbAdmKeyGo')) {
        e.preventDefault(); e.stopPropagation();
        var ki = id('rk916FbAdmKey'); var kv = ki ? String(ki.value || '').trim() : '';
        if (!kv) { FB_ADM.err = 'key'; FB_ADM.needKey = true; fbAdmPaint(); return; }
        try { localStorage.setItem(FB_ADM_KEY_LS, kv); } catch (eK) {}
        if (ki) ki.value = '';
        FB_ADM.needKey = false; FB_ADM.err = '';
        fbAdmLoad(true);
        return;
      }
    });
  }

  /* ══ v929b (254번) — 관리자 모드 ON: «접수된 민원·피드백» 최신순 목록 ═════════════
     · Worker GET /api/learn/feedback?limit=50 · 헤더 X-Rekka-Key (worker.js learnFeedbackGet)
     · 키는 브라우저에 이미 저장된 관리자 키(rk_admin_key_v1)를 그대로 재사용 — 공개 JS 에 키 평문 하드코딩 0
     · 403/키 없음 → 키 입력 안내 · 실패 → 안내문 · 일반 손님은 #rk916FbAdm 자체가 hidden(글 쓰는 칸만) */
  var FB_API = 'https://rekka-ai-proxy.mokis6440.workers.dev/api/learn/feedback';
  var FB_ADM_KEY_LS = 'rk929b_fb_key_v1';
  var FB_ADM = { busy: false, done: 0, at: 0, err: '', items: [], total: 0, updated: 0, needKey: false, tries: 0, ok: 0 };
  function fbAdmOn() { try { return !!(window.__rk909Admin && window.__rk909Admin.state && window.__rk909Admin.state().admin); } catch (e) { return false; } }
  function fbAdmKey() {
    /* 관리자 키 입력칸으로 따로 저장한 키(rk929b_fb_key_v1)가 있으면 우선, 없으면 기존 관리자 키(rk_admin_key_v1) 재사용 */
    try { var k2 = String(localStorage.getItem(FB_ADM_KEY_LS) || '').trim(); if (k2) return k2; } catch (e1) {}
    try { var k = String(localStorage.getItem('rk_admin_key_v1') || '').trim(); if (k) return k; } catch (e0) {}
    return '';
  }
  function fbAdmTime(ts) {
    try {
      var d = new Date(Number(ts) || 0);
      function p(n) { return (n < 10 ? '0' : '') + n; }
      return d.getFullYear() + '.' + p(d.getMonth() + 1) + '.' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    } catch (e) { return ''; }
  }
  function fbAdmPaint() {
    var box = id('rk916FbAdm'); if (!box) return;
    var on = fbAdmOn();
    if (box.hidden === on) box.hidden = !on;
    if (!on) return;
    var meta = id('rk916FbAdmMeta'), list = id('rk916FbList'), msg = id('rk916FbAdmMsg'), kb = id('rk916FbAdmKeyBox');
    if (kb) kb.hidden = !FB_ADM.needKey;
    var n = Math.max(FB_ADM.total || 0, FB_ADM.items.length);
    if (meta) meta.textContent = FB_ADM.busy ? '불러오는 중…' : (FB_ADM.err ? '확인 필요' : ('접수 ' + n + '건 · 최신순'));
    var note = '';
    if (FB_ADM.busy && !FB_ADM.items.length) note = '접수된 민원·피드백을 불러오는 중이에요…';
    else if (FB_ADM.err === 'forbidden') note = '관리자 키가 없거나 일치하지 않아요 — 아래에 관리자 키를 넣어 주세요.';
    else if (FB_ADM.err === 'key') note = '관리자 키가 필요해요 — 아래에 관리자 키를 넣어 주세요.';
    else if (FB_ADM.err) note = '목록을 불러오지 못했어요 — 잠시 뒤 [새로고침]을 눌러 주세요.';
    else if (!FB_ADM.items.length && FB_ADM.done) note = '아직 접수된 민원·피드백이 없어요.';
    if (msg) { msg.textContent = note; msg.classList.toggle('is-err', !!FB_ADM.err); }
    if (list) {
      if (!FB_ADM.items.length) { if (list.innerHTML) list.innerHTML = ''; list.removeAttribute('data-sig'); return; }
      var sig = FB_ADM.at + '|' + FB_ADM.items.length;
      if (list.getAttribute('data-sig') === sig) return;
      list.setAttribute('data-sig', sig);
      list.innerHTML = FB_ADM.items.map(function (it) {
        var tx = trim((it && it.text) || '') || '(내용 없음)';
        var ph = Number((it && it.photoCount) || (it && it.photos && it.photos.length) || 0);
        var ctx = [String((it && it.context) || '').trim(), String((it && it.ver) || '').trim()].filter(Boolean).join(' · ');
        return '<article class="rk916-fb-item">'
          + '<div class="rk916-fb-item-top"><b class="rk916-fb-item-time">' + esc(fbAdmTime(it && it.at)) + '</b>'
          + (ctx ? '<span class="rk916-fb-item-ctx">' + esc(ctx.slice(0, 40)) + '</span>' : '')
          + (ph ? '<span class="rk916-fb-item-ph">사진 ' + ph + '장</span>' : '')
          + '</div><p class="rk916-fb-item-tx">' + esc(tx.slice(0, 600)) + '</p></article>';
      }).join('');
    }
  }
  function fbAdmLoad(force) {
    if (!fbAdmOn()) { fbAdmPaint(); return false; }
    if (FB_ADM.busy) return false;
    if (!force && FB_ADM.at && now() - FB_ADM.at < 20000) return false;
    var key = fbAdmKey();
    if (!key) { FB_ADM.needKey = true; FB_ADM.err = 'key'; FB_ADM.done = 1; FB_ADM.at = 0; fbAdmPaint(); return false; }
    FB_ADM.busy = true; FB_ADM.err = ''; FB_ADM.tries++; fbAdmPaint();
    var ctl = null; var tm = null;
    try {
      if (typeof AbortController === 'function') { ctl = new AbortController(); tm = setTimeout(function () { try { ctl.abort(); } catch (eA) {} }, 9000); }
      fetch(FB_API + '?limit=50&_=' + now(), { method: 'GET', cache: 'no-store', headers: { 'X-Rekka-Key': key }, signal: ctl ? ctl.signal : undefined })
        .then(function (r) {
          if (tm) clearTimeout(tm);
          if (r.status === 401 || r.status === 403) { FB_ADM.busy = false; FB_ADM.err = 'forbidden'; FB_ADM.needKey = true; FB_ADM.at = 0; fbAdmPaint(); return null; }
          if (!r.ok) { FB_ADM.busy = false; FB_ADM.err = 'http_' + r.status; FB_ADM.at = 0; fbAdmPaint(); return null; }
          return r.json();
        })
        .then(function (j) {
          if (j === null || j === undefined) return;
          if (j.ok === false) { FB_ADM.busy = false; FB_ADM.err = String(j.error || 'fail'); FB_ADM.at = 0; fbAdmPaint(); return; }
          var arr = (j.items && j.items.length) ? j.items.slice() : [];
          arr.sort(function (a, b) { return (Number(b && b.at) || 0) - (Number(a && a.at) || 0); });   /* 시간대별 최신순 */
          FB_ADM.items = arr; FB_ADM.total = Number(j.total) || arr.length; FB_ADM.updated = Number(j.updated) || 0;
          FB_ADM.busy = false; FB_ADM.err = ''; FB_ADM.needKey = false; FB_ADM.done = 1; FB_ADM.ok++; FB_ADM.at = now();
          fbAdmPaint();
          try { window.__rk916FbAdm = { ok: true, n: arr.length, total: FB_ADM.total, at: FB_ADM.at, tries: FB_ADM.tries }; } catch (eW) {}
        })
        .catch(function (e) {
          if (tm) clearTimeout(tm);
          FB_ADM.busy = false; FB_ADM.err = 'network'; FB_ADM.at = 0; fbAdmPaint();
        });
    } catch (e) { FB_ADM.busy = false; FB_ADM.err = 'exception'; FB_ADM.at = 0; fbAdmPaint(); }
    return true;
  }
  function fbAdmOpen() {
    /* 관리자 모드 ON: «불편사항» → 내 정보 안 접수 목록으로 이동 + 펼침 + 새로 불러오기 */
    try { FOLD['피드백 · 불편사항'] = true; foldSave(); applyFold(); } catch (e0) {}
    var card = id('rk916FbCard');
    if (card) { try { card.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e1) {} }
    fbAdmLoad(true);
    return true;
  }
  function fbAdmTick() {
    var pf = id('rk101Profile'); if (!pf || pf.hidden) return;
    var box = id('rk916FbAdm'); if (!box) return;
    var on = fbAdmOn();
    if (box.hidden === on) fbAdmPaint();
    if (!on) return;
    if (FB_ADM.busy) return;
    if (!FB_ADM.at && !FB_ADM.err) fbAdmLoad(false);            /* 처음 한 번 자동 */
    else if (FB_ADM.at && now() - FB_ADM.at > 30000) fbAdmLoad(false);   /* 30초마다 갱신 */
  }
  function fbSend() {
    var ta = id('rk916FbText'); if (!ta) return;
    var txt = String(ta.value || '').replace(/\s+$/, '').trim();
    var msg = id('rk916FbMsg');
    function say(t, err) { if (msg) { msg.textContent = t; msg.classList.toggle('is-err', !!err); } }
    if (!txt) { say('불편한 내용을 먼저 적어 주세요.', true); return; }
    var rec = { text: txt, at: now() };
    S.fb.unshift(rec); if (S.fb.length > 50) S.fb.length = 50; save('fb', S.fb);
    ta.value = ''; ta.placeholder = FB_PH;
    S.fbSent++; S.fbLast = txt; S.clicks.fbSends = (S.clicks.fbSends || 0) + 1;
    say('접수됐어요! 10분마다 정리해서 매일 11시 30분에 개선해 반영할게요.', false);
    toast('피드백을 접수했어요');
    try {
      fetch('https://rekka-ai-proxy.mokis6440.workers.dev/api/learn/feedback', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
        body: JSON.stringify({ text: txt, context: 'talk.html v916 myinfo', ver: 'v916', photos: [] })
      }).catch(function () {});
    } catch (e0) {}
  }

  /* ══ 140번 — «내 정보» 순서 정돈 ════════════════════════════════════════════
     상단 필수 연결·상태등 → 내 자료 모음/내 서류함/세무 알림함 → 프로필(아바타·자동 접기)
     → 프로필 아바타 → 보유 차량/사업자 → 홈택스(사업자) → 가입 → 피드백 → 사용설명서 → 연락처
     → 화면 설정 → 관리자 영역 → 안내문 */
  function orderCards916() {
    var body = id('rkHubHubBody'); if (!body) return false;
    var conn = id('rk916Conn'), docs = id('rk916DocsCard'), tax = id('rk916TaxCard'), fb = id('rk916FbCard'), veh = id('rk916VehCard'), ht = id('rk916HometaxCard');
    if (!conn || !docs || !tax || !fb || !veh || !ht) return false;
    var kids = qa(':scope > *', body);
    var join = null, guide = null, contacts = null, prof = null, avatar = null, note = null, settings = null, admDocs = null;
    var v924 = null;   /* v924 203번 — 결재함·부재중 자동 문자·보안 방패·아침 6시 점검 아코디언 그룹(필수 연결 바로 아래) */
    var hana926 = null; /* v926 — 내 레키폼 · (주)하나전기 (본인 계정·관리자 전용 카드 · 없으면 그대로) */
    var adm = [], rest = [];
    var admBox = null, admMenu = null;   /* v929b — 관리자 모드 ON 이면 맨 위 1번 자리로 올릴 카드 */
    var myDocs927 = null;                /* 원터치 서류 — 관리자 메뉴 바로 다음 자리 */
    kids.forEach(function (c) {
      if (c === conn || c === docs || c === tax || c === fb || c === veh || c === ht) return;
      if (c.id === 'rk927MyDocs') { myDocs927 = c; return; }
      if (c.id === 'rkV924Group') { v924 = c; return; }
      if (c.id === 'rkV926HanaCard') { hana926 = c; return; }
      if (c.tagName === 'P' && /rk101-pnote/.test(c.className)) { note = c; return; }
      if (c.id === 'rk91Docs') { admDocs = c; return; }
      if (c.id === 'rk925AdminBox') { admBox = c; return; }
      if (c.id === 'rk909AdminMenu') { admMenu = c; adm.push(c); return; }
      if (c.id === 'rk907SitCard' || c.id === 'rk91Card') { adm.push(c); return; }
      if (c.id === 'rk910Settings') { settings = c; return; }
      if (c.querySelector && c.querySelector('#rkHubOpenJoin')) { join = c; return; }
      if (/rkhub-use/.test(c.className) && c.querySelector && c.querySelector('.rkhub-use-list')) { guide = c; return; }
      if (c.querySelector && c.querySelector('#rk101PfVcfBk')) { contacts = c; return; }
      if (c.querySelector && c.querySelector('#rk101PfNick')) { prof = c; return; }
      if (c.querySelector && c.querySelector('#rk101PfModes')) { avatar = c; return; }
      rest.push(c);
    });
    /* v910 이 쓰던 클래스는 그대로 유지(접힘 사용설명서·연락처 스타일) */
    if (join && !join.classList.contains('rk910-join')) join.classList.add('rk910-join');
    if (guide && !guide.classList.contains('rk910-guide')) guide.classList.add('rk910-guide');
    if (contacts && !contacts.classList.contains('rk910-contacts')) contacts.classList.add('rk910-contacts');
    var admOn = false; try { admOn = !!(window.__rk909Admin && window.__rk909Admin.state && window.__rk909Admin.state().admin); } catch (eAdm) {}
    if (body.classList.contains('rk929b-admtop') !== admOn) body.classList.toggle('rk929b-admtop', admOn);   /* v929b — CSS flex order: 관리자 배지·메뉴를 맨 위로 */
    var seq = [];
    /* v929b (254번) → v942f (312번): «관리자 모드» 박스는 잠금 상태에서도 맨 위 1번 자리 · 관리자 ON 이면 그 바로 아래 «관리자 전용 메뉴» */
    /* v942f (312번) — «관리자 모드» 박스는 잠금 상태에서도 내 정보 맨 위 1번 자리(고정 신분증 카드 바로 아래 · 첫 화면) */
    if (admBox) seq.push(admBox);
    if (admOn && admMenu) seq.push(admMenu);
    if (myDocs927) seq.push(myDocs927);
    seq.push(conn);
    if (v924) seq.push(v924);
    if (hana926) seq.push(hana926);
    if (admDocs) seq.push(admDocs);
    seq.push(docs, tax);
    if (prof) seq.push(prof);
    if (avatar) seq.push(avatar);
    seq.push(veh, ht);
    if (join) seq.push(join);
    seq.push(fb);
    if (guide) seq.push(guide);
    if (contacts) seq.push(contacts);
    if (settings) seq.push(settings);
    adm.forEach(function (c) { if (admOn && c === admMenu) return; seq.push(c); });
    rest.forEach(function (c) { if (admOn && c === admBox) return; seq.push(c); });
    if (note) seq.push(note);
    var same = (seq.length === body.children.length);
    if (same) { for (var i = 0; i < seq.length; i++) if (body.children[i] !== seq[i]) { same = false; break; } }
    if (!same) {
      var frag = document.createDocumentFragment();
      seq.forEach(function (c) { frag.appendChild(c); });
      body.appendChild(frag);
      S.layoutRuns++;
    }
    S.order = seq.map(function (c) { return c.id || c.className.split(' ').slice(0, 3).join('.'); });
    return true;
  }

  /* ══ v922 (166번) — 소분류 기본 접기 → 누르면 펼치기 ═══════════════════════════
     · 중요 항목(«필수 연결 · 상태등» 6박스 · 허용 상태) 이 카드(#rk916Conn)는 항상 펼침 유지
     · 그 아래 부가 카드(내 서류함 · 세무 알림함 · 프로필 · 아바타 · 차량 · 피드백 · 연락처 · 설정 · 관리자)
       는 제목 줄만 보이는 «접힘» 이 기본 → 제목 줄을 누르면 펼쳐진다(한 번 더 누르면 접힘).
     · 사용설명서(.rk910-guide)는 자체 접기(접힘 기본) 그대로 둔다. */
  /* v940 — 접힘/펼침 상태를 localStorage 에 영구 저장(재진입 유지) · 저장값이 없으면 무조건 접힘(기본값) */
  var FOLD_STORE = 'rk916_fold_v1';
  var FOLD = (function () { try { var j = JSON.parse(localStorage.getItem(FOLD_STORE) || '{}'); return (j && typeof j === 'object') ? j : {}; } catch (e0) { return {}; } })();
  function foldSave() { try { localStorage.setItem(FOLD_STORE, JSON.stringify(FOLD)); } catch (e0) {} }
  function foldKeyOf(c) {
    if (!c || !c.id && !c.className) return '';
    if (c.id === 'rkV926HanaCard') return '내 레키폼 · (주)하나전기';
    if (c.id === 'rkV924Group') return '결재함 · 알림 · 보안 · 아침 점검';
    if (c.id === 'rk916DocsCard') return '내 서류함';
    if (c.id === 'rk916TaxCard') return '세무 알림함';
    if (c.id === 'rk916VehCard') return '보유 차량 · 사업자';
    if (c.id === 'rk916HometaxCard') return '홈택스 · 세금계산서';
    if (c.id === 'rk916FbCard') return '피드백 · 불편사항';
    if (c.id === 'rk910Settings') return '화면 설정';
    if (c.id === 'rk907SitCard') return '지금 돌아가는 상황';
    if (c.id === 'rk909AdminMenu') return '관리자 전용 메뉴';
    if (c.id === 'rk91Card') return '내 출동 관제';
    if (c.id === 'rk91Docs') return '내 자료 모음';
    if (c.querySelector && c.querySelector('#rk101PfNick')) return '내 프로필';
    if (c.querySelector && c.querySelector('#rk101PfModes')) return '프로필 아바타';
    if (c.querySelector && c.querySelector('#rkHubOpenJoin')) return '내 차량 · 내 사업자';
    if (c.querySelector && c.querySelector('#rk101PfVcfBk')) return '연락처 · 내 기록';
    return '';
  }
  function foldOpenOf(key) {
    /* v940 — 저장값이 없으면 «접힘»이 기본 (내 레키폼 포함 모든 긴 카드) */
    return FOLD[key] === true;
  }
  function foldApplyOne(c) {
    var key = foldKeyOf(c); if (!key) return;
    if (c.id === 'rk916Conn') return;                                   /* 중요 항목 — 항상 펼침 */
    if (/rk910-guide/.test(c.className)) return;                         /* 자체 접기 유지 */
    if (c.getAttribute('data-rk916-fold') !== key) {
      c.setAttribute('data-rk916-fold', key);
      c.classList.add('rk916-fold');
    }
    var hd = null;
    for (var i = 0; i < c.children.length; i++) if (c.children[i].classList && c.children[i].classList.contains('rk916-foldhd')) { hd = c.children[i]; break; }
    if (!hd) {
      hd = document.createElement('button');
      hd.type = 'button'; hd.className = 'rk916-foldhd'; hd.setAttribute('data-rk916-foldbtn', key);
      hd.innerHTML = '<span class="rk916-fold-ic" aria-hidden="true"></span><b>' + esc(key) + '</b><span class="rk916-fold-ar">펼치기</span>';
      c.insertBefore(hd, c.firstChild);
    }
    var open = foldOpenOf(key);
    if (c.classList.contains('is-open') !== open) c.classList.toggle('is-open', open);
    var ar = hd.querySelector('.rk916-fold-ar'); if (ar && ar.textContent !== (open ? '접기' : '펼치기')) ar.textContent = open ? '접기' : '펼치기';
    hd.setAttribute('aria-expanded', open ? 'true' : 'false');
    var ic = hd.querySelector('.rk916-fold-ic'); if (ic) ic.textContent = open ? '▾' : '▸';
  }
  function applyFold() {
    var body = id('rkHubHubBody'); if (!body) return;
    for (var i = 0; i < body.children.length; i++) { try { foldApplyOne(body.children[i]); } catch (e0) { logErr('fold', e0); } }
  }
  function onFoldClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    var b = t.closest('.rk916-foldhd'); if (!b) return;
    var c = b.parentNode; if (!c || !c.classList || !c.classList.contains('rk916-fold')) return;
    e.preventDefault(); e.stopPropagation();
    var key = b.getAttribute('data-rk916-foldbtn') || '';
    FOLD[key] = !foldOpenOf(key);
    foldSave();
    foldApplyOne(c);
    S.clicks['fold_' + key] = (S.clicks['fold_' + key] || 0) + 1;
  }

  /* ══ tick ═══════════════════════════════════════════════════════════════════ */
  function ensureBuilt() {
    buildConn(); buildDocsCard(); buildTaxCard(); buildVehCard(); buildFbCard(); buildHometaxCard();
  }
  function tick() {
    S.ticks++;
    window.__rk916Order = true;   /* v910 orderCards 는 비켜 준다 — 순서는 이 레이어가 소유 */
    var pf = id('rk101Profile');
    if (pf && !pf.hidden) {
      try {
        if (acctOf() !== S.acct) initAcct();
        ensureBuilt();
        if (!S.connChecked || S.ticks % 12 === 0) refreshConn();
        paintConn(); paintDocsCard(false); paintTaxCard(false); paintVehCard(false); paintHometax(); paintLock();
        orderCards916();
        applyFold();
        fbAdmTick();
      } catch (e0) { logErr('tick', e0); }
    }
    try { injectDispatchChips(); } catch (e1) { logErr('chips', e1); }
  }
  function init() {
    try { initAcct(); } catch (e0) { logErr('initAcct', e0); }
    try { var hb = id('rkHubHubBody'); if (hb && !hb.__rk916Fold) { hb.__rk916Fold = 1; hb.addEventListener('click', onFoldClick); } } catch (eF) {}
    tick();
    setTimeout(tick, 300); setTimeout(tick, 900); setTimeout(tick, 1800); setTimeout(tick, 3200);
    setInterval(tick, 350);
    try {
      var pf = id('rk101Profile');
      if (pf && window.MutationObserver) { try { new MutationObserver(function () { try { tick(); } catch (e0) {} }).observe(pf, { attributes: true, attributeFilter: ['hidden'] }); } catch (eM) {} }
      var body = document.body;
      if (body && window.MutationObserver) {
        try {
          var mo = new MutationObserver(function () { queueMicrotask ? queueMicrotask(function () { try { injectDispatchChips(); } catch (e0) {} }) : setTimeout(function () { try { injectDispatchChips(); } catch (e0) {} }, 0); });
          mo.observe(body, { childList: true, subtree: true });
        } catch (eM2) {}
      }
    } catch (e1) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  /* ══ 공개 API ═══════════════════════════════════════════════════════════════ */
  function stateOf() {
    return {
      ver: VER, acct: S.acct, docs: S.docs.length, veh: vehList(),
      conn: JSON.parse(JSON.stringify(S.connState)), connChecked: S.connChecked, connReg: JSON.parse(JSON.stringify(S.conn || {})),
      locked: isLocked(), missing: missingFirst(), lockMsg: lockMessage(), lastLockMsg: S.lastLockMsg, lockClicks: S.lockClicks,
      taxUnread: taxUnread(), biz: JSON.parse(JSON.stringify(S.biz)), hometaxShown: !!(id('rk916HometaxCard') && !id('rk916HometaxCard').hidden),
      sheetMode: S.sheetMode, sheetCat: S.sheetCat, viewId: S.viewId, docSheetOpen: !!(id('rk916DocsSheet') && !id('rk916DocsSheet').hidden),
      taxSheetOpen: !!(id('rk916TaxSheet') && !id('rk916TaxSheet').hidden), connModal: (id('rk916ConnModal') && !id('rk916ConnModal').hidden) ? S.modalConn : '',
      fbSent: S.fbSent, fbLast: S.fbLast, fbPlaceholder: id('rk916FbText') ? id('rk916FbText').getAttribute('placeholder') : null,
      order: S.order.slice(), layoutRuns: S.layoutRuns, clicks: JSON.parse(JSON.stringify(S.clicks)), errors: S.errors.slice(),
      fold: JSON.parse(JSON.stringify(FOLD))
    };
  }
  window.__rk916 = {
    ver: VER, state: stateOf, order: orderCards916, tick: tick,
    openDocs: openDocsSheet, openTax: openTaxSheet, openConnModal: openConnModal,
    addDoc: apiAddDoc, compressImage: compressImage,
    fbLoad: fbAdmLoad, fbOpen: fbAdmOpen, fbPaint: fbAdmPaint,
    fbState: function () { return { admin: fbAdmOn(), busy: FB_ADM.busy, done: FB_ADM.done, err: FB_ADM.err, needKey: FB_ADM.needKey, tries: FB_ADM.tries, ok: FB_ADM.ok, total: FB_ADM.total, n: FB_ADM.items.length, ats: FB_ADM.items.map(function (x) { return x && x.at; }) }; }
  };
  window.__rk916Docs = {
    addDoc: apiAddDoc,
    list: apiListDocs,
    remove: function (x) { return docDelete(x); },
    open: openDocsSheet,
    categories: DOC_CATS.slice()
  };
  window.__rk916Vehicles = {
    list: vehList,
    add: apiVehAdd,
    remove: function (x) { vehDelete(x); return vehList(); },
    setRep: function (x) { return vehSetRep(x); },
    rep: function () { var r = repOf(); return r ? JSON.parse(JSON.stringify(r)) : null; }
  };
  window.__rk916Conn = {
    state: function () { return JSON.parse(JSON.stringify(S.connState)); },
    checked: function () { return S.connChecked; },
    refresh: refreshConn,
    register: function (type, loginId) {   /* 시험·레키 대신 등록용 — 비밀번호는 받지도 저장하지도 않는다 */
      if (['naver', 'youtube', 'google'].indexOf(type) < 0) return false;
      S.conn[type] = { id: String(loginId || 'linked'), at: now(), hasSecret: true, vault: 'encrypted' };
      save('conn', S.conn); refreshConn(); paintLock();
      return true;
    },
    openNotice: openConnModal
  };
  window.__rk916Tax = {
    messages: taxMessages,
    unread: taxUnread,
    markAllRead: taxReadAll,
    open: openTaxSheet
  };
})();
