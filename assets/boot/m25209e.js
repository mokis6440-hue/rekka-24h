/* m25209e — index.html L25209 에서 분리 (v621) */
var rkExtras = [];
var rkQuoteCtx = null;
var rkQuoteTotal = 0;
var rkReRendering = false;
function rkExtraSum() {
  var sum = 0;
  for (var i = 0; i < rkExtras.length; i++) sum += (Number(rkExtras[i].amt) || 0);
  return sum;
}
function rkExtrasBlock(baseTotal) {
  if (!rkExtras.length) return '';
  var rows = [], sum = 0, i;
  for (i = 0; i < rkExtras.length; i++) {
    rows.push(rkBulletRow('기타사항 | ' + rkExtras[i].name, won0(rkExtras[i].amt)));
    sum += rkExtras[i].amt;
  }
  rows.push(rkBulletRow('기타사항 합계', won0(sum) + ' → 총 합계: ' + won0(baseTotal + sum)));
  return rkBulletBlock(rows);
}
function rkExtrasSpoken(baseTotal) {
  if (!rkExtras.length) return '';
  var sum = rkExtraSum();
  return ' 기타사항 ' + won0(sum) + '을 더해 총 ' + won0(baseTotal + sum) + '입니다.';
}
function rkMoneyOf(seg) {
  var t = String(seg || '');
  var m = t.match(/([\d,]+(?:\.\d+)?)\s*억\s*([\d,]+)?\s*만?\s*원?/);
  if (m) {
    var eok = parseFloat(String(m[1]).replace(/,/g, '')) || 0;
    var man = parseFloat(String(m[2] || '0').replace(/,/g, '')) || 0;
    return Math.round(eok * 100000000 + man * 10000);
  }
  m = t.match(/([\d,]+(?:\.\d+)?)\s*만\s*([\d,]+)?\s*(?:천)?\s*원?/);
  if (m) {
    var manV = parseFloat(String(m[1]).replace(/,/g, '')) || 0;
    var wonV = parseFloat(String(m[2] || '0').replace(/,/g, '')) || 0;
    return Math.round(manV * 10000 + wonV * (m[2] ? 1000 : 0));
  }
  m = t.match(/([\d,]+(?:\.\d+)?)\s*천\s*원/);
  if (m) return Math.round((parseFloat(String(m[1]).replace(/,/g, '')) || 0) * 1000);
  m = t.match(/([\d,]{1,})\s*원/);
  if (m) return Math.round(parseFloat(String(m[1]).replace(/,/g, '')) || 0);
  return 0;
}
function rkExtraName(seg) {
  var t = String(seg || '');
  t = t.replace(/([\d,]+(?:\.\d+)?)\s*억\s*[\d,]*\s*만?\s*원?.*$/, '');
  t = t.replace(/([\d,]+(?:\.\d+)?)\s*만\s*[\d,]*\s*(?:천)?\s*원?.*$/, '');
  t = t.replace(/([\d,]+(?:\.\d+)?)\s*천\s*원?.*$/, '');
  t = t.replace(/([\d,]+)\s*원.*$/, '');
  t = t.replace(/[:：]/g, ' ');
  for (var i = 0; i < 5; i++) {
    t = t.replace(/\s*(추가|합산|더해|더하|포함|견적에|견적|금액|비용|가격|으로|로|를|을|의|에)\s*$/g, '');
  }
  t = t.replace(/^\s*(그리고|그럼|또|거기에|여기에|추가로|추가|기타사항)\s+/g, '');
  t = t.replace(/\s+/g, ' ').trim();
  return t;
}
function rkParseExtras(text) {
  var raw = String(text || '').replace(/\s+/g, ' ').trim();
  if (!raw || raw.length > 90) return null;
  /* 새 견적 요청(차종·거리·구난)이 섞이면 기타사항이 아니다 */
  if (/톤|견인|구난|크레인|윈치|인양|\d+\s*(km|킬로|키로)|요금표|구간/.test(raw)) return null;
  var hasAmt = /\d[\d,\.]*\s*(억|만|천)?\s*원?/.test(raw) && /(원|만)/.test(raw);
  if (!hasAmt) return null;
  /* 추가 의사가 분명하거나, 아주 짧은 '품목 금액' 한 마디면 받는다 */
  if (!/추가|합산|더해|더하|포함|견적|계산/.test(raw) && raw.length > 30) return null;
  /* '100,000원'의 숫자 쉼표는 품목 구분이 아니다 — 천단위 쉼표를 먼저 붙여 둔다 */
  var flat = raw.replace(/(\d),(?=\d{3}(?!\d))/g, '$1');
  var segs = flat.split(/[,，·\/]|\s+및\s+/).map(function (x) { return x.trim(); }).filter(Boolean);
  var out = [];
  for (var i = 0; i < segs.length; i++) {
    var amt = rkMoneyOf(segs[i]);
    if (!amt || amt < 1000) continue;
    var nm = rkExtraName(segs[i]);
    if (!nm) nm = '기타사항';
    out.push({name: nm.slice(0, 40), amt: amt});
  }
  return out.length ? out : null;
}
function rkApplyExtras(items) {
  if (!rkQuoteCtx || !items || !items.length) return false;
  for (var i = 0; i < items.length; i++) rkExtras.push(items[i]);
  var c = rkQuoteCtx;
  rkReRendering = true;
  try {
    if (c.fn === 'km') replyFeeKm(c.sec, c.km, c.low, c.risk, c.crane);
    else if (c.fn === 'rescue') replyRescueFee(c.sec, c.risk, c.low);
    else replyFee(c.sec, c.crane, c.risk, c.low);
  } finally { rkReRendering = false; }
  return true;
}
function rkParseNote(text) {
  var raw = String(text || '').replace(/\s+/g, ' ').trim();
  if (!raw || raw.length > 90) return '';
  /* 새 견적 요청(차종·거리·이미지)이 섞이면 비고 추가가 아니다 */
  if (/톤|견인|구난|크레인|인양|요금표|계산서/.test(raw)) return '';
  var m = raw.match(/(?:비고|특이\s*사항|참고\s*사항|메모)\s*(?:란|항목|칸|에는|에|:|은|는|를|을|좀)?\s*(.*)$/);
  if (!m) return '';
  var v = m[1]
    .replace(/이미지로\s*(다시\s*)?(띄워|띄우|보여|열어|만들|저장|올려)\S*\s*/g, ' ')
    .replace(/다시\s*(띄워|보여|열어|저장|올려)\S*\s*/g, ' ')
    .replace(/\s*(추가|추가해|넣어\s*줘|넣어|삽입|삽입해|기재|기재해|적어|적어\s*줘|써|반영|반영해|기입|기입해|표시|표시해)\s*/g, ' ')
    .replace(/\s*(해\s*줘|해줘|해\s*주세요|해주세요|주세요|줘|으로|로|좀)\s*$/g, ' ')
    .replace(/\s+/g, ' ').trim();
  if (!v || v.length < 1) return '';
  return v.slice(0, 60);
}
function rkNoteBlock() {
  return rkNoteMemo ? '• 비고: ' + rkNoteMemo + '\n\n' : '';
}
function rkApplyNote(v) {
  if (!rkQuoteCtx || !v) return false;
  rkNoteMemo = String(v).slice(0, 60);
  var c = rkQuoteCtx;
  rkReRendering = true;
  try {
    if (c.fn === 'km') replyFeeKm(c.sec, c.km, c.low, c.risk, c.crane);
    else if (c.fn === 'rescue') replyRescueFee(c.sec, c.risk, c.low);
    else replyFee(c.sec, c.crane, c.risk, c.low);
  } finally { rkReRendering = false; }
  return true;
}
function rkCalcPFromQuote() {
  var c = rkQuoteCtx;
  if (!c || !c.sec) return null;
  var cond = c.cond || {};
  var p = {
    sec: c.sec,
    model: c.label || '', carNo: '', route: c.route || '',
    km: c.km || 0,
    load: (cond.load == null ? '' : String(cond.load)),
    hbN: (c.hbN == null ? 1 : c.hbN),
    note: rkNoteMemo || '', etcCost: 0, extras: [],
    night: !!cond.night, holi: !!cond.holiday, hwy: !!cond.hwy, wx: !!cond.wx,
    special: !!cond.special,
    crane: (c.fn === 'rescue') || !!c.crane, craneN: c.craneN || 0,
    winch: (c.winchN || 0) > 0, winchN: c.winchN || 0,
    handle: rkRearRecent()
  };
  for (var i = 0; i < rkExtras.length; i++) {
    p.extras.push(rkExtras[i].name + ' ' + won0(rkExtras[i].amt));
    p.etcCost += rkExtras[i].amt;
  }
  return p;
}
function rkCalcFillSheet(p) {
  if (!p) return false;
  function set(id, v) { var el = calcGet(id); if (el && v != null && v !== '') el.value = String(v); }
  function chk(id, on) { var el = calcGet(id); if (el) el.checked = !!on; }
  if (p.model) set('c-model', p.model);
  if (p.route) set('c-route', p.route);
  set('c-sec', p.sec);
  if (p.km > 0) set('c-km', p.km);
  if (p.load !== '') set('c-load', p.load);
  set('c-hb', p.hbN);
  var bits = [];
  if (p.note) bits.push(p.note);
  for (var i = 0; i < p.extras.length; i++) bits.push(p.extras[i]);
  if (bits.length) set('c-note', bits.join(' · ').slice(0, 300));
  if (p.etcCost) set('c-etc-cost', p.etcCost);
  chk('c-night', p.night); chk('c-holi', p.holi); chk('c-hwy', p.hwy); chk('c-wx', p.wx);
  chk('c-special', p.special);
  if (p.crane) { chk('c-eq-crane', true); if (p.craneN > 1) set('c-eq-cnt', p.craneN); }
  if (p.winch) { chk('c-eq-win', true); if (p.winchN) set('c-eq-win-cnt', p.winchN); }
  chk('c-handle', (p.handle != null ? p.handle : rkRearRecent()));
  try { calcSyncChecks(); } catch (e) {}
  try { calcHazSync(); } catch (e) {}
  try { calcEqFee(); } catch (e) {}
  try { calcDateHint(); } catch (e) {}
  try { calcRender(); } catch (e) {}
  return true;
}
function rkCalcSyncFromQuote() {
  return rkCalcFillSheet(rkCalcPFromQuote());
}
function rkCalcFillOpen() {
  var p = rkCalcPFromQuote();
  if (!p) {
    addBub('ai', '아직 방금 산출한 견적이 없어요.\n차종과 거리를 말씀해 주시면 그 값 그대로 표준요금계산서를 채워 드릴게요. 예) “5톤 20km 견인”');
    say('아직 방금 산출한 견적이 없어요. 차종과 거리를 말씀해 주시면 계산서를 채워 드릴게요.');
    return;
  }
  rkCalcFillSheet(p);
  try { rkCloseOtherSheets(''); } catch (e) {}
  try { openCalculator(); } catch (e) {}
  var ttl = ' 방금 산출한 내역을 표준요금계산서에 채워 열었습니다. 차량번호나 비고를 마저 확인해 주세요!';
  try { calcVoiceBanner(p, '', ttl); } catch (e) {}
  addBub('ai', ttl);
  say('방금 산출한 내역을 표준요금계산서에 채워 열었습니다. 차량번호나 비고를 확인해 주세요.');
}
var RK_CALC_FILL_WORD = /표준\s*요금\s*계산서|표준\s*요금\s*표|표준\s*요금\s*계산표|요금\s*계산서|계산서|계산표/;
var RK_CALC_FILL_VERB = /작성|기록|기입|옮겨|옮기|넣어|채워|적어|저|만들|발행|뽑아|올려|써/;
function rkCalcFillAsk(t) {
  var s = String(t || '');
  if (!RK_CALC_FILL_WORD.test(s)) return false;
  if (/견적서|이미지|사진|png|그림|팩스|문자|메일/.test(s)) return false;
  if (/세금\s*계산서|홈\s*택스/.test(s)) return false;   /* v56 — 전자세금계산서는 홈택스 길로 */
  return RK_CALC_FILL_VERB.test(s);
}
var quoteOpenPending = false;
function openQuoteOpenAsk() {
  var box = document.getElementById('quote-open-sheet');
  if (!box) return false;
  var sub = document.getElementById('qo-sub');
  if (sub) {
    var who = (rkQuoteCtx && rkQuoteCtx.label) ? rkQuoteCtx.label + ' · ' : '';
    var km = (rkQuoteCtx && rkQuoteCtx.km > 0) ? '편도 ' + numTxt(rkQuoteCtx.km) + 'km · ' : '';
    sub.innerHTML = (rkQuoteTotal ? ' <b>' + who + km + '합계 ' + won0(rkQuoteTotal) + '</b><br>' : '')
      + '표준요금계산서로 열까요, 요금표 이미지로 열까요?';
  }
  try { rkCloseOtherSheets(''); } catch (e) {}
  box.hidden = false;
  quoteOpenPending = true;
  return true;
}
function closeQuoteOpenAsk() {
  var box = document.getElementById('quote-open-sheet');
  if (box) box.hidden = true;
  quoteOpenPending = false;
}
function quoteOpenPick(kind) {
  closeQuoteOpenAsk();
  if (kind === 'calc') { rkCalcFillOpen(); return; }
  rkPanelRun('image');
}
function rkQuoteOpenAskLater() {
  if (rkReRendering) return;
  if (rkImgWant) return;                       /* '이미지로 띄워 줘'라고 했으면 그림으로 바로 */
  if (quoteOpenPending) return;
  setTimeout(function () {
    if (quoteOpenPending) return;
    try {
      var img = document.getElementById('qimg-sheet');
      if (img && !img.hidden) return;           /* 이미 요금표 이미지가 열려 있으면 */
    } catch (e) {}
    try { openQuoteOpenAsk(); } catch (e) {}
  }, 560);
}
function quoteFeeModel(o) {
  o = o || {};
  var sec = o.sec || 1;
  var f = FEE[sec - 1], cond = o.cond || {}, km = Number(o.km) || 0;
  var r = km > 0 ? feeKm(sec, km) : {fare: f.d10, band: 10, over: 0};
  var n = (o.hbn == null) ? 1 : o.hbn;
  var hb = n * hbFee(sec);
  var base = r.fare + hb;
  var adj = feeAdj(cond, sec), sum = 0, i;
  for (i = 0; i < adj.length; i++) { adj[i].amt = round100(base * adj[i].r / 100); sum += adj[i].amt; }
  var rows = [];
  rows.push({k: '차종 구간', v: (o.label ? o.label + ' | ' : '') + f.name + ' | ' + f.range});
  if (km > 0) {
    rows.push({k: '편도 거리', v: kmLabel(km, r)});
    rows.push({k: '기본요금(10km까지)', v: won0(FEE5[0][1][sec - 1])});
    if (r.fare > FEE5[0][1][sec - 1]) rows.push({k: '거리추가', v: won0(r.fare - FEE5[0][1][sec - 1])});
  } else {
    rows.push({k: '편도 거리', v: '0~10km 구간(기본)'});
    rows.push({k: '기본요금(10km까지)', v: won0(FEE5[0][1][sec - 1])});
  }
  rows.push({k: '견인운임', v: won0(r.fare), sub: true});
  if (cond.load === 1) rows.push({k: '적재 여부', v: '적재 중(화물 | 짐)'});
  else if (cond.load === 2) rows.push({k: '적재 여부', v: '적재중량 30% 이상'});
  else rows.push({k: '적재 여부', v: '공차(빈 차)'});
  rows.push({k: '하체작업', v: n ? n + '건 × ' + won0(hbFee(sec)) : '없음'});
  for (i = 0; i < adj.length; i++) rows.push({k: adj[i].k + ' 할증', v: won0(adj[i].amt)});
  var total = base + sum;
  var eq = 0;
  if (o.withCrane) {
    eq = f.crane;
    rows.push({k: '크레인 등 구난장비(4시간) | 별도', v: won0(f.crane), eq: true});
  }
  /* v47(#24554) — 요청하신 추가 품목(기타사항)을 행으로 넣고 합계에 더한다 */
  var ex = o.extras || [], exSum = 0, ei;
  for (ei = 0; ei < ex.length; ei++) {
    rows.push({k: '기타사항 | ' + ex[ei].name, v: won0(ex[ei].amt)});
    exSum += Number(ex[ei].amt) || 0;
  }
  total += exSum;
  /* v48(#24718) — '비고에 ○○'로 받은 특이사항도 표에 한 줄로 함께 적는다 */
  if (rkNoteMemo) rows.push({k: '비고', v: rkNoteMemo});
  var notes = [];
  if (exSum) notes.push('기타사항은 요청하신 추가 품목으로 표준요금에 합산했습니다.');
  if (km > 100) notes.push('100km 초과분은 10km마다 가산했습니다.');
  else if (km > 10 && Math.round(km) % 5 !== 0) notes.push('5km 단위 요금표라 ' + r.band + 'km 구간 요금을 적용했습니다.');
  if (cond.load === 2 && sec !== 5) notes.push('적재중량 30% 이상 할증은 공차중량 12톤 이상 화물차(5구간)에만 적용됩니다. 이 구간은 현장 협의합니다.');
  else if (cond.load) notes.push('적재 상태 | 적재물 수습 여부에 따라 작업 난이도와 요금이 달라질 수 있어 현장 확인 후 협의합니다.');
  if (cond.special) notes.push('특수용도형 화물차(특장차)는 상부 구조물 때문에 현장 확인 후 협의합니다.');
  if (cond.night && cond.holiday) notes.push('야간 할증 30%와 휴일 | 공휴일 할증 30%는 각각 별건으로 적용되어 합산 60%가 붙었습니다.');
  notes.push('구난 | 사고 | 특수장비 | 위험물 | 현장 특이사항이 있으면 현장 확인 후 사전 협의로 확정합니다.');
  return {kind: 'fee', title: '표준 견인요금 산출 내역', when: quoteWhenNow(),
          rows: rows, total: total, totalLabel: '예상 합계 (표준요금)',
          eqLabel: o.withCrane ? '크레인 등 구난장비(4시간 기준)' : '',
          eqAmount: eq, eqTotal: total + eq, notes: notes};
}
function quoteRescueModel(sec, label, low, extras) {
  var f = FEE[sec - 1], u = rescueUnits(low), m = rescueFeeLines(sec, u);
  var rows = [
    {k: '차종 구간', v: (label ? label + ' | ' : '') + f.name + ' | ' + f.range}
  ];
  if (!u.multi) {
    rows.push({k: '기본 구난 운임 (4시간)', v: won0(m.baseTot), sub: true});
    rows.push({k: '크레인 사용료 (운임의 40% 고정)', v: won0(m.craneTot)});
    rows.push({k: '크레인 4시간 초과 1시간당', v: won0(m.hour1) + ' 별도'});
    rows.push({k: '윈치 사용료 (운임의 40%)', v: won0(m.part1)});
    rows.push({k: '예상 합계 (기본 + 크레인)', v: won0(m.baseTot + m.craneTot)});
    rows.push({k: '크레인 + 윈치 함께 사용 시', v: won0(m.baseTot + m.craneTot + m.part1)});
  } else {
    rows.push({k: '기본 구난 운임 (구난차 ' + u.n + '대 · 4시간)', v: won0(m.baseTot), sub: true});
    rows.push({k: '크레인 사용료 (운임의 40% · ' + u.c + '대)', v: won0(m.craneTot)});
    rows.push({k: '윈치 사용료 (운임의 40% · ' + u.w + '대)', v: won0(m.winchTot)});
    rows.push({k: '크레인 4시간 초과 1시간당', v: won0(m.hour1) + ' 별도'});
    rows.push({k: '예상 합계 (구난)', v: won0(m.total)});
  }
  rows.push({k: '이동 견인', v: '별도 품목 — 견인 요금 별도'});
  var rEx = extras || [], rSum = 0, ri;
  for (ri = 0; ri < rEx.length; ri++) {
    rows.push({k: '기타사항 | ' + rEx[ri].name, v: won0(rEx[ri].amt)});
    rSum += Number(rEx[ri].amt) || 0;
  }
  if (rkNoteMemo) rows.push({k: '비고', v: rkNoteMemo});   /* v48(#24718) */
  return {kind: 'rescue', title: '구난 요금 산출 내역', when: quoteWhenNow(),
          rows: rows, total: (u.multi ? m.total : (m.baseTot + m.craneTot)) + rSum,
          totalLabel: u.multi ? '예상 합계 (구난)' : '예상 합계 (기본 + 크레인)',
          eqLabel: '', eqAmount: 0, eqTotal: 0,
          notes: ['구난장비 사용료에는 야간 | 휴일 | 고속도로 본선 | 악천후 할증이 붙지 않습니다(견인운임 기준 할증과 별도 품).',
                  '견인과 구난은 별도 품으로 구분 산정하며, 구난 후 이동 견인이 필요하면 견인 요금이 따로 발생합니다.',
                  '특수한 상황에서는 기능 인력과 특수 장비가 별도로 투입될 수 있어, 현장 사진 확인 후 상담을 통해 별도 협의합니다.'],
          footer: '국토교통부 구난요금 기준 | 부가세 포함 · 구난장비 4시간 기준 · 윈치 40%'};
}
function quoteCalcModel(r) {
  var eqLines = [];
  for (var q = 0; q < (r.eqList || []).length; q++) eqLines.push({label: r.eqList[q].k, amount: r.eqList[q].v});
  return {kind: 'calc', title: '표준 견인요금 산출 내역', when: r.stamp,
          rows: calcRows(r), total: r.total, totalLabel: '예상 합계 (표준요금)',
          eqLines: eqLines, eqLabel: r.equip ? r.equipLabel : '', eqAmount: r.equip, eqTotal: r.totalWithEq,
          remark: r.note || '', notes: r.notes};
}
function calcPngCanvas() {
  return renderQuoteTablePng(quoteCalcModel(calcData()));
}
function calcPngName() {
  var d = new Date();
  return '표준견인요금표_' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '_' + pad2(d.getHours()) + pad2(d.getMinutes()) + '.png';
}
var quoteImgState = {src: '', name: '', blob: null};
function quotePngName() {
  var d = new Date();
  return '렉카연대_요금안내표_' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '_' + pad2(d.getHours()) + pad2(d.getMinutes()) + '.png';
}
function quotePngBytes(canvas) {
  var url = canvas.toDataURL('image/png');
  var b64 = url.slice(url.indexOf(',') + 1);
  var bin = atob(b64);
  var arr = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return {url: url, blob: new Blob([arr], {type: 'image/png'})};
}
function quoteImgOpen(src, sub, title, opt) {
  try { if (typeof rkChatAskStop === 'function') rkChatAskStop(); } catch (eQ0) {}
  try { if (typeof rkStandbyStop === 'function') rkStandbyStop(); } catch (eQ1) {}
  var sheet = document.getElementById('qimg-sheet');
  var img = document.getElementById('qi-img');
  var el = document.getElementById('qi-sub');
  var ti = document.getElementById('qi-title');
  if (ti && title) ti.textContent = title;
  if (img) { img.src = src; img.alt = (title || '렉카연대 안내 이미지'); }
  try { qzReset(); } catch (e) {}
  if (el) el.textContent = sub || '아래 이미지를 길게 눌러 저장하거나, 공유 버튼으로 카톡 | 문자 | 메일에 보내세요.';
  /* v49(#24869) —  바로 공유는 늘 보이고, 공유창을 못 쓰는 폰에서는 저장으로 대신한다 */
  try {
    var sb = sheet ? sheet.querySelector('.qi-share') : null;
    if (sb) sb.hidden = false;
  } catch (e) {}
  /* v75 — 원스톱이면 ' 010-0000-0000으로 문자 보내기' 버튼을 함께 */
  try {
    var srow = document.getElementById('qi-smsrow'), sl = document.getElementById('qi-sms');
    if (srow && sl) {
      var to = (opt && opt.smsTo) ? String(opt.smsTo).replace(/[^0-9]/g, '') : '';
      if (to) {
        sl.textContent = ' ' + rkOsNumText(to) + '으로 문자 보내기';
        sl.href = 'sms:' + to + '?body=' + encodeURIComponent(String((opt && opt.smsBody) || ''));
        srow.hidden = false;
      } else {
        srow.hidden = true;
        sl.removeAttribute('href');
      }
    }
  } catch (eSms) {}
  if (sheet) sheet.hidden = false;
}
function closeQuoteImg() {
  var sheet = document.getElementById('qimg-sheet');
  if (sheet) sheet.hidden = true;
}
function rkQuoteSmsTap(ev) {
  var a = document.getElementById('qi-sms');
  if (!a) return true;
  if (a.getAttribute('href')) return true;          /* 문자 링크 — 그대로 문자 앱을 연다 */
  if (ev && ev.preventDefault) ev.preventDefault();
  var body = a.getAttribute('data-body') || '';
  try {
    copyText(body, function (ok) {
      setToast(ok ? ' 문자 내용을 복사했어요. 문자·카톡에 붙여 넣어 보내 주세요.' : '길게 눌러 복사해 주세요.');
    });
  } catch (e) {}
  return false;
}
function quoteImgDownload() {
  var st = quoteImgState;
  if (!st || !st.blob) return;
  var name = st.name || '렉카연대_요금안내표.png';
  try {
    var url = URL.createObjectURL(st.blob);
    var a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 8000);
    setToast('이미지를 저장했어요. 사진첩에서 카톡 | 문자로 보내세요.');
  } catch (e) {
    setToast('아래 이미지를 길게 눌러 저장해 주세요.');
  }
}
function rkBundleShareFiles(mainFile) {
  var list = mainFile ? [mainFile] : [];
  try {
    var shots = window._rkSceneShots;
    if (shots && shots.length) {
      for (var i = 0; i < shots.length; i++) {
        if (shots[i] && list.indexOf(shots[i]) < 0) list.push(shots[i]);
      }
    }
  } catch (e) {}
  if (list.length > 1 && navigator.canShare) {
    try { if (navigator.canShare({files: list})) return list; } catch (e2) {}
  }
  return mainFile ? [mainFile] : list;
}
function quoteImgShare() {
  var st = quoteImgState;
  if (!st || !st.blob) return;
  var file = null, name = st.name || '렉카연대_안내.png';
  try { file = new File([st.blob], name, {type: 'image/png'}); } catch (e) { file = null; }
  var files = rkBundleShareFiles(file);
  var can = false;
  if (files.length && navigator.share && navigator.canShare) {
    try { can = navigator.canShare({files: files}); } catch (e) { can = false; }
  }
  if (!can) { quoteImgDownload(); return; }
  try {
    navigator.share({files: files, title: files.length > 1 ? '렉카연대 견적서·현장사진' : name}).catch(function () {});
  } catch (e) { quoteImgDownload(); }
}
var qz = {s: 1, x: 0, y: 0, d0: 0, s0: 1, x0: 0, y0: 0, mx: 0, my: 0, lastTap: 0, moved: false, px: 0, py: 0};
function qzEls() {
  return {box: document.getElementById('qi-shot'), img: document.getElementById('qi-img'), lbl: document.getElementById('qi-zoom-lbl')};
}
function qzApply() {
  var e = qzEls();
  if (!e.img) return;
  e.img.style.transform = 'translate(' + Math.round(qz.x) + 'px,' + Math.round(qz.y) + 'px) scale(' + qz.s.toFixed(3) + ')';
  if (e.lbl) e.lbl.textContent = Math.round(qz.s * 100) + '%';
}
function qzClamp() {
  var e = qzEls();
  if (!e.img || !e.box) return;
  var bw = e.box.clientWidth - 12, bh = e.box.clientHeight - 12;
  var iw = e.img.offsetWidth * qz.s, ih = e.img.offsetHeight * qz.s;
  var mx = Math.max(0, (iw - bw) / 2), my = Math.max(0, (ih - bh) / 2);
  if (qz.x > mx) qz.x = mx;
  if (qz.x < -mx) qz.x = -mx;
  if (qz.y > my) qz.y = my;
  if (qz.y < -my) qz.y = -my;
}
function qzScaleTo(s, px, py) {
  if (!(s > 0)) return;
  if (s < 1) s = 1;
  if (s > 5) s = 5;
  var k = s / (qz.s || 1);
  qz.x = px - (px - qz.x) * k;
  qz.y = py - (py - qz.y) * k;
  qz.s = s;
  qzClamp();
  qzApply();
}
function qzStep(dir) {
  var e = qzEls();
  var s = qz.s * (dir > 0 ? 1.35 : 1 / 1.35);
  qzScaleTo(s, 0, 0);      /* 중심 기준 */
  if (e.lbl) e.lbl.blur && e.lbl.blur();
}
function qzReset() {
  qz.s = 1; qz.x = 0; qz.y = 0;
  qzApply();
}
function qzTouchDist(t) {
  var dx = t[0].clientX - t[1].clientX, dy = t[0].clientY - t[1].clientY;
  return Math.sqrt(dx * dx + dy * dy) || 1;
}
function qzLocal(clientX, clientY) {
  var e = qzEls();
  if (!e.box) return {x: 0, y: 0};
  var r = e.box.getBoundingClientRect();
  return {x: clientX - (r.left + r.width / 2), y: clientY - (r.top + r.height / 2)};
}
(function qzInit() {
  var e = qzEls();
  if (!e.box || !e.img) return;
  e.box.addEventListener('touchstart', function (ev) {
    if (ev.touches.length === 2) {
      qz.d0 = qzTouchDist(ev.touches); qz.s0 = qz.s; qz.x0 = qz.x; qz.y0 = qz.y;
      var m = qzLocal((ev.touches[0].clientX + ev.touches[1].clientX) / 2,
                      (ev.touches[0].clientY + ev.touches[1].clientY) / 2);
      qz.mx = m.x; qz.my = m.y; qz.moved = true;
    } else if (ev.touches.length === 1) {
      qz.px = ev.touches[0].clientX; qz.py = ev.touches[0].clientY;
      qz.x0 = qz.x; qz.y0 = qz.y; qz.moved = false;
    }
  }, {passive: true});
  e.box.addEventListener('touchmove', function (ev) {
    if (ev.touches.length === 2) {
      ev.preventDefault();
      var dd = qzTouchDist(ev.touches);
      var s = qz.s0 * (dd / qz.d0);
      if (s < 1) s = 1;
      if (s > 5) s = 5;
      var k = s / qz.s0;
      qz.s = s;
      qz.x = qz.mx - (qz.mx - qz.x0) * k;
      qz.y = qz.my - (qz.my - qz.y0) * k;
      qzClamp(); qzApply();
      qz.moved = true;
      return;
    }
    if (ev.touches.length === 1 && qz.s > 1.01) {
      ev.preventDefault();
      var t = ev.touches[0];
      var dx = t.clientX - qz.px, dy = t.clientY - qz.py;
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) qz.moved = true;
      qz.x = qz.x0 + dx; qz.y = qz.y0 + dy;
      qzClamp(); qzApply();
    }
  }, {passive: false});
  e.box.addEventListener('touchend', function (ev) {
    if (ev.touches.length > 0) return;
    if (qz.moved) { qz.lastTap = 0; return; }
    /* 더블탭 — 1배율이면 누른 점 기준 2.4배, 확대 중이면 원래대로 */
    var now = Date.now();
    if (now - qz.lastTap < 320) {
      qz.lastTap = 0;
      if (qz.s > 1.05) qzReset();
      else {
        var t = (ev.changedTouches && ev.changedTouches[0]) || null;
        var p = t ? qzLocal(t.clientX, t.clientY) : {x: 0, y: 0};
        qzScaleTo(2.4, p.x, p.y);
      }
    } else qz.lastTap = now;
  }, {passive: true});
  /* 데스크톱 — 마우스 휠로도 확대 | 축소 */
  e.box.addEventListener('wheel', function (ev) {
    ev.preventDefault();
    var p = qzLocal(ev.clientX, ev.clientY);
    qzScaleTo(qz.s * (ev.deltaY < 0 ? 1.12 : 1 / 1.12), p.x, p.y);
  }, {passive: false});
})();
function shareQuoteTablePng(o, btn) {
  var canvas;
  try { canvas = renderQuoteTablePng(o); } catch (e) { setToast('이미지를 만들지 못했어요. 문자 내용으로 보내 주세요.'); return null; }
  var pack, file = null, name = quotePngName();
  try { pack = quotePngBytes(canvas); } catch (e) { setToast('이미지를 만들지 못했어요.'); return null; }
  try { file = new File([pack.blob], name, {type: 'image/png'}); } catch (e) { file = null; }
  quoteImgState = {src: pack.url, name: name, blob: pack.blob};
  quoteImgOpen(pack.url);
  var files = rkBundleShareFiles(file);
  var can = false;
  if (files.length && navigator.share && navigator.canShare) {
    try { can = navigator.canShare({files: files}); } catch (e) { can = false; }
  }
  if (can) {
    try {
      navigator.share({files: files, title: files.length > 1 ? '렉카연대 견적서·현장사진' : '렉카연대 요금 안내표'}).then(function () {
        if (btn) { btn.classList.add('done'); btn.textContent = ' 이미지 보냄 '; }
      }).catch(function (err) {
        if (!err || (err.name !== 'AbortError' && err.name !== 'NotAllowedError')) quoteImgDownload();
      });
    } catch (e) { quoteImgDownload(); }
  } else {
    quoteImgDownload();
  }
  if (window.__rkStat) { try { window.__rkStat('quote_png', '요금'); } catch (e) {} }
  return canvas;
}
function calcShowPreview(mode) {
  var c;
  try { c = calcPngCanvas(); } catch (e) { calcState('이미지를 만들지 못했어요. 내역 복사로 보내 주세요.', true); return null; }
  var pack;
  try { pack = quotePngBytes(c); } catch (e) { calcState('이미지를 만들지 못했어요.', true); return null; }
  var name = calcPngName();
  quoteImgState = {src: pack.url, name: name, blob: pack.blob};
  try {
    var img = calcGet('c-shot-img'), box = calcGet('c-shot');
    if (img) img.src = pack.url;
    if (box) box.hidden = false;
  } catch (e) {}
  var sub = '두 손가락으로 확대해 보고  내 폰에 저장 ·  바로 공유하세요.';
  if (mode === 'share') sub = ' 내 폰에 저장하거나  바로 공유를 누르면 팩스 | 카톡 | 메일로 바로 보낼 수 있어요.';
  try { quoteImgOpen(pack.url, sub, ' 표준요금계산서 이미지'); } catch (e) { return null; }
  calcState('표준요금계산서 이미지를 만들었어요. 미리보기에서 저장 | 공유하세요.');
  setTimeout(function () { calcState(''); }, 6000);
  return c;
}
function shareCalcTablePng() {
  var ok = false;
  try { ok = !!calcShowPreview('share'); } catch (e) { ok = false; }
  if (!ok) calcState('이미지를 만들지 못했어요. PNG 저장을 눌러 주세요.', true);
  if (window.__rkStat) { try { window.__rkStat('calc_table_png', '요금'); } catch (e) {} }
}
function saveCalcPng() {
  calcShowPreview('save');
  if (window.__rkStat) { try { window.__rkStat('calc_png', '요금'); } catch (e) {} }
}
function shareCalcPng() {
  calcShowPreview('share');
  if (window.__rkStat) { try { window.__rkStat('calc_share', '요금'); } catch (e) {} }
}
var CALC_TON_SEC = {'1톤': 1, '2.5톤': 2, '3.5톤': 2, '5톤': 3, '8.5톤': 4, '11톤': 4, '11.5톤': 4, '12톤': 5, '14톤': 5, '15톤': 5, '25톤': 5, '추레라': 5};
var CALC_MODEL_SEC = {
  '포터': 1, '봉고': 1, '리베로': 1, '스타리아': 1, '카니발': 1,
  '마이티': 2, '더쎈': 2, '카운티': 2,
  '메가트럭': 3, '파비스': 3, '구쎈': 3, '노부스': 3,
  '엑시언트': 5, '트라고': 5, '프리마': 5, '맥쎈': 5, '대형버스': 5,
  '볼보트럭': 5, '스카니아': 5, '만트럭': 5, '벤츠트럭': 5, '이베코': 5
};
var CALC_HEAVY_CHIPS = ['특장차', '집게차', '스카이', '사다리차', '카고크레인', '크레인', '탱크로리', '레미콘', '윙바디', '펌프카', '덤프트럭', '살수차', '리프트'];
var CALC_LOAD_SEL = {'적재 있음': '1', '적재 없음': '0', '만짐': '2'};
var calcQuickLock = {sec: false, load: false, special: false};
var calcQuickSaid = '';
function calcQuickSync(force) {
  var inp = calcGet('c-model');
  if (!inp) return [];
  var st = pfqParse(inp.value);
  var held = [];
  /* v43 — 톤수 > 화물차 이름(공차중량 구간) > 승용·RV 차종(1구간) 순서로 구간을 정한다 */
  var secName = st.truckDom || st.truckImp || '';
  var sec0 = st.ton ? (CALC_TON_SEC[st.ton] || 0)
    : (CALC_MODEL_SEC[secName] || CALC_MODEL_SEC[st.carDom] || CALC_MODEL_SEC[st.carImp]
       || ((st.carDom || st.carImp) ? 1 : 0));
  /* v794 — 국토부 구간 그대로(8.5톤→4 · 14톤→5) + 총중량(기본차량 + 특장 + 적재물) 자동 상향
     예) 5톤 공차=3구간 → 적재 있음=4구간 → 적재 30% 이상·특장 포함 12톤 이상=5구간 */
  var sec = sec0;
  if (sec0) {
    var ld0 = CALC_LOAD_SEL[st.load] || '0';
    var isHeavy = !!(st.special && CALC_HEAVY_CHIPS.indexOf(st.special) >= 0);
    var up = (isHeavy ? 1 : 0) + (ld0 === '1' ? 1 : (ld0 === '2' ? 2 : 0));
    var ldEl0 = calcGet('c-load');
    if (ldEl0 && ldEl0.value === '2') up = Math.max(up, 2 + (isHeavy ? 1 : 0));
    if (up > 0) sec = Math.min(5, sec0 + up);
  }
  var secEl = calcGet('c-sec');
  if (secEl && sec) {
    if (force || !calcQuickLock.sec) secEl.value = String(sec);
    else if (String(secEl.value) !== String(sec)) held.push('차종 구간');
  }
  var ld = CALC_LOAD_SEL[st.load];
  var ldEl = calcGet('c-load');
  if (ldEl && ld != null) {
    if (force || !calcQuickLock.load) ldEl.value = ld;
    else if (ldEl.value !== ld) held.push('적재 여부');
  }
  var cb = calcGet('c-special');
  var wantSpecial = !!st.special && CALC_HEAVY_CHIPS.indexOf(st.special) >= 0;
  if (cb) {
    if (force || !calcQuickLock.special) cb.checked = wantSpecial;
    else if (cb.checked !== wantSpecial) held.push('특수차 +30%');
  }
  try { calcSyncChecks(); } catch (e) {}
  return held;
}
function calcQuickAfter(bar, chip) {
  if (!chip) {
    calcQuickLock.sec = false;
    calcQuickLock.load = false;
    calcQuickLock.special = false;
    calcQuickSaid = '';
  }
  var held = calcQuickSync(!chip) || [];
  /* 직접 고른 칸을 칩이 덮지 않았다는 것만 한 번 알려 준다(같은 안내를 되풀이하지 않는다) */
  if (held.length) {
    var msg = held.join('·') + '은 직접 고른 값을 그대로 뒀어요.  비우기로 처음부터 맞출 수 있어요.';
    if (calcQuickSaid !== msg) { calcQuickSaid = msg; setToast(msg); }
  } else {
    calcQuickSaid = '';
  }
}
function openCalculator(sec) {
  window.openCalculator = openCalculator;
  try { if (window.rkIdleTip) window.rkIdleTip('calc'); } catch (eTipC) {}
  var c = qctx();
  if (sec) {
    var sel = calcGet('c-sec');
    if (sel) sel.value = String(sec);
    var tc = timeContext();
    var n = calcGet('c-night'), h = calcGet('c-holi');
    if (n) n.checked = !!tc.night;
    if (h) h.checked = !!tc.holiday;
    try { calcRender(); } catch (e) {}
  }
  var more = calcGet('more');
  if (more && more.open) more.open = false;      /* 목차 창은 따로 열린다(펼침 없음) */
  document.body.classList.remove('details-open');
  /* '바로 계산'으로 들어오면 계산기 섹션 하나만 단독 창으로 연다(닫으면 첫 화면) */
  var cbox = calcGet('calc-box');
  if (cbox) rkOpenSection(cbox);
  try { calcDateHint(); } catch (e) {}
  setTimeout(function () {
    var fb = document.getElementById('fv-body');
    if (fb) fb.scrollTop = 0;
    /* 숨김 → 화면으로 바뀐 뒤 막대 높이가 잡히면 › 힌트·선택 칩 위치를 다시 맞는다 */
    try { pfqRefresh(calcGet('calc-box')); } catch (e2) {}
  }, 160);
}
var HTX_URL = 'https://www.hometax.go.kr';
function htxField(src, id) {
  return document.getElementById((src === 'partner' ? 'pt-' : 'c-') + 'htx-' + id);
}
function htxSet(src, id, v) {
  var e = htxField(src, id);
  if (e) e.textContent = (v == null ? '' : String(v));
}
function htxLive(k) {
  try { if (typeof prtVal === 'function') return prtVal(k); } catch (e) {}
  return '';
}
function htxBiz(src) {
  var b = null, out = {}, k;
  try { b = bizLoad(); } catch (e) { b = null; }
  if (b) { for (k in b) if (Object.prototype.hasOwnProperty.call(b, k)) out[k] = b[k]; }
  if (src === 'partner') {
    var K = ['name', 'ceo', 'no', 'addr', 'tel', 'mgr', 'type', 'item'], i, v;
    for (i = 0; i < K.length; i++) {
      v = htxLive(K[i]);
      if (v) out[K[i]] = v;
    }
  }
  return out;
}
function htxCalc() { try { return calcData(); } catch (e) { return null; } }
function htxTotal(r) {
  if (!r) return 0;
  var t = Math.round(r.totalWithEq || r.total || 0);
  return t > 0 ? t : 0;
}
function htxSplit(total) {
  var supply = Math.round(total / 1.1);
  if (supply > total) supply = total;
  if (supply < 0) supply = 0;
  return {supply: supply, tax: total - supply, total: total};
}
function htxItem(r) {
  var inner = [];
  if (r) {
    if (r.carModel) inner.push(String(r.carModel).replace(/\s+/g, ' ').trim().slice(0, 24));
    if (r.km > 0) inner.push('편도 ' + kmTxt(r.km) + 'km');
    if (FEE[(r.s || 1) - 1]) inner.push(FEE[(r.s || 1) - 1].range);
  }
  return '견인·구난 운임' + (inner.length ? ' (' + inner.join(' · ') + ')' : '');
}
function htxSupLine(b) {
  var L = [(b.name || '렉카연대') + (b.ceo ? ' · 대표 ' + b.ceo : '')];
  var l2 = [];
  if (b.no) l2.push('사업자등록번호 ' + b.no);
  if (b.addr) l2.push(b.addr);
  if (l2.length) L.push(l2.join('\n'));
  return L.join('\n');
}
function htxTouched() {
  try { if (typeof cnCalcTouched === 'function') return !!cnCalcTouched(); } catch (e) {}
  return false;
}
function htxRender() {
  var r = htxCalc(), total = htxTotal(r), sp = htxSplit(total), item = htxItem(r);
  var opts = ['calc', 'partner'], i, src, b, badge, note, nt;
  for (i = 0; i < opts.length; i++) {
    src = opts[i];
    b = htxBiz(src);
    htxSet(src, 'sup', htxSupLine(b));
    htxSet(src, 'item', total > 0 ? item : '—');
    htxSet(src, 'supply', total > 0 ? won0(sp.supply) : '—');
    htxSet(src, 'tax', total > 0 ? won0(sp.tax) : '—');
    htxSet(src, 'total', total > 0 ? won0(sp.total) : '—');
    badge = htxField(src, 'badge');
    if (badge) badge.textContent = total > 0 ? '부가세 10% 역산' : '금액 없음';
    note = htxField(src, 'note');
    if (note) {
      nt = [];
      if (total <= 0) nt.push('표준요금계산서에서 요금을 산출하면 자동으로 채워집니다.');
      else {
        if (r && r.equip) nt.push('구난장비 ' + won0(r.equip) + ' 포함 총액 기준입니다.');
        if (!htxTouched()) nt.push('계산서 기본값(10km · 1구간) 기준 — 차종·거리를 넣으면 바로 바뀝니다.');
      }
      note.textContent = nt.join(' ');
    }
  }
}
function htxText(src) {
  var r = htxCalc(), total = htxTotal(r), b = htxBiz(src), sp = htxSplit(total);
  var L = [' 홈택스 전자세금계산서' + (total > 0 ? ' 발행 내역' : ' — 공급자 정보')];
  if (r && r.stamp) L.push('작성일: ' + r.stamp);
  L.push('공급자: ' + (b.name || '렉카연대'));
  if (b.no) L.push('사업자등록번호: ' + b.no);
  if (b.ceo) L.push('대표자: ' + b.ceo);
  if (b.addr) L.push('소재지: ' + b.addr);
  if (b.tel) L.push('연락처: ' + b.tel);
  if (total > 0) {
    L.push('품목: ' + htxItem(r));
    L.push('공급가액: ' + won0(sp.supply));
    L.push('세액(10%): ' + won0(sp.tax));
    L.push('합계(부가세 포함): ' + won0(sp.total));
    L.push('※ 홈택스(hometax.go.kr) 로그인 후 위 금액을 붙여 넣어 발행하세요. 외부 앱 자동 입력은 홈택스 보안 정책상 지원되지 않습니다.');
  } else {
    L.push('※ 아직 계산서 금액이 없습니다. 표준요금계산서에서 요금을 산출한 뒤 다시 복사해 주세요.');
  }
  return L.join('\n');
}
function htxState(src, msg, err) {
  var e = htxField(src === 'partner' ? 'partner' : 'calc', 'state');
  if (!e) return;
  e.textContent = msg || '';
  e.style.color = err ? '#b91c1c' : '';
  if (e._t) { clearTimeout(e._t); e._t = 0; }
  if (msg) e._t = setTimeout(function () { e.textContent = ''; e._t = 0; }, 8000);
}
function hometaxCopy(src) {
  src = (src === 'partner') ? 'partner' : 'calc';
  var txt = htxText(src);
  if (window.__rkStat) { try { window.__rkStat('hometax_copy', '세금계산서'); } catch (e) {} }
  /* 미니앱은 클립보드 대신 '보낼 내용' 시트로 띄운다(copyText 가 바뀌어 있다) */
  if (typeof showTextSheet === 'function') {
    try {
      showTextSheet(txt, {title: ' 홈택스 세금계산서', sub: '아래 내용을 길게 눌러 복사한 뒤 홈택스에 붙여 넣어 발행하세요.'});
      htxState(src, '복사할 내용을 열었어요. 길게 눌러 복사한 뒤 홈택스에 붙여 넣으세요.');
      return;
    } catch (e) {}
  }
  copyText(txt, function (ok) {
    htxState(src, ok ? '공급가액·세액·내역을 복사했어요. 홈택스 로그인 후 붙여 넣어 발행하세요.' : '복사가 안 되면 내용을 길게 눌러 복사해 주세요.', !ok);
    if (ok) { try { setToast('복사했어요. 홈택스에서 붙여 넣어 발행하세요.'); } catch (e) {} }
  });
}
(function htxBind() {
  var box = document.getElementById('partner-reg-sheet');
  if (!box || !box.addEventListener) return;
  var f = function () { try { htxRender(); } catch (e) {} };
  box.addEventListener('input', f);
  box.addEventListener('change', f);
})();
function hometaxOpened(src) {
  htxState(src, '홈택스로 이동합니다. 로그인 후 복사한 공급가액·세액을 붙여 넣어 발행하세요.');
  if (window.__rkStat) { try { window.__rkStat('hometax_open', '세금계산서'); } catch (e) {} }
}
(function calcInit() {
  var sec = calcGet('calc-box');
  if (!sec) return;
  var bar = calcGet('calc-biz-bar');
  if (bar) bar.addEventListener('toggle', rkBizToggleHandler);
  bizFillForm();
  var evs = ['input', 'change'];
  for (var i = 0; i < evs.length; i++) {
    sec.addEventListener(evs[i], function (ev) {
      /* 추가 사용시간 | 동원 대수를 적으면 구난장비 사용을, 윈치 사용 대수를 적으면 윈치 사용을 함께 켜 준다 */
      if (ev && ev.target && (ev.target.id === 'c-eq-hours' || ev.target.id === 'c-eq-cnt')) {
        var hv = ev.target.id === 'c-eq-hours' ? Number(ev.target.value) : 0;
        var cv = ev.target.id === 'c-eq-cnt' ? Number(ev.target.value) : 1;
        if (hv > 0 || cv > 1) {
          var cb = calcGet('c-eq-crane');
          if (cb && !cb.checked) cb.checked = true;
        }
      }
      if (ev && ev.target && ev.target.id === 'c-eq-win-cnt') {
        var wv = Number(ev.target.value);
        if (wv >= 1) {
          var wcb = calcGet('c-eq-win');
          if (wcb && !wcb.checked) wcb.checked = true;
        }
      }
      calcSyncChecks(); calcHazSync(); calcDateHint(); calcEqFee(); calcRender();
    });
  }
  /* v42 — 계산기 시트의 차량 정보 빠른 선택 막대 (v41과 같은 8줄) */
  var qw = calcGet('c-quick');
  if (qw) {
    qw.appendChild(phQuickBar(null, {
      car: calcGet('c-model'),
      cap: '빠른 선택 — 톡톡 누르면 차종·구간·적재·할증까지 맞춰져요',
      clearLabel: '빠른 선택으로 넣은 차종·적재·출동 유형 비우기 — 직접 고른 칸의 잠금도 풀림',
      compact: true,   /* v655 — 핵심 3줄(톤수·차종·출동유형) + 적재·구난은 접이식 */
      after: calcQuickAfter
    }));
    var qModel = calcGet('c-model');
    if (qModel) qModel.addEventListener('input', function () { try { calcQuickSync(false); } catch (e) {} });
    /* 아래 칸을 직접 만지면 그 선택을 잠그고, 다음 칩 선택 전까지 자동으로 덮지 않는다 */
    (function () {
      var locks = [['c-sec', 'sec'], ['c-load', 'load'], ['c-special', 'special']];
      for (var li = 0; li < locks.length; li++) {
        (function (id, key) {
          var el = calcGet(id);
          if (!el) return;
          el.addEventListener('change', function () { calcQuickLock[key] = true; });
        })(locks[li][0], locks[li][1]);
      }
    })();
    try { pfqRefresh(calcGet('calc-box')); } catch (e3) {}
  }
  calcSyncChecks();
  calcHazSync();
  calcDateHint();
  calcEqFee();
  calcRender();
})();
var calcVoiceRec = null, calcVoiceSaid = '', calcVoiceTimer = null, calcVoiceSession = 0;
function calcVoiceSetBtn(on) {
  var btn = document.getElementById('cv-btn');
  if (!btn) return;
  btn.classList.toggle('on', !!on);
  btn.textContent = on ? ' 듣는 중… (다시 누르면 멈춤)' : ' 음성으로 전체 작성';
}
function calcVoiceManual(show) {
  var box = document.getElementById('cv-manual');
  if (!box) return;
  box.hidden = !show;
  if (show) {
    var ta = document.getElementById('cv-text');
    if (ta) { try { ta.focus(); } catch (e) {} }
  }
}
function calcVoiceStop(err, msg) {
  calcVoiceSession++;
  clearTimeout(calcVoiceTimer);
  calcVoiceTimer = null;
  var rec = calcVoiceRec;
  calcVoiceRec = null;
  if (rec) {
    try { rec.onresult = null; rec.onend = null; rec.onerror = null; } catch (e) {}
    try { rec.stop(); } catch (e) {}
    try { rec.abort(); } catch (e) {}
  }
  calcVoiceSetBtn(false);
  var live = document.getElementById('cv-live');
  if (live) live.textContent = '';
  if (msg) setToast(msg);
  if (err) calcVoiceManual(true);
  return !!err;
}
function calcVoiceStart() {
  if (calcVoiceRec) { calcVoiceStop(false, ''); return; }
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    calcVoiceManual(true);
    setToast('이 브라우저는 음성 인식을 지원하지 않아요. 아래에 글로 붙여넣어 주세요.');
    return;
  }
  calcVoiceManual(false);
  try { if (listening || recog) stopListening(); } catch (e) {}
  try { stopSpeaking(); } catch (e) {}
  var rec = new SR();
  calcVoiceRec = rec;
  calcVoiceSaid = '';
  var sid = ++calcVoiceSession;
  rec.lang = 'ko-KR';
  rec.interimResults = true;
  rec.continuous = true;
  rec.maxAlternatives = 1;
  calcVoiceSetBtn(true);
  var live = document.getElementById('cv-live');
  if (live) live.textContent = '듣고 있어요… 말씀해 주세요.';
  function arm() {
    clearTimeout(calcVoiceTimer);
    calcVoiceTimer = setTimeout(function () {
      if (calcVoiceSession === sid && calcVoiceRec === rec) { try { rec.stop(); } catch (e) {} }
    }, 3200);
  }
  rec.onresult = function (ev) {
    if (calcVoiceSession !== sid || calcVoiceRec !== rec) return;
    var fin = '', mid = '';
    for (var i = 0; i < ev.results.length; i++) {
      var r = ev.results[i];
      var tx = (r && r[0] && r[0].transcript) || '';
      if (r && r.isFinal) fin += tx; else mid += tx;
    }
    if (fin) calcVoiceSaid += fin + ' ';
    if (live) live.textContent = (calcVoiceSaid + mid).replace(/\s+/g, ' ').trim();
    arm();
  };
  rec.onerror = function () { calcVoiceStop(true, '마이크를 켜지 못했어요. 마이크 권한을 확인하거나 아래에 글로 적어 주세요.'); };
  rec.onend = function () {
    if (calcVoiceSession !== sid) return;
    var txt = String(calcVoiceSaid || '').trim();
    calcVoiceStop(false, '');
    if (txt) calcVoiceApplyText(txt);
    else calcVoiceManual(true);
  };
  try { rec.start(); arm(); } catch (e) { calcVoiceStop(true, '마이크를 켜지 못했어요.'); }
}
function calcVoiceApplyManual() {
  var ta = document.getElementById('cv-text');
  var v = ta ? String(ta.value || '').trim() : '';
  if (!v) { setToast('먼저 채울 내용을 적어 주세요. 예) 5톤 메가트럭 00가0000 마도에서 부천 45km 야간'); return; }
  calcVoiceApplyText(v);
  calcVoiceManual(false);
}
function calcVoiceWon(seg) {
  var t = String(seg || '');
  var m = t.match(/([\d,]+(?:\.\d+)?)\s*만\s*([\d,]+)?\s*(천)?\s*원?/);
  if (m) {
    var man = parseFloat(String(m[1]).replace(/,/g, '')) || 0;
    var won = parseFloat(String(m[2] || '0').replace(/,/g, '')) || 0;
    return Math.round(man * 10000 + (m[3] ? won * 100 : (m[2] ? won * 1000 : 0)));
  }
  m = t.match(/([\d,]+(?:\.\d+)?)\s*천\s*원/);
  if (m) return Math.round((parseFloat(String(m[1]).replace(/,/g, '')) || 0) * 1000);
  m = t.match(/([\d,]{4,})\s*원/);
  if (m) return Math.round(parseFloat(String(m[1]).replace(/,/g, '')) || 0);
  return 0;
}
function calcVoiceParse(raw) {
  var t = String(raw || '').replace(/\s+/g, ' ').trim();
  var p = {model: '', carNo: '', route: '', km: 0, load: '', hbN: 0,
           night: false, holi: false, hwy: false, wx: false, special: false, safe: false, dolly: false,
           haz: 0, crane: false, craneN: 0, winch: false, winchN: 0, note: '', etcCost: 0};

  /* 차량번호 — 00가0000 | 82가0291 */
  var carM = t.match(/((?:서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)?\s?\d{2,3}\s?[가-힣]\s?\d{4})/);
  if (carM) p.carNo = carM[1].replace(/\s+/g, '');

  /* 편도 거리 — 45km | 45키로 | 45킬로 */
  var kmM = t.match(/(\d+(?:\.\d+)?)\s*(?:km|키로|킬로|킬로미터|케이엠)/i);
  if (kmM) p.km = parseFloat(kmM[1]);

  /* 차종 — 톤수 + 차 이름 */
  var tonM = t.match(/(\d+(?:\.\d+)?)\s*톤/);
  var ton = tonM ? (tonM[1] + '톤') : '';
  var MODELS = ['메가트럭', '파비스', '구쎈', '노부스', '엑시언트', '트라고', '프리마', '맥쎈',
                '볼보트럭', '스카니아', '만트럭', '벤츠트럭', '이베코', '마이티', '더쎈', '카운티',
                '포터', '봉고', '리베로', '스타리아', '카니발', '덤프트럭', '카고트럭', '윙바디',
                '냉동탑차', '탑차', '레미콘', '탱크로리', '추레라', '트레일러'];
  var modelName = '';
  for (var mi = 0; mi < MODELS.length; mi++) { if (t.indexOf(MODELS[mi]) >= 0) { modelName = MODELS[mi]; break; } }
  p.model = [ton, modelName].filter(Boolean).join(' ');

  /* 구간 — 마도에서 부천 | 평택에서 수원까지 */
  var rM = t.match(/([가-힣]{1,10}(?:\s[가-힣]{1,10})?)\s*(?:에서|부터)\s*([가-힣]{1,10}(?:\s[가-힣]{1,10})?)/);
  if (rM) {
    var from = rM[1].replace(/\s*(?:에서|부터)$/, '').trim();
    var to = rM[2].replace(/\s*(?:까지|으로|로|에)$/, '').trim();
    if (from && to) p.route = from + ' → ' + to;
  }

  /* 적재 여부 */
  if (/만짐|만재|가득/.test(t)) p.load = '2';
  else if (/(?:적재|짐|화물)\s*(?:있|중|됨|했|실음|만재|가득)/.test(t)) p.load = '1';
  else if (/(?:적재|짐|화물)\s*(?:없|안)|공차|빈\s*차|빈차/.test(t)) p.load = '0';

  /* 하체작업 건수 */
  var hbM = t.match(/하체\s*(?:작업)?\s*(\d+)\s*건/);
  if (hbM) p.hbN = parseInt(hbM[1], 10);
  else if (/하체/.test(t)) p.hbN = 1;
  if (p.hbN > 20) p.hbN = 20;

  /* 할증 */
  if (/야간|심야|밤|새벽|20\s*시|22\s*시/.test(t)) p.night = true;
  if (/휴일|공휴일|일요일|명절|연휴/.test(t)) p.holi = true;
  if (/고속도로|고속\s*본선|본선/.test(t)) p.hwy = true;
  if (/우천|폭우|소나기|폭설|눈길|눈이|악천후|기상특보|태풍|강풍|(?:^|\s)비(?:\s|,|$)/.test(t)) p.wx = true;
  if (/특장차|특수차|특수용도|중대형\s*특수/.test(t)) p.special = true;
  if (/안전조치/.test(t)) p.safe = true;
  if (/돌리/.test(t)) p.dolly = true;
  /* v541 — 후방(후면) 견인이라고 말하면 핸들고정작업 필수 */
  if (/후방\s*(?:견인)?|후면\s*견인|뒤쪽\s*견인|뒤로\s*견인|후방\s*탑재/.test(t)) p.handle = true;
  if (/방사선/.test(t)) p.haz = 300;
  else if (/화약/.test(t)) p.haz = 200;
  else if (/위험물|유해화학|고압가스/.test(t)) p.haz = 100;

  /* 구난 | 구난장비 — '크레인 2대', '윈치 1대', '구난' */
  var crM = t.match(/크레인\s*(\d+)\s*대/);
  var wnM = t.match(/윈치\s*(\d+)\s*대/);
  if (crM) { p.crane = true; p.craneN = parseInt(crM[1], 10) || 1; }
  else if (/구난|인양|전복|전도/.test(t)) { p.crane = true; p.craneN = 1; }
  if (wnM) { p.winch = true; p.winchN = parseInt(wnM[1], 10) || 1; }
  else if (/윈치/.test(t)) { p.winch = true; p.winchN = 1; }

  /* 비고 | 특이사항 | 기타사항 + 금액 */
  var noteM = t.match(/(?:비고|특이\s*사항|특이사항|참고\s*사항|기타\s*사항|메모)\s*[:：]?\s*(.+)$/);
  if (noteM) {
    var ntxt = String(noteM[1] || '');
    p.etcCost = calcVoiceWon(ntxt);
    p.note = ntxt.replace(/[\d,]+(?:\.\d+)?\s*(?:만|천)?\s*(?:\d+\s*천)?\s*원/g, ' ')
      .replace(/\s+/g, ' ').replace(/^[\s:：·,-]+|[\s:：·,-]+$/g, '').trim().slice(0, 60);
    if (!p.note) p.note = '차주 협의';
  } else {
    var exM = t.match(/(인력|장비|수리|부품|신고|폐기물|수습|기타)[^0-9]{0,8}([\d,]+(?:\.\d+)?\s*(?:만|천)?\s*(?:\d+\s*천)?\s*원)/);
    if (exM) { p.etcCost = calcVoiceWon(exM[2]); p.note = exM[1]; }
  }
  return p;
}
function calcVoiceFill(p, merge) {
  function set(id, v) { var el = calcGet(id); if (el && v != null && v !== '') el.value = String(v); }
  function chk(id, on) { var el = calcGet(id); if (el) el.checked = !!on; }
  if (p.model) set('c-model', p.model);
  if (p.carNo) set('c-car', p.carNo);
  if (p.route) set('c-route', p.route);
  if (p.km) set('c-km', p.km);
  if (p.load !== '') set('c-load', p.load);
  if (p.hbN) set('c-hb', p.hbN);
  if (p.note) set('c-note', p.note);
  if (p.etcCost) set('c-etc-cost', p.etcCost);
  if (p.haz) set('c-haz', p.haz);
  if (p.crane) { chk('c-eq-crane', true); if (p.craneN) set('c-eq-cnt', p.craneN); }
  if (p.winch) { chk('c-eq-win', true); if (p.winchN) set('c-eq-win-cnt', p.winchN); }
  if (p.handle) chk('c-handle', true);
  /* 차종 글에서 구간·적재·특장을 먼저 맞추고, 말한 할증을 그 위에 얹는다 */
  if (!merge || p.model) {
    try { calcQuickLock.sec = false; calcQuickLock.load = false; calcQuickLock.special = false; } catch (e) {}
    try { calcQuickSync(true); } catch (e) {}
  }
  if (merge) {
    /* v55(#26163) — 정정: 말한 항목만 덮어쓰고 나머지 체크는 그대로 둔다 */
    if (p.night) chk('c-night', true);
    if (p.holi) chk('c-holi', true);
    if (p.hwy) chk('c-hwy', true);
    if (p.wx) chk('c-wx', true);
    if (p.special) chk('c-special', true);
    if (p.safe) chk('c-safe', true);
    if (p.dolly) chk('c-dolly', true);
  } else {
    chk('c-night', p.night); chk('c-holi', p.holi); chk('c-hwy', p.hwy); chk('c-wx', p.wx);
    chk('c-special', p.special); chk('c-safe', p.safe); chk('c-dolly', p.dolly);
  }
  try { calcSyncChecks(); } catch (e) {}
  try { calcHazSync(); } catch (e) {}
  try { calcEqFee(); } catch (e) {}
  try { calcDateHint(); } catch (e) {}
  try { calcRender(); } catch (e) {}
  try { pfqRefresh(calcGet('calc-box')); } catch (e) {}
}
function calcVoiceBanner(p, raw, ttlText) {
  var box = calcGet('cv-banner');
  if (!box) return;
  var filled = [], i;
  if (p.model) filled.push('차종 ' + p.model);
  if (p.carNo) filled.push('차량번호 ' + p.carNo);
  if (p.route) filled.push('구간 ' + p.route);
  if (p.km) filled.push('편도 ' + p.km + 'km');
  var loads = {'0': '적재 없음', '1': '적재 있음', '2': '만짐'}, ld = loads[p.load] || '';
  if (ld) filled.push(ld);
  if (p.hbN) filled.push('하체작업 ' + p.hbN + '건');
  if (p.handle) filled.push('핸들고정(후방견인)');
  var adj = [];
  if (p.night) adj.push('야간');
  if (p.holi) adj.push('휴일');
  if (p.hwy) adj.push('고속도로');
  if (p.wx) adj.push('악천후');
  if (p.special) adj.push('특장차');
  if (adj.length) filled.push('할증 ' + adj.join('·'));
  if (p.crane) filled.push('구난장비' + (p.craneN ? ' ' + p.craneN + '대' : ''));
  if (p.winch) filled.push('윈치' + (p.winchN ? ' ' + p.winchN + '대' : ''));
  if (p.note) filled.push('비고 ' + p.note);
  if (p.etcCost) filled.push('기타비용 ' + won0(p.etcCost));
  var missing = [];
  if (!p.carNo) missing.push('차량번호');
  if (!p.route) missing.push('출발·도착지');
  if (!p.km) missing.push('편도 거리');
  if (p.load === '') missing.push('적재 여부');
  if (!p.hbN) missing.push('하체작업');
  var ttl = calcGet('cvb-ttl');
  if (ttl) ttl.textContent = ttlText || ' 음성 입력 내용을 반영했습니다. 혹시라도 빠진 부분이 있으면 추가 사항을 확인하세요!';
  var f = calcGet('cvb-filled');
  if (f) {
    f.innerHTML = filled.length
      ? '채운 항목: <b>' + filled.join('</b> · <b>') + '</b>'
      : '채운 항목이 없어요. 차종·거리를 함께 말씀해 주세요.';
  }
  var ms = calcGet('cvb-missing');
  if (ms) {
    ms.innerHTML = missing.length
      ? '아직 비어 있어요: <b>' + missing.join('</b> · <b>') + '</b> — 계산서에서 직접 확인해 주세요.'
      : '차량번호 · 구간 · 거리까지 모두 채워졌어요. 합계를 확인해 주세요.';
  }
  box.hidden = false;
  /* 배너 바로 아래의  버튼까지 함께 보이게 계산서 맨 위로 */
  try {
    var sec = calcGet('calc-box');
    (sec || box).scrollIntoView({block: 'start', behavior: 'smooth'});
  } catch (e) { try { (calcGet('calc-box') || box).scrollIntoView(); } catch (e2) {} }
}
function calcVoiceBannerClose() {
  var box = calcGet('cv-banner');
  if (box) box.hidden = true;
}
var BIZ_VOICE_LABELS = [
  ['no',   /(?:사업자\s*등록\s*번호|사업자\s*번호|사업자등록|등록번호|사업자)/],
  ['name', /(?:상호명|상호|업체명|회사명|가게\s*이름|상호는)/],
  ['ceo',  /(?:대표자명|대표자|대표|사장님|사장)/],
  ['mgr',  /(?:담당자|담당)/],
  ['tel',  /(?:연락처|전화번호|휴대폰|휴대전화|전화|폰\s*번호)/],
  ['addr', /(?:사업장\s*소재지|사업장\s*주소|소재지|주소|사업장)/],
  ['type', /(?:업태|업종)/],
  ['item', /(?:종목|품목)/]
];
function bizVoiceDigits(v) { return String(v || '').replace(/[^0-9]/g, ''); }
function bizVoiceTrim(v) {
  return String(v || '')
    .replace(/[\s,·]+$/, '')
    .replace(/(?:이고|이며|이고요|이구요|입니다|이에요|예요|입니다만|이지요|지요)$/, '')
    .replace(/[\s,·]+$/, '')
    .trim();
}
function bizVoiceParse(text) {
  var t = String(text || '').replace(/[\n\r]+/g, ' ').replace(/\s+/g, ' ').trim();
  var out = {};
  if (!t) return out;
  /* 라벨 위치를 모두 찾아 라벨 사이 글을 그 항목의 값으로 */
  var hits = [];
  for (var li = 0; li < BIZ_VOICE_LABELS.length; li++) {
    var key = BIZ_VOICE_LABELS[li][0], re = new RegExp(BIZ_VOICE_LABELS[li][1].source, 'g'), m;
    while ((m = re.exec(t)) !== null) hits.push({key: key, at: m.index, end: m.index + m[0].length});
    if (!re.global) break;
  }
  hits.sort(function (a, b) { return a.at - b.at; });
  /* 겹친 라벨(예: '사업자등록번호' 안의 '사업자')은 긴 쪽만 남긴다 */
  var keep = [];
  for (var hi = 0; hi < hits.length; hi++) {
    var prev = keep.length ? keep[keep.length - 1] : null;
    if (prev && hits[hi].at < prev.end) {
      if (hits[hi].end - hits[hi].at > prev.end - prev.at) keep[keep.length - 1] = hits[hi];
      continue;
    }
    keep.push(hits[hi]);
  }
  for (var ki = 0; ki < keep.length; ki++) {
    var h = keep[ki];
    var stop = (ki + 1 < keep.length) ? keep[ki + 1].at : t.length;
    var v = t.slice(h.end, stop)
      .replace(/^[\s:：,·\-은는이가을를의로에]*/, '')
      .replace(/[\s:：,·\-]+$/, '')
      .trim();
    if (v) out[h.key] = v;
  }
  for (var k2 in out) if (Object.prototype.hasOwnProperty.call(out, k2)) out[k2] = bizVoiceTrim(out[k2]);
  /* 라벨 없이 말한 사업자등록번호 · 전화번호도 줍는다 */
  if (!out.no) {
    var n = t.match(/(\d{3})\s*[-\s]?\s*(\d{2})\s*[-\s]?\s*(\d{5})/);
    if (n) out.no = n[1] + '-' + n[2] + '-' + n[3];
    else {
      var d10 = t.match(/(?:^|\D)(\d{10})(?:\D|$)/);
      if (d10) out.no = d10[1].slice(0, 3) + '-' + d10[1].slice(3, 5) + '-' + d10[1].slice(5);
    }
  }
  if (!out.tel) {
    var ph = t.match(/(01[016789]|02|0[3-6]\d)\s*[-\s]?\s*(\d{3,4})\s*[-\s]?\s*(\d{4})/);
    if (ph) out.tel = ph[1] + '-' + ph[2] + '-' + ph[3];
  }
  /* 사업자등록번호 · 연락처는 숫자만 남기고 다시 맞춘다 */
  if (out.no) {
    var nd = bizVoiceDigits(out.no);
    if (nd.length === 10) out.no = nd.slice(0, 3) + '-' + nd.slice(3, 5) + '-' + nd.slice(5);
  }
  if (out.tel) {
    var td = bizVoiceDigits(out.tel);
    if (td.length === 11) out.tel = td.slice(0, 3) + '-' + td.slice(3, 7) + '-' + td.slice(7);
    else if (td.length === 10 && td.slice(0, 2) === '02') out.tel = td.slice(0, 2) + '-' + td.slice(2, 6) + '-' + td.slice(6);
    else if (td.length === 10) out.tel = td.slice(0, 3) + '-' + td.slice(3, 6) + '-' + td.slice(6);
  }
  if (out.ceo) out.ceo = out.ceo.replace(/\s*(님|씨)$/, '').replace(/\s+/g, '').slice(0, 20);
  if (out.mgr) out.mgr = out.mgr.replace(/\s*(님|씨)$/, '').replace(/\s+/g, '').slice(0, 20);
  if (out.name) out.name = out.name.slice(0, 30);
  if (out.addr) out.addr = out.addr.slice(0, 80);
  if (out.type) out.type = out.type.slice(0, 20);
  if (out.item) out.item = out.item.slice(0, 20);
  return out;
}
var BIZ_VOICE_FIELDS = [
  ['name', 'bz2-name', '상호'], ['ceo', 'bz2-ceo', '대표자'], ['mgr', 'bz2-mgr', '담당자'],
  ['no', 'bz2-no', '사업자등록번호'], ['tel', 'bz2-tel', '연락처'], ['addr', 'bz2-addr', '사업장 소재지'],
  ['type', 'bz2-type', '업태'], ['item', 'bz2-item', '종목']
];
function bizVoiceFill(p) {
  var filled = [], missing = [], i;
  for (i = 0; i < BIZ_VOICE_FIELDS.length; i++) {
    var key = BIZ_VOICE_FIELDS[i][0], id = BIZ_VOICE_FIELDS[i][1], lbl = BIZ_VOICE_FIELDS[i][2];
    var el = document.getElementById(id);
    if (p && p[key]) {
      if (el) { el.value = String(p[key]); try { el.dispatchEvent(new Event('input', {bubbles: true})); } catch (e) {} }
      filled.push(lbl + ' ' + p[key]);
    } else {
      missing.push(lbl);
    }
  }
  var box = document.getElementById('bz-banner');
  var ttl = document.getElementById('bzb-ttl');
  var f = document.getElementById('bzb-filled');
  var ms = document.getElementById('bzb-missing');
  if (ttl) ttl.textContent = ' 음성 입력 내용을 반영했습니다. 혹시라도 빠진 부분이 있으면 확인하세요!';
  if (f) f.innerHTML = filled.length ? '채운 항목: <b>' + filled.join('</b> · <b>') + '</b>' : '채운 항목이 없어요. 상호·대표자·사업자등록번호를 함께 말씀해 주세요.';
  if (ms) ms.innerHTML = missing.length ? '아직 비어 있어요: <b>' + missing.join('</b> · <b>') + '</b> — 직접 적어 주세요.' : '사업자 정보가 모두 채워졌어요. 내 폰에 저장을 눌러 주세요.';
  if (box) { box.hidden = false; try { box.scrollIntoView({block: 'nearest'}); } catch (e) {} }
  return filled.length;
}
function bizVoiceBannerClose() {
  var box = document.getElementById('bz-banner');
  if (box) box.hidden = true;
}
function bizVoiceApplyText(text) {
  var p = bizVoiceParse(text);
  var n = bizVoiceFill(p);
  if (!n) {
    setToast('채울 사업자 정보를 찾지 못했어요. 예) “상호 홍길동 상회 대표자 홍길동 사업자등록번호 000-00-00000”');
    return 0;
  }
  setToast('음성 내용을 사업자 정보에 채웠어요.');
  return n;
}
function bizVoiceManual(show) {
  var box = document.getElementById('bz-manual');
  if (!box) return;
  box.hidden = !show;
  if (show) { var ta = document.getElementById('bz-text'); if (ta) { try { ta.focus(); } catch (e) {} } }
}
function bizVoiceApplyManual() {
  var ta = document.getElementById('bz-text');
  var v = ta ? String(ta.value || '').trim() : '';
  if (!v) { setToast('먼저 채울 내용을 적어 주세요. 예) 상호 홍길동 상회 대표자 홍길동 사업자등록번호 000-00-00000'); return; }
  bizVoiceApplyText(v);
  bizVoiceManual(false);
}
var bizVoiceRec = null, bizVoiceSaid = '', bizVoiceTimer = null, bizVoiceSession = 0;
function bizVoiceSetBtn(on) {
  var btn = document.getElementById('bz-btn');
  if (!btn) return;
  btn.classList.toggle('on', !!on);
  btn.innerHTML = '<svg class="rk-ico" width="15" height="15" aria-hidden="true" focusable="false"><use href="#i-mic"/></svg>'
    + (on ? '듣는 중… (다시 누르면 멈춤)' : '음성으로 사업자 정보 입력');
}
function bizVoiceStop(err, msg) {
  bizVoiceSession++;
  clearTimeout(bizVoiceTimer);
  bizVoiceTimer = null;
  if (bizVoiceRec) { try { bizVoiceRec.onend = null; bizVoiceRec.stop(); } catch (e) {} }
  bizVoiceRec = null;
  bizVoiceSetBtn(false);
  var live = document.getElementById('bz-live');
  if (msg) setToast(msg);
  else if (live && !err) live.textContent = '';
}
function bizVoiceStart() {
  if (bizVoiceRec) { bizVoiceStop(false, ''); return; }
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    bizVoiceManual(true);
    setToast('이 브라우저는 음성 인식을 지원하지 않아요. 아래에 글로 붙여넣어 주세요.');
    return;
  }
  bizVoiceManual(false);
  try { if (listening || recog) stopListening(); } catch (e) {}
  try { stopSpeaking(); } catch (e) {}
  try { if (calcVoiceRec) calcVoiceStop(false, ''); } catch (e) {}
  var rec = new SR();
  bizVoiceRec = rec;
  bizVoiceSaid = '';
  var sid = ++bizVoiceSession;
  rec.lang = 'ko-KR';
  rec.interimResults = true;
  rec.continuous = true;
  rec.maxAlternatives = 1;
  bizVoiceSetBtn(true);
  var live = document.getElementById('bz-live');
  if (live) live.textContent = '듣고 있어요… 상호 · 대표자 · 사업자등록번호 · 주소 · 연락처를 말씀해 주세요.';
  function arm() {
    clearTimeout(bizVoiceTimer);
    bizVoiceTimer = setTimeout(function () {
      if (bizVoiceSession === sid && bizVoiceRec === rec) { try { rec.stop(); } catch (e) {} }
    }, 3400);
  }
  rec.onresult = function (ev) {
    if (bizVoiceSession !== sid || bizVoiceRec !== rec) return;
    var fin = '', mid = '';
    for (var i = 0; i < ev.results.length; i++) {
      var r = ev.results[i];
      var tx = (r && r[0] && r[0].transcript) || '';
      if (r && r.isFinal) fin += tx; else mid += tx;
    }
    if (fin) bizVoiceSaid += fin + ' ';
    if (live) live.textContent = (bizVoiceSaid + mid).replace(/\s+/g, ' ').trim();
    arm();
  };
  rec.onerror = function () { bizVoiceStop(true, '마이크를 켜지 못했어요. 마이크 권한을 확인하거나 아래에 글로 적어 주세요.'); };
  rec.onend = function () {
    if (bizVoiceSession !== sid) return;
    var txt = String(bizVoiceSaid || '').trim();
    bizVoiceStop(false, '');
    if (txt) bizVoiceApplyText(txt);
    else bizVoiceManual(true);
  };
  try { rec.start(); arm(); } catch (e) { bizVoiceStop(true, '마이크를 켜지 못했어요.'); }
}
function calcVoiceApplyText(text) {
  var raw = String(text || '').replace(/\s+/g, ' ').trim();
  if (!raw) return null;
  /* v55(#26163 · #26175) — '정정하기 | 싹 지우기 | 이전 단계'는 채우지 않고 그 일부터 */
  if (rkVoiceApplyGuard(raw, 'calc')) return null;
  var merge = rkVoiceHasFix(raw);
  rkVfSnap('calc');
  var p = calcVoiceParse(raw);
  calcVoiceFill(p, merge);
  calcVoiceBanner(p, raw, merge ? ' 말씀하신 항목만 정정해 반영했습니다. 다른 값은 그대로예요!' : '');
  try { calcState('음성 입력을 계산서에 반영했어요. 빠진 칸은 직접 채워 주세요.'); } catch (e) {}
  setTimeout(function () { try { calcState(''); } catch (e) {} }, 6000);
  try { setToast('음성 내용을 계산서에 채웠어요.'); } catch (e) {}
  try { if (window.__rkStat) window.__rkStat('calc_voice', '요금'); } catch (e) {}
  return p;
}
var phVoiceRec = null, phVoiceSaid = '', phVoiceTimer = null, phVoiceSession = 0, phVoiceUI = null;
function phVoiceStopPanel() {
  phVoiceSession++;
  clearTimeout(phVoiceTimer);
  phVoiceTimer = null;
  var rec = phVoiceRec;
  phVoiceRec = null;
  if (rec) {
    try { rec.onresult = null; rec.onend = null; rec.onerror = null; } catch (e) {}
    try { rec.stop(); } catch (e) {}
    try { rec.abort(); } catch (e) {}
  }
  if (phVoiceUI) {
    try { phVoiceUI.btn.classList.remove('on'); phVoiceUI.btn.textContent = ' 음성으로 전체 작성'; } catch (e) {}
    try { if (phVoiceUI.live) phVoiceUI.live.textContent = ''; } catch (e) {}
  }
  phVoiceUI = null;
}
function phVoiceParse(raw) {
  var t = String(raw || '').replace(/\s+/g, ' ').trim();
  var st = pfqParse(t);
  var rx = {n: 0, w: 0, c: 0}, m;
  m = t.match(/투입\s*(\d+)\s*대/); if (m) rx.n = parseInt(m[1], 10) || 0;
  m = t.match(/윈치\s*(\d+)\s*대/); if (m) rx.w = parseInt(m[1], 10) || 0;
  m = t.match(/크레인\s*(\d+)\s*대/); if (m) rx.c = parseInt(m[1], 10) || 0;
  if (!rx.n && !rx.w && !rx.c && /긴급구난/.test(t)) { rx.n = 1; rx.c = 1; }
  var car = pfqCompose({ton: st.ton, carDom: st.carDom, carImp: st.carImp, truckDom: st.truckDom,
                       truckImp: st.truckImp, special: st.special, load: st.load, type: st.type,
                       vehExtra: [], typeExtra: []});
  var memo = t;
  var drop = [st.ton, st.carDom, st.carImp, st.truckDom, st.truckImp, st.special, st.type].filter(Boolean);
  for (var i = 0; i < drop.length; i++) memo = memo.replace(drop[i], ' ');
  memo = memo.replace(/(적재\s*(?:있음|없음|만짐|만재|가득)|공차|빈\s*차)/g, ' ')
    .replace(/(투입|윈치|크레인)\s*\d+\s*대/g, ' ')
    .replace(/\s+/g, ' ').replace(/^[·,.\s]+|[·,.\s]+$/g, '').trim();
  return {car: car, memo: memo.slice(0, 160), rx: rx, st: st};
}
function phVoiceBanner(fbody, p) {
  var box = fbody.querySelector('.phvoice-banner');
  if (!box) return;
  var st = p.st, filled = [], missing = [];
  if (st.ton) filled.push('톤수 ' + st.ton);
  var veh = [st.carDom, st.carImp, st.truckDom, st.truckImp, st.special].filter(Boolean);
  if (veh.length) filled.push('차종 ' + veh.join(' '));
  if (st.load) filled.push(st.load.indexOf('적재') === 0 ? st.load : '적재 ' + st.load);
  if (st.type) filled.push('출동유형 ' + st.type);
  var rx = [];
  if (p.rx.n) rx.push('투입 ' + p.rx.n + '대');
  if (p.rx.w) rx.push('윈치 ' + p.rx.w + '대');
  if (p.rx.c) rx.push('크레인 ' + p.rx.c + '대');
  if (rx.length) filled.push(rx.join(' · '));
  if (p.memo) filled.push('현재상황 ' + p.memo);
  if (!st.ton && !veh.length) missing.push('톤수·차종');
  if (!st.type) missing.push('출동 유형');
  if (!p.memo) missing.push('현재상황 설명');
  var ttl = box.querySelector('.cvb-ttl');
  if (ttl) ttl.textContent = ' 음성 입력 내용을 반영했습니다. 혹시라도 빠진 부분이 있으면 추가 사항을 확인하세요!';
  var f = box.querySelector('.phv-filled');
  if (f) f.innerHTML = filled.length ? '채운 항목: <b>' + filled.join('</b> · <b>') + '</b>' : '채운 항목이 없어요. 톤수·차종을 함께 말씀해 주세요.';
  var ms = box.querySelector('.phv-missing');
  if (ms) ms.innerHTML = missing.length ? '아직 비어 있어요: <b>' + missing.join('</b> · <b>') + '</b> — 직접 확인해 주세요.' : '빠른 선택 칸과 입력칸이 모두 채워졌어요.';
  box.hidden = false;
  try { box.scrollIntoView({block: 'start', behavior: 'smooth'}); } catch (e) { try { box.scrollIntoView(); } catch (e2) {} }
}
function phVoiceApply(fbody, raw) {
  var t = String(raw || '').replace(/\s+/g, ' ').trim();
  if (!t || !fbody) return null;
  var p = phVoiceParse(t);
  var car = fbody.querySelector('.pf-car'), memo = fbody.querySelector('.pf-memo');
  var bar = fbody.querySelector('.pfq');
  if (car && p.car) {
    car.value = p.car;
    try { car.dispatchEvent(new Event('input', {bubbles: true})); } catch (e) {}
  }
  if (memo && p.memo) {
    memo.value = p.memo;
    try { memo.dispatchEvent(new Event('input', {bubbles: true})); } catch (e) {}
  }
  if (bar && (p.rx.n || p.rx.w || p.rx.c)) {
    try { rkRxApply(bar, {n: p.rx.n || 1, w: p.rx.w || 0, c: p.rx.c || 0}); } catch (e) {}
  }
  try { pfqRender(bar); } catch (e) {}
  phVoiceBanner(fbody, p);
  try { setToast('음성 내용을 차량 정보에 채웠어요.'); } catch (e) {}
  try { if (window.__rkStat) window.__rkStat('veh_voice', '차량'); } catch (e) {}
  return p;
}
function phVoiceBlock(fbody) {
  var wrap = document.createElement('div');
  wrap.className = 'phvoice';
  wrap.innerHTML = '<div class="cvbanner phvoice-banner" role="status" aria-live="polite" hidden>'
    + '<button type="button" class="cvb-x" aria-label="안내 닫기"><svg class="rk-ico" width="12" height="12" aria-hidden="true" focusable="false"><use href="#i-x"/></svg></button>'
    + '<b class="cvb-ttl"></b><span class="cvb-line phv-filled"></span><span class="cvb-line phv-missing"></span></div>'
    + '<div class="calc-voice"><button type="button" class="cv-btn phv-btn"> 음성으로 전체 작성</button>'
    + '<div class="cv-live phv-live" aria-live="polite"></div>'
    + '<p class="cv-hint">예) “5톤 메가트럭 적재 있음 긴급구난 투입 2대 우측으로 빠짐”<br>톤수·차종·적재·출동유형·투입/윈치/크레인 대수·현재상황을 한 번에 채웁니다.</p>'
    + '<div class="cv-manual" hidden><textarea rows="2" placeholder="음성 대신 여기에 붙여넣거나 적어 주세요."></textarea>'
    + '<button type="button" class="cv-apply">이 내용으로 채우기</button></div></div>';
  var btn = wrap.querySelector('.phv-btn');
  var live = wrap.querySelector('.phv-live');
  var manual = wrap.querySelector('.cv-manual');
  var ta = wrap.querySelector('textarea');
  var banner = wrap.querySelector('.phvoice-banner');
  banner.querySelector('.cvb-x').onclick = function () { banner.hidden = true; };
  wrap.querySelector('.cv-apply').onclick = function () {
    var v = String(ta.value || '').trim();
    if (!v) { setToast('먼저 채울 내용을 적어 주세요.'); return; }
    phVoiceApply(fbody, v);
    manual.hidden = true;
  };
  btn.onclick = function () {
    if (phVoiceRec) { phVoiceStopPanel(); return; }
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      manual.hidden = false;
      setToast('이 브라우저는 음성 인식을 지원하지 않아요. 아래에 글로 적어 주세요.');
      return;
    }
    manual.hidden = true;
    try { if (listening || recog) stopListening(); } catch (e) {}
    try { stopSpeaking(); } catch (e) {}
    var rec = new SR();
    phVoiceRec = rec;
    phVoiceSaid = '';
    phVoiceUI = {btn: btn, live: live};
    var sid = ++phVoiceSession;
    rec.lang = 'ko-KR'; rec.interimResults = true; rec.continuous = true; rec.maxAlternatives = 1;
    btn.classList.add('on');
    btn.textContent = ' 듣는 중… (다시 누르면 멈춤)';
    live.textContent = '듣고 있어요… 말씀해 주세요.';
    function arm() {
      clearTimeout(phVoiceTimer);
      phVoiceTimer = setTimeout(function () {
        if (phVoiceSession === sid && phVoiceRec === rec) { try { rec.stop(); } catch (e) {} }
      }, 3200);
    }
    rec.onresult = function (ev) {
      if (phVoiceSession !== sid || phVoiceRec !== rec) return;
      var fin = '', mid = '';
      for (var i = 0; i < ev.results.length; i++) {
        var r = ev.results[i];
        var tx = (r && r[0] && r[0].transcript) || '';
        if (r && r.isFinal) fin += tx; else mid += tx;
      }
      if (fin) phVoiceSaid += fin + ' ';
      live.textContent = (phVoiceSaid + mid).replace(/\s+/g, ' ').trim();
      arm();
    };
    rec.onerror = function () { phVoiceStopPanel(); manual.hidden = false; setToast('마이크를 켜지 못했어요. 마이크 권한을 확인해 주세요.'); };
    rec.onend = function () {
      if (phVoiceSession !== sid) return;
      var txt = String(phVoiceSaid || '').trim();
      phVoiceStopPanel();
      if (txt) phVoiceApply(fbody, txt);
      else manual.hidden = false;
    };
    try { rec.start(); arm(); } catch (e) { phVoiceStopPanel(); manual.hidden = false; }
  };
  return wrap;
}
function rkFixPlaceSpeech(t) {
  var s = String(t || '');
  if (!s) return s;
  if (/아이\s*씨/i.test(s) && !/(전화|문자|연락처|주소록|저장)/.test(s)) {
    s = s.replace(/^아이\s*씨\s*/, 'IC ')
         .replace(/([가-힣]{1,6})(\s*)아이\s*씨/g, function (m0, w, sp) {
           /* '없네 아이씨'·'하네 아이씨'처럼 동사·감탄 끝에 붙은 것은 지명이 아니다 */
           if (sp && /(네|요|다|까|죠|지|냐|래|게|면|고|며|해|줘|워|와|러|려|라|자|든|던|함|임|음|슴|쇼|랑|당|잖|거든)$/.test(w)) return m0;
           return w + 'IC';
         });
  }
  return s;
}
function handleUser(raw, fromVoice) {
  var rawT = String(raw || '').trim();
  var t = rkFixPlaceSpeech(rawT);
  /* v81 — 음성인식이 비틀어 놓은 것을 바로잡았으면 서버 학습 로그에 남긴다 */
  if (t && t !== rawT) { try { rkLearnLog('misheard', rawT, t, rkLearnCtx()); } catch (eLg0) {} }
  if (!t) return;
  try { window.__rkLastVoice = fromVoice ? Date.now() : 0; } catch (eLv) {}   /* v70(#29858) — 말로 물었는지 */
  /* v537(#66393) — "일상모드"·"견인차모드" 한 마디로 모드 전환 */
  try { if (typeof rkModeCmd === 'function' && rkModeCmd(t)) return; } catch (eMode0) {}
  /* v547 — 생활↔견인 모드 자동 전환(확실한 신호에서만 · 음성 방송 후 전환) */
  try { if (window.rkModeAutoScan) rkModeAutoScan(t); } catch (eMode1) {}
  helloStop();
  /* v519 — "나중에 얘기하자"·"나중에 봐"·"대화 종료"·"대화 그만" — 하던 음성 대화를 바로 끝낸다 */
  try { if (rkTalkEndCmd(t)) { rkTalkHangUp(); return; } } catch (eTalkEnd0) {}
  /* v595 — "메시지 창 보여줘" · "95주2713 거리 40킬로로 수정해 줘" · "김성균 청구 내역 보여줘" */
  try { if (window.rkVsWinCmd && rkVsWinCmd(t)) return; } catch (eWin595) {}
  try { if (window.rkInvVoiceCmd && rkInvVoiceCmd(t)) return; } catch (eInv595) {}
  /* v65(#28168) — 방금 찍은 사진·영상은 "보내줘" 한 마디로 번호 | 상황실로 바로 보낸다.
     ("어느 번호나 상황실?" 하고 기다리는 중이면 "010-…"·"상황실" 한 마디로 끝난다) */
  try {
    if (rkPendAsk(t)) {
      try { window._lastAsk = { text: t, at: Date.now() }; } catch (e0) {}
      return;
    }
  } catch (e0) {}
  /* v542 — "특수장비를 이용해서 구난작업을 하셨나요?" 질문 대기 중 — "네/응/아니오/안 했어"로 바로 답한다 */
  try {
    if (rkSpecAskPending && rkSpecAskCmd(t)) {
      try { window._lastAsk = { text: t, at: Date.now() }; } catch (eSp0) {}
      return;
    }
  } catch (eSp1) {}
  /* v44(#23956 #23961) — 지난 질문의 '자세히 보기' 내용(요금 3구간 등)이 이번 답변에 붙지 않게 비운다.
     ('자세히 알려줘'라고 되물을 때 쓰도록 직전 것은 따로 들고 있는다) */
  rkLastDetailPrev = lastDetail;
  lastDetail = null;
  /* v43(#23553) — 차량 정보 입력에서 고른 차종·톤수·적재·위치를 기억해, 차종을 다시 말하지 않은
     짧은 추가질문은 그 기억과 합쳐 해석한다 (말풍선에 보이는 글은 고객이 쓴 그대로) */
  rkVehRememberText(t);   /* 이번에 말한 차종·톤수·적재도 세션 기억에 남긴다 (새 차종이면 갈아탄다) */
  var tq = rkVehWithContext(t);
  /* 새 질문이 들어오면 이전 답변 음성은 즉시 끊고, 써지던 타자기도 마저 완성한다 */
  stopSpeaking();
  /* v532 — 방금 “네이버 · 유튜브로 연결해 드릴까요?” 제안이 떠 있으면 “네”·“유튜브”·“네이버”는
     서로 대화 시작보다 먼저 그 연결로 간다(가사·노래 버튼과 짝) */
  try {
    var _mw532 = rkMusicPendWhich(t);
    if (_mw532) {
      try { rkEnterChat(); } catch (eMw0) {}
      try { addBub('me', t); } catch (eMw1) {}
      try { awaiting = ''; } catch (eMw2) {}
      try { rkMusicOpen(window._rkMusLast || null, _mw532); } catch (eMw3) {}
      return;
    }
  } catch (eMw532) {}
  if (typeof rkChatAskPending !== 'undefined' && rkChatAskPending) {
    var wasPending = true;
    rkChatAskPending = false;
    if (typeof rkChatYesCmd === 'function' && rkChatYesCmd(t)) {
      try { rkChatAskYes(); } catch (eY) {}
      return;
    }
  }
  try { rkChatAskStop(); } catch (eC77) {}   /* v77 — '서로 대화할까요?' 대기 중이었으면 그만 */
  try { if (typeof rkStandbyStop === 'function') rkStandbyStop(); } catch (eS1) {}
  finishAiTyping();
  resetSpeakButtons();   /* 읽던 말풍선 버튼도 함께 원복 */
  answerQuiet = !rkAutoVoice;   /* v74 — 자동 음성안내는 기본 꺼짐(켠 경우에만 답을 소리로 읽는다) */
  /* v77 — '음성으로 실행' 중 말로 물었으면 이번 답변은 소리로도 읽는다(티키타카 대화).
     글로 적어 보냈으면 표시를 지워 v74 그대로 조용히 답한다. */
  try { rkHfMarkTurn(!!fromVoice); } catch (e77m) {}
  noteAsk(t);
  window._lastAsk = {text: t, at: Date.now()};
  /* 자동차 관련 문의(견인 | 구난 | 출동 | 요금 | 고장 | 사고 | 폐차 등)에만
     답변에 '차량 정보 입력(현장 출동 접수)' 막대를 붙인다 — 날씨 | 일반 검색은 빼고 깔끔하게 */
  var lowQ = String(t).toLowerCase();
  /* v36 — 외국어(영어·중국어·일본어·베트남어) 문의 감지 + 질문 말풍선 한국어 번역 자막 */
  var fLang = rkForeignLang(t);
  window._lastKoSub = '';
  rkTonPickedSec = 0;    /* 새 질문 — 직전 톤 팝업 선택은 지운다 */
  window._lastForeign = fLang ? {text: t, lang: fLang, at: Date.now()} : null;
  rkVehLeft = ((isBizAsk(lowQ) || (!!fLang && rkBizForeign(lowQ))) && !isWeatherAsk(lowQ)) ? 1 : 0;
  rkEnterChat();         /* 대화 화면으로 — 제스처 안에서 히스토리 한 칸 */
  var qb = addBub('me', t);
  /* v518 — "외국인입니다"·외국어 첫 말은 전체화면 양방향 통역 창을 자동으로 열어 준다 */
  try {
    if (typeof rkTrAutoAsk === 'function' && rkTrAutoAsk(t)) return;
    if (fLang && typeof rkTrOpen === 'function' && typeof rkTrIsOpen === 'function' && !rkTrIsOpen()) rkTrOpen(fLang);
  } catch (eTr518) {}
  /* v80 — "기억해 둬 …"·"기억 지워"·"잊어 버려"·"기억 초기화" */
  try { if (rkMemCmd(t)) return; } catch (eMem) {}
  /* v148 — 한국어 → 영어·중국어·일본어·베트남어 번역 요청 */
  try { if (rkKoToForeignCmd(t)) return; } catch (eTr) {}
  /* v80 — "발안이 아니고 평택IC" 같은 정정을 학습 */
  try { rkMemFixLearn(t); } catch (eFix) {}
  try { rkMemLearnPlace(t); } catch (ePl) {}
  if (fLang && qb) rkAskSub(qb, t, fLang);
  askSeq++;                        /* 새 질문 번호 — 직전 질문의 답변이 뒤늦게 끼어들지 않게 */
  /* 주변 장소 | 일반 검색은 타이핑 지연 없이 이 클릭(제스처) 안에서 바로 답한다
     — 그 답이 네이버지도 새 창을 여는 window.open을 팝업 차단에 걸리지 않게 한다 */
  if (searchAsk(t)) { respond(t); return; }
  showTyping(function () { respond(tq); try { rkImgOpenAfter(); } catch (e) {} }, askSeq);
}
var typingTimer = null, speakTimer = null, speakSeq = 0, askSeq = 0, typingBub = null;
function showTyping(done, turn) {
  var log = document.getElementById('v-log');
  var orb = document.getElementById('orb');
  var bub = null;
  if (log) {
    bub = document.createElement('div');
    bub.className = 'bub ai typing-bub';
    bub.innerHTML = '<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>';
    log.appendChild(bub);
    while (log.children.length > 14) log.removeChild(log.firstChild);
    log.scrollTop = log.scrollHeight;
  }
  typingBub = bub;
  if (orb) { orb.classList.remove('connecting', 'listening', 'speaking'); orb.classList.add('thinking'); }
  clearTimeout(typingTimer);
  var myTurn = (turn == null) ? askSeq : turn;
  typingTimer = setTimeout(function () {
    typingBub = null;
    if (bub && bub.parentNode) bub.parentNode.removeChild(bub);
    if (orb) orb.classList.remove('thinking');
    if (myTurn !== askSeq) return;   /* 마이크를 다시 눌러 이 질문을 접었으면 옛 답을 하지 않는다 */
    done();
  }, 130);
}
var REPAIR_AREAS = ['서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종',
  '수원', '성남', '용인', '화성', '평택', '안산', '시흥', '고양', '부천', '김포', '이천', '안성', '파주', '의정부',
  '분당', '일산', '판교', '동탄', '하남', '남양주', '광명', '군포', '오산', '원주', '춘천', '강릉', '속초',
  '청주', '충주', '천안', '아산', '당진', '서산', '논산', '전주', '익산', '군산', '김제', '목포', '순천', '여수', '광양', '나주',
  '포항', '경주', '구미', '안동', '김천', '창원', '김해', '양산', '거제', '진주', '통영', '마산', '제주', '서귀포',
  '강남', '서초', '송파', '강동', '영등포', '마포', '노원', '강서', '수성', '달서', '유성', '대덕', '남동', '부평', '연수', '광산', '울주'];
var REPAIR_INFO = {
  domestic: { name: '승용차 | SUV(국산)', word: '1급 자동차공업사',
    line: '제조사 직영 | 협력 서비스센터(현대 블루핸즈 | 기아 오토큐 | 쉐보레 | 르노코리아 | KGM)나 사고 판금 | 도색 | 보험수리까지 되는 1 | 2급 종합공업사' },
  imported: { name: '수입차', word: '수입차 정비소',
    line: '브랜드 공식 서비스센터나 수입차 전문 1급 공업사(진단 장비 | 순정 부품 보유)' },
  ev: { name: '전기차 | 하이브리드', word: '전기차 정비소',
    line: '고전압 배터리 안전 진단이 가능한 전기차 전담 서비스센터 | 인증 공업사' },
  heavy: { name: '대형 화물차 | 버스 | 특장차', word: '대형트럭 정비소',
    line: '대형 상용차 전용 사업소(현대 상용 블루핸즈 | 타타대우 서비스센터 | 볼보 | 스카니아 | 만 | 벤츠 트럭 센터)나 대형차 1급 공업사 (일반 카센터는 리프트 용량 | 진입로가 안 돼 못 들어가는 경우가 많습니다)' }
};
function repairType(low) {
  if (/전기\s*차|전기차|ev\s*6|ev6|아이오닉|하이브리드|플러그인|phev|테슬라|니로|코나\s*일렉트릭|수소차/.test(low)) return 'ev';
  var rton = parseTon(low);
  if (/대형|화물|트럭|버스|트랙터|윙바디|냉동|탑차|특장|덤프|카고|굴착|중장비/.test(low)
      || (rton !== null && rton >= 5)) return 'heavy';
  if (/수입|벤츠|bmw|비엠|아우디|폭스바겐|볼보|미니|포르쉐|렉서스|토요타|혼다|재규어|랜드로버|지프|마세라티|페라리/.test(low)) return 'imported';
  if (/승용|suv|세단|경차|승합|국산|현대|기아|제네시스|르노|쉐보레|kgm|쌍용/.test(low)) return 'domestic';
  return '';
}
function repairRegionIn(low) {
  for (var i = 0; i < REPAIR_AREAS.length; i++) {
    if (low.indexOf(REPAIR_AREAS[i]) >= 0) return REPAIR_AREAS[i].replace(/^\s+/, '');
  }
  return '';
}
function appendRepairActions(bub, query, region) {
  if (!bub) return;
  var row = document.createElement('div');
  row.className = 'bub-acts';

  function geoOnce() {
    if (region || lastLat || lastLng) return;   /* 지역명 | 좌표가 있으면 그대로 연다 */
    try { findMyLocation(function () {}); } catch (e) {}
  }

  var nv = document.createElement('a');
  nv.className = 'bub-act map naver';
  nv.href = 'https://map.naver.com/p/search/' + encodeURIComponent(query);
  nv.target = '_blank'; nv.rel = 'noopener';
  nv.textContent = ' 네이버지도에서 찾기';
  nv.addEventListener('click', geoOnce);

  var kk = document.createElement('a');
  kk.className = 'bub-act map kakao';
  kk.href = 'https://map.kakao.com/?q=' + encodeURIComponent(query);
  kk.target = '_blank'; kk.rel = 'noopener';
  kk.textContent = ' 카카오맵에서 찾기';
  kk.addEventListener('click', geoOnce);

  row.appendChild(nv);
  row.appendChild(kk);
  bub.appendChild(row);

  var body = '[렉카연대 수리입고 | 견적 상담]\n';
  body += '• 문의: ' + (askedLog.slice(-3).join(' | ') || '수리업체 안내') + '\n';
  body += '• 희망: 견인부터 협력 공업사 입고까지 원스톱\n';
  body += infoBlock() + '\n';
  body += '• 접수: 1599-4984 | 010-4949-1079 | 010-8753-4982';
  appendSmsAction(bub, '01049491079', ' 010-4949-1079', body);
  appendSmsAction(bub, '01087534982', ' 010-8753-4982', body);
}
function replyRepair(low) {
  var type = repairType(low);
  var region = repairRegionIn(low);
  var where = region ? region + ' 기준' : '현재 위치 기준';
  var text;

  if (type) {
    var info = REPAIR_INFO[type];
    text = '네, ' + info.name + ' 수리업체를 찾아드립니다.\n'
      + '• ' + info.name + ': ' + info.line + '\n'
      + '• 렉카연대는 전국 사고차량 무료견적 | 이동정비 | 협력 공업사 입고 연결까지 함께 합니다. 견인부터 수리 입고까지 원스톱으로 상담받으실 수 있어요.';
  } else {
    text = '네, 수리업체는 차종에 따라 가야 할 곳이 다릅니다.\n'
      + '• 승용차 | SUV(국산): ' + REPAIR_INFO.domestic.line + '\n'
      + '• 수입차: ' + REPAIR_INFO.imported.line + '\n'
      + '• 전기차 | 하이브리드: ' + REPAIR_INFO.ev.line + '\n'
      + '• 대형 화물차 | 버스 | 특장차: ' + REPAIR_INFO.heavy.line + '\n'
      + '• 렉카연대는 전국 사고차량 무료견적 | 이동정비 | 협력 공업사 입고 연결까지 함께 합니다. 견인부터 수리 입고까지 원스톱으로 상담받으실 수 있어요.';
  }

  text += '\n아래 지도 버튼을 누르면 ' + where + '으로 ' + (type ? REPAIR_INFO[type].word : '차종에 맞는 정비소')
        + '를 바로 검색해 드립니다.' + (region ? '' : ' 위치를 아직 몰라 GPS 확인을 함께 요청합니다.');

  var bub = addBub('ai', text);
  appendRepairActions(bub, ((region ? region + ' ' : '') + (type ? REPAIR_INFO[type].word : '자동차 정비소')).trim(), region);
  /* v512 — 앞 대화의 차종(예: 링컨 MKX)을 함께 넘겨 그 차종에 맞는 정비소를 사진 카드로 */
  try {
    var _rq = ((region ? region + ' ' : '') + '카센터').trim();
    rkPlaceCardsInto(bub, _rq, { want: 'shop' });
  } catch (eRp) {}
  say('차종에 맞는 수리업체 안내를 보여드렸습니다. 지도 버튼으로 주변 업체를 바로 찾아보세요.');
  var log = document.getElementById('v-log');
  if (log) scrollBubIntoRead(log, bub);
}
var RK_PARTNER_SHOPS = [{"id": "kumho1", "name": "(주)금호1급자동차정비공장", "addr": "경기도 화성시 팔탄면 무하로 234", "addr2": "하저리 1016-3", "tel": "031-357-7025", "fax": "031-357-7052", "lat": 37.180064, "lng": 126.865943, "fields": "1급 자동차종합정비 · 특장차/윙바디 수리·제작 · 판금·도색 · 타이어(금호타이어 대리점)", "keys": ["금호공업사", "금호 공업사", "금호1급", "금호 1급", "금호일급", "금호자동차", "금호자동차정비", "금호정비", "금호 정비", "금호타이어"], "re": "특장차\\s*(?:수리|제작|정비|공업사)|윙\\s*바디\\s*(?:수리|제작|정비|공업사)|1\\s*급\\s*(?:자동차\\s*)?(?:공업사|정비)|사고\\s*차\\s*(?:수리|정비)\\s*(?:업체|공업사)|화성\\s*(?:공업사|정비|수리|특장)"}];
function rkPartnerShopIn(low) {
  var t = String(low || '').replace(/\s+/g, ' ').trim();
  if (!t) return null;
  var i, j, s, hit;
  for (i = 0; i < RK_PARTNER_SHOPS.length; i++) {
    s = RK_PARTNER_SHOPS[i];
    hit = false;
    for (j = 0; j < (s.keys || []).length; j++) {
      if (t.indexOf(s.keys[j]) >= 0) { hit = true; break; }
    }
    if (!hit && s.re) { try { hit = new RegExp(s.re).test(t); } catch (e) { hit = false; } }
    if (hit) return s;
  }
  /* 이름 없이 분야 | 지역만 말했을 때 — '특장차 수리', '윙바디 수리 업체', '화성 공업사' */
  var field = /특장차\s*(?:수리|제작|정비|공업사)|윙\s*바디\s*(?:수리|제작|정비|공업사)|1\s*급\s*(?:자동차\s*)?(?:공업사|정비)|사고\s*차\s*(?:수리|정비)\s*(?:업체|공업사)|화성\s*(?:공업사|정비|수리|특장)/.test(t);
  var shopWord = /업체|공업사|정비|수리|추천|어디|알려|소개|전화|연결|위치|주소|찾|있나|있어/.test(t);
  if (field && shopWord) return RK_PARTNER_SHOPS[0] || null;
  return null;
}
function rkRegsKindMatches(t) {
  var out = [], seen = {};
  function put(k) { if (!seen[k]) { seen[k] = 1; out.push(k); } }
  if (/폐차/.test(t)) put('폐차장');
  if (/빵꾸|빵구|펑크|타이어/.test(t)) { put('출장빵꾸'); put('타이어 매장'); }   /* v72(#30549 · #30561) */
  if (/출장\s*정비|방문\s*정비/.test(t)) put('출장정비');
  if (/윙\s*바디|리프트|특장/.test(t)) put('윙바디·리프트');
  if (/대형/.test(t)) put('대형 정비');
  if (/소형/.test(t)) put('소형 정비');
  if (/카\s*센터|카센타/.test(t)) put('카센터');
  if (/공업사|1\s*급|종합\s*정비|정비소|정비/.test(t)) { put('대형 정비'); put('소형 정비'); put('카센터'); }
  if (/렉카|견인|구난/.test(t)) put('렉카·견인');
  return out;
}
function rkRegsRegionOf(t) {
  var s = String(t || '');
  for (var i = 0; i < REPAIR_AREAS.length; i++) if (s.indexOf(REPAIR_AREAS[i]) >= 0) return REPAIR_AREAS[i];
  return '';
}
var RK_REGION_WORDS = ['서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종', '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주',
  '수원', '성남', '고양', '용인', '부천', '안산', '안양', '시흥', '화성', '평택', '김포', '광명', '군포', '오산', '이천', '파주', '의정부', '남양주', '하남', '구리', '포천', '양주', '동두천', '과천', '여주', '양평', '가평', '연천', '안성', '김포',
  '춘천', '원주', '강릉', '속초', '동해', '삼척', '홍천', '횡성', '영월', '평창', '정선', '철원', '화천', '양구', '인제', '양양',
  '청주', '충주', '제천', '보은', '옥천', '영동', '진천', '음성', '단양', '증평', '괴산',
  '천안', '공주', '보령', '아산', '서산', '논산', '계룡', '당진', '금산', '부여', '서천', '청양', '홍성', '예산', '태안',
  '전주', '군산', '익산', '정읍', '남원', '김제', '완주', '진안', '무주', '장수', '임실', '순창', '고창', '부안',
  '목포', '여수', '순천', '나주', '광양', '담양', '곡성', '구례', '고흥', '보성', '화순', '장흥', '강진', '해남', '영암', '무안', '함평', '영광', '장성', '완도', '진도', '신안',
  '포항', '경주', '김천', '안동', '구미', '영주', '영천', '상주', '문경', '경산', '군위', '의성', '청송', '영양', '영덕', '청도', '고령', '성주', '칠곡', '예천', '봉화', '울진', '울릉',
  '창원', '진주', '통영', '사천', '김해', '밀양', '거제', '양산', '의령', '함안', '창녕', '남해', '하동', '산청', '함양', '거창', '합천', '서귀포', '인계동', '매탄동', '영통동', '정자동', '서현동'];
function rkRegsRegionWords(t) {
  var s = String(t || '');
  var out = [], i;
  var SKIP = {'도구': 1, '야구': 1, '농구': 1, '공구': 1, '기구': 1, '가구': 1, '축구': 1, '배구': 1, '장구': 1, '연구': 1,
    '해군': 1, '공군': 1, '육군': 1, '전군': 1, '퇴근': 1, '출근': 1, '도시': 1, '시내': 1, '중시': 1, '거리': 1};
  var mt = s.match(/[가-힣]{2,6}(?:동|읍|면|구|시|군)/g) || [];
  for (i = 0; i < mt.length; i++) {
    var w = mt[i];
    if (SKIP[w]) continue;
    if (/^\d+$/.test(w)) continue;
    if (out.indexOf(w) < 0) out.push(w);
  }
  for (i = 0; i < RK_REGION_WORDS.length; i++) {
    var r = RK_REGION_WORDS[i];
    if (s.indexOf(r) >= 0 && out.indexOf(r) < 0) out.push(r);
  }
  return out.slice(0, 3);
}
function rkRegsCondFor(t) {
  var s = String(t || '');
  var kind = '';
  try { kind = prtKindFrom(s); } catch (e) { kind = ''; }
  var kindRe = null, i;
  if (kind) {
    for (i = 0; i < RK_SHS_CATS.length; i++) { if (RK_SHS_CATS[i][0] === kind) { kindRe = RK_SHS_CATS[i][1]; break; } }
    if (!kindRe) {
      for (i = 1; i < RK_SHS_CATS.length; i++) {
        var re = RK_SHS_CATS[i][1];
        if (re && re.test(kind)) { kindRe = re; break; }
      }
    }
  }
  return {kind: kind, kindRe: kindRe, words: rkRegsRegionWords(s), q: rkShsNorm(s), subs: rkRegsSubWords(s)};
}
var RK_SUB_WORDS = ['카고크레인', '스카이차', '고소작업차', '사다리차', '펌프카', '윙바디', '냉동탑차', '냉장탑차', '탱크로리', '암롤', '살수차', '로베드',
  '셀프로더', '굴삭기', '중장비', '언더리프트', '대형렉카', '셀프렉카', '견인차', '구난차', '크레인', '렉카', '견인', '구난',
  '타이어', '타야', '빵꾸', '빵구', '펑크', '카센터', '카센타', '공업사', '경정비', '정비', '세차', '손세차', '셀프세차', '광택', '디테일링',
  '폐차', '배터리', '밧데리', '열쇠', '탁송', '렌트카', '사고대차', '중고차', '자동차용품', '용품점', '블랙박스', '썬팅'];
function rkRegsSubWords(t) {
  var s = String(t || ''), out = [];
  for (var i = 0; i < RK_SUB_WORDS.length; i++) { if (s.indexOf(RK_SUB_WORDS[i]) >= 0) out.push(RK_SUB_WORDS[i]); }
  return out;
}
function rkRegsShopHit(r, cond) {
  if (!r || !cond) return false;
  var qn = cond.q || '';
  var nameN = rkShsNorm(r.name), telN = rkShsNorm(r.tel);
  if (nameN && qn && (qn === nameN || (nameN.length >= 2 && qn.indexOf(nameN) >= 0))) return true;
  if (telN && telN.length >= 7 && qn.indexOf(telN) >= 0) return true;
  var hasKind = !!cond.kind, hasRegion = !!(cond.words && cond.words.length);
  if (!hasKind && !hasRegion) return false;      /* 업종·지역을 말하지 않았으면 우선노출하지 않는다 */
  var hayAll = rkShsNorm([r.name, r.kind, r.type, r.item].filter(Boolean).join(' '));
  /* 질문에 더 콕 집은 말(카고크레인·스카이차·윙바디·카센타·세차… )이 있으면 그 말이 업체에도 있어야 한다 */
  var subs = cond.subs || [];
  if (subs.length) {
    var subOk = false;
    for (var si = 0; si < subs.length; si++) { if (hayAll.indexOf(rkShsNorm(subs[si])) >= 0) { subOk = true; break; } }
    if (!subOk) return false;
  }
  if (hasKind) {
    var k = rkShsNorm(r.kind), kk = rkShsNorm(cond.kind);
    var ok = false;
    if (k && kk && (k === kk || k.indexOf(kk) >= 0 || kk.indexOf(k) >= 0)) ok = true;
    if (!ok && cond.kindRe) { try { ok = cond.kindRe.test([r.name, r.kind, r.type, r.item].filter(Boolean).join(' ')); } catch (eRe) { ok = false; } }
    if (!ok) return false;
  }
  if (hasRegion) {
    var where = rkShsNorm([r.area, r.addr].filter(Boolean).join(' '));
    for (var i = 0; i < cond.words.length; i++) {
      var w = rkShsNorm(cond.words[i]);
      var stem = w.replace(/(동|읍|면|구|시|군)$/, '');
      if (where.indexOf(w) < 0 && !(stem.length >= 2 && where.indexOf(stem) >= 0)) return false;
    }
  }
  return true;
}
var RK_REGS_TEST_NAMES = ['테스트약국', '테스트분식', '시흥시온카센터', '해운대대형렉카', '목감동김밥천국', '테스트가게', '테스트업체'];
var RK_REGS_TEST_TELS = ['0310001111', '0310002222', '0319997777', '0310000000'];
function rkRegsAutoKind(rec) {
  if (!rec) return '';
  var hay = [rec.name, rec.type, rec.item, rec.kind].filter(Boolean).join(' ');
  if (!hay) return '';
  var best = '', bestScore = 0, i, t;
  for (i = 1; i < RK_SHS_CATS.length; i++) {
    var label = RK_SHS_CATS[i][0], re = RK_SHS_CATS[i][1];
    if (!re || !label || label === '기타') continue;
    try { if (!re.test(hay)) continue; } catch (e) { continue; }
    var toks = String(re.source).split('|'), score = 0;
    for (t = 0; t < toks.length; t++) {
      var w = toks[t];
      if (w && w.length >= 2 && hay.indexOf(w) >= 0) score += w.length * w.length;   /* 긴 낱말이 더 확실한 단서 */
    }
    if (score > bestScore) { bestScore = score; best = label; }
  }
  return bestScore >= 4 ? best : '';
}
function rkRegsFixKind(rec) {
  if (!rec) return rec;
  try {
    /* v526 — 세부 업종(소분류)을 직접 고른 출동회원은 그 분류를 그대로 둔다(글자 추측으로 덮어쓰지 않는다) */
    if (String(rec.subcat || '').trim()) return rec;
    if (rec.isDriver && /렉카|레카|견인|구난|탁송|타이어|빵구|빵꾸|정비|공업사|폐차|특장|크레인/.test(String(rec.kind || ''))) return rec;
    var auto = rkRegsAutoKind(rec);
    if (!auto) return rec;
    var cur = String(rec.kind || '').trim();
    if (!cur || cur === '기타') { rec.kind = auto; return rec; }
    var curRe = rkShsCatRe(cur);
    if (curRe && curRe.test([rec.name, rec.type, rec.item].filter(Boolean).join(' '))) return rec;   /* 지금 분류가 글과 맞으면 그대로 */
    if (RK_PRT_KINDS.indexOf(cur) < 0) { rec.kind = auto; return rec; }   /* 우리 분류가 아니면 자동 */
    rec.kind = auto;   /* 글자와 안 맞는 분류는 바로잡는다 */
    return rec;
  } catch (e) { return rec; }
}
function rkRegsIsTestDummy(r) {
  if (!r) return false;
  var nm = String(r.name || '').replace(/\s+/g, '');
  var tl = String(r.tel || '').replace(/[^0-9]/g, '');
  if (nm && RK_REGS_TEST_NAMES.indexOf(nm) >= 0) return true;
  if (tl && RK_REGS_TEST_TELS.indexOf(tl) >= 0) return true;
  return false;
}
var RK_GENERAL_KIND_RE = /식당|분식|카페|커피|편의점|마트|미용|뷰티|병원|약국|학원|교육|부동산|숙박|세탁|철물|의류|문구|가전|건설|제조|농업|청소|금융|보험|세무|문화|레저|반려|생활|기타/;
function rkRegsIsGeneralKind(r) {
  var k = String((r && r.kind) || '');
  if (!k) return true;   /* 업종 없이 이름만 등록한 매장도 렉카 출동 업체는 아니다 */
  return RK_GENERAL_KIND_RE.test(k);
}
function rkRegsNormalizeKinds() {
  try {
    var a = rkRegsLoad();
    if (!a.length) return 0;
    var n = 0;
    for (var i = 0; i < a.length; i++) {
      var before = String((a[i] && a[i].kind) || '');
      try { rkRegsFixKind(a[i]); } catch (e1) {}
      if (String((a[i] && a[i].kind) || '') !== before) n++;
    }
    if (n) { rkRegsSave(a); try { rkRegsRender(); } catch (e2) {} }
    return n;
  } catch (e) { return 0; }
}
function rkRegsPurgeTest() {  try {
    var a = rkRegsLoad();
    if (!a.length) return 0;
    var keep = a.filter(function (r) { return !rkRegsIsTestDummy(r); });
    var n = a.length - keep.length;
    if (!n) return 0;
    rkRegsSave(keep);
    try { rkRegsRender(); } catch (e1) {}
    try { var bx = custE('shop-search-sheet'); if (bx && !bx.hidden) rkShsRender(); } catch (e2) {}
    return n;
  } catch (e) { return 0; }
}
function rkRegsAsk(text) {
  var t = String(text || '').replace(/\s+/g, ' ').trim();
  if (!t) return null;
  if (/요금|비용|얼마|금액|가격|견적/.test(t)) return null;
  /* v72(#30573) — ‘타이어 매장’·‘출장 빵꾸’처럼 업종 이름만 말한 것도 등록 업체를 찾는다.
     (펑크·빵꾸만 말한 긴급 상황은 여기서 잡지 않고 기존 긴급출동 안내로 보낸다) */
  var cond = rkRegsCondFor(t);          /* v489 — 질문의 업종·지역 조건 (아래 strict 매칭에 쓴다) */
  var intent = /업체|공업사|정비|수리|카\s*센터|카센타|폐차|윙\s*바디|리프트|특장|타이어\s*매장|출장\s*빵꾸|매장|알려|추천|소개|어디|찾|있어|있나|렉카|레카|견인|구난|크레인|세차|광택|경정비|배터리|밧데리|열쇠|탁송|용품점|자동차용품/.test(t);
  /* v489 — “시흥 약국”처럼 업종 + 지역만 말해도 그 지역 매장을 찾는다 */
  if (!intent && cond.kind && cond.words && cond.words.length) intent = true;
  if (!intent) return null;
  /* v489 — ‘렉카 불러줘’·‘출동시켜 줘’는 업체 목록이 아니라 긴급출동 접수 흐름이 먼저다 */
  if (/불러|불러줘|출동|와\s*줘|보내\s*줘|요청|긴급|사고\s*(?:났|나)|고장/.test(t)
      && !/업체|매장|알려|추천|소개|어디|찾|목록/.test(t)) return null;
  /* 이름을 콕 집어 물은 내장 협력 공업사는 기존 안내가 맡는다 */
  var i, j, ks;
  for (i = 0; i < RK_PARTNER_SHOPS.length; i++) {
    ks = RK_PARTNER_SHOPS[i].keys || [];
    for (j = 0; j < ks.length; j++) { if (t.indexOf(ks[j]) >= 0) return null; }
  }
  var all = rkRegsLoad();
  if (!all.length) return null;
  var kinds = rkRegsKindMatches(t);
  /* v486 — 업종 이름으로 바로 찾기: ‘분식점 알려줘’·‘미용실’·‘약국’처럼 어떤 업종이든 먼저 해당 업종 매장만 */
  try {
    var catFirst = prtKindFrom(t);
    if (catFirst && !kinds.length && !rkRegsRegionOf(t)) {
      var br0 = all.filter(function (r) { return rkRegsShopHit(r, cond); });
      if (br0.length) return { list: rkRegsSorted(br0).slice(0, 3), region: '', total: br0.length };
    }
  } catch (eFirst) {}
  var region = '';
  for (i = 0; i < REPAIR_AREAS.length; i++) { if (t.indexOf(REPAIR_AREAS[i]) >= 0) { region = REPAIR_AREAS[i]; break; } }
  var wantWing = /윙\s*바디|리프트|특장/.test(t);
  var wantTire = /타이어|빵꾸|빵구|펑크/.test(t);   /* v72 — 상호·종목에 타이어·빵꾸가 있으면 함께 */
  var list = all.filter(function (r) {
    /* v489 — 업종·지역이 맞지 않는 등록 업체는 우선노출하지 않는다 (질문의 실제 검색 결과를 가리지 않게) */
    if (!rkRegsShopHit(r, cond)) return false;
    var hay = [r.kind, r.name, r.type, r.item].join(' ').replace(/\s+/g, '');
    var kindOk = !kinds.length || !!cond.kind;   /* v489 — 업종을 말했으면 위 strict 매칭이 이미 걸러 냈다 */
    for (var k = 0; k < kinds.length; k++) { if (r.kind === kinds[k]) { kindOk = true; break; } }
    if (!kindOk && wantWing && /윙바디|리프트|특장/.test(hay)) kindOk = true;
    if (!kindOk && wantTire && /타이어|빵꾸|빵구|펑크/.test(hay)) kindOk = true;
    if (!kindOk) return false;
    if (region) {
      var hay2 = [r.area, r.addr, r.name].join(' ').replace(/\s+/g, '');
      if (hay2.indexOf(region) < 0) return false;
    }
    return true;
  });
  if (!list.length) {
    /* v486 — 전국 모든 업종: 분식·식당·카페·미용실·약국·학원·세탁·철물·부동산… 어떤 낱말이든 등록 매장에서 찾는다 */
    var broad = [];
    try { broad = (typeof rkShopSearch === 'function') ? rkShopSearch(t, '', '') : []; } catch (eB) { broad = []; }
    if (broad.length && (prtKindFrom(t) || /가게|매장|업체|어디|알려|추천|소개|찾/.test(t))) {
      return { list: broad.slice(0, 3), region: region, total: broad.length };
    }
    return null;
  }
  list = rkRegsSorted(list);
  return {list: list.slice(0, 3), region: region, total: list.length};
}
function rkRegsCard(r) {
  var card = document.createElement('div');
  card.className = 'prg-card';
  var top = document.createElement('div');
  top.className = 'prg-top';
  var nm = document.createElement('span');
  nm.className = 'prg-name';
  nm.textContent = (r.mou ? ' ' : '') + (r.name || '등록 업체');
  top.appendChild(nm);
  if (r.kind) {
    var kd = document.createElement('span');
    kd.className = 'prg-kind';
    kd.textContent = r.kind;
    top.appendChild(kd);
  }
  if (r.mou) {
    var mb = document.createElement('span');
    mb.className = 'prg-mou';
    mb.textContent = ' MOU 공식 협력업체';
    top.appendChild(mb);
  }
  card.appendChild(top);
  if (r.addr || r.area) {
    var ad = document.createElement('div');
    ad.className = 'prg-line';
    ad.textContent = ' ' + (r.addr || r.area) + (r.area && r.addr ? ' (' + r.area + ')' : '');
    card.appendChild(ad);
  }
  var extra = [r.type, r.item, r.ton, r.truck ? '구난차 ' + r.truck : ''].filter(Boolean).join(' · ');
  if (extra) {
    var ex = document.createElement('div');
    ex.className = 'prg-line';
    ex.textContent = ' ' + extra;
    card.appendChild(ex);
  }
  if (r.photos && r.photos.length) {
    var ph = document.createElement('div');
    ph.className = 'prg-photos';
    r.photos.slice(0, 2).forEach(function (u, i) {
      var im = document.createElement('img');
      im.src = u;
      im.alt = (r.name || '업체') + ' 사진 ' + (i + 1);
      ph.appendChild(im);
    });
    card.appendChild(ph);
  }
  var acts = document.createElement('div');
  acts.className = 'prg-acts';
  if (r.tel) {
    var a1 = document.createElement('a');
    a1.href = 'tel:' + String(r.tel).replace(/[^0-9]/g, '');
    a1.textContent = ' ' + r.tel;
    acts.appendChild(a1);
  }
  if (r.addr || r.name) {
    var a2 = document.createElement('a');
    a2.href = 'https://map.kakao.com/link/search/' + encodeURIComponent([r.name, r.addr].filter(Boolean).join(' '));
    a2.target = '_blank';
    a2.rel = 'noopener';
    a2.textContent = ' 지도에서 보기';
    acts.appendChild(a2);
  }
  if (acts.children.length) card.appendChild(acts);
  return card;
}
function replyPartnerRegs(res) {
  var list = (res && res.list) || [];
  if (!list.length) return;
  /* v489 — 식당·카페·병원·약국·분식·미용실 같은 일반 매장은 렉카 출동 접수(차량 정보 입력·상황실전송)
     안내를 붙이지 않고 전화·지도 카드만 깔끔하게 보여 준다. */
  var generalOnly = true;
  for (var gi = 0; gi < list.length; gi++) { if (!rkRegsIsGeneralKind(list[gi])) { generalOnly = false; break; } }
  if (generalOnly) { try { rkVehLeft = 0; } catch (eG) {} }
  var head = (res.region ? res.region + '에서 ' : '') + '등록된 업체·매장 ' + (res.total > list.length ? list.length + '곳(전체 ' + res.total + '곳)' : list.length + '곳') + '을 안내해 드립니다.'
    + (list[0] && list[0].mou ? '  MOU 공식 협력업체를 먼저 모셨습니다.' : '');
  var lines = list.map(function (r) {
    return '• ' + (r.mou ? ' ' : '') + (r.name || '') + (r.kind ? ' (' + r.kind + ')' : '')
      + (r.addr ? ' — ' + r.addr : '') + (r.tel ? ' · ' + r.tel : '');
  });
  var b = addBub('ai', head + '\n' + lines.join('\n'));
  if (b) {
    var wrap = document.createElement('div');
    wrap.className = 'prg-wrap';
    list.forEach(function (r) { try { wrap.appendChild(rkRegsCard(r)); } catch (e) {} });
    b.appendChild(wrap);
    var log = document.getElementById('v-log');
    if (log) scrollBubIntoRead(log, b);
  }
  say(head);
  if (window.__rkStat) { try { window.__rkStat('regs_ask', (res.region || '') + ' ' + list.length); } catch (e) {} }
}
function rkPartnerShopAsk(low) {
  var t = String(low || '').replace(/\s+/g, ' ').trim();
  var s = rkPartnerShopIn(t);
  if (!s) return null;
  if (/요금|비용|얼마|금액|가격/.test(t)) return null;      /* 금액 | 견적은 기존 요금 안내로 */
  /* 전화를 말했으면 바로 건다. '번호 알려 줘' | '주소' | '추천'은 정보 안내로 */
  var call = /전화|콜|통화|걸어|걸까|연결|걸/.test(t)
    && !/번호|알려|어디|위치|주소|추천|소개|뭐|무엇/.test(t);
  return {shop: s, call: call};
}
function replyPartnerShop(s, call) {
  if (!s) s = RK_PARTNER_SHOPS[0];
  if (!s) return;
  var log = document.getElementById('v-log');
  if (!log) return;
  var tel = s.tel;
  var shortName = String(s.name).replace(/^\(주\)\s*/, '');
  var dest = {name: s.name, lat: s.lat, lng: s.lng, address: s.addr};
  var headTxt = call ? (' ' + shortName + ' ' + tel + '로 전화 연결합니다.')
                     : ' 렉카연대 제휴 공업사입니다.  MOU 공식 협력업체';
  /* 본문 글자로 상호 | 주소 | 전화번호가 모두 남는다(자막 | 복사 | 읽기에도 같은 문장) */
  var tailTxt = [
    s.name + '입니다.',
    '주소는 ' + s.addr + ' (' + s.addr2 + '), 대표전화는 ' + tel + ', 팩스는 ' + s.fax + '입니다.',
    s.fields + '를 합니다.',
    '수리 무료견적과 견인 입고 상담은 010-8753-4982로 받으실 수 있습니다.'
  ].join('\n');
  var full = headTxt + '\n' + tailTxt;
  document.body.classList.add('chatting');
  var b = document.createElement('div');
  b.className = 'bub ai';
  b._fullText = full;                 /* 읽기 | 복사는 이 문장 그대로 */
  rememberAiReply(full);
  appendBubX(b);
  var head = document.createElement('div');
  head.className = 'tosong-head';
  head.textContent = headTxt;
  b.appendChild(head);
  var tail = document.createElement('div');
  tail.className = 'tosong-tail';
  tail.textContent = tailTxt;
  b.appendChild(tail);
  /* 제휴 탁송업체 카드와 같은 모양 — 분홍 전화 버튼 + 카카오맵 | 내비 | 수리 무료견적 버튼을
     같은 폭으로 세로로 세운다(업체명 + 대표번호가 버튼 글자로도 남는다). */
  var telRow = document.createElement('div');
  telRow.className = 'tosong-tel';
  var a = document.createElement('a');
  a.className = 'bub-act call';
  a.href = 'tel:' + String(tel).replace(/[^0-9]/g, '');
  a.textContent = ' ' + shortName + ' ' + tel;
  a.setAttribute('aria-label', '전화 연결 (' + tel + ')');
  telRow.appendChild(a);
  var kk = document.createElement('a');
  kk.className = 'bub-act map kakao';
  kk.href = 'https://map.kakao.com/link/map/' + encodeURIComponent(s.name) + ',' + s.lat + ',' + s.lng;
  kk.target = '_blank';
  kk.rel = 'noopener';
  kk.textContent = ' 카카오맵 위치';
  telRow.appendChild(kk);
  var nv = document.createElement('a');
  nv.className = 'bub-act map navi';
  nv.href = navUrlKakao(dest);
  nv.setAttribute('aria-label', s.name + ' 내비게이션 바로 연결');
  nv.textContent = ' 내비게이션 바로 연결';
  nv.onclick = function (ev) {
    try { if (ev && ev.preventDefault) ev.preventDefault(); } catch (e) {}
    try { openNaviSheet(dest); } catch (e) {}
    return false;
  };
  telRow.appendChild(nv);
  b.appendChild(telRow);
  appendBubX(b);
  log.appendChild(b);
  while (log.children.length > 14) log.removeChild(log.firstChild);
  /* 수리 무료견적 접수 — 웹은 문자 앱, 미니앱은 접수 내용 복사(appendSmsAction 이 둘을 갈라 준다).
     만든 버튼은 같은 폭 버튼 줄(telRow)로 옮겨 다른 버튼과 나란히 세운다. */
  appendSmsAction(b, '01087534982', ' 수리 무료견적 010-8753-4982',
    ['[렉카연대 협력 공업사 수리 무료견적]',
     '• 업체: ' + s.name + ' (' + tel + ')',
     '• 주소: ' + s.addr,
     '• 문의: ' + (askedLog.slice(-3).join(' | ') || '수리 무료견적'),
     infoBlock(),
     '• 접수: 1599-4984 | 010-4949-1079 | 010-8753-4982'].join('\n'));
  var smsAct = b.querySelector('.bub-sms-row .bub-act.sms') || b.querySelector('.bub-act.sms');
  if (smsAct) {
    telRow.appendChild(smsAct);
    var emptyActs = b.querySelector('.bub-acts');
    if (emptyActs && !emptyActs.children.length) b.removeChild(emptyActs);
  }
  addListenAction(b);
  scrollBubIntoRead(log, b);
  say(headTxt + ' ' + tailTxt);
  if (call) {
    /* 버튼과 같은 tel: 을 눌러 바로 연결을 시도한다(말로 요청했을 때만) */
    try {
      var ca = document.createElement('a');
      ca.href = 'tel:' + String(tel).replace(/[^0-9]/g, '');
      ca.style.display = 'none';
      document.body.appendChild(ca);
      ca.click();
      setTimeout(function () { if (ca.parentNode) ca.parentNode.removeChild(ca); }, 800);
    } catch (e) {}
  }
}
function lastAiReply() {
  var r = window._lastAiReply;
  if (!r || !r.text) return null;
  if (Date.now() - (r.at || 0) > 30 * 60 * 1000) return null;                     /* 30분 지난 답변은 재안내 대상이 아니다 */
  if (/확인하고 있습니다|잠시만 기다려|연결하고 있어요/.test(r.text)) return null;   /* 진행 중 안내는 뺀다 */
  return r;
}
function replayLastReply() {
  var r = lastAiReply();
  if (r) {
    var bub = addBub('ai', '방금 안내드린 내용입니다.\n\n' + r.text);
    window._lastAiReply = r;                 /* 재안내가 직전 답변을 덮어쓰지 않게 되돌린다 */
    say(r.speech && r.speech.length > 10 ? r.speech : briefSpeech(r.text), null, true);
    return bub;
  }
  var c = window._lastQuoteCtx;
  if (c && c.tier) {                         /* 화면을 새로 열어 답변이 없어도 직전 견적은 다시 계산해 준다 */
    if (c.km) replyFeeKm(c.tier, c.km, '', null, false);
    else replyFee(c.tier, false, null, '');
    return null;
  }
  addBub('ai', '아직 다시 알려 드릴 안내가 없어요. 어떤 차량 | 상황인지 한 번만 말씀해 주시면 바로 안내해 드리겠습니다.');
  say('아직 다시 알려 드릴 안내가 없어요. 차량과 상황을 말씀해 주시면 바로 안내해 드리겠습니다.');
  return null;
}
function isReplayAsk(low) {
  var t = String(low || '').replace(/[?!.,~… | "'“”‘’()]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t || t.length > 26) return false;
  if (/(내일|모레|나중|이따|있다가|이후|나서)/.test(t)) return false;   /* '나중에 다시'는 재안내가 아니다 */
  if (/자세히|상세|풀어서|전체\s*안내/.test(t)) return false;          /* '다시 자세히'는 상세 안내 분기로 */
  if (/비고|특이\s*사항|기타\s*사항|이미지|사진|넣어|추가|견적서|요금표/.test(t)) return false;   /* v48(#24718) — 견적 보강 · 이미지 요청은 재안내가 아니다 */
  if (/요금|비용|얼마|견적|가격|출동|도착|위치|문자|전화|톤|킬로|km|구간|타이어|배터리|잠금|구난|견인|수리|폐차|보험|계산/.test(t)) return false;
  return /다시|방금|아까|조금\s*전|금방|한\s*번\s*더|한번\s*더|못\s*들|안\s*들|뭐라/.test(t);
}
var rkPendingOpen = '';
var rkImgWant = false;
var rkNoteMemo = '';
var RK_OPEN_VERB = /열어|열람|열기|켜|띄|보여|보자|보기|봐|볼래|보고|넘겨|알려|가르쳐|실행|이동|연결|발행|작성|만들|뽑아|생성|접속|꺼내|가\s*줘|확인/;
var RK_YES_WORD = /^(네|예|얘|예에|네에|넵|넵넵|옙|예스|응|어|음|으응|응응|음음|넹|그래|그랴|그래요|그래그래|좋아|좋아요|맞아|맞습니다|그렇지|좋습니다|확인|확인요|오케이|ok|okay|ㅇ|ㅇㅇ|당연|콜|고고|열어|열어줘|연결|연결해|연결해줘|해|해줘|해주세요|알았어|알았습니다|알았|알겠어|알겠습니다|알겠|았어|았습니다|그렇게|그렇게해|그렇게해줘|그래줘|가자|가줘|네네|어어|어어어|예예)/;
var RK_NO_WORD = /^(아니|아니오|아뇨|아니요|됐어|됐어요|됐습니다|괜찮아|괜찮아요|괜찮습니다|싫어|안\s*해|안해|노)/;
function rkIsYes(low) {
  var t = String(low || '').replace(/[\s?!.,~…"'“”‘’()\[\]]/g, '');
  if (!t || t.length > 6) return false;
  return RK_YES_WORD.test(t);
}
function rkIsNo(low) {
  var t = String(low || '').replace(/[\s?!.,~…"'“”‘’()\[\]]/g, '');
  if (!t || t.length > 8) return false;
  return RK_NO_WORD.test(t);
}
function rkPanelOf(s) {
  var t = String(s || '');
  try {
    var vsEl = document.getElementById('vision-sheet');
    if (vsEl && !vsEl.hidden && typeof window.vsVoiceHandle === 'function' && window.vsVoiceHandle(t)) return '';
  } catch (eVs) {}
  var quoteAsk = /(\d+(?:\.\d+)?\s*(?:톤|t(?![a-z])|km|킬로|키로|kg))/i.test(t) && /요금|견적|견인|구난|이미지|표/.test(t);
  if (quoteAsk) return '';
  if (/사진\s*(?:글자\s*)?번역|간판\s*번역|메뉴판\s*번역|영문\s*사진\s*번역|외국어\s*사진\s*번역|외국어\s*번역|이\s*사진\s*번역/.test(t)) return 'phototrans';
  /* v518 — "사진 판독 실행"·"판독 실행"·"분석 실행"도 같은 버튼( 사진 레키 판독 실행)을 바로 누른다 */
  if (/(?:사진\s*)?(?:판독|분석)\s*(?:실행|시작|돌려|가동)(?:해|해줘|해\s*줘|시켜)?/.test(t)) return 'vision';
  if (/사진(?:으로|로|을)?\s*(?:분석|판독|문의|견적|상담|확인|해석)|현장\s*사진\s*(?:분석|판독|문의|견적|상담)|이\s*사진\s*(?:봐|분석|판독|견적|문의)|사진\s*찍은\s*거\s*(?:봐|분석|판독|견적)/.test(t)) return 'vision';
  if (/(?:전체\s*이력|대화\s*이력|사용\s*이력|대화\s*내용|상담\s*내용|문의\s*내용|문의했던\s*내용|문의한\s*내용|상담\s*이력|대화\s*기록|채팅\s*기록|상담\s*기록|이전\s*대화|내\s*이력|기록\s*전부|이력\s*전부|기록\s*모두|이력\s*모두|상담한\s*거|문의한\s*거|물어봤던|내용\s*다|내용\s*전부|내용\s*모두).*(?:지워|삭제|초기화|비워|없애|리셋)/.test(t)) return 'clearhist';
  if (/새로\s*고침|리로드|다시\s*불러|최신\s*버전/.test(t)) return 'refresh';
  if (/(?:채팅\s*창|대화\s*창|창)\s*(?:을\s*)?(?:닫|끄|꺼|종료|나|내려)|^(?:닫기|창\s*닫기|뒤로|뒤로\s*가|뒤로\s*가기|나가|나가기)$|이전\s*단계|뒤로\s*가기|첫\s*화면|홈\s*화면|메인\s*화면|전체\s*(?:창|화면)/.test(t)) return 'chatexit';
  if (/채팅\s*창\s*(열|보|켜)|대화\s*창\s*(열|보|켜)/.test(t)) return 'chatopen';
  /* v144 — '이용방법 · 사용법 · 사용설명서 · 매뉴얼 · 도움말' 음성/텍스트 즉시 연결 */
  if (/이용\s*방법|사용\s*방법|사용\s*법|사용\s*설명서|매뉴얼|메뉴얼|도움말/.test(t)) return 'guide';
  /* v119 — '관리자 · 관리자페이지 · 사고 목격 제보' 음성/텍스트 즉시 연결 */
  if (/관리자(\s*페이지|\s*창|\s*탭|\s*화면)?/.test(t)) return 'admin';
  if (/사고\s*목격(\s*제보)?|사고\s*제보|목격\s*제보/.test(t)) return 'tip';
  /* v55(#26116 · #26127) — '내 차 등록 · 고객 등록 · 출동 업체 등록 · 업체 등록' */
  if (/내\s*차\s*등록|내차\s*등록|내\s*차량\s*등록|고객\s*등록|고객용\s*등록|고객\s*차량\s*등록/.test(t)) return 'custreg';
  /* v511 — '무료 입점 장점 · 사업자등록증 올리면 어디까지 홍보 · 광고 확장 범위 · 입점비' → 4단계 장점 카드 */
  if (/무료[로]?\s*(?:입점|입전|입정|광고|홍보|등록)|(?:입점|입전|입정)\s*(?:장점|혜택|비용|조건|무료|얼마|뭐|알려|보여|되나|돼)|입점비|(?:광고|홍보)\s*(?:어디까지|확장|범위|노출\s*범위|얼마나|효과|되나|돼)|사업자\s*등록증[^.]{0,16}(?:홍보|광고|어디까지|노출|확장)|(?:광고|홍보)[^.]{0,10}(?:어디까지|확장|범위)|(?:장점|혜택)[^.]{0,10}(?:뭐|알려|보여|가르쳐|말해)|소상공인[^.]{0,8}(?:광고|홍보)|(?:공업사|카센터|타이어|세차|렌트카|폐차|식당|카페|분식|병원|약국|부동산|미용실)[^.]{0,8}(?:광고|홍보|입점)/.test(t)) return 'prtbenefit';
  if (/출동\s*업체\s*등록|업체\s*등록|사업자\s*등록|렉카\s*업체\s*등록|협력\s*업체\s*등록|매장\s*등록|업체\s*[·ㆍ・]?\s*고객\s*등록|고객\s*[·ㆍ・]?\s*업체\s*등록|업체매장\s*등록|가게\s*등록|장사\s*등록/.test(t)) return 'partnerreg';
  /* v486 — '업체 검색 · 매장 검색 · 가게 검색 · 업종 검색' */
  if (/업체\s*검색|매장\s*검색|가게\s*검색|업종\s*검색|분류\s*검색|업체\s*찾기|매장\s*찾기/.test(t)) return 'shopsearch';
  /* v56(#26341 · #26346) — '홈택스 · 세금계산서'는 전자세금계산서 발행 준비(공급가액 | 세액 역산) */
  if (/홈\s*택스|hometax|전자\s*세금\s*계산서|세금\s*계산서/.test(t)) return 'hometax';
  /* v535 —  “매송에서 비봉 거쳐 안산 거리 계산해줘” → 표준요금계산서의 견인거리 산정에 자동 채움 */
  if (/(?:거리|km|킬로|키로)/i.test(t) && /(?:에서|부터|까지|거쳐|경유|들려|들러)/.test(t)
      && /(?:계산|재|알려|구해|측정|파악|봐|보여|확인|뽑아)/.test(t)) {
    var rqD = rkDistParse(t);
    if (rqD && rqD.to) { window._rkDistAsk = rqD; return 'dist'; }
  }
  /* v535 — “사업자 정보 입력” → 표준요금계산서를 열고 사업자 정보 패널을 펼친다 */
  if (/(?:사업자\s*(?:정보|번호)|내\s*사업자|기사\s*사업자|사업자\s*정보)/.test(t)
      && /(?:입력|저장|수정|넣|채|작성|보여|열|관리)/.test(t)
      && !/등록증|홈택스|세금\s*계산서/.test(t)) return 'bizinfo';
  /* v535 — “계산서 이미지 공유” → 계산서 이미지 미리보기·저장·공유 */
  if (/(?:계산서|요금표|견적서|산출\s*내역)/.test(t)
      && /(?:이미지|사진|png|그림|공유|보내|전송|문자|카톡)/i.test(t)
      && !/동의서/.test(t)) return 'calcimg';
  /* v535 — “작성된 이미지 보기·공유” → 계산서 | 동의서 고르기 팝업 */
  if (!/계산서|동의서|요금표|견적서/.test(t)
      && /(?:작성된|작성한|만들어진|만든)\s*(?:이미지|서류)|이미지\s*(?:보기|공유)\s*(?:창|팝업|열|하)/.test(t)) return 'docimg';
  /* v54(#25864) — '구난동의서'는 계산서와 따로 연다. '구난동의서 이미지'는 동의서를 열고 PNG 미리보기까지 */
  if (/구난\s*동의|군안\s*동의|군안동|구난동|고난\s*동의|동의서/.test(t)) {
    if (/이미지|그림|사진|png|저장|공유/i.test(t)) return 'consentimg';
    return 'consent';
  }
  /* v48(#24718) — 비고 | 특이사항 | 기타사항을 덧붙이는 말이면 창을 열지 않고 견적을 다시 그린다 */
  if (/(비고|특이\s*사항|참고\s*사항|기타\s*사항|메모)/.test(t) && rkQuoteCtx) return '';
  /* v74 — '표로 보여줘'·'표 보여줘'·'표로'·'요금표'·'표준요금표'·'이미지로 보여줘'
     직전에 낸 견적이 있으면 그 요금 안내표 이미지, 없으면 표준요금표(계산기)로 바로 */
  if (/(?:^|\s)표(?:로|를|는|가)?(?:\s|$)|표\s*보여|표로\s*보여|요금\s*표|표준\s*요금\s*표|이미지로\s*(?:보여|띄워|띄우|열어|보내)/.test(t)
      && /(보여|띄워|띄우|열어|봐|볼래|확인|줘|주세요|보자|로|를)?/.test(t)) {
    if (/(보여|띄워|띄우|열어|봐|볼래|확인|보자|줘|주세요)/.test(t) || /요금\s*표|표준\s*요금\s*표/.test(t)) {
      return (rkQuoteCtx || rkLastQuoteBub()) ? 'image' : 'calc';
    }
  }
  if (/이미지|그림|사진|png/i.test(t) && /(띄워|띄우|보여|열어|저장|다시|미리보기|모달)/.test(t)) return 'image';
  /* v48(#24764) — '견적서 | 요금표 | 산출내역 | 내역서 보여 줘'도 이미 산출된 견적이 있으면
     그 요금 안내표 이미지를 바로 띄운다. (산출된 견적이 없으면 아래 표준요금계산서로 이어진다) */
  /* v49(#24939 · #24945) — '견적서 만들어 줘 | 작성해 줘 | 뽑아 줘'도
     직전 산출 요금이 있으면 요금 안내표 이미지, 없으면 표준요금계산서로 바로 간다.
     (예전에는 '상세 견적' · '견적' 낱말에 걸려 전문 상담 전화로 빠졌다) */
  if (/(견적서|견적서\s*양식|견적\s*내역|산출\s*내역|내역서|요금표|요금\s*안내표)/.test(t)
      && /(만들|만들어|작성|뽑아|생성|보여|열어|띄워|띄우|보자|봐|볼래|확인|줘|주세요)/.test(t)) {
    return (rkQuoteCtx || rkLastQuoteBub()) ? 'image' : 'calc';
  }
  if (/표준\s*요금\s*계산서|표준\s*요금\s*표|요금\s*표|요금\s*계산서|계산서\s*(발행|작성)|요금\s*계산기|견적\s*계산기|계산기/.test(t)) return 'calc';
  if (/상세\s*안내|faq|에프에이큐|자주\s*묻는|문의\s*목록|메뉴\s*목차|요금표\s*안내|안내\s*목차/.test(t)) return 'faq';
  if (/차량\s*정보\s*입력|차량정보\s*입력|차량\s*정보\s*창|출동\s*접수\s*창|현장\s*출동\s*접수\s*(창|패널|열)/.test(t)) return 'veh';
  if (/위치\s*추가|위치\s*고르기|위치\s*선택\s*창|지도\s*보기|지도\s*창/.test(t)) return 'loc';
  if (/문의했던\s*글|문의한\s*글|문의\s*내역|물어본\s*(거|것|글)|이전\s*질문|지난\s*질문|내가\s*문의|내\s*문의|내가\s*쓴\s*글|질문\s*목록|이전\s*문의|내\s*질문/.test(t)) return 'asks';
  if (/홈\s*화면\s*(설치|저장|추가)|홈화면\s*(설치|저장|추가)|앱\s*설치|바탕화면\s*(설치|저장)|설치\s*안내\s*(창|열)/.test(t)) return 'install';
  if (!/\d/.test(t) && !/상황실/.test(t) && /대표번호|전문상담\s*연결|전화\s*(연결|걸어\s*줘|거는|걸기)|번호\s*(선택|골라|3개)|3개\s*번호/.test(t)) return 'call';
  return '';
}
function rkPanelBare(s) {
  var t = String(s || '').replace(/[?!.,~…"'“”‘’()\[\]\s]/g, '');
  if (!t || t.length > 16) return false;
  if (/뭐|무엇|어떻게|왜|언제|얼마|비용|차이|뜻|이란|인가|맞나|있어|알려|되나|돼|싶어/.test(t)) return false;
  return true;
}
var RK_PANEL_LABEL = {
  calc:    {ask: '표준요금계산서 작성 화면을 열어 드릴까요?', btn: ' 표준요금계산서 바로 열기'},
  faq:     {ask: '상세 안내 | FAQ 목차를 열어 드릴까요?', btn: ' 상세 안내 바로 열기'},
  veh:     {ask: '차량 정보 입력 창을 열어 드릴까요?', btn: ' 차량 정보 입력 바로 열기'},
  loc:     {ask: '위치 추가 창을 열어 드릴까요?', btn: ' 위치 추가 바로 열기'},
  image:   {ask: '요금 안내표 이미지를 열어 드릴까요?', btn: ' 요금 이미지 바로 열기'},
  install: {ask: '홈 화면에 앱 저장하는 방법을 열어 드릴까요?', btn: ' 설치 안내 바로 열기'},
  call:    {ask: '전화 연결 창을 열어 드릴까요?', btn: ' 전화 연결 바로 열기'},
  consent: {ask: '구난동의서를 열어 드릴까요?', btn: ' 구난동의서 바로 열기'},
  consentimg: {ask: '구난동의서를 열어 드릴까요?', btn: ' 구난동의서 바로 열기'},
  bizinfo: {ask: '사업자 정보 입력 창(표준요금계산서)을 열어 드릴까요?', btn: ' 사업자 정보 입력 바로 열기'},
  calcimg: {ask: '표준요금계산서 이미지를 띄울까요?', btn: ' 계산서 이미지 바로 열기'},
  docimg: {ask: '작성된 이미지 보기·공유를 열어 드릴까요?', btn: ' 이미지 보기·공유 열기'},
  dist: {ask: '견인거리를 계산해 드릴까요?', btn: ' 견인거리 계산 열기'},
  custreg: {ask: ' 내 차 등록 창을 열어 드릴까요?', btn: ' 내 차 등록 바로 열기'},
  partnerreg: {ask: ' 업체·매장 등록 창을 열어 드릴까요?', btn: ' 업체·매장 등록 바로 열기'},
  prtbenefit: {ask: ' 사업자등록증 1장이면 내 가게 광고가 4단계로 넓어집니다. 단계별로 보여 드릴까요?', btn: ' 무료 입점 4단계 보기'},
  shopsearch: {ask: ' 업체·매장 검색 탭을 열어 드릴까요?', btn: ' 업체·매장 검색 바로 열기'},
  hometax: {ask: ' 홈택스 전자세금계산서 발행 준비를 열어 드릴까요?', btn: ' 홈택스 세금계산서 열기'}
};
function rkLastQuoteBub() {
  var log = document.getElementById('v-log');
  if (!log) return null;
  var bs = log.querySelectorAll('.bub.ai');
  for (var i = bs.length - 1; i >= 0; i--) {
    if (typeof bs[i]._imgModelMake === 'function') return bs[i];
  }
  return null;
}
function rkLastFormBub() {
  var log = document.getElementById('v-log');
  if (!log) return null;
  var bs = log.querySelectorAll('.bub.ai');
  for (var i = bs.length - 1; i >= 0; i--) {
    if (bs[i].querySelector('.ph-form')) return bs[i];
  }
  return null;
}
function rkCloseOtherSheets(keep) {
  try { if (keep !== 'place') closePlaceAsk(); } catch (e) {}
  try { if (keep !== 'qimg') closeQuoteImg(); } catch (e) {}
  try { if (keep !== 'navi') closeNavi(); } catch (e) { closeNaviAsk(); }
  try { if (keep !== 'call') closeCallAsk(); } catch (e) {}
  try { closeTonAsk(); } catch (e) {}
  try { if (keep !== 'loc') {
    var lc = document.getElementById('loc-sheet');
    if (lc && !lc.hidden) { lc.hidden = true; document.body.classList.remove('loc-open'); }
  } } catch (e) {}
  try { if (keep !== 'locnow') { var lns = document.getElementById('rk-now-sheet'); if (lns && !lns.hidden) rkNowClose(); } } catch (e) {}
  try { if (keep !== 'install') { var ii = document.getElementById('install-sheet'); if (ii) ii.hidden = true; } } catch (e) {}
  try { if (keep !== 'txt') { var ts = document.getElementById('txt-sheet'); if (ts) ts.hidden = true; } } catch (e) {}
  try { if (keep !== 'sign' && window.closeSignPad) closeSignPad(); } catch (e) {}
  try { if (keep !== 'docpick' && window.closeDocPick) closeDocPick(); } catch (e) {}
  try { if (keep !== 'vfix') closeVoiceFix(); } catch (e) {}
  try { if (keep !== 'custreg') { var crs = document.getElementById('customer-reg-sheet'); if (crs) crs.hidden = true; } } catch (e) {}
  try { if (keep !== 'partnerreg') { var prs = document.getElementById('partner-reg-sheet'); if (prs) prs.hidden = true; } } catch (e) {}
  try { if (keep !== 'shopsearch') { var shs = document.getElementById('shop-search-sheet'); if (shs) shs.hidden = true; } } catch (e) {}
  try { if (keep !== 'rkl' && window.rkLocHide) rkLocHide(); } catch (e) {}
  try { if (keep !== 'feedback') { var fbs = document.getElementById('rk-fb-sheet'); if (fbs) fbs.hidden = true; } } catch (e) {}
  try { if (keep !== 'camguide') { var cgs = document.getElementById('rk-camguide-sheet'); if (cgs) cgs.hidden = true; } } catch (e) {}
  try { if (keep !== 'fleet') { var fls = document.getElementById('rk-fleet-sheet'); if (fls) fls.hidden = true; } } catch (e) {}
  try { if (keep !== 'group' && window.rkGrpClose) rkGrpClose(true); } catch (eGrp) {}
  try { if (keep !== 'admin') { var ads = document.getElementById('admin-sheet'); if (ads) ads.hidden = true; } } catch (e) {}
  try { if (keep !== 'dsp') { var dss = document.getElementById('dsp-sheet'); if (dss) dss.hidden = true; } } catch (eDsp) {}
}
function rkPanelRun(kind) {
  rkPendingOpen = '';
  rkVehLeft = 0;                 /* 창 열기 안내에는 '차량 정보 입력' 막대를 덧붙이지 않는다 */
  if (kind === 'asks') { rkShowMyAsks(); return null; }
  var lb = RK_PANEL_LABEL[kind] || { ask: '' };
  var bub = null;
  if (kind === 'docimg') {
    rkCloseOtherSheets('');
    bub = addBub('ai', ' 작성된 이미지 보기 · 공유를 열어 드렸습니다.\n표준요금계산서 | 구난동의서 중 하나를 고르면 PNG 미리보기에서 저장 · 문자 · 카톡으로 보낼 수 있습니다.');
    say('작성된 이미지 보기 공유를 열어 드렸습니다.');
    setTimeout(function () { try { openDocImgPick(); } catch (e) {} }, 40);
    return bub;
  }
  if (kind === 'bizinfo') {
    rkCloseOtherSheets('');
    bub = addBub('ai', ' 표준요금계산서를 열고 사업자 정보 입력 창을 펼쳐 드렸습니다.\n상호 · 대표자 · 사업자등록번호 · 주소를 내 폰에 한 번만 저장하면 계산서 · 요금표 · 문자 · 메일에 자동으로 들어갑니다.');
    say('사업자 정보 입력 창을 열어 드렸습니다.');
    setTimeout(function () { try { rkDocBizOpen(); } catch (e) {} }, 40);
    return bub;
  }
  if (kind === 'calcimg') {
    rkCloseOtherSheets('');
    bub = addBub('ai', ' 표준요금계산서 이미지를 띄워 드렸습니다.\n두 손가락으로 확대해 보고  내 폰에 저장 ·  바로 공유하세요. 아직 작성한 내역이 없으면 계산서 작성 화면으로 갑니다.');
    say('표준요금계산서 이미지를 띄워 드렸습니다.');
    setTimeout(function () { try { docImgRun('calc'); } catch (e) {} }, 60);
    return bub;
  }
  if (kind === 'dist') {
    var dq = window._rkDistAsk || null;
    try { window._rkDistAsk = null; } catch (eDq) {}
    rkCloseOtherSheets('');
    var dqTxt = dq ? (dq.from ? dq.from + ' → ' : '') + (dq.vias && dq.vias.length ? dq.vias.join(' → ') + ' → ' : '') + dq.to : '출발지 → 도착지';
    bub = addBub('ai', ' 표준요금계산서의 견인거리 산정을 열어 ' + dqTxt + ' 도로 거리를 계산해 드립니다.\n계산이 끝나면 거리 칸에 합계가 자동으로 들어가고 요금도 바로 다시 계산됩니다.');
    say('견인거리를 계산해 드립니다.');
    setTimeout(function () { try { rkDistVoiceRun(dq); } catch (e) {} }, 60);
    return bub;
  }
  if (kind === 'calc') {
    rkCloseOtherSheets('');
    bub = addBub('ai', ' 표준요금계산서 작성 화면을 열어 드렸습니다.\n'
      + '차종 구간 · 편도 거리 · 적재 · 할증만 고르면 국토교통부 표준요금표로 바로 계산되고, 내역 복사 ·  이미지 저장 · 문자 · 공유까지 됩니다.');
    say('표준요금계산서 작성 화면을 열어 드렸습니다.');
    setTimeout(function () { try { openCalculator(); } catch (e) {} }, 40);
    return bub;
  }
  if (kind === 'faq') {
    rkCloseOtherSheets('');
    bub = addBub('ai', ' 상세 안내 | FAQ 목차를 열어 드렸습니다.\n보고 싶은 항목(표준요금표 · 긴급출동 · 폐차 | 사고차 · 보험 | 보증 · 회원 안내)을 눌러 주세요.');
    say('상세 안내 목차를 열어 드렸습니다.');
    setTimeout(function () { try { rkOpenMenu(); } catch (e) {} }, 40);
    return bub;
  }
  if (kind === 'veh') {
    var tgt = rkLastFormBub();
    var msg = ' 차량 정보 입력 창을 열어 드렸습니다.\n차종 · 차량번호 · 현재 상황만 적어 주시면 상황실로 바로 보내 드립니다.';
    if (tgt) { bub = addBub('ai', msg); }
    else { rkVehLeft = 1; bub = addBub('ai', msg); tgt = bub; }
    say('차량 정보 입력 창을 열어 드렸습니다.');
    setTimeout(function () { try { rkOpenVehPanel(tgt, '.pf-car'); } catch (e) {} }, 60);
    return bub;
  }
  if (kind === 'loc') {
    rkCloseOtherSheets('');
    bub = addBub('ai', ' 위치 추가 창을 열어 드렸습니다.\n지도에서 위치를 고르거나 주소를 검색해 주세요. 고른 위치는 접수 문자에 함께 실립니다.');
    say('위치 추가 창을 열어 드렸습니다.');
    setTimeout(function () { try { openLocPicker(); } catch (e) {} }, 40);
    return bub;
  }
  if (kind === 'install') {
    rkCloseOtherSheets('');
    bub = addBub('ai', ' 홈 화면(바탕화면)에 앱 저장하는 방법을 열어 드렸습니다.\n안내대로 두세 번만 누르면 바탕화면 아이콘으로 바로 열립니다.');
    say('설치 안내를 열어 드렸습니다.');
    setTimeout(function () { try { if (window.openInstallGuide) window.openInstallGuide(); } catch (e) {} }, 40);
    return bub;
  }
  if (kind === 'call') {
    rkCloseOtherSheets('call');
    bub = addBub('ai', ' 전화 연결 창을 열어 드렸습니다.\n네 · 전문상담 010-8753-4982 | 상담원 연결 | 아니오 · 대표번호 1599-4984 중에서 골라 주세요.');
    say('전화 연결 창을 열어 드렸습니다.');
    setTimeout(function () { try { openCallAsk(); } catch (e) {} }, 40);
    return bub;
  }
  if (kind === 'consent' || kind === 'consentimg') {
    rkCloseOtherSheets('');
    bub = addBub('ai', ' 구난동의서 작성 화면을 열어 드렸습니다.\n'
      + '사고 차량·차주·사고 장소·구난 일시와 사업자 정보·요금 내역이 그대로 들어가고, 큰 화면 서명과 현장 동의 녹음을 받아  구난동의서 이미지로 저장 | 공유할 수 있습니다.');
    say('구난동의서 작성 화면을 열어 드렸습니다.');
    setTimeout(function () {
      try { openConsent(); } catch (e) {}
      if (kind === 'consentimg') setTimeout(function () { try { consentPngOpen('save'); } catch (e) {} }, 800);
    }, 60);
    return bub;
  }
  if (kind === 'phototrans') {
    try { if (typeof window.rkTranslateLastPhoto === 'function') window.rkTranslateLastPhoto(); } catch (e) {}
    return null;
  }
  if (kind === 'vision') {
    try {
      var shotsNow = window._rkSceneShots || [];
      if (shotsNow.length && typeof rkCamIsOpen === 'function' && !rkCamIsOpen()) {
        if (typeof openVisionSheet === 'function') { openVisionSheet(); vsRunAnalysis(); }
      } else if (typeof rkCamIsOpen === 'function' && rkCamIsOpen()) {
        if (typeof window.rkAnalyzeLastPhoto === 'function') window.rkAnalyzeLastPhoto(null, { keepCamera: true });
      } else if (typeof openVisionSheet === 'function') {
        openVisionSheet();
      } else if (typeof window.rkAnalyzeLastPhoto === 'function') {
        window.rkAnalyzeLastPhoto();
      }
    } catch (e) {}
    return null;
  }
  if (kind === 'clearhist') {
    try { if (typeof window.rkClearAllHistory === 'function') window.rkClearAllHistory(); } catch (e) {}
    try { if (typeof rkCloseOtherSheets === 'function') rkCloseOtherSheets(''); } catch (e1) {}
    try { if (typeof rkDropChat === 'function') rkDropChat(); } catch (e2) {}
    try { setToast(' 사용하신 대화·입력 이력을 모두 지웠어요.'); } catch (e3) {}
    try { say('사용하셨던 대화 이력을 모두 깔끔하게 지웠어요.'); } catch (e4) {}
    return null;
  }
  if (kind === 'refresh') {
    bub = addBub('ai', ' 최신 버전으로 새로고침합니다…');
    try { say('최신 버전으로 새로고침할게요.'); } catch (e) {}
    setTimeout(function () { try { rkHardRefresh(); } catch (e2) { location.reload(); } }, 450);
    return bub;
  }
  if (kind === 'chatexit') {
    rkCloseOtherSheets('');
    try { rkDropChat(); } catch (e) {}
    return null;
  }
  if (kind === 'chatopen') {
    rkCloseOtherSheets('');
    try { rkEnterChat(); } catch (e) {}
    bub = addBub('ai', ' 채팅창을 열었습니다. 아래에 말씀하시거나 글을 입력해 주세요.');
    return bub;
  }
  if (kind === 'guide') {
    rkCloseOtherSheets('');
    bub = addBub('ai', ' 앱 이용방법 창을 열어 드렸습니다. 설치 · 대화 · 전화/검색 · 사진/위치 · 요금 · 고객/출동자 탭을 눌러 확인해 보세요.');
    say('앱 이용방법 창을 열어 드렸습니다.');
    setTimeout(function () { try { openGuideSheet(); } catch (e) {} }, 50);
    return bub;
  }
  if (kind === 'admin') {
    rkCloseOtherSheets('admin');
    bub = addBub('ai', ' 관리자 전용 창을 열어 드렸습니다. 관리자 키를 입력하시면 사고 제보·출동 업체·배차 내역을 보실 수 있어요.');
    say('관리자 전용 창을 열어 드렸습니다.');
    setTimeout(function () { try { openAdminSheet(); } catch (e) {} }, 50);
    return bub;
  }
  if (kind === 'tip') {
    rkCloseOtherSheets('');
    bub = addBub('ai', ' 사고 목격 제보 창을 열어 드렸습니다. 음성이나 위치 버튼으로 바로 제보하실 수 있어요.');
    say('사고 목격 제보 창을 열어 드렸습니다.');
    setTimeout(function () { try { openCustReg(false); crSwitchTab('tip'); } catch (e) {} }, 50);
    return bub;
  }
  if (kind === 'custreg') {
    rkCloseOtherSheets('');
    bub = addBub('ai', ' 고객용 · 내 차 등록 창을 열어 드렸습니다.\n'
      + '성함 · 연락처 · 차량번호 · 차종을 한 번 저장해 두면, 다음부터는  이상 증상만 고르고  현재 위치 자동 첨부 + 상황실 출동 요청을 누르면 됩니다.');
    say('내 차 등록 창을 열어 드렸습니다. 차량등록증을 준비해 주세요. 카메라로 찍으시거나 갤러리에서 사진을 골라 주시면 자동으로 입력됩니다.');
    setTimeout(function () { try { openCustReg(true); } catch (e) {} }, 50);
    return bub;
  }
  if (kind === 'prtbenefit') {
    rkCloseOtherSheets('');
    bub = addBub('ai', ' 사진 한 장 무료 입점 — 사업자등록증 1장이면 내 가게 광고가 4단계로 넓어집니다.\n'
      + '① 24시 앱 전국 검색에 즉시 등록 (업종·지역 무관, 비용 0원)\n'
      + '② 손님이 말·글로 물으면 레키 음성·채팅 상담이 해당 업종·지역으로 추천 노출\n'
      + '③ 전용 홍보 웹페이지 자동 생성 + 네이버·구글 검색(sitemap) 연동\n'
      + '④ 카톡·블로그·당근·인스타 원터치 공유 링크 자동 발급 (전화·지도 길찾기까지)\n'
      + '입점비·월 관리비는 0원이고, 렉카·공업사부터 식당·카페·병원·약국·부동산까지 전국 전 업종을 받습니다.');
    say('사업자등록증 한 장이면 내 가게 광고가 네 단계로 넓어집니다. 앱 전국 검색 등록, 레키 상담 추천, 네이버 구글 전용 홍보 페이지, 카톡 공유 링크까지 모두 무료입니다. 화면에 단계별로 보여 드릴게요.');
    setTimeout(function () { try { openPrtBenefit('voice'); } catch (e) {} }, 50);
    return bub;
  }
  if (kind === 'partnerreg') {
    rkCloseOtherSheets('');
    bub = addBub('ai', ' 업체·매장 등록 창을 열어 드렸습니다.\n'
      + '렉카·공업사부터 분식점 · 식당 · 커피숍 · 편의점 · 미용실 · 약국 · 학원 · 부동산까지, 사업자등록증 사진 한 장이면 업종을 알아서 찾아 채워 드립니다. 등록한 매장은  업체·매장 검색에서 가장 먼저 나옵니다.');
    say('업체·매장 등록 창을 열어 드렸습니다. 사업자등록증을 준비해 주세요. 카메라로 찍으시거나 갤러리에서 사진을 골라 주시면 자동으로 입력됩니다.');
    setTimeout(function () { try { openPartnerReg(true); } catch (e) {} }, 50);
    return bub;
  }
  if (kind === 'shopsearch') {
    rkCloseOtherSheets('shopsearch');
    bub = addBub('ai', ' 업체·매장 검색 탭을 열어 드렸습니다.\n'
      + '상호 · 업종 · 지역 무엇으로 찾아도 우리 앱에 등록된 업체·매장이 가장 먼저 나옵니다. (분식 · 김밥 · 식당 · 카페 · 미용실 · 약국 · 렉카 · 렌트카 …)');
    say('업체·매장 검색 탭을 열어 드렸습니다. 찾으실 업종이나 지역, 상호를 말씀하셔도 됩니다.');
    setTimeout(function () { try { openShopSearch(); } catch (e) {} }, 50);
    return bub;
  }
  if (kind === 'hometax') {
    rkCloseOtherSheets('');
    var hr = null;
    try { hr = calcData(); } catch (e) { hr = null; }
    var htot = hr ? Math.round(hr.totalWithEq || hr.total || 0) : 0;
    var hmsg = ' 홈택스 전자세금계산서 발행 준비를 열어 드렸습니다.\n';
    if (htot > 0) {
      var hsp = Math.round(htot / 1.1);
      hmsg += '공급가액 ' + won0(hsp) + ' · 세액 ' + won0(htot - hsp) + ' · 합계 ' + won0(htot) + '으로 계산해 두었습니다.\n';
    }
    hmsg += '홈택스는 보안 정책상 외부 앱이 금액을 자동으로 넣을 수 없어요.  복사한 뒤  홈택스에서 로그인해 붙여 넣어 발행하시면 됩니다.';
    bub = addBub('ai', hmsg);
    if (bub) {
      var hrow = bub.querySelector('.bub-acts');
      if (!hrow) { hrow = document.createElement('div'); hrow.className = 'bub-acts'; bub.appendChild(hrow); }
      var hb1 = document.createElement('button');
      hb1.type = 'button';
      hb1.className = 'bub-act';
      hb1.textContent = ' 공급가액·세액 복사';
      hb1.onclick = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); try { hometaxCopy('calc'); } catch (e) {} };
      hrow.appendChild(hb1);
      var hb2 = document.createElement('a');
      hb2.className = 'bub-act';
      hb2.href = HTX_URL;
      hb2.target = '_blank';
      hb2.rel = 'noopener';
      hb2.textContent = ' 홈택스 바로 열기';
      hb2.onclick = function () { try { hometaxOpened('calc'); } catch (e) {} };
      hrow.appendChild(hb2);
    }
    say('홈택스 전자세금계산서 발행 준비를 열었습니다. 공급가액과 세액을 복사해 홈택스에서 발행하세요.');
    setTimeout(function () {
      try { openCalculator(); } catch (e) {}
      setTimeout(function () { try { calcScrollTo(document.getElementById('c-htx'), 'center'); } catch (e) {} }, 460);
    }, 40);
    return bub;
  }
  if (kind === 'image') {
    rkCloseOtherSheets('qimg');
    var q = rkLastQuoteBub();
    if (!q) {
      bub = addBub('ai', '먼저 차종과 거리를 말씀해 주시면 요금표 이미지를 바로 만들어 드릴게요!\n예) 5톤 20km 견인');
      say('먼저 차종과 거리를 말씀해 주시면 요금표 이미지를 바로 만들어 드릴게요.');
      return bub;
    }
    bub = addBub('ai', ' 견적서(요금 안내표) 이미지를 띄워 드렸습니다.\n두 손가락으로 확대해 보고  내 폰에 저장 ·  바로 공유하세요.');
    say('견적서 요금 안내표 이미지를 띄워 드렸습니다.');
    setTimeout(function () { try { bubImageSave(q, q._imgBtn); } catch (e) {} }, 80);
    return bub;
  }
  return bub;
}
function rkQuoteDocRun(kind) {
  rkPendingOpen = '';
  rkVehLeft = 0;
  var q = (kind === 'image') ? rkLastQuoteBub() : null;
  if (q) {
    rkCloseOtherSheets('qimg');
    addBub('ai', ' 견적서(요금 안내표) 이미지를 띄워 드렸습니다.\n두 손가락으로 확대해 보고  내 폰에 저장 ·  바로 공유하세요.');
    say('견적서 요금 안내표 이미지를 띄워 드렸습니다.');
    setTimeout(function () { try { bubImageSave(q, q._imgBtn); } catch (e) {} }, 80);
    return;
  }
  rkCloseOtherSheets('');
  addBub('ai', ' 견적서 작성을 위해 표준요금계산서를 바로 열어 드렸습니다.\n차종·거리·적재·할증을 고르면 견적서(요금 안내표) 이미지까지 바로 만들어 드립니다.');
  say('견적서 작성을 위해 표준요금계산서를 열었습니다.');
  setTimeout(function () { try { openCalculator(); } catch (e) {} }, 40);
}
function rkAskPanel(kind) {
  var lb = RK_PANEL_LABEL[kind];
  if (!lb) return null;
  rkPendingOpen = kind;
  rkVehLeft = 0;
  var bub = addBub('ai', lb.ask);
  if (bub) {
    var row = bub.querySelector('.bub-acts');
    if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
    var bt = document.createElement('button');
    bt.type = 'button';
    bt.className = 'bub-act panelopen';
    bt.textContent = lb.btn;
    bt.onclick = function (ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      try { rkPanelRun(kind); } catch (e) {}
      bt.disabled = true; bt.classList.add('done'); bt.textContent = '열었어요 ';
    };
    row.appendChild(bt);
  }
  say(lb.ask);
  return bub;
}
function rkShowMyAsks() {
  rkCloseOtherSheets('');
  try { if (rkView === 'menu' || rkView === 'panel') rkApplyView('chat'); } catch (e) {}
  var log0 = document.getElementById('v-log');
  rkEnterChat();
  var mine = log0 ? log0.querySelectorAll('.bub.me') : [];
  if (!askedLog.length && !mine.length) {
    var b0 = addBub('ai', '아직 문의하신 글이 없습니다. 차량 정보나 궁금한 점을 말씀해 주세요!');
    say('아직 문의하신 글이 없습니다. 차량 정보나 궁금한 점을 말씀해 주세요.');
    return b0;
  }
  var pool2 = askedLog.filter(function (q) { return !/문의했던\s*글|문의한\s*글|문의\s*내역|이전\s*질문|지난\s*질문|물어본\s*(거|것|글)|이전\s*문의/.test(q); });
  var last = pool2.slice(-3);
  if (!last.length) last = askedLog.slice(-3);
  var txt = ' 지금까지 문의하신 글입니다. (최근 ' + last.length + '건)\n';  for (var i = 0; i < last.length; i++) txt += '• ' + last[i] + '\n';
  txt += '바로 아래로 내리면 그때의 답변까지 그대로 볼 수 있습니다.';
  var bub = addBub('ai', txt);
  say('문의하신 글을 보여 드렸습니다.');
  setTimeout(function () {
    var log = document.getElementById('v-log');
    if (!log) return;
    var me = log.querySelectorAll('.bub.me');
    var pool = [].slice.call(log.children).filter(function (x) { return x.classList && x.classList.contains('bub'); });
    var idx = pool.length ? Math.max(0, pool.length - (Math.min(askedLog.length, 3) * 2) - 1) : 0;
    var tgt = pool[idx] || me[me.length - 1] || bub;
    try { log.scrollTop = Math.max(0, tgt.offsetTop - 10); } catch (e) {}
  }, 240);
  return bub;
}
function rkImgOpenAfter() {
  var want = rkImgWant;
  rkImgWant = false;
  if (!want) return;
  var q = rkLastQuoteBub();
  if (!q) return;
  setTimeout(function () { try { bubImageSave(q, q._imgBtn); } catch (e) {} }, 320);
}
function rkQuoteFileCmd(low) {
  var t = String(low || '');
  if (/상황실|차량|접수|문자|문의|위치/.test(t)) return '';   /* 상황실 접수 · 문자 · 위치 안내는 그 길로 */
  if (/세금\s*계산서|홈\s*택스/.test(t)) return '';            /* v56 — 전자세금계산서는 홈택스 길로 */
  var hasQuote = !!rkQuoteCtx || (typeof quoteImgState !== 'undefined' && quoteImgState && quoteImgState.blob);
  if (!hasQuote) return '';
  if (/팩스/.test(t) && /(보내|전송|보내기|공유)/.test(t)) return 'fax';
  if (/(저장|다운로드|내려받|폰에\s*저장|사진첩|갤러리)/.test(t)) return 'save';
  if (/(보내|보내기|공유|전송|전달)/.test(t)) return 'share';
  return '';
}
function rkQuoteImgReady() {
  if (typeof quoteImgState !== 'undefined' && quoteImgState && quoteImgState.blob) return true;
  var q = rkLastQuoteBub();
  if (!q) return false;
  try { bubImageSave(q, q._imgBtn); } catch (e) { return false; }
  return !!(typeof quoteImgState !== 'undefined' && quoteImgState && quoteImgState.blob);
}
function rkQuoteFileRun(kind) {
  rkCloseOtherSheets('qimg');
  if (!rkQuoteImgReady()) {
    addBub('ai', '먼저 차종과 거리를 말씀해 주시면 요금표 이미지를 바로 만들어 드릴게요!\n예) 5톤 20km 견인');
    say('먼저 차종과 거리를 말씀해 주시면 요금표 이미지를 바로 만들어 드릴게요.');
    return;
  }
  if (kind === 'save') {
    addBub('ai', ' 요금 안내표 이미지를 저장했습니다!\n사진첩(다운로드)에서 보시고 카톡 · 문자로 바로 보내실 수 있습니다.');
    say('요금 안내표 이미지를 저장했습니다.');
    setTimeout(function () { try { quoteImgDownload(); } catch (e) {} }, 260);
    return;
  }
  if (kind === 'fax') {
    addBub('ai', ' 팩스로 보내 드립니다.\n공유창이 열리면 팩스 앱(모바일 팩스 | 모바일 팩스 보내기)을 골라 주세요. 공유창이 안 열리면 미리보기의  내 폰에 저장 후 팩스 앱에서 사진을 불러오시면 됩니다.');
    say('팩스로 보내실 수 있게 공유창을 열었습니다. 팩스 앱을 골라 주세요.');
    setTimeout(function () { try { quoteImgShare(); } catch (e) {} }, 260);
    return;
  }
  addBub('ai', ' 요금 안내표 이미지를 보내 드립니다.\n공유창에서 카톡 · 문자 · 메일 중 고르시면 됩니다.');
  say('요금 안내표 이미지를 보냅니다.');
  setTimeout(function () { try { quoteImgShare(); } catch (e) {} }, 260);
}
/* ── v775 — 유튜브·네이버·노래방 검색어 다듬기 ─────────────────────────────────
   사장님 실측(#221, 2026-12-17): "유튜브에서 김범용 겨울비는 내리고 검색" 이라고 했더니
   검색어가 "에서 김범용 겨울비는 내리고 검색" 으로 남아 엉뚱한 결과가 나왔다.
   사이트 이름·남은 조사(에서/에서부터/로)·끝말(검색/틀어줘/찾아줘/보여줘…)을 걷어내고
   곡명·가수 같은 핵심 검색어만 남긴다. */
function rkWebQ(text) {
  var s = String(text == null ? '' : text).replace(/[?!.,~"'“”‘’·]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!s) return '';
  /* 대표(사이트·노래방) 이름 */
  s = s.replace(/(유튜브|유투브|youtube)/gi, ' ');
  s = s.replace(/(네이버|naver|구글|google)/gi, ' ');
  s = s.replace(/^\s*노래방(에서|에|으로|로)?\s*/, ' ');
  s = s.replace(/\s노래방(에서|에|으로|로)(?=\s|$)/g, ' ');
  /* 화면·창·사이트 같은 군더더기 */
  s = s.replace(/(화면|창|사이트|페이지|앱)(을|를|은|는)?/g, ' ');
  /* 동작말·부탁말 */
  s = s.replace(/(검색해\s*줘|검색해|검색|찾아\s*줘|찾아\s*봐|찾아|틀어\s*줘|틀어\s*봐|틀어|들려\s*줘|들려\s*주세요|들려|들어\s*봐\s*라|들어\s*봐|듣고\s*싶어|듣자|불러\s*줘|불러|재생해\s*줘|재생|보여\s*줘|보여|열어\s*줘|열어|켜\s*줘|켜|실행해\s*줘|실행|해\s*줘|해줘|주세요|줘|좀|바로|지금|빨리|한번|한\s*번)(?=\s|$)/g, ' ');
  /* 앞에 남은 조사("에서 …"·"로 …")와 뒤에 붙은 토씨 */
  s = s.replace(/^\s*(에서부터|에서|으로부터|으로|로부터|에|로)\s*/, ' ');
  s = s.replace(/(에서부터|에서|으로부터|으로|로부터|부터)(?=\s|$)/g, ' ');
  s = s.replace(/([가-힣])(은|는|을|를|도|만)$/g, '$1');
  return s.replace(/\s+/g, ' ').trim().slice(0, 60);
}

var RK_OPEN_SITES = [
  {key: /(네이버\s?지도|네이버\s?맵)/, name: '네이버 지도', url: 'https://m.map.naver.com'},
  {key: /(카카오\s?맵|카카오\s?지도|카톡\s?지도)/, name: '카카오맵', url: 'https://map.kakao.com'},
  {key: /(네이버|naver)/, name: '네이버', url: 'https://m.naver.com'},
  {key: /(구글|google)/, name: '구글', url: 'https://www.google.com'},
  {key: /(유튜브|youtube)/, name: '유튜브', url: 'https://m.youtube.com'},
  {key: /(다음|daum)/, name: '다음', url: 'https://m.daum.net'}
];
function rkSiteCard(site) {
  if (!site) return false;
  /* v602e — 유튜브는 앱 밖(m.youtube.com)으로 나가지 않고 7번 채널 안에서 연다.
       밖으로 나가면 안드로이드가 앱을 내려 레키 마이크가 끊겼다(#89947·#89950). */
  if (site.name === '유튜브') {
    var _yIn = false;
    try { _yIn = !!(window.rkTvOpenYt && window.rkTvOpenYt('')); } catch (eYtCard) {}
    if (_yIn) {
      try { addBub('ai', ' 유튜브는 7번 채널에서 열었습니다 — 앱 밖으로 나가지 않아 레키가 그대로 듣고 있습니다.\n보고 싶은 것을 말하거나 카드를 톡 누르면 이 화면 안에서 바로 재생됩니다.'); } catch (eYb0) {}
      try { if (window.__rkStat) window.__rkStat('open_site_card', '유튜브(7번 채널)'); } catch (eYs0) {}
      return true;
    }
  }
  var bub = addBub('ai', ' ' + site.name + '을(를) 바로 열어요.');
  if (bub) {
    var row = bub.querySelector('.bub-acts');
    if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
    var a = document.createElement('a');
    a.className = 'bub-act';
    a.href = site.url;
    a.textContent = ' ' + site.name + ' 바로 열기';
    row.appendChild(a);
  }
  try { if (window.__rkStat) window.__rkStat('open_site_card', site.name); } catch (e) {}
  try { if (window.rkVsMiniForSite) rkVsMiniForSite(site.name); } catch (eMini5) {}
  try { window.location.href = site.url; } catch (eLoc) {}
  return true;
}
function rkOpenSite(label, url) {
  /* v602e — 유튜브 주소는 앱 밖으로 나가지 않고 7번 채널 안에서 연다(마이크 끊김 #89947·#89950) */
  var _ytU = '';
  try { if (/youtube\.com\/results\?search_query=/.test(String(url || ''))) _ytU = decodeURIComponent(String(url).split('search_query=')[1] || ''); } catch (eYtU) { _ytU = ''; }
  if (_ytU && window.rkTvOpenYt) {
    var _yIn4 = false;
    try { _yIn4 = !!window.rkTvOpenYt(_ytU); } catch (eYtU2) {}
    if (_yIn4) {
      try { addBub('ai', ' 유튜브 “' + _ytU + '” — 7번 채널에서 찾았습니다. 카드를 톡 누르면 앱 안에서 바로 재생됩니다.'); } catch (eYtU3) {}
      return true;
    }
  }
  var log = document.getElementById('v-log');
  if (log) {
    try {
      var d = document.createElement('div');
      d.className = 'bub ai';
      var tx = document.createElement('span');
      tx.className = 'bub-tx';
      tx.textContent = ' ' + label + ' 바로 열었어요.';
      d.appendChild(tx);
      var a = document.createElement('a');
      a.className = 'bub-act';
      a.href = url;
      a.textContent = ' ' + label + ' 바로 열기';
      d.appendChild(a);
      try { appendBubX(d); } catch (e2) {}
      log.appendChild(d);
      try { log.scrollTop = log.scrollHeight; } catch (e3) {}
    } catch (e4) {}
  }
  try { if (window.__rkStat) window.__rkStat('open_site', label); } catch (e6) {}
  /* v595 — 네이버·유튜브·지도·검색을 열면 큰 대화방 대신 유리 미니 탭만 남긴다 */
  try { if (window.rkVsMiniForSite) rkVsMiniForSite(label); } catch (eMini4) {}
  try { window.location.href = url; } catch (eNav) {}
  return true;
}
function rkTel8To010(d) {
  d = String(d || '').replace(/[^0-9]/g, '');
  /* 0으로 시작하는 번호(010 · 02 · 031·043 … · 070 · 050)와 대표번호 15xx|16xx|18xx는 그대로,
     그 밖의 8자리('49491079' · '47485115')만 010을 앞에 붙인다. */
  if (d.length === 8 && d.charAt(0) !== '0' && !/^(?:15|16|18)/.test(d)) return '010' + d;
  return d;
}
var RK_OPEN_APPS = [
  /* ── 생활·금융·쇼핑 ── */
  {key: /토스|toss/i, name: '토스', url: 'intent://launch#Intent;scheme=supertoss;package=viva.republica.toss;S.browser_fallback_url=https%3A%2F%2Ftoss.im;end'},
  {key: /카카오\s?뱅크|카뱅/, name: '카카오뱅크', url: 'intent://launch#Intent;scheme=kakaobank;package=com.kakaobank.channel;end'},
  {key: /카카오\s?톡|카톡|kakaotalk/i, name: '카카오톡', url: 'intent://launch#Intent;scheme=kakaotalk;package=com.kakao.talk;end'},
  {key: /쿠팡|coupang/i, name: '쿠팡', url: 'intent://launch#Intent;scheme=coupang;package=com.coupang.mobile;S.browser_fallback_url=https%3A%2F%2Fm.coupang.com;end'},
  {key: /배달의\s?민족|배민|baemin/i, name: '배달의민족', url: 'intent://launch#Intent;scheme=baemin;package=com.sampleapp;end'},
  {key: /당근\s?마켓|당근|karrot/i, name: '당근', url: 'intent://launch#Intent;scheme=karrot;package=com.towneers.www;end'},
  {key: /인스타\s?그램|인스타|instagram/i, name: '인스타그램', url: 'https://www.instagram.com'},
  {key: /네이버\s?밴드|밴드|bandapp/i, name: '밴드', url: 'intent://launch#Intent;scheme=bandapp;package=com.nhn.android.band;S.browser_fallback_url=https%3A%2F%2Fband.us;end'},
  /* ── 은행 ── */
  {key: /kb\s?스타\s?뱅킹|스타\s?뱅킹|국민\s?은행|kb\s?뱅크/i, name: 'KB스타뱅킹', url: 'intent://launch#Intent;scheme=kBbank;package=com.kbstar.kbbank;end'},
  {key: /신한\s?투자|신한\s?알파/, name: '신한투자증권', url: 'intent://launch#Intent;package=com.shinhaninvest.nsmts;end'},
  {key: /신한\s?은행|쏠|신한\s?뱅크/i, name: '신한은행', url: 'intent://launch#Intent;scheme=shinhansbank;package=com.shinhan.sbanking;end'},
  {key: /기업\s?은행|ibk|아이비케이/i, name: '기업은행', url: 'intent://launch#Intent;package=com.ibk.android.ionebank;end'},
  /* ── 증권 ── */
  {key: /키움|영웅문|kiwoom/i, name: '키움증권', url: 'intent://launch#Intent;package=com.kiwoom.heromts;end'},
  {key: /미래에셋/, name: '미래에셋증권', url: 'intent://launch#Intent;package=com.miraeasset.trade;end'},
  {key: /삼성\s?증권|엠팝/, name: '삼성증권', url: 'intent://launch#Intent;package=com.samsungpop.android.mpop;end'},
  {key: /한국\s?투자|한투/, name: '한국투자증권', url: 'intent://launch#Intent;package=com.truefriend.neosmartarenewal;end'},
  {key: /nh\s?투자|나무\s?증권/, name: 'NH투자증권', url: 'intent://launch#Intent;package=com.wooriwm.txsmart;end'},
  {key: /kb\s?증권|마블\s?증권/, name: 'KB증권', url: 'intent://launch#Intent;package=com.kbsec.mts.iplustarngm2;end'},
  {key: /하나\s?증권|원큐\s?프로/, name: '하나증권', url: 'intent://launch#Intent;package=com.hanaw.hts;end'},
  /* ── 폰 기본 앱 (이름만 단독으로는 열지 않는다 — '열어/켜/화면'이 있을 때만) ── */
  {key: /통화\s?기록|최근\s?통화|통화\s?목록|통화\s?내역/, name: '전화', url: 'tel:', bare: false,
   note: ' 전화 앱을 열게요. 보안상 최근 통화 목록은 전화 앱에서 ‘최근 기록’을 눌러 확인해 주세요.'},
  {key: /메시지|문자|sms/i, name: '메시지', url: 'sms:', bare: false},
  {key: /연락처|주소록|전화\s?번호부|contacts/i, name: '연락처',
   url: 'intent://contacts/people#Intent;action=android.intent.action.VIEW;type=vnd.android.cursor.dir/contact;end', bare: false,
   note: ' 연락처 앱을 열게요. 안 열리면 폰의 기본 연락처 앱을 직접 눌러 주세요.'},
  {key: /갤러리|사진첩|앨범/, name: '갤러리',
   url: 'intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.APP_GALLERY;end', bare: false,
   note: ' 갤러리(사진첩) 앱을 열게요. 안 열리면 폰의 기본 사진 앱을 직접 눌러 주세요.'},
  {key: /캘린더|일정\s?앱|달력/, name: '캘린더',
   url: 'intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.APP_CALENDAR;end', bare: false,
   note: ' 캘린더 앱을 열게요. 안 열리면 폰의 기본 일정 앱을 직접 눌러 주세요.'},
  {key: /전화\s?앱|다이얼|전화\s?열|전화\s?켜/, name: '전화', url: 'tel:', bare: false,
   note: ' 전화 앱을 열게요. 최근 통화 기록은 전화 앱에서 ‘최근 기록’을 눌러 확인해 주세요.'}
];
function rkOpenApp(app) {
  var url = app.url, note = app.note || (' ' + app.name + ' 앱을 열고 있어요. 안 열렸으면 아래 버튼을 한 번 눌러 주세요.');
  var log = document.getElementById('v-log');
  if (log) {
    try {
      var d = document.createElement('div');
      d.className = 'bub ai';
      var tx = document.createElement('span');
      tx.className = 'bub-tx';
      tx.textContent = note;
      d.appendChild(tx);
      var a = document.createElement('a');
      a.className = 'bub-act';
      a.href = url;
      a.rel = 'noopener';
      if (/^https?:/i.test(url)) a.target = '_blank';   /* 웹 주소는 새 탭으로 — 앱 화면이 넘어가지 않게 */
      a.textContent = ' ' + app.name + ' 바로 열기';
      d.appendChild(a);
      try { appendBubX(d); } catch (e2) {}
      log.appendChild(d);
      try { log.scrollTop = log.scrollHeight; } catch (e3) {}
    } catch (e4) {}
  }
  /* 자동 이동 시도 — 크롬이 막아도 위 버튼으로 한 번에 열린다 */
  if (/^https?:/i.test(url)) {
    try { if (window.open(url, '_blank')) { try { setToast(' ' + app.name + ' 를 새 탭에서 열었어요.'); } catch (eW) {} return true; } } catch (e0) {}
  }
  try {
    var el = document.createElement('a');
    el.href = url; el.rel = 'noopener';
    el.style.cssText = 'position:absolute;left:-9999px;top:0;width:1px;height:1px;';
    document.body.appendChild(el);
    el.click();
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 800);
  } catch (e5) {}
  try { setToast(' ' + app.name + ' 앱을 열었어요 — 안 열리면 말풍선 버튼을 눌러 주세요.'); } catch (e6) {}
  try { if (window.__rkStat) window.__rkStat('open_app', app.name); } catch (e7) {}
  return true;
}
function rkAppOpenCmd(text) {
  var t = String(text || '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!t || t.length > 30) return false;
  /* 기존 기능·질문 문장은 그대로 둔다 (쿠팡 청구 · 카톡 전송 · 문자 보내 · 삼천당제약 …) */
  if (/청구|견적|요금|정산|라이드|입금|출금|잔액|거래|이체|송금|내역|전송|보내|받아|충전|결제|주문|배송|조회|알림|설정|가입|로그인|비밀번호|주가|시세|종목|삼천당|렉카|견인|구난|요금표|청구서|세금계산서|전화\s?번호|전화\s?걸|걸어|연결해/.test(t)) return false;
  if (/(뭐야|뭐지|뭐예요|어때|설치|업데이트|사용법|차이|유료|광고|삭제|지워|종료|닫아|꺼줘|꺼|끄)/.test(t)) return false;
  var app = null;
  for (var i = 0; i < RK_OPEN_APPS.length; i++) {
    if (RK_OPEN_APPS[i].key.test(t)) { app = RK_OPEN_APPS[i]; break; }
  }
  if (!app) return false;
  var act = /(열어|열|켜줘|켜|실행|틀어|띄워|접속|화면|앱|보여)/.test(t);
  if (!act) {
    if (app.bare === false) return false;
    /* 동작말이 없어도 앱 이름만 단독으로 말했으면 연다 */
    var core = t.replace(app.key, ' ')
      .replace(/(좀|그|이|저|지금|빨리|바로|으로|로|를|을|은|는|가|의|앱|화면|열어줘|열어|열기|켜줘|켜|실행|틀어|띄워|접속|보여줘|보여|주세요|줘)/g, ' ')
      .replace(/\s+/g, '').trim();
    if (core) return false;
  }
  return rkOpenApp(app);
}
var rkSmsWaitUntil = 0, rkSmsWaitName = '', rkSmsWaitWant = 'sms';
var RK_SMS_NAME_STOP = /^(?:오늘|내일|어제|지금|아까|나|내|저|제|너|니|우리|그|이|저기|좀|빨리|바로|일단|다시|하나|문자|메시지|카톡|전화|사진|파일|위치|상황실|전송|보내|보낼|찍은|방금|길게|짧게|답장|안내|접수|사장|기사|고객|회원|현장|에게|한테|깨|님|씨|연락|연락처)$/;
function rkPhoneLoose(t) {
  var d = String(t || '').replace(/[^0-9]/g, '');
  if (d.length < 4 || d.length > 15) return '';
  return rkTel8To010(d);                 /* v75 — 8자리는 010을 붙인다 */
}
function rkSmsNameIn(t) {
  var s2 = String(t || '').replace(/\s+/g, ' ').trim();
  /* ① "김철수한테" · "김철수에게" (+ 메시지·문자·보낼 거야 어느 쪽이든) */
  var m = s2.match(/([가-힣]{2,10})\s*(?:님)?\s*(?:에게|한테)/);
  if (m && !RK_SMS_NAME_STOP.test(m[1])) return m[1];
  /* ② "김철수 메시지 보낼 거야" · "김철수 문자 쓸래" · "김철수 메시지" */
  m = s2.match(/([가-힣]{2,10})\s*(?:님)?\s*(?:에게|한테)?\s*(?:문자|메시지)\s*(?:를|을|로|는|은)?\s*(?:보낼|보내|보냄|쓸|쓸래|작성|창|열어|열|띄워|줘|$)/);
  if (m && !RK_SMS_NAME_STOP.test(m[1])) return m[1];
  return '';
}
function rkSmsCmd(text) {
  var t = String(text || '').replace(/\s+/g, ' ').trim();
  if (!t) return null;
  if (!/문자|메시지|sms/i.test(t)) return null;
  if (/청구|견적|요금|정산|전송|상황실|타임|알림|설정|가입/.test(t)) return null;
  var num = rkCamPhoneIn(t);
  if (!num) num = rkPhoneLoose(t);                                     /* v70(#29979) "1, 2, 3, 4" */
  if (num && num.replace(/\D/g, '') === '01049491079') return null;   /* 회사 접수 번호는 기존 위치 문자 흐름 */
  if (num) return {kind: 'num', num: num};
  var nm = rkSmsNameIn(t);
  if (nm) return {kind: 'name', name: nm};
  if (/(창|열어|열|띄워|켜|작성|쓸)/.test(t)) return {kind: 'open'};
  return null;
}
function rkSmsOpenTo(num) {
  var digits = String(num || '').replace(/\D/g, '');
  var url = 'sms:' + digits;
  try { window._rkSmsOpenedAt = Date.now(); } catch (eMark) {}
  var label = digits ? rkTelLabel(digits) : '';
  var log = document.getElementById('v-log');
  if (log) {
    try {
      var d = document.createElement('div');
      d.className = 'bub ai';
      var tx = document.createElement('span');
      tx.className = 'bub-tx';
      tx.textContent = digits
        ? (' ' + label + ' 님께 보낼 문자 창을 열고 있어요. 안 열렸으면 아래 버튼을 한 번 눌러 주세요.')
        : ' 문자 창을 열고 있어요. 안 열렸으면 아래 버튼을 한 번 눌러 주세요.';
      d.appendChild(tx);
      var a = document.createElement('a');
      a.className = 'bub-act';
      a.href = url;
      a.rel = 'noopener';
      a.textContent = ' 문자 창 열기';
      d.appendChild(a);
      try { appendBubX(d); } catch (e2) {}
      log.appendChild(d);
      try { log.scrollTop = log.scrollHeight; } catch (e3) {}
    } catch (e4) {}
  }
  try {
    var el = document.createElement('a');
    el.href = url; el.rel = 'noopener';
    el.style.cssText = 'position:absolute;left:-9999px;top:0;width:1px;height:1px;';
    document.body.appendChild(el);
    el.click();
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 800);
  } catch (e5) {}
  try { setToast(digits ? (' ' + label + ' 님께 문자 창을 열었어요.') : ' 문자 창을 열었어요.'); } catch (e6) {}
  return true;
}
function rkSmsBtnInto(row, to, body, label) {
  if (!row) return null;
  var d = String(to || '').replace(/\D/g, '');
  var a = document.createElement('a');
  a.className = 'bub-act sms';
  a.rel = 'noopener';
  if (d) a.href = 'sms:' + d + (body ? '?body=' + encodeURIComponent(body) : '');
  else a.href = 'sms:' + (body ? '?body=' + encodeURIComponent(body) : '');
  a.textContent = label || (d ? ' ' + d.replace(/(\d{3})(\d{3,4})(\d{4})/, '$1-$2-$3') + '으로 문자 보내기' : ' 문자 앱 열기');
  row.appendChild(a);
  return a;
}
function rkSmsOpenBlank(body) {
  var d = String(body || '');
  try { window._rkSmsOpenedAt = Date.now(); } catch (eMark2) {}
  var url = 'sms:' + (d ? '?body=' + encodeURIComponent(d) : '');
  try {
    var el = document.createElement('a');
    el.href = url; el.rel = 'noopener';
    el.style.cssText = 'position:absolute;left:-9999px;top:0;width:1px;height:1px;';
    document.body.appendChild(el);
    el.click();
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 800);
    return true;
  } catch (e) { return false; }
}
var RK_COMPANY_TELS = {'01049491079': 1, '15994984': 1, '01087534982': 1, '18554983': 1, '15994906': 1};
function rkKorDigits(t) {
  var map = {'영': '0', '공': '0', '일': '1', '이': '2', '삼': '3', '사': '4', '오': '5', '육': '6', '칠': '7', '팔': '8', '구': '9'};
  return String(t || '').replace(/[영공일이삼사오육칠팔구]/g, function (c) { return map[c]; });
}
function rkTelNumberIn(text) {
  var t = String(text || '').replace(/\s+/g, ' ').trim();
  if (!t) return '';
  if (!/[0-9]/.test(t)) {
    var kd = rkKorDigits(t);
    if ((kd.match(/[0-9]/g) || []).length >= 8) t = kd;
  }
  if (!/전화|다이얼|통화|tel|걸어|걸게|걸까|연결/i.test(t)) return '';
  if (/문자|메시지|sms/i.test(t)) return '';
  var num = rkCamPhoneIn(t) || rkPhoneLoose(t);
  if (!num) return '';
  if (RK_COMPANY_TELS[num.replace(/\D/g, '')]) return '';
  return num;
}
function rkTelOpenTo(num) {
  var digits = String(num || '').replace(/\D/g, '');
  /* v547 — 유효하지 않은 한국 번호로는 tel: 를 절대 열지 않는다. 말로 전화걸기 화면만 연다. */
  var chk = rkKrPhoneFix(digits);
  if (!chk.ok) {
    try { if (typeof rkVoiceDialOpen === 'function') rkVoiceDialOpen(true); } catch (e0) {}
    try { setToast('번호를 정확히 알아듣지 못했습니다. 다시 말해 주세요.'); } catch (e1) {}
    return true;
  }
  digits = chk.num;
  var label = rkTelLabel(digits);
  var log = document.getElementById('v-log');
  if (log) {
    try {
      var d = document.createElement('div');
      d.className = 'bub ai';
      var tx = document.createElement('span');
      tx.className = 'bub-tx';
      tx.textContent = (chk.fixed ? ('010-' + digits.slice(3) + ' 로 알아들었습니다. ') : '') + label + ' — 바로 전화를 겁니다.';
      d.appendChild(tx);
      var a = document.createElement('a');
      a.className = 'bub-act';
      a.href = 'tel:' + digits;
      a.rel = 'noopener';
      a.textContent = label + ' 로 전화';
      d.appendChild(a);
      try { appendBubX(d); } catch (e2) {}
      log.appendChild(d);
      try { log.scrollTop = log.scrollHeight; } catch (e3) {}
    } catch (e4) {}
  }
  /* v547 — 유효한 번호는 화면에 크게 보여 주고 자동 연결(250ms) */
  try { if (typeof rkVoiceDialOpen === 'function') rkVoiceDialOpen(); } catch (e5) {}
  try { if (typeof rkVdSay === 'function') rkVdSay(rkFmtTel(digits), false); } catch (e6) {}
  try {
    var goB = document.getElementById('rkvd-call-go');
    if (goB) { goB.href = 'tel:' + digits; goB.textContent = rkFmtTel(digits) + ' 로 전화'; goB.hidden = false; }
  } catch (e6b) {}
  try { setToast(rkFmtTel(digits) + ' — 연결합니다.'); } catch (e7) {}
  try { setTimeout(function () { try { window.location.href = 'tel:' + digits; } catch (e8) {} }, 250); } catch (e9) {}
  return true;
}
function rkSmsAskName(name) {
  addBub('ai', ' ' + name + '님 번호를 말씀해 주시면 바로 문자 창을 열어 드릴게요!'
    + '\n예) “010-1234-5678”');
  say(name + '님 번호를 말씀해 주시면 바로 문자 창을 열어 드릴게요.');
  rkSmsWaitUntil = Date.now() + 60000;
  rkSmsWaitName = name || '';
  rkAutoListenOnce(' 이어서 번호를 말씀해 주세요…');
}
var RK_MY_CONTACTS_KEY = 'rk-my-contacts-v1';
var RK_MY_RESERVED = /공업사|보험사|도로공사|한국도로공사|상황실|렉카연대|정비소|카센터|업체|대표번호|전문상담|접수|회원|삼성화재|현대해상|kb손해|db손해|롯데손해|한화손해|메리츠|교보|흥국|캐롯|하나손해|악사|롯데렌터카|그린카|쏘카/;
function rkMyContacts() {
  try {
    var o = JSON.parse(localStorage.getItem(RK_MY_CONTACTS_KEY) || '{}');
    if (!o || typeof o !== 'object') o = {};
    if (!o['홍길동']) o['홍길동'] = '15994984';
    return o;
  } catch (e) { return {'홍길동': '15994984'}; }
}
function rkMyNameKey(name) {
  return String(name || '').replace(/\s+/g, '').replace(/(?:님|씨|군|양)$/g, '').trim();
}
function rkMyContactSave(name, num) {
  var k = rkMyNameKey(name), d = rkTel8To010(String(num || '').replace(/[^0-9]/g, ''));
  if (!k || k.length < 2 || d.length < 4) return false;
  var o = rkMyContacts();
  o[k] = d;
  try { rkMemBump('people', k, {phone: d}); } catch (eMp) {}
  try { localStorage.setItem(RK_MY_CONTACTS_KEY, JSON.stringify(o)); } catch (e) { return false; }
  try { if (typeof rkContactsSync === 'function') rkContactsSync(); } catch (eSync) {}
  return true;
}
function rkMyContactGet(name) {
  var o = rkMyContacts(), k = rkMyNameKey(name);
  if (!k) return '';
  if (o[k]) return String(o[k]);
  var ks = Object.keys(o);
  for (var i = 0; i < ks.length; i++) {           /* 띄어쓰기·조사 차이만 보정 */
    if (ks[i] === k || ks[i].replace(/\s+/g, '') === k) return String(o[ks[i]]);
  }
  return '';
}
function rkMyContactShow(name, num, wantSms, wantTel) {
  var d = String(num || '').replace(/[^0-9]/g, '');
  try { rkCtxSetPerson(name, d); } catch (eP) {}
  var label = rkTelLabel(d);
  if (wantSms) { rkSmsOpenTo(d); return true; }
  if (wantTel) { rkTelOpenTo(d); return true; }
  var bub = addBub('ai', ' ‘' + name + '’ 님 번호는 ' + label + ' 입니다.\n전화하거나 문자를 보내실 수 있어요.');
  say(name + ' 님 번호는 ' + label + ' 입니다.');
  if (bub) {
    var row = bub.querySelector('.bub-acts');
    if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
    var b1 = document.createElement('a');
    b1.className = 'bub-act';
    b1.href = 'tel:' + d;
    b1.textContent = ' ' + label + ' 전화하기';
    row.appendChild(b1);
    var b2 = document.createElement('button');
    b2.type = 'button';
    b2.className = 'bub-act';
    b2.textContent = ' 문자 창 열기';
    b2.onclick = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); rkSmsOpenTo(d); };
    row.appendChild(b2);
  }
  return true;
}
var RK_NAME_FAIL_SAY = '이름으로 전화 연결을 하시려면 먼저 연락처 앱에서 내보내기 후 등록하셔야 합니다. 지금은 전화번호로 말씀하시거나 아래 버튼으로 연락처를 불러와 주세요.';
function rkAnnounce(text) {
  var t = String(text || '').replace(/\s+/g, ' ').trim();
  if (!t) return false;
  try {
    if (typeof rkRtActive !== 'undefined' && rkRtActive && typeof rkRtDc !== 'undefined' && rkRtDc) {
      try { rkRtDc.send(JSON.stringify({ type: 'response.cancel' })); } catch (e0) {}
      try { rkRtDc.send(JSON.stringify({ type: 'output_audio_buffer.clear' })); } catch (e1) {}
      try { if (typeof rkRtAudio !== 'undefined' && rkRtAudio) rkRtAudio.pause(); } catch (e2) {}
      window._rkAiSpeakAt = 0;
    }
  } catch (e3) {}
  try { stopSpeaking(); } catch (e4) {}
  try { rkSpeakMark(25000); } catch (e5) {}   /* 실시간 중에도 TTS 를 허용 */
  try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e6) {}
  try {
    speak(t, null, function () {
      try { if (typeof rkRtActive !== 'undefined' && rkRtActive && typeof rkRtPlay === 'function') rkRtPlay(true); } catch (e7) {}
    });
    return true;
  } catch (e8) {}
  return false;
}
function rkNameGuideCard(bub) {
  if (!bub) return null;
  try {
    var box = document.createElement('div');
    box.className = 'rk-steps';
    var t1 = document.createElement('b');
    t1.className = 'rk-steps-ttl';
    t1.textContent = '이름으로 전화 연결 — 3단계';
    box.appendChild(t1);
    var rows = [
      ['1단계', '폰 연락처 앱 → 설정 / 연락처 관리 → 연락처 내보내기(.vcf)'],
      ['2단계', '아래 연락처 불러오기 또는 .vcf 파일 올리기로 1회 등록'],
      ['3단계', '지금은 번호로 통화만 가능합니다 (예: "010-1234-5678")']
    ];
    for (var i = 0; i < rows.length; i++) {
      var d = document.createElement('div');
      d.className = 'rk-steps-row' + (i === 2 ? ' warn' : '');
      var n = document.createElement('i');
      n.textContent = rows[i][0];
      var tx = document.createElement('span');
      tx.textContent = rows[i][1];
      d.appendChild(n); d.appendChild(tx);
      box.appendChild(d);
    }
    bub.appendChild(box);
    var row = bub.querySelector('.bub-acts');
    if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
    var b1 = document.createElement('button');
    b1.type = 'button'; b1.className = 'bub-act';
    b1.textContent = '연락처 불러오기';
    b1.onclick = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); rkContactsImport(ev); };
    row.appendChild(b1);
    var b2 = document.createElement('button');
    b2.type = 'button'; b2.className = 'bub-act';
    b2.textContent = '.vcf 파일 올리기';
    b2.onclick = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); rkVcfPick(); };
    row.appendChild(b2);
    return box;
  } catch (e) { return null; }
}
function rkMyContactAsk(name, want) {
  /* ══ v536(#66058) ══
     ① 상황실·대표번호·전문상담은 저장 없이도 말로 바로 연결
     ② 그래도 없는 이름이면 메인에서도  전화 사용방법 카드를 자동으로 열고
        그 안에 고정 음성 안내 + 연락처 등록 3단계 + 버튼을 바로 보여 준다. */
  var fx = null;
  try { fx = rkVdFixedNum(name); } catch (e0) {}
  if (fx) {
    try { rkSmsWaitUntil = 0; rkSmsWaitName = ''; } catch (e1) {}
    try {
      if (String(want || '') === 'sms') rkSmsOpenTo(fx.num);
      else rkTelOpenTo(fx.num);
      return;
    } catch (e2) {}
  }
  /* 저장된 연락처에 있으면 (다른 경로에서 들어와도) 바로 연결 */
  try {
    var sv = rkMyContactGet(name);
    if (!sv) {
      var hits0 = rkMyContactFind(name);
      if (hits0 && hits0.length === 1) sv = hits0[0].num;
    }
    if (sv) {
      try { rkSmsWaitUntil = 0; rkSmsWaitName = ''; } catch (eSj) {}
      if (String(want || '') === 'sms') rkSmsOpenTo(sv);
      else rkTelOpenTo(sv);
      return;
    }
  } catch (eS) {}
  var bub = addBub('ai', ' 내 폰에 아직 ‘' + name + '’ 님 번호가 없어요.\n지금은 번호로 통화만 가능합니다. 예) “010-1234-5678”');
  try { rkAnnounce(RK_NAME_FAIL_SAY); } catch (eA) {}
  try { rkNameGuideCard(bub); } catch (eC) {}
  if (String(want || '') !== 'sms') { try { rkCallNameHelpOpen(name); } catch (eH) {} }
  rkSmsWaitUntil = Date.now() + 60000;
  rkSmsWaitName = name || '';
  rkSmsWaitWant = want || 'sms';
  rkAutoListenOnce(' 이어서 번호를 말씀해 주세요…');
}
function rkMyContactCmd(text) {
  var t = String(text || '').replace(/\s+/g, ' ').trim();
  if (!t || t.length > 40) return null;
  if (RK_MY_RESERVED.test(t)) return null;              /* 공용 안내가 먼저 */
  if (rkPlaceNameLike(t)) return null;                  /* v80 — 지명·장소는 사람 이름 검색이 아니다 */
  var num = rkCamPhoneIn(t) || rkPhoneLoose(t);
  var saved = /저장|기억|등록|추가해|넣어|설정/.test(t);
  var wantSms = /문자|메시지|sms/i.test(t);
  var wantTel = /전화|전학|다이얼|콜|통화/.test(t);
  /* v513 — 번호까지 말했으면 이름 조회가 아니라 그 번호로 문자·전화를 실행해야 한다.
     ("010-5104-4972에게 문자 보내줘"가 이름 ‘에게’ 조회로 새어 문자 창이 안 열리던 버그) */
  if (num && !saved) return null;
  /* ① 저장 — "김철수 010-1234-5678 연락처 저장" */
  if (num && saved) {
    var nmSave = t.replace(/[0-9][0-9\-\s,]*/g, ' ')
      .replace(/(연락처|전화번호|번호|전화|문자|메시지|저장|기억|등록|추가|설정|해줘|해|줘|좀|으로|로|에|는|은|이|가|을|를|내|폰|에)/g, ' ')
      .replace(/\s+/g, ' ').trim();
    if (nmSave && nmSave.length >= 2) return {kind: 'save', name: nmSave, num: num};
  }
  /* v151 — "홍길동 설정해" · "김철수 등록해줘" (번호 없이 이름만 말할 때) */
  var mSet = t.match(/^([가-힣]{2,8})\s*(?:님|씨)?\s*(?:연락처|번호|전화번호)?\s*(?:설정|등록|저장)\s*(?:해\s*줘|해줘|해|할게|할래|줘|주세요)?$/);
  if (mSet && !RK_MY_NAME_STOP.test(mSet[1]) && !RK_MY_RESERVED.test(mSet[1])) {
    return {kind: 'ask_save', name: mSet[1]};
  }
  /* v75 — "김철수 전화창 열어줘" · "영희한테 전화해 줘" · "철수 전화걸기" · "김철수 통화하기"
     이름 뒤의 '전화창 열어줘 | 전화창 | 전화 열어줘 | 문자창 열어줘 | 문자창 | 한테 | 에게 | 전화걸기 | 통화하기 | 콜'을 뗀다 */
  /* v536(#66058) — '지민 맘 전화해줘'처럼 이름이 띄어 써 있어도 이름으로 잡는다 */
  var mSp = t.match(/^([가-힣]{2,10}(?:\s+[가-힣]{1,5})?)\s*(?:님|씨)?\s*(?:한테|에게|께)?\s*(?:전화|전학|통화|콜|다이얼|문자|메시지|sms)(?:\s*(?:좀|빨리|바로)?\s*(?:걸어\s*줘|걸어|걸|걸기|해\s*줘|해줘|해|줘|보내줘|보내|연결|켜|해주세요|주세요|할래|할게|할까|볼래|하려고|하려는데))*$/i);
  if (mSp && !RK_MY_NAME_STOP.test(mSp[1].replace(/\s+/g, '')) && !RK_MY_RESERVED.test(mSp[1]) && !rkPlaceNameLike(mSp[1])) {
    var spWant = /문자|메시지|sms/i.test(t) ? 'sms' : 'tel';
    return {kind: 'lookup', name: mSp[1].replace(/\s+/g, ' ').trim(), want: spWant, saved: rkMyContactGet(mSp[1])};
  }
  var mName = t.match(/^([가-힣]{2,8})\s*(?:님|씨)?\s*(?:한테|에게|께)?\s*(?:전화\s*창|문자\s*창|메시지\s*창)\s*(?:좀|빨리|바로)?\s*(?:열어|열|띄워|띄우|켜|보여|줘|주세요|열어줘|열어\s*줘)?$/);
  if (mName && !RK_MY_NAME_STOP.test(mName[1]) && !RK_MY_RESERVED.test(mName[1])) {
    var wName = /문자|메시지/.test(t) ? 'sms' : 'tel';
    return {kind: 'lookup', name: mName[1], want: wantSms ? 'sms' : (wantTel ? 'tel' : wName), saved: rkMyContactGet(mName[1])};
  }
  mName = t.match(/^([가-힣]{2,8})\s*(?:님|씨)?\s*(?:한테|에게|께)\s*(?:전화|전학|통화|콜|문자|메시지|sms)(?:\s*(?:좀|빨리|바로)?\s*(?:걸어|걸|걸기|해\s*줘|해줘|해|줘|보내|보내줘|보내기|연결|켜|열어|열|다이얼|하기|할래|할게|주세요|하려고|하려는데|하려구|할려고|할려는데|할\s*건데|할건데|할\s*거야|할거야|보낼\s*건데|보낼건데|보낼게|볼래|할까|할까요))/i);
  if (mName && !RK_MY_NAME_STOP.test(mName[1]) && !RK_MY_RESERVED.test(mName[1])) {
    var wWant = /문자|메시지|sms/i.test(t) ? 'sms' : 'tel';
    return {kind: 'lookup', name: mName[1], want: wWant, saved: rkMyContactGet(mName[1])};
  }
  mName = t.match(/^([가-힣]{2,8})\s*(?:님|씨)?\s*(?:전화\s*걸기|전화걸기|전화\s*걸어\s*줘|전화\s*걸어|전화걸어|전화\s*해\s*줘|전화해|전화\s*하기|전화하기|통화하기|통화\s*걸기|통화|콜|다이얼)(?:\s*(?:좀|빨리|바로|줘|해|해줘|걸어|걸기|하려고|하려는데|할려고|할\s*건데|할건데|할\s*거야|할거야|할래|할게|할까|볼래))*$/);
  if (mName && !RK_MY_NAME_STOP.test(mName[1]) && !RK_MY_RESERVED.test(mName[1])) {
    return {kind: 'lookup', name: mName[1], want: wantSms ? 'sms' : 'tel', saved: rkMyContactGet(mName[1])};
  }
  /* ② 조회·연결 — "김철수 연락처" · "김철수 번호" · "김철수한테 전화" · "김철수에게 문자" */
  var m = t.match(/^([가-힣]{2,10})\s*(?:님|씨)?\s*(?:의)?\s*(연락처|전화번호|번호)$/);
  if (m) return {kind: 'lookup', name: m[1], want: '', saved: rkMyContactGet(m[1])};
  m = t.match(/([가-힣]{2,10})\s*(?:님|씨)?\s*(?:에게|한테)\s*(?:문자|메시지|sms)/i);
  if (m) return {kind: 'lookup', name: m[1], want: wantSms ? 'sms' : '', saved: rkMyContactGet(m[1])};
  m = t.match(/([가-힣]{2,10})\s*(?:님|씨)?\s*(?:에게|한테)\s*(?:전화|전학|콜|통화)/);
  if (m) return {kind: 'lookup', name: m[1], want: wantTel ? 'tel' : '', saved: rkMyContactGet(m[1])};
  m = t.match(/^([가-힣]{2,10})\s*(?:님|씨)?\s*(?:에게|한테)?\s*(?:전화|전학|콜)(?:\s*(?:걸어|걸|연결|해줘|해|줘|켜|열어|앱|다이얼))?$/);
  if (m) return {kind: 'lookup', name: m[1], want: wantTel ? 'tel' : '', saved: rkMyContactGet(m[1])};
  /* ③ "김철수 메시지 보낼 거야"처럼 이미 문자 흐름인데 이름이 잡힌 경우 */
  if (wantSms) {
    var nm3 = rkSmsNameIn(t);
    if (nm3 && !RK_SMS_NAME_STOP.test(nm3)) return {kind: 'lookup', name: nm3, want: 'sms', saved: rkMyContactGet(nm3)};
  }
  return null;
}
function rkVcfUnfold(s) {
  return String(s || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\n[ \t]/g, '');
}
function rkVcfQP(v, charset) {
  var bytes = [], i = 0;
  while (i < v.length) {
    var ch = v.charAt(i);
    if (ch === '=') {
      var h = v.substr(i + 1, 2);
      if (/^[0-9A-Fa-f]{2}$/.test(h)) { bytes.push(parseInt(h, 16)); i += 3; continue; }
      if (h === '\n') { i += 3; continue; }
      if (h === '\r') { i += 4; continue; }
    }
    bytes.push(ch.charCodeAt(0) & 0xff); i++;
  }
  var cs = String(charset || 'utf-8').toLowerCase().replace(/[^a-z0-9\-]/g, '');
  if (cs === 'ks_c_5601-1987' || cs === 'ksc5601' || cs === 'euckr') cs = 'euc-kr';
  try { return new TextDecoder(cs).decode(new Uint8Array(bytes)); } catch (e) {}
  try { return new TextDecoder('utf-8').decode(new Uint8Array(bytes)); } catch (e2) {}
  return v;
}
function rkVcfNum(v) {
  var d = String(v || '').replace(/[^0-9+]/g, '');
  if (/^\+?82/.test(d)) d = '0' + d.replace(/^\+?82/, '');
  d = d.replace(/\D/g, '');
  if (d.length < 8 || d.length > 11) return '';
  return rkTel8To010(d);                 /* 8자리면 010을 붙인다 */
}
function rkVcfParse(text) {
  var s = rkVcfUnfold(text), out = [], blocks = s.split(/BEGIN:VCARD/i);
  for (var b = 1; b < blocks.length; b++) {
    var body = blocks[b].split(/END:VCARD/i)[0];
    var lines = body.split('\n'), name = '', fam = '', giv = '', tels = [], cell = '';
    for (var j = 0; j < lines.length; j++) {
      var ln = String(lines[j] || '').replace(/^[\s\uFEFF]+|[\s]+$/g, '');
      if (!ln) continue;
      var c = ln.indexOf(':');
      if (c < 0) continue;
      var meta = ln.slice(0, c).toUpperCase(), val = ln.slice(c + 1);
      var cs = (meta.match(/CHARSET=([^;:]+)/) || [])[1] || 'utf-8';
      if (/ENCODING=QUOTED-PRINTABLE/.test(meta)) val = rkVcfQP(val, cs);
      val = val.replace(/\\n/gi, ' ').replace(/\\,/g, ',').replace(/\s+/g, ' ').trim();
      var key = meta.replace(/^ITEM\d+\./, '').replace(/^[A-Z]+\./, '').split(';')[0];
      if (key === 'FN') { if (!name) name = val; }
      else if (key === 'N') {
        if (!fam && !giv) { var p2 = val.split(';'); fam = (p2[0] || '').trim(); giv = (p2[1] || '').trim(); }
      } else if (key === 'TEL') {
        var dn = rkVcfNum(val);
        if (dn) { tels.push(dn); if (/CELL|MOBILE|휴대/i.test(meta) && !cell) cell = dn; }
      }
    }
    if (!name && (fam || giv)) name = (fam + giv).trim();
    name = String(name || '').replace(/\s+/g, ' ').trim();
    var num = cell || tels[0] || '';
    if (name && num) out.push({name: name, num: num});
  }
  return out;
}
function rkVcfMerge(list) {
  var o = rkMyContacts(), added = 0, same = 0, diff = 0;
  for (var i = 0; i < list.length; i++) {
    var nm = String(list[i].name || '').replace(/\s+/g, ' ').trim();
    var k = rkMyNameKey(nm), d = String(list[i].num || '').replace(/\D/g, '');
    if (!k || !d) continue;
    if (o[k]) { if (String(o[k]).replace(/\D/g, '') === d) same++; else diff++; continue; }
    o[k] = d; added++;
  }
  try { localStorage.setItem(RK_MY_CONTACTS_KEY, JSON.stringify(o)); }
  catch (e) { return {added: 0, same: same, diff: diff, total: Object.keys(rkMyContacts()).length, fail: true}; }
  return {added: added, same: same, diff: diff, total: Object.keys(o).length, fail: false};
}
function rkContactAutoBackupOn() {
  try { return localStorage.getItem('rk-contact-autobackup') !== '0'; } catch (e) { return true; }
}
window.rkExportContactsVcf = function (manual) {
  var o = rkMyContacts(), keys = Object.keys(o || {});
  if (!keys.length) {
    if (manual) setToast('아직 저장된 연락처가 없어요. 먼저 .vcf 파일을 불러와 주세요.');
    return false;
  }
  var lines = [];
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i], num = String(o[k] || '').trim();
    if (!k || !num) continue;
    lines.push('BEGIN:VCARD', 'VERSION:3.0', 'FN:' + k, 'TEL;TYPE=CELL:' + num, 'END:VCARD');
  }
  if (!lines.length) return false;
  try {
    var blob = new Blob([lines.join('\r\n') + '\r\n'], {type: 'text/vcard;charset=utf-8'});
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = '렉카연대_연락처백업.vcf';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 2500);
    setToast(' 연락처 ' + keys.length + '명 자동백업 파일(렉카연대_연락처백업.vcf)을 내려받았어요.');
    return true;
  } catch (e) { return false; }
};
function rkVcfDone(list) {
  if (!list || !list.length) {
    addBub('ai', ' 연락처 파일에서 이름·번호를 읽지 못했어요.\n연락처 앱에서 내보낸 .vcf 파일인지 확인해 주세요.\n(안드로이드: 연락처 → 설정 → 내보내기 · 아이폰: 연락처 → 모든 연락처 → 공유 → .vcf)');
    say('연락처 파일을 읽지 못했습니다.');
    return;
  }
  var r = rkVcfMerge(list);
  if (r.fail) {
    addBub('ai', ' 연락처를 저장하지 못했어요. 이 브라우저의 저장 공간이 가득 찼는지 확인해 주세요.');
    return;
  }
  if (r.added > 0 && rkContactAutoBackupOn()) {
    setTimeout(function () { try { window.rkExportContactsVcf(false); } catch (e) {} }, 350);
  }
  addBub('ai', ' 내 폰 연락처를 불러왔어요.'
    + '\n· 파일에서 읽은 연락처: ' + list.length + '명'
    + '\n· 새로 저장: ' + r.added + '명'
    + '\n· 이미 있던 연락처: ' + (r.same + r.diff) + '명'
    + '\n· 이 폰에 저장된 연락처: 모두 ' + r.total + '명'
    + (r.added > 0 && rkContactAutoBackupOn() ? '\n·  자동백업 내려받기: 완료 (렉카연대_연락처백업.vcf)' : '')
    + '\n\n이제 “김철수 전화 걸어줘”·“철수”처럼 이름만 말해도 전화·문자 버튼이 바로 나옵니다.');
  say('연락처 ' + r.added + '명을 저장했습니다.');
}
function rkVcfFiles(files) {
  if (!files || !files.length) return;
  var left = files.length, all = [];
  for (var i = 0; i < files.length; i++) {
    (function (f) {
      try {
        var rd = new FileReader();
        rd.onload = function () {
          try { all = all.concat(rkVcfParse(String(rd.result || ''))); } catch (e) {}
          if (--left === 0) rkVcfDone(all);
        };
        rd.onerror = function () { if (--left === 0) rkVcfDone(all); };
        rd.readAsText(f, 'utf-8');
      } catch (e) { if (--left === 0) rkVcfDone(all); }
    })(files[i]);
  }
}
function rkVcfPick() {
  var i = document.getElementById('rk-vcf-input');
  if (!i) { setToast('이 화면에서는 연락처 파일을 열 수 없어요. 웹 버전(24시 앱)에서 불러와 주세요.'); return false; }
  try { i.value = ''; i.click(); return true; } catch (e) { return false; }
}
function rkVcfButton(bub) {
  if (!bub) return null;
  var row = bub.querySelector('.bub-acts');
  if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
  var b = document.createElement('button');
  b.type = 'button';
  b.className = 'bub-act full';   /* v80 — 아래  이미지 저장 ·  음성으로 듣기와 같은 가로 폭 */
  b.textContent = ' 내 폰 연락처(.vcf) 한 번에 불러오기';
  b.onclick = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); rkVcfPick(); };
  row.appendChild(b);
  return b;
}
function rkVcfIntro() {
  var bub = addBub('ai', ' 내 폰 연락처를 한 번에 불러오면, “엄마”·“김철수 전화 걸어줘”처럼 이름만 말해도 바로 전화·문자로 이어 드려요.'
    + '\n\n① 갤럭시 연락처 파일(.vcf) 만들기\n   연락처 앱 → 왼쪽 위 ≡ (또는 ⋮) → 연락처 관리(또는 설정) → 가져오기·내보내기 → 내보내기 → 내장 저장공간'
    + '\n② 파일 선택 창에서 안 보일 때\n   왼쪽 위 ≡ → 내 파일 → 내장 저장공간 → 연락처.vcf 선택'
    + '\n③ 파일이 번거로우면 말로 바로 저장!\n   예) “엄마 010-1234-5678 저장해줘”'
    + '\n\n연락처는 이 폰 브라우저에만 저장되고 서버로 보내지 않습니다.');
  say('연락처 앱에서 내보내기로 파일을 만드신 뒤, 파일 창에서 내 파일, 내장 저장공간 안의 연락처 파일을 골라 주세요. 번거로우시면 엄마 공일공 일둘셋넷 오육칠팔 저장해줘처럼 말로 바로 저장하실 수도 있어요.');
  rkVcfButton(bub);
  try { setTimeout(function () { rkVcfPick(); }, 350); } catch (ePick) {}
  return bub;
}
var RK_PLACE_NAME_RE = /(?:아이씨|IC|JC|나들목|인터체인지|분기점|휴게소|터미널|공항|역|동|읍|면|시|군|구|로|길|대로|약국|병원|의원|한의원|식당|맛집|마트|편의점|주유소|충전소|카페|커피숍|센터|공원|아파트|빌딩|학교|시청|구청|군청|도청|주민센터|성당|교회|은행|공업사|정비소|세차장|주차장)$/i;
function rkPlaceNameLike(t) {
  var s = String(t || '').replace(/\s+/g, '').replace(/[?!.,~'"“”‘’()\[\]·…]/g, '');
  if (!s || s.length < 2) return false;
  /* 전화·문자·연락처를 분명히 말했으면 사람으로 본다 */
  if (/^(?:전화|문자|메시지|통화|콜|연락|다이얼)/.test(s)) return false;
  if (/(?:한테|에게|께)\s*(?:전화|문자|메시지)/.test(s)) return false;
  if (/연락처|전화번호|번호$/.test(s) && !RK_PLACE_NAME_RE.test(s)) return false;
  return RK_PLACE_NAME_RE.test(s);
}
var RK_MY_NAME_STOP = /^(?:전화|전화창|전화걸기|문자|문자창|메시지|통화|콜|연락|연락처|번호|전화번호|다이얼|지금|빨리|바로|폰|앱|창|열어|켜|줘|해줘|그|이|저|나|내|너|우리|사장|기사|고객|회원|현장|상황실|렉카|배차|걸어|걸기|해|줌|네|예|응|아니|고마워|감사|안녕)$/;
function rkMyNameNorm(w) {
  return String(w || '').replace(/[\s.,!?~'"“”‘’()\[\]·…]/g, '')
    .replace(/(?:한테|에게|께|님|씨)$/, '')
    .replace(/이$/, '')
    .trim();
}
function rkMyNameOnly(t) {
  var s = String(t || '').replace(/\s+/g, ' ').trim();
  var flat = s.replace(/[?!.,~'"“”‘’()\[\]·…]/g, '').replace(/\s/g, '');
  if (flat.length < 2 || flat.length > 6) return '';
  if (!/^[가-힣]+$/.test(flat)) return '';
  if (RK_MY_NAME_STOP.test(flat)) return '';
  if (RK_MY_RESERVED.test(flat)) return '';
  if (rkPlaceNameLike(flat)) return '';                 /* v80 — '안산아이씨'·'목감동'은 연락처가 아니다 */
  if (/전화|문자|메시지|통화|콜|연락|요금|견인|구난|날씨|주변|근처|어디|뭐|왜|언제|누구|몇|학교|시청|병원|약국|편의점|주유소|식당|카페|마트|공항|터미널|휴게소|나들목|견적|배차|출동|정비|보험|폐차|타이어|배터리/.test(flat)) return '';
  return s;
}
function rkMyContactFind(q) {
  var o = rkMyContacts(), key = rkMyNameNorm(q), out = [], seen = {}, i;
  if (!key) return out;
  var ks = Object.keys(o);
  for (i = 0; i < ks.length; i++) {
    var nm = String(ks[i] || ''), kn = rkMyNameNorm(nm);
    if (!kn || seen[nm]) continue;
    var rank = (kn === key) ? 2 : ((kn.indexOf(key) >= 0 || key.indexOf(kn) >= 0) ? 1 : 0);
    if (!rank) continue;
    seen[nm] = 1;
    out.push({name: nm, num: String(o[nm] || ''), rank: rank});
  }
  out.sort(function (a, b) { return (b.rank - a.rank) || (a.name.length - b.name.length); });
  return out.slice(0, 4);
}
function rkTelLabel(num) {
  var d = String(num || '').replace(/\D/g, '');
  if (d.length === 11) return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  if (d.length === 10) {
    if (d.slice(0, 2) === '02') return '02-' + d.slice(2, 6) + '-' + d.slice(6);   /* 02-1234-5678 */
    return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);                 /* 031-123-4567 */
  }
  if (d.length === 9) {
    if (d.slice(0, 2) === '02') return '02-' + d.slice(2, 5) + '-' + d.slice(5);   /* 02-123-4567 */
    return d.slice(0, 2) + '-' + d.slice(2, 5) + '-' + d.slice(5);
  }
  if (d.length === 8) return d.slice(0, 4) + '-' + d.slice(4);                     /* 1599-4984 */
  return d;
}
function rkDialQuiet(num, kind) {
  var d = String(num || '').replace(/\D/g, '');
  if (!d) return false;
  if (kind === 'sms') { try { window._rkSmsOpenedAt = Date.now(); } catch (eMark3) {} }
  var url = (kind === 'sms' ? 'sms:' : 'tel:') + d;
  try {
    var a = document.createElement('a');
    a.href = url; a.rel = 'noopener';
    a.style.cssText = 'position:absolute;left:-9999px;top:0;width:1px;height:1px;';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); }, 900);
    return true;
  } catch (e) { return false; }
}
function rkMyContactPick(q, hits, want) {
  var one = (hits.length === 1) ? hits[0] : null;
  var smsWant = (want === 'sms');
  var head = one
    ? ' ‘' + one.name + '’ 님 번호는 ' + rkTelLabel(one.num) + ' 입니다.\n'
      + (smsWant ? '문자 창을 열고 있어요. 안 열렸으면 아래  버튼을 눌러 주세요.'
                 : '전화 앱을 열고 있어요. 안 열렸으면 아래  버튼을 눌러 주세요.')
    : ' ‘' + q + '’로 찾은 연락처가 ' + hits.length + '명이에요. 맞는 분의 번호를 눌러 주세요.';
  var bub = addBub('ai', head);
  say(one ? (one.name + ' 님 번호는 ' + rkTelLabel(one.num) + ' 입니다.') : (q + '로 찾은 연락처가 ' + hits.length + '명입니다.'));
  if (one) {
    setTimeout(function () { try { rkDialQuiet(one.num, smsWant ? 'sms' : 'tel'); } catch (e0) {} }, 240);
  }
  if (!bub) return;
  var row = bub.querySelector('.bub-acts');
  if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
  for (var i = 0; i < hits.length; i++) {
    (function (h) {
      var a = document.createElement('a');
      a.className = 'bub-act';
      a.href = 'tel:' + String(h.num).replace(/\D/g, '');
      a.textContent = ' ' + h.name + ' 전화 걸기';
      row.appendChild(a);
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'bub-act';
      b.textContent = ' ' + h.name + ' 문자';
      b.onclick = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); rkSmsOpenTo(h.num); };
      row.appendChild(b);
    })(hits[i]);
  }
  var more = document.createElement('button');
  more.type = 'button';
  more.className = 'bub-act detail';
  more.textContent = ' 연락처 더 불러오기';
  more.onclick = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); rkVcfPick(); };
  row.appendChild(more);
}
function rkSiteOpenCmd(text) {
  var raw = String(text || '');
  var t = raw.toLowerCase().replace(/\s+/g, ' ').trim();
  if (!t || t.length > 40) return false;
  if (/(스마트플레이스|플레이스|블로그|리뷰|후기|순위|노출|광고|가입|로그인|아이디|비밀번호|견적|청구|계정|환율|주가|날씨|라이드|정산|서류|출동|회원)/.test(t)) return false;
  var site = null, i;
  for (i = 0; i < RK_OPEN_SITES.length; i++) {
    if (RK_OPEN_SITES[i].key.test(t)) { site = RK_OPEN_SITES[i]; break; }
  }
  if (!site) return false;
  /* v69(#29432) — 동작말(열어·켜·실행·틀어·검색·창·앱·화면)이 있으면 바로 열고,
     동작말이 없어도 "네이버"·"네이버 화면"처럼 사이트 이름만 말하면 연다.
     (다른 말이 남아 있으면 — "네이버에 뭐 올려" — 넘긴다) */
  var act = /(열어|열|켜줘|켜 |실행|틀어|띄워|접속|검색해|검색|찾아|창|앱|화면|보여)/.test(t);
  if (!act) {
    var core = t.replace(/(네이버\s?지도|네이버\s?맵|카카오\s?맵|카톡\s?지도|네이버|구글|유튜브|다음|naver|google|youtube|daum)/gi, ' ')
      .replace(/(좀|그|이|저|지금|빨리|바로|으로|로|를|을|은|는|가|의)/g, ' ')
      .replace(/(열어줘|열어|열기|켜줘|켜|실행|틀어|띄워|접속|검색해줘|검색|찾아줘|찾아|창|앱|화면|보여줘|보여|주세요|줘)/g, ' ')
      .replace(/\s+/g, ' ').trim();
    if (core) return false;
  }
  /* "네이버에서 ○○○ 검색해줘 · 찾아줘 · 틀어줘" — 검색어를 뽑아 바로 검색 결과로 간다 */
  var q = '';
  /* v69(#29444) — 사이트 이름과 '에서|로' 를 떼고, 끝 꼬리말(검색해줘·찾아줘·띄워줘·열어줘·틀어줘·봐줘)을 지운다 */
  q = String(raw).replace(/[?!.,~"'“”‘’]/g, ' ');
  q = q.replace(/(네이버\s?지도|네이버\s?맵|카카오\s?맵|카톡\s?지도|네이버|구글|유튜브|다음|naver|google|youtube|daum)/gi, ' ');
  q = q.replace(/^\s*(에서|에|으로|로|은|는|이|가|을|를)\s*/, ' ');
  q = q.replace(/(검색해\s?줘|검색해\s?봐|검색해|검색|찾아\s?줘|찾아\s?봐|찾아|띄워\s?줘|띄워|열어\s?줘|열어|틀어\s?줘|틀어|보여\s?줘|보여|봐\s?줘|화면|창|앱|해\s?줘|줘|좀)/g, ' ');
  q = q.replace(/\s+/g, ' ').trim();
  /* 검색어가 남고, 검색·찾기·틀기 같은 동작말이 있을 때만 검색 결과로 */
  if (q && !/(검색|찾아|틀어|띄워|열어|보여|봐|해)/.test(t)) q = '';
  /* v80 — 앱 | 포털 이름만 말하면 검색창·바로 열기 카드만 띄우고 창은 열지 않는다 */
  if (!q) return rkSiteCard(site);
  /* v602e — 유튜브 검색도 앱 밖으로 나가지 않고 7번 채널 안에서 연다 */
  if (site.name === '유튜브') {
    var _yIn2 = false;
    try { _yIn2 = !!(window.rkTvOpenYt && window.rkTvOpenYt(q)); } catch (eYq2) {}
    if (_yIn2) {
      try { addBub('ai', ' 유튜브 “' + q + '” — 7번 채널에서 찾습니다. 카드를 톡 누르면 앱 안에서 바로 재생됩니다.'); } catch (eYb2) {}
      return true;
    }
  }
  var url = site.url, label = site.name + ' 검색';
  if (site.name === '유튜브') url = 'https://m.youtube.com/results?search_query=' + encodeURIComponent(q);
  else if (site.name === '구글') url = 'https://www.google.com/search?q=' + encodeURIComponent(q);
  else if (site.name === '다음') url = 'https://search.daum.net/search?q=' + encodeURIComponent(q);
  else if (site.name === '네이버 지도') url = 'https://m.map.naver.com/search2/search.naver?query=' + encodeURIComponent(q);
  else if (site.name === '카카오맵') url = 'https://map.kakao.com/?q=' + encodeURIComponent(q);
  else url = 'https://m.search.naver.com/search.naver?query=' + encodeURIComponent(q);
  return rkOpenSite(label, url);
}
var RK_QC_STOP = /요금|얼마|비용|견적서?|가격|계산|알려|뭐|무엇|왜|언제|어디|날씨|기상|예보|기온|온도|비용|비교|비싸/;
var RK_QC_CONDW = /^(?:고속도로|고속도로본선|본선|국도|일반도로|야간|심야|새벽|밤|주간|낮|휴일|공휴일|주말|평일|적재|공차|빈차|과적|만재|특장|특장차|특수용도|특수용도형|윙바디|윙|탑차|냉동|카고|덤프|크레인|윈치|구난장비|하체|하체작업|셀프로더|셀프렉카|어부바|비|눈|우천|폭우|폭설|안개|악천후|한파|폭염|견인|구난|요금|요금표|표|전송|보내|보내줘)$/;
function rkQuoteAlive() { return !!(rkQuoteCtx && rkQuoteCtx.sec); }
function rkQuoteCondCmd(t) {
  var s2 = String(t || '').replace(/\s+/g, ' ').trim();
  if (!s2 || s2.length > 26) return '';
  if (!rkQuoteAlive()) return '';
  if (RK_QC_STOP.test(s2)) return '';
  var hit = /특장|특수용도|윙|탑차|냉동|카고|덤프|적재|짐|화물|공차|빈\s*차|과적|만재|고속도로|본선|국도|야간|심야|새벽|밤|주간|낮|휴일|공휴일|주말|평일|크레인|윈치|구난장비|하체|셀프로더|셀프렉카|어부바|비\s*(?:가|는|와|왔|오|올|옴|내려)|눈\s*(?:이|와|왔|오|올|옴)|우천|폭우|폭설|안개|악천후|한파|폭염/.test(s2);
  if (!hit) return '';
  return s2;
}
function rkQuoteCondRun(cond) {
  try { speak('수정 계산 중입니다.'); } catch (eSC) {}
  var sec = rkQuoteCtx.sec, km = Number(rkQuoteCtx.km) || 0;
  var risk = rkQuoteCtx.risk || null;
  var crane = /크레인|윈치|구난장비/.test(cond) || !!rkQuoteCtx.crane;
  var tgt = rkQuoteCtx.target || null;
  RKDIST_PREFIX = tgt ? (' ' + (rkQuoteCtx.route || tgt.name) + ' 예상 거리 약 ' + km + 'km 기준입니다.') : '';
  RKDIST_TARGET = tgt;
  RKDIST_ROUTE = rkQuoteCtx.route || '';
  try {
    if (km > 0) replyFeeKm(sec, km, cond, risk, crane);
    else replyFee(sec, crane, risk, cond);
  } finally { RKDIST_PREFIX = ''; RKDIST_TARGET = null; RKDIST_ROUTE = ''; }
}
function rkQuoteBody(model) {
  if (!model) return '';
  var L = ['[렉카연대 ' + (model.title || '요금 안내') + ']'];
  var rows = model.rows || [];
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i] || {};
    if (!r.k) continue;
    L.push(r.k + ': ' + (r.v == null ? '' : r.v));
  }
  if (model.total != null) L.push('합계: ' + won0(model.total) + ' (부가세 포함)');
  L.push('문의 1599-4984');
  return L.join('\n');
}
function rkQuoteSendCmd(t) {
  var s2 = String(t || '').replace(/\s+/g, ' ').trim();
  if (!s2 || s2.length > 40) return null;
  if (!rkQuoteAlive()) return null;
  if (!/(보내|전송|문자|sms|카톡|전달|공유)/i.test(s2)) return null;
  var num = rkOsNum(s2), nm = '';
  var m = s2.match(/([가-힣]{2,8})\s*(?:한테|에게|께)?\s*(?:전송|보내|보내줘|보내기|보냄)/);
  if (m) nm = m[1];
  nm = String(nm || '').replace(/(?:한테|에게|께)$/, '').trim();   /* '아무개에게전송' → '아무개' */
  if (nm && RK_QC_CONDW.test(nm)) nm = '';
  var hasTable = /(표|요금표|견적서|요약|안내표|이미지)/.test(s2);
  /* v75 — '아무개에게전송' · '00000000전송'처럼 표라는 말이 없어도 이름·번호가 있으면 방금 견적으로 보낸다 */
  if (!num && !nm) return hasTable ? {num: null, name: ''} : null;
  return {num: num, name: nm, table: hasTable};
}
function rkQuoteSendRun(o) {
  if (!o) return;
  var qb = (typeof rkLastQuoteBub === 'function') ? rkLastQuoteBub() : null;
  var model = null;
  try { if (qb && typeof qb._imgModelMake === 'function') model = qb._imgModelMake(); } catch (e0) {}
  if (!model) { addBub('ai', '먼저 차종과 거리를 말씀해 주시면 그 견적으로 표를 만들어 드릴게요.\n예) “5톤 적재 3톤 발안IC까지 견인요금”'); return; }
  var pack = null;
  try { pack = quotePngBytes(renderQuoteTablePng(model)); } catch (e1) { pack = null; }
  if (!pack) { addBub('ai', '요금표 이미지를 만들지 못했어요. 잠시 뒤 다시 말씀해 주세요.'); return; }
  quoteImgState = {src: pack.url, name: quotePngName(), blob: pack.blob};
  var to = o.num ? o.num.digits : '', toLabel = o.num ? o.num.text : '';
  if (!to && o.name && typeof rkMyContactFind === 'function') {
    var hits = rkMyContactFind(o.name);
    if (hits.length > 1) {
      addBub('ai', ' ‘' + o.name + '’로 찾은 연락처가 ' + hits.length + '명이에요. 어느 분께 보낼까요?');
      if (typeof rkMyContactPick === 'function') rkMyContactPick(o.name, hits, 'sms');
      return;
    }
    if (hits.length === 1) { to = hits[0].num; toLabel = rkTel8To010(hits[0].num); }
    else {
      var bb = addBub('ai', ' 내 폰에 ‘' + o.name + '’ 님 번호가 없어요. 번호를 말씀하시거나 아래에서 연락처를 불러와 주세요.');
      if (typeof rkVcfButton === 'function') rkVcfButton(bb);
      return;
    }
  }
  var body = rkQuoteBody(model);
  try {
    quoteImgOpen(pack.url,
      to ? (' 저장 |  공유로 표를 보내고, 아래  버튼으로 ' + rkOsNumText(to) + ' 번호에 보낼 요금 요약을 준비하세요.')
         : ' 내 폰에 저장 |  바로 공유로 표를 보내세요.',
      ' 렉카연대 요금 안내표', to ? {smsTo: to, smsBody: body} : null);
  } catch (e2) {}
  var msg = to ? (' 방금 계산한 견적 표를 만들었어요.\n· ' + (model.title || '요금 안내') + ' · 합계 ' + won0(model.total)
                  + '\n· ' + rkOsNumText(to) + ' 번호로 보낼 문자 요약도 준비했습니다.')
                : ' 방금 계산한 견적 표를 만들었어요. 아래에서 저장하거나 공유해 주세요.';
  var bub = addBub('ai', msg);
  if (bub) {
    var row = bub.querySelector('.bub-acts');
    if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
    var vb = document.createElement('button');
    vb.type = 'button';
    vb.className = 'bub-act detail';
    vb.textContent = ' 표 크게 보기';
    vb.onclick = function (ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      try { quoteImgOpen(pack.url, '', ' 렉카연대 요금 안내표', to ? {smsTo: to, smsBody: body} : null); } catch (e3) {}
    };
    row.appendChild(vb);
    if (to) {
      rkSmsBtnInto(row, to, body, ' ' + rkOsNumText(to) + '으로 문자 보내기');
      /* 문자 앱이 열리면 그대로, 안 열리면 위 버튼 — 화면은 그대로 둔다 */
      setTimeout(function () {
        try {
          if (rkOsSmsTried === String(to)) return;
          rkOsSmsTried = String(to);
          if (window.self !== window.top) return;
          if (document.hidden) return;
          rkOsSmsGo({num: {digits: String(to).replace(/\D/g, ''), text: rkOsNumText(to)}}, body);
        } catch (eAS) {}
      }, 1500);
    }
  }
  say('방금 견적의 요금표를 만들어 ' + (to ? rkOsNumText(to) + ' 번호로 보낼 준비를 했습니다.' : '저장·공유할 수 있게 했습니다.'));
}
function rkQuoteDestCmd(t) {
  var s2 = String(t || '').replace(/\s+/g, ' ').trim();
  if (!s2 || s2.length > 40) return '';
  if (!rkQuoteAlive() && !(Number(window._lastQuoteTier) > 0)) return '';
  if (RK_QC_CONDW.test(s2.replace(/\s/g, ''))) return '';    /* '고속도로'·'야간' 같은 조건 낱말 */
  /* v79 — "시흥IC까지 견인 비용"처럼 목적지 + 요금 낱말이면 직전 견적의 차종 그대로 다시 계산한다.
     ('마이티 견인 비용'을 물은 뒤 창을 닫고 이어서 물어도 대답이 없던 문제) */
  var hadMoney = /요금|비용|얼마|견적|가격|금액|계산/.test(s2);
  var kmKnown = !!(rkQuoteCtx && Number(rkQuoteCtx.km) > 0);
  if (!kmKnown && !hadMoney) return '';
  var x = s2
    .replace(/\s*(?:의\s*)?(?:견인|구난|출동|렉카|레카)?\s*(?:요금|비용|얼마|얼마예요|얼마인가요|견적|가격|금액|계산)\s*(?:알려\s*줘|알려\s*주세요|알려|주세요|줘|인가요|인지|이에요|예요|입니까|이야|야|요|좀)?\s*$/g, '')
    .trim();
  if (!x) return '';
  if (/^(?:요금|비용|얼마|견적|가격|금액|계산)$/.test(x.replace(/\s/g, ''))) return '';
  var m = x.match(/(?:아니고|아니라|말고|아니)\s*(.+)$/);
  if (m) x = m[1];
  x = x.replace(/^(?:목적지|도착지)\s*[:]?\s*/, '').replace(/[?!.,~]+$/g, '').trim();
  var to = '';
  m = x.match(/^(.{1,20}?)\s*까지\s*(?:야|이야|이에요|예요|입니다|입니까|다|요)?$/);
  if (m) to = m[1];
  if (!to) {
    m = x.match(/^(.{1,20}?)\s*(?:으로|로)\s*(?:가|가줘|가자|해|해줘|줘|야|이야|예요|입니다)?$/);
    if (m) to = m[1];
  }
  if (!to) return '';
  to = naviCleanDest(to);
  if (!to || to.replace(/\s/g, '').length < 2) return '';
  if (RK_QC_CONDW.test(to.replace(/\s/g, ''))) return '';     /* 조건 낱말은 목적지가 아니다 */
  return to;
}
function rkQuoteLoadDestCmd(t) {
  var t0 = String(t || '').replace(/\s+/g, ' ').trim();
  if (!t0 || t0.length > 44) return null;
  if (!(qctx().tier || window._lastQuoteTier)) return null;
  /* 명시적인 길안내 요청은 내비가 우선 */
  if (/길\s*안내|길안내|경로\s*안내|내비|네비|티\s*맵|팀\s*앱|tmap|카카오\s*내비|네이버\s*지도|가는\s*길|가는\s*법/.test(t0)) return null;
  /* '발안이 아니고 평택IC까지야' 같은 목적지 정정은 기존 rkQuoteDestCmd 가 맡는다 */
  if (/(?:아니고|아니라|말고|아니)\s/.test(t0)) return null;
  var load = loadTonOf(t0);
  var truck = /견인|구난|렉카|레카|출동/.test(t0);
  /* '시흥까지'처럼 목적지만 짧게 이어 말해도, 직전 견적이 살아 있으면 요금을 다시 계산한다 */
  var bare = /^(.{1,20}?)\s*까지\s*(?:야|이야|예요|이에요|입니다|입니까|요)?\s*[.!~]*$/.test(t0);
  if (load === null && !truck && !bare) return null;
  /* 차종 톤수까지 새로 말했으면(예: '5톤 시흥까지 견인') 새 견적으로 넘긴다 */
  if (parseTon(t0) !== null && load === null) return null;
  var dd = null;
  try { dd = naviDestFromText(t0); } catch (e) { dd = null; }
  if (!dd || !dd.to) return null;
  var to = dd.to;
  if (!to || to.replace(/\s/g, '').length < 2) return null;
  if (/요금|얼마|비용|견적|가격|계산/.test(to)) return null;
  return {dest: to, load: load, low: t0};
}
function rkQuoteLoadDestRun(o) {
  if (!o || !o.dest) return;
  var c = qctx();
  var sec = c.tier || window._lastQuoteTier || 1;
  var lbl = c.label || '';
  var low = (lbl ? lbl + ' ' : '') + o.dest + '까지' + (o.load ? ' 적재 ' + o.load + '톤' : '');
  try { speak('수정 계산 중입니다.'); } catch (e0) {}
  try {
    naviDistanceRun({from: '', to: o.dest}, {
      fee: true, sec: sec,
      crane: !!(rkQuoteCtx && rkQuoteCtx.crane),
      risk: null, low: low
    });
  } catch (e) {
    try { addBub('ai', '목적지까지 요금을 계산하지 못했어요. 잠시 뒤 다시 말씀해 주세요.'); } catch (e2) {}
  }
}
function rkNewQuoteCmd(t) {
  var s2 = String(t || '').replace(/\s+/g, ' ').trim();
  if (!s2 || s2.length > 44) return null;
  if (/길\s*안내|내비|네비|티\s*맵|팀\s*앱|경로\s*안내|가는\s*길|가는\s*법/.test(s2)) return null;
  if (/몇\s*시간|소요|걸려|걸리|언제\s*도착|도착\s*시간/.test(s2)) return null;
  var veh = /(?:\d+(?:\.\d+)?|[일이삼사오육칠팔구십])\s*톤|승용|세단|SUV|경차|승합|버스|화물|트럭|특장|윙바디|탑차|냉동|카고|덤프|포터|봉고|마이티|트랙터|RV|캠핑|카라반|구난차|렉카/i.test(s2);
  if (!veh) return null;
  var sec = sectionFromText(s2);
  if (!sec) { if (/버스/.test(s2)) sec = 5; else { try { sec = rkOsVehicle(s2).sec; } catch (eV) { sec = 1; } } }
  if (!sec) return null;
  var dd = naviDestFromText(s2);
  if (!dd || !dd.to) return null;
  return {sec: sec, dd: dd, low: s2};
}
function rkQuoteDestRun(to) {
  try { speak('수정 계산 중입니다.'); } catch (eSD) {}
  var dd = {from: '', to: to};
  var sec = (rkQuoteCtx && rkQuoteCtx.sec) || window._lastQuoteTier || 0;
  var lbl = (rkQuoteCtx && rkQuoteCtx.label) || (qctx().label || '');
  /* v79 — 직전 견적의 차종(마이티 등)을 함께 넘겨 '마이티 · 2구간' 그대로 계산·안내한다 */
  var low = (lbl ? lbl + ' ' : '') + to + '까지';
  try { naviDistanceRun(dd, {fee: true, sec: sec, crane: !!(rkQuoteCtx && rkQuoteCtx.crane), risk: (rkQuoteCtx && rkQuoteCtx.risk) || null, low: low}); }
  catch (e) { addBub('ai', '목적지를 다시 계산하지 못했어요. 잠시 뒤 다시 말씀해 주세요.'); }
}
function rkSmsBlankCmd(t) {
  var s2 = String(t || '').replace(/\s+/g, ' ').trim();
  if (!s2 || s2.length > 18) return false;
  if (!/메세지|메시지|문자|sms/i.test(s2)) return false;
  if (!/(보내|전송|열어|열|열기|창|띄워|켜|작성|쓸|새로)/.test(s2)) return false;
  if (/(위치|상황실|접수|차량|요금|견적|표|청구|피드백|가입|등록|인증|번호|연락처)/.test(s2)) return false;
  if (/한테|에게|께/.test(s2)) return false;
  if (/\d{4,}/.test(s2)) return false;
  return true;
}
function rkSmsBlankRun() {
  var body = '';
  try {
    if (rkQuoteAlive()) {
      var qb = (typeof rkLastQuoteBub === 'function') ? rkLastQuoteBub() : null;
      var m = (qb && typeof qb._imgModelMake === 'function') ? qb._imgModelMake() : null;
      body = rkQuoteBody(m);
    }
  } catch (e0) {}
  var bub = addBub('ai', body
    ? ' 문자 창을 열고 있어요. 방금 견적 요약을 넣어 두었습니다. 안 열렸으면 아래 버튼을 눌러 주세요.'
    : ' 문자 창을 열고 있어요. 안 열렸으면 아래 버튼을 눌러 주세요.');
  if (bub) {
    var row = bub.querySelector('.bub-acts');
    if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
    rkSmsBtnInto(row, '', body, ' 문자 앱 열기');
  }
  try { rkSmsOpenBlank(body); } catch (e1) {}
  try { setToast(' 문자 앱을 열었어요.'); } catch (e2) {}
  say('문자 창을 열었습니다.');
}
var RK_LOC_API = 'https://rekka-loc.mokis6440.workers.dev/api/loc';
var RK_LOC_KEY = 'rk_loc_code_v1';
var RK_LOC_SEND_MS = 5000;
var RK_LOC_POLL_MS = 5000;
var rkLocSt = {
  role: '', code: '', me: null, peer: null, peerAt: 0,
  watch: 0, poll: 0, sendTimer: 0, lastSend: 0, sending: false, shareMe: false,
  connected: false, msg: '', msgAt: 0, tileErr: 0, voiceAt: 0
};
function rkLocEl(id) { return document.getElementById(id); }
function rkLocDigits(v) { return String(v == null ? '' : v).replace(/[^0-9]/g, '').slice(0, 6); }
function rkLocCodeOk(v) { return /^[0-9]{4,6}$/.test(String(v || '')); }
function rkLocCodeLoad() {
  try { var c = rkLocDigits(localStorage.getItem(RK_LOC_KEY) || ''); if (rkLocCodeOk(c)) return c; } catch (e) {}
  return '';
}
function rkLocCodeSave(c) { try { localStorage.setItem(RK_LOC_KEY, String(c || '')); } catch (e) {} }
function rkLocCodeAuto() {
  var c = rkLocCodeLoad();
  if (c) return c;
  c = '';
  for (var i = 0; i < 5; i++) c += String(Math.floor(Math.random() * 10));
  rkLocCodeSave(c);
  return c;
}
function rkLocUrlCode() {
  try {
    var q = new URLSearchParams(location.search || '');
    var c = rkLocDigits(q.get('track') || q.get('code') || '');
    if (rkLocCodeOk(c)) return c;
  } catch (e) {}
  return '';
}
function rkLocLink() {
  var base = String(location.origin || '') + String(location.pathname || '/');
  return base + '?track=' + encodeURIComponent(rkLocSt.code || rkLocCodeAuto());
}
function rkLocKmText(km) {
  if (km == null) return '';
  if (km < 1) return Math.max(10, Math.round(km * 1000 / 10) * 10) + '미터';
  if (km < 10) return (Math.round(km * 10) / 10).toFixed(1) + '킬로미터';
  return Math.round(km) + '킬로미터';
}
function rkLocEtaMin(km) { return Math.max(1, Math.round(km / 0.55)); }
var RK_LOC_MINI_DEF = { lat: 37.3345, lng: 126.8636 };
var rkLocMiniSt = { lat: null, lng: null, label: '', asking: false, centered: false };
function rkLocMiniMsg(t) {
  var m = rkLocEl('rkl-mini-msg');
  if (m) m.textContent = t;
  ['c', 'd'].forEach(function (k) {
    var m2 = rkLocEl('rkl-mini-' + k + '-msg');
    if (m2) m2.textContent = t;
  });
}
function rkLocMiniBar(t, btn) {
  var g = rkLocEl('rkl-geo-t');
  if (g) g.textContent = t;
  var b = rkLocEl('rkl-geo-b');
  if (b && btn) b.textContent = btn;
}
/* v675 — 공통 실시간 지도 1개(#rkl-map-s)에 내 위치 핀을 그린다(끌기·핀치 가능) */
function rkLocMiniPaint() {
  var has = (rkLocMiniSt.lat != null && isFinite(rkLocMiniSt.lat) && isFinite(rkLocMiniSt.lng));
  var la = has ? rkLocMiniSt.lat : RK_LOC_MINI_DEF.lat;
  var lo = has ? rkLocMiniSt.lng : RK_LOC_MINI_DEF.lng;
  var box = rkLocEl('rkl-map-s');
  if (box) {
    var pin = box.querySelector('.lb-pin');
    var dot = box.querySelector('.lb-dot');
    if (has && !dot) { dot = document.createElement('span'); dot.className = 'lb-dot'; box.appendChild(dot); }
    if (pin) pin.hidden = !has;
    if (dot) dot.hidden = !has;
    try {
      var v = rkMvOf('rkl-map-s');
      if (has && !rkLocMiniSt.centered) { rkLocMiniSt.centered = true; v.user = false; }
      if (!has) rkLocMiniSt.centered = false;
      if (v.lat == null || (has && !v.user)) rkMvSet('rkl-map-s', la, lo, v.lat == null ? 15 : (v.z || 15));
      v.draw = function (b2, w2, h2, z2) {
        var p2 = b2.querySelector('.lb-pin'), d2 = b2.querySelector('.lb-dot');
        if (rkLocMiniSt.lat == null) return;
        var xy = rkMvXY('rkl-map-s', w2, h2, z2, rkLocMiniSt.lat, rkLocMiniSt.lng);
        if (!xy) return;
        if (p2) { p2.style.left = xy.x.toFixed(0) + 'px'; p2.style.top = xy.y.toFixed(0) + 'px'; p2.style.margin = '-30px 0 0 -16px'; }
        if (d2) { d2.style.left = xy.x.toFixed(0) + 'px'; d2.style.top = xy.y.toFixed(0) + 'px'; d2.style.margin = '-6px 0 0 -6px'; }
      };
      rkMvBind('rkl-map-s');
      if (box.clientWidth > 40) rkMvDraw('rkl-map-s', true);
    } catch (eM) {}
  }
  if (has) {
    var coord = rkLocMiniSt.lat.toFixed(4) + ', ' + rkLocMiniSt.lng.toFixed(4);
    var short = rkLocMiniSt.label ? (rkLocMiniSt.label + ' · ' + coord) : coord;
    rkLocMiniMsg('내 위치 · ' + short);
    rkLocMiniBar('내 위치 · ' + (rkLocMiniSt.label || coord), '새로고침');
  } else {
    rkLocMiniMsg(rkLocMiniSt.asking ? '내 위치를 불러오는 중…' : '위치 권한을 허용하면 내 위치가 표시됩니다');
    rkLocMiniBar(rkLocMiniSt.asking ? '내 위치를 불러오는 중…' : '현재 위치를 아직 몰라요 · 기본 지도', '내 위치 불러오기');
  }
}
function rkLocAddrDedupe(s) {
  var out = [], seen = {};
  String(s == null ? '' : s).split(/\s+/).forEach(function (t) {
    t = String(t || '').trim();
    if (!t) return;
    var k = t.replace(/[0-9]+$/,'');
    if (seen[t] || (k && seen[k])) return;
    seen[t] = 1; if (k) seen[k] = 1;
    out.push(t);
  });
  return out.join(' ').trim();
}
function rkLocMiniRev() {
  if (rkLocMiniSt.lat == null) return;
  fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=ko&lat='
    + encodeURIComponent(rkLocMiniSt.lat) + '&lon=' + encodeURIComponent(rkLocMiniSt.lng))
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) {
      if (!j) return;
      var a = j.address || {};
      var parts = [a.city || a.province || a.state || a.county || '',
                   a.borough || a.city_district || a.district || '',
                   a.suburb || a.quarter || a.neighbourhood || a.village || a.town || a.road || ''];
      var lb = rkLocAddrDedupe(parts.filter(function (x) { return !!x; }).join(' '));
      if (!lb) return;
      rkLocMiniSt.label = lb;
      rkLocMiniPaint();
    })
    .catch(function () {});
}
function rkLocMiniGeo(ask) {
  if (rkLocMiniSt.asking) return false;
  if (!navigator.geolocation) {
    rkLocMiniMsg('이 기기에서는 내 위치를 쓸 수 없습니다');
    rkLocMiniBar('이 기기에서는 내 위치를 쓸 수 없습니다', '내 위치 불러오기');
    return false;
  }
  rkLocMiniSt.asking = true;
  if (rkLocMiniSt.lat == null) rkLocMiniPaint();
  else rkLocMiniBar('내 위치를 다시 찾는 중…', '불러오는 중');
  try {
    navigator.geolocation.getCurrentPosition(function (pos) {
      rkLocMiniSt.asking = false;
      rkLocMiniSt.lat = pos.coords.latitude;
      rkLocMiniSt.lng = pos.coords.longitude;
      rkLocMiniPaint();
      rkLocMiniRev();
      if (ask) setToast('내 위치를 지도에 표시했습니다.');
    }, function () {
      rkLocMiniSt.asking = false;
      rkLocMiniPaint();
      if (ask) setToast('위치 권한을 허용하면 내 위치가 지도에 바로 표시됩니다.');
    }, { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 });
  } catch (eG) { rkLocMiniSt.asking = false; rkLocMiniPaint(); }
  return true;
}
try { window.rkLocMiniGeo = rkLocMiniGeo; window.rkLocMiniPaint = rkLocMiniPaint; } catch (eMini) {}
try {
  if (window.ResizeObserver) {
    var rkLocMiniRo = new ResizeObserver(function () {
      try { if (document.getElementById('rkl-sheet') && !document.getElementById('rkl-sheet').hidden) rkLocMiniPaint(); } catch (eR1) {}
    });
    ['rkl-map-s', 'rkl-mini-c', 'rkl-mini-d'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) { try { rkLocMiniRo.observe(el); } catch (eR2) {} }
    });
  }
} catch (eRo) {}
function openLocTrack(voice, role) {
  var sheet = rkLocEl('rkl-sheet');
  if (!sheet) return false;
  try { rkCloseOtherSheets('rkl'); } catch (e) {}
  sheet.hidden = false;
  try { sheet.removeAttribute('data-rkl-full'); } catch (eF0) {}
  try { if (typeof rkHistPushOpen === 'function') rkHistPushOpen('rkl-sheet'); } catch (eH) {}
  try { document.body.classList.add('rkl-open'); } catch (e2) {}
  var r = role || rkLocSt.role || '';
  var auto = rkLocUrlCode();
  if (!r && auto) r = 'cust';
  rkLocPick(r, true);
  try { rkLocMiniPaint(); if (!rkLocMiniSt.asking && rkLocMiniSt.lat == null) rkLocMiniGeo(false); } catch (eM612) {}
  /* 시트가 다 올라온 뒤 지도 타일을 한 번 더 그린다(폭을 잘못 재면 오른쪽이 비어 보인다) */
  try { setTimeout(function () { try { rkLocMiniPaint(); } catch (eM3) {} }, 320); } catch (eM4) {}
  try { setTimeout(function () { try { rkLocMiniPaint(); } catch (eM5) {} }, 900); } catch (eM6) {}
  if (r === 'cust' && auto) {
    var inp = rkLocEl('rkl-cust-code');
    if (inp) inp.value = auto;
    rkLocConnectCust(true);
  }
  if (voice) {
    try { if (window.__rkStat) window.__rkStat('loctrack_open', '위치'); } catch (e3) {}
    setTimeout(function () { rkLocVoiceStatus(); }, 1100);
  }
  return true;
}
function rkLocPick(role, quiet) {
  var ch = rkLocEl('rkl-choose'), pc = rkLocEl('rkl-pane-cust'), pd = rkLocEl('rkl-pane-driver');
  if (!ch || !pc || !pd) return false;
  var r = (role === 'cust' || role === 'driver') ? role : '';
  try { var _sh0 = rkLocEl('rkl-sheet'); if (_sh0) _sh0.removeAttribute('data-rkl-full'); } catch (eF1) {}
  ch.hidden = !!r;
  pc.hidden = r !== 'cust';
  pd.hidden = r !== 'driver';
  if (!r) { rkLocSt.role = ''; try { rkLocMiniPaint(); } catch (eM2) {} return true; }
  rkLocSt.role = r;
  if (r === 'cust') {
    var inp = rkLocEl('rkl-cust-code');
    var code = rkLocUrlCode() || rkLocCodeLoad();
    if (inp && !rkLocDigits(inp.value) && code) inp.value = code;
    if (!rkLocSt.watch) rkLocGeoStart();
    var cur = rkLocDigits(inp ? inp.value : '');
    if (rkLocCodeOk(cur)) rkLocConnectCust(true);
    else { rkLocPaint(); if (!quiet) setToast('출동 코드를 넣고 연결을 눌러 주세요. 기사님이 보낸 링크로 들어오셨다면 자동으로 연결됩니다.'); }
  } else {
    if (!rkLocCodeOk(rkLocSt.code)) rkLocSt.code = rkLocCodeAuto();
    var cd = rkLocEl('rkl-drv-code');
    if (cd) cd.textContent = rkLocSt.code;
    rkLocGeoStart();
    rkLocPollStart();
    rkLocPaint();
    if (!quiet) setToast('출동 코드 ' + rkLocSt.code + ' — 고객님께 링크를 보내면 바로 연결됩니다.');
  }
  return true;
}
function rkLocHide() {
  var sheet = rkLocEl('rkl-sheet');
  if (sheet) sheet.hidden = true;
  try { document.body.classList.remove('rkl-open'); } catch (e) {}
  if (rkLocSt.role === 'cust') rkLocPollStop();
}
function rkLocClose() {
  rkLocSt.sending = false;
  rkLocSt.shareMe = false;
  rkLocSt.connected = false;
  rkLocPollStop();
  if (rkLocSt.sendTimer) { try { clearTimeout(rkLocSt.sendTimer); } catch (e) {} rkLocSt.sendTimer = 0; }
  if (rkLocSt.watch) { try { navigator.geolocation.clearWatch(rkLocSt.watch); } catch (e2) {} rkLocSt.watch = 0; }
  var s = rkLocEl('rkl-c-share');
  if (s) { s.textContent = ' 내 위치도 보내기'; s.classList.add('go'); }
  var ds = rkLocEl('rkl-d-start'), de = rkLocEl('rkl-d-stop');
  if (ds) ds.hidden = false;
  if (de) de.hidden = true;
  rkLocSt.role = '';
  rkLocSt.peer = null;
  try { var _sh1 = rkLocEl('rkl-sheet'); if (_sh1) _sh1.removeAttribute('data-rkl-full'); } catch (eF2) {}
  rkLocHide();
}
function rkLocGeoStart() {
  if (!navigator.geolocation) { rkLocMsg('이 기기에서는 위치 기능을 사용할 수 없습니다.'); return false; }
  if (rkLocSt.watch) return true;
  try {
    rkLocSt.watch = navigator.geolocation.watchPosition(function (pos) {
      var c = (pos && pos.coords) || {};
      rkLocSt.me = { lat: Number(c.latitude), lng: Number(c.longitude), acc: Number(c.accuracy || 0), at: Date.now() };
      if (rkLocSt.role === 'driver' && rkLocSt.sending) rkLocSendSoon();
      else if (rkLocSt.role === 'cust' && rkLocSt.shareMe) rkLocSendSoon();
      rkLocPaint();
    }, function (err) {
      var m = '위치를 가져오지 못했습니다.';
      if (err && err.code === 1) m = '위치 권한이 꺼져 있습니다. 주소창 옆 자물쇠에서 위치를 허용해 주세요.';
      else if (err && err.code === 3) m = '위치를 잡는 데 시간이 걸립니다. 잠시 뒤 다시 시도합니다.';
      rkLocMsg(m);
    }, { enableHighAccuracy: true, maximumAge: 3000, timeout: 20000 });
  } catch (e) { rkLocMsg('위치 기능을 시작하지 못했습니다.'); return false; }
  return true;
}
function rkLocSendSoon() {
  if (!rkLocSt.me || !rkLocCodeOk(rkLocSt.code)) return;
  var wait = RK_LOC_SEND_MS - (Date.now() - rkLocSt.lastSend);
  if (wait <= 0) { rkLocSendNow(); return; }
  if (rkLocSt.sendTimer) return;
  rkLocSt.sendTimer = setTimeout(function () { rkLocSt.sendTimer = 0; rkLocSendNow(); }, wait);
}
function rkLocSendNow() {
  if (!rkLocSt.me || !rkLocCodeOk(rkLocSt.code)) return;
  var role = (rkLocSt.role === 'driver') ? 'driver' : 'customer';
  if (role === 'customer' && !rkLocSt.shareMe) return;
  rkLocSt.lastSend = Date.now();
  var body = JSON.stringify({
    code: rkLocSt.code, role: role,
    lat: rkLocSt.me.lat, lng: rkLocSt.me.lng,
    acc: Math.round(rkLocSt.me.acc || 0), ts: Date.now()
  });
  try {
    fetch(RK_LOC_API + '/update', {
      method: 'POST', mode: 'cors', keepalive: true,
      headers: { 'Content-Type': 'application/json' }, body: body
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || j.ok !== true) throw new Error('bad');
      rkLocMsg('');
    }).catch(function () {
      rkLocMsg('위치를 보내지 못했습니다. 전화·문자 신호를 확인해 주세요.');
    });
  } catch (e) {}
}
function rkLocPollStart() {
  if (!rkLocCodeOk(rkLocSt.code)) return;
  if (!rkLocSt.poll) rkLocSt.poll = setInterval(function () { rkLocFetch(false); }, RK_LOC_POLL_MS);
  rkLocFetch(true);
}
function rkLocPollStop() {
  if (rkLocSt.poll) { try { clearInterval(rkLocSt.poll); } catch (e) {} rkLocSt.poll = 0; }
}
function rkLocFetch(loud) {
  if (!RK_LOC_API || !rkLocCodeOk(rkLocSt.code)) return;
  try {
    fetch(RK_LOC_API + '/get?code=' + encodeURIComponent(rkLocSt.code) + '&t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('http_' + r.status); return r.json(); })
      .then(function (j) {
        if (!j || j.ok !== true) throw new Error('bad');
        var peer = (rkLocSt.role === 'driver') ? j.customer : j.driver;
        if (peer && peer.lat != null && peer.lng != null) {
          rkLocSt.peer = { lat: Number(peer.lat), lng: Number(peer.lng), acc: Number(peer.acc || 0) };
          rkLocSt.peerAt = Number(peer.wt || peer.ts || 0);
        } else {
          rkLocSt.peer = null;
          rkLocSt.peerAt = 0;
        }
        if (loud) rkLocMsg('');
        rkLocPaint();
      })
      .catch(function () {
        if (loud) rkLocMsg('위치 서버에 연결하지 못했습니다. 잠시 뒤 다시 시도합니다.');
      });
  } catch (e) {}
}
function rkLocMsg(m) {
  rkLocSt.msg = String(m || '');
  rkLocSt.msgAt = Date.now();
  rkLocPaint();
}
function rkLocDrive(on) {
  if (on) {
    if (!rkLocCodeOk(rkLocSt.code)) rkLocSt.code = rkLocCodeAuto();
    rkLocSt.sending = true;
    var b = rkLocEl('rkl-d-start'), s = rkLocEl('rkl-d-stop');
    if (b) b.hidden = true;
    if (s) s.hidden = false;
    rkLocGeoStart();
    rkLocSendSoon();
    rkLocPollStart();
    rkLocMsg('위치 전송 중 — 5초마다 고객님께 내 위치를 보냅니다.');
    setToast(' 출동 출발 — 5초마다 위치를 보냅니다. 창을 닫아도 계속 전송됩니다.');
    try { say('출동 출발. 지금부터 오 초마다 제 위치를 고객님께 보내 드립니다.'); } catch (e1) {}
    try { if (window.__rkStat) window.__rkStat('loctrack_drive', '위치'); } catch (e2) {}
  } else {
    rkLocSt.sending = false;
    var b2 = rkLocEl('rkl-d-start'), s2 = rkLocEl('rkl-d-stop');
    if (b2) b2.hidden = false;
    if (s2) s2.hidden = true;
    rkLocMsg('위치 전송을 멈췄습니다.');
    setToast('■ 위치 전송을 멈췄습니다.');
    try { say('위치 전송을 멈췄습니다.'); } catch (e3) {}
  }
}
function rkLocToggleShare() {
  var btn = rkLocEl('rkl-c-share');
  rkLocSt.shareMe = !rkLocSt.shareMe;
  if (rkLocSt.shareMe) {
    if (!rkLocCodeOk(rkLocSt.code)) { rkLocSt.shareMe = false; setToast('먼저 출동 코드로 연결해 주세요.'); return; }
    rkLocGeoStart();
    rkLocSendSoon();
    rkLocPollStart();
    if (btn) { btn.textContent = ' 내 위치 보내는 중 · 끄기'; btn.classList.remove('go'); }
    rkLocMsg('내 위치를 기사님께 보내고 있습니다.');
    setToast(' 내 위치를 기사님께 보냅니다. 거리와 도착 시간이 더 정확해집니다.');
  } else {
    if (btn) { btn.textContent = ' 내 위치도 보내기'; btn.classList.add('go'); }
    rkLocMsg('내 위치 보내기를 껐습니다.');
  }
  rkLocPaint();
}
function rkLocCopyCode() {
  var code = rkLocSt.code || rkLocCodeAuto();
  copyText(code, function (ok) {
    setToast(ok ? ('출동 코드 ' + code + ' 를 복사했습니다.') : ('출동 코드: ' + code));
  });
}
function rkLocShareLink() {
  if (!rkLocCodeOk(rkLocSt.code)) rkLocSt.code = rkLocCodeAuto();
  var url = rkLocLink();
  var title = '렉카연대 실시간 출동 위치';
  var text = '기사님 위치가 지도로 보입니다. 아래 링크를 누르면 바로 연결됩니다. (출동 코드 ' + rkLocSt.code + ')';
  try {
    if (navigator.share) {
      navigator.share({ title: title, text: text, url: url }).catch(function () {});
      return;
    }
  } catch (e) {}
  copyText(text + ' ' + url, function (ok) {
    setToast(ok ? ' 고객님께 보낼 링크를 복사했습니다 — 문자·카톡에 붙여 넣어 주세요.' : ('링크: ' + url));
  });
}
function rkLocTmap() {
  var p = rkLocSt.peer;
  if (!p) { setToast('아직 상대방 위치를 받지 못했습니다.'); return; }
  var name = (rkLocSt.role === 'driver') ? '고객님 위치' : '기사님 위치';
  var me = rkLocSt.me;
  var url = 'tmap://route?goalname=' + encodeURIComponent(name) + '&goalx=' + p.lng + '&goaly=' + p.lat;
  if (me) {
    url = 'tmap://route?startname=' + encodeURIComponent('내 위치') + '&startx=' + me.lng + '&starty=' + me.lat
        + '&goalname=' + encodeURIComponent(name) + '&goalx=' + p.lng + '&goaly=' + p.lat;
  }
  try { naviOpenApp(url); } catch (e) { try { location.href = url; } catch (e2) {} }
  setToast(' 티맵으로 길안내를 엽니다.');
}
function rkLocPaint() {
  var role = rkLocSt.role;
  if (role !== 'cust' && role !== 'driver') return;
  var suf = (role === 'driver') ? 'd' : 'c';
  var me = rkLocSt.me, peer = rkLocSt.peer;
  var km = (me && peer) ? haversineKm(me.lat, me.lng, peer.lat, peer.lng) : null;
  rkLocMapDraw(role);
  var etaEl = rkLocEl('rkl-eta-' + suf);
  if (etaEl) {
    if (km != null) {
      var who = (role === 'driver') ? '고객님' : '기사님';
      var dist = (km < 10) ? (Math.round(km * 10) / 10).toFixed(1) : String(Math.round(km));
      etaEl.innerHTML = who + '까지 <b>약 ' + dist + ' km</b> · <b>약 ' + rkLocEtaMin(km) + '분 뒤 도착 예정</b>';
    } else if (peer) {
      etaEl.innerHTML = (role === 'driver')
        ? '고객님 위치를 받았습니다. 내 위치를 켜면 거리·도착 시간을 계산합니다.'
        : '기사님 위치를 지도에 표시하고 있습니다. <b>내 위치도 보내기</b>를 켜면 도착 시간까지 알려 드립니다.';
    } else if (role === 'driver') {
      etaEl.innerHTML = rkLocSt.sending
        ? '내 위치를 보내고 있습니다. 고객님 위치를 기다리는 중입니다.'
        : '‘출동 출발’을 누르면 5초마다 내 위치가 고객님께 전송됩니다.';
    } else {
      etaEl.innerHTML = rkLocCodeOk(rkLocSt.code)
        ? '연결됨 · 기사님 위치를 기다리는 중입니다. 기사님이 ‘출동 출발’을 누르면 표시됩니다.'
        : '출동 코드를 넣고 <b>연결</b>을 눌러 주세요. 기사님이 보낸 링크로 들어오셨다면 자동으로 연결됩니다.';
    }
  }
  var st = rkLocEl('rkl-stat-' + suf);
  if (st) {
    if (rkLocSt.msg && (Date.now() - rkLocSt.msgAt) < 8000) {
      st.textContent = rkLocSt.msg;
    } else if (peer && rkLocSt.peerAt) {
      var age = Math.max(0, Math.round((Date.now() - rkLocSt.peerAt) / 1000));
      st.textContent = (age <= 12) ? '방금 받은 위치입니다 · 5초마다 새로 받습니다'
        : ('마지막 위치 ' + age + '초 전' + (age > 90 ? ' · 신호가 잠시 끊겼습니다' : ''));
    } else if (role === 'cust' && rkLocSt.connected) {
      st.textContent = '연결됨 · 기사님 신호를 기다리고 있습니다';
    } else {
      st.textContent = '';
    }
  }
  var tm = rkLocEl('rkl-d-tmap'), tc = rkLocEl('rkl-c-tmap');
  if (tm) tm.hidden = !(role === 'driver' && !!peer);
  if (tc) tc.hidden = !(role === 'cust' && !!peer);
}
var RK_Z_FLOOR = 9, RK_Z_MIN = 11, RK_Z_MAX = 19;
var RK_MV = {};
var RK_MV_CHIP = { 'rkn-map': 'rkn-zchip', 'rkl-map-c': 'rkl-zchip-c', 'rkl-map-d': 'rkl-zchip-d', 'rkl-map-s': 'rkl-zchip-s' };
function rkMapPx(lat, lng, z) {
  var s = 256 * Math.pow(2, z);
  var x = (lng + 180) / 360 * s;
  var sr = Math.sin(lat * Math.PI / 180);
  if (sr > 0.9999) sr = 0.9999;
  if (sr < -0.9999) sr = -0.9999;
  var y = (0.5 - Math.log((1 + sr) / (1 - sr)) / (4 * Math.PI)) * s;
  return { x: x, y: y };
}
function rknMapPx(lat, lng, z) { return rkMapPx(lat, lng, z); }
function rkPxToLatLng(x, y, z) {
  var s = 256 * Math.pow(2, z);
  var lng = x / s * 360 - 180;
  var n = Math.PI - 2 * Math.PI * y / s;
  var lat = 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return { lat: lat, lng: lng };
}
function rkMvOf(id) {
  if (!RK_MV[id]) RK_MV[id] = { lat: null, lng: null, z: 16, user: false, anim: 0, draw: null };
  return RK_MV[id];
}
function rkMvSet(id, lat, lng, z) {
  var v = rkMvOf(id);
  if (lat != null && isFinite(lat)) v.lat = Math.max(-85, Math.min(85, lat));
  if (lng != null && isFinite(lng)) v.lng = lng;
  if (z != null && isFinite(z)) v.z = Math.max(RK_Z_FLOOR, Math.min(RK_Z_MAX, z));
  return v;
}
function rkMvXY(id, w, h, z, lat, lng) {
  var v = rkMvOf(id);
  if (v.lat == null || lat == null) return null;
  var c = rkMapPx(v.lat, v.lng, z), p = rkMapPx(lat, lng, z);
  return { x: w / 2 + (p.x - c.x), y: h / 2 + (p.y - c.y) };
}
function rkMvStop(v) { if (v && v.anim) { try { cancelAnimationFrame(v.anim); } catch (e) {} v.anim = 0; } }
function rkMvChip(id, z) {
  var cid = RK_MV_CHIP[id]; if (!cid) return;
  var el = document.getElementById(cid);
  if (el) el.textContent = (Math.round(z * 10) / 10) + '단계';
}
function rkMvGlide(id, lat, lng, z, ms) {
  var v = rkMvOf(id);
  if (v.lat == null) { rkMvSet(id, lat, lng, z); rkMvDraw(id, true); return; }
  rkMvStop(v);
  var f = { lat: v.lat, lng: v.lng, z: v.z };
  var tz = (z == null ? f.z : Math.max(RK_Z_FLOOR, Math.min(RK_Z_MAX, z)));
  var tla = (lat == null ? f.lat : lat), tln = (lng == null ? f.lng : lng);
  var dur = ms || 240;
  var t0 = (window.performance && performance.now) ? performance.now() : Date.now();
  function step(now) {
    var k = Math.min(1, (now - t0) / dur);
    var e = 1 - Math.pow(1 - k, 3);
    rkMvSet(id, f.lat + (tla - f.lat) * e, f.lng + (tln - f.lng) * e, f.z + (tz - f.z) * e);
    rkMvDraw(id, true);
    if (k < 1) { v.anim = requestAnimationFrame(step); }
    else { v.anim = 0; rkMvSet(id, tla, tln, tz); rkMvDraw(id, true); }
  }
  v.anim = requestAnimationFrame(step);
}
function rkMvDraw(id, force) {
  var box = document.getElementById(id);
  if (!box) return false;
  var v = rkMvOf(id);
  if (v.lat == null) return false;
  var tiles = box.querySelector('.lt-tiles');
  if (!tiles) return false;
  var w = box.clientWidth || 320, h = box.clientHeight || 240;
  if (w < 40 || h < 40) return false;
  var z = Math.max(RK_Z_FLOOR, Math.min(RK_Z_MAX, v.z || 16));
  v.z = z;
  var zi = Math.floor(z + 1e-6);
  var s = Math.pow(2, z - zi);
  var cz = rkMapPx(v.lat, v.lng, zi);
  var halfW = (w / 2) / s, halfH = (h / 2) / s;
  var left0 = cz.x - halfW, top0 = cz.y - halfH;
  var n = Math.pow(2, zi), tsz = 256 * s;
  var x0 = Math.floor(left0 / 256), x1 = Math.floor((left0 + halfW * 2) / 256);
  var y0 = Math.floor(top0 / 256), y1 = Math.floor((top0 + halfH * 2) / 256);
  var html = '', tx, ty, wx, px, py;
  for (ty = y0; ty <= y1; ty++) {
    if (ty < 0 || ty >= n) continue;
    for (tx = x0; tx <= x1; tx++) {
      wx = ((tx % n) + n) % n;
      px = (tx * 256 - left0) * s; py = (ty * 256 - top0) * s;
      html += '<img src="https://mt1.google.com/vt/lyrs=m&hl=ko&x=' + wx + '&y=' + ty + '&z=' + zi + '" alt=""'
        + ' referrerpolicy="no-referrer" style="left:' + px.toFixed(1) + 'px;top:' + py.toFixed(1) + 'px;'
        + 'width:' + tsz.toFixed(1) + 'px;height:' + tsz.toFixed(1) + 'px"'
        + ' onerror="this.style.visibility=\'hidden\'">';
    }
  }
  if (tiles.innerHTML !== html) tiles.innerHTML = html;
  if (typeof v.draw === 'function') { try { v.draw(box, w, h, z, v); } catch (eD) {} }
  rkMvChip(id, z);
  return true;
}
function rkMvZoom(id, d) {
  var v = rkMvOf(id);
  if (v.lat == null) return 0;
  var z0 = v.z || 16;
  var z1 = d > 0 ? (Math.floor(z0 + 1e-6) + 1) : (Math.ceil(z0 - 1e-6) - 1);
  z1 = Math.max(RK_Z_MIN, Math.min(RK_Z_MAX, z1));
  if (z1 === z0) return -1;
  rkMvGlide(id, null, null, z1, 220);
  return z1;
}
function rkMvBind(id) {
  var box = document.getElementById(id);
  if (!box || box.getAttribute('data-rk-gest') === '1') return false;
  box.setAttribute('data-rk-gest', '1');
  var v = rkMvOf(id);
  var pts = {}, ids = [], g0 = null;
  function local(p) { var r = box.getBoundingClientRect(); return { x: p.x - r.left, y: p.y - r.top }; }
  function midOf() {
    if (ids.length >= 2) {
      var a = local(pts[ids[0]]), b = local(pts[ids[1]]);
      return { m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
    }
    var p = ids.length ? local(pts[ids[0]]) : { x: 0, y: 0 };
    return { m: p, d: 0 };
  }
  function snap() {
    if (v.lat == null) { g0 = null; return; }
    var w = box.clientWidth || 320, h = box.clientHeight || 240;
    var g = midOf();
    var c = rkMapPx(v.lat, v.lng, v.z || 16);
    g0 = { z: v.z || 16, d: g.d,
      anchor: rkPxToLatLng(c.x + (g.m.x - w / 2), c.y + (g.m.y - h / 2), v.z || 16) };
  }
  function apply() {
    if (!g0 || !ids.length) return;
    var w = box.clientWidth || 320, h = box.clientHeight || 240;
    var g = midOf(), z = g0.z;
    if (ids.length >= 2 && g0.d > 0) {
      z = g0.z + Math.log(g.d / g0.d) / Math.LN2;
      z = Math.max(RK_Z_FLOOR, Math.min(RK_Z_MAX, z));
    }
    var ap = rkMapPx(g0.anchor.lat, g0.anchor.lng, z);
    var ll = rkPxToLatLng(ap.x - (g.m.x - w / 2), ap.y - (g.m.y - h / 2), z);
    v.user = true;
    rkMvSet(id, ll.lat, ll.lng, z);
    rkMvDraw(id, true);
  }
  box.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'touch') return;   /* v580 — 손가락은 아래 touch 처리기가 맡는다(중복 방지) */
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target && e.target.closest && e.target.closest('.rkn-zoom, .rkn-now')) return;
    rkMvStop(v);
    try { box.setPointerCapture(e.pointerId); } catch (eC) {}
    pts[e.pointerId] = { x: e.clientX, y: e.clientY };
    ids = Object.keys(pts);
    snap();
    box.classList.add('rkn-drag');
  });
  box.addEventListener('pointermove', function (e) {
    if (!pts[e.pointerId]) return;
    pts[e.pointerId] = { x: e.clientX, y: e.clientY };
    if (e.cancelable) { try { e.preventDefault(); } catch (eP) {} }
    apply();
  });
  function endPt(e) {
    if (!pts[e.pointerId]) return;
    delete pts[e.pointerId];
    ids = Object.keys(pts);
    try { box.releasePointerCapture(e.pointerId); } catch (eR) {}
    if (!ids.length) { g0 = null; box.classList.remove('rkn-drag'); }
    else { snap(); }
  }
  box.addEventListener('pointerup', endPt);
  box.addEventListener('pointercancel', endPt);
  /* ── v580 — 손가락 전용 경로 ──
     폰·앱(WebView)에서는 pointer 이벤트가 두 번째 손가락에서 cancel 되는 경우가 있어,
     touchstart/touchmove 로 한 손가락 드래그와 두 손가락 핀치를 직접 계산한다.
     (touch-action:none 이라야 여기서 preventDefault 로 페이지 확대·스크롤을 막을 수 있다) */
  function touchPts(e) {
    var o = {}, n = 0;
    if (e && e.touches) {
      for (var i = 0; i < e.touches.length; i++) {
        var t = e.touches[i];
        o['t' + i] = { x: t.clientX, y: t.clientY }; n++;
      }
    }
    return { pts: o, n: n };
  }
  box.addEventListener('touchstart', function (e) {
    if (e.target && e.target.closest && e.target.closest('.rkn-zoom, .rkn-now, .rkn-full')) return;
    if (e.cancelable) { try { e.preventDefault(); } catch (e0) {} }
    rkMvStop(v);
    var g = touchPts(e);
    pts = g.pts; ids = Object.keys(pts);
    snap();
    box.classList.add('rkn-drag');
  }, { passive: false });
  box.addEventListener('touchmove', function (e) {
    if (!ids.length) return;
    if (e.cancelable) { try { e.preventDefault(); } catch (e0) {} }
    var g = touchPts(e);
    pts = g.pts; ids = Object.keys(pts);
    apply();
  }, { passive: false });
  function touchEnd(e) {
    var left = (e && e.touches) ? e.touches.length : 0;
    if (!left) { pts = {}; ids = []; g0 = null; box.classList.remove('rkn-drag'); return; }
    var g = touchPts(e);
    pts = g.pts; ids = Object.keys(pts);
    snap();
  }
  box.addEventListener('touchend', touchEnd);
  box.addEventListener('touchcancel', touchEnd);
  box.addEventListener('wheel', function (e) {
    if (v.lat == null) return;
    if (e.cancelable) { try { e.preventDefault(); } catch (eW) {} }
    rkMvStop(v);
    var r = box.getBoundingClientRect(), w = box.clientWidth || 320, h = box.clientHeight || 240;
    var mx = e.clientX - r.left, my = e.clientY - r.top, z = v.z || 16;
    var c = rkMapPx(v.lat, v.lng, z);
    var anchor = rkPxToLatLng(c.x + (mx - w / 2), c.y + (my - h / 2), z);
    var z2 = Math.max(RK_Z_FLOOR, Math.min(RK_Z_MAX, z + (e.deltaY > 0 ? -0.8 : 0.8)));
    var ap = rkMapPx(anchor.lat, anchor.lng, z2);
    var ll = rkPxToLatLng(ap.x - (mx - w / 2), ap.y - (my - h / 2), z2);
    v.user = true;
    rkMvSet(id, ll.lat, ll.lng, z2);
    rkMvDraw(id, true);
  }, { passive: false });
  box.addEventListener('dblclick', function (e) {
    if (v.lat == null) return;
    try { e.preventDefault(); } catch (eD) {}
    var r = box.getBoundingClientRect(), w = box.clientWidth || 320, h = box.clientHeight || 240;
    var mx = e.clientX - r.left, my = e.clientY - r.top, z = v.z || 16;
    var c = rkMapPx(v.lat, v.lng, z);
    var anchor = rkPxToLatLng(c.x + (mx - w / 2), c.y + (my - h / 2), z);
    var z2 = Math.min(RK_Z_MAX, z + 1);
    var ap = rkMapPx(anchor.lat, anchor.lng, z2);
    var ll = rkPxToLatLng(ap.x - (mx - w / 2), ap.y - (my - h / 2), z2);
    v.user = true;
    rkMvGlide(id, ll.lat, ll.lng, z2, 200);
  });
  /* 창이 열려 지도 칸 크기가 바뀌면 그때 다시 그린다(숨어 있을 때 열어 그리지 못한 경우) */
  try {
    if (typeof ResizeObserver === 'function') {
      var _ro = new ResizeObserver(function () { if (v.lat != null) rkMvDraw(id, true); });
      _ro.observe(box);
    }
  } catch (eRO) {}
  return true;
}
function rkLocMapPx(lat, lng, z) { return rkMapPx(lat, lng, z); }
function rkLocPin(box, cls, html) {
  var el = box.querySelector('.lt-pin.' + cls);
  if (!el) {
    el = document.createElement('div');
    el.className = 'lt-pin ' + cls;
    el.setAttribute('aria-hidden', 'true');
    box.appendChild(el);
  }
  if (html != null && el.getAttribute('data-h') !== html) {
    el.setAttribute('data-h', html);
    if (html && html.indexOf('<') === 0) el.innerHTML = html;
    else el.textContent = html;
  }
  return el;
}
function rkLocFit(role) {
  var id = role === 'driver' ? 'rkl-map-d' : 'rkl-map-c';
  var box = rkLocEl(id); if (!box) return;
  var me = rkLocSt.me, peer = rkLocSt.peer;
  if (!me && !peer) return;
  var w = box.clientWidth || 320, h = box.clientHeight || 228;
  var z = 16;
  if (me && peer) {
    z = 17;
    while (z > RK_Z_FLOOR) {
      var za = rkMapPx(me.lat, me.lng, z), zb = rkMapPx(peer.lat, peer.lng, z);
      if (Math.abs(za.x - zb.x) <= w * 0.62 && Math.abs(za.y - zb.y) <= h * 0.66) break;
      z--;
    }
  }
  var c = (me && peer) ? { lat: (me.lat + peer.lat) / 2, lng: (me.lng + peer.lng) / 2 } : (me || peer);
  rkMvSet(id, c.lat, c.lng, z);
  rkMvOf(id).user = false;
}
function rkLocMarkerHTML(role) {
  return role === 'driver'
    ? '<svg class="rk-ico" width="20" height="20" aria-hidden="true" focusable="false"><use href="#i-person"/></svg>'
    : '<svg class="rk-ico" width="22" height="22" aria-hidden="true" focusable="false"><use href="#i-tow"/></svg>';
}
function rklDrawMarks(box, w, h, z, v) {
  var role = (box.id === 'rkl-map-d') ? 'driver' : 'cust';
  var me = rkLocSt.me, peer = rkLocSt.peer;
  var pinMe = rkLocPin(box, 'me', '');
  var pinPeer = rkLocPin(box, 'peer', rkLocMarkerHTML(role));
  var line = box.querySelector('.lt-line line');
  function place(el, p) {
    if (!p) { el.style.display = 'none'; return; }
    var xy = rkMvXY(box.id, w, h, z, p.lat, p.lng);
    if (!xy) { el.style.display = 'none'; return; }
    el.style.display = '';
    el.style.left = xy.x.toFixed(1) + 'px';
    el.style.top = xy.y.toFixed(1) + 'px';
  }
  place(pinMe, me);
  place(pinPeer, peer);
  if (line && me && peer) {
    var a = rkMvXY(box.id, w, h, z, me.lat, me.lng), b = rkMvXY(box.id, w, h, z, peer.lat, peer.lng);
    if (a && b) {
      line.setAttribute('x1', a.x.toFixed(1)); line.setAttribute('y1', a.y.toFixed(1));
      line.setAttribute('x2', b.x.toFixed(1)); line.setAttribute('y2', b.y.toFixed(1));
    }
  } else if (line) {
    line.setAttribute('x1', 0); line.setAttribute('y1', 0); line.setAttribute('x2', 0); line.setAttribute('y2', 0);
  }
}
function rkLocMapDraw(role) {
  var id = role === 'driver' ? 'rkl-map-d' : 'rkl-map-c';
  var box = rkLocEl(id);
  if (!box) return;
  var tiles = box.querySelector('.lt-tiles');
  var empty = box.querySelector('.lt-empty');
  var v = rkMvOf(id);
  v.draw = rklDrawMarks;
  var me = rkLocSt.me, peer = rkLocSt.peer;
  if (!me && !peer) {
    if (tiles) tiles.innerHTML = '';
    if (empty) empty.hidden = false;
    rklDrawMarks(box, box.clientWidth || 320, box.clientHeight || 228, v.z || 16, v);
    rkMvChip(id, v.z || 16);
    return;
  }
  if (empty) empty.hidden = true;
  if (!v.user || v.lat == null) rkLocFit(role);
  rkMvDraw(id);
  rkMvBind(id);
}
function rkLocZoom(role, d) {
  var id = role === 'driver' ? 'rkl-map-d' : 'rkl-map-c';
  var z = rkMvZoom(id, d);
  if (z === -1) { setToast('지도는 ' + (d > 0 ? '최대 ' : '최소 ') + (d > 0 ? RK_Z_MAX : RK_Z_MIN) + '단계까지 됩니다.'); return false; }
  if (!z) { setToast('아직 표시할 위치가 없습니다.'); return false; }
  setToast('지도 ' + (d > 0 ? '확대' : '축소') + ' (' + z + '단계)');
  return true;
}
function rkLocRecenter(role) {
  var id = role === 'driver' ? 'rkl-map-d' : 'rkl-map-c';
  var v = rkMvOf(id);
  if (!rkLocSt.me && !rkLocSt.peer) { setToast('아직 표시할 위치가 없습니다.'); return false; }
  var from = { lat: v.lat, lng: v.lng, z: v.z };
  rkLocFit(role);
  var to = { lat: v.lat, lng: v.lng, z: v.z };
  if (to.lat == null) { setToast('아직 표시할 위치가 없습니다.'); return false; }
  if (from.lat != null) rkMvSet(id, from.lat, from.lng, from.z);
  rkMvGlide(id, to.lat, to.lng, to.z, 300);
  setToast('두 위치가 모두 보이게 지도를 맞췄어요.');
  return true;
}
function rkLocVoiceStatus() {
  var role = rkLocSt.role;
  if (role !== 'cust' && role !== 'driver') return false;
  var me = rkLocSt.me, peer = rkLocSt.peer;
  var km = (me && peer) ? haversineKm(me.lat, me.lng, peer.lat, peer.lng) : null;
  var msg = '';
  if (role === 'cust') {
    if (peer && km != null) msg = '기사님이 지금 약 ' + rkLocKmText(km) + ' 떨어져 있고, 약 ' + rkLocEtaMin(km) + '분 뒤 도착 예정입니다.';
    else if (peer) msg = '기사님 위치를 지도에 표시하고 있습니다. 내 위치를 함께 보내시면 도착 시간까지 알려 드릴게요.';
    else msg = '기사님 위치를 보려면 출동 코드를 넣어 주세요. 기사님이 보내 드린 링크로 들어오시면 바로 연결됩니다.';
  } else {
    if (peer && km != null) msg = '고객님이 지금 약 ' + rkLocKmText(km) + ' 떨어져 있습니다. 티맵으로 바로 안내해 드릴까요?';
    else msg = '고객님 위치를 아직 받지 못했습니다. 출동 출발을 누르고 고객님께 링크를 보내 주세요.';
  }
  rkLocSt.voiceAt = Date.now();
  try { addBub('ai', ' ' + msg); } catch (e) {}
  try { say(msg); } catch (e2) {}
  return true;
}
function rkLocSayCmd(text) {
  var t = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
  if (!t || t.length > 40) return false;
  /* "실시간 위치 그만/멈춰" — 전송·표시를 멈춘다 */
  if (/(실시간\s*위치|위치\s*전송)/.test(t) && /(그만|멈춰|멈춤|중지|꺼|꺼줘|종료)/.test(t)) {
    if (rkLocSt.sending) rkLocDrive(false);
    rkLocClose();
    try { addBub('ai', ' 실시간 위치를 닫았습니다.'); } catch (e) {}
    return true;
  }
  if (!/(위치|어디|어디쯤|어디야|어딨어|얼마나\s*왔|오셨|왔어|오고\s*있|도착)/.test(t)) return false;
  var role = '';
  if (/고객/.test(t) && !/(기사|렉카)/.test(t)) role = 'driver';
  else if (/(기사|렉카|견인차|출동|트럭|차량)/.test(t)) role = 'cust';
  else if (/(실시간\s*위치|위치\s*추적|위치\s*공유|위치\s*확인|위치\s*보기)/.test(t)) role = 'cust';
  if (!role) return false;
  /* 등록·서류·요금 이야기는 실시간 위치가 아니다 */
  if (/등록|계산서|동의서|견적|요금|보험/.test(t)) return false;
  openLocTrack(false, role);
  if (role === 'cust') {
    var inp = rkLocEl('rkl-cust-code');
    var code = rkLocDigits(inp ? inp.value : '') || rkLocUrlCode() || rkLocCodeLoad();
    if (rkLocCodeOk(code)) { if (inp) inp.value = code; rkLocConnectCust(true); }
  }
  setTimeout(function () { rkLocVoiceStatus(); }, 1200);
  if (role === 'driver' && /(티\s*맵|팀\s*앱|tmap|내비|길\s*안내)/.test(t)) {
    setTimeout(function () { rkLocTmap(); }, 1600);
  }
  return true;
}
function rkLocConnectCust(auto) {
  var inp = rkLocEl('rkl-cust-code');
  var code = rkLocDigits(inp ? inp.value : '');
  if (!rkLocCodeOk(code)) {
    if (!auto) setToast('출동 코드 4~6자리 숫자를 넣어 주세요.');
    return false;
  }
  rkLocSt.code = code;
  rkLocCodeSave(code);
  rkLocSt.connected = true;
  if (inp) inp.value = code;
  if (!rkLocSt.watch) rkLocGeoStart();
  rkLocPollStart();
  rkLocMsg('연결됨 · 기사님 위치를 확인하고 있습니다.');
  return true;
}
(function () {
  function rkLocLinkBoot() {
    var sheet = document.getElementById('rkl-sheet');
    if (!sheet) return;
    var q = null, c = '';
    try { q = new URLSearchParams(location.search || ''); } catch (e) { return; }
    if (!q) return;
    if (q.get('flshare') === '1') return;            /* 기사 위치공유 화면과 겹치지 않게 */
    try { c = rkLocDigits(q.get('track') || ''); } catch (e2) { return; }
    if (!rkLocCodeOk(c)) return;
    if (!sheet.hidden) return;
    try { openLocTrack(false, 'cust'); } catch (e3) {}
  }
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(rkLocLinkBoot, 600); });
    else setTimeout(rkLocLinkBoot, 600);
    setTimeout(rkLocLinkBoot, 2200);
    window.addEventListener('load', function () { setTimeout(rkLocLinkBoot, 300); });
  } catch (eW) {}
})();
function respond(text) {
  try { if (window.rkRateFix) text = window.rkRateFix(text); } catch (eFix787) {}
  try { if (window.rkSmartCmd && window.rkSmartCmd(text, 'respond')) return; } catch (eSmartR0) {}
  /* v608 (#94429) — 표정·동작 명령(박수·눈물·웃음·비상깜빡이·춤·하트·화남…)은
     서버 AI를 기다리지 않고 화면 안 모든 레키에 즉시 연출하고, 앱이 바로 답한다.
     표정·동작 명령이 아니면 기본(neutral) 표정으로 자연 복귀시킨다. */
  try {
    var _moodHit0 = window.rkMoodNote ? window.rkMoodNote(text) : null;
    if (_moodHit0) {
      try { if (window.rkMoodReply) window.rkMoodReply(_moodHit0.tx); else if (typeof say === 'function') say(_moodHit0.tx); } catch (eMoodR0) {}
      awaiting = '';
      return;
    }
  } catch (eMood0) {}
  /* v532 — 방금 "네이버 · 유튜브로 연결해 드릴까요?" 하고 물은 뒤의 "네"·"연결해 줘"·"유튜브"·
     "네이버"는 다른 명령보다 먼저 받아 그 검색을 바로 연다(가사·노래 연결 버튼과 짝) */
  try { if (rkMusicPendCmd(text)) return; } catch (eMus0) {}
  /* v518 — 카메라가 열려 있을 때 "동영상·영상·비디오·녹화"는 유튜브가 아니라 카메라 모드 전환 */
  try { if (typeof rkCamModeSay === 'function' && rkCamModeSay(text)) { awaiting = ''; return; } } catch (eCam518) {}
  /* v518 — "외국인입니다"·"통역"은 전체화면 양방향 통역 창 */
  try { if (typeof rkTrAutoAsk === 'function' && rkTrAutoAsk(text)) { awaiting = ''; return; } } catch (eTr518b) {}
  /* v513 — 외국인이 외국어로 말·입력하면 사장님 화면에 한국어 통역 자막을 같이 띄운다
     (rkForeignLang 이 잡는 5개국어 문의는 아래 외국어 응대 가지에서 통역을 먼저 띄운다) */
  try { if (typeof rkKoBridge === 'function' && !rkForeignLang(text)) rkKoBridge(text); } catch (eKoR) {}
  try {
    var _rkCleanQ = String(text || '').replace(/\s+/g, '');
    if (/^(다시실행|다시시작|말하자|대화하자|대화해|얘기하자|얘기해|이야기하자|이야기해|음성나와|음성켜|음성켜줘|음성대화|음성실행|음성으로실행|말로하자|말로해|말해|응|네)$/.test(_rkCleanQ)) {
      var _vAlready = (typeof rkRtActive !== 'undefined' && rkRtActive) || (typeof rkRtConnecting !== 'undefined' && rkRtConnecting) || (typeof rkHfOn !== 'undefined' && rkHfOn);
      if (!_vAlready) {
        try {
          if (typeof rkChatAskYes === 'function') rkChatAskYes();
          else {
            if (typeof rkHfSet === 'function') rkHfSet(true);
            if (typeof rkRtStart === 'function') rkRtStart();
          }
        } catch (eVon) {}
        return;
      }
    }
    if (/^(취소|그만|종료|음성꺼|음성꺼줘|음성종료|음성취소|대화취소|말하기취소|마이크꺼|마이크꺼줘)$/.test(_rkCleanQ)) {
      var _hasModal = !!document.querySelector('.sheet.on, .modal.on, .reg-sheet.on, .quote-sheet.on, #nav-sheet.on');
      var _voiceOn = (typeof rkRtActive !== 'undefined' && rkRtActive) || (typeof rkRtConnecting !== 'undefined' && rkRtConnecting) || (typeof rkHfOn !== 'undefined' && rkHfOn) || (typeof rkChatAskWait !== 'undefined' && rkChatAskWait) || (typeof listening !== 'undefined' && listening);
      if (_voiceOn && !_hasModal) {
        try { if (typeof rkRtStop === 'function') rkRtStop(); } catch (e0) {}
        try { if (typeof rkHfSet === 'function') rkHfSet(false); } catch (e1) {}
        try { if (typeof rkChatAskStop === 'function') rkChatAskStop(); } catch (e2) {}
        try { if (typeof stopListening === 'function') stopListening(); } catch (e3) {}
        addBub('ai', '네, 음성 대화를 껐습니다.');
        return;
      }
    }
    if (/^(삭제|지운|채팅|대화|이전|기록)(내용|내역|채팅|대화|기록|거)?(복원|되돌리|살려|취소)/.test(_rkCleanQ) || /^(내용복원|기록복원|복원해|되돌려줘)/.test(_rkCleanQ)) {
      var _restCnt = (typeof rkRestoreDeletedBubs === 'function') ? rkRestoreDeletedBubs() : 0;
      if (_restCnt > 0) {
        addBub('ai', '↩ 방금 삭제한 말풍선 ' + _restCnt + '건을 다시 복원했어요.');
      } else {
        addBub('ai', '복원할 삭제 내역이 아직 없어요. (현재 화면에서 지운 말풍선만 바로 되살릴 수 있어요)');
      }
      return;
    }
  } catch (eRst) {}
  try { if (typeof rkRtFixHeard === 'function') text = rkRtFixHeard(text) || text; } catch (eFixR) {}
  /* v76 — 레키 두뇌가 대화 맥락을 이어 갈 수 있게 고객이 한 말을 남긴다(레키 가 넘긴 명령 실행 중은 뺀다) */
  try { if (typeof rkAiHistPush === 'function' && !rkAiInner) rkAiHistPush('user', text); } catch (eUh76) {}
  /* v532 — 이번 질문을 남겨 둔다(답변 아래 가사·노래 연결 버튼을 붙일 때 기준) */
  try { if (!rkAiInner) { window._rkLastUserAsk = String(text == null ? '' : text); window._rkMusAskAt = Date.now(); } } catch (eMus1) {}
  /* v517 — "물류 관제" · "내 차 정보 보내기" 는 되묻지 않고 그 화면을 바로 연다 */
  try {
    var _v517c = String(text || '').replace(/\s+/g, '');
    if (/(물류관제|기사관제|소속기사|기사위치|법인관제|물류회사관제)/.test(_v517c) && !/(닫|꺼|그만)/.test(_v517c)) {
      awaiting = '';
      var _v517ok = false;
      try { _v517ok = openFleetMap(); } catch (e517a) { _v517ok = false; }
      addBub('ai', _v517ok
        ? ' 소속 기사 관제를 열었습니다.\n회사 코드와 PIN을 넣으면 우리 회사 기사님들의 위치·연락처·차량번호가 지도와 명단에 나옵니다. 기사별 위치공유 ON/OFF와 기사 전용 링크도 여기서 보냅니다.'
        : ' 법인·물류 창을 열지 못했습니다. 잠시 뒤 다시 말씀해 주세요.');
      return;
    }
    if (/(내차정보|차량정보|차정보|내차).{0,6}(보내|전송)|정비.{0,4}보내|폐차.{0,4}보내|보험사.{0,4}보내/.test(_v517c)) {
      awaiting = '';
      var _v517cok = false;
      try { _v517cok = openCarShare(); } catch (e517b) { _v517cok = false; }
      if (_v517cok) addBub('ai', ' 정비·폐차·보험사로 내 정보 보내기 창을 열었습니다.\n등록증과 차량 4면 사진, 현재 위치가 한 세트로 묶이고, 사고·현장 사진은 로 더 찍어 넣을 수 있습니다.');
      return;
    }
  } catch (e517c) {}
  /* v518 — "내 이용 기록" · "내 출동 기록"은 그 탭을 바로 연다 */
  try {
    var _v518r = String(text || '').replace(/\s+/g, '');
    if (!/(닫|꺼|그만|지워|삭제)/.test(_v518r)) {
      if (/(내이용기록|이용기록|이용내역|사용내역|내가이용한)/.test(_v518r)) {
        awaiting = '';
        try { openCustReg(); } catch (e1a) {}
        setTimeout(function () { try { crSwitchTab('hist'); } catch (e1b) {} }, 320);
        addBub('ai', ' 내 이용 기록 탭을 열었습니다.\n유형별 건수(빵구·밧데리·사고구난 …)와 일시·위치·요청 내용을 한눈에 보실 수 있어요.');
        return;
      }
      if (/(내출동기록|출동기록|내가출동|처리내역)/.test(_v518r)) {
        awaiting = '';
        try { openPartnerReg(); } catch (e2a) {}
        setTimeout(function () { try { prtSwitchTab('hist'); } catch (e2b) {} }, 320);
        addBub('ai', ' 내 출동 기록 탭을 열었습니다.\n내가 수락·처리한 출동을 유형별 건수(견인출동 · 사고구난 · 출장빵구 …)와 요청/조치 내용으로 보여 드립니다.');
        return;
      }
    }
  } catch (e518r) {}

  /* ══ v596(#87466) — "내 관리자 페이지 열어줘" · "관리자 창 열어줘" · "라이드청구 열어줘" ══
     전에는 말만 하고 창이 안 열렸다(레키가 "꺼내 드렸어요"라고만 답함).
     이제는 대화방을 바로 접고(#rk-vs) 관리자 창(#admin-sheet)을 실제로 띄운다. */
  try {
    var _v596s = String(text || '').replace(/\s+/g, '');
    var _v596No = /(닫|꺼|그만|지워|삭제|전화|문자|메시지|설명|사용법|쓰는법|알려|뭐야|뭐니|어떻게|가르쳐|누구)/.test(_v596s);
    var _v596Open = /(열어|열기|열자|보여|보이|띄워|띄우|켜|들어가|접속|가자|이동|열어줘)/.test(_v596s);
    if (!_v596No && _v596s.length > 0 && _v596s.length <= 40) {
      var _v596tab = '';
      if (/(라이드청구|라이드청구서|청구견적서|청구견적|라이드청구탭|청구부분)/.test(_v596s)) _v596tab = 'inv';
      /* v602e(#89973·#89991) — “라이드”·“쿠팡”·“라이드 쿠팡”·“쿠팡 청구” 한두 마디로도 라이드청구 */
      else if (/(라이드|쿠팡)/.test(_v596s)) _v596tab = 'inv';
      else if (_v596Open && /(청구서|청구내역|청구목록|청구창|청구탭|청구서창)/.test(_v596s)) _v596tab = 'inv';
      else if (/관리자/.test(_v596s) && (_v596Open || /^(관리자|내관리자|관리자페이지|관리자창|관리자화면|관리자탭|관리자페이지열어|관리자페이지보여)$/.test(_v596s))) _v596tab = 'AUTO';
      else if (/(정산|결재)/.test(_v596s) && /관리자/.test(_v596s) && _v596Open) _v596tab = 'settle';
      if (_v596tab) {
        awaiting = '';
        /* v602e — 음성 대화방이 열려 있으면 창 밖이 아니라 14번 채널(청구·정산표) 안에서 바로 */
        if (_v596tab === 'inv') {
          var _billIn = false;
          try { _billIn = !!(window.rkTvOpenBill && window.rkTvOpenBill()); } catch (e596ch) {}
          if (_billIn) {
            addBub('ai', ' 라이드·쿠팡 청구 — 14번 채널(청구·정산표)을 폈습니다.\n갤러리 사진(여러 장)과 출동 문자를 올리면 번호판·톤수·출발·도착·회원이 자동으로 채워지고, 자동정산 미리보기와 등록 확정까지 그 채널 안에서 하실 수 있습니다.');
            try { if (typeof rkPendSay === 'function') rkPendSay('라이드청구 14번 채널을 열었습니다.'); } catch (e596ch2) {}
            return;
          }
        }
        try { if (typeof window.rkVsMin === 'function') window.rkVsMin(); } catch (e596a) {}
        var _v596want = (_v596tab === 'AUTO') ? (admState.tab || 'tip') : _v596tab;
        try { window._rkAdminWant = _v596want; } catch (e596b) {}
        setTimeout(function () {
          try { openAdminSheet(); } catch (e596c) {}
          /* 열어 놓은 탭을 한 번 더 확실히 고른다(잠금 화면이면 열쇠를 넣은 뒤 그 탭) */
          setTimeout(function () {
            try { if (admKey()) { if (admState.tab !== _v596want) admTab(_v596want); } } catch (e596d) {}
          }, 220);
        }, 90);
        var _v596locked = false;
        try { _v596locked = !admKey(); } catch (e596e) {}
        addBub('ai', _v596locked
          ? '관리자 창을 열어 드렸어요. 관리자 키를 넣고 [열기]를 눌러 주세요.'
          : ('관리자 창을 열어 드렸어요.' + (_v596want === 'inv' ? '\n[라이드청구] 탭입니다 — 사진·문자로 건을 만들면 두 미니앱에 그대로 동기화됩니다.'
            : (_v596want === 'settle' ? '\n[정산] 탭입니다.' : ''))));
        try { if (typeof rkPendSay === 'function') rkPendSay('관리자 창을 열어 드렸어요.'); } catch (e596f) {}
        return;
      }
    }
  } catch (e596) {}

  /* ══ v520 — ‍‍‍ 가족·모임 안심 위치 ·  ERP 위치 연동 (자연어 변형 모두) ══
     "가족 위치", "가족 위치 켜줘", "모임 만들어줘", "가족 안심", "친구 위치", "부모님 어디",
     "약속 장소", "위치 공유 꺼줘", "ERP", "물류 연동 API" … 되묻지 않고 그 화면을 연다. */
  try {
    var _v520s = String(text || '').replace(/\s+/g, '');
    var _v520Who = /(가족|모임|친구|부모님|엄마|아빠|아들|딸|동호회|일행|약속|와이프|남편|아내|집사람)/;
    var _v520What = /(위치|지도|안심|어디|찾아|공유|초대|모여|도착|장소|그룹)/;
    var _v520Hit = /(가족위치|가족안심|가족지도|가족찾기|가족어디|가족모임|모임위치|모임지도|모임안심|모임만들|모임초대|친구위치|친구찾|그룹위치|위치공유|안심위치|약속장소|안심귀가|귀가확인)/.test(_v520s)
      || (_v520Who.test(_v520s) && _v520What.test(_v520s));
    if (_v520Hit && !/(이용약관|개인정보)/.test(_v520s)) {
      if (/(꺼|끄|중지|멈춰|정지)/.test(_v520s) && /(위치|공유)/.test(_v520s)) {
        awaiting = '';
        try { grpStopShare(true); } catch (e520off) {}
        addBub('ai', ' 가족·모임 위치 공유를 껐습니다.\n내 위치는 더 이상 전송되지 않고, 모임원 지도에서도 내 좌표가 사라집니다. 다시 켜려면 “가족 위치 켜줘”라고 말씀하세요.');
        return;
      }
      if (!/(닫|그만|지워|삭제)/.test(_v520s)) {
        awaiting = '';
        var _v520Meet = /(약속|장소|도착)/.test(_v520s);
        var _v520Make = /(만들|개설|새로|초대)/.test(_v520s) && !rkGrp.room;
        var _v520On = /(켜|켜줘|보내|공유)/.test(_v520s);
        try { rkGrpOpen(); } catch (e520o) {}
        setTimeout(function () {
          try {
            if (_v520Meet) rkGrpOpenMeet();
            else if (_v520Make) { var _i = grpE('gls-name'); if (_i) _i.focus(); }
            else if (_v520On && rkGrp.room && !rkGrp.on) rkGrpToggleShare();
          } catch (e520t) {}
        }, 430);
        addBub('ai', _v520Meet
          ? ' 가족·모임 안심 위치를 열었습니다.\n약속 장소를 검색하거나 [ 지도에서 찍기]로 정하면, 모임원마다 남은 거리(km)와  도착· 곧 도착을 보여 드립니다.'
          : (_v520Make
            ? '‍‍‍ 가족·모임 안심 위치를 열었습니다.\n방 이름(예: 우리 가족)을 넣고 [ 방 만들기]를 누르면 6자리 코드와 초대 링크가 생깁니다. 링크를 단톡방에 붙여 보내세요.'
            : '‍‍‍ 가족·모임 안심 위치를 열었습니다.\n방을 만들었으면 [ 초대 링크 복사]로 가족에게 보내고, 가족은 링크에서 이름만 넣고 [ 위치 공유 켜기]를 누르면 20초마다 지도에 나옵니다.'));
        return;
      }
    }
    if (/(erp|이피알|이알피|연동api|위치api|위치연동|물류연동|api연동|기사위치api|실시간위치api|위치정보api|erp연동)/.test(_v520s)) {
      awaiting = '';
      try { rkErpOpen(); } catch (e520e) {}
      addBub('ai', ' 위치기반 ERP 연동 API 안내를 열었습니다.\nGET /api/fleet/locations?key={관리자키}&comp=회사코드 한 줄로 소속 기사 이름·차량번호·위도/경도·수신 시각·출동 상태를 JSON으로 받아 갑니다. 관리자 키를 넣으면 [ ERP] 탭에서 cURL·JavaScript 예제를 복사할 수 있습니다.');
      return;
    }
  } catch (e520) {}
  var low = text.toLowerCase().replace(/\s+/g, ' ');
  /* v496 — 사용설명서·사용방법·이용방법 열어줘 → 화면 중앙 12개 타일 패널 */
  try {
    var _bfS0 = low.replace(/\s+/g, '');
    if (/(사용설명서|설명서|사용방법|이용방법|사용법|메뉴얼|매뉴얼)/.test(_bfS0)
        && /(닫아|닫어|닫기|접어|접기|내려|꺼줘|꺼|그만)/.test(_bfS0)) {
      awaiting = '';
      try { toggleBelowFold(false); } catch (eBfC) {}
      addBub('ai', ' 사용방법 패널을 접었어요. 다시 보시려면 “설명서 펼쳐”라고 말씀하세요.');
      return;
    }
    if (/(사용설명서|설명서|사용방법|이용방법|사용법|메뉴얼|매뉴얼|메뉴|타일|품목안내|전체메뉴)/.test(_bfS0)
        && /(열어|열|보여|보자|봐|띄워|켜|나와|어떻게|펼쳐|펼치|확장|크게|전부|모두|다보|전체)/.test(_bfS0)
        && !/(이용약관|개인정보)/.test(_bfS0)) {
      awaiting = '';
      try { closeBfGuide(); } catch (eBf0) {}
      try { closeGuideSheet(); } catch (eBf1) {}
      try { toggleBelowFold(true); } catch (eBf2) {}
      addBub('ai', ' 사용방법 · 개선문의 — 12개 메뉴를 화면 가운데에 띄웠어요.\n원하는 항목을 누르면 핵심 안내 카드가 열리고, 그 카드의 ▶ 바로 실행하기로 바로 실행됩니다.');
      return;
    }
    /* 안내 카드가 열려 있을 때 말로 “바로 실행”·“피드백” */
    var _bfOpen = false;
    try { var _bfEl = document.getElementById('bf-guide-sheet'); _bfOpen = !!(_bfEl && !_bfEl.hidden); } catch (eBf3) {}
    if (_bfOpen) {
      if (/^(바로실행|실행|실행해|실행해줘|실행시켜|시작|시작해|해봐|해줘|바로|네|응|좋아)$/.test(_bfS0)) {
        awaiting = '';
        try { bfgRun(); } catch (eBf4) {}
        return;
      }
      if (/(피드백|불편사항|개선사항|건의|의견|문의할래|문의하기)/.test(_bfS0) && _bfS0.length <= 14) {
        awaiting = '';
        try { bfgFeedback(); } catch (eBf5) {}
        return;
      }
    }
  } catch (eBfCmd) {}
  /* v496 — “자동 번역”·“외국어 번역”·“번역 사용법” → 외국어 자동번역 사용방법 카드 */
  try {
    var _tfS = low.replace(/\s+/g, '');
    if (!/번역해줘|번역해|번역좀|통역해줘|영어로|중국어로|일본어로|베트남어로/.test(_tfS)
        && /(자동번역|외국어번역|번역사용법|번역안내|번역방법|통역사용법|통역안내|번역기사용법)/.test(_tfS)) {
      awaiting = '';
      try { openBfGuide('trans'); } catch (eTg) {}
      addBub('ai', ' 외국어 자동번역 사용방법을 열었습니다.\n• 말로 → 통역해서 답합니다\n• 글로 → 상대 언어로 번역해 문자 전송\n• 사진 → 간판·메뉴판을 한국어로 번역\n아래 [ 말로 바로 번역 실행] 또는 [ 사진 번역]을 눌러 보세요.');
      return;
    }
  } catch (eTransCmd) {}
  /* ══ v496 — 레키 음성 안내 볼륨 자동 조절(말|글) — rkVoiceVolCmd 하나로 처리한다 */
  try { if (rkVoiceVolCmd(text)) { awaiting = ''; return; } } catch (eVolCmd) {}

  /* v77 — 읽는 소리가 날 때 "멈춰"·"조용히"·"그만" 한 마디면 소리만 멈추고 계속 듣는다 */
  try {
    if ((rkHfAutoSpeak || rkHfSpeaking) && rkHfQuietCmd(text)) {
      awaiting = '';
      rkHfShutUp();
      return;
    }
  } catch (eQ77) {}
  /* v74 — "첫화면"·"첫화면 이동"·"전체닫기"·"이전"은 상담·계속 듣기 중에도
     맨 먼저 알아듣는다(열린 창·카드·칩을 모두 걷고 첫 화면·TV 영상으로 돌아간다). */
  /* v74 — "음성안내 자동은 꺼" · "음성안내 켜" · "읽어줘" */
  try {
    var rkAv = rkSpeakCmd(text);
    if (!rkAv) {
      try { if (window._lastAsk && (Date.now() - window._lastAsk.at) < 4000) rkAv = rkSpeakCmd(window._lastAsk.text); } catch (eAvL) {}
    }
    if (rkAv === 'read') { awaiting = ''; try { rkTtsRead(); } catch (eAvR) {} return; }
    if (rkAv === 'stop') {
      awaiting = '';
      /* v78 — 실시간 출동 위치 창이 열려 있으면 '멈춰'·'그만'에 위치 전송까지 멈춘다 */
      try { if (rkShown('rkl-sheet')) rkLocClose(); } catch (eLoc78s) {}
      /* v77 — '음성으로 실행' 중 저절로 읽던 소리면 소리만 멈추고 계속 듣는다(티키타카 유지) */
      if (rkHfAutoSpeak) { rkHfShutUp(); return; }
      /* v74 — 읽던 소리를 멈추고, '음성으로 실행(계속 듣기)'도 함께 끈다(말했으면 확실히) */
      rkTtsStop(true);
      var rkHadHf = false;
      try { rkHadHf = !!rkHfOn; } catch (eHf0) {}
      if (rkHadHf) {
        try { rkHfSet(false); } catch (eHf1) {}
        try { setToast(' 음성 안내와 음성으로 실행을 껐어요. 다시 켜려면 “계속 듣기”라고 하세요.'); } catch (eHf2) {}
      } else {
        try { setToast(' 음성 안내를 멈췄어요.'); } catch (eHf3) {}
      }
      return;
    }
    if (rkAv === 'auto-off') {
      awaiting = '';
      rkAutoVoiceSet(false);
      try { setToast(' 자동 음성안내는 꺼져 있어요. 답변은 화면으로만 보여 드리고, “음성으로 듣기”라고 하시면 읽어 드려요.'); } catch (eAv3) {}
      return;
    }
    if (rkAv === 'auto-on') {
      awaiting = '';
      try { setToast('자동 음성안내는 쓰지 않아요. “음성으로 듣기”라고 하실 때만 읽어 드립니다.'); } catch (eAv4) {}
      return;
    }
  } catch (eAv) {}
  /* v77 — "나랑 상담하자"·"얘기 좀 해"·"대화하자"·"같이 얘기해"·"상담할래" — 곧바로 대화형으로 들어간다 */
  try {
    var rkInv = rkTalkInviteCmd(text);
    if (!rkInv) {
      try { if (window._lastAsk && (Date.now() - window._lastAsk.at) < 5000) rkInv = rkTalkInviteCmd(window._lastAsk.text); } catch (eL3) {}
    }
    if (rkInv) {
      awaiting = '';
      if (!rkHfSpeech()) {
        addBub('ai', '이 화면은 음성 인식을 지원하지 않아 말로 대화할 수 없어요. 글로 적어 주세요.');
        setToast('이 화면은 음성 인식을 지원하지 않아요.');
        return;
      }
      /* v529(#64423) — 말하기 버튼(listening/recog)·실시간 통화(rkRtActive)가 마이크를 쥐고 있으면 먼저 놓게 한다.
         그대로 두면 rkHfListen 이 rkRtActive·listening 때문에 막혀 인사만 하고 서로 대화가 시작되지 않았다. */
      try { if (typeof rkRtActive !== 'undefined' && rkRtActive) rkRtStop(true); } catch (eIv0) {}
      try { if (typeof rkRtConnecting !== 'undefined' && rkRtConnecting) rkRtStop(true); } catch (eIv1) {}
      try { if (listening || recog) stopListening(); } catch (eIv2) {}
      try { if (typeof fbHold !== 'undefined' && fbHold) fbHold = false; } catch (eIv2b) {}
      try { rkHfYield(); } catch (eIv3) {}
      rkHfSet(true);
      /* 이번 차례는 '말로 하는 대화'다 — 답변도 목소리로 나가고, 대답이 끝나면 다시 듣는다 */
      try { rkHfMarkTurn(true); } catch (eIv5) {}
      try { rkEnterChat(); } catch (eI0) {}
      var rkHello = rkTalkHello();
      addBub('ai', ' ' + rkHello + '\n이제 서로 말로 대화해요. 말씀하시면 제가 목소리로 대답하고, 대답이 끝나면 다시 듣습니다. “그만”이라고 하시면 꺼져요.');
      try { setToast(' 대화형으로 바꿨어요 — 편하게 말씀하세요.'); } catch (eI1) {}
      /* 마이크가 풀릴 시간을 조금 두고 인사 → 듣기 */
      setTimeout(function () { try { rkHfGreetThenListen(rkHello); } catch (eIv6) {} }, 120);
      return;
    }
  } catch (eInv) {}
  /* v77 — "맛집 검색할 건데"·"노래 틀 건데" — 빈 검색창 대신 무엇을 어디서인지 먼저 물어본다 */
  try {
    var rkVg = rkVagueWant(text);
    if (rkVg) {
      awaiting = '';
      if (rkVg === 'play') {
        addBub('ai', ' 어떤 노래나 영상을 틀어 드릴까요?\n제목이나 가수 이름을 말씀해 주시면 바로 찾아 드릴게요. 예) “김광석 노래”, “유튜브에서 ○○”');
        say('어떤 노래나 영상을 틀어 드릴까요? 제목이나 가수 이름을 말씀해 주세요.', null, true);
      } else {
        addBub('ai', ' 어느 동네에서 무엇을 찾으시는지 알려 주시면 바로 찾아 드릴게요.\n예) “목감동 국밥 맛집”, “근처 주유소”, “시흥 카센터”처럼 말씀해 주세요. 지금 계신 곳 주변으로도 찾아 드릴 수 있어요.');
        say('어느 동네에서 무엇을 찾으시는지 알려 주세요. 지금 계신 곳 주변으로도 바로 찾아 드릴 수 있어요.', null, true);
      }
      return;
    }
  } catch (eVg) {}
/* ──  긴급출동 · 사고 — 말로 하면 목소리로 먼저 안내하고 바로 연결 ─────
   "내 차 렉카 불러줘" · "내차 출동" · "사고 났어요" · "고장 났어요" · "차 멈췄어요"
   · "내 카 불러줘"(음성 오인식) 처럼 긴급 상황을 말하면
   ① 안전 확보를 목소리로 안내하고 ② 저장된 내 차(차량번호·차종)를 함께 읽어 주며
   ③  실시간 출동 위치 ·  1599-4984 출동 접수 버튼을 바로 띄운다. */
/* ── v494 — 차량 부품·고장 증상·원인·수리·경고등 질문은 '긴급출동' 멘트로 가로채지 않고
   레키 정비 진단(증상·원인·주행 가능 여부·주의사항)으로 답한다.
   ("대형차팬클러치고장?"에 무조건 "비상등 켜고 갓길로"만 나오던 문제) ── */
var RK_PART_RE = /(팬\s*클러치|클러치|크라치|브레이크|라이닝|브레이크\s*패드|미션|변속기|터보|인터쿨러|인젝터|고압\s*펌프|디젤\s*파티클|DPF|SCR|요소수|알터네이터|제네레이터|제네레다|세루모타|스타트\s*모터|스타터|냉각수|라디에이터|라지에타|워터펌프|써모스탯|과열|오버히트|엔진\s*오일|미션\s*오일|누유|오일\s*쿨러|프로펠러|프로펠라|샤프트|디퍼렌셜|리타더|인타더|PTO|파워\s*오무|오무\s*기어|타이로드|킹핀|판스프링|쇼바|허브|베어링|챔버|릴레이\s*밸브|유압\s*(펌프|호스|실린더)|솔레노이드|센서|ECU|배선|퓨즈|와이퍼|파워\s*스티어링|핸들\s*(유격|떨림)|소음|덜컹|진동|경고등|고장\s*코드|출력\s*저하|매연|검은\s*연기|흰\s*연기|가스켓|피스톤|에어컨|에어콘|에어\s*컨|냉매|컴프레서|에어\s*콤프|콤프레샤|블로워|송풍|히터|에어\s*탱크|에어\s*호스|에어\s*드라이어|에어\s*브레이크)/i;
var RK_DIAG_RE = /(고장|증상|원인|왜|어떻게|이상|소리|소음|진동|떨|심해|심한|경고등|과열|누유|수리|교체|정비|점검|괜찮|괜찬|위험|타도|가도|운행|주행|맞나|맞아|인가|일까|나요|가요|되나|될까|밀려|밀림|약해|쏠|흔들|튄|튀|안\s*들|\?|？)/;
/* 부품·증상을 말하며 원인·진단을 묻는 말인가 (긴급 견인 요청·사고 현장은 제외) */
function rkPartTopic(text) {
  var s = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
  if (!s || s.length > 60) return false;
  if (!RK_PART_RE.test(s) || !RK_DIAG_RE.test(s)) return false;
  /* 렉카·견인·출동을 직접 부르는 말은 응급출동 흐름 그대로 둔다 */
  if (/(렉카|레카|견인|구난|출동|긴급|구조)/.test(s)
      && /(불러|불러줘|불러주세요|불러라|와\s*줘|와\s*주세요|와라|보내|보내줘|연결|출동해|시켜|당겨|끌어|구해|살려|좀\s*와|해\s*줘|해\s*주세요|줘|달라)/.test(s)) return false;
  if (/(사고|추돌|충돌|전복|전도|침수|화재|들이받)/.test(s)) return false;
  if (/(멈췄|멈춰\s*있|안\s*움직|못\s*움직|시동이?\s*안|시동이?\s*걸리지|방전|밧데리|배터리\s*나갔|잠겨|잠김|퍼졌|기름\s*떨어|연료\s*떨어)/.test(s)) return false;
  return true;
}
/* 레키 정비 진단으로 넘길 질문인가 — 부품 가격·공임·견적은 기존 부품가격 안내로 둔다 */
function rkPartQ(text) {
  if (!rkPartTopic(text)) return false;
  var s = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
  if (/부품\s*가격|부품\s*값|부품\s*비|교체\s*비|수리\s*비|공임|견적|가격|얼마|비용|금액/.test(s)) return false;
  return true;
}
/* 부품·증상 질문을 레키 정비 진단으로 넘겨 실제 답(증상·원인·주행 가능 여부·주의)을 받는다 */
function rkDiagRun(text) {
  var q = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
  var foot = '\n\n 그래도 시동이 안 걸리거나 운행이 어려우면 1599-4984(렉카연대 24시)로 바로 출동 접수해 주세요.';
  var bub = null;
  try { bub = addBub('ai', ' 말씀하신 부품·증상을 기준으로 원인과 지금 운행해도 되는지 진단하고 있어요. 잠시만 기다려 주세요.'); } catch (e0) {}
  function done(ans) {
    var body = String(ans || '').trim();
    if (!body) body = '차종(톤수)·연식과 어떤 증상이 언제부터 났는지 알려 주시면 원인과 운행 가능 여부를 더 정확하게 진단해 드릴게요. 지금 증상이 심하면 운행을 멈추고 1599-4984로 상담해 주세요.';
    var tail = /1599[-\s]?4984/.test(body) ? '' : foot;   /* 답에 이미 출동 번호가 있으면 중복해서 붙이지 않는다 */
    try { if (bub && bub.parentNode) setBubText(bub, body + tail); else addBub('ai', body + tail); } catch (e1) { try { addBub('ai', body + tail); } catch (e2) {} }
    try { say(body); } catch (e3) {}
  }
  try {
    var ctl = (window.AbortController) ? new AbortController() : null;
    var tm = setTimeout(function () { try { if (ctl) ctl.abort(); } catch (eA) {} }, 12000);
    fetch(RK_AI_URL + '/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ appMode: (window.rkEffMode ? rkEffMode(q) : 'daily'), query: q + ' — 증상, 가장 흔한 원인, 지금 운행 가능 여부, 주의사항을 실용적으로 알려 주세요.' }),
      signal: ctl ? ctl.signal : undefined
    }).then(function (r) { return r.json(); }).then(function (aj) {
      clearTimeout(tm);
      done(aj && !aj.fallback ? aj.reply : '');
    }).catch(function () { try { clearTimeout(tm); } catch (eT) {} done(''); });
  } catch (eF) { done(''); }
}

function rkEmergCmd(text) {
  var t = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
  if (!t || t.length > 40) return false;
  /* v494 — 부품·증상·원인 진단 질문은 긴급 접수가 아니다 (레키 진단으로 넘긴다) */
  try { if (rkPartTopic(t)) return false; } catch (ePq) {}
  /* 요금·서류·사용법·전화번호 문의는 긴급 접수가 아니다 (v159: 삼성화재 '화재' 오인식 차단) */
  if (/요금|비용|얼마|견적|계산|할증|요금표|규정|기준|보험|청구|서류|발급|등록증|사용법|방법|어떻게|왜|차이|뜻|전화|번호|연락처|몇\s*번|고객센터|콜센터/.test(t)) return false;
  try { if (typeof contactIn === 'function' && contactIn(t)) return false; } catch (eCtc) {}
  var tSafe = t.replace(/(삼성|한화|메리츠|흥국|롯데|현대|DB|KB|MG|농협)\s*화재/gi, '');
  var crash = /(사고|추돌|충돌|접촉|전복|전도|빠졌|빠짐|침수|화재|들이받)/.test(tSafe);
  var broken = /(고장|멈췄|멈춰\s*있|안\s*움직|못\s*움직|시동이?\s*안|시동이?\s*걸리지|방전|밧데리|배터리\s*나갔|펑크|타이어\s*(터|빠|찢)|잠겨|잠김|기름\s*떨어|연료\s*떨어|오일\s*떨어)/.test(t);
  var call = /(렉카|견인|구난|출동|긴급|구조|토우|레카|렉카연대)/.test(t)
    && /(불러|불러줘|불러주세요|불러라|와줘|와\s*주세요|와라|보내|보내줘|연결|출발|출동해|시켜|당겨|끌어|구해|살려|좀\s*와)/.test(t);
  var mycar = /(내\s*차|내차|내\s*카|내카|차가\s|차\s*좀)/.test(t)
    && /(불러|불러줘|출동|와줘|보내|구해|살려|도와)/.test(t);
  if (!(crash || broken || call || mycar)) return false;
  rkEmergRun(t);
  return true;
}
function rkEmergRun(text) {
  var c = {};
  try { c = custLoad() || {}; } catch (eC) {}
  var car = String(c.car || '').trim();
  var model = String(c.model || '').trim();
  var crash = /(사고|추돌|충돌|접촉|전복|전도|빠졌|빠짐|침수|화재|들이받)/.test(text);
  var safe = crash
    ? '먼저 비상등을 켜시고, 안전삼각대를 세운 뒤 가드레일 밖 안전한 곳으로 대피하세요. 다치셨으면 119에 먼저 신고해 주세요.'
    : '먼저 비상등을 켜시고 갓길처럼 안전한 곳으로 차를 옮겨 주세요.';
  var carLine = car ? ('등록하신 ' + car + (model ? ' ' + model : '') + ' 차량 기준으로 ') : '';
  var ask = (car || model)
    ? (carLine + '지금 위치를 확인해서 바로 출동 연결해 드릴까요?')
    : '차량번호와 지금 계신 곳을 알려 주시면 바로 출동 접수해 드리겠습니다.';
  var bub = null;
  try { bub = addBub('ai', ' ' + safe + ' ' + ask); } catch (e1) {}
  if (bub) {
    try {
      var row = bub.querySelector('.bub-acts');
      if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
      var b1 = document.createElement('button');
      b1.type = 'button'; b1.className = 'bub-act'; b1.textContent = ' 실시간 출동 위치';
      b1.onclick = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); openLocTrack(false, 'cust'); };
      row.appendChild(b1);
      var a1 = document.createElement('a');
      a1.className = 'bub-act'; a1.href = 'tel:15994984'; a1.textContent = ' 1599-4984 출동 접수';
      row.appendChild(a1);
      var b2 = document.createElement('button');
      b2.type = 'button'; b2.className = 'bub-act'; b2.textContent = (car || model) ? ' 내 차 정보 수정' : ' 내 차 등록';
      b2.onclick = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); try { openCustReg(); } catch (eO) {} };
      row.appendChild(b2);
    } catch (e2) {}
  }
  /* 이런 말은 '음성으로 실행'이 꺼져 있어도 이번 한 번은 반드시 목소리로 안내한다 */
  try { speak(safe + ' ' + ask); } catch (e3) {}
  try { if (window.__rkStat) window.__rkStat('emerg', '출동'); } catch (e4) {}
  return true;
}

  /* v79 — "8195 렉카 불러줘"처럼 등록된 법인·물류 차량 번호(뒷 4자리)를 말하면
     그 차로 바로 출동 요청 화면을 연다. (등록된 차가 없으면 아래 긴급 안내로 넘어간다) */
  try { if (rkFleetVoiceAsk(text)) { awaiting = ''; return; } } catch (eFl79) {}
  /* v78 — "사고 났어요"·"고장 났어요"·"차 멈췄어요"·"내 차 렉카 불러줘"는
     안전 확보를 목소리로 안내하고 바로 출동 접수(전화·실시간 위치)로 이어 준다. */
  try { if (rkEmergCmd(text)) { awaiting = ''; return; } } catch (eEmg78) {}
  /* v494 — 차량 부품·고장 증상·원인·수리·경고등 질문은 긴급출동 멘트나 톤수·폐차 안내로
     새지 않게 여기서 레키 정비 진단(증상·원인·주행 가능 여부·주의)으로 바로 넘긴다 */
  try {
    if (rkPartQ(text)) {
      awaiting = '';
      rkDiagRun(text);
      return;
    }
  } catch (eDq494) {}
  /* v78 — "출동기사 위치"·"기사님 어디쯤 오셨어요"·"실시간 위치"·"고객님 위치"는
     실시간 출동 위치 창을 열고 거리·도착 예정 시간을 목소리로도 알려 준다. */
  try { if (rkLocSayCmd(text)) { awaiting = ''; return; } } catch (eLoc78) {}
  try {
    var rkNav = rkNavCmdOf(text);
    if (!rkNav) {
      try { if (window._lastAsk && (Date.now() - window._lastAsk.at) < 4000) rkNav = rkNavCmdOf(window._lastAsk.text); } catch (eL0) {}
    }
    if (rkNav) { awaiting = ''; rkCmdRun(rkNav); return; }
  } catch (eNav) {}
  /* v66(#28464 · #28488 · #28493 · #28498 · #28507) — “음악 꺼” · “소리 키워” · “조금 더”처럼
     배경음악 볼륨을 말로 조절한다(띄어쓰기 무관). 다른 명령·검색으로 새어 나가지 않게 가장 먼저 가로챈다. */
  /* v70(#29681 · #29696) — 카메라 밖에서도 "타임마크/타임마커 실행·동작·시작·켜·적용·표시" /
     "꺼져·꺼·취소·해제·중지·정지·없애"로 촬영 타임마크를 켜고 끈다. 타임마크 말이면 다른 명령
     (카메라 닫기·웹 검색)으로 새지 않게 여기서 끝낸다 — "타임마크 꺼줘"에 카메라가 닫히던 버그(#29681). */
  try {
    var wmTxt = String(text || '').replace(/\s+/g, '');
    var wmCmd = (wmTxt.length <= 24 ? rkWmCmd(text) : '');
    if (!wmCmd) {
      try {
        if (window._lastAsk && (Date.now() - window._lastAsk.at) < 5000) {
          var wmLast = String(window._lastAsk.text || '').replace(/\s+/g, '');
          if (wmLast.length <= 24) wmCmd = rkWmCmd(window._lastAsk.text);
        }
      } catch (eL) {}
    }
    if (wmCmd === 'wm-off') {
      awaiting = '';
      wmSetOn(false);
      addBub('ai', ' 촬영 타임마크를 껐어요.\n이제 카메라로 찍는 사진·영상에 시각·위치가 새겨지지 않아요.');
      say('촬영 타임마크를 껐습니다.');
      return;
    }
    if (wmCmd === 'wm-on') {
      awaiting = '';
      wmSetOn(true);
      addBub('ai', ' 촬영 타임마크를 켰어요.\n찍는 사진·영상 왼쪽 아래에 날짜·시각·위치·날씨가 새겨져요.');
      say('촬영 타임마크를 켰습니다.');
      return;
    }
    /* 'wm-keep' — 타임마크 말은 했지만 켜기/끄기를 못 알아들었을 때: 아무것도 바꾸지 않고,
       카메라는 닫지 않는다(아래 카메라 닫기 판별이 rkWmSay 로 막는다). 물어본 질문은 그대로 답한다. */
  } catch (eWm) {}
  /* v519 — "나중에 얘기하자"·"나중에 봐"·"대화 종료"·"대화 그만"·"그만" — 말로 하던 대화를 바로 끝내고
     '대기 · 터치해서 실행' 상태로 돌아간다(짧은 마무리 인사만 남긴다). */
  try {
    var liveTalk = !!(rkHfOn || (typeof rkRtActive !== 'undefined' && rkRtActive) || rkHfSpeaking || rkHfAutoSpeak
      || document.querySelector('.orb.listening, .orb.speaking, .orb.connecting'));   /* v519 — 지금 듣거나 말하는 중인지 */
    if (rkTalkEndCmd(text) || (liveTalk && rkHfOffCmd(text))) {
      awaiting = '';
      rkTalkHangUp();
      return;
    }
  } catch (eTalkEnd) {}
  /* v70(#29734 · #29751) — "계속 듣기"·"계속 듣기 실행"·"음성으로 실행"·"핸즈프리 켜"로
     핸즈프리 모드를 켠다(끄기는 rkHfOffCmd 가 따로 한다). 이미 켜져 있으면 안내만. */
  try {
    var hfOn = rkHfOnCmd(text);
    if (!hfOn) {
      try {
        if (window._lastAsk && (Date.now() - window._lastAsk.at) < 5000) hfOn = rkHfOnCmd(window._lastAsk.text);
      } catch (eL2) {}
    }
    if (hfOn) {
      awaiting = '';
      if (rkHfOn) {
        setToast(' 음성으로 실행이 이미 켜져 있어요 — 말씀하시면 계속 듣습니다.');
        return;
      }
      if (!rkHfSpeech()) {
        setToast('이 화면은 음성 인식을 지원하지 않아 음성으로 실행을 켤 수 없어요. 글로 적어 주세요.');
        return;
      }
      rkHfSet(true);
      setToast(' 음성으로 실행을 켰어요 — 위 초록 버튼을 누르지 않아도 말씀하시면 됩니다. “그만”이라고 하면 꺼져요.');
      try { rkHfGreetThenListen(); } catch (eHf8) { try { rkHfListen(); } catch (eHf8b) {} }
      try { rkHfAfterAsk(); } catch (eHf9) {}
      return;
    }
  } catch (eHf) {}
  /* v71(#30194 · #30206) — 내 차 등록 | 출동 업체 등록 창이 열려 있을 때 "카메라 촬영"·"갤러리에서 찾기"·
     "차량 사진 추가"·"수동 입력"은 그 창의 사진·입력칸으로 바로 연결한다. */
  try { if (rkRegSheetCmd(text)) { awaiting = ''; return; } } catch (eReg) {}
  /* v71(#30281) — "피드백"·"개선할 부분"·"의견 보내기"는 개선·피드백 창을 연다 */
  try { if (rkFbCmd(text)) { awaiting = ''; return; } } catch (eFb) {}
  /* v69(#29407 · #29420) — "네이버 창 열어줘"·"유튜브 틀어"·"네이버에서 ○○ 검색해줘" */
  /* v70(#29955 · #29967) — "010-1234-5678에게 문자 창 열어줘"·"김철수 메시지창 열어줘".
     번호가 있으면 그 번호로 문자 창, 이름만 있으면 번호를 여쭙고 1회 이어 듣는다. */
  try {
    if (rkSmsWaitUntil && Date.now() < rkSmsWaitUntil) {
      var rkSmsNum = rkCamPhoneIn(String(text || '')) || rkPhoneLoose(String(text || ''));
      if (rkSmsNum) {
        /* v77 — "별도로 010-…" · "다른 번호 010-…"는 기다리던 이름에 덮어쓰지 않고 그 번호로만 연결한다 */
        if (/(별도|따로|다른\s*번호|새\s*번호|다른\s*전화|다른\s*폰)/.test(String(text || ''))) {
          rkSmsWaitUntil = 0; rkSmsWaitName = ''; awaiting = '';
          if (/문자|메시지|sms/i.test(String(text || ''))) rkSmsOpenTo(rkSmsNum);
          else rkTelOpenTo(rkSmsNum);
          return;
        }
        var rkWnName = rkSmsWaitName, rkWnWant = rkSmsWaitWant;
        rkSmsWaitUntil = 0; rkSmsWaitName = ''; awaiting = '';
        if (rkWnName) rkMyContactSave(rkWnName, rkSmsNum);   /* v70(#30004) 말한 번호를 내 폰에 저장 */
        if (rkWnWant === 'save') {
          var sTxt = String(rkSmsNum || '').replace(/\D/g, '').replace(/(\d{3})(\d{3,4})(\d{4})/, '$1-$2-$3');
          addBub('ai', ' ‘' + rkWnName + '’ 님 번호 ' + sTxt + ' 를 저장했어요. 이제 “' + rkWnName + ' 전화걸어”라고 말하면 바로 연결합니다.');
          say(rkWnName + ' 님 번호를 저장했습니다.');
          return;
        }
        if (rkWnWant === 'tel') rkTelOpenTo(rkSmsNum); else rkSmsOpenTo(rkSmsNum);
        return;
      }
    }
    /* v70 — "상황실 연락처"는 장소 조회로 새지 않고 상황실 번호로 바로 */
    if (/상황실/.test(String(text || '')) && /연락처|번호|전화|연결/.test(String(text || ''))
        && !/사진|전송|보내|찍/.test(String(text || ''))) {
      awaiting = '';
      var rkSpBub = addBub('ai', ' 상황실 010-4949-1079 입니다. 지금 바로 출동이 필요하시면 아래 번호를 눌러 주세요.'
        + '\n대표 1599-4984 · 전문상담 010-8753-4982');
      if (rkSpBub) {
        var rkSpRow = rkSpBub.querySelector('.bub-acts');
        if (!rkSpRow) { rkSpRow = document.createElement('div'); rkSpRow.className = 'bub-acts'; rkSpBub.appendChild(rkSpRow); }
        var rkSpA = document.createElement('a');
        rkSpA.className = 'bub-act';
        rkSpA.href = 'tel:01049491079';
        rkSpA.textContent = ' 상황실 010-4949-1079';
        rkSpRow.appendChild(rkSpA);
      }
      say('상황실 번호는 010-4949-1079 입니다.');
      /* v536(#66058) — '상황실 전화해줘'처럼 걸어 달라는 말이면 바로 dial */
      if (/(전화|걸어|걸|연결|통화|콜)/.test(String(text || ''))) {
        try { rkTelOpenTo('01049491079'); } catch (eSp) {}
      }
      return;
    }
    /* v80 — 방금 안내한 인물이 있으면 이름 없이 '전화해줘'·'문자 보내줘'도 그 사람에게 */
    try {
      var rkWho = String(text || '').replace(/\s+/g, '');
      if (/^(?:전화|전화해|전화해줘|전화걸어|전화걸어줘|걸어|걸어줘|문자|문자해|문자해줘|문자보내|문자보내줘|보내줘|메시지|메시지보내|연락해|연락해줘|통화|통화해|통화해줘|콜)$/.test(rkWho)) {
        var rkCpP = rkCtxGetPerson();
        if (rkCpP && rkCpP.phone) {
          awaiting = '';
          rkMyContactShow(rkCpP.name, rkCpP.phone, /문자|메시지/.test(rkWho), !/문자|메시지/.test(rkWho));
          return;
        }
      }
    } catch (eWho) {}
    /* v75 — 대상 없는 "메세지 보내줘" · "문자창 열어줘" → 문자 앱(견적이 있으면 요약 포함) */
    if (rkSmsBlankCmd(String(text || ''))) { awaiting = ''; rkSmsBlankRun(); return; }
    /* v75·v161 — "연락처 불러오기" · "연락처 못 찾겠어" · "vcf" → 내 폰 연락처 파일 고르기 + 음성 안내 */
    if (/(연락처|주소록|전화번호부)/.test(String(text || ''))
        && /(불러|가져|올려|옮겨|넣어|추가|import|vcf|못\s*찾|어디|내보내|파일)/i.test(String(text || ''))
        && !/저장했|이미\s*저장/.test(String(text || ''))) {
      awaiting = '';
      rkVcfIntro();
      return;
    }
    /* v70(#30004 · #30014) — 내 폰에 저장한 단축 연락처 조회·저장이 먼저 */
    var rkMy = rkMyContactCmd(String(text || ''));
    if (rkMy) {
      awaiting = '';
      if (rkMy.kind === 'ask_save') {
        rkSmsWaitName = rkMy.name;
        rkSmsWaitWant = 'save';
        rkSmsWaitUntil = Date.now() + 90000;
        addBub('ai', ' ‘' + rkMy.name + '’ 님 연락처를 저장할게요.\n전화번호를 말씀하시거나 입력해 주세요! (예: 010-1234-5678)');
        say(rkMy.name + ' 님 전화번호를 말씀해 주세요.');
        return;
      }
      if (rkMy.kind === 'save') {
        var okSave = rkMyContactSave(rkMy.name, rkMy.num);
        var numTxt = String(rkMy.num).replace(/\D/g, '').replace(/(\d{3})(\d{3,4})(\d{4})/, '$1-$2-$3');
        addBub('ai', okSave
          ? (' ‘' + rkMy.name + '’ 님 번호 ' + numTxt + ' 를 이 폰에 저장했어요.\n이제 “' + rkMy.name + ' 연락처”·“' + rkMy.name + '한테 전화”라고 말하면 바로 연결합니다.')
          : (' 번호를 저장하지 못했어요. 이름과 번호를 다시 말씀해 주세요. (예: “' + rkMy.name + ' 010-1234-5678 연락처 저장”)'));
        say(okSave ? (rkMy.name + ' 님 번호를 저장했습니다.') : '번호를 저장하지 못했습니다.');
        return;
      }
      /* v75 — 저장된 이름과 정확히 같지 않아도('영희' ↔ '이영희' · '철수' ↔ '김철수')
         부분 일치로 찾는다. 한 사람이면 바로 연결, 여럿이면 후보 버튼. */
      var rkLook = rkMyContactFind(rkMy.name);
      var rkExact = [];
      for (var rkLi = 0; rkLi < rkLook.length; rkLi++) { if (rkLook[rkLi].rank === 2) rkExact.push(rkLook[rkLi]); }
      if (rkExact.length) {
        rkMyContactShow(rkExact[0].name, rkExact[0].num, rkMy.want === 'sms', rkMy.want === 'tel');
        return;
      }
      if (rkLook.length) {
        rkMyContactPick(rkMy.name, rkLook, rkMy.want === 'sms' ? 'sms' : 'tel');
        return;
      }
      if (rkMy.saved) { rkMyContactShow(rkMy.name, rkMy.saved, rkMy.want === 'sms', rkMy.want === 'tel'); return; }
      rkMyContactAsk(rkMy.name, rkMy.want || 'sms');
      return;
    }
    /* v75 — 이름만 말해도(동사 없이) 저장된 연락처면 전화·문자 버튼 */
    var rkNmOnly = rkMyNameOnly(String(text || ''));
    if (rkNmOnly) {
      var rkHits = rkMyContactFind(rkNmOnly);
      if (rkHits.length) { awaiting = ''; rkMyContactPick(rkNmOnly, rkHits, 'tel'); return; }
      if (/(?:이|님|씨|맘|형|누나|오빠|언니|동생|엄마|아빠|아들|딸)$/.test(rkNmOnly)) {
        awaiting = ''; rkMyContactAsk(rkNmOnly, 'tel'); return;
      }
    }
    var rkTelNum = rkTelNumberIn(String(text || ''));
    if (rkTelNum) { awaiting = ''; rkTelOpenTo(rkTelNum); return; }
    var rkSms = rkSmsCmd(String(text || ''));
    if (rkSms) {
      awaiting = '';
      if (rkSms.kind === 'num') { rkSmsWaitUntil = 0; rkSmsOpenTo(rkSms.num); return; }
      if (rkSms.kind === 'name') {
        rkSmsWaitUntil = 0;
        var rkSavedNum = rkMyContactGet(rkSms.name);
        if (rkSavedNum) { rkSmsOpenTo(rkSavedNum); return; }
        rkSmsAskName(rkSms.name); return;
      }
      rkSmsWaitUntil = 0; rkSmsOpenTo(''); return;
    }
  } catch (eSms) {}
  try { if (rkSiteOpenCmd(text)) { awaiting = ''; return; } } catch (e) {}
  /* v70(#29899 · #29904 · #29907 · #29925 · #29938) — "토스 열어줘"·"카톡 켜줘"·"연락처 열어줘"처럼
     앱 이름 + 열어/켜/실행/화면이면 그 앱을 바로 연다(내부 기능 문장은 건드리지 않는다) */
  try { if (rkAppOpenCmd(text)) { awaiting = ''; return; } } catch (eApp) {}
  /* v71(#30454 · #30466) — "영상 켜" · "TV 보여줘"는 채팅·모달 중에도 영상을 다시 띄운다 */
  /* v496 — 동영상(엔진) 소리 말로 조절을 화면 켜기·접기보다 먼저 본다(“영상 소리 끄줘”가 영상을 접지 않게) */
  try { if (rkTvSoundCmd(text)) { awaiting = ''; return; } } catch (eTvSnd) {}
  try {
    var rkTvSay = String(text || '').replace(/\s+/g, ' ');
    var rkTvSnd = /(소리|볼륨|음량|음소거|음악|엔진|브금|배경음)/.test(rkTvSay);
    if (!rkTvSnd && /(영상|티비|tv|비디오)/i.test(rkTvSay) && /켜|보여|틀어|띄워|다시/.test(rkTvSay) && !/크게|줌|확대|끄|꺼|숨겨/.test(rkTvSay)) {
      awaiting = '';
      rkTvForceShow = true;
      rkStageSync();
      addBub('ai', ' 영상을 다시 띄웠어요. 대화를 마치고 처음으로 돌아가면 원래 화면으로 돌아갑니다.');
      say('영상을 다시 띄웠습니다.');
      return;
    }
    if (!rkTvSnd && /(영상|티비|tv|비디오)/i.test(rkTvSay) && /꺼|꺼줘|숨겨|가려|없애/.test(rkTvSay)) {
      awaiting = '';
      rkTvForceShow = false;
      rkStageSync();
      addBub('ai', ' 영상을 접었어요. “영상 켜”라고 하면 다시 보여 드립니다.');
      say('영상을 접었습니다.');
      return;
    }
  } catch (eTvSay) {}
  /* v589 — 폼(동의서·계산서·무료입점·사업자) 말로 조작 · “이 화면 읽어줘” 요약 · CCTV/TV 확대·축소 */
  try { if (typeof rkV589Cmd === 'function' && rkV589Cmd(text)) { awaiting = ''; return; } } catch (e589) {}
  try { if (rkTvZoomCmd(text)) { awaiting = ''; return; } } catch (e) {}
  try { if (rkTvMusicCmd(text)) { awaiting = ''; return; } } catch (e) {}
  /* '몇 톤 차량인가요?' 팝업에서 고른 구간 — 이번 답변 한 번만 쓴다 */
  var forcedSec = rkTonSec;
  rkTonSec = 0;

  /* v51(#25501 · #25523) — '닫아 줘' | '창 닫아 줘' | '이전 단계' | '뒤로' | '처음으로'는
     일반 웹검색(네이버 | 구글 안내)으로 보내지 않고 열린 창을 닫거나 한 화면 뒤로 간다.
     (고객이 쓴 그대로 | 기억한 차종이 붙기 전 문장 둘 다 본다) */
  /* v55(#26163 · #26175) — '정정하기 | 싹 지우기 | 이전 단계'는 화면 이동보다 먼저 */
  try {
    if (rkVoiceCmdRun(text)
        || (window._lastAsk && (Date.now() - window._lastAsk.at) < 5000 && rkVoiceCmdRun(window._lastAsk.text))) {
      awaiting = ''; return;
    }
  } catch (e) {}
  /* v497 —  “대신 접수” | “대리 접수” | “타지역 출동” | “부모님 차 고장” | “지인 차 고장” |
     “거래처 차 고장” → 타지역 대리 출동 접수 창을 바로 연다 */
  try {
    if (typeof rkPxCmd === 'function') {
      var rkPxTxt = String(text || '');
      if (rkPxCmd(rkPxTxt) || (window._lastAsk && (Date.now() - window._lastAsk.at) < 5000 && rkPxCmd(window._lastAsk.text))) {
        awaiting = '';
        return;
      }
    }
  } catch (ePx) {}
  /* v63(#27851 · #27854 · #27875 · #27887 · #27899) — "카메라 열어줘" | "사진 찍어줘" |
     "동영상 찍어줘" | "카메라"처럼 카메라·촬영을 말하면 현장 카메라 창을 바로 연다.
     ("카메라 단속"·"블랙박스 카메라"처럼 다른 뜻으로 쓰인 말은 건드리지 않는다) */
  try {
    var rkCamTxt = String(text || '');
    var rkCamCmd = rkCamIntent(rkCamTxt);
    if (!rkCamCmd && window._lastAsk && (Date.now() - window._lastAsk.at) < 5000) {
      rkCamCmd = rkCamIntent(window._lastAsk.text);
    }
    /* 창이 열려 있는 동안의 "카메라 꺼" | "닫아" | "취소" — v70(#29681) 타임마크 말이면 절대 닫지 않는다 */
    if (!rkCamCmd && rkCamIsOpen() && !rkWmSay(rkCamTxt)
        && /(카메라|캠|촬영|영상)/.test(rkCamTxt)
        && /(꺼|끄|닫|그만|취소|종료)/.test(rkCamTxt)) {
      awaiting = '';
      rkCamClose();
      setToast(' 현장 카메라를 닫았어요.');
      return;
    }
    if (rkCamCmd) { awaiting = ''; rkCamOpen(rkCamCmd); return; }
  } catch (e) {}

  var rkCmd = rkCmdOf(text);
  if (!rkCmd) {
    try { if (window._lastAsk && (Date.now() - window._lastAsk.at) < 4000) rkCmd = rkCmdOf(window._lastAsk.text); } catch (e) {}
  }
  if (rkCmd) {
    awaiting = '';
    /* v519 — 말로 대화하던 중의 "그만"·"종료"는 창 닫기가 아니라 대화 종료로 처리한다 */
    try {
      var _liveTalk = !!(rkHfOn || (typeof rkRtActive !== 'undefined' && rkRtActive) || rkHfSpeaking || rkHfAutoSpeak);
      if (rkCmd === 'close' && _liveTalk && rkHfOffCmd(text)) { rkTalkHangUp(); return; }
    } catch (eTalkEnd1) {}
    rkCmdRun(rkCmd); return;
  }

  /* v59(#26930 · #26942 · #26954 · #26957) — '다시 말할게' | '아 다시' | '틀렸음' | '잘못 말했어' |
     '정정'(단독) | '처음부터'는 입력 | 인식 버퍼를 비우고 듣기를 처음부터 다시 시작한다. */
  var rkRstTxt = text;
  try {
    if (window._lastAsk && (Date.now() - window._lastAsk.at) < 5000) rkRstTxt = window._lastAsk.text;
  } catch (e) {}
  if (rkRestartAsk(text) || rkRestartAsk(rkRstTxt)) { rkRestartListening(); return; }

  /* v51(#25561) — 추천을 되물었으면 다음 한 마디(업종 | 장소)를 받아 그 키워드로 추천한다 */
  if (awaiting === 'reco') {
    var rkRecKw = searchKeyword(String(text || '')) || String(text || '').replace(/\s+/g, ' ').trim();
    if (rkRecKw && rkRecKw.length <= 24 && !/견인|구난|요금|비용|얼마|출동|렉카/.test(String(text || ''))) {
      awaiting = '';
      replyRecommend(rkRecKw);
      return;
    }
    awaiting = '';
  }

  /* 타이어 매장 — 승용·소형 | 중·대형 중 무엇인지 기다리는 중 */
  if (awaiting === 'tire') {
    if (/중\s*대형|대형|화물|트럭|버스|5톤|덤프|탑차|윙바디/.test(low)) { awaiting = ''; tirePick('big'); return; }
    if (/승용|소형|경차|suv|세단|1톤|포터|봉고|승합/.test(low)) { awaiting = ''; tirePick('small'); return; }
  }

  /* v49(#25029) — 내비 폴백 확인창이 떠 있으면 '네 | 응 | 확인' 한 마디로 바로 연결 */
  if (naviAskPending) {
    if (rkIsYes(low)) { awaiting = ''; naviAskYes(); return; }
    if (rkIsNo(low)) { awaiting = ''; closeNaviAsk(); addBub('ai', '알겠습니다. 필요한 내비 앱을 직접 눌러 주세요.'); return; }
  }

  /* v50(#25286) — ' … 길 안내 해 드릴까요?' [예 | 아니오] 창이 떠 있으면 한 마디로 답한다 */
  if (placeAskPending) {
    if (rkIsYes(low)) { awaiting = ''; placeAskYes(); return; }
    if (rkIsNo(low)) { awaiting = ''; placeAskNo(); return; }
  }

  /* v75 — 직전 견적 맥락(조건·목적지 정정·표/문자)은 '열까요?' 대기 창보다 먼저 본다
     ('발안이 아니고 평택IC까지야'가 '닫기·아니오'로 새지 않게) */
  try {
    var rkQs0 = rkQuoteSendCmd(text);
    if (rkQs0) { awaiting = ''; rkPendingOpen = ''; try { closeQuoteOpenAsk(); } catch (eCQ) {} rkQuoteSendRun(rkQs0); return; }
    /* v79 — '짐 3톤 시흥까지'·'시흥까지 견인'은 내비가 아니라 직전 견적에 적재를 더해 계산 */
    var rkLD0 = rkQuoteLoadDestCmd(text);
    if (rkLD0) { awaiting = ''; rkPendingOpen = ''; try { closeQuoteOpenAsk(); } catch (eLDc) {} rkQuoteLoadDestRun(rkLD0); return; }
    var rkQn0 = rkNewQuoteCmd(text);
    if (rkQn0) {
      awaiting = ''; rkPendingOpen = '';
      try { closeQuoteOpenAsk(); } catch (eCQ2) {}
      try { naviDistanceRun(rkQn0.dd, {fee: true, sec: rkQn0.sec, crane: /구난|크레인|전복|전도|침수|윈치/.test(rkQn0.low), risk: riskNotesFor(rkQn0.low), low: rkQn0.low}); }
      catch (eNQ) { addBub('ai', '새 견적을 계산하지 못했어요. 잠시 뒤 다시 말씀해 주세요.'); }
      return;
    }
    var rkQd0 = rkQuoteDestCmd(text);
    if (rkQd0) { awaiting = ''; rkPendingOpen = ''; try { closeQuoteOpenAsk(); } catch (eCQ2b) {} rkQuoteDestRun(rkQd0); return; }
    var rkQc0 = rkQuoteCondCmd(text);
    if (rkQc0) { awaiting = ''; rkPendingOpen = ''; try { closeQuoteOpenAsk(); } catch (eCQ3) {} rkQuoteCondRun(rkQc0); return; }
  } catch (eQ0) {}

  /* v53(#25801) — '표준요금계산서로 열까요, 요금표 이미지로 열까요?' 창이 떠 있으면
     '계산서' | '이미지' 한 마디로 바로 열고, '닫아' | '아니'면 닫는다 */
  if (quoteOpenPending) {
    var rkQo = String(low || '').replace(/\s+/g, ' ').trim();
    if (/^(?:닫|그만|취소|됐|괜찮|나중|아니오|아뇨|그냥)/.test(rkQo) && rkQo.length <= 12) {
      closeQuoteOpenAsk(); awaiting = '';
      addBub('ai', '알겠습니다. 필요하실 때 말씀해 주세요.');
      return;
    }
    if (/계산서|계산표/.test(rkQo)) { awaiting = ''; quoteOpenPick('calc'); return; }
    if (/이미지|그림|사진|png|요금표/.test(rkQo)) { awaiting = ''; quoteOpenPick('image'); return; }
    closeQuoteOpenAsk();
  }

  /* v75 — '다시 요금표' · '요금표 다시' · '다시 표준요금표'는 재시작이 아니라 요금표(이미지 | 계산기) */
  try {
    if (/(?:다시|또|한\s*번\s*더)\s*(?:표준\s*)?요금표|요금표\s*(?:다시|또|한\s*번\s*더|보여|열어|봐|볼래|확인)|표준\s*요금표\s*(?:다시|또|보여|열어|봐|확인)/.test(low)) {
      awaiting = ''; try { rkPendingOpen = ''; } catch (ePO) {}
      if (rkQuoteCtx || rkLastQuoteBub()) rkPanelRun('image'); else rkPanelRun('calc');
      return;
    }
  } catch (eFeeTable) {}

  /* '다시 알려줘' | '못 들었어' — 직전 답변을 그대로 다시 안내 (다른 분기보다 먼저) */
  if (isReplayAsk(low)) {
    awaiting = '';
    replayLastReply();
    return;
  }

  /* v48(#24647 · #24652 · #24662) — '표준요금계산서'처럼 창 이름만 말해 두고 물어본 것이 있으면
     '네 | 예 | 응 | 어 | 그래 | 좋아 | 맞아 | 확인 | 확인요 | 오케이 | ㅇ | ㅇㅇ' 같은 긍정 한 마디에 바로 연다.
     다른 질문이 오면 대기 상태를 풀고 새 질문으로 자연스럽게 넘긴다. */
  if (rkPendingOpen) {
    if (rkIsYes(low)) { awaiting = ''; rkPanelRun(rkPendingOpen); return; }
    if (rkIsNo(low)) { rkPendingOpen = ''; awaiting = ''; addBub('ai', '알겠습니다. 필요하실 때 다시 말씀해 주세요.'); return; }
    rkPendingOpen = '';
  }

  /* v75 — 원스톱: 차종·장비 + 목적지 + 견인요금 + 번호 + '표 보내줘'가 한 문장이면
     거리 → 요금 → 표 이미지 → 그 번호 문자까지 한 번에(전화 연결 갈래로 새지 않게 가장 먼저) */
  try {
    var rkOs1 = rkOneStopAsk(text);
    if (rkOs1) { awaiting = ''; rkOneStopRun(rkOs1); return; }
  } catch (eOs1) {}
  /* v75 — 직전 견적 맥락: 조건 추가 · 표/문자 · 목적지 정정 */
  try {
    var rkQs = rkQuoteSendCmd(text);
    if (rkQs) { awaiting = ''; rkQuoteSendRun(rkQs); return; }
    var rkQd = rkQuoteDestCmd(text);
    if (rkQd) { awaiting = ''; rkQuoteDestRun(rkQd); return; }
    var rkQc = rkQuoteCondCmd(text);
    if (rkQc) { awaiting = ''; rkQuoteCondRun(rkQc); return; }
  } catch (eQc) {}

  /* v48(#24776) — '저장해 줘 | 폰에 저장 | 보내 줘 | 카톡 · 팩스로 보내'는
     직전 견적이 있으면 요금 안내표 이미지로 바로 실행한다.
     (respond 로 넘어온 글에는 기억한 차종이 붙어 있을 수 있어, 고객이 쓴 그대로로 본다) */
  var rkRawAsk = String((window._lastAsk && window._lastAsk.text) || text || '').toLowerCase().replace(/\s+/g, ' ');
  /* v56(#26376) — 내 차 등록 · 출동 업체 등록 창이 열려 있을 때 '저장해 줘'는
     PNG 저장이 아니라 그 창의  저장 버튼을 실행한다 */
  var rkSaveAsk = /저장|보관/.test(rkRawAsk) && !/이미지|사진|png|그림|팩스|공유/.test(rkRawAsk)
    && rkRawAsk.replace(/[^가-힣]/g, '').length <= 14;
  if (rkSaveAsk && rkShown('customer-reg-sheet')) {
    awaiting = '';
    if (!custVal('cr-name') && !custVal('cr-tel') && !custVal('cr-car') && !custVal('cr-model')) {
      addBub('ai', '성함 · 연락처 · 차량번호 중 하나를 먼저 말씀하시거나 적어 주세요. 그다음  저장해 드릴게요.');
      say('성함이나 차량번호를 먼저 말씀해 주세요.');
      return;
    }
    custSave();
    addBub('ai', ' 내 차 정보를 저장했어요. 이 폰에만 보관되고, 다음부터는  이상 증상만 골라 바로 출동 요청하시면 됩니다.');
    say('내 차 정보를 저장했습니다.');
    return;
  }
  if (rkSaveAsk && rkShown('partner-reg-sheet')) {
    awaiting = '';
    if (!prtVal('name') && !prtVal('no') && !prtVal('tel') && !prtVal('truck')) {
      addBub('ai', '상호 · 사업자등록번호 · 연락처 · 구난형 차량 번호 중 하나를 먼저 적어 주세요. 그다음  저장해 드릴게요.');
      say('상호나 사업자등록번호를 먼저 적어 주세요.');
      return;
    }
    prtSave();
    addBub('ai', ' 업체 정보를 저장했어요. 표준요금계산서와 구난동의서에 바로 반영했습니다.');
    say('업체 정보를 저장했습니다.');
    return;
  }
  /* v48(#24788 · #24814) — '다른 사람한테 문자 보내 줘'는 받는 분 번호를 먼저 묻는다.
     (상황실 접수 · 내 위치 문자는 기존 길로) */
  if (/(다른\s*(사람|분|번호)|문자로\s*보내|문자\s*보내|문자\s*전송|문자로\s*전송)/.test(rkRawAsk)
      && !/상황실|위치|접수|차량/.test(rkRawAsk)) {
    var rkQb = rkLastQuoteBub();
    if (rkQb) {
      awaiting = '';
      addBub('ai', ' 받는 분 전화번호를 적어 주시면 그 번호로 요금 안내 문자를 바로 보내 드릴게요.\n아래 창에 번호를 적고  전송을 누르시면 됩니다.');
      say('받는 분 전화번호를 적어 주세요.') ;
      setTimeout(function () { try { openSmsTo(bubbleSpeechText(rkQb)); } catch (e) {} }, 60);
      return;
    }
  }
  /* v53(#25767 · #25772) — '표준요금계산서에 작성해 줘 | 표준 요금표에 작성해서 저장해 |
     계산서에 옮겨 줘'는 '저장'에 걸려 이미지 저장으로 새지 않고,
     방금 산출한 견적을 채운 계산서를 열어 준다. */
  if (rkCalcFillAsk(rkRawAsk)) { awaiting = ''; rkCalcFillOpen(); return; }
  var rkFile = rkQuoteFileCmd(rkRawAsk);
  if (rkFile) { awaiting = ''; rkQuoteFileRun(rkFile); return; }

  /* v59(#26855 · #26858) — 협력 공업사(금호1급자동차정비공장) 안내 | 바로 전화 연결.
     '금호공업사 전화' | '금호1급 전화 연결'이 렉카연대 번호 선택 창(call)으로 빠지지 않게 먼저 본다. */
  /* v71(#30400 · #30410 · #30424) — 등록 출동 업체를 업종·지역으로 먼저 찾는다 (MOU 1순위) */
  try {
    var rkRegsQ = rkRegsAsk(rkRawAsk || low);
    if (rkRegsQ) { awaiting = ''; replyPartnerRegs(rkRegsQ); return; }
  } catch (eRegs) {}
  var rkPs = rkPartnerShopAsk(rkRawAsk || low);
  if (rkPs) { awaiting = ''; replyPartnerShop(rkPs.shop, rkPs.call); return; }

  /* v48(#24622 · #24730) — '… 탭으로 연결해 줘' | '… 열어 줘' | '… 띄워 줘'는 전화 연결이 아니라
     그 창을 바로 연다. (표준요금계산서 · 상세 안내 | FAQ · 차량 정보 입력 · 위치 추가 ·
      요금 이미지 · 문의했던 글 · 설치 안내 · 전화 연결 선택 창) */
  /* v74 — 바로 앞 질문(_lastAsk)에 창 이름이 없으면 이번에 말한 글로도 본다
     ('견인 요금' 다음에 '표로 보여줘' → 요금표 이미지) */
  var rkPk = rkPanelOf(rkRawAsk);
  var rkPkSrc = rkRawAsk;
  if (!rkPk) { rkPkSrc = String(text || ''); rkPk = rkPanelOf(rkPkSrc); }
  /* v611b(#96825) — 메뉴 이름만 말해도(되묻지 않고) 바로 여는 창들 */
  try {
    var _bn611 = String(rkPkSrc || '').replace(/[\s?!.,~]/g, '');
    if (/^(표준요금계산서|표준요금표?|요금계산서|요금표|요금계산)$/.test(_bn611)) { awaiting = ''; rkPanelRun('calc'); return; }
    /* #97000대 — "고객 관리 페이지 열어(줘)" 는 고객·내차 관리 창을 바로 연다 */
    if (/^고객관리(페이지|창)?(열어|열어줘|열기|보기|보여줘)?$/.test(_bn611)) {
      awaiting = '';
      if (typeof openCustReg === 'function') openCustReg();
      return;
    }
    if (/^(명함|명함첩|명함저장|명함등록)$/.test(_bn611)) { awaiting = ''; window.rkCardOpen(); return; }
    if (/^(세금계산서|전자세금계산서|세금계산서발행)$/.test(_bn611)) { awaiting = ''; window.rkTaxOpen(null); return; }
    if (/^(cctv|씨씨티브이|고속도로cctv|실시간cctv)$/i.test(_bn611)) {
      awaiting = '';
      if (window.rkCctvOpen) window.rkCctvOpen();
      return;
    }
  } catch (eB611) {}
  /* v55(#26116 · #26127) — '내 차 등록 · 고객 등록 · 출동 업체 등록 · 업체 등록'은 되묻지 않고 바로 연다 */
  if (rkPk === 'custreg' || rkPk === 'partnerreg') { awaiting = ''; rkPanelRun(rkPk); return; }
  /* v511 — 무료 입점 장점·광고 확장 범위 질문은 되묻지 않고 4단계 카드를 바로 연다 */
  if (rkPk === 'prtbenefit') { awaiting = ''; rkPanelRun('prtbenefit'); return; }
  /* v535 — 사업자 정보 입력·계산서 이미지 공유·작성된 이미지 보기·견인거리 계산은 되묻지 않고 바로 실행 */
  if (rkPk === 'bizinfo' || rkPk === 'calcimg' || rkPk === 'docimg' || rkPk === 'dist') { awaiting = ''; rkPanelRun(rkPk); return; }
  /* v56(#26341 · #26346) — '홈택스 · 세금계산서'는 되묻지 않고 바로 발행 준비(공급가액 | 세액)를 연다 */
  if (rkPk === 'hometax') { awaiting = ''; rkPanelRun('hometax'); return; }
  /* v359 — "문의했던 내용 다 지워 줘"처럼 이력 정리는 '열어' 동사 없이도 바로 실행한다
     (예전에는 창 열기 동사가 없어 규칙에 안 걸리고 레키 대화로 새 버렸다)
     이력 삭제는 되돌릴 수 없어 **이번에 쓴 말**이 그 요청일 때만 실행한다 */
  if (rkPk === 'clearhist' && rkPanelOf(String(text || '')) === 'clearhist') { awaiting = ''; rkPanelRun('clearhist'); return; }
  if (rkPk === 'asks') { awaiting = ''; rkShowMyAsks(); return; }
  if (rkPk && RK_OPEN_VERB.test(rkPkSrc)) {
    awaiting = '';
    /* v49(#24939 · #24945) '견적서 만들어 줘'는 전문 상담이 아니라 견적서(요금 안내표) | 계산서로 */
    if (/견적서/.test(rkPkSrc) && !/이미지|팩스|문자|메일|저장|공유/.test(rkPkSrc)) { rkQuoteDocRun(rkPk); return; }
    rkPanelRun(rkPk);
    return;
  }
  /* v611b(#96837) — 메뉴 이름만 말해도(표준요금계산서 · 표준요금 · 요금계산서 · 요금표) 되묻지 않고 바로 연다 */
  if (rkPk === 'calc' && /^(표준요금계산서|표준요금표?|요금계산서|요금표|계산서|요금계산)$/.test(String(rkPkSrc || '').replace(/[\s?!.,~]/g, ''))) {
    awaiting = '';
    rkPanelRun('calc');
    return;
  }
  if (rkPk && rkPanelBare(rkPkSrc)) { awaiting = ''; rkAskPanel(rkPk); return; }

  /* v48(#24706 · #24718) — 요금 계산과 '이미지로 띄워 줘'를 한 문장에 받았으면
     답변을 만든 뒤 그 요금 안내표 PNG 미리보기까지 이어서 연다. */
  rkImgWant = false;
  if (/이미지|그림|png|사진/i.test(low) && /(띄워|띄우|보여|열어|만들|저장|다시|올려|보내)/.test(low)
      && (rkQuoteCtx || parseTon(text) !== null || parseKm(text) > 0 || carModelIn(low))) rkImgWant = true;

  /* '자세히' 요청 — 직전 답변의 전체 안내를 이어서 보여 준다 */
  var rkPrevD = lastDetail || rkLastDetailPrev;
  if (rkPrevD && /자세히|상세히|상세\s*안내|자세한|더\s*알려|풀어서|전체\s*안내|더\s*자세|^네$|^예$|^응$|^어$|^네요$|계산해|계산\s*해|계산\s*좀/.test(low)) {
    awaiting = '';
    showDetail(rkPrevD);
    rkLastDetailPrev = null;
    return;
  }
  /* v47(#24554 · #24566) — 직전 견적에 기타사항(자유 품목 + 금액)을 더한다.
     (respond 로 넘어온 글은 기억한 차종이 앞에 붙어 있을 수 있어, 고객이 쓴 그대로도 함께 본다) */
  if (rkQuoteCtx) {
    var rkRawQ = String((window._lastAsk && window._lastAsk.text) || text || '');
    /* v48(#24718) — '비고에 ○○ 추가' | '특이사항 ○○ 넣어줘'는 금액이 없어도 비고란에 누적한다 */
    var rkNt = rkParseNote(rkRawQ) || rkParseNote(text);
    if (rkNt) { awaiting = ''; rkApplyNote(rkNt); return; }
    var rkEx = rkParseExtras(rkRawQ) || rkParseExtras(text);
    if (rkEx) { awaiting = ''; rkApplyExtras(rkEx); return; }
  }

  lastDetail = null;
  rkLastDetailPrev = null;

  /* 외국어 입력(영어 | 중국어 | 일본어 | 베트남어) — 해당 언어로 바로 응대 */
  var flang = rkForeignLang(text);
  if (flang) {
    awaiting = '';
    /* v513 — 사장님이 먼저 읽을 수 있게 고객 말의 한국어 통역을 응대 앞에 띄운다 */
    var _fOrig = String(text).trim();
    var _fDone = false;
    var _fGo = function (ko) {
      if (_fDone) return;
      _fDone = true;
      if (ko) { try { addBub('ai', '[ 한국어 통역] ' + ko); } catch (eKf) {} }
      try { replyForeign(_fOrig, flang); } catch (eFf) {}
    };
    try { rkTranslateKo(_fOrig, _fGo); } catch (eTr0) { _fGo(''); }
    setTimeout(function () { _fGo(''); }, 2600);
    return;
  }

  /* 전화번호 일부만 말해도 바로 연결 안내 — 1599 | 4949 | 1079 | 8753 | 4982 */
  var pn = phoneAsk(low);
  if (pn) { awaiting = ''; replyCall(pn); return; }

  /* 고객이 말한 다른 번호(010-XXXX-XXXX | 02-XXX-XXXX | 15XX-XXXX)로 바로 걸기 */
  var anyNum = phoneAny(low);
  if (anyNum) { awaiting = ''; replyCallAny(anyNum); return; }

  /* 날씨 질문 — 무엇보다 먼저, 묻는 날씨만 답한다 */
  if (isWeatherAsk(low)) { awaiting = ''; replyWeather(low); return; }

  /* 오늘 날짜 | 지금 시각 */
  if (/(지금|현재)\s*(몇\s*시|시간)|몇\s*시(야|예요|인가요|지|냐|입니까)|지금\s*시간|오늘\s*(날짜|며칠|몇일|무슨\s*요일|무슨요일)|오늘이\s*며칠|무슨\s*요일|며칠(이야|이에요|입니까|인가요)/.test(low)
      && !/걸|소요|이내|도착|출동|견인|요금/.test(low)) {
    awaiting = ''; replyClock(); return;
  }

  /* v45(#24011) — '상황실로 전화 연결': 도로공사 맥락(도로공사 | 지사 | 고속도로 |
     톨게이트 | IC | JC)이 없으면 한국도로공사가 아니라 우리 렉카연대 상황실(010-4949-1079)로
     안내한다. 교통정보 안내보다 먼저 본다. */
  if (/상황실/.test(low)) {
    var roadCtx = /도로\s*공사|지\s*사|고속도로|톨\s*게이트|나들목|영업소|\bIC\b|\bJC\b/i.test(text);
    var disp1 = /전화|연결|출동|번호|걸|콜|바로|바꿔|부탁/.test(low);
    if (roadCtx && disp1) { awaiting = ''; replyEx(low); return; }
    if (disp1 || low.replace(/[\s?!.,~]+/g, '').length <= 4) { awaiting = ''; replyDispatch(); return; }
  }

  /* 고속도로 정체 | 교통상황 — 노선을 알려 주면 상습 병목만 짚고 실시간은 링크로 */
  if (isTrafficAsk(low)) { awaiting = ''; replyTraffic(low); return; }

  /* 한국도로공사 본부 | 지사 전화 — 도로공사 맥락이 있을 때만 */
  if (/도로\s*공사|지\s*사|고속도로|톨\s*게이트|나들목|\bIC\b|\bJC\b/i.test(text) && /전화|번호|연결|어디|알려|몇\s*번|뭐야/.test(low)) {
    awaiting = ''; replyEx(low); return;
  }

  /* 보험사 | 긴급기관 전화번호 — 번호와 바로 거는 버튼만
     ("가까운 경찰서·소방서·시청"처럼 주변 위치를 묻는 말은 112 | 119 번호 안내가 아니라 주변 검색으로) */
  var ctc = contactIn(low);
  var ctcNearby = /가까운|가까이|근처|주변|내주변|인근|제일\s*가까운|젤\s*가까운/.test(low)
    && /경찰|파출소|지구대|소방|안전센터|시청|구청|군청|주민센터|행정복지센터|동사무소|면사무소|병원|응급실|약국/.test(low);
  if (ctc && !ctcNearby && (/전화|번호|연결|연락|접수|신고|어디|알려|몇\s*번|뭐야|뭐지|뭐예요|뭔가요/.test(low) || low.replace(/\s/g, '').length <= 12)) {
    awaiting = ''; replyContact(ctc, low); return;
  }

  /* 현장 긴급출동(배터리·타이어 펑크·비상급유·잠금해제·출장정비) — 비용 | 가능 여부 | 소요시간은
     일반 견인 표준요금으로 단정하지 않고 '출동 기사님 확인' 안내로 바로 잇는다 (#22477 · v38) */
  if (isEmergencyAsk(low) && !isTowFeeAsk(low) && !isNearbyShopAsk(low)) {
    awaiting = '';
    replyEmergencyCheck();
    return;
  }

  var sec = forcedSec || sectionFromText(low);
  /* 톤수 없이 여러 톤급에 걸친 차종만 말했으면 '몇 톤 차량인가요?' 팝업으로 묻는다 (#21716 · #21728) */
  if (!forcedSec) {
    var ambQ = tonAskNeeded(low);
    /* v49(#25217) — '윙바디 수리 업체 알려 줘'처럼 업체 | 매장을 찾는 말은 톤수 팝업을 띄우지 않는다.
       (요금 | 견적 | 금액을 함께 물을 때만 톤수를 묻는다) */
    var rkShopAsk = /업체|매장|가게|카\s*센[터타]|카센타|공업사|정비소|수리점|부품|폐차|타이어\s*(?:교체|매장)|어디|알려\s*줘|찾아/.test(low)
      && !/요금|비용|얼마|견적|가격|금액|출동비/.test(low);
    if (ambQ && !rkShopAsk && /요금|비용|얼마|견적|가격|견인|구난|출동|렉카|수리|정비|고장|사고/.test(low)) {
      awaiting = '';
      askTonQ(text, ambQ.name);
      return;
    }
  }
  var crane = /사고|구난|크레인|전복|전도|침수|윈치|빠짐|떨어짐|특수\s*장비|제작\s*장비/.test(low);
  /* 구난 요금 분기 — 구난·인양·전복·전도·빠짐·기울림·물·진흙 등이 말해졌고 '견인'이 없으면 구난 요금으로 답한다 (#24142 · #24176) */
  var rescue = isRescueTalk(low);
  var risk = riskNotesFor(low);

  /* 부정 | 마무리 — 더 안내하지 않고 접수 안내로 닫는다 */
  if (/^(아니|아니오|아뇨|아니요|됐어|됐어요|됐습니다|괜찮아|괜찮아요|괜찮습니다|됐어여)/.test(low)) {
    awaiting = '';
    replyEnd();
    return;
  }

  /* 현장 도착 시간 문의 */
  if ((/얼마나\s*걸|몇\s*분|바로\s*(올|오|가|출발)|출동\s*가능|언제\s*(와|올|도착)|도착\s*(해|하|시간|까지|언제|가능)/.test(low))
      && !/요금|비용|가격|견적|얼마인|얼마예/.test(low)) {
    awaiting = '';
    replyEta();
    return;
  }

  /* v49(#24901 · #24875 · #24889 · #24914) — 장소 | 주소 + 내비 | 길안내 실행 요청은
     주변 조회로 가장 가까운 곳을 찾아  내비게이션 실행 창을 바로 연다.
     ("안산 약국 갈 건데, 내비 실행해 줘" · "목감동 204-8, 길 안내 해줘") */
  var rkNavAsk = String((window._lastAsk && window._lastAsk.text) || '');
  /* v49(#25085 · #25098 · #25110) — '[목적지]까지 거리' | '[목적지]까지 5톤 견인'은
     도로 거리를 먼저 재서 거리·시간 안내와 그 거리 그대로의 견인 요금까지 낸다. */
  var rkDistReq = naviDestFromText(String(text || '')) || naviDestFromText(rkNavAsk);
  if (rkDistReq && rkDistReq.to) {
    var rkWantFee = /견인|요금|비용|얼마|견적|가격|렉카/.test(low);
    var rkWantDist = /이동\s*거리|키로\s*수|킬로\s*수|거리|몇\s*(?:km|킬로|키로)|km|킬로|키로|얼마나|소요|시간/.test(low);
    if (rkWantFee || rkWantDist || rkDistReq.from || rkDistReq.via) {
      awaiting = '';
      naviDistanceRun(rkDistReq, {fee: rkWantFee, sec: sec, crane: crane, risk: risk, low: low});
      return;
    }
  }
  /* v49(#24997) — 주소만 단독으로 말했으면 일반 검색이 아니라 주소 확인 +  내비 실행 */
  var rkAddrOnly = naviAddressOnly(String(text || '')) || naviAddressOnly(rkNavAsk);
  if (rkAddrOnly) { awaiting = ''; naviAddressAsk(rkAddrOnly); return; }
  /* v70(#29833 · #29844 · #29882) — 목적지 없는 "티맵 실행·열어줘·화면·켜줘·티맵"(팀 앱·티 맵 포함)은
     앱을 강제로 띄우지 않고 "어디로 길안내를 해 드릴까요?" + [ 티맵 바로 열기]를 띄운 뒤 이어 듣는다. */
  var rkTmapTxt = String(text || '');
  var rkTmapBare = rkTmapBareOnly(rkTmapTxt);
  if (!rkTmapBare) { try { if (window._lastAsk && (Date.now() - window._lastAsk.at) < 5000) rkTmapBare = rkTmapBareOnly(window._lastAsk.text); } catch (eTb) {} }
  if (rkTmapBare) { awaiting = ''; rkTmapAskBare(); return; }
  /* v70(#29844) — 방금 "어디로 길안내를 해 드릴까요?" 하고 물은 뒤 60초 안에 장소만 말하면
     (텀을 두어도) 그 이름으로 바로 길안내를 연다. */
  if (rkNaviWaitUntil && Date.now() < rkNaviWaitUntil) {
    var rkNw = rkNaviWaitDest(rkTmapTxt);
    if (!rkNw) { try { if (window._lastAsk && (Date.now() - window._lastAsk.at) < 5000) rkNw = rkNaviWaitDest(window._lastAsk.text); } catch (eNw) {} }
    if (rkNw) {
      rkNaviWaitUntil = 0;
      awaiting = '';
      if (rkNw.kind === 'address') naviRun({kind: 'address', addr: rkNw.q, label: rkNw.q, prefer: rkNaviWaitPrefer}, rkNw.q);
      else naviRun({kind: 'place', q: rkNw.q, prefer: rkNaviWaitPrefer}, rkNw.q);
      return;
    }
  }
  /* v74 — '~까지 요금'·'견인 요금'처럼 요금을 묻는 말은 길안내로 새지 않는다
     (목적지까지 거리로 낸 견적은 위 naviDistanceRun 이 이미 처리한다) */
  /* v80 — "카카오내비"만 말하면 목적지를 묻지 않고 앱만 연다 */
  var rkBareK = rkBareNaviApp(rkTmapTxt);
  if (!rkBareK) { try { if (window._lastAsk && (Date.now() - window._lastAsk.at) < 5000) rkBareK = rkBareNaviApp(window._lastAsk.text); } catch (eBk) {} }
  if (rkBareK) { awaiting = ''; rkOpenMapAppBare(rkBareK); return; }
  var rkFeeTalk = /요금|비용|얼마|견적|가격|렉카|견인/.test(low);
  var rkNvi = rkFeeTalk ? null : naviIntent(rkNavAsk);
  if (!rkNvi && !rkFeeTalk) rkNvi = naviIntent(String(text || ''));
  if (rkNvi) { awaiting = ''; naviRun(rkNvi, rkNavAsk || String(text || '')); return; }

  /* 방금 추천한 주변 장소에 이어지는 요청 — 전화번호 | 전화 연결 | 길안내 */
  if ((window._lastNearby || []).length && /전화|번호|걸어|연결|길\s*안내|경로\s*안내|네비|내비|실행|안내해|가자|데려다/.test(low)) {
    var npItem = nearbyPickItem(low);
    if (/전화\s*번호|번호\s*알려|번호\s*뭐|번호\s*좀|번호\s*가르/.test(low)) {
      if (replyNearbyTel()) { awaiting = ''; return; }
    } else if (/전화|걸어|연결|콜/.test(low)) {
      if (replyNearbyCall(npItem)) { awaiting = ''; return; }
    } else if (/길\s*안내|경로\s*안내|네비|내비|실행|안내해|가자|데려다/.test(low)) {
      if (replyNearbyNav(npItem)) { awaiting = ''; return; }
    }
  }

  /* v359 — 방금 찾은 장소를 "지도로 알려 줘"·"열어 줘"로 이어 받는다
     (내비 목적지 | 길안내 분기보다 먼저 — '열어'가 엉뚱한 목적지를 열지 않게) */
  try { if (rkMapFollowCmd(text)) { awaiting = ''; return; } } catch (eMf) {}

  /* 목적지 | 길안내 — 새 목적지가 없고 직전 도착지가 있으면 그 목적지로 바로 연다.
     v79 — '까지'만으로는 내비를 열지 않는다. 길안내를 분명히 말했거나, 견적 문맥이 없을 때만. */
  var rkExplicitNavi = /도착지|길\s*안내|경로\s*안내|네비|내비|티\s*맵|팀\s*앱|tmap|카카오\s*내비|네이버\s*지도|가는\s*길|가는\s*법|가자|가줘|갈래|출발|데려다/.test(low);
  if (!rkExplicitNavi && qctx().tier) {
    var rkLD1 = rkQuoteLoadDestCmd(text);
    if (rkLD1) { awaiting = ''; rkQuoteLoadDestRun(rkLD1); return; }
  }
  var dst = rkExplicitNavi ? navDestText(low) : '';
  if (!dst && NAV_DEST && /도착지|길\s*안내|경로\s*안내|네비|내비|설정해|출발|켜줘|안내해|시작|열어/.test(low)) {
    awaiting = '';
    navDestOpen(NAV_DEST);
    return;
  }

  /* 새 목적지 — 말한 주소 | 장소를 확인해 도착지 설정 | 위치 공유를 묻는다 */
  if (dst) {
    awaiting = '';
    navDestAsk(dst);
    return;
  }

  /* 조건만 덧붙이는 짧은 답변 — 직전 견적 문맥에 이어 붙여 다시 합산 */
  if (!parseKm(low) && isCondTalk(low) && parseTon(low) === null && !carModelIn(low) && qctx().tier
      && !isRecoverCostAsk(low)) {   /* 적재물 수습은 차종 조건과 무관한 현장 변수 상담 (#24340) */
    var cq = qctxUpd(low);
    awaiting = '';
    if (rescue) { replyRescueFee(cq.tier, risk, low); return; }
    if (cq.km) replyFeeKm(cq.tier, cq.km, '', risk, crane);
    else replyFee(cq.tier, crane, risk, '');
    return;
  }

  /* 가까운 주유소·주유소 요금 직접 처리 (띄어쓰기 무관) */
  if (/주유소/.test(low) && !/견인|구난|까지/.test(low)) {
    awaiting = '';
    var _gb = addBub('ai', '주변 주유소와 오늘 실시간 유가를 확인하고 있습니다.');
    try { appendSearchActions(_gb, '주유소', 'place'); } catch(e) {}
    try { appendMapCard(_gb, '주유소'); } catch(e) {}
    try { nearbyStart(_gb, {label: '주유소', named: '주유소', radius: 10000, query: '주유소'}); } catch(e) {}
    say('주변 주유소와 오늘 실시간 유가를 안내해 드렸습니다.');
    return;
  }

  /* 구체적 차종 부품가격·교체비·고장코드·증상 문의는 레키 두뇌 + 주변 부품상/공업사로 즉시 연결 */
  if (/부품\s*가격|부품\s*값|부품\s*비|교체\s*비|수리\s*비|공임|고장\s*코드|경고등/.test(low) && !/견인|구난|까지/.test(low)) {
    awaiting = '';
    var _pb = addBub('ai', '차종과 부품 예상 가격·정비 내용을 확인하고 있어요. 잠시만 기다려 주세요.');
    fetch('https://rekka-ai-proxy.mokis6440.workers.dev/api/chat', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({appMode: (window.rkEffMode ? rkEffMode(text) : 'daily'), query: String(text || '')})
    }).then(function(r){ return r.json(); }).then(function(aj){
      var ans = (aj && !aj.fallback && aj.reply) ? aj.reply : '차종·연식·앞뒤 축(또는 부품 종류)을 알려 주시면 정품/OEM 예상 부품가와 공임을 바로 안내해 드립니다.';
      setBubText(_pb, ans);
      try { nearbyStart(_pb, '자동차 부품 공업사'); } catch(e) {}
      try { say(ans); } catch(e) {}
    }).catch(function(){
      setBubText(_pb, '차종·연식·앞뒤 축을 알려 주시면 부품가와 공임을 확인해 드립니다.');
      try { nearbyStart(_pb, '자동차 부품 공업사'); } catch(e) {}
    });
    return;
  }

  /* 타이어 공기압·규격·브랜드(국산/수입) 직접 문의 */
  if (/공기압|에어\s*주입|에어주입|PSI|psi|바\s*수치|타이어\s*규격|타이어\s*브랜드|한국타이어|금호타이어|넥센|미쉐린|브리지스톤|굿이어|콘티넨탈|피렐리|던롭|요코하마|토요|팔켄|트라이앵글|링롱|웨스트레이크|사일룬|기티|더블코인|12R22\.5|11R22\.5|315\/80|385\/65|295\/80|245\/70|265\/70|215\/75|225\/75|205\/75|195\/70|145R13|155R13/.test(low)) {
    awaiting = '';
    var tireSpecMsg = '차종·타이어 규격별 적정 공기압(에어주입)과 취급 브랜드 안내입니다.' + '\n\n[차종·규격별 적정 타이어 공기압(에어주입 기준)]\n• 승용·SUV (195/65R15 ~ 255/45R20): 32~38 PSI (SUV·고속·만차 36~40 PSI)\n• 1~1.2톤 소형트럭(포터·봉고): 앞 195/70R15C 60~65 PSI | 뒤 복륜 145R13C·155R13C·5.00R12 65~80 PSI\n• 2.5~3.5톤(마이티·더쎈): 205/75R17.5 · 215/75R17.5 · 225/75R17.5 → 95~115 PSI\n• 4.5~5톤(메가트럭·파비스·구쎈): 245/70R19.5 · 265/70R19.5 · 9.5R17.5 → 110~125 PSI\n• 8~25톤 대형트럭·트랙터·덤프(엑시언트·맥쎈·스카니아·볼보·벤츠·만·이베코):\n  - 앞축(조향): 315/80R22.5 · 385/65R22.5 · 12R22.5 → 120~130 PSI\n  - 구동·후축: 12R22.5 · 295/80R22.5 · 315/70R22.5 · 11R22.5 → 115~125 PSI\n  - 가변축·트레일러: 245/70R17.5 · 235/75R17.5 · 385/65R22.5 → 120~130 PSI\n  ※ 동절기에는 냉간 기준 3~5 PSI 보충 권장, 최종 한도는 타이어 사이드월 MAX PSI 표기 확인 필수\n\n[취급·대응 국산 및 수입 타이어 브랜드]\n• 국산: 한국타이어(스마트플렉스 AH/DH/TH·라우펜) · 금호타이어(KRS/KRD/KRA·마제스티·크루젠) · 넥센타이어(로드스턴·엔페라·로디안)\n• 수입: 미쉐린(Michelin) · 브리지스톤(Bridgestone) · 굿이어(Goodyear) · 콘티넨탈(Continental) · 피렐리(Pirelli) · 던롭(Dunlop) · 요코하마(Yokohama) · 토요(Toyo) · 팔켄(Falken) · 트라이앵글(Triangle) · 링롱(Linglong) · 웨스트레이크(Westlake) · 사일룬(Sailun) · 기티(Giti) · 더블코인(Double Coin)';
    lastDetail = {kind: 'text', full: tireSpecMsg};
    addBub('ai', tireSpecMsg);
    say('차종과 타이어 규격별 적정 공기압, 국산과 수입 타이어 브랜드를 안내해 드렸습니다.');
    return;
  }

  /* 타이어 매장 | 교체 | 펑크 — 승용·소형 | 중·대형을 먼저 물어보고 주변 매장을 찾는다 */
  if (/타이어|펑크|빵구|바람\s*빠|스페어|스패어/.test(low)) {
    awaiting = '';
    replyTireAsk();
    return;
  }

  /* 출장정비(이동정비) */
  if (/출장\s*정비|이동\s*정비|출장\s*수리|출장/.test(low)) {
    awaiting = '';
    replyTire(low);
    return;
  }

  /* 폐차 | 사고차량 수리 무료견적 */
  if (!/부품\s*가격|부품\s*값|부품\s*비|교체\s*비|수리\s*비|공임|얼마|고장\s*코드|경고등|증상|잘하는|잘\s*하는|맛집|저렴한|싼\s*곳|큰\s*곳|인접|빠른\s*곳|가까운|주변|근처|어디|추천|찾아/.test(low) && /폐차|사고\s*차량|사고\s*차|수리\s*견적|무료\s*견적|견적\s*상담|공업사|정비|판금|도색|카센터|카센타|수리|고장|쪼인트|조인트|프로펠라|샤프트|데우|디퍼렌셜|미션|변속기|삼발이|클러치|크라치|후라이휠|리타더|인타더|PTO|파워오무|오무기어|오무|타이로드|킹핀|판스프링|에어백|쇼바|허브|베어링|라이닝|드럼|캘리퍼|챔버|에어콤프|콤프레샤|에어호스|에어탱크|드라이어|릴레이밸브|터보|인터쿨러|라지에타|라디에이터|워터펌프|써모스탯|인젝터|고압펌프|마후라|머플러|DPF|SCR|요소수|제네레다|알터네이터|세루모타|스타트모터|유압펌프|유압호스|실린더|솔레노이드|윙모터|가스켓|헤드|피스톤|오일쿨러|팬클러치|ABS|EBS|ECAS|배선|퓨즈|엔진/.test(low)) {
    awaiting = '';
    replyPlan(low);
    return;
  }

  /* 화물 공차 | 공차 정보 | 공차 업체 | 화물 연결 — 제휴업체 안내 슬롯 */
  if (/공차|화물\s*연결|공차\s*업체|공차\s*정보/.test(low)
      && !/요금|비용|얼마|견인|할증|적재|구간|하체/.test(low)) {
    awaiting = '';
    replyFreight();
    return;
  }

  /* 제휴 탁송업체 안내 — 업체명 | 연락처만 순위대로 */
  if (/탁송/.test(low)
      && !/적재물|폐기물|환적|수습|안심운송|특약|보험/.test(low)) {
    awaiting = '';
    replyTosong();
    return;
  }

  /* 중장비 | 특수장비 운반 | 탁송 */
  if (/중장비|굴착기|포크레인|지게차|운반|탁송|이송|운송/.test(low)
      && !/적재물|폐기물|환적|수습|사고|구난|안심운송|특약|보험/.test(low)) {
    awaiting = '';
    replyVersatile(low, '굴삭기 | 지게차 같은 중장비와 특수장비 운반, 장거리 탁송까지 차량 | 중량 | 구간에 맞는 장비로 진행합니다.');
    return;
  }

  /* 전문 상담(담당자 직통) */
  if (/전문(?!\s*점)|특수\s*구난|협의|법인|물류|제휴|상세\s*견적|견적서|담당자|상담원|사장님/.test(low)) {   /* '전문점'은 상담이 아니라 주변 매장 */
    awaiting = '';
    replyExpert('전문 상담은 렉카연대 회장 직통 ' + EXPERT + '로 바로 연결해 드립니다. 특수 구난 | 요금 협의 | 법인 물류 제휴 | 상세 견적은 이 번호로 상담받으실 수 있어요.'
      + ' ' + EQUIP_FEE_NOTE);
    setTimeout(function () { window.location.href = 'tel:01087534982'; }, 1800);
    return;
  }

  /* 쿠팡 등 계약 단가는 비공개 */
  if (/쿠팡|계약\s*단가|위탁\s*단가|계약\s*요금/.test(low)) {
    awaiting = '';
    reply('계약 단가는 안내해 드리지 않습니다. 국토교통부 표준요금표 기준으로만 안내드리며, 정확한 견적은 전문 상담 ' + EXPERT + '로 확인해 드립니다.');
    return;
  }

  /* 주변 수리업체(공업사 | 정비소 | 카센터 | 사업소 | 판금 | 도색) — 차종별 안내 */
  if (/수리\s*업체|수리\s*점|수리\s*어디|공업사|정비소|정비\s*공장|정비\s*어디|카\s*센[터타]|카센타|사업소|서비스\s*센터|블루\s*핸즈|블루핸즈|오토\s*큐|오토큐|판금|도색/.test(low)) {
    awaiting = '';
    replyRepair(low);
    return;
  }

  /* 자동차 관련 모든 업무(폐차 | 공업사 | 정비 | 사고처리 | 보험 | 탁송 등) */
  if (/폐차|공업사|카센터|정비|판금|도색|수리|말소|보험|탁송|사고처리|사고 처리|차량등록|자동차등록|검사|부품|엔진|미션|오일/.test(low)) {
    awaiting = '';
    var autoIntro = '네, 렉카연대는 자동차 관련 모든 업무를 함께 도와드립니다.';
    if (/폐차/.test(low)) autoIntro = '폐차는 차량 견인과 폐차장 연계, 말소 등록 안내까지 한 번에 도와드립니다.';
    else if (/공업사|카센터|정비|판금|도색|수리|부품|엔진|미션|오일/.test(low)) autoIntro = '공업사 | 정비소 연계로 정비 | 판금 | 도색 | 부품 교체까지 안내해 드립니다.';
    else if (/보험/.test(low)) autoIntro = '보험 접수와 사고 처리 절차도 함께 챙겨 드립니다.';
    else if (/탁송/.test(low)) autoIntro = '전국 장거리 탁송과 차량 이동도 안전하게 진행합니다.';
    else if (/사고처리|사고 처리/.test(low)) autoIntro = '사고 처리와 보험 접수, 견인까지 한 번에 진행해 드립니다.';
    else if (/등록|말소|검사/.test(low)) autoIntro = '차량 등록 | 말소 | 검사 관련 안내도 도와드립니다.';
    var cargoNote = /보험|적재|하치|화물|특약|크레인|지게차|대차|포크레인|집게차|인력|폐기물|사고/.test(low)
      ? ' 화물차 적재물 배상 특약에 가입되어 있지 않으면 적재물 보상은 어렵습니다. ' + RECOVER_NOTE
      : '';
    replyExpert(autoIntro + ' 차량과 상황을 말씀해 주시면 알맞은 담당을 연결해 드립니다. 자세한 상담은 렉카연대 회장 직통 ' + EXPERT + '로 바로 안내해 드릴 수 있어요.' + cargoNote);
    return;
  }

  /* 셀프렉카(어부바 | 캐리어) — 기본요금을 먼저, 이어서 협의·전화 안내를 첫 화면에 함께 (#22400 · #22412) */
  if (/셀프|어부바|캐리어|스키드/.test(low)) {
    awaiting = '';
    /* 차종(톤수 | 모델)을 함께 말했으면 그 구간 기본요금으로 먼저 안내하고, 협의 안내를 붙인다 (#22412) */
    var stSec = (parseTon(low) !== null || carModelIn(low)) ? sectionFromText(low) : 0;
    if (stSec) {
      var stKm = parseKm(low);
      if (stKm) replyFeeKm(stSec, stKm, low, risk, crane);
      else replyFee(stSec, crane, risk, low);
      return;
    }
    reply('셀프렉카(어부바카)는 바퀴를 들어 올려 적재해 수입차 | 전기차 | 사륜구동 | 저상차도 손상 없이 옮길 수 있고, 요금은 톤수 | 구간별 국토교통부 표준요금표 기준 1구간(승용 | 1톤)은 10km까지 ' + krw(FEE[0].d10) + ', 20km까지 ' + krw(FEE[0].d20) + ', 50km까지 ' + krw(FEE[0].d50) + '입니다.'
      + ' 다만 셀프렉카(어부바카) 견인은 국토교통부 일반 견인 요금표와 상이하므로 실제 비용은 전화·현장 협의가 꼭 필요합니다.'
      + ' 전화 1599-4984 | 010-4949-1079로 연락 주시면 거리·차종·적재 조건에 맞춰 별도 협의 요금으로 바로 안내해 드리겠습니다.'
      + '\n저상 | 수입차 | 고급차 | 사고차는 적재 방식이 달라 현장 확인 후 협의합니다.' + BIZ_TAIL);
    return;
  }

  /* 언더리프트 | 돌리(보조바퀴) 견인 */
  if (/돌리|보조\s*바퀴|언더리프트|언더\s*리프트|구동축|4wd|사륜|전자파킹|epb/.test(low)) {
    awaiting = '';
    reply('돌리(보조바퀴) | 언더리프트 견인은 4륜구동 | 전자파킹(EPB) | 구동축 손상을 막기 위해 쓰는 방식입니다.'
      + ' 표준 견인료에 돌리 | 보조바퀴 사용료와 특수작업비가 더해지고, 차량 하부 | 구동 방식과 주차 상태를 확인한 뒤 사전 협의합니다.'
      + '\n※ 현장 상황 | 특수장비에 따른 변동요금은 사전 협의 후 진행됩니다.');
    return;
  }

  /* 적재물 | 화물 수습 비용 — 현장 변수로 상담 안내 (#24340) */
  if (isRecoverCostAsk(low)) {
    awaiting = '';
    /* 전복 | 구난 + 적재물 쏟아짐은 구난 요금과 함께 수습 안내를 붙인다 */
    if (rescue && sec) { replyRescueFee(sec, risk, low); return; }
    replyRecoverCost(low);
    return;
  }

  /* 적재물 | 폐기물 수습(크레인 | 인력 | 지게차 | 대차 | 포크레인 | 집게차) */
  if (/적재물|폐기물|지게차|대차|환적|포크레인|굴삭기|집게차|인력|안심운송/.test(low)
      && !/사무실|업체|매장|가게|용역|사무소/.test(low)) {
    awaiting = '';
    reply('네, 적재물 | 대형사고 수습은 현장 상황에 맞는 장비와 인력을 함께 투입해 처리합니다.'
      + ' ' + RECOVER_NOTE + ' ' + ITEMIZE_NOTE + ' ' + EQUIP_FEE_NOTE
      + ' 화물차 적재물 배상 특약에 가입되어 있지 않으면 적재물 보상은 어려우니, 보험 접수는 전문 상담 ' + EXPERT + '로 확인해 주세요.');
    return;
  }

  /* 잠금해제(차문 | 트렁크 잠김 | 스마트키) */
  if (/잠금|잠겨|잠겼|트렁크|차\s*키|차키|열쇠|스마트키|키\s*분실|문이\s*안/.test(low)) {
    awaiting = '';
    var lockText = '차문 | 트렁크 잠김, 차 키 | 스마트키 분실은 현장 출동으로 처리합니다. 국산 승용은 기본 출동 | 작업비 기준이고,'
      + ' 수입차 | 최신 연식은 이중잠금 | 전자키 방식에 따라 작업 방법이 달라지니 차종 | 연식 확인 후 출동 기사와 협의합니다.'
      + ' 열쇠 분실로 시동이 안 걸리면 견인 이동이 필요할 수 있습니다.'
      + ' ' + ctxText()
      + '\n※ 출장비용 | 작업비는 현장 확인 후 출동 기사와 사전 협의로 확정합니다.';
    var lockBub = addBub('ai', lockText);
    appendSmsAction(lockBub, '01049491079', ' 010-4949-1079', smsBody('[렉카연대 잠금해제 출동 요청]'));
    appendSmsAction(lockBub, '01087534982', ' 010-8753-4982', smsBody('[렉카연대 잠금해제 상담 접수]'));
    say(lockText);
    return;
  }

  /* 배터리(밧데리) | 방전 — 주변 전문점을 먼저 찾아 주고 출동 | 교체도 함께 안내 */
  if (/밧데리|배터리/.test(low)) {
    awaiting = '';
    replyBattery();
    return;
  }

  /* 배터리 충전(점프 | 방전) */
  if (/방전|점프|시동이\s*안/.test(low)) {
    awaiting = '';
    reply('배터리 방전은 현장 출동 점프(충전)로 처리합니다. 일반 승용 12V는 기본 출동 | 충전비로 진행되고,'
      + ' 대형 화물 | 버스는 24V 배터리라 장비와 작업 시간이 달라져 현장 확인 후 협의합니다.'
      + ' 배터리 교체가 필요하면 차종에 맞는 배터리로 교체해 드립니다.'
      + '\n' + BIZ_TAIL);
    return;
  }

  /* 현장 이탈 | 고립(눈길 | 빙판 | 진흙 | 논밭 | 갓길 | 구난 | 전복 | 추락) — 구난 전용 안내 */
  if (isStuckCase(low)) {
    awaiting = '';
    /* 차종·톤수까지 말했으면 묻지 않고 그 구간 구난 요금(기본 구난 + 크레인 + 윈치)을 바로 안내 (#24136 · #24164) */
    if (rescue && sec) { replyRescueFee(sec, risk, low); return; }
    if (needRecoverAsk(low)) { replyRecoverAsk(); return; }
    replyStuck(low);
    return;
  }

  /* 주행 불가 | 고장(시동 | 멈춤) */
  if (/고장|시동|멈췄|멈춰|멈춤|주행\s*불가|안\s*움직|움직이지\s*않/.test(low)) {
    awaiting = '';
    /* 차종·브랜드와 요금을 함께 물으면 일반 안내 대신 그 구간 요금으로 바로 답한다 (#22386) */
    if (sec && /요금|비용|얼마|견적|가격/.test(low)) {
      if (rescue) replyRescueFee(sec, risk, low);
      else replyFee(sec, crane, risk, low);
      return;
    }
    replyVersatile(low, '시동이 안 걸리거나 도중에 멈춘 차는 현장 출장정비로 먼저 확인하고, 그 자리에서 해결이 어려우면 견인으로 안전하게 옮깁니다.');
    return;
  }

  /* v306 — 번호 없이 '내 위치 공유' / '내 위치 보내줘' / '내 위치 전송' 한 마디로 즉시 공유·전송 */
  if ((/^(?:현재\s*)?(?:내\s*)?위치\s*(?:공유|보내|전송)(?:해\s*줘|하기|줘)?$/.test(low.replace(/[.!?,\s]/g, '').trim()) || /^(?:내\s*)?위치\s*(?:공유|보내|전송)/.test(low.trim())) && !/0\d{7,}/.test(low)) {
    awaiting = '';
    var isShareOnly2 = /공유/.test(low);
    var runOneTapLoc2 = function (addr, la, lo) {
      var cleanA2 = String(addr || '').trim();
      var mUrl2 = cleanA2 ? ('https://map.naver.com/v5/search/' + encodeURIComponent(cleanA2)) : ((la && lo) ? ('https://map.naver.com/?lat=' + la + '&lng=' + lo) : '');
      var bodyTxt2 = '[렉카연대 현재 위치]\n' + (cleanA2 ? ('주소: ' + cleanA2 + '\n') : '') + (mUrl2 ? ('지도: ' + mUrl2) : '');
      if (isShareOnly2) {
        addBub('ai', ' 현재 위치 공유 창을 열었습니다. 필요한 것이 있으면 말씀해 주세요.');
        say('현재 위치 공유 창을 열었습니다. 필요한 것이 있으면 말씀해 주세요.');
        if (navigator.share) { navigator.share({ title: '렉카연대 현재 위치', text: bodyTxt2 }).catch(function () {}); }
        else if (navigator.clipboard) { navigator.clipboard.writeText(bodyTxt2).catch(function () {}); }
      } else {
        var smsCtrl2 = 'sms:01049491079?body=' + encodeURIComponent(bodyTxt2);
        var bLc2 = addBub('ai', ' 상황실로 현재 위치 전송 창을 열었습니다. 필요한 것이 있으면 말씀해 주세요.');
        if (bLc2) {
          var aLc2 = document.createElement('a'); aLc2.href = smsCtrl2; aLc2.textContent = ' 상황실 위치 문자 보내기';
          aLc2.style.cssText = 'display:inline-block;margin-top:8px;padding:10px 16px;border-radius:10px;background:#16a34a;color:#fff;font-weight:800;font-size:14px;text-decoration:none;';
          bLc2.appendChild(document.createElement('br')); bLc2.appendChild(aLc2);
        }
        say('상황실로 현재 위치 전송 창을 열었습니다. 필요한 것이 있으면 말씀해 주세요.');
        try { window.location.href = smsCtrl2; } catch (eLc2) {}
      }
    };
    if (typeof lastLat !== 'undefined' && lastLat && typeof lastLng !== 'undefined' && lastLng) {
      runOneTapLoc2(typeof lastPlace !== 'undefined' ? lastPlace : '', lastLat, lastLng);
    } else if (typeof findMyLocation === 'function') {
      findMyLocation(function () { runOneTapLoc2(typeof lastPlace !== 'undefined' ? lastPlace : '', typeof lastLat !== 'undefined' ? lastLat : '', typeof lastLng !== 'undefined' ? lastLng : ''); });
    }
    return;
  }

  /* v304 — '현재 내 위치 010-xxxx-xxxx로 메시지 보내줘' 한 문장 즉시 문자 전송 */
  var locSmsNum2 = String(text || '').replace(/[^0-9]/g, '');
  if (/위치/.test(low) && /보내|전송|문자|메시지|메세지/.test(low) && /^0\d{8,11}$/.test(locSmsNum2)) {
    awaiting = '';
    var sendLocSmsNow2 = function (addr, la, lo) {
      var fmtN2 = locSmsNum2.replace(/^(01\d)(\d{3,4})(\d{4})$/, '$1-$2-$3');
      var cleanA2 = String(addr || '').trim();
      var mUrl2 = cleanA2 ? ('https://map.naver.com/v5/search/' + encodeURIComponent(cleanA2)) : ((la && lo) ? ('https://map.naver.com/?lat=' + la + '&lng=' + lo) : '');
      var bodyTxt2 = '[렉카연대 현재 위치]\n' + (cleanA2 ? ('주소: ' + cleanA2 + '\n') : '') + (mUrl2 ? ('지도: ' + mUrl2) : '');
      var smsHref2 = 'sms:' + locSmsNum2 + '?body=' + encodeURIComponent(bodyTxt2);
      var bSm2 = addBub('ai', ' ' + fmtN2 + '로 현재 위치 문자 창을 열었습니다. 필요한 것이 있으면 말씀해 주세요.');
      if (bSm2) {
        var aSm2 = document.createElement('a'); aSm2.href = smsHref2; aSm2.textContent = ' ' + fmtN2 + ' 문자 보내기';
        aSm2.style.cssText = 'display:inline-block;margin-top:8px;padding:10px 16px;border-radius:10px;background:#0284c7;color:#fff;font-weight:800;font-size:14px;text-decoration:none;';
        bSm2.appendChild(document.createElement('br')); bSm2.appendChild(aSm2);
      }
      say('현재 위치 문자 창을 열었습니다. 필요한 것이 있으면 말씀해 주세요.');
      try { window.location.href = smsHref2; } catch (eSm2) {}
    };
    if (typeof lastLat !== 'undefined' && lastLat && typeof lastLng !== 'undefined' && lastLng) {
      sendLocSmsNow2(typeof lastPlace !== 'undefined' ? lastPlace : '', lastLat, lastLng);
    } else if (typeof findMyLocation === 'function') {
      findMyLocation(function (ok) { sendLocSmsNow2(typeof lastPlace !== 'undefined' ? lastPlace : '', typeof lastLat !== 'undefined' ? lastLat : '', typeof lastLng !== 'undefined' ? lastLng : ''); });
    }
    return;
  }

  /* v300 — 바탕(채팅창)에 띄워진 버튼·링크 이름을 말하면 바로 눌러서 실행 */
  if (typeof rkVoiceClickVisible === 'function' && rkVoiceClickVisible(text)) { awaiting = ''; return; }

  /* v298 — '상황실로 연결해 줘' 또는 '010-xxxx-xxxx 연결해 줘' 즉시 전화 연결 */
  if (/상황실/.test(low) && /연결|전화|통화|걸어/.test(low) && !/위치|문자|사진|보내|전송/.test(low)) {
    awaiting = '';
    var bCtrlC2 = addBub('ai', ' 상황실로 바로 연결합니다.');
    if (bCtrlC2) {
      var aCtrlC2 = document.createElement('a'); aCtrlC2.href = 'tel:01049491079'; aCtrlC2.textContent = ' 상황실 바로 전화';
      aCtrlC2.style.cssText = 'display:inline-block;margin-top:8px;padding:10px 16px;border-radius:10px;background:#0f766e;color:#fff;font-weight:800;font-size:14px;text-decoration:none;';
      bCtrlC2.appendChild(document.createElement('br')); bCtrlC2.appendChild(aCtrlC2);
    }
    try { window.location.href = 'tel:01049491079'; } catch (eCc2) {}
    return;
  }
  if (/연결|전화|통화|걸어/.test(low) && /(0\d{1,2}|1\d{3})[-\s]?\d{3,4}[-\s]?\d{4}/.test(low)) {
    awaiting = '';
    var callDigits2 = String(text || '').replace(/[^0-9]/g, '');
    var callFmt2 = callDigits2.replace(/^(01\d)(\d{3,4})(\d{4})$/, '$1-$2-$3').replace(/^(1\d{3})(\d{4})$/, '$1-$2');
    var bNumC2 = addBub('ai', ' ' + callFmt2 + '로 바로 연결합니다.');
    if (bNumC2) {
      var aNumC2 = document.createElement('a'); aNumC2.href = 'tel:' + callDigits2; aNumC2.textContent = ' ' + callFmt2 + ' 전화 걸기';
      aNumC2.style.cssText = 'display:inline-block;margin-top:8px;padding:10px 16px;border-radius:10px;background:#1d4ed8;color:#fff;font-weight:800;font-size:14px;text-decoration:none;';
      bNumC2.appendChild(document.createElement('br')); bNumC2.appendChild(aNumC2);
    }
    try { window.location.href = 'tel:' + callDigits2; } catch (eNc2) {}
    return;
  }

  /* v295·v296 — 위치 카드가 떠 있을 때 전화번호 또는 'OO한테 보내' 말하면 직접 입력 칸에 넣고 즉시 전송 */
  var locInputs2 = document.querySelectorAll('input[name^="rk_loc_recipient_"]');
  if (locInputs2 && locInputs2.length) {
    var spokenNum2 = String(text || '').replace(/[^0-9]/g, '');
    var nameM2 = String(text || '').trim().match(/^([가-힣a-zA-Z0-9\s]{1,12}?)(?:한테|에게|께|으로|로)\s*(?:내\s*위치|위치)?\s*(?:보내|전송|문자)/);
    if (/^0\d{8,10}$/.test(spokenNum2)) {
      awaiting = '';
      var lastInp2 = locInputs2[locInputs2.length - 1];
      lastInp2.value = spokenNum2.replace(/^(01\d)(\d{3,4})(\d{4})$/, '$1-$2-$3');
      var sendBtn2 = lastInp2.nextElementSibling;
      if (sendBtn2 && sendBtn2.tagName === 'BUTTON') { sendBtn2.click(); }
      return;
    } else if (nameM2 && nameM2[1]) {
      awaiting = '';
      var lastInpN2 = locInputs2[locInputs2.length - 1];
      lastInpN2.value = nameM2[1].trim();
      var sendBtnN2 = lastInpN2.nextElementSibling;
      if (sendBtnN2 && sendBtnN2.tagName === 'BUTTON') { sendBtnN2.click(); }
      return;
    }
  }

  /* v293 — 연락처·전화번호 질문은 길안내가 아니라 렉카연대 연락처·저장 안내로 바로 응답 */
  if (/^(?:연락처|전화번호|번호|대표번호|상황실\s*번호|내\s*연락처|연락처\s*(?:알려|보여|저장|백업))/.test(low.replace(/[.!?]/g, '').trim())) {
    awaiting = '';
    var bCt = addBub('ai', ' 렉카연대 연락처 안내\n• 대표번호: 1599-4984\n• 콜센터 · 상황실: 010-4949-1079\n• 관리자 직통: 010-8753-4982');
    if (bCt) {
      var barCt = document.createElement('div');
      barCt.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;';
      var a1 = document.createElement('a'); a1.href = 'tel:15994984'; a1.textContent = ' 1599-4984 전화';
      a1.style.cssText = 'padding:8px 12px;border-radius:10px;background:#ef4444;color:#fff;font-weight:800;font-size:12.5px;text-decoration:none;';
      var a2 = document.createElement('a'); a2.href = 'tel:01049491079'; a2.textContent = ' 상황실 010-4949-1079';
      a2.style.cssText = 'padding:8px 12px;border-radius:10px;background:#0f766e;color:#fff;font-weight:800;font-size:12.5px;text-decoration:none;';
      var bVcf = document.createElement('button'); bVcf.type = 'button'; bVcf.textContent = ' 연락처 저장(.vcf)';
      bVcf.style.cssText = 'padding:8px 12px;border:none;border-radius:10px;background:#1d4ed8;color:#fff;font-weight:800;font-size:12.5px;cursor:pointer;';
      bVcf.onclick = function () { try { if (typeof rkDownloadContactVcf === 'function') rkDownloadContactVcf(); } catch (ev) {} };
      barCt.appendChild(a1); barCt.appendChild(a2); barCt.appendChild(bVcf);
      bCt.appendChild(barCt);
    }
    return;
  }

  /* v50(#25286 · #25289 · #25290 · #25302) — 견인·요금 같은 기존 의도가 없이 장소 이름만
     단독으로 말했으면(학교·역·시청·터미널·병원·공원 …) 일반 검색 대신 '길 안내 해 드릴까요?' 창 */
  /* v512 — '안산병원'처럼 특정 장소만 말하면 사진·주소·전화·미니 지도 카드를 먼저 */
  try { if (rkPlaceOnlyAsk(text)) { awaiting = ''; return; } } catch (ePo) {}
  var rkPlaceAsk = naviPlaceNameOnly(String(text || ''));
  if (rkPlaceAsk && rkPlaceAsk.strong) { awaiting = ''; naviPlaceConfirm(rkPlaceAsk); return; }

  /* v51(#25561) — '추천해 줘' 한 마디: 직전에 검색한 업종 | 장소로 지도(리뷰순) 안내,
     직전 키워드가 없으면 어떤 업종을 추천할지 되묻는다. (아무 주변 장소로 새지 않게) */
  var rkRec = rkRecommendOnly(String(text || ''));
  if (rkRec) { awaiting = ''; replyRecommend(rkRec.kw); return; }

  /* v291·v302 — 모든 음성·텍스트 경로 공통: '사진 / 카메라' 말하면 카메라·사진 판독 창 바로 열기 */
  if (/^(?:사진|카메라|사진\s*(?:찍기|찍어|열어|열기|실행|판독|분석)|카메라\s*(?:열어|열기|실행|켜|켜줘|화면))$/.test(low.replace(/[.!?]/g, '').trim())) {
    awaiting = '';
    if (typeof window.openVisionSheet === 'function') window.openVisionSheet();
    say('카메라 실행했습니다. 필요한 것이 있으면 말씀해 주세요.');
    return;
  }

  /* v303 — '표준요금계산서' 말하면 계산서 페이지 열고 간결히 안내 */
  if (/^(?:표준\s*요금\s*계산서|요금\s*계산서|계산서)\s*(?:열어|열기|실행|페이지)?(?:\s*줘|\s*주세요)?$/.test(low.replace(/[.!?,\s]+/g, ' ').trim())) {
    awaiting = '';
    if (typeof openCalc === 'function') openCalc();
    say('표준요금계산서 페이지를 열어 드렸습니다. 필요한 것이 있으면 말씀해 주세요.');
    return;
  }

  /* v775 — "노래방에서 ○○ 틀어줘"·"레키 노래방 ○○" → 레키 노래방에서 그 곡을 바로 튼다 */
  try {
    if (/노래방/.test(low) && /(틀어|들려|부르|불러|재생|듣고|찾아|검색|열어|켜)/.test(low) && !/주변|근처|어디|가까운|좌표/.test(low) && window.rkKaraokeOpen) {
      var _kkQ = rkWebQ(text);
      awaiting = '';
      if (window.rkKaraokeOpen(_kkQ ? { q: _kkQ } : {})) {
        addBub('ai', _kkQ ? (' 레키 노래방에서 “' + _kkQ + '” 틀어 드릴게요 — 마이크 켜고 부르세요!') : ' 레키 노래방을 열었습니다 — 곡을 말하거나 검색해 주세요.');
        say(_kkQ ? ('레키 노래방에서 ' + _kkQ + ' 준비할게요.') : '레키 노래방을 열었습니다.');
        return;
      }
    }
  } catch (eKK) {}

  /* v290·v303 — 모든 음성·텍스트 경로 공통: '유튜브 / 유튜브 열어 / 유튜브에서 OO 검색' 즉시 이동 */
  if (/유튜브/.test(low) && (/화면|창|열어|열기|실행|켜|검색|사이트|들어가|틀어|보여/.test(low) || /^유튜브[.!?]?$/.test(low.trim()))) {
    awaiting = '';
    /* v775 — 검색어 다듬기: "유튜브 에서 ○○ 검색" → "○○" (조사·끝말 제거) */
    var ytQ2 = rkWebQ(text);
    var ytUrl2 = ytQ2 ? ('https://m.youtube.com/results?search_query=' + encodeURIComponent(ytQ2)) : 'https://m.youtube.com';
    /* v602e — 유튜브는 앱 밖으로 튕겨 나가지 않고 7번 채널 안에서 연다(마이크 끊김 #89947·#89950) */
    var _ytIn3 = false;
    try { _ytIn3 = !!(window.rkTvOpenYt && window.rkTvOpenYt(ytQ2)); } catch (eYtIn3) {}
    if (_ytIn3) {
      addBub('ai', ytQ2 ? ('▶ 유튜브에서 “' + ytQ2 + '” — 7번 채널에서 찾았습니다. 카드를 톡 누르면 앱 안에서 바로 재생됩니다.')
        : '▶ 유튜브 7번 채널을 열었습니다 — 앱 밖으로 나가지 않아 레키가 계속 듣습니다.');
      say('유튜브 7번 채널에서 열었습니다. 필요한 것이 있으면 말씀해 주세요.');
      return;
    }
    var bYt2 = addBub('ai', ytQ2 ? ('▶ 유튜브에서 “' + ytQ2 + '” 검색을 바로 열어요.') : '▶ 유튜브 영상을 확인하세요. 필요한 것이 있으면 말씀해 주세요.');
    if (bYt2) {
      var aYt2 = document.createElement('a');
      aYt2.href = ytUrl2;
      aYt2.textContent = ytQ2 ? ('▶ 유튜브 “' + ytQ2 + '” 열기') : '▶ 유튜브 바로 열기';
      aYt2.style.cssText = 'display:inline-block;margin-top:8px;padding:10px 16px;border-radius:10px;background:#dc2626;color:#fff;font-weight:800;font-size:14px;text-decoration:none;';
      bYt2.appendChild(document.createElement('br'));
      bYt2.appendChild(aYt2);
    }
    say('유튜브 영상을 확인하세요. 필요한 것이 있으면 말씀해 주세요.');
    try { window.location.href = ytUrl2; } catch (eYtOp2) {}
    return;
  }

  /* v289 — 모든 음성·텍스트 경로 공통: '네이버 화면 열어 / 네이버 검색 / 네이버에서 OO 검색' 즉시 이동 */
  if (/네이버/.test(low) && !/지도/.test(low) && (/화면|창|열어|열기|실행|켜|검색|사이트|들어가/.test(low) || /^네이버[.!?]?$/.test(low.trim()))) {
    awaiting = '';
    /* v775 — 검색어 다듬기: "네이버에서 ○○ 노래 검색" → "○○ 노래" */
    var nvQ2 = rkWebQ(text);
    var nvUrl2 = nvQ2 ? ('https://search.naver.com/search.naver?query=' + encodeURIComponent(nvQ2)) : 'https://m.naver.com';
    var bNv2 = addBub('ai', nvQ2 ? (' 네이버에서 “' + nvQ2 + '” 검색을 바로 열어요.') : ' 네이버를 바로 열어요.');
    if (bNv2) {
      var aNv2 = document.createElement('a');
      aNv2.href = nvUrl2;
      aNv2.textContent = nvQ2 ? (' 네이버 “' + nvQ2 + '” 열기') : ' 네이버 바로 열기';
      aNv2.style.cssText = 'display:inline-block;margin-top:8px;padding:10px 16px;border-radius:10px;background:#03c75a;color:#fff;font-weight:800;font-size:14px;text-decoration:none;';
      bNv2.appendChild(document.createElement('br'));
      bNv2.appendChild(aNv2);
    }
    try { window.location.href = nvUrl2; } catch (eNvOp2) {}
    return;
  }

  /* 주변 장소 | 일반 검색 — '내 위치 주변 커피숍', '근처 편의점', 'OO 찾아줘', 'OO 검색해줘'
     (견인 | 요금 | 출장정비 | 수리업체 | 내 위치 조회 같은 전용 흐름은 그대로 두고 그 밖의 검색만 맡는다) */
  var srch = searchAsk(low);
  if (srch) { awaiting = ''; replySearch(srch); return; }

  /* 내 위치 확인(조회만) — 문자 전송 없이 좌표 | 지도 안내. 다른 시설 위치를 묻는 질문은 검색에 맡긴다 */
  if (/위치|어디야|어디인지|어디에 있|여기 어디/.test(low)
      && !/문자|전송|보내|발송|접수/.test(low) && !/요금|얼마|비용|견적/.test(low)
      && !/시청|구청|주민센터|병원|의원|약국|은행|경찰|소방|공사|공단|학교|식당|카페|매장|가게|업체|호텔|모텔|마트|편의점|주유소|정비소|공업사|관공서/.test(low)) {
    awaiting = '';
    var rkLocBub = addBub('ai', '현재 위치를 확인하고 있습니다. 잠시만 기다려 주세요.');
    findMyLocation(function (ok) {
      if (ok) {
        /* v51(#25633) — 로딩 안내는 위치 카드로 바뀌면 지운다 */
        try { if (rkLocBub && rkLocBub.parentNode) rkLocBub.parentNode.removeChild(rkLocBub); } catch (e) {}
        addBubLoc(lastLat, lastLng, lastAcc);
        say('현재 내 위치를 확인했습니다. 필요한 것이 있으면 말씀해 주세요.');
        highlightSms(6000);
      } else {
        reply('위치 권한이 꺼져 있어 확인하지 못했어요. 휴대폰 설정에서 이 페이지의 위치 권한을 허용해 주시면 바로 확인해 드립니다.');
      }
    });
    return;
  }

  /* 내 위치 문자 */
  if (/위치|문자|전송|보내/.test(low) && !/요금|얼마|비용|견적/.test(low)) {
    awaiting = '';
    reply('현재 위치를 확인해서 010-4949-1079로 문자를 보내드립니다. 잠시만 기다려 주세요.');
    setTimeout(function () { sendSmsNow(); }, 1200);
    return;
  }

  /* 전화 연결 — 렉카연대 상담 전화일 때만. 다른 업체 | 기관 전화번호를 묻는 일상 질문은 가로채지 않는다 */
  if (/전화|통화|콜|연결|걸어/.test(low)
      && !/시청|구청|주민센터|병원|의원|약국|은행|경찰|소방|공사|공단|학교|식당|카페|매장|가게|업체|호텔|모텔|마트|편의점|주유소|정비소|공업사|관공서/.test(low)) {
    awaiting = '';
    var direct = /010|직통|휴대폰/.test(low);
    reply(direct
      ? '현장 직통 010-4949-1079로 바로 연결합니다. 전화가 열리지 않으면 화면의 버튼을 눌러 주세요.'
      : '대표 접수 1599-4984로 바로 연결합니다. 24시간 받습니다.');
    setTimeout(function () {
      window.location.href = direct ? 'tel:01049491079' : 'tel:15994984';
    }, 1000);
    return;
  }

  /* 견인요금 계산기 열기 */
  if (/계산기|계산해|계산\s*좀|요금\s*계산|견적\s*계산|직접\s*계산/.test(low)) {
    awaiting = '';
    openCalculator();
    reply('상세 안내 안의  예상 견인요금 계산기를 열었어요. 구간 | 거리 | 적재 | 할증 조건만 고르면 국토교통부 표준요금표로 바로 계산되고, 내역 복사 | PNG 저장 | 공유(팩스 | 카톡) | 문자 | 메일 보내기까지 됩니다.');
    return;
  }

  /* 구난 | 인양 1차 문의 — 상황 | 차종이 아직 없으면 먼저 묻는다 */
  if (needRecoverAsk(low)) {
    awaiting = '';
    replyRecoverAsk();
    return;
  }

  /* 견인 거리(km)를 말하면 직전 차종/구간에 대고 전체 요금을 합산한다 */
  var distKm = parseKm(low);
  var tierMem = window._lastQuoteTier || 0;
  if (distKm) {
    if (sec || tierMem) {
      awaiting = '';
      pendingKm = 0;
      /* 구난은 거리와 무관한 구난장비 요금 — 견인 요금표로 새지 않게 (#24142) */
      if (rescue || priceRescue) { priceRescue = false; replyRescueFee(sec || tierMem, risk, low); return; }
      replyFeeKm(sec || tierMem, distKm, low, risk, crane);
      return;
    }
    if (/견인|요금|비용|얼마|이동|거리|km|킬로/.test(low)) {
      pendingKm = distKm;
      awaiting = 'price';
      reply('견인 거리 ' + (Math.round(distKm * 10) / 10) + 'km로 접수했습니다. 차종(톤수)을 알려 주시면 전체 요금과 할증까지 바로 합산해 안내해 드립니다.');
      return;
    }
  }

  /* 요금 */
  if (/요금|비용|얼마|견적|가격|돈|할증|비싸|싸|요금표/.test(low)) {
    if (sec) { awaiting = ''; var km1 = pendingKm; pendingKm = 0; if (rescue) { replyRescueFee(sec, risk, low); return; } if (km1) replyFeeKm(sec, km1, low, risk, crane); else replyFee(sec, crane, risk, low); return; }
    if (carTouched) { awaiting = ''; if (rescue) { replyRescueFee(CAR_SEC[pickedCar] || 1, risk, low); return; } replyFee(CAR_SEC[pickedCar] || 1, crane, risk, low); return; }
    if (rescue) priceRescue = true;   /* 차종을 답하면 구난 요금으로 이어진다 */
    askCar(crane ? ' ' + EQUIP_FEE_NOTE : '', crane);
    return;
  }

  if (sec && awaiting === 'price') {
    awaiting = '';
    var km2 = pendingKm;
    pendingKm = 0;
    if (rescue || priceRescue) { priceRescue = false; replyRescueFee(sec, risk, low); return; }
    if (km2) replyFeeKm(sec, km2, low, risk, crane || priceCrane);
    else replyFee(sec, crane || priceCrane, risk, low);
    priceCrane = false;
    return;
  }

  if (sec) {
    awaiting = '';
    if (rescue) { replyRescueFee(sec, risk, low); return; }
    replyFee(sec, crane, risk, low);
    return;
  }

  /* 고속도로 본선 | 적재 | 위험지역 등 사전 협의 조건 */
  if (risk.length) {
    awaiting = '';
    var craneLine = /구난|전복|전도|크레인|윈치/.test(low)
      ? '사고 | 구난 현장은 안전 확보가 먼저이고 크레인 | 윈치 등 맞는 장비로 출동합니다. 특수장비 | 제작장비로 구난할 때는 기본 견인 | 구난 요금과 별도로 구난장비 사용료가 발생합니다. ' : '';
    reply(craneLine + '말씀하신 조건은 표준요금에 추가 반영될 수 있습니다. ' + risk.join(' ')
      + ' ' + ITEMIZE_NOTE + ' 현장 상황을 확인한 뒤 사전 협의로 금액을 확정해 드리고, 전문 상담 ' + EXPERT + '로도 바로 안내받으실 수 있습니다.');
    return;
  }

  /* 사고 | 구난 */
  if (crane) {
    awaiting = '';
    reply('사고 | 구난 현장은 안전 확보가 먼저입니다. 차종과 위치를 알려 주시면 크레인 | 윈치 등 맞는 장비로 출동합니다. 구난 | 특수장비 | 현장 특이사항이 있는 경우에는 현장 확인 후 사전 협의로 요금을 진행합니다.'
      + ' ' + EQUIP_FEE_NOTE
      + ' ' + RECOVER_NOTE + ' ' + ITEMIZE_NOTE
      + ' ' + PHOTO_TIP
      + ' 전문 상담은 렉카연대 회장 직통 ' + EXPERT + '로 연결해 드립니다.', PHOTO_TIP);
    return;
  }

  /* v293 — 끝낱말(역·병원·학교·공원 등)이 없는 일반 단어는 길 안내 확인 창으로 넘기지 않는다 */

  if (/안녕|반가|하이/.test(low)) {
    awaiting = '';
    reply('안녕하세요, 렉카연대입니다. 요금 | 출동 | 위치 | 상담 등 모든 것을 도와드릴 수 있어요.');
    return;
  }

  awaiting = '';
  /* v76 — 규칙으로 잡히지 않은 자유로운 대화·복합 맥락·모호한 표현은 레키 두뇌가 답한다.
     Worker 가 실패·타임아웃·잔액소진이면 그 안에서 조용히 아래 v75 답변으로 넘어간다(에러 표시 없음). */
  if (rkAiAsk(text, low)) return;
  /* v81 — 레키 가 꺼져 있거나 못 쓸 때도 '못 알아들은 말'로 남긴다 */
  try { rkLearnLog('unmatched', text, 'rule', rkLearnCtx()); } catch (eLg3) {}
  /* 본업(자동차) 질문만 상세 안내, 그 밖의 일상 질문은 묻는 것만 짧게 답한다 */
  if (isBizAsk(low)) replyVersatile(low);
  else replyLife(low);
}