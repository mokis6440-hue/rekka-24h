/* m73327 — index.html L73327 에서 분리 (v621) */
var rkn = { lat: null, lng: null, acc: 0, at: 0, watch: 0, z: 16, seq: 0, addr: '', road: '' };
function rknEl(id) { return document.getElementById(id); }
function rkNowOpen() {
  var sh = rknEl('rk-now-sheet');
  if (!sh) return false;
  try { if (typeof stopListening === 'function') stopListening(); } catch (e0) {}
  try { if (typeof closePhotoMenu === 'function') closePhotoMenu(); } catch (e1) {}
  sh.hidden = false;
  try { document.body.classList.add('rkn-open'); } catch (e2) {}
  var b = rknEl('rk-geo-btn');
  if (b) b.classList.add('on');
  try { var _rkv = rkMvOf('rkn-map'); _rkv.user = false;
        if (rkn.lat != null) rkMvSet('rkn-map', rkn.lat, rkn.lng, rkn.z || 16); } catch (e0v) {}
  setTimeout(function () { rkMvBind('rkn-map'); rkNowMapDraw(); }, 50);
  rkNowGeo(true);
  return true;
}
function rkNowClose() {
  try { rkNowFull(false); } catch (eNF0) {}
  var sh = rknEl('rk-now-sheet');
  if (sh) sh.hidden = true;
  try { document.body.classList.remove('rkn-open'); } catch (e) {}
  var b = rknEl('rk-geo-btn');
  if (b) b.classList.remove('on');
  if (rkn.watch) { try { navigator.geolocation.clearWatch(rkn.watch); } catch (e2) {} rkn.watch = 0; }
  var nr = rknEl('rkn-navrow');
  if (nr) nr.hidden = true;
}
function rkNowMsg(m) {
  var el = rknEl('rkn-mapmsg');
  if (!el) return;
  if (m) { el.textContent = m; el.hidden = false; }
  else { el.textContent = ''; el.hidden = true; }
}
function rkNowGeo(fresh) {
  if (!navigator.geolocation) { rkNowMsg('이 기기에서는 위치 기능을 사용할 수 없습니다.'); return false; }
  var btn = rknEl('rkn-refresh');
  if (btn) btn.classList.add('busy');
  var got = false;
  function ok(pos) {
    var c = (pos && pos.coords) || {};
    var la = Number(c.latitude), ln = Number(c.longitude);
    if (!isFinite(la) || !isFinite(ln)) return;
    got = true;
    var far = Math.abs(la - rkn.lat) > 0.0003 || Math.abs(ln - rkn.lng) > 0.0003;
    rkn.lat = la; rkn.lng = ln;
    rkn.acc = Math.round(Number(c.accuracy || 0)) || 0;
    rkn.at = Date.now();
    try { var _rkg = rkMvOf('rkn-map');
          if (!_rkg.user || _rkg.lat == null) rkMvSet('rkn-map', la, ln, rkn.z || 16); } catch (e1v) {}
    if (btn) btn.classList.remove('busy');
    rkNowMsg('');
    rkNowPaint();
    rkNowMapDraw();
    if (far || !rkn.addr) rkNowAddrLookup();
  }
  function fail(err) {
    if (btn) btn.classList.remove('busy');
    var m = '위치를 가져오지 못했습니다. 잠시 뒤  새로고침을 눌러 주세요.';
    if (err && err.code === 1) m = '위치 권한이 꺼져 있습니다. 주소창 옆 자물쇠에서 위치를 허용해 주세요.';
    else if (err && err.code === 3) m = '위치를 잡는 데 시간이 걸립니다.  현위치 새로고침을 한 번 더 눌러 주세요.';
    if (!rkn.lat) {
      rkNowMsg(m);
      var a = rknEl('rkn-addr');
      if (a) a.textContent = '현위치를 잡지 못했습니다';
    }
  }
  var opt = { enableHighAccuracy: true, timeout: 15000, maximumAge: fresh ? 0 : 15000 };
  try { navigator.geolocation.getCurrentPosition(ok, function (e) { if (!got && !rkn.at) fail(e); }, opt); }
  catch (e3) { fail(null); }
  /* 한 번 더 정밀하게 — 첫 신호를 받으면 스스로 멈춘다 */
  if (!rkn.watch) {
    try {
      rkn.watch = navigator.geolocation.watchPosition(function (pos) {
        ok(pos);
        try { navigator.geolocation.clearWatch(rkn.watch); } catch (e4) {}
        rkn.watch = 0;
      }, function () {
        try { navigator.geolocation.clearWatch(rkn.watch); } catch (e5) {}
        rkn.watch = 0;
      }, { enableHighAccuracy: true, maximumAge: 0, timeout: 12000 });
    } catch (e6) {}
  }
  setTimeout(function () { if (btn) btn.classList.remove('busy'); }, 16000);
  return true;
}
function rkNowPaint() {
  var c = rknEl('rkn-coord');
  if (c) {
    c.textContent = rkn.lat == null ? '위도 —, 경도 —'
      : ('위도 ' + rkn.lat.toFixed(5) + ' · 경도 ' + rkn.lng.toFixed(5)
        + (rkn.acc ? ' · 정확도 약 ' + rkn.acc + 'm' : ''));
  }
  var a = rknEl('rkn-addr');
  if (a && rkn.addr) a.textContent = rkn.addr;
  var rd = rknEl('rkn-road');
  if (rd) rd.textContent = rkn.road ? ('도로명 · ' + rkn.road)
    : (rkn.addr ? '도로명 주소는 지도에서 확인' : '도로명 주소 확인 중…');
  if (rkn.lat != null) {
    var nm = rkn.addr || '현위치';
    var k = rknEl('rkn-kakao'), n = rknEl('rkn-naver'), t = rknEl('rkn-tmap');
    if (k) k.href = 'https://map.kakao.com/link/map/' + encodeURIComponent(nm) + ',' + rkn.lat + ',' + rkn.lng;
    if (n) n.href = 'https://map.naver.com/?lng=' + rkn.lng + '&lat=' + rkn.lat + '&title=' + encodeURIComponent(nm);
    if (t) t.href = 'tmap://route?goalname=' + encodeURIComponent(nm) + '&goalx=' + rkn.lng + '&goaly=' + rkn.lat;
  }
}
function rkNowAddrLookup() {
  var la = rkn.lat, ln = rkn.lng;
  if (la == null) return;
  rkn.seq = (rkn.seq || 0) + 1;
  var seq = rkn.seq;
  fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=19&accept-language=ko&lat=' + la + '&lon=' + ln)
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) {
      if (seq !== rkn.seq) return;
      var ad = (j && j.address) || {};
      var road = [ad.road || ad.pedestrian || ad.residential || ad.footway || ad.highway || '', ad.house_number || '']
        .filter(Boolean).join(' ');
      var parts = [ad.province || ad.state || '', ad.city || ad.municipality || '',
        ad.city_district || ad.borough || ad.county || ad.town || '',
        ad.suburb || ad.quarter || ad.neighbourhood || ad.village || ad.hamlet || ''].filter(Boolean);
      /* v655(사장님 지시) — 같은 동네 이름이 두 번 붙던 것(경기도 시흥시 목감동 목감동)을 한 번만 */
      var uniq = [], seen = {};
      for (var pi = 0; pi < parts.length; pi++) {
        var pv = String(parts[pi] || '').replace(/\s+/g, ' ').trim();
        if (!pv) continue;
        var pk = pv.replace(/\s+/g, '');
        if (seen[pk]) continue;
        /* 앞에 이미 같은 말이 들어 있으면(‘목감동’ 뒤에 ‘시흥시 목감동’) 건너뛴다 */
        var dup = false;
        for (var qi = 0; qi < uniq.length; qi++) { if (uniq[qi].replace(/\s+/g, '').indexOf(pk) >= 0) { dup = true; break; } }
        if (dup) continue;
        seen[pk] = 1;
        uniq.push(pv);
      }
      parts = uniq;
      var nm = parts.join(' ').trim();
      if (!nm && j && j.display_name) {
        nm = String(j.display_name).split(',').slice(0, 3).reverse().join(' ').trim();
      }
      if (nm) rkn.addr = nm;
      if (road) rkn.road = road;
      rkNowPaint();
      if (!nm) rkNowAddr2(la, ln, seq);
    })
    .catch(function () { if (seq === rkn.seq) rkNowAddr2(la, ln, seq); });
}
function rkNowAddr2(la, ln, seq) {
  fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=' + la + '&longitude=' + ln + '&localityLanguage=ko')
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) {
      if (seq !== rkn.seq || !j) return;
      var nm = [j.city || j.principalSubdivision || '', j.locality || ''].filter(Boolean).join(' ').trim();
      if (!nm) {
        var adm = (j.localityInfo && j.localityInfo.administrative) || [];
        var bits = [];
        for (var i = 0; i < adm.length; i++) {
          if (adm[i] && adm[i].name && bits.indexOf(adm[i].name) < 0) bits.push(adm[i].name);
        }
        nm = bits.slice(-2).join(' ');
      }
      if (nm) { rkn.addr = nm; rkNowPaint(); }
      else {
        var a = rknEl('rkn-addr');
        if (a && !rkn.addr) a.textContent = '주소를 찾지 못했습니다 · 아래 좌표로 안내됩니다';
      }
    })
    .catch(function () {
      var a = rknEl('rkn-addr');
      if (a && !rkn.addr) a.textContent = '주소를 찾지 못했습니다 · 아래 좌표로 안내됩니다';
    });
}
function rknMapPx(lat, lng, z) {
  var s = 256 * Math.pow(2, z);
  var x = (lng + 180) / 360 * s;
  var sr = Math.sin(lat * Math.PI / 180);
  if (sr > 0.9999) sr = 0.9999;
  if (sr < -0.9999) sr = -0.9999;
  var y = (0.5 - Math.log((1 + sr) / (1 - sr)) / (4 * Math.PI)) * s;
  return { x: x, y: y };
}
function rknDrawMarks(box, w, h, z, v) {
  var pin = box.querySelector('.rkn-pin'), pulse = box.querySelector('.rkn-pulse');
  if (pin) {
    var out = (rkn.lat == null);
    var xy = out ? null : rkMvXY('rkn-map', w, h, z, rkn.lat, rkn.lng);
    if (!xy || xy.x < -40 || xy.y < -40 || xy.x > w + 40 || xy.y > h + 40) out = true;
    pin.style.display = out ? 'none' : '';
    if (pulse) pulse.style.display = out ? 'none' : '';
    if (!out) {
      pin.style.left = xy.x.toFixed(1) + 'px';
      pin.style.top = xy.y.toFixed(1) + 'px';
      if (pulse) { pulse.style.left = xy.x.toFixed(1) + 'px'; pulse.style.top = xy.y.toFixed(1) + 'px'; }
    }
  }
  rkn.z = z;
}
function rkNowMapDraw() {
  var v = rkMvOf('rkn-map');
  v.draw = rknDrawMarks;
  if (v.lat == null && rkn.lat != null) rkMvSet('rkn-map', rkn.lat, rkn.lng, rkn.z || 16);
  if (v.lat == null) return;
  rkMvDraw('rkn-map');
  rkMvBind('rkn-map');
}
function rkNowZoom(d) {
  /* v788 — 단추로 확대·축소한 화면도 사장님이 직접 고른 화면이다 — GPS 갱신이 기본 배율로 돌리지 않게 */
  try { var _zv = rkMvOf('rkn-map'); _zv.user = true; } catch (eZv) {}
  var z = rkMvZoom('rkn-map', d);
  if (z === -1) { setToast('지도는 ' + (d > 0 ? '최대 ' : '최소 ') + (d > 0 ? RK_Z_MAX : RK_Z_MIN) + '단계까지 됩니다.'); return false; }
  if (!z) { setToast('현위치를 잡는 중입니다. 잠시 뒤 다시 눌러 주세요.'); return false; }
  setToast('지도 ' + (d > 0 ? '확대' : '축소') + ' (' + z + '단계)');
  return true;
}
function rkNowRecenter() {
  var v = rkMvOf('rkn-map');
  v.user = false;   /* v788 — [내위치]를 눌렀을 때만 자동 복귀를 다시 켠다 */
  if (rkn.lat == null) { rkNowGeo(true); setToast('현위치를 잡고 있습니다…'); return false; }
  var z = (v.z || 16) < 16 ? 16 : (v.z || 16);
  rkn.z = z;
  rkMvGlide('rkn-map', rkn.lat, rkn.lng, z, 320);
  setToast('내 현위치로 지도를 맞췄어요.');
  return true;
}
function rknBindMap() { return rkMvBind('rkn-map'); }
function rkNowFull(on) {
  var mapEl = rknEl('rkn-map');
  if (!mapEl) return false;
  var want = (on === false) ? false : !mapEl.classList.contains('full');
  mapEl.classList.toggle('full', want);
  try { document.body.classList.toggle('rkn-map-full', want); } catch (e0) {}
  var tx = rknEl('rkn-full-tx');
  if (tx) tx.textContent = want ? '복원' : '확대';
  var ic = rknEl('rkn-full-ico');
  if (ic) { var u = ic.querySelector('use'); if (u) u.setAttribute('href', want ? '#i-collapse' : '#i-expand'); }
  var b = rknEl('rkn-full');
  if (b) { b.setAttribute('aria-pressed', want ? 'true' : 'false'); b.hidden = want; }
  var x = rknEl('rkn-full-x');
  if (x) x.hidden = !want;
  function redraw() {
    try { rkMvDraw('rkn-map', true); } catch (e1) {}
    try {
      var lm = mapEl._rkLeaflet;
      if (lm && lm.invalidateSize) lm.invalidateSize();
    } catch (e2) {}
  }
  setTimeout(redraw, 60);
  setTimeout(redraw, 280);
  return false;
}
try { window.rkNowFull = rkNowFull; } catch (eNF) {}
try {
  document.addEventListener('keydown', function (ev) {
    if (ev && (ev.key === 'Escape' || ev.key === 'Esc')) {
      var m = document.getElementById('rkn-map');
      if (m && m.classList.contains('full')) rkNowFull(false);
    }
  });
} catch (eK580) {}
function rkNowText() {
  var t = ' 현위치\n';
  if (rkn.addr) t += '주소: ' + rkn.addr + '\n';
  if (rkn.road) t += '도로명: ' + rkn.road + '\n';
  if (rkn.lat != null) {
    t += '좌표: ' + rkn.lat.toFixed(6) + ', ' + rkn.lng.toFixed(6)
      + (rkn.acc ? ' (정확도 약 ' + rkn.acc + 'm)' : '') + '\n';
    t += ' 카카오맵: https://map.kakao.com/link/map/현위치,' + rkn.lat + ',' + rkn.lng + '\n';
    t += ' 네이버지도: https://map.naver.com/?lng=' + rkn.lng + '&lat=' + rkn.lat + '\n';
  }
  t += '— 렉카연대 24시 긴급출동 | 1599-4984';
  return t;
}
function rkNowCopy() {
  if (rkn.lat == null) { setToast('현위치를 잡는 중입니다. 잠시 뒤 다시 눌러 주세요.'); rkNowGeo(true); return false; }
  copyText(rkNowText(), function (ok) {
    setToast(ok ? '주소·좌표를 복사했어요. 카톡·메모에 붙여 넣으세요.' : '복사가 안 되면 화면을 길게 눌러 복사해 주세요.');
  });
  return true;
}
function rkNowNaviToggle() {
  var nr = rknEl('rkn-navrow');
  if (!nr) return false;
  nr.hidden = !nr.hidden;
  var bt = document.querySelector('.rkn-tab[aria-controls="rkn-navrow"]');
  if (bt) bt.setAttribute('aria-expanded', nr.hidden ? 'false' : 'true');
  if (!nr.hidden) { rkNowPaint(); setToast('카카오맵 · 티맵 · 네이버지도 중 하나를 눌러 주세요.'); }
  return true;
}
function rkNowDispatch() {
  if (rkn.lat == null) { setToast('현위치를 잡는 중입니다. 잠시 뒤 다시 눌러 주세요.'); rkNowGeo(true); return false; }
  var body = ' 현위치 출동접수' + '\n';
  if (rkn.addr) body += '주소: ' + rkn.addr + '\n';
  if (rkn.road) body += '도로명: ' + rkn.road + '\n';
  body += '좌표: ' + rkn.lat.toFixed(6) + ', ' + rkn.lng.toFixed(6) + '\n';
  body += '카카오맵: https://map.kakao.com/link/map/현위치,' + rkn.lat + ',' + rkn.lng + '\n';
  body += '— 렉카연대 24시 긴급출동 접수';
  setToast('현위치 주소·좌표를 담아 상황실(010-4949-1079) 문자로 넘깁니다.');
  try { window.location.href = 'sms:01049491079?body=' + encodeURIComponent(body); } catch (e) {}
  return true;
}
function rkNowShops() {
  try { rkNowClose(); } catch (e) {}
  setTimeout(function () { try { openShopSearch('렉카'); } catch (e2) {} }, 60);
  return true;
}
function rkNowShareTrack() {
  try { rkNowClose(); } catch (e) {}
  setTimeout(function () { try { openLocTrack(false); } catch (e2) {} }, 60);
  return true;
}
try {
  window.addEventListener('resize', function () {
    var sh = rknEl('rk-now-sheet');
    if (sh && !sh.hidden) rkNowMapDraw();
  });
} catch (eR) {}
try { window.rkNowOpen = rkNowOpen; window.rkNowClose = rkNowClose; window.rkNowGeo = rkNowGeo; window.rkNowCopy = rkNowCopy; window.rkNowDispatch = rkNowDispatch; window.rkNowShops = rkNowShops; window.rkNowShareTrack = rkNowShareTrack; window.rkNowNaviToggle = rkNowNaviToggle; window.rkNowZoom = rkNowZoom; } catch (eE) {}
var RK_CCTV_API = 'https://rekka-ai-proxy.mokis6440.workers.dev';
var rkCctv = {
  point: null, items: [], sel: null, hls: null, hlsLoading: 0,
  listTimer: 0, watchTimer: 0, lastT: 0, lastMove: 0,
  busy: false, retryAt: 0, fs: false, rot: 0,
  rec: null, recChunks: [], recTimer: 0, recAt: 0,
  cv: null, cvTimer: 0,
  /* v580 — 2창 동시 보기: sel2·hls2·watch2 는 2번 창, focus 는 지금 고른 창(0=1번, 1=2번) */
  duo: true, focus: 0, sel2: null, hls2: null, watch2: 0, lastT2: 0, lastMove2: 0, fails2: 0, busy2: 0, retryAt2: 0
};
function rkCctvHere() {
  if (rkCctv.point && rkCctv.point.lat != null) return rkCctv.point;
  var box = document.getElementById('loc-sheet');
  var t = (box && !box.hidden && window.locTmp) ? window.locTmp : null;
  var la = t && t.lat ? Number(t.lat) : (rkn && rkn.lat != null ? Number(rkn.lat) : null);
  var ln = t && t.lng ? Number(t.lng) : (rkn && rkn.lng != null ? Number(rkn.lng) : null);
  var addr = t ? String(t.place || t.addr || '') : String((rkn && rkn.addr) || '');
  return { lat: (la != null && isFinite(la)) ? la : null, lng: (ln != null && isFinite(ln)) ? ln : null, label: addr };
}
function rkCctvSetAddr(txt, coord) {
  var a = document.getElementById('cctv-addr'), c = document.getElementById('cctv-coord');
  if (a && txt != null) a.textContent = txt;
  if (c && coord != null) c.textContent = coord;
}
function rkCctvPaint() {
  var h = rkCctvHere();
  if (h.lat == null) {
    rkCctvSetAddr(h.label || '위치를 아직 확인하지 못했습니다 — 현위치 새로고침을 먼저 눌러 주세요', '위도 —, 경도 —');
    return;
  }
  var _la0 = Number(h.lat), _ln0 = Number(h.lng);
  if (!isFinite(_la0) || !isFinite(_ln0)) { rkCctvSetAddr(h.label || '현위치 기준', '위도 —, 경도 —'); return; }
  rkCctvSetAddr(h.label || '현위치 기준', '위도 ' + _la0.toFixed(5) + ' · 경도 ' + _ln0.toFixed(5));
}
function rkCctvState(txt) {
  var b = document.getElementById('cctv-state'), t = document.getElementById('cctv-state-tx');
  if (!b) return;
  if (!txt) { b.hidden = true; return; }
  if (t) t.textContent = txt;
  b.hidden = false;
}
function rkCctvDistTxt(km) {
  /* v818-fix ② — 거리 표시는 유효한 숫자일 때만. undefined/null/NaN/빈값이면 조각 자체를 숨긴다 */
  if (km === null || km === undefined || km === '') return '';
  var v = Number(km);
  if (!isFinite(v) || v <= 0) return '';
  return (v < 1 ? Math.round(v * 1000) + 'm' : v.toFixed(1) + 'km');
}
function rkCctvLabel(name, km) {
  var d = rkCctvDistTxt(km);
  return String(name || 'CCTV') + (d ? ' · ' + d : '');
}
function rkCctvName(txt) {
  var n = document.getElementById('cctv-now-name');
  /* 최후 방어 — 어떤 경로로 들어와도 «· undefinedkm»·«· nullkm»·«· NaNkm»·«· ?km» 는 찍지 않는다 */
  var t = String(txt == null ? '' : txt)
    .replace(/\s*·\s*(?:undefined|null|NaN|\?)\s*(?:km)?/gi, '')
    .replace(/(?:undefined|null|NaN)\s*km/gi, '')
    .trim();
  if (n) n.textContent = t || '—';
}
function rkCctvListNote(txt) {
  var n = document.getElementById('cctv-listnote');
  if (n) n.textContent = txt || '';
}
function rkCctvBlank(show, title, sub) {
  var b = document.getElementById('cctv-blank');
  if (!b) return;
  var st = document.getElementById('cctv-stage');
  if (!show) { b.hidden = true; try { if (st) st.classList.remove('blank-on'); } catch (eS0) {} return; }
  var t = document.getElementById('cctv-blank-t'), s = document.getElementById('cctv-blank-s');
  if (t && title) t.textContent = title;
  if (s && sub) s.textContent = sub;
  b.hidden = false;
  try { if (st) st.classList.add('blank-on'); } catch (eS1) {}
  var nm = document.getElementById('cctv-now-name');
  if (nm && title) nm.textContent = title;
  try { var stx = document.getElementById('cctv-state'); if (stx) stx.hidden = true; } catch (e0) {}
  try { var st2 = document.getElementById('cctv-state2'); if (st2) st2.hidden = true; } catch (e1) {}
}
function rkCctvAgain() {
  try { rkCctvBlank(false); } catch (e0) {}
  try { rkCctvLoad({ restart: true }); } catch (e1) {}
  try { setToast('국가교통정보센터에 주변 CCTV를 다시 요청했습니다 — 잠시만 기다려 주세요.'); } catch (e2) {}
  return false;
}
function rkCctvNavGo(k) {
  if (k === 'back') { try { rkCctvClose(); } catch (e0) {} return false; }
  if (k === 'home') {
    try { rkCctvClose(); } catch (e1) {}
    try { if (typeof window.rkGateShow === 'function') window.rkGateShow(); } catch (e2) {}
    return false;
  }
  if (k === 'tv') {
    try { rkCctvClose(); } catch (e3) {}
    try { if (window.rkVsOpen) window.rkVsOpen(); } catch (e4) {}
    try { if (window.rkTvNavSplit) window.rkTvNavSplit(); } catch (e5) {}
    return false;
  }
  return false;
}
try { window.rkCctvBlank = rkCctvBlank; window.rkCctvAgain = rkCctvAgain; window.rkCctvNavGo = rkCctvNavGo; } catch (eW618) {}
try {
  setInterval(function () {
    try {
      var sh = document.getElementById('cctv-sheet');
      var on = !!(sh && !sh.hidden);
      if (document.body.classList.contains('rk-cctv-nav-on') !== on) {
        document.body.classList.toggle('rk-cctv-nav-on', on);
      }
      var bn = document.getElementById('cctv-bnav');
      if (bn) bn.hidden = !on;
    } catch (eNv2) {}
  }, 700);
} catch (eNv3) {}
function rkCctvOpen(opts) {
  opts = opts || {};
  var sh = document.getElementById('cctv-sheet');
  if (!sh) return false;
  try { return rkCctvOpen0(opts); } catch (eTop794) { try { sh.hidden = false; } catch (e1) {} return true; }
}
function rkCctvOpen0(opts) {
  opts = opts || {};
  var sh = document.getElementById('cctv-sheet');
  if (!sh) return false;
  try { if (window.rkIdleTip) window.rkIdleTip('cctv'); } catch (eTipV) {}
  try { if (window.rkSlowStart) window.rkSlowStart('cctv'); } catch (eSlowC0) {}
  try { if (typeof closePhotoMenu === 'function') closePhotoMenu(); } catch (e0) {}
  if (!opts.keepPoint) rkCctv.point = null;
  if (opts.lat != null && isFinite(Number(opts.lat)) && opts.lng != null && isFinite(Number(opts.lng))) {
    rkCctv.point = { lat: Number(opts.lat), lng: Number(opts.lng), label: String(opts.label || '') };
  }
  if (opts.place) {
    var q = document.getElementById('cctv-q');
    if (q) q.value = String(opts.place);
    rkCctv.point = null;
  }
  rkCctvPaint();
  try { rkCctvFavLoad(); } catch (eFv0) {}
  sh.hidden = false;
  /* v620 — 하단 3버튼·플로팅 [레키] 자리 확보 */
  try { document.body.classList.add('rk-cctv-nav-on'); } catch (eNv0) {}
  try { rkCctvBlank(false); } catch (eB7) {}
  /* v588(#82099) — 창을 열면 영상 두 칸을 즉시 보여 준다. hidden 이 남아 있으면
     API 응답 전·오류 때 CCTV 창이 통째로 사라져 지도만 덩그러니 보인다. */
  try {
    var pl0 = document.getElementById('cctv-player');
    if (pl0) pl0.hidden = false;
    if (typeof rkCctvDuoOn === 'function' && rkCctvDuoOn()) { try { rkCctvDuoSet(true, true); } catch (eD0) {} }
    var dg = document.getElementById('cctv-duo');
    if (dg) dg.hidden = false;
    var st1 = document.getElementById('cctv-state'), st2 = document.getElementById('cctv-state2');
    if (st1 && !st1.textContent) st1.textContent = '연결 중…';
    if (st2 && !st2.textContent) st2.textContent = '연결 중…';
  } catch (ePl) {}
  try { rkCmapOpen(); } catch (eMap2) {}   /* v577 — 주변 CCTV 지도(카메라 핀) */
  try { rkCctvQExStart(); } catch (eQx) {}
  try { rkCctvFavRender(); } catch (eFv1) {}
  try { var card = sh.querySelector('.rg-card'); if (card) card.scrollTop = 0; } catch (e1) {}
  try { var ns = document.getElementById('rk-now-sheet'); if (ns && !ns.hidden) rkNowClose(); } catch (e2) {}
  try { if (typeof rkHistPushOpen === 'function') rkHistPushOpen('cctv-sheet'); } catch (eH) {}
  try { if (window.__rkIdleReset) window.__rkIdleReset(); } catch (eIdle) {}
  try { if (typeof rkStageSync === 'function') rkStageSync(); } catch (e3) {}
  if (opts.place) { rkCctvGeo(String(opts.place)); try { if (window.rkSlowDone) window.rkSlowDone('cctv'); } catch (eSD1) {} return true; }
  rkCctvLoad({ restart: true });
  try { if (window.rkSlowDone) window.rkSlowDone('cctv'); } catch (eSD2) {}
  return true;
}
function rkCctvClose() {
  try { rkCmapStop(); } catch (eMap3) {}   /* v577 — 교통정보 갱신 타이머 정리 */
  try { rkCmapFull(false); } catch (eMap4) {}   /* v579 — 지도 화면 전체를 원래 높이로 */
  try { if (window.rkCctvZoomReset) window.rkCctvZoomReset(); } catch (eZ4) {}
  /* v557 — 예약 녹화 중이면 닫기 전에 지금까지를 파일로 저장한다 */
  try { if (window.RK_SCHED && RK_SCHED.on && RK_SCHED.kind === 'cctv') rkSchedFinish(); } catch (eSc0) {}
  /* v581 — 24시간 연속 녹화도 창을 닫으면 지금 조각을 저장하고 멈춘다 */
  try { if (typeof rkLongStop === 'function') rkLongStop(true); } catch (eLg0) {}
  try { if (typeof rkArchPlayClose === 'function') rkArchPlayClose(); } catch (eAr0) {}
  try { if (typeof rkArchTab === 'function') rkArchTab(0); } catch (eAr1) {}
  try { rkCctvFull(false); } catch (e0) {}
  try { rkCctvStop2(); } catch (eDuo1) {}
  rkCctvStopTimers();
  try { rkCctvQExStop(); rkCctvVoiceStop(true, true); } catch (eQx0) {}   /* v559 — 예시 커서·마이크 타이머 정리 */
  if (rkCctv.rec) { try { rkCctv.rec.stop(); } catch (e1) {} }
  if (rkCctv.hls) { try { rkCctv.hls.destroy(); } catch (e2) {} rkCctv.hls = null; }
  var v = document.getElementById('cctv-video');
  if (v) { try { v.pause(); } catch (e3) {} try { v.removeAttribute('src'); v.load(); } catch (e4) {} }
  rkCctv.sel = null;
  rkCctv.items = [];
  rkCctv.point = null;
  try { rkCctvFavRender(); } catch (eFv3) {}
  var p = document.getElementById('cctv-player');
  if (p) p.hidden = true;
  var sh = document.getElementById('cctv-sheet');
  if (sh) sh.hidden = true;
  try { document.body.classList.remove('rk-cctv-nav-on'); } catch (eNv1) {}
  try { rkCctvBlank(false); } catch (eB8) {}
  try { if (typeof rkStageSync === 'function') rkStageSync(); } catch (e5) {}
  try { if (window.__rkIdleReset) window.__rkIdleReset(); } catch (eIdle2) {}
  return false;
}
function rkCctvStopTimers() {
  if (rkCctv.listTimer) { try { clearInterval(rkCctv.listTimer); } catch (e0) {} rkCctv.listTimer = 0; }
  if (rkCctv.watchTimer) { try { clearInterval(rkCctv.watchTimer); } catch (e1) {} rkCctv.watchTimer = 0; }
  if (rkCctv.cvTimer) { try { clearInterval(rkCctv.cvTimer); } catch (e2) {} rkCctv.cvTimer = 0; }
  if (rkCctv.recTimer) { try { clearInterval(rkCctv.recTimer); } catch (e3) {} rkCctv.recTimer = 0; }
}
function rkCctvVideoOff(silent) {
  try { if (window.RK_SCHED && RK_SCHED.on && RK_SCHED.kind === 'cctv') rkSchedFinish(); } catch (e0) {}
  /* v581 — 영상을 끄면 연속 녹화도 지금 조각을 저장하고 멈춘다 */
  try { if (typeof rkLongStop === 'function') rkLongStop(true); } catch (eLg1) {}
  try { rkCctvFull(false); } catch (e1) {}
  rkCctvStopTimers();
  if (rkCctv.rec) { try { rkCctv.rec.stop(); } catch (e2) {} }
  if (rkCctv.hls) { try { rkCctv.hls.destroy(); } catch (e3) {} rkCctv.hls = null; }
  var v = document.getElementById('cctv-video');
  if (v) {
    try { v.pause(); } catch (e4) {}
    try { v.removeAttribute('src'); v.load(); } catch (e5) {}
  }
  rkCctv.sel = null;
  var p = document.getElementById('cctv-player');
  if (p) p.hidden = true;
  var ri = document.getElementById('cctv-recinfo');
  if (ri) ri.hidden = true;
  try { rkCctvFavRender(); } catch (e6) {}
  try { rkCctvListNote('영상을 껐습니다 — 아래 목록에서 다른 CCTV를 눌러 다시 재생하세요.'); } catch (e7) {}
  if (!silent) { try { setToast('이전 영상을 멈추고 플레이어를 닫았습니다 — 목록에서 다시 고르세요.'); } catch (e8) {} }
  return false;
}
var RK_CCTV_TAILWORDS = [
  '부근영상', '주변영상', '근처영상', '인근영상', '근방영상', '주위영상', '일대영상',
  '부근화면', '주변화면', '부근카메라', '주변카메라',
  '열어주세요', '보여주세요', '찾아주세요', '틀어주세요', '띄워주세요', '켜주세요',
  '열어줘', '보여줘', '찾아줘', '틀어줘', '띄워줘', '켜줘', '검색해줘', '확인해줘', '알려줘', '말해줘', '찾아봐',
  '열어', '보여', '띄워', '틀어', '찾아', '검색', '확인', '보자', '열자', '가자', '좀', '주세요',
  '실시간', '영상', '화면', '카메라', '씨씨티비', 'cctv영상', 'cctv', '티비',
  '상행', '하행', '양방향', '상행선', '하행선', '내선', '외선', '건물', '빌딩', '아파트', '공장', '맢', '도로변',
  '부근', '근처', '주변', '주위', '인근', '근방', '일대', '일원', '방면', '방향', '지역', '동네', '쪽', '옆', '앞'
];
function rkCctvPlaceClean(text) {
  var s = String(text == null ? '' : text).replace(/\u3000/g, ' ');
  s = s.replace(/[.,!?~"'“”‘’()\[\]{}<>\/\\|:;·•\-_+=*&^%#@]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!s) return '';
  /* 0) v559 — 말로 적은 알파벳 이름을 도로 표기로 바꾼다(아이씨=IC·제이씨=JC·티지=TG) */
  s = s.replace(/아이\s*씨|아이\s*시/gi, 'IC').replace(/제이\s*씨|제이\s*시/gi, 'JC').replace(/티\s*지/gi, 'TG');
  /* 1) CCTV·도로카메라 같은 기기 이름은 어디에 붙어 있어도 먼저 뺀다 */
  s = s.replace(/cctv\s*영상|cctv|씨씨\s*티\s*비|시시\s*티\s*비|씨씨\s*티\s*브이|시시\s*티\s*브이|씨씨\s*tv|시시\s*tv/gi, ' ')
       .replace(/도로\s*(카메라|영상)|교통\s*(카메라|영상)/g, ' ')
       .replace(/\s+/g, ' ').trim();
  /* 1-a) v579 — 지도 종류(교통정보·위성·지형·지도)도 지명이 아니다.
     “수원역 교통정보 지도” → 수원역 · “강릉 위성지도” → 강릉 (지도면·지도리 같은 지명은 그대로 둔다) */
  s = s.replace(/교통\s*정보|교통\s*소통|소통\s*정보|실시간\s*소통|위성\s*지도|위성\s*사진|위성지도|인공위성|지형\s*지도|지형도/g, ' ')
       .replace(/(^|\s)(지도|위성|지형)(?=\s|$)/g, ' ')
       .replace(/\s+/g, ' ').trim();
  /* 1-b) v559 — 노선 이름(경부선·경부고속도로·수도권제2순환선 …)은 지명이 아니다.
     “경부선 오산IC 상행선”에서 ‘오산IC’만 남겨 찾는다. (‘중부대로’처럼 다른 말은 건드리지 않는다) */
  s = s.replace(/(경부|경인|영동|서해안|남해|동해|중부|중앙|서울\s*외곽|수도권\s*제?\s*\d?\s*순환|평택\s*제천|평택\s*시흥|평택\s*파주|당진\s*영덕|통영\s*대전|광주\s*대구|무안\s*광주|순천\s*완주|새만금\s*포항|익산\s*포항|서울\s*양양|춘천\s*양양|봉담\s*수원|용인\s*서울|제\s*2\s*경인|제\s*3\s*경인|인천\s*공항|김포\s*파주)\s*(고속도로|고속화도로|선)/g, ' ')
       .replace(/\s+/g, ' ').trim();
  /* 1-c) v559 — 도로 번호(39번국도·82번도로·국도39호선)도 지명이 아니다.
     다른 지명이 남으면("39번국도 매송"·"팔탄 39번국도 램프") 떼어 내고, 번호만 있으면 그대로 둔다. */
  var noRoad = s.replace(/(?:\d{1,3}\s*번\s*(?:일반?국도|국도|지방도|도로|고속도로)|국도\s*\d{1,3}\s*호선|국도\s*\d{1,3}|지방도\s*\d{1,3}\s*호선|지방도\s*\d{1,3})/g, ' ').replace(/\s+/g, ' ').trim();
  if (noRoad && noRoad !== s) s = noRoad;
  /* 1-d) v559 — “서울방향”·“부산방면” 같은 진행 방향 말도 지명이 아니다(붙여 쓴 것만 뗀다) */
  s = s.replace(/[가-힣A-Za-z0-9]{1,6}(?:방향|방면)/g, ' ').replace(/\s+/g, ' ').trim();
  if (!s) return '';
  /* 2) 끝에 붙은 꼬리말(부근·주변·영상·열어줘 …)은 하나씩, 더 뗄 것이 없을 때까지 반복해서 뗀다 */
  var changed = true, guard = 0, i, t;
  while (changed && guard++ < 16) {
    changed = false;
    for (i = 0; i < RK_CCTV_TAILWORDS.length; i++) {
      t = RK_CCTV_TAILWORDS[i];
      if (s.length > t.length && s.slice(-t.length).toLowerCase() === t) {
        s = s.slice(0, s.length - t.length).replace(/\s+$/, '');
        changed = true;
        break;
      }
    }
  }
  /* 3) 끝에 붙은 조사만 정리한다 — 지명 끝의 ‘로’·‘동’·‘역’·‘IC’는 건드리지 않는다 */
  s = s.replace(/\s*(에서|으로|에|은|는)$/, '').replace(/\s+/g, ' ').trim();
  /* 4) 남은 것이 ‘부근·주변·영상’ 같은 꼬리말뿐이면 지명이 없는 것으로 본다(현위치 기준) */
  if (RK_CCTV_VAGUE[s.replace(/\s+/g, '').toLowerCase()]) return '';
  return s;
}
var RK_CCTV_VAGUE = {
  '부근': 1, '주변': 1, '주위': 1, '근처': 1, '인근': 1, '근방': 1, '일대': 1, '일원': 1, '방면': 1, '방향': 1, '지역': 1, '동네': 1,
  '현위치': 1, '내위치': 1, '여기': 1, '이근처': 1, '근처에': 1, '주변에': 1, 'cctv': 1, '영상': 1, '화면': 1, '카메라': 1,
  '실시간': 1, '도로': 1, '고속도로': 1, '국도': 1, '티비': 1, '씨씨티비': 1,
  '상행': 1, '하행': 1, '양방향': 1, '건물': 1, '빌딩': 1, '아파트': 1, '공장': 1
};
function rkCctvGeoTries(core) {
  var out = [], seen = {};
  function add(v) { v = String(v || '').replace(/\s+/g, ' ').trim(); if (v && !seen[v]) { seen[v] = 1; out.push(v); } }
  var flat = core.replace(/\s+/g, '');
  /* v559 — 도로 번호가 앞에 붙은 말(“39번국도 매송”·“82번도로 팔탄”·“국도39호선 매송”)
     은 도로 번호를 뗀 지명을 먼저 찾는다. 도로 번호만 왔으면 “국도 NN호선” 표기로 시도한다. */
  var mRoad = core.match(/^(?:\d{1,3}\s*번\s*(?:일반?국도|국도|지방도|도로|고속도로)|국도\s*\d{1,3}\s*호선|국도\s*\d{1,3}|지방도\s*\d{1,3}\s*호선|지방도\s*\d{1,3})\s*(.*)$/);
  var roadTail = mRoad ? mRoad[1].trim() : '';
  if (roadTail) add(roadTail);
  add(core);
  if (mRoad && !roadTail) {
    var roadNum = (core.match(/(\d{1,3})/) || [])[1] || '';
    if (roadNum) { add('국도 ' + roadNum + '호선'); add('국도' + roadNum + '호선'); add('국도 ' + roadNum); }
  }
  /* v559 — IC·JC·TG·톨게이트·요금소·영업소·램프·입구·출구는 같은 곳을 부르는 이름이거나
     뒤에 붙는 자리 이름이다. 서로 바꿔 가며 찾고, 자리 이름만 떼어 낸 지명도 함께 시도한다.
     예) "판교분기점"→"판교 IC"·"판교", "서서울영업소"→"서서울톨게이트"·"서서울",
         "매송램프"→"매송IC"·"매송", "수원역 1번출구"→"수원역" */
  var mIc = core.match(/^(.*?)\s*(ic|나들목|분기점)$/i);
  var mJc = core.match(/^(.*?)\s*(jc|제이씨)$/i);
  var mTg = core.match(/^(.*?)\s*(tg|톨게이트|요금소|영업소)$/i);
  var mRp = core.match(/^(.*?)\s*(램프|진입로|입구|출구)$/i);
  var mRd = core.match(/^(.*?)\s*(사거리|삼거리|오거리|로터리|교차로|전용도로|앞|옆)$/);
  var mLd = core.match(/^(.*?)\s*(터널|대교|교량|육교|철도교|철교|과선교|굴다리|지하차도|지하도|고가도로|고가교|고가|휴게소|졸음쉼터|공단|산업단지|물류센터|터미널|다리)$/);
  var mAny = mIc || mJc || mTg || mRp;
  var sfxBase = mAny ? mAny[1].trim() : '';
  if (mLd && mLd[1].trim()) {
    /* v559 — “매송터널”·“비봉휴게소”·“반월공단” 같은 시설 이름
       → 시설 이름 그대로, 그 앞 지명, 가까운 나들목 순서로 찾는다 */
    var ldBase = mLd[1].trim();
    add(ldBase);
    add(ldBase + 'IC');
    add(ldBase + ' IC');
  } else if (mRd && mRd[1].trim()) {
    /* v559 — “매송앞”·“동탄사거리”·“국도 39호선 교차로” 같은 지점 말
       → 앞/옆·사거리 같은 꼬리만 떼어 낸 지명을 먼저 찾고, 원래 말도 함께 시도한다 */
    var rdBase = mRd[1].trim().replace(/\s*(앞|옆)$/, '').trim();
    if (rdBase) add(rdBase);
    add(mRd[1].trim());
    if (rdBase) { add(rdBase + '사거리'); add(rdBase + '교차로'); add(rdBase + '삼거리'); }
  } else if (sfxBase) {
    if (mTg) { add(sfxBase + '톨게이트'); add(sfxBase + '요금소'); add(sfxBase + '영업소'); }
    if (mIc) { add(sfxBase + ' IC'); add(sfxBase + 'IC'); add(sfxBase + '분기점'); add(sfxBase + '나들목'); }
    if (mJc) { add(sfxBase + ' JC'); add(sfxBase + 'JC'); add(sfxBase + '분기점'); }
    add(sfxBase);
    var mn = sfxBase.match(/^(.*?)\s*\d+번$/);       /* ‘수원역 1번출구’ → ‘수원역’ */
    if (mn && mn[1].trim()) add(mn[1].trim());
    if (mRp) { add(sfxBase + 'IC'); add(sfxBase + ' IC'); add(sfxBase + '램프'); add(sfxBase + '분기점'); }
  } else {
    var tailTok = '';
    /* v558 — 시·구·동을 붙여 쓴 것(“안산고잔동”)은 띄어 쓴 모양으로도 찾아 본다 */
    if (!/\s/.test(core) && /^[가-힣]{4,12}$/.test(flat) && /(동|읍|면|리)$/.test(flat)) {
      var h2 = flat.slice(0, 2), r2 = flat.slice(2);
      if (r2.length >= 2) { add(h2 + ' ' + r2); add(h2 + '시 ' + r2); }
      var mg = flat.match(/^(.{2,4}?)([가-힣]{1,4}구)(.+)$/);
      if (mg) { add(mg[1] + ' ' + mg[2] + ' ' + mg[3]); add(mg[1] + '시 ' + mg[2] + ' ' + mg[3]); }
      var mt = flat.match(/([가-힣]{2,3}(?:동|읍|면|리))$/);
      if (mt && mt[1].length < flat.length) tailTok = mt[1];
    }
    if (/^[가-힣]{2,4}$/.test(flat) && !/(역|동|면|읍|리|가|로)$/.test(flat)) {
      /* 짧은 동네 이름만 면·읍·동 보조 검색을 더한다 — ‘수원역’·‘매송면’처럼 이미 끝이 분명하면 건너뛴다 */
      add(flat + '면'); add(flat + '읍'); add(flat + '동');
    }
    if (/\s/.test(core)) {
      var ps = core.split(/\s+/), lastw = ps[ps.length - 1];
      if (lastw.length >= 2 && !/^(ic|jc|tg)$/i.test(lastw)) add(lastw);
    }
    if (tailTok) add(tailTok);   /* ‘안산고잔동’ → 마지막 수단으로 ‘고잔동’ */
  }
  /* v559 — 앞에 노선·지역 이름이 여러 개 붙은 경우(“경부선 오산IC 상행선”) 마지막 지명만으로도 시도 */
  if (/\s/.test(core)) {
    var ps2 = core.split(/\s+/), lw2 = ps2[ps2.length - 1];
    if (lw2 && lw2.length >= 2) {
      add(lw2);
      var mIc2 = lw2.match(/^(.*?)\s*(ic|나들목|분기점)$/i);
      var mTg2 = lw2.match(/^(.*?)\s*(tg|톨게이트|요금소|영업소)$/i);
      if (mIc2 && mIc2[1].trim()) { add(mIc2[1].trim() + 'IC'); add(mIc2[1].trim()); }
      else if (mTg2 && mTg2[1].trim()) { add(mTg2[1].trim() + '톨게이트'); add(mTg2[1].trim()); }
    }
  }
  return out;
}
function rkCctvGeo(name) {
  /* v575 — 사장님 지시(#77071): 검색을 마쳐도 입력칸 글씨는 손님이 적은 원문 그대로 둔다.
     (‘목감사거리 부근영상’ → 다듬은 ‘목감 사거리’는 결과 카드 제목에만 쓴다) */
  var core = rkCctvPlaceClean(name);
  if (!core) {
    /* 지명 없이 “CCTV 열어줘”만 한 경우 — 현위치 기준으로 연다 */
    rkCctv.point = null;
    rkCctvPaint();
    rkCctvLoad({ restart: true });
    return;
  }
  var lab = '‘' + core + '’ 부근';
  /* v558 — 새 지역을 찾는 동안 이전 지역 영상이 계속 흐르지 않게 먼저 끈다 */
  try { if (rkCctv.sel) rkCctvVideoOff(true); } catch (ePre) {}
  rkCctvSetAddr(lab + ' 위치 확인 중…', '위도 확인 중…');
  rkCctvListNote('‘' + core + '’ 주변 CCTV를 찾는 중…');
  var bias = rkCctvHere();
  var near = (bias && bias.lat != null && bias.lng != null) ? { lat: Number(bias.lat), lng: Number(bias.lng) } : null;
  var tries = rkCctvGeoTries(core);
  var base = core.replace(/\s*(ic|나들목|분기점|jc|제이씨|tg|톨게이트|요금소|영업소|램프|진입로|입구|출구)$/i, '').trim();
  var wantCore = core.replace(/\s+/g, '').toLowerCase();
  var wantBase = base.replace(/\s+/g, '').toLowerCase();
  var at = 0, done = false, t0 = (new Date()).getTime();
  /* v559 — 도로 번호만 온 경우("39번국도")는 위치를 못 잡으면 현위치로 대신하고 그렇게 알려 준다 */
  var roadOnly = /^(?:일반?국도|국도|지방도|도로|고속도로)?\d{1,3}(?:번|호선)?(?:일반?국도|국도|지방도|도로|고속도로)?$/.test(core.replace(/\s+/g, ''));
  function fail() {
    if (done) return;
    done = true;
    try { rkCctvVideoOff(true); } catch (eF0) {}
    rkCctv.items = [];
    try { rkCctvRender(); } catch (eF1) {}
    if (roadOnly) {
      rkCctv.point = null;
      rkCctvPaint();
      rkCctvListNote('‘' + core + '’ 위치를 찾지 못해 지금은 현위치 주변 CCTV를 보여 줍니다 — ‘' + core + ' 매송’처럼 동네 이름을 함께 적으면 그 도로 주변을 찾습니다.');
      rkCctvLoad({ restart: true });
      return;
    }
    rkCctvSetAddr('‘' + core + '’ 위치를 찾지 못했습니다', '위도 —, 경도 —');
    rkCctvListNote('‘' + core + '’를 찾지 못했습니다 — 동네 이름을 조금 더 정확히(예: 매송면·안산 고잔동) 적거나 [현위치]를 눌러 주세요.');
  }
  function hitNameOk(hit) {
    var nm = String(hit && hit.name || '').replace(/\s+/g, '').toLowerCase();
    if (!nm) return true;
    return nm.indexOf(wantCore) >= 0 || (wantBase && nm.indexOf(wantBase) >= 0)
      || (nm.length >= 2 && wantCore.indexOf(nm) >= 0);   /* ‘화성시 매송면’ → ‘매송면’ */
  }
  function step() {
    if (done) return;
    if (at >= tries.length || (new Date()).getTime() - t0 > 11000) { fail(); return; }
    var qq = tries[at++];
    var fired = false;
    var to = setTimeout(function () { if (!fired) { fired = true; step(); } }, 4200);
    try {
      rkDistGeo(qq, near, function (hit) {
        if (fired || done) return;
        fired = true;
        try { clearTimeout(to); } catch (eC0) {}
        var la = hit ? Number(hit.lat) : NaN, ln = hit ? Number(hit.lng) : NaN;
        if (hit && isFinite(la) && isFinite(ln) && Math.abs(la) <= 90 && Math.abs(ln) <= 180 && hitNameOk(hit)) {
          done = true;
          rkCctv.point = { lat: la, lng: ln, label: lab };
          rkCctvPaint();
          rkCctvLoad({ restart: true });
          try { if (window.__rkStat) window.__rkStat('cctv_place', core); } catch (eC1) {}
          return;
        }
        step();
      });
    } catch (eC2) {
      if (!fired) { fired = true; try { clearTimeout(to); } catch (eC3) {} step(); }
    }
  }
  step();
}
function rkCctvSearch() {
  var q = document.getElementById('cctv-q');
  var raw = q ? String(q.value || '').trim() : '';
  var val = rkCctvPlaceClean(raw);
  if (!val) {
    /* v575 — 지명이 없어도 입력칸은 비우지 않는다(손님이 적은 글씨 그대로) */
    rkCctv.point = null;
    rkCctvPaint();
    rkCctvListNote('현위치를 확인하는 중…');
    rkCctvLoad({ restart: true });
    return;
  }
  rkCctvGeo(val);
}
function rkCctvHereAgain() {
  var q = document.getElementById('cctv-q');
  if (q) q.value = '';
  rkCctv.point = null;
  try { if (typeof rkGeoNow === 'function') rkGeoNow(); } catch (e) {}
  rkCctvPaint();
  rkCctvListNote('현위치를 확인하는 중…');
  rkCctvGeoNow(true);
  setTimeout(function () { if (rkCctv.point && rkCctv.point.lat != null) return; rkCctvLoad({ restart: true, geoTried: 1 }); }, 1200);
  try { rkCctvQExStart(); } catch (eQ) {}
}
var RK_CCTV_QEX = [
  '예) 세류사거리',
  '예) 매송IC',
  '예) 팔탄 주변',
  '예) 39번국도',
  '예) 조남분기점',
  '예) 수원역 인근',
  '예) 안산 고잔동',
  '예) 서서울영업소',
  '예) 판교분기점',
  '예) 오산IC',
  '예) 영동선 안산분기점',
  '예) 대전 유성IC',
  '예) 팔탄사거리',
  '예) 화성휴게소',
  '예) 부산 사상구',
  '예) 인천 송도',
  '예) 김포한강로',
  '예) 동탄톨게이트',
  '예) 목감사거리',
  '예) 시흥하중동'
];
var RK_CCTV_Q_PH = '예) 세류사거리';
var rkCctvQExSt = { timer: null, blink: null, idx: 0, ci: 0, phase: 'rest', caretOn: true, reduced: false };
try { rkCctvQExSt.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (eQxRm) {}
function rkCctvQxEl(id) { return document.getElementById(id); }
function rkCctvQExCanRun() {
  try {
    var sh = rkCctvQxEl('cctv-sheet'), q = rkCctvQxEl('cctv-q');
    if (!sh || sh.hidden) return false;
    if (!q || q.hidden || q.offsetParent === null) return false;
    if (String(q.value || '').length) return false;       /* 입력이 있으면 멈춤 */
    if (document.activeElement === q) return false;       /* 칸을 누르면 멈춤 */
    if (document.hidden) return false;
    if (rkCctvVoice && rkCctvVoice.on) return false;      /* 듣는 중에는 예시를 멈춤 */
    return true;
  } catch (e) { return false; }
}
function rkCctvQExFit(full) {
  try {
    var ex = rkCctvQxEl('cctv-qex'), line = rkCctvQxEl('cctv-qex-line'), el = rkCctvQxEl('cctv-qex-type');
    if (!ex || !line || !el || ex.hidden) return;
    var avail = ex.clientWidth - 52;                      /* 좌우 여백 12 + 40 (마이크 자리) */
    if (!avail || avail < 40) return;
    var size = 12.5;
    ex.style.fontSize = size + 'px';
    el.textContent = String(full || '');
    line.style.transform = '';
    while (line.scrollWidth > avail && size > 10.5) { size -= 0.5; ex.style.fontSize = size + 'px'; }
    el.textContent = '';
  } catch (e) {}
}
function rkCctvQExShift() {
  try {
    var ex = rkCctvQxEl('cctv-qex'), line = rkCctvQxEl('cctv-qex-line');
    if (!ex || !line || ex.hidden) return;
    var avail = ex.clientWidth - 52;
    var over = line.scrollWidth - avail;
    line.style.transform = over > 0 ? 'translateX(' + (-over) + 'px)' : '';
  } catch (e) {}
}
function rkCctvQExStart() {
  var ex = rkCctvQxEl('cctv-qex'), q = rkCctvQxEl('cctv-q');
  if (!ex || !q) return;
  if (!rkCctvQExCanRun()) { rkCctvQExStop(); return; }
  if (rkCctvQExSt.timer) return;                        /* 이미 돌고 있으면 그대로 */
  ex.hidden = false;
  q.setAttribute('placeholder', '');                    /* 정적 안내와 겹치지 않게 */
  var car = rkCctvQxEl('cctv-qex-caret'), el = rkCctvQxEl('cctv-qex-type'), line = rkCctvQxEl('cctv-qex-line');
  if (car) { car.hidden = !!rkCctvQExSt.reduced; car.style.opacity = '1'; }
  if (el) el.textContent = '';
  if (line) line.style.transform = '';
  rkCctvQExSt.phase = 'rest'; rkCctvQExSt.ci = 0; rkCctvQExSt.caretOn = true;
  rkCctvQExSt.idx = rkCctvQExSt.idx % RK_CCTV_QEX.length;
  rkCctvQExFit(RK_CCTV_QEX[rkCctvQExSt.idx]);
  rkCctvQExSt.timer = setTimeout(rkCctvQExTick, 420);
  if (!rkCctvQExSt.reduced && !rkCctvQExSt.blink) {
    rkCctvQExSt.blink = setInterval(function () {   /* 다 쓴 뒤·쉬는 동안에만 깜박인다 */
      try {
        if (rkCctvQExSt.phase !== 'hold' && rkCctvQExSt.phase !== 'gap') return;
        var c = rkCctvQxEl('cctv-qex-caret'); if (!c) return;
        rkCctvQExSt.caretOn = !rkCctvQExSt.caretOn;
        c.style.opacity = rkCctvQExSt.caretOn ? '1' : '0';   /* 자리(폭)는 그대로 두고 불투명도만 */
      } catch (eB) {}
    }, 520);
  }
}
function rkCctvQExStop() {
  if (rkCctvQExSt.timer) { clearTimeout(rkCctvQExSt.timer); rkCctvQExSt.timer = null; }
  if (rkCctvQExSt.blink) { clearInterval(rkCctvQExSt.blink); rkCctvQExSt.blink = null; }
  var ex = rkCctvQxEl('cctv-qex'), el = rkCctvQxEl('cctv-qex-type'), line = rkCctvQxEl('cctv-qex-line');
  var car = rkCctvQxEl('cctv-qex-caret'), q = rkCctvQxEl('cctv-q');
  if (ex) { ex.hidden = true; ex.style.fontSize = ''; }
  if (el) el.textContent = '';
  if (line) line.style.transform = '';
  if (car) { car.hidden = false; car.style.opacity = ''; }
  if (q && !(rkCctvVoice && rkCctvVoice.on) && !String(q.value || '').length) q.setAttribute('placeholder', RK_CCTV_Q_PH);
  rkCctvQExSt.phase = 'rest'; rkCctvQExSt.ci = 0; rkCctvQExSt.caretOn = true;
}
function rkCctvQExTick() {
  rkCctvQExSt.timer = null;
  var ex = rkCctvQxEl('cctv-qex'), el = rkCctvQxEl('cctv-qex-type');
  if (!ex || !el) return;
  if (!rkCctvQExCanRun()) { rkCctvQExStop(); return; }
  var full = RK_CCTV_QEX[rkCctvQExSt.idx % RK_CCTV_QEX.length];
  var ph = rkCctvQExSt.phase, d = 90;
  var car = rkCctvQxEl('cctv-qex-caret'), line = rkCctvQxEl('cctv-qex-line');
  if (rkCctvQExSt.reduced) {                      /* 움직임 최소화: 깜박임 없이 문구만 조용히 교체 */
    if (car) car.style.opacity = '0';
    el.textContent = full;
    rkCctvQExShift();
    rkCctvQExSt.idx = (rkCctvQExSt.idx + 1) % RK_CCTV_QEX.length;
    rkCctvQExSt.timer = setTimeout(function () {
      if (!rkCctvQExCanRun()) { rkCctvQExStop(); return; }
      var e2 = rkCctvQxEl('cctv-qex-type'); if (e2) e2.textContent = '';
      var l2 = rkCctvQxEl('cctv-qex-line'); if (l2) l2.style.transform = '';
      rkCctvQExFit(RK_CCTV_QEX[rkCctvQExSt.idx]);
      rkCctvQExSt.timer = setTimeout(rkCctvQExTick, 520);
    }, 4600);
    return;
  }
  if (ph === 'rest') {
    rkCctvQExSt.phase = 'typing'; rkCctvQExSt.ci = 0;
    if (car) { car.hidden = false; car.style.opacity = '1'; }
    d = 480;
  } else if (ph === 'typing') {
    rkCctvQExSt.ci += 1;
    el.textContent = full.slice(0, rkCctvQExSt.ci);
    rkCctvQExShift();
    if (car) { car.hidden = false; car.style.opacity = '1'; }   /* 치는 동안은 커서를 켜 둔다 */
    if (rkCctvQExSt.ci >= full.length) { rkCctvQExSt.phase = 'hold'; d = 1500 + Math.random() * 350; }
    else { d = 68 + Math.random() * 58; }                        /* 사람 타자 속도로 한 글자씩 */
  } else if (ph === 'hold') {
    rkCctvQExSt.phase = 'erasing'; d = 150;
  } else if (ph === 'erasing') {
    rkCctvQExSt.ci -= 1;
    el.textContent = rkCctvQExSt.ci > 0 ? full.slice(0, rkCctvQExSt.ci) : '';
    rkCctvQExShift();
    if (car) { car.hidden = false; car.style.opacity = '1'; }
    if (rkCctvQExSt.ci <= 0) { rkCctvQExSt.phase = 'gap'; d = 330; }
    else { d = 26 + Math.random() * 20; }                        /* 지우는 건 더 빠르게 */
  } else {                                                        /* gap — 다음 예시로 */
    rkCctvQExSt.idx = (rkCctvQExSt.idx + 1) % RK_CCTV_QEX.length;
    rkCctvQExSt.phase = 'rest';
    el.textContent = '';
    if (line) line.style.transform = '';
    rkCctvQExFit(RK_CCTV_QEX[rkCctvQExSt.idx]);
    d = 380;
  }
  rkCctvQExSt.timer = setTimeout(rkCctvQExTick, d);
}
var rkCctvVoice = { rec: null, sid: 0, on: false, err: '' };
function rkCctvVoiceFix(txt) {
  /* 음성 인식이 비틀어 놓은 말을 지역 검색이 알아듣는 모양으로 바로잡는다 */
  var s = String(txt == null ? '' : txt);
  s = s.replace(/씨\s*씨\s*티\s*브이|시\s*시\s*티\s*브이|씨\s*씨\s*티\s*비|시\s*시\s*티\s*비|씨\s*씨\s*tv|시\s*시\s*tv/gi, 'cctv')
       .replace(/아이\s*씨|아이\s*시/gi, 'IC')
       .replace(/제이\s*씨|제이\s*시/gi, 'JC')
       .replace(/티\s*지/gi, 'TG');
  return s.replace(/\s+/g, ' ').trim();
}
function rkCctvVoicePaint(on, msg) {
  rkCctvVoice.on = !!on;
  var btn = rkCctvQxEl('cctv-mic'), hint = rkCctvQxEl('cctv-vhint'), q = rkCctvQxEl('cctv-q');
  if (btn) {
    try { btn.classList.toggle('on', !!on); } catch (e0) {}
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.setAttribute('aria-label', on ? '음성 인식 중지 — 지금 듣기를 멈춥니다' : '지역 이름을 말로 찾기 — 누르고 ‘매송 부근’처럼 말씀하세요');
  }
  if (hint) {
    if (msg) { hint.hidden = false; hint.textContent = String(msg); }
    else { hint.hidden = true; hint.textContent = ''; }
  }
  if (q) {
    if (on) q.setAttribute('placeholder', '듣고 있어요 — 지역 이름을 말씀하세요');
    else q.setAttribute('placeholder', RK_CCTV_Q_PH);
  }
}
function rkCctvVoiceStop(silent, noRestart) {
  var rec = rkCctvVoice.rec;
  rkCctvVoice.sid++;
  rkCctvVoice.rec = null;
  rkCctvVoice.err = '';
  if (rec) {
    try { rec.onresult = null; rec.onend = null; rec.onerror = null; rec.onstart = null; } catch (e0) {}
    try { rec.abort(); } catch (e1) {}
  }
  rkCctvVoicePaint(false, '');
  if (!silent) { try { setToast('음성 인식을 멈췄어요 — 지역 이름을 글로 적어도 찾습니다.'); } catch (e2) {} }
  if (!noRestart) { try { rkCctvQExStart(); } catch (e3) {} }
  return false;
}
function rkCctvVoiceToggle() {
  if (rkCctvVoice.rec || rkCctvVoice.on) return rkCctvVoiceStop(false);   /* 다시 누르면 중지 */
  var C = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!C) {
    try { setToast('이 브라우저는 말로 찾기를 지원하지 않아요 — 지역 이름을 글로 적어 주세요.'); } catch (e0) {}
    return false;
  }
  /* 앱의 계속 듣기(일상·견인차 모드·통역)와 마이크가 겹치지 않게 잠시 멈춘다 */
  try { if (typeof listening !== 'undefined' && listening && typeof stopListening === 'function') stopListening(); } catch (e1) {}
  rkCctvQExStop();
  var q = rkCctvQxEl('cctv-q');
  try { if (q && document.activeElement === q) q.blur(); } catch (e2) {}
  var rec = null;
  try { rec = new C(); } catch (e3) { return false; }
  var sid = ++rkCctvVoice.sid;
  rkCctvVoice.rec = rec;
  rkCctvVoice.err = '';
  rec.lang = 'ko-KR';
  rec.interimResults = true;
  rec.continuous = false;
  rec.maxAlternatives = 1;
  var got = '';
  rec.onstart = function () {
    if (sid !== rkCctvVoice.sid) return;
    rkCctvVoicePaint(true, '듣는 중… “매송 부근”처럼 지역 이름을 말씀하세요. 말이 끝나면 저절로 찾습니다.');
  };
  rec.onresult = function (ev) {
    if (sid !== rkCctvVoice.sid) return;
    var fin = '', itr = '';
    try {
      for (var i = ev.resultIndex; i < ev.results.length; i++) {
        var r = ev.results[i];
        if (!r || !r[0]) continue;
        if (r.isFinal) fin += r[0].transcript; else itr += r[0].transcript;
      }
    } catch (e4) {}
    if (fin) got += fin;
    var shown = String((got + ' ' + itr) || '').replace(/\s+/g, ' ').trim();
    if (shown && q) q.value = shown;      /* 말하는 중간 글자도 바로 칸에 보여 준다 */
  };
  rec.onerror = function (ev) {
    if (sid !== rkCctvVoice.sid) return;
    var code = (ev && ev.error) || '';
    var msg = '말이 잘 안 들렸습니다 — 마이크를 다시 눌러 한 번 더 말해 주세요.';
    if (code === 'not-allowed' || code === 'service-not-allowed') msg = '마이크 사용이 허용되지 않았습니다 — 주소창의 자물쇠(사이트 설정)에서 마이크를 허용해 주세요.';
    else if (code === 'audio-capture') msg = '마이크를 찾지 못했습니다 — 폰의 마이크를 확인한 뒤 다시 눌러 주세요.';
    else if (code === 'network') msg = '음성 인식 서버에 연결하지 못했습니다 — 잠시 뒤 다시 눌러 주세요.';
    else if (code === 'no-speech') msg = '말소리가 들리지 않았습니다 — 마이크를 다시 눌러 지역 이름을 말해 주세요.';
    else if (code === 'aborted') return;
    rkCctvVoice.err = msg;
    try { setToast(msg); } catch (e5) {}
  };
  rec.onend = function () {
    if (sid !== rkCctvVoice.sid) return;
    rkCctvVoice.rec = null;
    var txt = String(got || '').trim();
    var err = rkCctvVoice.err || '';
    rkCctvVoice.err = '';
    rkCctvVoicePaint(false, '');
    if (txt) {
      txt = rkCctvVoiceFix(txt);
      if (q) q.value = txt;
      var core = '';
      try { core = rkCctvPlaceClean(txt); } catch (e6) {}
      try { setToast(core ? ('“' + txt + '” → ‘' + core + '’ 주변 CCTV를 찾습니다.') : ('“' + txt + '” — 그 주변 CCTV를 찾습니다.')); } catch (e7) {}
      try { rkCctvSearch(); } catch (e8) {}     /* 채운 말로 바로 검색·재생 */
      return;
    }
    if (err) { try { rkCctvQExStart(); } catch (e9) {} return; }
    try { setToast('말이 잘 안 들렸습니다 — 마이크를 다시 눌러 주세요.'); } catch (e10) {}
    try { rkCctvQExStart(); } catch (e11) {}
  };
  try { rec.start(); } catch (e12) {
    rkCctvVoice.rec = null;
    rkCctvVoicePaint(false, '');
    try { rkCctvQExStart(); } catch (e13) {}
    try { setToast('음성 인식을 시작하지 못했습니다 — 잠시 뒤 다시 눌러 주세요.'); } catch (e14) {}
  }
  return false;
}
(function () {
  var q = document.getElementById('cctv-q');
  if (!q) return;
  q.addEventListener('focus', function () { try { rkCctvQExStop(); } catch (e) {} });
  q.addEventListener('input', function () {
    try { if (String(q.value || '').length) rkCctvQExStop(); else rkCctvQExStart(); } catch (e) {}
  });
  q.addEventListener('blur', function () {
    setTimeout(function () { try { if (!String(q.value || '').trim()) rkCctvQExStart(); } catch (e) {} }, 130);
  });
  document.addEventListener('visibilitychange', function () {
    try {
      if (document.hidden) { rkCctvQExStop(); rkCctvVoiceStop(true); }
      else rkCctvQExStart();
    } catch (e) {}
  });
  window.addEventListener('resize', function () {
    try {
      if (!rkCctvQExCanRun()) return;
      var ex = rkCctvQxEl('cctv-qex');
      if (!ex || ex.hidden) return;
      rkCctvQExFit(RK_CCTV_QEX[rkCctvQExSt.idx % RK_CCTV_QEX.length]);
      if (rkCctvQExSt.timer && rkCctvQExSt.phase === 'typing') rkCctvQExShift();
    } catch (e) {}
  });
})();
function rkCctvGeoNow(fresh) {
  /* v816k ④ — 평택 등 타 지역 현위치 GPS: 오래된 캐시(maximumAge 60000)를 쓰지 않고 새로 잡는다(fresh·기본 모두 0)
     · 성공하면 이전 기본(안산) 폴백 좌표를 언제나 새 현위치로 덮는다
     · 실패하면 원인별 정직 안내(권한 꺼짐/시간 초과/위치 사용 불가) */
  try {
    if (!navigator.geolocation) { rkCctvListNote('이 기기에서는 위치 기능을 사용할 수 없습니다 — 지역 이름으로 찾아 주세요.'); return false; }
    rkCctv._geoBusy = 1; rkCctv._geoAt = Date.now();
    rkCctvListNote('현위치를 확인하는 중…');
    try { window.__rkCctvGeoAsk = { at: Date.now(), fresh: !!fresh, maximumAge: 0, enableHighAccuracy: true }; } catch (eG0) {}
    navigator.geolocation.getCurrentPosition(function (pos) {
      rkCctv._geoBusy = 0;
      var la = Number(pos.coords.latitude), ln = Number(pos.coords.longitude);
      if (!isFinite(la) || !isFinite(ln) || Math.abs(la) < 0.001 || Math.abs(ln) < 0.001) return;
      rkCctv.point = { lat: la, lng: ln, label: '현위치', fresh: 1 };
      try { localStorage.setItem('rk_cctv_lastpos_v1', JSON.stringify({ lat: la, lng: ln, label: '현위치', at: Date.now() })); } catch (eLs) {}
      try { window.__rkCctvGeoOk = { at: Date.now(), lat: la, lng: ln }; } catch (eG1) {}
      rkCctvPaint();
      rkCctvLoad({ restart: true, geoTried: 1 });
    }, function (err) {
      rkCctv._geoBusy = 0;
      var code = (err && err.code) || 0;
      var msg = code === 1 ? '위치 권한이 꺼져 있어 현위치를 잡지 못했어요 — 주소창 자물쇠에서 위치를 허용하거나 [현위치]를 다시 눌러 주세요.'
        : (code === 3 ? '현위치를 잡는 데 시간이 걸려요 — [현위치]를 한 번 더 눌러 주세요.'
        : '현위치를 확인하지 못했어요 — [현위치]를 다시 눌러 주세요.');
      rkCctvListNote(msg);
      try { window.__rkCctvGeoErr = { at: Date.now(), code: code, msg: msg }; } catch (eG2) {}
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
    return true;
  } catch (e) { rkCctv._geoBusy = 0; return false; }
}
function rkCctvLoad(opts) {
  opts = opts || {};
  var h = rkCctvHere();
  if (h.lat == null || h.lng == null) {
    if (!opts.geoTried) {
      opts.geoTried = 1;
      if (rkCctvGeoNow(true)) return;
    }
    /* v816k ④ — GPS 가 아직 응답 전이면 «확인 중» 으로 정직하게 표시(곧바로 실패문구로 덮지 않는다) */
    if (rkCctv._geoBusy) { rkCctvListNote('현위치를 확인하는 중…'); rkCctvPaint(); return; }
    rkCctvListNote('현위치를 아직 확인하지 못했습니다 — [현위치]를 눌러 주세요.');
    rkCctvPaint();
    return;
  }
  var _loadSeqK = (rkCctv._loadSeq = (rkCctv._loadSeq || 0) + 1);   /* v816k ④ — 늦게 도착한 옛 응답이 새 목록을 덮지 않게 순번 가드 */
  var url = RK_CCTV_API + '/api/cctv?lat=' + encodeURIComponent(h.lat.toFixed(5)) + '&lng=' + encodeURIComponent(h.lng.toFixed(5)) + '&radiusKm=15';
  rkCmap.ringKm = 15;
  if (!opts.silent) { rkCctvListNote(opts.restart ? '가까운 CCTV를 찾는 중…' : '새 영상 주소 확인 중…'); try { rkCctvBlank(false); } catch (eB0) {} }
  var done = false;
  var finish = function (j) {
    if (done) return;
    if (_loadSeqK !== rkCctv._loadSeq) { return; }   /* v816k ④ — 더 새 조회가 있으면 옛 응답 무시(0곳 덮어쓰기 방지) */
    done = true;
    if (!j || !j.ok) {
      /* v859 — 간헐 502 · ERR_ABORTED(탭 전환으로 요청이 끊김) 대응: 1.2초 뒤 딱 1번만 조용히 다시 시도 */
      if ((opts.netRetry || 0) < 1) {
        rkCctvListNote('연결이 잠시 끊겨 다시 불러오는 중…');
        try { window.__rkCctvNetRetry = (window.__rkCctvNetRetry || 0) + 1; } catch (eNr0) {}
        setTimeout(function () {
          var shN = document.getElementById('cctv-sheet');
          if (!shN || shN.hidden) return;
          rkCctvLoad({ restart: opts.restart, silent: true, keep: opts.keep, retry: opts.retry, netRetry: (opts.netRetry || 0) + 1 });
        }, 1200);
        return;
      }
      rkCctvListNote('CCTV 목록을 받지 못했습니다 — 잠시 뒤 [다시 찾기]를 눌러 주세요.');
      try { rkCctvBlank(true, 'CCTV 목록을 받지 못했습니다', '인터넷 연결을 확인하고 잠시 뒤 [다시 찾기]를 눌러 주세요.'); } catch (eB1) {}
      return;
    }
    rkCctv.items = j.items || [];
    if (rkCctv.items.length) { rkCctv._emptyRetry = 0; if (rkCctv._emptyRetryT) { try { clearTimeout(rkCctv._emptyRetryT); } catch (eRt0) {} rkCctv._emptyRetryT = 0; } }
    if (!rkCctv.items.length) {
      /* 국가교통정보센터 응답이 느려 빈 목록이 온 경우 — 조용히 두 번 더 시도한다 */
      var blocked = !!(j.quota && j.quota.blocked);
      if (!blocked && (opts.retry || 0) < (j.upstream ? 2 : 1)) {
        rkCctvListNote(j.upstream ? '국가교통정보센터 응답이 잠시 지연되고 있습니다 — 다시 찾는 중…' : '주변 CCTV를 다시 확인하고 있습니다…');
        setTimeout(function () { rkCctvLoad({ restart: opts.restart, silent: true, keep: opts.keep, retry: (opts.retry || 0) + 1 }); }, 2500);
        return;
      }
      /* ══ v620 (사장님 지시 2026-12-16) — 검은 화면·‘CCTV를 고르는 중…’에서 멈추지 않고
         왜 안 나오는지 그대로 적어 준다(인증키 승인 대기·한도·주변 없음) ══ */
      var up = String(j.upstream || '');
      var keyHold = /(^|\s)(its\d*|guk\d*):http_401/.test(up) || /http_401/.test(up);
      if (keyHold) {
        rkCctvListNote('국가교통정보센터(ITS) 인증키 증설 승인 대기 중 — 승인되면 자동으로 살아납니다.');
        try { rkCctvBlank(true, '국가교통정보센터(ITS) 인증키 증설 승인 대기 중입니다',
          '승인(12/17~18 예상) 완료 시 자동 복구됩니다. 그때까지는 [다시 찾기]로 확인해 주세요.'); } catch (eB2) {}
      } else if (j.quota && j.quota.blocked) {
        rkCctvListNote('이번 달 영상 목록 한도에 닿아 잠시 쉬는 중입니다.');
        try { rkCctvBlank(true, '이번 달 영상 목록 한도에 닿았습니다', '국가교통정보센터 월 한도가 차면 잠시 후 다시 확인해 주세요. [다시 찾기]로 바로 시도할 수 있습니다.'); } catch (eB3) {}
      } else if (j.upstream) {
        rkCctvListNote('지금은 국가교통정보센터 응답이 지연되고 있습니다 — 잠시 뒤 [다시 찾기]를 눌러 주세요.');
        try { rkCctvBlank(true, '국가교통정보센터 응답이 지연되고 있습니다', '잠시 뒤 [다시 찾기]를 눌러 주세요 — 연결되면 영상이 바로 나옵니다.'); } catch (eB4) {}
      } else {
        rkCctvListNote('이 근처에는 실시간 도로 CCTV가 없습니다 — 다른 지역 이름으로 찾아보세요.');
        try { rkCctvBlank(true, '이 근처에 실시간 도로 CCTV가 없습니다', '지도를 움직여 [이 지역 CCTV 더 보기]를 누르거나, 지역 이름(예: 매송IC·세류사거리)으로 찾아보세요.'); } catch (eB5) {}
      }
      rkCctvRender();
      try { var s2e = document.getElementById('cctv-slot2'); if (s2e) s2e.hidden = true; } catch (eS2e) {}   /* v620 — 빈 화면에 2번 창 검은 상자를 남기지 않는다 */
      /* v816k ④ — ITS 응답 실패·빈 목록으로 «CCTV 0곳» 이 되면 6초마다 자동으로 다시 찾는다(최대 6회, 정직 안내) */
      if (!(j.quota && j.quota.blocked)) {
        rkCctv._emptyRetry = (rkCctv._emptyRetry || 0) + 1;
        if (rkCctv._emptyRetry <= 6) {
          var nTry = rkCctv._emptyRetry;
          rkCctvListNote('CCTV 목록을 다시 찾는 중… (' + nTry + '/6) — 잠시만요');
          try { if (rkCctv._emptyRetryT) clearTimeout(rkCctv._emptyRetryT); } catch (eRt1) {}
          rkCctv._emptyRetryT = setTimeout(function () {
            rkCctv._emptyRetryT = 0;
            var shR = document.getElementById('cctv-sheet');
            if (!shR || shR.hidden) return;
            rkCctvLoad({ restart: true, retry: 0, autoRetry: nTry });
          }, 6000);
        }
      }
      return;
    }
    rkCctvListNote(rkCctv.items.length + '곳 · 가까운 순 · 90초마다 자동 재연결');
    try { rkCctvBlank(false); } catch (eB6) {}
    rkCctvRender();
    var want = rkCctv.sel;
    var same = want ? rkCctvFind(want.name) : null;
    if (same) {
      /* v815n ① — 4+1 방 칸과 같은 CCTV 영상을 공유(미러) 중이면 메인 자체 스트림을 다시 열지 않는다 */
      var _mir815n = !!(window.__rkRoomMirror && (window.__rkRoomMirror.on || window.__rkRoomMirror.waiting) && window.__rkRoomMirror.from === same.name);
      if ((opts.restart || same.url !== want.url) && !_mir815n) rkCctvStartSource(same, true);
      else rkCctv.sel = same;
    } else if (opts.restart || !rkCctv.sel) {
      rkCctvPlay(0);
      /* v580 — 창을 열면 기본으로 2번 창(그다음 가까운 CCTV)까지 같이 켠다 */
      try { rkCctvDuoAuto(); } catch (eDuo0) {}
    }
  };
  try {
    fetch(url, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(finish).catch(function () { finish(null); });
  } catch (e) { finish(null); }
}
function rkCctvFind(name) {
  var n = String(name || '');
  for (var i = 0; i < rkCctv.items.length; i++) {
    if (rkCctv.items[i].name === n) return rkCctv.items[i];
  }
  return null;
}
var RK_CCTV2_RAF = 0;
function rkCctvListSecond() {
  var box = document.getElementById('cctv-list');
  if (!box) return null;
  var rows = box.querySelectorAll('.cctv-row');
  if (rows.length < 2) return null;
  var br = box.getBoundingClientRect();
  if (!br.height) return null;
  var vis = [], i;
  for (i = 0; i < rows.length; i++) {
    var r = rows[i].getBoundingClientRect();
    var top = Math.max(r.top, br.top + 1), bot = Math.min(r.bottom, br.bottom - 1);
    var seen = bot - top;
    if (seen > 0 && seen >= Math.min(r.height * 0.6, 22)) vis.push(rows[i]);
  }
  return vis.length >= 2 ? vis[1] : null;
}
function rkCctvListMark() {
  var box = document.getElementById('cctv-list');
  if (!box) return;
  var rows = box.querySelectorAll('.cctv-row');
  var pick = rkCctvListSecond(), i;
  for (i = 0; i < rows.length; i++) rows[i].classList.toggle('second', rows[i] === pick);
}
function rkCctvListMarkSoon() {
  if (RK_CCTV2_RAF) return;
  try {
    RK_CCTV2_RAF = requestAnimationFrame(function () { RK_CCTV2_RAF = 0; try { rkCctvListMark(); } catch (e) {} });
  } catch (e) { RK_CCTV2_RAF = 0; try { rkCctvListMark(); } catch (e2) {} }
}
try {
  var _lst = document.getElementById('cctv-list');
  if (_lst && !_lst.__rkSecond) {
    _lst.__rkSecond = 1;
    _lst.addEventListener('scroll', rkCctvListMarkSoon, { passive: true });
  }
} catch (eL) {}
try {
  window.addEventListener('resize', function () { try { rkCctvListMarkSoon(); } catch (e) {} });
} catch (eR) {}
try { window.rkCctvListMark = rkCctvListMark; window.rkCctvListMarkSoon = rkCctvListMarkSoon; } catch (eW) {}
function rkCctvRender() {
  var box = document.getElementById('cctv-list');
  if (!box) return;
  var out = [], i;
  for (i = 0; i < rkCctv.items.length; i++) {
    var it = rkCctv.items[i];
    var on = (rkCctv.sel && rkCctv.sel.name === it.name) ? ' on' : '';
    var fmt = (it.kind === 'hls') ? '실시간' : (it.kind === 'img' ? '정지영상' : '동영상');
    out.push('<button type="button" class="cctv-row' + on + '" onclick="rkCctvPlay(' + i + ')" aria-label="' +
      rkCctvEsc(it.name) + ' ' + it.distKm + '킬로미터 — 앱에서 바로 재생">' +
      '<span class="cctv-row-i" aria-hidden="true"><svg class="rk-ico" width="15" height="15" aria-hidden="true" focusable="false"><use href="#i-cctv"/></svg></span>' +
      '<span class="cctv-row-t"><b>' + rkCctvEsc(it.name) + '</b>' +
      '<span>' + it.distKm + 'km · ' + fmt + ' · 녹화·이미지 저장</span></span>' +
      '<span class="cctv-row-go" aria-hidden="true">' + (on ? '<span class="cctv-go-live" aria-hidden="true"><span class="cctv-go-dot"></span><span class="cctv-go-w"><i></i><i></i><i></i></span></span><span class="cctv-go-tx">재생 중</span>' : '보기') + '</span></button>');
  }
  box.innerHTML = out.join('');
  /* v812 — 목록·라이브 타일이 살아나면(어느 경로로 items 가 채워졌든) 에러 문구와 흰 안내 박스를 즉시 해제하고
     1번 카메라를 자동 연결한다. 예전: API 한 번 실패한 뒤 아래 4+1 타일이 정상 라이브여도
     «CCTV 목록을 받지 못했습니다» + 흰 안내 박스가 그대로 남았다(실폰 09:19·09:28 캡처). */
  if (rkCctv.items && rkCctv.items.length) {
    try { var bl812 = document.getElementById('cctv-blank'); if (bl812 && !bl812.hidden) rkCctvBlank(false); } catch (eC812a) {}
    try { var st812 = document.getElementById('cctv-state'); if (st812 && !st812.hidden) rkCctvState(''); } catch (eC812b) {}
    try {
      var nm812 = document.getElementById('cctv-now-name');
      if (nm812 && /받지 못했|응답하지 않|한도|지연|고르는 중/.test(nm812.textContent || '')) {
        var it812 = rkCctv.sel || rkCctv.items[0];
        if (it812) rkCctvName(rkCctvLabel(it812.name, it812.distKm));
      }
    } catch (eC812c) {}
    if (!rkCctv.sel) { try { rkCctvPlay(0); } catch (eC812d) {} }   /* 살아 있는 1번 카메라 자동 연결 */
  }
  if (!out.length) {
    /* v620 — 목록이 비었을 때 빈 칸 대신 이유와 [다시 찾기] */
    box.innerHTML = '<div class="cctv-row-empty"><b>지금은 보여 드릴 CCTV 목록이 없습니다</b>'
      + '<span id="cctv-list-why">위 지도에서 지역을 옮기거나 [다시 찾기]를 눌러 주세요.</span>'
      + '<button type="button" onclick="return rkCctvAgain()"><svg class="rk-ico" viewBox="0 0 24 24" width="11" height="11" aria-hidden="true" focusable="false"><use href="#i-search"/></svg>다시 찾기</button></div>';
  }
  try { rkCmapPaint(); } catch (eMap) {}   /* v577 — 지도 카메라 핀도 목록과 같은 순서·같은 강조 */
  try { if (!box.__rkSecond) { box.__rkSecond = 1; box.addEventListener('scroll', rkCctvListMarkSoon, { passive: true }); } rkCctvListMarkSoon(); } catch (eSec2) {}
}
function rkCctvEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function rkCctvPlay(i) {
  var it = rkCctv.items[i | 0];
  if (!it) return false;
  /* v580 — 지도 핀·목록을 누르면 지금 고른 창에 재생(2번 창을 고른 상태면 2번 창에) */
  if (rkCctv.duo && rkCctvFocusSlot() === 1) {
    var p2 = document.getElementById('cctv-player');
    if (p2) p2.hidden = false;
    rkCctvPlay2(it);
    return false;
  }
  var p = document.getElementById('cctv-player');
  if (p) p.hidden = false;
  /* v815n ① — 4+1 방 칸에서 이미 실시간으로 붙어 있는 같은 CCTV 면 새 연결을 열지 않고 그 칸 영상과 공유(미러) */
  try {
    if (window.rkRoomShareMain && window.rkRoomShareMain(it.name)) {
      rkCctvRender();
      try { rkCctvFavRender(); } catch (eFv2a) {}
      return false;
    }
  } catch (eSh0) {}
  rkCctvStartSource(it, false);
  rkCctvRender();
  try { rkCctvFavRender(); } catch (eFv2) {}
  return false;
}
function rkCctvHls(cb) {
  if (window.Hls) { cb(); return; }
  if (rkCctv.hlsLoading) { setTimeout(function () { rkCctvHls(cb); }, 140); return; }
  rkCctv.hlsLoading = 1;
  var s = document.createElement('script');
  s.src = 'assets/hls.min.js?v=557';
  s.async = true;
  s.onload = function () { rkCctv.hlsLoading = 0; cb(); };
  s.onerror = function () { rkCctv.hlsLoading = 0; rkCctvState('영상 엔진을 불러오지 못했습니다 — 잠시 뒤 다시 눌러 주세요.'); };
  document.head.appendChild(s);
}
function rkCctvStartSource(item, seamless) {
  if (!item) return;
  var v = document.getElementById('cctv-video');
  rkCctv.sel = item;
  rkCctv.lastT = 0;
  rkCctv.lastMove = Date.now();
  rkCctvName(rkCctvLabel(item.name, item.distKm));
  try { rkCmapSel(item); } catch (eMap1) {}   /* v577 — 지도 강조 핀 따라 이동 */
  if (!seamless) rkCctvState('');
  rkCctvWatchOn();
  if (!v) return;
  if (!seamless) {
    try { if (rkCctv.hls) { rkCctv.hls.destroy(); rkCctv.hls = null; } } catch (eNew0) {}
    try { v.removeAttribute('src'); v.load(); } catch (eNew1) {}
  }
  try { v.muted = true; v.setAttribute('muted', ''); v.playsInline = true; } catch (e0) {}
  if (!v._rkCctvHook) {
    v._rkCctvHook = 1;
    try {
      v.addEventListener('playing', function () { rkCctvState(''); rkCctv.fails = 0; });
      v.addEventListener('canplay', function () { rkCctvState(''); });
    } catch (eHk) {}
  }
  /* v815f — 정지영상(img) 소스 지원: <video> 대신 이미지(cctv-still)로 표시 */
  if (item.kind !== 'hls') {
    var stillEl = document.getElementById('cctv-still');
    if (!stillEl) {
      stillEl = document.createElement('img');
      stillEl.id = 'cctv-still'; stillEl.className = 'cctv-video cctv-still'; stillEl.alt = ''; stillEl.setAttribute('aria-hidden', 'true');
      var stgS = document.getElementById('cctv-stage'); if (stgS) stgS.insertBefore(stillEl, v);
    }
    if (item.kind === 'img') {
      try { v.style.display = 'none'; } catch (eS0) {}
      try { stillEl.style.display = 'block'; } catch (eS1) {}
      if (rkCctv.hls) { try { rkCctv.hls.destroy(); } catch (eS2) {} rkCctv.hls = null; }
      var tokI = (rkCctv.stillTok = (rkCctv.stillTok || 0) + 1);
      stillEl.onload = function () { if (rkCctv.stillTok !== tokI) return; try { rkCctvState(''); rkCctv.fails = 0; rkCctv.lastMove = Date.now(); } catch (eS3) {} };
      stillEl.onerror = function () { if (rkCctv.stillTok !== tokI) return; try { rkCctvReconnect('정지영상 오류'); } catch (eS4) {} };
      stillEl.src = item.stream + (item.stream.indexOf('?') >= 0 ? '&' : '?') + 't=' + Date.now();
      rkCctv.still = 1;
      try { window.__rkCctvStill = { on: true, src: stillEl.src, at: Date.now() }; } catch (eS5) {}
      return;
    }
    rkCctv.still = 0;
    try { stillEl.style.display = 'none'; stillEl.removeAttribute('src'); } catch (eS6) {}
    try { v.style.display = ''; } catch (eS7) {}
  } else {
    rkCctv.still = 0;
    var stillOff = document.getElementById('cctv-still');
    if (stillOff) { try { stillOff.style.display = 'none'; } catch (eS8) {} }
    try { v.style.display = ''; } catch (eS9) {}
  }
  if (item.kind === 'hls') {
    if (v.canPlayType && v.canPlayType('application/vnd.apple.mpegurl')) {
      if (rkCctv.hls) { try { rkCctv.hls.destroy(); } catch (e1) {} rkCctv.hls = null; }
      if (!seamless || v.src !== item.stream) v.src = item.stream;
      try { rkCctvPlaySafe(v); } catch (e2) {}
      return;
    }
    rkCctvHls(function () {
      if (!window.Hls || !Hls.isSupported()) {
        v.src = item.stream;
        try { rkCctvPlaySafe(v); } catch (e3) {}
        return;
      }
      var h = rkCctv.hls;
      if (!h) {
        h = new Hls({
          enableWorker: true, lowLatencyMode: false,
          /* 15초짜리 세그먼트라 라이브 끝에 딱 붙이면 한 칸씩 멈춘다 — 5칸(약 75초) 뒤에서 재생해 끊김을 없앤다 */
          maxBufferLength: 60, maxMaxBufferLength: 120, backBufferLength: 60,
          liveSyncDurationCount: 5, liveMaxLatencyDurationCount: 16,
          manifestLoadingTimeOut: 12000, levelLoadingTimeOut: 12000, fragLoadingTimeOut: 20000,
          manifestLoadingMaxRetry: 2, fragLoadingMaxRetry: 3
        });
        rkCctv.hls = h;
        h.on(Hls.Events.ERROR, function (ev, d) {
          if (d && d.fatal) rkCctvReconnect('영상 오류');
        });
        h.on(Hls.Events.MANIFEST_PARSED, function () { try { rkCctvPlaySafe(v); } catch (e4) {} });
        h.attachMedia(v);
      }
      try { h.loadSource(item.stream); } catch (e5) { return; }
      try { h.startLoad(); } catch (e6) {}
      try { rkCctvPlaySafe(v); } catch (e7) {}
    });
  } else {
    if (rkCctv.hls) { try { rkCctv.hls.destroy(); } catch (e8) {} rkCctv.hls = null; }
    v.loop = true;
    v.src = item.stream + '&t=' + Date.now();
    try { rkCctvPlaySafe(v); } catch (e9) {}
  }
}
function rkCctvWatchOn() {
  if (rkCctv.watchTimer) return;
  rkCctv.watchTimer = setInterval(function () {
    var v = document.getElementById('cctv-video');
    if (!v || !rkCctv.sel) return;
    /* v815n ① — 4+1 방 칸과 같은 CCTV 를 «공유(미러)» 중이면 메인 자체 스트림 재연결을 하지 않는다 */
    if (window.__rkRoomMirror && (window.__rkRoomMirror.on || window.__rkRoomMirror.waiting) && window.__rkRoomMirror.from === rkCctv.sel.name) { rkCctv.lastMove = Date.now(); rkCctv.fails = 0; return; }
    /* v815f — 정지영상(img) 소스는 이미지 로드로 건강 확인 */
    if (rkCctv.still) {
      var si = document.getElementById('cctv-still');
      if (si && si.complete && si.naturalWidth > 0) { rkCctv.lastMove = Date.now(); rkCctv.lastT++; return; }
      if (Date.now() - (rkCctv.lastMove || 0) > 15000) { rkCctv.lastMove = Date.now(); rkCctvReconnect('정지영상 멈춤'); }
      return;
    }
    if (v.error) { rkCctv.lastMove = 0; rkCctvReconnect('영상 오류'); return; }
    if (v.paused) { try { rkCctvPlaySafe(v); } catch (e0) {} }
    if (v.currentTime > rkCctv.lastT + 0.05) { rkCctv.lastT = v.currentTime; rkCctv.lastMove = Date.now(); return; }
    if (Date.now() - rkCctv.lastMove > 15000) { rkCctv.lastMove = Date.now(); rkCctvReconnect('멈춤'); }
  }, 2000);
  rkCctv.listTimer = setInterval(function () {
    if (!rkCctv.sel) return;
    var sh = document.getElementById('cctv-sheet');
    if (!sh || sh.hidden) return;
    rkCctvLoad({ keep: true, silent: true });
  }, 95000);
}
function rkCctvReconnect(reason) {
  if (!rkCctv.sel) return;
  /* v815n ① — 4+1 방 칸과 같은 CCTV 미러 공유 중이면 메인 자체 재연결을 막는다 */
  if (window.__rkRoomMirror && (window.__rkRoomMirror.on || window.__rkRoomMirror.waiting) && window.__rkRoomMirror.from === rkCctv.sel.name) { rkCctv.lastMove = Date.now(); rkCctv.fails = 0; return; }
  var now = Date.now();
  if (rkCctv.busy && (now - rkCctv.retryAt) < 3500) return;
  rkCctv.busy = true;
  rkCctv.retryAt = now;
  rkCctv.fails = (rkCctv.fails || 0) + 1;
  if (rkCctv.fails > 7) {
    rkCctv.busy = false;
    rkCctvState('지금은 이 CCTV 영상이 어렵습니다 — 다른 CCTV를 누르거나 잠시 뒤 다시 눌러 주세요.');
    return;
  }
  rkCctvState('다시 연결 중…');
  /* hls 를 새로 만들어야 '소스 없음' 상태에서 확실히 벗어난다 */
  try { if (rkCctv.hls) { rkCctv.hls.destroy(); rkCctv.hls = null; } } catch (eH0) {}
  var v = document.getElementById('cctv-video');
  if (v) { try { v.removeAttribute('src'); v.load(); } catch (eH1) {} }
  setTimeout(function () {
    rkCctvLoad({ keep: true, restart: true, silent: true });
  }, 500);
  setTimeout(function () { rkCctv.busy = false; }, 4000);
}
function rkCctvFull(on) {
  var p = document.getElementById('cctv-player');
  if (!p) return false;
  on = (on !== false);
  rkCctv.fs = on;
  if (on) {
    p.classList.add('rk-fs');
    try { if (p.requestFullscreen && !document.fullscreenElement) p.requestFullscreen().catch(function () {}); } catch (e0) {}
  } else {
    p.classList.remove('rk-fs');
    p.classList.remove('rk-rot');
    rkCctv.rot = 0;
    try { if (window.rkCctvZoomReset) window.rkCctvZoomReset(); } catch (eZ5) {}
    try { rkCctvRotLabel(); } catch (eRot0) {}
    try { if (window.screen && screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (eRot1) {}
    try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {}); } catch (e1) {}
  }
  var z = document.getElementById('cctv-zoomin'), x = document.getElementById('cctv-fsx');
  if (z) z.hidden = on;
  if (x) x.hidden = !on;
  try { if (typeof window.rkCctvVivid812 === 'function') window.rkCctvVivid812(on ? true : false); } catch (eV1) {}   /* v812 — 전체화면 진입 시 컨트롤 선명 → 잠시 뒤 옅게 */
  /* v588(#82254) — 하단 [전체화면] 버튼이 전체화면에서는 [‹ 이전 화면]으로 바뀐다 */
  try {
    var fb = document.getElementById('cctv-full');
    if (fb) {
      fb.innerHTML = on
        ? '<svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-collapse"/></svg>이전 화면'
        : '<svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-eye"/></svg>전체화면';
      fb.setAttribute('aria-label', on ? '전체화면을 닫고 이전 화면으로 돌아가기' : '영상 전체화면으로 보기');
    }
  } catch (eFB) {}
  /* 안드로이드 뒤로가기(시스템)로도 안전하게 닫히도록 히스토리 한 칸 */
  /* v815f — talk.html 은 1곳 공통 rkStack(rkHistPushFn/rkHistWithdraw)으로 통일(직접 pushState 금지) */
  try {
    if (on && !rkCctv.__fsHist) {
      rkCctv.__fsHist = 1;
      if (typeof window.rkHistPushFn === 'function' && window.__talkExt) window.rkHistPushFn('cctv-fs', function () { try { rkCctvFull(false); } catch (e0) {} });
      else history.pushState({ rkCctvFs: 1 }, '');
    }
    if (!on && rkCctv.__fsHist) { rkCctv.__fsHist = 0; try { if (typeof window.rkHistWithdraw === 'function' && window.__talkExt) window.rkHistWithdraw('cctv-fs'); } catch (eW) {} }
  } catch (eH) {}
  return false;
}
function rkCctvFsBack(ev) {
  if (ev) { try { ev.preventDefault(); } catch (e0) {} try { ev.stopPropagation(); } catch (e1) {} }
  try { rkCctvFull(false); } catch (e2) {}
  try { setToast('이전 화면으로 돌아왔습니다.'); } catch (e3) {}
  return false;
}
try { window.rkCctvFsBack = rkCctvFsBack; } catch (eFB2) {}
try {
  window.addEventListener('popstate', function () {
    try {
      var p = document.getElementById('cctv-player');
      /* v815f — 브리지(rkStack)가 있으면 talk 쪽 closeFn 이 닫는다(여기서 이중 닫기 금지) */
      if (p && p.classList.contains('rk-fs') && !(window.__talkExt && typeof window.rkHistPushFn === 'function')) { rkCctv.__fsHist = 0; rkCctvFull(false); }
    } catch (e0) {}
  });
} catch (ePop) {}
try {
  document.addEventListener('fullscreenchange', function () {
    if (!document.fullscreenElement && rkCctv.rot) {
      var p = document.getElementById('cctv-player');
      if (p) p.classList.remove('rk-rot');
      rkCctv.rot = 0;
      try { rkCctvRotLabel(); } catch (e0) {}
    }
  });
} catch (eFs0) {}
function rkCctvRotLabel() {
  var t = document.getElementById('cctv-rot-tx');
  if (t) t.textContent = rkCctv.rot ? '복원' : '회전';
  var b = document.getElementById('cctv-rot');
  if (b) b.setAttribute('aria-label', rkCctv.rot ? '세로 화면으로 복원 — 누르면 원래 세로 화면으로 돌아옵니다' : '가로 꽉찬 화면 — 누르면 폰을 돌려 영상을 화면에 꽉 채웁니다');
}
function rkCctvRotate(on) {
  var p = document.getElementById('cctv-player');
  if (!p) return false;
  var want = (on === true) ? true : (on === false ? false : !rkCctv.rot);
  if (!want) {
    p.classList.remove('rk-rot');
    rkCctv.rot = 0;
    try { rkCctvRotLabel(); } catch (e0) {}
    try { if (window.screen && screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e1) {}
    try { rkCctvFull(false); } catch (e2) {}
    try { setToast('세로 화면으로 돌아왔습니다.'); } catch (e3) {}
    return false;
  }
  rkCctv.rot = 1;
  try { rkCctvFull(true); } catch (e4) {}
  p.classList.add('rk-rot');            /* 먼저 90도 꽉 찬 화면으로 깐다 */
  try { rkCctvRotLabel(); } catch (e5) {}
  try {
    var so = window.screen && screen.orientation;
    if (so && so.lock) {
      var pr = so.lock('landscape');
      if (pr && pr.then) pr.then(function () { if (rkCctv.rot) p.classList.remove('rk-rot'); }).catch(function () {});
      else p.classList.remove('rk-rot');   /* 기기 회전이 바로 되면 CSS 회전은 뺀다 */
    }
  } catch (e6) {}
  try { setToast('가로 꽉찬 화면 — 같은 [복원] 버튼이나 오른쪽 위 X를 누르면 세로로 돌아옵니다.'); } catch (e7) {}
  return false;
}
function rkCctvTap(ev) {
  var t = ev && ev.target;
  if (t && (t.tagName === 'BUTTON' || (t.closest && t.closest('button')))) return;
  /* v579 — 확대해 둔 영상은 탭으로 전체화면을 끄지 않는다(더블탭이 1배 복원을 맡는다) */
  try { if (window.rkCctvZoomState && window.rkCctvZoomState() > 1.02) return; } catch (eZ0) {}
  /* v558 — 방금 좌우로 밀어 CCTV를 넘겼으면 전체화면으로 열지 않는다 */
  if (rkCctv._swipeAt && (Date.now() - rkCctv._swipeAt) < 420) return;
  if (rkCctv._panAt && (Date.now() - rkCctv._panAt) < 420) return;
  if (rkCctv._tapAt && (Date.now() - rkCctv._tapAt) < 300) return;   /* v579 — 더블탭의 둘째 탭으로 꺼졌다 켜지지 않게 */
  rkCctv._tapAt = Date.now();
  /* v812 — 전체화면에서 영상 톡 = 컨트롤 아이콘 바(회전·녹화·캡처·눈·✕) 선명 노출 토글. 닫기는 [‹ 뒤로가기]·[✕] */
  if (rkCctv.fs) { try { if (typeof window.rkCctvVivid812 === 'function') { window.rkCctvVivid812(); return; } } catch (eV0) {} }
  rkCctvFull(!rkCctv.fs);
}
function rkCctvSeq() {
  var sel = rkCctv.sel, i;
  var fav = rkCctv.fav || [];
  if (sel) {
    for (i = 0; i < fav.length; i++) {
      if (fav[i] && fav[i].name === sel.name) return { list: fav, i: i, kind: 'fav' };
    }
  }
  var items = rkCctv.items || [];
  if (sel) {
    for (i = 0; i < items.length; i++) {
      if (items[i] && items[i].name === sel.name) return { list: items, i: i, kind: 'list' };
    }
  }
  if (!items.length && fav.length) return { list: fav, i: -1, kind: 'fav' };
  return { list: items, i: -1, kind: 'list' };
}
function rkCctvStep(dir) {
  dir = (dir < 0) ? -1 : 1;
  var s = rkCctvSeq();
  var n = s.list.length;
  if (!n) { try { setToast('아직 목록이 없습니다 — 지역을 찾거나 [현위치]를 눌러 주세요.'); } catch (e0) {} return false; }
  var i = (s.i < 0) ? (dir > 0 ? 0 : n - 1) : (s.i + dir + n) % n;
  try {
    if (s.kind === 'fav') rkCctvFavPlay(i);
    else rkCctvPlay(i);
  } catch (e1) { return false; }
  try {
    var it = s.list[i] || {};
    setToast((i + 1) + '/' + n + ' · ' + (it.name || 'CCTV') + (s.kind === 'fav' ? ' (관심 CCTV)' : ''));
  } catch (e2) {}
  return false;
}
function rkCctvSeq2() {
  var sel = rkCctv.sel2, i;
  var fav = rkCctv.fav || [], items = rkCctv.items || [];
  if (sel) {
    for (i = 0; i < fav.length; i++) { if (fav[i] && fav[i].name === sel.name) return { list: fav, i: i, kind: 'fav' }; }
    for (i = 0; i < items.length; i++) { if (items[i] && items[i].name === sel.name) return { list: items, i: i, kind: 'list' }; }
  }
  if (!items.length && fav.length) return { list: fav, i: -1, kind: 'fav' };
  return { list: items, i: -1, kind: 'list' };
}
function rkCctvStep2(dir) {
  dir = (dir < 0) ? -1 : 1;
  var s = rkCctvSeq2(), n = s.list.length;
  if (!n) { try { setToast('아직 목록이 없습니다 — 지역을 찾거나 [현위치]를 눌러 주세요.'); } catch (e0) {} return false; }
  var i = (s.i < 0) ? (dir > 0 ? 0 : n - 1) : (s.i + dir + n) % n;
  var it = s.list[i];
  if (!it) return false;
  try { rkCctvPlay2(it); } catch (e1) { return false; }
  try {
    setToast('2번 창 ' + (i + 1) + '/' + n + ' · ' + (it.name || 'CCTV') + (s.kind === 'fav' ? ' (관심 CCTV)' : ''));
  } catch (e2) {}
  return false;
}
var RK_CCTV_STEP = { 0: rkCctvStep, 1: rkCctvStep2 };
function rkCctvNavClick(ev) {
  if (ev) { try { ev.preventDefault(); } catch (e0) {} try { ev.stopPropagation(); } catch (e1) {} }
  var el = (ev && ev.currentTarget) ? ev.currentTarget : null;
  var slot = el ? (parseInt(el.getAttribute('data-slot') || '0', 10) || 0) : 0;
  var dir = el ? ((parseInt(el.getAttribute('data-dir') || '1', 10) < 0) ? -1 : 1) : 1;
  var fn = RK_CCTV_STEP[slot] || rkCctvStep;
  try { fn(dir); } catch (e2) {}
  return false;
}
function rkCctvBindStage(st) {
  if (!st || st.__rkSwipe) return false;
  var slot = parseInt(st.getAttribute('data-cctv-slot') || '0', 10);
  if (isNaN(slot)) slot = 0;
  st.__rkSwipe = 1;
  var x0 = 0, y0 = 0, t0 = 0, on = false;
  st.addEventListener('pointerdown', function (e) {
    if (e.target && e.target.closest && e.target.closest('button')) { on = false; return; }
    on = true; x0 = e.clientX; y0 = e.clientY; t0 = Date.now();
  }, { passive: true });
  st.addEventListener('pointerup', function (e) {
    if (!on) return;
    on = false;
    /* v579 — 전체화면에서 확대·드래그를 하던 손가락은 좌우 스와이프로 보지 않는다 */
    if (rkCctv._panAt && (Date.now() - rkCctv._panAt) < 500) return;
    var dx = e.clientX - x0, dy = e.clientY - y0, dt = Date.now() - t0;
    if (dt > 900 || Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
    rkCctv._swipeAt = Date.now();
    var fn = RK_CCTV_STEP[slot] || rkCctvStep;
    try { fn(dx < 0 ? 1 : -1); } catch (e2) {}      /* 왼쪽으로 밀면 다음, 오른쪽으로 밀면 이전 */
  }, { passive: true });
  st.addEventListener('pointercancel', function () { on = false; }, { passive: true });
  return true;
}
function rkCctvSwipeBind() {
  var list = document.querySelectorAll('.cctv-stage[data-cctv-slot]');
  var n = 0;
  for (var i = 0; i < list.length; i++) { try { if (rkCctvBindStage(list[i])) n++; } catch (e0) {} }
  return n > 0;
}
try {
  var _duoHost = document.getElementById('cctv-duo');
  if (_duoHost && window.MutationObserver) {
    new MutationObserver(function () { try { rkCctvSwipeBind(); } catch (e) {} })
      .observe(_duoHost, { childList: true, subtree: true });
  }
} catch (eObs) {}
try {
  window.rkCctvStep2 = rkCctvStep2; window.rkCctvNavClick = rkCctvNavClick;
  window.rkCctvBindStage = rkCctvBindStage; window.rkCctvSwipeBind = rkCctvSwipeBind;
} catch (eW583) {}
try { document.addEventListener('DOMContentLoaded', function () { try { rkCctvSwipeBind(); } catch (e0) {} }); } catch (e1) {}
var RK_CMAP_TRAFFIC_WMS = 'https://gis.utic.go.kr/geoserver/UTIS/wms';
var RK_CMAP_TILES = {
  normal: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  sat: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
  satroad: 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
  satref: 'https://{s}.basemaps.cartocdn.com/rastertiles/light_only_labels/{z}/{x}/{y}.png',
  terrain: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png'
};
var rkCmap = {
  map: null, base: null, ref: null, ref2: null, traffic: null, pins: null, here: null, ring: null,
  layer: 'normal', loading: 0, wait: [], fold: false, timer: 0, ptKey: '', fitKey: '', ringKm: 15, failAt: 0, srcIdx: 0
};
var RK_LEAF_SRC = ['assets/vendor/leaflet/leaflet.js?v=820', 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js', 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js'];
var RK_LEAF_CSS = 'assets/vendor/leaflet/leaflet.css?v=820';
var RK_CMAP_PIN_CAM = '<svg class="rk-ico" width="15" height="15" aria-hidden="true" focusable="false" style="display:block"><use href="#i-cctv"/></svg>';
var RK_CMAP_PIN_CAM_BIG = '<svg class="rk-ico" width="18" height="18" aria-hidden="true" focusable="false" style="display:block"><use href="#i-cctv"/></svg>';
function rkCmapLeaf(cb) {
  if (window.L && window.L.map) { cb(true); return; }
  if (rkCmap.loading === 2 && (Date.now() - (rkCmap.failAt || 0)) < 3000) {
    /* v820 (#164325) — 방금 실패한 뒤 3초 안이면 바로 false, 3초 지나면 다시 시도 */
    try { cb(false); } catch (eW0) {}
    return;
  }
  rkCmap.wait.push(cb);
  if (rkCmap.loading === 1) return;
  rkCmap.loading = 1;
  if (!document.getElementById('rk-leaflet-css')) {
    var css = document.createElement('link');
    css.id = 'rk-leaflet-css'; css.rel = 'stylesheet';
    css.href = RK_LEAF_CSS;
    document.head.appendChild(css);
  }
  var fin = function (ok) {
    var okk = !!(ok && window.L && window.L.map);
    rkCmap.loading = okk ? 3 : 2;
    if (!okk) rkCmap.failAt = Date.now();
    var w = rkCmap.wait; rkCmap.wait = [];
    for (var i = 0; i < w.length; i++) { try { w[i](okk); } catch (e1) {} }
  };
  /* v820 (#164325) — 실서버에서 unpkg 가 막혀 «지도를 불러오지 못했습니다» 가 떴다.
     로컬 동봉 Leaflet(assets/vendor/leaflet)을 먼저 쓰고, 실패하면 CDN 두 곳을 차례로 시도 */
  var tryLoad = function (i) {
    if (i >= RK_LEAF_SRC.length) { fin(false); return; }
    rkCmap.srcIdx = i;
    var js = document.createElement('script');
    js.src = RK_LEAF_SRC[i];
    js.async = true;
    js.onload = function () {
      if (window.L && window.L.map) fin(true);
      else { try { js.parentNode && js.parentNode.removeChild(js); } catch (eR0) {} tryLoad(i + 1); }
    };
    js.onerror = function () { try { js.parentNode && js.parentNode.removeChild(js); } catch (eR1) {} tryLoad(i + 1); };
    document.head.appendChild(js);
  };
  tryLoad(0);
  setTimeout(function () { if (rkCmap.loading === 1) fin(!!(window.L && window.L.map)); }, 8000);
}
function rkCmapMsg(txt) {
  var m = document.getElementById('cctv-mapmsg');
  if (!m) return;
  if (!txt) { m.hidden = true; return; }
  m.textContent = txt;
  m.hidden = false;
}
function rkCmapOpen() {
  var box = document.getElementById('cctv-mapbox');
  if (!box || box.hidden) return;
  if (rkCmap.fold) return;
  rkCmapLeaf(function (ok) {
    if (!ok) { rkCmapMsg('지도를 불러오지 못했습니다 — 아래 목록에서 CCTV를 고르세요.'); return; }
    var host = document.getElementById('cctv-map');
    if (!host) return;
    if (!rkCmap.map) {
      var p = rkCctvHere();
      var la = (p.lat != null && isFinite(p.lat)) ? p.lat : 37.5;
      var ln = (p.lng != null && isFinite(p.lng)) ? p.lng : 127.0;
      rkCmap.map = L.map(host, {
        zoomControl: false, attributionControl: false,
        minZoom: 6, maxZoom: 19, zoomSnap: 0.5, zoomDelta: 1,
        dragging: true, touchZoom: true, scrollWheelZoom: true, doubleClickZoom: false,
        boxZoom: false, keyboard: false, tap: false, inertia: true
      }).setView([la, ln], 13);
      rkCmap.map.on('zoomend', function () { try { rkCmapTrafficLevel(); } catch (e0) {} try { rkCmapMoved(); } catch (eM0) {} });
      rkCmap.map.on('moveend', function () { try { rkCmapMoved(); } catch (eM1) {} });
      rkCmapSetLayer(rkCmap.layer, true);
    }
    rkCmapMsg('');
    try { rkCmap.map.invalidateSize(); } catch (e1) {}
    try { rkCmapMorePaint(); } catch (eM2) {}
    if (rkCmap.layer === 'traffic') rkCmapTrafficTick();   /* 창을 닫았다 열어도 3분 갱신을 다시 건다 */
    rkCmapFit(true);
    /* v579 — 처음 맞춘 자리를 기억해 두어, 그 뒤 지도를 움직이면 [더 보기]가 바로 빨개지게 */
    try {
      var c0 = rkCmap.map.getCenter();
      if (rkCmapMore.cx == null) { rkCmapMore.cx = c0.lat; rkCmapMore.cy = c0.lng; rkCmapMore.z = rkCmap.map.getZoom(); }
    } catch (eM3) {}
    rkCmapPaint();
  });
}
function rkCmapTabPaint() {
  var tabs = document.querySelectorAll('#cctv-mapbox .cctv-maptab');
  for (var i = 0; i < tabs.length; i++) {
    var on = tabs[i].getAttribute('data-layer') === rkCmap.layer;
    tabs[i].classList.toggle('on', on);
    tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
  }
  var lg = document.getElementById('cctv-maplegend');
  if (lg) lg.hidden = (rkCmap.layer !== 'traffic');
  var note = document.getElementById('cctv-mapnote');
  if (note) {
    note.textContent = (rkCmap.layer === 'traffic')
      ? '실시간 소통 © 도시교통정보센터(UTIC) · 지도 © OpenStreetMap'
      : (rkCmap.layer === 'sat' ? '위성사진 © Esri · 지명 © OpenStreetMap/CARTO'
        : (rkCmap.layer === 'terrain' ? '지형도 © OpenTopoMap (CC-BY-SA)' : '지도 © OpenStreetMap'));
  }
}
function rkCmapTrafficLevel() {
  var m = rkCmap.map, t = rkCmap.traffic;
  if (!m || !t) return;
  var z = m.getZoom();
  var lv = z <= 10 ? 8 : (z <= 11 ? 9 : (z <= 12 ? 10 : (z <= 13 ? 11 : (z <= 14 ? 12 : 13))));
  var name = 'UTIS:vi_2022_p_lv' + lv + '_d';
  if (t.options.layers === name) return;
  try { t.setParams({ layers: name }); } catch (e0) {}
}
function rkCmapSetLayer(kind, force) {
  if (kind !== 'normal' && kind !== 'sat' && kind !== 'terrain' && kind !== 'traffic') kind = 'normal';
  rkCmap.layer = kind;
  rkCmapTabPaint();
  var m = rkCmap.map;
  if (!m) { rkCmapOpen(); return false; }
  if (rkCmap.base) { try { m.removeLayer(rkCmap.base); } catch (e1) {} rkCmap.base = null; }
  if (rkCmap.ref) { try { m.removeLayer(rkCmap.ref); } catch (e2) {} rkCmap.ref = null; }
  if (rkCmap.ref2) { try { m.removeLayer(rkCmap.ref2); } catch (e3) {} rkCmap.ref2 = null; }
  if (rkCmap.traffic) { try { m.removeLayer(rkCmap.traffic); } catch (e3) {} rkCmap.traffic = null; }
  var opts = { maxZoom: 19, crossOrigin: false };
  if (kind === 'sat') {
    rkCmap.base = L.tileLayer(RK_CMAP_TILES.sat, { maxZoom: 19 }).addTo(m);
    /* 위성 위에 실제 도로·도로명(에스리 교통 표지) → 지명(밝은 라벨) 순으로 얹어 위치를 잡기 쉽게 */
    rkCmap.ref = L.tileLayer(RK_CMAP_TILES.satroad, { maxZoom: 19, opacity: 0.72 }).addTo(m);
    rkCmap.ref2 = L.tileLayer(RK_CMAP_TILES.satref, { maxZoom: 19, subdomains: 'abcd', opacity: 1 }).addTo(m);
  } else if (kind === 'terrain') {
    rkCmap.base = L.tileLayer(RK_CMAP_TILES.terrain, { maxZoom: 17, subdomains: 'abc' }).addTo(m);
  } else if (kind === 'traffic') {
    rkCmap.base = L.tileLayer(RK_CMAP_TILES.normal, { maxZoom: 19, subdomains: 'abc' }).addTo(m);
    var z = m.getZoom();
    var lv = z <= 10 ? 8 : (z <= 11 ? 9 : (z <= 12 ? 10 : (z <= 13 ? 11 : (z <= 14 ? 12 : 13))));
    rkCmap.traffic = L.tileLayer.wms(RK_CMAP_TRAFFIC_WMS, {
      layers: 'UTIS:vi_2022_p_lv' + lv + '_d',
      format: 'image/png', transparent: true, version: '1.1.1',
      opacity: 0.9, maxZoom: 19, tileSize: 256,
      rk: Date.now()
    }).addTo(m);
    rkCmapTrafficTick();
  } else {
    rkCmap.base = L.tileLayer(RK_CMAP_TILES.normal, { maxZoom: 19, subdomains: 'abc' }).addTo(m);
  }
  if (kind !== 'traffic') rkCmapTrafficStop();
  return false;
}
function rkCmapTrafficTick() {
  rkCmapTrafficStop();
  rkCmap.timer = setInterval(function () {
    if (!rkCmap.traffic || rkCmap.layer !== 'traffic') { rkCmapTrafficStop(); return; }
    if (rkCmap.fold) return;
    try { rkCmap.traffic.setParams({ rk: Date.now() }); } catch (e0) {}
  }, 180000);
}
function rkCmapTrafficStop() {
  if (rkCmap.timer) { try { clearInterval(rkCmap.timer); } catch (e0) {} rkCmap.timer = 0; }
}
/* v812 — 카메라 핀 도로 구분: 고속도로(hi) vs 국도(natl) vs 기타(etc) — 지도 위 필터 탭 [전체·고속도로·국도] */
function rkCctvRoadKind812(name) {
  var s = String(name || '');
  if (/\[\s*국도|국도\s*제?\s*\d|일반\s*국도|국가지원\s*지방도|지방도|\[\s*지방도/.test(s)) return 'natl';
  if (/서해안선|영동선|경부선|중부선|호남선|남해선|동해선|서울\s*외곽|제\s*2\s*외곽|제\s*2\s*경인|제\s*3\s*경인|평택\s*제천|평택\s*시흥|평택\s*파주|당진\s*영덕|제\s*2\s*영동|광주\s*대구|대전\s*통영|중부\s*내륙|중앙선|서울\s*양양|춘천\s*양양|부산\s*울산|순천\s*완주|익산\s*포항|새만금\s*포항|무안\s*광주|봉담\s*수원|용인\s*서울|인천\s*공항|김포\s*파주|고속도로|고속화/.test(s)) return 'hi';
  if (/\b(IC|JC|TG)\b|나들목|분기점|톨게이트|요금소/.test(s)) return 'hi';
  return 'etc';
}
try { window.rkCctvRoadKind812 = rkCctvRoadKind812; } catch (eRoadK) {}
/* ══ v815f — 4+1 하단 지도 이중 겸용: CCTV 핀 + 출발→경유→도착 경로 노선 선 ══════
   · 경로 없음: 기존처럼 내 주변 15km CCTV 핀만
   · 경로 있음: 경로 노선 선 + 노선 주변(약 1.8km) CCTV 핀만 자동 표시(화면 어지러움 방지)
   · [노선만] 토글(data-routeonly="1"): 핀을 숨기고 노선 선만 */
function rkCmapRouteInfo() {
  try {
    var T = window.__talk;
    var R = T && T.state && T.state.route;
    if (!R || !R.coords || R.coords.length < 2) return null;
    return R;
  } catch (e0) { return null; }
}
function rkCmapRouteOnly() {
  try { var m = document.getElementById('cctv-map'); return !!(m && m.getAttribute('data-routeonly') === '1'); } catch (e0) { return false; }
}
function rkCmapKm(la1, ln1, la2, ln2) {
  var rad = Math.PI / 180, dLa = (la2 - la1) * rad, dLn = (ln2 - ln1) * rad;
  var a = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(la1 * rad) * Math.cos(la2 * rad) * Math.sin(dLn / 2) * Math.sin(dLn / 2);
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a)));
}
function rkCmapRouteDistKm(lat, lng, coords) {
  var best = 1e9, step = Math.max(1, Math.floor(coords.length / 260));
  for (var i = 0; i < coords.length; i += step) {
    var c = coords[i];
    var d = rkCmapKm(lat, lng, Number(c[1]), Number(c[0]));
    if (d < best) best = d;
  }
  return best;
}
function rkCmapRoutePaint() {
  var m = rkCmap.map; if (!m || !window.L) return;
  if (rkCmap.routeLayer) { try { m.removeLayer(rkCmap.routeLayer); } catch (e0) {} rkCmap.routeLayer = null; }
  var R = rkCmapRouteInfo();
  if (!R) { try { window.__rkCmapRouteLayer = { on: false }; } catch (e1) {} return; }
  try {
    rkCmap.routeLayer = L.layerGroup().addTo(m);
    var ll = R.coords.map(function (c) { return [Number(c[1]), Number(c[0])]; });
    L.polyline(ll, { color: '#ffffff', weight: 8, opacity: .92, interactive: false, lineCap: 'round', lineJoin: 'round' }).addTo(rkCmap.routeLayer);
    L.polyline(ll, { color: '#2563eb', weight: 4.5, opacity: .95, interactive: false, lineCap: 'round', lineJoin: 'round' }).addTo(rkCmap.routeLayer);
    if (R.o && isFinite(Number(R.o.lat))) L.circleMarker([Number(R.o.lat), Number(R.o.lng)], { radius: 7, color: '#ffffff', weight: 2.5, fillColor: '#2563eb', fillOpacity: 1, interactive: false }).addTo(rkCmap.routeLayer);
    if (R.via && isFinite(Number(R.via.lat))) L.circleMarker([Number(R.via.lat), Number(R.via.lng)], { radius: 7, color: '#ffffff', weight: 2.5, fillColor: '#7c3aed', fillOpacity: 1, interactive: false }).addTo(rkCmap.routeLayer);
    if (R.d && isFinite(Number(R.d.lat))) L.circleMarker([Number(R.d.lat), Number(R.d.lng)], { radius: 7, color: '#ffffff', weight: 2.5, fillColor: '#e11d48', fillOpacity: 1, interactive: false }).addTo(rkCmap.routeLayer);
    try { window.__rkCmapRouteLayer = { on: true, pts: ll.length, km: R.km, key: R.key || '', only: rkCmapRouteOnly() }; } catch (e2) {}
  } catch (e3) {}
}
function rkCmapPaint() {
  var m = rkCmap.map;
  if (!m) return;
  if (!rkCmap.pins) rkCmap.pins = L.layerGroup().addTo(m);
  rkCmap.pins.clearLayers();
  var items = rkCctv.items || [], pts = [], i;
  var Rinfo = rkCmapRouteInfo(), rOnly = rkCmapRouteOnly();
  var nearRoute = 0;
  for (i = 0; i < items.length; i++) {
    var it = items[i] || {};
    var la = Number(it.lat), ln = Number(it.lng);
    if (!isFinite(la) || !isFinite(ln)) continue;
    /* v815f — 경로가 있으면 노선 주변(1.8km) 핀만 · [노선만]이면 핀 숨김 */
    if (Rinfo) {
      if (rOnly) continue;
      if (rkCmapRouteDistKm(la, ln, Rinfo.coords) > 1.8) continue;
      nearRoute++;
    }
    var on = !!(rkCctv.sel && rkCctv.sel.name === it.name);
    var size = on ? 34 : 28, anc = on ? 17 : 14;
    var mk = L.marker([la, ln], {
      keyboard: false, title: String(it.name || 'CCTV'),
      zIndexOffset: on ? 1200 : 0,
      icon: L.divIcon({
        className: 'cctv-pinwrap',
        html: '<i class="cctv-pin' + (on ? ' now' : '') + '" data-road="' + rkCctvRoadKind812(it.name) + '">' + (on ? RK_CMAP_PIN_CAM_BIG : RK_CMAP_PIN_CAM)
          + '<em class="pin-rk"><img src="assets/rekki-mascot/rekki_hair_official.webp?v=618" alt="" width="28" height="28" decoding="async"></em></i>',
        iconSize: [size, size], iconAnchor: [anc, anc]
      })
    });
    mk.on('click', (function (idx) { return function () { rkCmapPinTap(idx); return false; }; })(i));
    mk.addTo(rkCmap.pins);
    /* 손가락 탭: 지도 끌기(touchstart preventDefault) 뒤에도 확실히 눌리도록 핀 요소에 직접 건다 */
    (function (idx) {
      var el = mk.getElement();
      if (!el || el.__rkTap) return;
      el.__rkTap = 1;
      var sx = 0, sy = 0;
      el.addEventListener('touchstart', function (e) {
        var t = e.touches && e.touches[0];
        if (t) { sx = t.clientX; sy = t.clientY; }
      }, { passive: true });
      el.addEventListener('touchend', function (e) {
        var t = e.changedTouches && e.changedTouches[0];
        if (!t) return;
        if (Math.abs(t.clientX - sx) > 12 || Math.abs(t.clientY - sy) > 12) return;   /* 끌기·핀치면 무시 */
        try { e.preventDefault(); } catch (eP) {}
        rkCmapPinTap(idx);
      }, { passive: false });
    })(i);
    pts.push([la, ln]);
  }
  var h = rkCctvHere();
  if (h.lat != null && isFinite(h.lat)) {
    if (rkCmap.here) { try { m.removeLayer(rkCmap.here); } catch (eH0) {} }
    /* v579 — 기존 파란 점 대신 작은 레키(32px) + 파란 레이더 파동 링 두 겹으로 내 위치를 보여 준다 */
    rkCmap.here = L.marker([h.lat, h.lng], {
      keyboard: false, interactive: false, zIndexOffset: 900,
      icon: L.divIcon({
        className: 'cctv-herewrap',
        html: '<span class="cctv-hererk"><i></i><i></i><img src="assets/rekki-mascot/rekki_hair_official.webp?v=600" width="256" height="256" alt="" decoding="async"></span>',
        iconSize: [32, 32], iconAnchor: [16, 16]
      })
    }).addTo(m);
  }
  /* ══ v620 (사장님 지시) — 내 위치 기준 탐색 반경 원 + 그 위 반경 이름표
     · 가운데(내 위치)에서 번지는 옅은 채움 + 바깥 테두리 두 겹(동심원)으로 ‘탐색 범위’를 보여 준다
     · 반경은 실제 목록을 불러온 값(rkCmap.ringKm, 기본 15km)을 그대로 쓴다 */
  try {
    if (rkCmap.ring) { try { m.removeLayer(rkCmap.ring); } catch (eR0) {} rkCmap.ring = null; }
    if (h.lat != null && isFinite(h.lat) && !rkCmap.fold && !Rinfo) {
      var kmR = Number(rkCmap.ringKm) || 15;
      rkCmap.ring = L.layerGroup().addTo(m);
      L.circle([h.lat, h.lng], {
        radius: kmR * 1000, color: '#0284c7', weight: 2, opacity: .8,
        dashArray: '7 7', fillColor: '#38bdf8', fillOpacity: .055, interactive: false
      }).addTo(rkCmap.ring);
      L.circle([h.lat, h.lng], {
        radius: kmR * 500, color: '#38bdf8', weight: 1.2, opacity: .45,
        dashArray: '3 8', fillColor: '#38bdf8', fillOpacity: .03, interactive: false
      }).addTo(rkCmap.ring);
      L.marker([h.lat + (kmR / 111.32), h.lng], {
        keyboard: false, interactive: false, zIndexOffset: -100,
        icon: L.divIcon({ className: 'cctv-ringlab', html: '<span>탐색 반경 ' + kmR + 'km</span>', iconSize: [1, 1], iconAnchor: [0, 0] })
      }).addTo(rkCmap.ring);
    }
  } catch (eRing) {}
  try {
    var nCam = 0;
    for (var ci = 0; ci < items.length; ci++) {
      if (isFinite(Number(items[ci].lat)) && isFinite(Number(items[ci].lng))) nCam++;
    }
    var eCam = document.getElementById('cctv-cam-n'); if (eCam) eCam.textContent = String(nCam);
    var eKm = document.getElementById('cctv-ring-km'); if (eKm) eKm.textContent = String(Number(rkCmap.ringKm) || 15);
    var eKm2 = document.getElementById('cctv-key-ring'); if (eKm2) eKm2.textContent = String(Number(rkCmap.ringKm) || 15);
  } catch (eCnt) {}
  try { rkCmapRoutePaint(); } catch (eRp) {}
  try { if (Rinfo) window.__rkCmapPinMode = { route: true, only: rOnly, shown: rOnly ? 0 : nearRoute, total: items.length }; else window.__rkCmapPinMode = { route: false, shown: items.length, total: items.length }; } catch (ePm) {}
  rkCmapFit(false);
}
function rkCmapPinTap(i) {
  try {
    rkCctvPlay(i);
    var sh = document.getElementById('cctv-sheet'), pl = document.getElementById('cctv-player');
    if (sh && pl && !pl.hidden) {
      var card = sh.querySelector('.rg-card');
      if (card) card.scrollTo({ top: Math.max(0, pl.offsetTop - 10), behavior: 'smooth' });
    }
  } catch (eC) {}
  return false;
}
function rkCmapFit(force) {
  var m = rkCmap.map;
  if (!m) return;
  /* v815f — 경로가 있으면 노선 전체가 보이도록 맞춘다(경로 바뀔 때만) */
  var Rinfo = rkCmapRouteInfo();
  if (Rinfo) {
    var rKay = 'rt|' + String(Rinfo.key || '') + '|' + Rinfo.coords.length;
    if (!force && rKay === rkCmap.fitKey) return;
    rkCmap.fitKey = rKay;
    if (rkCmap.noFit) { rkCmap.noFit = 0; return; }
    try {
      var rl = Rinfo.coords.map(function (c) { return [Number(c[1]), Number(c[0])]; });
      if (rl.length > 1) m.fitBounds(rl, { padding: [30, 30], maxZoom: 14 });
      else if (rl.length === 1) m.setView(rl[0], 14);
    } catch (eRt0) {}
    try { m.invalidateSize(); } catch (eRt1) {}
    return;
  }
  var items = rkCctv.items || [], pts = [], i;
  for (i = 0; i < items.length; i++) {
    var la = Number(items[i].lat), ln = Number(items[i].lng);
    if (isFinite(la) && isFinite(ln)) pts.push([la, ln]);
  }
  var h = rkCctvHere();
  var key = (h.lat != null ? h.lat.toFixed(3) + ',' + h.lng.toFixed(3) : '') + '|' + pts.length;
  if (!force && key === rkCmap.fitKey) return;
  rkCmap.fitKey = key;
  /* v579 — [이 지역 CCTV 더 보기]로 불러온 직후에는 보던 화면을 그대로 둔다 */
  if (rkCmap.noFit) { rkCmap.noFit = 0; return; }
  try {
    /* v620 — 반경 원까지 같이 담아 ‘내 위치 → 반경 → 카메라’가 한 화면에 들어오게 맞춘다 */
    if (h.lat != null && isFinite(h.lat)) {
      var kmF = Number(rkCmap.ringKm) || 15;
      var dLa = kmF / 111.32, cosF = Math.cos(h.lat * Math.PI / 180);
      if (!isFinite(cosF) || Math.abs(cosF) < 0.05) cosF = 0.05;
      var dLn = kmF / (111.32 * cosF);
      pts.push([h.lat, h.lng]);
      pts.push([h.lat - dLa, h.lng]); pts.push([h.lat + dLa, h.lng]);
      pts.push([h.lat, h.lng - dLn]); pts.push([h.lat, h.lng + dLn]);
    }
    if (pts.length > 1) m.fitBounds(pts, { padding: [16, 16], maxZoom: 13.5 });
    else if (pts.length === 1) m.setView(pts[0], 14);
  } catch (e0) {}
  try { m.invalidateSize(); } catch (e1) {}
}
function rkCmapSel(item) {
  if (!rkCmap.map) { rkCmapPaint(); return; }
  rkCmapPaint();
  if (!item) return;
  var la = Number(item.lat), ln = Number(item.lng);
  if (!isFinite(la) || !isFinite(ln)) return;
  try {
    if (!rkCmap.map.getBounds().pad(-0.18).contains([la, ln])) rkCmap.map.panTo([la, ln], { animate: true, duration: 0.35 });
  } catch (e0) {}
}
function rkCmapZoom(d) {
  if (!rkCmap.map) { rkCmapOpen(); return false; }
  try { if (d > 0) rkCmap.map.zoomIn(); else rkCmap.map.zoomOut(); } catch (e0) {}
  return false;
}
function rkCmapHere() {
  var h = rkCctvHere();
  if (!rkCmap.map) { rkCmapOpen(); return false; }
  if (h.lat == null || !isFinite(h.lat)) { try { setToast('현재 위치를 아직 확인하지 못했습니다 — 검색창 옆 [현위치]를 먼저 눌러 주세요.'); } catch (e1) {} return false; }
  try {
    var z = rkCmap.map.getZoom();
    rkCmap.map.setView([h.lat, h.lng], z < 14 ? 14 : z, { animate: true });
  } catch (e0) {}
  return false;
}
function rkCmapFold() {
  var box = document.getElementById('cctv-mapbox'), mapEl = document.getElementById('cctv-map');
  var tx = document.getElementById('cctv-mapfold-tx'), btn = document.getElementById('cctv-mapfold');
  rkCmap.fold = !rkCmap.fold;
  if (box) box.classList.toggle('fold', rkCmap.fold);
  if (mapEl) mapEl.hidden = rkCmap.fold;
  if (tx) tx.textContent = rkCmap.fold ? '지도 펼치기' : '지도 접기';
  if (btn) btn.setAttribute('aria-expanded', rkCmap.fold ? 'false' : 'true');
  if (!rkCmap.fold) { try { rkCmapOpen(); } catch (e0) {} }
  return false;
}
function rkCmapStop() {
  rkCmapTrafficStop();
}
try {
  window.addEventListener('resize', function () {
    if (rkCmap.map && !rkCmap.fold) { try { rkCmap.map.invalidateSize(); } catch (eR) {} }
  });
} catch (eR2) {}
try {
  window.rkCmapSetLayer = rkCmapSetLayer; window.rkCmapZoom = rkCmapZoom; window.__rkCmap = rkCmap;
  window.rkCmapHere = rkCmapHere; window.rkCmapFold = rkCmapFold;
} catch (eW) {}
try {
  document.addEventListener('fullscreenchange', function () {
    if (!document.fullscreenElement) {
      var p = document.getElementById('cctv-player');
      if (p && p.classList.contains('rk-fs')) {
        p.classList.remove('rk-fs');
        rkCctv.fs = false;
        var z = document.getElementById('cctv-zoomin'), x = document.getElementById('cctv-fsx');
        if (z) z.hidden = false;
        if (x) x.hidden = true;
      }
    }
  });
} catch (eFC) {}
function rkCctvStamp() {
  var d = new Date();
  function p(n) { return (n < 10 ? '0' : '') + n; }
  return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
}
function rkCctvSave(blob, name) {
  try {
    var a = document.createElement('a');
    var u = URL.createObjectURL(blob);
    a.href = u;
    a.download = name;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      try { URL.revokeObjectURL(u); } catch (e0) {}
      try { a.parentNode.removeChild(a); } catch (e1) {}
    }, 6000);
    return true;
  } catch (e) { return false; }
}
function rkCctvPlaySafe(v) {
  /* play() 는 '새 load 로 끊겼다'는 약속 거절을 던진다 — 화면에 오류로 뜨지 않게 삼킨다 */
  if (!v) return;
  try { var p = v.play(); if (p && p['catch']) p['catch'](function () {}); } catch (e) {}
}
function rkCctvCanvas() {
  var v = (typeof rkCctvVid === 'function') ? rkCctvVid() : document.getElementById('cctv-video');
  if (!v || !v.videoWidth) return null;
  var w = v.videoWidth, h = v.videoHeight;
  if (w > 1600) { h = Math.round(h * (1600 / w)); w = 1600; }
  if (!rkCctv.cv) {
    var cv = document.createElement('canvas');
    rkCctv.cv = { el: cv, ctx: null };
  }
  var c = rkCctv.cv;
  if (c.el.width !== w || c.el.height !== h) { c.el.width = w; c.el.height = h; c.ctx = null; }
  if (!c.ctx) { try { c.ctx = c.el.getContext('2d'); } catch (e) { return null; } }
  if (!c.ctx) return null;
  try { c.ctx.drawImage(v, 0, 0, w, h); } catch (e2) { return null; }
  return c;
}
function rkCctvMime() {
  if (!window.MediaRecorder) return '';
  var list = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
  for (var i = 0; i < list.length; i++) {
    try { if (MediaRecorder.isTypeSupported(list[i])) return list[i]; } catch (e) {}
  }
  return '';
}
function rkCctvRecToggle() { if (rkCctv.rec) rkCctvRecStop(); else rkCctvRecStart(); return false; }
function rkCctvRecStart() {
  var v = (typeof rkCctvVid === 'function') ? rkCctvVid() : document.getElementById('cctv-video');
  var it = (typeof rkCctvFocusItem === 'function') ? rkCctvFocusItem() : rkCctv.sel;
  if (!v || !it) { try { setToast('먼저 아래 목록에서 CCTV를 눌러 영상을 재생해 주세요.'); } catch (e0) {} return; }
  if (!window.MediaRecorder) { try { setToast('이 폰에서는 영상 녹화를 지원하지 않습니다 — 이미지 저장을 이용해 주세요.'); } catch (e1) {} return; }
  /* v581 — 24시간 연속 녹화 중에는 수동 녹화를 겹치지 않게 한다(한 캔버스에 두 녹화가 붙는 것을 방지) */
  if (typeof rkLong !== 'undefined' && rkLong.on) { try { setToast('24시간 연속 녹화 중입니다 — [연속 녹화 중지]를 먼저 누른 뒤 [녹화 시작]을 눌러 주세요.'); } catch (eLg2) {} return; }
  var c = rkCctvCanvas();
  if (!c) { try { setToast('영상이 아직 나오지 않았습니다 — 재생된 뒤에 녹화를 눌러 주세요.'); } catch (e2) {} return; }
  var stream = null;
  try { stream = c.el.captureStream(15); } catch (e3) { stream = null; }
  if (!stream || !stream.getVideoTracks().length) { try { setToast('이 폰에서는 영상 녹화를 지원하지 않습니다 — 이미지 저장을 이용해 주세요.'); } catch (e4) {} return; }
  var mime = rkCctvMime();
  var rec = null;
  try { rec = mime ? new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2500000 }) : new MediaRecorder(stream); }
  catch (e5) { try { rec = new MediaRecorder(stream); } catch (e6) { rec = null; } }
  if (!rec) { try { setToast('녹화를 시작하지 못했습니다 — 잠시 뒤 다시 눌러 주세요.'); } catch (e7) {} return; }
  rkCctv.recChunks = [];
  rkCctv.kind = 'manual';   /* v581 — 지난 녹화 보관함에 '수동 녹화'로 남긴다 */
  rec.ondataavailable = function (ev) { if (ev.data && ev.data.size) rkCctv.recChunks.push(ev.data); };
  rec.onstop = function () { rkCctvRecFinish(); };
  try { rec.start(1000); } catch (e8) { try { setToast('녹화를 시작하지 못했습니다.'); } catch (e9) {} return; }
  rkCctv.rec = rec;
  rkCctv.recAt = Date.now();
  rkCctv.cvTimer = setInterval(function () { rkCctvCanvas(); }, 70);
  var b = document.getElementById('cctv-rec');
  if (b) { b.classList.add('on'); b.innerHTML = '<svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-stop"/></svg> 녹화 중지'; }
  var bar = document.getElementById('cctv-recinfo');
  if (bar) { bar.hidden = false; }
  if (rkCctv.recTimer) { try { clearInterval(rkCctv.recTimer); } catch (e10) {} }
  rkCctv.recTimer = setInterval(function () {
    var t = Math.floor((Date.now() - rkCctv.recAt) / 1000);
    var m = Math.floor(t / 60), s = t % 60;
    var el = document.getElementById('cctv-rectime');
    if (el) el.textContent = (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }, 500);
  try { setToast('녹화를 시작했습니다 — 멈추면 폰의 Download 폴더에 저장됩니다.'); } catch (e11) {}
}
function rkCctvRecStop() {
  if (!rkCctv.rec) return;
  try { rkCctv.rec.stop(); } catch (e) { rkCctvRecFinish(); }
}
function rkCctvRecFinish() {
  if (rkCctv.cvTimer) { try { clearInterval(rkCctv.cvTimer); } catch (e0) {} rkCctv.cvTimer = 0; }
  if (rkCctv.recTimer) { try { clearInterval(rkCctv.recTimer); } catch (e1) {} rkCctv.recTimer = 0; }
  rkCctv.rec = null;
  var b = document.getElementById('cctv-rec');
  if (b) {
    b.classList.remove('on');
    b.innerHTML = '<svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-dot-on"/></svg> 녹화 시작';
  }
  var bar = document.getElementById('cctv-recinfo');
  if (bar) bar.hidden = true;
  var chunks = rkCctv.recChunks || [];
  rkCctv.recChunks = [];
  var recSec = Math.max(1, Math.round((Date.now() - (rkCctv.recAt || Date.now())) / 1000));
  var recAt = rkCctv.recAt || Date.now();
  if (!chunks.length) { try { setToast('녹화된 내용이 없습니다 — 영상이 나온 뒤 다시 시도해 주세요.'); } catch (e2) {} return; }
  var type = (chunks[0] && chunks[0].type) || 'video/webm';
  var ext = /mp4/i.test(type) ? 'mp4' : 'webm';
  var name = 'rekka-cctv-' + rkCctvStamp() + '.' + ext;
  var blob = null;
  try { blob = new Blob(chunks, { type: type }); } catch (e3) { blob = null; }
  if (!blob) { try { setToast('녹화 파일을 만들지 못했습니다.'); } catch (e4) {} return; }
  var ok = rkCctvSave(blob, name);
  /* v581 — 같은 영상을 [지난 녹화 영상 검색하기] 보관함에도 자동으로 남긴다 */
  try {
    var itR = (typeof rkCctvFocusItem === 'function') ? rkCctvFocusItem() : rkCctv.sel;
    var slotR = (typeof rkCctvFocusSlot === 'function') ? (rkCctvFocusSlot() + 1) : 1;
    rkArchSave(blob, {
      at: recAt, dur: recSec,
      name: (itR && itR.name) ? itR.name : '24시간 도로 CCTV',
      slot: slotR, kind: (rkCctv.kind === 'sched') ? 'sched' : 'manual'
    });
  } catch (eAr) {}
  rkCctv.kind = '';
  try {
    setToast(ok ? ('녹화 영상 저장 — ' + name + ' · Download 폴더와 [지난 녹화 보관함]에 저장했습니다.')
      : '저장 창이 막혔습니다 — 폰 설정에서 다운로드를 허용해 주세요. (지난 녹화 보관함에는 저장됨)');
  } catch (e5) {}
}
function rkCctvShot() {
  var v = (typeof rkCctvVid === 'function') ? rkCctvVid() : document.getElementById('cctv-video');
  var it = (typeof rkCctvFocusItem === 'function') ? rkCctvFocusItem() : rkCctv.sel;
  if (!v || !it || !v.videoWidth) { try { setToast('먼저 CCTV를 눌러 영상을 재생해 주세요.'); } catch (e0) {} return false; }
  var c = rkCctvCanvas();
  if (!c) { try { setToast('화면을 저장하지 못했습니다 — 잠시 뒤 다시 눌러 주세요.'); } catch (e1) {} return false; }
  var name = 'rekka-cctv-' + rkCctvStamp() + '.png';
  var done = false;
  function save(blob) {
    if (done || !blob) return;
    done = true;
    var ok = rkCctvSave(blob, name);
    try { setToast(ok ? ('이미지 저장 — ' + name + ' · 폰의 Download 폴더에서 확인하세요.') : '저장 창이 막혔습니다 — 다운로드를 허용해 주세요.'); } catch (e2) {}
  }
  try {
    if (c.el.toBlob) c.el.toBlob(save, 'image/png');
    else {
      var d = c.el.toDataURL('image/png');
      var bin = atob(String(d).split(',')[1] || '');
      var arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      save(new Blob([arr], { type: 'image/png' }));
    }
  } catch (e3) {
    try { setToast('이미지를 저장하지 못했습니다 — 잠시 뒤 다시 눌러 주세요.'); } catch (e4) {}
  }
  return false;
}
function rkMapLayerOf(text) {
  var s = String(text == null ? '' : text);
  if (/(교통\s*정보|교통\s*소통|소통\s*정보|실시간\s*소통)/.test(s)) return 'traffic';
  if (/(위성\s*지도|위성\s*사진|위성지도|인공위성|위성)/.test(s)) return 'sat';
  if (/(지형\s*지도|지형도|지형)/.test(s)) return 'terrain';
  return '';
}
function rkCmapLayerLater(kind) {
  if (!kind) return;
  try { rkCmap.layer = kind; } catch (e0) {}
  var n = 0;
  var t = setInterval(function () {
    n++;
    if (rkCmap.map) {
      try { rkCmapSetLayer(kind); } catch (e1) {}
      clearInterval(t);
      return;
    }
    if (n > 24) clearInterval(t);
  }, 250);
  try { rkCmapTabPaint(); } catch (e2) {}
}
function rkCctvCmdOf(text) {
  var raw = String(text == null ? '' : text).trim();
  if (!raw || raw.length > 60) return '';
  var hasCctv = /cctv|씨씨티비|씨씨\s*tv|도로\s*(카메라|영상)|교통\s*(카메라|영상)/i.test(raw);
  var layer = rkMapLayerOf(raw);
  /* v579 — CCTV 라는 말이 없어도 "수원역 교통정보 지도 켜줘"·"강릉 위성지도"처럼
     지도(교통정보·위성·지형)를 달라고 하면 CCTV 지도를 그 레이어로 열어 준다 */
  var hasMap = !!layer && (/(지도|켜|보여|열어|띄워|틀어)/.test(raw) || raw.length <= 24);
  if (!hasCctv && !hasMap) return '';
  if (/(사용법|사용방법|쓰는법|설명서|어떻게\s*(써|사용|보)|무엇|뭐야|뭔가요)/.test(raw)) return '';
  var hasOpen = /(열어|켜|보여|띄워|보자|열자|가자|찾아|검색|확인해|틀어)/.test(raw);
  var hasNear = /(부근|근처|주변|인근|근방|일대)/.test(raw);
  /* v579 — "강릉 위성지도 CCTV"처럼 지도 종류(교통정보·위성·지형)만 말해도 바로 연다 */
  if (!hasOpen && !hasNear && !layer) return '';
  /* v558 — 붙여 쓴 꼬리말까지 검색창과 같은 규칙으로 다듬어 핵심 지명만 쓴다
     ("매송부근영상" → 매송 · "수원역부근cctv" → 수원역 · "팔탄IC주변" → 팔탄IC) */
  var q = rkCctvPlaceClean(raw);
  var tail = layer ? ('|layer:' + layer) : '';
  if (!q || q.length > 24) return 'cctv:open' + tail;
  return 'cctv:place:' + q + tail;
}
var RK_CCTV_FAV_KEY = 'rk_cctv_fav_v556';
function rkCctvFavLoad() {
  var arr = [];
  try {
    var j = JSON.parse(localStorage.getItem(RK_CCTV_FAV_KEY) || '[]');
    if (j && j.length) {
      for (var i = 0; i < j.length; i++) {
        var it = j[i];
        if (it && it.name && it.lat != null && it.lng != null) arr.push(it);
      }
    }
  } catch (e) {}
  rkCctv.fav = arr;
  return arr;
}
function rkCctvFavSave() {
  try { localStorage.setItem(RK_CCTV_FAV_KEY, JSON.stringify(rkCctv.fav || [])); } catch (e) {}
}
function rkCctvFavShort(name) {
  var n = String(name || 'CCTV').replace(/^\s*\[([^\]]+)\]\s*/, '$1 ').replace(/\s+/g, ' ').trim();
  return n.length > 10 ? n.slice(0, 10) : n;
}
function rkCctvFavIndex(name) {
  var fav = rkCctv.fav || [];
  for (var i = 0; i < fav.length; i++) {
    if (fav[i].name === name) return i;
  }
  return -1;
}
function rkCctvFavRender() {
  var box = document.getElementById('cctv-chips');
  var cnt = document.getElementById('cctv-favcnt');
  var add = document.getElementById('cctv-favadd');
  var fav = rkCctv.fav || rkCctvFavLoad();
  if (cnt) cnt.textContent = String(fav.length);
  var here = rkCctv.sel ? rkCctvFavIndex(rkCctv.sel.name) : -1;
  if (add) {
    add.classList.toggle('on', here >= 0);
    /* v860w — 같은 글씨로 innerHTML 을 매번 다시 쓰면 관심 CCTV 버튼이 깜빡인다 → 글씨가 다를 때만 갱신 */
    var favWant = (here >= 0 ? '− 관심 CCTV 해제' : '+ 관심 CCTV 추가');
    var favTxEl = add.querySelector ? add.querySelector('.rk860w-fav-tx') : null;
    if (favTxEl) { if (favTxEl.textContent !== favWant) favTxEl.textContent = favWant; }
    else if ((add.textContent || '').trim() !== favWant) add.textContent = favWant;
  }
  if (!box) return;
  var out = [], i;
  for (i = 0; i < fav.length; i++) {
    var on = (rkCctv.sel && rkCctv.sel.name === fav[i].name) ? ' on' : '';
    out.push('<button type="button" class="cctv-chip' + on + '" data-i="' + i + '" onclick="rkCctvFavTap(' + i + ')" aria-label="' + (i + 1) + '번 ' + rkCctvEsc(fav[i].name) + ' — 누르면 바로 전환, 길게 누르면 삭제">' +
      '<b>' + (i + 1) + '</b> ' + rkCctvEsc(rkCctvFavShort(fav[i].name)) + '</button>');
  }
  box.innerHTML = out.join(fav.length ? '' : '<span class="cctv-chip-none">저장한 관심 CCTV가 없습니다 — 아래 목록에서 CCTV를 고른 뒤 [+ 관심 CCTV 추가]를 누르세요. 원하는 만큼 저장할 수 있습니다.</span>');
  try {
    var bs = box.querySelectorAll('.cctv-chip');
    for (i = 0; i < bs.length; i++) rkCctvChipBind(bs[i], i);
  } catch (e) {}
}
function rkCctvChipBind(btn, idx) {
  var timer = 0;
  function down() {
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () {
      timer = 0;
      rkCctv._favLong = 1;
      rkCctvFavDel(idx);
      setTimeout(function () { rkCctv._favLong = 0; }, 800);
    }, 600);
  }
  function up() { if (timer) { clearTimeout(timer); timer = 0; } }
  try {
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('pointerleave', up);
    btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  } catch (e) {}
}
function rkCctvFavTap(i) {
  if (rkCctv._favLong) { rkCctv._favLong = 0; return false; }
  rkCctvFavPlay(i);
  return false;
}
function rkCctvFavToggle() {
  var it = rkCctv.sel;
  if (!it) { try { setToast('먼저 아래 목록에서 CCTV를 눌러 영상을 재생해 주세요.'); } catch (e0) {} return false; }
  if (!rkCctv.fav) rkCctvFavLoad();
  var at = rkCctvFavIndex(it.name);
  if (at >= 0) { rkCctvFavDel(at); return false; }
  rkCctv.fav.push({
    name: it.name, lat: it.lat, lng: it.lng, url: it.url, kind: it.kind || 'hls',
    short: rkCctvFavShort(it.name), at: Date.now()
  });
  rkCctvFavSave();
  rkCctvFavRender();
  try { setToast('관심 CCTV ' + rkCctv.fav.length + '번에 저장했습니다 — ' + rkCctvFavShort(it.name) + '. 번호만 누르면 바로 전환됩니다.'); } catch (e2) {}
  try { speak('관심 CCTV ' + rkCctv.fav.length + '번에 ' + rkCctvFavShort(it.name) + '를 저장했습니다.'); } catch (e3) {}
  return false;
}
function rkCctvFavDel(i) {
  var fav = rkCctv.fav || rkCctvFavLoad();
  var f = fav[i];
  if (!f) return false;
  fav.splice(i, 1);
  rkCctvFavSave();
  rkCctvFavRender();
  try { setToast('관심 CCTV에서 ' + rkCctvFavShort(f.name) + '를 지웠습니다.'); } catch (e0) {}
  return false;
}
function rkCctvFavPlay(i) {
  var fav = rkCctv.fav || rkCctvFavLoad();
  var f = fav[i];
  if (!f) return false;
  var p = document.getElementById('cctv-player');
  if (p) p.hidden = false;
  rkCctv.point = { lat: Number(f.lat), lng: Number(f.lng), label: (i + 1) + '. ' + rkCctvFavShort(f.name) + ' 부근' };
  rkCctvPaint();
  var q = document.getElementById('cctv-q');
  if (q) q.value = '';
  var item = {
    name: f.name, lat: Number(f.lat), lng: Number(f.lng), distKm: 0,
    kind: f.kind || 'hls', url: f.url,
    stream: RK_CCTV_API + '/api/cctv/stream?url=' + encodeURIComponent(f.url)
  };
  rkCctv.items = [item];
  rkCctvRender();
  rkCctvStartSource(item, false);
  rkCctvFavRender();
  rkCctvListNote((i + 1) + '. ' + rkCctvFavShort(f.name) + ' — 바로 전환 · 주변 목록 새로 받는 중…');
  setTimeout(function () { rkCctvLoad({ keep: true, silent: true }); }, 1200);
  try { setToast((i + 1) + '. ' + rkCctvFavShort(f.name) + '로 전환했습니다.'); } catch (e0) {}
  return false;
}
var rkCctvMv = { on: 0, queue: [], busy: 0, max: 1, timer: 0, tiles: [], io: null };
function rkCctvMvCols() {
  var w = window.innerWidth || 400;
  if (w >= 1900) return 6;
  if (w >= 1400) return 5;
  if (w >= 1000) return 4;
  if (w >= 700) return 3;
  return 2;
}
function rkCctvMvOpen() {
  var fav = rkCctv.fav || rkCctvFavLoad();
  if (!fav.length) {
    try { setToast('먼저 [+ 관심 CCTV 추가]로 관제할 CCTV를 저장해 주세요. 원하는 만큼 담을 수 있습니다.'); } catch (e0) {}
    return false;
  }
  var box = document.getElementById('cctv-mv');
  var grid = document.getElementById('cctv-mv-grid');
  if (!box || !grid) return false;
  rkCctvMvClose(true);
  var cols = rkCctvMvCols();
  grid.style.gridTemplateColumns = 'repeat(' + cols + ', minmax(0, 1fr))';
  var out = [], i;
  for (i = 0; i < fav.length; i++) {
    out.push('<div class="mv-cell" data-k="' + i + '" onclick="rkCctvMvTap(' + i + ')" role="button" tabindex="0" aria-label="' + (i + 1) + '번 ' + rkCctvEsc(fav[i].name) + ' — 누르면 크게 봅니다">' +
      '<video class="mv-video" playsinline muted preload="none"></video>' +
      '<button type="button" class="mv-del" data-del="' + i + '" onclick="return rkCctvMvDel(event,' + i + ')" aria-label="' + rkCctvEsc(rkCctvFavShort(fav[i].name)) + ' 관심 CCTV에서 빼기"><svg class="rk-ico" width="12" height="12" aria-hidden="true" focusable="false"><use href="#i-x"/></svg></button>' +
      '<span class="mv-tag"><b>' + (i + 1) + '</b> ' + rkCctvEsc(rkCctvFavShort(fav[i].name)) + '</span>' +
      '<span class="mv-state" data-st>연결 대기…</span></div>');
  }
  grid.innerHTML = out.join('');
  var cnt = document.getElementById('cctv-mv-cnt');
  if (cnt) cnt.textContent = fav.length + '곳 동시 관제 · 화면에 보이는 칸부터 연결';
  box.hidden = false;
  rkCctvMv.on = 1;
  try { if (window.__rkIdleReset) window.__rkIdleReset(); } catch (eIdle3) {}
  rkCctvMv.tiles = [];
  var cells = grid.querySelectorAll('.mv-cell');
  for (i = 0; i < cells.length; i++) {
    rkCctvMv.tiles.push({ el: cells[i], v: cells[i].querySelector('video'), st: cells[i].querySelector('[data-st]'), h: null, i: i, lastT: 0, lastMove: 0, tries: 0, ok: 0, queued: 0, done: 0 });
  }
  rkCctvMv.queue = [];
  rkCctvMv.busy = 0;
  rkCctvMv.max = (rkCctvMvCols() >= 3) ? 3 : 1;
  /* 화면에 보이는 칸부터 — 나머지는 스크롤해서 보이면 연결한다 */
  var vh = window.innerHeight || 800;
  for (i = 0; i < rkCctvMv.tiles.length; i++) {
    var r = rkCctvMv.tiles[i].el.getBoundingClientRect();
    if (r.top < vh + 160) { rkCctvMv.tiles[i].queued = 1; rkCctvMv.queue.push(i); }
  }
  rkCctvMvPump();
  try {
    if (window.IntersectionObserver) {
      rkCctvMv.io = new IntersectionObserver(function (list) {
        for (var k = 0; k < list.length; k++) {
          if (!list[k].isIntersecting) continue;
          var idx = Number(list[k].target.getAttribute('data-k'));
          var t = rkCctvMv.tiles[idx];
          if (t && !t.queued && !t.done) { t.queued = 1; rkCctvMv.queue.push(idx); rkCctvMvPump(); }
        }
      }, { root: box, rootMargin: '220px' });
      for (i = 0; i < cells.length; i++) rkCctvMv.io.observe(cells[i]);
    }
  } catch (eIo) {}
  if (rkCctvMv.timer) { try { clearInterval(rkCctvMv.timer); } catch (e1) {} }
  rkCctvMv.timer = setInterval(rkCctvMvWatch, 8000);
  return false;
}
function rkCctvMvFull() {
  var box = document.getElementById('cctv-mv');
  if (!box) return false;
  try {
    if (document.fullscreenElement) { document.exitFullscreen(); }
    else if (box.requestFullscreen) { box.requestFullscreen().catch(function () {}); }
  } catch (e) {}
  return false;
}
function rkCctvMvClose(quiet) {
  rkCctvMv.on = 0;
  if (rkCctvMv.timer) { try { clearInterval(rkCctvMv.timer); } catch (e0) {} rkCctvMv.timer = 0; }
  try { if (rkCctvMv.io) { rkCctvMv.io.disconnect(); rkCctvMv.io = null; } } catch (eIo2) {}
  var t = rkCctvMv.tiles || [];
  for (var i = 0; i < t.length; i++) {
    try { if (t[i].h) t[i].h.destroy(); } catch (e1) {}
    try { t[i].v.pause(); t[i].v.removeAttribute('src'); t[i].v.load(); } catch (e2) {}
  }
  rkCctvMv.tiles = [];
  rkCctvMv.queue = [];
  rkCctvMv.busy = 0;
  if (!quiet) {
    var box = document.getElementById('cctv-mv');
    if (box) box.hidden = true;
    var grid = document.getElementById('cctv-mv-grid');
    if (grid) grid.innerHTML = '';
    try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e3) {}
  }
  return false;
}
function rkCctvMvPump() {
  if (!rkCctvMv.on) return;
  while (rkCctvMv.busy < rkCctvMv.max && rkCctvMv.queue.length) {
    var k = rkCctvMv.queue.shift();
    rkCctvMv.busy++;
    (function (idx) {
      setTimeout(function () {
        try { rkCctvMvConnect(idx); } catch (e) {}
        rkCctvMv.busy = Math.max(0, rkCctvMv.busy - 1);
        rkCctvMvPump();
      }, 300);
    })(k);
  }
}
function rkCctvMvConnect(idx) {
  var t = rkCctvMv.tiles[idx];
  if (!t || !rkCctvMv.on) return;
  var fav = rkCctv.fav || [];
  var f = fav[t.i];
  if (!f) return;
  var url = RK_CCTV_API + '/api/cctv/stream?url=' + encodeURIComponent(f.url);
  var v = t.v;
  t.ok = 0;
  t.done = 1;
  if (t.st) { t.st.textContent = '연결 중…'; t.st.hidden = false; }
  try { if (t.h) { t.h.destroy(); t.h = null; } } catch (e0) {}
  if (f.kind !== 'hls') {
    try {
      v.loop = true; v.src = url + '&t=' + Date.now();
      rkCctvPlaySafe(v);
      t.ok = 1; if (t.st) t.st.hidden = true;
    } catch (e1) {}
    return;
  }
  if (v.canPlayType && v.canPlayType('application/vnd.apple.mpegurl')) {
    try { v.src = url; rkCctvPlaySafe(v); t.ok = 1; if (t.st) t.st.hidden = true; } catch (e2) {}
    return;
  }
  rkCctvHls(function () {
    if (!rkCctvMv.on || !rkCctvMv.tiles[idx]) return;
    var t2 = rkCctvMv.tiles[idx];
    if (!window.Hls || !Hls.isSupported()) {
      try { t2.v.src = url; rkCctvPlaySafe(t2.v); t2.ok = 1; if (t2.st) t2.st.hidden = true; } catch (e3) {}
      return;
    }
    var h = new Hls({
      enableWorker: true, lowLatencyMode: false,
      maxBufferLength: 24, backBufferLength: 20,
      liveSyncDurationCount: 5, liveMaxLatencyDurationCount: 16,
      manifestLoadingTimeOut: 12000, fragLoadingTimeOut: 18000,
      manifestLoadingMaxRetry: 1, fragLoadingMaxRetry: 2
    });
    t2.h = h;
    h.on(Hls.Events.ERROR, function (ev, d) {
      if (d && d.fatal) {
        t2.ok = 0;
        if (t2.st) { t2.st.textContent = '다시 연결 중…'; t2.st.hidden = false; }
        if (t2.tries < 4) {
          t2.tries++;
          setTimeout(function () { if (rkCctvMv.on) { rkCctvMv.queue.push(idx); rkCctvMvPump(); } }, 1600 + t2.tries * 900);
        } else if (t2.st) {
          t2.st.textContent = '연결 실패 — 칸을 누르면 크게 봅니다';
        }
      }
    });
    h.on(Hls.Events.MANIFEST_PARSED, function () { t2.ok = 1; if (t2.st) t2.st.textContent = '영상 준비 중…'; try { rkCctvPlaySafe(t2.v); } catch (e4) {} });
    h.on(Hls.Events.LEVEL_LOADED, function () { if (t2.st && t2.v.readyState >= 2) t2.st.hidden = true; });
    t2.v.addEventListener('playing', function () { t2.ok = 1; if (t2.st) t2.st.hidden = true; });
    try { h.attachMedia(t2.v); h.loadSource(url); } catch (e5) { if (t2.st) t2.st.textContent = '연결 실패'; }
    try { rkCctvPlaySafe(t2.v); } catch (e6) {}
  });
}
function rkCctvMvWatch() {
  if (!rkCctvMv.on) return;
  var now = Date.now();
  var box = document.getElementById('cctv-mv');
  var vh = window.innerHeight || 800;
  for (var i = 0; i < rkCctvMv.tiles.length; i++) {
    var t = rkCctvMv.tiles[i];
    if (!t || !t.v) continue;
    if (!t.done) continue;
    if (t.v.readyState >= 3 && t.v.videoWidth > 0 && t.st && !t.st.hidden) t.st.hidden = true;
    if (t.v.currentTime > t.lastT + 0.05) { t.lastT = t.v.currentTime; t.lastMove = now; t.ok = 1; t.tries = 0; if (t.st) t.st.hidden = true; continue; }
    if (!t.lastMove) { t.lastMove = now; continue; }
    var r = t.el.getBoundingClientRect();
    var visible = (r.bottom > -120 && r.top < vh + 120);
    if (visible && now - t.lastMove > 30000 && rkCctvMv.queue.length < 4) {
      t.lastMove = now;
      if (t.st) { t.st.textContent = '다시 연결 중…'; t.st.hidden = false; }
      rkCctvMv.queue.push(i);
      rkCctvMvPump();
    }
  }
}
function rkCctvMvTap(k) {
  var fav = rkCctv.fav || [];
  if (!fav[k]) return false;
  rkCctvMvClose(false);
  var p = document.getElementById('cctv-player');
  if (p) p.hidden = false;
  rkCctvFavPlay(k);
  try { setTimeout(function () { rkCctvFull(true); }, 1500); } catch (e) {}
  return false;
}
try { rkCctvFavLoad(); } catch (eFav0) {}
function rkCctvCopy() {
  var h = rkCctvHere();
  var txt = (h.label ? h.label : '현위치') + (h.lat == null ? '' : (' (' + h.lat.toFixed(6) + ', ' + h.lng.toFixed(6) + ')'));
  try {
    copyText(txt, function (ok) {
      setToast(ok ? '주소를 복사했어요. 국토부·도시 CCTV 지도 검색에 붙여 넣으세요.' : '복사가 안 되면 화면을 길게 눌러 복사해 주세요.');
    });
  } catch (e) {}
  return true;
}
try {
  window.rkCctvOpen = rkCctvOpen; window.rkCctvClose = rkCctvClose; window.rkCctvCopy = rkCctvCopy;
  window.rkCctvPaint = rkCctvPaint; window.rkCctvPlay = rkCctvPlay; window.rkCctvLoad = rkCctvLoad;
  window.rkCctvSearch = rkCctvSearch; window.rkCctvHereAgain = rkCctvHereAgain; window.rkCctvGeo = rkCctvGeo;
  window.rkCctvRecToggle = rkCctvRecToggle; window.rkCctvShot = rkCctvShot; window.rkCctvFull = rkCctvFull;
  window.rkCctvTap = rkCctvTap; window.rkCctvCmdOf = rkCctvCmdOf;
  window.rkCctvFavTap = rkCctvFavTap; window.rkCctvFavToggle = rkCctvFavToggle; window.rkCctvFavDel = rkCctvFavDel;
  window.rkCctvFavPlay = rkCctvFavPlay; window.rkCctvFavRender = rkCctvFavRender; window.rkCctvFavLoad = rkCctvFavLoad;
  window.rkCctvMvOpen = rkCctvMvOpen; window.rkCctvMvClose = rkCctvMvClose; window.rkCctvMvTap = rkCctvMvTap;
} catch (eC) {}