/* ══════════════════════════════════════════════════════════════════════════
   v793 — 만능카메라 결함 수리 + 현장 출동 표준 세트 (사장님 확정 2026-12-18)
     ① 예약 녹화 판 — 열자마자 0초에 접힘(셔터·특이사항이 바로 눌린다)
     ② 현장 출동 표준 세트 [현장 4컷·ERP]
        · 계기판 4컷(필수) ① 출동 0.0km ② 현장 도착 ③ 견인 출발 0.0km ④ 입고 도착
          → 숫자 자동 판독 → 출동/견인 거리 자동 계산
        · 차량·하체 기본 4컷 ① 번호판(앞·뒤) ② 액슬샤프트 탈착 ③ 기타 하체·구난
        · 구난·중장비(크레인·윈치) + `+ 추가 장면 보태기`(1~2장씩 끊어서 추가 → 모자란 것만 보충)
        · 결과 카드 항목별 신뢰도(높음/보통/낮음) · 번호판 확대·수정 → rkLearnLog
        · [표준요금 계산] [구난동의서 채우기] [ERP 규격 정리] 로 바로
     ③ 사업자등록증·손글씨 표 — 구조화 필드 + 표 행/열 원문 (rkCamOcrFill / rkCamOcrAsk)
     ④ 레이저 포인터(rkLaserPoint) — 레키가 여는 메뉴·버튼·방을 늘 가리킨다
     ⑤ 로딩 표시 — 화면 전환·API 대기 중 «로딩 중입니다 · 잠시만 기다려 주세요» + 스피너
   이모지 금지 — 그림문자 없이 도형과 SVG 만.
   ══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  if (global.__rkCam793) return;
  global.__rkCam793 = 1;

  var V = '793';
  var API = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var FKEY = 'rk-field-v1';

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return [].slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function toast(m) { try { if (global.setToast) global.setToast(m); else if (global.toast) global.toast(m); } catch (e) {} }
  function shown(el) {
    if (!el || el.hidden) return false;
    try { if (getComputedStyle(el).display === 'none') return false; } catch (e) {}
    var r = el.getBoundingClientRect();
    return r.width > 4 && r.height > 4;
  }

  /* ══ ⑤ 로딩 표시 ═══════════════════════════════════════════════════════ */
  var LD = { n: 0, at: 0, t: 0 };
  function loadEl() {
    var el = $('rk-load793');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'rk-load793';
    el.hidden = true;
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.innerHTML = '<span class="rkl-sp" aria-hidden="true"></span><span id="rk-load793-tx">로딩 중입니다 · 잠시만 기다려 주세요</span>';
    (document.body || document.documentElement).appendChild(el);
    return el;
  }
  function loadStart(msg) {
    LD.n++;
    LD.at = Date.now();
    var el = loadEl();
    var tx = $('rk-load793-tx');
    if (tx && msg) tx.textContent = msg;
    clearTimeout(LD.t);
    LD.t = setTimeout(function () {
      if (LD.n > 0) { el.hidden = false; try { el.classList.add('on'); } catch (e) {} }
    }, 260);
  }
  function loadEnd() {
    LD.n = Math.max(0, LD.n - 1);
    if (LD.n > 0) return;
    clearTimeout(LD.t);
    var el = $('rk-load793');
    if (!el) return;
    try { el.classList.remove('on'); } catch (e) {}
    setTimeout(function () { if (LD.n <= 0 && el) el.hidden = true; }, 220);
  }
  global.rkLoadingStart = loadStart;
  global.rkLoadingEnd = loadEnd;
  global.rkLoading = function () { return LD.n > 0; };
  /* 안전장치 — 응답이 끝내 안 오는 요청 때문에 스피너가 계속 떠 있지 않게 */
  try {
    setInterval(function () {
      if (LD.n > 0 && Date.now() - LD.at > 20000) {
        LD.n = 0;
        var el = $('rk-load793');
        if (el) { try { el.classList.remove('on'); } catch (e) {} el.hidden = true; }
      }
    }, 3000);
  } catch (eW) {}

  /* ── API 호출은 자동으로 로딩 표시 ── (앱 Worker 호출만) */
  try {
    if (!global.__rkFetchWrap793 && typeof global.fetch === 'function') {
      global.__rkFetchWrap793 = 1;
      var origFetch = global.fetch;
      global.fetch = function (input, init) {
        var url = '';
        try { url = (typeof input === 'string') ? input : (input && input.url) || ''; } catch (e) {}
        var watch = /\/api\/vision|\/api\/place-search/.test(url);
        if (!watch) return origFetch.apply(this, arguments);
        loadStart();
        var pr;
        try { pr = origFetch.apply(this, arguments); } catch (e2) { loadEnd(); throw e2; }
        return pr.then(function (r) { loadEnd(); return r; }, function (e3) { loadEnd(); throw e3; });
      };
    }
  } catch (eF) {}

  /* ══ ④ 레이저 포인터 ═══════════════════════════════════════════════════ */
  function laserEl() {
    var el = $('rk-laser793');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'rk-laser793';
    el.hidden = true;
    (document.body || document.documentElement).appendChild(el);
    return el;
  }
  var LZ_T = 0;
  function rkPointAt(target) {
    try {
      var el = target;
      if (typeof target === 'string') el = q(target);
      if (!el || !shown(el)) return false;
      var r = el.getBoundingClientRect();
      var host = laserEl();
      host.innerHTML = '<span class="rklz-beam"></span><span class="rklz-ring"></span><span class="rklz-dot"></span>';
      host.hidden = false;
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var dot = q('.rklz-dot', host), ring = q('.rklz-ring', host), beam = q('.rklz-beam', host);
      if (dot) { dot.style.left = cx + 'px'; dot.style.top = cy + 'px'; }
      if (ring) { ring.style.left = cx + 'px'; ring.style.top = cy + 'px'; }
      if (beam) {
        var bx = (global.innerWidth || 393) / 2, by = (global.innerHeight || 852) * 0.62;
        var dx = cx - bx, dy = cy - by;
        var len = Math.sqrt(dx * dx + dy * dy);
        beam.style.width = len + 'px';
        beam.style.transform = 'rotate(' + Math.atan2(dy, dx) + 'rad)';
        beam.style.left = bx + 'px'; beam.style.top = by + 'px';
      }
      el.classList.add('rk-point-hit');
      setTimeout(function () { try { el.classList.remove('rk-point-hit'); } catch (e) {} }, 1400);
      clearTimeout(LZ_T);
      LZ_T = setTimeout(function () { try { host.hidden = true; host.innerHTML = ''; } catch (e) {} }, 1500);
      return true;
    } catch (e) { return false; }
  }
  global.rkLaserPoint = rkPointAt;
  global.rkPointAt = rkPointAt;

  /* 마지막으로 누른 곳 — 레키가 그 단추로 레이저를 쏜다 */
  var LAST = null;
  try {
    document.addEventListener('pointerdown', function (ev) { LAST = ev.target || null; }, true);
  } catch (e0) {}
  var POINT_MAP = [
    ['rklaSetStyle', function (k) { return q('.rkrs-b[data-room="' + k + '"]') || q('.rkla-sw-btn[data-style="' + k + '"]'); }],
    ['rkCamOpen', function () { return LAST; }],
    ['openVisionSheet', function () { return LAST; }],
    ['openCalculator', function () { return LAST; }],
    ['openConsent', function () { return LAST; }],
    ['rkTaxOpen', function () { return LAST; }],
    ['rkDocScan', function () { return LAST; }],
    ['openCctvSheet', function () { return LAST; }],
    ['rkCctvOpen', function () { return LAST; }],
    ['rkVsOpen', function () { return LAST; }],
    ['openAdminSheet', function () { return LAST; }],
    ['openGuideSheet', function () { return LAST; }],
    ['rkSettleOpen', function () { return LAST; }],
    ['rkErpOpen', function () { return LAST; }],
    ['openLocSheet', function () { return LAST; }],
    ['rkDocScanOpen', function () { return LAST; }]
  ];
  function wrapPointers() {
    for (var i = 0; i < POINT_MAP.length; i++) {
      (function (name, pick) {
        var fn = global[name];
        if (typeof fn !== 'function' || fn.__rkPoint793) return;
        var w = function () {
          try { var t = pick.apply(null, arguments); if (t) rkPointAt(t); } catch (e) {}
          return fn.apply(this, arguments);
        };
        w.__rkPoint793 = 1;
        try { w.__rkOrig = fn; global[name] = w; } catch (e) {}
      })(POINT_MAP[i][0], POINT_MAP[i][1]);
    }
  }

  /* ══ ① 예약 녹화 — 기본 접힘 ═══════════════════════════════════════════ */
  function schedSync() {
    var card = q('#cam-sheet .cam-card');
    if (!card) return;
    /* 사용자가 막대바의 [예약 녹화] 칩으로 직접 펼쳤을 때만 보인다(rk-sched-open).
       기본은 언제나 접힘 — 열자마자 0초에 셔터·특이사항이 바로 눌린다. */
    if (card.classList.contains('rk-camfold') && card.classList.contains('rk-sched-open')) card.classList.remove('rk-sched-open');
    var chip = q('#rkq-cam-bar [data-rkqcam="sched"]');
    if (chip) {
      var on = card.classList.contains('rk-sched-open');
      chip.classList.toggle('on', on);
      chip.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }
  function camOpenHook() {
    var orig = global.rkCamOpen;
    if (typeof orig !== 'function' || orig.__rkSched793) return;
    var w = function () {
      var card = q('#cam-sheet .cam-card');
      if (card) card.classList.remove('rk-sched-open');
      var up = function () {
        var sh = $('cam-sheet');
        if (sh && !sh.hidden) sh.classList.add('rkq');
      };
      /* 열리는 순간부터 20ms 마다 올린다 — 판이 보이는 그 프레임부터 셔터가 눌린다 */
      var n = 0;
      var iv = setInterval(function () { up(); if (++n > 60) clearInterval(iv); }, 20);
      var r = orig.apply(this, arguments);
      up();
      setTimeout(function () { clearInterval(iv); up(); }, 1300);
      setTimeout(schedSync, 120);
      return r;
    };
    w.__rkSched793 = 1;
    try { global.rkCamOpen = w; } catch (e) {}
  }

  /* ══ ② 현장 출동 표준 세트 ═════════════════════════════════════════════ */
  var SLOTS = [
    { id: 'odo1', sec: 'odo', n: '①', t: '출동 0.0km', s: '출발 전 계기판(0.0)', kind: 'odo' },
    { id: 'odo2', sec: 'odo', n: '②', t: '현장 도착 km', s: '현장 도착 계기판', kind: 'odo' },
    { id: 'odo3', sec: 'odo', n: '③', t: '견인 출발 0.0km', s: '견인 시작 계기판(0.0)', kind: 'odo' },
    { id: 'odo4', sec: 'odo', n: '④', t: '입고 도착 km', s: '입고 도착 계기판', kind: 'odo' },
    { id: 'plateF', sec: 'car', n: '①', t: '번호판 · 앞', s: '정상은 앞·뒤 2장', kind: 'plate' },
    { id: 'plateR', sec: 'car', n: '②', t: '번호판 · 뒤', s: '앞 파손 시 이걸로', kind: 'plate' },
    { id: 'axle', sec: 'car', n: '③', t: '액슬샤프트 탈착', s: '하체 작업 근접', kind: 'under' },
    { id: 'under', sec: 'car', n: '④', t: '기타 하체·구난', s: '핸들교정·챔버·에어라인', kind: 'under' },
    { id: 'cargo', sec: 'car', n: '⑤', t: '③ 적재물 · 윙 열림', s: '적재 여부 · 윙 열림 · 적재 톤수', kind: 'cargo' },
    { id: 'crane', sec: 'rescue', n: '①', t: '크레인', s: '1대 · 다수 · 전도 구난', kind: 'crane' },
    { id: 'winch', sec: 'rescue', n: '②', t: '윈치', s: '당김·끌기 작업', kind: 'winch' }
  ];
  function slotOf(id) { for (var i = 0; i < SLOTS.length; i++) if (SLOTS[i].id === id) return SLOTS[i]; return null; }

  var S = {
    open: 0, busy: 0, files: {}, thumb: {}, res: {},
    odo: { 1: 0, 2: 0, 3: 0, 4: 0 },
    plate: '', plateRaw: '', plateWarn: '',
    carType: '', tier: 0, cranes: 0, undercar: false, underDetail: '', air: false,
    handle: false, towDir: '', winch: false, crane: false, load: '', special: false,
    wingOpen: false, cargoLoaded: false, loadTon: 0, campUnload: false,
    rescue: [], work: '', damaged: [], sum: '', extra: 0,
    pass: {}, extraItems: []
  };
  function resetAll() {
    S.files = {}; S.thumb = {}; S.res = {};
    S.odo = { 1: 0, 2: 0, 3: 0, 4: 0 };
    S.plate = ''; S.plateRaw = ''; S.plateWarn = '';
    S.carType = ''; S.tier = 0; S.cranes = 0; S.undercar = false; S.underDetail = ''; S.air = false;
    S.handle = false; S.towDir = ''; S.winch = false; S.crane = false; S.load = ''; S.special = false;
    S.wingOpen = false; S.cargoLoaded = false; S.loadTon = 0; S.campUnload = false;
    S.rescue = []; S.work = ''; S.damaged = []; S.sum = ''; S.extra = 0;
    S.pass = {}; S.extraItems = [];
  }

  function sheetHtml() {
    var h = '<div class="rdf-hd"><b>현장 출동 세트 <i>계기판 4컷 · 차량·하체 4컷 · 구난</i></b>'
      + '<button type="button" class="rdf-x" data-rdf="close">닫기</button></div>'
      + '<div class="rdf-body">'
      + '<div id="rdf-cart794"></div>';

    h += '<div class="rdf-sec"><h4>계기판 4컷 <em>필수 · 거리 자동 계산</em></h4><div class="rdf-grid" data-sec="odo">';
    SLOTS.filter(function (x) { return x.sec === 'odo'; }).forEach(function (x) { h += slotHtml(x); });
    h += '</div><p class="rdf-note" id="rdf-dist">계기판 숫자를 읽으면 출동거리(②-①) · 견인거리(④-③) 가 저절로 계산됩니다.</p></div>';

    h += '<div class="rdf-sec"><h4>차량·하체 4컷 <em>번호판 · 액슬 · 하체</em></h4><div class="rdf-grid" data-sec="car">';
    SLOTS.filter(function (x) { return x.sec === 'car'; }).forEach(function (x) { h += slotHtml(x); });
    h += '</div></div>';

    h += '<div class="rdf-sec"><h4>구난·중장비 <em>크레인 · 윈치 · 추가 장면</em></h4><div class="rdf-grid" data-sec="rescue">';
    SLOTS.filter(function (x) { return x.sec === 'rescue'; }).forEach(function (x) { h += slotHtml(x); });
    h += '</div><div class="rdf-row">'
      + '<button type="button" class="rdf-btn" data-rdf="extra">+ 추가 장면 보태기</button>'
      + '<button type="button" class="rdf-btn" data-rdf="reset">처음부터</button></div>'
      + '<p class="rdf-note" id="rdf-extra-tx">추가 장면은 1~2장씩 끊어서 넣어도 됩니다 — 이미 맞힌 항목은 그대로 두고 모자란 번호판·적재물·하체/크레인/윈치만 보충합니다.</p>'
      + '<div class="rdf-row"><button type="button" class="rdf-btn" data-rdf="extracost">+ 별도 장비 · 추가 협의 비용</button></div>'
      + '<div class="rdf-extraform" id="rdf-extraform" hidden>'
      + '<input id="rdf-extra-name" type="text" placeholder="항목명 예) 지게차·대기료·야간 협의" aria-label="별도 장비·추가 협의 항목명" />'
      + '<input id="rdf-extra-cost" type="number" inputmode="numeric" placeholder="금액(원)" aria-label="별도 장비·추가 협의 금액" />'
      + '<button type="button" data-rdf="addExtra">담기</button></div>'
      + '<div class="rdf-extralist" id="rdf-extralist"></div></div>';

    h += '<div class="rdf-sec" id="rdf-result"><h4>판독 결과 <em>항목별 신뢰도</em></h4><div id="rdf-keys" class="rdf-keys"></div>'
      + '<div class="rdf-row" style="margin-top:7px;"><span class="rdf-plate"><b style="font-size:10.5px;color:#bcd9ee;">번호판 정정</b>'
      + '<input id="rdf-plate" type="text" inputmode="text" placeholder="예: 82가0293" aria-label="피견인차 번호판 정정" /></span></div>'
      + '<div class="rdf-row"><button type="button" class="rdf-btn" data-rdf="zoomplate">번호판 확대</button></div>'
      + '</div>';

    h += '</div>'
      + '<div class="rdf-foot">'
      + '<button type="button" class="rdf-btn ok" data-rdf="save">사진 저장</button>'
      + '<button type="button" class="rdf-btn pri" data-rdf="share">보내기 · 공유</button>'
      + '<button type="button" class="rdf-btn pri" data-rdf="calc">표준요금 계산</button>'
      + '<button type="button" class="rdf-btn" data-rdf="consent">구난동의서</button>'
      + '<button type="button" class="rdf-btn" data-rdf="erp">ERP 규격</button>'
      + '</div>'
      + '<div class="rdf-zoomv" id="rdf-zoomv" hidden><img id="rdf-zoom-img" alt="번호판 확대" /></div>';
    return h;
  }
  function slotHtml(x) {
    return '<div class="rdf-slot" data-slot="' + x.id + '">'
      + '<button type="button" class="rdf-pass" data-rdf="pass" data-slot="' + x.id + '" aria-label="' + x.t + ' 칸 건너뛰기">패스</button>'
      + '<span class="rdf-n">' + x.n + '</span>'
      + '<span class="rdf-lb">' + x.t + '</span>'
      + '<span class="rdf-sub">' + x.s + '</span>'
      + '<span class="rdf-val" data-val="' + x.id + '"></span>'
      + '<div class="rdf-pick"><button type="button" data-pick="cam" data-slot="' + x.id + '">촬영</button>'
      + '<button type="button" data-pick="gal" data-slot="' + x.id + '">갤러리</button></div>'
      + '</div>';
  }
  function buildSheet() {
    var d = $('rk-field');
    if (d) return d;
    d = document.createElement('div');
    d.id = 'rk-field';
    d.hidden = true;
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', '현장 출동 표준 세트 — 계기판 4컷 · 차량·하체 4컷 · 구난');
    d.innerHTML = sheetHtml();
    (document.body || document.documentElement).appendChild(d);

    var file = document.createElement('input');
    file.type = 'file'; file.accept = 'image/*'; file.id = 'rdf-file'; file.style.display = 'none';
    d.appendChild(file);
    var file2 = document.createElement('input');
    file2.type = 'file'; file2.accept = 'image/*'; file2.multiple = true; file2.id = 'rdf-file2'; file2.style.display = 'none';
    d.appendChild(file2);

    d.addEventListener('click', onSheetClick, true);
    file.addEventListener('change', function () {
      var f = this.files && this.files[0];
      var id = this.getAttribute('data-slot');
      try { this.value = ''; } catch (e) {}
      if (f && id) readSlot(id, f);
    });
    file2.addEventListener('change', function () {
      var fs = [].slice.call(this.files || []).slice(0, 2);
      try { this.value = ''; } catch (e) {}
      if (fs.length) readExtras(fs);
    });
    return d;
  }
  function onSheetClick(ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var pick = t.closest('[data-pick]');
    if (pick) {
      ev.preventDefault(); ev.stopPropagation();
      var id = pick.getAttribute('data-slot');
      var f = $('rdf-file');
      if (!f) return;
      f.setAttribute('data-slot', id);
      try {
        if (pick.getAttribute('data-pick') === 'cam') f.setAttribute('capture', 'environment');
        else f.removeAttribute('capture');
      } catch (e) {}
      try { f.value = ''; f.click(); } catch (e2) {}
      return;
    }
    var act = t.closest('[data-rdf]');
    if (act) {
      ev.preventDefault(); ev.stopPropagation();
      var k = act.getAttribute('data-rdf');
      if (k === 'close') close();
      else if (k === 'extra') { var f2 = $('rdf-file2'); if (f2) { try { f2.value = ''; f2.click(); } catch (e) {} } }
      else if (k === 'reset') { resetAll(); paint(); save(); toast('현장 세트를 비웠어요. 처음부터 다시 찍어 주세요.'); }
      else if (k === 'zoomplate') zoomPlate();
      else if (k === 'calc') toCalc();
      else if (k === 'consent') toConsent();
      else if (k === 'erp') toErp();
      else if (k === 'save') { try { if (global.rkCart794) global.rkCart794.downloadAll(curPlate()); } catch (eSav) {} }
      else if (k === 'share') { try { if (global.rkCart794) global.rkCart794.shareAll(curPlate()); } catch (eSh) {} }
      else if (k === 'extracost') { var ef = $('rdf-extraform'); if (ef) { ef.hidden = !ef.hidden; if (!ef.hidden) { var ni = $('rdf-extra-name'); if (ni) try { ni.focus(); } catch (eF) {} } } }
      else if (k === 'addExtra') addExtraItem();
      else if (k === 'pass') {
        var pid = act.getAttribute('data-slot');
        if (pid) {
          if (S.pass[pid]) { delete S.pass[pid]; toast('패스를 풀었어요 — 이 칸을 다시 찍을 수 있어요.'); }
          else {
            delete S.thumb[pid]; delete S.files[pid]; delete S.res[pid];
            S.pass[pid] = 1;
            toast(SLOTNAME(pid) + ' 칸은 패스했어요 — 다음 칸으로 넘어갑니다.');
            paint(); save(); jumpNext(pid);
            return;
          }
          paint(); save();
        }
      }
      else if (k === 'delExtra') { var idx = Number(act.getAttribute('data-idx')); if (S.extraItems && idx >= 0) { S.extraItems.splice(idx, 1); paintExtra(); save(); } }
      return;
    }
    var slot = t.closest('.rdf-slot');
    if (slot) { /* 칸 전체 톡 = 촬영 */ }
  }
  function open() {
    var d = buildSheet();
    d.hidden = false;
    S.open = 1;
    try { if (global.rkCamClose) global.rkCamClose(); } catch (e) {}
    try { document.body.classList.add('rdf-open'); } catch (e2) {}
    paint();
    var bd = q('.rdf-body', d); if (bd) bd.scrollTop = 0;
    loadSaved();
    return true;
  }
  function close() {
    var d = $('rk-field');
    if (d) d.hidden = true;
    S.open = 0;
    try { document.body.classList.remove('rdf-open'); } catch (e) {}
  }
  global.rkFieldOpen = open;
  global.rkFieldClose = close;

  /* ── 사진 → 판독 ─────────────────────────────────────────────────────── */
  function toDataUrl(file, maxPx) {
    return new Promise(function (resolve) {
      try {
        var fr = new FileReader();
        fr.onload = function () {
          var im = new Image();
          im.onload = function () {
            try {
              var w = im.naturalWidth || 800, h = im.naturalHeight || 600;
              var MAX = maxPx || 1280;
              if (w > MAX || h > MAX) {
                if (w >= h) { h = Math.round(h * MAX / w); w = MAX; } else { w = Math.round(w * MAX / h); h = MAX; }
              }
              var cv = document.createElement('canvas');
              cv.width = w; cv.height = h;
              cv.getContext('2d').drawImage(im, 0, 0, w, h);
              resolve(cv.toDataURL('image/jpeg', 0.86));
            } catch (e) { resolve(''); }
          };
          im.onerror = function () { resolve(''); };
          im.src = fr.result;
        };
        fr.onerror = function () { resolve(''); };
        fr.readAsDataURL(file);
      } catch (e) { resolve(''); }
    });
  }
  function vision(dataUrl, hiUrl) {
    return fetch(API + '/api/vision', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
      body: JSON.stringify({ image: dataUrl, imageHi: hiUrl || '' })
    }).then(function (r) { return r.json(); }).then(function (j) {
      return (j && j.ok && j.result) ? j.result : null;
    }).catch(function () { return null; });
  }
  function plateOf(res) {
    var p = String((res && res.plateNumber) || '').replace(/\s+/g, '');
    if (p) return p;
    var t = String((res && (res.summary || '')) || '');
    var m = t.match(/([0-9]{2,3})\s*([가-힣])\s*([0-9]{4})/);
    return m ? (m[1] + m[2] + m[3]) : '';
  }
  function odoOf(res) {
    var v = parseInt(res && res.odometerKm, 10);
    if (v > 0) return v;
    var t = String((res && res.summary) || '');
    var m = t.match(/([0-9]{1,3}(?:,[0-9]{3})+|[0-9]{4,7})\s*(?:km|킬로)/i);
    if (m) return parseInt(m[1].replace(/,/g, ''), 10) || 0;
    return 0;
  }
  function merge(res) {
    if (!res) return;
    var pl = plateOf(res);
    if (!S.plateRaw && pl) S.plateRaw = pl;
    if (!S.plate && pl) S.plate = pl;
    if (!S.plateWarn && res.plateWarn) S.plateWarn = String(res.plateWarn).slice(0, 120);
    var t = parseInt(res.tier, 10) || 0;
    if (!S.tier && t >= 1 && t <= 5) S.tier = t;
    if (!S.carType && res.carType) S.carType = String(res.carType).slice(0, 40);
    var cr = parseInt(res.cranes, 10) || 0;
    if (cr > S.cranes) S.cranes = cr;
    if (cr > 0) S.crane = true;
    if (res.winchVisible) S.winch = true;
    if (res.undercar) {
      S.undercar = true;
      var ud = String(res.undercarDetail || '').trim();
      if (ud && S.underDetail.indexOf(ud) < 0) S.underDetail = (S.underDetail ? S.underDetail + ', ' : '') + ud;
    }
    if (res.airSupply) { S.air = true; S.undercar = true; }
    if (/^rear$/i.test(String(res.towDirection || '')) || res.handleFix) S.handle = true;
    if (res.towDirection) S.towDir = String(res.towDirection);
    if (res.specialEquip) S.special = true;
    if (res.load) S.load = String(res.load);
    if (Array.isArray(res.rescueSignals)) {
      res.rescueSignals.forEach(function (x) { var v = String(x || '').trim(); if (v && S.rescue.indexOf(v) < 0) S.rescue.push(v); });
      try {
        var _wn = String(res.summary || '') + ' ' + String(res.workDetail || '');
        if (res.wingOpen === true || res.wingOpen === 'true' || /윙\s*(?:바디|문|도어)?\s*(?:열|오픈|젖혀|올라)|wing\s*open/i.test(_wn)) S.wingOpen = true;
        if (res.cargoLoaded === true || res.cargoLoaded === 'true' || /적재물\s*(?:있|실|적재)|짐\s*(?:이|을)?\s*(?:실|적재)|화물\s*(?:이|을)?\s*(?:실|적재)|파렛트|팔레트|톤백/i.test(_wn)) S.cargoLoaded = true;
        if (res.campUnloadNeeded === true || res.campUnloadNeeded === 'true') S.campUnload = true;
        var _lt = Number(res.loadTon || res.cargoTon || res.loadWeight || 0);
        if (!_lt) { var _lm = _wn.match(/(\d+(?:\.\d+)?)\s*톤/); if (_lm && res.cargoLoaded !== false) _lt = Number(_lm[1]); }
        if (_lt > 0 && _lt < 40) S.loadTon = _lt;
        if ((S.wingOpen || S.cargoLoaded) && !S.load && !S.plate) { /* no-op */ }
      } catch (eCargo) {}
    }
    if (res.workType && res.workType !== '기타') S.work = String(res.workType).slice(0, 30);
    if (Array.isArray(res.damaged_parts)) {
      res.damaged_parts.forEach(function (x) { var v = String(x || '').trim(); if (v && S.damaged.indexOf(v) < 0) S.damaged.push(v); });
    }
    if (res.rigKind === 'crane_lift' || res.rigLift === true) S.crane = true;
    var sm = String(res.summary || '').replace(/\s+/g, ' ').trim();
    if (sm) S.sum = sm.slice(0, 120);
    /* 계기판 거리 — 슬롯 순서대로 1..4 */
    var odo = odoOf(res);
    if (odo > 0) S.pendingOdo = odo;
  }
  function readSlot(id, file) {
    var slot = slotOf(id);
    if (!slot) return;
    S.busy++;
    loadStart('레키가 사진을 판독하고 있어요');
    var card = q('.rdf-slot[data-slot="' + id + '"]');
    if (card) {
      var v = q('[data-val="' + id + '"]', card);
      if (v) v.textContent = '판독 중…';
      card.classList.add('on');
    }
    Promise.all([toDataUrl(file, 1280), toDataUrl(file, 1536)]).then(function (arr) {
      var url = arr[0], hi = arr[1];
      if (!url) { S.busy--; loadEnd(); toast('사진을 읽지 못했어요. 다시 찍어 주세요.'); return null; }
      return vision(url, hi).then(function (res) {
        S.busy--;
        loadEnd();
        S.files[id] = file;
        S.res[id] = res || {};
        S.thumb[id] = url;
        delete S.pass[id];
        merge(res);
        if (slot.kind === 'odo') {
          var no = slot.sec === 'odo' ? (SLOTS.indexOf(slot) + 1) : 0;
          var ov = odoOf(res);
          if (ov > 0) S.odo[no] = ov;
          else if (S.pendingOdo) { S.odo[no] = S.pendingOdo; }
          S.pendingOdo = 0;
          /* 숫자를 놓칠 때가 있어 한 번 더 «숫자만» 물어 바로잡는다 */
          askVision(url, ODO_Q).then(function (j) {
            var dg = String((j && (j.odometer || j.odo || j.value)) || '').replace(/[^0-9]/g, '');
            if (dg.length >= 3 && dg.length <= 8) { S.odo[no] = parseInt(dg, 10) || S.odo[no]; paint(); save(); }
          });
        }
        if (slot.kind === 'plate') {
          askVision(url, PLATE_Q).then(function (j) {
            var p = String((j && (j.plate || j.plateNumber || j.number)) || '').replace(/\s+/g, '');
            var m = p.match(/([0-9]{2,3}[가-힣][0-9]{4})/);
            if (m && !S.plate) { S.plate = m[1]; S.plateRaw = S.plateRaw || m[1]; paint(); save(); }
          });
        }
        paint(); save();
        jumpNext(id);
        return null;
      });
    }).catch(function () { S.busy = Math.max(0, S.busy - 1); loadEnd(); });
  }
  function readExtras(files) {
    files.forEach(function (f, i) {
      loadStart('추가 장면을 판독하고 있어요');
      Promise.all([toDataUrl(f, 1280), toDataUrl(f, 1536)]).then(function (arr) {
        return vision(arr[0], arr[1]).then(function (res) {
          loadEnd();
          merge(res);           /* 모자란 항목만 채운다(merge 는 빈 칸만 채움) */
          S.extra++;
          paint(); save();
        });
      }).catch(function () { loadEnd(); });
    });
  }

  /* ── 신뢰도 ──────────────────────────────────────────────────────────── */
  function conf(kind) {
    var hi = '<span class="rdf-conf hi">높음</span>', mid = '<span class="rdf-conf mid">보통</span>', lo = '<span class="rdf-conf lo">낮음</span>';
    function d(e) { return e; }
    if (kind === 'dist') {
      var a = S.odo[1] && S.odo[2] && S.odo[2] > S.odo[1];
      var b = S.odo[3] && S.odo[4] && S.odo[4] > S.odo[3];
      return (a && b) ? d(hi) : ((a || b) ? d(mid) : d(lo));
    }
    if (kind === 'plate') return (S.plate && !S.plateWarn) ? d(hi) : (S.plate ? d(mid) : d(lo));
    if (kind === 'tier') return (S.tier >= 1 && S.tier <= 5 && S.carType) ? d(hi) : (S.tier ? d(mid) : d(lo));
    if (kind === 'under') return (S.undercar && S.underDetail) ? d(hi) : (S.undercar ? d(mid) : d(lo));
    if (kind === 'crane') return S.cranes > 0 ? d(hi) : d(lo);
    if (kind === 'winch') return S.winch ? d(hi) : d(lo);
    return d(lo);
  }
  function distPair(a, b) {
    if (a > 0 && b > a && (b - a) <= 1500) return b - a;
    return 0;
  }
  function dists() {
    return { drive: distPair(S.odo[1], S.odo[2]), tow: distPair(S.odo[3], S.odo[4]) };
  }

  function paint() {
    var d = $('rk-field');
    if (!d) return;
    SLOTS.forEach(function (x) {
      var card = q('.rdf-slot[data-slot="' + x.id + '"]', d);
      if (!card) return;
      var val = q('[data-val="' + x.id + '"]', card);
      var th = q('img.rdf-th', card);
      if (S.thumb[x.id]) {
        if (!th) {
          th = document.createElement('img');
          th.className = 'rdf-th'; th.alt = x.t;
          card.appendChild(th);
        }
        if (th.getAttribute('src') !== S.thumb[x.id]) th.src = S.thumb[x.id];
      } else if (th) th.remove();
      var tx = '';
      if (x.kind === 'odo') {
        var no = SLOTS.indexOf(x) + 1;
        tx = S.odo[no] ? (S.odo[no].toLocaleString() + 'km') : '';
      } else if (x.kind === 'plate') {
        tx = S.plate || '';
      } else if (x.kind === 'under') {
        if (x.id === 'axle') tx = S.undercar ? '작업 확인' : '';
        else tx = S.underDetail || (S.undercar ? '작업 확인' : '');
      } else if (x.kind === 'crane') tx = S.cranes ? (S.cranes + '대') : (S.crane ? '사용' : '');
      else if (x.kind === 'winch') tx = S.winch ? '사용' : '';
      else if (x.kind === 'cargo') tx = (S.wingOpen ? '윙 열림' : '') + (S.wingOpen && S.cargoLoaded ? ' · ' : '') + (S.cargoLoaded ? ('적재' + (S.loadTon ? ' ' + S.loadTon + '톤' : ' 있음')) : (S.wingOpen ? '' : (S.thumb.cargo ? '적재 없음' : '')));
      if (val) val.textContent = tx;
      card.classList.toggle('on', !!S.thumb[x.id]);
      var pbtn = q('.rdf-pass', card);
      if (pbtn) { pbtn.textContent = S.pass[x.id] ? '패스됨' : '패스'; pbtn.setAttribute('aria-pressed', S.pass[x.id] ? 'true' : 'false'); }
      card.classList.toggle('passed', !!(S.pass[x.id] && !S.thumb[x.id]));
      card.setAttribute('aria-label', x.t + (tx ? ' — ' + tx : '') + ' · 탭하면 사진을 찍습니다');
    });
    var dd = $('rdf-dist');
    var D = dists();
    if (dd) {
      var parts = [];
      if (S.odo[1] || S.odo[2]) parts.push('계기판 ①' + (S.odo[1] ? S.odo[1].toLocaleString() : '-') + ' → ②' + (S.odo[2] ? S.odo[2].toLocaleString() : '-'));
      if (D.drive) parts.push('출동거리 ' + D.drive + 'km');
      if (D.tow) parts.push('견인거리 ' + D.tow + 'km');
      if (D.drive && D.tow) parts.push('합계 ' + (D.drive + D.tow) + 'km');
      dd.textContent = parts.length ? parts.join(' · ') : '계기판 숫자를 읽으면 출동거리(②-①) · 견인거리(④-③) 가 저절로 계산됩니다.';
    }
    var ex = $('rdf-extra-tx');
    if (ex) {
      ex.textContent = S.extra
        ? '추가 장면 ' + S.extra + '장을 보탰습니다 — 맞힌 항목은 그대로 두고 모자란 것만 보충했습니다.'
        : '추가 장면은 1~2장씩 끊어서 넣어도 됩니다 — 이미 맞힌 항목은 그대로 두고 모자란 번호판·적재물·하체/크레인/윈치만 보충합니다.';
    }
    var keys = $('rdf-keys');
    if (keys) {
      var rows = [
        ['번호판', esc(S.plate || '미확인') + (S.plateWarn ? ' ' : ''), conf('plate')],
        ['차종·톤수', esc((S.carType || '미확인') + (S.tier ? ' (' + S.tier + '구간)' : '')), conf('tier')],
        ['렉카·크레인', (S.cranes ? S.cranes + '대' : '미확인'), conf('crane')],
        ['하체 작업', esc(S.underDetail || (S.undercar ? '감지' : '특이 없음')), conf('under')],
        ['에어공급', S.air ? '연결됨' : '없음', ''],
        ['견인 방식', S.handle ? '후방(핸들고정 필수)' : (S.towDir ? (S.towDir === 'front' ? '전방' : S.towDir) : '미확인'), ''],
        ['윈치', S.winch ? '사용' : '미확인', conf('winch')],
        ['적재·윙', esc(((S.wingOpen ? '윙 열림 ' : '') + (S.cargoLoaded ? ('적재' + (S.loadTon ? ' ' + S.loadTon + '톤' : ' 있음')) : (S.load || '미확인')) + (S.campUnload ? ' · 경유 하차 확인' : '')).trim()), S.cargoLoaded || S.wingOpen ? conf('tier') : ''],
        ['특수 구난', esc(S.rescue.join(' · ') || '없음'), ''],
        ['출동·견인 거리', (dists().drive ? dists().drive + 'km' : '-') + ' / ' + (dists().tow ? dists().tow + 'km' : '-'), conf('dist')]
      ];
      var h = '';
      rows.forEach(function (r) {
        h += '<b>' + r[0] + '</b><span>' + r[1] + (r[2] ? ' ' + r[2] : '') + '</span>';
      });
      keys.innerHTML = h;
    }
    var pi = $('rdf-plate');
    if (pi && document.activeElement !== pi) pi.value = S.plate || '';
    try { paintExtra(); } catch (eEx) {}
    try { paintCartBar(); } catch (eCb) {}
    try { syncCart(); } catch (eSc) {}
  }
  function SLOTNAME(id) { var x = slotOf(id); return x ? x.t : id; }
  function curPlate() {
    var p = S.plate || '';
    if (!p) { try { p = global.rkCart794 ? global.rkCart794.cur() : ''; } catch (e) {} }
    return p || '';
  }
  function jumpNext(fromId) {
    var d = $('rk-field'); if (!d) return;
    var ix = -1, i;
    for (i = 0; i < SLOTS.length; i++) if (SLOTS[i].id === fromId) { ix = i; break; }
    var nxt = null;
    for (i = ix + 1; i < SLOTS.length; i++) {
      var x = SLOTS[i];
      if (!S.thumb[x.id] && !S.pass[x.id]) { nxt = x; break; }
    }
    if (!nxt) {
      for (i = 0; i < ix; i++) {
        var y = SLOTS[i];
        if (!S.thumb[y.id] && !S.pass[y.id]) { nxt = y; break; }
      }
    }
    if (!nxt) {
      toast('필수 칸을 모두 마쳤어요 — 아래 [표준요금 계산]으로 이어가세요.');
      return;
    }
    var card = q('.rdf-slot[data-slot="' + nxt.id + '"]', d);
    if (card) {
      try { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
      card.classList.add('rk-next-flash');
      setTimeout(function () { try { card.classList.remove('rk-next-flash'); } catch (e2) {} }, 1200);
    }
  }
  function addExtraItem() {
    var ni = $('rdf-extra-name'), ci = $('rdf-extra-cost');
    var nm = String((ni && ni.value) || '').replace(/^\s+|\s+$/g, '');
    var cost = Math.max(0, parseInt(String((ci && ci.value) || '').replace(/[^0-9]/g, ''), 10) || 0);
    if (!nm && !cost) { toast('항목명과 금액을 넣어 주세요. 예) 지게차 150,000'); return; }
    S.extraItems = S.extraItems || [];
    S.extraItems.push({ name: nm || '별도 장비·추가 협의', cost: cost });
    if (ni) ni.value = ''; if (ci) ci.value = '';
    paintExtra(); save();
    toast('별도 비용을 장바구니에 담았어요: ' + (nm || '추가 항목') + ' ' + cost.toLocaleString() + '원');
  }
  function paintExtra() {
    var list = $('rdf-extralist'); if (!list) return;
    var arr = S.extraItems || [];
    var extraSum = arr.reduce(function (a, x) { return a + (Number(x.cost) || 0); }, 0);
    var h = arr.map(function (x, i) {
      return '<div class="rdf-extraitem"><b>' + esc(x.name || '추가 항목') + '</b><span>' + (Number(x.cost) || 0).toLocaleString() + '원</span><button type="button" data-rdf="delExtra" data-idx="' + i + '" aria-label="항목 삭제">×</button></div>';
    }).join('');
    if (arr.length) h += '<div class="rdf-extraitem" style="border-color:rgba(253,224,71,.55);"><b>추가 비용 합계</b><span style="color:#fde68a;">' + extraSum.toLocaleString() + '원</span></div>';
    list.innerHTML = h;
  }
  function syncCart() {
    var C = global.rkCart794; if (!C) return;
    var plate = curPlate();
    var passPhoto = [];
    var photos = {};
    SLOTS.forEach(function (x) {
      if (S.thumb[x.id]) photos[x.id] = { label: x.t, dataUrl: S.thumb[x.id], name: '현장_' + (plate || '차량') + '_' + x.n.replace(/[^0-9]/g, '') + '_' + x.id + '.jpg', passed: false, at: Date.now() };
      else if (S.pass[x.id]) photos[x.id] = { label: x.t, dataUrl: '', name: '', passed: true, at: Date.now() };
    });
    var snap = { summary: summaryText(), dists: dists(), odo: S.odo, plate: S.plate, carType: S.carType, tier: S.tier, at: Date.now() };
    try {
      C.touch(plate, function (v) {
        v.photos = photos;
        v.field = snap;
        v.extras = (S.extraItems || []).slice();
      });
    } catch (e) {}
  }
  function paintCartBar() {
    var host = $('rdf-cart794'); if (!host) return;
    var C = global.rkCart794; if (!C) return;
    var plate = curPlate();
    var list = C.list ? C.list() : [];
    var cur = C.cur ? C.cur() : '';
    var vchips = list.slice(0, 6).map(function (v) {
      return '<button type="button" class="rdf-vb' + (v.plate === cur ? ' on' : '') + '" data-rdf-v="' + esc(v.plate) + '">' + esc(v.plate) + '</button>';
    }).join('');
    vchips += '<button type="button" class="rdf-vb add" data-rdf-v="__new">+ 새 차량</button>';
    function cnt(keys) {
      var h = 0, p = 0;
      keys.forEach(function (k) { if (S.thumb[k]) h++; else if (S.pass[k]) p++; });
      if (h >= keys.length) return '<span class="rdf-light g"><i></i>' + keys.length + '/' + keys.length + ' 완료</span>';
      if (h > 0) return '<span class="rdf-light y"><i></i>' + h + '/' + keys.length + (p ? ' · 패스 ' + p : '') + '</span>';
      if (p >= keys.length) return '<span class="rdf-light p"><i></i>패스됨</span>';
      return '<span class="rdf-light r"><i></i>' + h + '/' + keys.length + (p ? ' · 패스 ' + p : '') + '</span>';
    }
    var extraSum = (S.extraItems || []).reduce(function (a, x) { return a + (Number(x.cost) || 0); }, 0);
    host.innerHTML = '<div class="rdf-cartbar"><b style="font-size:11.5px;color:#7dd3fc;">출동 장바구니</b>' + vchips
      + '<span style="flex:1 1 100%;height:0;"></span>'
      + cnt(['odo1', 'odo2', 'odo3', 'odo4']) + cnt(['plateF', 'plateR']) + cnt(['axle', 'under', 'cargo'])
      + (extraSum ? '<span class="rdf-light y"><i></i>별도비용 ' + extraSum.toLocaleString() + '원</span>' : '')
      + '</div>';
    qa('[data-rdf-v]', host).forEach(function (b) {
      b.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        var p = b.getAttribute('data-rdf-v');
        if (p === '__new') {
          var np = String(window.prompt ? (window.prompt('새 차량 번호판을 넣어 주세요. 예) 82가0293') || '') : '').replace(/\s+/g, '').toUpperCase();
          if (!np) return;
          C.setCur(np);
        } else C.setCur(p);
        paintCartBar();
        toast('장바구니 차량을 ' + (C.cur() || p) + '(으)로 바꿨어요.');
      });
    });
  }

  function zoomPlate() {
    var id = S.thumb.plateF ? 'plateF' : (S.thumb.plateR ? 'plateR' : '');
    var box = $('rdf-zoomv'), im = $('rdf-zoom-img');
    if (!box || !im) return;
    if (!id) { toast('먼저 번호판 사진을 찍어 주세요.'); return; }
    im.src = S.thumb[id];
    box.hidden = false;
    box.onclick = function () { box.hidden = true; };
  }

  /* ── 저장 ────────────────────────────────────────────────────────────── */
  function save() {
    try {
      localStorage.setItem(FKEY, JSON.stringify({
        odo: S.odo, plate: S.plate, plateRaw: S.plateRaw, plateWarn: S.plateWarn, carType: S.carType, tier: S.tier,
        cranes: S.cranes, undercar: S.undercar, underDetail: S.underDetail, air: S.air, handle: S.handle, towDir: S.towDir,
        winch: S.winch, crane: S.crane, load: S.load, special: S.special, rescue: S.rescue, work: S.work, damaged: S.damaged,
        sum: S.sum, extra: S.extra, thumb: S.thumb,
        wingOpen: S.wingOpen, cargoLoaded: S.cargoLoaded, loadTon: S.loadTon, campUnload: S.campUnload,
        pass: S.pass, extraItems: S.extraItems, at: Date.now()
      }));
    } catch (e) {}
  }
  function loadSaved() {
    try {
      var o = JSON.parse(localStorage.getItem(FKEY) || 'null');
      if (!o || typeof o !== 'object') return;
      for (var k in o) {
        if (k === 'odo' && o.odo) { S.odo = { 1: o.odo[1] || 0, 2: o.odo[2] || 0, 3: o.odo[3] || 0, 4: o.odo[4] || 0 }; continue; }
        if (k === 'thumb' && o.thumb) { S.thumb = o.thumb || {}; continue; }
        if (k === 'pass') { S.pass = o.pass || {}; continue; }
        if (k === 'extraItems') { S.extraItems = o.extraItems || []; continue; }
        if (S[k] !== undefined) S[k] = o[k];
      }
      paint();
    } catch (e) {}
  }

  /* ── 문서로 넘기기 ───────────────────────────────────────────────────── */
  function summaryText() {
    var D = dists();
    var L = ['[현장 출동 세트]'];
    if (S.plate) L.push('차량번호: ' + S.plate);
    if (S.carType || S.tier) L.push('차종·톤수: ' + (S.carType || '-') + (S.tier ? ' (' + S.tier + '구간)' : ''));
    if (D.drive) L.push('출동거리: ' + D.drive + 'km');
    if (D.tow) L.push('견인거리: ' + D.tow + 'km');
    if (S.cranes) L.push('렉카·크레인: ' + S.cranes + '대');
    if (S.undercar || S.underDetail) L.push('하체작업: ' + (S.underDetail || '감지'));
    if (S.air) L.push('에어공급: 연결');
    if (S.handle) L.push('견인방식: 후방(핸들고정)');
    if (S.winch) L.push('윈치: 사용');
    if (S.rescue.length) L.push('특수구난: ' + S.rescue.join(' · '));
    if (S.wingOpen || S.cargoLoaded) L.push('적재물·윙: ' + ((S.wingOpen ? '윙 열림 ' : '') + (S.cargoLoaded ? ('적재물' + (S.loadTon ? ' ' + S.loadTon + '톤(추정)' : ' 있음')) : '적재 없음')).trim());
    if (S.campUnload) L.push('경유지 하차 확인 필요');
    if (S.extraItems && S.extraItems.length) {
      L.push('별도 장비·추가 협의: ' + S.extraItems.map(function (x) { return (x.name || '항목') + ' ' + (Number(x.cost) || 0).toLocaleString() + '원'; }).join(' · '));
    }
    if (S.pass && Object.keys(S.pass).length) L.push('패스 칸: ' + Object.keys(S.pass).map(function (k) { return SLOTNAME(k); }).join(', '));
    return L.join('\n');
  }
  function toCalc() {
    var D = dists();
    var km = D.tow || D.drive || 10;
    close();
    loadStart('표준요금 계산기를 여는 중입니다');
    setTimeout(function () {
      try { if (global.openCalcWithKm) global.openCalcWithKm(km); else if (global.openCalculator) global.openCalculator(S.tier || 0); } catch (e) {}
      setTimeout(function () {
        loadEnd();
        try {
          var sec = $('c-sec');
          if (sec && S.tier) { sec.value = String(S.tier); try { sec.dispatchEvent(new Event('change', { bubbles: true })); } catch (e1) {} }
          var car = $('c-car'); if (car && S.plate) car.value = S.plate;
          var md = $('c-model'); if (md && S.carType) md.value = S.carType;
          var hb = $('c-hb'); if (hb && (S.undercar || S.handle) && !hb.checked) { hb.checked = true; try { hb.dispatchEvent(new Event('change', { bubbles: true })); } catch (e2) {} }
          /* v794 — 적재물·윙 열림이면 적재 칸 자동 설정(적재 톤수 11톤 이상이면 적재 30% 이상=2) */
          var ldx = $('c-load');
          if (ldx && S.cargoLoaded) {
            ldx.value = (S.loadTon >= 11) ? '2' : '1';
            try { ldx.dispatchEvent(new Event('change', { bubbles: true })); } catch (eLd) {}
          }
          /* 별도 장비·추가 협의 비용 합산 → 기타 비용(c-etc-cost)에 더한다 */
          var extraSum = (S.extraItems || []).reduce(function (a, x) { return a + (Number(x.cost) || 0); }, 0);
          if (extraSum > 0) {
            var etc = $('c-etc-cost');
            if (etc) {
              var curEtc = parseInt(String(etc.value || '').replace(/[^0-9]/g, ''), 10) || 0;
              etc.value = String(curEtc + extraSum);
              try { etc.dispatchEvent(new Event('input', { bubbles: true })); } catch (eEtc) {}
            }
          }
          var nt = $('c-note'); if (nt) {
            var noteAdd = summaryText().replace(/^\[현장 출동 세트\]\n?/, '').replace(/\n/g, ', ');
            if (!nt.value) nt.value = noteAdd;
            else if (nt.value.indexOf(noteAdd) < 0 && (S.cargoLoaded || (S.extraItems && S.extraItems.length))) nt.value = nt.value + ' | ' + noteAdd;
          }
          if (global.calcRender) global.calcRender();
        } catch (e3) {}
        toast('표준요금 계산기에 현장 세트를 넣었어요 — 거리·구간을 확인하세요.');
      }, 700);
    }, 120);
  }
  function toConsent() {
    close();
    loadStart('구난동의서를 여는 중입니다');
    setTimeout(function () {
      try { if (global.openConsent) global.openConsent(); } catch (e) {}
      setTimeout(function () {
        loadEnd();
        try {
          var car = $('cn-car'); if (car && S.plate && !car.value) car.value = S.plate;
          var nt = $('cn-note'); if (nt && !nt.value) nt.value = summaryText().replace(/^\[현장 출동 세트\]\n?/, '').replace(/\n/g, ' · ');
          if (global.consentRefresh) global.consentRefresh();
        } catch (e2) {}
        toast('구난동의서에 차량번호·작업 내역을 넣었어요 — 서명·요금을 확인하세요.');
      }, 800);
    }, 120);
  }
  function toErp() {
    var txt = summaryText();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt);
      else {
        var ta = document.createElement('textarea');
        ta.value = txt; ta.style.position = 'fixed'; ta.style.left = '-9999px';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
      }
    } catch (e) {}
    try {
      var nt = $('c-note');
      if (nt && !nt.value) nt.value = txt.replace(/^\[현장 출동 세트\]\n?/, '').replace(/\n/g, ', ');
    } catch (e2) {}
    toast('ERP 규격으로 정리해 복사했어요 — 라이드 ERP·청구서에 붙여넣으세요.');
  }

  /* 번호판 정정 → 학습 로그 */
  function bindPlate() {
    var d = $('rk-field');
    if (!d || d.__rkPlate793) return;
    d.__rkPlate793 = 1;
    d.addEventListener('change', function (ev) {
      var t = ev.target;
      if (!t || !t.id || t.id !== 'rdf-plate') return;
      var v = String(t.value || '').replace(/\s+/g, '').toUpperCase();
      if (!v) return;
      var raw = S.plateRaw || S.plate || '';
      if (raw && raw !== v) {
        try { if (typeof global.rkLearnLog === 'function') global.rkLearnLog('correction', raw, v, 'plate:현장세트'); } catch (e) {}
      }
      S.plate = v;
      if (!S.plateRaw) S.plateRaw = v;
      try { var cCar = $('c-car'); if (cCar) cCar.value = v; } catch (e2) {}
      paint(); save();
      toast('번호판을 ' + v + '(으)로 정정했어요 — 레키가 다음부터 기억합니다.');
    }, true);
  }

  /* ══ ③ 사업자등록증·손글씨 표 — 구조화 자동입력 ═════════════════════════ */
  function normKey(k) { return String(k || '').replace(/\s+/g, '').replace(/[()]/g, ''); }
  function bizFromItems(items) {
    var o = { businessName: '', bizNo: '', repName: '', address: '', bizType: '', bizItem: '', phone: '', email: '' };
    (items || []).forEach(function (row) {
      var k = normKey(row && row.k), v = String((row && row.v) || '').replace(/\s+/g, ' ').trim();
      if (!k || !v) return;
      if (!o.bizNo && /^(사업자)?(등록)?번호$|사업자등록번호/.test(k)) {
        var dg = v.replace(/[^0-9]/g, '');
        o.bizNo = dg.length >= 10 ? (dg.slice(0, 3) + '-' + dg.slice(3, 5) + '-' + dg.slice(5, 10)) : v;
        return;
      }
      if (!o.repName && /대표자|대표|성명/.test(k)) { o.repName = v; return; }
      if (!o.address && /주소|소재지|사업장/.test(k)) { o.address = v; return; }
      if (!o.bizType && /업태/.test(k)) { o.bizType = v; return; }
      if (!o.bizItem && /종목/.test(k)) { o.bizItem = v; return; }
      if (!o.phone && /전화|연락처|휴대폰/.test(k)) { o.phone = v; return; }
      if (!o.email && /이메일|메일/.test(k)) { o.email = v; return; }
      if (!o.businessName && /상호|법인명|업체명|회사명|명칭/.test(k)) { o.businessName = v; }
    });
    return o;
  }
  function bizFromText(t) {
    var x = String(t || '');
    var o = { businessName: '', bizNo: '', repName: '', address: '', bizType: '', bizItem: '', phone: '', email: '' };
    var m;
    if ((m = x.match(/(\d{3})\s*[-–—.]\s*(\d{2})\s*[-–—.]\s*(\d{5})/))) o.bizNo = m[1] + '-' + m[2] + '-' + m[3];
    var lines = x.split(/\n+/);
    lines.forEach(function (ln) {
      var s = String(ln).trim();
      if (!o.businessName && /(?:상\s*호|법인명|업체명)[^\n]{0,4}[:：]?\s*(.+)$/.test(s)) {
        var v = s.replace(/^.*?(?:상\s*호|법인명|업체명)[^\n]{0,4}[:：]?\s*/, '').trim();
        if (v && v.length > 1) o.businessName = v.slice(0, 40);
      }
      if (!o.repName && /(?:대\s*표\s*자)[^\n]{0,4}[:：]?\s*(.+)$/.test(s)) {
        var r = s.replace(/^.*?(?:대\s*표\s*자)[^\n]{0,4}[:：]?\s*/, '').trim();
        var nm = (r.match(/[가-힣]{2,5}/) || [''])[0];
        if (nm) o.repName = nm;
      }
      if (!o.bizType && /업\s*태/.test(s)) o.bizType = s.replace(/^.*?업\s*태[^\n]{0,4}[:：]?\s*/, '').trim().slice(0, 40);
      if (!o.bizItem && /종\s*목/.test(s)) o.bizItem = s.replace(/^.*?종\s*목[^\n]{0,4}[:：]?\s*/, '').trim().slice(0, 60);
      if (!o.address && /(?:사업장|소\s*재\s*지|주\s*소)/.test(s)) {
        var a = s.replace(/^.*?(?:사업장\s*소재지|사업장|소\s*재\s*지|주\s*소)[^\n]{0,4}[:：]?\s*/, '').trim();
        if (a && /\d/.test(a)) o.address = a.slice(0, 80);
      }
      if (!o.phone && (m = s.match(/(0\d{1,2}[-.\s]?\d{3,4}[-.\s]?\d{4})/))) o.phone = m[1];
      if (!o.email && (m = s.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/))) o.email = m[0];
    });
    return o;
  }
  /* 표 — docItems 가 같은 항목명을 반복하면 그 묶음을 한 행으로 만든다 */
  function tableFromItems(items) {
    var arr = (items || []).filter(function (r) { return r && (r.k || r.v); });
    if (!arr.length) return { cols: [], rows: [], text: '' };
    var keys = [], rows = [], cur = null, seen = {};
    arr.forEach(function (r) {
      var k = String(r.k || '').trim(), v = String(r.v || '').trim();
      if (!k) return;
      if (!seen[k]) { seen[k] = 1; keys.push(k); }
      if (!cur || Object.prototype.hasOwnProperty.call(cur, k)) { cur = {}; rows.push(cur); }
      cur[k] = v;
    });
    if (rows.length < 2 && keys.length >= 3) {
      rows = [{}];
      arr.forEach(function (r) {
        var k = String(r.k || '').trim(), v = String(r.v || '').trim();
        if (!k) return;
        if (Object.prototype.hasOwnProperty.call(rows[rows.length - 1], k) && rows.length < 12) rows.push({});
        rows[rows.length - 1][k] = v;
      });
    }
    var text = [keys.join(' | ')].concat(rows.map(function (r) {
      return keys.map(function (k) { return r[k] == null ? '' : r[k]; }).join(' | ');
    })).join('\n');
    return { cols: keys, rows: rows, text: text };
  }
  function tableFromText(t) {
    var lines = String(t || '').replace(/\r/g, '').split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
    var rows = [], cols = null;
    lines.forEach(function (ln) {
      var cells = ln.indexOf('|') >= 0 ? ln.split('|') : (ln.indexOf('\t') >= 0 ? ln.split('\t') : ln.split(/\s{2,}/));
      cells = cells.map(function (c) { return c.trim(); }).filter(function (c, i, a) { return !(c === '' && (i === 0 || i === a.length - 1)); });
      if (!cells.length) return;
      if (!cols && cells.length >= 2) cols = cells.slice();
      else rows.push(cells);
    });
    var text = String(t || '').trim();
    return { cols: cols || [], rows: rows, text: text };
  }
  function rkCamOcrFill(res, opts) {
    opts = opts || {};
    res = res || {};
    var items = Array.isArray(res.docItems) ? res.docItems : [];
    var biz = bizFromItems(items);
    var b2 = bizFromText((items.map(function (r) { return (r.k || '') + ' ' + (r.v || ''); }).join('\n')) + '\n' + (res.summary || ''));
    ['businessName', 'bizNo', 'repName', 'address', 'bizType', 'bizItem', 'phone', 'email'].forEach(function (k) {
      if (!biz[k] && b2[k]) biz[k] = b2[k];
    });
    if (!biz.businessName && res.businessName) biz.businessName = String(res.businessName);
    if (!biz.bizNo && res.bizNo) biz.bizNo = String(res.bizNo);
    if (!biz.repName && res.repName) biz.repName = String(res.repName);
    if (!biz.address && (res.address || res.addressHint)) biz.address = String(res.address || res.addressHint);
    if (!biz.bizType && res.bizType) biz.bizType = String(res.bizType);
    if (!biz.bizItem && res.bizItem) biz.bizItem = String(res.bizItem);
    var table = tableFromItems(items);
    if (!table.rows.length) table = tableFromText(res.rawText || res.tableText || res.summary || '');
    var out = {
      kind: /사업자\s*등록증/.test(String(res.docTitle || '')) || (biz.bizNo && biz.businessName) ? 'biz' : 'doc',
      businessName: biz.businessName, bizNo: biz.bizNo, repName: biz.repName, address: biz.address,
      bizType: biz.bizType, bizItem: biz.bizItem, phone: biz.phone, email: biz.email,
      docTitle: res.docTitle || '', docDate: res.docDate || '', docAmount: res.docAmount || '',
      rows: table.rows, cols: table.cols, tableText: table.text,
      summary: res.summary || ''
    };
    if (opts.to) rkCamOcrApply(out, opts.to);
    return out;
  }
  function rkCamOcrApply(o, to) {
    if (!o) return false;
    if (to === 'partner' || to === 'biz') {
      try { if (global.openPartnerReg) global.openPartnerReg(); } catch (e) {}
      setTimeout(function () {
        var map = { 'pt-name': o.businessName, 'pt-no': o.bizNo, 'pt-ceo': o.repName, 'pt-addr': o.address, 'pt-type': o.bizType, 'pt-item': o.bizItem, 'pt-tel': o.phone };
        var n = 0;
        for (var id in map) {
          if (!map[id]) continue;
          var el = $(id);
          if (el && !el.value) { el.value = map[id]; n++; }
        }
        try { if (global.prtTelSync) global.prtTelSync(); } catch (e2) {}
        toast(n ? '사업자 정보 ' + n + '칸을 채웠어요 — 확인 후 저장하세요.' : '사업자 정보 칸을 찾지 못했어요.');
      }, 600);
      return true;
    }
    if (to === 'tax') {
      try { if (global.rkTaxOpenCert) global.rkTaxOpenCert({ name: o.businessName, no: o.bizNo, ceo: o.repName, addr: o.address, email: o.email }, 'b'); } catch (e) {}
      return true;
    }
    if (to === 'calc' || to === 'consent' || to === 'note') {
      var txt = [o.tableText, o.summary].filter(Boolean).join('\n');
      if (to === 'calc') {
        try { if (global.openCalculator) global.openCalculator(0); } catch (e) {}
        setTimeout(function () { try { if (global.calcVoiceApplyText) global.calcVoiceApplyText(txt); } catch (e2) {} }, 700);
        return true;
      }
      if (to === 'consent') {
        try { if (global.openConsent) global.openConsent(); } catch (e) {}
        setTimeout(function () {
          try { if (global.cnVoiceApplyText) global.cnVoiceApplyText(txt); } catch (e2) {}
          try {
            var car = $('cn-car');
            var m = txt.match(/([0-9]{2,3})\s*([가-힣])\s*([0-9]{4})/);
            if (car && m && !car.value) car.value = m[1] + m[2] + m[3];
          } catch (e3) {}
        }, 800);
        return true;
      }
      var ta = $('rkscan-tx');
      if (ta) ta.value = txt;
      return true;
    }
    return false;
  }
  global.rkCamOcrFill = rkCamOcrFill;
  global.rkCamOcrApply = rkCamOcrApply;
  global.rkCamOcrTable = function (res) { return tableFromItems((res && res.docItems) || []); };

  /* 2차 — 사진에 «구조화» 로 다시 물어 정확히 받는다(worker mode:'ask') */
  var BIZ_Q = '이 사진은 사업자등록증입니다. 사진에 실제로 적힌 값만 골라 JSON 한 덩어리로만 답하세요: '
    + '{"businessName":"상호(법인명)","bizNo":"사업자등록번호","repName":"대표자","address":"사업장 주소","bizType":"업태","bizItem":"종목","phone":"대표 전화","email":""}. '
    + '사진에 없는 값은 빈 문자열로 두고 절대 추측하지 마세요.';
  var TAB_Q = '이 사진은 손글씨 장부·견적서·표입니다. 표를 원문 그대로 읽어 JSON 한 덩어리로만 답하세요: '
    + '{"cols":["열 이름들"],"rows":[["첫 행 값들"],["둘째 행 값들"]],"rawText":"표와 글자를 줄바꿈 그대로 옮긴 원문"}. '
    + '숫자·금액·차량번호·날짜는 한 글자도 바꾸지 말고, 읽기 어려운 글자는 [못 읽음]으로 적으세요.';
  /* v816d — 4갈래 가입 세트 «자동차등록증» 구조화 질문(프론트 전용 · worker.js 무수정: /api/vision mode:'ask' 의 q 로 그대로 넘어간다) */
  var CAR_Q = '이 사진은 자동차등록증입니다. 사진에 실제로 적힌 값만 골라 JSON 한 덩어리로만 답하세요: '
    + '{"plate":"자동차등록번호","owner":"소유자 성명","model":"차명(차종)","year":"연식 4자리","address":"사용본거지(주소)","phone":"전화번호 또는 휴대전화","vin":"차대번호"}. '
    + '사진에 없는 값은 빈 문자열로 두고 절대 추측하지 마세요.';
  var ODO_Q = '이 사진은 차량 계기판(주행거리계)입니다. 주행거리계(ODO)의 숫자만 쉼표·km 없이 숫자로 답하세요. '
    + 'JSON 한 덩어리로만: {"odometer":"123456"} — 못 읽으면 {"odometer":""}.';
  var PLATE_Q = '이 사진은 차량 번호판입니다. 번호판 글자를 띄어쓰기 없이 그대로 답하세요. '
    + 'JSON 한 덩어리로만: {"plate":"82가0293"} — 못 읽으면 {"plate":""}.';
  function askVision(dataUrl, qText) {
    return fetch(API + '/api/vision', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
      body: JSON.stringify({ image: dataUrl, mode: 'ask', appMode: 'life', q: qText })
    }).then(function (r) { return r.json(); }).then(function (j) {
      var a = (j && j.ok && j.result && (j.result.answer || j.result.text)) || '';
      var s = String(a).trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
      try { return JSON.parse(s); } catch (e) {
        var m = s.match(/\{[\s\S]*\}/);
        if (m) { try { return JSON.parse(m[0]); } catch (e2) { return { rawText: a }; } }
        return { rawText: a };
      }
    }).catch(function () { return null; });
  }
  global.rkCamOcrAsk = function (dataUrl, kind) {
    var qText = (kind === 'biz') ? BIZ_Q : (kind === 'car' ? CAR_Q : TAB_Q);
    return askVision(dataUrl, qText);
  };
  global.rkCamOcrKindOf = function (res) {
    var t = String((res && res.docTitle) || '');
    if (/사업자\s*등록증/.test(t)) return 'biz';
    return 'table';
  };

  /* ══ 현장 세트 진입 칩 (카메라 막대바) ═════════════════════════════════ */
  function addSchedChip() {
    var bar = $('rkq-cam-bar');
    if (!bar || bar.querySelector('[data-rkqcam="sched"]')) return;
    var row = q('.rkq-cb-row', bar);
    if (!row) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'rkq-chip';
    b.setAttribute('data-rkqcam', 'sched');
    b.setAttribute('aria-pressed', 'false');
    b.innerHTML = '<svg class="rkq-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-clock"/></svg>'
      + '<b>예약 녹화</b><i>5·10·15·30분</i>';
    b.addEventListener('click', function (ev) {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      var card = q('#cam-sheet .cam-card');
      if (!card) return;
      var on = !card.classList.contains('rk-sched-open');
      card.classList.toggle('rk-sched-open', on);
      try { localStorage.setItem('rk_cam_sched_fold', on ? '0' : '1'); } catch (e) {}
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.classList.toggle('on', on);
      try { rkLaserPoint(q('#cam-sched')); } catch (e2) {}
    }, true);
    var ts = row.querySelector('[data-rkqcam="wm"]');
    if (ts && ts.nextSibling) row.insertBefore(b, ts.nextSibling);
    else row.appendChild(b);
  }
  function addChip() {
    var bar = $('rkq-cam-bar');
    if (!bar || bar.querySelector('[data-rkqcam="field"]')) return;
    var row = q('.rkq-cb-row', bar);
    if (!row) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'rkq-chip rkq-field';
    b.setAttribute('data-rkqcam', 'field');
    b.setAttribute('aria-pressed', 'false');
    b.innerHTML = '<svg class="rkq-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-clipboard"/></svg>'
      + '<b>현장 4컷·ERP</b><i>계기판·번호판·하체</i>';
    b.addEventListener('click', function (ev) {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      open();
    }, true);
    row.insertBefore(b, row.firstChild);
  }

  /* ══ 화면 전환 로딩 — 방 이동·창 열기 ═════════════════════════════════ */
  function wrapRoomSwitch() {
    var fn = global.rklaSetStyle;
    if (typeof fn !== 'function' || fn.__rkLoad793) return;
    var w = function (k) {
      try { rkPointAt(q('.rkrs-b[data-room="' + k + '"]') || q('.rkla-sw-btn[data-style="' + k + '"]')); } catch (e) {}
      loadStart('화면을 바꾸는 중입니다 · 잠시만 기다려 주세요');
      var r = fn.apply(this, arguments);
      setTimeout(loadEnd, 620);
      return r;
    };
    w.__rkLoad793 = 1;
    global.rklaSetStyle = w;
    try { if (global.rkLauncher753 && global.rkLauncher753.setStyle) global.rkLauncher753.setStyle = w; } catch (e) {}
  }

  /* ══ 시계 ═════════════════════════════════════════════════════════════ */
  function tick() {
    try { schedSync(); } catch (e0) {}
    try { addSchedChip(); } catch (e1a) {}
    try { camOpenHook(); } catch (e1) {}
    try { addChip(); } catch (e2) {}
    try { wrapPointers(); } catch (e3) {}
    try { wrapRoomSwitch(); } catch (e4) {}
    try { bindPlate(); } catch (e5) {}
  }
  try {
    tick();
    setInterval(tick, 600);
    setTimeout(tick, 900); setTimeout(tick, 2400); setTimeout(tick, 5000);
    document.addEventListener('DOMContentLoaded', function () { setTimeout(tick, 400); });
  } catch (eB) {}

  global.rkField793 = {
    v: V, open: open, close: close, state: function () { return { odo: S.odo, plate: S.plate, tier: S.tier, dists: dists(), pass: S.pass, extras: S.extraItems, cargo: { wingOpen: S.wingOpen, cargoLoaded: S.cargoLoaded, loadTon: S.loadTon } }; },
    merge: merge, paint: paint, erp: toErp, calc: toCalc, consent: toConsent, paintCartBar: paintCartBar, syncCart: syncCart
  };
})(window);
