/* m25209b — index.html L25209 에서 분리 (v621) */
function replyNearbyNav(item) {
  if (!item) return false;
  if (item.lat == null || item.lng == null) return false;
  var text = item.name + '(으)로 내 위치에서 출발하는 내비게이션 창을 열었습니다.';
  var bub = addBub('ai', text + '\n아래  내비게이션 실행 창에서 카카오내비 · 티맵 · 네이버지도 · 구글지도를 눌러 바로 출발하세요.');
  say(text);
  openNaviSheet({name: item.name, address: '', lat: item.lat, lng: item.lng});
  return true;
}
var RK_OS_NUM1 = /(?:^|[^0-9])(01[016789]|02|0[3-9]\d)[-.\s]?(\d{3,4})[-.\s]?(\d{4})(?![0-9])/;
var RK_OS_NUM2 = /(?:^|[^0-9])(1[5-9]\d{2})[-.\s]?(\d{4})(?![0-9])/;
function rkOsNumText(d) {
  d = String(d || '').replace(/[^0-9]/g, '');
  if (d.length === 11) return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  if (d.length === 10) {
    if (d.slice(0, 2) === '02') return '02-' + d.slice(2, 6) + '-' + d.slice(6);
    return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
  }
  if (d.length === 9) return d.slice(0, 2) + '-' + d.slice(2, 5) + '-' + d.slice(5);
  return d.slice(0, 4) + '-' + d.slice(4);
}
function rkOsNum(t) {
  var s = String(t || ''), d = '', m = s.match(RK_OS_NUM1);
  if (m) d = m[1] + m[2] + m[3];
  else {
    m = s.match(RK_OS_NUM2);
    if (m) d = m[1] + m[2];
    else {
      /* v75 — 8자리 숫자만 말해도('49491079' · '4748 5115') 010을 붙인다 */
      m = s.match(/(?:^|[^0-9])(\d{4})[-.\s]?(\d{4})(?![0-9])/);
      if (m) d = rkTel8To010(m[1] + m[2]);
    }
  }
  if (!d) return null;
  d = rkTel8To010(d);
  if (d.length < 8 || d.length > 11) return null;
  return {digits: d, text: rkOsNumText(d)};
}
var RK_OS_DESC = /^(?:4륜|사륜|사륜구동|4wd|rv|rv차량|알브이|캠핑카|카라반|승용|승용차|차량|차|화물|화물차|트럭|버스|셀프로더|셀프로우더|셀프렉카|셀프견인|렉카셀프|어부바|어부바카|캐리어|세이프티로더|로더|렉카|견인차|견인|구난|요금|비용|견적|가격|금액|단가|표|안내표|표준요금표|요금표|보내|보내줘|보내기|전송|전달|발송|문자|카톡|팩스|sms|번호|번호로|전화|전화로|으로|로|을|를|은|는|이|가|좀|까지|현재위치|현위치)$/;
function rkOsFlat(w) { return String(w || '').toLowerCase().replace(/[\s()[\]{}.,'"“”‘’·…~!?]/g, ''); }
function rkOsDest(t) {
  var s = String(t || '');
  var m = s.match(/([^,;!?]+?)\s*까지/);
  if (!m) return '';
  var seg = m[1];
  seg = seg.replace(/(?:01[016789]|02|0[3-9]\d)[-.\s]?\d{3,4}[-.\s]?\d{4}/g, ' ');
  seg = seg.replace(/\d+(?:\.\d+)?\s*(?:톤|t\b|kg|대)/gi, ' ');
  var toks = seg.split(/\s+/), out = [], i;
  for (i = toks.length - 1; i >= 0 && out.length < 3; i--) {
    var w = toks[i].replace(/^[\[\](){}'"“”‘’]+|[\[\](){}'"“”‘’]+$/g, '').trim();
    if (!w) continue;
    var f = rkOsFlat(w);
    if (!f) continue;
    if (/^\d{9,11}$/.test(f)) break;
    if (RK_OS_DESC.test(f)) break;
    out.unshift(w);
  }
  return out.join(' ').trim();
}
function rkOsVehicle(t) {
  var s = String(t || ''), v = {label: '', equip: '', sec: 0};
  if (/셀프\s*로[더우]|셀프\s*로우더|어부바/.test(s)) v.equip = '셀프로더(어부바카)';
  else if (/셀프\s*렉카|셀프\s*견인|렉카\s*셀프|캐리어|세이프티\s*로더/.test(s)) v.equip = '셀프렉카(어부바카)';
  if (/4\s*륜|사륜|4wd/i.test(s) && /rv|캠핑|카라반|알\s*브이/i.test(s)) v.label = '4륜 RV차량';
  else if (/rv|캠핑\s*카|카라반/i.test(s)) v.label = 'RV(캠핑카) 차량';
  else if (/승용|세단|suv|경차/i.test(s)) v.label = '승용차량';
  if (!v.label) { var ton = parseTon(s); if (ton !== null) v.label = numTxt(ton) + '톤 차량'; }
  if (!v.label) { var mdl = carModelIn(s); if (mdl) v.label = mdl.name; }
  v.sec = sectionFromText(s) || 1;
  if (!v.label) v.label = FEE[v.sec - 1].name + ' 차량';
  return v;
}
function rkOsPrice(t) {
  var s = String(t || '');
  var m = s.match(/(\d+(?:\.\d+)?)\s*만\s*(?:(\d+)\s*천)?\s*원?/);
  if (m) {
    var v1 = Math.round(parseFloat(m[1]) * 10000 + (m[2] ? parseInt(m[2], 10) * 1000 : 0));
    if (v1 >= 10000 && v1 <= 10000000) return v1;
  }
  m = s.match(/(\d{1,3}(?:,\d{3})+|\d{4,8})\s*원/);
  if (m) {
    var v2 = parseInt(String(m[1]).replace(/,/g, ''), 10);
    if (v2 >= 10000 && v2 <= 10000000) return v2;
  }
  return 0;
}
function rkOneStopAsk(t) {
  var s = String(t || '');
  var num = rkOsNum(s);
  if (!num) return null;
  if (!/(보내|전송|전달|발송|문자|sms|카톡|팩스)/i.test(s)) return null;
  if (!/(견인|구난|요금|견적|비용|가격|금액|단가|요금표|안내표|표)/.test(s)) return null;
  var dest = rkOsDest(s);
  if (!dest || dest.replace(/\s/g, '').length < 2) return null;
  return {num: num, dest: dest, veh: rkOsVehicle(s), price: rkOsPrice(s)};
}
function rkOsLocalSpot(name) {
  var want = rkOsFlat(name);
  if (!want) return null;
  var keys = ['ic', 'rest'], k, i;
  for (k = 0; k < keys.length; k++) {
    var list = nearbyLocalList(keys[k]);
    for (i = 0; i < list.length; i++) {
      var nm = rkOsFlat(list[i][0]);
      if (!nm) continue;
      if (nm !== want && nm.indexOf(want) !== 0 && want.indexOf(nm) !== 0) continue;
      if (Math.abs(nm.length - want.length) > 3) continue;
      return {name: list[i][0], lat: list[i][1], lng: list[i][2], proper: true};
    }
  }
  return null;
}
function rkOsPlace(name, cb) {
  var local = rkOsLocalSpot(name);
  if (local) { cb(local); return; }
  naviGeocode(name, function (d) { cb(d ? {name: d.name || name, lat: d.lat, lng: d.lng} : null); });
}
function rkOsKm(o, d, cb) {
  var straight = Math.round(haversineKm(o.lat, o.lng, d.lat, d.lng) * 1.28);
  nearbyJson('route', {lat: o.lat, lng: o.lng, fromLat: o.lat, fromLng: o.lng, toLat: d.lat, toLng: d.lng}, 7000, function (j) {
    var rt = j && j.routes && j.routes[0];
    if (rt && rt.distance > 0) { cb({km: Math.round(rt.distance / 100) / 10, mins: Math.round(rt.duration / 60), how: 'road'}); return; }
    cb({km: straight, mins: Math.round(straight / 55 * 60), how: 'straight'});
  });
}
function rkOsSmsBody(o, km, model) {
  var lines = [];
  lines.push('[렉카연대 견인요금 안내]');
  lines.push(o.veh.label + (o.veh.equip ? ' · ' + o.veh.equip + ' 견인' : ' 견인'));
  lines.push('현재 위치 → ' + o.dest + ' 약 ' + km + 'km');
  lines.push('예상 합계 ' + won0(model.total) + ' (부가세 포함)');
  lines.push((o.price > 0 ? '협의 운임' : '국토교통부 표준요금') + ' 기준 · 실제 운행 경로에 따라 달라질 수 있습니다.');
  lines.push('문의 1599-4984');
  return lines.join('\n');
}
var rkOsSmsTried = '';
function rkOsSmsGo(o, body) {
  var url = 'sms:' + o.num.digits + '?body=' + encodeURIComponent(body);
  try { window.location.href = url; } catch (e) {}
  try { setToast(' ' + o.num.text + ' 번호로 문자 앱을 열었어요. 내용을 확인하고 보내 주세요.'); } catch (e2) {}
}
function rkOneStopRun(o) {
  if (!o) return;
  var bub = addBub('ai', ' ‘' + o.dest + '’까지 거리와 ' + o.veh.label + ' 견인요금을 계산해 '
    + o.num.text + ' 번호로 보낼 표를 만들고 있어요. 잠시만 기다려 주세요.');
  say('목적지까지 거리와 견인요금을 계산해 표를 만들고 있습니다.');
  function fail(msg) {
    if (bub && bub.parentNode) { try { setBubText(bub, msg); return; } catch (e) {} }
    addBub('ai', msg);
  }
  naviHere(function (origin) {
    if (!origin) {
      fail('현재 위치를 확인하지 못했어요.\n휴대폰 설정에서 이 페이지의 위치 권한을 허용해 주시면 ‘'
        + o.dest + '’까지 거리와 요금을 바로 계산해 표로 만들어 드립니다.');
      return;
    }
    rkOsPlace(o.dest, function (d) {
      if (d && d.proper && d.name) o.dest = d.name;   /* '매송ic' → '매송IC' */
      if (!d || d.lat == null) {
        fail('‘' + o.dest + '’ 위치를 찾지 못했어요.\n도로명 주소나 IC 이름(예: 매송IC)으로 다시 말씀해 주시면 거리·요금·표를 한 번에 만들어 드립니다.');
        return;
      }
      var dest = {name: o.dest, address: '', lat: d.lat, lng: d.lng};
      lastNavTarget = dest;
      rkOsKm(origin, dest, function (r) {
        if (!r || !(r.km > 0)) {
          fail('거리를 계산하지 못했어요. 잠시 뒤 다시 말씀해 주세요.');
          return;
        }
        var tc = timeContext();
        var cond = {load: 0, loadTon: 0, special: false, hwy: false, wx: false, night: tc.night, holiday: tc.holiday};
        try { rkNoteMemo = ''; } catch (eN) {}
        var model;
        try {
          model = quoteFeeModel({sec: o.veh.sec, km: r.km, cond: cond, label: o.veh.label,
                                 withCrane: false, hbn: 0, extras: []});
        } catch (eM) { model = null; }
        if (!model) { fail('요금표를 만들지 못했어요. 잠시 뒤 다시 말씀해 주세요.'); return; }
        /* 표에 목적지 | 작업 방식을 한 줄씩 더한다 */
        model.rows.splice(1, 0, {k: '운행 구간', v: '현재 위치 → ' + o.dest + ' (약 ' + r.km + 'km' + (r.mins ? ' · 차로 약 ' + rkMinText(r.mins) : '') + ')'});
        if (o.veh.equip) model.rows.splice(2, 0, {k: '작업 방식', v: o.veh.equip + ' 견인'});
        /* 말로 정한 금액('15만원')이 있으면 그 금액으로 — 표준요금과 다르면 협의 운임으로 적는다 */
        if (o.price > 0) {
          var stdTot = model.total;
          var headRows = model.rows.slice(0, o.veh.equip ? 3 : 2);
          headRows.push({k: '협의 운임(말씀하신 금액)', v: won0(o.price), sub: true});
          headRows.push({k: '예상 합계', v: won0(o.price)});
          model.rows = headRows;
          model.total = o.price;
          model.notes.push('말씀하신 금액으로 표를 만들었습니다. 국토교통부 표준요금은 ' + won0(stdTot) + '입니다.');
        }
        model.notes.push('거리는 도로 경로 기준 예상 거리라 실제 운행 경로 | IC | 정체에 따라 달라질 수 있습니다.');
        if (o.veh.equip) model.notes.push(o.veh.equip + ' 작업은 국토교통부 일반 견인 요금표와 다를 수 있어 현장 확인 후 확정합니다.');
        var canvas;
        try { canvas = renderQuoteTablePng(model); } catch (eR2) { fail('요금표 이미지를 만들지 못했어요.'); return; }
        var pack;
        try { pack = quotePngBytes(canvas); } catch (eP) { fail('요금표 이미지를 만들지 못했어요.'); return; }
        var body = rkOsSmsBody(o, r.km, model);
        quoteImgState = {src: pack.url, name: quotePngName(), blob: pack.blob};
        if (bub) { try { bub._imgModelMake = function () { return model; }; } catch (eIM) {} }
        try {
          quoteImgOpen(pack.url,
            ' 내 폰에 저장 |  바로 공유로 표를 보내고, 아래  버튼으로 ' + o.num.text + ' 번호에 보낼 요금 요약 문자를 준비하세요.',
            ' ' + o.dest + ' 표준요금표', {smsTo: o.num.digits, smsBody: body});
        } catch (eO) {}
        /* 답변 말풍선 — 요약 + 문자 | 표 | 내비 버튼 */
        var f = FEE[o.veh.sec - 1];
        var lines = ' ‘' + o.dest + '’까지 견인요금 표를 만들었어요.';
        lines += '\n· 차종: ' + o.veh.label + ' (' + f.name + ' · ' + f.range + ')'
              + (o.veh.equip ? '\n· 작업: ' + o.veh.equip + ' 견인' : '')
              + '\n· 거리: 현재 위치 → ' + o.dest + ' 약 ' + r.km + 'km'
              + (r.mins ? ' (차로 약 ' + rkMinText(r.mins) + ')' : '')
              + '\n· 합계: ' + won0(model.total) + (o.price > 0 ? ' (부가세 포함 · 협의 운임)' : ' (부가세 포함 · 국토교통부 표준요금)');
        lines += '\n\n표는 위 미리보기에서 저장·공유하시고, 아래 버튼을 누르면 ' + o.num.text + ' 번호로 보낼 요금 요약 문자가 준비됩니다.';
        if (r.how === 'straight') lines += '\n※ 지도 경로를 받지 못해 직선거리에 도로 보정(×1.28)을 적용한 값입니다.';
        if (bub && bub.parentNode) { try { setBubText(bub, lines); } catch (eB) { bub = addBub('ai', lines); } }
        else bub = addBub('ai', lines);
        if (bub) {
          var row = bub.querySelector('.bub-acts');
          if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
          var sb = document.createElement('a');
          sb.className = 'bub-act sms';
          sb.href = 'sms:' + o.num.digits + '?body=' + encodeURIComponent(body);
          sb.textContent = ' ' + o.num.text + '으로 문자 보내기';
          row.appendChild(sb);
          var vb = document.createElement('button');
          vb.type = 'button';
          vb.className = 'bub-act detail';
          vb.textContent = ' 표 크게 보기';
          vb.onclick = function (ev) {
            if (ev && ev.preventDefault) ev.preventDefault();
            try {
              quoteImgOpen(quoteImgState.src,
                ' 내 폰에 저장 |  바로 공유로 표를 보내고, 아래  버튼으로 ' + o.num.text + ' 번호에 보낼 요금 요약 문자를 준비하세요.',
                ' ' + o.dest + ' 표준요금표', {smsTo: o.num.digits, smsBody: body});
            } catch (e3) {}
          };
          row.appendChild(vb);
          var nb = document.createElement('button');
          nb.type = 'button';
          nb.className = 'bub-act navi';
          nb.textContent = ' 내비 실행 — ' + o.dest;
          nb.onclick = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); openNaviSheet(dest); };
          row.appendChild(nb);
        }
        say('목적지까지 ' + r.km + '킬로, 합계 ' + won0(model.total) + '입니다. 표를 만들어 문자 보내기 버튼도 준비했습니다.');
        /* 브라우저에서 문자 앱 연결을 한 번 시도한다(앱 안 미니앱 화면에서는 넘어가지 않게) */
        setTimeout(function () {
          try {
            if (rkOsSmsTried === o.num.digits) return;
            rkOsSmsTried = o.num.digits;
            if (window.self !== window.top) return;
            if (document.hidden) return;
            rkOsSmsGo(o, body);
          } catch (eSms0) {}
        }, 1500);
      });
    });
  });
}
var NAV_DEST = null;
var rkCtx = {place: null, naviApp: '', naviAt: 0, person: null, at: 0};
var RK_CTX_PLACE_MS = 30 * 60000;
var RK_CTX_NAVI_MS = 30 * 60000;
function rkCtxSetPlace(p, name) {
  if (!p && !name) return null;
  var nm = String((p && p.name) || name || '').replace(/\s+/g, ' ').trim();
  try { nm = rkStripOrdinal(nm); } catch (eOr) {}
  if (!nm) return null;
  rkCtx.place = {
    name: nm,
    lat: (p && p.lat != null) ? p.lat : null,
    lng: (p && p.lng != null) ? p.lng : null,
    address: (p && p.address) || '',
    at: Date.now()
  };
  rkCtx.at = Date.now();
  try { rkMemBump('place', nm); } catch (eMm) {}
  return rkCtx.place;
}
function rkCtxGetPlace(maxAge) {
  var p = rkCtx.place;
  if (!p || !p.name) return null;
  if (Date.now() - (p.at || 0) > (maxAge || RK_CTX_PLACE_MS)) return null;
  return p;
}
function rkCtxSetNaviApp(app) {
  if (!app) return;
  rkCtx.naviApp = String(app);
  rkCtx.naviAt = Date.now();
  try { rkMemBump('navi', String(app)); } catch (eMn) {}
}
function rkCtxGetNaviApp(maxAge) {
  if (!rkCtx.naviApp) return '';
  if (Date.now() - (rkCtx.naviAt || 0) > (maxAge || RK_CTX_NAVI_MS)) return '';
  return rkCtx.naviApp;
}
function rkCtxSetPerson(name, phone) {
  var nm = String(name || '').trim();
  if (!nm) return;
  rkCtx.person = {name: nm, phone: String(phone || '').replace(/[^0-9]/g, ''), at: Date.now()};
}
function rkCtxGetPerson(maxAge) {
  var p = rkCtx.person;
  if (!p || !p.name) return null;
  if (Date.now() - (p.at || 0) > (maxAge || 30 * 60000)) return null;
  return p;
}
function rkCtxClear() { rkCtx = {place: null, naviApp: '', naviAt: 0, person: null, at: 0}; }
var RK_MEM_KEY = 'rk-auto-memory-v1';
function rkMemLoad() {
  var o = null;
  try { o = JSON.parse(localStorage.getItem(RK_MEM_KEY) || 'null'); } catch (e) { o = null; }
  if (!o || typeof o !== 'object') o = {};
  ['vehicle', 'place', 'navi', 'people'].forEach(function (c) { if (!o[c] || typeof o[c] !== 'object') o[c] = {}; });
  if (Object.prototype.toString.call(o.fixes) !== '[object Array]') o.fixes = [];
  if (Object.prototype.toString.call(o.notes) !== '[object Array]') o.notes = [];
  return o;
}
function rkMemSave(o) { try { localStorage.setItem(RK_MEM_KEY, JSON.stringify(o)); return true; } catch (e) { return false; } }
function rkMemBump(cat, key, extra) {
  var k = String(key || '').replace(/\s+/g, ' ').trim();
  if (!k || k.length > 30) return;
  if (!/^(vehicle|place|navi|people)$/.test(cat)) return;
  var o = rkMemLoad(), box = o[cat], cur = box[k] || {n: 0};
  cur.n = (cur.n || 0) + 1;
  cur.at = Date.now();
  if (extra && typeof extra === 'object') {
    for (var kk in extra) { if (Object.prototype.hasOwnProperty.call(extra, kk) && extra[kk] != null && extra[kk] !== '') cur[kk] = extra[kk]; }
  }
  box[k] = cur;
  var keys = Object.keys(box);
  if (keys.length > 40) {
    keys.sort(function (a, b) { return (box[a].at || 0) - (box[b].at || 0); });
    while (keys.length > 40) { delete box[keys.shift()]; }
  }
  rkMemSave(o);
}
function rkMemTop(cat, num) {
  var o = rkMemLoad(), box = o[cat] || {};
  var arr = Object.keys(box).map(function (k) { return {k: k, n: box[k].n || 0, at: box[k].at || 0, v: box[k]}; });
  arr.sort(function (a, b) { return (b.n - a.n) || (b.at - a.at); });
  return arr.slice(0, num || 3);
}
function rkMemSummary() {
  var o = rkMemLoad(), out = [];
  var vh = rkMemTop('vehicle', 3).map(function (x) { return x.k; });
  if (vh.length) out.push('자주 찾는 차량: ' + vh.join(', '));
  var pl = rkMemTop('place', 3).map(function (x) { return x.k; });
  if (pl.length) out.push('자주 말한 목적지: ' + pl.join(', '));
  var nv = rkMemTop('navi', 1).map(function (x) { return x.k; });
  if (nv.length) out.push('선호 내비: ' + nv[0]);
  var pp = rkMemTop('people', 3).map(function (x) { return x.k + (x.v && x.v.phone ? '(' + x.v.phone + ')' : ''); });
  if (pp.length) out.push('자주 찾는 연락처: ' + pp.join(', '));
  if (o.fixes.length) out.push('정정한 표현: ' + o.fixes.slice(-3).map(function (f) { return (f.from || '') + '→' + (f.to || ''); }).join(', '));
  if (o.notes.length) out.push('사용자 메모: ' + o.notes.slice(-4).map(function (x) { return x.text; }).join(' / '));
  return out.join('\n').slice(0, 600);
}
function rkMemNote(text) {
  var t = String(text || '').replace(/^[\s,·:：-]+/, '').trim();
  if (!t) return false;
  var o = rkMemLoad();
  o.notes.push({text: t.slice(0, 300), at: Date.now()});
  if (o.notes.length > 50) o.notes = o.notes.slice(-50);
  rkMemSave(o);
  return true;
}
function rkMemForget(what) {
  var w = String(what || '').trim();
  if (!w) { try { localStorage.removeItem(RK_MEM_KEY); } catch (e) {} return 'all'; }
  var o = rkMemLoad(), hit = 0;
  ['vehicle', 'place', 'navi', 'people'].forEach(function (cat) {
    var box = o[cat] || {};
    Object.keys(box).forEach(function (k) {
      if (k === w || k.indexOf(w) >= 0 || w.indexOf(k) >= 0) { delete box[k]; hit++; }
    });
  });
  o.notes = o.notes.filter(function (x) { if (String(x.text).indexOf(w) >= 0) { hit++; return false; } return true; });
  o.fixes = o.fixes.filter(function (x) { if (String((x.from || '') + (x.to || '')).indexOf(w) >= 0) { hit++; return false; } return true; });
  rkMemSave(o);
  return hit;
}
function rkMemCmd(text) {
  var t = String(text || '').replace(/\s+/g, ' ').trim();
  if (!t || t.length > 300) return false;
  var mNote = t.match(/^(?:기억|메모)\s*(?:해\s*둬|해둬|해\s*놔|해놔|해\s*줘|해줘|해|해라|해놓아|해놓을게|해 둘게)?\s*(?:줘|주세요|좀)?\s*[:,]?\s*(.+)$/);
  if (mNote && !/지워|잊어|초기화|삭제|비워/.test(t)) {
    var body = String(mNote[1] || '').trim();
    if (body.length >= 2 && !/^(?:해|해줘|줘|주세요)$/.test(body)) {
      rkMemNote(body);
      addBub('ai', ' 기억해 뒀어요: “' + body + '”\n‘기억 지워’·‘기억 초기화’라고 하면 지울 수 있어요.');
      say('기억해 뒀습니다.');
      return true;
    }
  }
  if (/^(?:기억|메모)\s*(?:을|를)?\s*(?:지워|지워줘|지우|삭제|삭제해|비워|비워줘|초기화|초기화해|모두\s*지워|전부\s*지워|다\s*지워)/.test(t)
      || /^잊어\s*(?:버려|줘|버려줘|버리기)?/.test(t)) {
    var mm = t.match(/^(?:기억|메모)\s*(?:을|를)?\s*(?:지워|지워줘|지우|삭제|삭제해|비워|비워줘|초기화|초기화해)\s*(.*)$/)
          || t.match(/^잊어\s*(?:버려|줘|버려줘|버리기)?\s*(.*)$/);
    var what = String((mm && mm[1]) || '').trim();
    if (!what || /전부|모두|다|싹|초기화|전체/.test(what)) {
      rkMemForget('');
      addBub('ai', ' 저장해 둔 기억(학습·메모)을 모두 지웠어요.');
      say('기억을 모두 지웠습니다.');
    } else {
      var h = rkMemForget(what);
      addBub('ai', h ? (' “' + what + '” 관련 기억 ' + h + '개를 지웠어요.') : (' “' + what + '” 관련 기억을 찾지 못했어요.'));
      say(h ? '기억을 지웠습니다.' : '찾지 못했습니다.');
    }
    return true;
  }
  return false;
}
function rkMemLearnPlace(t) {
  var v = String(t || '').replace(/[?!.,~…]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!v || v.length > 24) return false;
  if (/전화|문자|메시지|요금|견적|비용|출동|배차|정산|청구|카메라|설정|열어|켜줘|닫아|기억|메모|날씨|검색/.test(v)) return false;
  if (/아니고|아니라|말고|아니에|아니야/.test(v)) return false;   /* 정정 문장은 '장소'가 아니다 */
  if (!/[가-힣]/.test(v)) return false;
  var flat = v.replace(/\s+/g, '');
  if (!/(?:학교|역|IC|아이씨|동|읍|면|시|군|구|약국|병원|마트|센터|공원|아파트|빌딩|터미널|공항|휴게소|나들목|저수지|낚시터)$/i.test(flat)) return false;
  rkMemBump('place', v);
  return true;
}
function rkMemFixLearn(text) {
  var t = String(text || '').replace(/\s+/g, ' ').trim();
  if (t.length < 6 || t.length > 60) return false;
  if (/요금|얼마|비용|계산|알려|뭐|어떻게|왜/.test(t)) return false;
  var m = t.match(/^(.{2,20}?)(?:이|가|은|는)?\s*아니(?:고|라|에|야|지)\s*(?:.{0,8}?)(.{2,20})$/)
       || t.match(/^(.{2,20}?)\s*(?:아니고|아니라|말고)\s*(.{2,20})$/);
  if (!m) return false;
  var a = String(m[1] || '').replace(/^(?:발음이|말이|그게|이게|저게|내가|제가)\s*/, '').trim();
  var b = String(m[2] || '').replace(/\s*(?:이야|이에요|예요|야|입니다|요)$/, '').trim();
  if (!a || !b || a === b) return false;
  var o = rkMemLoad();
  o.fixes.push({from: a.slice(0, 20), to: b.slice(0, 20), at: Date.now()});
  if (o.fixes.length > 30) o.fixes = o.fixes.slice(-30);
  rkMemSave(o);
  rkMemBump('place', b);
  /* v81 — 정정한 표현은 서버 학습 로그에도 남긴다(모든 사용자에게 적용할 재료) */
  try { rkLearnLog('correction', t, b, 'from:' + a); } catch (eLc) {}
  return true;
}
var RK_LEARN_URL = RK_AI_URL + '/api/learn/log';
var RK_LEARN_QKEY = 'rk-learn-q-v1';
var RK_LEARN_MAXQ = 40;
var RK_LEARN_BATCH = 12;
var RK_LEARN_GAP = 30000;
var rkLearnTimer = null, rkLearnLastTry = 0, rkLearnBusy = false;
function rkLearnMask(v, max) {
  var t = String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t) return '';
  t = t.replace(/\d{6}[-\s]?[1-4]\d{6}/g, '******-*******');
  t = t.replace(/\d{4}[-\s]\d{4}[-\s]\d{4}[-\s]\d{4}/g, '****-****-****-****');
  t = t.replace(/(?:\+?82[-\s]?)?0?1[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/g, '***-****-****');
  t = t.replace(/(^|[^0-9])0\d{1,2}[-.\s]\d{3,4}[-.\s]\d{4}(?![0-9])/g, '$1***-****-****');
  t = t.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '***@***');
  t = t.replace(/\d{6,}/g, '******');
  return t.slice(0, max || 160);
}
function rkLearnCtx() {
  var out = [];
  try { var p = rkCtxGetPlace(20 * 60000); if (p && p.name) out.push('장소:' + p.name); } catch (e1) {}
  try { var pr = rkCtxGetPerson(); if (pr && pr.name) out.push('인물:' + pr.name); } catch (e2) {}
  try {
    for (var i = rkAiHist.length - 1; i >= 0; i--) {
      var h = rkAiHist[i];
      if (h && h.role === 'user' && h.content) { out.push('직전:' + String(h.content).slice(0, 40)); break; }
    }
  } catch (e3) {}
  return rkLearnMask(out.join(' / '), 120);
}
function rkLearnQueue() {
  try {
    var q = JSON.parse(localStorage.getItem(RK_LEARN_QKEY) || '[]');
    return Object.prototype.toString.call(q) === '[object Array]' ? q : [];
  } catch (e) { return []; }
}
function rkLearnQueueSave(q) {
  try { localStorage.setItem(RK_LEARN_QKEY, JSON.stringify(q.slice(-RK_LEARN_MAXQ))); } catch (e) {}
}
function rkLearnLog(kind, raw, fixed, ctx) {
  try {
    var k = String(kind || '');
    if (!/^(misheard|correction|unmatched|fallback|feedback)$/.test(k)) return false;
    var r = rkLearnMask(raw, 160);
    if (!r) return false;
    var ev = {ts: Date.now(), kind: k, raw: r, fixed: rkLearnMask(fixed, 80),
              context: (ctx != null && ctx !== '') ? rkLearnMask(ctx, 120) : rkLearnCtx(), ver: 'v81'};
    var q = rkLearnQueue(), last = q[q.length - 1];
    if (last && last.kind === ev.kind && last.raw === ev.raw && last.fixed === ev.fixed) return true;
    q.push(ev);
    rkLearnQueueSave(q);
    rkLearnSchedule(q.length >= 8 ? 2500 : 20000);
    return true;
  } catch (e) { return false; }
}
function rkLearnSchedule(ms) {
  try { clearTimeout(rkLearnTimer); } catch (e) {}
  rkLearnTimer = setTimeout(function () { rkLearnFlush(); }, ms || 20000);
}
function rkLearnFlush(force) {
  if (!RK_LEARN_URL || rkLearnBusy) return false;
  var q = rkLearnQueue();
  if (!q.length) return false;
  var now = Date.now();
  if (!force && now - rkLearnLastTry < RK_LEARN_GAP) { rkLearnSchedule(RK_LEARN_GAP); return false; }
  rkLearnLastTry = now;
  var batch = q.slice(0, RK_LEARN_BATCH);
  rkLearnBusy = true;
  try {
    fetch(RK_LEARN_URL, {
      method: 'POST', mode: 'cors', keepalive: true,
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ver: 'v81', events: batch})
    }).then(function (r) {
      return (r && r.ok) ? r.json() : null;
    }).then(function (j) {
      rkLearnBusy = false;
      if (!j || j.ok !== true) { rkLearnSchedule(60000); return; }
      var left = rkLearnQueue();
      for (var i = 0; i < batch.length; i++) {
        for (var x = 0; x < left.length; x++) {
          if (left[x] && left[x].ts === batch[i].ts && left[x].kind === batch[i].kind
              && left[x].raw === batch[i].raw) { left.splice(x, 1); break; }
        }
      }
      rkLearnQueueSave(left);
      if (left.length) {
        /* 남은 것이 있으면 간격을 기다리지 않고 이어서 비운다(한 번에 12건까지) */
        try { clearTimeout(rkLearnTimer); } catch (eT3) {}
        rkLearnTimer = setTimeout(function () { rkLearnFlush(true); }, 5000);
      }
    }).catch(function () {
      rkLearnBusy = false;
      rkLearnSchedule(120000);
    });
  } catch (e) { rkLearnBusy = false; return false; }
  return true;
}
(function () {
  try {
    if (rkLearnQueue().length) setTimeout(function () { rkLearnFlush(true); }, 6000);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { try { rkLearnFlush(true); } catch (e) {} }
    });
    window.addEventListener('pagehide', function () {
      try { rkLearnFlush(true); } catch (e) {}
    });
  } catch (e) {}
})();
function rkStripOrdinal(t) {
  var v = String(t || '').trim();
  var m = v.match(/^\s*([1-9]|[일이삼사오육칠팔구십])\s*(?:번째|번|째)?\s*[.,)]?\s*(.+)$/);
  if (!m) return v;
  var rest = String(m[2] || '').trim();
  if (rest.length < 2) return v;
  if (/^(톤|호|차|시|분|개|명|km|키로|미터|%|번지|층|살|월|일|년)/.test(rest)) return v;
  return rest;
}
function rkOpenNaviToPlace(p, prefer) {
  if (!p || !p.name) return false;
  function go(d) {
    var nm = (d && d.name) || p.name;
    var dest = {name: nm, address: (d && d.address) || p.address || '',
                lat: d ? d.lat : null, lng: d ? d.lng : null};
    if (d && d.lat != null) { NAV_DEST = {name: nm, lat: d.lat, lng: d.lng}; rkCtxSetPlace(dest, nm); }
    naviPrefer = prefer || '';
    addBub('ai', ' ‘' + nm + '’ 도착지로 내비게이션 실행 창을 열었습니다.'
      + '\n아래 창에서 카카오내비 · 티맵 · 네이버지도 · 구글지도를 눌러 바로 출발하세요.');
    say('‘' + nm + '’ 길 안내를 엽니다.');
    try { openNaviSheet(dest); } catch (e) {}
  }
  if (p.lat != null && p.lng != null) { go({name: p.name, lat: p.lat, lng: p.lng, address: p.address}); return true; }
  naviGeocode(rkStripOrdinal(p.name), function (d) {
    if (!d) {
      /* 좌표를 못 찾아도 멈추지 않는다 — 지도 앱이 이름으로 검색해 길안내를 시작한다 */
      addBub('ai', '‘' + p.name + '’ 정확한 좌표는 찾지 못했어요.\n지도 앱에서 이름으로 바로 검색해 길안내를 시작합니다.');
      go({name: p.name, lat: null, lng: null, address: ''});
      return;
    }
    go(d);
  });
  return true;
}
function navDestText(low) {
  var t = String(low || '').trim();
  if (t.length < 2 || t.length > 40) return '';
  if (/견인|구난|요금|비용|얼마|출동|렉카|크레인|타이어|밧데리|배터리|잠금|폐차|보험|날씨|기상|주변|내주변|근처|가까운|제일가까운|인근|인접한|인접|빠른곳|빠른\s*곳|저수지|모텔|편의점|주유소|약국|병원|식당|카페/.test(t)) return '';
  if (/얼마나|걸려|소요|몇\s*분/.test(t)) return '';
  var s2 = t
    .replace(/(으)?로\s*(가자|가줘|갈래|가고\s*싶|가려고)/g, ' ')
    .replace(/(까지|까지\s*가|까지\s*가줘|까지\s*안내)/g, ' ')
    .replace(/(도착지|목적지|길\s*안내|경로\s*안내|네비|내비|켜줘|설정해줘|설정|알려줘|안내해줘|안내|해줘|좀|가자|가줘)/g, ' ')
    .replace(/[?？!~.,]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  s2 = s2.replace(/^['"“‘]|['"”’]$/g, '').trim();
  s2 = s2.replace(/\s*(으로|로|을|를|은|는|에|에서|까지)$/, '').trim();
  return s2.length >= 2 ? s2 : '';
}
function navGeocode(q, cb) {
  wxFindCoord(q, function (r) {
    if (r && r.lat && r.lng) { cb({name: r.name || q, lat: r.lat, lng: r.lng}); return; }
    /* 이름이 정확히 같지 않아도(인천공항 → 인천국제공항) 국내 첫 결과를 쓴다 */
    wxGeoJson(q, 4500, function (pj) {
      var fs = (pj && pj.features) || [];
      for (var fi = 0; fi < fs.length; fi++) {
        var pr = fs[fi].properties || {};
        if (pr.countrycode && pr.countrycode !== 'KR') continue;
        var cc = fs[fi].geometry && fs[fi].geometry.coordinates;
        if (!cc || cc.length < 2) continue;
        cb({name: String(pr.name || q), lat: cc[1], lng: cc[0]});
        return;
      }
      navGeoNominatim(q, cb);
    });
  });
}
function navGeoNominatim(q, cb) {
    nearbyJson('geocode', {q: q}, 4500, function (j) {
      var rows = (j && (j.results || j.elements)) || (Array.isArray(j) ? j : []);
      for (var i = 0; i < rows.length; i++) {
        var e = rows[i] || {};
        var la = parseFloat(e.lat), lo = parseFloat(e.lon);
        if (!isFinite(la) || !isFinite(lo)) continue;
        var nm = String(e.name || (e.display_name ? String(e.display_name).split(',')[0] : '') || q).trim();
        cb({name: nm || q, lat: la, lng: lo});
        return;
      }
      cb(null);
    });
}
function rkOpenUrl(url) {
  try { var w = window.open(url, '_blank'); if (w) return true; } catch (e) {}
  try { window.location.href = url; return true; } catch (e) {}
  return false;
}
function navOrigin() {
  var la, lo;
  try { la = parseFloat(lastLat); lo = parseFloat(lastLng); } catch (e) { return null; }
  if (!isFinite(la) || !isFinite(lo)) return null;
  return {lat: la, lng: lo};
}
function navUrlNaver(d) {
  var o = navOrigin();
  var dpart = d.lng + ',' + d.lat + ',' + encodeURIComponent(d.name);
  if (o) {
    return 'https://map.naver.com/v5/directions/' + o.lng + ',' + o.lat + ',' + encodeURIComponent('내 위치')
      + '/' + dpart + '/-/car';
  }
  return 'https://map.naver.com/v5/directions/-/-/' + dpart + '/-/car';
}
function navUrlKakao(d) {
  return 'https://map.kakao.com/link/to/' + encodeURIComponent(d.name) + ',' + d.lat + ',' + d.lng;
}
function navAppUrl(kind, d) {
  var o = navOrigin();
  var sPart = o ? ('&slat=' + o.lat + '&slng=' + o.lng + '&sname=' + encodeURIComponent('내 위치')) : '';
  if (kind === 'naver') {
    return 'nmap://route/car' + (o ? ('?slat=' + o.lat + '&slng=' + o.lng + '&sname=' + encodeURIComponent('내 위치') + '&') : '?')
      + 'dlat=' + d.lat + '&dlng=' + d.lng + '&dname=' + encodeURIComponent(d.name) + '&appname=rekka24h';
  }
  return 'kakaomap://route?' + (o ? ('sp=' + o.lat + ',' + o.lng + '&') : '') + 'ep=' + d.lat + ',' + d.lng + '&by=CAR';
}
function rkNavGo(kind, d) {
  if (!d || d.lat == null || d.lng == null) return;
  var web = (kind === 'naver') ? navUrlNaver(d) : navUrlKakao(d);
  var left = false, onVis = function () { if (document.hidden) left = true; };
  try { document.addEventListener('visibilitychange', onVis); } catch (e) {}
  try { window.location.href = navAppUrl(kind, d); } catch (e) {}
  setTimeout(function () {
    try { document.removeEventListener('visibilitychange', onVis); } catch (e) {}
    if (left || document.hidden) return;
    rkOpenUrl(web);
  }, 1100);
}
function navShareDest(d) {
  var text = '렉카연대 도착지: ' + d.name + ' (' + d.lat + ',' + d.lng + ')';
  var url = navUrlKakao(d);
  try {
    if (navigator.share) {
      navigator.share({title: '렉카연대 도착지', text: text, url: url}).catch(function () {});
      return;
    }
  } catch (e) {}
  copyText(text + '\n' + url, function (ok) {
    setToast(ok ? '도착지 주소와 카카오맵 링크를 복사했어요.' : '길게 눌러 복사해 주세요.');
    setTimeout(function () { setToast(''); }, 2600);
  });
}
function navDestAsk(q) {
  var bub = addBub('ai', '‘' + q + '’ 위치를 확인하고 있어요. 잠시만 기다려 주세요.');
  navGeocode(q, function (d) {
    if (!d) {
      if (bub) setBubText(bub, '‘' + q + '’ 위치를 찾지 못했어요.\n도로명 주소(예: 안산시 상록구 수암로 14)나 가까운 큰 건물 이름으로 다시 말씀해 주시면 바로 길안내해 드립니다.');
      return;
    }
    NAV_DEST = d;
    try { rkCtxSetPlace(d, q); } catch (eCp) {}
    window._lastNearby = [];
    var name = d.name || q;
    var text = '‘' + name + '’을(를) 도착지로 잡고 내비게이션 실행 창을 열었습니다.'
      + '\n아래 창에서 카카오내비 · 티맵 · 네이버지도 · 구글지도를 눌러 바로 출발하세요.';
    var target = bub || addBub('ai', text);
    if (bub) setBubText(bub, text);
    var row = target.querySelector('.bub-acts');
    if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; target.appendChild(row); }
    var b3 = document.createElement('button');
    b3.type = 'button';
    b3.className = 'bub-act share';
    b3.textContent = ' 위치 공유하기';
    b3.onclick = function () { navShareDest(d); };
    row.appendChild(b3);
    lastDetail = {kind: 'text', full: text};
    try { appendMapCard(target, name); } catch (e) {}
    say(text);
    openNaviSheet({name: name, address: '', lat: d.lat, lng: d.lng});
  });
}
function navDestOpen(d) {
  var text = d.name + ' 도착지로 내비게이션 실행 창을 열었습니다.';
  var bub = addBub('ai', text + '\n카카오내비 · 티맵 · 네이버지도 · 구글지도 중에서 눌러 바로 출발하세요.');
  say(text);
  openNaviSheet({name: d.name, address: '', lat: d.lat, lng: d.lng});
}
var NAVI_RE = /내비|네비|내비게이션|길\s*안내|길안내|경로\s*안내|경로안내|길\s*가르|길\s*알려|티\s*맵|팀\s*앱|tmap|카카오\s*내비|카카오\s*맵|네이버\s*지도|네이버\s*맵|가는\s*길|가는\s*법/i;
var NAVI_ACT_RE = /실행|켜|열|시작|출발|안내|가자|가줘|가\s*줘|갈\s*건데|갈건데|가야|부탁|해\s*줘|해줘|줘|보내|데려다|가는\s*길|가는\s*법|내비|네비|내비게이션|티\s*맵|팀\s*앱|tmap/i;
var NAVI_STRIP = /내비게이션|내비|네비|카카오\s*내비|티\s*맵|팀\s*앱|tmap|길\s*안내|길안내|경로\s*안내|경로안내|길\s*가르|길\s*알려|가는\s*길|가는\s*법/gi;
var NAVI_VERB = /(?:실행\s*해?\s*줘|실행|켜\s*줘|켜줘|켜|열\s*어?\s*줘|열어줘|열어|열|시작\s*해?\s*줘|시작|안내\s*해?\s*줘|안내해|안내|가자|가\s*줘|가줘|갈\s*건데|갈건데|가야|부탁해|부탁|해\s*줘|해줘|좀|줘)/g;
var naviCur = null, naviPrefer = '', lastNavTarget = null;
function naviTargetText(t) {
  var s = String(t || '').replace(NAVI_STRIP, ' ').replace(NAVI_VERB, ' ')
    .replace(/[?!.,~…]+/g, ' ').replace(/\s+/g, ' ').trim();
  /* '티맵으로 안산 약국' → 티맵을 떼고 남은 '으로'도 뗀다 */
  s = s.replace(/^(?:나|내가|우리)\s+/, '').replace(/^(?:으로|로|에|에서|까지)\s*/, '')
    .replace(/(?:으로|로|에|에서|까지)$/, '').trim();
  return s;
}
function naviAddressIn(t) {
  var s = String(t || '');
  var m = s.match(/((?:[가-힣]{2,}\s+){0,4}[가-힣]{1,10}(?:동|읍|면|리)\s*\d+(?:-\d+)?)/);
  if (m) return m[1].trim();
  m = s.match(/((?:[가-힣]{2,}\s+){0,4}[가-힣]{1,10}(?:로|길)\s*\d+(?:-\d+)?)/);
  if (m) return m[1].trim();
  return '';
}
function naviIntent(raw) {
  var t = String(raw || '');
  var low = t.toLowerCase();
  /* v79 — '견인'·'요금'·'렉카'가 들어간 말은 길안내가 아니라 견적·출동 상담이다 */
  if (/견인|구난|렉카|레카|요금|비용|얼마|견적|가격|톤\s*(?:짐|적재)|짐\s*\d/.test(t)) return null;
  if (!NAVI_RE.test(low)) {
    /* v49(#25189) — '안산IC 가자 | 시작 | 출발'처럼 목적지 + 출발 동사만 있어도 내비 실행 */
    var mv = t.match(/^(.{1,30}?)\s*(?:까지)?\s*(?:가자|가줘|가\s*줘|출발|출발해|출발하자|시작|시작해|가볼까)\s*[.!~]*$/);
    if (!mv) return null;
    var cand = naviCleanDest(mv[1]);
    if (!cand || cand.length < 2 || /^(?:그렇게|이렇게|저렇게|다시|지금|빨리|그냥|먼저|일단)$/.test(cand)) return null;
    if (/견인|요금|견적|구난|출발지|계산|상담|문의|전화|날씨|질문|대화|작업|운행|출동|배터리|타이어/.test(cand)) return null;
    return {kind: 'place', q: cand, prefer: /티\s*맵|팀\s*앱|tmap/i.test(t) ? 'tmap' : ''};
  }
  /* v80 — "네이버지도에서 정재초등학교"·"카카오내비로 정재초등학교"처럼 앱을 지정하면
     동작말(안내·실행)이 없어도 그 앱으로 길안내한다 */
  var rkAppOnly = /(?:네이버\s*지도|네이버\s*맵|카카오\s*맵|카카오\s*내비|카카오\s*네비|티\s*맵|팀\s*앱)\s*(?:에서|으로|로|에)\s*\S/.test(t);
  if (!NAVI_ACT_RE.test(low) && !rkAppOnly) return null;
  if (/(뭐가|무엇|추천|어떤|차이|설치|업데이트|사용법|어때)/.test(low) && !/(갈\s*건데|가자|가줘)/.test(low)) return null;
  /* v80 — 지정한 내비가 있으면 그 앱, 없으면 티맵(1순위) */
  var prefer = /티\s*맵|팀\s*앱|tmap/i.test(t) ? 'tmap'
    : (/카카오\s*내비|카카오\s*네비|카카오\s*맵/i.test(t) ? 'kakao'
      : (/네이버\s*지도|네이버\s*맵/i.test(t) ? 'naver' : ''));
  var body = naviTargetText(t);
  if (!body) return {kind: 'reuse', prefer: prefer};
  var addr = naviAddressIn(t);
  if (addr) return {kind: 'address', addr: addr, label: addr, prefer: prefer};
  var it = naviPlaceIntent(t, body);
  it.prefer = prefer;
  /* v75 — '정재초등학교까지 길 안내해 줘'처럼 길안내를 분명히 말한 요청은
     [예 | 아니오] 확인 창을 띄우지 않고 티맵 실행 + 보조 버튼으로 바로 간다 */
  it.force = true;
  return it;
}
function naviAddressOnly(t) {
  var s = String(t || '').replace(/[?!.,~]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!s || s.length > 40) return '';
  if (/요금|견적|견인|구난|출동|렉카|날씨|전화|문의|알려|찾아|검색|어때|뭐|주변|근처|가까운|배달|택배|예약|내비|네비|길\s*안내|티\s*맵/.test(s)) return '';
  var a = naviAddressIn(s);
  if (!a) return '';
  var rest = s.replace(a, ' ').replace(/(?:주소|입니다|이에요|이요|까지|으로|로|에|은|는|이|가|좀)/g, ' ').replace(/\s+/g, ' ').trim();
  if (rest.length > 2) return '';
  return a;
}
function naviAddressAsk(addr) {
  var a = String(addr || '').trim();
  if (!a) return;
  var bub = addBub('ai', ' ‘' + a + '’ 주소를 확인하고 있어요. 잠시만 기다려 주세요.');
  say('주소를 확인하고 있습니다.');
  naviGeocode(a, function (d) {
    if (!d) {
      if (bub && bub.parentNode) {
        setBubText(bub, '‘' + a + '’ 주소를 찾지 못했어요.\n도로명 주소(예: 안산시 상록구 수암로 14)로 다시 말씀해 주시거나 아래 지도 | 검색에서 확인해 주세요.');
        try { appendSearchActions(bub, a, 'place'); } catch (e) {}
        try { appendMapCard(bub, a); } catch (e) {}
      }
      return;
    }
    var target = {name: a, address: d.address || '', lat: d.lat, lng: d.lng};
    lastNavTarget = target;
    var text = ' ‘' + a + '’ 주소를 확인했습니다.' + (d.address ? '\n' + d.address : '')
      + '\n 내비 실행을 누르면 카카오내비 · 티맵 · 네이버지도 · 구글지도로 바로 길안내를 시작합니다.';
    if (bub && bub.parentNode) setBubText(bub, text); else { bub = addBub('ai', text); }
    if (bub) {
      var row = bub.querySelector('.bub-acts');
      if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bub-act navi';
      btn.textContent = ' 내비 실행';
      btn.onclick = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); openNaviSheet(target); };
      row.appendChild(btn);
    }
    try { appendMapCard(bub, a); } catch (e) {}
    say('주소를 확인했습니다. 내비 실행을 누르면 길안내 창이 열립니다.');
  });
}
function naviPlaceIntent(raw, body) {
  /* '안산 IC' · '서안산IC' · '대전 터미널'처럼 이름이 붙은 거점은 업종 검색이 아니라
     그 이름 그대로 좌표를 찾는다 (#25147) */
  var b0 = String(body || '').trim();
  if (!/^(?:가까운|주변|근처|인근|내\s*위치|현재\s*위치)/.test(b0)
      && /(IC|JC|나들목|인터체인지|휴게소|터미널|공항|역)$/i.test(b0)) {
    return {kind: 'place', q: b0};
  }
  var cat = null, m = null;
  for (var i = 0; i < NEARBY_CATS.length; i++) {
    m = String(raw).match(NEARBY_CATS[i].re);
    if (m) { cat = NEARBY_CATS[i]; break; }
  }
  if (!cat) return {kind: 'place', q: body};
  var before = String(raw).slice(0, m.index);
  var area = before.replace(NAVI_STRIP, ' ').replace(NAVI_VERB, ' ')
    .replace(/주변|내주변|근처|가까운|가까이|제일가까운|젤가까운|인근|인접한|인접|빠른곳|빠른\s*곳|빠른\s*데|내\s*위치|현재\s*위치|여기|우리|내|제/g, ' ')
    .replace(/[?!.,~]+/g, ' ').replace(/\s+/g, ' ').trim();
  var regionish = !!WX_PLACES[area] || /(?:시|군|구|동|읍|면|리)$/.test(area) || /(?:로|길)$/.test(area);
  if (area && !regionish) return {kind: 'place', q: body, cat: cat};
  return {kind: 'cat', cat: cat, area: regionish ? area : '', label: cat.label};
}
function naviAddrFromProps(pr) {
  /* 동 이름은 법정동(locality)을 먼저, 없으면 행정동(district) — 둘 다 넣으면 겹쳐 보인다 */
  var parts = [pr.state, pr.city, pr.locality || pr.district || pr.suburb, pr.street, pr.housenumber];
  var out = [], seen = {};
  for (var i = 0; i < parts.length; i++) {
    var v = String(parts[i] == null ? '' : parts[i]).replace(/\s+/g, ' ').trim();
    if (!v || seen[v]) continue;
    seen[v] = 1;
    out.push(v);
  }
  return out.join(' ');
}
function naviGeoVariants(q) {
  var s = String(q || '').replace(/[?!.,~…]+/g, ' ').replace(/\s+/g, ' ').trim();
  var out = [], seen = {};
  function add(v) {
    v = String(v || '').replace(/[?!.,~…]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (!v || seen[v]) return;
    seen[v] = 1; out.push(v);
  }
  function addSound(list) {
    var SW = [['재', '제'], ['제', '재'], ['지', '재'], ['재', '지'], ['애', '에'], ['에', '애'],
              ['대', '데'], ['데', '대'], ['내', '네'], ['네', '내'], ['배', '베'], ['베', '배']];
    for (var i = 0; i < list.length && out.length < 14; i++) {
      for (var k = 0; k < SW.length && out.length < 14; k++) {
        if (list[i].indexOf(SW[k][0]) >= 0) add(list[i].split(SW[k][0]).join(SW[k][1]));
      }
    }
  }
  if (/^[가-힣]{2,3}$/.test(s) && !/(?:동|면|읍|리|시|군|구|역|점|관)$/.test(s)) {
    add(s + '동'); add(s + '면'); add(s + '읍');
  }
  add(s);
  /* v536(#65808) — '구룡포 해수욕장'처럼 띄어 쓴 지명은 지도(POI)에 붙여 쓴 이름으로
     등록된 경우가 많다. 숫자·주소가 없는 짧은 두 낱말 지명이면 붙여 쓴 표기를 먼저 찾는다
     (띄어 쓴 표기가 빈손으로 돌아오고 4초 넘게 기다리는 일을 줄인다). */
  var tight = s.replace(/\s+/g, '');
  if (/\s/.test(s) && s.length <= 14 && !/[\d]/.test(s) && tight.length >= 3) out.unshift(tight);
  /* ① 띄어쓰기만 다른 표기 · STT가 끼운 조사 '의'를 뗀 표기 */
  add(s.replace(/\s+/g, ''));
  var josa = s.replace(/(\S)\s*의\s*(?=\S)/g, '$1')
    .replace(/(?:를|을|은|는|이|가|에|의|에서|까지|한테|께)$/, '').trim();
  if (josa && josa !== s) { add(josa); add(josa.replace(/\s+/g, '')); }
  /* ② 띄어 쓴 거점 이름 — '청주터미널' → '청주고속버스터미널' (#25147 · #25189) */
  var keys = out.slice();
  for (var i = 0; i < keys.length; i++) {
    var t = keys[i];
    if (/나들목/.test(t)) add(t.replace(/나들목/g, 'IC'));
    if (/인터체인지/.test(t)) add(t.replace(/인터체인지/g, 'IC'));
    if (/\bIC\b/i.test(t)) add(t.replace(/\bIC\b/ig, '나들목'));
    if (/\bJC\b/i.test(t)) add(t.replace(/\bJC\b/ig, '분기점'));
    if (/분기점/.test(t)) add(t.replace(/분기점/g, 'JC'));
    if (/\bTG\b/i.test(t)) { add(t.replace(/\bTG\b/ig, '요금소')); add(t.replace(/\bTG\b/ig, '톨게이트')); add(t.replace(/\bTG\b/ig, 'IC')); }
    if (/요금소|톨게이트/.test(t)) { add(t.replace(/요금소|톨게이트/g, 'TG')); add(t.replace(/요금소|톨게이트/g, 'IC')); }
    if (/터미널$/.test(t)) {
      add(t.replace(/터미널$/, '고속버스터미널'));
      add(t.replace(/터미널$/, '시외버스터미널'));
      add(t.replace(/터미널$/, '버스터미널'));
    }
  }
  /* ③ 비슷한 발음 보정 — '정제초등학교' | '정지초등학교' → '정재초등학교' (#25329) */
  addSound(out.slice());
  /* ④ v51(#25603) — 'OO IC | 나들목'이 이름으로 안 잡히면 'OO'만으로 다시 찾아
     대략 위치(시 | 군 | 읍)라도 잡는다. ('양평 ic' → '양평')
     다른 표기로 먼저 다 찾아 본 뒤 마지막에만 쓰도록 뒤에 붙인다. */
  var bases = out.slice();
  for (var bi = 0; bi < bases.length; bi++) {
    var mt = /^(.+?)\s*(?:ic|jc|나들목|인터체인지|분기점)$/i.exec(bases[bi]);
    if (!mt) continue;
    var base = String(mt[1]).replace(/\s+/g, ' ').trim();
    if (base.length < 2 || seen[base]) continue;
    seen[base] = 1;
    out.push(base);                    /* 14개 제한에 걸리지 않게 직접 넣는다 */
  }
  /* ⑤ v536(#65808) — '구룡포 해수욕장'·'만리포 해변'처럼 해수욕장·해변·포구 이름이
     지도(POI)에 없을 때 앞부분('구룡포')만으로 한 번 더 찾아 대략 위치라도 잡는다.
     거리·요금을 아예 못 내고 "위치를 찾지 못했습니다"로 끝나던 문제를 막는다. */
  var bases2 = out.slice();
  for (var bj = 0; bj < bases2.length; bj++) {
    var mh = /^(.+?)\s*(?:해수욕장|해수욕|해변|해안|바닷가|포구|항구|저수지|계곡|온천|유원지|수목원|캠핑장|스키장|전망대|폭포)$/.exec(bases2[bj]);
    if (!mh) continue;
    var b2 = String(mh[1]).replace(/\s+/g, ' ').trim();
    if (b2.length < 2 || seen[b2]) continue;
    seen[b2] = 1;
    out.push(b2);
  }
  return out.slice(0, 20);
}
function naviNorm(s) { return String(s || '').toLowerCase().replace(/[\s()\-_.]/g, ''); }
function rkHangulJamo(ch) {
  var c = ch.charCodeAt(0) - 0xAC00;
  if (c < 0 || c > 11171) return null;
  return [Math.floor(c / 588), Math.floor((c % 588) / 28), c % 28];
}
var RK_CHO_SIM = { 0: [0], 1: [0], 2: [3, 5], 3: [2, 5], 4: [3], 5: [2, 3], 6: [7], 7: [6], 8: [7], 9: [0, 10], 10: [9], 11: [12], 12: [11, 14], 13: [12], 14: [12], 15: [0, 16], 16: [15], 17: [7], 18: [0] };
var RK_JUNG_SIM = { 0: [2, 4], 1: [5, 20], 2: [0], 3: [5], 4: [6, 18], 5: [1], 6: [4], 7: [5], 8: [12, 13], 9: [8], 10: [9], 11: [13], 12: [8], 13: [17, 8], 14: [13], 15: [14], 16: [17], 17: [13, 16], 18: [4, 13], 19: [20], 20: [1, 19], 21: [1] };
var RK_JONG_SIM = { 0: [21, 4], 1: [21, 0], 2: [1], 3: [1], 4: [8, 7, 21], 5: [4], 6: [4], 7: [8, 4], 8: [4, 7], 16: [4, 17], 17: [16], 19: [7], 21: [0, 4] };
function rkHangulSim(a, b) {
  a = String(a || '').replace(/[\s.,!?~]/g, ''); b = String(b || '').replace(/[\s.,!?~]/g, '');
  if (!a || !b) return 0;
  var la = a.length, lb = b.length;
  if (Math.abs(la - lb) > 1) return 0;
  var n = Math.min(la, lb), same = 0, near = 0;
  for (var i = 0; i < n; i++) {
    if (a.charAt(i) === b.charAt(i)) { same++; continue; }
    var ja = rkHangulJamo(a.charAt(i)), jb = rkHangulJamo(b.charAt(i));
    if (!ja || !jb) continue;
    var s = 0;
    if (ja[0] === jb[0]) s += 1;
    else if ((RK_CHO_SIM[ja[0]] || []).indexOf(jb[0]) >= 0) s += 0.7;
    if (ja[1] === jb[1]) s += 1;
    else if ((RK_JUNG_SIM[ja[1]] || []).indexOf(jb[1]) >= 0) s += 0.7;
    if (ja[2] === jb[2]) s += 1;
    else if ((RK_JONG_SIM[ja[2]] || []).indexOf(jb[2]) >= 0) s += 0.6;
    near += s / 3;
  }
  return (same + near) / Math.max(la, lb);
}
function rkRtHeardPlace(q) {
  var hears = [];
  try { hears = window._rkUserHeard || []; } catch (e) { return ''; }
  if (!hears.length) return '';
  var TAIL = /([가-힣A-Za-z0-9]{2,12})\s*(해수욕장|해수욕|해변|해안|바닷가|포구|항구|저수지|계곡|온천|유원지|수목원|캠핑장|스키장|전망대|IC|나들목|인터체인지|JC|분기점|터미널|휴게소|공항|역)$/;
  /* 돌림표·마침표가 붙어 있어도('구룡포 해수욕장.') 같은 규칙으로 본다 */
  var clean = function (s) {
    return String(s || '').replace(/\s+(?:까지|로|으로|요금|거리).*$/, '').replace(/[\s.,!?~…·。]+$/g, '').trim();
  };
  var mq = TAIL.exec(clean(q));
  if (!mq) return '';
  var qHead = mq[1].replace(/\s+/g, ''), qTail = mq[2].toUpperCase();
  for (var i = hears.length - 1; i >= 0; i--) {
    var h = String(hears[i] || '').trim();
    var mh = TAIL.exec(clean(h));
    if (!mh) continue;
    var hHead = mh[1].replace(/\s+/g, '');
    if (mh[2].toUpperCase() !== qTail) continue;
    if (!hHead || hHead === qHead) continue;
    var sim = rkHangulSim(qHead, hHead);
    /* 소리뿐 아니라 첫 자음(초성)이 대부분 같아야 바꾼다 — “고사리 해수욕장”을
       “구룡포 해수욕장”으로 착각해 엉동한 바다를 찾아 주는 일을 막는다. */
    var choHit = 0, len = Math.min(qHead.length, hHead.length);
    for (var k = 0; k < len; k++) {
      var ja = rkHangulJamo(qHead.charAt(k)), jb = rkHangulJamo(hHead.charAt(k));
      if (ja && jb && ja[0] === jb[0]) choHit++;
    }
    if (sim >= 0.75 && len >= 2 && (choHit / len) >= 0.6) return hHead + mh[2];
  }
  return '';
}
function naviPickFeature(fs, q) {
  var qs = String(q || '').trim();
  var qn = naviNorm(q);
  /* v50(#25286 · #25329) — 학교·시청·구청·병원·공원도 이름 앞부분까지 맞춰야 한다
     v536(#65808) — 해수욕장·해변·해안·포구처럼 한국 POI 끝말도 같은 방식으로 본다
     ('구룡포 해수욕장'·'대천 해수욕장'이 엉뚜한 상점으로 새지 않게) */
  var sm = /(초등학교|중학교|고등학교|대학교|학교|시청|구청|군청|도청|병원|공원|해수욕장|해변|해안|바닷가|포구|항구|저수지|계곡|온천|유원지|수목원|캠핑장|스키장|전망대|폭포|IC|JC|나들목|인터체인지|휴게소|터미널|공항|역)$/i.exec(qs);
  var need = sm ? sm[1].toUpperCase().replace('나들목', 'IC').replace('인터체인지', 'IC') : '';
  var head = sm ? naviNorm(qs.slice(0, sm.index)) : '';   /* '안산IC' → '안산' */
  var beachQ = /해수욕장|해변|해안|바닷가|포구|해수욕|백사장/.test(qs);
  var best = null, bestScore = -1;
  for (var i = 0; i < (fs || []).length; i++) {
    var pr = fs[i].properties || {};
    if (pr.countrycode && pr.countrycode !== 'KR') continue;
    var cc = fs[i].geometry && fs[i].geometry.coordinates;
    if (!cc || cc.length < 2) continue;
    var nm = naviNorm(pr.name);
    if (!nm) continue;
    var up = nm.toUpperCase();
    if (need) {
      var ok = (need === 'IC') ? (up.indexOf('IC') >= 0 || up.indexOf('JC') >= 0) : (up.indexOf(need) >= 0);
      if (!ok) continue;
      if (head && nm.indexOf(head) !== 0) continue;    /* '남안산IC'·'대천 샤인'이 말한 이름으로 새지 않게 */
    }
    var sc = 0;
    if (qs.indexOf('휴게소') < 0 && String(pr.name || '').indexOf('휴게소') >= 0) sc -= 8;
    if (pr.osm_key === 'boundary' || pr.osm_key === 'place' || pr.type === 'administrative' || pr.type === 'district' || pr.type === 'locality' || pr.type === 'city') sc += 5;
    if (nm === qn) sc += 6;
    if (nm.indexOf(qn) >= 0 || qn.indexOf(nm) >= 0) sc += 2;
    if (pr.osm_value === 'motorway_junction') sc += 2;
    if (pr.osm_value === 'bus_station' || pr.osm_value === 'station') sc += 1;
    /* v536 — 해수욕장·해변을 찾을 때는 실제 바다・해변 POI를 우선한다 */
    if (beachQ) {
      if (pr.osm_value === 'beach' || pr.natural === 'beach') sc += 8;
      if (/해수욕장|해변|해안|바닷가|포구/.test(String(pr.name || ''))) sc += 3;
    }
    if (sc > bestScore) { bestScore = sc; best = fs[i]; }
  }
  /* v536 — 이름이 하나도 안 맞는 첫 결과를 그냥 집어 오던 버그를 막는다
     ('대천 해수욕장' → '대천 샤인'). 이름 앞부분이라도 맞아야 쓴다. */
  if (best && bestScore < 2 && !need) {
    var bn = naviNorm((best.properties || {}).name);
    var pre2 = qn.slice(0, Math.max(2, qn.length - 1));
    if (!(bn === qn || bn.indexOf(qn) >= 0 || qn.indexOf(bn) >= 0 || (pre2 && bn.indexOf(pre2) === 0 && pre2.length >= 2))) return null;
  }
  return best;
}
var NAVI_PLACE_TAIL = /(초등학교|중학교|고등학교|대학교|학교|터미널|휴게소|공항|시청|구청|군청|도청|주민센터|병원|의원|공원|마트|백화점|아울렛|프라자|플라자|대교|교차로|로터리|로타리|해수욕장|해변|해안|바닷가|포구|항구|저수지|계곡|온천|유원지|수목원|캠핑장|스키장|전망대|폭포|나들목|인터체인지|IC|JC|역|항)$/i;
function naviPlaceHead(v) {
  var n = naviNorm(v);
  var m = NAVI_PLACE_TAIL.exec(n);
  return m ? n.slice(0, m.index) : '';
}
function naviNameAlike(nm, q) {
  var a = naviNorm(nm), b = naviNorm(q);
  if (!a || !b) return false;
  if (a === b || a.indexOf(b) >= 0 || b.indexOf(a) >= 0) return true;
  var ha = naviPlaceHead(nm), hb = naviPlaceHead(q);
  if (ha && hb) return ha === hb || ha.indexOf(hb) === 0 || hb.indexOf(ha) === 0;
  return false;
}
function naviNameStrict(q) {
  var v = String(q || '').replace(/\s+/g, ' ').trim();
  if (!v || v.length > 24) return false;
  return naviPlaceHead(v).length >= 1;
}
function naviPickNearest(fs, q) {
  var hasMine = false, mla = 0, mlo = 0;
  try {
    if (isFinite(parseFloat(lastLat)) && isFinite(parseFloat(lastLng))) { hasMine = true; mla = parseFloat(lastLat); mlo = parseFloat(lastLng); }
  } catch (e) {}
  var qn = naviNorm(q), best = null, bk = Infinity, bSame = false;
  for (var i = 0; i < (fs || []).length; i++) {
    var pr = fs[i].properties || {};
    if (pr.countrycode && pr.countrycode !== 'KR') continue;
    var cc = fs[i].geometry && fs[i].geometry.coordinates;
    if (!cc || cc.length < 2) continue;
    if (!pr.name) continue;
    if (!naviNameAlike(pr.name, q)) continue;
    var same = naviNorm(pr.name) === qn;
    var km = 0;
    if (hasMine) { try { km = haversineKm(mla, mlo, parseFloat(cc[1]), parseFloat(cc[0])); } catch (e) { km = 0; } }
    if ((same && !bSame) || (same === bSame && km < bk)) { best = fs[i]; bk = km; bSame = same; }
  }
  return best;
}
function naviGeocodeOne(q, cb, ms, strict) {
  var qq = String(q || '').replace(/\s+/g, ' ').trim();
  if (!qq) { cb(null); return; }
  var qq0 = qq;
  var done = false, wait = ms || 4500;
  function fin(v) { if (done) return; done = true; cb(v || null); }
  wxGeoJson(qq, wait, function (j) {
    if (done) return;
    var fs = (j && j.features) || [];
    var pick = naviPickFeature(fs, qq);
    /* v50(#25329) — 관련도 1순위가 아주 먼 동네(부곡동 199km)면 이름이 같은 더 가까운 곳으로 */
    if (strict || (typeof lastLat !== 'undefined' && isFinite(parseFloat(lastLat)) && isFinite(parseFloat(lastLng)))) {
      var altPick = naviPickNearest(fs, qq0);
      if (!pick) pick = altPick;
      else if (altPick && altPick !== pick) {
        try {
          if (isFinite(parseFloat(lastLat)) && isFinite(parseFloat(lastLng))) {
            var pcc = pick.geometry && pick.geometry.coordinates;
            var d1 = pcc ? haversineKm(parseFloat(lastLat), parseFloat(lastLng), parseFloat(pcc[1]), parseFloat(pcc[0])) : 0;
            var acc = altPick.geometry && altPick.geometry.coordinates;
            var d2 = acc ? haversineKm(parseFloat(lastLat), parseFloat(lastLng), parseFloat(acc[1]), parseFloat(acc[0])) : 0;
            if (d1 > 12 && d2 < d1 * 0.7) pick = altPick;
          }
        } catch (e) {}
      }
    }
    /* v50(#25329) — 이름이 전혀 다른 곳이면 버리고 다음 표기로 다시 묻는다 */
    if (pick && (!strict || naviNameAlike((pick.properties || {}).name, qq0))) {
      var pr0 = pick.properties || {};
      var cc0 = pick.geometry && pick.geometry.coordinates;
      var alts = [];
      try {
        var hasM = isFinite(parseFloat(lastLat)) && isFinite(parseFloat(lastLng));
        var mla = hasM ? parseFloat(lastLat) : 37.3217;
        var mlo = hasM ? parseFloat(lastLng) : 126.831;
        var seenA = {};
        for (var ai = 0; ai < (fs || []).length; ai++) {
          var fpr = fs[ai].properties || {};
          if (fpr.countrycode && fpr.countrycode !== 'KR') continue;
          var fcc = fs[ai].geometry && fs[ai].geometry.coordinates;
          if (!fcc || fcc.length < 2) continue;
          if (!naviNameAlike(fpr.name, qq0)) continue;
          var faddr = naviAddrFromProps(fpr) || (fpr.state || fpr.city || fpr.county || '');
          var fkey = String(faddr || fpr.name || '').replace(/\s+/g, '');
          if (!fkey || seenA[fkey]) continue;
          seenA[fkey] = 1;
          var dk = Math.round(haversineKm(mla, mlo, parseFloat(fcc[1]), parseFloat(fcc[0])));
          alts.push({name: naviKoName(qq0, fpr.name || qq), address: faddr, lat: fcc[1], lng: fcc[0], distKm: dk});
        }
        alts.sort(function (a, b) { return a.distKm - b.distKm; });
        if (alts.length > 4) alts = alts.slice(0, 4);
      } catch (eAlt) {}
      fin({name: naviKoName(qq0, pr0.name || qq), address: naviAddrFromProps(pr0), lat: cc0[1], lng: cc0[0], alts: alts});
      return;
    }
    nearbyJson('geocode', {q: qq}, wait, function (n) {
      var rows = (n && (n.results || n.elements)) || (Array.isArray(n) ? n : []);
      var sm2 = /(IC|JC|나들목|인터체인지|휴게소|터미널|공항|역)$/i.exec(qq0);
      var need2 = sm2 ? naviNorm(sm2[1]).replace('나들목', 'ic').replace('인터체인지', 'ic') : '';
      var head2 = sm2 ? naviNorm(qq0.slice(0, sm2.index)) : '';
      for (var k = 0; k < rows.length; k++) {
        var e = rows[k] || {};
        var la = parseFloat(e.lat), lo = parseFloat(e.lon);
        if (!isFinite(la) || !isFinite(lo)) continue;
        var nm = String(e.name || (e.display_name ? String(e.display_name).split(',')[0] : '') || qq).replace(/\s+/g, ' ').trim();
        var nmn = naviNorm(nm), dn = naviNorm(e.display_name || '');
        if (need2 && nmn.indexOf(need2) < 0 && dn.indexOf(need2) < 0) continue;
        if (head2 && nmn.indexOf(head2) !== 0) continue;   /* '남안산IC'(도시명만 같음)는 건너뛴다 */
        if (strict && !naviNameAlike(nm || e.display_name, qq0)) continue;
        /* v536 — 끝말(IC·해수욕장…)이 없는 이름 검색에서도 이름이 조금이라도 맞아야 쓴다 */
        if (!need2 && !head2 && !naviNameAlike(nm || e.display_name, qq0)) continue;
        fin({name: naviKoName(qq0, nm || qq), address: String(e.display_name || '').replace(/,?\s*대한민국\s*$/, '').trim(), lat: la, lng: lo});
        return;
      }
      fin(null);
    });
  });
}
function naviKoName(spoken, got) {
  var s = String(spoken || '').replace(/\s+/g, ' ').trim();
  var g = String(got || '').replace(/\s+/g, ' ').trim();
  if (!g) return s;
  if (/[가-힣]/.test(s) && !/[가-힣]/.test(g)) return s;
  return g;
}
function naviGeocode(q, cb, strict, fast) {
  var vars = naviGeoVariants(q);
  var i = 0, cap = fast ? Math.min(3, vars.length) : vars.length;
  var retried = false;          /* v536 — 고객이 말한 표기로 마지막 재시도는 한 번만 */
  function next() {
    if (i >= cap) {
      /* ══ v536 — 모델이 지명을 잘못 옮겨 적어 못 찾은 경우 복구 ══
         예: 고객이 "구룡포 해수욕장"이라고 말했는데 도구 query 에는 "궁동포 해수욕장"으로
         들어와 지오코딩이 실패했다(#65808 캡처). 앱이 직접 받아쓴 고객 말과 발음이 비슷하면
         그 표기로 마지막 한 번 더 찾는다(이미 실패한 뒤라 잘못 찾을 위험 없이 회복 가능). */
      if (!retried) {
        var alt = rkRtHeardPlace(q);
        if (alt && alt !== q) {
          retried = true;
          naviGeocodeOne(alt, function (d2) {
            if (d2) {
              if (!d2.name) d2.name = String(alt).trim();
              d2.heardFix = true;
              cb(d2);
            } else {
              cb(null);
            }
          }, fast ? 3400 : 4600, strict);
          return;
        }
      }
      cb(null); return;
    }
    var v = vars[i];
    var quick = i === 0 ? (fast ? 3000 : 4500) : (i === 1 ? 3000 : 2600);
    i++;
    naviGeocodeOne(v, function (d) {
      if (d) {
        if (!d.name) d.name = String(q || v).trim();
        /* v51(#25603) — 'OO IC'가 아니라 'OO'만으로 찾은 대략 위치면 그렇게 알린다 */
        try {
          /* v536 — IC·나들목뿐 아니라 해수욕장·해변 등 끝말을 떼고 찾은 경우도 '대략 위치'로 알린다 */
          var _tailRe = /(?:ic|jc|나들목|인터체인지|분기점|해수욕장|해수욕|해변|해안|바닷가|포구|항구|저수지|계곡|온천|유원지|수목원|캠핑장|스키장|전망대|폭포)$/i;
          if (i > 1 && _tailRe.test(String(q || '').trim())
              && !_tailRe.test(String(v))) {
            d.approx = true;
            d.approxName = String(v).trim();
          }
        } catch (e) {}
        cb(d);
        return;
      }
      next();
    }, quick, strict);
  }
  next();
}
var RK_PLACE_TAIL_RE = /(?:초등학교|중학교|고등학교|대학교|초등|중등|고등|시청|구청|군청|도청|주민센터|터미널|휴게소|공항|백화점|아울렛|아웃렛|프라자|플라자|병원|의원|공원|마트|시장|대교|교차로|로터리|로타리|해수욕장|해변|해안|바닷가|포구|항구|저수지|계곡|온천|유원지|수목원|캠핑장|스키장|전망대|폭포|나들목|인터체인지|학교|IC|JC|역|항|초|중|고)$/i;
var RK_PLACE_BARE = /^(?:초|중|고|역|항|학교|초등학교|중학교|고등학교|마트|시장|공원|병원|의원|공항|터미널|휴게소|시청|구청|군청|도청|주민센터|대교|교차로|로터리|로타리|나들목|인터체인지|백화점|아울렛|아웃렛|프라자|플라자|ic|jc)$/i;
var RK_PLACE_STOP_RE = /견인|구난|요금|비용|얼마|견적|출동|렉카|크레인|타이어|배터리|밧데리|잠금|폐차|보험|수리|정비|공업사|고장|시동|사고|전복|침수|빠졌|날씨|기상|전화|번호|상담|문의|예약|배달|택배|알려|찾아|검색|추천|어때|뭐|무엇|왜|어떻게|언제|누구|몇|어디|가자|가줘|갈래|출발|도착|내비|네비|길\s*안내|티\s*맵|팀\s*앱|tmap|해\s*줘|해줘|주세요|합니다|입니다|이에요|예요|싶어|있어|없어|할래|줄래|고마워|고맙|감사|안녕|반가|수고|잘가|축하|미안|괜찮|네네|오케이|알겠/;
function naviPlaceNameOnly(raw) {
  var v = String(raw || '').replace(/[?!.,~…"'“”‘’()\[\]]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!v) return null;
  var flat = v.replace(/\s+/g, '');
  if (flat.length < 3 || flat.length > 20) return null;
  if (!/[가-힣]/.test(flat)) return null;
  if (/\d/.test(flat)) return null;                    /* 주소·숫자는 주소 흐름이 맡는다 */
  if (/주변|내주변|근처|가까운|가까이|제일가까운|젤가까운|인근|인접한|인접|빠른곳|빠른\s*곳|빠른\s*데|여기|내\s*위치|현재\s*위치/.test(v)) return null;
  if (RK_PLACE_STOP_RE.test(v)) return null;
  var m = RK_PLACE_TAIL_RE.exec(flat);
  if (m) {
    if (m.index < 1) return null;                      /* '마트' · '역'처럼 종류만 말하면 주변 검색 */
    if (RK_PLACE_BARE.test(flat)) return null;
    /* v50 — '이마트'처럼 짧은 브랜드+마트는 한 곳을 콕 집기보다 가까운 매장을 찾는 편이 낫다 */
    if (/마트$/.test(flat) && flat.slice(0, m.index).length <= 2) return null;
    return {q: v, strong: true};
  }
  /* 끝낱말이 없어도 짧은 이름 한두 마디면 지오코딩으로 실제 장소인지 확인한다 */
  if (v.split(' ').length > 2) return null;
  if (/(?:해|했|할|할까|할래|합니|됩니|입니다|이에요|예요|어요|아요|는데|니까|세요|주세요|줘|줄래|싶어|있어|없어|맞아|같아)$/.test(flat)) return null;
  return {q: v, strong: false};
}
function naviJosaRo(w) {
  var t = String(w || '').trim();
  if (!t) return '로';
  var c = t.charCodeAt(t.length - 1);
  if (c < 0xAC00 || c > 0xD7A3) return '로';
  return ((c - 0xAC00) % 28) ? '으로' : '로';
}
var placeAskCur = null;
var placeAskPending = false;
function rkPlaceOnlyAsk(text) {
  var t = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
  if (!t || t.length > 18) return false;
  if (/까지|갈래|가줘|갈게|가자|안내|네비|내비|티맵|경로|전화|번호|추천|맛집|맛집|주변|근처|어때|어디|몇|언제|진료|예약|소개/.test(t)) return false;
  if (!/(병원|의원|약국|보건소|주민센터|시청|구청|동사무소|마트|편의점|은행|우체국|공원|도서관|센터|학원|매장|약국)$/.test(t)) return false;
  var bub = addBub('ai', '‘' + t + '’ 정보를 사진과 함께 확인해 드릴게요.');
  if (!bub) return false;
  try { rkPlaceCardsInto(bub, t, { want: 'place' }); } catch (e) {}
  try { say('말씀하신 장소 정보를 사진과 함께 보여 드렸습니다.'); } catch (e2) {}
  return true;
}
function naviPlaceConfirm(req) {
  var q = req.q, strong = !!req.strong;
  var bub = addBub('ai', ' ‘' + q + '’ 위치를 확인하고 있어요. 잠시만 기다려 주세요.');
  say('장소를 확인하고 있습니다.');
  naviPlaceFind(q, function (d) {
    if (d && d.lat != null) {
      if (!strong && !naviNameAlike(d.name, q)) { placeAskSearch(q, bub); return; }
      placeAskShow({name: d.name || q, ask: q, address: d.address || '', lat: d.lat, lng: d.lng, alt: d.alt || []}, bub);
      return;
    }
    /* 끝낱말로 장소임이 분명하면 좌표를 못 찾아도 창을 띄운다(지도 앱에서 이름으로 검색) */
    if (strong) { placeAskShow({name: q, ask: q, address: '', lat: null, lng: null}, bub); return; }
    placeAskSearch(q, bub);
  });
}
function naviPlaceFind(q, cb) {
  var vars = naviGeoVariants(q);
  var i = 0, found = [], t0 = Date.now(), mine = null;
  /* '정재'를 '정지의'로 적은 것처럼 조사가 끼어들었으면 원문을 그대로 믿지 않는다 (#25329) */
  var sttJosa = /[가-힣]\s*의\s*[가-힣]/.test(String(q || ''));
  try {
    if (isFinite(parseFloat(lastLat)) && isFinite(parseFloat(lastLng))) mine = {lat: parseFloat(lastLat), lng: parseFloat(lastLng)};
  } catch (e) {}
  function push(d) {
    for (var k = 0; k < found.length; k++) {
      if (naviNorm(found[k].name) === naviNorm(d.name)) return false;
    }
    found.push(d);
    return true;
  }
  function done() {
    if (!found.length) { cb(null); return; }
    var best = found[0];
    if (mine) {
      try {
        var bk = haversineKm(mine.lat, mine.lng, best.lat, best.lng);
        for (var k = 1; k < found.length; k++) {
          var km = haversineKm(mine.lat, mine.lng, found[k].lat, found[k].lng);
          if (km < bk) { bk = km; best = found[k]; }
        }
      } catch (e) {}
    }
    var alt = [];
    for (var j = 0; j < found.length; j++) {
      if (found[j] === best) continue;
      var it = {name: found[j].name, address: found[j].address, info: [found[j].address], lat: found[j].lat, lng: found[j].lng};
      if (mine) { try { it.km = haversineKm(mine.lat, mine.lng, it.lat, it.lng); } catch (e) {} }
      alt.push(it);
    }
    best.alt = alt;
    cb(best);
  }
  function next() {
    if (i >= vars.length || found.length >= 3 || Date.now() - t0 > 7000) { done(); return; }
    var v = vars[i], first = (i === 0);
    i++;
    naviGeocodeOne(v, function (d) {
      if (d && d.lat != null && naviNameAlike(d.name, v)) {
        if (push(d) && mine) {
          /* 아주 가까운 곳(1.5km 안)을 찾았으면 더 묻지 않고 그곳으로 */
          try { if (haversineKm(mine.lat, mine.lng, d.lat, d.lng) <= 1.5) { done(); return; } } catch (e) {}
        }
        if (first && !sttJosa) { done(); return; }   /* 말한 그대로 맞았으면 그곳 */
      }
      next();
    }, first ? 4200 : 2600, true);
  }
  next();
}
function placeAskSearch(q, bub) {
  var kw = q;
  try { kw = searchKeyword(q) || q; } catch (e) {}
  var short = kw.length > 26 ? kw.slice(0, 26) + '…' : kw;
  var text = ' ‘' + short + '’ 관련 내용은 아래 네이버 | 구글에서 바로 확인하실 수 있습니다.\n' + LIFE_TAIL;
  if (bub && bub.parentNode) {
    try { setBubText(bub, text); } catch (e) { addBub('ai', text); }
    try { if (bub.querySelector('.bub-acts')) bub.querySelector('.bub-acts').innerHTML = ''; } catch (e) {}
  } else { bub = addBub('ai', text); }
  try { appendSearchActions(bub, kw, 'general'); } catch (e) {}
  say('‘' + short + '’ 관련 내용을 검색으로 바로 확인하실 수 있게 준비했어요.');
}
function placeAskShow(d, bub) {
  placeAskCur = d;
  placeAskPending = true;
  /* v80 — "네, '정재초등학교'로 길안내 해 드릴까요?" 때도 그 장소를 기억해 둔다
     (이어서 '티맵'·'길안내해줘'라고 하면 다시 묻지 않는다) */
  try { rkCtxSetPlace(d, d && (d.name || d.ask)); } catch (eCp) {}
  /* 좌표가 아직 없으면 미리 찾아 둔다 — 이어서 '티맵'·'길안내'라고 하면 곧바로 열린다 */
  try {
    if (d && d.lat == null && d.name && !d._geoAsk) {
      d._geoAsk = 1;
      naviGeocode(d.name, function (g) {
        if (!g || g.lat == null) return;
        d.lat = g.lat; d.lng = g.lng; d.address = d.address || g.address || '';
        try { rkCtxSetPlace(d, d.name); } catch (eG) {}
      });
    }
  } catch (eGa) {}
  var box = document.getElementById('place-ask');
  if (!box) { openNaviSheet({name: d.name, address: d.address || '', lat: d.lat, lng: d.lng}); return; }
  try { rkCloseOtherSheets('place'); } catch (e) {}
  var ask = d.ask || d.name || '이곳';
  var ti = document.getElementById('pa-title');
  var nm = document.getElementById('pa-name');
  var ad = document.getElementById('pa-addr');
  var me = document.getElementById('pa-meta');
  if (ti) ti.textContent = ' ' + (d.near ? ask : (d.name || ask)) + ' 길 안내 해 드릴까요?';
  if (nm) {
    var diff = d.name && naviNorm(d.name) !== naviNorm(ask);
    nm.textContent = diff ? d.name : '';
    nm.hidden = !diff;
  }
  if (ad) {
    ad.textContent = d.address
      || (d.lat == null ? '지도에서 정확한 위치를 찾지 못했어요. 지도 앱에서 이름으로 검색해 길안내를 시작할 수 있어요.' : '주소 확인 중…');
  }
  if (me) me.textContent = '';
  /* 후보가 여럿이면(업종 길안내) 다른 후보를 눌러 골라 바꿀 수 있게 (#25377) */
  var al = document.getElementById('pa-alt');
  if (al) {
    var old = al.querySelectorAll('.pa-chip');
    for (var q2 = 0; q2 < old.length; q2++) old[q2].parentNode.removeChild(old[q2]);
    var others = [];
    var pool = d.alt || [];
    for (var ai = 0; ai < pool.length; ai++) {
      var it = pool[ai];
      if (!it || !it.name) continue;
      if (naviNorm(it.name) === naviNorm(d.name)) continue;
      others.push(it);
      if (others.length >= 3) break;
    }
    for (var bi = 0; bi < others.length; bi++) {
      (function (it) {
        var cb = document.createElement('button');
        cb.type = 'button';
        cb.className = 'pa-chip';
        var ckm = it.km;
        try {
          if (isFinite(parseFloat(lastLat)) && isFinite(parseFloat(lastLng)) && isFinite(it.lat) && isFinite(it.lng)) {
            ckm = haversineKm(parseFloat(lastLat), parseFloat(lastLng), it.lat, it.lng);
          }
        } catch (e) {}
        cb.textContent = it.name + (ckm != null && isFinite(ckm) ? ' · ' + nearbyDistText(ckm) : '');
        cb.onclick = function (ev) {
          if (ev && ev.preventDefault) ev.preventDefault();
          placeAskShow({name: it.name, ask: ask, address: (it.info || []).join(' · ') || '',
                        lat: it.lat, lng: it.lng, alt: d.alt || [], near: true}, null);
        };
        al.appendChild(cb);
      })(others[bi]);
    }
    al.hidden = !others.length;
  }
  box.hidden = false;
  try { var yb = box.querySelector('.pa-yes'); if (yb) yb.focus({preventScroll: true}); } catch (e) {}
  var qtxt = '네, ' + (d.near ? '가까운 ' : '') + '‘' + (d.name || ask) + '’' + naviJosaRo(d.name || ask) + ' 길안내 해 드릴까요?';
  say(qtxt + ' 예를 누르면 바로 안내합니다.');
  if (bub && bub.parentNode) {
    try {
      setBubText(bub, qtxt + (others.length ? '\n다른 후보는 아래 창에서 골라 주세요.' : ''));
    } catch (e) {}
  }
  /* 내 위치에서의 거리 */
  if (d.lat != null) {
    naviHere(function (c) {
      if (placeAskCur !== d || !c) return;
      var km = 0;
      try { km = haversineKm(c.lat, c.lng, d.lat, d.lng); } catch (e) { return; }
      var el = document.getElementById('pa-meta');
      if (el && isFinite(km)) el.textContent = '내 위치에서 약 ' + nearbyDistText(km) + ' (직선)';
    });
    if (!d.address) {
      nearbyReverse(d.lat, d.lng, 2800, function (j) {
        if (placeAskCur !== d) return;
        var t = naviAddrText(j);
        var el = document.getElementById('pa-addr');
        if (t && el) { d.address = t; el.textContent = t; }
      });
    }
  }
  try { if (window.__rkStat) window.__rkStat('place_ask', String(ask).slice(0, 30)); } catch (e) {}
}
function placeAskYes() {
  var d = placeAskCur;
  closePlaceAsk();
  if (!d) return;
  var nm = d.name || d.ask || '목적지';
  lastNavTarget = {name: nm, address: d.address || '', lat: d.lat, lng: d.lng};
  addBub('ai', ' ‘' + nm + '’ 길 안내를 시작합니다.\n티맵을 먼저 열어 드리고, 안 열리면 카카오 → 네이버지도로 이어서 안내해 드려요.');
  say('길 안내를 시작합니다.');
  openNaviSheet({name: nm, address: d.address || '', lat: d.lat, lng: d.lng});
}
function placeAskNo() {
  closePlaceAsk();
  addBub('ai', '다른 궁금한 점을 말씀해 주세요!');
  say('다른 궁금한 점을 말씀해 주세요.');
  setTimeout(function () {
    try {
      var inp = document.getElementById('v-input');
      if (inp) { try { inp.focus({preventScroll: true}); } catch (e) { inp.focus(); } }
    } catch (e) {}
  }, 200);
}
function closePlaceAsk() {
  var box = document.getElementById('place-ask');
  if (box) box.hidden = true;
  placeAskPending = false;
  placeAskCur = null;
}
function naviHere(cb) {
  var done = false;
  function fin(c) { if (done) return; done = true; cb(c || null); }
  try {
    if (isFinite(parseFloat(lastLat)) && isFinite(parseFloat(lastLng))) {
      fin({lat: parseFloat(lastLat), lng: parseFloat(lastLng)});
      return;
    }
  } catch (e) {}
  setTimeout(function () { fin(null); }, 3200);
  try {
    findMyLocation(function (ok) {
      if (ok && isFinite(parseFloat(lastLat)) && isFinite(parseFloat(lastLng))) fin({lat: parseFloat(lastLat), lng: parseFloat(lastLng)});
      else fin(null);
    });
  } catch (e) { fin(null); }
}
function naviCatSpec(cat) {
  var q = String((cat && cat.q) || ''), keys = {}, names = [], m;
  var re = /\["([^"]+)"(?:=|~)"\^?\(?([^"\]]+?)\)?\$?"\]/g;
  while ((m = re.exec(q))) {
    var k = m[1];
    if (k === 'name') { names = names.concat(m[2].split('|')); continue; }
    keys[k] = (keys[k] || []).concat(m[2].replace(/[()]/g, '').split('|'));
  }
  return {keys: keys, names: names};
}
function naviFeatureFits(pr, spec) {
  for (var k in spec.keys) {
    if (!Object.prototype.hasOwnProperty.call(spec.keys, k)) continue;
    if (pr.osm_key === k && spec.keys[k].indexOf(pr.osm_value) >= 0) return true;
  }
  var nm = String(pr.name || '');
  for (var i = 0; i < spec.names.length; i++) { if (spec.names[i] && nm.indexOf(spec.names[i]) >= 0) return true; }
  return false;
}
function naviCategorySearch(cat, area, bub, label) {
  var kw = String(cat.label || '').split('·')[0].replace(/\(.*?\)/g, '').trim();
  var spec = naviCatSpec(cat);
  function pick(items) {
    if (!items || !items.length) {
      naviOpenTarget({name: label, address: '', lat: null, lng: null}, bub, label, true);
      return;
    }
    var best = items[0];
    try {
      if (isFinite(parseFloat(lastLat)) && isFinite(parseFloat(lastLng))) {
        var bk = haversineKm(parseFloat(lastLat), parseFloat(lastLng), best.lat, best.lng);
        for (var i = 1; i < items.length; i++) {
          var km = haversineKm(parseFloat(lastLat), parseFloat(lastLng), items[i].lat, items[i].lng);
          if (km < bk) { bk = km; best = items[i]; }
        }
      }
    } catch (e) {}
    naviOpenTarget({name: best.name, address: (best.info || []).join(' · '), lat: best.lat, lng: best.lng, alt: items}, bub, label, true);
  }
  function overpass(center) {
    var c2 = {label: cat.label, radius: Math.max(Number(cat.radius) || 3000, 12000), q: cat.q, named: cat.named, search: cat.search, local: cat.local};
    nearbyOverpass(nearbyQuery(c2, center.lat, center.lng), 5500, function (j) {
      var items = j ? nearbyItems(c2, center.lat, center.lng, j) : [];
      if (items && items.length) { pick(items); return; }
      nearbyJson('search', {lat: center.lat, lng: center.lng, q: kw}, 3500, function (k) {
        pick(k ? nearbyNamedItems(c2, center.lat, center.lng, k) : []);
      });
    });
  }
  function photon(center, spot) {
    var q = ((spot || '') + ' ' + kw).replace(/\s+/g, ' ').trim();
    wxGeoJson(q, 4500, function (j) {
      var fs = (j && j.features) || [], out = [], i;
      for (i = 0; i < fs.length; i++) {
        var pr = fs[i].properties || {};
        if (pr.countrycode && pr.countrycode !== 'KR') continue;
        if (!naviFeatureFits(pr, spec)) continue;
        var cc = fs[i].geometry && fs[i].geometry.coordinates;
        if (!cc || cc.length < 2) continue;
        var la = parseFloat(cc[1]), lo = parseFloat(cc[0]);
        if (!isFinite(la) || !isFinite(lo)) continue;
        var km = haversineKm(center.lat, center.lng, la, lo);
        if (km > 25) continue;
        var nm = String(pr.name || '').replace(/\s+/g, ' ').trim();
        if (!nm) continue;
        out.push({name: nm, km: km, info: [naviAddrFromProps(pr)], lat: la, lng: lo});
      }
      out.sort(function (a, b) { return a.km - b.km; });
      if (out.length) { pick(out); return; }
      overpass(center);
    });
  }
  function go(center, spot) {
    if (!center) { naviOpenTarget({name: label, address: '', lat: null, lng: null}, bub, label); return; }
    photon(center, spot || area || '');
  }
  if (area) {
    naviGeocode(area, function (d) {
      if (d) { go({lat: d.lat, lng: d.lng}, area); return; }
      naviHere(function (c) { go(c, ''); });
    });
  } else {
    naviHere(function (c) {
      if (!c) { go(null); return; }
      /* 지금 있는 동네 이름을 먼저 알아내 '상록구 부곡동 약국'처럼 묻는다 */
      nearbyReverse(c.lat, c.lng, 2000, function (r) {
        go(c, nearbyPlaceName(r) || '');
      });
    });
  }
}
function naviOpenTarget(d, bub, label, ask) {
  if (ask) {
    placeAskShow({name: d.name, ask: label || d.name, address: d.address || '',
                  lat: d.lat, lng: d.lng, alt: d.alt || [], near: true}, bub);
    return;
  }
  var text;
  if (d.lat != null) {
    var sameName = false;
    try { sameName = naviNorm(d.name) === naviNorm(label); } catch (eSn) {}
    text = (sameName ? ' ‘' + d.name + '’을 도착지로 잡았어요.\n'
                     : ' ‘' + label + '’에서 가장 가까운 ‘' + d.name + '’을 도착지로 잡았어요.\n')
      + '아래  내비게이션 실행 창에서 카카오내비 · 티맵 · 네이버지도 · 구글지도를 눌러 바로 출발하세요.';
  } else {
    text = ' ‘' + label + '’의 좌표를 찾지 못했어요.\n아래  내비게이션 실행 창의 지도 앱에서 이름으로 검색해 길안내를 시작할 수 있습니다.';
  }
  if (bub && bub.parentNode) { try { setBubText(bub, text); } catch (e) { bub = addBub('ai', text); } }
  else bub = addBub('ai', text);
  var altText = '';
  if (d.alt && d.alt.length > 1) {
    var names = [];
    for (var i = 1; i < d.alt.length && i < 3; i++) { if (d.alt[i] && d.alt[i].name) names.push(d.alt[i].name); }
    if (names.length) altText = '다른 후보: ' + names.join(' · ') + ' — 다른 곳이면 말씀해 주세요.';
  }
  lastNavTarget = {name: d.name, address: d.address || '', lat: d.lat, lng: d.lng};
  /* v75 — 창을 띄우면서 말풍선에도 티맵 | 카카오내비 | 네이버지도 버튼을 함께 남긴다 */
  try { rkNavQuickButtons(bub, d, label); } catch (eQB) {}
  openNaviSheet({name: d.name, address: d.address || '', lat: d.lat, lng: d.lng, altText: altText});
  say('내비게이션 실행 창을 열었습니다. 카카오내비나 티맵을 눌러 주세요.');
}
function rkNavBtnRun(d, kind) {
  var dd = d || naviCur || lastNavTarget;
  if (!dd) { try { rkTmapOpenApp(); } catch (e) {} return; }
  naviCur = dd;
  naviLaunch(kind);
}
function rkNavQuickButtons(bub, d, label) {
  if (!bub || !bub.appendChild) return;
  var row = bub.querySelector('.bub-acts');
  if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
  var runs = [
    [' 티맵', 'tmap'],
    ['카카오내비', 'kakao'],
    ['네이버지도', 'naver']
  ];
  for (var i = 0; i < runs.length; i++) {
    (function (name, kind) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'bub-act navi' + (kind === 'tmap' ? ' on' : '');
      b.textContent = name;
      b.setAttribute('aria-label', name + '로 길 안내');
      b.onclick = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); rkNavBtnRun(d, kind); };
      row.appendChild(b);
    })(runs[i][0], runs[i][1]);
  }
}
function naviAddrText(j) {
  if (!j) return '';
  if (j.display_name) return String(j.display_name).replace(/,?\s*대한민국\s*$/, '').replace(/,\s*/g, ' ').trim();
  var a = j.address || {};
  var parts = [a.province, a.city, a.county, a.borough || a.city_district, a.suburb || a.town || a.village || a.quarter, a.road || a.pedestrian, a.house_number];
  var out = [], seen = {};
  for (var i = 0; i < parts.length; i++) {
    var v = String(parts[i] == null ? '' : parts[i]).trim();
    if (!v || seen[v]) continue;
    seen[v] = 1; out.push(v);
  }
  return out.join(' ');
}
function openNaviSheet(d) {
  if (!d) return;
  naviCur = d;
  if (d.lat != null) lastNavTarget = {name: d.name, address: d.address || '', lat: d.lat, lng: d.lng};
  try { if (d.name) rkCtxSetPlace(d, d.name); if (naviPrefer) rkCtxSetNaviApp(naviPrefer); } catch (eCtx) {}
  var sheet = document.getElementById('navi-sheet');
  if (!sheet) return;
  try { rkCloseOtherSheets('navi'); } catch (e) {}
  var nm = document.getElementById('nv-name');
  var ad = document.getElementById('nv-addr');
  var me = document.getElementById('nv-meta');
  var alt = document.getElementById('nv-alt');
  if (nm) nm.textContent = naviKoName(d.spoken || d.name, d.name) || '목적지';
  if (ad) ad.textContent = d.address ? d.address
    : (d.lat == null ? '지도 앱에서 ‘' + (d.name || '목적지') + '’ 이름으로 검색해 길안내를 시작합니다.' : '주소 확인 중…');
  if (alt) { alt.hidden = !d.altText; alt.textContent = d.altText || ''; }
  var dist = '';
  if (d.lat != null) {
    try {
      if (isFinite(parseFloat(lastLat)) && isFinite(parseFloat(lastLng))) {
        dist = '내 위치에서 약 ' + nearbyDistText(haversineKm(parseFloat(lastLat), parseFloat(lastLng), d.lat, d.lng)) + ' (직선)';
      }
    } catch (e) {}
  }
  if (me) me.textContent = dist;
  /* 티맵을 직접 말했으면 티맵 버튼을 맨 앞·강조하고 바로 연결해 본다 */
  var tb = sheet.querySelector('.nv-main');
  if (tb) tb.classList.toggle('rec', naviPrefer === 'tmap');
  sheet.hidden = false;
  /* v49(#25041) — 목적지가 잡히면 창을 띄움과 동시에 1순위 티맵을 자동으로 실행 시도한다.
     티맵이 안 열리면(1.8초 뒤에도 이 화면) 카카오 → 네이버지도 확인으로 이어진다. */
  /* v80 — 앱을 지정했으면 그 앱, 지정이 없으면 1순위 티맵을 자동 실행 */
  setTimeout(function () { try { if (!sheet.hidden) naviLaunch(naviPrefer || 'tmap'); } catch (e) {} }, 420);
  if (!d.address && d.lat != null) {
    nearbyReverse(d.lat, d.lng, 2800, function (j) {
      if (naviCur !== d) return;
      var s = naviAddrText(j);
      var el = document.getElementById('nv-addr');
      if (s) { d.address = s; if (el) el.textContent = s; }
      else if (el && el.textContent === '주소 확인 중…') el.textContent = '지도 앱에서 정확한 위치를 확인해 주세요.';
    });
  }
  try { if (window.__rkStat) window.__rkStat('navi_sheet', label0(d.name)); } catch (e) {}
}
function label0(s) { return String(s || '').slice(0, 30); }
function closeNavi() {
  var sheet = document.getElementById('navi-sheet');
  if (sheet) sheet.hidden = true;
  closeNaviAsk();
  naviWatchId++;
}
function naviOpenApp(url) {
  if (!url) return false;
  try {
    var a = document.createElement('a');
    a.href = url; a.rel = 'noopener';
    a.style.cssText = 'position:absolute;left:-9999px;top:0;width:1px;height:1px;';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); }, 700);
    return true;
  } catch (e) {}
  try {
    var f = document.createElement('iframe');
    f.style.cssText = 'display:none;width:0;height:0;border:0;';
    f.src = url;
    document.body.appendChild(f);
    setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 1500);
    return true;
  } catch (e) {}
  return false;
}
var naviLastTry = '', naviAskPending = '', naviWatchId = 0;
function naviWatch(kind, id) {
  setTimeout(function () {
    if (id !== naviWatchId) return;
    if (document.visibilityState !== 'visible' || document.hidden) return;
    if (kind === 'tmap') { naviAsk('kakao'); return; }
    if (kind === 'kakao') { naviAsk('naver'); return; }
    if (kind === 'naver') {
      var d = naviCur;
      if (d && d.lat != null && d.lng != null) { try { rkOpenUrl(navUrlNaver(d)); } catch (e) {} }
    }
  }, 1800);
}
function naviAsk(kind) {
  var box = document.getElementById('navi-ask');
  if (!box) return;
  naviAskPending = kind;
  var ti = document.getElementById('na-title');
  var su = document.getElementById('na-sub');
  var ye = document.getElementById('na-yes');
  var te = document.getElementById('na-tel');
  if (kind === 'naver') {
    if (ti) ti.textContent = '카카오도 열리지 않았나요?';
    if (su) su.textContent = '네이버지도로 연결할까요? 네버지도 앱이 없으면 웹 길안내로 바로 열어 드립니다.';
    if (ye) ye.textContent = '네, 네이버지도로 연결';
    if (te) te.textContent = '네이버지도 앱 · 웹 길안내';
  } else {
    if (ti) ti.textContent = '티맵이 열리지 않았나요?';
    if (su) su.textContent = '카카오내비(카카오맵)로 연결할까요?';
    if (ye) ye.textContent = '네, 카카오로 연결';
    if (te) te.textContent = '카카오내비 · 카카오맵';
  }
  box.hidden = false;
  try { say((ti ? ti.textContent : '') + ' ' + (su ? su.textContent : '')); } catch (e) {}
}
function naviAskYes() {
  var k = naviAskPending;
  closeNaviAsk();
  if (k) naviLaunch(k);
}
function closeNaviAsk() {
  var box = document.getElementById('navi-ask');
  if (box) box.hidden = true;
  naviAskPending = '';
}
function naviNext() {
  var last = naviLastTry || 'tmap';
  if (last === 'tmap') naviAsk('kakao');
  else if (last === 'kakao') naviAsk('naver');
  else naviAsk('kakao');
}
function naviLaunch(kind) {
  var d = naviCur;
  if (!d) return;
  var name = d.name || '도착지';
  naviLastTry = kind;
  closeNaviAsk();
  var dd = {name: name, lat: d.lat, lng: d.lng};
  if (d.lat == null || d.lng == null) {
    var q = encodeURIComponent(name);
    if (kind === 'kakao') rkOpenUrl('https://map.kakao.com/link/search/' + q);
    else if (kind === 'google') rkOpenUrl('https://www.google.com/maps/search/?api=1&query=' + q);
    else rkOpenUrl('https://map.naver.com/p/search/' + q);
    return;
  }
  if (kind === 'google') {
    rkOpenUrl('https://www.google.com/maps/dir/?api=1&destination=' + d.lat + ',' + d.lng + '&travelmode=driving');
    return;
  }
  var app = '';
  if (kind === 'kakao') {
    app = 'kakaonavi://navigate?name=' + encodeURIComponent(name) + '&x=' + d.lng + '&y=' + d.lat + '&coord_type=wgs84';
  } else if (kind === 'tmap') {
    /* TMAP 안드로이드 딥링크 — 목적지 이름 + 좌표 (출발지가 있으면 함께) */
    var o = navOrigin();
    if (o) {
      app = 'tmap://route?startname=' + encodeURIComponent('내 위치') + '&startx=' + o.lng + '&starty=' + o.lat
        + '&goalname=' + encodeURIComponent(name) + '&goalx=' + d.lng + '&goaly=' + d.lat;
    } else {
      app = 'tmap://route?goalname=' + encodeURIComponent(name) + '&goalx=' + d.lng + '&goaly=' + d.lat;
    }
  } else {
    app = navAppUrl('naver', dd);
  }
  naviWatchId++;
  var id = naviWatchId;
  naviOpenApp(app);
  naviWatch(kind, id);
}
var RK_TMAP_WORD = /티\s*맵|팀\s*앱|tmap/i;
var rkNaviWaitUntil = 0, rkNaviWaitPrefer = '';
function rkTmapWord(t) { return RK_TMAP_WORD.test(String(t || '')); }
function rkTmapBareOnly(raw) {
  var v = rkStripOrdinal(String(raw || '')).replace(/[?!.,~…"'“”‘’]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!v) return false;
  if (!rkTmapWord(v)) return false;
  /* 티맵 이야기지만 실행 요청이 아닌 말(설치 | 업데이트 | 사용법 | 유료 | 꺼)은 건드리지 않는다 */
  if (/설치|업데이트|버전|사용법|뭐야|뭐지|뭐예요|어때|차이|유료|요금|광고|삭제|지워|꺼|끄|종료|닫|노선|경로\s*저장/.test(v)) return false;
  var rest = v.replace(RK_TMAP_WORD, ' ')
    .replace(/실행해줘|실행해|실행|열어줘|열어|열|켜줘|켜|시작해|시작|띄워줘|띄워|띄우|보여줘|보여|화면|앱|좀|빨리|바로|부탁해|부탁|해줘|해|줘|가자|on/gi, ' ')
    .replace(/으로|로|을|를|이|가|은|는|에|에서/g, ' ')
    .replace(/\s+/g, '').trim();
  return rest.length === 0;
}
var RK_NAVI_WAIT_SKIP = /^(?:아니|아뇨|아니오|아니요|그만|그만해|취소|됐어|됐다|닫아|닫기|응|네|예|어|오케이|오케|좋아|그래|알겠어|시작|실행|출발|열어|켜|고마워|고맙|감사|안녕|잘가|수고|뭐|무엇|왜|어떻게|언제|누구|몇|어디)/;
function rkNaviWaitDest(raw) {
  var v = rkStripOrdinal(String(raw || '')).replace(/[?!.,~…"'“”‘’]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!v) return null;
  var flat = v.replace(/\s+/g, '');
  if (flat.length < 2 || flat.length > 30) return null;
  if (!/[가-힣]/.test(flat)) return null;
  if (RK_NAVI_WAIT_SKIP.test(flat)) return null;
  if (RK_PLACE_STOP_RE.test(v)) return null;                 /* 요금·견인·전화·날씨 같은 다른 용무 */
  if (/내비|네비|카카오|구글|네이버지도|티맵|팀앱|tmap|설치|업데이트|요금|얼마|비용|견적|거리|톤|문자|보내|청구|정산|카메라|타임|음악|볼륨|소리|확대|축소/.test(v)) return null;
  var q = v.replace(/(?:까지|으로|로|에|에서|부터)$/, '')
           .replace(/\s*(?:길\s*안내해줘|길\s*안내|안내해줘|안내해|안내|가줘|가자|가|출발|찾아줘|찾아|검색해줘|검색|열어줘|띄워줘|보내줘|해줘|줘)$/, '')
           .replace(/[?!.,~…]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!q || q.replace(/\s+/g, '').length < 2) return null;
  var addr = naviAddressIn(q);
  if (addr) return {kind: 'address', q: addr};
  return {kind: 'place', q: q};
}
function rkNaviWaitOpen(prefer) {
  rkNaviWaitUntil = Date.now() + 60000;
  rkNaviWaitPrefer = prefer || '';
  rkAutoListenOnce(' 이어서 목적지를 말씀해 주세요…');
}
var rkAutoListenArm = 0;
function rkAutoListenOnce(msg) {
  if (rkHfOn || (typeof rkRtActive !== 'undefined' && rkRtActive)) return;                                  /* 이미 계속 듣는 중 */
  if (typeof fbHold !== 'undefined' && fbHold) return;                                                     /* v478 — 피드백 음성 입력 중 */
  if (!(Date.now() - (window.__rkLastVoice || 0) < 5000)) return;   /* 글로 물었으면 자동 듣기 없음 */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return;
  var my = ++rkAutoListenArm;
  setTimeout(function () {
    if (my !== rkAutoListenArm) return;
    if (rkHfOn || (typeof rkRtActive !== 'undefined' && rkRtActive)) return;
    if (document.hidden) return;
    if (typeof listening !== 'undefined' && listening) return;
    if (typeof recog !== 'undefined' && recog) return;
    try { if (rkCamIsOpen()) return; } catch (e) {}
    /* 목적지를 기다리는 중이 아니면 '목적지'라는 말을 쓰지 않는다 */
    var say2 = msg || (rkNaviWaitUntil && Date.now() < rkNaviWaitUntil
      ? ' 이어서 목적지를 말씀해 주세요…' : ' 이어서 말씀해 주세요…');
    try { setToast(say2); } catch (e2) {}
    try { vsState(say2, true); } catch (e3) {}
    try { startListening(); } catch (e4) {}
  }, 1200);
}
function rkTmapAskBare() {
  rkCtxSetNaviApp('tmap');
  /* v80 — 방금 말한 장소(정재초등학교 등)가 있으면 '어디로' 묻지 않고 그리로 연다 */
  var ctxp = rkCtxGetPlace(15 * 60000);
  var prevNow = lastNavTarget || (rkQuoteCtx && rkQuoteCtx.target) || null;
  if (ctxp && !(prevNow && prevNow.lat != null)) {
    if (rkOpenNaviToPlace(ctxp, 'tmap')) return;
  }
  /* v75 — 방금 견적(또는 직전 안내)의 목적지가 있으면 묻지 않고 그리로 안내한다 */
  var prev = lastNavTarget || (rkQuoteCtx && rkQuoteCtx.target) || null;
  if (prev && prev.lat != null && prev.lng != null) {
    addBub('ai', ' ‘' + (prev.name || '직전 목적지') + '’로 길 안내를 엽니다. 티맵을 먼저 실행할게요.');
    say('직전 목적지로 길 안내를 엽니다.');
    try { openNaviSheet({name: prev.name, address: prev.address || '', lat: prev.lat, lng: prev.lng}); } catch (e0) {}
    return;
  }
  /* v80 — 목적지가 없으면 되묻지 않고 티맵을 바로 연다(목적지를 함께 말하면 그때 바로 안내) */
  var bub = addBub('ai', ' 티맵을 열었습니다.\n목적지를 함께 말하면 바로 길안내합니다. 예) “티맵 정재초등학교”');
  say('티맵을 열었습니다.');
  rkTmapOpenApp();
  if (bub) {
    var row = bub.querySelector('.bub-acts');
    if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bub-act navi';
    btn.textContent = ' 티맵 바로 열기';
    btn.onclick = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); rkTmapOpenApp(); };
    row.appendChild(btn);
  }
  /* 바로 뒤에 장소만 말해도 그리로 이어지도록 60초 기억 */
  rkNaviWaitOpen('tmap');
}
function rkBareNaviApp(raw) {
  var v = rkStripOrdinal(String(raw || '')).replace(/[?!.,~…"'“”‘’]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!v || v.length > 14) return '';
  var acts = '실행|열어줘|열어|열|켜줘|켜|시작|띄워줘|띄워|띄우|보여줘|보여|화면|앱|좀|빨리|바로|부탁해|부탁|해줘|해|줘|으로|로|을|를|은|는|이|가|에';
  var rest = v.replace(new RegExp('(?:' + acts + ')', 'g'), ' ').replace(/\s+/g, ' ').trim();
  if (/카카오\s*내비|카카오\s*네비|카카오내비|카카오네비/.test(rest) && rest.replace(/카카오\s*내비|카카오\s*네비|카카오내비|카카오네비/g, '').replace(/\s+/g, '').length === 0) return 'kakao';
  return '';
}
function rkOpenMapAppBare(kind) {
  var apps = {kakao: 'kakaonavi://', kakaoMap: 'kakaomap://', naver: 'nmap://', tmap: 'tmap://'};
  var webs = {kakao: 'https://map.kakao.com', kakaoMap: 'https://map.kakao.com', naver: 'https://m.map.naver.com', tmap: 'https://www.tmap.co.kr'};
  var names = {kakao: '카카오내비', kakaoMap: '카카오맵', naver: '네이버지도', tmap: '티맵'};
  var nm = names[kind] || '지도 앱';
  rkCtxSetNaviApp(kind === 'kakaoMap' ? 'kakao' : kind);
  var left = false, onVis = function () { if (document.hidden) left = true; };
  try { document.addEventListener('visibilitychange', onVis); } catch (e) {}
  try { window.location.href = apps[kind]; } catch (e2) {}
  setTimeout(function () {
    try { document.removeEventListener('visibilitychange', onVis); } catch (e3) {}
    if (left || document.hidden) return;
    try { rkOpenUrl(webs[kind]); } catch (e4) {}
  }, 1200);
  var bub = addBub('ai', ' ' + nm + '을 열었습니다.\n목적지를 함께 말하면 바로 길안내합니다. 예) “' + nm + ' 정재초등학교”');
  say(nm + '을 열었습니다.');
  if (bub) {
    var row = bub.querySelector('.bub-acts');
    if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
    var a = document.createElement('a');
    a.className = 'bub-act';
    a.href = webs[kind];
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = ' ' + nm + ' 바로 열기';
    row.appendChild(a);
  }
  return true;
}
function rkTmapOpenApp() {
  var o = navOrigin();
  var url = o ? ('tmap://route?startname=' + encodeURIComponent('내 위치') + '&startx=' + o.lng + '&starty=' + o.lat)
              : 'tmap://';
  naviLastTry = 'tmap';
  naviWatchId++;
  var id = naviWatchId;
  naviOpenApp(url);
  setTimeout(function () {
    if (id !== naviWatchId) return;
    if (document.hidden) return;
    setToast('티맵이 열리지 않았어요 — 아래  티맵 바로 열기 버튼을 한 번 더 눌러 주세요.');
  }, 2600);
  return true;
}
function naviRun(intent, raw) {
  if (!intent) return;
  naviPrefer = intent.prefer || '';
  try { if (naviPrefer) rkCtxSetNaviApp(naviPrefer); } catch (eCtx2) {}
  if (intent.kind === 'reuse') {
    /* 직전에 확인한 목적지(주소 포함)를 가장 먼저 쓴다 */
    if (lastNavTarget && lastNavTarget.lat != null) {
      addBub('ai', ' ‘' + lastNavTarget.name + '’ 도착지로 내비게이션 실행 창을 열었습니다.');
      say('직전 목적지로 내비게이션 창을 열었습니다.');
      openNaviSheet(lastNavTarget);
      return;
    }
    var it = (window._lastNearby || [])[0] || null;
    if (it && it.lat != null && it.lng != null) {
      addBub('ai', ' ‘' + it.name + '’을 도착지로 잡고 내비게이션 실행 창을 열었습니다.');
      openNaviSheet({name: it.name, address: '', lat: it.lat, lng: it.lng});
      return;
    }
    if (NAV_DEST && NAV_DEST.lat != null) {
      addBub('ai', ' ‘' + NAV_DEST.name + '’ 도착지로 내비게이션 실행 창을 열었습니다.');
      openNaviSheet({name: NAV_DEST.name, address: '', lat: NAV_DEST.lat, lng: NAV_DEST.lng});
      return;
    }
    /* v80 — 앞서 말한 장소가 있으면 '어디로' 묻지 않고 곧바로 그 목적지로 */
    var rkCp = rkCtxGetPlace();
    if (rkCp && rkOpenNaviToPlace(rkCp, intent.prefer || rkCtxGetNaviApp())) return;
    var rkNvBub = addBub('ai', '어디로 길안내를 해 드릴까요?\n예) “안산 약국”, “목감동 204-8”');
    say('어디로 길안내를 해 드릴까요?');
    if (rkNvBub && intent.prefer === 'tmap') {
      var rkNvRow = rkNvBub.querySelector('.bub-acts');
      if (!rkNvRow) { rkNvRow = document.createElement('div'); rkNvRow.className = 'bub-acts'; rkNvBub.appendChild(rkNvRow); }
      var rkNvBtn = document.createElement('button');
      rkNvBtn.type = 'button';
      rkNvBtn.className = 'bub-act navi';
      rkNvBtn.textContent = ' 티맵 바로 열기';
      rkNvBtn.onclick = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); rkTmapOpenApp(); };
      rkNvRow.appendChild(rkNvBtn);
    }
    rkNaviWaitOpen(intent.prefer || '');     /* v70(#29844 · #29858) 60초 기억 + 이어 듣기 */
    return;
  }
  var label = intent.kind === 'address' ? intent.addr
    : (intent.kind === 'cat' ? ((intent.area ? intent.area + ' ' : '') + intent.label) : intent.q);
  var bub = addBub('ai', ' ‘' + label + '’ 가까운 곳을 찾아볼게요. 잠시만 기다려 주세요.');
  say('내비게이션 창을 준비하고 있습니다.');
  if (intent.kind === 'address') {
    naviGeocode(intent.addr, function (d) {
      if (d) { naviOpenTarget({name: intent.addr, address: d.address || '', lat: d.lat, lng: d.lng}, bub, intent.addr); return; }
      naviOpenTarget({name: intent.addr, address: '', lat: null, lng: null}, bub, intent.addr);
    });
    return;
  }
  if (intent.kind === 'place') {
    /* v50(#25329) — '정지의 초등학교 길 안내'처럼 STT가 비틀어 적어도 공백·조사·발음 보정으로 다시 찾는다 */
    naviPlaceFind(intent.q, function (d) {
      /* v70(#29882) — 티맵을 직접 말해 물어온 목적지면 [예 | 아니오]로 한 번 더 묻지 않고
         바로 내비 창(티맵 자동 실행)으로 넘긴다. 그 밖의 장소는 지금처럼 확인 창을 먼저 띄운다. */
      if (d) { naviOpenTarget({name: d.name || intent.q, address: d.address || '', lat: d.lat, lng: d.lng, alt: d.alt || []}, bub, intent.q, !intent.prefer && !intent.force); return; }
      if (intent.cat) { naviCategorySearch(intent.cat, '', bub, intent.q); return; }
      naviOpenTarget({name: intent.q, address: '', lat: null, lng: null}, bub, intent.q, true);
    });
    return;
  }
  naviCategorySearch(intent.cat, intent.area, bub, label);
}
var RKDIST_PREFIX = '', RKDIST_TARGET = null, RKDIST_ROUTE = '';
function rkMinText(min) {
  var m = Math.max(1, Math.round(Number(min) || 0));
  var h = Math.floor(m / 60), mm = m % 60;
  return (h ? h + '시간 ' : '') + (mm || !h ? mm + '분' : '');
}
function naviCleanDest(s) {
  return String(s || '')
    .replace(/(?:특장|특수차|특수용도|상승윙바디|상승윙|전동윙바디|전동윙|유압윙바디|유압윙|냉동윙바디|냉동윙|냉장윙바디|냉장윙|보냉윙바디|보냉윙|하이윙바디|하이윙|트윈윙|파워윙|윙바디|윙|냉동탑|냉장탑|보냉탑|내장탑|익스탑|저상탑|탑차|냉동|냉장|보냉|파워게이트|유압리프트|접이식리프트|수직리프트|리프트게이트|테일게이트|리프트|고소작업차|바가지차|가변축|쓰리축|3축|원쓰리|앞사바리|후축|중축|푸셔축|태그축|리프팅축|에어서스|고하중|크레인차|크레인|사다리차|스카이|펌프카|레미콘|믹서|탱크로리|유조차|가스차|LPG차|벌크시멘트|벌크|BCT|사료차|분뇨차|진개차|암롤|압롤|집게차|살수차|카캐리어|카고|덤프|트레일러|추레라|로베드|평판트레일러|샤시|버큠|활어|우유차|청소차|준설차|방역차|캠핑카|푸드트럭|이동주유|FRP탱크|FRP|스텐탱크|스테인리스탱크|SUS탱크|알루미늄탱크|보온탱크|단열탱크|압력탱크|고압탱크|진공탱크|초저온탱크|위험물탱크|화학탱크|케미칼탱크|염산|황산|가성소다|암모니아|질산|유류탱크|항공유|아스팔트탱크|아스콘탱크|LPG탱크|LNG탱크|가스탱크|산소탱크|질소탱크|탄산탱크|분말탱크|시멘트탱크|플라이애시|사료탱크|식품탱크|물탱크|급수차|진공흡입차|폐수차|슬러지차|광폭|초장축|극초장축|장축)/g, ' ')

    .replace(/(메가|메가트럭|파비스|마이티|포터|봉고|노부스|노브스|프리마|프라마|트라고|엑시언트|뉴파워트럭|구쎈|더쎈|맥쎈|볼보|스카니아|벤츠|만|이베코)\s*\d{2,3}\b/g, '$1')
    .replace(/(?:^|\s)(?:780|770|750|730|700|660|650|640|630|625|620|600|590|580|578|570|560|550|540|530|520|510|500|490|480|476|470|460|450|449|440|430|428|421|420|410|400|394|390|380|370|360|354|350|340|330|326|325|320|310|300|299|290|280|272|270|260|250|240|238|235|225|220|215|210|206|190|186|185|180|170|160|150|140|135|133|130|126)(?=\s|$)/g, ' ')
    .replace(/\d+(?:\.\d+)?\s*톤/g, ' ')
    /* v74 — 차량·적재·할증을 말한 낱말은 목적지 이름이 아니다
       ('적재 삼톤 특장차 안산 IC' → '안산 IC') */
    .replace(/(?:[일이삼사오육칠팔구십]+\s*점\s*[일이삼사오육칠팔구]+|[일이삼사오육칠팔구십백공]+)\s*톤/g, ' ')
    .replace(/적재물|적재중량|적재량|적재|짐|화물|무게|중량|특장차|특장|특수장비|특수용도형|특수용도|만재|공차|편도|왕복|대수/g, ' ')
    /* v75 — 차종 낱말은 목적지가 아니다('승용차 견인 매송까지' → '매송') */
    .replace(/차량|특수차|특정차|자동차|구난차|트레일러|추레라|승용차|승용|세단|SUV|경차|승합차|승합|버스|화물차|화물|트럭|윙바디|윙바|냉동탑차|냉장탑차|내장탑차|냉탑|탑차|냉동|냉장|내장|호로|탱크로리|믹서|펌프카|크레인|사다리차|카고|덤프|포터|봉고|마이티|메가트럭|파비스|엑시언트|프리마|프라마|노부스|노브스|더쎈|구쎈|맥쎈|트라고|파워텍|뉴파워트럭|스카니아|볼보|벤츠|이베코|타타대우|만트럭|레미콘|암롤|압롤|활어차|살수차|카캐리어|트랙터|RV|캠핑카|카라반|셀프로더|셀프렉카|어부바카?|렉카|견인차/gi, ' ').replace(/(?:^|\s)(?:윙|탑|메가|카)(?=\s|$)/g, ' ')
    .replace(/([가-힣0-9]{1,8})\s*(?:톨게이트|요금소|TG)/gi, '$1IC')
    .replace(/견인|구난|렉카|요금|비용|견적|가격|거리|몇\s*km|몇\s*킬로|키로|킬로|km/gi, ' ')
    .replace(/^(?:나|내|우리|제)\s+/, '')
    .replace(/(?:으로|로|에|에서|부터|까지|은|는|이|가)$/, '')
    .replace(/\s+/g, ' ').replace(/^[·,.\s]+|[·,.\s]+$/g, '').trim();
}
function naviDestFromText(t) {
  var s = String(t || '').replace(/\s+/g, ' ').trim();
  if (!s) return null;
  var tok = '[가-힣A-Za-z0-9()\\-]+';
  /* v518 — 경유지 말투를 넓게 받는다: 경유·거쳐서·듬러서·들렸다가·지나서 …
     (“매송 들려서 청북까지”에서 ‘들려서’의 ‘서’를 놓쳐 경유지를 건너뛰고 청북만 찾았다) */
  var VIA = '(?:경유|경유지|경유한|경유하|거쳐|거치|들러|들렀|들렸|들려|들린|들름|둘러|둘렀|경치|지나)';
  var VT = '(?:서|가|다가|해서|하고|해|한|하여|주고|요|쥐|줘)*';
  var END = '(?:까지|까지의|까지야|까지요)';
  var TAIL = '(?:이동\\s*거리|키로\\s*수|킬로\\s*수|거리|몇\\s*(?:km|킬로|키로)|km|킬로|키로|얼마나|소요|시간|' + END + ')';
  /* ① A에서 B 경유 C까지 */
  var mv = s.match(new RegExp('(' + tok + '(?:\\s' + tok + '){0,2}?)\\s*(?:에서|(?<!에)서)\\s*(' + tok + '(?:\\s' + tok + '){0,2}?)\\s*' + VIA + '\\s*' + VT + '\\s*(' + tok + '(?:\\s' + tok + '){0,2}?)\\s*' + TAIL));
  if (mv) {
    var vf = naviCleanDest(mv[1]), vv = naviCleanDest(mv[2]), vd = naviCleanDest(mv[3]);
    if (vv && vd) return {from: vf, via: vv, to: vd};
  }
  /* ② B 경유 C까지 (출발지 없음 — 현재 위치) */
  var mv2 = s.match(new RegExp('(' + tok + '(?:\\s' + tok + '){0,2}?)\\s*' + VIA + '\\s*' + VT + '\\s*(' + tok + '(?:\\s' + tok + '){0,2}?)\\s*' + TAIL));
  if (mv2) {
    var vv2 = naviCleanDest(mv2[1]), vd2 = naviCleanDest(mv2[2]);
    if (vv2 && vd2) return {from: '', via: vv2, to: vd2};
  }
  if (!/까지/.test(s)) {
    var m2 = s.match(/([가-힣A-Za-z0-9()\-]+)\s*에서\s*([가-힣A-Za-z0-9()\-]+)\s*(?:이동\s*거리|키로\s*수|킬로\s*수|거리|몇\s*(?:km|킬로|키로)|km|얼마나|소요|시간)/i);
    if (m2) {
      var f2 = naviCleanDest(m2[1]), t2 = naviCleanDest(m2[2]);
      if (t2) return {from: f2, to: t2};
    }
    if (/(?:거리|몇\s*km|몇\s*킬로|킬로|키로|km|얼마나\s*걸려)\s*[?.!]*$/i.test(s) && !/^(?:내\s*위치|현재\s*위치|지금\s*위치|여기)/.test(s)) {
      var to3 = naviCleanDest(s);
      if (to3 && to3.length >= 2 && !/^(?:거리|어디|얼마)$/.test(to3)) return {from: '', to: to3};
    }
    return null;
  }
  var m = s.match(new RegExp('(' + tok + '(?:\\s' + tok + '){0,2}?)(?:에서|(?<!에)서)\\s*(' + tok + '(?:\\s' + tok + '){0,2}?)\\s*까지'));
  if (m) {
    var from = naviCleanDest(m[1]), to = naviCleanDest(m[2]);
    if (to) return {from: from, to: to};
  }
  m = s.match(new RegExp('(' + tok + '(?:\\s' + tok + '){0,2}?)\\s*까지'));
  if (m) {
    var to2 = naviCleanDest(m[1]);
    if (to2) return {from: '', to: to2};
  }
  return null;
}
function openCalcWithKm(km) {
  try { openCalculator(); } catch (e) {}
  setTimeout(function () {
    var k = calcGet('c-km');
    if (k) { k.value = String(km); try { k.dispatchEvent(new Event('input', {bubbles: true})); } catch (e) {} }
    try { calcRender(); } catch (e) {}
  }, 420);
}
function rkAppendRouteMap(bub, opt) {
  if (!bub || !opt || !opt.o || !opt.d) return;
  try {
    var exist = bub.querySelector('.rk-route-map');
    if (exist) exist.remove();
    var o = opt.o, vd = opt.vd, d = opt.d;
    var _dot = function (c) { return '<i style="display:inline-block;width:7px;height:7px;border-radius:50%;background:' + c + ';margin-right:4px;vertical-align:1px;"></i>'; };
    var nodePts = (opt.points && opt.points.length >= 2) ? opt.points : null;
    var pts = nodePts
      ? nodePts.map(function (p) { return { lat: p.lat, lng: p.lng }; })
      : ((opt.coords && opt.coords.length >= 2)
        ? opt.coords.map(function (c) { return { lat: c[1], lng: c[0] }; })
        : (vd ? [o, vd, d] : [o, d]));
    var minLat = 90, maxLat = -90, minLng = 180, maxLng = -180;
    for (var i = 0; i < pts.length; i++) {
      if (pts[i].lat < minLat) minLat = pts[i].lat;
      if (pts[i].lat > maxLat) maxLat = pts[i].lat;
      if (pts[i].lng < minLng) minLng = pts[i].lng;
      if (pts[i].lng > maxLng) maxLng = pts[i].lng;
    }
    var w = Math.max(260, (bub.clientWidth ? bub.clientWidth - 28 : 300));
    /* v548 — 지도 높이를 화면 높이에 비례해서(폰마다 다르게) — 196 고정에서 조금 더 시원하게 */
    var h = Math.round(Math.min(250, Math.max(178, (window.innerHeight || 800) * 0.27)));
    function proj(lat, lng, z) {
      var s = Math.sin(lat * Math.PI / 180);
      var n = Math.pow(2, z) * 256;
      return {
        x: (lng + 180) / 360 * n,
        y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n
      };
    }
    var z = 16;
    while (z > 7) {
      var p1 = proj(maxLat, minLng, z), p2 = proj(minLat, maxLng, z);
      if (Math.abs(p2.x - p1.x) <= w * 0.72 && Math.abs(p2.y - p1.y) <= h * 0.68) break;
      z--;
    }
    var cLat = (minLat + maxLat) / 2, cLng = (minLng + maxLng) / 2;
    var cp = proj(cLat, cLng, z);
    var left0 = cp.x - w / 2, top0 = cp.y - h / 2;
    var nTiles = Math.pow(2, z);
    var x0 = Math.floor(left0 / 256), x1 = Math.floor((left0 + w) / 256);
    var y0 = Math.floor(top0 / 256), y1 = Math.floor((top0 + h) / 256);
    var tileHtml = '';
    for (var ty = y0; ty <= y1; ty++) {
      if (ty < 0 || ty >= nTiles) continue;
      for (var tx = x0; tx <= x1; tx++) {
        var wx = ((tx % nTiles) + nTiles) % nTiles;
        tileHtml += '<img src="https://mt1.google.com/vt/lyrs=m&hl=ko&x=' + wx + '&y=' + ty + '&z=' + z + '" alt="" referrerpolicy="no-referrer" style="position:absolute;width:256px;height:256px;left:' + Math.round(tx * 256 - left0) + 'px;top:' + Math.round(ty * 256 - top0) + 'px;pointer-events:none;" onerror="this.style.visibility=\'hidden\'">';
      }
    }
    var polyPts = [];
    var step = Math.max(1, Math.floor(pts.length / 180));
    for (var k = 0; k < pts.length; k += step) {
      var pp = proj(pts[k].lat, pts[k].lng, z);
      polyPts.push(Math.round(pp.x - left0) + ',' + Math.round(pp.y - top0));
    }
    var lastP = proj(pts[pts.length - 1].lat, pts[pts.length - 1].lng, z);
    polyPts.push(Math.round(lastP.x - left0) + ',' + Math.round(lastP.y - top0));
    var pStr = polyPts.join(' ');
    var dash = (opt.coords && opt.coords.length >= 2) ? '' : ' stroke-dasharray="6,5"';
    function pinHtml(pt, label, bg, dy) {
      var q = proj(pt.lat, pt.lng, z);
      var lx = Math.max(28, Math.min(w - 28, Math.round(q.x - left0)));
      var ly = Math.max(16, Math.min(h - 14, Math.round(q.y - top0)));
      var lift = (dy || 0);
      return '<div style="position:absolute;left:' + lx + 'px;top:' + (ly + lift) + 'px;transform:translate(-50%,-100%);z-index:4;pointer-events:none;white-space:nowrap;">'
        + '<div style="background:' + bg + ';color:#fff;font-size:10px;font-weight:800;padding:2px 6px;border-radius:999px;border:1.5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);">' + String(label).replace(/</g, '&lt;') + '</div>'
        + '<div style="width:7px;height:7px;background:' + bg + ';border:1.5px solid #fff;border-radius:50%;margin:1px auto 0;"></div></div>';
    }
    var pins = pinHtml(o, '출발 · ' + (opt.from || '출발'), '#16a34a')
      + (vd ? pinHtml(vd, '경유 · ' + (opt.via || '경유'), '#d97706') : '')
      + pinHtml(d, '도착 · ' + (opt.to || '도착'), '#dc2626');
    /* v535 — 경유지가 여러 곳이면 순서대로 핀을 찍는다(출발 초록 · 경유 주황 · 도착 빨강) */
    if (nodePts) {
      pins = '';
      for (var pn = 0; pn < nodePts.length; pn++) {
        var last = (pn === nodePts.length - 1);
        var nm = String(nodePts[pn].name || (pn === 0 ? (opt.from || '출발') : (last ? (opt.to || '도착') : '경유')));
        pins += pinHtml(nodePts[pn], (pn === 0 ? '출발 · ' : (last ? '도착 · ' : '경유' + pn + ' · ')) + nm,
          pn === 0 ? '#16a34a' : (last ? '#dc2626' : '#d97706'),
          (pn > 0 && !last) ? -26 : 0);        /* 경유지 이름표는 한 줄 위로 — 출발·도착 이름표와 겹치지 않게 */
      }
    }
    /* v518 — 지도 위에 출발→경유(→도착) 구간 거리와 합계를 한 줄로 */
    var sumHtml = '';
    if (opt.legs && opt.legs.length >= 2) {
      /* v535 — 경유지 여러 곳: 구간별 거리 배지 + 합계 + 예상 견인비 */
      var chips = '';
      for (var lg = 0; lg < opt.legs.length; lg++) {
        var fromNm = (nodePts && nodePts[lg] && nodePts[lg].name) || (lg === 0 ? (opt.from || '출발') : ('경유' + lg));
        var toNm = (nodePts && nodePts[lg + 1] && nodePts[lg + 1].name) || (lg === opt.legs.length - 1 ? (opt.to || '도착') : ('경유' + (lg + 1)));
        var dot = lg === 0 ? '#16a34a' : '#d97706';
        chips += '<span style="padding:2px 7px;border-radius:999px;background:#fff;border:1.2px solid #86efac;color:#065f46;">'
          + '<i style="display:inline-block;width:7px;height:7px;border-radius:50%;background:' + dot + ';margin-right:4px;vertical-align:1px;"></i>'
          + String(fromNm).replace(/</g, '&lt;') + ' → ' + String(toNm).replace(/</g, '&lt;')
          + ' <b>' + opt.legs[lg].km + 'km</b></span>';
      }
      sumHtml = '<div style="display:flex;flex-wrap:wrap;gap:5px;padding:7px 9px;background:#ecfdf5;border-bottom:1px solid #bbf7d0;font-size:11.5px;font-weight:900;color:#065f46;letter-spacing:-.3px;">'
        + chips
        + '<span style="padding:2px 7px;border-radius:999px;background:#0f766e;color:#fff;">합계 ' + (opt.km || (Math.round((opt.km1 + opt.km2) * 10) / 10)) + 'km</span>'
        + (opt.feeText ? '<span style="padding:2px 7px;border-radius:999px;background:#be123c;color:#fff;">예상 견인비 ' + String(opt.feeText).replace(/</g, '&lt;') + '</span>' : '')
        + '</div>';
    } else if (opt.km1 > 0 && opt.km2 > 0) {
      sumHtml = '<div style="display:flex;flex-wrap:wrap;gap:5px;padding:7px 9px;background:#ecfdf5;border-bottom:1px solid #bbf7d0;font-size:11.5px;font-weight:900;color:#065f46;letter-spacing:-.3px;">'
        + '<span style="padding:2px 7px;border-radius:999px;background:#fff;border:1.2px solid #86efac;">' + _dot('#16a34a') + String(opt.from || '출발').replace(/</g, '&lt;') + ' → ' + _dot('#d97706') + String(opt.via || '경유').replace(/</g, '&lt;') + ' <b>' + opt.km1 + 'km</b></span>'
        + '<span style="padding:2px 7px;border-radius:999px;background:#fff;border:1.2px solid #fde68a;color:#92400e;">' + _dot('#d97706') + String(opt.via || '경유').replace(/</g, '&lt;') + ' → ' + _dot('#dc2626') + String(opt.to || '도착').replace(/</g, '&lt;') + ' <b>' + opt.km2 + 'km</b></span>'
        + '<span style="padding:2px 7px;border-radius:999px;background:#0f766e;color:#fff;">합계 ' + (opt.km || (Math.round((opt.km1 + opt.km2) * 10) / 10)) + 'km</span>'
        + (opt.feeText ? '<span style="padding:2px 7px;border-radius:999px;background:#be123c;color:#fff;">예상 견인비 ' + String(opt.feeText).replace(/</g, '&lt;') + '</span>' : '')
        + '</div>';
    } else if (opt.km > 0) {
      sumHtml = '<div style="padding:7px 9px;background:#ecfdf5;border-bottom:1px solid #bbf7d0;font-size:11.5px;font-weight:900;color:#065f46;">'
        + '<span>' + _dot('#16a34a') + String(opt.from || '출발').replace(/</g, '&lt;') + ' → ' + _dot('#dc2626') + String(opt.to || '도착').replace(/</g, '&lt;') + ' <b>' + opt.km + 'km</b></span>'
        + '</div>';
    }

    var nvUrl = 'https://map.naver.com/p/directions/' + o.lng + ',' + o.lat + ',' + encodeURIComponent(opt.from || '출발') + ',,/' + d.lng + ',' + d.lat + ',' + encodeURIComponent(opt.to || '도착') + ',,/-/car';
    var kkUrl = 'https://map.kakao.com/link/from/' + encodeURIComponent(opt.from || '출발') + ',' + o.lat + ',' + o.lng + '/to/' + encodeURIComponent(opt.to || '도착') + ',' + d.lat + ',' + d.lng;

    var wrap = document.createElement('div');
    wrap.className = 'rk-route-map';
    wrap.style.cssText = 'margin:8px 0 4px;width:100%;border-radius:14px;overflow:hidden;border:1px solid #cbd5e1;background:#e2e8f0;position:relative;';
    wrap.innerHTML = sumHtml
      + '<div class="rk-mapbox" style="position:relative;width:100%;height:' + h + 'px;overflow:hidden;background:#e2e8f0;cursor:zoom-in;">'
      + tileHtml
      + '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" style="position:absolute;left:0;top:0;width:100%;height:100%;z-index:2;pointer-events:none;">'
      + '<polyline points="' + pStr + '" fill="none" stroke="#ffffff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"' + dash + ' opacity="0.9"/>'
      + '<polyline points="' + pStr + '" fill="none" stroke="#2563eb" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"' + dash + '/>'
      + '</svg>'
      + pins
      + '</div>'
      + '<div style="display:flex;gap:6px;padding:6px 8px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:11.5px;font-weight:700;">'
      + '<a href="' + nvUrl + '" target="_blank" rel="noopener" style="flex:1;text-align:center;padding:6px 8px;border-radius:8px;background:#ecfdf5;color:#047857;border:1px solid #a7f3d0;text-decoration:none;">네이버지도 경로</a>'
      + '<a href="' + kkUrl + '" target="_blank" rel="noopener" style="flex:1;text-align:center;padding:6px 8px;border-radius:8px;background:#fefce8;color:#a16207;border:1px solid #fde047;text-decoration:none;">카카오맵 경로</a>'
      + '</div>';
    var tx = bub.querySelector('.bub-tx');
    var placed = false;
    if (tx && tx.textContent) {
      var full = tx.textContent;
      var splitAt = full.indexOf('\n실제 운행 도로');
      if (splitAt < 0) splitAt = full.indexOf('\n직선거리에 도로 보정');
      if (splitAt < 0) splitAt = full.indexOf('\n\n');
      if (splitAt > 0) {
        var headStr = full.slice(0, splitAt).replace(/\s+$/, '');
        var tailStr = full.slice(splitAt).replace(/^\n+/, '');
        tx.textContent = headStr;
        var tailTx = document.createElement('span');
        tailTx.className = 'bub-tx rk-route-tail';
        tailTx.style.display = 'block';
        tailTx.textContent = tailStr;
        var afterTx = tx.nextSibling;
        bub.insertBefore(wrap, afterTx);
        bub.insertBefore(tailTx, afterTx);
        placed = true;
      }
    }
    if (!placed) {
      var row = bub.querySelector('.bub-acts');
      if (row) bub.insertBefore(wrap, row); else bub.appendChild(wrap);
    }
    /* v548 — 지도가 든 말풍선은 폭을 끝까지 쓰게 표시 */
    try { bub.classList.add('rk-map-bub'); } catch (eMb) {}
    /* v542 — 경로 지도를 터치하면 전체화면으로 확대, 다시 터치하면 복원 */
    try {
      var mb = wrap.querySelector('.rk-mapbox');
      if (mb) {
        mb.addEventListener('click', function (ev) {
          if (ev && ev.preventDefault) ev.preventDefault();
          wrap.classList.toggle('full');
        });
      }
    } catch (eFull) {}
  } catch (eRm) { try { window.__rmErr = String(eRm); } catch (e0) {} }
}
function naviDistanceRun(dd, opt) {
  if (!dd || !dd.to) return;
  opt = opt || {};
  var _rkPendDone = false;
  function _rkEndPend() {
    if (_rkPendDone) return;
    _rkPendDone = true;
    try { window._rkRtPending = Math.max(0, (window._rkRtPending || 1) - 1); } catch (ePe) {}
  }
  try { window._rkRtPending = (window._rkRtPending || 0) + 1; } catch (ePs) {}
  var to = dd.to, from = dd.from || '', via = dd.via || '';
  var routeLbl = (from ? from + ' → ' : '현재 위치 → ') + (via ? via + '(경유) → ' : '') + to;
  var bub = addBub('ai', ' ' + routeLbl + ' 도로 거리를 확인하고 있어요. 잠시만 기다려 주세요.');
  say('도로 거리를 확인하고 있습니다.');
  function fail(msg) {
    if (bub && bub.parentNode) setBubText(bub, msg);
    else addBub('ai', msg);
    _rkEndPend();
  }
  function origin(cb) {
    if (from) {
      naviGeocode(from, function (d) { cb(d ? {lat: d.lat, lng: d.lng, name: from} : null); });
      return;
    }
    naviHere(cb);
  }
  function attachAltButtons(targetBub, alts, curDest) {
    if (!targetBub || !alts || alts.length < 2) return;
    var row = targetBub.querySelector('.bub-acts');
    if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; targetBub.appendChild(row); }
    for (var ai = 0; ai < alts.length; ai++) {
      (function (alt) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'bub-act';
        var same = curDest && Math.abs(alt.lat - curDest.lat) < 0.002 && Math.abs(alt.lng - curDest.lng) < 0.002;
        var lbl = (alt.address || alt.name) + (isFinite(alt.distKm) ? ' (' + alt.distKm + 'km)' : '');
        b.textContent = (same ? ' ' : ' ') + lbl;
        if (same) { b.style.borderColor = '#2563eb'; b.style.fontWeight = '700'; }
        b.onclick = function (ev) {
          if (ev && ev.preventDefault) ev.preventDefault();
          var nextOpt = {};
          for (var k in opt) { if (Object.prototype.hasOwnProperty.call(opt, k)) nextOpt[k] = opt[k]; }
          nextOpt.fixedDest = {name: alt.address || alt.name, address: alt.address, lat: alt.lat, lng: alt.lng, alts: alts};
          naviDistanceRun({from: from, to: alt.address || to}, nextOpt);
        };
        row.appendChild(b);
      })(alts[ai]);
    }
  }
  origin(function (o) {
    var resolveDest = opt.fixedDest ? function (q, cb) { cb(opt.fixedDest); } : naviGeocode;
    resolveDest(to, function (d) {
      if (!d) {
        fail('‘' + to + '’ 위치를 찾지 못했어요.\n도로명 주소나 가까운 동네·큰 건물 이름으로 다시 말씀해 주세요. 예) “대전복합터미널까지 5톤 견인”');
        return;
      }
      var dest = {name: to, address: d.address || '', lat: d.lat, lng: d.lng};
      lastNavTarget = dest;
      var baseNote = '';
      /* v51(#25603) — '양평 ic'를 IC 이름으로는 못 찾고 '양평' 시 | 군 | 읍 위치로 잡았을 때 */
      if (d.approx) baseNote = '‘' + to + '’ 정확한 지점을 찾지 못해 ' + (d.approxName || '주변') + ' 위치 기준 대략 거리로 계산했습니다. ';
      if (!o) {
        var a = WX_PLACES['안산'] || [37.3217, 126.831];
        o = {lat: a[0], lng: a[1], name: '안산'};
        baseNote = '현재 위치를 확인하지 못해 안산 기준으로 계산했습니다. ';
      }
      function runWithVia(vd) {
        if (via && !vd) {
          fail('경유지 ‘' + via + '’ 위치를 찾지 못했어요.\n도로명 주소나 가까운 큰 건물 이름으로 다시 말씀해 주세요.');
          return;
        }
        var straight = vd
          ? Math.round((haversineKm(o.lat, o.lng, vd.lat, vd.lng) + haversineKm(vd.lat, vd.lng, d.lat, d.lng)) * 1.28)
          : Math.round(haversineKm(o.lat, o.lng, d.lat, d.lng) * 1.28);
        var rParams = {lat: o.lat, lng: o.lng, fromLat: o.lat, fromLng: o.lng, toLat: d.lat, toLng: d.lng};
        if (vd) { rParams.viaLat = vd.lat; rParams.viaLng = vd.lng; }
        nearbyJson('route', rParams, 6000, function (j) {
          var rt = j && j.routes && j.routes[0];
          var km = 0, mins = 0, how = 'road';
          var legLines = '';
          var km1 = 0, km2 = 0, m1 = 0, m2 = 0;
          var seg1Name = (from || o.name || '출발'), seg2Name = to;
          if (rt && rt.distance > 0) {
            km = Math.round(rt.distance / 100) / 10;
            mins = Math.round(rt.duration / 60);
            if (vd && rt.legs && rt.legs.length >= 2) {
              km1 = Math.round(rt.legs[0].distance / 100) / 10; m1 = Math.round(rt.legs[0].duration / 60);
              km2 = Math.round(rt.legs[1].distance / 100) / 10; m2 = Math.round(rt.legs[1].duration / 60);
            }
          } else {
            km = straight; mins = Math.round(straight / 55 * 60); how = 'straight';
            if (vd) {
              km1 = Math.round(haversineKm(o.lat, o.lng, vd.lat, vd.lng) * 1.28);
              km2 = Math.round(haversineKm(vd.lat, vd.lng, d.lat, d.lng) * 1.28);
              m1 = Math.round(km1 / 55 * 60); m2 = Math.round(km2 / 55 * 60);
            }
          }
          /* v518 — 경유지가 있으면 구간 거리를 말풍선에 또박또박 (출발→경유 OOkm · 경유→도착 OOkm · 합계) */
          if (vd && km1 > 0 && km2 > 0) {
            legLines = '\n•  ' + seg1Name + ' →  ' + via + ': 약 ' + km1 + 'km (약 ' + rkMinText(m1) + ')'
              + '\n•  ' + via + ' →  ' + to + ': 약 ' + km2 + 'km (약 ' + rkMinText(m2) + ')'
              + '\n• 합계: 약 ' + km + 'km'
              + (how === 'straight' ? ' (추정)' : '');
          }
          if (!(km > 0)) { fail('거리를 계산하지 못했어요. 잠시 뒤 다시 말씀해 주세요.'); return; }
          var head = ' ' + routeLbl + ' 예상 거리 약 ' + km + 'km'
            + (mins ? ' · 차로 약 ' + rkMinText(mins) : '') + '입니다.' + legLines;
        var note = baseNote + (how === 'straight' ? '직선거리에 도로 보정(×1.28)을 적용한 값이라 ' : '')
          + '실제 운행 도로 | IC | 정체에 따라 거리·시간이 달라질 수 있어요.';
        var tier = opt.sec || window._lastQuoteTier || 0;
        /* v542 — 일상모드에서는 장소·거리만 안내하고, 견인·렉카·구난·요금을 직접 말했을 때만 요금 안내를 붙인다 */
        var _towWant = (typeof RK_MODE === 'string' && RK_MODE === 'tow') ||
          /견인|렉카|구난|요금|견적|화물|트럭|톤수|특장/.test(String((opt && opt.low) || ''));
        if (opt.fee && tier && _towWant) {
          RKDIST_PREFIX = head + '\n' + note;
          RKDIST_TARGET = dest;
          RKDIST_ROUTE = (from ? from + ' → ' : '') + to;
          try { replyFeeKm(tier, km, opt.low, opt.risk, opt.crane); }
          finally { RKDIST_PREFIX = ''; RKDIST_TARGET = null; RKDIST_ROUTE = ''; }
          /* v51(#25633) — 거리 안내가 요금 답변으로 이어지면 임시 로딩 말풍선은 지운다 */
          try { if (bub && bub.parentNode) bub.parentNode.removeChild(bub); } catch (e) {}
          try {
            var lg = document.getElementById('v-log');
            var lastAi = lg ? lg.querySelector('.bub.ai:last-of-type') : null;
            if (!lastAi && lg) {
              var bs = lg.querySelectorAll('.bub.ai');
              lastAi = bs.length ? bs[bs.length - 1] : null;
            }
            if (lastAi && d.alts && d.alts.length >= 2) attachAltButtons(lastAi, d.alts, dest);
            if (lastAi) rkAppendRouteMap(lastAi, { from: from || o.name || '현재 위치', via: via || '', to: to, o: o, vd: vd, d: d, coords: rt && rt.geometry && rt.geometry.coordinates, km: km, km1: km1, km2: km2, feeText: (typeof rkQuoteTotal === 'number' && rkQuoteTotal > 0 && typeof won0 === 'function') ? won0(rkQuoteTotal) + '원' : '' });
          } catch (eAb) {}
          _rkEndPend();
          return;
        }
        var text = head + '\n' + note
          + (_towWant
            ? ('\n\n이 거리로 견인 요금을 계산해 드릴까요? 차량 정보(차종·톤수·적재 여부 등)를 상세히 알려 주셔야 정확한 견적 산출이 됩니다.'
               + '\n※ 추가사항(적재 여부·특장차·야간·현장 상황 등)을 포함해 차량 정보를 상세하고 정확히 알려 주셔야 최종 견적 산출이 됩니다.')
            : '');
        if (bub && bub.parentNode) setBubText(bub, text); else bub = addBub('ai', text);
        _rkEndPend();
        if (bub) {
          var row = bub.querySelector('.bub-acts');
          if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
          var nb = document.createElement('button');
          nb.type = 'button';
          nb.className = 'bub-act navi';
          nb.innerHTML = '<svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-nav"/></svg> 내비 실행 — ' + dest.name;
          nb.onclick = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); openNaviSheet(dest); };
          row.appendChild(nb);
          if (_towWant) {
            var cb2 = document.createElement('button');
            cb2.type = 'button';
            cb2.className = 'bub-act detail';
            cb2.innerHTML = '<svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-calc"/></svg> 이 거리로 견인 요금 계산';
            cb2.onclick = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); openCalcWithKm(km); };
            row.appendChild(cb2);
            try { if (d.alts && d.alts.length >= 2) attachAltButtons(bub, d.alts, dest); } catch (eAb2) {}
            var vb = document.createElement('button');
            vb.type = 'button';
            vb.className = 'bub-act detail';
            vb.innerHTML = '<svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-truck"/></svg> 차량 정보 입력 — 정확한 견적';
            vb.onclick = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); try { rkPanelRun('veh'); } catch (e) {} };
            row.appendChild(vb);
          } else {
            try { if (d.alts && d.alts.length >= 2) attachAltButtons(bub, d.alts, dest); } catch (eAb3) {}
          }
        }
        try { rkAppendRouteMap(bub, { from: from || o.name || '현재 위치', via: via || '', to: to, o: o, vd: vd, d: d, coords: rt && rt.geometry && rt.geometry.coordinates, km: km, km1: km1, km2: km2 }); } catch (e) {}
        say(head);
      });
      }
      if (via) { naviGeocode(via, function (vd) { runWithVia(vd); }); }
      else { runWithVia(null); }
    });
  });
}
var CONTACT_LIST = [
  {re: /삼성\s*화재/, name: '삼성화재', tel: '1588-5114'},
  {re: /현대\s*해상/, name: '현대해상', tel: '1588-5656'},
  {re: /DB\s*손해|디비손해|동부\s*화재|동부화재/, name: 'DB손해보험(동부화재)', tel: '1588-0100'},
  {re: /KB\s*손해|케이비손해/, name: 'KB손해보험', tel: '1544-0114'},
  {re: /메리츠|메리쯔/, name: '메리츠화재', tel: '1566-7711'},
  {re: /한화\s*손해/, name: '한화손해보험', tel: '1566-8000'},
  {re: /롯데\s*손해/, name: '롯데손해보험', tel: '1588-3344'},
  {re: /흥국\s*화재/, name: '흥국화재', tel: '1688-1688'},
  {re: /캐롯/, name: '캐롯손해보험', tel: '1566-0300'},
  {re: /AXA|악사|엑사/i, name: 'AXA손해보험', tel: '1566-1566'},
  {re: /하나\s*손해/, name: '하나손해보험', tel: '1566-3000'},
  {re: /MG\s*손해|엠지손해/i, name: 'MG손해보험', tel: '1588-5959'},
  /* v486 — 자동차 제조사 서비스센터·골센터 대표번호 (현대해상보다 아래에 두어 겹치지 않게) */
  {re: /현대\s*자동차|블루\s*핸즈|현대차\s*(?:서비스|고객|콜)/, name: '현대자동차 고객센터(블루핸즈)', tel: '080-600-6000'},
  {re: /제네시스/, name: '제네시스 고객센터', tel: '080-700-6000'},
  {re: /기아\s*(?:자동차|차|오토큐|서비스|고객|콜)|오토큐/, name: '기아 고객센터(오토큐)', tel: '080-200-2000'},
  {re: /르노\s*(?:코리아|삼성)|엔젤\s*센터/, name: '르노코리아 고객센터', tel: '080-300-3000'},
  {re: /쉐보레|한국지엠|GM\s*고객/i, name: '쉐보레 고객센터', tel: '080-3000-5000'},
  {re: /KGM|KG\s*모빌리티|쌍용\s*자동차|쌍용차/i, name: 'KG모빌리티(KGM) 고객센터', tel: '080-500-5582'},
  {re: /볼보\s*(?:자동차|서비스|고객|콜)/, name: '볼보자동차 고객센터', tel: '1588-1777'},
  {re: /119|소방|구급/, name: '119 구급·소방', tel: '119'},
  {re: /경찰|112|파출소/, name: '경찰(112)', tel: '112'}
];
function contactIn(low) {
  var s = String(low || '');
  for (var i = 0; i < CONTACT_LIST.length; i++) if (CONTACT_LIST[i].re.test(s)) return CONTACT_LIST[i];
  return null;
}
var RK_OWN_TEL = {'15994984': 1, '01049491079': 1, '01087534982': 1};
function appendTelAction(bub, tel, label) {
  if (!bub) return null;
  var digits = String(tel == null ? '' : tel).replace(/[^0-9]/g, '');
  if (RK_OWN_TEL[digits]) return null;          /* 우리 번호는 개별 전화 버튼 없이 */
  var row = bub.querySelector('.bub-acts');
  if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
  /* 접수 말풍선(사진 | 문의 답변)은 출동 접수 전화 대신 대표번호 막대 하나로 */
  if (row.classList && row.classList.contains('vh-acts')) return vhConsultAction(row);
  var a = document.createElement('a');
  a.className = 'bub-act call';
  a.href = 'tel:' + digits;
  a.textContent = label || (' ' + tel + ' 전화');
  row.appendChild(a);
  return a;
}
function vhConsultAction(row) {
  if (!row) return null;
  var ex = row.querySelector('.bub-act.vh-consult');
  if (ex) return ex;
  var a = document.createElement('a');
  a.className = 'bub-act call vh-consult';
  a.href = 'tel:15994984';                     /* 창이 없을 때만 그대로 걸린다(openCallAsk가 취소) */
  a.textContent = '대표번호 1599-4984';
  a.setAttribute('aria-label', '대표번호 1599-4984 — 전문상담 | 상황실 | 대표번호 중 선택');
  a.onclick = function (ev) { return openCallAsk(ev); };
  row.appendChild(a);
  return a;
}
function appendWebAction(bub, url, label) {
  if (!bub) return;
  var row = bub.querySelector('.bub-acts');
  if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
  var a = document.createElement('a');
  a.className = 'bub-act search naver';
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener';
  a.textContent = label;
  row.appendChild(a);
  return a;
}
function replyContact(item, low) {
  var s = String(low || '');
  var accident = /사고|출동|견인|긴급|접수|고장/.test(s);
  var text, label;
  if (item.tel === '119') {
    text = ' 119입니다. 화재 | 구급 | 인명 구조 신고 번호입니다.';
    label = ' 119 전화';
  } else if (item.tel === '112') {
    text = ' 경찰 112입니다. 교통사고 | 범죄 신고 번호입니다.';
    label = ' 경찰 112 전화';
  } else {
    text = ' ' + item.name + ' ' + item.tel + '입니다.';
    label = ' ' + item.name + ' ' + item.tel;
  }
  if (accident && item.tel !== '119' && item.tel !== '112') {
    text += '\n보험 접수와 함께 견인 | 긴급출동이 필요하시면 렉카연대 1599-4984로 바로 출동합니다.';
  }
  text += '\n' + LIFE_TAIL;
  var bub = addBub('ai', text);
  appendTelAction(bub, item.tel, label);
  say(item.tel === '119' || item.tel === '112' ? item.tel + '입니다.' : item.name + ' ' + item.tel + '입니다.');
  return bub;
}
function replyDispatch() {
  var text = ' 렉카연대 상황실 010-4949-1079입니다.\n'
    + '지금 계신 곳(도로명 | ○○IC | km 표지)과 차종을 알려 주시면 가장 가까운 출동 기사님을 바로 연결해 드립니다.\n'
    + '고속도로 | 사고 현장도 24시간 바로 출동합니다.\n' + LIFE_TAIL;
  var bub = addBub('ai', text);
  if (bub) {
    /* 말풍선의 버튼 줄 하나에 모아 둔다(이미지 저장 | 음성 듣기도 같은 줄에 붙는다) */
    var row = bub.querySelector('.bub-acts');
    if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
    if (row.className.indexOf('dispatch-acts') < 0) row.className += ' dispatch-acts';
    var a = document.createElement('a');
    a.className = 'bub-act call';
    a.href = 'tel:01049491079';
    a.textContent = ' 상황실 010-4949-1079 바로 연결';
    row.appendChild(a);
    bub.appendChild(row);
    vhConsultAction(row);        /* 대표번호 1599-4984 — 3개 번호 선택 창 */
  }
  say('렉카연대 상황실 010-4949-1079입니다. 지금 위치와 차종을 알려 주시면 바로 연결해 드립니다.');
  return bub;
}
var EX_OFFICES = [
  ['서울경기본부', '02-2219-6000'], ['대전충남본부', '042-722-6000'], ['광주전남본부', '061-883-6000'],
  ['대구경북본부', '053-714-6000'], ['부산경남본부', '055-711-6000'], ['강원본부', '033-811-6000'],
  ['충북본부', '043-721-6000'], ['전북본부', '063-714-6000'], ['수도권본부', ''],
  ['경기광주지사', '02-2084-1600'], ['동서울지사', '02-2084-1700'], ['대관령지사', '033-811-6300'],
  ['화성지사', '02-2084-1400'], ['군포지사', '02-2084-1300'], ['시흥지사', '02-2084-1200'],
  ['인천지사', '02-2084-1100'], ['수원지사', '02-2084-1500'], ['이천지사', '033-811-6800'],
  ['천안지사', '041-413-6200'], ['대전지사', '042-722-6300'], ['상주지사', '054-711-6700'],
  ['광주지사', '061-883-6200'], ['담양지사', '061-883-6300'], ['순천지사', '061-883-6400'],
  ['구미지사', '053-714-6200'], ['대구지사', '053-714-6300'], ['군위지사', '053-714-6400'],
  ['영천지사', '053-714-6500'], ['고령지사', '053-714-6600'], ['영주지사', '053-714-6700'],
  ['성주지사', '053-714-6800'], ['청송지사', '053-714-6900'], ['울산지사', '052-701-6200'],
  ['양산지사', '055-711-6300'], ['창원지사', '055-711-6400'], ['진주지사', '055-711-6500'],
  ['산청지사', '055-711-6600'], ['경주지사', '054-811-6700'], ['창녕지사', '055-711-6800'],
  ['고성지사', '055-711-6900'], ['원주지사', '033-811-6200'], ['홍천지사', '033-811-6400'],
  ['춘천지사', '033-811-6500'], ['강릉지사', '033-811-6600'], ['양양지사', '033-811-6700'],
  ['진천지사', '043-721-6200'], ['제천지사', '043-721-6300'], ['충주지사', '043-721-6400'],
  ['보은지사', '043-721-6500'], ['엄정지사', '043-721-6600'], ['부여지사', '042-722-6700'],
  ['전주지사', '063-714-6200'], ['부안지사', '063-714-6300'], ['무주지사', '063-714-6400'],
  ['논산지사', '041-435-6500'], ['진안지사', '063-714-6600'],
  ['용인지사', ''], ['파주지사', ''], ['서울산지사', ''], ['밀양지사', ''], ['합천지사', ''],
  ['함평지사', ''], ['구례지사', ''], ['보성지사', ''], ['남원지사', ''], ['영동지사', ''],
  ['당진지사', ''], ['공주지사', '']
];
function exOfficeIn(low) {
  var s = String(low || ''), hit = null;
  for (var i = 0; i < EX_OFFICES.length; i++) {
    var nm = EX_OFFICES[i][0];
    if (s.indexOf(nm) >= 0 && (!hit || nm.length > hit[0].length)) hit = EX_OFFICES[i];
  }
  if (hit) return hit;
  /* '화성 도로공사'처럼 지사를 줄여 말할 때 */
  for (var j = 0; j < EX_OFFICES.length; j++) {
    var base = EX_OFFICES[j][0].replace(/(지사|본부)$/, '');
    if (base && base.length >= 2 && s.indexOf(base) >= 0 && (!hit || base.length > hit[0].length)) hit = EX_OFFICES[j];
  }
  return hit;
}
function replyEx(low) {
  var s = String(low || '');
  var hit = exOfficeIn(s);
  var bub;
  if (hit && hit[1]) {
    bub = addBub('ai', ' 한국도로공사 ' + hit[0] + ' ' + hit[1] + '입니다.\n고속도로 사고 | 고장 신고는 24시간 콜센터 1588-2504에서도 바로 받습니다.\n' + LIFE_TAIL);
    appendTelAction(bub, hit[1], ' ' + hit[0] + ' ' + hit[1]);
    appendTelAction(bub, '1588-2504', ' 1588-2504 24시 콜센터');
    say('한국도로공사 ' + hit[0] + ' ' + hit[1] + '입니다.');
  } else if (hit) {
    bub = addBub('ai', ' ‘' + hit[0] + '’ 개별 번호는 확인하지 못했어요. 고속도로 통합 콜센터 1588-2504(24시간)로 연결해 드리면 해당 지사 상황을 바로 안내받으실 수 있습니다.\n' + LIFE_TAIL);
    appendTelAction(bub, '1588-2504', ' 1588-2504 통합 콜센터');
    appendWebAction(bub, 'https://search.naver.com/search.naver?query=' + encodeURIComponent(hit[0] + ' 도로공사 전화번호'), ' ' + hit[0] + ' 번호 검색');
    say('도로공사 통합 콜센터 1588-2504로 연결하시면 됩니다.');
  } else {
    bub = addBub('ai', ' 한국도로공사 통합 콜센터 1588-2504입니다(24시간). 고속도로 사고 | 고장 신고와 긴급견인 접수, 지사 안내를 모두 받으실 수 있습니다.\n' + LIFE_TAIL);
    appendTelAction(bub, '1588-2504', ' 1588-2504 24시 콜센터');
    say('한국도로공사 1588-2504입니다.');
  }
  if (!hit) appendWebAction(bub, 'https://search.naver.com/search.naver?query=' + encodeURIComponent('한국도로공사 전화번호'), ' 네이버 검색');
  return bub;
}
var TRAFFIC_ROUTES = [
  {re: /경부/, name: '경부고속도로',
   up: '천안~목천, 안성~오산, 수원신갈~판교, 양재(잠원) 진입',
   down: '잠원~양재, 수원신갈~오산, 천안~목천, 회덕분기~대전'},
  {re: /영동/, name: '영동고속도로',
   up: '여주~이천(덕평), 부곡~군포', down: '대관령~진부, 둔내~횡성'},
  {re: /서해안/, name: '서해안고속도로',
   up: '매송~시흥, 서서울~안산', down: '당진~서산, 서산~태안'},
  {re: /중부내륙/, name: '중부내륙고속도로',
   up: '충주~여주, 감곡~충주', down: '여주~충주, 괴산~충주'},
  {re: /서울\s*양양|서울양양/, name: '서울양양고속도로',
   up: '강일~미사, 남양주~조안', down: '춘천~화천, 인제~양양'},
  {re: /수도권\s*제?\s*1\s*순환|제1순환|외곽순환/, name: '수도권제1순환고속도로',
   up: '판교~성남, 청계~학의, 토평~구리', down: '일산~김포, 장수~평촌'},
  {re: /중부고속도로|중부선|중부/, name: '중부고속도로',
   up: '하남~곤지암, 대소~진천', down: '음성~증평, 곤지암~하남'},
  {re: /남해/, name: '남해고속도로',
   up: '부산~김해, 창원~마산', down: '순천~광양, 진주~사천'},
  {re: /통영\s*대전|통영대전/, name: '통영대전고속도로',
   up: '판암~비룡, 무주~장계', down: '고성~통영, 산청~함양'},
  {re: /당진\s*영덕|당진영덕/, name: '당진영덕고속도로',
   up: '공주~유성, 고덕~평택', down: '안동~영덕, 의성~안동'},
  {re: /평택\s*제천|평택제천/, name: '평택제천고속도로',
   up: '평택~안성, 충주~제천', down: '제천~충주, 금왕~음성'}
];
var TRAFFIC_WORD = /정체|막히|막혀|교통\s*상황|소통|밀리|밀려|도로\s*상황|서행|병목|원활/;
function isTrafficAsk(low) {
  var s = String(low || '');
  return TRAFFIC_WORD.test(s) && !/견인|구난|출동|폐차|요금|비용|얼마|견적|수리|톨게이트\s*요금|통행료/.test(s);
}
function trafficRouteIn(low) {
  var s = String(low || '');
  for (var i = 0; i < TRAFFIC_ROUTES.length; i++) if (TRAFFIC_ROUTES[i].re.test(s)) return TRAFFIC_ROUTES[i];
  return null;
}
function appendTrafficActions(bub) {
  if (!bub) return;
  var row = bub.querySelector('.bub-acts');
  if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
  function link(cls, label, url) {
    var a = document.createElement('a');
    a.className = 'bub-act ' + cls;
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = label;
    row.appendChild(a);
    return a;
  }
  link('map naver', ' 로드플러스 실시간', 'https://www.roadplus.co.kr/main.do');
  link('map kakao', ' 카카오맵', 'https://map.kakao.com/');
  link('search naver', ' 네이버지도', 'https://map.naver.com/p/');
}
function replyTraffic(low) {
  var s = String(low || '');
  var r = trafficRouteIn(s);
  var toSeoul = /서울|상행|올라|들어오|올라가|복귀/.test(s);
  var toLocal = /부산|하행|내려|가고|가는\s*중|출발/.test(s);
  var text;
  if (r) {
    var spots = (toSeoul && r.up) ? r.up : ((toLocal && r.down) ? r.down : (r.up || ''));
    var dir = (toLocal && r.down) ? ' 지방 방면' : ' 서울 방면';
    text = ' ' + r.name + dir + '에서 평소 자주 막히는 구간은 ' + spots + '입니다.';
    text += '\n지금 이 시간 실제 정체 구간과 소통 속도는 아래 ‘로드플러스 실시간’에서 바로 확인하실 수 있습니다.';
  } else {
    text = ' 노선을 알려 주시면 그 고속도로에서 평소 자주 막히는 구간을 바로 짚어 드릴게요. (예: 경부고속도로 서울 방면)';
    text += '\n지금 이 시간 실제 정체와 소통 속도는 아래 ‘로드플러스 실시간’에서 확인하실 수 있습니다.';
  }
  text += '\n' + LIFE_TAIL;
  var bub = addBub('ai', text);
  appendTrafficActions(bub);
  say(r ? (r.name + ' 상습 정체 구간을 안내해 드렸어요.') : '노선을 알려 주시면 상습 정체 구간을 안내해 드려요.');
  return bub;
}
var WX_WORD = /날씨|날씬|일기\s*예보|기상\s*예보|기상\s*상태|기온|온도|몇\s*도|우천|폭설|폭우|한파|폭염|안개|습도|강수|미세\s*먼지|비\s*와|비\s*오|비\s*온|비\s*올|비\s*내려|비\s*그치|눈\s*와|눈\s*오|눈\s*온|눈\s*올|눈\s*내려|눈\s*쌓|바람\s*불|바람\s*세/;
var WX_BIZ = /견인|구난|출동|폐차|사고|전복|전도|추락|침수|요금|비용|얼마|견적|수리|공업사|타이어|배터리|잠금|빠졌|빠져|빠짐|갇혔|고립|미끄러|보험|톤|크레인|렉카/;
function isWeatherAsk(low) { return WX_WORD.test(String(low || '')) && !WX_BIZ.test(String(low || '')); }
function isBizAsk(low) {
  return /견인|구난|긴급\s*출동|출동|폐차|사고\s*차|사고차|수리|견적|요금|비용|톤|렉카|크레인|윈치|타이어|배터리|방전|잠금|열쇠|배차|보험|화물|트럭|버스|차량|자동차|운전|주차|연료|주유|충전|엔진|오일|정비|카센터|카센타|공업사|탁송|운반|렌트|중고차|신차|번호판|자동차등록|등록\s*말소|검사|과태료|범칙금|면허/.test(String(low || ''));
}
function replyClock() {
  var n = new Date();
  var h24 = n.getHours();
  var ampm = h24 < 12 ? '오전' : '오후';
  var h = h24 % 12; if (!h) h = 12;
  var mm = n.getMinutes();
  var days = ['일', '월', '화', '수', '목', '금', '토'];
  var s = ' 지금은 ' + n.getFullYear() + '년 ' + (n.getMonth() + 1) + '월 ' + n.getDate() + '일 (' + days[n.getDay()] + '요일) '
    + ampm + ' ' + h + '시 ' + (mm ? mm + '분' : '정각') + '입니다.';
  reply(s + '\n' + LIFE_TAIL);
}
function rkRecommendOnly(text) {
  var s = String(text || '').toLowerCase().replace(/[\s.,!?~'"“”‘’·…]+/g, '');
  if (!s) return null;
  var core = s.replace(/(?:추천해줘요|추천해주세요|추천해줄래|추천해줘|추천해주라|추천좀|추천해|추천|맛집|좋은곳|괜찮은곳|어디가|뭐가|먹을까|뭐먹|뭐를|뭐을|어떤|가게|업체|업종|음식|좋은|좋아|갈만한|가볼만한|먹을|먹지|곳|좀|한|하나|몇|다시|그냥|해|줘|요|주세요|부탁해|부탁)+/g, '');
  if (core) return null;                        /* 추천할 대상(업종 | 장소)이 함께 있으면 일반 검색 | 길안내로 */
  if (!/추천|맛집|좋은곳|뭐먹|어디가|뭐가좋/.test(s)) return null;
  var kw = '';
  try { if (window._lastSearchKw) kw = String(window._lastSearchKw).trim(); } catch (e) {}
  return {kw: kw};
}
function replyRecommend(kw) {
  kw = String(kw || '').trim();
  if (!kw) {
    awaiting = 'reco';                          /* 다음 한 마디(업종)를 받아 추천으로 잇는다 */
    var askTxt = '어떤 업종을 추천해 드릴까요?\n예) 돈가스, 한식, 공업사, 타이어';
    addBub('ai', askTxt);
    say('어떤 업종을 추천해 드릴까요? 돈가스, 한식, 공업사처럼 말씀해 주세요.');
    return;
  }
  try { window._lastSearchKw = kw; window._lastSearchAt = Date.now(); } catch (e) {}
  var text = '‘' + kw + '’ 추천은 아래 네이버지도 | 카카오맵에서 리뷰 · 평점 순으로 바로 확인하실 수 있습니다.\n'
    + '지금 계신 곳 주변으로 찾아 드리니, 별점 높은 곳부터 보시면 됩니다.\n' + LIFE_TAIL;
  var bub = addBub('ai', text);
  appendSearchActions(bub, kw, 'place');
  say('‘' + kw + '’ 추천을 지도에서 리뷰 순으로 확인하실 수 있게 준비했어요.');
  return bub;
}
function replyLife(low) {
  var said = String(low || '').replace(/\s+/g, ' ').trim();
  var kw = searchKeyword(said) || said;
  var short = kw.length > 26 ? kw.slice(0, 26) + '…' : kw;
  var text = ' ‘' + short + '’ 관련 내용은 아래 네이버 | 구글에서 바로 확인하실 수 있습니다.\n' + LIFE_TAIL;
  var bub = addBub('ai', text);
  appendSearchActions(bub, kw, 'general');
  say('‘' + short + '’ 관련 내용을 검색으로 바로 확인하실 수 있게 준비했어요.');
}
var TOSONG = [
  {name: '더카탁송', tel: '010-4563-1377'},
  {name: '케이원탁송', tel: '010-6437-1494'}
];
function replyTosong() {
  var log = document.getElementById('v-log');
  if (!log) return null;
  var headTxt = '렉카연대 제휴업체입니다.';
  /* v59(#26900) — 업체명과 전화번호를 본문 글자로 남긴다(자막 | 복사 | 읽기에도 같은 문장) */
  var tailTxt = '1순위 더카탁송 010-4563-1377, 2순위 케이원탁송 010-6437-1494로 바로 연결해 드립니다.'
    + '\n차량 | 출발지 | 도착지 | 희망 시간을 알려 주시면 1순위 업체부터 바로 연결해 드립니다.';
  document.body.classList.add('chatting');
  var b = document.createElement('div');
  b.className = 'bub ai';
  b._fullText = headTxt + '\n' + tailTxt;      /* 읽기 | 복사는 번호 없이 이 문장만 */
  rememberAiReply(b._fullText);
  appendBubX(b);
  var head = document.createElement('div');
  head.className = 'tosong-head';
  head.textContent = headTxt;
  b.appendChild(head);
  /* 순서: 머리말 → 안내 문장 → 전화 버튼 2개 (음성 버튼은 addListenAction이 맨 끝에 붙인다) */
  var tail = document.createElement('div');
  tail.className = 'tosong-tail';
  tail.textContent = tailTxt;
  b.appendChild(tail);
  var row = document.createElement('div');
  row.className = 'tosong-tel';
  for (var i = 0; i < TOSONG.length; i++) {
    var a = document.createElement('a');
    a.className = 'bub-act call';
    a.href = 'tel:' + String(TOSONG[i].tel).replace(/[^0-9]/g, '');
    a.textContent = TOSONG[i].name + ' ' + TOSONG[i].tel;   /* 번호 | 전화기 아이콘 없이 업체명 + 연락처만 */
    row.appendChild(a);
  }
  b.appendChild(row);
  appendBubX(b);
  log.appendChild(b);
  while (log.children.length > 14) log.removeChild(log.firstChild);
  addListenAction(b);                          /* 기본은 조용히 — 원할 때만 읽기 */
  scrollBubIntoRead(log, b);
  say(headTxt + ' ' + tailTxt);
  return b;
}
function replyFreight() {
  return replyLocalSearch('화물 공차');
}
function replyVersatile(low, lead) {
  var said = String(low || '').trim();
  var short = said.length > 40 ? said.slice(0, 40) + '…' : said;
  var gift = lead || '';
  if (!gift) {
    if (/잠|키|트렁크/.test(said)) gift = '트렁크에 차 키를 두고 잠긴 경우도 현장 출동으로 바로 열어 드립니다.';
    else if (/눈길|빙판|진흙|빠|갇|고립/.test(said)) gift = '눈길 | 빙판 | 진흙에 빠지거나 고립된 차량은 윈치 | 크레인으로 안전하게 빼냅니다.';
    else if (/갓길|고속도로|본선|터널/.test(said)) gift = '고속도로 갓길 | 본선에서는 비상등과 삼각대로 안전을 먼저 확보하고 가드레일 밖 안전한 곳으로 대피해 주세요.';
    else if (/시동|고장|멈|안\s*걸/.test(said)) gift = '시동이 안 걸리거나 주행이 안 되는 차는 현장 출장정비로 확인하고, 그 자리에서 어려우면 견인으로 옮깁니다.';
    else if (/중장비|굴삭기|지게차|운반|탁송|이송/.test(said)) gift = '굴삭기 | 지게차 같은 중장비와 특수장비 운반, 장거리 탁송도 가능합니다.';
    else if (/폐차|말소|등록/.test(said)) gift = '폐차와 말소 등록도 견인과 함께 한 번에 도와드립니다.';
  }
  var head;
  if (short) {
    head = gift
      ? '말씀하신 “' + short + '” 상황, 렉카연대가 바로 도와드릴 수 있습니다.'
      : '“' + short + '” 말씀 확인했습니다. 렉카연대 상담 도우미는 차량 | 출동 문제를 중심으로 안내해 드립니다.';
  } else {
    head = '렉카연대가 바로 도와드릴 수 있습니다.';
  }
  var text = head + (gift ? ' ' + gift : '')
    + ' 차종(승용 | 화물 톤수)과 현장 상황(도로 | 갓길 | 적재 상태)만 알려 주시면 맞는 장비와 기사를 바로 배차해 드립니다.'
    + ' ' + ctxText()
    + '\n' + BIZ_TAIL;
  var rk = riskNotesFor(said).filter(function (n) { return n.indexOf(ITEMIZE_NOTE) < 0; });
  if (rk.length) text += '\n' + rk.join('\n');
  var bub = addBub('ai', text);
  appendTelAction(bub, '1599-4984', ' 1599-4984 출동 접수');
  say(text);
}
function isStuckCase(low) {
  var stuck = /눈길|빙판|빙길|진흙|갯벌|늪|모래|논\s*밭|논밭|논에|밭에|빠졌|빠져|빠짐|빠진|고립|갇혔|꺼졌|갓길|구난|전복|전도|추락|인양|기울|쏠림|넘어질|뒤집|도랑|배수로|개천|하천|저수지|계곡|침수|물\s*에|물속/.test(low);
  if (!stuck) return false;
  if (/요금|비용|얼마|견적|가격|요금표|보험|적재물|특약|계약|법인|제휴|상담원/.test(low)
      && !/빠졌|빠져|빠짐|빠진|고립|갇혔|기울|전복|전도|침수|물\s*에/.test(low)) return false;
  return true;
}
function replyStuck(low) {
  var t = '눈길 | 빙판 | 진흙 | 논밭에 빠지거나 갓길에서 움직이지 못하는 차량은 윈치 | 크레인으로 빼냅니다.'
    + ' 전복 | 전도 | 추락처럼 인양이 필요하면 크레인으로 처리합니다.'
    + ' 인명 구조가 필요하면 119 신고가 먼저입니다.'
    + '\n사고 위험이 있으면 비상등 | 삼각대를 세우고 가드레일 밖 안전한 곳으로 대피해 주세요.';
  var scene = rescueSceneText(low);
  if (scene) t += '\n' + scene;
  t += '\n위치(도로명 | 가까운 IC)와 차종(톤수), 바퀴 빠짐 | 전복 여부를 알려 주시면 그 구간 구난 요금(기본 구난 + 크레인 + 윈치)과 맞는 장비를 바로 안내해 드립니다.'
    + ' ' + ctxText()
    + '\n※ 특수한 상황에서는 기능 인력과 특수 장비가 별도로 투입될 수 있어, 현장 사진 확인 후 상담을 통해 별도 협의해야 합니다.'
    + '\n' + BIZ_TAIL;
  var rk = riskNotesFor(low).filter(function (n) { return n.indexOf(ITEMIZE_NOTE) < 0; });
  if (rk.length) t += '\n' + rk.join('\n');
  t += '\n ' + PHOTO_TIP;
  lastDetail = {kind: 'text', full: t};
  var brief = briefText(t) + '\n ' + PHOTO_TIP + '\n\n더 자세히 안내해 드릴까요?';
  var bub = addBub('ai', brief);
  appendDetailButton(bub);
  appendTelAction(bub, '1599-4984', ' 1599-4984 구난 접수');
  say(brief);
}
var LANGS = {
  en: {code: 'en-US', label: '영어(English)', text:
    'Hello, this is Rekka Yeondae, a nationwide 24-hour heavy wrecker and emergency roadside service in Korea.'
    + ' We handle passenger cars to heavy trucks and special vehicles: towing, accident recovery, on-site mobile repair, flat tire and battery service, anywhere in Korea, 24 hours a day all year.'
    + ' Please tell us your vehicle (car or truck tonnage), your location (road name, expressway direction, nearest IC or km marker) and what happened.'
    + ' Dispatch and work fees are agreed on site with the dispatched driver (night, weekend, expressway mainline and bad weather surcharges apply).'
    + ' Call 1599-4984 or 010-4949-1079 (SMS accepted), or 010-8753-4982 for the president.'
    + '\nTap the SMS button below: your message and location are sent to our dispatcher in Korean, so our driver can read it.'},
  zh: {code: 'zh-CN', label: '중국어(中文)', text:
    '您好，这里是 Rekka Yeondae（렉카연대），韩国全国24小时大型拖车 | 紧急道路救援。'
    + '从轿车到大型货车、特殊车辆，拖车、事故救援、现场维修、爆胎与电瓶服务，韩国全国全年无休随时出车。'
    + '请告诉我们车型（轿车或货车吨位）、位置（道路名、高速方向、最近IC或公里标）和现场情况。'
    + '出车费与作业费由到场司机现场协商确定（夜间、周末节假日、高速公路主线、恶劣天气另计加收）。'
    + '电话 1599-4984 | 010-4949-1079（可发短信）| 010-8753-4982（会长）。'
    + '\n点击下方短信按钮，您的内容和位置会以韩语发送给我们调度。'},
  ja: {code: 'ja-JP', label: '일본어(日本語)', text:
    'こんにちは、韓国全国24時間の大型レッカー・緊急ロードサービス、Rekka Yeondae（렉카연대）です。'
    + '乗用車から大型トラック・特殊車両まで、レッカー、事故復旧、出張整備、パンク・バッテリー対応を年中無休で出動します。'
    + '車種（乗用車またはトラックのトン数）、場所（道路名・高速道路の方向・最寄りICやキロ標識）、状況をお知らせください。'
    + '出動費と作業費は現場でドライバーと相談のうえ確定します（夜間・休日・高速本線・悪天候は割増）。'
    + '電話 1599-4984 | 010-4949-1079（SMS可）| 010-8753-4982（会長）。'
    + '\n下のSMSボタンを押すと、内容と位置が韓国語で配車担当に届きます。'},
  vi: {code: 'vi-VN', label: '베트남어(Tiếng Việt)', text:
    'Xin chào, đây là Rekka Yeondae, dịch vụ cứu hộ và kéo xe hạng nặng 24/24 trên toàn Hàn Quốc.'
    + ' Chúng tôi xử lý từ xe con đến xe tải lớn và xe đặc chủng: kéo xe, cứu hộ tai nạn, sửa chữa lưu động, xử lý lốp và ắc quy, mọi nơi tại Hàn Quốc, 24/7/365.'
    + ' Vui lòng cho biết loại xe (xe con hoặc tải trọng xe tải), vị trí (tên đường, hướng cao tốc, IC hoặc cột km gần nhất) và tình trạng.'
    + ' Phí điều xe và phí công việc được thỏa thuận tại hiện trường với tài xế (phụ thu ban đêm, cuối tuần và ngày lễ, làn khẩn cấp trên cao tốc, thời tiết xấu).'
    + ' Điện thoại 1599-4984 | 010-4949-1079 (có thể nhắn tin) | 010-8753-4982 (chủ tịch).'
    + '\nBấm nút SMS bên dưới: nội dung và vị trí của bạn sẽ được gửi bằng tiếng Hàn đến bộ phận điều xe.'}
};
function detectLang(t) {
  var s = String(t || '');
  if (!s.trim()) return '';
  if (/[\uac00-\ud7a3\u1100-\u11ff]/.test(s)) return '';
  if (/[\u1ea0-\u1ef9]/.test(s) || /[ăâđêôơưĂÂĐÊÔƠƯ]/.test(s)) return 'vi';
  if (/[\u3040-\u309f\u30a0-\u30ff]/.test(s)) return 'ja';
  if (/[\u4e00-\u9fff]/.test(s)) return 'zh';
  var letters = (s.match(/[A-Za-z]/g) || []).length;
  if (letters >= 2) return 'en';
  return '';
}
function rkForeignLang(t) {
  var s = String(t || '');
  if (!s.trim()) return '';
  var hang = (s.match(/[\uac00-\ud7a3]/g) || []).length;
  var kana = (s.match(/[\u3040-\u309f\u30a0-\u30ff]/g) || []).length;
  var cjk = (s.match(/[\u4e00-\u9fff]/g) || []).length;
  var viet = (s.match(/[\u1ea0-\u1ef9\u0103\u00e2\u0111\u00ea\u00f4\u01a1\u01b0\u0102\u00c2\u0110\u00ca\u00d4\u01a0\u01af]/g) || []).length;
  var lat = (s.match(/[A-Za-z]/g) || []).length;
  var letters = lat + cjk + kana + viet;
  if (hang === 0) {
    if (kana >= 1) return 'ja';
    if (viet >= 1) return 'vi';
    if (cjk >= 1) return 'zh';
    if (lat >= 2) return 'en';
    return '';
  }
  /* 한글과 외국어가 섞인 경우 — 한글 두 배 이상이면 한국어 문의로 둔다 */
  if (letters >= 4 && hang * 2 < letters) {
    if (viet >= 2) return 'vi';
    if (kana >= 2) return 'ja';
    if (cjk >= 2) return 'zh';
    if (lat >= 3) return 'en';
  }
  return '';
}
function rkBizForeign(low) {
  return /truck|lorry|trailer|bus|van|car|suv|tow|wrecker|recovery|crane|broke|breakdown|broken|accident|crash|battery|tire|tyre|flat|puncture|highway|expressway|freeway|roadside|engine|stuck|flood|fuel|cost|price|fee|charge|ton|truck|\u62d6\u8f66|\u8d27\u8f66|\u5361\u8f66|\u6545\u969c|\u4e8b\u6545|\u6551\u63f4|\u9ad8\u901f|\u8f6e\u80ce|\u7535\u74f6|\u8d39\u7528|\u4ef7\u683c|\u30ec\u30c3\u30ab\u30fc|\u30c8\u30e9\u30c3\u30af|\u6545\u969c|\u4e8b\u6545|\u6551\u52a9|\u30bf\u30a4\u30e4|\u30d0\u30c3\u30c6\u30ea\u30fc|\u6599\u91d1|\u8cbb\u7528|xe|k\u00e9o|c\u1ee9u h\u1ed9|h\u1ecfng|tai n\u1ea1n|cao t\u1ed1c|l\u1ed1p|\u1eafc quy|gi\u00e1|ph\u00ed/i.test(String(low || ''));
}
var RK_KO_SUB = {
  en: '영어 고객에게 안내: 전국 24시간 렉카·긴급출동(견인·사고구난·출장정비·타이어·배터리). 차종(톤수)·위치(도로명·IC)·상황을 접수하고, 출동·작업비는 현장에서 기사와 협의(야간·휴일·고속도로 본선·악천후 할증). 접수 1599-4984 · 010-4949-1079.',
  zh: '중국어 고객에게 안내: 전국 24시간 견인·구난·출장정비·타이어·배터리. 차종(톤수)·위치(도로명·IC)·상황 접수, 요금은 현장에서 기사와 협의(야간·휴일·고속도로 본선·악천후 할증). 접수 1599-4984 · 010-4949-1079.',
  ja: '일본어 고객에게 안내: 전국 24시간 렉카·긴급출동(견인·사고구난·출장정비·타이어·배터리). 차종(톤수)·위치(도로명·IC)·상황 접수, 요금은 현장에서 기사와 협의(야간·휴일·고속도로 본선·악천후 할증). 접수 1599-4984 · 010-4949-1079.',
  vi: '베트남어 고객에게 안내: 전국 24시간 견인·구난·출장정비·타이어·배터리. 차종(톤수)·위치(도로명·IC)·상황 접수, 요금은 현장에서 기사와 협의(야간·휴일·고속도로 본선·악천후 할증). 접수 1599-4984 · 010-4949-1079.'
};
var RK_GLOSS = {
  en: [['broke down', '고장', 'bad'], ['breakdown', '고장', 'bad'], ['broken', '고장', 'bad'], ['accident', '사고', 'bad'], ['crash', '사고', 'bad'], ['collision', '충돌', 'bad'],
    ['heavy truck', '대형 화물차', 'veh'], ['truck', '화물차', 'veh'], ['lorry', '화물차', 'veh'], ['trailer', '트레일러', 'veh'], ['bus', '버스', 'veh'], ['van', '승합차', 'veh'], ['suv', 'SUV', 'veh'], ['car', '승용차', 'veh'],
    ['towing', '견인', 'act'], ['tow', '견인', 'act'], ['wrecker', '렉카', 'act'], ['recovery', '구난', 'act'], ['crane', '크레인', 'act'], ['winch', '윈치', 'act'],
    ['highway', '고속도로', 'place'], ['expressway', '고속도로', 'place'], ['freeway', '고속도로', 'place'], ['parking', '주차장', 'place'], ['road', '도로', 'place'], ['roadside', '도로변', 'place'],
    ['flat tire', '타이어 펑크', 'bad'], ['puncture', '타이어 펑크', 'bad'], ['tire', '타이어', 'bad'], ['tyre', '타이어', 'bad'], ['battery', '배터리', 'bad'],
    ['10 ton', '10톤', 'ton'], ['5 ton', '5톤', 'ton'], ['5ton', '5톤', 'ton'], ['1 ton', '1톤', 'ton'], ['ton', '톤', 'ton'],
    ['stuck', '빠짐', 'bad'], ['flood', '침수', 'bad'], ['engine', '엔진', 'bad'], ['lock', '잠금', 'bad'], ['out of fuel', '연료 없음', 'bad'], ['fuel', '연료', 'bad'],
    ['cost', '요금', 'money'], ['price', '요금', 'money'], ['fee', '요금', 'money'], ['charge', '요금', 'money'], ['how much', '요금', 'money'], ['dispatch', '출동', 'act'], ['help', '도움 요청', 'act']],
  zh: [['拖车', '견인', 'act'], ['救援', '구난', 'act'], ['货车', '화물차', 'veh'], ['卡车', '화물차', 'veh'], ['轿车', '승용차', 'veh'], ['大巴', '버스', 'veh'], ['公交', '버스', 'veh'],
    ['故障', '고장', 'bad'], ['事故', '사고', 'bad'], ['爆胎', '타이어 펑크', 'bad'], ['轮胎', '타이어', 'bad'], ['电瓶', '배터리', 'bad'], ['电池', '배터리', 'bad'],
    ['高速', '고속도로', 'place'], ['服务区', '휴게소', 'place'], ['停车', '주차장', 'place'], ['费用', '요금', 'money'], ['价格', '요금', 'money'], ['多少钱', '요금', 'money'], ['吨', '톤', 'ton'], ['吊车', '크레인', 'act']],
  ja: [['レッカー', '견인', 'act'], ['救援', '구난', 'act'], ['トラック', '화물차', 'veh'], ['乗用車', '승용차', 'veh'], ['バス', '버스', 'veh'],
    ['故障', '고장', 'bad'], ['事故', '사고', 'bad'], ['パンク', '타이어 펑크', 'bad'], ['タイヤ', '타이어', 'bad'], ['バッテリー', '배터리', 'bad'], ['バッテリ', '배터리', 'bad'],
    ['高速', '고속도로', 'place'], ['サービスエリア', '휴게소', 'place'], ['駐車', '주차장', 'place'], ['料金', '요금', 'money'], ['費用', '요금', 'money'], ['いくら', '요금', 'money'], ['トン', '톤', 'ton'], ['クレーン', '크레인', 'act']],
  vi: [['kéo xe', '견인', 'act'], ['cứu hộ', '구난', 'act'], ['xe tải', '화물차', 'veh'], ['xe con', '승용차', 'veh'], ['xe khách', '버스', 'veh'],
    ['hỏng', '고장', 'bad'], ['tai nạn', '사고', 'bad'], ['nổ lốp', '타이어 펑크', 'bad'], ['lốp', '타이어', 'bad'], ['ắc quy', '배터리', 'bad'],
    ['cao tốc', '고속도로', 'place'], ['trạm dừng', '휴게소', 'place'], ['đỗ xe', '주차장', 'place'], ['giá', '요금', 'money'], ['phí', '요금', 'money'], ['bao nhiêu', '요금', 'money'], ['tấn', '톤', 'ton'], ['cần cẩu', '크레인', 'act']]
};
function rkKoGloss(lang, text) {
  var map = RK_GLOSS[lang] || RK_GLOSS.en;
  var low = String(text || '').toLowerCase();
  var best = {};
  for (var i = 0; i < map.length; i++) {
    var at = low.indexOf(map[i][0]);
    if (at < 0) continue;
    var cat = map[i][2];
    if (!best[cat] || at < best[cat].at) best[cat] = {at: at, ko: map[i][1]};
  }
  if (!best.veh && !best.place && !best.bad && !best.act && !best.money) return '외국어 문의 — 원문 확인 필요';
  var bits = [];
  if (best.veh) bits.push(best.veh.ko + (best.ton ? ' ' + best.ton.ko : ''));
  if (best.place) bits.push(best.place.ko + '에서');
  if (best.bad) bits.push(best.bad.ko);
  if (best.act) bits.push(best.act.ko);
  if (best.money) bits.push('요금');
  return bits.join(' ') + ' 문의';
}
var rkTrCache = {};
function rkTrNorm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
function rkTrKey(s) { return 'k:' + rkTrNorm(s).slice(0, 180); }
function rkTrCached(s) { return rkTrCache[rkTrKey(s)] || ''; }
function rkKoKnown(text, lang) {
  var hit = rkTrCached(text);
  if (hit) return hit;
  return rkKoGloss(lang || 'en', text);
}
function rkTrTimeout(ms) {
  return new Promise(function (ok, no) { setTimeout(function () { no(new Error('timeout')); }, ms); });
}
function rkTranslateToForeign(src, toLang, cb) {
  var q = String(src || '').trim();
  if (!q) { if (cb) cb(''); return; }
  var tl = (toLang === 'zh' ? 'zh-CN' : (toLang || 'en'));
  var pair = 'ko|' + tl;
  var gu = 'https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=ko&tl=' + tl + '&q=' + encodeURIComponent(q.slice(0, 350));
  var mm = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(q.slice(0, 350)) + '&langpair=' + pair;
  function fromGT() {
    return Promise.race([fetch(gu, {cache: 'no-store'}).then(function (r) { return r.json(); }).then(function (j) {
      var t = ((j && j[0]) || []).map(function (x) { return (x && x[0]) || ''; }).join('');
      if (!t) throw new Error('bad');
      return t;
    }), rkTrTimeout(2500)]);
  }
  function fromMM() {
    return Promise.race([fetch(mm, {cache: 'no-store'}).then(function (r) { return r.json(); }).then(function (j) {
      var t = j && j.responseData && j.responseData.translatedText;
      if (!t || /MYMEMORY WARNING|QUERY LENGTH LIMIT|INVALID/i.test(t)) throw new Error('bad');
      return t;
    }), rkTrTimeout(2500)]);
  }
  fromGT().catch(fromMM).then(function (t) { if (cb) cb(String(t || '').trim()); }).catch(function () { if (cb) cb(''); });
}
function rkSpeakLang(txt, bcp) {
  try {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(String(txt || ''));
    u.lang = bcp || 'en-US';
    u.rate = 0.96;
    try { u.volume = rkGetVoiceVol(); } catch(eVv) {}
    window.speechSynthesis.speak(u);
  } catch (e) {}
}
function rkKoToForeignCmd(raw) {
  var s = String(raw || '').trim();
  if (!/(영어|중국어|일본어|베트남어)(?:로|루)?\s*(?:번역|통역|바꿔|바꾸|말해|읽어|해\s*줘|해줘)/.test(s)
      && !/(?:번역|통역)\s*(?:해\s*줘|해줘|부탁)/.test(s)) return false;
  var lang = 'en', label = ' 영어', bcp = 'en-US';
  if (/중국어/.test(s)) { lang = 'zh'; label = ' 중국어'; bcp = 'zh-CN'; }
  else if (/일본어/.test(s)) { lang = 'ja'; label = ' 일본어'; bcp = 'ja-JP'; }
  else if (/베트남어/.test(s)) { lang = 'vi'; label = ' 베트남어'; bcp = 'vi-VN'; }
  var body = s
    .replace(/(?:이거|이\s*말|이\s*문장|지금\s*말|방금\s*말)?\s*(?:영어|중국어|일본어|베트남어)(?:로|루)?\s*(?:번역|통역|바꿔|바꾸|말해|읽어)?(?:\s*해\s*줘|\s*해줘|\s*줘|\s*주세요|\s*좀|\s*해)?/g, ' ')
    .replace(/(?:번역|통역)(?:\s*해\s*줘|\s*해줘|\s*부탁|\s*줘|\s*주세요)?/g, ' ')
    .replace(/\s+/g, ' ').trim();
  if (!body || body.length < 2) {
    addBub('ai', label + '로 번역할 한국어 문장을 함께 말씀하거나 입력해 주세요.\n예) "10분 뒤 도착합니다 영어로 번역해줘"');
    say('번역할 문장을 함께 말씀해 주세요.');
    return true;
  }
  var bub = addBub('ai', ' ' + label + ' 번역 중…\n• 원문: ' + body);
  rkTranslateToForeign(body, lang, function (tr) {
    if (!tr) {
      if (bub) bub.textContent = ' 번역 연결이 잠시 원활하지 않습니다. 다시 한 번 시도해 주세요.';
      return;
    }
    if (bub) {
      bub.innerHTML = '';
      var hdr = document.createElement('div');
      hdr.style.cssText = 'font-size:12px;font-weight:900;color:#1d4ed8;margin-bottom:4px;';
      hdr.textContent = label + ' 번역 완료';
      var out = document.createElement('div');
      out.style.cssText = 'font-size:15px;font-weight:800;color:#0f172a;line-height:1.45;margin-bottom:6px;';
      out.textContent = tr;
      var org = document.createElement('div');
      org.style.cssText = 'font-size:12px;color:#475569;border-top:1px dashed #cbd5e1;padding-top:5px;margin-bottom:8px;';
      org.textContent = ' 원문: ' + body;
      var row = document.createElement('div');
      row.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;';
      var b1 = document.createElement('button');
      b1.type = 'button';
      b1.textContent = ' 원어 읽어주기';
      b1.style.cssText = 'padding:6px 10px;border:none;border-radius:8px;background:#1d4ed8;color:#fff;font-family:inherit;font-size:12px;font-weight:800;cursor:pointer;';
      b1.onclick = function () { rkSpeakLang(tr, bcp); };
      var b2 = document.createElement('button');
      b2.type = 'button';
      b2.textContent = ' 복사';
      b2.style.cssText = 'padding:6px 10px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-family:inherit;font-size:12px;font-weight:800;cursor:pointer;';
      b2.onclick = function () {
        try { navigator.clipboard.writeText(tr); b2.textContent = ' 복사됨'; setTimeout(function () { b2.textContent = ' 복사'; }, 1400); } catch (e) {}
      };
      var b3 = document.createElement('a');
      b3.href = 'sms:?body=' + encodeURIComponent(tr);
      b3.textContent = ' 문자로 보내기';
      b3.style.cssText = 'padding:6px 10px;border:none;border-radius:8px;background:#0f766e;color:#fff;font-family:inherit;font-size:12px;font-weight:800;text-decoration:none;display:inline-flex;align-items:center;';
      row.appendChild(b1); row.appendChild(b2); row.appendChild(b3);
      bub.appendChild(hdr); bub.appendChild(out); bub.appendChild(org); bub.appendChild(row);
    }
    rkSpeakLang(tr, bcp);
  });
  return true;
}
function rkTranslate(text, lang, cb) {
  var src = rkTrNorm(text);
  if (!src) { if (cb) cb(''); return; }
  var hit = rkTrCached(src);
  if (hit) { if (cb) cb(hit); return; }
  var done = false;
  function fin(v, how) {
    if (done) return;
    done = true;
    var out = rkTrNorm(v) || rkKoGloss(lang || 'en', src);
    rkTrCache[rkTrKey(src)] = out;
    window._lastKoTr = {src: src, ko: out, lang: lang || 'en', how: how || 'dict', at: Date.now()};
    if (cb) cb(out);
  }
  var pair = {en: 'en|ko', zh: 'zh-CN|ko', ja: 'ja|ko', vi: 'vi|ko'};
  var mm = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(src.slice(0, 300))
    + '&langpair=' + (pair[lang] || 'en|ko');
  function fromMM() {
    return Promise.race([fetch(mm, {cache: 'no-store'}).then(function (r) { return r.json(); }).then(function (j) {
      var t = j && j.responseData && j.responseData.translatedText;
      if (!t || /MYMEMORY WARNING|QUERY LENGTH LIMIT|INVALID/i.test(t)) throw new Error('bad');
      return t;
    }), rkTrTimeout(2200)]);
  }
  function fromGT() {
    var gu = 'https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=' + (lang === 'zh' ? 'zh-CN' : lang)
      + '&tl=ko&q=' + encodeURIComponent(src.slice(0, 300));
    return Promise.race([fetch(gu, {cache: 'no-store'}).then(function (r) { return r.json(); }).then(function (j) {
      var t = ((j && j[0]) || []).map(function (x) { return (x && x[0]) || ''; }).join('');
      if (!t) throw new Error('bad');
      return t;
    }), rkTrTimeout(2200)]);
  }
  try {
    fromMM().catch(fromGT).then(function (t) { fin(t, 'api'); }).catch(function () { fin('', 'dict'); });
  } catch (e) { fin('', 'dict'); }
}
function rkSubMake(label, text, cls) {
  var d = document.createElement('div');
  d.className = 'rk-sub rk-sub-' + (cls || 'q');
  var tag = document.createElement('span');
  tag.className = 'rk-sub-tag';
  tag.textContent = label;
  var tx = document.createElement('span');
  tx.className = 'rk-sub-tx';
  tx.textContent = text || '';
  d.appendChild(tag);
  d.appendChild(tx);
  return d;
}
function rkSubSet(bub, ko) {
  var tx = bub && bub.querySelector ? bub.querySelector('.rk-sub .rk-sub-tx') : null;
  if (tx) tx.textContent = ko || '';
}
function rkAskSub(bub, text, lang) {
  if (!bub) return;
  bub.appendChild(rkSubMake(' 한국어 번역', '번역 중…', 'q'));
  rkTranslate(text, lang, function (ko) {
    rkSubSet(bub, ko);
    var log = document.getElementById('v-log');
    if (log) scrollBubIntoRead(log, bub);
  });
}
function rkReplySub(bub, lang) {
  if (!bub) return;
  var ko = RK_KO_SUB[lang] || '';
  if (!ko) return;
  var d = rkSubMake(' 한국어 자막', ko, 'a');
  var anchor = bub.querySelector ? bub.querySelector('.ph-form, .bub-acts') : null;
  if (anchor) bub.insertBefore(d, anchor); else bub.appendChild(d);
  window._lastKoSub = ko;
}
function foreignBody(orig, langLabel, lang) {
  var t = '[렉카연대 외국인 접수 | ' + langLabel + ']\n';
  t += '• 원문: ' + String(orig || '').replace(/\n/g, ' ') + '\n';
  var ko = rkKoKnown(orig, lang);
  if (ko) t += '• 한국어 번역: ' + String(ko).replace(/\n/g, ' ') + '\n';
  if (window._lastKoSub) t += '• 답변 한국어 자막: ' + String(window._lastKoSub).replace(/\n/g, ' ') + '\n';
  t += infoBlock() + '\n';
  t += '• 요금: 출장비용 | 작업비 모두 현장 확인 후 출동 기사와 사전 협의\n';
  t += '• 접수: 1599-4984 | 010-4949-1079 | 010-8753-4982';
  return t;
}
function replyForeign(orig, lang) {
  var L = LANGS[lang];
  if (!L) { replyVersatile(orig); return; }
  var text = L.text;
  var bub = addBub('ai', text);
  rkReplySub(bub, lang);   /* v36 — 답변 아래 ' 한국어 자막' */
  var btn = appendSmsAction(bub, '01049491079', ' 010-4949-1079', foreignBody(orig, L.label, lang));
  /* 누를 때 위치를 먼저 확인해 좌표 | 지도 링크까지 한국어 본문에 담아 보낸다 */
  if (btn && btn.addEventListener) {
    btn.addEventListener('click', function (ev) {
      ev.preventDefault();
      var done = false;
      var go = function () {
        if (done) return;
        done = true;
        setToast('');
        window.location.href = 'sms:01049491079?body=' + encodeURIComponent(foreignBody(orig, L.label, lang));
      };
      if (lastLat && lastLng) { go(); return; }
      setToast(' 위치를 확인한 뒤 문자 앱으로 넘어갑니다…');
      findMyLocation(function () { go(); });
      setTimeout(go, 9000);
    });
  }
  say(text, L.code);
}
function highlightSms(ms) {
  var all = document.querySelectorAll('.bub-sms');
  if (!all.length) return;
  var b = all[all.length - 1];
  b.classList.add('attn');
  setTimeout(function () { b.classList.remove('attn'); }, ms || 6000);
}
function addBubLoc(lat, lng, acc) {
  var log = document.getElementById('v-log');
  if (!log) return;
  var d = document.createElement('div');
  d.className = 'bub ai rk-map-bub';
  appendBubX(d);
  var head = document.createElement('div');
  var initPlace = (typeof lastPlace !== 'undefined' && lastPlace) ? String(lastPlace).trim() : '';
  head.textContent = (initPlace ? (' 현재 위치: ' + initPlace) : ' 현재 위치를 확인하고 있습니다…')
    + (acc ? ' (정확도 약 ' + acc + 'm)' : '')
    + '\n연결 시각: ' + timeContext().label + '\n' + LIFE_TAIL;
  d.appendChild(head);
  if (!initPlace && lat && lng) {
    fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=' + encodeURIComponent(lat) + '&lon=' + encodeURIComponent(lng) + '&accept-language=ko')
      .then(function (r) { return r.json(); })
      .then(function (gj) {
        var ad = (gj && gj.address) || {};
        var parts = [ad.province || ad.city || '', ad.borough || ad.county || ad.city_district || '', ad.quarter || ad.suburb || ad.neighbourhood || ad.village || ad.town || '', ad.road || ''].filter(Boolean);
        var resAddr = parts.length ? parts.join(' ') : (gj && gj.display_name ? String(gj.display_name).split(',').slice(0, 3).reverse().join(' ').trim() : '');
        if (resAddr) {
          try { lastPlace = resAddr; } catch (eP) {}
          head.textContent = ' 현재 위치: ' + resAddr + (acc ? ' (정확도 약 ' + acc + 'm)' : '') + '\n연결 시각: ' + timeContext().label + '\n' + LIFE_TAIL;
        }
      }).catch(function () {});
  }
  var wxLine = document.createElement('div');
  wxLine.className = 'wx-line';
  wxLine.textContent = wxText() ? ('기상: ' + wxText() + (wxNow.bad ? ' (악천후 할증 대상)' : '')) : '기상 확인 중…';
  d.appendChild(wxLine);
  fetchWeather(lat, lng);
  var row = document.createElement('div');
  row.style.marginTop = '4px';
  if (lat && lng) {
    var nLatL = Number(lat), nLngL = Number(lng);
    if (!isNaN(nLatL) && !isNaN(nLngL)) {
      var ifrL = document.createElement('iframe');
      var dL = 0.0045;
      ifrL.src = 'https://www.openstreetmap.org/export/embed.html?bbox='
        + (nLngL - dL).toFixed(5) + '%2C' + (nLatL - dL).toFixed(5) + '%2C'
        + (nLngL + dL).toFixed(5) + '%2C' + (nLatL + dL).toFixed(5)
        + '&layer=mapnik&marker=' + nLatL.toFixed(5) + '%2C' + nLngL.toFixed(5);
      ifrL.style.cssText = 'width:100%;height:clamp(180px, 27dvh, 250px);border:1px solid #cbd5e1;border-radius:12px;margin:8px 0;display:block;background:#e2e8f0;';
      ifrL.loading = 'lazy';
      ifrL.title = '현재 위치 지도';
      d.appendChild(ifrL);
    }
  }
  var k = document.createElement('a');
  k.href = 'https://map.kakao.com/link/map/내위치,' + lat + ',' + lng;
  k.target = '_blank';
  k.rel = 'noopener';
  k.textContent = '카카오맵 바로 보기';
  var n = document.createElement('a');
  n.href = 'https://map.naver.com/?lng=' + lng + '&lat=' + lat + '&title=내위치';
  n.target = '_blank';
  n.rel = 'noopener';
  n.textContent = '네이버지도 바로 보기';
  row.appendChild(document.createTextNode(' '));
  row.appendChild(n);
  row.appendChild(document.createTextNode(' | '));
  row.appendChild(k);
  d.appendChild(row);
  /* 액션 줄 — 위치 전송 | 내 위치 복사 (본인 카톡·메모에 바로 붙여 넣게) */
  var acts = document.createElement('div');
  acts.className = 'loc-acts';
  var send = document.createElement('button');
  send.type = 'button';
  send.className = 'bub-sms loc-send';
  send.setAttribute('aria-label', '010-4949-1079 상황실로 내 위치 전송');
  send.innerHTML = '<span class="ls-tel">010-4949-1079</span><span class="ls-sub">상황실로 내위치 전송</span>';
  send.onclick = function () { sendSmsNow(); };
  var two = document.createElement('div');
  two.className = 'loc-two';
  var copy = document.createElement('button');
  copy.type = 'button';
  copy.className = 'bub-copy-loc';
  copy.textContent = ' 위치 복사';
  copy.onclick = function () {
    copyText(locCopyText(lat, lng, acc), function (ok) {
      copy.textContent = ok ? '복사 완료 ' : '길게 눌러 복사';
      copy.classList.toggle('done', !!ok);
      setToast(ok ? '내 위치와 지도 링크를 복사했어요.' : '복사가 안 되면 길게 눌러 복사해 주세요.');
      setTimeout(function () { copy.textContent = ' 위치 복사'; copy.classList.remove('done'); setToast(''); }, 2200);
    });
  };
  acts.appendChild(send);
  /* v279 — 상황실 전송 바로 아래 직접 입력·연락처 위치 전송 박스 */
  var dirBox = document.createElement('div');
  dirBox.style.cssText = 'display:flex;gap:6px;width:100%;margin-top:6px;';
  var dirInp = document.createElement('input');
  dirInp.type = 'search';
  dirInp.autocomplete = 'off';
  dirInp.name = 'rk_loc_recipient_' + Date.now();
  dirInp.placeholder = '이름(홍길동) · 번호 입력';
  dirInp.setAttribute('aria-label', '위치 보낼 이름 또는 전화번호 직접 입력');
  dirInp.style.cssText = 'flex:1;min-width:0;padding:9px 11px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:13px;font-weight:700;background:#fff;color:#0f172a;';
  var dirBtn = document.createElement('button');
  dirBtn.type = 'button';
  dirBtn.textContent = ' 보내기';
  dirBtn.style.cssText = 'padding:9px 12px;border:none;border-radius:10px;background:#db2777;color:#fff;font-size:13px;font-weight:800;white-space:nowrap;cursor:pointer;';
  var doDirSend = function () {
    var q = String(dirInp.value || '').trim();
    var body = locCopyText(lat, lng, acc);
    if (!q) {
      if (typeof openSmsTo === 'function') openSmsTo(body);
      else try { window.location.href = 'sms:?body=' + encodeURIComponent(body); } catch (e0) {}
      return;
    }
    var digits = q.replace(/[^0-9]/g, '');
    if (digits.length >= 8) {
      try { window.location.href = 'sms:' + digits + '?body=' + encodeURIComponent(body); } catch (e1) {}
      return;
    }
    var found = null;
    try {
      if (typeof rkContactFind === 'function') {
        var arr = rkContactFind(q);
        if (arr && arr.length) found = arr[0];
      }
    } catch (eCf) {}
    if (found && (found.tel || found.phone)) {
      var tel = String(found.tel || found.phone).replace(/[^0-9]/g, '');
      if (tel) {
        try { window.location.href = 'sms:' + tel + '?body=' + encodeURIComponent(body); } catch (e2) {}
        return;
      }
    }
    if (typeof openSmsTo === 'function') openSmsTo(body);
    else try { window.location.href = 'sms:?body=' + encodeURIComponent(body); } catch (e3) {}
  };
  dirBtn.onclick = doDirSend;
  dirInp.onkeydown = function (ev) { if (ev && ev.key === 'Enter') { ev.preventDefault(); doDirSend(); } };
  dirBox.appendChild(dirInp);
  dirBox.appendChild(dirBtn);
  acts.appendChild(dirBox);
  two.appendChild(copy);
  /* 지인·가족·회사 동료에게 카톡·문자로 바로 공유 */
  var share = document.createElement('button');
  share.type = 'button';
  share.className = 'bub-copy-loc bub-share-loc';
  share.textContent = ' 위치 공유';
  share.onclick = function () {
    var body = locCopyText(lat, lng, acc);
    function fallback() {
      copyText(body, function (ok) {
        setToast(ok ? '공유를 지원하지 않아 복사했어요. 카톡 | 문자에 붙여넣어 주세요.' : '공유 창을 열지 못했어요. 위치 복사를 눌러 주세요.');
      });
    }
    if (window.navigator && navigator.share) {
      try {
        navigator.share({title: '렉카연대 내 위치', text: body}).then(function () {
          setToast('공유 창으로 내 위치를 넘겼어요.');
        }).catch(function (err) {
          if (err && (err.name === 'AbortError' || err.name === 'NotAllowedError')) return;
          fallback();
        });
        return;
      } catch (e) { fallback(); return; }
    }
    fallback();
  };
  two.appendChild(share);
  acts.appendChild(two);
  d.appendChild(acts);
  var note = document.createElement('div');
  note.style.marginTop = '4px';
  note.style.fontSize = '11px';
  note.style.color = 'var(--muted)';
  note.textContent = '문자 앱이 열리면 그대로 보내기만 누르시면 됩니다. 위치 복사는 본인 카톡 | 메모에 붙여 넣을 수 있어요.';
  d.appendChild(note);
  appendBubX(d);
  log.appendChild(d);
  while (log.children.length > 14) log.removeChild(log.firstChild);
  scrollBubIntoRead(log, d);
}
function locCopyText(lat, lng, acc) {
  var t = ' 내 위치\n';
  t += '위도 ' + lat + ' | 경도 ' + lng + (acc ? ' | 정확도 약 ' + acc + 'm' : '') + '\n';
  t += '연결 시각: ' + timeContext().label + '\n';
  t += ' 네이버지도 바로 보기: https://map.naver.com/?lng=' + lng + '&lat=' + lat + '&title=내위치\n';
  t += ' 카카오맵 바로 보기: https://map.kakao.com/link/map/내위치,' + lat + ',' + lng + '\n';
  t += '— 렉카연대 24시 긴급출동 | 1599-4984 | 010-4949-1079';
  return t;
}
var koVoiceList = [];
function refreshKoVoices() {
  try {
    var all = window.speechSynthesis.getVoices() || [];
    koVoiceList = all.filter(function (v) { return /^ko([-_]|$)/i.test(String(v.lang || '')); });
  } catch (e) { koVoiceList = []; }
  return koVoiceList;
}
function pickKoVoice() {
  try {
    var ko = refreshKoVoices();
    if (!ko.length) return null;
    var good = [/google\s*한국/i, /한국의/, /google\s*korean/i, /natural/i, /neural/i,
                /wavenet/i, /online/i, /sunhi/i, /yuna/i, /sora/i, /heami/i, /jina/i,
                /jiyoung/i, /ji-?young/i, /female/i, /여성/i, /soft/i, /warm/i, /bright/i];
    for (var g = 0; g < good.length; g++) {
      for (var i = 0; i < ko.length; i++) { if (good[g].test(ko[i].name)) return ko[i]; }
    }
    /* 네트워크(고품질) 음성 */
    for (var n = 0; n < ko.length; n++) { if (ko[n].localService === false) return ko[n]; }
    /* 남성 | 기계음은 뒤로 */
    var bad = [/injoon/i, /hyunsu/i, /male/i, /남성/i, /compact/i, /espeak/i, /robot/i];
    for (var m = 0; m < ko.length; m++) {
      var isBad = false;
      for (var b = 0; b < bad.length; b++) { if (bad[b].test(ko[m].name)) { isBad = true; break; } }
      if (!isBad) return ko[m];
    }
    return ko[0];
  } catch (e) { return null; }
}
function pickVoice(prefix) {
  try {
    var all = window.speechSynthesis.getVoices() || [];
    var pre = String(prefix || 'ko').toLowerCase();
    var list = all.filter(function (v) { return String(v.lang || '').toLowerCase().indexOf(pre) === 0; });
    if (!list.length) return null;
    var hints = [/female/i, /woman/i, /xiaoxiao/i, /xiaoyi/i, /nanami/i, /ayumi/i, /haruka/i,
                 /kyoko/i, /samantha/i, /victoria/i, /karen/i, /moira/i, /tessa/i, /zira/i,
                 /aria/i, /jenny/i, /lien/i, /mai/i, /linh/i, /hoa/i, /google/i];
    for (var h = 0; h < hints.length; h++) {
      for (var i = 0; i < list.length; i++) { if (hints[h].test(list[i].name)) return list[i]; }
    }
    return list[0];
  } catch (e) { return null; }
}
var MONEY_DIGIT_KO = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
var MONEY_UNIT_KO = {'십': 10, '백': 100, '천': 1000, '만': 10000, '억': 100000000, '조': 1000000000000};
function koReadThousands(n) {
  var names = ['천', '백', '십', ''];
  var s = String(n), out = '', i, d;
  while (s.length < 4) s = '0' + s;
  for (i = 0; i < 4; i++) {
    d = Number(s.charAt(i));
    if (!d) continue;
    if (d === 1 && i < 3) out += names[i];          /* 일천 | 일백 | 일십 → 천 | 백 | 십 */
    else out += MONEY_DIGIT_KO[d] + names[i];
  }
  return out;
}
function koReadMoney(n) {
  var num = Math.floor(Number(n));
  var names = ['', '만', '억', '조'], parts = [], gi = 0, g;
  if (!(num > 0)) return '영';
  while (num > 0 && gi < names.length) {
    g = num % 10000;
    if (g) {
      if (gi === 0) parts.unshift(koReadThousands(g));
      else if (g === 1) parts.unshift(gi === 1 ? '만' : '일' + names[gi]);   /* 만 원 | 일억 | 일조 */
      else parts.unshift(koReadThousands(g) + names[gi]);
    }
    num = Math.floor(num / 10000);
    gi += 1;
  }
  return parts.join(' ');
}
function parseMoneyExpr(expr) {
  var blocks = String(expr).replace(/^\s+|\s+$/g, '').split(/\s+/);
  var total = 0, k, b, m, used, sub, mult, j, re;
  if (!blocks.length || !blocks[0]) return NaN;
  for (k = 0; k < blocks.length; k++) {
    b = blocks[k];
    if (!/^[0-9,.십백천만억조]+$/.test(b)) return NaN;
    /* 띄어 쓴 앞 덩어리에 만 | 억 같은 단위가 없으면 금액이 아니다 ('1 2 3원') */
    if (k > 0 && !/[십백천만억조]/.test(blocks[k - 1])) return NaN;
    re = /([0-9]{1,3}(?:,[0-9]{3})+(?:\.[0-9]+)?|[0-9]+(?:\.[0-9]+)?)([십백천만억조]*)/g;
    used = 0; sub = 0;
    while ((m = re.exec(b))) {
      used += m[0].length;
      mult = 1;
      for (j = 0; j < m[2].length; j++) mult *= MONEY_UNIT_KO[m[2].charAt(j)];
      sub += parseFloat(m[1].replace(/,/g, '')) * mult;
    }
    if (used !== b.length) return NaN;
    total += sub;
  }
  return total;
}
function formatMoneyForSpeech(text) {
  var U = '십백천만억조';
  var N = '[0-9](?:[0-9,]*[0-9])?(?:\\.[0-9]+)?';
  var out = String(text == null ? '' : text);
  /* '10만~20만원'처럼 원 없이 범위 앞에 붙은 금액 (먼저 처리해야 뒤 금액이 한글이 되기 전에 잡힌다) */
  var range = new RegExp(N + '(?:[' + U + '](?:\\s*' + N + '[' + U + ']*)*)\\s*(?=[~～\\-]\\s*[0-9])', 'g');
  out = out.replace(range, function (all) {
    var v = parseMoneyExpr(all.replace(/\s+$/, ''));
    if (!(v >= 0) || v > 1e16) return all;
    return koReadMoney(v) + ' 원';
  });
  /* 154,400원 | 5만원 | 15만 4,400원 | 1억 2,000만원 | 1.5만원 | 2만5천원 */
  var main = new RegExp(N + '(?:[' + U + '](?:\\s*' + N + '[' + U + ']*)*)?\\s*원', 'g');
  out = out.replace(main, function (all) {
    var v = parseMoneyExpr(all.replace(/\s*원$/, ''));
    if (!(v >= 0) || v > 1e16) return all;
    return koReadMoney(v) + ' 원';
  });
  /* 안전망: 어떤 형태든 숫자+원이 남아 있으면 숫자만이라도 한글로 (숫자 0개 보장) */
  var loose = new RegExp('[0-9][0-9,.\\s' + U + ']*원', 'g');
  return out.replace(loose, function (all) {
    var body = all.replace(/\s*원$/, '');
    var v = parseMoneyExpr(body);
    if (isNaN(v)) v = parseFloat(body.replace(/[^0-9.]/g, ''));
    if (isNaN(v)) return all;
    return koReadMoney(Math.round(v)) + ' 원';
  });
}
function speechFriendly(text) {
  var t = String(text == null ? '' : text);
  t = t.replace(/\r/g, ' ').replace(/\n+/g, '. ').replace(/\s+/g, ' ').trim();
  /* 금액은 소리로 읽을 때만 한글 금액으로 (154,400원 → 십오만 사천사백 원) */
  t = formatMoneyForSpeech(t);
  /* 장수는 '일장 | 이장'이 아니라 '한 장 | 두 장'으로 읽는다 (화면 글씨 '1장'은 그대로) */
  var JANG_KO = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
  t = t.replace(/(\d{1,2})\s*장/g, function (m, n) {
    var v = parseInt(n, 10);
    if (!v || v > 10 || !JANG_KO[v]) return m;
    return JANG_KO[v] + ' 장';
  });
  /* 010-4949-1079 → 010, 4949, 1079 */
  t = t.replace(/(\d{2,4})-(\d{3,4})-(\d{4})/g, '$1, $2, $3');
  /* 1599-4984 → 1599, 4984 */
  t = t.replace(/(\d{3,4})-(\d{4})/g, '$1, $2');
  /* | / ｜ 같은 구분자는 짧은 쉼으로 */
  t = t.replace(/\s*[·\/|]\s*/g, ', ');
  /* 이모지 | 기호는 읽지 않게 */
  var plain = '';
  for (var ci = 0; ci < t.length; ci++) {
    var cp = t.codePointAt ? t.codePointAt(ci) : t.charCodeAt(ci);
    if (cp > 0xFFFF) { ci++; continue; }                     /* 이모지(서로게이트 쌍) */
    if (cp >= 0x2600 && cp <= 0x27BF) continue;               /*   같은 기호 */
    if (cp >= 0x2B00 && cp <= 0x2BFF) continue;
    if (cp === 0xFE0F || cp === 0x200D || cp === 0x20E3) continue;
    plain += t.charAt(ci);
  }
  t = plain;
  t = t.replace(/[「」『』<>*_#]/g, '').replace(/\s*,\s*(,\s*)+/g, ', ').replace(/\s+/g, ' ').trim();
  return t;
}
function splitForSpeech(t) {
  var src = String(t);
  /* 전화번호는 끊지 않도록 잠시 표시해 둔다 (1599, 4984 / 010, 8753, 4982) */
  var phones = [];
  src = src.replace(/\b\d{2,4}(?:, \d{3,4})(?:, \d{4})?\b/g, function (m) {
    phones.push(m);
    return '\uE000' + 'ABCDEFGHIJ'[phones.length - 1] + '\uE001';
  });
  var parts = src.match(/[^.!?。？！]+[.!?。？！]*\s*/g) || [src];
  var out = [];
  parts.forEach(function (p) {
    p = p.trim();
    if (!p) return;
    if (p.length <= 50) { out.push(p); return; }
    var subs = p.split(/\s*,\s*/);
    var cur = '';
    subs.forEach(function (x) {
      if (!x) return;
      if (cur && (cur + ', ' + x).length > 40) { out.push(cur + ','); cur = x; }
      else cur = cur ? cur + ', ' + x : x;
    });
    if (cur) out.push(cur);
  });
  var restore = function (x) {
    return String(x).replace(/\uE000([A-J])\uE001/g, function (m, ch) {
      var idx = 'ABCDEFGHIJ'.indexOf(ch);
      return phones[idx] == null ? m : phones[idx];
    });
  };
  out = out.map(restore);
  return out.length ? out : [restore(String(t))];
}
function briefSpeech(text) {
  var lines = String(text == null ? '' : text).replace(/\r\n?/g, '\n').split('\n');
  var keep = [], i, l;
  for (i = 0; i < lines.length; i++) {
    l = lines[i].trim();
    if (!l) continue;
    if (/^[ | •※]/.test(l)) continue;                          /* 목록 한 줄은 건너뜀 */
    if (l.length <= 14 && !/[.!?。？！]$/.test(l)) continue;   /* '할증 | 사전 협의 대상' 같은 머리말 */
    if (/^(전화|문의|접수|상담)\s*:/.test(l) && /(01\d|1599)/.test(l)) continue; /* 번호 나열 줄 */
    keep.push(l);
  }
  var sents = splitSentences(keep.join(' ')).filter(function (x) { return x.replace(/\s/g, '').length > 1; });
  if (!sents.length) sents = [keep.join(' ')];
  var out = [], total = 0;
  for (i = 0; i < sents.length && out.length < 3; i++) {
    if (out.length && total + sents[i].length > 210) break;
    out.push(sents[i]); total += sents[i].length;
  }
  var res = out.join(' ');
  if (sents.length > out.length) res += ' 자세한 내용은 화면 안내를 봐 주세요.';
  return res || String(text || '');
}
var RK_LEKKI_TONE = '당신은 24시 긴급출동 서비스 렉카연대의 씩씩하고 장난기 많은 말괄량이 출동비서 레키입니다. 밝고 경쾌하게 통통 튀는 말투로, 또렷하고 친절하게 읽어 주세요. 너무 빠르지 않게, 숫자와 금액은 정확하게.';
var RK_TONE_EXTRA = {
  empathy: ' 지금은 고객을 위로하고 공감해야 하는 순간입니다. 목소리를 조금 낮추고 천천히, 다정하고 포근하게 읽어 주세요.',
  happy: ' 지금은 기쁘고 반가운 순간입니다. 조금 더 밝고 들뜬 목소리로 경쾌하게 읽어 주세요.',
  '': ''
};
var RK_TONE_SPEED = { empathy: 0.95, happy: 1.05, '': 1.0 };
var RK_TONE_PITCH = { empathy: 0.92, happy: 1.15, '': 1.05 };
function rkEmoNow() {
  var e = '';
  try { e = String((window.rkRekki3D && window.rkRekki3D.emo) || ''); } catch (x0) {}
  return (e === 'empathy' || e === 'happy') ? e : '';
}
function rkTtsTone() {
  var e = rkEmoNow();
  return {
    emo: e || 'base',
    instructions: (typeof RK_LEKKI_TONE === 'string' ? RK_LEKKI_TONE : '') + (RK_TONE_EXTRA[e] || ''),
    speed: (RK_TONE_SPEED[e] != null ? RK_TONE_SPEED[e] : 1.0),
    pitch: (RK_TONE_PITCH[e] != null ? RK_TONE_PITCH[e] : 1.05)
  };
}
try { window.rkTtsTone = rkTtsTone; } catch (eTone0) {}
function speak(text, lang, onDone) {
  try {
    /* ══ v518 —  대기 모드 잠금 ══
       '대기 · 터치해서 실행'(음성 꺼짐)일 때는 저절로 말하지 않는다.
        음성으로 듣기 · 직접 읽기 요청(window._rkSpeakForceAt)만 예외다. */
    if (typeof rkVoiceLiveNow === 'function' && !rkVoiceLiveNow() && !rkSpeakForceOn()) {
      if (typeof onDone === 'function') { try { onDone(); } catch (ed518) {} }
      return;
    }
    if (typeof rkRtActive !== 'undefined' && rkRtActive && !rkSpeakForceOn()) {
      if (typeof onDone === 'function') try { onDone(); } catch (ed) {}
      return;
    }
    if (!window.speechSynthesis) return;
    stopSpeaking();                      /* 이전 답변 체인을 먼저 확실히 끊는다 */
    var myToken = window._speakToken;
    var finished = false;
    var code = lang || 'ko-KR';
    var isKo = /^ko/i.test(code);
    var clean = speechFriendly(text);
    if (isKo && clean) {
      clean = clean.replace(/010[-\s]?4949[-\s]?1079/g, '상황실');
      var koD = ['공','일','이','삼','사','오','육','칠','팔','구'];
      clean = clean.replace(/(0\d{1,2}|1\d{3})[-\s]?(\d{3,4})(?:[-\s]?(\d{4}))?/g, function (_, a, b, c) {
        var conv = function (s) { return String(s).split('').map(function (ch) { return koD[Number(ch)] || ch; }).join(''); };
        return conv(a) + ', ' + conv(b) + (c ? ', ' + conv(c) : '');
      });
      clean = clean.replace(/\d{3,}/g, function (m) {
        return String(m).split('').map(function (ch) { return koD[Number(ch)] || ch; }).join('');
      });
    }
    if (!clean) return;
    try { window._speakAll = clean; } catch (eSa77) {}   /* v77 — 에코 판별용 '이번에 읽은 전체 문장' */
    var chunks = splitForSpeech(clean);
    var orb = document.getElementById('orb');
    try { rkHfSpeakBegin(); } catch (e) {}   /* v65 — 읽는 동안은 내 목소리를 다시 듣지 않는다 */
    try { rkBgmDuck('tts', true); } catch (e) {}   /* v66 — 읽는 동안 배경음악은 낮춘다 */
    if (orb) orb.classList.add('speaking');
    var stopSpeak = function () {
      if (myToken !== window._speakToken) return;
      if (orb) orb.classList.remove('speaking');
      try { rkHfSpeakEnd(); } catch (e) {}    /* v65 — 읽기가 끝나면 다시 듣는다 */
      try { rkBgmDuck('tts', false); } catch (e) {}   /* v66 — 읽기가 끝나면 배경음악 복귀 */
      if (!finished) {   /* 다 읽었을 때 한 번만 알린다(버튼 원복) */
        finished = true;
        if (onDone) { try { onDone(); } catch (e) {} }
      }
    };
    speakTimer = speakLater(stopSpeak, Math.min(45000, 3000 + clean.length * 100));
    function fallbackBrowserTts() {
      if (myToken !== window._speakToken) return;
      if (!window.speechSynthesis) { stopSpeak(); return; }
      var i = 0;
      var voice = isKo ? pickKoVoice() : pickVoice(code.slice(0, 2));
      var next = function () {
        if (myToken !== window._speakToken) return;
        if (i >= chunks.length) { stopSpeak(); return; }
        var u = new SpeechSynthesisUtterance(chunks[i++]);
        u.lang = code; if (voice) u.voice = voice; var _tn1 = rkTtsTone(); u.rate = 1.06 * _tn1.speed; u.pitch = _tn1.pitch;   /* v588b — 감정 톤 */
        u.volume = rkGetVoiceVol();
        u.onend = function () {
          if (myToken !== window._speakToken) return;
          speakTimer = speakLater(next, 60);
        };
        u.onerror = stopSpeak;
        try { window.speechSynthesis.speak(u); } catch (e) { stopSpeak(); }
      };
      next();
    }
    try {
      fetch('https://rekka-ai-proxy.mokis6440.workers.dev/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: clean.slice(0, 800), voice: 'marin', model: 'gpt-4o-mini-tts', instructions: rkTtsTone().instructions, speed: rkTtsTone().speed })   /* v588b — 감정 톤 연동(#83983) */
      }).then(function (r) {
        if (!r.ok) throw new Error('tts_' + r.status);
        return r.blob();
      }).then(function (blob) {
        if (myToken !== window._speakToken) return;
        var u = URL.createObjectURL(blob);
        var a = new Audio(u);
        window._rkTtsAudio = a;
        a.volume = rkGetVoiceVol();
        try { rkLoudBoost(a); } catch (eB1) {}
        try { if (window._rkAC && window._rkAC.state === 'suspended') window._rkAC.resume(); } catch (eB2) {}
        a.onended = function () { try { URL.revokeObjectURL(u); } catch (e) {} stopSpeak(); };
        a.onerror = function () { try { URL.revokeObjectURL(u); } catch (e) {} fallbackBrowserTts(); };
        var p = a.play();
        if (p && p.catch) p.catch(function () { try { URL.revokeObjectURL(u); } catch (e) {} fallbackBrowserTts(); });
      }).catch(function () { fallbackBrowserTts(); });
      return;
    } catch (eTts) {}
    var i = 0;
    var voice = isKo ? pickKoVoice() : pickVoice(code.slice(0, 2));
    var next = function () {
      if (myToken !== window._speakToken) return;   /* 새 질문 | 다시 듣기로 끊겼으면 여기서 끝 */
      if (i >= chunks.length) { stopSpeak(); return; }
      var piece = chunks[i++];
      try { window._speakNow = piece; } catch (ePc) {}   /* v77 — 에코 판별용 '지금 읽는 문장' */
      var u = new SpeechSynthesisUtterance(piece);
      u.lang = code;
      var _tn2 = rkTtsTone();
      u.pitch = isKo ? _tn2.pitch : 1.02;   /* v588b — 감정 톤(empathy 0.92 / happy 1.15) */
      u.rate = (isKo ? 0.92 : 0.95) * (_tn2.speed || 1.0);
      u.volume = rkGetVoiceVol();
      if (voice) u.voice = voice;
      u.onend = function () {
        if (myToken !== window._speakToken) return;
        speakLater(next, 140);          /* 문장 사이에 살짝 쉼 — 숨 고르는 여유 */
      };
      u.onerror = function () {
        if (myToken !== window._speakToken) return;
        speakLater(next, 140);
      };
      try { window.speechSynthesis.speak(u); } catch (e) { stopSpeak(); }
    };
    /* cancel 직후 바로 speak 하면 무시되는 안드로이드 크롬이 있어 살짝 띄운다 */
    speakLater(next, 70);
  } catch (e) {}
}
var answerQuiet = true;
var RK_AVOICE_KEY = 'rk-auto-voice';
var rkAutoVoice = false;
try { localStorage.setItem('rk-auto-voice', '0'); } catch (eAv0) {}
function rkAutoVoiceSet(on, quiet) {
  rkAutoVoice = !!on;
  answerQuiet = !rkAutoVoice;
  try { localStorage.setItem(RK_AVOICE_KEY, rkAutoVoice ? '1' : '0'); } catch (eAv1) {}
  if (!rkAutoVoice && !quiet) { try { stopSpeaking(); } catch (eAv2) {} }
}
function rkSpeakCmd(text) {
  var s0 = String(text || '').toLowerCase().replace(/[\s.,!?~'"“”‘’·…ㆍ‥\-]+/g, '');
  if (!s0 || s0.length > 26) return '';
  if (/음성안내|자동읽기|자동낭독|자동안내/.test(s0)) {
    if (/(꺼|끄|끄기|끄어|오프|off)/.test(s0)) return 'auto-off';
    if (/(켜|켜줘|켜기|켜어|온|on)/.test(s0)) return 'auto-on';
  }
  /* '음성 거'(=음성 꺼 오타) · 음성꺼 · 음성실행꺼 · 음성취소 · 음성닫기 · 음성중지 · 음성끄기 */
  if (/음성.*(멈|중지|정지|그만|꺼|끄|취소|닫|거)|읽기.*(멈|중지|그만)|읽지\s*마|말하지\s*마/.test(s0)) return 'stop';
  if (/음성으로듣|음성듣기|음성으로읽|읽어줘|읽어주세요|답변읽|다시읽|들려줘|음성재생/.test(s0)) return 'read';
  return '';
}
function rkSpeakLastAnswer(onDone) {
  var r = window._lastAiReply || null;
  var t = r ? String(r.speech || r.text || '') : '';
  if (!t) return false;
  try { rkSpeakMark(20000); } catch (eKm) {}   /* v518 — 손으로 누른 읽기는 대기 모드에서도 허용 */
  /* v344 — 실시간 대화 중에는 같은 OpenAI 목소리로 한 번만 읽는다(브라우저 TTS 금지) */
  try {
    if (typeof rkRtActive !== 'undefined' && rkRtActive && !window._rkRtPlayBlocked && typeof rkRtSpeakNow === 'function') {
      if (rkRtSpeakNow(briefSpeech(t))) {
        if (typeof onDone === 'function') { try { setTimeout(onDone, 400); } catch (e0) {} }
        return true;
      }
    }
  } catch (eRt) {}
  try { speak(briefSpeech(t), null, onDone); return true; } catch (e) { return false; }
}
var rkTts = { on: false, timer: 0 };
function rkTtsPaint(on) {
  rkTts.on = !!on;
  var b = document.getElementById('rk-tts-chip');
  if (!b) return;
  b.textContent = rkTts.on ? ' 음성 멈추기' : ' 음성으로 듣기';
  b.classList.toggle('on', rkTts.on);
  b.setAttribute('aria-pressed', rkTts.on ? 'true' : 'false');
  b.setAttribute('aria-label', rkTts.on ? '음성 멈추기 — 읽던 답변을 멈춥니다' : '음성으로 듣기 — 최근 답변을 읽어 줍니다');
}
function rkTtsBubSync(on) {
  try {
    var bs = document.querySelectorAll('.bub-act.speak');
    if (!bs.length) return;
    var b = bs[bs.length - 1];
    b.setAttribute('data-on', on ? '1' : '0');
    b.textContent = on ? ' 음성 멈추기' : ' 음성으로 듣기';
  } catch (e) {}
}
function rkTtsWatch() {
  if (rkTts.timer) { clearInterval(rkTts.timer); rkTts.timer = 0; }
  rkTts.timer = setInterval(function () {
    var sp = false;
    try { sp = !!(window.speechSynthesis && window.speechSynthesis.speaking); } catch (e) {}
    if (!sp) {
      clearInterval(rkTts.timer); rkTts.timer = 0;
      rkTtsPaint(false); rkTtsBubSync(false);
    }
  }, 350);
}
function rkTtsStop(quiet) {
  try { rkHfTurnOff(); } catch (eT0) {}   /* v77 — 멈추라고 했으면 이번 차례는 더 읽지 않는다 */
  try { stopSpeaking(); } catch (e) {}
  try { resetSpeakButtons(); } catch (e2) {}
  if (rkTts.timer) { clearInterval(rkTts.timer); rkTts.timer = 0; }
  rkTtsPaint(false);
  if (!quiet) { try { setToast(' 음성 안내를 멈췄어요.'); } catch (e3) {} }
}
function rkTtsRead() {
  try { rkSpeakMark(20000); } catch (eKm0) {}   /* v518 —  버튼은 대기 모드에서도 읽는다 */
  var ok = rkSpeakLastAnswer(function () { rkTtsPaint(false); rkTtsBubSync(false); });
  if (!ok) { try { setToast('먼저 궁금한 점을 물어봐 주세요. 답변을 읽어 드릴게요.'); } catch (e) {} return false; }
  rkTtsPaint(true);
  rkTtsBubSync(true);
  rkTtsWatch();
  return true;
}
function rkTtsToggle() {
  if (rkTts.on) { rkTtsStop(); return; }
  rkTtsRead();
}
var RK_HF_TALK_MS = 25000;
var rkHfTurnAt = 0;
var rkHfAutoSpeak = false;
function rkHfMarkTurn(fromVoice) {
  rkHfTurnAt = (fromVoice && rkHfOn) ? Date.now() : 0;
}
function rkHfTurnOff() { rkHfTurnAt = 0; }
function rkHfTalkOn() {
  return !!(rkHfOn && rkHfTurnAt && (Date.now() - rkHfTurnAt) < RK_HF_TALK_MS);
}
function rkHfQuietCmd(txt) {
  var s = String(txt || '')
    .toLowerCase()
    .replace(/[.!?~,、\u3000"'“”‘’·…-]+/g, '')
    .replace(/\s+/g, '')
    .trim();
  if (!s || s.length > 12) return false;
  return /^(?:멈춰|멈춰줘|멈춰봐|멈춤|중지|정지|스톱|stop|조용|조용히|조용해|조용히해|조용히해줘|말하지마|말하지말아|말하지마라|그만|그만해|그만해줘|그만하자|그만둬|그만둘래|이제그만|이제그만해|음성멈춰|음성멈춰줘|음성중지|음성끄기|음성꺼|소리끄기|소리꺼|소리멈춰|시끄러|시끄러워)$/.test(s);
}
function rkHfEcho(heard) {
  var h = String(heard || '').replace(/[\s.,!?~'"“”‘’·…ㆍ‥-]+/g, '');
  if (h.length < 8) return false;
  var s2 = '';
  try { s2 = String(window._speakNow || ''); } catch (e) {}
  try { s2 += ' ' + String(window._speakAll || ''); } catch (e3) {}
  try { s2 += ' ' + String((window._lastAiReply && window._lastAiReply.speech) || ''); } catch (e2) {}
  var s = s2.replace(/[\s.,!?~'"“”‘’·…ㆍ‥-]+/g, '');
  return !!s && s.indexOf(h) >= 0;
}
var RK_HF_BARGE = true;
var rkHfGuardOn = false;
var rkHfGuardRec = null;
var rkHfGuardSid = 0;
var rkHfGuardFails = 0;
function rkHfBargeStop() {
  rkHfGuardOn = false;
  rkHfGuardSid++;
  var rec = rkHfGuardRec;
  rkHfGuardRec = null;
  if (rec) {
    try { rec.onstart = null; rec.onresult = null; rec.onend = null; rec.onerror = null; } catch (e) {}
    try { rec.stop(); } catch (e2) {}
    try { rec.abort(); } catch (e3) {}
  }
}
function rkHfBargeStart() {
  if (typeof rkRtActive !== 'undefined' && rkRtActive) return;
  if (!RK_HF_BARGE || !rkHfOn || rkHfGuardFails > 2) return;
  if (rkHfGuardOn || rkHfGuardRec) return;
  var SR = rkHfSpeech();
  if (!SR) return;
  rkHfGuardOn = true;
  var sid = ++rkHfGuardSid;
  rkHfBargeOpen(sid);
}
function rkHfBargeOpen(sid) {
  if (!rkHfGuardOn || sid !== rkHfGuardSid || !rkHfOn) return;
  var SR = rkHfSpeech();
  if (!SR) { rkHfBargeStop(); return; }
  var rec = null;
  try { rec = new SR(); } catch (e) { rkHfBargeStop(); return; }
  rkHfGuardRec = rec;
  rec.lang = 'ko-KR';
  rec.interimResults = true;
  rec.continuous = true;
  rec.maxAlternatives = 1;
  rec.onstart = function () {
    if (sid !== rkHfGuardSid) return;
    rkHfGuardFails = 0;
  };
  rec.onresult = function (ev) {
    if (sid !== rkHfGuardSid) return;
    var heard = '';
    try {
      for (var i = 0; i < ev.results.length; i++) {
        var r = ev.results[i];
        if (r && r[0] && r[0].transcript) heard += ' ' + r[0].transcript;
      }
    } catch (e2) {}
    heard = String(heard).replace(/\s+/g, ' ').trim();
    if (!heard) return;
    /* ① '멈춰'·'조용히'·'그만' 한 마디 — 읽기만 멈추고 계속 듣는다 */
    if (rkHfQuietCmd(heard)) { rkHfShutUp(); return; }
    /* ② 비서 자신의 목소리를 되들은 것 — 무시하고 계속 읽는다(스스로 끊는 고리 방지) */
    if (rkHfEchoSay(heard)) return;
    /* ③ 사용자가 끼어들었다 — 말을 즉시 끊고 끝까지 들은 뒤 대답한다 */
    rkHfBargeTake(heard);
  };
  rec.onerror = function (ev) {
    if (sid !== rkHfGuardSid) return;
    var err = (ev && ev.error) || '';
    rkHfGuardRec = null;
    if (err === 'not-allowed' || err === 'service-not-allowed') { rkHfBargeStop(); return; }
    rkHfGuardFails++;
    if (rkHfGuardFails > 2) { rkHfBargeStop(); return; }
    if (!rkHfGuardOn) return;
    setTimeout(function () { if (sid === rkHfGuardSid) rkHfBargeOpen(sid); }, 420);
  };
  rec.onend = function () {
    if (sid !== rkHfGuardSid) return;
    rkHfGuardRec = null;
    if (!rkHfGuardOn) return;
    setTimeout(function () { if (sid === rkHfGuardSid) rkHfBargeOpen(sid); }, 260);
  };
  try { rec.start(); } catch (e3) { rkHfGuardRec = null; rkHfBargeStop(); }
}
var rkHfCaptureOn = false;
var rkHfCaptureBuf = '';
var rkHfCaptureSil = null;
function rkHfSameRatio(heard, said) {
  var h = String(heard || '').replace(/[\s.,!?~'"“”‘’·…ㆍ‥-]+/g, '');
  var s = String(said || '').replace(/[\s.,!?~'"“”‘’·…ㆍ‥-]+/g, '');
  if (!h || !s) return 0;
  var best = 0, n = h.length, m = s.length, prev = [], cur = [], i, k;
  for (k = 0; k <= m; k++) prev[k] = 0;
  for (i = 1; i <= n; i++) {
    cur = [0];
    for (k = 1; k <= m; k++) {
      cur[k] = (h.charAt(i - 1) === s.charAt(k - 1)) ? (prev[k - 1] + 1) : 0;
      if (cur[k] > best) best = cur[k];
    }
    prev = cur;
  }
  return best / n;
}
function rkHfEchoSay(heard) {
  var h = String(heard || '').replace(/\s+/g, '');
  if (h.length < 2) return true;                         /* 한 글자 잡음은 무시 */
  var now = '', all = '';
  try { now = String(window._speakNow || ''); } catch (e) {}
  try { all = String(window._speakAll || ''); } catch (e2) {}
  if (!now && !all) return false;                        /* 읽고 있지 않으면 에코가 아니다 */
  return (rkHfSameRatio(heard, now) >= 0.5 || rkHfSameRatio(heard, all) >= 0.55);
}
function rkHfBargeMute() {
  window._speakToken = (window._speakToken || 0) + 1;
  try { speakSeq = window._speakToken; } catch (e0) {}
  try { speakClearTimers(); } catch (e) {}
  try {
    if (window.speechSynthesis) {
      try { window.speechSynthesis.pause(); } catch (e1) {}
      window.speechSynthesis.cancel();
      try { window.speechSynthesis.resume(); } catch (e2) {}
    }
  } catch (e3) {}
  var orb = document.getElementById('orb');
  if (orb) orb.classList.remove('speaking');
  rkHfSpeaking = false;
  rkHfAutoSpeak = false;
  try { rkBgmDuck('tts', false); } catch (e4) {}
  try { rkTtsPaint(false); rkTtsBubSync(false); } catch (e5) {}
  try { window._speakNow = ''; } catch (e6) {}
}
function rkHfBargeTake(heard) {
  if (!rkHfOn) return;
  rkHfCaptureBuf = String(heard || '').replace(/\s+/g, ' ').trim();
  if (!rkHfCaptureOn) {
    rkHfCaptureOn = true;
    try { rkHfBargeMute(); } catch (e0) {}              /* ① 비서 말을 즉시 끊는다 */
    try { vsState(' 듣고 있어요… 말씀하세요', true); } catch (e1) {}
    try { setToast(' 말씀 듣고 있어요…'); } catch (e2) {}
  }
  if (rkHfCaptureSil) clearTimeout(rkHfCaptureSil);
  rkHfCaptureSil = setTimeout(function () {
    rkHfCaptureSil = null;
    rkHfBargeFinish();
  }, 1100);
}
function rkHfBargeFinish() {
  var q = String(rkHfCaptureBuf || '').replace(/\s+/g, ' ').trim();
  rkHfCaptureOn = false;
  rkHfCaptureBuf = '';
  try { rkHfBargeStop(); } catch (e0) {}
  if (!q) { try { if (rkHfOn) rkHfLater(240); } catch (e1) {} return; }
  rkHfDone = false;
  try { rkHfFinish(q); } catch (e2) { try { if (rkHfOn) rkHfLater(320); } catch (e3) {} }
}
function rkHfAutoStart() {
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
  rkHfAutoSpeak = true;
  try { rkTtsPaint(true); rkTtsBubSync(true); } catch (e) {}
  rkHfBargeStop();
  if (RK_HF_BARGE && rkHfOn) {
    setTimeout(function () { if (rkHfAutoSpeak && rkHfSpeaking) rkHfBargeStart(); }, 400);
  }
}
function rkHfAutoDone() {
  rkHfAutoSpeak = false;
  rkHfBargeStop();
}
function rkHfAutoClear() {
  if (!rkHfAutoSpeak) return;
  rkHfAutoDone();
  try { rkTtsPaint(false); } catch (e) {}
  try { rkTtsBubSync(false); } catch (e2) {}
}
var RK_CHAT_ASK_MS = 12000;
var RK_CHAT_ASK_SNOOZE = 10 * 60 * 1000;
var rkChatAskTimer = 0;
var rkChatAskAsked = false;
var rkChatAskWait = false;
var rkChatAskPending = false;
var rkChatAskTries = 0;
var rkChatAskBlocked = false;
var rkChatAskRec = null, rkChatAskSid = 0, rkChatAskEndAt = 0;
function rkChatAskNoAt() {
  try { return parseInt(localStorage.getItem('rk-chat-ask-no-at') || '0', 10) || 0; } catch (e) { return 0; }
}
function rkChatYesCmd(txt) {
  var s = String(txt || '')
    .toLowerCase()
    .replace(/[.!?~,、\u3000"'“”‘’·…-]+/g, '')
    .replace(/\s+/g, '')
    .trim();
  if (!s || s.length > 12) return false;
  return /^(?:응|응응|응응응|어|어어|어어어|으응|음|음음|흠|네|네네|네넵|넵|네에|넹|예|예예|예에|얘|얘요|예스|옙|넵넵|yes|그래|그래요|그래그래|그랴|그렇지|좋아|좋아요|좋지|좋습니다|오케이|오케|오키|ok|okay|ㅇㅋ|콜|고고|해줘|해주세요|해|부탁해|그렇게해|바꿔|바꿔줘|켜|켜줘|전환|대화|대화하자|대화해|대화할래|대화로|대화로하자|말로하자|말로대화|그럼|물론|당연하지)$/.test(s);
}
function rkChatAskStop() {
  rkChatAskWait = false;
  rkChatAskSid++;
  var rec = rkChatAskRec;
  rkChatAskRec = null;
  if (rec) {
    try { rec.onresult = null; rec.onend = null; rec.onerror = null; rec.onstart = null; } catch (e) {}
    try { rec.stop(); } catch (e2) {}
    try { rec.abort(); } catch (e3) {}
  }
}
function rkAskSheetOpen() {
  try {
    var els = document.querySelectorAll('.call-ask:not([hidden])');
    for (var i = 0; i < els.length; i++) {
      var r = els[i].getBoundingClientRect();
      if (r.width > 8 && r.height > 8) return true;
    }
  } catch (e) {}
  return false;
}
function rkChatAskSchedule() {
  if (typeof rkQuietMeetingUntil !== 'undefined' && Date.now() < rkQuietMeetingUntil) return;
  if (rkHfOn || rkChatAskAsked || rkChatAskWait || rkChatAskBlocked) return;
  var noAt = rkChatAskNoAt();
  if (noAt && Date.now() - noAt < RK_CHAT_ASK_SNOOZE) return;
  if (rkChatAskTimer) clearTimeout(rkChatAskTimer);
  rkChatAskTimer = setTimeout(function () { rkChatAskTimer = 0; rkChatAskBegin(); }, 1500);
}
function rkChatAskBegin() {
  if (rkHfOn || rkChatAskAsked || rkChatAskWait || rkChatAskBlocked) return;
  if (rkTts.on) return;                                     /* 다른 답변을 읽는 중이면 다음에 */
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
  if (!rkHfSpeech()) return;                                 /* 말로 물어도 못 알아들으면 묻지 않는다 */
  if (document.hidden) return;
  /* 확답을 고르는 창('요금을 산출했습니다' 등)이 떠 있으면 닫힌 뒤에 다시 본다 */
  if (rkHfSheetOpen() || rkAskSheetOpen()) {
    if (rkChatAskTries < 10) {
      rkChatAskTries++;
      setTimeout(function () { if (!rkChatAskWait && !rkChatAskAsked) rkChatAskBegin(); }, 2500);
    }
    return;
  }
  if (typeof listening !== 'undefined' && listening) return; /* 지금 말로 묻는 중이면 가만히 */
  if (typeof recog !== 'undefined' && recog) return;
  var noAt = rkChatAskNoAt();
  if (noAt && Date.now() - noAt < RK_CHAT_ASK_SNOOZE) return;
  rkChatAskAsked = true;
  rkChatAskWait = true;
  rkChatAskPending = true;
  rkChatAskTries = 0;
  rkChatAskEndAt = Date.now() + RK_CHAT_ASK_MS;
  /* 12초가 지나면 자동 마이크 대기는 닫되, 말풍선 직후 '네' 텍스트/버튼 응답은 유효 */
  setTimeout(function () { if (rkChatAskWait) rkChatAskTimeout(); }, RK_CHAT_ASK_MS + 60);
  try {
    var askBub = addBub('ai', ' 서로 대화할까요?\n“네”라고 하시면 이제 말로 주고받으며 대화해요. 지금처럼 글자로만 보셔도 됩니다.');
    if (askBub) {
      var rowAsk = askBub.querySelector('.bub-acts');
      if (!rowAsk) { rowAsk = document.createElement('div'); rowAsk.className = 'bub-acts'; askBub.appendChild(rowAsk); }
      var bYes = document.createElement('button');
      bYes.type = 'button';
      bYes.className = 'bub-act full';
      bYes.textContent = ' 네, 말로 대화할게요';
      bYes.onclick = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); if (ev && ev.stopPropagation) ev.stopPropagation(); rkChatAskYes(); };
      rowAsk.appendChild(bYes);
      askBub.style.cursor = 'pointer';
      askBub.addEventListener('click', function (ev) {
        if (ev && ev.target && ev.target.closest && ev.target.closest('.bub-x, button, a')) return;
        rkChatAskYes();
      });
    }
  } catch (eB) {}
  try {
    speak('서로 대화할까요? 네라고 하시면 말로 주고받는 대화로 바꿔 드려요.', null, function () { try { rkChatAskListen(); } catch (eL) {} });
    /* v79 — 읽기(TTS)가 끝났다는 신호가 오지 않는 폰에서도 1.3초 뒤에는 대답을 듣는다 */
    setTimeout(function () { if (rkChatAskWait && !rkChatAskRec) { try { rkChatAskListen(); } catch (eL2) {} } }, 1300);
  } catch (eS) { rkChatAskStop(); }
}
function rkChatAskListen() {
  /* v375 — 안드로이드 크롬 음성인식 자동 반복 시 띠용띠용 OS 비프음 방지 */
  return;
  if ((typeof rkRtActive !== 'undefined' && rkRtActive) || !rkChatAskWait || rkHfOn) return;
  if (Date.now() > rkChatAskEndAt) { rkChatAskTimeout(); return; }
  var SR = rkHfSpeech();
  if (!SR) { rkChatAskStop(); return; }
  var sid = ++rkChatAskSid;
  var rec = null;
  try { rec = new SR(); } catch (e) { rkChatAskStop(); return; }
  rkChatAskRec = rec;
  rec.lang = 'ko-KR';
  rec.interimResults = true;
  rec.continuous = false;
  rec.maxAlternatives = 1;
  var heard = '';
  rec.onstart = function () {
    if (sid !== rkChatAskSid) return;
    try { setToast(' “네”라고만 말씀해 주세요 — 서로 대화로 바꿔 드릴게요.'); } catch (e0) {}
  };
  rec.onresult = function (ev) {
    if (sid !== rkChatAskSid || !rkChatAskWait) return;
    try {
      for (var i = ev.resultIndex; i < ev.results.length; i++) {
        var r = ev.results[i];
        if (!r || !r[0]) continue;
        if (r[0].transcript) heard += r[0].transcript;
        if (r.isFinal && rkChatYesCmd(r[0].transcript)) { rkChatAskYes(); return; }
      }
    } catch (e1) {}
    /* '그만'·'조용히'·'아니요'로 화를 닫으려 하면 더 묻지 않는다 */
    if (rkHfQuietCmd(heard) || rkHfOffCmd(heard) || /^(?:아니|아니요|아니오|됐|됐어|됐어요|괜찮|괜찮아|괜찮아요|싫|싫어|no)$/.test(String(heard || '').replace(/[\s.!?~,]/g, ''))) { rkChatAskTimeout(); return; }
    if (rkChatYesCmd(heard)) rkChatAskYes();
  };
  rec.onerror = function (ev) {
    if (sid !== rkChatAskSid) return;
    rkChatAskRec = null;
    var err = (ev && ev.error) || '';
    if (err === 'not-allowed' || err === 'service-not-allowed') { rkChatAskBlocked = true; rkChatAskTimeout(); return; }
    setTimeout(function () { if (sid === rkChatAskSid) rkChatAskListen(); }, 350);
  };
  rec.onend = function () {
    if (sid !== rkChatAskSid) return;
    rkChatAskRec = null;
    setTimeout(function () { if (sid === rkChatAskSid) rkChatAskListen(); }, 260);
  };
  try { rec.start(); } catch (e2) { rkChatAskRec = null; rkChatAskStop(); }
}
var rkStandbyRec = null, rkStandbySid = 0, rkStandbyEndAt = 0;
var rkStandbyNoiseHits = 0, rkStandbyNoiseAt = 0, rkStandbyWarnAt = 0;
var rkQuietMeetingUntil = 0;
function rkStandbyMultiVoiceNotice() {
  var now = Date.now();
  if (now - rkStandbyNoiseAt > 15000) rkStandbyNoiseHits = 0;
  rkStandbyNoiseAt = now;
  rkStandbyNoiseHits++;
  if (rkStandbyNoiseHits >= 2 && (now - rkStandbyWarnAt > 45000)) {
    rkStandbyWarnAt = now;
    rkStandbyNoiseHits = 0;
    rkQuietMeetingUntil = now + 30 * 60 * 1000;
    rkStandbyStop();
    try { rkHfSet(false); } catch (eH) {}
    try { if (typeof stopSpeaking === 'function') stopSpeaking(); } catch (eS) {}
    try { if (typeof rkEnterChat === 'function') rkEnterChat(false); } catch (eC) {}
    try {
      var warnBub = addBub('ai', ' 혼선이 있어 한 분씩 또렷하게 말씀하시거나, 글자로 입력해 주세요.');
      if (warnBub) {
        setTimeout(function () {
          try { warnBub.style.transition = 'opacity .25s'; warnBub.style.opacity = '0'; } catch (e0) {}
          setTimeout(function () { try { if (warnBub && warnBub.parentNode) warnBub.parentNode.removeChild(warnBub); } catch (e1) {} }, 260);
        }, 3000);
      }
    } catch (eB) {}
    try { setToast(' 혼선이 있어 한 분씩 또렷하게 말씀하시거나, 글자로 입력해 주세요.'); } catch (e0) {}
  }
}
function rkStandbyStop() {
  rkStandbySid++;
  var r = rkStandbyRec;
  rkStandbyRec = null;
  if (r) {
    try { r.onresult = null; r.onend = null; r.onerror = null; } catch (e) {}
    try { r.stop(); } catch (e2) {}
    try { r.abort(); } catch (e3) {}
  }
}
function rkStandbyRelevant(txt, conf) {
  var s = String(txt || '').replace(/\s+/g, ' ').trim();
  if (!s || s.length < 2) return false;
  /* 멀리서 들린 주변 사람 말소리(낮은 인식 신뢰도)는 걸러낸다 */
  if (typeof conf === 'number' && conf > 0 && conf < 0.70) return false;
  /* 짧은 감탄사·혼잣말·주변 잡담 무시 */
  if (/^(?:어|아|음|그|저|이|뭐|왜|응|아니|잠깐|잠시|있잖아|진짜|아이고|어머|세상에|저기|여기|글쎄|몰라|됐어|그냥|허허|하하|ㅋㅋ|ㅎㅎ)+$/.test(s.replace(/\s+/g, ''))) return false;
  if (typeof rkNavCmdOf === 'function' && rkNavCmdOf(s)) return true;
  if (typeof rkChatYesCmd === 'function' && rkChatYesCmd(s)) return true;
  /* 앱 기능·업무·질문 표현이면 바로 통과, 그 외는 5글자 이상 또렷한 문장(conf >= 0.80)만 통과 */
  if (/렉카|견인|구난|출동|요금|비용|얼마|견적|사고|고장|방전|배터리|밧데리|타이어|펑크|잠금|기름|연료|보험|화재|해상|손해|전화|문자|연결|위치|주소|내비|네비|티맵|카카오|날씨|정체|고속도로|공업사|정비|카센터|맛집|검색|네이버|유튜브|구글|카메라|사진|동의서|계산서|등록|제보|피드백|이용방법|관리자|새로고침|알려|찾아|열어|보여|해\s*줘|해줘|주세요|갈까|어디|몇\s*번|뭐야|무엇/.test(s)) return true;
  return s.length >= 5 && (!conf || conf >= 0.80);
}
function rkStandbyListen() {
  /* v234 — 안드로이드 크롬 마이크 자동 재시작 시 '삑삑' 효과음 방지: 사용자 직접 버튼 터치 시에만 음성 켜기 */
  return;
  if (rkHfOn || rkChatAskWait || rkChatAskBlocked || document.hidden) return;
  if (typeof rkTts !== 'undefined' && rkTts && rkTts.on) return;
  if (Date.now() > rkStandbyEndAt) { rkStandbyStop(); return; }
  var SR = rkHfSpeech();
  if (!SR) return;
  var sid = ++rkStandbySid;
  var rec = null;
  try { rec = new SR(); } catch (e) { return; }
  rkStandbyRec = rec;
  rec.lang = 'ko-KR';
  rec.interimResults = false;
  rec.continuous = false;
  rec.maxAlternatives = 1;
  rec.onresult = function (ev) {
    if (sid !== rkStandbySid) return;
    var heard = '', bestConf = 0;
    try {
      for (var i = ev.resultIndex; i < ev.results.length; i++) {
        if (ev.results[i] && ev.results[i][0] && ev.results[i][0].transcript) {
          heard += ev.results[i][0].transcript;
          if (typeof ev.results[i][0].confidence === 'number') bestConf = Math.max(bestConf, ev.results[i][0].confidence);
        }
      }
    } catch (e1) {}
    heard = String(heard || '').trim();
    if (!heard || heard.length < 2) return;
    if (rkHfQuietCmd(heard) || rkHfOffCmd(heard)) { rkStandbyStop(); return; }
    if (!rkStandbyRelevant(heard, bestConf)) {
      if (heard.length >= 2) rkStandbyMultiVoiceNotice();
      return;
    }
    rkStandbyStop();
    try {
      var navCmd = (typeof rkNavCmdOf === 'function') ? rkNavCmdOf(heard) : '';
      if (navCmd && typeof rkCmdRun === 'function') { rkCmdRun(navCmd); return; }
    } catch (eNav) {}
    if (rkChatYesCmd(heard)) { rkChatAskYes(); return; }
    rkHfSet(true);
    try { if (typeof rkCloseOtherSheets === 'function') rkCloseOtherSheets(''); } catch (eSh) {}
    try { rkEnterChat(false); } catch (e2) {}
    try { if (typeof sendQuery === 'function') sendQuery(heard, true); } catch (e3) {}
  };
  rec.onerror = function (ev) {
    if (sid !== rkStandbySid) return;
    rkStandbyRec = null;
    var err = (ev && ev.error) || '';
    if (err === 'not-allowed' || err === 'service-not-allowed') { rkChatAskBlocked = true; rkStandbyStop(); return; }
    setTimeout(function () { if (sid === rkStandbySid) rkStandbyListen(); }, 500);
  };
  rec.onend = function () {
    if (sid !== rkStandbySid) return;
    rkStandbyRec = null;
    setTimeout(function () { if (sid === rkStandbySid) rkStandbyListen(); }, 350);
  };
  try { rec.start(); } catch (e4) { rkStandbyRec = null; }
}
function rkIsNextStepOpen() {
  try {
    if ((typeof rkView !== 'undefined' && rkView !== 'home') || document.body.classList.contains('chatting')) return true;
    if (document.querySelector('[role="dialog"]:not([hidden]), .call-ask:not([hidden])')) return true;
  } catch (e) {}
  return false;
}
function rkSyncNextStepStandby() {
  try {
    if (Date.now() < rkQuietMeetingUntil) {
      if (typeof rkStandbyStop === 'function') rkStandbyStop();
      return;
    }
    if (rkIsNextStepOpen()) {
      if (!rkHfOn && !rkChatAskWait && !rkChatAskBlocked && !rkStandbyRec && !(typeof listening !== 'undefined' && listening) && !(typeof rkTts !== 'undefined' && rkTts && rkTts.on)) {
        rkStandbyEndAt = Date.now() + 180000;
        rkStandbyListen();
      }
    } else {
      if (typeof rkStandbyStop === 'function') rkStandbyStop();
    }
  } catch (e) {}
}
setInterval(rkSyncNextStepStandby, 900);
function rkChatAskTimeout() {
  rkChatAskStop();
  try { localStorage.setItem('rk-chat-ask-no-at', String(Date.now())); } catch (e) {}
  try { setToast(' 대기 상태로 있을게요. 필요하시면 말씀해 주세요.'); } catch (e2) {}
  rkStandbyEndAt = Date.now() + 180000;
  try {
    if (typeof speak === 'function') {
      speak('대기 상태로 있을게요. 필요하시면 언제든 말씀해 주세요.', null, function () {
        setTimeout(rkStandbyListen, 200);
      });
    } else {
      rkStandbyListen();
    }
  } catch (e3) {}
}
function rkChatAskYes() {
  rkChatAskPending = false;
  rkChatAskStop();
  try { if (typeof rkStandbyStop === 'function') rkStandbyStop(); } catch (eS0) {}
  /* v529(#64423) — 실시간 통화·말하기 세션이 마이크를 잡고 있으면 먼저 놓게 한다(아니면 인사 뒤 듣기가 안 열린다) */
  try { if (typeof rkRtActive !== 'undefined' && rkRtActive) rkRtStop(true); } catch (eS2) {}
  try { if (listening || recog) stopListening(); } catch (eS3) {}
  try { localStorage.setItem('rk-chat-ask-no-at', '0'); } catch (e) {}
  rkHfSet(true);
  try { rkHfMarkTurn(true); } catch (eSm) {}
  try { rkEnterChat(); } catch (e1) {}
  var hello = rkTalkHello();
  try { addBub('ai', ' ' + hello + '\n이제 서로 말로 대화해요. 말씀하시면 제가 목소리로 대답하고, 대답이 끝나면 다시 듣습니다. “그만”이라고 하시면 꺼져요.'); } catch (e2) {}
  try { setToast(' 음성으로 실행을 켰어요 — 서로 말로 대화합니다.'); } catch (e3) {}
  rkHfGreetThenListen(hello);
}
var rkTalkHelloFlip = 0;
function rkTalkHello() {
  var lines = ['네, 말씀하세요!', '네, 알겠습니다! 편하게 말씀하세요.', '네, 그래요! 말씀하세요.'];
  var s = lines[rkTalkHelloFlip % lines.length];
  rkTalkHelloFlip++;
  return s;
}
function rkHfGreetThenListen(line) {
  var sayIt = String(line || '') || rkTalkHello();
  var opened = false;
  var tries = 0;
  function open() {
    if (opened) return;
    try { rkHfSpeaking = false; } catch (e0) {}   /* 읽기가 멈춘 채 남아 있어도 듣기를 막지 않는다 */
    /* v529(#64423) — 마이크가 아직 안 풀렸거나 다른 인식이 잠깐 잡고 있으면 조금 뒤 다시 연다.
       예전에는 한 번만 시도해서, 말하기·실시간 통화가 마이크를 쥐고 있었으면 인사만 하고 끝났다. */
    var ok = false;
    try { ok = rkHfListen(); } catch (eL0) { ok = false; }
    if (typeof rkRtActive !== 'undefined' && rkRtActive) { opened = true; return; }   /* 실시간 통화가 마이크를 가져간 경우 */
    if (ok === false && rkHfOn && tries < 6) {
      tries++;
      setTimeout(open, 200 + tries * 120);
      return;
    }
    opened = true;
  }
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) { open(); return; }
  try { speak(sayIt, null, open); } catch (e3) { open(); return; }
  /* v79 — 안드로이드 크롬에서 TTS onend 가 오지 않아 '네' 다음에 마이크가 안 열리던 문제.
     1.2초 안에 열리지 않으면 목소리와 상관없이 듣기를 연다(되들은 말은 rkHfEcho가 거른다). */
  setTimeout(open, 1200);
}
function rkTalkInviteCmd(txt) {
  var s = String(txt || '')
    .toLowerCase()
    .replace(/[.!?~,、\u3000"'“”‘’·…-]+/g, '')
    .replace(/\s+/g, '')
    .trim();
  if (!s || s.length > 26) return false;
  /* v529(#64423) — "그만"·"나중에"·"취소"·"꺼"·"종료"가 들어 있으면 초대가 아니라 마치는 말이다 */
  if (/(그만|나중에|이따|취소|종료|꺼|끄|멈춰|정지|닫|싫어|필요없)/.test(s)) return false;
  if (/^(?:나랑놀자|같이놀자|우리놀자|놀자|놀래|놀자고|재밌게놀자|심심풀이|나랑놀아줘|나랑상담하자|나랑상담해|나랑상담해줘|나랑상담할래|나랑얘기하자|나랑얘기해|나랑얘기할래|나랑이야기하자|나랑대화하자|나랑대화해|나랑대화할래|나랑말해|나랑말해줘|나랑말하자|나랑말할래|너랑얘기하자|너랑얘기해|너랑대화하자|너랑대화해|너랑말해|비서랑상담하자|비서랑상담해|비서랑얘기하자|비서랑얘기해|비서랑대화하자|비서랑대화해|상담하자|상담해|상담해줘|상담할래|상담좀하자|상담좀해|얘기좀해|얘기좀해줘|얘기좀하자|얘기하자|얘기해|얘기해줘|얘기할래|이야기좀해|이야기하자|이야기해|이야기해줘|대화하자|대화해|대화해줘|대화할래|말해|말해줘|말하자|말할래|이야기하자|이야기해줘|같이얘기해|같이얘기하자|같이이야기하자|같이대화하자|같이상담하자|말로대화하자|말로얘기하자|수다|수다떨자|수다떨래|수다좀떨자|말동무|말동무해줘|말동무하자|얘기상대|대화상대|얘기친구|심심해|심심한데|심심해요)$/.test(s)) return true;
  /* v529(#64423) — 어미·앞말이 조금만 붙어도("나랑 얘기해줘"·"자 나랑 대화해요"·"비서랑 말해줄래"·"같이 얘기 좀 해")
     같은 뜻으로 받는다. 인사·잡담 문장("얘기 들었어" 등)이 걸리지 않게 대화를 청하는 어미만 본다. */
  if (/(나랑|너랑|비서랑|에이아이랑|ai랑|피클이랑|이든이랑)/.test(s)
      && /(말|얘기|이야기|대화|상담|수다|놀)/.test(s)
      && /(하자|해|해줘|해요|해라|할래|합시다|좀해|좀하자|해줄래|해줄수있어|해볼래|하실래|떨자|떨래)/.test(s)) return true;
  if (/(같이|우리|혼자|심심)/.test(s)
      && /(얘기|이야기|대화|상담|수다|놀)/.test(s)
      && /(하자|해|해줘|해요|해라|할래|합시다|좀해|좀하자|해줄래|해줄수있어|해볼래|하실래|떨자|떨래)/.test(s)) return true;
  if (/(얘기|이야기|대화|상담|수다)(해줘|해요|해줄래|해볼래|하자|할래|좀해|좀하자)/.test(s)) return true;
  return false;
}
function rkHfShutUp() {
  rkHfAutoSpeak = false;
  rkHfTurnOff();                          /* 이번 차례는 더 읽지 않는다 */
  try { rkHfBargeStop(); } catch (e) {}
  try { rkTtsStop(true); } catch (e2) {}
  try { setToast(' 말소리를 멈췄어요. 계속 듣고 있어요.'); } catch (e3) {}
  try { if (rkHfOn) rkHfLater(320); } catch (e4) {}
}
function rkVolPctOf(text) {
  var m = String(text == null ? '' : text).match(/(\d{1,3})\s*(?:%|프로|퍼센트|퍼)/);
  if (!m) return 0;
  var n = parseInt(m[1], 10);
  if (!isFinite(n) || n <= 0 || n > 100) return 0;
  return n;
}
function rkVoiceLevel() {
  try {
    var v = parseFloat(localStorage.getItem('rekka_voice_vol'));
    /* v550 — 가로 슬라이더의 0%(무음)도 그대로 기억한다(예전엔 0을 버리고 100%로 되돌아갔다) */
    if (isFinite(v) && v >= 0 && v <= 1) return Math.round(v * 100) / 100;
  } catch (e) {}
  return 1;   /* v547 — 기본 음량 최대(폰 볼륨 100%에서도 작다는 지적) */
}
function rkVoiceMuted() {
  try { return localStorage.getItem('rekka_voice_mute') === '1'; } catch (e) { return !!window._rkVoiceMuted; }
}
function rkGetVoiceVol() {
  if (rkVoiceMuted()) return 0;
  return rkVoiceLevel();
}
function rkApplyVoiceMute(on) {
  var lv = on ? 0 : rkVoiceLevel();
  try { if (typeof rkRtAudio !== 'undefined' && rkRtAudio) rkRtAudio.volume = lv; } catch (e) {}
  try { if (window._rkTtsAudio) window._rkTtsAudio.volume = lv; } catch (e) {}
  try { if (typeof rkSirenGainApply === 'function') rkSirenGainApply(); } catch (e2) {}
}
function rkSetVoiceMute(on) {
  on = !!on;
  window._rkVoiceMuted = on;
  try { localStorage.setItem('rekka_voice_mute', on ? '1' : '0'); } catch (e) {}
  rkApplyVoiceMute(on);
  if (on) {
    try { if (typeof rkTtsStop === 'function') rkTtsStop(true); } catch (e2) {}
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e3) {}
  }
  rkPaintVoiceWave(rkVoiceLevel());
  return on;
}
function rkPaintVoiceWave(nv) {
  try {
    var muted = rkVoiceMuted();
    var el = document.getElementById('rk-vvol-pct');
    if (el) el.textContent = muted ? 'OFF' : Math.round(nv * 100) + '%';
    if (el) el.style.color = muted ? '#b91c1c' : '';
    var box = document.getElementById('rk-vvol');
    if (box) box.classList.toggle('muted', muted);
    var w = document.getElementById('rk-vvol-wave');
    if (w) {
      var bars = w.querySelectorAll('i');
      var base = [0.52, 0.76, 1.0, 0.76, 0.52];
      var sc = muted ? 0.01 : Math.max(0.25, Math.min(1, nv));
      /* v499 — 볼륨이 50%여도 막대가 납작해지지 않게 바닥 높이를 올린다(흰 바탕에서 또렷하게) */
      var lift = muted ? 0.16 : (0.62 + 0.38 * sc);
      for (var i = 0; i < bars.length; i++) {
        bars[i].style.height = Math.max(4, Math.round(16 * base[i] * lift)) + 'px';
        bars[i].style.opacity = muted ? '.28' : '';
      }
    }
    /* v548 — 가로 볼륨 막대도 같은 값으로 맞춘다(알약 ± · 음성 화면 · 슬라이더 양방향) */
    try { if (typeof rkVolRowPaint === 'function') rkVolRowPaint(nv); } catch (eRv) {}
  } catch (e) {}
}
function rkSetVoiceVol(v) {
  var nv = Math.max(0, Math.min(1, Math.round(Number(v) * 20) / 20));   /* v548 — 0(무음)~100(최대), 5% 단위(가로 슬라이더) */
  try { localStorage.setItem('rekka_voice_vol', String(nv)); } catch (e) {}
  window._rkVoiceMuted = false;
  try { localStorage.setItem('rekka_voice_mute', '0'); } catch (eM) {}   /* 볼륨을 직접 맞추면 음소거 해제 */
  try { if (typeof rkRtAudio !== 'undefined' && rkRtAudio) rkRtAudio.volume = nv; } catch (e) {}
  try { if (window._rkTtsAudio) window._rkTtsAudio.volume = nv; } catch (e) {}
  try { if (window.rkVolApplyNow) rkVolApplyNow(); } catch (eVA1) {}   /* v547 — 지금 나오는 소리에 즉시 반영 */
  rkPaintVoiceWave(nv);
  return nv;
}
function rkVoiceVolStep(delta) {
  return rkSetVoiceVol(rkVoiceLevel() + (Number(delta) || 0) * 0.1);
}
function rkVolRowFill(r) {
  try {
    var v = parseFloat(r.value);
    if (!isFinite(v)) v = 100;
    r.style.setProperty('--rk-vol-fill', Math.max(0, Math.min(100, v)) + '%');
  } catch (e) {}
}
function rkVolPctEl(row) {
  if (!row || !row.querySelector) return null;
  return row.querySelector('.rk-vol-pctv') || row.querySelector('.rk-vol-pct');
}
function rkVolMiniPaint(row, pct, muted) {
  try {
    if (!row) return;
    var p = Math.max(0, Math.min(100, Number(pct) || 0));
    var w = row.querySelector('.rk-vol-wave-mini');
    if (w) w.style.setProperty('--rk-vol-amp', String(0.25 + 0.75 * p / 100));
    if (row.classList) {
      row.classList.toggle('muted', !!muted);
      row.classList.toggle('zero', !muted && !(p > 0));
    }
  } catch (e) {}
}
function rkVolRowPaint(nv) {
  try {
    var muted = false;
    try { muted = (typeof rkVoiceMuted === 'function') && rkVoiceMuted(); } catch (e0) {}
    var lv = (typeof nv === 'number' && isFinite(nv)) ? nv : rkVoiceLevel();
    var pct = Math.round(lv * 100);
    if (!isFinite(pct)) pct = 100;
    pct = Math.max(0, Math.min(100, pct));
    var rows = document.querySelectorAll('.rk-vol-row');
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      var r = row.querySelector('.rk-vol-range');
      if (r && !row.__voldrag) { r.value = String(pct); rkVolRowFill(r); }
      var t = rkVolPctEl(row);
      if (t) t.textContent = muted ? 'OFF' : pct + '%';
      rkVolMiniPaint(row, muted ? 0 : pct, muted);
    }
  } catch (e) {}
}
function rkVolRowSet(el) {
  try {
    var v = parseFloat(el && el.value);
    if (!isFinite(v)) return;
    rkSetVoiceVol(v / 100);       /* 저장 + GainNode + 알약·파장까지 즉시 반영 */
    rkVolRowFill(el);
    var row = el.closest ? el.closest('.rk-vol-row') : null;
    var t = rkVolPctEl(row);
    if (t) t.textContent = Math.round(v) + '%';
    rkVolMiniPaint(row, v, false);
  } catch (e) {}
}
try { window.rkVolRowSet = rkVolRowSet; window.rkVolRowPaint = rkVolRowPaint; } catch (eVR) {}
(function () {
  function wire() {
    try {
      var rs = document.querySelectorAll('.rk-vol-range');
      for (var i = 0; i < rs.length; i++) {
        var r = rs[i];
        if (r.getAttribute('data-volwired')) continue;
        r.setAttribute('data-volwired', '1');
        var setDrag = function (on) {
          var row = this.closest ? this.closest('.rk-vol-row') : null;
          if (row) row.__voldrag = !!on;
        };
        r.addEventListener('pointerdown', function () { setDrag.call(this, true); });
        r.addEventListener('pointerup', function () { setDrag.call(this, false); rkVolRowSet(this); });
        r.addEventListener('pointercancel', function () { setDrag.call(this, false); });
        r.addEventListener('change', function () { setDrag.call(this, false); });
        r.addEventListener('touchstart', function () { setDrag.call(this, true); }, {passive: true});
        r.addEventListener('touchend', function () { setDrag.call(this, false); rkVolRowSet(this); }, {passive: true});
        rkVolRowFill(r);
      }
      rkVolRowPaint();
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire);
  else wire();
  try { window.addEventListener('load', wire); } catch (e) {}
})();
try {
  document.addEventListener('DOMContentLoaded', function () {
    rkPaintVoiceWave(rkVoiceLevel());
    setInterval(function () {
      var box = document.getElementById('rk-vvol');
      if (!box) return;
      var sp = false;
      try { if (window.speechSynthesis && speechSynthesis.speaking) sp = true; } catch (e) {}
      try { if (typeof rkRtActive !== 'undefined' && rkRtActive && typeof rkRtAudio !== 'undefined' && rkRtAudio && !rkRtAudio.paused) sp = true; } catch (e) {}
      try { if (window._rkTtsAudio && !window._rkTtsAudio.paused) sp = true; } catch (e) {}
      box.classList.toggle('speaking', sp);
    }, 280);
  });
} catch (e) {}
function say(text, lang, noBrief) {
  if (typeof rkRtActive !== 'undefined' && rkRtActive) {
    /* v344 — 실시간 모드: 브라우저 TTS·별도 response.create 를 쓰지 않는다.
       화면 글만 남기고, run_app_action 실행 중이면 그 글이 도구 결과(function_call_output)로
       OpenAI 에 돌아가 한 목소리로만 답한다(speechSynthesis 절대 실행 금지). */
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (eSc0) {}
    try { rkRtCapAdd(noBrief ? text : (briefSpeech(text) || text)); } catch (eRs) {}
    return;
  }
  var spoken = text;
  /* 자동차 문의 답변을 소리로 안내할 때도 현장 출동 접수 안내를 함께 읽어 준다 */
  if (text && window._vehAt && (Date.now() - window._vehAt) < 6000 && String(text).length > 60) {
    window._vehAt = 0;
    spoken = String(text) + ' ' + VEH_LINE;
  }
  rememberAiSpeech(spoken);
  /* v74 — 짧은 진행·확인 안내("도로 거리를 확인하고 있습니다." · "내비를 실행할까요?")는
     늘 소리로 말해 주고, 긴 답변 본문은 자동으로 읽지 않는다(버튼·말로 요청할 때만). */
  var oneLine = String(spoken || '').replace(/\s+$/, '');
  var shortStatus = oneLine.length > 0 && oneLine.length <= 60 && oneLine.indexOf('\n') < 0;
  /* v77 — '음성으로 실행' 중 말로 물은 차례면 짧은 안내든 긴 답변이든 소리로 읽는다.
     글로 적었거나 모드가 꺼져 있으면 v74 그대로 조용히 화면에만 보여 준다. */
  var hfTalk = rkHfTalkOn();
  if (answerQuiet && !hfTalk) {
    stopSpeaking();
    return;
  }
  var hfDone = hfTalk
    ? function () { try { rkHfAutoDone(); rkTtsPaint(false); rkTtsBubSync(false); } catch (eHd) {} }
    : null;
  if (shortStatus) { speak(oneLine, lang, hfDone); }
  else { speak(noBrief ? spoken : briefSpeech(spoken), lang, hfDone); }
  if (hfTalk) { try { rkHfAutoStart(); } catch (eHs) {} }
}
try {
  if (window.speechSynthesis) {
    refreshKoVoices();
    window.speechSynthesis.onvoiceschanged = function () { refreshKoVoices(); };
    try { window.speechSynthesis.addEventListener('voiceschanged', refreshKoVoices); } catch (e) {}
  }
} catch (e) {}
function openVoice() {
  startListening();
}
var speakTimers = [];
function speakClearTimers() {
  for (var i = 0; i < speakTimers.length; i++) clearTimeout(speakTimers[i]);
  speakTimers = [];
  clearTimeout(speakTimer);
}
function speakLater(fn, ms) {
  var id = setTimeout(fn, ms);
  speakTimers.push(id);
  return id;
}
function stopSpeaking() {
  window._speakToken = (window._speakToken || 0) + 1;
  speakSeq = window._speakToken;
  speakClearTimers();
  try {
    if (window._rkTtsAudio) {
      window._rkTtsAudio.pause();
      window._rkTtsAudio.src = '';
      window._rkTtsAudio = null;
    }
  } catch (eTtsStop) {}
  try {
    if (window.speechSynthesis) {
      try { window.speechSynthesis.pause(); } catch (e0) {}
      window.speechSynthesis.cancel();
      try { window.speechSynthesis.resume(); } catch (e1) {}   /* pause 상태로 굳는 안드로이드 버그 방지 */
    }
  } catch (e) {}
  var orb = document.getElementById('orb');
  if (orb) orb.classList.remove('speaking');
  try { rkHfAutoClear(); } catch (e4) {}   /* v77 — 자동 낭독이었으면 위 버튼·'멈춰' 감시도 닫는다 */
  try { rkHfSpeakEnd(); } catch (e2) {}   /* v65 — 읽기가 멈추면 계속 듣기 재개 */
  try { rkBgmDuck('tts', false); } catch (e3) {}   /* v66 — 읽기를 멈춰도 배경음악은 되돌린다 */
}
var RK_HF_KEY = 'rk-hf-on';
var rkHfOn = false;
var rkHfRec = null;
var rkHfSid = 0;
var rkHfBuf = '';
var rkHfDone = false;
var rkHfSil = null;
var rkHfArm = null;
var rkHfFails = 0;
var rkHfSpeaking = false;
var rkHfAt = 0;
function rkHfSpeech() {
  return window.SpeechRecognition || window.webkitSpeechRecognition;
}
function rkHfPaint() {
  var on = !!(rkHfOn || (typeof rkRtActive !== 'undefined' && rkRtActive));
  var b = document.getElementById('rk-hf-btn');
  if (b) {
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.setAttribute('aria-label', on ? '음성으로 실행 켜짐 — 눌러서 끄기' : '음성으로 실행 꺼짐 — 눌러서 켜기');
    var s = b.querySelector('.hf-st');
    if (s) s.textContent = on ? '켜짐' : '꺼짐';
  }
  /* v557 — 첫 화면 파란 막대 오른쪽 원형 아이콘의 OFF/ON 배지도 같은 상태로 맞춘다 */
  try {
    var oo = document.getElementById('rk-talk-oo');
    var tb = document.getElementById('rk-talk-bar');
    if (oo) {
      oo.textContent = on ? 'ON' : 'OFF';
      oo.classList.toggle('on', on);
      oo.setAttribute('title', on ? '음성 켜짐' : '음성 꺼짐');
    }
    if (tb) {
      tb.classList.toggle('rk-hf-on', on);
      tb.setAttribute('data-hf', on ? 'on' : 'off');
    }
    var mic = document.querySelector('#rk-talk-bar .talk-mic-ico');
    if (mic) mic.setAttribute('aria-label', on ? '음성 켜짐' : '음성 꺼짐 — 막대를 누르면 켜집니다');
  } catch (eOO) {}
}
try { window.rkHfBadge = rkHfPaint; } catch (eHB) {}
function rkHfLive(on) {
  var b = document.getElementById('rk-hf-btn');
  if (b) b.classList.toggle('live', !!on);
}
function rkHfSheetOpen() {
  try {
    var ids = ['cam-sheet', 'customer-reg-sheet', 'partner-reg-sheet', 'voice-fix-sheet', 'rk-fb-sheet'];
    for (var i = 0; i < ids.length; i++) {
      var e = document.getElementById(ids[i]);
      if (!e || e.hidden) continue;
      var r = e.getBoundingClientRect();
      if (r.width > 8 && r.height > 8) return true;
    }
  } catch (e) {}
  return false;
}
function rkHfBlocked() {
  try {
    if (typeof fbHold !== 'undefined' && fbHold) return true;        /* v478 — 피드백 음성 입력 중 */
    if (rkHfSpeaking) return true;                                  /* 레키 목소리 듣는 중 */
    if (rkHfCaptureOn) return true;                                 /* v77 — 끼어든 말을 받아 적는 중 */
    if (document.hidden) return true;
    if (rkHfSheetOpen()) return true;
    if (typeof rkFormSheetOpen === 'function' && rkFormSheetOpen()) return true;
    if (document.body.classList.contains('cam-open')) return true;
    if (typeof listening !== 'undefined' && listening) return true;  /* 말하기 버튼 세션이 쓰는 중 */
    if (typeof recog !== 'undefined' && recog) return true;
    if (typeof dictRec !== 'undefined' && dictRec) return true;
  } catch (e) {}
  return false;
}
function rkHfStopRec() {
  rkHfSid++;
  if (rkHfSil) { clearTimeout(rkHfSil); rkHfSil = null; }
  try { rkHfGuardClear(); } catch (eG) {}   /* v531 — 최대 대기 타이머도 함께 끈다 */
  var rec = rkHfRec;
  rkHfRec = null;
  if (rec) {
    try { rec.onstart = null; rec.onresult = null; rec.onend = null; rec.onerror = null; } catch (e) {}
    try { rec.stop(); } catch (e) {}
    try { rec.abort(); } catch (e) {}
  }
  rkHfLive(false);
}
function rkHfYield() {
  rkHfStopRec();
  try { rkHfBargeStop(); } catch (eY77) {}   /* v77 — 말하기 버튼이 쓰는 동안은 감시도 닫는다 */
  if (rkHfArm) { clearTimeout(rkHfArm); rkHfArm = null; }
  try { setLiveCaption('', false); } catch (e) {}
}
function rkHfLater(ms) {
  if (!rkHfOn) return;
  /* v529(#64368) — 카메라 창이 열려 있는 동안은 메인 음성(계속 듣기)이 마이크를 다시 잡지 않는다 */
  try { if (typeof rkCamIsOpen === 'function' && rkCamIsOpen()) return; } catch (eCam0) {}
  if (typeof fbHold !== 'undefined' && fbHold) return;   /* v478 — 피드백 음성 입력이 마이크를 쓰는 중 */
  if (rkHfArm) clearTimeout(rkHfArm);
  rkHfArm = setTimeout(function () { rkHfArm = null; rkHfListen(); }, ms || 300);
}
var RK_TALK_END_RX = /^(?:나중에얘기하자|나중에얘기해|나중에얘기할래|나중에이야기하자|나중에이야기해|나중에봐|나중에보자|다음에얘기하자|다음에얘기해|다음에봐|다음에보자|이따얘기하자|이따봐|대화종료|대화종료해|대화그만|대화그만해|대화끝|대화마치자|대화마칠래|얘기그만|얘기그만해|얘기끝|말그만|그만얘기하자|이제그만|이제그만해|그만하자)$/;
function rkTalkNorm(txt) {
  return String(txt || '')
    .toLowerCase()
    .replace(/[.!?~,、\u3000"'“”‘’·…-]+/g, '')
    .replace(/\s+/g, '')
    .trim();
}
function rkTalkEndCmd(txt) {
  var s = rkTalkNorm(txt);
  if (!s || s.length > 26) return false;
  return RK_TALK_END_RX.test(s);
}
function rkTalkHangUp() {
  var live = false;
  try { live = !!(rkHfOn || (typeof rkRtActive !== 'undefined' && rkRtActive) || rkHfSpeaking || rkHfAutoSpeak); } catch (eLv) {}
  try { if (typeof rkRtActive !== 'undefined' && rkRtActive && typeof rkRtStop === 'function') rkRtStop(true); } catch (e0) {}
  try { if (rkHfOn) rkHfSet(false); } catch (e1) {}
  try { if (typeof rkHfStopRec === 'function') rkHfStopRec(); } catch (e2) {}
  try { if (typeof rkChatAskStop === 'function') rkChatAskStop(); } catch (e2b) {}
  try { if (typeof rkStandbyStop === 'function') rkStandbyStop(); } catch (e2c) {}
  try { if (typeof rkHfBargeStop === 'function') rkHfBargeStop(); } catch (e2d) {}
  try { stopSpeaking(); } catch (e3) {}
  try { window._lastAsk = null; } catch (e4) {}
  try { window._rkVoiceStandby = false; } catch (e5) {}
  try {
    if (typeof rkEnterChat === 'function') rkEnterChat();
    addBub('ai', ' 네, 여기서 마칠게요.\n다시 말로 대화하시려면 “나랑 대화하자”, 듣기만 켜시려면 “계속 듣기”라고 말씀해 주세요.');
  } catch (e6) {}
  try { setToast(' 음성 대화를 마쳤어요 — 대기 · 터치해서 실행 상태예요.'); } catch (e7) {}
  return live;
}
function rkHfOffCmd(txt) {
  var s = rkTalkNorm(txt);
  if (!s || s.length > 26) return false;
  if (RK_TALK_END_RX.test(s)) return true;
  return /^(?:그만|그만해|그만해줘|그만하자|그만둬|그만둘래|이제그만|이제그만해|계속듣기그만|계속듣기그만해|계속듣기종료|계속듣기꺼|계속듣기꺼줘|듣기그만|듣기그만해|듣기종료|듣기꺼|듣기꺼줘|듣기중지|핸즈프리종료|핸즈프리그만|모드종료|모드그만|모드꺼|종료|엔드|end|off)$/.test(s);
}
function rkHfOnCmd(txt) {
  var s = String(txt || '')
    .toLowerCase()
    .replace(/[.!?~,、\u3000"'“”‘’]+/g, '')
    .replace(/\s+/g, '')
    .trim();
  if (!s || s.length > 20) return false;
  return /^(?:음성으로실행|음성실행|음성으로켜|음성으로켜줘|음성으로시작|음성켜|음성시작|계속듣기|계속듣기실행|계속듣기켜|계속듣기켜줘|계속듣기시작|계속듣기시작해|계속듣기온|계속듣기on|듣기켜|듣기시작|핸즈프리|핸즈프리켜|핸즈프리켜줘|핸즈프리실행|핸즈프리시작|핸즈프리온|핸즈프리on)$/.test(s);
}
function rkHfSet(on, quiet) {
  rkHfOn = !!on;
  try { localStorage.setItem(RK_HF_KEY, rkHfOn ? '1' : '0'); } catch (e) {}
  /* v77 — 모드를 끄면 읽던 소리·'멈춰' 감시·이번 차례 표시를 함께 정리한다 */
  if (!rkHfOn) {
    rkHfTurnAt = 0;
    try { var wasAuto77 = !!rkHfAutoSpeak; rkHfAutoClear(); if (wasAuto77) stopSpeaking(); } catch (e77a) {}
    try { rkHfBargeStop(); } catch (e77b) {}
  }
  else { rkHfGuardFails = 0; try { rkChatAskStop(); } catch (e77c) {} }
  if (!rkHfOn) {
    rkHfStopRec();
    if (rkHfArm) { clearTimeout(rkHfArm); rkHfArm = null; }
    try { setLiveCaption('', false); } catch (e) {}
    var ob = document.getElementById('orb');
    if (ob && ob.classList.contains('listening') && !ob.classList.contains('speaking')) {
      try { vsState(''); } catch (e) {}
    }
  }
  rkHfPaint();
}
function rkHfToggle() {
  if (rkHfOn || rkRtActive) {
    rkHfSet(false);
    if (rkRtActive) rkRtStop(true);
    setToast(' 음성으로 실행을 껐어요. 말할 때는 아래 초록 버튼을 눌러 주세요.');
    return;
  }
  if (!rkHfSpeech() && !window.RTCPeerConnection) {
    /* 미니앱 화면처럼 마이크를 쓸 수 없는 곳 — 켜다 꺼졌다 하지 않고 바로 안내 */
    setToast('이 화면은 음성 인식을 지원하지 않아 음성으로 실행을 켤 수 없어요. 글로 적어 주세요.');
    return;
  }
  if (window.RTCPeerConnection && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    setToast(' 실시간 부드러운 음성 대화를 시작합니다. “그만”이라고 하거나 버튼을 다시 누르면 꺼져요.');
    rkRtStart();
    return;
  }
  rkHfSet(true);
  setToast(' 음성으로 실행을 켰어요.');
  rkHfListen();
}
function rkHfAfterAsk() {
  if (!rkHfOn || (typeof rkRtActive !== 'undefined' && rkRtActive)) return;
  setTimeout(function () {
    if (!rkHfOn || rkHfSpeaking) return;
    if (rkHfBlocked()) return;          /* 창이 열렸으면 닫힐 때 감시견이 돌려놓는다 */
    rkHfListen();
  }, 1500);
}
function rkHfFinish(text) {
  if (!rkHfOn || rkHfDone) return;
  rkHfDone = true;
  rkHfStopRec();
  try { setLiveCaption('', false); } catch (e) {}
  var q = String(text || '').replace(/\s+/g, ' ').trim();
  if (!q) { try { vsState(''); } catch (e) {} rkHfLater(400); return; }
  /* v77 — 읽는 소리가 날 때의 "멈춰"·"조용히"·"그만" 한 마디: 소리만 멈추고 계속 듣는다
     (모드 종료 '그만'보다 먼저 본다 — 읽던 소리를 멈추라고 한 것이지 대화를 끄라는 말이 아니다) */
  if (rkHfQuietCmd(q) && (rkHfAutoSpeak || rkHfSpeaking)) {
    try { window._lastAsk = null; } catch (eQ0) {}
    rkHfShutUp();
    return;
  }
  /* v77 — 앱이 읽은 내 목소리를 되들은 긴 문장은 질문으로 받지 않는다 */
  try { if (rkHfEcho(q)) { rkHfLater(400); return; } } catch (eE0) {}
  /* ④ 모드 종료 명령 — 다른 해석보다 먼저 */
  if (rkHfOffCmd(q)) {
    rkHfSet(false);
    try { rkEnterChat(); addBub('ai', ' 음성으로 실행을 껐어요.\n다시 켜시려면 대화 창 위의 ‘음성으로 실행’을 눌러 주세요.'); } catch (e) {}
    setToast(' 음성으로 실행을 껐어요.');
    try { window._lastAsk = null; } catch (e) {}
    return;
  }
  try { vsState(''); } catch (e) {}
  try { rkAskEcho(q); } catch (e) {}
  try { handleUser(q, true); } catch (e) {}
  rkHfAfterAsk();
}
function rkHfListen() {
  if (!rkHfOn || (typeof rkRtActive !== 'undefined' && rkRtActive)) return false;
  /* v529(#64368) — 카메라가 열려 있으면 메인 음성은 마이크를 양보한다(카메라 안 음성 촬영만 듣는다) */
  try { if (typeof rkCamIsOpen === 'function' && rkCamIsOpen()) return false; } catch (eCam1) {}
  if (typeof fbHold !== 'undefined' && fbHold) return false;   /* v478 — 피드백 음성 입력 중에는 열지 않는다 */
  if (rkHfCaptureOn) return true;          /* v77 — 끼어든 말을 받아 적는 중 — 다른 마이크는 열지 않는다 */
  if (rkHfRec || rkHfArm) return true;
  if (rkHfBlocked()) return false;
  var SR = rkHfSpeech();
  if (!SR) {
    rkHfSet(false);
    setToast('이 브라우저는 음성 인식을 지원하지 않아 음성으로 실행을 켤 수 없어요. 글로 적어 주세요.');
    return false;
  }
  var rec = null;
  try { rec = new SR(); } catch (e) { rkHfLater(900); return false; }
  var sid = ++rkHfSid;
  rkHfRec = rec;
  rkHfBuf = '';
  rkHfDone = false;
  rkHfAt = Date.now();
  try { rkHfGuardClear(); } catch (eG0) {}   /* v531 — 세션을 열 때 최대 대기 시계도 비운다 */
  rec.lang = 'ko-KR';
  rec.interimResults = true;
  rec.continuous = true;
  rec.maxAlternatives = 3;   /* v547 — 후보 3개 중 번호 형식에 가장 가까운 것을 고른다 */
  rec.onstart = function () {
    if (sid !== rkHfSid) return;
    rkHfFails = 0;
    rkHfLive(true);
    try { setLiveCaption('', true); } catch (e) {}
    try { vsState(' 계속 듣고 있어요… 말씀하세요', true); } catch (e) {}
  };
  rec.onresult = function (ev) {
    if (sid !== rkHfSid || rkHfDone) return;
    var fin = '', itr = '';
    try {
      for (var i = ev.resultIndex; i < ev.results.length; i++) {
        var r = ev.results[i];
        var t = (r && r[0] && r[0].transcript) || '';
        if (!t) continue;
        if (r.isFinal) fin += t; else itr += t;
      }
    } catch (e) {}
    rkHfLive(true);
    /* v547 — 번호를 말한 차례면 후보 3개 중 유효한 한국 번호와 가장 가까운 후보를 쓴다 */
    try {
      if (/전화|걸어|연결|번호|다이얼|통화/.test(String(fin || itr || ''))) {
        var best = '', bestLen = -1;
        for (var ri = ev.resultIndex; ri < ev.results.length; ri++) {
          var rr = ev.results[ri];
          if (!rr) continue;
          for (var ai = 0; ai < rr.length; ai++) {
            var cand = String((rr[ai] && rr[ai].transcript) || '');
            var digs = (cand.match(/[0-9]/g) || []).length;
            var chk = rkKrPhoneFix(cand.replace(/[^0-9]/g, ''));
            if (chk.ok) { best = cand; bestLen = 999; break; }
            if (digs > bestLen) { bestLen = digs; best = cand; }
          }
          if (bestLen === 999) break;
        }
        if (best && best !== String(fin || itr || '')) {
          if (fin) fin = best; else itr = best;
        }
      }
    } catch (eAlt) {}
    /* v531 — 확정이든 중간말이든, 이번 발화에서 말이 처음 들린 시각과 1.5초 강제 넘김 타이머를 건다 */
    if (!rkHfFirstAt) rkHfFirstAt = Date.now();
    try { rkHfGuardArm(); } catch (eG1) {}
    var fresh = String(fin || itr || '').replace(/\s+/g, ' ').trim();
    var sofar = String(rkHfBuf + ' ' + fresh).replace(/\s+/g, ' ').trim();
    rkHfHear = sofar;   /* v531 — 잡음 강제 넘김(1.5초)이 읽을 마지막 문장 */
    if (fin) {                       /* v531 — 확정된 말은 0.55초만 더 기다렸다 이어 말한 문장까지 붙여 넘긴다 */
      rkHfLastFinAt = Date.now();
      rkHfBuf = sofar;
      if (rkHfSil) clearTimeout(rkHfSil);
      /* v531 — 짧은 제어·실행 명령(카메라·분석·읽어줘 …)은 기다리지 않고 0ms 즉시 */
      if (rkHoldImmediate(sofar) || rkHoldFast(sofar)) { rkHfSil = null; rkHfFinish(sofar); return; }
      if (itr) { try { setLiveCaption((sofar + ' ' + itr).replace(/\s+/g, ' ').trim(), true); } catch (e0) {} }
      rkHfSil = setTimeout(function () {
        rkHfSil = null;
        if (sid !== rkHfSid || rkHfDone) return;
        rkHfFinish(rkHfBuf);
      }, RK_HOLD_FINAL_MS);
      return;
    }
    if (itr) {
      var shown = sofar;
      try { setLiveCaption(shown, true); } catch (e) {}
      try { vsState(' 계속 듣고 있어요… 말씀하세요', true); } catch (e) {}
      /* v531 — 아직 확정 전이어도 명령어가 분명하면 그 자리에서 실행한다(잡음으로 isFinal 이 안 와도) */
      /* v547 — 전화·카메라·위치·라디오·광고는 중간말에서도 바로 (2음절 이상 확실한 신호만) */
      if (rkQuickIntent(shown)) { rkHfSil = null; rkHfFinish(shown); return; }
      if (rkHoldImmediate(shown) || rkHoldFast(shown)) { rkHfSil = null; rkHfFinish(shown); return; }
      if (rkHfSil) clearTimeout(rkHfSil);
      rkHfSil = setTimeout(function () {
        rkHfSil = null;
        if (sid !== rkHfSid || rkHfDone) return;
        rkHfFinish(shown);   /* 확정 없이 멈춘 말도 들은 대로 넘긴다 */
      }, RK_HOLD_INTERIM_MS);
    }
  };
  rec.onerror = function (ev) {
    if (sid !== rkHfSid) return;
    var err = (ev && ev.error) || '';
    rkHfRec = null;
    rkHfLive(false);
    if (err === 'not-allowed' || err === 'service-not-allowed') {
      rkHfSet(false);
      setToast('마이크 권한이 꺼져 있어 음성으로 실행을 켤 수 없어요. 주소창 옆 마이크를 허용해 주세요.');
      return;
    }
    if (err === 'aborted') { rkHfLater(300); return; }   /* 브라우저가 잠시 닫은 것 — 곧 다시 */
    rkHfFails++;
    var wait = 350;
    if (rkHfFails > 3) wait = 700;
    if (rkHfFails > 8) wait = 1600;
    if (rkHfFails > 16) wait = 3000;
    rkHfLater(err === 'no-speech' ? wait : wait + 120);
  };
  rec.onend = function () {
    if (sid !== rkHfSid) return;
    rkHfRec = null;
    if (rkHfDone) return;
    rkHfLive(false);
    try { setLiveCaption('', false); } catch (e) {}
    rkHfLater(240);                   /* 계속 듣기 — 말이 없어 닫혀도 다시 연다 */
  };
  try { rec.start(); }
  catch (e) { rkHfRec = null; rkHfFails++; rkHfLater(700); return false; }
  return true;
}
function rkHfSpeakBegin() {
  rkHfSpeaking = true;
  if (!rkHfOn) return;
  rkHfStopRec();
  if (rkHfArm) { clearTimeout(rkHfArm); rkHfArm = null; }
  try { setLiveCaption('', false); } catch (e) {}
  var ob = document.getElementById('orb');
  if (ob && ob.classList.contains('listening') && !ob.classList.contains('speaking')) {
    try { vsState(''); } catch (e) {}
  }
}
function rkHfSpeakEnd() {
  rkHfSpeaking = false;
  try { rkHfBargeStop(); } catch (eB77) {}   /* v77 — 읽기가 끝나면 '멈춰' 감시를 닫는다 */
  if (!rkHfOn) return;
  rkHfLater(180);
}
var rkMediaLast = null;
var rkMediaAskAt = 0;
function rkMediaRemember(shot) {
  if (!shot || !shot.file) return;
  rkMediaLast = {
    kind: (shot.kind === 'video' ? 'video' : 'photo'),
    files: [shot.file],
    name: shot.name || '',
    bub: shot.bub || null,
    at: Date.now()
  };
  rkMediaAskAt = 0;
}
function rkMediaFresh() {
  return !!(rkMediaLast && rkMediaLast.files && rkMediaLast.files.length
    && (Date.now() - rkMediaLast.at) < 15 * 60 * 1000);
}
function rkKoDigits(s) {
  var map = { '공': '0', '영': '0', '일': '1', '이': '2', '삼': '3', '사': '4', '오': '5', '육': '6', '칠': '7', '팔': '8', '구': '9' };
  var out = '', hit = 0, i, ch;
  for (i = 0; i < s.length; i++) {
    ch = s.charAt(i);
    if (map[ch] != null) { out += map[ch]; hit++; }
    else if (/[0-9]/.test(ch)) { out += ch; hit++; }
    else if (/[\s\-.]/.test(ch)) out += ch;
    else if (hit && (ch === '에' || ch === '로' || ch === '번' || ch === '호')) continue;   /* "공일공에"·"010으로" */
    else break;                      /* 다른 글자가 나오면 거기서 끊는다 */
  }
  return hit >= 8 ? out : '';
}
function rkPhoneOf(t) {
  var s = String(t || '');
  var list = [s, s.replace(/[^0-9]/g, ''), rkKoDigits(s)];
  for (var i = 0; i < list.length; i++) {
    var x = list[i];
    if (!x) continue;
    var m = x.match(/(0[0-9]{1,2})[^0-9]{0,3}([0-9]{3,4})[^0-9]{0,3}([0-9]{4})/);
    if (m) return m[1] + '-' + m[2] + '-' + m[3];
    m = x.match(/(0[0-9]{1,2})([0-9]{3,4})([0-9]{4})/);
    if (m) return m[1] + '-' + m[2] + '-' + m[3];
  }
  return '';
}
function rkMediaBody(isVid) {
  var t = '[렉카연대 현장 ' + (isVid ? '영상' : '사진') + '] ' + new Date().toLocaleString('ko-KR');
  try {
    if (typeof lastLat !== 'undefined' && lastLat && typeof lastLng !== 'undefined' && lastLng) {
      t += '\n• 위치: 위도 ' + lastLat + ' | 경도 ' + lastLng;
      t += '\n• 카카오맵: https://map.kakao.com/link/map/내위치,' + lastLat + ',' + lastLng;
    }
  } catch (e) {}
  return t;
}
function rkPendSay(txt) {
  var prev = answerQuiet;
  answerQuiet = !rkAutoVoice;         /* v74 — 자동 음성안내를 켰을 때만 소리로 안내한다 */
  try { say(txt, null, true); } catch (e) {}
  answerQuiet = prev;
}
function rkPendEcho(txt) {
  try { rkEnterChat(); addBub('me', txt); } catch (e) {}
}
function rkMediaSend(target) {
  if (!rkMediaFresh()) {
    try { rkEnterChat(); } catch (e) {}
    addBub('ai', ' 방금 찍은 사진·영상이 없어요.\n카메라로 먼저 찍으시면 “방금 찍은 사진 보내줘” 한 마디로 바로 보낼 수 있어요.');
    rkPendSay('방금 찍은 사진이나 영상이 없어요. 카메라로 먼저 찍어 주세요.');
    return;
  }
  var m = rkMediaLast;
  var isVid = (m.kind === 'video');
  var label = isVid ? '영상' : '사진';
  var room = !target || /상황실|사무실|본사|회사|대표/.test(String(target));
  var num = room ? '010-4949-1079' : String(target);
  var where = room ? '상황실(010-4949-1079)' : num;
  var body = rkMediaBody(isVid);
  var name = m.name || ('렉카연대_현장' + label + '_' + Date.now() + (isVid ? '.webm' : '.jpg'));
  try { rkEnterChat(); } catch (e0) {}
  addBub('ai', ' 방금 찍은 ' + label + '을 ' + where + ' 로 보냅니다.\n공유 창이 열리면 문자 | 카카오톡을 골라 주세요. (공유가 안 되면 폰에 저장한 뒤 문자에 첨부해 주세요.)');
  rkPendSay('방금 찍은 ' + label + '을 ' + (room ? '상황실' : num) + ' 로 보냅니다.');
  var saveFile = function () {
    try {
      var u = URL.createObjectURL(m.files[0]);
      var a = document.createElement('a');
      a.href = u;
      a.download = name;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { try { URL.revokeObjectURL(u); } catch (e) {} }, 4000);
    } catch (e) {}
  };
  var bySms = function () {
    saveFile();
    setToast(' ' + label + '을 저장했어요. ' + where + ' 문자에서 + 로 방금 저장한 파일을 첨부해 주세요.');
    setTimeout(function () {
      try {
        var a = document.createElement('a');
        a.href = 'sms:' + String(num).replace(/[^0-9]/g, '') + '?body=' + encodeURIComponent(body);
        document.body.appendChild(a);
        a.click();
        a.remove();
      } catch (e) {}
    }, 450);
  };
  if (navigator.share && m.files[0]) {
    try {
      var pr = navigator.share({ files: m.files, title: '렉카연대 현장 ' + label, text: body });
      if (pr && pr.then) {
        pr.then(function () {
          setToast(' 공유 창에서 문자를 골라 ' + where + ' 로 보내 주세요.');
        }, function (err) { if (!err || err.name !== 'AbortError') bySms(); });
      } else {
        setToast(' 공유 창에서 문자를 골라 ' + where + ' 로 보내 주세요.');
      }
      return;
    } catch (e) { bySms(); return; }
  }
  bySms();
}
function rkPendAsk(txt) {
  var s = String(txt || '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!s) return false;
  var num = rkPhoneOf(s);
  /* ① "어느 번호나 상황실?" 하고 기다리는 중 — 번호 | 상황실 한 마디면 바로 보낸다 */
  if (rkMediaAskAt && (Date.now() - rkMediaAskAt) < 90000) {
    if (num) { rkMediaAskAt = 0; rkPendEcho(txt); rkMediaSend(num); return true; }
    if (/^(?:상황실|사무실|본사|회사|대표|상황실로|상황실에|상황실로 보내|상황실 보내|상황실로 보내줘)$/.test(s.replace(/[.!?~,「」"'“”]/g, '').trim())) {
      rkMediaAskAt = 0;
      rkPendEcho(txt);
      rkMediaSend('상황실');
      return true;
    }
    rkMediaAskAt = 0;            /* 다른 말이면 대기를 풀고 새 질문으로 */
  }
  if (!rkMediaFresh()) return false;
  if (!/(사진|영상|동영상|방금|아까|조금 전|그거|이거|컷)/.test(s)) return false;
  if (!/(보내|전송|공유|전달|발송)/.test(s)) return false;
  if (/요금표|견적서|계산서|청구서|명함|로고|분석/.test(s)) return false;   /* 다른 파일·다른 길로 */
  if (num) { rkPendEcho(txt); rkMediaSend(num); return true; }
  rkMediaAskAt = Date.now();
  try { rkEnterChat(); } catch (e0) {}
  addBub('ai', '어느 번호나 상황실 중 어디로 보낼까요?\n예) “010-1234-5678” 또는 “상황실”');
  rkPendSay('어느 번호나 상황실 중 어디로 보낼까요? 번호를 말하거나 상황실이라고 말씀해 주세요.');
  return true;
}
(function () {
  function boot() {
    var saved = '0';
    try { saved = localStorage.getItem(RK_HF_KEY) || '0'; } catch (e) {}
    rkHfOn = (saved === '1');
    rkHfPaint();
    if (!rkHfOn) return;
    var kick = function () {
      try { document.removeEventListener('pointerdown', kick, true); } catch (e) {}
      try { document.removeEventListener('touchstart', kick, true); } catch (e) {}
      try { document.removeEventListener('keydown', kick, true); } catch (e) {}
      setTimeout(function () { if (!rkHfOn) return; rkHfListen(); }, 80);
    };
    try { document.addEventListener('pointerdown', kick, true); } catch (e) {}
    try { document.addEventListener('touchstart', kick, true); } catch (e) {}
    try { document.addEventListener('keydown', kick, true); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  /* 감시견 — 창이 닫혔거나 인식이 조용히 멈춰 있어도 3초마다 다시 살린다 */
  setInterval(function () {
    if (!rkHfOn) return;
    if (rkHfRec && rkHfAt && !rkHfBuf && (Date.now() - rkHfAt) > 45000) rkHfStopRec();
    rkHfListen();
  }, 3000);
  try {
    document.addEventListener('visibilitychange', function () {
      if (!rkHfOn) return;
      if (document.hidden) rkHfYield();
      else rkHfLater(500);
    });
  } catch (e) {}
})();
var dictRec = null, dictInp = null, dictBtn = null, dictBase = '', dictTimer = null;
var dictPre = '', dictPost = '', dictCaret = 0;
function rkDictJoin(base, said) {
  var b = String(base || '').replace(/\s+$/, '');
  var t = String(said || '').replace(/\s+/g, ' ').replace(/^\s+/, '');
  if (!b) return t.replace(/\s+$/, '');
  if (!t.trim()) return b;
  return b + (b.slice(-1) === ' ' ? '' : ' ') + t;
}
function rkDictCompose(pre, said, post) {
  var p = String(pre == null ? '' : pre);
  var q = String(post == null ? '' : post);
  var t = String(said || '').replace(/\s+/g, ' ').replace(/^\s+/, '');
  if (!t.trim()) return p + q;
  if (p && !/\s$/.test(p)) p += ' ';
  if (q && !/^[\s.,!?)]/.test(q)) q = ' ' + q;
  return p + t.replace(/\s+$/, '') + q;
}
function rkDictStop() {
  clearTimeout(dictTimer);
  dictTimer = null;
  if (dictBtn) {
    dictBtn.classList.remove('on');
    dictBtn.setAttribute('data-on', '0');
  }
  if (dictRec) {
    try { dictRec.onresult = null; dictRec.onend = null; dictRec.onerror = null; } catch (e) {}
    try { dictRec.stop(); } catch (e) {}
    try { dictRec.abort(); } catch (e) {}
  }
  dictRec = null; dictInp = null; dictBtn = null; dictBase = '';
}
function rkDictToggle(btn, field) {
  var inp = field || null;          /* 차량 정보 입력 칸(차종 | 메모)에서만 쓴다 (#22000) */
  if (!inp) return;
  if (dictRec && dictInp === inp) { rkDictStop(); return; }   /* 같은 칸 마이크를 다시 누르면 끝 */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    setToast('이 브라우저는 음성 받아쓰기를 지원하지 않아요. 글로 적어 주세요.');
    try { inp.focus(); } catch (e) {}
    return;
  }
  rkDictStop();
  stopSpeaking();
  try { if (listening) stopListening(); } catch (e) {}
  try { rkHfYield(); } catch (e) {}   /* v65 — 받아쓰기 마이크와 겹치지 않게 */
  dictInp = inp;
  dictBtn = btn || null;
  dictBase = String(inp.value || '');
  /* 마이크를 누른 순간의 커서 위치 — 있던 글은 그대로 두고 그 자리에 받아 적는다 */
  var at = dictBase.length;
  try {
    if (typeof inp.selectionStart === 'number' && typeof inp.selectionEnd === 'number') {
      at = Math.min(inp.selectionStart, inp.selectionEnd);
      if (at < 0) at = dictBase.length;
    }
  } catch (e) {}
  dictCaret = at;
  dictPre = dictBase.slice(0, at);
  dictPost = dictBase.slice(at);
  var rec = new SR();
  dictRec = rec;
  rec.lang = 'ko-KR';
  rec.interimResults = true;
  rec.continuous = true;
  rec.maxAlternatives = 1;
  if (dictBtn) { dictBtn.classList.add('on'); dictBtn.setAttribute('data-on', '1'); }
  function paint(said) {
    if (dictInp !== inp) return;
    var v = rkDictCompose(dictPre, said, dictPost);
    if (inp.value !== v) {
      inp.value = v;
      try { inp.dispatchEvent(new Event('input', {bubbles: true})); } catch (e) {}
    }
    /* 받아쓴 말 끝에 커서를 두어, 이어 말하거나 손으로 고치기 쉽게 */
    try {
      var end = (dictPre && !/\s$/.test(dictPre) ? dictPre.length + 1 : dictPre.length)
        + String(said || '').replace(/\s+/g, ' ').replace(/^\s+/, '').replace(/\s+$/, '').length;
      if (end >= 0 && end <= v.length) inp.setSelectionRange(end, end);
    } catch (e) {}
    try { inp.scrollTop = inp.scrollHeight; } catch (e) {}
  }
  function arm() {
    clearTimeout(dictTimer);
    dictTimer = setTimeout(function () {
      if (dictRec === rec) { try { rec.stop(); } catch (e) {} }
    }, 2600);
  }
  rec.onresult = function (ev) {
    if (dictRec !== rec) return;
    var fin = '', mid = '';
    for (var i = 0; i < ev.results.length; i++) {
      var r = ev.results[i];
      var t = (r && r[0] && r[0].transcript) || '';
      if (r && r.isFinal) fin += t; else mid += t;
    }
    paint(fin + mid);
    arm();
  };
  rec.onerror = function () { rkDictStop(); };
  rec.onend = function () { if (dictRec === rec) rkDictStop(); };
  try { rec.start(); arm(); } catch (e) {
    rkDictStop();
    setToast('마이크를 켜지 못했어요. 마이크 권한을 확인해 주세요.');
  }
}
function stopListening() {
  voiceSessionId++;
  clearTimeout(silenceTimer);
  if (recog) {
    try { recog.onresult = null; recog.onend = null; recog.onerror = null; } catch (e) {}
    try { recog.abort(); } catch (e) {}
  }
  recog = null;
  listening = false;
  setLiveCaption('', false);
  vsState('');
}
var vIdlePlaceholder = null;
function setLiveCaption(txt, on) {
  var inp = document.getElementById('v-input');
  if (!inp) return;
  var form = inp.form || document.querySelector('.ask');
  var v = String(txt == null ? '' : txt);
  if (inp.value !== v) inp.value = v;
  if (on) rkVoiceEcho = '';                                /* 새로 듣기 시작하면 남겨 둔 자막은 지운다 */
  try { inp.scrollLeft = inp.scrollWidth; } catch (e) {}   /* 말이 이어지면 끝부분이 보이게 */
  if (vIdlePlaceholder === null) {
    try { vIdlePlaceholder = inp.getAttribute('placeholder') || ' '; } catch (e) { vIdlePlaceholder = ' '; }
  }
  try { inp.setAttribute('placeholder', on ? ' 듣는 중…' : vIdlePlaceholder); } catch (e) {}
  if (form && form.classList) form.classList.toggle('live', !!on);
}
var rkVoiceEcho = '';
function rkAskEcho(txt) {
  var inp = document.getElementById('v-input');
  var v = String(txt == null ? '' : txt).replace(/\s+/g, ' ').trim();
  if (!inp || !v) return;
  inp.value = v;
  rkVoiceEcho = v;
  var form = inp.form || document.querySelector('.ask');
  if (form && form.classList) form.classList.remove('live');
  if (vIdlePlaceholder === null) {
    try { vIdlePlaceholder = inp.getAttribute('placeholder') || ' '; } catch (e) { vIdlePlaceholder = ' '; }
  }
  try { inp.setAttribute('placeholder', vIdlePlaceholder); } catch (e) {}
  try { inp.scrollLeft = 0; } catch (e) {}
}
function rkEchoSelect() {
  var inp = document.getElementById('v-input');
  if (!inp || !rkVoiceEcho || inp.value !== rkVoiceEcho) return;
  setTimeout(function () { try { inp.select(); } catch (e) {} }, 0);
}
(function () {
  function bindEcho() {
    var inp = document.getElementById('v-input');
    if (!inp || inp._rkEchoBound) return;
    inp._rkEchoBound = 1;
    inp.addEventListener('focus', rkEchoSelect);
    inp.addEventListener('click', rkEchoSelect);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindEcho);
  else bindEcho();
})();
var RK_RESTART_RE = /^(?:아|아니|아니야|아까)?\s*(?:다시|다시\s*말할게|다시\s*말할께|다시\s*말할래|다시\s*말씀(?:해|해요)?|다시\s*시작|다시\s*해(?:줘|주세요)?|다시\s*한번|처음부터(?:\s*다시)?|정정(?:해|해\s*줘)?|틀렸(?:음|어|다|네|습니다)|틀림|잘못\s*(?:말했|말함|얘기했|말씀했|입력했|적었)(?:어|네|음|다|요)?)$/;
function rkRestartAsk(text) {
  var t = String(text || '').replace(/[.!?~,、"'“”]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t || t.length > 24) return false;
  if (/녹음|동의서|구난\s*동의|계산서로|이미지로/.test(t)) return false;   /* 구난동의서 녹음 명령과 분리 */
  if (!RK_RESTART_RE.test(t)) return false;
  if (rkFormSheetOpen()) return false;   /* 계산서 | 구난동의서 | 등록 시트가 열려 있으면 기존 정정 팝업 유지 */
  return true;
}
function rkFormSheetOpen() {
  function shown(id) {
    var e = document.getElementById(id);
    if (!e || e.hidden) return false;
    var r = e.getBoundingClientRect();
    return r.width > 8 && r.height > 8;
  }
  if (shown('customer-reg-sheet') || shown('partner-reg-sheet') || shown('voice-fix-sheet')) return true;
  var fb = document.getElementById('fv-body');
  if (fb && !fb.hidden) {
    var sec = fb.querySelector('#calc-box, #consent-box');
    if (sec) { var r2 = sec.getBoundingClientRect(); if (r2.width > 8 && r2.height > 8) return true; }
  }
  return false;
}
function rkRestartListening() {
  awaiting = '';
  try { stopSpeaking(); } catch (e) {}
  try { stopListening(); } catch (e) {}
  setLiveCaption('', false);
  rkVoiceEcho = '';
  var inp = document.getElementById('v-input');
  if (inp) inp.value = '';
  addBub('ai', '네, 다시 말씀해 주세요!');
  say('네, 다시 말씀해 주세요!');
  rkEnterChat();
  setTimeout(function () {
    try { if (typeof startListening === 'function') startListening(); } catch (e) {}
  }, 320);
}
function cancelPendingAnswer() {
  askSeq++;
  clearTimeout(typingTimer);
  if (typingBub && typingBub.parentNode) typingBub.parentNode.removeChild(typingBub);
  typingBub = null;
  var orb = document.getElementById('orb');
  if (orb) orb.classList.remove('thinking');
}
var RK_HOLD_MS = 750;
var RK_HOLD_FINAL_MS = 550;
var RK_HOLD_INTERIM_MS = 950;
var RK_HOLD_MAX_MS = 1500;
/* v800 — 2~3m 원거리 발화: 브라우저 AGC·노이즈 억제·에코 제거 유지 + 48kHz 샘플레이트(16kHz 이상 유지) */
var RK_MIC_CONSTRAINTS = { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1, sampleRate: { ideal: 48000 } };
function rkMicAudio() {
  try { return { audio: RK_MIC_CONSTRAINTS }; } catch (e) { return { audio: true }; }
}
function rkHoldNorm(t) {
  return String(t || '').replace(/[\s.,!?~'"“”‘’·…ㆍ‥\-]+/g, '');
}
function rkHoldImmediate(t) {
  var s0 = rkHoldNorm(t);
  if (!s0 || s0.length > 18) return false;
  return /^(창닫기|창닫아|전체닫기|전체창닫기|모든창닫기|모두닫기|다닫아|다닫기|첫화면|첫화면이동|처음으로|홈으로|메인으로|초기화면|이전|이전단계|이전화면|뒤로|뒤로가기|그만|그만해|스톱|멈춰|중지|찍어|찰칵|촬영|닫아|닫기|카메라|카메라열|카메라열기|카메라열어|카메라켜|카메라켜줘|카메라실행|카메라실행해|사진|사진찍|사진찍기|사진찍어|사진찍어줘|사진촬영|동영상|동영상찍|동영상찍기|동영상찍어|동영상켜|문서찍기|문서찍어|문서촬영|문서스캔|서류찍기|서류찍어|분석|분석해|분석해줘|분석해봐|내용분석|사진분석|판독|판독해|판독해줘|판독해봐|읽어|읽어줘|읽어주세요|내용읽어|내용읽어줘|내용말해|내용말해줘|말해줘|말해줘요|들려줘|나랑얘기해|나랑얘기|나랑말해|나랑대화해|위치기반|현위치|내위치|메뉴|메뉴열어|전체화면)$/.test(s0);
}
var RK_CMD_OTHER = /(단속|블랙박스|블박|cctv|감시|교통|설치|수리|렌즈|기기|화질|메모리|재생|편집|송출|방송|어플|녹음|마이크|말고|안돼|안되|못해|싫어)/;
function rkHoldFast(t) {
  var s = rkHoldNorm(t).toLowerCase();
  if (!s || s.length > 30) return false;
  if (RK_CMD_OTHER.test(s)) return false;
  if (/(카메라|캠)/.test(s) && /(열|켜|실행|시작|띄|보여|찍|촬영)/.test(s)) return true;
  if (/(분석|판독|내용읽|읽어|들려줘|문서찍|문서촬영|문서스캔|서류찍|나랑얘기|나랑말|나랑대화|위치기반|현위치|내위치|전체화면)/.test(s)) return true;
  return false;
}
var rkHfFirstAt = 0;
var rkHfHear = '';
var rkHfGuardT = null;
var rkHfGuardN = 0;
var rkHfLastFinAt = 0;
function rkHfGuardArm() {
  if (rkHfGuardT) return;
  var left;
  if (rkHfGuardN > 0) left = 1000;
  else {
    left = RK_HOLD_MAX_MS - (Date.now() - (rkHfFirstAt || Date.now()));
    if (left < 150) left = 150;
  }
  rkHfGuardT = setTimeout(function () {
    rkHfGuardT = null;
    if (!rkHfOn || rkHfDone) return;
    var q = String(rkHfBuf || rkHfHear || '').replace(/\s+/g, ' ').trim();
    if (!q) { try { rkHfGuardArm(); } catch (e0) {} return; }   /* 아직 한 마디도 없으면 다시 기다린다 */
    if (rkHfLastFinAt && (Date.now() - rkHfLastFinAt) < 1100 && rkHfGuardN < 3) { rkHfGuardN++; rkHfGuardArm(); return; }
    try { rkHfFinish(q); } catch (e) {}   /* 확정이 안 와도 여기서 끊고 넘긴다 */
  }, left);
}
function rkHfGuardClear() {
  if (rkHfGuardT) { try { clearTimeout(rkHfGuardT); } catch (e) {} rkHfGuardT = null; }
  rkHfFirstAt = 0;
  rkHfHear = '';
  rkHfGuardN = 0;
  rkHfLastFinAt = 0;
}
function rkVoiceClickVisible(ut) {
  try {
    var clean = String(ut || '').replace(/(?:해\s*줘|눌러\s*줘|열어\s*줘|실행해\s*줘|보여\s*줘|줘|좀|[.!?,\s])/g, '').trim();
    if (!clean || clean.length < 2) return false;
    var els = document.querySelectorAll('button, a[href]');
    for (var i = els.length - 1; i >= 0; i--) {
      var el = els[i];
      if (!el || el.offsetParent === null) continue;
      if (el.closest && el.closest('#v-log')) {
        var txt = String(el.textContent || '').replace(/[^\uAC00-\uD7A3a-zA-Z0-9]/g, '').trim();
        if (!txt || txt === '이미지저장' || txt === '음성으로듣기' || txt === '음성멈추기') continue;
        if (txt === clean || (clean.length >= 3 && txt.indexOf(clean) !== -1)) {
          el.click();
          return true;
        }
      }
    }
  } catch (eVc) {}
  return false;
}
var rkRtInAction = false;
var rkRtFetchN = 0;
(function () {
  try {
    if (window._rkRtFetchHooked || typeof window.fetch !== 'function') return;
    window._rkRtFetchHooked = 1;
    var origFetch = window.fetch;
    window.fetch = function () {
      rkRtFetchN++;
      var pr;
      try { pr = origFetch.apply(this, arguments); }
      catch (eF) { rkRtFetchN = Math.max(0, rkRtFetchN - 1); throw eF; }
      var done = function () { rkRtFetchN = Math.max(0, rkRtFetchN - 1); };
      try { pr.then(done, done); } catch (eT) { done(); }
      return pr;
    };
  } catch (eHook) {}
})();
var rkRtCap = null;
var rkRtToolDone = {};
function rkRtCapStart() { rkRtCap = { text: '', at: Date.now() }; }
function rkRtCapAdd(t) {
  if (!rkRtCap) return;
  var s = String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
  if (!s) return;
  if (/확인하고 있어요|잠시만 기다려|조회하고 있어요|계산하고 있어요|불러오는 중/.test(s) && s.length < 90) return;
  if (s.length > 400) s = s.slice(0, 400);
  if (rkRtCap.text.indexOf(s) >= 0) return;
  rkRtCap.text = rkRtCap.text ? (rkRtCap.text + ' ' + s) : s;
  rkRtCap.at = Date.now();
}
function rkRtCapTake() {
  var t = rkRtCap ? String(rkRtCap.text || '').trim() : '';
  rkRtCap = null;
  return t.slice(0, 700);
}
var RK_HALLUC_SCRIPT = /[\u0400-\u04FF\u0530-\u058F\u0590-\u05FF\u0600-\u06FF\u0700-\u074F\u0750-\u077F\u0780-\u07BF\u08A0-\u08FF\u0900-\u097F\u0980-\u09FF\u0A00-\u0A7F\u0A80-\u0AFF\u0B00-\u0B7F\u0B80-\u0BFF\u0C00-\u0C7F\u0C80-\u0CFF\u0D00-\u0D7F\u0D80-\u0DFF\u0E00-\u0E7F\u0E80-\u0EFF\u0F00-\u0FFF\u1000-\u109F\u10A0-\u10FF\u1200-\u137F\u1780-\u17FF\u1800-\u18AF\uAA60-\uAA7F]/;
function rkTrInterpretOn() {
  try { if (document.body && document.body.classList.contains('tr-open')) return true; } catch (e0) {}
  try { var sh = document.getElementById('tr-sheet'); if (sh && !sh.hidden) return true; } catch (e1) {}
  return false;
}
function rkRtForeignHalluc(t) {
  var s = String(t == null ? '' : t);
  if (!s) return false;
  if (!RK_HALLUC_SCRIPT.test(s)) return false;   /* 특수 외국어 문자 없음 — 한국어·영어·중국어·일본어·베트남어·숫자 */
  if (/[가-힣]/.test(s)) return false;           /* 한글이 섞여 있으면 한국어 발화 */
  if (rkTrInterpretOn()) return false;           /* 5개국어 통역 창이 열려 있으면 그대로 */
  return true;
}
try { window.rkRtForeignHalluc = rkRtForeignHalluc; } catch (eFH) {}
function rkRtFixHeard(s) {
  /* v591(#85382·#85384) — 잡음이 만든 제3외국어 환각 전사는 빈 문자열로 버린다(자막·말풍선 0) */
  if (rkRtForeignHalluc(s)) return '';
  s = String(s || '')
    .replace(/([가-힣0-9.]+)\s+\1(\s+\1)*/g, '$1')
    .replace(/(견인|구난|요금|비용|출동|윈치|크레인|특장차|위험물)\1+/g, '$1')
    .replace(/건인|경인(?=\s*비|\s*요금|\s*차|$)/g, '견인')
    .replace(/구단(?=\s*비|\s*요금|\s*작업|$)/g, '구난')
    .replace(/윈지|운치/g, '윈치')
    .replace(/탱크로니/g, '탱크로리')
    .replace(/위엄물|위헌물/g, '위험물')
    .replace(/티지|티쥐/g, 'TG')
    .replace(/아이지/g, 'IG')
    .replace(/에이치지|에이취지/g, 'HG')
    .replace(/엑스지/g, 'XG')
    .replace(/지엔세븐|지엔7/g, 'GN7')
    .replace(/디엔에잇|디엔8/g, 'DN8')
    .replace(/엘에프/g, 'LF')
    .replace(/와이에프/g, 'YF')
    .replace(/엔에프/g, 'NF')
    .replace(/이에프/g, 'EF')
    .replace(/비엠더블유|비엠더블류|비엠따블유|비엠/g, 'BMW')
    .replace(/엠케이엑스|엠케익스/g, 'MKX')
    .replace(/케이(?:쓰리|삼|3)/g, 'K3')
    .replace(/케이(?:파이브|오|5)/g, 'K5')
    .replace(/케이(?:세븐|칠|7)/g, 'K7')
    .replace(/케이(?:에잇|팔|8)/g, 'K8')
    .replace(/케이(?:나인|구|9)/g, 'K9')
    .replace(/에스엠(3|5|6|7|삼|오|육|칠)?/g, function(_, n){ var m={삼:"3",오:"5",육:"6",칠:"7"}; return "SM"+(m[n]||n||""); })
    .replace(/큐엠(3|5|6|삼|오|육)?/g, function(_, n){ var m={삼:"3",오:"5",육:"6"}; return "QM"+(m[n]||n||""); })
    .replace(/엑스엠(3|삼)?/g, 'XM3')
    .replace(/디피에프/g, 'DPF')
    .replace(/에스씨알/g, 'SCR')
    .replace(/에이비에스/g, 'ABS')
    .replace(/이비에스/g, 'EBS')
    .replace(/피티오/g, 'PTO')
    .replace(/에스유브이/g, 'SUV')
    .replace(/알브이/g, 'RV')
    .replace(/씨알브이/g, 'CR-V')
    .replace(/특자차/g, '특장차')
    .replace(/([가-힣A-Za-z0-9])(?:낀지|까징|까쥐|꺼지|까정|까진)(?=\s|견인|구난|거리|요금|비용|출동|이동|탁송|$)/g, '$1까지 ')
    .replace(/(?:^|\s)(?:낀지|까징|까쥐|꺼지|까정|까진)(?=\s*견인|\s*구난|\s*거리|\s*요금|\s*비용|\s*출동|\s*이동|\s*탁송|$)/g, '까지 ')
    .replace(/(\d+(?:\.\d+)?)\s*(?:ton|to|t)\b/gi, '$1톤')
    .replace(/(메가|메가트럭)\s*\d{2,3}\s*(?:마력)?/g, '메가트럭')
    .replace(/(\d+(?:\.\d+)?\s*톤)\s*(?:780|770|750|730|700|660|650|640|630|625|620|600|590|580|578|570|560|550|540|530|520|510|500|490|480|476|470|460|450|449|440|430|428|421|420|410|400|394|390|380|370|360|354|350|340|330|326|325|320|310|300|299|290|280|272|270|260|250|240|238|235|225|220|215|210|206|190|186|185|180|170|160|150|140|135|133|130|126)(?=\s|[가-힣]|$)/g, '$1 ')
    .replace(/(?:^|(?<=[^0-9.]))(25\.5|25|18|16|15|14|11|9\.5|8\.5|8|5|4\.5|3\.5|2\.5|1)(?:780|770|750|730|700|660|650|640|630|625|620|600|590|580|578|570|560|550|540|530|520|510|500|490|480|476|470|460|450|449|440|430|428|421|420|410|400|394|390|380|370|360|354|350|340|330|326|325|320|310|300|299|290|280|272|270|260|250|240|238|235|225|220|215|210|206|190|186|185|180|170|160|150|140|135|133|130|126)(?=\s|[가-힣]|$)/g, '$1톤 ')
    .replace(/(?:780|770|750|730|700|660|650|640|630|625|620|600|590|580|578|570|560|550|540|530|520|510|500|490|480|476|470|460|450|449|440|430|428|421|420|410|400|394|390|380|370|360|354|350|340|330|326|325|320|310|300|299|290|280|272|270|260|250|240|238|235|225|220|215|210|206|190|186|185|180|170|160|150|140|135|133|130|126)(\d{1,2}(?:\.\d+)?\s*(?:톤|ton|to|t))/gi, '$1');
  var ut = String(s == null ? '' : s).trim();
  if (!ut) return '';
  ut = ut
    .replace(/일\s*점\s*오\s*톤/g, '1.5톤')
    .replace(/이\s*점\s*오\s*톤/g, '2.5톤')
    .replace(/삼\s*점\s*오\s*톤/g, '3.5톤')
    .replace(/사\s*점\s*오\s*톤/g, '4.5톤')
    .replace(/오\s*점\s*오\s*톤/g, '5.5톤')
    .replace(/일\s*점\s*사\s*톤/g, '1.4톤')
    .replace(/일\s*점\s*이\s*톤/g, '1.2톤')
    .replace(/냉탑/g, '냉동탑차').replace(/프라마/g, '프리마').replace(/노브스/g, '노부스');
  return ut
    .replace(/배송\s*(?:IC|아이시|아이씨)/gi, '매송IC')
    .replace(/메송\s*(?:IC|아이시|아이씨)?/gi, '매송IC')
    .replace(/매송\s*(?:IC|아이시|아이씨)/gi, '매송IC')
    .replace(/켜는\s*(?:요금|비용|견적)/g, '견인 요금')
    .replace(/아이시|아이씨/g, 'IC')
    .replace(/보통\s*(?:처리하는|차량)/g, '1톤 차량')
    .replace(/(?:일\s*톤|일\s*턴)/g, '1톤')
    .replace(/(?:이\s*톤|이\s*턴)/g, '2톤')
    .replace(/(?:삼\s*톤|삼\s*턴)/g, '3톤')
    .replace(/(?:사\s*톤|사\s*턴)/g, '4톤')
    .replace(/(?:오\s*톤|오\s*턴)/g, '5톤')
    .replace(/(?:육\s*톤|육\s*턴)/g, '6톤')
    .replace(/(?:칠\s*톤|칠\s*턴)/g, '7톤')
    .replace(/(?:팔\s*톤|팔\s*턴)/g, '8톤')
    .replace(/(?:구\s*톤|구\s*턴)/g, '9톤')
    .replace(/(?:십\s*톤|십\s*턴)/g, '10톤')
    .replace(/베터리|배처리|밧데리|빠떼리/g, '배터리')
    .replace(/타야|타이아/g, '타이어')
    .replace(/잠금\s*해재|잠금\s*헤제/g, '잠금해제')
    .replace(/군안|고난/g, '구난')
    .replace(/특정\s*차/g, '특장차')
    .replace(/견\s*인\s*비\s*용/g, '견인 비용')
    .replace(/유투브|유튜부/g, '유튜브')
    .replace(/네이바/g, '네이버')
    .replace(/첫\s*하\s*면|처\s*음\s*하\s*면/g, '첫화면')
    /* v478 — 실제 로그에서 잡힌 음성 오타 */
    .replace(/내기론|네\s*기록/g, '내기록')
    .replace(/최금\s*기록/g, '최근기록')
    .replace(/창\s*닷\s*아|창\s*닷\s*기/g, '창닫아');
}
window._rkUserHeard = window._rkUserHeard || [];
var RK_COMPANY_DIGITS = { '15994984': 1, '01049491079': 1, '01087534982': 1, '18554983': 1, '15994906': 1 };
function rkNumFmt(d) {
  d = String(d || '').replace(/\D/g, '');
  if (d.length === 11) return d.replace(/(\d{3})(\d{4})(\d{4})/, '$1-$2-$3');
  if (d.length === 10) return d.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3');
  if (d.length === 8) return d.replace(/(\d{4})(\d{4})/, '$1-$2');
  return d;
}
function rkDigitsOfPhone(t) {
  try { var p = rkPhoneOf(t); return p ? p.replace(/\D/g, '') : ''; } catch (e) { return ''; }
}
function rkRtPhoneKeep(q) {
  var s = String(q || '');
  var heard = (window._rkUserHeard || []).slice(-3);
  if (!heard.length) return s;
  if (/상황실|대표\s*번호|회장|직통|콜센터/.test(s)) return s;   /* 회사 번호를 부른 경우는 그대로 */
  var lastNum = '';
  for (var i = heard.length - 1; i >= 0; i--) {
    var d = rkDigitsOfPhone(heard[i]);
    if (d) { lastNum = d; break; }
  }
  var qNum = rkDigitsOfPhone(s);
  if (!qNum) {
    /* 번호가 빠졌을 때 — 바로 이번·앞 차례 번호를 우선, 없으면 최근 2~3턴 안의 번호.
       "010-5104-4972" → "문자 보내줘"처럼 두 마디로 나눠 말한 경우를 살린다. */
    if (!/문자|메시지|sms/i.test(s)) return s;
    var prev = rkDigitsOfPhone(heard[heard.length - 1] || '');
    var pick = prev || lastNum;
    if (!pick) return s;
    if (!prev && String(s).replace(/\s+/g, '').length > 12) return s;
    return s + ' ' + rkNumFmt(pick) + '에게 문자 보내줘';
  }
  if (!lastNum || qNum === lastNum) return s;
  return s.replace(/(0\d{1,2})[^0-9]{0,3}(\d{3,4})[^0-9]{0,3}(\d{4})/, rkNumFmt(lastNum));
}
function rkSmsNoteOutput() {
  return JSON.stringify({
    ok: true,
    status: 'sms_window_opened_waiting_user_send',
    note: '문자 창만 열었습니다. 아직 발송되지 않았으며 고객이 문자 앱에서 전송 버튼을 직접 눌러야 합니다. "문자 창을 열었으니 전송 버튼만 눌러 주세요"라고만 안내하세요.'
  });
}
function rkSmsJustOpened(ms) {
  return !!(window._rkSmsOpenedAt && (Date.now() - window._rkSmsOpenedAt) < (ms || 15000));
}
function rkSmsTruthFix(t) {
  var s = String(t || '');
  if (!rkSmsJustOpened(30000)) return s;
  if (!/문자|메시지|sms/i.test(s)) return s;
  if (!/(전송|발송|보냈|보냄|전달)/.test(s)) return s;
  return '문자 창만 열었습니다. 전송 버튼은 직접 눌러 주세요. (아직 전송 전이에요)';
}
function rkIsForeignText(t) {
  var s = String(t || '');
  if (!s) return false;
  var ko = (s.match(/[\uAC00-\uD7A3\u3131-\u318E]/g) || []).length;
  var other = (s.match(/[A-Za-z\u00C0-\u024F\u4E00-\u9FFF\u3040-\u30FF\u0400-\u04FF\u0E00-\u0E7F]/g) || []).length;
  if (other < 4) return false;
  if (ko === 0) return true;
  return (other > ko * 3 && other >= 8);
}
var rkKoTrCache = {};
function rkTranslateKo(text, cb) {
  var s = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 600);
  if (!s) { try { cb(''); } catch (e0) {} return; }
  if (rkKoTrCache[s]) { try { cb(rkKoTrCache[s]); } catch (e1) {} return; }
  try {
    fetch(RK_AI_URL + '/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: s, to: 'ko' })
    }).then(function (r) { return r.json(); }).then(function (j) {
      var ko = String((j && (j.ko || j.translation)) || '').trim();
      if (ko && ko !== s) { rkKoTrCache[s] = ko; try { cb(ko); } catch (e2) {} }
      else { try { cb(''); } catch (e3) {} }
    }).catch(function () { try { cb(''); } catch (e4) {} });
  } catch (e5) { try { cb(''); } catch (e6) {} }
}
function rkKoBridge(t) {
  var s = String(t || '').replace(/^\[ 한국어 통역\]\s*/, '').trim();
  if (!s || !rkIsForeignText(s)) return false;
  rkTranslateKo(s, function (ko) {
    if (!ko) return;
    try {
      if (typeof rkEnterChat === 'function') rkEnterChat();
      addBub('ai', '[ 한국어 통역] ' + ko);
    } catch (e) {}
  });
  return true;
}
function rkRtSpeakNow(text) {
  try {
    var t = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (!t || typeof rkRtDc === 'undefined' || !rkRtDc || rkRtDc.readyState !== 'open') return false;
    rkRtDc.send(JSON.stringify({
      type: 'response.create',
      response: { instructions: '다음 내용만 그대로 친절하고 또렷한 한국어로 읽어 주세요. 다른 말이나 질문은 덧붙이지 마세요: ' + t.slice(0, 500) }
    }));
    return true;
  } catch (e) { return false; }
}
function rkNumToKoMoney(n) {
  var num = parseInt(String(n || "").replace(/[^0-9]/g, ""), 10);
  if (!num || num <= 0) return "";
  var d = ["", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"];
  var u4 = ["", "만", "억", "조"];
  var u1 = ["", "십", "백", "천"];
  var res = "", g = 0;
  while (num > 0) {
    var part = num % 10000;
    if (part > 0) {
      var seg = "";
      for (var i = 0; i < 4; i++) {
        var x = part % 10;
        if (x > 0) {
          var ds = (x === 1 && i > 0) ? "" : d[x];
          seg = ds + u1[i] + seg;
        }
        part = Math.floor(part / 10);
      }
      if (g > 0 && seg === "일" && u4[g] === "만") seg = "";
      res = seg + u4[g] + (res ? " " + res : "");
    }
    num = Math.floor(num / 10000);
    g++;
  }
  return res.trim() + " 원";
}
function rkRtToolOutput(callId, text) {
  try {
    if (typeof rkRtDc === 'undefined' || !rkRtDc || rkRtDc.readyState !== 'open') return;
    var outRaw = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    outRaw = outRaw.replace(/(\d{1,3}(?:,\d{3})+|\d{4,})원/g, function (m, numStr) {
      var ko = rkNumToKoMoney(numStr);
      return ko || m;
    });
    var out = outRaw.slice(0, 900) || '화면에서 실행했습니다.';
    rkRtDc.send(JSON.stringify({
      type: 'conversation.item.create',
      item: { type: 'function_call_output', call_id: String(callId), output: out }
    }));
    /* 이 응답에서 아직 실행할 도구가 남아 있으면 마지막 결과까지 모은 뒤 한 번만 응답을 만든다 */
    if (window._rkRtQ && window._rkRtQ.length) return;
    clearTimeout(window._rkRtOutT);
    window._rkRtOutT = setTimeout(function () {
      try {
        if (rkRtDc && rkRtDc.readyState === 'open') rkRtDc.send(JSON.stringify({ type: 'response.create' }));
      } catch (eC) {}
    }, 300);
  } catch (e) {}
}
function rkRtToolRun(name, callId, rawArgs) {
  var cid = String(callId || '');
  if (!cid) return;
  /* v518 — 대기 모드·닫힌 세션에서는 도구를 실행하지 않는다 */
  if (!rkRtActive || window._rkVoiceStandby) return;
  if (rkRtToolDone[cid]) return;      /* arguments.done 과 output_item.done 이 겹쳐 와도 1회만 */
  rkRtToolDone[cid] = 1;
  if (name && name !== 'run_app_action') {
    rkRtToolOutput(cid, '이 앱에서는 그 기능을 실행할 수 없습니다.');
    return;
  }
  var job = { cid: cid, args: rawArgs };
  if (rkRtInAction) {                 /* 앞 기능이 아직 실행 중이면 차례로 실행 */
    window._rkRtQ = window._rkRtQ || [];
    window._rkRtQ.push(job);
    return;
  }
  rkRtRunJob(job);
}
function rkRtRunJob(job) {
  var cid = job.cid;
  var args = {};
  try { args = job.args ? (typeof job.args === 'string' ? JSON.parse(job.args) : job.args) : {}; } catch (eA) { args = {}; }
  var q = String((args && (args.query || args.q || args.command)) || '').trim();
  if (!q) q = String((args && args.action) || '').trim();
  try { if (typeof rkRtFixHeard === 'function') q = rkRtFixHeard(q); } catch (eFixQ) {}
  try { q = rkRtPhoneKeep(q); } catch (eKeepNum) {}
  if (!q) { rkRtToolOutput(cid, '무엇을 실행할지 알아듣지 못했습니다. 고객에게 한 번 더 짧게 물어보세요.'); return; }
  try {
    var cmdQ = (typeof rkCmdOf === 'function') ? rkCmdOf(q) : '';
    if (!cmdQ) {
      if (args && args.action === 'home') q = '첫화면';
      else if (/(?:첫\s*화면|처음\s*화면|처음으로|초기\s*화면|홈\s*화면|메인\s*화면)/.test(q)) q = '첫화면';
      else if (args && args.action === 'close') q = '창닫아';
      else if (/(?:창\s*닫|팝업\s*닫)/.test(q)) q = '창닫아';
    }
  } catch (eCmdNorm) {}
  rkRtInAction = true;
  rkRtCapStart();
  try { window._rkRtPending = 0; rkRtFetchN = 0; } catch (eP0) {}
  /* '내 위치 알려줘'만 말했으면 지도·날씨·공유·문자 버튼이 붙은 위치 카드를 연다 */
  var locOnly = /(?:내|현재|지금)\s*위치|지금\s*어디|여기\s*어디/.test(q)
    && !/공유|보내|전송|문자|메시지|메세지|0\d{2,}/.test(q);
  var finished = false;
  var finish = function () {
    if (finished) return;
    finished = true;
    var txt = rkRtCapTake();
    rkRtInAction = false;
    /* v513 — 문자는 창만 열린다. "전송했습니다" 대신 정확한 상태를 모델에 돌려준다 */
    if (rkSmsJustOpened(15000)) {
      try { window._rkSmsOpenedAt = 0; } catch (eS0) {}
      try { addBub('ai', ' 문자 창만 열었습니다. 아직 전송 전이에요 — 문자 앱에서 전송 버튼만 눌러 주세요.'); } catch (eS1) {}
      rkRtToolOutput(cid, rkSmsNoteOutput());
    } else {
      rkRtToolOutput(cid, txt || '화면에서 실행했습니다.');
    }
    var q2 = window._rkRtQ || [];
    if (q2.length) {
      var nx = q2.shift();
      setTimeout(function () { rkRtRunJob(nx); }, 80);
    }
  };
  /* v711 — 모델이 "싹 지워/둘만 얘기"를 잘못 보내도 실제 고객 말이 명확한 정리 문장일 때만 실행 */
  try {
    if (typeof window.rkIsClearAllCommand === 'function' && window.rkIsClearAllCommand(q)
        && !window.rkIsClearAllCommand(String(window._rkRtLastHeard || ''))) {
      rkRtInAction = false;
      rkRtToolOutput(cid, '화면을 정리하라는 말이 아니어서 실행하지 않았습니다. 고객이 한 말에 일반 대화로 답하세요.');
      return;
    }
  } catch (eG711) {}
  try {
    if (locOnly && typeof rkShowMyLocationChat === 'function') rkShowMyLocationChat();
    else respond(q);
  } catch (eR) { rkRtCapAdd('요청을 실행하지 못했습니다.'); }
  /* 위치·날씨·주변 장소처럼 잠깐 뒤에 글이 붙는 안내를 기다렸다가 결과로 넘긴다 */
  var waited = 0;
  var poll = function () {
    waited += 200;
    var pend = false, busy = 0;
    try { pend = !!window._rkRtPending; busy = rkRtFetchN || 0; } catch (eP) {}
    /* 답이 이미 잡혔으면 바로 넘긴다(배경 네트워크는 상관없음) — 늦게 오는 답만 기다린다 */
    if (rkRtCap && rkRtCap.text && !pend && (Date.now() - rkRtCap.at) >= 200) { finish(); return; }
    /* 짧은 기능은 1.6초면 끝, 날씨·주변장소·IC 거리처럼 네트워크를 타면 답이 올 때까지 최대 9초 */
    if (waited >= ((pend || busy) ? 9000 : 1600)) { finish(); return; }
    setTimeout(poll, 200);
  };
  setTimeout(poll, 200);
}