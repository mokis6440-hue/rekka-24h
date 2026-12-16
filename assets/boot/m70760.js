/* m70760 — index.html L70760 에서 분리 (v621) */
var RK_DRV_LS = 'rk-driver-loc-v1';
var RK_DRV_REQ_LS = 'rk-drv-req-seen-v1';
var rkDrv = { watch: 0, timer: 0, poll: 0, pos: null, busy: false, asking: false };
var RK_DRV_RE = /렉카|레카|견인|구난|긴급출동|크레인|출동|공업사|카센터|카센타|정비|경정비|빵구|빵꾸|펑크|타이어|배터리|밧데리|열쇠|차키|탁송|특장|윙바디|리프트|스카이|사다리|폐차|중고차|렌트카|렌터카|사고대차|세차|광택|자동차|화물|용달|탱크로리|굴삭기|중장비|부품|이륜차|오토바이|바이크|스쿠터/;
function rkDrvKindIs(kind, text) {
  var s = String([kind, text].filter(Boolean).join(' '));
  if (!s) return false;
  if (/분식|카페|식당|음식점|편의점|마트|병원|약국|미용|학원|부동산|세탁|철물|의류|문구|가전|건설|제조|농업|청소|금융|문화|생활·일반매장/.test(s) && !RK_DRV_RE.test(s)) return false;
  return RK_DRV_RE.test(s);
}
function rkDrvStore() {
  try { var o = JSON.parse(localStorage.getItem(RK_DRV_LS) || '{}'); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; }
}
function rkDrvSave(o) { try { localStorage.setItem(RK_DRV_LS, JSON.stringify(o || {})); } catch (e) {} }
var rkPrtSub = '';
function prtSubCatEntry() {
  var m = dspCatOf({ kind: String(rkPrtKind || '') });
  var c = m.cat ? dspCatByKey(m.cat) : null;
  if (!c || !c.subs || !c.subs.length) return null;
  return c;
}
function prtSubBuild() {
  var box = document.getElementById('pt-subcat-box');
  var host = document.getElementById('pt-subcat-row');
  if (!box || !host) return;
  var c = prtSubCatEntry();
  if (!c) { box.hidden = true; host._cat = ''; host.innerHTML = ''; return; }
  if (host._cat !== c.k) {
    host._cat = c.k;
    host.innerHTML = dspSubsSorted(c).map(function (s) {
      return '<button type="button" class="drv-sc" data-v="' + custEsc(s.k) + '" aria-pressed="false" onclick="prtSubPick(this)">' + custEsc(s.k) + '</button>';
    }).join('');
  }
  box.hidden = false;
  prtSubSync();
}
function prtSubSync() {
  var host = document.getElementById('pt-subcat-row');
  if (!host) return;
  var cs = host.querySelectorAll('.drv-sc'), i;
  for (i = 0; i < cs.length; i++) {
    var on = cs[i].getAttribute('data-v') === rkPrtSub;
    cs[i].classList.toggle('on', on);
    cs[i].setAttribute('aria-pressed', on ? 'true' : 'false');
  }
}
function prtSubPick(btn) {
  var v = btn ? String(btn.getAttribute('data-v') || '') : '';
  rkPrtSub = (rkPrtSub === v) ? '' : v;
  prtSubSync();
  try { setToast(rkPrtSub ? (' 세부 업종 ‘' + rkPrtSub + '’(으)로 골랐어요. 저장하면 대표님 관제 필터에 그대로 걸립니다.') : '세부 업종을 비웠어요.'); } catch (e) {}
}
function rkPrtSubAuto(text) {
  var t = String(text || '');
  if (!t) return '';
  var m = dspCatOf({ kind: t });
  if (!m.cat || !m.sub) return '';
  var c = dspCatByKey(m.cat);
  if (!c || !c.subs) return m.sub;
  var hits = 0, i;
  for (i = 0; i < c.subs.length; i++) if (c.subs[i].re && c.subs[i].re.test(t)) hits++;
  if (hits > 1) return '';
  /* v526 — ‘일반렉카’는 글자에 ‘일반’이 있을 때만 자동으로 고른다(대형·셀프를 짐작하지 않게) */
  if (m.sub === '일반렉카' && !/일반/.test(t)) return '';
  return hits === 1 ? m.sub : (m.sub === '일반렉카' ? '' : m.sub);
}
function prtSubOnKind() {
  var c = prtSubCatEntry();
  if (!c) { rkPrtSub = ''; prtSubBuild(); return; }
  var has = false, i;
  for (i = 0; i < c.subs.length; i++) if (c.subs[i].k === rkPrtSub) has = true;
  if (!has) rkPrtSub = rkPrtSubAuto([rkPrtKind, (document.getElementById('pt-equip') || {}).value].filter(Boolean).join(' ')) || '';
  prtSubBuild();
}
function prtSubAutoFrom() {   /* 보유 장비·톤수 칸에 글자를 넣으면 세부 업종을 알아서 골라 준다 */
  if (rkPrtSub) return;
  var eq = document.getElementById('pt-equip');
  var v = rkPrtSubAuto([rkPrtKind, eq ? eq.value : ''].filter(Boolean).join(' '));
  if (v) { rkPrtSub = v; prtSubSync(); }
}
function rkDrvRec() {
  /* 이 폰에서 마지막으로 등록한 업체(서버 id 포함) — 위치 전송의 주인 확인용 */
  var rec = null;
  try { rec = JSON.parse(localStorage.getItem('rk-partner-last-v1') || 'null'); } catch (e0) { rec = null; }
  var st = rkDrvStore();
  var id = String((rec && rec.id) || '');
  /* v515 — 등록 직후에는 마지막 업체 기록에 서버 id 가 없다. 이 폰의 ‘내 업체’ 표시에서 id 를 찾는다. */
  if (!id && rec) { try { id = String(rkPrtMineId(rec) || rkPrtIdOf(rec) || ''); } catch (e1) {} }
  if (!id) id = String(st.id || '');
  if (id && st.id !== id) { st.id = id; rkDrvSave(st); }
  return {
    id: id,
    no: String((rec && rec.no) || ''),
    name: String((rec && rec.name) || ''),
    tel: String((rec && (rec.tel || rec.mobile)) || '')
  };
}
function prtDrvRefresh() {
  var box = document.getElementById('pt-driver');
  if (!box) return;
  var isD = rkDrvKindIs(rkPrtKind, '');
  box.hidden = !isD;
  var tag = document.getElementById('pt-drv-tag');
  if (tag && rkPrtKind) tag.textContent = rkPrtKind;
  if (isD) {
    var st = rkDrvStore();
    prtDrvPaint(!!st.on);
    try { prtVchipsBuild(); prtVclassSync(); prtEquipSync(); prtQualSync(); prtDocsBuild(); } catch (eVc) {}
    try { prtSubBuild(); } catch (eSub) {}
    try {
      var vn = document.getElementById('pt-vehicle-no'), tr = document.getElementById('pt-truck');
      if (vn && !vn.value && tr && tr.value) vn.value = tr.value;
      var da = document.getElementById('pt-drv-area'), ar = document.getElementById('pt-area');
      if (da && !da.value && ar && ar.value) da.value = ar.value;
    } catch (e) {}
  }
}
function prtDrvSync(which) {
  try {
    if (which === 'truck') {
      var vn = document.getElementById('pt-vehicle-no'), tr = document.getElementById('pt-truck');
      if (vn && tr) tr.value = String(vn.value || '').replace(/\s+/g, '').toUpperCase().slice(0, 16);
    } else if (which === 'area') {
      var da = document.getElementById('pt-drv-area'), ar = document.getElementById('pt-area'), rg = document.getElementById('pt-region');
      if (da && ar) ar.value = [rg && rg.value ? rg.value : '', String(da.value || '')].filter(Boolean).join(' ').slice(0, 50);
    } else if (which === 'region') {
      prtDrvSync('area');
    } else if (which === 'vcnt') {
      prtVcntFix();
    }
  } catch (e) {}
}
var RK_VCLASS_CHIPS = ['1톤', '2.5톤', '3.5톤', '5톤', '8.5톤', '11톤', '14톤', '15톤', '25톤', '크레인', '셀프', '대형'];
var RK_EQUIP_CHIPS = ['윈치', '붐', '언더리프트', '어부바', '리프트', '셀프로더', '크레인'];
function prtQualGet() {
  var g = function (id) { var e = document.getElementById(id); return (e && e.checked) ? 1 : 0; };
  return { permit: g('pt-q-permit'), cert: g('pt-q-cert'), liab: g('pt-q-liab') };
}
function prtQualSet(o) {
  o = o || {};
  var s = function (id, v) { var e = document.getElementById(id); if (e) e.checked = !!v; };
  s('pt-q-permit', o.permit == 1 || o.permit === true || o.permit === '1');
  s('pt-q-cert', o.cert == 1 || o.cert === true || o.cert === '1');
  s('pt-q-liab', o.liab == 1 || o.liab === true || o.liab === '1');
  prtQualSync();
}
function prtQualSync() {
  try {
    var q = prtQualGet(), ids = ['pt-q-permit', 'pt-q-cert', 'pt-q-liab'], ks = ['permit', 'cert', 'liab'], i;
    for (i = 0; i < ids.length; i++) {
      var e = document.getElementById(ids[i]);
      if (e && e.parentNode) e.parentNode.classList.toggle('on', !!q[ks[i]]);
    }
    /* v526 — 자격·보험 체크는 서류 6종 체크와 같은 정보를 가리킨다(두 칸을 맞춘다) */
    try {
      if (typeof rkDocSet === 'object' && rkDocSet) {
        rkDocSet.cert = q.cert; rkDocSet.permit = q.permit; rkDocSet.liab = q.liab;
        if (typeof prtDocsSync === 'function') prtDocsSync();
      }
    } catch (eDq) {}
  } catch (e) {}
}
var RK_DOCS = [
  { k: 'biz', label: '사업자등록증명원', q: '', req: 1 },
  { k: 'car', label: '차량등록증 사본', q: '', req: 1 },
  { k: 'cert', label: '화물운송종사자격증 사본', q: 'cert' },
  { k: 'permit', label: '화물자동차 운송사업허가증(영업용)', q: 'permit' },
  { k: 'liab', label: '배상책임보험(영업배상·적재물) 가입증명서', q: 'liab' },
  { k: 'career', label: '운전경력증명서(전체기간)', q: '' }
];
var rkDocSet = {};
var rkDocPic = {};
var rkDocPics = {};
var rkDocPickKey = '';
function prtDocsBuild() {
  var host = document.getElementById('pt-docs-list');
  if (!host || host._built) return;
  host._built = true;
  var h = '', i;
  for (i = 0; i < RK_DOCS.length; i++) {
    var d = RK_DOCS[i];
    h += '<div class="dd-row" id="dd-row-' + d.k + '">'
      + '<label for="dd-' + d.k + '"><input type="checkbox" id="dd-' + d.k + '" onchange="prtDocToggle(\'' + d.k + '\')"><span>' + d.label + '</span></label>'
      + '<b class="dd-tag ' + (d.req ? 'req' : 'opt') + '">' + (d.req ? '필수' : '선택') + '</b>'
      + '<button type="button" class="dd-pic" id="dd-pic-' + d.k + '" onclick="prtDocPicTap(\'' + d.k + '\')"> 첨부</button>'
      + '</div>';
  }
  host.innerHTML = h;
  prtDocsSync();
}
function prtDocsSync() {
  var host = document.getElementById('pt-docs-list');
  if (!host) return;
  var n = 0, i;
  for (i = 0; i < RK_DOCS.length; i++) {
    var d = RK_DOCS[i], on = !!rkDocSet[d.k], pic = !!rkDocPic[d.k];
    if (on) n++;
    var row = document.getElementById('dd-row-' + d.k), cb = document.getElementById('dd-' + d.k);
    var pb = document.getElementById('dd-pic-' + d.k);
    if (cb) cb.checked = on;
    if (row) row.classList.toggle('on', on);
    if (pb) {
      pb.classList.toggle('has', pic);
      pb.textContent = pic ? ' 첨부됨' : ' 첨부';
    }
  }
  var cnt = document.getElementById('pt-docs-n');
  if (cnt) {
    cnt.textContent = n + '/6 구비' + (Object.keys(rkDocPic).length ? ' · 사진 ' + Object.keys(rkDocPic).length : '');
    cnt.classList.toggle('all', n === 6);
  }
}
function prtDocToggle(k) {
  var cb = document.getElementById('dd-' + k);
  rkDocSet[k] = (cb && cb.checked) ? 1 : 0;
  /* 화물자동차 자격·보험 3종은 위 체크와 같은 정보 — 같이 맞춘다 */
  for (var i = 0; i < RK_DOCS.length; i++) {
    if (RK_DOCS[i].k === k && RK_DOCS[i].q) {
      var q = document.getElementById('pt-q-' + RK_DOCS[i].q);
      if (q) q.checked = !!rkDocSet[k];
      try { prtQualSync(); } catch (e) {}
      break;
    }
  }
  prtDocsSync();
}
function prtDocPicTap(k) {
  rkDocPickKey = k;
  var f = document.getElementById('pt-docs-file');
  if (f) { try { f.value = ''; } catch (e) {} try { f.click(); } catch (e2) {} }
}
function prtDocFilePick(inp) {
  var k = rkDocPickKey, f = inp && inp.files && inp.files[0];
  rkDocPickKey = '';
  if (!k || !f) return;
  try {
    var fr = new FileReader();
    fr.onload = function () {
      try { rkDocPics[k] = String(fr.result || ''); } catch (e) {}
      rkDocPic[k] = 1; rkDocSet[k] = 1;
      prtDocsSync();
      try { setToast(' ' + (k === 'biz' ? '사업자등록증명원' : '서류') + ' 사진을 이 폰에만 보관했습니다(서버에는 첨부 표시만).'); } catch (e2) {}
    };
    fr.readAsDataURL(f);
  } catch (e3) {}
}
function prtDocsGet() {
  prtDocsBuild();
  var on = [], pic = [], i;
  for (i = 0; i < RK_DOCS.length; i++) { if (rkDocSet[RK_DOCS[i].k]) on.push(RK_DOCS[i].k); if (rkDocPic[RK_DOCS[i].k]) pic.push(RK_DOCS[i].k); }
  return { list: on.join(','), n: on.length, pic: pic.join(',') };
}
function prtDocsSet(o) {
  o = o || {};
  rkDocSet = {}; rkDocPic = {};
  String(o.docs || o.list || '').split(',').forEach(function (k) { if (k) rkDocSet[String(k).trim()] = 1; });
  String(o.docpic || o.pic || '').split(',').forEach(function (k) { if (k) rkDocPic[String(k).trim()] = 1; });
  /* 기존 기록에 자격·보험 3종만 있고 서류 목록이 없으면 그 3종을 서류로도 센다 */
  if (o.permit) rkDocSet.permit = 1; if (o.cert) rkDocSet.cert = 1; if (o.liab) rkDocSet.liab = 1;
  prtDocsBuild();
  prtDocsSync();
}
function prtVcntFix() {
  var e = document.getElementById('pt-vcnt');
  if (!e) return 1;
  var n = parseInt(String(e.value || '').replace(/[^0-9]/g, ''), 10);
  if (!isFinite(n) || n < 1) n = 1;
  if (n > 99) n = 99;
  if (String(n) !== String(e.value)) e.value = String(n);
  return n;
}
function prtVchipsBuild() {
  var vs = document.getElementById('pt-vclass-row'), es = document.getElementById('pt-equip-row'), i, h;
  if (vs && !vs._built) {
    vs._built = true; h = '';
    for (i = 0; i < RK_VCLASS_CHIPS.length; i++) {
      h += '<button type="button" data-v="' + RK_VCLASS_CHIPS[i] + '" aria-pressed="false" onclick="prtVclassPick(this)">' + RK_VCLASS_CHIPS[i] + '</button>';
    }
    vs.innerHTML = h;
  }
  if (es && !es._built) {
    es._built = true; h = '';
    for (i = 0; i < RK_EQUIP_CHIPS.length; i++) {
      h += '<button type="button" data-v="' + RK_EQUIP_CHIPS[i] + '" aria-pressed="false" onclick="prtEquipPick(this)">' + RK_EQUIP_CHIPS[i] + '</button>';
    }
    es.innerHTML = h;
  }
}
function prtVclassSync() {
  var inp = document.getElementById('pt-vclass'), host = document.getElementById('pt-vclass-row');
  if (!host) return;
  var cur = String((inp && inp.value) || '');
  var cs = host.querySelectorAll('button'), i;
  for (i = 0; i < cs.length; i++) {
    var on = prtChipHas(cur, cs[i].getAttribute('data-v'));
    cs[i].classList.toggle('on', on);
    cs[i].setAttribute('aria-pressed', on ? 'true' : 'false');
  }
}
function prtChipHas(cur, v) {
  v = String(v || '');
  if (!v) return false;
  var parts = String(cur || '').split(/\s*[·,/+]\s*/), i;
  for (i = 0; i < parts.length; i++) if (parts[i].trim() === v) return true;
  return false;
}
function prtChipToggle(inputId, chipId, v) {
  var inp = document.getElementById(inputId);
  if (!inp) return;
  var parts = String(inp.value || '').split(/\s*[·,/+]\s*/).filter(function (x) { return x && x.trim(); });
  var next = [], has = false, i;
  for (i = 0; i < parts.length; i++) {
    if (parts[i].trim() === v) { has = true; continue; }
    next.push(parts[i].trim());
  }
  if (!has) next.push(v);
  inp.value = next.join(' · ').slice(0, inputId === 'pt-vclass' ? 24 : 40);
}
function prtEquipSync() {
  var inp = document.getElementById('pt-equip'), host = document.getElementById('pt-equip-row');
  if (!host) return;
  var cur = String((inp && inp.value) || '');
  var cs = host.querySelectorAll('button'), i;
  for (i = 0; i < cs.length; i++) {
    var on = prtChipHas(cur, cs[i].getAttribute('data-v'));
    cs[i].classList.toggle('on', on);
    cs[i].setAttribute('aria-pressed', on ? 'true' : 'false');
  }
}
function prtVclassPick(btn) {
  if (!btn) return;
  prtChipToggle('pt-vclass', 'pt-vclass-row', String(btn.getAttribute('data-v') || ''));
  prtVclassSync();
  try { prtSubAutoFrom(); } catch (e) {}
}
function prtEquipPick(btn) {
  if (!btn) return;
  prtChipToggle('pt-equip', 'pt-equip-row', String(btn.getAttribute('data-v') || ''));
  prtEquipSync();
  try { prtSubAutoFrom(); } catch (e) {}
}
function prtDrvMissing(v) {
  if (!v || !v.isDriver) return [];
  var miss = [];
  if (!String(rkPrtKind || v.kind || '').trim()) miss.push('업종 대분류');
  if (!String(v.subcat || '').trim()) miss.push('세부 업종(소분류)');
  if (!String(v.vehicleNo || v.truck || '').trim()) miss.push('차량번호');
  if (!String(v.vclass || '').trim()) miss.push('주력 차종·톤수');
  try {
    var ds = String(v.docs || '').split(','), i, has = {};
    for (i = 0; i < ds.length; i++) { var k = String(ds[i] || '').trim(); if (k) has[k] = 1; }
    if (typeof rkDocPic === 'object' && rkDocPic && rkDocPic.biz) has.biz = 1;
    /* 사업자등록증은 번호나 서류 체크·사진 중 하나만 있으면 된다 */
    if (!String(v.no || '').replace(/[^0-9]/g, '') && !has.biz) miss.push('사업자등록증(번호 또는 사진)');
    if (!has.car) miss.push('차량등록증 사본');
  } catch (eD) {}
  return miss;
}
function prtDrvApplyTo(v) {
  if (!v) return;
  var isD = rkDrvKindIs(rkPrtKind || v.kind, [v.type, v.item, v.name].filter(Boolean).join(' '));
  if (!isD) { v.isDriver = 0; return; }
  v.isDriver = 1;
  var vn = document.getElementById('pt-vehicle-no');
  var eq = document.getElementById('pt-equip');
  var da = document.getElementById('pt-drv-area');
  var vc = document.getElementById('pt-vclass');
  var rg = document.getElementById('pt-region');
  v.vehicleNo = String((vn && vn.value) || v.truck || '').replace(/\s+/g, '').toUpperCase().slice(0, 16);
  v.equip = String((eq && eq.value) || v.ton || '').slice(0, 40);
  v.vclass = String((vc && vc.value) || '').trim().slice(0, 24);
  v.vcnt = prtVcntFix();
  v.region = String((rg && rg.value) || '').slice(0, 10);
  try { var _q = prtQualGet(); v.permit = _q.permit; v.cert = _q.cert; v.liab = _q.liab; } catch (eQ) {}
  try { var _d = prtDocsGet(); v.docs = _d.list; v.docpic = _d.pic; v.doc_n = _d.n; } catch (eD) {}
  if (!rkPrtSub) rkPrtSub = rkPrtSubAuto([rkPrtKind || v.kind, v.type, v.item, v.equip, v.vclass].filter(Boolean).join(' ')) || '';
  v.subcat = String(rkPrtSub || '').slice(0, 24);
  if (da && da.value) v.area = [v.region, String(da.value)].filter(Boolean).join(' ').slice(0, 50);
  else if (v.region) v.area = v.region;
  var st = rkDrvStore();
  v.locOn = st.on ? 1 : 0;
  if (st.on && rkDrv.pos) { v.lat = rkDrv.pos.lat; v.lng = rkDrv.pos.lng; }
}
function prtDrvPaint(on) {
  var sw = document.getElementById('pt-drv-sw');
  var card = document.getElementById('pt-drv-card');
  var tx = document.getElementById('pt-drv-state-tx');
  if (sw) { sw.classList.toggle('on', !!on); sw.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  if (card) card.classList.toggle('on', !!on);
  if (tx) tx.textContent = on ? '위치공유 실행 중 (깜박임)' : '위치공유 꺼둠 (미전송)';
  var lock = document.getElementById('pt-drv-lock');
  var st = rkDrvStore();
  if (lock) lock.hidden = !st.disabled;
}
function prtLocToggle() {
  var st = rkDrvStore();
  if (st.disabled) {
    try { setToast(' 대표님이 관제에서 이 회원의 위치 수신을 강제로 중지했습니다.'); } catch (e) {}
    prtDrvPaint(false);
    return false;
  }
  if (st.on) return prtLocOff('user');
  return prtLocOn('user');
}
function prtLocOn(why) {
  if (!navigator.geolocation) { try { setToast('이 폰에서는 위치를 켤 수 없어요.'); } catch (e) {} return false; }
  var rec = rkDrvRec();
  var st = rkDrvStore();
  st.on = 1; st.at = Date.now();
  if (rec.id) st.id = rec.id;
  st.disabled = st.disabled ? 1 : 0;
  rkDrvSave(st);
  prtDrvPaint(true);
  try { setToast(' 위치공유를 켰어요. 대표님 관제 지도에 이 폰의 위치가 표시됩니다.'); } catch (e1) {}
  rkDrvWatchStart();
  rkDrvPingNow();
  rkDrvPollStart();
  return true;
}
function prtLocOff(why) {
  var st = rkDrvStore();
  st.on = 0; st.at = Date.now();
  rkDrvSave(st);
  prtDrvPaint(false);
  rkDrvWatchStop();
  /* 서버에도 즉시 알린다 — 위치 전송 중지(locOn:false) */
  var rec = rkDrvRec();
  if (rec.id) {
    try {
      fetch(RK_AI_URL + '/api/dispatch/ping', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
        body: JSON.stringify({ id: rec.id, no: rec.no, name: rec.name, tel: rec.tel, locOn: false })
      }).catch(function () {});
    } catch (e) {}
  }
  if (why === 'user') { try { setToast(' 위치공유를 껐어요. 지금부터 위치가 전송되지 않습니다.'); } catch (e2) {} }
  return false;
}
function rkDrvWatchStart() {
  if (rkDrv.watch) return;
  try {
    rkDrv.watch = navigator.geolocation.watchPosition(function (p) {
      rkDrv.pos = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy };
    }, function () {}, { enableHighAccuracy: true, timeout: 20000, maximumAge: 15000 });
  } catch (e) {}
  if (rkDrv.timer) clearInterval(rkDrv.timer);
  rkDrv.timer = setInterval(function () { rkDrvPingNow(); }, 20000);
}
function rkDrvWatchStop() {
  if (rkDrv.watch) { try { navigator.geolocation.clearWatch(rkDrv.watch); } catch (e) {} rkDrv.watch = 0; }
  if (rkDrv.timer) { clearInterval(rkDrv.timer); rkDrv.timer = 0; }
  if (rkDrv.poll) { clearInterval(rkDrv.poll); rkDrv.poll = 0; }
}
function rkDrvPingNow() {
  var st = rkDrvStore();
  if (!st.on) return;
  var rec = rkDrvRec();
  if (!rec.id) return;
  var send = function (pos) {
    if (!pos) return;
    try {
      fetch(RK_AI_URL + '/api/dispatch/ping', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
        body: JSON.stringify({ id: rec.id, no: rec.no, name: rec.name, tel: rec.tel, lat: pos.lat, lng: pos.lng, locOn: true })
      }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        if (j && j.blocked) rkDrvBlocked();
      }).catch(function () {});
    } catch (e) {}
  };
  if (rkDrv.pos) return send(rkDrv.pos);
  try {
    navigator.geolocation.getCurrentPosition(function (p) {
      rkDrv.pos = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy };
      send(rkDrv.pos);
    }, function () {}, { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 });
  } catch (e) {}
}
function rkDrvBlocked() {
  var st = rkDrvStore();
  st.on = 0; st.disabled = 1;
  rkDrvSave(st);
  prtDrvPaint(false);
  rkDrvWatchStop();
  var lock = document.getElementById('pt-drv-lock');
  if (lock) lock.hidden = false;
  try { setToast(' 대표님이 관제에서 위치 수신을 중지했습니다. 지금은 켜도 전송되지 않습니다.'); } catch (e) {}
}
function rkDrvPollStart() {
  if (rkDrv.poll) clearInterval(rkDrv.poll);
  rkDrv.poll = setInterval(rkDrvPoll, 20000);
  setTimeout(rkDrvPoll, 1200);
}
function rkDrvPoll() {
  var rec = rkDrvRec();
  if (!rec.id) return;
  try {
    fetch(RK_AI_URL + '/api/dispatch/me?id=' + encodeURIComponent(rec.id), { cache: 'no-store' }).then(function (r) {
      return r.ok ? r.json() : null;
    }).then(function (j) {
      if (!j || !j.ok) return;
      var st = rkDrvStore();
      if (j.disabled) {
        st.disabled = 1;
        if (st.on) { rkDrvBlocked(); return; }
        rkDrvSave(st);
        prtDrvPaint(false);
        return;
      }
      if (st.disabled) { st.disabled = 0; rkDrvSave(st); prtDrvPaint(!!st.on); }
      var seen = Number(localStorage.getItem(RK_DRV_REQ_LS) || 0);
      if (j.reqAt && j.reqAt > seen) {
        try { localStorage.setItem(RK_DRV_REQ_LS, String(j.reqAt)); } catch (e) {}
        if (!st.on) rkDrvAskOn();
      }
    }).catch(function () {});
  } catch (e) {}
}
function rkDrvAskOn() {
  var old = document.getElementById('drv-req');
  if (old && old.parentNode) old.parentNode.removeChild(old);
  var d = document.createElement('div');
  d.id = 'drv-req';
  d.setAttribute('role', 'alertdialog');
  d.style.cssText = 'position:fixed;left:10px;right:10px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:230;padding:14px;border-radius:16px;background:#0f172a;color:#fff;box-shadow:0 14px 40px rgba(2,6,23,.45);font-family:inherit;';
  d.innerHTML = '<b style="display:block;font-size:13.5px;font-weight:900;letter-spacing:-.4px;"> 관리자가 위치 공유 켜기를 요청했습니다</b>'
    + '<span style="display:block;margin-top:4px;font-size:11.5px;line-height:1.5;color:#cbd5e1;">켜면 대표님 관제 지도에 이 폰의 위치가 표시됩니다.</span>'
    + '<span style="display:flex;gap:6px;margin-top:10px;">'
    + '<button type="button" id="drv-req-on" style="flex:1;padding:11px;border:0;border-radius:11px;background:#16a34a;color:#fff;font-family:inherit;font-size:13px;font-weight:900;cursor:pointer;"> 지금 위치 켜기</button>'
    + '<button type="button" id="drv-req-no" style="flex:0 0 auto;padding:11px 14px;border:1px solid rgba(255,255,255,.28);border-radius:11px;background:rgba(255,255,255,.08);color:#e2e8f0;font-family:inherit;font-size:12px;font-weight:800;cursor:pointer;">나중에</button>'
    + '</span>';
  document.body.appendChild(d);
  var on = document.getElementById('drv-req-on'), no = document.getElementById('drv-req-no');
  if (on) on.onclick = function () { prtLocOn('admin'); if (d.parentNode) d.parentNode.removeChild(d); };
  if (no) no.onclick = function () { if (d.parentNode) d.parentNode.removeChild(d); };
  try { if (window.say) say('관리자가 위치 공유 켜기를 요청했습니다.'); } catch (e) {}
}
(function () {
  function boot() {
    try {
      var st = rkDrvStore();
      prtDrvRefresh();
      if (st.on && !st.disabled) { rkDrvWatchStart(); rkDrvPingNow(); }
      if (st.id) rkDrvPollStart();
    } catch (e) {}
  }
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 1500); });
    else setTimeout(boot, 1500);
  } catch (e2) {}
})();
var RK_DSP_TOK = 'rk-dsp-token-v1';
var DSP_REGIONS = ['서울', '경기', '인천', '강원', '충북', '충남', '대전', '세종', '전북', '전남', '광주', '경북', '경남', '대구', '울산', '부산', '제주'];
var DSP_CENTROID = {
  '서울': [37.5665, 126.9780], '경기': [37.4138, 127.5183], '인천': [37.4563, 126.7052],
  '강원': [37.8228, 128.1555], '충북': [36.6357, 127.4914], '충남': [36.5184, 126.8000],
  '대전': [36.3504, 127.3845], '세종': [36.4800, 127.2890], '전북': [35.7175, 127.1530],
  '전남': [34.8679, 126.9910], '광주': [35.1595, 126.8526], '경북': [36.4919, 128.8889],
  '경남': [35.4606, 128.2132], '대구': [35.8714, 128.6014], '울산': [35.5384, 129.3114],
  '부산': [35.1796, 129.0756], '제주': [33.4996, 126.5312]
};
var rkDsp = { data: null, filter: 'all', cat: '', sub: '', region: '', listOpen: true, timer: 0, map: null, pins: [], leaflet: 0, layer: null, full: false, embedded: false };
var DSP_CATS = [
  /* v583 — 이륜차(오토바이)는 가장 먼저 본다: '이륜차 견인'·'오토바이 배터리' 글이 렉카·출장정비로 새지 않게 */
  { k: '이륜차·오토바이', c: '#9333ea', re: /이륜차|오토바이|바이크|스쿠터|원동기|125cc|PCX|NMAX/,
    subs: [
      { k: '이륜차 견인·탁송', d: 1, re: /견인|탁송|운반|이송/ },
      { k: '밧데리충전(이륜차)', d: 2, re: /배터리|밧데리|점프|충전/ },
      { k: '이륜차 정비·부품', d: 3, re: /정비|수리|부품|소모품/ }
    ] },
  { k: '렉카·견인', c: '#2563eb', re: /렉카|레카|견인|긴급출동/,
    subs: [
      { k: '대형렉카', d: 4, re: /대형\s*(렉카|레카|견인|구난)|대형렉카|25톤|11톤/ },
      { k: '셀프렉카', d: 2, re: /셀프\s*(렉카|레카|견인)|어부바|셀프견인/ },
      { k: '언더리프트', d: 3, re: /언더\s*리프트|언더리프트/ },
      { k: '일반렉카', d: 1, re: /렉카|레카|견인/ }
    ] },
  /* v526 — 구난·특수는 렉카·견인 다음에 둔다(‘렉카’ 글자가 있는 회원은 렉카·견인으로 먼저 걸리게) */
  { k: '구난·특수', c: '#0e7490', re: /구난|사고수습|크레인|특수구난/,
    subs: [
      { k: '대형구난', d: 1, re: /대형\s*구난|대형구난/ },
      { k: '크레인', d: 2, re: /크레인|카고크레인/ },
      { k: '사고수습', d: 3, re: /사고\s*수습|사고수습|수습/ }
    ] },
  { k: '탁송·캐리어', c: '#7c3aed', re: /탁송|캐리어|차량운반|자동차운송|차량운송/,
    subs: [
      { k: '셀프캐리어', d: 2, re: /셀프\s*캐리어/ },
      { k: '카캐리어', d: 3, re: /카\s*캐리어|캐리어/ },
      { k: '대형탁송', d: 4, re: /대형\s*탁송|대형탁송/ },
      { k: '로드탁송', d: 1, re: /로드\s*탁송|로드탁송|탁송|차량운반|자동차운송|차량운송/ }
    ] },
  { k: '출장빵구·타이어', c: '#d97706', re: /타이어|빵구|빵꾸|펑크/,
    subs: [
      { k: '화물·대형타이어', d: 2, re: /(화물|대형|트럭|중장비|버스)[\s\S]{0,8}타이어|타이어[\s\S]{0,8}(화물|대형|트럭)/ },
      { k: '승용빵구', d: 1, re: /승용|빵구|빵꾸|펑크|타이어/ }
    ] },
  /* v526 — 공업사·정비소를 출장정비보다 먼저(‘정비소’ 글자가 출장으로 새지 않게) */
  { k: '공업사·정비소', c: '#b45309', re: /공업사|카센터|카센타|정비소|정비공장|종합정비|1급|판금|도장/,
    subs: [
      { k: '공업사', d: 1, re: /공업사/ },
      { k: '카센터', d: 2, re: /카센터|카센타/ },
      { k: '정비소', d: 3, re: /정비소|정비공장|종합정비|1급/ }
    ] },
  { k: '출장정비', c: '#ea580c', re: /출장|방문|배터리|밧데리|점프|오일|에어|경정비|정비/,
    subs: [
      /* v583 — 밧데리충전을 소형차량 / 이륜차로 나눠 고른다(예전 '배터리'는 소형차량으로 잇는다) */
      { k: '밧데리충전(소형차량)', d: 1, re: /배터리|밧데리|점프/ },
      { k: '오일', d: 2, re: /오일|엔진오일|윤활/ },
      { k: '에어', d: 3, re: /에어|타이어\s*바람|공기압/ },
      { k: '경정비', d: 4, re: /경정비|간단정비|출장정비|방문정비|소모품|정비/ }
    ] },
  { k: '폐차장', c: '#334155', re: /폐차/, subs: [] },
  { k: '열쇠·잠금', c: '#0891b2', re: /열쇠|차키|키박스|잠금|키복사|키제작/,
    subs: [
      { k: '잠금해제', d: 1, re: /열쇠|차키|키박스|잠금|키복사|키제작/ }
    ] },
  { k: '특장·기타', c: '#475569', re: /특장|스카이|사다리|오소작업|윙바디|리프트|렌트|중고차|사고대차|화물|용달|이삿짐|탱크로리|중장비|굴삭기|부품|세차|광택/,
    subs: [
      { k: '스카이·사다리', d: 1, re: /스카이|사다리|오소작업/ },
      { k: '폐차·렌트', d: 2, re: /폐차|렌트|중고차|사고대차|대차/ }
    ] }
];
var DSP_SUB_ALIAS = {
  '출장빵구': '승용빵구', '승용타이어': '승용빵구', '화물대형타이어': '화물·대형타이어', '화물 대형타이어': '화물·대형타이어',
  '배터리·점프': '밧데리충전(소형차량)', '밧데리': '밧데리충전(소형차량)', '배터리': '밧데리충전(소형차량)', '오일교환': '오일',
  '이륜차': '이륜차 견인·탁송', '오토바이': '이륜차 견인·탁송', '밧데리(이륜차)': '밧데리충전(이륜차)', '배터리충전': '밧데리충전(소형차량)',
  '출장정비': '', '방문정비': '경정비', '간단정비': '경정비', '카센타': '카센터', '정비공장': '정비소',
  '셀프견인': '셀프렉카', '레카': '일반렉카', '견인': '일반렉카', '구난': '대형구난',
  '스카이': '스카이·사다리', '사다리': '스카이·사다리', '폐차': '', '렌트': '폐차·렌트'
};
function dspSubsSorted(c) {
  if (!c || !c.subs || !c.subs.length) return [];
  var a = c.subs.slice();
  a.sort(function (x, y) { return (x.d || 50) - (y.d || 50); });
  return a;
}
var DSP_CORP = { k: '법인·물류', c: '#0f766e', re: null, corp: 1, subs: [] };
function dspCatList() { return DSP_CATS.concat([DSP_CORP]); }
function dspCatByKey(k) {
  var L = dspCatList(), i;
  for (i = 0; i < L.length; i++) if (L[i].k === k) return L[i];
  return null;
}
function dspCatIndexOf(k) {
  var L = dspCatList(), i;
  for (i = 0; i < L.length; i++) if (L[i].k === k) return i;
  return -1;
}
function dspCatOf(r) {
  var none = { cat: '', sub: '', c: '', ci: -1, corp: 0 };
  if (!r) return none;
  if (r.corp) return { cat: DSP_CORP.k, sub: '', c: DSP_CORP.c, ci: DSP_CAT_LIST_LEN(), corp: 1 };
  var s = String(r.subcat || '').trim();
  var kind = String(r.kind || '').trim();
  var text = [r.kind, r.type, r.item, r.equip, r.ton, r.vclass].filter(Boolean).join(' ');
  var i, j, c;
  if (s) {
    for (i = 0; i < DSP_CATS.length; i++) {
      for (j = 0; j < DSP_CATS[i].subs.length; j++) {
        if (DSP_CATS[i].subs[j].k === s) return { cat: DSP_CATS[i].k, sub: s, c: DSP_CATS[i].c, ci: i, corp: 0 };
      }
    }
    /* v526 — 예전 이름(출장빵구·배터리·점프·승용타이어 …)은 새 이름으로 잇는다 */
    var al = DSP_SUB_ALIAS[s];
    if (al) {
      for (i = 0; i < DSP_CATS.length; i++) {
        for (j = 0; j < DSP_CATS[i].subs.length; j++) {
          if (DSP_CATS[i].subs[j].k === al) return { cat: DSP_CATS[i].k, sub: al, c: DSP_CATS[i].c, ci: i, corp: 0 };
        }
      }
    }
  }
  /* v526 — 세부 업종 자리에 대분류 이름만 있는 기록(출장정비·폐차장 …) */
  if (s) {
    for (i = 0; i < DSP_CATS.length; i++) {
      if (DSP_CATS[i].k === s) return { cat: DSP_CATS[i].k, sub: '', c: DSP_CATS[i].c, ci: i, corp: 0 };
    }
  }
  if (s) text = s + ' ' + text;   /* 소분류 이름이 조금 달라도(예: ‘대형렉카 10t’) 글자로 찾는다 */
  /* v526 — 업종을 ‘대분류 이름 그대로’ 골랐으면 글자 추측보다 그 선택을 먼저 믿는다 */
  for (i = 0; i < DSP_CATS.length; i++) {
    if (kind && DSP_CATS[i].k === kind) {
      /* 세부 업종을 아직 고르지 않았으면 짐작해 넣지 않는다(사장님이 1탭으로 고른다) */
      return { cat: DSP_CATS[i].k, sub: (s || ''), c: DSP_CATS[i].c, ci: i, corp: 0 };
    }
  }
  for (i = 0; i < DSP_CATS.length; i++) {
    c = DSP_CATS[i];
    if (!c.re || !c.re.test(text)) continue;
    for (j = 0; j < c.subs.length; j++) {
      if (c.subs[j].re.test(text)) return { cat: c.k, sub: c.subs[j].k, c: c.c, ci: i, corp: 0 };
    }
    return { cat: c.k, sub: '', c: c.c, ci: i, corp: 0 };
  }
  return none;
}
function DSP_CAT_LIST_LEN() { return DSP_CATS.length; }
function dspItems() { var d = rkDsp.data; return (d && d.items) ? d.items : []; }
function dspPass(r, opt) {
  opt = opt || {};
  if (!opt.noRegion && rkDsp.region && r.reg !== rkDsp.region) return false;
  if (!opt.noStatus) {
    if (rkDsp.filter === 'on' && !(r.locOn && !r.disabled)) return false;
    if (rkDsp.filter === 'off' && !(!r.locOn && !r.disabled)) return false;
    if (rkDsp.filter === 'block' && !r.disabled) return false;
  }
  if (!opt.noCat && rkDsp.cat) {
    var m = dspCatOf(r);
    if (m.cat !== rkDsp.cat) return false;
    if (!opt.noSub && rkDsp.sub && m.sub !== rkDsp.sub) return false;
  }
  return true;
}
function dspTok() { try { return localStorage.getItem(RK_DSP_TOK) || ''; } catch (e) { return ''; } }
function dspEl(id) { return document.getElementById(id); }
function openDispatchAdmin() {
  /* v521 —  전국 관제는  관리자 창의 [ 전국관제] 탭 하나로 모았다.
     어디서 부르든(음성·사용팁·바로가기 링크) 관리자 창이 열리며 그 탭이 선택된다. */
  try {
    if (typeof openAdminSheet === 'function' && typeof admKey === 'function') {
      window._rkAdminWant = 'obs';
      openAdminSheet();
      if (admKey()) { try { admTab('obs'); } catch (eTab) {} }
      return true;
    }
  } catch (e0) {}
  var sh = dspEl('dsp-sheet');
  if (!sh) return false;
  try { if (typeof rkCloseOtherSheets === 'function') rkCloseOtherSheets('dsp'); } catch (e) {}
  sh.hidden = false;
  var t = dspTok();
  var lock = dspEl('dsp-lock'), main = dspEl('dsp-main');
  if (lock) lock.hidden = !!t;
  if (main) main.hidden = !t;
  if (t) dspReload();
  return true;
}
function dspEmbedHost(on) {
  /* 한 번 옮기면 '#dsp-sheet .dsp-body' 로는 못 찾으므로 문서 전체에서 하나뿐인 .dsp-body 를 찾는다 */
  var body = rkDsp.bodyEl || document.querySelector('.dsp-body');
  var card = document.querySelector('.dsp-card');
  var admList = document.getElementById('adm-list');
  if (body) rkDsp.bodyEl = body;
  if (!body) return false;
  if (on) {
    if (!admList) return false;
    if (body.parentNode !== admList) admList.appendChild(body);
    rkDsp.embedded = true;
    return true;
  }
  if (card && body.parentNode !== card) card.appendChild(body);
  rkDsp.embedded = false;
  return true;
}
function dspAutoLogin() {
  var k = (typeof admKey === 'function') ? admKey() : '';
  var msg = dspEl('dsp-lock-msg');
  if (!k) return false;
  if (msg) msg.textContent = '여는 중…';
  fetch(RK_AI_URL + '/api/admin/dispatch/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
    body: JSON.stringify({ pin: rkDigits(k) })
  }).then(function (r) { return r.json(); }).then(function (j) {
    if (!j || !j.ok) {
      if (msg) msg.textContent = '관제 PIN 을 한 번 넣어 주세요. ';
      return;
    }
    try { localStorage.setItem(RK_DSP_TOK, String(j.token || '')); } catch (e) {}
    if (msg) msg.textContent = '';
    var lock = dspEl('dsp-lock'), main = dspEl('dsp-main');
    if (lock) lock.hidden = true;
    if (main) main.hidden = false;
    dspReload();
  }).catch(function () { if (msg) msg.textContent = '서버에 연결하지 못했습니다. 잠시 뒤 다시 눌러 주세요.'; });
  return true;
}
function admObsStart(list) {
  var body = document.querySelector('.dsp-body');
  if (!body) return;
  if (list) list.innerHTML = '';
  dspEmbedHost(true);
  var t = dspTok();
  var lock = dspEl('dsp-lock'), main = dspEl('dsp-main');
  if (lock) lock.hidden = !!t;
  if (main) main.hidden = !t;
  setTimeout(function () {
    try { if (rkDsp.map && rkDsp.map.invalidateSize) rkDsp.map.invalidateSize(); } catch (e0) {}
  }, 220);
  if (t) { dspReload(); return; }
  if (!dspAutoLogin()) { if (lock) lock.hidden = false; }
}
function closeDispatchAdmin() {
  try { if (typeof rkMapFsSilentExit === 'function') rkMapFsSilentExit(); } catch (eFz) {}
  var sh = dspEl('dsp-sheet');
  if (sh) { sh.hidden = true; sh.classList.remove('full'); }
  rkDsp.full = false;
  if (rkDsp.timer) { clearInterval(rkDsp.timer); rkDsp.timer = 0; }
  try { var ad = dspEl('admin-sheet'); if (ad) ad.classList.remove('adm-full'); } catch (eA) {}
  try { var z = dspEl('dsp-zoom'); if (z) z.textContent = ' 크게 보기'; } catch (e) {}
}
function dspUnlock() {
  var inp = dspEl('dsp-pin-inp'), msg = dspEl('dsp-lock-msg');
  /* v520 — 공백·전각 숫자(４９８４)도 숫자만 남겨 통과시킨다 */
  var pin = rkDigits(inp && inp.value);
  if (pin.length < 4) { if (msg) msg.textContent = 'PIN 4자리를 넣어 주세요.'; return; }
  if (msg) msg.textContent = '확인 중…';
  fetch(RK_AI_URL + '/api/admin/dispatch/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
    body: JSON.stringify({ pin: pin })
  }).then(function (r) { return r.json(); }).then(function (j) {
    if (!j || !j.ok) {
      if (msg) msg.textContent = (j && j.error === 'too_many_tries') ? '시도가 너무 많습니다. 10분 뒤에 다시 해 주세요.' : ' PIN 이 맞지 않습니다.';
      return;
    }
    try { localStorage.setItem(RK_DSP_TOK, String(j.token || '')); } catch (e) {}
    if (msg) msg.textContent = '';
    if (inp) inp.value = '';
    var lock = dspEl('dsp-lock'), main = dspEl('dsp-main');
    if (lock) lock.hidden = true;
    if (main) main.hidden = false;
    dspReload();
  }).catch(function () { if (msg) msg.textContent = '서버에 연결하지 못했어요. 잠시 뒤 다시 눌러 주세요.'; });
}
function dspLogout() {
  try { localStorage.removeItem(RK_DSP_TOK); } catch (e) {}
  if (!rkDsp.embedded) closeDispatchAdmin();
  else if (rkDsp.timer) { try { clearInterval(rkDsp.timer); } catch (eT) {} rkDsp.timer = 0; }
  var lock = dspEl('dsp-lock'), main = dspEl('dsp-main');
  if (lock) lock.hidden = false;
  if (main) main.hidden = true;
}
function dspExpire() {
  try { localStorage.removeItem(RK_DSP_TOK); } catch (e) {}
  if (rkDsp.timer) { try { clearInterval(rkDsp.timer); } catch (e1) {} rkDsp.timer = 0; }
  var sh = dspEl('dsp-sheet'); if (sh && !rkDsp.embedded) sh.hidden = false;
  var lock = dspEl('dsp-lock'), main = dspEl('dsp-main'), msg = dspEl('dsp-lock-msg');
  if (lock) lock.hidden = false;
  if (main) main.hidden = true;
  if (msg) msg.innerHTML = '저장된 관제 열쇠가 만료되었습니다. 관리자 PIN을 다시 넣고 [ 관제 열기]를 눌러 주세요.';
  try { var inp = dspEl('dsp-pin-inp'); if (inp) inp.value = ''; } catch (e2) {}
  try { setToast('관제 열쇠가 만료되어 PIN 입력 화면으로 돌아왔습니다.'); } catch (e3) {}
}
try { window.dspExpire = dspExpire; } catch (eDE) {}
function dspReload() {
  var t = dspTok();
  if (!t) return;
  var msg = dspEl('dsp-mapmsg');
  fetch(RK_AI_URL + '/api/admin/dispatch', { headers: { 'X-Rekka-Admin': t }, cache: 'no-store' })
    .then(function (r) {
      if (r.status === 401 || r.status === 403) { dspExpire(); return null; }
      return r.json();
    }).then(function (j) {
      if (!j) return;
      if (!j.ok) {
        if (j.error === 'unauthorized') { dspExpire(); return; }
        if (msg) msg.textContent = '불러오지 못했어요.';
        return;
      }
      rkDsp.data = j;
      dspRender();
    }).catch(function () { if (msg) msg.textContent = '서버에 연결하지 못했어요(전화선 확인).'; });
  if (rkDsp.timer) clearInterval(rkDsp.timer);
  rkDsp.timer = setInterval(function () {
    var admBox = dspEl('admin-sheet');
    if (rkDsp.embedded) { if (!admBox || admBox.hidden) return; }
    else if (dspEl('dsp-sheet').hidden) return;
    try { if (window.__rkIdleReset) window.__rkIdleReset(); } catch (eIdle) {}   /* 관제를 보는 동안 창이 스스로 닫히지 않게 */
    dspReload();
  }, 30000);
}
function dspEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function dspRows() {
  return dspItems().filter(function (r) { return dspPass(r); });
}
function dspRenderCats() {
  var box = dspEl('dsp-cats'), i, h, m;
  var base = dspItems().filter(function (r) { return dspPass(r, { noStatus: true, noCat: true }); });
  var list = dspCatList(), cn = {};
  for (i = 0; i < list.length; i++) cn[list[i].k] = 0;
  for (i = 0; i < base.length; i++) { m = dspCatOf(base[i]); if (m.cat && cn[m.cat] != null) cn[m.cat]++; }
  if (box) {
    h = '<button type="button" class="dsp-cat' + (rkDsp.cat ? '' : ' on') + '" data-k="" onclick="dspCatPick(this)">전체 <b>' + base.length + '</b></button>';
    for (i = 0; i < list.length; i++) {
      var c = list[i];
      h += '<button type="button" class="dsp-cat' + (rkDsp.cat === c.k ? ' on' : '') + '" data-k="' + dspEsc(c.k) + '" onclick="dspCatPick(this)" aria-pressed="' + (rkDsp.cat === c.k ? 'true' : 'false') + '"><i style="background:' + c.c + '" aria-hidden="true"></i>' + dspEsc(c.k) + ' <b>' + (cn[c.k] || 0) + '</b></button>';
    }
    box.innerHTML = h;
  }
  var sb = dspEl('dsp-subs');
  if (!sb) return;
  var cat = dspCatByKey(rkDsp.cat);
  if (!cat || !cat.subs || !cat.subs.length) { sb.hidden = true; sb.innerHTML = ''; return; }
  var base2 = dspItems().filter(function (r) { return dspPass(r, { noStatus: true, noSub: true }); });
  var sn = {}, subless = 0;
  for (i = 0; i < base2.length; i++) { m = dspCatOf(base2[i]); if (!m.sub) subless++; else sn[m.sub] = (sn[m.sub] || 0) + 1; }
  var sh = '<button type="button" class="dsp-sub' + (rkDsp.sub ? '' : ' on') + '" data-k="" onclick="dspSubPick(this)">전체 <b>' + base2.length + '</b></button>';
  for (i = 0; i < cat.subs.length; i++) {
    var s = cat.subs[i];
    sh += '<button type="button" class="dsp-sub' + (rkDsp.sub === s.k ? ' on' : '') + '" data-k="' + dspEsc(s.k) + '" onclick="dspSubPick(this)" aria-pressed="' + (rkDsp.sub === s.k ? 'true' : 'false') + '">' + dspEsc(s.k) + ' <b>' + (sn[s.k] || 0) + '</b></button>';
  }
  sb.innerHTML = sh;
  sb.hidden = false;
}
function dspRenderTotals() {
  var totBox = dspEl('dsp-tot');
  if (!totBox) return;
  var sel = dspItems().filter(function (r) { return dspPass(r, { noStatus: true }); });
  var on = 0, off = 0, dis = 0, i;
  for (i = 0; i < sel.length; i++) { if (sel[i].disabled) dis++; else if (sel[i].locOn) on++; else off++; }
  totBox.innerHTML = '<div><b>' + sel.length + '</b><span>출동회원</span></div>'
    + '<div class="gr"><b>' + on + '</b><span>수신 중</span></div>'
    + '<div class="rd"><b>' + off + '</b><span>꺼둠</span></div>'
    + '<div class="gy"><b>' + dis + '</b><span>강제 중지</span></div>';
}
function dspRenderRegions() {
  var rg = dspEl('dsp-regions');
  if (!rg) return;
  var rows = dspItems().filter(function (r) { return dspPass(r, { noRegion: true }); });
  var st = {}, i, name, n, cls, h = '';
  for (i = 0; i < DSP_REGIONS.length; i++) st[DSP_REGIONS[i]] = 0;
  for (i = 0; i < rows.length; i++) { var k = rows[i].reg || ''; if (st.hasOwnProperty(k)) st[k]++; }
  for (i = 0; i < DSP_REGIONS.length; i++) {
    name = DSP_REGIONS[i]; n = st[name] || 0;
    cls = 'dsp-rg' + (n === 0 ? ' zero' : (n <= 2 ? ' few' : '')) + (rkDsp.region === name ? ' on' : '');
    h += '<button type="button" class="' + cls + '" data-r="' + name + '" onclick="dspRegionPick(this)"><b>' + name + '</b><i>' + n + '명</i></button>';
  }
  rg.innerHTML = h;
  var lab = dspEl('dsp-reg-sub');
  if (lab) {
    var bits = [];
    if (rkDsp.cat) bits.push(rkDsp.cat + (rkDsp.sub ? ' · ' + rkDsp.sub : ''));
    if (rkDsp.filter === 'on') bits.push('수신 중');
    else if (rkDsp.filter === 'off') bits.push('꺼둠');
    else if (rkDsp.filter === 'block') bits.push('강제 중지');
    lab.textContent = bits.length ? (bits.join(' · ') + ' ' + rows.length + '명') : '지역을 누르면 그 지역만';
  }
}
function dspRenderLegend() {
  var box = dspEl('dsp-legend');
  if (!box) return;
  var list = dspCatList(), h = '<span class="dsp-lg"><b>핀 색 = 업종</b></span>', i;
  for (i = 0; i < list.length; i++) h += '<span class="dsp-lg"><i style="background:' + list[i].c + '" aria-hidden="true"></i>' + dspEsc(list[i].k) + '</span>';
  h += '<span class="dsp-lg"><s class="lg-on"></s>수신 중</span>'
    + '<span class="dsp-lg"><s class="lg-off"></s>꺼둠</span>'
    + '<span class="dsp-lg"><s class="lg-bl"></s>강제 중지</span>';
  box.innerHTML = h;
}
function dspRender() {
  var d = rkDsp.data;
  if (!d) return;
  dspRenderCats();
  dspRenderTotals();
  dspRenderRegions();
  dspRenderLegend();
  dspDrawMap();
  dspRenderList();
}
function dspRegionPick(btn) {
  var r = btn ? btn.getAttribute('data-r') : '';
  rkDsp.region = (rkDsp.region === r) ? '' : r;
  dspRender();
  try { setToast(rkDsp.region ? (' ' + rkDsp.region + ' 회원만 보입니다.') : '전국 전체 회원을 봅니다.'); } catch (e) {}
}
function dspCatPick(btn) {
  var k = btn ? String(btn.getAttribute('data-k') || '') : '';
  rkDsp.cat = (rkDsp.cat === k) ? '' : k;
  rkDsp.sub = '';
  dspRender();
  try { setToast(rkDsp.cat ? (' ' + rkDsp.cat + ' 회원만 보입니다.' + (dspCatByKey(rkDsp.cat) && dspCatByKey(rkDsp.cat).subs.length ? ' 아래 세부 업종에서 더 좁혀 보세요.' : '')) : ' 전체 업종을 봅니다.'); } catch (e) {}
}
function dspSubPick(btn) {
  var k = btn ? String(btn.getAttribute('data-k') || '') : '';
  rkDsp.sub = (rkDsp.sub === k) ? '' : k;
  dspRender();
  try { setToast((rkDsp.cat || '업종') + (rkDsp.sub ? ' · ' + rkDsp.sub + ' 회원만 보입니다.' : ' 전체 회원을 봅니다.')); } catch (e) {}
}
function dspFilter(f) {
  rkDsp.filter = f || 'all';
  var bs = document.querySelectorAll('#dsp-sheet .dsp-fl');
  for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i].getAttribute('data-f') === rkDsp.filter);
  dspRenderRegions();
  dspDrawMap();
  dspRenderList();
}
function dspListToggle() {
  rkDsp.listOpen = !rkDsp.listOpen;
  var list = dspEl('dsp-list'), tg = dspEl('dsp-list-tg'), tx = dspEl('dsp-list-tx');
  if (list) list.hidden = !rkDsp.listOpen;
  if (tg) { tg.setAttribute('aria-expanded', rkDsp.listOpen ? 'true' : 'false'); tg.classList.toggle('open', rkDsp.listOpen); }
  if (tx) tx.textContent = rkDsp.listOpen ? '기사·출동업체 명단 접기' : '기사·출동업체 명단 펼치기';
}
function dspSince(ms) {
  if (!ms) return '';
  var s = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (s < 60) return s + '초 전';
  if (s < 3600) return Math.round(s / 60) + '분 전';
  if (s < 86400) return Math.round(s / 3600) + '시간 전';
  return Math.round(s / 86400) + '일 전';
}
function dspKstMs(str) {
  if (!str) return 0;
  var m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(str);
  if (!m) return 0;
  try { return Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] - 9, +m[5]); } catch (e) { return 0; }
}
function dspRenderList() {
  var box = dspEl('dsp-list');
  if (!box) return;
  var rows = dspRows();
  if (!rows.length) { box.innerHTML = '<div class="dsp-empty">이 조건에 맞는 출동회원이 아직 없습니다.</div>'; return; }
  var h = '';
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    var cls = 'dsp-row' + (r.disabled ? ' block' : (r.locOn ? ' on' : ''));
    var dot = 'dsp-dot' + (r.disabled ? ' block' : (r.locOn ? ' on' : ''));
    var stt = r.disabled ? ' 강제 중지 (관제 제외)' : (r.locOn ? ' 위치 수신 중' : ' 위치 꺼둠');
    var upd = r.locUpdatedAt ? (' · ' + dspSince(dspKstMs(r.locUpdatedAt))) : '';
    var coord = (r.lat != null && r.lng != null) ? (' ' + Number(r.lat).toFixed(4) + ', ' + Number(r.lng).toFixed(4)) : ' 위치 받은 적 없음';
    /* v516 — 업종 색 점 + 대분류·소분류 배지 (예: 타이어·빵구 · 출장빵구) */
    var m = dspCatOf(r);
    var badge = '<div class="dsp-row-bd">';
    if (m.cat) {
      badge += '<span class="dsp-badge"><i style="background:' + m.c + '" aria-hidden="true"></i>' + dspEsc(m.cat) + (m.sub ? ' · ' + dspEsc(m.sub) : '') + '</span>';
    }
    if (r.kind && r.kind !== m.cat) badge += '<span class="dsp-badge-kind">' + dspEsc(r.kind) + '</span>';
    if (m.corp) badge += '<span class="dsp-badge-kind"> 회사 공간' + (r.fleetCode ? ' · ' + dspEsc(r.fleetCode) : '') + '</span>';
    badge += '</div>';
    h += '<div class="' + cls + '">'
      + '<div class="dsp-row-t"><span class="' + dot + '" aria-hidden="true"></span><b>' + dspEsc(r.name || '이름 없음') + '</b>'
      + '<span style="margin-left:auto;font-size:10.5px;font-weight:900;color:#64748b;">' + dspEsc(r.reg || '지역 미상') + '</span></div>'
      + badge
      + '<div class="dsp-row-m">' + stt + upd + '</div>'
      + '<div class="dsp-row-m">' + (r.vehicleNo ? (' ' + dspEsc(r.vehicleNo) + ' · ') : '') + dspEsc(r.equip || '장비 미입력') + ' · ' + dspEsc(r.area || '지역 미입력') + '</div>'
      + '<div class="dsp-row-m">' + coord + '</div>'
      + '<div class="dsp-row-b">'
      + (r.disabled
        ? '<button type="button" class="dsp-btn on" onclick="dspControl(\'' + dspEsc(r.id) + '\',\'on\')"> 차단 해제</button>'
        : '<button type="button" class="dsp-btn off" onclick="dspControl(\'' + dspEsc(r.id) + '\',\'off\')"> 강제 끄기</button>')
      + '<button type="button" class="dsp-btn req" onclick="dspControl(\'' + dspEsc(r.id) + '\',\'ping\')"> 위치 켜기 요청</button>'
      + (r.tel || r.mobile ? '<a class="dsp-btn" style="text-align:center;text-decoration:none;line-height:1.4;" href="' + dspSmsHref(r) + '"> 문자</a>' : '')
      + (r.tel || r.mobile ? '<a class="dsp-btn" style="text-align:center;text-decoration:none;line-height:1.4;" href="tel:' + String(r.tel || r.mobile).replace(/[^0-9]/g, '') + '"> 전화</a>' : '')
      + '</div></div>';
  }
  box.innerHTML = h;
}
function dspSmsHref(r) {
  var num = String(r.tel || r.mobile || '').replace(/[^0-9]/g, '');
  var body = '[렉카연대 관제] ' + (r.name || '') + ' 대표님, 대표님이 위치공유 켜기를 요청했습니다. 24시 앱을 열고 [출동회원(기사용) → 위치공유 ON]을 눌러 주세요. 문의 1599-4984';
  return 'sms:' + num + (/iPhone|iPad|iPod/.test(navigator.userAgent || '') ? '&' : '?') + 'body=' + encodeURIComponent(body);
}
function dspControl(id, action) {
  var t = dspTok();
  if (!t) return;
  if (action === 'off' && !confirm(' 이 회원의 위치 수신을 강제로 끌까요?\n\n· 손님 검색·지도·레키 추천·관제 문자에서 즉시 빠집니다.\n· 회원이 자기 폰에서 켜도 서버에서 차단됩니다.')) return;
  fetch(RK_AI_URL + '/api/admin/dispatch/control', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Rekka-Admin': t }, cache: 'no-store',
    body: JSON.stringify({ id: id, action: action })
  }).then(function (r) { return r.json(); }).then(function (j) {
    if (!j || !j.ok) { try { setToast(' 적용하지 못했어요.'); } catch (e) {} return; }
    try {
      setToast(action === 'off' ? ' 강제 끄기 완료 — 손님 검색·지도에서 즉시 빠졌습니다.'
        : action === 'on' ? ' 차단을 풀었습니다. 다시 목록에 나옵니다.'
        : ' 위치 켜기 요청을 보냈습니다. 앱이 켜져 있으면 바로 팝업이 뜹니다.');
    } catch (e2) {}
    dspReload();
  }).catch(function () { try { setToast('서버에 연결하지 못했어요.'); } catch (e3) {} });
}
function dspPinChange() {
  var np = prompt('새 관리자 PIN (숫자 4~8자리)');
  if (np == null) return;
  np = String(np).replace(/[^0-9]/g, '');
  if (np.length < 4) { alert('PIN 은 숫자 4자리 이상으로 정해 주세요.'); return; }
  var t = dspTok();
  fetch(RK_AI_URL + '/api/admin/dispatch/pin', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Rekka-Admin': t }, cache: 'no-store',
    body: JSON.stringify({ pin: np })
  }).then(function (r) { return r.json(); }).then(function (j) {
    if (j && j.ok && j.token) {
      try { localStorage.setItem(RK_DSP_TOK, String(j.token)); } catch (e) {}
      alert(' PIN 을 바꿨습니다. 다음부터 새 PIN 으로 여세요.');
    } else alert('PIN 을 바꾸지 못했어요.');
  }).catch(function () { alert('서버에 연결하지 못했어요.'); });
}
var rkMapFs = { on: false, pushed: false, fromPop: false, parentZ: '', parentZSet: false };
function dspMapFsParent(box) {
  try { return box.closest('.reg-sheet, .dsp-sheet, .rkl-sheet'); } catch (e) { return null; }
}
function dspMapFull(on) {
  var box = dspEl('dsp-mapbox');
  if (!box) return false;
  var next = (typeof on === 'boolean') ? !!on : !rkMapFs.on;
  if (next === rkMapFs.on && box.classList.contains('dsp-fs') === next) return true;
  rkMapFs.on = next;
  rkDsp.full = next;
  try { box.classList.toggle('dsp-fs', next); } catch (e0) {}
  /* 지도가 든 창 자체를 가장 위로 — 다른 창이 지도 위에 깔리지 않게 */
  var par = dspMapFsParent(box);
  if (par) {
    try {
      if (next) {
        if (!rkMapFs.parentZSet) { rkMapFs.parentZ = par.style.zIndex || ''; rkMapFs.parentZSet = true; }
        par.style.setProperty('z-index', '900', 'important');
      } else if (rkMapFs.parentZSet) {
        par.style.removeProperty('z-index');
        if (rkMapFs.parentZ) par.style.zIndex = rkMapFs.parentZ;
        rkMapFs.parentZSet = false; rkMapFs.parentZ = '';
      }
    } catch (eZ) {}
  }
  if (next) {
    /* 폰의 < 가 지도만 되돌리게 히스토리 한 칸 — 지금 누른 그 순간(포인터업·클릭)에 동기로 */
    try { if (typeof rkHistPush === 'function') rkHistPush('dsp-mapfs'); } catch (eH) {}
    rkMapFs.pushed = true;
  } else if (rkMapFs.pushed) {
    rkMapFs.pushed = false;
    /*  복원으로 닫을 때만 그 칸을 물린다(< 로 닫힌 경우는 이미 물려졌다) */
    try { if (typeof rkHistWithdraw === 'function' && !rkMapFs.fromPop) rkHistWithdraw('dsp-mapfs'); } catch (eH2) {}
  }
  var z = dspEl('dsp-zoom');
  if (z) z.textContent = next ? ' 작게 보기' : ' 크게 보기';
  var re = function () {
    try { if (rkDsp.map && rkDsp.map.invalidateSize) rkDsp.map.invalidateSize({ animate: false }); } catch (e1) {}
  };
  setTimeout(re, 40);
  setTimeout(re, 220);
  setTimeout(re, 520);
  try {
    setToast(next ? ' 지도 전체화면 — 지도를 다시 누르거나  복원(폰 <)을 누르면 원래 관리자 화면입니다.'
                  : ' 원래 관리자 화면으로 돌아왔어요.');
  } catch (e2) {}
  return true;
}
function dspZoom(forceOn) { return dspMapFull(forceOn); }
function rkMapFsSilentExit() {
  var box = dspEl('dsp-mapbox');
  if (!box || !box.classList.contains('dsp-fs')) return false;
  rkMapFs.on = false; rkDsp.full = false; rkMapFs.pushed = false;
  try { box.classList.remove('dsp-fs'); } catch (e0) {}
  var par = dspMapFsParent(box);
  if (par && rkMapFs.parentZSet) {
    try { par.style.removeProperty('z-index'); if (rkMapFs.parentZ) par.style.zIndex = rkMapFs.parentZ; } catch (e1) {}
    rkMapFs.parentZSet = false; rkMapFs.parentZ = '';
  }
  var z = dspEl('dsp-zoom'); if (z) z.textContent = ' 크게 보기';
  return true;
}
try { window.dspMapFull = dspMapFull; window.rkMapFsSilentExit = rkMapFsSilentExit; window.dspZoom = dspZoom; } catch (eFsX) {}
function dspMapTapBlocked(tg) {
  try {
    if (!tg || !tg.closest) return false;
    return !!tg.closest('.leaflet-control, .leaflet-marker-icon, .leaflet-popup, .dsp-zoom, .dsp-fschip, button, a, input, span[title]');
  } catch (e) { return false; }
}
function dspMapTapBind() {
  var box = dspEl('dsp-mapbox');
  if (!box || box.getAttribute('data-fstap') === '1') return;
  try { box.setAttribute('data-fstap', '1'); } catch (eA) {}
  var sx = 0, sy = 0, at = 0, live = false, moved = false, multi = false;
  box.addEventListener('pointerdown', function (ev) {
    if (ev.button != null && ev.button !== 0) { live = false; return; }
    live = true; moved = false;
    multi = (ev.pointerType === 'touch' && ev.isPrimary === false);
    sx = ev.clientX; sy = ev.clientY; at = Date.now();
  }, { passive: true });
  box.addEventListener('pointermove', function (ev) {
    if (!live) return;
    if (Math.abs(ev.clientX - sx) > 6 || Math.abs(ev.clientY - sy) > 6) moved = true;
  }, { passive: true });
  box.addEventListener('pointercancel', function () { live = false; multi = true; }, { passive: true });
  box.addEventListener('pointerup', function (ev) {
    if (!live) return;
    live = false;
    if (moved || multi) return;                    /* 드래그·핀치로 본 것 */
    if (Date.now() - at > 900) return;             /* 길게 누른 것 */
    if (dspMapTapBlocked(ev.target)) return;       /* 마커·팝업·줌 버튼· 복원 */
    dspMapFull();
  }, { passive: true });
}
function dspMapTap() { dspMapFull(); return true; }
function dspLeaflet(cb) {
  if (window.L && window.L.map) return cb(true);
  if (rkDsp.leaflet === 1) return cb(true);
  if (rkDsp.leaflet === 2) return cb(false);
  rkDsp.leaflet = 1;
  var css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
  document.head.appendChild(css);
  var js = document.createElement('script');
  js.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
  js.onload = function () { cb(!!(window.L && window.L.map)); };
  js.onerror = function () { rkDsp.leaflet = 2; cb(false); };
  setTimeout(function () { if (!(window.L && window.L.map) && rkDsp.leaflet === 1) { rkDsp.leaflet = 2; cb(false); } }, 6000);
  document.head.appendChild(js);
}
function dspPins() {
  var rows = dspRows(), out = [];
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i], lat = r.lat, lng = r.lng;
    if (lat == null || lng == null) {
      var c = DSP_CENTROID[r.reg || ''] || null;
      if (!c) continue;
      lat = c[0] + (i % 5) * 0.12 - 0.24;
      lng = c[1] + (i % 4) * 0.16 - 0.24;
    }
    var m = dspCatOf(r);
    out.push({ r: r, lat: lat, lng: lng, kind: r.disabled ? 'block' : (r.locOn ? 'on' : 'off'), ci: m.ci, col: m.c || '#64748b', corp: m.corp });
  }
  return out;
}
function dspDrawMap() {
  var host = dspEl('dsp-map'), msg = dspEl('dsp-mapmsg');
  if (!host) return;
  /* v533 — 지도 상자에 톡 감지기를 한 번만 붙인다(Leaflet·간이 지도 공통) */
  try { dspMapTapBind(); } catch (eBind) {}
  var pins = dspPins();
  dspLeaflet(function (ok) {
    if (ok) {
      if (!rkDsp.map) {
        rkDsp.map = L.map(host, { zoomControl: true, attributionControl: false }).setView([36.4, 127.8], rkDsp.full ? 7 : 6);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18 }).addTo(rkDsp.map);
        /* v533 — 지도 배경 톡 = 전체화면 토글은 지도 상자의 포인터 감지기(dspMapTapBind)가 맡는다.
           Leaflet 자체 click 에 걸면 드래그·핀치 뒤에도 토글돼 버리므로 걸지 않는다. */
      }
      if (rkDsp.layer) { try { rkDsp.map.removeLayer(rkDsp.layer); } catch (e) {} }
      rkDsp.layer = L.layerGroup().addTo(rkDsp.map);
      var b = [];
      for (var i = 0; i < pins.length; i++) {
        var p = pins[i];
        /* v516 — 업종 색(채움) + 수신 상태(테두리·글로우) — 확대/축소에도 잔상 없는 DOM 핀 */
        var mk = L.marker([p.lat, p.lng], {
          icon: L.divIcon({
            className: 'dsp-pinwrap',
            html: '<i class="dsp-pinmark c' + (p.ci >= 0 ? p.ci : 9) + ' st-' + p.kind + (p.corp ? ' corp' : '') + '" aria-hidden="true"></i>',
            iconSize: [18, 18], iconAnchor: [9, 9]
          }),
          keyboard: false
        }).addTo(rkDsp.layer);
        var cnm = dspCatOf(p.r);
        mk.bindPopup('<b>' + dspEsc(p.r.name || '') + '</b><br>'
          + (cnm.cat ? ('<span style="color:' + cnm.c + ';font-weight:900;">● ' + dspEsc(cnm.cat) + (cnm.sub ? ' · ' + dspEsc(cnm.sub) : '') + '</span><br>') : '')
          + dspEsc(p.r.reg || '') + ' · '
          + (p.r.disabled ? ' 강제 중지' : (p.r.locOn ? ' 수신 중' : ' 꺼둠'))
          + (p.r.vehicleNo ? ('<br> ' + dspEsc(p.r.vehicleNo)) : '')
          + (p.r.equip ? ('<br>' + dspEsc(p.r.equip)) : ''));

        b.push([p.lat, p.lng]);
      }
      if (b.length) { try { rkDsp.map.fitBounds(b, { padding: [26, 26], maxZoom: 10 }); } catch (e2) {} }
      try { rkDsp.map.invalidateSize(); } catch (e3) {}
      var _c = { on: 0, off: 0, block: 0 };
      for (var _i = 0; _i < pins.length; _i++) _c[pins[_i].kind] = (_c[pins[_i].kind] || 0) + 1;
      if (msg) msg.textContent = ' 수신 중 ' + _c.on + ' ·  꺼둠 ' + _c.off + ' ·  강제 중지 ' + _c.block + ' · 핀을 누르면 회원 정보';
      return;
    }
    /* 간이 지도(Leaflet 을 못 받았을 때) — 좌표를 그대로 그려 핀·지역을 보여 준다 */
    /* v533 — 간이 지도의 톡 감지도 상자 포인터 감지기가 맡는다(핀 span 은 제외) */
    var W = host.clientWidth || 340, H = host.clientHeight || 240;
    var LAT0 = 38.9, LAT1 = 32.9, LNG0 = 124.2, LNG1 = 132.2;
    var h = '<div style="position:absolute;inset:0;background:linear-gradient(#e0f2fe,#f0f9ff);">';
    h += '<div style="position:absolute;inset:0;background-image:linear-gradient(rgba(148,163,184,.22) 1px,transparent 1px),linear-gradient(90deg,rgba(148,163,184,.22) 1px,transparent 1px);background-size:34px 34px;"></div>';
    for (var k = 0; k < DSP_REGIONS.length; k++) {
      var nm = DSP_REGIONS[k], cc = DSP_CENTROID[nm];
      var lx = ((cc[1] - LNG0) / (LNG1 - LNG0)) * W, ly = ((LAT0 - cc[0]) / (LAT0 - LAT1)) * H;
      var cnt = (rkDsp.data.stats || {})[nm] || 0;
      h += '<span style="position:absolute;left:' + (lx - 12) + 'px;top:' + (ly - 8) + 'px;font-size:9.5px;font-weight:900;color:' + (cnt ? '#0f172a' : '#94a3b8') + ';">' + nm + '</span>';
    }
    for (var j = 0; j < pins.length; j++) {
      var pj = pins[j];
      var px = ((pj.lng - LNG0) / (LNG1 - LNG0)) * W, py = ((LAT0 - pj.lat) / (LAT0 - LAT1)) * H;
      var ring = pj.kind === 'block' ? '#0f172a' : (pj.kind === 'on' ? '#22c55e' : '#ef4444');
      var op = pj.kind === 'off' ? .6 : 1;
      h += '<span title="' + dspEsc(pj.r.name) + '" style="position:absolute;left:' + (px - 7) + 'px;top:' + (py - 7) + 'px;width:14px;height:14px;border-radius:50%;background:' + (pj.kind === 'block' ? '#334155' : pj.col) + ';border:2.5px solid ' + ring + ';opacity:' + op + ';box-shadow:0 1px 4px rgba(0,0,0,.45);"></span>';
    }
    h += '</div>';
    host.innerHTML = h;
    var _c2 = { on: 0, off: 0, block: 0 };
    for (var _j2 = 0; _j2 < pins.length; _j2++) _c2[pins[_j2].kind] = (_c2[pins[_j2].kind] || 0) + 1;
    if (msg) msg.textContent = '간이 지도 —  수신 중 ' + _c2.on + ' ·  꺼둠 ' + _c2.off + ' ·  강제 중지 ' + _c2.block;
  });
}
(function () {
  function boot() {
    try {
      var q = new URLSearchParams(location.search || '');
      if (String(q.get('admin') || '').toLowerCase() !== 'dispatch') return;
      openDispatchAdmin();
    } catch (e) {}
  }
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 700); });
    else setTimeout(boot, 700);
    setTimeout(boot, 1800);
  } catch (e2) {}
})();
var RK_FL_LOC_LS = 'rk-fleet-loc-v1';
var rkFlLocT = { watch: 0, timer: 0, poll: 0, pos: null, asking: false };
function flLocStore() {
  try { var o = JSON.parse(localStorage.getItem(RK_FL_LOC_LS) || '{}'); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; }
}
function flLocSave(o) { try { localStorage.setItem(RK_FL_LOC_LS, JSON.stringify(o || {})); } catch (e) {} }
function flLocRec() {
  var st = flLocStore();
  return {
    id: String(st.id || ''),
    code: String(rkFl.code || st.code || ''),
    name: String(rkFl.name || st.name || ''),
    tel: String(rkFl.managerPhone || st.tel || ''),
    mgr: String(rkFl.manager || st.mgr || '')
  };
}
function flLocPaint() {
  var st = flLocStore();
  var same = !st.code || !rkFl.code || st.code === rkFl.code;
  var on = !!(st.on && same);
  var sw = document.getElementById('fl-loc-sw');
  var box = document.getElementById('fl-loc-box');
  var tx = document.getElementById('fl-loc-state-tx');
  var lock = document.getElementById('fl-loc-lock');
  if (sw) { sw.classList.toggle('on', on); sw.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  if (box) box.classList.toggle('on', on);
  if (tx) tx.textContent = on ? '위치공유 실행 중 (20초마다 전송)' : '위치공유 꺼둠 (미전송)';
  if (lock) lock.hidden = !st.disabled;
}
function flLocEnsure(cb) {
  var rec = flLocRec();
  var st = flLocStore();
  if (!rec.name && !rec.tel) { if (cb) cb('', { error: 'no_name' }); return; }
  if (rec.id && st.code === rec.code && st.name === rec.name) { if (cb) cb(rec.id, { ok: true, reused: 1 }); return; }
  var body = {
    name: rec.name || (rec.mgr ? (rec.mgr + ' 담당') : '법인·물류'),
    tel: rec.tel || '',
    mgr: rec.mgr || '',
    kind: '법인·물류',
    corp: 1,
    fleetCode: rec.code || '',
    area: '전국',
    isDriver: 1,
    equip: '법인·물류 담당자'
  };
  fetch(RK_AI_URL + '/api/partners', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
    body: JSON.stringify(body)
  }).then(function (r) { return r.json(); }).then(function (j) {
    var id = String((j && (j.id || (j.ids && j.ids[0]))) || '');
    if (id) {
      st.id = id; st.code = rec.code; st.name = body.name; st.tel = rec.tel; st.mgr = rec.mgr;
      flLocSave(st);
    }
    if (cb) cb(id, j || {});
  }).catch(function () { if (cb) cb('', { error: 'net' }); });
}
function flLocToggle() {
  var st = flLocStore();
  if (st.disabled) {
    try { setToast(' 대표님이 관제에서 이 회사의 위치 수신을 강제로 중지했습니다.'); } catch (e) {}
    flLocPaint();
    return false;
  }
  if (st.on) return flLocOff();
  return flLocOn();
}
function flLocOn() {
  if (!navigator.geolocation) { try { setToast('이 폰에서는 위치를 켤 수 없어요.'); } catch (e) {} return false; }
  var rec = flLocRec();
  if (!rec.name && !rec.tel) { try { setToast('먼저  회사 정보(회사명·담당자 연락처)를 저장해 주세요.'); } catch (e2) {} return false; }
  if (rkFlLocT.asking) return false;
  rkFlLocT.asking = true;
  try { setToast(' 법인·물류 위치공유를 켜는 중…'); } catch (e3) {}
  flLocEnsure(function (id, j) {
    rkFlLocT.asking = false;
    if (!id) { try { setToast(j && j.error === 'net' ? '서버에 연결하지 못했어요. 잠시 뒤 다시 눌러 주세요.' : '위치공유를 켜지 못했어요. 회사 정보를 확인해 주세요.'); } catch (e4) {} return; }
    var st = flLocStore();
    st.on = 1; st.at = Date.now(); st.id = id;
    st.code = rec.code; st.name = rec.name; st.tel = rec.tel; st.mgr = rec.mgr;
    flLocSave(st);
    flLocPaint();
    try { setToast(' 법인·물류 위치공유를 켰어요. 대표님 관제 지도에  로 표시됩니다.'); } catch (e5) {}
    flLocWatchStart();
    flLocPing();
    flLocPollStart();
  });
  return true;
}
function flLocOff() {
  var st = flLocStore();
  st.on = 0; st.at = Date.now();
  flLocSave(st);
  flLocPaint();
  flLocWatchStop();
  if (st.id) {
    var rec = flLocRec();
    try {
      fetch(RK_AI_URL + '/api/dispatch/ping', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
        body: JSON.stringify({ id: st.id, name: rec.name, tel: rec.tel, locOn: false })
      }).catch(function () {});
    } catch (e) {}
  }
  try { setToast(' 법인·물류 위치공유를 껐어요. 지금부터 위치가 전송되지 않습니다.'); } catch (e2) {}
  return false;
}
function flLocWatchStart() {
  if (rkFlLocT.watch) return;
  try {
    rkFlLocT.watch = navigator.geolocation.watchPosition(function (p) {
      rkFlLocT.pos = { lat: p.coords.latitude, lng: p.coords.longitude };
    }, function () {}, { enableHighAccuracy: true, timeout: 20000, maximumAge: 15000 });
  } catch (e) {}
  if (rkFlLocT.timer) clearInterval(rkFlLocT.timer);
  rkFlLocT.timer = setInterval(function () { flLocPing(); }, 20000);
}
function flLocWatchStop() {
  if (rkFlLocT.watch) { try { navigator.geolocation.clearWatch(rkFlLocT.watch); } catch (e) {} rkFlLocT.watch = 0; }
  if (rkFlLocT.timer) { clearInterval(rkFlLocT.timer); rkFlLocT.timer = 0; }
}
function flLocPing() {
  var st = flLocStore();
  if (!st.on || !st.id) return;
  var rec = flLocRec();
  var send = function (pos) {
    if (!pos) return;
    try {
      fetch(RK_AI_URL + '/api/dispatch/ping', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
        body: JSON.stringify({ id: st.id, name: rec.name, tel: rec.tel, lat: pos.lat, lng: pos.lng, locOn: true })
      }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        if (j && j.blocked) flLocBlocked();
      }).catch(function () {});
    } catch (e) {}
  };
  if (rkFlLocT.pos) return send(rkFlLocT.pos);
  try {
    navigator.geolocation.getCurrentPosition(function (p) {
      rkFlLocT.pos = { lat: p.coords.latitude, lng: p.coords.longitude };
      send(rkFlLocT.pos);
    }, function () {}, { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 });
  } catch (e) {}
}
function flLocBlocked() {
  var st = flLocStore();
  st.on = 0; st.disabled = 1;
  flLocSave(st);
  flLocPaint();
  flLocWatchStop();
  try { setToast(' 대표님이 관제에서 이 회사의 위치 수신을 중지했습니다.'); } catch (e) {}
}
function flLocPollStart() {
  if (rkFlLocT.poll) clearInterval(rkFlLocT.poll);
  rkFlLocT.poll = setInterval(flLocPoll, 20000);
}
function flLocPoll() {
  var st = flLocStore();
  if (!st.id) return;
  try {
    fetch(RK_AI_URL + '/api/dispatch/me?id=' + encodeURIComponent(st.id), { cache: 'no-store' }).then(function (r) {
      return r.ok ? r.json() : null;
    }).then(function (j) {
      if (!j || !j.ok) return;
      if (j.disabled) {
        if (st.on || !st.disabled) { flLocBlocked(); }
        return;
      }
      if (st.disabled) { st.disabled = 0; flLocSave(st); flLocPaint(); }
    }).catch(function () {});
  } catch (e) {}
}
(function () {
  function boot() {
    try {
      var st = flLocStore();
      if (st.on && st.disabled) { st.on = 0; flLocSave(st); }
      if (st.on) { flLocWatchStart(); flLocPing(); flLocPollStart(); }
      flLocPaint();
    } catch (e) {}
  }
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 2600); });
    else setTimeout(boot, 2600);
  } catch (e2) {}
})();