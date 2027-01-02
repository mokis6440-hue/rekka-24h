/*! rk-v903-docs1touch.js — 65번 남은 모든 문서·서류 양식 원터치 3단계 (로컬 미리보기 · v903)
 *  ────────────────────────────────────────────────────────────────────────────
 *  122번 구난동의서(rk-v122-consent) 골든 규격 그대로 — 1/3 → 2/3 → 3/3 원터치
 *   · 견적서(estimate) · 청구서(invoice) : 1/3 유형·기본정보(내 정보 사업자·차량 1탭 자동 채움,
 *       고장/사고/견인/급유/배터리/정비 칩 1탭 자동 다음) → 2/3 항목·금액(국토교통부 표준 구간 5칩 ·
 *       초과 10km 칩 · 야간/휴일/악천후/특수차/고속도로 할증 칩 · 부가세 별도/포함 실시간 합계) →
 *       3/3 확인·저장·전송(87더9902 골든 공급자/공급받는자 2열 미리보기 + PNG/PDF 저장 +
 *       보관함 자동 저장 + 톡방 전송)
 *   · 별첨 내역표(annex) : 프리셋 1탭 → 항목·금액 편집(추가·삭제) → 확인·저장·전송
 *   · 출동·사고 보고서(report) : 현장 정보 자동(일시·위치·내 차량) + 유형 칩 → 사진·증상 칩 → 요약·저장·공유
 *   · 서류 스캔(scan) : 사업자등록증/자동차등록증 1탭 → 촬영·인식(/api/vision, 실패 시 직접 입력) →
 *       내 정보에 저장 / 견적서·청구서로 1탭 채움
 *   · 공통 : 출동거리 0km 표기 0 · 내부 정산·계약 단가·회원 계좌 0% · 미세 진동 ·
 *       word-break keep-all · 가로 넘침 0 · 글가림 0 · 짧은 화면 자동 축소(fit) ·
 *       LIFO 뒤로가기(3/3 → 2/3 → 1/3 → 닫기) · 100% 확장(#rk903Root)
 *  진입 : 레키톡 «+» 서랍 견적서·청구서·별첨 내역표·출동·사고 보고서·서류 스캔 1탭
 *         + 기존 사고제보(rkReportOpen) → 출동·사고 보고서 원터치로 전환
 *  검증 API: window.__rk903 = { version, state(), open(doc), close(), back(), next(),
 *            setSvc(s), setTier(n), setVat(m), toggleSur(k), addKm(n), save(), send(),
 *            download(kind), scanSave() }
 *  ──────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk903 && window.__rk903.version === '906') return;

  var VERSION = '906';
  var H = document.documentElement;
  var FONT = '"Noto Sans KR", Pretendard, -apple-system, sans-serif';
  var TEL_MAIN = '1599-4984';

  var DOCS = {
    estimate: { label: '견적서', sub: '전국렉카연대 · 원터치 3단계', title: '견적서', prefix: '견적' },
    invoice: { label: '청구서', sub: '전국렉카연대 · 원터치 3단계', title: '청구서', prefix: '청구' },
    annex: { label: '별첨 내역표', sub: '전국렉카연대 · 항목별 내역', title: '별첨 내역표', prefix: '별첨' },
    report: { label: '출동·사고 보고서', sub: '전국렉카연대 · 현장 기록', title: '출동·사고 보고서', prefix: '보고' },
    scan: { label: '서류 스캔', sub: '내 정보 · 서류 1탭 인식', title: '서류 스캔', prefix: '스캔' },
    /* v906 (86·85번) — 국토부 표준 「표준 요금 계산서」: 부가세 포함 고정 · 구간·거리·할증 1탭 */
    fare: { label: '표준 요금 계산서', sub: '국토부 표준 · 부가세 포함', title: '표준 요금 계산서', prefix: '표준' }
  };
  var STEP_NAME = ['유형·기본정보', '항목·금액', '확인·저장·전송'];
  var STEP_NAME_FARE = ['차량·거리', '할증·금액', '확인·저장·전송'];

  /* 국토교통부 표준 견인요금 (10km 기본 · 초과 10km당) */
  var TIERS = [
    { k: 1, lb: '1구간', sub: '2.5톤 미만', base: 72200, per10: 23500 },
    { k: 2, lb: '2구간', sub: '2.5~4톤', base: 100300, per10: 33500 },
    { k: 3, lb: '3구간', sub: '4~8톤', base: 128000, per10: 39200 },
    { k: 4, lb: '4구간', sub: '8~12톤', base: 154400, per10: 50000 },
    { k: 5, lb: '5구간', sub: '12톤 이상', base: 174500, per10: 61500 }
  ];
  /* v926 (216번 · 실폰 추가지시) — 견인 거리 1km 단위 정밀 계산 · 총 최대 500km (기본 10km + 추가 490km) */
  var RK903_MAX_TOTAL_KM = 500;
  var RK903_BASE_KM = 10;
  var RK903_MAX_EXTRA_KM = RK903_MAX_TOTAL_KM - RK903_BASE_KM;   /* 490 */
  var SVCS = ['고장', '사고', '견인', '급유', '배터리', '정비'];
  var SURCH = [
    { k: 'night', lb: '야간 30%', pct: 30 },
    { k: 'holiday', lb: '휴일 30%', pct: 30 },
    { k: 'weather', lb: '악천후 30%', pct: 30 },
    { k: 'special', lb: '특수차 30%', pct: 30 },
    { k: 'highway', lb: '고속도로 10%', pct: 10 }
  ];
  var REPORT_KINDS = ['사고', '고장', '견인', '빵구', '배터리', '급유', '기타'];
  var SYMPTOMS = ['파손', '전복', '화재', '누유', '시동불가', '바퀴', '다중추돌', '기타'];
  var SCAN_KINDS = [
    { k: 'biz', lb: '사업자등록증', sub: '상호·사업자번호·대표자·주소' },
    { k: 'car', lb: '자동차등록증', sub: '차량번호·차종·연식' },
    { k: 'card', lb: '명함', sub: '이름·회사·전화' },
    { k: 'note', lb: '손글씨·기타', sub: '적은 글 그대로' }
  ];
  var PRESETS = {
    hazmat: { lb: '대형·위험물 구난', items: [
      { name: '크레인·구난장비 2대', spec: '25톤 · 윈치 포함 · 4시간', amount: 3600000 },
      { name: '윈치 작업', spec: '구난장비의 40%', amount: 1200000 },
      { name: '기능인력', spec: '1명 · 4시간', amount: 400000 },
      { name: '야간 할증', spec: '20%', amount: 400000 }
    ] },
    flat: { lb: '출장 빵구', items: [
      { name: '출장 기본', spec: '이동 포함', amount: 180000 },
      { name: '타이어 펑크 수리·교체', spec: '규격 225/65R17', amount: 90000 },
      { name: '야간·휴일 할증', spec: '20%', amount: 54000 }
    ] },
    repair: { lb: '출장 정비', items: [
      { name: '부품', spec: '예: 브레이크 패드', amount: 120000 },
      { name: '공임', spec: '정비 작업', amount: 100000 },
      { name: '출장비', spec: '이동거리 기준', amount: 80000 }
    ] },
    custom: { lb: '직접 구성', items: [
      { name: '항목 1', spec: '', amount: 0 },
      { name: '항목 2', spec: '', amount: 0 }
    ] }
  };
  var PRESET_ORDER = ['hazmat', 'flat', 'repair', 'custom'];
  /* v940 (275번) — 구난장비 · 윈치 · 하체작업 단가 (rk932 265번 국토부 고시 표와 동일) */
  var K940_CRANE = [163200, 243600, 374400, 528000, 804800];   /* 구난장비 기본 4시간 (대) */
  var K940_WINCH = [65300, 97400, 149800, 211200, 321900];    /* 윈치 (조/대) — 구난장비의 40% */
  var K940_BODY = [36800, 47700, 66100, 80600, 104000];       /* 하체작업비 */
  var K940_BODY_PRESET = ['에어공급', '브레이크 해제', '드라이브샤프트 탈착', '차축·바퀴 고정', '하부 패널 탈착'];
  function k940Seg() { var k = Number(ST && ST.tier) || 0; return (k >= 1 && k <= 5) ? (k - 1) : -1; }
  function k940Unit(arr) { var i = k940Seg(); return i < 0 ? 0 : arr[i]; }
  function k940Hm(ts) { var d = new Date(ts || now()); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function k940Night(hm) { var m = /^(\d{1,2}):(\d{2})$/.exec(String(hm || '')); if (!m) return false; var h = Number(m[1]); return h >= 20 || h < 6; }
  /* v940 (275번) — 출발·도착 시간으로 야간(20~06시) 할증을 자동 적용·해제 (사용자가 시간을 고치면 다시 계산) */
  function fareAutoNight() {
    if (ST.doc !== 'fare') return false;
    var night = k940Night(ST.depAt) || k940Night(ST.arrAt);
    if (night) { if (!ST.sur.night) { ST.sur.night = true; ST.autoNight = true; } }
    else if (ST.autoNight) { ST.sur.night = false; ST.autoNight = false; }
    return night;
  }

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function digits(v) { return String(v == null ? '' : v).replace(/[^0-9]/g, ''); }
  function now() { return Date.now(); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function money(n) { return (Number(n) || 0).toLocaleString('en-US'); }
  function won(n) { n = Math.round(Number(n) || 0); return n ? money(n) + '원' : '000원'; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function clone(o) { try { return JSON.parse(JSON.stringify(o)); } catch (e) { return o; } }
  function fmtTs(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function fmtDay(d) { d = d || new Date(); return '' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()); }
  function fmtNo(d) { d = d || new Date(); return '' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes()); }
  function pulse(n) { try { if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(n || 8); } catch (e) {} }
  function toast(msg) { try { if (window.__rk71Chat && window.__rk71Chat.toast) window.__rk71Chat.toast(msg); } catch (e) {} }

  function blankSur() { return { night: false, holiday: false, weather: false, special: false, highway: false }; }
  function S() { return ST; }
  var ST;

  function resetState(doc) {
    ST = {
      open: false, doc: doc || '', step: 0, depth: 0, baseDepth: 0, zoom: false, ts: now(),
      biz: { name: '', regNo: '', ceo: '', uptae: '', jongmok: '', addr: '', email: '' },
      car: { plate: '', model: '', year: '', ton: '' },
      me: { name: '', tel: '' },
      custName: '', custTel: '',
      svc: '', tier: 1, extraKm: 0, vat: 'ex', sur: blankSur(), extraAmt: '',
      crane: 0, winch: 0, bodyOn: false, bodyDetail: '', depAt: '', arrAt: '', geoAt: 0, autoNight: false, docNo: '', kmSet: true, guardJump: false,
      preset: '', rows: [],
      rkind: '', place: '', memo: '', symptoms: {}, photos: [],
      scanKind: '', scanImg: '', scanBusy: 0, scanMsg: '', scanFields: {},
      png: '', pdfLen: 0, fileName: '', meta: null, saved: false, savedTx: '', sent: 0,
      savedPng: 0, savedPdf: 0,
      auto: { on: false, left: 0, timer: 0, done: false, cancelled: false },
      voiceJob: null,
      counts: { opens: 0, closes: 0, nexts: 0, backs: 0, saves: 0, autoNexts: 0, pngDl: 0, pdfDl: 0, sends: 0, scanSaves: 0, closesByPop: 0, shrinks: 0 },
      lastAct: null, lastFit: null, ticks: 0, rzT: 0
    };
  }
  resetState('');

  function setAct(type, extra) {
    var o = { type: type, at: now() };
    if (extra) for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) o[k] = extra[k];
    ST.lastAct = o;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     내 정보 1탭 자동 채움 (사업자·차량·이름·연락처)
     ══════════════════════════════════════════════════════════════════════════ */
  function readLegacy() {
    var out = { biz: null, car: null, me: null };
    try {
      var keys = ['rk_member_reg_v1', 'rk-partner-last-v1', 'rk_fleet_reg_v1', 'rk817c_biz_v1', 'rk819_biz_v1'];
      for (var i = 0; i < keys.length; i++) {
        var j = JSON.parse(localStorage.getItem(keys[i]) || 'null');
        if (j && typeof j === 'object' && (j.company || j.bizNo || j.name)) {
          out.biz = { name: clean(j.company || j.name || ''), regNo: clean(j.bizNo || j.no || ''), ceo: clean(j.ceo || ''), uptae: clean(j.bizType || j.type || ''), jongmok: clean(j.bizItem || j.item || ''), addr: clean(j.bizAddr || j.addr || ''), email: clean(j.email || '') };
          break;
        }
      }
    } catch (e0) {}
    try {
      var c = JSON.parse(localStorage.getItem('rk_cust_car_v1') || 'null');
      if (c && typeof c === 'object') out.me = { name: clean(c.name || ''), tel: clean(c.tel || '') };
    } catch (e1) {}
    try {
      var d = JSON.parse(localStorage.getItem('rk_ds_car_v1') || 'null');
      if (d && typeof d === 'object') out.car = { plate: clean(d.carNo || ''), model: clean(String(d.carType || '').replace(d.ton ? (d.ton + '톤') : '\u0000', '').trim() || d.carType || ''), year: '', ton: clean(d.ton || '') };
    } catch (e2) {}
    return out;
  }
  function pullAuto() {
    var got = false;
    try {
      if (window.__rk101 && typeof window.__rk101.getAutoFill === 'function') {
        var af = window.__rk101.getAutoFill();
        if (af && af.biz && (af.biz.name || af.biz.regNo)) {
          ST.biz = { name: clean(af.biz.name || ''), regNo: clean(af.biz.regNo || ''), ceo: clean(af.biz.ceo || ''), uptae: clean(af.biz.uptae || ''), jongmok: clean(af.biz.jongmok || ''), addr: clean(af.biz.addr || ''), email: clean(af.biz.email || '') };
          got = true;
        }
        if (af && af.vehicle && (af.vehicle.plate || af.vehicle.model)) {
          ST.car = { plate: clean(af.vehicle.plate || ''), model: clean(af.vehicle.model || ''), year: clean(af.vehicle.year || ''), ton: clean(af.vehicle.ton || '') };
          got = true;
        }
        if (af && (af.name || af.tel)) { ST.me = { name: clean(af.name || ''), tel: clean(af.tel || af.phone || '') }; got = true; }
      }
    } catch (e0) {}
    if (!got) {
      var lg = readLegacy();
      if (lg.biz) ST.biz = lg.biz;
      if (lg.car) { if (!ST.car.plate && !ST.car.model) ST.car = lg.car; }
      if (lg.me && (lg.me.name || lg.me.tel)) { if (!ST.me.name && !ST.me.tel) ST.me = lg.me; }
    }
    return got;
  }
  function hasBiz() { return !!(ST.biz && (ST.biz.name || ST.biz.regNo)); }
  function hasCar() { return !!(ST.car && (ST.car.plate || ST.car.model)); }
  function bizLine() {
    var b = ST.biz || {};
    var t = [b.name || '내 사업자 미등록', b.regNo ? ('사업자 ' + b.regNo) : '', b.ceo ? ('대표 ' + b.ceo) : ''].filter(Boolean).join(' · ');
    return t;
  }
  function carDetail() {
    var c = ST.car || {};
    return [c.model || '', c.year ? (c.year + '년') : '', c.ton ? (c.ton + '톤') : ''].filter(Boolean).join(' · ');
  }
  function carLine() {
    var c = ST.car || {};
    return [c.plate || '', c.model || '', c.year ? (c.year + '년') : '', c.ton ? (c.ton + '톤') : ''].filter(Boolean).join(' ') || '내 차량 미등록';
  }

  /* ══════════════════════════════════════════════════════════════════════════
     계산 — 견적서 / 청구서
     ══════════════════════════════════════════════════════════════════════════ */
  function tierOf() { for (var i = 0; i < TIERS.length; i++) if (TIERS[i].k === ST.tier) return TIERS[i]; return TIERS[0]; }
  function surPct() {
    var s = ST.sur; var nh = (s.night ? 30 : 0) + (s.holiday ? 30 : 0); if (nh > 60) nh = 60;
    var v = nh + (s.weather ? 30 : 0) + (s.special ? 30 : 0) + (s.highway ? 10 : 0);
    return v;
  }
  function surLabels() {
    var out = []; for (var i = 0; i < SURCH.length; i++) if (ST.sur[SURCH[i].k]) out.push(SURCH[i].lb.replace(' ', ''));
    return out.join(' · ');
  }
  function estBaseSupply() {
    var t = tierOf();
    /* v926 (216번) — 1km 단위 정밀: 10km 기본 + 추가 km × (10km당 요금 ÷ 10) */
    return Math.round(t.base + ((Number(ST.extraKm) || 0) * t.per10) / 10);
  }
  /* ══ v906 (85번 부가세 규칙) — 국토부 표준 요금 = 부가세 포함 고정 · 협의 추가 금액만 포함/별도 토글 ══ */
  function estStdTotal() {
    /* 국토부 표준 몫: 기본 10km + 초과거리 + 할증 — 부가세 포함 금액 그대로 */
    var base = estBaseSupply();
    var pct = surPct();
    return base + Math.round(base * pct / 100);
  }
  function stdBreakdown(total) {
    total = Math.round(Number(total) || 0);
    var sp = Math.round(total / 1.1);
    return { supply: sp, vat: total - sp, total: total };
  }
  function estItems() {
    var t = tierOf(), out = [];
    out.push({ name: '기본 견인요금 (' + t.lb + ' · 기본 10km 포함)', spec: t.sub + ' · 부가세 포함', amount: t.base });
    if (ST.extraKm > 0) out.push({ name: '초과거리 ' + ST.extraKm + 'km', spec: '10km당 ' + money(t.per10) + '원 기준 · 1km 정밀 · 부가세 포함', amount: Math.round((ST.extraKm * t.per10) / 10) });
    var pct = surPct();
    if (pct > 0) out.push({ name: '할증 ' + pct + '%', spec: surLabels() + ' · 부가세 포함', amount: Math.round(estBaseSupply() * pct / 100) });
    var ex = Math.round(Number(ST.extraAmt) || 0);
    if (ex > 0) {
      var em = vatCalc(ex);
      out.push({ name: '협의 추가', spec: '현장 협의 · 부가세 ' + (ST.vat === 'in' ? '포함' : '별도'), amount: em.total });
    }
    return out;
  }
  function estSupply() { var s = 0, it = estItems(); for (var i = 0; i < it.length; i++) s += it[i].amount; return s; }
  function vatCalc(supply) {
    supply = Math.round(Number(supply) || 0);
    if (ST.vat === 'in') { var sp = Math.round(supply / 1.1); return { supply: sp, vat: supply - sp, total: supply }; }
    var v = Math.round(supply * 0.1); return { supply: supply, vat: v, total: supply + v };
  }
  function estMoney() {
    var std = estStdTotal();
    var sb = stdBreakdown(std);
    var exAmt = Math.round(Number(ST.extraAmt) || 0);
    var em = vatCalc(exAmt);
    return {
      supply: sb.supply + em.supply, vat: sb.vat + em.vat, total: sb.total + em.total,
      stdTotal: sb.total, stdSupply: sb.supply, stdVat: sb.vat,
      extraAmt: exAmt, extraTotal: em.total, extraSupply: em.supply, extraVat: em.vat
    };
  }
  /* v906 — 표준 요금 계산서(국토부 표준) 전용 계산: 부가세 포함 고정
     v940 (275번) — 구간을 고르기 전에는 0원(빈칸 시작) · 구난장비 · 윈치 · 하체작업 합산 */
  function fareTier() { var k = Number(ST.tier) || 0; for (var i = 0; i < TIERS.length; i++) if (TIERS[i].k === k) return TIERS[i]; return null; }
  function fareBase() { var t = fareTier(); if (!t) return 0; return t.base + Math.round(((Number(ST.extraKm) || 0) * t.per10) / 10); }
  function fareItems() {
    var t = fareTier(), out = [];
    if (!t) return out;
    out.push({ name: '기본 견인요금 (' + t.lb + ' · 10km 포함)', spec: t.sub, amount: t.base });
    if (ST.extraKm > 0) out.push({ name: '초과거리 ' + ST.extraKm + 'km (총 ' + (RK903_BASE_KM + ST.extraKm) + 'km)', spec: '10km당 ' + money(t.per10) + '원 기준 · 1km 단위 정밀', amount: Math.round((ST.extraKm * t.per10) / 10) });
    var pct = surPct();
    if (pct > 0) out.push({ name: '할증 ' + pct + '%', spec: surLabels(), amount: Math.round(fareBase() * pct / 100) });
    if ((Number(ST.crane) || 0) > 0) out.push({ name: '구난장비 ' + ST.crane + '대 (기본 4시간)', spec: t.lb + ' 단가 · ' + money(k940Unit(K940_CRANE)) + '원 × ' + ST.crane, amount: k940Unit(K940_CRANE) * ST.crane });
    if ((Number(ST.winch) || 0) > 0) out.push({ name: '윈치 ' + ST.winch + '대', spec: '구난장비 사용료의 40% · ' + money(k940Unit(K940_WINCH)) + '원 × ' + ST.winch, amount: k940Unit(K940_WINCH) * ST.winch });
    if (ST.bodyOn) out.push({ name: '하체작업 — ' + (ST.bodyDetail || '세부 작업명 미입력'), spec: '하체작업비 · ' + t.lb + ' 단가', amount: k940Unit(K940_BODY) });
    return out;
  }
  function fareTotal() { var s = 0, it = fareItems(); for (var i = 0; i < it.length; i++) s += it[i].amount; return s; }
  function fareMoney() { return stdBreakdown(fareTotal()); }
  /* v926 (216번) — 견인 거리 1km 정밀 입력 줄: −10 / −1 / [총 km 숫자 직접 입력] / +1 / +10
     v940 (275번) — 진입 시 빈칸 시작(kmSet=false 이면 빈칸으로 보임) */
  function kmRowHtml() {
    var has = ST.kmSet !== false;
    var total = has ? (RK903_BASE_KM + (Number(ST.extraKm) || 0)) : '';
    return '<div class="rk903-kmrow rk926-kmrow5" role="group" aria-label="견인 거리 1km 정밀 입력 — 최대 500km">' +
      '<button type="button" class="rk903-kmbtn rk926-km10" id="rk903KmMinus" aria-label="10km 빼기">−10</button>' +
      '<button type="button" class="rk903-kmbtn rk926-km1" id="rk903KmMinus1" aria-label="1km 빼기">−1</button>' +
      '<label class="rk926-kmnumwrap"><input class="rk903-kmnum rk926-kmnum" id="rk903KmNum" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off" value="' + total + '" placeholder="km" aria-label="총 견인 거리 km — 숫자로 직접 입력"><span>km</span></label>' +
      '<button type="button" class="rk903-kmbtn rk926-km1" id="rk903KmPlus1" aria-label="1km 더하기">+1</button>' +
      '<button type="button" class="rk903-kmbtn rk926-km10" id="rk903KmPlus" aria-label="10km 더하기">+10</button>' +
    '</div>' +
    '<div class="rk903-kmnote rk926-kmnote" id="rk903KmNote">' + kmNoteText() + '</div>';
  }
  function kmNoteText() {
    if (ST.kmSet === false) return '거리 칸은 비어 있어요 · 입력하거나 구간을 고르면 기본 10km로 시작해요 (최대 ' + RK903_MAX_TOTAL_KM + 'km)';
    var ex = Number(ST.extraKm) || 0;
    if (ex > 0) return '기본 10km + 초과 ' + ex + 'km (총 ' + (RK903_BASE_KM + ex) + 'km) · 1km 단위 정밀 계산';
    return '기본 10km 포함 · 1km 단위 정밀 입력 (최대 ' + RK903_MAX_TOTAL_KM + 'km)';
  }
  function rowsSupply() { var s = 0; for (var i = 0; i < ST.rows.length; i++) s += Number(ST.rows[i].amount) || 0; return s; }
  function annexMoney() { return vatCalc(rowsSupply()); }
  function docItems() { return ST.doc === 'annex' ? ST.rows : (ST.doc === 'fare' ? fareItems() : estItems()); }
  function docSupply() { return ST.doc === 'annex' ? rowsSupply() : (ST.doc === 'fare' ? fareMoney().supply : estSupply()); }
  function docMoney() {
    if (ST.doc === 'annex') return annexMoney();
    if (ST.doc === 'fare') return fareMoney();
    return estMoney();
  }
  /* 화면·안내용 부가세 문구 — 국토부 표준은 포함 고정, 협의는 선택값 */
  function vatNote() {
    if (ST.doc === 'fare') return '부가세 포함';
    if (ST.doc === 'annex') return ST.vat === 'in' ? '부가세 포함' : '부가세 별도';
    return (Number(ST.extraAmt) || 0) > 0
      ? ('국토부 표준 부가세 포함 · 협의 추가 부가세 ' + (ST.vat === 'in' ? '포함' : '별도'))
      : '국토부 표준 · 부가세 포함';
  }

  /* ══════════════════════════════════════════════════════════════════════════
     DOM
     ══════════════════════════════════════════════════════════════════════════ */
  function buildDom() {
    if (id('rk903Root')) return;
    var d = document.createElement('div');
    d.id = 'rk903Root';
    d.hidden = true;
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', '문서 원터치 3단계');
    d.innerHTML =
      '<div class="rk903-top">' +
        '<button type="button" class="rk903-topback" id="rk903TopBack" aria-label="뒤로 — 이전 단계로">←</button>' +
        '<div class="rk903-toptt"><b id="rk903Head">견적서</b><span id="rk903Sub">전국렉카연대 · 원터치 3단계</span></div>' +
        '<span class="rk903-prog" id="rk903Prog">1 / 3</span>' +
      '</div>' +
      '<div class="rk903-main"><div class="rk903-card" id="rk903Card"><div class="rk903-body" id="rk903Body"></div></div></div>' +
      '<div class="rk903-row" id="rk903Row"></div>' +
      '<div class="rk903-zoom" id="rk903Zoom" hidden role="dialog" aria-label="문서 크게 보기">' +
        '<div class="rk903-zoom-in"><img id="rk903ZoomImg" alt="문서 미리보기"></div>' +
        '<div class="rk903-zoom-btns"><a id="rk903ZoomDl" download="document.png" href="#">PNG 내려받기</a><button type="button" id="rk903ZoomClose">닫기</button></div>' +
      '</div>' +
      '<input type="file" id="rk903PhotoFile" accept="image/*" hidden aria-hidden="true">' +
      '<input type="file" id="rk903ScanFile" accept="image/*" hidden aria-hidden="true">';
    document.body.appendChild(d);
  }

  /* ── 1/3 (견적서·청구서) ─────────────────────────────────────────────── */
  function step0Est() {
    var b = ST.biz || {}, c = ST.car || {};
    var kinds = '';
    for (var i = 0; i < SVCS.length; i++) {
      kinds += '<button type="button" class="rk903-kind' + (ST.svc === SVCS[i] ? ' is-on' : '') + '" data-svc="' + SVCS[i] + '">' + SVCS[i] + '</button>';
    }
    var bz = hasBiz()
      ? '<div class="rk903-af-l"><b>' + esc(b.name || '내 사업자') + '</b><span>' + esc([b.regNo ? ('사업자 ' + b.regNo) : '', b.ceo ? ('대표 ' + b.ceo) : ''].filter(Boolean).join(' · ')) + '</span></div>'
      : '<div class="rk903-af-l is-empty"><b>내 사업자 미등록</b><span>내 정보 › 가입하기에서 등록하면 1탭 자동 채움</span></div>';
    var cr = hasCar()
      ? '<div class="rk903-af-l"><b>' + esc(c.plate || '내 차량') + '</b><span>' + esc([c.model || '', c.year ? (c.year + '년') : '', c.ton ? (c.ton + '톤') : ''].filter(Boolean).join(' · ') || '내 정보 차량') + '</span></div>'
      : '<div class="rk903-af-l is-empty"><b>내 차량 미등록</b><span>내 정보에서 차량을 등록하면 자동 채움</span></div>';
    return '<div class="rk903-step" data-step="0">' +
      '<div class="rk903-hd"><b class="rk903-ttl">유형 · 기본정보</b><span class="rk903-hint">업무 유형 1탭이면 다음 단계</span></div>' +
      '<div class="rk903-grid2">' +
        '<div class="rk903-col rk903-col-hero">' +
          '<div class="rk903-auto" id="rk903Auto">' +
            '<div class="rk903-auto-hd"><b>내 정보 자동 채움</b><button type="button" class="rk903-mini" id="rk903Repull">다시 채우기</button></div>' +
            '<div class="rk903-auto-r"><span class="rk903-tag">공급자</span>' + bz + '</div>' +
            '<div class="rk903-auto-r"><span class="rk903-tag">차량</span>' + cr + '</div>' +
          '</div>' +
          '<div class="rk903-2col">' +
            '<label class="rk903-field"><span>받는 분 · 상호 (선택)</span><input class="rk903-inp" id="rk903Cust" type="text" placeholder="예: 강성민" autocomplete="off" value="' + esc(ST.custName) + '"></label>' +
            '<label class="rk903-field"><span>연락처 (선택)</span><input class="rk903-inp" id="rk903Tel" type="tel" placeholder="010-0000-0000" autocomplete="off" value="' + esc(ST.custTel) + '"></label>' +
          '</div>' +
        '</div>' +
        '<div class="rk903-col">' +
          '<div class="rk903-lb">업무 유형 — 1탭이면 금액으로 넘어가요</div>' +
          '<div class="rk903-kinds" role="group" aria-label="업무 유형">' + kinds + '</div>' +
          '<div class="rk903-seg rk903-docseg" role="group" aria-label="문서 종류 전환">' +
            '<button type="button" id="rk903SegEst" class="' + (ST.doc === 'estimate' ? 'is-on' : '') + '" aria-pressed="' + (ST.doc === 'estimate' ? 'true' : 'false') + '">견적서</button>' +
            '<button type="button" id="rk903SegInv" class="' + (ST.doc === 'invoice' ? 'is-on' : '') + '" aria-pressed="' + (ST.doc === 'invoice' ? 'true' : 'false') + '">청구서</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  /* ── 1/3 (별첨 내역표) ──────────────────────────────────────────────── */
  function step0Annex() {
    var ps = '';
    for (var i = 0; i < PRESET_ORDER.length; i++) {
      var k = PRESET_ORDER[i], p = PRESETS[k];
      ps += '<button type="button" class="rk903-preset' + (ST.preset === k ? ' is-on' : '') + '" data-preset="' + k + '"><b>' + esc(p.lb) + '</b><small>' + p.items.length + '개 항목</small></button>';
    }
    var b = ST.biz || {}, c = ST.car || {};
    return '<div class="rk903-step" data-step="0">' +
      '<div class="rk903-hd"><b class="rk903-ttl">유형 · 기본정보</b><span class="rk903-hint">프리셋 1탭이면 항목으로</span></div>' +
      '<div class="rk903-grid2">' +
        '<div class="rk903-col rk903-col-hero">' +
          '<div class="rk903-auto">' +
            '<div class="rk903-auto-hd"><b>내 정보 자동 채움</b><button type="button" class="rk903-mini" id="rk903Repull">다시 채우기</button></div>' +
            '<div class="rk903-auto-r"><span class="rk903-tag">공급자</span><div class="rk903-af-l' + (hasBiz() ? '' : ' is-empty') + '"><b>' + esc(hasBiz() ? (b.name || '내 사업자') : '내 사업자 미등록') + '</b><span>' + esc(hasBiz() ? ([b.regNo ? ('사업자 ' + b.regNo) : '', b.ceo ? ('대표 ' + b.ceo) : ''].filter(Boolean).join(' · ')) : '내 정보에서 등록하면 1탭 자동 채움') + '</span></div></div>' +
            '<div class="rk903-auto-r"><span class="rk903-tag">차량</span><div class="rk903-af-l' + (hasCar() ? '' : ' is-empty') + '"><b>' + esc(hasCar() ? (c.plate || '내 차량') : '내 차량 미등록') + '</b><span>' + esc(hasCar() ? ([c.model || '', c.ton ? (c.ton + '톤') : ''].filter(Boolean).join(' · ') || '내 정보 차량') : '내 정보에서 차량을 등록하면 자동으로 들어와요') + '</span></div></div>' +
          '</div>' +
          '<div class="rk903-2col">' +
            '<label class="rk903-field"><span>받는 분 · 상호 (선택)</span><input class="rk903-inp" id="rk903Cust" type="text" placeholder="예: 강성민" autocomplete="off" value="' + esc(ST.custName) + '"></label>' +
            '<label class="rk903-field"><span>연락처 (선택)</span><input class="rk903-inp" id="rk903Tel" type="tel" placeholder="010-0000-0000" autocomplete="off" value="' + esc(ST.custTel) + '"></label>' +
          '</div>' +
        '</div>' +
        '<div class="rk903-col">' +
          '<div class="rk903-lb">내역 프리셋 — 1탭이면 항목으로 넘어가요</div>' +
          '<div class="rk903-presets" role="group" aria-label="별첨 내역표 프리셋">' + ps + '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  /* ── 1/3 (출동·사고 보고서) ─────────────────────────────────────────── */
  function step0Report() {
    var ks = '';
    for (var i = 0; i < REPORT_KINDS.length; i++) {
      ks += '<button type="button" class="rk903-kind' + (ST.rkind === REPORT_KINDS[i] ? ' is-on' : '') + '" data-rkind="' + REPORT_KINDS[i] + '">' + REPORT_KINDS[i] + '</button>';
    }
    return '<div class="rk903-step" data-step="0">' +
      '<div class="rk903-hd"><b class="rk903-ttl">현장 정보</b><span class="rk903-hint">현장 유형 1탭이면 사진·증상으로</span></div>' +
      '<div class="rk903-grid2">' +
        '<div class="rk903-col rk903-col-hero">' +
          '<div class="rk903-auto">' +
            '<div class="rk903-auto-hd"><b>현장 정보 자동 채움</b><button type="button" class="rk903-mini" id="rk903GeoBtn">현재 위치</button></div>' +
            '<div class="rk903-auto-r"><span class="rk903-tag">일시</span><div class="rk903-af-l"><b>' + esc(fmtTs(new Date())) + '</b><span>지금 자동 기록</span></div></div>' +
            '<div class="rk903-auto-r"><span class="rk903-tag">차량</span><div class="rk903-af-l' + (hasCar() ? '' : ' is-empty') + '"><b>' + esc(hasCar() ? (ST.car.plate || '내 차량') : '내 차량 미등록') + '</b><span>' + esc(hasCar() ? (carDetail() || '내 정보 차량') : '내 정보에서 차량을 등록하면 자동으로 들어와요') + '</span></div></div>' +
          '</div>' +
          '<label class="rk903-field"><span>현장 위치</span><input class="rk903-inp" id="rk903Place" type="text" placeholder="예: 서울 강남구 역삼동 · 경부고속도로 17km" autocomplete="off" value="' + esc(ST.place) + '"></label>' +
        '</div>' +
        '<div class="rk903-col">' +
          '<div class="rk903-lb">현장 유형 — 1탭이면 다음 단계로 넘어가요</div>' +
          '<div class="rk903-kinds" role="group" aria-label="현장 유형">' + ks + '</div>' +
          '<label class="rk903-field"><span>차량번호 (선택)</span><input class="rk903-inp" id="rk903RPlate" type="text" placeholder="예: 87더9902" autocomplete="off" value="' + esc(ST.car.plate || '') + '"></label>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  /* ── 1/3 (서류 스캔) ─────────────────────────────────────────────────── */
  function step0Scan() {
    var h = '';
    for (var i = 0; i < SCAN_KINDS.length; i++) {
      var k = SCAN_KINDS[i];
      h += '<button type="button" class="rk903-scank' + (ST.scanKind === k.k ? ' is-on' : '') + '" data-scank="' + k.k + '"><b>' + esc(k.lb) + '</b><small>' + esc(k.sub) + '</small></button>';
    }
    return '<div class="rk903-step" data-step="0">' +
      '<div class="rk903-hd"><b class="rk903-ttl">문서 종류</b><span class="rk903-hint">1탭이면 촬영·인식으로</span></div>' +
      '<div class="rk903-scangrid" role="group" aria-label="서류 종류">' + h + '</div>' +
      '<div class="rk903-scanlead">사진 한 장이면 상호·사업자번호·차량번호가 저절로 읽혀 <b>내 정보</b>와 <b>견적서·청구서</b>에 1탭으로 들어가요.</div>' +
    '</div>';
  }

  /* ── 2/3 (견적서·청구서) ────────────────────────────────────────────── */
  function step1Est() {
    var t = tierOf(), m = estMoney();
    var tiers = '';
    for (var i = 0; i < TIERS.length; i++) {
      var tt = TIERS[i];
      tiers += '<button type="button" class="rk903-tier' + (ST.tier === tt.k ? ' is-on' : '') + '" data-tier="' + tt.k + '" aria-pressed="' + (ST.tier === tt.k ? 'true' : 'false') + '"><b>' + tt.lb + '</b><small>' + money(tt.base) + '</small></button>';
    }
    var sur = '';
    for (var j = 0; j < SURCH.length; j++) {
      var sc = SURCH[j];
      sur += '<button type="button" class="rk903-sur' + (ST.sur[sc.k] ? ' is-on' : '') + '" data-sur="' + sc.k + '" aria-pressed="' + (ST.sur[sc.k] ? 'true' : 'false') + '">' + sc.lb + '</button>';
    }
    var kmTx = ST.extraKm > 0 ? ('기본 10km + 추가 ' + ST.extraKm + 'km') : '기본 10km 포함';
    return '<div class="rk903-step" data-step="1">' +
      '<div class="rk903-hd"><b class="rk903-ttl">항목 · 금액</b><span class="rk903-hint">칩 1탭으로 더하고 빼요</span></div>' +
      '<div class="rk903-grid2">' +
        '<div class="rk903-col rk903-col-hero">' +
          '<div class="rk903-total">' +
            '<span class="lb">총 ' + (ST.doc === 'invoice' ? '청구' : '견적') + ' 금액</span>' +
            '<b class="amt" id="rk903TotalAmt">' + won(m.total) + '</b>' +
            '<span class="sub" id="rk903TotalSub">공급가액 ' + won(m.supply) + ' · 부가세 ' + won(m.vat) + '</span>' +
          '</div>' +
          '<div class="rk903-lb">협의 추가금 부가세 — 국토부 표준은 포함 고정</div>' +
          '<div class="rk903-seg" role="group" aria-label="협의 추가금 부가세 기준">' +
            '<button type="button" id="rk903VatEx" class="' + (ST.vat !== 'in' ? 'is-on' : '') + '" aria-pressed="' + (ST.vat !== 'in' ? 'true' : 'false') + '">부가세 별도</button>' +
            '<button type="button" id="rk903VatIn" class="' + (ST.vat === 'in' ? 'is-on' : '') + '" aria-pressed="' + (ST.vat === 'in' ? 'true' : 'false') + '">부가세 포함</button>' +
          '</div>' +
          kmRowHtml() +
          '<label class="rk903-field"><span>기타 추가 금액 (선택 · 원)</span><input class="rk903-inp rk903-amtinp" id="rk903ExtraAmt" type="text" inputmode="numeric" placeholder="예: 50000" autocomplete="off" value="' + esc(ST.extraAmt) + '"></label>' +
        '</div>' +
        '<div class="rk903-col">' +
          '<div class="rk903-lb">국토교통부 표준 요금 — 구간 1탭</div>' +
          '<div class="rk903-tiers" role="group" aria-label="국토교통부 표준 구간">' + tiers + '</div>' +
          '<div class="rk903-lb">할증 — 여러 개 1탭 선택 (' + (surPct() ? (surPct() + '% 적용') : '없음') + ')</div>' +
          '<div class="rk903-surs" role="group" aria-label="할증">' + sur + '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  /* ── 1/3 · 2/3 (표준 요금 계산서 — 국토부 표준 · 부가세 포함 고정) ──────
     v940 (275번) — 진입 시 빈칸 시작(구간 미선택 · 거리 빈칸 · 0원) · 출발/도착 시간 자동 적용 · 구난장비·윈치·하체작업은 2/3에서 수량 입력 */
  function fareTimeHtml() {
    return '<div class="rk940-times" id="rk940Times" role="group" aria-label="출발·도착 시간 — 위치 기반 자동 기록">' +
      '<div class="rk940-times-hd"><b>출발 · 도착 시간</b><span>위치 기준 자동 기록 · 눌러서 고칠 수 있어요</span></div>' +
      '<div class="rk940-times-row">' +
        '<label class="rk940-time"><span>출발</span><input id="rk903DepAt" type="time" value="' + esc(ST.depAt || '') + '" aria-label="출발 시간"></label>' +
        '<label class="rk940-time"><span>도착</span><input id="rk903ArrAt" type="time" value="' + esc(ST.arrAt || '') + '" aria-label="도착 시간"></label>' +
      '</div>' +
      '<div class="rk940-times-note" id="rk903TimeNote">' + (ST.autoNight ? '야간(20시~06시) 시간대라 «야간 30%» 할증을 자동 적용했어요' : '시간을 고치면 야간 할증이 자동으로 다시 계산돼요') + '</div>' +
    '</div>';
  }
  function step0Fare() {
    var c = ST.car || {};
    var tiers = '';
    for (var i = 0; i < TIERS.length; i++) {
      var tt = TIERS[i];
      tiers += '<button type="button" class="rk903-tier' + (ST.tier === tt.k ? ' is-on' : '') + '" data-tier="' + tt.k + '" aria-pressed="' + (ST.tier === tt.k ? 'true' : 'false') + '"><b>' + tt.lb + '</b><small>' + money(tt.base) + '</small></button>';
    }
    var m = fareMoney();
    var picked = !!fareTier();
    var cr = hasCar()
      ? '<div class="rk903-af-l"><b>' + esc(c.plate || '내 차량') + '</b><span>' + esc([c.model || '', c.year ? (c.year + '년') : '', c.ton ? (c.ton + '톤') : ''].filter(Boolean).join(' · ') || '내 정보 차량') + '</span></div>'
      : '<div class="rk903-af-l is-empty"><b>내 차량 미등록</b><span>내 정보에서 차량을 등록하면 자동 채움</span></div>';
    return '<div class="rk903-step" data-step="0">' +
      '<div class="rk903-hd"><b class="rk903-ttl">차량 · 거리</b><span class="rk903-hint">구간 1탭 · 거리 1km 정밀</span></div>' +
      '<div class="rk903-grid2">' +
        '<div class="rk903-col rk903-col-hero">' +
          '<div class="rk903-auto">' +
            '<div class="rk903-auto-hd"><b>내 차량 자동 채움</b><button type="button" class="rk903-mini" id="rk903Repull">다시 채우기</button></div>' +
            '<div class="rk903-auto-r"><span class="rk903-tag">차량</span>' + cr + '</div>' +
          '</div>' +
          '<div class="rk903-total" id="rk940FareTotal">' +
            '<span class="lb">국토부 표준 요금 · 부가세 포함</span>' +
            '<b class="amt" id="rk903TotalAmt">' + (picked ? won(m.total) : '0원') + '</b>' +
            '<span class="sub" id="rk903TotalSub">' + (picked ? ('공급가액 ' + won(m.supply) + ' · 부가세 ' + won(m.vat)) : '아직 비어 있어요 — 차종 구간과 거리를 넣어 주세요') + '</span>' +
          '</div>' +
          fareTimeHtml() +
        '</div>' +
        '<div class="rk903-col">' +
          '<div class="rk903-lb">차종 구간 — 국토부 표준 1탭</div>' +
          '<div class="rk903-tiers" role="group" aria-label="국토부 표준 구간">' + tiers + '</div>' +
          '<div class="rk903-lb">견인 거리 — 10km 기본 포함 · 초과 1km마다 정밀 가산 (최대 500km)</div>' +
          kmRowHtml() +
          '<div class="rk903-scanlead">국토부 표준 요금은 <b>부가세 포함</b> 금액이에요.</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }
  function fareEqHtml() {
    var t = fareTier();
    if (!t) return '';
    var cu = k940Unit(K940_CRANE), wu = k940Unit(K940_WINCH), bu = k940Unit(K940_BODY);
    var chips = '';
    for (var i = 0; i < K940_BODY_PRESET.length; i++) {
      var bp = K940_BODY_PRESET[i];
      chips += '<button type="button" class="rk940-bchip' + (ST.bodyDetail === bp ? ' is-on' : '') + '" data-bodychip="' + esc(bp) + '">' + esc(bp) + '</button>';
    }
    return '<div class="rk940-eq" id="rk940Eq">' +
      '<div class="rk903-lb">구난장비 · 윈치 투입 수량 <em class="rk940-eq-unit">' + t.lb + ' 단가</em></div>' +
      '<div class="rk940-eq-row">' +
        '<span class="rk940-eq-nm"><b>구난장비</b><em>' + money(cu) + '원 · 기본 4시간</em></span>' +
        '<span class="rk940-step"><button type="button" id="rk940CraneMinus" aria-label="구난장비 1대 빼기">−</button><b id="rk940CraneN">' + (ST.crane || 0) + '</b><button type="button" id="rk940CranePlus" aria-label="구난장비 1대 더하기">+</button></span>' +
      '</div>' +
      '<div class="rk940-eq-row">' +
        '<span class="rk940-eq-nm"><b>윈치</b><em>' + money(wu) + '원 · 구난장비의 40%</em></span>' +
        '<span class="rk940-step"><button type="button" id="rk940WinchMinus" aria-label="윈치 1대 빼기">−</button><b id="rk940WinchN">' + (ST.winch || 0) + '</b><button type="button" id="rk940WinchPlus" aria-label="윈치 1대 더하기">+</button></span>' +
      '</div>' +
      '<button type="button" class="rk940-bodytg' + (ST.bodyOn ? ' is-on' : '') + '" id="rk940BodyTg" aria-pressed="' + (ST.bodyOn ? 'true' : 'false') + '"><span>하체작업</span><em>' + money(bu) + '원</em></button>' +
      '<div class="rk940-bodybox" id="rk940BodyBox"' + (ST.bodyOn ? '' : ' hidden') + '>' +
        '<div class="rk940-bchips" role="group" aria-label="하체작업 세부 작업 1탭">' + chips + '</div>' +
        '<input class="rk903-inp rk940-bdetail" id="rk940BodyDetail" type="text" maxlength="40" placeholder="하체 세부 작업명 직접 입력 (예: 에어공급)" aria-label="하체작업 세부 실제 작업명" value="' + esc(ST.bodyDetail || '') + '">' +
      '</div>' +
    '</div>';
  }
  function step1Fare() {
    var m = fareMoney(), items = fareItems(), picked = !!fareTier();
    var sur = '';
    for (var j = 0; j < SURCH.length; j++) {
      var sc = SURCH[j];
      sur += '<button type="button" class="rk903-sur' + (ST.sur[sc.k] ? ' is-on' : '') + '" data-sur="' + sc.k + '" aria-pressed="' + (ST.sur[sc.k] ? 'true' : 'false') + '">' + sc.lb + '</button>';
    }
    var rows = '';
    if (!items.length) rows = '<div class="rk903-brow rk940-empty"><span>아직 금액이 없어요 — 먼저 차종 구간을 골라 주세요</span><b>0원</b></div>';
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      rows += '<div class="rk903-brow"><span>' + esc(it.name) + (it.spec ? ('<em>' + esc(it.spec) + '</em>') : '') + '</span><b>' + money(it.amount) + '원</b></div>';
    }
    var tm = (ST.depAt || ST.arrAt) ? '<div class="rk940-times-sum" id="rk940TimesSum">출발 ' + esc(ST.depAt || '—') + ' · 도착 ' + esc(ST.arrAt || '—') + '</div>' : '';
    return '<div class="rk903-step" data-step="1">' +
      '<div class="rk903-hd"><b class="rk903-ttl">할증 · 금액</b><span class="rk903-hint">칩 1탭으로 더하고 빼요</span></div>' +
      '<div class="rk903-grid2">' +
        '<div class="rk903-col rk903-col-hero">' +
          '<div class="rk903-total">' +
            '<span class="lb">국토부 표준 요금 · 부가세 포함</span>' +
            '<b class="amt" id="rk903TotalAmt">' + won(m.total) + '</b>' +
            '<span class="sub" id="rk903TotalSub">' + (picked ? ('공급가액 ' + won(m.supply) + ' · 부가세 ' + won(m.vat)) : '구간을 고르면 금액이 계산돼요') + '</span>' +
          '</div>' +
          tm +
          '<div class="rk903-break" id="rk903Break">' + rows + '</div>' +
        '</div>' +
        '<div class="rk903-col">' +
          '<div class="rk903-lb">할증 — 여러 개 1탭 선택 (' + (surPct() ? (surPct() + '% 적용') : '없음') + ')</div>' +
          '<div class="rk903-surs" role="group" aria-label="할증">' + sur + '</div>' +
          fareEqHtml() +
          '<div class="rk903-scanlead">부가세 포함 금액이 고정이에요 — 부가세 포함/별도 선택은 협의 요금에서 정해요.</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  /* ── 2/3 (별첨 내역표) ──────────────────────────────────────────────── */
  function step1Annex() {
    var m = annexMoney();
    var rows = '';
    for (var i = 0; i < ST.rows.length; i++) {
      var r = ST.rows[i];
      rows += '<div class="rk903-rowitem">' +
        '<input class="rk903-inp rk903-rname" data-row="' + i + '" data-f="name" type="text" placeholder="항목 이름" aria-label="항목 ' + (i + 1) + ' 이름" value="' + esc(r.name) + '">' +
        '<input class="rk903-inp rk903-ramt" data-row="' + i + '" data-f="amount" type="text" inputmode="numeric" placeholder="0" aria-label="항목 ' + (i + 1) + ' 금액" value="' + esc(r.amount ? money(r.amount) : '') + '">' +
        '<button type="button" class="rk903-rdel" data-delrow="' + i + '" aria-label="항목 ' + (i + 1) + ' 삭제">−</button>' +
      '</div>';
    }
    return '<div class="rk903-step" data-step="1">' +
      '<div class="rk903-hd"><b class="rk903-ttl">항목 · 금액</b><span class="rk903-hint">칸을 눌러 고치고 + 로 더해요</span></div>' +
      '<div class="rk903-grid2">' +
        '<div class="rk903-col rk903-col-hero">' +
          '<div class="rk903-total">' +
            '<span class="lb">별첨 내역 합계</span>' +
            '<b class="amt" id="rk903TotalAmt">' + won(m.total) + '</b>' +
            '<span class="sub" id="rk903TotalSub">공급가액 ' + won(m.supply) + ' · 부가세 ' + won(m.vat) + '</span>' +
          '</div>' +
          '<div class="rk903-seg" role="group" aria-label="부가세 기준">' +
            '<button type="button" id="rk903VatEx" class="' + (ST.vat !== 'in' ? 'is-on' : '') + '" aria-pressed="' + (ST.vat !== 'in' ? 'true' : 'false') + '">부가세 별도</button>' +
            '<button type="button" id="rk903VatIn" class="' + (ST.vat === 'in' ? 'is-on' : '') + '" aria-pressed="' + (ST.vat === 'in' ? 'true' : 'false') + '">부가세 포함</button>' +
          '</div>' +
        '</div>' +
        '<div class="rk903-col">' +
          '<div class="rk903-lb">세부 항목 (' + ST.rows.length + '개) — 금액은 합의 총액 기준으로 협의 수정 가능</div>' +
          '<div class="rk903-rows" id="rk903Rows">' + rows + '</div>' +
          '<button type="button" class="rk903-addrow" id="rk903AddRow">+ 항목 추가</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  /* ── 2/3 (출동·사고 보고서) ─────────────────────────────────────────── */
  function step1Report() {
    var sy = '';
    for (var i = 0; i < SYMPTOMS.length; i++) {
      sy += '<button type="button" class="rk903-sur' + (ST.symptoms[SYMPTOMS[i]] ? ' is-on' : '') + '" data-sym="' + SYMPTOMS[i] + '" aria-pressed="' + (ST.symptoms[SYMPTOMS[i]] ? 'true' : 'false') + '">' + SYMPTOMS[i] + '</button>';
    }
    var ph = '';
    for (var j = 0; j < ST.photos.length; j++) ph += '<span class="rk903-phthumb"><img src="' + ST.photos[j] + '" alt="현장 사진 ' + (j + 1) + '" draggable="false"></span>';
    return '<div class="rk903-step" data-step="1">' +
      '<div class="rk903-hd"><b class="rk903-ttl">사진 · 증상</b><span class="rk903-hint">증상 칩은 여러 개 1탭</span></div>' +
      '<div class="rk903-grid2">' +
        '<div class="rk903-col rk903-col-hero">' +
          '<div class="rk903-photo" id="rk903PhotoBox">' +
            (ph ? ph : '<span class="rk903-ph-empty">현장 사진을 1탭으로 더해요 (없어도 저장돼요)</span>') +
          '</div>' +
          '<div class="rk903-phbtns"><button type="button" class="rk903-phbtn" id="rk903PhotoAdd">사진 1탭 추가</button><button type="button" class="rk903-phbtn rk903-phclr" id="rk903PhotoClr">비우기</button></div>' +
        '</div>' +
        '<div class="rk903-col">' +
          '<div class="rk903-lb">증상 — 여러 개 1탭 선택</div>' +
          '<div class="rk903-surs" role="group" aria-label="증상">' + sy + '</div>' +
          '<label class="rk903-field"><span>메모 (선택)</span><input class="rk903-inp" id="rk903Memo" type="text" placeholder="예: 갓길 정차 · 비상등 켜짐" autocomplete="off" value="' + esc(ST.memo) + '"></label>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  /* ── 2/3 (서류 스캔) ────────────────────────────────────────────────── */
  function scanFieldsOf(kind) {
    if (kind === 'car') return [['plate', '차량번호', '예: 87더9902'], ['model', '차종', '예: 포터2'], ['year', '연식', '예: 2019'], ['ton', '톤수', '예: 1']];
    if (kind === 'card') return [['name', '이름', '예: 레키친구'], ['company', '회사', '예: 렉카연대'], ['phone', '전화', '010-0000-0000'], ['email', '이메일', '']];
    if (kind === 'note') return [['text', '적은 글', '읽은 내용을 여기에']];
    return [['name', '상호', '예: 렉카연대'], ['regNo', '사업자등록번호', '예: 348-12-03479'], ['ceo', '대표자', '예: 목인수'], ['addr', '주소', ''], ['email', '계산서 이메일', ''], ['phone', '전화', '']];
  }
  function step1Scan() {
    var img = ST.scanImg ? '<div class="rk903-scanimg"><img src="' + ST.scanImg + '" alt="스캔한 서류 사진"></div>' : '<div class="rk903-scanimg is-empty"><span>사진을 찍거나 앨범에서 고르면 1탭으로 읽어요</span></div>';
    var msg = ST.scanMsg ? ('<div class="rk903-scanmsg" id="rk903ScanMsg">' + esc(ST.scanMsg) + '</div>') : '<div class="rk903-scanmsg" id="rk903ScanMsg" hidden></div>';
    return '<div class="rk903-step" data-step="1">' +
      '<div class="rk903-hd"><b class="rk903-ttl">촬영 · 인식</b><span class="rk903-hint">' + esc(scanKindLabel()) + ' · 1탭 촬영</span></div>' +
      '<div class="rk903-grid2">' +
        '<div class="rk903-col rk903-col-hero">' + img + '</div>' +
        '<div class="rk903-col">' +
          '<button type="button" class="rk903-scanbtn" id="rk903ScanCam">사진 찍기</button>' +
          '<button type="button" class="rk903-scanbtn rk903-scanbtn-2" id="rk903ScanGal">앨범에서 고르기</button>' +
          msg +
          '<div class="rk903-scanlead">인식이 잘 안 되면 다음 단계에서 직접 고쳐 쓸 수 있어요.</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }
  function scanKindLabel() { for (var i = 0; i < SCAN_KINDS.length; i++) if (SCAN_KINDS[i].k === ST.scanKind) return SCAN_KINDS[i].lb; return '서류'; }

  /* ── 3/3 (확인·저장·전송) ───────────────────────────────────────────── */
  function prevBizBox() {
    var b = ST.biz || {};
    return '<div class="rk903-pbox">' +
      '<span class="rk903-pbox-t">공급자 (발행)</span>' +
      '<b>' + esc(b.name || '내 사업자 미등록') + '</b>' +
      '<span>' + esc(b.regNo ? ('사업자 ' + b.regNo) : '사업자번호 —') + '</span>' +
      '<span>' + esc(b.ceo ? ('대표 ' + b.ceo) : '대표 —') + '</span>' +
      '<span class="rk903-paddr">' + esc(b.addr || '주소 —') + '</span>' +
    '</div>';
  }
  function prevCustBox(doc) {
    var c = ST.car || {};
    var nm = ST.custName || ST.me.name || '고객';
    var tel = ST.custTel || ST.me.tel || '';
    var plate = (doc === 'report' && ST.rplate) ? ST.rplate : (c.plate || '차량번호 —');
    return '<div class="rk903-pbox">' +
      '<span class="rk903-pbox-t">공급받는자 (수신)</span>' +
      '<b>' + esc(nm) + '</b>' +
      '<span>' + esc(plate) + '</span>' +
      '<span>' + esc([c.model || '', c.ton ? (c.ton + '톤') : ''].filter(Boolean).join(' ') || '차종 —') + '</span>' +
      '<span>' + esc(tel || '연락처 —') + '</span>' +
    '</div>';
  }
  function autoBarHtml() {
    return '<div class="rk903-autobar" id="rk903AutoBar" hidden>' +
      '<span id="rk903AutoTx">3초 뒤 보관함에 자동 저장해요</span>' +
      '<button type="button" class="rk903-autocancel" id="rk903AutoCancel" aria-label="자동 저장 취소">취소</button>' +
    '</div>';
  }
  function step2Doc(kind) {
    var m = docMoney();
    var isFare = ST.doc === 'fare';
    var no = isFare ? (ST.docNo || '번호는 저장할 때 붙어요') : (DOCS[ST.doc].prefix + ' ' + fmtNo(new Date(ST.ts)));
    var head = ST.doc === 'annex' ? '별첨 내역 합계' : (ST.doc === 'invoice' ? '총 청구 금액' : (ST.doc === 'fare' ? '국토부 표준 요금 (부가세 포함)' : '총 견적 금액'));
    var saved = ST.saved ? '보관함(서류)에 저장했어요' : ((ST.voiceJob && ST.voiceJob.auto) ? '보관함에 곧 자동 저장해요' : (isFare ? '아직 저장 전이에요 — [보관함 저장]을 눌러 주세요' : '보관함에 저장하는 중…'));
    return '<div class="rk903-step rk903-step-done" data-step="2">' +
      '<div class="rk903-hd"><b class="rk903-ttl">확인 · 저장 · 전송</b><span class="rk903-hint" id="rk903NoHint">' + esc(no) + '</span></div>' +
      '<div class="rk903-grid2">' +
        '<div class="rk903-col rk903-col-hero">' +
          '<div class="rk903-thumb"><img id="rk903PngImg" alt="' + esc(DOCS[ST.doc].title) + ' 미리보기" src="' + (ST.png || '') + '"></div>' +
        '</div>' +
        '<div class="rk903-col">' +
          '<div class="rk903-pbox2">' + prevBizBox() + prevCustBox(ST.doc) + '</div>' +
          '<div class="rk903-sumbox"><span>' + head + '</span><b>' + won(m.total) + '</b><small>' + esc(vatNote()) + ' · 공급가 ' + money(m.supply) + ' · 부가세 ' + money(m.vat) + '</small></div>' +
          '<div class="rk903-status" id="rk903SavedTx">' + esc(saved) + '</div>' +
          '<div class="rk903-acts">' +
            (isFare ? '<button type="button" class="rk903-act rk903-act-save" id="rk903SaveBtn">보관함 저장</button>' : '') +
            '<button type="button" class="rk903-act" id="rk903PngDl">PNG 저장</button>' +
            '<button type="button" class="rk903-act" id="rk903PdfDl">PDF 저장</button>' +
            '<button type="button" class="rk903-act rk903-act-send" id="rk903Send">톡방 전송</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      autoBarHtml() +
    '</div>';
  }
  function step2Report() {
    var syms = []; for (var k in ST.symptoms) if (ST.symptoms[k]) syms.push(k);
    var png = ST.png || '';
    var saved = ST.saved ? '보관함(서류)에 저장했어요' : ((ST.voiceJob && ST.voiceJob.auto) ? '보관함에 곧 자동 저장해요' : '보관함에 저장하는 중…');
    return '<div class="rk903-step rk903-step-done" data-step="2">' +
      '<div class="rk903-hd"><b class="rk903-ttl">요약 · 저장 · 공유</b><span class="rk903-hint">보고 ' + fmtNo(new Date(ST.ts)) + '</span></div>' +
      '<div class="rk903-grid2">' +
        '<div class="rk903-col rk903-col-hero">' +
          '<div class="rk903-thumb"><img id="rk903PngImg" alt="출동·사고 보고서 미리보기" src="' + png + '"></div>' +
        '</div>' +
        '<div class="rk903-col">' +
          '<div class="rk903-sumbox"><span>현장 요약</span><b>' + esc(ST.rkind || '현장') + ' · ' + esc(ST.place || '위치 미입력') + '</b><small>' + esc(fmtTs(new Date(ST.ts))) + ' · 사진 ' + ST.photos.length + '장</small></div>' +
          '<div class="rk903-symsum">' + (syms.length ? esc(syms.join(' · ')) : '증상 선택 없음') + (ST.memo ? (' — ' + esc(ST.memo)) : '') + '</div>' +
          '<div class="rk903-status" id="rk903SavedTx">' + esc(saved) + '</div>' +
          '<div class="rk903-acts">' +
            '<button type="button" class="rk903-act" id="rk903PngDl">PNG 저장</button>' +
            '<button type="button" class="rk903-act" id="rk903PdfDl">PDF 저장</button>' +
            '<button type="button" class="rk903-act rk903-act-send" id="rk903Send">톡방 공유</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      autoBarHtml() +
    '</div>';
  }
  function step2Scan() {
    var fs = scanFieldsOf(ST.scanKind), h = '';
    for (var i = 0; i < fs.length; i++) {
      var f = fs[i];
      h += '<label class="rk903-field"><span>' + esc(f[1]) + '</span><input class="rk903-inp" data-sf="' + f[0] + '" id="rk903Sf_' + f[0] + '" type="text" placeholder="' + esc(f[2]) + '" autocomplete="off" value="' + esc(ST.scanFields[f[0]] || '') + '"></label>';
    }
    var done = ST.saved ? '내 정보에 저장했어요' : ((ST.voiceJob && ST.voiceJob.auto) ? '곧 자동으로 내 정보에 저장해요' : '확인하고 저장하면 내 정보 · 견적서에 1탭으로 들어가요');
    return '<div class="rk903-step rk903-step-done" data-step="2">' +
      '<div class="rk903-hd"><b class="rk903-ttl">확인 · 저장</b><span class="rk903-hint">' + esc(scanKindLabel()) + '</span></div>' +
      '<div class="rk903-grid2">' +
        '<div class="rk903-col rk903-col-hero">' +
          '<div class="rk903-scanimg' + (ST.scanImg ? '' : ' is-empty') + '">' + (ST.scanImg ? '<img src="' + ST.scanImg + '" alt="스캔한 서류 사진">' : '<span>사진 없이 직접 입력하는 중이에요</span>') + '</div>' +
        '</div>' +
        '<div class="rk903-col">' +
          '<div class="rk903-scanfields" id="rk903ScanFields">' + h + '</div>' +
          '<div class="rk903-status" id="rk903SavedTx">' + esc(done) + '</div>' +
          '<div class="rk903-acts rk903-acts2">' +
            '<button type="button" class="rk903-act rk903-act-send" id="rk903ScanSave">내 정보에 저장</button>' +
            '<button type="button" class="rk903-act" id="rk903ScanToDoc">견적서로 →</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      autoBarHtml() +
    '</div>';
  }

  function rowHtml() {
    if (ST.step === 0) return '<button type="button" class="rk903-back" id="rk903Back" aria-label="뒤로 — 이전 단계로">← 뒤로</button><button type="button" class="rk903-pri" id="rk903Next" aria-label="다음 단계로">다음 →</button>';
    if (ST.step === 1) return '<button type="button" class="rk903-back" id="rk903Back" aria-label="뒤로 — 이전 단계로">← 뒤로</button><button type="button" class="rk903-pri" id="rk903Next" aria-label="확인 단계로">확인 · 저장 →</button>';
    if (ST.doc === 'scan') return '<button type="button" class="rk903-back" id="rk903Back" aria-label="뒤로 — 촬영·인식으로">← 뒤로</button><button type="button" class="rk903-pri" id="rk903CloseBtn" aria-label="완료 — 닫기">완료 · 닫기</button>';
    return '<button type="button" class="rk903-back" id="rk903Back" aria-label="뒤로 — 항목·금액으로">← 뒤로</button><button type="button" class="rk903-pri" id="rk903CloseBtn" aria-label="완료 — 닫기">완료 · 닫기</button>';
  }

  function paintHead() {
    var d = DOCS[ST.doc] || DOCS.estimate;
    var hd = id('rk903Head'), sb = id('rk903Sub'), pr = id('rk903Prog');
    var stNames = ST.doc === 'fare' ? STEP_NAME_FARE : STEP_NAME;
    if (hd) hd.textContent = d.label;
    if (sb) sb.textContent = d.sub + ' · ' + stNames[ST.step];
    if (pr) pr.textContent = (ST.step + 1) + ' / 3';
    try { H.setAttribute('data-rk903-doc', ST.doc || ''); H.setAttribute('data-rk903-step', String(ST.step)); } catch (e0) {}
  }
  function bodyFor() {
    if (ST.doc === 'estimate' || ST.doc === 'invoice') return ST.step === 0 ? step0Est() : (ST.step === 1 ? step1Est() : step2Doc());
    if (ST.doc === 'annex') return ST.step === 0 ? step0Annex() : (ST.step === 1 ? step1Annex() : step2Doc());
    if (ST.doc === 'report') return ST.step === 0 ? step0Report() : (ST.step === 1 ? step1Report() : step2Report());
    if (ST.doc === 'fare') return ST.step === 0 ? step0Fare() : (ST.step === 1 ? step1Fare() : step2Doc());
    return ST.step === 0 ? step0Scan() : (ST.step === 1 ? step1Scan() : step2Scan());
  }
  function paint() {
    paintHead();
    var body = id('rk903Body'); if (!body) return;
    body.innerHTML = bodyFor();
    var row = id('rk903Row'); if (row) row.innerHTML = rowHtml();
    requestAnimationFrame(function () { fit(); });
  }
  function showStep(n) {
    n = Math.max(0, Math.min(2, n | 0));
    ST.step = n;
    paint();
  }

  /* ── 짧은 화면 자동 축소(스크롤 0) ──────────────────────────────────── */
  function fit() {
    try {
      var step = q('#rk903Body .rk903-step'); if (!step) return;
      step.style.zoom = ''; step.style.width = '';
      var body = id('rk903Body'); if (!body) return;
      var ch = body.clientHeight, sh = body.scrollHeight;
      if (sh > ch + 1 && sh > 0 && ch > 0) {
        var z = Math.max(0.66, (ch / sh) * 0.985);
        step.style.zoom = z.toFixed(3);
        step.style.width = (100 / z).toFixed(2) + '%';
        ST.counts.shrinks++;
      }
      ST.lastFit = { step: ST.step, doc: ST.doc, ch: ch, sh: sh, zoom: step.style.zoom || '1', w: Math.round(window.innerWidth), h: Math.round(window.innerHeight) };
    } catch (e0) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     history LIFO — 단계마다 1겹
     ══════════════════════════════════════════════════════════════════════════ */
  function talkDepthNow() {
    try { var s = window.__talkRkStack && window.__talkRkStack(); if (s && typeof s.depth === 'number') return s.depth | 0; } catch (e0) {}
    try { var hs = history.state; if (hs && hs.rkTalk && typeof hs.d === 'number') return hs.d | 0; } catch (e1) {}
    return 0;
  }
  function histState(depth) { return { rkTalk: 1, d: ST.baseDepth + depth, k: 'rk903', rk903: 1, rk903d: depth, vd: depth }; }
  function pushDepth() { ST.depth++; try { history.pushState(histState(ST.depth), '', location.href); } catch (e) {} }

  function onPop(e) {
    if (!ST.open) return;
    var st = e && e.state;
    if (st && st.rk903 && (st.rk903d | 0) >= 1) {
      var d = st.rk903d | 0;
      if (d < ST.depth) {
        ST.depth = d; ST.guardJump = false;
        if (ST.zoom) {
          ST.zoom = false;
          var z = id('rk903Zoom'); if (z) z.hidden = true;
          showStep(Math.min(d - 1, 2));
          setAct('zoom-pop');
          return;
        }
        ST.counts.backs++;
        showStep(Math.min(d - 1, 2));
        setAct('pop-back', { depth: d });
      } else if (d === ST.depth && ST.guardJump) {
        /* v940 — 중간에 끼어든 가드 항목을 건너뛰어 한 칸 어긋난 경우: 이번 뒤로가기로 닫는다 */
        ST.guardJump = false; ST.depth = 0;
        hardClose('pop');
      }
      return;
    }
    if (ST.depth > 1 && st && st.rkTalk) {
      /* v940 — 단계 사이에 다른 항목(탭 가드)이 끼어 있으면 바로 위 단계로 못 돌아간다: 한 단계만 내린다(step0 건너뛰기 방지) */
      ST.guardJump = true; ST.depth--; ST.counts.backs++;
      showStep(Math.min(ST.depth - 1, 2));
      setAct('pop-step', { depth: ST.depth });
      return;
    }
    ST.depth = 0;
    hardClose('pop');
  }
  function requestBack() {
    if (!ST.open) return;
    if (ST.zoom) { closeZoom(); return; }
    var d0 = ST.depth, st0 = ST.step;
    try { history.back(); } catch (e) { manualBack(); return; }
    setTimeout(function () { if (ST.open && ST.depth === d0 && ST.step === st0) manualBack(); }, 420);
  }
  function manualBack() {
    if (!ST.open) return;
    if (ST.depth > 1) { ST.depth--; ST.counts.backs++; showStep(ST.depth - 1); setAct('manual-back', { depth: ST.depth }); }
    else hardClose('ui');
  }

  /* ══════════════════════════════════════════════════════════════════════════
     열기 · 닫기
     ══════════════════════════════════════════════════════════════════════════ */
  /* v940 (275번) — 위치 기반 출발·도착 시간 자동 기록(사용자가 직접 수정 가능 · 수정 시 야간 할증 재계산) */
  function fareAutoTime() {
    if (ST.doc !== 'fare') return;
    var hm = k940Hm(now());
    ST.depAt = hm; ST.arrAt = hm;
    fareAutoNight();
    try {
      if (navigator.geolocation) navigator.geolocation.getCurrentPosition(function (p) {
        if (!ST.open || ST.doc !== 'fare') return;
        ST.geoAt = now();
        var hm2 = k940Hm(now());
        if (ST.depAt === hm) ST.depAt = hm2;
        if (ST.arrAt === hm) ST.arrAt = hm2;
        var de = id('rk903DepAt'), ae = id('rk903ArrAt');
        if (de && document.activeElement !== de) de.value = ST.depAt;
        if (ae && document.activeElement !== ae) ae.value = ST.arrAt;
        setAct('geo-time', { at: ST.geoAt, dep: ST.depAt, arr: ST.arrAt });
      }, function () {}, { timeout: 2800, maximumAge: 30000 });
    } catch (e0) {}
  }
  function open(doc, opts) {
    buildDom();
    if (!DOCS[doc]) doc = 'estimate';
    if (ST.open) { hardClose('reopen'); }
    var cnt = ST.counts; /* 이전 카운트를 이어간다 */
    var prevCounts = clone(cnt) || {};
    resetState(doc);
    ST.counts = prevCounts;
    ST.open = true; ST.doc = doc; ST.step = 0; ST.depth = 0; ST.ts = now(); ST.zoom = false;
    pullAuto();
    if (doc === 'annex') { ST.rows = clone(PRESETS.hazmat.items); ST.preset = 'hazmat'; }
    /* v906 — 동의서 2/4의 국토부 표준 조건을 그대로 들고 온다 */
    if (doc === 'fare' && opts && opts.prefill) {
      var pf = opts.prefill;
      if (pf.tier != null) ST.tier = Math.max(1, Math.min(5, Number(pf.tier) || 1));
      if (pf.extraKm != null) ST.extraKm = Math.max(0, Math.min(RK903_MAX_EXTRA_KM, Math.round(Number(pf.extraKm) || 0)));
      if (pf.sur && typeof pf.sur === 'object') { ST.sur = blankSur(); for (var pk in ST.sur) if (pf.sur[pk] != null) ST.sur[pk] = !!pf.sur[pk]; }
    }
    if (doc === 'fare') {
      /* v940 (275번) — 빈칸 시작: 구간·거리 미리 채움 0 · 접수번호도 저장 전까지 미부여 */
      var hadPre = !!(opts && opts.prefill && opts.prefill.tier != null);
      if (!hadPre) { ST.tier = 0; ST.kmSet = false; ST.extraKm = 0; }
      else { ST.kmSet = !!(opts.prefill.extraKm != null); }
      ST.depAt = ''; ST.arrAt = ''; ST.autoNight = false; ST.docNo = '';
      fareAutoTime();
    }
    ST.baseDepth = talkDepthNow();
    ST.counts.opens++;
    ST.counts.byDoc = ST.counts.byDoc || {};
    ST.counts.byDoc[doc] = (ST.counts.byDoc[doc] || 0) + 1;
    var root = id('rk903Root'); if (root) root.hidden = false;
    try { H.setAttribute('data-rk903-open', '1'); } catch (e0) {}
    pushDepth();
    showStep(0);
    setAct('open', { doc: doc, from: (opts && opts.from) || 'api' });
    if (doc === 'report') autoGeo();
    return state();
  }
  function hardClose(reason) {
    if (!ST.open) return;
    if (ST.auto && ST.auto.timer) { clearInterval(ST.auto.timer); ST.auto.timer = 0; ST.auto.on = false; }
    if (ST.auto) ST.auto.resolved = true;
    ST.open = false; ST.depth = 0; ST.zoom = false;
    var z = id('rk903Zoom'); if (z) z.hidden = true;
    var root = id('rk903Root'); if (root) root.hidden = true;
    try { H.removeAttribute('data-rk903-open'); } catch (e0) {}
    ST.counts.closes++;
    if (reason === 'pop') ST.counts.closesByPop++;
    setAct('close', { reason: reason || '' });
  }
  function closeAll() {
    if (!ST.open) return;
    var d = ST.depth;
    ST.depth = 0;
    hardClose('closeAll');
    try { if (d > 0) history.go(-d); } catch (e) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     단계 진행
     ══════════════════════════════════════════════════════════════════════════ */
  function collectStep() {
    if (ST.step === 0) {
      var cu = id('rk903Cust'); if (cu) ST.custName = clean(cu.value);
      var te = id('rk903Tel'); if (te) ST.custTel = clean(te.value);
      var pl = id('rk903Place'); if (pl) ST.place = clean(pl.value);
      var rp = id('rk903RPlate'); if (rp) ST.rplate = clean(rp.value);
      var dp = id('rk903DepAt'); if (dp) ST.depAt = String(dp.value || '');
      var ar = id('rk903ArrAt'); if (ar) ST.arrAt = String(ar.value || '');
      if (ST.doc === 'fare') { fareAutoNight(); if (ST.kmSet === false) { var kk0 = id('rk903KmNum'); if (kk0 && String(kk0.value || '').trim()) ST.kmSet = true; } }
    } else if (ST.step === 1) {
      var ea = id('rk903ExtraAmt'); if (ea) ST.extraAmt = digits(ea.value);
      var mm = id('rk903Memo'); if (mm) ST.memo = clean(mm.value);
      var bd = id('rk940BodyDetail'); if (bd) ST.bodyDetail = clean(bd.value).slice(0, 40);
    }
  }
  function advance(n) {
    ST.step = n; ST.counts.nexts++;
    pushDepth();
    if (n === 2 && ST.doc === 'scan') buildScanFields();
    showStep(n);
    setAct('next', { step: n, doc: ST.doc });
    if (n === 2) onEnterStep2();
  }
  function goNext() {
    if (!ST.open) return false;
    if (ST.step === 0) {
      collectStep();
      if ((ST.doc === 'estimate' || ST.doc === 'invoice') && !ST.svc) { ST.svc = '견인'; }
      advance(1);
      return true;
    }
    if (ST.step === 1) {
      collectStep();
      if (ST.doc === 'annex' && !ST.rows.length) { ST.rows = clone(PRESETS.custom.items); }
      advance(2);
      return true;
    }
    return false;
  }
  function autoNext(delay) {
    ST.counts.autoNexts++;
    setAct('auto-next', { doc: ST.doc, step: ST.step });
    var d = (delay == null) ? 170 : delay;
    setTimeout(function () { if (ST.open && ST.step === 0) { advance(1); } }, d);
  }

  /* ══════════════════════════════════════════════════════════════════════════
     위치 자동(보고서) — 짧게 시도, 실패하면 조용히 넘어감
     ══════════════════════════════════════════════════════════════════════════ */
  function autoGeo() {
    if (ST.doc !== 'report') return;
    try {
      if (navigator.geolocation && !ST.place) {
        navigator.geolocation.getCurrentPosition(function (p) {
          if (!ST.open || ST.doc !== 'report' || ST.place) return;
          var lat = p.coords.latitude, lng = p.coords.longitude;
          try {
            fetch('https://rekka-ai-proxy.mokis6440.workers.dev/api/geo/where?lat=' + lat + '&lng=' + lng)
              .then(function (r) { return r.json(); })
              .then(function (j) {
                if (!ST.open || ST.doc !== 'report' || ST.place) return;
                var nm = j && (j.name || j.gu || j.city) ? [j.city && j.city !== j.name ? j.city : '', j.gu && j.gu !== j.city && j.gu !== j.name ? j.gu : '', j.name || ''].filter(Boolean).join(' ') : '';
                if (nm) { ST.place = nm; var el = id('rk903Place'); if (el) el.value = nm; setAct('geo-filled', { place: nm }); }
              })['catch'](function () {});
          } catch (e1) {}
        }, function () {}, { timeout: 2800, maximumAge: 60000 });
      }
    } catch (e0) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     PNG 생성 (960×1340 견적서·청구서 / 900×1140 별첨 / 900×1400 보고서)
     ══════════════════════════════════════════════════════════════════════════ */
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function wrapText(g, text, x, y, maxW, lh) {
    var words = String(text || '').split(' '); var line = '';
    for (var i = 0; i < words.length; i++) {
      var t = line + (line ? ' ' : '') + words[i];
      if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); line = words[i]; y += lh; }
      else line = t;
    }
    if (line) { g.fillText(line, x, y); y += lh; }
    return y;
  }
  function fitFont(g, text, maxW, size, weight, minSize) {
    var s = size; minSize = minSize || 12;
    while (s > minSize) { g.font = (weight || 'bold') + ' ' + s + 'px ' + FONT; if (g.measureText(String(text)).width <= maxW) break; s--; }
    g.font = (weight || 'bold') + ' ' + s + 'px ' + FONT; return s;
  }
  function band(g, W, title, sub) {
    var gr = g.createLinearGradient(0, 0, W, 140); gr.addColorStop(0, '#0b5fc4'); gr.addColorStop(1, '#1b84ff');
    g.fillStyle = gr; g.fillRect(0, 0, W, 140);
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillStyle = '#ffffff'; g.font = 'bold 44px ' + FONT; g.fillText(title, 44, 72);
    g.fillStyle = 'rgba(255,255,255,.95)'; g.font = 'bold 21px ' + FONT; g.fillText(sub, 44, 112);
  }
  function footLine(g, W, Hc, ts) {
    g.fillStyle = '#6b7280'; g.font = 'bold 17px ' + FONT; g.textAlign = 'center';
    g.fillText('전국렉카연대 · 대표 ' + (ST.biz.ceo || '—') + ' · 사업자 ' + (ST.biz.regNo || '—') + ' · ' + TEL_MAIN + ' · ' + ts, W / 2, Hc - 26);
    g.textAlign = 'left';
  }
  function partyBox(g, x, y, w, h, title, rows, accent) {
    g.fillStyle = accent ? '#eff6ff' : '#f8fafc'; g.strokeStyle = accent ? '#bfdbfe' : '#cbd5e1'; g.lineWidth = 2;
    rr(g, x, y, w, h, 16); g.fill(); g.stroke();
    g.fillStyle = '#0b5fa8'; g.font = 'bold 19px ' + FONT; g.fillText(title, x + 18, y + 34);
    var ry = y + 68;
    for (var i = 0; i < rows.length; i++) {
      g.fillStyle = '#64748b'; g.font = 'bold 15px ' + FONT; g.fillText(rows[i][0], x + 18, ry);
      g.fillStyle = '#0f172a'; fitFont(g, rows[i][1] || '—', w - 128, 19, 'bold', 12); g.fillText(String(rows[i][1] || '—'), x + 108, ry);
      ry += 30;
    }
  }

  function makeDocPng(doc, ts, cb) {
    var oc = document.createElement('canvas'); var g, W, Hc;
    var m = docMoney(); var items = docItems();
    if (doc === 'estimate' || doc === 'invoice' || doc === 'fare') { W = 960; Hc = 1340; } else if (doc === 'annex') { W = 900; Hc = 1140; } else { W = 900; Hc = 1400; }
    oc.width = W; oc.height = Hc; g = oc.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, Hc);
    var title = DOCS[doc].title, no = (doc === 'fare') ? (ST.docNo || '저장할 때 번호가 붙어요') : (DOCS[doc].prefix + ' ' + fmtNo(new Date(ST.ts)));
    if (doc === 'report') { buildReportCanvas(g, W, Hc, title, ts, no, cb, oc); return; }
    if (doc === 'fare') { buildFareCanvas(g, W, Hc, title, ts, no, cb, oc); return; }
    band(g, W, title, '전국렉카연대 · ' + no + ' · ' + ts);
    var bx = 42, by = 160, bw = (W - 84 - 16) / 2, bh = 196;
    var b = ST.biz || {}, c = ST.car || {};
    partyBox(g, bx, by, bw, bh, '공급자 (발행)', [['상호', b.name || '—'], ['사업자', b.regNo || '—'], ['대표', b.ceo || '—'], ['주소', b.addr || '—']], true);
    partyBox(g, bx + bw + 16, by, bw, bh, '공급받는자 (수신)', [
      ['상호', ST.custName || ST.me.name || '—'], ['차량', c.plate || '—'], ['차종', (c.model || '') + (c.ton ? (' ' + c.ton + '톤') : '') || '—'], ['연락처', ST.custTel || ST.me.tel || '—']
    ], false);
    var y = by + bh + 18;
    /* 업무 정보 */
    g.fillStyle = '#eef6ff'; g.strokeStyle = '#93c5fd'; g.lineWidth = 2; rr(g, bx, y, W - 84, 64, 14); g.fill(); g.stroke();
    g.fillStyle = '#0b2a45'; g.font = 'bold 20px ' + FONT;
    var info = (doc === 'annex' ? '별첨 내역' : ('업무 유형 ' + (ST.svc || '견인'))) + '  ·  차량 ' + (c.plate || '—') + '  ·  일시 ' + ts + '  ·  부가세 ' + (ST.vat === 'in' ? '포함' : '별도');
    fitFont(g, info, W - 132, 20, 'bold', 13); g.fillText(info, bx + 22, y + 41);
    y += 82;
    /* 품목 표 */
    var rowH = 46; var maxRows = Math.min(items.length, Math.floor((Hc - 330 - 250) / rowH));
    var tx = bx, tw = W - 84;
    g.fillStyle = '#0b3a5c'; rr(g, tx, y, tw, 40, 10); g.fill();
    g.fillStyle = '#ffffff'; g.font = 'bold 17px ' + FONT; g.fillText('품목', tx + 18, y + 27); g.fillText('규격 · 내역', tx + 360, y + 27);
    g.textAlign = 'right'; g.fillText('금액', tx + tw - 18, y + 27); g.textAlign = 'left';
    y += 44;
    var shown = 0, sumShown = 0;
    for (var i = 0; i < items.length && shown < maxRows; i++) {
      var it = items[i];
      g.fillStyle = (i % 2 ? '#f8fafc' : '#ffffff'); g.strokeStyle = '#e2e8f0'; g.lineWidth = 1.5; rr(g, tx, y, tw, rowH - 4, 8); g.fill(); g.stroke();
      g.fillStyle = '#0f172a'; fitFont(g, it.name, 320, 18, 'bold', 12); g.fillText(String(it.name), tx + 18, y + 28);
      g.fillStyle = '#475569'; fitFont(g, it.spec || '', 340, 15, 'normal', 11); g.fillText(String(it.spec || ''), tx + 360, y + 28);
      g.fillStyle = '#0b3a5c'; g.textAlign = 'right'; g.font = 'bold 19px ' + FONT; g.fillText(money(it.amount) + '원', tx + tw - 18, y + 28); g.textAlign = 'left';
      y += rowH; shown++; sumShown += Number(it.amount) || 0;
    }
    if (items.length > shown) { g.fillStyle = '#64748b'; g.font = 'bold 16px ' + FONT; g.fillText('외 ' + (items.length - shown) + '개 항목 (합계에 포함)', tx + 18, y + 22); y += 30; }
    /* 합계 박스 */
    var sy2 = Hc - 330;
    if (y + 20 > sy2) sy2 = y + 14;
    g.fillStyle = '#eff6ff'; g.strokeStyle = '#6094d8'; g.lineWidth = 2.5; rr(g, bx, sy2, W - 84, 170, 18); g.fill(); g.stroke();
    g.fillStyle = '#334155'; g.font = 'bold 19px ' + FONT; g.fillText('공급가액', bx + 24, sy2 + 42);
    g.textAlign = 'right'; g.fillStyle = '#0f172a'; g.font = 'bold 22px ' + FONT; g.fillText(money(m.supply) + '원', W - bx - 24, sy2 + 42); g.textAlign = 'left';
    g.fillStyle = '#334155'; g.font = 'bold 19px ' + FONT; g.fillText('부가세 (10%)', bx + 24, sy2 + 78);
    g.textAlign = 'right'; g.fillStyle = '#0f172a'; g.font = 'bold 22px ' + FONT; g.fillText(money(m.vat) + '원', W - bx - 24, sy2 + 78); g.textAlign = 'left';
    g.fillStyle = '#0b3a5c'; g.font = 'bold 22px ' + FONT; g.fillText(doc === 'invoice' ? '총 청구 금액' : (doc === 'annex' ? '별첨 합계' : '총 견적 금액'), bx + 24, sy2 + 136);
    g.textAlign = 'right'; g.fillStyle = '#0b3a5c'; g.font = 'bold 40px ' + FONT; g.fillText(money(m.total) + '원', W - bx - 24, sy2 + 140); g.textAlign = 'left';
    /* 안내문 */
    var ny = sy2 + 196;
    g.fillStyle = '#475569'; g.font = 'bold 17px ' + FONT;
    var note = doc === 'annex' ? '위 세부 항목 금액은 합의 총액 기준 예시 배분이며 협의 수정 가능합니다.' : '본 금액은 국토교통부 표준 견인요금(10km 기본 · 구간별)과 현장 협의 항목을 기준으로 작성되었습니다.';
    wrapText(g, note, bx, ny, W - 84, 26);
    footLine(g, W, Hc, ts);
    var url = ''; try { url = oc.toDataURL('image/png'); } catch (e1) { url = ''; }
    cb(url, { doc: doc, title: title, no: no, supply: m.supply, vat: m.vat, total: m.total, vatMode: ST.vat, items: items.length, w: W, h: Hc, ts: ts });
  }

  /* v906 (86·85번) — 표준 요금 계산서 캔버스(960×1340) · 국토부 표준 · 부가세 포함 고정 */
  function buildFareCanvas(g, W, Hc, title, ts, no, cb, oc) {
    band(g, W, title, '전국렉카연대 · 국토부 표준 · ' + no + ' · ' + ts);
    var bx = 42, c = ST.car || {}, t = fareTier() || { lb: '구간 미선택', sub: '—' }, m = fareMoney(), items = fareItems();
    /* 차량 · 거리 */
    g.fillStyle = '#eff6ff'; g.strokeStyle = '#bfdbfe'; g.lineWidth = 2; rr(g, bx, 160, W - 84, 196, 18); g.fill(); g.stroke();
    var kmTxt = (ST.kmSet === false) ? '미입력' : ('기본 10km' + (ST.extraKm > 0 ? (' + 추가 ' + ST.extraKm + 'km') : '') + '  (총 ' + (10 + (Number(ST.extraKm) || 0)) + 'km)');
    var rows = [
      ['피견인 차량', ((c.plate || '—') + (c.model ? (' · ' + c.model) : '') + (c.ton ? (' ' + c.ton + '톤') : '')), 22],
      ['차종 구간', t.lb + (t.sub && t.sub !== '—' ? (' · ' + t.sub) : ''), 22],
      ['견인 거리', kmTxt + ((ST.depAt || ST.arrAt) ? ('  ·  출발 ' + (ST.depAt || '—') + ' → 도착 ' + (ST.arrAt || '—')) : ''), 20],
      ['작성 일시', ts, 20]
    ];
    var ry = 210;
    for (var i = 0; i < rows.length; i++) {
      g.fillStyle = '#475569'; g.font = 'bold 19px ' + FONT; g.fillText(rows[i][0], bx + 22, ry);
      g.fillStyle = i === 0 ? '#0b5fc4' : '#0f172a'; fitFont(g, rows[i][1], W - 300, rows[i][2], 'bold', 13); g.fillText(String(rows[i][1]), bx + 156, ry);
      ry += 42;
    }
    /* 표준 요금 내역 */
    g.fillStyle = '#0b3a5c'; g.font = 'bold 20px ' + FONT; g.fillText('국토부 표준 요금 내역', bx, 392);
    var tx = bx, tw = W - 84, ty = 406;
    g.fillStyle = '#0b3a5c'; rr(g, tx, ty, tw, 42, 10); g.fill();
    g.fillStyle = '#ffffff'; g.font = 'bold 17px ' + FONT; g.fillText('구분', tx + 18, ty + 28); g.fillText('근거', tx + 420, ty + 28);
    g.textAlign = 'right'; g.fillText('금액', tx + tw - 18, ty + 28); g.textAlign = 'left';
    ty += 46;
    var rowH = 52;
    for (var j = 0; j < items.length; j++) {
      var it = items[j];
      g.fillStyle = (j % 2 ? '#f8fafc' : '#ffffff'); g.strokeStyle = '#e2e8f0'; g.lineWidth = 1.5; rr(g, tx, ty, tw, rowH - 4, 8); g.fill(); g.stroke();
      g.fillStyle = '#0f172a'; fitFont(g, it.name, 380, 19, 'bold', 12); g.fillText(String(it.name), tx + 18, ty + 31);
      g.fillStyle = '#475569'; fitFont(g, it.spec || '', 280, 15, 'normal', 11); g.fillText(String(it.spec || ''), tx + 420, ty + 31);
      g.fillStyle = '#0b3a5c'; g.textAlign = 'right'; g.font = 'bold 20px ' + FONT; g.fillText(money(it.amount) + '원', tx + tw - 18, ty + 31); g.textAlign = 'left';
      ty += rowH;
    }
    /* 합계 — 부가세 포함 고정 (v940: 항목이 많으면 아래로 내려서 그린다) */
    var sy = Math.max(640, ty + 16);
    if (sy + 170 > Hc - 70) sy = Hc - 70 - 170;
    g.fillStyle = '#eff6ff'; g.strokeStyle = '#6094d8'; g.lineWidth = 2.5; rr(g, bx, sy, W - 84, 170, 18); g.fill(); g.stroke();
    g.textAlign = 'center';
    g.fillStyle = '#334155'; g.font = 'bold 21px ' + FONT; g.fillText('국토부 표준 요금 (부가세 포함)', W / 2, sy + 40);
    g.fillStyle = '#0b3a5c'; g.font = 'bold 58px ' + FONT; g.fillText(money(m.total) + '원', W / 2, sy + 108);
    g.fillStyle = '#48617e'; g.font = 'bold 19px ' + FONT; g.fillText('공급가액 ' + money(m.supply) + '원 · 부가세 ' + money(m.vat) + '원 (포함 금액 기준)', W / 2, sy + 146);
    g.textAlign = 'left';
    /* 이용 안내 */
    var nb = sy + 186;
    var nbh = Math.max(150, Math.min(400, Hc - 54 - nb));
    g.fillStyle = '#f8fafc'; g.strokeStyle = '#cbd5e1'; g.lineWidth = 2; rr(g, bx, nb, W - 84, nbh, 16); g.fill(); g.stroke();
    g.fillStyle = '#0b2a45'; g.font = 'bold 21px ' + FONT; g.fillText('이용 안내', bx + 22, nb + 42);
    g.fillStyle = '#475569'; g.font = 'bold 19px ' + FONT;
    var notes = [
      '이 계산서는 국토교통부 고시 표준 견인요금(10km 기본 · 구간별)으로 계산한 금액입니다.',
      '국토부 표준 요금은 부가세가 포함된 금액입니다. 야간·휴일·악천후·특수차·고속도로 할증은 표시된 비율을 더합니다.',
      '현장 협의 요금은 구난동의서 2/4에서 부가세 포함·별도 중 골라 적용합니다.'
    ];
    var ny = nb + 82;
    for (var k = 0; k < notes.length; k++) { if (ny > nb + nbh - 24) break; ny = wrapText(g, '• ' + notes[k], bx + 22, ny, W - 128, 30) + 6; }
    footLine(g, W, Hc, ts);
    var url = ''; try { url = oc.toDataURL('image/png'); } catch (e1) { url = ''; }
    cb(url, { doc: 'fare', title: title, no: no, supply: m.supply, vat: m.vat, total: m.total, vatMode: 'in', items: items.length, tier: ST.tier, extraKm: ST.extraKm, w: W, h: Hc, ts: ts });
  }

  function buildReportCanvas(g, W, Hc, title, ts, no, cb, oc) {
    band(g, W, title, '전국렉카연대 · ' + no + ' · ' + ts);
    var bx = 42;
    /* 현장 정보 */
    g.fillStyle = '#eff6ff'; g.strokeStyle = '#bfdbfe'; g.lineWidth = 2; rr(g, bx, 162, W - 84, 212, 18); g.fill(); g.stroke();
    var c = ST.car || {};
    var rows = [['현장 유형', ST.rkind || '—'], ['현장 위치', ST.place || '—'], ['일시', ts], ['차량', (ST.rplate || c.plate || '—') + (c.model ? (' · ' + c.model) : '')]];
    var ry = 206;
    for (var i = 0; i < rows.length; i++) {
      g.fillStyle = '#475569'; g.font = 'bold 19px ' + FONT; g.fillText(rows[i][0], bx + 22, ry);
      g.fillStyle = i === 0 ? '#0b5fc4' : '#0f172a'; fitFont(g, rows[i][1], W - 260, 22, 'bold', 13); g.fillText(String(rows[i][1]), bx + 156, ry);
      ry += 42;
    }
    /* 증상 */
    var syms = []; for (var k in ST.symptoms) if (ST.symptoms[k]) syms.push(k);
    g.fillStyle = '#fff1f2'; g.strokeStyle = '#fecdd3'; g.lineWidth = 2; rr(g, bx, 392, W - 84, 96, 16); g.fill(); g.stroke();
    g.fillStyle = '#9f1239'; g.font = 'bold 19px ' + FONT; g.fillText('증상', bx + 22, 432);
    g.fillStyle = '#7f1d3a'; g.font = 'bold 22px ' + FONT; fitFont(g, syms.length ? syms.join(' · ') : '선택 없음', W - 190, 22, 'bold', 13); g.fillText(syms.length ? syms.join(' · ') : '선택 없음', bx + 110, 432);
    /* 메모 */
    g.fillStyle = '#f8fafc'; g.strokeStyle = '#cbd5e1'; g.lineWidth = 2; rr(g, bx, 506, W - 84, 130, 16); g.fill(); g.stroke();
    g.fillStyle = '#475569'; g.font = 'bold 19px ' + FONT; g.fillText('현장 메모', bx + 22, 542);
    g.fillStyle = '#0f172a'; g.font = 'bold 20px ' + FONT; wrapText(g, ST.memo || '—', bx + 22, 582, W - 128, 30);
    /* 사진 */
    var py = 654, ph = 1340 - py;
    g.fillStyle = '#ffffff'; g.strokeStyle = '#93c5fd'; g.lineWidth = 2.5; rr(g, bx, py, W - 84, ph, 18); g.fill(); g.stroke();
    g.fillStyle = '#0b2a45'; g.font = 'bold 21px ' + FONT; g.fillText('현장 사진 (' + ST.photos.length + '장)', bx + 22, py + 38);
    function finish(img) {
      try {
        if (img) {
          var maxW = W - 132, maxH = ph - 70; var sc = Math.min(maxW / img.width, maxH / img.height);
          var dw = Math.round(img.width * sc), dh = Math.round(img.height * sc);
          g.drawImage(img, Math.round((W - dw) / 2), py + 52 + Math.round((maxH - dh) / 2), dw, dh);
        } else {
          g.fillStyle = '#94a3b8'; g.font = 'bold 20px ' + FONT; g.textAlign = 'center'; g.fillText('첨부한 현장 사진 없음', W / 2, py + 56 + ph / 2); g.textAlign = 'left';
        }
      } catch (e0) {}
      footLine(g, W, Hc, ts);
      var url = ''; try { url = oc.toDataURL('image/png'); } catch (e1) { url = ''; }
      cb(url, { doc: 'report', title: title, no: no, total: 0, supply: 0, vat: 0, w: W, h: Hc, ts: ts, kind: ST.rkind, place: ST.place });
    }
    if (ST.photos.length) {
      var im = new Image(); im.onload = function () { finish(im); }; im.onerror = function () { finish(null); }; im.src = ST.photos[0];
    } else finish(null);
  }

  /* ── PDF (A4 1쪽 · PNG 이미지를 그대로 품은 최소 PDF) ─────────────────── */
  function makePdf(dataUrl, cb) {
    try {
      if (!dataUrl) { cb(null); return; }
      var im = new Image();
      im.onload = function () {
        try {
          var W = im.naturalWidth, Hh = im.naturalHeight;
          var cv = document.createElement('canvas'); cv.width = W; cv.height = Hh;
          var cx = cv.getContext('2d'); cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, W, Hh); cx.drawImage(im, 0, 0);
          var src = cx.getImageData(0, 0, W, Hh).data;
          var raw = new Uint8Array(W * Hh * 3); var j = 0;
          for (var i = 0; i < src.length; i += 4) { raw[j++] = src[i]; raw[j++] = src[i + 1]; raw[j++] = src[i + 2]; }
          var pageW = 595.28, pageH = 841.89;
          var content = 'q ' + pageW + ' 0 0 ' + pageH + ' 0 0 cm /Im0 Do Q';
          var enc = new TextEncoder();
          var parts = []; var offs = []; var pos = 0;
          function put(u8) { parts.push(u8); pos += u8.length; }
          function putS(s) { put(enc.encode(s)); }
          putS('%PDF-1.4\n');
          var objs = [];
          objs[1] = '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n';
          objs[2] = '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n';
          objs[3] = '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pageW + ' ' + pageH + '] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n';
          objs[4] = '4 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + W + ' /Height ' + Hh + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Length ' + raw.length + ' >>\nstream\n';
          objs[5] = '5 0 obj\n<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream\nendobj\n';
          for (var n = 1; n <= 5; n++) {
            offs[n] = pos;
            putS(objs[n]);
            if (n === 4) { put(raw); putS('\nendstream\nendobj\n'); }
          }
          var xref = pos;
          var xs = 'xref\n0 6\n0000000000 65535 f \n';
          for (var q2 = 1; q2 <= 5; q2++) xs += String(('0000000000' + offs[q2]).slice(-10)) + ' 00000 n \n';
          xs += 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
          putS(xs);
          var total = 0; for (var p = 0; p < parts.length; p++) total += parts[p].length;
          var out = new Uint8Array(total); var o = 0;
          for (var p2 = 0; p2 < parts.length; p2++) { out.set(parts[p2], o); o += parts[p2].length; }
          var blob = new Blob([out], { type: 'application/pdf' });
          ST.pdfLen = blob.size;
          cb(blob);
        } catch (e1) { cb(null); }
      };
      im.onerror = function () { cb(null); };
      im.src = dataUrl;
    } catch (e0) { cb(null); }
  }

  function baseName() {
    if (ST.doc === 'scan') return '서류스캔_' + (ST.scanKind || 'doc') + '_' + fmtDay() + '_' + pad(new Date().getHours()) + pad(new Date().getMinutes());
    return DOCS[ST.doc].title.replace(/[·\s]/g, '') + '_' + ((ST.car && ST.car.plate) || (ST.rplate || '현장')).replace(/\s+/g, '') + '_' + fmtDay() + '_' + pad(new Date().getHours()) + pad(new Date().getMinutes());
  }
  function triggerDownload(href, name) { try { var a = document.createElement('a'); a.href = href; a.download = name; a.style.position = 'fixed'; a.style.left = '-9999px'; document.body.appendChild(a); a.click(); setTimeout(function () { try { a.parentNode.removeChild(a); } catch (e) {} }, 600); } catch (e) {} }

  function onEnterStep2() {
    if (ST.doc === 'scan') { buildScanFields(); return; }
    if (ST.png) return;
    var ts = fmtTs(new Date(ST.ts));
    ST.fileName = baseName() + '.png';
    setAct('png-building', { doc: ST.doc });
    makeDocPng(ST.doc, ts, function (url, meta) {
      if (!url) { ST.savedTx = '미리보기를 만들지 못했어요 — 다시 시도해 주세요'; return; }
      ST.png = url; ST.meta = meta;
      ST.counts.saves++;
      var img = id('rk903PngImg'); if (img) img.src = url;
      setAct('png-built', { doc: ST.doc, len: url.length, w: meta.w, h: meta.h });
      if (ST.voiceJob && ST.voiceJob.auto) startAutoSave(ST.voiceJob.autoDelaySec);
      else if (ST.voiceJob) { ST.savedTx = '미리보기만 만들었어요 — 보관함 저장은 직접 눌러 주세요'; var tv = id('rk903SavedTx'); if (tv) tv.textContent = ST.savedTx; }
      else if (ST.doc === 'fare') { ST.savedTx = '아직 저장 전이에요 — [보관함 저장]을 눌러 주세요'; var tvf = id('rk903SavedTx'); if (tvf) tvf.textContent = ST.savedTx; setAct('preview-only', { doc: 'fare' }); }
      else saveToVault();
    });
  }

  /* ── 음성 직행(말로 다 한다) — 3/3 미리보기 → 3초 자동 저장 카운트다운([취소]) → 보관함 자동 저장 ── */
  function paintAutoBar() {
    var bar = id('rk903AutoBar'), tx = id('rk903AutoTx');
    if (!bar) return;
    var a = ST.auto || {};
    if (a.on) { bar.hidden = false; if (tx) tx.textContent = a.left + '초 뒤 보관함에 자동 저장해요'; }
    else bar.hidden = true;
  }
  function startAutoSave(sec) {
    sec = Math.max(1, Math.min(10, Number(sec) || 3));
    ST.auto = { on: true, left: sec, timer: 0, done: false, cancelled: false };
    paintAutoBar();
    setAct('auto-countdown', { sec: sec });
    ST.auto.timer = setInterval(function () {
      if (!ST.open || !ST.auto || !ST.auto.on) return;
      ST.auto.left--;
      if (ST.auto.left <= 0) finishAutoSave('timer');
      else paintAutoBar();
    }, 1000);
    return ST.auto.left;
  }
  function cancelAutoSave() {
    if (!ST.auto || !ST.auto.on) return false;
    clearInterval(ST.auto.timer); ST.auto.timer = 0; ST.auto.on = false; ST.auto.cancelled = true;
    paintAutoBar();
    ST.savedTx = '자동 저장을 취소했어요 — PNG·PDF 저장 · 톡방 전송을 직접 눌러 주세요';
    var tx = id('rk903SavedTx'); if (tx) tx.textContent = ST.savedTx;
    setAct('auto-cancel');
    pulse(8);
    resolveVoice();
    return true;
  }
  function finishAutoSave(reason) {
    if (!ST.auto || !ST.auto.on) return false;
    clearInterval(ST.auto.timer); ST.auto.timer = 0; ST.auto.on = false; ST.auto.done = true;
    paintAutoBar();
    ST.counts.autoSaves = (ST.counts.autoSaves || 0) + 1;
    setAct('auto-save', { reason: reason || 'timer', doc: ST.doc });
    if (ST.doc === 'scan') { scanSave(); resolveVoice(); return true; }
    saveToVault(function () { sendToChat(); resolveVoice(); });
    return true;
  }
  function resolveVoice() {
    try { if (ST.voiceResolve) { var fn = ST.voiceResolve; ST.voiceResolve = null; fn(state()); } } catch (e0) {}
  }
  function saveToVault(done) {
    try {
      if (ST.png && window.__rk101 && typeof window.__rk101.addDocBlob === 'function') {
        var bin = atob(ST.png.split(',')[1]); var arr = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        var blob = new Blob([arr], { type: 'image/png' });
        var note = ST.doc === 'report' ? ('현장 ' + (ST.rkind || '보고') + ' · ' + (ST.place || '')) : ((ST.svc && (ST.doc === 'estimate' || ST.doc === 'invoice') ? ST.svc + ' · ' : '') + vatNote());
        window.__rk101.addDocBlob(DOCS[ST.doc].title + ' (' + fmtTs(new Date(ST.ts)) + ')', blob, note).then(function (r) {
          ST.saved = !!r;
          ST.savedTx = r ? '보관함(서류)에 저장했어요 · PNG·PDF 저장 · 톡방 전송' : '보관함 저장 실패 — PNG 저장으로 보관해 주세요';
          var tx = id('rk903SavedTx'); if (tx) tx.textContent = ST.savedTx;
          if (done) done(ST.saved);
        }, function () { ST.savedTx = 'PNG 저장으로 보관해 주세요'; var tx2 = id('rk903SavedTx'); if (tx2) tx2.textContent = ST.savedTx; if (done) done(false); });
        return true;
      }
    } catch (e0) {}
    ST.savedTx = 'PNG 저장으로 보관해 주세요'; var tx3 = id('rk903SavedTx'); if (tx3) tx3.textContent = ST.savedTx;
    if (done) done(false);
    return false;
  }

  /* ── 저장 · 전송 ─────────────────────────────────────────────────────── */
  /* v940 (275번) — 표준 요금 계산서는 저장할 때만 접수번호를 붙인다(진입만으로 자동 부여 금지) */
  function assignDocNo() { if (ST.docNo) return false; ST.docNo = DOCS[ST.doc].prefix + ' ' + fmtNo(new Date()); return true; }
  function rebuildPng(cb) {
    var ts = fmtTs(new Date(ST.ts));
    setAct('png-rebuilding', { doc: ST.doc });
    makeDocPng(ST.doc, ts, function (url, meta) {
      if (url) { ST.png = url; ST.meta = meta; var img = id('rk903PngImg'); if (img) img.src = url; }
      if (cb) cb(!!url);
    });
  }
  function ensureDocNo(cb) {
    if (ST.doc !== 'fare' || ST.docNo) { cb(); return; }
    assignDocNo();
    var hint = id('rk903NoHint'); if (hint) hint.textContent = ST.docNo;
    rebuildPng(function () { cb(); });
  }
  function fareSaveNow() {
    if (ST.doc !== 'fare' || ST.saved) return false;
    ensureDocNo(function () {
      saveToVault(function () { pulse(10); toast('보관함에 저장했어요'); });
    });
    setAct('explicit-save', { doc: 'fare', no: ST.docNo });
    return true;
  }
  function downloadPng() {
    if (!ST.png) return false;
    ST.counts.pngDl++; ST.savedPng++;
    setAct('png-download', { name: ST.fileName });
    triggerDownload(ST.png, ST.fileName || (baseName() + '.png'));
    pulse(10);
    toast('PNG 저장 — ' + (ST.fileName || '문서.png'));
    return true;
  }
  function downloadPdf() {
    if (!ST.png) return false;
    var name = (ST.fileName || (baseName() + '.png')).replace(/\.png$/i, '.pdf');
    makePdf(ST.png, function (blob) {
      if (!blob) { toast('PDF를 만들지 못했어요'); return; }
      var url = URL.createObjectURL(blob);
      ST.counts.pdfDl++; ST.savedPdf++;
      setAct('pdf-download', { name: name, bytes: blob.size });
      triggerDownload(url, name);
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 8000);
      pulse(10);
      toast('PDF 저장 — ' + name);
    });
    return true;
  }
  function sendToChat() {
    if (!ST.png) return false;
    try {
      if (window.__talk && typeof window.__talk.addBubble === 'function') {
        var m = ST.meta || {};
        var line = DOCS[ST.doc].title + ' · ' + (ST.doc === 'report' ? ((ST.rkind || '현장') + ' · ' + (ST.place || '위치 미확인')) : (won(m.total || 0) + ' · ' + vatNote()));
        window.__talk.addBubble('ai', line, { image: ST.png });
        ST.counts.sends++; ST.sent++;
        setAct('chat-send', { doc: ST.doc });
        pulse(10);
        toast('톡방에 보냈어요');
        return true;
      }
    } catch (e0) {}
    toast('톡방 전송을 하지 못했어요');
    return false;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     서류 스캔 — OCR(/api/vision) · 직접 입력 · 내 정보 저장
     ══════════════════════════════════════════════════════════════════════════ */
  function buildScanFields() {
    var b = ST.biz || {}, c = ST.car || {}, base = {};
    if (ST.scanKind === 'biz') base = { name: b.name || '', regNo: b.regNo || '', ceo: b.ceo || '', addr: b.addr || '', email: b.email || '', phone: ST.me.tel || '' };
    else if (ST.scanKind === 'car') base = { plate: c.plate || '', model: c.model || '', year: c.year || '', ton: c.ton || '' };
    else if (ST.scanKind === 'card') base = { name: ST.me.name || '', company: b.name || '', phone: ST.me.tel || '', email: b.email || '' };
    else base = { text: '' };
    var cur = ST.scanFields || {};
    for (var k in base) if (cur[k] == null || cur[k] === '') cur[k] = base[k];
    ST.scanFields = cur;
  }
  function setScanMsg(t) { ST.scanMsg = t || ''; var e = id('rk903ScanMsg'); if (e) { e.hidden = !t; e.textContent = t || ''; } }
  function shrinkImage(file, max, cb) {
    try {
      var fr = new FileReader();
      fr.onload = function () {
        var img = new Image();
        img.onload = function () {
          try {
            var sc = Math.min(1, max / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
            var w = Math.max(1, Math.round(img.naturalWidth * sc)), h = Math.max(1, Math.round(img.naturalHeight * sc));
            var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
            var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); cx.drawImage(img, 0, 0, w, h);
            cb(cv.toDataURL('image/jpeg', 0.82));
          } catch (e1) { cb(String(fr.result || '')); }
        };
        img.onerror = function () { cb(''); };
        img.src = String(fr.result || '');
      };
      fr.onerror = function () { cb(''); };
      fr.readAsDataURL(file);
    } catch (e0) { cb(''); }
  }
  function scanPick(file) {
    if (!file) return;
    ST.scanBusy = (ST.scanBusy || 0) + 1; var my = ST.scanBusy;
    setScanMsg('사진을 읽는 중…');
    shrinkImage(file, 1280, function (url) {
      if (!ST.open || my !== ST.scanBusy) return;
      if (!url) { setScanMsg('사진을 읽지 못했어요 — 다시 골라 주세요'); return; }
      ST.scanImg = url;
      var im = q('#rk903Body .rk903-scanimg'); if (im) { im.className = 'rk903-scanimg'; im.innerHTML = '<img src="' + url + '" alt="스캔한 서류 사진">'; }
      var mode = ST.scanKind === 'car' ? 'carreg' : (ST.scanKind === 'card' ? 'card' : (ST.scanKind === 'note' ? 'hand' : 'bizreg'));
      try {
        fetch('https://rekka-ai-proxy.mokis6440.workers.dev/api/vision', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: url, mode: mode }) })
          .then(function (r) { return r.json(); })
          .then(function (j) {
            if (!ST.open || my !== ST.scanBusy) return;
            var res = (j && j.ok && j.result) ? j.result : null;
            var got = parseScan(res);
            ST.scanBusy = 0;
            if (got && Object.keys(got).length) { ST.scanFields = Object.assign({}, ST.scanFields || {}, got); setScanMsg('인식 완료 — 다음을 눌러 확인하세요'); setAct('scan-ocr', { kind: ST.scanKind, keys: Object.keys(got).join(',') }); }
            else { setScanMsg('사진을 담았어요 — 인식이 안 되면 다음에서 직접 고쳐 써요'); setAct('scan-ocr-empty', { kind: ST.scanKind }); }
          })['catch'](function () { if (ST.open && my === ST.scanBusy) { ST.scanBusy = 0; setScanMsg('사진을 담았어요 — 다음에서 직접 고쳐 써요'); } });
      } catch (e1) { ST.scanBusy = 0; setScanMsg('사진을 담았어요 — 다음에서 직접 고쳐 써요'); }
    });
  }
  function parseScan(res) {
    var out = {}; if (!res) return out;
    var txt = String(res.text || res.ocr || res.summary || res.reply || '') + ' ' + JSON.stringify(res);
    var all = JSON.stringify(res || {});
    function pick(keys) { for (var i = 0; i < keys.length; i++) { var m = all.match(new RegExp('"' + keys[i] + '"\\s*:\\s*"([^"]{1,80})"')); if (m && m[1]) return clean(m[1]); } return ''; }
    if (ST.scanKind === 'biz') {
      out.name = pick(['name', 'corp', 'company', 'bizName']) || (txt.match(/([가-힣A-Za-z0-9()㈜]{2,20})\s*(?:주식회사|㈜|상호)/) || [])[1] || '';
      var bn = (txt.match(/\b(\d{3}-\d{2}-\d{5})\b/) || [])[1] || pick(['bizNo', 'regNo', 'bizNumber']); if (bn) out.regNo = bn;
      out.ceo = pick(['ceo', 'representative', 'owner']) || (txt.match(/대표자?\s*[:：]?\s*([가-힣]{2,5})/) || [])[1] || '';
      out.addr = pick(['addr', 'address', 'bizAddr']) || '';
      out.email = pick(['email']) || '';
      out.phone = pick(['phone', 'tel']) || '';
    } else if (ST.scanKind === 'car') {
      var pl = pick(['plate', 'carNo', 'carNumber']) || (txt.match(/(\d{2,3}[가-힣]\s?\d{4})/) || [])[1] || ''; if (pl) out.plate = pl.replace(/\s+/g, '');
      out.model = pick(['model', 'carModel', 'carName']) || '';
      var yr = pick(['year', 'carYear']) || (txt.match(/(19|20)\d{2}\s*년/) || [''])[0].replace(/\D/g, ''); if (yr) out.year = yr.slice(0, 4);
      out.ton = pick(['ton', 'carTon']) || '';
    } else if (ST.scanKind === 'card') {
      out.name = pick(['name', 'person']) || ''; out.company = pick(['company', 'corp']) || '';
      out.phone = pick(['phone', 'tel', 'mobile']) || ''; out.email = pick(['email']) || '';
    } else {
      out.text = String(res.text || res.ocr || res.reply || '').slice(0, 400);
    }
    var o2 = {}; for (var k in out) if (out[k]) o2[k] = out[k];
    return o2;
  }
  function scanSave() {
    if (ST.doc !== 'scan') return false;
    var fs = scanFieldsOf(ST.scanKind), vals = {};
    for (var i = 0; i < fs.length; i++) { var el = id('rk903Sf_' + fs[i][0]); vals[fs[i][0]] = clean(el ? el.value : (ST.scanFields[fs[i][0]] || '')); }
    ST.scanFields = vals;
    var ok = false;
    try {
      if (window.__rk101 && typeof window.__rk101.applyScan === 'function') ok = window.__rk101.applyScan(ST.scanKind, vals, ST.scanImg);
    } catch (e0) {}
    if (ok !== false) {
      ST.saved = true; ST.counts.scanSaves++;
      ST.savedTx = '내 정보에 저장했어요 · 견적서·청구서에 1탭으로 채워져요';
      var tx = id('rk903SavedTx'); if (tx) tx.textContent = ST.savedTx;
      pullAuto();
      setAct('scan-save', { kind: ST.scanKind });
      pulse(12);
      toast('내 정보에 저장했어요');
      return true;
    }
    ST.savedTx = '저장하지 못했어요 — 내 정보 › 가입하기에서 직접 넣어 주세요';
    var tx2 = id('rk903SavedTx'); if (tx2) tx2.textContent = ST.savedTx;
    return false;
  }
  function scanToDoc() {
    var carry = clone(ST.scanFields || {});
    closeAll();
    setTimeout(function () {
      open('estimate', { from: 'scan' });
      setTimeout(function () { if (ST.open && ST.doc === 'estimate' && ST.step === 0) advance(1); }, 80);
    }, 260);
    setAct('scan-to-doc', { kind: ST.scanKind });
    return carry;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     소 크게 보기
     ══════════════════════════════════════════════════════════════════════════ */
  function openZoom() {
    if (!ST.png) return false;
    ST.zoom = true;
    var z = id('rk903Zoom'), im = id('rk903ZoomImg'), dl = id('rk903ZoomDl');
    if (im) im.src = ST.png;
    if (dl) { dl.href = ST.png; dl.download = ST.fileName || 'document.png'; }
    if (z) z.hidden = false;
    pushDepth();
    setAct('zoom');
    return true;
  }
  function closeZoom() {
    if (!ST.zoom) return;
    var d0 = ST.depth;
    try { history.back(); } catch (e) { ST.zoom = false; var z = id('rk903Zoom'); if (z) z.hidden = true; if (ST.depth > 1) ST.depth--; return; }
    setTimeout(function () { if (ST.open && ST.zoom && ST.depth === d0) { ST.zoom = false; var z2 = id('rk903Zoom'); if (z2) z2.hidden = true; if (ST.depth > 1) ST.depth--; } }, 420);
  }

  /* ══════════════════════════════════════════════════════════════════════════
     이벤트
     ══════════════════════════════════════════════════════════════════════════ */
  function activeIn(groupSel, attr, val) { /* toggle .is-on for chips in same group */ }

  function onDocClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    /* ① «+» 서랍 — 견적서 · 청구서 · 별첨 내역표 · 출동·사고 보고서 · 서류 스캔 */
    var pi = t.closest('.rk71-plus-item');
    if (pi) {
      var k = pi.getAttribute('data-kind');
      if (k === 'estimate' || k === 'invoice' || k === 'annex' || k === 'report' || k === 'scan' || k === 'fare') {
        e.preventDefault(); e.stopPropagation();
        try { if (window.__rk71Chat && typeof window.__rk71Chat.closePlus === 'function') window.__rk71Chat.closePlus(); } catch (e0) {}
        pulse(8);
        open(k, { from: 'drawer' });
        return;
      }
    }
    /* ② 기존 별첨/견적청구서 버튼 → 원터치 3단계로 */
    if (t.closest('#rk877OpenAnnex')) { e.preventDefault(); e.stopPropagation(); open('annex', { from: 'scene81' }); return; }
    if (t.closest('#rk877OpenInvoice') || t.closest('#rk877GenInvoice')) { e.preventDefault(); e.stopPropagation(); open('invoice', { from: 'scene81' }); return; }
    if (!ST.open) return;
    if (t.closest('#rk903TopBack') || t.closest('#rk903Back')) { e.preventDefault(); e.stopPropagation(); pulse(8); requestBack(); return; }
    if (t.closest('#rk903Next')) { e.preventDefault(); e.stopPropagation(); pulse(8); goNext(); return; }
    if (t.closest('#rk903CloseBtn')) { e.preventDefault(); e.stopPropagation(); pulse(10); closeAll(); return; }
    if (t.closest('#rk903ZoomClose')) { e.preventDefault(); e.stopPropagation(); pulse(8); closeZoom(); return; }
    if (t.closest('#rk903Repull')) { e.preventDefault(); e.stopPropagation(); pulse(8); pullAuto(); paint(); toast('내 정보에서 다시 채웠어요'); setAct('repull'); return; }
    if (t.closest('#rk903SegEst')) { e.preventDefault(); e.stopPropagation(); pulse(8); if (ST.doc !== 'estimate') { ST.doc = 'estimate'; paint(); } return; }
    if (t.closest('#rk903SegInv')) { e.preventDefault(); e.stopPropagation(); pulse(8); if (ST.doc !== 'invoice') { ST.doc = 'invoice'; paint(); } return; }
    var sv = t.closest('[data-svc]');
    if (sv) { e.preventDefault(); e.stopPropagation(); pulse(8); ST.svc = sv.getAttribute('data-svc'); collectStep(); paint(); autoNext(); return; }
    var pr = t.closest('[data-preset]');
    if (pr) {
      e.preventDefault(); e.stopPropagation(); pulse(8);
      var pk = pr.getAttribute('data-preset'); ST.preset = pk; ST.rows = clone(PRESETS[pk].items); collectStep();
      setAct('preset', { preset: pk });
      paint(); autoNext(); return;
    }
    var rk = t.closest('[data-rkind]');
    if (rk) { e.preventDefault(); e.stopPropagation(); pulse(8); ST.rkind = rk.getAttribute('data-rkind'); collectStep(); paint(); autoNext(); return; }
    var sk = t.closest('[data-scank]');
    if (sk) { e.preventDefault(); e.stopPropagation(); pulse(8); ST.scanKind = sk.getAttribute('data-scank'); ST.scanFields = {}; ST.scanImg = ''; ST.scanMsg = ''; ST.saved = false; paint(); autoNext(); return; }
    var ti = t.closest('[data-tier]');
    if (ti) { e.preventDefault(); e.stopPropagation(); pulse(8); ST.tier = Number(ti.getAttribute('data-tier')) || 1; if (ST.doc === 'fare' && ST.kmSet === false) ST.kmSet = true; paint(); setAct('tier', { tier: ST.tier }); return; }
    var su = t.closest('[data-sur]');
    if (su) { e.preventDefault(); e.stopPropagation(); pulse(8); var kk = su.getAttribute('data-sur'); ST.sur[kk] = !ST.sur[kk]; if (kk === 'night') ST.autoNight = false; paint(); setAct('surcharge', { key: kk, on: ST.sur[kk] }); return; }
    /* v940 (275번) — 구난장비 · 윈치 투입 수량 · 하체작업 세부 작업명 */
    if (t.closest('#rk940CranePlus')) { e.preventDefault(); e.stopPropagation(); pulse(8); ST.crane = Math.min(9, (Number(ST.crane) || 0) + 1); paint(); setAct('crane', { n: ST.crane }); return; }
    if (t.closest('#rk940CraneMinus')) { e.preventDefault(); e.stopPropagation(); pulse(8); ST.crane = Math.max(0, (Number(ST.crane) || 0) - 1); paint(); setAct('crane', { n: ST.crane }); return; }
    if (t.closest('#rk940WinchPlus')) { e.preventDefault(); e.stopPropagation(); pulse(8); ST.winch = Math.min(9, (Number(ST.winch) || 0) + 1); paint(); setAct('winch', { n: ST.winch }); return; }
    if (t.closest('#rk940WinchMinus')) { e.preventDefault(); e.stopPropagation(); pulse(8); ST.winch = Math.max(0, (Number(ST.winch) || 0) - 1); paint(); setAct('winch', { n: ST.winch }); return; }
    if (t.closest('#rk940BodyTg')) { e.preventDefault(); e.stopPropagation(); pulse(8); ST.bodyOn = !ST.bodyOn; paint(); setAct('body', { on: ST.bodyOn }); return; }
    var bc = t.closest('[data-bodychip]');
    if (bc) { e.preventDefault(); e.stopPropagation(); pulse(8); var bpv = bc.getAttribute('data-bodychip') || ''; ST.bodyDetail = (ST.bodyDetail === bpv) ? '' : bpv; if (!ST.bodyOn) ST.bodyOn = true; paint(); setAct('body-detail', { detail: ST.bodyDetail }); return; }
    if (t.closest('#rk903KmPlus')) { e.preventDefault(); e.stopPropagation(); pulse(8); ST.kmSet = true; ST.extraKm = Math.min(RK903_MAX_EXTRA_KM, (ST.extraKm || 0) + 10); paint(); setAct('km', { extraKm: ST.extraKm }); return; }
    if (t.closest('#rk903KmMinus')) { e.preventDefault(); e.stopPropagation(); pulse(8); ST.kmSet = true; ST.extraKm = Math.max(0, (ST.extraKm || 0) - 10); paint(); setAct('km', { extraKm: ST.extraKm }); return; }
    if (t.closest('#rk903KmPlus1')) { e.preventDefault(); e.stopPropagation(); pulse(8); ST.kmSet = true; ST.extraKm = Math.min(RK903_MAX_EXTRA_KM, (ST.extraKm || 0) + 1); paint(); setAct('km', { extraKm: ST.extraKm }); return; }
    if (t.closest('#rk903KmMinus1')) { e.preventDefault(); e.stopPropagation(); pulse(8); ST.kmSet = true; ST.extraKm = Math.max(0, (ST.extraKm || 0) - 1); paint(); setAct('km', { extraKm: ST.extraKm }); return; }
    if (t.closest('#rk903VatEx')) { e.preventDefault(); e.stopPropagation(); pulse(8); ST.vat = 'ex'; paint(); setAct('vat', { mode: 'ex' }); return; }
    if (t.closest('#rk903VatIn')) { e.preventDefault(); e.stopPropagation(); pulse(8); ST.vat = 'in'; paint(); setAct('vat', { mode: 'in' }); return; }
    if (t.closest('#rk903AddRow')) { e.preventDefault(); e.stopPropagation(); pulse(8); if (ST.rows.length < 6) { collectRows(); ST.rows.push({ name: '항목 ' + (ST.rows.length + 1), spec: '', amount: 0 }); paint(); setAct('row-add'); } else toast('항목은 6개까지 넣을 수 있어요'); return; }
    var dr = t.closest('[data-delrow]');
    if (dr) { e.preventDefault(); e.stopPropagation(); pulse(8); collectRows(); var di = Number(dr.getAttribute('data-delrow')); if (ST.rows.length > 1) ST.rows.splice(di, 1); paint(); setAct('row-del', { i: di }); return; }
    var sy = t.closest('[data-sym]');
    if (sy) { e.preventDefault(); e.stopPropagation(); pulse(8); var sk2 = sy.getAttribute('data-sym'); ST.symptoms[sk2] = !ST.symptoms[sk2]; paint(); setAct('symptom', { key: sk2, on: ST.symptoms[sk2] }); return; }
    if (t.closest('#rk903PhotoAdd')) { e.preventDefault(); e.stopPropagation(); pulse(8); var pf = id('rk903PhotoFile'); if (pf) { pf.value = ''; pf.click(); } return; }
    if (t.closest('#rk903PhotoClr')) { e.preventDefault(); e.stopPropagation(); pulse(8); ST.photos = []; paint(); return; }
    if (t.closest('#rk903ScanCam') || t.closest('#rk903ScanGal')) { e.preventDefault(); e.stopPropagation(); pulse(8); var sf = id('rk903ScanFile'); if (sf) { sf.value = ''; sf.click(); } return; }
    if (t.closest('#rk903PngDl')) { e.preventDefault(); e.stopPropagation(); ensureDocNo(function () { downloadPng(); }); return; }
    if (t.closest('#rk903PdfDl')) { e.preventDefault(); e.stopPropagation(); pulse(8); ensureDocNo(function () { downloadPdf(); }); return; }
    if (t.closest('#rk903Send')) { e.preventDefault(); e.stopPropagation(); ensureDocNo(function () { sendToChat(); }); return; }
    if (t.closest('#rk903SaveBtn')) { e.preventDefault(); e.stopPropagation(); pulse(8); fareSaveNow(); return; }
    if (t.closest('#rk903ScanSave')) { e.preventDefault(); e.stopPropagation(); scanSave(); return; }
    if (t.closest('#rk903ScanToDoc')) { e.preventDefault(); e.stopPropagation(); pulse(8); scanToDoc(); return; }
    if (t.closest('#rk903PngImg')) { e.preventDefault(); e.stopPropagation(); openZoom(); return; }
    if (t.closest('#rk903AutoCancel')) { e.preventDefault(); e.stopPropagation(); cancelAutoSave(); return; }
    if (t.closest('#rk903GeoBtn')) { e.preventDefault(); e.stopPropagation(); pulse(8); ST.place = ''; autoGeo(); toast('현재 위치를 불러와요'); return; }
  }

  function collectRows() {
    var rs = id('rk903Rows'); if (!rs) return;
    var inputs = rs.querySelectorAll('input[data-row]');
    for (var i = 0; i < inputs.length; i++) {
      var el = inputs[i], ix = Number(el.getAttribute('data-row')), f = el.getAttribute('data-f');
      if (!ST.rows[ix]) continue;
      if (f === 'name') ST.rows[ix].name = clean(el.value);
      else ST.rows[ix].amount = digits(el.value);
    }
  }
  function paintTotals() {
    var m = docMoney();
    var amt = id('rk903TotalAmt'), sub = id('rk903TotalSub');
    var fareBlank = (ST.doc === 'fare' && !fareTier());
    if (amt) amt.textContent = fareBlank ? '0원' : won(m.total);
    if (sub) sub.textContent = fareBlank ? '아직 비어 있어요 — 차종 구간과 거리를 넣어 주세요' : ('공급가액 ' + won(m.supply) + ' · 부가세 ' + won(m.vat));
    /* v926 (216번) — 거리 라벨·안내·숫자칸도 함께 갱신(전체 paint 없이 포커스 유지) */
    var kl = id('rk903KmLb'); if (kl) kl.textContent = ST.extraKm > 0 ? ('기본 10km + 추가 ' + ST.extraKm + 'km') : '기본 10km 포함';
    var kn = id('rk903KmNote'); if (kn) kn.textContent = kmNoteText();
    var ki = id('rk903KmNum'); if (ki && document.activeElement !== ki) ki.value = String(RK903_BASE_KM + (Number(ST.extraKm) || 0));
  }
  function onDocInput(e) {
    var t = e.target; if (!t || !ST.open) return;
    var tid = t.id || '';
    if (tid === 'rk903Cust') { ST.custName = clean(t.value); return; }
    if (tid === 'rk903Tel') { ST.custTel = clean(t.value); return; }
    if (tid === 'rk903Place') { ST.place = clean(t.value); return; }
    if (tid === 'rk903RPlate') { ST.rplate = clean(t.value); return; }
    if (tid === 'rk903Memo') { ST.memo = clean(t.value); return; }
    if (tid === 'rk903ExtraAmt') {
      var dg = digits(t.value); if (dg !== t.value) t.value = dg;
      ST.extraAmt = dg; paintTotals(); return;
    }
    if (tid === 'rk940BodyDetail') { ST.bodyDetail = clean(t.value).slice(0, 40); return; }
    if (tid === 'rk903DepAt' || tid === 'rk903ArrAt') {
      if (tid === 'rk903DepAt') ST.depAt = String(t.value || ''); else ST.arrAt = String(t.value || '');
      fareAutoNight();
      var tnote = id('rk903TimeNote');
      if (tnote) tnote.textContent = ST.autoNight ? '야간(20시~06시) 시간대라 «야간 30%» 할증을 자동 적용했어요' : '시간을 고치면 야간 할증이 자동으로 다시 계산돼요';
      paintTotals(); return;
    }
    if (tid === 'rk903KmNum') {
      /* v926 (216번) — 숫자만 입력해도 총 거리(km)로 즉시 반영(예: 12 · 43 · 500) */
      var kd = digits(t.value);
      if (kd !== t.value) t.value = kd;
      var tot = parseInt(kd || '', 10);
      if (kd !== '') { ST.kmSet = true; }
      if (!isFinite(tot)) tot = RK903_BASE_KM;
      var ex = Math.max(0, Math.min(RK903_MAX_EXTRA_KM, tot - RK903_BASE_KM));
      ST.extraKm = ex;
      paintTotals(); return;
    }
    if (t.getAttribute && t.getAttribute('data-row') != null) {
      var ix = Number(t.getAttribute('data-row')), f = t.getAttribute('data-f'), r = ST.rows[ix]; if (!r) return;
      if (f === 'name') r.name = clean(t.value);
      else { var d2 = digits(t.value); r.amount = d2; var keep = t.selectionStart; if (d2) { t.value = money(d2); try { t.setSelectionRange(t.value.length, t.value.length); } catch (e0) {} } }
      paintTotals(); return;
    }
    if (t.getAttribute && t.getAttribute('data-sf') != null) { ST.scanFields[t.getAttribute('data-sf')] = clean(t.value); return; }
  }
  function onDocChange(e) {
    var t = e.target; if (!t || !ST.open) return;
    if (t.id === 'rk903KmNum') {
      /* v926 (216번) — 입력을 마치면 10~500km 로 정리해 칸에 되돌려 보여 준다 */
      var kraw = digits(t.value || '');
      if (!kraw) { ST.kmSet = false; ST.extraKm = 0; t.value = ''; paintTotals(); return; }
      var kt = parseInt(kraw, 10); if (!isFinite(kt)) kt = RK903_BASE_KM;
      kt = Math.max(RK903_BASE_KM, Math.min(RK903_MAX_TOTAL_KM, kt));
      ST.kmSet = true;
      ST.extraKm = kt - RK903_BASE_KM;
      t.value = String(kt);
      paintTotals(); return;
    }
    if (t.id === 'rk903PhotoFile') {
      var f = t.files && t.files[0]; if (!f) return;
      shrinkImage(f, 1000, function (url) { if (url && ST.open) { if (ST.photos.length < 3) ST.photos.push(url); paint(); setAct('photo-add', { n: ST.photos.length }); } });
      return;
    }
    if (t.id === 'rk903ScanFile') {
      var f2 = t.files && t.files[0]; if (!f2) return;
      scanPick(f2);
      return;
    }
  }
  function onDocKey(e) {
    if (!ST.open) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (ST.zoom) closeZoom(); else requestBack(); }
  }
  function onResize() {
    if (!ST.open) return;
    clearTimeout(ST.rzT);
    ST.rzT = setTimeout(function () { fit(); }, 180);
  }

  /* ══════════════════════════════════════════════════════════════════════════
     기존 사고제보(rkReportOpen) → 출동·사고 보고서 원터치로 전환
     ══════════════════════════════════════════════════════════════════════════ */
  function hookReport() {
    try {
      if (typeof window.rkReportOpen === 'function' && !window.rkReportOpen.__rk903) {
        var wrapped = function () { open('report', { from: 'report611' }); return true; };
        wrapped.__rk903 = 1; wrapped.__orig = window.rkReportOpen;
        window.rkReportOpen = wrapped;
      }
    } catch (e0) {}
  }
  function tick() { ST.ticks++; if (ST.ticks % 20 === 1) hookReport(); }

  function state() {
    var root = id('rk903Root');
    return {
      version: VERSION, open: ST.open, doc: ST.doc, step: ST.step, depth: ST.depth, baseDepth: ST.baseDepth,
      rootHidden: root ? root.hidden : null,
      svc: ST.svc, tier: ST.tier, extraKm: ST.extraKm, vat: ST.vat, sur: clone(ST.sur), surPct: surPct(),
      extraAmt: ST.extraAmt, preset: ST.preset, rows: clone(ST.rows),
      crane: ST.crane || 0, winch: ST.winch || 0, bodyOn: !!ST.bodyOn, bodyDetail: ST.bodyDetail || '',
      depAt: ST.depAt || '', arrAt: ST.arrAt || '', autoNight: !!ST.autoNight, docNo: ST.docNo || '', kmSet: ST.kmSet !== false, geoAt: ST.geoAt || 0, tierSel: !!fareTier(),
      rkind: ST.rkind, place: ST.place, memo: ST.memo, symptoms: clone(ST.symptoms), photos: ST.photos.length,
      scanKind: ST.scanKind, scanImg: !!ST.scanImg, scanMsg: ST.scanMsg, scanFields: clone(ST.scanFields),
      biz: clone(ST.biz), car: clone(ST.car), custName: ST.custName, custTel: ST.custTel,
      png: !!ST.png, pngLen: (ST.png || '').length, pdfLen: ST.pdfLen, fileName: ST.fileName, meta: ST.meta ? clone(ST.meta) : null,
      saved: ST.saved, savedTx: ST.savedTx, sent: ST.sent, savedPng: ST.savedPng, savedPdf: ST.savedPdf,
      auto: clone(ST.auto), voiceJob: ST.voiceJob ? clone(ST.voiceJob) : null,
      money: docMoney(), supply: docSupply(), items: clone(docItems()),
      fareTotal: ST.doc === 'fare' ? fareTotal() : 0, fareItems: ST.doc === 'fare' ? clone(fareItems()) : [],
      stdTotal: (ST.doc === 'estimate' || ST.doc === 'invoice') ? estStdTotal() : 0,
      counts: clone(ST.counts), lastAct: ST.lastAct ? clone(ST.lastAct) : null, lastFit: ST.lastFit ? clone(ST.lastFit) : null, ticks: ST.ticks,
      zoom: ST.zoom
    };
  }

  function init() {
    buildDom();
    try { document.addEventListener('click', onDocClick, true); } catch (e0) {}
    try { document.addEventListener('input', onDocInput, true); } catch (e1) {}
    try { document.addEventListener('change', onDocChange, true); } catch (e2) {}
    try { document.addEventListener('keydown', onDocKey, true); } catch (e3) {}
    try { window.addEventListener('popstate', onPop); } catch (e4) {}
    try { window.addEventListener('resize', onResize); } catch (e5) {}
    hookReport();
    tick();
    try { setInterval(tick, 500); } catch (e6) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* ══════════════════════════════════════════════════════════════════════════
     음성·레키 직행 호출 훅 — window.__rk903Docs.runByVoice({ type, ...fields, autoSubmit: true })
     · 말로 "견적서 만들어 저장해 줘" → 필드 자동 채움 → 3/3 미리보기 →
       3초 자동 저장 카운트다운([취소] 가능) → 보관함 자동 저장 + 톡방 결과 말풍선
     · 반환: Promise<state> (자동 저장 완료 · 취소 · 오류까지 결과를 돌려준다)
     ══════════════════════════════════════════════════════════════════════════ */
  var TYPE_ALIAS = [
    ['fare', /표준\s*요금\s*계산서|표준요금\s*계산서|표준\s*계산서|표준요금계산서|운임\s*계산서|요금\s*계산서|fare/i],
    ['estimate', /견적|견적서|estimate|quote/i],
    ['invoice', /청구|청구서|invoice|bill/i],
    ['annex', /별첨|내역표|내역\s*표|annex/i],
    ['report', /보고서|출동|사고\s*보고|report/i],
    ['scan', /스캔|서류|scan/i]
  ];
  function resolveType(t) {
    var s = String(t == null ? '' : t).trim();
    if (DOCS[s]) return s;
    for (var i = 0; i < TYPE_ALIAS.length; i++) if (TYPE_ALIAS[i][1].test(s)) return TYPE_ALIAS[i][0];
    return 'estimate';
  }
  function vNum(v) { return Number(String(v == null ? '' : v).replace(/[^0-9.-]/g, '')) || 0; }
  function applyVoiceFields(o) {
    if (o.svc || o.service) ST.svc = clean(o.svc || o.service);
    if (o.tier != null) ST.tier = Math.max(1, Math.min(5, vNum(o.tier) || 1));
    if (o.extraKm != null) ST.extraKm = Math.max(0, Math.min(RK903_MAX_EXTRA_KM, Math.round(vNum(o.extraKm))));
    if (o.km != null) ST.extraKm = Math.max(0, Math.min(RK903_MAX_EXTRA_KM, Math.round(vNum(o.km))));
    if (o.sur) {
      var arr = Array.isArray(o.sur) ? o.sur : (typeof o.sur === 'string' ? o.sur.split(/[,\s·]+/) : null);
      if (arr) {
        ST.sur = blankSur();
        for (var i = 0; i < arr.length; i++) {
          var k = String(arr[i]);
          if (/야간|night/i.test(k)) ST.sur.night = true;
          else if (/휴일|holiday/i.test(k)) ST.sur.holiday = true;
          else if (/악천후|날씨|weather/i.test(k)) ST.sur.weather = true;
          else if (/특수|special/i.test(k)) ST.sur.special = true;
          else if (/고속|highway/i.test(k)) ST.sur.highway = true;
        }
      } else if (typeof o.sur === 'object') { for (var sk in ST.sur) if (o.sur[sk] != null) ST.sur[sk] = !!o.sur[sk]; }
    }
    if (o.vat != null) { var vt = String(o.vat).trim(); ST.vat = (/^(in|include|포함)$/i.test(vt) || /포함/.test(vt)) ? 'in' : 'ex'; }
    if (o.extraAmt != null) ST.extraAmt = digits(o.extraAmt);
    if (o.etcAmt != null) ST.extraAmt = digits(o.etcAmt);
    if (o.custName != null) ST.custName = clean(o.custName);
    if (o.customer != null) ST.custName = clean(o.customer);
    if (o.custTel != null) ST.custTel = clean(o.custTel);
    if (o.tel != null) ST.custTel = clean(o.tel);
    if (o.plate != null) ST.car.plate = clean(o.plate);
    if (o.rplate != null) ST.rplate = clean(o.rplate);
    if (o.preset) {
      var pv = String(o.preset); var pk = /대형|위험물|hazmat/i.test(pv) ? 'hazmat' : (/빵구|flat/i.test(pv) ? 'flat' : (/정비|repair/i.test(pv) ? 'repair' : (/직접|custom/i.test(pv) ? 'custom' : '')));
      if (pk) { ST.preset = pk; ST.rows = clone(PRESETS[pk].items); }
    }
    if (Array.isArray(o.rows)) ST.rows = o.rows.map(function (r) { return { name: clean(r.name || r.item || ''), spec: clean(r.spec || ''), amount: vNum(r.amount != null ? r.amount : r.price) }; });
    if (o.rkind || o.kind) ST.rkind = clean(o.rkind || o.kind);
    if (o.place || o.location) ST.place = clean(o.place || o.location);
    if (o.memo) ST.memo = clean(o.memo);
    if (o.symptoms) {
      var sa = Array.isArray(o.symptoms) ? o.symptoms : String(o.symptoms).split(/[,\s·]+/);
      ST.symptoms = {}; for (var j = 0; j < sa.length; j++) { var sm = clean(sa[j]); if (sm) ST.symptoms[sm] = true; }
    }
    if (o.scanKind) { var sv = String(o.scanKind); ST.scanKind = /사업자|biz/i.test(sv) ? 'biz' : (/자동차|차량|car/i.test(sv) ? 'car' : (/명함|card/i.test(sv) ? 'card' : (/손글씨|note/i.test(sv) ? 'note' : 'biz'))); }
  }
  function runByVoice(o) {
    o = o || {};
    var doc = resolveType(o.type || o.doc || o.document || '견적서');
    return new Promise(function (resolve) {
      try {
        open(doc, { from: 'voice' });
        var autoSubmit = o.autoSubmit !== false;
        var cd = o.autoDelaySec != null ? o.autoDelaySec : (o.countdown != null ? o.countdown : 3);
        ST.voiceJob = { auto: autoSubmit, autoDelaySec: Math.max(1, Math.min(10, Number(cd) || 3)), at: now() };
        ST.voiceResolve = resolve;
        applyVoiceFields(o);
        if (doc === 'scan' && ST.scanKind) { /* 필드는 다음 단계에서 */ }
        paint();
        setAct('voice-run', { doc: doc, auto: autoSubmit });
        advance(1);
        if (doc === 'report' && !ST.rkind) ST.rkind = '고장';
        if (doc === 'scan') { advance(2); if (autoSubmit) startAutoSave(ST.voiceJob.autoDelaySec); else resolve(state()); return; }
        advance(2);
        if (!autoSubmit) resolve(state());
      } catch (e) { try { resolve(state()); } catch (e2) { resolve(null); } }
    });
  }

  window.__rk903Docs = {
    version: VERSION,
    resolveType: resolveType,
    runByVoice: runByVoice,
    state: state,
    cancelAutoSave: cancelAutoSave
  };

  window.__rk903 = {
    version: VERSION, DOCS: DOCS, TIERS: TIERS, runByVoice: runByVoice,
    open: open, close: closeAll, back: requestBack, next: goNext, state: state, fit: fit,
    save: function () { if (ST.step < 2) return goNext(); return onEnterStep2(); },
    setSvc: function (s) { if (s) { ST.svc = s; paint(); } return ST.svc; },
    setTier: function (n) { ST.tier = Number(n) || 1; if (ST.doc === 'fare' && ST.kmSet === false) ST.kmSet = true; paint(); return ST.tier; },
    setVat: function (m) { ST.vat = (m === 'in') ? 'in' : 'ex'; paint(); return ST.vat; },
    toggleSur: function (k) { if (ST.sur[k] != null) { ST.sur[k] = !ST.sur[k]; paint(); } return clone(ST.sur); },
    addKm: function (n) { ST.extraKm = Math.max(0, Math.min(RK903_MAX_EXTRA_KM, (ST.extraKm || 0) + (Number(n) || 0))); paint(); return ST.extraKm; },
    /* v926 (216번) — 총 견인 거리(km) 직접 설정(10~500) · 1km 정밀 */
    setKm: function (totalKm) { var t = Number(totalKm) || RK903_BASE_KM; t = Math.max(RK903_BASE_KM, Math.min(RK903_MAX_TOTAL_KM, Math.round(t))); ST.extraKm = t - RK903_BASE_KM; paint(); return t; },
    maxKm: RK903_MAX_TOTAL_KM,
    /* v940 (275번) — 구난장비 · 윈치 · 하체작업 · 출발/도착 시간 · 명시 저장 */
    setCrane: function (n) { ST.crane = Math.max(0, Math.min(9, Number(n) || 0)); paint(); return ST.crane; },
    setWinch: function (n) { ST.winch = Math.max(0, Math.min(9, Number(n) || 0)); paint(); return ST.winch; },
    setBody: function (on, detail) { ST.bodyOn = !!on; if (detail != null) ST.bodyDetail = clean(detail).slice(0, 40); paint(); return { on: ST.bodyOn, detail: ST.bodyDetail }; },
    setTimes: function (dep, arr) { if (dep != null) ST.depAt = String(dep); if (arr != null) ST.arrAt = String(arr); fareAutoNight(); paint(); return { depAt: ST.depAt, arrAt: ST.arrAt, night: !!ST.sur.night, autoNight: !!ST.autoNight }; },
    saveNow: fareSaveNow,
    makePng: function (cb) { makeDocPng(ST.doc === 'scan' ? 'estimate' : ST.doc, fmtTs(new Date(ST.ts)), cb); },
    download: function (kind) { return kind === 'pdf' ? downloadPdf() : downloadPng(); },
    send: sendToChat, scanSave: scanSave
  };
})();
