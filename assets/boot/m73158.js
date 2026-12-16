/* m73158 — index.html L73158 에서 분리 (v621) */
var RK_DRV_HIST = 'rk_drv_history_v1';
function drvHistLoad() {
  try { var r = localStorage.getItem(RK_DRV_HIST); var a = r ? JSON.parse(r) : []; return Object.prototype.toString.call(a) === '[object Array]' ? a : []; } catch (e) { return []; }
}
function drvHistSave(a) { try { localStorage.setItem(RK_DRV_HIST, JSON.stringify(a.slice(0, 60))); return true; } catch (e) { return false; } }
function rkStampNow() {
  var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}
function rkHistTypeOf(e) {
  var s = String((e && (e.svc || e.sym || '')) + ' ' + (e && (e.memo || e.note) || '') + ' ' + (e && e.model || '')).toLowerCase();
  if (/타이어|펑크|빵구|휠/.test(s)) return {k: 'tire', ico: '', nm: '빵구(타이어)'};
  if (/배터리|시동|방전|밧데리/.test(s)) return {k: 'bat', ico: '', nm: '밧데리' };
  if (/사고|추돌|충돌|전복|전도|침수|구난|크레인|빵짐/.test(s)) return {k: 'acc', ico: '', nm: '사고구난' };
  if (/잠금|잠김|열쐰/.test(s)) return {k: 'lock', ico: '', nm: '문잠금' };
  if (/급유|연료|기름/.test(s)) return {k: 'fuel', ico: '', nm: '비상급유' };
  if (/견인|렉카|탕송|이동/.test(s)) return {k: 'tow', ico: '', nm: '견인출동' };
  return {k: 'etc', ico: '', nm: '기타' };
}
function drvHistRecord(kind) {
  var rec = {id: '', at: rkStampNow(), kind: kind || 'complete', no: '', svc: '', loc: '', memo: '', model: ''};
  try {
    var f = (typeof rkFl !== 'undefined' && rkFl) ? rkFl : {};
    rec.no = (f.cur && f.cur.no) || '';
    rec.model = (f.cur && f.cur.model) || '';
    rec.id = (f.req && f.req.id) || '';
    rec.loc = (f.req && f.req.loc) || '';
    rec.svc = f.doneSvc || (f.req && f.req.svc) || '';
    rec.memo = (f.req && f.req.note) || (f.req && f.req.memo) || '';
    if (!rec.no && typeof flE === 'function') { var e1 = flE('fl-d-model'); if (e1) rec.model = e1.value || rec.model; }
    if (!rec.memo && typeof flE === 'function') { var e2 = flE('fl-d-amount'); if (e2) rec.memo = e2.value || ''; }
  } catch (e0) {}
  if (kind === 'accept') rec.memo = rec.memo || '출동기사 수락';
  else rec.memo = rec.memo || '현장 완료';
  var a = drvHistLoad();
  for (var i = 0; i < a.length; i++) {
    if (a[i] && rec.id && a[i].id === rec.id && a[i].kind === rec.kind) return 0;   /* 같은 건 두 번 쌓지 않는다 */
  }
  a.unshift(rec);
  drvHistSave(a);
  try { drvHistRender(); } catch (e1) {}
  return 1;
}
function drvHistDel(i) {
  var a = drvHistLoad();
  i = parseInt(i, 10);
  if (!(i >= 0) || i >= a.length) return;
  a.splice(i, 1);
  drvHistSave(a);
  drvHistRender();
  try { setToast('출동 기록 한 건을 지울었어요.'); } catch (e) {}
}
var drvHistArm = 0, drvHistArmT = null;
function drvHistClear() {
  var a = drvHistLoad();
  if (!a.length) return;
  var btn = document.getElementById('prt-hist-clear');
  if (!drvHistArm) {
    drvHistArm = 1;
    if (btn) btn.textContent = '정말 모두 지울까요? (한 번 더)';
    try { setToast('한 번 더 누르면 출동 기록 ' + a.length + '건이 모두 지워집니다.'); } catch (e) {}
    clearTimeout(drvHistArmT);
    drvHistArmT = setTimeout(function () { drvHistArm = 0; if (btn) btn.textContent = '전체 삭제'; }, 4000);
    return;
  }
  drvHistArm = 0;
  clearTimeout(drvHistArmT);
  if (btn) btn.textContent = '전체 삭제';
  drvHistSave([]);
  drvHistRender();
  try { setToast('출동 기록을 모두 지움었어요.'); } catch (e) {}
}
function drvHistRender() {
  var a = drvHistLoad();
  var badge = document.getElementById('prt-hist-badge');
  var list = document.getElementById('prt-hist-list');
  var empty = document.getElementById('prt-hist-empty');
  var clr = document.getElementById('prt-hist-clear');
  var types = document.getElementById('prt-hist-types');
  if (badge) badge.textContent = '총 ' + a.length + '회';
  if (clr) clr.hidden = !a.length;
  if (empty) empty.hidden = !!a.length;
  if (types) {
    if (!a.length) types.innerHTML = '<span class="ht-none">아직 기록이 없습니다</span>';
    else {
      var cnt = {}, order = [], i, ty;
      for (i = 0; i < a.length; i++) {
        ty = rkHistTypeOf(a[i]);
        if (!cnt[ty.k]) { cnt[ty.k] = {ico: ty.ico, nm: ty.nm, n: 0}; order.push(ty.k); }
        cnt[ty.k].n++;
      }
      var h = '<span class="ht-tot">전체 ' + a.length + '회</span>';
      for (i = 0; i < order.length; i++) {
        var c = cnt[order[i]];
        h += '<span class="ht-chip">' + c.ico + ' ' + c.nm + ' <b>' + c.n + '회</b></span>';
      }
      types.innerHTML = h;
    }
  }
  if (!list) return;
  var out = [], n = Math.min(a.length, 20);
  for (var j = 0; j < n; j++) {
    var e = a[j] || {};
    var ty2 = rkHistTypeOf(e);
    var head = [ty2.ico + ' ' + (e.svc || ty2.nm)].filter(Boolean).join(' · ');
    var meta = [];
    if (e.no) meta.push(' ' + e.no);
    if (e.kind === 'accept') meta.push(' 출동기사 수락');
    else if (e.kind === 'manual') meta.push(' 직접 기록');
    else meta.push(' 현장 완료');
    if (e.memo) meta.push(e.memo);
    out.push('<div class="rh-item"><span class="rh-num">' + (j + 1) + '</span>'
      + '<span class="rh-body"><b>' + drvEsc(head) + '</b>'
      + '<span class="rh-line"> ' + drvEsc(e.loc || '위치 미기록') + '</span>'
      + '<span class="rh-line">' + drvEsc(meta.join(' · ')) + '</span>'
      + '<span class="rh-when"> ' + drvEsc(e.at || '') + '</span></span>'
      + '<button type="button" class="rh-del" onclick="drvHistDel(' + j + ')" aria-label="이 출동 기록 지우기"><svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-trash"/></svg></button></div>');
  }
  if (a.length > n) out.push('<p class="rg-hist-empty">최근 ' + n + '건만 보입니다. 모두 ' + a.length + '건이에요.</p>');
  list.innerHTML = out.join('');
}
function drvEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function drvHistAddAsk() {
  var svc = window.prompt('이번 출동 종류를 적어 주세요 (예: 견인출동 · 사고구난 · 출장빵구 · 밧데리)', '견인출동');
  if (svc == null) return;
  svc = String(svc).trim().slice(0, 24);
  if (!svc) return;
  var loc = window.prompt('출동 위치 (예: 경부선 하행 천안IC 2km 전)', '');
  var memo = window.prompt('요청·조치 내용 (예: 5톤 윙바디 견인 25km, 크레인 구난 완료)', '');
  var a = drvHistLoad();
  a.unshift({id: '', at: rkStampNow(), kind: 'manual', no: '', svc: svc, loc: String(loc || '').slice(0, 80), memo: String(memo || '').slice(0, 120), model: ''});
  drvHistSave(a);
  drvHistRender();
  try { setToast(' 이번 출동을 내 출동 기록에 출가했어요.'); } catch (e) {}
}
function prtSwitchTab(which) {
  var hist = (which === 'hist');
  var tb = document.getElementById('prt-tab-reg'), th = document.getElementById('prt-tab-hist');
  var pr = document.getElementById('prt-pane-reg'), ph = document.getElementById('prt-pane-hist');
  if (tb) { tb.classList.toggle('on', !hist); tb.setAttribute('aria-selected', !hist ? 'true' : 'false'); }
  if (th) { th.classList.toggle('on', hist); th.setAttribute('aria-selected', hist ? 'true' : 'false'); }
  if (pr) pr.hidden = hist;
  if (ph) ph.hidden = !hist;
  try { var stick = document.querySelector('#partner-reg-sheet .rg-sticky'); if (stick) stick.hidden = hist; } catch (e) {}
  try { var qs = document.querySelector('#partner-reg-sheet .rg-qsave'); if (qs) qs.hidden = hist; } catch (e2) {}
  if (hist) drvHistRender();
}
(function () {
  try {
    if (typeof window.flDoneSend === 'function') {
      var od = window.flDoneSend;
      window.flDoneSend = function () { try { drvHistRecord('complete'); } catch (e0) {} return od.apply(this, arguments); };
    }
  } catch (e1) {}
  try {
    if (typeof window.flAccept === 'function') {
      var oa = window.flAccept;
      window.flAccept = function (btn) { try { drvHistRecord('accept'); } catch (e0) {} return oa.apply(this, arguments); };
    }
  } catch (e2) {}
})();
try { window.drvHistRender = drvHistRender; window.prtSwitchTab = prtSwitchTab; window.rkHistTypeOf = rkHistTypeOf; window.drvHistAddAsk = drvHistAddAsk; window.drvHistClear = drvHistClear; } catch (eW) {}