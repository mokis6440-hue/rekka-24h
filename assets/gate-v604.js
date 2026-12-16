/* ═══════════════════════════════════════════════════════════════════════════
   렉카연대 24시 — v604 「신세계 대문」 스크립트
   · index.html 을 고치지 않고 스스로 대문 화면을 만들어 넣는다(assets/gate-v604.css 함께).
   · 상단 3D 레키 무대(김·낮밤·비눈·인사·간지럼), 중단 20채널 TV(5장 × 4칸) 스와이프,
     하단 네온 음성 파장 + 시그니처 3버튼.
   · rkDispatchBus — 말·글로 물은 결과를 관련 채널들에 동시에 채워 나열한다.
     (5장 × 4칸 = 20슬롯. PC 상황실 5×4 월로 그대로 확장되는 구조)
   이모지 금지 규칙(scripts/check_ui_rules.py) — 그림문자 대신 SVG 를 쓴다.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkGate604) return;
  window.__rkGate604 = 1;

  var DATA = (function () { try { return document.body.dataset || {}; } catch (e) { return {}; } })();

  /* ── 작은 도우미 ───────────────────────────────────────────────────────── */
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function won0(n) { return (Math.round(Number(n) || 0)).toLocaleString('ko-KR'); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function call(fn) {
    try {
      if (typeof fn === 'function') { fn(); return true; }
    } catch (e) { try { console.warn('[gate604]', e && e.message); } catch (e2) {} }
    return false;
  }
  function ls(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, String(v));
    } catch (e) {}
    return null;
  }
  var SVG = {
    speak: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 9.3h3.1L12 5.4v13.2L7.1 14.7H4z" fill="currentColor" fill-opacity=".18"/><path d="M15.6 8.6a4.7 4.7 0 0 1 0 6.8"/><path d="M18.2 6a8.2 8.2 0 0 1 0 12"/></svg>',
    mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 9.3h3.1L12 5.4v13.2L7.1 14.7H4z" fill="currentColor" fill-opacity=".18"/><path d="M16 9.6l4.4 4.8M20.4 9.6 16 14.4"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6.6 3.5h2.6l1.6 4-2 1.3a11 11 0 0 0 5.4 5.4l1.3-2 4 1.6v2.6c0 1-.8 1.9-1.9 1.8C10.4 18.6 5.4 13.6 4.8 5.4c-.1-1 .8-1.9 1.8-1.9Z"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3.2" y="3.2" width="7.6" height="7.6" rx="2"/><rect x="13.2" y="3.2" width="7.6" height="7.6" rx="2"/><rect x="3.2" y="13.2" width="7.6" height="7.6" rx="2"/><rect x="13.2" y="13.2" width="7.6" height="7.6" rx="2"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9.6 5.4 3.8 12l5.8 6.6"/><path d="M3.9 12h15.4"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="9" y="2.6" width="6" height="11" rx="3"/><path d="M5.4 11.4v1.2a6.6 6.6 0 0 0 13.2 0v-1.2M12 19.2v2.2"/></svg>',
    tel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6.6 3.5h2.6l1.6 4-2 1.3a11 11 0 0 0 5.4 5.4l1.3-2 4 1.6v2.6c0 1-.8 1.9-1.9 1.8C10.4 18.6 5.4 13.6 4.8 5.4c-.1-1 .8-1.9 1.8-1.9Z"/></svg>'
  };

  /* ══ ① 채널 레지스트리 — 20슬롯(5장 × 4칸) ═══════════════════════════════
     key      : rkDispatchBus 가 결과값을 채우는 이름
     app      : 앱의 TV 채널 이름(rkTvOpen) 또는 직접 실행 함수
     vid      : 칸 안에서 흐르는 짧은 영상(없으면 정지 그림)
     ═══════════════════════════════════════════════════════════════════════ */
  function runApp(app, opts) {
    return function () {
      if (call(function () { window.rkTvOpen(app, opts || {}); })) return;
      call(function () { window.rkVsOpen && window.rkVsOpen(); });
    };
  }
  /* ══ 1번 [고속도로 CCTV] — 앱 첫 화면이 아니라 '진짜 CCTV 화면'을 바로 열다 ══
     v605까지는 runApp('cctv') 라서 앱(레키 AI) 첫 화면으로 들어가 버렸다.
     이제 국토부 ITS 실시간 CCTV 창(rkCctvOpen)을 곧바로 열고, 그것이 없을 때만 TV 채널로 물러난다. */
  function runCctv() {
    if (call(function () { window.rkCctvOpen({}); })) return true;
    if (call(function () { window.rkTvOpen('cctv'); })) return true;
    return call(function () { window.rkVsOpen && window.rkVsOpen(); });
  }

  function runFn(name, arg) {
    return function () {
      var f = window[name];
      if (typeof f === 'function') return call(function () { arg === undefined ? f() : f(arg); });
      /* window 에 없으면 onclick 문자열 경로로 임시 노출해 실행한다 */
      return call(function () {
        var fn = new Function('return typeof ' + name + "==='function'?function(a){" + name + "(a)}:null")();
        if (fn) { arg === undefined ? fn() : fn(arg); return; }
        var el = document.querySelector('[onclick*="' + name + '"]');
        if (el) el.click();
        else window[name] && window[name]();
      });
    };
  }

  var REG = [
    /* guide-videos 01~20 — 20개 메뉴 1:1(사장님 확정 목록), 영상·포스터도 같은 번호 */
    /* v617 — 01 고속도로 CCTV 는 통합 2분할이 아니라 전용 4분할 CCTV 창(#cctv-sheet · rkCctvOpen)으로 연다 */
    { k: 'cctv',   no: 1,  ttl: '고속도로 CCTV',      sub: '실시간 도로 4분할',        vid: '01.mp4', run: runCctv },
    { k: 'fee',    no: 2,  ttl: '표준요금 계산',       sub: '국토부 요금표 자동',       vid: '02.mp4', run: runApp('doc', { tab: 'calc' }) },
    { k: 'cam',    no: 3,  ttl: 'AI 카메라 판독',      sub: '찍으면 바로 분석',         vid: '03.mp4', run: function () { if (!call(function () { window.rkCamOpen('photo'); })) call(function () { window.rkTvOpen('cam'); }); } },
    { k: 'talk',   no: 4,  ttl: '레키 상담',           sub: '말로 바로 연결',           vid: '04.mp4', run: function () { if (!call(function () { window.rkVsOpen(); })) call(function () { openVoice(); }); } },
    { k: 'carreg', no: 5,  ttl: '내 차 등록',          sub: '번호판·차종 저장',         vid: '05.mp4', run: function () { if (!call(function () { runFn('openCustReg')(); })) call(function () { window.openPartnerReg(); }); } },
    { k: 'carinfo', no: 6, ttl: '내 차 정보',          sub: '정비·폐차·보험',           vid: '06.mp4', run: function () { if (!call(function () { window.rkVsOpen(); })) call(function () { openVoice(); }); } },
    { k: 'reg',    no: 7,  ttl: '업체·고객 등록',      sub: '사진 한 장으로 등록',      vid: '07.mp4', run: function () { if (!call(function () { window.openPartnerReg(); })) runFn('openCustReg')(); } },
    { k: 'search', no: 8,  ttl: '업체 검색',           sub: '네이버처럼 등록업체 먼저', vid: '08.mp4', run: function () { if (!call(function () { window.rkNowOpen(); })) call(function () { window.rkTvOpen('naver'); }); } },
    { k: 'erp',    no: 9,  ttl: '법인·물류 ERS',       sub: '물류 관제 연동',           vid: '09.mp4', run: function () { if (!call(function () { window.rkErpOpen(); })) call(function () { window.rkTvOpen('meet'); }); } },
    { k: 'meet',   no: 10, ttl: '물류 관제',           sub: '전국 배차 상황',           vid: '10.mp4', run: runApp('meet') },
    { k: 'grp',    no: 11, ttl: '가족·모임방',         sub: '그룹 채팅 · 위치 공유',    vid: '11.mp4', run: function () { if (!call(function () { window.rkGrpOpen(); })) call(function () { window.rkTvOpen('meet'); }); } },
    { k: 'now',    no: 12, ttl: '실시간 위치',         sub: '3자 위치·CCTV·지역지도',   vid: '12.mp4', run: function () { if (window.rkDuoOpen) return window.rkDuoOpen({ role: 'me' }); if (!call(function () { window.rkNowOpen(); })) call(function () { window.rkTvOpen('map'); }); } },
    { k: 'docs',   no: 13, ttl: '만능 문서·동의서',    sub: '사고·출동 확인서',         vid: '13.mp4', run: function () { if (!call(function () { window.rkDocCenter('check'); })) call(function () { window.rkTvOpen('doc'); }); } },
    { k: 'tax',    no: 14, ttl: '세금계산서',          sub: '사업자등록증 자동 입력',   vid: '14.mp4', run: function () { if (!call(function () { window.rkTaxOpen(null); })) call(function () { window.rkTvOpen('doc'); }); } },
    { k: 'card',   no: 15, ttl: '명함 저장',           sub: '찍어서 연락처로',          vid: '15.mp4', run: function () { if (!call(function () { window.rkCardOpen(); })) call(function () { window.rkTvOpen('doc'); }); } },
    { k: 'search2', no: 16, ttl: '유튜브·네이버 검색', sub: '영상 · 업체 · 정보',       vid: '16.mp4', run: function () { if (!call(function () { window.rkTvOpenYt(); })) call(function () { window.rkTvOpen('youtube'); }); } },
    { k: 'call',   no: 17, ttl: '전화·비상콜',         sub: '1599-4984 원터치',         vid: '17.mp4', run: function () { try { location.href = 'tel:15994984'; } catch (e) {} } },
    { k: 'life',   no: 18, ttl: '생활·기상 정보',      sub: '날씨 · 노면 · 안개',       vid: '18.mp4', run: runApp('wx') },
    { k: 'faq',    no: 19, ttl: '이용안내·FAQ',        sub: '사용법 · 사고제보',        vid: '19.mp4', run: function () { if (!call(function () { window.rkGuideOpenTv(); })) call(function () { window.rkTvOpen('guide'); }); } },
    /* 20번 — 운영 전용(비밀번호 열쇠). 사장님 최종 확정 문구(#93498 · #93498+#93509+#93512):
       큰 제목 '개선·피드백 관리' · 부제 '관리자모드' — '라이드청구·정산'과 '4984'는 완전 삭제 */
    { k: 'bill',   no: 20, ttl: '개선·피드백 관리',    sub: '관리자모드',               vid: '20.mp4', lock: 1, run: gateBillLocked }
  ];
  /* ── 20번 운영 전용 잠금 — 열쇠가 맞아야 운영 화면(라이드청구·정산)이 열린다 ── */
  function adminKeyOk() {
    try { return String(ls('rk_admin_key_v1') || '') === '4984'; } catch (e) { return false; }
  }
  /* ── 20번 [개선·피드백 관리] ─────────────────────────────────────
     v606 — 먼저 누구나 쓰는 '개선·피드백 접수창'이 열린다(앱의 피드백 창 + fleet /api/fb/save).
     그 창 구석의 작은 [관리자 인증] 을 누르고 열쇠를 넣으면 관리자모드가 열린다. */
  function gateBillLocked() {
    if (adminKeyOk()) {
      hide();
      if (!call(function () { window.openAdminSheet && window.openAdminSheet(); window.admTab && window.admTab('sys'); })) {
        if (!call(function () { window.rkTvOpenBill(); })) call(function () { window.rkTvOpen('bill'); });
      }
      return;
    }
    /* 일반 방문자 — 개선·피드백 접수창(대문 위로 띄운다) */
    try { document.body.classList.add('rk-fb-over-gate'); } catch (eO0) {}
    if (call(function () { return window.openFeedback ? window.openFeedback(true) : false; })) {
      try { say('개선할 부분이나 불편한 점을 적어 주세요. 보내기를 누르면 사장님께 바로 접수됩니다.'); } catch (e0) {}
      return;
    }
    gateLockShow();
  }
  function gateLockShow() {
    /* v609(#95100·#95111) — 고정 박스 대신 화면 가운데 검색창 모양 잠금 팝업(자물쇠 아이콘) */
    if (!adminKeyOk() && typeof window.rkPinAsk === 'function') {
      window.rkPinAsk({
        sub: '비밀번호 4자리를 넣으면 관리자모드가 열립니다',
        onOk: function () {
          try { if (window.closeFeedback) window.closeFeedback(); } catch (e0) {}
          hide();
          if (!call(function () { window.openAdminSheet && window.openAdminSheet(); window.admTab && window.admTab('sys'); })) {
            if (!call(function () { window.rkTvOpenBill(); })) call(function () { window.rkTvOpen('bill'); });
          }
        }
      });
      return;
    }
    var box = $('gt-lock');
    if (!box) return;
    box.hidden = false;
    var pin = $('gt-lock-pin');
    var msg = $('gt-lock-msg');
    if (pin) { try { pin.value = ''; } catch (e0) {} setTimeout(function () { try { pin.focus(); } catch (e1) {} }, 80); }
    if (msg) msg.textContent = '열쇠가 필요한 화면입니다. 관리자모드입니다.';
    try { say('개선 피드백 관리 관리자모드입니다. 열쇠 네 자리를 넣어 주세요.'); } catch (e2) {}
  }
  function gateBillTry() {
    var pin = $('gt-lock-pin'), msg = $('gt-lock-msg');
    var v = String((pin && pin.value) || '').replace(/[^0-9]/g, '');
    if (v === '4984') {
      ls('rk_admin_key_v1', '4984');
      var box = $('gt-lock');
      if (box) box.hidden = true;
      try { toast('열쇠가 확인됐습니다. 관리자모드를 엽니다.'); } catch (e0) {}
      try { if (window.closeFeedback) window.closeFeedback(); } catch (e1) {}
      hide();
      if (!call(function () { window.openAdminSheet && window.openAdminSheet(); window.admTab && window.admTab('sys'); })) {
        if (!call(function () { window.rkTvOpenBill(); })) call(function () { window.rkTvOpen('bill'); });
      }
      return;
    }
    if (msg) msg.textContent = '열쇠가 맞지 않습니다. 다시 넣어 주세요.';
  }
  window.rkGateAdminAsk = gateLockShow;
  function gateBillCancel() {
    var box = $('gt-lock');
    if (box) box.hidden = true;
  }

  var PAGES = [
    { t: '출동·CCTV', em: 'CCTV · 요금 · 카메라 · 상담' },
    { t: '내 차·등록', em: '내 차 등록 · 정보 · 업체 등록' },
    { t: '검색·관제', em: '업체 검색 · ERS · 물류 관제' },
    { t: '모임·위치', em: '모임방 · 실시간 위치' },
    { t: '문서·검색', em: '문서 · 세금계산서 · 명함 · 유튜브 · 전화 · 기상 · FAQ · 운영' }
  ];

  /* ══ ② rkDispatchBus — 주제 → 관련 채널(2~4칸 동시 나열) ══════════════════ */
  var THEMES = {
    fare:     ['route', 'calc', 'consent', 'navi'],
    route:    ['route', 'navi', 'calc'],
    cctv:     ['cctv', 'road', 'traffic', 'wx'],
    traffic:  ['traffic', 'road', 'cctv', 'wx'],
    weather:  ['wx', 'road', 'traffic', 'cctv'],
    music:    ['radio', 'youtube', 'naver'],
    youtube:  ['youtube', 'radio', 'naver'],
    search:   ['naver', 'youtube', 'route'],
    doc:      ['calc', 'consent', 'docs', 'tax'],
    tax:      ['tax', 'docs', 'calc'],
    card:     ['card', 'docs'],
    bill:     ['bill', 'tax', 'docs'],
    meet:     ['meet', 'road', 'traffic'],
    cam:      ['cam', 'calc', 'doc' ],
    now:      ['now', 'route', 'road'],
    talk:     ['talk', 'cctv'],
    drive:    ['road', 'traffic', 'wx', 'radio']
  };
  THEMES.cam = ['cam', 'calc', 'consent'];

  var BUS = (function () {
    var subs = {}, last = {}, vals = {}, phones = [];
    function on(t, fn) { (subs[t] = subs[t] || []).push(fn); return function () { off(t, fn); }; }
    function off(t, fn) {
      var a = subs[t] || [];
      for (var i = 0; i < a.length; i++) if (a[i] === fn) { a.splice(i, 1); break; }
    }
    function emit(t, p) {
      p = p || {};
      last[t] = Object.assign({ at: Date.now() }, last[t] || {}, p);
      var a = (subs[t] || []).slice();
      for (var i = 0; i < a.length; i++) { try { a[i](last[t]); } catch (e) {} }
      try { window.dispatchEvent(new CustomEvent('rkbus:' + t, { detail: last[t] })); } catch (e2) {}
    }
    return {
      version: 'v604', themes: THEMES, channels: REG, last: last, values: vals, phones: phones,
      slots: REG.length, pageCount: PAGES.length,
      on: on, off: off, emit: emit,
      text: function (k, v) { if (k) vals[k] = String(v == null ? '' : v); return vals[k] || ''; },
      phone: function (list) {
        phones.length = 0;
        (list || []).forEach(function (p) { if (p && phones.indexOf(p) < 0) phones.push(p); });
        gatePhoneStrip(phones);
      }
    };
  })();
  window.rkDispatchBus = BUS;

  /* ══ ③ 화면 만들기 ═══════════════════════════════════════════════════════ */
  var G = {
    root: null, wrap: null, scr: null, vid: null, rk: null, rkIdle: null, rkHappy: null,
    snd: null, sndLb: null, eq: [], wave: [], combo: null, comboPage: null, pagesEl: null,
    dots: [], pageIx: 0, sound: false, boot: false, tickling: 0, tiles: {}, phoneBar: null
  };

  function build() {
    var root = el('section');
    root.id = 'rk-gate';
    root.setAttribute('aria-label', '렉카연대 24시 대문 — 레키에게 말로 물어보세요');
    root.hidden = true;

    var wrap = el('div', 'gt-wrap');

    /* ── 머리줄 ── */
    var hd = el('div', 'gt-hd');
    hd.innerHTML =
      '<img class="gt-hd-logo" src="assets/logo-orb.png" width="26" height="26" alt="렉카연대 로고" decoding="async">'
      + '<span class="gt-hd-tx"><b>렉카연대 24시</b><em>전국 긴급출동 24시간</em></span>'
      + '<span class="gt-hd-sp"></span>'
      + '<a class="gt-hd-tel" href="tel:15994984" aria-label="대표번호 1599-4984로 전화">' + SVG.phone + ' 1599-4984</a>'
      + '<button type="button" class="gt-hd-app" id="gt-app" aria-label="앱 전체 화면 열기">앱 전체</button>';
    wrap.appendChild(hd);

    /* ── 본문(무대 + TV) ── */
    var body = el('div', 'gt-body');

    /* ① 무대 */
    var top = el('div', 'gt-top');
    var stage = el('div', 'gt-stage');
    stage.innerHTML =
      '<div class="gt-sky"><span class="gt-sun"></span><span class="gt-moon"></span><span class="gt-stars" id="gt-stars"></span></div>'
      + '<div class="gt-scr" id="gt-scr">'
        /* v615 — 첫 화면이 까맣게 비어 보이지 않게: 홍보영상 대표 장면을 poster 로 먼저 깔고,
           영상 본문은 preload="metadata" 로 가볍게(첫 부팅을 늦추지 않는다) 시작한다. */
        + '<video id="gt-vid" src="assets/rekka-promo-allinone-v16b.mp4" '
        + 'poster="assets/rekka-promo-poster-v1.jpg" muted loop playsinline preload="metadata" '
        + 'aria-label="렉카연대 최신 홍보영상 — 레키가 앱의 모든 기능을 소개합니다(무음 재생)"></video>'
        + '<span class="gt-scr-vig"></span>'
        /* v615 — 모니터 안 채널 줄(사장님: "메뉴 다 어디 갔어?")
           TV·무료영화·유튜브·라디오·홍보영상을 모니터 안쪽 아래에 항상 보이게 둔다(밖으로 나가 아래 안내글을 가리지 않게). */
        /* v617 — 사장님 지시: TV 묶음 대신 개별 채널 8개를 첫 화면 모니터 안 채널 줄에 전부 나열한다.
           한 줄 가로 스크롤(손가락 스와이프) · 톡 누르면 그 채널이 모니터에서 바로 재생된다. */
        + '<div class="gt-chstrip" id="gt-chstrip" role="group" aria-label="모니터 채널 — YTN · 연합뉴스TV · KBS 뉴스 · 무료영화 · 홍보영상 · 광고영상 · 유튜브 · 라디오">'
          + '<button type="button" class="gt-chb" data-ch="ytn"><i></i>YTN</button>'
          + '<button type="button" class="gt-chb" data-ch="yonhap"><i></i>연합뉴스TV</button>'
          + '<button type="button" class="gt-chb" data-ch="kbs"><i></i>KBS 뉴스</button>'
          + '<button type="button" class="gt-chb" data-ch="movie"><i></i>무료영화</button>'
          + '<button type="button" class="gt-chb" data-ch="promo"><i></i>홍보영상</button>'
          + '<button type="button" class="gt-chb" data-ch="ad"><i></i>광고영상</button>'
          + '<button type="button" class="gt-chb" data-ch="yt"><i></i>유튜브</button>'
          + '<button type="button" class="gt-chb" data-ch="radio"><i></i>라디오</button>'
        + '</div>'
        + '<span class="gt-live"><i></i>LIVE</span>'
        + '<button type="button" class="gt-snd" id="gt-snd" aria-pressed="false" aria-label="박진감 사운드 켜기 — 나레이션과 음악이 함께 납니다">'
          + SVG.mute + '<span id="gt-snd-lb">박진감 사운드 켜기</span>'
          + '<span class="gt-eq" id="gt-snd-eq"><i></i><i></i><i></i><i></i><i></i></span>'
        + '</button>'
      + '</div>'
      + '<span class="gt-rain" id="gt-rain"></span>'
      + '<span class="gt-snow" id="gt-snow"></span>';
    top.appendChild(stage);

    /* 레키는 영상을 가리지 않게 — 인사 바 왼쪽 아이콘 자리로 옮긴다(터치 재미는 그대로) */
    var rk = el('div', 'gt-rk');
    rk.id = 'gt-rk';
    rk.setAttribute('role', 'button');
    rk.tabIndex = 0;
    rk.setAttribute('aria-label', '레키 — 톡 누르면 간지럼 표정 뒤 바로 음성 대화가 열립니다');
    rk.innerHTML = '<div class="gt-rk-box">'
      + '<video class="gt-rk-v is-on" id="gt-rk-idle" src="assets/rekki-3d-idle-listen.webm" muted loop playsinline preload="auto" aria-hidden="true"></video>'
      + '<video class="gt-rk-v" id="gt-rk-happy" src="assets/rekki-3d-happy.webm" muted loop playsinline preload="auto" aria-hidden="true"></video>'
      + '<span class="gt-steam"><i></i><i></i><i></i><i></i><i></i></span>'
      + '<span class="gt-warn"><i></i><i></i><i></i></span>'
      + '<span class="gt-snowcap"><i></i><i></i><i></i></span>'
      + '<span class="gt-haha"><b>히히, 간지러워요!</b></span>'
      + '</div>';
    var hello = el('div', 'gt-hello');
    hello.innerHTML =
      '<span class="gt-hello-tx"><b id="gt-hello-b">무엇이든 말씀만 하세요</b>'
      + '<em id="gt-hello-e">마이크를 누르세요</em></span>'
      + '<span class="gt-hello-eq" id="gt-hello-eq"><i></i><i></i><i></i><i></i></span>'
      + '<button type="button" class="gt-hello-say" id="gt-hello-say" aria-label="레키 음성 대화 시작 — 누르면 바로 말로 대화합니다">' + SVG.mic + ' 음성 대화</button>';
    hello.insertBefore(rk, hello.firstChild);
    top.appendChild(hello);

    var slogan = el('div', 'gt-slogan');
    /* v615 — 대문에 현재 위치 기상 한 줄 배지(레이아웃을 밀지 않게 왼쪽에 살짝 띄우기) */
    /* v611 — 화면 끝 문구 통일: 「렉카연대 레키와 함께 · 미래를 보다, 미래를 산다!」 */
    slogan.innerHTML = '<span class="gt-wx" id="gt-wx" hidden></span>'
      + '<span class="gt-sg-1">렉카연대 레키와 함께</span>'
      + '<span class="gt-sg-3" aria-hidden="true">·</span>'
      + '<span class="gt-sg-2">미래를 보다, 미래를 산다!</span>';
    try { slogan.setAttribute('aria-label', '렉카연대 레키와 함께 · 미래를 보다, 미래를 산다!'); } catch (eSg) {}
    top.appendChild(slogan);
    body.appendChild(top);

    /* ② TV 20채널 */
    var wall = el('div', 'gt-wall');
    var whd = el('div', 'gt-wall-hd');
    whd.innerHTML = '<b id="gt-wall-ttl">' + PAGES[0].t + '</b>'
      + '<em id="gt-wall-em">' + PAGES[0].em + '</em>'
      + '<span class="gt-sp"></span>'
      + '<span class="gt-dots" id="gt-dots" role="tablist" aria-label="채널 장 넘기기"></span>';
    wall.appendChild(whd);

    var pagesEl = el('div', 'gt-pages');
    pagesEl.id = 'gt-pages';
    /* 지금 채워진 관련 채널(동적 페이지) */
    var combo = el('div', 'gt-page');
    combo.id = 'gt-combo';
    combo.hidden = true;
    pagesEl.appendChild(combo);
    G.combo = combo;

    PAGES.forEach(function (pg, i) {
      var page = el('div', 'gt-page');
      page.setAttribute('data-pg', String(i));
      page.setAttribute('role', 'group');
      page.setAttribute('aria-label', (i + 1) + '장 ' + pg.t);
      for (var j = 0; j < 4; j++) {
        var ch = REG[i * 4 + j];
        if (!ch) continue;
        var b = el('button', 'gt-ch');
        b.type = 'button';
        b.setAttribute('data-k', ch.k);
        b.setAttribute('aria-label', ch.no + '번 ' + ch.ttl + ' — ' + ch.sub);
        b.innerHTML = '<span class="gt-ch-scr">'
          + '<video class="gt-ch-v" data-vid="assets/guide-videos/' + ch.vid + '" muted loop playsinline preload="none" aria-hidden="true"></video>'
          + '<span class="gt-ch-no">' + (ch.no < 10 ? '0' + ch.no : ch.no) + '</span>'
          + '<span class="gt-ch-live"><i></i>LIVE</span>'
          + '<span class="gt-ch-val" hidden></span>'
          + '</span>'
          + '<span class="gt-ch-tx"><b>' + esc(ch.ttl) + '</b><em>' + esc(ch.sub) + '</em></span>';
        b.addEventListener('click', function (ev) {
          ev.preventDefault();
          runChannel(this.getAttribute('data-k'));
        });
        page.appendChild(b);
        G.tiles[ch.k] = b;
      }
      pagesEl.appendChild(page);
    });
    wall.appendChild(pagesEl);

    /* 좌우 유리 화살표 — 옆으로 넘길 수 있다는 걸 보여 준다 */
    var arwL = el('button', 'gt-arw gt-arw-l');
    arwL.type = 'button';
    arwL.setAttribute('aria-label', '이전 채널 장으로');
    arwL.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M14.6 5 8 12l6.6 7"/></svg>';
    arwL.addEventListener('click', function (ev) { ev.preventDefault(); goPage(G.pageIx - 1); });
    var arwR = el('button', 'gt-arw gt-arw-r');
    arwR.type = 'button';
    arwR.setAttribute('aria-label', '다음 채널 장으로');
    arwR.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9.4 5 16 12l-6.6 7"/></svg>';
    arwR.addEventListener('click', function (ev) { ev.preventDefault(); goPage(G.pageIx + 1); });
    wall.appendChild(arwL);
    wall.appendChild(arwR);
    G.arwL = arwL; G.arwR = arwR;
    body.appendChild(wall);
    wrap.appendChild(body);

    /* ③ 하단 — 연락처 · 음성 파장 · 시그니처 3버튼 */
    var pbar = el('div', 'gt-phone');
    pbar.id = 'gt-phone';
    pbar.hidden = true;
    wrap.appendChild(pbar);
    G.phoneBar = pbar;

    var bar = el('div', 'gt-bar');
    var wave = el('div', 'gt-wave');
    wave.id = 'gt-wave';
    wave.setAttribute('role', 'button');
    wave.tabIndex = 0;
    wave.setAttribute('aria-label', '말로 다 합니다 — 누르면 레키와 음성 대화가 열립니다');
    var wl = el('span', 'gt-wave-lb');
    wl.textContent = '말로 다 합니다';
    wave.appendChild(wl);
    for (var w = 0; w < 22; w++) {
      var bi = el('i');
      bi.style.animationDelay = (w * 0.077).toFixed(2) + 's';
      wave.appendChild(bi);
      G.wave.push(bi);
    }
    wave.addEventListener('click', function (ev) { ev.preventDefault(); openTalk(); });
    wave.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openTalk(); } });
    bar.appendChild(wave);

    var btns = el('div', 'gt-btns');
    btns.innerHTML =
      '<button type="button" class="gt-btn gt-b1" id="gt-b-multi" aria-label="4채널 멀티×20 — 앱의 4분할 TV 열기">'
        + '<span class="gt-btn-ic">' + SVG.grid + '</span>4채널 멀티×20</button>'
      + '<button type="button" class="gt-btn gt-b2" id="gt-b-home" aria-label="플랫폼 홈 — 렉카연대 대문으로 돌아와 레키 음성 호출">'
        + '<span class="gt-btn-ic gt-ic-2">'
        + '<img class="gt-ic-logo" src="assets/logo-orb.png" width="18" height="18" alt="" decoding="async">'
        + '<img class="gt-ic-rk" src="assets/rekki-mascot.png" width="22" height="22" alt="" decoding="async">'
        + '</span>플랫폼 홈</button>'
      + '<button type="button" class="gt-btn gt-b3" id="gt-b-back" aria-label="뒤로가기">'
        + '<span class="gt-btn-ic">' + SVG.back + '</span>뒤로가기</button>';
    bar.appendChild(btns);
    wrap.appendChild(bar);

    var foot = el('div', 'gt-foot');
    foot.innerHTML = '<span>전국 24시간 365일 · 렉카연대</span>'
      + '<a href="https://mokis6440-hue.github.io/rekka-24h/privacy.html" target="_blank" rel="noopener">개인정보</a>'
      + '<a href="https://mokis6440-hue.github.io/rekka-24h/terms.html" target="_blank" rel="noopener">이용약관</a>'
      + '<span>사업자 348-12-03479</span>';
    wrap.appendChild(foot);

    /* 관리자 잠금 창(20번 전용) */
    var lock = el('div', 'gt-lock');
    lock.id = 'gt-lock';
    lock.hidden = true;
    lock.setAttribute('role', 'dialog');
    lock.setAttribute('aria-modal', 'true');
    lock.setAttribute('aria-label', '개선·피드백 관리 열쇠 입력');
    lock.innerHTML = '<div class="gt-lock-card">'
      + '<b>개선·피드백 관리</b>'
      + '<em>관리자모드 — 열쇠가 있는 분만</em>'
      + '<input id="gt-lock-pin" type="tel" inputmode="numeric" maxlength="8" autocomplete="off" placeholder="열쇠 4자리" aria-label="열쇠 번호">'
      + '<span id="gt-lock-msg"></span>'
      + '<span class="gt-lock-btns"><button type="button" id="gt-lock-go" class="gt-lock-ok">열기</button>'
      + '<button type="button" id="gt-lock-x" class="gt-lock-no">닫기</button></span>'
      + '</div>';
    document.body.appendChild(lock);   /* gate 밖에 둔다 — 앱이 열려 gate가 숨어도 잠금창은 보인다 */
    root.appendChild(wrap);
    return root;
  }

  /* ══ ④ 무대 — 시간대·날씨·김·인사·사운드 ════════════════════════════════ */
  function partOf(h) {
    if (h >= 6 && h < 17) return 'day';
    if (h >= 17 && h < 19) return 'sunset';
    return 'night';
  }
  function wxKind(v) {
    var s = String(v || '').toLowerCase();
    if (/rain|shower|drizzle|비/.test(s)) return 'rain';
    if (/snow|sleet|눈/.test(s)) return 'snow';
    return '';
  }
  function paintSky() {
    if (!G.root) return;
    var h = new Date().getHours();
    G.root.setAttribute('data-part', partOf(h));
    var wx = '';
    try { wx = document.documentElement.getAttribute('data-rkwx') || ''; } catch (e) {}
    if (!wx) {
      try {
        var c = document.getElementById('wx-chip');
        if (c && !c.hidden) wx = c.textContent || '';
      } catch (e2) {}
    }
    G.root.setAttribute('data-wx', wxKind(wx));
  }
  function seedStars() {
    var box = $('gt-stars');
    if (!box || box.getAttribute('data-on')) return;
    box.setAttribute('data-on', '1');
    var html = '';
    for (var i = 0; i < 16; i++) {
      var x = (i * 61 + 13) % 96, y = (i * 37 + 7) % 42;
      html += '<i style="left:' + x + '%;top:' + y + '%;animation-delay:' + (i * 0.21).toFixed(2) + 's"></i>';
    }
    box.innerHTML = html;
  }
  function seedWeatherFx() {
    var r = $('gt-rain'), s = $('gt-snow');
    if (r && !r.getAttribute('data-on')) {
      r.setAttribute('data-on', '1');
      var h1 = '';
      for (var i = 0; i < 26; i++) {
        h1 += '<i style="left:' + ((i * 53 + 7) % 98) + '%;animation-duration:' + (0.62 + (i % 5) * 0.09).toFixed(2) + 's;animation-delay:' + ((i % 9) * 0.13).toFixed(2) + 's"></i>';
      }
      r.innerHTML = h1;
    }
    if (s && !s.getAttribute('data-on')) {
      s.setAttribute('data-on', '1');
      var h2 = '';
      for (var j = 0; j < 20; j++) {
        h2 += '<i style="left:' + ((j * 47 + 11) % 97) + '%;animation-duration:' + (4.6 + (j % 4) * 0.9).toFixed(1) + 's;animation-delay:' + ((j % 7) * 0.5).toFixed(1) + 's"></i>';
      }
      s.innerHTML = h2;
    }
  }

  function say(text) {
    try {
      /* v615 — 읽어 주는 동안만 레키가 살짝 커진다(문장 길이만큼) */
      try { G.talkUntil = Date.now() + Math.max(1200, String(text || '').length * 170); } catch (eTA) {}
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(text);
        u.lang = 'ko-KR';
        u.rate = 1.02;
        var v = null, all = window.speechSynthesis.getVoices() || [];
        for (var i = 0; i < all.length; i++) {
          if (/ko[-_]KR/i.test(all[i].lang)) { v = all[i]; if (/female|Yuna|Heami/i.test(all[i].name)) break; }
        }
        if (v) u.voice = v;
        window.speechSynthesis.speak(u);
        return true;
      }
    } catch (e) {}
    return false;
  }

  /* 첫 터치 — 영상이 흐르고(소리까지) 레키가 땡구르르 구르고 웃은 뒤 음성 대화로 */
  function firstTouch() {
    if (G.touched) return;
    G.touched = 1;
    try { if (G.vid) { G.vid.play().catch(function () {}); } } catch (e) {}
    /* v609(#94670) — 첫 터치 = 사용자 제스처. 기본이 소리 켜짐이므로
       브라우저가 막아 두었던 유음 재생을 이 순간 확실히 푼다. */
    if (!G.sound) soundOn();
    else if (G.vid && G.vid.muted) soundOn(true);
  }
  /* v609 — 브리핑(v609)이 도는 동안에는 대문 모니터 소리를 잠시 비켜 준다 */
  function briefOn() {
    try { return !!(window.rkBriefActive && window.rkBriefActive()); } catch (e) { return false; }
  }
  window.rkGateSoundOn = function () { return !!G.sound; };

  /* 간지러운 표정(땡구르르 + 까르르) → 바로 음성 대화방 */
  function tickle() {
    if (G.tickling) return;
    G.tickling = 1;
    firstTouch();
    var rk = G.rk;
    try { giggle(); } catch (e) {}
    if (rk) {
      rk.classList.add('tickle');
      try {
        if (G.rkHappy) { G.rkHappy.currentTime = 0; G.rkHappy.play().catch(function () {}); G.rkHappy.classList.add('is-on'); }
        if (G.rkIdle) G.rkIdle.classList.remove('is-on');
      } catch (e2) {}
    }
    setTimeout(function () {
      if (rk) rk.classList.remove('tickle');
      try {
        if (G.rkHappy) G.rkHappy.classList.remove('is-on');
        if (G.rkIdle) { G.rkIdle.classList.add('is-on'); G.rkIdle.play().catch(function () {}); }
      } catch (e3) {}
      G.tickling = 0;
      openTalk('tickle');
    }, 380);
  }

  /* 귀여운 까르르 — 소리 파일 없이 만든다(웃음 3톤 + 톡) */
  function giggle() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    var ac = G.ac || (G.ac = new AC());
    try { if (ac.state === 'suspended') ac.resume(); } catch (e) {}
    var t0 = ac.currentTime + 0.01;
    var notes = [880, 1174, 988, 1318];
    notes.forEach(function (f, i) {
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = i % 2 ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(f, t0 + i * 0.075);
      g.gain.setValueAtTime(0.0001, t0 + i * 0.075);
      g.gain.exponentialRampToValueAtTime(0.11, t0 + i * 0.075 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.075 + 0.085);
      o.connect(g); g.connect(ac.destination);
      o.start(t0 + i * 0.075); o.stop(t0 + i * 0.075 + 0.1);
    });
    var o2 = ac.createOscillator(), g2 = ac.createGain();
    o2.type = 'sine';
    o2.frequency.setValueAtTime(520, t0 + 0.3);
    o2.frequency.exponentialRampToValueAtTime(1050, t0 + 0.42);
    g2.gain.setValueAtTime(0.0001, t0 + 0.3);
    g2.gain.exponentialRampToValueAtTime(0.09, t0 + 0.32);
    g2.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.45);
    o2.connect(g2); g2.connect(ac.destination);
    o2.start(t0 + 0.3); o2.stop(t0 + 0.48);
  }

  function openTalk(from) {
    /* v606 — 인사 긴막대·[음성 대화] 단추·레키 — 어느 것을 눌러도 음성 대화방이 바로 열리고 마이크가 켜진다
       (v605까지는 대문이 화면을 덮고 있어 음성방은 열려도 보이지 않았다 → 먼저 대문을 집어 둔다) */
    var box = null, wasClosed = true;
    try { box = document.getElementById('rk-vs'); wasClosed = !box || box.hidden; } catch (e0) {}
    if (G.root && !G.root.hidden) hide();
    var opened = false;
    try { if (window.rkVsOpen) { window.rkVsOpen(); opened = true; } } catch (e) {}
    if (!opened) { try { if (typeof openVoice === 'function') { openVoice(); opened = true; } } catch (e2) {} }
    if (!opened) { show(); return; }
    if (wasClosed) {
      /* 방을 새로 열었을 때만 마이크 시작 — 이미 말하는 중에 누르면 끝내지 않는다 */
      try { if (window.rkVsMicTap) window.rkVsMicTap(); } catch (e3) {}
      try { if (typeof rkMicPrewarm === 'function') rkMicPrewarm(); } catch (e4) {}
      return;
    }
    setTimeout(function () { say(from === 'hello' ? '네, 듣고 있어요. 말씀하세요.' : '네! 말씀하세요.'); }, from === 'tickle' ? 120 : 60);
  }

  /* 사운드 — v609(#94670): 기본이 **소리 켜짐**, 버튼은 [소리 끄기].
     브라우저 자동재생 정책으로 첫 로드에 막히면 '기다리는' 상태로 두고,
     화면 아무 곳이나 첫 터치하는 순간(firstTouch · 첫 터치 감시) 바로 푼다.
     회의 모드(무음)면 켜지 않는다. */
  function wantsSound() {
    try { if (window.rk607Muted && window.rk607Muted()) return false; } catch (e) {}
    return true;
  }
  function soundOn(quiet) {
    if (!G.vid) return false;
    if (briefOn()) return false;                 /* 브리핑이 소리를 쓴다 */
    if (!wantsSound()) { paintSnd(); return false; }
    G.sound = true;
    try {
      G.vid.muted = false;
      if (!quiet || !(G.vid.volume > 0)) {
        G.vid.volume = 0;
        var v = 0, step = function () {
          v = Math.min(0.9, v + 0.12);
          try { G.vid.volume = v; } catch (e) {}
          if (v < 0.9) setTimeout(step, 40);
        };
        step();
      }
      var p = G.vid.play();
      var fallbackMuted = function () {
        /* v609 — 유음 자동재생이 막히면(첫 터치 전) 영상이라도 멈춰 있지 않게 무음으로 재생한다.
           표시는 '소리 끄기'(의도=켜짐) 그대로 두고, 첫 터치에 그 순간 소리를 푼다. */
        try {
          if (G.vid && (G.vid.paused || G.vid.muted === false && G.vid.volume > 0 && G.vid.paused)) {
            G.vid.muted = true;
            var p2 = G.vid.play(); if (p2 && p2.catch) p2.catch(function () {});
          } else if (G.vid && G.vid.paused) {
            G.vid.muted = true;
            var p3 = G.vid.play(); if (p3 && p3.catch) p3.catch(function () {});
          }
        } catch (eFM) {}
        paintSnd();
      };
      if (p && p.then) p.then(function () { paintSnd(); })['catch'](fallbackMuted);
      setTimeout(fallbackMuted, 420);
    } catch (e2) {}
    paintSnd();
    try { ls('rk_gate_snd_v604', '1'); } catch (e3) {}
    return true;
  }
  function soundOff() {
    G.sound = false;
    if (G.vid) { try { G.vid.muted = true; } catch (e) {} }
    paintSnd();
    try { ls('rk_gate_snd_v604', '0'); } catch (e2) {}
    return true;
  }
  /* 버튼 글씨 — 켜져 있으면 [소리 끄기], 꺼져 있으면 [소리 켜기] (회의 모드면 무음 표시) */
  function paintSnd() {
    var on = !!G.sound && !briefOn();
    if (G.snd) {
      G.snd.classList.toggle('on', on);
      G.snd.setAttribute('aria-pressed', on ? 'true' : 'false');
      G.snd.setAttribute('aria-label', on ? '대표 모니터 소리 끄기' : '대표 모니터 소리 켜기 — 나레이션과 음악이 함께 납니다');
      try {
        var ic = G.snd.querySelector('svg');
        if (ic) ic.outerHTML = (on ? SVG.speak : SVG.mute);
      } catch (eIco) {}
    }
    if (G.sndLb) G.sndLb.textContent = on ? '소리 끄기' : (wantsSound() ? '소리 켜기' : '회의 모드 · 무음');
  }
  window.rkGateSoundOff = function () { return soundOff(); };
  window.rkGateSoundPaint = function () { try { paintSnd(); } catch (e) {} }; 

  /* ══ ⑤ TV — 장 넘김·스와이프·채널 실행·결과 채움 ═══════════════════════ */
  function pageEls() {
    if (!G.pagesEl) return [];
    return [].slice.call(G.pagesEl.querySelectorAll('.gt-page')).filter(function (p) { return !p.hidden; });
  }
  function pageIndexOf(elm) {
    var a = pageEls();
    var i = a.indexOf(elm);
    if (i < 0) return 0;
    return G.combo && !G.combo.hidden ? Math.max(0, i) : Math.max(0, i - (G.combo ? 1 : 0));
  }
  function goPage(ix, quiet) {
    if (!G.pagesEl) return;
    var a = pageEls();
    var w = G.pagesEl.clientWidth || 1;
    ix = Math.max(0, Math.min(a.length - 1, ix));
    G.pagesEl.scrollTo({ left: ix * w, behavior: quiet ? 'auto' : 'smooth' });
    syncPage(ix);
  }
  var _firstVidAt = 0;
  function syncPage(ix) {
    var a = pageEls();
    ix = Math.max(0, Math.min(a.length - 1, ix | 0));
    G.pageIx = ix;
    var isCombo = !!(G.combo && a[ix] === G.combo);
    var pg = isCombo ? null : PAGES[ix - (G.combo && !G.combo.hidden ? 1 : 0)];
    var ttl = $('gt-wall-ttl'), em = $('gt-wall-em');
    if (ttl) ttl.textContent = isCombo ? '지금 관련 채널' : (pg ? pg.t : PAGES[0].t);
    if (em) em.textContent = isCombo ? '말로 물은 결과를 한 화면에' : (pg ? pg.em : PAGES[0].em);
    G.dots.forEach(function (d, i) {
      d.classList.toggle('on', i === ix);
      d.setAttribute('aria-selected', i === ix ? 'true' : 'false');
    });
    /* v615 — 첫 진입: 4채널 타일 영상(4개)을 대문이 뜨자마자 동시에 받으면
       홍보영상·첫 화면이 그만큼 늦어진다. 첫 장만 살짝(1.1초) 뒤에 받기 시작한다.
       (그동안 타일은 포스터 그림으로 자리를 지킨다) */
    if (!_firstVidAt) {
      _firstVidAt = 1;
      setTimeout(function () { try { activateVideos(a[ix]); } catch (e) {} }, 1100);
    } else {
      activateVideos(a[ix]);
    }
  }
  function buildDots() {
    var box = $('gt-dots');
    if (!box) return;
    box.innerHTML = '';
    G.dots = [];
    pageEls().forEach(function (p, i) {
      var b = el('button');
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-label', (i + 1) + '번째 화면');
      b.addEventListener('click', function (ev) { ev.preventDefault(); goPage(i); });
      box.appendChild(b);
      G.dots.push(b);
    });
  }
  function activateVideos(page) {
    if (!page) return;
    [].slice.call(page.querySelectorAll('video.gt-ch-v')).forEach(function (v) {
      if (!v.getAttribute('src')) {
        var src = v.getAttribute('data-vid');
        if (src) {
          try { v.setAttribute('poster', src.replace(/\.mp4$/, '.jpg') + '?v=gv2'); } catch (eP) {}
          v.setAttribute('src', src + '?v=gv2');
        }
      }
      var on = isShown(v);
      if (on) { try { v.play().catch(function () {}); } catch (e) {} }
      else { try { v.pause(); } catch (e2) {} }
    });
  }
  function pauseAllVideos() {
    if (!G.pagesEl) return;
    [].slice.call(G.pagesEl.querySelectorAll('video.gt-ch-v')).forEach(function (v) { try { v.pause(); } catch (e) {} });
  }
  /* v615 — 대문이 떠 있는 동안은 뒤에 깔린 옛 화면의 TV 영상(1.5MB)을 멈춰 둔다.
     첫 부팅이 그 다운로드와 대역폭을 나눠 쓰지 않게(주소창·전파가 약한 폰에서 체감 차이가 크다). */
  function quietLegacyTv() {
    try {
      ['tv-vid-a', 'tv-vid-b'].forEach(function (id) {
        var v = document.getElementById(id);
        if (v && !v.paused) { try { v.pause(); } catch (e) {} }
      });
    } catch (e) {}
  }
  function isShown(node) {
    try { var r = node.getBoundingClientRect(); return r.width > 8 && r.height > 8 && r.bottom > 0 && r.top < (window.innerHeight || 900); }
    catch (e) { return false; }
  }

  function runChannel(k) {
    var ch = null;
    for (var i = 0; i < REG.length; i++) if (REG[i].k === k) { ch = REG[i]; break; }
    if (!ch) return false;
    hide();
    setTimeout(function () { try { ch.run(); } catch (e) {} }, 40);
    return true;
  }

  /* 결과값 채우기 — 그 칸에 결과가 보이게 */
  function fillTile(k, text) {
    BUS.text(k, text);
    var t = G.tiles[k];
    if (!t) return;
    var v = t.querySelector('.gt-ch-val');
    if (!v) return;
    if (text) {
      v.hidden = false;
      v.textContent = text;
      t.classList.add('filled');
    } else {
      v.hidden = true;
      v.textContent = '';
      t.classList.remove('filled');
    }
  }
  function fillTiles(map) {
    Object.keys(map || {}).forEach(function (k) { fillTile(k, map[k]); });
  }

  /* 동적 「지금」 장 — 관련 채널 2~4개를 한 화면에 나열 */
  function combo(keys, values) {
    if (!G.combo || !keys || !keys.length) return;
    keys = keys.slice(0, 4);
    G.combo.innerHTML = '';
    G.combo.hidden = false;
    G.combo.setAttribute('data-count', String(keys.length));
    keys.forEach(function (k) {
      var ch = null;
      for (var i = 0; i < REG.length; i++) if (REG[i].k === k) { ch = REG[i]; break; }
      if (!ch) return;
      var b = el('button', 'gt-ch');
      b.type = 'button';
      b.setAttribute('data-k', ch.k);
      b.setAttribute('aria-label', ch.ttl + ' — ' + ch.sub);
      var val = (values && values[k]) || BUS.values[k] || '';
      b.innerHTML = '<span class="gt-ch-scr">'
        + '<video class="gt-ch-v" data-vid="assets/guide-videos/' + ch.vid + '" muted loop playsinline preload="none" aria-hidden="true"></video>'
        + '<span class="gt-ch-no">' + (ch.no < 10 ? '0' + ch.no : ch.no) + '</span>'
        + '<span class="gt-ch-live"><i></i>LIVE</span>'
        + '<span class="gt-ch-val"' + (val ? '' : ' hidden') + '>' + esc(val) + '</span>'
        + '</span>'
        + '<span class="gt-ch-tx"><b>' + esc(ch.ttl) + '</b><em>' + esc(ch.sub) + '</em></span>';
      if (val) b.classList.add('filled');
      b.addEventListener('click', function (ev) { ev.preventDefault(); runChannel(this.getAttribute('data-k')); });
      G.combo.appendChild(b);
    });
    buildDots();
    if (!G.root || G.root.hidden) return;
    goPage(0);
    setTimeout(function () { activateVideos(G.combo); }, 60);
  }

  /* 전화번호 전용 버튼 — 말풍선 밖으로 꺼내 한 번에 발신 */
  function gatePhoneStrip(list) {
    if (!G.phoneBar) return;
    list = (list || []).filter(function (p) { return p; }).slice(0, 4);
    if (!list.length) { G.phoneBar.hidden = true; G.phoneBar.innerHTML = ''; return; }
    G.phoneBar.hidden = false;
    G.phoneBar.innerHTML = '<span class="gt-phone-lb">' + SVG.tel + ' 전화 걸기</span>'
      + list.map(function (p) {
        var tel = String(p).replace(/[^0-9+]/g, '');
        return '<a class="gt-phone-a" href="tel:' + tel + '" aria-label="' + esc(p) + '로 전화">' + esc(p) + '</a>';
      }).join('');
  }

  /* 내비 — 앱의 내비 창(티맵·카카오·네이버) + 바로 걸기 */
  function gateNavSheet() {
    var last = BUS.last.route || BUS.last.fare || {};
    var t = last.target || (last.lat != null ? { name: last.name, lat: last.lat, lng: last.lng } : null);
    if (t && t.lat != null && call(function () { window.openNaviSheet(t); })) return;
    if (call(function () { window.rkTvOpen('map'); })) return;
    call(function () { window.rkNowOpen(); });
  }
  function navChips(target) {
    if (!target || target.lat == null || target.lng == null) return '';
    var nm = encodeURIComponent(target.name || '목적지');
    var la = target.lat, ln = target.lng;
    return '<span class="gt-nav">'
      + '<a class="gt-nav-a tm" href="tmap://route?goalname=' + nm + '&goalx=' + ln + '&goaly=' + la + '">티맵</a>'
      + '<a class="gt-nav-a ka" href="kakaonavi://navigate?name=' + nm + '&x=' + ln + '&y=' + la + '&coord_type=wgs84">카카오</a>'
      + '<a class="gt-nav-a nv" href="nmap://route/car?dlat=' + la + '&dlng=' + ln + '&dname=' + nm + '">네이버</a>'
      + '</span>';
  }
  window.rkGateNavChips = navChips;

  /* ══ ⑥ 바 — 음성 파장 ═══════════════════════════════════════════════════ */
  function level() {
    var v = 0;
    try { if (window.rkLipsLevel) v = Number(window.rkLipsLevel()) || 0; } catch (e) {}
    if (!v) {
      try { v = (typeof listening !== 'undefined' && listening) ? 0.45 + Math.random() * 0.3 : 0; } catch (e2) {}
    }
    return Math.max(0, Math.min(1, v));
  }
  function paintMeters() {
    if (!G.root || G.root.hidden) return;
    var lv = level();
    var live = lv > 0.02;
    if (G.waveEl) G.waveEl.classList.toggle('live', live);
    for (var i = 0; i < G.wave.length; i++) {
      var b = G.wave[i];
      if (live) {
        var mid = Math.abs(i - (G.wave.length - 1) / 2) / (G.wave.length / 2);
        var h = 4 + (26 - mid * 16) * lv * (0.55 + Math.random() * 0.75);
        b.style.height = Math.round(Math.max(4, Math.min(30, h))) + 'px';
      } else {
        b.style.height = '';
      }
    }
    /* 사운드 이퀄라이저 */
    for (var j = 0; j < G.eq.length; j++) {
      var e = G.eq[j];
      var on = G.sound && G.vid && !G.vid.paused;
      e.style.height = on ? (3 + Math.round(Math.random() * 8)) + 'px' : '3px';
    }
    /* 인사 바 파장 */
    var hq = $('gt-hello-eq');
    if (hq) {
      var hi = hq.children;
      for (var k = 0; k < hi.length; k++) {
        hi[k].style.height = live ? (4 + Math.round(Math.random() * 11)) + 'px' : '4px';
      }
    }
    /* v615 — 환영 바 레키: 평소에는 왼쪽 자리에 그대로 살아 있고, 듣거나 읽어 줄 때만 살짝 커진다 */
    if (G.rk) {
      var speaking = false;
      try { speaking = !!(window.speechSynthesis && window.speechSynthesis.speaking); } catch (eSp) {}
      /* 말하는 중 창(say)이 잡아 둔 시간, 또는 마이크가 실제로 들을 때(작은 잔잔한 소리는 제외) */
      var talkOn = !!(speaking || Date.now() < (G.talkUntil || 0) || lv >= 0.18);
      if (talkOn !== !!G.rkTalk) {
        G.rkTalk = talkOn;
        try { G.rk.classList.toggle('rk-talk', talkOn); } catch (eT) {}
      }
    }
  }
  function loop() {
    paintMeters();
    G.raf = requestAnimationFrame(loop);
  }

  /* ══ ⑦ 앱 연동 — 말로 물은 결과를 채널들에 채운다 ═══════════════════════ */
  function patchOnce() {
    if (window.__rkGatePatched) return;
    window.__rkGatePatched = 1;

    /* ① rkTvOpen — 앱이 스스로 연 채널도 버스로 흘려보낸다 */
    var open0 = window.rkTvOpen;
    if (typeof open0 === 'function') {
      window.rkTvOpen = function (app, opts) {
        var r = open0.apply(this, arguments);
        try { appEvent(String(app || ''), opts); } catch (e) {}
        return r;
      };
    }
    /* ② 견적 — 차종·거리·금액·경로를 요금 칸에 그대로 */
    ['replyFeeKm', 'replyFee'].forEach(function (nm) {
      var f0 = window[nm];
      if (typeof f0 !== 'function') return;
      window[nm] = function () {
        var r = f0.apply(this, arguments);
        setTimeout(function () {
          try { quoteEvent(); } catch (e) {}
        }, 30);
        return r;
      };
    });
    /* ③ 내비 목적지 */
    var nv0 = window.openNaviSheet;
    if (typeof nv0 === 'function') {
      window.openNaviSheet = function (d) {
        var r = nv0.apply(this, arguments);
        try {
          if (d && d.lat != null) {
            BUS.emit('route', { name: d.name || '', address: d.route || d.address || '', lat: d.lat, lng: d.lng, target: d });
          }
        } catch (e) {}
        return r;
      };
    }
    /* ④ AI 말풍선 — 전화번호가 있으면 따로 꺼내 버튼으로 */
    var bub0 = window.addBub;
    if (typeof bub0 === 'function') {
      window.addBub = function (who, text) {
        var r = bub0.apply(this, arguments);
        try {
          if (String(who) === 'ai') {
            var ph = phonesOf(text);
            if (ph.length) BUS.phone(ph);
          }
        } catch (e) {}
        return r;
      };
    }
    /* ⑤ 날씨·문서·명함·위치 — 앱 함수 이름으로 갈래를 잡는다 */
    ['replyWeather', 'rkWeather'].forEach(function (nm) {
      var f0 = window[nm];
      if (typeof f0 !== 'function') return;
      window[nm] = function () {
        var r = f0.apply(this, arguments);
        try { BUS.emit('weather', { at: Date.now() }); } catch (e) {}
        return r;
      };
    });
    ['rkDocCenter', 'rkDocCheck'].forEach(function (nm) {
      var f0 = window[nm];
      if (typeof f0 !== 'function') return;
      window[nm] = function () {
        var r = f0.apply(this, arguments);
        try { BUS.emit('doc', { kind: String(arguments[0] || '') }); } catch (e) {}
        return r;
      };
    });
    ['rkCardOpen'].forEach(function (nm) {
      var f0 = window[nm];
      if (typeof f0 !== 'function') return;
      window[nm] = function () {
        var r = f0.apply(this, arguments);
        try { BUS.emit('card', {}); } catch (e) {}
        return r;
      };
    });
    ['rkTaxOpen'].forEach(function (nm) {
      var f0 = window[nm];
      if (typeof f0 !== 'function') return;
      window[nm] = function () {
        var r = f0.apply(this, arguments);
        try { BUS.emit('tax', {}); } catch (e) {}
        return r;
      };
    });
    ['rkNowOpen'].forEach(function (nm) {
      var f0 = window[nm];
      if (typeof f0 !== 'function') return;
      window[nm] = function () {
        var r = f0.apply(this, arguments);
        try { BUS.emit('now', {}); } catch (e) {}
        return r;
      };
    });
  }
  function phonesOf(text) {
    var s = String(text || '');
    var out = [], m, re = /(0\d{1,2})[-.\s]?(\d{3,4})[-.\s]?(\d{4})/g;
    while ((m = re.exec(s)) && out.length < 4) {
      var p = m[1] + '-' + m[2] + '-' + m[3];
      if (out.indexOf(p) < 0 && !/^0{3}/.test(p)) out.push(p);
    }
    return out;
  }
  function appEvent(app, opts) {
    var map = {
      cctv: 'cctv', traffic: 'traffic', wx: 'weather', radio: 'music', youtube: 'youtube',
      naver: 'search', doc: 'doc', cam: 'cam', meet: 'meet', bill: 'bill', map: 'route',
      talk: 'talk', guide: 'doc', ads: 'youtube', trans: 'search'
    };
    var t = map[app] || '';
    if (app === 'doc') {
      var tab = opts && opts.tab === 'consent' ? 'consent' : 'calc';
      BUS.emit('doc', { tab: tab });
      fillTile(tab, opts && opts.tier ? (opts.tier + '구간 · ' + (opts.km ? opts.km + 'km' : '기본')) : '열었습니다');
      return;
    }
    if (t) BUS.emit(t, { app: app });
  }
  function quoteEvent() {
    var c = window.rkQuoteCtx || null;
    var total = window.rkQuoteTotal || 0;
    var route = window.RKDIST_ROUTE || (c && c.route) || '';
    var km = c && c.km ? c.km : (window.RKDIST_KM || 0);
    var label = (c && (c.label || '')) || '';
    if (!c && !total) return;
    var feeTxt = (label ? label + ' · ' : '') + (km ? km + 'km · ' : '') + won0(total) + '원';
    var routeTxt = route || (km ? km + 'km' : '');
    BUS.emit('fare', {
      label: label, km: km, total: total, route: route,
      target: window.RKDIST_TARGET || null
    });
    fillTiles({
      fee: feeTxt,
      calc: feeTxt,
      route: routeTxt + (km ? ' · ' + km + 'km' : ''),
      navi: route || (label ? label + ' 견인' : '내비 실행'),
      consent: '현장 서명 · 저장 준비'
    });
    combo(THEMES.fare, {
      route: routeTxt, calc: feeTxt, navi: route || '티맵·카카오·네이버',
      consent: '구난동의서 준비'
    });
  }

  /* 버스 구독 — 결과가 오면 그 칸들에 값이 채워지고 관련 장이 나열된다 */
  BUS.on('fare', function (p) {
    var t = (p.label ? p.label + ' · ' : '') + (p.km ? p.km + 'km · ' : '') + won0(p.total) + '원';
    fillTiles({ fee: t, calc: t, route: p.route || ((p.km || '') + 'km'), navi: p.route || '내비 실행' });
    combo(THEMES.fare, { route: p.route || (p.km + 'km'), calc: t, navi: p.route || '티맵·카카오·네이버', consent: '현장 서명 준비' });
  });
  BUS.on('route', function (p) {
    var t = (p.name || '') + (p.address ? ' · ' + p.address : '');
    fillTiles({ route: t || '경로 확인', navi: p.name || '내비 실행', now: p.name || '내 위치' });
    combo(THEMES.route, { route: t, navi: p.name || '티맵·카카오·네이버', calc: BUS.values.calc || '요금 계산' });
  });
  BUS.on('cctv', function () {
    fillTiles({ cctv: '실시간 재생', road: '내 주변 도로', traffic: '3분 갱신', wx: '기상 확인' });
    combo(THEMES.cctv, {});
  });
  BUS.on('traffic', function () { fillTiles({ traffic: '소통 지도', road: '도로 영상' }); combo(THEMES.traffic, {}); });
  BUS.on('weather', function () {
    var w = '';
    try { w = document.documentElement.getAttribute('data-rkwx') || ''; } catch (e) {}
    fillTiles({ wx: w ? String(w) : '기상 확인', road: '도로 영상', traffic: '정체 확인' });
    paintSky();
    combo(THEMES.weather, { wx: w || '기상 확인' });
  });
  BUS.on('music', function () { fillTiles({ radio: '방송 재생', youtube: '노래 검색', naver: '차트 검색' }); combo(THEMES.music, {}); });
  BUS.on('youtube', function (p) { fillTiles({ youtube: (p && p.q) ? p.q : '영상 검색' }); combo(THEMES.youtube, {}); });
  BUS.on('search', function (p) {
    fillTiles({ naver: (p && p.q) ? p.q : '검색' });
    if (p && p.q) fillTile('youtube', p.q);
    combo(THEMES.search, {});
    if (p && p.q) { var ph = phonesOf(p.q); if (ph.length) BUS.phone(ph); }
  });
  BUS.on('doc', function (p) {
    var tab = (p && p.tab) || 'calc';
    fillTiles({ calc: '표준요금계산서', consent: '구난동의서', docs: '사고·출동 확인서', tax: '세금계산서' });
    combo(THEMES.doc, {});
    if (tab === 'consent') fillTile('consent', '작성 중');
  });
  BUS.on('tax', function () { fillTiles({ tax: '홈택스 준비' }); combo(THEMES.tax, {}); });
  BUS.on('card', function () { fillTiles({ card: '명함 판독' }); combo(THEMES.card, {}); });
  BUS.on('bill', function () { fillTiles({ bill: '청구표', tax: '세금계산서' }); combo(THEMES.bill, {}); });
  BUS.on('meet', function () { fillTiles({ meet: '관제 상황' }); combo(THEMES.meet, {}); });
  BUS.on('cam', function () { fillTiles({ cam: '화면 판독' }); combo(THEMES.cam, {}); });
  BUS.on('now', function () { fillTiles({ now: '현 위치' }); combo(THEMES.now, {}); });
  BUS.on('talk', function () { combo(THEMES.talk, {}); });

  /* ══ ⑧ 열기/닫기 ═══════════════════════════════════════════════════════ */
  /* 첫 진입은 무음 고정 — 소리는 [박진감 사운드 켜기]·[인사]·[레키 홈] 터치 때만 */
  function show() {
    if (!G.root) return;
    G.root.hidden = false;
    document.body.classList.add('rk-gate-on');
    /* v609(#95060) — 대문이 화면에 자리 잡은 순간 옛 본문 감춤을 푼다(첫 프레임 겹침 0) */
    try { document.documentElement.classList.remove('rk-firstpaint'); } catch (eFP) {}
    paintSky(); seedStars(); seedWeatherFx();
    try { G.root.scrollTop = 0; window.scrollTo(0, 0); } catch (e) {}
    /* 복귀 시 지금 장 위치로 페이지 스냅 — 옆 장에 머물러 타일이 화면 밖으로 나가는 것을 막는다 */
    try { goPage(G.pageIx || 0, true); } catch (ePg2) {}
    try { if (G.vid && G.vid.paused) G.vid.play().catch(function () {}); } catch (e2) {}
    try { if (G.rkIdle && G.rkIdle.paused) G.rkIdle.play().catch(function () {}); } catch (e3) {}
    syncPage(G.pageIx > 0 ? G.pageIx : 0);
    if (!G.raf) loop();
  }
  function hide() {
    if (!G.root) return;
    G.root.hidden = true;
    document.body.classList.remove('rk-gate-on');
    try { if (G.vid) G.vid.pause(); } catch (e) {}
    try { if (G.rkIdle) G.rkIdle.pause(); } catch (e2) {}
    pauseAllVideos();
    /* v615 — 옛 화면으로 나가면 그 TV 영상을 다시 틀어 준다(대문에서 멈춰 둔 것) */
    try { if (typeof window.rkTvPlay === 'function') window.rkTvPlay(); } catch (e3) {}
  }
  window.rkGateShow = show;
  window.rkGateHide = hide;
  window.rkGateOpen = function (k) { return runChannel(k); };

  /* ══ ⑨ 부팅 ═══════════════════════════════════════════════════════════ */
  /* v615 — 대문 기상 배지: 앱이 이미 받아 둔 현재 위치 기상을 그대로 쓴다(wxNow).
     아직 없으면 같은 값으로 한 번만 조회해 채운다(부팅을 막지 않게 뒤에서). */
  function paintGateWx() {
    var el2 = $('gt-wx');
    if (!el2) return;
    var w = null;
    try { w = window.wxNow || null; } catch (e0) {}
    if (!w || w.temp == null) { el2.hidden = true; return; }
    el2.hidden = false;
    el2.innerHTML = '<svg class="gt-wx-i" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="#i-cloud"/></svg>'
      + '<b>' + w.temp + '℃</b><span>' + (w.label ? ' ' + w.label : '') + '</span>';
    el2.setAttribute('aria-label', '현재 위치 기상 ' + w.temp + '도 ' + (w.label || ''));
  }
  window.rkGateWx = paintGateWx;

  function boot() {
    if (G.boot) return;
    G.boot = true;
    G.root = build();
    document.body.appendChild(G.root);
    G.wrap = G.root.querySelector('.gt-wrap');
    G.vid = $('gt-vid');
    G.snd = $('gt-snd');
    G.sndLb = $('gt-snd-lb');
    G.rk = $('gt-rk');
    G.rkIdle = $('gt-rk-idle');
    G.rkHappy = $('gt-rk-happy');
    G.pagesEl = $('gt-pages');
    G.waveEl = $('gt-wave');
    G.eq = [].slice.call(($('gt-snd-eq') || { children: [] }).children || []);
    buildDots();

    /* v615 — 기상 배지 채우기(이미 받은 값 → 없으면 조용히 한 번 조회) */
    try { paintGateWx(); } catch (eWx0) {}
    /* v615 — 뒤에 깔린 옛 화면 TV 영상은 대문이 뜬 뒤 곷 멈춰 둔다(첫 부팅을 가볍게) */
    setTimeout(function () { try { quietLegacyTv(); } catch (eQ) {} }, 350);
    try {
      if (!(window.wxNow && window.wxNow.temp != null) && typeof window.wxQuery === 'function') {
        var la = null, lo = null;
        try { la = parseFloat(lastLat); lo = parseFloat(lastLng); } catch (eL) {}
        if (!isFinite(la) || !isFinite(lo)) {
          try { la = RK_WX_FALLBACK.lat; lo = RK_WX_FALLBACK.lng; } catch (eF) { la = 37.3345; lo = 126.8636; }
        }
        setTimeout(function () {
          try { window.wxQuery(la, lo, function () { try { paintGateWx(); } catch (e1) {} }); } catch (e2) {}
        }, 900);
      }
    } catch (eWx1) {}
    try {
      new MutationObserver(function () { try { paintGateWx(); } catch (e3) {} })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['data-rkwx'] });
    } catch (eWx2) {}

    patchOnce();

    /* 무대 첫 터치 — 영상 재생 + 소리 켜기 */
    var stageEl = G.root.querySelector('.gt-stage');
    if (stageEl) {
      stageEl.addEventListener('pointerdown', function () { try { firstTouch(); } catch (e) {} }, { passive: true });
    }
    /* v617 — 모니터 안 채널 줄: 개별 채널 8개(한 줄 가로 스크롤)를 누르면 그 채널이 모니터에서 바로 바뀐다.
       손가락 좌우 스와이프 = 가로 스크롤(관성 포함). 스와이프 직후의 잘못된 선택은 막는다. */
    var chstrip = $('gt-chstrip');
    if (chstrip) {
      chstrip.classList.add('rk-sw');
      (function (el) {
        var drag = null, raf = 0;
        function glide(v) {
          if (raf) { cancelAnimationFrame(raf); raf = 0; }
          var step2 = function () {
            if (Math.abs(v) < 0.05) { raf = 0; return; }
            el.scrollLeft -= v;
            v *= 0.93;
            raf = requestAnimationFrame(step2);
          };
          raf = requestAnimationFrame(step2);
        }
        el.addEventListener('pointerdown', function (ev) {
          if (ev.pointerType === 'mouse' && ev.button !== 0) return;
          if (raf) { cancelAnimationFrame(raf); raf = 0; }
          drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, sl: el.scrollLeft, dx: 0, v: 0, t: performance.now(), moved: 0 };
        }, { passive: true });
        el.addEventListener('pointermove', function (ev) {
          if (!drag || ev.pointerId !== drag.id) return;
          var dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
          if (!drag.moved) {
            if (Math.abs(dx) < 6 || Math.abs(dx) <= Math.abs(dy)) return;
            drag.moved = 1;
            try { el.setPointerCapture(ev.pointerId); } catch (e0) {}
          }
          var now = performance.now(), dt = Math.max(1, now - drag.t);
          drag.v = (dx - drag.dx) / dt;
          drag.t = now;
          drag.dx = dx;
          el.scrollLeft = drag.sl - dx;
          if (ev.cancelable) { try { ev.preventDefault(); } catch (e1) {} }
        }, { passive: false });
        function end(ev) {
          if (!drag || (ev && ev.pointerId != null && ev.pointerId !== drag.id)) return;
          var moved = drag.moved, v = drag.v * 16;
          drag = null;
          if (!moved) return;
          el.__rkSkipClick = Date.now();
          glide(Math.max(-12, Math.min(12, v)));
        }
        el.addEventListener('pointerup', end);
        el.addEventListener('pointercancel', end);
        el.addEventListener('pointerleave', end);
      })(chstrip);
      chstrip.addEventListener('click', function (ev) {
        if (chstrip.__rkSkipClick && Date.now() - chstrip.__rkSkipClick < 450) {
          ev.preventDefault(); ev.stopPropagation(); return;
        }
        var b = ev.target && ev.target.closest ? ev.target.closest('.gt-chb') : null;
        if (!b) return;
        ev.preventDefault();
        ev.stopPropagation();
        var k = b.getAttribute('data-ch');
        try { firstTouch(); } catch (e0) {}
        var btns = chstrip.querySelectorAll('.gt-chb');
        for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('on', btns[i] === b);
        /* 유튜브 · 라디오는 TV 판(#rk-tv611) 안의 별도 판(rktx-panel)으로 연다 — 먼저 모니터를 켜 둔다 */
        if (k === 'yt' || k === 'radio') {
          call(function () { return window.rkTV611 && window.rkTV611.open('promo'); });
          call(function () { return window.rkTvxOpen && window.rkTvxOpen(k === 'radio' ? 'radio' : 'yt'); });
          return;
        }
        call(function () { return window.rkTvxClose && window.rkTvxClose(); });
        call(function () { return window.rkTV611 && window.rkTV611.open(k); });
      });
    }

    /* 레키 터치 → 간지럼 → 대화방 */
    if (G.rk) {
      G.rk.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); tickle(); });
      G.rk.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tickle(); }
      });
    }
    /* 관리자 잠금(20번) */
    var lockGo = $('gt-lock-go'), lockX = $('gt-lock-x'), lockPin = $('gt-lock-pin');
    if (lockGo) lockGo.addEventListener('click', function (ev) { ev.preventDefault(); gateBillTry(); });
    if (lockX) lockX.addEventListener('click', function (ev) { ev.preventDefault(); gateBillCancel(); });
    if (lockPin) lockPin.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); gateBillTry(); } });

    /* 사운드 */
    if (G.snd) {
      G.snd.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        if (G.sound) soundOff(); else soundOn();
      });
    }
    /* v609(#94670) — 대표 메인 모니터는 **기본이 소리 켜짐**.
       지난번에 [소리 끄기]를 눌러 둔 폰만 꺼진 상태로 시작한다. */
    if (ls('rk_gate_snd_v604') === '0' || !wantsSound()) soundOff();
    else {
      G.sound = true;                 /* 표시·의도는 켜짐. 실제 유음은 시도하고, 막히면 첫 터치에 */
      paintSnd();
      setTimeout(function () { try { if (G.root && !G.root.hidden) soundOn(); } catch (e) {} }, 2500);
      /* 화면 아무 곳이나 첫 터치 — 자동재생 정책으로 막힌 소리를 그 순간 푼다 */
      var once = function () {
        document.removeEventListener('pointerdown', once, true);
        setTimeout(function () { try { if (G.sound && G.vid && (G.vid.muted || G.vid.paused) && !briefOn()) soundOn(); } catch (e) {} }, 0);
      };
      document.addEventListener('pointerdown', once, true);
    }
    /* 인사 바 — 오른쪽 [음성 대화] 단추, 글씨, 레키 모두 '말로 대화' 시작 */
    var sayBtn = $('gt-hello-say');
    if (sayBtn) sayBtn.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      firstTouch();
      openTalk('hello');
    });
    var helloTx = G.root.querySelector('.gt-hello-tx');
    if (helloTx) helloTx.addEventListener('click', function (ev) { ev.preventDefault(); openTalk('hello'); });
    /* 긴막대 어디를 눌러도 음성 대화 — 단추·레키는 각자 함수가 있으니 건너뛴다 */
    var helloBar = G.root.querySelector('.gt-hello');
    if (helloBar) helloBar.addEventListener('click', function (ev) {
      var tg = ev.target;
      try {
        if (tg && tg.closest && (tg.closest('.gt-hello-say') || tg.closest('.gt-rk'))) return;
      } catch (eH0) {}
      ev.preventDefault();
      firstTouch();
      openTalk('hello');
    });
    $('gt-b-multi').addEventListener('click', function (ev) {
      ev.preventDefault();
      hide();
      setTimeout(function () {
        if (!call(function () { window.rkTvLayout(4); window.rkTvOpen('main'); })) call(function () { window.rkVsOpen(); });
      }, 40);
    });
    $('gt-b-home').addEventListener('click', function (ev) {
      ev.preventDefault();
      /* 레키홈 = 레키 호출 — 다른 화면에 있으면 대문으로 돌아오고, 바로 레키 음성 호출 */
      try { window.rkTopClose && window.rkTopClose(ev); } catch (e) {}
      try { window.rkVsEnd && window.rkVsEnd(); } catch (e2) {}
      show();
      goPage(0);
      setTimeout(function () {
        if (!call(function () { window.rkVsOpen(); })) call(function () { openVoice(); });
        try { if (typeof rkMicPrewarm === 'function') rkMicPrewarm(); } catch (e3) {}
        say('레키 여기 있습니다. 무엇이든 말씀하세요.');
      }, 140);
    });
    $('gt-b-back').addEventListener('click', function (ev) {
      ev.preventDefault();
      if (call(function () { if (window.rkInAppBack) return window.rkInAppBack(); })) return;
      try { window.history.back(); } catch (e) {}
    });
    var appBtn = $('gt-app');
    if (appBtn) appBtn.addEventListener('click', function (ev) {
      ev.preventDefault();
      hide();
      try { window.rkTopClose && window.rkTopClose(ev); } catch (e) {}
    });

    /* 스와이프 — 페이지 위치에 맞춰 장 표시·영역 갱신 */
    if (G.pagesEl) {
      var t = 0;
      G.pagesEl.addEventListener('scroll', function () {
        if (t) clearTimeout(t);
        t = setTimeout(function () {
          var w = G.pagesEl.clientWidth || 1;
          var ix = Math.round(G.pagesEl.scrollLeft / w);
          if (ix !== G.pageIx) syncPage(ix);
        }, 70);
      }, { passive: true });
      /* 마우스로 끌어 넘기기(PC) */
      var drag = null;
      G.pagesEl.addEventListener('pointerdown', function (ev) {
        if (ev.pointerType !== 'mouse') return;
        drag = { x: ev.clientX, l: G.pagesEl.scrollLeft, moved: 0 };
      });
      G.pagesEl.addEventListener('pointermove', function (ev) {
        if (!drag) return;
        var dx = ev.clientX - drag.x;
        if (Math.abs(dx) > 4) { drag.moved = 1; G.pagesEl.scrollLeft = drag.l - dx; }
      });
      var endDrag = function () {
        if (!drag) return;
        var w = G.pagesEl.clientWidth || 1;
        goPage(Math.round(G.pagesEl.scrollLeft / w));
        drag = null;
      };
      G.pagesEl.addEventListener('pointerup', endDrag);
      G.pagesEl.addEventListener('pointerleave', endDrag);
      G.pagesEl.addEventListener('pointercancel', endDrag);
      /* PC 키보드 ← → */
      document.addEventListener('keydown', function (ev) {
        if (!G.root || G.root.hidden) return;
        if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
        var tg = ev.target;
        if (tg && /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName)) return;
        if (ev.key === 'ArrowRight') { goPage(G.pageIx + 1); ev.preventDefault(); }
        else if (ev.key === 'ArrowLeft') { goPage(G.pageIx - 1); ev.preventDefault(); }
      }, true);
    }

    /* 날씨·시간대 — 주기적으로 앱 상태를 따라간다 */
    paintSky();
    setInterval(function () { if (G.root && !G.root.hidden) paintSky(); }, 60000);
    document.addEventListener('visibilitychange', function () {
      if (!G.root) return;
      if (document.hidden) pauseAllVideos();
      else if (!G.root.hidden) { paintSky(); syncPage(G.pageIx || 0); }
    });

    /* 첫 화면 — 준비되면 대문을 연다 */
    var opened = false;
    var open = function () {
      if (opened) return;
      opened = true;
      try { show(); } catch (e) {}
    };
    try {
      if (document.body.classList.contains('booting')) {
        var mo = new MutationObserver(function () {
          if (!document.body.classList.contains('booting')) { mo.disconnect(); setTimeout(open, 220); }
        });
        mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
        setTimeout(open, 5200);
      } else {
        setTimeout(open, 260);
      }
    } catch (e3) { setTimeout(open, 600); }

    try { if (G.root) G.root.setAttribute('data-ready', '1'); } catch (e4) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); });
  else setTimeout(boot, 0);

  /* v609(#95060) 안전장치 — 어떤 이유로 대문이 못 떠도 옛 본문이 영영 감춰지지 않게 9초 뒤 푼다 */
  setTimeout(function () {
    try { document.documentElement.classList.remove('rk-firstpaint'); } catch (eFP2) {}
  }, 9000);

  /* 앱의 첫 화면 「닫기」는 대문으로 돌아온다 */
  setTimeout(function () {
    try {
      if (window.__rkTopClosePatched) return;
      window.__rkTopClosePatched = 1;
      var f0 = window.rkTopClose;
      if (typeof f0 !== 'function') return;
      window.rkTopClose = function () {
        var r = f0.apply(this, arguments);
        setTimeout(function () { try { if (G.root) show(); } catch (e) {} }, 60);
        return r;
      };
    } catch (e) {}
  }, 1200);
})();
