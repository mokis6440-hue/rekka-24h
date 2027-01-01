/*! rk-v932-265engine.js — 265번 표준요금계산서(v932) 계산 엔진
 *  근거: 국토교통부 고시 「구난형 특수자동차 운임·요금표」(2020.10.1. 시행) 1~6쪽
 *  · 버전 표시: v932 · 265번 · 로컬 전용
 *  · 8가지 규칙 수리:
 *    ① 100km 초과 → 매 10km마다 가산   ② 야간/휴일 한 조항 30% · 그룹 상호배타
 *    ③ 회차비 = 하체작업비 + 10km 운임의 50% (보험사·공제조합 처리건 제외)
 *    ④ 10원 단위 4사5입 → 100원 단위    ⑤ 보관료 입고 후 72시간 이내 0원 차단
 *    ⑥ 승용·12인승 이하 승합 → 1구간 고정 · 크레인 4h 초과 불인정
 *    ⑦ 구난장비 위험물 노출·손상 +30% (단독 구난만 · 소계 ②)  ⑧ 윈치 ↔ 크레인 상호배타
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.RK932 = api;
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var VER = 'v932';
  var SEGS = [
    { label: '1구간', cap: '2.5톤 미만' },
    { label: '2구간', cap: '2.5~4톤' },
    { label: '3구간', cap: '4~8톤' },
    { label: '4구간', cap: '8~12톤' },
    { label: '5구간', cap: '12톤 이상' }
  ];
  /* 10~100km 견인운임 (5km 단위 표) — 원본 1쪽 · 1원 단위 일치 */
  var TOW = [
    [72200, 100300, 128000, 154400, 174500],
    [84000, 117000, 154600, 188300, 216200],
    [95600, 133800, 171300, 209600, 242500],
    [107400, 150500, 191500, 235300, 274100],
    [119100, 167200, 211600, 261000, 305700],
    [130900, 184000, 228700, 282800, 332600],
    [142700, 200700, 250000, 310000, 366000],
    [154400, 217500, 271200, 337100, 399400],
    [166200, 234200, 287600, 357900, 425100],
    [177900, 250900, 311500, 388500, 462600],
    [189700, 267700, 324400, 405000, 482900],
    [201500, 284300, 347200, 434000, 518700],
    [213200, 301000, 366600, 458800, 549200],
    [225000, 317800, 384400, 481500, 577200],
    [236700, 334500, 407200, 510600, 613000],
    [245000, 351200, 420500, 527600, 633900],
    [256600, 368000, 443300, 556700, 669700],
    [266400, 384700, 457400, 574600, 691800],
    [277800, 401500, 480500, 604200, 728200]
  ];
  var TOW_INC = [23500, 33500, 39200, 50000, 61500];        /* 100km 초과 매 10km마다 가산 (1쪽) */
  var CRANE = [163200, 243600, 374400, 528000, 804800];     /* 구난장비 기본 4시간 (2쪽) */
  var CRANE_OT = [40800, 60900, 93600, 132000, 201200];     /* 기본 4시간 초과 매 1시간 (2쪽) */
  var WINCH = [65300, 97400, 149800, 211200, 321900];       /* 윈치 — 구난장비사용료의 40% (3쪽) */
  var DOLLY = 77000;                                        /* 견인장비(돌리) 1회 (3쪽) */
  var BODY = [36800, 47700, 66100, 80600, 104000];          /* 하체작업비 (4쪽) */
  var STORE = [41600, 55500, 69400, 97100, 124800];         /* 보관료 1일당 — 72시간 경과 후 (5쪽) */
  var STORE_CAP = 500000;                                   /* 1회 보관료 총액 상한 (5쪽) */
  var STORE_FREE_H = 72;                                    /* 입고 후 72시간 이내 청구 불가 (5쪽) */
  var SAFETY = 15000, FLAME = 15000;                        /* 안전조치비 · 야간 불꽃신호기 (5쪽) */

  /* 할증 그룹 — 원본 3쪽 바: 같은 조항은 중복 금지, 다른 조항은 각각 가산 */
  var SUR = [
    { g: 'c1', k: 'wx', label: '기상특보', pct: 30, sub: '+30%' },
    { g: 'c2', k: 'night', label: '야간', pct: 30, sub: '+30%' },
    { g: 'c2', k: 'holi', label: '휴일', pct: 30, sub: '+30%' },
    { g: 'c3', k: 'special', label: '특수용도형', pct: 30, sub: '+30%' },
    { g: 'c4', k: 'haz', label: '위험물', pct: 100, sub: '+100%' },
    { g: 'c4', k: 'exp', label: '화약류', pct: 200, sub: '+200%' },
    { g: 'c4', k: 'rad', label: '방사선', pct: 300, sub: '+300%' },
    { g: 'c5', k: 'load30', label: '12t 적재', pct: 30, sub: '+30%' },
    { g: 'c6', k: 'hwy', label: '고속도로', pct: 10, sub: '+10%' },
    { g: 'turn', k: 'turn', label: '회차비', pct: 0, sub: '10km 50%' }
  ];
  var STATE3 = ['전복', '전도', '추락'];
  var DOLLY4 = ['4륜', '전륜', '후륜', '전자브레이크'];
  var ETC3 = [
    { k: 'ferry', label: '도선료' },
    { k: 'toll', label: '통행료' },
    { k: 'addon', label: '첨가물품비' }
  ];

  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function segClamp(s) { s = s | 0; return s < 0 ? 0 : (s > 4 ? 4 : s); }

  /* 10원 단위 4사5입 → 100원 단위 (3쪽 라) */
  function r4s5(n) { n = num(n); if (n <= 0) return 0; return Math.floor((n + 50) / 100) * 100; }

  function segOfWeight(t) {
    t = num(t);
    if (t < 2.5) return 0;
    if (t < 4) return 1;
    if (t < 8) return 2;
    if (t < 12) return 3;
    return 4;
  }

  /* 견인운임 — 100km 이하 5km 단위 올림, 100km 초과는 매 10km 마다 가산 (1쪽) */
  function towFor(km, seg) {
    km = num(km); seg = segClamp(seg);
    if (km <= 0) return { amount: 0, base: 0, inc: 0, units: 0, rounded: 0, over: false, row: -1 };
    if (km <= 100) {
      var rk = Math.ceil(km / 5) * 5; if (rk < 10) rk = 10; if (rk > 100) rk = 100;
      var row = Math.round(rk / 5) - 2; if (row < 0) row = 0; if (row > 18) row = 18;
      return { amount: TOW[row][seg], base: TOW[row][seg], inc: 0, units: 0, rounded: rk, over: false, row: row };
    }
    var units = Math.ceil((km - 100) / 10);                 /* 100km 초과 매 10km마다 (올림) */
    var inc = units * TOW_INC[seg];
    return { amount: TOW[18][seg] + inc, base: TOW[18][seg], inc: inc, units: units, rounded: km, over: true, row: 19 };
  }

  function parseDT(s) {
    var m = String(s == null ? '' : s).match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})(?:\D+(\d{1,2})\D*(\d{1,2})?)?/);
    if (!m) return null;
    return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0));
  }

  function surOf(k) { for (var i = 0; i < SUR.length; i++) if (SUR[i].k === k) return SUR[i]; return null; }
  function surGroupOf(k) { var s = surOf(k); return s ? s.g : ''; }

  /* 상태 정규화 — 그룹 상호배타 · 윈치↔크레인 · 승용 1구간 고정 · 회차 조건 */
  function normalize(S) {
    S = S || {};
    if (!S.sur || typeof S.sur !== 'object') S.sur = {};
    if (!S.etc || typeof S.etc !== 'object') S.etc = { ferry: 0, toll: 0, addon: 0 };
    /* 같은 그룹(야간↔휴일, 위험물↔화약류↔방사선) 안에서 하나만 — 먼저 켜진 것 우선 */
    var seen = {};
    SUR.forEach(function (c) {
      if (!S.sur[c.k]) return;
      if (seen[c.g]) { S.sur[c.k] = false; return; }
      seen[c.g] = c.k;
    });
    var hazOn = !!(S.sur.haz || S.sur.exp || S.sur.rad);
    if (hazOn && S.sur.load30) S.sur.load30 = false;       /* (4) ↔ (5) 중복 금지 */
    if (S.winch) { S.crane = false; }                      /* ⑧ 윈치만 사용 → 크레인 OFF */
    if (S.passenger) { S.seg = 0; S.craneOtHours = 0; }    /* ⑥ 승용·12인승 이하 승합 → 1구간 고정 */
    if (!S.crane) { S.craneOtHours = 0; S.hazExpose = false; }
    if (!S.body) { if (S.sur.turn) S.sur.turn = false; }
    if (!S.safety) S.flame = false;
    var km = num(S.km);
    if (S.sur.turn && (km > 0 || String(S.insCo == null ? '' : S.insCo).trim().length > 0)) S.sur.turn = false;  /* 회차비: 견인 없음 · 보험사 처리건 제외 */
    if (!S.dolly) S.dollyType = '';
    return S;
  }

  /* 계산 — nowMs 를 주면 보관료 경과시간 기준 시각(테스트 고정용) */
  function compute(S, nowMs) {
    S = normalize(S || {});
    var now = (nowMs == null) ? Date.now() : Number(nowMs);
    var seg = S.passenger ? 0 : segClamp(S.seg);
    var km = num(S.km);
    var tow = towFor(km, seg);
    var bodyOn = !!S.body;
    var bodyAmt = bodyOn ? BODY[seg] : 0;
    var safetyAmt = S.safety ? SAFETY : 0;
    var flameOk = !!(S.sur.night && S.sur.hwy);            /* 야간(20:00~06:00) + 고속도로·자동차전용도로 */
    var flameAmt = (S.safety && S.flame && flameOk) ? FLAME : 0;

    var pct = 0, activeSur = [], seenG = {};
    SUR.forEach(function (c) {
      if (c.g === 'turn') return;
      if (!S.sur[c.k]) return;
      if (seenG[c.g]) return;
      if (c.k === 'load30' && seg !== 4) return;            /* 12톤 이상(5구간)만 */
      seenG[c.g] = c.k; pct += c.pct; activeSur.push(c);
    });
    var surBase = tow.amount + bodyAmt + safetyAmt;
    var surAmt = (pct > 0 && surBase > 0) ? r4s5(surBase * pct / 100) : 0;

    /* 회차비 — 하체작업만 하고 견인 미운송: 하체작업비 + 10km 운임의 50% · 보험사(공제조합 포함) 처리건 제외 */
    var insGiven = String(S.insCo == null ? '' : S.insCo).trim().length > 0;
    var turnOn = !!S.sur.turn && tow.amount === 0 && !insGiven && bodyOn;
    var turnAdd = turnOn ? r4s5(TOW[0][seg] * 0.5) : 0;
    var turnAmt = turnOn ? (bodyAmt + turnAdd) : 0;
    var bodyPart = turnOn ? turnAmt : bodyAmt;            /* 회차비가 하체작업비를 포함한다(이중 합산 금지) */
    var sub1 = r4s5(tow.amount + bodyPart + safetyAmt + flameAmt + surAmt);

    /* ② 할증 미적용 */
    var craneOn = !!S.crane && !S.winch;                   /* ⑧ 상호배타 — 윈치가 켜지면 크레인 0 */
    var craneBase = craneOn ? CRANE[seg] : 0;
    var otBlocked = !!S.passenger;                         /* ⑥ 승용·12인승 이하 승합만 초과 불인정 (1톤 화물차는 허용) */
    var otHours = (craneOn && !otBlocked) ? Math.max(0, Math.min(23, Math.round(num(S.craneOtHours)))) : 0;
    var otAmt = craneOn ? CRANE_OT[seg] * otHours : 0;
    var hazAmt = (craneOn && S.hazExpose && tow.amount === 0) ? r4s5(craneBase * 0.3) : 0;   /* ⑦ 단독 구난 · 소계 ② */
    var craneAmt = craneBase + otAmt + hazAmt;
    var winchAmt = (S.winch && !craneOn) ? WINCH[seg] : 0;
    var dollyAmt = S.dolly ? DOLLY : 0;

    /* ⑤ 보관료 — 입고일시부터 72시간 경과 후 매 1일, 1회 500,000원 상한 */
    var hours = 0, days = 0, storeAmt = 0, storeCap = false, storeReady = false;
    if (S.store) {
      var t0 = parseDT(S.storeIn);
      hours = t0 ? Math.max(0, (now - t0.getTime()) / 3600000) : 0;
      storeReady = hours > STORE_FREE_H;
      if (storeReady) days = Math.ceil((hours - STORE_FREE_H) / 24);
      var raw = STORE[seg] * days;
      storeCap = raw > STORE_CAP;
      storeAmt = Math.min(raw, STORE_CAP);
    }
    var etc = { ferry: Math.max(0, Math.round(num(S.etc && S.etc.ferry))), toll: Math.max(0, Math.round(num(S.etc && S.etc.toll))), addon: Math.max(0, Math.round(num(S.etc && S.etc.addon))) };
    var etcAmt = etc.ferry + etc.toll + etc.addon;

    var sub2 = craneAmt + winchAmt + dollyAmt + storeAmt + etcAmt;
    var total = sub1 + sub2;

    return {
      seg: seg, segLabel: SEGS[seg].label, segCap: SEGS[seg].cap, km: km, tow: tow,
      bodyOn: bodyOn, bodyAmt: bodyAmt, safetyAmt: safetyAmt, flameOk: flameOk, flameAmt: flameAmt,
      pct: pct, activeSur: activeSur, surBase: surBase, surAmt: surAmt,
      insGiven: insGiven, turnOn: turnOn, turnAdd: turnAdd, turnAmt: turnAmt,
      sub1: sub1, craneOn: craneOn, craneBase: craneBase, otBlocked: otBlocked, otHours: otHours, otAmt: otAmt,
      hazAmt: hazAmt, craneAmt: craneAmt, winchAmt: winchAmt, dollyAmt: dollyAmt,
      storeOn: !!S.store, hours: hours, days: days, storeReady: storeReady, storeAmt: storeAmt, storeCap: storeCap,
      etc: etc, etcAmt: etcAmt, sub2: sub2, total: total
    };
  }

  /* 발행 전 확인 — 빠진 필수칸 */
  function missing(S, c) {
    c = c || compute(S);
    var miss = [];
    if (!String(S.carNo == null ? '' : S.carNo).trim()) miss.push('차량번호');
    var noTow = c.turnOn || (c.tow.amount === 0 && c.sub2 > 0);
    if (!noTow && !(num(S.km) > 0)) miss.push('견인거리');
    if (!c.insGiven && !c.turnOn) miss.push('보험사');
    return miss;
  }

  return {
    VER: VER, SEGS: SEGS, TOW: TOW, TOW_INC: TOW_INC, CRANE: CRANE, CRANE_OT: CRANE_OT, WINCH: WINCH,
    DOLLY: DOLLY, BODY: BODY, STORE: STORE, STORE_CAP: STORE_CAP, STORE_FREE_H: STORE_FREE_H,
    SAFETY: SAFETY, FLAME: FLAME, SUR: SUR, STATE3: STATE3, DOLLY4: DOLLY4, ETC3: ETC3,
    r4s5: r4s5, segOfWeight: segOfWeight, towFor: towFor, parseDT: parseDT,
    surOf: surOf, surGroupOf: surGroupOf, normalize: normalize, compute: compute, missing: missing
  };
});
