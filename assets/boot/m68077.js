/* m68077 — index.html L68077 에서 분리 (v621) */
var RK_FLEET_API = 'https://rekka-fleet.mokis6440.workers.dev';
var RK_FL_SESS = 'rk_fleet_sess_v1';
var RK_FL_CACHE = 'rk_fleet_cache_v1';
var RK_FL_DONE = 'rk_fleet_done_v1';
var RK_FL_MAX = 2000;
var RK_FL_SHOW = 60;
var RK_FL_SVC = ['타이어 펑크', '배터리 방전', '에어공급', '잠금해제(키로스)', '견인', '구난', '시동 불가', '기타'];
var RK_FL_KEYS = ['키로스 (키 분실)', '키 있음', '키 차량 안', '확인 못 함'];
var rkFl = {
  code: '', name: '', token: '', vehicles: [], updated: '', q: '',
  cur: null, req: null, svc: '', mode: 'merge', show: RK_FL_SHOW,
  donePhotos: [], doneSvc: '', doneKeys: '', busy: false, pane: 'login', tab: 'join',
  manager: '', managerPhone: '', email: '',           /* v80 회사 담당자 · v523 세금계산서 이메일 */
  addPhotos: {doc: '', front: '', rear: '', left: '', right: ''},   /* v517 자동차등록증 + 차량 4면 */
  map: null, mapTimer: 0, mShow: 40, mQ: '', recNo: '', wantMap: false,
  ocrBusy: false, stageTimer: 0, stage: null, board: [], boardOpen: false,
  lastAdminAt: 0, adminSent: 0
};
var FL_STAGE_RULE = [{stage: 1, km: 15, label: '1차 · 15km · 0~3분'},
                     {stage: 2, km: 25, label: '2차 · 25km · 3~6분'},
                     {stage: 3, km: 35, label: '3차 · 35km · 6분~'}];
var FL_ADMIN_PHONE = '010-4949-1079';   /* v860n — 개인번호 제거: 상황실(문자 수신) */
function flE(id) { return document.getElementById(id); }
function flSet(id, txt, err) {
  var e = flE(id);
  if (!e) return;
  e.textContent = txt || '';
  e.classList.toggle('err', !!err);
}
function flPlate(v) { return String(v == null ? '' : v).replace(/[\s.\-]/g, '').slice(0, 16); }
function flCodeOf(v) { return String(v == null ? '' : v).replace(/\s+/g, '').toUpperCase().slice(0, 24); }
function flNorm(v) { return String(v == null ? '' : v).replace(/[\s\-_.()]/g, '').toUpperCase(); }
function flDigits(v) { return String(v == null ? '' : v).replace(/[^0-9]/g, ''); }
function flNow() {
  var d = new Date(Date.now() + 9 * 3600 * 1000);
  return d.toISOString().replace('T', ' ').slice(0, 16);
}
function flJson(key, fallback) {
  try { var v = JSON.parse(localStorage.getItem(key) || 'null'); return v == null ? fallback : v; }
  catch (e) { return fallback; }
}
function flSaveJson(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; } }
function flApi(path, body) {
  if (rkFlDemo) return Promise.resolve({ok: false, data: {error: 'demo'}});   /* 체험 모드 — 서버 호출 0건 */
  var opt = { method: body ? 'POST' : 'GET', cache: 'no-store', headers: {} };
  var ctl = null;
  if (body) {
    opt.headers['Content-Type'] = 'application/json';
    opt.body = JSON.stringify(body);
  }
  if (window.AbortController) { ctl = new AbortController(); opt.signal = ctl.signal; }
  var timer = setTimeout(function () { try { if (ctl) ctl.abort(); } catch (e) {} }, 15000);
  return fetch(RK_FLEET_API + path, opt).then(function (r) {
    return r.json().then(function (j) { return { status: r.status, ok: r.ok && j && j.ok !== false, data: j || {} }; })
      .catch(function () { return { status: r.status, ok: false, data: { error: 'bad_body' } }; });
  }).catch(function () { return { status: 0, ok: false, data: { error: 'network' } }; })
    .then(function (res) { clearTimeout(timer); return res; });
}
var RK_AI_PROXY = 'https://rekka-ai-proxy.mokis6440.workers.dev';
function flMapApi(path, body) {
  var opt = { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) };
  return fetch(RK_AI_PROXY + path, opt).then(function (r) {
    return r.json().then(function (j) {
      return { status: r.status, ok: r.ok && j && j.ok !== false, data: j || {} };
    }).catch(function () { return { status: r.status, ok: false, data: { error: 'bad_body' } }; });
  }).catch(function () { return { status: 0, ok: false, data: { error: 'network' } }; })
    .then(function (res) {
      if (res.status === 0 || res.status === 502 || /fleet_|bad_body|network/.test(String(res.data && res.data.error))) {
        return flApi(path === '/api/fleet-loc' ? '/api/fleet/loc' : path, body);
      }
      return res;
    });
}
function flErrMsg(code) {
  var m = {
    bad_code: '회사 코드를 확인해 주세요. 영문·숫자 2~24자입니다.',
    bad_pin: 'PIN이 맞지 않습니다. 회사에서 정한 숫자를 확인해 주세요.',
    bad_pin_format: 'PIN은 숫자 4~12자리입니다.',
    locked: 'PIN을 여러 번 틀렸습니다. 10분 뒤에 다시 시도해 주세요.',
    exists: '이미 있는 회사 코드입니다. [회사 공간 열기]로 들어가 주세요.',
    bad_session: '회사 공간 연결이 끝났습니다. PIN을 다시 넣어 주세요.',
    network: '서버에 연결하지 못했습니다. 인터넷을 확인하고 다시 눌러 주세요.',
    no_rows: '등록할 차량이 없습니다. 차량번호가 들어 있는지 확인해 주세요.',
    bad_vehicle: '차량번호를 먼저 골라 주세요.'
  };
  return m[code] || ('처리하지 못했습니다 (' + code + ')');
}
function flSessLoad() { return flJson(RK_FL_SESS, {}); }
function flSessSave() {
  flSaveJson(RK_FL_SESS, { code: rkFl.code, name: rkFl.name, token: rkFl.token, at: flNow() });
}
function flSessClear() {
  var s = flSessLoad();
  try { delete s.token; localStorage.setItem(RK_FL_SESS, JSON.stringify(s)); } catch (e) {}
}
function flCacheAll() { var a = flJson(RK_FL_CACHE, {}); return (a && typeof a === 'object') ? a : {}; }
function flCachePut() {
  if (!rkFl.code) return;
  var all = flCacheAll();
  all[rkFl.code] = { name: rkFl.name, vehicles: rkFl.vehicles.slice(0, RK_FL_MAX), updated: rkFl.updated, at: flNow() };
  flSaveJson(RK_FL_CACHE, all);
}
function flCachedVehicles() {
  var all = flCacheAll(), out = [], k, oi, row, order = [];
  try { var ss = flSessLoad(); if (ss && ss.code) order.push(ss.code); } catch (e) {}
  for (k in all) { if (Object.prototype.hasOwnProperty.call(all, k) && order.indexOf(k) < 0) order.push(k); }
  for (oi = 0; oi < order.length; oi++) {
    k = order[oi];
    row = all[k] || {};
    (function (code, rw) {
      (rw.vehicles || []).forEach(function (v) {
        out.push({ no: v.no, model: v.model, driver: v.driver, phone: v.phone, code: code, cname: rw.name || '' });
      });
    })(k, row);
  }
  return out;
}
function openFleet(voice) {
  var box = flE('rk-fleet-sheet');
  if (!box) return false;
  if (voice === 'map') rkFl.wantMap = true;
  try { rkCloseOtherSheets('fleet'); } catch (e) {}
  box.hidden = false;
  try { document.body.classList.add('fl-open'); } catch (e2) {}
  var s = flSessLoad();
  if (s && s.code && flE('fl-code') && !flE('fl-code').value) flE('fl-code').value = s.code;
  if (s && s.token) {
    rkFl.code = s.code || '';
    rkFl.name = s.name || '';
    rkFl.token = s.token || '';
    var cached = flCacheAll()[rkFl.code];
    if (cached) {
      rkFl.vehicles = cached.vehicles || [];
      rkFl.updated = cached.updated || '';
    }
    if (rkFl.wantMap) { flMapOpen(); }
    else { flView('main'); flPaintHead(); flRender(); flRefresh(false); }
    flDoneFlush();
  } else {
    flView('login');
    if (s && s.code) flSet('fl-state', '마지막 회사 코드 ' + s.code + ' — PIN을 넣고 [회사 공간 열기]를 눌러 주세요.');
  }
  if (voice) {
    try { if (window.__rkStat) window.__rkStat('fleet_open', '음성'); } catch (e3) {}
  }
  return true;
}
function closeFleet() {
  try { flStageStop(); } catch (eSt) {}
  var box = flE('rk-fleet-sheet');
  if (box) box.hidden = true;
  try { document.body.classList.remove('fl-open'); } catch (e) {}
}
function flView(name) {
  if (name !== 'veh') { try { flStageStop(); } catch (eSv) {} rkFl.photoTarget = ''; }
  rkFl.pane = name || 'login';
  ['login', 'main', 'veh', 'done', 'map'].forEach(function (k) {
    var el = flE('fl-' + k);
    if (el) el.hidden = (k !== rkFl.pane);
  });
  var card = document.querySelector('#rk-fleet-sheet .fl-card');
  if (card) card.scrollTop = 0;
}
function flTab(t) {
  rkFl.tab = (t === 'new') ? 'new' : 'join';
  flE('fl-tab-join').classList.toggle('on', rkFl.tab === 'join');
  flE('fl-tab-new').classList.toggle('on', rkFl.tab === 'new');
  flE('fl-pane-join').hidden = rkFl.tab !== 'join';
  flE('fl-pane-new').hidden = rkFl.tab !== 'new';
}
var rkFlDemo = false;
var FL_DEMO_VEHICLES = [
  {no: '12가3456', model: '5톤 카고', driver: '김기사', phone: '010-0000-0001', memo: '샘플 · 서울 → 인천'},
  {no: '34나5678', model: '1톤 탑차', driver: '이기사', phone: '010-0000-0002', memo: '샘플 · 수원 · 택배'},
  {no: '56다7890', model: '대형렉카', driver: '박기사', phone: '010-0000-0003', memo: '샘플 · 경기 남부'}
];
function flDemoOpen() {
  rkFlDemo = true;
  rkFl.token = '';                       /* 서버 세션 없음 — flApi 가 곧바로 돌려보낸다 */
  rkFl.code = 'SAMPLE';
  rkFl.name = '샘플 물류 (체험용)';
  rkFl.manager = '홍길동';
  rkFl.managerPhone = '010-0000-0000';
  rkFl.vehicles = FL_DEMO_VEHICLES.map(function (v) {
    return {no: v.no, model: v.model, driver: v.driver, phone: v.phone, memo: v.memo};
  });
  rkFl.updated = '샘플 · 저장 안 됨';
  rkFl.show = RK_FL_SHOW;
  rkFl.cur = null;
  rkFl.req = null;
  var bn = flE('fl-demo-banner');
  if (bn) bn.hidden = false;
  flView('main');
  flPaintHead();
  flRender();
  try { setToast('체험용 샘플입니다. 실제 회사 데이터와 분리되고 아무것도 저장되지 않습니다.'); } catch (e) {}
}
function flDemoExit() {
  rkFlDemo = false;
  rkFl.vehicles = [];
  rkFl.cur = null;
  rkFl.req = null;
  var bn = flE('fl-demo-banner');
  if (bn) bn.hidden = true;
  flView('login');
  try { setToast('체험용 샘플을 나왔습니다. 회사 코드와 PIN으로 실제 회사 공간을 열 수 있습니다.'); } catch (e) {}
}
function flJoin() {
  if (rkFl.busy) return;
  var code = flCodeOf(flE('fl-code').value);
  var pin = flDigits(flE('fl-pin').value);
  if (!code) { flSet('fl-state', '회사 코드를 먼저 넣어 주세요.', true); return; }
  if (!/^[0-9]{4,12}$/.test(pin)) { flSet('fl-state', 'PIN은 숫자 4~12자리입니다.', true); return; }
  rkFl.busy = true;
  flSet('fl-state', '회사 공간을 여는 중…');
  flApi('/api/fleet/company', { action: 'join', code: code, pin: pin }).then(function (res) {
    rkFl.busy = false;
    if (!res.ok) { flSet('fl-state', flErrMsg(res.data.error), true); return; }
    rkFl.code = res.data.company.code || code;
    rkFl.name = res.data.company.name || code;
    rkFl.token = res.data.token || '';
    if (flE('fl-remember') && !flE('fl-remember').checked) { flSessClear(); } else { flSessSave(); }
    flSet('fl-state', '');
    if (flE('fl-pin')) flE('fl-pin').value = '';
    if (rkFl.wantMap) { flPaintHead(); flRefresh(false); flMapOpen(); }
    else { flView('main'); flPaintHead(); flRefresh(true); }
    try { flBoardLoad(true); } catch (eBd) {}
    try { setToast(' ' + rkFl.name + ' 회사 공간을 열었습니다.'); } catch (e) {}
  });
}
function flCreate() {
  if (rkFl.busy) return;
  var name = String(flE('fl-new-name').value || '').trim();
  var code = flCodeOf(flE('fl-new-code').value);
  var pin = flDigits(flE('fl-new-pin').value);
  var pin2 = flDigits(flE('fl-new-pin2').value);
  if (!name) { flSet('fl-state-new', '회사명을 넣어 주세요.', true); return; }
  if (!code) { flSet('fl-state-new', '회사 코드를 넣어 주세요. (영문·숫자 2~24자)', true); return; }
  if (!/^[0-9]{4,12}$/.test(pin)) { flSet('fl-state-new', 'PIN은 숫자 4~12자리입니다.', true); return; }
  if (pin !== pin2) { flSet('fl-state-new', 'PIN 확인이 서로 다릅니다.', true); return; }
  rkFl.busy = true;
  flSet('fl-state-new', '회사를 만드는 중…');
  flApi('/api/fleet/company', { action: 'create', code: code, pin: pin, name: name }).then(function (res) {
    rkFl.busy = false;
    if (!res.ok) { flSet('fl-state-new', flErrMsg(res.data.error), true); return; }
    rkFl.code = res.data.company.code || code;
    rkFl.name = res.data.company.name || name;
    rkFl.token = res.data.token || '';
    rkFl.vehicles = [];
    rkFl.updated = res.data.company.updated || '';
    flSessSave();
    flSet('fl-state-new', '');
    flView('main');
    flPaintHead();
    flRender();
    try { setToast(' ' + rkFl.name + ' 회사 공간을 만들었습니다. 직원에게 코드 ' + rkFl.code + ' 를 알려 주세요.'); } catch (e) {}
  });
}
function flLogout() {
  if (rkFlDemo) { flDemoExit(); return; }        /* 체험 모드에서는 샘플만 닫는다 */
  flSessClear();
  rkFl.token = '';
  rkFl.vehicles = [];
  rkFl.cur = null;
  rkFl.req = null;
  if (flE('fl-code')) flE('fl-code').value = rkFl.code || '';
  flView('login');
  flSet('fl-state', '회사 공간에서 나왔습니다. 차량 목록은 서버에 그대로 있습니다.');
}
function flRefresh(loud) {
  if (!rkFl.token) return;
  if (rkFl.busy) return;
  rkFl.busy = true;
  if (loud) flSet('fl-state2', '서버에서 차량 목록을 받는 중…');
  flApi('/api/fleet/vehicles', { token: rkFl.token, action: 'list' }).then(function (res) {
    rkFl.busy = false;
    if (!res.ok) {
      if (res.data.error === 'bad_session') {
        flSessClear();
        rkFl.token = '';
        flView('login');
        flSet('fl-state', '회사 공간 연결이 끝났습니다. PIN을 다시 넣어 주세요.', true);
      } else if (loud) {
        flSet('fl-state2', flErrMsg(res.data.error), true);
      }
      return;
    }
    rkFl.name = (res.data.company && res.data.company.name) || rkFl.name;
    rkFl.code = (res.data.company && res.data.company.code) || rkFl.code;
    rkFl.manager = (res.data.company && res.data.company.manager) || rkFl.manager || '';
    rkFl.managerPhone = (res.data.company && res.data.company.manager_phone) || rkFl.managerPhone || '';
    rkFl.email = (res.data.company && res.data.company.email) || rkFl.email || '';
    rkFl.vehicles = res.data.vehicles || [];
    rkFl.updated = res.data.updated || flNow();
    flCachePut();
    flPaintHead();
    flRender();
    if (loud) flSet('fl-state2', ' 서버에서 ' + rkFl.vehicles.length + '대를 받았습니다 · ' + rkFl.updated);
  });
}
function flSaveProfile() {
  if (!rkFl.token) { flSet('fl-prof-state', '회사 공간을 먼저 열어 주세요.', true); return; }
  var nm = String((flE('fl-co-nm') || {}).value || '').trim();
  var mg = String((flE('fl-co-mgr') || {}).value || '').trim();
  var mp = String((flE('fl-co-mgrp') || {}).value || '').replace(/[^0-9+\-]/g, '');
  var em = String((flE('fl-co-email') || {}).value || '').trim().slice(0, 80);
  if (!nm) { flSet('fl-prof-state', '회사명을 넣어 주세요.', true); return; }
  flSet('fl-prof-state', '저장 중…');
  flApi('/api/fleet/company', { action: 'profile', token: rkFl.token, name: nm, manager: mg, manager_phone: mp, email: em })
    .then(function (res) {
      if (!res.ok) { flSet('fl-prof-state', flErrMsg(res.data.error), true); return; }
      rkFl.name = (res.data.company && res.data.company.name) || nm;
      rkFl.manager = (res.data.company && res.data.company.manager) || mg;
      rkFl.managerPhone = (res.data.company && res.data.company.manager_phone) || mp;
      rkFl.email = (res.data.company && res.data.company.email) || em;
      flPaintHead();
      flSet('fl-prof-state', ' 회사 정보를 저장했습니다. 이 회사 차량 출동 알림이 담당자님께도 갑니다.' + (em ? (' · 세금계산서 이메일 ' + em) : ''));
      try { setToast(' 회사 정보를 저장했습니다.'); } catch (e) {}
    });
}
function flPaintProfile() {
  if (flE('fl-co-nm')) flE('fl-co-nm').value = rkFl.name || '';
  if (flE('fl-co-mgr')) flE('fl-co-mgr').value = rkFl.manager || '';
  if (flE('fl-co-mgrp')) flE('fl-co-mgrp').value = rkFl.managerPhone || '';
  if (flE('fl-co-email')) flE('fl-co-email').value = rkFl.email || '';
  if (flE('fl-add-co')) flE('fl-add-co').value = rkFl.name || '';
  if (flE('fl-add-mgr') && !flE('fl-add-mgr').value) flE('fl-add-mgr').value = rkFl.manager || '';
  if (flE('fl-add-mgrp') && !flE('fl-add-mgrp').value) flE('fl-add-mgrp').value = rkFl.managerPhone || '';
}
function flPaintHead() {
  flPaintProfile();
  if (flE('fl-co-name')) flE('fl-co-name').textContent = rkFl.name || '회사';
  if (flE('fl-co-code')) flE('fl-co-code').textContent = '회사 코드 ' + (rkFl.code || '—');
  if (flE('fl-stat-n')) flE('fl-stat-n').textContent = (rkFl.vehicles.length || 0) + '대';
  if (flE('fl-stat-at')) flE('fl-stat-at').textContent = rkFl.updated || '—';
  try { flLocPaint(); } catch (eLoc) {}
}
function flRender() {
  var q = flNorm(flE('fl-q') ? flE('fl-q').value : '');
  rkFl.q = q;
  var all = rkFl.vehicles || [];
  var list = all.filter(function (v) {
    if (!q) return true;
    if (flNorm(v.no).indexOf(q) >= 0) return true;
    if (v.driver && flNorm(v.driver).indexOf(q) >= 0) return true;
    if (v.phone && flNorm(v.phone).indexOf(q) >= 0) return true;
    if (v.model && flNorm(v.model).indexOf(q) >= 0) return true;
    return false;
  });
  if (flE('fl-count')) {
    flE('fl-count').textContent = q
      ? ('검색 ' + list.length + '대 · 전체 ' + all.length + '대')
      : (all.length + '대');
  }
  var host = flE('fl-list');
  if (!host) return;
  if (!list.length) {
    host.innerHTML = '<div class="fl-empty">' + (all.length
      ? ' <b>' + custEsc(q) + '</b>로 찾은 차량이 없습니다.<br>뒷 4자리(예: 8195)나 운전자 이름으로 다시 찾아 보세요.'
      : '아직 등록된 차량이 없습니다.<br><b> 여러 대 한 번에 등록</b>을 눌러 엑셀(CSV)을 붙여넣거나 파일을 고르세요.') + '</div>';
    if (flE('fl-more')) flE('fl-more').hidden = true;
    return;
  }
  var show = Math.min(list.length, rkFl.show);
  var html = '', i, v, info;
  for (i = 0; i < show; i++) {
    v = list[i];
    info = [v.model, v.driver, v.phone].filter(Boolean).join(' · ');
    html += '<button type="button" class="fl-v" onclick="flOpenVeh(\'' + custEsc(String(v.no).replace(/'/g, '')) + '\')">'
      + '<span class="fv-no">' + custEsc(v.no) + '</span>'
      + '<span class="fv-info">' + custEsc(info || '운전자·차종 미등록') + '</span>'
      + ((v.photo_front || v.photo_side || v.photo_rear || v.photo_left || v.photo_right || v.photo_doc) ? '<span class="fv-ph"></span>' : '')
      + '<span class="fv-arw" aria-hidden="true">›</span></button>';
  }
  host.innerHTML = html;
  if (flE('fl-more')) {
    flE('fl-more').hidden = (list.length <= show);
    flE('fl-more').textContent = '더 보기 (' + (list.length - show) + '대 남음)';
  }
}
function flMore() { rkFl.show += RK_FL_SHOW; flRender(); }
function flQClear() {
  if (flE('fl-q')) flE('fl-q').value = '';
  rkFl.show = RK_FL_SHOW;
  flRender();
}
function flBulkToggle() {
  var p = flE('fl-bulk');
  if (!p) return;
  p.hidden = !p.hidden;
  if (flE('fl-add')) flE('fl-add').hidden = true;
  flE('fl-bulk-btn').classList.toggle('on', !p.hidden);
  if (!p.hidden) setTimeout(function () { try { flE('fl-bulk-text').focus(); } catch (e) {} }, 80);
}
function flAddToggle() {
  var p = flE('fl-add');
  if (!p) return;
  p.hidden = !p.hidden;
  if (flE('fl-bulk')) flE('fl-bulk').hidden = true;
  flE('fl-add-btn').classList.toggle('on', !p.hidden);
  if (!p.hidden) {
    flPaintProfile();
    flPaintAddPhotos();
    if (flE('fl-ocr-prog')) flE('fl-ocr-prog').hidden = true;
    flSet('fl-add-state', '');
  }
}
function flMode(m) {
  rkFl.mode = (m === 'replace') ? 'replace' : 'merge';
  flE('fl-mode-merge').classList.toggle('on', rkFl.mode === 'merge');
  flE('fl-mode-replace').classList.toggle('on', rkFl.mode === 'replace');
}
function flParseRows(text) {
  var out = [], lines = String(text || '').replace(/\r/g, '').split('\n'), i;
  for (i = 0; i < lines.length; i++) {
    var line = lines[i].trim();
    if (!line) continue;
    if (/^(#|\/\/)/.test(line)) continue;
    if (i === 0 && /차량\s*번호|차번|plate|vehicle/i.test(line) && /운전|기사|driver/i.test(line)) continue;
    var cells = line.split(/\t|,|;/).map(function (s) { return String(s).replace(/^"|"$/g, '').trim(); });
    var no = flPlate(String(cells[0] || '').replace(/^\uFEFF/, ''));
    if (!no || /^차량/.test(cells[0] || '')) continue;
    out.push({ no: no, model: (cells[1] || '').slice(0, 40), driver: (cells[2] || '').slice(0, 20), phone: (cells[3] || '').replace(/[^0-9+\-]/g, '').slice(0, 20), memo: (cells[4] || '').slice(0, 80) });
  }
  return out;
}
function flBulkFile(input) {
  var f = input && input.files && input.files[0];
  if (!f) return;
  var fr = new FileReader();
  fr.onload = function () {
    var buf = fr.result, txt = '';
    try { txt = new TextDecoder('utf-8', { fatal: false }).decode(buf); } catch (e) { txt = ''; }
    if (!txt || txt.indexOf('\uFFFD') >= 0) {
      try { txt = new TextDecoder('euc-kr').decode(buf); } catch (e2) {}
    }
    if (flE('fl-bulk-text')) flE('fl-bulk-text').value = txt;
    var n = flParseRows(txt).length;
    flSet('fl-bulk-state', ' ' + f.name + ' — ' + n + '대를 읽었습니다. [ 일괄 등록]을 눌러 주세요.');
  };
  try { fr.readAsArrayBuffer(f); } catch (e) { fr.readAsText(f, 'utf-8'); }
}
function flConfirmTwice(btn, key, msg, fn) {
  if (rkFl.askKey === key && Date.now() - rkFl.askAt < 6000) {
    rkFl.askKey = ''; rkFl.askAt = 0;
    if (btn && btn._lbl) btn.textContent = btn._lbl;
    fn();
    return;
  }
  rkFl.askKey = key; rkFl.askAt = Date.now();
  if (btn) { if (!btn._lbl) btn._lbl = btn.textContent; btn.textContent = ' 한 번 더 누르면 실행'; }
  try { setToast(msg); } catch (e) {}
  setTimeout(function () {
    if (rkFl.askKey === key) { rkFl.askKey = ''; rkFl.askAt = 0; if (btn && btn._lbl) btn.textContent = btn._lbl; }
  }, 6000);
}
function flBulkRun(btn) {
  if (!rkFl.token) { flSet('fl-bulk-state', '회사 공간을 먼저 열어 주세요.', true); return; }
  var rows = flParseRows(flE('fl-bulk-text') ? flE('fl-bulk-text').value : '');
  if (!rows.length) { flSet('fl-bulk-state', '차량번호가 들어 있는 줄이 없습니다. 예) 00가0000, 5톤 메가트럭, 홍길동, 010-0000-0000', true); return; }
  if (rows.length > RK_FL_MAX) { rows = rows.slice(0, RK_FL_MAX); }
  if (rkFl.mode === 'replace') {
    flConfirmTwice(btn, 'bulk-replace', '서버 목록을 이 ' + rows.length + '대로 전부 바꿉니다. 한 번 더 누르면 실행됩니다.', function () { flBulkGo(rows); });
    return;
  }
  flBulkGo(rows);
}
function flBulkGo(rows) {
  if (rkFl.busy) return;
  rkFl.busy = true;
  var t0 = Date.now();
  flSet('fl-bulk-state', ' ' + rows.length + '대를 서버에 올리는 중…');
  flApi('/api/fleet/vehicles', { token: rkFl.token, action: 'import', rows: rows, mode: rkFl.mode }).then(function (res) {
    rkFl.busy = false;
    if (!res.ok) { flSet('fl-bulk-state', flErrMsg(res.data.error), true); return; }
    rkFl.vehicles = res.data.vehicles || [];
    rkFl.updated = res.data.updated_at || flNow();
    flCachePut();
    flPaintHead();
    flRender();
    var sec = ((Date.now() - t0) / 1000).toFixed(1);
    flSet('fl-bulk-state', ' ' + res.data.count + '대 저장 완료 — 새로 ' + res.data.added + '대 · 갱신 ' + res.data.updated + '대 (' + sec + '초)');
    if (flE('fl-bulk-text')) flE('fl-bulk-text').value = '';
    try { setToast(' 차량 ' + res.data.count + '대를 서버에 저장했습니다.'); } catch (e) {}
  });
}
function flBulkClear() {
  if (flE('fl-bulk-text')) flE('fl-bulk-text').value = '';
  if (flE('fl-bulk-file')) flE('fl-bulk-file').value = '';
  flSet('fl-bulk-state', '');
}
function flTemplate() {
  var csv = '\uFEFF차량번호,차종/톤수,운전자명,연락처\n00가0000,5톤 메가트럭,홍길동,010-0000-0000\n서울01가1234,11톤 카고,홍길동,010-0000-0000\n';
  try {
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '렉카연대_법인차량_등록양식.csv';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { try { URL.revokeObjectURL(a.href); } catch (e) {} }, 3000);
    flSet('fl-bulk-state', ' 양식 CSV를 내려받았습니다. 엑셀에서 채워 다시 올려 주세요.');
  } catch (e) { flSet('fl-bulk-state', '이 브라우저에서는 파일 저장이 안 됩니다. 위 칸에 직접 붙여넣어 주세요.', true); }
}
function flAddSave() {
  if (!rkFl.token) return;
  var no = flPlate(flE('fl-add-no').value);
  if (!no) { flSet('fl-add-state', '차량번호를 넣어 주세요. ( 등록증·번호판 사진으로 자동 입력할 수도 있어요)', true); return; }
  var row = {
    no: no,
    model: String(flE('fl-add-model').value || '').trim(),
    driver: String(flE('fl-add-driver').value || '').trim(),
    phone: String(flE('fl-add-phone').value || '').trim(),
    manager: String((flE('fl-add-mgr') || {}).value || '').trim() || rkFl.manager,
    manager_phone: String((flE('fl-add-mgrp') || {}).value || '').trim() || rkFl.managerPhone,
    memo: String((flE('fl-add-memo') || {}).value || '').trim()
  };
  if (rkFl.busy) return;
  rkFl.busy = true;
  flSet('fl-add-state', '저장 중…');
  flApi('/api/fleet/vehicles', { token: rkFl.token, action: 'import', rows: [row], mode: 'merge' }).then(function (res) {
    if (!res.ok) { rkFl.busy = false; flSet('fl-add-state', flErrMsg(res.data.error), true); return; }
    rkFl.vehicles = res.data.vehicles || [];
    rkFl.updated = res.data.updated_at || flNow();
    flCachePut(); flPaintHead(); flRender();
    /* v517 — 등록증 + 4면 사진을 슬롯마다 서버에 따로 올린다 */
    var up = [];
    ['doc', 'front', 'rear', 'left', 'right'].forEach(function (sl) {
      if (rkFl.addPhotos[sl]) up.push({slot: sl, data: rkFl.addPhotos[sl]});
    });
    var i = 0;
    function next() {
      if (i >= up.length) {
        rkFl.busy = false;
        flSet('fl-add-state', ' ' + no + ' 저장했습니다.' + (up.length ? ' 사진 ' + up.length + '장도 함께 보관했습니다.' : '') + ' (전체 ' + res.data.count + '대)');
        try { setToast(' ' + no + ' 차량을 저장했습니다.'); } catch (e) {}
        flAddReset();
        return;
      }
      var p = up[i++];
      flSet('fl-add-state', ' 사진 ' + i + '/' + up.length + ' 올리는 중…');
      var body = { token: rkFl.token, action: 'photo', no: no };
      body[p.slot] = p.data;
      flApi('/api/fleet/vehicles', body).then(function (pr) {
        if (!pr.ok) flSet('fl-add-state', '사진은 올리지 못했습니다 (' + (pr.data.error || '') + ') — 차량 정보는 저장됐습니다.', true);
        next();
      });
    }
    next();
  });
}
function flAddReset() {
  ['fl-add-no', 'fl-add-model', 'fl-add-driver', 'fl-add-phone', 'fl-add-memo',
   'fl-add-mgr', 'fl-add-mgrp'].forEach(function (id) { if (flE(id)) flE(id).value = ''; });
  rkFl.addPhotos = {doc: '', front: '', rear: '', left: '', right: ''};
  flPaintAddPhotos();
  flPaintProfile();
}
function flPhotoPick(slot, from) {
  var el = flE('fl-ph-' + slot + '-' + (from === 'gal' ? 'gal' : 'cam'));
  if (!el) return;
  try { el.value = ''; } catch (e) {}
  try { el.click(); } catch (e) { try { el.dispatchEvent(new MouseEvent('click')); } catch (e2) {} }
  var lbl = FL_PH_LABEL[slot] || '차량';
  try { setToast(from === 'gal' ? (' 갤러리에서 ' + lbl + ' 사진을 골라 주세요.') : (' 카메라로 ' + lbl + ' 사진을 찍어 주세요.')); } catch (e) {}
}
function flPhotoFile(input, slot) {
  var f = input && input.files && input.files[0];
  try { if (input) input.value = ''; } catch (e) {}
  if (!f) return;
  flSet('fl-add-state', ' 사진을 준비하는 중…');
  flPhotoShrink(f, function (url) {
    if (!url) { flSet('fl-add-state', '사진을 넣지 못했습니다. 다른 사진으로 다시 해 주세요.', true); return; }
    /* v517 — 이미 등록된 차량에 사진만 추가/교체(차량 상세의  버튼) */
    if (rkFl.photoTarget) {
      var tno = rkFl.photoTarget;
      rkFl.photoTarget = '';
      var body = { token: rkFl.token, action: 'photo', no: tno };
      body[slot] = url;
      flSet('fl-veh-state', ' ' + (FL_PH_LABEL[slot] || '차량') + ' 사진을 올리는 중…');
      flApi('/api/fleet/vehicles', body).then(function (pr) {
        if (!pr.ok) { flSet('fl-veh-state', '사진을 올리지 못했습니다 (' + (pr.data.error || '') + ')', true); return; }
        var ii, vv = null;
        for (ii = 0; ii < rkFl.vehicles.length; ii++) { if (flPlate(rkFl.vehicles[ii].no) === flPlate(tno)) { vv = rkFl.vehicles[ii]; break; } }
        if (vv) vv['photo_' + slot] = 1;
        flSet('fl-veh-state', ' ' + (FL_PH_LABEL[slot] || '차량') + ' 사진을 회사 공간에 보관했습니다.');
        flVehPhotos(tno);
        flVehPhotoEditPaint();
        try { setToast(' ' + tno + ' ' + (FL_PH_LABEL[slot] || '사진') + ' 저장 완료'); } catch (e) {}
      });
      return;
    }
    rkFl.addPhotos[slot] = url;
    flPaintAddPhotos();
    flSet('fl-add-state', ' ' + (FL_PH_LABEL[slot] || '차량') + ' 사진을 넣었어요. [ 차량 저장]을 누르면 서버에 함께 보관합니다.');
    /* 등록증·전면(번호판) 사진이면 차량번호를 저절로 한 번 읽어 본다 */
    if ((slot === 'doc' || slot === 'front') && flE('fl-add-no') && !String(flE('fl-add-no').value || '').trim()) {
      try { flOcrRunFile(f); } catch (eOc) {}
    }
  });
}
var FL_PH_LABEL = {doc: '자동차등록증', front: '전면(번호판)', rear: '후면', left: '좌측면', right: '우측면'};
function flPaintAddPhotos() {
  var cnt = 0;
  ['doc', 'front', 'rear', 'left', 'right'].forEach(function (slot) {
    var host = flE('fl-slot-' + slot);
    if (!host) return;
    var u = rkFl.addPhotos[slot];
    if (u) cnt++;
    host.innerHTML = u
      ? ('<img src="' + u + '" alt="' + (FL_PH_LABEL[slot] || '') + ' 사진"><button type="button" class="fsl-del" onclick="flPhotoDel(\'' + slot + '\')" aria-label="사진 빼기"><svg class="rk-ico" width="10" height="10" aria-hidden="true" focusable="false"><use href="#i-x"/></svg></button>')
      : '<span>사진 없음</span>';
  });
  if (flE('fl-add-phn')) flE('fl-add-phn').textContent = cnt + '/5';
}
function flPhotoDel(slot) {
  rkFl.addPhotos[slot] = '';
  flPaintAddPhotos();
}
function flOcrPick(from) {
  var el = flE(from === 'gal' ? 'fl-ocr-gal' : 'fl-ocr-cam');
  if (!el) return;
  try { el.value = ''; } catch (e) {}
  try { el.click(); } catch (e) { try { el.dispatchEvent(new MouseEvent('click')); } catch (e2) {} }
  try { setToast(from === 'gal' ? ' 갤러리에서 자동차등록증이나 번호판 사진을 골라 주세요.' : ' 자동차등록증이나 번호판이 잘 보이게 찍어 주세요.'); } catch (e) {}
}
function flOcrProg(pct, msg) {
  var box = flE('fl-ocr-prog'), bar = flE('fl-ocr-bar'), tx = flE('fl-ocr-txt');
  if (box) box.hidden = false;
  if (bar) bar.style.width = Math.max(0, Math.min(100, pct)) + '%';
  if (tx) tx.textContent = msg || ('번호판 읽는 중… ' + Math.round(pct) + '%');
}
function flOcrFile(input) {
  var f = input && input.files && input.files[0];
  try { if (input) input.value = ''; } catch (e) {}
  if (!f) return;
  flOcrRunFile(f);
}
function flOcrRunFile(f) {
  if (!f) return;
  if (rkFl.ocrBusy) { try { setToast('지금 번호를 읽고 있어요. 잠시만 기다려 주세요.'); } catch (e) {} return; }
  rkFl.ocrBusy = true;
  flOcrProg(3, ' 사진을 준비하고 있어요… 3%');
  var end = function () { rkFl.ocrBusy = false; };
  var fail = function (why) {
    end();
    if (flE('fl-ocr-prog')) flE('fl-ocr-prog').hidden = true;
    flSet('fl-add-state', why === 'mini'
      ? '이 화면(미니앱)에서는 사진 자동 읽기가 막혀 있어요. 차량번호를 직접 넣어 주세요.'
      : '번호를 읽지 못했어요. 번호판이 크게 보이게 다시 찍거나 직접 입력해 주세요. (등록증 사진도 됩니다)', true);
  };
  rkOcrShrink(f, function (img) {
    flOcrProg(8, '번호 읽는 프로그램을 준비하고 있어요…');
    rkOcrLoad(function (err) {
      if (err) { fail(err); return; }
      var run = null;
      try {
        run = Tesseract.recognize(img, 'kor+eng', {
          logger: function (m) {
            var st = String((m && m.status) || ''), pr = (m && typeof m.progress === 'number') ? m.progress : 0;
            if (/recognizing/i.test(st)) flOcrProg(26 + pr * 71, '번호판 글자를 읽는 중… ' + Math.round(26 + pr * 71) + '%');
            else if (/traineddata|language/i.test(st)) flOcrProg(16, '한글 인식 자료를 준비하고 있어요…');
          }
        });
      } catch (e) { fail('net'); return; }
      if (!run || !run.then) { fail('net'); return; }
      run.then(function (r) {
        end();
        var text = (r && r.data && r.data.text) || '';
        var lines = String(text).replace(/\r/g, '').split(/\n+/)
          .filter(function (x) { return /등록번호|차량번호|차\s*번|번호판/.test(x); }).join(' ');
        var plate = flPlate(rkPlateOf(lines) || rkPlateOf(text));
        flOcrProg(100, ' 다 읽었어요');
        setTimeout(function () { if (flE('fl-ocr-prog')) flE('fl-ocr-prog').hidden = true; }, 900);
        if (plate) {
          if (flE('fl-add-no')) flE('fl-add-no').value = plate;
          var model = rkCarWordOf(text);
          if (model && flE('fl-add-model') && !flE('fl-add-model').value) flE('fl-add-model').value = model;
          flSet('fl-add-state', ' 차량번호 ‘' + plate + '’를 읽어 채웠습니다. 확인하고 [ 차량 저장]을 눌러 주세요.');
          try { setToast(' 번호판에서 ‘' + plate + '’를 읽었습니다.'); } catch (e) {}
        } else {
          flSet('fl-add-state', '번호판 글자를 찾지 못했어요. 번호판이 크게 보이게 다시 찍거나 직접 입력해 주세요.', true);
        }
      }).catch(function () { fail('net'); });
    });
  });
}
function flVehPhotos(no) {
  var host = flE('fl-v-photos');
  if (!host) return;
  host.innerHTML = '';
  if (!rkFl.token || !no) return;
  var tries = 0;
  function load() {
    flApi('/api/fleet/vehicles', { token: rkFl.token, action: 'photo_get', no: no }).then(function (res) {
      if (!res.ok) return;
      var d = res.data || {}, html = '';
      if (d.doc) html += '<img src="' + d.doc + '" alt="자동차등록증 사진" title="자동차등록증">';
      if (d.front) html += '<img src="' + d.front + '" alt="전면 사진" title="전면 (번호판)">';
      if (d.rear) html += '<img src="' + d.rear + '" alt="후면 사진" title="후면">';
      if (d.left) html += '<img src="' + d.left + '" alt="좌측면 사진" title="좌측면">';
      if (d.right) html += '<img src="' + d.right + '" alt="우측면 사진" title="우측면">';
      if (d.side && !d.left && !d.right) html += '<img src="' + d.side + '" alt="측면 사진" title="측면">';
      host.innerHTML = html;
      /* 서버 저장 직후에는 사진이 늦게 보일 수 있어 한 번 더 확인한다 */
      if (!html && tries++ < 1) setTimeout(load, 1500);
    });
  }
  load();
}
var RK_FL_INC = 'rk_fl_inc_v1';
var RK_FL_LINKSHOW = {};
function openFleetMap() {
  rkFl.wantMap = true;
  try { if (document.body.classList.contains('bf-panel-open')) toggleBelowFold(false); } catch (e0) {}
  return openFleet('map');
}
function flMapOpen() {
  rkFl.wantMap = true;
  if (!rkFl.token) {
    flView('login');
    flSet('fl-state', '회사 코드와 PIN을 넣으면 우리 회사 소속 기사 관제가 열립니다.', true);
    return false;
  }
  flView('map');
  flMapRefresh(true);
  flMapTimer();
  return true;
}
function flMapTimer() {
  flMapStop();
  rkFl.mapTimer = setInterval(function () {
    var box = flE('fl-map');
    if (box && !box.hidden) flMapRefresh(false);
  }, 20000);
}
function flMapStop() { if (rkFl.mapTimer) { try { clearInterval(rkFl.mapTimer); } catch (e) {} rkFl.mapTimer = 0; } }
function flMapZoom(forceOn) {
  var box = flE('flm-map');
  if (!box) return false;
  rkFl.mFull = (typeof forceOn === 'boolean') ? !!forceOn : !rkFl.mFull;
  box.classList.toggle('full', rkFl.mFull);
  var tip = box.querySelector('.flm-maptip');
  if (tip) tip.textContent = rkFl.mFull ? ' 다시 누르면 원래 화면' : ' 지도를 누르면 전체화면';
  setTimeout(function () { try { if (rkFl.mLeaf) rkFl.mLeaf.invalidateSize(); } catch (e) {} }, 140);
  return true;
}
function flMapTap() {
  flMapZoom();
  try { setToast(rkFl.mFull ? ' 소속 기사 관제 지도 — 전체화면. 다시 누르면 원래 화면으로 돌아갑니다.' : ' 소속 기사 관제 지도 — 원래 화면으로 돌아왔어요.'); } catch (e) {}
}
function rkMapFullExit() {
  var did = false;
  /* v533 — 전국 관제 지도 전체화면이 먼저 */
  try {
    if (typeof rkMapFs !== 'undefined' && rkMapFs.on) { rkMapFs.fromPop = true; dspMapFull(false); rkMapFs.fromPop = false; rkMapFs.pushed = false; try { if (typeof rkHistForget === 'function') rkHistForget('dsp-mapfs'); } catch (eFr) {} did = true; }
  } catch (eFs) {}
  try {
    var dsh = document.getElementById('dsp-sheet');
    if (dsh && !dsh.hidden && dsh.classList.contains('full')) { dspZoom(false); did = true; }
  } catch (e0) {}
  try {
    if (typeof rkFl !== 'undefined' && rkFl && rkFl.mFull) { flMapZoom(false); did = true; }
  } catch (e1) {}
  return did;
}
function flMapClose() { flMapStop(); flView('main'); }
function flMapMore() { rkFl.mShow += 40; flMapRender(); }
function flMapRefresh(loud) {
  if (!rkFl.token) return;
  if (rkFl.mapBusy) return;
  rkFl.mapBusy = true;
  if (loud) flSet('flm-state', '위치를 받아오는 중…');
  flMapApi('/api/fleet-loc', { token: rkFl.token, action: 'list' }).then(function (res) {
    rkFl.mapBusy = false;
    if (!res.ok) {
      if (res.data.error === 'bad_session') {
        flSessClear(); rkFl.token = '';
        flView('login');
        flSet('fl-state', '회사 공간 연결이 끝났습니다. PIN을 다시 넣어 주세요.', true);
        return;
      }
      flSet('flm-state', flErrMsg(res.data.error), true);
      return;
    }
    rkFl.map = res.data || { items: [], count: 0, on: 0, off: 0 };
    flMapRender();
    if (flE('flm-upd')) flE('flm-upd').textContent = '수신 ' + (res.data.on || 0) + ' / 전체 ' + (res.data.count || 0) + ' · ' + flNow();
    flSet('flm-state', loud ? (' ' + (res.data.count || 0) + '대 · 수신 ' + (res.data.on || 0) + ' · 꺼둠 ' + (res.data.off || 0)) : '');
  });
}
function flmItem(no) {
  var a = (rkFl.map && rkFl.map.items) || [], key = flPlate(no), i;
  for (i = 0; i < a.length; i++) { if (flPlate(a[i].no) === key) return a[i]; }
  return null;
}
function flmJs(no) { return String(no == null ? '' : no).replace(/[\\'"<>&]/g, '').slice(0, 16); }
function flmAge(it) {
  if (!it || it.at === '' || it.at == null) return '위치 없음';
  var m = it.age_min;
  if (m == null) return it.at;
  if (m <= 0) return '방금 수신';
  if (m < 60) return m + '분 전';
  return Math.floor(m / 60) + '시간 전';
}
function flMapRender() {
  var host = flE('flm-list');
  if (!host) return;
  var all = (rkFl.map && rkFl.map.items) || [];
  var q = String((flE('flm-q') && flE('flm-q').value) || '').replace(/\s+/g, '').toUpperCase();
  var list = all.filter(function (it) {
    if (!q) return true;
    return (flNorm(it.no) + flNorm(it.driver) + flNorm(it.phone) + flNorm(it.model)).indexOf(q) >= 0;
  });
  var onN = 0, offN = 0;
  all.forEach(function (it) { if (it.on) onN++; else offN++; });
  var sum = flE('flm-sum');
  if (sum) {
    sum.innerHTML = '<i class="on"> 수신 ' + onN + '</i><i class="off"> 꺼둠 ' + offN + '</i><i> 전체 ' + all.length + '대</i>'
      + (q ? '<i> 검색 ' + list.length + '</i>' : '');
  }
  if (!all.length) {
    host.innerHTML = '<div class="flm-empty">아직 등록된 차량이 없습니다.<br><b>← 차량 목록</b>에서 <b> 여러 대 한 번에 등록</b>으로 수백 대도 한 번에 올릴 수 있어요.</div>';
    if (flE('flm-more')) flE('flm-more').hidden = true;
    flMapPaint();
    return;
  }
  var show = Math.min(list.length, rkFl.mShow), html = '', i, it;
  for (i = 0; i < show; i++) {
    it = list[i];
    var no = flmJs(it.no);
    var st = it.on ? 'on' : (it.loc_on ? 'off' : 'off');
    var stTx = it.on ? (' ' + flmAge(it)) : (it.loc_on ? (' ' + flmAge(it)) : ' 꺼둠');
    var info = [it.driver ? '기사 ' + it.driver : '', it.phone || '', it.model || ''].filter(Boolean).join(' · ');
    var locTx = it.lat != null
      ? (' 위도 ' + Number(it.lat).toFixed(5) + ' · 경도 ' + Number(it.lng).toFixed(5))
      : ' 아직 위치를 받지 못했습니다';
    html += '<div class="flm-card' + (it.on ? ' on' : '') + '">'
      + '<div class="flm-top"><b>' + custEsc(it.no) + '</b><span class="flm-st ' + st + '">' + stTx + '</span></div>'
      + '<div class="flm-info">' + custEsc(info || '운전자·연락처 미등록') + '</div>'
      + '<div class="flm-loc">' + custEsc(locTx) + (it.at ? ' <span style="font-weight:600;color:#94a3b8;">(' + custEsc(it.at) + ')</span>' : '') + '</div>'
      + '<div class="flm-row">'
      + '<button type="button" class="flm-btn em" onclick="flmEmerg(\'' + no + '\')"> 이 위치로 긴급출동</button>'
      + '<button type="button" class="flm-btn" onclick="flmCall(\'' + no + '\')"> 기사 통화</button>'
      + '<button type="button" class="flm-btn" onclick="flmAskLoc(\'' + no + '\')"> 위치·사진 요청</button>'
      + '</div><div class="flm-row">'
      + '<button type="button" class="flm-btn map" onclick="flmNearby(\'' + no + '\')"> 근처 공업사·병원</button>'
      + '<button type="button" class="flm-btn" onclick="flmRecToggle(\'' + no + '\')"> 사고·정산 기록</button>'
      + '<button type="button" class="flm-sw' + (it.loc_on ? ' on' : '') + '" onclick="flmToggle(\'' + no + '\',' + (it.loc_on ? 0 : 1) + ')" aria-pressed="' + (it.loc_on ? 'true' : 'false') + '"><i></i>위치 ' + (it.loc_on ? 'ON' : 'OFF') + '</button>'
      + '</div>';
    if (it.link && RK_FL_LINKSHOW[flPlate(it.no)]) {
      html += '<div class="flm-linkbox"><b> ' + custEsc(it.no) + ' 기사 전용 위치공유 링크 (문자로 보내세요)</b>' + custEsc(it.link) + '</div>';
    }
    if (rkFl.recNo === it.no) html += flmRecHtml(it);
    html += '</div>';
  }
  host.innerHTML = html;
  if (flE('flm-more')) {
    flE('flm-more').hidden = (list.length <= show);
    flE('flm-more').textContent = '더 보기 (' + (list.length - show) + '대 남음)';
  }
  flMapPaint();
}
function flMapPaint() {
  var host = flE('flm-map');
  if (!host) return;
  try {
    dspLeaflet(function (ok) {
      var msg = flE('flm-mapmsg');
      if (!ok) { if (msg) msg.textContent = '지도는 인터넷이 연결되면 표시됩니다. 아래 명단에서 위치를 확인하세요.'; return; }
      var L = window.L;
      if (!L) return;
      if (msg) { try { msg.parentNode.removeChild(msg); } catch (e) {} }
      if (!rkFl.mLeaf) {
        rkFl.mLeaf = L.map(host, { zoomControl: true, attributionControl: false }).setView([36.4, 127.8], 7);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18 }).addTo(rkFl.mLeaf);
        /* v518 — 지도 배경 터치 = 전체화면 토글(차량 핀은 popup이 먼저 받는다) */
        try { rkFl.mLeaf.on('click', function () { flMapTap(); }); } catch (eCk2) {}
      }
      try { if (rkFl.mFull && !host.classList.contains('full')) flMapZoom(true); } catch (eFz) {}
      try { if (!host.querySelector('.flm-maptip')) { var tp = document.createElement('span'); tp.className = 'flm-maptip'; tp.textContent = rkFl.mFull ? ' 다시 누르면 원래 화면' : ' 지도를 누르면 전체화면'; host.appendChild(tp); } } catch (eTp) {}
      if (rkFl.mLayer) rkFl.mLayer.clearLayers();
      else rkFl.mLayer = L.layerGroup().addTo(rkFl.mLeaf);
      var pts = [], a = (rkFl.map && rkFl.map.items) || [], i;
      for (i = 0; i < a.length; i++) {
        var it = a[i];
        if (it.lat == null || it.lng == null) continue;
        var la = Number(it.lat), lo = Number(it.lng);
        if (!isFinite(la) || !isFinite(lo)) continue;
        pts.push([la, lo]);
        L.circleMarker([la, lo], {
          radius: it.on ? 8 : 6, weight: 2,
          color: it.on ? '#15803d' : '#b91c1c',
          fillColor: it.on ? '#22c55e' : '#f87171', fillOpacity: it.on ? 0.95 : 0.6
        }).bindPopup('<b>' + custEsc(it.no) + '</b><br>' + custEsc([it.driver, it.model].filter(Boolean).join(' · ')) + '<br>' + custEsc(flmAge(it)))
          .addTo(rkFl.mLayer);
      }
      try { rkFl.mLeaf.invalidateSize(); } catch (e2) {}
      if (pts.length) { try { rkFl.mLeaf.fitBounds(pts, { padding: [26, 26], maxZoom: 13 }); } catch (e3) {} }
    });
  } catch (e4) {}
}
function flmToggle(no, on) {
  if (!rkFl.token) return;
  flSet('flm-state', (on ? ' ' : ' ') + no + ' 위치공유를 ' + (on ? '켜는' : '끄는') + ' 중…');
  flMapApi('/api/fleet-loc', { token: rkFl.token, action: 'set', no: no, on: on ? 1 : 0 }).then(function (res) {
    if (!res.ok) { flSet('flm-state', flErrMsg(res.data.error), true); return; }
    var it = flmItem(no);
    if (it) { it.loc_on = on ? 1 : 0; it.link = res.data.link || it.link; }
    if (on && res.data.link) {
      RK_FL_LINKSHOW[flPlate(no)] = 1;
      flSet('flm-state', ' ' + no + ' 위치공유 ON — 아래 링크를 기사님께 문자로 보내면 그 폰에서 20초마다 위치가 옵니다.');
    } else {
      flSet('flm-state', ' ' + no + ' 위치공유를 껐습니다. 위치는 더 이상 오지 않습니다.');
    }
    flMapRender();
    try { setToast(on ? (' ' + no + ' 위치공유 ON') : (' ' + no + ' 위치공유 OFF')); } catch (e) {}
  });
}
function flmAskLoc(no) {
  var it = flmItem(no);
  var send = function (link) {
    var tel = String((it && it.phone) || '').replace(/[^0-9]/g, '');
    var body = ' ' + (rkFl.name || '회사') + ' 관제 요청\n'
      + no + ' 기사님, 지금 위치와 현장 사진을 보내 주세요.\n'
      + '아래 링크를 열고 [ 위치공유 ON]을 누르면 20초마다 위치가 관제로 전송됩니다.\n'
      + link + '\n※ 사고·고장이면 바로 1599-4984 로 전화 주세요.';
    try {
      var a = document.createElement('a');
      a.href = 'sms:' + tel + '?body=' + encodeURIComponent(body);
      document.body.appendChild(a); a.click(); a.remove();
      setToast(' ' + (tel || '기사님') + '께 위치·사진 요청 문자 창을 열었습니다. 전송 버튼만 눌러 주세요.');
    } catch (e) {}
  };
  if (it && it.link) { send(it.link); return; }
  flMapApi('/api/fleet-loc', { token: rkFl.token, action: 'link', no: no }).then(function (res) {
    if (!res.ok || !res.data.link) { flSet('flm-state', flErrMsg(res.data.error || 'link'), true); return; }
    if (it) it.link = res.data.link;
    RK_FL_LINKSHOW[flPlate(no)] = 1;
    flMapRender();
    send(res.data.link);
  });
}
function flmCall(no) {
  var it = flmItem(no);
  var tel = String((it && it.phone) || '').replace(/[^0-9+]/g, '');
  if (!tel) { try { setToast(' 기사님 연락처가 없습니다. 차량 정보에서 넣어 주세요.'); } catch (e) {} return; }
  try { location.href = 'tel:' + tel; } catch (e2) {}
}
function flmEmerg(no) {
  var it = flmItem(no);
  if (!it) return;
  try { closeVehShare(); } catch (e0) {}
  flOpenVeh(no);
  var loc = (it.lat != null) ? ('위도 ' + Number(it.lat).toFixed(5) + ' · 경도 ' + Number(it.lng).toFixed(5)) : '';
  if (flE('fl-loc')) flE('fl-loc').value = loc || (it.at ? ('마지막 수신 ' + it.at) : '');
  if (flE('fl-memo')) {
    flE('fl-memo').value = '[ 관제 긴급출동] ' + (it.driver ? it.driver + ' 기사 · ' : '') + (it.model || '')
      + ' — 사고·고장 접수' + (it.at ? ' · 마지막 위치 ' + it.at : ' · 위치 미수신');
  }
  if (it.lat != null) { try { lastLat = Number(it.lat); lastLng = Number(it.lng); } catch (e2) {} }
  rkFl.svc = '구난';
  try { flSvcBuild('fl-svc', RK_FL_SVC, '구난', 'flPickSvc'); } catch (e3) {}
  flSet('fl-veh-state', ' 기사 위치·차량번호·톤수·연락처가 자동으로 채워졌습니다. 확인 후 [ 이 차로 출동 요청]만 누르면 접수됩니다.');
  try { setToast(' ' + no + ' 긴급출동 — 내용을 확인하고 접수 버튼을 눌러 주세요.'); } catch (e4) {}
}
function flmNearby(no) {
  var it = flmItem(no);
  if (!it) return;
  if (it.lat == null) {
    try { setToast(' 이 차의 위치가 아직 없습니다. 먼저 [ 위치·사진 요청]으로 위치를 받아 주세요.'); } catch (e) {}
    return;
  }
  var la = Number(it.lat), lo = Number(it.lng);
  try { lastLat = la; lastLng = lo; } catch (e2) {}
  flMapStop();
  try { closeFleet(); } catch (e3) {}
  setTimeout(function () {
    try {
      var b1 = addBub('ai', ' ' + it.no + ' 기사님 위치 기준으로 가까운 공업사·정비소와 병원을 찾았습니다.');
      if (b1) { nearbyStart(b1, { label: '공업사·정비소', named: '자동차정비', radius: 15000, query: '자동차정비' }); flmNearLinks(b1, '공업사', la, lo); }
      var b2 = addBub('ai', ' 같은 위치 기준 가까운 병원입니다.');
      if (b2) { nearbyStart(b2, { label: '병원', named: '병원', radius: 15000, query: '병원' }); flmNearLinks(b2, '병원', la, lo); }
    } catch (e4) { try { setToast('주변 검색을 열지 못했습니다.'); } catch (e5) {} }
  }, 320);
}
function flmNearLinks(bub, kw, la, lo) {
  if (!bub) return;
  try {
    var d = document.createElement('div');
    d.style.cssText = 'display:flex;gap:6px;margin-top:8px;flex-wrap:wrap;';
    var mk = function (label, href, color) {
      var a = document.createElement('a');
      a.href = href; a.target = '_blank'; a.rel = 'noopener'; a.textContent = label;
      a.style.cssText = 'flex:1 1 30%;padding:9px 6px;border-radius:9px;border:1.4px solid ' + color + ';background:#fff;color:' + color
        + ';font-size:11.5px;font-weight:900;text-align:center;text-decoration:none;';
      return a;
    };
    d.appendChild(mk(' 네이버 지도', 'https://map.naver.com/p/search/' + encodeURIComponent(kw)
      + '?c=' + Number(lo).toFixed(6) + ',' + Number(la).toFixed(6) + ',15', '#03a94f'));
    d.appendChild(mk(' 카카오맵', 'https://map.kakao.com/link/search/' + encodeURIComponent(kw), '#b45309'));
    d.appendChild(mk(' 통합검색', 'https://search.naver.com/search.naver?query=' + encodeURIComponent(kw + ' ' + Number(la).toFixed(4) + ' ' + Number(lo).toFixed(4)), '#1d4ed8'));
    bub.appendChild(d);
  } catch (e) {}
}
function flmIncAll() {
  var all = null;
  try { all = JSON.parse(localStorage.getItem(RK_FL_INC) || '{}'); } catch (e) { all = null; }
  if (!all || typeof all !== 'object') all = {};
  var a = all[rkFl.code];
  return Object.prototype.toString.call(a) === '[object Array]' ? a : [];
}
function flmIncStore(arr) {
  var all = null;
  try { all = JSON.parse(localStorage.getItem(RK_FL_INC) || '{}'); } catch (e) { all = null; }
  if (!all || typeof all !== 'object') all = {};
  all[rkFl.code] = (arr || []).slice(0, 300);
  try { localStorage.setItem(RK_FL_INC, JSON.stringify(all)); return true; } catch (e2) { return false; }
}
function flmRecToggle(no) { rkFl.recNo = (rkFl.recNo === no) ? '' : no; flMapRender(); }
function flmRecHtml(it) {
  var no = flmJs(it.no);
  var recs = flmIncAll().filter(function (r) { return flPlate(r.no) === flPlate(it.no); });
  var h = '<div class="flm-inc"><b style="display:block;font-size:12px;color:#0f172a;"> ' + custEsc(it.no) + ' 사고·정산 기록</b>';
  if (recs.length) {
    h += '<div style="margin-top:4px;">' + recs.map(function (r, i) {
      return '<div style="padding:3px 0;border-bottom:1px dashed #e2e8f0;">· <b>' + custEsc(r.at || '') + '</b> ' + custEsc(r.loc || '') + '<br>' + custEsc(r.memo || '')
        + ' <button type="button" onclick="flmRecDel(' + i + ')" style="border:none;background:none;color:#b91c1c;font-size:10.5px;font-weight:900;cursor:pointer;">삭제</button></div>';
    }).join('') + '</div>';
  } else {
    h += '<div style="margin-top:3px;color:#64748b;">아직 기록이 없습니다.</div>';
  }
  h += '<div style="margin-top:5px;">'
    + '<input id="flm-rec-loc" type="text" maxlength="80" placeholder="위치 (예: 경부선 하행 천안IC 2km 전)" style="width:100%;margin-bottom:4px;padding:7px 8px;border:1px solid #cbd5e1;border-radius:8px;font-family:inherit;font-size:11.5px;">'
    + '<textarea id="flm-rec-memo" rows="2" maxlength="200" placeholder="조치 내용 (예: 크레인 구난 완료 · 견인 25km · 보험 접수)" style="width:100%;padding:7px 8px;border:1px solid #cbd5e1;border-radius:8px;font-family:inherit;font-size:11.5px;"></textarea></div>'
    + '<div class="flm-row"><button type="button" class="flm-btn" onclick="flmRecSave(\'' + no + '\')"> 기록 저장</button>'
    + '<button type="button" class="flm-btn em" onclick="flmEmerg(\'' + no + '\')"> 이 위치로 긴급출동</button></div></div>';
  return h;
}
function flmRecSave(no) {
  if (!no) return;
  var loc = String((flE('flm-rec-loc') || {}).value || '').trim();
  var memo = String((flE('flm-rec-memo') || {}).value || '').trim();
  if (!loc && !memo) { try { setToast('위치나 조치 내용을 적어 주세요.'); } catch (e) {} return; }
  var it = flmItem(no);
  var a = flmIncAll();
  a.unshift({ no: no, at: flNow(), loc: loc || ((it && it.lat != null) ? ('위도 ' + Number(it.lat).toFixed(5) + ' · 경도 ' + Number(it.lng).toFixed(5)) : ''), memo: memo });
  flmIncStore(a);
  flMapRender();
  try { setToast(' ' + no + ' 사고·정산 기록을 저장했습니다.'); } catch (e2) {}
}
function flmRecDel(i) {
  var a = flmIncAll();
  var no = rkFl.recNo;
  var recs = a.filter(function (r) { return flPlate(r.no) === flPlate(no); });
  if (!(i >= 0) || i >= recs.length) return;
  var target = recs[i];
  var idx = a.indexOf(target);
  if (idx >= 0) a.splice(idx, 1);
  flmIncStore(a);
  flMapRender();
}
function flVehPhotoEdit() {
  var host = flE('fl-v-photoedit');
  if (!host || !rkFl.cur) return;
  host.hidden = !host.hidden;
  if (!host.hidden) flVehPhotoEditPaint();
}
function flVehPhotoEditPaint() {
  var host = flE('fl-v-photoedit');
  if (!host || !rkFl.cur) return;
  host.innerHTML = ['doc', 'front', 'rear', 'left', 'right'].map(function (sl) {
    var has = rkFl.cur['photo_' + sl];
    return '<div class="fl-slot"><span class="fsl-ttl">' + (FL_PH_LABEL[sl] || sl) + '</span>'
      + '<div class="fsl-img"><span>' + (has ? '보관됨 ' : '사진 없음') + '</span></div>'
      + '<div class="fsl-btns">'
      + '<button type="button" onclick="flPhotoPickV(\'' + sl + '\',\'cam\')"> 찍기</button>'
      + '<button type="button" onclick="flPhotoPickV(\'' + sl + '\',\'gal\')"> 앨범</button>'
      + '</div></div>';
  }).join('');
}
function flPhotoPickV(slot, from) {
  if (!rkFl.cur || !rkFl.token) return;
  rkFl.photoTarget = flPlate(rkFl.cur.no);
  var el = flE('fl-ph-' + slot + '-' + (from === 'gal' ? 'gal' : 'cam'));
  if (!el) { rkFl.photoTarget = ''; return; }
  try { el.value = ''; } catch (e) {}
  try { el.click(); } catch (e2) { try { el.dispatchEvent(new MouseEvent('click')); } catch (e3) {} }
  try { setToast(from === 'gal' ? (' ' + (FL_PH_LABEL[slot] || '차량') + ' 사진을 골라 주세요.') : (' ' + (FL_PH_LABEL[slot] || '차량') + ' 사진을 찍어 주세요.')); } catch (e4) {}
}
function flOpenVeh(no) {
  var key = flPlate(no), i, v = null;
  for (i = 0; i < rkFl.vehicles.length; i++) { if (flPlate(rkFl.vehicles[i].no) === key) { v = rkFl.vehicles[i]; break; } }
  if (!v) return;
  rkFl.cur = v;
  rkFl.svc = '';
  rkFl.req = null;
  flE('fl-v-no').textContent = v.no;
  flE('fl-v-model').textContent = v.model || '';
  flE('fl-v-driver').value = [v.driver, v.phone].filter(Boolean).join(' · ') || '운전자·연락처 미등록';
  if (flE('fl-v-mgr')) {
    var mgName = v.manager || rkFl.manager || '', mgTel = v.manager_phone || rkFl.managerPhone || '';
    flE('fl-v-mgr').textContent = (mgName || mgTel)
      ? (' 담당자 ' + mgName + (mgTel ? ' · ' + mgTel : '') + ' — 접수·진행·완료를 함께 알립니다')
      : ' 담당자 정보가 없습니다. [← 차량 목록]의  회사 정보에서 넣어 주세요.';
  }
  flVehPhotos(v.no);
  flE('fl-loc').value = '';
  flE('fl-memo').value = '';
  flE('fl-res').hidden = true;
  flSet('fl-veh-state', '');
  flSet('fl-geo-state', '');
  flSvcBuild('fl-svc', RK_FL_SVC, '', 'flPickSvc');
  flView('veh');
}
function flSvcBuild(id, list, cur, fn) {
  var host = flE(id);
  if (!host) return;
  host.innerHTML = list.map(function (s) {
    return '<button type="button" class="fl-chip' + (s === cur ? ' on' : '') + '" onclick="' + fn + '(this)" data-v="' + custEsc(s) + '">' + custEsc(s) + '</button>';
  }).join('');
}
function flPickSvc(btn) {
  var host = btn.parentNode, cs = host.querySelectorAll('.fl-chip'), i;
  for (i = 0; i < cs.length; i++) cs[i].classList.remove('on');
  btn.classList.add('on');
  var v = btn.getAttribute('data-v') || '';
  if (host.id === 'fl-svc') rkFl.svc = v;
  if (host.id === 'fl-d-svc') rkFl.doneSvc = v;
}
function flPickKeys(btn) {
  var host = btn.parentNode, cs = host.querySelectorAll('.fl-chip'), i;
  for (i = 0; i < cs.length; i++) cs[i].classList.remove('on');
  btn.classList.add('on');
  rkFl.doneKeys = btn.getAttribute('data-v') || '';
}
function flGeo() {
  if (!navigator.geolocation) { flSet('fl-geo-state', '이 브라우저에서는 위치를 못 가져옵니다. 주소를 직접 적어 주세요.', true); return; }
  flSet('fl-geo-state', '위치 확인 중…');
  navigator.geolocation.getCurrentPosition(function (pos) {
    var la = pos.coords.latitude, lo = pos.coords.longitude;
    try { lastLat = la.toFixed(6); lastLng = lo.toFixed(6); } catch (e) {}
    rkFl.lat = la; rkFl.lng = lo;
    if (flE('fl-loc')) flE('fl-loc').value = '위도 ' + la.toFixed(5) + ' · 경도 ' + lo.toFixed(5);
    try {
      nearbyReverse(la, lo, 3500, function (j) {
        if (!j) { flSet('fl-geo-state', '위치를 넣었습니다. 지번·도로명을 함께 적으면 배차가 빨라집니다.'); return; }
        var a = j.address || {};
        var parts = [j.city || a.city || a.province || '', j.town || a.town || a.county || a.suburb || a.borough || '', a.road || a.village || a.neighbourhood || ''];
        var txt = parts.filter(Boolean).join(' ').trim();
        if (txt && flE('fl-loc')) flE('fl-loc').value = txt;
        flSet('fl-geo-state', ' 현재 위치를 넣었습니다.');
      });
    } catch (e) {}
  }, function () {
    flSet('fl-geo-state', '위치 권한을 허용해 주세요. 주소를 직접 적어도 됩니다.', true);
  }, { enableHighAccuracy: true, timeout: 9000, maximumAge: 20000 });
}
function flRegionTokens(t) {
  var out = [], src = String(t || ''), i;
  var areas = (typeof REPAIR_AREAS !== 'undefined' && REPAIR_AREAS) ? REPAIR_AREAS : [];
  for (i = 0; i < areas.length; i++) { if (src.indexOf(areas[i]) >= 0) out.push(areas[i]); }
  var m = src.match(/[가-힣]{2,}(?:특별시|광역시|시|군|구)/g) || [];
  for (i = 0; i < m.length; i++) { if (out.indexOf(m[i]) < 0) out.push(m[i]); }
  return out;
}
function flMatchPartners(loc, svc) {
  /* 렉카·견인 업체는 어떤 고장이든 출동할 수 있어 항상 후보에 넣고, 업종별 전문 업체를 함께 본다 */
  var kinds = ['렉카·견인'];
  if (/펑크|타이어/.test(svc)) kinds = kinds.concat(['출장빵꾸', '타이어 매장']);
  else if (/배터리|에어|시동|잠금/.test(svc)) kinds = kinds.concat(['출장정비', '카센터']);
  var toks = flRegionTokens(loc);
  var all = [];
  try { all = rkRegsSorted(rkRegsLoad()); } catch (e) { all = []; }
  var hit = all.filter(function (r) {
    var kOk = !kinds.length;
    if (!kOk) { for (var k = 0; k < kinds.length; k++) { if (r.kind === kinds[k]) { kOk = true; break; } } }
    if (!kOk) return false;
    if (!toks.length) return false;
    var hay = [r.area, r.addr, r.name].join(' ');
    for (var j = 0; j < toks.length; j++) { if (hay.indexOf(toks[j]) >= 0) return true; }
    return false;
  });
  if (!hit.length && typeof RK_PARTNER_SHOPS !== 'undefined') {
    hit = RK_PARTNER_SHOPS.filter(function (s) {
      if (!toks.length) return false;
      var hay = [s.addr, s.area, s.name].join(' ');
      for (var j = 0; j < toks.length; j++) { if (hay.indexOf(toks[j]) >= 0) return true; }
      return false;
    }).slice(0, 2);
  }
  return hit.slice(0, 2);
}
function flSmsBody(v, svc, loc, memo, id) {
  var L = ['[렉카연대 법인차량 출동 요청]'];
  L.push('• 차량: ' + (v ? v.no + (v.model ? ' ' + v.model : '') : ''));
  if (v && v.driver) L.push('• 운전자: ' + v.driver + (v.phone ? ' ' + v.phone : ''));
  L.push('• 고장: ' + (svc || '미정'));
  L.push('• 위치: ' + (loc || '미정'));
  if (memo) L.push('• 메모: ' + memo);
  if (id) L.push('• 접수번호: ' + id);
  L.push('• 회사: ' + (rkFl.name || '') + ' (' + (rkFl.code || '') + ')');
  return L.join(String.fromCharCode(10));
}
function flDispatch() {
  if (!rkFl.cur) { flView('main'); return; }
  var svc = rkFl.svc, loc = String(flE('fl-loc').value || '').trim(), memo = String(flE('fl-memo').value || '').trim();
  if (!svc) { flSet('fl-veh-state', '고장 내용을 하나 골라 주세요.', true); return; }
  if (!loc) { flSet('fl-veh-state', '지금 있는 곳을 적거나 [ 내 위치 넣기]를 눌러 주세요.', true); return; }
  if (rkFl.busy) return;
  rkFl.busy = true;
  flSet('fl-veh-state', ' 출동 요청을 접수하는 중…');
  var code = '';
  try { code = (typeof rkLocCodeAuto === 'function') ? rkLocCodeAuto() : ''; } catch (e) { code = ''; }
  var v = rkFl.cur;
  flApi('/api/fleet/dispatch', {
    token: rkFl.token, vehicle_no: v.no, vehicle_model: v.model, driver: v.driver, phone: v.phone,
    service: svc, symptom: memo, location: loc, lat: rkFl.lat || null, lng: rkFl.lng || null, loc_code: code
  }).then(function (res) {
    rkFl.busy = false;
    if (!res.ok) { flSet('fl-veh-state', flErrMsg(res.data.error), true); return; }
    rkFl.req = { id: res.data.id, at: res.data.at, svc: svc, loc: loc, memo: memo, code: res.data.loc_code || code };
    flSet('fl-veh-state', '');
    var mats = flMatchPartners(loc, svc);
    flE('fl-res').hidden = false;
    flStageStart();          /* v80 — 1차 15km 부터 3분 텀으로 단계·알림을 센다 */
    flE('fl-res-id').textContent = '접수번호 ' + res.data.id + ' · ' + (res.data.at || flNow());
    flE('fl-res-veh').innerHTML = '<b>' + custEsc(v.no + (v.model ? ' ' + v.model : '')) + '</b> · ' + custEsc(svc) + ' · ' + custEsc(loc);
    flE('fl-res-partner').innerHTML = mats.length
      ? (' ' + custEsc(mats[0].name || '등록 업체') + (mats[0].tel ? ' (' + custEsc(mats[0].tel) + ')' : '') + ' — MOU·등록 1순위 안내' + (mats[1] ? ' / ' + custEsc(mats[1].name || '') : ''))
      : (' 렉카연대 상황실 <b>1599-4984</b>에서 배차합니다' + (flRegionTokens(loc).length ? ' (' + custEsc(flRegionTokens(loc)[0]) + ' 지역)' : ''));
    flE('fl-res-saved').innerHTML = ' 우리 서버에 접수 저장됨 · 실시간 위치 코드 <b>' + custEsc(rkFl.req.code || '—') + '</b>';
    var tel = flE('fl-res-tel');
    if (tel) tel.href = 'tel:15994984';
    try { setToast(' ' + v.no + ' 출동 요청 접수 — ' + res.data.id); } catch (e) {}
    try { if (window.__rkStat) window.__rkStat('fleet_dispatch', svc); } catch (e2) {}
  });
}
function flSmsAsk() {
  var v = rkFl.cur;
  if (!v) return;
  var body = flSmsBody(v, (rkFl.req && rkFl.req.svc) || '', (rkFl.req && rkFl.req.loc) || '', (rkFl.req && rkFl.req.memo) || '', (rkFl.req && rkFl.req.id) || '');
  try { rkSmsOpenBlank(body); } catch (e) { try { setToast('문자 문구를 복사하지 못했습니다.'); } catch (e2) {} }
}
function flResLoc() {
  try { openLocTrack(false, 'cust'); } catch (e) { setToast('실시간 출동 위치 창을 열지 못했습니다.'); }
}
function flCallDesk() { try { location.href = 'tel:15994984'; } catch (e) {} }
function flVehDelete(btn) {
  if (!rkFl.cur || !rkFl.token) return;
  var no = rkFl.cur.no;
  flConfirmTwice(btn, 'del-' + no, no + ' 차량을 서버에서 지웁니다. 한 번 더 누르면 실행됩니다.', function () { flVehDeleteGo(no); });
}
function flVehDeleteGo(no) {
  if (rkFl.busy) return;
  rkFl.busy = true;
  flApi('/api/fleet/vehicles', { token: rkFl.token, action: 'delete', no: no }).then(function (res) {
    rkFl.busy = false;
    if (!res.ok) { flSet('fl-veh-state', flErrMsg(res.data.error), true); return; }
    rkFl.vehicles = res.data.vehicles || [];
    rkFl.updated = res.data.updated_at || flNow();
    flCachePut(); flPaintHead(); flRender();
    flView('main');
    try { setToast(' ' + no + ' 차량을 지웠습니다.'); } catch (e) {}
  });
}
function flTrackUrl(code) {
  var base = String(location.origin || '') + String(location.pathname || '/');
  return base + '?track=' + encodeURIComponent(code || '');
}
function flSmsOpen(to, body) {
  var d = String(to || '').replace(/[^0-9]/g, '');
  var url = 'sms:' + d + (body ? '?body=' + encodeURIComponent(body) : '');
  try {
    var a = document.createElement('a');
    a.href = url; a.rel = 'noopener';
    a.style.cssText = 'position:absolute;left:-9999px;top:0;width:1px;height:1px;';
    document.body.appendChild(a); a.click();
    setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); }, 900);
  } catch (e) {}
  try { setToast(d ? (' ' + rkTelLabel(d) + ' 님께 문자 창을 열었어요.') : ' 문자 창을 열었어요.'); } catch (e2) {}
  return true;
}
function flDispatchBody(who) {
  var r = rkFl.req || {}, v = rkFl.cur || {};
  var L = [];
  L.push('[렉카연대 ' + (who === 'driver' ? '출동 접수' : '법인차량 접수') + ']');
  L.push('• 접수번호: ' + (r.id || ''));
  L.push('• 차량: ' + (v.no || '') + (v.model ? ' ' + v.model : ''));
  L.push('• 고장: ' + (r.svc || ''));
  L.push('• 위치: ' + (r.loc || ''));
  if (r.memo) L.push('• 메모: ' + r.memo);
  if (who === 'driver') {
    L.push('• 차량 현재 위치 전송: ' + flTrackUrl(r.code) + ' (링크를 열면 지금 위치가 상황실에 전송됩니다)');
    L.push('• 출동기사 실시간 이동 위치: ' + flTrackUrl(r.code));
  } else {
    L.push('• 출동기사 실시간 이동 위치: ' + flTrackUrl(r.code));
    L.push('• 접수·출동·완료 때마다 다시 알려 드립니다.');
  }
  L.push('• 회사: ' + (rkFl.name || '') + ' (' + (rkFl.code || '') + ')');
  L.push('• 대표 1599-4984 · 상황실 010-4949-1079');
  return L.join(String.fromCharCode(10));
}
function flAdminBody() {
  var r = rkFl.req || {}, v = rkFl.cur || {}, st = rkFl.stage || {};
  var L = [];
  L.push('[렉카연대 관리자 알림]');
  L.push('• ' + (st.needs_admin ? ' 출동기사 수락이 없습니다' : '출동 진행 알림'));
  L.push('• 경과: ' + (st.elapsed_min == null ? 0 : st.elapsed_min) + '분 · ' + (st.stage || 1) + '단계 (' + (st.radius_km || 15) + 'km)');
  L.push('• 접수번호: ' + (r.id || ''));
  L.push('• 회사: ' + (rkFl.name || '') + ' (' + (rkFl.code || '') + ')');
  L.push('• 차량: ' + (v.no || '') + (v.model ? ' ' + v.model : ''));
  L.push('• 기사: ' + ((v.driver || '') + ' ' + (v.phone || '')).trim());
  L.push('• 담당자: ' + ((v.manager || rkFl.manager || '') + ' ' + (v.manager_phone || rkFl.managerPhone || '')).trim());
  L.push('• 고장: ' + (r.svc || '') + ' · 위치: ' + (r.loc || ''));
  L.push('• 이동 위치: ' + flTrackUrl(r.code));
  return L.join(String.fromCharCode(10));
}
function flPaintNotify() {
  var r = rkFl.req || {}, v = rkFl.cur || {};
  var drv = String(v.phone || '').replace(/[^0-9]/g, '');
  var mgr = String(v.manager_phone || rkFl.managerPhone || '').replace(/[^0-9]/g, '');
  var dA = flE('fl-n-driver'), mA = flE('fl-n-mgr'), tA = flE('fl-n-track');
  if (dA) {
    dA.href = 'sms:' + drv + '?body=' + encodeURIComponent(flDispatchBody('driver'));
    dA.textContent = drv ? ' 기사님께 접수 문자' : ' 기사님 연락처가 없어요';
  }
  if (mA) {
    mA.href = 'sms:' + mgr + '?body=' + encodeURIComponent(flDispatchBody('manager'));
    mA.textContent = mgr ? ' 담당자님께 알림' : ' 담당자 연락처가 없어요';
  }
  if (tA) tA.href = flTrackUrl(r.code);
}
function flStagePaint(st) {
  rkFl.stage = st || null;
  var state = st ? (st.state || 'waiting') : 'waiting';
  var stage = st ? (st.stage || 1) : 1;
  var km = st ? (st.radius_km || 15) : 15;
  var el = st && st.elapsed_min != null ? st.elapsed_min : 0;
  var steps = document.querySelectorAll('#fl-steps .fl-step');
  for (var i = 0; i < steps.length; i++) {
    var isNow = (state === 'waiting' && (i + 1) === stage);
    var isDone = (state === 'accepted' || state === 'completed') ? true : ((i + 1) < stage);
    steps[i].className = 'fl-step' + (isNow ? ' on' : (isDone ? ' done' : ''));
  }
  if (flE('fl-st-now')) {
    flE('fl-st-now').textContent = (state === 'accepted' ? ' 출동기사 수락 · ' : (state === 'completed' ? ' 완료 · ' : (el + '분 · ')))
      + (stage + '단계 ' + km + 'km');
  }
  if (flE('fl-st-note')) {
    flE('fl-st-note').textContent = state === 'accepted'
      ? '출동기사님이 수락했습니다. 이제 이동 위치만 확인하면 됩니다.'
      : (state === 'completed' ? '출동이 완료됐습니다. 현장 완료를 등록해 주세요.'
        : (stage === 1
          ? '반경 15km 안 출동기사님께 알림 — 3분 안에 수락이 없으면 25km로 넓힙니다.'
          : (stage === 2
            ? '반경 25km로 넓혔습니다 — 6분이 되면 35km로 한 번 더 넓힙니다.'
            : '반경 35km까지 넓혔습니다 — 수락 전까지 3분 텀으로 사장님께 알립니다.')));
  }
  var al = flE('fl-alert');
  if (al) {
    if (state === 'accepted' || state === 'completed') {
      al.className = 'fl-alert ok';
      al.textContent = state === 'completed' ? ' 출동 완료 — 사장님 알림은 울리지 않습니다.' : ' 출동기사 수락 완료 — 사장님 알림은 울리지 않습니다.';
    } else if (st && st.needs_admin) {
      al.className = 'fl-alert';
      al.textContent = ' ' + (st.elapsed_min || 0) + '분째 수락이 없습니다 — 반경 ' + km + 'km로 넓혔고, 사장님 알림 대상입니다.';
    } else {
      al.className = 'fl-alert ok';
      al.textContent = '출동기사 수락을 기다리고 있어요. 수락되면 사장님 알림은 울리지 않습니다.';
    }
  }
  var ab = flE('fl-n-admin');
  if (ab) {
    var on = !!(st && st.needs_admin);
    ab.classList.toggle('off', !on);
    ab.textContent = on
      ? (' 사장님 알림' + (st.next_alert_min ? ' (' + (st.elapsed_min || 0) + '/' + st.next_alert_min + '분)' : ''))
      : ' 사장님 알림';
  }
  var ac = flE('fl-n-accept');
  if (ac) {
    var acc = !!(st && (st.accepted_at || st.accepted_at === '0' || st.state === 'accepted'));
    ac.textContent = acc ? ' 수락 완료' : ' 출동기사 수락';
    ac.disabled = !!acc;
  }
}
function flStageStart() {
  flStageStop();
  rkFl.lastAdminAt = 0;
  flStagePaint(null);
  flPaintNotify();
  flStageTick();
  rkFl.stageTimer = setInterval(flStageTick, 15000);
}
function flStageStop() {
  if (rkFl.stageTimer) { clearInterval(rkFl.stageTimer); rkFl.stageTimer = 0; }
}
function flStageTick() {
  if (!rkFl.token || !rkFl.req || !rkFl.req.id) return;
  flApi('/api/fleet/dispatch/status', { token: rkFl.token, id: rkFl.req.id }).then(function (res) {
    if (!res.ok) return;
    flStagePaint(res.data);
    if (res.data.new_alerts && res.data.new_alerts.length) {
      try { setToast(' ' + res.data.new_alerts[res.data.new_alerts.length - 1] + '분 — 출동기사 수락이 없어 사장님 알림 시간입니다.'); } catch (e) {}
    }
    if (res.data.state === 'accepted' || res.data.state === 'completed') flStageStop();
    flBoardLoad(true);
  });
}
function flAccept(btn) {
  if (!rkFl.token || !rkFl.req || !rkFl.req.id) return;
  if (btn && btn.disabled) return;
  var who = (rkFl.cur && rkFl.cur.driver) || '';
  flApi('/api/fleet/dispatch/accept', { token: rkFl.token, id: rkFl.req.id, by: who, phone: (rkFl.cur && rkFl.cur.phone) || '' }).then(function (res) {
    if (!res.ok) { try { setToast(flErrMsg(res.data.error)); } catch (e) {} return; }
    flStagePaint(res.data);
    flStageStop();
    try { setToast(' 출동기사 수락으로 기록했습니다. 사장님 알림은 멈춥니다.'); } catch (e2) {}
  });
}
function flStatusSms() {
  var r = rkFl.req || {}, v = rkFl.cur || {}, st = rkFl.stage || {};
  var to = String(v.manager_phone || rkFl.managerPhone || '').replace(/[^0-9]/g, '');
  var stateTxt = st.state === 'completed' ? '완료' : (st.state === 'accepted' ? '출동기사 수락·이동 중' : '배차 진행 중');
  var L = [];
  L.push('[렉카연대 법인차량 진행 알림]');
  L.push('• 접수번호: ' + (r.id || ''));
  L.push('• 상태: ' + stateTxt + ' (' + (st.stage || 1) + '단계 ' + (st.radius_km || 15) + 'km · ' + (st.elapsed_min || 0) + '분 경과)');
  L.push('• 차량: ' + (v.no || '') + (v.model ? ' ' + v.model : ''));
  L.push('• 고장: ' + (r.svc || '') + ' · 위치: ' + (r.loc || ''));
  L.push('• 출동기사 실시간 이동 위치: ' + flTrackUrl(r.code));
  L.push('• 회사: ' + (rkFl.name || ''));
  if (!to) { try { setToast('담당자 연락처가 없습니다. [← 차량 목록]의  회사 정보에 넣어 주세요.'); } catch (e) {} return; }
  flSmsOpen(to, L.join(String.fromCharCode(10)));
}
function flAdminAlert(btn) {
  var st = rkFl.stage || {};
  if (!st.needs_admin) {
    try { setToast('아직 3분이 지나지 않았습니다. 수락이 없으면 3분 뒤부터 사장님 알림을 보냅니다.'); } catch (e) {}
    return;
  }
  var now = Date.now();
  if (rkFl.lastAdminAt && now - rkFl.lastAdminAt < 170000) {
    var left = Math.ceil((170000 - (now - rkFl.lastAdminAt)) / 1000);
    try { setToast('사장님 알림은 3분 텀입니다. ' + left + '초 뒤에 다시 보낼 수 있어요.'); } catch (e2) {}
    return;
  }
  rkFl.lastAdminAt = now;
  rkFl.adminSent = (rkFl.adminSent || 0) + 1;
  flSmsOpen(FL_ADMIN_PHONE, flAdminBody());
}
function flBoardToggle() {
  var box = flE('fl-board');
  if (!box) return;
  rkFl.boardOpen = box.hidden;
  box.hidden = !rkFl.boardOpen;
  var b = flE('fl-board-btn');
  if (b) b.classList.toggle('on', rkFl.boardOpen);
  if (rkFl.boardOpen) flBoardLoad(false);
}
function flBoardLoad(quiet) {
  if (!rkFl.token) return;
  flApi('/api/fleet/dispatch/board', { token: rkFl.token }).then(function (res) {
    if (!res.ok) { if (!quiet) flSet('fl-board-state', flErrMsg(res.data.error), true); return; }
    rkFl.board = res.data.items || [];
    flBoardPaint(res.data);
  });
}
function flBoardPaint(d) {
  var badge = flE('fl-board-badge'), sum = flE('fl-board-sum'), list = flE('fl-board-list');
  var need = (d && d.needs_admin) || 0;
  if (badge) { badge.hidden = !need; badge.textContent = String(need); }
  if (sum) sum.textContent = '출동 ' + ((d && d.count) || 0) + '건 · 미수락/지연 ' + need + '건';
  if (!list) return;
  var items = rkFl.board || [];
  if (!items.length) {
    list.innerHTML = '<div class="fl-empty">지금 진행 중인 법인 출동이 없습니다. 접수된 출동은 여기에서 단계·경과를 조용히 확인하실 수 있습니다.</div>';
    return;
  }
  list.innerHTML = items.map(function (it) {
    var st = it.state === 'accepted' ? ' 수락 ' + (it.accepted_by || '')
      : (it.state === 'completed' ? ' 완료' : (it.elapsed_min + '분 · ' + it.stage + '단계 ' + it.radius_km + 'km'));
    return '<button type="button" class="bd-item' + (it.needs_admin ? ' need' : '') + '" onclick="flBoardPick(\'' + custEsc(String(it.id).replace(/'/g, '')) + '\')">'
      + '<span class="bd-l1">' + (it.needs_admin ? ' ' : '') + custEsc(it.vehicle_no || '') + ' · ' + custEsc(it.service || '') + '</span>'
      + '<span class="bd-l2">' + custEsc(it.company || '') + ' · ' + custEsc(it.driver || '') + ' · ' + st
      + (it.needs_admin ? ' · 사장님 알림 대상' : '') + '</span></button>';
  }).join('');
}
function flBoardPick(id) {
  var items = rkFl.board || [], it = null, i;
  for (i = 0; i < items.length; i++) { if (items[i].id === id) { it = items[i]; break; } }
  if (!it) return;
  var v = null;
  for (i = 0; i < rkFl.vehicles.length; i++) { if (flPlate(rkFl.vehicles[i].no) === flPlate(it.vehicle_no)) { v = rkFl.vehicles[i]; break; } }
  rkFl.cur = v || {no: it.vehicle_no, model: it.vehicle_model, driver: it.driver, phone: it.phone,
                   manager: it.manager, manager_phone: it.manager_phone};
  rkFl.req = {id: it.id, at: it.at, svc: it.service, loc: it.location, memo: it.symptom, code: it.loc_code};
  rkFl.svc = it.service || '';
  flE('fl-v-no').textContent = it.vehicle_no || '';
  flE('fl-v-model').textContent = it.vehicle_model || '';
  flE('fl-v-driver').value = [it.driver, it.phone].filter(Boolean).join(' · ') || '운전자·연락처 미등록';
  if (flE('fl-v-mgr')) {
    flE('fl-v-mgr').textContent = ' 담당자 ' + (it.manager || rkFl.manager || '')
      + (it.manager_phone ? ' · ' + it.manager_phone : '') + ' — 접수·진행·완료를 함께 알립니다';
  }
  flVehPhotos(it.vehicle_no);
  flSvcBuild('fl-svc', RK_FL_SVC, it.service || '', 'flPickSvc');
  flE('fl-loc').value = it.location || '';
  flE('fl-memo').value = it.symptom || '';
  flSet('fl-veh-state', '');
  flSet('fl-geo-state', '');
  flE('fl-res').hidden = false;
  flE('fl-res-id').textContent = '접수번호 ' + it.id + ' · ' + (it.at || '');
  flE('fl-res-veh').innerHTML = '<b>' + custEsc(it.vehicle_no || '') + '</b> · ' + custEsc(it.service || '') + ' · ' + custEsc(it.location || '');
  flE('fl-res-partner').innerHTML = ' 렉카연대 상황실 <b>1599-4984</b>에서 배차합니다';
  flE('fl-res-saved').innerHTML = ' 서버에 접수 저장됨 · 실시간 위치 코드 <b>' + custEsc(it.loc_code || '—') + '</b>';
  flView('veh');
  flStageStart();
  flStagePaint(it);
}
function flDoneOpen() {
  if (!rkFl.cur || !rkFl.req) return;
  rkFl.donePhotos = [];
  rkFl.doneSvc = rkFl.req.svc || '';
  rkFl.doneKeys = '';
  flE('fl-d-no').textContent = rkFl.cur.no;
  flE('fl-d-req').textContent = rkFl.req.id + ' · ' + (rkFl.req.svc || '');
  flE('fl-d-model').value = rkFl.cur.model || '';
  flE('fl-d-driver').value = rkFl.cur.driver || '';
  flE('fl-d-amount').value = '';
  flSvcBuild('fl-d-svc', RK_FL_SVC, rkFl.doneSvc, 'flPickSvc');
  var host = flE('fl-d-keys');
  if (host) host.innerHTML = RK_FL_KEYS.map(function (s) {
    return '<button type="button" class="fl-chip" onclick="flPickKeys(this)" data-v="' + custEsc(s) + '">' + custEsc(s) + '</button>';
  }).join('');
  flDonePaint();
  flSet('fl-d-state', '');
  flView('done');
}
function flDonePaint() {
  var host = flE('fl-d-photos');
  if (host) {
    host.innerHTML = rkFl.donePhotos.map(function (u, i) {
      return '<span class="fl-ph-del"><img src="' + u + '" alt="현장 사진 ' + (i + 1) + '"><button type="button" onclick="flDoneDel(' + i + ')" aria-label="사진 빼기"><svg class="rk-ico" width="10" height="10" aria-hidden="true" focusable="false"><use href="#i-x"/></svg></button></span>';
    }).join('');
  }
  if (flE('fl-d-phn')) flE('fl-d-phn').textContent = rkFl.donePhotos.length + '/3';
}
function flDoneDel(i) {
  rkFl.donePhotos.splice(i, 1);
  flDonePaint();
}
function flDonePick(kind) {
  var el = flE(kind === 'cam' ? 'fl-d-cam' : 'fl-d-gal');
  if (el) el.click();
}
function flDonePhoto(input) {
  var files = input && input.files ? Array.prototype.slice.call(input.files) : [];
  if (!files.length) return;
  var room = 3 - rkFl.donePhotos.length;
  files = files.slice(0, Math.max(0, room));
  if (!files.length) { flSet('fl-d-state', '사진은 3장까지 넣을 수 있습니다.', true); return; }
  var left = files.length;
  files.forEach(function (f) {
    flPhotoShrink(f, function (url) {
      if (url && rkFl.donePhotos.length < 3) rkFl.donePhotos.push(url);
      else if (!url) flSet('fl-d-state', '사진 한 장이 너무 커서 넣지 못했습니다. 다른 사진으로 해 주세요.', true);
      left--;
      if (left <= 0) {
        flDonePaint();
        if (input) { try { input.value = ''; } catch (e) {} }
      }
    });
  });
}
function flPhotoShrink(file, cb) {
  var fr = new FileReader();
  fr.onload = function () {
    var img = new Image();
    img.onload = function () {
      var edge = 640, w = img.width, h = img.height;
      if (Math.max(w, h) > edge) { var r = edge / Math.max(w, h); w = Math.round(w * r); h = Math.round(h * r); }
      try {
        var c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        var u = c.toDataURL('image/jpeg', 0.6);
        cb(u.length <= 150000 ? u : null);
      } catch (e) { cb(null); }
    };
    img.onerror = function () { cb(null); };
    img.src = fr.result;
  };
  fr.onerror = function () { cb(null); };
  try { fr.readAsDataURL(file); } catch (e) { cb(null); }
}
function flDoneRecord() {
  return {
    id: (rkFl.req && rkFl.req.id) || '', at: flNow(),
    vehicle_no: rkFl.cur ? rkFl.cur.no : '', vehicle_model: flE('fl-d-model').value,
    driver: flE('fl-d-driver').value, service: rkFl.doneSvc || (rkFl.req && rkFl.req.svc) || '',
    keys: rkFl.doneKeys, amount_memo: flE('fl-d-amount').value,
    location: (rkFl.req && rkFl.req.loc) || '', photos: rkFl.donePhotos.slice(), code: rkFl.code
  };
}
function flQueueSave(rec) {
  var a = flJson(RK_FL_DONE, []);
  if (!a || a.length === undefined) a = [];
  a.unshift(rec);
  flSaveJson(RK_FL_DONE, a.slice(0, 40));
}
function flDoneSend() {
  if (!rkFl.cur) return;
  if (rkFl.busy) return;
  var rec = flDoneRecord();
  if (!rkFl.doneSvc) { flSet('fl-d-state', '작업 내용을 하나 골라 주세요.', true); return; }
  rkFl.busy = true;
  flSet('fl-d-state', ' 우리 서버에 백업하는 중…');
  flApi('/api/dispatch/complete', {
    token: rkFl.token, dispatch_id: rec.id, vehicle_no: rec.vehicle_no, vehicle_model: rec.vehicle_model,
    driver: rec.driver, service: rec.service, keys: rec.keys, amount_memo: rec.amount_memo,
    location: rec.location, photos: rec.photos
  }).then(function (res) {
    rkFl.busy = false;
    if (!res.ok) {
      flQueueSave(rec);
      flSet('fl-d-state', flErrMsg(res.data.error) + ' — 이 폰에 보관했고, 회사 공간을 다시 열면 저절로 다시 보냅니다.', true);
      return;
    }
    flSet('fl-d-state', ' 서버 백업 완료 · ' + res.data.id + ' · 사진 ' + (res.data.photo_count || 0) + '장 · ' + (res.data.at || flNow()));
    flStageStop();
    try { flStagePaint({state: 'completed', stage: 3, radius_km: 35, elapsed_min: (rkFl.stage && rkFl.stage.elapsed_min) || 0}); } catch (eSc) {}
    try { flBoardLoad(true); } catch (eBl) {}
    flQueueSave({ id: res.data.id, at: res.data.at, vehicle_no: rec.vehicle_no, service: rec.service, keys: rec.keys, saved: true });
    try { setToast(' 현장 완료를 서버에 백업했습니다.'); } catch (e) {}
    try { if (window.__rkStat) window.__rkStat('fleet_done', rec.service); } catch (e2) {}
  });
}
function flDoneFlush() {
  if (!rkFl.token) return;
  var a = flJson(RK_FL_DONE, []);
  if (!a || !a.length) return;
  var pend = a.filter(function (r) { return r && !r.saved; });
  if (!pend.length) return;
  pend.forEach(function (r) {
    flApi('/api/dispatch/complete', {
      token: rkFl.token, dispatch_id: r.id, vehicle_no: r.vehicle_no, vehicle_model: r.vehicle_model,
      driver: r.driver, service: r.service, keys: r.keys, amount_memo: r.amount_memo,
      location: r.location, photos: r.photos || []
    }).then(function (res) {
      if (res.ok) { r.saved = true; flSaveJson(RK_FL_DONE, a.slice(0, 40)); }
    });
  });
}
function rkFleetVoiceAsk(text) {
  var t = String(text || '').replace(/\s+/g, ' ').trim();
  if (!t || t.length > 40) return false;
  if (/법인\s*차량|물류\s*차량|법인·물류|회사\s*차량\s*관리|차량\s*관리\s*탭|법인\s*관리/.test(t) && !/[0-9]{3,4}/.test(t)) {
    openFleet(true);
    try { addBub('ai', ' 법인·물류 차량 관리를 열었습니다. 회사 코드와 PIN으로 들어가면 우리 회사 차량만 보이고, 수백 대를 한 번에 등록할 수 있습니다.'); } catch (e) {}
    try { say('법인 물류 차량 관리를 열었습니다. 회사 코드와 핀으로 들어가 주세요.'); } catch (e2) {}
    return true;
  }
  var m = t.match(/([0-9]{3,4})\s*(?:번)?\s*(?:렉카|레카|출동|견인|구난|긴급|불러|차량|차)/);
  if (!m) return false;
  var tail = m[1];
  var all = flCachedVehicles();
  if (!all.length) return false;
  var hit = all.filter(function (v) { return flDigits(v.no).slice(-4) === tail; });
  if (!hit.length) return false;
  var v = hit[0];
  var s = flSessLoad();
  if (!rkFl.token || !s.token) {
    rkFl.code = s.code || v.code || '';
    rkFl.name = s.name || v.cname || '';
    rkFl.token = s.token || '';
  }
  openFleet(false);
  if (!rkFl.token) {
    if (flE('fl-code')) flE('fl-code').value = v.code || '';
    flView('login');
    try { addBub('ai', ' ' + v.no + ' 차량을 찾았습니다. 회사 코드 ' + (v.code || '') + ' 로 들어가면 바로 출동 요청할 수 있습니다. PIN을 넣어 주세요.'); } catch (e) {}
    try { say('등록된 법인 차량입니다. 회사 핀을 넣어 주세요.'); } catch (e2) {}
    return true;
  }
  if (!rkFl.vehicles.length) {
    rkFl.vehicles = flCacheAll()[rkFl.code] ? (flCacheAll()[rkFl.code].vehicles || []) : [];
  }
  flView('main');
  flPaintHead();
  flRender();
  flOpenVeh(v.no);
  try { addBub('ai', ' ' + v.no + (v.model ? ' ' + v.model : '') + (v.driver ? ' · ' + v.driver : '') + ' 차량입니다.\n고장 내용과 지금 있는 곳을 골라 [ 이 차로 출동 요청]을 눌러 주세요.'); } catch (e) {}
  try { say('등록된 법인 차량 ' + v.no + ' 입니다. 고장 내용과 위치를 넣어 주세요.'); } catch (e3) {}
  try { if (window.__rkStat) window.__rkStat('fleet_voice', tail); } catch (e4) {}
  return true;
}
var RK_REG_KIND_BY_WORD = RK_KIND_MASTER.map(function (p) { return [p[0], p[2]]; });
function prtKindFromText(t) {
  var raw = String(t || '').replace(/\s+/g, ' ').trim();
  var s = raw.replace(/\s+/g, '');
  if (!s) return '';
  for (var k = 0; k < RK_KIND_MASTER.length; k++) {
    if (RK_KIND_MASTER[k][0].replace(/\s+/g, '') === s) return RK_KIND_MASTER[k][0];
  }
  var got = prtKindFrom(s);
  if (got) return got;
  /* 목록에 없는 업종도 엑셀·붙여넣기에 적힌 그대로 살린다 */
  return raw.slice(0, 24);
}
function rkCsvParsePartner(text) {
  var lines = String(text || '').replace(/\r/g, '').split('\n');
  var rows = [], i, j;
  for (i = 0; i < lines.length; i++) {
    var ln = lines[i].trim();
    if (!ln || /^(#|\/\/)/.test(ln)) continue;
    var cells = ln.split(/\t|,|;/).map(function (x) { return String(x).replace(/^"|"$/g, '').trim(); });
    rows.push(cells);
  }
  if (!rows.length) return [];
  var head = rows[0].map(function (x) { return x.replace(/\s+/g, ''); });
  var idx = { name: -1, kind: -1, area: -1, tel: -1, mou: -1, truck: -1, addr: -1, ton: -1 };
  var header = false;
  for (j = 0; j < head.length; j++) {
    var h = head[j];
    if (/상호|업체명|회사명|name/i.test(h) && idx.name < 0) { idx.name = j; header = true; }
    else if (/업종|구분|종류|kind/i.test(h) && idx.kind < 0) { idx.kind = j; header = true; }
    else if (/지역|활동|area/i.test(h) && idx.area < 0) { idx.area = j; header = true; }
    else if (/연락|전화|번호|tel|phone/i.test(h) && idx.tel < 0) { idx.tel = j; header = true; }
    else if (/mou|1순위|우선|협력/i.test(h) && idx.mou < 0) { idx.mou = j; header = true; }
    else if (/차량|차번|truck|plate/i.test(h) && idx.truck < 0) { idx.truck = j; header = true; }
    else if (/주소|addr/i.test(h) && idx.addr < 0) { idx.addr = j; header = true; }
    else if (/톤수|ton/i.test(h) && idx.ton < 0) { idx.ton = j; header = true; }
  }
  if (!header) { idx.name = 0; idx.kind = 1; idx.area = 2; idx.tel = 3; idx.mou = 4; idx.truck = 5; }
  var out = [], seen = {};
  for (i = header ? 1 : 0; i < rows.length; i++) {
    var c = rows[i];
    var name = (idx.name >= 0 ? c[idx.name] : '') || '';
    var tel = (idx.tel >= 0 ? c[idx.tel] : '') || '';
    if (!name) continue;
    if (/업체명|상호/.test(name)) continue;
    var mouRaw = (idx.mou >= 0 ? c[idx.mou] : '') || '';
    var rec = {
      name: name.slice(0, 30),
      kind: prtKindFromText((idx.kind >= 0 ? c[idx.kind] : '') || ''),
      area: ((idx.area >= 0 ? c[idx.area] : '') || '').slice(0, 50),
      tel: tel.replace(/[^0-9+\-]/g, '').slice(0, 20),
      addr: ((idx.addr >= 0 ? c[idx.addr] : '') || '').slice(0, 80),
      ton: ((idx.ton >= 0 ? c[idx.ton] : '') || '').slice(0, 40),
      truck: ((idx.truck >= 0 ? c[idx.truck] : '') || '').replace(/\s+/g, '').slice(0, 16),
      mou: /^(1|y|yes|o|on|||체결|1순위)$/i.test(String(mouRaw).replace(/\s+/g, '')),
      savedAt: (typeof custStamp === 'function') ? custStamp() : flNow()
    };
    var key = (rec.name + '|' + rec.tel).replace(/\s+/g, '');
    if (seen[key]) continue;
    seen[key] = 1;
    try { rkRegsFixKind(rec); } catch (eFix) {}   /* v489 — 적힌 업종·상호를 읽어 우리 분류로 바로잡는다 */
    out.push(rec);
  }
  return out;
}
function rkRegsUpsertMany(recs) {
  var a = rkRegsLoad(), added = 0, upd = 0, i, j;
  for (i = 0; i < recs.length; i++) {
    var r = recs[i], key = String(r.name || r.tel || r.truck || '').replace(/\s+/g, '');
    if (!key) continue;
    var hit = -1;
    for (j = 0; j < a.length; j++) {
      var k2 = String(a[j].name || a[j].tel || a[j].truck || '').replace(/\s+/g, '');
      if (k2 && (k2 === key || (r.tel && a[j].tel && r.tel === a[j].tel))) { hit = j; break; }
    }
    if (hit >= 0) { a[hit] = r; upd++; }
    else { a.push(r); added++; }
    if (a.length >= RK_REGS_MAX) break;
  }
  rkRegsSave(a);
  rkRegsRender();
  return { added: added, updated: upd, total: a.length };
}
function prtBulkToggle() {
  var b = custE('pt-bulk-body');
  if (!b) return;
  b.hidden = !b.hidden;
  var t = custE('pt-bulk-toggle');
  if (t) t.classList.toggle('on', !b.hidden);
}
function prtBulkFile(input) {
  var f = input && input.files && input.files[0];
  if (!f) return;
  var fr = new FileReader();
  prtBulkState(' ' + f.name + ' 읽는 중…');
  fr.onload = function () {
    var buf = fr.result, txt = '';
    try { txt = new TextDecoder('utf-8', { fatal: false }).decode(buf); } catch (e) { txt = ''; }
    if (!txt || txt.indexOf('\uFFFD') >= 0) { try { txt = new TextDecoder('euc-kr').decode(buf); } catch (e2) {} }
    var ta = custE('pt-bulk-text');
    if (ta) ta.value = txt;
    var n = rkCsvParsePartner(txt).length;
    prtBulkState(' ' + f.name + ' — ' + n + '곳을 읽었습니다. [ 일괄 등록]을 눌러 주세요.');
  };
  try { fr.readAsArrayBuffer(f); } catch (e) { fr.readAsText(f, 'utf-8'); }
}
function prtBulkState(msg, err) {
  var e = custE('pt-bulk-state');
  if (!e) return;
  e.textContent = msg || '';
  e.classList.toggle('err', !!err);
}
function prtBulkRun() {
  var ta = custE('pt-bulk-text');
  var recs = rkCsvParsePartner(ta ? ta.value : '');
  if (!recs.length) { prtBulkState('업체 줄이 없습니다. 예) 렉카강남, 렉카·견인, 서울 강남, 010-1234-5678, , 서울88바1234', true); return; }
  var res = rkRegsUpsertMany(recs);
  prtBulkState(' ' + res.total + '곳 저장 — 새로 ' + res.added + '곳 · 갱신 ' + res.updated + '곳 · 전국 공용 목록에 올리는 중…');
  if (ta) ta.value = '';
  try {
    rkSrvPushMany(recs, function (okN, allN) {
      prtBulkState(' ' + res.total + '곳 저장 — 새로 ' + res.added + '곳 · 갱신 ' + res.updated + '곳'
        + (okN ? (' · 전국 공용 목록에 ' + okN + '곳 올림(다른 폰에서도 검색)') : ' · 서버 연결 실패 — 이 폰에는 저장됨'));
    });
  } catch (eSrv) { prtBulkState(' ' + res.total + '곳을 이 폰에 저장했습니다. (서버 연결은 다음에)'); }
  try { setToast(' 출동 업체 ' + res.total + '곳을 등록했습니다.'); } catch (e) {}
  try { if (window.__rkStat) window.__rkStat('partner_bulk', String(res.added)); } catch (e2) {}
}
function prtBulkClear() {
  var ta = custE('pt-bulk-text');
  if (ta) ta.value = '';
  var f = custE('pt-bulk-file');
  if (f) f.value = '';
  prtBulkState('');
}
function prtBulkTemplate() {
  var csv = '\uFEFF상호,업종,지역,연락처,MOU,차량번호\n렉카강남,렉카·견인,서울 강남,010-1234-5678,,서울88바1234\n강남1급공업사,대형 정비,서울 강남,02-555-1234,,';
  try {
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '렉카연대_출동업체_등록양식.csv';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { try { URL.revokeObjectURL(a.href); } catch (e) {} }, 3000);
    prtBulkState(' 양식 CSV를 내려받았습니다. 엑셀에서 채워 다시 올려 주세요.');
  } catch (e) { prtBulkState('이 브라우저에서는 파일 저장이 안 됩니다. 위 칸에 붙여넣어 주세요.', true); }
}
try {
  var rkSrvBoot = function () { try { rkSrvPull(false); } catch (e) {} };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(rkSrvBoot, 900); });
  else setTimeout(rkSrvBoot, 900);
  window.addEventListener('load', function () { setTimeout(rkSrvBoot, 600); });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && (!rkSrv.at || Date.now() - rkSrv.at > 300000)) rkSrvBoot();
  });
  /* v489 — v488 시험 중 이 폰에 남은 테스트 업체(테스트약국·테스트분식·시흥 시온카센터 등)를 한 번만 조용히 정리한다 */
  var rkPurgeBoot = function () {
    try {
      var n = rkRegsPurgeTest();
      try { rkRegsNormalizeKinds(); } catch (eN) {}
      if (n) { try { setToast(' 시험용으로 넣었던 업체 ' + n + '곳을 정리했어요.'); } catch (eT) {} }
      try { if (window.__rkStat) window.__rkStat('regs_purge_test', String(n)); } catch (eS) {}
    } catch (e) {}
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(rkPurgeBoot, 400); });
  else setTimeout(rkPurgeBoot, 400);
} catch (e) {}