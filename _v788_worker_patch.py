#!/usr/bin/env python3
# v788 — 레키 두뇌(worker.js): ① 경유지 캠프 적재물 하차 시간당 50,000원 ② 윙 열린 사진의 적재물 실림 구분
changed = []
P = '/workspace/work/rekka-seo/worker/worker.js'
s = open(P, encoding='utf-8').read()
orig = s


def rep(old, new):
    global s
    assert s.count(old) == 1, (s.count(old), old[:80])
    s = s.replace(old, new, 1)


# ── ① 사진 판독 — 윙 열린 상태 · 적재물 실림 구분 ─────────────────────────
rep("""    '6-d) ★ 특수장비·제작장비 구난 (rigKind / rigLift / rigDetail)""",
    """    '6-e) ★ 윙 열린 상태 · 적재물 실림 구분 (wingOpen / cargoLoaded / campUnloadNeeded) — 사장님 지시(2026-12-18): "윙열린상태 적재물 실려 있음을 구분".',
    '   · wingOpen: true — 윙바디(윙) 문이 위로 올라가거나 옆으로 젖혀져 적재함 «안»이 보이는 사진. 윙이 닫혀 있으면 false.',
    '   · cargoLoaded: true — 그 적재함 안에 화물(팔레트·파렛트·박스·톤백·식품 상자·드럼·자재·철판)이 실제로 실려 있는 것이 보이면 true. 빈 적재함이면 false.',
    '   · ★ 윙 열림 + 적재물 실림 = 견인하는 화물차에 짐이 실린 채 옮기는 «적재물 운송» 건이다. 이때는 반드시 (1) 화물의 톤수를 확인해 적재물 중량을 summary 에 적고(예: "적재물 4톤 운송"), (2) 경유지(캠프·물류센터·창고)에서 하차가 필요한지 summary 에 "캠프 경유 하차 여부 확인"처럼 한 줄로 밝힌다. 톤수를 알 수 없으면 "적재물 있음(톤수 확인 필요)"라고 적는다.',
    '   · campUnloadNeeded: true — 경유지에서 적재물을 내리는 것으로 보이면(적재물 실림 + 도착지가 캠프·물류센터·창고이거나, 사람이 짐을 내리는 장면) true. 확실하지 않으면 false 로 두고 summary 에 "캠프 경유 하차 여부 확인 필요"라고 적는다.',
    '   · campUnloadHint: 경유지 이름을 글자로 읽을 수 있으면 "봉동캠프 하차 1시간"처럼 한 줄로. 이름을 모르면 "캠프 하차 1시간". 적재물 하차 요금은 1시간에 50,000원이다.',
    '   · 윙이 닫혀 있어도 적재물이 보이면 cargoLoaded 만 true. 짐을 사람이 옮기거나 내리는 장면이면 rescueSignals 에 "적재물 수습·하차"도 함께 넣는다.',
    '6-d) ★ 특수장비·제작장비 구난 (rigKind / rigLift / rigDetail)""")

rep("""    '  "rigDetail": "특수 제작장비 인양 근거 한 줄 (없으면 \\"\\")",',""",
    """    '  "rigDetail": "특수 제작장비 인양 근거 한 줄 (없으면 \\"\\")",',
    '  "wingOpen": false,',
    '  "cargoLoaded": false,',
    '  "campUnloadNeeded": false,',
    '  "campUnloadHint": "",',""")

# 판독 뒤 보정 — 모델이 값을 빼먹어도 글(요약)에 남은 근거로 확정한다
rep("""  /* v542 — 공중으로 통째 인양한 차량은 앞뒤 견인 방향·핸들고정을 따지지 않는다 */
  if (r.rigLift) { r.towDirection = ''; r.handleFix = false; }
  return r;
}""",
    """  /* v542 — 공중으로 통째 인양한 차량은 앞뒤 견인 방향·핸들고정을 따지지 않는다 */
  if (r.rigLift) { r.towDirection = ''; r.handleFix = false; }
  /* v788 — 윙 열림 · 적재물 실림 · 캠프 경유 하차 (사장님 지시 2026-12-18)
     모델이 값을 빼먹어도 차종·요약 글에 근거가 있으면 확정하고, 적재물이 실린 윙 사진이면
     «적재물 운송(톤수 확인) + 캠프 경유 하차 여부 확인» 한 줄을 요약에 반드시 남긴다. */
  if (r.category === 'vehicle') {
    var _wn = String(r.workDetail || '') + ' ' + String(r.summary || '') + ' ' + String(r.towedVehicle || '') + ' ' + String(r.carType || '');
    if (r.wingOpen !== true) r.wingOpen = /윙\\s*(?:바디|문|도어)?\\s*(?:열|오픈|젖혀|올라)|날개\\s*(?:짝|문)\\s*(?:열|올라)|wing\\s*open/i.test(_wn);
    if (r.cargoLoaded !== true) r.cargoLoaded = /적재물\\s*(?:있|실|적재|만재)|짐\\s*(?:이|을)?\\s*(?:실|적재)|화물\\s*(?:이|을)?\\s*(?:실|적재)|파렛트|팔레트|톤백/i.test(_wn);
    r.wingOpen = (r.wingOpen === true || r.wingOpen === 'true');
    r.cargoLoaded = (r.cargoLoaded === true || r.cargoLoaded === 'true');
    r.campUnloadNeeded = (r.campUnloadNeeded === true || r.campUnloadNeeded === 'true');
    if (r.wingOpen && r.cargoLoaded) {
      if (r.rescueSignals.join(' ').indexOf('적재물') < 0 && /하차|내리|수습/.test(_wn)) r.rescueSignals.push('적재물 수습·하차');
      var _sh = String(r.summary || '');
      if (_sh.indexOf('적재물') < 0) _sh = (_sh ? _sh + ' ' : '') + '적재물 운송(톤수 확인) · 캠프 경유 하차 여부 확인';
      else if (_sh.indexOf('하차') < 0) _sh = _sh + ' · 캠프 경유 하차 여부 확인';
      r.summary = _sh.slice(0, 400);
    }
    r.campUnloadHint = rkCleanStr(r.campUnloadHint, 60);
  }
  return r;
}""")

# ── ② 레키 지침 — 캠프 하차 단가·윙 적재물 판독 ───────────────────────────
rep("""    'v787부터 레키가 4984 장부를 직접 다룹니다 — 일반 고객은 국토교통부 표준요금, 업체는 업체별 계약단가(라이드 프리셋: 5구간 174,500·km 6,000·출동 3,000·적재 30,000/톤·할증 상한 60%·공급가 10% 공제 후 만 원 반올림·8.5톤=5구간).',""",
    """    'v787부터 레키가 4984 장부를 직접 다룹니다 — 일반 고객은 국토교통부 표준요금, 업체는 업체별 계약단가(라이드 프리셋: 5구간 174,500·km 6,000·출동 3,000·적재 30,000/톤·할증 상한 60%·공급가 10% 공제 후 만 원 반올림·8.5톤=5구간).',
    'v788 적재물 수습·캠프 하차 — 시간당 50,000원입니다(할증 대상 소계에 포함). 사장님이 "봉동캠프 하차 1시간"·"캠프 하차 2시간"·"적재물 하차 30분"처럼 말하면 금액을 스스로 계산해 말하지 말고 그대로 run_app_action(query="5톤 견인 적재 4톤 봉동캠프 하차 1시간 요금")처럼 조건을 다 넣어 넘기세요. 앱이 하차 시간 × 50,000원을 더해 견적·청구·견적서에 넣습니다. 시간을 말하지 않으면 1시간으로 잡습니다.',
    'v788 윙 열린 사진 — 사진 판독에서 wingOpen·cargoLoaded 가 true(윙 열고 짐을 실은 채 견인)면 "적재물 운송" 건입니다. 톤수를 함께 확인하고, 경유지(캠프)에서 하차가 필요한지 한 번만 물어 하차 시간을 받아 견적에 넣으세요. 판독 결과의 campUnloadHint("봉동캠프 하차 1시간")가 있으면 그대로 쓰세요.',""")

# ── ③ 단가표 한 줄(rkRateCtxLine) ──────────────────────────────────────────
rep("""            + '원, 출동 10km 초과 ' + (act.emptyKm || 0) + '원·km, 적재 ' + (act.loadTon || 0) + '원/톤, 할증 상한 '""",
    """            + '원, 출동 10km 초과 ' + (act.emptyKm || 0) + '원·km, 적재 ' + (act.loadTon || 0) + '원/톤, 경유지(캠프) 적재물 하차 '
            + (act.unloadPerHour || 0) + '원/시간, 할증 상한 '""")

rep("""      out += ' 견적·청구·정산·서류 요청은 run_app_action 의 query 에 조건(업체·회원·톤수·출동km·견인km·적재·야간여부)을 빠짐없이 넣어 보내세요.';""",
    """      out += ' 견적·청구·정산·서류 요청은 run_app_action 의 query 에 조건(업체·회원·톤수·출동km·견인km·적재·캠프 하차 시간·야간여부)을 빠짐없이 넣어 보내세요.';""")

# ── ④ 교류 스키마·정규화에 unloadPerHour ───────────────────────────────────
rep("""  rateCompany: '회사·업체별 계약단가 — 필드: id, name, kind(standard|contract), sec{1..5:{base,km}}, freeKm, emptyKm, loadTon, surMax, supplyOff, callBase, tireBase, callMax, roundWon, vat, member{sec,loadTon,emptyKm,callBase,tireBase,surTow,surCall,freeKm,rate}, memo, updated',""",
    """  rateCompany: '회사·업체별 계약단가 — 필드: id, name, kind(standard|contract), sec{1..5:{base,km}}, freeKm, emptyKm, loadTon, unloadPerHour(경유지 캠프 적재물 하차 시간당·v788), surMax, supplyOff, callBase, tireBase, callMax, roundWon, vat, member{sec,loadTon,emptyKm,unloadPerHour,callBase,tireBase,surTow,surCall,freeKm,rate}, memo, updated',""")

rep("""      freeKm: Number(c.freeKm) || 0, emptyKm: Number(c.emptyKm) || 0, loadTon: Number(c.loadTon) || 0,""",
    """      freeKm: Number(c.freeKm) || 0, emptyKm: Number(c.emptyKm) || 0, loadTon: Number(c.loadTon) || 0,
      unloadPerHour: Number(c.unloadPerHour) || 0,   /* v788 — 경유지 캠프 적재물 하차 시간당(기본 50,000) */""")

rep("""      sec: {}, loadTon: Number(m.loadTon) || 0, emptyKm: Number(m.emptyKm) || 0,""",
    """      sec: {}, loadTon: Number(m.loadTon) || 0, emptyKm: Number(m.emptyKm) || 0, unloadPerHour: Number(m.unloadPerHour) || 0,""")

rep("""    v: 787, schema: 'rk-sync/v1',""",
    """    v: 788, schema: 'rk-sync/v1',""")

# ── ⑤ run_app_action 설명 — 캠프 하차 예시 ─────────────────────────────────
rep("""        description: '앱이 그대로 실행할 짧은 한국어 명령. 앞선 대화의 조건(톤수·적재·거리·목적지)을 합쳐 완전한 문장으로 만든다. 예) "5톤 견인 요금",""",
    """        description: '앱이 그대로 실행할 짧은 한국어 명령. 앞선 대화의 조건(톤수·적재·거리·목적지·캠프 하차 시간)을 합쳐 완전한 문장으로 만든다. 예) "5톤 견인 요금", "5톤 견인 적재 4톤 봉동캠프 하차 1시간 요금",""")

assert s != orig
open(P, 'w', encoding='utf-8').write(s)
print('patched', P, len(orig), '->', len(s))
