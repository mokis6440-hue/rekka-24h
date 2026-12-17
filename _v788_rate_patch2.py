#!/usr/bin/env python3
# v788 보완 — ① 일반 고객(국토부 표준)에도 캠프 하차 50,000원/시간 ② 예전 저장 단가표에 unloadPerHour 채우기
P = '/workspace/work/wt-v788/assets/rk-rate-v787.js'
s = open(P, encoding='utf-8').read()
orig = s


def rep(old, new):
    global s
    assert s.count(old) == 1, (s.count(old), old[:70])
    s = s.replace(old, new, 1)


rep("""      id: 'std', name: '일반 고객 · 국토부 표준요금', kind: 'standard',
      freeKm: 10, emptyKm: 0, loadTon: 0,""",
    """      id: 'std', name: '일반 고객 · 국토부 표준요금', kind: 'standard',
      freeKm: 10, emptyKm: 0, loadTon: 0,
      unloadPerHour: 50000, unloadPlace: '캠프',   /* v788 — 경유지 적재물 하차(표준요금 외 현장 작업비) */""")

# 예전에 저장해 둔 단가표에는 하차 단가가 없다 — 한 번 채워 준다(사장님이 단가표에서 고칠 수 있다)
rep("""      if (!has.std) d.companies.unshift(stdCompany());
      if (!has.ride) d.companies.push(rideCompany());
      if (!d.active) d.active = 'ride';""",
    """      if (!has.std) d.companies.unshift(stdCompany());
      if (!has.ride) d.companies.push(rideCompany());
      if (!d.active) d.active = 'ride';
      /* v788 — 예전 저장본에는 캠프 하차 단가가 없다: 표(시간당 50,000원) 값으로 한 번 채운다 */
      for (var mi = 0; mi < d.companies.length; mi++) {
        var mc = d.companies[mi];
        if (!mc) continue;
        if (mc.unloadPerHour == null) mc.unloadPerHour = 50000;
        if (!mc.unloadPlace) mc.unloadPlace = (mc.kind === 'standard' ? '캠프' : '봉동캠프');
        if (mc.member && mc.member.unloadPerHour == null) mc.member.unloadPerHour = 0;
      }""")

assert s != orig
open(P, 'w', encoding='utf-8').write(s)
print('ok', len(orig), '->', len(s))
