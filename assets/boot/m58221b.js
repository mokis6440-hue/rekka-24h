/* m58221b — index.html L58221 에서 분리 (v621) */
function rkPhotoStore(kind, arr) {
  try { localStorage.setItem(RK_PH_KEY[kind] || '', JSON.stringify(arr.slice(0, RK_PH_MAX))); return true; }
  catch (e) { return false; }
}
var RK_CAR5_KEY = 'rk_car_ph5_v1';
var RK_CAR5_SLOTS = ['front', 'rear', 'left', 'right', 'doc'];
var RK_CAR5_LABEL = {front: '전면', rear: '후면', left: '좌측면', right: '우측면', doc: '자동차등록증'};
var RK_CAR5_ICON = {front: '', rear: '', left: '↔', right: '↔', doc: ''};
var rkCarPickSlot = '';
function rkCarPhotoDoc() {
  var o = null, out = {};
  try { o = JSON.parse(localStorage.getItem(RK_CAR5_KEY) || '{}'); } catch (e) { o = null; }
  if (!o || typeof o !== 'object') o = {};
  var legacy = [];
  try {
    legacy = JSON.parse(localStorage.getItem(RK_PH_KEY.cust) || '[]');
    if (Object.prototype.toString.call(legacy) !== '[object Array]') legacy = [];
  } catch (e2) { legacy = []; }
  var moved = false, i;
  for (i = 0; i < RK_CAR5_SLOTS.length; i++) {
    var k = RK_CAR5_SLOTS[i];
    out[k] = (typeof o[k] === 'string' && o[k].indexOf('data:image') === 0) ? o[k] : '';
  }
  if (legacy.length) {
    for (i = 0; i < legacy.length && i < 4; i++) {
      if (!out[RK_CAR5_SLOTS[i]] && legacy[i] && String(legacy[i]).indexOf('data:image') === 0) {
        out[RK_CAR5_SLOTS[i]] = legacy[i];
        moved = true;
      }
    }
    if (moved) { try { localStorage.removeItem(RK_PH_KEY.cust); } catch (e3) {} }
  }
  if (moved) rkCarPhotoStore(out);
  return out;
}
function rkCarPhotoStore(o) {
  try { localStorage.setItem(RK_CAR5_KEY, JSON.stringify(o || {})); return true; } catch (e) { return false; }
}
function rkCarPhotoAll() {
  var o = rkCarPhotoDoc(), a = [], i;
  for (i = 0; i < RK_CAR5_SLOTS.length; i++) if (o[RK_CAR5_SLOTS[i]]) a.push(o[RK_CAR5_SLOTS[i]]);
  return a;
}
function rkCarPhotoCount() { return rkCarPhotoAll().length; }
  function rkCarPhotoRender() {
  var grid = custE('cr-photo-grid'), n = custE('cr-photo-n');
  var o = rkCarPhotoDoc(), html = '', i;
  if (n) n.textContent = rkCarPhotoCount() + '/5';
  if (!grid) return;
  /* v655(사장님 지시) — 빈 회색 박스 대신 각 각도에 맞춘 레키 4면 가이드(살짝살짝 움직임) */
  var RK_GUIDE = { front: 'front', rear: 'rear', left: 'left', right: 'right' };
  for (i = 0; i < RK_CAR5_SLOTS.length; i++) {
    var k = RK_CAR5_SLOTS[i], u = o[k];
    var extra = (k === 'doc') ? ' style="grid-column:1 / -1;min-height:64px;"' : '';
    if (u) {
      html += '<div class="cr4-slot filled' + (k === 'doc' ? ' doc' : '') + '"' + extra + ' role="button" tabindex="0" onclick="rkCarPhotoView(\'' + k + '\')">'
        + '<img src="' + u + '" alt="' + RK_CAR5_LABEL[k] + ' 사진"' + (k === 'doc' ? ' style="height:110px;"' : '') + '>'
        + '<span class="c4-lbl">' + (k === 'doc' ? rkIcoUse('i-doc', 13, 'rk-ico-in') : '') + RK_CAR5_LABEL[k] + '</span>'
        + '<button type="button" class="c4-del" onclick="event.stopPropagation();rkCarPhotoDel(\'' + k + '\')" aria-label="' + RK_CAR5_LABEL[k] + ' 사진 지우기"><svg class="rk-ico" width="11" height="11" aria-hidden="true" focusable="false"><use href="#i-x"/></svg></button></div>';
    } else if (RK_GUIDE[k]) {
      html += '<button type="button" class="cr4-slot g-' + k + '"' + extra + ' onclick="rkCarPhotoPick(\'' + k + '\',\'cam\')" aria-label="' + RK_CAR5_LABEL[k] + ' 사진 찍기">'
        + '<span class="c4-guide" aria-hidden="true"><img src="assets/rekki-guide-' + RK_GUIDE[k] + '-v655.png?v=655" alt="" decoding="async" loading="lazy"></span>'
        + '<span class="c4-tx">' + RK_CAR5_LABEL[k] + '</span>'
        + '<span class="c4-guide-tag">이 각도로 찍기</span>'
        + '</button>';
    } else {
      html += '<button type="button" class="cr4-slot' + (k === 'doc' ? ' doc' : '') + '"' + extra + ' onclick="rkCarPhotoPick(\'' + k + '\',\'cam\')" aria-label="' + RK_CAR5_LABEL[k] + ' 사진 찍기">'
        + '<span class="c4-ico" aria-hidden="true">' + (k === 'doc' ? rkIcoUse('i-doc', 20, '') : rkIcoUse('i-camera', 20, '')) + '</span>'
        + '<span class="c4-tx">' + RK_CAR5_LABEL[k] + '</span>'
        + (k === 'doc' ? '<span style="font-size:9.5px;font-weight:800;">찍으면 차량번호 자동 입력</span>' : '')
        + '</button>';
    }
  }
  grid.innerHTML = html;
  var full = rkCarPhotoCount() >= 5;
  ['cr-photo-cambtn', 'cr-photo-galbtn'].forEach(function (id) {
    var b = custE(id);
    if (b) { b.disabled = full; b.style.opacity = full ? '0.5' : ''; }
  });
}
function rkCarPhotoPick(slot, from) {
  rkCarPickSlot = slot || '';
  if (rkCarPhotoCount() >= 5 && !slot) {
    try { setToast('사진은 5장(4면+등록증)까지예요. 한 장을 지우고 다시 넣어 주세요.'); } catch (e) {}
    return false;
  }
  var f = custE(from === 'gal' ? 'cr-photo-gal' : 'cr-photo-cam');
  if (!f) return false;
  try { f.value = ''; } catch (e2) {}
  try { f.click(); } catch (e3) { try { f.dispatchEvent(new MouseEvent('click')); } catch (e4) {} }
  try {
    setToast(from === 'gal'
      ? (' 갤러리에서 ' + (slot ? RK_CAR5_LABEL[slot] : '차량 사진 4면') + ' 사진을 골라 주세요.')
      : (' ' + (slot === 'doc' ? '자동차등록증' : (slot ? RK_CAR5_LABEL[slot] : '차량 사진')) + '을(를) 찍어 주세요.'));
  } catch (e5) {}
  return true;
}
function rkCarPhotoFile(input, from) {
  if (!input || !input.files || !input.files.length) return;
  var files = Array.prototype.slice.call(input.files, 0, 5);
  try { if (input.id !== 'cr-ocr-cam' && input.id !== 'cr-ocr-gal') input.value = ''; } catch (e) {}
  var o = rkCarPhotoDoc();
  var targets = [];
  if (rkCarPickSlot && !o[rkCarPickSlot]) { targets.push(rkCarPickSlot); }
  for (var i = 0; i < RK_CAR5_SLOTS.length && targets.length < files.length; i++) {
    if (!o[RK_CAR5_SLOTS[i]] && targets.indexOf(RK_CAR5_SLOTS[i]) < 0) targets.push(RK_CAR5_SLOTS[i]);
  }
  if (!targets.length) { try { setToast('사진은 5장(4면+등록증)까지예요.'); } catch (e2) {} return; }
  var pending = Math.min(files.length, targets.length), done = 0, added = 0, docFile = null;
  var finish = function () {
    done++;
    if (done < pending) return;
    rkCarPhotoRender();
    try { custSavedView(); } catch (eC) {}
    try {
      setToast(added ? (' ' + added + '장을 넣었어요. (' + rkCarPhotoCount() + '/5)') : '사진을 넣지 못했어요. 다른 사진으로 다시 해 주세요.');
    } catch (e3) {}
    if (docFile) { try { rkOcrFile(docFile, 'cust'); } catch (e4) {} }
  };
  for (var j = 0; j < pending; j++) {
    (function (slot, file) {
      rkPhotoCompress(file, function (url) {
        if (url) {
          var d = rkCarPhotoDoc();
          d[slot] = url;
          if (rkCarPhotoStore(d)) added++;
          if (slot === 'doc') docFile = file;
        }
        finish();
      });
    })(targets[j], files[j]);
  }
  rkCarPickSlot = '';
}
function rkCarPhotoDel(slot) {
  var o = rkCarPhotoDoc();
  if (!slot || !o[slot]) return;
  o[slot] = '';
  rkCarPhotoStore(o);
  rkCarPhotoRender();
  try { custSavedView(); } catch (e) {}
  try { setToast(' ' + RK_CAR5_LABEL[slot] + ' 사진을 지웠어요.'); } catch (e2) {}
}
function rkCarPhotoView(slot) {
  var o = rkCarPhotoDoc();
  if (!slot || !o[slot]) return;
  var a = rkCarPhotoAll();
  var idx = a.indexOf(o[slot]);
  rkPhotoView('cust', idx < 0 ? 0 : idx);
}
var RK_VSH_EXTRA = 'rk_vsh_extra_v1';
var RK_VSH_MAX = 10;
var rkVsh = {key: '', title: '', plate: '', model: '', tel: '', driver: '', memo: '', photos: [], loc: '', gps: null, busy: false};
function rkVshExtraAll() {
  var all = null;
  try { all = JSON.parse(localStorage.getItem(RK_VSH_EXTRA) || '{}'); } catch (e) { all = null; }
  if (!all || typeof all !== 'object') all = {};
  var a = all[rkVsh.key];
  return Object.prototype.toString.call(a) === '[object Array]' ? a.slice(0, RK_VSH_MAX) : [];
}
function rkVshExtraSave(arr) {
  var all = null;
  try { all = JSON.parse(localStorage.getItem(RK_VSH_EXTRA) || '{}'); } catch (e) { all = null; }
  if (!all || typeof all !== 'object') all = {};
  all[rkVsh.key] = (arr || []).slice(0, RK_VSH_MAX);
  try { localStorage.setItem(RK_VSH_EXTRA, JSON.stringify(all)); return true; } catch (e2) { return false; }
}
function vshEl(id) { return document.getElementById(id); }
function openVehShare(spec) {
  spec = spec || {};
  rkVsh.key = spec.key || 'cust';
  rkVsh.title = spec.title || '내 차';
  rkVsh.plate = spec.plate || '';
  rkVsh.model = spec.model || '';
  rkVsh.tel = spec.tel || '';
  rkVsh.driver = spec.driver || '';
  rkVsh.memo = spec.memo || '';
  rkVsh.photos = spec.photos || [];
  rkVsh.loc = '';
  rkVsh.gps = null;
  rkVsh.busy = false;
  var box = vshEl('veh-share-sheet');
  if (!box) return false;
  try { rkCloseOtherSheets('vehshare'); } catch (e) {}
  box.hidden = false;
  vshPaint();
  try { box.querySelector('.rg-card').scrollTop = 0; } catch (e2) {}
  vshLocGet();
  return true;
}
function closeVehShare() {
  var box = vshEl('veh-share-sheet');
  if (box) box.hidden = true;
}
function openCarShare() {
  try { if (document.body.classList.contains('bf-panel-open')) toggleBelowFold(false); } catch (e0) {}
  var c = custLoad() || {};
  if (!c.car && !c.model && !c.tel) {
    try { setToast(' 먼저 내 차를 등록해 주세요. 등록증과 4면 사진을 저장하면 바로 보낼 수 있어요.'); } catch (e1) {}
    try { return openCustReg(); } catch (e2) { return false; }
  }
  var o = rkCarPhotoDoc(), ph = [];
  var order = ['front', 'rear', 'left', 'right', 'doc'];
  for (var i = 0; i < order.length; i++) {
    if (o[order[i]]) ph.push({label: RK_CAR5_LABEL[order[i]], url: o[order[i]]});
  }
  return openVehShare({
    key: 'cust', title: ' 내 차', plate: c.car || '', model: c.model || '',
    tel: c.tel || '', driver: c.name || '', memo: c.memo || '', photos: ph
  });
}
function openFleetVehShare(no) {
  var v = null, i;
  for (i = 0; i < rkFl.vehicles.length; i++) { if (flPlate(rkFl.vehicles[i].no) === flPlate(no)) { v = rkFl.vehicles[i]; break; } }
  if (!v) { try { setToast('차량을 먼저 골라 주세요.'); } catch (e) {} return false; }
  var spec = {
    key: 'fleet_' + flPlate(v.no), title: ' ' + (rkFl.name || '법인·물류'),
    plate: v.no, model: v.model || '', tel: v.phone || v.manager_phone || '', driver: v.driver || '',
    memo: v.memo || '', photos: []
  };
  rkVsh.busy = true;
  openVehShare(spec);
  rkVsh.busy = true;
  vshPaint();
  if (!rkFl.token) { rkVsh.busy = false; return true; }
  flApi('/api/fleet/vehicles', { token: rkFl.token, action: 'photo_get', no: v.no }).then(function (res) {
    rkVsh.busy = false;
    if (!res.ok) { vshPaint(); return; }
    var d = res.data || {}, ph = [];
    if (d.doc) ph.push({label: '자동차등록증', url: d.doc});
    if (d.front) ph.push({label: '전면', url: d.front});
    if (d.rear) ph.push({label: '후면', url: d.rear});
    if (d.left) ph.push({label: '좌측면', url: d.left});
    if (d.right) ph.push({label: '우측면', url: d.right});
    if (d.side && !d.left && !d.right) ph.push({label: '측면', url: d.side});
    rkVsh.photos = ph;
    vshPaint();
  });
  return true;
}
function vshPaint() {
  var sum = vshEl('vsh-sum');
  if (sum) {
    var L = [];
    L.push(' <b>' + custEsc(rkVsh.plate || '차량번호 미등록') + '</b>' + (rkVsh.model ? ' · ' + custEsc(rkVsh.model) : ''));
    var who = [rkVsh.driver ? '기사 ' + rkVsh.driver : '', rkVsh.tel || ''].filter(Boolean).join(' · ');
    if (who) L.push(' ' + custEsc(who));
    if (rkVsh.memo) L.push(' ' + custEsc(rkVsh.memo));
    L.push(' ' + (rkVsh.loc ? custEsc(rkVsh.loc) : '현재 위치 확인 중…'));
    L.push(' 보낼 사진 <b>' + (rkVsh.photos.length + rkVshExtraAll().length) + '장</b>'
      + (rkVsh.photos.length ? ' (등록 ' + rkVsh.photos.length + '장' : '') + (rkVshExtraAll().length ? (rkVsh.photos.length ? ' · ' : ' (') + '현장 ' + rkVshExtraAll().length + '장)' : (rkVsh.photos.length ? ')' : '')));
    sum.innerHTML = L.join('<br>');
  }
  var host = vshEl('vsh-photos');
  if (host) {
    host.innerHTML = rkVsh.photos.length
      ? rkVsh.photos.map(function (p) {
          return '<div class="vsh-ph"><img src="' + p.url + '" alt="' + custEsc(p.label) + '"><span>' + custEsc(p.label) + '</span></div>';
        }).join('')
      : '<div style="grid-column:1/-1;padding:10px;border:1.4px dashed #fca5a5;border-radius:9px;background:#fef2f2;color:#b91c1c;font-size:11.5px;font-weight:800;text-align:center;line-height:1.6;">'
        + (rkVsh.busy ? '회사 공간에서 사진을 불러오는 중…' : '등록된 사진이 없습니다 —  차량 정보 수정에서 4면 사진과 등록증을 넣어 주세요.') + '</div>';
  }
  if (vshEl('vsh-ph-n')) vshEl('vsh-ph-n').textContent = rkVsh.photos.length + '장';
  var ex = rkVshExtraAll();
  var eh = vshEl('vsh-extra');
  if (eh) {
    var h = ex.map(function (u, i) {
      return '<div class="vsh-ex"><img src="' + u + '" alt="사고·현장 사진 ' + (i + 1) + '"><button type="button" onclick="vshExtraDel(' + i + ')" aria-label="사진 ' + (i + 1) + ' 삭제"><svg class="rk-ico" width="11" height="11" aria-hidden="true" focusable="false"><use href="#i-x"/></svg></button></div>';
    }).join('');
    if (ex.length < RK_VSH_MAX) {
      h += '<button type="button" class="vsh-ex-add" onclick="vshExtraPick(\'cam\')"><span style="font-size:19px;"></span><span>사고·현장</span><span>추가</span></button>';
    }
    eh.innerHTML = h;
  }
  if (vshEl('vsh-extra-n')) vshEl('vsh-extra-n').textContent = ex.length + '/' + RK_VSH_MAX;
}
function vshLocGet() {
  if (!navigator.geolocation) { rkVsh.loc = '위치 사용 불가'; vshPaint(); return; }
  navigator.geolocation.getCurrentPosition(function (pos) {
    var la = pos.coords.latitude, lo = pos.coords.longitude;
    rkVsh.gps = {lat: la, lng: lo};
    rkVsh.loc = '위도 ' + la.toFixed(5) + ', 경도 ' + lo.toFixed(5);
    vshPaint();
    try {
      nearbyReverse(la, lo, 3200, function (j) {
        if (!j) return;
        var a = j.address || {};
        var parts = [j.city || a.city || a.province || '', j.town || a.town || a.county || a.suburb || a.borough || '', a.road || a.village || a.neighbourhood || ''];
        var txt = parts.filter(Boolean).join(' ').trim();
        if (txt) { rkVsh.loc = txt; vshPaint(); }
      });
    } catch (e) {}
  }, function () {
    rkVsh.loc = '위치 권한이 꺼져 있음 (주소를 함께 적어 보내 주세요)';
    vshPaint();
  }, { enableHighAccuracy: true, timeout: 7000, maximumAge: 30000 });
}
function vshExtraPick(from) {
  if (rkVshExtraAll().length >= RK_VSH_MAX) { try { setToast('사고·현장 사진은 10장까지예요.'); } catch (e) {} return; }
  var f = vshEl(from === 'gal' ? 'vsh-gal' : 'vsh-cam');
  if (!f) return;
  try { f.value = ''; } catch (e2) {}
  try { f.click(); } catch (e3) { try { f.dispatchEvent(new MouseEvent('click')); } catch (e4) {} }
  try { setToast(from === 'gal' ? ' 사고·현장 사진을 골라 주세요. (여러 장 가능)' : ' 사고·현장을 찍어 주세요.'); } catch (e5) {}
}
function vshExtraFile(input) {
  if (!input || !input.files || !input.files.length) return;
  var files = Array.prototype.slice.call(input.files, 0, RK_VSH_MAX);
  try { input.value = ''; } catch (e) {}
  var room = RK_VSH_MAX - rkVshExtraAll().length;
  if (room <= 0) { try { setToast('사고·현장 사진은 10장까지예요.'); } catch (e2) {} return; }
  files = files.slice(0, room);
  var pending = files.length, done = 0, added = 0;
  files.forEach(function (f) {
    rkPhotoCompress(f, function (url) {
      if (url) {
        var a = rkVshExtraAll();
        if (a.length < RK_VSH_MAX) { a.push(url); if (rkVshExtraSave(a)) added++; }
      }
      if (++done >= pending) {
        vshPaint();
        try { setToast(added ? (' 사고·현장 사진 ' + added + '장을 더했어요. (' + rkVshExtraAll().length + '/10)') : '사진을 넣지 못했어요.'); } catch (e3) {}
      }
    });
  });
}
function vshExtraDel(i) {
  var a = rkVshExtraAll();
  if (!(i >= 0) || i >= a.length) return;
  a.splice(i, 1);
  rkVshExtraSave(a);
  vshPaint();
}
function vshExtraDelAll() {
  if (!rkVshExtraAll().length) { try { setToast('지울 추가 사진이 없습니다.'); } catch (e) {} return; }
  rkVshExtraSave([]);
  vshPaint();
  try { setToast(' 사고·현장 추가 사진을 모두 지웠어요.'); } catch (e2) {}
}
function vshText() {
  var ex = rkVshExtraAll().length;
  var L = [];
  L.push(' 렉카연대 — 정비·폐차·보험 견적 요청');
  if (rkVsh.plate) L.push('· 차량번호: ' + rkVsh.plate);
  if (rkVsh.model) L.push('· 차종/톤수: ' + rkVsh.model);
  if (rkVsh.driver) L.push('· 기사/소유자: ' + rkVsh.driver);
  if (rkVsh.tel) L.push('· 연락처: ' + rkVsh.tel);
  if (rkVsh.memo) L.push('· 메모: ' + rkVsh.memo);
  L.push('· 현재 위치: ' + (rkVsh.loc || '확인 안 됨'));
  var docN = 0, sideN = 0;
  for (var i = 0; i < rkVsh.photos.length; i++) {
    if (rkVsh.photos[i].label.indexOf('등록증') >= 0) docN++; else sideN++;
  }
  L.push('· 사진: ' + (rkVsh.photos.length + ex) + '장 (자동차등록증 ' + docN + ' · 차량 4면 ' + sideN + (ex ? ' · 사고·현장 ' + ex : '') + ')');
  if (rkVsh.gps) L.push('· 지도: https://map.naver.com/p?c=' + rkVsh.gps.lng.toFixed(6) + ',' + rkVsh.gps.lat.toFixed(6) + ',16');
  L.push('· 요청: 정비·수리 / 폐차 / 보험 견적 부탁드립니다.');
  return L.join('\n');
}
function rkDataUrlFile(url, name) {
  try {
    var p = String(url || '').split(',');
    if (p.length < 2 || p[0].indexOf('base64') < 0) return null;
    var m = p[0].match(/data:([^;]+);/);
    var bin = atob(p[1]);
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    var type = (m && m[1]) || 'imageJPEG'.replace('image', 'image/');
    var ext = type.indexOf('png') >= 0 ? 'png' : 'jpg';
    return new File([arr], name + '.' + ext, {type: type});
  } catch (e) { return null; }
}
function vshFiles() {
  var out = [], i, p;
  for (i = 0; i < rkVsh.photos.length; i++) {
    var lbl = String(rkVsh.photos[i].label || '차량').replace(/[\\/:*?"<>|]/g, '');
    p = rkDataUrlFile(rkVsh.photos[i].url, (rkVsh.plate || '차량') + '_' + (i + 1) + '_' + lbl);
    if (p) out.push(p);
  }
  var ex = rkVshExtraAll();
  for (i = 0; i < ex.length; i++) {
    p = rkDataUrlFile(ex[i], (rkVsh.plate || '차량') + '_현장_' + (i + 1));
    if (p) out.push(p);
  }
  return out;
}
function vshShare() {
  var text = vshText();
  var files = vshFiles();
  var can = false;
  if (files.length && navigator.share && navigator.canShare) {
    try { can = navigator.canShare({files: files}); } catch (e) { can = false; }
  }
  if (can) {
    try {
      var pr = navigator.share({files: files, title: '렉카연대 차량 정보 · ' + (rkVsh.plate || '내 차'), text: text});
      if (pr && pr.then) pr.then(function () { try { setToast(' 공유 창에서 카톡·문자를 골라 보내 주세요.'); } catch (e) {} },
        function (err) { if (!err || err.name !== 'AbortError') { vshCopy(); } });
      else { try { setToast(' 공유 창에서 카톡·문자를 골라 보내 주세요.'); } catch (e2) {} }
      return;
    } catch (e3) {}
  }
  if (navigator.share) {
    try {
      navigator.share({title: '렉카연대 차량 정보 · ' + (rkVsh.plate || '내 차'), text: text}).catch(function () {});
      try { setToast(' 사진은  사진 저장으로 내려받은 뒤 공유 창에 첨부해 주세요.'); } catch (e4) {}
      return;
    } catch (e5) {}
  }
  vshCopy();
  try { setToast(' 내용을 복사했어요. 카톡·문자에 붙여 넣고 사진은  사진 저장으로 첨부해 주세요.'); } catch (e6) {}
}
function vshCopy() {
  var text = vshText();
  var done = function () { try { setToast(' 보낼 내용을 복사했어요. 카톡·문자에 붙여 넣어 주세요.'); } catch (e) {} };
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(done, function () { rkVshCopyFallback(text, done); }); return; }
  } catch (e2) {}
  rkVshCopyFallback(text, done);
}
function rkVshCopyFallback(text, done) {
  try {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    if (done) done();
  } catch (e) {}
}
function vshSms() {
  var text = vshText();
  var num = String(rkVsh.tel || '').replace(/[^0-9]/g, '');
  try {
    var a = document.createElement('a');
    a.href = 'sms:' + num + '?body=' + encodeURIComponent(text);
    document.body.appendChild(a); a.click(); a.remove();
    setToast(' 문자 창을 열었어요. 사진은  공유에서 카톡·문자를 골라 함께 보내 주세요.');
  } catch (e) {}
}
function vshSavePhotos() {
  var files = vshFiles();
  if (!files.length) { try { setToast('저장할 사진이 없습니다.'); } catch (e) {} return; }
  var i = 0;
  var next = function () {
    if (i >= files.length) { try { setToast(' 사진 ' + files.length + '장을 저장했어요.'); } catch (e) {} return; }
    var f = files[i++];
    try {
      var u = URL.createObjectURL(f);
      var a = document.createElement('a');
      a.href = u; a.download = f.name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { try { URL.revokeObjectURL(u); } catch (e2) {} }, 4000);
    } catch (e3) {}
    setTimeout(next, 320);
  };
  next();
}
function vshRegCar() {
  if (String(rkVsh.key).indexOf('fleet_') === 0) {
    closeVehShare();
    try { openFleet(); } catch (e) {}
    return;
  }
  closeVehShare();
  try { openCustReg(); } catch (e2) {}
}
function rkPhotoCompress(file, cb) {
  try {
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
      if (!w || !h) { URL.revokeObjectURL(url); cb(''); return; }
      var sc2 = Math.min(1, RK_PH_EDGE / Math.max(w, h));
      var cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(w * sc2));
      cv.height = Math.max(1, Math.round(h * sc2));
      var cx = cv.getContext('2d');
      cx.drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      var out = '';
      try { out = cv.toDataURL('image/jpeg', RK_PH_Q); } catch (e) { out = ''; }
      cb(out);
    };
    img.onerror = function () { URL.revokeObjectURL(url); cb(''); };
    img.src = url;
  } catch (e) { cb(''); }
}
function rkPhotoPick(kind, from) {
  kind = kind || rkRegKindNow() || 'cust';
  if (kind === 'cust') return rkCarPhotoPick('', from);
  if (rkPhotoLoad(kind).length >= RK_PH_MAX) {
    try { setToast('차량 사진은 4장까지 넣을 수 있어요. 한 장을 지우고 다시 넣어 주세요.'); } catch (e) {}
    return false;
  }
  var f = rkRegEl(kind, from === 'gal' ? 'photo-gal' : 'photo-cam');
  if (!f) return false;
  try { f.value = ''; } catch (e) {}
  try { f.click(); } catch (e) { try { f.dispatchEvent(new MouseEvent('click')); } catch (e2) {} }
  rkRegFlash(kind, from, true);
  try { setToast(from === 'gal' ? (' 갤러리(앨범)에서 ' + (kind === 'partner' ? '회사 대표 사진' : '차량 사진') + '을 골라 주세요. (최대 4장) 창이 안 열리면 깜빡이는  버튼을 한 번 눌러 주세요.') : (' ' + (kind === 'partner' ? '회사 대표 사진' : '차량 사진') + '을 카메라로 찍어 주세요. 창이 안 열리면 깜빡이는  버튼을 한 번 눌러 주세요.')); } catch (e) {}
  return true;
}
function rkPhotoFile(input, kind) {
  if (!input || !input.files || !input.files.length) return;
  var files = Array.prototype.slice.call(input.files, 0, RK_PH_MAX);
  try { input.value = ''; } catch (e) {}
  var cur = rkPhotoLoad(kind), room = RK_PH_MAX - cur.length;
  if (room <= 0) { try { setToast('차량 사진은 4장까지 넣을 수 있어요.'); } catch (e) {} return; }
  files = files.slice(0, room);
  var pending = files.length, done = 0, added = 0;
  if (!pending) return;
  var finish = function () {
    done++;
    if (done < pending) return;
    rkPhotoRender(kind);
    rkPhotoSaved(kind);
    try {
      setToast(added ? (' 차량 사진 ' + added + '장을 넣었어요. (' + rkPhotoLoad(kind).length + '/4)')
                     : '사진을 넣지 못했어요. 다른 사진으로 다시 해 주세요.');
    } catch (e) {}
    if (added) say('차량 사진을 넣었습니다.');
  };
  files.forEach(function (f) {
    rkPhotoCompress(f, function (dataUrl) {
      if (dataUrl) {
        var a = rkPhotoLoad(kind);
        if (a.length < RK_PH_MAX) {
          a.push(dataUrl);
          if (rkPhotoStore(kind, a)) added++;
        }
      }
      finish();
    });
  });
}
function rkPhotoRender(kind) {
  if (kind === 'cust') { rkCarPhotoRender(); return; }
  var grid = rkRegEl(kind, 'photo-grid'), n = rkRegEl(kind, 'photo-n');
  var a = rkPhotoLoad(kind), html = '', i;
  if (n) n.textContent = a.length + '/' + RK_PH_MAX;
  if (grid) {
    for (i = 0; i < a.length; i++) {
      html += '<div class="rg-ph-item"><img src="' + a[i] + '" alt="차량 사진 ' + (i + 1) + '" onclick="rkPhotoView(\'' + kind + '\',' + i + ')">'
        + '<button type="button" class="rg-ph-del" onclick="rkPhotoDel(\'' + kind + '\',' + i + ')" aria-label="사진 ' + (i + 1) + ' 삭제"><svg class="rk-ico" width="11" height="11" aria-hidden="true" focusable="false"><use href="#i-x"/></svg></button></div>';
    }
    if (a.length < RK_PH_MAX) {
      html += '<button type="button" class="rg-ph-add" onclick="rkPhotoPick(\'' + kind + '\',\'cam\')" aria-label="차량 사진 찍기">' + rkIcoUse('i-camera', 20, '') + '<span>추가</span></button>';
      for (i = a.length + 1; i < RK_PH_MAX; i++) html += '<span class="rg-ph-empty">＋</span>';
    }
    grid.innerHTML = html;
  }
  var full = a.length >= RK_PH_MAX;
  ['photo-cambtn', 'photo-galbtn'].forEach(function (id) {
    var b = rkRegEl(kind, id);
    if (b) { b.disabled = full; b.style.opacity = full ? '0.5' : ''; }
  });
}
function rkPhotoSaved(kind) { try { if (kind === 'partner') prtSavedView(); else custSavedView(); } catch (e) {} }
function rkPhotoDel(kind, i) {
  var a = rkPhotoLoad(kind);
  if (!(i >= 0) || i >= a.length) return;
  a.splice(i, 1);
  rkPhotoStore(kind, a);
  rkPhotoRender(kind);
  rkPhotoSaved(kind);
  try { setToast('차량 사진 한 장을 지웠어요.'); } catch (e) {}
}
function rkPhotoView(kind, i) {
  var a = rkPhotoLoad(kind);
  if (!a.length) return;
  rkPhView = {kind: kind, i: Math.max(0, Math.min(a.length - 1, i))};
  var box = custE('rk-ph-view'), img = custE('rk-ph-view-img'), cnt = custE('rk-ph-view-n');
  if (img) img.src = a[rkPhView.i];
  if (cnt) cnt.textContent = (rkPhView.i + 1) + ' / ' + a.length;
  if (box) box.hidden = false;
}
function rkPhotoViewMove(d) {
  var a = rkPhotoLoad(rkPhView.kind);
  if (!a.length) { rkPhotoViewClose(); return; }
  rkPhView.i = (rkPhView.i + d + a.length) % a.length;
  var img = custE('rk-ph-view-img'), cnt = custE('rk-ph-view-n');
  if (img) img.src = a[rkPhView.i];
  if (cnt) cnt.textContent = (rkPhView.i + 1) + ' / ' + a.length;
}
function rkPhotoViewClose() { var box = custE('rk-ph-view'); if (box) box.hidden = true; }
function rkRegSheetCmd(text) {
  var kind = rkRegKindNow();
  if (!kind) return false;
  var t = String(text || '').replace(/\s+/g, ' ').trim();
  if (!t) return false;
  var gal = /갤러리|앨범|사진\s*첨부|사진\s*선택|사진\s*고르|불러오기|불러와|파일\s*선택/.test(t);
  var cam = /카메라|촬영|찍/.test(t);
  var doc = /등록증|등록\s*증|자동차등록|사업자등록/.test(t);
  var ph = /(차|차량|트럭|렉카|구난|내차)\s*사진|(회사|업체|사무실|작업장|대표)\s*사진|사진\s*(추가|넣|올|등록|첨부)/.test(t);
  var manual = /수동|직접\s*입력|직접\s*적|손으로|키보드|입력\s*창|칸을\s*열|펼쳐|펼치/.test(t);
  if (manual) {
    rkManualSet(kind, true);
    try { setToast(' 입력칸을 펼쳤어요. 직접 적으시면 됩니다.'); } catch (e) {}
    say('수동 입력칸을 펼쳤습니다.');
    return true;
  }
  if (doc) {
    rkOcrPick(kind, gal && !cam ? 'gal' : 'cam');
    say(gal ? '갤러리에서 등록증 사진을 골라 주세요.' : '등록증을 카메라로 찍어 주세요.');
    return true;
  }
  if (ph) {
    rkPhotoPick(kind, gal && !cam ? 'gal' : 'cam');
    say(gal ? '갤러리에서 차량 사진을 골라 주세요.' : '차량 사진을 카메라로 찍어 주세요.');
    return true;
  }
  if (gal) {
    rkOcrPick(kind, 'gal');
    say('갤러리에서 등록증 사진을 골라 주세요. 차량 사진은 “차량 사진 갤러리”라고 말씀해 주세요.');
    return true;
  }
  if (cam) {
    rkOcrPick(kind, 'cam');
    say('등록증을 카메라로 찍어 주세요.');
    return true;
  }
  return false;
}
var RK_FB_KEY = 'rk_fb_hist_v1';
var FB_TOPICS = ['화면이 불편해요', '글자가 잘 안 보여요', '안내가 틀려요', '기능을 추가해 주세요', '출동 접수가 안 돼요', '그 밖의 의견'];
function rkFbState(msg, err) { custState('fb-state', msg, err); }
function rkFbHistLoad() {
  try {
    var a = JSON.parse(localStorage.getItem(RK_FB_KEY) || '[]');
    return Object.prototype.toString.call(a) === '[object Array]' ? a : [];
  } catch (e) { return []; }
}
function rkFbHistSave(a) { try { localStorage.setItem(RK_FB_KEY, JSON.stringify(a.slice(0, 20))); return true; } catch (e) { return false; } }
function rkFbHistAdd(text) {
  var a = rkFbHistLoad();
  a.unshift({at: custStamp(), text: String(text || '')});
  rkFbHistSave(a);
  rkFbRender();
}
function rkFbHistDel(i) {
  var a = rkFbHistLoad();
  i = parseInt(i, 10);
  if (!(i >= 0) || i >= a.length) return;
  a.splice(i, 1);
  rkFbHistSave(a);
  rkFbRender();
}
function rkFbHistClear() {
  var a = rkFbHistLoad();
  if (!a.length) return;
  rkFbHistSave([]);
  rkFbRender();
  try { setToast('보낸 피드백 기록을 모두 지웠어요.'); } catch (e) {}
}
function rkFbRender() {
  var a = rkFbHistLoad();
  var badge = custE('fb-hist-badge'), list = custE('fb-hist-list');
  var empty = custE('fb-hist-empty'), clr = custE('fb-hist-clear');
  if (badge) badge.textContent = a.length + '건';
  if (clr) clr.hidden = !a.length;
  if (empty) empty.hidden = !!a.length;
  if (!list) return;
  var out = [], n = Math.min(a.length, 6), i, e, body;
  for (i = 0; i < n; i++) {
    e = a[i] || {};
    body = String(e.text || '').split('\n').filter(function (x) { return x && x.indexOf('보낸 시각') < 0; }).join(' ').slice(0, 120);
    out.push('<div class="rh-item"><span class="rh-num">' + (i + 1) + '</span>'
      + '<span class="rh-body"><b>' + custEsc(body || '(내용 없음)') + '</b>'
      + '<span class="rh-when"> ' + custEsc(e.at || '') + '</span></span>'
      + '<button type="button" class="rh-del" onclick="rkFbHistDel(' + i + ')" aria-label="이 기록 지우기"><svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-trash"/></svg></button></div>');
  }
  list.innerHTML = out.join('');
}
function rkFbChips() {
  var host = custE('fb-chips');
  if (!host || host._built) return;
  host._built = true;
  host.innerHTML = FB_TOPICS.map(function (t) {
    return '<button type="button" class="fb-chip" onclick="rkFbChip(this)">' + custEsc(t) + '</button>';
  }).join('');
}
function rkFbChip(btn) {
  var ta = custE('fb-text');
  if (!ta || !btn) return;
  var add = String(btn.textContent || '').trim();
  var cur = String(ta.value || '').replace(/\s+$/, '');
  ta.value = (cur ? cur + '\n' : '') + '· ' + add + ' — ';
  try { ta.focus(); } catch (e) {}
}
function openFeedback(voice) {
  var box = custE('rk-fb-sheet');
  if (!box) return false;
  try { rkCloseOtherSheets(''); } catch (e) {}
  rkFbChips();
  rkFbRender();
  rkFbState('');
  box.hidden = false;
  try { box.querySelector('.rg-card').scrollTop = 0; } catch (e) {}
  if (window.__rkStat) { try { window.__rkStat('feedback_open', '피드백'); } catch (e) {} }
  if (voice) say('개선할 부분과 피드백을 적어 주세요. 다 적으시면 피드백 보내기를 누르면 사장님께 문자가 갑니다.');
  return true;
}
function closeFeedback() {
  var box = custE('rk-fb-sheet');
  if (box) box.hidden = true;
  /* v606 — 대문 위로 띄운 피드백 창을 닫으면 대문이 다시 제자리 */
  try { document.body.classList.remove('rk-fb-over-gate'); } catch (eCfg) {}
  try { fbVoiceStop(false, ''); } catch (e) {}
}
function rkFbBody() {
  var ta = custE('fb-text');
  return ta ? String(ta.value || '').replace(/\s+$/, '') : '';
}
function rkFbFull() {
  var body = rkFbBody();
  if (!body) return '';
  return '[렉카연대 24시 앱 피드백]\n' + body + '\n\n보낸 시각: ' + custStamp();
}
function rkFbSend() {
  var body = rkFbBody();
  if (!body) {
    rkFbState('보낼 내용을 먼저 적거나 “ 음성으로 말해서 적기”로 말씀해 주세요.', true);
    try { setToast('보낼 내용을 먼저 적어 주세요.'); } catch (e) {}
    return false;
  }
  var full = rkFbFull();
  rkFbHistAdd(full);
  try { rkLearnLog('feedback', body, 'user_feedback'); rkLearnFlush(true); } catch (e) {}
  /* v606 — 10분 감시(ai-proxy)와 별개로, 렉카연대 fleet 서버에도 한 건 남긴다.
     관리자모드 [시스템] 화면의 '손님 개선·피드백' 목록이 이 값을 바로 읽는다. */
  try { rkFbServerSave(body); } catch (eFb1) {}
  /* @RKMINI-FB-BEGIN */
  var url = 's' + 'ms:01087534982?body=' + encodeURIComponent(full);
  try {
    var a = document.createElement('a');
    a.href = url;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch (e) {}
  rkFbState(' 사장님 010-8753-4982 문자로 피드백을 담았어요. 보내기만 누르면 접수됩니다.');
  try { setToast(' 010-8753-4982 문자로 담았어요. 보내기만 누르세요.'); } catch (e) {}
  /* @RKMINI-FB-END */
  if (window.__rkStat) { try { window.__rkStat('feedback_send', '피드백'); } catch (e) {} }
  return true;
}
var RK_FB_SRV = 'https://rekka-fleet.mokis6440.workers.dev';
function rkFbServerSave(text) {
  var t = String(text || '').replace(/\s+$/, '');
  if (!t) return;
  var ua = '';
  try { ua = String(navigator.userAgent || '').slice(0, 90); } catch (e0) {}
  try {
    fetch(RK_FB_SRV + '/api/fb/save', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: '4984', text: t.slice(0, 1200), page: '대문 20번 개선·피드백', ver: 'v607', ua: ua })
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (d && d.ok) { try { setToast('피드백이 사장님께 접수됐습니다. 고맙습니다.'); } catch (e1) {} }
    })['catch'](function () {});
  } catch (e2) {}
}
function rkFbAdminList(into) {
  var box = into || custE('adm-fb-list');
  if (!box) return;
  box.innerHTML = '<div style="padding:8px;font-size:11px;font-weight:800;color:#64748b;">불러오는 중…</div>';
  fetch(RK_FB_SRV + '/api/fb/list?key=' + encodeURIComponent(admKey() || '4984'), { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      var items = (d && d.items) || [];
      if (!items.length) { box.innerHTML = '<div style="padding:8px;font-size:11px;font-weight:800;color:#64748b;">아직 손님이 남긴 피드백이 없습니다.</div>'; return; }
      var h = '';
      for (var i = 0; i < items.length && i < 30; i++) {
        var it = items[i] || {};
        var at = String(it.at || '').replace('T', ' ').slice(0, 16);
        h += '<div style="padding:7px 8px;border:1px solid #e2e8f0;border-radius:9px;background:#fff;margin-top:4px;">'
          + '<div style="font-size:9.5px;font-weight:900;color:#0369a1;">' + admEsc(at) + ' · ' + admEsc(String(it.page || '앱')) + (it.ver ? ' · ' + admEsc(String(it.ver)) : '') + '</div>'
          + '<div style="font-size:11px;font-weight:700;color:#0f172a;line-height:1.45;white-space:pre-wrap;margin-top:2px;">' + admEsc(String(it.text || '')) + '</div>'
          + '</div>';
      }
      box.innerHTML = h;
    })['catch'](function () {
      box.innerHTML = '<div style="padding:8px;font-size:11px;font-weight:800;color:#b45309;">목록을 불러오지 못했습니다(연결 확인).</div>';
    });
}
function rkFbAdminAsk() {
  if (admKey()) { try { closeFeedback(); } catch (e0) {} try { openAdminSheet(); admTab('sys'); } catch (e1) {} return; }
  if (window.rkGateAdminAsk) { window.rkGateAdminAsk(); return; }
  try { setToast('관리자 인증 창을 열지 못했습니다.'); } catch (e2) {}
}
function rkFbCopy() {
  var full = rkFbFull();
  if (!full) { rkFbState('복사할 내용을 먼저 적어 주세요.', true); return; }
  copyText(full, function (ok) {
    rkFbState(ok ? ' 피드백 내용을 복사했어요. 문자·카톡에 붙여 넣어 010-8753-4982로 보내 주세요.' : '길게 눌러 복사해 주세요.', !ok);
  });
}
var fbRec = null, fbSaid = '', fbTimer = null, fbSession = 0, fbTick = null;
var fbHold = false;
var fbWant = false;
var fbBase = '';
var fbDone = '';
var fbInterim = '';
var fbPrompted = false;
var fbHeldRt = false;
var fbFirstN = 0;
var FB_FIRST_MS = 15000;
var FB_SIL_MS = 5000;
var FB_COUNT_S = 4;
var FB_PROMPT = '다른 말씀 없으실까요? 잠시 후 자동으로 등록해 드릴게요.';
var FB_MSG1 = '다른 말씀 없으실까요?';
var FB_MSG2 = '더 하실 말씀이 없으시면';
function fbMicHeld() { return !!fbHold; }
window.rkFbMicHeld = fbMicHeld;
function fbLive(msg) { var l = custE('fb-live'); if (l) l.textContent = msg || ''; }
function fbAutoBar(show, msg) {
  var box = custE('fb-auto');
  if (!box) return;
  box.hidden = !show;
  var m = custE('fb-auto-msg');
  if (m && msg != null) m.textContent = msg;
}
function fbSetCount(n) { var e = custE('fb-auto-n'); if (e) e.textContent = String(Math.max(0, n)); }
function fbClearTimers() {
  if (fbTimer) { clearTimeout(fbTimer); fbTimer = null; }
  if (fbTick) { clearInterval(fbTick); fbTick = null; }
}
function fbEcho(t) {
  var strip = function (x) {
    return String(x || '').replace(/\s+/g, '').replace(/[.,?!~…"'“”‘’·]/g, '');
  };
  var n = strip(t);
  if (n.length < 6) return false;
  var p = strip(FB_PROMPT + FB_MSG1 + FB_MSG2 + '잠시후자동으로등록해드릴게요');
  return p.indexOf(n) >= 0;
}
function fbJoin(base, add) {
  var b = String(base == null ? '' : base).replace(/\s+/g, ' ').trim();
  var a = String(add == null ? '' : add).replace(/\s+/g, ' ').trim();
  if (!b) return a;
  if (!a) return b;
  var bp = b.split(' '), ap = a.split(' ');
  var mx = Math.min(bp.length, ap.length, 8), k;
  for (k = mx; k > 0; k--) {
    if (bp.slice(bp.length - k).join(' ') === ap.slice(0, k).join(' ')) {
      var rest = ap.slice(k).join(' ');
      return rest ? b + ' ' + rest : b;
    }
  }
  return b + ' ' + a;
}
function fbPaint() {
  var ta = custE('fb-text');
  var said = (String(fbSaid || '') + (fbInterim ? ' ' + String(fbInterim) : '')).replace(/\s+/g, ' ').trim();
  var out = String(fbBase || '').replace(/\s+$/, '');
  if (said) out = (out ? out + ' ' : '') + said;
  if (out.length > 600) out = out.slice(0, 600);
  if (ta) {
    ta.value = out;
    try { ta.scrollTop = ta.scrollHeight; } catch (e) {}
  }
}
function fbHoldOn() {
  if (fbHold) return;
  fbHold = true;
  fbHeldRt = (typeof rkRtActive !== 'undefined' && rkRtActive) || (typeof rkRtConnecting !== 'undefined' && rkRtConnecting);
  try { if (typeof rkHfArm !== 'undefined' && rkHfArm) { clearTimeout(rkHfArm); rkHfArm = null; } } catch (e1) {}
  try { if (typeof rkHfStopRec === 'function') rkHfStopRec(); } catch (e2) {}
  try { if (typeof rkHfBargeStop === 'function') rkHfBargeStop(); } catch (e3) {}
  try { if (typeof rkChatAskStop === 'function') rkChatAskStop(); } catch (e4) {}
  try { if (typeof stopListening === 'function') stopListening(); } catch (e5) {}
  try { if (typeof rkRtActive !== 'undefined' && rkRtActive) rkRtStop(true); } catch (e6) {}
  try { if (typeof stopSpeaking === 'function') stopSpeaking(); } catch (e7) {}
}
function fbHoldOff() {
  if (!fbHold) return;
  fbHold = false;
  fbWant = false;
  if (fbHeldRt) {
    fbHeldRt = false;
    try { setToast(' 실시간 음성 대화는 피드백을 받는 동안 잠시 멈췄어요. 이어서 하시려면 말하기 버튼을 눌러 주세요.'); } catch (e8) {}
  }
  /* 원래 ‘음성으로 실행’(계속 듣기)이 켜져 있었으면 그대로 돌려놓는다 */
  try { if (typeof rkHfOn !== 'undefined' && rkHfOn && typeof rkHfLater === 'function') rkHfLater(900); } catch (e9) {}
}
function fbVoiceBtn(on) {
  var b = custE('fb-btn');
  if (!b) return;
  b.classList.toggle('on', !!on);
  b.textContent = on ? ' 듣는 중… (다시 누르면 멈춤)' : ' 음성으로 말해서 적기';
}
function fbPauseRec() {
  fbWant = false;
  var rec = fbRec;
  fbRec = null;
  if (rec) {
    try { rec.onresult = null; rec.onend = null; rec.onerror = null; rec.onstart = null; } catch (e) {}
    try { rec.stop(); } catch (e) {}
    try { rec.abort(); } catch (e) {}
  }
}
function fbLater(sid) {
  setTimeout(function () {
    if (sid === fbSession && fbHold && fbWant) fbListen();
  }, 600);
}
function fbListen() {
  if (!fbHold) return false;
  if (fbRec) return true;
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return false;
  var sid = fbSession;
  fbDone = String(fbSaid || '');        /* 앞선 인식 세션의 확정 글은 따로 남긴다 */
  var rec = null;
  try { rec = new SR(); } catch (e0) { fbWant = true; fbLater(sid); return false; }
  fbRec = rec;
  fbWant = true;
  rec.lang = 'ko-KR';
  rec.interimResults = true;
  rec.continuous = true;
  rec.maxAlternatives = 1;
  rec.onstart = function () {
    if (sid !== fbSession) return;
    fbLive('듣고 있어요… 불편한 점을 편하게 말씀해 주세요.');
  };
  rec.onresult = function (ev) {
    if (sid !== fbSession || fbRec !== rec) return;
    var fin = '', mid = '', i;
    for (i = 0; i < ev.results.length; i++) {
      var r = ev.results[i];
      var tx = (r && r[0] && r[0].transcript) || '';
      if (!tx) continue;
      if (r.isFinal) fin += ' ' + tx;
      else mid += ' ' + tx;
    }
    var incoming = (fin + ' ' + mid).replace(/\s+/g, ' ').trim();
    if (fbEcho(incoming)) return;                /* 앱이 읽은 안내를 되들은 것 */
    fbSaid = fbJoin(fbDone, fin);
    fbInterim = String(mid || '').replace(/\s+/g, ' ').trim();
    /* 더 말하면 세던 자동 등록을 멈추고 이어서 받아쓴다 */
    fbClearTimers();
    fbAutoBar(false);
    fbPaint();
    fbLive(' 말한 내용이 아래 칸에 그대로 적히고 있어요.');
    fbArmSilence();
  };
  rec.onerror = function (ev) {
    if (sid !== fbSession) return;
    var err = (ev && ev.error) || '';
    fbRec = null;
    if (err === 'not-allowed' || err === 'service-not-allowed') {
      fbVoiceStop(true, '마이크 권한이 꺼져 있어요. 주소창 옆 마이크를 허용하거나 글로 적어 주세요.');
      return;
    }
    if (fbWant) fbLater(sid);                    /* no-speech·aborted·network — 계속 듣는다 */
  };
  rec.onend = function () {
    if (sid !== fbSession) return;
    fbRec = null;
    if (fbWant) fbLater(sid);                    /* 브라우저가 닫아도 다시 열어 이어서 받아쓴다 */
  };
  try { rec.start(); } catch (e1) { fbRec = null; fbLater(sid); return false; }
  return true;
}
function fbArmSilence() {
  if (fbTimer) { clearTimeout(fbTimer); fbTimer = null; }
  var sid = fbSession;
  fbTimer = setTimeout(function () {
    fbTimer = null;
    if (sid !== fbSession || !fbHold) return;
    if (fbPrompted) fbCountdown(FB_MSG2); else fbAskMore();
  }, FB_SIL_MS);
}
function fbFirstWait() {
  if (fbTimer) { clearTimeout(fbTimer); fbTimer = null; }
  var sid = fbSession;
  fbTimer = setTimeout(function () {
    fbTimer = null;
    if (sid !== fbSession || !fbHold) return;
    if (String(fbSaid + fbInterim).trim()) return;
    fbFirstN++;
    if (fbFirstN >= 2) {
      fbVoiceStop(false, '말씀이 들리지 않아 음성 입력을 멈췄어요. 다시 눌러 말씀해 주시거나 글로 적어 주세요.');
      return;
    }
    fbLive('아직 듣고 있어요… 불편한 점을 편하게 말씀해 주세요.');
    fbFirstWait();
  }, FB_FIRST_MS);
}
function fbAskMore() {
  var sid = fbSession;
  fbPrompted = true;
  fbPauseRec();
  fbAutoBar(true, FB_MSG1);
  fbSetCount(FB_COUNT_S);
  fbLive(FB_PROMPT);
  var started = false;
  var go = function () {
    if (started || sid !== fbSession || !fbHold) return;
    started = true;
    fbCountdown(FB_MSG1);
  };
  try { speak(FB_PROMPT, 'ko-KR', go); } catch (e) { go(); }
  setTimeout(go, 9000);                          /* 읽기 신호가 오지 않는 폰에서도 9초 뒤 센다 */
}
function fbCountdown(msg) {
  var sid = fbSession;
  fbClearTimers();
  fbAutoBar(true, msg || FB_MSG2);
  fbLive('잠시 후 자동으로 등록해 드려요. 더 하실 말씀이 있으면 그대로 말씀해 주세요.');
  var n = FB_COUNT_S;
  fbSetCount(n);
  fbTick = setInterval(function () {
    if (sid !== fbSession) { fbClearTimers(); return; }
    n--;
    fbSetCount(n);
    if (n <= 0) { fbClearTimers(); fbAutoRegister(); }
  }, 1000);
  fbListen();                                    /* 세는 동안 더 말하면 자동 등록을 멈춘다 */
}
function fbAutoCancel() {
  fbClearTimers();
  fbAutoBar(false);
  fbPauseRec();
  fbVoiceStop(false, '');
  try { rkFbState('음성 입력을 멈췄어요. 적힌 내용은 그대로 남아 있어요. 확인하고 보내 주세요.'); } catch (e) {}
}
function fbAutoEdit() {
  fbClearTimers();
  fbAutoBar(false);
  fbPauseRec();
  fbVoiceStop(false, '');
  try { var ta = custE('fb-text'); if (ta) ta.focus(); } catch (e) {}
  try { rkFbState(' 직접 고칠 수 있어요. 말한 내용은 위 칸에 그대로 있습니다.'); } catch (e) {}
}
function fbAutoNow() {
  fbClearTimers();
  fbAutoBar(false);
  fbAutoRegister();
}
function fbAutoRegister() {
  var sid = fbSession;
  fbClearTimers();
  fbAutoBar(false);
  if (sid !== fbSession) return;
  var txt = rkFbBody();
  fbVoiceStop(false, '');
  if (!txt) {
    try { rkFbState('말한 내용이 없어 자동 등록을 멈췄어요. 글로 적어 주세요.', true); } catch (e0) {}
    try { setToast('말한 내용이 없어 자동 등록을 멈췄어요.'); } catch (e1) {}
    return;
  }
  try { rkFbState(' 말한 내용으로 자동 등록합니다…'); } catch (e2) {}
  var ok = false;
  try { ok = rkFbSend(); } catch (e3) { ok = false; }
  if (ok) {
    try { rkFbState(' 말씀하신 내용으로 자동 등록했어요. 문자 앱에서 전송만 눌러 주세요.'); } catch (e4) {}
    try { setToast(' 자동 등록 완료 — 문자 앱에서 전송만 눌러 주세요.'); } catch (e5) {}
  }
}
function fbVoiceStop(err, msg) {
  fbSession++;
  fbWant = false;
  fbClearTimers();
  fbAutoBar(false);
  var r = fbRec;
  fbRec = null;
  if (r) {
    try { r.onresult = null; r.onend = null; r.onerror = null; r.onstart = null; } catch (e) {}
    try { r.stop(); } catch (e) {}
    try { r.abort(); } catch (e) {}
  }
  fbVoiceBtn(false);
  if (!err) fbLive('');
  try { fbHoldOff(); } catch (e) {}
  if (msg) { try { setToast(msg); } catch (e) {} }
}
function fbVoiceStart() {
  if (fbRec || fbHold) { fbVoiceStop(false, ''); return; }
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    try { setToast('이 브라우저는 음성 인식을 지원하지 않아요. 글로 적어 주세요.'); } catch (e) {}
    return;
  }
  fbHoldOn();                                    /* 먼저 메인 음성을 닫는다 */
  var ta = custE('fb-text');
  fbBase = ta ? String(ta.value || '').replace(/\s+$/, '') : '';
  fbSaid = '';
  fbDone = '';
  fbInterim = '';
  fbPrompted = false;
  fbFirstN = 0;
  fbAutoBar(false);
  fbVoiceBtn(true);
  fbLive('듣고 있어요… 불편한 점을 편하게 말씀해 주세요.');
  fbFirstWait();
  if (!fbListen()) {
    fbVoiceStop(true, '마이크를 켜지 못했어요. 마이크 권한을 확인하거나 글로 적어 주세요.');
  }
}
function rkFbCmd(text) {
  var t = String(text || '').replace(/\s+/g, ' ').trim();
  if (!t) return false;
  var want = /피드백|건의|의견\s*(보내|남기|주|내|쓰)|개선\s*(할\s*부분|사항|요청|의견|문의)|개선\s*문의|불편\s*사항|불편\s*문의|앱\s*개선/.test(t);
  if (rkShown('rk-fb-sheet')) {
    if (/보내|전송|접수|전달/.test(t) && !/닫|취소|지워/.test(t)) { rkFbSend(); return true; }
    if (/복사/.test(t)) { rkFbCopy(); return true; }
    if (want) return true;
  }
  if (want) { openFeedback(true); return true; }
  return false;
}
var CUST_V_LABELS = [
  ['name', /(?:고객\s*성함|고객명|성함|이름|고객)/],
  ['tel', /(?:연락처|전화번호|휴대폰|휴대전화|핸드폰|전화)/],
  ['car', /(?:차량\s*번호|차번|차번호|번호판)/],
  ['model', /(?:차종|톤수|차량)/],
  ['area', /(?:주\s*운행\s*지역|운행\s*지역|운행지|주\s*운행지|지역)/],
  ['memo', /(?:메모|특이\s*사항|참고\s*사항|비고)/]
];
function rkVoiceSeg(t, labels) {
  var pos = [], i, m;
  for (i = 0; i < labels.length; i++) {
    var re = new RegExp(labels[i][1].source, 'g');
    while ((m = re.exec(t)) !== null) {
      pos.push({k: labels[i][0], at: m.index, end: m.index + m[0].length, len: m[0].length});
      if (!m[0].length) break;
    }
  }
  pos.sort(function (a, b) { return (a.at - b.at) || (b.len - a.len); });
  var keep = [], j;
  for (j = 0; j < pos.length; j++) {
    var pv = keep.length ? keep[keep.length - 1] : null;
    if (pv && pos[j].at < pv.end) {
      if (pos[j].len > pv.len) keep[keep.length - 1] = pos[j];
      continue;
    }
    keep.push(pos[j]);
  }
  /* 같은 항목 이름이 값 안에 또 나오면(예: 특이사항 값의 '차주 협의') 그 낱말은 경계로 보지 않는다 */
  var seenKey = {}, keep2 = [];
  for (j = 0; j < keep.length; j++) {
    if (seenKey[keep[j].k]) continue;
    seenKey[keep[j].k] = 1;
    keep2.push(keep[j]);
  }
  keep = keep2;
  var out = {};
  for (j = 0; j < keep.length; j++) {
    var h = keep[j], stop = (j + 1 < keep.length) ? keep[j + 1].at : t.length;
    var v = t.slice(h.end, stop)
      .replace(/^[\s:：,·\-은는이가을를의로에]*/, '')
      .replace(/[\s:：,·\-]+$/, '')
      .trim();
    if (!v) continue;
    if (!out[h.k]) out[h.k] = v;
  }
  return out;
}
var RK_PLATE_RE = /((?:서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)?\s?\d{2,4}\s?[가-힣]\s?\d{4})/;
var RK_TEL_RE = /(01[016789]|02|0[3-6]\d)\s*[- ]?\s*(\d{3,4})\s*[- ]?\s*(\d{4})/;
function custVoiceStrip(v) {
  var t = String(v == null ? '' : v);
  t = t.replace(RK_TEL_RE, ' ').replace(RK_PLATE_RE, ' ');
  for (var i = 0; i < CUST_SYM_WORDS.length; i++) {
    t = t.replace(new RegExp('(?:' + CUST_SYM_WORDS[i][1].source + ')', 'g'), ' ');
  }
  return t.replace(/\s+/g, ' ').trim();
}
function custVoiceName(v) {
  var toks = String(v || '').replace(RK_TEL_RE, ' ').replace(RK_PLATE_RE, ' ').split(/\s+/).filter(Boolean);
  var keep = [];
  for (var i = 0; i < toks.length; i++) {
    if (/\d/.test(toks[i])) break;
    keep.push(toks[i]);
    if (keep.join('').length >= 4) break;
  }
  return keep.join('').replace(/\s*(님|씨|고객님)$/, '').slice(0, 20);
}
function custVoiceParse(text) {
  var t = String(text || '').replace(/\s+/g, ' ').trim();
  var seg = rkVoiceSeg(t, CUST_V_LABELS), out = {}, k;
  for (k in seg) if (Object.prototype.hasOwnProperty.call(seg, k)) out[k] = rkVoiceValClean(seg[k]);
  if (out.tel) {
    var ph = custVoiceStrip(out.tel).match(RK_TEL_RE) || String(out.tel).match(RK_TEL_RE);
    out.tel = ph ? (ph[1] + '-' + ph[2] + '-' + ph[3]) : custNormTel(custVoiceStrip(out.tel));
  }
  if (out.car) {
    var cm = String(out.car).match(RK_PLATE_RE);
    out.car = cm ? cm[1].replace(/\s+/g, '') : String(out.car).replace(/\s+/g, '').slice(0, 16);
  }
  if (out.name) out.name = custVoiceName(out.name);
  if (out.model) out.model = custVoiceStrip(out.model).slice(0, 48);
  if (out.area) out.area = custVoiceStrip(out.area).slice(0, 40);
  if (out.memo) out.memo = custVoiceStrip(out.memo).slice(0, 60);
  if (!out.car) { var pm = t.match(RK_PLATE_RE); if (pm) out.car = pm[1].replace(/\s+/g, ''); }
  if (!out.tel) { var tm = t.match(RK_TEL_RE); if (tm) out.tel = tm[1] + '-' + tm[2] + '-' + tm[3]; }
  /* '차종'이라는 말 없이 '1톤 포터'처럼만 말해도 차종·톤수를 줍는다 */
  if (!out.model || /^\d+(?:\.\d+)?\s*톤$/.test(out.model)) {
    try {
      var cp = calcVoiceParse(t);
      if (cp && cp.model) out.model = String(cp.model).slice(0, 48);
    } catch (e) {}
  }
  return out;
}
function custVoiceFill(p) {
  var map = [['name', 'cr-name', '성함'], ['tel', 'cr-tel', '연락처'], ['car', 'cr-car', '차량번호'],
             ['model', 'cr-model', '차종'], ['area', 'cr-area', '운행지역'], ['memo', 'cr-memo', '메모']];
  var filled = [], missing = [], i;
  for (i = 0; i < map.length; i++) {
    if (p[map[i][0]]) {
      custSet(map[i][1], p[map[i][0]]);
      filled.push(map[i][2] + ' ' + p[map[i][0]]);
    } else if (!custVal(map[i][1])) {
      missing.push(map[i][2]);
    }
  }
  custQuickSync();
  custRenderMsg();
  rkVfBanner('cust', ' 음성 입력 내용을 반영했습니다. 혹시라도 빠진 부분이 있으면 확인하세요!',
    filled.length ? '채운 항목: <b>' + filled.join('</b> · <b>') + '</b>' : '채운 항목이 없어요. 성함·차량번호를 함께 말씀해 주세요.',
    missing.length ? '아직 비어 있어요: <b>' + missing.join('</b> · <b>') + '</b> — 직접 적어 주세요.' : '내 차 정보가 모두 채워졌어요.  등록·저장을 눌러 주세요.');
  return filled.length;
}
function rkVoiceWantSave(t) {
  var s = String(t || '').replace(/\s+/g, ' ').trim();
  return /(?:저장|보관)\s*(?:해\s*줘|해줘|해\s*주세요|해\s*주십시오|해|좀|하자|합니다|해라|해요)?\s*[.!~]*$/.test(s);
}
function rkVoiceStripSave(t) {
  return String(t || '')
    .replace(/(?:그리고|그럼|그다음|이제|마지막으로)?\s*(?:저장|보관)\s*(?:해\s*줘|해줘|해\s*주세요|해\s*주십시오|해|좀|하자|합니다|해라|해요)?\s*[.!~]*$/, '')
    .replace(/\s+/g, ' ').trim();
}
function custVoiceApplyText(text) {
  var raw = String(text || '').replace(/\s+/g, ' ').trim();
  if (!raw) return null;
  if (rkRegSheetCmd(raw)) return null;   /* v71 — 사진 찍기 | 갤러리 | 수동 입력 */
  var wantSave = rkVoiceWantSave(raw);
  var body = wantSave ? rkVoiceStripSave(raw) : raw;
  if (!body) {                       /* '저장' 한 마디만 — 지금 적힌 값 그대로 저장 */
    if (wantSave) { custSave(); return 1; }
    return null;
  }
  if (rkVoiceApplyGuard(body, 'cust')) return null;
  rkVfSnap('cust');
  var p = custVoiceParse(body);
  custSymSelect(body);
  var n = custVoiceFill(p);
  if (!n && !custSymText() && !wantSave) {
    try { setToast('채울 내용을 찾지 못했어요. 예) “고객 홍길동 010-0000-0000 12가3456 5톤”'); } catch (e) {}
    return 0;
  }
  if (wantSave) {
    if (custVal('cr-name') || custVal('cr-tel') || custVal('cr-car') || custVal('cr-model')) {
      custSave();
      try { setToast('음성으로 채우고 내 차 정보까지 저장했어요. 이 폰에만 보관합니다.'); } catch (e) {}
    } else {
      try { setToast('저장할 성함 · 연락처 · 차량번호가 없어요. 함께 말씀해 주세요.'); } catch (e) {}
    }
  } else {
    try { setToast('음성 내용을 내 차 정보에 채웠어요.  저장을 누르면 이 폰에 보관합니다.'); } catch (e) {}
  }
  if (window.__rkStat) { try { window.__rkStat('cust_voice', '등록'); } catch (e) {} }
  return n;
}
function custVoiceManual(show) {
  var box = custE('cr-manual');
  if (!box) return;
  box.hidden = !show;
  if (show) { var ta = custE('cr-text'); if (ta) { try { ta.focus(); } catch (e) {} } }
}
function custVoiceApplyManual() {
  var ta = custE('cr-text');
  var v = ta ? String(ta.value || '').trim() : '';
  if (!v) { try { setToast('먼저 채울 내용을 적어 주세요. 예) 고객 홍길동 010-0000-0000 12가3456 5톤'); } catch (e) {} return; }
  custVoiceApplyText(v);
  custVoiceManual(false);
}
function custVoiceBannerClose() { rkVfBannerClose('cust'); }
var custVoiceRec = null, custVoiceSaid = '', custVoiceTimer = null, custVoiceSession = 0;
function custVoiceSetBtn(on) {
  var btn = custE('cr-btn');
  if (!btn) return;
  btn.classList.toggle('on', !!on);
  btn.textContent = on ? ' 듣는 중… (다시 누르면 멈춤)' : ' 음성으로 내 차 정보 입력·등록';
}
function custVoiceStop(err, msg) {
  custVoiceSession++;
  clearTimeout(custVoiceTimer);
  custVoiceTimer = null;
  var rec = custVoiceRec;
  custVoiceRec = null;
  if (rec) {
    try { rec.onresult = null; rec.onend = null; rec.onerror = null; } catch (e) {}
    try { rec.stop(); } catch (e) {}
    try { rec.abort(); } catch (e) {}
  }
  custVoiceSetBtn(false);
  var live = custE('cr-live');
  if (live && !err) live.textContent = '';
  if (msg) { try { setToast(msg); } catch (e) {} }
}
function custVoiceStart() {
  if (custVoiceRec) { custVoiceStop(false, ''); return; }
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    custVoiceManual(true);
    try { setToast('이 브라우저는 음성 인식을 지원하지 않아요. 아래에 글로 적어 주세요.'); } catch (e) {}
    return;
  }
  custVoiceManual(false);
  try { if (listening || recog) stopListening(); } catch (e) {}
  try { stopSpeaking(); } catch (e) {}
  try { if (calcVoiceRec) calcVoiceStop(false, ''); } catch (e) {}
  try { if (cnVoiceRec) cnVoiceStop(false, ''); } catch (e) {}
  try { if (prtVoiceRec) prtVoiceStop(false, ''); } catch (e) {}
  var rec = new SR();
  custVoiceRec = rec;
  custVoiceSaid = '';
  var sid = ++custVoiceSession;
  rec.lang = 'ko-KR';
  rec.interimResults = true;
  rec.continuous = true;
  rec.maxAlternatives = 1;
  custVoiceSetBtn(true);
  var live = custE('cr-live');
  if (live) live.textContent = '듣고 있어요… 성함 · 연락처 · 차량번호 · 차종을 말씀해 주세요.';
  function arm() {
    clearTimeout(custVoiceTimer);
    custVoiceTimer = setTimeout(function () {
      if (custVoiceSession === sid && custVoiceRec === rec) { try { rec.stop(); } catch (e) {} }
    }, 3400);
  }
  rec.onresult = function (ev) {
    if (custVoiceSession !== sid || custVoiceRec !== rec) return;
    var fin = '', mid = '', i;
    for (i = 0; i < ev.results.length; i++) {
      var r = ev.results[i], tx = (r && r[0] && r[0].transcript) || '';
      if (r && r.isFinal) fin += tx; else mid += tx;
    }
    if (fin) custVoiceSaid += fin + ' ';
    if (live) live.textContent = (custVoiceSaid + mid).replace(/\s+/g, ' ').trim();
    arm();
  };
  rec.onerror = function () { custVoiceStop(true, '마이크를 켜지 못했어요. 마이크 권한을 확인하거나 아래에 글로 적어 주세요.'); };
  rec.onend = function () {
    if (custVoiceSession !== sid) return;
    var txt = String(custVoiceSaid || '').trim();
    custVoiceStop(false, '');
    if (txt) custVoiceApplyText(txt);
    else custVoiceManual(true);
  };
  try { rec.start(); arm(); } catch (e) { custVoiceStop(true, '마이크를 켜지 못했어요.'); }
}
var PRT_KEYS = ['name', 'ceo', 'mgr', 'no', 'tel', 'mobile', 'email', 'truck', 'area', 'ton', 'addr', 'type', 'item'];
var rkPrtEditId = '';
function prtVal(k) { var e = custE('pt-' + k); return e ? String(e.value == null ? '' : e.value).trim() : ''; }
function prtNoEmailSync() {
  var c = custE('pt-no-email'), e = custE('pt-email');
  var on = !!(c && c.checked);
  if (e) { e.disabled = on; e.setAttribute('aria-disabled', on ? 'true' : 'false'); }
  try { if (c && c.parentNode) c.parentNode.classList.toggle('on', on); } catch (e0) {}
  try {
    custState('pt-state', on
      ? '이메일 없이 등록합니다 — 연락처(전화·휴대폰)는 꼭 있어야 합니다.'
      : '', false);
  } catch (e1) {}
  return false;
}
window.prtNoEmailSync = prtNoEmailSync;
function prtSet(k, v) { var e = custE('pt-' + k); if (e) e.value = (v == null ? '' : String(v)); if (k === 'tel' || k === 'mobile') { try { prtTelSync(); } catch (e2) {} } }
function prtTelSync() {
  var q = custE('pt-tel-quick'), m = custE('pt-tel');
  if (q && m) q.value = m.value;
  var q2 = custE('pt-mobile-quick'), m2 = custE('pt-mobile');
  if (q2 && m2) q2.value = m2.value;
}
function prtTelLink(src) {
  var q = custE('pt-tel-quick'), m = custE('pt-tel');
  var q2 = custE('pt-mobile-quick'), m2 = custE('pt-mobile');
  if (src === 'quick') {
    if (q && m) m.value = q.value;
    if (q2 && m2) m2.value = q2.value;
  } else {
    if (q && m) q.value = m.value;
    if (q2 && m2) q2.value = m2.value;
  }
}
function prtLoadAll() {
  var b = {};
  try { b = bizLoad() || {}; } catch (e) { b = {}; }
  var out = {};
  ['name', 'ceo', 'mgr', 'no', 'tel', 'mobile', 'addr', 'type', 'item', 'area', 'ton', 'truck', 'kind'].forEach(function (k) {
    out[k] = b[k] ? String(b[k]) : '';
  });
  if (!out.truck) { try { out.truck = localStorage.getItem(CN_TRUCK_KEY) || ''; } catch (e) {} }
  return out;
}
var RK_KIND_MASTER_SRC = [
  /* ── 자동차 · 출동 (기존 업종 그대로 유지) ── */
  ['폐차장', '폐차'],
  ['셀프렉카', '셀프렉카|셀프견인'],
  ['렉카·견인', '렉카|레카|견인|구난|긴급출동|크레인|크레인차|구난차|견인차|대형렉카'],
  ['크레인', '크레인|카고크레인|구난크레인|크레인차'],
  ['특장차', '특장|특장차|카고크레인|스카이차|고소작업차|사다리차|펌프카|윙바디|상승윙|전동윙|유압윙|리프트|파워게이트|냉동탑차|냉장탑차|탑차|탱크로리|유류탱크|화학탱크|초저온|암롤|BCT|살수차|로베드|로우베드|셀프로더|굴삭기운반|굴삭기|중장비|언더리프트'],
  ['스카이·사다리차', '스카이|사다리|고소작업차|고소작업'],
  ['이삿짐·포장이사', '이삿짐|이사짐|포장이사|원룸이사|사무실이사'],
  ['중고차·자동차매매', '중고차|자동차매매|매매단지|차량매입|신차판매|자동차판매'],
  ['렌트카·사고대차', '렌트카|렌터카|사고대차|자동차대여|차량대여|렌트회사|카셰어링'],
  ['자동차용품', '자동차용품|용품점|용품|블랙박스|썬팅|틴팅|유리막|디테일링|광택용품'],
  ['세차·광택·외장관리', '세차|광택|썬팅|틴팅|블랙박스|PPF|유리막코팅|외장관리'],
  ['전국탁송', '탁송|차량운반|자동차운송|차량운송|탁송료'],
  ['전국열쇠', '열쇠|차키|키박스|잠금해제|키복사|키제작|출장열쇠'],
  ['밧데리·배터리', '밧데리|배터리'],
  ['출장빵꾸', '빵꾸|빵구|펑크'],
  ['타이어 매장', '타이어'],
  ['출장정비', '출장정비|방문정비|출장수리|출장점검'],
  ['윙바디·리프트', '윙바디|리프트|특장'],
  ['카센터', '카센터|카센타|정비소|정비공장|자동차정비'],
  ['경정비', '경정비|간단정비|오일교환|소모품'],
  ['대형 정비', '대형정비|대형공업사|1급|종합정비|공업사'],
  ['소형 정비', '소형정비|소형공업사'],
  ['공업사·정비', '정비|공업사|부품교체|타이어|빵구|빵꾸|펑크'],
  ['이륜차·오토바이', '이륜차|오토바이|바이크|스쿠터|원동기|PCX|NMAX'],
  ['자동차 부품', '자동차부품|부품|오토바이|모터스|카오디오|튜닝|액세서리'],
  ['화물·용달', '화물|운송|택배|이사|용달|운수|물류'],
  /* ── 먹거리 · 생활 매장 ── */
  ['분식·간식', '분식|김밥|떡볶이|라면|만두|어묵|토스트|핫도그|주먹밥|붕어빵|순대|튀김'],
  ['커피·카페', '카페|커피|디저트|제과|베이커리|제빵|빵집|다방|음료|주스|스무디|아이스크림'],
  ['식당·음식점', '음식점|휴게음식점|일반음식점|한식|중식|일식|양식|치킨|피자|고깃집|고기집|고기|삼겹살|갈비집|갈비|매운탕집|매운탕|해장국|식당|국밥|백반|횟집|주점|호프|술집|뷔페|패스트푸드|반찬'],
  ['편의점·마트', '편의점|마트|슈퍼|식자재|청과|정육|축산물|수산물|건강식품|로컬푸드'],
  ['미용·뷰티', '미용|헤어|뷰티|네일|피부|왁싱|메이크업|이발|바버|속눈썹'],
  ['반려동물', '반려동물|애견|펫|동물병원|애완'],
  ['병원·약국', '병원|의원|치과|한의원|한방병원|정형외과|외과|내과|요양병원|교통사고|응급실|약국|보건|한약|한방'],
  ['학원·교육', '학원|교습|교육원|어학|태권도|보습|유치원|어린이집|평생교육'],
  ['부동산·숙박', '부동산|공인중개|중개사|숙박|모텔|호텔|펜션|민박|게스트|리조트|여행사|투어'],
  ['세탁·수선', '세탁|빨래방|수선|크리닝'],
  ['철물·공구', '철물|공구|목재|자재|페인트|전기재료'],
  ['의류·잡화', '의류|신발|가방|잡화|패션|한복|속옷'],
  ['문구·인쇄', '문구|서점|도서|복사|인쇄|간판|광고'],
  ['가전·통신', '가전|핸드폰|휴대폰|통신|컴퓨터|전자'],
  ['건설·인테리어', '건설|인테리어|도장|타일|창호|철거|설비|전기공사|중장비'],
  ['제조·가공', '제조|가공|공장|제작'],
  ['농업·축산·수산', '농업|축산|수산|양식|농장|과수'],
  ['청소·방역·인력', '청소|방역|소독|인력|용역|경비|시설관리'],
  ['금융·보험·세무', '은행|보험|대출|세무|회계|법무|노무|컨설팅'],
  ['문화·레저', '노래방|PC방|당구|볼링|헬스|요가|필라테스|수영|골프|독서실|스터디카페'],
  ['생활·일반매장', '소매|도매|유통|판매|서비스|임대|중고|재활용'],
  ['기타', '기타']
];
var RK_KIND_MASTER = RK_KIND_MASTER_SRC.map(function (p) {
  return [p[0], p[1], new RegExp(p[1])];
});
var RK_PRT_KINDS = ['렉카·견인', '구난·특수', '탁송·캐리어', '출장빵구·타이어', '출장정비', '공업사·정비소', '폐차장',
  '대형렉카·견인·크레인', '셀프·탁송', '배터리·열쇠', '특장·스카이·사다리', '이삿짐·화물·용달',
  '공업사·카센터·경정비', '타이어·펑크', '세차·셀프·손세차', '광택·자동차용품', '렌트·사고대차', '중고차·폐차',
  '식당·한식·고깃집', '분식·카페·간식', '편의점·마트', '병원·약국', '미용·학원·부동산', '기타'];
var rkPrtKind = '';
function prtKindBuild() {
  var host = custE('pt-kind-row');
  if (!host || host._built) return;
  host._built = true;
  host.innerHTML = RK_PRT_KINDS.map(function (k) {
    return '<button type="button" class="rg-kind" data-v="' + k + '" aria-pressed="false" onclick="prtKindPick(this)">' + k + '</button>';
  }).join('');
  prtKindSync();
}
function prtKindSync() {
  var host = custE('pt-kind-row');
  if (!host) return;
  var known = RK_PRT_KINDS.indexOf(rkPrtKind) >= 0;
  var cst = host.querySelector('.rg-kind.custom');
  if (rkPrtKind && !known) {          /* 목록에 없는 업종도 그대로 선택된 칩으로 보여 준다 */
    if (!cst) {
      cst = document.createElement('button');
      cst.type = 'button';
      cst.className = 'rg-kind custom';
      cst.setAttribute('onclick', 'prtKindPick(this)');
      host.appendChild(cst);
    }
    cst.setAttribute('data-v', rkPrtKind);
    cst.textContent = ' ' + rkPrtKind;
  } else if (cst && cst.parentNode) { cst.parentNode.removeChild(cst); }
  var cs = host.querySelectorAll('.rg-kind'), i;
  for (i = 0; i < cs.length; i++) {
    var on = cs[i].getAttribute('data-v') === rkPrtKind;
    cs[i].classList.toggle('on', on);
    cs[i].setAttribute('aria-pressed', on ? 'true' : 'false');
  }
}
function prtKindPick(btn) {
  var v = btn ? btn.getAttribute('data-v') : '';
  rkPrtKind = (rkPrtKind === v) ? '' : v;
  prtKindSync();
  try { prtSubOnKind(); } catch (eSub) {}
  try { prtDrvRefresh(); } catch (eDrv1) {}
  try { prtKindSearch(custVal('pt-kind-q')); } catch (e0) {}
  try { setToast(rkPrtKind ? (' 업종·분류를 ‘' + rkPrtKind + '’(으)로 골랐어요. 저장하면 함께 기록되고 검색에 바로 나옵니다.') : '업종·분류를 비웠어요.'); } catch (e) {}
}
function prtKindSet(v) {
  var s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, 24);
  rkPrtKind = s;
  prtKindSync();
  try { prtSubOnKind(); } catch (eSub1) {}
  try { prtDrvRefresh(); } catch (eDrv2) {}
  return rkPrtKind;
}
function rkKindFindList(q) {
  var s = String(q || '').replace(/\s+/g, '');
  if (!s) return [];
  var hits = [], i;
  for (i = 0; i < RK_KIND_MASTER.length; i++) {
    var L = RK_KIND_MASTER[i][0], a = L.replace(/\s+/g, ''), re = RK_KIND_MASTER[i][2], p = -1;
    if (a === s) p = 0;
    else if (a.indexOf(s) === 0) p = 1;
    else if (a.indexOf(s) >= 0) p = 2;
    else if (re.test(s)) p = 3;
    if (p >= 0) hits.push({ L: L, p: p, i: i });
  }
  /* 이름이 바로 맞는 업종을 먼저 (예: ‘셀프렉카’ → 셀프렉카가 렉카·견인보다 먼저) */
  if (!hits.length) {
    for (i = 0; i < RK_KIND_MASTER.length; i++) {
      var L2 = RK_KIND_MASTER[i][0], a2 = L2.replace(/\s+/g, '');
      if (a2.indexOf(s.charAt(0)) >= 0 && s.length <= 3) hits.push({ L: L2, p: 9, i: i });
    }
  }
  hits.sort(function (x, y) { return (x.p - y.p) || (x.i - y.i); });
  return hits.slice(0, 16).map(function (h) { return h.L; });
}
function prtKindSearch(q) {
  var box = custE('pt-kind-find');
  if (!box) return;
  var raw = String(q || '').trim();
  var s = raw.replace(/\s+/g, '');
  if (!s) { box.hidden = true; box.innerHTML = ''; return; }
  var list = rkKindFindList(s);
  var html = '<span class="rk-kf-n">전국 사업장 분류에서 찾은 업종 — 누르면 그 업종으로 등록됩니다</span>';
  html += list.map(function (L) {
    return '<button type="button" class="rg-kf' + (rkPrtKind === L ? ' on' : '') + '" onclick="prtKindUse(\'' + custEsc(L).replace(/'/g, '') + '\')">' + custEsc(L) + '</button>';
  }).join('');
  html += '<button type="button" class="rg-kf raw" onclick="prtKindUseRaw()"> ‘' + custEsc(raw.slice(0, 24)) + '’ 그대로 업종으로</button>';
  box.innerHTML = html;
  box.hidden = false;
}
function prtKindUse(L) {
  prtKindSet(L);
  try { prtKindSearch(custVal('pt-kind-q')); } catch (e) {}
  try { setToast(' ‘' + L + '’(으)로 골랐어요.'); } catch (e2) {}
}
function prtKindUseRaw() {
  var v = custVal('pt-kind-q');
  if (!v) return;
  prtKindSet(v);
  try { prtKindSearch(v); } catch (e) {}
  try { setToast(' ‘' + rkPrtKind + '’(으)로 골랐어요. 목록에 없는 업종도 그대로 등록됩니다.'); } catch (e2) {}
}
function prtKindFrom(text) {
  var s = String(text || '').replace(/\s+/g, '');
  if (!s) return '';
  var i;
  for (i = 0; i < RK_KIND_MASTER.length; i++) {
    if (RK_KIND_MASTER[i][0] === '기타') continue;
    if (RK_KIND_MASTER[i][2].test(s)) return RK_KIND_MASTER[i][0];
  }
  return '';
}
var rkTvForceShow = false;
function rkStageBusyNow() {
  var b = document.body;
  if (!b) return false;
  if (b.classList.contains('chatting') || b.classList.contains('cc-on') || b.classList.contains('details-open')) return true;
  try {
    return !!document.querySelector('.reg-sheet:not([hidden]), .navi-sheet:not([hidden]), .loc-sheet:not([hidden]), .call-ask:not([hidden]), .vfix-ask:not([hidden]), .place-ask:not([hidden]), .rkl-sheet:not([hidden]), #rk-ph-view:not([hidden]), #shop-search-sheet:not([hidden])');
  } catch (e) { return false; }
}
function rkStageSync() {
  var busy = rkStageBusyNow();
  var off = busy && !rkTvForceShow;
  try { document.body.classList.toggle('stage-off', off); } catch (e) {}
  try { document.body.classList.toggle('stage-forced', busy && rkTvForceShow); } catch (eF) {}
  try { rkBgmDuck('sheet', off); } catch (e2) {}
  try { rkBgmDuck('chat', document.body.classList.contains('chatting')); } catch (e3) {}
}
try { setInterval(function () { try { rkStageSync(); } catch (e) {} }, 700); } catch (eStage) {}
var RK_REGS_KEY = 'rk-partner-regs-v1';
var RK_REGS_MAX = 2000;
function rkRegsLoad() {
  try {
    var a = JSON.parse(localStorage.getItem(RK_REGS_KEY) || '[]');
    return Object.prototype.toString.call(a) === '[object Array]' ? a : [];
  } catch (e) { return []; }
}
function rkRegsSave(a) {
  try { localStorage.setItem(RK_REGS_KEY, JSON.stringify((a || []).slice(0, RK_REGS_MAX))); return true; }
  catch (e) { return false; }
}
function rkRegsUpsert(rec) {
  if (!rec) return;
  try { rkRegsFixKind(rec); } catch (eFix) {}   /* v489 — 저장할 때 글자로 분류 자동 보정 */
  var key = String(rec.no || rec.name || rec.truck || '').replace(/\s+/g, '');
  if (!key) return;
  var a = rkRegsLoad(), i, k2;
  for (i = 0; i < a.length; i++) {
    k2 = String(a[i].no || a[i].name || a[i].truck || '').replace(/\s+/g, '');
    if (k2 && k2 === key) {
      a[i] = rec;
      rkRegsSave(a);
      rkRegsRender();
      return;
    }
  }
  a.unshift(rec);
  rkRegsSave(a);
  rkRegsRender();
}
function rkRegsSorted(a) {
  var b = (a || []).slice();
  b.sort(function (x, y) {
    var mx = x && x.mou ? 1 : 0, my = y && y.mou ? 1 : 0;
    if (mx !== my) return my - mx;
    return String((y && y.savedAt) || '').localeCompare(String((x && x.savedAt) || ''));
  });
  return b;
}
function rkRegsMouKey(r) {
  return String((r && (r.no || r.name || r.truck)) || '').replace(/\s+/g, '');
}
function rkRegsMou(k) {
  var key = String(k == null ? '' : k);
  try { key = decodeURIComponent(key); } catch (eDec) {}
  var a = rkRegsLoad(), i = -1, j;
  for (j = 0; j < a.length; j++) { if (rkRegsMouKey(a[j]) === key) { i = j; break; } }
  if (i < 0 || !(i < a.length)) return;
  a[i].mou = !a[i].mou;
  rkRegsSave(a);
  rkRegsRender();
  try { if (a[i].mou) rkSrvPushOne(a[i], false); } catch (eSrv) {}
  try { setToast(a[i].mou ? (' ' + (a[i].name || '업체') + '를 MOU 공식 협력업체 1순위로 표시했어요.') : (' ' + (a[i].name || '업체') + ' MOU 표시를 풀었어요.')); } catch (e) {}
}
function rkRegsRender() {
  var a = rkRegsSorted(rkRegsLoad());
  var box = custE('pt-regs'), list = custE('pt-regs-list'), n = custE('pt-regs-n');
  var qEl = custE('pt-regs-q');
  var q = qEl ? String(qEl.value || '').replace(/\s+/g, '') : '';
  var shown = a.filter(function (r) {
    if (!q) return true;
    var hay = [r.name, r.kind, r.type, r.item, r.area, r.addr, r.tel, r.truck].join('').replace(/\s+/g, '');
    return hay.toUpperCase().indexOf(q.toUpperCase()) >= 0;
  });
  if (n) n.textContent = q ? (shown.length + '/' + a.length + '곳') : (a.length + '곳');
  if (box) box.hidden = !a.length;
  if (!list) return;
  var MAX = 40;
  list.innerHTML = shown.slice(0, MAX).map(function (r) {
    var key = encodeURIComponent(rkRegsMouKey(r));
    return '<div class="rg-regs-item">'
      + '<button type="button" class="ri-mou' + (r.mou ? ' on' : '') + '" onclick="rkRegsMou(\'' + key + '\')" aria-label="MOU 공식 협력업체 1순위로 표시" title="MOU 공식 협력업체 1순위"><svg class="rk-ico" width="11" height="11" aria-hidden="true" focusable="false"><use href="#i-star"/></svg></button>'
      + '<span class="ri-name">' + custEsc(r.name || '(상호 없음)') + '</span>'
      + (r.kind ? '<span class="ri-kind">' + custEsc(r.kind) + '</span>' : '')
      + (r.area ? '<span class="ri-kind">' + custEsc(r.area) + '</span>' : '')
      + (r.tel ? '<span class="ri-tel">' + custEsc(r.tel) + '</span>' : '') + '</div>';
  }).join('') + (shown.length > MAX
    ? '<div class="rg-regs-item"><span class="ri-name">외 ' + (shown.length - MAX) + '곳 — 위 찾기 칸에 지역·업종을 넣어 좁혀 주세요</span></div>' : '');
}
function rkRegsRemember(v) {
  try {
    var rec = {
      name: v.name || '', kind: rkPrtKind || '', ceo: v.ceo || '', no: v.no || '', tel: v.tel || '',
      mobile: v.mobile || '',
      addr: v.addr || '', area: v.area || '', type: v.type || '', item: v.item || '',
      truck: v.truck || '', ton: v.ton || '',
      isDriver: v.isDriver ? 1 : 0, vehicleNo: v.vehicleNo || v.truck || '', equip: v.equip || '', subcat: v.subcat || rkPrtSub || '', locOn: v.locOn ? 1 : 0,
      id: String(v.id || rkPrtIdOf(v) || ''),
      mine: 1,
      photos: rkPhotoLoad('partner').slice(0, 2),
      savedAt: custStamp()
    };
    /* 다시 저장해도  MOU 1순위 표시는 그대로 남긴다 */
    try {
      var key = String(rec.no || rec.name || rec.truck || '').replace(/\s+/g, '');
      var old = rkRegsLoad().filter(function (x) {
        return String(x.no || x.name || x.truck || '').replace(/\s+/g, '') === key;
      })[0];
      if (old && old.mou) rec.mou = old.mou;
    } catch (e0) {}
    rkRegsUpsert(rec);
    /* v514 — 이 폰에서 등록한 업체로 표시(검색 카드에  수정 ·  삭제) */
    try { rkPrtMineSet(rec, rec.id || ''); } catch (eMine) {}
    return rec;
  } catch (e) { return null; }
}
function rkRegsSmsBody() {
  var v = {};
  try { v = prtLoadAll(); } catch (e) {}
  var kinds = rkPrtKind || v.kind || '';
  var L = ['[렉카연대 출동 업체 등록]'];
  if (kinds) L.push('• 업종: ' + kinds);
  L.push('• 상호: ' + (v.name || (custVal('pt-name') || '(없음)')));
  if (v.no) L.push('• 사업자등록번호: ' + v.no);
  if (v.ceo) L.push('• 대표자: ' + v.ceo);
  if (v.tel) L.push('•  대표번호: ' + v.tel);
  if (v.mobile) L.push('•  폰번호: ' + v.mobile);
  if (v.addr) L.push('• 주소: ' + v.addr + (v.area ? ' (활동 ' + v.area + ')' : ''));
  if (v.type || v.item) L.push('• 업태·종목: ' + [v.type, v.item].filter(Boolean).join(' · '));
  if (v.truck) L.push('• 구난차량: ' + v.truck);
  L.push('• 등록시각: ' + custStamp());
  L.push('• 등록 방법: 24시 앱 출동 업체 등록 (승인 없이 바로 등록)');
  return L.join(String.fromCharCode(10));
}
function rkRegsSmsNotify(manual) {
  var body = rkRegsSmsBody();
  /* @RKMINI-REGSMS-BEGIN */
  try {
    var a = document.createElement('a');
    a.href = 's' + 'ms:01087534982?body=' + encodeURIComponent(body);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch (e) {}
  /* @RKMINI-REGSMS-END */
  if (manual) {
    try { setToast(' 사장님 010-8753-4982 문자로 가입 정보를 담았어요. 보내기만 누르세요.'); } catch (e) {}
  }
  if (window.__rkStat) { try { window.__rkStat('partner_reg_sms', manual ? '직접' : '저장'); } catch (e) {} }
  return true;
}
var RK_SHOP_BASE = RK_AI_URL + '/shop/';
var RK_PRT_IDS_KEY = 'rk-prt-ids-v1';
function rkPrtIdKey(r) { return String((r && (r.no || r.name || r.truck)) || '').replace(/\s+/g, ''); }
function rkPrtIdsLoad() {
  try { var o = JSON.parse(localStorage.getItem(RK_PRT_IDS_KEY) || '{}'); return (o && typeof o === 'object' && !(o instanceof Array)) ? o : {}; }
  catch (e) { return {}; }
}
function rkPrtIdSet(r, id) {
  if (!id || !r) return;
  try { var o = rkPrtIdsLoad(); o[rkPrtIdKey(r)] = String(id); localStorage.setItem(RK_PRT_IDS_KEY, JSON.stringify(o)); } catch (e) {}
}
function rkPrtIdOf(r) {
  if (!r) return '';
  if (r.id) return String(r.id);
  try { return String(rkPrtMineId(r) || rkPrtIdsLoad()[rkPrtIdKey(r)] || ''); } catch (e) { return ''; }
}
function rkShopPageUrl(r) {
  var id = rkPrtIdOf(r);
  return id ? (RK_SHOP_BASE + encodeURIComponent(id)) : '';
}
function rkShopShare(url, name) {
  url = String(url || '');
  if (!url) {
    try { setToast('홍보 링크를 아직 만들지 못했어요. 잠시 뒤 다시 눌러 주세요.'); } catch (e0) {}
    return false;
  }
  var title = (name ? name + ' — ' : '') + '렉카연대 24시 업체 안내';
  var txt = (name || '렉카연대 24시') + ' 홍보 페이지';
  try {
    if (navigator.share) {
      var pr = navigator.share({ title: title, text: txt, url: url });
      if (pr && pr.catch) {
        pr.catch(function (err) {
          var nm = String((err && err.name) || '');
          if (nm === 'AbortError') return;      /* 사장님이 공유창을 닫았을 때는 복사하지 않는다 */
          rkShopCopyLink(url);
        });
      }
      return false;
    }
  } catch (e1) {}
  return rkShopCopyLink(url);
}
function rkShopCopyLink(url) {
  try {
    copyText(url, function (ok) {
      try { setToast(ok ? ' 홍보 링크를 복사했어요. 카톡·블로그·당근에 붙여 넣으세요.' : ('홍보 링크: ' + url)); } catch (e2) {}
    });
  } catch (e3) { try { setToast('홍보 링크: ' + url); } catch (e4) {} }
  return false;
}
function rkShopShareEl(el) {
  if (!el) return false;
  return rkShopShare(el.getAttribute('data-url'), el.getAttribute('data-nm'));
}
var RK_MY_PRT_KEY = 'rk-prt-mine-v1';
function rkPrtMineLoad() {
  try {
    var o = JSON.parse(localStorage.getItem(RK_MY_PRT_KEY) || '{}');
    return (o && typeof o === 'object' && !(o instanceof Array)) ? o : {};
  } catch (e) { return {}; }
}
function rkPrtMineSave(o) { try { localStorage.setItem(RK_MY_PRT_KEY, JSON.stringify(o || {})); } catch (e) {} }
function rkPrtMineSet(r, id) {
  if (!r) return;
  var k = rkPrtIdKey(r);
  if (!k) return;
  var o = rkPrtMineLoad();
  o[k] = String(id || rkPrtMineId(r) || '');
  rkPrtMineSave(o);
}
function rkPrtMineId(r) { try { return String(rkPrtMineLoad()[rkPrtIdKey(r)] || ''); } catch (e) { return ''; } }
function rkPrtIsMine(r) {
  if (!r) return false;
  var k = rkPrtIdKey(r);
  if (!k) return false;
  return rkPrtMineLoad().hasOwnProperty(k);
}
function rkPrtMineDel(r) {
  var k = rkPrtIdKey(r);
  var o = rkPrtMineLoad();
  if (o.hasOwnProperty(k)) { delete o[k]; rkPrtMineSave(o); }
}
(function () {
  try {
    if (localStorage.getItem(RK_MY_PRT_KEY) !== null) return;
    var last = null;
    try { last = JSON.parse(localStorage.getItem(RK_PRT_LAST_KEY) || 'null'); } catch (e0) { last = null; }
    var o = {};
    if (last && (last.name || last.no || last.tel)) {
      var k = rkPrtIdKey(last);
      if (k) o[k] = rkPrtIdOf(last) || '';
    }
    /* 내 계산서·구난동의서용 사업자 정보도 내 업체 — v514 이전에 등록해 둔 내 가게도 수정·삭제할 수 있게 */
    try {
      var biz = bizLoad() || {};
      if (biz && (biz.name || biz.no || biz.tel)) {
        var kb = rkPrtIdKey(biz);
        if (kb) o[kb] = rkPrtIdOf(biz) || '';
      }
    } catch (eB) {}
    rkPrtMineSave(o);
  } catch (e) {}
})();
var RK_PARTNERS_API = RK_AI_URL + '/api/partners';
var RK_PRT_LAST_KEY = 'rk-partner-last-v1';
var rkSrv = { at: 0, busy: false, count: 0, ok: false, err: '', upAt: 0 };
var RK_SRV_FIELDS = ['name', 'kind', 'type', 'item', 'area', 'addr', 'tel', 'mobile', 'truck', 'ton', 'ceo', 'mgr', 'no', 'vehicleNo', 'equip', 'subcat', 'vclass', 'region'];
function rkSrvRec(r) {
  var rec = {
    id: String((r && r.id) || ''),
    name: String((r && r.name) || ''), kind: String((r && r.kind) || ''), ceo: String((r && r.ceo) || ''),
    no: String((r && r.no) || ''), tel: String((r && r.tel) || ''), addr: String((r && r.addr) || ''),
    area: String((r && r.area) || ''), type: String((r && r.type) || ''), item: String((r && r.item) || ''),
    truck: String((r && r.truck) || ''), ton: String((r && r.ton) || ''),
    mobile: String((r && r.mobile) || ''),
    isDriver: (r && r.isDriver) ? 1 : 0, vehicleNo: String((r && r.vehicleNo) || ''),
    equip: String((r && r.equip) || ''), reg: String((r && r.reg) || ''), locOn: (r && r.locOn) ? 1 : 0,
    subcat: String((r && r.subcat) || ''), corp: (r && r.corp) ? 1 : 0, fleetCode: String((r && r.fleetCode) || ''),
    vclass: String((r && r.vclass) || ''), vcnt: Number((r && r.vcnt) || 0) || 0, region: String((r && r.region) || (r && r.reg) || ''),
    permit: (r && r.permit) ? 1 : 0, cert: (r && r.cert) ? 1 : 0, liab: (r && r.liab) ? 1 : 0,
    docs: String((r && r.docs) || ''), docpic: String((r && r.docpic) || ''),
    savedAt: String((r && r.saved_at) || '') || custStamp(), srv: 1
  };
  if (r && r.mou) rec.mou = true;
  if (r && r.photo) rec.photos = [String(r.photo)];
  return rec;
}
function rkSrvSame(a, b) {
  if (!a || !b) return false;
  var no = function (x) { return String((x && x.no) || '').replace(/[^0-9]/g, ''); };
  var nm = function (x) { return String((x && x.name) || '').replace(/\s+/g, '').toUpperCase(); };
  var tl = function (x) { return String((x && x.tel) || '').replace(/[^0-9]/g, ''); };
  var tr = function (x) { return String((x && x.truck) || '').replace(/\s+/g, '').toUpperCase(); };
  if (no(a) && no(b)) return no(a) === no(b);
  if (nm(a) && nm(a) === nm(b) && tl(a) && tl(a) === tl(b)) return true;
  return !!(tr(a) && tr(a) === tr(b));
}
function rkSrvMerge(items) {
  var local = rkRegsLoad(), out = local.slice(), added = 0, i, j, old;
  for (i = 0; i < (items || []).length; i++) {
    var rec = rkSrvRec(items[i]);
    try { if (rec.id) rkPrtIdSet(rec, rec.id); } catch (eId) {}
    if (!rec.name && !rec.tel && !rec.truck) continue;
    if (rkRegsIsTestDummy(rec)) continue;   /* v489 — v488 시험 데이터는 서버에서 와도 다시 넣지 않는다 */
    try { rkRegsFixKind(rec); } catch (eFix) {}
    old = null;
    for (j = 0; j < out.length; j++) { if (rkSrvSame(out[j], rec)) { old = out[j]; break; } }
    if (old) {
      ['name', 'kind', 'ceo', 'tel', 'mobile', 'addr', 'area', 'type', 'item', 'truck', 'ton', 'vehicleNo', 'equip', 'reg', 'subcat', 'vclass', 'region'].forEach(function (f) {
        if (rec[f]) old[f] = rec[f];
      });
      if (rec.vcnt) old.vcnt = rec.vcnt;
      old.permit = rec.permit ? 1 : 0; old.cert = rec.cert ? 1 : 0; old.liab = rec.liab ? 1 : 0;
      if (rec.docs) old.docs = rec.docs;
      if (rec.docpic) old.docpic = rec.docpic;
      if (rec.isDriver) old.isDriver = 1;
      if (typeof rec.locOn === 'number') old.locOn = rec.locOn;
      if (rec.mou) old.mou = true;
      if (rec.photos && rec.photos.length && !(old.photos && old.photos.length)) old.photos = rec.photos;
      if (rec.savedAt) old.savedAt = rec.savedAt;
      if (rec.id) { old.id = rec.id; try { rkPrtIdSet(old, rec.id); } catch (eId2) {} }
      old.srv = 1;
    } else {
      out.unshift(rec);
      added++;
    }
  }
  rkRegsSave(out);
  return added;
}
function rkSrvPull(force, cb) {
  if (rkSrv.busy) { if (cb) cb(false); return; }
  if (!force && rkSrv.at && (Date.now() - rkSrv.at) < 60000) { if (cb) cb(true); return; }
  rkSrv.busy = true;
  var done = false;
  var fin = function (ok) {
    if (done) return;
    done = true; rkSrv.busy = false;
    if (ok) rkSrv.at = Date.now();
    try { rkRegsRender(); } catch (e1) {}
    try { var bx = custE('shop-search-sheet'); if (bx && !bx.hidden) rkShsRender(); } catch (e2) {}
    if (cb) cb(ok);
  };
  try {
    fetch(RK_PARTNERS_API, { method: 'GET', cache: 'no-store' }).then(function (r) {
      return r && r.ok ? r.json() : null;
    }).then(function (j) {
      if (!j || !j.ok || Object.prototype.toString.call(j.items) !== '[object Array]') { rkSrv.err = 'server'; fin(false); return; }
      rkSrvMerge(j.items);
      rkSrv.ok = true; rkSrv.err = ''; rkSrv.count = j.items.length;
      fin(true);
    }).catch(function () { rkSrv.err = 'offline'; rkSrv.ok = false; fin(false); });
  } catch (e) { rkSrv.err = 'offline'; fin(false); }
}
function rkSrvBody(rec, photo) {
  var b = {};
  if (!rec) return b;
  RK_SRV_FIELDS.forEach(function (f) { if (rec[f]) b[f] = String(rec[f]); });
  if (rec.vcnt) b.vcnt = Number(rec.vcnt) || 1;
  /* v514 — 이미 서버에 있는 ‘내 업체’면 id 를 함께 보낸다(새로 만들지 않고 그 업체를 고침).
     서버에서 당겨온 남의 업체 id 는 절대 싣지 않는다(다른 업체를 덮어쓰거나 지우면 안 된다). */
  var pid = String(rec.id || '');
  if (pid && !(rec.mine || rkPrtIsMine(rec))) pid = '';
  if (pid) b.id = pid;
  if (rec.mou) b.mou = 1;
  if (rec.isDriver) {
    b.isDriver = 1;
    /* v526 —  자격·보험 증빙 3항목(0/1) */
    b.permit = rec.permit ? 1 : 0;
    b.cert = rec.cert ? 1 : 0;
    b.liab = rec.liab ? 1 : 0;
    /* v526 —  보험사 제출 서류 6종 — 이름 목록만(사진 원본은 보내지 않는다) */
    b.docs = String(rec.docs || '').slice(0, 60);
    b.docpic = String(rec.docpic || '').slice(0, 60);
  }
  if (typeof rec.locOn === 'number') b.locOn = rec.locOn;
  if (photo) b.photo = photo;
  return b;
}
function rkSrvPost(body, done) {
  try {
    fetch(RK_PARTNERS_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify(body)
    }).then(function (r) { return r && r.ok ? r.json() : null; }).then(function (j) {
      if (j && j.ok) { rkSrv.upAt = Date.now(); rkSrv.ok = true; }
      if (done) done(!!(j && j.ok), j);
    }).catch(function () { if (done) done(false, null); });
  } catch (e) { if (done) done(false, null); }
}
function rkSrvThumb(cb) {
  var doneOnce = false;
  var fin = function (u) { if (doneOnce) return; doneOnce = true; cb(u || ''); };
  try {
    var a = rkPhotoLoad('partner');
    if (!a.length) { fin(''); return; }
    var img = new Image();
    img.onload = function () {
      try {
        var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
        if (!w || !h) { fin(''); return; }
        var sc = Math.min(1, 200 / Math.max(w, h));
        var cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(w * sc));
        cv.height = Math.max(1, Math.round(h * sc));
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        var u = cv.toDataURL('image/jpeg', 0.55);
        fin(u && u.length <= 8800 ? u : '');
      } catch (e) { fin(''); }
    };
    img.onerror = function () { fin(''); };
    setTimeout(function () { fin(''); }, 3000);
    img.src = a[0];
  } catch (e) { fin(''); }
}
function rkSrvPushOne(rec, withPhoto, cb) {
  if (!rec) return;
  var body = rkSrvBody(rec, '');
  /* v511 — 서버가 정한 업체 id(홍보 페이지 주소)를 이 폰에 기억한다 */
  var done = function (ok, j) {
    try { if (j && j.id) { rkPrtIdSet(rec, j.id); rec.id = String(j.id); } } catch (eId) {}
    if (cb) { try { cb(ok, j); } catch (eCb) {} }
  };
  if (!withPhoto) { rkSrvPost(body, done); return; }
  try { rkSrvThumb(function (u) { if (u) body.photo = u; rkSrvPost(body, done); }); }
  catch (e) { rkSrvPost(body, done); }
}
function rkSrvPushMany(recs, onDone) {
  var all = (recs || []).filter(function (r) { return r && (r.name || r.tel || r.truck); });
  if (!all.length) { if (onDone) onDone(0, 0); return; }
  var i = 0, okCnt = 0;
  var send = function () {
    if (i >= all.length) { if (onDone) onDone(okCnt, all.length); return; }
    var chunk = all.slice(i, i + 40).map(function (r) { return rkSrvBody(r, ''); });
    i += chunk.length;
    try {
      fetch(RK_PARTNERS_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ items: chunk })
      }).then(function (r) { return r && r.ok ? r.json() : null; }).then(function (j) {
        if (j && j.ok) { okCnt += chunk.length; rkSrv.upAt = Date.now(); rkSrv.ok = true; }
        send();
      }).catch(function () { if (onDone) onDone(okCnt, all.length); });
    } catch (e) { if (onDone) onDone(okCnt, all.length); }
  };
  send();
}
function prtIsOwnBiz(v) {
  var cur = {};
  try { cur = bizLoad() || {}; } catch (e) { cur = {}; }
  var dig = function (x) { return String(x == null ? '' : x).replace(/[^0-9]/g, ''); };
  var nm = function (x) { return String(x == null ? '' : x).replace(/\s+/g, '').toUpperCase(); };
  var cn = dig(cur.no), vn = dig(v && v.no);
  if (cn && vn) return cn === vn;
  var cnm = nm(cur.name), vnm = nm(v && v.name);
  if (cnm && vnm) return cnm === vnm;
  var ct = dig(cur.tel), vt = dig(v && v.tel);
  if (ct && vt) return ct === vt;
  /* 이 폰에 아직 내 사업자 정보가 없으면, 지금 등록하는 이 업체가 곧 이 폰의 사업자다 */
  return !cn && !cnm && !ct;
}
var RK_SHS_CATS = [
  ['전체', ''],
  /* ── 긴급출동 · 정비 ── */
  ['대형렉카·견인·크레인', '렉카|레카|견인|구난|긴급출동|크레인|카고크레인|구난차|견인차|대형렉카'],
  ['셀프·탁송', '셀프렉카|셀프견인|어부바|탁송|차량운반|자동차운송|차량운송|탁송료'],
  ['배터리·열쇠', '밧데리|배터리|열쇠|차키|키박스|잠금해제|키복사|키제작|출장열쇠'],
  ['타이어·펑크', '타이어|타야|빵구|빵꾸|펑크|휠얼라인|얼라이먼트'],
  ['공업사·카센터·경정비', '공업사|카센터|카센타|경정비|정비|정비소|정비공장|자동차정비|부품교체'],
  ['자동차유리·복원·썬팅', '유리|돌빵|스톤칩|앞유리|유리교환|유리복원|썬팅|틴팅'],
  ['검사소·구조변경', '검사소|자동차검사|종합검사|정기검사|구조변경|구변'],
  /* ── 차량 관리 · 주유 · 매매 · 특장 · 화물 ── */
  ['주유소·충전소·요소수', '주유소|충전소|LPG|전기차충전|요소수'],
  ['세차·셀프·손세차', '세차|셀프세차|손세차|대형차세차|화물차세차|유리막코팅|코팅'],
  ['광택·자동차용품', '광택|디테일링|유리막|썬팅|틴팅|블랙박스|PPF|자동차용품|용품점|세차용품'],
  ['렌트·사고대차', '렌트카|렌터카|사고대차|자동차대여|차량대여|렌트회사|카셰어링'],
  ['중고차·폐차', '중고차|자동차매매|매매단지|차량매입|신차판매|자동차판매|폐차'],
  ['특장·스카이·사다리', '특장|특장차|카고크레인|스카이|고소작업차|사다리|펌프카|윙바디|상승윙|전동윙|유압윙|리프트|파워게이트|냉동탑차|냉장탑차|탑차|탱크로리|유류탱크|화학탱크|초저온|암롤|BCT|살수차|로베드|로우베드|셀프로더|굴삭기|중장비|언더리프트'],
  ['이삿짐·화물·용달', '이삿짐|이사짐|포장이사|원룸이사|사무실이사|화물|용달|택배|운송|물류'],
  /* ── 생활 · 식음 · 의료 · 편의 · 24시 ── */
  ['식당·한식·고깃집', '음식점|휴게음식점|일반음식점|한식|중식|일식|양식|치킨|피자|고깃집|고기집|고기|삼겹살|갈비집|갈비|매운탕|해장국|식당|국밥|백반|횟집|주점|호프|술집|뷔페|패스트푸드|반찬'],
  ['분식·카페·간식', '분식|김밥|떡볶이|라면|만두|어묵|토스트|핫도그|주먹밥|붕어빵|순대|튀김|카페|커피|디저트|제과|베이커리|제빵|빵집|다방|음료|주스|스무디|아이스크림'],
  ['편의점·마트', '편의점|마트|슈퍼|정육|청과|식자재|건강식품|로컬푸드'],
  ['병원·약국', '병원|의원|치과|한의원|한방|약국|보건|응급|요양'],
  ['숙박·사우나·24시', '숙박|모텔|호텔|사우나|찜질방|목욕탕|수면실|24시'],
  ['세탁·코인빨래방', '세탁|빨래방|코인빨래|셀프빨래|크린토피아|수선'],
  ['철물·공구·산업용품', '철물|철물점|공구|산업용품|볼트|베어링|자재'],
  ['미용·학원·부동산', '미용|헤어|뷰티|네일|피부|왁싱|메이크업|이발|학원|교습|교육|태권도|어학|보습|유치원|어린이집|부동산|중개|펜션|민박|여행'],
  /* ── 기타 검색(한 줄 전체 와이드 · 검색모드로 전환) ── */
  ['기타 검색', '']
].map(function (p) { return [p[0], p[1] ? new RegExp(p[1]) : null]; });
var RK_SHS_REGIONS = ['전체', '서울', '경기', '인천', '부산', '대구', '광주', '대전', '울산', '세종', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주'];
var RK_OFFICIAL_NO = '3481203479';
var RK_OFFICIAL_NAME_RE = /렉카연대\s*긴급출동\s*서비스/;
var RK_OFFICIAL_KEY_RE = /(렉카|레카|견인|크레인|긴급출동|사고관리|구난|광고|제휴|입점|발주|앱개발|플랫폼제작|소프트웨어개발)/;
function rkOfficialIs(r) {
  if (!r) return false;
  if (String(r.no || '').replace(/[^0-9]/g, '') === RK_OFFICIAL_NO) return true;
  return RK_OFFICIAL_NAME_RE.test(String(r.name || '').replace(/\s+/g, ' '));
}
function rkOfficialNeed(q, catLabel) {
  var qn = rkShsNorm(q), cn = rkShsNorm(catLabel);
  if (cn.indexOf('대형렉카') === 0) return true;      /* 업종 칩: 대형렉카·견인·크레인 */
  if (!qn) return false;                               /* 전체 목록은 가나다·최신순 그대로 */
  return RK_OFFICIAL_KEY_RE.test(qn);
}
var rkShs = { q: '', cat: '', region: '', tab: 'reg' };
function rkShsEsc(s) { try { return custEsc(s); } catch (e) { return String(s == null ? '' : s); } }
function rkShsNorm(s) { return String(s == null ? '' : s).replace(/\s+/g, '').toUpperCase(); }
function rkShsCatRe(label) {
  for (var i = 0; i < RK_SHS_CATS.length; i++) if (RK_SHS_CATS[i][0] === label) return RK_SHS_CATS[i][1];
  return null;
}
function rkShsHay(r) {
  return [r.name, r.kind, r.type, r.item, r.area, r.addr, r.tel].filter(Boolean).join(' ');
}
function rkShopSearch(q, catLabel, region) {
  var a = rkRegsLoad(), out = [], i;
  var qn = rkShsNorm(q);
  var catRe = catLabel && catLabel !== '전체' ? rkShsCatRe(catLabel) : null;
  var wantEtc = (catLabel === '기타');   /* v489 — ‘기타’ 칩은 업종이 기타/비어 있는 업체만 */
  var wantBig = (String(catLabel || '').indexOf('대형렉카') === 0);   /* v489 — 렉카·견인/크레인 업종도 함께 */
  var rgn = (region && region !== '전체') ? rkShsNorm(region) : '';
  var catOfQ = qn ? prtKindFrom(q) : '';
  for (i = 0; i < a.length; i++) {
    var r = a[i] || {};
    var hay = rkShsHay(r);
    if (!hay) continue;
    if (catRe && !catRe.test(hay) && !(wantBig && /렉카·견인|크레인|특장차/.test(String(r.kind || '')))) continue;
    if (wantEtc && r.kind && r.kind !== '기타') continue;
    var hn = rkShsNorm(hay);
    if (rgn && hn.indexOf(rgn) < 0) continue;
    var score = 0;
    if (qn) {
      var nameN = rkShsNorm(r.name);
      var kindN = rkShsNorm([r.kind, r.type, r.item].join(' '));
      if (nameN === qn) score += 120;
      else if (nameN && nameN.indexOf(qn) >= 0) score += 90;
      if (kindN && kindN.indexOf(qn) >= 0) score += 60;
      if (catOfQ && String(r.kind || '') === catOfQ) score += 50;
      if (rkShsNorm(r.area).indexOf(qn) >= 0) score += 40;
      if (rkShsNorm(r.addr).indexOf(qn) >= 0) score += 35;
      if (rkShsNorm(r.tel).indexOf(qn) >= 0) score += 30;
      if (!score) {
        var toks = String(q || '').split(/\s+/).filter(Boolean);
        if (toks.length > 1) {
          var all = true;
          for (var t2 = 0; t2 < toks.length; t2++) if (hn.indexOf(rkShsNorm(toks[t2])) < 0) { all = false; break; }
          if (all) score += 25;
        }
      }
      if (!score) continue;
    }
    if (r.mou) score += 40;
    if (r.photos && r.photos.length) score += 3;
    out.push({ r: r, s: score });
  }
  out.sort(function (x, y) {
    if (y.s !== x.s) return y.s - x.s;
    var mx = x.r.mou ? 1 : 0, my = y.r.mou ? 1 : 0;
    if (mx !== my) return my - mx;
    return String(y.r.savedAt || '').localeCompare(String(x.r.savedAt || ''));
  });
  /* v507 — 렉카연대 공식 사업자는 관련 검색·업종에서 언제나 최상단 1순위
     (식당·카페·병원·약국처럼 무관한 업종 검색에는 끼어들지 않는다 — RK_OFFICIAL_KEY_RE) */
  try {
    if (rkOfficialNeed(q, catLabel)) {
      var oi = -1, oi2, orec = null;
      for (oi2 = 0; oi2 < out.length; oi2++) { if (rkOfficialIs(out[oi2].r)) { oi = oi2; orec = out[oi2]; break; } }
      if (oi > 0) { out.splice(oi, 1); out.unshift(orec); }
      else if (oi < 0) {
        for (oi2 = 0; oi2 < a.length; oi2++) { if (rkOfficialIs(a[oi2])) { out.unshift({ r: a[oi2], s: 1000000 }); break; } }
      }
    }
  } catch (eOv) {}
  return out.map(function (x) { return x.r; });
}
function rkShsChips() {
  var cats = custE('shs-cats'), regs = custE('shs-regions');
  if (cats && !cats._built) {
    cats._built = true;
    cats.innerHTML = RK_SHS_CATS.map(function (p) {
      var on = (p[0] === '전체');
      var wide = (p[0] === '기타 검색');   /* v542 — 맨 아래 기타 검색은 한 줄 전체 와이드 박스 */
      return '<button type="button" class="shs-chip' + (wide ? ' shs-chip-wide' : '') + (on ? ' on' : '') + '" data-v="' + rkShsEsc(p[0]) + '" aria-pressed="' + (on ? 'true' : 'false') + '" onclick="rkShsCat(this)">'
        + (wide ? '<svg class="rk-ico" width="14" height="14" aria-hidden="true" focusable="false" style="vertical-align:-2px;margin-right:5px"><use href="#i-search"/></svg>' : '')
        + rkShsEsc(p[0]) + '</button>';
    }).join('');
  }
  if (regs && !regs._built) {
    regs._built = true;
    regs.innerHTML = RK_SHS_REGIONS.map(function (n) {
      var on = (n === '전체');
      return '<button type="button" class="shs-chip' + (on ? ' on' : '') + '" data-v="' + rkShsEsc(n) + '" aria-pressed="' + (on ? 'true' : 'false') + '" onclick="rkShsRegion(this)">' + rkShsEsc(n) + '</button>';
    }).join('');
  }
}
function rkShsChipSync(id, val) {
  var box = custE(id);
  if (!box) return;
  var cs = box.querySelectorAll('.shs-chip'), i;
  for (i = 0; i < cs.length; i++) {
    var on = (val ? cs[i].getAttribute('data-v') === val : cs[i].getAttribute('data-v') === '전체');
    cs[i].classList.toggle('on', on);
    cs[i].setAttribute('aria-pressed', on ? 'true' : 'false');
  }
}
function rkShsCat(btn) {
  var v = btn ? btn.getAttribute('data-v') : '전체';
  /* v542 — '기타 검색'은 업종을 고르는 대신 검색모드(주변·지도) 탭으로 넘어가 검색창에 바로 입력한다 */
  if (v === '기타 검색') {
    try { shsTab('map'); } catch (e0) {}
    try { var qi = custE('shs-q'); if (qi) { qi.focus(); qi.select && qi.select(); } } catch (e1) {}
    try { var card = custE('shop-search-sheet'); if (card && card.scrollTo) card.scrollTo({top: 0, behavior: 'smooth'}); } catch (e2) {}
    try { setToast(' 검색어를 입력하시면 주변·지도에서 바로 찾아 드려요.'); } catch (e3) {}
    return;
  }
  rkShs.cat = (v === '전체') ? '' : v;
  rkShsChipSync('shs-cats', rkShs.cat);
  rkShsRender();
}
function rkShsRegion(btn) {
  var v = btn ? btn.getAttribute('data-v') : '전체';
  rkShs.region = (v === '전체') ? '' : v;
  rkShsChipSync('shs-regions', rkShs.region);
  rkShsRender();
  rkShsMapUpdate();
}
function rkShsCatWord(label) {
  var s = String(label || '').trim();
  if (!s || s === '전체' || s === '기타') return '';
  if (s.indexOf('탁송') >= 0) return '탁송';
  if (s.indexOf('열쇠') >= 0) return '열쇠';
  if (s.indexOf('배터리') >= 0) return '배터리';
  if (s.indexOf('중고차') >= 0) return '중고차';
  if (s.indexOf('대형렉카') >= 0) return '대형렉카';
  if (s.indexOf('셀프렉카') >= 0) return '셀프렉카';
  if (s.indexOf('특장') >= 0) return '특장차';
  if (s.indexOf('셀프') >= 0) return '셀프렉카';
  if (s.indexOf('렌트') >= 0) return '렌트카';
  if (s.indexOf('배터리') >= 0) return '배터리';
  if (s.indexOf('이삿짐') >= 0) return '이삿짐';
  return String(s.split('·')[0] || '').trim();
}
function rkShsQuery() {
  var q = String(rkShs.q || '').trim();
  var catW = rkShsCatWord(rkShs.cat);
  var bits = [];
  if (rkShs.region && q.indexOf(rkShs.region) < 0) bits.push(rkShs.region);
  if (q) bits.push(q);
  if (catW && q.indexOf(catW) < 0) bits.push(catW);
  return bits.join(' ').trim();
}
function rkShsCard(r) {
  var name = String(r.name || '(상호 없음)');
  var kind = String(r.kind || '');
  var telRaw = String(r.tel || '').replace(/[^0-9+]/g, '');
  var mobRaw = String(r.mobile || '').replace(/[^0-9+]/g, '');   /* v514 —  폰번호 */
  var ph = (r.photos && r.photos[0]) ? '<img src="' + r.photos[0] + '" alt="' + rkShsEsc(name) + ' 사진" loading="lazy" onerror="rkpImgFail(this)">' : '';
  var mapQ = encodeURIComponent(name + (r.addr ? ' ' + r.addr : (r.area ? ' ' + r.area : '')));
  var shopUrl = rkShopPageUrl(r);   /* v511 — /shop/{id} 전용 홍보 페이지 */
  var call = telRaw
    ? '<a class="rkp-tel" href="tel:' + telRaw + '" aria-label="' + rkShsEsc(name) + ' 전화 연결">' + (mobRaw ? (rkIcoUse('i-phone', 13, 'rk-ico-in') + '대표') : (rkIcoUse('i-phone', 13, 'rk-ico-in') + '전화 연결')) + '</a>'
    : (mobRaw
      ? '<a class="rkp-tel" href="tel:' + mobRaw + '" aria-label="' + rkShsEsc(name) + ' 휴대폰 연결">' + rkIcoUse('i-phone', 13, 'rk-ico-in') + '전화 연결</a>'
      : '<a class="rkp-tel off" href="https://search.naver.com/search.naver?query=' + encodeURIComponent(name + ' 전화번호') + '" target="_blank" rel="noopener"> 번호 확인</a>');
  /* v514 — 폰번호가 따로 있으면 휴대폰 버튼을 하나 더 */
  var callMb = (mobRaw && telRaw && mobRaw !== telRaw)
    ? '<a class="rkp-tel" href="tel:' + mobRaw + '" aria-label="' + rkShsEsc(name) + ' 휴대폰 연결"> 휴대폰</a>'
    : '';
  /* v512 — 이름 아래 뱃지( 등록 업체 · 공식 1순위) + 특징/지역/주소 3줄 */
  var badges = '<span class="shs-badge">' + rkIcoUse('i-star', 11, 'rk-ico-in') + '등록 업체</span>'
    + (rkOfficialIs(r) ? '<span class="shs-badge mou">렉카연대 공식 1순위</span>' : '')
    + (r.mou ? '<span class="shs-badge mou">MOU 1순위</span>' : '')
    + (kind ? '<span class="shs-badge kind">' + rkIcoUse('i-tag', 12, 'rk-ico-in') + rkShsEsc(kind) + '</span>' : '');
  var lines = [];
  var ti = [r.type, r.item].filter(Boolean).join(' ');
  var meta = [kind, ti].filter(Boolean).join(' · ');
  if (meta) lines.push(meta);
  if (r.area) lines.push(r.area);
  if (r.addr) lines.push(r.addr);
  else if (r.tel) lines.push(' ' + r.tel);
  else if (r.mobile) lines.push(' ' + r.mobile);
  lines = lines.slice(0, 3);
  var myKey = rkShsEsc(rkPrtIdKey(r));
  var mine = (function () { try { return rkPrtIsMine(r); } catch (e) { return false; } })();
  return '<div class="shs-item' + (r.mou ? ' mou' : '') + '">'
    + '<div class="shs-body">'
    + '<span class="shs-photo' + (ph ? '' : ' noimg') + '" data-ico="' + (ph ? '' : '') + '">' + ph + (ph ? '' : rkIcoUse('i-shop', 20, 'rk-ico-in')) + '</span>'
    + '<div class="shs-info">'
    + '<span class="shs-name">' + rkShsEsc(name) + '</span>'
    + '<span class="shs-badges">' + badges + '</span>'
    + (lines.length ? '<ul class="rkp-fr">' + lines.map(function (l) { return '<li>' + rkShsEsc(l) + '</li>'; }).join('') + '</ul>' : '')
    + '</div></div>'
    + '<div class="shs-acts">' + call + callMb
    + '<a class="shs-map" href="https://map.naver.com/p/search/' + mapQ + '" target="_blank" rel="noopener">' + rkIcoUse('i-map', 13, 'rk-ico-in') + '지도</a>'
    + '</div>'
    /* v511 — 사장님이 카톡·블로그·당근에 바로 붙일 전용 홍보 페이지 링크 */
    + (shopUrl
      ? '<div class="shs-promo-row"><button type="button" class="shs-promo" data-url="' + rkShsEsc(shopUrl) + '" data-nm="' + rkShsEsc(name) + '" onclick="return rkShopShareEl(this)">' + rkIcoUse('i-link', 13, 'rk-ico-in') + '홍보 링크 공유·복사</button><a class="shs-promo open" href="' + rkShsEsc(shopUrl) + '" target="_blank" rel="noopener" aria-label="' + rkShsEsc(name) + ' 홍보 페이지 열기">페이지 보기</a></div>'
      : '<div class="shs-promo-row"><span class="shs-promo open" style="flex:1">' + rkIcoUse('i-link', 13, 'rk-ico-in') + '홍보 페이지는 서버 등록 후 자동으로 만들어집니다</span></div>')
    /* v514 — 내가 등록한 업체만  수정 ·  삭제 (남의 업체에는 절대 안 보인다) */
    + (mine
      ? '<div class="shs-mine"><button type="button" data-rk="' + myKey + '" onclick="return rkShsEdit(this)"> 수정</button>'
        + '<button type="button" class="del" data-rk="' + myKey + '" onclick="return rkShsDelete(this)"> 삭제</button></div>'
      : '')
    + '</div>';
}
function rkShsRecByKey(k) {
  var a = rkRegsLoad(), i;
  for (i = 0; i < a.length; i++) { if (rkPrtIdKey(a[i]) === k) return a[i]; }
  return null;
}
function rkShsEdit(btn) {
  var rec = rkShsRecByKey(btn ? String(btn.getAttribute('data-rk') || '') : '');
  if (!rec) { try { setToast('업체 정보를 다시 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요.'); } catch (e) {} return false; }
  if (!rkPrtIsMine(rec)) { try { setToast('이 폰에서 등록한 업체만 수정할 수 있어요.'); } catch (e2) {} return false; }
  return rkPrtEditRec(rec);
}
function rkShsDelete(btn) {
  var rec = rkShsRecByKey(btn ? String(btn.getAttribute('data-rk') || '') : '');
  if (!rec) { try { setToast('업체 정보를 다시 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요.'); } catch (e) {} return false; }
  return rkPrtConfirmDelete(rec);
}
function rkShsRender() {
  var list = custE('shs-list'), n = custE('shs-n');
  if (!list) return;
  /* v489 — 칩을 누를 때마다 주변·지도 검색어와 ‘바로 찾기’ 단추도 같이 바뀐다 */
  try { rkShsMapUpdate(); } catch (eMU) {}
  var all = rkRegsLoad();
  var res = rkShopSearch(rkShs.q, rkShs.cat, rkShs.region);
  if (n) n.textContent = res.length + '곳' + (all.length && res.length !== all.length ? ' / 등록 ' + all.length + '곳' : '');
  if (!res.length) {
    list.innerHTML = '<div class="shs-empty">'
      + (all.length ? ('‘' + rkShsEsc(rkShsQuery() || '전체') + '’로 찾은 등록 업체·매장이 아직 없어요.<br>업종 칩을 ‘전체’로 바꾸거나, 아래  주변·지도 탭에서 네이버지도·카카오맵으로 찾아보세요.') : '아직 우리 앱에 등록된 업체·매장이 없어요.<br>아래 <b> 우리 가게도 등록</b>을 누르면 사업자등록증 사진 한 장으로 1분 만에 등록됩니다.')
      + '</div>';
    return;
  }
  list.innerHTML = res.slice(0, 30).map(rkShsCard).join('')
    + (res.length > 30 ? '<div class="shs-empty">외 ' + (res.length - 30) + '곳 — 검색어나 지역 칩으로 좁혀 주세요</div>' : '');
}
function rkShsMapUpdate() {
  var q = rkShsQuery() || '내 주변';
  var eq = custE('shs-map-q');
  if (eq) eq.textContent = q;
  /* v489 — 선택한 칩·지역이 ‘내 주변에서 바로 찾기’ 단추에도 그대로 보이게 */
  var nb = custE('shs-nearbin');
  if (nb) nb.innerHTML = rkIcoUse('i-pin', 13, 'rk-ico-in') + '내 주변에서 ‘' + rkIcoEsc(q) + '’ 바로 찾기';
  var nb2 = custE('shs-nearbmap');
  if (nb2) nb2.innerHTML = '<svg class="rk-ico rk-ico-tx" width="15" height="15" aria-hidden="true" focusable="false"><use href="#i-pin"/></svg> ‘' + String(q).replace(/</g, '&lt;') + '’ 내 주변에서 찾기 (앱 상담으로)';
  try {
    var u = searchUrls(q);
    var m = { 'shs-l-navermap': u.naverMap, 'shs-l-kakaomap': u.kakaoMap, 'shs-l-naver': u.naver, 'shs-l-google': u.google };
    for (var k in m) { var a = custE(k); if (a) a.href = m[k]; }
  } catch (e) {}
  /* v512 — 검색어가 바뀌면 주변 카드도 잠깐 뒤 새로 (타이핑 중 연속 요청 방지) */
  try {
    if (rkShs.tab === 'map') {
      clearTimeout(rkShsPlaceT);
      rkShsPlaceT = setTimeout(function () { try { rkShsPlaces(); } catch (e2) {} }, 800);
    }
  } catch (e3) {}
}
var rkShsPlaceT = null, rkShsPlaceLast = '';
function rkShsPlaces(force) {
  var box = custE('shs-places');
  if (!box) return;
  var q = rkShsQuery();
  if (!q) {
    var _ar = rkpAreaHint();
    q = _ar ? (_ar + ' 맛집') : '';
  }
  if (!q) {
    box.innerHTML = '<div class="rkp-note">지역이나 업종을 입력하시면 그 근처 업체를 사진과 함께 보여 드려요. (예: 안산 부곡동 맛집)</div>';
    return;
  }
  if (!force && q === rkShsPlaceLast && box.getAttribute('data-f') === '1') return;
  rkShsPlaceLast = q;
  box.setAttribute('data-f', '0');
  box.innerHTML = '<div class="rkp-note"> ‘' + rkpEsc(q) + '’ 주변 추천 찾는 중…</div>';
  rkPlaceFetch(q, { want: 'shop' }, function (j) {
    var b = custE('shs-places');
    if (!b) return;
    if (!j || !j.ok) {
      b.innerHTML = '<div class="rkp-note">추천 목록을 불러오지 못했어요. 아래 지도 · 검색 버튼으로 바로 확인하실 수 있어요.</div>';
      return;
    }
    if (!j.items || !j.items.length) {
      b.innerHTML = '<div class="rkp-note">' + rkpEsc(j.comment || j.text || '') + '</div>';
      b.setAttribute('data-f', '1');
      return;
    }
    b.innerHTML = (j.comment ? '<div class="rkp-note"> ' + rkpEsc(j.comment) + '</div>' : '') + rkpListHtml(j.items, { mini: true });
    b.setAttribute('data-f', '1');
  });
}
function shsTab(t) {
  rkShs.tab = (t === 'map') ? 'map' : 'reg';
  var p1 = custE('shs-pane-reg'), p2 = custE('shs-pane-map');
  var b1 = custE('shs-tab-reg'), b2 = custE('shs-tab-map');
  if (p1) p1.hidden = rkShs.tab !== 'reg';
  if (p2) p2.hidden = rkShs.tab !== 'map';
  if (b1) { b1.classList.toggle('on', rkShs.tab === 'reg'); b1.setAttribute('aria-selected', rkShs.tab === 'reg' ? 'true' : 'false'); }
  if (b2) { b2.classList.toggle('on', rkShs.tab === 'map'); b2.setAttribute('aria-selected', rkShs.tab === 'map' ? 'true' : 'false'); }
  if (rkShs.tab === 'map') { rkShsMapUpdate(); try { rkShsPlaces(); } catch (eSP) {} }
}
function shsInput() {
  rkShs.q = custVal('shs-q');
  rkShsRender();
  rkShsMapUpdate();
}
function shsSubmit(ev) {
  if (ev && ev.preventDefault) ev.preventDefault();
  rkShs.q = custVal('shs-q');
  rkShsRender();
  rkShsMapUpdate();
  try { var el = custE('shs-q'); if (el && el.blur) el.blur(); } catch (e) {}
  return false;
}
function shsNearby() {
  var kw = rkShsQuery();
  closeShopSearch();
  try { replyLocalSearch(kw || '내 주변'); } catch (e) {}
}
function shsGoReg() {
  var q = String(rkShs.q || '').trim();
  var kd = q ? prtKindFrom(q) : '';
  closeShopSearch();
  try { openPartnerReg(); } catch (e) {}
  if (kd) {
    setTimeout(function () {
      try {
        prtKindSet(kd);
        setToast(' ‘' + kd + '’(으)로 골라 두었어요. 사업자등록증 사진을 올리면 나머지가 자동으로 채워집니다.');
      } catch (e) {}
    }, 150);
  }
  return false;
}
function openShopSearch(q) {
  var box = custE('shop-search-sheet');
  if (!box) return false;
  try { rkCloseOtherSheets('shopsearch'); } catch (e) {}
  rkShs.q = String(q == null ? '' : q).trim();
  rkShs.cat = '';
  rkShs.region = '';
  rkShsChips();
  rkShsChipSync('shs-cats', '');
  rkShsChipSync('shs-regions', '');
  var inp = custE('shs-q');
  if (inp) inp.value = rkShs.q;
  shsTab('reg');
  rkShsRender();
  try { rkSrvPull(false); } catch (eSrv) {}   /* v488 — 다른 폰에서 등록한 매장도 바로 */
  box.hidden = false;
  try { box.querySelector('.rg-card').scrollTop = 0; } catch (e2) {}
  try { rkStageSync(); } catch (e3) {}
  if (window.__rkStat) { try { window.__rkStat('shopsearch_open', '검색'); } catch (e4) {} }
  return true;
}
function closeShopSearch() {
  var box = custE('shop-search-sheet');
  if (box) box.hidden = true;
  try { rkStageSync(); } catch (e) {}
}
function prtSavedView() {
  /* v514 — 등록 완료 화면은 ‘방금 저장한 업체’를 먼저 보여 준다(계산서용 내 사업자 정보와 다른 업체를 등록해도 헷갈리지 않게) */
  var b = rkPrtLastRec() || prtLoadAll();
  var any = !!(b.name || b.no || b.tel || b.truck);
  var box = custE('pt-saved'), body = custE('pt-saved-body');
  if (box) box.hidden = !any;
  if (!any || !body) { if (body) body.innerHTML = ''; return; }
  var L = [];
  if (b.name) L.push('<span class="rs-car"> ' + custEsc(b.name) + (b.ceo ? ' · 대표 ' + custEsc(b.ceo) : '') + '</span>');
  if (b.kind) L.push('<span> 업종 ' + custEsc(b.kind) + (b.subcat ? ' · ' + custEsc(b.subcat) : '') + '</span>');
  if (b.truck) L.push('<span>구난형 차량 ' + custEsc(b.truck) + '</span>');
  if (b.no) L.push('<span>사업자등록번호 ' + custEsc(b.no) + '</span>');
  if (b.tel) L.push('<span> 대표번호 ' + custEsc(b.tel) + '</span>');
  if (b.mobile) L.push('<span> 폰번호 ' + custEsc(b.mobile) + '</span>');
  var t = [];
  if (b.area) t.push('활동 ' + b.area);
  if (b.ton) t.push('톤수 ' + b.ton);
  if (t.length) L.push('<span>' + custEsc(t.join(' · ')) + '</span>');
  var pphs = rkPhotoLoad('partner');
  if (pphs.length) {
    L.push('<span class="rs-ph-n"> 회사 대표 사진 ' + pphs.length + '장</span>');
    L.push('<div class="rg-saved-photos">' + pphs.map(function (u, i) {
      return '<img src="' + u + '" alt="회사 대표 사진 ' + (i + 1) + '" onclick="rkPhotoView(\'partner\',' + i + ')">';
    }).join('') + '</div>');
  }
  /* v511 — 등록 즉시 자동 생성되는 내 가게 전용 홍보 페이지 링크 */
  try {
    if (b.name || b.tel) {
      var purl = rkShopPageUrl(b);
      if (purl) {
        L.push('<div class="rg-shop"><span class="rg-shop-ttl"> 내 가게 전용 홍보 페이지</span>'
          + '<span class="rg-shop-url">' + custEsc(purl.replace(/^https?:\/\//, '')) + '</span>'
          + '<div class="rg-shop-acts">'
          + '<button type="button" class="rg-shop-share" data-url="' + custEsc(purl) + '" data-nm="' + custEsc(b.name || '') + '" onclick="return rkShopShareEl(this)"> 링크 공유·복사</button>'
          + '<a class="rg-shop-open" href="' + custEsc(purl) + '" target="_blank" rel="noopener">페이지 보기</a>'
          + '</div></div>');
      } else {
        L.push('<div class="rg-shop"><span class="rg-shop-ttl"> 내 가게 전용 홍보 페이지</span>'
          + '<span class="rg-shop-wait">서버에 올라가는 대로 자동으로 만들어집니다. 잠시 뒤  저장을 한 번 더 누르면 링크가 생겨요.</span></div>');
      }
    }
  } catch (eShop) {}
  /* v513 — 등록 직후에도 장점과 솔직한 현실을 같이 보여 준다 */
  L.push('<div class="rg-shop-honest"><b> 좋은 점</b> — 사업자등록증 사진 1장 · 10초 · 0원, 레키 추천, 전용 홈페이지, 카톡·당근·블로그 원터치 공유.<br>'
    + '<b> 솔직히</b> — 앱 안 검색은 24시 앱을 쓰는 손님 기준이고, 네이버·구글 같은 외부 검색은 검색엔진 색인이 쌓이면서 서서히 커집니다. 위  홍보 링크를 카톡·당근·블로그에 같이 붙여 쓰시면 손님 연결이 훨씬 빨라집니다.</div>');
  /* v514 —  정보 수정 · 다시 저장 /  삭제 (이 폰에서 등록한 내 업체라서 보인다) */
  L.push('<div class="rg-fixrow two" style="margin-top:8px">'
    + '<button type="button" class="rg-fix edit" onclick="prtEditSaved()" aria-label="저장한 업체 정보를 입력칸으로 다시 불러와 고치고 다시 저장"> 정보 수정 · 다시 저장</button>'
    + '<button type="button" class="rg-fix del" onclick="prtDeleteSaved()" aria-label="이 폰에서 등록한 이 업체를 삭제 — 전용 홍보 페이지도 함께 내려갑니다"> 삭제</button>'
    + '</div>');
  body.innerHTML = L.join('');
}
function prtFillForm() {
  PRT_KEYS.forEach(function (k) { prtSet(k, prtLoadAll()[k] || ''); });
  var bk = {};
  try { bk = bizLoad() || {}; } catch (e) { bk = {}; }
  rkPrtKind = bk.kind ? String(bk.kind).slice(0, 24) : '';
  prtKindSync();
  prtSavedView();
  prtTonsSync();
  try { prtDrvRefresh(); } catch (eDrv3) {}
  try { prtBankLoad(); } catch (eBk1) {}
  try { prtExtraApply(); } catch (eEx) {}
}
var RK_PRT_EXTRA_LS = 'rk-prt-extra-v1';
function prtExtraSave(v) {
  if (!v) return;
  try {
    var o = {
      kind: String(v.kind || ''), subcat: String(v.subcat || ''), vehicleNo: String(v.vehicleNo || ''),
      vclass: String(v.vclass || ''), vcnt: v.vcnt || 1, equip: String(v.equip || ''), region: String(v.region || ''),
      area: String(v.area || ''),
      docs: String(v.docs || ''), docpic: String(v.docpic || ''),
      permit: v.permit ? 1 : 0, cert: v.cert ? 1 : 0, liab: v.liab ? 1 : 0
    };
    localStorage.setItem(RK_PRT_EXTRA_LS, JSON.stringify(o));
  } catch (e) {}
}
function prtExtraApply() {
  var o = null;
  try { o = JSON.parse(localStorage.getItem(RK_PRT_EXTRA_LS) || 'null'); } catch (e) { o = null; }
  if (!o) return;
  if (o.kind && !rkPrtKind) { rkPrtKind = String(o.kind); prtKindSync(); }
  if (o.subcat) { rkPrtSub = String(o.subcat); }
  var set = function (id, val) { var e = document.getElementById(id); if (e && !e.value) e.value = String(val == null ? '' : val); };
  set('pt-vehicle-no', o.vehicleNo); set('pt-vclass', o.vclass); set('pt-equip', o.equip); set('pt-drv-area', o.area || '');
  var vc = document.getElementById('pt-vcnt');
  if (vc && (!vc.value || vc.value === '1')) vc.value = String(o.vcnt || 1);
  var rg = document.getElementById('pt-region');
  if (rg && !rg.value && o.region) rg.value = String(o.region);
  try { prtVchipsBuild(); prtVclassSync(); prtEquipSync(); } catch (eV) {}
  try { prtSubBuild(); } catch (eS) {}
  try { prtQualSet(o); } catch (eQ) {}
  try { prtDocsSet(o); } catch (eD) {}
}
var RK_PRT_BANK_LS = 'rk_prt_bank_v1';
function prtBankEl(id) { return document.getElementById(id); }
function prtBankVal(id) { var e = prtBankEl(id); return e ? String(e.value == null ? '' : e.value).trim() : ''; }
function prtBankSet(id, v) { var e = prtBankEl(id); if (e) e.value = (v == null ? '' : String(v)); }
function prtBankLoad() {
  var o = {};
  try { o = JSON.parse(localStorage.getItem(RK_PRT_BANK_LS) || '{}') || {}; } catch (e) { o = {}; }
  prtBankSet('pt-acct-type', o.acct_type || '사업자 계좌');
  prtBankSet('pt-bank', o.bank || '');
  prtBankSet('pt-acct-no', o.acct_no || '');
  prtBankSet('pt-acct-owner', o.acct_owner || '');
  prtBankSet('pt-email2', o.email || '');
  return o;
}
function prtBankGet() {
  return {
    acct_type: prtBankVal('pt-acct-type') || '사업자 계좌',
    bank: prtBankVal('pt-bank').slice(0, 20),
    acct_no: prtBankVal('pt-acct-no').slice(0, 30),
    acct_owner: prtBankVal('pt-acct-owner').slice(0, 20),
    email: prtBankVal('pt-email2').slice(0, 80)
  };
}
function prtBankSave(silent) {
  var b = prtBankGet();
  var any = !!(b.bank || b.acct_no || b.acct_owner || b.email);
  try { if (any) localStorage.setItem(RK_PRT_BANK_LS, JSON.stringify(b)); } catch (e) {}
  if (b.email && !prtVal('email')) { try { prtSet('email', b.email); } catch (e2) {} }
  if (!silent) {
    try { setToast(any ? (' 계좌 정보를 저장했습니다' + (b.bank || b.acct_no ? (' (' + (b.bank || '') + ' ' + (b.acct_no || '') + ')') : '')) : ''); } catch (e3) {}
  }
  return b;
}
try { window.prtBankLoad = prtBankLoad; window.prtBankSave = prtBankSave; window.prtBankGet = prtBankGet; } catch (eB0) {}
function prtTonsSync() {
  var host = custE('pt-tons');
  if (!host) return;
  var v = prtVal('ton'), cs = host.querySelectorAll('.rg-chip'), i;
  for (i = 0; i < cs.length; i++) {
    var on = v.indexOf(cs[i].getAttribute('data-v')) >= 0;
    cs[i].classList.toggle('on', on);
    cs[i].setAttribute('aria-pressed', on ? 'true' : 'false');
  }
}
function prtTonPick(btn) {
  var v = btn.getAttribute('data-v'), cur = prtVal('ton');
  var parts = cur.split(/\s*[·,/]\s*|\s+/).filter(Boolean);
  var idx = parts.indexOf(v);
  if (idx >= 0) parts.splice(idx, 1); else parts.push(v);
  prtSet('ton', parts.join(' · '));
  prtTonsSync();
}
function prtBuildTons() {
  var host = custE('pt-tons');
  if (!host || host._built) return;
  host._built = true;
  var vals = ['1톤', '2.5톤', '3.5톤', '5톤', '8.5톤', '11톤', '14톤', '15톤', '25톤', '대형'], html = '', i;
  html += '<div class="rg-q-row"><span class="rg-q-k">톤수</span><div class="rg-q-strip">';
  for (i = 0; i < vals.length; i++) {
    html += '<button type="button" class="rg-chip" data-v="' + vals[i] + '" aria-pressed="false" onclick="prtTonPick(this)">' + vals[i] + '</button>';
  }
  html += '</div></div>';
  host.innerHTML = html;
}
function prtSave() {
  var v = {}, any = false;
  PRT_KEYS.forEach(function (k) {
    var val = prtVal(k);
    if (val) { v[k] = val; any = true; }
  });
  if (!any) {
    custState('pt-state', '상호 · 사업자등록번호 · 연락처 · 주소 중 하나는 적어 주세요.', true);
    return;
  }
  if (v.tel) { v.tel = custNormTel(v.tel); prtSet('tel', v.tel); }
  /* v543 — 모든 업종 공통 필수: 연락처(전화·휴대폰 중 하나) + 이메일
     · 이메일이 없는 사업장도 있으므로 [이메일 없음(없이 등록)]을 체크하면 이메일 없이 저장된다(연락처는 필수 유지). */
  try {
    var _noEmail = !!(custE('pt-no-email') && custE('pt-no-email').checked);
    var _telDigits = String(v.tel || v.mobile || '').replace(/[^0-9]/g, '');
    if (_telDigits.length < 7) {
      custState('pt-state', '모든 업종은 연락처와 이메일을 꼭 입력해야 등록됩니다. 연락처(전화·휴대폰)를 넣어 주세요.', true);
      try {
        var _tf = custE('pt-tel') || custE('pt-tel-quick');
        if (_tf) { try { _tf.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (eScr0) {} _tf.focus({ preventScroll: true }); }
      } catch (eTf) {}
      try { setToast('연락처(전화·휴대폰)를 꼭 넣어 주세요.'); } catch (eTs0) {}
      return;
    }
    var _emailTx = String((v.email || prtVal('email') || '')).trim();
    if (!_noEmail && !_emailTx) {
      custState('pt-state', '모든 업종은 연락처와 이메일을 꼭 입력해야 등록됩니다. 이메일이 없으면 [이메일 없음(없이 등록)]을 체크해 주세요.', true);
      try {
        var _ef = custE('pt-email');
        if (_ef) { try { _ef.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (eScr1) {} _ef.focus({ preventScroll: true }); }
      } catch (eEf) {}
      try { setToast('이메일을 넣거나 [이메일 없음]을 체크해 주세요.'); } catch (eTs1) {}
      return;
    }
    if (!_noEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(_emailTx)) {
      custState('pt-state', '이메일 주소 형식이 아닙니다. 예) example@naver.com 처럼 @ 와 주소를 넣어 주세요.', true);
      try {
        var _ef2 = custE('pt-email');
        if (_ef2) { try { _ef2.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (eScr2) {} _ef2.focus({ preventScroll: true }); }
      } catch (eEf2) {}
      try { setToast('이메일 주소 형식을 확인해 주세요 — @ 가 들어가야 합니다.'); } catch (eTs2) {}
      return;
    }
    if (_noEmail) { v.email = ''; }
    else { v.email = _emailTx; }
  } catch (eEmChk) {}
  if (v.no) {
    var nd = v.no.replace(/[^0-9]/g, '');
    if (nd.length === 10) { v.no = nd.slice(0, 3) + '-' + nd.slice(3, 5) + '-' + nd.slice(5); prtSet('no', v.no); }
  }
  if (v.truck) { v.truck = v.truck.replace(/\s+/g, '').slice(0, 16); prtSet('truck', v.truck); }
  /* v486 — 업종을 안 골라도 업태·종목·상호에서 알아서 찾아 넣는다 (모든 사업장) */
  if (!rkPrtKind) {
    var kdAuto = prtKindFrom([v.type, v.item, v.name].filter(Boolean).join(' '));
    if (kdAuto) { rkPrtKind = kdAuto; prtKindSync(); try { prtDrvRefresh(); } catch (eDrv4) {} }
  }
  /* v489 — 상호·업태·종목 글자를 읽어 우리 묶음 분류로 자동 보정 (잘못 고른 분류도 바로잡는다)
     v526 — 단, 사장님이 【렉카·견인·구난·특수·탁송…】 대분류를 직접 고른 경우엔 글자 추측으로 덮어쓰지 않는다 */
  try {
    var _kindPinned = false, _ki;
    for (_ki = 0; _ki < DSP_CATS.length; _ki++) if (DSP_CATS[_ki].k === rkPrtKind) _kindPinned = true;
    if (!_kindPinned) {
      var vFix = rkRegsFixKind({ name: v.name, kind: rkPrtKind || '', type: v.type, item: v.item, subcat: rkPrtSub });
      if (vFix && vFix.kind) { rkPrtKind = vFix.kind; prtKindSync(); try { prtDrvRefresh(); } catch (eDrv5) {} }
    }
  } catch (eFix) {}
  if (rkPrtKind) v.kind = rkPrtKind;   /* 업종·분류도 함께 저장 */
  try { prtDrvApplyTo(v); } catch (eDrv) {}   /* v515 — 출동회원(기사용) 차량·장비·위치공유 상태 */
  try { prtExtraSave(v); } catch (eExSave) {}   /* v526 — 다시 열 때 서류·자격 체크가 지워지지 않게 이 폰에 기억 */
  /* v526 —  출동회원은 업종 대분류 · 세부 업종(소분류) · 차량번호 · 차종·톤수를 반드시 채워야 저장한다(업종별 정확 분류) */
  try {
    var _miss = prtDrvMissing(v);
    if (_miss.length) {
      custState('pt-state', ' 출동회원은 ' + _miss.join(' · ') + ' 을(를) 꼭 채워야 저장됩니다. ' +
        (_miss.indexOf('세부 업종(소분류)') >= 0 ? '아래 [ 세부 업종]에서 한 개를 눌러 주세요.' : ''), true);
      try {
        var _tb = document.getElementById(_miss.indexOf('주력 차종·톤수') >= 0 ? 'pt-vclass' : (_miss.indexOf('차량번호') >= 0 ? 'pt-vehicle-no' : 'pt-subcat-box'));
        if (_tb) _tb.scrollIntoView({ block: 'center' });
        if (_tb && _tb.focus) _tb.focus({ preventScroll: true });
      } catch (eSc) {}
      try { setToast(' 출동회원 가입 — ' + _miss.join(' · ') + ' 을(를) 채워 주세요.'); } catch (eTs) {}
      return;
    }
  } catch (eMiss) {}
  /* v488 — 전국 공용 등록 목록과 ‘내 계산서·구난동의서용 사업자 정보(BIZ_KEY)’를 분리한다.
     이 폰의 내 사업자 정보(BIZ_KEY)와 같은 업체일 때만 계산서 정보를 갱신하고,
     다른 업체·매장을 등록할 때는 사장님 계산서 정보를 건드리지 않는다. */
  var rkMine = prtIsOwnBiz(v);
  try { localStorage.setItem(RK_PRT_LAST_KEY, JSON.stringify(v)); } catch (eLast) {}
  if (rkMine) {
    try { localStorage.setItem(BIZ_KEY, JSON.stringify(v)); } catch (e) {
      custState('pt-state', '이 브라우저에서는 저장이 안 돼요. 시크릿 모드를 끄고 다시 해 주세요.', true);
      return;
    }
    try {
      if (v.truck) localStorage.setItem(CN_TRUCK_KEY, v.truck);
      else localStorage.removeItem(CN_TRUCK_KEY);
    } catch (e) {}
    try { bizFillForm(); } catch (e) {}
    try { bizFillOne('bz3-', bizLoad() || {}); } catch (e) {}
    if (v.truck) { try { cnSet('cn-truck', v.truck); } catch (e) {} }
    try { calcRender(); } catch (e) {}
    try { consentBizView(); consentRefresh(); } catch (e) {}
  }
  var rkRegRec = null;
  try { rkRegRec = rkRegsRemember(v); } catch (eReg) {}  /* v514 — 이미 서버에 올린 내 업체면 id 를 함께 보낸다(새 업체가 아니라 그 업체를 고침 · 홍보 페이지 주소 그대로)
     id 는 이 폰에서 직접 저장하며 기록한 ‘내 업체’ 표시(rkPrtMineId)에서만 가져온다. */
  try {
    var _pid = String(rkPrtEditId || rkPrtMineId(v) || '');
    if (_pid) { v.id = _pid; if (rkRegRec && !rkRegRec.id) rkRegRec.id = _pid; }
  } catch (ePid) {}
  /* 전국 공용 목록(서버)에도 올린다 — 실패해도 이 폰 저장은 그대로 남는다 */
  try {
    rkSrvPushOne(rkRegRec || v, true, function (ok, j) {
      try {
        if (ok && j && j.id) {
          rkPrtMineSet(rkRegRec || v, j.id);
          try { var _ds = rkDrvStore(); _ds.id = String(j.id); rkDrvSave(_ds); } catch (eDs) {}   /* v515 — 위치 전송·요청 확인용 회원 id */
          if (rkRegRec) { rkRegRec.id = String(j.id); try { rkRegsUpsert(rkRegRec); } catch (eU) {} }
        }
      } catch (eM) {}
      try { prtSavedView(); } catch (eP0) {}
      try { rkShsRender(); } catch (eP1) {}
    });
  } catch (eSrv) {}
  try {
    /* v523 — 계좌·이메일은 사장님 관리자( 정산)에만 저장한다(전국 공용 목록에는 올리지 않는다) */
    var fbody = {};
    for (var fk in v) fbody[fk] = v[fk];
    try {
      var fb = prtBankSave(true);
      if (fb.bank || fb.acct_no || fb.acct_owner) {
        fbody.acct_type = fb.acct_type;
        fbody.bank = fb.bank;
        fbody.acct_no = fb.acct_no;
        fbody.acct_owner = fb.acct_owner;
      }
      if (!fbody.email && fb.email) fbody.email = fb.email;
    } catch (eBk2) {}
    fetch(RK_FLEET_API + '/api/partner/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fbody)
    }).catch(function () {});
  } catch (eNet) {}
  prtSavedView();
  var kdSaved = String(v.kind || '');
  custState('pt-state', (rkMine
      ? ' 승인 없이 바로 등록됐어요 · 이 폰에 보관하고, 전국 공용 목록에도 올려 다른 폰에서도 검색됩니다.'
      : ' 전국 공용 업체·매장 목록에 등록했어요 · 다른 폰에서도 검색됩니다. (내 계산서·구난동의서 사업자 정보는 그대로)')
    + ' 사장님 010-8753-4982로 가입 정보 문자를 담았습니다.'
    + (kdSaved ? '  업체·매장 검색에서 ‘' + kdSaved + '’·상호·지역으로 찾으면 가장 먼저 나옵니다.' : '')
    + (rkMine && /렉카|견인|정비|카센터|타이어|폐차|렌트|탑송|열쇠|배터리|밧데리|셀프렉카|중고차|세차|화물/.test(kdSaved) ? ' 표준요금계산서·구난동의서에도 바로 반영됩니다.' : ''));
  try { rkRegsSmsNotify(false); } catch (eSms) {}
  try { rkPrtEditId = ''; } catch (ePE) {}
  try { setToast('업체·매장을 저장했어요. 검색 탭에서 바로 찾을 수 있습니다.'); } catch (e) {}
  try { rkShsRender(); } catch (eShs) {}
  if (window.__rkStat) { try { window.__rkStat('partner_save', '등록'); } catch (e) {} }
  try {
    fetch(RK_AI_URL + '/api/reg/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'partner',
        name: v.ceo || '',
        phone: v.tel || v.mobile || '',
        company: v.name || '',
        area: v.addr || '',
        kind: v.kind || '',
        truck: v.truck || ''
      })
    }).catch(function () {});
  } catch (eReg2) {}
}
function prtFormClear() {
  PRT_KEYS.forEach(function (k) { prtSet(k, ''); });
  try {
    var _ne = custE('pt-no-email');
    if (_ne) { _ne.checked = false; }
    prtNoEmailSync();
  } catch (eNe) {}
  rkPrtKind = '';
  rkPrtSub = '';
  try {
    ['pt-vehicle-no', 'pt-equip', 'pt-vclass', 'pt-drv-area'].forEach(function (id) {
      var e = document.getElementById(id); if (e) e.value = '';
    });
    var _c = document.getElementById('pt-vcnt'); if (_c) _c.value = '1';
    var _r = document.getElementById('pt-region'); if (_r) _r.value = '';
    prtVclassSync(); prtEquipSync(); prtQualSet({});
    try { rkDocSet = {}; rkDocPic = {}; rkDocPics = {}; prtDocsSync(); } catch (eDc) {}
    try { localStorage.removeItem(RK_PRT_EXTRA_LS); } catch (eEx) {}
  } catch (eC) {}
  try { rkPrtEditId = ''; } catch (e0) {}
  prtKindSync();
  try { prtSubBuild(); } catch (eSubC) {}
  prtTonsSync();
  custState('pt-state', '입력칸을 비웠어요. 저장된 업체 정보는 그대로 남아 있습니다.');
}
function rkPrtLastRec() {
  try { return JSON.parse(localStorage.getItem(RK_PRT_LAST_KEY) || 'null') || null; } catch (e) { return null; }
}
function rkPrtEditRec(rec) {
  if (!rec) return false;
  try { openPartnerReg(); } catch (e) {}
  PRT_KEYS.forEach(function (k) { prtSet(k, rec[k] == null ? '' : rec[k]); });
  rkPrtKind = String(rec.kind || '');
  try { prtKindSync(); } catch (e2) {}
  rkPrtSub = String(rec.subcat || '');
  try {
    var _vn = document.getElementById('pt-vehicle-no'), _eq = document.getElementById('pt-equip'), _da = document.getElementById('pt-drv-area');
    var _vc = document.getElementById('pt-vclass'), _vn2 = document.getElementById('pt-vcnt'), _rg = document.getElementById('pt-region');
    if (_vn) _vn.value = String(rec.vehicleNo || rec.truck || '');
    if (_eq) _eq.value = String(rec.equip || rec.ton || '');
    if (_vc) _vc.value = String(rec.vclass || '');
    if (_vn2) _vn2.value = String(rec.vcnt || 1);
    if (_rg) _rg.value = String(rec.region || '');
    try { prtQualSet(rec); } catch (eQ2) {}
    try { prtDocsSet(rec); } catch (eD2) {}
    if (_da) {
      var _ar = String(rec.area || '');
      var _r0 = String(rec.region || '');
      if (!_r0 && _ar) { for (var _ri = 0; _ri < DSP_REGIONS.length; _ri++) if (_ar.indexOf(DSP_REGIONS[_ri]) === 0) { _r0 = DSP_REGIONS[_ri]; break; } }
      if (_rg && _r0) _rg.value = _r0;
      _da.value = _r0 && _ar.indexOf(_r0) === 0 ? _ar.slice(_r0.length).trim() : _ar;
    }
    if (rec.isDriver) rkPrtKind = rkPrtKind || '렉카·견인';
    prtDrvRefresh();
  } catch (e2b) {}
  try { prtTonsSync(); } catch (e3) {}
  try { rkManualSet('partner', true); } catch (e4) {}
  try { rkPrtEditId = String(rkPrtMineId(rec) || (rkPrtIsMine(rec) ? String(rec.id || rkPrtIdOf(rec) || '') : '')); } catch (e5) {}
  try { prtSavedView(); } catch (e6) {}
  var e = custE('pt-name');
  if (e) {
    try { e.scrollIntoView({block: 'center'}); } catch (x1) {}
    try { e.focus({preventScroll: true}); } catch (x2) {}
  }
  custState('pt-state', ' 저장한 내용을 입력칸에 불러왔어요. 고친 뒤  등록·저장을 누르면 같은 업체(홍보 페이지 주소 그대로)로 갱신됩니다.', false);
  try { setToast(' 고친 뒤  등록·저장을 누르면 같은 업체로 갱신됩니다.'); } catch (x3) {}
  return true;
}
function prtEditSaved() {
  var b = {};
  try { b = prtLoadAll(); } catch (e) { b = {}; }
  var last = rkPrtLastRec();
  var base = (last && (last.name || last.no || last.tel || last.mobile || last.truck)) ? last : b;
  if (!(base.name || base.no || base.tel || base.mobile || base.truck)) {
    try { setToast('고칠 업체가 아직 없어요. 먼저 등록해 주세요.'); } catch (e1) {}
    return false;
  }
  var rec = {};
  for (var k in b) rec[k] = b[k];
  /* v514 — 카드에 보이는 ‘방금 저장한 업체’가 우선, 빈 칸만 계산서용 사업자 정보로 메운다 */
  for (var k2 in base) if (base[k2]) rec[k2] = base[k2];
  try { rec.kind = base.kind || rkPrtKind || ''; } catch (e3) {}
  return rkPrtEditRec(rec);
}
function rkRegsForget(r) {
  if (!r) return false;
  try {
    var key = rkPrtIdKey(r);
    rkRegsSave(rkRegsLoad().filter(function (x) { return rkPrtIdKey(x) !== key; }));
  } catch (e0) {}
  try { rkPrtMineDel(r); } catch (e1) {}
  try {
    var o = rkPrtIdsLoad();
    if (o[rkPrtIdKey(r)]) { delete o[rkPrtIdKey(r)]; localStorage.setItem(RK_PRT_IDS_KEY, JSON.stringify(o)); }
  } catch (e2) {}
  try { localStorage.removeItem(RK_PRT_LAST_KEY); } catch (e3) {}
  /* 내 사업자 정보(계산서·구난동의서용)까지 같은 업체면 함께 비운다 — 지운 업체가 저장된 카드에 남지 않게 */
  try {
    var biz = bizLoad() || {};
    var dg = function (v) { return String(v == null ? '' : v).replace(/[^0-9]/g, ''); };
    var same = false;
    if (dg(biz.no) && dg(r.no)) same = dg(biz.no) === dg(r.no);
    else if (biz.name && r.name) same = String(biz.name).replace(/\s+/g, '') === String(r.name).replace(/\s+/g, '');
    if (same) localStorage.removeItem(BIZ_KEY);
  } catch (e4) {}
  return true;
}
function rkPrtDeleteRemote(r, cb) {
  /* id 는 내 업체 표시(rkPrtMineId) → 이 폰에 기록된 id 순서. 남의 업체 id 로는 지우지 않는다 */
  var id = String((r && (rkPrtMineId(r) || r.id)) || '');
  if (!id) { if (cb) cb(false, { error: 'no_id' }); return; }
  var body = { id: id, no: String(r.no || ''), tel: String(r.tel || ''), mobile: String(r.mobile || ''), name: String(r.name || '') };
  try {
    fetch(RK_PARTNERS_API + '/delete', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
      body: JSON.stringify(body)
    }).then(function (x) { return x && x.ok ? x.json() : null; })
      .then(function (j) { if (cb) cb(!!(j && j.ok), j); })
      .catch(function () { if (cb) cb(false, null); });
  } catch (e) { if (cb) cb(false, null); }
}
function prtDeleteSaved() {
  var b = {};
  try { b = prtLoadAll(); } catch (e) { b = {}; }
  var last = rkPrtLastRec();
  if (last && (last.name || last.no || last.tel || last.mobile || last.truck)) {
    var rec0 = {};
    for (var k3 in b) rec0[k3] = b[k3];
    for (var k4 in last) if (last[k4]) rec0[k4] = last[k4];
    return rkPrtConfirmDelete(rec0);
  }
  var rec = {};
  for (var k in b) rec[k] = b[k];
  if (last) { for (var k2 in last) if (last[k2] && !rec[k2]) rec[k2] = last[k2]; }
  if (!(rec.name || rec.no || rec.tel || rec.mobile || rec.truck)) {
    try { setToast('삭제할 업체가 아직 없어요.'); } catch (e3) {}
    return false;
  }
  return rkPrtConfirmDelete(rec);
}
function rkPrtConfirmDelete(rec) {
  if (!rec) return false;
  if (!rkPrtIsMine(rec) && !(rec.mine)) {
    try { setToast('이 폰에서 등록한 업체만 삭제할 수 있어요.'); } catch (e0) {}
    return false;
  }
  var nm = String(rec.name || '내 업체');
  var id = String(rkPrtMineId(rec) || rec.id || '');
  var url = id ? (RK_SHOP_BASE + encodeURIComponent(id)) : '';
  var msg = '정말 삭제할까요?\n‘' + nm + '’\n'
    + (url ? '전용 홍보 페이지(' + url + ')도 함께 내려갑니다.\n' : '')
    + '(이 폰 목록과 전국 공용 검색 목록에서 함께 지웁니다) ';
  var ok = true;
  try { ok = window.confirm(msg); } catch (e) { ok = true; }
  if (!ok) return false;
  try { setToast(' 삭제하는 중…'); } catch (e2) {}
  var finish = function (okDel, j) {
    var notFound = !!(j && (j.note === 'not_found' || j.removed === 0));
    if (!okDel && !notFound) {
      try { setToast('서버 삭제를 못 했어요(' + ((j && j.error) || '연결 실패') + '). 인터넷 연결을 확인하고 다시 눌러 주세요.'); } catch (e3) {}
      return;
    }
    try { rkRegsForget(rec); } catch (e4) {}
    try { rkRegsRender(); } catch (e5) {}
    try { prtFormClear(); } catch (e6) {}
    try { prtSavedView(); } catch (e7) {}
    try { rkShsRender(); } catch (e8) {}
    custState('pt-state', ' ‘' + nm + '’ 삭제했어요. 전국 공용 목록과 전용 홍보 페이지에서도 내렸습니다.', false);
    try { setToast(' ‘' + nm + '’ 삭제 완료 — 홍보 페이지도 함께 내렸어요.'); } catch (e9) {}
    try { rkSrvPull(true); } catch (e10) {}
  };
  if (!id) { finish(true, null); return true; }   /* 서버에 아직 안 올라간 업체 — 이 폰에서만 지우면 된다 */
  rkPrtDeleteRemote(rec, finish);
  return true;
}
function prtVoiceOpen() {
  try { rkManualSet('partner', true); } catch (e) {}
  try { prtVoiceStart(); } catch (e2) { try { setToast(' 음성으로 업체 정보를 말씀해 주세요.'); } catch (e3) {} }
}
function custVoiceOpen() {
  try { rkManualSet('cust', true); } catch (e) {}
  try { custVoiceStart(); } catch (e2) { try { setToast(' 음성으로 내 차 정보를 말씀해 주세요.'); } catch (e3) {} }
}
function shsVoiceSearch() {
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    try { setToast('이 브라우저는 음성 검색을 지원하지 않아요. 검색창에 직접 적어 주세요.'); } catch (e) {}
    return false;
  }
  try {
    var r = new SR();
    r.lang = 'ko-KR'; r.interimResults = false; r.maxAlternatives = 1;
    r.onresult = function (ev) {
      var t = '';
      try { t = String(ev.results[0][0].transcript || '').trim(); } catch (e0) { t = ''; }
      if (!t) return;
      var inp = custE('shs-q');
      if (inp) inp.value = t;
      rkShs.q = t;
      try { rkShsRender(); rkShsMapUpdate(); } catch (e1) {}
      try { setToast(' “' + t + '” 로 찾았어요.'); } catch (e2) {}
    };
    r.onerror = function () { try { setToast('음성을 듣지 못했어요. 다시 눌러 주세요.'); } catch (e3) {} };
    r.start();
    try { setToast(' 찾으실 업종·지역·상호를 말씀해 주세요.'); } catch (e4) {}
  } catch (e5) {
    try { setToast('음성 검색을 시작하지 못했어요. 검색창에 직접 적어 주세요.'); } catch (e6) {}
  }
  return false;
}
function prtOcrReset() {
  var ok = true;
  try { ok = window.confirm('올린 사진과 자동 입력된 내용을 모두 지우고 다시 찍을까요?\n(이 화면에서 방금 읽은 내용과 대표 사진만 지웁니다. 이미 저장된 업체 정보는 그대로 남습니다)'); } catch (e) { ok = true; }
  if (!ok) return;
  try { prtFormClear(); } catch (e1) {}
  try { rkPrtKind = ''; prtKindSync(); } catch (e2) {}
  var sum = custE('pt-ocr-sum'); if (sum) { sum.hidden = true; sum.innerHTML = ''; }
  try { rkOcrShow('partner', false); rkOcrProg('partner', 0, '등록증 읽는 중… 0%'); } catch (e3) {}
  try { rkPhotoStore('partner', []); rkPhotoRender('partner'); } catch (e4) {}
  try { htxRender(); } catch (e5) {}
  custState('pt-state', ' 올린 사진과 자동 입력 내용을 지웠어요. 다시  사진 찍기 ·  갤러리로 올려 주세요.', false);
  try { setToast('올린 사진과 자동 입력 내용을 지웠어요. 다시 올려 주세요.'); } catch (e6) {}
}
function prtEditOpen() {
  try { rkManualSet('partner', true); } catch (e) {}
  var e = custE('pt-name');
  if (e) {
    try { e.scrollIntoView({block: 'center'}); } catch (x1) {}
    try { e.focus({preventScroll: true}); } catch (x2) {}
  }
  custState('pt-state', ' 자동 입력된 내용을 직접 고칠 수 있게 입력칸을 펼쳤어요. 고친 뒤  등록·저장을 눌러 주세요.', false);
  try { setToast(' 내용을 직접 고칠 수 있게 입력칸을 펼쳤어요.'); } catch (x3) {}
}
function prtEditScroll() {
  var e = custE('pt-name');
  if (e) { try { e.scrollIntoView({block: 'center'}); e.focus({preventScroll: true}); } catch (ex) {} }
}
function openPrtBenefit(src) {
  var box = custE('prt-benefit-sheet');
  if (!box) return false;
  try { rkCloseOtherSheets(src === 'prt' ? 'partnerreg' : ''); } catch (e0) {}
  try { box.querySelector('.rg-card').scrollTop = 0; } catch (e1) {}
  box.hidden = false;
  try { if (window.__rkStat) window.__rkStat('prt_benefit_open', String(src || '')); } catch (e2) {}
  return false;
}
function closePrtBenefit() {
  var box = custE('prt-benefit-sheet');
  if (box) box.hidden = true;
}
function prtBenefitReg() {
  try { closePrtBenefit(); } catch (e0) {}
  try { openPartnerRegCam(); } catch (e1) { try { openPartnerReg(); } catch (e2) {} }
  return false;
}
function openPartnerReg(voice) {
  var box = custE('partner-reg-sheet');
  if (!box) return false;
  rkVoiceTarget = 'partner';
  try { rkCloseOtherSheets(''); } catch (e) {}
  prtBuildTons();
  prtKindBuild();
  rkRegsRender();
  rkManualSet('partner', false);
  rkPhotoRender('partner');
  rkOcrShow('partner', false);
  var prs = custE('pt-ocr-sum'); if (prs) { prs.hidden = true; prs.innerHTML = ''; }
  prtFillForm();
  try { htxRender(); } catch (e) {}
  box.hidden = false;
  try { box.querySelector('.rg-card').scrollTop = 0; } catch (e) {}
  custState('pt-state', '');
  if (window.__rkStat) { try { window.__rkStat('partnerreg_open', '등록'); } catch (e) {} }
  if (voice) say('사업자등록증과 차량등록증을 준비해 주세요. 카메라로 찍으시거나 갤러리에서 사진을 골라 주시면 사업자 정보를 자동으로 입력합니다.');
  return true;
}
function closePartnerReg() {
  var box = custE('partner-reg-sheet');
  if (box) box.hidden = true;
}
function openPartnerRegCam(ev) {
  if (ev && ev.preventDefault) ev.preventDefault();
  try { openPartnerReg(); } catch (e) {}
  /* v496 — 등록 시트를 열고 앱 안 라이브 카메라를 바로 켠 뒤, 음성으로 “사진 찍어”·“찰칵”·“스캔해”
     하면 셔터가 눌려 그 사진이 곧바로 등록증 OCR(사업자·자동차등록증 자동 분류)로 들어간다.
     카메라를 못 열면(미지원·기기 정책) 예전처럼 폰 카메라·갤러리 입력으로 넘어간다. */
  try { if (rkRegCamStart()) return false; } catch (e1) {}
  try { rkOcrPick('partner', 'cam'); } catch (e2) { try { rkPhotoPick('partner', 'cam'); } catch (e3) {} }
  return false;
}
function rkVisionCloseSheet() {
  var sh = document.getElementById('vision-sheet');
  if (!sh) return;
  sh.hidden = true;
  try { document.body.classList.remove('cam-open'); } catch (e0) {}
}
function closeInstallGuide() {
  var el = document.getElementById('install-sheet');
  if (el) el.hidden = true;
  try { document.body.classList.remove('install-open'); } catch (e1) {}
}
var rkCallVoiceRec = null;
function rkCallNormalize(t) {
  var s2 = String(t || '').replace(/\s+/g, ' ').trim();
  if (!s2) return '';
  /* v536 — '공일공에 1234 5678'처럼 한글 숫자와 아라비아 숫자가 섞여도 모두 숫자로 바꾼다.
     (예전에는 아라비아 숫자가 하나라도 있으면 한글 숫자를 건너뛰어 앞자리가 통째로 날아갔다.) */
  if (/[영공일이삼사오육칠팔구]/.test(s2)) {
    var kd = rkKorDigits(s2);
    var cnt = (kd.match(/[0-9]/g) || []).length;
    var asciiCnt = (s2.match(/[0-9]/g) || []).length;
    if (cnt >= 7 && cnt >= asciiCnt) s2 = kd;
  }
  return s2;
}
function rkCallResolve(text) {
  var t = rkCallNormalize(text);
  if (!t) return null;
  var digits = t.replace(/[^0-9]/g, '');
  if (digits.length >= 7) return {num: digits, name: ''};
  var nm = t.replace(/^(?:전화\s*)?(?:좀|바로)?\s*/,'')
              .replace(/(?:에게|한테|께|님|씨)?\s*(?:전화\s*걸어\s*줘|전화\s*걸어|전화해\s*줘|전화해|전화\s*걸기|전화걸기|전화|통화|콜|연결해\s*줘|연결|걸어\s*줘|걸어|해\s*줘|해|줘)\s*$/g, '')
              .trim();
  if (!nm || nm.length < 2) return null;
  var num = '';
  try { num = rkMyContactGet(nm); } catch (e1) { num = ''; }
  if (!num) {
    try {
      var hits = rkMyContactFind(nm);
      if (hits && hits.length === 1) num = hits[0].num;
      else if (hits && hits.length > 1) return {num: '', name: nm, many: hits};
    } catch (e2) {}
  }
  return {num: num, name: nm};
}
function rkCallGo() {
  var inp = document.getElementById('bc-inp');
  var v = inp ? String(inp.value || '').trim() : '';
  /* v533 — 번호칸이 비어 있으면 「번호를 입력해 주세요」 대신 폰 기본 다이얼(키패드)을 바로 연다 */
  if (!v) { try { rkCallDial(); } catch (e00) {} return; }
  var r = rkCallResolve(v);
  if (r && r.many) { try { rkMyContactPick(r.name, r.many, 'tel'); } catch (e2) {} return; }
  if (r && r.num) {
    try { closeBfGuide(); } catch (e3) {}
    try { rkTelOpenTo(r.num); } catch (e4) {}
    return;
  }
  if (rkVdLayerOpen()) { try { rkVdNoAnswer(v); return; } catch (eVd) {} }
  try { setToast(' ‘' + v + '’ 님 번호를 찾지 못했어요. 번호를 직접 입력하거나 폰 연락처(.vcf)를 불러와 주세요.'); } catch (e5) {}
}
function rkCallSetNum(tel, name) {
  var clean = String(tel || '').replace(/[^0-9+]/g, '');
  var inp = document.getElementById('bc-inp') || document.getElementById('bf-call-inp');
  if (inp && tel) inp.value = String(tel);
  if (!clean) { rkCallDial(); return false; }
  try { setToast(' ' + (name ? (name + ' · ') : '') + clean + ' 로 연결합니다.'); } catch (e0) {}
  try { if (typeof rkTelOpenTo === 'function') { rkTelOpenTo(clean); return true; } } catch (e1) {}
  try { window.location.href = 'tel:' + clean; } catch (e2) {}
  return true;
}
function rkContactsStore() { try { return rkMyContacts(); } catch (e) { return {}; } }
function rkContactsCount() {
  var o = rkContactsStore(), n = 0, k;
  for (k in o) {
    if (!Object.prototype.hasOwnProperty.call(o, k)) continue;
    if (k === '홍길동') continue;                 /* 기본 예시 */
    n++;
  }
  return n;
}
function rkContactsPaint() {
  try {
    var n = rkContactsCount();
    var txt = n ? ('저장된 연락처 ' + n + '명 · 추가/갱신') : '저장된 연락처 0명';
    var els = document.querySelectorAll('[data-rk-contacts-n]');
    for (var i = 0; i < els.length; i++) els[i].textContent = txt;
  } catch (e) {}
}
function rkContactsSync() {
  try { rkContactsPaint(); } catch (e0) {}
  try {
    if (typeof bfGuideKey === 'undefined' || bfGuideKey !== 'call') return;
    var n = rkContactsCount();
    var st = document.getElementById('bfg-steps');
    if (!st) return;
    var li = st.children[3];
    var sub = li ? li.querySelector('.bs-sub') : null;
    if (sub) sub.textContent = '저장된 연락처 ' + n + '명 · 누르면 상세 설명';
  } catch (e) {}
}
var rkContactsTick = null;
function rkContactsSyncStart() {
  try { rkContactsSync(); } catch (e0) {}
  if (rkContactsTick) return;
  rkContactsTick = setInterval(function () {
    try {
      var box = document.getElementById('bf-guide-sheet');
      if (!box || box.hidden) { clearInterval(rkContactsTick); rkContactsTick = null; return; }
      rkContactsSync();
    } catch (e) {}
  }, 1200);
}
function rkContactsSyncStop() {
  if (!rkContactsTick) return;
  try { clearInterval(rkContactsTick); } catch (e) {}
  rkContactsTick = null;
}
try { window.addEventListener('storage', function (ev) { if (ev && ev.key === RK_MY_CONTACTS_KEY) rkContactsSync(); }); } catch (eSt) {}
function rkContactsImport(ev) {
  if (ev && ev.preventDefault) ev.preventDefault();
  var nav = navigator;
  if (!nav || !nav.contacts || typeof nav.contacts.select !== 'function') {
    try { setToast('이 브라우저는 폰 연락처 선택 창을 지원하지 않아요. 아래 안내에서 .vcf 파일이나 직접 추가로도 등록할 수 있어요.'); } catch (e0) {}
    try { rkAccOpen('unsupported'); } catch (eAcc0) {}
    return false;
  }
  try {
    if (typeof rkCallVoiceRec !== 'undefined' && rkCallVoiceRec) {
      try { rkCallVoiceRec.onresult = rkCallVoiceRec.onend = rkCallVoiceRec.onerror = null; } catch (eA0) {}
      try { rkCallVoiceRec.abort(); } catch (eA1) {}
      rkCallVoiceRec = null;
    }
  } catch (eA) {}
  try {
    nav.contacts.select(['name', 'tel'], { multiple: true }).then(function (list) {
      var add = 0, upd = 0, sign = 0;
      (list || []).forEach(function (p) {
        var nm = p && p.name && p.name[0] ? String(p.name[0]).trim() : '';
        var tel = p && p.tel && p.tel[0] ? String(p.tel[0]).trim() : '';
        if (!nm || !tel) { sign++; return; }
        var had = '';
        try { had = rkMyContactGet(nm); } catch (eH) {}
        if (rkMyContactSave(nm, tel)) { if (had) upd++; else add++; } else sign++;
      });
      rkContactsPaint();
      var n = rkContactsCount();
      var msg = (add || upd)
        ? (' 폰 연락처 ' + (add + upd) + '명을 이 폰에만 저장했어요(총 ' + n + '명). 이제 “홍길동 전화해줘”처럼 이름으로 바로 걸 수 있어요.')
        : '고른 연락처에서 이름·번호를 읽지 못했어요. 다시 한 번 골라 주세요.';
      try { setToast(msg); } catch (e1) {}
      /* v549 — 하나도 저장되지 않았을 때만 액세스 안내 시트로 이어진다(정상 저장이면 방해 없음) */
      if (!(add || upd)) { try { rkAccOpen('empty'); } catch (eAcc1) {} }
      try {
        if (rkVdLayerOpen()) {
          var st = rkVdE('rkvd-state');
          if (st) st.textContent = add || upd ? ('저장된 연락처 ' + n + '명 · 이제 이름으로 바로 걸 수 있어요') : '';
          var g = rkVdE('rkvd-guide');
          if (g && (add || upd)) g.textContent = '이제 “홍길동”처럼 이름만 말해 보세요';
          if (add || upd) { try { rkVdExNote('연락처 ' + n + '명을 저장했어요 · 이제 이름만 말해 보세요', 4800); } catch (eNt) {} }
        }
      } catch (e2) {}
    }).catch(function (er) {
      var nm = String((er && er.name) || '');
      var aborted = /Abort|Cancel/i.test(nm);
      try {
        setToast(aborted ? '주소록 선택을 닫았습니다. .vcf 파일이나 직접 추가로도 연락처를 넣을 수 있어요.'
          : '연락처를 가져오지 못했어요. 아래 안내에서 다른 방법을 확인해 주세요.');
      } catch (e3) {}
      try { rkAccOpen(/NotAllowed|Security|Denied|Permission/i.test(nm) ? 'blocked' : (aborted ? 'cancel' : 'empty')); } catch (eAcc2) {}
    });
    return true;
  } catch (e4) {}
  return false;
}
try { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', rkContactsPaint); else rkContactsPaint(); } catch (eCP) {}
var RKVD_EXAMPLES = [
  '예) "상황실" 이라고 말씀해 보세요',
  '예) "010-1234-5678" 번호를 말하거나 터치 입력',
  '예) "홍길동" (연락처 등록 후 이름으로 통화)',
  '예) "대표번호" 로 바로 연결'
];
var rkVdExSt = { timer: null, blink: null, note: null, idx: 0, ci: 0, phase: 'rest', caretOn: true, reduced: false };
try { rkVdExSt.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (eRm) {}
function rkVdExCanRun() {
  try {
    var L = rkVdE('rk-voicedial');
    if (!L || L.hidden) return false;
    var t = rkVdE('rkvd-text');
    if (!t || t.hidden) return false;
    if (String(t.value || '').length) return false;
    if (document.activeElement === t) return false;
    if (document.hidden) return false;
    if (String(t.className || '').indexOf('fail') >= 0) return false;
    return true;
  } catch (e) { return false; }
}
function rkVdExFit(full) {
  try {
    var ex = rkVdE('rkvd-ex'), el = rkVdE('rkvd-ex-type');
    if (!ex || !el || ex.hidden) return;
    var avail = ex.clientWidth - 28;
    if (!avail || avail < 60) return;
    var size = 15;
    ex.style.fontSize = size + 'px';
    el.textContent = String(full || '');
    while (el.scrollWidth > avail + 1 && size > 11.5) { size -= 0.5; ex.style.fontSize = size + 'px'; }
    el.textContent = '';
  } catch (e) {}
}
function rkVdExStart() {
  var ex = rkVdE('rkvd-ex');
  if (!ex) return;
  if (!rkVdExCanRun()) { rkVdExStop(); return; }
  if (rkVdExSt.timer) return;                       /* 이미 돌고 있으면 그대로 */
  ex.hidden = false;
  ex.classList.remove('note');
  if (rkVdExSt.note) { clearTimeout(rkVdExSt.note); rkVdExSt.note = null; }
  var car = rkVdE('rkvd-ex-caret');
  if (car) car.hidden = false;
  var el = rkVdE('rkvd-ex-type');
  if (el) el.textContent = '';
  rkVdExSt.phase = 'rest'; rkVdExSt.ci = 0; rkVdExSt.caretOn = true;
  rkVdExSt.idx = rkVdExSt.idx % RKVD_EXAMPLES.length;
  rkVdExFit(RKVD_EXAMPLES[rkVdExSt.idx]);
  rkVdExSt.timer = setTimeout(rkVdExTick, 420);
  if (!rkVdExSt.blink) {
    rkVdExSt.blink = setInterval(function () {      /* 다 쓴 뒤·쉬는 동안에만 깜박인다 */
      try {
        if (rkVdExSt.phase !== 'hold' && rkVdExSt.phase !== 'gap') return;
        var c = rkVdE('rkvd-ex-caret'); if (!c) return;
        rkVdExSt.caretOn = !rkVdExSt.caretOn; c.hidden = !rkVdExSt.caretOn;
      } catch (eB) {}
    }, 520);
  }
}
function rkVdExStop() {
  if (rkVdExSt.timer) { clearTimeout(rkVdExSt.timer); rkVdExSt.timer = null; }
  if (rkVdExSt.note) { clearTimeout(rkVdExSt.note); rkVdExSt.note = null; }
  if (rkVdExSt.blink) { clearInterval(rkVdExSt.blink); rkVdExSt.blink = null; }
  var ex = rkVdE('rkvd-ex');
  if (ex) { ex.hidden = true; ex.classList.remove('note'); ex.style.fontSize = ''; }
  var car = rkVdE('rkvd-ex-caret'); if (car) car.hidden = false;
  rkVdExSt.phase = 'rest'; rkVdExSt.ci = 0; rkVdExSt.caretOn = true;
}
function rkVdExTick() {
  rkVdExSt.timer = null;
  var ex = rkVdE('rkvd-ex'), el = rkVdE('rkvd-ex-type'), car = rkVdE('rkvd-ex-caret');
  if (!ex || !el) return;
  if (!rkVdExCanRun()) { rkVdExStop(); return; }
  var full = RKVD_EXAMPLES[rkVdExSt.idx % RKVD_EXAMPLES.length];
  var ph = rkVdExSt.phase, d = 80;
  if (rkVdExSt.reduced) {                           /* 움직임 최소화: 깜박임 없이 문구만 조용히 교체 */
    if (car) car.hidden = true;
    el.textContent = full;
    rkVdExSt.idx = (rkVdExSt.idx + 1) % RKVD_EXAMPLES.length;
    rkVdExSt.timer = setTimeout(function () {
      if (!rkVdExCanRun()) { rkVdExStop(); return; }
      var e2 = rkVdE('rkvd-ex-type'); if (e2) e2.textContent = '';
      rkVdExFit(RKVD_EXAMPLES[rkVdExSt.idx]);
      rkVdExSt.timer = setTimeout(rkVdExTick, 260);
    }, 4200);
    return;
  }
  if (ph === 'rest') {
    rkVdExSt.phase = 'typing'; rkVdExSt.ci = 0;
    if (car) car.hidden = false;
    d = 480;
  } else if (ph === 'typing') {
    rkVdExSt.ci += 1;
    el.textContent = full.slice(0, rkVdExSt.ci);
    if (car) car.hidden = false;
    if (rkVdExSt.ci >= full.length) { rkVdExSt.phase = 'hold'; d = 1500 + Math.random() * 350; }
    else { d = 68 + Math.random() * 58; }        /* 사람 타자 속도로 한 글자씩 */
  } else if (ph === 'hold') {
    rkVdExSt.phase = 'erasing'; d = 140;
  } else if (ph === 'erasing') {
    rkVdExSt.ci -= 1;
    el.textContent = rkVdExSt.ci > 0 ? full.slice(0, rkVdExSt.ci) : '';
    if (car) car.hidden = false;
    if (rkVdExSt.ci <= 0) { rkVdExSt.phase = 'gap'; d = 330; }
    else { d = 26 + Math.random() * 20; }        /* 지우는 건 더 빠르게 */
  } else {                                        /* gap — 다음 예시로 */
    rkVdExSt.idx = (rkVdExSt.idx + 1) % RKVD_EXAMPLES.length;
    rkVdExSt.phase = 'rest';
    el.textContent = '';
    rkVdExFit(RKVD_EXAMPLES[rkVdExSt.idx]);
    d = 380;
  }
  rkVdExSt.timer = setTimeout(rkVdExTick, d);
}
function rkVdExNote(msg, ms) {
  rkVdExStop();
  var ex = rkVdE('rkvd-ex'), el = rkVdE('rkvd-ex-type'), car = rkVdE('rkvd-ex-caret');
  if (!ex || !el || !msg) return;
  ex.hidden = false; ex.classList.add('note'); ex.style.fontSize = '';
  el.textContent = String(msg);
  if (car) car.hidden = true;
  rkVdExSt.note = setTimeout(function () {
    rkVdExSt.note = null;
    var e2 = rkVdE('rkvd-ex'); if (e2) { e2.classList.remove('note'); }
    var el2 = rkVdE('rkvd-ex-type'); if (el2) el2.textContent = '';
    var c2 = rkVdE('rkvd-ex-caret'); if (c2) c2.hidden = false;
    rkVdExStart();
  }, ms || 4600);
}
function rkVdBoxMsg(msg, fail) {
  rkVdExStop();
  var t = rkVdE('rkvd-text'), m = rkVdE('rkvd-msg');
  if (t) { t.hidden = true; if ('value' in t) t.value = ''; }
  if (m) { m.hidden = false; m.className = 'rkvd-text' + (fail ? ' fail' : ''); m.textContent = String(msg || ''); }
}
function rkVdBoxReset() {
  var t = rkVdE('rkvd-text'), m = rkVdE('rkvd-msg');
  if (m) { m.hidden = true; m.className = 'rkvd-text'; m.textContent = ''; }
  if (t) {
    t.hidden = false; t.className = 'rkvd-text';
    if ('value' in t) t.value = ''; else t.innerHTML = '<span class="rkvd-ph">예) “상황실” · “홍길동” · “010-1234-5678”</span>';
  }
  try { var gb = document.getElementById('rkvd-go'); if (gb) gb.hidden = true; } catch (eG) {}
  rkVdExStart();
}
(function () {
  var t = document.getElementById('rkvd-text');
  if (!t) return;
  t.addEventListener('focus', function () { try { rkVdExStop(); } catch (e) {} });
  t.addEventListener('blur', function () {
    setTimeout(function () {
      try { if (!String(t.value || '').trim()) rkVdExStart(); } catch (e) {}
    }, 130);
  });
  document.addEventListener('visibilitychange', function () {
    try { if (document.hidden) rkVdExStop(); else if (rkVdLayerOpen()) rkVdExStart(); } catch (e) {}
  });
  window.addEventListener('resize', function () {
    try { if (!rkVdExSt.timer || !rkVdExCanRun()) return; rkVdExFit(RKVD_EXAMPLES[rkVdExSt.idx % RKVD_EXAMPLES.length]); } catch (e) {}
  });
})();
var RKVD_ACC_LEAD = {
  zero: '폰 연락처는 브라우저가 마음대로 읽을 수 없어 <b>저장된 연락처 0명</b>으로 보입니다. 아래 방법 중 하나로 한 번만 가져오시면 됩니다.',
  manual: '폰 연락처는 브라우저가 마음대로 읽을 수 없어 자동으로 전부 가져오지는 못합니다. 아래 방법 중 하나로 한 번만 가져오시면 됩니다.',
  unsupported: '이 브라우저에서는 폰 연락처 선택 창을 열 수 없습니다. 아래 <b>.vcf 파일</b>이나 <b>직접 추가</b>로도 바로 이름 전화를 쓸 수 있습니다.',
  blocked: '연락처 접근이 막혀 있는 것 같습니다. 맨 아래 <b>확인 경로</b>에서 권한을 허용하시거나, 파일·직접 추가로도 등록할 수 있습니다.',
  cancel: '선택 창을 그냥 닫으셨어요. 괜찮습니다 — 아래 다른 방법으로도 연락처를 넣을 수 있습니다.',
  empty: '고른 연락처에서 이름·번호를 읽지 못했습니다. <b>[전체 선택] → [완료]</b>로 다시 시도하시거나 아래 방법을 써 주세요.'
};
function rkAccOpen(reason) {
  var sh = document.getElementById('rkacc-sheet');
  if (!sh) return false;
  var lead = document.getElementById('rkacc-lead');
  if (lead) lead.innerHTML = RKVD_ACC_LEAD[reason] || RKVD_ACC_LEAD.manual;
  var stt = document.getElementById('rkacc-state'); if (stt) stt.textContent = '';
  sh.hidden = false;
  /* 안내를 읽는 동안 마이크가 뒤에서 말을 받아 전화를 걸어 버리지 않게 인식을 내린다 */
  try {
    if (rkCallVoiceRec) {
      try { rkCallVoiceRec.onresult = rkCallVoiceRec.onend = rkCallVoiceRec.onerror = null; } catch (e0) {}
      try { rkCallVoiceRec.abort(); } catch (e1) {}
      rkCallVoiceRec = null;
    }
    var btn = document.getElementById('bc-voice');
    if (btn) { btn.classList.remove('on'); btn.textContent = '음성으로걸기'; }
    var L = document.getElementById('rk-voicedial');
    if (L) L.classList.remove('live');
  } catch (e2) {}
  return true;
}
function rkAccClose() {
  var sh = document.getElementById('rkacc-sheet');
  if (sh) sh.hidden = true;
  return false;
}
function rkAccPick() {
  rkAccClose();
  try { return rkContactsImport(); } catch (e) { return false; }
}
function rkAccSave() {
  var nm = document.getElementById('rkacc-name'), tl = document.getElementById('rkacc-tel');
  var stt = document.getElementById('rkacc-state');
  var name = nm ? String(nm.value || '').trim() : '';
  var tel = tl ? String(tl.value || '').trim() : '';
  if (name.replace(/\s+/g, '').length < 2) {
    if (stt) stt.textContent = '이름을 두 글자 이상 적어 주세요. (예: 홍길동)';
    try { if (nm) nm.focus(); } catch (eF0) {}
    return false;
  }
  if (tel.replace(/\D/g, '').length < 4) {
    if (stt) stt.textContent = '전화번호를 확인해 주세요. (예: 010-1234-5678)';
    try { if (tl) tl.focus(); } catch (eF1) {}
    return false;
  }
  var ok = false;
  try { ok = rkMyContactSave(name, tel); } catch (eS) { ok = false; }
  if (!ok) {
    if (stt) stt.textContent = '저장하지 못했어요. 이름과 번호를 다시 확인해 주세요.';
    return false;
  }
  if (nm) nm.value = '';
  if (tl) tl.value = '';
  try { rkContactsPaint(); } catch (eP) {}
  if (stt) stt.textContent = '‘' + name + '’ 님을 저장했어요. 이제 “' + name + ' 전화”라고 말해 보세요.';
  try { setToast(' ‘' + name + '’ 님 번호를 이 폰에만 저장했어요. 이제 이름으로 바로 걸 수 있어요.'); } catch (eT) {}
  return true;
}
try { window.rkAccOpen = rkAccOpen; window.rkAccClose = rkAccClose; window.rkAccPick = rkAccPick; window.rkAccSave = rkAccSave; } catch (eAccW) {}
function rkCallContactsFallback() {
  var ua = '';
  try { ua = String(navigator.userAgent || ''); } catch (eU) {}
  if (/Android/i.test(ua)) {
    /* 안드로이드 — 주소록(연락처) 화면을 intent 로 열어 본다. 앱이 없거나 막히면 아래 타이머가 다이얼러로 넘긴다 */
    try {
      window.location.href = 'intent:#Intent;action=android.intent.action.VIEW;type=vnd.android.cursor.dir/contact;end';
      setTimeout(function () {
        try { if (!document.hidden) rkCallDial(); } catch (e1) {}
      }, 1200);
      return true;
    } catch (e0) {}
  }
  /* PC·미지원 → 폰 다이얼 키패드 */
  rkCallDial();
  return true;
}
function rkCallContacts(ev) {
  if (ev && ev.preventDefault) ev.preventDefault();
  var nav = navigator;
  try {
    if (nav && nav.contacts && typeof nav.contacts.select === 'function') {
      /* 주소록 선택창 — 취소하면 reject 되므로 잡아서 조용히 넘긴다(다이얼로 넘기지 않는다) */
      nav.contacts.select(['name', 'tel'], { multiple: false }).then(function (res) {
        var p = res && res[0] ? res[0] : null;
        var tel = p && p.tel && p.tel[0] ? p.tel[0] : '';
        var nm = p && p.name && p.name[0] ? p.name[0] : '';
        if (!tel) { try { setToast('연락처에서 번호를 고르지 않았어요. [ 말로 찾기]나 번호 입력을 써 주세요.'); } catch (e0) {} return; }
        rkCallSetNum(tel, nm);
      }).catch(function () {
        try { setToast('주소록 선택을 닫았습니다. 번호를 직접 입력하거나 [ 말로 찾기]를 눌러 주세요.'); } catch (e1) {}
      });
      return true;
    }
  } catch (e2) {}
  return rkCallContactsFallback();
}
function rkCallHangup() {
  try {
    if (rkCallVoiceRec) {
      rkCallVoiceRec.onresult = rkCallVoiceRec.onend = rkCallVoiceRec.onerror = null;
      rkCallVoiceRec.stop();
    }
  } catch (e0) {}
  rkCallVoiceRec = null;
  var btn = document.getElementById('bc-voice');
  if (btn) { try { btn.classList.remove('on'); btn.textContent = '음성으로걸기'; } catch (e1) {} }
  var inp = document.getElementById('bc-inp');
  if (inp) { try { inp.value = ''; inp.blur(); } catch (e2) {} }
  try { setToast(' 음성 인식·다이얼 대기를 멈추고 입력칸을 비렸습니다. (통화 중인 전화는 폰 통화 화면에서 끊어 주세요.)'); } catch (e3) {}
  return true;
}
function rkCallTelHref() {
  var inp = document.getElementById('bc-inp');
  var v = inp ? String(inp.value || '') : '';
  var digits = v.replace(/[^0-9+]/g, '');
  return 'tel:' + digits;
}
function rkCallDial() {
  var href = 'tel:';
  try { href = rkCallTelHref(); } catch (e0) {}
  try { setToast(href !== 'tel:' ? (' ' + href.replace('tel:', '') + ' 로 전화 앱을 엽니다.') : ' 폰 기본 전화 앱(다이얼 키패드)을 엽니다.'); } catch (e1) {}
  try { window.location.href = href; } catch (e2) {}
  return true;
}
var rkVdTries = 0;
function rkVdE(id) { return document.getElementById(id); }
function rkVdLayerOpen() { var L = rkVdE('rk-voicedial'); return !!(L && !L.hidden); }
function rkVoiceDialOpen(startListen) {
  var L = rkVdE('rk-voicedial');
  if (!L) return;
  rkVdTries = 0;
  try { rkVdRestarts = 0; rkVdDone = 0; rkVdInterimLast = ''; } catch (eRst) {}
  L.hidden = false;
  L.classList.add('live');
  var t = rkVdE('rkvd-text');
  if (t) { t.className = 'rkvd-text'; if ('value' in t) t.value = ''; else t.innerHTML = '<span class="rkvd-ph">예) “상황실” · “홍길동” · “010-1234-5678”</span>'; }
  try { rkVdBoxReset(); } catch (eBx0) {}
  try { var gb0 = document.getElementById('rkvd-go'); if (gb0) gb0.hidden = true; } catch (eG0) {}
  var st = rkVdE('rkvd-state'); if (st) st.textContent = '';
  var acts = rkVdE('rkvd-acts'); if (acts) acts.hidden = true;
  var stp0 = rkVdE('rkvd-steps'); if (stp0) stp0.hidden = true;
  var ex0 = rkVdE('rkvd-extra'); if (ex0) ex0.hidden = true;
  var g = rkVdE('rkvd-guide'); if (g) g.textContent = '듣고 있어요 · 번호 또는 상황실·대표번호를 말씀해 주세요';
  try { document.body.classList.add('rkvd-open'); } catch (e) {}
  /* v548 — 번호 없이 열린 창은 '듣고 있어요'라고만 쓰고 실제로는 안 듣던 문제 수정:
     창이 열리면 곧바로 마이크 인식을 시작한다(말한 숫자가 칸에 실시간으로 찍힌다). */
  if (startListen !== false) {
    setTimeout(function () {
      try {
        var LL = rkVdE('rk-voicedial');
        if (LL && !LL.hidden && !rkCallVoiceRec) rkVdListen();
      } catch (eSL) {}
    }, 320);
  }
}
function rkVoiceDialClose() {
  var L = rkVdE('rk-voicedial');
  if (L) L.hidden = true;
  try { window._rkQuickFired = 0; } catch (eQf0) {}   /* v552 — 창을 닫으면 다음 "전화"에도 다시 열린다 */
  try { rkVdExStop(); } catch (eE) {}
  try { rkAccClose(); } catch (eA) {}
  try { document.body.classList.remove('rkvd-open'); } catch (e) {}
  if (rkCallVoiceRec) {
    try { rkCallVoiceRec.onresult = rkCallVoiceRec.onend = rkCallVoiceRec.onerror = null; rkCallVoiceRec.stop(); } catch (e0) {}
    rkCallVoiceRec = null;
  }
  var btn = document.getElementById('bc-voice');
  if (btn) { btn.classList.remove('on'); btn.textContent = '음성으로걸기'; }
}
function rkVdSay(txt, interim) {
  var t = rkVdE('rkvd-text');
  if (!t || !txt) return;
  try { rkVdExStop(); } catch (eS0) {}
  var m = rkVdE('rkvd-msg');
  if (m) { m.hidden = true; m.className = 'rkvd-text'; m.textContent = ''; }
  t.hidden = false;
  t.className = 'rkvd-text on';
  if ('value' in t) { t.value = txt; try { rkVdTyped(t); } catch (eT) {} } else { t.textContent = txt; }
  var L = rkVdE('rk-voicedial');
  if (L) L.classList.toggle('live', !!interim);
}
function rkVdTyped(el) {
  try {
    var v = String((el && el.value) || '').trim();
    var b = document.getElementById('rkvd-go');
    if (b) b.hidden = !v;
    var t = document.getElementById('rkvd-text');
    if (t) t.classList.toggle('on', !!v);
    /* v549 — 값을 지워 다시 비우면 예시가 이어서 돌고, 값이 있으면 즉시 멈춘다 */
    if (v) { try { rkVdExStop(); } catch (eX0) {} }
    else { try { rkVdExStart(); } catch (eX1) {} }
  } catch (e) {}
  return true;
}
function rkVdKeydown(ev) {
  try {
    if (ev && (ev.key === 'Enter' || ev.keyCode === 13 || ev.which === 13)) {
      if (ev.preventDefault) ev.preventDefault();
      if (ev.stopPropagation) ev.stopPropagation();
      return rkVdSubmit();
    }
  } catch (e) {}
  return true;
}
function rkVdSubmit() {
  try {
    var el = document.getElementById('rkvd-text');
    var v = String((el && el.value) || '').trim();
    if (!v) { try { setToast('번호나 이름을 입력해 주세요.'); } catch (e0) {} return false; }
    try { if (el && el.blur) el.blur(); } catch (e1) {}
    try { rkVdDone = 1; } catch (eDn3) {}
    var st = rkVdE('rkvd-state'); if (st) st.textContent = '알아들었어요 · 연결합니다';
    var L = rkVdE('rk-voicedial'); if (L) L.classList.remove('live');
    rkVdAfterSay(v);
  } catch (e) {}
  return false;
}
try { window.rkVdTyped = rkVdTyped; window.rkVdKeydown = rkVdKeydown; window.rkVdSubmit = rkVdSubmit; } catch (eW2) {}
function rkVdNameGuide(name) {
  try { rkVdDone = 1; rkVdInterimLast = ''; } catch (eDn2) {}
  try { rkVdBoxMsg('‘' + String(name || '') + '’ 님 번호를 아직 몰라요. 이름으로 걸려면 연락처를 1번 등록해야 합니다.', true); } catch (eMsg) {}
  var st = rkVdE('rkvd-state'); if (st) st.textContent = '지금은 번호로 통화만 가능합니다 · 예) 010-1234-5678';
  var stp = rkVdE('rkvd-steps'); if (stp) stp.hidden = false;
  var ex = rkVdE('rkvd-extra'); if (ex) ex.hidden = false;
  var acts = rkVdE('rkvd-acts'); if (acts) acts.hidden = false;   /* 하단 3버튼 순서 유지 */
  var g = rkVdE('rkvd-guide'); if (g) g.textContent = '이름으로 걸려면 연락처를 1번만 등록해 주세요';
  var L = rkVdE('rk-voicedial'); if (L) L.classList.remove('live');
  try { rkAnnounce(RK_NAME_FAIL_SAY); } catch (e) {}
}
function rkVdNoAnswer(said) {
  var s = String(said || '');
  if (!/[0-9０-９]/.test(s) && s.replace(/\s+/g, '').length >= 2) { rkVdNameGuide(s); return; }
  rkVdFail('“' + s + '” 번호를 찾지 못했어요. “010-1234-5678”처럼 번호를 다시 말씀해 주시거나 아래 버튼으로 바로 걸 수 있어요.');
}
function rkVdFail(msg, speakMsg) {
  try { rkVdDone = 1; rkVdInterimLast = ''; } catch (eDn) {}
  try { rkVdBoxMsg(msg, true); } catch (eMsg2) {}
  var st = rkVdE('rkvd-state');
  if (st) st.textContent = '아래 버튼으로 바로 이어서 걸 수 있어요.';
  var acts = rkVdE('rkvd-acts'); if (acts) acts.hidden = false;
  var g = rkVdE('rkvd-guide'); if (g) g.textContent = '다시 말씀하시거나 아래에서 골라 주세요';
  var L = rkVdE('rk-voicedial'); if (L) L.classList.remove('live');
  try { say(speakMsg || msg.replace(/[“”"']/g, '')); } catch (e) {}
}
function rkVdRetry() {
  var acts = rkVdE('rkvd-acts'); if (acts) acts.hidden = true;
  var stp1 = rkVdE('rkvd-steps'); if (stp1) stp1.hidden = true;
  var ex1 = rkVdE('rkvd-extra'); if (ex1) ex1.hidden = true;
  var t = rkVdE('rkvd-text');
  if (t) { t.className = 'rkvd-text'; if ('value' in t) t.value = ''; else t.innerHTML = '<span class="rkvd-ph">예) “상황실” · “홍길동” · “010-1234-5678”</span>'; }
  try { rkVdBoxReset(); } catch (eBx1) {}
  try { var gb1 = document.getElementById('rkvd-go'); if (gb1) gb1.hidden = true; } catch (eG1) {}
  var st = rkVdE('rkvd-state'); if (st) st.textContent = '';
  var g = rkVdE('rkvd-guide'); if (g) g.textContent = '듣고 있어요 · 번호 또는 상황실·대표번호를 말씀해 주세요';
  rkVdTries = 0;
  try { rkVdRestarts = 0; rkVdDone = 0; rkVdInterimLast = ''; } catch (eRst2) {}
  rkVdListen();
}
function rkVdKeypad() { rkVoiceDialClose(); try { rkCallDial(); } catch (e) {} }
function rkVdDesk() { rkVoiceDialClose(); try { location.href = 'tel:01049491079'; } catch (e) {} }
function rkVdCallHit(name) {
  try { rkVoiceDialClose(); } catch (e0) {}
  try { setToast(' ' + (name || '전화') + ' 로 바로 연결합니다.'); } catch (e1) {}
  return true;
}
window.rkVdCallHit = rkVdCallHit;
var RKVD_START_GAP = 350;
var rkVdRestarts = 0;
var rkVdDone = 0;
var rkVdInterimLast = '';
function rkVdListen() {
  var C = window.SpeechRecognition || window.webkitSpeechRecognition;
  var btn = document.getElementById('bc-voice');
  if (!C) { rkVdFail('이 브라우저는 음성 인식을 지원하지 않아요. 키패드로 직접 걸어 주세요.'); return; }
  var prev = rkCallVoiceRec;
  /* ══ v552 — 앞 인식·실시간 세션·채팅 인식을 모두 내리고 최소 350ms 뒤에 새로 듣는다 ══
     마이크가 아직 붙어 있으면 새 start() 가 aborted/no-speech 로 끊겨 "듣고 있어요"만 떠 있게 된다. */
  rkCallVoiceRec = null;
  if (prev) {
    try { prev.onresult = prev.onend = prev.onerror = prev.onstart = null; } catch (e0) {}
    try { prev.abort(); } catch (e1) { try { prev.stop(); } catch (e2) {} }
  }
  try { if (typeof rkRtActive !== 'undefined' && rkRtActive && typeof rkRtStop === 'function') rkRtStop(true); } catch (eRt) {}
  try { if (typeof stopListening === 'function') stopListening(); } catch (eSl) {}
  try { if (typeof rkHfOffNow === 'function') rkHfOffNow(); } catch (eHf) {}
  rkVdDone = 0;
  rkVdInterimLast = '';
  if (btn) { btn.classList.remove('on'); btn.textContent = '음성으로걸기'; }
  var g0 = rkVdE('rkvd-guide');
  if (g0) g0.textContent = '마이크를 준비하고 있어요…';
  var wait = prev ? (RKVD_START_GAP + 60) : RKVD_START_GAP;
  setTimeout(function () { rkVdListenNow(C, btn); }, wait);
}
function rkVdListenNow(C, btn) {
  if (rkCallVoiceRec) return;                      /* 그 사이 이미 새로 듣고 있으면 그대로 둔다 */
  var L0 = rkVdE('rk-voicedial');
  if (!L0 || L0.hidden) return;                    /* 창을 닫았으면 듣지 않는다 */
  var acc0 = document.getElementById('rkacc-sheet');
  if (acc0 && !acc0.hidden) return;                /* 연락처 안내 창이 떠 있을 때는 듣지 않는다 */
  var rec = new C();
  rkCallVoiceRec = rec;
  rec.lang = 'ko-KR'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
  if (btn) { btn.classList.add('on'); btn.textContent = '듣는 중…'; }
  try { var L = rkVdE('rk-voicedial'); if (L) L.classList.add('live'); } catch (e1) {}
  /* v552 — 실제로 마이크가 열린 순간에만 '듣고 있어요'로 바꾼다 */
  rec.onstart = function () {
    var g = rkVdE('rkvd-guide');
    if (g) g.textContent = '듣고 있어요 · 번호 또는 상황실·대표번호를 말씀해 주세요';
  };
  rec.onresult = function (ev) {
    var fin = '', inter = '';
    try {
      for (var i = ev.resultIndex; i < ev.results.length; i++) {
        var r = ev.results[i];
        if (!r || !r[0]) continue;
        if (r.isFinal) fin += r[0].transcript; else inter += r[0].transcript;
      }
    } catch (e2) {}
    if (!fin) { if (inter) { rkVdInterimLast = inter; rkVdSay(inter, true); } return; }   /* 말하는 즉시 칸에 찍는다 */
    rkVdDone = 1;                        /* v552 — 결과를 받았으니 onend 에서 다시 듣지 않는다 */
    rkVdInterimLast = '';
    rkCallVoiceRec = null;
    if (btn) { btn.classList.remove('on'); btn.textContent = '음성으로걸기'; }
    var said = String(fin || '').trim();
    rkVdSay(said, false);
    var st = rkVdE('rkvd-state'); if (st) st.textContent = '알아들었어요 · 연결합니다';
    var L2 = rkVdE('rk-voicedial'); if (L2) L2.classList.remove('live');
    setTimeout(function () {
      var inp = document.getElementById('bc-inp');
      if (inp) inp.value = said;
      rkVdAfterSay(said);
    }, 520);
  };
  rec.onerror = function (ev) {
    rkCallVoiceRec = null;
    if (btn) { btn.classList.remove('on'); btn.textContent = '음성으로걸기'; }
    var code = String((ev && ev.error) || '');
    if (code === 'not-allowed' || code === 'service-not-allowed') {
      rkVdFail('마이크 사용이 막혀 있어요. 폰 설정에서 마이크를 허용하시거나 아래 키패드로 걸어 주세요.', '마이크 사용이 막혀 있어요. 키패드로 걸어 주세요.');
      return;
    }
    /* v536 — 무응답·중단(no-speech·aborted·audio-capture)은 조용히 한 번 더. 앞 인식이
       완전히 내려간 뒤(200ms) 새로 듣기 때문에 "잘 못 들었어요"가 바로 띄지 않는다. */
    if (/no-speech|aborted|audio-capture|network/.test(code) && rkVdTries < 2) {
      rkVdTries++;
      setTimeout(function () { if (!rkCallVoiceRec) rkVdListen(); }, 120);
      return;
    }
    rkVdTries++;
    if (rkVdTries <= 1 && code !== 'aborted') { rkVdListen(); return; }     /* 한 번은 조용히 다시 듣는다 */
    rkVdFail('잘 못 들었어요. “010-1234-5678”처럼 번호를 다시 말씀해 주시거나 아래 버튼으로 바로 걸 수 있어요.'
      + (rkContactsCount() ? '' : ' 이름으로 걱정하실 때는 [내 폰 연락처 불러오기]를 한 번만 눌러 주세요.'));
  };
  rec.onend = function () {
    if (rkCallVoiceRec === rec) rkCallVoiceRec = null;
    if (btn) { btn.classList.remove('on'); btn.textContent = '음성으로걸기'; }
    var L = rkVdE('rk-voicedial');
    if (!L || L.hidden) return;                      /* 창을 닫았으면 그만 */
    if (rkVdDone) return;                            /* 이미 알아들었거나 안내로 넘어갔다 */
    /* v552 — 결과 없이 끝났는데 화면은 '듣고 있어요'인 채 마이크가 죽어 있던 문제:
       확정 전에 끝났어도 중간 인식 글자가 있으면 그 글자를 칸에 남기고, 없으면 스스로 다시 듣는다. */
    var t = rkVdE('rkvd-text');
    var cur = '';
    try { cur = (t && 'value' in t) ? String(t.value || '').trim() : ''; } catch (eC0) { cur = ''; }
    if (!cur) cur = String(rkVdInterimLast || '').trim();
    if (cur) {
      try { if (t && 'value' in t && String(t.value || '').trim() !== cur) { t.value = cur; t.classList.add('on'); } } catch (eC1) {}
      try { rkVdTyped(t); } catch (eC2) {}
      var st1 = rkVdE('rkvd-state'); if (st1) st1.textContent = '들은 대로 적었습니다 · [이 번호로 전화 걸기]를 눌러 주세요';
      var g1 = rkVdE('rkvd-guide'); if (g1) g1.textContent = '번호를 더 말씀하시면 다시 들을 수 있어요';
      rkVdDone = 1;
      return;
    }
    var acc1 = document.getElementById('rkacc-sheet');
    if (acc1 && !acc1.hidden) return;                /* 연락처 안내 창이 떠 있으면 멈춰 둔다 */
    if (rkVdRestarts >= 6) {
      rkVdFail('잘 못 들었어요. “010-1234-5678”처럼 번호를 다시 말씀해 주시거나 아래 버튼으로 바로 걸 수 있어요.');
      return;
    }
    rkVdRestarts++;
    var g2 = rkVdE('rkvd-guide'); if (g2) g2.textContent = '다시 듣고 있어요 · 번호를 말씀해 주세요';
    setTimeout(function () {
      if (rkVdLayerOpen() && !rkCallVoiceRec && !rkVdDone) rkVdListen();
    }, 250);
  };
  try { rec.start(); } catch (e3) { rkCallVoiceRec = null; if (btn) { btn.classList.remove('on'); btn.textContent = '음성으로걸기'; } rkVdFail('음성 인식을 시작하지 못했어요. 아래 버튼으로 바로 걸어 주세요.'); }
}
function rkVdFixedNum(txt) {
  var t = String(txt || '').replace(/\s+/g, '');
  if (/상황실|관제|긴급출동|출동접수|상담원|상담사|당직/.test(t)) return {num: '01049491079', name: '상황실'};
  if (/대표번호|대표전화|사무실|본사|회사/.test(t)) return {num: '15994984', name: '대표번호'};
  if (/전문상담|사장님|사장|인수/.test(t)) return {num: '01087534982', name: '전문상담'};
  return null;
}
function rkVdAfterSay(said) {
  var r = null;
  try { r = rkCallResolve(said); } catch (e) {}
  if (r && r.many) { rkVoiceDialClose(); try { rkMyContactPick(r.name, r.many, 'tel'); } catch (e2) { try { rkCallGo(); } catch (e3) {} } return; }
  if (r && r.num) { rkVoiceDialClose(); try { rkCallGo(); } catch (e4) {} return; }
  var fx = rkVdFixedNum(said);
  if (fx) { rkVoiceDialClose(); try { rkCallSetNum(fx.num, fx.name); } catch (e5) {} return; }
  rkVdNoAnswer(said);
}
function rkCallVoiceStart() {
  if (rkCallVoiceRec) { rkVoiceDialClose(); return; }
  if (rkVdLayerOpen()) { rkVdListen(); return; }
  rkVoiceDialOpen();
  rkVdListen();
}
try { window.addEventListener('popstate', function () { if (rkVdLayerOpen()) rkVoiceDialClose(); }); } catch (eP) {}
function rkRegCamTap(ev) {
  if (ev && ev.preventDefault) ev.preventDefault();
  try { if (rkRegCamStart()) return false; } catch (e) {}
  try { rkOcrPick('partner', 'cam'); } catch (e2) { try { rkPhotoPick('partner', 'cam'); } catch (e3) {} }
  return false;
}
function rkRegCamStart() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return false;
  rkCamRegOn();
  var ok = false;
  try { ok = rkCamOpen('photo'); } catch (e) { ok = false; }
  if (!ok) { rkCamRegOff(); return false; }
  try { rkCamVoiceHint('준비되면 말씀하세요 — “사진 찍어”·“찰칵”·“촬영해”·“스캔해”처럼 편한 말로 바로 찍힙니다'); } catch (e2) {}
  try { setToast(' 준비되면 말씀하세요 — “사진 찍어”·“찰칵”·“스캔해” 하면 바로 찍혀 등록증이 자동으로 채워집니다.'); } catch (e3) {}
  return true;
}
function regToSearch() {
  try { closePartnerReg(); } catch (e) {}
  try { return openShopSearch(); } catch (e2) { return false; }
}
function regToFleet() {
  try { closePartnerReg(); } catch (e) {}
  try { return openFleet(); } catch (e2) { return false; }
}
var PRT_SEG_LABELS = [
  ['truck', /(?:구난\s*차량\s*번호|구난\s*차량|구난차량|구난형\s*차량|기사\s*차량|렉카\s*번호)/],
  ['area', /(?:주\s*활동\s*지역|활동\s*지역|활동지역|활동지|주\s*활동지)/],
  ['ton', /(?:보유\s*렉카\s*톤수|렉카\s*톤수|보유\s*톤수|차량\s*톤수|톤수)/]
].concat(BIZ_VOICE_LABELS);
function prtVoiceParse(text) {
  var t = String(text || '').replace(/\s+/g, ' ').trim();
  var out = {}, biz = {};
  try { biz = bizVoiceParse(t) || {}; } catch (e) { biz = {}; }
  ['name', 'ceo', 'mgr', 'no', 'tel', 'addr', 'type', 'item'].forEach(function (k) {
    if (biz[k]) out[k] = biz[k];
  });
  var seg = rkVoiceSeg(t, PRT_SEG_LABELS);
  if (out.tel) {
    var ph = String(out.tel).match(RK_TEL_RE);
    out.tel = ph ? (ph[1] + '-' + ph[2] + '-' + ph[3]) : custNormTel(out.tel);
  }
  if (seg.truck) {
    var m = seg.truck.match(RK_PLATE_RE);
    out.truck = m ? m[1].replace(/\s+/g, '') : rkVoiceValClean(seg.truck).replace(/\s+/g, '').slice(0, 16);
  }
  if (seg.area) out.area = rkVoiceValClean(seg.area).slice(0, 50);
  if (seg.ton) out.ton = rkVoiceValClean(seg.ton).slice(0, 40);
  if (!out.truck) { var pm = t.match(RK_PLATE_RE); if (pm) out.truck = pm[1].replace(/\s+/g, ''); }
  return out;
}
function prtVoiceFill(p) {
  var map = [['name', '상호'], ['ceo', '대표자'], ['mgr', '담당자'], ['no', '사업자등록번호'], ['tel', '연락처'],
             ['truck', '구난형 차량번호'], ['area', '활동지역'], ['ton', '톤수'], ['addr', '소재지'],
             ['type', '업태'], ['item', '종목']];
  var filled = [], missing = [], i;
  for (i = 0; i < map.length; i++) {
    if (p[map[i][0]]) {
      prtSet(map[i][0], p[map[i][0]]);
      filled.push(map[i][1] + ' ' + p[map[i][0]]);
    } else if (!prtVal(map[i][0])) {
      missing.push(map[i][1]);
    }
  }
  prtTonsSync();
  try { htxRender(); } catch (e) {}
  rkVfBanner('partner', ' 음성 입력 내용을 반영했습니다. 혹시라도 빠진 부분이 있으면 확인하세요!',
    filled.length ? '채운 항목: <b>' + filled.join('</b> · <b>') + '</b>' : '채운 항목이 없어요. 상호·사업자등록번호를 함께 말씀해 주세요.',
    missing.length ? '아직 비어 있어요: <b>' + missing.join('</b> · <b>') + '</b> — 직접 적어 주세요.' : '업체 정보가 모두 채워졌어요.  등록·저장을 눌러 주세요.');
  return filled.length;
}
function prtVoiceApplyText(text) {
  var raw = String(text || '').replace(/\s+/g, ' ').trim();
  if (!raw) return null;
  if (rkRegSheetCmd(raw)) return null;   /* v71 — 사진 찍기 | 갤러리 | 수동 입력 */
  var wantSave = rkVoiceWantSave(raw);
  var body = wantSave ? rkVoiceStripSave(raw) : raw;
  if (!body) {
    if (wantSave) { prtSave(); return 1; }
    return null;
  }
  if (rkVoiceApplyGuard(body, 'partner')) return null;
  rkVfSnap('partner');
  var p = prtVoiceParse(body);
  var n = prtVoiceFill(p);
  if (!n && !wantSave) {
    try { setToast('채울 업체 정보를 찾지 못했어요. 예) “상호 홍길동 렉카 대표자 홍길동 구난차량 00가0000”'); } catch (e) {}
    return 0;
  }
  if (wantSave) {
    if (prtVal('name') || prtVal('no') || prtVal('tel') || prtVal('truck')) {
      prtSave();
      try { setToast('음성으로 채우고 업체 정보까지 저장했어요. 계산서·구난동의서에 바로 들어갑니다.'); } catch (e) {}
    } else {
      try { setToast('저장할 상호 · 사업자등록번호 · 구난형 차량번호가 없어요. 함께 말씀해 주세요.'); } catch (e) {}
    }
  } else {
    try { setToast('음성 내용을 업체 정보에 채웠어요.  저장을 누르면 계산서·구난동의서에 들어갑니다.'); } catch (e) {}
  }
  if (window.__rkStat) { try { window.__rkStat('partner_voice', '등록'); } catch (e) {} }
  return n;
}
function prtVoiceManual(show) {
  var box = custE('pt-manual');
  if (!box) return;
  box.hidden = !show;
  if (show) { var ta = custE('pt-text'); if (ta) { try { ta.focus(); } catch (e) {} } }
}
function prtVoiceApplyManual() {
  var ta = custE('pt-text');
  var v = ta ? String(ta.value || '').trim() : '';
  if (!v) { try { setToast('먼저 채울 내용을 적어 주세요.'); } catch (e) {} return; }
  prtVoiceApplyText(v);
  prtVoiceManual(false);
}
function prtVoiceBannerClose() { rkVfBannerClose('partner'); }
var prtVoiceRec = null, prtVoiceSaid = '', prtVoiceTimer = null, prtVoiceSession = 0;
function prtVoiceSetBtn(on) {
  var btn = custE('pt-btn');
  if (!btn) return;
  btn.classList.toggle('on', !!on);
  btn.textContent = on ? ' 듣는 중… (다시 누르면 멈춤)' : ' 음성으로 업체 정보 입력·등록';
}
function prtVoiceStop(err, msg) {
  prtVoiceSession++;
  clearTimeout(prtVoiceTimer);
  prtVoiceTimer = null;
  var rec = prtVoiceRec;
  prtVoiceRec = null;
  if (rec) {
    try { rec.onresult = null; rec.onend = null; rec.onerror = null; } catch (e) {}
    try { rec.stop(); } catch (e) {}
    try { rec.abort(); } catch (e) {}
  }
  prtVoiceSetBtn(false);
  var live = custE('pt-live');
  if (live && !err) live.textContent = '';
  if (msg) { try { setToast(msg); } catch (e) {} }
}
function prtVoiceStart() {
  if (prtVoiceRec) { prtVoiceStop(false, ''); return; }
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    prtVoiceManual(true);
    try { setToast('이 브라우저는 음성 인식을 지원하지 않아요. 아래에 글로 적어 주세요.'); } catch (e) {}
    return;
  }
  prtVoiceManual(false);
  try { if (listening || recog) stopListening(); } catch (e) {}
  try { stopSpeaking(); } catch (e) {}
  try { if (calcVoiceRec) calcVoiceStop(false, ''); } catch (e) {}
  try { if (cnVoiceRec) cnVoiceStop(false, ''); } catch (e) {}
  try { if (custVoiceRec) custVoiceStop(false, ''); } catch (e) {}
  var rec = new SR();
  prtVoiceRec = rec;
  prtVoiceSaid = '';
  var sid = ++prtVoiceSession;
  rec.lang = 'ko-KR';
  rec.interimResults = true;
  rec.continuous = true;
  rec.maxAlternatives = 1;
  prtVoiceSetBtn(true);
  var live = custE('pt-live');
  if (live) live.textContent = '듣고 있어요… 상호 · 사업자등록번호 · 구난형 차량번호를 말씀해 주세요.';
  function arm() {
    clearTimeout(prtVoiceTimer);
    prtVoiceTimer = setTimeout(function () {
      if (prtVoiceSession === sid && prtVoiceRec === rec) { try { rec.stop(); } catch (e) {} }
    }, 3600);
  }
  rec.onresult = function (ev) {
    if (prtVoiceSession !== sid || prtVoiceRec !== rec) return;
    var fin = '', mid = '', i;
    for (i = 0; i < ev.results.length; i++) {
      var r = ev.results[i], tx = (r && r[0] && r[0].transcript) || '';
      if (r && r.isFinal) fin += tx; else mid += tx;
    }
    if (fin) prtVoiceSaid += fin + ' ';
    if (live) live.textContent = (prtVoiceSaid + mid).replace(/\s+/g, ' ').trim();
    arm();
  };
  rec.onerror = function () { prtVoiceStop(true, '마이크를 켜지 못했어요. 마이크 권한을 확인하거나 아래에 글로 적어 주세요.'); };
  rec.onend = function () {
    if (prtVoiceSession !== sid) return;
    var txt = String(prtVoiceSaid || '').trim();
    prtVoiceStop(false, '');
    if (txt) prtVoiceApplyText(txt);
    else prtVoiceManual(true);
  };
  try { rec.start(); arm(); } catch (e) { prtVoiceStop(true, '마이크를 켜지 못했어요.'); }
}
var CN_V_LABELS = [
  ['car', /(?:사고\s*차량\s*번호|사고\s*차량|사고차량|피견인차\s*번호|피견인차|차량\s*번호|차번)/],
  ['owner', /(?:차주\s*성명|차주명|차\s*주인|운전자\s*성명|운전자|차주)/],
  ['place', /(?:사고\s*장소|사고\s*지점|사고\s*위치|사고장소|장소|위치)/],
  ['truck', /(?:구난\s*차량\s*번호|구난\s*차량|구난차량|구난형\s*차량|기사\s*차량|렉카\s*번호)/],
  ['total', /(?:요금\s*총액|총\s*요금|총액|요금|비용|금액)/],
  ['note', /(?:특이\s*사항|특이사항|비고|참고\s*사항|메모)/]
];
function cnVoiceParse(text) {
  var t = String(text || '').replace(/\s+/g, ' ').trim();
  var seg = rkVoiceSeg(t, CN_V_LABELS), out = {};
  if (seg.car) {
    var cm = seg.car.match(RK_PLATE_RE);
    out.car = cm ? cm[1].replace(/\s+/g, '') : rkVoiceValClean(seg.car).replace(/\s+/g, '').slice(0, 16);
  }
  if (seg.owner) out.owner = rkVoiceValClean(seg.owner).replace(/\s*(님|씨)$/, '').replace(/\s+/g, '').slice(0, 20);
  if (seg.place) out.place = rkVoiceValClean(seg.place).slice(0, 80);
  if (seg.truck) {
    var tm = seg.truck.match(RK_PLATE_RE);
    out.truck = tm ? tm[1].replace(/\s+/g, '') : rkVoiceValClean(seg.truck).replace(/\s+/g, '').slice(0, 16);
  }
  if (seg.total) {
    var won = 0;
    try { won = calcVoiceWon(seg.total); } catch (e) { won = 0; }
    if (won > 0) out.total = Math.round(won);
  }
  if (seg.note) out.note = rkVoiceValClean(seg.note).slice(0, 300);
  if (!out.car) { var pm = t.match(RK_PLATE_RE); if (pm) out.car = pm[1].replace(/\s+/g, ''); }
  return out;
}
function cnVoiceFill(p) {
  var map = [['car', 'cn-car', '사고 차량번호'], ['owner', 'cn-owner', '차주'],
             ['place', 'cn-place', '사고 장소'], ['truck', 'cn-truck', '구난형 차량번호'], ['note', 'cn-note', '특이사항']];
  var filled = [], missing = [], i;
  for (i = 0; i < map.length; i++) {
    if (p[map[i][0]]) {
      cnSet(map[i][1], p[map[i][0]]);
      filled.push(map[i][2] + ' ' + p[map[i][0]]);
      if (map[i][0] === 'truck') {
        try { localStorage.setItem(CN_TRUCK_KEY, p.truck); } catch (e) {}
      }
    } else if (!cnVal(map[i][1])) {
      missing.push(map[i][2]);
    }
  }
  if (p.total) {
    cnSet('cs-total', p.total);
    filled.push('요금 총액 ' + won0(p.total));
    if (!cnVal('cs-fee')) cnSet('cs-fee', '현장 협의 총액: ' + won0(p.total));
  } else {
    var tot = 0;
    try { tot = cnTotalNum(); } catch (e) { tot = 0; }
    if (!tot) missing.push('요금 총액');
  }
  try { consentRefresh(); } catch (e) {}
  rkVfBanner('consent', ' 음성 입력 내용을 반영했습니다. 혹시라도 빠진 부분이 있으면 확인하세요!',
    filled.length ? '채운 항목: <b>' + filled.join('</b> · <b>') + '</b>' : '채운 항목이 없어요. 사고 차량 · 차주 · 요금을 함께 말씀해 주세요.',
    missing.length ? '아직 비어 있어요: <b>' + missing.join('</b> · <b>') + '</b> — 직접 확인해 주세요.' : '모두 채워졌어요. 차주 서명과 현장 동의 녹음을 받아 주세요.');
  return filled.length;
}
function cnVoiceApplyText(text) {
  var raw = String(text || '').replace(/\s+/g, ' ').trim();
  if (!raw) return null;
  if (rkVoiceApplyGuard(raw, 'consent')) return null;
  rkVfSnap('consent');
  var p = cnVoiceParse(raw);
  var n = cnVoiceFill(p);
  if (!n) {
    try { setToast('채울 내용을 찾지 못했어요. 예) “사고 차량 12가3456 차주 홍길동 요금 30만원”'); } catch (e) {}
    return 0;
  }
  try { setToast('음성 내용을 구난동의서에 채웠어요. 빠진 칸은 직접 확인해 주세요.'); } catch (e) {}
  if (window.__rkStat) { try { window.__rkStat('consent_voice', '구난동의서'); } catch (e) {} }
  return n;
}
function cnVoiceManual(show) {
  var box = custE('cn-manual');
  if (!box) return;
  box.hidden = !show;
  if (show) { var ta = custE('cn-text'); if (ta) { try { ta.focus(); } catch (e) {} } }
}
function cnVoiceApplyManual() {
  var ta = custE('cn-text');
  var v = ta ? String(ta.value || '').trim() : '';
  if (!v) { try { setToast('먼저 채울 내용을 적어 주세요. 예) 사고 차량 12가3456 차주 홍길동 요금 30만원'); } catch (e) {} return; }
  cnVoiceApplyText(v);
  cnVoiceManual(false);
}
function cnVoiceBannerClose() { rkVfBannerClose('consent'); }
var cnVoiceRec = null, cnVoiceSaid = '', cnVoiceTimer = null, cnVoiceSession = 0;
function cnVoiceSetBtn(on) {
  var btn = custE('cn-btn');
  if (!btn) return;
  btn.classList.toggle('on', !!on);
  btn.textContent = on ? ' 듣는 중… (다시 누르면 멈춤)' : ' 음성으로 전체 작성';
}
function cnVoiceStop(err, msg) {
  cnVoiceSession++;
  clearTimeout(cnVoiceTimer);
  cnVoiceTimer = null;
  var rec = cnVoiceRec;
  cnVoiceRec = null;
  if (rec) {
    try { rec.onresult = null; rec.onend = null; rec.onerror = null; } catch (e) {}
    try { rec.stop(); } catch (e) {}
    try { rec.abort(); } catch (e) {}
  }
  cnVoiceSetBtn(false);
  var live = custE('cn-live');
  if (live && !err) live.textContent = '';
  if (msg) { try { setToast(msg); } catch (e) {} }
}
function cnVoiceStart() {
  if (cnVoiceRec) { cnVoiceStop(false, ''); return; }
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    cnVoiceManual(true);
    try { setToast('이 브라우저는 음성 인식을 지원하지 않아요. 아래에 글로 적어 주세요.'); } catch (e) {}
    return;
  }
  cnVoiceManual(false);
  try { if (listening || recog) stopListening(); } catch (e) {}
  try { stopSpeaking(); } catch (e) {}
  try { if (calcVoiceRec) calcVoiceStop(false, ''); } catch (e) {}
  try { if (custVoiceRec) custVoiceStop(false, ''); } catch (e) {}
  try { if (prtVoiceRec) prtVoiceStop(false, ''); } catch (e) {}
  var rec = new SR();
  cnVoiceRec = rec;
  cnVoiceSaid = '';
  var sid = ++cnVoiceSession;
  rec.lang = 'ko-KR';
  rec.interimResults = true;
  rec.continuous = true;
  rec.maxAlternatives = 1;
  cnVoiceSetBtn(true);
  var live = custE('cn-live');
  if (live) live.textContent = '듣고 있어요… 사고 차량 · 차주 · 사고 장소 · 요금을 말씀해 주세요.';
  function arm() {
    clearTimeout(cnVoiceTimer);
    cnVoiceTimer = setTimeout(function () {
      if (cnVoiceSession === sid && cnVoiceRec === rec) { try { rec.stop(); } catch (e) {} }
    }, 3400);
  }
  rec.onresult = function (ev) {
    if (cnVoiceSession !== sid || cnVoiceRec !== rec) return;
    var fin = '', mid = '', i;
    for (i = 0; i < ev.results.length; i++) {
      var r = ev.results[i], tx = (r && r[0] && r[0].transcript) || '';
      if (r && r.isFinal) fin += tx; else mid += tx;
    }
    if (fin) cnVoiceSaid += fin + ' ';
    if (live) live.textContent = (cnVoiceSaid + mid).replace(/\s+/g, ' ').trim();
    arm();
  };
  rec.onerror = function () { cnVoiceStop(true, '마이크를 켜지 못했어요. 마이크 권한을 확인하거나 아래에 글로 적어 주세요.'); };
  rec.onend = function () {
    if (cnVoiceSession !== sid) return;
    var txt = String(cnVoiceSaid || '').trim();
    cnVoiceStop(false, '');
    if (txt) cnVoiceApplyText(txt);
    else cnVoiceManual(true);
  };
  try { rec.start(); arm(); } catch (e) { cnVoiceStop(true, '마이크를 켜지 못했어요.'); }
}
function rkPrefillVehPanel(fbody) {
  if (!fbody) return false;
  var c = custLoad() || {};
  if (!(c.car || c.model || c.name || c.tel)) return false;
  var carIn = fbody.querySelector ? fbody.querySelector('.pf-car') : null;
  var memoIn = fbody.querySelector ? fbody.querySelector('.pf-memo') : null;
  var did = false;
  if (carIn && !String(carIn.value || '').trim()) {
    var v = [c.car || '', c.model || ''].filter(Boolean).join(' ').trim();
    if (v) {
      carIn.value = v.slice(0, 60);
      try { carIn.dispatchEvent(new Event('input', {bubbles: true})); } catch (e) {}
      did = true;
    }
  }
  if (memoIn && !String(memoIn.value || '').trim()) {
    var w = [c.name ? '고객 ' + c.name : '', c.tel || ''].filter(Boolean).join(' ');
    if (w) {
      memoIn.value = w.slice(0, 160);
      try { memoIn.dispatchEvent(new Event('input', {bubbles: true})); } catch (e) {}
      did = true;
    }
  }
  return did;
}
try { custSavedView(); } catch (e) {}
try { window.addEventListener('pageshow', function () { try { custSavedView(); } catch (e) {} }); } catch (e) {}