/* m72652 — index.html L72652 에서 분리 (v621) */
var RK_TR_BCP = {en: 'en-US', zh: 'zh-CN', ja: 'ja-JP', vi: 'vi-VN'};
var RK_TR_LBL = {en: ' English', zh: ' 中文', ja: ' 日本語', vi: ' Tiếng Việt'};
var RK_TR_KEY = 'rk-tr-lang-v1';
var rkTr = {lang: 'en', fore: '', ko: '', rec: null, sid: 0, busy: false, lastWho: '', stage: 0};
function rkTrEl(id) { return document.getElementById(id); }
function rkTrIsOpen() { var s = rkTrEl('tr-sheet'); return !!(s && !s.hidden); }
function rkTrBcp() { return RK_TR_BCP[rkTr.lang] || 'en-US'; }
function rkTrNums(t) {
  var s = String(t || '');
  var out = [], seen = {};
  var re = /(0\d{1,2}[-.\s]?\d{3,4}[-.\s]?\d{4}|\d[\d,]{2,}(?:\.\d+)?\s*(?:원|만원|억원)?|\d+(?:\.\d+)?\s*(?:톤|t|km|킬로|분|시간|m|미터))/gi;
  var m;
  while ((m = re.exec(s)) && out.length < 8) {
    var v = String(m[0]).trim();
    if (!v || seen[v]) continue;
    seen[v] = 1; out.push(v);
  }
  return out;
}
function rkTrNumLine(src, out) {
  var a = rkTrNums(src);
  if (!a.length) return '';
  var o = String(out || '');
  var miss = [];
  for (var i = 0; i < a.length; i++) {
    var digits = a[i].replace(/[^0-9.]/g, '');
    if (!digits) continue;
    if (o.replace(/[^0-9.]/g, '').indexOf(digits) < 0) miss.push(a[i]);
  }
  if (!miss.length) return '';
  return ' 원문 숫자 그대로: ' + miss.join(' · ');
}
function rkTrSetText(which, text, numNote) {
  var el = rkTrEl(which === 'fore' ? 'tr-fore' : 'tr-ko');
  if (!el) return;
  el.textContent = text || '';
  if (numNote) {
    var d = document.createElement('span');
    d.className = 'tr-num';
    d.textContent = numNote;
    el.appendChild(d);
  }
  try { el.scrollTop = el.scrollHeight; if (el.scrollTop < 30) el.scrollTop = 0; } catch (e) {}
}
function rkTrPaintLang() {
  var l = RK_TR_LBL[rkTr.lang] || 'English';
  var ft = rkTrEl('tr-fore-ttl'); if (ft) ft.textContent = l + ' (외국인)';
  var fore = rkTrEl('tr-fore');
  if (fore) fore.setAttribute('data-empty', l + ' 로 말하면 여기에 그대로 나옵니다');
  var sel = rkTrEl('tr-lang'); if (sel && sel.value !== rkTr.lang) sel.value = rkTr.lang;
}
function rkTrOpen(lang) {
  var sh = rkTrEl('tr-sheet');
  if (!sh) return false;
  if (lang && RK_TR_BCP[lang]) { rkTr.lang = lang; try { localStorage.setItem(RK_TR_KEY, lang); } catch (e0) {} }
  /* 마이크는 이 창 하나만 쓴다 — 상담 세션·계속 듣기는 잠시 닫는다 */
  try { if (typeof rkRtActive !== 'undefined' && rkRtActive) rkRtStop(true); } catch (e1) {}
  try { if (typeof rkHfOn !== 'undefined' && rkHfOn) rkHfSet(false, true); } catch (e2) {}
  try { if (typeof rkCamVoice !== 'undefined' && rkCamVoice && rkCamVoice.on && typeof rkCamIsOpen === 'function' && rkCamIsOpen()) { /* 카메라 음성은 그대로 */ } } catch (e3) {}
  sh.hidden = false;
  try { document.body.classList.add('tr-open'); } catch (e4) {}
  rkTrPaintLang();
  /* v522 — 처음 열면 1단계(상황·사진 설명) 안내부터, 이미 상담방이 있으면 3단계부터 */
  try { rkTrStep(rkForeignLoad() ? 3 : 1); } catch (eSt0) {}
  try { if (typeof rkBgmDuck === 'function') rkBgmDuck('sheet', true); } catch (e6) {}
  try { setToast(' 외국인 집중 모드 — 위는 외국어, 아래는 한국어입니다.'); } catch (e7) {}
  return true;
}
function openBfTranslate(lang) {
  try { if (typeof rkTrOpen === 'function') return rkTrOpen(lang); } catch (e0) {}
  try {
    var sh = document.getElementById('tr-sheet');
    if (sh) { sh.hidden = false; document.body.classList.add('tr-open'); return true; }
  } catch (e1) {}
  return false;
}
try { window.openBfTranslate = openBfTranslate; } catch (eW) {}
function rkTrClose() {
  var sh = rkTrEl('tr-sheet');
  if (!sh || sh.hidden) return false;
  try { rkTrStopTalk(); } catch (e0) {}
  sh.hidden = true;
  try { document.body.classList.remove('tr-open'); } catch (e1) {}
  try { if (typeof rkBgmDuck === 'function') rkBgmDuck('sheet', false); } catch (e2) {}
  return true;
}
function rkTrLangSet(l) {
  if (!RK_TR_BCP[l]) return;
  rkTr.lang = l;
  try { localStorage.setItem(RK_TR_KEY, l); } catch (e0) {}
  rkTrPaintLang();
  /* 이미 나와 있는 외국어를 새 언어로 다시 통역 */
  if (rkTr.ko) rkTrHandle('ko', rkTr.ko, true);
}
function rkTrAsk(text, to, cb) {
  var s = String(text || '').trim();
  if (!s) { try { cb(''); } catch (e0) {} return; }
  var done = false;
  function fin(v) { if (done) return; done = true; try { cb(String(v || '').trim()); } catch (e1) {} }
  var url = (typeof RK_AI_URL === 'string' ? RK_AI_URL : 'https://rekka-ai-proxy.mokis6440.workers.dev') + '/api/translate';
  var tm = setTimeout(function () { fin(fallback()); }, 6500);
  function fallback() {
    /* 앱 내 번역은 비동기 — 결과가 오면 늦더라도 한 번 더 그린다 */
    if (to === 'ko') {
      try { rkTranslate(s, rkTr.lang, function (ko) { if (ko) { rkTrFillKo(ko, s); } }); } catch (eF1) {}
      return '';
    }
    try { rkTranslateToForeign(s, rkTr.lang, function (tr) { if (tr) { rkTrFillFore(tr, s); } }); } catch (eF2) {}
    return '';
  }
  try {
    fetch(url, {
      method: 'POST', headers: {'Content-Type': 'application/json'}, cache: 'no-store',
      body: JSON.stringify({text: s.slice(0, 600), to: to, from: to === 'ko' ? rkTr.lang : 'ko', field: 'towing'})
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.ok) {
        var v = to === 'ko' ? j.ko : j.out;
        if (v && String(v).trim()) { clearTimeout(tm); fin(String(v).trim()); return; }
      }
      clearTimeout(tm); fin(fallback());
    }).catch(function () { clearTimeout(tm); fin(fallback()); });
  } catch (eF) { clearTimeout(tm); fin(fallback()); }
}
function rkTrFillKo(ko, src) {
  rkTr.ko = ko;
  var note = src ? rkTrNumLine(src, ko) : '';
  rkTrSetText('ko', ko, note);
  var o = rkTrEl('tr-fore');
  if (src && o && !o.textContent.trim()) rkTrSetText('fore', src, '');
}
function rkTrFillFore(tr, src) {
  rkTr.fore = tr;
  var note = src ? rkTrNumLine(src, tr) : '';
  rkTrSetText('fore', tr, note);
  if (src) rkTrSetText('ko', src, '');
}
function rkTrHandle(who, text, quiet) {
  var s = String(text || '').replace(/\s+/g, ' ').trim();
  if (!s) return;
  /* v522 — 외국인이 상황을 말했으면 2단계(위치 전송·접수)로 안내를 넘긴다 */
  if (who === 'fore' && Number(rkTr.stage || 0) < 2) { try { rkTrStep(2); } catch (eSt1) {} }
  rkTr.lastWho = who;
  var note = rkTrEl('tr-note');
  if (who === 'fore') {
    rkTrSetText('fore', s, '');
    rkTrSetText('ko', '한국어로 통역 중…', '');
    rkTrAsk(s, 'ko', function (ko) {
      if (ko) { rkTrFillKo(ko, s); if (!quiet) try { setToast(' 한국어로 통역했습니다.'); } catch (e) {} }
      else rkTrSetText('ko', '통역 연결이 잠시 원활하지 않습니다. 다시 한 번 말씀해 주세요.', '');
    });
    return;
  }
  rkTrSetText('ko', s, '');
  rkTrSetText('fore', '통역 중…', '');
  rkTrAsk(s, rkTr.lang, function (tr) {
    if (tr) {
      rkTrFillFore(tr, s);
      if (!quiet) { try { rkSpeakLang(tr, rkTrBcp()); } catch (eS) {} }
    } else rkTrSetText('fore', 'Translation is temporarily unavailable. Please try again.', '');
  });
}
function rkTrStopTalk() {
  if (rkTr.rec) {
    rkTr.sid++;
    try { rkTr.rec.onresult = null; rkTr.rec.onend = null; rkTr.rec.onerror = null; rkTr.rec.abort(); } catch (e0) {}
    rkTr.rec = null;
  }
  var a = rkTrEl('tr-mic-fore'), b = rkTrEl('tr-mic-ko');
  if (a) a.classList.remove('on');
  if (b) b.classList.remove('on');
}
function rkTrTalk(who) {
  var C = window.SpeechRecognition || window.webkitSpeechRecognition;
  var btn = rkTrEl(who === 'fore' ? 'tr-mic-fore' : 'tr-mic-ko');
  if (!C) { try { setToast('이 브라우저는 음성 인식을 지원하지 않아요. 글로 적어 주세요.'); } catch (e0) {} return; }
  if (rkTr.rec) { var wasBtn = rkTr.lastBtn; rkTrStopTalk(); if (wasBtn === btn) return; }
  rkTr.lastBtn = btn;
  var rec = null;
  try { rec = new C(); } catch (e1) { return; }
  var sid = ++rkTr.sid;
  rkTr.rec = rec;
  rec.lang = who === 'fore' ? rkTrBcp() : 'ko-KR';
  rec.interimResults = true;
  rec.continuous = false;
  rec.maxAlternatives = 1;
  if (btn) btn.classList.add('on');
  var got = '';
  rec.onstart = function () { try { setToast(who === 'fore' ? ' 외국어로 말씀하세요…' : ' 한국어로 말씀하세요…'); } catch (e2) {} };
  rec.onresult = function (ev) {
    if (sid !== rkTr.sid) return;
    var fin = '';
    try {
      for (var i = ev.resultIndex; i < ev.results.length; i++) {
        var r = ev.results[i];
        if (!r || !r[0]) continue;
        if (r.isFinal) fin += r[0].transcript;
      }
    } catch (e3) {}
    if (fin) { got = fin; }
  };
  rec.onerror = function () { };
  rec.onend = function () {
    if (sid !== rkTr.sid) return;
    rkTr.rec = null;
    if (btn) btn.classList.remove('on');
    if (got) rkTrHandle(who, got);
  };
  try { rec.start(); } catch (e4) { rkTr.rec = null; if (btn) btn.classList.remove('on'); }
}
function rkTrSendText() {
  var inp = rkTrEl('tr-input');
  var s = inp ? String(inp.value || '').trim() : '';
  if (!s) { try { setToast('통역할 말을 적어 주세요.'); } catch (e0) {} return; }
  if (inp) inp.value = '';
  var isKo = /[\uAC00-\uD7A3]/.test(s);
  rkTrHandle(isKo ? 'ko' : 'fore', s);
}
function rkTrSpeak(which) {
  var txt = which === 'fore' ? rkTr.fore : rkTr.ko;
  if (!txt) { try { setToast('읽을 통역이 아직 없어요.'); } catch (e0) {} return; }
  try { rkSpeakLang(txt, which === 'fore' ? rkTrBcp() : 'ko-KR'); } catch (e1) {}
}
function rkTrSpeakBoth() {
  if (rkTr.fore) rkTrSpeak('fore');
  else if (rkTr.ko) rkTrSpeak('ko');
}
function rkTrCam() {
  try { window._rkCamAutoTranslate = true; } catch (e0) {}
  try { if (typeof rkCamOpenPurpose === 'function') rkCamOpenPurpose('trans'); } catch (e1) {}
}
function rkTrQuick() {
  var q = [
    ['견인', 'I need a tow truck.'],
    ['타이어', 'My tire is flat. Please change the tire.'],
    ['배터리', 'The battery is dead. Please jump-start it.'],
    ['사고', 'There was an accident. Please come quickly.'],
    ['위치', 'Where are you now? Please send your location.'],
    ['요금', 'The towing fee will be decided with the driver on site.'],
    ['사진', 'Please take a photo and send it.'],
    ['도착', 'The driver will arrive soon.'],
    ['결제', 'You can pay by card or cash.'],
    ['번호', 'Please tell me your vehicle number.']
  ];
  var box = rkTrEl('tr-quick');
  if (box) { box.parentNode.removeChild(box); return; }
  var d = document.createElement('div');
  d.id = 'tr-quick';
  d.style.cssText = 'display:flex;flex-wrap:wrap;gap:5px;margin-top:7px;flex:0 0 auto;max-height:132px;overflow-y:auto;';
  for (var i = 0; i < q.length; i++) {
    (function (pair) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = pair[0];
      b.style.cssText = 'padding:7px 10px;border-radius:999px;border:1.3px solid #334155;background:#16233d;color:#e2e8f0;font-family:inherit;font-size:11.5px;font-weight:900;cursor:pointer;';
      b.onclick = function () {
        rkTrHandle('ko', pair[1] ? pair[0] + ' — ' + pair[1] : pair[0]);
      };
      d.appendChild(b);
    })(q[i]);
  }
  var host = rkTrEl('tr-note');
  if (host && host.parentNode) host.parentNode.insertBefore(d, host);
}
function rkTrSendLoc() {
  var btn = rkTrEl('tr-loc-btn');
  if (btn) { btn.disabled = true; btn.textContent = ' 위치 확인 중…'; }
  function fin() { if (btn) { btn.disabled = false; btn.textContent = ' 위치 전송 · 접수'; } }
  var go = function (lat, lng, addr) {
    var a = addr ? String(addr) : '';
    var link = (lat && lng) ? ('https://map.naver.com/p?c=' + lng + ',' + lat + ',16') : '';
    var ko = ' 제 위치는 ' + (a || (lat ? (lat.toFixed(5) + ', ' + lng.toFixed(5)) : '확인 중')) + ' 입니다.' + (link ? '\n지도: ' + link : '');
    rkTrSetText('ko', ko, '');
    rkTrAsk(ko, rkTr.lang, function (tr) {
      if (tr) { rkTrFillFore(tr, ko); try { rkSpeakLang(tr, rkTrBcp()); } catch (e) {} }
    });
    try { setToast(' 위치 확인 완료 — 실시간 번역 상담방을 만들고 있어요…'); } catch (eT0) {}
    /* v522 — 접수와 동시에 실시간 번역 상담방(외국인 출동 상담)을 백그라운드로 만들고
       상황실 접수 문자 본문에 방 주소(?grp=XXXXXX)를 함께 넣는다. */
    rkForeignRoomMake(function (st) {
      fin();
      rkTrLocPanel(lat, lng, a, link, st);
      try { rkTrStep(st ? 3 : 2); } catch (eSt3) {}
    });
  };
  try { setToast(' 현재 위치를 확인하고 있어요…'); } catch (e0) {}
  try {
    if (typeof findMyLocation === 'function') {
      findMyLocation(function () {
        var lat = (typeof lastLat !== 'undefined') ? lastLat : null;
        var lng = (typeof lastLng !== 'undefined') ? lastLng : null;
        var addr = (typeof lastPlace !== 'undefined' && lastPlace) ? lastPlace : '';
        go(lat, lng, addr);
      });
      setTimeout(function () { if (btn && btn.disabled) fin(); }, 12000);
      return;
    }
  } catch (e1) {}
  if (!navigator.geolocation) { go(null, null, ''); return; }
  navigator.geolocation.getCurrentPosition(function (pos) {
    go(pos.coords.latitude, pos.coords.longitude, '');
  }, function () { go(null, null, ''); }, { enableHighAccuracy: true, timeout: 8000 });
}
var RK_FOREIGN_LS = 'rk_foreign_room_v522';
function rkForeignLoad() {
  try {
    var d = JSON.parse(localStorage.getItem(RK_FOREIGN_LS) || 'null');
    if (d && d.room && d.room.gid) return d;
  } catch (e) {}
  return null;
}
function rkForeignSave(st) { try { localStorage.setItem(RK_FOREIGN_LS, JSON.stringify(st)); } catch (e) {} }
function rkForeignRoomMake(cb) {
  var cur = rkForeignLoad();
  /* 6시간 안에 만든 상담방이 있으면 그대로 다시 쓴다(같은 손님이 두 번 접수해도 방이 쌓이지 않게) */
  if (cur && cur.room && (Date.now() - Number(cur.at || 0) < 6 * 3600 * 1000)) { try { cb(cur); } catch (e0) {} return; }
  grpApi('create', {name: '외국인 출동 상담', kind: '모임', host: '상황실'}).then(function (j) {
    if (!j || !j.ok) { try { cb(null); } catch (e1) {} return; }
    var st = {
      room: {gid: j.gid, hkey: j.hkey || '', name: j.name || '외국인 출동 상담', kind: j.kind || '모임', host: '상황실'},
      link: grpLink(j.gid), at: Date.now(), lang: rkTr.lang
    };
    rkForeignSave(st);
    /* 손님을 방에 입장시킨다(명단·전화번호 자리에 이름이 뜨게) */
    try {
      grpApi('join', {gid: st.room.gid, mid: grpMid(), name: '외국인 손님', lang: rkTr.lang});
    } catch (e2) {}
    try { cb(st); } catch (e3) {}
  });
}
var RK_TR_ROOMBTN = {
  ko: '실시간 번역 상담방 입장', en: 'Enter the live translation room', zh: '进入实时翻译聊天室',
  ja: 'リアルタイム翻訳チャットに入る', vi: 'Vào phòng trò chuyện phiên dịch'
};
var RK_TR_ROOMSUB = {
  ko: '기사님·상황실과 5개국어로 바로 대화', en: 'Talk with the driver right away, each in your own language',
  zh: '与司机·指挥中心用5国语言直接对话', ja: 'ドライバー・管制室と5か国語ですぐ会話',
  vi: 'Trò chuyện ngay với tài xế, mỗi người dùng ngôn ngữ của mình'
};
function rkTrLocPanel(lat, lng, a, maplink, st) {
  var pane = rkTrEl('tr-pane-ko');
  if (!pane) return;
  var old = pane.querySelector('.tr-locsms');
  if (old && old.parentNode) old.parentNode.removeChild(old);
  var w = document.createElement('div');
  w.className = 'tr-locsms';
  w.style.cssText = 'flex:0 0 auto;';
  var body = '[렉카연대 외국인 접수 | ' + (RK_TR_LBL[rkTr.lang] || '외국어') + ']\n'
    + (a ? ('• 주소: ' + a + '\n') : '')
    + (lat ? ('• 위치(위도·경도): ' + lat.toFixed(5) + ', ' + lng.toFixed(5) + '\n') : '')
    + (maplink ? ('• 지도: ' + maplink + '\n') : '')
    + (st ? ('• 실시간 번역 상담방: ' + st.link + '\n  (기사님·상황실은 이 링크로 들어와 각자 언어로 대화합니다)\n') : '')
    + '• 접수: 1599-4984 | 010-4949-1079';
  if (st) {
    var bg = document.createElement('button');
    bg.type = 'button';
    bg.className = 'tr-roombtn';
    bg.innerHTML = ' ' + grpEsc(RK_TR_ROOMBTN[rkTr.lang] || RK_TR_ROOMBTN.ko)
      + '<small>' + grpEsc(RK_TR_ROOMSUB[rkTr.lang] || RK_TR_ROOMSUB.ko) + '</small>';
    bg.onclick = function () { rkGrpForeignEnter(); };
    w.appendChild(bg);
  }
  var sm = document.createElement('a');
  sm.href = 'sms:01049491079?body=' + encodeURIComponent(body);
  sm.style.cssText = 'display:inline-block;margin-top:7px;padding:9px 12px;border-radius:10px;background:#be123c;color:#fff;font-weight:900;font-size:12px;text-decoration:none;';
  sm.textContent = st ? ' 상황실 010-4949-1079 로 접수 문자 보내기 (상담방 주소 포함)' : ' 상황실 010-4949-1079 로 위치 문자 보내기';
  w.appendChild(sm);
  pane.appendChild(w);
  try {
    setToast(st
      ? ' 실시간 번역 상담방이 만들어졌습니다 — [ 상담방 입장]을 누르면 기사님과 바로 대화합니다.'
      : ' 접수 문자를 보낼 준비가 됐습니다 — 상황실 010-4949-1079 로 보내 주세요.');
  } catch (e0) {}
}
function rkGrpForeignEnter() {
  var st = rkForeignLoad();
  if (!st || !st.room) {
    try { setToast('상담방을 아직 만들지 못했습니다. [ 위치 전송 · 접수]를 다시 눌러 주세요.'); } catch (e0) {}
    return false;
  }
  try {
    if (rkGrp.room && String(rkGrp.room.gid) !== String(st.room.gid)) {
      localStorage.setItem('rk_grp_prev_v522', JSON.stringify(rkGrp.room));
    }
  } catch (e1) {}
  rkGrp.room = {gid: st.room.gid, hkey: st.room.hkey || '', name: st.room.name || '외국인 출동 상담', kind: st.room.kind || '모임', host: st.room.host || '상황실'};
  rkGrp.join = '';
  rkGrp.pending = false;
  var flag = RK_GRP_FLAG[rkTr.lang] || '';
  rkGrp.mine.name = ('손님 ' + flag).trim().slice(0, 12);
  rkGrp.lang = RK_GRP_BCP[rkTr.lang] ? rkTr.lang : 'ko';
  rkGrp.autoTr = true;
  rkGrp.trGid = ''; rkGrp.trs = {}; rkGrp.trFail = {}; rkGrp.asking = {}; rkGrp.spoke = {};
  try { grpMid(); grpSave(); grpSaveTr(); } catch (e2) {}
  try { rkTrClose(); } catch (e3) {}
  try { rkGrpOpen(); } catch (e4) {}
  setTimeout(function () {
    try {
      grpShow('gls-room');
      grpPaintTr(); grpRenderQuick(); grpRenderChat(true);
      var box = grpE('gls-chat');
      if (box && box.scrollIntoView) { try { box.scrollIntoView({block: 'center'}); } catch (e) {} }
      var inp = grpE('gls-chat-in');
      if (inp) inp.focus();
    } catch (e5) {}
  }, 340);
  try { grpRegisterMe(); } catch (e6) {}
  try { grpPoll(true); grpPollStart(); } catch (e7) {}
  try {
    setToast(' 실시간 번역 상담방에 들어왔습니다 — 말하거나 적으면 기사님·상황실 폰에 그 나라 언어로 번역됩니다.');
  } catch (e8) {}
  return true;
}
try { window.rkGrpForeignEnter = rkGrpForeignEnter; window.rkTrLocPanel = rkTrLocPanel; } catch (eW3) {}
var RK_TR_STEPS4 = {
  ko: [
    {t: '1단계 · 상황·사진 설명', d: '외국인이 말·글로 상황을 알리거나 사진을 찍으면 한국어로 통역합니다.'},
    {t: '2단계 · 위치 전송·접수', d: ' 위치 전송 · 접수를 누르면 위치가 상황실로 문자 접수되고, 실시간 번역 상담방이 자동으로 만들어집니다.'},
    {t: '3단계 · 번역 상담방 입장', d: ' 실시간 번역 상담방 입장을 누르면 기사님·상황실과 각자 언어로 대화합니다.'},
    {t: '4단계 · 기사님 도착까지', d: '기사님이 “지금 출발합니다”·“10분 뒤 도착”을 보내면 외국인 폰에는 그 나라 언어로 번역·낭독됩니다.'}
  ],
  en: [
    {t: 'Step 1 · Tell us the situation', d: 'Speak or type what happened, or take a photo. I interpret it for the Korean driver.'},
    {t: 'Step 2 · Send your location', d: 'Tap  Location · Report below. Your location is sent to our 24h control room by SMS.'},
    {t: 'Step 3 · Enter the live translation room', d: 'A translation chat room is created automatically. Tap  Enter to talk with the driver in your language.'},
    {t: 'Step 4 · Until the driver arrives', d: 'The driver sends "Leaving now" or "Arriving in 10 minutes". You see it in your language and hear it read aloud.'}
  ],
  zh: [
    {t: '第1步 · 说明情况·拍照', d: '用语音或文字说明情况，或拍照即可。我们会翻译成韩语给司机看。'},
    {t: '第2步 · 发送位置·受理', d: '点下面的  发送位置 · 受理，位置会通过短信传到24小时指挥中心。'},
    {t: '第3步 · 进入实时翻译聊天室', d: '系统会自动创建翻译聊天室。点  进入，即可用您的语言与司机对话。'},
    {t: '第4步 · 等待司机到达', d: '司机会发送“现在出发”“10分钟后到达”，您会看到母语译文并听到语音朗读。'}
  ],
  ja: [
    {t: 'ステップ1 · 状況・写真の説明', d: '音声や文字で状況を伝えるか写真を撮ってください。韓国語に通訳します。'},
    {t: 'ステップ2 · 位置送信・受付', d: '下の  位置送信・受付を押すと、位置がSMSで24時間管制室に届きます。'},
    {t: 'ステップ3 · リアルタイム翻訳チャットに入る', d: '翻訳チャットが自動で作られます。 入室を押せば、あなたの言語でドライバーと話せます。'},
    {t: 'ステップ4 · ドライバー到着まで', d: 'ドライバーの「いま出発します」「10分後に到着」が母語に翻訳され、音声で読み上げられます。'}
  ],
  vi: [
    {t: 'Bước 1 · Mô tả tình huống·ảnh', d: 'Hãy nói hoặc nhập tình huống, hoặc chụp ảnh. Chúng tôi phiên dịch sang tiếng Hàn cho tài xế.'},
    {t: 'Bước 2 · Gửi vị trí·tiếp nhận', d: 'Nhấn  Gửi vị trí · tiếp nhận bên dưới. Vị trí được gửi tới trung tâm 24h bằng SMS.'},
    {t: 'Bước 3 · Vào phòng trò chuyện phiên dịch', d: 'Phòng trò chuyện phiên dịch được tạo tự động. Nhấn  Vào phòng để nói chuyện với tài xế bằng ngôn ngữ của bạn.'},
    {t: 'Bước 4 · Cho đến khi tài xế đến', d: 'Tài xế gửi "Tôi đi ngay" hoặc "10 phút nữa tới". Bạn thấy bằng ngôn ngữ của mình và được đọc thành tiếng.'}
  ]
};
function rkTrStep(n, extra) {
  n = Number(n) || 1;
  if (n < 1) n = 1;
  if (n > 4) n = 4;
  rkTr.stage = n;
  var box = rkTrEl('tr-steps');
  if (!box) return;
  var L = RK_TR_STEPS4[rkTr.lang] || RK_TR_STEPS4.en;
  var s0 = L[n - 1] || L[0];
  var k = RK_TR_STEPS4.ko[n - 1] || RK_TR_STEPS4.ko[0];
  box.hidden = false;
  box.innerHTML = '<b>' + grpEsc(s0.t) + '</b><i>' + grpEsc(s0.d + (extra ? (' ' + extra) : '')) + '</i>'
    + '<i> ' + grpEsc(k.t) + ' — ' + grpEsc(k.d) + '</i>';
  try { rkSpeakLang(s0.t + '. ' + s0.d, rkTrBcp()); } catch (e) {}
}
try { window.rkTrStep = rkTrStep; } catch (eW4) {}
function rkTrAutoAsk(text) {
  var s = String(text || '');
  var t = s.toLowerCase().replace(/\s+/g, '');
  if (/(외국인|외국사람|외국손님|외국분|외국고객|외국기사|통역사|통역기|통역창|통역해줘|통역좀)/.test(t)
      || /(iamforeigner|i\'maforeigner|foreigner|interpreter|interpret|translate)/.test(t)) {
    var lang = '';
    if (/중국|中文|chinese|china/i.test(s)) lang = 'zh';
    else if (/일본|日本語|japanese|japan/i.test(s)) lang = 'ja';
    else if (/베트남|越南|tiếngviệt|vietnam/i.test(s)) lang = 'vi';
    else if (/영어|english|eng/i.test(s)) lang = 'en';
    try { rkTrOpen(lang || rkTr.lang); } catch (e0) {}
    try { addBub('ai', ' 외국인 집중 모드로 열었습니다.\n• 위 칸: 외국인이 말하면 그 외국어 그대로 + 아래 칸에 한국어 통역\n• 아래 칸: 사장님이 한국어로 말하면 외국어로 통역해  읽어 드립니다\n•  번역 카메라(간판·서류) ·  내 위치 전송 ·  자주 쓰는 현장말도 함께 있습니다.'); } catch (e1) {}
    return true;
  }
  return false;
}
try { window.rkTrOpen = rkTrOpen; window.rkTrClose = rkTrClose; window.rkTrIsOpen = rkTrIsOpen; window.rkTrAutoAsk = rkTrAutoAsk; window.rkTrHandle = rkTrHandle; } catch (eT) {}
try { if (typeof RK_OVERLAYS !== 'undefined' && RK_OVERLAYS && RK_OVERLAYS.push) RK_OVERLAYS.push({id: 'tr-sheet', fn: 'rkTrClose'}); } catch (eO) {}
try { var _l = localStorage.getItem(RK_TR_KEY); if (_l && RK_TR_BCP[_l]) rkTr.lang = _l; } catch (eL) {}