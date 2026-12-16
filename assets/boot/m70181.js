/* m70181 — index.html L70181 에서 분리 (v621) */
var PX_API = 'https://rekka-ai-proxy.mokis6440.workers.dev';
var PX_SMS = '01049491079';
var PX_ME_KEY = 'rk_px_me_v1';
var PX_REL = ['부모님', '가족', '지인', '거래처'];
var rkPx = { mode: 'proxy', rel: '부모님', code: '', at: 0, url: '', hit: null, poll: 0, busy: false, inited: false, gps: null, voiceRec: null, voiceSaid: '', voiceT: 0 };
var rkLocs = { code: '', busy: false, done: false };
var RK_CAM_PURPOSE = {
  accident: {hint: '<b> 사고현장·차량 촬영</b> · ① <b>사고차 전체</b>가 렉카에 가리지 않게 대각선·측면 1장 ② <b>투입 렉카 대수</b>(최고 5대)가 다 보이게 ③ <b>챔버·에어·샤프트</b> 하체작업은 따로 근접 1장 ④ 야간엔 불 켜고 흔들림 없이'},
  object: {hint: '<b> 건물·간판·꽃·사물 촬영</b> · ① 건물은 <b>간판까지 한 화면</b>에 다 들어오게 ② 간판·메뉴판 글자는 <b>가까이서 정면</b>으로 ③ 꽃·사물은 배경을 정리하고 <b>한 개만</b> 크게 ④ 흔들리지 않게 두 손으로'},
  doc: {hint: ''},
  trans: {hint: ''}
};
function rkCamApplyPurpose() {
  var hf = pxE('cam-hint-field');
  var rg = pxE('cam-reg-guide');
  var ft = pxE('cam-frame-tx');
  var p = (rkCam && rkCam.purpose) || '';
  if (hf) {
    if (!hf._def) hf._def = hf.innerHTML;
    hf.innerHTML = (p && RK_CAM_PURPOSE[p] && RK_CAM_PURPOSE[p].hint) ? RK_CAM_PURPOSE[p].hint : hf._def;
  }
  if (rg) {
    if (!rg._def) rg._def = rg.innerHTML;
    if (p === 'trans') rg.innerHTML = '<b> 번역할 간판 · 메뉴판 · 부품 · 문서를 비춰 주세요</b><br>찍으면 바로 한국어·다국어로 번역해 드립니다';
    else if (p === 'doc') rg.innerHTML = '<b> 문서·등록증·명함을 사각 프레임 안에 맞춰 주세요</b><br>1초만 멈추면 초록 테두리와 함께 자동 촬영됩니다';
    else rg.innerHTML = rg._def;
  }
  if (ft) ft.textContent = (p === 'trans') ? '간판·메뉴판·부품·문서를 프레임 안에 맞춰 주세요'
    : (p === 'doc') ? '문서·등록증을 사각 프레임 안에 맞춰 주세요' : '등록증을 프레임 안에 맞춰 주세요';
  /* v514 — 용도·안내 문구가 바뀌면 초록 인식 표시는 내린다 */
  try {
    var fr = pxE('cam-reg-frame');
    if (fr) fr.classList.remove('ready');
    if (typeof rkCamDoc === 'object' && rkCamDoc) rkCamDoc.ready = false;
  } catch (eR) {}
}
function rkCamOpenPurpose(k) {
  var p = (k === 'object' || k === 'doc' || k === 'trans') ? k : 'accident';
  try { rkCam.nextPurpose = p; } catch (e) {}
  return rkCamOpen('photo');
}
function rkCamSetPurpose(k) {
  var p = (k === 'accident' || k === 'object' || k === 'doc' || k === 'trans') ? k : '';
  rkCam.purpose = p;
  rkCam.nextPurpose = '';
  try { window._rkCamAutoTranslate = (p === 'trans'); } catch (eF) {}
  try { rkCamApplyPurpose(); } catch (e1) {}
  try { rkCamPaint(); } catch (e2) {}
  try {
    setToast(p === 'trans' ? ' 번역 모드 — 간판·메뉴판·부품·문서를 비추고 찍으면 바로 번역해 드려요.'
      : p === 'doc' ? ' 문서·등록증 모드 — 네모 안에 맞추고 찍으면 글자를 읽어 정리해 드려요.'
      : p === 'object' ? ' 간판·사물 모드 — 간판·건물·사물을 찍어 주세요.'
      : p === 'accident' ? ' 사고·차량 모드 — 사고차 전체·렉카 대수·하체작업을 찍어 주세요.'
      : ' 자동 모드 — 무엇이든 찍으면 레키가 알아서 분석·번역해 드려요.');
  } catch (e3) {}
  try { if (window.__rkStat) window.__rkStat('cam_purpose', p || 'auto'); } catch (e4) {}
  return true;
}
function rkLocNowSend() {
  try { closeBfGuide(); } catch (e) {}
  try { closeGuideSheet(); } catch (e2) {}
  try { setToast(' 현재 위치를 확인하고 있어요…'); } catch (e3) {}
  try { say('현재 위치를 확인해 출동 접수로 넘깁니다.'); } catch (e4) {}
  var go = function () {
    var lat = (typeof lastLat !== 'undefined') ? lastLat : '';
    var lng = (typeof lastLng !== 'undefined') ? lastLng : '';
    var acc = (typeof lastAcc !== 'undefined' && lastAcc) ? lastAcc : '';
    var now = new Date(), p2 = function (n) { return (n < 10 ? '0' : '') + n; };
    var L = ['[렉카연대 내 위치 출동 접수]'];
    if (lat && lng) {
      L.push('• 위치: 위도 ' + lat + ' | 경도 ' + lng + (acc ? ' | 정확도 약 ' + acc + 'm' : ''));
      L.push('• 카카오맵: https://map.kakao.com/link/map/내위치,' + lat + ',' + lng);
      L.push('• 네이버지도: https://map.naver.com/?lng=' + lng + '&lat=' + lat + '&title=내위치');
    } else {
      L.push('• 위치: 미확인 (GPS 권한을 허용해 주세요)');
    }
    L.push('• 접수 시각: ' + now.getFullYear() + '-' + p2(now.getMonth() + 1) + '-' + p2(now.getDate()) + ' ' + p2(now.getHours()) + ':' + p2(now.getMinutes()));
    L.push('• 접수: 1599-4984 | 010-4949-1079');
    var body = L.join('\n');
    var opened = pxSmsOpen('01049491079', body);
    try {
      setToast(opened
        ? ' 상황실 문자로 내 위치 출동 접수를 담았어요. 보내기만 누르면 접수됩니다.'
        : '문자 앱을 열지 못했어요. 1599-4984로 전화 주세요.');
    } catch (e6) {}
    try { if (window.__rkStat) window.__rkStat('loc_now_sms', lat ? 'gps' : 'nogps'); } catch (e7) {}
  };
  try { findMyLocation(function () { go(); }); } catch (e8) { go(); }
}
function pxE(id) { return document.getElementById(id); }
function pxV(id) { var e = pxE(id); return e ? String(e.value == null ? '' : e.value).trim() : ''; }
function pxSetQ(id, v) { var e = pxE(id); if (e) e.value = (v == null ? '' : String(v)); }
function pxSet(id, v) { pxSetQ(id, v); pxMsg(); }
function pxState(id, msg, err) {
  var e = pxE(id);
  if (!e) return;
  e.textContent = msg || '';
  if (e.className.indexOf('locs-') === 0) e.className = 'locs-state' + (err ? ' err' : '');
  else e.className = 'px-state' + (err ? ' err' : '');
}
function pxAddrOf(j) {
  if (!j) return '';
  if (j.display_name) {
    var p = String(j.display_name).split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    return p.slice(0, 4).join(' ');
  }
  try { return nearbyPlaceName(j) || ''; } catch (e) { return ''; }
}
function pxRel(v) {
  rkPx.rel = (PX_REL.indexOf(v) >= 0) ? v : '부모님';
  var box = pxE('px-rel-chips');
  if (!box) return;
  box.innerHTML = '';
  PX_REL.forEach(function (r) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'px-chip' + (rkPx.rel === r ? ' on' : '');
    b.textContent = r;
    b.setAttribute('aria-pressed', rkPx.rel === r ? 'true' : 'false');
    b.onclick = function () { pxRel(r); pxMsg(); };
    box.appendChild(b);
  });
}
function pxMode(m, quiet) {
  rkPx.mode = (m === 'self') ? 'self' : 'proxy';
  var isSelf = rkPx.mode === 'self';
  var a = pxE('px-mode-proxy'), b = pxE('px-mode-self');
  if (a) { a.classList.toggle('on', !isSelf); a.setAttribute('aria-pressed', !isSelf ? 'true' : 'false'); }
  if (b) { b.classList.toggle('on', isSelf); b.setAttribute('aria-pressed', isSelf ? 'true' : 'false'); }
  var rb = pxE('px-recpt');
  if (rb) rb.hidden = isSelf;
  /* 방식를 바꾸면 앞서 뜬 위치 안내(권한·GPS)는 지운다 */
  if (!quiet) pxState('px-loc-state', '');
  pxState('px-mode-state', isSelf
    ? '① 내 위치(GPS)로 바로 접수합니다. 아래  를 누르면 위치가 채워집니다.'
    : '② 다른 지역 차량을 대신 접수합니다. 고장 위치·차주 정보를 적어 주세요.');
  if (isSelf && !quiet) { try { pxGpsLoc(); } catch (e) {} }
  pxMsg();
}
function pxGpsLoc() {
  if (!navigator.geolocation) { pxState('px-loc-state', '이 폰에서는 GPS 위치를 읽을 수 없어요. 주소를 직접 적어 주세요.', 1); return; }
  pxState('px-loc-state', '내 위치를 확인하고 있어요…');
  navigator.geolocation.getCurrentPosition(function (pos) {
    var lat = pos.coords.latitude, lng = pos.coords.longitude;
    rkPx.gps = { lat: lat, lng: lng };
    pxSet('px-loc', '내 위치 (GPS ' + lat.toFixed(5) + ', ' + lng.toFixed(5) + ')');
    pxState('px-loc-state', ' 내 위치를 채웠어요. 필요하면 주소를 덧붙여 주세요.');
    nearbyReverse(lat, lng, 3800, function (j) {
      var ad = pxAddrOf(j);
      if (ad && rkPx.gps && Math.abs(rkPx.gps.lat - lat) < 1e-9) {
        pxSet('px-loc', ad + ' (GPS ' + lat.toFixed(5) + ', ' + lng.toFixed(5) + ')');
        pxState('px-loc-state', ' ' + ad);
      }
    });
  }, function (err) {
    var n = (err && err.code) || 0;
    pxState('px-loc-state', n === 1
      ? '위치 권한이 꺼져 있어요. 주소창 옆 자물쇠 → 위치 허용 후 다시 눌러 주세요.'
      : '위치를 확인하지 못했어요. 주소를 직접 적어 주세요.', 1);
  }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
}
function pxVoiceStop() {
  try { if (rkPx.voiceT) clearTimeout(rkPx.voiceT); } catch (e) {}
  rkPx.voiceT = 0;
  var rec = rkPx.voiceRec;
  rkPx.voiceRec = null;
  if (rec) { try { rec.onresult = rec.onend = rec.onerror = null; rec.stop(); } catch (e2) {} }
  var btn = pxE('px-loc-mic');
  if (btn) btn.classList.remove('on');
}
function pxVoiceLoc() {
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var btn = pxE('px-loc-mic');
  if (rkPx.voiceRec) { pxVoiceStop(); return; }
  if (!SR) { pxState('px-loc-state', '이 브라우저는 음성 인식을 지원하지 않아요. 주소를 직접 적어 주세요.', 1); return; }
  try { if (listening || recog) stopListening(); } catch (e1) {}
  try { stopSpeaking(); } catch (e2) {}
  var rec = new SR();
  rkPx.voiceRec = rec;
  rkPx.voiceSaid = '';
  rec.lang = 'ko-KR';
  rec.interimResults = true;
  rec.continuous = true;
  rec.maxAlternatives = 1;
  if (btn) btn.classList.add('on');
  pxState('px-loc-state', '듣고 있어요… 고장 위치를 말씀해 주세요. (예: “서해안고속도로 목포방향 32킬로 지점”)');
  function arm() {
    if (rkPx.voiceT) clearTimeout(rkPx.voiceT);
    rkPx.voiceT = setTimeout(function () { try { rec.stop(); } catch (e) {} }, 4000);
  }
  rec.onresult = function (ev) {
    if (rkPx.voiceRec !== rec) return;
    var fin = '', mid = '', i;
    for (i = 0; i < ev.results.length; i++) {
      var r = ev.results[i], tx = (r && r[0] && r[0].transcript) || '';
      if (r && r.isFinal) fin += tx; else mid += tx;
    }
    if (fin) rkPx.voiceSaid += fin + ' ';
    pxState('px-loc-state', ' ' + (rkPx.voiceSaid + mid).replace(/\s+/g, ' ').trim());
    arm();
  };
  rec.onerror = function () { pxVoiceStop(); pxState('px-loc-state', '마이크를 켜지 못했어요. 주소를 직접 적어 주세요.', 1); };
  rec.onend = function () {
    var txt = String(rkPx.voiceSaid || '').replace(/\s+/g, ' ').trim();
    pxVoiceStop();
    if (!txt) { pxState('px-loc-state', '다시  를 누르고 말씀해 주세요.', 1); return; }
    var cur = pxV('px-loc');
    pxSet('px-loc', (cur ? cur + ' · ' : '') + txt);
    pxState('px-loc-state', ' “' + txt + '” 로 채웠어요. 맞는지 확인해 주세요.');
  };
  try { rec.start(); arm(); } catch (e3) { pxVoiceStop(); pxState('px-loc-state', '마이크를 켜지 못했어요.', 1); }
}
function pxBuildMsg() {
  var loc = pxV('px-loc'), drv = pxV('px-driver'), tel = pxV('px-driver-tel'), car = pxV('px-car');
  var meN = pxV('px-me-name'), meT = pxV('px-me-tel');
  var self = rkPx.mode === 'self';
  var L = ['[렉카연대 ' + (self ? '긴급출동 접수' : '타지역 대리 출동 접수') + ']'];
  L.push('• 고장 위치: ' + (loc || '미확인'));
  if (rkPx.hit && rkPx.hit.lat) L.push('  (차주 위치 확인: ' + Number(rkPx.hit.lat).toFixed(5) + ', ' + Number(rkPx.hit.lng).toFixed(5) + ')');
  if (drv) L.push('• 차주/운전자: ' + drv);
  if (tel) L.push('• 차주 전화: ' + tel);
  if (car) L.push('• 차종/차량번호: ' + car);
  if (!self) {
    var who = [];
    if (meN) who.push(meN);
    if (meT) who.push(meT);
    L.push('• 접수자(신청): ' + (who.join(' ') || '미입력') + ' · 관계: ' + rkPx.rel);
    L.push('• 접수 방식: 타지역 대리 출동 (대신 접수)');
  } else L.push('• 접수 방식: 내 위치 바로 출동');
  if (rkPx.code) L.push('• 차주 위치 링크: ' + rkPx.code + ' (' + (rkPx.hit ? '위치 도착' : '대기 중') + ')');
  var now = new Date(), p2 = function (n) { return (n < 10 ? '0' : '') + n; };
  L.push('• 접수 시각: ' + now.getFullYear() + '-' + p2(now.getMonth() + 1) + '-' + p2(now.getDate()) + ' ' + p2(now.getHours()) + ':' + p2(now.getMinutes()));
  L.push('• 접수: 1599-4984 | 010-4949-1079');
  return L.join('\n');
}
function pxMsg() {
  var t = pxBuildMsg();
  var p = pxE('px-prev');
  if (p) p.textContent = t;
  return t;
}
function pxNeed() {
  if (!pxV('px-loc')) return { msg: '고장 위치를 적어 주세요. 모르면 (내 위치)나 차주 위치 링크를 쓰세요.', id: 'px-loc' };
  var d = String(pxV('px-driver-tel')).replace(/[^0-9]/g, '');
  if (!d || d.length < 9) return { msg: '차주 전화번호(필수)를 정확히 적어 주세요. 상황실이 차주에게 바로 연락합니다.', id: 'px-driver-tel' };
  return null;
}
function pxSaveMe() {
  try { localStorage.setItem(PX_ME_KEY, JSON.stringify({ name: pxV('px-me-name'), tel: pxV('px-me-tel'), rel: rkPx.rel })); } catch (e) {}
}
function pxLoadMe() {
  var o = null;
  try { o = JSON.parse(localStorage.getItem(PX_ME_KEY) || 'null'); } catch (e) {}
  if (!o) {
    var n = '', t = '';
    try { n = custGet('name') || ''; t = custGet('tel') || ''; } catch (e2) {}
    o = { name: n, tel: t, rel: '부모님' };
  }
  pxSetQ('px-me-name', o.name || '');
  pxSetQ('px-me-tel', o.tel || '');
  pxRel(o.rel || '부모님');
}
function pxServer(body) {
  try {
    fetch(PX_API + '/api/proxy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: rkPx.mode === 'self' ? 'self' : 'proxy',
        mode: rkPx.mode,
        text: body,
        code: rkPx.code || '',
        where: pxV('px-loc').slice(0, 120),
        car: pxV('px-car').slice(0, 60),
        rel: rkPx.rel,
        at: Date.now()
      })
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.ok) { try { if (window.__rkStat) window.__rkStat('proxy_server', rkPx.mode); } catch (e0) {} }
    }).catch(function () {});
  } catch (e) {}
}
function pxSmsOpen(num, body) {
  var href = 'sms:' + String(num || '').replace(/[^0-9]/g, '') + '?body=' + encodeURIComponent(body || '');
  try {
    var a = document.createElement('a');
    a.href = href;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } catch (e) {}
  try { location.href = href; return true; } catch (e2) {}
  return false;
}
function pxSendSms() {
  var bad = pxNeed();
  if (bad) {
    pxState('px-send-state', bad.msg, 1);
    try { pxE(bad.id).focus(); } catch (e) {}
    return;
  }
  pxSaveMe();
  var body = pxMsg();
  pxServer(body);
  pxState('px-send-state', ' 문자 앱이 열립니다. 보내기만 누르면 상황실 접수됩니다. (서버 접수도 함께 보냈어요)');
  pxSmsOpen(PX_SMS, body);
  try { if (window.__rkStat) window.__rkStat('proxy_sms', rkPx.mode); } catch (e3) {}
}
function pxCall(ev) {
  pxSaveMe();
  var body = pxMsg();
  pxServer(body);
  pxState('px-send-state', ' 1599-4984로 전화를 겁니다. 전화로도 그대로 접수해 주세요.');
  return true;
}
function pxLinkPaint() {
  var row = pxE('px-link-row');
  if (row) row.hidden = !rkPx.code;
  if (!rkPx.code) { pxState('px-link-state', ''); return; }
  var nm = pxV('px-driver') || '차주';
  if (rkPx.hit) {
    var ad = rkPx.hit.addr || (Number(rkPx.hit.lat).toFixed(5) + ', ' + Number(rkPx.hit.lng).toFixed(5));
    pxState('px-link-state', ' ' + nm + ' 위치 도착 — ' + ad + ' (코드 ' + rkPx.code + ')');
  } else {
    pxState('px-link-state', ' 위치 확인 링크를 ' + nm + '에게 보냈어요. (코드 ' + rkPx.code + ') 링크를 누르면 위치가 자동으로 옵니다 — 대기 중…');
  }
}
function pxLinkSms() {
  if (!rkPx.code) return;
  var d = String(pxV('px-driver-tel')).replace(/[^0-9]/g, '');
  var nm = pxV('px-driver');
  var body = '[렉카연대 24시 긴급출동]\n'
    + (nm ? nm + '님, ' : '') + '차량 출동 접수를 위해 위치 확인을 부탁드립니다.\n'
    + '아래 링크를 한 번만 눌러 주세요 — 지금 계신 곳이 상황실로 바로 전달됩니다. (1초)\n'
    + rkPx.url + '\n'
    + '링크가 안 열리면 1599-4984로 전화만 주셔도 바로 출동합니다.';
  pxState('px-link-state', ' ' + (nm || '차주') + '에게 위치 확인 링크 문자를 준비했어요. (보내기만 누르면 됩니다)');
  pxSmsOpen(d, body);
}
function pxLinkCopy() {
  if (!rkPx.url) return;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(rkPx.url).then(function () { try { setToast(' 위치 확인 링크를 복사했어요. 카톡·문자에 붙여 넣으세요.'); } catch (e) {} }, function () { pxLinkCopyOld(); });
      return;
    }
  } catch (e) {}
  pxLinkCopyOld();
}
function pxLinkCopyOld() {
  try {
    var ta = document.createElement('textarea');
    ta.value = rkPx.url;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    setToast(' 위치 확인 링크를 복사했어요.');
  } catch (e) { setToast('링크: ' + rkPx.url); }
}
function pxPollStop() { if (rkPx.poll) { try { clearInterval(rkPx.poll); } catch (e) {} rkPx.poll = 0; } }
function pxPollStart() {
  pxPollStop();
  if (!rkPx.code || rkPx.hit) return;
  rkPx.poll = setInterval(pxLinkCheck, 5000);
}
function pxLinkCheck() {
  if (!rkPx.code) return;
  fetch(PX_API + '/api/loc-req?code=' + encodeURIComponent(rkPx.code), { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (j) {
      if (!j || !j.ok || !j.result) return;
      var res = j.result;
      if (rkPx.hit && rkPx.hit.at === res.at) return;
      rkPx.hit = res;
      var ad = res.addr || (Number(res.lat).toFixed(5) + ', ' + Number(res.lng).toFixed(5));
      pxSet('px-loc', ad + ' (차주 위치 ' + Number(res.lat).toFixed(5) + ', ' + Number(res.lng).toFixed(5) + ')');
      pxLinkPaint();
      pxMsg();
      pxPollStop();
      try { setToast(' 차주 위치가 도착했어요 — ' + ad); } catch (e) {}
      try { say('차주 위치가 도착했습니다.'); } catch (e2) {}
    }).catch(function () {});
}
function pxLink() {
  var d = String(pxV('px-driver-tel')).replace(/[^0-9]/g, '');
  if (!d || d.length < 9) {
    pxState('px-link-state', '차주 전화번호(필수)를 먼저 적어 주세요.', 1);
    try { pxE('px-driver-tel').focus(); } catch (e) {}
    return;
  }
  if (rkPx.busy) return;
  rkPx.busy = true;
  var b = pxE('px-link-btn');
  if (b) b.disabled = true;
  pxState('px-link-state', '위치 확인 링크를 만드는 중…');
  fetch(PX_API + '/api/loc-req', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ note: pxV('px-loc').slice(0, 60) })
  }).then(function (r) { return r.json(); }).then(function (j) {
    if (!j || !j.ok || !j.code) throw new Error('fail');
    rkPx.code = j.code;
    rkPx.at = j.at || Date.now();
    rkPx.url = j.url || ('https://mokis6440-hue.github.io/rekka-24h/?loc=1&req=' + j.code);
    rkPx.hit = null;
    rkPx.busy = false;
    if (b) b.disabled = false;
    pxLinkPaint();
    pxLinkSms();
    pxPollStart();
    pxMsg();
  }).catch(function () {
    rkPx.busy = false;
    if (b) b.disabled = false;
    pxState('px-link-state', '링크를 만들지 못했어요. 잠시 뒤 다시 누르거나 1599-4984로 전화 접수해 주세요.', 1);
  });
}
function openProxySheet(mode) {
  var box = pxE('proxy-sheet');
  if (!box) return false;
  try { if (listening || recog) stopListening(); } catch (e) {}
  try { stopSpeaking(); } catch (e2) {}
  try { closeBfGuide(); } catch (e3) {}
  try { closeGuideSheet(); } catch (e4) {}
  try { rkCloseOtherSheets('proxy'); } catch (e5) {}
  if (!rkPx.inited) { rkPx.inited = true; try { pxLoadMe(); } catch (e6) {} }
  box.hidden = false;
  try { document.body.classList.add('px-open'); } catch (e7) {}
  pxMode(mode === 'self' ? 'self' : 'proxy', true);
  pxLinkPaint();
  pxMsg();
  try { box.querySelector('.rg-card').scrollTop = 0; } catch (e8) {}
  if (rkPx.code && !rkPx.hit) { try { pxPollStart(); } catch (e9) {} }
  try { if (window.__rkStat) window.__rkStat('proxy_open', rkPx.mode); } catch (e10) {}
  return true;
}
function closeProxySheet() {
  var box = pxE('proxy-sheet');
  if (box) box.hidden = true;
  try { document.body.classList.remove('px-open'); } catch (e) {}
  try { pxVoiceStop(); } catch (e2) {}
  try { pxPollStop(); } catch (e3) {}
}
function pxFeedback() {
  try { closeProxySheet(); } catch (e) {}
  try { openFeedback(); } catch (e2) {}
}
function rkPxCmd(text) {
  var s = String(text || '').replace(/\s+/g, ' ').trim();
  if (!s || s.length > 42) return false;
  if (/(대신|대리)(로)?\s*(접수|출동|신청|요청)/.test(s)) return openProxySheet('proxy');
  if (/(타지역|다른\s*지역|타\s*지역)/.test(s) && /(출동|접수|견인|렉카|고장|사고)/.test(s)) return openProxySheet('proxy');
  if (/(부모님|아버지|어머니|아빠|엄마|장인|장모|지인|친구|거래처|가족|형|누나|동생)\s*(차|차량|트럭|화물차)?\s*(가|이|의|차가)?\s*(고장|사고|퍼졌|방전|펑크|견인|출동)/.test(s)) return openProxySheet('proxy');
  if (/^(대신|대리)\s*(접수|출동)?\s*(해|해줘|해주세요|할래|할게|부탁|좀)?$/.test(s)) return openProxySheet('proxy');
  return false;
}
function locsState(msg, err) { pxState('locs-state', msg, err); }
function locsAddrLine(msg) { var e = pxE('locs-addr'); if (e) e.textContent = msg || ''; }
function locsPost(lat, lng, acc, addr, cb) {
  try {
    fetch(PX_API + '/api/loc-res', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: rkLocs.code, lat: lat, lng: lng, acc: acc, addr: addr || '' })
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.ok) { if (cb) cb(); }
      else if (cb) locsState('전송에 실패했어요. 1599-4984로 전화 주세요.', 1);
    }).catch(function () { if (cb) locsState('전송에 실패했어요. 1599-4984로 전화 주세요.', 1); });
  } catch (e) { if (cb) cb(); }
}
function locsSend() {
  if (rkLocs.busy || rkLocs.done) return;
  var btn = pxE('locs-go');
  if (!navigator.geolocation) { locsState('이 폰에서는 위치를 보낼 수 없어요. 1599-4984로 전화 주세요.', 1); return; }
  rkLocs.busy = true;
  if (btn) { btn.disabled = true; btn.textContent = ' 위치 확인 중…'; }
  locsState('위치를 확인하고 있어요. 잠시만 기다려 주세요…');
  navigator.geolocation.getCurrentPosition(function (pos) {
    var lat = pos.coords.latitude, lng = pos.coords.longitude, acc = pos.coords.accuracy;
    locsPost(lat, lng, acc, '', function () {
      rkLocs.done = true;
      rkLocs.busy = false;
      if (btn) { btn.disabled = true; btn.textContent = ' 전송 완료'; }
      locsState(' 위치가 상황실로 전송되었습니다. 곧 전화드립니다.');
      locsAddrLine(' 좌표 ' + lat.toFixed(5) + ', ' + lng.toFixed(5) + ' (오차 ' + Math.round(acc || 0) + 'm)');
      nearbyReverse(lat, lng, 3500, function (j) {
        var ad = pxAddrOf(j);
        if (!ad) return;
        locsAddrLine(' ' + ad + '\n좌표 ' + lat.toFixed(5) + ', ' + lng.toFixed(5));
        locsPost(lat, lng, acc, ad, null);
      });
      try { if (window.__rkStat) window.__rkStat('locs_sent', 'ok'); } catch (e0) {}
    });
  }, function (err) {
    rkLocs.busy = false;
    if (btn) { btn.disabled = false; btn.textContent = ' 내 위치 보내기'; }
    var n = (err && err.code) || 0;
    if (n === 1) locsState('위치 권한이 꺼져 있어요. 주소창 옆 자물쇠(사이트 설정) → 위치 허용 후 다시 눌러 주세요. 전화 주셔도 바로 출동합니다.', 1);
    else if (n === 3) locsState('위치 확인이 오래 걸려요. 밖으로 나와 다시 한 번 누르시거나 1599-4984로 전화 주세요.', 1);
    else locsState('위치를 확인하지 못했어요. 1599-4984로 전화 주시면 바로 출동합니다.', 1);
  }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
}
function locsBoot() {
  var q = null;
  try { q = new URLSearchParams(location.search || ''); } catch (e) { return false; }
  if (!q) return false;
  var code = String(q.get('req') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  if (q.get('loc') !== '1' || code.length < 4) return false;
  if (rkLocs.code) return true;
  rkLocs.code = code;
  var p = pxE('locs-page');
  if (!p) return false;
  p.hidden = false;
  try { document.body.classList.add('locs-on'); } catch (e2) {}
  try { if (listening || recog) stopListening(); } catch (e3) {}
  try { stopSpeaking(); } catch (e4) {}
  try { if (rkCamIsOpen()) rkCamClose(); } catch (e5) {}
  try { rkCloseWindowsNow(true); } catch (e6) {}
  try { rkStagePauseAll(); } catch (e7) {}
  locsState('', '');
  locsAddrLine('');
  return true;
}
(function () {
  function pxBoot() {
    try { locsBoot(); } catch (e) {}
    try { pxMsg(); } catch (e2) {}
  }
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pxBoot);
    else setTimeout(pxBoot, 0);
    window.addEventListener('load', function () { try { locsBoot(); } catch (e) {} });
    setTimeout(pxBoot, 700);
  } catch (e3) {}
})();
(function () {
  function rkBenefitBoot() {
    try {
      var h = String(location.hash || '').toLowerCase();
      if (!/prt-?benefit|benefit/.test(h)) return;
      var box = document.getElementById('prt-benefit-sheet');
      if (!box || !box.hidden) return;
      openPrtBenefit('link');
    } catch (e) {}
  }
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(rkBenefitBoot, 900); });
    else setTimeout(rkBenefitBoot, 900);
    setTimeout(rkBenefitBoot, 1900);
    window.addEventListener('hashchange', function () { setTimeout(rkBenefitBoot, 150); });
  } catch (e2) {}
})();