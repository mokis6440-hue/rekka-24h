#!/usr/bin/env python3
# v788 — 적재물 수습·캠프 하차(시간당 50,000원) 단가·계산·문장 인식·화면 반영
# 사장님 지시(2026-12-18): "긴급출동서비스 표에보면 경유지 봉동캠프 적재물하차 h/5만원"
import sys

P = 'assets/rk-rate-v787.js'
s = open(P, encoding='utf-8').read()
orig = s


def rep(old, new, cnt=1):
    global s
    assert s.count(old) == cnt, ('anchor %dx (want %d): %r' % (s.count(old), cnt, old[:70]))
    s = s.replace(old, new, cnt)


# ── 머리말 · 판본 ───────────────────────────────────────────────────────────
rep("""   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var VER = 'v787';""",
    """   ──────────────────────────────────────────────────────────────────────────────
   v788 (사장님 지시 2026-12-18): "긴급출동서비스 표에 보면 경유지 봉동캠프 적재물하차 h/5만원
   · 윙열린상태 적재물 실려 있음을 구분"
     ① 적재물 수습·캠프 하차 = 시간당 50,000원(unloadPerHour · unload_per_hour)
        레키가 "봉동캠프 하차 1시간"을 받으면 그대로 견적에 더한다 — 할증 대상 소계에 포함.
        (426,500 + 50,000 = 476,500 → 할증 60% 285,900 → 공급 762,400 · 청구 690,000)
     ② 윙이 열린 사진에 화물(팔레트·박스)이 실려 있으면 적재물 운송(톤수 확인)과
        캠프 경유 하차 여부를 함께 판독한다(worker.js /api/vision · 판독 결과 줄).
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var VER = 'v788';""")

# ── 라이드(쿠팡) 계약 단가 — 캠프 하차 시간당 ───────────────────────────────
rep("""      freeKm: 10, emptyKm: 3000, loadTon: 30000,
      surMax: 60, callMax: false /* 긴출(배터리·잠금)은 할증 상한 예외 */,""",
    """      freeKm: 10, emptyKm: 3000, loadTon: 30000,
      unloadPerHour: 50000, unloadPlace: '봉동캠프',   /* v788 — 적재물 수습·캠프 하차 시간당 50,000원 */
      surMax: 60, callMax: false /* 긴출(배터리·잠금)은 할증 상한 예외 */,""")

rep("""        loadTon: 30000, emptyKm: 3000, freeKm: 10,
        callBase: 50000, tireBase: 30000,""",
    """        loadTon: 30000, emptyKm: 3000, freeKm: 10,
        unloadPerHour: 0,   /* v788 — 회원 정산에 하차비를 넣으려면 여기에 단가를 넣는다(기본 0 = 정산 제외) */
        callBase: 50000, tireBase: 30000,""")

rep("""      memo: '5구간 174,500 · km 6,000 · 8.5톤=5구간 · 출동 3,000(10km 초과) · 적재 30,000/톤 · '
        + '할증 상한 60%(긴출은 상한 예외) · 공급가 10% 공제 후 만 원 반올림 · 회원 정산 단가 포함'""",
    """      memo: '5구간 174,500 · km 6,000 · 8.5톤=5구간 · 출동 3,000(10km 초과) · 적재 30,000/톤 · '
        + '경유지 캠프 적재물 하차 50,000/시간(할증 대상 소계 포함) · '
        + '할증 상한 60%(긴출은 상한 예외) · 공급가 10% 공제 후 만 원 반올림 · 회원 정산 단가 포함'""")

rep("return { v: 787, schema: 'rk-sync/v1', active: 'ride',",
    "return { v: 788, schema: 'rk-sync/v1', active: 'ride',")
rep("      if (!d.v) d.v = 787;", "      if (!d.v) d.v = 788;")

# ── 계산 — 캠프 하차 시간 ───────────────────────────────────────────────────
rep("""     p = { company, work, tons, sec, km, empty, load, toll, etc, f:{night,holiday,rain,snow,highway,special}, memberRate }""",
    """     p = { company, work, tons, sec, km, empty, load, toll, etc, unload, unloadPlace,
           f:{night,holiday,rain,snow,highway,special}, memberRate }
     v788 — unload = 경유지(캠프) 적재물 하차 시간(시간 단위, 30분이면 0.5) · unloadPlace = 캠프 이름""")

rep("""    var km = num(p.km), empty = num(p.empty), load = num(p.load), toll = num(p.toll), etc = num(p.etc);""",
    """    var km = num(p.km), empty = num(p.empty), load = num(p.load), toll = num(p.toll), etc = num(p.etc);
    /* v788 — 적재물 수습·캠프 하차는 시간당 단가 × 시간. 0.5시간(30분)도 받는다 */
    var unload = Math.max(0, num(p.unload));
    var unloadPlace = String(p.unloadPlace || '캠프').trim() || '캠프';
    var unloadRate = num(co.unloadPerHour, 0);
    var unloadAmt = (unload > 0 && unloadRate > 0) ? Math.round(unload * unloadRate) : 0;""")

# 표준(국토부) — 하차는 표준요금표에 없는 현장 작업비라 할증 없이 실비로 더한다
rep("""      if (pctUse > 0) {
        var sv = round100(raw * pctUse / 100);
        lines.push({ k: '할증 ' + pctUse + '%', v: sv });
        raw += sv;
      }
      if (toll) { raw += toll; lines.push({ k: '실비(통행료)', v: toll }); }""",
    """      if (pctUse > 0) {
        var sv = round100(raw * pctUse / 100);
        lines.push({ k: '할증 ' + pctUse + '%', v: sv });
        raw += sv;
      }
      /* v788 — 캠프 적재물 하차는 국토부 표준요금표에 없는 현장 작업비 — 표준요금에는 할증을 붙이지 않는다 */
      if (unloadAmt) { lines.push({ k: unloadPlace + ' 적재물 하차 ' + unload + '시간', v: unloadAmt, note: '표준요금 외 현장 작업비' }); raw += unloadAmt; }
      if (toll) { raw += toll; lines.push({ k: '실비(통행료)', v: toll }); }""")

rep("""        km: km, empty: empty, load: load, pct: pctUse,
        est: { supply: sSupply,""",
    """        km: km, empty: empty, load: load, pct: pctUse,
        unload: unload, unloadPlace: unloadPlace, unloadAmt: unloadAmt,
        est: { supply: sSupply,""")

# 업체 계약 단가 — 하차비를 할증 대상 소계에 포함한다
rep("""      if (load > 0 && num(co.loadTon, 0)) { var lv = Math.round(load * num(co.loadTon, 0)); lines.push({ k: '적재 ' + load + '톤', v: lv }); raw += lv; }
      if (pctUse > 0) {""",
    """      if (load > 0 && num(co.loadTon, 0)) { var lv = Math.round(load * num(co.loadTon, 0)); lines.push({ k: '적재 ' + load + '톤', v: lv }); raw += lv; }
      /* v788 — 경유지(캠프) 적재물 하차 — 할증 대상 소계에 포함한다(사장님 확정: 하차 1시간 50,000) */
      if (unloadAmt) { lines.push({ k: unloadPlace + ' 적재물 하차 ' + unload + '시간', v: unloadAmt }); raw += unloadAmt; }
      if (pctUse > 0) {""")

# 회원 정산 — 단가를 넣어 둔 업체만 반영(기본 0)
rep("""      if (load > 0 && num(m.loadTon, 0)) { var ml = load * num(m.loadTon, 0); praw += ml; pl.push({ k: '적재 ' + load + '톤', v: ml }); }""",
    """      if (load > 0 && num(m.loadTon, 0)) { var ml = load * num(m.loadTon, 0); praw += ml; pl.push({ k: '적재 ' + load + '톤', v: ml }); }
      /* v788 — 하차비는 회원 정산 단가에 값이 있을 때만 더한다(기본 0 = 예전 정산 금액 그대로) */
      if (unload > 0 && num(m.unloadPerHour, 0)) { var mu = Math.round(unload * num(m.unloadPerHour, 0)); praw += mu; pl.push({ k: unloadPlace + ' 적재물 하차 ' + unload + '시간', v: mu }); }""")

rep("""      km: km, empty: empty, load: load, pct: pctUse, pctRaw: pct,
      est: { supply: estSupply,""",
    """      km: km, empty: empty, load: load, pct: pctUse, pctRaw: pct,
      unload: unload, unloadPlace: unloadPlace, unloadAmt: unloadAmt,
      est: { supply: estSupply,""")

# ── 말로 정리 ───────────────────────────────────────────────────────────────
rep("""    if (plan.load) cond.push('적재 ' + plan.load + '톤');""",
    """    if (plan.load) cond.push('적재 ' + plan.load + '톤');
    if (plan.unload) cond.push(plan.unloadPlace + ' 하차 ' + plan.unload + '시간');""")

# ── 작성 화면에 채우기 ─────────────────────────────────────────────────────
rep("""      load: p.load == null ? '' : String(p.load),""",
    """      load: p.load == null ? '' : String(p.load),
      unload: p.unload == null ? '' : String(p.unload),      /* v788 — 캠프 하차 시간 */
      unloadPlace: p.unloadPlace || '',                     /* v788 — 경유지 이름(예: 봉동캠프) */""")

rep("""      company: plan.companyId, work: plan.work, sec: plan.sec,
      km: plan.km, empty: plan.empty, load: plan.load, pct: plan.pct,""",
    """      company: plan.companyId, work: plan.work, sec: plan.sec,
      km: plan.km, empty: plan.empty, load: plan.load, unload: plan.unload, pct: plan.pct,""")

rep("""      company: e.company || (loadDoc().active),
      work: e.work, tons: e.tons, sec: e.sec, km: e.km, empty: e.empty, load: e.load,
      toll: e.toll, etc: e.etc, memberRate: e.memberRate, f: e.f || {}""",
    """      company: e.company || (loadDoc().active),
      work: e.work, tons: e.tons, sec: e.sec, km: e.km, empty: e.empty, load: e.load,
      unload: e.unload, unloadPlace: e.unloadPlace,
      toll: e.toll, etc: e.etc, memberRate: e.memberRate, f: e.f || {}""")

# calcEntry 가 돌려주는 값에도 하차를 남긴다(작성 화면·장부가 같은 값을 쓰게)
rep("""      est: plan.est,
      warn: plan.warn,
      plan: plan
    };""",
    """      unload: plan.unload, unloadPlace: plan.unloadPlace, unloadAmt: plan.unloadAmt,
      est: plan.est,
      warn: plan.warn,
      plan: plan
    };""")

# ── 문장 알아듣기 ───────────────────────────────────────────────────────────
rep("""    var ldM = t.match(/적재\\s*(\\d+(?:\\.\\d+)?)\\s*(?:톤|t)?/);
    if (ldM) p.load = num(ldM[1]);""",
    """    var ldM = t.match(/적재\\s*(\\d+(?:\\.\\d+)?)\\s*(?:톤|t)?/);
    if (ldM) p.load = num(ldM[1]);
    /* v788 — 경유지 캠프 적재물 하차: "봉동캠프 하차 1시간" · "캠프에서 짐 내려 2시간" · "적재물 하차 30분"
       시간을 말하지 않으면 표(시간당) 기준 1시간으로 잡는다. */
    var wantsUnload = /하차/.test(t) && (/캠프/.test(t) || /경유지/.test(t) || /적재물\\s*(?:수습|하차)/.test(t));
    if (wantsUnload) {
      var cpM = t.match(/([가-힣A-Za-z0-9]{2,8}\\s?캠프)/);
      var ah = 1;
      var uhm = t.match(/하차(?:\\s*작업)?[^0-9]{0,6}(\\d+(?:\\.\\d+)?)\\s*(시간반|시간|h|분|시)/)
        || t.match(/(\\d+(?:\\.\\d+)?)\\s*(시간반|시간|h|분|시)[^0-9]{0,6}하차/);
      if (uhm) {
        ah = num(uhm[1]);
        if (/분/.test(uhm[2])) ah = ah / 60;
        if (/시간반/.test(uhm[2])) ah = ah + 0.5;
      }
      p.unload = Math.round(ah * 100) / 100;
      p.unloadPlace = cpM ? String(cpM[1]).replace(/\\s+/g, '') : '캠프';
    }""")

rep("""    if (/(견적|청구|정산|매출)/.test(t) && /(\\d+\\s*(?:톤|km|톤))/i.test(t)) return 'quote';
    return '';""",
    """    if (/(견적|청구|정산|매출)/.test(t) && /(\\d+\\s*(?:톤|km|톤))/i.test(t)) return 'quote';
    /* v788 — "봉동캠프 하차 1시간"·"적재물 수습 하차"만 말해도 견적 계산이다 */
    if (/(캠프|경유지|적재물)/.test(t) && /(하차|수습)/.test(t)) return 'quote';
    return '';""")

rep("""    if (!p.km && !p.empty && !p.load && !p.tons) return '';""",
    """    if (!p.km && !p.empty && !p.load && !p.tons && !p.unload) return '';""")

# ── 화면(단가표) ───────────────────────────────────────────────────────────
rep("""    h += '<label>적재 톤당 단가<input id="rk78-load" type="text" inputmode="numeric" value="' + won(co.loadTon) + '"></label>';""",
    """    h += '<label>적재 톤당 단가<input id="rk78-load" type="text" inputmode="numeric" value="' + won(co.loadTon) + '"></label>';
    h += '<label>경유지 하차 시간당<input id="rk78-unload" type="text" inputmode="numeric" value="' + won(co.unloadPerHour) + '"></label>';""")

rep("""    h += '<label>적재 톤당<input id="rk78-ml" type="text" inputmode="numeric" value="' + won(m2.loadTon) + '"></label>';""",
    """    h += '<label>적재 톤당<input id="rk78-ml" type="text" inputmode="numeric" value="' + won(m2.loadTon) + '"></label>';
    h += '<label>경유지 하차 시간당<input id="rk78-mu" type="text" inputmode="numeric" value="' + won(m2.unloadPerHour) + '"></label>';""")

rep("""    co.loadTon = val('rk78-load', co.loadTon);""",
    """    co.loadTon = val('rk78-load', co.loadTon);
    co.unloadPerHour = val('rk78-unload', co.unloadPerHour == null ? 50000 : co.unloadPerHour);""")

rep("""    co.member.loadTon = val('rk78-ml', co.member.loadTon);""",
    """    co.member.loadTon = val('rk78-ml', co.member.loadTon);
    co.member.unloadPerHour = val('rk78-mu', co.member.unloadPerHour || 0);""")

# ── 시험 계산 ─────────────────────────────────────────────────────────────
rep("""    var p = { company: loadDoc().active, work: '견인', tons: '8.5', km: 26, empty: 19, load: 4, f: { night: true } };
    var pl = calcPlan(p);
    alert('시험 계산 — 8.5톤 ' + pl.sec + '구간 · 견인 26km · 출동 19km · 적재 4톤 · 야간\\n'""",
    """    var p = { company: loadDoc().active, work: '견인', tons: '8.5', km: 26, empty: 19, load: 4, unload: 1, unloadPlace: '봉동캠프', f: { night: true } };
    var pl = calcPlan(p);
    alert('시험 계산 — 8.5톤 ' + pl.sec + '구간 · 견인 26km · 출동 19km · 적재 4톤 · 캠프 하차 1시간 · 야간\\n'""")

# ── 손잡이 ────────────────────────────────────────────────────────────────
rep("""    stdFee: stdFee, FEE: FEE, last: function () { return LAST; }""",
    """    stdFee: stdFee, FEE: FEE, last: function () { return LAST; },
    unload: { perHour: 50000, of: function (co) { return num((co || activeCompany()).unloadPerHour, 50000); } }""")

assert s != orig
open(P, 'w', encoding='utf-8').write(s)
print('patched', P, len(orig), '->', len(s))
