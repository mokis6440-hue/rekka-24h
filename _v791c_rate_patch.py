#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# v791c — 실전 견적서 3장(사장님 확인 2026-12-18) 품목·단가·작업 순서 반영
#   · 품목 줄 순서: 출동거리 → 기본견인 → 하체작업 → 추가견인 → 적재물 → (캠프 하차) → 구난장비 → 할증
#   · 하체작업 104,000/건 · 작업보조 150,000 · 크레인 804,800 · 윈치 321,900 · 특수장비 400,000
#   · 후방캄보이/잔해물운송 288,500 · 사고차량잔해물 374,400/건 · 후방견인 위험할증 100%
#   · 12톤이상(적재 포함) → 5구간 기본견인 + 12톤이상 할증 30%
import sys

P = 'assets/rk-rate-v787.js'
s = open(P, encoding='utf-8').read()
orig = s


def rep(old, new, cnt=1):
    global s
    assert s.count(old) == cnt, ('anchor %dx (want %d): %r' % (s.count(old), cnt, old[:90]))
    s = s.replace(old, new, cnt)


# ── 머리말 · 판본 ───────────────────────────────────────────────────────────
rep("""    ② 윙이 열린 사진에 화물(팔레트·박스)이 실려 있으면 적재물 운송(톤수 확인)과
        캠프 경유 하차 여부를 함께 판독한다(worker.js /api/vision · 판독 결과 줄).
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var VER = 'v788';""",
    """    ② 윙이 열린 사진에 화물(팔레트·박스)이 실려 있으면 적재물 운송(톤수 확인)과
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

  var VER = 'v791c';""")

# ── 라이드 계약 단가 — 실전 품목·단가 ────────────────────────────────────────
rep("""      freeKm: 10, emptyKm: 3000, loadTon: 30000,
      unloadPerHour: 50000, unloadPlace: '봉동캠프',   /* v788 — 적재물 수습·캠프 하차 시간당 50,000원 */
      surMax: 60, callMax: false /* 긴출(배터리·잠금)은 할증 상한 예외 */,""",
    """      freeKm: 10, emptyKm: 3000, loadTon: 30000,
      unloadPerHour: 50000, unloadPlace: '봉동캠프',   /* v788 — 적재물 수습·캠프 하차 시간당 50,000원 */
      /* v791c — 실제 견적서 3장에서 확인한 실전 품목·단가 */
      items: {
        undercar: 104000, assist: 150000, crane: 804800, winch: 321900,
        towingbar: 400000, rearAssist: 288500, debris: 374400,
        rearRiskPct: 100, over12Pct: 30
      },
      surMax: 60, callMax: false /* 긴출(배터리·잠금)은 할증 상한 예외 */,""")

rep("""        loadTon: 30000, emptyKm: 3000, freeKm: 10,
        unloadPerHour: 0,   /* v788 — 회원 정산에 하차비를 넣으려면 여기에 단가를 넣는다(기본 0 = 정산 제외) */
        callBase: 50000, tireBase: 30000,""",
    """        loadTon: 30000, emptyKm: 3000, freeKm: 10,
        unloadPerHour: 0,   /* v788 — 회원 정산에 하차비를 넣으려면 여기에 단가를 넣는다(기본 0 = 정산 제외) */
        crane: 600000,      /* v791c — 구난장비 크레인 회원 정산(5구간 1대 600,000). 하체작업은 회원 정산 제외 */
        callBase: 50000, tireBase: 30000,""")

rep("""      memo: '5구간 174,500 · km 6,000 · 8.5톤=5구간 · 출동 3,000(10km 초과) · 적재 30,000/톤 · '
        + '경유지 캠프 적재물 하차 50,000/시간(할증 대상 소계 포함) · '
        + '할증 상한 60%(긴출은 상한 예외) · 공급가 10% 공제 후 만 원 반올림 · 회원 정산 단가 포함'""",
    """      memo: '5구간 174,500 · km 6,000 · 8.5톤=5구간 · 출동 3,000(10km 초과) · 적재 30,000/톤 · '
        + '경유지 캠프 적재물 하차 50,000/시간(할증 대상 소계 포함) · '
        + '하체작업 104,000/건 · 작업보조 150,000 · 크레인 5구간 804,800 · 윈치 321,900 · 특수장비 400,000 · '
        + '후방캄보이/잔해물운송 288,500 · 사고차량잔해물 374,400/건 · 후방견인 위험할증 100% · 12톤이상 할증 30% · '
        + '순서: 출동거리→기본견인→하체작업→추가견인→적재물→구난장비→할증 · '
        + '할증 상한 60%(긴출은 상한 예외) · 공급가 10% 공제 후 만 원 반올림 · 회원 정산 단가 포함'""")

# ── 예전 저장본에 새 품목 단가 채우기 ───────────────────────────────────────
rep("""      for (var mi = 0; mi < d.companies.length; mi++) {
        var mc = d.companies[mi];
        if (!mc) continue;
        if (mc.unloadPerHour == null) mc.unloadPerHour = 50000;
        if (!mc.unloadPlace) mc.unloadPlace = (mc.kind === 'standard' ? '캠프' : '봉동캠프');
        if (mc.member && mc.member.unloadPerHour == null) mc.member.unloadPerHour = 0;
      }""",
    """      for (var mi = 0; mi < d.companies.length; mi++) {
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
      }""")

# ── 할증 항목 이름 ───────────────────────────────────────────────────────────
rep("""  /* ──────────────────────────────────────────────────────────────────────────
     3. 계산 — 견적 · 라이드 청구 · 회원 정산 · 매출
     p = { company, work, tons, sec, km, empty, load, toll, etc, unload, unloadPlace,
           f:{night,holiday,rain,snow,highway,special}, memberRate }
     v788 — unload = 경유지(캠프) 적재물 하차 시간(시간 단위, 30분이면 0.5) · unloadPlace = 캠프 이름
     ────────────────────────────────────────────────────────────────────────── */""",
    """  /* ──────────────────────────────────────────────────────────────────────────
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
    if (f.rain) out.push('비 30%');
    if (f.snow) out.push('눈 30%');
    if (f.highway) out.push('고속도로 10%');
    if (f.special) out.push('특장 30%');
    if (over12) out.push('12톤이상 30%');
    return out;
  }""")

# ── calcPlan 입력부 ──────────────────────────────────────────────────────────
rep("""    var unloadRate = num(co.unloadPerHour, 0);
    var unloadAmt = (unload > 0 && unloadRate > 0) ? Math.round(unload * unloadRate) : 0;
    var isStd = co.kind === 'standard';
    var sec = String(p.sec || '') || (isStd ? stdSecOfTons(p.tons) : conSecOfTons(p.tons)) || '5';
    var free = num(co.freeKm, 10);
    var lines = [], raw = 0, i;
    var pct = 0;
    if (f.night) pct += 30;
    if (f.holiday) pct += 30;
    if (f.rain) pct += 30;
    if (f.snow) pct += 30;
    if (f.highway) pct += 10;
    if (f.special) pct += 30;
    var isCall = isCallWork(work), isTire = isTireWork(work);""",
    """    var unloadRate = num(co.unloadPerHour, 0);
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
    var isCall = isCallWork(work), isTire = isTireWork(work);""")

# ── 품목 줄 — 현장 작업 흐름 순서 ─────────────────────────────────────────────
rep("""    } else {
      lines.push({ k: sec + '구간 기본', v: num(csec.base, 0) });
      raw += num(csec.base, 0);
      if (km > free) { var xk = km - free, xv = Math.round(xk * num(csec.km, 0)); lines.push({ k: '견인 ' + xk + 'km', v: xv }); raw += xv; }
      if (empty > free && num(co.emptyKm, 0)) { var ek = empty - free, ev = Math.round(ek * num(co.emptyKm, 0)); lines.push({ k: '출동 ' + ek + 'km', v: ev }); raw += ev; }
      if (load > 0 && num(co.loadTon, 0)) { var lv = Math.round(load * num(co.loadTon, 0)); lines.push({ k: '적재 ' + load + '톤', v: lv }); raw += lv; }
      /* v788 — 경유지(캠프) 적재물 하차 — 할증 대상 소계에 포함한다(사장님 확정: 하차 1시간 50,000) */
      if (unloadAmt) { lines.push({ k: unloadPlace + ' 적재물 하차 ' + unload + '시간', v: unloadAmt }); raw += unloadAmt; }
      if (pctUse > 0) {
        var sv2 = Math.round(raw * pctUse / 100);
        lines.push({ k: '할증 ' + pctUse + '%' + (pct > cap ? '(상한 ' + cap + '%)' : ''), v: sv2 });
        raw += sv2;
      }
    }""",
    """    } else {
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
        var sv2 = Math.round(raw * pctUse / 100);
        lines.push({ k: '할증', s: pctUse + '%' + (pct > cap ? ('(상한 ' + cap + '%)') : ''), q: 1, u: sv2, v: sv2,
          note: surParts(f, over12).join(' + ') });
        raw += sv2;
      }
    }""")

# ── calcPlan 반환에 새 품목 남기기 ───────────────────────────────────────────
rep("""      unload: unload, unloadPlace: unloadPlace, unloadAmt: unloadAmt,
      est: { supply: estSupply, vat: Math.round(estSupply * vatRate / 100), total: estSupply + Math.round(estSupply * vatRate / 100), lines: lines },""",
    """      unload: unload, unloadPlace: unloadPlace, unloadAmt: unloadAmt,
      undercar: undercar, undercarName: undercarName, crane: crane, craneUnit: craneUnit, winch: winch,
      assist: assist, towingbar: towingbar, rearAssist: rearAssist, debris: debris, over12: over12, rearRisk: rearRisk,
      est: { supply: estSupply, vat: Math.round(estSupply * vatRate / 100), total: estSupply + Math.round(estSupply * vatRate / 100), lines: lines },""")

# ── 회원 정산 — 크레인 ────────────────────────────────────────────────────────
rep("""      if (unload > 0 && num(m.unloadPerHour, 0)) { var mu = Math.round(unload * num(m.unloadPerHour, 0)); praw += mu; pl.push({ k: unloadPlace + ' 적재물 하차 ' + unload + '시간', v: mu }); }
      if ((f.night || f.holiday || f.rain || f.snow) && num(m.surTow, 0)) { praw += num(m.surTow, 0); pl.push({ k: '야간·휴일·비·눈', v: num(m.surTow, 0) }); }""",
    """      if (unload > 0 && num(m.unloadPerHour, 0)) { var mu = Math.round(unload * num(m.unloadPerHour, 0)); praw += mu; pl.push({ k: unloadPlace + ' 적재물 하차 ' + unload + '시간', v: mu }); }
      /* v791c — 구난장비 크레인 회원 정산(5구간 1대 600,000). 하체작업·작업보조는 회원 정산 제외 */
      if (crane > 0 && num(m.crane, 0)) { var mcr = Math.round(crane * num(m.crane, 0)); praw += mcr; pl.push({ k: '구난장비,크레인', v: mcr }); }
      if ((f.night || f.holiday || f.rain || f.snow) && num(m.surTow, 0)) { praw += num(m.surTow, 0); pl.push({ k: '야간·휴일·비·눈', v: num(m.surTow, 0) }); }""")

# ── calcEntry ────────────────────────────────────────────────────────────────
rep("""    var plan = calcPlan({
      company: e.company || (loadDoc().active),
      work: e.work, tons: e.tons, sec: e.sec, km: e.km, empty: e.empty, load: e.load,
      unload: e.unload, unloadPlace: e.unloadPlace,
      toll: e.toll, etc: e.etc, memberRate: e.memberRate, f: e.f || {}
    });""",
    """    var plan = calcPlan({
      company: e.company || (loadDoc().active),
      work: e.work, tons: e.tons, sec: e.sec, km: e.km, empty: e.empty, load: e.load,
      unload: e.unload, unloadPlace: e.unloadPlace,
      undercar: e.undercar, undercarName: e.undercarName, crane: e.crane, craneUnit: e.craneUnit,
      winch: e.winch, assist: e.assist, towingbar: e.towingbar, rearAssist: e.rearAssist,
      debris: e.debris, rearRisk: e.rearRisk, over12: e.over12, gross: e.gross,
      toll: e.toll, etc: e.etc, memberRate: e.memberRate, f: e.f || {}
    });""")

rep("""      unload: plan.unload, unloadPlace: plan.unloadPlace, unloadAmt: plan.unloadAmt,
      est: plan.est,
      warn: plan.warn,
      plan: plan
    };""",
    """      unload: plan.unload, unloadPlace: plan.unloadPlace, unloadAmt: plan.unloadAmt,
      undercar: plan.undercar, undercarName: plan.undercarName, crane: plan.crane, craneUnit: plan.craneUnit,
      winch: plan.winch, assist: plan.assist, towingbar: plan.towingbar, rearAssist: plan.rearAssist,
      debris: plan.debris, over12: plan.over12, rearRisk: plan.rearRisk,
      est: plan.est,
      warn: plan.warn,
      plan: plan
    };""")

# ── 말로 정리 ───────────────────────────────────────────────────────────────
rep("""    } else {
      L.push('견적 합계 ' + won(plan.est.supply) + '원(부가세 별도).');""",
    """    } else {
      var _ord = [];
      for (var _oi = 0; _oi < (plan.est.lines || []).length; _oi++) {
        var _ln = plan.est.lines[_oi];
        _ord.push(_ln.k + (_ln.s ? ('(' + _ln.s + ')') : ''));
      }
      if (_ord.length) L.push('품목 순서 — ' + _ord.join(' → ') + '.');
      L.push('견적 합계 ' + won(plan.est.supply) + '원(부가세 별도).');""")

# ── 작성 화면에 채우기 ───────────────────────────────────────────────────────
rep("""      unload: p.unload == null ? '' : String(p.unload),      /* v788 — 캠프 하차 시간 */
      unloadPlace: p.unloadPlace || '',                     /* v788 — 경유지 이름(예: 봉동캠프) */
      toll: p.toll == null ? '' : String(p.toll),""",
    """      unload: p.unload == null ? '' : String(p.unload),      /* v788 — 캠프 하차 시간 */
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
      toll: p.toll == null ? '' : String(p.toll),""")

# ── 회원 명부에 권청우(82가0293) ─────────────────────────────────────────────
rep("""    { name: '이기채', cars: '광주82바3764' }, { name: '공규남', cars: '' }
  ];""",
    """    { name: '이기채', cars: '광주82바3764' }, { name: '공규남', cars: '' },
    { name: '권청우', cars: '82가0293' }
  ];""")

# ── 문장 알아듣기 — 구간·품목·12톤이상 ───────────────────────────────────────
rep("""    /* 톤수 */
    var tm = t.match(/(\\d+(?:\\.\\d+)?)\\s*(?:톤|t\\b|T\\b)/);
    if (tm) p.tons = tm[1];""",
    """    /* 톤수 */
    var tm = t.match(/(\\d+(?:\\.\\d+)?)\\s*(?:톤|t\\b|T\\b)/);
    if (tm) p.tons = tm[1];
    /* v791c — 구간: \"5구간\" */
    var scM = t.match(/([1-5])\\s*구간/);
    if (scM) p.sec = scM[1];""")

rep("""      p.unload = Math.round(ah * 100) / 100;
      p.unloadPlace = cpM ? String(cpM[1]).replace(/\\s+/g, '') : '캠프';
    }
    /* 할증 */""",
    """      p.unload = Math.round(ah * 100) / 100;
      p.unloadPlace = cpM ? String(cpM[1]).replace(/\\s+/g, '') : '캠프';
    }
    /* v791c — 실전 추가 품목 알아듣기
       하체작업(샤우드탈착,단도리 / 액슬·단도리 / 챔버작업외 · 건별 104,000)
       작업보조(기능인력 150,000) · 구난장비 크레인(804,800)·윈치(321,900) · 특수장비(400,000)
       후방캄보이,잔해물운송(288,500) · 사고차량잔해물(374,400/건) */
    if (/사고\\s*차량\\s*잔해물|잔해물\\s*(?:상|하차|처리)/.test(t)) {
      var dbM = t.match(/잔해물[^0-9]{0,8}(\\d+)\\s*(?:건|회|개)/);
      p.debris = dbM ? num(dbM[1]) : 1;
    }
    if (/후방\\s*캄보이|잔해물\\s*운송|앞축\\s*액슬|어셈블리/.test(t)) {
      var raM = t.match(/(?:후방\\s*캄보이|잔해물\\s*운송|앞축\\s*액슬|어셈블리)[^0-9]{0,8}(\\d+)\\s*(?:건|회|개)/);
      p.rearAssist = raM ? num(raM[1]) : 1;
    }
    if (/하체\\s*작업|하체|단도리|샤우드|샤프트|챔버/.test(t) && !/하체\\s*(?:없|안\\s*함|안\\s*해)/.test(t)) {
      var hcM = t.match(/(?:하체\\s*작업|하체|단도리|샤우드(?:\\s*탈착)?|액슬|샤프트|챔버)[^0-9]{0,12}(\\d+)\\s*(?:건|회|개)/);
      p.undercar = hcM ? num(hcM[1]) : 1;
      if (/샤우드/.test(t)) p.undercarName = '샤우드탈착,단도리';
      else if (/액슬|샤프트/.test(t)) p.undercarName = '액슬·단도리';
      else if (/챔버/.test(t)) p.undercarName = '챔버작업외';
      else p.undercarName = '단도리';
    }
    if (/크레인/.test(t)) {
      var crM = t.match(/크레인\\s*(\\d+)\\s*(?:대|회|건)/);
      p.crane = crM ? num(crM[1]) : 1;
      var crA = t.match(/크레인[^0-9]{0,6}([0-9][0-9,]{4,})/);
      if (crA) { var cu0 = num(crA[1]); if (cu0 >= 10000) p.craneUnit = cu0; }
    }
    if (/윈치/.test(t)) {
      var wnM = t.match(/윈치\\s*(\\d+)\\s*(?:대|회|건)/);
      p.winch = wnM ? num(wnM[1]) : 1;
    }
    if (/작업\\s*보조|기능\\s*인력/.test(t)) {
      var asM = t.match(/(?:작업\\s*보조|기능\\s*인력)[^0-9]{0,6}(\\d+)\\s*(?:명|건|회|개)/);
      p.assist = asM ? num(asM[1]) : 1;
    }
    if (/특수\\s*장비|토잉\\s*바|towing\\s*bar/i.test(t)) {
      var tbM = t.match(/(?:특수\\s*장비|토잉\\s*바|towing\\s*bar)[^0-9]{0,8}(\\d+)\\s*(?:건|회|개|대)/i);
      p.towingbar = tbM ? num(tbM[1]) : 1;
    }
    /* 할증 */""")

rep("""    if (/특장|특수용도|윙|탑차|크레인차/.test(t)) p.f.special = true;""",
    """    if (/특장|특수용도|윙|탑차|크레인차/.test(t)) p.f.special = true;
    /* v791c — 12톤이상(적재 포함) 할증 30% · 후방견인 위험할증 100% */
    if (/12\\s*톤\\s*(?:이상|초과)|적재\\s*(?:포함|중량)?\\s*12\\s*톤|총\\s*중량\\s*12\\s*톤|적재\\s*포함\\s*12/.test(t)) { p.f.over12 = true; p.over12 = true; }
    if (/후방\\s*견인[^\\n]{0,10}위험|위험\\s*할증/.test(t)) { p.f.rearRisk = true; p.rearRisk = true; }""")

# ── command 가드 ─────────────────────────────────────────────────────────────
rep("""    var p = parseQuote(t);
    if (!p.km && !p.empty && !p.load && !p.tons && !p.unload) return '';
    var pl = calcPlan(p);""",
    """    var p = parseQuote(t);
    if (!p.km && !p.empty && !p.load && !p.tons && !p.unload && !p.undercar && !p.crane && !p.winch
        && !p.assist && !p.towingbar && !p.rearAssist && !p.debris) return '';
    var pl = calcPlan(p);""")

# ── 견적서·청구서 표 — 품목·규격·수량·단가·공급가액 줄을 그대로 ──────────────
rep("""    /* 견적서·청구서 — 표(이미지)로 바로 만든다 */
    var rows = [];
    var lines = plan.est.lines || [];
    for (var i = 0; i < lines.length; i++) rows.push([lines[i].k, won(lines[i].v) + '원']);
    if (plan.mode !== 'standard') {
      rows.push(['회원 정산', won(plan.payout.amount) + '원']);
      rows.push(['라이드 청구(협의)', won(plan.ride.supply) + '원']);
    }
    rows.push(['합계(부가세 별도)', won(plan.est.supply) + '원']);
    rows.push(['합계(부가세 포함)', won(plan.est.total) + '원']);
    var doc = {
      title: (/청구/.test(kind) ? '청 구 서' : '견 적 서'),
      sub: (plan.company.name || '') + ' · ' + (p.member || '') + ' · ' + plan.sec + '구간 ' + (plan.work || '견인'),
      columns: ['항목', '금액'], rows: rows,
      note: (p.memo || '') + (plan.warn ? ('  ⚠ ' + plan.warn) : ''),
      theme: (p.theme || 'modern-blue')
    };
    pushEvent('doc_save', { doc: /청구/.test(kind) ? 'bill' : 'estimate', company: plan.companyId, total: plan.est.supply });
    showTableSheet(doc);
    return (doc.title.replace(/\\s/g, '')) + '를 만들어 띄웠습니다 — ' + plan.sec + '구간 ' + (plan.work || '견인')
      + ', 합계 ' + won(plan.est.supply) + '원(부가세 별도, 포함 ' + won(plan.est.total) + '원). 색을 바꾸거나 칸을 고쳐서 저장·공유할 수 있습니다.';""",
    """    /* 견적서·청구서 — 표(이미지)로 바로 만든다 */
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
    return (doc.title.replace(/\\s/g, '')) + '를 만들어 띄웠습니다 — ' + plan.sec + '구간 ' + (plan.work || '견인')
      + ', 합계 ' + won(plan.est.supply) + '원(부가세 별도, 포함 ' + won(plan.est.total) + '원). 색을 바꾸거나 칸을 고쳐서 저장·공유할 수 있습니다.';""")

# ── 표 PNG — 긴 품명은 글씨를 줄여 다 보이게 ─────────────────────────────────
rep("""        x.fillStyle = isHead ? th.headText : th.text;
        x.font = (isHead ? '900 ' : '800 ') + (isHead ? 26 : 24) + 'px \"Malgun Gothic\",\"Apple SD Gothic Neo\",sans-serif';
        var val = isHead ? cols[j] : ((rows[i - 1] || [])[j] == null ? '' : rows[i - 1][j]);
        var t = String(val);
        while (x.measureText(t).width > cw - 22 && t.length > 2) t = t.slice(0, -2);
        x.fillText(t + (t.length < String(val).length ? '…' : ''), cx + 11, y + hh / 2 + 9);""",
    """        x.fillStyle = isHead ? th.headText : th.text;
        var val = isHead ? cols[j] : ((rows[i - 1] || [])[j] == null ? '' : rows[i - 1][j]);
        var t = String(val);
        /* v791c — 품명이 길면 글씨를 줄여 끝까지 보이게(예: 구난장비,크레인) */
        var _fs = isHead ? 26 : 24;
        x.font = (isHead ? '900 ' : '800 ') + _fs + 'px \"Malgun Gothic\",\"Apple SD Gothic Neo\",sans-serif';
        while (x.measureText(t).width > cw - 22 && _fs > 13) {
          _fs -= 1;
          x.font = (isHead ? '900 ' : '800 ') + _fs + 'px \"Malgun Gothic\",\"Apple SD Gothic Neo\",sans-serif';
        }
        while (x.measureText(t).width > cw - 22 && t.length > 2) t = t.slice(0, -2);
        x.fillText(t + (t.length < String(val).length ? '…' : ''), cx + 11, y + hh / 2 + 9);""")

# ── 바깥 손잡이에 품목 단가 노출 ─────────────────────────────────────────────
rep("""    unload: { perHour: 50000, of: function (co) { return num((co || activeCompany()).unloadPerHour, 50000); } }""",
    """    unload: { perHour: 50000, of: function (co) { return num((co || activeCompany()).unloadPerHour, 50000); } },
    items: function (co) { var c = co || activeCompany(); return (c && c.items) ? c.items : rideCompany().items; }""")

open(P, 'w', encoding='utf-8').write(s)
print('patched %s: %d -> %d bytes' % (P, len(orig), len(s)))
