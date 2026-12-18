#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# v791c — 4984 관리자(라이드청구) 작성 화면·견적서가 실전 품목(하체작업→구난장비)·단가·12톤이상을 그대로 쓰게
import sys

P = 'assets/boot/m91534.js'
s = open(P, encoding='utf-8').read()
orig = s


def rep(old, new, cnt=1):
    global s
    assert s.count(old) == cnt, ('anchor %dx (want %d): %r' % (s.count(old), cnt, old[:90]))
    s = s.replace(old, new, cnt)


# ── 회원 명부: 권청우(82가0293) ─────────────────────────────────────────────
rep("""    { name: '이기채', cars: '광주82바3764' },
    { name: '공규남', cars: '' }
  ];""",
    """    { name: '이기채', cars: '광주82바3764' },
    { name: '공규남', cars: '' },
    { name: '권청우', cars: '82가0293' }
  ];""")

# ── 작성 폼 초기값 ───────────────────────────────────────────────────────────
rep("""      work: '견인', tons: '', sec: '', km: '', empty: '', load: '', toll: '', etc: '',
      unload: '', unloadPlace: '',   /* v788 — 경유지(캠프) 적재물 하차 시간 · 캠프 이름 */
      member: '', supplyOver: '', memo: '', estNo: '', f: {}, photo: '', memberRate: 100""",
    """      work: '견인', tons: '', sec: '', km: '', empty: '', load: '', toll: '', etc: '',
      unload: '', unloadPlace: '',   /* v788 — 경유지(캠프) 적재물 하차 시간 · 캠프 이름 */
      /* v791c — 실전 품목: 하체작업(건·규격) · 크레인(대·단가) · 윈치 · 작업보조 · 특수장비 · 잔해물 */
      undercar: '', undercarName: '', crane: '', craneUnit: '', winch: '', assist: '',
      towingbar: '', rearAssist: '', debris: '',
      member: '', supplyOver: '', memo: '', estNo: '', f: {}, photo: '', memberRate: 100""")

# ── 폼 → 데이터 ──────────────────────────────────────────────────────────────
rep("""    if (v('adi-unload') !== undefined) d.unload = v('adi-unload');
    if (v('adi-unload-place') !== undefined) d.unloadPlace = v('adi-unload-place');""",
    """    if (v('adi-unload') !== undefined) d.unload = v('adi-unload');
    if (v('adi-unload-place') !== undefined) d.unloadPlace = v('adi-unload-place');
    /* v791c — 실전 품목 칸 */
    if (v('adi-undercar') !== undefined) d.undercar = v('adi-undercar');
    if (v('adi-undercar-name') !== undefined) d.undercarName = v('adi-undercar-name');
    if (v('adi-crane') !== undefined) d.crane = v('adi-crane');
    if (v('adi-crane-unit') !== undefined) d.craneUnit = v('adi-crane-unit');
    if (v('adi-winch') !== undefined) d.winch = v('adi-winch');
    if (v('adi-assist') !== undefined) d.assist = v('adi-assist');
    if (v('adi-towingbar') !== undefined) d.towingbar = v('adi-towingbar');
    if (v('adi-rearassist') !== undefined) d.rearAssist = v('adi-rearassist');
    if (v('adi-debris') !== undefined) d.debris = v('adi-debris');""")

# ── 자동 정산 안내문(품목 순서) ──────────────────────────────────────────────
rep("""      + (/긴출|배터리|충전|잠금|서비스|타이어|펑크/.test(String(d.work || ''))
          ? '공급가에서 10% 공제한 뒤 만원 단위로 반올림한 금액이 라이드 입금액입니다.'
          : '견인·구난 청구는 회원지급 + 마진으로 제안합니다. 실제 청구액이 다르면 위 [청구 공급가(직접)]에 넣으면 그 값으로 다시 계산합니다.')""",
    """      + (/긴출|배터리|충전|잠금|서비스|타이어|펑크/.test(String(d.work || ''))
          ? '공급가에서 10% 공제한 뒤 만원 단위로 반올림한 금액이 라이드 입금액입니다.'
          : '품목 순서는 출동거리 → 기본견인 → 하체작업 → 추가견인 → 적재물 → 구난장비 → 할증. 공급가에서 10% 공제 후 만 원 단위로 반올림한 금액이 라이드 입금액입니다.')""")

# ── 건에 담기 ────────────────────────────────────────────────────────────────
rep("""      load: d.load || '', toll: d.toll || '', etc: d.etc || '', f: d.f || {},
      unload: d.unload || '', unloadPlace: d.unloadPlace || '',   /* v788 — 캠프 하차 시간·경유지 */""",
    """      load: d.load || '', toll: d.toll || '', etc: d.etc || '', f: d.f || {},
      unload: d.unload || '', unloadPlace: d.unloadPlace || '',   /* v788 — 캠프 하차 시간·경유지 */
      undercar: d.undercar || '', undercarName: d.undercarName || '',
      crane: d.crane || '', craneUnit: d.craneUnit || '', winch: d.winch || '', assist: d.assist || '',
      towingbar: d.towingbar || '', rearAssist: d.rearAssist || '', debris: d.debris || '',""")

rep("""      unload: e.unload == null ? '' : e.unload, unloadPlace: e.unloadPlace || '',
      member: e.member, supplyOver: e.supplyOver, memo: e.memo, estNo: e.estNo, f: e.f || {},""",
    """      unload: e.unload == null ? '' : e.unload, unloadPlace: e.unloadPlace || '',
      undercar: e.undercar == null ? '' : e.undercar, undercarName: e.undercarName || '',
      crane: e.crane == null ? '' : e.crane, craneUnit: e.craneUnit || '', winch: e.winch == null ? '' : e.winch,
      assist: e.assist == null ? '' : e.assist, towingbar: e.towingbar == null ? '' : e.towingbar,
      rearAssist: e.rearAssist == null ? '' : e.rearAssist, debris: e.debris == null ? '' : e.debris,
      member: e.member, supplyOver: e.supplyOver, memo: e.memo, estNo: e.estNo, f: e.f || {},""")

# ── 작성 화면 입력칸·할증 칩 ─────────────────────────────────────────────────
rep("""      + '<label>캠프 하차(시간)<input id="adi-unload" type="text" inputmode="decimal" value="' + esc(d.unload) + '" onchange="adiSync();adiCalcShow()" placeholder="0"></label>'""",
    """      + '<label>캠프 하차(시간)<input id="adi-unload" type="text" inputmode="decimal" value="' + esc(d.unload) + '" onchange="adiSync();adiCalcShow()" placeholder="0"></label>'
      /* v791c — 실전 품목: 하체작업(건·규격) · 구난장비 크레인 · 윈치 · 작업보조 · 특수장비 · 잔해물 */
      + '<label>하체작업(건)<input id="adi-undercar" type="text" inputmode="numeric" value="' + esc(d.undercar) + '" onchange="adiSync();adiCalcShow()" placeholder="0"></label>'
      + '<label>하체 규격<input id="adi-undercar-name" type="text" value="' + esc(d.undercarName) + '" onchange="adiSync();adiCalcShow()" placeholder="액슬·단도리"></label>'
      + '<label>크레인(대)<input id="adi-crane" type="text" inputmode="numeric" value="' + esc(d.crane) + '" onchange="adiSync();adiCalcShow()" placeholder="0"></label>'
      + '<label>크레인 단가<input id="adi-crane-unit" type="text" inputmode="numeric" value="' + esc(d.craneUnit) + '" onchange="adiSync();adiCalcShow()" placeholder="804,800"></label>'
      + '<label>윈치(대)<input id="adi-winch" type="text" inputmode="numeric" value="' + esc(d.winch) + '" onchange="adiSync();adiCalcShow()" placeholder="0"></label>'
      + '<label>작업보조(명)<input id="adi-assist" type="text" inputmode="numeric" value="' + esc(d.assist) + '" onchange="adiSync();adiCalcShow()" placeholder="0"></label>'
      + '<label>특수장비(건)<input id="adi-towingbar" type="text" inputmode="numeric" value="' + esc(d.towingbar) + '" onchange="adiSync();adiCalcShow()" placeholder="0"></label>'
      + '<label>후방잔해물(건)<input id="adi-rearassist" type="text" inputmode="numeric" value="' + esc(d.rearAssist) + '" onchange="adiSync();adiCalcShow()" placeholder="0"></label>'
      + '<label>사고잔해물(건)<input id="adi-debris" type="text" inputmode="numeric" value="' + esc(d.debris) + '" onchange="adiSync();adiCalcShow()" placeholder="0"></label>'""")

rep("""      + '<div class="adi-chips">' + flagChip('night', '야간') + flagChip('holiday', '휴일') + flagChip('rain', '비')
      + flagChip('snow', '눈') + flagChip('highway', '고속도로') + flagChip('special', '특수용도형') + '</div>'""",
    """      + '<div class="adi-chips">' + flagChip('night', '야간') + flagChip('holiday', '휴일') + flagChip('rain', '비')
      + flagChip('snow', '눈') + flagChip('highway', '고속도로') + flagChip('special', '특수용도형')
      + flagChip('over12', '12톤이상') + flagChip('rearRisk', '후방견인위험') + '</div>'""")

# ── 견적서 줄: 레키·계약단가 엔진이 계산한 품목 줄(qLines)을 순서 그대로 ──────
rep("""  /* ══ ② 견적서 PNG ══ */
  function estLines(e) {
    var sup = Number(e.supply || 0), pct = surPct(e.memo);""",
    """  /* ══ ② 견적서 PNG ══ */
  function estLines(e) {
    /* v791c — 레키·계약단가 엔진(rk-rate)이 계산한 품목 줄(qLines)이 있으면
       실제 견적서처럼 그 순서(출동거리 → 기본견인 → 하체작업 → 추가견인 → 적재물 → 구난장비 → 할증)와
       규격·수량·단가를 그대로 쓴다. 장부(D25-xx)처럼 qLines 가 없는 건은 예전 계산으로 돌아간다. */
    if (e && e.qLines && e.qLines.length) {
      var out = [];
      for (var qi = 0; qi < e.qLines.length; qi++) {
        var L = e.qLines[qi] || {};
        var amt = Number(L.v != null ? L.v : L.a) || 0;
        if (!amt) continue;
        out.push({
          n: L.k || '항목', s: L.s || '',
          q: (L.q != null ? L.q : 1), u: (L.u != null ? L.u : amt), a: amt
        });
      }
      if (out.length) return out;
    }
    var sup = Number(e.supply || 0), pct = surPct(e.memo);""")

open(P, 'w', encoding='utf-8').write(s)
print('patched %s: %d -> %d bytes' % (P, len(orig), len(s)))
