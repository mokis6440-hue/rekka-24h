/* ══════════════════════════════════════════════════════════════════════════════
   렉카연대 24시 — v787 이원화 단가 · 레키 견적/청구/정산/ERP · 결재 완료 관리
   ──────────────────────────────────────────────────────────────────────────────
   사장님 지시(2026-12-18):
     "내 앱(4984 관리자)에 풀세트 견적·라이드 구성·ERP 등록까지 다 있잖아, 레키한테 적용 테스트해"
     + "결재 완료 관리까지" + "레키랑 주고받고 데이터 쌓도록 호환 교류해"
     + "잘못된거 바로 제대로 인식하게 심어놓고"

   ① 이원화 단가 체계
      · 일반/기본 고객  = 국토교통부 「구난형 특수자동차 운임·요금표」 그대로(법적 표준요금)
      · 업체별 계약 단가 = 4984 관리자에 업체마다 등록·수정·선택(라이드 프리셋 내장)
        - 구간 기본료 · km당 추가단가 · 출동거리(10km 초과) 단가 · 적재 톤당 단가
        - 할증 상한 %(긴출은 상한 예외) · 공급가액 공제율 % · 긴출 단가 · 회원 정산 단가
   ② 레키가 견적 합계 · 라이드 청구액 · 회원 정산액 · 매출을 산출해
      4984 관리자 [라이드청구] 작성 화면에 바로 채우고, 라이드 ERP 1~3단계를 안내한다.
      (외부 dev.ridewithu.com 에는 아무것도 제출하지 않는다 — 링크를 열어 주기만 한다)
   ③ 결재 완료 관리 — "박상민 선결재 완료 처리해줘" / "미결제 건 확인해줘"
      → 장부(로컬) · 서버(fleet KV) · 미니앱 두 곳이 같은 값으로 바뀐다(기존 adiPrepaid 경로).
   ④ 교류(rk-sync/v1) — 단가표·서류 템플릿·결재 변경·미지원 요청·오인식 교정을
      Worker KV(/api/rates · /api/learn/log)에 표준 JSON 으로 쌓아 이든과 같이 읽고 쓴다.
   ⑤ 교정 사전 — "백희야" → "레키야" 처럼 잘못 들린 말을 그 자리에서 저장해
      다음 말부터 바로 고쳐 알아듣는다(음성·글 공통).
   ──────────────────────────────────────────────────────────────────────────────
   v788 (사장님 지시 2026-12-18): "긴급출동서비스 표에 보면 경유지 봉동캠프 적재물하차 h/5만원
   · 윙열린상태 적재물 실려 있음을 구분"
     ① 적재물 수습·캠프 하차 = 시간당 50,000원(unloadPerHour · unload_per_hour)
        레키가 "봉동캠프 하차 1시간"을 받으면 그대로 견적에 더한다 — 할증 대상 소계에 포함.
        (426,500 + 50,000 = 476,500 → 할증 60% 285,900 → 공급 762,400 · 청구 690,000)
     ② 윙이 열린 사진에 화물(팔레트·박스)이 실려 있으면 적재물 운송(톤수 확인)과
        캠프 경유 하차 여부를 함께 판독한다(worker.js /api/vision · 판독 결과 줄).
   ──────────────────────────────────────────────────────────────────────────────
   v791c (사장님 지시 2026-12-18 · 실제 과거 견적서 3장 · 권청우 82가0293):
     "4. 3번으로 와야지 / 견인후 하체작업인데"
     ① 품목 줄은 반드시 현장 작업 흐름 순서대로 —
        출동거리 → 기본견인 → 하체작업 → 추가견인 → 적재물 → (캠프 하차) → 구난장비,크레인 → 할증
     ② 실전 품목·단가(라이드 계약):
        하체작업(샤우드탈착,단도리 / 액슬·단도리 / 챔버작업외) 1건 104,000 (2건 208,000)
        작업보조(기능인력) 150,000 · 적재물 톤당 30,000 · 적재물하차 캠프경유 시간당 50,000
        구난장비 크레인 5구간 804,800 · 윈치 321,900 · 특수장비(TOWINGBAR 제작품) 400,000
        후방캄보이,잔해물운송(앞축액슬/어셈블리) 288,500 · 사고차량잔해물(상,하차) 건당 374,400
        후방견인 위험할증 100%
     ③ 차량이 5톤이어도 적재물 포함 12톤 이상이면 5구간 기본견인(174,500) + 12톤이상 할증 30%.
     ④ 82가0293 검산: 출동 31km(21×3,000=63,000) + 기본견인 5구간 174,500
        + 하체 액슬·단도리 2건 208,000 + 구난장비,크레인 804,800 = 1,250,300
        + 할증 60%(야간 30 + 12톤이상 30) 750,180 → 공급가 2,000,480 · VAT 200,048 · 합계 2,200,528
        라이드 청구 1,800,000(10% 공제 후 만 원 반올림) · 회원 정산 940,000 · 매출 770,000.
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var VER = 'v791c';
  var SRV = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var LS_CO = 'rk_rates_v787';       /* 업체별 단가표 + 서류 템플릿 */
  var LS_CORR = 'rk_corr_v787';      /* 교정 사전 (잘못 들린 말 → 바른 말) */
  var LS_EV = 'rk_rate_ev_v787';     /* 이 기기에서 만든 교류 기록(서버 못 닿을 때 대기) */
  var LS_MEM = 'rk_inv_rates_v1';    /* 기존 4984 회원 명부(같은 저장소를 읽기만 한다) */
  var LS_ENT = 'rk_inv_entries_v1';  /* 기존 4984 장부 */

  /* ──────────────────────────────────────────────────────────────────────────
     0. 작은 도구들
     ────────────────────────────────────────────────────────────────────────── */
  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function num(v, d) { var n = Number(String(v == null ? '' : v).replace(/[^0-9.\-]/g, '')); return isFinite(n) ? n : (d || 0); }
  function won(n) { n = Math.round(Number(n) || 0); return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function roundTo(v, u) { u = Number(u || 0); if (!u) return Math.round(Number(v) || 0); return Math.round((Number(v) || 0) / u) * u; }
  function round100(v) { return Math.round((Number(v) || 0) / 100) * 100; }
  function deep(o) { return JSON.parse(JSON.stringify(o)); }
  function toast(t) { try { if (typeof window.setToast === 'function') { window.setToast(t); return; } } catch (e) {} try { console.log('[v787] ' + t); } catch (e2) {} }
  function readLS(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function writeLS(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function nowIso() { return new Date().toISOString(); }
  function todayKst() { var d = new Date(Date.now() + 9 * 3600 * 1000); return d.toISOString().slice(0, 10); }

  /* ──────────────────────────────────────────────────────────────────────────
     1. 국토교통부 표준요금 (일반/기본 고객) — 앱의 요금표(FEE)와 같은 값
        d10/d20/d50/d100 = 10·20·50·100km 운임, add = 100km 초과 10km당
     ────────────────────────────────────────────────────────────────────────── */
  var FEE = [
    { sec: 1, name: '1구간', range: '2.5톤 미만', d10: 72200, d20: 95600, d50: 166200, d100: 277800, add: 23500 },
    { sec: 2, name: '2구간', range: '2.5~4톤 미만', d10: 100300, d20: 133800, d50: 234200, d100: 401500, add: 33500 },
    { sec: 3, name: '3구간', range: '4~8톤 미만', d10: 128000, d20: 171300, d50: 287600, d100: 480500, add: 39200 },
    { sec: 4, name: '4구간', range: '8~12톤 미만', d10: 154400, d20: 209600, d50: 357900, d100: 604200, add: 50000 },
    { sec: 5, name: '5구간', range: '12톤 이상', d10: 174500, d20: 242500, d50: 425100, d100: 728200, add: 61500 }
  ];

  /* 국토부 표준요금 — 거리별 누진(10·20·50·100km 구간) 그대로 */
  function stdFee(sec, km) {
    var f = FEE[(Number(sec) || 1) - 1] || FEE[4];
    var d = Math.max(0, Number(km) || 0);
    if (d <= 10) return f.d10;
    if (d <= 20) return f.d10 + (d - 10) * (f.d20 - f.d10) / 10;
    if (d <= 50) return f.d20 + (d - 20) * (f.d50 - f.d20) / 30;
    if (d <= 100) return f.d50 + (d - 50) * (f.d100 - f.d50) / 50;
    return f.d100 + (d - 100) * (f.add / 10);
  }
  /* 국토부 표준 구간 — 2.5 / 4 / 8 / 12톤 경계(법정 구분) */
  function stdSecOfTons(t) {
    var v = Number(t) || 0;
    if (!v) return '';
    if (v < 2.5) return '1';
    if (v < 4) return '2';
    if (v < 8) return '3';
    if (v < 12) return '4';
    return '5';
  }
  /* 계약 단가 구간 — 4984 앱·라이드 계약 기준(5톤 이하 4구간, 8.5톤은 5구간) */
  function conSecOfTons(t) {
    var v = Number(t) || 0;
    if (!v) return '';
    if (v <= 1) return '1';
    if (v <= 2.5) return '2';
    if (v <= 3.5) return '3';
    if (v <= 5) return '4';
    return '5';
  }

  /* ──────────────────────────────────────────────────────────────────────────
     2. 업체별 단가표 (4984 관리자에서 등록·수정·선택)
     ────────────────────────────────────────────────────────────────────────── */
  function stdCompany() {
    return {
      id: 'std', name: '일반 고객 · 국토부 표준요금', kind: 'standard',
      freeKm: 10, emptyKm: 0, loadTon: 0,
      unloadPerHour: 50000, unloadPlace: '캠프',   /* v788 — 경유지 적재물 하차(표준요금 외 현장 작업비) */
      surMax: 100, supplyOff: 0, callBase: 0, tireBase: 0, callMax: true,
      roundWon: 100, vat: 10,
      memo: '국토교통부 「구난형 특수자동차 운임·요금표」 그대로 — 법적 표준요금(구간 2.5/4/8/12톤)'
    };
  }
  function rideCompany() {
    return {
      id: 'ride', name: '라이드', kind: 'contract',
      sec: {
        '1': { base: 72200, km: 6000 }, '2': { base: 100300, km: 6000 },
        '3': { base: 128000, km: 6000 }, '4': { base: 154400, km: 6000 },
        '5': { base: 174500, km: 6000 }
      },
      freeKm: 10, emptyKm: 3000, loadTon: 30000,
      unloadPerHour: 50000, unloadPlace: '봉동캠프',   /* v788 — 적재물 수습·캠프 하차 시간당 50,000원 */
      /* v791c — 실제 견적서 3장에서 확인한 실전 품목·단가 */
      items: {
        undercar: 104000, assist: 150000, crane: 804800, winch: 321900,
        towingbar: 400000, rearAssist: 288500, debris: 374400,
        rearRiskPct: 100, over12Pct: 30
      },
      surMax: 60, callMax: false /* 긴출(배터리·잠금)은 할증 상한 예외 */,
      supplyOff: 10 /* 공급가 10% 공제 후 만 원 반올림 */, roundWon: 10000,
      callBase: 50000, tireBase: 30000, vat: 10,
      member: {
        sec: {
          '1': { base: 120000, km: 3000 }, '2': { base: 145000, km: 3000 },
          '3': { base: 170000, km: 3000 }, '4': { base: 200000, km: 5000 },
          '5': { base: 250000, km: 5000 }
        },
        loadTon: 30000, emptyKm: 3000, freeKm: 10,
        unloadPerHour: 0,   /* v788 — 회원 정산에 하차비를 넣으려면 여기에 단가를 넣는다(기본 0 = 정산 제외) */
        crane: 600000,      /* v791c — 구난장비 크레인 회원 정산(5구간 1대 600,000). 하체작업은 회원 정산 제외 */
        callBase: 50000, tireBase: 30000,
        surTow: 30000, surCall: 10000, rate: 100
      },
      memo: '5구간 174,500 · km 6,000 · 8.5톤=5구간 · 출동 3,000(10km 초과) · 적재 30,000/톤 · '
        + '경유지 캠프 적재물 하차 50,000/시간(할증 대상 소계 포함) · '
        + '하체작업 104,000/건 · 작업보조 150,000 · 크레인 5구간 804,800 · 윈치 321,900 · 특수장비 400,000 · '
        + '후방캄보이/잔해물운송 288,500 · 사고차량잔해물 374,400/건 · 후방견인 위험할증 100% · 12톤이상 할증 30% · '
        + '순서: 출동거리→기본견인→하체작업→추가견인→적재물→구난장비→할증 · '
        + '할증 상한 60%(긴출은 상한 예외) · 공급가 10% 공제 후 만 원 반올림 · 회원 정산 단가 포함'
    };
  }
  /* v794 — 협력·계약사 6곳 + 아시아나에어포트(주) 정식 표기 (관리자 계약단가·서류 장바구니 선택지 전용, 고객 화면 미노출) */
  var PARTNER_DEFS794 = [
    { id: 'golddragon', name: '금룡종합물류', memo: '협력·계약사 — 업체별 계약단가 입력 전(관리자 전용)' },
    { id: 'bng', name: 'B&G로지스', memo: '협력·계약사 — 업체별 계약단가 입력 전(관리자 전용)' },
    { id: 'hj', name: 'HJ로지스', memo: '협력·계약사 — 업체별 계약단가 입력 전(관리자 전용)' },
    { id: 'dnb', name: 'D&B물류', memo: '협력·계약사 — 업체별 계약단가 입력 전(관리자 전용)' },
    { id: 'seorim', name: '서림지에프', memo: '협력·계약사 — 업체별 계약단가 입력 전(관리자 전용)' },
    { id: 'knd', name: '한전 KND', memo: '협력·계약사 — 업체별 계약단가 입력 전(관리자 전용)' },
    {
      id: 'asiana', name: '아시아나에어포트(주)', asiana: true,
      sec: { '1': { base: 500000, km: 0 }, '2': { base: 500000, km: 0 }, '3': { base: 500000, km: 0 }, '4': { base: 500000, km: 0 }, '5': { base: 500000, km: 0 } },
      memo: '인천공항 ↔ 김포공항 특수 화물차량 대형 견인 계약 — 기본요금 500,000원(VAT 별도) + 적재중량·야간/공휴일 할증 (관리자 내부 전용)'
    }
  ];
  function partnerCompanies() {
    var out = [];
    for (var i = 0; i < PARTNER_DEFS794.length; i++) {
      var p = PARTNER_DEFS794[i];
      var c = deep(rideCompany());
      c.id = p.id; c.name = p.name; c.kind = 'contract'; c.preset = true; c.baseFee = 0;
      c.sec = { '1': { base: 0, km: 0 }, '2': { base: 0, km: 0 }, '3': { base: 0, km: 0 }, '4': { base: 0, km: 0 }, '5': { base: 0, km: 0 } };
      c.supplyOff = 0; c.roundWon = 100; c.surMax = 60; c.callMax = false;
      c.memo = p.memo;
      if (p.asiana) {
        c.sec = deep(p.sec); c.baseFee = 500000; c.vat = 10; c.surMax = 100; c.asiana = true;
        c.callBase = 0; c.tireBase = 0; c.emptyKm = 0; c.loadTon = 0;
        c.items = { undercar: 0, assist: 0, crane: 0, winch: 0, towingbar: 0, rearAssist: 0, debris: 0, rearRiskPct: 0, over12Pct: 30 };
        if (c.member) { c.member = { sec: { '1': { base: 0, km: 0 }, '2': { base: 0, km: 0 }, '3': { base: 0, km: 0 }, '4': { base: 0, km: 0 }, '5': { base: 0, km: 0 } }, loadTon: 0, emptyKm: 0, freeKm: 0, unloadPerHour: 0, crane: 0, callBase: 0, tireBase: 0, surTow: 0, surCall: 0, rate: 0 }; }
      }
      out.push(c);
    }
    return out;
  }
  function defDoc() {
    var defs = partnerCompanies();
    return { v: 794, schema: 'rk-sync/v1', active: 'ride', companies: [stdCompany(), rideCompany()].concat(defs), docs: [], updated: nowIso() };
  }
  var DOC = null;
  function loadDoc() {
    if (DOC) return DOC;
    var d = defDoc(), raw = readLS(LS_CO, null);
    if (raw && raw.companies instanceof Array && raw.companies.length) {
      d = raw;
      if (!d.schema) d.schema = 'rk-sync/v1';
      if (!d.v) d.v = 788;
      /* 표준·라이드는 항상 있어야 한다(지워졌으면 되살린다) */
      var has = {};
      for (var i = 0; i < d.companies.length; i++) has[d.companies[i].id] = 1;
      if (!has.std) d.companies.unshift(stdCompany());
      if (!has.ride) d.companies.push(rideCompany());
      /* v794 — 정식 표기: 라이드(쿠팡) → 라이드, 협력·계약사 6곳 + 아시아나에어포트(주) 기본 선택지 */
      for (var ri = 0; ri < d.companies.length; ri++) {
        var rc = d.companies[ri];
        if (rc && rc.id === 'ride' && /^라이드/.test(String(rc.name || ''))) rc.name = '라이드';
      }
      var presets794 = partnerCompanies();
      for (var pi = 0; pi < presets794.length; pi++) {
        var pc = presets794[pi];
        var found794 = false;
        for (var pj = 0; pj < d.companies.length; pj++) if (d.companies[pj] && d.companies[pj].id === pc.id) { found794 = true; break; }
        if (!found794) d.companies.push(pc);
      }
      if (!d.active) d.active = 'ride';
      /* v788 — 예전 저장본에는 캠프 하차 단가가 없다: 표(시간당 50,000원) 값으로 한 번 채운다 */
      for (var mi = 0; mi < d.companies.length; mi++) {
        var mc = d.companies[mi];
        if (!mc) continue;
        if (mc.unloadPerHour == null) mc.unloadPerHour = 50000;
        if (!mc.unloadPlace) mc.unloadPlace = (mc.kind === 'standard' ? '캠프' : '봉동캠프');
        if (mc.member && mc.member.unloadPerHour == null) mc.member.unloadPerHour = 0;
        /* v791c — 예전 저장본에 실전 품목 단가·회원 크레인 단가가 없으면 기본값으로 채운다 */
        if (mc.kind !== 'standard') {
          var _di = rideCompany().items;
          if (!mc.items) mc.items = deep(_di);
          for (var _ik in _di) if (_di.hasOwnProperty(_ik) && mc.items[_ik] == null) mc.items[_ik] = _di[_ik];
          if (mc.member && mc.member.crane == null) mc.member.crane = 600000;
        }
      }
    }
    DOC = d;
    return DOC;
  }
  function saveDoc(remote) {
    var d = loadDoc();
    d.updated = nowIso();
    writeLS(LS_CO, d);
    if (remote !== false) postDoc(d);
    return d;
  }
  function companyOf(id) {
    var d = loadDoc(), key = String(id || '').trim();
    if (!key) key = d.active;
    var i, c;
    for (i = 0; i < d.companies.length; i++) { c = d.companies[i]; if (c.id === key) return c; }
    for (i = 0; i < d.companies.length; i++) { c = d.companies[i]; if (c.name === key) return c; }
    /* 이름 일부로도 찾는다 — "라이드"·"쿠팡" */
    for (i = 0; i < d.companies.length; i++) {
      c = d.companies[i];
      if (c.name && (c.name.indexOf(key) >= 0 || key.indexOf(String(c.name).slice(0, 2)) >= 0)) return c;
    }
    return companyOf('ride');
  }
  function activeCompany() { var d = loadDoc(); for (var i = 0; i < d.companies.length; i++) if (d.companies[i].id === d.active) return d.companies[i]; return d.companies[0]; }
  function setActive(id) {
    var d = loadDoc();
    for (var i = 0; i < d.companies.length; i++) if (d.companies[i].id === id) { d.active = id; saveDoc(); pushEvent('rate_set', { action: 'select', company: id }); return d.companies[i]; }
    return null;
  }
  function companyListText() {
    var d = loadDoc(), out = [];
    for (var i = 0; i < d.companies.length; i++) {
      var c = d.companies[i];
      out.push((c.id === d.active ? '★' : '·') + c.name + (c.kind === 'standard' ? '(국토부 표준)' : ''));
    }
    return out.join(' / ');
  }


  /* 국토교통부 고시 기준: 일반 고객 표준요금은 「구난형 특수자동차 운임·요금표」의
     기존 FEE 데이터만 사용한다. 고시/기존 데이터에 없는 단가·할증률은 만들지 않는다. */
  var STANDARD_BASIS = '국토교통부 고시 「구난형 특수자동차 운임·요금표」 기준';
  var SURCHARGE_RATES = { night: 30, holiday: 30, rain: 30, snow: 30, highway: 10, special: 30 };
  var KR_HOLIDAYS = {
    '2026-01-01':'신정','2026-02-16':'설날 연휴','2026-02-17':'설날','2026-02-18':'설날 연휴',
    '2026-03-01':'삼일절','2026-03-02':'대체공휴일','2026-05-01':'노동절','2026-05-05':'어린이날',
    '2026-05-24':'부처님오신날','2026-05-25':'대체공휴일','2026-06-03':'지방선거일','2026-06-06':'현충일',
    '2026-07-17':'제헌절','2026-08-15':'광복절','2026-08-17':'대체공휴일','2026-09-24':'추석 연휴',
    '2026-09-25':'추석','2026-09-26':'추석 연휴','2026-10-03':'개천절','2026-10-05':'대체공휴일',
    '2026-10-09':'한글날','2026-12-25':'성탄절',
    '2027-01-01':'신정','2027-02-06':'설날 연휴','2027-02-07':'설날','2027-02-08':'설날 연휴',
    '2027-03-01':'삼일절','2027-05-05':'어린이날','2027-06-06':'현충일','2027-08-15':'광복절',
    '2027-09-14':'추석 연휴','2027-09-15':'추석','2027-09-16':'추석 연휴','2027-10-03':'개천절',
    '2027-10-09':'한글날','2027-12-25':'성탄절'
  };
  /* 특장 차량 사전(2026-12-26 목인수님 승인 주입): 말한 일부만이 아니라 폭넓게 넣는다.
     일반 승용·SUV·일반 카고는 넣지 않는다. 카고크레인처럼 복합어를 먼저 본다. */
  var SPECIAL_VEHICLE_TYPES = [
    { key:'wingbody', label:'윙바디', re:/윙\s*바디|윙탑|윙\s*트럭/ },
    { key:'reefer', label:'냉장·냉동탑차', re:/냉장\s*탑차|냉동\s*탑차|냉장차|냉동차|냉장\s*트럭|냉동\s*트럭/ },
    { key:'box', label:'탑차', re:/탑차|박스차|박스\s*트럭|내장탑|알루미늄탑/ },
    { key:'tanker', label:'탱크로리', re:/탱크로리|탱크차|탱크\s*트럭|유조차|화학\s*탱크|우유\s*탱크|LPG\s*탱크|고압가스\s*운반/ },
    { key:'sewage', label:'방통차', re:/방통차|분뇨\s*(?:수거)?차|정화조\s*(?:청소)?차|오수\s*수거차/ },
    { key:'grapple', label:'집게차', re:/집게차|집게\s*트럭|그래플\s*(?:차|트럭)?/ },
    { key:'sky', label:'스카이·고소작업차', re:/스카이\s*(?:차|작업차|트럭)|고소\s*작업차|고소차|항공작업차/ },
    { key:'cargo-crane', label:'카고크레인', re:/카고\s*크레인|크레인\s*카고|붐\s*트럭/ },
    { key:'dump', label:'덤프', re:/덤프\s*(?:트럭|차)?|덤프트럭/ },
    { key:'mixer', label:'믹서·레미콘', re:/믹서\s*(?:트럭|차)?|레미콘\s*(?:차|트럭)?|콘크리트\s*믹서/ },
    { key:'lowbed', label:'저상트레일러', re:/저상\s*(?:트레일러|추레라)|로베드|로우베드/ },
    { key:'trailer', label:'트레일러', re:/트레일러|추레라|평판\s*트레일러|컨테이너\s*트레일러|윙\s*트레일러/ },
    { key:'car-carrier', label:'카캐리어', re:/카\s*캐리어|차량\s*운반차|자동차\s*운반차|캐리어\s*트럭/ },
    { key:'cleaning', label:'청소차', re:/청소차|노면\s*청소차|진공\s*청소차|압축\s*진개차|진개차|쓰레기\s*수거차|재활용\s*수거차/ },
    { key:'water', label:'살수차', re:/살수차|물\s*뿌리는\s*차|제설차|염수\s*살포차/ },
    { key:'fire-ems', label:'소방·구급 특수차', re:/소방차|소방\s*특수차|구급차|응급\s*구조차|구조공작차|화학소방차/ },
    { key:'camper', label:'캠핑카', re:/캠핑카|캠퍼\s*밴|모터홈|카라반\s*견인차/ },
    { key:'food', label:'푸드트럭', re:/푸드\s*트럭|이동\s*음식차|밥차/ },
    { key:'mobile-repair', label:'이동정비차', re:/이동\s*정비차|이동\s*수리차|정비\s*트럭|이동\s*서비스차/ },
    { key:'tow-truck', label:'견인차', re:/(?:내\s*차|차량|차종|대상\s*차량|사고\s*차량|고장\s*차량)[^.!?]{0,12}견인차|견인차를\s*(?:견인|구난|실어|끌어)|렉카차(?:를|가)\s*(?:견인|구난|고장|사고)/ },
    { key:'crane', label:'크레인', re:/크레인차|이동식\s*크레인|차량\s*탑재형\s*크레인|크레인\s*차량/ },
    { key:'forklift', label:'지게차·지게차 운반', re:/지게차\s*(?:운반|실어|견인|구난|고장)?|포크리프트/ },
    { key:'multi-axle', label:'축차', re:/축차|다축\s*(?:차|트럭)|가변축\s*(?:차|트럭)/ },
    { key:'bulk', label:'벌크차', re:/벌크차|벌크\s*트럭|시멘트\s*벌크|분체\s*운반차/ },
    { key:'ladder', label:'사다리차', re:/사다리차|고가\s*사다리차|이삿짐\s*사다리/ },
    { key:'live-fish', label:'활어차', re:/활어차|활어\s*운반차|수산물\s*운반차/ },
    { key:'livestock', label:'가축운반차', re:/가축\s*운반차|축산차|가축차|동물\s*운반차/ },
    { key:'armroll', label:'암롤·후크리프트', re:/암롤\s*(?:차|트럭)?|후크\s*리프트|롤온\s*롤오프/ },
    { key:'special-general', label:'특장차', re:/특장차|특수용도형\s*화물차|특수용도\s*(?:차|트럭|화물차)|특장\s*(?:차|트럭)/ }
  ];
  function detectSpecialVehicle(text, opts) {
    var t = String(text || '');
    var vehicleContext = !!(opts && opts.vehicleContext) || /(견인|구난|요금|얼마|견적|톤|차량|차종|트럭|화물차|에서|까지|출발|도착|고장|사고|실어|끌어)/.test(t);
    var found = [];
    SPECIAL_VEHICLE_TYPES.forEach(function (v) {
      var m = t.match(v.re);
      if (!m) return;
      /* 스카이·덤프·믹서처럼 일상어로도 쓰이는 말은 차량 맥락이 있을 때만 특장으로 본다. */
      if (!vehicleContext && !/(차|트럭|탑차|트레일러|캐리어|캠핑카|푸드트럭)/.test(m[0])) return;
      found.push({ key: v.key, label: v.label, matched: m[0] });
    });
    /* 카고크레인을 일반 카고로, 냉장탑차를 일반 탑차로 중복 계산하지 않는다. */
    if (found.some(function (x) { return x.key === 'cargo-crane'; })) found = found.filter(function (x) { return x.key !== 'crane'; });
    if (found.some(function (x) { return x.key === 'reefer'; })) found = found.filter(function (x) { return x.key !== 'box'; });
    if (found.some(function (x) { return x.key === 'lowbed'; })) found = found.filter(function (x) { return x.key !== 'trailer'; });
    return { special: found.length > 0, type: found.length ? found[0].key : '', label: found.length ? found[0].label : '', types: found };
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function locationBasis(input) {
    input = input || {};
    var loc = input.location || {};
    var region = String(loc.region || loc.address || input.region || input.address || input.from || '').trim();
    var tz = String(loc.timeZone || loc.timezone || input.timeZone || input.timezone || '').trim();
    var lat = Number(loc.lat != null ? loc.lat : loc.latitude), lng = Number(loc.lng != null ? loc.lng : loc.longitude);
    var inKoreaCoords = isFinite(lat) && isFinite(lng) && lat >= 33 && lat <= 39.5 && lng >= 124 && lng <= 132;
    var koreanRegion = /(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충청|충북|충남|전라|전북|전남|경상|경북|경남|제주|수원|성남|용인|고양|화성|안산|안양|평택|의정부|시흥|파주|김포|광명|군포|하남|오산|이천|양주|구리|안성|포천|의왕|양평|여주|동두천|과천|가평|연천|청주|충주|제천|천안|공주|보령|아산|서산|논산|계룡|당진|매송|청북|전주|군산|익산|정읍|남원|김제|목포|여수|순천|나주|광양|포항|경주|김해|진주|양산|거제|통영|사천|밀양|창원|춘천|원주|강릉|동해|태백|속초|삼척|IC|톨게이트|휴게소)/.test(region);
    if (!tz && (inKoreaCoords || koreanRegion || input.originCurrent)) tz = 'Asia/Seoul';
    if (!tz) { try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Seoul'; } catch (e) { tz = 'Asia/Seoul'; } }
    return { region: region, timeZone: tz, isKorea: tz === 'Asia/Seoul' || inKoreaCoords || koreanRegion,
      source: loc.region || loc.address ? '현재 위치 지역' : (region ? '주소·지역 이름' : (input.originCurrent ? '현재 위치 시간대' : '기기 시간대')),
      hasLocation: !!(loc.region || loc.address || inKoreaCoords || input.originCurrent) };
  }
  function zonedParts(date, tz) {
    try {
      var parts = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hourCycle:'h23', weekday:'short' }).formatToParts(date);
      var o = {}; parts.forEach(function (x) { o[x.type] = x.value; });
      var dowMap = { Sun:0, Mon:1, Tue:2, Wed:3, Thu:4, Fri:5, Sat:6 };
      return { y:Number(o.year), m:Number(o.month), d:Number(o.day), h:Number(o.hour), min:Number(o.minute), dow:dowMap[o.weekday] };
    } catch (e) {
      return { y:date.getFullYear(), m:date.getMonth()+1, d:date.getDate(), h:date.getHours(), min:date.getMinutes(), dow:date.getDay() };
    }
  }
  function weatherState(input, text) {
    input = input || {};
    var w = input.weather;
    var raw = '';
    if (typeof w === 'string') raw = w;
    else if (w && typeof w === 'object') raw = String(w.kind || w.weather || w.condition || w.text || '');
    if (!raw && typeof window !== 'undefined') {
      try { var ov = window.__rekkiWeather || window.__rkWeather; raw = typeof ov === 'string' ? ov : String((ov && (ov.kind || ov.weather || ov.condition)) || ''); } catch (e) {}
    }
    var t = String(text || '');
    var explicitRain = /(비\s*(?:와|오|오는|내리|내리는)|우천|빗길|비\s*맞|호우|폭우|장마)/.test(t);
    var explicitSnow = /(눈\s*(?:와|오|오는|내리|내리는)|폭설|눈길|설경)/.test(t);
    var explicitClear = /(맑|비\s*(?:안|없)|눈\s*(?:안|없)|건조)/.test(t);
    if (explicitRain) return { known:true, rain:true, snow:false, basis:'말씀하신 우천' };
    if (explicitSnow) return { known:true, rain:false, snow:true, basis:'말씀하신 눈' };
    if (explicitClear) return { known:true, rain:false, snow:false, basis:'말씀하신 맑음' };
    if (/rain|shower|storm|thunder|비|우천|호우/.test(raw)) return { known:true, rain:true, snow:false, basis:'현재 위치 날씨' };
    if (/snow|눈|폭설/.test(raw)) return { known:true, rain:false, snow:true, basis:'현재 위치 날씨' };
    if (/clear|partly|cloudy|fog|wind|맑|흐림|안개/.test(raw)) return { known:true, rain:false, snow:false, basis:'현재 위치 날씨' };
    return { known:false, rain:false, snow:false, basis:'날씨 확인 필요' };
  }
  /* 할증 자동판단: 위치의 시간대·지역, 현재 시각/날짜, 날씨, 특장차 여부를 항목별로 나눈다.
     위치 좌표는 판단에만 쓰고 저장하지 않는다. 토요일은 기존 표준 기준대로 휴일 할증으로
     단정하지 않고 주말 확인 항목으로 남긴다(일요일·법정공휴일은 휴일 30%). */
  function autoSurcharge(input) {
    input = input || {};
    var text = String(input.text || '');
    var loc = locationBasis(input);
    var at = input.at || input.date || input.now || null;
    var date = at instanceof Date ? at : (at ? new Date(at) : new Date());
    if (!isFinite(date.getTime())) date = new Date();
    var z = zonedParts(date, loc.timeZone);
    var ds = z.y + '-' + pad2(z.m) + '-' + pad2(z.d);
    var f0 = input.f || {};
    var explicitNight = /야간|심야|밤\s*(?:작업|견인|출동|시간)/.test(text) ? true : (/주간|낮\s*(?:작업|견인|출동|시간)/.test(text) ? false : null);
    var explicitHoliday = /휴일|공휴일|일요일/.test(text) ? true : (/평일/.test(text) ? false : null);
    var night = f0.night != null ? !!f0.night : (explicitNight != null ? explicitNight : (z.h >= 20 || z.h < 6));
    var holidayName = loc.isKorea ? (KR_HOLIDAYS[ds] || (z.dow === 0 ? '일요일' : '')) : '';
    var holiday = f0.holiday != null ? !!f0.holiday : (explicitHoliday != null ? explicitHoliday : !!holidayName);
    var weekend = z.dow === 0 || z.dow === 6;
    var wx = weatherState(input, text);
    var rain = f0.rain != null ? !!f0.rain : wx.rain;
    var snow = f0.snow != null ? !!f0.snow : wx.snow;
    var specialInfo = detectSpecialVehicle(text || input.vehicle || input.carType || '', { vehicleContext: true });
    var special = f0.special != null ? !!f0.special : specialInfo.special;
    var items = [];
    if (night) items.push({ k:'night', label:'야간', pct:SURCHARGE_RATES.night, basis:loc.source + ' ' + loc.timeZone + ' ' + pad2(z.h) + ':' + pad2(z.min) });
    if (holiday) items.push({ k:'holiday', label:'휴일', pct:SURCHARGE_RATES.holiday, basis:(holidayName || '휴일') + ' · ' + ds });
    if (rain) items.push({ k:'rain', label:'우천', pct:SURCHARGE_RATES.rain, basis:wx.basis });
    if (snow) items.push({ k:'snow', label:'눈', pct:SURCHARGE_RATES.snow, basis:wx.basis });
    if (f0.highway) items.push({ k:'highway', label:'고속도로 본선', pct:SURCHARGE_RATES.highway, basis:'고속도로 본선 작업' });
    if (special) items.push({ k:'special', label:'특장차' + (specialInfo.label ? '(' + specialInfo.label + ')' : ''), pct:SURCHARGE_RATES.special, basis:'특장 차량 자동분리' });
    var pct = items.reduce(function (a, x) { return a + x.pct; }, 0);
    return {
      basis: STANDARD_BASIS, standardBasis: STANDARD_BASIS,
      f: { night:night, holiday:holiday, rain:rain, snow:snow, highway:!!f0.highway, special:special },
      items: items, pct: pct, weekend: weekend, saturday: z.dow === 6,
      holidayName: holidayName, date: ds, time: pad2(z.h) + ':' + pad2(z.min), dow: z.dow,
      location: { region: loc.region, timeZone: loc.timeZone, source: loc.source, hasLocation: loc.hasLocation, stored: false },
      weather: wx, needsWeatherQuestion: !wx.known && f0.rain == null && f0.snow == null,
      weatherQuestion: (!wx.known && f0.rain == null && f0.snow == null) ? '지금 현장에 비나 눈이 오고 있나요?' : '',
      specialVehicle: specialInfo,
      note: '할증은 시간·날짜·날씨·특장차 여부를 항목별로 자동 적용합니다. 위치 개인정보는 동의 없이 저장하지 않습니다.'
    };
  }

  /* 작업 종류 */
  function isCallWork(w) { return /긴출|배터리|충전|잠금|시동|서비스|에어/.test(String(w || '')); }
  function isTireWork(w) { return /타이어|펑크/.test(String(w || '')); }

  /* ──────────────────────────────────────────────────────────────────────────
     3. 계산 — 견적 · 라이드 청구 · 회원 정산 · 매출
     p = { company, work, tons, sec, km, empty, load, toll, etc, unload, unloadPlace,
           undercar, undercarName, crane, craneUnit, winch, assist, towingbar, rearAssist, debris,
           f:{night,holiday,rain,snow,highway,special,over12,rearRisk}, memberRate }
     v788 — unload = 경유지(캠프) 적재물 하차 시간(시간 단위, 30분이면 0.5) · unloadPlace = 캠프 이름
     v791c — 실전 품목: 하체작업(건) · 크레인(대) · 윈치 · 작업보조 · 특수장비 · 잔해물 · 12톤이상 · 후방견인 위험
     ────────────────────────────────────────────────────────────────────────── */
  function surParts(f, over12) {
    var out = [];
    if (f.night) out.push('야간 30%');
    if (f.holiday) out.push('휴일 30%');
    if (f.rain) out.push('우천 30%');
    if (f.snow) out.push('눈 30%');
    if (f.highway) out.push('고속도로 10%');
    if (f.special) out.push('특장차 30%');
    if (over12) out.push('12톤이상 30%');
    return out;
  }

  function surchargeLines(base, f, over12, pctUse, pctRaw, autoSur, roundFn) {
    var items = (autoSur && autoSur.items && autoSur.items.length) ? autoSur.items.slice() : [];
    if (!items.length) {
      if (f.night) items.push({ k:'night', label:'야간', pct:30 });
      if (f.holiday) items.push({ k:'holiday', label:'휴일', pct:30 });
      if (f.rain) items.push({ k:'rain', label:'우천', pct:30 });
      if (f.snow) items.push({ k:'snow', label:'눈', pct:30 });
      if (f.highway) items.push({ k:'highway', label:'고속도로 본선', pct:10 });
      if (f.special) items.push({ k:'special', label:'특장차', pct:30 });
    }
    if (over12 && !items.some(function (x) { return x.k === 'over12'; })) items.push({ k:'over12', label:'12톤이상', pct:30 });
    var total = roundFn(base * pctUse / 100);
    var used = 0;
    var lines = items.map(function (it, idx) {
      var share = pctRaw > 0 ? (it.pct / pctRaw) : 0;
      var v = idx === items.length - 1 ? (total - used) : roundFn(total * share);
      used += v;
      return { k:'할증 · ' + it.label, s:it.pct + '%', q:1, u:v, v:v,
        note:(it.basis || '') + (pctRaw > pctUse ? (' · 합산 상한 ' + pctUse + '% 적용') : '') };
    });
    return { lines: lines, total: total, items: items };
  }
  function calcPlan(p) {
    p = p || {};
    var role = roleNow();
    /* 손님 모드 — 계약단가를 보여 주지 않고 국토부 표준요금으로만 계산한다 */
    if (role.role === 'guest') p.company = 'std';
    var co = companyOf(p.company);
    var f = Object.assign({}, p.f || {});
    var autoSur = null;
    if (p.autoSurcharge || p.at || p.date || p.now || p.weather || p.location || p.region || p.address) {
      autoSur = autoSurcharge({ text: p.text || p.vehicle || p.carType || '', f: f, at: p.at || p.date || p.now,
        weather: p.weather, location: p.location, region: p.region, address: p.address, from: p.from,
        originCurrent: p.originCurrent, timeZone: p.timeZone });
      Object.keys(autoSur.f).forEach(function (k) { if (f[k] == null) f[k] = autoSur.f[k]; });
      if (autoSur.specialVehicle.special) f.special = true;
    } else {
      var _sv = detectSpecialVehicle(p.text || p.vehicle || p.carType || '', { vehicleContext: true });
      if (_sv.special && f.special == null) f.special = true;
      autoSur = { basis: STANDARD_BASIS, standardBasis: STANDARD_BASIS, items: [], pct: 0, specialVehicle: _sv, needsWeatherQuestion: false, weatherQuestion: '' };
    }
    var work = p.work || '견인';
    var km = num(p.km), empty = num(p.empty), load = num(p.load), toll = num(p.toll), etc = num(p.etc);
    /* v788 — 적재물 수습·캠프 하차는 시간당 단가 × 시간. 0.5시간(30분)도 받는다 */
    var unload = Math.max(0, num(p.unload));
    var unloadPlace = String(p.unloadPlace || '캠프').trim() || '캠프';
    var unloadRate = num(co.unloadPerHour, 0);
    var unloadAmt = (unload > 0 && unloadRate > 0) ? Math.round(unload * unloadRate) : 0;
    var isStd = co.kind === 'standard';
    /* v791c — 실전 견적서 추가 품목 */
    var _it = co.items || {};
    var undercar = Math.max(0, num(p.undercar));
    var undercarName = String(p.undercarName || '단도리').trim() || '단도리';
    var crane = Math.max(0, num(p.crane));
    var craneUnit = num(p.craneUnit, 0) || num(_it.crane, 804800);
    var winch = Math.max(0, num(p.winch));
    var winchUnit = num(p.winchUnit, 0) || num(_it.winch, 321900);
    var assist = Math.max(0, num(p.assist));
    var towingbar = Math.max(0, num(p.towingbar));
    var rearAssist = Math.max(0, num(p.rearAssist));
    var debris = Math.max(0, num(p.debris));
    var over12 = !!(f.over12 || f.over12ton || p.over12 || (num(p.gross) >= 12 && num(p.tons) > 0 && num(p.tons) < 12));
    var rearRisk = !!(f.rearRisk || p.rearRisk);
    var sec = String(p.sec || '') || (isStd ? stdSecOfTons(p.tons) : conSecOfTons(p.tons)) || '5';
    /* v791c — 차량이 5톤이어도 적재물 포함 12톤 이상이면 5구간 기본견인 + 12톤이상 할증 30% */
    if (!isStd && over12 && num(sec) < 5) sec = '5';
    var free = num(co.freeKm, 10);
    var lines = [], raw = 0, i;
    var pct = 0;
    if (f.night) pct += 30;
    if (f.holiday) pct += 30;
    if (f.rain) pct += 30;
    if (f.snow) pct += 30;
    if (f.highway) pct += 10;
    if (f.special) pct += 30;
    if (!isStd && over12) pct += num(_it.over12Pct, 30) || 30;
    var isCall = isCallWork(work), isTire = isTireWork(work);
    var cap = num(co.surMax, 60);
    var pctUse = pct;
    if (!isCall && !isTire && cap > 0 && pctUse > cap) pctUse = cap;

    /* ── 표준(일반 고객): 국토부 표준요금 그대로 ── */
    if (isStd) {
      if (isCall) {
        var cs = stdFee(sec, Math.max(km, 0));
        lines.push({ k: '긴출 ' + sec + '구간 표준', v: round100(cs) });
        raw += round100(cs);
      } else if (isTire) {
        var ts = round100(stdFee(sec, Math.max(km, 0)));
        lines.push({ k: '타이어 ' + sec + '구간 표준', v: ts });
        raw += ts;
      } else {
        var b = round100(stdFee(sec, Math.max(km, 0)));
        lines.push({ k: sec + '구간 표준(' + Math.max(km, 0) + 'km)', v: b });
        raw += b;
        if (empty > free) {
          var ekm = empty - free, ef = round100(stdFee(sec, empty) - stdFee(sec, free));
          lines.push({ k: '출동 ' + ekm + 'km', v: ef });
          raw += ef;
        }
        if (load > 0) lines.push({ k: '적재 ' + load + '톤', v: 0, note: '표준표 0원·현장 협의' });
      }
      if (pctUse > 0) {
        var _sl = surchargeLines(raw, f, false, pctUse, pct, autoSur, round100);
        _sl.lines.forEach(function (l) { lines.push(l); });
        raw += _sl.total;
      }
      /* v788 — 캠프 적재물 하차는 국토부 표준요금표에 없는 현장 작업비 — 표준요금에는 할증을 붙이지 않는다 */
      if (unloadAmt) { lines.push({ k: unloadPlace + ' 적재물 하차 ' + unload + '시간', v: unloadAmt, note: '표준요금 외 현장 작업비' }); raw += unloadAmt; }
      /* 크레인 투입대수는 표준요금계산서·구난동의서 장비 항목에 그대로 적용한다.
         국토부 표준요금표에 크레인 대당 단가가 없어 숫자를 지어내지 않고 현장 확인 후 확정으로 남긴다. */
      if (crane > 0) lines.push({ k: '구난장비,크레인', s: crane + '대', q: crane, u: 0, v: 0, note: '투입대수 적용 · 장비 단가는 현장 확인 후 확정' });
      if (winch > 0) lines.push({ k: '구난장비,윈치', s: winch + '대', q: winch, u: 0, v: 0, note: '투입대수 적용 · 장비 단가는 현장 확인 후 확정' });
      if (toll) { raw += toll; lines.push({ k: '실비(통행료)', v: toll }); }
      if (etc) { raw += etc; lines.push({ k: '기타 추가', v: etc }); }
      var sSupply = round100(raw);
      return {
        ver: VER, company: co, companyId: co.id, mode: 'standard', sec: sec, work: work,
        km: km, empty: empty, load: load, pct: pctUse,
        unload: unload, unloadPlace: unloadPlace, unloadAmt: unloadAmt,
        crane: crane, craneUnit: craneUnit, winch: winch, winchUnit: winchUnit,
        est: { supply: sSupply, vat: Math.round(sSupply * num(co.vat, 10) / 100), total: sSupply + Math.round(sSupply * num(co.vat, 10) / 100), lines: lines },
        ride: { supply: sSupply, vat: Math.round(sSupply * num(co.vat, 10) / 100), total: sSupply + Math.round(sSupply * num(co.vat, 10) / 100), off: 0, lines: deep(lines) },
        payout: { amount: 0, raw: 0, lines: [], note: '일반 고객 — 회원 정산 없음' },
        sales: { tax: 0, net: Math.round(sSupply * 0.95), note: '종소세 5% 공제 후' },
        warn: '', surcharge: autoSur, standardBasis: STANDARD_BASIS, specialVehicle: autoSur.specialVehicle
      };
    }

    /* ── 업체 계약 단가 ── */
    var csec = (co.sec && (co.sec[sec] || co.sec[String(sec)])) || { base: 0, km: 0 };
    if (isCall || isTire) {
      var cb = num(isCall ? co.callBase : (co.tireBase || co.callBase), 0);
      lines.push({ k: (isCall ? '긴출' : '타이어') + ' 기본', v: cb });
      raw += cb;
      if (pctUse > 0) { var _cl = surchargeLines(raw, f, false, pctUse, pct, autoSur, Math.round); _cl.lines.forEach(function (l) { lines.push(l); }); raw += _cl.total; }
      if (km > 0) { var ck = Math.round(km * num(csec.km, 0)); if (ck) { lines.push({ k: '이동 ' + km + 'km', v: ck }); raw += ck; } }
    } else {
      /* v791c — 품목 줄은 실제 현장 작업 흐름 순서(사장님 확정: 견인 후 하체작업 → 구난장비):
         출동거리 → 기본견인 → 하체작업 → 추가견인 → 적재물 → (캠프 하차) → 구난장비,크레인 → 할증 */
      var kmBase = num(csec.base, 0);
      if (empty > free && num(co.emptyKm, 0)) {
        var ek = empty - free, ev = Math.round(ek * num(co.emptyKm, 0));
        lines.push({ k: '출동거리', s: Math.round(empty) + 'km', q: ek, u: num(co.emptyKm, 0), v: ev }); raw += ev;
      }
      lines.push({ k: '기본견인', s: sec + '구간', q: 1, u: kmBase, v: kmBase });
      raw += kmBase;
      if (undercar > 0) {
        var ucv = num(_it.undercar, 104000), uca = Math.round(undercar * ucv);
        lines.push({ k: '하체작업', s: undercarName, q: undercar, u: ucv, v: uca }); raw += uca;
      }
      if (km > free) {
        var xk = km - free, xv = Math.round(xk * num(csec.km, 0));
        lines.push({ k: '추가견인', s: xk + 'km', q: xk, u: num(csec.km, 0), v: xv }); raw += xv;
      }
      if (load > 0 && num(co.loadTon, 0)) {
        var lv = Math.round(load * num(co.loadTon, 0));
        lines.push({ k: '적재물', s: load + 'T', q: load, u: num(co.loadTon, 0), v: lv }); raw += lv;
      }
      /* v788 — 경유지(캠프) 적재물 하차 — 할증 대상 소계에 포함한다(사장님 확정: 하차 1시간 50,000) */
      if (unloadAmt) {
        lines.push({ k: unloadPlace + ' 적재물하차', s: 'h', q: unload, u: unloadRate, v: unloadAmt }); raw += unloadAmt;
      }
      if (crane > 0) {
        var cra = Math.round(crane * craneUnit);
        lines.push({ k: '구난장비,크레인', s: (sec + '구간'), q: crane, u: craneUnit, v: cra }); raw += cra;
      }
      if (winch > 0) {
        var wna = Math.round(winch * winchUnit);
        lines.push({ k: '구난장비,윈치', s: '', q: winch, u: winchUnit, v: wna }); raw += wna;
      }
      if (assist > 0) {
        var asv = num(_it.assist, 150000), asa = Math.round(assist * asv);
        lines.push({ k: '작업보조', s: '기능인력', q: assist, u: asv, v: asa }); raw += asa;
      }
      if (towingbar > 0) {
        var tbv = num(_it.towingbar, 400000), tba = Math.round(towingbar * tbv);
        lines.push({ k: '특수장비(TOWINGBAR)', s: '제작품', q: towingbar, u: tbv, v: tba }); raw += tba;
      }
      if (rearAssist > 0) {
        var rav = num(_it.rearAssist, 288500), raa = Math.round(rearAssist * rav);
        lines.push({ k: '후방캄보이,잔해물운송', s: '앞축액슬/어셈블리', q: rearAssist, u: rav, v: raa }); raw += raa;
      }
      if (debris > 0) {
        var dbv = num(_it.debris, 374400), dba = Math.round(debris * dbv);
        lines.push({ k: '사고차량잔해물', s: '상,하차', q: debris, u: dbv, v: dba }); raw += dba;
      }
      if (rearRisk) {
        var rrb = num(p.rearRiskBase, 0) || (kmBase + (km > free ? Math.round((km - free) * num(csec.km, 0)) : 0));
        var rrv = Math.round(rrb * num(_it.rearRiskPct, 100) / 100);
        lines.push({ k: '위험할증(후방견인)', s: '100%', q: 1, u: rrv, v: rrv }); raw += rrv;
      }
      if (pctUse > 0) {
        var _ml = surchargeLines(raw, f, over12, pctUse, pct, autoSur, Math.round);
        _ml.lines.forEach(function (l) { lines.push(l); });
        raw += _ml.total;
      }
    }
    if (toll) { raw += toll; lines.push({ k: '실비(통행료)', v: toll }); }
    if (etc) { raw += etc; lines.push({ k: '기타 추가', v: etc }); }
    /* v791c — 계약 견적 공급가액은 실제 견적서처럼 원 단위 그대로 쓴다(2,000,480).
       국토부 표준요금(위 isStd)만 100원 단위 4사5입(round100)을 유지한다. */
    var estSupply = Math.round(raw);
    var off = num(co.supplyOff, 0);
    var charge = off > 0 ? roundTo(estSupply * (1 - off / 100), num(co.roundWon, 10000)) : round100(estSupply);
    var vatRate = num(co.vat, 10);

    /* 회원 정산 */
    var m = co.member || {};
    var mrate = num(p.memberRate, num(m.rate, 100)) || 100;
    var praw = 0, pl = [];
    if (isCall) {
      praw += num(m.callBase, 0); pl.push({ k: '긴출 기본', v: num(m.callBase, 0) });
      if ((f.night || f.holiday) && num(m.surCall, 0)) { praw += num(m.surCall, 0); pl.push({ k: '야간·휴일', v: num(m.surCall, 0) }); }
    } else if (isTire) {
      praw += num(m.tireBase, 0); pl.push({ k: '타이어', v: num(m.tireBase, 0) });
      if ((f.night || f.holiday) && num(m.surCall, 0)) { praw += num(m.surCall, 0); pl.push({ k: '야간·휴일', v: num(m.surCall, 0) }); }
    } else {
      var msec = (m.sec && m.sec[sec]) || { base: 0, km: 0 };
      praw += num(msec.base, 0); pl.push({ k: sec + '구간 기본', v: num(msec.base, 0) });
      if (km > num(m.freeKm, 10)) { var mk = km - num(m.freeKm, 10), mv = mk * num(msec.km, 0); praw += mv; pl.push({ k: '견인 ' + mk + 'km', v: mv }); }
      if (empty > num(m.freeKm, 10) && num(m.emptyKm, 0)) { var me = empty - num(m.freeKm, 10), mev = me * num(m.emptyKm, 0); praw += mev; pl.push({ k: '출동 ' + me + 'km', v: mev }); }
      if (load > 0 && num(m.loadTon, 0)) { var ml = load * num(m.loadTon, 0); praw += ml; pl.push({ k: '적재 ' + load + '톤', v: ml }); }
      /* v788 — 하차비는 회원 정산 단가에 값이 있을 때만 더한다(기본 0 = 예전 정산 금액 그대로) */
      if (unload > 0 && num(m.unloadPerHour, 0)) { var mu = Math.round(unload * num(m.unloadPerHour, 0)); praw += mu; pl.push({ k: unloadPlace + ' 적재물 하차 ' + unload + '시간', v: mu }); }
      /* v791c — 구난장비 크레인 회원 정산(5구간 1대 600,000). 하체작업·작업보조는 회원 정산 제외 */
      if (crane > 0 && num(m.crane, 0)) { var mcr = Math.round(crane * num(m.crane, 0)); praw += mcr; pl.push({ k: '구난장비,크레인', v: mcr }); }
      if ((f.night || f.holiday || f.rain || f.snow) && num(m.surTow, 0)) { praw += num(m.surTow, 0); pl.push({ k: '야간·휴일·비·눈', v: num(m.surTow, 0) }); }
    }
    var payout = roundTo(praw * mrate / 100, num(co.roundWon, 10000) || 10000);
    var tax = Math.round(charge * 0.05);
    var net = charge - tax - payout;
    var warn = '';
    if (payout > charge) warn = '회원지급(' + won(payout) + '원)이 청구(' + won(charge) + '원)보다 큽니다 — 단가나 청구액을 확인하세요.';
    return {
      ver: VER, company: co, companyId: co.id, mode: 'contract', sec: sec, work: work,
      km: km, empty: empty, load: load, pct: pctUse, pctRaw: pct,
      unload: unload, unloadPlace: unloadPlace, unloadAmt: unloadAmt,
      undercar: undercar, undercarName: undercarName, crane: crane, craneUnit: craneUnit, winch: winch,
      assist: assist, towingbar: towingbar, rearAssist: rearAssist, debris: debris, over12: over12, rearRisk: rearRisk,
      est: { supply: estSupply, vat: Math.round(estSupply * vatRate / 100), total: estSupply + Math.round(estSupply * vatRate / 100), lines: lines },
      ride: { supply: charge, vat: Math.round(charge * vatRate / 100), total: charge + Math.round(charge * vatRate / 100), off: off, lines: deep(lines) },
      payout: { amount: payout, raw: roundTo(praw, 1), lines: pl, rate: mrate },
      sales: { tax: tax, net: net, note: '청구 − 종소세 5% − 회원지급' },
      warn: warn, surcharge: autoSur, standardBasis: STANDARD_BASIS, specialVehicle: autoSur.specialVehicle
    };
  }

  /* 4984 작성 폼(invCalc)이 그대로 쓰는 모양으로 돌려준다 — 한 계산기만 남긴다 */
  function calcEntry(e) {
    e = e || {};
    var plan = calcPlan({
      company: e.company || (loadDoc().active),
      work: e.work, tons: e.tons, sec: e.sec, km: e.km, empty: e.empty, load: e.load,
      unload: e.unload, unloadPlace: e.unloadPlace,
      undercar: e.undercar, undercarName: e.undercarName, crane: e.crane, craneUnit: e.craneUnit,
      winch: e.winch, assist: e.assist, towingbar: e.towingbar, rearAssist: e.rearAssist,
      debris: e.debris, rearRisk: e.rearRisk, over12: e.over12, gross: e.gross, text: e.text, vehicle: e.vehicle, carType: e.carType, autoSurcharge: e.autoSurcharge, at: e.at, date: e.date, weather: e.weather, location: e.location, region: e.region, address: e.address, from: e.from, originCurrent: e.originCurrent, timeZone: e.timeZone,
      toll: e.toll, etc: e.etc, memberRate: e.memberRate, f: e.f || {}
    });
    var supply = plan.ride.supply;
    var ov = num(e.supplyOver, 0);
    var manual = ov > 0;
    if (manual) supply = ov;
    var vat = Math.round(supply * num(plan.company.vat, 10) / 100);
    var _rideAmt = manual ? roundTo(supply * (1 - plan.ride.off / 100), num(plan.company.roundWon, 10000) || 10000) : plan.ride.supply;
    var _taxAmt = Math.round(_rideAmt * 0.05);
    return {
      sec: plan.sec,
      pLines: plan.payout.lines.length ? plan.payout.lines : [{ k: plan.payout.note || '해당 없음', v: 0 }],
      qLines: plan.ride.lines,
      payoutRaw: plan.payout.raw,
      payout: plan.payout.amount,
      supplyAuto: plan.ride.supply,
      supply: supply,
      supplyManual: manual,
      vat: vat,
      total: supply + vat,
      ride: _rideAmt,
      tax: _taxAmt,
      /* v791c — 회사 몫(매출) = 라이드 청구 − 종소세 5% − 회원 지급 (전에는 0으로 비워 두었다) */
      net: _rideAmt - _taxAmt - plan.payout.amount,
      company: plan.company.name,
      companyId: plan.company.id,
      unload: plan.unload, unloadPlace: plan.unloadPlace, unloadAmt: plan.unloadAmt,
      undercar: plan.undercar, undercarName: plan.undercarName, crane: plan.crane, craneUnit: plan.craneUnit,
      winch: plan.winch, assist: plan.assist, towingbar: plan.towingbar, rearAssist: plan.rearAssist,
      debris: plan.debris, over12: plan.over12, rearRisk: plan.rearRisk,
      est: plan.est,
      warn: plan.warn,
      plan: plan
    };
  }

  /* ──────────────────────────────────────────────────────────────────────────
     4. 말로 정리 (레키 답변)
     ────────────────────────────────────────────────────────────────────────── */
  function fmtPlan(plan, p) {
    p = p || {};
    var L = [];
    var head = (plan.company.name || '') + ' 단가 · ' + plan.sec + '구간 · ' + (plan.work || '견인');
    L.push(head + (p.member ? (' · ' + p.member) : '') + ' 정리했어요.');
    var cond = [];
    if (plan.km) cond.push('견인 ' + plan.km + 'km');
    if (plan.empty) cond.push('출동 ' + plan.empty + 'km');
    if (plan.load) cond.push('적재 ' + plan.load + '톤');
    if (plan.unload) cond.push(plan.unloadPlace + ' 하차 ' + plan.unload + '시간');
    if (plan.pct) cond.push('할증 ' + plan.pct + '%');
    if (plan.surcharge && plan.surcharge.items && plan.surcharge.items.length) cond.push(plan.surcharge.items.map(function (x) { return x.label + ' ' + x.pct + '%'; }).join(' + '));
    if (cond.length) L.push('조건 — ' + cond.join(' · '));
    if (plan.mode === 'standard') {
      L.push(STANDARD_BASIS + '으로 견적 ' + won(plan.est.supply) + '원(부가세 별도, 합계 ' + won(plan.est.total) + '원)입니다.');
      L.push('법정 표준요금이라 업체 공제 없이 그대로 안내합니다. 할증은 시간·날짜·날씨·특장차 여부를 항목별로 자동 적용했어요.');
    } else {
      var _ord = [];
      for (var _oi = 0; _oi < (plan.est.lines || []).length; _oi++) {
        var _ln = plan.est.lines[_oi];
        _ord.push(_ln.k + (_ln.s ? ('(' + _ln.s + ')') : ''));
      }
      if (_ord.length) L.push('품목 순서 — ' + _ord.join(' → ') + '.');
      L.push('견적 합계 ' + won(plan.est.supply) + '원(부가세 별도).');
      L.push('라이드 청구 ' + won(plan.ride.supply) + '원 — 공급가에서 ' + plan.ride.off + '% 공제 후 만 원 단위로 반올림한 금액입니다.');
      L.push('회원 정산 ' + won(plan.payout.amount) + '원 · 매출 ' + won(plan.sales.net) + '원(종소세 5% ' + won(plan.sales.tax) + '원 뺀 값)입니다.');
      if (plan.warn) L.push('⚠ ' + plan.warn);
    }
    if (p.member) L.push('4984 관리자 [라이드청구] 작성 화면에 이 내용을 채워 두었습니다.');
    else L.push('계산서나 견적서로 바로 만들어 드릴까요? "계산서 만들어줘"라고 하시면 방금 금액 그대로 채워서 띄우겠습니다.');
    return L.join(' ');
  }

  /* ──────────────────────────────────────────────────────────────────────────
     5. 4984 [라이드청구] 작성 화면 채우기
     ────────────────────────────────────────────────────────────────────────── */
  function plateOfMemberRaw() { return ''; }
  function fillEntry(p) {
    p = p || {};
    var plan = calcPlan(p);
    var d = new Date();
    var mm = ('0' + (d.getMonth() + 1)).slice(-2), dd = ('0' + d.getDate()).slice(-2);
    var hh = ('0' + d.getHours()).slice(-2), mi = ('0' + d.getMinutes()).slice(-2);
    var draft = {
      plate: String(p.plate || plateOfMember(p.member) || '').replace(/\s/g, ''),
      date: p.date || (d.getFullYear() + '-' + mm + '-' + dd),
      time: p.time || (hh + ':' + mi),
      from: p.from || '', to: p.to || '',
      work: plan.work || '견인',
      tons: p.tons == null ? '' : String(p.tons),
      sec: plan.sec || '',
      km: p.km == null ? '' : String(p.km),
      empty: p.empty == null ? '' : String(p.empty),
      load: p.load == null ? '' : String(p.load),
      unload: p.unload == null ? '' : String(p.unload),      /* v788 — 캠프 하차 시간 */
      unloadPlace: p.unloadPlace || '',                     /* v788 — 경유지 이름(예: 봉동캠프) */
      /* v791c — 실전 품목: 하체작업·크레인·윈치·작업보조·특수장비·잔해물 */
      undercar: p.undercar == null ? '' : String(p.undercar),
      undercarName: p.undercarName || '',
      crane: p.crane == null ? '' : String(p.crane),
      craneUnit: p.craneUnit || '',
      winch: p.winch == null ? '' : String(p.winch),
      assist: p.assist == null ? '' : String(p.assist),
      towingbar: p.towingbar == null ? '' : String(p.towingbar),
      rearAssist: p.rearAssist == null ? '' : String(p.rearAssist),
      debris: p.debris == null ? '' : String(p.debris),
      toll: p.toll == null ? '' : String(p.toll),
      etc: p.etc == null ? '' : String(p.etc),
      member: p.member || '',
      supplyOver: '',
      memo: p.memo || '',
      estNo: '',
      f: p.f || {},
      photo: '',
      memberRate: num(p.memberRate, 100) || 100
    };
    var ok = false;
    try {
      if (window.rkInv && typeof window.rkInv.fill === 'function') { window.rkInv.fill(draft); ok = true; }
      else writeLS('rk_rate_draft_v787', draft);
    } catch (e) { writeLS('rk_rate_draft_v787', draft); }
    pushEvent('invoice_fill', {
      company: plan.companyId, work: plan.work, sec: plan.sec,
      km: plan.km, empty: plan.empty, load: plan.load, unload: plan.unload, pct: plan.pct,
      est: plan.est.supply, ride: plan.ride.supply, payout: plan.payout.amount, net: plan.sales.net
    });
    return { ok: ok, draft: draft, plan: plan };
  }

  /* ──────────────────────────────────────────────────────────────────────────
     6. 라이드 ERP 1~3단계 안내 (제출은 절대 하지 않는다 — 링크만 연다)
     ────────────────────────────────────────────────────────────────────────── */
  function erpText(plan, p) {
    p = p || {};
    var L = [];
    L.push('라이드 ERP 등록 순서입니다.');
    L.push('1단계 「현장 도착」 — 차량 전면 번호판 사진 한 장.' + (p.plate ? (' (' + p.plate + ')') : ''));
    L.push('2단계 「작업 완료」 — 현장 사진 전부(견적서 빼고)와 특이사항.');
    L.push('3단계 「청구」 — 견적서 1장, 협의 금액 ' + (plan ? won(plan.ride.supply) + '원' : '—')
      + ', 사유 「계약 ' + (plan ? plan.ride.off : 10) + '% 공제 후 만 원 단위 반올림」.');
    L.push('등록 사진은 계기판 4장이 전부 필수입니다 — ① 출동 시작 0km ② 현장 도착 ③ 경유·견인 ④ 입고 도착. 하나라도 비면 등록이 막힙니다.');
    L.push('출동 문자에 붙은 ERP 링크를 열어 1단계부터 차례로 올리시면 됩니다. 제가 대신 제출하지는 않습니다.');
    return L.join(' ');
  }
  function erpGuideHtml(plan, p) {
    p = p || {};
    var link = String(p.link || '');
    var amt = plan ? won(plan.ride.supply) : '';
    var reason = '계약 ' + (plan ? plan.ride.off : 10) + '% 공제 후 만 원 단위 반올림';
    var h = '<div class="rk78-wrap">'
      + '<div class="rk78-h"><b>🚛 라이드 ERP 등록 1~3단계</b><span>제출은 사장님이 직접 — 앱은 안내와 금액만</span></div>'
      + '<ol class="rk78-steps">'
      + '<li><b>1단계 현장 도착</b> — 차량 <b>전면 번호판</b> 사진 1장' + (p.plate ? ' · ' + esc(p.plate) : '') + '</li>'
      + '<li><b>2단계 작업 완료</b> — <b>현장 사진 전부</b>(견적서 제외) + 특이사항' + (plan ? ' · ' + esc(plan.work) + ' ' + esc(plan.sec) + '구간' : '') + '</li>'
      + '<li><b>3단계 청구</b> — <b>견적서 1장</b> · 협의 금액 <b class="rk78-amt">' + esc(amt ? amt + '원' : '—') + '</b> · 사유 <b>' + esc(reason) + '</b></li>'
      + '</ol>'
      + '<div class="rk78-photos"><b>계기판 사진 4장 — 전부 필수</b>'
      + '<span>① 출동 시작 <b>0km</b> · ② <b>현장 도착</b> · ③ <b>경유·견인</b> · ④ <b>입고 도착</b> — 하나라도 비면 등록이 막힙니다.</span></div>'
      + '<div class="rk78-row">'
      + '<input id="rk78-link" type="url" inputmode="url" placeholder="출동 문자에 온 ERP 링크(https://dev.ridewithu.com/...)를 붙여넣기" value="' + esc(link) + '">'
      + '<button type="button" class="rk78-btn go" onclick="rkRateErpOpen()">링크 열기</button>'
      + '</div>'
      + '<div class="rk78-row2">'
      + '<button type="button" class="rk78-btn" onclick="rkRateErpCopy()">협의 금액·사유 복사</button>'
      + '<button type="button" class="rk78-btn ghost" onclick="rkRateFillFromLast()">관리자 작성 화면에 채우기</button>'
      + '</div>'
      + '<div class="rk78-note">이 앱은 ERP로 아무것도 보내지 않습니다. 링크를 열어 사장님이 직접 확인·제출합니다.</div>'
      + '</div>';
    return h;
  }
  var LAST = null;   /* 마지막 계산 결과 — 버튼들이 다시 쓴다 */

  /* ──────────────────────────────────────────────────────────────────────────
     7. 결재 완료 관리 (선결재 ↔ 미결제) — 장부·서버·미니앱 동기화
     ────────────────────────────────────────────────────────────────────────── */
  function allEntries() {
    try { if (window.rkInv && typeof window.rkInv.all === 'function') return window.rkInv.all() || []; } catch (e) {}
    var a = readLS(LS_ENT, []);
    return (a instanceof Array) ? a : [];
  }
  function paySummary(member) {
    var a = allEntries(), s = { n: 0, paid: 0, paidAmt: 0, unpaid: 0, unpaidAmt: 0, member: member || '', rows: [] };
    for (var i = 0; i < a.length; i++) {
      var e = a[i] || {};
      if (member && String(e.member || '') !== member) continue;
      s.n++;
      if (e.prepaid) { s.paid++; s.paidAmt += num(e.payout); }
      else { s.unpaid++; s.unpaidAmt += num(e.payout); s.rows.push(e); }
    }
    return s;
  }
  function payText(s) {
    return (s.member ? s.member + ' — ' : '12월 장부 ')
      + '전체 ' + s.n + '건 · 선결재 ' + s.paid + '건 ' + won(s.paidAmt) + '원 · 미결제 ' + s.unpaid + '건 ' + won(s.unpaidAmt) + '원입니다.';
  }
  function paySet(member, on) {
    var a = allEntries(), hit = [], i, e;
    for (i = 0; i < a.length; i++) {
      e = a[i] || {};
      if (String(e.member || '') !== member) continue;
      if (!!e.prepaid === !!on) continue;
      hit.push(e);
    }
    if (!hit.length) return { ok: true, changed: 0, miss: true };
    if (typeof window.adiPrepaid !== 'function') return { ok: false, changed: 0, error: 'no_toggle' };
    for (i = 0; i < hit.length; i++) {
      try { window.adiPrepaid(hit[i].id); } catch (e2) {}
    }
    pushEvent('pay_change', { member: member, prepaid: !!on, count: hit.length });
    return { ok: true, changed: hit.length, on: !!on };
  }

  /* ──────────────────────────────────────────────────────────────────────────
     8. 교정 사전 — 잘못 들린 말을 그 자리에서 고친다
     ────────────────────────────────────────────────────────────────────────── */
  function loadCorr() { var c = readLS(LS_CORR, []); return (c instanceof Array) ? c : []; }
  function saveCorr(list) { writeLS(LS_CORR, list.slice(-200)); }
  function addCorr(from, to, kind) {
    from = String(from || '').trim(); to = String(to || '').trim();
    if (!from || !to || from === to) return null;
    var list = loadCorr(), i;
    for (i = 0; i < list.length; i++) if (list[i].from === from) { list[i].to = to; list[i].n = (list[i].n || 1) + 1; list[i].ts = nowIso(); saveCorr(list); return list[i]; }
    list.push({ from: from, to: to, kind: kind || 'misheard', n: 1, ts: nowIso() });
    saveCorr(list);
    /* 언어 패턴은 기존 학습 로그(/api/learn/log)로도 보낸다 — 이든이 오타·미인식 개선에 쓴다 */
    postLearn([{ kind: 'correction', raw: from, fixed: to, context: 'v787 교정 사전', ver: VER, ts: Date.now() }]);
    pushEvent('correction', { from: from, to: to, kind: kind || 'misheard' });
    return { from: from, to: to };
  }
  function applyCorr(s) {
    var t = String(s || '');
    if (!t) return t;
    var list = loadCorr();
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (!c || !c.from) continue;
      if (t.indexOf(c.from) >= 0) t = t.split(c.from).join(c.to);
    }
    return t;
  }
  window.rkRateFix = applyCorr;

  /* ── 교정 문장 알아듣기 ──
     "백희야 아니고 레키야" · "레키라고 인식해" · "그거 백희야가 아니라 레키야"
     "단가 5구간 기본 18만원으로 고쳐" */
  function parseCorrection(s) {
    var t = String(s || '');
    var m = t.match(/([가-힣A-Za-z]{2,10})(?:이|가|은|는|요)?\s*(?:아니고|아니라|아니야|말고)\s*([가-힣A-Za-z]{2,10})(?:이야|야|라고|로)?/);
    if (m) return { from: m[1], to: m[2] };
    m = t.match(/([가-힣A-Za-z]{2,10})\s*(?:이|가)?\s*(?:아니|틀렸)/);
    if (m && /(다시|제대로|고쳐|알아들|인식)/.test(t)) {
      var m2 = t.match(/(?:다시|제대로)\s*([가-힣A-Za-z]{2,10})/);
      if (m2) return { from: m[1], to: m2[1] };
    }
    m = t.match(/([가-힣A-Za-z]{2,10})\s*(?:이|가)?\s*아니라/);
    if (m) {
      var m3 = t.match(/아니라\s*([가-힣A-Za-z]{2,10})/);
      if (m3) return { from: m[1], to: m3[1] };
    }
    m = t.match(/([가-힣A-Za-z]{2,10})\s*(?:라고|라고는|로)\s*(?:알아들|인식|기억)/);
    if (m && /(아니|틀|고쳐|잘못)/.test(t)) return null;
    return null;
  }

  /* ──────────────────────────────────────────────────────────────────────────
     9. 문장 알아듣기 (음성·글 공통)
     ────────────────────────────────────────────────────────────────────────── */
  var DEF_MEMBERS = [
    { name: '김성균', cars: '95주2713' }, { name: '최종화', cars: '82가0291' },
    { name: '박상민', cars: '95부1373' }, { name: '장기해', cars: '경기88바8190' },
    { name: '정경섭', cars: '94두6528,서울81배8091,95주2733,82가0261' },
    { name: '김영민', cars: '서울90바7087,경기88바8195' }, { name: '이제수', cars: '94두6381,인천85자3018' },
    { name: '이광렬', cars: '87모1520' }, { name: '김민주', cars: '87모1636' }, { name: '전승우', cars: '95주2733' },
    { name: '신훈철', cars: '94두6390,87고8139' }, { name: '설동철', cars: '경기88바8210' },
    { name: '홍영주', cars: '95주2712' }, { name: '홍규화', cars: '94두6528' },
    { name: '서동진', cars: '89보1317,인천85자3018' }, { name: '지준명', cars: '인천85자3018' },
    { name: '이기채', cars: '광주82바3764' }, { name: '공규남', cars: '' },
    { name: '권청우', cars: '82가0293' }
  ];
  function memberNames() {
    var mem = readLS(LS_MEM, null), list = (mem && mem.members) || [], out = [], seen = {}, i;
    for (i = 0; i < list.length; i++) if (list[i] && list[i].name && !seen[list[i].name]) { seen[list[i].name] = 1; out.push(String(list[i].name)); }
    for (i = 0; i < DEF_MEMBERS.length; i++) if (!seen[DEF_MEMBERS[i].name]) { seen[DEF_MEMBERS[i].name] = 1; out.push(DEF_MEMBERS[i].name); }
    return out;
  }
  function plateOfMember(name) {
    var mem = readLS(LS_MEM, null), list = (mem && mem.members) || [], i;
    for (i = 0; i < list.length; i++) if (list[i] && list[i].name === name) return String(list[i].cars || '').split(',')[0];
    for (i = 0; i < DEF_MEMBERS.length; i++) if (DEF_MEMBERS[i].name === name) return String(DEF_MEMBERS[i].cars || '').split(',')[0];
    return '';
  }
  function findMember(s) {
    var names = memberNames();
    for (var i = 0; i < names.length; i++) if (names[i] && s.indexOf(names[i]) >= 0) return names[i];
    return '';
  }
  function moneyIn(s, key) {
    var re = new RegExp(key + '\\s*([0-9,]+(?:\\.[0-9]+)?)\\s*(만\\s*원|만원|만|원)?');
    var m = String(s || '').match(re);
    if (!m) return null;
    var v = num(m[1]);
    if (/만/.test(m[2] || '')) v = v * 10000;
    return v;
  }
  function parseQuote(s) {
    var t = applyCorr(String(s || '')).replace(/\s+/g, ' ').trim();
    var p = { f: {} };
    p.text = t;
    /* 업체 */
    if (/라이드|쿠팡|ride/i.test(t)) p.company = 'ride';
    else if (/일반|표준|국토부|법정/.test(t)) p.company = 'std';
    else {
      var d = loadDoc();
      for (var ci = 0; ci < d.companies.length; ci++) {
        var cn = String(d.companies[ci].name || '').replace(/\(.*?\)/g, '').trim();
        if (cn && cn.length >= 2 && t.indexOf(cn) >= 0) { p.company = d.companies[ci].id; break; }
      }
    }
    /* 회원 */
    p.member = findMember(t);
    /* 업체를 안 말했으면 — 회원이면 계약단가, 아니면 일반 고객(국토부 표준) */
    if (!p.company) p.company = p.member ? 'ride' : 'std';
    /* 톤수 */
    /* v791c — "12톤이상"은 톤수가 아니라 할증 조건이므로 톤수에서 뺀다 */
    var tm = t.match(/(\d+(?:\.\d+)?)\s*(?:톤|t\b|T\b)(?!\s*(?:이상|초과))/);
    if (tm) p.tons = tm[1];
    /* v791c — 구간: "5구간" */
    var scM = t.match(/([1-5])\s*구간/);
    if (scM) p.sec = scM[1];
    /* 작업 */
    if (/긴출|배터리|충전|잠금|시동/.test(t)) p.work = '긴급출동';
    else if (/타이어|펑크/.test(t)) p.work = '타이어교체';
    else if (/구난|윈치|크레인/.test(t)) p.work = '구난';
    else if (/견인|토잉/.test(t)) p.work = '견인';
    /* 거리 */
    var kmM = t.match(/(?:견인\s*거리|견인)\s*(\d+(?:\.\d+)?)\s*(?:km|키로|킬로)?/);
    if (kmM) p.km = num(kmM[1]);
    var emM = t.match(/(?:출동\s*거리|출동|공차)\s*(\d+(?:\.\d+)?)\s*(?:km|키로|킬로)?/);
    if (emM) p.empty = num(emM[1]);
    var ldM = t.match(/적재\s*(\d+(?:\.\d+)?)\s*(?:톤|t)?/);
    if (ldM) p.load = num(ldM[1]);
    /* v788 — 경유지 캠프 적재물 하차: "봉동캠프 하차 1시간" · "캠프에서 짐 내려 2시간" · "적재물 하차 30분"
       시간을 말하지 않으면 표(시간당) 기준 1시간으로 잡는다. */
    var wantsUnload = /하차/.test(t) && (/캠프/.test(t) || /경유지/.test(t) || /적재물\s*(?:수습|하차)/.test(t));
    if (wantsUnload) {
      var cpM = t.match(/([가-힣A-Za-z0-9]{2,8}\s?캠프)/);
      var ah = 1;
      var uhm = t.match(/하차(?:\s*작업)?[^0-9]{0,6}(\d+(?:\.\d+)?)\s*(시간반|시간|h|분|시)/)
        || t.match(/(\d+(?:\.\d+)?)\s*(시간반|시간|h|분|시)[^0-9]{0,6}하차/);
      if (uhm) {
        ah = num(uhm[1]);
        if (/분/.test(uhm[2])) ah = ah / 60;
        if (/시간반/.test(uhm[2])) ah = ah + 0.5;
      }
      p.unload = Math.round(ah * 100) / 100;
      p.unloadPlace = cpM ? String(cpM[1]).replace(/\s+/g, '') : '캠프';
    }
    /* v791c — 실전 추가 품목 알아듣기
       하체작업(샤우드탈착,단도리 / 액슬·단도리 / 챔버작업외 · 건별 104,000)
       작업보조(기능인력 150,000) · 구난장비 크레인(804,800)·윈치(321,900) · 특수장비(400,000)
       후방캄보이,잔해물운송(288,500) · 사고차량잔해물(374,400/건) */
    if (/사고\s*차량\s*잔해물|잔해물\s*(?:상|하차|처리)/.test(t)) {
      var dbM = t.match(/잔해물[^0-9]{0,8}(\d+)\s*(?:건|회|개)/);
      p.debris = dbM ? num(dbM[1]) : 1;
    }
    if (/후방\s*캄보이|잔해물\s*운송|앞축\s*액슬|어셈블리/.test(t)) {
      var raM = t.match(/(?:후방\s*캄보이|잔해물\s*운송|앞축\s*액슬|어셈블리)[^0-9]{0,8}(\d+)\s*(?:건|회|개)/);
      p.rearAssist = raM ? num(raM[1]) : 1;
    }
    if (/하체\s*작업|하체|단도리|샤우드|샤프트|챔버/.test(t) && !/하체\s*(?:없|안\s*함|안\s*해)/.test(t)) {
      var hcM = t.match(/(?:하체\s*작업|하체|단도리|샤우드(?:\s*탈착)?|액슬|샤프트|챔버)[^0-9]{0,12}(\d+)\s*(?:건|회|개)/);
      p.undercar = hcM ? num(hcM[1]) : 1;
      if (/샤우드/.test(t)) p.undercarName = '샤우드탈착,단도리';
      else if (/액슬|샤프트/.test(t)) p.undercarName = '액슬·단도리';
      else if (/챔버/.test(t)) p.undercarName = '챔버작업외';
      else p.undercarName = '단도리';
    }
    if (/크레인/.test(t)) {
      var crM = t.match(/크레인\s*(\d+)\s*(?:대|회|건)/);
      p.crane = crM ? num(crM[1]) : 1;
      var crA = t.match(/크레인[^0-9]{0,6}([0-9][0-9,]{4,})/);
      if (crA) { var cu0 = num(crA[1]); if (cu0 >= 10000) p.craneUnit = cu0; }
    }
    if (/윈치/.test(t)) {
      var wnM = t.match(/윈치\s*(\d+)\s*(?:대|회|건)/);
      p.winch = wnM ? num(wnM[1]) : 1;
    }
    if (/작업\s*보조|기능\s*인력/.test(t)) {
      var asM = t.match(/(?:작업\s*보조|기능\s*인력)[^0-9]{0,6}(\d+)\s*(?:명|건|회|개)/);
      p.assist = asM ? num(asM[1]) : 1;
    }
    if (/특수\s*장비|토잉\s*바|towing\s*bar/i.test(t)) {
      var tbM = t.match(/(?:특수\s*장비|토잉\s*바|towing\s*bar)[^0-9]{0,8}(\d+)\s*(?:건|회|개|대)/i);
      p.towingbar = tbM ? num(tbM[1]) : 1;
    }
    /* 할증 */
    if (/야간|심야|밤/.test(t)) p.f.night = true;
    if (/휴일|공휴일|일요일/.test(t)) p.f.holiday = true;
    if (/비\s*(?:와|오|오는|내리|내리는)|우천|빗길|호우|폭우/.test(t)) p.f.rain = true;
    if (/눈\s*(?:와|오|오는|내리|내리는)|눈길|설경|폭설/.test(t)) p.f.snow = true;
    if (/고속도로|하이패스/.test(t)) p.f.highway = true;
    var _svq = detectSpecialVehicle(t, { vehicleContext: true });
    if (_svq.special) { p.f.special = true; p.specialVehicle = _svq; p.vehicle = _svq.label; }
    p.autoSurcharge = true; p.text = t;
    /* v791c — 12톤이상(적재 포함) 할증 30% · 후방견인 위험할증 100% */
    if (/12\s*톤\s*(?:이상|초과)|적재\s*(?:포함|중량)?\s*12\s*톤|총\s*중량\s*12\s*톤|적재\s*포함\s*12/.test(t)) { p.f.over12 = true; p.over12 = true; }
    if (/후방\s*견인[^\n]{0,10}위험|위험\s*할증/.test(t)) { p.f.rearRisk = true; p.rearRisk = true; }
    /* 장소 */
    var place = t.match(/([가-힣A-Za-z0-9]{2,12}(?:IC|ic|톨게이트|휴게소|터미널|센터|공업사|사업소))/);
    if (place) { p.from = place[1]; p.place = place[1]; }
    var fm = t.match(/출발\s*([^\s,]+)/); if (fm) p.from = fm[1];
    var to = t.match(/(?:도착|까지)\s*([^\s,]+)/); if (to) p.to = to[1];
    return p;
  }

  function intentOf(t) {
    if (/(앞으로|이제부터|항상|기본으로|원칙으로|기억해|적어\s*둬|저장해\s*둬)/.test(t) && parseRule(t)) return 'rule';
    if (parseCorrection(t) && /(아니|틀|고쳐|다시|인식|제대로)/.test(t)) return 'correction';
    if (/(미결제|선결재|선결제|결재|결제)/.test(t) && /(확인|처리|정리|완료|요약|알려|보여|열어|얼마|몇|돌려|되돌려|해제|취소)/.test(t)) return 'pay';
    if (/(erp|이알피|이 알 피)/i.test(t) && /(등록|안내|순서|단계|방법|열어)/.test(t)) return 'erp';
    if (/(단가|요율|계약단가|기본료|기본요금|기본\s*[1-5]?\s*구간|[1-5]\s*구간\s*기본|km당|출동단가|적재단가|긴출단가|공제율|공제|상한)/.test(t) && /(바꿔|고쳐|수정|변경|설정|등록|올려|내려|해줘|해라)/.test(t)) return 'rate';
    if (/(사진|확인서|메모|종이|손글씨|표)/.test(t) && /(표로|읽어|읽어서|옮겨|그대로|변환|만들|정리|올려)/.test(t) && !/(단가|요금|견적서|계산서)\s*(로)?\s*(만들|변환)/.test(t)) return 'table';
    if (/(계산서|견적서|청구서|동의서|요금\s*표|문서)/.test(t) && /(만들|발행|채워|띄워|열어|써|뽑아|작성|변환|저장)/.test(t)) return 'doc';
    if (/(견적|청구|정산|매출)/.test(t) && /(정리|계산|산출|내줘|해줘|뽑아|써줘|확인|얼마)/.test(t)) return 'quote';
    if (/(견적|청구|정산|매출)/.test(t) && /(\d+\s*(?:톤|km|톤))/i.test(t)) return 'quote';
    /* v788 — "봉동캠프 하차 1시간"·"적재물 수습 하차"만 말해도 견적 계산이다 */
    if (/(캠프|경유지|적재물)/.test(t) && /(하차|수습)/.test(t)) return 'quote';
    return '';
  }

  function rateEdit(t) {
    /* "라이드 단가 5구간 기본 18만원으로 고쳐" · "출동 단가 3,500원으로" */
    var co = /라이드|쿠팡/.test(t) ? companyOf('ride') : (/표준|국토부|일반/.test(t) ? companyOf('std') : activeCompany());
    if (!co || co.kind === 'standard') {
      if (!/업체|라이드|쿠팡/.test(t)) return null;
    }
    var secM = t.match(/([1-5])\s*구간/);
    var v = null, key = '', label = '';
    if (/기본/.test(t)) { key = 'base'; label = '구간 기본료'; }
    else if (/(km|키로|킬로)\s*당|추가단가|km단가/.test(t)) { key = 'km'; label = 'km당 추가단가'; }
    else if (/출동/.test(t)) { key = 'emptyKm'; label = '출동거리 10km 초과 단가'; }
    else if (/적재/.test(t)) { key = 'loadTon'; label = '적재 톤당 단가'; }
    else if (/긴출/.test(t)) { key = 'callBase'; label = '긴출 단가'; }
    else if (/할증\s*상한|상한/.test(t)) { key = 'surMax'; label = '할증 상한(%)'; }
    else if (/공제/.test(t)) { key = 'supplyOff'; label = '공급가액 공제율(%)'; }
    v = null;
    var moneyAll = t.match(/([0-9][0-9,\.]*)\s*(만\s*원|만원|만|원)/g);
    if (moneyAll && moneyAll.length) {
      var last = moneyAll[moneyAll.length - 1], mm = last.match(/([0-9][0-9,\.]*)\s*(만\s*원|만원|만|원)/);
      v = num(mm[1]) * (/만/.test(mm[2]) ? 10000 : 1);
    }
    if (v == null && /(상한|공제)/.test(t)) {
      var pm = t.match(/(\d+(?:\.\d+)?)\s*%/);
      if (pm) v = num(pm[1]);
    }
    if (!key || v == null) return null;
    var before = 0;
    if (key === 'base' || key === 'km') {
      var s = secM ? secM[1] : '5';
      co.sec = co.sec || {};
      co.sec[s] = co.sec[s] || { base: 0, km: 0 };
      before = num(co.sec[s][key]);
      co.sec[s][key] = v;
      label = s + '구간 ' + label;
    } else {
      before = num(co[key]);
      co[key] = v;
    }
    saveDoc();
    pushEvent('rate_set', { action: 'edit', company: co.id, field: key, before: before, after: v });
    return { company: co.name, label: label, before: before, after: v };
  }

  function codeCmd(t) {
    /* 계약 코드 — 총괄이 발급한 RK-XXXX 를 대조해야만 그 업체 기능이 열린다 */
    var codeHit = t.match(/RK\s*-\s*([A-Za-z0-9]{4})/i);
    if (codeHit) {
      var want = ('RK-' + codeHit[1]).toUpperCase();
      var me = roleNow();
      var st0 = loadStaff(), found = null, i0;
      for (i0 = 0; i0 < st0.length; i0++) if (st0[i0] && String(st0[i0].code).toUpperCase() === want) { found = st0[i0]; break; }
      if (/(등록|발급|임명|추가)/.test(t) && me.role !== 'owner') return '협력사 코드 발급은 총괄 관리자만 할 수 있습니다.';
      if (/(등록|발급|임명|추가)/.test(t) && me.role === 'owner') {
        var nm = t.replace(/RK\s*-\s*[A-Za-z0-9]{4}/i, '').replace(/등록|발급|임명|추가|해줘|해|협력사|관리자|코드|계약/g, ' ').replace(/\s+/g, ' ').trim();
        var rec = staffAdd(want, nm || '협력사', nm || '', ['rate', 'doc']);
        if (!rec) return '코드는 RK-XXXX 형식(영문·숫자 4자리)으로 만들어 주세요. 예) RK-7F2A';
        return rec.name + ' 님을 협력사로 임명하고 코드 ' + rec.code + ' 를 발급했습니다. 이 코드를 넣은 사람만 ' + (rec.company || '해당 업체') + ' 계약단가와 서류 자동화를 쓸 수 있습니다.';
      }
      if (!found) return '코드 ' + want + ' 는 등록된 협력사 코드가 아닙니다. 총괄 관리자에게 발급을 요청해 주세요.';
      try { writeLS('rk_staff_code_v787', want); } catch (e0) {}
      return '코드 ' + want + ' 확인 — ' + (found.name || '협력사') + ' 님(' + (found.company || '업체') + ') 권한으로 열었습니다. 계약단가·서류 자동화를 쓰실 수 있습니다.';
    }
    if (/(계약한\s*업체|계약\s*업체야|협력사야|우리\s*업체야)/.test(t) && !codeHit) {
      return '말로만으로는 계약 업체 권한을 열 수 없습니다. 총괄 관리자가 발급한 전용 계약 코드(RK-XXXX)를 넣어 주세요.';
    }
    return '';
  }

  /* ──────────────────────────────────────────────────────────────────────────
     10. 명령 실행 — 돌려주는 글을 레키가 그대로 읽는다
     ────────────────────────────────────────────────────────────────────────── */
  function command(s) {
    var raw = applyCorr(String(s || ''));
    var t = raw.replace(/\s+/g, ' ').trim();
    if (!t) return '';
    /* 계약 코드(RK-XXXX)·'계약한 업체야' 같은 말은 의도 판정보다 먼저 본다 */
    try { var _code = codeCmd(t); if (_code) return _code; } catch (eCode) {}
    var it = intentOf(t);
    if (!it) return '';

    if (it === 'correction') {
      var c = parseCorrection(t);
      if (!c) return '';
      var saved = addCorr(c.from, c.to);
      if (!saved) return '';
      return '"' + saved.from + '"를 "' + saved.to + '"(으)로 바로잡아 저장했습니다. 다음 말부터는 "' + saved.to + '"로 알아듣겠습니다.';
    }

    if (it === 'rule') {
      var rr = parseRule(t);
      if (!rr) return '';
      var done = addRule(rr);
      if (!done) return '';
      return '[' + (rr.domain || 'any') + '] "' + rr.key + '"은(는) "' + rr.value + '"(으)로 기억해 두었습니다. 다음부터 그렇게 할게요.';
    }

    if (it === 'table') {
      window.rkRateTablePhoto();
      return '사진을 고르시면 손글씨·표를 그대로 읽어 표로 만들어 띄우겠습니다. 글씨를 고쳐서 PNG 저장·공유·인쇄까지 바로 됩니다.';
    }

    if (it === 'doc') {
      var dp = parseQuote(t);
      var dkind = /동의서/.test(t) ? 'consent' : (/청구/.test(t) ? 'bill' : (/표준요금|계산서/.test(t) ? 'calc' : 'estimate'));
      if (roleNow().role === 'guest' && (dkind === 'bill' || dkind === 'estimate') && /청구/.test(t)) return '청구서는 4984 관리자 인증 후에 만들 수 있습니다. 일반 고객에게는 표준요금계산서·구난동의서로 안내해 드립니다.';
      var dres = makeDoc(dkind, dp);
      return dres;
    }

    if (it === 'rate') {
      if (!can('rate')) return denyText('rate');
      var r = rateEdit(t);
      if (!r) return '어느 업체의 어떤 단가를 바꿀지 한 번만 더 말해 주세요. 예) "라이드 5구간 기본 18만 원으로 고쳐".';
      return r.company + ' ' + r.label + '을(를) ' + won(r.before) + ' → ' + won(r.after) + '(으)로 바꿔 저장했습니다. 다음 계산부터 바로 적용됩니다.';
    }

    if (it === 'pay') {
      if (!can('pay')) return denyText('pay');
      var mname = findMember(t);
      var wantOff = /(돌려|되돌|해제|취소|미결제로|선결재\s*취소)/.test(t);
      var wantOn = /(완료|처리|선결재|선결제|입금|정산했)/.test(t) && !wantOff && !/미결제\s*(건)?\s*(확인|요약)/.test(t);
      if (mname && wantOff) {
        var off = paySet(mname, false);
        var so = paySummary(mname);
        if (off.miss) return mname + '님은 이미 모두 미결제로 남아 있습니다. ' + payText(so);
        return mname + '님 ' + off.changed + '건을 미결제로 되돌렸습니다. 장부·서버·미니앱에 같이 반영됩니다. ' + payText(so);
      }
      if (mname && wantOn) {
        var res = paySet(mname, true);
        var s2 = paySummary(mname);
        if (res.miss) return mname + '님은 이미 모두 선결재로 정리돼 있습니다. ' + payText(s2);
        return mname + '님 ' + res.changed + '건을 선결재 완료로 바꿨습니다. 장부·서버·미니앱에 같이 반영됩니다. ' + payText(s2);
      }
      var s3 = paySummary(mname);
      var L = [payText(s3)];
      if (s3.rows && s3.rows.length) {
        var names = [], seen = {};
        for (var i = 0; i < s3.rows.length; i++) {
          var nm = String(s3.rows[i].member || '미지정');
          if (seen[nm]) continue;
          seen[nm] = 1; names.push(nm + ' ' + won(s3.rows[i].payout) + '원');
        }
        L.push('미결제 — ' + names.slice(0, 8).join(', ') + (names.length > 8 ? ' 외 ' + (names.length - 8) + '명' : ''));
      }
      try { if (/(확인|보여|열어|목록)/.test(t) && typeof window.tvAdminOpen === 'function') window.tvAdminOpen('bill', 'member'); } catch (e) {}
      return L.join(' ');
    }

    if (it === 'erp') {
      if (!can('erp')) return denyText('erp');
      var pp = parseQuote(t);
      var plan = calcPlan(pp);
      LAST = { plan: plan, p: pp };
      showErpSheet(plan, pp);
      return erpText(plan, pp);
    }

    /* 견적·청구·정산 */
    var p = parseQuote(t);
    if (!p.km && !p.empty && !p.load && !p.tons && !p.unload && !p.undercar && !p.crane && !p.winch
        && !p.assist && !p.towingbar && !p.rearAssist && !p.debris) return '';
    var pl = calcPlan(p);
    LAST = { plan: pl, p: p };
    if (p.member && pl.mode !== 'standard') {
      var filled = fillEntry(p);
      try { if (filled.ok) toast('관리자 [라이드청구] 작성 화면에 채워 두었습니다.'); } catch (e2) {}
    }
    return fmtPlan(pl, p);
  }

  /* ──────────────────────────────────────────────────────────────────────────
     11. 교류(rk-sync/v1) — Worker KV 에 표준 JSON 으로 쌓는다
     ────────────────────────────────────────────────────────────────────────── */
  function adminKey() { try { return (typeof window.admKey === 'function' && window.admKey()) || '4984'; } catch (e) { return '4984'; } }
  function postDoc(doc) {
    try {
      fetch(SRV + '/api/rates', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Rekka-Key': adminKey() },
        cache: 'no-store',
        body: JSON.stringify({ schema: 'rk-sync/v1', doc: doc, who: 'app', ver: VER })
      }).catch(function () {});
    } catch (e) {}
  }
  function pushEvent(kind, payload) {
    var ev = { ts: Date.now(), kind: String(kind || ''), who: 'app', ver: VER, payload: payload || {} };
    var q = readLS(LS_EV, []);
    if (!(q instanceof Array)) q = [];
    q.push(ev); writeLS(LS_EV, q.slice(-60));
    try {
      fetch(SRV + '/api/rates', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Rekka-Key': adminKey() },
        cache: 'no-store',
        body: JSON.stringify({ schema: 'rk-sync/v1', action: 'event', event: ev, who: 'app', ver: VER })
      }).catch(function () {});
    } catch (e) {}
  }
  function postLearn(events) {
    try {
      fetch(SRV + '/api/learn/log', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
        body: JSON.stringify({ events: events || [] })
      }).catch(function () {});
    } catch (e) {}
  }
  function pullDoc(cb) {
    try {
      fetch(SRV + '/api/rates?key=' + encodeURIComponent(adminKey()), { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (j && j.ok && j.doc && j.doc.companies instanceof Array && j.doc.companies.length) {
            /* 이 기기 저장이 더 새로우면 이 기기 것을 올린다(양방향) */
            var local = loadDoc();
            if (String(j.doc.updated || '') > String(local.updated || '')) {
              DOC = j.doc; writeLS(LS_CO, DOC);
            } else if (String(local.updated || '') > String(j.doc.updated || '')) {
              postDoc(local);
            }
            if (j.corrections instanceof Array && j.corrections.length) {
              var cur = loadCorr();
              for (var i = 0; i < j.corrections.length; i++) {
                var c = j.corrections[i];
                if (c && c.from && c.to) {
                  var has = false;
                  for (var k = 0; k < cur.length; k++) if (cur[k].from === c.from) { has = true; break; }
                  if (!has) cur.push({ from: c.from, to: c.to, kind: c.kind || 'misheard', n: c.n || 1, ts: c.ts || nowIso() });
                }
              }
              saveCorr(cur);
            }
          }
          if (typeof cb === 'function') cb(true);
        })['catch'](function () { if (typeof cb === 'function') cb(false); });
    } catch (e) { if (typeof cb === 'function') cb(false); }
  }

  /* ──────────────────────────────────────────────────────────────────────────
     12. 화면 — 4984 [계약단가] 위에 업체별 단가표
     ────────────────────────────────────────────────────────────────────────── */
  var CSS = ''
    + '.rk78-wrap{border:1.5px solid #c7d2fe;background:linear-gradient(180deg,#eef2ff,#f8fafc);border-radius:14px;padding:12px;margin:0 0 10px;}'
    + '.rk78-h{display:flex;flex-direction:column;gap:2px;margin-bottom:8px;}'
    + '.rk78-h b{font-size:14px;color:#312e81;font-weight:900;}'
    + '.rk78-h span{font-size:10.5px;color:#4338ca;font-weight:700;}'
    + '.rk78-co{display:flex;gap:6px;overflow-x:auto;padding-bottom:4px;margin-bottom:8px;}'
    + '.rk78-co button{flex:0 0 auto;border:1.5px solid #c7d2fe;background:#fff;color:#3730a3;font-weight:800;font-size:11.5px;padding:7px 10px;border-radius:999px;min-height:34px;}'
    + '.rk78-co button.on{background:#4338ca;border-color:#4338ca;color:#fff;}'
    + '.rk78-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;}'
    + '.rk78-grid label{display:flex;flex-direction:column;gap:2px;font-size:10.5px;font-weight:800;color:#334155;}'
    + '.rk78-grid input{height:32px;border:1.2px solid #cbd5e1;border-radius:8px;padding:0 8px;font-size:13px;font-weight:800;color:#0f172a;background:#fff;}'
    + '.rk78-row{display:flex;gap:6px;margin-top:8px;}'
    + '.rk78-row input{flex:1;height:34px;border:1.2px solid #cbd5e1;border-radius:8px;padding:0 8px;font-size:11.5px;}'
    + '.rk78-row2{display:flex;gap:6px;margin-top:6px;}'
    + '.rk78-btn{flex:1;min-height:38px;border-radius:10px;border:1.4px solid #c7d2fe;background:#fff;color:#3730a3;font-weight:900;font-size:12px;padding:6px 8px;}'
    + '.rk78-btn.go{background:#4338ca;border-color:#4338ca;color:#fff;}'
    + '.rk78-btn.ghost{background:#f1f5f9;color:#334155;border-color:#cbd5e1;}'
    + '.rk78-photos{margin:6px 0 2px;padding:8px 10px;border-radius:10px;background:#eff6ff;border:1px solid #bfdbfe;display:flex;flex-direction:column;gap:2px;}'
    + '.rk78-photos b{font-size:11px;font-weight:900;color:#1d4ed8;letter-spacing:-.3px;}'
    + '.rk78-photos span{font-size:10.5px;font-weight:800;color:#0f172a;line-height:1.45;letter-spacing:-.2px;}'
    + '.rk78-note{font-size:10px;color:#64748b;font-weight:700;margin-top:6px;line-height:1.45;}'
    + '.rk78-steps{margin:6px 0 0;padding-left:18px;font-size:11.5px;color:#1e293b;font-weight:700;line-height:1.6;}'
    + '.rk78-steps b{color:#312e81;}'
    + '.rk78-amt{color:#b91c1c;}'
    + '.rk78-memo{font-size:10px;color:#475569;font-weight:700;line-height:1.5;margin-top:6px;background:#fff;border:1px dashed #cbd5e1;border-radius:8px;padding:6px 8px;}'
    + '.rk78-sum{display:flex;justify-content:space-between;font-size:11.5px;font-weight:900;color:#0f172a;background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:7px 9px;margin-top:6px;}';
  function styleOnce() {
    if ($('rk78-style')) return;
    var st = document.createElement('style'); st.id = 'rk78-style'; st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  function panelHtml() {
    var d = loadDoc(), co = activeCompany(), h = '', i, s;
    h += '<div class="rk78-wrap" id="rk78-panel">';
    h += '<div class="rk78-h"><b>🏷 업체별 계약 단가표</b><span>업체를 골라 단가를 넣으면 레키·관리자 청구가 그 단가로 계산합니다</span></div>';
    h += '<div class="rk78-co">';
    for (i = 0; i < d.companies.length; i++) {
      var c = d.companies[i];
      var _dn = String(c.name || '').replace(/^라이드\(쿠팡\)$/, '라이드');
      h += '<button type="button" class="' + (c.id === d.active ? 'on' : '') + '" onclick="rkRatePick(\'' + esc(c.id) + '\')">' + esc(_dn) + '</button>';
    }
    h += '<button type="button" onclick="rkRateAddCo()">＋ 업체</button>';
    h += '</div>';
    if (co.kind === 'standard') {
      h += '<div class="rk78-memo"><b>국토교통부 표준요금</b> — 일반 고객에게는 법정 표준요금(10·20·50·100km 누진)을 그대로 씁니다. 구간은 2.5 / 4 / 8 / 12톤 경계입니다. 표준요금은 고칠 수 없습니다(법정 요율).</div>';
      h += '<div class="rk78-grid">';
      for (i = 0; i < FEE.length; i++) {
        s = FEE[i];
        h += '<label>' + s.name + '(' + s.range + ')<input type="text" value="' + won(s.d10) + '원 / ' + won(Math.round((s.d20 - s.d10) / 10)) + '원·km" disabled></label>';
      }
      h += '</div>';
      h += '<div class="rk78-row2"><button type="button" class="rk78-btn" onclick="rkRateStdTable()">표준요금표 보기</button></div>';
      h += '</div>';
      return h;
    }
    h += '<div class="rk78-grid">';
    for (i = 1; i <= 5; i++) {
      var s5 = (co.sec && co.sec[i]) || { base: 0, km: 0 };
      h += '<label>' + i + '구간 기본료<input id="rk78-b' + i + '" type="text" inputmode="numeric" value="' + won(s5.base) + '"></label>';
      h += '<label>' + i + '구간 km당<input id="rk78-k' + i + '" type="text" inputmode="numeric" value="' + won(s5.km) + '"></label>';
    }
    h += '<label>출동 10km 초과 단가<input id="rk78-empty" type="text" inputmode="numeric" value="' + won(co.emptyKm) + '"></label>';
    h += '<label>적재 톤당 단가<input id="rk78-load" type="text" inputmode="numeric" value="' + won(co.loadTon) + '"></label>';
    h += '<label>경유지 하차 시간당<input id="rk78-unload" type="text" inputmode="numeric" value="' + won(co.unloadPerHour) + '"></label>';
    h += '<label>할증 상한(%)<input id="rk78-surmax" type="text" inputmode="numeric" value="' + won(co.surMax) + '"></label>';
    h += '<label>공급가액 공제율(%)<input id="rk78-off" type="text" inputmode="numeric" value="' + won(co.supplyOff) + '"></label>';
    h += '<label>긴출 단가<input id="rk78-call" type="text" inputmode="numeric" value="' + won(co.callBase) + '"></label>';
    h += '<label>기본 포함 km<input id="rk78-free" type="text" inputmode="numeric" value="' + won(co.freeKm) + '"></label>';
    h += '</div>';
    var m2 = co.member || {};
    var m5 = (m2.sec && m2.sec['5']) || { base: 0, km: 0 };
    h += '<div class="rk78-note" style="margin-top:8px;color:#312e81;font-weight:900;">회원 정산 단가</div>';
    h += '<div class="rk78-grid">';
    h += '<label>5구간 기본<input id="rk78-mb" type="text" inputmode="numeric" value="' + won(m5.base) + '"></label>';
    h += '<label>추가견인 km당<input id="rk78-mk" type="text" inputmode="numeric" value="' + won(m5.km) + '"></label>';
    h += '<label>적재 톤당<input id="rk78-ml" type="text" inputmode="numeric" value="' + won(m2.loadTon) + '"></label>';
    h += '<label>경유지 하차 시간당<input id="rk78-mu" type="text" inputmode="numeric" value="' + won(m2.unloadPerHour) + '"></label>';
    h += '<label>긴출 기본<input id="rk78-mc" type="text" inputmode="numeric" value="' + won(m2.callBase) + '"></label>';
    h += '<label>견인 할증(야간·휴일·비·눈)<input id="rk78-mt" type="text" inputmode="numeric" value="' + won(m2.surTow) + '"></label>';
    h += '<label>긴출 할증(야간·휴일)<input id="rk78-mca" type="text" inputmode="numeric" value="' + won(m2.surCall) + '"></label>';
    h += '</div>';
    h += '<div class="rk78-row2">'
      + '<button type="button" class="rk78-btn go" onclick="rkRateSaveCo()">이 업체 단가 저장</button>'
      + '<button type="button" class="rk78-btn" onclick="rkRateTest()">이 단가로 시험 계산</button>'
      + '</div>';
    h += '<div class="rk78-note">' + esc(co.memo || '') + '</div>';
    h += '<div class="rk78-note">저장하면 이 기기와 렉카연대 서버(KV)에 같이 남아, 레키가 다음 대화부터 이 단가로 계산합니다.</div>';
    h += '</div>';
    return h;
  }

  function mountPanel(list) {
    try {
      styleOnce();
      if (!can('rate')) {   /* 손님·권한 없는 사람에게는 계약단가표를 보여 주지 않는다 */
        if (list && list.querySelector && !$('rk78-guest')) {
          var gh = document.createElement('div');
          gh.id = 'rk78-guest';
          gh.className = 'rk78-wrap';
          gh.innerHTML = '<div class="rk78-h"><b>🔒 손님 모드</b><span>요금은 국토교통부 표준요금으로만 안내합니다 — 계약단가·정산은 4984 관리자 인증 후에 보입니다</span></div>';
          if (list.firstElementChild) list.insertBefore(gh, list.firstElementChild); else list.appendChild(gh);
        }
        return;
      }
      if (!list || !list.querySelector) return;
      if ($('rk78-panel')) return;
      var first = list.firstElementChild;
      var host = document.createElement('div');
      host.innerHTML = panelHtml();
      var node = host.firstElementChild;
      if (first) list.insertBefore(node, first); else list.appendChild(node);
    } catch (e) {}
  }
  window.rkRateMount = mountPanel;

  function readPanelInto() {
    var co = activeCompany(), i, v;
    if (!co || co.kind === 'standard') return co;
    function val(id, dflt) { var e = $(id); if (!e) return dflt; var n = num(e.value, dflt); return isFinite(n) ? n : dflt; }
    co.sec = co.sec || {};
    for (i = 1; i <= 5; i++) {
      co.sec[i] = co.sec[i] || { base: 0, km: 0 };
      co.sec[i].base = val('rk78-b' + i, co.sec[i].base);
      co.sec[i].km = val('rk78-k' + i, co.sec[i].km);
    }
    co.emptyKm = val('rk78-empty', co.emptyKm);
    co.loadTon = val('rk78-load', co.loadTon);
    co.unloadPerHour = val('rk78-unload', co.unloadPerHour == null ? 50000 : co.unloadPerHour);
    co.surMax = val('rk78-surmax', co.surMax);
    co.supplyOff = val('rk78-off', co.supplyOff);
    co.callBase = val('rk78-call', co.callBase);
    co.freeKm = val('rk78-free', co.freeKm);
    co.member = co.member || {};
    co.member.sec = co.member.sec || {};
    co.member.sec['5'] = co.member.sec['5'] || { base: 0, km: 0 };
    co.member.sec['5'].base = val('rk78-mb', co.member.sec['5'].base);
    co.member.sec['5'].km = val('rk78-mk', co.member.sec['5'].km);
    co.member.loadTon = val('rk78-ml', co.member.loadTon);
    co.member.unloadPerHour = val('rk78-mu', co.member.unloadPerHour || 0);
    co.member.callBase = val('rk78-mc', co.member.callBase);
    co.member.surTow = val('rk78-mt', co.member.surTow);
    co.member.surCall = val('rk78-mca', co.member.surCall);
    return co;
  }
  window.rkRatePick = function (id) {
    setActive(id);
    try { if (typeof window.admLoad === 'function') window.admLoad(); } catch (e) {}
    try { toast(companyOf(id).name + ' 단가로 바꿨습니다.'); } catch (e2) {}
    return false;
  };
  window.rkRateSaveCo = function () {
    var co = readPanelInto();
    saveDoc();
    try { if (typeof window.admLoad === 'function') window.admLoad(); } catch (e) {}
    toast(co.name + ' 단가를 저장했습니다 — 레키·청구 계산에 바로 적용됩니다.');
    return false;
  };
  window.rkRateAddCo = function () {
    var nm = '';
    try { nm = String(window.prompt('업체 이름을 넣어 주세요 (예: 금룡물류)', '') || '').trim(); } catch (e) { nm = ''; }
    if (!nm) return false;
    var d = loadDoc();
    var id = 'co' + Date.now().toString(36);
    var base = deep(rideCompany());
    base.id = id; base.name = nm; base.memo = '새 업체 — 라이드 단가를 복사해 두었습니다. 필요하면 고쳐 주세요.';
    d.companies.push(base);
    d.active = id;
    saveDoc();
    pushEvent('rate_set', { action: 'add', company: id, name: nm });
    try { if (typeof window.admLoad === 'function') window.admLoad(); } catch (e) {}
    toast(nm + ' 업체를 추가했습니다. 단가를 넣고 저장해 주세요.');
    return false;
  };
  window.rkRateStdTable = function () {
    var L = [STANDARD_BASIS, '할증: 야간·휴일·우천·눈·특장차 각 30%, 고속도로 본선 10% (기존 데이터 기준, 항목별 자동 적용)'];
    for (var i = 0; i < FEE.length; i++) {
      var s = FEE[i];
      L.push(s.name + '(' + s.range + ') 10km ' + won(s.d10) + ' · 20km ' + won(s.d20) + ' · 50km ' + won(s.d50) + ' · 100km ' + won(s.d100));
    }
    alert(L.join('\n'));
    return false;
  };
  window.rkRateTest = function () {
    readPanelInto(); saveDoc();
    var p = { company: loadDoc().active, work: '견인', tons: '8.5', km: 26, empty: 19, load: 4, unload: 1, unloadPlace: '봉동캠프', f: { night: true } };
    var pl = calcPlan(p);
    alert('시험 계산 — 8.5톤 ' + pl.sec + '구간 · 견인 26km · 출동 19km · 적재 4톤 · 캠프 하차 1시간 · 야간\n'
      + '견적 ' + won(pl.est.supply) + '원 · 청구 ' + won(pl.ride.supply) + '원 · 회원 ' + won(pl.payout.amount) + '원');
    return false;
  };

  /* ERP 안내 창 */
  function showErpSheet(plan, p) {
    styleOnce();
    var el = $('rk78-erp');
    if (!el) {
      el = document.createElement('div');
      el.id = 'rk78-erp';
      el.style.cssText = 'position:fixed;inset:auto 0 0 0;z-index:99999;max-height:82vh;overflow:auto;background:#f8fafc;'
        + 'border-top:2px solid #4338ca;border-radius:18px 18px 0 0;padding:12px 12px 22px;box-shadow:0 -10px 30px rgba(15,23,42,.25);';
      (document.body || document.documentElement).appendChild(el);
    }
    el.innerHTML = '<div class="rk78-row2" style="justify-content:flex-end;margin:0 0 6px;"><button type="button" class="rk78-btn ghost" style="flex:0 0 auto;padding:6px 12px;" onclick="rkRateErpClose()">닫기</button></div>'
      + erpGuideHtml(plan, p);
    el.hidden = false;
    try { el.scrollIntoView({ block: 'end', behavior: 'smooth' }); } catch (e) {}
  }
  window.rkRateErpClose = function () { var el = $('rk78-erp'); if (el) { el.hidden = true; el.innerHTML = ''; } return false; };
  window.rkRateErpOpen = function () {
    var el = $('rk78-link'), link = el ? String(el.value || '').trim() : '';
    if (!link) { toast('출동 문자에 온 ERP 링크를 먼저 붙여넣어 주세요.'); return false; }
    if (!/^https:\/\/(dev\.)?ridewithu\.com\//i.test(link)) { toast('라이드 ERP(ridewithu.com) 주소만 열 수 있습니다.'); return false; }
    try { window.open(link, '_blank', 'noopener'); } catch (e) { location.href = link; }
    toast('ERP 링크를 열었습니다 — 제출은 사장님이 직접 해 주세요.');
    return false;
  };
  window.rkRateErpCopy = function () {
    var plan = LAST && LAST.plan;
    var txt = plan ? ('협의 금액 ' + won(plan.ride.supply) + '원 · 사유: 계약 ' + plan.ride.off + '% 공제 후 만 원 단위 반올림') : '';
    if (!txt) { toast('먼저 견적을 계산해 주세요.'); return false; }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt);
      else { var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
      toast('복사했습니다 — ERP 3단계에 붙여넣으세요.');
    } catch (e) { toast(txt); }
    return false;
  };
  window.rkRateFillFromLast = function () {
    if (!LAST || !LAST.p) { toast('먼저 견적을 계산해 주세요.'); return false; }
    var r = fillEntry(LAST.p);
    toast(r.ok ? '관리자 [라이드청구] 작성 화면에 채웠습니다.' : '작성 내용을 저장해 두었습니다.');
    try { if (typeof window.tvAdminOpen === 'function') window.tvAdminOpen('inv'); } catch (e) {}
    return false;
  };
  window.rkRateErp = function (p) {
    var plan = calcPlan(p || {});
    LAST = { plan: plan, p: p || {} };
    showErpSheet(plan, p || {});
    return erpText(plan, p || {});
  };

  /* ──────────────────────────────────────────────────────────────────────────
     12-b. 생활·업무 규칙 (custom_rules) — 견적 말고도 날씨·도로·세무·행정·취향까지
     ────────────────────────────────────────────────────────────────────────── */
  function domainOf(t) {
    t = String(t || '');
    if (/날씨|기온|강수|미세먼지|황사|우산|눈길|빙판|태풍/.test(t)) return 'weather';
    if (/도로|정체|공사|통제|IC|나들목|고속도로|국도|터널|사고/.test(t)) return 'road';
    if (/세금|부가세|종소세|홈택스|신고|세금계산서|사업자|과세|면세/.test(t)) return 'tax';
    if (/행정|민원|시청|구청|주민센터|등록|허가|신청|서류|계약서/.test(t)) return 'admin';
    if (/단가|요금|견적|청구|정산|매출|회원|업체/.test(t)) return 'quote';
    if (/좋아|싫어|항상|앞으로|기본|말투|먼저|취향|습관/.test(t)) return 'preference';
    return 'life';
  }
  function parseRule(t) {
    var m;
    m = t.match(/(?:앞으로|이제부터|항상|기본으로|원칙으로)\s*(.{2,40}?)(?:은|는|이|가)\s*(.{2,40}?)(?:로|으로)?\s*(?:해|해줘|해라|하자|한다|하세요)/);
    if (m) return { key: m[1].trim(), value: m[2].trim(), domain: domainOf(t), kind: 'custom_rules' };
    m = t.match(/(.{2,40}?)\s*(?:할\s*때|하면|인\s*경우)(?:는|엔)?\s*(.{2,40}?)(?:로|으로)?\s*(?:해|해줘|해라|하자|한다)/);
    if (m) return { key: m[1].trim(), value: m[2].trim(), domain: domainOf(t), kind: 'custom_rules' };
    m = t.match(/(?:기억해|기억해\s*둬|적어\s*둬|저장해\s*둬)\s*[:\-]?\s*(.{2,40}?)\s*(?:=|→|는|은)\s*(.{2,40})$/);
    if (m) return { key: m[1].trim(), value: m[2].trim(), domain: domainOf(t), kind: 'custom_rules' };
    return null;
  }
  function addRule(r) {
    if (!r || !r.key || !r.value) return null;
    var list = loadCorr();
    for (var i = 0; i < list.length; i++) {
      if (list[i].kind === 'custom_rules' && list[i].from === r.key && (list[i].domain || 'any') === (r.domain || 'any')) {
        list[i].to = r.value; list[i].n = (list[i].n || 1) + 1; list[i].ts = nowIso(); saveCorr(list); return list[i];
      }
    }
    list.push({ from: r.key, to: r.value, kind: 'custom_rules', domain: r.domain || 'any', n: 1, ts: nowIso() });
    saveCorr(list);
    try {
      fetch(SRV + '/api/rates', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Rekka-Key': adminKey() }, cache: 'no-store',
        body: JSON.stringify({ action: 'rule', rule: { domain: r.domain || 'any', key: r.key, value: r.value, kind: 'custom_rules' }, who: 'app', ver: VER })
      }).catch(function () {});
    } catch (e) {}
    pushEvent('correction', { kind: 'custom_rules', domain: r.domain || 'any', from: r.key, to: r.value });
    return r;
  }
  function rulesText() {
    var list = loadCorr(), out = [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].kind !== 'custom_rules') continue;
      out.push('[' + (list[i].domain || 'any') + '] ' + list[i].from + ' → ' + list[i].to);
    }
    return out.join(' / ');
  }

  /* ──────────────────────────────────────────────────────────────────────────
     12-c. 문서 만들기 — 계산서·견적서·구난동의서를 계산해서 바로 채운다
     ────────────────────────────────────────────────────────────────────────── */
  var THEMES = {
    'modern-blue': { key: 'modern-blue', name: '모던 블루', head: '#1d4ed8', headText: '#ffffff', band: '#eff6ff', line: '#c7d2fe', text: '#0f172a', sub: '#475569', acc: '#1e40af' },
    'soft-red': { key: 'soft-red', name: '소프트 레드', head: '#b91c1c', headText: '#ffffff', band: '#fef2f2', line: '#fecaca', text: '#111827', sub: '#7f1d1d', acc: '#b91c1c' },
    'dark': { key: 'dark', name: '다크', head: '#0f172a', headText: '#f8fafc', band: '#1e293b', line: '#334155', text: '#f1f5f9', sub: '#cbd5e1', acc: '#38bdf8' },
    'light': { key: 'light', name: '라이트', head: '#0f766e', headText: '#ffffff', band: '#f0fdfa', line: '#99f6e4', text: '#0f172a', sub: '#334155', acc: '#0f766e' }
  };
  function themeOf(k) { return THEMES[String(k || '')] || THEMES['modern-blue']; }

  function calcSheetPayload(plan, p) {
    p = p || {};
    var f = p.f || {};
    return {
      sec: plan.sec, model: p.tons ? (p.tons + '톤') : '', carNo: String(p.plate || ''),
      route: (p.from || '') + (p.to ? (' → ' + p.to) : ''),
      km: plan.km || 0, load: (p.load == null ? '' : String(p.load)),
      hbN: 0, note: [p.memo || '', num(p.crane || plan.crane, 0) ? ('구난장비·크레인 ' + num(p.crane || plan.crane, 0) + '대 투입 · 확정 대수와 요금은 현장 확인 후 정합니다.') : ''].filter(Boolean).join(' '),
      etcCost: num(p.etc, 0), extras: [],
      night: !!f.night, holi: !!f.holiday, hwy: !!f.highway, wx: !!(f.rain || f.snow), special: !!f.special,
      crane: num(p.crane || plan.crane, 0) > 0, craneN: num(p.crane || plan.crane, 0),
      winch: num(p.winch || plan.winch, 0) > 0, winchN: num(p.winch || plan.winch, 0), handle: false
    };
  }
  function makeDoc(kind, p) {
    p = p || {};
    var plan = calcPlan(p);
    LAST = { plan: plan, p: p, kind: kind };
    kind = String(kind || 'calc');
    if (/동의서|구난동의/.test(kind)) {
      try {
        openCalculator();
        if (window.rkCalcFillSheet) window.rkCalcFillSheet(calcSheetPayload(plan, p));
        if (window.calcRender) window.calcRender();
        if (window.consentFromCalc) { window.consentFromCalc(); return '구난동의서에 방금 계산한 내역을 채워 열었습니다. 차주 서명과 현장 동의 녹음을 받아 주세요.'; }
        if (window.openConsent) { window.openConsent(); return '구난동의서를 열었습니다. 금액 ' + won(plan.est.supply) + '원을 확인해 주세요.'; }
      } catch (e) {}
      return '동의서 화면을 열지 못했습니다.';
    }
    if (/표준요금|계산서|요금표|calc/.test(kind)) {
      try {
        openCalculator();
        if (window.rkCalcFillSheet) window.rkCalcFillSheet(calcSheetPayload(plan, p));
        if (window.calcRender) window.calcRender();
        pushEvent('doc_save', { doc: 'calc', company: plan.companyId, total: plan.est.supply });
        return '표준요금계산서에 방금 계산한 내역을 채워 열었습니다 — 금액 ' + won(plan.est.supply) + '원(부가세 별도). 차량번호와 비고를 확인하고 저장·공유해 주세요.';
      } catch (e) { return '계산서 화면을 열지 못했습니다.'; }
    }
    /* 견적서·청구서 — 표(이미지)로 바로 만든다 */
    var rows = [];
    var lines = plan.est.lines || [];
    /* v791c — 계약 견적은 실제 견적서처럼 No.·품명·규격·수량·단가·공급가액 줄로,
       품목 순서(출동거리→기본견인→하체작업→…→구난장비→할증)를 그대로 보여 준다 */
    var _detail = false;
    for (var _di = 0; _di < lines.length; _di++) if (lines[_di] && lines[_di].q != null) { _detail = true; break; }
    var doc;
    if (_detail) {
      for (var _li = 0; _li < lines.length; _li++) {
        var _L = lines[_li] || {};
        rows.push([String(_li + 1), _L.k || '', _L.s || '',
          (_L.q == null ? '' : won(_L.q)), (_L.u == null ? '' : won(_L.u)), won(_L.v) + '원']);
      }
      doc = {
        title: (/청구/.test(kind) ? '청 구 서' : '견 적 서'),
        sub: (plan.company.name || '') + ' · ' + (p.member || '') + ' · ' + plan.sec + '구간 ' + (plan.work || '견인'),
        columns: ['No.', '품명', '규격', '수량', '단가', '공급가액'], rows: rows,
        note: '공급가 ' + won(plan.est.supply) + '원 · 부가세 ' + won(plan.est.vat) + '원 · 합계 ' + won(plan.est.total) + '원'
          + (plan.mode !== 'standard' ? (' · 라이드 청구 ' + won(plan.ride.supply) + '원 · 회원 정산 ' + won(plan.payout.amount) + '원') : '')
          + (p.memo ? ('  ' + p.memo) : '') + (plan.warn ? ('  ⚠ ' + plan.warn) : ''),
        theme: (p.theme || 'modern-blue')
      };
    } else {
      for (var i = 0; i < lines.length; i++) rows.push([lines[i].k, won(lines[i].v) + '원']);
      if (plan.mode !== 'standard') {
        rows.push(['회원 정산', won(plan.payout.amount) + '원']);
        rows.push(['라이드 청구(협의)', won(plan.ride.supply) + '원']);
      }
      rows.push(['합계(부가세 별도)', won(plan.est.supply) + '원']);
      rows.push(['합계(부가세 포함)', won(plan.est.total) + '원']);
      doc = {
        title: (/청구/.test(kind) ? '청 구 서' : '견 적 서'),
        sub: (plan.company.name || '') + ' · ' + (p.member || '') + ' · ' + plan.sec + '구간 ' + (plan.work || '견인'),
        columns: ['항목', '금액'], rows: rows,
        note: (p.memo || '') + (plan.warn ? ('  ⚠ ' + plan.warn) : ''),
        theme: (p.theme || 'modern-blue')
      };
    }
    pushEvent('doc_save', { doc: /청구/.test(kind) ? 'bill' : 'estimate', company: plan.companyId, total: plan.est.supply });
    showTableSheet(doc);
    return (doc.title.replace(/\s/g, '')) + '를 만들어 띄웠습니다 — ' + plan.sec + '구간 ' + (plan.work || '견인')
      + ', 합계 ' + won(plan.est.supply) + '원(부가세 별도, 포함 ' + won(plan.est.total) + '원). 색을 바꾸거나 칸을 고쳐서 저장·공유할 수 있습니다.';
  }

  /* ──────────────────────────────────────────────────────────────────────────
     12-d. 표 화면 — 색 테마 · 칸 직접 수정 · PNG/인쇄 · 견적서 변환
     ────────────────────────────────────────────────────────────────────────── */
  var TBL = null;
  function showTableSheet(doc) {
    styleOnce();
    TBL = { title: doc.title || '표', sub: doc.sub || '', columns: (doc.columns || []).slice(), rows: (doc.rows || []).map(function (r) { return r.slice(); }), note: doc.note || '', theme: doc.theme || 'modern-blue' };
    var el = $('rk78-tbl');
    if (!el) {
      el = document.createElement('div');
      el.id = 'rk78-tbl';
      el.style.cssText = 'position:fixed;inset:0;z-index:99998;background:#f1f5f9;overflow:auto;padding:10px 10px 26px;';
      (document.body || document.documentElement).appendChild(el);
    }
    el.hidden = false;
    tablePaint();
  }
  function tablePaint() {
    var el = $('rk78-tbl');
    if (!el || !TBL) return;
    var th = themeOf(TBL.theme), i, j, h = '';
    h += '<div class="rk78-wrap" style="background:#fff;border-color:' + th.line + ';">';
    h += '<div class="rk78-row2" style="justify-content:space-between;align-items:center;margin:0 0 8px;">'
      + '<b style="font-size:14px;color:' + th.acc + ';">' + esc(TBL.title) + '</b>'
      + '<button type="button" class="rk78-btn ghost" style="flex:0 0 auto;padding:6px 12px;" onclick="rkRateTblClose()">닫기</button></div>';
    h += '<div class="rk78-co">';
    for (var k in THEMES) if (THEMES.hasOwnProperty(k)) {
      h += '<button type="button" class="' + (TBL.theme === k ? 'on' : '') + '" onclick="rkRateTblTheme(\'' + k + '\')">' + THEMES[k].name + '</button>';
    }
    h += '</div>';
    h += '<div style="font-size:11px;font-weight:800;color:#475569;margin:2px 0 8px;">' + esc(TBL.sub) + '</div>';
    h += '<table id="rk78-table" style="width:100%;border-collapse:collapse;font-size:11.5px;">';
    h += '<thead><tr>';
    for (j = 0; j < TBL.columns.length; j++) {
      h += '<th style="background:' + th.head + ';color:' + th.headText + ';padding:7px 6px;border:1px solid ' + th.line + ';font-weight:900;">'
        + '<span contenteditable="true" data-c="' + j + '">' + esc(TBL.columns[j]) + '</span></th>';
    }
    h += '</tr></thead><tbody>';
    for (i = 0; i < TBL.rows.length; i++) {
      h += '<tr>';
      for (j = 0; j < TBL.columns.length; j++) {
        h += '<td style="background:' + (i % 2 ? th.band : '#ffffff') + ';color:' + th.text + ';padding:7px 6px;border:1px solid ' + th.line + ';font-weight:800;">'
          + '<span contenteditable="true" data-r="' + i + '" data-c="' + j + '">' + esc(TBL.rows[i][j] == null ? '' : TBL.rows[i][j]) + '</span></td>';
      }
      h += '</tr>';
    }
    h += '</tbody></table>';
    if (TBL.note) h += '<div class="rk78-memo">' + esc(TBL.note) + '</div>';
    h += '<div class="rk78-row2">'
      + '<button type="button" class="rk78-btn" onclick="rkRateTblAddRow()">＋ 줄 추가</button>'
      + '<button type="button" class="rk78-btn" onclick="rkRateTblAddCol()">＋ 칸 추가</button>'
      + '</div>';
    h += '<div class="rk78-row2">'
      + '<button type="button" class="rk78-btn go" onclick="rkRateTblSave()">PNG 저장</button>'
      + '<button type="button" class="rk78-btn" onclick="rkRateTblShare()">공유</button>'
      + '<button type="button" class="rk78-btn" onclick="rkRateTblPrint()">인쇄</button>'
      + '</div>';
    h += '<div class="rk78-note">칸을 직접 눌러 고치면 그대로 저장·출력됩니다. 표는 1599-4984 · 렉카연대 이름으로 나갑니다.</div>';
    h += '</div>';
    el.innerHTML = h;
    el.querySelectorAll('[contenteditable]').forEach(function (node) {
      node.addEventListener('input', function () {
        var c = Number(node.getAttribute('data-c')), r = node.getAttribute('data-r');
        var v = node.textContent || '';
        if (r == null) TBL.columns[c] = v;
        else { TBL.rows[Number(r)] = TBL.rows[Number(r)] || []; TBL.rows[Number(r)][c] = v; }
      });
    });
  }
  function drawTablePng(opts) {
    var th = themeOf(opts.theme), cols = opts.columns || [], rows = opts.rows || [];
    var W = 1080, P = 56, AW = W - P * 2;
    var cw = cols.length ? Math.floor(AW / cols.length) : AW;
    var rowH = 54, headH = 66, top = 190;
    var H = top + headH + rows.length * rowH + 190;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var x = cv.getContext('2d');
    x.fillStyle = (th.key === 'dark' ? '#0b1220' : '#ffffff'); x.fillRect(0, 0, W, H);
    x.fillStyle = th.head; x.fillRect(0, 0, W, 150);
    x.fillStyle = th.headText; x.font = '900 44px "Malgun Gothic","Apple SD Gothic Neo",sans-serif';
    x.fillText(String(opts.title || ''), P, 86);
    x.font = '800 24px "Malgun Gothic","Apple SD Gothic Neo",sans-serif';
    x.fillText(String(opts.sub || ''), P, 126);
    var y = top, i, j;
    for (i = 0; i < rows.length + 1; i++) {
      var isHead = i === 0, hh = isHead ? headH : rowH;
      for (j = 0; j < cols.length; j++) {
        var cx = P + j * cw;
        x.fillStyle = isHead ? th.head : (i % 2 ? th.band : (th.key === 'dark' ? '#111a2e' : '#ffffff'));
        x.fillRect(cx, y, cw, hh);
        x.strokeStyle = th.line; x.lineWidth = 2; x.strokeRect(cx, y, cw, hh);
        x.fillStyle = isHead ? th.headText : th.text;
        var val = isHead ? cols[j] : ((rows[i - 1] || [])[j] == null ? '' : rows[i - 1][j]);
        var t = String(val);
        /* v791c — 품명이 길면 글씨를 줄여 끝까지 보이게(예: 구난장비,크레인) */
        var _fs = isHead ? 26 : 24;
        x.font = (isHead ? '900 ' : '800 ') + _fs + 'px "Malgun Gothic","Apple SD Gothic Neo",sans-serif';
        while (x.measureText(t).width > cw - 22 && _fs > 13) {
          _fs -= 1;
          x.font = (isHead ? '900 ' : '800 ') + _fs + 'px "Malgun Gothic","Apple SD Gothic Neo",sans-serif';
        }
        while (x.measureText(t).width > cw - 22 && t.length > 2) t = t.slice(0, -2);
        x.fillText(t + (t.length < String(val).length ? '…' : ''), cx + 11, y + hh / 2 + 9);
      }
      y += hh;
    }
    if (opts.note) {
      x.fillStyle = th.sub; x.font = '700 20px "Malgun Gothic","Apple SD Gothic Neo",sans-serif';
      var note = String(opts.note);
      x.fillText(note.length > 60 ? note.slice(0, 60) + '…' : note, P, y + 34);
    }
    x.fillStyle = th.acc; x.font = '900 24px "Malgun Gothic","Apple SD Gothic Neo",sans-serif';
    x.textAlign = 'right'; x.fillText('렉카연대 · 1599-4984', W - P, H - 34); x.textAlign = 'left';
    return cv;
  }
  function tableFileName(ext) {
    var d = new Date();
    var s = d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2);
    return '렉카연대_' + String((TBL && TBL.title) || '표').replace(/\s/g, '') + '_' + s + '.' + (ext || 'png');
  }
  window.rkRateTblClose = function () { var el = $('rk78-tbl'); if (el) { el.hidden = true; el.innerHTML = ''; } TBL = null; return false; };
  window.rkRateTblTheme = function (k) { if (TBL) { TBL.theme = k; tablePaint(); } return false; };
  window.rkRateTblAddRow = function () {
    if (!TBL) return false;
    var r = []; for (var j = 0; j < TBL.columns.length; j++) r.push('');
    TBL.rows.push(r); tablePaint(); return false;
  };
  window.rkRateTblAddCol = function () {
    if (!TBL) return false;
    TBL.columns.push('열' + (TBL.columns.length + 1));
    for (var i = 0; i < TBL.rows.length; i++) TBL.rows[i].push('');
    tablePaint(); return false;
  };
  window.rkRateTblSave = function () {
    if (!TBL) return false;
    try {
      var cv = drawTablePng(TBL);
      var a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = tableFileName('png');
      document.body.appendChild(a); a.click(); a.remove();
      toast('표 PNG를 저장했습니다.');
      pushEvent('doc_save', { doc: 'table', theme: TBL.theme, rows: TBL.rows.length });
    } catch (e) { toast('이미지를 만들지 못했습니다.'); }
    return false;
  };
  window.rkRateTblShare = function () {
    if (!TBL) return false;
    try {
      var cv = drawTablePng(TBL), name = tableFileName('png');
      cv.toBlob(function (blob) {
        try {
          if (blob && navigator.canShare && navigator.canShare({ files: [new File([blob], name, { type: 'image/png' })] })) {
            navigator.share({ files: [new File([blob], name, { type: 'image/png' })], title: TBL.title });
          } else {
            var url = cv.toDataURL('image/png');
            var a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
            toast('공유 대신 PNG로 저장했습니다.');
          }
        } catch (e2) { toast('공유를 열지 못했습니다.'); }
      }, 'image/png');
    } catch (e) { toast('이미지를 만들지 못했습니다.'); }
    return false;
  };
  window.rkRateTblPrint = function () {
    if (!TBL) return false;
    try {
      var cv = drawTablePng(TBL), url = cv.toDataURL('image/png');
      var w = window.open('', '_blank');
      if (!w) { toast('팝업이 막혀 있습니다.'); return false; }
      w.document.write('<html><head><meta name="viewport" content="width=device-width"><title>' + esc(TBL.title) + '</title></head>'
        + '<body style="margin:0"><img src="' + url + '" style="width:100%" onload="window.print()"></body></html>');
      w.document.close();
    } catch (e) { toast('인쇄 창을 열지 못했습니다.'); }
    return false;
  };
  window.rkRateTable = function (doc) { showTableSheet(doc || {}); return true; };

  /* ── 사진(손글씨 확인서·메모·종이 표) → 표 데이터 ── */
  function tableFromPhoto(dataUrl, cb) {
    fetch(SRV + '/api/vision', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
      body: JSON.stringify({ image: dataUrl, mode: 'table', appMode: 'tow' })
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.ok && j.result) {
        var res = j.result;
        var doc = { title: res.title || '확인서', sub: '사진에서 그대로 읽음', columns: res.columns || ['항목', '내용'], rows: res.rows || [], note: res.note || (res.total ? ('합계 ' + res.total) : ''), theme: 'modern-blue' };
        pushEvent('table_read', { rows: doc.rows.length, cols: doc.columns.length });
        showTableSheet(doc);
        if (cb) cb(doc);
      } else { toast('표를 읽지 못했습니다. 사진을 다시 찍어 주세요.'); if (cb) cb(null); }
    })['catch'](function () { toast('표를 읽지 못했습니다.'); if (cb) cb(null); });
  }
  window.rkRateTablePhoto = function () {
    var inp = $('rk78-photo');
    if (!inp) {
      inp = document.createElement('input');
      inp.type = 'file'; inp.accept = 'image/*'; inp.id = 'rk78-photo'; inp.style.display = 'none';
      inp.addEventListener('change', function () {
        var f = inp.files && inp.files[0]; if (!f) return;
        var fr = new FileReader();
        fr.onload = function () { tableFromPhoto(String(fr.result || '')); };
        fr.readAsDataURL(f);
      });
      (document.body || document.documentElement).appendChild(inp);
    }
    try { inp.value = ''; inp.click(); } catch (e) {}
    return false;
  };

  /* ──────────────────────────────────────────────────────────────────────────
     12-e. 권한 — ① 손님 모드 ② 4984 총괄 관리자 ③ 총괄이 임명한 협력사
        사장님 확정(2026-12-18): "그렇게 구분시켜" + "내가 관리자로 임명하고 계약한 사람에게만 적용"
        · 손님  : 견인·국토부 표준요금·계산서·동의서·표. 계약단가·정산·결재·채널은 안 보인다.
        · 총괄(4984, 목인수): 전부.
        · 협력사: 총괄이 코드를 발급해 임명한 사람만 — 자기 업체 단가·서류 자동화까지.
     ────────────────────────────────────────────────────────────────────────── */
  var LS_STAFF = 'rk_staff_v787';
  function loadStaff() { var a = readLS(LS_STAFF, []); return (a instanceof Array) ? a : []; }
  function saveStaff(a) { writeLS(LS_STAFF, (a instanceof Array) ? a : []); }
  function ownerKey() {
    try {
      var k = (typeof window.admKey === 'function' && window.admKey()) || '';
      if (k) return k;
      var c = readLS('rk_staff_code_v787', '');
      return c ? String(c) : '';
    } catch (e) { return ''; }
  }
  function roleNow() {
    var k = ownerKey();
    if (!k) return { role: 'guest', name: '손님', label: '손님 모드' };
    if (k === '4984') return { role: 'owner', name: '목인수', label: '총괄 관리자' };
    var st = loadStaff();
    k = String(k).trim().toUpperCase();
    for (var i = 0; i < st.length; i++) {
      if (st[i] && String(st[i].code).toUpperCase() === k) {
        return { role: 'staff', name: st[i].name || '협력사', company: st[i].company || '', perms: st[i].perms || ['rate', 'doc'], label: '협력사' };
      }
    }
    return { role: 'guest', name: '손님', label: '손님 모드' };
  }
  /* cap: quote(요금·견적) · doc(문서) · table(표/사진) · rate(계약단가) · pay(정산·결재) · erp · channel(홈페이지·블로그) */
  var GUEST_CAPS = { quote: 1, doc: 1, table: 1 };
  function can(cap) {
    var r = roleNow();
    if (r.role === 'owner') return true;
    if (r.role === 'staff') {
      if (cap === 'channel' || cap === 'pay') return false;
      var p = r.perms || [];
      return p.indexOf(cap) >= 0 || p.indexOf('all') >= 0 || cap === 'quote' || cap === 'table';
    }
    return !!GUEST_CAPS[cap];
  }
  function denyText(cap) {
    if (cap === 'pay') return '정산·결재는 4984 관리자 인증이 있어야 보여 드립니다. 관리자 비밀번호를 넣으시면 바로 정리해 드릴게요.';
    if (cap === 'rate') return '계약단가는 4984 관리자(또는 총괄이 임명한 협력사)만 다룰 수 있습니다. 일반 고객에게는 국토교통부 표준요금으로 안내합니다.';
    if (cap === 'erp') return '라이드 ERP 등록은 4984 관리자 인증 후에 안내해 드립니다.';
    if (cap === 'channel') return '홈페이지·블로그·채널 관리는 총괄 관리자만 다룹니다.';
    return '이 기능은 관리자 인증이 필요합니다.';
  }
  function staffAdd(code, name, company, perms) {
    /* 사장님 확정(2026-12-18 "ㅇㅇ") — 총괄 관리자가 발급하는 전용 계약 코드 RK-XXXX 만 인정한다 */
    code = String(code || '').trim().toUpperCase().replace(/\s/g, '');
    if (!/^RK-[A-Z0-9]{4}$/.test(code)) return null;
    var a = loadStaff(), hit = null;
    for (var i = 0; i < a.length; i++) if (a[i].code === code) { hit = a[i]; break; }
    var rec = { code: code, name: String(name || '').slice(0, 20), company: String(company || '').slice(0, 24), perms: perms || ['rate', 'doc'], ts: nowIso() };
    if (hit) { rec.ts = hit.ts; a[i] = rec; } else a.push(rec);
    saveStaff(a);
    pushEvent('rate_set', { action: 'staff_add', name: rec.name, company: rec.company });
    return rec;
  }
  function staffDel(code) { var a = loadStaff().filter(function (x) { return x && x.code !== code; }); saveStaff(a); return a.length; }

  /* ──────────────────────────────────────────────────────────────────────────
     13. 바깥에 내주는 손잡이
     ────────────────────────────────────────────────────────────────────────── */
  window.rkRate = {
    ver: VER, schema: 'rk-sync/v1',
    doc: loadDoc, save: saveDoc, companies: function () { return loadDoc().companies; },
    active: activeCompany, pick: setActive, list: companyListText,
    calc: calcPlan, calcEntry: calcEntry, fill: fillEntry, plan: calcPlan,
    cmd: command, parse: parseQuote, intent: intentOf,
    fix: applyCorr, corr: loadCorr, addCorr: addCorr,
    rules: { list: loadCorr, add: addRule, parse: parseRule, text: rulesText, domain: domainOf },
    who: roleNow, can: can, staff: { list: loadStaff, add: staffAdd, del: staffDel },
    make: makeDoc, table: window.rkRateTable, tablePhoto: window.rkRateTablePhoto, png: drawTablePng,
    themes: THEMES,
    pay: { summary: paySummary, set: paySet, text: payText },
    erp: { text: erpText, open: window.rkRateErp, html: erpGuideHtml },
    sync: { pull: pullDoc, push: function () { saveDoc(); }, event: pushEvent },
    stdFee: stdFee, FEE: FEE, standardBasis: STANDARD_BASIS, surchargeRates: SURCHARGE_RATES, holidays: KR_HOLIDAYS, specialVehicleTypes: SPECIAL_VEHICLE_TYPES, detectSpecialVehicle: detectSpecialVehicle, autoSurcharge: autoSurcharge, last: function () { return LAST; },
    unload: { perHour: 50000, of: function (co) { return num((co || activeCompany()).unloadPerHour, 50000); } },
    items: function (co) { var c = co || activeCompany(); return (c && c.items) ? c.items : rideCompany().items; }
  };
  window.rkRateCalcEntry = calcEntry;

  /* 글(채팅)로 들어오는 명령 — respond() 맨 앞에서 부른다 */
  (function hookSmart() {
    var prev = window.rkSmartCmd;
    window.rkSmartCmd = function (text, src) {
      try {
        var out = command(text);
        if (out) {
          try {
            if (typeof window.say === 'function') window.say(out);
            else if (typeof window.tvSay === 'function') window.tvSay(out, { quietBub: true });
          } catch (e) {}
          return true;
        }
      } catch (e0) {}
      if (typeof prev === 'function') { try { return prev.apply(this, arguments); } catch (e1) {} }
      return false;
    };
  })();

  /* 관리자 화면이 그려질 때 단가표를 얹는다(모듈이 늦게 실려도 계속 시도) */
  (function hookRender() {
    var tries = 0;
    var t = setInterval(function () {
      tries++;
      try {
        if (window.admInvRender && !window.admInvRender.__v787) {
          var orig = window.admInvRender;
          var w = function (list) {
            var r = orig.apply(this, arguments);
            try { mountPanel(list); } catch (e) {}
            return r;
          };
          w.__v787 = 1;
          window.admInvRender = w;
        }
        if (window.admInvRender && window.admInvRender.__v787) { clearInterval(t); }
      } catch (e) {}
      if (tries > 120) clearInterval(t);
    }, 500);
  })();

  /* 처음 한 번 서버에서 단가표·교정 사전을 당겨 온다 */
  try { setTimeout(function () { pullDoc(); }, 1500); } catch (e) {}
})();
