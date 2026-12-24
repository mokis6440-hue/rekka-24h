/* m56854 — index.html L56854 에서 분리 (v621) */
var CN_TRUCK_KEY = 'rk_consent_truck_v1';
var cnSigCanvas = null;
var cnSigAt = '';
var cnRec = {mr: null, chunks: [], mime: '', blob: null, url: '', startedAt: 0, endedAt: '', said: '',
             sr: null, srRestart: 0, noteTag: '', cNoteTag: '', timer: null};
function cnEl(id) { return document.getElementById(id); }
function rkConsentLeave() {
  try { if (cnRec.mr && cnRec.mr.state !== 'inactive') consentRecStop(); } catch (e) {}
  var ss = cnEl('sign-sheet');
  if (ss && !ss.hidden) closeSignPad();
  var dp = cnEl('doc-pick-sheet');
  if (dp && !dp.hidden) closeDocPick();
}
window.rkConsentLeave = rkConsentLeave;
function cnVal(id) { var e = cnEl(id); return e ? String(e.value == null ? '' : e.value).trim() : ''; }
function cnSet(id, v) { var e = cnEl(id); if (e && v != null) e.value = String(v); }
function cnEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function cnP2(n) { return (n < 10 ? '0' : '') + n; }
function cnStamp(d) {
  d = d || new Date();
  return d.getFullYear() + '-' + cnP2(d.getMonth() + 1) + '-' + cnP2(d.getDate()) +
         ' ' + cnP2(d.getHours()) + ':' + cnP2(d.getMinutes());
}
function cnStampSec(d) {
  d = d || new Date();
  return cnStamp(d) + ':' + cnP2(d.getSeconds());
}
function cnDur(ms) {
  var s = Math.max(0, Math.round(ms / 1000));
  return Math.floor(s / 60) + ':' + cnP2(s % 60);
}
function consentState(msg, err) {
  var el = cnEl('cs-state');
  if (!el) return;
  el.textContent = msg || '';
  el.className = 'calc-state' + (err ? ' err' : '');
  if (msg) {
    if (el._t) { clearTimeout(el._t); el._t = 0; }
    el._t = setTimeout(function () { el.textContent = ''; el._t = 0; }, 7000);
  }
}
function openDocPick() {
  var box = cnEl('doc-pick-sheet');
  if (!box) return;
  try { rkCloseOtherSheets(''); } catch (e) {}
  box.hidden = false;
  if (window.__rkStat) { try { window.__rkStat('docpick_open', '문서'); } catch (e) {} }
}
function closeDocPick() {
  var box = cnEl('doc-pick-sheet');
  if (box) box.hidden = true;
}
function docPickRun(kind) {
  closeDocPick();
  if (kind === 'consent') { openConsent(); return; }
  try { openCalculator(); } catch (e) {}
  if (window.__rkStat) { try { window.__rkStat('docpick_calc', '요금'); } catch (e) {} }
}
function rkDocBizOpen() {
  try { openCalculator(); } catch (e) {}
  setTimeout(function () {
    var d = calcGet('calc-biz-bar');
    if (!d) return;
    try { rkBizPushHist(); } catch (e0) {}
    try { bizFillOne('bz2-', bizLoad() || {}); } catch (e1) {}
    try { d.open = true; } catch (e2) {}
    calcScrollTo(d, 'start');
    /* v535 — 위에 붙은 분홍 머리글(계산기 제목·닫기)에 가리지 않게 한 칸 더 올린다 */
    setTimeout(function () {
      try {
        var box = d.closest ? d.closest('.fv-body') : null;
        if (box) box.scrollTop = Math.max(0, box.scrollTop - 92);
      } catch (e3) {}
    }, 560);
  }, 360);
}
function openDocImgPick() {
  var box = cnEl('doc-img-sheet');
  if (!box) return;
  try { rkCloseOtherSheets(''); } catch (e) {}
  box.hidden = false;
  if (window.__rkStat) { try { window.__rkStat('docimg_open', '문서'); } catch (e) {} }
}
function closeDocImgPick() {
  var b = cnEl('doc-img-sheet');
  if (b) b.hidden = true;
}
function rkCalcHasDraft() {
  function v(id) { var e = calcGet(id); return e ? String(e.value || '').replace(/^\s+|\s+$/g, '') : ''; }
  if (v('c-model') || v('c-car') || v('c-route') || v('c-note')) return true;
  if (v('c-km') && v('c-km') !== '10') return true;
  if (v('c-sec') && v('c-sec') !== '1') return true;
  if (v('c-load') && v('c-load') !== '0') return true;
  var chk = ['c-night', 'c-holi', 'c-special', 'c-eq-crane', 'c-eq-win', 'c-dolly'], i;
  for (i = 0; i < chk.length; i++) { var c = calcGet(chk[i]); if (c && c.checked) return true; }
  return false;
}
function docImgRun(kind) {
  closeDocImgPick();
  if (kind === 'consent') {
    var has = false;
    try {
      has = !!(cnVal('cn-car') || cnVal('cn-owner') || cnVal('cn-place')
        || (typeof cnSigCanvas !== 'undefined' && cnSigCanvas));
    } catch (e) {}
    setTimeout(function () {
      try { openConsent(); } catch (e0) {}
      if (has) setTimeout(function () { try { consentPngOpen('save'); } catch (e1) {} }, 900);
      else { try { setToast('아직 작성된 구난동의서가 없어요. 사고 차량·차주를 적고 서명을 받은 뒤 이미지로 만들 수 있습니다.'); } catch (e2) {} }
    }, 60);
    return;
  }
  var draft = false;
  try { draft = rkCalcHasDraft(); } catch (e) {}
  setTimeout(function () {
    try { openCalculator(); } catch (e0) {}
    if (draft) setTimeout(function () { try { calcShowPreview('save'); } catch (e1) {} }, 1000);
    else { try { setToast('아직 작성된 계산서가 없어요. 차종·거리를 넣으면 그 자리에서 이미지로 만들어 드립니다.'); } catch (e2) {} }
  }, 60);
}
function openConsent() {
  var box = cnEl('consent-box');
  if (!box) return false;
  try { if (window.rkIdleTip) window.rkIdleTip('consent'); } catch (eTipS) {}
  /* 기본값 — v55(#26302) 열 때마다 구난 일시를 지금으로 (손으로 고친 값은 그대로 둔다) */
  try {
    var nowAuto = new Date();
    var dAuto = nowAuto.getFullYear() + '-' + cnP2(nowAuto.getMonth() + 1) + '-' + cnP2(nowAuto.getDate());
    var tAuto = cnP2(nowAuto.getHours()) + ':' + cnP2(nowAuto.getMinutes());
    var wasAuto = !!(cnAutoStamp && ((cnVal('cn-date') + '|' + cnVal('cn-time')) === cnAutoStamp));
    if (!cnVal('cn-date') || !cnVal('cn-time') || wasAuto) {
      cnSet('cn-date', dAuto);
      cnSet('cn-time', tAuto);
      cnAutoStamp = dAuto + '|' + tAuto;
    }
  } catch (e) {}
  var tk = '';
  try { tk = localStorage.getItem(CN_TRUCK_KEY) || ''; } catch (e) { tk = ''; }
  if (tk && !cnVal('cn-truck')) cnSet('cn-truck', tk);
  try { bizFillOne('bz3-', bizLoad() || {}); } catch (e) {}
  consentBizView();
  consentPullCalc(true);              /* 빈 칸만 계산서 내역으로 채운다 */
  /* v55(#26291) — 사고 장소가 비어 있으면 현재 위치(주소), 기상 상태도 자동 */
  try { consentAutoFill(); } catch (e) {}
  consentRefresh();
  try { rkCloseOtherSheets(''); } catch (e) {}
  try { rkOpenSection(box); } catch (e) {}
  var ti = document.getElementById('fv-title');
  if (ti) ti.textContent = ' 구난동의서';
  setTimeout(function () {
    var fb = document.getElementById('fv-body');
    if (fb) fb.scrollTop = 0;
  }, 140);
  if (window.__rkStat) { try { window.__rkStat('consent_open', '구난동의서'); } catch (e) {} }
  return true;
}
function consentFromCalc() {
  consentPullCalc(false, true);
  openConsent();
  consentState('계산서 내역을 그대로 넣었습니다. 차주 서명과 현장 동의 녹음을 받아 주세요.');
}
function cnCalcTouched() {
  var ids = ['c-model', 'c-car', 'c-route', 'c-note', 'c-etc-cost', 'c-store-days', 'c-hb'], i;
  for (i = 0; i < ids.length; i++) {
    var el = calcGet(ids[i]);
    var v = el ? String(el.value || '').trim() : '';
    if (v && v !== '0') return true;
  }
  var km = calcGet('c-km');
  if (km && String(km.value || '').trim() !== '' && String(km.value).trim() !== '10') return true;
  var sec = calcGet('c-sec');
  if (sec && String(sec.value) !== '1') return true;
  var load = calcGet('c-load');
  if (load && String(load.value) !== '0') return true;
  var chk = ['c-night', 'c-holi', 'c-hwy', 'c-wx', 'c-special', 'c-safe', 'c-dolly', 'c-eq-crane', 'c-eq-win'];
  for (i = 0; i < chk.length; i++) {
    var c = calcGet(chk[i]);
    if (c && c.checked) return true;
  }
  return false;
}
function consentPullCalc(onlyEmpty, force) {
  var r = null, filled = [];
  try { r = calcData(); } catch (e) { return false; }
  if (!r) return false;
  /* 계산서를 아직 쓰지 않았으면(기본값뿐) 동의서를 72,200원 같은 기본값으로 채우지 않는다 */
  if (!force && !cnCalcTouched()) { consentRefresh(); return false; }
  function put(id, v, label) {
    if (!v) return;
    if (onlyEmpty && cnVal(id)) return;
    if (String(cnVal(id)) === String(v)) return;
    cnSet(id, v);
    filled.push(label);
  }
  put('cn-car', r.carNo, '차량번호');
  put('cn-place', r.route, '사고 장소');
  /* 일자 | 시각 */
  var dEl = calcGet('c-date'), tEl = calcGet('c-time');
  if (dEl && dEl.value) put('cn-date', dEl.value, '구난 일자');
  if (tEl && tEl.value) put('cn-time', tEl.value, '구난 시각');
  /* 요금 세부 내역 */
  var lines = [], rows = calcRows(r), i;
  for (i = 0; i < rows.length; i++) {
    var row = rows[i];
    if (row.k === '견인·구난 일자' || row.k === '차량번호') continue;
    if (/없음/.test(String(row.v))) continue;
    lines.push(row.k + ': ' + row.v);
  }
  /* v588b(#84097) — calcRows()가 장비 내역을 'k | 별도'로 이미 넣으므로 여기서 또 넣지 않는다
     (구난동의서 요금 내역에 크레인·윈치가 두 번 찍히던 중복 제거) */
  if (lines.length) put('cs-fee', lines.join('\n'), '요금 내역');
  if (r.totalWithEq > 0) put('cs-total', r.totalWithEq, '총액');
  put('cn-note', r.note, '비고');
  consentRefresh();
  return filled.length > 0;
}
function consentBizView() {
  var el = cnEl('cs-biz-view');
  if (!el) return;
  var b = null;
  try { b = bizLoad(); } catch (e) { b = null; }
  var out = [];
  if (b && (b.name || b.no || b.ceo || b.addr || b.tel)) {
    var head = '<b>' + cnEsc(b.name || '렉카연대') + '</b>' + (b.ceo ? ' · 대표 ' + cnEsc(b.ceo) : '');
    out.push('<span>' + head + '</span>');
    if (b.no) out.push('<span>사업자등록번호 ' + cnEsc(b.no) + '</span>');
    var tr = [];
    if (b.type) tr.push('업태 ' + cnEsc(b.type));
    if (b.item) tr.push('종목 ' + cnEsc(b.item));
    if (tr.length) out.push('<span>' + tr.join(' | ') + '</span>');
    if (b.addr) out.push('<span>소재지 ' + cnEsc(b.addr) + '</span>');
    var tail = [];
    if (b.mgr) tail.push('담당 ' + cnEsc(b.mgr));
    if (b.tel) tail.push(cnEsc(b.tel));
    if (tail.length) out.push('<span>' + tail.join(' · ') + '</span>');
  } else {
    out.push('<span class="cs-biz-empty">아직 입력한 사업자 정보가 없습니다. 아래에서 입력하면 이 동의서와 PNG에 상호·대표자·사업자등록번호·직인이 그대로 들어갑니다. (이 폰에만 저장)</span>');
  }
  el.innerHTML = out.join('');
}
function consentBizToggle() {
  var f = cnEl('cs-biz-form');
  var btn = cnEl('cs-biz-edit');
  if (!f) return;
  if (f.hidden) {
    try { bizFillOne('bz3-', bizLoad() || {}); } catch (e) {}
    f.hidden = false;
    if (btn) btn.textContent = ' 업체 정보 접기';
    setTimeout(function () { try { f.scrollIntoView({block: 'center'}); } catch (e) {} }, 40);
  } else {
    f.hidden = true;
    if (btn) btn.textContent = ' 업체 정보 입력 | 수정';
  }
}
function consentBizSave() {
  var v = bizCollect('bz3-'), any = false, k;
  for (k in v) { if (v.hasOwnProperty(k) && v[k]) { any = true; break; } }
  var st = cnEl('bz3-state');
  if (!any) {
    if (st) st.textContent = '입력한 값이 없습니다.';
    return;
  }
  /* v55 — 출동 업체 등록의 구난형 차량번호·활동지역·보유 톤수는 함께 남긴다 */
  var prevB = {};
  try { prevB = bizLoad() || {}; } catch (e) { prevB = {}; }
  ['truck', 'area', 'ton'].forEach(function (ek) { if (prevB[ek] && !v[ek]) v[ek] = prevB[ek]; });
  try {
    localStorage.setItem(BIZ_KEY, JSON.stringify(v));
    if (v.truck) { try { localStorage.setItem('rk_consent_truck_v1', String(v.truck).replace(/\s+/g, '').slice(0, 16)); } catch (e) {} }
    if (st) st.textContent = '저장했어요 | 이 폰에만 보관합니다.';
  } catch (e) {
    if (st) st.textContent = '이 브라우저에서는 저장이 안 돼요. 시크릿 모드를 끄고 다시 해 주세요.';
    return;
  }
  try { bizFillForm(); } catch (e) {}
  consentBizView();
  consentRefresh();
  try { calcRender(); } catch (e) {}
  setToast('사업자 정보를 저장했어요. 동의서와 PNG에 바로 반영됩니다.');
}
function consentBizName() {
  var n = '';
  try { n = bizGet('name'); } catch (e) { n = ''; }
  return n || '렉카연대';
}
function consentAgreeText() {
  return '상기인은 위 차량의 구난을 위해 ' + consentBizName()
    + ' 업체에서 구난하는 것에 동의하며, 현장 여건(특수작업·장비·대기·적재물 수습 등)에 따라 '
    + '국토교통부 표준요금 외에 추가적인 요금이 발생될 수 있음을 안내받았고, 이 추가 요금에 대해 동의합니다.';
}
function cnTotalNum() {
  var n = Number(String(cnVal('cs-total')).replace(/[^\d]/g, ''));
  if (!(n > 0) && cnVal('cs-fee')) {
    try { var r = calcData(); n = r.totalWithEq || r.total || 0; } catch (e) { n = 0; }
  }
  return n;
}
function consentBrief() {
  var bits = [], i;
  try {
    var r = calcData();
    if (r.carModel) bits.push(r.carModel);
    if (r.km > 0) bits.push('편도 ' + kmTxt(r.km) + 'km 견인');
    if (r.hbN) bits.push('하체작업 ' + r.hbN + '건');
    for (i = 0; i < (r.adjs || []).length; i++) {
      bits.push(String(r.adjs[i].k).replace(/\s*할증\s*\d+%/g, '').replace(/\s+/g, ' ').trim());
    }
    if (r.equip) bits.push('구난장비');
  } catch (e) {}
  if (!bits.length) {
    var lines = String(cnVal('cs-fee') || '').split('\n');
    for (i = 0; i < lines.length && bits.length < 3; i++) {
      var ln = String(lines[i] || '').trim();
      if (!ln) continue;
      var m = ln.match(/^([^:：]{2,24})[:：]/);
      if (m) bits.push(String(m[1]).replace(/\(.*?\)/g, '').trim());
    }
  }
  var tx = bits.length ? bits.join(' · ') : '현장 구난 작업';
  return tx.length > 58 ? tx.slice(0, 56) + '…' : tx;
}
function consentNoticeHtml() {
  var total = cnTotalNum();
  var tot = total ? won0(total) : '○○원';
  var brief = cnEsc(consentBrief());
  return '“구난 작업 및 ' + brief + ' 총 비용 <b>' + tot + '</b>에 동의하십니까?”<br>'
    + '“국토교통부 표준요금 외에 현장 여건(특수작업·장비·대기·적재물 수습 등)에 따라 '
    + '추가 요금이 발생할 수 있으며, 총 비용 <b>' + tot + '</b>에 동의하십니까?”';
}
function consentRefresh() {
  var nt = cnEl('cs-notice');
  if (nt) nt.innerHTML = consentNoticeHtml();
  var ag = cnEl('cs-consent-text');
  if (ag) ag.innerHTML = cnEsc(consentAgreeText()).replace(cnEsc(consentBizName()), '<b>' + cnEsc(consentBizName()) + '</b>');
}
var cnAutoStamp = '';
var cnWxAt = 0;
function consentLocAuto() {
  if (cnVal('cn-place')) return false;
  var t = '';
  try { t = phLocText(); } catch (e) { t = ''; }
  if (t) { cnSet('cn-place', t); return true; }
  try {
    phGeoQuiet(function (ok) {
      if (!ok || cnVal('cn-place')) return;
      var v = '';
      try { v = phLocText(); } catch (e) { v = ''; }
      if (v) { cnSet('cn-place', v); consentState('현재 위치를 사고 장소에 자동으로 넣었습니다.'); }
    });
  } catch (e) {}
  return false;
}
function consentWeatherRefresh() {
  var inp = cnEl('cn-weather');
  var hint = cnEl('cn-weather-now');
  var k = {lat: '', lng: ''};
  try { k = wmKnown() || k; } catch (e) {}
  if (!k.lat || !k.lng) {
    if (inp && !inp.value) inp.value = '';
    if (hint) hint.textContent = '위치를 확인하면 자동으로 채웁니다';
    try { consentLocAuto(); } catch (e) {}
    try {
      phGeoQuiet(function (ok) {
        if (!ok) { if (hint) hint.textContent = '위치 권한을 허용하면 자동으로 채웁니다'; return; }
        consentWeatherRefresh();
      });
    } catch (e) {}
    return;
  }
  if (hint) hint.textContent = '기상을 확인하고 있어요…';
  try {
    wxQuery(k.lat, k.lng, function (w) {
      var t = '';
      try { t = wxText(); } catch (e) { t = ''; }
      if (!t && w) t = String((w.temp == null ? '' : w.temp + '°C')) + ' ' + (w.label || '');
      if (inp && t) inp.value = t.replace(/\s+/g, ' ').trim();
      if (hint) {
        if (t) {
          var d = new Date();
          hint.textContent = '지금 ' + cnP2(d.getHours()) + ':' + cnP2(d.getMinutes()) + ' 기준 · 자동';
        } else {
          hint.textContent = '기상을 확인하지 못했어요 — 직접 적어 주세요';
        }
      }
      consentRefresh();
    });
  } catch (e) {
    if (hint) hint.textContent = '기상을 확인하지 못했어요';
  }
}
function consentAutoFill() {
  try { consentLocAuto(); } catch (e) {}
  try { consentWeatherRefresh(); } catch (e) {}
}
function consentLocFill() {
  var t = '';
  try { t = phLocText(); } catch (e) { t = ''; }
  if (t) {
    cnSet('cn-place', t);
    consentState('현재 위치를 사고 장소에 넣었습니다.');
    return;
  }
  consentState('현재 위치를 확인하고 있어요…');
  try {
    phAskGeo(function (ok) {
      var v = '';
      try { v = phLocText(); } catch (e) {}
      if (ok && v) { cnSet('cn-place', v); consentState('현재 위치를 사고 장소에 넣었습니다.'); }
      else consentState('위치를 확인하지 못했어요. 사고 장소를 직접 적어 주세요.', true);
    });
  } catch (e) {
    consentState('위치를 확인하지 못했어요. 사고 장소를 직접 적어 주세요.', true);
  }
}
var sg = {drawing: false, dirty: false, last: null, w: 0, h: 0, bound: false};
function openSignPad() {
  var box = cnEl('sign-sheet');
  if (!box) return;
  box.hidden = false;
  document.body.classList.add('sign-open');
  var g = cnEl('sign-guide');
  if (g) g.textContent = '손가락으로 크게 서명해 주세요. 서명판 안에서만 그려지고, 페이지는 움직이지 않습니다.';
  setTimeout(function () { signSetup(); }, 70);
}
function closeSignPad() {
  var box = cnEl('sign-sheet');
  if (box) box.hidden = true;
  document.body.classList.remove('sign-open');
}
function signSetup() {
  var cv = cnEl('sign-canvas'), stage = cnEl('sign-stage');
  if (!cv || !stage) return;
  var w = stage.clientWidth, h = stage.clientHeight;
  if (!(w > 0 && h > 0)) { setTimeout(signSetup, 120); return; }
  var dpr = Math.min(window.devicePixelRatio || 1, 3);
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  var x = cv.getContext('2d');
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.clearRect(0, 0, w, h);
  x.lineCap = 'round';
  x.lineJoin = 'round';
  x.strokeStyle = '#14121c';
  x.lineWidth = 3.4;
  sg.w = w; sg.h = h; sg.dirty = false; sg.last = null; sg.drawing = false;
  if (cnSigCanvas) {                    /* 앞서 받은 서명이 있으면 그대로 다시 그려 둔다 */
    var iw = cnSigCanvas.width, ih = cnSigCanvas.height;
    var k = Math.min((w * 0.86) / iw, (h * 0.62) / ih);
    var dw = iw * k, dh = ih * k;
    x.drawImage(cnSigCanvas, (w - dw) / 2, (h - dh) / 2, dw, dh);
    sg.dirty = true;
  }
  signBind(cv);
}
function signBind(cv) {
  if (sg.bound) return;
  sg.bound = true;
  function pt(ev) {
    var r = cv.getBoundingClientRect();
    var t = (ev.touches && ev.touches[0]) || (ev.changedTouches && ev.changedTouches[0]) || ev;
    return {x: (t.clientX - r.left) * (sg.w / (r.width || 1)),
            y: (t.clientY - r.top) * (sg.h / (r.height || 1))};
  }
  function down(ev) {
    if (ev && ev.preventDefault) ev.preventDefault();
    if (ev && ev.pointerId != null && cv.setPointerCapture) { try { cv.setPointerCapture(ev.pointerId); } catch (e) {} }
    sg.drawing = true;
    sg.last = pt(ev);
    var x = cv.getContext('2d'), p = sg.last;
    x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x + 0.6, p.y + 0.6); x.stroke();
    sg.dirty = true;
  }
  function move(ev) {
    if (!sg.drawing) return;
    if (ev && ev.preventDefault) ev.preventDefault();
    var p = pt(ev), l = sg.last || p;
    var x = cv.getContext('2d');
    x.beginPath();
    x.moveTo(l.x, l.y);
    x.quadraticCurveTo(l.x, l.y, (l.x + p.x) / 2, (l.y + p.y) / 2);
    x.lineTo(p.x, p.y);
    x.stroke();
    sg.last = p;
  }
  function up(ev) {
    if (!sg.drawing) return;
    if (ev && ev.preventDefault) ev.preventDefault();
    sg.drawing = false;
    sg.last = null;
  }
  if (window.PointerEvent) {
    cv.addEventListener('pointerdown', down);
    cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', up);
  } else {
    cv.addEventListener('touchstart', down, {passive: false});
    cv.addEventListener('touchmove', move, {passive: false});
    cv.addEventListener('touchend', up, {passive: false});
    cv.addEventListener('touchcancel', up, {passive: false});
    cv.addEventListener('mousedown', down);
    cv.addEventListener('mousemove', move);
    cv.addEventListener('mouseup', up);
  }
}
function signClear() {
  var cv = cnEl('sign-canvas');
  if (!cv) return;
  var x = cv.getContext('2d');
  x.save();
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.clearRect(0, 0, cv.width, cv.height);
  x.restore();
  sg.dirty = false;
  sg.last = null;
  setToast('서명을 지웠어요. 다시 서명해 주세요.');
}
function signDone() {
  var cv = cnEl('sign-canvas');
  if (!cv || !sg.dirty) { setToast('먼저 서명을 해 주세요.'); return; }
  var x = cv.getContext('2d');
  var img;
  try { img = x.getImageData(0, 0, cv.width, cv.height); } catch (e) { setToast('서명을 저장하지 못했어요.'); return; }
  var d = img.data, W = cv.width, H = cv.height;
  var minX = W, minY = H, maxX = -1, maxY = -1, px, py;
  for (py = 0; py < H; py++) {
    for (px = 0; px < W; px++) {
      if (d[(py * W + px) * 4 + 3] > 12) {
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
      }
    }
  }
  if (maxX < 0) { setToast('먼저 서명을 해 주세요.'); return; }
  var pad = 14;
  minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad);
  maxX = Math.min(W - 1, maxX + pad); maxY = Math.min(H - 1, maxY + pad);
  var w = maxX - minX + 1, h = maxY - minY + 1;
  var out = document.createElement('canvas');
  out.width = w; out.height = h;
  out.getContext('2d').drawImage(cv, minX, minY, w, h, 0, 0, w, h);
  cnSigCanvas = out;
  cnSigAt = cnStampSec();
  var url = '';
  try { url = out.toDataURL('image/png'); } catch (e) { url = ''; }
  var im = cnEl('cs-sign-img');
  if (im && url) { im.src = url; im.hidden = false; }
  var hint = cnEl('cs-sign-hint');
  if (hint) hint.textContent = ' 서명 완료';
  var sub = cnEl('cs-sign-sub');
  if (sub) sub.textContent = cnSigAt + ' · 다시 눌러 고칠 수 있어요';
  var xb = cnEl('cs-sign-x');
  if (xb) xb.hidden = false;
  var box = cnEl('cs-sign');
  if (box) box.classList.add('has');
  closeSignPad();
  consentState('차주 서명을 받았습니다. 이제 구난동의서 이미지로 만들 수 있어요.');
  if (window.__rkStat) { try { window.__rkStat('consent_sign', '구난동의서'); } catch (e) {} }
}
function consentSignClear() {
  cnSigCanvas = null;
  cnSigAt = '';
  var im = cnEl('cs-sign-img');
  if (im) { im.hidden = true; im.removeAttribute('src'); }
  var hint = cnEl('cs-sign-hint');
  if (hint) hint.textContent = ' 차주(운전자) 서명하기';
  var sub = cnEl('cs-sign-sub');
  if (sub) sub.textContent = '누르면 화면 가득 큰 서명판이 열립니다. 손가락으로 크게 서명해 주세요.';
  var xb = cnEl('cs-sign-x');
  if (xb) xb.hidden = true;
  var box = cnEl('cs-sign');
  if (box) box.classList.remove('has');
  consentState('서명을 지웠습니다. 다시 서명받아 주세요.');
}
function cnSpeechCtor() {
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}
function cnRecSupported() {
  return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
}
function cnRecMime() {
  var list = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/aac'];
  if (!window.MediaRecorder) return '';
  if (!window.MediaRecorder.isTypeSupported) return '';
  for (var i = 0; i < list.length; i++) {
    try { if (window.MediaRecorder.isTypeSupported(list[i])) return list[i]; } catch (e) {}
  }
  return '';
}
function cnSaidWrapOpen() {   /* v815h ⑥ — 받아쓰기·저장 글자가 생기면 바깥 래퍼(#cs-rec-said hidden)도 함께 연다 */
  try { var w = document.getElementById('cs-rec-said'); if (w && w.hidden) w.hidden = false; } catch (e0) {}
}
function cnRecLive(html) {
  var el = cnEl('cs-rec-live');
  if (el) el.innerHTML = html || '';
  /* v815k ② — 새로 그린 «녹음 중» 점(●)도 배경 대비를 즉시 다시 판정 */
  try { if (window.__talk && typeof window.__talk.rkDotAutoContrast === 'function') window.__talk.rkDotAutoContrast(); } catch (eDk815k) {}
}
function consentRecToggle() {
  if (cnRec.mr && (cnRec.mr.state === 'recording' || cnRec.mr.state === 'paused')) { consentRecStop(); return; }
  consentRecStart();
}
function consentRecStart() {
  var btn = cnEl('cs-rec-btn');
  /* v824 (#165918) — 녹음 시작 알림음(Web Audio 합성 · 사용자 클릭 안에서 재생 · 막히면 조용히 스킵) */
  try { if (typeof window.rk824Beep === 'function') window.rk824Beep('start'); } catch (eBp0) {}
  cnRec.hadRec = !!cnRec.blob;          /* v55(#26216) — 이미 받은 녹음이 있으면 덮어쓰기 안내 */
  if (!cnRecSupported()) {
    consentState('이 브라우저에서는 녹음이 안 돼요. 핸드폰 기본 녹음 앱으로 녹음하시고, 특이사항 칸에 적어 주세요.', true);
    return;
  }
  consentState('마이크를 열고 있어요…');
  var stream = null;
  navigator.mediaDevices.getUserMedia(rkMicAudio()).then(function (s) {
    stream = s;
    var mime = cnRecMime(), opt = mime ? {mimeType: mime} : null, mr = null;
    try { mr = opt ? new MediaRecorder(stream, opt) : new MediaRecorder(stream); }
    catch (e) {
      try { mr = new MediaRecorder(stream); } catch (e2) { mr = null; }
    }
    if (!mr) {
      try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e3) {}
      consentState('녹음을 시작하지 못했어요. 핸드폰 기본 녹음 앱을 써 주세요.', true);
      return;
    }
    cnRec.chunks = [];
    cnRec.mr = mr;
    cnRec.mime = mr.mimeType || mime || '';
    cnRec.startedAt = Date.now();
    cnRec.endedAt = '';
    cnRec.blob = null;
    cnRec.url = '';
    mr.ondataavailable = function (ev) {
      if (ev && ev.data && ev.data.size) cnRec.chunks.push(ev.data);
    };
    mr.onstop = function () {
      try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
      consentRecSave();
    };
    try { mr.start(1000); } catch (e4) { try { mr.start(); } catch (e5) {} }
    /* v815k ⑥ — 녹음 중 «녹음 중… (누르면 멈춤)» 화면이 핀치 줌 때문에 좌우로 잘려 보이지 않게 100% 로 되돌린다 */
    try { if (window.__talk && typeof window.__talk.dsZoomResetAll === 'function') { window.__talk.dsZoomResetAll(); window.__talkDSRecZoomReset = (window.__talkDSRecZoomReset || 0) + 1; } } catch (eZr815k) {}
    /* v824 (#165902·#165907) — 녹음 중 눈에 확 띄게: 선명한 빨강 ● LIVE 녹음 중 + 경과 시간 */
    if (btn) { btn.classList.add('on'); btn.textContent = '● LIVE 녹음 중 · 누르면 멈춤'; }
    try { document.documentElement.classList.add('rk824-rec-live'); } catch (eRl0) {}
    cnRecLive('<span class="dot"></span><b class="cs-live-tag">● LIVE 녹음 중</b> · <span class="cs-elapsed">0:00</span> · 아래 고지 문구를 읽어 주세요');
    cnRecTick();
    consentState('현장 동의를 녹음하고 있어요. 아래 고지 문구를 차주에게 읽어 주세요.');
    consentRecSpeechStart();
  }).catch(function () {
    consentState('마이크를 열 수 없어요. 주소창의 마이크 허용을 켜고 다시 눌러 주세요.', true);
    if (btn) { btn.classList.remove('on'); btn.textContent = ' 현장 동의 녹음 시작'; }
  });
}
function cnRecTick() {
  if (cnRec.timer) clearInterval(cnRec.timer);
  cnRec.timer = setInterval(function () {
    if (!cnRec.mr || cnRec.mr.state !== 'recording') return;
    var el = cnEl('cs-rec-live');
    var t = cnDur(Date.now() - cnRec.startedAt);
    if (el && el.innerHTML.indexOf('cs-elapsed') < 0) return;
    cnRecLive('<span class="dot"></span><b class="cs-live-tag">● LIVE 녹음 중</b> · <span class="cs-elapsed">' + t + '</span> · 아래 고지 문구를 읽어 주세요');
  }, 1000);
}
function consentRecStop() {
  var btn = cnEl('cs-rec-btn');
  /* v824 (#165918) — 녹음 정지 알림음(짧은 하강 톤) */
  try { if (typeof window.rk824Beep === 'function') window.rk824Beep('stop'); } catch (eBp1) {}
  try { document.documentElement.classList.remove('rk824-rec-live'); } catch (eRl1) {}
  /* v55(#26216) — 앞서 받은 녹음이 있으면 '다시 녹음하기'로 돌아간다 */
  if (btn) {
    btn.classList.remove('on');
    btn.textContent = cnRec.hadRec ? ' 녹음 마무리 중…' : ' 현장 동의 녹음 시작';
  }
  if (cnRec.timer) { clearInterval(cnRec.timer); cnRec.timer = null; }
  try { if (cnRec.sr) { cnRec.sr.onend = null; cnRec.sr.stop(); } } catch (e) {}
  cnRec.sr = null;
  try { if (cnRec.mr && cnRec.mr.state !== 'inactive') cnRec.mr.stop(); } catch (e) {}
}
function consentRecSave() {
  var ended = Date.now();
  cnRec.endedAt = cnStampSec();
  var blob = null;
  try { blob = new Blob(cnRec.chunks, {type: cnRec.mime || 'audio/webm'}); } catch (e) { blob = null; }
  cnRec.blob = blob;
  var audio = cnEl('cs-rec-audio');
  if (blob && blob.size) {
    try {
      if (cnRec.url) URL.revokeObjectURL(cnRec.url);
      cnRec.url = URL.createObjectURL(blob);
      if (audio) { audio.src = cnRec.url; audio.hidden = false; }
      var cap = cnEl('cs-rec-cap');
      if (cap) cap.hidden = false;
    } catch (e) {}
  }
  var dur = cnDur(ended - cnRec.startedAt);
  cnRec.durMs = Math.max(0, ended - cnRec.startedAt);
  cnRecLive(' 녹음 완료 · ' + dur + ' · ' + cnRec.endedAt + (blob ? '' : ' (파일 없음)'));
  var said = cnVal('cs-said');
  if (!said) {
    cnRecLive(' 녹음 완료 · ' + dur + ' · ' + cnRec.endedAt
      + '<br>말씀 내용을 받아쓰지 못했어요. 아래  받아쓰기를 누르거나 특이사항 칸에 적어 주세요.');
  } else {
    consentNoteApply();
  }
  var saidBox = cnEl('cs-said');
  if (saidBox) saidBox.hidden = false;
  cnSaidWrapOpen();
  /* v55(#26216) — 녹음이 끝나면 버튼이 ' 다시 녹음하기'로 바뀐다(누르면 기존 녹음을 덮어쓰고 새로 시작) */
  var rbtn = cnEl('cs-rec-btn');
  if (rbtn) {
    rbtn.classList.remove('on');
    rbtn.textContent = (blob && blob.size) ? ' 다시 녹음하기' : ' 현장 동의 녹음 시작';
    rbtn.setAttribute('aria-label', (blob && blob.size)
      ? '다시 녹음하기 — 지금 받은 현장 동의 녹음을 지우고 새로 녹음합니다'
      : '현장 동의 녹음 시작');
    rbtn.title = (blob && blob.size) ? '누르면 지금 녹음을 덮어쓰고 새로 녹음합니다' : '';
  }
  if (blob && blob.size) {
    var rcap = cnEl('cs-rec-cap');
    if (rcap) rcap.textContent = '▶ 재생 — 방금 받은 현장 동의 녹음 · 다시 받으려면 위  다시 녹음하기';
  }
  consentState((blob && blob.size)
    ? '현장 동의 녹음을 저장했습니다. 다시 받으시려면  다시 녹음하기를 누르세요.  녹음 파일 저장 |  녹음 공유로 내보낼 수 있습니다.'
    : '현장 동의 녹음을 저장했습니다.  녹음 파일 저장 |  녹음 공유로 내보내세요.');
  if (window.__rkStat) { try { window.__rkStat('consent_rec', '구난동의서'); } catch (e) {} }
}
function consentRecSpeechStart() {
  var C = cnSpeechCtor();
  if (!C) {
    cnRecLive(' 녹음 중… (이 폰은 받아쓰기를 지원하지 않아 녹음만 저장합니다. 말씀 내용은 특이사항 칸에 적어 주세요.)');
    return;
  }
  var sr = null;
  try {
    sr = new C();
    sr.lang = 'ko-KR';
    sr.continuous = true;
    sr.interimResults = true;
    sr.maxAlternatives = 1;
    sr.onresult = function (ev) {
      var fin = '', itr = '', i;
      for (i = 0; i < ev.results.length; i++) {
        var res = ev.results[i];
        if (res.isFinal) fin += res[0].transcript + ' ';
        else itr += res[0].transcript;
      }
      cnRec.said = (fin + itr).replace(/\s+/g, ' ').trim();
      var ta = cnEl('cs-said');
      if (ta) ta.value = cnRec.said;
      var box = cnEl('cs-said');
      if (box) box.hidden = false;
      cnSaidWrapOpen();
    };
    sr.onerror = function (ev) {
      var code = ev && ev.error ? ev.error : '';
      if (code === 'not-allowed' || code === 'service-not-allowed' || code === 'audio-capture') {
        cnRec.saidOff = true;
        cnRecLive(' 녹음 중… 받아쓰기는 막혀서 녹음만 저장합니다. 말씀 내용은 특이사항 칸에 적어 주세요.');
      }
    };
    sr.onend = function () {
      cnRec.sr = null;
      if (cnRec.saidOff) return;
      if (cnRec.mr && cnRec.mr.state === 'recording' && cnRec.srRestart < 6) {
        cnRec.srRestart++;
        try { sr.start(); cnRec.sr = sr; } catch (e) {}
      }
    };
    cnRec.srRestart = 0;
    cnRec.sr = sr;
    sr.start();
  } catch (e) {
    try { if (sr) sr.abort(); } catch (e2) {}
    cnRec.sr = null;
  }
}
function consentDictate() {
  var C = cnSpeechCtor();
  if (!C) { consentState('이 폰에서는 받아쓰기가 안 돼요. 말씀 내용을 특이사항 칸에 적어 주세요.', true); return; }
  if (cnRec.mr && cnRec.mr.state === 'recording') { consentState('녹음을 멈춘 뒤 받아쓰기를 눌러 주세요.'); return; }
  var sr = null;
  try {
    sr = new C();
    sr.lang = 'ko-KR';
    sr.continuous = false;
    sr.interimResults = true;
    var base = cnVal('cs-said');
    sr.onresult = function (ev) {
      var fin = '', itr = '', i;
      for (i = 0; i < ev.results.length; i++) {
        var res = ev.results[i];
        if (res.isFinal) fin += res[0].transcript + ' ';
        else itr += res[0].transcript;
      }
      var ta = cnEl('cs-said');
      if (ta) ta.value = ((base ? base + ' ' : '') + fin + itr).replace(/\s+/g, ' ').trim();
      var box = cnEl('cs-said');
      if (box) box.hidden = false;
      cnSaidWrapOpen();
      cnRecLive('<span class="dot"></span>받아쓰는 중… 말씀해 주세요');
    };
    sr.onend = function () {
      cnRecLive(' 받아쓰기를 마쳤습니다. 틀린 글자는 고쳐 주세요.');
      consentNoteApply();
    };
    sr.onerror = function () {
      cnRecLive('받아쓰기를 못 했어요. 특이사항 칸에 직접 적어 주세요.');
    };
    cnRecLive('<span class="dot"></span>받아쓰는 중… 말씀해 주세요');
    sr.start();
  } catch (e) {
    consentState('받아쓰기를 시작하지 못했어요. 특이사항 칸에 직접 적어 주세요.', true);
  }
}
function consentNoteApply() {
  var said = String(cnVal('cs-said') || '').replace(/\s+/g, ' ').trim();
  if (!said) return;
  var stamp = cnRec.endedAt || cnStampSec();
  var tag = '현장 동의 녹음(' + stamp + '): ' + said;
  var note = cnVal('cn-note');
  if (cnRec.noteTag && note.indexOf(cnRec.noteTag) >= 0) note = note.replace(cnRec.noteTag, tag);
  else note = (note ? note + ' ' : '') + tag;
  cnSet('cn-note', note.replace(/\s+/g, ' ').trim().slice(0, 600));
  cnRec.noteTag = tag;
  /* 표준요금계산서 비고 | 특이사항에도 같은 문구 */
  var cEl = calcGet('c-note');
  if (cEl) {
    var cv = String(cEl.value || '');
    if (cnRec.cNoteTag && cv.indexOf(cnRec.cNoteTag) >= 0) cv = cv.replace(cnRec.cNoteTag, tag);
    else cv = (cv.trim() ? cv.trim() + ' · ' : '') + tag;
    cEl.value = cv.replace(/\s+/g, ' ').trim().slice(0, 300);
    try { calcRender(); } catch (e) {}
  }
  cnRec.cNoteTag = tag;
  consentRefresh();
}
function consentRecName() {
  var d = new Date();
  var ext = 'webm';
  try { ext = cnRecFileInfo().ext; } catch (e) {
    if (/mp4|aac/.test(cnRec.mime)) ext = 'm4a';
    else if (/ogg/.test(cnRec.mime)) ext = 'ogg';
  }
  return '구난동의서_현장동의녹음_' + d.getFullYear() + cnP2(d.getMonth() + 1) + cnP2(d.getDate())
    + '_' + cnP2(d.getHours()) + cnP2(d.getMinutes()) + '.' + ext;
}
function consentRecDownload() {
  if (!cnRec.blob) { consentState('아직 저장된 녹음이 없어요. 먼저  현장 동의 녹음을 해 주세요.', true); return; }
  var name = consentRecName();
  try {
    var url = cnRec.url || URL.createObjectURL(cnRec.blob);
    var a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { if (!cnRec.url) URL.revokeObjectURL(url); }, 8000);
    setToast('녹음 파일을 저장했어요. 사진첩 | 파일에서 확인하세요.');
  } catch (e) {
    consentState('이 브라우저에서는 저장이 안 돼요.  녹음 공유를 눌러 주세요.', true);
  }
}
function cnRecFileInfo() {
  var raw = String(cnRec.mime || (cnRec.blob && cnRec.blob.type) || 'audio/webm');
  var base = raw.split(';')[0].trim().toLowerCase();
  if (!base) base = 'audio/webm';
  if (/mp4|aac|m4a/.test(base)) return {type: 'audio/mp4', ext: 'm4a'};
  if (/ogg/.test(base)) return {type: 'audio/ogg', ext: 'ogg'};
  if (/mpeg|mp3/.test(base)) return {type: 'audio/mpeg', ext: 'mp3'};
  return {type: 'audio/webm', ext: 'webm'};
}
function cnRecShareFallback() {
  if (!cnRec.blob) return;
  var name = consentRecName(), saved = false;
  try {
    var url = URL.createObjectURL(cnRec.blob);
    var a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 12000);
    saved = true;
  } catch (e) { saved = false; }
  var msg = '이 브라우저는 음성 파일 바로 공유를 막아 내 폰(다운로드)에 먼저 저장했어요! 카톡·문자에서 [파일 첨부]로 방금 저장된 녹음을 선택해 보내 주세요.';
  if (saved) {
    try { setToast(msg); } catch (e) {}
    consentState(msg);
    cnRecLive(' 방금 녹음 파일을 내 폰(다운로드)에 저장했어요.<br>카톡·문자에서 [파일 첨부]로 방금 저장된 녹음을 선택해 보내 주세요.');
  } else {
    try { setToast('공유도 저장도 막혔어요. 핸드폰 기본 녹음 앱으로 다시 녹음해 주세요.'); } catch (e) {}
    consentState('공유도 저장도 막혔어요. 핸드폰 기본 녹음 앱으로 다시 녹음해 주세요.', true);
  }
}
function consentRecShare() {
  if (!cnRec.blob) { consentState('아직 저장된 녹음이 없어요. 먼저  현장 동의 녹음을 해 주세요.', true); return; }
  var inf = cnRecFileInfo(), name = consentRecName(), file = null;
  try { file = new File([cnRec.blob], name, {type: inf.type}); } catch (e) { file = null; }
  if (!file) { cnRecShareFallback(); return; }
  var can = false;
  if (navigator.share) {
    if (navigator.canShare) {
      try { can = navigator.canShare({files: [file]}); } catch (e) { can = false; }
    } else {
      can = true;   /* canShare가 없는 브라우저 — 바로 시도하고 실패하면 내 폰에 저장 */
    }
  }
  if (!can) { cnRecShareFallback(); return; }
  var done = false;
  try {
    var pr = navigator.share({files: [file], title: '구난동의서 현장 동의 녹음', text: '렉카연대 구난동의서 현장 동의 녹음입니다.'});
    if (pr && pr.then) {
      pr.then(function () {
        done = true;
        consentState('현장 동의 녹음을 공유했어요. 카톡·문자·메일로 보내 주세요.');
      }).catch(function (err) {
        done = true;
        var nm = (err && (err.name || err.message)) || '';
        if (/Abort/i.test(nm)) { consentState('공유를 취소했어요. 필요하시면  녹음 공유를 다시 눌러 주세요.'); return; }
        cnRecShareFallback();
      });
    }
  } catch (e) { cnRecShareFallback(); return; }
  setTimeout(function () { if (!done) { try { consentState('공유창을 열었어요. 카톡·문자로 보내 주세요.'); } catch (e) {} } }, 1200);
}
function consentPngName() {
  var d = new Date();
  return '구난동의서_' + d.getFullYear() + cnP2(d.getMonth() + 1) + cnP2(d.getDate())
    + '_' + cnP2(d.getHours()) + cnP2(d.getMinutes()) + '.png';
}
function cnDrawSeal(x, cx, cy, R, nm, ceo, FT) {
  var red = '#c62828', inner = R - 7;
  x.save();
  x.translate(cx, cy);
  x.rotate(-0.1);
  x.strokeStyle = red;
  x.lineWidth = 4;
  x.beginPath(); x.arc(0, 0, R, 0, Math.PI * 2); x.stroke();
  x.lineWidth = 1.6;
  x.beginPath(); x.arc(0, 0, inner, 0, Math.PI * 2); x.stroke();
  x.fillStyle = red;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  if (ceo) {
    x.font = '900 ' + Math.round(R * 0.24) + 'px ' + FT;
    x.fillText(String(nm || '').slice(0, 5), 0, -Math.round(R * 0.3));
    x.font = '900 ' + Math.round(R * 0.4) + 'px ' + FT;
    x.fillText(String(ceo).slice(0, 5), 0, Math.round(R * 0.14));
  } else {
    x.font = '900 ' + Math.round(R * 0.3) + 'px ' + FT;
    x.fillText(String(nm || '').slice(0, 5), 0, 0);
  }
  x.restore();
}
function renderConsentPng() {
  var FT = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
  var W = 1080, P = 56, AW = W - P * 2;
  var meas = document.createElement('canvas').getContext('2d');
  var tmp = document.createElement('canvas');
  tmp.width = W; tmp.height = 6000;
  var x = tmp.getContext('2d');
  x.fillStyle = '#ffffff';
  x.fillRect(0, 0, W, 6000);
  x.textBaseline = 'middle';
  x.textAlign = 'left';

  function wrap(text, maxW, font) {
    meas.font = font;
    var out = [], parts = String(text == null ? '' : text).split('\n'), i, j;
    for (i = 0; i < parts.length; i++) {
      var ls = calcWrapText(meas, parts[i], maxW);
      for (j = 0; j < ls.length; j++) out.push(ls[j]);
      if (!ls.length) out.push('');
    }
    return out;
  }
  /* v55(#26264) — 마지막 줄에 한 낱말만 덜렁 떨어지지 않게 앞 줄에서 낱말 하나를 내려 준다 */
  function wrapNow(text, maxW, font) {
    var ls = wrap(text, maxW, font);
    if (ls.length < 2) return ls;
    meas.font = font;
    try {
      if (meas.measureText(ls[ls.length - 1]).width < maxW * 0.22) {
        var prev = String(ls[ls.length - 2]).split(' ');
        if (prev.length > 1) {
          var moved = prev.pop();
          ls[ls.length - 2] = prev.join(' ');
          ls[ls.length - 1] = (moved + ' ' + ls[ls.length - 1]).replace(/\s+/g, ' ').trim();
        }
      }
    } catch (e) {}
    return ls;
  }
  function box(bx, by, bw, bh, fill, stroke, dash) {
    if (fill) { x.fillStyle = fill; calcRoundRect(x, bx, by, bw, bh, 16); x.fill(); }
    if (stroke) {
      x.strokeStyle = stroke;
      x.lineWidth = 1.6;
      if (dash) x.setLineDash(dash);
      calcRoundRect(x, bx, by, bw, bh, 16); x.stroke();
      if (dash) x.setLineDash([]);
    }
  }

  var total = cnTotalNum();
  var wxMetaTxt = String(cnVal('cn-weather') || '').replace(/°C/g, '℃').replace(/\s+/g, ' ').trim();
  var when = (cnVal('cn-date') || '') + (cnVal('cn-time') ? ' ' + cnVal('cn-time') : '');
  if (!when) when = cnStamp(new Date());

  /* 헤더 — v55(#26259) 어두운 남색 대신 선명하고 화사한 오션 블루 그라데이션 */
  var headH = 152;
  var headGrad = x.createLinearGradient(P, P, P + AW * 0.78, P + headH);
  headGrad.addColorStop(0, '#1d4ed8');
  headGrad.addColorStop(0.52, '#1f66d8');
  headGrad.addColorStop(1, '#0284c7');
  x.fillStyle = headGrad;
  calcRoundRect(x, P, P, AW, headH, 22); x.fill();
  x.fillStyle = 'rgba(255,255,255,.72)'; x.font = '700 21px ' + FT;
  x.fillText('국토교통부 표준요금 기준 · 차량 구난', P + 30, P + 44);
  x.fillStyle = '#ffffff'; x.font = '900 46px ' + FT;
  x.fillText('구 난 동 의 서', P + 30, P + 102);
  x.textAlign = 'right';
  x.fillStyle = 'rgba(255,255,255,.92)'; x.font = '800 22px ' + FT;
  x.fillText('[별지 제15호서식]', W - P - 30, P + 42);
  x.fillStyle = 'rgba(255,255,255,.9)'; x.font = '700 19px ' + FT;
  x.fillText(consentBizName() + ' ' + (bizGet('tel') || '1599-4984'), W - P - 30, P + 78);
  x.fillStyle = '#d9f6ff'; x.font = '900 21px ' + FT;
  x.fillText(when, W - P - 30, P + 112);
  x.textAlign = 'left';

  var y = P + headH + 26;

  /* 차량 | 차주 | 장소 | 일시 | 구난차 */
  var infoRows = [
    ['사고 차량 번호', cnVal('cn-car') || '—'],
    ['차주(운전자) 성명', cnVal('cn-owner') || '—'],
    ['사고 장소', cnVal('cn-place') || '—'],
    ['구난 일시', when],
    ['구난형 차량 번호', cnVal('cn-truck') || '—']
  ];
  /* v55(#26259) — 라벨 칸을 고정하고 값은 모두 같은 x에서 시작, 줄 높이도 통일 */
  var labX = P + 26, labelW = 250, vx = labX + labelW, vWid = (W - P - 26) - vx;
  var rowHs = [], i, j;
  for (i = 0; i < infoRows.length; i++) {
    var ls = wrap(infoRows[i][1], vWid, '800 23px ' + FT);
    rowHs.push(Math.max(64, ls.length * 34 + 30));
  }
  var tblH = 0;
  for (i = 0; i < rowHs.length; i++) tblH += rowHs[i];
  box(P, y, AW, tblH, '#f8fbff', '#d7e6fb');
  /* 라벨 | 값 세로 구분선 — 다섯 줄이 같은 자리에서 갈린다 */
  x.strokeStyle = '#e3eefc'; x.lineWidth = 1.4;
  x.beginPath(); x.moveTo(vx - 18, y + 10); x.lineTo(vx - 18, y + tblH - 10); x.stroke();
  var ry = y;
  for (i = 0; i < infoRows.length; i++) {
    if (i > 0) {
      x.strokeStyle = '#e6effb'; x.lineWidth = 1.4;
      x.beginPath(); x.moveTo(P + 18, ry); x.lineTo(W - P - 18, ry); x.stroke();
    }
    var vs = wrap(infoRows[i][1], vWid, '800 23px ' + FT);
    var firstY = ry + rowHs[i] / 2 - (vs.length - 1) * 34 / 2;
    x.fillStyle = '#54688a'; x.font = '800 20px ' + FT;
    x.fillText(infoRows[i][0], labX, firstY);
    x.fillStyle = '#171122'; x.font = '800 23px ' + FT;
    for (j = 0; j < vs.length; j++) x.fillText(vs[j], vx, firstY + j * 34);
    ry += rowHs[i];
  }
  y += tblH + 22;

  /* 구난 업체 정보 + 직인 */
  var b = null;
  try { b = bizLoad(); } catch (e) { b = null; }
  var bizLines = [];
  if (b && (b.name || b.no || b.ceo || b.addr || b.tel)) {
    bizLines.push((b.name || '렉카연대') + (b.ceo ? ' · 대표 ' + b.ceo : ''));
    if (b.no) bizLines.push('사업자등록번호 ' + b.no);
    var tr2 = [];
    if (b.type) tr2.push('업태 ' + b.type);
    if (b.item) tr2.push('종목 ' + b.item);
    if (tr2.length) bizLines.push(tr2.join(' | '));
    if (b.addr) bizLines.push('소재지 ' + b.addr);
    var tl2 = [];
    if (b.mgr) tl2.push('담당자 ' + b.mgr);
    if (b.tel) tl2.push('연락처 ' + b.tel);
    if (tl2.length) bizLines.push(tl2.join(' · '));
  } else {
    bizLines.push('구난 업체: ' + consentBizName());
    bizLines.push('사업자 정보를 입력하면 상호·대표자·사업자등록번호·직인이 그대로 들어갑니다.');
  }
  /* v55(#26277) — 소제목과 본문 사이를 넉넉히 띄우고, 줄마다 행간을 고르게 */
  var hasBiz = !!(b && (b.name || b.no || b.ceo || b.addr || b.tel));
  var bizWrapped = [];
  for (i = 0; i < bizLines.length; i++) {
    var isGuide = (!hasBiz && i > 0);
    var bl = wrap(bizLines[i], AW - 236, (i === 0 ? '900 24px ' : (isGuide ? '700 16px ' : '700 20px ')) + FT);
    for (j = 0; j < bl.length; j++) bizWrapped.push({t: bl[j], first: (i === 0), k: i, small: isGuide});
  }
  var bizPad = 30, bizHeadH = 66, bizStepFirst = 42, bizStep = 36, bizStepSmall = 26;
  var bizBodyH = 0;
  for (i = 0; i < bizWrapped.length; i++) {
    bizBodyH += bizWrapped[i].small ? bizStepSmall : (bizWrapped[i].first ? bizStepFirst : bizStep);
  }
  var bizH = bizHeadH + bizBodyH + 30;
  box(P, y, AW, bizH, '#fffdfe', '#f2d3e0');
  x.fillStyle = '#9d174d'; x.font = '900 18px ' + FT;
  x.fillText('구난 업체 정보', P + bizPad, y + 32);
  /* 소제목 아래 얇은 구분선 — 제목과 본문을 시원하게 나눈다 */
  var ttlW = meas.measureText ? 0 : 0;
  x.strokeStyle = '#f6dfe9'; x.lineWidth = 1.3;
  x.beginPath(); x.moveTo(P + bizPad, y + 50); x.lineTo(W - P - bizPad, y + 50); x.stroke();
  var by = y + bizHeadH + 6;
  for (i = 0; i < bizWrapped.length; i++) {
    var fstep = bizWrapped[i].small ? bizStepSmall : (bizWrapped[i].first ? bizStepFirst : bizStep);
    x.fillStyle = bizWrapped[i].small ? '#9aa3b2' : (bizWrapped[i].first ? '#171122' : '#4a4453');
    x.font = bizWrapped[i].first ? ('900 24px ' + FT) : (bizWrapped[i].small ? ('700 16px ' + FT) : ('700 20px ' + FT));
    x.fillText(bizWrapped[i].t, P + bizPad, by);
    by += fstep;
  }
  var seal = null;
  if (b && (b.ceo || b.name)) seal = {nm: b.name || '렉카연대', ceo: b.ceo || ''};
  else if (RK_SEAL) seal = {nm: '렉카연대', ceo: '목인수'};
  if (seal) cnDrawSeal(x, W - P - 86, y + bizH / 2, 54, seal.nm, seal.ceo, FT);
  y += bizH + 24;

  /* 구난 요금 및 세부 내역 */
  x.fillStyle = '#1d4ed8'; x.font = '900 24px ' + FT;
  x.fillText('구난 요금 및 세부 내역', P + 2, y + 12);
  y += 34;
  var feeText = cnVal('cs-fee') || '';
  var feeRows = [], fl = feeText.split('\n');
  for (i = 0; i < fl.length; i++) {
    var ln = String(fl[i] || '').replace(/\s+/g, ' ').trim();
    if (!ln) continue;
    if (/^총액|^합계/.test(ln) && /[:：]/.test(ln)) continue;
    var m = ln.match(/^([^:：]{2,30})[:：]\s*(.+)$/);
    if (m) feeRows.push({k: m[1].trim(), v: m[2].trim()});
    else feeRows.push({k: ln, v: ''});
  }
  if (!feeRows.length) feeRows.push({k: '요금 내역이 아직 없습니다. 표준요금계산서에서 계산한 뒤 [이어받기]를 눌러 주세요.', v: ''});
  var feeHs = [], feeKs = [];
  for (i = 0; i < feeRows.length; i++) {
    var vw2 = meas.measureText ? 0 : 0;
    meas.font = '800 22px ' + FT;
    var kw = meas.measureText(feeRows[i].v || '').width;
    var maxK = Math.max(220, AW - 40 - kw - 24);
    meas.font = '700 20px ' + FT;
    var kls = null;
    if (meas.measureText(feeRows[i].k).width > maxK) {
      kls = calcWrapText(meas, feeRows[i].k, maxK);
    }
    feeKs.push(kls);
    feeHs.push(Math.max(52, (kls ? kls.length : 1) * 26 + 24));
  }
  var feeH = 0;
  for (i = 0; i < feeHs.length; i++) feeH += feeHs[i];
  box(P, y, AW, feeH, '#ffffff', '#ece3f9');
  var fy = y;
  for (i = 0; i < feeRows.length; i++) {
    if (i % 2 === 1) { x.fillStyle = '#fcfaff'; x.fillRect(P + 2, fy, AW - 4, feeHs[i]); }
    if (i > 0) {
      x.strokeStyle = '#f1eafa'; x.lineWidth = 1.2;
      x.beginPath(); x.moveTo(P + 16, fy); x.lineTo(W - P - 16, fy); x.stroke();
    }
    x.fillStyle = '#5c5370'; x.font = '700 20px ' + FT;
    if (feeKs[i]) {
      for (j = 0; j < feeKs[i].length; j++) x.fillText(feeKs[i][j], P + 22, fy + 16 + j * 26);
    } else {
      x.fillText(feeRows[i].k, P + 22, fy + feeHs[i] / 2);
    }
    if (feeRows[i].v) {
      x.fillStyle = '#171122'; x.font = '800 22px ' + FT; x.textAlign = 'right';
      x.fillText(feeRows[i].v, W - P - 22, fy + feeHs[i] / 2);
      x.textAlign = 'left';
    }
    fy += feeHs[i];
  }
  y += feeH + 14;

  /* 총액 */
  x.fillStyle = '#fce7f0';
  calcRoundRect(x, P, y, AW, 96, 16); x.fill();
  x.fillStyle = '#c2185b'; x.font = '900 25px ' + FT;
  x.fillText('구난 요금 총액', P + 24, y + 48);
  x.textAlign = 'right'; x.font = '900 40px ' + FT;
  x.fillText(total ? won0(total) : '—', W - P - 24, y + 48);
  x.textAlign = 'left';
  y += 96 + 20;

  /* 특이사항 */
  var note = cnVal('cn-note') || '—';
  var noteLines = wrapNow(note, AW - 60, '700 21px ' + FT);
  var noteH = 50 + noteLines.length * 32 + 18;
  box(P, y, AW, noteH, '#f5f9ff', '#c9defb');
  x.fillStyle = '#1d4ed8'; x.font = '900 19px ' + FT;
  x.fillText('특이사항 | 현장 동의 기록', P + 30, y + 28);
  x.fillStyle = '#22304a'; x.font = '700 21px ' + FT;
  for (i = 0; i < noteLines.length; i++) x.fillText(noteLines[i], P + 30, y + 60 + i * 32);
  y += noteH + 18;

  /* 동의 문구 */
  /* v55(#26264) — 좌우 여백 30 · 줄간격 35 · 마지막 줄에 한 낱말만 남지 않게 */
  var agree = consentAgreeText();
  var agPad = 30, agW = AW - agPad * 2;
  var agLines = wrapNow(agree, agW, '700 21px ' + FT);
  var agH = 56 + agLines.length * 35 + 22;
  box(P, y, AW, agH, '#f5f9ff', '#c9defb');
  x.fillStyle = '#1d4ed8'; x.font = '900 19px ' + FT;
  x.fillText('구 난 동 의', P + agPad, y + 30);
  x.fillStyle = '#22304a'; x.font = '700 21px ' + FT;
  for (i = 0; i < agLines.length; i++) x.fillText(agLines[i], P + agPad, y + 66 + i * 35);
  y += agH + 20;

  /* 서명 */
  var signH = 212;
  box(P, y, AW, signH, '#ffffff', '#d8ccff', [8, 6]);
  x.fillStyle = '#1d4ed8'; x.font = '900 20px ' + FT;
  x.fillText('차주(운전자) 서명', P + 24, y + 30);
  var sigBoxX = P + 24, sigBoxY = y + 52, sigBoxW = 560, sigBoxH = 128;
  if (cnSigCanvas) {
    var iw = cnSigCanvas.width, ih = cnSigCanvas.height;
    var k2 = Math.min(sigBoxW / iw, sigBoxH / ih);
    var dw2 = iw * k2, dh2 = ih * k2;
    x.drawImage(cnSigCanvas, sigBoxX + (sigBoxW - dw2) / 2, sigBoxY + (sigBoxH - dh2) / 2, dw2, dh2);
    x.fillStyle = '#4c1d95'; x.font = '800 17px ' + FT;
    x.fillText('서명 완료 ' + (cnSigAt || ''), sigBoxX, y + signH - 22);
  } else {
    x.strokeStyle = '#c4b5fd'; x.lineWidth = 1.4;
    x.beginPath(); x.moveTo(sigBoxX + 10, sigBoxY + sigBoxH - 18); x.lineTo(sigBoxX + sigBoxW - 10, sigBoxY + sigBoxH - 18); x.stroke();
    x.fillStyle = '#a79bc4'; x.font = '800 19px ' + FT;
    x.fillText('서명 미완료 — 서명판에서 차주 서명을 받아 주세요', sigBoxX + 10, sigBoxY + sigBoxH - 44);
  }
  /* v55(#26264) — 서명 오른쪽: 세로 구분선 + 줄간격 34 · 오른쪽 여백 34 */
  x.strokeStyle = '#ece3fb'; x.lineWidth = 1.2;
  x.beginPath(); x.moveTo(P + 606, y + 48); x.lineTo(P + 606, y + signH - 32); x.stroke();
  var sxr = W - P - 34;
  x.textAlign = 'right';
  x.fillStyle = '#6b6480'; x.font = '700 18px ' + FT;
  x.fillText('구난 일시 ' + when, sxr, y + 80);
  x.fillText('차주(운전자) ' + (cnVal('cn-owner') || '________'), sxr, y + 114);
  x.fillStyle = '#1d4ed8'; x.font = '900 19px ' + FT;
  x.fillText(consentBizName() + ' 귀중', sxr, y + 150);
  x.textAlign = 'left';
  y += signH + 18;

  /* 현장 동의 녹음 */
  var recDone = !!(cnRec.blob || cnRec.endedAt);
  var recTxt = recDone
    ? ('현장 동의 녹음 완료 · ' + cnRec.endedAt + (cnRec.blob ? ' · ' + cnDur(cnRec.durMs || 0) : ''))
    : '현장 동의 녹음 — 미녹음 (아래  현장 동의 녹음으로 받아 주세요)';
  var recLines = wrap(recTxt, AW - 44, '800 20px ' + FT);
  var recH = 26 + recLines.length * 30 + 14;
  box(P, y, AW, recH, recDone ? '#f0fdf4' : '#f8fafc', recDone ? '#bbf7d0' : '#e5e7eb');
  x.fillStyle = recDone ? '#15803d' : '#64748b'; x.font = '800 20px ' + FT;
  for (i = 0; i < recLines.length; i++) x.fillText(recLines[i], P + 22, y + 30 + i * 30);
  y += recH + 20;

  /* v55(#26312) — 자동으로 채운 일시 · 위치 · 기상 상태는 본문 표를 차지하지 않고
     맨 아래 기준 문구 위에 아주 작은 글씨로 정갈하게 한 줄 적는다 */
  var metaBits = [];
  if (wxMetaTxt) metaBits.push('기상 상태 ' + wxMetaTxt);
  var locMetaTxt = String(cnVal('cn-place') || '').replace(/\s+/g, ' ').trim();
  if (locMetaTxt) metaBits.push('위치 ' + locMetaTxt);
  metaBits.push('자동 기록 ' + cnStamp(new Date()));
  var metaLine = metaBits.join('  ·  ');
  var metaLines = wrapNow(metaLine, AW - 8, '700 15px ' + FT);
  x.fillStyle = '#8b93a4'; x.font = '700 15px ' + FT;
  for (i = 0; i < metaLines.length; i++) x.fillText(metaLines[i], P + 4, y + 8 + i * 22);
  y += metaLines.length * 22 + 12;

  /* 바닥 */
  x.fillStyle = '#7b6a72'; x.font = '700 18px ' + FT;
  x.fillText('본 동의서는 국토교통부 고시 「구난형 특수자동차 운임 | 요금표」(2020.10.1 시행 · 부가세 포함) 기준으로 작성했습니다.', P + 2, y + 6);
  x.fillStyle = '#c2185b'; x.font = '900 18px ' + FT;
  x.textAlign = 'center';
  x.fillText((bizGet('tel') || '1599-4984') + ' · ' + consentBizName() + ' · 전국 24시간 구난 | 견인', W / 2, y + 40);
  x.textAlign = 'left';
  y += 40;

  /* 잘라 내기 */
  var FH = Math.min(6000, Math.round(y + P));
  var out = document.createElement('canvas');
  out.width = W; out.height = FH;
  var ox = out.getContext('2d');
  ox.fillStyle = '#ffffff'; ox.fillRect(0, 0, W, FH);
  ox.drawImage(tmp, 0, 0, W, FH, 0, 0, W, FH);
  return out;
}
function consentPngOpen(mode) {
  var c;
  try { c = renderConsentPng(); } catch (e) { consentState('이미지를 만들지 못했어요. 다시 눌러 주세요.', true); return null; }
  var pack;
  try { pack = quotePngBytes(c); } catch (e) { consentState('이미지를 만들지 못했어요.', true); return null; }
  var name = consentPngName();
  quoteImgState = {src: pack.url, name: name, blob: pack.blob};
  var sub = '두 손가락으로 확대해 보고  내 폰에 저장 ·  바로 공유하세요.';
  if (mode === 'share') sub = ' 내 폰에 저장하거나  바로 공유로 보험사 | 공업사 | 관공서에 보내세요.';
  try { quoteImgOpen(pack.url, sub, ' 구난동의서 이미지'); } catch (e) { return null; }
  if (!cnSigCanvas) consentState('서명 없이 이미지를 만들었어요. 차주 서명을 받은 뒤 다시 만들어 주세요.', true);
  else consentState('구난동의서 이미지를 만들었어요. 미리보기에서 저장 | 공유하세요.');
  if (window.__rkStat) { try { window.__rkStat('consent_png', '구난동의서'); } catch (e) {} }
  return c;
}
(function consentInit() {
  var box = cnEl('consent-box');
  if (!box) return;
  function onEdit(ev) {
    var id = ev && ev.target ? ev.target.id : '';
    if (id === 'cs-said') { consentNoteApply(); return; }
    if (id === 'cs-fee' || id === 'cs-total' || id === 'cn-car' || id === 'cn-owner'
        || id === 'cn-place' || id === 'cn-date' || id === 'cn-time' || id === 'cn-weather') {
      consentRefresh();
    }
    if (id === 'cn-truck') {
      var v = String((ev.target.value || '')).replace(/\s+/g, '').trim().slice(0, 16);
      try { if (v) localStorage.setItem(CN_TRUCK_KEY, v); } catch (e) {}
    }
  }
  box.addEventListener('input', onEdit);
  box.addEventListener('change', onEdit);
  var said = cnEl('cs-said');
  if (said) said.addEventListener('change', function () { consentNoteApply(); });
  var agree = cnEl('cs-consent-text');
  if (agree) agree.innerHTML = cnEsc(consentAgreeText()).replace(cnEsc(consentBizName()), '<b>' + cnEsc(consentBizName()) + '</b>');
  var nt = cnEl('cs-notice');
  if (nt) nt.innerHTML = consentNoticeHtml();
})();