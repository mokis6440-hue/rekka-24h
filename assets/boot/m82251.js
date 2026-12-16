/* m82251 — index.html L82251 에서 분리 (v621) */
var RK_AD_CAP = 5;
var RK_AD_ROUND_MIN_DEF = 10;
function rkAdHm2Min(v) {
  var m = String(v || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return -1;
  var h = parseInt(m[1], 10), mi = parseInt(m[2], 10);
  if (h > 23 || mi > 59) return -1;
  return h * 60 + mi;
}
function rkAdMin2Hm(v) {
  v = ((v % 1440) + 1440) % 1440;
  var h = Math.floor(v / 60), mi = v % 60;
  return (h < 10 ? '0' : '') + h + ':' + (mi < 10 ? '0' : '') + mi;
}
function rkAdRoundKey(ad) {
  return rkAdSlotKey(ad) + '|' + String((ad && ad.roundStart) || '');
}
function rkAdRoundPeers(ad, exceptId, pool) {
  var src = (pool && pool.length) ? pool : rkAdsMerge();
  return src.filter(function (x) {
    return x.id !== exceptId && x.roundStart && rkAdRoundKey(x) === rkAdRoundKey(ad) && String(x.status) !== 'closed';
  });
}
function rkAdBookApply(a, exceptId, pool) {
  if (!a) return a;
  a.capacity = RK_AD_CAP;
  if (!a.roundStart) { a.status = 'confirmed'; a.queueNo = 0; a.bookedAt = a.bookedAt || Date.now(); return a; }
  var peers = rkAdRoundPeers(a, exceptId || a.id, pool);
  var conf = peers.filter(function (x) { return String(x.status) !== 'waiting'; }).length;
  if (conf < RK_AD_CAP) { a.status = 'confirmed'; a.queueNo = 0; }
  else {
    a.status = 'waiting';
    a.queueNo = peers.filter(function (x) { return String(x.status) === 'waiting'; }).length + 1;
  }
  a.bookedAt = a.bookedAt || Date.now();
  return a;
}
function rkAdAltRounds(ad, n) {
  n = n || 3;
  var base = rkAdHm2Min(ad && ad.roundStart);
  if (base < 0) return [];
  var step = parseInt(ad.roundMin, 10) || RK_AD_ROUND_MIN_DEF;
  var out = [], guard = 0, cur = base + step;
  while (out.length < n && guard++ < 288) {
    var t = rkAdMin2Hm(cur);
    var probe = { region: ad.region, category: ad.category, roundStart: t, roundMin: step };
    var peers = rkAdRoundPeers(probe, ad.id);
    var conf = peers.filter(function (x) { return String(x.status) !== 'waiting'; }).length;
    if (conf < RK_AD_CAP) out.push(t);
    cur += step;
  }
  return out;
}
function rkAdPromote() {
  var L = rkAdsMerge();
  var groups = {};
  L.forEach(function (a) {
    if (!a.roundStart || String(a.status) !== 'waiting') return;
    var k = rkAdRoundKey(a);
    (groups[k] = groups[k] || []).push(a);
  });
  var promoted = [];
  Object.keys(groups).forEach(function (k) {
    var wait = groups[k].slice().sort(function (a, b) { return (a.queueNo || 99) - (b.queueNo || 99) || (a.bookedAt || 0) - (b.bookedAt || 0); });
    var probe = wait[0];
    var conf = rkAdRoundPeers(probe, '').filter(function (x) { return String(x.status) !== 'waiting'; }).length;
    var guard = 0;
    for (var i = 0; i < wait.length && conf < RK_AD_CAP && guard++ < 20; i++) {
      wait[i].status = 'confirmed';
      wait[i].queueNo = 0;
      promoted.push(wait[i]);
      conf++;
    }
  });
  if (promoted.length) {
    /* 남은 대기 순번 다시 매기기 */
    Object.keys(groups).forEach(function (k) {
      var wait = groups[k].slice().sort(function (a, b) { return (a.queueNo || 99) - (b.queueNo || 99) || (a.bookedAt || 0) - (b.bookedAt || 0); });
      var n = 1;
      wait.forEach(function (a) { if (String(a.status) === 'waiting') a.queueNo = n++; });
    });
    try { rkAdsLocalSave(L); } catch (e0) {}
    try {
      rkAdsPost(rkAdsPostable(L), function () {
        try { setToast('자리가 비어 대기 ' + promoted.length + '건이 자동으로 확정됐습니다 — ' + promoted.map(function (a) { return a.name; }).join(', ')); } catch (e1) {}
      });
    } catch (e2) {}
  }
  return promoted;
}
function rkAdStatusText(ad) {
  if (!ad) return '';
  if (!ad.roundStart) return '예약 없음(상시 노출)';
  if (String(ad.status) === 'waiting') return '대기 ' + (ad.queueNo || 1) + '번';
  return '예약확정 ' + ad.roundStart + ' (' + (parseInt(ad.roundMin, 10) || 10) + '분 회차)';
}
window.rkAdBookApply = rkAdBookApply;
window.rkAdAltRounds = rkAdAltRounds;
window.rkAdPromote = rkAdPromote;
window.rkAdStatusText = rkAdStatusText;
(function () {
  /* v548 — 말로 전화걸기 화면(1번)과 같은 굵은 20막대 무지개 이퀄라이저 */
  var BH = [66, 80, 100, 72, 88, 60, 96, 76, 64, 92, 84, 62, 90, 74, 98, 68, 86, 78, 94, 70];
  function build() {
    var box = document.getElementById('rad-eq-bars');
    if (!box || box.getAttribute('data-built')) return;
    box.setAttribute('data-built', '1');
    var h = '';
    for (var i = 0; i < 20; i++) {
      var hu = (200 - 14 * i + 720) % 360;
      var bh = BH[i % BH.length];
      var du = (0.82 + ((i * 13) % 36) / 100).toFixed(2);
      var de = '-' + (0.05 * (i + 1)).toFixed(2) + 's';
      h += '<i style="--hu:' + hu + ';--bh:' + bh + '%;--du:' + du + 's;--de:' + de + '"></i>';
    }
    box.innerHTML = h;
  }
  function arm() { setTimeout(build, 0); setTimeout(build, 600); setTimeout(build, 2000); }
  try { build(); } catch (e) {}
  try { document.addEventListener('DOMContentLoaded', arm); } catch (e1) {}
  try { window.addEventListener('load', arm); } catch (e2) {}
  window.rkRadEqBuild = build;
})();