/* ══════════════════════════════════════════════════════════════════════════
   v665 (사장님 지시 2026-12-16) — 레키 대화방·멀티 화면 마무리 한 모음
     · 상담방에 들어오면 회의 모드(음소거)는 저절로 꺼진다(기본 대화 모드)
     · 말/글 한 마디로 멀티 칸이 열린다 — 유튜브·네이버·세금계산서·표준요금계산서·
       구난동의서·만능 문서·명함·내 차 등록·현장 카메라·위치·CCTV·라디오 …
       대화방(#rk-vs)이 열려 있으면 전체화면 시트로 덮지 않고 위쪽 멀티 칸에 연다.
     · "닫아 줘"·"유튜브 닫아"·"치워"·"그만 볼래" → 멀티 칸 닫고 2분할 복귀
     · "크게 보여 줘"·"키워 줘" → 활성 칸 전체화면
     · "나랑 놀자"·"둘만 얘기해" → 위 칸 접고 2분할 둘만의 대화 모드
     · 일반 고객 일상어(차 퍼졌어·얼마야·어디야·심심해 …) → 알맞은 칸 자동 열기 + 안내
     · 모든 문서 화면(세금계산서·명함·만능 문서·내 차 등록·계산기·동의서)에 [손글씨]
     · 레키 모션 변수(물구나무·비/눈·춥다/덥다·고마워·긴급 …) → 3D 모션 즉시 연출
   이모지 금지 — 그림문자 없이 SVG/도형만.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkFin665) return;
  window.__rkFin665 = 1;

  function $(id) { return document.getElementById(id); }
  function norm(t) {
    return String(t == null ? '' : t).toLowerCase().replace(/\s+/g, '')
      .replace(/[.!?,~"'“”‘’()\[\]]/g, '');
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function roomOpen() {
    var v = $('rk-vs');
    return !!(v && !v.hidden && v.classList.contains('on'));
  }
  function reply(t) {
    var s = String(t || '').trim();
    if (!s) return;
    try { if (window.rkVsSub) window.rkVsSub('[ai] ' + s); } catch (e0) {}
    try { if (window.rkSpeakMark) window.rkSpeakMark(9000); } catch (e1) {}
    try { if (typeof window.say === 'function') window.say(s); } catch (e2) {}
    try { if (typeof window.addBub === 'function' && !roomOpen()) window.addBub('ai', s); } catch (e3) {}
  }
  function toast(t) { try { if (typeof window.setToast === 'function') window.setToast(t); } catch (e) {} }

  /* ── 레키 모션(3D 관절 + 표정 엔진 둘 다) ─────────────────────────────── */
  function playLive(name, ms) {
    ms = ms || 3200;
    try { if (window.rkLive && typeof window.rkLive.play === 'function') window.rkLive.play(name, ms); } catch (e0) {}
    try { if (typeof window.rkSetRekkiMood === 'function') window.rkSetRekkiMood(name, name, ms); } catch (e1) {}
    try { if (typeof window.rkVsMoodLocal === 'function') window.rkVsMoodLocal(name, name); } catch (e2) {}
  }

  /* ══ ① 회의 모드(음소거) 기본 해제 — 상담방에 들어오면 늘 대화 모드 ══════ */
  function ensureUnmuted() {
    /* 1) 대문 회의 모드 저장값이 켜져 있으면 끈다 */
    try { if (window.rk607SetMuted) window.rk607SetMuted(false); } catch (e0) {}
    try { localStorage.setItem('rk_meet_mute_v1', '0'); } catch (e1) {}
    /* 2) 상담방 회의 모드(RK_MEET)를 끈다 — 누른 적이 있어도 방에 새로 들어오면 해제 */
    try {
      var b = $('vs-meet-btn');
      if (b && b.getAttribute('data-on') === '1') {
        if (typeof window.rkMeetToggle === 'function') window.rkMeetToggle(false);
      }
    } catch (e2) {}
    try {
      if (window.RK_MEET && window.RK_MEET.on) window.RK_MEET.on = 0;
    } catch (e3) {}
    try { if (typeof window.rkMeetPaint === 'function') window.rkMeetPaint(); } catch (e4) {}
    try {
      var au = $('rk-rt-audio');
      if (au) { au.muted = false; }
    } catch (e5) {}
    try {
      var tx = $('vs-meet-tx');
      if (tx) tx.textContent = '회의 모드';
    } catch (e6) {}
  }
  window.rkEnsureUnmuted = ensureUnmuted;

  /* 상담방이 열리는 순간마다 해제 */
  (function watchRoom() {
    var v = $('rk-vs');
    if (!v) { setTimeout(watchRoom, 400); return; }
    var was = roomOpen();
    try {
      new MutationObserver(function () {
        var on = roomOpen();
        if (on && !was) setTimeout(ensureUnmuted, 60);
        was = on;
      }).observe(v, { attributes: true, attributeFilter: ['hidden', 'class'] });
    } catch (e) {}
    if (was) setTimeout(ensureUnmuted, 300);
  })();

  /* 회의 모드를 켜고 끌 때 대문 저장값도 같이 맞춘다(둘이 따로 놀아 목소리가 막히던 것) */
  function wrapMeetToggle() {
    var f0 = window.rkMeetToggle;
    if (typeof f0 !== 'function' || f0.__rkb === 1 || f0.__rk665) return;
    var orig = f0;
    var w = function (force) {
      var r = orig.apply(this, arguments);
      try {
        var on = !!(window.RK_MEET && window.RK_MEET.on);
        if (window.rk607SetMuted) window.rk607SetMuted(!!on);
        try { localStorage.setItem('rk_meet_mute_v1', on ? '1' : '0'); } catch (e0) {}
        if (!on) { try { var au = $('rk-rt-audio'); if (au) au.muted = false; } catch (e1) {} }
      } catch (e2) {}
      return r;
    };
    w.__rk665 = 1;
    window.rkMeetToggle = w;
  }
  try { wrapMeetToggle(); } catch (eWM0) {}
  setInterval(function () { try { wrapMeetToggle(); } catch (e) {} }, 500);

  /* ══ ② 멀티 칸 열기·닫기 공통 ═══════════════════════════════════════════ */
  var SHEET_IDS = ['cctv-sheet', 'vision-sheet', 'guide-sheet', 'admin-sheet', 'rk-fleet-sheet',
    'group-loc-sheet', 'shop-search-sheet', 'ad-sheet', 'radio-sheet', 'install-sheet',
    'rkd-doc', 'rkd-tax', 'rkd-card', 'fold-view', 'rk-now-sheet', 'customer-reg-sheet',
    'partner-reg-sheet', 'cam-sheet', 'rk-apps', 'rk-duo', 'rk-nc', 'rk-ol', 'rkd-scan', 'postcode-layer',
    'call-ask', 'ton-ask', 'rk-ntc-sheet', 'rkhist-sheet'];

  function closeSheets() {
    for (var i = 0; i < SHEET_IDS.length; i++) {
      var e = $(SHEET_IDS[i]);
      if (!e) continue;
      if (!e.hidden) {
        if (SHEET_IDS[i] === 'cam-sheet') { try { if (window.rkCamClose) window.rkCamClose(); } catch (e0) {} }
        if (SHEET_IDS[i] === 'fold-view') { try { if (window.rkFoldClose) window.rkFoldClose(); } catch (e1) {} }
        e.hidden = true;
      }
      try { e.classList.remove('on'); } catch (e2) {}
    }
    var bcl = ['rkd-open', 'fold-open', 'cr-open', 'rg-open', 'rkn-open', 'cam-open', 'chatting'];
    for (var k = 0; k < bcl.length; k++) {
      if (bcl[k] === 'chatting') continue;   /* 대화 화면 표시는 건드리지 않는다 */
      try { document.body.classList.remove(bcl[k]); } catch (e3) {}
    }
    try { if (typeof window.rkCloseOtherSheets === 'function') window.rkCloseOtherSheets(''); } catch (e4) {}
  }

  function contentApps() {
    var out = [], w = $('vs-wall');
    if (!w) return out;
    var list = w.children;
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (!el || !el.classList || !el.classList.contains('vs-tv')) continue;
      if (el.classList.contains('rk-extra')) continue;
      var a = el.getAttribute('data-app');
      if (!a || a === 'main') continue;
      if (el.hidden) continue;
      var cs = null;
      try { cs = getComputedStyle(el); } catch (e0) {}
      if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) continue;
      out.push(a);
    }
    return out;
  }

  function backToTwo() {
    closeSheets();
    try { if (window.rkTvUnSolo) window.rkTvUnSolo(); } catch (e0) {}
    var apps = contentApps();
    for (var i = 0; i < apps.length; i++) {
      try { if (window.rkTvClose) window.rkTvClose(apps[i]); } catch (e1) {}
    }
    try { if (window.rkSplit && window.rkSplit.back) window.rkSplit.back(); } catch (e2) {}
    try { if (window.rkTvHome) window.rkTvHome(); } catch (e20) {}
    try { if (window.rkSplit && window.rkSplit.two) window.rkSplit.two(); } catch (e3) {}
    return true;
  }
  window.rkBackToTwo = backToTwo;

  function inCh4() {
    var v = $('rk-vs');
    return !!(v && v.getAttribute('data-rklay') === 'ch4');
  }

  /* 대화방이 열려 있으면 전체화면 시트 대신 위쪽 멀티 칸에 연다 */
  function openSlot(app, opts) {
    if (!roomOpen()) return false;
    var wasCh4 = inCh4();
    try {
      var st = window.rkTvState ? window.rkTvState() : null;
      if (st && st.solo) { try { window.rkTvUnSolo(); } catch (e0) {} }
    } catch (e1) {}
    var r = null;
    try { if (window.rkTvOpenSlot) r = window.rkTvOpenSlot(app, opts || {}); } catch (e2) {}
    if (!r) { try { r = window.rkTvOpen(app, opts || {}); } catch (e3) {} }
    if (wasCh4) {
      setTimeout(function () {
        try { if (window.rkSplit && window.rkSplit.ch4) window.rkSplit.ch4(); } catch (e4) {}
      }, 80);
      setTimeout(function () {
        try { if (window.rkSplit && window.rkSplit.ch4) window.rkSplit.ch4(); } catch (e5) {}
      }, 420);
    }
    return r || true;
  }

  function openDocPane(tab) {
    if (!roomOpen()) return false;
    var wasCh4 = inCh4();
    try {
      var st = window.rkTvState ? window.rkTvState() : null;
      if (st && st.solo) { try { window.rkTvUnSolo(); } catch (e0) {} }
    } catch (e1) {}
    var r = null;
    try { if (window.rkTvOpenSlot) r = window.rkTvOpenSlot('doc', { tab: tab }); } catch (e2) {}
    if (!r) { try { r = window.rkTvOpen('doc', { tab: tab }); } catch (e3) {} }
    if (wasCh4) {
      setTimeout(function () { try { if (window.rkSplit && window.rkSplit.ch4) window.rkSplit.ch4(); } catch (e4) {} }, 80);
      setTimeout(function () { try { if (window.rkSplit && window.rkSplit.ch4) window.rkSplit.ch4(); } catch (e5) {} }, 420);
    }
    return true;
  }

  function openCamSlot() {
    if (!roomOpen()) return false;
    var wasCh4 = inCh4();
    try {
      var st = window.rkTvState ? window.rkTvState() : null;
      if (st && st.solo && st.solo !== 'cam') { try { window.rkTvUnSolo(); } catch (e0) {} }
    } catch (e1) {}
    var r = null;
    try { if (window.rkTvOpenSlot) r = window.rkTvOpenSlot('cam', {}); } catch (e2) {}
    if (!r) { try { if (window.rkTvOpen) window.rkTvOpen('cam', {}); } catch (e3) {} }
    if (wasCh4) {
      setTimeout(function () { try { if (window.rkSplit && window.rkSplit.ch4) window.rkSplit.ch4(); } catch (e4) {} }, 260);
    }
    return true;
  }

  /* ══ ③ 문서 칸(요금·서류) 안쪽 전용 화면 — 세금계산서·명함·만능 문서·내 차 등록 ══ */
  var DV_TTL = {
    tax: '세금계산서 발행 도우미', card: '명함 저장', all: '만능 문서 만들기',
    car: '내 차 등록', check: '사고·출동 확인서', box: '내 서류 보관함'
  };
  var DV_DESC = {
    tax: '공급자·공급받는자·품목·금액을 적고 [복사]로 홈택스에 붙여 넣으세요. 만능카메라 사진도 됩니다.',
    card: '명함을 찍으면 이름·회사·전화·이메일을 읽어 연락처로 저장합니다.',
    all: '표준요금계산서·구난동의서·사고 확인서를 한 곳에서 만듭니다.',
    car: '자동차등록증 사진 한 장이면 차량 정보가 저절로 채워집니다.',
    check: '차량번호와 사고·작업 내용을 적어 확인서를 만듭니다.',
    box: '만든 서류를 차량번호로 찾아 다시 봅니다.'
  };
  var DV_HAND = { tax: 'tax', card: 'card', all: 'doc', car: 'car', check: 'consent', box: 'doc' };

  window.rkDocPaneView = function (tab) {
    var t = DV_TTL[tab] || '문서';
    var d = DV_DESC[tab] || '';
    var h = '<div class="vt-pad rk-dv" style="flex:1 1 auto;min-height:0">'
      + '<div class="vt-tabs rk-dv-tabs">'
      + '<button type="button" data-dvt="calc"' + (tab === 'calc' ? ' data-on="1"' : '') + '>요금</button>'
      + '<button type="button" data-dvt="consent"' + (tab === 'consent' ? ' data-on="1"' : '') + '>동의서</button>'
      + '<button type="button" data-dvt="tax"' + (tab === 'tax' ? ' data-on="1"' : '') + '>세금</button>'
      + '<button type="button" data-dvt="card"' + (tab === 'card' ? ' data-on="1"' : '') + '>명함</button>'
      + '<button type="button" data-dvt="all"' + (tab === 'all' ? ' data-on="1"' : '') + '>만능</button>'
      + '</div>'
      + '<div class="vt-scroll rk-dv-body" style="display:flex;flex-direction:column;gap:5px">'
      + '<b class="rk-dv-ttl">' + esc(t) + '</b>'
      + '<p class="vt-note rk-dv-desc">' + esc(d) + '</p>';
    if (tab === 'tax') {
      h += '<div class="rk-dv-fields">'
        + '<label><span>공급자 상호</span><input type="text" id="rk-dv-s-name" placeholder="상호" autocomplete="off"></label>'
        + '<label><span>공급받는자 상호</span><input type="text" id="rk-dv-b-name" placeholder="상호" autocomplete="off"></label>'
        + '<label><span>공급가액</span><input type="number" id="rk-dv-amount" placeholder="0" inputmode="numeric"></label>'
        + '</div>';
    }
    h += '<div class="vt-row">'
      + '<button type="button" class="vt-btn rk-mc-btn" data-dvact="hand" aria-label="만능카메라 — 사업자등록증·자동차등록증·손글씨·종이문서 자동입력"><svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-camera"/></svg> 만능카메라</button>'
      + '<button type="button" class="vt-btn teal" data-dvact="full">전체 화면 열기</button>'
      + '</div>'
      + '<p class="vt-note">이 칸은 4채널을 유지한 채 문서를 보여 줍니다. 크게 적으려면 [전체 화면 열기]를 누르세요.</p>'
      + '</div></div>';
    return h;
  };

  function openFullDoc(tab) {
    var prev = window.__rkAllowFull;
    window.__rkAllowFull = 1;
    try {
      if (tab === 'tax' && window.rkTaxOpen) window.rkTaxOpen(null);
      else if (tab === 'card' && window.rkCardOpen) window.rkCardOpen();
      else if (tab === 'all' && window.rkDocCenter) window.rkDocCenter('calc');
      else if (tab === 'check' && window.rkDocCenter) window.rkDocCenter('check');
      else if (tab === 'box' && window.rkDocCenter) window.rkDocCenter('box');
      else if (tab === 'car' && window.openCustReg) window.openCustReg();
      else if (tab === 'consent' && window.openConsent) window.openConsent();
      else if (window.openCalculator) window.openCalculator(0);
    } catch (e) {}
    setTimeout(function () { window.__rkAllowFull = prev; }, 300);
  }

  window.rkDocPaneBind = function (b, tab, rerender) {
    if (!b) return;
    try {
      b.querySelectorAll('[data-dvt]').forEach(function (bt) {
        bt.addEventListener('click', function () {
          var t = bt.getAttribute('data-dvt');
          if (typeof rerender === 'function') rerender({ tab: t });
        });
      });
      b.querySelectorAll('[data-dvact]').forEach(function (bt) {
        bt.addEventListener('click', function () {
          var a = bt.getAttribute('data-dvact');
          if (a === 'hand') {
            try { if (window.rkDocScan) window.rkDocScan(DV_HAND[tab] || 'note'); } catch (e0) {}
          } else if (a === 'full') {
            openFullDoc(tab);
          }
        });
      });
    } catch (e) {}
  };

  /* 서류 확대 열기 함수들이 대화방을 덮지 않도록 — 대화 중이면 멀티 칸으로 보낸다 */
  function wrapDocOpeners() {
    if (!window.__rkDocWrapDone) {
      var done = 0;
      function wrap(name, fn) {
        var f = window[name];
        if (typeof f !== 'function' || f.__rk665w || f.__rkb === 1) return;
        var w = function () {
          try {
            if (roomOpen() && !window.__rkAllowFull && !window._rkFinInDocPane) {
              if (fn()) return true;
            }
          } catch (e0) {}
          return f.apply(this, arguments);
        };
        w.__rk665w = 1;
        window[name] = w;
        done++;
      }
      wrap('rkTaxOpen', function () { return openDocPane('tax'); });
      wrap('rkCardOpen', function () { return openDocPane('card'); });
      wrap('rkDocCenter', function () { return openDocPane('all'); });
      wrap('openCustReg', function () { return openDocPane('car'); });
      wrap('openCalculator', function () { return openDocPane('calc'); });
      wrap('openConsent', function () { return openDocPane('consent'); });
      if (done) window.__rkDocWrapDone = 1;
      return done > 0;
    }
    return true;
  }
  try { wrapDocOpeners(); } catch (eW) {}
  setInterval(function () { try { wrapDocOpeners(); } catch (e) {} }, 700);

  /* ══ ④ 문서 시트 본문에 [만능카메라] 버튼 하나 (v674) ═════════════════════
     · 상단 머리줄(.fv-bar · .rkd-hd · .rg-head)에는 넣지 않는다 — 상단 바는 [← 이전으로]·제목·[닫기]만.
     · 각 문서 시트의 본문 액션 줄에 [만능카메라] 버튼을 하나 둔다(사진 한 장으로 자동입력).
     · 말·글로 "손글씨"라고 해도 그대로 열린다. */
  function mcBtn(kind, cls) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'rk-mc-btn ' + (cls || '');
    b.setAttribute('data-rk-mc', kind);
    b.setAttribute('aria-label', '만능카메라 — 사업자등록증·자동차등록증·손글씨·종이문서 자동입력');
    b.innerHTML = '<svg class="rk-ico" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#i-camera"/></svg><span>만능카메라</span>';
    b.addEventListener('click', function (ev) {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      try { if (window.rkDocScan) window.rkDocScan(kind); } catch (e) {}
    });
    return b;
  }
  function putMc(host, kind, cls, where) {
    if (!host) return;
    if (host.querySelector('.rk-mc-btn[data-rk-mc="' + kind + '"]')) return;
    var b = mcBtn(kind, cls);
    if (where === 'first' && host.firstChild) host.insertBefore(b, host.firstChild);
    else host.appendChild(b);
  }
  function injectHandsign() {
    /* 세금계산서 발행 도우미 — 본문 첫 버튼 줄 맨 앞에 */
    var taxRow = document.querySelector('#rkd-tax-body .rkd-btns');
    if (taxRow) putMc(taxRow, 'tax', 'rkd-btn', 'first');
    /* 명함 저장 — [명함 찍기]·[갤러리에서 고르기] 줄에 */
    var cardRow = document.querySelector('#rkd-card-body .rkd-gal');
    if (cardRow) putMc(cardRow, 'card', 'rkd-btn');
    /* 만능 문서 만들기 — 첫 버튼 줄 맨 앞에 */
    var docRow = document.querySelector('#rkd-doc-body .rkd-btns');
    if (docRow) putMc(docRow, 'doc', 'rkd-btn', 'first');
    /* 내 차 등록 — 등록증 사진 버튼 줄에 */
    var crRow = document.querySelector('#customer-reg-sheet .rg-ocr-btns');
    if (crRow) putMc(crRow, 'car', 'rg-ocr-btn');
    /* 업체·고객등록 — 사진 버튼 줄에 */
    var prRow = document.querySelector('#partner-reg-sheet .rg-ocr-btns');
    if (prRow) putMc(prRow, 'note', 'rg-ocr-btn');
  }
  setInterval(function () { try { injectHandsign(); } catch (e) {} }, 600);
  try { injectHandsign(); } catch (eH0) {}

  /* ══ ⑤ 하단 플로팅 말풍선(#rk-idle-tip)이 1·2·3 단추·입력칸을 덮지 않게 ═══ */
  window.rkPlaceIdleTip = function (el) {
    try {
      el = el || $('rk-idle-tip');
      if (!el) return;
      if (!roomOpen()) { el.style.bottom = ''; el.style.right = ''; return; }
      var steps = document.querySelector('#rk-vs .vt-steps');
      var inp = document.querySelector('#rk-vs .vt-inp');
      var dock = document.querySelector('#rk-vs .vs-dock');
      var target = null;
      if (steps && steps.offsetParent !== null) target = steps;
      if (!target && inp && inp.offsetParent !== null) target = inp;
      if (!target && dock) target = dock;
      if (!target) return;
      var r = target.getBoundingClientRect();
      var h = window.innerHeight || 852;
      /* 단추 줄 바로 위에 딱 붙여 띄운다(밑으로 12px 여유) */
      var bottom = Math.max(90, Math.round(h - r.top + 12));
      el.style.bottom = bottom + 'px';
      el.style.right = '8px';
      el.style.maxWidth = 'calc(100vw - 16px)';
    } catch (e) {}
  };
  (function watchTip() {
    var el = $('rk-idle-tip');
    if (!el) { setTimeout(watchTip, 500); return; }
    var was = false;
    function sync() {
      var on = el.classList.contains('on');
      if (on) window.rkPlaceIdleTip(el);
      was = on;
    }
    try { new MutationObserver(sync).observe(el, { attributes: true, attributeFilter: ['class', 'style'] }); } catch (e) {}
    sync();
  })();
  setInterval(function () {
    try {
      var el = $('rk-idle-tip');
      if (el && el.classList.contains('on')) window.rkPlaceIdleTip(el);
    } catch (e) {}
  }, 800);

  /* ══ ⑥ 말·글 한 마디 → 멀티 칸 자동 실행 (rkSmartCmd) ══════════════════ */
  var CLOSE_RE = /^(닫아|닫아줘|닫아주세요|닫아라|닫기|닫자|꺼|꺼줘|꺼주세요|꺼라|치워|치워줘|치워주세요|내려|내려줘|원래대로|원래대로해줘|그만볼래|그만봐|그만봐요|다닫아|모두닫아|전부닫아|그만|그만해|원래화면|원래화면으로|작게보여줘|축소|2분할|이분할|두분할|분할로복귀)$/;
  var CLOSE_TARGET = /(유튜브|유투브|네이버|내이버|네이바|초록창|검색창|인터넷|포털|웹|카메라|세금계산서|표준요금|요금|서류|동의서|명함|만능|문서|위치|지도|씨씨티비|cctv|라디오|영상|창|화면|칸|전부|모두|다)/;
  var CLOSE_VERB = /(닫|꺼|치워|내려|그만|숨겨|없애|원래대로|작게|축소)/;

  function has(s, re) { return re.test(s); }

  /* 레키 호출 이름 변형 — 내키/내 키/네키/래키/렉키 → 레키
     v672(#102654) — 실기기에서 "레키야"가 「백희야」·「내 거야」로 잘못 받아 적힌 로그가 있어 함께 부름말로 본다 */
  var WAKE_RE = /^(?:레키야|레키|렉키야|렉키|렉카야|레카야|레카|네키야|네키|내키야|내키|내가|래키야|래키|리키야|리키|레끼야|레끼|렉끼|레기|백희야|백희|백기야|백이야|배기야|내거야|내꺼야|내거|내꺼)/;

  var MOTION_PURE = [
    { re: /물구나무/, act: 'handstand', ms: 3200, tx: '자, 물구나무 한번 가볍게! 어때요, 멋지죠?' },
    { re: /덤블링|공중제비|공중한바퀴|한바퀴돌아|한바퀴돌려/, act: 'somersault', ms: 2800, tx: '통! 뛰어올라 공중에서 한 바퀴 덤블링!' },
    { re: /옆으로굴러|옆구르기|데굴데굴/, act: 'sideroll', ms: 3600, tx: '데굴데굴~ 옆으로 굴러 나갔다 돌아왔습니다!' },
    { re: /(바퀴|타이어).*(굴|돌)|바퀴굴려|바퀴돌려|바퀴돌려봐|다시돌려|굴려봐|굴려줘|굴려|달려봐|질주/, act: 'run', ms: 3400, tx: '부릉부릉! 바퀴를 신나게 굴려 볼게요!' },
    { re: /토끼|깡총|점프/, act: 'bunny', ms: 2800, tx: '깡총! 깡총! 깡총! 토끼처럼 세 번 뛰어 볼게요!' },
    { re: /경례|거수경례|충성/, act: 'salute', ms: 3000, tx: '충성! 레키, 경례합니다!' },
    { re: /일어서|일어나봐|일어나줘|기립/, act: 'stand', ms: 3200, tx: '차체를 쭉 펴고 일어섰어요! 어때요, 씩씩하죠?' },
    { re: /^(앉아|앉아줘|앉아봐|앉아요|앉자|편히앉아|앉아줄래)$/, act: 'sit', ms: 3200, tx: '편안히 앉았어요. 잠시 쉬어 갈게요.' },
    { re: /^(손|손줘|손줘봐|손내밀어|손내밀어봐|악수|악수해|악수해줘)$/, act: 'hand', ms: 3000, tx: '자, 타이어 손! 악수해요.' },
    { re: /^(발|발줘|발줘봐|발내밀어|발내밀어봐|뒷타이어줘|뒷타이어내밀어)$/, act: 'foot', ms: 3000, tx: '뒷타이어를 쭉~ 내밀어 볼게요!' },
    { re: /눈감아|눈을감아|눈가려|눈감고|잘자|쿨쿨/, act: 'sleep', ms: 3400, tx: '스윽… 눈 감고 잠깐 쉬어 볼게요.' },
    { re: /찡그려|찡그려봐|찡그|인상써|인상써봐|찌푸려|화나|짜증/, act: 'frown', ms: 3600, tx: '끙… 인상 한번 써 봤어요!' },
    { re: /크레인.*(올|들|올려|들어|올려봐|들어봐)/, act: 'craneup', ms: 3600, tx: '크레인 붐대를 번쩍 들어 올려요!' },
    { re: /오픈카|지붕열|뚜껑열|썬루프/, act: 'heat_open', ms: 5200, tx: '오픈카로 변신! 시원하게 달려 볼게요!' },
    { re: /(라이트|전조등|헤드라이트|쌍라이트|불).*(꺼|오프)/, act: 'lightsoff', ms: 1000, tx: '전조등을 껐어요.' },
    { re: /(라이트|전조등|헤드라이트|쌍라이트|불).*(켜|온)/, act: 'lights', ms: 1000, tx: '전조등을 켰어요!' },
    { re: /깜빡이|깜박이|비상등/, act: 'haz', ms: 1000, tx: '깜빡이를 켜 드릴게요!' },
    { re: /브레이크|뒤돌아|후진|뒤로가/, act: 'reverse', ms: 3000, tx: '브레이크등 켜고 뒤를 돌아봤어요!' },
    { re: /눈빠|눈이빠|놀라봐|띠용/, act: 'pope', ms: 1600, tx: '띠용~! 깜짝 놀랐어요!' },
    { re: /입맛|냠냠|맛있겠|군침|혀낼름/, act: 'lick', ms: 2800, tx: '냠냠~ 맛있는 냄새가 나네요!' },
    { re: /윙크|눈한쪽감아/, act: 'wink', ms: 2000, tx: '윙크! 저 잘 보이시죠?' },
    { re: /춤춰|춤한번|춤을|댄스|덩실|흥이/, act: 'play', ms: 3400, tx: '신나게 한 바퀴! 저 따라오세요.' },
    { re: /박수|짝짝|손뼉/, act: 'play', ms: 2800, tx: '짝짝짝! 박수 보내 드립니다!' },
    { re: /손흔들|인사해|인사한번|반가워|안녕/, act: 'wave', ms: 2600, tx: '안녕하세요! 레키예요!' },
    { re: /비오|비가오|비오네|비와|비맞|젖었/, act: 'wipe', ms: 3900, tx: '비 오네요, 얼굴 닦고 올게요. 빗길 미끄럼 조심하세요!' },
    { re: /눈오|눈와|눈이와|눈온다/, act: 'scarf', ms: 4200, tx: '눈이 오네요! 목도리 꼭 감고 서행하세요.' },
    { re: /춥|추워|추운|추워요/, act: 'breath', ms: 3800, tx: '손 호호 불어요. 따뜻하게 입으세요!' },
    { re: /덥|더워|더운|더워요/, act: 'fan', ms: 3900, tx: '부채질해 드릴게요. 시원하게 드세요!' },
    { re: /고마워|고맙|감사|최고|잘했|멋져|멋있|굿|따봉/, act: 'thumbs', ms: 2800, tx: '천만에요! 최고입니다!' },
    { re: /물털어|흔들어봐|부르르/, act: 'shake', ms: 1600, tx: '부르르 털어 볼게요!' }
  ];


  function isPureMotion(s, raw) {
    /* "물구나무 보여줘", "춤춰봐", "재롱 부려봐", "손 흔들어", "인사해" 같은 요청만 */
    var req = /(보여|춰|해|해줘|해봐|부려|틀어|해달라|주세요|줘|봐|하자|할래|켜|꺼|올려|돌려)/.test(s)
      || /(물구나무|재롱|박수|춤춰|인사해|손흔들|고마워|고맙|최고|잘했|멋져|안녕|반가워|비오네|눈온다|춥다|덥다|물털어|흔들어봐|경례|거수경례|충성|일어서|일어나|앉아|덤블링|공중제비|옆으로굴러|옆구르기|데굴데굴|토끼|깡총|점프|손|발|악수|라이트|전조등|불켜|불꺼|깜빡이|비상등|브레이크|뒤돌아|후진|오픈카|지붕열|눈감|찡그|인상|크레인|바퀴|타이어|눈빠|놀라|입맛|냠냠|맛있겠|군침|윙크)/.test(s);
    if (!req) return null;
    for (var i = 0; i < MOTION_PURE.length; i++) {
      if (MOTION_PURE[i].re.test(s)) return MOTION_PURE[i];
    }
    return null;
  }

  /* 말 속에 섞인 감정·상황 모션 — 답변(대화)은 그대로 이어 가게만 한다 */
  function moodHint(s) {
    if (/긴급|비상|위험|경광등|비상등/.test(s)) { playLive('alert', 6200); return; }
    if (/비오|비가오|비오네|비와/.test(s)) { playLive('wipe', 3900); return; }
    if (/눈오|눈와|눈이와|눈온다/.test(s)) { playLive('scarf', 4200); return; }
    if (/춥|추워|추운/.test(s)) { playLive('breath', 3800); return; }
    if (/덥|더워|더운/.test(s)) { playLive('fan', 3900); return; }
    if (/고마워|고맙|감사|최고|잘했|멋져|굿/.test(s)) { playLive('thumbs', 2800); return; }
    if (/안녕|반가워/.test(s)) { playLive('wave', 2600); return; }
    if (/요금|견적|얼마|비용/.test(s)) { playLive('explain', 4200); return; }
    if (/고민|생각해|어떻게할/.test(s)) { playLive('think', 3000); return; }
    if (/사고|긴급|출동/.test(s)) { playLive('alert', 6200); return; }
  }

  /* v711 — "둘만 얘기"는 문장 전체가 분명할 때만 1:1 대화 모드로. 일반 발화/오인식이 '둘만'을 포함해도 넘어가지 않게 */
  function aloneTalkFin(s) {
    if (!s || s.length > 30 || s.length < 4) return false;
    return /^(?:(?:다|싹|모두|전부)(?:지우고|치우고|닫고|비우고|꺼버리고|없애고|해버리고)?)?(?:우리|나랑|레키랑|너랑)?둘만(?:이랑|이|끼리)?(?:(?:얘기|이야기|대화)(?:하자|하자고|하자구|하자니까|해|해요|해줘|해줘요|해보자|해볼래|할래|할까|모드)?)?$/.test(s);
  }
  window.rkSmartCmd = function (raw, from) {
    var orig = String(raw == null ? '' : raw).trim();
    if (!orig) return false;
    var s = norm(orig);
    if (!s) return false;
    /* 부름말 떼기 */
    var sW = s.replace(WAKE_RE, '');
    if (!sW) return false;   /* 이름만 불렀다 — AI/기본 호출 응답에 맡긴다 */
    s = sW;

    /* 0) 방 상태 */
    var isRoom = roomOpen();

    /* ── ① 둘만의 대화 모드 ─────────────────────────────────────────── */
    if (/^(나랑|레키랑|같이)?(놀자|놀아줘|놀아봐|놀래|놀까)$/.test(s)
      || /^(나랑|우리|레키랑)?(얘기하자|얘기해|얘기해줘|이야기하자|이야기해|대화하자|대화해|수다떨자|수다떨어|수다떨래|수다)$/.test(s)
      || aloneTalkFin(s)
      || /(너랑나랑|너랑만|말동무|얘기상대|수다친구)/.test(s)
      || /(심심한데|심심하니까)(얘기|이야기|수다|대화)/.test(s)) {
      if (isRoom) {
        backToTwo();
        playLive('play', 3400);
        setTimeout(function () { playLive('handstand', 3000); }, 1200);
        reply('좋아요! 이제 우리 둘만 편하게 얘기해요. 오늘 하루 어땠어요? 뭐든 편하게 말 걸어 주세요.');
      } else {
        try { if (typeof window.rkVsOpen === 'function') window.rkVsOpen(); } catch (eOpen11) {}
        try { backToTwo(); } catch (eTwo11) {}
        reply('좋아요! 우리 둘만 얘기해요. 궁금한 거나 하고 싶은 이야기 편하게 말씀해 주세요.');
        playLive('wave', 2600);
      }
      return true;
    }

    /* ── ② 닫아 줘 / 2분할 복귀 ─────────────────────────────────────── */
    if (CLOSE_RE.test(s) || (CLOSE_VERB.test(s) && CLOSE_TARGET.test(s) && s.length <= 22 && !/열어|틀어|보여/.test(s))) {
      if (isRoom) {
        backToTwo();
        reply('네, 원래 2분할 화면으로 돌아왔어요. 위에는 레키, 아래는 우리 대화만 보여요.');
        return true;
      }
      /* 방 밖이면 열린 시트만 닫는다 */
      closeSheets();
      toast('창을 닫았습니다.');
      return true;
    }

    /* ── ③ 크게 보여 줘 / 전체화면 ──────────────────────────────────── */
    if (/(크게보여|크게보|크게틀|크게열|크게봐|확대해|확대해줘|확대좀|확대|키워줘|키워|잘안보여|잘안보임|전체화면|풀스크린|크게)/.test(s)
      && !/글씨|소리|목소리/.test(s)) {
      if (isRoom) {
        var tgt = '';
        if (/유튜브|유투브|영상/.test(s)) tgt = 'youtube';
        else if (/네이버/.test(s)) tgt = 'naver';
        else if (/카메라/.test(s)) tgt = 'cam';
        else if (/씨씨티비|cctv|도로/.test(s)) tgt = 'cctv';
        else if (/위치|지도/.test(s)) tgt = 'map';
        else if (/요금|계산|서류|동의서|세금|명함|문서/.test(s)) tgt = 'doc';
        else if (/라디오|음악/.test(s)) tgt = 'radio';
        if (!tgt) {
          var fo = document.querySelector('#vs-wall .vs-tv.rk-focus[data-app]');
          if (fo && !fo.classList.contains('rk-extra') && fo.getAttribute('data-app') !== 'main') tgt = fo.getAttribute('data-app');
        }
        if (!tgt) {
          var ap = contentApps();
          if (ap.length) tgt = ap[ap.length - 1];
        }
        if (tgt) {
          try { if (window.rkSplit && window.rkSplit.solo) window.rkSplit.solo(tgt); else if (window.rkTvSolo) window.rkTvSolo(tgt); } catch (e0) {}
          reply('네, 크게 보여 드릴게요. 원래대로 돌아가려면 "원래대로"라고 말씀해 주세요.');
          return true;
        }
        try { if (window.rkSplit && window.rkSplit.solo) window.rkSplit.solo('main'); } catch (e1) {}
        reply('레키 화면을 크게 보여 드릴게요.');
        return true;
      }
    }

    /* ── ④ 손글씨 → 문서 자동입력 ─────────────────────────────────────── */
    /*   "사진 찍어서 표준요금표에 넣어" · "손글씨 요금표에 등록해" · "종이 계산서 옮겨 적어" */
    var HQ_VERB = /(옮겨\s*적|옮겨\s*써|옮기|등록|넣어|읽어|채워|적어\s*줘|써\s*줘|뽑아)/;
    if (/손글씨|자필|노트사진|메모사진|쪽지|수첩|종이\s*계산서|종이\s*요금/.test(s)
      || (/사진.*(표준요금|요금표|계산서|문서|등록)/.test(s) && HQ_VERB.test(s))
      || (/(표준|요금|견인|구난|운임|국토|세금|홈택스|전자세금|종이).*(옮겨\s*적|옮겨\s*써|옮기)/.test(s))) {
      var hk = 'note';
      if (/세금계산서|부가세|홈택스|전자세금/.test(s)) hk = 'tax';
      else if (/표준|요금|계산서|견인|구난|국토|운임|견적/.test(s)) hk = 'calc';
      else if (/내차|자동차\s*등록증|등록증/.test(s)) hk = 'car';
      else if (/명함/.test(s)) hk = 'card';
      else if (/동의서|군한|군환|구남/.test(s)) hk = 'consent';
      else if (/만능|문서/.test(s)) hk = 'doc';
      try { if (window.rkDocScan) window.rkDocScan(hk); } catch (e0) {}
      reply('만능카메라를 열었어요. 사업자등록증·자동차등록증·손글씨·종이문서를 찍거나 고르시면 레키가 글자를 그대로 옮겨 적어 드려요.');
      return true;
    }

    /* ── ⑤ 문서 이름으로 열기 ─────────────────────────────────────────── */
    /* 세금계산서(홈택스용) — '세금 계산서' · '부가세' · '홈택스' · '전자세금계산서' */
    var TAX_WORD = /(세금계산서|세금계산|전자세금|부가세|부가가치세|홈택스|^세금)/;
    /* 차량 견인·구난 운임 요금 표준계산서 — 축약·변형·오인식까지 모두 */
    var STD_WORD = /(표준\s*계산서|표준\s*게산서|표준요금|요금\s*계산서|운임\s*계산서|운임\s*요금표|운임\s*요금|국토\s*부?\s*(요금표|계산서)|견인\s*요금표|견인\s*요금포|견인\s*계산서|차량\s*견인\s*요금표|차량\s*견인\s*구난\s*운임|구난\s*요금표|구난\s*요금포|구난\s*계산서|견인\s*구난\s*요금표|견인\s*구난\s*요금포|견인비\s*얼마|요금\s*계산기|견인요금계산기|청구서\s*양식|견인\s*요금|구난\s*요금|요금표|계산기)/;
    var DOC_WORD = /(구난\s*동의서|견인\s*동의서|구난\s*견인\s*동의서|작업\s*동의서|군한\s*동의서?|군환동|구남\s*동의서|동의서)/;
    if (TAX_WORD.test(s)) {
      if (isRoom) openDocPane('tax');
      else { try { window.__rkAllowFull = 1; window.rkTaxOpen(null); } catch (e0) {} }
      reply('세금계산서 발행 도우미를 열었어요. 공급자·공급받는자·금액을 적으면 칸마다 복사해서 홈택스에 바로 붙여 넣을 수 있어요.');
      return true;
    }
    if (STD_WORD.test(s)) {
      if (/등록|옮겨|넣어|사진|손글씨/.test(s)) {
        /* "표준요금표에 등록해" — 카메라로 찍어 손글씨를 공식 계산서로 옮긴다 */
        if (isRoom) { openDocPane('calc'); }
        setTimeout(function () { try { if (window.rkDocScan) window.rkDocScan('calc'); } catch (e0) {} }, 220);
        reply('차량 견인·구난 운임 요금 표준계산서 칸을 열고 손글씨·사진 자동 입력을 띄웠어요. 사진을 찍으면 레키가 금액을 옮겨 적어 드려요.');
        return true;
      }
      if (isRoom) openDocPane('calc');
      else { try { if (window.openCalculator) window.openCalculator(0); } catch (e1) {} }
      reply('차량 견인·구난 운임 요금 표준계산서를 열었어요. 톤수·거리·출동유형을 고르면 공식 양식표에 그대로 채워집니다.');
      return true;
    }
    if (DOC_WORD.test(s)) {
      if (isRoom) openDocPane('consent');
      else { try { if (window.openConsent) window.openConsent(); } catch (e0) {} }
      reply('구난동의서를 열었어요. 차주 서명·음성 동의까지 그 자리에서 받을 수 있어요.');
      return true;
    }
    /* 애매한 '계산서' — 세금/견인 구분이 없으면 어느 쪽인지 묻는다 */
    if (/계산서|청구서/.test(s)) {
      if (window.rkDocPickAsk) { try { if (window.rkDocPickAsk(s)) return true; } catch (eDP0) {} }
      reply('세금계산서(홈택스용)와 차량 견인·구난 운임 요금 표준계산서 중 어느 쪽으로 열어 드릴까요?');
      return true;
    }
    if (/만능문서|만능문서만들기|문서만들기|문서작성|새문서/.test(s)) {
      if (isRoom) openDocPane('all');
      else { try { window.__rkAllowFull = 1; if (window.rkDocCenter) window.rkDocCenter('calc'); } catch (e0) {} }
      reply('만능 문서를 열었어요. 표준요금계산서·구난동의서·사고 확인서를 한 곳에서 만들 수 있어요.');
      return true;
    }
    if (/명함/.test(s)) {
      if (isRoom) openDocPane('card');
      else { try { window.__rkAllowFull = 1; if (window.rkCardOpen) window.rkCardOpen(); } catch (e0) {} }
      reply('명함 저장 칸을 열었어요. 명함을 찍으면 이름·회사·전화를 읽어 연락처로 저장해 드려요.');
      return true;
    }
    if (/내차등록|차량등록|등록증등록/.test(s)) {
      if (isRoom) openDocPane('car');
      else { try { if (window.openCustReg) window.openCustReg(); } catch (e0) {} }
      reply('내 차 등록을 열었어요. 자동차등록증을 찍으면 차량번호·차종이 저절로 채워져요.');
      return true;
    }
    if (/확인서/.test(s) && (/(사고|출동|만들|작성|열어)/.test(s) || /^확인서(좀|줘|보여줘)?$/.test(s))) {
      if (isRoom) openDocPane('check');
      else { try { window.__rkAllowFull = 1; if (window.rkDocCenter) window.rkDocCenter('check'); } catch (e0) {} }
      reply('사고·출동 확인서를 열었어요. 차량번호와 내용을 적으면 바로 서류로 만들어 드려요.');
      return true;
    }

    /* ── ⑥ 일상어 → 현장 카메라·요금·위치·CCTV·날씨·영상·라디오 ─────────── */
    /* 고장·사고 현장 */
    if (/(차가?퍼졌|차퍼졌|퍼졌는데|시동안걸|시동이안걸|밧데리|배터리|방전|펑크|타이어터|타이어가터|바퀴빠|도랑빠|도랑에빠|미끄러졌|미끄러|접촉사고|사고났|사고가났|차긁|긁혔|연기나|기름떨어|문잠겼|열쇠)/.test(s)) {
      if (isRoom) openCamSlot();
      playLive('alert', 6200);
      reply('많이 놀라셨겠어요. 현장 카메라를 열었어요. 차가 잘 보이게 비추고 "찍어"라고 하시면 제가 보고 바로 안내해 드려요. 위험하면 비상등 켜고 가드레일 밖으로 대피해 주세요.');
      return true;
    }
    if (/(내차좀봐|내차봐|사진봐|사진봐줘|사진보여|이거뭐야|찍어봐|찍어줘|차좀봐)/.test(s)) {
      if (isRoom) openCamSlot();
      reply('현장 카메라를 열었어요. 보고 싶은 곳을 비추고 "찍어"라고 하시면 레키가 바로 읽고 답해 드려요.');
      return true;
    }
    /* 요금·견적·비용 */
    if (/(얼마|요금|견인비|비용|견적|돈얼마|비싼가|비싸|영수증)/.test(s)) {
      if (isRoom) openDocPane('calc');
      playLive('explain', 4200);
      reply('예상 견인요금 계산서를 열었어요. 차종(톤수)과 거리만 고르시면 국토교통부 표준요금으로 바로 계산해 드려요. 차량 정보를 말씀하셔도 돼요.');
      return true;
    }
    /* 위치·길·CCTV */
    if (/(나지금어디|지금어디|여기어디|내위치|현위치|어디야|어디에있|몇분걸려|언제와|얼마나걸려)/.test(s)) {
      if (isRoom) { openSlot('map', {}); try { if (window.rkTrafficNudgeSoon) window.rkTrafficNudgeSoon(); } catch (eTN0) {} }
      reply('지금 위치 화면을 열었어요. 지도에 내 자리가 표시되고, 가까운 도로 CCTV도 바로 볼 수 있어요.');
      return true;
    }
    if (/(막혀|막히|도로상황|고속도로|길막힌|교통|정체|cctv|씨씨티비|주변도로)/.test(s)) {
      if (isRoom) { openSlot('cctv', {}); try { if (window.rkTrafficNudgeSoon) window.rkTrafficNudgeSoon(); } catch (eTN1) {} }
      reply('도로 CCTV 칸을 열었어요. 가장 가까운 곳부터 바로 재생되며, 도로명이나 IC 이름을 말씀하셔도 찾아 드려요.');
      return true;
    }
    if (/(비오나|비와|비가와|눈오나|눈와|날씨|기온|추워|더워|미세먼지)/.test(s)) {
      if (isRoom) openSlot('wx', {});
      moodHint(s);
      reply('날씨·노면 칸을 열었어요. 이 칸에서 지금 날씨와 도로 상태를 바로 확인하실 수 있어요.');
      return true;
    }
    /* 영상·음악 */
    if (/라디오|음악방송|음악틀|노래틀|트로트/.test(s) || /^라디오$/.test(s)) {
      if (isRoom) openSlot('radio', {});
      playLive('play', 2800);
      reply('라디오·음악 칸을 열었어요. 듣고 싶은 방송을 톡 누르면 바로 나와요.');
      return true;
    }
    var NAVER_WORD = /(네이버|내이버|네이바|네이보|네버|초록창|인터넷|검색창|포털|웹검색)/;
    var NAVER_ACT = /(열|켜|봐|보여|검색|찾아|띄|오픈|틀어|열대|열데)/;
    if (!NAVER_WORD.test(s) && /(심심해|심심한데|유튜브|유투브|영상틀|영상보여|영상좀|뉴스|티비|tv|노래|뮤직)/.test(s)) {
      var yq = '';
      var mm = orig.match(/유튜브\s*(.+)$/) || orig.match(/(?:영상|노래)\s*(?:틀어|보여|찾아)?\s*(.*)$/);
      if (mm && mm[1]) yq = String(mm[1]).trim();
      /* v775 — 검색어 다듬기(사장님 실측 #221): "유튜브에서 김범용 겨울비는 내리고 검색" → "김범용 겨울비는 내리고"
         (예전에는 급 "에서 … 검색" 으로 잡혀 엉뚱한 결과가 나왔다) */
      try {
        if (typeof window.rkWebQ === 'function') yq = window.rkWebQ(yq);
        else {
          yq = yq.replace(/^(에서부터|에서|으로부터|으로|로부터|에|로)\s*/, '')
            .replace(/(검색해\s*줘|검색|찾아\s*줘|찾아|틀어\s*줘|틀어|들려\s*줘|들려|보여\s*줘|보여|재생|좀|바로)\s*$/, '')
            .replace(/\s+/g, ' ').trim();
        }
      } catch (eWQ) {}
      if (isRoom) {
        if (yq) openSlot('youtube', { q: yq });
        else openSlot('youtube', {});
      }
      playLive('play', 2800);
      reply(yq ? ('유튜브 칸을 열고 "' + yq + '" 찾아볼게요. 카드를 톡 누르면 이 칸에서 바로 재생돼요.')
        : '유튜브 칸을 열었어요. 보고 싶은 영상을 말하거나 카드를 톡 누르면 이 칸에서 바로 재생돼요.');
      return true;
    }
    /* 네이버·검색 — 오타·변수(내이버·네이바·초록창·인터넷·검색창·포털·웹검색·찾아봐 줘 …) 모두 내장 검색 칸 */
    if (/^(찾아봐|찾아봐줘|찾아줘|검색해줘|검색해|검색)$/.test(s)
        || (NAVER_WORD.test(s) && (NAVER_ACT.test(s) || s.length <= 7 || /(창|열대|열데)$/.test(s)))) {
      var nq = orig.replace(/^\s*(레키야|레키|렉키야|렉키|렉카야|네키야|네키|내키야|내키|래키야|래키|리키야|레끼|백희야|백희|백기야|백이야|배기야|내거야|내꺼야|내거|내꺼)\s*/, '');
      nq = nq.replace(/^\s*(네이버|내이버|네이바|네이보|네버|초록창|인터넷|검색창|포털|웹\s*검색|웹)\s*/i, '');
      nq = nq.replace(/^\s*(에서|로|창|에서는)\s*/, '');
      nq = nq.replace(/\s*(에서|로)?\s*(검색해\s*줘|검색해|검색|찾아\s*봐\s*줘|찾아\s*봐|찾아\s*줘|찾아|열어\s*줘|열어\s*주세요|열어\s*주세여|열어|열대도|열데도|열어봐|열어\s*봐|켜\s*줘|켜|봐\s*줘|봐|보여\s*줘|보여|띄워\s*줘|띄워|오픈|창)\s*$/, '');
      nq = nq.replace(/\s+/g, ' ').trim();
      if (/^(검색|창|열어|켜|봐|줘|인터넷|웹|네이버|내이버|네이바|초록창|검색창|포털|열대도)$/.test(nq)) nq = '';
      if (isRoom) openSlot('naver', nq ? { q: nq } : {});
      reply(nq ? ('네이버 칸에서 "' + nq + '" 찾아볼게요.') : '네이버 검색 칸을 열었어요. 검색어를 말씀하시면 이 칸에서 바로 찾아 드려요.');
      return true;
    }
    if (/^유튜브$/.test(s)) {
      if (isRoom) openSlot('youtube', {});
      reply('유튜브 칸을 열었어요.');
      return true;
    }

    /* ── ⑦ 카메라 열기·찍기 ─────────────────────────────────────────── */
    if (/(카메라열|카메라켜|카메라실행|카메라보여|카메라화면|현장카메라|카메라준비|카메라띄|카메라오픈)/.test(s)
      || /^카메라(좀|한번)?(줘|켜줘|열어줘|보여줘|띄워줘)?$/.test(s)) {
      if (isRoom) openCamSlot();
      reply('현장 카메라를 열었어요. 차가 잘 보이게 비추고 "찍어"라고 하시면 제가 보고 바로 답해 드려요.');
      return true;
    }
    if (/(카메라)?찍어|사진찍|한장찍|찍어서봐|찍어서보|캡처|스냅/.test(s)) {
      if (isRoom) {
        if (!/카메라찍|사진찍|찍어서봐|찍어서보|한장찍|캡처|스냅/.test(s) && /^찍어/.test(s)) {
          /* base 명령에게 맡긴다 — 카메라 칸 열고 촬영·판독 */
          return false;
        }
        openCamSlot();
        setTimeout(function () {
          try {
            var btn = document.querySelector('#vs-tv-cam [data-c="shot"]');
            if (btn) btn.click();
          } catch (e0) {}
        }, 1000);
        reply('현장 카메라로 한 장 찍어서 바로 읽어 볼게요.');
        return true;
      }
    }
    if (/(cctv|씨씨티비)/.test(s)) {
      if (isRoom) openSlot('cctv', {});
      reply('도로 CCTV 칸을 열었어요.');
      return true;
    }
    if (/^(지도|지도열어|지도보여|지도좀)$/.test(s) || /(지도열|지도보여|지도켜)/.test(s)) {
      if (isRoom) openSlot('map', {});
      reply('실시간 위치·지도 칸을 열었어요.');
      return true;
    }
    if (/(이용설명서|설명서|사용법|메뉴얼|매뉴얼)/.test(s)) {
      if (isRoom) openSlot('guide', {});
      reply('이용설명서 칸을 열었어요.');
      return true;
    }

    /* ── ⑧ 순수 모션 요청 ───────────────────────────────────────────── */
    var pm = isPureMotion(s, orig);
    if (pm) {
      /* v691 — 새 모션·라이트·비상등·브레이크·표정 명령을 실제로 실행 */
      try {
        if (pm.act === 'lights') { if (window.rkLip677 && rkLip677.lights) rkLip677.lights(true); reply(pm.tx); return true; }
        if (pm.act === 'lightsoff') { if (window.rkLip677 && rkLip677.lights) rkLip677.lights(false); reply(pm.tx); return true; }
        if (pm.act === 'haz') {
          var offH = /(꺼|오프|끄)/.test(s) || /꺼/.test(orig);
          if (window.rkLip677 && rkLip677.hazard) rkLip677.hazard(!offH);
          reply(offH ? '깜빡이를 껐어요.' : '깜빡이를 켰어요! 탁탁탁!');
          return true;
        }
        if (pm.act === 'pope') { if (window.rkLip677 && rkLip677.expr) rkLip677.expr('pope', 1500); reply(pm.tx); return true; }
        if (pm.act === 'lick') { if (window.rkLip677 && rkLip677.expr) rkLip677.expr('lick', 2800); reply(pm.tx); return true; }
        if (pm.act === 'reverse') { if (window.rkLip677 && rkLip677.brake) rkLip677.brake(3000); playLive('reverse', pm.ms); reply(pm.tx); return true; }
      } catch (eAct) {}
      playLive(pm.act, pm.ms);
      reply(pm.tx);
      return true;
    }

    /* 그 밖의 말 — 말 속 상황에 맞는 모션만 살짝 얹고 AI 답변에 맡긴다 */
    try { moodHint(s); } catch (eM) {}
    return false;
  };

  /* ══ ⑦ 응답·명령 입구에 smartCmd 연결 ══════════════════════════════════ */
  /* 모듈이 늦게 올라와도 한 번 더 감싼다(직접 패치한 곳과 겹쳐도 안전) */
  function hookFn(name, tag) {
    var f = window[name];
    if (typeof f !== 'function' || f.__rkSmartW || f.__rkb === 1) return false;
    var w = function () {
      try {
        if (window.rkSmartCmd && window.rkSmartCmd(arguments[0], tag)) return true;
      } catch (e0) {}
      return f.apply(this, arguments);
    };
    w.__rkSmartW = 1;
    window[name] = w;
    return true;
  }
  /* 직접 패치(respond/rkTvVoiceCmd/docCmd)가 최우선 — 여기서는 보조 */
  setTimeout(function () {
    try { hookFn('rkVsVoiceCmd', 'vs'); } catch (e) {}
  }, 800);

  /* ══ ⑧ 선제 안내(레키가 먼저 말 걸기) ══════════════════════════════════ */
  var NUDGE_SEEN = {};
  var nudgeTimer = 0;
  function nudgeHide() {
    var el = $('rk-nudge');
    if (el) el.classList.remove('on');
  }
  window.rkNudgeHide = nudgeHide;
  window.rkNudge = function (text, key, ms) {
    try {
      if (!roomOpen()) return false;
      if (key) {
        if (NUDGE_SEEN[key]) return false;
        NUDGE_SEEN[key] = 1;
      }
      try { if (window.rkIdleTipHide) window.rkIdleTipHide(); } catch (e0) {}
      var el = $('rk-nudge');
      if (!el) {
        el = document.createElement('div');
        el.id = 'rk-nudge';
        el.setAttribute('role', 'status');
        el.setAttribute('aria-live', 'polite');
        document.body.appendChild(el);
      }
      el.innerHTML = '<img src="assets/opt/rekki-3d-pin-160.webp?v=600" alt="" aria-hidden="true" loading="lazy">'
        + '<span>' + esc(text) + '</span>'
        + '<button type="button" aria-label="안내 닫기"></button>';
      var btn = el.querySelector('button');
      if (btn) btn.onclick = function (ev) { try { ev.stopPropagation(); } catch (e1) {} nudgeHide(); };
      el.onclick = function (ev) { try { ev.stopPropagation(); } catch (e2) {} nudgeHide(); try { if (window.rkModePanelOpen) window.rkModePanelOpen('tip'); } catch (e3) {} };
      el.classList.add('on');
      try { window.rkPlaceIdleTip(el); } catch (e4) {}
      clearTimeout(nudgeTimer);
      nudgeTimer = setTimeout(nudgeHide, ms || 12000);
      return true;
    } catch (e) { return false; }
  };

  /* ⑧-1 날씨(비·눈·결빙) — 상담방에 들어오거나 날씨가 바뀌면 먼저 한 마디 */
  function weatherNudge() {
    try {
      if (!roomOpen()) return;
      var v = $('rk-vs');
      var wx = v ? String(v.getAttribute('data-wx') || '') : '';
      if (wx === 'rain') nudge('지금 비가 와서 노면이 미끄러워요. 타이어·안전 주의하세요!', 'wx-rain');
      else if (wx === 'snow') nudge('지금 눈이 와서 노면이 미끄러워요. 타이어·안전 주의하세요!', 'wx-snow');
    } catch (e) {}
  }
  (function watchWx() {
    var v = $('rk-vs');
    if (!v) { setTimeout(watchWx, 500); return; }
    try {
      new MutationObserver(function () {
        if (roomOpen()) setTimeout(weatherNudge, 600);
      }).observe(v, { attributes: true, attributeFilter: ['data-wx'] });
    } catch (e0) {}
  })();

  /* ⑧-2 계산기·요금표 화면에서 5초 이상 입력 없이 머물면 먼저 묻는다 */
  var lastUserAct = Date.now();
  ['pointerdown', 'keydown', 'input', 'touchstart'].forEach(function (ev) {
    try { document.addEventListener(ev, function () { lastUserAct = Date.now(); }, true); } catch (e) {}
  });
  function isCalcOpen() {
    try {
      var fv = $('fold-view');
      if (fv && !fv.hidden) {
        var t = $('fv-title');
        if (t && /계산|요금/.test(t.textContent || '')) return true;
        if ($('calc-box') && fv.contains($('calc-box'))) return true;
      }
      var doc = $('vs-tv-doc');
      if (doc && !doc.hidden) {
        var r = doc.getBoundingClientRect();
        if (r.width < 10 || r.height < 10) return false;
        if (doc.querySelector('.rk-dv')) return false;    /* 세금계산서·명함 등 다른 문서 칸 */
        var on = doc.querySelector('.vt-tabs [data-on], .vt-tabs [data-on="1"]');
        if (on && /구난|동의서/.test(on.textContent || '')) return false;
        return true;
      }
    } catch (e) {}
    return false;
  }
  var calcIdleAt = 0;
  setInterval(function () {
    try {
      if (!roomOpen()) { calcIdleAt = 0; return; }
      if (!isCalcOpen()) { calcIdleAt = 0; return; }
      var now = Date.now();
      if (now - lastUserAct < 5000) return;
      if (NUDGE_SEEN['calc-idle-' + Math.floor(now / 60000)]) return;
      /* 5초 넘게 조용하면 한 번만 */
      NUDGE_SEEN['calc-idle-' + Math.floor(now / 60000)] = 1;
      if (window.rkNudge) window.rkNudge('톤수나 차종만 말씀하시면 제가 바로 계산해 드릴까요?', '', 11000);
    } catch (e) {}
  }, 1000);

  /* ⑧-3 위치·CCTV 를 찾아보면 인근 정체·주의 구간 안내 (한 세션 한 번) */
  window.rkTrafficNudgeSoon = function () {
    try {
      if (!roomOpen()) return;
      if (NUDGE_SEEN['traffic-once']) return;
      setTimeout(function () {
        try {
          if (!roomOpen() || NUDGE_SEEN['traffic-once']) return;
          if (window.rkNudge && window.rkNudge('근처 구간 정체·주의 구간이 있어요. 확인해 볼까요?', 'traffic-once', 11000)) {}
        } catch (e0) {}
      }, 1500);
    } catch (e) {}
  };
  /* 위치·CCTV 칸을 손으로 눌러 열었을 때도 한 번 */
  try {
    document.addEventListener('click', function (ev) {
      try {
        if (!roomOpen()) return;
        var t = ev.target;
        var pane = t && t.closest ? t.closest('#vs-wall > .vs-tv[data-app]') : null;
        if (!pane) return;
        var a = pane.getAttribute('data-app');
        if (a === 'cctv' || a === 'map') window.rkTrafficNudgeSoon();
      } catch (e1) {}
    }, true);
  } catch (e2) {}

  /* 상담방에 들어오면 날씨 안내 한 번 + 선제 안내 위치 다시 맞춤 */
  (function observeOpenNudge() {
    var v = $('rk-vs');
    if (!v) { setTimeout(observeOpenNudge, 500); return; }
    var was = roomOpen();
    try {
      new MutationObserver(function () {
        var on = roomOpen();
        if (on && !was) {
          setTimeout(function () { weatherNudge(); try { var n = $('rk-nudge'); if (n && n.classList.contains('on')) window.rkPlaceIdleTip(n); } catch (e0) {} }, 1800);
          try {
            var t = $('rk-nudge');
            if (t && t.classList.contains('on')) { t.classList.remove('on'); }
          } catch (e1) {}
        }
        was = on;
      }).observe(v, { attributes: true, attributeFilter: ['hidden', 'class'] });
    } catch (e2) {}
    if (was) setTimeout(weatherNudge, 1800);
  })();


  window.rkFin = { openSlot: openSlot, openDoc: openDocPane, two: backToTwo, unmute: ensureUnmuted };
})();
