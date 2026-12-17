#!/usr/bin/env python3
# v788 — [라이드청구] 작성 화면에 «경유지(캠프) · 하차 시간» 칸을 넣어 레키가 계산한 하차비가
#        저장·수정할 때도 그대로 남게 한다(저장할 때 다시 계산하므로 칸이 없으면 50,000원이 사라진다).
P = '/workspace/work/wt-v788/assets/boot/m91534.js'
s = open(P, encoding='utf-8').read()
orig = s


def rep(old, new):
    global s
    assert s.count(old) == 1, (s.count(old), old[:70])
    s = s.replace(old, new, 1)


rep("""      work: '견인', tons: '', sec: '', km: '', empty: '', load: '', toll: '', etc: '',
      member: '', supplyOver: '', memo: '', estNo: '', f: {}, photo: '', memberRate: 100""",
    """      work: '견인', tons: '', sec: '', km: '', empty: '', load: '', toll: '', etc: '',
      unload: '', unloadPlace: '',   /* v788 — 경유지(캠프) 적재물 하차 시간 · 캠프 이름 */
      member: '', supplyOver: '', memo: '', estNo: '', f: {}, photo: '', memberRate: 100""")

rep("""    if (v('adi-load') !== undefined) d.load = v('adi-load');""",
    """    if (v('adi-load') !== undefined) d.load = v('adi-load');
    if (v('adi-unload') !== undefined) d.unload = v('adi-unload');
    if (v('adi-unload-place') !== undefined) d.unloadPlace = v('adi-unload-place');""")

rep("""      + '<label>적재(톤)<input id="adi-load" type="text" inputmode="decimal" value="' + esc(d.load) + '" onchange="adiSync();adiCalcShow()" placeholder="0"></label>'""",
    """      + '<label>적재(톤)<input id="adi-load" type="text" inputmode="decimal" value="' + esc(d.load) + '" onchange="adiSync();adiCalcShow()" placeholder="0"></label>'
      /* v788 — 경유지 캠프 적재물 하차: 시간을 넣으면 시간당 단가(라이드 50,000원)로 더해진다 */
      + '<label>경유지(캠프)<input id="adi-unload-place" type="text" value="' + esc(d.unloadPlace) + '" onchange="adiSync();adiCalcShow()" placeholder="봉동캠프"></label>'
      + '<label>캠프 하차(시간)<input id="adi-unload" type="text" inputmode="decimal" value="' + esc(d.unload) + '" onchange="adiSync();adiCalcShow()" placeholder="0"></label>'""")

rep("""      tons: e.tons, sec: e.sec, km: e.km, empty: e.empty, load: e.load, toll: e.toll, etc: e.etc,
      member: e.member, supplyOver: e.supplyOver, memo: e.memo, estNo: e.estNo, f: e.f || {},
      photo: e.photo || '', memberRate: e.memberRate""",
    """      tons: e.tons, sec: e.sec, km: e.km, empty: e.empty, load: e.load, toll: e.toll, etc: e.etc,
      unload: e.unload == null ? '' : e.unload, unloadPlace: e.unloadPlace || '',
      member: e.member, supplyOver: e.supplyOver, memo: e.memo, estNo: e.estNo, f: e.f || {},
      photo: e.photo || '', memberRate: e.memberRate""")

rep("""      load: d.load || '', toll: d.toll || '', etc: d.etc || '', f: d.f || {},""",
    """      load: d.load || '', toll: d.toll || '', etc: d.etc || '', f: d.f || {},
      unload: d.unload || '', unloadPlace: d.unloadPlace || '',   /* v788 — 캠프 하차 시간·경유지 */""")

assert s != orig
open(P, 'w', encoding='utf-8').write(s)
print('patched', P, len(orig), '->', len(s))
