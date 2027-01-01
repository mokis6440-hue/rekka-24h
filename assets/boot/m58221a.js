/* m58221a — index.html L58221 에서 분리 (v621) */
var CUST_KEY = 'rk_cust_car_v1';
var RK_VF = {calc: [], consent: [], cust: [], partner: []};
var rkVoiceTarget = '';
var custSymSel = {};
function custE(id) { return document.getElementById(id); }
function custEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function rkVfGet(id) { var e = custE(id); return e ? String(e.value == null ? '' : e.value) : ''; }
function rkVfSet(id, v) { var e = custE(id); if (e) e.value = (v == null ? '' : String(v)); }
function rkVoiceNorm(t) {
  return String(t == null ? '' : t).toLowerCase()
    .replace(/[\s.,!?~"'“”‘’·…ㆍ‥\-_/]+/g, '')
    .replace(/(?:해주세요|해주시죠|해주실래요|해줄래요|해줄래|해줘요|해줘|해요|해라|합니다|했습니다|하자|주세요|줘요|줘|좀|부탁해요|부탁해|부탁드려요|부탁드립니다)+$/g, '');
}
var RK_VF_CLEAR_RE = /^(?:다|모두|전부|싹|전체|몽땅|죄다|다시)*(?:지워|지우기|지우|지움|지워버려|초기화|리셋|리셋해|클리어|clear|새로작성|새로쓰기|새로쓸게|다시작성|다시쓸게|처음부터다시|처음부터작성|비워|비우기|비워버려)$/;
var RK_VF_UNDO_RE = /^(?:(?:이전|직전|앞|전)(?:단계|상태|화면|걸음|것)|이전단계로|방금전|방금전으로|방금걸로|방금한거|원래대로|원래로|처음상태로|되돌려|되돌리기|되돌림|되돌려줘|되돌려주세요|실행취소|undo)$/;
var RK_VF_FIX_RE = /^(?:(?:다시|또|한번더)?(?:정정|정정하기|정정할게|수정|수정하기|수정할게|고쳐|고치기|고칠게|바꿔|바꾸기|바꿀게|변경|변경하기|다시쓸게|다시쓸래|다시쓸께|다시입력|다시입력할게|다시적을게|틀렸어|틀렸습니다|틀린것같아|틀린거같아|잘못말했어|잘못입력했어|잘못적었어|잘못썼어))$/;
function rkVoiceKind(t) {
  var s = rkVoiceNorm(t);
  if (!s || s.length > 20) return '';
  if (RK_VF_CLEAR_RE.test(s)) return 'clear';
  if (RK_VF_UNDO_RE.test(s)) return 'undo';
  if (RK_VF_FIX_RE.test(s)) return 'fix';
  return '';
}
function rkVoiceHasFix(t) { return /(?:수정|정정|고쳐|고치|바꿔|바꾸|변경|틀렸|잘못)/.test(String(t || '')); }
function rkVoiceValClean(v) {
  return String(v == null ? '' : v)
    .replace(/\s*(?:라고|으로|로)?\s*(?:수정|정정|변경|고쳐|바꿔|다시)\s*(?:해\s*줘|해\s*주세요|해|하자|합니다|해요|줘)?\s*[.!~]*$/g, '')
    .replace(/^[\s:：,·\-은는이가을를의로에]+/, '')
    .replace(/[\s:：,·\-]+$/, '')
    .trim();
}
var RK_VF_FIELDS = {
  calc: {
    name: '표준요금계산서',
    fields: ['c-model', 'c-car', 'c-route', 'c-km', 'c-load', 'c-sec', 'c-haz', 'c-hb',
             'c-eq-cnt', 'c-eq-hours', 'c-eq-win-cnt', 'c-store-days', 'c-store-rate', 'c-note', 'c-etc-cost'],
    checks: ['c-night', 'c-holi', 'c-hwy', 'c-wx', 'c-special', 'c-safe', 'c-dolly', 'c-eq-crane', 'c-eq-win'],
    blank: {'c-km': '10', 'c-load': '0', 'c-sec': '1', 'c-haz': '0', 'c-hb': '0',
            'c-eq-cnt': '1', 'c-eq-hours': '0', 'c-eq-win-cnt': '1'},
    after: function () { try { calcRender(); } catch (e) {} try { pfqRefresh(custE('calc-box')); } catch (e) {} }
  },
  consent: {
    name: '구난동의서',
    fields: ['cn-car', 'cn-owner', 'cn-place', 'cn-truck', 'cs-fee', 'cs-total', 'cn-note'],
    checks: [],
    blank: {'cs-total': '0'},
    after: function () { try { consentRefresh(); } catch (e) {} }
  },
  cust: {
    name: '내 차 등록',
    fields: ['cr-name', 'cr-tel', 'cr-car', 'cr-area', 'cr-model', 'cr-memo', 'cr-sym-note'],
    checks: [],
    blank: {},
    after: function () { try { custSavedView(); custQuickSync(); custRenderMsg(); } catch (e) {} }
  },
  partner: {
    name: '출동 업체 등록',
    fields: ['pt-name', 'pt-ceo', 'pt-mgr', 'pt-no', 'pt-tel', 'pt-truck', 'pt-area', 'pt-ton', 'pt-addr', 'pt-type', 'pt-item'],
    checks: [],
    blank: {},
    after: function () { try { prtSavedView(); prtTonsSync(); } catch (e) {} }
  }
};
function rkVfSnap(t) {
  var d = RK_VF_FIELDS[t];
  if (!d) return null;
  var s = {f: {}, c: {}}, i;
  for (i = 0; i < d.fields.length; i++) s.f[d.fields[i]] = rkVfGet(d.fields[i]);
  for (i = 0; i < d.checks.length; i++) {
    var el = custE(d.checks[i]);
    s.c[d.checks[i]] = !!(el && el.checked);
  }
  var st = RK_VF[t] || (RK_VF[t] = []);
  st.push(s);
  if (st.length > 8) st.shift();
  return s;
}
function rkVfUndo(t) {
  var st = RK_VF[t] || [], d = RK_VF_FIELDS[t];
  if (!d || !st.length) return false;
  var s = st.pop(), i;
  for (i = 0; i < d.fields.length; i++) rkVfSet(d.fields[i], s.f[d.fields[i]]);
  for (i = 0; i < d.checks.length; i++) {
    var el = custE(d.checks[i]);
    if (el) el.checked = !!s.c[d.checks[i]];
  }
  if (t === 'cust') { try { custSymSync(); } catch (e) {} }
  if (d.after) d.after();
  return true;
}
function rkVfClear(t) {
  var d = RK_VF_FIELDS[t];
  if (!d) return;
  rkVfSnap(t);                                    /* 지우기도 되돌릴 수 있게 */
  var i;
  for (i = 0; i < d.fields.length; i++) {
    var v = (d.blank && Object.prototype.hasOwnProperty.call(d.blank, d.fields[i])) ? d.blank[d.fields[i]] : '';
    rkVfSet(d.fields[i], v);
  }
  for (i = 0; i < d.checks.length; i++) {
    var el = custE(d.checks[i]);
    if (el) el.checked = false;
  }
  if (t === 'cust') { custSymSel = {}; try { custSymSync(); } catch (e) {} }
  if (d.after) d.after();
}
var RK_VF_BANNER = {
  calc: ['cv-banner', 'cvb-ttl', 'cvb-filled', 'cvb-missing'],
  consent: ['cn-banner', 'cnb-ttl', 'cnb-filled', 'cnb-missing'],
  cust: ['cr-banner', 'crb-ttl', 'crb-filled', 'crb-missing'],
  partner: ['pt-banner', 'ptb-ttl', 'ptb-filled', 'ptb-missing']
};
function rkVfBanner(t, ttl, filled, missing) {
  var m = RK_VF_BANNER[t];
  if (!m) return;
  var box = custE(m[0]);
  if (!box) return;
  var a = custE(m[1]); if (a) a.textContent = ttl || '';
  var b = custE(m[2]); if (b) b.innerHTML = filled || '';
  var c = custE(m[3]); if (c) c.innerHTML = missing || '';
  box.hidden = false;
  try { box.scrollIntoView({block: 'nearest'}); } catch (e) {}
}
function rkVfBannerClose(t) {
  var m = RK_VF_BANNER[t];
  if (!m) return;
  var box = custE(m[0]);
  if (box) box.hidden = true;
}
function rkVfTarget() {
  var cs = custE('customer-reg-sheet');
  if (cs && !cs.hidden) return 'cust';
  var ps = custE('partner-reg-sheet');
  if (ps && !ps.hidden) return 'partner';
  var cb = custE('calc-box');
  if (cb && cb.getClientRects().length) return 'calc';
  var cn = custE('consent-box');
  if (cn && cn.getClientRects().length) return 'consent';
  return rkVoiceTarget || '';
}
function openVoiceFix(target) {
  var t = target || rkVfTarget();
  if (!t || !RK_VF_FIELDS[t]) return false;
  rkVoiceTarget = t;
  var box = custE('voice-fix-sheet');
  if (!box) return false;
  var sub = custE('vf-sub');
  if (sub) sub.innerHTML = '<b>' + RK_VF_FIELDS[t].name + '</b>에 적힌 값을 어떻게 정리할까요?';
  try { rkCloseOtherSheets('vfix'); } catch (e) {}
  box.hidden = false;
  if (window.__rkStat) { try { window.__rkStat('voicefix_open', '음성'); } catch (e) {} }
  return true;
}
function closeVoiceFix() {
  var box = custE('voice-fix-sheet');
  if (box) box.hidden = true;
}
function rkVfClearMsg(t) {
  rkVfBanner(t, ' 적힌 값을 모두 비웠습니다. 처음부터 다시 말씀해 주세요.',
    '지운 폼: <b>' + RK_VF_FIELDS[t].name + '</b>', '“다시 정정하기”라고 하면 하나씩 다시 채울 수 있어요.');
  try { setToast(RK_VF_FIELDS[t].name + ' 값을 모두 비웠어요.'); } catch (e) {}
  if (t === 'calc') { try { calcState('음성 입력으로 적힌 값을 모두 비웠어요.'); } catch (e) {} }
  if (t === 'consent') { try { consentState('적힌 값을 모두 비웠어요. 다시 말씀해 주시면 채워 드립니다.'); } catch (e) {} }
}
function rkVfUndoMsg(t, ok) {
  if (!ok) {
    try { setToast('되돌릴 이전 상태가 없어요. 한 화면 뒤로 갑니다.'); } catch (e) {}
    try { rkInAppBack(); } catch (e) {}
    return false;
  }
  rkVfBanner(t, '↩ 직전 상태로 되돌렸습니다.', '음성·수정 직전에 적혀 있던 값으로 돌아왔어요.', '');
  try { setToast('직전 상태로 되돌렸어요.'); } catch (e) {}
  return true;
}
function rkVoiceListen(t) {
  try {
    if (t === 'calc') { calcVoiceStart(); return true; }
    if (t === 'consent') { cnVoiceStart(); return true; }
    if (t === 'cust') { custVoiceStart(); return true; }
    if (t === 'partner') { prtVoiceStart(); return true; }
  } catch (e) {}
  return false;
}
function rkVfFixAsk(t) {
  rkVfBanner(t, ' 바꿀 부분만 말씀해 주세요.',
    '예) “차량번호 34나5678로 정정” · “거리 35km로 정정” · “차주 홍길동으로 정정”',
    '말씀하신 항목만 새 값으로 바뀌고, 다른 값은 그대로 남습니다.');
  try { setToast('바꿀 부분만 말씀해 주세요. 예) 차량번호 34나5678로 정정'); } catch (e) {}
  setTimeout(function () { rkVoiceListen(t); }, 450);
}
function voiceFixRun(kind) {
  var t = rkVoiceTarget || rkVfTarget();
  closeVoiceFix();
  if (!t) return;
  if (kind === 'clear') { rkVfClear(t); rkVfClearMsg(t); return; }
  if (kind === 'undo') { rkVfUndoMsg(t, rkVfUndo(t)); return; }
  if (kind === 'fix') { rkVfFixAsk(t); return; }
}
function rkVoiceApplyGuard(text, t) {
  var kind = rkVoiceKind(text);
  if (!kind) return false;
  if (!t || !RK_VF_FIELDS[t]) return false;
  if (kind === 'fix') { openVoiceFix(t); return true; }
  if (kind === 'clear') { rkVfClear(t); rkVfClearMsg(t); return true; }
  if (kind === 'undo') { rkVfUndoMsg(t, rkVfUndo(t)); return true; }
  return false;
}
function rkVoiceCmdRun(text) {
  var kind = rkVoiceKind(text);
  if (!kind) return false;
  var t = rkVfTarget();
  if (!t) return false;
  return rkVoiceApplyGuard(text, t);
}
var CUST_SYMS = [
  ['bat', ' 시동 불가 / 배터리'],
  ['tire', ' 타이어 펑크 / 휠 파손'],
  ['acc', ' 사고 / 충돌'],
  ['drop', ' 빠짐 / 전복 / 구난'],
  ['lock', ' 문 잠김'],
  ['fuel', ' 비상 급유'],
  ['etc', ' 기타 고장 / 견인']
];
var CUST_Q = [
  {k: '톤수', g: 'ton', v: ['1톤', '2.5톤', '3.5톤', '5톤', '8.5톤', '11톤', '14톤', '15톤', '25톤', '추레라']},
  {k: '차종', g: 'car', v: ['승용차', 'SUV', '승합차', '경차', '이륜차(오토바이)', '포터/봉고', '마이티', '메가트럭', '파비스', '엑시언트', '윙바디', '탑차', '냉동탑차', '덤프', '버스', '볼보트럭', '스카니아']}
];
function custLoad() { try { var r = localStorage.getItem(CUST_KEY); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
function custGet(k) { var c = custLoad(); return (c && c[k]) ? String(c[k]) : ''; }
function custVal(id) { var e = custE(id); return e ? String(e.value == null ? '' : e.value).trim() : ''; }
function custSet(id, v) { var e = custE(id); if (e) e.value = (v == null ? '' : String(v)); if (id === 'cr-tel') { try { custTelSync(); } catch (e2) {} } }
function custTelSync() {
  var q = custE('cr-tel-quick'), m = custE('cr-tel');
  if (q && m) q.value = m.value;
}
function custTelLink(src) {
  var q = custE('cr-tel-quick'), m = custE('cr-tel');
  if (!q || !m) return;
  if (src === 'quick') m.value = q.value; else q.value = m.value;
}
function custState(id, msg, err) {
  var e = custE(id);
  if (!e) return;
  e.textContent = msg || '';
  e.className = 'rg-state' + (err ? ' err' : '');
}
function custStamp() {
  var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}
function custNormTel(v) {
  var d = String(v || '').replace(/[^0-9]/g, '');
  if (d.length === 11) return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  if (d.length === 10 && d.slice(0, 2) === '02') return d.slice(0, 2) + '-' + d.slice(2, 6) + '-' + d.slice(6);
  if (d.length === 10) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
  return String(v || '').trim();
}
function custSavedView() {
  var c = custLoad() || {};
  var has = !!(c.car || c.model || c.name || c.tel);
  var box = custE('cr-saved'), body = custE('cr-saved-body'), badge = custE('cust-reg-badge');
  if (badge) badge.hidden = !has;
  if (!box || !body) return;
  box.hidden = !has;
  if (!has) { body.innerHTML = ''; return; }
  var L = [];
  var carLine = [c.car || '', c.model || ''].filter(Boolean).join(' · ');
  if (carLine) L.push('<span class="rs-car">' + custEsc(carLine) + '</span>');
  var who = [c.name ? '고객 ' + c.name : '', c.tel || '', c.area ? '운행 ' + c.area : ''].filter(Boolean).join(' · ');
  if (who) L.push('<span>' + custEsc(who) + '</span>');
  if (c.memo) L.push('<span>메모 ' + custEsc(c.memo) + '</span>');
  var cphs = rkPhotoLoad('cust');
  if (cphs.length) {
    L.push('<span class="rs-ph-n"> 차량 사진 4면·등록증 ' + cphs.length + '장</span>');
    L.push('<div class="rg-saved-photos">' + cphs.map(function (u, i) {
      return '<img src="' + u + '" alt="차량 사진 ' + (i + 1) + '" onclick="rkPhotoView(\'cust\',' + i + ')">';
    }).join('') + '</div>');
  } else {
    L.push('<span class="rs-ph-n" style="color:#b45309;"> 차량 사진 4면이 아직 없습니다 — 등록하면 정비·폐차·보험사로 바로 보낼 수 있어요.</span>');
  }
  L.push('<button type="button" class="rg-share-cta" onclick="openCarShare()"> 정비·폐차·보험사로 내 정보 보내기</button>');
  body.innerHTML = L.join('');
}
function custBuildQuick() {
  var host = custE('cr-quick');
  if (!host || host._built) return;
  host._built = true;
  var html = '', i, j;
  for (i = 0; i < CUST_Q.length; i++) {
    var g = CUST_Q[i];
    html += '<div class="rg-q-row"><span class="rg-q-k">' + g.k + '</span><div class="rg-q-strip">';
    for (j = 0; j < g.v.length; j++) {
      html += '<button type="button" class="rg-chip" data-g="' + g.g + '" data-v="' + custEsc(g.v[j]) +
              '" aria-pressed="false" onclick="custQuickPick(this)">' + custEsc(g.v[j]) + '</button>';
    }
    html += '</div></div>';
  }
  host.innerHTML = html;
  var mi = custE('cr-model');
  if (mi) mi.addEventListener('input', function () { custQuickSync(); custRenderMsg(); });
  var mn = custE('cr-sym-note');
  if (mn) mn.addEventListener('input', function () { custRenderMsg(); });
}
function custQuickSync() {
  var host = custE('cr-quick');
  if (!host) return;
  var v = custVal('cr-model'), chips = host.querySelectorAll('.rg-chip'), i;
  for (i = 0; i < chips.length; i++) {
    var on = v.indexOf(chips[i].getAttribute('data-v')) >= 0;
    chips[i].classList.toggle('on', on);
    chips[i].setAttribute('aria-pressed', on ? 'true' : 'false');
  }
}
function custQuickPick(btn) {
  var g = btn.getAttribute('data-g'), v = btn.getAttribute('data-v');
  var cur = custVal('cr-model');
  var tm = cur.match(/\d+(?:\.\d+)?\s*톤|추레라/);
  var ton = tm ? tm[0].replace(/\s+/g, '') : '';
  var rest = cur.replace(/\d+(?:\.\d+)?\s*톤|추레라/g, ' ').replace(/\s+/g, ' ').trim();
  var out;
  if (g === 'ton') out = [(ton === v) ? '' : v, rest].filter(Boolean).join(' ');
  else out = [ton, (rest === v) ? '' : v].filter(Boolean).join(' ');
  custSet('cr-model', out.trim());
  custQuickSync();
  custRenderMsg();
}
function custBuildSyms() {
  var host = custE('cr-syms');
  if (!host || host._built) return;
  host._built = true;
  var html = '', i;
  for (i = 0; i < CUST_SYMS.length; i++) {
    html += '<button type="button" class="rg-sym" data-s="' + CUST_SYMS[i][0] +
            '" aria-pressed="false" onclick="custSymPick(this)">' + rkIcoify(CUST_SYMS[i][1], 16) + '</button>';
  }
  host.innerHTML = html;
}
function custSymSync() {
  var host = custE('cr-syms');
  if (!host) return;
  var cs = host.querySelectorAll('.rg-sym'), i;
  for (i = 0; i < cs.length; i++) {
    var on = !!custSymSel[cs[i].getAttribute('data-s')];
    cs[i].classList.toggle('on', on);
    cs[i].setAttribute('aria-pressed', on ? 'true' : 'false');
  }
}
function custSymPick(btn) {
  var k = btn.getAttribute('data-s');
  custSymSel[k] = !custSymSel[k];
  custSymSync();
  custRenderMsg();
}
function custSymText() {
  var out = [], i;
  for (i = 0; i < CUST_SYMS.length; i++) if (custSymSel[CUST_SYMS[i][0]]) out.push(CUST_SYMS[i][1]);
  return out.join(' / ');
}
var CUST_SYM_WORDS = [
  ['bat', /배터리|밧데리|시동|방전|불꺼|불이안/],
  ['tire', /타이어|펑크|빵구|휠|바퀴|찢어/],
  ['acc', /사고|충돌|추돌|접촉|들이받|받았/],
  ['drop', /빠짐|빠져|빠진|전복|전도|구난|인양|크레인|도랑|옹벽|논|밭|골짜기/],
  ['lock', /잠김|잠겨|잠겼|열쇠|갇혔|키를놓고/],
  ['fuel', /급유|기름|연료|주유|오일/],
  ['etc', /고장|견인|출장정비|안움직|움직이지|시동이안|브레이크|냉각수/]
];
function custSymSelect(text) {
  var t = String(text || ''), any = false, i;
  for (i = 0; i < CUST_SYM_WORDS.length; i++) {
    if (CUST_SYM_WORDS[i][1].test(t)) { custSymSel[CUST_SYM_WORDS[i][0]] = true; any = true; }
  }
  if (any) custSymSync();
  return any;
}
function custLocBit() {
  var out = {line: '', coords: null};
  try { out.coords = phLocCoords(); } catch (e) { out.coords = null; }
  try { out.line = phLocText(); } catch (e) { out.line = ''; }
  return out;
}
function custMsgBody() {
  var now = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
  var c = custLoad() || {};
  var name = custVal('cr-name') || c.name || '';
  var tel = custVal('cr-tel') || c.tel || '';
  var car = custVal('cr-car') || c.car || '';
  var model = custVal('cr-model') || c.model || '';
  var L = ['[렉카연대 긴급 출동 요청]'];
  if (name || tel) L.push('• 고객: ' + [name, tel].filter(Boolean).join(' '));
  if (car || model) L.push('• 차량: ' + [car, model].filter(Boolean).join(' · '));
  var sym = custSymText();
  if (sym) L.push('• 이상 증상: ' + sym);
  var extra = custVal('cr-sym-note');
  if (extra) L.push('• 상황 메모: ' + extra);
  var lb = custLocBit();
  L.push('• 위치: ' + (lb.line || '미확인 (위치 권한을 허용하면 자동 첨부)'));
  if (lb.coords) {
    L.push('• 지도: https://map.kakao.com/link/map/내위치,' + lb.coords.lat + ',' + lb.coords.lng);
  }
  L.push('• 요청 시각: ' + now.getFullYear() + '-' + p(now.getMonth() + 1) + '-' + p(now.getDate()) +
         ' ' + p(now.getHours()) + ':' + p(now.getMinutes()));
  L.push('• 접수: 1599-4984 | 010-4949-1079');
  return L.join('\n');
}
function custRenderMsg() {
  var pv = custE('cr-preview');
  if (!pv) return;
  var c = custLoad() || {};
  var any = !!(custVal('cr-name') || custVal('cr-tel') || custVal('cr-car') || custVal('cr-model') ||
               c.name || c.car || custSymText() || custVal('cr-sym-note'));
  pv.textContent = any ? custMsgBody() : '';
}
function custFillForm() {
  var c = custLoad() || {};
  if (c.name) custSet('cr-name', c.name);
  if (c.tel) custSet('cr-tel', c.tel);
  if (c.car) custSet('cr-car', c.car);
  if (c.area) custSet('cr-area', c.area);
  if (c.model) custSet('cr-model', c.model);
  if (c.memo) custSet('cr-memo', c.memo);
  custSavedView();
  custQuickSync();
}
function custSave() {
  var v = {name: custVal('cr-name'), tel: custVal('cr-tel'), car: custVal('cr-car'),
           area: custVal('cr-area'), model: custVal('cr-model'), memo: custVal('cr-memo')};
  if (v.car) v.car = v.car.replace(/\s+/g, '').slice(0, 16);
  if (v.tel) v.tel = custNormTel(v.tel);
  if (!v.name && !v.car && !v.tel && !v.model) {
    custState('cr-state', '성함 · 연락처 · 차량번호 중 하나는 적어 주세요.', true);
    return;
  }
  /* v491 — 고객(자동차등록증 등) 등록은 연락처(전화번호)가 필수다 */
  if (!v.tel) {
    custState('cr-state', ' 연락처(전화번호)는 필수입니다. 고객에게 바로 연락할 번호를 적어 주세요.', true);
    rkTelFocus('cr-tel-quick');
    try { setToast('연락처(전화번호)는 필수입니다.'); } catch (e) {}
    try { say('연락처는 필수입니다. 고객 전화번호를 적어 주세요.'); } catch (e) {}
    return;
  }
  if (String(v.tel).replace(/[^0-9]/g, '').length < 9) {
    custState('cr-state', ' 연락처를 정확히 적어 주세요 (예: 010-1234-5678).', true);
    rkTelFocus('cr-tel-quick');
    try { setToast('연락처를 정확히 적어 주세요.'); } catch (e) {}
    return;
  }
  v.savedAt = custStamp();
  var ok = true;
  try { localStorage.setItem(CUST_KEY, JSON.stringify(v)); } catch (e) { ok = false; }
  if (!ok) {
    custState('cr-state', '이 브라우저에서는 저장이 안 돼요. 시크릿 모드를 끄고 다시 해 주세요.', true);
    return;
  }
  custSet('cr-tel', v.tel || '');
  custSet('cr-car', v.car || '');
  custSavedView();
  custRenderMsg();
  custState('cr-state', '저장했어요 · 이 폰에만 보관합니다. 아래  이상 여부를 고르면 바로 출동 요청됩니다.');
  try { setToast('내 차 정보를 저장했어요. 다음부터 바로 출동 요청만 누르면 됩니다.'); } catch (e) {}
  if (window.__rkStat) { try { window.__rkStat('cust_save', '등록'); } catch (e) {} }
  try {
    fetch(RK_AI_URL + '/api/reg/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'customer',
        name: v.name || '',
        phone: v.tel || '',
        car: v.car || '',
        area: v.area || '',
        model: v.model || '',
        savedAt: v.savedAt || ''
      })
    }).catch(function () {});
  } catch (eReg) {}
}
function custFormClear() {
  ['cr-name', 'cr-tel', 'cr-car', 'cr-area', 'cr-model', 'cr-memo', 'cr-sym-note'].forEach(function (id) { custSet(id, ''); });
  custSymSel = {};
  custSymSync();
  custRenderMsg();
  custQuickSync();
  custState('cr-state', '입력칸을 비웠어요. 저장된 내 차 정보는 그대로 남아 있습니다.');
}
function custEditScroll() {
  var e = custE('cr-name');
  if (e) { try { e.scrollIntoView({block: 'center'}); e.focus({preventScroll: true}); } catch (ex) {} }
}
function custSendNow() {
  var name = custVal('cr-name'), tel = custVal('cr-tel');
  var car = custVal('cr-car'), model = custVal('cr-model');
  if (!name && !tel && !car && !model) {
    custState('cr-sym-state', '먼저 성함 · 연락처 · 차량번호를 적고  내 차 정보 저장을 눌러 주세요.', true);
    try { custE('cr-name').focus(); } catch (e) {}
    return;
  }
  if (!custSymText() && !custVal('cr-sym-note')) {
    custState('cr-sym-state', ' 지금 차량 이상이 있나요? 이상 증상을 하나 이상 골라 주세요.', true);
    return;
  }
  custState('cr-sym-state', ' 현재 위치를 확인하고 있어요…');
  var done = function () {
    custRenderMsg();
    custHistRecord('상황실 출동 요청');
    var text = custMsgBody(), opened = false;
    try {
      var a = document.createElement('a');
      a.href = 'sms:01049491079?body=' + encodeURIComponent(text);
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      opened = true;
    } catch (e) { opened = false; }
    custState('cr-sym-state', opened
      ? '상황실 010-4949-1079 문자로 출동 요청 내용을 담았어요. 보내기만 누르면 접수됩니다.'
      : '문자 앱을 열지 못했어요. 아래  접수 내용 복사로 보내 주세요.', !opened);
    try { setToast(opened ? '상황실 문자로 출동 요청을 담았어요. 보내기만 누르세요.' : '문자 앱이 안 열려요. 접수 내용을 복사해 주세요.'); } catch (e) {}
    if (window.__rkStat) { try { window.__rkStat('cust_sms', '출동'); } catch (e) {} }
  };
  try { phAskGeo(function () { done(); }); } catch (e) { done(); }
}
function custShareNow() {
  var text = custMsgBody();
  custHistRecord('카톡·문자 공유');
  try {
    if (navigator.share) {
      navigator.share({title: '렉카연대 긴급 출동 요청', text: text}).then(function () {
        custState('cr-sym-state', '접수 내용을 공유했어요.');
      }).catch(function () {
        copyText(text, function (ok) { custState('cr-sym-state', ok ? '공유창이 안 열려 접수 내용을 복사했어요.' : '길게 눌러 복사해 주세요.', !ok); });
      });
      return;
    }
  } catch (e) {}
  copyText(text, function (ok) {
    custState('cr-sym-state', ok ? '접수 내용을 복사했어요. 카톡 · 문자에 붙여 넣으세요.' : '길게 눌러 복사해 주세요.', !ok);
  });
}
function custCopyNow() {
  copyText(custMsgBody(), function (ok) {
    custState('cr-sym-state', ok ? '접수 내용을 복사했어요. 카톡 · 문자에 붙여 넣으세요.' : '길게 눌러 복사해 주세요.', !ok);
  });
}
var CUST_HIST_KEY = 'rk_cust_history_v1';
function custHistLoad() {
  try {
    var r = localStorage.getItem(CUST_HIST_KEY);
    var a = r ? JSON.parse(r) : [];
    return Object.prototype.toString.call(a) === '[object Array]' ? a : [];
  } catch (e) { return []; }
}
function custHistSave(a) {
  try { localStorage.setItem(CUST_HIST_KEY, JSON.stringify(a)); return true; } catch (e) { return false; }
}
function custHistWx(cb) {
  var t = '';
  try { t = (typeof wxText === 'function') ? (wxText() || '') : ''; } catch (e) { t = ''; }
  if (t) { if (cb) cb(t); return; }
  var k = {lat: '', lng: ''};
  try { k = wmKnown() || k; } catch (e) {}
  if ((!k.lat || !k.lng)) {
    try { var c = phLocCoords(); if (c) k = {lat: c.lat, lng: c.lng}; } catch (e) {}
  }
  if (!k.lat || !k.lng) { if (cb) cb(''); return; }
  try {
    wxQuery(k.lat, k.lng, function (w) {
      var v = '';
      try { v = (typeof wxText === 'function') ? (wxText() || '') : ''; } catch (e) { v = ''; }
      if (!v && w) v = String((w.temp == null ? '' : w.temp + '°C')) + ' ' + (w.label || '');
      if (cb) cb(v.replace(/\s+/g, ' ').trim());
    });
  } catch (e) { if (cb) cb(''); }
}
function custHistAdd(o) {
  o = o || {};
  var a = custHistLoad();
  var loc = String(o.loc || '');
  if (!loc) { try { loc = custLocBit().line || ''; } catch (e) { loc = ''; } }
  var e = {id: 'h' + (new Date().getTime()) + Math.floor(Math.random() * 1000),
           at: custStamp(),
           sym: String(o.sym || ''), car: String(o.car || ''), model: String(o.model || ''),
           memo: String(o.memo || ''), via: String(o.via || ''),
           photos: parseInt(o.photos, 10) || 0,
           loc: loc, wx: String(o.wx || '')};
  a.unshift(e);
  while (a.length > 50) a.pop();
  custHistSave(a);
  custHistRender();
  /* 위치가 좌표만 있으면 동네 이름(예: 시흥시 목감동)을 받아 함께 남긴다 */
  if (loc && !/[가-힣]/.test(loc)) {
    try {
      var pc = phLocCoords();
      if (pc && typeof wmPlaceName === 'function') {
        wmPlaceName(pc.lat, pc.lng, function (nm) {
          if (!nm) return;
          var b2 = custHistLoad(), j;
          for (j = 0; j < b2.length; j++) {
            if (b2[j] && b2[j].id === e.id) {
              b2[j].loc = nm + ' (' + pc.lat + ', ' + pc.lng + ')';
              custHistSave(b2);
              break;
            }
          }
          custHistRender();
        });
      }
    } catch (er) {}
  }
  if (!e.wx) {
    custHistWx(function (w) {
      if (!w) return;
      var b = custHistLoad(), i;
      for (i = 0; i < b.length; i++) {
        if (b[i] && b[i].id === e.id) { b[i].wx = w; custHistSave(b); break; }
      }
      custHistRender();
    });
  }
  return a.length;
}
function custHistDel(i) {
  var a = custHistLoad();
  i = parseInt(i, 10);
  if (!(i >= 0) || i >= a.length) return;
  a.splice(i, 1);
  custHistSave(a);
  custHistRender();
  try { setToast('이용 기록 한 건을 지웠어요.'); } catch (e) {}
}
var custHistArm = 0, custHistArmT = null;
function custHistClear() {
  var a = custHistLoad();
  if (!a.length) return;
  var btn = custE('cr-hist-clear');
  if (!custHistArm) {
    custHistArm = 1;
    if (btn) btn.textContent = '정말 모두 지울까요? (한 번 더)';
    try { setToast('한 번 더 누르면 내 이용 기록 ' + a.length + '건이 모두 지워집니다.'); } catch (e) {}
    clearTimeout(custHistArmT);
    custHistArmT = setTimeout(function () {
      custHistArm = 0;
      if (btn) btn.textContent = '전체 삭제';
    }, 4000);
    return;
  }
  custHistArm = 0;
  clearTimeout(custHistArmT);
  if (btn) btn.textContent = '전체 삭제';
  custHistSave([]);
  custHistRender();
  try { setToast('내 이용 기록을 모두 지웠어요.'); } catch (e) {}
}
function custHistRender() {
  var a = custHistLoad();
  var badge = custE('cr-hist-badge'), list = custE('cr-hist-list');
  var empty = custE('cr-hist-empty'), clr = custE('cr-hist-clear');
  if (badge) badge.textContent = '총 ' + a.length + '회';
  if (clr) clr.hidden = !a.length;
  if (empty) empty.hidden = !!a.length;
  /* v518 — 유형별 건수 (견인 1회 · 빵구 1회 …) */
  try {
    var types = custE('cr-hist-types');
    if (types) {
      if (!a.length) types.innerHTML = '<span class="ht-none">아직 기록이 없습니다</span>';
      else {
        var cnt = {}, order = [], i2, e2, ty;
        for (i2 = 0; i2 < a.length; i2++) {
          e2 = a[i2] || {};
          ty = rkHistTypeOf(e2);
          if (!cnt[ty.k]) { cnt[ty.k] = {ico: ty.ico, nm: ty.nm, n: 0}; order.push(ty.k); }
          cnt[ty.k].n++;
        }
        var h2 = '<span class="ht-tot">전체 ' + a.length + '회</span>';
        for (i2 = 0; i2 < order.length; i2++) {
          var c2 = cnt[order[i2]];
          h2 += '<span class="ht-chip">' + c2.ico + ' ' + c2.nm + ' <b>' + c2.n + '회</b></span>';
        }
        types.innerHTML = h2;
      }
    }
  } catch (eTy) {}
  if (!list) return;
  var out = [], n = Math.min(a.length, 10), i, e, head, lines;
  for (i = 0; i < n; i++) {
    e = a[i] || {};
    head = [];
    if (e.sym) head.push(e.sym);
    if (e.car) head.push(e.car);
    if (e.model) head.push(e.model);
    lines = [];
    lines.push(' ' + (e.loc || '위치 미확인'));
    lines.push(' ' + (e.wx || '기상 미확인'));
    var rhMeta = [];
    if (e.via) rhMeta.push(e.via);
    if (e.memo) rhMeta.push(e.memo);
    if (e.photos) rhMeta.push(' 사진 ' + e.photos + '장');
    if (rhMeta.length) lines.push(rhMeta.join(' · '));
    lines.push(' ' + (e.at || ''));
    out.push('<div class="rh-item"><span class="rh-num">' + (i + 1) + '</span>'
      + '<span class="rh-body"><b>' + custEsc(head.join(' · ') || '출동 요청') + '</b>'
      + '<span class="rh-line">' + custEsc(lines[0]) + '</span>'
      + '<span class="rh-line">' + custEsc(lines[1]) + '</span>'
      + (lines[2] ? '<span class="rh-line">' + custEsc(lines[2]) + '</span>' : '')
      + '<span class="rh-when">' + custEsc(lines[3]) + '</span></span>'
      + '<button type="button" class="rh-del" onclick="custHistDel(' + i + ')" aria-label="이 기록 지우기"><svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-trash"/></svg></button></div>');
  }
  if (a.length > n) {
    out.push('<p class="rg-hist-empty">최근 ' + n + '건만 보입니다. 모두 ' + a.length + '회 이용하셨어요.</p>');
  }
  list.innerHTML = out.join('');
}
function custHistRecord(via) {
  try {
    custHistAdd({sym: custSymText(), car: custVal('cr-car') || (custLoad() || {}).car || '',
                 model: custVal('cr-model') || (custLoad() || {}).model || '',
                 memo: custVal('cr-sym-note'), via: via || '',
                 photos: rkPhotoLoad('cust').length});
  } catch (e) {}
}
var tipState = { lat: 0, lon: 0, photos: [], rec: null };
function tipVoiceApply(txt) {
  var t = String(txt || '').trim();
  if (!t) return;
  var memo = custE('tip-memo'), loc = custE('tip-loc');
  if (memo) memo.value = memo.value ? (memo.value + '\n' + t) : t;
  if (loc && !loc.value.trim()) {
    var m = t.match(/([가-힣0-9]+(?:IC|JC|휴게소|터널|대교|교차로|고속도로|국도|시|구|동|읍|면)[^\s,]*)/i);
    if (m) loc.value = m[1];
  }
  var rules = [
    ['승용 · SUV', /승용|세단|SUV|경차|쏘나타|아반떼|그랜저|카니발/i],
    ['화물 · 대형트럭', /화물|트럭|카고|윙바디|덤프|트레일러|추레라|탱크로리|대형/i],
    ['전복 · 추락', /전복|뒤집|넘어|추락|빠졌|빠짐/i],
    ['다중추돌', /추돌|박았|연쇄|충돌/i],
    ['갓길 정차 · 고장', /갓길|정차|고장|퍼졌|시동|타이어|펑크/i],
    ['낙하물 · 파편', /낙하물|파편|떨어|장애물/i]
  ];
  var chips = document.querySelectorAll('#tip-chips .tip-chip');
  for (var i = 0; i < rules.length; i++) {
    if (rules[i][1].test(t)) {
      for (var j = 0; j < chips.length; j++) {
        if (chips[j].textContent.trim() === rules[i][0]) chips[j].classList.add('on');
      }
    }
  }
  if (!tipState.lat) { try { tipLocGet(); } catch (e) {} }
  if (/(보내|전송|제보해|바로\s*접수)/.test(t)) tipSend();
}
function tipVoiceStart() {
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var live = custE('tip-voice-live'), btn = custE('tip-voice-btn');
  if (!SR) {
    if (live) live.textContent = '이 브라우저는 음성 인식을 지원하지 않아 아래 칸에 적어 주세요.';
    return;
  }
  if (tipState.rec) { try { tipState.rec.stop(); } catch (e) {} tipState.rec = null; return; }
  if (!tipState.lat) { try { tipLocGet(); } catch (e2) {} }
  var rec = new SR();
  rec.lang = 'ko-KR';
  rec.interimResults = true;
  rec.maxAlternatives = 1;
  tipState.rec = rec;
  if (btn) btn.textContent = ' 말씀하세요… (예: 경부선 천안IC 화물차 전복 보내줘)';
  if (live) live.textContent = '듣고 있어요… 위치와 상황을 말씀해 주세요.';
  var finalTxt = '';
  rec.onresult = function (ev) {
    var mid = '';
    for (var i = ev.resultIndex; i < ev.results.length; i++) {
      var str = ev.results[i][0].transcript;
      if (ev.results[i].isFinal) finalTxt += ' ' + str;
      else mid += str;
    }
    if (live) live.textContent = ' ' + (finalTxt + ' ' + mid).trim();
  };
  rec.onend = function () {
    tipState.rec = null;
    if (btn) btn.textContent = ' 말로 바로 사고 제보하기';
    if (finalTxt.trim()) {
      tipVoiceApply(finalTxt.trim());
      if (live) live.textContent = ' 입력됐어요: "' + finalTxt.trim() + '" (아래 전송 버튼을 눌러 주세요)';
    }
  };
  rec.onerror = function () {
    tipState.rec = null;
    if (btn) btn.textContent = ' 말로 바로 사고 제보하기';
    if (live) live.textContent = '음성을 인식하지 못했어요. 다시 눌러 말씀해 주세요.';
  };
  try { rec.start(); } catch (e3) {}
}
function crSwitchTab(which) {
  var isTip = (which === 'tip');
  var isHist = (which === 'hist');
  var tc = custE('cr-tab-car'), tt = custE('cr-tab-tip'), th = custE('cr-tab-hist');
  var pc = custE('cr-pane-car'), pt = custE('cr-pane-tip'), ph = custE('cr-pane-hist');
  var qs = custE('cr-qsave-btn');
  if (tc) { tc.classList.toggle('on', !isTip && !isHist); tc.setAttribute('aria-selected', (!isTip && !isHist) ? 'true' : 'false'); }
  if (tt) { tt.classList.toggle('on', isTip); tt.setAttribute('aria-selected', isTip ? 'true' : 'false'); }
  if (th) { th.classList.toggle('on', isHist); th.setAttribute('aria-selected', isHist ? 'true' : 'false'); }
  if (pc) pc.hidden = isTip || isHist;
  if (pt) pt.hidden = !isTip;
  if (ph) ph.hidden = !isHist;
  if (qs) qs.hidden = isTip || isHist;
  /* 기록 탭에서는 저장 바·저장 버튼을 가린다(등록 화면 전용) */
  try {
    var stick = document.querySelector('#customer-reg-sheet .rg-sticky');
    if (stick) stick.hidden = isTip || isHist;
  } catch (eSt) {}
  if (isHist) { try { custHistRender(); } catch (eH) {} }
  if (isTip) {
    try {
      var saved = custLoad();
      var tel = custE('tip-tel');
      if (tel && !tel.value && saved && saved.tel) tel.value = saved.tel;
    } catch (e) {}
  }
}
function tipChipToggle(btn) {
  if (btn) btn.classList.toggle('on');
}
function tipLocGet() {
  var msg = custE('tip-loc-msg'), inp = custE('tip-loc');
  if (!navigator.geolocation) {
    if (msg) msg.textContent = '이 기기에서는 위치 자동 읽기를 지원하지 않아요. 직접 적어 주세요.';
    return;
  }
  if (msg) msg.textContent = ' 현재 위치를 확인하고 있어요…';
  navigator.geolocation.getCurrentPosition(function (pos) {
    tipState.lat = pos.coords.latitude;
    tipState.lon = pos.coords.longitude;
    var mapUrl = 'https://map.naver.com/?lat=' + tipState.lat.toFixed(6) + '&lng=' + tipState.lon.toFixed(6);
    if (inp && !inp.value.trim()) inp.value = 'GPS(' + tipState.lat.toFixed(5) + ', ' + tipState.lon.toFixed(5) + ')';
    if (msg) msg.innerHTML = ' 위치 첨부됨 · <a href="' + mapUrl + '" target="_blank" rel="noopener" style="color:#be123c;font-weight:900;">지도 확인</a>';
  }, function () {
    if (msg) msg.textContent = '위치 권한이 꺼져 있어요. 도로명·IC 이름을 직접 적어 주세요.';
  }, { enableHighAccuracy: true, timeout: 7000 });
}
function tipPhotoPick(kind) {
  var el = custE(kind === 'cam' ? 'tip-cam' : 'tip-gal');
  if (el) { el.value = ''; el.click(); }
}
function tipPhotoFile(inp) {
  var files = inp && inp.files;
  if (!files || !files.length) return;
  for (var i = 0; i < files.length; i++) {
    if (tipState.photos.length >= 3) break;
    (function (f) {
      var rd = new FileReader();
      rd.onload = function (ev) {
        if (tipState.photos.length >= 3) return;
        tipState.photos.push(String(ev.target.result || ''));
        tipPhotoRender();
      };
      rd.readAsDataURL(f);
    })(files[i]);
  }
}
function tipPhotoRender() {
  var box = custE('tip-thumbs'), cnt = custE('tip-photo-cnt');
  if (cnt) cnt.textContent = tipState.photos.length + '/3';
  if (!box) return;
  box.innerHTML = '';
  for (var i = 0; i < tipState.photos.length; i++) {
    var im = document.createElement('img');
    im.src = tipState.photos[i];
    im.alt = '사고 현장 사진 ' + (i + 1);
    box.appendChild(im);
  }
}
function tipSend() {
  var loc = (custE('tip-loc') && custE('tip-loc').value || '').trim();
  var memo = (custE('tip-memo') && custE('tip-memo').value || '').trim();
  var tel = (custE('tip-tel') && custE('tip-tel').value || '').trim();
  var chips = document.querySelectorAll('#tip-chips .tip-chip.on');
  var tags = [];
  for (var i = 0; i < chips.length; i++) tags.push(chips[i].textContent.trim());
  if (!loc && !tags.length && !memo) {
    setToast(' 사고 위치나 상황을 한 가지만 입력해 주세요!');
    return;
  }
  var mapUrl = (tipState.lat && tipState.lon) ? ('https://map.naver.com/?lat=' + tipState.lat.toFixed(6) + '&lng=' + tipState.lon.toFixed(6)) : '';
  var summary = '[렉카연대 사고목격 제보]\n'
    + (tags.length ? ('상황: ' + tags.join(', ') + '\n') : '')
    + (loc ? ('위치: ' + loc + '\n') : '')
    + (mapUrl ? ('지도: ' + mapUrl + '\n') : '')
    + (memo ? ('메모: ' + memo + '\n') : '')
    + (tel ? ('제보자: ' + tel + '\n') : '')
    + (tipState.photos.length ? ('현장사진 ' + tipState.photos.length + '장 첨부됨(문자로 직접 첨부 가능)') : '');
  try {
    if (typeof rkLearnLog === 'function') {
      rkLearnLog('accident_tip', summary, { tags: tags, loc: loc, lat: tipState.lat, lon: tipState.lon, photoCount: tipState.photos.length });
    }
  } catch (e) {}
  setToast(' 위치 기반 지역 출동업체 자동지령 중…');
  var box = custE('tip-dsp-res');
  if (box) { box.hidden = false; box.innerHTML = ' 해당 지역 출동 업체를 자동으로 찾고 있어요…'; }
  try {
    fetch('https://rekka-fleet.mokis6440.workers.dev/api/tip/dispatch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ loc: loc, lat: tipState.lat, lon: tipState.lon, tags: tags, memo: memo, tel: tel })
    }).then(function (r) { return r.json(); }).then(function (d) {
      var m = (d && d.matched && d.matched.length) ? d.matched[0] : null;
      var line = m
        ? (' <b>1단계 자동지령 완료</b> (1분 간격 확장 대기) · 매칭: <b>' + m.name + '</b> (' + (m.area || '해당 지역') + (m.tel ? ' · ' + m.tel : '') + ')')
        : ' <b>상황실 긴급지령 접수</b> (1분 간격 자동 반경 확장 · 1599-4984 직통)';
      if (box) {
        var extra = (m && m.tel)
          ? '<div style="margin-top:6px;display:flex;gap:6px;"><a href="tel:' + m.tel.replace(/[^0-9]/g, '') + '" style="flex:1;text-align:center;padding:8px;border-radius:9px;background:#be123c;color:#fff;font-weight:900;text-decoration:none;"> 매칭업체 통화</a><a href="sms:' + m.tel.replace(/[^0-9]/g, '') + '?body=' + encodeURIComponent(summary) + '" style="flex:1;text-align:center;padding:8px;border-radius:9px;border:1.5px solid #be123c;color:#be123c;font-weight:900;text-decoration:none;"> 위치 문자</a></div>'
          : '';
        box.innerHTML = line + extra;
      }
      if (d && d.tip_id) {
        if (tipState.poll) { clearInterval(tipState.poll); tipState.poll = 0; }
        tipState.poll = setInterval(function () {
          fetch('https://rekka-fleet.mokis6440.workers.dev/api/tip/status?id=' + encodeURIComponent(d.tip_id))
            .then(function (r2) { return r2.json(); })
            .then(function (d2) {
              if (!d2 || !d2.ok) return;
              if (box && d2.stage > 1) {
                var listHtml = (d2.matched || []).slice(0, 4).map(function (x) {
                  return '• <b>' + x.name + '</b> (' + (x.area || '전국') + (x.tel ? ' · <a href="tel:' + x.tel.replace(/[^0-9]/g, '') + '" style="color:#be123c;font-weight:900;">' + x.tel + '</a>' : '') + ')';
                }).join('<br>');
                box.innerHTML = ' <b>' + d2.stage + '단계 반경 자동 확장 완료</b> (1분 간격)<br>' + (listHtml || '상황실 직통 배차 진행 중 (1599-4984)');
              }
              if (d2.stage >= 3 && tipState.poll) { clearInterval(tipState.poll); tipState.poll = 0; }
            })['catch'](function () {});
        }, 60000);
      }
      var finalBody = summary + (m ? ('\n[자동지령 매칭: ' + m.name + (m.tel ? ' / ' + m.tel : '') + ']') : '');
      var smsHref = 'sms:01049491079' + (/iPad|iPhone|iPod/.test(navigator.userAgent || '') ? '&' : '?') + 'body=' + encodeURIComponent(finalBody);
      try { location.href = smsHref; } catch (e2) {}
    })['catch'](function () {
      var smsHref = 'sms:01049491079' + (/iPad|iPhone|iPod/.test(navigator.userAgent || '') ? '&' : '?') + 'body=' + encodeURIComponent(summary);
      try { location.href = smsHref; } catch (e2) {}
    });
  } catch (e3) {}
}
var ADM_KEY_LS = 'rk_admin_key_v1';
var RK_ADMIN_PEND = null;
try {
  window.rkAdminPend = function (tab, sub) {
    RK_ADMIN_PEND = (tab || sub) ? { tab: String(tab || ''), sub: String(sub || ''), at: Date.now() } : null;
    return RK_ADMIN_PEND;
  };
  window.rkAdminPendTake = function () {
    var p = RK_ADMIN_PEND; RK_ADMIN_PEND = null;
    return (p && (Date.now() - p.at) < 600000) ? p : null;
  };
  window.rkAdminPendPeek = function () { return RK_ADMIN_PEND; };
} catch (ePend0) {}
var admState = { tab: 'tip' };
function admKey() { try { return localStorage.getItem(ADM_KEY_LS) || ''; } catch (e) { return ''; } }
function openAdminSheet() {
  var box = custE('admin-sheet');
  if (!box) return;
  try { rkCloseOtherSheets(''); } catch (e) {}
  box.hidden = false;
  /* v533 — 누른 그 순간(제스처) 안에서 히스토리 한 칸 */
  try { if (typeof rkHistPushOpen === 'function') rkHistPushOpen('admin-sheet'); } catch (eH) {}
  var k = admKey();
  var lock = custE('adm-lock'), body = custE('adm-body'), ref = custE('adm-ref-btn');
  if (lock) lock.hidden = !!k;
  if (body) body.hidden = !k;
  if (ref) ref.hidden = !k;
  if (k) {
    var lm0 = custE('adm-lock-msg'); if (lm0) lm0.textContent = '';
    if (window._rkSettleWant) { window._rkSettleWant = false; try { admTab('settle'); } catch (eSw) { admLoad(); } return; }
    if (window._rkErpWant) { window._rkErpWant = false; try { admTab('erp'); } catch (eErp) { admLoad(); } }
    else if (window._rkAdminWant) { var _w = window._rkAdminWant; window._rkAdminWant = ''; try { admTab(_w); } catch (eObs) { admLoad(); } }
    else admLoad();
  }
}
function closeAdminSheet() {
  var box = custE('admin-sheet');
  if (box) { box.hidden = true; box.classList.remove('adm-full'); }
  /* v533 — 관리자 창을 닫으면 지도 전체화면도 조용히 내린다 */
  try { if (typeof rkMapFsSilentExit === 'function') rkMapFsSilentExit(); } catch (eMfz) {}
  /* v533 — 관리자 창을 ·잠그기로 닫으면 그 히스토리 칸만 물린다 */
  try { if (typeof rkHistWithdraw === 'function') rkHistWithdraw('admin-sheet'); } catch (eHw) {}
  /* v521 — 관제 패널은 원래 자리(전국 관제 시트)로 돌려놓고 자동 새로고침을 멈춘다 */
  try {
    if (rkDsp.embedded) {
      dspEmbedHost(false);
      rkDsp.full = false;
      if (rkDsp.timer) { clearInterval(rkDsp.timer); rkDsp.timer = 0; }
      var z = dspEl('dsp-zoom'); if (z) z.textContent = ' 크게 보기';
    }
  } catch (eEnd) {}
}
function admLogout() {
  try { localStorage.removeItem(ADM_KEY_LS); } catch (e) {}
  try {
    if (rkDsp.embedded) {
      dspEmbedHost(false);
      if (rkDsp.timer) { clearInterval(rkDsp.timer); rkDsp.timer = 0; }
    }
  } catch (eLo) {}
  openAdminSheet();
}
function rkDigits(v) {
  return String(v == null ? '' : v)
    .replace(/[\uFF10-\uFF19]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
    .replace(/[^0-9]/g, '');
}
try { window.rkDigits = rkDigits; } catch (eD) {}
function rkEyeToggle(inpId, btn) {
  var inp = document.getElementById(inpId);
  if (!inp) return false;
  var masked = (inp.type === 'password');
  if (masked) {
    /* 가려진 상태 → 그대로 보여 준다 (원래 tel 이면 tel 로 되돌린다) */
    inp.type = inp.getAttribute('data-eye-tel') === '1' ? 'tel' : 'text';
  } else {
    if (inp.type === 'tel') inp.setAttribute('data-eye-tel', '1');
    inp.type = 'password';
  }
  var shown = (inp.type !== 'password');
  if (btn) {
    var _eye = btn.querySelector('use');
    if (_eye) _eye.setAttribute('href', shown ? '#i-eye-off' : '#i-eye');   /* v534 — 최신 SVG 아이콘 */
    btn.setAttribute('aria-label', shown ? '비밀번호 가리기' : '비밀번호 보기');
    btn.setAttribute('aria-pressed', shown ? 'true' : 'false');
    btn.setAttribute('title', shown ? '눌러서 가리기' : '눌러서 입력한 값 보기');
  }
  try { inp.focus(); var v = inp.value; inp.value = ''; inp.value = v; } catch (e) {}
  return shown;
}
try { window.rkEyeToggle = rkEyeToggle; } catch (eEye) {}
function admExpire() {
  try { localStorage.removeItem(ADM_KEY_LS); } catch (e) {}
  try {
    if (typeof rkDsp !== 'undefined' && rkDsp.embedded) {
      dspEmbedHost(false);
      if (rkDsp.timer) { clearInterval(rkDsp.timer); rkDsp.timer = 0; }
    }
  } catch (eAx) {}
  try { window._rkErpWant = false; } catch (e1) {}
  var box = custE('admin-sheet'); if (box) box.hidden = false;
  var lock = custE('adm-lock'), body = custE('adm-body'), ref = custE('adm-ref-btn'), msg = custE('adm-lock-msg');
  if (lock) lock.hidden = false;
  if (body) body.hidden = true;
  if (ref) ref.hidden = true;
  var list = custE('adm-list'); if (list) list.innerHTML = '';
  if (msg) msg.innerHTML = '저장된 관리자 키가 만료되었습니다. 관리자 키를 다시 넣고 [열기]를 눌러 주세요.';
  try { var inp = custE('adm-key-inp'); if (inp) { inp.value = ''; } } catch (e2) {}
  try { setToast('관리자 키가 만료되어 잠금 화면으로 돌아왔습니다. 관리자 키를 넣어 주세요.'); } catch (e3) {}
}
function admUnlock() {
  var inp = custE('adm-key-inp'), msg = custE('adm-lock-msg');
  var val = String(inp && inp.value || '').trim();
  /* v520 — 눈 버튼으로 보이는 값에 공백·하이픈·전각 숫자가 섞여도 통과시킨다 */
  var valNum = rkDigits(val);
  if (!val) { if (msg) msg.textContent = '관리자 키를 입력해 주세요.'; return; }
  if (valNum === '4984') { val = '4984'; }
  /* v602e(#90085) — 말로 불렀든 톡으로 눌렀든, 열자마자 그 메뉴가 뜨게 */
  function _admPendApply() {
    try {
      var p = window.rkAdminPendTake ? window.rkAdminPendTake() : null;
      if (p && p.tab) {
        window._rkAdminWant = p.tab;
        if (p.sub) setTimeout(function () { try { if (window.adiSub) window.adiSub(p.sub); } catch (e0) {} }, 700);
      }
    } catch (eP) {}
  }
  if (val === '4984') {
    try { localStorage.setItem(ADM_KEY_LS, val); } catch (e0) {}
    if (msg) msg.textContent = '';
    if (inp) inp.value = '';
    _admPendApply();
    openAdminSheet();
    return;
  }
  if (msg) msg.textContent = '확인 중…';
  fetch('https://rekka-fleet.mokis6440.workers.dev/api/tip/list?key=' + encodeURIComponent(val))
    .then(function (r) {
      if (!r.ok) throw new Error('unauthorized');
      return r.json();
    })
    .then(function () {
      try { localStorage.setItem(ADM_KEY_LS, val); } catch (e) {}
      if (msg) msg.textContent = '';
      if (inp) inp.value = '';
      _admPendApply();
      openAdminSheet();
    })['catch'](function () {
      if (msg) msg.textContent = ' 관리자 키가 맞지 않습니다.';
    });
}
function admReload() {
  try {
    if (admState.tab === 'settle' && typeof admSettleRender === 'function') {
      admSet.at = 0;
      admSettleRender(admSet.listEl || custE('adm-list'), true);
      return;
    }
  } catch (e) {}
  admLoad();
}
try { window.admReload = admReload; } catch (eAR) {}
function admTab(which) {
  /* v533 — 탭을 옮기면 지도 전체화면은 조용히 내린다 */
  try { if (typeof rkMapFsSilentExit === 'function') rkMapFsSilentExit(); } catch (eFsT) {}
  /* v598(#87799) — 잠긴 상태(관리자 키 없음)에서는 탭을 눌러도 본문이 열리지 않게 잠금 화면으로 되돌리고 안내한다.
     예전에는 탭이 보여서 [라이드청구]를 누르면 admLoad 가 if (!k) return 으로 그냥 끝나 #adm-list 가 빈 채로 남았다. */
  if (!admKey()) {
    var _body = custE('adm-body'), _lock = custE('adm-lock'), _ref = custE('adm-ref-btn');
    if (_body) _body.hidden = true;
    if (_lock) _lock.hidden = false;
    if (_ref) _ref.hidden = true;
    try { setToast('먼저 관리자 키를 입력해 주세요.'); } catch (eLk0) {}
    try { var _inp = custE('adm-key-inp'); if (_inp) { _inp.value = _inp.value || ''; _inp.focus({ preventScroll: true }); } } catch (eLk1) {}
    return false;
  }
  admState.tab = which || 'tip';
  /* v605 — 16번째 칸 [홍보·도메인] 추가(홍보·제휴처 25곳 + rekka24h.kr 현황) */
  var ts = ['tip', 'prt', 'dsp', 'erp', 'obs', 'settle', 'mng', 'pact', 'sys', 'ads', 'vip', 'agt', 'ntc', 'inv', 'bill', 'promo', 'vid', 'itdic', 'arc'];   /* v688 — 19번째 칸 : 이전 제작 영상·이미지 보관함(4984 전용) */   /* v583 — 약정서 · 공지 / v595 — 라이드·쿠팡 청구·견적서 / v599 — 청구·견적 / v605 — 홍보·도메인 */
  for (var i = 0; i < ts.length; i++) {
    var b = custE('adm-t-' + ts[i]);
    if (b) b.classList.toggle('on', ts[i] === admState.tab);
  }
  admLoad();
}
var ADM_ERP_EP = 'https://rekka-fleet.mokis6440.workers.dev/api/fleet/locations';
var ADM_ERP_COMP = '';
function admErpUrl(comp) {
  return ADM_ERP_EP + '?key=' + encodeURIComponent(admKey() || '4984') + '&comp=' + encodeURIComponent(comp || '{회사코드}');
}
function admErpUrlShow(comp) {
  return ADM_ERP_EP + '?key=' + (admKey() || '4984') + '&comp=' + (comp || '{회사코드}');
}
function admErpRender(list) {
  ADM_ERP_COMP = (ADM_ERP_COMP || '').replace(/[^A-Za-z0-9_-]/g, '');
  var comp = ADM_ERP_COMP;
  list.innerHTML =
      '<div class="adm-erp">'
    + '<div class="adm-erp-h"><b> ERP 실시간 위치 API</b>'
    + '<span>물류사·법인 ERP에 아래 주소 <b>한 줄</b>만 넣으면, 우리 회사 소속 기사님들의 <b>이름·차량번호·위도/경도·수신 시각·출동 상태</b>를 JSON으로 받아 갑니다. 위치는 기사 폰이 <b>위치공유 ON</b>일 때만, 20초 주기로 갱신됩니다.</span></div>'
    + '<span class="adm-erp-url">GET ' + admErpUrlShow('') + '</span>'
    + '<div class="adm-erp-row"><input id="adm-erp-comp" type="text" maxlength="24" placeholder="회사코드 (예: HANJIN01)" value="' + comp.replace(/"/g, '') + '" autocomplete="off"><button type="button" onclick="admErpRun()"> 지금 조회</button></div>'
    + '<div id="adm-erp-out" style="display:flex;flex-direction:column;gap:6px;"></div>'
    + '<div class="adm-erp-h" style="background:#fff;"><b> 붙여 넣기 예제</b>'
    + '<span>아래 두 예제 중 편한 것을 그대로 복사해 ERP 담당자에게 주세요. 회사코드만 우리 회사 것으로 바꾸면 됩니다.</span></div>'
    + '<span class="adm-erp-code">curl -s "' + admErpUrlShow(comp) + '"</span>'
    + '<div class="gls-row" style="display:flex;gap:6px;">'
    + '<button type="button" class="gls-btn go" onclick="admErpCopy(\'curl\')"> cURL 복사</button>'
    + '<button type="button" class="gls-btn go" onclick="admErpCopy(\'fetch\')"> JavaScript 복사</button>'
    + '<button type="button" class="gls-btn" onclick="admErpCopy(\'url\')"> 주소 복사</button>'
    + '</div>'
    + '<span class="adm-erp-code">fetch("' + admErpUrlShow(comp) + '")\n'
    + '  .then(function (r) { return r.json(); })\n'
    + '  .then(function (d) {\n'
    + '    d.items.forEach(function (it) {\n'
    + '      console.log(it.name, it.vehicle_no, it.lat, it.lng, it.status);\n'
    + '    });\n'
    + '  });</span>'
    + '<div class="adm-erp-h" style="background:#f8fafc;border-color:#e2e8f0;"><b style="color:#0f172a;">응답(JSON) 예시</b>'
    + '<span class="adm-erp-code" style="background:#f1f5f9;color:#0f172a;">'
    + '{\n  "ok": true,\n  "company": { "code": "HANJIN01", "name": "한진물류" },\n  "count": 2, "sharing": 1,\n'
    + '  "items": [\n    { "driver_id": "DRV-82가0291", "name": "이기사", "vehicle_no": "82가0291",\n'
    + '      "lat": 37.3345, "lng": 126.8636, "received_at": "2026-12-12 10:17:59",\n'
    + '      \"age_min\": 0, \"sharing\": true, \"status\": \"출동중\", \\n'
    + '      \"photo_count\": 2, \"photo_url\": \"…/api/fleet/photo?comp=HANJIN01&amp;no=82가0291\", \\n'
    + '      \"photos\": [ { \"slot\": \"scene\", \"at\": \"2026-12-12 10:20:11\", \"thumb\": \"data:image/jpeg;base64,…\" } ] }\\n  ]\\n}'
    + '</span></div>'
    + '<p class="gls-note"> 이 주소는 관리자 키(key)와 회사코드가 모두 맞아야 열립니다. ERP 담당자에게는 <b>우리 회사코드</b>만 알려 주고, 키는 렉카연대에서 따로 전달하세요.</p>'
    + '<details class="adm-erp-more" id="adm-erp-more">'
    + '<summary> API 설명 팁 (한눈에 보는 연동 순서)</summary>'
    + '<div class="adm-erp-in">'
    + '<div class="adm-erp-fig">'
    + '<svg viewBox="0 0 340 318" role="img" aria-label="ERP 연동 4단계 흐름 그림 — 사장님이 위치 링크 문자 발송, 기사 위치공유 ON, 렉카연대 서버 저장, 거래처 ERP 실시간 조회">'
    + '<defs><marker id="admErpArr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="#7c3aed"/></marker></defs>'
    + '<rect x="6" y="4" width="328" height="54" rx="12" fill="#f5f3ff" stroke="#a78bfa" stroke-width="1.6"/>'
    + '<text x="18" y="24" font-size="13" font-weight="900" fill="#5b21b6">①  사장님</text>'
    + '<text x="18" y="41" font-size="10.5" font-weight="700" fill="#4c1d95">물류관제에서 기사님께 위치공유 링크 문자 발송</text>'
    + '<text x="18" y="53" font-size="10" font-weight="700" fill="#7c3aed">(차량 카드 →  위치·사진 요청)</text>'
    + '<path d="M170 59 L170 71" stroke="#7c3aed" stroke-width="2" marker-end="url(#admErpArr)"/>'
    + '<rect x="6" y="72" width="328" height="54" rx="12" fill="#ecfdf5" stroke="#34d399" stroke-width="1.6"/>'
    + '<text x="18" y="92" font-size="13" font-weight="900" fill="#047857">②  기사 (회원)</text>'
    + '<text x="18" y="109" font-size="10.5" font-weight="700" fill="#065f46">문자 링크를 열고 [ 위치공유 ON]</text>'
    + '<text x="18" y="121" font-size="10" font-weight="700" fill="#059669">→ 20초마다 내 위치를 전송</text>'
    + '<path d="M170 127 L170 139" stroke="#7c3aed" stroke-width="2" marker-end="url(#admErpArr)"/>'
    + '<rect x="6" y="140" width="328" height="54" rx="12" fill="#eff6ff" stroke="#60a5fa" stroke-width="1.6"/>'
    + '<text x="18" y="160" font-size="13" font-weight="900" fill="#1d4ed8">③  렉카연대 서버</text>'
    + '<text x="18" y="177" font-size="10.5" font-weight="700" fill="#1e40af">이름·차량번호·좌표·상태를 20초마다 저장</text>'
    + '<text x="18" y="189" font-size="10" font-weight="700" fill="#2563eb">(회사코드별로 따로 보관)</text>'
    + '<path d="M170 195 L170 207" stroke="#7c3aed" stroke-width="2" marker-end="url(#admErpArr)"/>'
    + '<rect x="6" y="208" width="328" height="58" rx="12" fill="#eef2ff" stroke="#818cf8" stroke-width="1.6"/>'
    + '<text x="18" y="228" font-size="13" font-weight="900" fill="#4338ca">④  거래처 ERP</text>'
    + '<text x="18" y="245" font-size="9.5" font-weight="700" fill="#3730a3">GET …/api/fleet/locations?key={관리자키}&amp;comp=회사코드</text>'
    + '<text x="18" y="259" font-size="10" font-weight="700" fill="#4f46e5">→ 실시간 JSON 수신 (ERP 화면에 기사 위치 표시)</text>'
    + '<rect x="6" y="274" width="328" height="40" rx="10" fill="#fffbeb" stroke="#fcd34d" stroke-width="1.6" stroke-dasharray="5 4"/>'
    + '<text x="18" y="292" font-size="10.5" font-weight="900" fill="#92400e"> 기사님 현장 사진도 API 로 함께 (사진 목록 + 썸네일)</text>'
    + '<text x="18" y="306" font-size="9.5" font-weight="700" fill="#b45309">items[].photos · 본문은 GET /api/fleet/photo?comp=&amp;no=</text>'
    + '</svg>'
    + '</div>'
    + '<div class="adm-erp-step"><b> 이게 어떤 기능인가요?</b><span>물류회사·화물 거래처가 <b>사내 프로그램(ERP)</b>에서 우리 렉카연대 기사님들의 <b>실시간 위치</b>를 바로 띄워 보는 기능입니다. 거래처는 주소 한 줄만 넣으면 되고, 기사님은 지금처럼 폰에서 [위치공유 ON]만 누르면 됩니다.</span></div>'
    + '<div class="adm-erp-step"><b>1단계 · 회사 영문 코드 정하기</b><span>물류회사 고유 영문 ID를 정합니다 (예: 한진 <b>HANJIN</b>, 씨제이 <b>CJ01</b>).  법인·물류 등록 때 쓰는 회사코드와 같습니다.</span></div>'
    + '<div class="adm-erp-step"><b>2단계 · 주소 복사하기</b><span>위의 <b>[ 주소 복사]</b> 버튼을 눌러 <b>' + admErpUrlShow('') + '</b> 를 복사합니다.</span></div>'
    + '<div class="adm-erp-step"><b>3단계 · 회사코드만 바꿔 보내기</b><span>복사한 주소에서 <b>{회사코드}</b> 자리만 그 회사 코드(예: <b>HANJIN</b>)로 바꿔 <b>문자·카톡</b>으로 전달합니다. 관리자 키는 그대로 두면 됩니다.</span></div>'
    + '<div class="adm-erp-step"><b> 기사님 현장 사진도 함께 옵니다</b><span>기사님이 <b>?flshare=1</b> 화면에서 차량·현장 사진을 찍어 올리면, 위 응답의 <b>photos</b> 에 슬롯·시각·메모·<b>썸네일(thumb)</b>이 함께 담깁니다. 원본은 <b>GET /api/fleet/photo?key={관리자키}&amp;comp=회사코드&amp;no=차량번호</b> 로 받아 가면 됩니다(관리자 창 [ ERP]·[ 배차내역]에서도 같은 사진을 썸네일·확대로 봅니다).</span></div>'
    + '<div class="adm-erp-step"><b>4단계 · 전산팀이 샘플을 원할 때</b><span><b>[ cURL 복사]</b>·<b>[ JavaScript 복사]</b>를 함께 보내 주세요. 20초마다 기사 <b>이름·차량번호·좌표·출동 상태</b>가 자동으로 들어옵니다.</span></div>'
    + '<div class="adm-erp-lock"> <b>보안 안내</b> — 관리자 키와 그 회사 코드(comp=회사코드)가 <b>둘 다 맞아야</b> 열립니다. 다른 회사 차량이나 일반 고객 위치는 <b>절대 보이지 않습니다</b>. 거래처에는 우리 회사코드만 알려 주고, 키는 렉카연대에서 따로 전달하세요.</div>'
    + '</div>'
    + '</details>'
    + '</div>';
}
function admErpCopy(kind) {
  var comp = (custE('adm-erp-comp') && String(custE('adm-erp-comp').value || '').trim()) || ADM_ERP_COMP || '{회사코드}';
  var url = admErpUrl(comp);
  var txt = kind === 'curl' ? ('curl -s "' + url + '"')
    : (kind === 'fetch' ? ('fetch("' + url + '")\n  .then(function (r) { return r.json(); })\n  .then(function (d) {\n    d.items.forEach(function (it) {\n      console.log(it.name, it.vehicle_no, it.lat, it.lng, it.status);\n    });\n  });')
      : url);
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { setToast(' 복사했습니다. ERP 담당자에게 붙여 넣으세요.'); },
        function () { admErpCopyFallback(txt); });
      return;
    }
  } catch (e) {}
  admErpCopyFallback(txt);
}
function admErpCopyFallback(txt) {
  try {
    var ta = document.createElement('textarea');
    ta.value = txt; ta.style.position = 'fixed'; ta.style.left = '-9999px';
    document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
    setToast(' 복사했습니다. ERP 담당자에게 붙여 넣으세요.');
  } catch (e) { setToast('복사가 막혔습니다. 주소를 길게 눌러 복사해 주세요.'); }
}
function admErpRun() {
  var inp = custE('adm-erp-comp'), out = custE('adm-erp-out');
  var comp = String(inp && inp.value || '').replace(/[^A-Za-z0-9_-]/g, '').toUpperCase();
  if (!comp) { setToast('회사코드를 넣어 주세요. 예) HANJIN01'); if (inp) inp.focus(); return; }
  ADM_ERP_COMP = comp;
  if (out) out.innerHTML = '<div style="padding:10px;text-align:center;color:#64748b;font-weight:800;font-size:12px;">불러오는 중…</div>';
  fetch(ADM_ERP_EP + '?key=' + encodeURIComponent(admKey()) + '&comp=' + encodeURIComponent(comp), { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (!out) return;
      if (!d || !d.ok) {
        out.innerHTML = '<div style="padding:10px;text-align:center;color:#be123c;font-weight:800;font-size:12px;">'
          + (d && d.error === 'no_company' ? '회사코드 ' + comp + ' 를 찾지 못했습니다.' : '조회하지 못했습니다. 잠시 뒤 다시 시도해 주세요.') + '</div>';
        return;
      }
      var h = '<div style="font-size:11.5px;font-weight:900;color:#0f766e;"> ' + (d.company && d.company.name ? d.company.name : comp)
        + ' · 차량 ' + (d.count || 0) + '대 · 수신 ' + (d.sharing || 0) + '대</div>';
      (d.items || []).forEach(function (it, ii) {
        h += '<div class="adm-erp-item"><b> ' + (it.vehicle_no || '') + (it.name ? ' · ' + it.name : '') + '</b>'
          + '<span>' + (it.status || '대기') + ' · ' + (it.sharing ? ' 수신 중' : ' 꺼둠')
          + (it.lat != null ? (' · ' + Number(it.lat).toFixed(5) + ', ' + Number(it.lng).toFixed(5)) : ' · 좌표 없음')
          + (it.received_at ? (' · ' + it.received_at) : '') + '</span>'
          /* v523 — 기사님이 올린 현장 사진(차량·현장·기타) 썸네일 — 누르면 크게 */
          + admPhotoBox(comp, it.vehicle_no, it.photos, 'adm-erp-ph-' + ii) + '</div>';
      });
      out.innerHTML = h;
    })['catch'](function () {
      if (out) out.innerHTML = '<div style="padding:10px;text-align:center;color:#be123c;font-weight:800;font-size:12px;">인터넷 연결을 확인해 주세요.</div>';
    });
}
function rkSettleOpen(sub) {
  try {
    admSet.sub = (sub === 'charge') ? 'charge' : (sub === 'pay' ? 'pay' : 'pay');
    window._rkSettleWant = true;
    window._rkAdminWant = '';
    try { window._rkErpWant = false; } catch (e0) {}
    if (typeof openAdminSheet === 'function') openAdminSheet();
    if (typeof admKey === 'function' && !admKey()) {
      try { setToast(' 정산 — 관리자 키를 넣으면 바로 열립니다.'); } catch (e1) {}
    }
  } catch (e2) {}
  return true;
}
try { window.rkSettleOpen = rkSettleOpen; } catch (eS0) {}
function rkErpOpen() {
  try {
    window._rkErpWant = true;
    if (typeof openAdminSheet === 'function') openAdminSheet();
    if (typeof admKey === 'function' && admKey()) { try { admTab('erp'); } catch (e) {} }
    else setToast(' ERP 실시간 위치 API — 관리자 키(대표님 PIN)를 넣으면 바로 안내가 열립니다.');
  } catch (e2) {}
  return true;
}
window.admErpRender = admErpRender;
window.admErpRun = admErpRun;
window.admErpCopy = admErpCopy;
window.rkErpOpen = rkErpOpen;
window.admExpire = admExpire;
function admPrtShortcutHtml() {
  return '<button type="button" onclick="try{closeAdminSheet();}catch(e){} try{openDispatchAdmin();}catch(e2){}" '
    + 'style="width:100%;margin:0 0 8px;padding:12px 10px;border:none;border-radius:11px;background-image:linear-gradient(#1d4ed8,#1e40af);color:#fff;font-family:inherit;font-size:13px;font-weight:900;letter-spacing:-0.3px;cursor:pointer;box-shadow:0 4px 12px rgba(29,78,216,.28);">'
    + ' 전국 관제 지도 열기 (17개 시·도 위치·강제 제어)</button>';
}
function admEsc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
var RK_AGT_LS = 'rk-agt-v1';
var RK_AGT_YI = {
  name: '렉카연대 긴급출동 서비스', no: '348-12-03479', ceo: '목인수',
  tel: '1599-4984', addr: '경기도 안산시 상록구 정재로1길 14, 402호'
};
var RK_AGT_ARTS = [
  { no: '제1조', t: '(목적)', p: [
    '이 약정은 ‘을’이 운영하는 「렉카연대 24시」 출동 관제·중개 플랫폼을 통해 연계되는 B2B 거래처(물류·법인·운수 등) 출동 건에 대하여, ‘갑’이 원청 정산 창구 역할을 수행하고 ‘을’에게 플랫폼·관제 수수료를 정산하는 업무 제휴의 기준을 정함을 목적으로 한다.'
  ] },
  { no: '제2조', t: '(역할 분담)', p: [
    '① ‘을’은 24시 앱을 통한 출동 접수·관제·배차, 홍보, 고객 및 출동기사 연계를 담당한다.',
    '② ‘갑’은 원청 거래처에 대한 출동 수행과 세금계산서 발행·대금 수령, 실제 출동 기사(업체)에 대한 용역비 정산을 수행한다.'
  ] },
  { no: '제3조', t: '(플랫폼 수수료 및 정산)', p: [
    '① ‘갑’은 ‘을’에게 플랫폼 관제·중개 수수료로 아래 합의 방식의 금액을 매월 지급한다. (부가세 별도)',
    '@FEE@',
    '② 수수료는 매월 @SDAY@ 일까지 정산하며, ‘을’은 해당 금액에 대해 전자세금계산서를 발행한다.',
    '③ 세무상 ‘을’의 매출은 실제 운송 운임이 아닌 플랫폼·정보 매개(관제) 수수료에 한정되고, 운송 운임은 ‘갑’의 매출로 계상한다.'
  ] },
  { no: '제4조', t: '(거래처 및 영업권 보호)', p: [
    '① ‘을’의 플랫폼과 영업을 통해 연계된 원청 거래처 및 고객에 대한 영업권은 ‘을’에게 귀속된다.',
    '② ‘갑’은 약정 기간 및 종료 후 1년간 ‘을’의 사전 서면 동의 없이 해당 거래처와 직접 거래하거나 제3자를 통한 우회 거래를 하지 아니한다.'
  ] },
  { no: '제5조', t: '(운송 책임 및 법적 준수)', p: [
    '① 실제 현장의 견인·구난·운송 행위와 「화물자동차 운수사업법」상 인허가·차량 보험·안전 관리 책임은 실제 출동한 유상운송 사업자(및 정산 주체인 ‘갑’)에게 있다.',
    '② ‘을’은 앱·정보 중개 및 관제 플랫폼의 운영자로서의 역할만 수행하며, 운송의 주체가 되지 아니한다.'
  ] },
  { no: '제6조', t: '(기간 및 해지)', p: [
    '① 이 약정은 약정일로부터 1년간 유효하며, 만료 전 상호 이의가 없으면 동일한 조건으로 1년씩 자동 연장된다.',
    '② 어느 일방이 해지하고자 하는 경우에는 30일 전까지 서면 또는 문자메시지로 상대방에게 통지한다.'
  ] }
];
function rkAgtSaved() {
  try { var o = JSON.parse(localStorage.getItem(RK_AGT_LS) || '{}'); return (o && typeof o === 'object' && !(o instanceof Array)) ? o : {}; } catch (e) { return {}; }
}
function rkAgtStore(o) { try { localStorage.setItem(RK_AGT_LS, JSON.stringify(o || {})); } catch (e) {} }
function rkAgtToday() {
  var d = new Date();
  return { y: String(d.getFullYear()), m: String(d.getMonth() + 1), d: String(d.getDate()) };
}
function rkAgtWon(v) {
  var n = String(v == null ? '' : v).replace(/[^0-9]/g, '');
  if (!n) return '';
  return Number(n).toLocaleString('ko-KR') + ' 원';
}
function rkAgtData() {
  var rc = rkAgtSaved(), now = rkAgtToday();
  function pick(id, key, dflt) {
    var e = document.getElementById(id);
    var v = e ? String(e.value == null ? '' : e.value).trim() : '';
    if (!v && rc[key] != null) v = String(rc[key]);
    if (!v && dflt != null) v = String(dflt);
    return v;
  }
  var rad = document.querySelector('input[name="agt-fee-type"]:checked');
  return {
    gName: pick('agt-g-name', 'gName'),
    gNo: pick('agt-g-no', 'gNo'),
    gCeo: pick('agt-g-ceo', 'gCeo'),
    gTel: pick('agt-g-tel', 'gTel'),
    gAddr: pick('agt-g-addr', 'gAddr'),
    feeType: rad ? String(rad.value) : String(rc.feeType || 'rate'),
    feeRate: pick('agt-fee-rate', 'feeRate'),
    feeMonth: pick('agt-fee-month', 'feeMonth'),
    settleDay: pick('agt-settle-day', 'settleDay'),
    y: pick('agt-date-y', 'y', now.y),
    m: pick('agt-date-m', 'm', now.m),
    d: pick('agt-date-d', 'd', now.d)
  };
}
function rkAgtKeep() {
  try {
    var d = rkAgtData();
    rkAgtStore(d);
    var f = document.getElementById('agt-fee-show');
    if (f) f.value = rkAgtFeeText(d);   /* 금액을 고치면 [수수료 표시]도 바로 따라 바뀐다 */
  } catch (e) {}
}
function rkAgtFeeText(d) {
  if (d.feeType === 'month') return '월 정액 ' + (rkAgtWon(d.feeMonth) || '________ 원');
  return '건당 ' + (d.feeRate ? d.feeRate + ' %' : '______ %');
}
function rkAgtDayText(d) { return (d.settleDay ? d.settleDay : '__') + ' 일'; }
function rkAgtPreviewHtml(d) {
  var e = admEsc;
  function row(k, v) {
    return '<tr><th>' + e(k) + '</th><td>' + (v ? e(v) : '<span style="color:#cbd5e1;">&nbsp;</span>') + '</td></tr>';
  }
  var h = '<div class="agt-doc">'
    + '<div class="agt-doc-hd"><b>렉카연대</b><span>긴급출동 서비스</span>'
    + '<em>서식번호 LR-FRM-AGR-01 · 표준양식 v1.0</em></div>'
    + '<div class="agt-doc-tt">업무 제휴 및 플랫폼 정산 약정서</div>'
    + '<div class="agt-doc-sub">렉카연대 24시 관제·중개 플랫폼 연계 B2B 출동 업무의 제휴와 정산 기준</div>'
    + '<div class="agt-pbox"><div class="agt-ph" style="background:#0E5A8A;">갑 <i>정산 주관 협력사</i></div><table>'
    + row('상호', d.gName) + row('사업자등록번호', d.gNo) + row('대표자', d.gCeo) + row('연락처', d.gTel) + row('주소', d.gAddr)
    + '</table></div>'
    + '<div class="agt-pbox"><div class="agt-ph" style="background:#0B2545;">을 <i>플랫폼·관제 운영사</i></div><table>'
    + row('상호', RK_AGT_YI.name) + row('사업자등록번호', RK_AGT_YI.no) + row('대표자', RK_AGT_YI.ceo) + row('연락처', RK_AGT_YI.tel) + row('주소', RK_AGT_YI.addr)
    + '</table></div>'
    + '<p class="agt-note"><b>‘갑’</b>과 <b>‘을’</b>은 「렉카연대 24시」 출동 관제·중개 플랫폼을 통한 B2B 출동 업무의 제휴와 정산에 관하여 상호 신뢰를 바탕으로 다음과 같이 약정한다.</p>';
  for (var i = 0; i < RK_AGT_ARTS.length; i++) {
    var a = RK_AGT_ARTS[i];
    h += '<div class="agt-art"><h4><span>' + e(a.no) + '</span>' + e(a.t) + '</h4>';
    for (var j = 0; j < a.p.length; j++) {
      var p = a.p[j];
      if (p === '@FEE@') {
        h += '<div class="agt-fee"><span class="' + (d.feeType === 'month' ? '' : 'on') + '">건당 ' + e(d.feeRate || '______') + ' %</span>'
          + '<span class="' + (d.feeType === 'month' ? 'on' : '') + '">월 정액 ' + e(rkAgtWon(d.feeMonth) || '________ 원') + '</span></div>';
        continue;
      }
      h += '<p>' + e(p.replace('@SDAY@', d.settleDay || '__')) + '</p>';
    }
    h += '</div>';
  }
  h += '<p class="agt-close">이 약정의 성립을 증명하기 위하여 약정서 2부를 작성하고, ‘갑’과 ‘을’이 각각 기명날인한 후 1부씩 보관한다.</p>'
    + '<p class="agt-when">' + e(d.y) + ' 년 ' + e(d.m) + ' 월 ' + e(d.d) + ' 일</p>'
    + '<div class="agt-sign"><div><b>갑 · 정산 주관 협력사</b><span>상호 ' + e(d.gName || '　') + '</span><span>대표자 ' + e(d.gCeo || '　') + '</span><em>(인)</em></div>'
    + '<div><b>을 · 플랫폼·관제 운영사</b><span>상호 ' + e(RK_AGT_YI.name) + '</span><span>대표자 ' + e(RK_AGT_YI.ceo) + '</span><em>(인)</em></div></div>'
    + '<p class="agt-foot">렉카연대 긴급출동 서비스 · 사업자등록번호 348-12-03479 · 대표 목인수 · 경기도 안산시 상록구 정재로1길 14, 402호 · 대표전화 1599-4984</p>'
    + '</div>';
  return h;
}
function rkAgtPngCanvas(d) {
  var FT = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
  var BASE = 1000, P = 76, AW = BASE - P * 2, SC = 2;
  var A4H = Math.round(BASE * 297 / 210);        /* 1000 × 1414 */
  var meas = document.createElement('canvas').getContext('2d');
  var ops = [], y = 0;
  function F(sz, b) { return (b ? '800 ' : '400 ') + sz + 'px ' + FT; }
  function mw(s, sz, b) { meas.font = F(sz, b); return meas.measureText(String(s == null ? '' : s)).width; }
  function wrap(s, sz, b, maxW) {
    meas.font = F(sz, b);
    var src = String(s == null ? '' : s), out = [], line = '';
    var words = src.split(/(\s+)/);
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (!w) continue;
      if (!line && /^\s+$/.test(w)) continue;
      if (meas.measureText(line + w).width <= maxW) { line += w; continue; }
      if (/^\s+$/.test(w)) { out.push(line.replace(/\s+$/, '')); line = ''; continue; }
      if (line) { out.push(line.replace(/\s+$/, '')); line = ''; }
      if (meas.measureText(w).width <= maxW) { line = w; continue; }
      var cur = '';
      for (var j = 0; j < w.length; j++) {
        var c = w.charAt(j);
        if (cur && meas.measureText(cur + c).width > maxW) { out.push(cur); cur = c; } else cur += c;
      }
      line = cur;
    }
    if (line.trim()) out.push(line.replace(/\s+$/, ''));
    return out.length ? out : [''];
  }
  function T(x, yy, s, sz, b, col, al) { ops.push({ k: 't', x: x, y: yy, s: String(s == null ? '' : s), f: F(sz, b), c: col || '#1f2937', a: al || 'left' }); }
  function L(x1, y1, x2, y2, w, col, dash) { ops.push({ k: 'l', x1: x1, y1: y1, x2: x2, y2: y2, w: w || 1, c: col || '#cfd9e2', d: dash || null }); }
  function R(x, yy, w, h, fill, stroke, radius) { ops.push({ k: 'r', x: x, y: yy, w: w, h: h, f: fill || null, s: stroke || null, r: radius || 0 }); }
  function TXT(lines, x, yy, sz, b, col, lh) { for (var i = 0; i < lines.length; i++) T(x, yy + i * lh, lines[i], sz, b, col); }

  /* 머리글 */
  y = 58;
  T(P, y, '렉카연대', 21, 1, '#0B2545');
  T(P + mw('렉카연대', 21, 1) + 8, y + 6, '긴급출동 서비스', 10.5, 0, '#64748b');
  T(BASE - P, y + 2, '서식번호 LR-FRM-AGR-01', 9.5, 0, '#94a3b8', 'right');
  T(BASE - P, y + 17, '표준양식 v1.0 · ' + d.y + '. ' + (Number(d.m) || d.m) + '.', 9.5, 0, '#94a3b8', 'right');
  y += 34;
  L(P, y, BASE - P, y, 1.6, '#0B2545');
  L(P, y + 5, BASE - P, y + 5, 0.6, '#0E5A8A');
  y += 32;
  T(BASE / 2, y, '표 준 약 정 서 · 정 회 원 협 력 사 용', 9.5, 1, '#0E5A8A', 'center');
  y += 18;
  T(BASE / 2, y, '업무 제휴 및 플랫폼 정산 약정서', 27, 1, '#0B2545', 'center');
  y += 38;
  T(BASE / 2, y, '렉카연대 24시 관제·중개 플랫폼 연계 B2B 출동 업무의 제휴와 정산 기준', 11.5, 0, '#64748b', 'center');
  y += 28;

  /* 당사자 두 칸 */
  function partyBox(x, bx, w, tag, sub, head, rows) {
    var innerW = w - 26, labW = 96, hs = [], i;   /* v583 — '사업자등록번호' 라벨이 값과 겹치지 않게 */
    for (i = 0; i < rows.length; i++) {
      var val = rows[i][1];
      var ls = val ? wrap(val, 12.5, 1, innerW - labW - 8) : [''];
      hs.push({ lab: rows[i][0], ls: ls, h: Math.max(25, ls.length * 18 + 7) });
    }
    var bodyH = 8, i2;
    for (i2 = 0; i2 < hs.length; i2++) bodyH += hs[i2].h;
    var h = 26 + bodyH + 6;
    R(x, bx, w, h, '#ffffff', '#cfd9e2', 0);
    R(x, bx, w, 26, head, null, 0);
    T(x + 12, bx + 6, tag, 12.5, 1, '#ffffff');
    T(x + 12 + mw(tag, 12.5, 1) + 8, bx + 9, sub, 9.5, 0, '#dbeafe');
    var cy = bx + 26 + 7;
    for (i2 = 0; i2 < hs.length; i2++) {
      var r = hs[i2];
      T(x + 12, cy + 6, r.lab, 9.6, 0, '#6b7d8f');
      if (r.ls.length && r.ls[0]) TXT(r.ls, x + 12 + labW, cy + 3, 12.5, 1, '#0B2545', 18);
      else L(x + 12 + labW, cy + 19, x + 12 + labW + Math.min(innerW - labW - 8, 190), cy + 19, 0.9, '#9db0c2', [3, 3]);
      cy += r.h;
    }
    return h;
  }
  var gap = 14, bw = (AW - gap) / 2, y0 = y;
  var hB = partyBox(P + bw + gap, y, bw, '을', '플랫폼·관제 운영사', '#0B2545',
    [['상호', RK_AGT_YI.name], ['사업자등록번호', RK_AGT_YI.no], ['대표자', RK_AGT_YI.ceo], ['연락처', RK_AGT_YI.tel], ['주소', RK_AGT_YI.addr]]);
  var hA = partyBox(P, y, bw, '갑', '정산 주관 협력사', '#0E5A8A',
    [['상호', d.gName], ['사업자등록번호', d.gNo], ['대표자', d.gCeo], ['연락처', d.gTel], ['주소', d.gAddr]]);
  y = y0 + Math.max(hA, hB) + 14;

  /* 전문 */
  var note = '‘갑’과 ‘을’은 「렉카연대 24시」 출동 관제·중개 플랫폼을 통한 B2B 출동 업무의 제휴와 정산에 관하여 상호 신뢰를 바탕으로 다음과 같이 약정한다.';
  var noteLs = wrap(note, 12.5, 0, AW - 34);
  var noteH = 22 + noteLs.length * 19;
  R(P, y, AW, noteH, '#F5F9FC', null, 0);
  R(P, y, 4, noteH, '#0E5A8A', null, 0);
  TXT(noteLs, P + 16, y + 11, 12.5, 0, '#1e293b', 19);
  y += noteH + 6;

  /* 조항 */
  function feeLine() {
    var x = P + 18;
    var o1 = '건당 ' + (d.feeRate ? d.feeRate + ' %' : '______ %');
    var o2 = '월 정액 ' + (rkAgtWon(d.feeMonth) || '________ 원');
    var on1 = d.feeType !== 'month', on2 = d.feeType === 'month';
    R(x, y + 2, 12, 12, on1 ? '#0E5A8A' : '#ffffff', '#64748b', 2);
    if (on1) { L(x + 2.6, y + 8, x + 5.2, y + 11, 1.8, '#ffffff'); L(x + 5.2, y + 11, x + 9.6, y + 4.6, 1.8, '#ffffff'); }
    T(x + 19, y, o1, 12.5, on1 ? 1 : 0, '#0B2545');
    x += 19 + mw(o1, 12.5, on1 ? 1 : 0) + 30;
    R(x, y + 2, 12, 12, on2 ? '#0E5A8A' : '#ffffff', '#64748b', 2);
    if (on2) { L(x + 2.6, y + 8, x + 5.2, y + 11, 1.8, '#ffffff'); L(x + 5.2, y + 11, x + 9.6, y + 4.6, 1.8, '#ffffff'); }
    T(x + 19, y, o2, 12.5, on2 ? 1 : 0, '#0B2545');
    y += 24;
  }
  for (var ai = 0; ai < RK_AGT_ARTS.length; ai++) {
    var a = RK_AGT_ARTS[ai];
    y += 8;
    T(P, y, a.no, 14, 1, '#0E5A8A');
    T(P + mw(a.no, 14, 1) + 7, y, a.t, 14, 1, '#0B2545');
    y += 23;
    for (var pj = 0; pj < a.p.length; pj++) {
      var pp = a.p[pj];
      if (pp === '@FEE@') { feeLine(); continue; }
      var ind = /^[①②③④⑤]/.test(pp) ? 18 : 0;
      var ls = wrap(pp.replace('@SDAY@', d.settleDay || '__'), 12.5, 0, AW - ind);
      TXT(ls, P + ind, y, 12.5, 0, '#1f2937', 19);
      y += ls.length * 19 + 4;
    }
  }

  /* 끝맺음 · 약정일 · 서명 */
  y += 8;
  var cl = wrap('이 약정의 성립을 증명하기 위하여 약정서 2부를 작성하고, ‘갑’과 ‘을’이 각각 기명날인한 후 1부씩 보관한다.', 12.5, 0, AW);
  TXT(cl, P, y, 12.5, 0, '#1f2937', 19);
  y += cl.length * 19 + 14;
  T(BASE / 2, y, d.y + ' 년 ' + d.m + ' 월 ' + d.d + ' 일', 16, 1, '#0B2545', 'center');
  y += 34;
  var sH = 92, sy = y;
  R(P, sy, bw, sH, '#ffffff', '#cfd9e2', 0);
  R(P + bw + gap, sy, bw, sH, '#ffffff', '#cfd9e2', 0);
  T(P + 14, sy + 12, '갑 · 정산 주관 협력사', 9.5, 1, '#8fa1b3');
  T(P + 14, sy + 26, '서명 또는 날인', 9.5, 0, '#64748b');
  L(P + 14, sy + 58, P + 74, sy + 58, 0.9, '#b9c5d1', [3, 3]);
  TXT(wrap(d.gName || '', 11.5, 1, 200), P + 80, sy + 48, 11.5, 1, '#0B2545', 15);
  L(P + 14, sy + 78, P + 74, sy + 78, 0.9, '#b9c5d1', [3, 3]);
  TXT(wrap(d.gCeo || '', 11.5, 1, 200), P + 80, sy + 68, 11.5, 1, '#0B2545', 15);
  ops.push({ k: 'c', x: P + bw - 34, y: sy + sH / 2, r: 22, s: '#b9c5d1', t: '(인)' });
  var x2b = P + bw + gap;
  T(x2b + 14, sy + 12, '을 · 플랫폼·관제 운영사', 9.5, 1, '#8fa1b3');
  T(x2b + 14, sy + 26, '서명 또는 날인', 9.5, 0, '#64748b');
  L(x2b + 14, sy + 58, x2b + 74, sy + 58, 0.9, '#e2e8f0');
  TXT(wrap(RK_AGT_YI.name, 10.5, 1, 200), x2b + 80, sy + 49, 10.5, 1, '#0B2545', 14);
  L(x2b + 14, sy + 78, x2b + 74, sy + 78, 0.9, '#e2e8f0');
  TXT(wrap(RK_AGT_YI.ceo, 11.5, 1, 200), x2b + 80, sy + 68, 11.5, 1, '#0B2545', 15);
  ops.push({ k: 'c', x: x2b + bw - 34, y: sy + sH / 2, r: 22, s: '#b9c5d1', t: '(인)' });
  y = sy + sH;

  /* 바닥글 · A4 최소 높이 */
  var H = Math.max(Math.round(y + 66), A4H);
  L(P, H - 50, BASE - P, H - 50, 0.6, '#e2e8f0');
  T(P, H - 38, '렉카연대 긴급출동 서비스 · 사업자등록번호 348-12-03479 · 대표 목인수 · 경기도 안산시 상록구 정재로1길 14, 402호 · 대표전화 1599-4984', 8.6, 0, '#94a3b8');
  T(BASE - P, H - 38, '1 / 1', 8.6, 1, '#7d8ea0', 'right');

  /* 그리기 */
  var cv = document.createElement('canvas');
  cv.width = Math.round(BASE * SC);
  cv.height = Math.round(H * SC);
  var g = cv.getContext('2d');
  g.scale(SC, SC);
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, BASE, H);
  g.textBaseline = 'top';
  for (var oi = 0; oi < ops.length; oi++) {
    var o = ops[oi];
    if (o.k === 't') {
      g.font = o.f; g.fillStyle = o.c; g.textAlign = o.a;
      g.fillText(o.s, o.x, o.y);
    } else if (o.k === 'l') {
      g.strokeStyle = o.c; g.lineWidth = o.w; g.setLineDash(o.d || []);
      g.beginPath(); g.moveTo(o.x1, o.y1); g.lineTo(o.x2, o.y2); g.stroke(); g.setLineDash([]);
    } else if (o.k === 'r') {
      g.setLineDash([]);
      if (o.f) { g.fillStyle = o.f; if (o.r) { g.beginPath(); g.roundRect(o.x, o.y, o.w, o.h, o.r); g.fill(); } else g.fillRect(o.x, o.y, o.w, o.h); }
      if (o.s) { g.strokeStyle = o.s; g.lineWidth = 0.9; if (o.r) { g.beginPath(); g.roundRect(o.x, o.y, o.w, o.h, o.r); g.stroke(); } else g.strokeRect(o.x, o.y, o.w, o.h); }
    } else if (o.k === 'c') {
      g.setLineDash([3, 3]); g.strokeStyle = o.s; g.lineWidth = 0.9;
      g.beginPath(); g.arc(o.x, o.y, o.r, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#aab8c6'; g.font = F(9, 0); g.textAlign = 'center';
      g.fillText(o.t, o.x, o.y - 5);
    }
  }
  return cv;
}
function rkAgtPngName(d) {
  var dd = new Date(), p2 = function (n) { return (n < 10 ? '0' : '') + n; };
  var who = String(d.gName || '').replace(/[\\/:*?"<>|]/g, '').slice(0, 18);
  return '렉카연대_업무제휴_정산약정서' + (who ? '_' + who : '') + '_' + dd.getFullYear() + p2(dd.getMonth() + 1) + p2(dd.getDate()) + '.png';
}
function admAgtPng() {
  var d = rkAgtData();
  rkAgtKeep();
  try {
    var cv = rkAgtPngCanvas(d);
    var b = quotePngBytes(cv);
    quoteImgState.src = b.url;
    quoteImgState.blob = b.blob;
    quoteImgState.name = rkAgtPngName(d);
    try { var sh0 = document.getElementById('qimg-sheet'); if (sh0) sh0.classList.add('agt'); } catch (eSh0) {}
    quoteImgOpen(b.url, '아래 이미지를 길게 눌러 저장하거나, 공유 버튼으로 카톡 | 문자 | 메일에 보내세요. (A4 비율 고해상도)', '업무 제휴 및 플랫폼 정산 약정서', {});
    try { setToast('약정서 PNG 를 만들었습니다 — [내 폰에 저장] 또는 [바로 공유]를 누르세요.'); } catch (e1) {}
  } catch (e2) {
    try { setToast('약정서 이미지를 만들지 못했습니다. [미리보기]로 확인해 주세요.'); } catch (e3) {}
  }
  return false;
}
function rkAgtPrintHtml(d) {
  var e = admEsc;
  function row(k, v) { return '<tr><th>' + e(k) + '</th><td>' + (v ? e(v) : '') + '</td></tr>'; }
  var art = '';
  for (var i = 0; i < RK_AGT_ARTS.length; i++) {
    var a = RK_AGT_ARTS[i];
    art += '<h2><span>' + e(a.no) + '</span>' + e(a.t) + '</h2>';
    for (var j = 0; j < a.p.length; j++) {
      var p = a.p[j];
      if (p === '@FEE@') {
        art += '<div class="fee"><span>' + (d.feeType === 'month' ? '<i></i>' : '<i class="on">V</i>') + '건당 ' + e(d.feeRate || '______') + ' %</span>'
          + '<span>' + (d.feeType === 'month' ? '<i class="on">V</i>' : '<i></i>') + '월 정액 ' + e(rkAgtWon(d.feeMonth) || '________ 원') + '</span></div>';
        continue;
      }
      art += '<p>' + e(p.replace('@SDAY@', d.settleDay || '__')) + '</p>';
    }
  }
  var css = '@page{size:A4;margin:16mm 17mm}*{box-sizing:border-box}html,body{margin:0;padding:0}'
    + 'body{font-family:"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif;color:#1f2937;font-size:10.2pt;line-height:1.6;-webkit-print-color-adjust:exact;print-color-adjust:exact}'
    + '.hd{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1.4pt solid #0B2545;padding-bottom:4mm}'
    + '.hd b{font-size:13pt;color:#0B2545}.hd b span{font-size:8pt;color:#64748b;font-weight:400;margin-left:2mm}'
    + '.hd em{font-style:normal;font-size:7.4pt;color:#94a3b8;text-align:right;line-height:1.7}'
    + '.tt{text-align:center;margin:7mm 0 0}.tt .eb{font-size:7.4pt;color:#0E5A8A;letter-spacing:2px}'
    + '.tt h1{margin:2mm 0 0;font-size:19pt;color:#0B2545;letter-spacing:-.5px}'
    + '.tt .sb{font-size:8.4pt;color:#64748b;margin-top:1.6mm}'
    + '.pty{display:flex;gap:3mm;margin-top:5mm}.pb{flex:1 1 0;border:.6pt solid #cfd9e2}'
    + '.pb .ph{padding:1.6mm 2.6mm;color:#fff;font-size:8pt}.pb .ph i{font-style:normal;font-size:7pt;opacity:.85;margin-left:1.8mm}'
    + '.pb table{width:100%;border-collapse:collapse;font-size:8.4pt}.pb th{width:25mm;text-align:left;font-weight:400;color:#6b7d8f;font-size:7.6pt;padding:1.4mm 2.6mm;border-top:.5pt solid #e3eaf1;vertical-align:top}'
    + '.pb td{padding:1.4mm 2.6mm;border-top:.5pt solid #e3eaf1;color:#0B2545;font-weight:700;vertical-align:top;word-break:break-all}'
    + '.pb tr:first-child th,.pb tr:first-child td{border-top:0}'
    + '.note{margin-top:4mm;background:#F5F9FC;border-left:2.2pt solid #0E5A8A;padding:2.6mm 3.4mm;font-size:9pt;word-break:keep-all}'
    + 'h2{font-size:10.6pt;color:#0B2545;margin:4mm 0 1.4mm;font-weight:700}h2 span{color:#0E5A8A;margin-right:2mm}'
    + 'p{margin:0 0 1.4mm;font-size:9.6pt;text-align:justify;word-break:keep-all}'
    + '.fee{display:flex;gap:10mm;margin:1.6mm 0 2mm 4mm;font-size:9.6pt;color:#0B2545}'
    + '.fee i{display:inline-block;width:3mm;height:3mm;border:.7pt solid #64748b;margin-right:1.6mm;text-align:center;line-height:2.9mm;font-size:6pt;font-style:normal}'
    + '.fee i.on{background:#0E5A8A;color:#fff;border-color:#0E5A8A}'
    + '.when{text-align:center;font-size:12pt;color:#0B2545;margin:6mm 0 4mm}'
    + '.sign{display:flex;gap:3mm}.sb{flex:1 1 0;border:.6pt solid #cfd9e2;padding:3mm 4mm;position:relative;min-height:26mm}'
    + '.sb b{display:block;font-size:8pt;color:#8fa1b3;letter-spacing:1.5px}.sb span{display:block;font-size:8.8pt;color:#0B2545;margin-top:2.4mm;border-bottom:.5pt dotted #9db0c2;padding-bottom:.8mm}'
    + '.sb em{position:absolute;right:4mm;top:50%;transform:translateY(-50%);width:14mm;height:14mm;border:.6pt dashed #b9c5d1;border-radius:50%;font-size:6.6pt;color:#aab8c6;font-style:normal;text-align:center;line-height:13mm}'
    + '.ft{margin-top:7mm;border-top:.6pt solid #e2e8f0;padding-top:2mm;font-size:6.6pt;color:#94a3b8}';
  return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>업무 제휴 및 플랫폼 정산 약정서</title><style>' + css + '</style></head><body>'
    + '<div class="hd"><b>렉카연대<span>긴급출동 서비스</span></b><em>서식번호 LR-FRM-AGR-01<br>표준양식 v1.0 · ' + e(d.y) + '. ' + e(d.m) + '.</em></div>'
    + '<div class="tt"><div class="eb">표 준 약 정 서 · 정 회 원 협 력 사 용</div><h1>업무 제휴 및 플랫폼 정산 약정서</h1>'
    + '<div class="sb">렉카연대 24시 관제·중개 플랫폼 연계 B2B 출동 업무의 제휴와 정산 기준</div></div>'
    + '<div class="pty"><div class="pb"><div class="ph" style="background:#0E5A8A">갑<i>정산 주관 협력사</i></div><table>'
    + row('상호', d.gName) + row('사업자등록번호', d.gNo) + row('대표자', d.gCeo) + row('연락처', d.gTel) + row('주소', d.gAddr)
    + '</table></div><div class="pb"><div class="ph" style="background:#0B2545">을<i>플랫폼·관제 운영사</i></div><table>'
    + row('상호', RK_AGT_YI.name) + row('사업자등록번호', RK_AGT_YI.no) + row('대표자', RK_AGT_YI.ceo) + row('연락처', RK_AGT_YI.tel) + row('주소', RK_AGT_YI.addr)
    + '</table></div></div>'
    + '<div class="note"><b>‘갑’</b>과 <b>‘을’</b>은 「렉카연대 24시」 출동 관제·중개 플랫폼을 통한 B2B 출동 업무의 제휴와 정산에 관하여 상호 신뢰를 바탕으로 다음과 같이 약정한다.</div>'
    + art
    + '<p>이 약정의 성립을 증명하기 위하여 약정서 2부를 작성하고, ‘갑’과 ‘을’이 각각 기명날인한 후 1부씩 보관한다.</p>'
    + '<div class="when">' + e(d.y) + ' 년 ' + e(d.m) + ' 월 ' + e(d.d) + ' 일</div>'
    + '<div class="sign"><div class="sb"><b>갑 · 정산 주관 협력사</b><span>상호 ' + e(d.gName || '　') + '</span><span>대표자 ' + e(d.gCeo || '　') + '</span><em>(인)</em></div>'
    + '<div class="sb"><b>을 · 플랫폼·관제 운영사</b><span>상호 ' + e(RK_AGT_YI.name) + '</span><span>대표자 ' + e(RK_AGT_YI.ceo) + '</span><em>(인)</em></div></div>'
    + '<div class="ft">렉카연대 긴급출동 서비스 · 사업자등록번호 348-12-03479 · 대표 목인수 · 경기도 안산시 상록구 정재로1길 14, 402호 · 대표전화 1599-4984 · 1 / 1</div>'
    + '</body></html>';
}
function admAgtPrint() {
  var d = rkAgtData();
  rkAgtKeep();
  var html = rkAgtPrintHtml(d);
  var w = null;
  try { w = window.open('', '_blank'); } catch (eW) { w = null; }
  if (w && w.document) {
    try {
      w.document.open(); w.document.write(html); w.document.close();
      try { w.document.title = '업무 제휴 및 플랫폼 정산 약정서'; } catch (eT) {}
      try { w.addEventListener('afterprint', function () { setTimeout(function () { try { w.close(); } catch (eC) {} }, 1200); }); } catch (eA) {}
      setTimeout(function () {
        try { w.focus(); w.print(); setToast('인쇄 창이 열렸습니다. "PDF로 저장"을 고르면 A4 그대로 저장됩니다.'); } catch (e2) { try { w.close(); } catch (e3) {} }
      }, 650);
      return false;
    } catch (e4) { try { w.close(); } catch (e5) {} }
  }
  var host = document.getElementById('agt-printhost');
  if (!host) { host = document.createElement('div'); host.id = 'agt-printhost'; host.setAttribute('aria-hidden', 'true'); document.body.appendChild(host); }
  host.innerHTML = '';
  var f = document.createElement('iframe');
  f.setAttribute('title', '약정서 A4 인쇄'); f.setAttribute('aria-hidden', 'true');
  f.style.cssText = 'position:fixed;left:-9999px;top:0;width:800px;height:1100px;border:0;';
  host.appendChild(f);
  try { var doc = f.contentWindow.document; doc.open(); doc.write(html); doc.close(); } catch (e6) { setToast('인쇄 준비를 못 했습니다. [PNG 저장]으로 보내 주세요.'); return false; }
  var done = false;
  var go = function () { if (done) return; done = true; try { f.contentWindow.focus(); f.contentWindow.print(); setToast('인쇄 창이 열렸습니다. "PDF로 저장"을 고르면 A4 그대로 저장됩니다.'); } catch (e7) { setToast('이 화면에서는 인쇄 창이 안 열립니다. 크롬에서 열어 다시 눌러 주세요.'); } };
  try { f.onload = function () { setTimeout(go, 250); }; } catch (e8) {}
  setTimeout(go, 900);
  return false;
}
function admAgtPrev() {
  var box = document.getElementById('agt-prev');
  if (!box) return false;
  var d = rkAgtData();
  rkAgtKeep();
  box.innerHTML = rkAgtPreviewHtml(d);
  box.hidden = false;
  try { setToast('아래에 약정서 미리보기를 폈습니다.'); } catch (e) {}
  return false;
}
function admAgtClear() {
  rkAgtStore({});
  var ids = ['agt-g-name', 'agt-g-no', 'agt-g-ceo', 'agt-g-tel', 'agt-g-addr', 'agt-fee-rate', 'agt-fee-month', 'agt-settle-day'];
  for (var i = 0; i < ids.length; i++) { var e = document.getElementById(ids[i]); if (e) e.value = ''; }
  var pv = document.getElementById('agt-prev'); if (pv) { pv.hidden = true; pv.innerHTML = ''; }
  try { setToast('약정서 입력칸을 비웠습니다.'); } catch (e2) {}
  return false;
}
function admAgtRender(list) {
  var d = rkAgtData();
  var inp = 'width:100%;padding:9px 10px;border:1px solid #cbd5e1;border-radius:9px;font-family:inherit;font-size:13px;font-weight:700;color:#0f172a;background:#fff;box-sizing:border-box;';
  var lb = 'display:block;font-size:11px;font-weight:900;color:#475569;margin:0 0 3px;';
  var h = ''
    + '<div style="padding:11px 12px;border:1px solid #ddd6fe;border-radius:12px;background:#f5f3ff;">'
    + '<b style="font-size:13px;color:#5b21b6;">업무 제휴 및 플랫폼 정산 약정서</b>'
    + '<div style="margin-top:4px;font-size:11.5px;font-weight:700;line-height:1.55;color:#4c1d95;">'
    + '협력 <b>정회원 업체(갑)</b>와 <b>렉카연대 긴급출동 서비스(을 · 348-12-03479 · 목인수 · 1599-4984)</b> 사이의 약정서입니다. '
    + '갑의 정보·수수료·정산일을 적고 <b>[미리보기]</b>로 확인한 뒤 <b>[PNG 저장·공유]</b> 또는 <b>[인쇄·PDF]</b>로 보내세요. 조항 6개는 표준양식 그대로입니다.</div></div>'
    + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;">'
    + '<label style="grid-column:1/-1;"><span style="' + lb + '">갑 · 상호</span><input id="agt-g-name" type="text" maxlength="40" placeholder="예) OO렉카" style="' + inp + '" value="' + admEsc(d.gName) + '" oninput="rkAgtKeep()"></label>'
    + '<label><span style="' + lb + '">사업자등록번호</span><input id="agt-g-no" type="text" inputmode="numeric" maxlength="20" placeholder="000-00-00000" style="' + inp + '" value="' + admEsc(d.gNo) + '" oninput="rkAgtKeep()"></label>'
    + '<label><span style="' + lb + '">대표자</span><input id="agt-g-ceo" type="text" maxlength="20" placeholder="대표자 성명" style="' + inp + '" value="' + admEsc(d.gCeo) + '" oninput="rkAgtKeep()"></label>'
    + '<label><span style="' + lb + '">연락처</span><input id="agt-g-tel" type="tel" maxlength="20" placeholder="010-0000-0000" style="' + inp + '" value="' + admEsc(d.gTel) + '" oninput="rkAgtKeep()"></label>'
    + '<label><span style="' + lb + '">약정일</span><span style="display:flex;gap:4px;">'
    + '<input id="agt-date-y" type="number" min="2024" max="2100" style="' + inp + '" value="' + admEsc(d.y) + '" oninput="rkAgtKeep()" aria-label="약정 연도">'
    + '<input id="agt-date-m" type="number" min="1" max="12" style="' + inp + '" value="' + admEsc(d.m) + '" oninput="rkAgtKeep()" aria-label="약정 월">'
    + '<input id="agt-date-d" type="number" min="1" max="31" style="' + inp + '" value="' + admEsc(d.d) + '" oninput="rkAgtKeep()" aria-label="약정 일"></span></label>'
    + '<label style="grid-column:1/-1;"><span style="' + lb + '">주소</span><input id="agt-g-addr" type="text" maxlength="80" placeholder="예) 경기도 화성시 봉담읍 ..." style="' + inp + '" value="' + admEsc(d.gAddr) + '" oninput="rkAgtKeep()"></label>'
    + '</div>'
    + '<div style="padding:9px 11px;border:1px solid #e2e8f0;border-radius:11px;background:#f8fafc;">'
    + '<span style="' + lb + '">플랫폼 수수료 (제3조 · 부가세 별도)</span>'
    + '<div style="display:flex;gap:6px;margin:0 0 7px;">'
    + '<label style="flex:1 1 0;display:flex;align-items:center;gap:5px;padding:8px 9px;border:1px solid ' + (d.feeType === 'month' ? '#cbd5e1' : '#7c3aed') + ';border-radius:9px;background:' + (d.feeType === 'month' ? '#fff' : '#f5f3ff') + ';font-size:12px;font-weight:900;color:#5b21b6;cursor:pointer;">'
    + '<input type="radio" name="agt-fee-type" value="rate" ' + (d.feeType === 'month' ? '' : 'checked') + ' onchange="rkAgtKeep()">건당 %</label>'
    + '<label style="flex:1 1 0;display:flex;align-items:center;gap:5px;padding:8px 9px;border:1px solid ' + (d.feeType === 'month' ? '#7c3aed' : '#cbd5e1') + ';border-radius:9px;background:' + (d.feeType === 'month' ? '#f5f3ff' : '#fff') + ';font-size:12px;font-weight:900;color:#5b21b6;cursor:pointer;">'
    + '<input type="radio" name="agt-fee-type" value="month" ' + (d.feeType === 'month' ? 'checked' : '') + ' onchange="rkAgtKeep()">월 정액</label></div>'
    + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">'
    + '<label><span style="' + lb + '">건당 수수료 (%)</span><input id="agt-fee-rate" type="number" step="0.1" min="0" max="100" placeholder="예) 3" style="' + inp + '" value="' + admEsc(d.feeRate) + '" oninput="rkAgtKeep()"></label>'
    + '<label><span style="' + lb + '">월 정액 (원)</span><input id="agt-fee-month" type="number" step="10000" min="0" placeholder="예) 300000" style="' + inp + '" value="' + admEsc(d.feeMonth) + '" oninput="rkAgtKeep()"></label>'
    + '<label><span style="' + lb + '">정산일 (매월)</span><input id="agt-settle-day" type="number" min="1" max="31" placeholder="예) 15" style="' + inp + '" value="' + admEsc(d.settleDay) + '" oninput="rkAgtKeep()"></label>'
    + '<label><span style="' + lb + '">수수료 표시</span><input id="agt-fee-show" type="text" readonly value="' + admEsc(rkAgtFeeText(d)) + '" style="' + inp + 'background:#f1f5f9;color:#475569;font-size:12px;"></label>'
    + '</div></div>'
    + '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;">'
    + '<button type="button" onclick="admAgtPrev()" style="padding:11px 4px;border:none;border-radius:10px;background-image:linear-gradient(#8b5cf6,#6d28d9);color:#fff;font-family:inherit;font-size:12.5px;font-weight:900;cursor:pointer;">미리보기</button>'
    + '<button type="button" onclick="admAgtPng()" style="padding:11px 4px;border:none;border-radius:10px;background-image:linear-gradient(#0ea5e9,#0369a1);color:#fff;font-family:inherit;font-size:12.5px;font-weight:900;cursor:pointer;">PNG 저장·공유</button>'
    + '<button type="button" onclick="admAgtPrint()" style="padding:11px 4px;border:none;border-radius:10px;background-image:linear-gradient(#334155,#0f172a);color:#fff;font-family:inherit;font-size:12.5px;font-weight:900;cursor:pointer;">인쇄·PDF</button>'
    + '</div>'
    + '<button type="button" onclick="admAgtClear()" style="padding:8px;border:1px solid #cbd5e1;border-radius:9px;background:#f8fafc;color:#64748b;font-family:inherit;font-size:11.5px;font-weight:800;cursor:pointer;">입력칸 비우기</button>'
    + '<div id="agt-prev" hidden style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:12px 12px 14px;"></div>'
    + '<p style="margin:2px 0 0;font-size:11px;font-weight:700;color:#64748b;line-height:1.55;">을(렉카연대 긴급출동 서비스)의 사업자 정보는 고정입니다. 입력한 갑 정보는 이 폰에만 저장되어 다음에 열면 그대로 채워집니다.</p>';
  list.innerHTML = h;
}
try { window.admAgtRender = admAgtRender; window.admAgtPng = admAgtPng; window.admAgtPrint = admAgtPrint; window.admAgtPrev = admAgtPrev; window.admAgtClear = admAgtClear; window.rkAgtData = rkAgtData; window.rkAgtPngCanvas = rkAgtPngCanvas; } catch (eAgtX) {}
var RK_NTC_API = 'https://rekka-fleet.mokis6440.workers.dev';
var RK_NTC_CACHE = 'rk-ntc-cache-v1';
var RK_NTC_SEEN = 'rk-ntc-seen-v1';
var RK_NTC_LOCAL = 'rk-ntc-local-v1';
var rkNtcState = { items: [], ready: false, busy: false };
function rkNtcTargetText(t, short) {
  if (t === 'driver') return short ? '기사' : '출동기사 전용';
  if (t === 'customer') return short ? '고객' : '고객 전용';
  return short ? '전체' : '전체';
}
function rkNtcTargetColor(t) {
  return t === 'driver' ? '#0f766e' : (t === 'customer' ? '#0369a1' : '#7c3aed');
}
function rkNtcRead(key) {
  try { var a = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
}
function rkNtcWrite(key, a) { try { localStorage.setItem(key, JSON.stringify((a || []).slice(0, 40))); } catch (e) {} }
function rkNtcNorm(n) {
  if (!n) return null;
  var t = String(n.target || 'all');
  if (t !== 'driver' && t !== 'customer') t = 'all';
  return {
    id: String(n.id || ''),
    title: String(n.title || '').slice(0, 80),
    body: String(n.body || '').slice(0, 1200),
    target: t,
    at: String(n.at || ''),
    local: n.local ? 1 : 0
  };
}
function rkNtcDriverMode() {
  try {
    if (/[?&]flshare=1/.test(String(location.search) + ' ' + String(location.hash))) return true;
    var mine = JSON.parse(localStorage.getItem('rk-prt-mine-v1') || '{}');
    if (mine && typeof mine === 'object' && !(mine instanceof Array) && Object.keys(mine).length) return true;
    var last = JSON.parse(localStorage.getItem('rk-partner-last-v1') || 'null');
    if (last && (last.name || last.no || last.tel || last.truck)) return true;
  } catch (e) {}
  return false;
}
function rkNtcForRole(drv) {
  var out = [];
  var all = (rkNtcState.items || []);
  for (var i = 0; i < all.length; i++) {
    var n = all[i];
    if (!n || !n.title) continue;
    if (n.target === 'all' || (drv ? n.target === 'driver' : n.target === 'customer')) out.push(n);
  }
  return out;
}
function rkNtcFetch(cb) {
  if (rkNtcState.busy) { if (cb) cb(); return; }
  rkNtcState.busy = true;
  fetch(RK_NTC_API + '/api/notice/feed?_=' + Date.now(), { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (j) {
      var srv = [];
      if (j && j.ok && Array.isArray(j.items)) srv = j.items.map(rkNtcNorm).filter(Boolean);
      else srv = rkNtcRead(RK_NTC_CACHE).map(rkNtcNorm).filter(Boolean);
      var loc = rkNtcRead(RK_NTC_LOCAL).map(rkNtcNorm).filter(Boolean);
      var seen = {}, out = [], i;
      for (i = 0; i < srv.length; i++) { if (!seen[srv[i].id]) { seen[srv[i].id] = 1; out.push(srv[i]); } }
      for (i = 0; i < loc.length; i++) { if (!seen[loc[i].id]) { seen[loc[i].id] = 1; out.push(loc[i]); } }
      out.sort(function (a, b) { return String(b.at || '').localeCompare(String(a.at || '')); });
      rkNtcState.items = out;
      rkNtcState.ready = true;
      rkNtcState.busy = false;
      rkNtcWrite(RK_NTC_CACHE, out);
      if (cb) cb();
    })['catch'](function () {
      var c = rkNtcRead(RK_NTC_CACHE);
      rkNtcState.items = c.map(rkNtcNorm).filter(Boolean);
      rkNtcState.ready = true;
      rkNtcState.busy = false;
      if (cb) cb();
    });
}
function rkNtcSeenIds() { try { return rkNtcRead(RK_NTC_SEEN); } catch (e) { return []; } }
function rkNtcMarkSeen(ids) {
  var cur = rkNtcSeenIds(), seen = {}, i;
  for (i = 0; i < cur.length; i++) seen[String(cur[i])] = 1;
  for (i = 0; i < (ids || []).length; i++) seen[String(ids[i])] = 1;
  rkNtcWrite(RK_NTC_SEEN, Object.keys(seen));
}
function rkNtcAnySheetOpen() {
  try {
    var ids = ['admin-sheet', 'customer-reg-sheet', 'partner-reg-sheet', 'qimg-sheet', 'guide-sheet', 'rk-vs', 'doc-pick-sheet'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el && !el.hidden && el.offsetParent !== null) return true;
    }
  } catch (e) {}
  return false;
}
function rkNtcBanner() {
  var bar = document.getElementById('rk-ntc-bar');
  if (!bar) return;
  var drv = rkNtcDriverMode();
  var list = rkNtcForRole(drv);
  if (!list.length) { bar.hidden = true; return; }
  var top = list[0];
  var tx = document.getElementById('rk-ntc-bar-tx');
  var n = document.getElementById('rk-ntc-bar-n');
  var tg = document.getElementById('rk-ntc-bar-tag');
  if (tx) tx.textContent = top.title;
  if (n) { n.textContent = list.length > 1 ? '+' + (list.length - 1) : ''; n.hidden = list.length < 2; }
  if (tg) { tg.textContent = rkNtcTargetText(top.target, true); tg.style.background = rkNtcTargetColor(top.target); }
  bar.hidden = false;
  try { bar.setAttribute('data-role', drv ? 'driver' : 'customer'); } catch (e) {}
}
function rkNtcSheet() {
  var sh = document.getElementById('rk-ntc-sheet');
  var body = document.getElementById('rk-ntc-list');
  if (!sh || !body) return;
  var drv = rkNtcDriverMode();
  var list = rkNtcForRole(drv);
  var h = '';
  if (!list.length) h = '<div class="rk-ntc-empty">지금은 새 공지가 없습니다.</div>';
  for (var i = 0; i < list.length; i++) {
    var n = list[i];
    h += '<article class="rk-ntc-item">'
      + '<div class="rk-ntc-meta"><span class="rk-ntc-tag" style="background:' + rkNtcTargetColor(n.target) + '">' + admEsc(rkNtcTargetText(n.target)) + '</span>'
      + '<time>' + admEsc(String(n.at || '').slice(0, 16)) + '</time>'
      + (n.local ? '<em>이 폰에만</em>' : '') + '</div>'
      + '<b>' + admEsc(n.title) + '</b>'
      + (n.body ? '<p>' + admEsc(n.body).replace(/\n/g, '<br>') + '</p>' : '')
      + '</article>';
  }
  body.innerHTML = h;
  var who = document.getElementById('rk-ntc-who');
  if (who) who.textContent = drv ? '출동기사 전용 · 전체 공지를 보고 있습니다.' : '고객 전용 · 전체 공지를 보고 있습니다.';
  sh.hidden = false;
  try { if (typeof rkHistPushOpen === 'function') rkHistPushOpen('rk-ntc-sheet'); } catch (e) {}
  rkNtcMarkSeen(list.map(function (x) { return x.id; }));
  return false;
}
function rkNtcClose() {
  var sh = document.getElementById('rk-ntc-sheet');
  if (sh) sh.hidden = true;
  try { if (typeof rkHistWithdraw === 'function') rkHistWithdraw('rk-ntc-sheet'); } catch (e) {}
  return false;
}
function rkNtcBarClose(ev) {
  if (ev && ev.preventDefault) ev.preventDefault();
  if (ev && ev.stopPropagation) ev.stopPropagation();
  var bar = document.getElementById('rk-ntc-bar');
  if (bar) bar.hidden = true;
  try { sessionStorage.setItem('rk-ntc-hide', '1'); } catch (e) {}
  return false;
}
function rkNtcBoot() {
  rkNtcFetch(function () {
    rkNtcBanner();
    var hide = '';
    try { hide = sessionStorage.getItem('rk-ntc-hide') || ''; } catch (e) {}
    if (hide) { var bar = document.getElementById('rk-ntc-bar'); if (bar) bar.hidden = true; }
    var seen = {}, cur = rkNtcSeenIds(), i;
    for (i = 0; i < cur.length; i++) seen[String(cur[i])] = 1;
    var list = rkNtcForRole(rkNtcDriverMode());
    var fresh = list.filter(function (n) { return n.id && !seen[n.id]; });
    if (fresh.length && !rkNtcAnySheetOpen()) {
      setTimeout(function () { try { if (!rkNtcAnySheetOpen()) rkNtcSheet(); } catch (e) {} }, 2400);
    }
  });
}
function admNtcRender(list) {
  var tg = (document.querySelector('input[name="ntc-target"]:checked') || {}).value || 'all';
  var inp = 'width:100%;padding:9px 10px;border:1px solid #cbd5e1;border-radius:9px;font-family:inherit;font-size:13px;font-weight:700;color:#0f172a;background:#fff;box-sizing:border-box;';
  var lb = 'display:block;font-size:11px;font-weight:900;color:#475569;margin:0 0 3px;';
  function radio(v, label, desc) {
    var on = tg === v;
    return '<label style="flex:1 1 0;display:flex;flex-direction:column;gap:2px;padding:8px 7px;border:1px solid ' + (on ? '#7c3aed' : '#cbd5e1')
      + ';border-radius:10px;background:' + (on ? '#f5f3ff' : '#fff') + ';cursor:pointer;">'
      + '<span style="display:flex;align-items:center;gap:4px;font-size:11.5px;font-weight:900;color:#4c1d95;">'
      + '<input type="radio" name="ntc-target" value="' + v + '" ' + (on ? 'checked' : '') + ' onchange="admNtcRender(custE(\'adm-list\'))">' + label + '</span>'
      + '<span style="font-size:9.5px;font-weight:700;color:#64748b;line-height:1.3;">' + desc + '</span></label>';
  }
  var h = ''
    + '<div style="padding:11px 12px;border:1px solid #ddd6fe;border-radius:12px;background:#f5f3ff;">'
    + '<b style="font-size:13px;color:#5b21b6;">공지사항 보내기</b>'
    + '<div style="margin-top:4px;font-size:11.5px;font-weight:700;line-height:1.55;color:#4c1d95;">'
    + '제목·내용을 쓰고 대상을 고르면 <b>앱을 여는 순간</b> 위쪽 배너와 팝업으로 보입니다. '
    + '<b>출동기사 전용</b>은 업체·기사로 등록된 폰에만, <b>고객 전용</b>은 내 차를 등록한 일반 고객에게만, <b>전체</b>는 모두에게 갑니다.</div></div>'
    + '<label><span style="' + lb + '">제목</span><input id="ntc-title" type="text" maxlength="80" placeholder="예) 설 연휴 정산 일정 안내" style="' + inp + '"></label>'
    + '<label><span style="' + lb + '">내용</span><textarea id="ntc-body" rows="4" maxlength="1200" placeholder="공지 내용을 적어 주세요. 줄바꿈 그대로 보입니다." style="' + inp + 'resize:vertical;line-height:1.5;font-weight:600;"></textarea></label>'
    + '<div style="display:flex;gap:5px;">' + radio('driver', '출동기사 전용', '업체·기사 등록 폰') + radio('customer', '고객 전용', '내 차 등록 고객') + radio('all', '전체', '모두에게') + '</div>'
    + '<div style="display:grid;grid-template-columns:1fr auto;gap:6px;">'
    + '<button type="button" onclick="admNtcSend()" style="padding:12px;border:none;border-radius:10px;background-image:linear-gradient(#8b5cf6,#6d28d9);color:#fff;font-family:inherit;font-size:13px;font-weight:900;cursor:pointer;">공지 등록·보내기</button>'
    + '<button type="button" onclick="admNtcReload()" style="padding:12px 14px;border:1px solid #cbd5e1;border-radius:10px;background:#f8fafc;color:#475569;font-family:inherit;font-size:12px;font-weight:900;cursor:pointer;">새로고침</button>'
    + '</div>'
    + '<div id="ntc-listbox" style="display:flex;flex-direction:column;gap:6px;"></div>';
  list.innerHTML = h;
  admNtcListInto();
}
function admNtcListInto() {
  var box = document.getElementById('ntc-listbox');
  if (!box) return;
  var a = (rkNtcState.items || []).slice(0, 20);
  if (!a.length) {
    box.innerHTML = '<div style="padding:12px;border:1px dashed #cbd5e1;border-radius:10px;text-align:center;font-size:11.5px;font-weight:800;color:#94a3b8;">'
      + (rkNtcState.ready ? '등록된 공지가 없습니다.' : '공지를 불러오는 중…') + '</div>';
    return;
  }
  var h = '<div style="font-size:11px;font-weight:900;color:#475569;margin:2px 0 0;">보낸 공지 ' + a.length + '건</div>';
  for (var i = 0; i < a.length; i++) {
    var n = a[i];
    h += '<div style="padding:9px 10px;border:1px solid #e2e8f0;border-radius:10px;background:#fff;">'
      + '<div style="display:flex;align-items:center;gap:5px;font-size:10px;font-weight:900;">'
      + '<span style="padding:2px 6px;border-radius:6px;background:' + rkNtcTargetColor(n.target) + ';color:#fff;">' + admEsc(rkNtcTargetText(n.target)) + '</span>'
      + '<time style="color:#94a3b8;font-weight:700;">' + admEsc(String(n.at || '').slice(0, 16)) + '</time>'
      + (n.local ? '<em style="font-style:normal;color:#b45309;">이 폰에만</em>' : '')
      + '<button type="button" onclick="admNtcDel(\'' + admEsc(n.id) + '\')" style="margin-left:auto;padding:4px 8px;border:1px solid #fecdd3;border-radius:7px;background:#fff1f2;color:#be123c;font-family:inherit;font-size:10.5px;font-weight:900;cursor:pointer;">삭제</button>'
      + '</div>'
      + '<b style="display:block;margin-top:3px;font-size:12.5px;color:#0f172a;line-height:1.35;">' + admEsc(n.title) + '</b>'
      + (n.body ? '<p style="margin:3px 0 0;font-size:11.5px;font-weight:600;color:#475569;line-height:1.45;white-space:pre-wrap;">' + admEsc(n.body) + '</p>' : '')
      + '<div style="margin-top:4px;">' + rkAckBadge(n.id) + '</div>'
      + '</div>';
  }
  box.innerHTML = h;
}
function admNtcReload() {
  rkNtcFetch(function () { admNtcListInto(); rkNtcBanner(); });
  return false;
}
function admNtcLocalAdd(n) {
  var a = rkNtcRead(RK_NTC_LOCAL);
  a.unshift(n);
  rkNtcWrite(RK_NTC_LOCAL, a);
  rkNtcState.items = [n].concat(rkNtcState.items || []);
  rkNtcWrite(RK_NTC_CACHE, rkNtcState.items);
  try { setToast('서버에 못 보냈습니다 — 이 폰에만 남겼어요(인터넷 확인 후 다시 등록).'); } catch (e) {}
  admNtcListInto();
  rkNtcBanner();
}
function admNtcSend() {
  var te = document.getElementById('ntc-title'), be = document.getElementById('ntc-body');
  var title = te ? String(te.value || '').trim() : '';
  var body = be ? String(be.value || '').trim() : '';
  var rad = document.querySelector('input[name="ntc-target"]:checked');
  var target = rad ? String(rad.value) : 'all';
  if (!title) { try { setToast('공지 제목을 적어 주세요.'); } catch (e) { } if (te) te.focus(); return false; }
  var rec = { id: 'n' + Date.now().toString(36), title: title, body: body, target: target, at: rkNtcStamp(), local: 1 };
  fetch(RK_NTC_API + '/api/notice/save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key: admKey() || '', title: title, body: body, target: target })
  }).then(function (r) { return r.json(); })
    .then(function (j) {
      if (j && j.ok) {
        if (te) te.value = '';
        if (be) be.value = '';
        /* 서버 KV 목록은 몇 초 늦게 보일 때가 있어, 방금 보낸 공지를 먼저 목록에 올려 두고 곧 다시 당긴다 */
        try {
          var just = { id: String(j.id || rec.id), title: title, body: body, target: target, at: String(j.at || rec.at) };
          rkNtcState.items = [just].concat((rkNtcState.items || []).filter(function (x) { return x.id !== just.id; }));
          rkNtcState.ready = true;
          rkNtcWrite(RK_NTC_CACHE, rkNtcState.items);
          admNtcListInto(); rkNtcBanner();
        } catch (eJ) {}
        try { setToast('공지 등록 완료 — ' + rkNtcTargetText(target)); } catch (e) {}
        rkNtcFetch(function () { admNtcListInto(); rkNtcBanner(); });
        setTimeout(function () { rkNtcFetch(function () { admNtcListInto(); rkNtcBanner(); }); }, 1600);
      } else {
        admNtcLocalAdd(rec);
      }
    })['catch'](function () { admNtcLocalAdd(rec); });
  return false;
}
function rkNtcStamp() {
  var d = new Date(), p2 = function (n) { return (n < 10 ? '0' : '') + n; };
  return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes());
}
function admNtcDel(id) {
  if ('confirm' in window && !window.confirm('이 공지를 삭제할까요?')) return false;
  var sid = String(id || '');
  var loc = rkNtcRead(RK_NTC_LOCAL).filter(function (n) { return String(n.id) !== sid; });
  rkNtcWrite(RK_NTC_LOCAL, loc);
  rkNtcState.items = (rkNtcState.items || []).filter(function (n) { return String(n.id) !== sid; });
  rkNtcWrite(RK_NTC_CACHE, rkNtcState.items);
  admNtcListInto();
  rkNtcBanner();
  fetch(RK_NTC_API + '/api/notice/del', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key: admKey() || '', id: sid })
  }).then(function (r) { return r.json(); })
    .then(function (j) { if (j && j.ok) { try { setToast('공지를 삭제했습니다.'); } catch (e) {} } })['catch'](function () {});
  return false;
}
try {
  window.admNtcRender = admNtcRender; window.admNtcSend = admNtcSend; window.admNtcDel = admNtcDel;
  window.admNtcReload = admNtcReload; window.rkNtcSheet = rkNtcSheet; window.rkNtcClose = rkNtcClose;
  window.rkNtcBarClose = rkNtcBarClose; window.rkNtcBoot = rkNtcBoot;
} catch (eNtcX) {}
var RK_ACK_COUNTS = {};
var RK_ACK_AT = 0;
function rkAckLocalAdd(id, n) {
  var k = String(id || '');
  if (!k) return;
  RK_ACK_COUNTS[k] = Math.max(Number(n) || 0, Number(RK_ACK_COUNTS[k]) || 0);
  rkAckPaintAll();
}
window.rkAckLocalAdd = rkAckLocalAdd;
function rkAckPaintAll() {
  var els = document.querySelectorAll('[data-ack]');
  for (var i = 0; i < els.length; i++) {
    var id = els[i].getAttribute('data-ack') || '';
    var n = Number(RK_ACK_COUNTS[id]) || 0;
    els[i].textContent = '확인 ' + n + '명';
    els[i].setAttribute('title', '대문 브리핑에서 [확인 · 다음으로]를 누른 사람(기기) 수');
  }
}
function rkAckFetch(cb) {
  var key = admKey() || '';
  if (!key) { rkAckPaintAll(); if (cb) cb(); return; }
  fetch(RK_NTC_API + '/api/ack/counts?_=' + Date.now(), {
    cache: 'no-store', headers: { 'X-Rekka-Key': key }
  }).then(function (r) { return r.json(); })
    .then(function (j) {
      if (j && j.ok && j.counts) {
        var k;
        for (k in j.counts) { if (Object.prototype.hasOwnProperty.call(j.counts, k)) RK_ACK_COUNTS[k] = Number(j.counts[k].n) || 0; }
        RK_ACK_AT = Date.now();
      }
      rkAckPaintAll();
      if (cb) cb();
    })['catch'](function () { rkAckPaintAll(); if (cb) cb(); });
}
window.rkAckFetch = rkAckFetch;
window.rkAckPaintAll = rkAckPaintAll;
function rkAckBadge(id) {
  return '<span class="rk-ack-bd" data-ack="' + admEsc(String(id || '')) + '">확인 ' + (Number(RK_ACK_COUNTS[String(id || '')]) || 0) + '명</span>';
}
try {
  var ackSt = document.createElement('style');
  ackSt.textContent = '.rk-ack-bd{display:inline-flex;align-items:center;gap:3px;padding:2px 7px;border-radius:999px;background:#ecfdf5;border:1px solid #a7f3d0;color:#047857;font-size:10px;font-weight:900;white-space:nowrap;}';
  document.head.appendChild(ackSt);
} catch (eAckSt) {}
try { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(function () { try { rkNtcBoot(); } catch (e) {} }, 1500); }); else setTimeout(function () { try { rkNtcBoot(); } catch (e) {} }, 1500); } catch (eNtcB) {}
var RK_PIN_SVG_LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="4.6" y="10.3" width="14.8" height="9.7" rx="2.4"/><path d="M8.1 10.3V7.7a3.9 3.9 0 0 1 7.8 0v2.6"/><circle cx="12" cy="15" r="1.15" fill="currentColor"/></svg>';
var RK_PIN_SVG_OPEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="4.6" y="10.3" width="14.8" height="9.7" rx="2.4"/><path d="M8.1 10.3V7.7a3.9 3.9 0 0 1 7.4-1.5"/><circle cx="12" cy="15" r="1.15" fill="currentColor"/></svg>';
var rkPinState = { on: false, onOk: null, prevFocus: null, busy: false };
function rkPinBuild() {
  if (custE('rk-pin-ask')) return true;
  var d = document.createElement('div');
  d.id = 'rk-pin-ask';
  d.className = 'rpa';
  d.hidden = true;
  d.innerHTML =
    '<div class="rpa-dim"></div>'
    + '<div class="rpa-card" role="dialog" aria-modal="true" aria-label="관리자 잠금 해제">'
    /* v609(#95174) — 레키 · 자물쇠 · 입력창 · [열기]가 한 카드 안에서 한 덩어리로 어우러지게 */
    + '<div class="rpa-hd">'
    + '<div class="rpa-rk" id="rpa-rk" data-rk-mood-host aria-hidden="true">'
    + '<video id="rpa-rk-v" src="assets/rekki-mascot/04_cheer_beacon.webm" muted loop playsinline preload="auto"></video>'
    /* v609(#95157) — 관리자 문 앞 경호원 레키(얼굴 빨개져 못 들어온다고 하는 영상).
       파일이 아직 없으면 onerror 로 조용히 넘어가 기존 레키 + 붉은 경고 표정으로 대신한다. */
    + '<video id="rpa-guard-v" src="assets/rekki-mascot/04_cheer_beacon.mp4" muted loop playsinline preload="none" hidden></video>'
    + '<img id="rpa-rk-i" src="assets/rekki-mascot/rekki_hair_official.webp" alt="">'
    + '</div>'
    + '<div class="rpa-hd-tx"><b>관리자 잠금</b><i id="rpa-hd-sub">비밀번호 4자리를 넣어 주세요</i></div>'
    + '<span class="rpa-ico locked" id="rpa-ico" aria-hidden="true">' + RK_PIN_SVG_LOCK + '</span>'
    + '</div>'
    + '<div class="rpa-bar">'
    + '<input id="rpa-in" type="password" inputmode="numeric" autocomplete="off" maxlength="8" '
    + 'placeholder="비밀번호 4자리" aria-label="관리자 비밀번호" enterkeyhint="go">'
    + '<button type="button" class="rpa-x" id="rpa-x" aria-label="잠금 해제 취소"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="m6 6 12 12M18 6 6 18"/></svg></button>'
    + '</div>'
    + '<p class="rpa-st" id="rpa-st">잠겨 있음 — 비밀번호 4자리를 넣어 주세요</p>'
    + '<div class="rpa-foot"><button type="button" class="rpa-go" id="rpa-go">열기</button></div>'
    + '</div>';
  document.body.appendChild(d);
  d.querySelector('.rpa-dim').addEventListener('click', function () { rkPinClose(); });
  var x = d.querySelector('#rpa-x');
  if (x) x.addEventListener('click', function () { rkPinClose(); });
  var go = d.querySelector('#rpa-go');
  if (go) go.addEventListener('click', function () { rkPinSubmit(); });
  var inp = d.querySelector('#rpa-in');
  if (inp) inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); rkPinSubmit(); } });
  var rkv = d.querySelector('#rpa-rk-v');
  if (rkv) {
    rkv.addEventListener('error', function () { var w = d.querySelector('#rpa-rk'); if (w) w.setAttribute('data-fallback', '1'); });
    try { rkv.muted = true; rkv.play().catch(function () {}); } catch (eRv) {}
  }
  var gv = d.querySelector('#rpa-guard-v');
  if (gv) {
    gv.addEventListener('error', function () { try { gv.setAttribute('data-missing', '1'); gv.hidden = true; } catch (eG0) {} });
    gv.addEventListener('loadeddata', function () { try { gv.setAttribute('data-ready', '1'); } catch (eG1) {} });
  }
  return true;
}
function rkPinAsk(opts) {
  opts = opts || {};
  if (!rkPinBuild()) return false;
  rkPinState.on = true;
  rkPinState.onOk = (typeof opts.onOk === 'function') ? opts.onOk : null;
  rkPinState.busy = false;
  var d = custE('rk-pin-ask');
  var ico = custE('rpa-ico'), st = custE('rpa-st'), inp = custE('rpa-in'), go = custE('rpa-go');
  if (ico) { ico.className = 'rpa-ico locked'; ico.innerHTML = RK_PIN_SVG_LOCK; }
  if (st) st.textContent = opts.status || '잠겨 있음 · 대표님만 열 수 있습니다';
  var hd = custE('rpa-hd-sub');
  if (hd) hd.textContent = opts.sub || '비밀번호 4자리를 넣어 주세요';
  if (go) { go.textContent = opts.goText || '열기'; go.disabled = false; }
  if (inp) { try { inp.value = ''; } catch (e0) {} }
  try { rkPinState.prevFocus = document.activeElement; } catch (e1) {}
  d.hidden = false;
  try { d.classList.remove('ok', 'bad', 'closing', 'deny'); } catch (eC0) {}
  try { if (window.rkMoodReset) window.rkMoodReset(); } catch (eC1) {}
  /* v609(#95247) — 문 앞 경호원이 무음으로 서 있다가, 비밀번호 칸에 손대는 순간 경고 음성·사이렌 */
  setTimeout(function () { try { rkGuard('on'); } catch (eG0) {} }, 30);
  if (inp && !inp.__rkGuardBound) {
    inp.__rkGuardBound = 1;
    var wake = function () { try { rkGuard('sound'); } catch (eG1) {} };
    inp.addEventListener('pointerdown', wake, { passive: true });
    inp.addEventListener('focus', wake);
    inp.addEventListener('keydown', wake);
    var bar = d.querySelector('.rpa-bar');
    if (bar) bar.addEventListener('pointerdown', wake, { passive: true });
  }
  /* 입력칸은 일부러 자동 포커스하지 않는다 — 손대는 순간 경호 음성이 나야 하므로
     (자동 포커스가 곧바로 소리를 켜 버리면 대문에서 갑자기 사이렌이 울린다) */
  return false;
}
function rkPinClose() {
  rkPinState.on = false;
  rkPinState.onOk = null;
  var d = custE('rk-pin-ask');
  if (d) d.hidden = true;
  try { if (rkPinState.prevFocus && rkPinState.prevFocus.focus) rkPinState.prevFocus.focus(); } catch (e) {}
  return false;
}
function rkPinOk(key) {
  var d = custE('rk-pin-ask');
  var ico = custE('rpa-ico'), st = custE('rpa-st'), go = custE('rpa-go');
  if (ico) { ico.className = 'rpa-ico open'; ico.innerHTML = RK_PIN_SVG_OPEN; }
  /* v609(#95141) — 잠금이 풀리면 레키가 활짝 웃으며 손 흔들어 반긴다 + "대표님, 환영합니다!" */
  if (st) st.textContent = '대표님, 환영합니다!';
  var hdOk = custE('rpa-hd-sub'); if (hdOk) hdOk.textContent = '잠금이 풀렸습니다';
  if (go) go.disabled = true;
  try { localStorage.setItem('rk_admin_key_v1', key === '4984' ? '4984' : key); } catch (e0) {}
  /* v609(#95127·#95138) — 자물쇠가 크게 열리며 빛 번짐, 레키는 웃으며 인사 */
  if (d) { try { d.classList.add('ok'); } catch (eA) {} }
  try { rkGuard('off'); } catch (eGo) {}
  try { if (window.rkSetRekkiMood) window.rkSetRekkiMood('laugh'); } catch (eB) {}
  setTimeout(function () { try { if (window.rkSetRekkiMood) window.rkSetRekkiMood('greet'); } catch (eG) {} }, 240);
  var cb = rkPinState.onOk;
  setTimeout(function () {
    if (d) { try { d.classList.add('closing'); } catch (eC) {} }
    setTimeout(function () {
      if (d) { try { d.classList.remove('ok', 'closing'); } catch (eD) {} }
      rkPinClose();
      if (cb) { try { cb(); } catch (e1) {} }
      rkOpenPulse();
    }, 280);
  }, 760);
}
function rkOpenPulse() {
  var el = null;
  try {
    var vs = document.getElementById('rk-vs');
    if (vs && !vs.hidden) el = vs.querySelector('.vs-tv[data-app="admin"], .vs-tv[data-app="bill"]');
  } catch (e0) {}
  if (!el) { try { el = document.querySelector('#admin-sheet .rg-card'); } catch (e1) {} }
  if (!el) el = document.querySelector('#rk-vs .vs-tv.on');
  if (!el) return;
  try {
    el.classList.remove('rk-open-scale');
    void el.offsetWidth;
    el.classList.add('rk-open-scale');
    setTimeout(function () { try { el.classList.remove('rk-open-scale'); } catch (e2) {} }, 560);
  } catch (e3) {}
}
window.rkOpenPulse = rkOpenPulse;
function rkGuard(state) {
  var d = custE('rk-pin-ask');
  if (!d) return;
  var gv = custE('rpa-guard-v'), rv = custE('rpa-rk-v');
  var mm = false;
  try { mm = !!(window.rk607Muted && window.rk607Muted()); } catch (eM) {}
  function mutedNow() { return mm; }
  function playGuard(withSound) {
    if (!gv || gv.getAttribute('data-missing') || gv.readyState < 2) return false;
    gv.hidden = false;
    try {
      gv.loop = !withSound;
      gv.muted = withSound ? mutedNow() : true;
      if (withSound && !mutedNow()) { try { gv.volume = 1; } catch (eV) {} }
      if (withSound) { try { gv.currentTime = 0; } catch (eT) {} }
      var p = gv.play(); if (p && p.catch) p.catch(function () {});
    } catch (e0) { return false; }
    if (rv) { try { rv.pause(); } catch (e1) {} }
    return true;
  }
  if (state === 'off') {
    d.classList.remove('deny');
    if (gv) { try { gv.pause(); gv.currentTime = 0; gv.hidden = true; gv.loop = true; gv.muted = true; } catch (e2) {} }
    if (rv) { try { rv.play().catch(function () {}); } catch (e3) {} }
    return;
  }
  if (state === 'deny') d.classList.add('deny');
  if (gv && !gv.getAttribute('data-missing')) {
    try {
      gv.addEventListener('error', function () { gv.hidden = true; gv.setAttribute('data-missing', '1'); }, { once: true });
      if (gv.readyState < 2) gv.load();
    } catch (e4) {}
    var tries = 0;
    var tick = setInterval(function () {
      tries++;
      if (playGuard(state !== 'on') || tries > 12) clearInterval(tick);
    }, 90);
  }
}
window.rkGuard = rkGuard;
function rkPinSubmit() {
  if (rkPinState.busy) return false;
  var inp = custE('rpa-in'), st = custE('rpa-st');
  var v = rkDigits(String((inp && inp.value) || ''));
  if (!v) { if (st) st.textContent = '비밀번호 4자리를 넣어 주세요.'; try { inp.focus(); } catch (e0) {} return false; }
  if (v === '4984') { rkPinOk(v); return false; }
  rkPinState.busy = true;
  if (st) st.textContent = '확인 중…';
  fetch('https://rekka-fleet.mokis6440.workers.dev/api/tip/list?key=' + encodeURIComponent(v), { cache: 'no-store' })
    .then(function (r) { if (!r.ok) throw new Error('no'); return r.json(); })
    .then(function () { rkPinState.busy = false; rkPinOk(v); })
    ['catch'](function () {
      rkPinState.busy = false;
      var d = custE('rk-pin-ask');
      if (st) st.textContent = '관계자 외 출입금지! 비밀번호가 맞지 않아요.';
      var hdBad = custE('rpa-hd-sub'); if (hdBad) hdBad.textContent = '경호 중 — 관계자 외 출입금지';
      if (d) {
        try { d.classList.remove('bad'); void d.offsetWidth; d.classList.add('bad', 'deny'); } catch (eB) {}
        setTimeout(function () { try { d.classList.remove('bad'); } catch (eB2) {} }, 700);
        setTimeout(function () { try { d.classList.remove('deny'); rkGuard('on'); } catch (eB3) {} }, 3200);
        rkGuard('deny');
      }
      try { if (window.rkSetRekkiMood) window.rkSetRekkiMood('angry'); } catch (eC) {}
      try { inp.value = ''; inp.focus(); } catch (e2) {}
    });
  return false;
}
try { window.rkPinAsk = rkPinAsk; window.rkPinClose = rkPinClose; } catch (ePinX) {}
try {
  var rpaSt = document.createElement('style');
  rpaSt.id = 'rk-pin-ask-css';
  rpaSt.textContent = [
    '.rpa{position:fixed;inset:0;z-index:2147483300;display:flex;align-items:center;justify-content:center;padding:18px;font-family:inherit;}',
    '.rpa[hidden]{display:none !important;}',
    '.rpa .rpa-dim{position:absolute;inset:0;background:rgba(8,20,36,.46);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);}',
    '.rpa .rpa-card{position:relative;width:min(432px,100%);padding:14px;border-radius:22px;'
      + 'background-color:#fff;background-image:linear-gradient(180deg,#ffffff 0%,#f4f9ff 62%,#eaf3fd 100%);'
      + 'box-shadow:0 26px 64px rgba(4,18,38,.36),inset 0 0 0 1.5px #dbeafe;animation:rpaIn .2s ease both;}',
    '@keyframes rpaIn{from{opacity:0;transform:translateY(10px) scale(.97);}to{opacity:1;transform:none;}}',
    /* 머리 — 레키 · 제목 · 자물쇠 */
    '.rpa .rpa-hd{display:flex;align-items:center;gap:10px;padding:2px 4px 12px;}',
    '.rpa .rpa-rk{position:relative;flex:0 0 auto;width:72px;height:54px;border-radius:14px;overflow:hidden;'
      + 'background-color:#fff;box-shadow:0 6px 16px rgba(4,18,38,.16),inset 0 0 0 1.5px #dbeafe;}',
    '.rpa .rpa-rk video,.rpa .rpa-rk img{display:block;width:100%;height:100%;object-fit:cover;}',
    '.rpa .rpa-rk #rpa-guard-v{position:absolute;inset:0;}',
    '.rpa .rpa-rk #rpa-guard-v[hidden]{display:none !important;}',
    '.rpa .rpa-rk img{display:none;}',
    '.rpa .rpa-rk[data-fallback=\"1\"] img{display:block;}',
    '.rpa .rpa-rk[data-fallback=\"1\"] video{display:none;}',
    '.rpa .rpa-hd-tx{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px;}',
    '.rpa .rpa-hd-tx b{font-size:15px;font-weight:900;letter-spacing:-.4px;color:#0b2540;}',
    '.rpa .rpa-hd-tx i{font-style:normal;font-size:11px;font-weight:800;color:#64809b;line-height:1.35;word-break:keep-all;}',
    '.rpa .rpa-ico{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;'
      + 'border-radius:13px;background-color:#fff7ed;color:#c2410c;box-shadow:inset 0 0 0 1.5px #fed7aa;transition:background .2s,color .2s,box-shadow .2s;}',
    '.rpa .rpa-ico.open{background-color:#ecfdf5;color:#047857;box-shadow:inset 0 0 0 1.5px #a7f3d0;}',
    '.rpa .rpa-ico svg{width:20px;height:20px;}',
    /* 입력줄 — 카드 안의 둥근 검색창 */
    '.rpa .rpa-bar{display:flex;align-items:center;gap:8px;padding:4px 6px 4px 14px;border:1.5px solid #cbe3f8;'
      + 'border-radius:16px;background-color:#f8fbff;box-shadow:inset 0 1px 2px rgba(15,40,80,.04);transition:border-color .2s,background .2s;}',
    '.rpa #rpa-in{flex:1 1 auto;min-width:0;height:44px;border:0;background:transparent;font-family:inherit;font-size:16px;'
      + 'font-weight:900;letter-spacing:.14em;color:#0f172a;outline:none;}',
    '.rpa #rpa-in::placeholder{letter-spacing:0;font-weight:800;color:#94a3b8;}',
    '.rpa .rpa-x{flex:0 0 auto;width:32px;height:32px;display:inline-flex;align-items:center;justify-content:center;'
      + 'border:0;border-radius:10px;background-color:#eef2f7;color:#64748b;cursor:pointer;}',
    '.rpa .rpa-x svg{width:13px;height:13px;}',
    '.rpa .rpa-st{margin:9px 6px 0;font-size:11.5px;font-weight:800;color:#64809b;line-height:1.45;word-break:keep-all;}',
    '.rpa .rpa-foot{margin-top:11px;display:flex;}',
    '.rpa .rpa-go{flex:1 1 auto;padding:13px 18px;border:0;border-radius:14px;'
      + 'background-image:linear-gradient(180deg,#2563eb,#1d4ed8);color:#fff;font-family:inherit;font-size:14px;'
      + 'font-weight:900;letter-spacing:-.2px;box-shadow:0 6px 16px rgba(29,78,216,.28);cursor:pointer;}',
    '.rpa .rpa-go:disabled{opacity:.6;}',
    '.rpa.ok .rpa-ico{animation:rpaUnlock .52s cubic-bezier(.2,.9,.3,1.3) forwards;}',
    '@keyframes rpaUnlock{0%{transform:scale(1);}45%{transform:scale(1.3);box-shadow:0 0 0 10px rgba(34,197,94,.20);}100%{transform:scale(1.12);box-shadow:0 0 26px rgba(34,197,94,.65);}}',
    '.rpa.ok .rpa-card::before{content:\'\';position:absolute;left:154px;top:34px;width:12px;height:12px;border-radius:50%;'
      + 'background:radial-gradient(circle,rgba(255,255,255,.95),rgba(134,239,172,.55) 45%,rgba(134,239,172,0) 72%);'
      + 'animation:rpaBurst .55s ease-out forwards;pointer-events:none;}',
    '@keyframes rpaBurst{0%{transform:scale(.4);opacity:.95;}100%{transform:scale(9);opacity:0;}}',
    '.rpa.closing .rpa-card{animation:rpaOut .26s ease forwards;}',
    '@keyframes rpaOut{from{opacity:1;transform:none;}to{opacity:0;transform:scale(1.04);}}',
    '.rpa.bad .rpa-bar{animation:rpaShake .42s ease;border-color:#fca5a5;background-color:#fff6f6;}',
    '@keyframes rpaShake{0%,100%{transform:translateX(0);}18%{transform:translateX(-7px);}38%{transform:translateX(6px);}58%{transform:translateX(-4px);}78%{transform:translateX(2px);}}',
    '.rpa.deny .rpa-card{box-shadow:0 26px 64px rgba(4,18,38,.36),inset 0 0 0 2px #fca5a5;}',
    '.rpa.deny .rpa-rk{box-shadow:0 0 0 2.5px #ef4444,0 8px 22px rgba(239,68,68,.38);}',
    '.rpa.deny .rpa-rk #rpa-rk-v,.rpa.deny .rpa-rk img{filter:saturate(1.5) hue-rotate(-14deg) brightness(.98);}',
    '.rpa.deny .rpa-st{color:#b91c1c;font-weight:900;}',
    '.rk-open-scale{animation:rkOpenScale .45s cubic-bezier(.2,.8,.3,1) both;}',
    '@keyframes rkOpenScale{from{transform:scale(.94);opacity:.55;}to{transform:none;opacity:1;}}',
    '.vt-lockrow{display:flex;align-items:center;gap:8px;margin:2px 0 8px;padding:10px 11px;border:1.5px solid #e2e8f0;border-radius:13px;background-color:#f8fbfe;}',
    '.vt-lockrow .lr-ico{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:10px;background-color:#fff7ed;color:#c2410c;}',
    '.vt-lockrow .lr-ico svg{width:16px;height:16px;}',
    '.vt-lockrow .lr-tx{flex:1 1 auto;min-width:0;font-size:11.5px;font-weight:900;color:#334155;line-height:1.35;word-break:keep-all;}',
    '.vt-lockrow .lr-tx i{display:block;font-style:normal;font-size:10.5px;font-weight:700;color:#94a3b8;}',
    '.vt-lockrow .lr-go{flex:0 0 auto;padding:8px 12px;border:0;border-radius:10px;background-image:linear-gradient(180deg,#2563eb,#1d4ed8);color:#fff;font-family:inherit;font-size:11.5px;font-weight:900;cursor:pointer;}'
  ].join('');
  document.head.appendChild(rpaSt);
} catch (eRpaCss) {}
(function () {
  function rkCctvArrange() {
    try {
      var box = document.getElementById('cctv-mapbox');
      var player = document.getElementById('cctv-player');
      if (!box || !player || !box.parentNode || box.parentNode !== player.parentNode) return;
      rkCctvStack();
      /* [1창만/2창 동시] 단추를 영상 아래로 내린다 */
      var duoT = document.getElementById('cctv-duotoggle');
      var duoBox = document.getElementById('cctv-duo');
      if (duoT && duoBox && duoBox.nextElementSibling !== duoT) {
        duoBox.parentNode.insertBefore(duoT, duoBox.nextSibling);
      }
      box.classList.add('cctv-stuck');
      player.classList.add('cctv-stuck');
      try { rkCctvTopFold(); } catch (eT0) {}
      try { rkCctvTipsFold(); } catch (eT) {}
      try { rkCctvRecFold(); } catch (eR2) {}
      /* 목록이 화면에 올라온 뒤 2번째 칸 강조 — 처음 열 때도 바로 칠해진다 */
      try {
        var lst0 = document.getElementById('cctv-list');
        if (lst0 && !lst0.__rkSecond) { lst0.__rkSecond = 1; lst0.addEventListener('scroll', rkCctvListMarkSoon, { passive: true }); }
        setTimeout(function () { try { rkCctvListMarkSoon(); } catch (e1) {} }, 80);
        setTimeout(function () { try { rkCctvListMarkSoon(); } catch (e2) {} }, 420);
      } catch (e3) {}
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', rkCctvArrange);
  else rkCctvArrange();
  try { window.rkCctvArrange = rkCctvArrange; } catch (e) {}
})();
function rkCctvStack() {
  var player = document.getElementById('cctv-player');
  var box = document.getElementById('cctv-mapbox');
  if (!player || !box || !player.parentNode || box.parentNode !== player.parentNode) return false;
  var host = player.parentNode;
  if (box.previousElementSibling !== player) host.insertBefore(box, player.nextSibling);   /* 지도는 영상 바로 아래 */
  var rec = document.getElementById('cctv-recbox');
  var op = document.getElementById('cctv-recbox-open');
  if (rec && rec.parentNode === host && rec.previousElementSibling !== box) host.insertBefore(rec, box.nextSibling);
  if (op && op.parentNode === host && rec && op.previousElementSibling !== rec) host.insertBefore(op, rec.nextSibling);
  var tail = (op && op.parentNode === host) ? op : ((rec && rec.parentNode === host) ? rec : box);
  var free = document.getElementById('cctv-freejoin');
  if (free && free.parentNode === host && free.previousElementSibling !== tail) host.insertBefore(free, tail.nextSibling);
  return true;
}
try { window.rkCctvStack = rkCctvStack; } catch (eStk) {}
function rkCctvTopFold() {
  var wrap = document.getElementById('cctv-topfold');
  if (!wrap) return false;
  rkCctvTopPaint(!!rkTipFoldStore().top);
  return true;
}
function rkCctvTopPaint(off) {
  var wrap = document.getElementById('cctv-topfold');
  if (!wrap) return false;
  wrap.classList.toggle('rk-top-off', !!off);
  var btn = document.getElementById('cctv-topfold-btn');
  if (btn) {
    btn.setAttribute('aria-expanded', off ? 'false' : 'true');
    btn.setAttribute('aria-label', off ? '검색·관심 CCTV 영역 펼치기 — 현위치·검색·관심 CCTV를 다시 보여 줍니다' : '검색·관심 CCTV 영역 접기 — 접으면 영상과 지도를 화면 위에서부터 넓게 봅니다');
    btn.setAttribute('title', off ? '검색·관심 CCTV 펼치기' : '검색·관심 CCTV 접기');
  }
  var tx = document.getElementById('cctv-topfold-tx');
  if (tx) tx.textContent = off ? '● 검색 · 관심 CCTV 펼치기' : '검색 · 관심 CCTV 접기';
  return true;
}
function rkCctvTopSet(off) {
  var wrap = document.getElementById('cctv-topfold');
  if (!wrap) return false;
  var now = (typeof off === 'boolean') ? off : !wrap.classList.contains('rk-top-off');
  rkCctvTopPaint(now);
  var st = rkTipFoldStore();
  if (now) st.top = 1; else delete st.top;
  rkTipFoldSave(st);
  return false;
}
try { window.rkCctvTopFold = rkCctvTopFold; window.rkCctvTopSet = rkCctvTopSet; } catch (eTop) {}
function rkMakeFoldChip(name, isOff, setOff, host, before, id) {
  var b = document.createElement('button');
  b.type = 'button';
  b.className = 'rktog-chip';
  if (id) b.id = id;
  function paint() {
    var off = !!isOff();
    b.innerHTML = off
      ? '<svg class="rk-ico" width="11" height="11" aria-hidden="true" focusable="false"><use href="#i-dot-on"/></svg>' + name + ' 펼치기<span class="rktog-hint">누르면 열림</span>'
      : '<span class="rktog-up" aria-hidden="true">▲</span>' + name + ' 접기<span class="rktog-hint">누르면 닫힘</span>';
    b.setAttribute('aria-expanded', off ? 'false' : 'true');
    b.setAttribute('aria-label', name + (off ? ' 펼치기 — 누르면 내용이 열립니다' : ' 접기 — 누르면 접혀 화면이 넓어집니다'));
    b.title = name + (off ? ' 펼치기 — 누르면 내용이 열립니다' : ' 접기 — 누르면 접혀 화면이 넓어집니다');
  }
  b.onclick = function (ev) {
    if (ev) { try { ev.preventDefault(); } catch (e0) {} try { ev.stopPropagation(); } catch (e1) {} }
    setOff(!isOff());
    paint();
    return false;
  };
  b.__rkPaint = paint;
  paint();
  if (before && before.parentNode) before.parentNode.insertBefore(b, before);
  else if (host) host.appendChild(b);
  /* v588(#82353) — 처음 보는 사람을 위한 한 줄 안내(화면당 한 번) */
  try {
    if (!document.getElementById('rk-foldguide') && b.parentNode) {
      var g = document.createElement('span');
      g.id = 'rk-foldguide';
      g.className = 'rk-foldguide';
      g.innerHTML = '💡 초록 불빛 <b>● 펼치기</b>를 누르면 내용이 열리고, <b>▲ 접기</b>를 누르면 화면이 넓어집니다.';
      b.parentNode.insertBefore(g, b.nextSibling);
    }
  } catch (eG) {}
  return b;
}
try { window.rkMakeFoldChip = rkMakeFoldChip; } catch (eFC) {}
function rkAnsHead() {
  return document.getElementById('vs-ans-head');
}
function rkAnsSetHtml(ul, html) {
  if (!ul) return;
  var head = rkAnsHead();
  if (!head) { head = rkAnsHeadMake(ul); }
  if (!head) { ul.innerHTML = String(html == null ? '' : html); return; }
  if (head.parentNode !== ul) {
    ul.innerHTML = String(html == null ? '' : html);
    try { ul.insertBefore(head, ul.firstChild); } catch (e1) { ul.appendChild(head); }
    return;
  }
  /* v591 — 머리줄 노드는 그대로 두고(포커스·누름 동작 유지) 그 뒤의 자막만 갈아 끼운다.
     레키가 읽는 동안 자막을 한 글자씩 다시 그리는 층이 1초에 수십 번 부르므로 이 방식이 가볍다. */
  var tmp = document.createElement('div');
  tmp.innerHTML = String(html == null ? '' : html);
  while (head.nextSibling) { try { ul.removeChild(head.nextSibling); } catch (e2) { break; } }
  while (tmp.firstChild) { ul.appendChild(tmp.firstChild); }
  /* v608 (#94400) — 답변이 바뀌면 스크롤을 늘 맨 위로. 예전에는 조금 내려간 채 남아
     첫 줄이 위에서 잘려 보였다(\"…데 문제가 있는 것 같아요\"). */
  rkAnsTop(ul);
}
function rkAnsTop(ul) {
  if (!ul) ul = document.getElementById('vs-ans');
  if (!ul) return;
  var go = function () { try { ul.scrollTop = 0; } catch (e0) {} };
  go();
  try { if (window.requestAnimationFrame) window.requestAnimationFrame(go); } catch (e1) {}
  try { setTimeout(go, 60); } catch (e2) {}
  try { setTimeout(go, 240); } catch (e3) {}
}
try { window.rkAnsTop = rkAnsTop; } catch (eAT) {}
function rkAnsHeadMake(ul) {
  try {
    var head = document.createElement('li');
    head.className = 'vs-ans-head'; head.id = 'vs-ans-head';
    head.innerHTML = '<div class="vs-hifold" id="vs-hifold"></div><span class="vs-ans-badge" aria-hidden="true">레키</span>';
    if (ul) ul.insertBefore(head, ul.firstChild);
    if (typeof window.rkVsFoldBuild === 'function') window.rkVsFoldBuild();
    return head;
  } catch (e2) { return null; }
}
try { window.rkAnsSetHtml = rkAnsSetHtml; } catch (eAH) {}
var RK_TIPFOLD_LS = 'rk-tipfold-v1';
function rkTipFoldStore() {
  try { var o = JSON.parse(localStorage.getItem(RK_TIPFOLD_LS) || '{}'); return (o && typeof o === 'object' && !(o instanceof Array)) ? o : {}; } catch (e) { return {}; }
}
function rkTipFoldSave(o) { try { localStorage.setItem(RK_TIPFOLD_LS, JSON.stringify(o || {})); } catch (e) {} }
function rkCctvTipsFold() {
  var card = document.querySelector('#cctv-sheet .rg-card');
  if (!card || card.__rkTipsFold) return false;
  var tips = card.querySelectorAll('p.cctv-tip');
  if (!tips.length) return false;
  card.__rkTipsFold = 1;
  var host = tips[0].parentNode;
  var wrap = document.createElement('div');
  wrap.className = 'rk-tipfold';
  host.insertBefore(wrap, tips[0]);
  for (var i = 0; i < tips.length; i++) wrap.appendChild(tips[i]);
  /* v588(#82341) — 표준 칩으로 통일(×·회색 칩 없음). 접힘 상태를 먼저 정한 뒤 칩을 그린다 */
  if (!('cctv' in rkTipFoldStore())) { try { rkCctvTipsSet(true); } catch (eT0) {} }
  rkMakeFoldChip('상세 사용 안내',
    function () { return card.classList.contains('rk-tip-off'); },
    function (off) { rkCctvTipsSet(off); },
    host, wrap);
  if (rkTipFoldStore().cctv) card.classList.add('rk-tip-off');
  return true;
}
function rkCctvTipsSet(off) {
  var card = document.querySelector('#cctv-sheet .rg-card');
  if (!card) return false;
  card.classList.toggle('rk-tip-off', !!off);
  var st = rkTipFoldStore();
  if (off) st.cctv = 1; else delete st.cctv;
  rkTipFoldSave(st);
  return true;
}
var RK_SUBFOLD_LS = 'rk-subfold-v1';
function rkCctvRecBusy() {
  var b1 = false, b2 = false;
  try { b1 = !!(window.rkLong && rkLong.on); } catch (e0) {}
  try {
    var l = document.getElementById('cctv-recinfo');
    b2 = !!(l && !l.hidden);
  } catch (e1) {}
  return b1 || b2;
}
function rkCctvRecFold() {
  var player = document.getElementById('cctv-player');
  if (!player || player.__rkRecFold) return false;
  var sched = document.getElementById('cctv-sched');
  var long = document.getElementById('cctv-long');
  if (!sched && !long) return false;
  player.__rkRecFold = 1;
  var first = sched || long;
  var wrap = document.createElement('div');
  wrap.className = 'rk-recfold';
  wrap.id = 'cctv-recbox';   /* v586 — 지도 바로 아래로 옮길 때 찾는 이름 */
  var mb = document.getElementById('cctv-mapbox');
  if (mb && mb.parentNode) mb.parentNode.insertBefore(wrap, mb.nextSibling);   /* v586 — 영상·지도 아래 */
  else first.parentNode.insertBefore(wrap, first);
  if (sched) wrap.appendChild(sched);
  if (long) wrap.appendChild(long);
  /* v588(#82341) — 표준 칩 하나로 접기/펼치기. 접힘 상태를 먼저 정하고 칩을 그린다 */
  if (!('rec' in rkTipFoldStore())) { try { rkCctvRecSet(true); } catch (eR0) {} }
  rkMakeFoldChip('예약 · 24시간 연속 녹화',
    function () { return player.classList.contains('rk-rec-off'); },
    function (off) { rkCctvRecSet(off); },
    wrap.parentNode, wrap.nextSibling, 'cctv-recbox-open');
  try { rkCctvStack(); } catch (eS) {}
  return true;
}
function rkCctvRecSet(off) {
  var player = document.getElementById('cctv-player');
  if (!player) return false;
  player.classList.toggle('rk-rec-off', !!off);
  var wrap = document.getElementById('cctv-recbox');
  if (wrap) wrap.classList.toggle('rk-rec-off', !!off);
  var st = rkTipFoldStore();
  if (off) st.rec = 1; else delete st.rec;
  rkTipFoldSave(st);
  return true;
}
function rkSubFoldStore() {
  try { var o = JSON.parse(localStorage.getItem(RK_SUBFOLD_LS) || '{}'); return (o && typeof o === 'object' && !(o instanceof Array)) ? o : {}; } catch (e) { return {}; }
}
function rkSubFoldSave(o) { try { localStorage.setItem(RK_SUBFOLD_LS, JSON.stringify(o || {})); } catch (e) {} }
function rkSubFoldSheetOf(card) {
  var e = card;
  while (e && e !== document.body) {
    if (e.id && /(?:-sheet|qimg)/.test(e.id) && e.classList && (e.classList.contains('reg-sheet') || e.classList.contains('qimg-sheet'))) return e;
    e = e.parentElement;
  }
  return null;
}
function rkSubFoldApply(sheet) {
  if (!sheet || !sheet.id) return false;
  var card = sheet.querySelector('.rg-card') || sheet;
  if (!card || card.__rkSubFold) return false;
  var sub = null, kids = card.children, i;
  for (i = 0; i < kids.length; i++) {
    if (kids[i].tagName === 'P' && /(^|\s)rg-sub(\s|$)/.test(String(kids[i].className || ''))) { sub = kids[i]; break; }
  }
  if (!sub) {
    var all = card.querySelectorAll('p.rg-sub');
    for (i = 0; i < all.length; i++) {
      if (!all[i].closest('table')) { sub = all[i]; break; }
    }
  }
  if (!sub || !sub.parentNode) return false;
  card.__rkSubFold = 1;
  var wrap = document.createElement('div');
  wrap.className = 'rk-subfold';
  sub.parentNode.insertBefore(wrap, sub);
  wrap.appendChild(sub);
  var st = rkSubFoldStore();
  if (st[sheet.id]) card.classList.add('rk-sub-off');
  else if (sheet.id === 'cctv-guide' || sheet.id === 'cctv-sheet') { try { rkSubFoldSet(sheet, true); } catch (eS0) {} }
  /* v588(#82341) — 모든 시트의 안내 문구도 같은 표준 칩으로 (상태를 먼저 정하고 칩을 그린다) */
  rkMakeFoldChip('안내',
    function () { return card.classList.contains('rk-sub-off'); },
    function (off) { rkSubFoldSet(sheet, off); },
    wrap.parentNode, wrap);
  return true;
}
function rkSubFoldSet(sheet, off) {
  if (!sheet) return false;
  var card = sheet.querySelector('.rg-card') || sheet;
  if (!card) return false;
  card.classList.toggle('rk-sub-off', !!off);
  var st = rkSubFoldStore();
  if (off) st[sheet.id] = 1; else delete st[sheet.id];
  rkSubFoldSave(st);
  var chip = card.querySelector('.rk-subfold-open');
  if (chip) chip.setAttribute('aria-expanded', off ? 'false' : 'true');
  return true;
}
function rkSubFoldAll() {
  var list = document.querySelectorAll('.reg-sheet, .qimg-sheet');
  for (var i = 0; i < list.length; i++) { try { rkSubFoldApply(list[i]); } catch (e) {} }
  return true;
}
try {
  var _rkShownOld = window.rkShown;
  if (typeof _rkShownOld === 'function') {
    window.rkShown = function (id) {
      var r = _rkShownOld.apply(this, arguments);
      if (r) { try { var sh = document.getElementById(id); if (sh) rkSubFoldApply(sh); } catch (e0) {} }
      return r;
    };
  }
} catch (eWrap) {}
try {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(function () { try { rkSubFoldAll(); } catch (e) {} }, 600); });
  else setTimeout(function () { try { rkSubFoldAll(); } catch (e) {} }, 600);
  /* 시트가 열릴 때마다(숨김 → 보임) 아직 버튼이 없으면 그때 단다 */
  try {
    var _sfObs = new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) {
        var t = ms[i].target;
        if (!t || t.hidden || !t.id) continue;
        if (t.classList && (t.classList.contains('reg-sheet') || t.classList.contains('qimg-sheet'))) {
          try { rkSubFoldApply(t); } catch (e1) {}
        }
      }
    });
    if (document.body) _sfObs.observe(document.body, { attributes: true, attributeFilter: ['hidden'], subtree: true });
    else document.addEventListener('DOMContentLoaded', function () { try { _sfObs.observe(document.body, { attributes: true, attributeFilter: ['hidden'], subtree: true }); } catch (e) {} });
  } catch (eObs2) {}
} catch (eBoot) {}
try { window.rkSubFoldAll = rkSubFoldAll; window.rkSubFoldApply = rkSubFoldApply; window.rkSubFoldSet = rkSubFoldSet; } catch (eW) {}
var RK_PROMO_DOMAIN = [
  ['정한 도메인', 'rekka24h.kr — 가비아(gabia.com) 계정 mokis6440'],
  ['지금 상태', '결제 완료 (2026-12-15 · 롯데 아멕스 9232 · 17,600원 VAT 포함)'],
  ['결제 증빙', '주문번호 REG20261215-150605238337D · 승인번호 65979035 (가비아 영수증 · 2026-12-15 15:36 승인)'],
  ['만기일', '2027.12.15 — 1년 등록(2026-12-15 ~ 2027-12-15). 만기 전에 직접 갱신'],
  ['소유자', '목인수 (가비아 계정 mokis6440 명의 · 사장님 명의로 보관)'],
  ['네임서버', '가비아(DNS 연결 대기) — 지금은 rekka24h.kr 로 앱이 열리지 않고 GitHub Pages 주소로 열린다'],
  ['2년차부터', '연 24,200원(부가세 포함) — 자동결제 없이 해마다 직접 결제'],
  ['비용', '첫해 17,600원 — 가비아 1년 이벤트가 적용된 금액(VAT 포함)'],
  ['연결할 곳', '24시 앱 https://mokis6440-hue.github.io/rekka-24h/ (GitHub Pages)'],
  ['연결 뒤 할 일', '네이버 서치어드바이저 · 구글 서치콘솔 · Play 스토어 딥링크(앱 링크) 인증'],
  ['내 명의 3종 자산', '① 도메인 가비아 mokis6440 · ② 구글 플레이 콘솔 · ③ GitHub/Cloudflare — 셋 다 사장님 명의로 직접 보관'],
  ['왜 명의가 중요', '외주 개발자를 써도 간판(도메인)과 코드 저장소를 사장님이 쥐고 있으면 앱을 빼앗기지 않습니다']
];
var RK_PROMO_WHY = [
  ['먼저 사는 사람이 임자', '도메인은 계약이 끝나면 남이 바로 채갈 수 있습니다. rekka24h.kr 을 먼저 잡아 두면 브랜드 주소가 사라지지 않고, 가비아 1년 17,600원 이벤트도 지금 적용됩니다.'],
  ['12/26 플레이 스토어 출시 전에 길을 다 깔아 둔다', '출시 뒤에 사면 인증부터 다시 해야 합니다. 미리 연결해 두면 네이버 서치어드바이저 · 구글 서치콘솔 · Play 스토어 딥링크 인증까지 끝내서 “렉카연대” 검색에 우리 앱이 바로 뜰 수 있습니다.'],
  ['주도권 100% — 명의 3종 자산은 사장님이 직접', '도메인(가비아 mokis6440) · 구글 플레이 콘솔 · GitHub/Cloudflare 를 사장님 명의로 가지면, 나중에 누가 개발을 맡아도 간판과 코드를 빼앗기지 않습니다.']
];
var RK_PROMO_PAYQ = [
  ['1단계 (지금)', '무료 · 저비용 음성으로 유저·기사 유입부터 — 레키 음성 상담·표준요금·CCTV·업체등록 전부 무료'],
  ['2단계', '트래픽이 모이면 통신판매업 신고 + PG 결제창(토스페이먼츠 · 카카오페이) 붙이기'],
  ['3단계', '‘레키 초고속 음성 VIP’ · ‘광고주 자동결제’ 오픈 — 광고비는 자동결제, VIP는 월 구독']
];
var RK_PROMO_COST = [
  ['구글 플레이 콘솔 개발자 등록', '$25 (1회, 약 3만 5천원)', '2026-12-08 · 카드', '결제 완료 — 비공개 테스트 3일째'],
  ['OpenAI API 선불 충전 (레키 AI·음성)', '$30 (약 4만 2천원)', '2026-12-09 · 카드 수동충전', '결제 완료 — 자동결제 없음'],
  ['솔라피 문자 발송 테스트', '45원 차감', '2026-12-15 · 무료 포인트 300원 중', '무료 포인트 사용 — 잔여 255원'],
  ['가비아 도메인 rekka24h.kr (1년)', '17,600원 (VAT 포함)', '2026-12-15 · 롯데 아멕스 9232', '결제 완료 (2026-12-15 · 롯데카드 9232)'],
  /* v611b(#96715) — Cloudflare Workers Paid 결제 완료(월 $5 정기결제) */
  ['Cloudflare Workers Paid (월간 서버·KV 한도 해제)', '$5 / 월 (약 7,200원) · 정기결제 · 다음 결제일 2027-01-15', '2026-12-15 · 카카오뱅크 mastercard 5320', '결제 완료 (Purchase complete)'],
  ['GitHub Pages (웹·홈화면 앱 호스팅)', '0원', '무료 플랜 운영 중', '무료 — 계속 0원'],
  ['입금(매출) 반영', '0원 — 앱에서는 아직 돈을 받지 않습니다', '—', '회원결재(렉카연대 장부)는 별도 장부에서 관리']
];
var RK_PROMO_COST_WHY = [
  ['① OpenAI 충전금이 떨어질 때', '방문객 AI 상담·사진 판독이 늘면 선불 충전금이 빨리 준다 — 자동결제 없이 필요할 때 직접 충전'],
  ['② Cloudflare 유료 플랜 — 매달 자동 결제', '서버·KV 한도를 풀어 두는 Workers Paid 월 $5(약 7,200원). 2026-12-15 결제 완료, 다음 결제일 2027-01-15, 카카오뱅크 mastercard 5320'],
  ['③ 문자를 실제로 보낼 때', '콜백·안내 문자는 건당 요금 — 보낸 만큼만 충전(무료 포인트 소진 후)'],
  ['④ 실시간 영상·결제창을 붙일 때', '실시간 영상처리·전용 서버(월 5만원~)와 PG 결제 수수료(건당 2~3%)가 붙는다']
];
var RK_PROMO_GROUPS = [
  ['무료 언론 Top 5', '보도자료 무료 · 기사화되면 포털 뉴스 검색에 남는다'],
  ['언론 창구 (무료)', '보도자료·기사제보 접수처'],
  ['앱 설치 경로 (무료)', '정식 출시 뒤 바로 등록'],
  ['업계·플랫폼 제휴 (무료)', '단체 공지 · 데이터 제휴'],
  ['비용·조건 확인 필요', '유료 2곳 · 미확인 1곳 — 권하지 않음'],
  ['정부 지원사업 (무료)', '공고 감시 · 비용 0원']
];
var RK_PROMO = [
  { n: 1, g: 0, top: 1, name: '물류신문', kind: '물류·화물 전문 언론', cost: 'free', st: '정식 출시 뒤 발송 대기 — 초안 완성',
    point: '화물차 기사·물류사가 직접 읽는 매체 — 표준요금·관제·도로 CCTV',
    links: [['mail', 'news@klnews.co.kr'], ['tel', '02-749-5445'], ['url', 'https://www.klnews.co.kr/com/jb.html', '기사제보 폼']] },
  { n: 2, g: 0, top: 1, name: '상용차신문', kind: '트럭·특장차 전문 언론', cost: 'free', st: '정식 출시 뒤 발송 대기 — 초안 완성',
    point: '특장차 독자 — 차종·적재물 사진 판독이 바로 소재',
    links: [['mail', 'news@cvinfo.com'], ['tel', '02-462-1930'], ['url', 'https://www.cvinfo.com/com/jb.html', '기사제보 폼']] },
  { n: 3, g: 0, top: 1, name: '벤처스퀘어', kind: '스타트업 전문 미디어', cost: 'free', st: '정식 출시 뒤 발송 대기 — 초안 완성',
    point: '비개발 소상공인이 만든 AI 앱 서사 · 보도자료 무상 게재 원칙',
    links: [['mail', 'editor@venturesquare.net'], ['tel', '1877-6503'], ['url', 'https://www.venturesquare.net/got-a-tip/', '보도자료 접수']] },
  { n: 4, g: 0, top: 1, name: '플래텀', kind: '스타트업 전문 미디어', cost: 'free', st: '정식 출시 뒤 발송 대기 — 초안 완성',
    point: '스타트업 동향 코너 · 서비스 출시 소식',
    links: [['mail', 'editor@platum.kr'], ['tel', '070-4060-1117'], ['url', 'https://platum.kr/press_release', '접수 안내']] },
  { n: 5, g: 0, top: 1, name: '테크M', kind: 'IT·테크 전문 미디어', cost: 'free', st: '정식 출시 뒤 발송 대기 — 초안 완성',
    point: '음성·비전·CCTV를 한 웹앱에 얹은 구조 설명이 통하는 곳',
    links: [['mail', 'press@techm.kr'], ['tel', '070-4513-1460'], ['url', 'https://www.techm.kr/com/jb.html', '기사제보']] },
  { n: 6, g: 1, name: '아웃스탠딩', kind: 'IT·스타트업 미디어', cost: 'free', st: '발송 대기',
    point: '창업자 서사 · 보도자료 게재 상품은 한시 1만 원',
    links: [['mail', 'press@outstanding.kr'], ['tel', '1600-2895'], ['url', 'https://outstanding.kr/press', '보도자료']] },
  { n: 7, g: 1, name: '지디넷코리아', kind: '종합 IT 언론', cost: 'free', st: '발송 대기',
    point: '모빌리티·AI 기술 기사',
    links: [['tel', '02-330-0100'], ['mail', 'ccbbjj@zdnet.co.kr'], ['note', '디지털플랫폼부']] },
  { n: 8, g: 1, name: '전자신문 기업성장지원센터', kind: '중소기업 보도자료 창구', cost: 'free', st: '발송 대기',
    point: '소상공인 AI 활용 사례',
    links: [['mail', 'etnewsceo@etnewsceo.co.kr'], ['tel', '02-6969-8951']] },
  { n: 9, g: 1, name: '아이뉴스24', kind: '종합 IT 언론', cost: 'free', st: '발송 대기',
    point: '앱·서비스 소개',
    links: [['mail', 'contents@inews24.com'], ['tel', '02-3347-114']] },
  { n: 10, g: 1, name: '바이라인네트워크', kind: 'IT 전문 미디어', cost: 'free', st: '발송 대기',
    point: '기술·개발 관점',
    links: [['mail', 'byline@byline.network'], ['tel', '02-761-1928']] },
  { n: 11, g: 1, name: '오토타임즈', kind: '자동차 전문지', cost: 'free', st: '발송 대기',
    point: '렉카·구난·화물차 산업 뉴스',
    links: [['mail', 'autotimes@autotimes.co.kr'], ['tel', '02-3143-6511']] },
  { n: 12, g: 1, name: '한국건설교통신문', kind: '건설·교통·물류 인터넷신문', cost: 'free', st: '발송 대기',
    point: '교통·물류면',
    links: [['mail', 'lch9876@hanmail.net'], ['tel', '02-518-0180']] },
  { n: 13, g: 1, name: '국토교통신문', kind: '국토·교통 전문 인터넷신문', cost: 'free', st: '발송 대기',
    point: '국토부 표준요금·구난 제도',
    links: [['url', 'https://www.itbs1.co.kr/com/jb.html', '기사제보 폼'], ['tel', '02-863-1358']] },
  { n: 14, g: 2, name: '디스콰이엇', kind: '메이커·제품 커뮤니티', cost: 'free', st: '출시 뒤 제품 등록 대기',
    point: '본인이 만든 제품만 등록 → 검토 → 승인 · 업보트·댓글로 노출',
    links: [['url', 'https://disquiet.io/products', '제품 등록']] },
  { n: 15, g: 2, name: '원스토어', kind: '국내 앱 마켓 (ONEconsole)', cost: 'free', st: '출시 뒤 등록 대기',
    point: '등록비 0원 · 등록하면 네이버 검색에도 반영',
    links: [['url', 'https://onestore-dev.gitbook.io/dev/docs/apps/register-app', '등록 안내']] },
  { n: 16, g: 2, name: '갤럭시 스토어', kind: '삼성 앱 마켓 (Seller Portal)', cost: 'free', st: '출시 뒤 등록 대기',
    point: '가입비·연회비 0원 · 판매 시 20% 배분(구독 15%)',
    links: [['url', 'https://seller.samsungapps.com', 'Seller Portal'], ['url', 'https://developer.samsung.com/galaxy-store/faq.html', 'FAQ']] },
  { n: 17, g: 2, name: '당근 비즈프로필', kind: '동네 생활 플랫폼', cost: 'free', st: '비장소형으로 개설 대기',
    point: '비장소형으로 전국 출장 서비스 등록 · 소식·쿠폰·채팅 무료',
    links: [['url', 'https://business.daangn.com/business-profile/about', '안내']] },
  { n: 18, g: 3, name: '티맵모빌리티', kind: '내비·모빌리티 플랫폼', cost: 'free', st: '제휴 제안서 발송 대기',
    point: '교통·CCTV·위치 데이터 제휴 — 계약 조건은 별도',
    links: [['mail', 'apidata.biz@sk.com'], ['url', 'https://tmapapi.tmapmobility.com/partnership.html', '제휴문의']] },
  { n: 19, g: 3, name: '화물연합회', kind: '전국개인중대형화물자동차운송사업연합회', cost: 'free', st: '회원 안내 요청 대기',
    point: '16개 시·도협회 · 8만여 사업자 — 단체 공지로 무료 입점 안내',
    links: [['mail', 'pta0214@hanmail.net'], ['tel', '02-587-0214']] },
  { n: 20, g: 3, name: '한국구난협회', kind: '구난·렉카 업계 단체', cost: 'free', st: '협회 소식·회원사 홍보 요청 대기',
    point: '사장님이 이사로 계신 단체 — 접근이 가장 자연스러움',
    links: [['tel', '1577-9546'], ['tel', '010-2046-9546']] },
  { n: 21, g: 4, name: '앱스토리', kind: '앱 소개 미디어', cost: 'unknown', st: '후순위 — 비용 미확인',
    point: '기사·콘텐츠 제작이 유상인지 공개된 안내가 없음 (제안서 PDF 필요)',
    links: [['mail', 'help@appstory.co.kr'], ['url', 'https://ssl.appstory.co.kr/System/html/popwin/proposal_guide.php', '제휴 문의']] },
  { n: 22, g: 4, name: '뉴스와이어', kind: '보도자료 배포 대행', cost: 'paid', st: '권하지 않음 — 유료',
    point: '베이직 7만 7천 원(부가세 포함) · 스타트업 무료 쿠폰은 법인 조건이라 개인사업자 부적격',
    links: [['url', 'https://www.newswire.co.kr', '요금 안내']] },
  { n: 23, g: 4, name: '보배드림', kind: '자동차 커뮤니티·중고차', cost: 'paid', st: '비권장 — 유료',
    point: '협력업체 광고 월 500만 원 이상 권고 · 게시판 상업글은 삭제·이용제한',
    links: [['mail', 'ad@bobaedream.co.kr'], ['tel', '070-4272-0114']] },
  { n: 24, g: 5, name: '소상공인 지원사업', kind: '정부 무료 지원 (판판대로)', cost: 'free', st: '다음 공고 감시 중',
    point: '포털 광고·콘텐츠 제작 지원 · 6차 콘텐츠 제작 12/23 마감',
    links: [['url', 'https://www.bizinfo.go.kr', '공고 보기'], ['tel', '1899-0309']] },
  { n: 25, g: 5, name: '카카오 톡톡박사·카카오맵·PlayMCP', kind: '플랫폼 입점', cost: 'free', st: '별도 조사 완료',
    point: '카카오 채널·지도·MCP 입점 — 기존 조사에 정리됨',
    links: [['note', 'work/toktok-baksa-guide.md 참조']] }
];
var RK_PROMO_COST_TX = { free: '무료', paid: '유료', unknown: '미확인' };
function admPromoEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function admPromoLinkHtml(l) {
  var kind = l[0], val = l[1];
  if (kind === 'mail') return '<a href="mailto:' + admPromoEsc(val) + '"><svg class="rk-ico" width="10" height="10" aria-hidden="true" focusable="false"><use href="#i-mail"/></svg>' + admPromoEsc(val) + '</a>';
  if (kind === 'tel') return '<a href="tel:' + admPromoEsc(String(val).replace(/[^0-9]/g, '')) + '"><svg class="rk-ico" width="10" height="10" aria-hidden="true" focusable="false"><use href="#i-phone"/></svg>' + admPromoEsc(val) + '</a>';
  if (kind === 'url') return '<a href="' + admPromoEsc(val) + '" target="_blank" rel="noopener"><svg class="rk-ico" width="10" height="10" aria-hidden="true" focusable="false"><use href="#i-link"/></svg>' + admPromoEsc(l[2] || '사이트') + '</a>';
  return '<span class="note">' + admPromoEsc(val) + '</span>';
}
function admPromoCardHtml(it) {
  var cost = it.cost || 'free';
  var h = '<div class="admp-c' + (it.top ? ' top' : '') + (cost === 'paid' ? ' paid' : '') + (cost === 'unknown' ? ' unknown' : '') + '">'
    + '<div class="admp-h"><span class="admp-n">' + (it.n < 10 ? '0' + it.n : it.n) + '</span>'
    + '<b>' + admPromoEsc(it.name) + '</b>'
    + '<span class="admp-bd ' + cost + '">' + RK_PROMO_COST_TX[cost] + '</span></div>'
    + '<p class="admp-s"><b>' + admPromoEsc(it.kind) + '</b> — ' + admPromoEsc(it.point) + '</p>'
    + '<div class="admp-l">';
  for (var i = 0; i < (it.links || []).length; i++) h += admPromoLinkHtml(it.links[i]);
  h += '</div><p class="admp-st' + (/조사 완료/.test(it.st) ? ' done' : '') + '">' + admPromoEsc(it.st) + '</p></div>';
  return h;
}
function admPromoListHtml(q) {
  var s = String(q || '').trim().toLowerCase();
  var h = '', shown = 0;
  for (var g = 0; g < RK_PROMO_GROUPS.length; g++) {
    var rows = [];
    for (var i = 0; i < RK_PROMO.length; i++) {
      var it = RK_PROMO[i];
      if (it.g !== g) continue;
      if (s && (it.name + ' ' + it.kind + ' ' + it.point + ' ' + it.st + ' ' + RK_PROMO_COST_TX[it.cost || 'free']).toLowerCase().indexOf(s) < 0) continue;
      rows.push(it);
    }
    if (!rows.length) continue;
    shown += rows.length;
    h += '<div class="admp-g">' + admPromoEsc(RK_PROMO_GROUPS[g][0]) + '<em>' + rows.length + '곳 · ' + admPromoEsc(RK_PROMO_GROUPS[g][1]) + '</em></div>';
    for (var j = 0; j < rows.length; j++) h += admPromoCardHtml(rows[j]);
  }
  if (!shown) h = '<div style="padding:16px;text-align:center;color:#64748b;font-weight:800;font-size:12px;">찾는 곳이 없습니다. 다른 낱말로 넣어 보세요. (예: 물류, 무료, 도메인)</div>';
  return h;
}
function admPromoFilter(q) {
  var box = custE('admp-list');
  if (box) box.innerHTML = admPromoListHtml(q);
}
function admPromoCostCardHtml() {
  var h = '<div class="admp-card"><h4><svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-money"/></svg> 앱 비용·입금 — 지금까지 쓴 돈과 앞으로 더 나갈 때</h4>';
  h += '<div class="admp-costh"><span>항목</span><span>금액</span><span>날짜·결제수단</span><span>상태</span></div>';
  for (var i = 0; i < RK_PROMO_COST.length; i++) {
    var c = RK_PROMO_COST[i];
    var done = /결제 완료|사용/.test(c[3]);
    var wait = /진행/.test(c[3]);
    h += '<div class="admp-costr">'
      + '<span class="nm">' + admPromoEsc(c[0]) + '</span>'
      + '<span class="am">' + admPromoEsc(c[1]) + '</span>'
      + '<span class="dt">' + admPromoEsc(c[2]) + '</span>'
      + '<span class="st ' + (done ? 'ok' : (wait ? 'wait' : 'zero')) + '">' + admPromoEsc(c[3]) + '</span>'
      + '</div>';
  }
  h += '<div class="admp-sum"><span class="free">실제 나간 돈 약 10만 2천원 ($60 + 17,600원)</span>'
    + '<span class="paid">서버 Cloudflare 월 $5 정기</span><span>웹 호스팅 GitHub Pages 0원</span></div>';
  h += '<p class="admp-why-t">앞으로 비용이 더 들어가는 이유</p><ul class="admp-why">';
  for (var j = 0; j < RK_PROMO_COST_WHY.length; j++) {
    h += '<li><b>' + admPromoEsc(RK_PROMO_COST_WHY[j][0]) + '</b>' + admPromoEsc(RK_PROMO_COST_WHY[j][1]) + '</li>';
  }
  h += '</ul><p class="admp-note" style="margin-top:6px;">입금은 지금 <b>0원</b>입니다 — 앱은 무료로 열어 두고, 회원결재(렉카연대 장부)는 별도 장부에서 따로 관리합니다. 결제·충전은 모두 <b>사장님이 직접</b> 합니다. OpenAI는 <b>수동 충전</b>(자동결제 없음), Cloudflare Workers Paid만 <b>월 정기결제</b>(다음 결제일 2027-01-15 · 카카오뱅크 mastercard 5320)입니다.</p></div>';
  return h;
}
function admPromoWhyCardHtml() {
  var h = '<div class="admp-card"><h4><svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-globe"/></svg> 왜 도메인 결제부터 먼저 하나</h4><ul class="admp-why">';
  for (var i = 0; i < RK_PROMO_WHY.length; i++) {
    h += '<li><b>' + admPromoEsc(RK_PROMO_WHY[i][0]) + '</b>' + admPromoEsc(RK_PROMO_WHY[i][1]) + '</li>';
  }
  h += '</ul></div>';
  h += '<div class="admp-card"><h4><svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-chart"/></svg> 수익화 결제창 대기열</h4><ul class="admp-why">';
  for (var j = 0; j < RK_PROMO_PAYQ.length; j++) {
    h += '<li><b>' + admPromoEsc(RK_PROMO_PAYQ[j][0]) + '</b>' + admPromoEsc(RK_PROMO_PAYQ[j][1]) + '</li>';
  }
  h += '</ul></div>';
  return h;
}
function admPromoRender(list) {
  if (!list) return;
  var free = 0, paid = 0, unk = 0;
  for (var i = 0; i < RK_PROMO.length; i++) {
    var c = RK_PROMO[i].cost || 'free';
    if (c === 'paid') paid++; else if (c === 'unknown') unk++; else free++;
  }
  var h = '<div class="admp-wrap"><div class="admp-top">'
    + '<h4><svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-globe"/></svg> 도메인 — rekka24h.kr · 내 명의 3종 자산</h4>';
  for (var d = 0; d < RK_PROMO_DOMAIN.length; d++) {
    var key = RK_PROMO_DOMAIN[d][0];
    h += '<p class="admp-kv' + (key === '내 명의 3종 자산' || key === '왜 명의가 중요' ? ' mine' : '') + '"><b>' + admPromoEsc(key) + '</b><span>'
      + admPromoEsc(RK_PROMO_DOMAIN[d][1]).replace(/(https:\/\/[^\s]+)/g, '<span style="word-break:break-all;color:#1d4ed8;">$1</span>')
      + '</span></p>';
  }
  h += '<div class="admp-sum"><span class="free">첫해 17,600원(VAT 포함)</span>'
    + '<span>2년차 연 24,200원</span><span>서버·DB 0원</span><span class="paid">도메인 결제 완료 · 2026-12-15</span></div>'
    + '</div>'
    + admPromoWhyCardHtml()
    + admPromoCostCardHtml()
    + '<div class="admp-note"><b>발송 전 확인</b> — 앱은 지금 구글플레이 <b>비공개 테스트 3일째</b>입니다(14일을 넘기면 프로덕션 신청, 12월 26일경). 그래서 보도자료에는 “출시” 대신 <b>“웹앱으로 무료 공개, 구글플레이 테스트 진행 중”</b>으로 씁니다. 보도자료 발송·마켓·제휴사 등록은 <b>사장님이 “보내” 하실 때</b> 합니다(2026-12-15 기준 발송 0건). 기사용 사진은 로고 1장 + 앱 화면 캡처 1~2장을 첨부합니다.</div>'
    + '<div style="display:flex;gap:6px;margin-top:2px;">'
    + '<input id="admp-q" class="tip-inp" type="search" placeholder="업체·비용 찾기 (예: 물류, 무료, 유료, 제휴)" autocomplete="off" oninput="admPromoFilter(this.value)" style="flex:1 1 auto;font-size:12px;">'
    + '<button type="button" onclick="(function(){var q=custE(\'admp-q\');if(q){q.value=\'\';}admPromoFilter(\'\');})()" style="flex:0 0 auto;padding:0 11px;border:1px solid #cbd5e1;border-radius:10px;background:#f8fafc;color:#475569;font-family:inherit;font-size:11.5px;font-weight:800;cursor:pointer;">전체</button>'
    + '</div>'
    + '<div id="admp-list" style="display:flex;flex-direction:column;gap:6px;">' + admPromoListHtml('') + '</div>'
    + '<p class="admp-note" style="background-image:linear-gradient(#f8fafc,#f1f5f9);border-color:#e2e8f0;color:#475569;">원본 조사·보도자료 초안 5편: <b>work/app-promo-outreach-2026-12-15.md</b> — 주소·전화는 2026-12-15 공개 페이지에서 확인한 값입니다. 보내기 전에 매체 페이지에서 한 번 더 확인하세요.</p>'
    + '</div>';
  list.innerHTML = h;
}
window.admPromoRender = admPromoRender;
window.admPromoFilter = admPromoFilter;
function admLoad() {
  var k = admKey(), list = custE('adm-list');
  if (!k || !list) return;
  var tabNow = admState.tab;
  /* v688 — 관리자 잠금이 풀렸을 때만 [이전 제작 보관함] 탭 단추를 DOM 에 만든다 */
  try { if (window.rkArcTabSync) window.rkArcTabSync(); } catch (eArcT) {}
  /* v688 — 19번째 칸 [이전 제작 영상·이미지 보관함] : 구버전 미디어를 모아 미리보기·숨김/삭제 표시 */
  if (tabNow === 'arc') {
    try { dspEmbedHost(false); } catch (eArc0) {}
    try { window.rkArcRender(list); } catch (eArc1) {
      list.innerHTML = '<div style="padding:16px;text-align:center;color:#be123c;font-weight:800;">이전 제작 보관함을 열지 못했습니다.</div>';
    }
    return;
  }
  /* v595 — 관리자 라이드·쿠팡 청구·견적서 (단독 작성·저장·PNG·수정) */
  if (tabNow === 'inv') {
    try { dspEmbedHost(false); } catch (eInv0) {}
    try { admInvRender(list); } catch (eInv1) {
      list.innerHTML = '<div style="padding:16px;text-align:center;color:#be123c;font-weight:800;">청구·견적서 화면을 열지 못했습니다.</div>';
    }
    /* v596(#87466) — 서버에 올라간 최신 건을 당겨 병합하고, 새 건·바뀐 건이 있으면 다시 그린다
       (admLoad 는 모듈 밖 함수라 안쪽 invPull 을 직접 못 본다 — window.rkInvPull 로 부른다) */
    try {
      window.rkInvPull(function (ok, added, upd) {
        if (!ok || !(added || upd)) return;
        if (admState.tab !== 'inv') return;
        try { admInvRender(list); } catch (eInv2) {}
        try { setToast('서버 동기화 — 새 건 ' + added + ' · 갱신 ' + upd); } catch (eInv3) {}
      });
    } catch (eInv4) {}
    return;
  }
  /* v599(#88040) — 15번째 칸 [청구·견적] : 주차별 청구표 · 회원결재 · 서류함 */
  if (tabNow === 'bill') {
    try { dspEmbedHost(false); } catch (eBill0) {}
    try { admInvRender(list); } catch (eBill1) {
      list.innerHTML = '<div style="padding:16px;text-align:center;color:#be123c;font-weight:800;">청구표 화면을 열지 못했습니다.</div>';
    }
    try {
      window.rkInvPull(function (ok, added, upd) {
        if (!ok || !(added || upd)) return;
        if (admState.tab !== 'bill') return;
        try { admInvRender(list); } catch (eBill2) {}
      });
    } catch (eBill3) {}
    return;
  }
  if (tabNow === 'erp') { try { dspEmbedHost(false); } catch (eErp0) {} admErpRender(list); return; }
  /* v605 — 16번째 칸 [홍보·도메인] : 업체 25곳 · 도메인 현황판 (사장님 지시 "관리자 페이지에 등록해놔") */
  if (tabNow === 'promo') { try { dspEmbedHost(false); } catch (ePromo0) {} try { admPromoRender(list); } catch (ePromo1) { list.innerHTML = '<div style="padding:16px;text-align:center;color:#be123c;font-weight:800;">홍보·도메인 현황판을 열지 못했습니다.</div>'; } return; }
  /* v611 — 17번째 칸 [영상·속보] : 영상 순환 보드(활성·순서·교체) + 실시간 사고제보 1순위 속보 내리기 */
  if (tabNow === 'vid') { try { dspEmbedHost(false); } catch (eVid0) {} try { window.rkVidBoardRender(list); } catch (eVid1) { list.innerHTML = '<div style="padding:16px;text-align:center;color:#be123c;font-weight:800;">영상·속보 보드를 열지 못했습니다.</div>'; } return; }
  /* v611(#96508) — 18번째 칸 [IT 용어사전] : ERP·API·웹훅 등 연동 용어를 비유·실제 예시로 */
  if (tabNow === 'itdic') { try { dspEmbedHost(false); } catch (eDic0) {} try { window.rkItDicRender(list); } catch (eDic1) { list.innerHTML = '<div style="padding:16px;text-align:center;color:#be123c;font-weight:800;">IT 용어사전을 열지 못했습니다.</div>'; } return; }
  if (tabNow === 'obs') { try { admObsStart(list); } catch (eObs0) { list.innerHTML = '<div style="padding:16px;text-align:center;color:#be123c;font-weight:800;">전국 관제를 열지 못했습니다.</div>'; } return; }
  if (tabNow === 'settle') { try { dspEmbedHost(false); } catch (eSt0) {} admSettleRender(list); return; }
  if (tabNow === 'mng') { try { dspEmbedHost(false); } catch (eMng0) {} admMngRender(list); return; }
  if (tabNow === 'pact') { try { dspEmbedHost(false); } catch (ePact0) {} admPactRender(list); return; }
  if (tabNow === 'sys') { try { dspEmbedHost(false); } catch (eSys0) {} admSysRender(list); return; }
  if (tabNow === 'ads') { try { dspEmbedHost(false); } catch (eAds0) {} admAdsRender(list); try { rkAckFetch(function () { rkAckPaintAll(); }); } catch (eAckA) {} return; }   /* v539 —  광고 관리 · v609 확인 수 */
  if (tabNow === 'vip') { try { dspEmbedHost(false); } catch (eVip0) {} try { rkVipAdminRender(list); rkVipTick(); } catch (eVip1) { list.innerHTML = '<div style="padding:16px;text-align:center;color:#be123c;font-weight:800;">정회원 관제를 열지 못했습니다.</div>'; } return; }   /* v582 — 정회원 우선 지령 */
  if (tabNow === 'agt') { try { dspEmbedHost(false); } catch (eAg0) {} try { admAgtRender(list); } catch (eAg1) { list.innerHTML = '<div style="padding:16px;text-align:center;color:#be123c;font-weight:800;">약정서 화면을 열지 못했습니다.</div>'; } return; }   /* v583 — 업무 제휴·정산 약정서 */
  if (tabNow === 'ntc') { try { dspEmbedHost(false); } catch (eNt0) {} try { admNtcRender(list); rkNtcFetch(function () { admNtcListInto(); }); rkAckFetch(function () { admNtcListInto(); }); } catch (eNt1) { list.innerHTML = '<div style="padding:16px;text-align:center;color:#be123c;font-weight:800;">공지 화면을 열지 못했습니다.</div>'; } return; }   /* v583 — 공지사항 · v609 확인 수 */
  try { if (typeof dspEmbedHost === 'function') dspEmbedHost(false); } catch (eOut) {}
  list.innerHTML = '<div style="padding:16px;text-align:center;color:#64748b;font-weight:800;">불러오는 중…</div>';
  var ep = admState.tab === 'prt' ? '/api/partner/list'
         : (admState.tab === 'dsp' ? '/api/dispatch/list?kind=dispatch&limit=50' : '/api/tip/list');
  var sep = ep.indexOf('?') >= 0 ? '&' : '?';
  fetch('https://rekka-fleet.mokis6440.workers.dev' + ep + sep + 'key=' + encodeURIComponent(k), { cache: 'no-store' })
    .then(function (r) {
      /* v520 — 저장해 둔 옛 관리자 키가 만료·변경됐으면(401) 바로 잠금 화면으로 되돌린다 */
      if (r.status === 401 || r.status === 403) { admExpire(); return null; }
      return r.json();
    })
    .then(function (d) {
      if (!d) return;
      if (admState.tab !== tabNow) return;   /* v520 — 탭을 바꾼 뒤 늦게 온 옛 목록이 덮어쓰지 않게 */
      var items = (d && d.items) ? d.items : [];
      /* v526 —  명부 탭이 같은 목록을 다시 받지 않도록 여기서 한 번 담아 둔다(KV 절약) */
      if (tabNow === 'prt') { try { admMng.items = items.map(admMngNorm); admMng.at = Date.now(); admMng.err = ''; } catch (eMngCache) {} }
      var prtTop = (admState.tab === 'prt') ? admPrtShortcutHtml() : '';
      if (!items.length) {
        list.innerHTML = prtTop + '<div style="padding:18px;text-align:center;color:#94a3b8;font-weight:800;">아직 접수된 내역이 없습니다.</div>';
        return;
      }
      var html = prtTop;
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (admState.tab === 'tip') {
          var m = (it.matched && it.matched[0]) ? it.matched[0] : null;
          html += '<div style="padding:11px 12px;border:1.5px solid #fecdd3;border-radius:12px;background:#fff;">'
            + '<div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:900;color:#be123c;"><span> ' + admEsc((it.tags || []).join(', ') || '사고 제보') + ' (' + (it.stage || 1) + '단계)</span><span>' + admEsc(it.at) + '</span></div>'
            + '<div style="margin-top:4px;font-size:13px;font-weight:900;color:#0f172a;"> ' + admEsc(it.loc || '위치 미입력') + '</div>'
            + (it.memo ? '<div style="margin-top:3px;font-size:12px;color:#334155;">' + admEsc(it.memo) + '</div>' : '')
            + (m ? '<div style="margin-top:4px;font-size:12px;font-weight:800;color:#0369a1;">매칭: ' + admEsc(m.name) + ' (' + admEsc(m.tel) + ')</div>' : '')
            + (it.reporter_tel ? '<div style="margin-top:5px;"><a href="tel:' + admEsc(it.reporter_tel).replace(/[^0-9]/g, '') + '" style="display:inline-block;padding:5px 10px;border-radius:8px;background:#be123c;color:#fff;font-size:11.5px;font-weight:900;text-decoration:none;"> 제보자 ' + admEsc(it.reporter_tel) + '</a></div>' : '')
            + '</div>';
        } else if (admState.tab === 'prt') {
          html += '<div style="padding:11px 12px;border:1.5px solid #cbd5e1;border-radius:12px;background:#fff;">'
            + '<div style="display:flex;justify-content:space-between;font-size:13px;font-weight:900;color:#0f172a;"><span> ' + admEsc(it.name || '업체명 없음') + '</span><span style="font-size:11px;color:#64748b;">' + admEsc(it.truck) + '</span></div>'
            + '<div style="margin-top:3px;font-size:12px;color:#334155;">지역: ' + admEsc(it.area || it.addr || '-') + (it.tons ? ' · ' + admEsc(it.tons) : '') + '</div>'
            + (it.email ? '<div style="margin-top:2px;font-size:11.5px;color:#64748b;">이메일: ' + admEsc(it.email) + '</div>' : '')
            + (it.tel ? '<div style="margin-top:5px;"><a href="tel:' + admEsc(it.tel).replace(/[^0-9]/g, '') + '" style="display:inline-block;padding:5px 10px;border-radius:8px;background:#0f172a;color:#fff;font-size:11.5px;font-weight:900;text-decoration:none;"> ' + admEsc(it.tel) + '</a></div>' : '')
            + '</div>';
        } else {
          html += '<div style="padding:11px 12px;border:1.5px solid #bfdbfe;border-radius:12px;background:#fff;">'
            + '<div style="display:flex;justify-content:space-between;font-size:12px;font-weight:900;color:#1d4ed8;"><span> ' + admEsc(it.company || it.code || '') + ' · ' + admEsc(it.vehicle_no || it.no || '') + '</span><span>' + admEsc(it.at || it.saved_at || '') + '</span></div>'
            + '<div style="margin-top:3px;font-size:12.5px;color:#0f172a;">' + admEsc(it.loc || it.place || it.location || '') + ' ' + admEsc(it.memo || it.symptom || '') + '</div>'
            /* v523 — 이 기사님이 올린 현장 사진 · 이 건 정산 바로 열기 */
            + admPhotoBox(it.company_code || it.code, it.vehicle_no || it.no, it.photos, 'adm-dsp-ph-' + i)
            + '<div style="display:flex;gap:5px;margin-top:6px;">'
            + '<button type="button" onclick="admPhotoFetch(\'' + admEsc(String(it.company_code || it.code || '').replace(/[^A-Za-z0-9_-]/g, '')) + '\',\'' + admEsc(String(it.vehicle_no || it.no || '').replace(/[^0-9A-Za-z가-힣]/g, '')) + '\',\'adm-dsp-ph-' + i + '\')" style="flex:1 1 0;padding:8px 4px;border:1.2px solid #93c5fd;border-radius:9px;background:#eff6ff;color:#1d4ed8;font-family:inherit;font-size:11px;font-weight:900;cursor:pointer;"> 사진 새로고침</button>'
            + '<button type="button" onclick="admTab(\'settle\')" style="flex:1 1 0;padding:8px 4px;border:none;border-radius:9px;background-image:linear-gradient(#f59e0b,#b45309);color:#fff;font-family:inherit;font-size:11px;font-weight:900;cursor:pointer;"> 정산 열기</button>'
            + '</div>'
            + '</div>';
        }
      }
      list.innerHTML = html;
    })['catch'](function () {
      if (admState.tab !== tabNow) return;
      list.innerHTML = '<div style="padding:16px;text-align:center;color:#be123c;font-weight:800;">불러오기에 실패했습니다.</div>';
    });
}
var admMng = { items: [], at: 0, busy: 0, err: '', el: null, st: { cat: '', sub: '', reg: '', q: '', ins: '' } };
var ADM_MNG_REGIONS = ['서울', '경기', '인천', '강원', '충북', '충남', '대전', '세종', '전북', '전남', '광주', '경북', '경남', '대구', '울산', '부산', '제주'];
var ADM_MNG_REG_RULES = [
  ['서울', /서울/], ['부산', /부산/], ['대구', /대구/], ['인천', /인천/], ['울산', /울산/], ['세종', /세종/],
  ['경기', /경기|수원|성남|고양|용인|부천|안산|안양|남양주|화성|평택|의정부|시흥|파주|김포|광명|군포|하남|오산|이천|안성|구리|포천|양주|동두천|과천|여주|연천|가평|양평|광주시/],
  ['강원', /강원|춘천|원주|강릉|속초|삼척|동해|태백|홍천|횡성|영월|평창|정선|철원|화천|양구|인제|양양/],
  ['충북', /충북|충청북도|청주|충주|제천|보은|옥천|영동|증평|진천|괴산|음성|단양/],
  ['충남', /충남|충청남도|천안|공주|보령|아산|서산|논산|계룡|당진|금산|부여|서천|청양|홍성|예산|태안/],
  ['대전', /대전/],
  ['전북', /전북|전라북도|전주|군산|익산|정읍|남원|김제|완주|진안|무주|장수|임실|순창|고창|부안/],
  ['전남', /전남|전라남도|목포|여수|순천|나주|광양|담양|곡성|구례|고흥|보성|화순|장흥|강진|해남|영암|무안|함평|영광|장성|완도|진도|신안/],
  ['광주', /광주/],
  ['경북', /경북|경상북도|포항|경주|김천|안동|구미|영주|영천|상주|문경|경산|군위|의성|청송|영양|영덕|청도|고령|성주|칠곡|예천|봉화|울진|울릉/],
  ['경남', /경남|경상남도|창원|진주|통영|사천|김해|밀양|거제|양산|의령|함안|창녕|남해|하동|산청|함양|거창|합천/],
  ['제주', /제주|서귀포/]
];
function admMngRegionOf(r) {
  if (!r) return '';
  var t = [r.area, r.addr].filter(Boolean).join(' ');
  if (!t) return '';
  for (var i = 0; i < ADM_MNG_REG_RULES.length; i++) {
    if (ADM_MNG_REG_RULES[i][1].test(t)) return ADM_MNG_REG_RULES[i][0];
  }
  return '';
}
function admMngNorm(it) {
  it = it || {};
  var r = {
    id: String(it.id || ''), name: String(it.name || ''), ceo: String(it.ceo || ''), mgr: String(it.mgr || ''),
    no: String(it.no || ''), tel: String(it.tel || ''), mobile: String(it.mobile || ''), email: String(it.email || ''),
    addr: String(it.addr || ''), area: String(it.area || ''),
    kind: String(it.kind || it.uptae || ''), type: String(it.uptae || it.type || ''), item: String(it.jongmok || it.item || ''),
    subcat: String(it.subcat || ''), equip: String(it.equip || ''), vclass: String(it.vclass || ''),
    vcnt: parseInt(String(it.vcnt == null ? '' : it.vcnt), 10) || 0,
    vehicleNo: String(it.vehicle_no || it.vehicleNo || it.truck || ''),
    ton: String(it.tons || it.ton || ''),
    region: String(it.region || it.reg || ''),
    isDriver: (it.is_driver == 1 || it.is_driver === true || it.isDriver == 1 || it.isDriver === true) ? 1 : 0,
    corp: it.corp ? 1 : 0,
    bank: String(it.bank || ''), acctNo: String(it.acct_no || ''), acctOwner: String(it.acct_owner || ''),
    acctType: String(it.acct_type || ''), savedAt: String(it.saved_at || ''),
    permit: (it.permit == 1 || it.permit === true || it.permit === '1') ? 1 : 0,
    cert: (it.cert == 1 || it.cert === true || it.cert === '1') ? 1 : 0,
    liab: (it.liab == 1 || it.liab === true || it.liab === '1') ? 1 : 0,
    docs: String(it.docs || ''), docpic: String(it.docpic || ''),
  };
  if (!r.region) r.region = admMngRegionOf(r);
  var m = dspCatOf(r);
  r.cat = m.cat; r.sub2 = m.sub; r.color = m.c || '#94a3b8'; r.corp = m.corp || r.corp;
  if (!r.vcnt) r.vcnt = (r.vehicleNo || r.isDriver) ? 1 : 0;
  if (!r.vclass) r.vclass = r.ton || '';
  r.acct = !!(r.acctNo || r.bank);
  /* v526 —  보험사 제출 서류 6종 구비 수 (자격·보험 3종은 서류 목록에 합쳐 센다) */
  var ds = {}, dl = String(r.docs || '').split(','), di;
  for (di = 0; di < dl.length; di++) { var dk = String(dl[di] || '').trim(); if (dk) ds[dk] = 1; }
  if (r.permit) ds.permit = 1; if (r.cert) ds.cert = 1; if (r.liab) ds.liab = 1;
  var docAll = ['biz', 'car', 'cert', 'permit', 'liab', 'career'], cnt = 0, miss = [];
  for (di = 0; di < docAll.length; di++) { if (ds[docAll[di]]) cnt++; else miss.push(admMngDocName(docAll[di])); }
  r.docN = cnt; r.docMiss = miss; r.docPicN = String(r.docpic || '').split(',').filter(Boolean).length;
  /* v526 — 보험사 가맹점 기준 충족(화물운송종사자격증 또는 운송사업허가증 + 배상책임보험) → 제휴 가능 */
  r.insurer = ((r.cert || r.permit) && r.liab) ? 1 : 0;
  return r;
}
var ADM_MNG_DOC_NAME = { biz: '사업자등록증명원', car: '차량등록증', cert: '화물운송종사자격증', permit: '운송사업허가증', liab: '배상책임보험', career: '운전경력증명서' };
function admMngDocName(k) { return ADM_MNG_DOC_NAME[k] || k; }
function admMngRows() { return (admMng.items || []).filter(function (r) { return r && !r.corp && (r.cat || r.isDriver); }); }
function admMngHay(r) {
  return [r.name, r.ceo, r.mgr, r.no, r.tel, r.mobile, r.area, r.addr, r.kind, r.type, r.item, r.subcat, r.vclass, r.equip, r.vehicleNo, r.cat, r.sub2, r.region].filter(Boolean).join(' ');
}
function admMngFiltered() {
  var st = admMng.st, q = String(st.q || '').replace(/\s+/g, '').toLowerCase();
  return admMngRows().filter(function (r) {
    if (st.cat && r.cat !== st.cat) return false;
    if (st.sub && r.sub2 !== st.sub) return false;
    if (st.reg && r.region !== st.reg) return false;
    if (st.ins === 'y' && !r.insurer) return false;
    if (st.ins === 'n' && r.insurer) return false;
    if (q && admMngHay(r).replace(/\s+/g, '').toLowerCase().indexOf(q) < 0) return false;
    return true;
  });
}
function admMngFail(msg) {
  var el = admMng.el;
  if (el) el.innerHTML = '<div class="adm-mng"><div class="adm-mng-sum"><div class="adm-mng-sum-h"><b> 명부</b></div>'
    + '<p class="adm-mng-cap" style="color:#be123c;">' + admEsc(msg) + '</p>'
    + '<div class="adm-mng-acts" style="margin-top:8px;"><button type="button" class="cp" onclick="admMngRender(null, true)"> 다시 불러오기</button></div></div></div>';
}
function admMngRender(list, force) {
  if (list) admMng.el = list;
  var el = admMng.el;
  if (!el) return;
  var shell = '<div class="adm-mng" id="adm-mng-root">'
    + '<div class="adm-mng-sum" id="adm-mng-sum"></div>'
    + '<div class="adm-mng-fh"> 제휴 구분<span>보험사 제출용은  제휴 가능만 고르세요</span></div>'
    + '<div class="adm-mng-chips" id="adm-mng-ins"></div>'
    + '<div class="adm-mng-fh"> 업종 대분류<span>눌러서 거르기</span></div>'
    + '<div class="adm-mng-chips" id="adm-mng-cats"></div>'
    + '<div id="adm-mng-subs-wrap" hidden><div class="adm-mng-fh">세부 업종(소분류)<span>한 번 더 좁히기</span></div><div class="adm-mng-chips" id="adm-mng-subs"></div></div>'
    + '<div class="adm-mng-fh"> 지역 (시·도)<span>17개 시·도</span></div>'
    + '<div class="adm-mng-chips" id="adm-mng-regs"></div>'
    + '<div class="adm-mng-q"><input id="adm-mng-q" type="search" autocomplete="off" enterkeyhint="search" placeholder="상호 · 대표자 · 차량번호 · 지역 검색" aria-label="명부 검색" oninput="admMngSearch(this.value)">'
    + '<button type="button" onclick="admMngRender(null, true)" aria-label="명부 새로 불러오기"><svg class="rk-ico" width="12" height="12" aria-hidden="true" focusable="false"><use href="#i-refresh"/></svg></button></div>'
    + '<div class="adm-mng-acts">'
    + '<button type="button" class="cp" onclick="admMngCopy()"> 제휴용 명부 복사</button>'
    + '<button type="button" class="csv" onclick="admMngCsv()"> CSV 내보내기</button></div>'
    + '<div class="adm-mng-n" id="adm-mng-n"></div>'
    + '<div id="adm-mng-list" style="display:flex;flex-direction:column;gap:7px;"></div>'
    + '<p class="adm-mng-cap"> 제휴용 복사·CSV에는 <b>계좌번호·예금주 같은 금융정보를 넣지 않습니다</b>(상호·업종·지역·운행차량·연락처 중심). 계좌는 [ 정산] 탭에서만 봅니다.</p>'
    + '</div>';
  if (!admMng.at) {
    el.innerHTML = shell;
    var box = custE('adm-mng-list');
    if (box) box.innerHTML = '<div style="padding:16px;text-align:center;color:#64748b;font-weight:800;">불러오는 중…</div>';
  } else {
    el.innerHTML = shell;
  }
  admMngLoad(!!force, function () {
    if (!admMng.el) return;
    if (admMng.err) { admMngFail(admMng.err); return; }
    admMngPaint();
  });
}
function admMngLoad(force, cb) {
  if (!force && admMng.at && (Date.now() - admMng.at) < 180000) { if (cb) cb(); return; }
  if (admMng.busy) { if (cb) cb(); return; }
  admMng.busy = 1; admMng.err = '';
  var k = admKey();
  if (!k) { admMng.busy = 0; admMng.err = '관리자 키가 없습니다. 관리자 비밀번호를 넣고 다시 열어 주세요.'; if (cb) cb(); return; }
  fetch(RK_FLEET_BASE + '/api/partner/list?key=' + encodeURIComponent(k), { cache: 'no-store' })
    .then(function (r) {
      if (r.status === 401 || r.status === 403) { admExpire(); return null; }
      return r.json();
    })
    .then(function (d) {
      admMng.busy = 0;
      if (!d) { admMng.err = '관리자 키가 만료되었습니다. 관리자 비밀번호를 다시 넣어 주세요.'; if (cb) cb(); return; }
      admMng.items = ((d && d.items) || []).map(admMngNorm);
      admMng.at = Date.now();
      if (cb) cb();
    })['catch'](function () {
      admMng.busy = 0;
      admMng.err = '명부를 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.';
      if (cb) cb();
    });
}
function admMngSet(k, v) {
  admMng.st[k] = (admMng.st[k] === v) ? '' : v;
  if (k === 'cat') admMng.st.sub = '';
  admMngPaint();
}
function admMngSearch(v) {
  admMng.st.q = String(v || '');
  admMngPaintList();
}
function admMngPaint() {
  try {
    var rows = admMngRows(), f = admMngFiltered(), st = admMng.st;
    /* ── 규모 요약 ── */
    var cars = 0, i, catN = {}, regN = {}, permitN = 0, certN = 0, liabN = 0, docFull = 0, docSum = 0, insY = 0, insCars = 0, genN = 0, genCars = 0;
    for (i = 0; i < rows.length; i++) {
      cars += (rows[i].vcnt || 0);
      catN[rows[i].cat || '기타'] = (catN[rows[i].cat || '기타'] || 0) + 1;
      if (rows[i].region) regN[rows[i].region] = (regN[rows[i].region] || 0) + 1;
      if (rows[i].permit) permitN++; if (rows[i].cert) certN++; if (rows[i].liab) liabN++;
      docSum += (rows[i].docN || 0); if (rows[i].docN >= 6) docFull++;
      if (rows[i].insurer) { insY++; insCars += (rows[i].vcnt || 0); } else { genN++; genCars += (rows[i].vcnt || 0); }
    }
    var sum = custE('adm-mng-sum');
    if (sum) {
      var dh = '';
      for (i = 0; i < DSP_CATS.length; i++) {
        var cn = catN[DSP_CATS[i].k] || 0;
        if (cn) dh += '<i style="border-color:' + DSP_CATS[i].c + '33;"><b style="color:' + DSP_CATS[i].c + ';">' + admEsc(DSP_CATS[i].k) + '</b> ' + cn + '</i>';
      }
      var rh = '';
      for (i = 0; i < ADM_MNG_REGIONS.length; i++) {
        var rn = regN[ADM_MNG_REGIONS[i]] || 0;
        if (rn) rh += '<i>' + ADM_MNG_REGIONS[i] + ' <b>' + rn + '</b></i>';
      }
      sum.innerHTML = '<div class="adm-mng-sum-h"><b> 렉카연대 전국 네트워크 규모</b><span>' + admEsc(admMngStamp()) + ' 기준</span></div>'
        + '<div class="adm-mng-big"><div><b>' + rows.length + '</b><span>등록 업체·기사 (인원)</span></div><div><b>' + cars + '</b><span>운행차량 합계 (대)</span></div></div>'
        + '<div class="adm-mng-split">'
        + '<div class="y"><b> ' + insY + '</b><span>보험사 제휴 가능 · ' + insCars + '대</span></div>'
        + '<div><b> ' + genN + '</b><span>일반 출동회원 · ' + genCars + '대</span></div></div>'
        + '<div class="adm-mng-dist">' + (dh || '<i>아직 출동 업종으로 분류된 회원이 없습니다</i>') + '</div>'
        + '<div class="adm-mng-dist">' + (rh || '<i>지역 정보가 있는 회원이 없습니다</i>') + '</div>'
        + '<div class="adm-mng-dist" style="margin-top:5px;">'
        + '<i style="border-color:#86efac;"><b style="color:#047857;"> 보험사 제휴 가능</b> ' + insY + '곳 · ' + insCars + '대</i>'
        + '<i><b style="color:#334155;"> 일반 출동회원</b> ' + genN + '곳 · ' + genCars + '대</i></div>'
        + '<div class="adm-mng-dist" style="margin-top:5px;">'
        + '<i style="border-color:#86efac;"><b style="color:#047857;"> 운송사업허가(영업용)</b> ' + permitN + ' / ' + rows.length + '</i>'
        + '<i style="border-color:#86efac;"><b style="color:#047857;"> 화물운송종사자격증</b> ' + certN + ' / ' + rows.length + '</i>'
        + '<i style="border-color:#86efac;"><b style="color:#047857;"> 배상책임보험</b> ' + liabN + ' / ' + rows.length + '</i></div>'
        + '<div class="adm-mng-dist" style="margin-top:5px;">'
        + '<i style="border-color:#fcd34d;"><b style="color:#b45309;"> 보험사 서류 6/6 구비</b> ' + docFull + ' / ' + rows.length + '</i>'
        + '<i>평균 <b style="color:#b45309;">' + (rows.length ? (Math.round(docSum / rows.length * 10) / 10) : 0) + '</b>/6</i></div>'
        + '<p class="adm-mng-cap"> 법인·물류 담당자·일반 매장·개인 고객은 네트워크 규모에서 빼고 셉니다 — 실제 <b>출동 업체·기사</b>만 들어갑니다.  <b>제휴 가능</b> = 보험사 가맹점 기준(화물운송종사자격증 또는 운송사업허가증 + 배상책임보험)을 충족한 회원입니다.</p>';
    }
    /* ──  제휴 구분 칩 ── */
    var insEl = custE('adm-mng-ins');
    if (insEl) {
      insEl.innerHTML = '<button type="button" class="' + (st.ins ? '' : 'on') + '" onclick="admMngSet(\'ins\',\'\')">전체 <em>' + rows.length + '곳·' + cars + '대</em></button>'
        + '<button type="button" class="' + (st.ins === 'y' ? 'on' : '') + '" onclick="admMngSet(\'ins\',\'y\')"> 보험사 제휴 가능 <em>' + insY + '곳·' + insCars + '대</em></button>'
        + '<button type="button" class="' + (st.ins === 'n' ? 'on' : '') + '" onclick="admMngSet(\'ins\',\'n\')"> 일반 출동회원 <em>' + genN + '곳·' + genCars + '대</em></button>';
    }
    /* ── 대분류 칩 ── */
    var cats = custE('adm-mng-cats');
    if (cats) {
      var ch = '<button type="button" class="' + (st.cat ? '' : 'on') + '" onclick="admMngSet(\'cat\',\'\')">전체 <em>' + rows.length + '</em></button>';
      for (i = 0; i < DSP_CATS.length; i++) {
        var c0 = DSP_CATS[i], n0 = catN[c0.k] || 0;
        if (!n0 && st.cat !== c0.k) continue;
        ch += '<button type="button" class="' + (st.cat === c0.k ? 'on' : '') + '" onclick="admMngSet(\'cat\',\'' + admEsc(c0.k).replace(/'/g, '') + '\')">' + admEsc(c0.k) + ' <em>' + n0 + '</em></button>';
      }
      cats.innerHTML = ch;
    }
    /* ── 소분류 칩 ── */
    var wrap = custE('adm-mng-subs-wrap'), subs = custE('adm-mng-subs');
    var cc = st.cat ? dspCatByKey(st.cat) : null;
    if (wrap && subs) {
      var ss = dspSubsSorted(cc || null);
      if (!cc || !ss.length) { wrap.hidden = true; subs.innerHTML = ''; }
      else {
        wrap.hidden = false;
        var sh = '<button type="button" class="' + (st.sub ? '' : 'on') + '" onclick="admMngSet(\'sub\',\'\')">전체</button>';
        for (i = 0; i < ss.length; i++) {
          sh += '<button type="button" class="' + (st.sub === ss[i].k ? 'on' : '') + '" onclick="admMngSet(\'sub\',\'' + admEsc(ss[i].k).replace(/'/g, '') + '\')">' + admEsc(ss[i].k) + '</button>';
        }
        subs.innerHTML = sh;
      }
    }
    /* ── 지역 칩 ── */
    var regs = custE('adm-mng-regs');
    if (regs) {
      var rgh = '<button type="button" class="' + (st.reg ? '' : 'on') + '" onclick="admMngSet(\'reg\',\'\')">전국</button>';
      for (i = 0; i < ADM_MNG_REGIONS.length; i++) {
        var rgn = ADM_MNG_REGIONS[i], rc = regN[rgn] || 0;
        if (!rc && st.reg !== rgn) continue;
        rgh += '<button type="button" class="' + (st.reg === rgn ? 'on' : '') + '" onclick="admMngSet(\'reg\',\'' + rgn + '\')">' + rgn + ' <em>' + rc + '</em></button>';
      }
      regs.innerHTML = rgh;
    }
    admMngPaintList();
  } catch (ePaint) {}
}
function admMngStamp() {
  var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}
function admMngPaintList() {
  var f = admMngFiltered(), n = custE('adm-mng-n'), box = custE('adm-mng-list');
  var miss = f.filter(function (r) { return !r.subcat || !r.vclass || !r.vehicleNo; }).length;
  if (n) n.innerHTML = '표시 <b>' + f.length + '</b>곳' + (admMng.st.ins === 'y' ? ' ·  보험사 제휴 가능' : (admMng.st.ins === 'n' ? ' ·  일반 출동회원' : '')) + (admMng.st.cat ? ' · ' + admEsc(admMng.st.cat) : '') + (admMng.st.sub ? ' · ' + admEsc(admMng.st.sub) : '')
    + (miss ? ' · <span style="color:#b45309;">차량·업종 정보가 비어 있는 ' + miss + '곳은  정보 수정에서 채워 주세요</span>' : '');
  if (!box) return;
  if (!admMngRows().length) {
    box.innerHTML = '<div class="adm-mng-card" style="padding:14px 12px;"><b style="font-size:12.5px;color:#0f172a;">아직 서버에 적힌 출동회원이 없습니다.</b>'
      + '<span style="display:block;margin-top:4px;font-size:11px;font-weight:700;color:#475569;line-height:1.6;word-break:keep-all;">회원이 앱의 [ 업체·고객등록]에서 <b>업종·차량·서류</b>를 넣고 저장하면 여기에 자동으로 쌓입니다. 사장님 업체도 [ 정보 수정]으로 한 번 저장하면 명부에 들어옵니다.</span></div>';
    return;
  }
  if (!f.length) { box.innerHTML = '<div style="padding:18px;text-align:center;color:#94a3b8;font-weight:800;">이 조건에 맞는 회원이 없습니다.</div>'; return; }
  var h = '';
  for (var i = 0; i < f.length; i++) {
    var r = f[i];
    var veh = [r.vclass || r.ton || '차종 미입력', r.vehicleNo || '차량번호 미입력', (r.vcnt || 1) + '대'].join(' · ');
    h += '<div class="adm-mng-card">'
      + '<div class="adm-mng-ch"><div class="adm-mng-cn"><b>' + admEsc(r.name || '상호 없음') + (r.ceo ? ' · ' + admEsc(r.ceo) : '') + '</b>'
      + '<span>' + admEsc([r.kind, r.no ? '사업자 ' + r.no : ''].filter(Boolean).join(' · ') || '업종 미입력') + '</span></div>'
      + '<div class="adm-mng-rbadges"><span class="adm-mng-bdg" style="background:' + (r.color || '#64748b') + ';">' + admEsc(r.cat || '미분류') + (r.sub2 ? ' · ' + admEsc(r.sub2) : '') + '</span>'
      + '<span class="adm-mng-ins ' + (r.insurer ? 'y' : '') + '">' + (r.insurer ? ' 제휴 가능' : ' 일반 출동회원') + '</span></div></div>'
      + '<div class="adm-mng-cb">'
      + '<div class="adm-mng-l"><em>지역</em><span>' + admEsc(r.region || '미입력') + (r.area ? ' · ' + admEsc(r.area) : '') + '</span></div>'
      + '<div class="adm-mng-l"><em>운행차량</em><span>' + admEsc(veh) + '</span></div>'
      + (r.equip ? '<div class="adm-mng-l"><em>장비·특장</em><span>' + admEsc(r.equip) + '</span></div>' : '')
      + (r.addr ? '<div class="adm-mng-l"><em>주소</em><span>' + admEsc(r.addr) + '</span></div>' : '')
      + '<div class="adm-mng-l"><em>연락처</em><span>' + admEsc([r.tel, r.mobile].filter(Boolean).join(' · ') || '미입력') + '</span></div>'
      + '<div class="adm-mng-flag"><i class="' + (r.acct ? 'y' : '') + '">' + (r.acct ? ' 계좌 등록' : ' 계좌 없음') + '</i>'
      + '<i class="' + (r.email ? 'y' : '') + '">' + (r.email ? ' 이메일 등록' : ' 이메일 없음') + '</i>'
      + '<i class="' + (r.permit ? 'y' : '') + '">' + (r.permit ? ' 운송허가' : ' 운송허가 없음') + '</i>'
      + '<i class="' + (r.cert ? 'y' : '') + '">' + (r.cert ? ' 종사자격' : ' 종사자격 없음') + '</i>'
      + '<i class="' + (r.liab ? 'y' : '') + '">' + (r.liab ? ' 배상책임' : ' 배상책임 없음') + '</i>'
      + '<i class="' + (r.docN >= 6 ? 'y' : '') + '" title="' + admEsc((r.docMiss || []).join(', ')) + '"> 서류 ' + (r.docN || 0) + '/6' + (r.docPicN ? ' · 사진 ' + r.docPicN : '') + '</i>'
      + (r.savedAt ? '<i>' + admEsc(String(r.savedAt).slice(0, 10)) + ' 등록</i>' : '') + '</div>'
      + '</div></div>';
  }
  box.innerHTML = h;
}
function admMngText() {
  var rows = admMngRows(), f = admMngFiltered(), i, cars = 0, catN = {}, regN = {}, permitN = 0, certN = 0, liabN = 0, docFull = 0, docSum = 0, insY = 0;
  for (i = 0; i < rows.length; i++) { cars += (rows[i].vcnt || 0); catN[rows[i].cat] = (catN[rows[i].cat] || 0) + 1; if (rows[i].region) regN[rows[i].region] = (regN[rows[i].region] || 0) + 1; if (rows[i].permit) permitN++; if (rows[i].cert) certN++; if (rows[i].liab) liabN++; docSum += (rows[i].docN || 0); if (rows[i].docN >= 6) docFull++; if (rows[i].insurer) insY++; }
  var L = ['[렉카연대 전국 네트워크 명부]', '기준 ' + admMngStamp(),
    '총 등록 업체·기사 ' + rows.length + '곳 · 운행차량 합계 ' + cars + '대', ''];
  var cs = [];
  for (i = 0; i < DSP_CATS.length; i++) if (catN[DSP_CATS[i].k]) cs.push(DSP_CATS[i].k + ' ' + catN[DSP_CATS[i].k]);
  if (cs.length) L.push('업종: ' + cs.join(' · '));
  var rs = [];
  for (i = 0; i < ADM_MNG_REGIONS.length; i++) if (regN[ADM_MNG_REGIONS[i]]) rs.push(ADM_MNG_REGIONS[i] + ' ' + regN[ADM_MNG_REGIONS[i]]);
  if (rs.length) L.push('지역: ' + rs.join(' · '));
  L.push('자격·보험 증빙:  운송사업허가(영업용) ' + permitN + ' ·  화물운송종사자격증 ' + certN + ' ·  배상책임보험 ' + liabN + ' (전체 ' + rows.length + '곳 중)');
  L.push(' 보험사 제출 서류 6/6 구비: ' + docFull + '곳 · 평균 ' + (rows.length ? (Math.round(docSum / rows.length * 10) / 10) : 0) + '/6');
  L.push(' 제휴 구분: 보험사 기준 충족(제휴 가능) ' + insY + '곳 · 일반 회원 ' + (rows.length - insY) + '곳 (기준: 화물운송종사자격증 또는 운송사업허가증 + 배상책임보험)');
  L.push('', '─ 명부 (' + f.length + '곳)' + (admMng.st.cat || admMng.st.reg ? ' ※ ' + [admMng.st.cat, admMng.st.sub, admMng.st.reg].filter(Boolean).join(' · ') + ' 조건' : ''));
  for (i = 0; i < f.length; i++) {
    var r = f[i];
    L.push((i + 1) + '. ' + (r.name || '상호 없음') + (r.ceo ? ' (대표 ' + r.ceo + ')' : '') + ' | ' + (r.cat || '미분류') + (r.sub2 ? ' · ' + r.sub2 : '')
      + ' | ' + (r.region || '-') + (r.area ? ' ' + r.area : '')
      + ' | ' + [(r.vclass || r.ton || '-'), (r.vehicleNo || '-'), (r.vcnt || 1) + '대'].join(' · ')
      + (r.equip ? ' | ' + r.equip : '')
      + ' | ' + ([r.tel, r.mobile].filter(Boolean).join(' / ') || '연락처 없음')
      + ' | ' + ([r.permit ? '운송허가' : '', r.cert ? '종사자격' : '', r.liab ? '배상책임' : ''].filter(Boolean).join(' ') || '자격·보험 증빙 없음')
      + ' |  서류 ' + (r.docN || 0) + '/6' + ((r.docMiss && r.docMiss.length && r.docN < 6) ? ' (부족: ' + r.docMiss.join(', ') + ')' : '')
      + ' | ' + (r.insurer ? ' 제휴 가능' : '일반 회원'));
  }
  L.push('', '문의 렉카연대 1599-4984 · 계좌 등 금융정보는 이 명부에 넣지 않습니다.');
  return L.join('\n');
}
function admMngCopy() {
  var txt = admMngText();
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { setToast(' 제휴용 명부를 복사했습니다. 제안서·메일에 붙여 넣으세요.'); },
        function () { admMngCopyFallback(txt); });
      return;
    }
  } catch (e) {}
  admMngCopyFallback(txt);
}
function admMngCopyFallback(txt) {
  try {
    var ta = document.createElement('textarea');
    ta.value = txt; ta.style.position = 'fixed'; ta.style.left = '-9999px';
    document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
    setToast(' 제휴용 명부를 복사했습니다.');
  } catch (e) { setToast('복사가 막혔습니다. 명부를 길게 눌러 복사해 주세요.'); }
}
function admMngCsvCell(v) {
  var s = String(v == null ? '' : v);
  return /[",\n\r]/.test(s) ? ('"' + s.replace(/"/g, '""') + '"') : s;
}
function admMngCsv() {
  var f = admMngFiltered(), rows = admMngRows(), cars = 0, i;
  for (i = 0; i < rows.length; i++) cars += (rows[i].vcnt || 0);
  var L = [];
  L.push(admMngCsvCell('# 렉카연대 전국 네트워크 명부 / 기준 ' + admMngStamp() + ' / 총 ' + rows.length + '곳 · 운행차량 ' + cars + '대'));
  L.push(['상호', '대표자', '담당자', '업종 대분류', '업종 소분류', '지역(시·도)', '활동지역', '주력 차종·톤수', '차량번호', '보유대수', '주요 장비·특장', '연락처', '휴대폰', '사업자등록번호', '운송사업허가(영업용)', '화물운송종사자격증', '배상책임보험', '보험사 서류(6종)', '부족 서류', '제휴 구분', '이메일', '주소'].map(admMngCsvCell).join(','));
  for (i = 0; i < f.length; i++) {
    var r = f[i];
    L.push([r.name, r.ceo, r.mgr, r.cat, r.sub2, r.region, r.area, r.vclass || r.ton, r.vehicleNo, (r.vcnt || 1), r.equip, r.tel, r.mobile, r.no,
      (r.permit ? 'Y' : 'N'), (r.cert ? 'Y' : 'N'), (r.liab ? 'Y' : 'N'), ((r.docN || 0) + '/6'), ((r.docMiss || []).join(' ')), (r.insurer ? '제휴가능' : '일반'), r.email, r.addr].map(admMngCsvCell).join(','));
  }
  var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
  var name = '렉카연대_제휴명부_' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '.csv';
  try {
    var blob = new Blob(['\ufeff' + L.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    var u = URL.createObjectURL(blob);
    a.href = u; a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { try { URL.revokeObjectURL(u); if (a.parentNode) a.parentNode.removeChild(a); } catch (eC) {} }, 1500);
    setToast(' CSV로 내려받았습니다 — ' + name + ' (' + f.length + '곳)');
  } catch (e) { setToast('CSV 저장이 막혔습니다. [ 제휴용 명부 복사]로 붙여 넣어 주세요.'); }
}
function rkMngOpen() {
  try {
    window._rkAdminWant = 'mng';
    window._rkSettleWant = false;
    if (typeof openAdminSheet === 'function') openAdminSheet();
    if (typeof admKey === 'function' && admKey()) { try { admTab('mng'); } catch (e) {} }
    else setToast(' 명부 — 관리자 키를 넣으면 바로 열립니다.');
  } catch (e2) {}
  return true;
}
try {
  window.admMngRender = admMngRender; window.admMngCsv = admMngCsv; window.admMngCopy = admMngCopy;
  window.admMngSet = admMngSet; window.admMngSearch = admMngSearch; window.rkMngOpen = rkMngOpen;
} catch (eMngX) {}
function admPactNums() {
  var rows = admMngRows(), cars = 0, permit = 0, cert = 0, liab = 0, docFull = 0, docSum = 0, i;
  for (i = 0; i < rows.length; i++) {
    cars += (rows[i].vcnt || 0);
    if (rows[i].permit) permit++; if (rows[i].cert) cert++; if (rows[i].liab) liab++;
    docSum += (rows[i].docN || 0); if (rows[i].docN >= 6) docFull++;
  }
  return { n: rows.length, cars: cars, permit: permit, cert: cert, liab: liab, docFull: docFull, docAvg: rows.length ? (Math.round(docSum / rows.length * 10) / 10) : 0, ready: !!admMng.at };
}
function admPactRender(list) {
  var el = list || custE('adm-list');
  if (!el) return;
  var v = admPactNums();
  var num = function (k) { return v.ready ? String(v[k]) : '—'; };
  var tot = v.ready ? String(v.n) : '—';
  var done = [
    ['', '24시 앱 실시간 GPS', '기사 폰 위치공유 ON 이면 20초마다 좌표가 서버로 올라갑니다(관제 지도·물류 ERP 공통).'],
    ['', '타임마크(시각 기록)', '출동 요청·수락·현장 완료·사진 업로드마다 서버 시각이 찍혀 “언제 도착했나”를 증빙합니다.'],
    ['', '표준계산서 발행', '표준요금계산서·구난동의서·세금계산서(부가세 10%)를 앱에서 바로 만들고 홈택스로 이어집니다.'],
    ['', 'ERP 실시간 위치 API', 'GET /api/fleet/locations?key&comp 한 줄로 거래처 전산이 기사 위치·상태를 직접 받아 갑니다.'],
    ['', '5개국어 통역·번역', '한국어·English·中文·日本語·Tiếng Việt — 외국인 고객 접수·상담방·현장 안내까지 통역합니다.'],
    ['', '명부 실데이터 집계', '업체·기사 ' + tot + '곳 · 운행차량 ' + num('cars') + '대 — 제출용 복사·CSV로 바로 나옵니다.']
  ];
  var todo = [
    ['', '일반과세 전환 · 부업종 정정', '간이과세로는 세금계산서 발급이 안 돼 일반과세자로 전환 신청했습니다. <b>12/15 부업종 정정</b>까지 끝나면 적격 증빙이 정리됩니다.'],
    ['', '안산시청 관제·운송 계약 확인', '관할 관청(안산시청)에 화물운송(관제·위수탁) 관련 허가·계약 요건을 확인하고 서면으로 남깁니다.'],
    ['', '본사 배상책임 · 이행보증보험', '회사(본사) 명의 배상책임보험과 이행(지급)보증보험 가입증명을 준비해 두어야 제휴 심사에서 바로 씁니다.'],
    ['', '회원 자격 · 보험 실명부 확보', '회원별 운송사업허가·화물운송종사자격증·배상책임보험 증빙 사본을 받아 [ 명부] 체크와 이름을 맞춥니다. 지금 서류 <b>6/6 구비 ' + num('docFull') + '곳</b> · 평균 <b>' + (v.ready ? v.docAvg : '—') + '/6</b>']
  ];
  var comp = '';
  for (var i = 0; i < done.length; i++) {
    comp += '<div class="adm-pact-row ok"><b><i></i>' + done[i][1] + '</b><span>' + done[i][2] + '</span></div>';
  }
  var wait = '';
  for (var j = 0; j < todo.length; j++) {
    wait += '<div class="adm-pact-row wait"><b><i></i>' + todo[j][1] + '</b><span>' + todo[j][2] + '</span></div>';
  }
  el.innerHTML =
      '<div class="adm-pact">'
    + '<div class="adm-pact-hero"><b> 보험사·물류 제휴 준비 현황</b>'
    + '<span>우리 회사(렉카연대) 준비 상태를 먼저 보고, 이어서 보험사 가맹점 심사 기준과 주요 창구를 확인합니다. 수치는 [ 명부]에 쌓인 실제 회원 집계입니다.</span></div>'
    + rkCtrSection()

    + '<div class="adm-pact-sec adm-pact-ours"><div class="adm-pact-sh"> 렉카연대(우리 회사) 준비 현황 체크리스트 <i> ' + done.length + '개 완료 ·  ' + todo.length + '개 확인 필요</i></div>'
    + '<div class="adm-pact-sum2"><div><b>' + done.length + '</b><span> 완료</span></div><div class="w"><b>' + todo.length + '</b><span> 준비·확인</span></div></div>'
    + '<div class="adm-pact-list">' + comp + wait + '</div></div>'

    + '<div class="adm-pact-sec"><div class="adm-pact-sh"> 보험사 가맹점 실제 기준 체크리스트 <i>공고·가입안내 원문 기준</i></div>'
    + '<div class="adm-pact-grid">'
    + '<div class="adm-pact-item"><b>화물운송종사자격증 · 화물자동차운송사업허가증</b><span>대표자 명의 필수(KB 고장출동). 자격증만 있어도 신청되고, 운송사업허가증 보유 시 가점(DB프로미).</span>'
    + '<em class="' + (v.ready && v.cert + v.permit > 0 ? 'y' : '') + '">명부: 종사자격 ' + num('cert') + '곳 · 운송허가 ' + num('permit') + '곳 / 전체 ' + tot + '곳</em></div>'
    + '<div class="adm-pact-item"><b>배상책임보험 · 이행(지급)보증보험</b><span>사고·분실 배상을 보증하는 보험. 가맹점·위수탁 계약 때 증빙을 요구합니다.</span>'
    + '<em class="' + (v.ready && v.liab > 0 ? 'y' : '') + '">명부: 배상책임보험 ' + num('liab') + '곳 / 전체 ' + tot + '곳</em></div>'
    + '<div class="adm-pact-item"><b>대표자 본인 소유 장비 (언더리프트 · 셀프로더)</b><span>견인은 3대 이상(언더리프트 2대 + 세이프티로더 1대). 셀프전문은 셀프로더 2대 이상. 임대·타사 명의 차량은 인정되지 않습니다.</span>'
    + '<em>명부: 운행차량 합계 ' + num('cars') + '대</em></div>'
    + '<div class="adm-pact-item"><b>표준 사진 · 전산 연동</b><span>출동 전·후 표준 사진, 실시간 위치·시각(타임마크), 지정 스티커·복장·명함·명찰 수용, ERP 연동 가능 여부.</span>'
    + '<em class="y">렉카연대: 24시 앱 현장 사진 + ERP 실시간 위치 API</em></div>'
    + '<div class="adm-pact-item"><b>6개월 시범 계약 → 본계약</b><span>DB프로미 등은 최초 6개월 계약 후 평가에 따라 본계약으로 전환합니다. 시범 기간 품질·CS 평가가 본계약을 가릅니다.</span>'
    + '<em>렉카연대: 시범 계약 기간 운영 가능</em></div>'
    + '<div class="adm-pact-item"><b>기타 서류 · 면허</b><span>1종 특수면허(렉카), 운전경력증명서(최근 1개월), 차량등록증 사본, 사업자등록증명원, 현장실사(무고지 방문).</span>'
    + '<em>제출 전 서류 사본 미리 준비</em></div>'
    + '</div></div>'

    + '<div class="adm-pact-sec"><div class="adm-pact-sh"> 계약 형태 · 본사 강점 <i>계약서에 이렇게 적습니다</i></div>'
    + '<div class="adm-pact-list">'
    + '<div class="adm-pact-row"><b>관제·정보제공 대행 계약 구분</b><span>배차·출동 대행(위수탁)과 정보 제공(플랫폼 중개)을 계약서에 따로 적어, 보험사·물류사 어느 형태든 맞춰 계약합니다.</span></div>'
    + '<div class="adm-pact-row"><b>전국 17개 시·도 관제</b><span>지역별 회원·차량을 업종(렉카·견인 · 구난·특수 · 탁송 · 출장빵구 · 출장정비 · 공업사 · 폐차장)으로 나눠 배차합니다.</span></div>'
    + '</div></div>'

    + '<div class="adm-pact-sec"><div class="adm-pact-sh"> 주요 보험사·출동대행 창구 <i>공개된 공식 창구만</i></div>'
    + '<div class="adm-pact-list">'
    + '<div class="adm-pact-row"><b>DB손해보험 · DBCNS ‘프로미’</b><span>프로미카월드(promyworld.com) 상시 신청 + 지역별 수시 공고. 최초 6개월 계약. (DB손해보험 → DBCNS → 지역 출동업체 구조)</span></div>'
    + '<div class="adm-pact-row"><b>KB손해보험 · KB손해사정 ‘매직카’</b><span>kbsonsa.com 공시&amp;공고에 지역 단위 공개모집. 접수는 partner.kbinsure.co.kr(공동인증서·간편인증 필요).</span></div>'
    + '<div class="adm-pact-row"><b>삼성화재 · 애니카손해사정</b><span>공개 모집 공고 없음. 070-7111-6500로 출동업체 등록 절차 문의 또는 제휴 제안(sfmi.cvc@samsung.com).</span></div>'
    + '<div class="adm-pact-row"><b>현대해상 · 하이카손해사정</b><span>공개 모집 없음. 파트너제안센터 메일 histartup@hi.co.kr(박연경 과장)로 전국 네트워크 제안.</span></div>'
    + '<div class="adm-pact-row"><b>마스타자동차관리 · 화물공제조합</b><span>전국화물자동차공제조합의 현장·긴급출동을 마스타 시스템으로 운영합니다. 대표 02-590-7000 / 조합 콜센터 1577-8278.</span></div>'
    + '</div></div>'

    + '<div class="adm-pact-acts"><button type="button" onclick="admPactCopy()"> 제휴 요약 복사</button>'
    + '<button type="button" class="go" onclick="admTab(\'mng\')"> 명부 열기</button></div>'
    + (v.ready ? '' : '<p class="adm-pact-note"> 명부 탭을 아직 열지 않아 수치가 비어 있습니다. [ 명부 열기]를 한 번 열면 위 숫자가 실제 회원 집계로 채워집니다.</p>')
    + '<p class="adm-pact-note"> 이 화면은 안내·요약만 보여 줍니다. 실제 계약·서류 제출은 사장님이 직접 창구와 진행해 주세요.</p>'
    + '</div>';
}
function admPactText() {
  var v = admPactNums();
  var L = ['[렉카연대 제휴 요약]', '기준 ' + admMngStamp(), '',
    '■ 네트워크 규모 — 업체·기사 ' + v.n + '곳 · 운행차량 ' + v.cars + '대',
    '■ 자격·보험 — 운송사업허가 ' + v.permit + '곳 · 화물운송종사자격증 ' + v.cert + '곳 · 배상책임보험 ' + v.liab + '곳', '',
    '■ 렉카연대(우리 회사) 준비 현황',
    ' 완료',
    '· 24시 앱 실시간 GPS(20초 위치공유) · 타임마크(요청·수락·완료·사진 시각 기록)',
    '· 표준계산서(표준요금계산서·구난동의서·세금계산서 부가세 10%)',
    '· ERP 실시간 위치 API(/api/fleet/locations?key&comp)',
    '· 5개국어 통역·번역(한국어·English·中文·日本語·Tiếng Việt)',
    '· [ 명부] 실데이터 집계 — 업체·기사 ' + v.n + '곳 · 운행차량 ' + v.cars + '대',
    ' 준비·확인 필요',
    '· 일반과세 전환 · 12/15 부업종 정정',
    '· 안산시청 관제·운송 계약 요건 확인',
    '· 본사 배상책임보험 · 이행(지급)보증보험 가입증명',
    '· 회원 자격·보험 실명부(증명 사본) 확보', '',
    '■ 보험사 가맹점 기준 대비',
    '· 화물운송종사자격증 / 화물자동차운송사업허가증(대표자 명의) — 명부에 체크된 회원 있음',
    '· 배상책임보험 / 이행보증보험 — 명부에 체크된 회원 있음',
    '· 대표자 소유 장비(언더리프트·셀프로더) — 운행차량 ' + v.cars + '대 집계',
    '· 표준 사진·전산 연동 — 24시 앱 현장사진 · ERP API 제공',
    '· 6개월 시범 계약 후 본계약 — 수용 가능', '',
    '■ 계약 형태',
    '■ 표준 계약서 3종 — 24시 앱 관리자 [ 제휴] 탭에서 전문 보기·복사·인쇄(A4 PDF)',
    '· 관제·출동 대행(위수탁) / 정보제공(플랫폼 중개) 계약 구분 가능',
    '· 전국 17개 시·도 · 업종별(렉카·견인/구난·특수/탁송/출장빵구/출장정비/공업사/폐차장) 배차', '',
    '■ 주요 창구',
    '· DB손해보험 / DBCNS 프로미 — promyworld.com 상시 신청 + 지역 공고 (6개월 시범)',
    '· KB손해보험 / KB손해사정 매직카 — kbsonsa.com 공고 · partner.kbinsure.co.kr 접수',
    '· 삼성화재 / 애니카손해사정 — 070-7111-6500 · sfmi.cvc@samsung.com',
    '· 현대해상 / 하이카손해사정 — histartup@hi.co.kr',
    '· 마스타자동차관리 · 화물공제조합 — 02-590-7000 · 1577-8278', '',
    '문의 렉카연대 1599-4984'];
  return L.join('\n');
}
function admPactCopy() {
  var txt = admPactText();
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { setToast(' 제휴 요약을 복사했습니다. 제안서·메일에 붙여 넣으세요.'); },
        function () { admMngCopyFallback(txt); });
      return;
    }
  } catch (e) {}
  admMngCopyFallback(txt);
}
function rkPactOpen() {
  try {
    window._rkAdminWant = 'pact';
    window._rkSettleWant = false;
    if (typeof openAdminSheet === 'function') openAdminSheet();
    if (typeof admKey === 'function' && admKey()) { try { admTab('pact'); } catch (e) {} }
    else setToast(' 제휴 — 관리자 키를 넣으면 바로 열립니다.');
  } catch (e2) {}
  return true;
}
try { window.admPactRender = admPactRender; window.admPactCopy = admPactCopy; window.rkPactOpen = rkPactOpen; } catch (ePactX) {}
var RK_CTR = null, RK_CTR_NOW = '';
function rkCtrAll() {
  if (RK_CTR) return RK_CTR;
  var d = { docs: [], shell: { head: '', tail: '' } };
  try {
    var el = custE('rk-ctr-data');
    if (el && el.textContent) {
      var j = JSON.parse(el.textContent);
      if (j && j.docs && j.docs.length) d = j;
    }
  } catch (e) { d = { docs: [], shell: { head: '', tail: '' } }; }
  RK_CTR = d;
  return d;
}
function rkCtrDoc(id) {
  var ds = rkCtrAll().docs || [];
  for (var i = 0; i < ds.length; i++) { if (String(ds[i].id) === String(id)) return ds[i]; }
  return null;
}
try { window.rkCtrAll = rkCtrAll; window.rkCtrDoc = rkCtrDoc; } catch (eCtrX) {}
function rkCtrSection() {
  var ds = rkCtrAll().docs || [];
  if (!ds.length) return '';
  var h = '<div class="adm-pact-sec"><div class="adm-pact-sh"> 표준 계약서 3종 (출동기사 · 기업법인 · 물류회사) <i>전문 보기 · 복사 · 인쇄</i></div>'
    + '<div class="adm-ctr">'
    + '<div class="adm-ctr-warn"> 표준안이므로 체결 전 <b>안산시청(유상운송·관제 범위)</b> 및 <b>법률 검토</b>를 권장합니다.</div>';
  for (var i = 0; i < ds.length; i++) {
    var d = ds[i];
    h += '<div class="adm-ctr-item">'
      + '<b>' + admEsc(d.mark || '') + ' ' + admEsc(d.title) + '</b>'
      + '<span>' + admEsc(d.target || d.sub || '') + '</span>'
      + '<em>' + admEsc(d.no) + (d.pages ? ' · A4 ' + admEsc(String(d.pages)) + '쪽' : '') + '</em>'
      + '<div class="adm-ctr-btns">'
      + '<button type="button" class="v" onclick="admCtrMore(\'' + admEsc(d.id) + '\')"> 전문 보기</button>'
      + '<button type="button" class="c" onclick="admCtrCopy(\'' + admEsc(d.id) + '\')"> 전문 복사</button>'
      + '<button type="button" class="p" onclick="admCtrPrint(\'' + admEsc(d.id) + '\')"> 인쇄 · PDF 저장</button>'
      + '</div></div>';
  }
  h += '</div></div>';
  return h;
}
try { window.rkCtrSection = rkCtrSection; } catch (eCtrSec) {}
function admCtrRender(id) {
  var d = rkCtrDoc(id); if (!d) return;
  var box = custE('adm-ctr-sheet'); if (!box) return;
  RK_CTR_NOW = String(d.id);
  var tt = custE('adm-ctr-title'), mt = custE('adm-ctr-meta'), bd = custE('adm-ctr-body');
  if (tt) tt.textContent = d.title;
  if (mt) mt.innerHTML = ' ' + admEsc(d.no) + ' · ' + admEsc(d.sub || d.target || '') + (d.pages ? ' · A4 ' + admEsc(String(d.pages)) + '쪽' : '');
  if (bd) {
    bd.innerHTML = d.body || '';
    /* 표는 좁은 폰에서 옆으로 밀어 본다 */
    var tbs = bd.querySelectorAll('table'), i;
    for (i = 0; i < tbs.length; i++) {
      var tb = tbs[i];
      if (tb.parentNode && /adm-ctr-tw/.test(String(tb.parentNode.className || ''))) continue;
      var wr = document.createElement('div'); wr.className = 'adm-ctr-tw';
      tb.parentNode.insertBefore(wr, tb); wr.appendChild(tb);
    }
    bd.scrollTop = 0;
  }
  box.hidden = false;
  try { box.scrollTop = 0; } catch (eSc) {}
  /* v533 — 전문 보기 창도 「누른 그 순간」 히스토리 한 칸(폰 < 로 이 창만 닫힌다) */
  try { if (typeof rkHistPushOpen === 'function') rkHistPushOpen('adm-ctr-sheet'); } catch (eH) {}
  /* 표가 화면보다 넓으면 「옆으로 밀어 보세요」 안내를 붙인다 */
  var mark = function () {
    if (!bd) return;
    try {
      var ws = bd.querySelectorAll('.adm-ctr-tw'), i;
      for (i = 0; i < ws.length; i++) {
        var w = ws[i], tb = w.querySelector('table');
        if (!tb) continue;
        var need = tb.scrollWidth > w.clientWidth + 2;
        var nx = w.nextElementSibling, has = nx && /adm-ctr-swipe/.test(String(nx.className || ''));
        if (need && !has) {
          var p = document.createElement('p');
          p.className = 'adm-ctr-swipe';
          p.textContent = '← 표를 옆으로 밀면 오른쪽 칸까지 보입니다';
          if (w.nextSibling) { w.parentNode.insertBefore(p, w.nextSibling); } else { w.parentNode.appendChild(p); }
        } else if (!need && has) {
          nx.parentNode.removeChild(nx);
        }
      }
    } catch (eMk) {}
  };
  try { requestAnimationFrame(function () { setTimeout(mark, 40); }); } catch (eRa) { setTimeout(mark, 120); }
}
function admCtrMore(id) { admCtrRender(id); return true; }
function admCtrClose() {
  var b = custE('adm-ctr-sheet');
  if (b) b.hidden = true;
  try { if (typeof rkHistWithdraw === 'function') rkHistWithdraw('adm-ctr-sheet'); } catch (eHw) {}
  return true;
}
try { window.admCtrRender = admCtrRender; window.admCtrMore = admCtrMore; window.admCtrClose = admCtrClose; } catch (eCtrV) {}
function rkCtrFlat(t) { return String(t == null ? '' : t).replace(/[\s\u00a0]+/g, ' ').trim(); }
function rkCtrText(d) {
  var L = [], box = document.createElement('div');
  box.innerHTML = d.body || '';
  L.push(d.title);
  L.push('렉카연대 긴급출동 서비스 (사업자등록번호 348-12-03479, 대표 목인수)');
  L.push('문서번호 ' + d.no + ' · 시행일 2026. 12. 12.' + (d.sub ? ' · ' + d.sub : ''));
  L.push('');
  function table(tb) {
    var rows = tb.querySelectorAll('tr'), r, c;
    for (r = 0; r < rows.length; r++) {
      var cs = rows[r].querySelectorAll('th,td'), line = [];
      for (c = 0; c < cs.length; c++) { var v = rkCtrFlat(cs[c].textContent); if (v) line.push(v); }
      if (line.length) L.push(line.join(' | '));
    }
    L.push('');
  }
  function walk(el) {
    var kids = el.children, i;
    for (i = 0; i < kids.length; i++) {
      var k = kids[i], tg = k.tagName, cls = String(k.className || '');
      if (/\bpb\b/.test(cls)) continue;
      if (tg === 'H2') { L.push(''); L.push(/annex/.test(cls) ? '[' + rkCtrFlat(k.textContent) + ']' : rkCtrFlat(k.textContent)); continue; }
      if (tg === 'P') { var t = rkCtrFlat(k.textContent); if (t) L.push(t); continue; }
      if (tg === 'TABLE') { table(k); continue; }
      if (k.children.length) { walk(k); continue; }
      var t2 = rkCtrFlat(k.textContent);
      if (t2) L.push((/note/.test(cls) ? '▶ ' : '') + t2);
    }
  }
  walk(box);
  L.push('');
  L.push('렉카연대 긴급출동 서비스 · 대표전화 1599-4984');
  var out = [];
  for (var j = 0; j < L.length; j++) {
    if (L[j] === '' && out.length && out[out.length - 1] === '') continue;
    out.push(L[j]);
  }
  return out.join('\n');
}
function rkCtrCopyFallback(txt, title) {
  try {
    var ta = document.createElement('textarea');
    ta.value = txt; ta.style.position = 'fixed'; ta.style.left = '-9999px';
    document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
    setToast(' ' + title + ' 전문을 복사했습니다.');
  } catch (e) { setToast('복사가 막혔습니다. [ 전문 보기]에서 길게 눌러 복사해 주세요.'); }
}
function admCtrCopy(id) {
  var d = rkCtrDoc(id); if (!d) return false;
  var txt = rkCtrText(d);
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { setToast(' ' + d.title + ' 전문을 복사했습니다.'); },
        function () { rkCtrCopyFallback(txt, d.title); });
      return true;
    }
  } catch (e) {}
  rkCtrCopyFallback(txt, d.title);
  return true;
}
try { window.admCtrCopy = admCtrCopy; } catch (eCtrC) {}
function rkCtrPrintHtml(d) {
  var sh = rkCtrAll().shell || {};
  var head = String(sh.head || '').split('@@TITLE@@').join(d.title || '');
  var tail = String(sh.tail || '').split('@@DOC@@').join(JSON.stringify(d.doc || {}));
  return head + (d.body || '') + tail;
}
function admCtrPrint(id) {
  var d = rkCtrDoc(id); if (!d) return false;
  var html = d.html_print || (d.html_print = rkCtrPrintHtml(d));
  var w = null;
  try { w = window.open('', '_blank'); } catch (eW) { w = null; }
  if (w && w.document) {
    try {
      w.document.open();
      w.document.write(html);
      w.document.close();
      try { w.document.title = d.title; } catch (eT) {}
      try {
        w.addEventListener('afterprint', function () {
          setTimeout(function () { try { w.close(); } catch (eC) {} }, 1500);
        });
      } catch (eA) {}
      setTimeout(function () {
        try {
          w.focus();
          w.print();
          setToast(' 인쇄 창이 열렸습니다. "PDF로 저장"을 고르면 A4 그대로 저장됩니다.');
        } catch (e2) {
          try { w.close(); } catch (e3) {}
          rkCtrPrintFrame(d);
        }
      }, 700);
      return true;
    } catch (e4) { try { w.close(); } catch (e5) {} }
  }
  return rkCtrPrintFrame(d);   /* 팝업이 막히면 화면 밖 iframe 로 */
}
function rkCtrPrintFrame(d) {
  var host = custE('adm-ctr-printhost');
  if (!host) {
    host = document.createElement('div');
    host.id = 'adm-ctr-printhost';
    host.setAttribute('aria-hidden', 'true');
    document.body.appendChild(host);
  }
  host.innerHTML = '';
  var f = document.createElement('iframe');
  f.setAttribute('title', d.title + ' A4 인쇄');
  f.setAttribute('aria-hidden', 'true');
  host.appendChild(f);
  try {
    var doc = f.contentWindow.document;
    doc.open(); doc.write(d.html_print || rkCtrPrintHtml(d)); doc.close();
  } catch (e) { setToast(' 인쇄 준비를 못 했습니다. [ 전문 복사]로 붙여 넣어 주세요.'); return false; }
  var done = false;
  var go = function () {
    if (done) return;
    done = true;
    try {
      f.contentWindow.focus();
      f.contentWindow.print();
      setToast(' 인쇄 창이 열렸습니다. "PDF로 저장"을 고르면 A4 그대로 저장됩니다.');
    } catch (e2) {
      setToast(' 이 화면에서는 인쇄 창이 안 열립니다. 크롬에서 열어 다시 눌러 주세요.');
    }
  };
  try { f.onload = function () { setTimeout(go, 250); }; } catch (eL) {}
  setTimeout(go, 900);
  return true;
}
try { window.admCtrPrint = admCtrPrint; window.rkCtrPrintFrame = rkCtrPrintFrame; window.rkCtrPrintHtml = rkCtrPrintHtml; window.rkCtrText = rkCtrText; } catch (eCtrP) {}
var ADM_SYS_LINKS = [
  { k: '24시 앱 소스', url: 'https://github.com/mokis6440-hue/rekka-24h', note: 'index.html · sw.js · privacy/terms · 이미지' },
  { k: '공식 홈페이지 소스', url: 'https://github.com/mokis6440-hue/mokis6440-hue.github.io', note: '공식 도메인 rekka24h.kr · 검색 소유확인 · 사이트맵' },
  { k: 'Cloudflare Workers', url: 'https://dash.cloudflare.com', note: 'rekka-ai-proxy(레키·공용 디렉토리) · rekka-fleet(관제·ERP·정산·명부)' },
  { k: 'Google Play Console', url: 'https://play.google.com/console', note: 'kr.rekka24h.app · 업데이트 제출·비공개 테스트' }
];
function admSysRender(list) {
  var el = list || custE('adm-list');
  if (!el) return;
  var lk = '';
  for (var i = 0; i < ADM_SYS_LINKS.length; i++) {
    lk += '<div class="adm-sys-row"><b>' + admEsc(ADM_SYS_LINKS[i].k) + '</b>'
      + '<a href="' + ADM_SYS_LINKS[i].url + '" target="_blank" rel="noopener">' + admEsc(ADM_SYS_LINKS[i].url.replace('https://', '')) + '</a>'
      + '<span>' + admEsc(ADM_SYS_LINKS[i].note) + '</span></div>';
  }
  el.innerHTML =
      '<div class="adm-fb-card" style="margin-bottom:8px;padding:10px 11px;border:1.4px solid #7dd3fc;border-radius:13px;background-image:linear-gradient(180deg,#f0f9ff,#e0f2fe);">'
    + '<div style="display:flex;align-items:center;gap:6px;"><b style="font-size:12.5px;font-weight:900;color:#0c4a6e;">손님 개선·피드백 (최근 30건)</b>'
    + '<span style="flex:1 1 auto;"></span>'
    + '<button type="button" onclick="rkFbAdminList()" style="padding:4px 9px;border:1px solid #bae6fd;border-radius:999px;background:#fff;color:#0369a1;font-family:inherit;font-size:10.5px;font-weight:900;cursor:pointer;">새로고침</button></div>'
    + '<div id="adm-fb-list" style="margin-top:5px;max-height:260px;overflow-y:auto;"></div>'
    + '<p style="margin:6px 2px 0;font-size:10px;font-weight:800;color:#0369a1;line-height:1.45;">대문 20번 [개선·피드백 관리]로 들어온 손님 글입니다. 전송 즉시 저장되고 같은 내용이 10분 감시(오타·미인식 자동개선)에도 함께 갑니다.</p>'
    + '</div>'
    + '<div class="adm-sys">'
    + '<div class="adm-sys-hero"><b> 프로그램 구조 · 업데이트 방법</b>'
    + '<span>이 화면만 보면 다른 사람(레키 포함)에게 맡겨도 그대로 이어서 고칠 수 있게 정리했습니다. <b>비밀번호·API 키·토큰은 이 화면에 넣지 않습니다.</b></span></div>'

    + '<div class="adm-sys-sec"><div class="adm-sys-sh"> 소스·배포 구조</div>' + lk + '</div>'

    + '<div class="adm-sys-sec"><div class="adm-sys-sh"> 이든 없이 업데이트하는 순서</div>'
    + '<div class="adm-sys-step"><b>① 화면·기능 수정</b><span>GitHub <b>mokis6440-hue/rekka-24h</b> 저장소에서 <b>index.html</b> 을 고치고, <b>sw.js 의 CACHE = rekka-24h-vNNN</b> 숫자를 +1 로 올려 함께 커밋·푸시합니다. 푸시하면 GitHub Pages(웹)와 홈화면 앱은 <b>자동 반영</b>되고, 플레이스토어 앱은 다음 업데이트 제출 때 같은 화면이 들어갑니다.</span></div>'
    + '<div class="adm-sys-step"><b>② 서버(Cloudflare Worker) 수정</b><span>Cloudflare 대시보드 → Workers 에서 코드 편집 후 Deploy, 또는 내 PC에서 <b>wrangler deploy</b>. 바꿀 때는 <b>먼저 테스트용 경로</b>로 확인하고 본주소를 바꿉니다.</span></div>'
    + '<div class="adm-sys-step"><b>③ 비밀값(키·토큰)</b><span>키는 저장소·앱 화면에 넣지 않고 <b>Cloudflare Worker 의 Secret</b> 또는 내 PC의 <b>.secrets 폴더</b>에만 둡니다. 새 개발자에게는 키 값을 주지 않고 <b>저장소 권한만</b> 열어 주면 됩니다.</span></div>'
    + '<div class="adm-sys-step"><b>④ 다른 개발자·레키에 맡길 때</b><span>GitHub 저장소 <b>Collaborator</b> 로 초대하면 즉시 이어서 개발할 수 있습니다. 이 화면의 [ 구조·인수인계 복사]를 같이 보내면 설명 시간이 줄어듭니다.</span></div>'
    + '<div class="adm-sys-step"><b>⑤ 문제 생겼을 때 되돌리기</b><span>GitHub 커밋 기록에서 직전 정상 커밋을 확인해 되돌리기(revert)하면 화면이 원래대로 돌아옵니다. 서버는 Cloudflare 의 이전 버전(Deployments)으로 되돌립니다.</span></div></div>'

    + '<div class="adm-sys-sec"><div class="adm-sys-sh">신메뉴·기능 추가 풀세트 고정 순서 <span style="font-weight:800;color:#b3123a">(사장님 확정 · 이 순서를 바꾸지 않습니다)</span></div>'
    + '<div class="adm-sys-step"><b>1. 기능 구현</b><span>멀티앱 화면(20개 채널·안내 화면)과 <b>실행탭([▷ 바로 실행])</b>을 실제로 연결한다. 화면만 만들고 끝내지 않는다.</span></div>'
    + '<div class="adm-sys-step"><b>2. 레키 입력</b><span>Worker 두뇌 지침(<b>rekka-ai-proxy</b> /api/chat · /realtime-token)에 새 기능·정확한 화면 이름·주소를 심고, <b>레키 애니메이션·자막</b>까지 그 기능에 맞게 연결한다.</span></div>'
    + '<div class="adm-sys-step"><b>3. 설명서(사용탭) &amp; 신규 업데이트</b><span>사용탭 설명서 글·그림을 최신으로 맞추고, 앱 안 「신규 업데이트」에 이번 버전 내용을 올린다.</span></div>'
    + '<div class="adm-sys-step"><b>4. 영상·판플렛</b><span>신메뉴별 <b>10~15초 전용 클립</b>(<b>v16b</b> 내레이션+레키)을 제작해 <b>[영상·속보] 보드</b>에 등록(ON/OFF 편성)한다. 큰 업데이트가 <b>3~4개</b> 모이면 <b>올인원 대표 본편</b>을 리뉴얼하고, 같은 내용으로 <b>최신 판플렛</b>(고해상도 PNG 세로형·가로형 + PDF, downloads/)을 제작해 눈으로 검수한다.</span></div>'
    + '<div class="adm-sys-step"><b>5. 공식 홈페이지 · 앱 · 연관 채널 전체 반영</b><span><b>rekka24h.kr</b>(mokis6440-hue.github.io) 홈페이지, 24시 앱 판플렛·홍보 보드, 유튜브·블로그까지 같은 내용으로 맞춘다. 홈페이지·앱 소개는 <b>쉬운 고객 혜택 설명 + 작은 기술 스택 태그</b>(예: WebRTC 초저지연 · Vision AI · ITS OpenAPI)를 한 줄로 함께 적는다.</span></div>'
    + '<div class="adm-sys-step"><b>6. 실사용 테스트 &amp; 오류·버그 0건 검증 후 최종 보고</b><span>폰(393×852)·PC(1280×800)에서 실제로 눌러 보고 콘솔 오류 0건을 확인한 뒤에 최종 보고한다. 중간에 완료처럼 보고하지 않는다.</span></div></div>'

    + '<div class="adm-sys-sec"><div class="adm-sys-sh">영구 기본 원칙 <span style="font-weight:800;color:#b3123a">(사장님 확정 · 모든 메뉴 공통)</span></div>'
    + '<div class="adm-sys-step"><b>모든 메뉴·모든 화면에 레키 상시 탑재</b><span>대문·20개 메뉴·안내 화면·관리자·원링크·전국 관제·통합 2분할·이용안내까지 <b>어느 화면을 열어도 화면을 나가지 않고</b> 바로 레키에게 말로 묻고 시킬 수 있어야 한다(화면 공통 <b>[레키]</b> 단추). 새 메뉴를 추가할 때도 이 단추가 자동으로 따라붙게 만들고, <b>하단 알약·버튼과 겹치지 않는 자리</b>인지 폰(393)·PC(1280)·와이드TV(1920)에서 확인한다.</span></div>'
    + '<div class="adm-sys-step"><b>창을 닫으면 무조건 새 대문</b><span>실행 창(시트·모달)을 ✕·&lt;·Esc 어느 경로로 닫아도 열린 창이 없으면 <b>새 대문(#rk-gate)</b>으로 돌아온다. 옛 화면(#page1)이 드러나면 안 된다 — 개별 창마다 붙이지 않고 <b>공통 감시</b>로 처리한다.</span></div></div>'
    + '<div class="adm-sys-sec"><div class="adm-sys-sh"> 꼭 지켜야 할 것</div>'
    + '<div class="adm-sys-warn">• 비밀번호·API 키·토큰·DISPATCH_KEY 실제 값은 앱 화면·깃허브·문서 어디에도 적지 않습니다.<br>'
    + '• 관리자 PIN 은 이 화면에 적지 않습니다(사장님만 보관).<br>'
    + '• 고객 개인정보(계좌·연락처)는 공용 목록·홍보 페이지에 올라가지 않도록 지금처럼 따로 보관합니다.</div></div>'

    + '<div class="adm-sys-acts"><button type="button" onclick="admSysCopy()"> 프로그램 구조·인수인계 복사</button></div>'
    + '<p class="adm-sys-note"> 이 화면은 프로그램 구조 안내 + 손님 개선·피드백 목록을 보여 줍니다.</p>'
    + '</div>';
  try { rkFbAdminList(custE('adm-fb-list')); } catch (eFb) {}
}
function admSysText() {
  var L = ['[렉카연대 24시 앱 — 프로그램 구조 · 인수인계]', '기준 ' + admMngStamp(), '', '■ 소스·배포']; 
  for (var i = 0; i < ADM_SYS_LINKS.length; i++) L.push('· ' + ADM_SYS_LINKS[i].k + ' — ' + ADM_SYS_LINKS[i].url + ' (' + ADM_SYS_LINKS[i].note + ')');
  L.push('', '■ 영구 기본 원칙 (사장님 확정)',
    '· 모든 메뉴·모든 화면에 레키 상시 탑재 — 화면을 나가지 않고 [레키] 단추로 바로 말로 명령·질문',
    '· 실행 창을 닫으면 열린 창이 없을 때 무조건 새 대문(#rk-gate)으로 복귀 — 옛 화면(#page1) 노출 금지',
    '· 4분할 모니터(2×2)는 확장해도 네 칸이 똑같은 크기로 화면을 꽉 채운다(폰·PC·와이드TV 공통)');
  L.push('', '■ 신메뉴·기능 추가 풀세트 고정 순서 (사장님 확정)',
    '1) 기능 구현 — 멀티앱 화면 · 실행탭([바로 실행]) 연결',
    '2) 레키 입력 — Worker 두뇌 지침(rekka-ai-proxy /api/chat · /realtime-token) + 레키 애니메이션·자막',
    '3) 설명서(사용탭) & 신규 업데이트 반영',
    '4) 영상·판플렛 — 신메뉴별 10~15초 전용 클립(v16b 내레이션+레키) 제작 → [영상·속보] 보드에 등록(ON/OFF 편성), 큰 업데이트 3~4개 모이면 올인원 대표 본편 리뉴얼, 최신 판플렛(고해상도 PNG 세로·가로 + PDF, downloads/) 제작·검수',
    '5) 공식 홈페이지(rekka24h.kr) · 앱 · 연관 채널 전체 반영 (쉬운 말 + 작은 기술 스택 태그)',
    '6) 실사용 테스트 & 오류·버그 0건 검증 후 최종 보고');
  L.push('', '■ 업데이트 순서',
    '1) 화면·기능: GitHub rekka-24h 저장소에서 index.html 수정 → sw.js CACHE 버전 +1(rekka-24h-vNNN) → 커밋·푸시(웹·홈화면 앱 자동 반영, 플레이스토어 앱은 다음 제출 때 반영)',
    '2) 서버: Cloudflare Workers 대시보드에서 편집·Deploy 또는 wrangler deploy (rekka-ai-proxy · rekka-fleet)',
    '3) 비밀값: 저장소·앱에 넣지 않고 Cloudflare Worker Secret 또는 PC의 .secrets 폴더에만 보관',
    '4) 인수인계: GitHub 저장소 Collaborator 초대 → 저장소 권한만으로 바로 개발 가능(키 값은 전달하지 않음)',
    '5) 되돌리기: GitHub 커밋 revert / Cloudflare Deployments 이전 버전',
    '', '■ 보안',
    '· 비밀번호·API 키·토큰·DISPATCH_KEY 실제 값을 문서·화면·깃허브에 적지 않습니다.',
    '· 관리자 PIN 은 사장님만 보관합니다.', '');
  L.push('문의 렉카연대 1599-4984');
  return L.join('\n');
}
function admSysCopy() {
  var txt = admSysText();
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { setToast(' 프로그램 구조·인수인계를 복사했습니다.'); },
        function () { admMngCopyFallback(txt); });
      return;
    }
  } catch (e) {}
  admMngCopyFallback(txt);
}
function rkSysOpen() {
  try {
    window._rkAdminWant = 'sys';
    window._rkSettleWant = false;
    if (typeof openAdminSheet === 'function') openAdminSheet();
    if (typeof admKey === 'function' && admKey()) { try { admTab('sys'); } catch (e) {} }
    else setToast(' 프로그램 — 관리자 키를 넣으면 바로 열립니다.');
  } catch (e2) {}
  return true;
}
try { window.admSysRender = admSysRender; window.admSysCopy = admSysCopy; window.rkSysOpen = rkSysOpen; } catch (eSysX) {}
var RK_FLEET_BASE = 'https://rekka-fleet.mokis6440.workers.dev';
var ADM_FLS_NM = { car: ' 차량', scene: ' 현장', etc: ' 기타' };
var admSet = { sub: 'pay', rows: [], stl: {}, prt: [], open: {}, err: '', busy: false, lastPay: null, listEl: null, acctOpen: false, at: 0, disp: [], comp: [] };
function admStlWon(v) {
  var n2 = Math.round(Number(v || 0));
  if (!isFinite(n2)) n2 = 0;
  return n2.toLocaleString('ko-KR') + '원';
}
function admStlNum(id) {
  var e = document.getElementById(id);
  if (!e) return 0;
  var v = Number(String(e.value == null ? '' : e.value).replace(/[^0-9.]/g, ''));
  return isFinite(v) ? v : 0;
}
function admStlKey(r) { return String((r && r.code) || '') + ':' + String((r && r.id) || ''); }
function admStlRec(r) { return admSet.stl[admStlKey(r)] || {}; }
function admPhotoBox(comp, no, photos, uid) {
  var c = String(comp || '').replace(/[^A-Za-z0-9_-]/g, '');
  var nn = String(no || '').replace(/\s+/g, '');
  if (!c || !nn) return '';
  var list = photos || [], h = '', i, it, sl;
  h += '<div class="adm-ph" id="' + admEsc2(uid) + '">';
  if (list.length) {
    for (i = 0; i < list.length; i++) {
      it = list[i] || {};
      sl = String(it.slot || '').replace(/[^a-z]/g, '');
      if (it.thumb) {
        h += '<img src="' + it.thumb + '" alt="' + admEsc2(ADM_FLS_NM[sl] || '현장 사진') + '" loading="lazy" onclick="admPhotoOpen(\'' + admEsc2(c) + '\',\'' + admEsc2(nn) + '\',\'' + admEsc2(sl) + '\')">';
      } else {
        h += '<span style="display:inline-block;padding:4px 7px;border:1px solid #cbd5e1;border-radius:8px;background:#f8fafc;">' + admEsc2(ADM_FLS_NM[sl] || '사진') + ' </span>';
      }
    }
    h += '<span>' + list.length + '장 · 누르면 크게</span>';
  } else {
    h += '<span> 올라온 현장 사진 없음</span>';
  }
  h += '</div>';
  return h;
}
function admEsc2(v) {
  return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function admPhotoFetch(comp, no, uid) {
  var c = String(comp || '').replace(/[^A-Za-z0-9_-]/g, '');
  var nn = String(no || '').replace(/\s+/g, '');
  var box = document.getElementById(uid || '');
  if (!c || !nn) { try { setToast('회사코드·차량번호가 없어 사진을 찾지 못했습니다.'); } catch (e) {} return; }
  if (box) box.innerHTML = '<span> 사진 확인 중…</span>';
  fetch(RK_FLEET_BASE + '/api/fleet/photo?list=1&key=' + encodeURIComponent(admKey()) + '&comp=' + encodeURIComponent(c) + '&no=' + encodeURIComponent(nn), { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) {
      if (!box) return;
      var list = (j && j.ok && j.photos) ? j.photos : [];
      box.innerHTML = admPhotoBox(c, nn, list, uid).replace(/^<div class="adm-ph"[^>]*>/, '').replace(/<\/div>$/, '');
      if (!list.length) { try { setToast('아직 이 차량에서 올라온 현장 사진이 없습니다.'); } catch (e) {} }
    })['catch'](function () { if (box) box.innerHTML = '<span>사진을 불러오지 못했습니다.</span>'; });
}
function admPhotoOpen(comp, no, slot) {
  var url = RK_FLEET_BASE + '/api/fleet/photo?key=' + encodeURIComponent(admKey())
    + '&comp=' + encodeURIComponent(comp) + '&no=' + encodeURIComponent(no)
    + (slot ? ('&slot=' + encodeURIComponent(slot)) : '');
  fetch(url, { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) {
      var p = (j && j.ok && j.photos && j.photos[0]) || null;
      if (!p || !p.url) { try { setToast('사진을 불러오지 못했습니다.'); } catch (e) {} return; }
      admPhotoShow(p.url, (ADM_FLS_NM[p.slot] || '현장 사진') + (p.at ? ' · ' + p.at : '') + (p.note ? ' · ' + p.note : ''));
    })['catch'](function () { try { setToast('인터넷 연결을 확인해 주세요.'); } catch (e) {} });
}
function admPhotoShow(src, cap) {
  try { var old = document.getElementById('adm-phbig'); if (old && old.parentNode) old.parentNode.removeChild(old); } catch (e) {}
  var d = document.createElement('div');
  d.className = 'adm-phbig';
  d.id = 'adm-phbig';
  d.innerHTML = '<button type="button" aria-label="사진 닫기" onclick="admPhotoHide()"><svg class="rk-ico" width="18" height="18" aria-hidden="true" focusable="false"><use href="#i-x"/></svg></button>'
    + '<img src="' + src + '" alt="현장 사진 크게 보기"><span class="cap">' + admEsc2(cap || '') + '</span>';
  d.onclick = function (ev) { if (ev && ev.target === d) admPhotoHide(); };
  document.body.appendChild(d);
}
function admPhotoHide() { try { var d = document.getElementById('adm-phbig'); if (d && d.parentNode) d.parentNode.removeChild(d); } catch (e) {} }
function admSettleRender(list, force) {
  if (!list) return;
  admSet.listEl = list;
  if (!admKey()) return;
  /* 같은 자료를 탭 전환마다 다시 당기면 서버(KV) 목록 호출이 쌓인다 — 45초는 저장해 둔 것을 그린다 */
  if (!force && admSet.at && (Date.now() - admSet.at) < 45000 && admSet.rows && admSet.rows.length) {
    admSettlePaint();
    return;
  }
  list.innerHTML = '<div style="padding:16px;text-align:center;color:#64748b;font-weight:800;font-size:12px;"> 정산 자료를 불러오는 중…</div>';
  admSettleLoad(function () { admSet.at = Date.now(); admSettlePaint(); });
}
function admSettleLoad(cb) {
  var k = admKey();
  if (!k) { cb(); return; }
  var get = function (p) {
    return fetch(RK_FLEET_BASE + p, { cache: 'no-store' })
      .then(function (r) {
        if (r.status === 401 || r.status === 403) { try { admExpire(); } catch (e) {} return null; }
        return r.ok ? r.json() : null;
      })
      .then(function (j) { return j; })
      ['catch'](function () { return null; });
  };
  var kw = '&key=' + encodeURIComponent(k);
  Promise.all([
    get('/api/dispatch/list?kind=dispatch&limit=100' + kw),
    get('/api/dispatch/list?kind=complete&limit=100' + kw),
    get('/api/settle/list' + '?key=' + encodeURIComponent(k)),
    get('/api/partner/list' + '?key=' + encodeURIComponent(k))
  ]).then(function (a) {
    var st = {}, i, x;
    var sl = (a[2] && a[2].items) || [];
    for (i = 0; i < sl.length; i++) {
      x = sl[i] || {};
      if (x.id) st[String(x.code || '') + ':' + x.id] = x;
    }
    /* 서버 목록이 늦게 반영될 수 있으니 방금 저장·결재한 건은 그대로 유지한다 */
    for (var kk in admSet.stl) { if (admSet.stl[kk] && !st[kk]) st[kk] = admSet.stl[kk]; }
    admSet.stl = st;
    admSet.disp = (a[0] && a[0].items) || [];
    admSet.comp = (a[1] && a[1].items) || [];
    admSet.prt = (a[3] && a[3].items) || [];
    admSet.err = (a[0] || admSet.disp.length) ? '' : '정산 자료를 불러오지 못했습니다.';
    admSet.rows = admSettleRows();
    cb();
  });
}
function admSettleRows() {
  var seen = {}, out = [], i, d, key, arr;
  arr = admSet.disp || [];
  for (i = 0; i < arr.length; i++) {
    d = arr[i] || {};
    if (!d.id) continue;
    key = String(d.company_code || '') + ':' + d.id;
    if (seen[key]) continue;
    seen[key] = 1;
    out.push({ id: String(d.id), code: String(d.company_code || ''), company: d.company || '',
      no: d.vehicle_no || '', driver: d.driver || '', phone: d.phone || '',
      date: d.at || d.saved_at || '', service: d.service || d.symptom || '출동', status: d.status || '', kind: 'disp' });
  }
  arr = admSet.comp || [];
  for (i = 0; i < arr.length; i++) {
    d = arr[i] || {};
    if (!d.id) continue;
    var cid = 'C-' + String(d.id);
    key = String(d.company_code || '') + ':' + cid;
    if (seen[key]) continue;
    seen[key] = 1;
    out.push({ id: cid, code: String(d.company_code || ''), company: d.company || '',
      no: d.vehicle_no || '', driver: d.driver || '', phone: d.phone || '',
      date: d.at || d.saved_at || '', service: d.service || '출동완료', status: 'completed', kind: 'complete' });
  }
  out.sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
  return out;
}
function admStlBankOf(r) {
  var a = admSet.prt || [], i, p;
  if (!r) return null;
  var no = String(r.no || '').replace(/[\s.\-]/g, '').toUpperCase();
  var tel = String(r.phone || '').replace(/[^0-9]/g, '');
  for (i = 0; i < a.length; i++) {
    p = a[i] || {};
    var pno = String(p.truck || p.vehicleNo || '').replace(/[\s.\-]/g, '').toUpperCase();
    var ptel = String(p.tel || p.mobile || '').replace(/[^0-9]/g, '');
    if (no && pno && pno === no) return p;
    if (tel && ptel && ptel === tel) return p;
  }
  return null;
}
function admStlGroupSums(rows) {
  var o = { cnt: 0, supply: 0, vat: 0, total: 0, paidChg: 0, gross: 0, feeWon: 0, net: 0, paidPay: 0, nPaidChg: 0, nPaidPay: 0 };
  rows.forEach(function (r) {
    var st = admStlRec(r);
    o.cnt++;
    o.supply += Number(st.supply || 0);
    o.vat += Number(st.vat || 0);
    o.total += Number(st.total || 0);
    o.gross += Number(st.gross || 0);
    o.feeWon += Number(st.fee_won || 0);
    o.net += Number(st.net || 0);
    if (st.paid_charge) { o.paidChg += Number(st.total || 0); o.nPaidChg++; }
    if (st.paid_pay) { o.paidPay += Number(st.net || 0); o.nPaidPay++; }
  });
  return o;
}
function admSettlePaint() {
  var list = admSet.listEl;
  if (!list) return;
  var sub = admSet.sub === 'charge' ? 'charge' : 'pay';
  var rows = admSet.rows || [];
  var all = admStlGroupSums(rows);
  var h = '';
  h += '<div class="adm-stl-sub">'
    + '<button type="button" class="' + (sub === 'charge' ? 'on' : '') + '" onclick="admSetSub(\'charge\')"> 업체별 정산(청구)</button>'
    + '<button type="button" class="' + (sub === 'pay' ? 'on' : '') + '" onclick="admSetSub(\'pay\')"> 기사별 정산(지급)</button>'
    + '</div>';
  if (sub === 'charge') {
    h += '<div class="adm-stl-sum">'
      + '<i> 건수 ' + all.cnt + '</i>'
      + '<i>공급가 ' + admStlWon(all.supply) + '</i>'
      + '<i>부가세 ' + admStlWon(all.vat) + '</i>'
      + '<i>청구 합계 ' + admStlWon(all.total) + '</i>'
      + '<i class="g">입금완료 ' + admStlWon(all.paidChg) + ' (' + all.nPaidChg + ')</i>'
      + '<i class="r">미수금 ' + admStlWon(Math.max(0, all.total - all.paidChg)) + ' (' + (all.cnt - all.nPaidChg) + ')</i>'
      + '</div>';
  } else {
    h += '<div class="adm-stl-sum">'
      + '<i> 건수 ' + all.cnt + '</i>'
      + '<i>지급액 ' + admStlWon(all.gross) + '</i>'
      + '<i>수수료 ' + admStlWon(all.feeWon) + '</i>'
      + '<i class="g">실지급 ' + admStlWon(all.net) + '</i>'
      + '<i class="g">지급완료 ' + admStlWon(all.paidPay) + ' (' + all.nPaidPay + ')</i>'
      + '<i class="r">미지급 ' + (all.cnt - all.nPaidPay) + '건</i>'
      + '</div>';
  }
  h += '<div class="adm-stl-note"> 실제 은행 이체·홈택스 자동 전송은 하지 않습니다. 여기서는 <b>청구·지급 금액 계산과 기록</b>, <b>기사님 화면 정산 완료 알림</b>, <b>문자·메일 창 연결</b>까지 합니다. 계좌번호를 눌러 복사해 은행 앱에서 입금하세요.</div>';

  if (admSet.lastPay && admSet.lastPay.settle) {
    var lp = admSet.lastPay;
    h += '<div class="adm-stl-done">'
      + '<b> 지급완료(결재) — 기사님 화면에 정산 완료 알림이 떴습니다</b>'
      + '<span>' + admEsc2(admStlMsg(lp.settle, lp.row)) + '</span>'
      + '<div class="acts">'
      + '<button type="button" class="sms" onclick="admStlSendSms()"> 기사님께 문자 보내기</button>'
      + '<button type="button" class="mail" onclick="admStlSendMail()"> 이메일로 보내기</button>'
      + '</div></div>';
  }

  if (!rows.length) {
    h += '<div style="padding:18px 12px;border:1.5px dashed #cbd5e1;border-radius:12px;background:#f8fafc;text-align:center;color:#64748b;font-weight:800;font-size:12px;line-height:1.7;">'
      + '아직 정산할 출동·배차 건이 없습니다.<br>법인·물류 배차나 기사님 현장 완료 보고가 쌓이면 여기에 자동으로 나타납니다.'
      + '</div>';
  } else {
    /* 묶음 — 업체(회사코드) 또는 기사(회사코드+차량번호) */
    var groups = {}, order = [], r2, gk;
    for (var i = 0; i < rows.length; i++) {
      r2 = rows[i];
      gk = (sub === 'charge') ? String(r2.code || '-') : (String(r2.code || '-') + '|' + String(r2.no || '-'));
      if (!groups[gk]) { groups[gk] = []; order.push(gk); }
      groups[gk].push(r2);
    }
    for (var gi = 0; gi < order.length; gi++) {
      h += admStlGroupHtml(order[gi], groups[order[gi]], sub);
    }
  }

  /*  이메일 ·  계좌 등록 현황 — 출동업체 등록에서 모인 정보 */
  var pl = admSet.prt || [], bankRows = '', pi, pp;
  for (pi = 0; pi < pl.length; pi++) {
    pp = pl[pi] || {};
    if (!(pp.bank || pp.acct_no || pp.email)) continue;
    bankRows += '<div style="padding:7px 9px;border:1px solid #e2e8f0;border-radius:9px;background:#fff;margin-bottom:4px;">'
      + '<b style="font-size:12px;color:#0f172a;">' + admEsc2(pp.name || pp.truck || '업체') + '</b>'
      + (pp.truck ? ' <span style="font-size:10.5px;color:#64748b;font-weight:800;">' + admEsc2(pp.truck) + '</span>' : '')
      + (pp.bank || pp.acct_no ? '<div style="margin-top:3px;font-size:11.5px;font-weight:800;color:#0b5570;"> ' + admEsc2((pp.acct_type ? pp.acct_type + ' · ' : '') + (pp.bank || '') + ' ' + (pp.acct_no || '') + (pp.acct_owner ? ' (예금주 ' + pp.acct_owner + ')' : '')) + (pp.acct_no ? ' <button type="button" onclick="admStlCopy(\'' + admEsc2(String(pp.acct_no).replace(/[^0-9-]/g, '')) + '\')" style="padding:2px 6px;border:1px solid #93c5fd;border-radius:6px;background:#eff6ff;font-family:inherit;font-size:10px;font-weight:900;color:#1d4ed8;cursor:pointer;">복사</button>' : '') + '</div>' : '')
      + (pp.email ? '<div style="margin-top:2px;font-size:11px;font-weight:700;color:#7e22ce;"> ' + admEsc2(pp.email) + '</div>' : '')
      + '</div>';
  }
  h += '<div style="margin-top:8px;">'
    + '<button type="button" onclick="admSetAcct()" style="width:100%;padding:9px;border:1.3px solid #cbd5e1;border-radius:10px;background:#f8fafc;font-family:inherit;font-size:11.5px;font-weight:900;color:#334155;cursor:pointer;">'
    + (admSet.acctOpen ? '▲  이메일· 계좌 등록 현황 접기' : '▼  이메일· 계좌 등록 현황 (' + (bankRows ? '등록 ' + (bankRows.match(/<b /g) || []).length + '곳' : '없음') + ')')
    + '</button>'
    + (admSet.acctOpen ? ('<div style="margin-top:6px;">' + (bankRows || '<div style="padding:10px;text-align:center;color:#94a3b8;font-weight:800;font-size:11.5px;">아직 이메일·계좌를 넣은 출동업체가 없습니다. [ 출동업체] 탭 등록 화면에서 넣을 수 있습니다.</div>') + '</div>') : '')
    + '</div>';

  list.innerHTML = h;
}
function admStlGroupHtml(gk, rows, sub) {
  var sum = admStlGroupSums(rows);
  var open = !!admSet.open[gk];
  var h = '';
  var title, sub2;
  if (sub === 'charge') {
    title = ' ' + admEsc2((rows[0] && rows[0].company) || (rows[0] && rows[0].code) || '회사');
    sub2 = sum.cnt + '건 · 청구 ' + admStlWon(sum.total) + ' · 입금완료 ' + sum.nPaidChg + ' / 미수 ' + (sum.cnt - sum.nPaidChg);
  } else {
    title = ' ' + admEsc2((rows[0] && rows[0].no) || '차량') + ((rows[0] && rows[0].driver) ? ' · ' + admEsc2(rows[0].driver) : '');
    sub2 = sum.cnt + '건 · 실지급 ' + admStlWon(sum.net) + ' · 지급완료 ' + sum.nPaidPay + ' / 미지급 ' + (sum.cnt - sum.nPaidPay);
  }
  h += '<div class="adm-stl-g">';
  h += '<div class="adm-stl-gh"><div class="gh-col"><b>' + title + '</b><span>' + admEsc2(sub2) + '</span></div>'
    + '<button type="button" class="tog" onclick="admSetToggle(\'' + admEsc2(gk) + '\')">' + (open ? '접기' : '펼치기') + '</button></div>';
  if (sub === 'pay') {
    var b = admStlBankOf(rows[0]);
    if (b && (b.bank || b.acct_no || b.email)) {
      h += '<div class="adm-stl-bank"> ' + admEsc2((b.acct_type ? b.acct_type + ' · ' : '') + (b.bank || '') + ' ' + (b.acct_no || '') + (b.acct_owner ? ' (예금주 ' + b.acct_owner + ')' : ''))
        + (b.acct_no ? ' <button type="button" onclick="admStlCopy(\'' + admEsc2(String(b.acct_no).replace(/[^0-9-]/g, '')) + '\')"> 계좌 복사</button>' : '')
        + (b.email ? '<br> ' + admEsc2(b.email) : '')
        + (b.tel ? ' ·  ' + admEsc2(b.tel) : '')
        + '</div>';
    } else {
      h += '<div class="adm-stl-bank" style="color:#94a3b8;"> 계좌 미등록 — [ 출동업체] 탭에서 사업자/일반 계좌를 넣으면 여기서 바로 복사해 입금할 수 있습니다.'
        + (rows[0] && rows[0].phone ? (' ·  ' + admEsc2(rows[0].phone)) : '') + '</div>';
    }
  }
  if (open) {
    for (var i = 0; i < rows.length; i++) {
      var idx = (admSet.rows || []).indexOf(rows[i]);
      h += (sub === 'charge') ? admStlChgRowHtml(idx, rows[i]) : admStlPayRowHtml(idx, rows[i]);
      h += '<div class="adm-ph" id="adm-stl-ph-' + idx + '"><button type="button" onclick="admPhotoFetch(\'' + admEsc2(String(rows[i].code || '').replace(/[^A-Za-z0-9_-]/g, '')) + '\',\'' + admEsc2(String(rows[i].no || '').replace(/[^0-9A-Za-z가-힣]/g, '')) + '\',\'adm-stl-ph-' + idx + '\')" style="padding:6px 10px;border:1.2px solid #93c5fd;border-radius:8px;background:#eff6ff;color:#1d4ed8;font-family:inherit;font-size:10.5px;font-weight:900;cursor:pointer;"> 이 기사님 현장 사진 보기</button></div>';
    }
  }
  h += '</div>';
  return h;
}
function admStlPayRowHtml(i, r) {
  var st = admStlRec(r);
  var paid = !!(st && st.paid_pay);
  return '<div class="adm-stl-row">'
    + '<div class="adm-stl-top"><span>' + admEsc2(String(r.date || '').slice(5, 16) || '-') + '</span>'
    + '<em>' + admEsc2(r.service || '출동') + '</em>'
    + '<i class="' + (paid ? 'ok' : '') + '">' + (paid ? '지급완료 ' + admEsc2(String(st.pay_at || '').slice(5, 16)) : '미지급') + '</i></div>'
    + '<div class="adm-stl-in">'
    + '<label>지급액(원)<input id="as-g-' + i + '" type="number" inputmode="numeric" value="' + Number(st.gross || 0) + '" oninput="admStlCalc(' + i + ')"></label>'
    + '<label>수수료(%)<input id="as-f-' + i + '" type="number" inputmode="decimal" step="0.1" value="' + Number(st.fee || 0) + '" oninput="admStlCalc(' + i + ')"></label>'
    + '<span class="adm-stl-net" id="as-n-' + i + '">' + admStlNetTx(st.gross, st.fee) + '</span>'
    + '</div>'
    + '<div class="adm-stl-act">'
    + '<button type="button" class="sv" onclick="admStlSave(' + i + ')"> 저장</button>'
    + (paid
      ? '<button type="button" class="undo" onclick="admStlUnpay(' + i + ')">↩ 지급완료 취소</button>'
      : '<button type="button" class="pay" onclick="admStlPay(' + i + ')"> 지급완료(결재)</button>')
    + '</div></div>';
}
function admStlChgRowHtml(i, r) {
  var st = admStlRec(r);
  var paid = !!(st && st.paid_charge);
  return '<div class="adm-stl-row">'
    + '<div class="adm-stl-top"><span>' + admEsc2(String(r.date || '').slice(5, 16) || '-') + '</span>'
    + '<em>' + admEsc2(r.service || '출동') + '</em>'
    + '<i class="' + (paid ? 'ok' : '') + '">' + (paid ? '입금완료 ' + admEsc2(String(st.charge_at || '').slice(5, 16)) : '미수') + '</i></div>'
    + '<div class="adm-stl-in">'
    + '<label>공급가(원)<input id="as-s-' + i + '" type="number" inputmode="numeric" value="' + Number(st.supply || 0) + '" oninput="admStlCalc(' + i + ')"></label>'
    + '<label class="chk" id="as-v-' + i + '">' + admStlVatTx(st.supply) + '</label>'
    + '</div>'
    + '<div class="adm-stl-act">'
    + '<button type="button" class="sv" onclick="admStlSave(' + i + ')"> 저장</button>'
    + (paid
      ? '<button type="button" class="undo" onclick="admStlUncharge(' + i + ')">↩ 입금완료 취소</button>'
      : '<button type="button" class="chg" onclick="admStlCharge(' + i + ')"> 입금완료</button>')
    + '</div></div>';
}
function admStlNetTx(gross, fee) {
  var g = Number(gross || 0), f = Math.min(100, Math.max(0, Number(fee || 0)));
  var feeW = Math.round(g * f / 100);
  return '실지급 ' + admStlWon(Math.max(0, g - feeW)) + (feeW ? ' (수수료 ' + admStlWon(feeW) + ' 공제)' : '');
}
function admStlVatTx(supply) {
  var sup = Number(supply || 0);
  var vat = Math.round(sup * 0.1);
  return '부가세 ' + admStlWon(vat) + '<br>합계 ' + admStlWon(sup + vat);
}
function admStlCalc(i) {
  var nEl = document.getElementById('as-n-' + i);
  if (nEl) nEl.textContent = admStlNetTx(admStlNum('as-g-' + i), admStlNum('as-f-' + i));
  var vEl = document.getElementById('as-v-' + i);
  if (vEl) vEl.innerHTML = admStlVatTx(admStlNum('as-s-' + i));
}
function admSetSub(w) {
  admSet.sub = (w === 'charge') ? 'charge' : 'pay';
  admSettlePaint();
}
function admSetToggle(gk) {
  admSet.open[gk] = !admSet.open[gk];
  admSettlePaint();
}
function admSetAcct() {
  admSet.acctOpen = !admSet.acctOpen;
  admSettlePaint();
}
function admStlCopy(txt) {
  var t = String(txt || '');
  if (!t) return;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t).then(function () {
        try { setToast(' ' + t + ' 복사했습니다. 은행 앱에서 입금하세요.'); } catch (e) {}
      }, function () { admStlCopy2(t); });
      return;
    }
  } catch (e) {}
  admStlCopy2(t);
}
function admStlCopy2(t) {
  try {
    var ta = document.createElement('textarea');
    ta.value = t; ta.style.position = 'fixed'; ta.style.left = '-9999px';
    document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
    try { setToast(' ' + t + ' 복사했습니다.'); } catch (e) {}
  } catch (e2) { try { setToast('복사가 막혔습니다. 길게 눌러 복사해 주세요.'); } catch (e3) {} }
}
function admStlSave(i, cb) {
  var r = (admSet.rows || [])[i];
  if (!r) { if (cb) cb(false); return; }
  var body = {
    key: admKey(), company_code: r.code, id: r.id, company: r.company || '',
    no: r.no || '', driver: r.driver || '', phone: r.phone || '',
    date: String(r.date || '').slice(0, 19), service: r.service || ''
  };
  if (admSet.sub === 'charge') body.supply = Math.round(admStlNum('as-s-' + i));
  else { body.gross = Math.round(admStlNum('as-g-' + i)); body.fee = admStlNum('as-f-' + i); }
  fetch(RK_FLEET_BASE + '/api/settle/save', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
    body: JSON.stringify(body)
  }).then(function (x) { return x.ok ? x.json() : null; })
    .then(function (j) {
      if (!j || !j.ok) {
        try { setToast(' 정산을 저장하지 못했습니다. 관리자 키를 확인해 주세요.'); } catch (e) {}
        if (cb) cb(false);
        return;
      }
      admSet.stl[admStlKey(r)] = j.settle;
      if (cb) cb(true, j.settle); else admSettlePaint();
    })['catch'](function () {
      try { setToast('인터넷 연결을 확인해 주세요.'); } catch (e) {}
      if (cb) cb(false);
    });
}
function admStlPay(i) {
  var r = (admSet.rows || [])[i];
  if (!r) return;
  admStlSave(i, function (ok) {
    if (!ok) return;
    fetch(RK_FLEET_BASE + '/api/settle/pay', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
      body: JSON.stringify({ key: admKey(), company_code: r.code, id: r.id, mode: 'pay', on: 1 })
    }).then(function (x) { return x.ok ? x.json() : null; })
      .then(function (j) {
        if (!j || !j.ok) { try { setToast(' 지급완료 처리를 하지 못했습니다.'); } catch (e) {} return; }
        admSet.stl[admStlKey(r)] = j.settle;
        admSet.lastPay = { settle: j.settle, row: r };
        admSettlePaint();
        admStlPayNotify(j.settle || {}, r);
      })['catch'](function () { try { setToast('인터넷 연결을 확인해 주세요.'); } catch (e) {} });
  });
}
function admStlCharge(i) {
  var r = (admSet.rows || [])[i];
  if (!r) return;
  admStlSave(i, function (ok) {
    if (!ok) return;
    fetch(RK_FLEET_BASE + '/api/settle/pay', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
      body: JSON.stringify({ key: admKey(), company_code: r.code, id: r.id, mode: 'charge', on: 1 })
    }).then(function (x) { return x.ok ? x.json() : null; })
      .then(function (j) {
        if (!j || !j.ok) { try { setToast(' 입금완료 처리를 하지 못했습니다.'); } catch (e) {} return; }
        admSet.stl[admStlKey(r)] = j.settle;
        admSettlePaint();
        try { setToast(' ' + (r.company || '업체') + ' 청구 ' + admStlWon((j.settle || {}).total) + ' 입금완료로 표시했습니다.'); } catch (e) {}
      })['catch'](function () { try { setToast('인터넷 연결을 확인해 주세요.'); } catch (e) {} });
  });
}
function admStlUnpay(i) {
  var r = (admSet.rows || [])[i];
  if (!r) return;
  fetch(RK_FLEET_BASE + '/api/settle/pay', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
    body: JSON.stringify({ key: admKey(), company_code: r.code, id: r.id, mode: 'pay', on: 0 })
  }).then(function (x) { return x.ok ? x.json() : null; }).then(function (j) {
    if (!j || !j.ok) return;
    admSet.stl[admStlKey(r)] = j.settle;
    admSet.lastPay = null;
    admSettlePaint();
    try { setToast('↩ 지급완료를 취소했습니다.'); } catch (e) {}
  })['catch'](function () {});
}
function admStlUncharge(i) {
  var r = (admSet.rows || [])[i];
  if (!r) return;
  fetch(RK_FLEET_BASE + '/api/settle/pay', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
    body: JSON.stringify({ key: admKey(), company_code: r.code, id: r.id, mode: 'charge', on: 0 })
  }).then(function (x) { return x.ok ? x.json() : null; }).then(function (j) {
    if (!j || !j.ok) return;
    admSet.stl[admStlKey(r)] = j.settle;
    admSettlePaint();
    try { setToast('↩ 입금완료를 취소했습니다.'); } catch (e) {}
  })['catch'](function () {});
}
function admStlMsg(rec, row) {
  var amt = Number((rec && rec.net) || 0);
  var drv = String((row && row.driver) || (rec && rec.driver) || '');
  return '[렉카연대] ' + (drv ? drv + ' 기사님, ' : '') + '정산액 ' + admStlWon(amt)
    + ' 입금(결재) 완료됐으니 세금계산서 발행 부탁드립니다. (공급받는자: 렉카연대 긴급출동 서비스 348-12-03479 · 품목: 긴급출동 용역)';
}
function admStlPayNotify(rec, row) {
  try { setToast(' ' + admStlWon((rec || {}).net) + ' 지급완료 — 기사님 화면에 정산 완료 알림이 떴습니다.'); } catch (e) {}
  var tel = String((row && row.phone) || (rec && rec.phone) || '').replace(/[^0-9]/g, '');
  var mobile = false;
  try { mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || ''); } catch (e2) {}
  if (mobile && tel) {
    /* 사장님 폰에서 기사님 번호로 문자 창이 바로 열린다(전송 버튼만 누르면 됨) */
    setTimeout(function () {
      try { location.href = 'sms:' + tel + '?body=' + encodeURIComponent(admStlMsg(rec, row)); } catch (e3) {}
    }, 650);
  }
}
function admStlSendSms() {
  var lp = admSet.lastPay;
  if (!lp) return;
  var tel = String((lp.row && lp.row.phone) || (lp.settle && lp.settle.phone) || '').replace(/[^0-9]/g, '');
  if (!tel) { try { setToast(' 기사님 연락처가 없습니다. [ 출동업체]에서 등록해 주세요.'); } catch (e) {} return; }
  try {
    var a = document.createElement('a');
    a.href = 'sms:' + tel + '?body=' + encodeURIComponent(admStlMsg(lp.settle, lp.row));
    document.body.appendChild(a); a.click(); a.remove();
    try { setToast(' ' + tel + ' 문자 창을 열었습니다. 전송 버튼만 눌러 주세요.'); } catch (e2) {}
  } catch (e3) {}
}
function admStlSendMail() {
  var lp = admSet.lastPay;
  if (!lp) return;
  var b = admStlBankOf(lp.row) || {};
  var to = String(b.email || '').trim();
  var subj = '[렉카연대] 정산액 입금(결재) 완료 — 세금계산서 발행 부탁드립니다';
  var body = admStlMsg(lp.settle, lp.row) + '\n\n공급받는자 사업자등록번호: 348-12-03479\n대표자: 목인수\n품목: 긴급출동 용역\n지급액(합계): ' + admStlWon((lp.settle || {}).net);
  try {
    var href = 'mailto:' + to + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body);
    var a = document.createElement('a');
    a.href = href;
    document.body.appendChild(a); a.click(); a.remove();
    try { setToast(to ? (' ' + to + ' 메일 창을 열었습니다.') : ' 메일 창을 열었습니다. 받는 사람에 기사님 이메일을 넣어 주세요.'); } catch (e2) {}
  } catch (e3) {}
}
try {
  window.admSettleRender = admSettleRender; window.admSetSub = admSetSub; window.admSetToggle = admSetToggle;
  window.admSetAcct = admSetAcct; window.admStlSave = admStlSave; window.admStlPay = admStlPay;
  window.admStlCharge = admStlCharge; window.admStlUnpay = admStlUnpay; window.admStlUncharge = admStlUncharge;
  window.admStlCalc = admStlCalc; window.admStlCopy = admStlCopy; window.admStlSendSms = admStlSendSms;
  window.admStlSendMail = admStlSendMail; window.admPhotoBox = admPhotoBox; window.admPhotoFetch = admPhotoFetch;
  window.admPhotoOpen = admPhotoOpen; window.admPhotoShow = admPhotoShow; window.admPhotoHide = admPhotoHide;
} catch (eW) {}
function openCustReg(voice) {
  var box = custE('customer-reg-sheet');
  if (!box) return false;
  rkVoiceTarget = 'cust';
  try { rkCloseOtherSheets(''); } catch (e) {}
  custBuildQuick();
  custBuildSyms();
  rkManualSet('cust', false);
  rkPhotoRender('cust');
  rkOcrShow('cust', false);
  var crs = custE('cr-ocr-sum'); if (crs) { crs.hidden = true; crs.innerHTML = ''; }
  custFillForm();
  custSymSync();
  custRenderMsg();
  try { custHistRender(); } catch (e) {}
  box.hidden = false;
  try { document.body.classList.add('cr-open', 'rg-open'); } catch (eCg0) {}
  try { document.body.classList.add('cr-open', 'rg-open'); } catch (eCg0) {}
  try { box.querySelector('.rg-card').scrollTop = 0; } catch (e) {}
  try { phGeoQuiet(function () { custRenderMsg(); }); } catch (e) {}
  custState('cr-state', '');
  custState('cr-sym-state', '');
  if (window.__rkStat) { try { window.__rkStat('custreg_open', '등록'); } catch (e) {} }
  if (voice) say('차량등록증을 준비해 주세요. 카메라로 찍으시거나 갤러리에서 사진을 골라 주시면 자동으로 입력됩니다.');
  return true;
}
function closeCustReg() {
  var box = custE('customer-reg-sheet');
  if (box) box.hidden = true;
  try { document.body.classList.remove('cr-open', 'rg-open'); } catch (e0) {}
}
var RK_OCR_CDN = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
var rkOcrWait = null, rkOcrBusy = false, rkOcrJob = 0, rkOcrTimer = null;
var RK_PH_KEY = {cust: 'rk_cust_photos_v1', partner: 'rk_prt_photos_v1'};
var RK_PH_MAX = 4, RK_PH_EDGE = 640, RK_PH_Q = 0.72;
var rkPhView = {kind: 'cust', i: 0};
function rkRegEl(kind, suf) { return custE((kind === 'partner' ? 'pt-' : 'cr-') + suf); }
function rkRegKindNow() {
  try { if (rkShown('customer-reg-sheet')) return 'cust'; } catch (e) {}
  try { if (rkShown('partner-reg-sheet')) return 'partner'; } catch (e) {}
  return '';
}
function rkRegState(kind, msg, err) { custState(kind === 'partner' ? 'pt-state' : 'cr-state', msg, err); }
function rkManualSet(kind, open) {
  var box = rkRegEl(kind, 'mpanel'), btn = rkRegEl(kind, 'mtoggle');
  if (!box || !btn) return;
  box.hidden = !open;
  btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  var t = btn.querySelector('.mt-txt');
  if (t) t.textContent = open ? '수동 입력 접기' : '수동으로 입력하기';
}
function rkManualToggle(kind) {
  var box = rkRegEl(kind, 'mpanel');
  if (!box) return;
  var open = !!box.hidden;
  rkManualSet(kind, open);
  try { setToast(open ? ' 입력칸을 펼쳤어요. 직접 적으시면 됩니다.' : ' 입력칸을 접었어요.'); } catch (e) {}
  if (window.__rkStat) { try { window.__rkStat('reg_manual', open ? '펼치기' : '접기'); } catch (e) {} }
}
function rkOcrShow(kind, on) {
  var box = rkRegEl(kind, 'ocr-prog');
  if (box) box.hidden = !on;
}
function rkOcrProg(kind, pct, msg) {
  var bar = rkRegEl(kind, 'ocr-bar'), txt = rkRegEl(kind, 'ocr-txt');
  pct = Math.max(0, Math.min(100, Math.round(pct || 0)));
  if (bar) bar.style.width = pct + '%';
  if (txt) txt.textContent = msg || ('등록증 읽는 중… ' + pct + '%');
}
function rkOcrLoad(cb) {
  if (window.Tesseract) { cb(null); return; }
  /* @RKMINI-OCR-BEGIN */
  if (rkOcrWait) { rkOcrWait.push(cb); return; }
  rkOcrWait = [cb];
  var done = function (err) {
    clearTimeout(rkOcrTimer);
    rkOcrTimer = null;
    var q = rkOcrWait || [];
    rkOcrWait = null;
    for (var i = 0; i < q.length; i++) { try { q[i](err); } catch (e) {} }
  };
  var sc = document.createElement('script');
  sc.src = RK_OCR_CDN;
  sc.async = true;
  sc.onload = function () { done(window.Tesseract ? null : 'load'); };
  sc.onerror = function () { done('net'); };
  rkOcrTimer = setTimeout(function () { if (rkOcrWait) done('net'); }, 25000);
  try { document.head.appendChild(sc); } catch (e) { done('net'); }
  /* @RKMINI-OCR-END */
}
function rkRegFlash(kind, from, photo) {
  var id = (photo ? 'photo-' : 'ocr-') + (from === 'gal' ? 'galbtn' : 'cambtn');
  var b = rkRegEl(kind, id);
  if (!b) return;
  try {
    b.classList.remove('rk-flash');
    void b.offsetWidth;
    b.classList.add('rk-flash');
    setTimeout(function () { try { b.classList.remove('rk-flash'); } catch (e) {} }, 2600);
  } catch (e) {}
}
function rkOcrPick(kind, from) {
  kind = kind || rkRegKindNow() || 'cust';
  var f = rkRegEl(kind, from === 'gal' ? 'ocr-gal' : 'ocr-cam');
  if (!f) return false;
  try { f.value = ''; } catch (e) {}
  try { f.click(); } catch (e) { try { f.dispatchEvent(new MouseEvent('click')); } catch (e2) {} }
  rkRegFlash(kind, from, false);
  try { setToast(from === 'gal' ? ' 갤러리(앨범)에서 등록증 사진을 골라 주세요. 창이 안 열리면 깜빡이는  갤러리에서 찾기 버튼을 한 번 눌러 주세요.' : ' 등록증을 카메라로 찍어 주세요. 창이 안 열리면 깜빡이는  카메라로 촬영 버튼을 한 번 눌러 주세요.'); } catch (e) {}
  return true;
}
function rkOcrFile(input, kind) {
  if (!input || !input.files || !input.files.length) return;
  var file = input.files[0];
  try { input.value = ''; } catch (e) {}
  rkOcrRun(file, kind);
}
function rkDocFile(input) {
  if (!input || !input.files || !input.files.length) return;
  var file = input.files[0];
  try { input.value = ''; } catch (e) {}
  rkOcrRun(file, 'partner', 'auto');
}
function rkAutoDocKind(t) {
  var s = String(t || ''), car = 0, biz = 0;
  if (/자동차\s*등록증/.test(s)) car += 4;
  if (/자동차\s*등록\s*번호/.test(s)) car += 2;
  if (/차대\s*번호/.test(s)) car += 3;
  if (/차\s*명|차\s*종/.test(s)) car += 2;
  if (/연\s*식|승차\s*정원|제원\s*관리|사용\s*본거지|사용\s*연료|자동차\s*종류/.test(s)) car += 2;
  if (/소유자/.test(s)) car += 1;
  if (/(0[1-9]|[1-9][0-9])[가-힣]\s?\d{4}/.test(s)) car += 1;
  if (/사업자\s*등록증/.test(s)) biz += 4;
  if (/사업자\s*등록\s*번호/.test(s)) biz += 3;
  if (/업\s*태/.test(s)) biz += 2;
  if (/종\s*목/.test(s)) biz += 2;
  if (/법인명|상\s*호|개업\s*일자|법인\s*등록\s*번호/.test(s)) biz += 2;
  if (/\d{3}\s*[-–—.]\s*\d{2}\s*[-–—.]\s*\d{5}/.test(s)) biz += 2;
  return (car >= 4 && car > biz) ? 'cust' : 'partner';
}
function rkTelFocus(id) {
  var e = custE(id);
  if (!e) return;
  var kind = String(id).indexOf('cr-') === 0 ? 'cust' : 'partner';
  try { rkManualSet(kind, true); } catch (e0) {}
  try { e.scrollIntoView({block: 'center'}); } catch (e1) {}
  try { e.classList.add('req-miss'); setTimeout(function () { try { e.classList.remove('req-miss'); } catch (e2) {} }, 2800); } catch (e3) {}
  try { e.focus({preventScroll: true}); } catch (e4) {}
}
function rkOcrAutoApply(t) {
  var t0 = String(t || '');
  if (!t0.replace(/[^가-힣0-9A-Za-z]/g, '')) {
    rkRegState('partner', '사진에서 글자를 찾지 못했어요. 등록증이 잘 보이게 밝은 곳에서 다시 찍어 주세요. ( 수동으로 입력해도 됩니다)', true);
    rkManualSet('partner', true);
    try { setToast('글자를 찾지 못했어요. 밝은 곳에서 다시 찍어 주세요.'); } catch (e) {}
    return 0;
  }
  if (rkAutoDocKind(t0) === 'cust') {
    /*  자동차등록증 → 고객(내 차) 등록으로 넘겨 채운다 */
    try { closePartnerReg(); } catch (e1) {}
    try { openCustReg(false); } catch (e2) {}
    var rc = rkOcrApplyCar(t0);
    rkOcrSum('cust', rc);
    rkManualSet('cust', true);
    try { custQuickSync(); custRenderMsg(); } catch (e3) {}
    rkRegState('cust', ' 자동차등록증으로 자동 분류해 고객 등록을 열었습니다. 연락처(전화번호)는 필수예요 — 고객 번호를 확인해 주세요.', false);
    if (!custVal('cr-tel')) {
      try { setToast(' 자동차등록증으로 분류했어요. 고객 연락처(전화번호)는 필수입니다.'); } catch (e4) {}
      try { say('자동차등록증으로 분류했습니다. 고객 연락처는 필수로 넣어 주세요.'); } catch (e5) {}
      rkTelFocus('cr-tel');
    } else {
      try { setToast(' 자동차등록증으로 분류해 자동 입력했어요.'); } catch (e6) {}
    }
    if (window.__rkStat) { try { window.__rkStat('reg_ocr', '자동분류 내차 ' + rc.filled.length + '항목'); } catch (e7) {} }
    return rc.filled.length;
  }
  var rp = rkOcrApplyBiz(t0);
  rkOcrSum('partner', rp);
  rkManualSet('partner', true);
  try { prtTonsSync(); htxRender(); } catch (e8) {}
  rkRegState('partner', ' 사업자등록증으로 자동 분류해 채웠습니다. 확인 후  저장을 눌러 주세요.', false);
  try { setToast(' 사업자등록증으로 분류해 자동 입력했어요.'); } catch (e9) {}
  try { say('사업자등록증으로 분류해 자동으로 채웠습니다. 확인 후 저장해 주세요.'); } catch (e10) {}
  if (window.__rkStat) { try { window.__rkStat('reg_ocr', '자동분류 업체 ' + rp.filled.length + '항목'); } catch (e11) {} }
  return rp.filled.length;
}
function rkOcrShrink(file, cb) {
  try {
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
      if (!w || !h) { URL.revokeObjectURL(url); cb(file); return; }
      var sc2 = Math.min(1, 1600 / Math.max(w, h));
      if (sc2 >= 1 && file.size < 1200000) { URL.revokeObjectURL(url); cb(file); return; }
      var cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(w * sc2));
      cv.height = Math.max(1, Math.round(h * sc2));
      var cx = cv.getContext('2d');
      cx.drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      cv.toBlob(function (b) { cb(b || file); }, 'image/jpeg', 0.92);
    };
    img.onerror = function () { URL.revokeObjectURL(url); cb(file); };
    img.src = url;
  } catch (e) { cb(file); }
}
function rkOcrRun(file, kind, auto) {
  kind = kind || rkRegKindNow() || 'cust';
  /* v517 — 자동차등록증을 찍거나 고른 사진은 '등록증' 칸에도 보관한다(정비·폐차·보험사 전송에 함께 씀) */
  if (kind === 'cust' && file) {
    try {
      rkPhotoCompress(file, function (url) {
        if (!url) return;
        var d = rkCarPhotoDoc();
        if (!d.doc) { d.doc = url; rkCarPhotoStore(d); rkCarPhotoRender(); try { custSavedView(); } catch (eS) {} }
      });
    } catch (eD) {}
  }
  if (rkOcrBusy) { try { setToast('지금 등록증을 읽고 있어요. 잠시만 기다려 주세요.'); } catch (e) {} return; }
  rkOcrBusy = true;
  var job = ++rkOcrJob;
  var sum = rkRegEl(kind, 'ocr-sum');
  if (sum) { sum.hidden = true; sum.innerHTML = ''; }
  rkRegState(kind, '', false);
  rkOcrShow(kind, true);
  rkOcrProg(kind, 2, ' 사진을 준비하고 있어요… 2%');
  var end = function () { if (job === rkOcrJob) rkOcrBusy = false; };
  var fail = function (err) {
    if (job !== rkOcrJob) { end(); return; }
    rkOcrShow(kind, false);
    rkManualSet(kind, true);
    end();
    rkRegState(kind, err === 'mini'
      ? '이 화면(미니앱)에서는 등록증 자동 읽기가 막혀 있어요.  수동으로 입력하기에 적어 주세요.'
      : '등록증을 읽는 프로그램을 불러오지 못했어요. 인터넷 연결을 확인하고 한 번 더 눌러 주세요. ( 수동으로 입력해도 됩니다)', true);
    try { setToast(err === 'mini' ? '이 화면에서는 자동 읽기가 안 돼요. 수동으로 입력해 주세요.' : '등록증 읽기 프로그램을 불러오지 못했어요. 다시 시도해 주세요.'); } catch (e) {}
  };
  rkOcrShrink(file, function (img) {
    rkOcrProg(kind, 6, '등록증 읽는 프로그램을 불러오고 있어요…');
    rkOcrLoad(function (err) {
      if (job !== rkOcrJob) { end(); return; }
      if (err) { fail(err); return; }
      var run = null;
      try {
        run = Tesseract.recognize(img, 'kor+eng', {
          logger: function (m) {
            if (job !== rkOcrJob) return;
            var st = String((m && m.status) || ''), pr = (m && typeof m.progress === 'number') ? m.progress : 0;
            if (/recognizing/i.test(st)) rkOcrProg(kind, 26 + pr * 71, '등록증 글자를 읽는 중… ' + Math.round(26 + pr * 71) + '%');
            else if (/traineddata|language/i.test(st)) rkOcrProg(kind, 16, '한글 인식 자료를 준비하고 있어요…');
            else if (/initializing|loading|core/i.test(st)) rkOcrProg(kind, 9, '등록증 읽는 프로그램을 준비하고 있어요…');
          }
        });
      } catch (e) { fail('net'); return; }
      if (!run || !run.then) { fail('net'); return; }
      run.then(function (r) {
        if (job !== rkOcrJob) { end(); return; }
        rkOcrProg(kind, 100, ' 등록증을 다 읽었어요 (100%)');
        setTimeout(function () { if (job === rkOcrJob) rkOcrShow(kind, false); }, 900);
        end();
        rkOcrApplyText((r && r.data && r.data.text) || '', kind, auto);
      }).catch(function () { fail('net'); });
    });
  });
}
function rkOcrLines(t) {
  return String(t || '').replace(/\r/g, '').split(/\n+/).map(function (x) {
    return x.replace(/[ \t]+/g, ' ').replace(/^[\s|:·•\-_=]+/, '').replace(/[\s|:·]+$/, '').trim();
  }).filter(function (x) { return x.length > 0; });
}
var RK_OCR_STOP = /등록번호|등록일자|최초등록|차대번호|차\s*명|차\s*종|연\s*식|소유자|주\s*소|전화번호|법인명|대\s*표\s*자|개업일자|사업장|업\s*태|종\s*목|상\s*호|성\s*명|사용본거지|제원/;
function rkOcrClean(v) {
  var x = String(v || '').replace(/^[:\s|·•\-_=()]+/, '').trim();
  var m = x.match(RK_OCR_STOP);
  if (m && m.index > 1) x = x.slice(0, m.index).trim();
  return x.replace(/[|｜]+/g, ' ').replace(/\s{2,}/g, ' ').replace(/[()]+$/g, '').trim();
}
function rkOcrFind(lines, labels) {
  for (var i = 0; i < lines.length; i++) {
    for (var j = 0; j < labels.length; j++) {
      var re = null;
      try { re = new RegExp('(?:^|[\\s(\\[])(' + labels[j] + ')\\s*[:：]?\\s*(.+)$'); } catch (e) { continue; }
      var m = lines[i].match(re);
      if (m && m[2] && m[2].trim()) return rkOcrClean(m[2]);
    }
  }
  return '';
}
function rkPlateOf(t) {
  var m = String(t || '').match(/(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)?\s*([0-9Oo]{2,3})\s*([가-힣])\s*([0-9Oo]{4})/);
  if (!m) return '';
  return (m[1] || '') + m[2].replace(/[Oo]/g, '0') + m[3] + m[4].replace(/[Oo]/g, '0');
}
function rkYearOf(t) {
  var x = String(t || '');
  var m = x.match(/(20\d{2})\s*년\s*식/) || x.match(/(?:최초\s*등록일?|등록일자)[^\n]{0,14}?(20\d{2})/) || x.match(/연\s*식[^\n]{0,10}?(20\d{2})/);
  return m ? m[1] : '';
}
var RK_CAR_WORDS = ['포터', '봉고', '마이티', '메가트럭', '파비스', '엑시언트', '트라고', '노브스', '데코',
  '윙바디', '냉동탑차', '탑차', '덤프', '카고', '트랙터', '볼보', '스카니아', '벤츠', '아우디',
  '제네시스', '그랜저', '소나타', '쏘나타', '아반떼', '스포티지', '싼타페', '카니발', '스타렉스',
  '승용', 'SUV', '세단', '승합', '경차', '버스', '렉카', '구난'];
function rkCarWordOf(t) {
  var x = String(t || ''), i;
  for (i = 0; i < RK_CAR_WORDS.length; i++) {
    if (x.indexOf(RK_CAR_WORDS[i]) >= 0) return RK_CAR_WORDS[i];
  }
  return '';
}
function rkAddrFallback(lines) {
  for (var i = 0; i < lines.length; i++) {
    var x = lines[i];
    if (/(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)/.test(x)
        && /\d/.test(x) && !/등록번호|전화번호|차대번호/.test(x)) {
      var m = x.match(/(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주).{4,60}$/);
      if (m) return m[0];
    }
  }
  return '';
}
function rkAreaOf(addr) {
  var x = String(addr || '').replace(/\s+/g, ' ').trim();
  var m = x.match(/^(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)(?:특별시|광역시|특별자치시|특별자치도|도)?\s*(\S+?(?:시|군|구))/);
  if (!m) return '';
  return m[1] + ' ' + m[2].replace(/(시|군|구)$/, '');
}
function rkBizNoOf(t) {
  var x = String(t || '');
  var m = x.match(/(\d{3})\s*[-–—.]\s*(\d{2})\s*[-–—.]\s*(\d{5})/);
  if (m) return m[1] + '-' + m[2] + '-' + m[3];
  var lines = rkOcrLines(x);
  for (var i = 0; i < lines.length; i++) {
    if (!/등록번호|사업자/.test(lines[i])) continue;
    var d = lines[i].replace(/[^0-9]/g, '');
    if (d.length >= 10 && d.length <= 12) return d.slice(0, 3) + '-' + d.slice(3, 5) + '-' + d.slice(5, 10);
  }
  return '';
}
function rkOcrTelOf(t) {
  var m = String(t || '').match(/0(?:1[016789]|[2-6][0-9])[\s.\-]?\d{3,4}[\s.\-]?\d{4}/);
  return m ? custNormTel(m[0]) : '';
}
function rkOcrTelsOf(t) {
  var s = String(t || ''), out = { tel: '', mobile: '' }, seen = {}, m;
  var re = /0(?:1[016789]|[2-6][0-9])[\s.\-]?\d{3,4}[\s.\-]?\d{4}|1[5-8]\d{2}[\s.\-]?\d{4}/g;
  while ((m = re.exec(s))) {
    var digits = String(m[0]).replace(/[^0-9]/g, '');
    if (digits.length < 8 || seen[digits]) continue;
    seen[digits] = 1;
    var num = custNormTel(m[0]);
    if (/^01[016789]/.test(digits)) { if (!out.mobile) out.mobile = num; }
    else if (!out.tel) out.tel = num;
  }
  return out;
}
function rkOcrPut(kind, list) {
  var filled = [], i;
  for (i = 0; i < list.length; i++) {
    var f = list[i][0], v = String(list[i][1] || '').trim();
    if (!v) continue;
    var el = custE((kind === 'partner' ? 'pt-' : 'cr-') + f);
    if (!el) continue;
    el.value = v;
    try {
      el.classList.add('ocr-hit');
      (function (e) { setTimeout(function () { try { e.classList.remove('ocr-hit'); } catch (x) {} }, 9000); })(el);
    } catch (e) {}
    filled.push([list[i][2] || f, v]);
  }
  if (kind === 'partner') { try { prtTelSync(); } catch (eT) {} } else { try { custTelSync(); } catch (eT2) {} }
  return filled;
}
function rkOcrApplyCar(t) {
  var lines = rkOcrLines(t);
  var regLines = lines.filter(function (x) { return /등록번호|차량번호|차\s*번|번호판/.test(x); }).join(' ');
  var plate = rkPlateOf(regLines) || rkPlateOf(t);
  var owner = rkOcrFind(lines, ['소유자\\s*성\\s*명', '소유자\\s*명', '소유자', '성\\s*명', '이\\s*름']);
  owner = (String(owner).match(/[가-힣]{2,5}/) || [''])[0];
  var model = rkOcrFind(lines, ['차\\s*명\\s*/?\\s*차\\s*종', '차\\s*명', '차\\s*종', '모델명']);
  model = String(model).replace(/[!|]+$/, '').replace(/\s{2,}/g, ' ').trim();
  if (/^\d{4}\s*년식$/.test(model)) model = '';
  if (!model) model = rkCarWordOf(t);
  var year = rkYearOf(t);
  var addr = rkOcrFind(lines, ['소유자\\s*주\\s*소', '주\\s*소', '사용본거지']) || rkAddrFallback(lines);
  var modelTxt = [model, (year && model.indexOf(year) < 0) ? (year + '년식') : ''].filter(Boolean).join(' ');
  var filled = rkOcrPut('cust', [
    ['car', plate, '차량번호'],
    ['name', owner, '소유자'],
    ['tel', rkOcrTelOf(t), '연락처'],
    ['model', modelTxt, '차명·연식'],
    ['area', rkAreaOf(addr), '운행지역']
  ]);
  return {filled: filled, note: plate ? '' : '차량번호는 못 찾았어요 — 확인해 주세요'};
}
function rkOcrApplyBiz(t) {
  var lines = rkOcrLines(t);
  var no = rkBizNoOf(t);
  var name = rkOcrFind(lines, ['법인명\\s*\\(?\\s*단체명\\s*\\)?', '법인\\s*명', '상\\s*호', '업체명', '상호명']);
  var ceo = rkOcrFind(lines, ['대\\s*표\\s*자\\s*성\\s*명', '대\\s*표\\s*자', '대\\s*표']);
  ceo = (String(ceo).match(/[가-힣]{2,5}/) || [''])[0];
  var addr = rkOcrFind(lines, ['사업장\\s*소\\s*재\\s*지', '사업장\\s*주\\s*소', '소\\s*재\\s*지', '주\\s*소']);
  var regLines = lines.filter(function (x) { return /차량번호|차\s*번|번호판/.test(x); }).join(' ');
  var plate = rkPlateOf(regLines) || rkPlateOf(t);
  var typeV = rkOcrFind(lines, ['업\\s*태']);
  var itemV = rkOcrFind(lines, ['종\\s*목']);
  var ph = rkOcrTelsOf(t);
  if (!ph.tel && !ph.mobile) { var old1 = rkOcrTelOf(t); if (old1) ph.tel = old1; }   /* 예전 방식 호환 */
  var filled = rkOcrPut('partner', [
    ['name', name, '상호'],
    ['no', no, '사업자등록번호'],
    ['ceo', ceo, '대표자'],
    ['addr', addr, '소재지'],
    ['type', typeV, '업태'],
    ['item', itemV, '종목'],
    ['tel', ph.tel, ' 대표번호'],
    ['mobile', ph.mobile, ' 폰번호'],
    ['truck', plate, '차량번호']
  ]);
  /* v489 — 상호 + 업태 + 종목을 읽어 우리 묶음 분류(식당·한식·고깃집 등)를 자동으로 정한다 */
  var kd = '';
  try { kd = rkRegsAutoKind({name: name, type: typeV, item: itemV}); } catch (eAuto) {}
  if (!kd) kd = prtKindFrom([typeV, itemV, name].filter(Boolean).join(' ')) || prtKindFrom(t);
  if (kd) { prtKindSet(kd); filled.push(['업종', kd + ' (자동 분류)']); }
  return {filled: filled, note: no ? '' : '사업자등록번호는 못 찾았어요 — 확인해 주세요'};
}
function rkOcrSum(kind, res) {
  var box = rkRegEl(kind, 'ocr-sum');
  if (!box) return;
  var filled = (res && res.filled) || [];
  if (!filled.length) { box.hidden = true; box.innerHTML = ''; return; }
  var chips = filled.map(function (p) {
    return '<span class="os-chip"><b>' + custEsc(p[0]) + '</b> ' + custEsc(p[1]) + '</span>';
  }).join('');
  box.innerHTML = '<span class="os-ttl"> ' + (kind === 'partner' ? '사업자 정보를' : '등록증 내용을') + ' 채웠습니다</span>'
    + '<span class="os-chips">' + chips + '</span>'
    + (res && res.note ? '<span class="os-hint"> ' + custEsc(res.note) + '</span>' : '')
    + '<span class="os-hint">확인 후  저장을 누르거나 “저장”이라고 말씀해 주세요.</span>';
  box.hidden = false;
}
function rkOcrApplyText(text, kind, auto) {
  var t = String(text || '');
  try { if (window.__rkIdleReset) window.__rkIdleReset(); } catch (eIdle) {}   /* v514 — 읽기 직후 창이 스스로 닫히지 않게 */
  if (!t.replace(/[^가-힣0-9A-Za-z]/g, '')) {
    rkRegState(kind, '사진에서 글자를 찾지 못했어요. 등록증이 잘 보이게 밝은 곳에서 다시 찍어 주세요. ( 수동으로 입력해도 됩니다)', true);
    rkManualSet(kind, true);
    try { setToast('글자를 찾지 못했어요. 밝은 곳에서 다시 찍어 주세요.'); } catch (e) {}
    return 0;
  }
  if (auto) return rkOcrAutoApply(t);   /* v491 — 사업자등록증·자동차등록증 자동 분류 */
  var res = (kind === 'partner') ? rkOcrApplyBiz(t) : rkOcrApplyCar(t);
  rkOcrSum(kind, res);
  rkManualSet(kind, true);
  if (kind === 'cust') { try { custQuickSync(); custRenderMsg(); } catch (e) {} }
  else { try { prtTonsSync(); htxRender(); } catch (e) {} }
  if (res.filled.length) {
    rkRegState(kind, ' 등록증 내용을 채웠습니다. 확인 후 저장 버튼을 누르거나 ‘저장’이라고 말씀해 주세요.', false);
    try { setToast('등록증 내용을 채웠어요. 확인 후 저장해 주세요.'); } catch (e) {}
    say('등록증 내용을 채웠습니다. 확인 후 저장해 주세요.');
    if (window.__rkStat) { try { window.__rkStat('reg_ocr', (kind === 'partner' ? '업체' : '내차') + ' ' + res.filled.length + '항목'); } catch (e) {} }
  } else {
    rkRegState(kind, '등록증으로 채울 항목을 찾지 못했어요.  수동으로 입력하기에 적어 주세요.', true);
    try { setToast('채울 항목을 찾지 못했어요. 수동으로 입력해 주세요.'); } catch (e) {}
  }
  return res.filled.length;
}
function rkPhotoLoad(kind) {
  try {
    if (kind === 'cust') {
      var all = rkCarPhotoAll();
      if (all.length) return all;
    }
    var a = JSON.parse(localStorage.getItem(RK_PH_KEY[kind] || '') || '[]');
    return Object.prototype.toString.call(a) === '[object Array]' ? a.slice(0, RK_PH_MAX) : [];
  } catch (e) { return []; }
}