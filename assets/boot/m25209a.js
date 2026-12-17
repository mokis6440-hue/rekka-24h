/* m25209a — index.html L25209 에서 분리 (v621) */
function rkVoiceLiveNow() {
  try {
    if (typeof rkRtActive !== 'undefined' && rkRtActive) return true;
    if (typeof rkHfOn !== 'undefined' && rkHfOn) return true;
    if (typeof listening !== 'undefined' && listening) return true;
    if (typeof rkRtConnecting !== 'undefined' && rkRtConnecting) return true;
  } catch (e) {}
  return false;
}
function rkSpeakMark(ms) { window._rkSpeakForceAt = Date.now() + (ms || 12000); }
function rkSpeakForceOn() { return !!(window._rkSpeakForceAt && Date.now() < window._rkSpeakForceAt); }
function rkIdleVoicePurge() {
  if (rkVoiceLiveNow()) return false;
  var did = false;
  try { if (typeof rkRtActive !== 'undefined' && rkRtActive) { rkRtStop(true); did = true; } } catch (e1) {}
  try { if (typeof rkChatAskWait !== 'undefined' && rkChatAskWait) { rkChatAskStop(); did = true; } } catch (e2) {}
  try { if (typeof rkStandbyRec !== 'undefined' && rkStandbyRec) { rkStandbyStop(); did = true; } } catch (e3) {}
  try { if (typeof rkHfGuardRec !== 'undefined' && rkHfGuardRec) { rkHfBargeStop(); did = true; } } catch (e4) {}
  try { if (typeof rkHfRec !== 'undefined' && rkHfRec) { rkHfStopRec(); did = true; } } catch (e5) {}
  try { if (typeof rkHfOn !== 'undefined' && rkHfOn) { rkHfSet(false, true); did = true; } } catch (e6) {}
  try {
    if (!rkSpeakForceOn() && window.speechSynthesis && window.speechSynthesis.speaking) { stopSpeaking(); did = true; }
  } catch (e7) {}
  return did;
}
try { window.rkVoiceLiveNow = rkVoiceLiveNow; window.rkIdleVoicePurge = rkIdleVoicePurge; window.rkSpeakMark = rkSpeakMark; } catch (e0) {}
try { setInterval(rkIdleVoicePurge, 1500); } catch (eW0) {}
var RK_MEET = { on: 0, vol: null };
function rkMeetPaint() {
  var b = document.getElementById('vs-meet-btn');
  var tx = document.getElementById('vs-meet-tx');
  var ic = document.getElementById('vs-meet-ico');
  var on = !!RK_MEET.on;
  if (tx) tx.textContent = on ? '대화 모드' : '회의 모드';
  if (ic) ic.setAttribute('href', on ? '#i-sound' : '#i-mute');
  if (b) {
    b.setAttribute('data-on', on ? '1' : '0');
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.setAttribute('aria-label', on ? '대화 모드 — 레키 소리·마이크 다시 켜기' : '회의 모드 — 레키 소리·마이크를 잠시 끄고 글로만');
    b.setAttribute('title', on ? '누르면 대화 모드로 돌아갑니다' : '회의 모드 — 소리·마이크를 잠시 끄고 글자로만');
  }
}
function rkMeetToggle(force) {
  var on = (force === true || force === false) ? force : !RK_MEET.on;
  RK_MEET.on = on ? 1 : 0;
  /* ① 레키 목소리 */
  try {
    var au = document.getElementById('rk-rt-audio');
    if (au) {
      if (on) {
        RK_MEET.vol = (au.volume == null) ? 1 : au.volume;
        au.muted = true; au.volume = 0;
      } else {
        au.muted = false;
        au.volume = (RK_MEET.vol == null) ? 1 : RK_MEET.vol;
      }
    }
  } catch (e0) {}
  /* ② 마이크 — 세션은 살리고 트랙만 잠근다(대화를 끝내지 않는다) */
  try {
    var st = (typeof rkRtStream !== 'undefined') ? rkRtStream : null;
    if (st && st.getAudioTracks) {
      var tr = st.getAudioTracks() || [];
      for (var i = 0; i < tr.length; i++) { try { tr[i].enabled = !on; } catch (e1) {} }
    }
  } catch (e2) {}
  /* 회의 모드에서는 레키가 스스로 말하지 않게 한다(이미 말하는 중이면 끊는다) */
  try {
    if (on) {
      if (window.speechSynthesis && window.speechSynthesis.speaking) { try { stopSpeaking(); } catch (e3) {} }
      try { if (typeof rkRtCancelSpeech === 'function') rkRtCancelSpeech(); } catch (e4) {}
      try { var dc = (typeof rkRtDc !== 'undefined') ? rkRtDc : null; if (dc && dc.readyState === 'open') dc.send(JSON.stringify({ type: 'response.cancel' })); } catch (e5) {}
    }
  } catch (e6) {}
  /* ③ 글 입력칸에 초점 — 폰 키보드가 올라온다 */
  if (on) {
    setTimeout(function () {
      var q = document.getElementById('vs-qi') || document.getElementById('v-input');
      if (q) { try { q.focus(); } catch (e7) {} }
    }, 130);
  }
  rkMeetPaint();
  try {
    setToast(on
      ? '회의 모드 — 레키 소리와 마이크를 잠시 껐습니다. 아래 입력칸에 글로 쓰시면 됩니다.'
      : '대화 모드 — 레키가 다시 듣고 말합니다.');
  } catch (e8) {}
  return on;
}
try { window.rkMeetToggle = rkMeetToggle; window.rkMeetPaint = rkMeetPaint; } catch (eM0) {}
try { setTimeout(rkMeetPaint, 600); } catch (eM1) {}
let lastLat = null;
let lastLng = null;
let lastAcc = null;
let pickedCar = '소형 | 승용';
let pickedSvc = '견인';
let carTouched = false;
let smsPending = false;
function pickCar(el, label) {
  pickedCar = label;
  carTouched = true;
  document.querySelectorAll('#car-chips .chip').forEach(function (c) { c.classList.remove('active'); });
  el.classList.add('active');
  updateReportPreview();
}
function pickSvc(el, label) {
  pickedSvc = label;
  document.querySelectorAll('#svc-chips .chip').forEach(function (c) { c.classList.remove('active'); });
  el.classList.add('active');
  updateReportPreview();
}
var askedLog = [];
function noteAsk(t) {
  t = String(t || '').trim();
  if (!t) return;
  askedLog.push(t);
  if (askedLog.length > 8) askedLog.shift();
}
function riskTags(low) {
  var t = [];
  if (/고속도로|본선|갓길|터널/.test(low)) t.push('고속도로 본선');
  if (/적재|짐|만재|화물|편하중/.test(low)) t.push('적재 상태');
  if (/지하|주차장|진입\s*불가|좁은|골목|경사|논밭|비포장|산길|야산|진입로/.test(low)) t.push('위험 | 진입로');
  if (/위험|전복|추락|침수|화재/.test(low)) t.push('위험 지역');
  return t;
}
function infoBlock() {
  var now = new Date();
  var tc = timeContext();
  var p = function (n) { return (n < 10 ? '0' : '') + n; };
  var stamp = now.getFullYear() + '-' + p(now.getMonth() + 1) + '-' + p(now.getDate()) +
              ' ' + p(now.getHours()) + ':' + p(now.getMinutes());
  var out = [];
  out.push('• 접수 시각: ' + stamp + ' | ' + tc.label + (tc.rush ? ' (' + surgeNow(tc) + ')' : ''));
  if (lastLat && lastLng) {
    out.push('• 위치: 위도 ' + lastLat + ' | 경도 ' + lastLng + (lastAcc ? ' | 정확도 약 ' + lastAcc + 'm' : ''));
    out.push('• 카카오맵: https://map.kakao.com/link/map/내위치,' + lastLat + ',' + lastLng);
    out.push('• 네이버지도: https://map.naver.com/?lng=' + lastLng + '&lat=' + lastLat + '&title=내위치');
  } else {
    out.push('• 위치: 미확인 (로고를 눌러 "내 위치 알려줘"로 확인 가능)');
  }
  out.push('• 기상: ' + (wxText() || '미확인') + (wxNow && wxNow.bad ? ' (악천후 할증 대상)' : ''));

  var said = askedLog.join(' ').toLowerCase();
  var sec = sectionFromText(said);
  var tags = riskTags(said);
  var sum = [];
  sum.push('차종 ' + pickedCar);
  sum.push('출동 ' + pickedSvc);
  if (sec) sum.push(FEE[sec - 1].name + ' (' + FEE[sec - 1].range + ')');
  if (tags.length) sum.push('주의 ' + tags.join(' | '));
  if (askedLog.length) sum.push('문의 "' + askedLog.slice(-4).join(' | ') + '"');
  out.push('• 요약: ' + sum.join(' | '));
  return out.join('\n');
}
function buildReport() {
  var text = '[렉카연대 출동 요청]\n• 차종: ' + pickedCar + '\n• 긴출 | 요청품목: ' + pickedSvc;
  if (photoFiles.length) text += '\n• ' + photoLine();
  text += '\n' + infoBlock();
  text += '\n※ 고속도로 본선 | 적재 상태 | 위험지역 여부에 따라 추가 할증 | 협의가 적용됩니다.';
  text += '\n• 접수: 1599-4984 | 010-4949-1079 | 010-8753-4982';
  return text;
}
function smsHref() {
  return 'sms:01049491079?body=' + encodeURIComponent(buildReport());
}
function updateReportPreview() {
  var pre = document.getElementById('report-pre');
  if (pre) pre.textContent = buildReport();
}
function setToast(msg) {
  var t = document.getElementById('sms-toast');
  if (!t) return;
  if (msg) { t.textContent = msg; t.classList.add('show'); }
  else { t.textContent = ''; t.classList.remove('show'); }
}
function setLocLine(txt, isErr, mapUrl) {
  var box = document.getElementById('loc-status');
  var t = document.getElementById('loc-status-txt');
  var m = document.getElementById('loc-map');
  if (!isErr) {
    if (box) box.hidden = true;      /* 대표번호 위 위치 줄은 띄우지 않는다 */
    if (m) m.hidden = true;
    return;
  }
  if (t) t.textContent = txt;
  if (box) { box.hidden = false; box.classList.toggle('err', !!isErr); }
  if (m) {
    if (mapUrl) { m.setAttribute('href', mapUrl); m.hidden = false; }
    else { m.hidden = true; }
  }
}
function findMyLocation(cb) {
  var errTxt = '위치 권한을 허용하고 GPS를 켜 주세요. 전문상담 010-8753-4982로 전화 주시면 안내해 드립니다.';

  if (!navigator.geolocation) {
    setLocLine(errTxt, true);
    if (cb) cb(false);
    return;
  }

  setLocLine('현재 위치를 확인하는 중…', false);
  navigator.geolocation.getCurrentPosition(
    function (pos) {
      lastLat = pos.coords.latitude.toFixed(6);
      lastLng = pos.coords.longitude.toFixed(6);
      var acc = Math.round(pos.coords.accuracy || 0);
      lastAcc = acc;
      fetchWeather(lastLat, lastLng);
      try { wxHeroWeather(lastLat, lastLng); wxHeroAreaSet(lastLat, lastLng); } catch (e) {}
      var kakao = 'https://map.kakao.com/link/map/내위치,' + lastLat + ',' + lastLng;
      setLocLine('위도 ' + lastLat + ' | 경도 ' + lastLng + ' | 정확도 약 ' + acc + 'm', false, kakao);
      var res = document.getElementById('loc-result');
      if (res) res.classList.add('show');
      var c = document.getElementById('loc-coord'); if (c) c.textContent = '위도 ' + lastLat + ' | 경도 ' + lastLng;
      var a = document.getElementById('loc-acc'); if (a) a.textContent = '정확도 약 ' + acc + 'm | 지도로 주변 도로명을 확인하세요';
      var k = document.getElementById('link-kakao'); if (k) k.href = kakao;
      var n = document.getElementById('link-naver');
      if (n) n.href = 'https://map.naver.com/?lng=' + lastLng + '&lat=' + lastLat + '&title=내위치';
      updateReportPreview();
      if (cb) cb(true);
    },
    function () {
      setLocLine(errTxt, true);
      if (cb) cb(false);
    },
    { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
  );
}
function sendSmsNow() {
  if (lastLat && lastLng) { updateReportPreview(); window.location.href = smsHref(); return; }
  if (smsPending) { window.location.href = smsHref(); return; }
  smsPending = true;
  setToast(' 위치를 확인한 뒤 문자 앱으로 넘어갑니다…');
  var done = false;
  function go() {
    if (done) return;
    done = true;
    smsPending = false;
    setToast('');
    updateReportPreview();
    window.location.href = smsHref();
  }
  findMyLocation(function () { go(); });
  setTimeout(go, 9000);
}
function prepareSms() {
  if (lastLat && lastLng) { updateReportPreview(); return true; }
  sendSmsNow();
  return false;
}
var FEE = [
  {sec: 1, name: '1구간', range: '2.5톤 미만', d10: 72200, d20: 95600, d50: 166200, d100: 277800, add: 23500, crane: 163200},
  {sec: 2, name: '2구간', range: '2.5~4톤 미만', d10: 100300, d20: 133800, d50: 234200, d100: 401500, add: 33500, crane: 243600},
  {sec: 3, name: '3구간', range: '4~8톤 미만', d10: 128000, d20: 171300, d50: 287600, d100: 480500, add: 39200, crane: 374400},
  {sec: 4, name: '4구간', range: '8~12톤 미만', d10: 154400, d20: 209600, d50: 357900, d100: 604200, add: 50000, crane: 528000},
  {sec: 5, name: '5구간', range: '12톤 이상', d10: 174500, d20: 242500, d50: 425100, d100: 728200, add: 61500, crane: 804800}
];
function rescueEquipFee(sec) { return FEE[sec - 1].crane; }
function rescueWinchFee(sec) { return WINCH_FEE[sec - 1]; }
function rescueHourFee(sec) { return CRANE_HOUR[sec - 1]; }
function rescueCraneFee(sec) { return rescueWinchFee(sec); }
var CAR_SEC = {'소형 | 승용': 1, 'SUV | 승합': 1, '1톤~3.5톤 화물': 2, '5톤 이상 대형트럭': 3,
               '수입차 | 전기차': 1, '버스 | 특수차': 5};
var EXPERT = '010-8753-4982';
var recog = null, listening = false, awaiting = '', priceCrane = false, priceRescue = false, pendingKm = 0;
var voiceSessionId = 0, silenceTimer = null;
var rkView = 'home', rkBackLock = false, rkGuardArmed = false, rkLeaving = false, rkCloseToBase = false;
var rkLastDetailPrev = null;
var rkSheetJustClosed = false;
var rkPopDepth = 0;
var RK_SHEETS = {install: 'install-sheet', sheet: 'txt-sheet', qimg: 'qimg-sheet', callask: 'call-ask', feesend: 'fee-send-sheet', loc: 'loc-sheet', smsto: 'sms-to-sheet', navi: 'navi-sheet', naviask: 'navi-ask', custreg: 'customer-reg-sheet', partnerreg: 'partner-reg-sheet', prtbenefit: 'prt-benefit-sheet', vfix: 'voice-fix-sheet'};
function rkNavInit() {
  try { history.replaceState({rkView: 'home', rkBase: 1}, ''); } catch (e) {}
}
rkNavInit();
function rkArmGuard() {
  if (rkGuardArmed) return;
  rkGuardArmed = true;
  if (rkView !== 'home') return;
  var framed = true;
  try { framed = window.self !== window.top; } catch (e) { framed = true; }
  if (framed) return;
  try { history.pushState({rkView: 'home', rkGuard: 1}, ''); } catch (e) {}
}
try {
  var RK_GESTURES = ['pointerdown', 'touchstart', 'keydown', 'click'];
  for (var rkg = 0; rkg < RK_GESTURES.length; rkg++) window.addEventListener(RK_GESTURES[rkg], rkArmGuard, true);
} catch (e) {}
function rkPush(view) {
  if (!view || rkView === view) return;
  try { history.pushState({rkView: view}, ''); rkView = view; }   /* 쌓인 뒤에만 화면 이름을 바꾼다 */
  catch (e) {}
}
function rkBack() {
  if (rkBackLock) return;
  rkBackLock = true;
  try { history.back(); } catch (e) { rkBackLock = false; return; }
  setTimeout(function () { rkBackLock = false; }, 700);   /* popstate가 오지 않아도 잠금이 남지 않게 */
}
function rkTopClose(ev) {
  if (ev && ev.preventDefault) ev.preventDefault();
  /* v532 — 대화를 비우면 가사·노래 연결 제안도 함께 지운다(옛 제안이 새 질문을 가로채지 않게) */
  try { rkMusicPend = null; window._rkMusLast = null; window._rkLastUserAsk = ''; window._rkMusAskAt = 0; } catch (eMusRst2) {}
  try { if (listening || recog) stopListening(); } catch (e) {}
  try { stopSpeaking(); } catch (e) {}
  try { finishAiTyping(); } catch (e) {}
  try { resetSpeakButtons(); } catch (e) {}
  /* 키보드 내리기 — 입력칸 | 카드에서 커서를 뺀다 */
  try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) {}
  document.body.classList.remove('typing');
  /* 글쓰기 카드 | 아래 입력창 비우기 */
  var ta = document.getElementById('v-compose-ta');
  if (ta) ta.value = '';
  var bar = document.getElementById('v-input');
  if (bar) bar.value = '';
  /* 대화 말풍선을 모두 지우고 인사 카드만 남긴다 */
  var log = document.getElementById('v-log');
  if (log) {
    var kids = [].slice.call(log.children);
    for (var i = 0; i < kids.length; i++) {
      if (!(kids[i].classList && kids[i].classList.contains('hello'))) log.removeChild(kids[i]);
    }
    /* v785 — 이 이름의 함수가 어디에도 없어 ReferenceError 가 났다(대화 지우기 뒤 처리가 통째로 멈춤).
       없으면 그 줄만 건너뛴다 */
    try { if (typeof restoreHelloBubble === 'function') restoreHelloBubble(log); } catch (eRH0) {}
    log.scrollTop = 0;
  }
  try { rkCcPaint(); } catch (e) {}
  try { rkCcUpdate(); } catch (e) {}
  /* 상세 안내 | 지도 | 시트가 열려 있으면 그것도 닫는다 */
  try {
    closeCallAsk(); closeTonAsk();
    var lcBox = document.getElementById('loc-sheet');
    if (lcBox && !lcBox.hidden) { lcBox.hidden = true; document.body.classList.remove('loc-open'); }
  } catch (e) {}
  try { if (rkView !== 'home') rkBack(); } catch (e) {}
  return false;
}
function rkApplyView(st) {
  rkView = st || 'home';
  var view = document.getElementById('fold-view');
  var menu = document.getElementById('fv-menu');
  var fbody = document.getElementById('fv-body');
  var mview = document.getElementById('map-view');
  if (rkView !== 'panel') rkFoldClose();          /* 섹션 단독 창은 원래 자리로 돌려놓는다 */
  /* v54 — 구난동의서 화면을 떠나면 현장 동의 녹음 | 서명 창 | 선택 팝업을 함께 정리한다 */
  if (rkView !== 'panel') { try { if (window.rkConsentLeave) rkConsentLeave(); } catch (e) {} }
  if (rkView === 'panel' && fbody && !fbody.firstElementChild) rkView = 'menu';   /* 빈 단독 창은 목차로 */
  if (rkView === 'menu') {
    rkMenuShow();                                  /* 목차 창(7개 카드)을 띄운다 */
  } else if (rkView !== 'panel') {
    if (menu) menu.hidden = true;
    if (fbody) fbody.hidden = true;
    if (view) view.hidden = true;
    document.body.classList.remove('fold-open');
  } else {
    if (menu) menu.hidden = true;
    if (fbody) fbody.hidden = false;
  }
  /* 지도 크게 보기 창은 'map' 화면에서만 띄운다 */
  if (mview) mview.hidden = (rkView !== 'map');
  document.body.classList.toggle('map-open', rkView === 'map');
  var more = document.getElementById('more');
  if (more && more.open) more.open = false;        /* 목차는 이제 단독 창으로만 연다 */
  document.body.classList.remove('details-open');
  /* 저장 안내 시트 | 보낼 내용 시트(미니앱)를 상태에 맞춰 닫는다 */
  for (var v in RK_SHEETS) {
    if (v === rkView) continue;
    var sh = document.getElementById(RK_SHEETS[v]);
    if (sh && !sh.hidden) { sh.hidden = true; rkSheetJustClosed = true; }
  }
  if (rkView === 'home' && document.body.classList.contains('chatting')) {
    document.body.classList.remove('chatting', 'typing');
    finishAiTyping();                        /* 대화를 닫으면 써지던 답변도 마저 완성 */
    /* 음성 상담을 열어 둔 채 첫 화면으로 오면 마이크 | 읽던 답변도 함께 멈춘다 */
    try { if (listening || recog) stopListening(); } catch (e) {}
    /* v69(#29475) — 첫 화면으로 돌아오면 (직접 끈 게 아니면) 배경음악을 다시 켠다 */
    try { rkBgmDuck('chat', false); } catch (eB) {}
    try { stopSpeaking(); } catch (e) {}
    var inp = document.getElementById('v-input');
    if (inp) { try { inp.blur(); } catch (e) {} }
    /* 첫 화면으로 돌아오면 숨겨 두었던 인사말 카드를 다시 보여 주고 회전도 재개한다 */
    setTimeout(function () { try { helloFit(); helloStart(); } catch (e) {} }, 30);
  }
}
function rkLeaveIfHome() {
  if (rkLeaving) return;
  /* 방금 폰의 < 로 창(대표번호 문의 | 저장 안내 등)을 닫았으면 앱 밖으로 나가지 않고 여기서 머문다 */
  if (rkSheetJustClosed) { rkSheetJustClosed = false; return; }
  if (document.body.classList.contains('chatting')) return;
  if (document.body.classList.contains('details-open')) return;
  for (var v in RK_SHEETS) {
    var sh = document.getElementById(RK_SHEETS[v]);
    if (sh && !sh.hidden) return;
  }
  rkLeaving = true;
  setTimeout(function () {
    try { history.back(); } catch (e) {}
    setTimeout(function () { rkLeaving = false; }, 600);
  }, 0);
}
var RK_OVERLAYS = [
  {id: 'rk-mode-panel', fn: 'rkModePanelClose'},   /* v538(#66923) — 모드 선택 중앙 팝업 */
  {id: 'dsp-sheet', fn: 'closeDispatchAdmin'},
  {id: 'tr-sheet', fn: 'rkTrClose'},
  {id: 'bf-guide-sheet', fn: 'closeBfGuide'},
  {id: 'guide-sheet', fn: 'closeGuideSheet'},
  {id: 'cctv-sheet', fn: 'rkCctvClose'},            /* v555 — 주변 도로 CCTV 창 */
  {id: 'rk-fb-sheet', fn: 'closeFeedback'},
  {id: 'cam-sheet', fn: 'rkCamClose'},
  {id: 'call-ask', fn: 'closeCallAsk'},
  {id: 'ton-ask', fn: 'closeTonAsk'},
  {id: 'doc-pick-sheet', fn: 'closeDocPick'},
  {id: 'shop-search-sheet', fn: 'closeShopSearch'},
  {id: 'vision-sheet', fn: 'rkVisionCloseSheet'},
  {id: 'rk-camguide-sheet', fn: 'rkCamGuideClose'},
  {id: 'quote-open-sheet', fn: 'closeQuoteOpenAsk'},
  {id: 'qimg-sheet', fn: 'closeQuoteImg'},
  {id: 'sign-sheet', fn: 'closeSignPad'},
  {id: 'sms-to-sheet', fn: 'closeSmsTo'},
  {id: 'navi-sheet', fn: 'closeNavi'},
  {id: 'navi-ask', fn: 'closeNaviAsk'},
  {id: 'fee-send-sheet', fn: 'closeFeeSend'},
  {id: 'voice-fix-sheet', fn: 'closeVoiceFix'},
  {id: 'place-ask', fn: 'closePlaceAsk'},
  {id: 'admin-sheet', fn: 'closeAdminSheet'},
  {id: 'adm-ctr-sheet', fn: 'admCtrClose'},
  {id: 'rk-fleet-sheet', fn: 'closeFleet'},
  {id: 'group-loc-sheet', fn: 'rkGrpClose'},
  {id: 'customer-reg-sheet', fn: 'closeCustReg'},
  {id: 'partner-reg-sheet', fn: 'closePartnerReg'},
  {id: 'prt-benefit-sheet', fn: 'closePrtBenefit'},
  {id: 'loc-sheet', fn: 'rkLocClose'},
  {id: 'rkl-sheet', fn: 'rkLocClose'},
  {id: 'rk-now-sheet', fn: 'rkNowClose'},
  {id: 'install-sheet', fn: 'closeInstallGuide'},
  {id: 'ad-sheet', fn: 'closeAdSheet'},            /* v539 —  광고현황 */
  {id: 'radio-sheet', fn: 'closeRadioSheet'},      /* v539 —  라디오·음악방송 */
  {id: 'photo-menu', fn: 'closePhotoMenu'}
];
function rkOverlayVisible(el) {
  if (!el || el.hidden) return false;
  try {
    if (el.getAttribute && el.getAttribute('aria-hidden') === 'true' && !el.offsetHeight) return false;
    var r = el.getBoundingClientRect();
    if (!r || r.width < 2 || r.height < 2) return false;
    var cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') < 0.05) return false;
    return true;
  } catch (e) { return true; }
}
function rkTopOpenOverlay() {
  var best = null, bestZ = -1;
  for (var i = 0; i < RK_OVERLAYS.length; i++) {
    var o = RK_OVERLAYS[i];
    var el = document.getElementById(o.id);
    if (!rkOverlayVisible(el)) continue;
    var z = 0;
    try { z = parseInt(getComputedStyle(el).zIndex, 10) || 0; } catch (e) { z = 0; }
    if (z >= bestZ) { bestZ = z; best = {el: el, fn: o.fn, id: o.id}; }
  }
  /* v518 — 중앙 사용방법 패널은 그 위에 열린 시트가 없을 때만 닫는다(한 단계씩 복귀) */
  if (best) return best;
  if (document.body.classList.contains('bf-panel-open')) {
    return {el: document.getElementById('below-fold'), fn: 'rkBfCloseTop', id: 'below-fold'};
  }
  return null;
}
function rkBfCloseTop() { try { toggleBelowFold(false, true); } catch (e) {} }
function rkCloseTopOverlay() {
  var ov = rkTopOpenOverlay();
  if (!ov) return false;
  var done = false;
  try {
    if (ov.fn && typeof window[ov.fn] === 'function') { window[ov.fn](); done = true; }
  } catch (e) { done = false; }
  if (!done) {
    /* 닫기 함수가 없거나 실패해도 창만은 확실히 닫는다 */
    try { ov.el.hidden = true; } catch (e2) {}
    try { document.body.classList.remove('cam-open', 'pc-open', 'loc-open', 'map-open', 'kb-open'); } catch (e3) {}
  }
  try { if (rkOverlayVisible(ov.el)) ov.el.hidden = true; } catch (e4) {}
  /* v533 — < 로 닫힌 칸은 히스토리 기록에서도 지운다(칸이 어긋나지 않게) */
  try { if (typeof rkHistForget === 'function') rkHistForget(ov.id); } catch (e5) {}
  /* v533 — 안내 카드에서 [▶ 바로 실행하기]로 연 창을 닫았으면 안내 카드를 그 자리에서 되살린다 */
  try { if (typeof rkBfGuideRestore === 'function') rkBfGuideRestore(); } catch (e6) {}
  return true;
}
function rkOnPopstate(ev) {
  try { window._rkPopAt = Date.now(); } catch (ePop0) {}
  /* v533 —  로 닫으면서 스스로 물린 칸이면 한 번 쉰다(다른 창까지 닫히지 않게) */
  if (typeof rkHistSkipPop !== 'undefined' && rkHistSkipPop > 0) {
    if (rkHistSkipTimer) { try { clearTimeout(rkHistSkipTimer); } catch (eT1) {} rkHistSkipTimer = 0; }
    rkHistSkipPop = 0; rkSheetJustClosed = true; return;
  }
  /* v518 — 열려 있는 시트(팝업)가 있으면 그것 하나만 닫는다. 그 아래 메뉴판은 그대로 남는다(1단계 복귀) */
  /* v537(#66208) — 대화 화면이 떠 있으면 뒤에 남은 메뉴판·안내 카드 칸을 뒤로 돌지 않고
     한 번에 대화를 닫고 첫 화면으로 돌아간다(버튼이 먹통처럼 보이던 문제) */
  try {
    if (rkView === 'chat' && !(ev && ev.state && ev.state.rkView === 'chat') && rkPopDepth < 5) {
      rkPopDepth++;
      rkApplyView('home');
      try { if (document.body.classList.contains('bf-panel-open')) toggleBelowFold(false, true); } catch (eCh1) {}
      rkSheetJustClosed = true;
      return;
    }
    rkPopDepth = 0;
  } catch (eCh0) {}
  try {
    if (typeof rkMapFullExit === 'function' && rkMapFullExit()) { rkSheetJustClosed = true; return; }
  } catch (eMf) {}
  /* v534 — 계산서·동의서 같은 전체화면 섹션(rkView panel·map)이 떠 있으면 폰 < 는 먼저 그 화면을 닫는다.
     (뒤에 메뉴판·안내카드가 남아 있어도 눈에 보이는 것은 섹션이라, 예전에는 popstate 가
      보이지 않는 창을 닫느라 섹션이 그대로 남아 '먹통'처럼 보였다) */
  try {
    var _ovTop = rkTopOpenOverlay();
    var _ovSheet = !!(_ovTop && _ovTop.id !== 'below-fold');
    if (!_ovSheet && (rkView === 'panel' || rkView === 'map')) {
      /* v537(#66208) — 계산서·동의서·FAQ 단독 창을 닫을 때는 히스토리가 기억한 ‘바로 앞 화면’으로
         돌아간다(목차에서 열었으면 목차로, 첫 화면에서 열었으면 첫 화면으로).
         예전에는 무조건 첫 화면으로 튀어, FAQ 화면에서는 한 단계 전(목차)이 아니라 홈으로 나가 버렸다. */
      var _stPrev = (ev && ev.state && ev.state.rkView) ? String(ev.state.rkView) : 'home';
      if (_stPrev === 'panel' || _stPrev === 'map') _stPrev = 'menu';
      rkApplyView(_stPrev);
      rkSheetJustClosed = true;
      return;
    }
  } catch (eSec) {}
  if (!(ev.state && (ev.state.rkPostcode || ev.state.rkBiz || ev.state.rkCc))) {
    if (rkCloseTopOverlay()) {
      rkSheetJustClosed = true;
      /* v533 — 되돌아온 칸이 메뉴판 칸이면, 창이 닫힌 자리에 메뉴판을 다시 펼쳐 둔다(한 단계씩 복귀) */
      try {
        if (ev && ev.state && ev.state.rkBf && !document.body.classList.contains('bf-panel-open')) {
          toggleBelowFold(true, true, true); rkBfPushed = true;
        }
      } catch (eBf3) {}
      return;
    }
  }
  /* v518 — 전체화면 메뉴 팝업(사용방법)이 열려 있으면 폰의 < 는 팝업만 닫는다(앱 종료 방지) */
  if (document.body.classList.contains('bf-panel-open')) {
    try { rkBfPushed = false; } catch (eBf0) {}
    try { toggleBelowFold(false, true); } catch (eBf1) {}
    rkSheetJustClosed = true;
    return;
  }
  /* v518 — 팝업·시트가 이미 닫힌 뒤 남은 칸이면 한 번 쉬고 지나간다 */
  if (ev && ev.state && (ev.state.rkBf || ev.state.rkSheet)) {
    rkBfPushed = false;
    rkSheetJustClosed = true;
    /* v537(#66208) — 그 칸이 가리키는 창이 이미 닫혀 있으면(안내 카드에서 ▶ 로 연 경우 등)
       한 번 쉬고 멈추지 않고 한 칸 더 물러난다. 그래야 폰 < 한 번에 한 단계씩 돌아간다. */
    var _staleId = ev.state.rkSheet ? String(ev.state.rkSheet) : '';
    var _staleEl = _staleId ? document.getElementById(_staleId) : null;
    var _staleOther = (!_staleId && rkTopOpenOverlay());
    if (!_staleOther && (!_staleEl || _staleEl.hidden)) {
      try { history.back(); } catch (eStale) {}
    }
    return;
  }
  if (document.body.classList.contains('cc-on')) { try { rkCcClose(); } catch (eCc) {} return; }
  /* v533 — 안내 카드가 접힌 자리(메뉴판 칸)로 돌아왔으면 메뉴판을 다시 펼친다 */
  if (ev && ev.state && ev.state.rkBf && !document.body.classList.contains('bf-panel-open') && !rkSheetJustClosed) {
    try { toggleBelowFold(true, true, true); rkBfPushed = true; } catch (eBf2) {}
    return;
  }
  /* 주소 검색 창이 열려 있으면 폰의 < 는 그 창만 닫는다 */
  var pcLayer = document.getElementById('postcode-layer');
  if (pcLayer && !pcLayer.hidden && !(ev.state && ev.state.rkPostcode)) {
    pcLayer.hidden = true;
    document.body.classList.remove('pc-open');
    var pcBox = document.getElementById('postcode-embed');
    if (pcBox) pcBox.innerHTML = '';
    pcPushed = false;
    return;
  }
  /* 사업자 입력 패널이 열려 있으면 먼저 패널만 접는다(계산기는 그대로 — 폰의 < 한 번) */
  var bizBar = calcGet('calc-biz-bar');
  if (bizBar && bizBar.open && !(ev.state && ev.state.rkBiz)) {
    rkBizHist = false;                     /* toggle 핸들러가 또 되돌리지 않게 먼저 내린다 */
    rkBizPushed = false;
    bizBar.open = false;
    return;
  }
  var st = (ev.state && ev.state.rkView) ? ev.state.rkView : 'home';
  if (rkBackLock) rkBackLock = false;            /* 화면 버튼으로 이미 닫은 경우 */
  var closing = rkCloseToBase;                   /*  닫기: 목차까지 한 번에 물러나는 중 */
  rkApplyView(st);
  if (closing) {
    if (rkView === 'menu' || rkView === 'panel' || rkView === 'map') { rkBack(); return; }   /* 한 칸 더 물러난다 */
    rkCloseToBase = false;
  }
  if (!ev.state || ev.state.rkBase) rkLeaveIfHome();
}
try { window.addEventListener('popstate', rkOnPopstate); } catch (e) {}
var rkBizHist = false, rkBizPushed = false;
function rkBizPushHist() {
  if (rkBizHist) return;
  rkBizHist = true;
  var framed = false;
  try { framed = window.self !== window.top; } catch (e) { framed = true; }
  if (framed) return;                       /* 미니앱(앱 안)은 앱의 뒤로가기를 방해하지 않는다 */
  try { history.pushState({rkView: rkView, rkBiz: 1}, ''); rkBizPushed = true; }
  catch (e2) { rkBizPushed = false; }
}
function rkBizWithdrawHist() {
  if (!rkBizHist) return;
  rkBizHist = false;
  if (rkBizPushed) { rkBizPushed = false; try { history.back(); } catch (e) {} }
}
function rkBizToggleHandler() {
  var d = calcGet('calc-biz-bar');
  if (!d) return;
  if (d.open) rkBizPushHist();              /* 이미 쌓였으면 무시 */
  else rkBizWithdrawHist();
}
function rkEnterChat(keepHome) {
  helloStop();
  setTimeout(function () { try { rkStageSync(); } catch (e) {} }, 0);
  if (rkView === 'home') rkPush('chat');   /* 첫 화면 → 대화: 뒤로가기 한 번이면 첫 화면으로 복귀 */
  if (!keepHome) document.body.classList.add('chatting');
  /* v69(#29475) — 대화·음성으로 넘어가면 배경음악·사이렌·에어혼을 곧바로 멈춘다 */
  try { rkBgmDuck('chat', true); } catch (e) {}
}
function rkDropChat() {
  try { if (listening || recog) stopListening(); } catch (e) {}
  try { if (typeof stopSpeaking === 'function') stopSpeaking(); } catch (eS) {}
  document.body.classList.remove('chatting', 'kb-open', 'cc-on', 'typing');
  if (rkView === 'chat') {
    rkBack();
    setTimeout(function () {
      try { if (rkView !== 'home' && typeof rkApplyView === 'function') rkApplyView('home'); } catch (eA) {}
    }, 180);
  } else {
    try { if (typeof rkApplyView === 'function') rkApplyView('home'); } catch (eB) {}
  }
}
function rkDropChatIfEmpty() {
  var log = document.getElementById('v-log');
  if (!log) return;
  if (log.querySelector('.bub:not(.ai.hello)')) return;
  rkDropChat();
}
function rkDetailsClick(ev) {
  if (ev && ev.preventDefault) ev.preventDefault();
  var more = document.getElementById('more');
  if (more) more.open = false;                    /* 펼침은 쓰지 않는다(내용은 SEO를 위해 DOM에 그대로) */
  document.body.classList.remove('details-open');
  rkOpenMenu();
  return false;
}
function rkDetailsToggle(el) {
  if (el && el.open) el.open = false;
  document.body.classList.remove('details-open');
}
var foldHome = null;
function rkBindCard(b, sec) {
  b.onclick = function () { rkOpenSection(sec); };
}
function rkMenuBuild() {
  var menu = document.getElementById('fv-menu');
  if (!menu || menu.firstChild) return;
  var secs = document.querySelectorAll('#more .more-body > section.block');
  for (var i = 0; i < secs.length; i++) {
    var det = secs[i].querySelector('details.fold-head');
    if (!det) continue;
    var t = det.querySelector('.fh-title'), s = det.querySelector('.fh-sub');
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'fv-card';
    var tx = document.createElement('span');
    tx.className = 'fvc-tx';
    var sp1 = document.createElement('span');
    sp1.className = 'fvc-t';
    sp1.textContent = t ? t.textContent.replace(/^\s+|\s+$/g, '') : '';
    var sp2 = document.createElement('span');
    sp2.className = 'fvc-s';
    sp2.textContent = s ? s.textContent.replace(/^\s+|\s+$/g, '') : '';
    tx.appendChild(sp1);
    tx.appendChild(sp2);
    var ar = document.createElement('span');
    ar.className = 'fvc-a';
    ar.setAttribute('aria-hidden', 'true');
    ar.textContent = '›';
    b.appendChild(tx);
    b.appendChild(ar);
    rkBindCard(b, secs[i]);
    menu.appendChild(b);
  }
}
function rkMenuShow() {
  var view = document.getElementById('fold-view');
  var menu = document.getElementById('fv-menu');
  var body = document.getElementById('fv-body');
  var title = document.getElementById('fv-title');
  if (!view || !menu) return;
  rkMenuBuild();
  if (body) body.hidden = true;
  menu.hidden = false;
  if (title) title.textContent = ' 상세 안내 | FAQ';
  view.hidden = false;
  document.body.classList.add('fold-open');
  menu.scrollTop = 0;
}
function rkOpenMenu() {
  rkFoldClose();                               /* 열려 있던 섹션 단독 창은 먼저 원래 자리로 */
  rkMenuShow();
  rkPush('menu');
}
function rkOpenSection(sec) {
  if (!sec) return;
  /* v611b(#96825·#96837) — 단독 창(계산기·FAQ·동의서 등)이 대문 아래로 깔리지 않게 대문을 내린다 */
  try { if (window.rkGateHide) window.rkGateHide(); } catch (eGate611) {}
  var view = document.getElementById('fold-view');
  var body = document.getElementById('fv-body');
  var menu = document.getElementById('fv-menu');
  var title = document.getElementById('fv-title');
  if (!view || !body) return;
  /* v54 — 구난동의서 창을 벗어나 다른 창으로 가면 현장 동의 녹음 | 서명 창을 먼저 정리한다 */
  if (sec.id !== 'consent-box') { try { if (window.rkConsentLeave) rkConsentLeave(); } catch (e) {} }
  rkFoldClose();                               /* 이미 열린 단독 창은 먼저 원래 자리로 */
  foldHome = document.createComment('fold-slot');
  sec.parentNode.insertBefore(foldHome, sec);
  while (body.firstChild) body.removeChild(body.firstChild);
  body.appendChild(sec);
  var det = sec.querySelector('details.fold-head');
  if (det) det.open = true;
  var t = det ? det.querySelector('.fh-title') : null;
  if (title) title.textContent = t ? t.textContent.replace(/^\s+|\s+$/g, '') : '';
  if (menu) menu.hidden = true;
  body.hidden = false;
  view.hidden = false;
  /* v655 — 견인요금 계산기 단독 창은 산뜻한 스카이블루로 (다른 안내 창은 그대로) */
  try { view.setAttribute('data-panel', sec.id === 'calc-box' ? 'calc' : (sec.id === 'consent-box' ? 'consent' : '')); } catch (ePnl) {}
  document.body.classList.add('fold-open');
  body.scrollTop = 0;
  rkPush('panel');
}
function rkFoldOpen(sum) {
  var det = sum && sum.parentNode;
  if (!det) return;
  var sec = det;
  while (sec && sec.tagName !== 'SECTION') sec = sec.parentNode;
  if (sec) rkOpenSection(sec);
}
function rkFoldClose() {
  var body = document.getElementById('fv-body');
  if (body && foldHome && foldHome.parentNode) {
    var sec = body.firstElementChild;
    if (sec) {
      foldHome.parentNode.insertBefore(sec, foldHome);
      var det = sec.querySelector('details.fold-head');
      if (det && det.open) det.open = false;   /* 목차로 돌아오면 카드는 접힌 채 */
    }
    foldHome.parentNode.removeChild(foldHome);
    foldHome = null;
  }
  if (body) while (body.firstChild) body.removeChild(body.firstChild);
  return true;
}
(function foldBind() {
  var sums = document.querySelectorAll('.fold-head > summary');
  for (var i = 0; i < sums.length; i++) {
    sums[i].addEventListener('click', function (ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      rkFoldOpen(this);
    });
  }
})();
try {
  window.addEventListener('keydown', function (ev) {
    /* Esc — 열린 창(상세 안내 | 지도 | 대표번호 문의)을 한 단계씩 닫는다 */
    if (ev && ev.key === 'Escape') rkInAppBack();
  });
} catch (e) {}
function rkInAppBack() {
  /* v537(#66208) — 상세 안내 | FAQ 창이 떠 있는데 화면 이름(rkView)이 어긋나 있으면 바로 잡는다.
     (팝업·시트를 닫으며 화면 이름만 홈으로 돌아간 경우, ← 이전으로가 통째로 먹통이 되었다) */
  try {
    var _fv = document.getElementById('fold-view');
    if (_fv && !_fv.hidden && rkView !== 'panel' && rkView !== 'menu' && rkView !== 'map') {
      var _fvm = document.getElementById('fv-menu');
      rkView = (_fvm && !_fvm.hidden) ? 'menu' : 'panel';
    }
  } catch (eFv) {}
  if (rkView === 'panel' || rkView === 'menu' || rkView === 'map') {
    /* v537 — 히스토리 상태와 화면이 맞을 때만 history.back() 을 쓰고,
       어긋나 있거나 popstate가 오지 않으면 화면을 직접 한 단계 돌린다(터치가 먹통이 되지 않게) */
    var _before = rkView;
    var _want = (_before === 'panel') ? 'menu' : 'home';
    var _histView = '';
    try { _histView = String((history.state && history.state.rkView) || ''); } catch (eH0) {}
    if (_histView !== _before) {
      try { history.replaceState({ rkView: _want }, ''); } catch (eH1) {}
      rkApplyView(_want);
      return;
    }
    rkBack();
    setTimeout(function () {
      if (rkView !== _before) return;                 /* popstate로 이미 한 단계 돌아갔다 */
      try { history.replaceState({ rkView: _want }, ''); } catch (eH2) {}
      rkApplyView(_want);
    }, 420);
    return;
  }
  var more = document.getElementById('more');
  if (more && more.open) { more.open = false; return; }
  var ins = document.getElementById('install-sheet');
  if (ins && !ins.hidden && window.closeInstallGuide) { window.closeInstallGuide(); return; }
  var sh = document.getElementById('txt-sheet');
  if (sh && !sh.hidden && window.closeTextSheet) { window.closeTextSheet(); return; }
  var fs = document.getElementById('fee-send-sheet');
  if (fs && !fs.hidden) { closeFeeSend(); return; }
  var ca = document.getElementById('call-ask');
  if (ca && !ca.hidden) { closeCallAsk(); return; }
  var ta = document.getElementById('ton-ask');
  if (ta && !ta.hidden) { closeTonAsk(); return; }
  var ss = document.getElementById('sign-sheet');
  if (ss && !ss.hidden && window.closeSignPad) { closeSignPad(); return; }
  var dps = document.getElementById('doc-pick-sheet');
  if (dps && !dps.hidden && window.closeDocPick) { closeDocPick(); return; }
  var vfx = document.getElementById('voice-fix-sheet');
  if (vfx && !vfx.hidden) { closeVoiceFix(); return; }
  var crs = document.getElementById('customer-reg-sheet');
  if (crs && !crs.hidden) { closeCustReg(); return; }
  var prs = document.getElementById('partner-reg-sheet');
  if (prs && !prs.hidden) { closePartnerReg(); return; }
  var rkls = document.getElementById('rkl-sheet');
  if (rkls && !rkls.hidden) { rkLocHide(); return; }
  var lc = document.getElementById('loc-sheet');
  if (lc && !lc.hidden) { closeLocPicker(); return; }
  if (document.querySelector('.bub .ph-form.full')) { rkPhFullCloseAll(); return; }
  /* ← 이전으로 — 듣던 마이크 | 읽던 답변을 멈추고 첫 화면으로 돌아간다 */
  if (rkView === 'chat') {
    try { if (listening || recog) stopListening(); } catch (e) {}
    try { stopSpeaking(); } catch (e) {}
  }
  if (rkView !== 'home') rkBack();
}
function rkCmdNorm(text) {
  var s = String(text || '').toLowerCase();
  s = s.replace(/[\s.,!?~'"“”‘’·…ㆍ‥\-]+/g, '');
  /* 말머리 | 말끝 군더더기 — '이제', '좀', '빨리', '줘', '주세요' */
  s = s.replace(/^(?:이제|그럼|그러면|아니|자|좀|빨리|얼른|어서|제발|지금|다시|음|어|아|저기)+/, '');
  s = s.replace(/(?:좀|요|줘|줘요|주세요|주십시오|주시죠|주라|주게|주렴|줄래|줄래요|주실래|주실래요|줘라|봐|봐요|라|라고|해줘|해|하자|합시다|하세요|세요)+$/, '');
  return s;
}
var RK_HELP = [
  { k: 'settle', re: /정산|지급\s*완료|결재|세금\s*계산서|청구\s*서|미수금/, guide: 'settle',
    say: '정산은 관리자 창의  정산 탭에서 합니다. 출동·배차 건마다 업체 청구는 공급가와 부가세 십 퍼센트, 기사 지급은 지급액과 수수료를 넣으면 실지급액이 자동으로 계산됩니다. 지급완료 결재를 누르면 기사님 화면에 정산 완료 알림이 뜨고, 기사님께 문자와 메일로 세금계산서 발행을 부탁할 수 있습니다.' },
  { k: 'settleopen', re: /정산\s*열|정산\s*보|정산\s*창|정산\s*탭|결재\s*열|정산\s*화면/, fn: 'rkSettleOpen',
    say: '관리자 창의  정산 탭을 열었습니다. 위에서  업체별 정산(청구)과  기사별 정산(지급)을 고를 수 있어요.' },
  { k: 'drvphoto', re: /기사\s*사진|현장\s*사진|사진\s*연동|사진\s*ERP|ERP\s*사진/, guide: 'drvphoto',
    say: '기사님이 위치공유 링크 화면에서 차량과 현장 사진을 찍어 올리면 렉카연대 서버에 회사코드와 차량번호별로 저장됩니다. 거래처 ERP는 위치 API 응답의 photos 항목으로 썸네일을 받고 원본은 사진 주소로 받아 가며, 사장님 관리자 창의 ERP 조회 결과와 배차내역, 정산 카드에서도 같은 사진을 썸네일로 보고 크게 볼 수 있습니다.' },
  { k: 'mailbank', re: /계좌|이메일|예금주|입금\s*계좌/, guide: 'mailbank',
    say: '출동업체 등록 화면의 출동회원 칸에서 계좌 구분을 사업자 계좌나 일반 계좌로 고르고 은행, 계좌번호, 예금주와 세금계산서 이메일을 넣어 두면, 사장님 정산 탭에서 계좌번호를 원터치로 복사해 바로 입금할 수 있습니다. 계좌와 이메일은 사장님만 보고 검색이나 홍보 화면에는 나가지 않습니다.' },
  { k: 'trroom', re: /번역\s*방|번역\s*상담|상담방|번역\s*톡|통역\s*방|외국인\s*상담|자동\s*번역/, fn: 'rkGrpTrRoom',
    say: '번역방(모임 단체톡 자동 번역) 사용법이에요. 가족·모임 방 화면에서 내 언어(한국어·English·中文·日本語·Tiếng Việt)를 고르고 [ 자동 번역]을 켜 두면, 상대가 보낸 글이 내 언어로 번역돼 원문과 함께 보입니다. [ 말로 보내기]를 누르고 내 언어로 말하면 그대로 방에 전송되고, 각자 폰에서는 각자 언어로 번역돼 보여요. [ 자동 음성]을 켜면 새 글이 올 때마다 내 언어로 읽어 줍니다.' },
  { k: 'chat', re: /단체톡|톡방|채팅|모임.*(톡|대화)|가족.*(톡|대화)/, fn: 'rkGrpChat',
    say: '모임 단체톡방은 가족·모임 위치 창 안에 있어요. 방을 만들거나 초대 링크로 들어오면 [ 모임 단체톡방]이 열리고, [어디쯤이야?]·[출발했어]·[거의 다 왔어]·[도착!] 버튼을 누르거나 짧게 적어 보내면 10초마다 모두에게 보입니다. 글도 방과 똑같이 마지막 활동 24시간 뒤에 자동으로 지워집니다.' },
  { k: 'grpcal', re: /모임원.*전화|회원.*전화|모임.*전화걸|가족.*전화/, fn: 'rkGrpCallList',
    say: '모임원 전화는 방을 만들거나 참여할 때  전화번호(선택)를 넣으면 됩니다. 그러면 모임원 명단에 [ 전화] 버튼이 생기고, 누르면 그 사람에게 바로 전화가 걸려요. 번호를 안 넣은 모임원에게는 버튼이 뜨지 않습니다.' },
  { k: 'group', re: /가족|모임|위치공유|위치공유|약속장소|안심위치/, guide: 'group',
    say: '가족·모임 안심 위치 사용법이에요. 방 이름을 넣고 [ 방 만들기]를 누르면 6자리 코드가 생기고, [ 링크 복사]로 카톡 단톡방에 붙여 보냅니다. 링크를 받은 가족은 이름과 전화번호(선택)를 넣고 [ 위치 공유 켜기]를 누르면 20초마다 지도에 위치가 올라오고, 약속 장소까지 남은 거리와 도착 여부를 보여 드려요.' },
  { k: 'admin', re: /관리자|전국관제|관제|강제제어|강제\s*끄기/, fn: 'openAdminSheet',
    say: '관리자는 앱 맨 아래 [ 렉카연대 관리자]에서 관리자 비밀번호를 한 번 넣으면 열립니다. 안에 사고제보·출동업체·배차내역·ERP·전국관제 다섯 탭이 있어서, 전국 17개 시·도 인원과 관제 지도, 강제 제어까지 한곳에서 바로 쓸 수 있어요.' },
  { k: 'erp', re: /erp|연동|api|위치\s*api/, guide: 'erp',
    say: 'ERP 연동은 물류회사·법인 시스템이 우리 회사 기사 위치를 직접 받아 가는 기능이에요. 관리자 창의 [ ERP] 탭에 있는 주소 한 줄, 겟 방식 locations 주소에 관리자 키와 회사코드를 넣으면 기사 이름·차량번호·위도 경도·수신 시각·출동 상태가 제이슨으로 나옵니다. cURL 과 자바스크립트 예제도 복사할 수 있어요.' },
  { k: 'cam', re: /카메라|사진|촬영|판독|분석/, guide: 'cam',
    say: '카메라 사용법이에요. 카메라 메뉴는 여섯 가지입니다. 카메라 열기는 앱 카메라로 여러 장, 지금 촬영하기는 폰 카메라로 한 장, 갤러리에서 보내기는 이미 찍은 사진을 최대 이십 장, 업체·고객등록은 사업자등록증·자동차등록증을 읽어 자동으로 채우기, 사진 분석·견적 문의는 톤수·렉카 대수·하체작업·예상 수리비 판독, 외국어·부품 사진 번역은 간판·부품 라벨을 한국어로 바꿔 줍니다. 말로도 됩니다. 카메라가 열린 채로 사진 찍어·찰칵·오케이로 찍고, 동영상·카메라로 모드를 바꾸고, 시작·정지로 녹화하고, 분석·찍어서 분석으로 판독하고, 읽어줘로 결과를 듣고, 보내·상황실 보내로 전송합니다. 플래시는 기본 꺼져 있고 플래시 켜·후레쉬 켜·라이트 켜라고 하거나 화면 위 플래시 버튼을 누를 때만 켜지며, 카메라를 닫으면 저절로 꺼집니다. 자세한 것은 카메라 메뉴 맨 아래 카메라 이용 설명서를 보세요.' },
  { k: 'fleet', re: /물류|법인|회사코드|기사\s*관제/, guide: 'fleet',
    say: '법인·물류는 회사 코드와 핀번호로 들어가면 소속 기사 전원의 연락처·차량번호·실시간 위치를 회사 지도와 명단에서 봅니다. 기사별 위치공유 켜기·끄기와 기사 전용 링크 문자도 보낼 수 있어요.' },
  { k: 'cust', re: /내\s*차|차량등록|차\s*등록/, guide: 'cust',
    say: '내 차 등록은 자동차등록증을 카메라로 찍으면 차량번호·차종·소유자·연식이 자동으로 채워집니다. 차량 사면 사진을 칸마다 찍어 두면 정비·폐차·보험 청구에 그대로 쓰고, [내 차 정보 보내기]로 등록증·사진·현재 위치를 한 번에 보낼 수 있어요.' },
  { k: 'partner', re: /업체|입점|광고|사업자등록증/, guide: 'partner',
    say: '업체·고객등록은 사업자등록증 사진 한 장이면 됩니다. 상호·업종·전화번호가 자동으로 채워지고, 등록하면 앱 전국 검색과 레키 추천, 홍보 페이지, 공유 링크까지 자동으로 만들어집니다. 입점비와 관리비는 없습니다.' },
  { k: 'search', re: /업체\s*검색|매장\s*검색|검색/, guide: 'search',
    say: '업체 검색은 업종이나 상호를 넣으면 내 위치에서 가까운 순서로 보여 드리고, 전화 걸기와 길 안내를 바로 누를 수 있습니다.' },
  { k: 'doc', re: /계산서|동의서|요금표|표준요금/, guide: 'doc',
    say: '표준요금계산서와 구난동의서는 [렉카차 전용]에서 만듭니다. 출발지·도착지·차종·거리를 넣으면 국토교통부 표준요금으로 계산하고, 계산서와 동의서를 이미지나 피디에프로 저장해 보낼 수 있습니다.' },
  { k: 'call', re: /전화|출동\s*접수|상담/, guide: 'call',
    say: '전화는 대표번호 1599-4984, 상황실 010-4949-1079, 전문상담 010-8753-4982로 24시간 연결됩니다. "1599-4984로 전화해줘"처럼 말해도 바로 걸 수 있어요.' },
  { k: 'voice', re: /음성|말로|대화|마이크/, guide: 'voice',
    say: '음성대화는 마이크 버튼을 누르고, "나랑 대화하자"라고 하면 끊김 없는 양방향 대화가 됩니다. 모드를 고르면 전체화면에 생활모드 실행중입니다 또는 견인차모드 실행중입니다 라는 대기 자막이 먼저 뜨고, 레키 음성 연결이 끝나 실제로 들리는 순간에만 듣고 있어요 편하게 말씀하세요 로 바뀝니다. 아래 이퀄라이저는 내가 말할 때는 무지개색, 레키가 대답할 때는 오렌지·로즈색으로 움직입니다. 견적·길안내·전화·문자·카메라·창 열기를 말로 시키면 그대로 실행하고, 앱 사용법을 물어도 화면과 함께 설명해 드려요.' },
  { k: 'trans', re: /번역|통역|외국/, guide: 'trans',
    say: '외국어 통역은 "외국인입니다"라고 하거나 외국어로 첫 말을 하면 전체화면 통역 창이 열립니다. 영어·중국어·일본어·베트남어를 말로, 글로, 사진으로 바로 통역해요.' },
  { k: 'loc', re: /실시간\s*위치|기사\s*위치|출동\s*위치/, guide: 'loc',
    say: '실시간 위치는 기사님이 [내 위치 보내기]를 켜면 5초마다 고객님께 위치가 가고, 고객님은 출동 코드나 링크로 기사님 위치와 도착 시간을 지도에서 봅니다.' },
  { k: 'cctv', re: /cctv|씨씨티비|도로\s*(카메라|영상)|교통\s*(카메라|영상)|주변\s*도로|24시간\s*(도로)?\s*(cctv|카메라)/, fn: 'rkCctvGuide',
    say: '24시간 도로 CCTV입니다. 첫 화면의 전국 CCTV 버튼이나 더보기 메뉴판의 24시간 도로 CCTV를 누르면 설명서 팝업이 먼저 뜨고, 바로가기 실행을 누르면 창이 열립니다. 매송 부근 CCTV 열어줘 처럼 지역 이름을 말해도 그 부근 고속도로·국도 CCTV를 가까운 순서로 보여 주고 가장 가까운 영상이 앱 안에서 바로 재생됩니다. 영상은 90초마다 주소를 새로 받아 24시간 끊기지 않게 이어지고, 영상 화면을 누르면 전체화면으로 커집니다. 녹화 시작을 누르면 지금부터의 실시간 영상이 파일로, 촬영을 누르면 지금 화면이 이미지로 폰의 다운로드 폴더에 저장됩니다. 예약 녹화는 5분·10분·15분·30분 중에 고르면 바로 시작되고 시간이 되면 저절로 멈춰 저장하며, 30분은 15분씩 두 조각으로 나뉩니다. 화면이 켜져 있는 동안만 녹화됩니다. 영상 화면을 좌우로 밀면 이전·다음 CCTV로 넘어가고, 영상 끄기를 누르면 재생과 녹화를 즉시 멈추고 플레이어만 닫습니다. 주변 CCTV 지도에서 카메라 핀을 누르면 그 영상이 바로 재생되고, 지도를 끌거나 확대하면 이 지역 CCTV 더 보기 버튼이 빨갛게 떠서 지도 중심 기준 최대 육십 곳까지 다시 불러옵니다. 지도는 일반, 위성, 지형, 교통정보로 바꿔 볼 수 있고, 확대를 누르면 화면 전체로 커지며 복원이나 에스크 키로 원래 크기로 돌아옵니다. 전체화면 영상은 두 손가락으로 최대 사배까지 확대하고 한 손가락으로 옮겨 볼 수 있으며, 더블탭하면 일 배 원위치로 돌아옵니다. 자주 출동하는 거점은 관심 CCTV에 원하는 만큼 담아 번호만 눌러 전환하고, 상황실 멀티뷰로 여러 칸을 동시에 보며 필요 없는 칸은 오른쪽 위 엑스로 바로 빼냅니다. 24시간 연속 분할 녹화는 영상 창 아래에서 30분마다 또는 1시간마다 자동 저장 연속 실행을 누르면 그 주기마다 조각을 보관함에 저장하고 곧바로 이어서 계속 녹화합니다. 저장한 녹화는 창 위 지난 녹화 영상 검색하기 탭에서 날짜와 시간대, 위치 이름으로 찾아 바로 재생하고 파일로 저장하거나 지울 수 있습니다. 보관함은 녹화한 그 기기 안에만 저장되며, 용량이 팔십 퍼센트를 넘으면 가장 오래된 녹화부터 자동으로 정리합니다. 견인차와 물류회사, 보험사는 사진 한 장 무료 입점으로 가입하면 이 관제와 녹화를 입점비 없이 그대로 씁니다.' },
  { k: 'arch', re: /지난\s*녹화|녹화\s*(영상\s*)?검색|녹화\s*보관함|보관함|지난\s*영상|연속\s*녹화|분할\s*녹화/, fn: 'rkCctvGuide',
    say: '지난 녹화 영상 검색은 24시간 도로 CCTV 창 위의 지난 녹화 영상 검색하기 탭에서 합니다. 수동 녹화와 예약 녹화, 24시간 연속 분할 녹화가 날짜와 시작·끝 시각, 위치와 CCTV 이름, 창 번호, 길이, 용량과 함께 그 기기에 저장됩니다. 날짜를 고르고 시간대를 0시부터 24시, 6시부터 12시처럼 고르고, 위치나 CCTV 이름을 적으면 바로 걸러 줍니다. 각 항목에서 바로 재생을 누르면 앱 안에서 재생되고, 파일 저장은 다운로드 폴더로, 삭제는 그 영상 한 건만 지웁니다. 용량이 80퍼센트를 넘으면 가장 오래된 녹화부터 자동으로 정리하고, 전체 포맷 초기화는 확인창을 거쳐 모두 비웁니다. 녹화 영상은 녹화한 그 기기 안에만 저장되고 서버로는 가지 않습니다.' },
  { k: 'rec', re: /예약\s*녹화|타이머\s*녹화|자동\s*녹화|녹화\s*예약|예약\s*촬영/, fn: 'rkCctvGuide',
    say: '예약 녹화는 도로 CCTV 창과 현장 카메라 창 아래에 있습니다. 5분·10분·15분·30분 중 하나를 누르면 바로 녹화가 시작되고, 시간이 되면 저절로 멈춰 폰의 다운로드 폴더에 저장합니다. 30분은 15분씩 두 조각으로 나뉘고, 화면 아래에 남은 시간과 저장 조각 수가 보입니다. 화면이 켜져 있는 동안만 녹화되며, 다른 앱으로 가거나 화면이 꺼지면 브라우저 정책상 중단될 수 있습니다. 같은 시간 버튼을 다시 누르거나 예약 취소·지금 저장을 누르면 그 자리에서 저장하고 멈춥니다.' },
  { k: 'app', re: /우리\s*앱|앱|어플|프로그램|전체|기능|렉카연대|24시|이용방법|사용설명서|설명서/,
    say: '렉카연대 24시 앱 사용법이에요. 맨 아래 [앱 사용방법]을 펼치면 메뉴판이 나오고, 쓰고 싶은 품목을 누르면 핵심 사용방법 카드가 먼저 뜹니다. 카드의 단계 옆 ▶를 누르면 그 화면이 바로 열려요. "카메라 사용법 알려줘", "모임방 어떻게 써?"처럼 말로 물어도 제가 화면과 함께 설명해 드립니다.' }
];
function rkHelpKeyOf(text) {
  var t = String(text == null ? '' : text).toLowerCase().replace(/\s+/g, '');
  if (!t || t.length > 40) return '';
  /* 묻는 말인지 먼저 본다 — 사용법·실행방법·어떻게·알려줘·뭐야·설명 … */
  var ask = /(사용법|사용방법|쓰는법|쓰는방법|실행방법|실행하는법|어떻게|알려|설명|뭐야|뭔가요|무슨|무엇|소개|기능|가이드|도움말|튜토리얼|이용방법|사용설명서|설명서)/.test(t);
  if (!ask) return '';
  var i;
  for (i = 0; i < RK_HELP.length; i++) {
    if (RK_HELP[i].re.test(t)) return RK_HELP[i].k;
  }
  return '';
}
function rkHelpKeyOfCmd(cmd) {
  var t = String(cmd == null ? '' : cmd).toLowerCase().replace(/\s+/g, '');
  if (!t || t.length > 40) return '';
  for (var i = 0; i < RK_HELP.length; i++) {
    if (RK_HELP[i].re.test(t)) return RK_HELP[i].k;
  }
  return '';
}
function rkHelpRun(key, opts) {
  opts = opts || {};
  var h = null, i;
  for (i = 0; i < RK_HELP.length; i++) { if (RK_HELP[i].k === key) { h = RK_HELP[i]; break; } }
  if (!h) h = RK_HELP[RK_HELP.length - 1];
  var text = String(opts.text || h.say || '').trim();
  setTimeout(function () {
    try {
      if (h.fn) {
        if (h.fn === 'openAdminSheet') { window._rkAdminWant = 'obs'; }
        if (typeof window[h.fn] === 'function') { window[h.fn](); return; }
      }
      if (h.guide && window.BF_GUIDE && BF_GUIDE[h.guide] && typeof openBfGuide === 'function') { openBfGuide(h.guide); return; }
      if (h.k === 'app' && typeof openGuideSheet === 'function') { openGuideSheet(); return; }
    } catch (e0) {}
  }, 70);
  if (opts.quiet) return true;
  try {
    var inChat = (typeof rkView !== 'undefined' && rkView !== 'home') || document.body.classList.contains('chatting');
    if (inChat && typeof addBub === 'function') addBub('ai', text);
    else if (typeof setToast === 'function') setToast(text);
  } catch (e1) {}
  try { speak(text); } catch (e2) {}
  try { if (typeof rkRtCapAdd === 'function') rkRtCapAdd(text); } catch (e3) {}
  return true;
}
try { window.RK_HELP = RK_HELP; window.rkHelpKeyOf = rkHelpKeyOf; window.rkHelpKeyOfCmd = rkHelpKeyOfCmd; window.rkHelpRun = rkHelpRun; } catch (eHW) {}
function rkCmdOf(text) {
  var s = rkCmdNorm(text);
  /* v546 — "전화"·"전화 걸기"·"통화"·"다이얼"·"콜" — 묻지 않고 즉시 말로 전화걸기(+번호면 tel:) */
  try {
    var pc0 = rkPhoneIntent(text);
    if (pc0) return 'call:dial' + (pc0.num ? ':' + pc0.num : '');
  } catch (ePh0) {}
  /* v556 — "매송 부근 CCTV 열어줘" · "주변 CCTV 보여줘" — 그 지역(없으면 현위치) 좌표로 CCTV 창을 바로 연다 */
  try {
    var cv0 = rkCctvCmdOf(text);
    if (cv0) return cv0;
  } catch (eCv0) {}
  /* v539 — "광고현황"·"광고 보여줘"·"광고 영상" / "라디오 켜"·"라디오 틀어"·"음악방송"·"라디오 꺼" */
  try {
    var oq = String(text == null ? '' : text).toLowerCase().replace(/\s+/g, '').replace(/[.!?~]/g, '');
    if (oq && oq.length <= 20) {
      if (/^(광고현황|광고현황창|광고현황보기|광고보여|광고보여줘|광고영상|광고영상보여|광고영상보여줘|광고창|광고목록|광고열어|광고열어줘|광고중인업체|광고보기)$/.test(oq)) return 'ads';
      if (/^(라디오켜|라디오켜줘|라디오틀어|라디오틀어줘|라디오시작|라디오재생|음악방송켜|음악방송틀어|음악틀어|음악틀어줘|음악재생)$/.test(oq)) return 'radio:on';
      if (/^(라디오꺼|라디오꺼줘|라디오정지|라디오종료|음악꺼|음악꺼줘|음악방송꺼|라디오그만)$/.test(oq)) return 'radio:off';
      if (/^(라디오|라디오보여|라디오보여줘|라디오창|라디오열어|라디오열어줘|음악방송|음악방송보여줘)$/.test(oq)) return 'radio';
    }
  } catch (eAdCmd) {}
  /* v521 — 앱 기능·사용법을 물으면 그 화면을 띄우고 음성으로 설명한다(인터넷 없이 바로) */
  try {
    var hk0 = rkHelpKeyOf(text);
    if (hk0) return 'help:' + hk0;
  } catch (eHk) {}
  /* v522 — "외국인 연결"·"번역방 열어줘"·"모임방 열어줘"도 묻지 않고 바로 그 화면을 연다 */
  try {
    var ot9 = String(text == null ? '' : text).toLowerCase().replace(/\s+/g, '');
    if (ot9 && ot9.length <= 24) {
      if (/^(외국인|외국사람|외국손님|외국분|외국고객)(연결|통역|불러|불러줘|연결해|연결해줘|불러와|통역해)$/.test(ot9)) return 'help:trans';
      if (/^(번역방|번역상담방|상담방|통역방)(열어|켜|보여|띄워|열자|가자|열어줘|켜줘|보여줘)$/.test(ot9)) return 'help:trroom';
    }
  } catch (eOt9) {}
  /* v521 — "단체톡방 열어줘"·"모임원 전화 보여줘"처럼 말하면 묻지 않고 바로 그 화면을 연다 */
  try {
    var ot = String(text == null ? '' : text).toLowerCase().replace(/\s+/g, '');
    if (ot && ot.length <= 24 && /(열어|켜|보여|띄워|열자|가자|연결|시작)/.test(ot)) {
      if (/번역방|번역상담|상담방|통역방|자동번역/.test(ot)) return 'help:trroom';
      if (/단체톡|톡방|채팅|번역톡/.test(ot)) return 'help:chat';
      if (/(모임원|회원|가족)[^\n]{0,4}전화|전화걸기|전화목록/.test(ot)) return 'help:grpcal';
      if (/모임방|가족방|단체방|모임창|위치방|안심위치/.test(ot)) return 'help:group';
      if (/정산|지급\s*완료|결재|미수금/.test(ot)) return (/정산(만|탭|창|화면)|정산\s*(열|보|띄|켜)/.test(ot) ? 'help:settleopen' : 'help:settle');
      if (/외국인|통역|번역/.test(ot)) return 'help:trans';
    }
  } catch (eOpen) {}
  if (!s || s.length > 24) return '';
  /* ① 처음으로 | 홈으로 | 메인으로 | 첫화면 이동 — 첫 화면(홈)으로
     v74 — '첫화면 이동'·'첫 화면으로 이동'처럼 '이동'이 붙은 말도 알아듣는다 */
  if (/^(?:처음|처음부터|처음화면|첫화면|첫화면을|첫하면|첫하명|첫하년|첫하묜|첫화명|첫화연|첫화먼|차화면|차화명|차하면|차타면|첫타면|첫타명|초기화면|초기화|초기화해|초기상태|리셋|리셋해|초기|첫페이지|홈|홈화면|홈페이지|메인|메인화면|메인화명|메인화면이|메인하면|메인하명|메인화연)(?:으로|로|화면으로|페이지로)?(?:가기|가|가자|이동|이동해|이동해줘|이동하기|이동시키|이동시켜|전환|전환해|전환해줘|전환하기|전환시켜|전화|옮겨|옮기|돌아가기|돌아가|돌려|보내|열어|해줘|해|하면|하명|하니|하믄|할래|할게|주세요)?$/.test(s)) return 'home';
  /* ①-1 v74 — 전체닫기 | 모두 닫기 | 다 닫아 | 전부 닫아 — 열린 창·답변 카드까지 한 번에 닫고 첫 화면 */
  if (/^(?:전체|전부|모두|모든|다|싹|한번에)(?:창|창들|팝업|팝업창|모달|시트|패널|안내창|화면)?(?:좀|빨리|얼른|다|전부|모두|싹|그냥|한번에)?(?:닫으세요|닫아라|닫아|닫어|닫기|닫을|닫자|닫)$/.test(s)) return 'closeall';
  /* ② 이전 단계 | 이전으로 | 뒤로 | 뒤로 가기 — 한 화면(한 단계) 뒤로
     v75 — 음성인식이 '이전'을 비틀어 적어도('이전하면'·'이전하명'·'이전화면'·'이전화명'·
     '이전에'·'이전으로가') 검색으로 새지 않고 그대로 한 단계 돌아간다(사장님 제보). */
  if (/^(?:이전\s*하(?:면|명|년|묜|몀|무|먼)|이전\s*화(?:면|명|연|먼)|이전\s*에|이전\s*으로\s*가|이전\s*으로\s*가기|이전\s*화면\s*으로|이전\s*단계(?:로|로\s*가)?|이전\s*화면(?:으로|로)?)$/.test(s)) return 'back';
  if (/^(?:한|한칸|한단계|한걸음)?(?:이전|뒤|뒤로)(?:로|으로|단계|모드|화면|페이지|창|칸|걸음)?(?:로|으로|가기|가|돌아가기|돌아가|돌려|보내)?$/.test(s)) return 'back';
  /* ②-1 v74 — 창닫기 | 창 닫기 | 팝업 닫기 — 창을 닫되, 닫을 창이 없으면 첫 화면으로 */
  if (/^(?:그|이|저|현재|열린|열려있는|떠있는|뜬)?(?:창|창들|팝업|팝업창|모달|시트|패널|안내창)(?:좀|빨리|그냥|다)?(?:닫으세요|닫아라|닫아|닫어|닫기|닫을|닫자|닫)$/.test(s)) return 'closewin';
  /* ③ 닫아 줘 | 창 닫아 줘 | 팝업 닫아 줘 | 창닫아줘 — '창'은 앞에 붙은 목적어일 때만 */
  if (/^(?:이|그|요|저|현재|열린|열려있는|떠있는|뜬|모든|전체)?(?:창|팝업|팝업창|화면|모달|시트|패널|안내창|확인창|알림창|질문창|창들)?(?:좀|빨리|얼른|다|전부|모두|싹|그냥|하나|만)?(?:닫으세요|닫아라|닫아|닫어|닫기|닫을|닫자|닫는|닫습니다|닫)$/.test(s)) return 'close';
  /* ③-2 v520 — "말로 알려줘"·"읽어 줘"·"내용 알려줘"·"뭔지 알려줘"·"결과 알려줘"·"설명해 줘"·
     "무슨 내용이야"·"뭐라고 나왔어" — 방금 사진 분석 결과를 소리로 읽어 준다. */
  /* rkCmdNorm 이 말끝의 '줘·해줘·주세요'를 떼어 내므로 '설명해줘 → 설명', '읽어줘 → 읽어' 로 들어온다 */
  if (/^(?:이거|그거|방금|지금|사진|분석|결과|내용|뭔지|그|좀|말로|소리로|소리내|소리내서|음성으로)*(?:알려|읽어|읽어봐|들려|말해|이야기해)$/.test(s)
      || /^(?:내용|결과|사진|분석|뭔지|그거|이거|방금|앞|위)?(?:알려|읽어|들려|말해|설명)$/.test(s)
      || /^(?:설명|설명좀|읽기|읽어주기|말로|소리로|소리내|소리내서|음성으로)$/.test(s)
      || /^(?:무슨내용|무슨내용이야|무슨내용이냐|뭐라고나왔|뭐라고나왔어|뭐나왔어|뭔내용이야|어떻게나왔어|결과가뭐야|결과뭐야|내용이뭐야|이게뭔지|뭔지알려|무슨말이야|무슨소리야|뭐라는거야|뭐라고하는거야)$/.test(s)) {
    return 'visionread';
  }
  /* ④ 그만 | 취소 — 말한 전체가 이 한 마디일 때만. v519 — 말로 대화하는 중이면 창을 닫지 않고 대화를 끝낸다 */
  if (/^(?:그만|취소|됐어|됐다|이제그만|그만둬|그만할래)$/.test(s)) {
    try { if (rkHfOn || (typeof rkRtActive !== 'undefined' && rkRtActive)) return 'endtalk'; } catch (eEnd0) {}
    return 'close';
  }
  return '';
}
function rkShown(id) {
  var el = document.getElementById(id);
  return !!(el && !el.hidden);
}
function rkCloseWindowsNow(noHist) {
  var closed = false;
  try { if (rkShown('vision-sheet')) { if (typeof closeVisionSheet === 'function') closeVisionSheet(); else document.getElementById('vision-sheet').hidden = true; closed = true; } } catch (e0) {}
  try {
    if (rkShown('postcode-layer')) {
      document.getElementById('postcode-layer').hidden = true;
      document.body.classList.remove('pc-open');
      var pe = document.getElementById('postcode-embed');
      if (pe) pe.innerHTML = '';
      closed = true;
    }
  } catch (e) {}
  try {
    var bz = calcGet('calc-biz-bar');
    if (bz && bz.open) { rkBizHist = false; rkBizPushed = false; bz.open = false; closed = true; }
  } catch (e) {}
  try { if (rkShown('place-ask')) { closePlaceAsk(); closed = true; } } catch (e) {}
  try { if (rkShown('ton-ask')) { closeTonAsk(); closed = true; } } catch (e) {}
  try { if (rkShown('call-ask')) { closeCallAsk(); closed = true; } } catch (e) {}
  try { if (rkShown('navi-ask')) { closeNaviAsk(); closed = true; } } catch (e) {}
  try { if (rkShown('navi-sheet')) { closeNavi(); closed = true; } } catch (e) {}
  try { if (rkShown('fee-send-sheet')) { closeFeeSend(); closed = true; } } catch (e) {}
  try { if (rkShown('sms-to-sheet')) { closeSmsTo(); closed = true; } } catch (e) {}
  try { if (rkShown('qimg-sheet')) { closeQuoteImg(); closed = true; } } catch (e) {}
  try { if (rkShown('sign-sheet') && window.closeSignPad) { closeSignPad(); closed = true; } } catch (e) {}
  try { if (rkShown('doc-pick-sheet') && window.closeDocPick) { closeDocPick(); closed = true; } } catch (e) {}
  try { if (rkShown('quote-open-sheet')) { closeQuoteOpenAsk(); closed = true; } } catch (e) {}
  try { if (rkShown('voice-fix-sheet')) { closeVoiceFix(); closed = true; } } catch (e) {}
  try { if (rkShown('customer-reg-sheet')) { closeCustReg(); closed = true; } } catch (e) {}
  try { if (rkShown('partner-reg-sheet')) { closePartnerReg(); closed = true; } } catch (e) {}
  try {
    if (rkShown('txt-sheet')) {
      if (window.closeTextSheet) window.closeTextSheet(); else document.getElementById('txt-sheet').hidden = true;
      closed = true;
    }
  } catch (e) {}
  try {
    if (rkShown('install-sheet')) {
      if (window.closeInstallGuide) window.closeInstallGuide(); else document.getElementById('install-sheet').hidden = true;
      closed = true;
    }
  } catch (e) {}
  try { if (rkShown('loc-sheet')) { closeLocPicker(); closed = true; } } catch (e) {}
  try { if (rkShown('rkl-sheet')) { rkLocHide(); closed = true; } } catch (e) {}
  /* v539 —  광고현황 ·  라디오 창도 '닫아'·'전체 닫기'·홈으로에서 함께 닫는다 */
  try { if (rkShown('ad-sheet')) { closeAdSheet(); closed = true; } } catch (eAdC) {}
  try { if (rkShown('radio-sheet')) { closeRadioSheet(); closed = true; } } catch (eRdC) {}
  try { if (rkShown('rk-now-sheet')) { rkNowClose(); closed = true; } } catch (e) {}
  try { if (rkCamIsOpen()) { rkCamClose(); closed = true; } } catch (e) {}
  try {
    var ofs = document.querySelectorAll('.bub .ph-form.full, .bub .ph-form.open');
    if (ofs.length) {
      try { rkPhFullCloseAll(); } catch (e2) {}
      for (var oi = 0; oi < ofs.length; oi++) {
        var ob = ofs[oi].querySelector('.pf-body');
        if (ob) ob.hidden = true;
        ofs[oi].classList.remove('open');
        var ot = ofs[oi].querySelector('.pf-toggle');
        if (ot) ot.setAttribute('aria-expanded', 'false');
      }
      closed = true;
    }
  } catch (e) {}
  try { var cvb = document.querySelector('.phvoice-banner'); if (cvb && !cvb.hidden) { cvb.hidden = true; closed = true; } } catch (e) {}
  /* 상세 안내 | FAQ 목차·섹션 | 지도 크게 보기 — 화면(히스토리) 하나 */
  try {
    if (rkView === 'menu' || rkView === 'panel' || rkView === 'map') {
      closed = true;
      if (noHist) { rkCloseToBase = false; }
      else { rkCloseToBase = true; rkBack(); }
    }
  } catch (e) {}
  return closed;
}
function rkGoFirstScreen() {
  try { rkCloseWindowsNow(true); } catch (e) {}
  try { rkFoldClose(); } catch (e) {}
  try {
    var fv = document.getElementById('fold-view'); if (fv) fv.hidden = true;
    var fm = document.getElementById('fv-menu'); if (fm) fm.hidden = true;
    var fb = document.getElementById('fv-body'); if (fb) fb.hidden = true;
    var mv = document.getElementById('map-view'); if (mv) mv.hidden = true;
    document.body.classList.remove('fold-open', 'map-open', 'details-open', 'pc-open', 'loc-open');
  } catch (e) {}
  try { if (listening || recog) stopListening(); } catch (e) {}
  try { stopSpeaking(); } catch (e) {}
  try { finishAiTyping(); } catch (e) {}
  try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) {}
  rkView = 'home';
  try { rkApplyView('home'); } catch (e) {}
  rkView = 'home';
  /* 지금 히스토리 칸을 '첫 화면'으로 바꿔 둔다 — 폰의 < 가 엉뚱한 창을 다시 열지 않게 */
  try { history.replaceState({rkView: 'home', rkBase: 1}, ''); } catch (e) {}
}
function rkTvRestore() {
  try { rkStageHold = false; } catch (eH) {}      /* v75 — 첫 화면 복귀: 다시 켤 수 있게 풀어 둔다 */
  try { rkBgm.userOff = false; } catch (eH2) {}
  try { rkTvForceShow = false; } catch (e0) {}
  try { if (typeof rkStageSync === 'function') rkStageSync(); } catch (e1) {}
  try {
    if (rkTv.mode !== 'tv') rkTvSet('tv');
    else rkTvPlay();
  } catch (e2) {}
  try { if (!rkBgm.off) rkBgmPlay((RK_TV_SCENES[rkTv.i] || {}).bgm || 'heavy', false); } catch (e3) {}
  try { rkHazKick(); } catch (e4) {}
}
var rkStageHold = false;
function rkFirstScreenOn() {
  try {
    if (rkView !== 'home') return false;
    var b = document.body.classList;
    if (b.contains('chatting') || b.contains('details-open') || b.contains('fold-open') ||
        b.contains('map-open') || b.contains('pc-open') || b.contains('loc-open') ||
        b.contains('cc-on') || b.contains('stage-off') || b.contains('typing') ||
        b.contains('kb-open')) return false;
    var ds = document.querySelectorAll('[role="dialog"]'), i;
    for (i = 0; i < ds.length; i++) {
      var d = ds[i];
      if (!d || d.hidden) continue;
      try { if (d.getClientRects().length) return false; } catch (eR) {}
    }
    try { if (typeof rkCamIsOpen === 'function' && rkCamIsOpen()) return false; } catch (eC) {}
    return true;
  } catch (e) { return false; }
}
function rkStagePauseAll() {
  if (rkStageHold) return;
  rkStageHold = true;
  try { rkSirenHalt(); rkHornHalt(); } catch (e0) {}
  var vs = rkTvLayers(), i;
  for (i = 0; i < vs.length; i++) { try { if (vs[i] && !vs[i].paused) vs[i].pause(); } catch (e1) {} }
  var as = [];
  try { rkBgmSync(); as = (rkBgm.els && rkBgm.els.length) ? rkBgm.els : rkBgmEls(); } catch (e2) { as = []; }
  for (i = 0; i < as.length; i++) {
    (function (a) {
      if (!a) return;
      try { if (a.__rkFade) { clearInterval(a.__rkFade); a.__rkFade = null; } } catch (e3) {}
      try { if (!a.paused) a.pause(); } catch (e4) {}
      try { a.volume = 0; } catch (e5) {}
    })(as[i]);
  }
}
function rkStageResumeAll() {
  if (!rkStageHold) return;
  rkStageHold = false;
  try { rkBgm.userOff = false; } catch (eU0) {}   /* 첫 화면으로 완전히 돌아오면 다시 켠다 */
  /* 창이 스스로 닫히며 남긴 대화(4) | 창(8) 비트는 걷는다 — 읽기(2)·녹화(1) 비트는 그대로 */
  try { rkBgm.duck = rkBgm.duck & 3; } catch (eD) {}
  try { if (rkTv.mode === 'tv') { var v = rkTvVideo(); if (v && v.paused) rkTvPlay(); } } catch (e0) {}
  try { if (!rkBgm.off && !rkBgm.duck) rkBgmPlay((RK_TV_SCENES[rkTv.i] || {}).bgm || 'heavy', true); } catch (e1) {}
  try { rkHazKick(); } catch (e2) {}
}
function rkStageGate() {
  var on = rkFirstScreenOn();
  if (!on && !rkStageHold) rkStagePauseAll();
  else if (on && rkStageHold) rkStageResumeAll();
}
function rkAudioKill() {
  try { rkBgm.userOff = true; } catch (e0) {}
  try { rkSirenHalt(); rkHornHalt(); } catch (e1) {}
  var as = [];
  try { rkBgmSync(); as = (rkBgm.els && rkBgm.els.length) ? rkBgm.els : rkBgmEls(); } catch (e2) { as = []; }
  for (var i = 0; i < as.length; i++) {
    (function (a) {
      if (!a) return;
      try { if (a.__rkFade) { clearInterval(a.__rkFade); a.__rkFade = null; } } catch (e3) {}
      try { if (!a.paused) a.pause(); } catch (e4) {}
      try { a.volume = 0; } catch (e5) {}
    })(as[i]);
  }
}
function rkAudioOn() { try { rkBgm.userOff = false; } catch (e) {} }
try {
  var RKAudKeep = function (t) {
    try { return !!(t && t.closest && t.closest('#tv-frame')); } catch (e) { return false; }
  };
  var rkAudKillEv = function (ev) {
    try { if (RKAudKeep(ev && ev.target)) return; } catch (e) {}
    try { rkAudioKill(); } catch (e2) {}
  };
  var RK_AUD_EV = ['pointerdown', 'touchstart', 'click', 'keydown'];
  for (var rkAe = 0; rkAe < RK_AUD_EV.length; rkAe++) window.addEventListener(RK_AUD_EV[rkAe], rkAudKillEv, true);
} catch (eAud) {}
function rkHomeReset() {
  /* v532 — 대화를 비우면 가사·노래 연결 제안도 함께 지운다(옛 제안이 새 질문을 가로채지 않게) */
  try { rkMusicPend = null; window._rkMusLast = null; window._rkLastUserAsk = ''; window._rkMusAskAt = 0; } catch (eMusRst) {}
  /* ① 크게 보기(전체화면)부터 해제 —  없이도 원래 화면으로 */
  try { if (typeof rkTvZoomOn === 'function' && rkTvZoomOn()) rkTvExpandTo(false); } catch (e0) {}
  /* ② 듣기·읽기·타이핑을 멈추고 입력칸의 커서를 뺀다 */
  try { if (listening || recog) stopListening(); } catch (e1) {}
  try { stopSpeaking(); } catch (e2) {}
  try { finishAiTyping(); } catch (e3) {}
  try { resetSpeakButtons(); } catch (e4) {}
  try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e5) {}
  try { document.body.classList.remove('typing'); } catch (e6) {}
  try { var ta0 = document.getElementById('v-compose-ta'); if (ta0) ta0.value = ''; } catch (e7) {}
  try { var in0 = document.getElementById('v-input'); if (in0) in0.value = ''; } catch (e8) {}
  /* ③ 카메라·사진·등록·요금계산서·구난동의서·이용기록·피드백 같은 창과 시트를 한 번에 닫는다
     (히스토리를 되감지 않는 noHist 로 — 앱 밖으로 나가지 않는다) */
  try { rkCloseWindowsNow(true); } catch (e9) {}
  try { closeCallAsk(); closeTonAsk(); } catch (e10) {}
  try {
    var lcBox = document.getElementById('loc-sheet');
    if (lcBox && !lcBox.hidden) { lcBox.hidden = true; document.body.classList.remove('loc-open'); }
  } catch (e11) {}
  /* ④ 답변 카드·말풍선·질문 칩을 모두 걷고 인사 카드만 남긴다 */
  try {
    var log0 = document.getElementById('v-log');
    if (log0) {
      var kids0 = [].slice.call(log0.children);
      for (var i0 = 0; i0 < kids0.length; i0++) {
        if (!(kids0[i0].classList && kids0[i0].classList.contains('hello'))) log0.removeChild(kids0[i0]);
      }
      try { if (typeof restoreHelloBubble === 'function') restoreHelloBubble(log0); } catch (eRH1) {}
      log0.scrollTop = 0;
    }
  } catch (e12) {}
  try { rkCcPaint(); } catch (e13) {}
  try { rkCcUpdate(); } catch (e14) {}
  /* ⑤ 화면(히스토리)을 첫 화면으로 — 앱 밖으로 나가지 않는다 */
  try { rkGoFirstScreen(); } catch (e15) {}
  try { rkCtxClear(); } catch (eCtx0) {}          /* v80 — 초기화·첫화면에서 대화 맥락도 비운다 */
  try { awaiting = ''; } catch (e16) {}
  try { window._lastDetail = null; lastDetail = null; } catch (e17) {}
  /* ⑥ TV 영상·배경음악 복구 */
  try { rkTvRestore(); } catch (e18) {}
  /* ⑦ v75 — 직전 견적·목적지 맥락을 비운다(첫 화면으로 완전히 돌아왔을 때만) */
  try {
    rkQuoteCtx = null;
    window._lastQuoteTier = 0;
    window._lastQuoteCtx = null;
    RKDIST_PREFIX = ''; RKDIST_TARGET = null; RKDIST_ROUTE = '';
    lastNavTarget = null; NAV_DEST = null;
    try { rkNaviWaitUntil = 0; } catch (eNW) {}
  } catch (eCtx) {}
}
function rkNavCmdOf(text) {
  var k = rkCmdOf(text);
  return (k === 'home' || k === 'closeall' || k === 'back' || k === 'closewin') ? k : '';
}
function rkCmdRun(kind) {
  /* v556 — "매송 부근 CCTV 열어줘" — 지역 이름을 좌표로 바꿔 CCTV 창을 열고 가장 가까운 영상을 바로 재생 */
  if (String(kind).indexOf('cctv:') === 0) {
    var cq = String(kind).slice(5);
    /* v579 — 요청한 지도 레이어(교통정보·위성·지형)를 같이 받는다 */
    var clay = '';
    var mly = cq.match(/\|layer:([a-z]+)$/);
    if (mly) { clay = mly[1]; cq = cq.slice(0, mly.index); }
    if (cq.indexOf('place:') === 0) cq = cq.slice(6);
    var layTx = (clay === 'traffic') ? '교통정보 지도' : (clay === 'sat' ? '위성 지도' : (clay === 'terrain' ? '지형 지도' : ''));
    if (!cq || cq === 'open') {
      try { rkCmapLayerLater(clay); rkCctvOpen({}); } catch (eCv1) {}
      try { setToast('주변 도로 CCTV' + (layTx ? ' · ' + layTx : '') + '를 열었습니다 — 가장 가까운 영상이 바로 재생됩니다.'); } catch (eCv2) {}
      try { speak('내 주변 도로 CCTV' + (layTx ? '와 ' + layTx : '') + '를 열었습니다. 가장 가까운 영상이 바로 재생되고, 녹화와 이미지 저장도 됩니다.'); } catch (eCv3) {}
    } else {
      try { rkCmapLayerLater(clay); rkCctvOpen({ place: cq }); } catch (eCv4) {}
      try { setToast('‘' + cq + '’ 부근 도로 CCTV' + (layTx ? ' · ' + layTx : '') + '를 찾고 있습니다.'); } catch (eCv5) {}
      try { speak('네, ' + cq + ' 부근 도로 CCTV' + (layTx ? '를 ' + layTx + '로' : '를') + ' 찾아서 열겠습니다.'); } catch (eCv6) {}
    }
    return;
  }
  /* v546 — 전화 의도는 묻지 않고 바로 말로 전화걸기 화면(+번호면 tel:) */
  if (String(kind).indexOf('call:dial') === 0) {
    var pnum = String(kind).split(':')[2] || '';
    try { rkPhoneAskGo(pnum); } catch (ePD) {}
    return;
  }
  /* v519 — "그만"은 말로 대화하는 중이면 창 닫기가 아니라 대화 종료(대기 · 터치해서 실행으로) */
  if (kind === 'endtalk') { try { rkTalkHangUp(); } catch (eTkEnd) {} return; }
  /* v520 — "말로 알려줘"·"읽어 줘" — 방금 사진 분석 결과를 소리로 읽는다 */
  if (kind === 'visionread') { try { rkVisionReadAloud(); } catch (eVR) {} return; }
  /* v539 —  광고현황 /  라디오·음악방송 */
  if (kind === 'ads') {
    try { openAdSheet('voice'); } catch (eAd) {}
    try { setToast(' 광고현황 — 업체를 누르면 맨 위 영상이 그 업체 광고로 바뀝니다.'); } catch (eAd2) {}
    try { speak('광고현황을 열었습니다. 업체를 누르면 맨 위 영상이 그 업체 광고 영상으로 바뀝니다.'); } catch (eAd3) {}
    return;
  }
  if (kind === 'radio' || kind === 'radio:on' || kind === 'radio:off') {
    if (kind === 'radio:off') {
      try { rkRadStop(); } catch (eRd0) {}
      return;
    }
    try { openRadioSheet('voice'); } catch (eRd1) {}
    if (kind === 'radio:on') {
      try { rkRadPlay(RK_RAD_STATIONS[0].id); } catch (eRd2) {}
      return;                      /* 라디오 소리와 레키 목소리가 겹치지 않게 말로는 안내하지 않는다 */
    }
    try { speak('라디오·음악방송을 열었습니다. 방송을 누르면 바로 재생됩니다.'); } catch (eRd3) {}
    return;
  }
  /* v521 — 앱 기능·사용법 설명 (help:키) — 그 기능 화면을 띄우고 말로 설명한다 */
  if (String(kind).indexOf('help:') === 0) {
    try { rkHelpRun(String(kind).slice(5), {}); } catch (eHelp) {}
    return;
  }
  var closed = false;
  try { closed = rkCloseWindowsNow(false); } catch (e) {}
  var msg = '네, 창을 닫았습니다!';
  var inChatNow = (rkView !== 'home') || document.body.classList.contains('chatting');
  var toFirst = (kind === 'home' || kind === 'closeall');
  if (kind === 'closewin') {
    msg = '네, 창을 닫았습니다!';
    if (!closed && inChatNow) toFirst = true;
  }
  if (kind === 'back') {
    msg = '네, 이전 화면으로 돌아갔습니다!';
    if (!closed && inChatNow) toFirst = true;
  }
  if (kind === 'home' || kind === 'closeall') {
    msg = (kind === 'closeall') ? '네, 모두 닫고 처음 화면으로 돌아왔습니다!' : '네, 처음 화면으로 돌아왔습니다!';
    try { rkHomeReset(); } catch (eH0) {}
    try { rkDropChat(); } catch (eD0) {}
  } else if (toFirst) {
    try { rkDropChat(); } catch (eD1) {}
    try { rkGoFirstScreen(); } catch (e) {}
    try { rkTvRestore(); } catch (eT) {}
  }
  try { if (typeof rkRtCapAdd === 'function') rkRtCapAdd(msg); } catch (eCapCmd) {}
  try {
    if (toFirst || rkView === 'home' || !document.body.classList.contains('chatting')) {
      window._rkRtKeepHome = true;
    }
  } catch (eKh0) {}
  /* 첫 화면으로 돌아갔을 때는 addBub을 부르지 않아 다시 대화창이 열리지 않게 한다 */
  if (toFirst || !inChatNow || rkView === 'home') { try { setToast(msg); } catch (e) {} }
  else { try { addBub('ai', msg); } catch (e) { try { setToast(msg); } catch (e2) {} } }
  setTimeout(function () {
    try { if (rkView === 'home') setToast(msg); } catch (e) {}
  }, 420);
  try { stopSpeaking(); speak(msg); } catch (e) {}
}
function openCallAsk(ev) {
  if (ev && ev.preventDefault) ev.preventDefault();
  var box = document.getElementById('call-ask');
  if (!box) return true;                       /* 창이 없으면 평소대로 대표번호 연결 */
  box.hidden = false;
  try { box.querySelector('.ca-yes').focus({preventScroll: true}); } catch (e) {}
  return false;
}
function closeCallAsk() {
  var box = document.getElementById('call-ask');
  if (!box || box.hidden) return;
  box.hidden = true;
  var main = document.getElementById('main-call');
  if (main) { try { main.focus({preventScroll: true}); } catch (e) {} }
  /* v533 — 안내 카드에서 바로 실행해 연 전화 창을 답으면 안내 카드로 한 단계 복귀 */
  try { if (typeof rkBfGuideRestore === 'function') rkBfGuideRestore(); } catch (eR) {}
}
function callAskPick() {
  var box = document.getElementById('call-ask');
  if (box) box.hidden = true;
}
var rkTonAskText = '', rkTonSec = 0;
function askTonQ(text, name) {
  var box = document.getElementById('ton-ask');
  rkTonAskText = String(text || '');
  var sub = document.getElementById('ton-ask-sub');
  if (sub) sub.textContent = (name ? name + ' · ' : '') + '정확한 요금 안내를 위해 공차 톤수를 선택해 주세요.';
  if (!box) return;
  box.hidden = false;
}
function closeTonAsk() {
  var box = document.getElementById('ton-ask');
  if (!box || box.hidden) return;
  box.hidden = true;
}
function tonAskPick(sec) {
  var s = parseInt(sec, 10);
  closeTonAsk();
  if (!(s >= 1 && s <= 5)) return;
  var t = rkTonAskText;
  rkTonAskText = '';
  if (!t) return;
  rkTonSec = s;          /* respond가 이번 한 번만 쓰는 강제 구간 */
  rkTonPickedSec = s;    /* 이번 답변의 근거 문구('공차중량 기준 N구간')에 쓴다 */
  finishAiTyping();
  respond(t);            /* 원래 질문(견인 | 구난 | 거리 등) 그대로 + 고른 톤수로 바로 안내 */
}
function rkCloseAll() {
  if (rkView !== 'menu' && rkView !== 'panel' && rkView !== 'map') { rkInAppBack(); return; }
  rkCloseToBase = true;
  rkBack();
}
function mapQuery(q) { return String(q || '').replace(/^\s+|\s+$/g, '') || '내 주변'; }
function mapEmbedUrl(q, zoom, lat, lng) {
  var la = parseFloat(lat), lo = parseFloat(lng);
  if (!isFinite(la) || !isFinite(lo)) {
    try { la = parseFloat(lastLat); lo = parseFloat(lastLng); } catch (e) { la = lo = NaN; }
  }
  if (isFinite(la) && isFinite(lo)) {
    var d = zoom >= 16 ? 0.004 : (zoom >= 15 ? 0.008 : 0.015);
    var dy = d * 0.72;   /* 화면이 세로로 길어 위아래를 조금 더 넓게 */
    return 'https://www.openstreetmap.org/export/embed.html?bbox='
      + (lo - d).toFixed(5) + ',' + (la - dy).toFixed(5) + ',' + (lo + d).toFixed(5) + ',' + (la + dy).toFixed(5)
      + '&layer=mapnik&marker=' + la.toFixed(5) + ',' + lo.toFixed(5);
  }
  /* 좌표를 아직 모를 때만 이름으로 (지도 앱 검색 링크가 정확하다) */
  return 'https://maps.google.com/maps?q=' + encodeURIComponent(mapQuery(q))
    + '&z=' + (zoom || 15) + '&hl=ko&output=embed';
}
function mapFramed() {
  try { return window.self !== window.top; } catch (e) { return true; }
}
function openMapView(q, lat, lng) {
  var view = document.getElementById('map-view');
  var frame = document.getElementById('mv-frame');
  var title = document.getElementById('mv-title');
  if (!view) return;
  var la = lat, lo = lng;
  if (la == null || lo == null) { try { la = lastLat; lo = lastLng; } catch (e) {} }
  if (frame) frame.src = mapEmbedUrl(q, 15, la, lo);
  if (title) title.textContent = mapQuery(q) + ' 지도' + (la && lo ? ' · 현재 위치 기준' : '');
  view.hidden = false;
  document.body.classList.add('map-open');
  rkPush('map');
}
function appendMapCard(bub, q) {
  if (!bub) return null;
  var query = mapQuery(q);
  var la = '', lo = '';
  try { if (lastLat && lastLng) { la = lastLat; lo = lastLng; } } catch (e) {}
  /* v286 — 키워드 검색 시 실제 추천 업체·장소 목록을 글로 함께 표시 */
  /* v512 — 실제 사진·뱃지·3줄·전화/지도 카드 (ChatGPT 스타일) + 첫 카드 미니 지도 */
  if (query && !bub.querySelector('.bub-place-rec')) {
    var areaHint = '';
    try { if (typeof lastPlace !== 'undefined' && lastPlace) areaHint = lastPlace; } catch (eA) {}
    try { rkPlaceCardsInto(bub, query, { want: 'shop', area: areaHint }); } catch (ePc) {}
  }
  /* v80 — 말한 그 이름으로, 지금 내 위치 좌표를 함께 넘겨 지도 앱이 엉뚱한 곳을 열지 않게 한다 */
  var nv = 'https://map.naver.com/p/search/' + encodeURIComponent(query);
  if (la && lo) nv += '?lng=' + lo + '&lat=' + la;
  var row = bub.querySelector('.bub-acts');
  var box = document.createElement('div');
  box.className = 'bub-map bub-map-links';
  var kwA = document.createElement('a');
  kwA.className = 'bub-map-link';
  kwA.setAttribute('data-kw', '1');
  kwA.href = 'https://search.naver.com/search.naver?query=' + encodeURIComponent(query);
  kwA.target = '_blank';
  kwA.rel = 'noopener';
  kwA.style.cssText = 'background:#ecfdf5;border-color:#10b981;color:#065f46;font-weight:800;';
  kwA.textContent = ' 네이버 검색 — ' + query;
  box.appendChild(kwA);
  var links = [
    ['네이버지도', nv],
    ['카카오맵', 'https://map.kakao.com/link/search/' + encodeURIComponent(query)],
    ['구글지도', 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query)
      + (la && lo ? '&center=' + la + ',' + lo : '')]
  ];
  for (var i = 0; i < links.length; i++) {
    var a = document.createElement('a');
    a.className = 'bub-map-link' + (links[i][0] === '구글지도' ? ' sub' : '');
    a.href = links[i][1];
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = ' ' + links[i][0] + ' — ' + query;
    box.appendChild(a);
  }
  /* 좌표 기준 지도를 앱 안에서 크게 — 이름으로 구글에 물어 엉뚱한 장소가 뜨던 문제를 없앤다 */
  var big = document.createElement('button');
  big.type = 'button';
  big.className = 'bub-map-link big';
  big.textContent = ' 지도 크게 보기' + (la && lo ? ' (현재 위치 기준)' : '');
  big.onclick = function (ev) {
    if (ev && ev.preventDefault) ev.preventDefault();
    try { openMapView(query, la, lo); } catch (e) {}
  };
  box.appendChild(big);
  if (row) bub.insertBefore(box, row); else bub.appendChild(box);
  return box;
}
function refreshMapCard(bub, q) {
  if (!bub) return null;
  var box = bub.querySelector('.bub-map');
  if (!box) return appendMapCard(bub, q);
  var query = mapQuery(q);
  var la = '', lo = '';
  try { if (lastLat && lastLng) { la = lastLat; lo = lastLng; } } catch (e) {}
  var nv = 'https://map.naver.com/p/search/' + encodeURIComponent(query);
  if (la && lo) nv += '?lng=' + lo + '&lat=' + la;
  var kwA = box.querySelector('a.bub-map-link[data-kw="1"]');
  if (kwA) {
    kwA.href = 'https://search.naver.com/search.naver?query=' + encodeURIComponent(query);
    kwA.textContent = ' 네이버 검색 — ' + query;
  }
  var links = box.querySelectorAll('a.bub-map-link:not([data-kw])');
  if (links[0]) links[0].href = nv;
  if (links[1]) links[1].href = 'https://map.kakao.com/link/search/' + encodeURIComponent(query);
  if (links[2]) {
    links[2].href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query)
      + (la && lo ? '&center=' + la + ',' + lo : '');
  }
  var big = box.querySelector('button.bub-map-link.big');
  if (big) big.textContent = ' 지도 크게 보기' + (la && lo ? ' (현재 위치 기준)' : '');
  return box;
}
var ORB_CAP = '실시간 반응형 상담';
var IDLE_STATE = '';
function setOrbCap() {
  var cap = document.getElementById('orb-cap');
  if (cap && cap.textContent !== ORB_CAP) cap.textContent = ORB_CAP;
}
function vsState(txt, on) {
  var t = document.getElementById('v-state-txt');
  var box = document.getElementById('v-state');
  var orb = document.getElementById('orb');
  if (t) t.textContent = txt || IDLE_STATE;
  if (box) { box.classList.toggle('on', !!on); box.classList.remove('connecting'); box.classList.toggle('empty', !txt); }
  if (orb) { orb.classList.toggle('listening', !!on); orb.classList.remove('connecting'); }
  setOrbCap();
}
function vsConnecting(txt) {
  var t = document.getElementById('v-state-txt');
  var box = document.getElementById('v-state');
  var orb = document.getElementById('orb');
  if (t) t.textContent = txt || '연결하고 있어요…';
  if (box) { box.classList.add('connecting'); box.classList.remove('on', 'empty'); }
  if (orb) {
    orb.classList.remove('listening');
    orb.classList.remove('tapped');
    void orb.offsetWidth;
    orb.classList.add('connecting', 'tapped');
  }
  setOrbCap();
}
var PARA_START = /^(자세한|전화(?! | )|전문상담|문의|아래|지금 연결|지금 시각|안전 확보|사고 위험|비용(?! | )|요금(?! | )|구난 요금|출장비용|견적|준비|현장 확인|현장 상황|보험|적재물|화물차|단,|다만|그 밖의|작업 전|접수|위치를|차종과|특수장비)/;
function splitSentences(s) {
  var out = [], cur = '', i, ch, next, head;
  s = String(s || '');
  for (i = 0; i < s.length; i++) {
    ch = s.charAt(i);
    cur += ch;
    if (ch !== '.' && ch !== '!' && ch !== '?') continue;
    next = i + 1 < s.length ? s.charAt(i + 1) : '';
    if (next && !/\s/.test(next)) continue;          /* 낱말 안의 마침표(1.5 | 3.5톤)는 그대로 */
    head = cur.slice(0, -1).trim();
    if (/^\d{1,2}$/.test(head)) continue;            /* '1. ' '2. ' 같은 번호 목록은 끊지 않는다 */
    out.push(cur.trim());
    cur = '';
    while (i + 1 < s.length && /\s/.test(s.charAt(i + 1))) i++;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
function paraFormat(text) {
  var t = String(text == null ? '' : text).replace(/\r\n?/g, '\n');
  t = t.replace(/\n{3,}/g, '\n\n').replace(/[ \t]+$/gm, '');
  var lines = t.split('\n'), out = [], i, k, s, sents, sent;
  function blank(l) { return !String(l).trim(); }
  /* 총알 | 번호 매김 목록 한 줄 — '('로 시작하는 부연 설명(밑칸)도 목록에 이어 붙인다 (#21654) */
  function isList(v) { return /^[ | •·]|^\d{1,2}[.)]\s|^\(/.test(v); }
  function tailBlank() { return out.length > 0 && blank(out[out.length - 1]); }
  function pushBlank() { if (out.length > 0 && !tailBlank()) out.push(''); }
  function pushLine(v) { out.push(String(v).replace(/\s+$/, '')); }
  function lastText() {
    for (var z = out.length - 1; z >= 0; z--) { if (!blank(out[z])) return String(out[z]).trim(); }
    return '';
  }
  for (i = 0; i < lines.length; i++) {
    s = lines[i].trim();
    if (!s) { pushBlank(); continue; }
    if (isList(s)) {                               /* 목록 한 줄은 줄만 바꾼다 */
      if (out.length && !tailBlank() && !isList(lastText())) pushBlank();
      /* 밑칸(들여쓴 부연 설명)은 앞 여백을 살려 목록 아래에 붙인다 */
      pushLine(/^\s+\(/.test(lines[i]) ? lines[i].replace(/\s+$/, '') : s);
      continue;
    }
    if (/^※/.test(s)) { pushBlank(); pushLine(s); continue; }
    if (out.length && !tailBlank()) pushBlank(); /* 원문 줄 경계 = 문단 경계 */
    sents = splitSentences(s);
    if (!sents.length) { pushLine(s); continue; }
    for (k = 0; k < sents.length; k++) {
      sent = sents[k];
      if (!sent) continue;
      if (PARA_START.test(sent) && out.length && !tailBlank()) pushBlank();
      pushLine(sent);
    }
  }
  while (out.length > 0 && blank(out[0])) out.shift();
  while (out.length > 0 && blank(out[out.length - 1])) out.pop();
  return out.join('\n');
}
var typeState = null;
try { if (typeof rkMoveTsBottom === 'function' && _rkTyB) rkMoveTsBottom(_rkTyB); } catch (eTsB) {}
var rkQIdleMs = 12000, rkQIdleAt = Date.now(), rkQTimer = null;
function rkQHit() { rkQIdleAt = Date.now(); }
function rkQBusy() {
  try {
    if (document.hidden) return true;
    if (window.typeState) return true;                       /* 답변 타자기 */
    if (document.body.classList.contains('listening')) return true;
    if (document.querySelector('.orb.listening, .orb.speaking, .orb.connecting, .orb.thinking')) return true;
    if (document.querySelector('body.chatting .sheet, body.kb-open, body.details-open, body.sign-open, body.map-open, body.pc-open, body.loc-open, body.cc-on, body.consent-open, body.rkl-open')) return true;
    /* 입력 칸에 커서만 있는 것은 활동이 아니다(글자를 치면 input 이벤트가 타이머를 다시 센다) */
  } catch (e) {}
  return false;
}
function rkQClose() {
  var log = document.getElementById('v-log');
  if (!log) return;
  var list = log.querySelectorAll('.bub.me'), b = list.length ? list[list.length - 1] : null;
  if (!b || b.classList.contains('gone') || b.classList.contains('q-fade')) return;
  if (rkQBusy()) { rkQHit(); return; }
  try { b.style.maxHeight = b.offsetHeight + 'px'; } catch (e) {}
  requestAnimationFrame(function () {
    b.classList.add('q-fade');
    setTimeout(function () { b.classList.add('q-hide'); }, 480);
  });
}
function rkQWatch() {
  if (rkQTimer) return;
  ['pointerdown', 'touchstart', 'mousedown', 'click', 'keydown', 'input', 'wheel', 'scroll', 'focusin']
    .forEach(function (t) { document.addEventListener(t, rkQHit, {passive: true, capture: true}); });
  window.addEventListener('speechstart', rkQHit, true);
  document.addEventListener('visibilitychange', rkQHit);
  rkQTimer = setInterval(function () {
    if (rkQBusy()) { rkQIdleAt = Date.now(); return; }
    if (Date.now() - rkQIdleAt >= rkQIdleMs) rkQClose();
  }, 1000);
}
try { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', rkQWatch); else rkQWatch(); } catch (e) {}
function rkBubNowStr() {
  try {
    var d = new Date();
    var mm = String(d.getMonth() + 1).padStart(2, '0');
    var dd = String(d.getDate()).padStart(2, '0');
    var hh = String(d.getHours()).padStart(2, '0');
    var mi = String(d.getMinutes()).padStart(2, '0');
    return mm + '/' + dd + ' ' + hh + ':' + mi;
  } catch (e) { return ''; }
}
function rkMoveTsBottom(bub) { try { var el = bub && bub.querySelector('.bub-ts'); if (el) bub.appendChild(el); } catch (e) {} }
function appendBubTs(bub, tsStr) {
  if (!bub || bub.classList.contains('hello') || bub.classList.contains('typing-bub')) return;
  if (bub.querySelector('.bub-ts')) return;
  var t = tsStr || bub._ts || rkBubNowStr();
  if (!t) return;
  bub._ts = t;
  var el = document.createElement('span');
  el.className = 'bub-ts';
  el.textContent = t;
  bub.appendChild(el);
}
function appendBubX(bub) {
  if (!bub) return;
  try { appendBubTs(bub); } catch (eTs) {}
  var x = document.createElement('button');
  x.type = 'button';
  x.className = 'bub-x';
  x.setAttribute('aria-label', '이 말풍선 삭제');
  x.textContent = '';
  x.onclick = function () { deleteBub(x); };
  bub.appendChild(x);
  /* v364 — 말풍선 좌우 쓸어(스와이프) 넘기면 삭제 ( 탭과 함께 동작) */
  if (!bub._swBound && !bub.classList.contains('hello')) {
    bub._swBound = 1;
    var sx = 0, sy = 0, dx = 0, mode = 0;
    bub.addEventListener('touchstart', function (ev) {
      if (!ev.touches || ev.touches.length !== 1) return;
      var tg = ev.target;
      if (tg && tg.closest && tg.closest('input,textarea,select,button,a')) return;
      sx = ev.touches[0].clientX;
      sy = ev.touches[0].clientY;
      dx = 0; mode = 0;
    }, { passive: true });
    bub.addEventListener('touchmove', function (ev) {
      if (!sx || !ev.touches || ev.touches.length !== 1) return;
      var mx = ev.touches[0].clientX - sx;
      var my = ev.touches[0].clientY - sy;
      if (!mode) {
        if (Math.abs(mx) > 12 && Math.abs(mx) > Math.abs(my) * 1.4) mode = 1;
        else if (Math.abs(my) > 10) { sx = 0; return; }
        else return;
      }
      dx = mx;
      bub.style.transition = 'none';
      bub.style.transform = 'translateX(' + dx + 'px)';
      bub.style.opacity = String(Math.max(0.25, 1 - Math.abs(dx) / 180));
    }, { passive: true });
    function endSwipe() {
      if (!sx) return;
      sx = 0;
      if (mode === 1 && Math.abs(dx) >= 72) {
        bub.style.transition = 'transform .18s ease, opacity .18s ease';
        bub.style.transform = 'translateX(' + (dx > 0 ? 260 : -260) + 'px)';
        bub.style.opacity = '0';
        setTimeout(function () { deleteBub(x); }, 150);
      } else if (mode === 1) {
        bub.style.transition = 'transform .18s ease, opacity .18s ease';
        bub.style.transform = '';
        bub.style.opacity = '';
      }
      mode = 0; dx = 0;
    }
    bub.addEventListener('touchend', endSwipe, { passive: true });
    bub.addEventListener('touchcancel', endSwipe, { passive: true });
  }
}
window._rkDeletedBubs = window._rkDeletedBubs || [];
function rkRestoreDeletedBubs() {
  var log = document.getElementById('v-log');
  if (!log || !window._rkDeletedBubs || !window._rkDeletedBubs.length) return 0;
  var list = window._rkDeletedBubs.splice(0, window._rkDeletedBubs.length);
  for (var i = 0; i < list.length; i++) {
    var item = list[i];
    var d = document.createElement('div');
    d.className = item.className || ('bub ' + (item.isMe ? 'me' : 'ai'));
    if (item.ts) d._ts = item.ts;
    if (item.isMe) {
      d.textContent = item.text || '';
    } else {
      d._fullText = item.text || '';
      d.textContent = item.text || '';
    }
    try { if (typeof appendBubX === 'function') appendBubX(d); } catch (eBx) {}
    log.appendChild(d);
  }
  try { log.scrollTop = log.scrollHeight; } catch (eS) {}
  return list.length;
}
function deleteBub(btn) {
  var bub = btn ? btn.parentNode : null;
  var log = document.getElementById('v-log');
  if (!bub || !log) return;
  if (typeState && typeState.bub === bub) { try { finishAiTyping(); } catch (e) {} }
  try {
    if (!bub.classList.contains('hello') && !bub.classList.contains('typing-bub')) {
      var cl = bub.cloneNode(true);
      var xb = cl.querySelector('.bub-x'); if (xb) xb.remove();
      var tsb = cl.querySelector('.bub-ts'); if (tsb) tsb.remove();
      var txt = String(bub._fullText || cl.innerText || cl.textContent || '').trim();
      if (txt) {
        window._rkDeletedBubs.push({
          isMe: bub.classList.contains('me'),
          className: bub.className.replace(/gone/g, '').trim(),
          text: txt,
          ts: bub._ts || ''
        });
        if (window._rkDeletedBubs.length > 30) window._rkDeletedBubs.shift();
      }
    }
  } catch (eSv) {}
  bub.classList.add('gone');
  setTimeout(function () {
    if (bub.parentNode) bub.parentNode.removeChild(bub);
    /* v51(#25656 · #25663) — 지운 말풍선이 마지막 답변이었으면 남은 마지막 답변의 버튼 박스를 다시 보인다 */
    try { refreshLastBotActions(); } catch (e) {}
  try { if (typeof rkMoveTsBottom === 'function') rkMoveTsBottom(d); } catch (eTsD) {}
    /* 대화 말풍선을 다 지우면 처음 화면으로 — 숨겨 둔 인사말 카드는 그대로 다시 보인다 */
    if (!log.querySelector('.bub:not(.ai.hello)')) { try { if (typeof restoreHelloBubble === 'function') restoreHelloBubble(log); } catch (eRH2) {} }
    else if (!log.querySelector('.bub.ai.hello')) helloStop();
  }, 190);
}
var HELLO_HTML = '<div class="hello-rot" title="렉키에게 말 걸기 — 음성 대화"><div class="hello-pane on" data-ms="4200"><span class="hello-ttl">무엇을 도와 드릴까요?</span><br>음성이나 카메라로 궁금한 점을 물어보세요.</div><div class="hello-pane center" data-ms="4200" aria-hidden="true"><span class="hello-main">필요한 순간, 당신과 일상 속으로</span></div><div class="hello-pane center" data-ms="5400" aria-hidden="true"><span class="hello-rekki"><span class="hello-rekki-ava"><span class="hello-rekki-wind" aria-hidden="true"></span><span class="hello-rekki-flash" aria-hidden="true"></span><img class="hello-rekki-img" src="assets/opt/rekki-3d-pin-160.webp?v=602" width="256" height="256" alt="" decoding="async"></span><span class="hello-line hello-rekki-tx rk-wave"><span class="hw-w"><span class="hw" style="--i:0;--c:#1e3a8a">렉</span><span class="hw" style="--i:1;--c:#1d4ed8">카</span><span class="hw" style="--i:2;--c:#0284c7">연</span><span class="hw" style="--i:3;--c:#0ea5e9">대</span></span> <span class="hw-w"><span class="hw hw-lekki" style="--i:4;--c:#e11d48">레</span><span class="hw hw-lekki" style="--i:5;--c:#e11d48">키</span><span class="hw" style="--i:6;--c:#8b5cf6">와</span></span> <span class="hw-w"><span class="hw" style="--i:7;--c:#a855f7">함</span><span class="hw" style="--i:8;--c:#c026d3">께</span></span> <span class="hw-w"><span class="hw" style="--i:9;--c:#db2777">하</span><span class="hw" style="--i:10;--c:#be185d">세</span><span class="hw" style="--i:11;--c:#db2777">요</span><span class="hw" style="--i:12;--c:#be185d">~</span><span class="hw" style="--i:13;--c:#db2777">~</span></span></span></span></div></div>';
var helloTimer = 0, helloIdx = 0, helloResizeT = 0;
function helloRot() { return document.querySelector('.bub.ai.hello .hello-rot'); }
function helloDeco() {
  var card = document.querySelector('.bub.ai.hello');
  if (!card || card.querySelector('.hello-mini')) return;
  try {
    var m = document.createElement('span');
    m.className = 'hello-mini';
    m.setAttribute('aria-hidden', 'true');
    m.innerHTML = '<span class="hm-lamp"></span>'
      + '<img src="assets/opt/rekki-3d-pin-160.webp?v=600" width="256" height="256" alt="" decoding="async">';
    card.appendChild(m);
  } catch (e) {}
}
var RK_HELLO_MENUS = [
  { t: '내 차 등록', kw: ['등록증 촬영', '차량 사진', '자동 입력'], s: '등록증 사진 한 장이면 차량번호·차종·연식이 채워집니다.', act: 'openBfGuide:cust' , v: 'mini-tv-scan.mp4' },
  { t: '내 차 정보 보내기', kw: ['정비', '폐차', '보험사'], s: '등록증·사진·현재 위치를 한 번에 전송합니다.', act: 'openCarShare' , v: 'mini-tv-crane.mp4' },
  { t: '업체·고객등록', kw: ['사업자등록증', '무료 입점', '검색 등록'], s: '사진 한 장이면 전국 검색·홍보 페이지까지 만들어집니다.', act: 'openBfGuide:partner' , v: 'mini-tv-scan.mp4' },
  { t: '업체 검색', kw: ['가까운 순', '바로 전화', '길 안내'], s: '내 주변 정비·폐차·부품 업체를 찾아 바로 연결합니다.', act: 'openBfGuide:search' , v: 'mini-tv-map.mp4' },
  { t: '법인·물류', kw: ['회사 코드', '기사 명단', '위치공유'], s: '소속 기사 전원의 연락처·차량·위치를 한 화면에서 봅니다.', act: 'openBfGuide:fleet' , v: 'mini-tv-night-brake.mp4' },
  { t: '물류 관제', kw: ['다중 지도', '실시간 GPS', '무제한'], s: '회사 전 차량 위치를 지도 한 장에 모아 관제합니다.', act: 'openFleetMap' , v: 'mini-tv-fleet.mp4' },
  { t: '가족·모임 안심 위치', kw: ['위치 공유', '단체톡', '도착 확인'], s: '가족 위치와 약속 장소까지 남은 거리를 함께 봅니다.', act: 'openBfGuide:group' , v: 'mini-tv-map.mp4' },
  { t: '실시간 위치', kw: ['출동 코드', '도착 시간', '지도'], s: '기사 위치와 도착 시간을 고객이 지도에서 확인합니다.', act: 'openBfGuide:loc' , v: 'mini-tv-night-brake.mp4' },
  { t: '렉카차 전용', kw: ['표준요금', '계산서', '동의서'], s: '국토부 표준요금으로 계산해 서류까지 한 번에 만듭니다.', act: 'openBfGuide:doc' , v: 'mini-tv-docs.mp4' },
  { t: '만능 카메라', kw: ['차종 판독', '번역', '문서'], s: '사진 한 장으로 차종·부품·서류를 읽어 드립니다.', act: 'openBfGuide:cam' , v: 'mini-tv-scan.mp4' },
  { t: '전화', kw: ['1599-4984', '상황실', '이름으로 걸기'], s: '말로 이름을 불러도 바로 전화가 걸립니다.', act: 'openBfGuide:call' , v: 'mini-tv-rekki-talk.mp4' },
  { t: '음성대화', kw: ['생활 모드', '견인 모드', '끊김 없이'], s: '레키와 말로 견적·안내·실행까지 합니다.', act: 'openBfGuide:voice' , v: 'mini-tv-rekki-talk.mp4' },
  { t: 'FAQ · 자주 묻는 질문', kw: ['요금', '출동', '바로 실행'], s: '궁금한 항목을 눌러 그 자리에서 실행합니다.', act: 'openBfGuide:faq' , v: 'mini-tv-fee.mp4' },
  { t: '이용방법 · 전체 설명서', kw: ['품목별 안내', '검색', '레키가 읽기'], s: '모든 기능의 사용법을 한 창에서 찾아 봅니다.', act: 'openGuideSheet' , v: 'mini-tv-menu.mp4' },
  { t: '개선문의 · 피드백', kw: ['불편·개선', '매일 23:30 반영'], s: '남겨 주시면 매일 밤 자동 점검에 반영됩니다.', act: 'openFeedback' , v: 'mini-tv-rekki-idle.mp4' },
  { t: '24시간 도로 CCTV', kw: ['지도 핀', '교통정보', '손가락 확대'], s: '지도에서 카메라를 눌러 그 자리 영상을 바로 봅니다.', act: 'rkCctvGuide' , v: 'mini-tv-road.mp4' },
  { t: '외국인 통역', kw: ['5개국어', '말·글·사진', '양방향'], s: 'English·中文·日本語·Tiếng Việt로 바로 통역합니다.', act: 'openBfTranslate' , v: 'mini-tv-translate.mp4' },
  { t: '광고현황 · 광고제작', kw: ['광고 중인 업체', '내 가게', '광고주 코드'], s: '지금 앱에 나가는 광고를 보고 내 광고를 만듭니다.', act: 'openAdSheet:panel' , v: 'mini-tv-drive.mp4' },
  { t: '사진 한 장 무료 입점', kw: ['입점비 0원', '레키 추천', '공유 링크'], s: '등록증 한 장이면 검색·홍보 페이지까지 생깁니다.', act: 'openPrtBenefit:panel' , v: 'mini-tv-scan.mp4' },
  { t: '라디오 · 음악방송', kw: ['7080', '드라이브 팝송', '국내 라디오'], s: '운전 중 듣기 좋은 방송을 바로 켭니다.', act: 'openRadioSheet:panel' , v: 'mini-tv-drive.mp4' },
  { t: '레키 노래방', kw: ['유튜브 MR', '마이크 에코', '응원·점수·녹음'], s: '유튜브 반주(MR)에 맞춰 노래하고 녹음·효과음·레키 응원·점수까지 즐깁니다.', act: 'rkKaraokeOpen' , v: 'mini-tv-drive.mp4' },
  { t: '거래처 시스템 연동', kw: ['ERP', 'DB', 'API', 'Webhook'], s: '거래처 ERP·DB가 기사 위치를 직접 받아 갑니다.', act: 'openBfGuide:erp' , v: 'mini-tv-fleet.mp4' },
  { t: '앱 안에서 끝나는 기술', kw: ['실시간 GPS', 'OCR', 'WebRTC/HLS', 'PWA/TWA'], s: '위치·판독·영상·설치까지 앱 하나로 끝냅니다.', act: 'openBfGuide:erp' , v: 'mini-tv-fleet.mp4' }
];
function rkHelloRun(act) {
  var parts = String(act || '').split(':');
  var fn = parts.shift();
  var arg = parts.length ? parts.join(':') : null;
  var f = null;
  try { f = window[fn]; } catch (e0) { f = null; }
  if (typeof f !== 'function') return false;
  try {
    if (arg == null) f();
    else f(arg);
    return true;
  } catch (e1) { return false; }
}
function helloMenus() {
  var rot = helloRot();
  if (!rot || rot.getAttribute('data-mnu') === '1') return;
  var out = [], i, m, k, j;
  for (i = 0; i < RK_HELLO_MENUS.length; i++) {
    m = RK_HELLO_MENUS[i];
    k = '';
    for (j = 0; j < m.kw.length; j++) k += '<span>' + m.kw[j] + '</span>';
    out.push('<div class="hello-pane mnu" data-ms="3400" data-act="' + m.act + '" aria-hidden="true">'
      + '<span class="hello-mnu-ttl">' + m.t + '</span>'
      + '<span class="hello-mnu-kw">' + k + '</span>'
      + '<span class="hello-mnu-sub">' + m.s + '</span>'
      + '</div>');
  }
  try {
    rot.insertAdjacentHTML('beforeend', out.join(''));
    rot.setAttribute('data-mnu', '1');
  } catch (e2) {}
}
function addListenActionLater(bub) {
  if (!bub) return;
  setTimeout(function () { addListenAction(bub); }, 0);
}
function rememberAiReply(text) {
  window._lastAiReply = {text: String(text == null ? '' : text), speech: '', at: Date.now()};
}
function rememberAiSpeech(text) {
  var r = window._lastAiReply;
  if (r && Date.now() - (r.at || 0) < 5000) r.speech = String(text == null ? '' : text);
}
var RK_AI_URL = 'https://rekka-ai-proxy.mokis6440.workers.dev';
var RK_AI_TIMEOUT = 9000;
var rkAiHist = [];
var rkAiBusy = false;
var rkAiInner = false;
var rkAiDownUntil = 0;
function rkAiHistPush(role, text) {
  try {
    var t = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (!t) return;
    if (role === 'assistant') {
      if (/확인하고 있습니다|잠시만 기다려|연결하고 있어요/.test(t)) return;   /* 진행 중 안내는 맥락에서 뺀다 */
      t = t.slice(0, 300);
    } else {
      t = t.slice(0, 200);
    }
    rkAiHist.push({role: role, content: t});
    while (rkAiHist.length > 16) rkAiHist.shift();
  } catch (e) {}
}
function rkAiCtxText() {
  var out = {locationName: '', weatherText: '', lastQuote: ''};
  try { out.locationName = String((wxHero && wxHero.area) || ''); } catch (e1) {}
  try { if (!out.locationName && wmGeo && wmGeo.place) out.locationName = String(wmGeo.place); } catch (e2) {}
  try { out.weatherText = (typeof wxText === 'function') ? String(wxText() || '') : ''; } catch (e3) {}
  try {
    var c = window._lastQuoteCtx;
    if (c && c.tier) {
      var f = FEE[c.tier - 1] || null;
      var s = (f ? f.name + '(' + f.range + ')' : c.tier + '구간');
      s += ' · ' + (c.km ? (Math.round(c.km * 10) / 10) + 'km' : '거리 미입력');
      if (c.hwy) s += ' · 고속도로 본선';
      if (c.night) s += ' · 야간';
      if (c.holiday) s += ' · 휴일';
      if (c.wx) s += ' · 악천후';
      out.lastQuote = s;
    }
  } catch (e4) {}
  return out;
}
function rkAiRuleFallback(low) {
  try {
    if (isBizAsk(low)) replyVersatile(low);
    else replyLife(low);
  } catch (e) {}
}
function rkAiRun(cmd) {
  rkAiInner = true;
  try { respond(String(cmd || '')); } catch (e) {}
  rkAiInner = false;
}
function rkAiExtras(bub, j) {
  if (!bub || !j) return;
  var imgs = [];
  if (Array.isArray(j.images)) {
    for (var i = 0; i < j.images.length && imgs.length < 3; i++) {
      var u = String(j.images[i] || '').trim();
      if (u && /^https?:\/\//.test(u)) imgs.push(u);
    }
  }
  if (imgs.length) {
    var g = document.createElement('div');
    g.className = 'rkgal' + (imgs.length === 1 ? ' one' : (imgs.length === 2 ? ' two' : ''));
    for (var k = 0; k < imgs.length; k++) {
      var im = document.createElement('img');
      im.src = imgs[k];
      im.alt = '';
      im.loading = 'lazy';
      if (k === 0 && imgs.length > 2) im.className = 'g1';
      im.onerror = function () { try { this.style.display = 'none'; } catch (e) {} };
      g.appendChild(im);
    }
    var tx = bub.querySelector('.bub-tx');
    if (tx) bub.insertBefore(g, tx); else bub.insertBefore(g, bub.firstChild);
  }
  var fu = [];
  if (Array.isArray(j.followups)) {
    for (var f = 0; f < j.followups.length && fu.length < 4; f++) {
      var q = String(j.followups[f] || '').replace(/\s+/g, ' ').trim();
      if (q) fu.push(q);
    }
  }
  if (fu.length) {
    var box = document.createElement('div');
    box.className = 'rkfu';
    var _askTxt = String(j && j.reply || '');
    var html = /어떤 정보|무엇을 (알|도)/.test(_askTxt) ? '' : '<div class="rkfu-t">어떤 정보를 원하시나요?</div>';
    for (var n = 0; n < fu.length; n++) {
      html += '<button type="button" class="rkfu-q" data-q="' + rkpEsc(fu[n]) + '" onclick="return rkFuAsk(this)"><i>' + (n + 1) + '.</i>' + rkpEsc(fu[n]) + '</button>';
    }
    box.innerHTML = html;
    var acts = bub.querySelector('.bub-acts');
    if (acts) bub.insertBefore(box, acts); else bub.appendChild(box);
  }
  try { scrollBubIntoRead(document.getElementById('v-log'), bub); } catch (eS) {}
}
function rkFuAsk(btn) {
  var q = btn ? String(btn.getAttribute('data-q') || '').trim() : '';
  if (!q) return false;
  try { if (btn) btn.classList.add('on'); } catch (e) {}
  try { respond(q); } catch (e2) {}
  return false;
}
var rkMusicPend = null;
var RK_MUS_LYR = /(가사|노랫말|노래말|가삿말)/;
var RK_MUS_SONG = /(노래|곡|음악|뮤비|뮤직\s*비디오|영상|틀어|들려|불러|재생|유튜브|youtube|멜론|지니|벅스)/i;
var RK_MUS_BIZ = /(렉카|견인|구난|출동|요금|견적|청구|정산|보험|타이어|부품|오일|미션|엔진|브레이크|기사|회원|등록|서류|계산서|동의서|요금표)/;
var RK_MUS_COPY = /(저작권|가사\s*전문|네이버\s*나\s*유튜브|네이버나\s*유튜브|유튜브나\s*네이버|네이버\s*또는\s*유튜브)/;
function rkMusicKind(t) {
  var s = String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
  if (!s || s.length > 60) return '';
  if (RK_MUS_BIZ.test(s)) return '';
  if (RK_MUS_LYR.test(s)) return 'lyrics';
  if (RK_MUS_SONG.test(s)) return 'song';
  return '';
}
function rkMusicKw(t) {
  var s = ' ' + String(t == null ? '' : t).replace(/[?!.,~"'“”‘’·]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  s = s.replace(/(유튜브|유투브|youtube|네이버|naver|구글|google|멜론|지니|벅스|스포티파이)/gi, ' ');
  s = s.replace(/(뮤직\s*비디오|뮤직비디오|뮤비|노래방|가사|노랫말|노래말|가삿말|노래|음악|곡|영상|동영상)/g, ' ');
  s = s.replace(/(틀어\s*줘|틀어\s*주세요|틀어|들려\s*줘|들려\s*주세요|들려|불러\s*줘|불러|재생해\s*줘|재생|검색해\s*줘|검색|찾아\s*줘|찾아|알려\s*줘|알려|보여\s*줘|보여|연결해\s*줘|연결|켜\s*줘|켜|해\s*줘|줘|주세요|좀)/g, ' ');
  s = s.replace(/(에서|으로|부터|까지)/g, ' ');
  return s.replace(/\s+/g, ' ').trim().slice(0, 60);
}
function rkMusicUrls(q, kind) {
  return {
    yt: 'https://m.youtube.com/results?search_query=' + encodeURIComponent(q),
    nv: 'https://search.naver.com/search.naver?query=' + encodeURIComponent(kind === 'lyrics' ? (q + ' 가사') : q)
  };
}
function rkMusicOffer(bub, m) {
  try {
    if (!bub || !m || !m.q || bub._musOffer) return false;
    bub._musOffer = 1;
    var kind = m.kind === 'lyrics' ? 'lyrics' : 'song';
    var q = m.q;
    var u = rkMusicUrls(q, kind);
    var box = document.createElement('div');
    box.className = 'rk-mus';
    var p = document.createElement('div');
    p.className = 'rk-mus-q';
    /* 답변에 이미 “연결해 드릴까요?”·“저작권” 안내가 있으면 같은 말을 두 번 쓰지 않고 버튼 위 짧은 한 줄만 */
    var already = /(연결해\s*드릴까요|저작권)/.test(String(m.reply || ''));
    p.textContent = (kind === 'lyrics')
      ? (already
        ? (' 저작권 보호로 가사 전문은 직접 적어 드릴 수 없어요 — 아래에서 바로 보세요.')
        : (' ‘' + q + '’ 가사 전문은 저작권 보호로 인해 직접 적어 드릴 수는 없어요. 대신 아래에서 바로 보실 수 있게 네이버 · 유튜브로 연결해 드릴까요?'))
      : (already
        ? (' 저작권 보호로 직접 들려드릴 수는 없어요 — 아래에서 바로 들어 보세요.')
        : (' ‘' + q + '’은(는) 저작권 보호로 인해 제가 직접 들려드릴 수는 없어요. 대신 아래에서 바로 들으실 수 있게 네이버 · 유튜브로 연결해 드릴까요?'));
    box.appendChild(p);
    var row = document.createElement('div');
    row.className = 'rk-mus-row';
    function mk(cls, label, url) {
      var a = document.createElement('a');
      a.className = 'rk-mus-a ' + cls;
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = label;
      a.onclick = function () {
        try { if (window.__rkStat) window.__rkStat('music_link', cls); } catch (eS) {}
        try { rkMusicPend = { q: q, kind: kind, at: Date.now() }; } catch (eP) {}
        return true;
      };
      row.appendChild(a);
      return a;
    }
    if (kind === 'lyrics') {
      mk('nv', ' 가사 바로 보기 (네이버)', u.nv);
      mk('yt', ' 노래·가사 영상 (유튜브)', u.yt);
    } else {
      mk('yt', ' 노래 바로 듣기 (유튜브)', u.yt);
      mk('nv', ' 노래 정보 보기 (네이버)', u.nv);
    }
    /* v538(#66609) — 곡명만 말해 레키 답변의 "저작권" 안내를 보고 붙인 경우에는
       질문에 '가사'·'노래'가 없었으므로 버튼 문구도 그대로 알아보기 쉭게 */
    if (m.inferred) {
      try { row.classList.add('stack'); } catch (eStk) {}
      var _row = row.children;
      for (var _ri = 0; _ri < _row.length; _ri++) {
        if (_row[_ri].classList.contains('yt')) _row[_ri].textContent = ' 유튜브에서 바로 보기';
        if (_row[_ri].classList.contains('nv')) _row[_ri].textContent = ' 네이버에서 바로 보기';
      }
    }
    box.appendChild(row);
    var acts = bub.querySelector('.bub-acts');
    if (acts) bub.insertBefore(box, acts); else bub.appendChild(box);
    rkMusicPend = { q: q, kind: kind, at: Date.now() };
    window._rkMusLast = rkMusicPend;      /* “네”·“유튜브”·“네이버”로 실행할 때 쓰는 마지막 제안 */
    try { scrollBubIntoRead(document.getElementById('v-log'), bub); } catch (eSc) {}
    try { if (window.__rkStat) window.__rkStat('music_offer', kind); } catch (eSt) {}
    return true;
  } catch (e) { return false; }
}
function rkMusicPickQ(ask, reply) {
  var out = '';
  try {
    var s = String(reply || '');
    var m = s.match(/([가-힣A-Za-z0-9]{2,12})\s*(?:의|라는|이라는)\s*['"“”‘’「」『』]([^'"“”‘’「」『』\n]{1,24})['"“”‘’「」『』]/);
    if (m) out = m[1] + ' ' + m[2];
    if (!out) {
      var m2 = s.match(/([가-힣A-Za-z0-9]{2,12})\s*(?:의|라는|이라는)\s*([^\s'"“”‘’「」『』,.]{2,24})/);
      var q2 = s.match(/['"“”‘’「」『』]([^'"“”‘’「」『』\n]{2,24})['"“”‘’「」『』]/);
      if (m2) out = m2[1] + ' ' + m2[2];
      else if (q2) out = q2[1];
    }
    if (!out) out = rkMusicKw(ask) || String(ask || '');
  } catch (e) { out = ''; }
  return String(out || '').replace(/["'“”‘’「」『』]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
}
function rkMusicOfferOn(bub, replyText) {
  try {
    if (!bub || bub._musOffer) return false;
    if (!window._rkMusAskAt || Date.now() - window._rkMusAskAt > 20000) return false;
    var s = String(replyText || '');
    /* 앱이 스스로 띄우는 안내 말풍선(음성 안내·대화 제안·안내 카드)은 건너뛴다 */
    if (/^\s*(||||||)/.test(s)) return false;
    if (/서로\s*대화할까요|음성이\s*가능|말로\s*대화해요|다시\s*듣습니다/.test(s)) return false;
    var ask = String((window._rkLastUserAsk == null ? '' : window._rkLastUserAsk));
    var kind = rkMusicKind(ask);
    var q = kind ? rkMusicKw(ask) : '';
    /* v538(#66609) — "산돌님의 회상."처럼 곱명·가수만 말했어도, 레키 답변이
       "저작권 보호로 … 네이버나 유튜브에서 …" 하고 안내했으면 같은 버튼을 붙인다. */
    var inferred = false;
    if (!kind) {
      if (!RK_MUS_COPY.test(s)) return false;
      kind = /(가사|노랫말|노래말)/.test(s) ? 'lyrics' : 'song';
      q = rkMusicPickQ(ask, s);
      inferred = true;
    }
    if ((!q || q.replace(/\s/g, '').length < 2) && RK_MUS_COPY.test(s)) q = rkMusicPickQ(ask, s);
    if (!q || q.replace(/\s/g, '').length < 2) return false;
    var ok = rkMusicOffer(bub, { q: q, kind: kind, reply: s, inferred: inferred });
    if (ok) { window._rkLastUserAsk = ''; window._rkMusAskAt = 0; }   /* 한 번만 */
    return ok;
  } catch (e) { return false; }
}
function rkMusicOpen(p, which) {
  if (!p || !p.q) return false;
  var u = rkMusicUrls(p.q, p.kind);
  var isYt = (which === 'yt');
  var label = (isYt ? '유튜브' : '네이버') + '에서 ‘' + p.q + (isYt ? '' : (p.kind === 'lyrics' ? ' 가사' : '')) + '’';
  var url = isYt ? u.yt : u.nv;
  try { if (window.__rkStat) window.__rkStat('music_open', which); } catch (e) {}
  return rkOpenSite(label, url);   /* 화면 말풍선 + 바로 열기 버튼은 기존 함수가 만든다 */
}
function rkMusicPendWhich(text) {
  var p = rkMusicPend;
  if (!p || !p.q) return '';
  if (Date.now() - p.at > 180000) { rkMusicPend = null; return ''; }
  var raw = String(text == null ? '' : text);
  var t = raw.replace(/[\s.,!?~"'\u201c\u201d\u2018\u2019]/g, '');
  if (!t) { rkMusicPend = null; return ''; }
  /* v538(#66630 · #66649 · #66654) — 사이트 이름이 들어 있으면 그 사이트로 바로 연다.
     "유튜브" · "유튜브 열어" · "유튜브 검색" · "유튜브 검색창" · "유튜브 창 열어" · "유튜브로" ·
     "네이버" · "네이버 열어" · "네이버 검색" · "네이버 검색창" · "네이버 창 열어" 를 모두 같게 본다.
     (v537 까지는 '창 열어'·'열어'가 새 곡명처럼 보여 방금 띄운 제안을 지워 버렸다) */
  var yt = /유튜브|유투브|youtube/i.test(t);
  var nv = /네이버|naver/i.test(t);
  if (yt || nv) {
    if (t.length > 24) { rkMusicPend = null; return ''; }
    /* v538 — "네이버에서 강남 렉카 검색"처럼 **검색어가 함께** 오면 방금 곡 제안이 아니라
       새 검색 명령이다. 사이트·동작말을 걷어 내고 남는 말이 있으면 그 길로 넘긴다. */
    var rest = String(raw).replace(/[\s.,!?~"'\u201c\u201d\u2018\u2019]/g, '')
      .replace(/(유튜브|유투브|네이버|youtube|naver)/gi, '')
      .replace(/(에서|으로|로|에|은|는|이|가|을|를)/g, '')
      .replace(/(검색창|검색|찾아줘|찾아봐|찾아|열어줘|열어|열기|틀어줘|틀어|띄워줘|띄워|보여줘|보여|켜줘|듣기|보기|창|좀|줘)/g, '')
      .replace(/(가사|노래|영상|뮤비|음악|곡)/g, '');
    if (rest.length >= 2) { rkMusicPend = null; return ''; }
    rkMusicPend = null;
    return yt ? 'yt' : 'nv';
  }
  if (t.length > 22) { rkMusicPend = null; return ''; }
  /* 새 곡·가수를 말했으면 '수락'이 아니라 새 질문이다 — 옛 제안으로 엉뚱한 검색을 열지 않는다 */
  try {
    var kwNew = rkMusicKw(raw);
    if (kwNew && kwNew.replace(/\s/g, '').length >= 2 && kwNew !== p.q) { rkMusicPend = null; return ''; }
  } catch (eKwN) {}
  var which = '';
  if (/뮤비|영상|틀어|들려|듣|재생|노래/.test(t)) which = 'yt';
  else if (/가사|보여|검색|찾아|정보|보기/.test(t)) which = 'nv';
  else if (/^(네|예|응|그래|그래요|좋아|좋아요|오케이|ok|ㅇ|굿|고고|해|해줘|연결|연결해|연결해줘|바로|보자|열어|열어줘|열기|보여줘|틀어줘|창|검색창)$/.test(t)) which = (p.kind === 'lyrics' ? 'nv' : 'yt');
  if (!which) { rkMusicPend = null; return ''; }
  rkMusicPend = null;
  return which;
}
function rkMusicPendCmd(text) {
  var p = rkMusicPend;
  var which = rkMusicPendWhich(text);
  if (!which || !p) return false;
  try { awaiting = ''; } catch (e0) {}
  rkMusicOpen(p, which);
  return true;
}
function rkMusicHoldSearch() {
  try {
    var ask = String(window._rkLastUserAsk == null ? '' : window._rkLastUserAsk);
    if (!rkMusicKind(ask)) return false;
    if (/(유튜브|유투브|youtube|네이버|naver)/i.test(ask)) return false;   /* 사이트를 직접 말했으면 그대로 연다 */
    /* v775(사장님 지시 2026-12-17) — 노래를 "틀어 달라·들려 달라"고 했으면 거절하거나 묻지 말고 바로 연다.
       가사·정보를 묻는 말만 예전처럼 답변 + 네이버·유튜브 연결 버튼으로 받는다. */
    if (/(틀어|들려|들어\s*봐|듣고\s*싶|듣자|재생|불러|켜\s*줘|노래방)/.test(ask)) return false;
    return true;
  } catch (e) { return false; }
}
function rkMusicDefaultReply() {
  var ask = String(window._rkLastUserAsk == null ? '' : window._rkLastUserAsk);
  var kind = rkMusicKind(ask) || 'song';
  var q = rkMusicKw(ask) || '';
  var head = q ? ('‘' + q + '’ ') : '';
  return (kind === 'lyrics')
    ? (' ' + head + '가사 전문은 저작권 보호로 인해 직접 적어 드릴 수 없어요. 네이버 · 유튜브로 연결해 드릴까요?')
    : (' ' + head + '저작권 보호로 인해 제가 직접 들려드릴 수는 없어요. 네이버 · 유튜브로 연결해 드릴까요?');
}
function rkAiShow(j) {
  var reply = String(j.reply || '').trim();
  var intent = String(j.intent || 'chat');
  var cmd = String(j.command || '').trim();
  var act = (intent === 'navi' || intent === 'call' || intent === 'sms' || intent === 'quote'
          || intent === 'consent' || intent === 'calc' || intent === 'camera' || intent === 'close'
          || intent === 'track' || intent === 'mycar' || intent === 'partner' || intent === 'search');
  /* v532 — 가사·노래 첫 질문은 '검색 실행' 대신 답변 + 네이버·유튜브 연결 버튼으로 받는다 */
  try {
    if ((act && cmd || intent === 'search') && rkMusicHoldSearch()) {
      act = false; intent = 'chat'; cmd = '';
      if (!reply) reply = rkMusicDefaultReply();
    }
  } catch (eMh532) {}
  /* v711 — AI 가 "싹 지워/둘만 얘기"를 잘못 보내도, 실제 고객 말이 명확한 화면 정리 문장이 아니면 실행하지 않는다
     ("백현"·"weather" 같은 일반 발화·오인식이 화면을 다 닫아 버리던 문제) */
  var _blockClearAI = false;
  try {
    if (intent === 'close' && cmd && typeof window.rkIsClearAllCommand === 'function') {
      var _uq = String(window._rkLastUserAsk == null ? '' : window._rkLastUserAsk);
      if (window.rkIsClearAllCommand(cmd) && _uq && !window.rkIsClearAllCommand(_uq)) _blockClearAI = true;
    }
  } catch (eBlockAI) {}
  /* v711 — 호칭 통일: 1:1 첫 인사(앱 화면 인사)에서만 "24시 레키입니다" — AI 답변에서는 "레키"로만 */
  try {
    reply = String(reply || '').replace(/24\s*시\s*(?:출동비서\s*)?레키입니다[!,.~]?/g, '레키입니다').replace(/24\s*시\s*출동비서\s*레키/g, '레키');
  } catch (eNameAI) {}
  if (_blockClearAI) {
    act = false; intent = 'chat'; cmd = '';
    if (!reply || /다\s*(닫|지우)|둘만/.test(reply)) reply = '네, 레키가 듣고 있어요. 편하게 말씀해 주세요.';
  }
  if (act && cmd) { rkAiRun(cmd); return; }               /* 확실한 실행 — v75 가 화면·요금을 만든다 */
  if (intent === 'quote') { rkAiRun('견적'); return; }    /* 차종·거리가 없으면 규칙이 차종을 여쭌다 */
  if (intent === 'track') { rkAiRun(cmd || '실시간 위치'); return; }
  if (intent === 'mycar') { rkAiRun(cmd || '내 차 등록'); return; }
  if (intent === 'partner') { rkAiRun(cmd || '출동 업체 등록'); return; }
  if (intent === 'search') { rkAiRun(cmd || '검색'); return; }
  /* v521 — AI 가 앱 사용법을 화면+음성으로 안내(intent help) */
  if (intent === 'help') {
    try {
      /* 화면 = 그 기능의 사용방법 카드, 소리 = 앱이 가진 실제 앱 기준 설명(모델 답변보다 정확) */
      var hk = rkHelpKeyOfCmd(cmd) || rkHelpKeyOf(cmd) || 'app';
      rkHelpRun(hk, {});
      return;
    } catch (eHelp2) {}
  }
  if (!reply) return;
  try { reply = rkSmsTruthFix(reply); } catch (eSmsFx) {}
  var _bub = addBub('ai', reply);                         /* addBub 이 대화 기억에도 남긴다 */
  try { if (typeof rkKoBridge === 'function') rkKoBridge(reply); } catch (eKoSh) {}
  try { rkAiExtras(_bub, j); } catch (eEx) {}
  try { say(reply); } catch (eS) {}
}
function rkAiAsk(text, low) {
  if (!RK_AI_URL || rkAiInner) return false;
  if (typeof rkRtInAction !== 'undefined' && rkRtInAction) return false;   /* v344 — 도구 실행 중 중복 AI 호출 금지 */
  if (Date.now() < rkAiDownUntil) return false;           /* 잔액 소진 뒤 — 곧바로 v75 로 */
  if (rkAiBusy) return false;
  var q = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
  /* v594(#86774) — '렉키'·'렉카야'·'레카야'·'네키'처럼 뭉개져도 레키를 부른 것으로 알아듣는다 */
  try { if (typeof rkFixWakeWord === 'function') q = rkFixWakeWord(q); } catch (eWk) {}
  if (!q || q.length > 200) return false;
  /* 이름만 불렀으면 서버까지 가지 않고 바로 반갑게 답한다 */
  try {
    if (typeof rkWakeOnly === 'function' && rkWakeOnly(q)) {
      var _hi = '네, 레키! 말씀하세요!';
      try { addBub('ai', _hi); } catch (eH1) {}
      try { say(_hi); } catch (eH2) {}
      return true;
    }
  } catch (eWk2) {}

  var ctx = rkAiCtxText();
  var lctx = rkLearnCtx();            /* v81 — 학습 로그에 남길 직전 맥락 */
  var hist = rkAiHist.slice(-8);
  /* 지금 말한 것과 같은 마지막 발언은 중복이니 뺀다 */
  try {
    var lastH = hist[hist.length - 1];
    if (lastH && lastH.role === 'user' && String(lastH.content || '').trim() === q) hist = hist.slice(0, -1);
  } catch (eH) {}

  var done = false, ctl = null, timer = null;
  try { if (window.AbortController) ctl = new AbortController(); } catch (eC) { ctl = null; }
  rkAiBusy = true;

  function finFail(reason) {
    if (done) return;
    done = true;
    rkAiBusy = false;
    try { if (timer) clearTimeout(timer); } catch (eT) {}
    try { console.warn('[RK-레키] 폴백:', reason); } catch (eW) {}
    try { rkLearnLog('fallback', q, reason, lctx); } catch (eLg1) {}
    if (reason === 'quota_exhausted' || reason === 'unauthorized' || reason === 'forbidden'
        || reason === 'payment_required' || reason === 'no_api_key') {
      rkAiDownUntil = Date.now() + 10 * 60 * 1000;        /* 잔액 0원·키 문제 — 10분은 조용히 v75 로만 */
    } else {
      rkAiDownUntil = Date.now() + 30 * 1000;             /* 그 밖의 실패는 30초 쉬었다 다시 시도 */
    }
    rkAiRuleFallback(low);                                /* 에러 표시 없이 기존 답변으로 */
  }

  try {
    timer = setTimeout(function () { try { if (ctl) ctl.abort(); } catch (eA) {} }, RK_AI_TIMEOUT);
    try { if (window.rkSlowStart) window.rkSlowStart('chat'); } catch (eSlow0) {}
    fetch(RK_AI_URL, {
      method: 'POST',
      mode: 'cors',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        appMode: (window.rkEffMode ? rkEffMode(q) : 'daily'),   /* v588b — 모드 구분 없이 질문 내용으로 지침을 고른다 */
        query: q,
        sid: (typeof window.rkChatSid === 'function' ? window.rkChatSid() : ''),   /* v666 — 대화 모니터링 세션ID */
        history: hist,
        lastQuote: ctx.lastQuote,
        locationName: ctx.locationName,
        weatherText: ctx.weatherText,
        memorySummary: (function () {
          var memo = '';
          try { memo = rkMemSummary(); } catch (e) {}
          /* v547 — 일반 상담 품질: 딱딱한 안내문 대신 친근한 존댓말 2~3문장, 맥락 이어 말하기 */
          var style = (window.rkEffMode && rkEffMode(q) === 'tow')
            ? '[대화 방식] 견인·출동 상담 — 짧고 또렷한 입말(25~60자), 먼저 안심("지금 바로 갑니다"), 안전 안내 한 문장. 사고·고장·견인·요금은 정확히. 일반 차 이야기(구매·시세·연비·기름값)는 일반 상식으로.'
            : '[대화 방식] 일반 대화 — 사람과 통화하듯 입말로 60자·두 문장을 절대 넘기지 마세요(길면 실패). "습니다" 낭독체 대신 "네, 그렇게 해 드릴게요"처럼. 고객 말에 먼저 받아 주고("아, 그러셨군요") 한 번에 한 가지만. 이미 들은 건 다시 묻지 말고, 같은 말 반복·"죄송해요" 남발 금지. 앞선 대화의 "그거"·"아까 그거"를 이어 받아 답하고, 요금표·출동 영업 멘트를 먼저 들이밀지 말 것.';
          return (style + (memo ? (' ' + memo) : '')).slice(0, 600);
        })()
      }),
      signal: ctl ? ctl.signal : undefined
    }).then(function (r) {
      if (!r || !r.ok) throw new Error('http_' + (r ? r.status : 0));
      return r.json();
    }).then(function (j) {
      if (done) return;
      try { if (window.rkSlowDone) window.rkSlowDone('chat'); } catch (eSlow1) {}
      if (!j || j.fallback === true || !j.reply) { finFail((j && j.reason) || 'fallback'); return; }
      done = true;
      rkAiBusy = false;
      try { if (timer) clearTimeout(timer); } catch (eT2) {}
      try {
        rkLearnLog('unmatched', q, 'ai:' + String(j.intent || 'chat')
          + (j.command ? ':' + String(j.command).slice(0, 24) : ''), lctx);
      } catch (eLg2) {}
      rkAiShow(j);
    }).catch(function (e) {
      try { if (window.rkSlowDone) window.rkSlowDone('chat'); } catch (eSlow2) {}
      finFail(/abort/i.test(String((e && e.message) || '')) ? 'timeout' : 'network');
    });
  } catch (eX) {
    finFail('exception');
    return false;
  }
  return true;
}
function scrollBubIntoRead(log, bub) {
  try {
    var lr = log.getBoundingClientRect();
    var br = bub.getBoundingClientRect();
    if (br.height > lr.height - 6) {
      log.scrollTop = Math.max(0, log.scrollTop + (br.top - lr.top) - 8);
    } else {
      log.scrollTop = log.scrollHeight;
    }
  } catch (e) { log.scrollTop = log.scrollHeight; }
}
function feeSummary(sec, withCrane, risk) {
  var f = FEE[sec - 1];
  var tc = timeContext();
  var wx = wxText();
  var t = '[렉카연대] 예상비용 안내\n';
  t += '• ' + f.name + ' (' + f.range + ') 국토교통부 표준요금(부가세 포함)\n';
  t += '• 10km까지 ' + krw(f.d10) + '\n';
  t += '• 20km까지 ' + krw(f.d20) + '\n';
  t += '• 50km까지 ' + krw(f.d50) + '\n';
  t += '• 100km까지 ' + krw(f.d100) + '\n';
  t += '• 100km 초과 10km당 ' + krw(f.add) + '\n';
  if (withCrane) t += '• 크레인 등 구난장비 4시간 기준 ' + krw(f.crane) + ' 별도\n';
  if (withCrane) t += '• 특수장비 | 제작장비 구난 시 기본 견인 | 구난 요금과 별도로 구난장비 사용료 발생(사전 안내 | 협의)\n';
  t += '• 하체작업(에어공급 | 챔버해제 | 프로펠러샤프트 탈착 등) ' + krw(hbFee(sec)) + ' → 1건만 기본 적용해 견인운임에 합산 (추가 작업은 현장 확인 · 고객 협의)\n';
  t += '  ' + RK_HB_NOTICE + '\n';
  t += '• 할증 | 협의\n';
  t += '• 야간(20~06시) 30%\n';
  t += '• 휴일 30%(야간과 휴일은 각각 별건으로 합산 60%)\n';
  t += '• 고속도로 본선 10%\n';
  t += '• 눈 | 비 | 안개 | 폭염 | 한파 등 악천후\n';
  t += '• 특수용도형 화물차(특장차) 30%\n';
  t += '• 화물 적재(12톤 이상 적재중량 30% 이상 30% · 위험물 | 유해화학 | 고압가스 100% · 화약류 200% · 방사선 300%)\n';
  t += '• 위험 | 협소 지역\n';
  if (wx) t += '• 기상: ' + wx + (wxNow.bad ? ' (악천후 할증 대상)\n' : '\n');
  t += '• 10~100km는 5km 단위 요금표 적용\n';
  if (risk && risk.length) {
    for (var i = 0; i < risk.length; i++) t += '• ' + risk[i] + '\n';
  } else {
    t += '• 고속도로 본선 | 적재 상태 | 위험지역 여부에 따라 추가 할증 | 협의가 적용됩니다.\n';
  }
  t += '※ 현장 상황 | 구난 | 특수장비 | 특이사항에 따른 변동요금은 사전 협의 후 진행됩니다.\n';
  t += ' 특장차(윙바디·탑차·특수차 등) 여부, 적재 여부(빈 차 / 적재 중량), 위험물 차량 여부, 그 외 빠진 조건이 있으면 말씀해 주세요.\n';
  if (photoFiles.length) t += '• ' + photoLine() + '\n';
  t += '— 접수 정보(사장님 전달) —\n' + infoBlock() + '\n';
  t += '문의 1599-4984 | 010-4949-1079 | 010-8753-4982';
  return t;
}
function copyText(txt, cb) {
  function fallback() {
    var ta = document.createElement('textarea');
    ta.value = txt;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
    if (cb) cb(ok);
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(function () { if (cb) cb(true); }, fallback);
  } else {
    fallback();
  }
}
function feeSmsClean(sec, withCrane, risk, custom, lbl, km, extras) {
  var LINE = '────────────────';
  var t = '[렉카연대 ' + (custom ? '구난요금' : '예상 견인요금') + ' 안내]\n' + quoteWhenNow() + '\n\n' + LINE + '\n';
  if (custom) {
    t += String(custom).replace(/\n{3,}/g, '\n\n').trim() + '\n';
  } else {
    var f = FEE[sec - 1], i;
    t += '■ 차종 : ' + (lbl ? lbl + ' | ' : '') + f.name + ' (' + f.range + ')\n';
    if (km > 0) t += '■ 거리 : 편도 ' + numTxt(km) + 'km\n';
    t += '■ 기준 : 국토교통부 표준요금 (부가세 포함)\n';
    t += LINE + '\n';
    t += '· 10km까지 : ' + krw(f.d10) + '\n';
    t += '· 20km까지 : ' + krw(f.d20) + '\n';
    t += '· 50km까지 : ' + krw(f.d50) + '\n';
    t += '· 100km까지 : ' + krw(f.d100) + '\n';
    t += '· 100km 초과 10km당 : ' + krw(f.add) + '\n';
    t += LINE + '\n';
    t += '· 하체작업 (1건 기본) : ' + krw(hbFee(sec)) + ' → 견인운임에 합산\n';
    t += '  ' + RK_HB_NOTICE + '\n';
    if (withCrane) t += '· 크레인 등 구난장비 (4시간) : ' + krw(f.crane) + ' 별도\n';
    t += LINE + '\n';
    t += '할증 | 협의\n';
    t += '· 야간(20~06시) 30% · 휴일 30% (각각 별건, 겹치면 합산 60%)\n';
    t += '· 고속도로 본선 10% · 악천후 30% · 특장차 30%\n';
    t += '· 위험물 | 고압가스 적재 100% · 화약류 200% · 방사선 300%\n';
    var wx = wxText();
    if (wx) t += '· 기상 : ' + wx + (wxNow.bad ? ' (악천후 할증 대상)' : '') + '\n';
    if (risk && risk.length) {
      for (i = 0; i < risk.length; i++) t += '· ' + risk[i] + '\n';
    }
  }
  /* v47(#24554 · #24578) — 추가한 기타사항도 문자에 그대로 담는다 */
  var ex = extras || [], exSum = 0, xi;
  for (xi = 0; xi < ex.length; xi++) exSum += Number(ex[xi].amt) || 0;
  if (ex.length) {
    t += LINE + '\n■ 기타사항 (추가)\n';
    for (xi = 0; xi < ex.length; xi++) t += '· 기타사항 | ' + ex[xi].name + ' : ' + won0(ex[xi].amt) + '\n';
    t += '· 기타사항 합계 : ' + won0(exSum) + '\n';
  }
  var info = String(infoBlock() || '').trim();
  if (info) t += LINE + '\n■ 접수 정보\n' + info + '\n';
  t += LINE + '\n';
  t += '※ 현장 상황 | 구난 | 특수장비에 따른 변동요금은 사전 협의 후 진행합니다.\n';
  t += '렉카연대 1599-4984 | 010-4949-1079';
  return t;
}
var feeSendState = null;
function openFeeSend(st) {
  feeSendState = st || null;
  var box = document.getElementById('fee-send-sheet');
  if (!box) return;
  var sub = document.getElementById('fs-sub');
  if (sub) sub.textContent = '요금표를 이미지 한 장으로 보내면 가장 깔끔합니다. 문자로도 보낼 수 있어요.';
  box.hidden = false;
}
function closeFeeSend() {
  var box = document.getElementById('fee-send-sheet');
  if (box) box.hidden = true;
}
function feeSendImage() {
  var st = feeSendState;
  closeFeeSend();
  if (!st) return;
  var model = null;
  try { model = st.model || null; } catch (e) {}
  if (!model) { setToast('이미지를 만들지 못했어요. 문자로 보내 주세요.'); return; }
  shareQuoteTablePng(model, null);      /* 공유창(카톡 | 문자) 우선 → 미리보기 + 저장 */
  if (window.__rkStat) { try { window.__rkStat('fee_png_send', '요금'); } catch (e) {} }
}
function feeSendSms() {
  var st = feeSendState;
  closeFeeSend();
  if (!st) return;
  /* v48(#24788) — 바로 문자 앱으로 넘기지 않고 먼저 '받는 분 전화번호'를 적는 창을 띄운다 */
  openSmsTo(st.body || '');
  if (window.__rkStat) { try { window.__rkStat('fee_sms', '요금'); } catch (e) {} }
}
var smsToBody = '';
function openSmsTo(body) {
  smsToBody = String(body || '');
  var box = document.getElementById('sms-to-sheet');
  if (!box) { try { window.location.href = 'sms:?body=' + encodeURIComponent(smsToBody); } catch (e) {} return; }
  var inp = document.getElementById('sms-to-num');
  if (inp) inp.value = '';
  box.hidden = false;
  setTimeout(function () { try { if (inp) inp.focus({ preventScroll: true }); } catch (e) {} }, 80);
}
function closeSmsTo() {
  var box = document.getElementById('sms-to-sheet');
  if (box) box.hidden = true;
}
function smsToDigits() {
  var inp = document.getElementById('sms-to-num');
  return String((inp && inp.value) || '').replace(/[^0-9]/g, '');
}
function smsToSend() {
  var d = smsToDigits();
  if (d.length < 8 || d.length > 11) {
    setToast('받는 분 전화번호를 정확히 적어 주세요. (예) 010-1234-5678');
    try { document.getElementById('sms-to-num').focus(); } catch (e) {}
    return;
  }
  var body = encodeURIComponent(smsToBody || '');
  try { window.location.href = 'sms:' + d + '?body=' + body; } catch (e) {}
  closeSmsTo();
  setToast('문자 앱을 열었어요. ' + d + ' 번호로 보내 주세요.');
}
function smsToDirect() {
  var body = encodeURIComponent(smsToBody || '');
  try { window.location.href = 'sms:?body=' + body; } catch (e) {}
  closeSmsTo();
  setToast('문자 앱에서 받는 분을 직접 골라 주세요.');
}
function appendFeeActions(bub, sec, withCrane, risk, customBody, pngModel) {
  if (!bub) return;
  var row = bub.querySelector('.bub-acts');
  if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
  var body = customBody || feeSummary(sec, withCrane, risk);
  /* 이 답변이 방금 만든 요금 상세(차종 라벨 · 편도 거리) — 문자 본문에 그대로 적는다 */
  var feeD = (lastDetail && lastDetail.kind === 'fee') ? lastDetail : null;
  var feeLbl = (feeD && feeD.label) ? feeD.label : '';
  var feeKm = (feeD && feeD.km) ? feeD.km : 0;
  function makeModel() {
    if (pngModel) return pngModel;
    return customBody ? quoteRescueModel(sec, '', null, rkExtras) :
      quoteFeeModel({sec: sec, km: (lastDetail && lastDetail.km) || 0, cond: (lastDetail && lastDetail.cond) || {},
                     label: (lastDetail && lastDetail.label) || '', withCrane: withCrane, hbn: 1, extras: rkExtras});
  }

  /* v44(#23934) — 바로 문자 앱을 열지 않고 '이미지로 보낼까요, 문자로 보낼까요' 선택 창을 먼저 */
  var a = document.createElement('button');
  a.type = 'button';
  a.className = 'bub-act sms';
  a.textContent = ' 예상비용 문자 보내기 (회사·보험사)';
  a.onclick = function (ev) {
    if (ev && ev.preventDefault) ev.preventDefault();
    openFeeSend({
      model: makeModel(),
      body: feeSmsClean(sec, withCrane, risk, customBody, feeLbl, feeKm, rkExtras)
    });
  };

  var c = document.createElement('button');
  c.type = 'button';
  c.className = 'bub-act copy';
  c.textContent = ' 요약 복사';
  c.onclick = function () {
    copyText(body, function (ok) {
      c.textContent = ok ? '복사했어요 ' : '길게 눌러 복사';
      c.classList.toggle('done', !!ok);
      setToast(ok ? '요약을 복사했어요.' : '복사가 안 되면 길게 눌러 복사해 주세요.');
      setTimeout(function () { c.textContent = ' 요약 복사'; c.classList.remove('done'); setToast(''); }, 2200);
    });
  };

  row.appendChild(a);
  row.appendChild(c);

  /* v44(#23737) — 요금 산출 데이터가 있으면 ' 이미지 저장'도 같은 요금 안내표 PNG를 쓴다.
     (예전의 ' 표 이미지 보내기' 버튼은 3등분 줄의 ' 이미지 저장'으로 합쳤다) */
  bub._imgModelMake = makeModel;

  bub.appendChild(row);
  var log = document.getElementById('v-log');
  if (log) scrollBubIntoRead(log, bub);   /* 긴 요금 답변은 첫 줄(구간 | 금액)이 보이게 유지 */
}
function loadAskOpts(t) {
  var ton = Number(t) || 0;
  if (ton < 1.5) return [['공차(빈 차)', 0], ['0.5톤', 0.5], ['1톤(만짐)', 1, '만재'], ['1.5톤 이상(과적)', 1.5, '과적']];
  if (ton <= 3.5) return [['공차(빈 차)', 0], ['1톤', 1], ['2톤', 2], ['3톤', 3], ['4톤 이상', 4]];
  if (ton <= 5) return [['공차(빈 차)', 0], ['1톤', 1], ['2톤', 2], ['3톤', 3], ['4톤', 4], ['5톤(만짐)', 5, '만재'], ['6톤 이상', 6, '과적']];
  return [['공차(빈 차)', 0], ['3톤', 3], ['5톤', 5], ['8톤', 8], ['10톤', 10], ['15톤', 15], ['만짐', ton, '만재']];
}
function loadAskGo(btn, ctx, o) {
  var row = btn && btn.parentNode;
  if (row) {
    var chips = row.querySelectorAll('.bub-act');
    for (var i = 0; i < chips.length; i++) chips[i].classList.remove('on');
  }
  btn.classList.add('on');
  var q2 = ctx.q + ' 적재 ' + numTxt(o[1]) + '톤' + (o[2] ? ' ' + o[2] : '');
  var sec = sectionFromText(q2) || ctx.tier || 1;
  if (ctx.kind === 'rescue') { replyRescueFee(sec, null, q2); return; }
  if (ctx.kind === 'km' && ctx.km) { replyFeeKm(sec, ctx.km, q2, null, ctx.crane); return; }
  replyFee(sec, ctx.crane, null, q2);
}
function appendLoadAsk(bub, q, kind, extra) {
  if (!bub) return;
  var t = String(q || '');
  var ton = parseTon(t);
  if (ton === null || ton < 1) return;               /* 톤수가 있는 화물 | 특장차만 */
  if (/승용|세단|suv|경차|승합/.test(t.toLowerCase())) return;
  if (loadTonOf(t) !== null) return;                 /* 적재량을 숫자로 말했으면 묻지 않는다 */
  if (/적재\s*없음|공차|빈\s*차/.test(t)) return;      /* 비었다고 했으면 묻지 않는다 */
  var row = document.createElement('div');
  row.className = 'bub-acts bub-load';
  var ttl = document.createElement('span');
  ttl.className = 'bub-load-q';
  ttl.textContent = ' 적재는 얼마나 실렸나요? 골라 주시면 공차중량에 합산해 구간과 요금을 다시 안내해 드립니다.';
  row.appendChild(ttl);
  var ctx = {q: t, kind: kind, km: (extra && extra.km) || 0, crane: !!(extra && extra.crane), tier: sectionFromText(t) || 0};
  var opts = loadAskOpts(ton);
  for (var i = 0; i < opts.length; i++) {
    (function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'bub-act';
      b.textContent = o[0];
      b.setAttribute('aria-label', '적재 ' + o[0] + ' — 골라서 요금 다시 계산');
      b.onclick = function (ev) {
        if (ev && ev.preventDefault) ev.preventDefault();
        loadAskGo(b, ctx, o);
      };
      row.appendChild(b);
    })(opts[i]);
  }
  bub.appendChild(row);
  var log = document.getElementById('v-log');
  if (log) scrollBubIntoRead(log, bub);
}
function surgeLine() {
  var tc = timeContext();
  var items = [];
  if (tc.night) items.push('야간 30%');
  if (tc.holiday) items.push('휴일 30%');
  if (!items.length) return {on: false, text: ''};
  var extra = (tc.night && tc.holiday) ? ' 합산 60%' : '';
  return {on: true, text: '현재 ' + items.join(' | ') + extra + ' 할증 적용 시간대입니다.'};
}
function feeConds(low, sec) {
  var t = String(low || '');
  var load = 0;
  if (/적재중량|과적|만재/.test(t)) load = 2;
  else if (/적재|짐|화물|실었|싣|적재함/.test(t)) load = 1;
  var special = /특장|특수차|특수용도|상승윙바디|상승윙|전동윙바디|전동윙|유압윙바디|유압윙|냉동윙바디|냉동윙|냉장윙바디|냉장윙|보냉윙바디|보냉윙|하이윙바디|하이윙|트윈윙|파워윙|윙바디|윙|냉동탑|냉장탑|보냉탑|내장탑|익스탑|저상탑|탑차|냉동|냉장|보냉|파워게이트|유압리프트|접이식리프트|수직리프트|리프트게이트|테일게이트|리프트|고소작업차|바가지차|가변축|쓰리축|3축|원쓰리|앞사바리|후축|중축|푸셔축|태그축|리프팅축|에어서스|고하중|크레인차|크레인|사다리차|스카이|펌프카|레미콘|믹서|탱크로리|유조차|가스차|LPG차|벌크시멘트|벌크|BCT|사료차|분뇨차|진개차|암롤|압롤|집게차|살수차|카캐리어|카고|덤프|트레일러|추레라|로베드|평판트레일러|샤시|버큠|활어|우유차|청소차|준설차|방역차|캠핑카|푸드트럭|이동주유|FRP탱크|FRP|스텐탱크|스테인리스탱크|SUS탱크|알루미늄탱크|보온탱크|단열탱크|압력탱크|고압탱크|진공탱크|초저온탱크|위험물탱크|화학탱크|케미칼탱크|염산|황산|가성소다|암모니아|질산|유류탱크|항공유|아스팔트탱크|아스콘탱크|LPG탱크|LNG탱크|가스탱크|산소탱크|질소탱크|탄산탱크|분말탱크|시멘트탱크|플라이애시|사료탱크|식품탱크|물탱크|급수차|진공흡입차|폐수차|슬러지차/.test(t);
  var hwy = /고속도로|본선|갓길|터널|\bIC\b/.test(t) || /ic\b/i.test(t);
  var wxBad = /비가|비와|비\s|우천|폭우|소나기|눈이|눈길|폭설|안개|폭염|한파|태풍|악천후/.test(t);
  var tc = timeContext();
  var night = tc.night || /야간|밤|심야|새벽/.test(t);
  var holiday = tc.holiday || /휴일|공휴일|일요일|주말|토요일/.test(t);
  return {load: load, special: special, hwy: hwy, wx: wxBad, night: night, holiday: holiday};
}
function qctx() {
  if (!window._lastQuoteCtx) window._lastQuoteCtx = {tier: 0, km: 0, load: 0, loadTon: 0, special: false, hwy: false, wx: false, night: false, holiday: false, hb: true, hbN: 1};
  return window._lastQuoteCtx;
}
function qctxTime(c) {
  var tc = timeContext();
  c.night = tc.night;
  c.holiday = tc.holiday;
  return c;
}
function qctxUpd(low) {
  var c = qctx(), t = String(low || '');
  if (/빈\s*차|공차/.test(t)) c.load = 0;
  else if (/적재\s*중량|과적|만재/.test(t)) c.load = 2;
  else if (/적재|짐|화물|실었|싣|적재함/.test(t)) c.load = 1;
  if (/국도|일반\s*도로|시내/.test(t)) c.hwy = false;
  if (/고속도로|본선|갓길|터널/.test(t)) c.hwy = true;
  if (/고속도로\s*(아니|아님|빼|제외|없)/.test(t)) c.hwy = false;
  if (/특장|특수차|특수용도|상승윙바디|상승윙|전동윙바디|전동윙|유압윙바디|유압윙|냉동윙바디|냉동윙|냉장윙바디|냉장윙|보냉윙바디|보냉윙|하이윙바디|하이윙|트윈윙|파워윙|윙바디|윙|냉동탑|냉장탑|보냉탑|내장탑|익스탑|저상탑|탑차|냉동|냉장|보냉|파워게이트|유압리프트|접이식리프트|수직리프트|리프트게이트|테일게이트|리프트|고소작업차|바가지차|가변축|쓰리축|3축|원쓰리|앞사바리|후축|중축|푸셔축|태그축|리프팅축|에어서스|고하중|크레인차|크레인|사다리차|스카이|펌프카|레미콘|믹서|탱크로리|유조차|가스차|LPG차|벌크시멘트|벌크|BCT|사료차|분뇨차|진개차|암롤|압롤|집게차|살수차|카캐리어|카고|덤프|트레일러|추레라|로베드|평판트레일러|샤시|버큠|활어|우유차|청소차|준설차|방역차|캠핑카|푸드트럭|이동주유|FRP탱크|FRP|스텐탱크|스테인리스탱크|SUS탱크|알루미늄탱크|보온탱크|단열탱크|압력탱크|고압탱크|진공탱크|초저온탱크|위험물탱크|화학탱크|케미칼탱크|염산|황산|가성소다|암모니아|질산|유류탱크|항공유|아스팔트탱크|아스콘탱크|LPG탱크|LNG탱크|가스탱크|산소탱크|질소탱크|탄산탱크|분말탱크|시멘트탱크|플라이애시|사료탱크|식품탱크|물탱크|급수차|진공흡입차|폐수차|슬러지차/.test(t)) c.special = true;
  if (/(특장|윙바디|탑차|카고|덤프)\s*(아니|아님|빼|제외|없)/.test(t)) c.special = false;
  if (/비\s*(가|와|오)|우천|폭우|소나기|눈\s*(이|와|길)|폭설|안개|폭염|한파|태풍|악천후/.test(t)) c.wx = true;
  if (/하체\s*(?:작업)?\s*(빼|제외|없이|안\s*하고|안\s*했|안\s*함|하지\s*않|미포함)/.test(t)) { c.hb = false; c.hbN = 0; }
  if (/하체\s*(?:작업)?\s*(포함|넣|하고|추가|있)/.test(t) && !/안\s*했|안\s*함|안\s*하|하지\s*않|없/.test(t)) c.hb = true;
  /* 하체작업 | 에어공급 | 챔버해제 | 프로펠러샤프트 탈착 — v479부터 고객용 앱은 1건만 기본 적용(추가는 현장 협의) */
  var hbN = t.match(/(?:하체\s*작업|하체|에어\s*공급|챔버\s*해제|에어\s*빼|프로펠러\s*샤프트|액슬\s*샤프트)[^0-9]{0,8}(\d{1,2})\s*(?:건|번|회)/);
  if (hbN) { c.hb = true; c.hbN = Math.max(1, Math.min(20, parseInt(hbN[1], 10))); }
  else if (/(?:하체\s*작업|에어\s*공급|챔버\s*해제|프로펠러\s*샤프트)/.test(t) && !/빼|제외|없이|미포함|안\s*했|안\s*함|안\s*하|하지\s*않/.test(t)) c.hb = true;
  /* 적재물 | 짐의 무게 — 차량 톤수와 따로 기억 (적재 중으로 본다) */
  var lt = loadTonOf(t);
  if (lt !== null && lt > 0) {
    c.loadTon = lt;
    c.load = 1;
    /* 공차 + 적재가 12톤 이상(5구간)이면 고시 바.(5)항 적재중량 30% 이상 할증을 바로 적용 (#21764) */
    var bt = parseTon(t);
    if (bt !== null && bt + lt >= 12) c.load = 2;
  }
  c = qctxTime(c);
  /* v75 — '야간'·'심야'·'휴일'처럼 말로 붙인 할증은 지금 시각과 상관없이 그대로 적용한다 */
  if (/야간|심야|새벽|밤/.test(t) && !/주간|낮/.test(t)) c.night = true;
  if (/주간|낮에|낮이|낮은/.test(t)) c.night = false;
  if (/휴일|공휴일|일요일|주말/.test(t)) c.holiday = true;
  if (/평일|월요일|화요일|수요일|목요일|금요일/.test(t)) c.holiday = false;
  return c;
}
function isCondTalk(low) {
  var t = String(low || '').trim();
  if (!t || t.length > 30) return false;
  return /적재|짐|화물|빈\s*차|공차|특장|윙바디|윙|탑차|냉동|카고|덤프|고속도로|본선|국도|하체\s*작업|과적|만재|야간|심야|휴일|공휴일|주말|크레인|윈치|구난장비|셀프로더|셀프렉카|어부바/.test(t);
}
function condCtx(c) {
  c = c || qctx();
  return {load: c.load, loadTon: c.loadTon || 0, special: c.special, hwy: c.hwy, wx: c.wx, night: c.night, holiday: c.holiday};
}
function wxLineText() {
  var wx = wxText();
  if (!wx) return '';
  if (window.wxNow && wxNow.bad) return '현재 지역 기상: ' + wx + ' → 빗길 | 빙판길 | 폭우 | 폭설 등 악천후 시 안전운행 | 도착시간 변동 참고';
  return '현재 지역 기상: ' + wx;
}
function needRecoverAsk(low) {
  var t = String(low || '');
  if (!/구난|인양|꺼내|꺼낸|끄집|끄잡|건져|건진|빼내|빼낸|빠졌|빠져|빠진|박힌|박혀|처박|쳐박|갇혔|고립|전복|전도|추락|침수|뒤집|엎어|미끄러|미끌|눈길|빙판|언덕|오르막|못올라|못 올라|갓길|굴러|굴렀|구른|떨어|도랑|논두렁|수렁|진흙|배수로|낭떠러지|가드레일|중앙분리대|화단|연석|올라탄|올라가|얹힌|걸친|끼인|꼈|넘어간|넘어진|넘어졌|화재|끌어내|빼줘|빼주/.test(t)) return false;
  /* 요금·비용을 물으며 차종(톤수)까지 말했으면 묻지 않고 바로 구난 요금을 안내한다 */
  if (/요금|비용|얼마|견적|가격/.test(t) && sectionFromText(t)) return false;
  var situ = /논|밭|도랑|가드레일|전도|전복|침수|화재|추락|빠졌|빠져|빠짐|갇혔|고립|눈길|빙판|진흙|산길|갓길/.test(t);
  var car = !!sectionFromText(t);
  return !situ || !car;
}
function replyRecoverAsk() {
  var text = '차량이 현재 어떤 상황에 처해 있나요? (예: 논 | 밭 | 도랑 빠짐 | 가드레일 이탈 | 전도 | 전복 | 침수 | 화재)'
    + '\n차량 톤수(차종)와 적재 여부도 함께 알려주시면 필요한 장비와 안내를 바로 드리겠습니다.'
    + '\n\n 어떤 변수든 현장 차량 사고 상태 사진 촬영은 필수입니다. 아래  버튼으로 사진도 준비해 주세요!';
  var bub = addBub('ai', text);
  if (bub) {
    var row = document.createElement('div');
    row.className = 'bub-acts';
    var pb = document.createElement('button');
    pb.type = 'button';
    pb.className = 'bub-act';
    pb.textContent = ' 사진 첨부';
    pb.onclick = function () { var i = document.getElementById('v-photo'); if (i) i.click(); };
    row.appendChild(pb);
    bub.appendChild(row);
  }
  say('차량이 지금 어떤 상황인가요? 논 | 밭 | 도랑에 빠졌는지, 가드레일을 이탈했는지, 전도 | 전복 | 침수 | 화재인지 알려 주세요. 차량 톤수와 적재 여부도 함께 알려 주시면 장비와 요금을 바로 안내해 드립니다. 현장 사고 상태 사진도 꼭 찍어 두세요.');
}
function replyEnd() {
  var text = '알겠습니다. 출동이나 위치 전송이 필요하시면 아래 버튼이나 로고를 눌러 주세요!';
  var bub = addBub('ai', text);
  appendSmsAction(bub, '01049491079', ' 010-4949-1079', smsBody('[렉카연대 출동 요청]'));
  say(text);
}
function replyEta() {
  var text = '요청 시 현장 도착은 30분 이내입니다. 다만 지역 | 야간 | 휴일 | 출퇴근 시간 교통량 혼잡 | 정체 시에는 일부 변동될 수 있습니다(예: 빗길 | 빙판길 | 폭우 | 폭설 등 악천후 및 도로 | 교통 정체 시 변동 가능).'
    + '\n위치와 차량 정보를 보내주시면 가장 가까운 제휴 기사님을 바로 배정해 드립니다. 24시간 출동합니다.';
  var wlE = wxLineText();
  if (wlE) text += '\n' + wlE;
  var bub = addBub('ai', text);
  appendSmsAction(bub, '01049491079', ' 010-4949-1079', smsBody('[렉카연대 출동 요청]'));
  say(text);
}
function feeAdj(cond, sec) {
  var list = [];
  if (cond.night) list.push({k: '야간 30%', r: 30});
  if (cond.holiday) list.push({k: '휴일 30%', r: 30});
  if (cond.hwy) list.push({k: '고속도로 본선 10%', r: 10});
  if (cond.wx) list.push({k: '악천후 30%', r: 30});
  if (cond.special) list.push({k: '특장차 30%', r: 30});
  if (cond.load === 2 && sec === 5) list.push({k: '적재중량 30% 이상 30%', r: 30});
  return list;
}
function parseKm(low) {
  var s = String(low || '');
  var m = s.match(/(\d{1,4}(?:\.\d+)?)\s*(?:km|킬로|키로)/i);
  /* v48(#24706) — 음성 인식이 '20키로'를 '20kg'으로 적는 일이 많다.
     적재 | 짐 | 화물 | 무게 맥락이 없고 견인 | 이동 | 거리 이야기면 kg을 km로 읽는다.
     ('적재 3톤' | '화물 500kg'처럼 적재 맥락이 있으면 그대로 적재량이다) */
  if (!m) {
    var g = s.match(/(\d{1,4}(?:\.\d+)?)\s*(?:kg|킬로그램|키로그램)/i);
    if (g && !/적재|짐|화물|무게|중량|하중/.test(s)
        && /견인|이동|거리|출발|도착|구간|출동|구난|km|킬로|키로/.test(s)) m = g;
  }
  if (!m) return 0;
  var v = parseFloat(m[1]);
  if (!(v > 0) || v > 2000) return 0;
  return v;
}
function feeKm(sec, km) {
  var i = sec - 1, band = 10, fare = 0, over = 0, bi = 0;
  if (km <= 10) { band = 10; fare = FEE5[0][1][i]; }
  else if (km <= 100) {
    bi = Math.ceil(km / 5) - 2;
    if (bi < 0) bi = 0;
    if (bi > FEE5.length - 1) bi = FEE5.length - 1;
    band = FEE5[bi][0]; fare = FEE5[bi][1][i];
  } else {
    over = Math.ceil((km - 100) / 10);
    band = 100;
    fare = FEE5[FEE5.length - 1][1][i] + over * FEE[i].add;
  }
  return {fare: fare, band: band, over: over};
}
function kmLabel(km, r) {
  var k = Math.round(km * 10) / 10;
  if (km <= 10) return '0~10km 구간';
  if (km <= 100) return '0~' + k + 'km 구간';
  return '0~' + k + 'km 구간 (100km 초과 ' + (r.over * 10) + 'km 가산)';
}
function numTxt(v) { return String(Math.round(Number(v) * 10) / 10); }
function josaEun(w) {
  var t = String(w || '').replace(/\s+$/, '');
  if (!t) return '은';
  var code = t.charCodeAt(t.length - 1) - 0xAC00;
  if (code < 0 || code > 11171) return '은';
  return (code % 28) ? '은' : '는';
}
function josaEul(w) {
  var t = String(w || '').replace(/\s+$/, '');
  if (!t) return '을';
  var code = t.charCodeAt(t.length - 1) - 0xAC00;
  if (code < 0 || code > 11171) return '을';
  return (code % 28) ? '을' : '를';
}
var CAR_LABEL = {
  '소형 | 승용': '승용차량',
  'SUV | 승합': '승합차량',
  '1톤~3.5톤 화물': '1톤~3.5톤 화물차량',
  '5톤 이상 대형트럭': '5톤 이상 대형트럭',
  '수입차 | 전기차': '수입 | 전기차량',
  '버스 | 특수차': '버스 | 특수차량'
};
function carLabel(low) {
  var t = String(low || '').toLowerCase();
  var ton = parseTon(t);
  if (ton !== null) return numTxt(ton) + '톤 차량';
  /* 차종명으로 구간을 판별했으면 그 이름을 그대로 불러 '마이티는 2구간 (2.5~4톤 미만)'처럼 근거를 보인다 */
  var mdl = carModelIn(t);
  if (mdl) return mdl.name;
  var amb = ambModelIn(t);
  if (amb) return amb.name;
  if (/4\s*륜/.test(t) && /rv|캠핑|카라반/.test(t)) return '4륜 RV차량';   /* v75 */
  if (/rv|캠핑\s*카|카라반/.test(t)) return 'RV(캠핑카) 차량';
  if (/승용|세단|suv|경차/.test(t)) return '승용차량';
  if (/승합|미니\s*버스|밴/.test(t)) return '승합차량';
  if (/버스/.test(t)) return '버스';
  if (/특장|윙바디|탑차|냉동|카고|덤프|크레인차/.test(t)) return '특장차량';
  if (/트랙터/.test(t)) return '트랙터';
  if (/화물|트럭/.test(t)) return '화물차량';
  if (/수입/.test(t)) return '수입차량';
  if (/전기|하이브리드/.test(t)) return '전기차량';
  return '';
}
function quoteCarLabel(low) {
  var lbl = carLabel(low);
  if (!lbl && carTouched) lbl = CAR_LABEL[pickedCar] || carLabel(pickedCar);
  if (!lbl) lbl = qctx().label || '';
  return lbl;
}
var RK_HB_NOTICE = '단, 추가 작업에 대해서는 분쟁 방지를 위해 현장 확인 후 사전고지 협의로 진행됩니다.';
window.RK_HB_NOTICE = RK_HB_NOTICE;
function hbCount(c) {
  if (!c || !c.hb) return 0;
  return 1;
}
function rkBulletRow(label, body, tail) {
  var s = '• ' + label + (body ? ': ' + body : '');
  if (tail) s += '\n  (' + tail + ')';
  return s;
}
function rkBulletBlock(rows) {
  var out = [], i;
  for (i = 0; i < rows.length; i++) {
    if (rows[i]) out.push(String(rows[i]).replace(/\s+$/, ''));
  }
  return out.length ? out.join('\n\n') + '\n\n' : '';
}
function loadLineText(cond, low) {
  var lt = loadTonOf(low || '');
  if (lt === null) return '';
  var ton = parseTon(low || '');
  var head = '';
  if (ton !== null) {
    var total = ton + lt;
    head = '공차 ' + numTxt(ton) + '톤 + 적재 ' + numTxt(lt) + '톤 = 총 ' + numTxt(total) + '톤(' + secOfTon(total) + '구간)';
  } else {
    head = '짐 ' + numTxt(lt) + '톤';
  }
  if (cond.load === 2) return rkBulletRow('적재', head, '적재중량 30% 이상 할증 30% 적용');
  return rkBulletRow('적재', head, '최대적재량의 30%를 넘으면 고시 바.(5)항에 따라 30% 할증 대상 · 현장 협의');
}
function replyFeeKm(sec, km, low, risk, withCrane) {
  if (!rkReRendering) rkExtras = [];          /* 새 견적이면 기타사항도 새로 시작 */
  if (!rkReRendering) rkNoteMemo = '';        /* v48(#24718) — 새 견적이면 비고도 새로 시작 */
  rkQuoteCtx = {fn: 'km', sec: sec, km: km, crane: !!withCrane, risk: risk || null, low: low};
  var f = FEE[sec - 1];
  var c = qctxUpd(low || '');
  c.tier = sec;
  c.km = km;
  var cond = condCtx(c);
  var r = feeKm(sec, km);
  var hbn = hbCount(c);
  var hb = hbn * hbFee(sec);
  /* v53(#25767 · #25772 · #25782) — 산출한 그대로 표준요금계산서 칸에 기록해 둔다 */
  rkQuoteCtx.cond = cond;
  rkQuoteCtx.hbN = hbn;
  rkQuoteCtx.route = RKDIST_ROUTE || '';
  rkQuoteCtx.target = RKDIST_TARGET || null;     /* v75 — '평택IC까지야'처럼 목적지만 바꿀 때 */
  var hasRecover = !!withCrane || /구난|인양|꺼내|꺼낸|끄집|끄잡|끌어|건져|건진|빼내|빼낸|빼줘|빠진|빠져|빠트|빠뜨|박힌|박혀|처박|쳐박|걸린|걸렸|침수|전복|추락|전도|고립|뒤집|엎어|미끄러|미끌|눈길|빙판|언덕|오르막|못올라|못 올라|갓길|굴러|굴렀|구른|떨어|도랑|논두렁|수렁|진흙|배수로|낭떠러지|가드레일|중앙분리대|화단|연석|올라탄|올라가|얹힌|걸친|끼인|꼈|넘어간|넘어진|넘어졌|크레인|윈치/.test(String(low || ''));
  var noWinch = /윈치\s*(미사용|안\s*씀|안씀|안\s*썼|안썼|제외|빼고|없음|사용\s*안)/.test(String(low || ''));
  var recBase = hasRecover ? (f.crane || 0) : 0;
  var winchFee = (hasRecover && !noWinch) ? round100(recBase * 0.4) : 0;
  var recFee = recBase + winchFee;
  var base = r.fare + hb;
  var adj = feeAdj(cond, sec), sum = 0, i, names = [];
  for (i = 0; i < adj.length; i++) {
    adj[i].amt = round100(base * adj[i].r / 100);  /* 계산기와 같은 100원 단위 */
    sum += adj[i].amt;
    names.push(adj[i].k + ' ' + won0(adj[i].amt));
  }
  var total = base + sum + recFee;
  window._lastQuoteTier = sec;
  var lbl = quoteCarLabel(low);
  if (lbl) c.label = lbl;
  if (rkQuoteCtx) rkQuoteCtx.label = lbl || c.label || '';
  lastDetail = {kind: 'fee', sec: sec, crane: !!withCrane, risk: risk || null, cond: cond, label: lbl, km: km};

  /* 첫 문장: 고객이 말한 차종 | 톤수 → 구간 → 그 거리의 견인 비용 */
  var money = '견인운임 ' + won0(r.fare) + (hbn ? ' | 하체작업 ' + won0(hb) + (hbn > 1 ? ' (' + hbn + '건)' : '') : ' | 하체작업 제외') + (recFee ? ' | 구난 ' + won0(recBase) + (winchFee ? ' + 윈치 ' + won0(winchFee) : ' (윈치 제외)') : '');
  var basis = carBasisNote(low);
  var head = feeHeadText(lbl, f, low)
    + '편도 ' + numTxt(km) + 'km 견인 비용은 ' + money + ' | 합계 ' + won0(total) + '입니다.';
  var s = (RKDIST_PREFIX ? RKDIST_PREFIX + '\n' : '') + head + '\n';
  s += rkBulletBlock([
    rkBulletRow('거리 구간', kmLabel(km, r)),
    hbn ? rkBulletRow('하체작업', f.name + ' 건당 ' + won0(hbFee(sec)) + ' (1건 기본 적용)',
                      RK_HB_NOTICE) : '',
    recFee ? rkBulletRow('구난 작업', f.name + ' 기본 ' + won0(recBase) + (winchFee ? ' + 윈치(40%) ' + won0(winchFee) + ' 포함 (소계 ' + won0(recFee) + ')' : ' (윈치 미사용 반영)'), '침수·인양·특수장비 사용 시 현장 여건에 따라 추가 협의') : '',
    recFee ? rkBulletRow('장비 사용 여부 확인 알림', (winchFee ? '윈치 사용료가 기본 포함되었습니다. 미끄러짐·진흙 등은 윈치만 사용할 수도 있으니 실제 투입 장비(윈치만 사용 / 크레인+윈치 / 윈치 안 씀)를 다시 확인해 알려 주시면 최종 요금에 반영합니다.' : '윈치 미사용으로 최종 요금에 반영되었습니다. 크레인 등 추가 장비 사용 시 말씀해 주세요.')) : '',
    loadLineText(cond, low),
    names.length ? rkBulletRow('할증', names.join(' | ')) : ''
  ]);
  var cl = feeCondLine(cond);
  if (cl) s += '적용 조건: ' + cl + '\n';
  var wl2 = wxLineText();
  if (wl2) s += wl2 + '\n';
  s += rkExtrasBlock(total);
  s += rkNoteBlock();
  s += '※ 부가세 포함' + (adj.length ? ' | 할증 포함' : '') + ' | 국토교통부 표준요금 기준\n';
  s += '※ 추가사항(적재 여부·특장차·야간·현장 상황 등)을 포함해 차량 정보를 상세하고 정확히 알려 주셔야 최종 견적 산출이 됩니다.\n';
  s += ' 특장차(윙바디·탑차·특수차 등) 여부, 적재 여부(빈 차 / 적재 중량), 위험물 차량 여부, 그 외 빠진 조건이 있으면 말씀해 주세요.\n';
  var stwK = selfTowBlock(low);
  if (stwK) s += stwK;
  s += '\n거리별 요금표나 할증 기준을 더 자세히 안내해 드릴까요?';
  rkQuoteTotal = total;
  try { rkCalcSyncFromQuote(); } catch (e) {}
  var bub = addBub('ai', s);
  appendDetailButton(bub);
  appendFeeActions(bub, sec, withCrane, risk, null,
    quoteFeeModel({sec: sec, km: km, cond: cond, label: lbl, withCrane: withCrane, hbn: hbn, extras: rkExtras}));
  appendLoadAsk(bub, low, 'km', {km: km, crane: withCrane});
  /* v49(#25098) — 목적지까지 잰 거리로 낸 견적은  내비 실행과 함께 */
  if (RKDIST_TARGET && bub) {
    var dnRow = bub.querySelector('.bub-acts');
    if (!dnRow) { dnRow = document.createElement('div'); dnRow.className = 'bub-acts'; bub.appendChild(dnRow); }
    var dnB = document.createElement('button');
    dnB.type = 'button';
    dnB.className = 'bub-act navi';
    dnB.textContent = ' 내비 실행 — ' + RKDIST_TARGET.name;
    dnB.onclick = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); openNaviSheet(RKDIST_TARGET); };
    dnRow.appendChild(dnB);
    try { appendMapCard(bub, RKDIST_TARGET.name); } catch (e) {}
  }

  var sp = (lbl ? (basis ? lbl + ', ' + basis + '입니다. ' : lbl + josaEun(lbl) + ' ' + f.name + '에 해당하며, ')
                 : f.name + ' 차량 기준으로, ')
    + '편도 ' + numTxt(km) + '킬로 견인운임 ' + won0(r.fare) + (hbn ? ', 하체작업 ' + won0(hb) : '');
  if (names.length) sp += ', 할증 ' + won0(sum);
  sp += ', 합계 ' + won0(total) + '입니다.';
  if (hbn) sp += ' 하체작업은 1건만 기본 포함했습니다. ' + RK_HB_NOTICE;
  if (rkExtras.length) sp += rkExtrasSpoken(total);
  if (stwK) sp += ' 셀프렉카(어부바카) 견인은 이 표와 달라 전화·현장 협의가 필요합니다.';
  else sp += ' 자세한 구간표는 화면에서 확인해 주세요.';
  if (RKDIST_PREFIX) sp = '목적지까지 예상 거리 ' + numTxt(km) + '킬로 기준입니다. ' + sp;
  say(sp, null, true);
  try { rkQuoteOpenAskLater(); } catch (e) {}
}
function feeTotal(sec, cond, withHb) {
  var hbN = (typeof withHb === 'number') ? withHb : (withHb === false ? 0 : 1);
  var base = FEE[sec - 1].d10 + hbN * hbFee(sec);
  var adj = feeAdj(cond, sec), sum = 0, i;
  for (i = 0; i < adj.length; i++) {
    adj[i].amt = Math.round(base * adj[i].r / 100 / 100) * 100;  /* 계산기와 같은 100원 단위 */
    sum += adj[i].amt;
  }
  return {base: base, adj: adj, total: base + sum};
}
function feeCondLine(cond) {
  var parts = [];
  if (cond.load === 1) parts.push('적재 중(화물 | 짐' + (cond.loadTon ? ' ' + numTxt(cond.loadTon) + '톤' : '') + ')');
  if (cond.load === 2) parts.push('적재중량 30% 이상(12톤 이상 30% 할증)');
  if (cond.special) parts.push('특장차 30%(사전 협의)');
  if (cond.hwy) parts.push('고속도로 본선 10%');
  if (cond.wx) parts.push('악천후 30%');
  return parts.join(' | ');
}
function replyFee(sec, withCrane, risk, low) {
  if (!rkReRendering) rkExtras = [];          /* 새 견적이면 기타사항도 새로 시작 */
  if (!rkReRendering) rkNoteMemo = '';        /* v48(#24718) — 새 견적이면 비고도 새로 시작 */
  rkQuoteCtx = {fn: 'fee', sec: sec, crane: !!withCrane, risk: risk || null, low: low};
  var f = FEE[sec - 1];
  var c = qctxUpd(low || (askedLog.length ? askedLog[askedLog.length - 1] : ''));
  c.tier = sec;
  c.km = 0;
  var cond = condCtx(c);
  var hbn = hbCount(c);
  var tot = feeTotal(sec, cond, hbn);
  var lbl = quoteCarLabel(low);
  if (lbl) c.label = lbl;
  if (rkQuoteCtx) rkQuoteCtx.label = lbl || c.label || '';
  lastDetail = {kind: 'fee', sec: sec, crane: !!withCrane, risk: risk || null, cond: cond, label: lbl, km: 0};
  window._lastQuoteTier = sec;
  var sl = surgeLine();
  /* 첫 문장: 고객이 말한 차종 | 톤수 → 구간 → 10km 기본 견인 비용 */
  var money = won0(f.d10) + (hbn ? ' | 하체작업 포함 ' + won0(tot.base) : '');
  var basis = carBasisNote(low);
  var head = feeHeadText(lbl, f, low)
    + '10km 기본 견인 비용은 ' + money + '입니다.';
  var s = head + '\n';
  var names = [], i;
  for (i = 0; i < tot.adj.length; i++) names.push(tot.adj[i].k);
  s += rkBulletBlock([
    hbn ? rkBulletRow('하체작업', f.name + ' 건당 ' + won0(hbFee(sec)) + ' (1건 기본 적용)',
                      RK_HB_NOTICE) : '',
    /* v43(#23553) — '크레인 쓰면?'처럼 구난장비를 물으면 그 구간 장비 사용료를 같은 답변에 보여 준다 */
    (withCrane && f.crane) ? rkBulletRow('크레인 등 구난장비 (4시간 기준)', won0(f.crane) + ' 별도', '장비 종류 · 현장 여건에 따라 사전 협의') : '',
    loadLineText(cond, low),
    tot.adj.length ? ('• 할증 적용 시 ' + names.join(' | ') + ' → ' + won0(tot.total)) : ''
  ]);
  var cl = feeCondLine(cond);
  if (cl) s += '적용 조건: ' + cl + '\n';
  if (sl.on) s += sl.text + '\n';
  var wl1 = wxLineText();
  if (wl1) s += wl1 + '\n';
  s += rkExtrasBlock(tot.total);
  s += rkNoteBlock();
  s += '※ 부가세 포함 | 국토교통부 표준요금 기준\n';
  s += '※ 추가사항(적재 여부·특장차·야간·현장 상황 등)을 포함해 차량 정보를 상세하고 정확히 알려 주셔야 최종 견적 산출이 됩니다.\n';
  s += ' 특장차(윙바디·탑차·특수차 등) 여부, 적재 여부(빈 차 / 적재 중량), 위험물 차량 여부, 그 외 빠진 조건이 있으면 말씀해 주세요.\n';
  var stw1 = selfTowBlock(low);
  if (stw1) s += stw1;
  else s += '\n견인 거리는 몇 km인가요? 어디까지 이동 예정인지(거리 | 적재 여부 | 특장차 | 고속도로 여부)를 알려주시면 전체 km와 할증까지 합산해 안내해 드립니다.';
  rkQuoteTotal = tot.total;
  try { rkCalcSyncFromQuote(); } catch (e) {}
  var bub = addBub('ai', s);
  appendDetailButton(bub);
  appendFeeActions(bub, sec, withCrane, risk, null,
    quoteFeeModel({sec: sec, km: 0, cond: cond, label: lbl, withCrane: withCrane, hbn: hbn, extras: rkExtras}));
  appendLoadAsk(bub, low, 'fee', {crane: withCrane});
  /* 소리는 같은 내용 2~3문장만 — 5초 안에 끝난다 */
  var sp = (lbl ? (basis ? lbl + ', ' + basis + '입니다. ' : lbl + josaEun(lbl) + ' ' + f.name + '에 해당하며, ')
                 : f.name + ' 차량의 ')
    + '10km 기본 견인 비용은 ' + won0(f.d10) + (hbn ? ', 하체작업 포함 ' + won0(tot.base) : '') + '입니다. ';
  if (hbn) sp += '하체작업은 1건만 기본 포함했습니다. ' + RK_HB_NOTICE + ' ';
  if (tot.adj.length) sp += '할증 적용 시 ' + won0(tot.total) + '입니다. ';
  if (rkExtras.length) sp += rkExtrasSpoken(tot.total);
  if (sl.on) sp += sl.text + ' ';
  if (stw1) sp += '다만 셀프렉카(어부바카) 견인은 일반 견인 요금표와 달라 전화·현장 협의가 필요합니다. 1599-4984로 전화 주시면 바로 안내해 드리겠습니다.';
  else sp += '견인 거리는 몇 킬로인가요? 어디까지 이동하시는지 알려 주시면 전체 거리와 할증까지 합산해 안내해 드립니다.';
  say(sp, null, true);
  try { rkQuoteOpenAskLater(); } catch (e) {}
}
var RESCUE_RE = /긴급\s*구난|구난|빠짐|빠졌|빠져|빠진|빠\s*[지져]|전복|전도|추락|인양|도랑|배수로|논밭|논\s*밭|웅덩이|개천|하천|저수지|계곡|침수|수몰|갯벌|진흙|눈길|빙판|미끄|기울|쏠림|넘어질|뒤집|윈치|크레인|물\s*에|물속/;
function rescueWord(t) {
  var s = String(t || '').toLowerCase().replace(/카고\s*크레인|카고크레인/g, '카고차');  /* 카고크레인은 구난이 아니라 차종 */
  return RESCUE_RE.test(s);
}
function isRescueTalk(t) {
  var s = String(t || '').toLowerCase();
  if (!rescueWord(s)) return false;
  if (/견인/.test(s)) return false;   /* '견인'을 함께 말하면 견인 요금으로 */
  return true;
}
function rescueUnits(t) {
  var s = String(t || '');
  var n = (s.match(/투입\s*(\d{1,2})\s*대/) || [])[1];
  var w = (s.match(/윈치\s*(?:사용)?\s*(\d{1,2})\s*대/) || [])[1];
  var c = (s.match(/크레인\s*(?:사용)?\s*(\d{1,2})\s*대/) || [])[1];
  var u = {n: n ? parseInt(n, 10) : 1,
           w: w ? parseInt(w, 10) : 0,
           c: /크레인\s*안\s*함/.test(s) ? 0 : (c ? parseInt(c, 10) : 1)};
  if (!(w ? true : false) && /윈치\s*안\s*함/.test(s)) u.w = 0;
  u.n = Math.max(1, Math.min(5, u.n));
  u.w = Math.max(0, Math.min(5, u.w));
  u.c = Math.max(0, Math.min(5, u.c));
  u.multi = (u.n > 1 || u.w > 0 || u.c !== 1);
  return u;
}
function rescueFeeLines(sec, u) {
  /* 사장님 확정 기준(12/07 · #24145 · #24216):
     기본 구난 운임(구난장비 4시간) + 크레인 사용료(기본의 40% 고정) + 윈치 사용료(기본의 40%)
     + 크레인 추가 시간당 요금 별도 — 전 차종 공통. */
  var base1 = rescueEquipFee(sec);       /* 기본 구난 운임 (구난장비 4시간) */
  var part1 = rescueWinchFee(sec);       /* 크레인 | 윈치 사용료 = 기본의 40% */
  var hour1 = rescueHourFee(sec);
  var baseTot = base1 * u.n;
  var craneTot = part1 * u.c;
  var winchTot = part1 * u.w;
  return {base1: base1, part1: part1, crane1: part1, winch1: part1, hour1: hour1,
          baseTot: baseTot, craneTot: craneTot, winchTot: winchTot,
          total: baseTot + craneTot + winchTot};
}
function rescueSceneText(t) {
  var s = String(t || '').toLowerCase();
  var out = [];
  if (/물\s*에|물속|개천|하천|계곡|저수지|침수|수몰/.test(s)) {
    out.push('• 사람이 먼저입니다. 차가 물에 들어갔으면 시동을 다시 걸지 말고 차에서 바로 나와 안전한 곳으로 대피하세요. 사람이 위급하면 119에 먼저 신고해 주세요.');
    out.push('• 차량은 수중 인양으로 크레인 작업이 필요합니다. 수심 | 유속 | 진입로를 확인한 뒤 장비를 투입합니다.');
  }
  if (/기울|쏠림|넘어질|전도|전복|뒤집|추락/.test(s)) {
    out.push('• 차가 기울거나 넘어진 상태는 추가 전도 위험이 있습니다. 차에서 나와 안전거리를 두고 기다려 주세요.');
    out.push('• 차체를 지지(고임목)한 뒤 크레인 | 윈치로 바로 세우는 작업이 필요할 수 있습니다.');
  } else if (/바퀴|도랑|배수로|갓길|턱|빠짐|빠졌|빠져|빠진/.test(s) && !/물\s*에|물속|개천|하천|계곡|저수지|침수|수만/.test(s)) {
    out.push('• 바퀴가 빠지거나 도랑 | 배수로 | 턱에 걸린 경우는 윈치로 빼내고, 바퀴가 2개 이상 빠졌거나 차체가 걸려 있으면 크레인을 함께 씁니다.');
  }
  if (/진흙|갯벌|모래|논|밭|눈길|빙판|미끄/.test(s)) {
    out.push('• 진흙 | 갯벌 | 모래 | 논밭 | 눈길 | 빙판은 지반이 약해 윈치만으로 되지 않는 경우가 많아, 지반 상태에 따라 장비를 추가 투입합니다.');
  }
  return out.join('\n');
}
var RECOVER_COST_RE = /적재물\s*(?:수습|비용|요금|하역|정리)|화물\s*(?:수습|하역|정리|비용|요금)|짐\s*(?:수습|정리|비용)|낙하물|낙하\s*(?:물|사고)|쏟아|유실\s*방지|수습\s*(?:비용|요금|장비)/;
function isRecoverCostAsk(low) { return RECOVER_COST_RE.test(String(low || '')); }
var RECOVER_COST_NOTE = ' 적재물 수습 비용은 화물 종류·낙하 및 파손 범위·투입 인력 및 특수 장비 등 다양한 현장 환경 변수로 인해, 현장 사진 확인 후 상담을 통해 별도 안내 가능합니다.';
function replyRecoverCost(low) {
  var t = RECOVER_COST_NOTE + '\n';
  t += '• 화물 종류(일반 | 위험물 | 냉동 | 액체 등)와 쏟아진 범위, 파손 정도에 따라 지게차 | 크레인 | 인력 | 환적 대차 등 투입 장비가 달라집니다.\n';
  t += '• 윙이 터져 적재물이 쏟아지는 것을 막는 윙 감싸기 작업은 구난 작업과 연계해 하나로 볼 수 있고, 그 밖의 별도 수습(인력 | 지게차 | 대차 | 폐기물 처리)과 추가 크레인 | 중장비 투입은 별건 품목(유상 실비)으로 구분 적용됩니다.\n';
  t += '• 적재물 배상 특약 | 안심운송특약 가입 여부와 보험사 인정 기준은 보험사별로 달라, 차주(피보험자)가 본인 보험 담당자에게 먼저 확인해 주세요.\n';
  t += '• 인명 피해 위험이 있거나 위험물(염산 | 황산 | 질산 | 페놀수지류 등)이 쏟아졌으면 119에 먼저 신고하고, 2차 사고 방지를 위해 안전한 곳으로 대피해 주세요.\n';
  t += ' ' + PHOTO_TIP + '\n';
  t += '※ 부가세 포함 | 현장 확인 후 사전 협의로 확정\n';
  t += '\n' + BIZ_TAIL;
  var bub = addBub('ai', t);
  if (bub) {
    var row = bub.querySelector('.bub-acts');
    if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
    vhConsultAction(row);   /* 대표번호 1599-4984 — 전문상담 | 상황실 | 대표번호 선택 창 */
  }
  appendSmsAction(bub, '01049491079', ' 010-4949-1079 상황실', smsBody('[렉카연대 적재물 수습 상담]'));
  say('적재물 수습 비용은 화물 종류와 낙하·파손 범위, 투입 인력과 특수 장비 같은 현장 변수에 따라 달라서, 현장 사진을 보고 상담으로 별도 안내해 드립니다. 대표번호 1599-4984로 전화 주시면 바로 확인해 드리겠습니다.');
}
function rescueSummary(sec, lbl, low) {
  var f = FEE[sec - 1];
  var u = rescueUnits(low), m = rescueFeeLines(sec, u);
  var t = '[렉카연대] 구난 비용 안내\n';
  t += '• ' + (lbl ? lbl + ' · ' : '') + f.name + ' (' + f.range + ') 긴급구난\n';
  t += '• 기본 구난 운임 (4시간): ' + krw(m.baseTot) + '\n';
  if (u.n > 1) t += '  (1대분 ' + krw(m.base1) + ' × ' + u.n + '대)\n';
  if (u.c) {
    t += '• 크레인 사용료 (구난 운임의 40%' + (u.c > 1 ? ' · ' + u.c + '대' : '') + '): ' + krw(m.craneTot) + '\n';
    t += '  (4시간 초과 1시간당 ' + krw(m.hour1) + ' 별도)\n';
  } else {
    t += '• 크레인 사용료: 없음 (윈치만 사용)\n';
  }
  t += u.w ? '• 윈치 사용료 (구난 운임의 40%' + (u.w > 1 ? ' · ' + u.w + '대' : '') + '): ' + krw(m.winchTot) + '\n'
             : '• 윈치 사용료: 없음 (사용 시 1대 ' + krw(m.winch1) + ')\n';
  t += '• 예상 합계: ' + krw(m.total) + '\n';
  t += '• 이동 견인: 별도 품목 — 구난 후 이동 시 견인 요금 별도\n';
  t += '  (구난장비 사용료에는 야간 | 휴일 | 고속도로 본선 | 악천후 할증 없음)\n';
  t += '• 특수한 상황은 기능 인력 | 특수 장비가 별도 투입되어 현장 사진 확인 후 상담 협의\n';
  if (photoFiles.length) t += '• ' + photoLine() + '\n';
  t += '• 접수: 1599-4984 | 010-4949-1079';
  return t;
}
function replyRescueFee(sec, risk, low) {
  if (!rkReRendering) rkExtras = [];          /* 새 견적이면 기타사항도 새로 시작 */
  if (!rkReRendering) rkNoteMemo = '';        /* v48(#24718) — 새 견적이면 비고도 새로 시작 */
  rkQuoteCtx = {fn: 'rescue', sec: sec, crane: true, risk: risk || null,
                low: String(low || (askedLog.length ? askedLog[askedLog.length - 1] : ''))};
  var f = FEE[sec - 1];
  var q = String(low || (askedLog.length ? askedLog[askedLog.length - 1] : ''));
  var u = rescueUnits(q);
  var m = rescueFeeLines(sec, u);
  var c = qctxUpd(q);
  c.tier = sec;
  c.km = 0;
  window._lastQuoteTier = sec;
  var lbl = quoteCarLabel(q);
  if (lbl) c.label = lbl;
  /* v53(#25782) — 구난 요금도 표준요금계산서에 그대로 기록 (구난차 · 크레인 · 윈치 대수) */
  if (rkQuoteCtx) {
    rkQuoteCtx.label = lbl || c.label || '';
    rkQuoteCtx.cond = {};
    rkQuoteCtx.hbN = 0;
    rkQuoteCtx.craneN = u.c || u.n || 1;
    rkQuoteCtx.winchN = u.w || 0;
  }
  var basis = carBasisNote(q);
  var head = (lbl ? lbl + ' · ' : '') + '긴급구난 · ' + f.name + ' (' + f.range + ') 구난 비용입니다.';
  if (basis) head += ' ' + basis + '입니다.';
  var s = head + '\n';
  var scene = rescueSceneText(q);
  if (scene) s += scene + '\n\n';
  if (!u.multi) {
    s += rkBulletBlock([
      rkBulletRow('기본 구난 운임 (4시간 기준)', won0(m.baseTot)),
      rkBulletRow('크레인 사용료 (구난 운임의 40% 고정)', won0(m.craneTot), '4시간 초과 1시간당 ' + won0(m.hour1) + ' 별도'),
      rkBulletRow('윈치 사용료 (구난 운임의 40%)', won0(m.part1)),
      rkBulletRow('예상 합계 (기본 + 크레인)', won0(m.baseTot + m.craneTot)),
      rkBulletRow('크레인 + 윈치 함께 사용 시', won0(m.baseTot + m.craneTot + m.part1))
    ]);
  } else {
    s += rkBulletBlock([
      rkBulletRow('기본 구난 운임 (구난차 ' + u.n + '대 투입 · 4시간)', won0(m.baseTot) + (u.n > 1 ? ' (1대분 ' + won0(m.base1) + ' × ' + u.n + '대)' : '')),
      u.c ? rkBulletRow('크레인 사용료 (구난 운임의 40% 고정' + (u.c > 1 ? ' · ' + u.c + '대' : '') + ')', won0(m.craneTot), '4시간 초과 1시간당 ' + won0(m.hour1) + ' 별도')
          : rkBulletRow('크레인 사용료', '없음 (윈치만 사용)'),
      rkBulletRow('윈치 사용료 (구난 운임의 40%' + (u.w > 1 ? ' · ' + u.w + '대' : '') + ')', won0(m.winchTot)),
      rkBulletRow('예상 합계 (구난)', won0(m.total))
    ]);
  }
  s += '• 견인(이동)은 별도 품목\n  (구난 후 이동 견인 시 견인 요금 별도)\n  (구난장비 사용료에는 야간·휴일·고속도로 본선·악천후 할증 없음)\n\n';
  if (/적재|만짐/.test(q)) s += '• 적재 중이면 적재 중량을 합한 총중량으로 구간이 올라갈 수 있습니다(적재중량 30% 이상은 5구간 기준 협의).\n';
  if (isRecoverCostAsk(q)) s += RECOVER_COST_NOTE + '\n';
  s += rkExtrasBlock(u.multi ? m.total : (m.baseTot + m.craneTot));
  s += rkNoteBlock();
  s += '※ 특수한 상황에서는 기능 인력과 특수 장비가 별도로 투입될 수 있어, 현장 사진 확인 후 상담을 통해 별도 협의해야 합니다.\n';
  s += '※ 부가세 포함 | 국토교통부 구난요금(구난형 특수자동차 운임·요금표) 기준\n';
  s += '\n ' + PHOTO_TIP + '\n';
  s += '\n' + BIZ_TAIL;
  rkQuoteTotal = u.multi ? m.total : (m.baseTot + m.craneTot);
  try { rkCalcSyncFromQuote(); } catch (e) {}
  var bub = addBub('ai', s);
  appendFeeActions(bub, sec, true, risk, rescueSummary(sec, lbl, q), quoteRescueModel(sec, lbl, q, rkExtras));
  appendLoadAsk(bub, q, 'rescue', {});
  var sp = (lbl ? (basis ? lbl + ', ' + basis + '입니다. ' : lbl + josaEun(lbl) + ' ' + f.name + '에 해당하며, ')
                 : f.name + ' 차량은 ')
    + '기본 구난 운임이 4시간 기준 ' + won0(m.baseTot) + (u.n > 1 ? ' (' + u.n + '대 투입)' : '') + ', ';
  sp += '크레인 사용료가 구난 운임의 40%로 ' + won0(m.craneTot) + '입니다. ';
  if (m.winchTot) sp += '윈치 ' + u.w + '대 사용료 ' + won0(m.winchTot) + '이 더해져 합계 ' + won0(m.total) + '이고, ';
  else sp += '윈치까지 쓰면 ' + won0(m.part1) + '이 더해져 합계 ' + won0(m.total) + '이고, ';
  sp += '4시간을 넘기면 1시간당 ' + won0(m.hour1) + '이 추가됩니다. ';
  if (rkExtras.length) sp += rkExtrasSpoken(u.multi ? m.total : (m.baseTot + m.craneTot));
  sp += '구난장비 사용료에는 야간이나 휴일, 악천후 할증이 붙지 않고, 견인과 구난은 별도 품으로 계산합니다.';
  say(sp, null, true);
  try { rkQuoteOpenAskLater(); } catch (e) {}
}
function appendCalcButton(bub, sec) {
  if (!bub) return;
  var row = bub.querySelector('.bub-acts');
  if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
  var b = document.createElement('button');
  b.type = 'button';
  b.className = 'bub-act calc';
  b.textContent = ' 표준요금계산기 열기';
  b.onclick = function () { try { openCalculator(sec); } catch (e) {} };
  row.insertBefore(b, row.firstChild);
}
function appendSmsAction(bub, phone, label, body) {
  if (!bub) return;
  var row = bub.querySelector('.bub-acts');
  if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
  var srow = row.querySelector('.bub-sms-row');
  if (!srow) { srow = document.createElement('div'); srow.className = 'bub-sms-row'; row.appendChild(srow); }
  var a = document.createElement('a');
  a.className = 'bub-act sms';
  a.href = 'sms:' + phone + '?body=' + encodeURIComponent(body);
  a.textContent = label;
  srow.appendChild(a);
  var log = document.getElementById('v-log');
  if (log) scrollBubIntoRead(log, bub);   /* 버튼이 붙어도 긴 답변 첫 줄이 가려지지 않게 */
  return a;
}
function replyExpert(text) {
  var body = '[렉카연대 전문상담 접수]\n';
  body += '• 문의: ' + (askedLog.slice(-3).join(' | ') || '전문 상담') + '\n';
  body += infoBlock() + '\n';
  body += '• 상담: 렉카연대 회장 010-8753-4982 | 대표 1599-4984';
  var bub = addBub('ai', text);
  appendSmsAction(bub, '01087534982', ' 010-8753-4982', body);
  say(text);
}
function smsBody(head) {
  var t = head + '\n';
  if (photoFiles.length) t += '• ' + photoLine() + '\n';
  t += '• 문의: ' + (askedLog.slice(-3).join(' | ') || '출장정비 | 타이어') + '\n';
  t += infoBlock() + '\n';
  t += '• 요금: 출장비용 | 정비 | 수리 | 타이어 작업비 모두 현장 확인 후 출동 기사와 사전 협의\n';
  t += '• 접수: 1599-4984 | 010-4949-1079 | 010-8753-4982';
  return t;
}
function replyTire(low) {
  var text = '네, 렉카연대는 승용차부터 대형 화물차 | 특수차량까지 현장 출장정비(이동정비)와 타이어 펑크 수리, 스페어 타이어 및 대형 타이어 교체를 전국 어디서나 즉시 출동해 처리합니다.'
    + ' 출장비용과 정비 | 수리 | 타이어 작업비는 모두 차종(승용 | 화물 톤수), 타이어 규격 | 위치(앞 | 뒤 | 복륜), 현장 상황, 부품(타이어 | 튜브 등) 여부에 따라 출동 기사와 사전 협의로 정합니다.'
    + ' 야간 | 휴일 | 고속도로 본선 | 악천후 작업은 할증 대상이고, 대형 타이어 | 복륜 | 특수차량은 필요한 장비와 인력도 함께 협의합니다.'
    + '\n※ 금액은 미리 고정해 안내하지 않고, 현장 확인 후 출동 기사와 협의해 확정합니다.'
    + '\n아래 문자 버튼으로 차종 | 톤수 | 타이어 규격 | 위치 | 증상을 보내 주시면 바로 배차해 드립니다.';
  if (/사고|구난|견인|전복|충돌/.test(low || '')) {
    text += ' 사고로 차량 이동이 필요하면 견인 | 구난도 함께 출동합니다.';
  }
  text += '\n\n[차종·규격별 적정 타이어 공기압(에어주입 기준)]\n• 승용·SUV (195/65R15 ~ 255/45R20): 32~38 PSI (SUV·고속·만차 36~40 PSI)\n• 1~1.2톤 소형트럭(포터·봉고): 앞 195/70R15C 60~65 PSI | 뒤 복륜 145R13C·155R13C·5.00R12 65~80 PSI\n• 2.5~3.5톤(마이티·더쎈): 205/75R17.5 · 215/75R17.5 · 225/75R17.5 → 95~115 PSI\n• 4.5~5톤(메가트럭·파비스·구쎈): 245/70R19.5 · 265/70R19.5 · 9.5R17.5 → 110~125 PSI\n• 8~25톤 대형트럭·트랙터·덤프(엑시언트·맥쎈·스카니아·볼보·벤츠·만·이베코):\n  - 앞축(조향): 315/80R22.5 · 385/65R22.5 · 12R22.5 → 120~130 PSI\n  - 구동·후축: 12R22.5 · 295/80R22.5 · 315/70R22.5 · 11R22.5 → 115~125 PSI\n  - 가변축·트레일러: 245/70R17.5 · 235/75R17.5 · 385/65R22.5 → 120~130 PSI\n  ※ 동절기에는 냉간 기준 3~5 PSI 보충 권장, 최종 한도는 타이어 사이드월 MAX PSI 표기 확인 필수\n\n[취급·대응 국산 및 수입 타이어 브랜드]\n• 국산: 한국타이어(스마트플렉스 AH/DH/TH·라우펜) · 금호타이어(KRS/KRD/KRA·마제스티·크루젠) · 넥센타이어(로드스턴·엔페라·로디안)\n• 수입: 미쉐린(Michelin) · 브리지스톤(Bridgestone) · 굿이어(Goodyear) · 콘티넨탈(Continental) · 피렐리(Pirelli) · 던롭(Dunlop) · 요코하마(Yokohama) · 토요(Toyo) · 팔켄(Falken) · 트라이앵글(Triangle) · 링롱(Linglong) · 웨스트레이크(Westlake) · 사일룬(Sailun) · 기티(Giti) · 더블코인(Double Coin)';
  lastDetail = {kind: 'text', full: text};
  var brief = '네, 렉카연대는 승용차부터 대형 화물차 | 특수차량까지 현장 출장정비(이동정비)와 타이어 펑크 수리 | 교체를 전국 어디서나 출동해 처리합니다.'
    + '\n출장비와 작업비는 차종 | 타이어 규격 | 현장 상황 | 부품 여부에 따라 출동 기사와 사전 협의로 정합니다.'
    + '\n\n더 자세히 안내해 드릴까요?';
  var bub = addBub('ai', brief);
  appendDetailButton(bub);
  appendSmsAction(bub, '01049491079', ' 010-4949-1079', smsBody('[렉카연대 출장정비 출동 요청]'));
  appendSmsAction(bub, '01087534982', ' 010-8753-4982', smsBody('[렉카연대 출장정비 상담 접수]'));
  say(brief);
}
var BATTERY_CAT = null;
function batteryCat() {
  if (BATTERY_CAT) return BATTERY_CAT;
  for (var i = 0; i < NEARBY_CATS.length; i++) {
    if (/밧데리|배터리/.test(NEARBY_CATS[i].re.source)) { BATTERY_CAT = NEARBY_CATS[i]; break; }
  }
  return BATTERY_CAT;
}
function replyBattery() {
  var cat = batteryCat();
  var head = '지금 계신 곳 주변 배터리 전문점 | 자동차 정비소를 찾아볼게요.';
  var bub = addBub('ai', head + '\n방전으로 시동이 안 걸리면 현장 출동 점프(충전) | 배터리 교체도 바로 도와드립니다.\n' + LIFE_TAIL);
  if (!bub) return;
  appendSearchActions(bub, '배터리 전문점', 'place');
  appendTelAction(bub, '010-4949-1079', ' 010-4949-1079 출동 접수');
  try { appendMapCard(bub, '배터리 전문점'); } catch (e) {}
  if (cat) nearbyStart(bub, cat);
  say(head);
}
var EMERGENCY_RE = /배터리|밧데리|방전|점프|타이어|펑크|빵구|바람\s*빠|스페어|스패어|비상\s*급유|급유|기름\s*(이|가)?\s*(떨어|없|부족|다\s*썼)|연료\s*(가|이)?\s*(떨어|없|부족)|주유|잠금|문\s*잠|차\s*키|차키|열쇠|스마트\s*키|키\s*분실|출장\s*정비|이동\s*정비|출장\s*수리|긴급\s*출동/;
function isEmergencyAsk(low) { return EMERGENCY_RE.test(low); }
function isTowFeeAsk(low) {
  return /견인|렉카|견인차|구난|크레인|이동/.test(low)
    && /요금|비용|얼마|견적|가격|톤|km|킬로|구간|거리/.test(low);
}
function isNearbyShopAsk(low) {
  return /잘하는|잘\s*하는|맛집|저렴한|싼곳|싼\s*곳|싼데|큰곳|큰\s*곳|대형|유명한|인기|추천|괜찮은|친절한|주변|내주변|근처|가까운|가까이|제일가까운|젤가까운|인근|인접한|인접|빠른곳|빠른\s*곳|빠른\s*데|매장|전문점|업체|파는\s*(곳|데)|어디서\s*(사|파|교체)/.test(low);
}
function replyEmergencyCheck() {
  var text = '해당 긴급출동 작업(배터리·타이어 펑크·비상급유·잠금해제·출장정비 등)은 차종·규격·현장 위치에 따라 달라 '
    + '출동 기사님과 확인이 필요합니다.'
    + '\n 타이어 | 펑크 부위와 계기판, 차량 주변 여건을 사진으로 함께 보내 주시면 기사님이 규격과 장비를 미리 맞춰 바로 출동합니다.'
    + '\n아래 대표번호 1599-4984 버튼을 누르시면 전문상담 | 상황실 | 대표번호 중에서 골라 가장 가까운 출동 기사님과 바로 연결해 드립니다.';
  rkVehLeft = 1;                     /* 답변 아래 '차량 정보 입력(현장 출동 접수)' 막대 */
  var bub = addBub('ai', text);
  if (!bub) return;
  /* v44(#23690) — 말풍선 안 개별 전화 버튼 2개는 걷어냈다.
     전화는 말풍선 맨 아래 '대표번호 1599-4984' 막대(3개 번호 선택 창)와 첫 화면 버튼으로. */
  say(text);
}
var TIRE_SMALL = {label: '승용·소형차 타이어 매장·정비소', radius: 7000,
  q: 'nwr["shop"~"^(tyres|car_repair)$"](around:RADIUS,LAT,LNG);nwr["name"~"타이어"](around:RADIUS,LAT,LNG);'};
var TIRE_BIG = {label: '중·대형 화물차 타이어·정비소', radius: 18000,
  q: 'nwr["shop"~"^(tyres|truck_repair|car_repair)$"](around:RADIUS,LAT,LNG);'
   + 'nwr["name"~"타이어"](around:RADIUS,LAT,LNG);'
   + 'nwr["service:vehicle:truck"="yes"](around:RADIUS,LAT,LNG);',
  note: '현장 출장 타이어 교체 | 펑크 수리는 출동기사와 협의해 진행합니다. 010-4949-1079로 바로 연결해 드려요.'};
function replyTireAsk() {
  awaiting = 'tire';
  var text = '타이어 매장을 찾아 드릴게요.\n승용·소형 차량이신가요, 아니면 중·대형 화물차이신가요?';
  lastDetail = {kind: 'text', full: text + '\n승용·소형은 승용차 타이어 매장 | 카센터, 중·대형은 화물차 타이어 | 정비소를 지금 계신 곳 주변에서 가까운 순으로 찾아 드립니다.'};
  var bub = addBub('ai', text);
  if (!bub) return;
  var row = bub.querySelector('.bub-acts');
  if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
  var pick = [['small', ' 승용·소형차'], ['big', ' 중·대형 화물차']];
  for (var i = 0; i < pick.length; i++) {
    (function (kind, label) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'bub-act tire ' + kind;
      b.textContent = label;
      b.onclick = function () {
        var all = row.querySelectorAll('.bub-act.tire'), k;
        for (k = 0; k < all.length; k++) { all[k].disabled = true; all[k].classList.add('done'); }
        tirePick(kind);
      };
      row.appendChild(b);
    })(pick[i][0], pick[i][1]);
  }
  say(text);
}
function tirePick(kind) {
  awaiting = '';
  var big = (kind === 'big');
  var cat = big ? TIRE_BIG : TIRE_SMALL;
  var head = big
    ? '중·대형 화물차 기준으로 지금 계신 곳 주변 타이어 | 정비소를 찾아볼게요.'
    : '승용·소형차 기준으로 지금 계신 곳 주변 타이어 매장 | 카센터를 찾아볼게요.';
  var bub = addBub('ai', head + '\n' + LIFE_TAIL);
  if (!bub) return;
  var kw = big ? '화물차 타이어 정비' : '타이어 매장';
  appendSearchActions(bub, kw, 'place');
  if (big) appendTelAction(bub, '010-4949-1079', ' 010-4949-1079 출동 접수');
  try { appendMapCard(bub, kw); } catch (e) {}
  nearbyStart(bub, cat);
  say(head);
}
function replyPlan(low) {
  var t = '네, 렉카연대는 폐차와 사고차량 수리를 한 번에 도와드립니다.'
    + ' 사고차량은 견인 후 협력 공업사 입고까지 연결하고, 수리비 무료견적을 받아 보실 수 있습니다.'
    + ' 폐차는 차량 견인과 폐차장 연계, 말소 등록 안내까지 진행합니다.'
    + ' 보험 접수와 사고 처리 서류도 함께 챙겨 드립니다.'
    + ' 폐차 | 사고차량 수리 무료견적은 전문상담 010-8753-4982로 바로 연결해 드립니다.'
    + ' 차종과 차량 상태, 위치를 알려 주시면 바로 상담해 드립니다.'
    + '\n의뢰 시 준비사항 — 폐차는 자동차등록증 사진과 차량 전 | 후 | 좌 | 우 전체 사진을, 사고차량 수리 무료견적은 자동차등록증 사진과 사고 부위를 폭넓게 촬영한 차량 전체 사진을 준비해 주세요.'
    + ' 준비한 사진과 등록증을 아래 대표번호·문자 버튼으로 보내주시면 바로 안내해 드립니다.'
    + ' 사진에 잘 안 보이는 부분(하부 | 내부 | 엔진 | 시동 여부 등 특이사항)은 별도 설명을 함께 적어 주세요.'
    + '\n※ 수리 무료견적은 비용 없이 안내해 드리며, 견인 | 작업 요금은 차종 | 거리 | 현장 확인 후 협의합니다.'
    + '\n아래 전문상담 전화 | 문자 버튼으로 바로 연결하실 수 있습니다.';
  lastDetail = {kind: 'text', full: t};
  var brief = '네, 렉카연대는 폐차와 공업사(사고차량 수리·정비)를 견인부터 입고까지 한 번에 도와드립니다.'
    + '\n정확한 견적을 위해 **차량의 연식 · 마력수 · 차종(톤수) · 특장 여부(윙바디/냉동탑/카고/크레인 등)**를 꼭 알려 주세요.'
    + '\n(함께 자동차등록증 사진과 차량 전·후·좌·우·사고 부위 사진을 준비해 주시면 더욱 빠릅니다.)'
    + '\n\n더 자세히 안내해 드릴까요?';
  var bub = addBub('ai', brief);
  appendDetailButton(bub);
  /* v44(#23690) — 말풍선 안 개별 전화 버튼은 걷어냈다(대표번호 막대 | 첫 화면 버튼으로) */
  appendSmsAction(bub, '01087534982', ' 010-8753-4982', smsBody('[렉카연대 폐차 | 사고차 수리 무료견적 접수]') + '\n• 준비: 폐차는 자동차등록증+차량 전 | 후 | 좌 | 우 사진 | 사고차는 자동차등록증+사고 부위 폭넓은 차량 전체 사진 | 사진에 안 보이는 부분(하부 | 내부 | 엔진 | 시동 여부 등)은 별도 설명');
  appendSmsAction(bub, '01049491079', ' 010-4949-1079', smsBody('[렉카연대 폐차 | 사고차 수리 무료견적]'));
  try { nearbyStart(bub, '자동차 부품 공업사'); } catch(e) {}
  say(brief);
}
function ctxText() {
  var tc = timeContext();
  var s = '지금 연결 시각은 ' + tc.label + '으로 ' + (tc.rush ? surgeNow(tc) + ' 시간대입니다.' : '할증 시간대가 아닙니다.');
  if (wxText()) s += ' 현재 위치 기상은 ' + wxText() + (wxNow.bad ? '로 악천후 할증 대상입니다.' : '입니다.');
  else s += ' 위치를 확인해 주시면 현재 기상과 악천후 할증 여부도 함께 짚어 드립니다.';
  return s;
}
function phoneAsk(low) {
  var s = String(low || '');
  if (/문자|카톡|sms|메세지|메시지/i.test(s)) return '';   /* 문자 요청은 문자 흐름에 맡긴다 */
  var d = s.replace(/[^0-9]/g, '');
  if (!d) return '';
  var shortAsk = s.replace(/\s+/g, '').length <= 24;
  var callish = /전화|번호|연결|콜|통화|상담|문의|직통|대표/.test(s);
  if (!shortAsk && !callish) return '';
  if (/1599/.test(d)) return 'main';
  if (/8753/.test(d)) return 'expert';
  if (/4949/.test(d)) return 'direct';
  if (/4984$/.test(d)) return 'main';       /* 대표번호 뒷자리 */
  if (/4982$/.test(d)) return 'expert';     /* 전문상담 뒷자리 */
  if (/1079$/.test(d)) return 'direct';     /* 폰 직통 뒷자리 */
  return '';
}
function phoneAny(low) {
  var s = String(low || '');
  if (/문자|카톡|sms|메세지|메시지/i.test(s)) return '';
  var m = s.match(/(?:^|[^0-9])((?:01[016789]|02|0[3-9]\d)[-\s]?\d{3,4}[-\s]?\d{4})(?![0-9])/);
  if (!m) m = s.match(/(?:^|[^0-9])(1[5-9]\d{2})[-\s]?(\d{4})(?![0-9])/);   /* 1588-1234 같은 8자리 */
  if (!m) return '';
  var d = m[1].replace(/[^0-9]/g, '') + (m[2] ? m[2] : '');
  if (d.length < 8 || d.length > 11) return '';
  d = rkTel8To010(d);                    /* v75 — '4949-1079'처럼 8자리면 010-4949-1079 */
  if (/^(15994984|01049491079|01087534982)$/.test(d)) return '';   /* 렉카연대 자체 번호 */
  var num;
  if (d.length === 11) num = d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  else if (d.length === 10) {
    if (d.slice(0, 2) === '02') num = '02-' + d.slice(2, 6) + '-' + d.slice(6);
    else num = d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
  } else if (d.length === 9) num = d.slice(0, 2) + '-' + d.slice(2, 5) + '-' + d.slice(5);
  else num = d.slice(0, 4) + '-' + d.slice(4);
  return num;
}
function replyCallAny(num) {
  var tel = 'tel:' + String(num).replace(/[^0-9]/g, '');
  var text = '요청하신 ' + num + ' 번호로 바로 전화 연결하실 수 있습니다.\n아래 버튼을 누르면 ' + num + '로 전화가 걸립니다.';
  var bub = addBub('ai', text);
  if (bub) {
    var row = bub.querySelector('.bub-acts');
    if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
    var a = document.createElement('a');
    a.className = 'bub-act call';
    a.href = tel;
    a.innerHTML = rkIcoUse('i-phone', 14, '') + '<span>' + num + ' 전화 걸기</span>';
    row.appendChild(a);
  }
  /* v546 — 묻지 않고 바로 말로 전화걸기 화면을 열고 tel: 로 연결 */
  try { rkPhoneAskGo(num); } catch (eP) { say(text); }
}
function replyCall(kind) {
  var num, tel, head;
  if (kind === 'main') {
    num = '1599-4984'; tel = 'tel:15994984';
    head = '대표번호 1599-4984입니다. 전국 24시 렉카연대 대표번호로 바로 연결해 드립니다.';
  } else if (kind === 'expert') {
    num = '010-8753-4982'; tel = 'tel:01087534982';
    head = '전문 상담 직통 010-8753-4982입니다. 특수 구난 | 요금 협의 | 법인 물류 제휴 | 상세 견적을 이 번호로 바로 상담받으실 수 있습니다.';
  } else {
    num = '010-4949-1079'; tel = 'tel:01049491079';
    head = '폰 직통 010-4949-1079입니다. 위치 | 차량 접수와 출동 상담을 이 번호로 바로 받으실 수 있습니다.';
  }
  var text = head + '\n아래 버튼을 누르면 바로 ' + num + '로 전화가 걸립니다.';
  var bub = addBub('ai', text);
  if (bub) {
    var row = bub.querySelector('.bub-acts');
    if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
    var a = document.createElement('a');
    a.className = 'bub-act call';
    a.href = tel;
    a.textContent = ' ' + num + ' 전화';
    row.appendChild(a);
  }
  var smsNum = (kind === 'expert') ? '01087534982' : '01049491079';
  appendSmsAction(bub, smsNum, ' ' + (kind === 'expert' ? '010-8753-4982' : '010-4949-1079'), smsBody('[렉카연대 전화 상담 접수]'));
  say(head);
}
var PLACE_RE = /잘하는|잘\s*하는|맛집|저렴한|싼곳|싼\s*곳|싼데|큰곳|큰\s*곳|대형|유명한|인기|추천|괜찮은|친절한|주변|내주변|근처|가까운|가까이|제일가까운|젤가까운|인근|인접한|인접|빠른곳|빠른\s*곳|빠른\s*데|커피|카페|편의점|식당|맛집|병원|약국|화장실|주유소|충전소|정비소|공업사|차량수리|수리|카센터|카센타|주차장|마트|은행|ATM|숙소|모텔|호텔|세차|빨래방|노래방|고속도로|휴게소|나들목|톨게이트|저수지|낚시터|철물점|공구상|공구점|자재|밧데리|배터리|인력|용역|사무실|업체|매장|\bIC\b|ic\b/i;
function rkVagueWant(txt) {
  var t = String(txt || '').replace(/\s+/g, ' ').trim().toLowerCase();
  if (!t || t.length > 40) return '';
  /* '~할 건데'·'~하려고'·'~할 거야'·'~볼까'처럼 앞으로 할 일만 말한 꼴 */
  var future = /(건데|거야|거임|겁니다|하려고|하려는데|려는데|할까|볼까|할래|볼래)\s*$/.test(t);
  if (!future) return '';
  /* 어디서인지(동네 | 지역 | 주변) 이미 말했으면 그대로 찾아 드린다 */
  if (/(서울|부산|대구|인천|광주|대전|울산|세종|수원|성남|용인|화성|평택|안산|시흥|고양|부천|김포|이천|안성|파주|분당|일산|판교|동탄|하남|남양주|광명|군포|오산|원주|춘천|강릉|속초|청주|충주|천안|아산|당진|서산|논산|전주|익산|군산|김제|목포|순천|여수|광양|나주|포항|경주|구미|안동|김천|창원|김해|양산|거제|진주|통영|마산|제주|서귀포|강남|서초|송파|강동|영등포|마포|노원|강서|수성|달서|유성|대덕|남동|부평|연수|광산|울주|목감동|동네|근처|주변|이근처|현위치|여기)/.test(t)) return '';
  /* 무엇을 틀지(노래 | 영상 | 유튜브) 물어보는 꼴이면 'play' */
  if (/(노래|음악|뮤직|영상|유튜브|틀|재생)/.test(t)) return 'play';
  /* 찾기 | 검색 | 추천 | 알아보기 꼴이면 'search' */
  if (/(검색|찾|알아보|알아봐|추천|어디|골라)/.test(t)) return 'search';
  return '';
}
function searchKeyword(t) {
  /* v359 — '카센타'는 '카센터'로 맞춰 지도 검색어를 깔끔하게 */
  var q = String(t || '')
    .replace(/카\s*센타/g, '카센터')
    .replace(/잘하는\s*곳|잘하는|잘\s*하는|저렴한|싼\s*곳|싼곳|싼데|큰\s*곳|큰곳|유명한|인기|추천|괜찮은|친절한|내\s*위치|현재\s*위치|이\s*근처|여기|주변|내주변|근처|가까운|가까이|제일가까운|젤가까운|인근|인접한|인접|빠른곳|빠른\s*곳|빠른\s*데/g, ' ')
    .replace(/찾아\s*줘|찾아\s*봐|찾아|검색해\s*줘|검색해|검색|알려\s*줘|알려줘|알려|보여\s*줘|보여줘|보여|추천해\s*줘|추천해|추천|해\s*줘|해줘|주세요|부탁해|좀/g, ' ')
    .replace(/어디(에|서|에선)?\s*(있|계)\S*/g, ' ')
    .replace(/어디(야|예요|인가요)?/g, ' ')
    .replace(/[?!.,~]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  /* 끝에 남은 조사(이 | 가 | 을 | 를 | 은 | 는 | 에서 …)를 떼어
     '편의점이'가 아니라 '편의점'으로 보여 주고 검색한다 */
  var bare = q.replace(/(에서|에게|으로|께서|이|가|을|를|은|는|도|만)$/, '').trim();
  if (bare.length >= 2) q = bare;
  return q.slice(0, 40);
}
function searchAsk(low) {
  var t = String(low || '').trim();
  if (!t) return null;
  /* 전용 흐름을 가로채지 않는다 — 견인 | 요금 | 출장정비 | 고장 | 날씨 등 */
  if (/견인|구난|요금|비용|얼마|견적|출동|렉카|크레인|타이어|배터리|잠금|폐차|보험|톤|km|킬로|날씨|기상|수리|공업사|고장|시동|멈춰|멈췄|사고|전복|침수|빠졌/.test(t)) return null;
  /* v77 — "맛집 검색할 건데"·"노래 틀 건데"처럼 무엇을 | 어디서인지 없이 의사만 말했으면
     빈 검색창으로 튀지 않고 respond 가 바로 되물어보게 한다(rkVagueWant). */
  if (rkVagueWant(t)) return null;
  var place = PLACE_RE.test(t);
  var askish = /찾아|검색|알려|어디|추천|보여|업체|매장|가게|사무실|전문점/.test(t);
  if (!place && !askish) return null;
  /* 순수 '내 위치' 조회는 위치 안내가 맡는다 */
  if (!place && /위치|어디야|어디인지/.test(t) && !/주변|내주변|근처|가까운|제일가까운|인근|인접한|인접|빠른곳|빠른\s*곳/.test(t)) return null;
  /* v77 — 장소 | 업종 낱말이 하나도 없는 '알려줘'가지 일반 질문은 주변 검색으로 새지 않고
     AI 두뇌 | 일반 안내로 넘긴다('라면 끓이는 법 알려줘' 같은 일상 질문). */
  if (!place && askish) return null;
  return {kw: searchKeyword(t), place: place, raw: t};
}
var NEARBY_CATS = [
  {re: /휴게소|졸음\s*쉼터|쉼터/, label: '고속도로 휴게소', radius: 30000, local: 'rest',
   q: 'nwr["highway"~"^(services|rest_area)$"](around:RADIUS,LAT,LNG);'},
  {re: /고속도로|나들목|인터체인지|톨게이트|\bIC\b|아이씨|하이패스/i, label: '고속도로·IC', radius: 25000, local: 'ic',
   q: 'nwr["highway"="motorway_junction"](around:RADIUS,LAT,LNG);'},
  {re: /편의점|CU|GS25|세븐일레븐|이마트\s*24|미니스톱/i, label: '편의점', radius: 2500,
   q: 'nwr["shop"="convenience"](around:RADIUS,LAT,LNG);'
    + 'nwr["name"~"편의점|CU|GS25|세븐일레븐"](around:RADIUS,LAT,LNG);'},
  {re: /주유소|주유|기름|충전소|LPG/i, label: '주유소·충전소', radius: 4000,
   q: 'nwr["amenity"~"^(fuel|charging_station)$"](around:RADIUS,LAT,LNG);'},
  {re: /약국/, label: '약국', radius: 5000,
   q: 'nwr["amenity"="pharmacy"](around:RADIUS,LAT,LNG);'
    + 'nwr["name"~"약국"](around:RADIUS,LAT,LNG);'
    + 'nwr["healthcare"="pharmacy"](around:RADIUS,LAT,LNG);'},
  {re: /카페|커피|커피숍|커피\s*숍/, label: '카페', radius: 3000,
   q: 'nwr["amenity"="cafe"](around:RADIUS,LAT,LNG);'},
  {re: /기사\s*식당|식당|맛집|음식점|국밥|백반/, label: '식당', radius: 3000,
   q: 'nwr["amenity"~"^(restaurant|fast_food)$"](around:RADIUS,LAT,LNG);'
    + 'nwr["name"~"식당|국밥|백반|분식"](around:RADIUS,LAT,LNG);'},
  {re: /정비소|카\s*센[터타]|공업사|정비/, label: '카센터·정비소', radius: 6000,
   q: 'nwr["shop"~"^(car_repair|tyres)$"](around:RADIUS,LAT,LNG);'},
  {re: /병원|의원|응급실|응급\s*의료|정형외과|한방병원|한의원|외과|내과|치과|요양병원|교통사고\s*병원/, label: '병원', radius: 5000,
   q: 'nwr["amenity"~"^(hospital|clinic|doctors)$"](around:RADIUS,LAT,LNG);'
    + 'nwr["emergency"="yes"](around:RADIUS,LAT,LNG);'
    + 'nwr["name"~"병원|의원|한의원|정형외과|한방|응급"](around:RADIUS,LAT,LNG);'},
  {re: /주차장|주차/, label: '주차장', radius: 2500,
   q: 'nwr["amenity"="parking"](around:RADIUS,LAT,LNG);'},
  {re: /마트|슈퍼/, label: '마트', radius: 3000,
   q: 'nwr["shop"="supermarket"](around:RADIUS,LAT,LNG);'},
  {re: /은행|ATM|현금\s*인출/i, label: '은행·ATM', radius: 3000,
   q: 'nwr["amenity"~"^(bank|atm)$"](around:RADIUS,LAT,LNG);'},
  {re: /화장실/, label: '공중화장실', radius: 1500,
   q: 'nwr["amenity"="toilets"](around:RADIUS,LAT,LNG);'},
  {re: /세차/, label: '세차장', radius: 4000,
   q: 'nwr["amenity"="car_wash"](around:RADIUS,LAT,LNG);'},
  {re: /빨래방|세탁/, label: '빨래방', radius: 2500,
   q: 'nwr["shop"~"^(laundry|dry_cleaning)$"](around:RADIUS,LAT,LNG);'},
  {re: /숙소|모텔|호텔|여관|펜션|게스트\s*하우스/, label: '숙소·모텔', radius: 8000,
   q: 'nwr["tourism"~"^(hotel|motel|guest_house|hostel)$"](around:RADIUS,LAT,LNG);'},
  {re: /철물점|철물|공구상|공구점|자재|목재/, label: '철물점·공구상', radius: 6000,
   q: 'nwr["shop"~"^(hardware|doityourself|trade)$"](around:RADIUS,LAT,LNG);'
    + 'nwr["name"~"철물|공구"](around:RADIUS,LAT,LNG);'},
  {re: /밧데리|배터리/, label: '배터리 전문점·정비소', radius: 7000,
   q: 'nwr["shop"~"^(car_parts|car_repair|tyres)$"](around:RADIUS,LAT,LNG);'
    + 'nwr["name"~"밧데리|배터리"](around:RADIUS,LAT,LNG);',
   note: '배터리 방전 현장 출동 점프(충전) | 교체도 바로 도와드립니다. 010-4949-1079로 연결해 드려요.'},
  {re: /저수지|소류지|수원지|농업용수|관개/, label: '저수지', radius: 15000,
   q: 'nwr["natural"="water"]["water"="reservoir"](around:RADIUS,LAT,LNG);'
    + 'nwr["landuse"="reservoir"](around:RADIUS,LAT,LNG);'
    + 'nwr["name"~"저수지"](around:RADIUS,LAT,LNG);'},
  {re: /노래방/, label: '노래방', radius: 2500,
   q: 'nwr["amenity"="karaoke_box"](around:RADIUS,LAT,LNG);'},
  /* v486 — 경찰서·소방서·시청 (문의 "가까운 경찰서/소방서/시청" ) */
  {re: /경찰서|파출소|지구대|치안센터/, label: '경찰서·파출소', radius: 6000,
   q: 'nwr["amenity"="police"](around:RADIUS,LAT,LNG);'
    + 'nwr["name"~"경찰서|파출소|지구대"](around:RADIUS,LAT,LNG);'},
  {re: /소방서|안전센터|119\s*센터/, label: '소방서·119안전센터', radius: 8000,
   q: 'nwr["amenity"="fire_station"](around:RADIUS,LAT,LNG);'
    + 'nwr["name"~"소방서|119안전센터"](around:RADIUS,LAT,LNG);'},
  {re: /시청|구청|군청|주민센터|행정복지센터|동사무소|면사무소/, label: '시청·구청·주민센터', radius: 8000,
   q: 'nwr["amenity"="townhall"](around:RADIUS,LAT,LNG);'
    + 'nwr["name"~"시청|구청|주민센터|행정복지센터"](around:RADIUS,LAT,LNG);'}
];
function nearbyCat(t) {
  var s = String(t || '');
  for (var i = 0; i < NEARBY_CATS.length; i++) if (NEARBY_CATS[i].re.test(s)) return NEARBY_CATS[i];
  return null;
}
var NEARBY_IC_DATA = '(서)울주분기점,355145,1291072;88분기점,375838,1268150;가락,351691,1288832;가산,360961,1285338;가양대교 북단,375734,1268685;가양대교남단,375654,1268592;가양대교북단,375785,1268591;가양대교분기점,375634,1268628;가조 나들목,357039,1280272;가좌,374854,1266749;가평 휴게소 (상행),377039,1275456;가평 휴게소 (하행),377003,1275446;가학,374235,1268541;각화,351760,1269407;갈래교차로,371951,1288670;감곡IC,371252,1276681;감암교차로,349387,1278684;감전램프,351507,1289828;강동고덕,375663,1271547;강동고덕나들목,375684,1271532;강릉,377501,1288393;강릉대관령휴게소(강릉방향),377573,1288021;강릉대관령휴게소(인천방향),377614,1288098;강릉분기점,377716,1288320;강매IC,376041,1268361;강변북로분기점,375459,1270336;강상촌분기점,366199,1273976;강서,375438,1268159;강일,375721,1271666;강일IC,375725,1271639;강일분기점,375756,1271692;강진 무위사,346971,1267158;강진분기점,347064,1267504;강촌IC,377349,1276254;개화,375956,1267990;개화IC,375949,1267998;거의,361327,1284092;거창 나들목,356789,1279349;거창분기점,356021,1278795;건천,358034,1291475;건천IC,358432,1290858;검단·양촌,376008,1266180;검성,361133,1284428;경기광주분기점,373808,1273167;경대교지하차도,358839,1286009;경산 나들목,358772,1287857;경주IC,358060,1291862;경화IC,351650,1286797;계룡,362525,1272800;계양,375445,1267485;고덕 나들목,367621,1267050;고등,374219,1270896;고령 나들목,357015,1282487;고령 분기점,357584,1283720;고매교차로,372335,1271145;고모,378084,1271593;고삼하이패스,370738,1272968;고서분기점,352245,1269597;고선교차로,369581,1290031;고성IC,350076,1283497;고성교차로,334355,1264227;고암교차로,378136,1270737;고양,376564,1268178;고양분기점,376679,1268543;고읍교차로,378028,1270753;고창,354402,1266640;고창분기점,354168,1266535;고한교차로,372102,1288399;고흥IC,348243,1273424;곡성IC,352264,1272227;곡성기차마을휴게소 (논산방향),352577,1271551;곡성기차마을휴게소 (순천방향),352597,1271479;곤양 나들목,350562,1279652;곤지암,373504,1273217;곤지암분기점,373085,1273544;공주,364923,1271216;공주분기점,364857,1270914;공항신도시분기점,374854,1264890;공항입구분기점,375080,1265143;과천,374183,1269948;관악IC,374681,1269471;광교IC,373022,1270481;광교·상현,373021,1270581;광남,373936,1271924;광덕교차로,368294,1276144;광령2교차로,334560,1264428;광령3교차로,334459,1264345;광령4교차로,334431,1264314;광릉교차로,377418,1272057;광명,374394,1268509;광명교,374852,1268737;광명분기점,374528,1268530;광명역,374046,1268803;광사교차로,377825,1270766;광산IC,352174,1268279;광양IC,349733,1276041;광재,353052,1288970;광주IC,374478,1272701;광진교 북단,375479,1271104;광창,374471,1270054;광천IC,364965,1265849;광평교차로,333340,1263551;괴산 나들목,368677,1279220;괴산교차로,368606,1279255;괴평,361476,1283648;교리교차로,350682,1269760;교리교차로,365825,1286632;구두미교차로,375760,1282520;구례화엄사 나들목,352497,1274195;구리,376157,1271415;구미IC,361078,1283611;구병산하이패스,364456,1278714;구산IC,376821,1266798;구서,352538,1291000;구서IC,352484,1290969;구성교차로,366911,1275151;구정 휴게소 (삼척 방향),377250,1288499;구정 휴게소 (속초 방향),377194,1288565;구진관IC,376496,1271612;구평,360976,1284530;구평교차로,360890,1284474;국동교차로,366786,1275207;국민대입구,376089,1269985;군북 나들목,352826,1283265;군산,360115,1267984;군위 나들목,361973,1285584;군위 분기점,361595,1285584;군자교,375606,1270715;군자분기점,373677,1267678;군포,373256,1269216;궁촌,372389,1271627;궁촌,373168,1292702;근덕나들목,373956,1292020;금강IC,362797,1276703;금계교차로,365955,1286718;금곡,372789,1269505;금곡IC,372895,1269486;금광,359669,1294523;금남IC,376576,1273663;금대송정교차로,367644,1275701;금마교차로,359839,1270567;금봉교차로,353131,1287631;금산,375148,1265323;금산 나들목,361017,1275215;금산IC,361072,1275155;금산사,357364,1269886;금암교차로,367567,1275627;금왕꽃동네IC,369546,1275509;금정,348801,1267511;금정,352837,1291121;금천,350359,1267779;금천,374626,1268887;금천교교차로,374674,1268846;금천램프,374383,1269059;금촌,377478,1267924;금토분기점,374132,1270821;금호분기점,358935,1285250;기산교차로,372255,1270484;기장,352811,1292177;기장분기점,352801,1292223;기장분기점 기장,352763,1292234;기장철마,352840,1291489;기흥,372268,1271042;기흥 휴게소 (부산 방향),372383,1271055;기흥(동탄),372178,1270979;길음,376043,1270269;길호IC,349261,1277051;김제,357751,1270021;김제분기점,358448,1268444;김천 분기점,361596,1282665;김천IC,361339,1280932;김포,375970,1267749;김포공항,375837,1267908;김포한강신도시,376471,1267062;김해가야,352709,1290014;김해분기점,352245,1289141;나주IC,351019,1266961;낙동분기점,363661,1282379;낙성대JC,374712,1269579;낙하IC,378395,1267322;남강릉,376941,1288913;남경주,357319,1293137;남고양IC,375834,1268537;남고창IC,354005,1266786;남공주,364262,1270810;남광명분기점,374130,1268587;남광산,351843,1267472;남광산 IC,351817,1267449;남구리,375767,1271389;남구미IC,360699,1283709;남군포,373251,1269260;남김천IC,360578,1282684;남나주,349744,1267720;남대구,358327,1285222;남대전IC,362632,1274751;남동,374338,1267137;남면교차로,372627,1287509;남밀양,354507,1287740;남별내,376718,1271373;남봉담,371997,1269470;남북10교차로,359303,1265879;남북1교차로,357278,1266056;남북2교차로,357422,1266184;남북3교차로,357765,1266243;남북4교차로,357934,1266188;남북5교차로,358243,1266080;남북6교차로,358458,1266009;남북7교차로,358683,1265911;남북8교차로,358860,1265873;남북9교차로,359080,1265880;남비봉,371994,1268892;남사진위,370994,1271194;남산교차로,352754,1286690;남상주,363682,1281395;남성주IC,358423,1283246;남세종IC,364254,1272897;남안동 나들목,364757,1286202;남안산 분기점,373025,1267455;남안산IC,373304,1267506;남안성IC,369768,1272435;남안성분기점,369750,1273153;남양산,353282,1290296;남양산 IC,353235,1290230;남양양IC,379136,1287906;남양주,375999,1271549;남양평나들목,374815,1274666;남여주 나들목,372530,1275878;남영덕,362798,1293644;남용인(원삼),371484,1272788;남원 나들목,354294,1273927;남원 분기점,354055,1273077;남원역교차로,354154,1273583;남원주 나들목,373248,1279293;남이분기점,365994,1274219;남이천,371847,1274414;남장성IC,352259,1267910;남장성JC,352593,1267968;남장유,351800,1288217;남전주,357570,1271155;남제천 나들목,370751,1281829;남지IC,353991,1284831;남진례,352239,1287743;남천안,367535,1271649;남청라,375157,1266250;남청주IC,365351,1274305;남춘천,377522,1277245;남포항,359445,1293907;남포항교차로,359477,1293888;남풍세,367221,1271390;남한강휴게소,374816,1274667;남항대교,350855,1290407;내리,372364,1269188;내부순환로분기점,375521,1270450;내서 분기점,352577,1285165;내서분기점,352618,1285114;내성교차로,367706,1275891;내장산IC,355096,1268021;내촌,377729,1272325;내촌IC,377890,1281398;내포,378529,1267656;내포IC,378474,1267665;냉정분기점,352200,1287965;넛재교차로,370141,1289784;노곡,371947,1293338;노량교차로,349491,1278651;노오지분기점,375698,1267522;노은 분기점,370360,1278097;노포,352874,1290997;노포분기점,352885,1290980;녹천교,376433,1270564;논산,361217,1271333;논산분기점,360817,1271021;누산교차로,376682,1266477;능곡IC,376220,1268029;다덕교차로,369140,1288153;다부 나들목,360460,1285186;다사,358532,1284696;다송교차로,360399,1269534;다시IC,350190,1266428;단성IC,352892,1279534;단양 나들목,369179,1283653;달뫼,376577,1273280;달서,358307,1284869;달성,357698,1284736;담양분기점,352522,1269693;당동IC,378643,1267625;당수IC,372942,1269431;당진IC,368936,1267081;당진분기점,368501,1266208;대감분기점,352697,1289831;대공원,374365,1270015;대곶,376471,1266033;대관령IC,376787,1286935;대덕분기점,352467,1270392;대동,352551,1289834;대동분기점,352828,1289856;대리교차로,352507,1288419;대봉교지하차도,358550,1286069;대산IC,369360,1264603;대소IC,369831,1274714;대소분기점,369417,1274731;대송,359537,1293648;대신IC,373848,1275807;대연램프,351474,1290945;대왕판교,374106,1270896;대원,374207,1271549;대저분기점,352194,1289742;대전IC,363654,1274494;대전교차로,359816,1289089;대천 휴게소 (목포 방향),363778,1265561;대천 휴게소 (서울 방향),363702,1265576;대천IC,363343,1265737;대청,351792,1287854;대촌,350853,1268240;대촌분기점,372151,1272046;대현교차로,370567,1290030;대호지IC,369133,1265223;대흥 교차로,358752,1270462;덕소삼패,375933,1272091;덕암교차로,352539,1288200;덕유산IC,358410,1276466;덕천,352161,1289990;덕평IC,372420,1273635;덕평자연휴게소,372402,1273878;도개 나들목,363144,1283214;도농IC,376130,1271772;도당교차로,368073,1276187;도동분기점,359127,1286620;도롱IC,349037,1275264;도롱교차로,348986,1275466;도리분기점,373956,1268446;도안교차로,368206,1276131;도암,373131,1274374;도원교차로,367038,1275377;도일교차로,370659,1270960;도지,373071,1274918;도척,372866,1273259;도청교지하차도,358894,1285964;도화,374636,1266730;독립기념관,367598,1272159;동경주,357823,1294241;동고령 나들목,357532,1283591;동고성 나들목,349709,1283852;동고성IC,349731,1283829;동곤지암IC,373808,1274006;동광1교차로,333237,1263517;동광IC,333107,1263452;동광양IC,349663,1276539;동광주,351831,1269267;동군산,359467,1268343;동군위IC,360979,1286614;동군포IC,373287,1269374;동김천IC,361356,1281759;동김해,352253,1288967;동나주,350193,1268205;동남원IC,354775,1274794;동대구 IC,358668,1286861;동대구 분기점,358844,1286926;동두천,379072,1270289;동둔내IC,375234,1282770;동래IC,352048,1290770;동림,351928,1268621;동마산 나들목,352528,1285958;동명동호 동명동호분기점,359756,1285509;동명동호IC,359595,1285626;동명동호분기점,359605,1285533;동별내IC,376868,1271334;동부산 나들목,352015,1292032;동부천,375110,1268179;동상주IC,363759,1282954;동서4교교차로,358538,1266423;동서천IC,360426,1267853;동서천분기점,360585,1267730;동수IC,349758,1266808;동수교차로,349761,1266811;동수원,373004,1270494;동순천 나들목,349500,1275520;동시흥 분기점,373946,1268608;동신교지하차도,358655,1286124;동안동IC,364366,1288874;동안산·당수,373017,1269355;동양평IC,373995,1277538;동여주IC,374002,1276726;동영월교차로,371845,1285104;동영천,359942,1289581;동완주분기점,358050,1272551;동의정부,377206,1271124;동작대교 북단,375161,1269798;동작대교남단,375055,1269803;동작대교분기점,375058,1269835;동전주,358477,1271892;동전주IC 교차로,358466,1271822;동창IC,376136,1271367;동창원,352780,1286965;동천안,367524,1272746;동청송영양,364940,1291227;동충주IC,370642,1279216;동탄,372065,1271366;동탄분기점,371775,1270955;동판교,374108,1271041;동함평IC,350514,1265464;동해,359867,1294622;동해 휴게소 (삼척 방향),376058,1290705;동해IC,375119,1290951;동해IC입구,375090,1291034;동호대교 분기점,375320,1270243;동호평,376536,1272546;동홍천IC,377585,1279650;동화IC,352752,1267262;두물머리,375636,1273812;두암교차로,351618,1269391;둔내IC,374933,1282072;둔대분기점,373231,1269105;둔산,359012,1286905;렛츠런파크교차로,334144,1263987;마곡사IC,364935,1270271;마도,371883,1267901;마도분기점,371884,1267766;마동IC,349308,1277038;마석IC,376424,1272972;마성IC,372833,1271754;마장,375764,1270344;마장분기점,372599,1274106;마포대교 북단,375374,1269413;만가대교차로,377287,1270808;만불교차로,359098,1290236;만종분기점,373646,1279022;망미램프,351798,1291139;망상IC,375827,1290933;망향 휴게소 (부상 방향),368578,1271838;매송IC,372792,1268980;먹골교차로,376487,1271740;면온IC,375615,1283646;면천IC,368227,1266484;명덕교차로,349630,1278137;명법교차로,352085,1288368;명지,372277,1271878;명호IC,350889,1289082;목감,373967,1268716;목감휴게소,373861,1268682;목포,348408,1264246;무대,376153,1272095;무도교차로,371862,1282813;무안,350064,1264923;무안공항IC,350031,1263925;무주IC,359777,1276456;무창포IC,362386,1265615;묵동IC,376177,1270924;묵방리교차로,366906,1275306;문경새재IC,367014,1281113;문곡교차로,372627,1287373;문막IC,373114,1278261;문발IC,377242,1266884;문산IC,351722,1281600;문수,355171,1292496;문암공원분기점,366762,1274448;문의 청남대,365297,1275083;문평IC,350673,1265975;문학,374354,1266796;문현램프,351406,1290696;문흥,351929,1269320;문흥분기점,351931,1269323;물금 IC,353077,1290120;미사교차로,375800,1271848;민락,377480,1271216;민락교차로,377474,1271038;밀양,355028,1287919;밀양분기점,355169,1287973;반월 교차로,358883,1270820;반포IC,375020,1270191;반포대교 북단,375169,1269898;반포대교남단,375106,1269996;발안IC,371242,1268821;방곡IC,367903,1276246;방축,374807,1266746;방화대교분기점,375823,1268247;배내골,355275,1290071;백병교차로,369787,1289938;백사,373095,1274685;백사IC,373118,1274616;백양사IC,354285,1268036;백운교차로,366080,1275292;백학,372317,1268824;벌교IC,348349,1272988;범내골램프,351504,1290587;범서하이패스,355704,1292273;법곳IC,376637,1267251;법원,378314,1268782;벽진,351271,1268385;별내,376577,1271184;보성IC,348140,1271056;보은,364570,1277186;복암교차로,350013,1266449;본덕,350841,1267703;본량,351911,1267432;본산교차로,353211,1287456;봉담,372276,1269578;봉대산분기점,376092,1268519;봉무IC,359238,1286335;봉성교차로,333506,1263592;봉양교차로,378590,1270597;봉현IC,373464,1273913;부곡IC,373232,1269619;부곡램프,352392,1290941;부덕IC,349753,1267285;부덕교차로,349753,1267287;부발,372892,1275234;부산신항IC,351207,1288475;부안,357266,1267692;부여IC,362983,1268524;부여구룡,362530,1268409;부여백제 휴게소 (서천방향),362609,1268010;부여백제 휴게소(공주방향),362562,1267967;부여분기점,362843,1268304;부원교차로,352135,1288888;부처소교차로,372163,1288329;부천,375241,1267770;부평,375238,1267224;부평교차로,377358,1272015;북강릉,378345,1288145;북건천,358631,1290972;북고양(설문),377183,1267978;북공주분기점,365040,1271047;북광산IC,352359,1268221;북광주IC,352618,1268926;북구미IC,361433,1283016;북김제,358400,1269177;북남원 나들목,354381,1273124;북다사,358862,1284647;북단양 나들목,370138,1282893;북대구,359088,1285798;북대전IC,364117,1273830;북로분기점,375937,1268333;북무안IC,350161,1264401;북변IC,376378,1267150;북상주IC,365303,1281697;북세종,366460,1272472;북세종분기점,366483,1272353;북수원IC,373178,1269928;북안,359273,1290107;북양양IC,381542,1285860;북양주,378567,1270463;북여주IC,373729,1275265;북영천IC,360319,1289149;북오산,371838,1270599;북용인,373327,1272200;북용인분기점,372744,1272468;북원주 나들목,374207,1279226;북의성 나들목,364191,1286833;북의왕,374063,1269878;북인천,375342,1265587;북인천,375520,1266059;북장성하이패스IC,353100,1267907;북진천IC,369458,1274494;북창원,352861,1286071;북천안,368979,1271892;북청계,373999,1270011;북청라,375588,1266230;북충주 나들목,370361,1277999;북통영IC,348917,1284124;북평IC,374731,1291345;북포항,362032,1293638;북함양분기점,355963,1277728;북현풍하이패스,357045,1284373;불갑산IC(목포,352430,1265107;불갑산IC(서울),352504,1265187;불로IC,359064,1286331;비룡분기점,363444,1274830;비봉,372426,1268821;사근,375629,1270493;사노IC,376415,1271391;사당IC,374701,1269856;사릉IC,376480,1271932;사리현,376879,1268427;사북교차로,372270,1288077;사상,351524,1289718;사천 IC,351146,1280871;산곡분기점,374813,1272432;산남IC,376969,1267043;산내분기점,362803,1274517;산단IC,378241,1267808;산막,371794,1283005;산본,373762,1269329;산북IC,373945,1274386;산월,352036,1268388;산월IC,351990,1268356;산월분기점,352009,1268373;산인 분기점,352714,1284720;산정교차로,348292,1263861;산청IC,354272,1278597;삼계교차로,352757,1288606;삼락,352002,1289770;삼랑진 나들목,353995,1288223;삼례,359257,1270787;삼막,374270,1269138;삼성IC,370206,1274826;삼척IC,374513,1291275;삽다리,377050,1267237;상갈,372706,1271167;상계교,376653,1270512;상관 나들목,357571,1272192;상동,353189,1289439;상매분기점,358923,1287018;상서IC,364227,1274183;상일,375494,1271793;상주IC,364224,1282139;상주분기점,363751,1282692;상촌IC,377085,1270573;상하,372523,1271406;새만금,358531,1267060;새말IC,374467,1280669;새별오름,333622,1263652;샘내,372418,1269346;생초IC,354816,1278249;서강대교 북단,375435,1269284;서공주,364567,1270598;서공주분기점,364848,1270641;서광산IC,351173,1267309;서광주,351848,1268826;서군위 나들목,362468,1284791;서김제,358351,1268397;서김포·통진,376699,1266258;서김해,352208,1288464;서남원 나들목,353612,1273375;서논산,362252,1270534;서대구,358797,1285296;서대전,362918,1273276;서대전분기점,362941,1273166;서마산 나들목,352371,1285640;서밀양,354959,1286797;서변,359321,1285987;서별내IC,376803,1271111;서부산,351559,1289530;서부여IC,362404,1267902;서분당(고기),373613,1270630;서산IC,368076,1265719;서산휴게소,367383,1265656;서상 나들목,356662,1276733;서세종IC,364945,1271958;서수원,372935,1269534;서수원IC,372929,1269523;서수지,373256,1270566;서순천IC,350032,1274804;서안동 나들목,365880,1286276;서안산IC,373516,1268029;서안성IC,370332,1271609;서양양IC,379936,1285314;서양주,378479,1269829;서여주 나들목,373049,1275822;서영암IC,347517,1265311;서영천 나들목,358972,1288930;서오산분기점,371767,1269982;서오창,367289,1274185;서오창IC,367248,1274144;서완주분기점,358082,1270262;서용인,372401,1271540;서용인분기점,372692,1271857;서용인분기점 마성,372669,1271898;서운분기점,375268,1267556;서운입장,369246,1272669;서울만남의광장휴게소,374613,1270418;서울산IC,355542,1291243;서울주분기점,355122,1291074;서원주IC,373940,1278590;서의성IC,364010,1284094;서이천,372771,1273914;서인천,375236,1266924;서전주,358264,1270332;서종나들목,376341,1273716;서진주IC,351824,1280412;서창분기점,374328,1267387;서천 휴게소 (목포 방향),361331,1266250;서천 휴게소 (서울 방향),361285,1266289;서천IC,360988,1266882;서천안,367612,1271407;서청주,366529,1274214;서초,374833,1270261;서충주IC,370101,1276691;서판교,373882,1270699;서평택IC,369992,1268690;서평택분기점,370538,1268887;서포항IC,360712,1292189;서하남,375124,1271525;서하남분기점,375161,1271657;서함양IC,355421,1277130;서호학산IC,347373,1265689;석곡IC,351274,1272469;석곡분기점,366072,1274165;석남,374972,1266758;석동,351613,1287054;석수,374240,1269058;석적IC,360354,1284122;석전교차로,350221,1267750;석판분기점,366023,1274407;석항교차로,371991,1286125;선단,378460,1271702;선산IC,362394,1282613;선암,374605,1270201;선운산,355094,1266834;설악IC,376691,1274959;섬말,374168,1271585;성남,374295,1271234;성남시청교차로,374226,1271322;성동IC,377890,1266794;성북교지하차도,358932,1285928;성산,375633,1269046;성산대교 북단,375580,1268937;성산대교남단,375476,1268888;성산대교북단,375524,1269007;성산대교분기점,375625,1268869;성서,358490,1285233;성수대교 분기점,375359,1270341;성수대교분기점,375414,1270332;성주IC,359198,1282488;성주사IC,351812,1286978;세계,359524,1294371;세종,365505,1272018;세종분기점,365037,1271837;소길교차로,334063,1263865;소물교차로,369686,1274394;소사교차로,351335,1287798;소사벌교차로,370092,1271233;소양,358647,1272347;소요산,379328,1270459;소하,374353,1268937;소하분기점,374361,1268986;소흘,377989,1271323;소흘분기점,378157,1271429;속리산,364555,1277864;속사IC,376311,1284895;속초IC,382029,1285188;송내,374883,1267471;송도,374065,1266467;송도IC,374034,1266523;송림,361671,1283602;송산IC,376919,1267079;송산마도,372088,1267602;송산포도 휴게소,372378,1267592;송악IC,369348,1267791;송암교차로,365963,1275260;송촌IC,377607,1267260;송추,377140,1269757;송탄IC,370344,1271096;송파,374755,1271297;송학IC,371748,1282550;송학교차로,371830,1282689;수동,376907,1273289;수동휴게소,377293,1272931;수반교차로,366971,1275030;수서IC,374911,1271040;수석,375964,1271779;수성,358358,1286933;수성교지하차도,358616,1286085;수원신갈,372644,1271038;수정,372612,1275237;수조교차로,357216,1266058;순창IC,353640,1271329;순천IC,349872,1275159;순천만IC,348969,1274822;순천분기점,349909,1275389;승주IC,350146,1273744;시화나들목,373076,1267291;시흥,374556,1267963;시흥하늘휴게소(브릿지스퀘어),373846,1268555;식만분기점,352154,1289082;신가IC,351747,1268329;신갈분기점,372897,1271037;신곡,376081,1267788;신곡IC,376039,1267870;신기교차로,367352,1275527;신남,372605,1293292;신내IC,376158,1271020;신녕 나들목,360431,1288098;신당1교차로,359000,1292409;신둔하이패스,372906,1273787;신리교차로,371714,1271240;신림 나들목,372245,1280886;신미 교차로,358937,1271018;신부곡,373323,1269689;신북,379111,1272188;신불,374559,1264889;신양IC,365955,1268682;신원,355745,1279253;신월,375249,1268314;신월교차로,376592,1271571;신장교차로,348366,1263577;신정교차로,354046,1273557;신천IC,374304,1267821;신천교지하차도,358748,1286087;신천교차로,350103,1267678;신촌IC,373232,1273885;신탄진IC,364397,1274193;신평IC,376298,1267814;신평분기점,373873,1278903;쌍동분기점,373808,1272936;쌍용1교차로,371770,1283169;쌍용2교차로,371686,1283290;쌍용교차로,371802,1283041;쌍학간이IC,372309,1269004;아산,368215,1269761;아산현충사,367884,1270474;아천IC,375727,1271285;안녕IC,371926,1270121;안녕IC교차로,371960,1270147;안동분기점,364329,1286208;안막교차로,365868,1287413;안산IC,373482,1268391;안산분기점,373448,1268618;안성,369941,1271543;안성 휴게소 (부산방면),370168,1271441;안성맞춤,370234,1273074;안성분기점,370366,1271402;안성휴게소 (서울방향),370723,1271332;안심IC,358736,1287387;안영IC,362841,1273775;안중,369660,1269644;안중나들목,369699,1269663;안현분기점,374371,1268166;암사IC,375653,1271352;암사분기점,375507,1271232;애전IC,355135,1293983;양감IC,370986,1269947;양노,372337,1268615;양산IC,353785,1290517;양산분기점,353316,1290415;양양IC,380729,1285942;양양분기점,380673,1285989;양재,374601,1270433;양재IC,374642,1270391;양주,378432,1270873;양지IC,372393,1272930;양촌,361590,1272163;양촌분기점,365885,1274678;양평,375212,1274470;양화대교 북단,375475,1269067;양화대교북단,375466,1269092;어연IC,370573,1269876;어음1교차로,333884,1263734;어음2교차로,333802,1263709;어정,372625,1271342;어지교차로,369173,1289711;언양분기점,355669,1291308;여산교차로,360640,1270812;여수대로IC,374222,1271163;여의JCT,375246,1269123;여의상류IC,375163,1269384;여의중류IC,375164,1269234;여의하류IC,375337,1269060;여주IC,372528,1276531;여주분기점,372326,1275905;역동,372308,1271800;연당교차로,371853,1283995;연명교차로,360208,1270920;연무,361499,1270590;연산,351123,1267472;연성IC,373886,1267993;연수분기점,374091,1266262;연정교차로,371874,1283741;연평IC,376929,1271661;연풍IC,367597,1279912;연하교차로,371924,1285602;연화교차로,360532,1293343;연화산,350815,1281926;연희,375718,1269216;열미,373586,1273701;염창IC,375550,1268741;염창분기점,375519,1268819;영광,353003,1265585;영덕 나들목,363823,1293671;영덕분기점,363790,1293522;영동IC,362695,1278331;영동대교 북단,375335,1270593;영동대교 분기점,375245,1270580;영동대교분기점,375264,1270550;영락,352709,1291081;영산 나들목,354481,1285046;영월,371868,1284424;영인,368719,1269220;영일만,361089,1293873;영일만교차로,361072,1293857;영종,374751,1265063;영종IC교차로,374704,1265105;영주 나들목,367677,1285720;영천,359223,1289505;영천분기점,359209,1290062;예강,362050,1283510;예산 휴게소 (당진 방향),366165,1268480;예산 휴게소 (대전 방향),366267,1268390;예산분기점,366690,1267868;예산수덕사,366763,1267761;예산예당호 나들목,366296,1267810;예산추사고택(신암),367498,1268159;예천 나들목,366680,1285420;오금교,375072,1268750;오동분기점,366950,1274753;오미교차로,359955,1289249;오산,371429,1270845;오산교차로,352321,1267300;오성,370159,1269863;오성IC교차로,370110,1269932;오수 나들목,355535,1273211;오창,367153,1274430;오창분기점,367446,1274651;오천,359440,1294148;오포(세종),373493,1272210;오포(포천),373629,1272197;옥계,376197,1290370;옥계 휴게소 (속초 방향),376136,1290621;옥곡IC,349862,1277092;옥과IC,352592,1271128;옥련,374221,1266356;옥산IC,366561,1273718;옥산분기점,367133,1273465;옥정,378354,1271084;옥천IC,363172,1275573;옥포분기점,357947,1284640;온수교차로,359308,1270619;온양,354132,1292602;올림픽대교 북단,375342,1270959;올림픽대교 분기점,375311,1271091;와동IC,364114,1274203;완주,358991,1271500;완주분기점,358836,1271736;왕곡교차로,349733,1267103;왕릉교차로,376736,1268405;왜관IC,359774,1284328;외남교차로,366984,1274886;용강교차로,367755,1276052;용곡2교차로,367848,1271369;용봉,351843,1268986;용산교차로,351157,1269184;용유,374969,1264443;용인 휴게소 (강릉 방향),372472,1272385;용인 휴게소 (인천 방향),372468,1272419;용인IC,372572,1272086;용인분기점,372493,1272550;용정교차로,366325,1275272;용정분기점,358852,1270460;용진 교차로,358843,1271603;용진교차로,359409,1271740;용화,372888,1292975;우복,359687,1293479;운북,375061,1264937;운서,374999,1264739;운수,351590,1267777;운수IC,351604,1267876;울산 분기점,355580,1292443;울주분기점,355021,1292576;원곡교차로,370462,1271141;원동IC,351968,1291141;원동교차로,333999,1263794;원리교차로,362288,1283327;원제교차로,359559,1289033;원주IC,374011,1279487;원주분기점,373891,1279312;원평분기점,366725,1274329;원효대교 북단,375310,1269506;원효로,375337,1269452;월계1교,376310,1270650;월곡,375984,1270401;월곶분기점,373874,1267522;월드컵대교남단,375485,1268875;월드컵대교북단,375594,1268870;월롱,377943,1267852;월릉IC,376153,1270688;월릉교,376156,1270712;월산 I.C,352383,1267308;월산IC,352506,1267307;월산IC,376493,1273366;월암,373049,1269641;위례IC,374807,1271159;유강,360004,1293090;유구IC,365650,1269757;유덕,351611,1268279;유덕IC,351655,1268298;유성IC,363638,1273308;유성분기점,363897,1273398;유수암교차로,334219,1264075;유천,358191,1285099;육갑문,375889,1268413;율석,376204,1272228;은현,378804,1270385;음성IC,369889,1276195;응달교차로,351795,1288335;응암,372385,1275206;의령,354908,1283376;의성 나들목,362914,1285811;의왕,373412,1269780;의정부,376960,1270502;이산포분기점,376577,1267216;이천,372451,1274980;이천동교차로,366014,1287017;이패,376089,1271911;익산,359902,1271138;익산 분기점,359448,1270871;익산분기점,359412,1270927;인동IC,349635,1275949;인제IC,379141,1282875;인주,359799,1293346;인창IC,376111,1271282;일로,348580,1264813;일산,376347,1268046;일죽IC,370913,1274505;일직 분기점,374237,1268974;일직분기점,374234,1268933;임고IC,360548,1290039;임곡교차로,351043,1284269;임송IC,376649,1271535;임실,356317,1273143;임원,372315,1293406;임진각IC,378914,1267463;입장거봉포도휴게소 (서울방향),369384,1271895;자금교차로,377614,1270878;자명교차로,360177,1293052;자유IC,378947,1267494;자유로,376181,1267992;잠실대교 남단,375199,1270942;잠실대교 북단,375287,1270863;잠원IC,375121,1270152;장기IC,376429,1266882;장산 가좌IC,376835,1267078;장성IC,352845,1267878;장성물류IC,353502,1267623;장성분기점,353301,1268043;장수,374716,1267547;장수 나들목,357162,1275898;장수분기점,357292,1276064;장안,353280,1292370;장양교차로,369384,1274488;장월,376916,1266850;장월IC,376887,1266808;장유,351970,1288080;장재교차로,367436,1275550;장지 나들목,352921,1283523;장항IC,376392,1267595;장현IC,377126,1271826;장흥IC,347083,1269068;전미 교차로,358999,1271250;전의2교차로,366735,1272165;전주,358797,1270558;전주분기점,357987,1271962;전호IC,376029,1267892;점촌함창IC,365859,1281546;정남,371839,1269719;정릉,376070,1270044;정미IC,368684,1265858;정상분기점,366798,1274543;정안,366253,1271204;정왕,373805,1267319;정읍IC,355795,1268325;제2국제업무단지,374802,1264233;제3국제업무단지,374883,1264216;제천 나들목,371335,1281423;제천분기점,370796,1281735;조금교차로,349835,1278130;조남분기점,373691,1268684;조안,375918,1273332;조안 IC,375322,1273005;조암,371187,1268184;조양,377586,1277772;조원IC,373130,1270199;종합운동장,375175,1270759;종합운동장 분기점,375168,1270791;주교교차로,376481,1268261;주례램프,351526,1290084;주안산단,374697,1266741;주암IC,350685,1272697;주촌교차로,352345,1288333;죽림,348474,1264693;죽림분기점,348425,1264669;죽전휴게소,373304,1271036;죽촌교차로,360236,1269267;줄포,355973,1266965;중동,375056,1267480;중동교지하차도,358412,1286060;중랑,376234,1271209;중랑IC,376132,1271136;중랑교,375927,1270709;중리교차로,372095,1271247;중명,359938,1293169;중앙탑IC,370218,1278392;중앙탑하이패스IC,370195,1278378;중촌IC,350777,1269691;증평IC,367729,1275028;지곡,355881,1277704;지곡 북함양분기점,355931,1277759;지리산 나들목,354839,1275871;지사교차로,351525,1288106;지산교차로,351472,1269400;지산분기점,351192,1284640;지수 나들목,352261,1282721;지원교차로,351160,1269322;지월교차로,371454,1268920;지천,359360,1285333;지평,351516,1267282;직동,374030,1271981;진관IC,376460,1271609;진교 나들목,350418,1279052;진례,352595,1287561;진례분기점,352289,1287733;진부IC,376505,1285590;진성 나들목,351918,1282262;진안,357726,1274421;진안교차로,372138,1270302;진양램프,351622,1290430;진영,352996,1287676;진영교차로,353154,1287280;진영분기점,352804,1287166;진월IC,349801,1277472;진월교차로,351120,1269044;진위교차로,371036,1270772;진주IC,351611,1281208;진주분기점,351382,1280986;진천IC,368704,1274749;진해IC,351389,1287766;창녕IC,355434,1284764;창녕분기점,354656,1285093;창원 분기점,352750,1286477;창원교차로,371699,1283454;창평IC,352330,1270026;처인휴게소,373412,1272204;척과구룡IC,356173,1292836;천안,368264,1271688;천안분기점,367687,1271808;천천,372507,1269484;천호대교 남단,375471,1271215;천호대교 북단,375413,1271045;천호대교 분기점,375407,1271171;철봉교차로,368941,1269690;청계,373693,1269985;청담IC,375182,1270683;청담대교 북단,375326,1270618;청담대교 분기점,375148,1270651;청도,356535,1287472;청라,375702,1266706;청량,354776,1292824;청명IC,372638,1270912;청북IC,370488,1269183;청산IC,379835,1270665;청송IC,364551,1290248;청양,364327,1267850;청주 나들목,366273,1273830;청주강서,366165,1274197;청주분기점,365655,1274316;청주역분기점,366537,1273897;청통와촌IC,359709,1288300;초월 나들목,373747,1273282;초월IC,373716,1273200;초이,375244,1271645;초이나들목,375328,1271645;초정,352309,1289763;추부IC,361926,1274858;추풍령IC,361996,1280018;축동 나들목,350858,1280433;춘장대IC,361682,1266015;춘천,378419,1277680;춘천 휴게소,378126,1277679;춘천분기점,377520,1277894;충주,369795,1278464;충주 나들목,369825,1278456;충주분기점,370402,1277405;칠갑산IC,363751,1269524;칠곡,359357,1285355;칠곡교차로,353426,1281898;칠곡물류IC,359569,1284549;칠곡분기점,359079,1284910;칠산교차로,352133,1288554;칠서 나들목,353256,1285055;칠서IC,353315,1285033;칠원 분기점,352857,1285099;칠원JC,352879,1285054;침산교지하차도,359007,1285890;킨텍스IC,376466,1267435;탄천,362969,1270667;탑골IC,377013,1267165;태락교차로,368006,1274340;태리교차로,376098,1267426;태안교차로,372184,1270379;태인IC,356612,1269269;태전분기점,373942,1272353;토당교차로,376324,1268202;토평,375833,1271574;통도사 하이패스,354866,1290915;통도사IC,354995,1290955;통영IC,348669,1284395;통영나들목,348686,1284445;통일로,376741,1268848;퇴계원,376391,1271329;퇴계원IC,376412,1271435;파군재,359364,1286393;파장IC,373183,1269905;판교,373982,1270992;판교분기점,374048,1270957;판암 나들목,363192,1274733;팔곡분기점,373084,1268953;팔달교지하차도,358940,1285518;팔봉교차로,359692,1270525;팔야교차로,377538,1272165;팔탄분기점,371912,1268722;평내,376483,1272503;평창IC,375892,1284129;평촌,373789,1269663;평택고덕IC,370257,1270337;평택분기점,370327,1269780;평택호,369211,1269139;평택휴게소,370460,1269459;포곡,372787,1272120;포승,369528,1268883;포승분기점,369693,1268714;포천,378812,1272190;포항IC,360434,1293109;풍기 나들목,368522,1285309;풍암지구,351210,1268595;하남,375267,1272180;하남분기점,375307,1271963;하동,350021,1278148;하봉암,379615,1270567;하성IC,377102,1266512;하월곡,376060,1270477;하월곡분기점,376027,1270344;하조대IC,380258,1286938;하조대IC교차로,380353,1286853;학운교차로,351318,1269394;학의분기점,373865,1270013;학익분기점,374369,1266545;학장램프,351498,1289946;학전IC,360465,1293020;학평교차로,367118,1275499;한강공원입구,375155,1269861;한강공원입구,375175,1270789;한강공원입구,375347,1271109;한강공원입구,375554,1268884;한강대교 북단,375210,1269644;한강시네폴리스,376338,1267346;한강시네폴리스IC,376322,1267301;한남대교 북단,375279,1270074;한남대교분기점,375156,1270157;한류월드IC,376446,1267502;한림,352946,1288157;한림교차로,352934,1287866;한빛대교IC,364056,1274167;한상IC,375400,1265661;함안,352891,1283885;함안 나들목,352886,1283935;함양 나들목,355329,1277494;함양 분기점,355351,1277704;함평,350996,1264815;함평분기점,350293,1264853;합천,355066,1281849;합천호,355157,1280133;항곡,361886,1283542;해미IC,367134,1265626;해운대 나들목,352218,1292085;해인사 나들목,356963,1281872;해전분기점,359019,1270504;행주IC,376061,1268169;행주나루IC,376047,1268306;행주산성분기점,376022,1268376;향남IC,371307,1270008;향산교차로,376194,1267398;헌릉,374654,1270902;현덕분기점,369322,1269179;현동교차로,369409,1289975;현천IC,375962,1268607;현풍,356768,1284341;현풍분기점,356682,1284356;호매실,372624,1269486;호법분기점,372366,1274270;호산,371706,1293375;호원,377062,1270414;호원IC,377125,1270392;호평IC,376623,1272374;홍성 휴게소 (목포 방향),365572,1265799;홍성 휴게소 (서울 방향),365488,1265812;홍성IC,365923,1265603;홍은,375951,1269491;홍제,375866,1269355;홍천 나들목,376773,1278585;홍천 휴게소 (서울 방향),377579,1280105;홍천 휴게소 (양양 방향),377590,1280005;홍천강 휴게소 (춘천 방향),377111,1278306;화도,376318,1273109;화도분기점,376330,1273195;화목IC,351854,1288755;화물터미널,374975,1264502;화산 분기점,360323,1288829;화산분기점,360234,1288939;화서,364426,1279642;화성,371895,1268103;화성분기점,371967,1269618;화성휴게소,371446,1268799;화순IC,350437,1269729;화원옥포,358004,1284789;활천IC,357109,1291907;황간IC,362223,1279089;황령램프,351504,1290608;황산사거리,352643,1267270;황전IC,351480,1274559;황평교차로,369665,1290036;회덕분기점,364049,1274186;회동교차로,352335,1291159;회암교차로,378364,1270807;회인,364864,1276090;횡성 나들목,375037,1279683;효덕교차로,351118,1268896;효촌분기점,365846,1275089;흥덕,372786,1270796;흥도,376250,1268531;흥천이포IC,373783,1275143;희망교지하차도,358477,1286064';
var NEARBY_REST_DATA = '(주) 창진산장휴게소,370615,1271918;(주)계룡관광휴게소,363927,1271456;38선 휴게소,380044,1287323;39아산휴게소,368294,1269676;가남졸음쉼터 창원방향,371694,1276259;가덕해양파크휴게소,350233,1288090;가락재휴게소,378287,1278901;가랫재휴게소,365659,1289596;가력휴게소,357297,1265294;가막산서울휴게소,372492,1281511;가우도휴게소,346109,1267897;가천 졸음쉼터,358469,1286891;가평 휴게소 (상행),377011,1275440;가평 휴게소 (하행),377024,1275462;가평휴게소,377963,1274789;갈매휴게소,376331,1271167;갈산졸음쉼터,366346,1265531;갈전하장휴게소,373933,1288917;갓바위휴게소,359708,1287262;강릉대관령휴게소(강릉방향),377579,1288062;강릉대관령휴게소(인천방향),377592,1288057;강변휴게소,363219,1282777;강변휴게소,367666,1278414;강변휴게소,380054,1272997;강승월휴게소,371803,1283085;강원휴게소,378337,1275917;강진졸음쉼터,346903,1267644;강천산휴게소 광주방향,353657,1271060;강천산휴게소 대구방향,353643,1271047;강촌휴게소,357942,1293995;강현졸음쉼터,381190,1285798;개미휴게소,370567,1269261;개일휴게소,362168,1286738;개진졸음쉼터,357020,1284176;거금휴게소,344885,1271217;거제대교휴게소,348905,1284705;거창휴게소,357078,1280576;건천휴게소 부산방향,358302,1291095;건천휴게소 서울방향,358316,1291090;검단졸음쉼터,359155,1286145;경기광주휴게소(경기광주방향),373801,1274250;경기광주휴게소(원주방향),373787,1274362;경산휴게소,357674,1288391;경산휴게소 서울방향,358788,1288093;경신휴게소,359303,1289474;경주휴게소 부산방향,357239,1291933;경호강휴게소,353560,1279225;계곡휴게소,346421,1266593;계룡휴게소,363604,1272915;고개휴게소,363876,1282733;고남졸음쉼터,368201,1264234;고령졸음쉼터,357213,1282967;고북졸음쉼터,366516,1265582;고삼호수휴게소,370769,1272947;고성공룡나라휴게소,350520,1282622;고성졸음쉼터,349822,1283730;고양휴게소,376304,1268514;고와휴게소,363651,1289750;고원관광휴게소,371796,1290347;고창고인돌하휴게소,354766,1266866;고창고인돌휴게소,354685,1266738;고창고인돌휴게소(목포방향),354681,1266742;고창고인돌휴게소(서울방향),354623,1266727;고창졸음쉼터,353793,1266059;고향휴게소,351386,1274583;고흥우주휴게소 (Goheung uju Service Station),347611,1273353;곡성기차마을휴게소 (논산방향),352590,1271524;곡성기차마을휴게소 (순천방향),352585,1271519;곤양졸음쉼터,350533,1279446;곰치휴게소,348306,1269375;공갈못휴게소,365186,1281742;공검휴게소,365186,1281742;공단휴게소,367848,1286160;공룡나라휴게소,350529,1282589;공룡휴게소,350207,1283467;공주휴게소,364249,1271478;공주휴게소(당진방향),364986,1271651;공주휴게소(대전방향),364969,1271669;관문휴게소,371278,1281855;관음휴게소,359855,1287472;광덕휴게소,381024,1274430;광명휴게소,380138,1272387;광안졸음쉼터,351612,1291048;광양졸음쉼터,349841,1275894;광일휴게소,360318,1292911;광천졸음쉼터,364820,1265864;광혜원졸음쉼터,369532,1274215;괴산휴게소,368315,1279580;괴산휴게소 양평방향,368322,1279598;괴산휴게소 창원방향,368315,1279580;구계휴게소,363115,1293783;구노동당휴게소,382487,1272060;구룡령휴게소,379109,1285035;구리 휴게소 (일산방향),376279,1271390;구리남양주졸음쉼터 판교방향,375895,1271559;구정 휴게소 (삼척 방향),377229,1288521;구정 휴게소 (속초 방향),377222,1288535;구정휴게소(동해방향),377221,1288512;구정휴게소(속초방향),377229,1288544;구주령휴게소,367583,1293018;국도휴게소,363085,1285992;군산 휴게소 (목포 방향),359812,1268296;군산 휴게소 (서울 방향),360189,1267970;군위영천휴게소 영천방향,360706,1287088;군위휴게소,362632,1285741;군자졸음쉼터,373584,1267807;그린휴게소,357032,1293284;금강산휴게소,379666,1273138;금강산휴게소,385848,1283750;금강휴게소,345552,1268042;금강휴게소,362793,1276720;금거리휴게소,366112,1274696;금곡졸음쉼터,350949,1281643;금남졸음쉼터,364504,1272541;금산졸음쉼터,360500,1275594;금서졸음쉼터,354393,1278540;금성졸음쉼터,370779,1281505;금송휴게소,352488,1281421;금왕휴게소,369697,1275901;금호휴게소,367758,1278884;기러기재휴게소,347763,1271282;기분좋은휴게소,366079,1268800;기분좋은휴게소,374962,1275245;기흥휴게소,372352,1271051;길상휴게소,371602,1281000;김삿갓삿갓쉼터,371137,1285297;김삿갓휴게소,371215,1286109;김제휴게소,358406,1269004;김창영휴게소,346348,1267666;김천휴게소 부산방향,361295,1281651;김천휴게소 서울방향,361308,1281637;김포졸음쉼터,375930,1267693;김해 진영 화물 자동차 휴게소,353067,1287152;김해금관가야휴게소,352690,1290032;김해졸음쉼터,352209,1288703;꼭두방재휴게소,362087,1290639;꼭두방제휴게소,362225,1290549;나폴리휴게소,347500,1279461;낙동강구미휴게소,363434,1283002;낙동강의성휴게소,363460,1282968;낙동졸음쉼터,363688,1282850;낙동휴게소,357521,1283827;낙상졸음쉼터,364479,1282054;남논산졸음쉼터,361035,1270797;남벌교휴게소,348375,1273491;남사졸음쉼터,370965,1271206;남산졸음쉼터 서울방향,377421,1276740;남산주유소휴게소,370473,1273643;남상졸음쉼터,356233,1278939;남선휴게소,365326,1287954;남성주휴게소,358634,1283183;남성현휴게소,357182,1287247;남안동휴게소,364803,1286452;남양졸음쉼터,371880,1268382;남양주별내휴게소 포천방향,376905,1271297;남원주차장휴게소 광주방향,354167,1273422;남원주차장휴게소 대구방향,354157,1273438;남원휴게소 광주방향,354165,1273423;남원휴게소 대구방향,354159,1273436;남창휴게소,344103,1266234;남천 졸음쉼터,357554,1287355;남한강휴게소,374828,1274666;내남졸음쉼터,357524,1291947;내린천휴게소,379162,1282875;내사휴게소,369048,1280136;내설악광장휴게소,381398,1282553;내장산졸음쉼터,354968,1267981;내장산졸음쉼터,355382,1268144;내촌휴게소,378081,1272534;내트럭화물차휴게소,347977,1276624;냉산휴게소,362728,1284032;노은졸음쉼터,370398,1277696;녹동휴게소,345336,1271270;녹두장군정읍휴게소 논산방향,356007,1268638;녹원휴게소,367244,1285286;녹전휴게소,371390,1286889;녹차골금강휴게소,347607,1271032;녹차골휴게소,347606,1271034;녹천가든휴게소,365705,1269367;논공휴게소,357671,1284034;논산졸음쉼터,361564,1271701;농다리졸음쉼터,368349,1274940;농협휴게소,380198,1270681;눈향휴게소,352678,1276503;느런휴게소,370633,1269195;느티나무휴게소,368346,1280022;느티나무휴게소,370275,1272678;능암온천 휴게소,370942,1278005;능운대휴게소,366659,1278162;다대휴게소,375680,1277278;다모아휴게소,349937,1282058;단봉졸음쉼터,374595,1291072;단샘휴게소,367154,1285222;단양춘천방향 휴게소,369424,1283228;단양팔경 휴게소(부산 방향),369953,1282874;단양휴게소,369946,1282884;단촌휴게소,363934,1286791;달궁지리산장휴게소 Dalgungjiri Mountain Villa Hyugeso,353502,1275534;달맞이휴게소,377082,1265583;담양졸음쉼터 대구방향,352610,1269714;닷돈재휴게소,368460,1280926;당마루휴게소,372398,1283518;당진졸음쉼터 목포방향,369003,1267180;당진졸음쉼터 서울방향,369000,1267183;당진휴게소,368377,1265835;대강졸음쉼터 광주방향,353851,1272329;대관령전망대졸음쉼터,377240,1287790;대관령졸음쉼터,376746,1287213;대관령휴게소,376844,1287545;대덕졸음쉼터,352449,1270263;대둔산휴게소,361254,1273409;대명휴게소,355586,1273208;대보휴게소,360674,1295676;대산휴게소 서울방향,353433,1265780;대성휴게소,376850,1273791;대소원졸음쉼터,369742,1278478;대소졸음쉼터,369767,1274691;대솔밭휴게소,362990,1273248;대신졸음쉼터 광주방향,373846,1276039;대신졸음쉼터 부산방향,361525,1281912;대신졸음쉼터 서울방향,361529,1281908;대신졸음쉼터 원주방향,373840,1276029;대야리휴게소,347566,1270293;대영휴게소,369665,1275010;대원휴게소,374635,1266336;대월휴게소,372220,1275245;대의고개휴게소,353615,1281503;대주휴게소,363641,1266216;대천 휴게소 (목포 방향),363736,1265560;대천 휴게소 (서울 방향),363741,1265578;대촌휴게소,370814,1278185;대포졸음쉼터,348152,1276210;댓재휴게소,373845,1290118;덕산 졸음쉼터,353030,1289733;덕산휴게소,356411,1286161;덕신휴게소,368804,1294162;덕유산휴게소,358148,1276447;덕천강가든휴게소,352711,1278887;덕평자연휴게소,372414,1273894;도개미쉐린휴게소,363292,1283110;도계휴게소,378480,1275507;도암휴게소,369062,1267246;도척졸음쉼터,373231,1273386;도화담휴게소,362950,1266692;동강휴게소,371769,1283559;동곡재휴게소,356944,1288894;동광주졸음쉼터,352085,1269394;동명휴게소,360064,1285478;동부휴게소,334574,1267037;동산졸음쉼터,377556,1277355;동산휴게소,349832,1282604;동서울만남휴게소,375303,1272062;동서휴게소,365659,1289596;동일죽휴게소,371017,1275139;동정휴게소,364790,1276562;동진강석천휴게소,357587,1267802;동해 휴게소 (삼척 방향),376015,1290748;동해휴게소,375733,1290970;동홍천휴게소,377113,1282737;동화원휴게소,367940,1280770;두리휴게소,364279,1288278;둔내휴게소,374911,1281882;등나무민박휴게소,363597,1272436;등대휴게소,351551,1288842;땅고개휴게소,357952,1290643;라제통문휴게소,359958,1277952;마곡사휴게소,365566,1270199;마이산졸음쉼터,357694,1273607;마이산휴게소,357493,1275106;마장프리미엄휴게소,372643,1274065;만남의광장휴게소,352870,1267444;만남의광장휴게소,374602,1270419;만남의휴게소,365932,1264640;만남휴게소,358705,1292257;만남휴게소,364175,1282007;만남휴게소,373387,1272536;만남휴게소,380253,1278112;만수휴게소,368340,1280955;만종졸음쉼터,373499,1279092;만항재 야생화쉼터,371486,1288990;만항재쉼터,371486,1288990;망양휴게소,368732,1294211;망향 휴게소 (부상 방향),368546,1271814;매봉휴게소,377443,1280798;매송휴게소(목포방향),372646,1268893;매송휴게소(서울방향),372653,1268914;매지휴게소,372411,1278978;며느리재휴게소,376158,1277689;면천휴게소 당진방향,367913,1266792;면천휴게소 영덕방향,367907,1266790;명곡 졸음쉼터,361254,1285415;명대휴게소,364479,1266776;명륜졸음쉼터,365806,1287490;명성휴게소,376033,1276811;모가졸음쉼터,371970,1274433;모래재휴게소,358286,1273127;모세휴게소,371668,1266744;몽탄졸음쉼터 목포방향,349468,1265046;몽탄졸음쉼터 서울방향,349534,1265036;무궁화휴게소,363192,1286243;무내기휴게소,372792,1277751;무주졸음쉼터,359230,1276630;무창포졸음쉼터,362760,1265808;무척산휴게소,353486,1288522;묵계졸음쉼터,364373,1289286;문경새재2관문휴게소,367707,1280739;문경새재휴게소,367319,1280865;문경석탄모노레일휴게소,366526,1280618;문경졸음쉼터,367169,1281049;문경졸음쉼터,367466,1280611;문경휴게소 양평방향,366206,1281527;문경휴게소 창원방향,366204,1281501;문막휴게소,372980,1278175;문막휴게소,373357,1278584;문막휴게소 (강릉방향),373352,1278582;문산소문리휴게소,351736,1281594;문산휴게소,351714,1281516;문산휴게소 순천방향,351713,1281525;문성계휴게소,372125,1284176;문의청남대휴게소,365432,1274843;물레방아휴게소,368330,1276086;물레방아휴게소,370898,1276284;미당휴게소,363719,1269361;밀양영남루휴게소,354909,1286644;바이오시스와촌휴게소,359527,1287828;박달령휴게소,371416,1280306;박달재서원휴게소,371278,1280869;박달재터널휴게소,371451,1280605;박달재휴게소,371443,1280469;반도휴게소,348427,1273611;밤골휴게소,380348,1282157;밤원휴게소,364372,1280156;배방졸음쉼터 당진방향,367718,1270930;배방졸음쉼터 청주방향,367719,1270916;백년휴게소,372239,1275588;백두산휴게소,378870,1280270;백마고지 휴게소,382692,1271657;백마고지휴게소,382642,1271662;백아산관광목장휴게소,351761,1271404;백암회센타 휴게소,366653,1294335;백양사휴게소 논산방향,353933,1268071;백양사휴게소 순천방향,353943,1268055;백운봉휴게소,374969,1275258;백포휴게소,346179,1277910;번암산휴게소,380771,1274734;번천졸음쉼터 통영방향,374528,1272558;번천졸음쉼터 하남방향,374532,1272563;벌곡휴게소,362181,1272737;벌곡휴게소 (논산방향),362177,1272742;벌곡휴게소 (대전방향),362107,1272700;벌교졸음쉼터,348238,1273815;벌교휴게소,348370,1273498;보광산휴게소,368100,1278063;보령댐통나무휴게소,362507,1266495;보령휴게소,362967,1266599;보문 졸음쉼터,366893,1285541;보성녹차휴게소(광양방면),348078,1271808;보성녹차휴게소(목포방면),348140,1271261;봇재휴게소,347123,1270876;봉무졸음쉼터,359318,1286522;봉산졸음쉼터,361565,1280260;봉산휴게소,347353,1270931;봉산휴게쉼터,369271,1282956;봉양졸음쉼터,371784,1281288;봉화대휴게소,377119,1289061;봉황휴게소,365898,1276788;부광휴게소,380470,1276449;부구졸음쉼터 삼척방향,370927,1293676;부상고개휴게소,360734,1282624;부안고려청자휴게소 목포방향,356717,1267326;부안고려청자휴게소 서울방향,356718,1267342;부여백제 휴게소 (서천방향),362576,1267973;부여백제 휴게소(공주방향),362588,1267994;부여졸음쉼터,363195,1268748;북대전졸음쉼터,364062,1273677;북방졸음쉼터 서울방향,377582,1278798;북안졸음쉼터,359244,1289992;북창원졸음쉼터,352832,1286163;북한강휴게소,376717,1273740;불목골휴게소,360444,1273456;불영계곡휴게소,369659,1293206;비내 자전거 쉼터,371107,1278096;비봉산휴게소,364060,1284147;빙계휴게소,362273,1287437;빙그레휴게소,352931,1287832;사구포휴게소,343155,1265916;사벌졸음쉼터,364636,1282002;사암휴게소,371862,1273007;사인정휴게소,346544,1268752;사천초양휴게소,349253,1280456;사천휴게소,350741,1280118;산곡휴게소,378358,1286485;산골휴게소,353471,1285253;산골휴게소,364544,1283507;산골휴게소,380292,1278386;산내음휴게소,366449,1266606;산내졸음쉼터,362831,1274504;산동휴게소,353385,1274416;산정휴게소,366441,1268815;산청휴게소,353337,1279381;산휴게소,358264,1287277;삼거리휴게소,348990,1285635;삼국유사군위휴게소 상주방향,360794,1286973;삼기졸음쉼터,352342,1272041;삼남졸음쉼터,355453,1291189;삼능휴게소,357912,1292071;삼례졸음쉼터,359104,1270643;삼자현휴게소,363074,1290516;삼정휴게소,371010,1278783;삼척휴게소,374543,1291762;삼천동종합휴게소,378727,1276967;삼춘졸음쉼터,364213,1285772;삼팔선휴게소,379917,1281076;삼팔선휴게소,380119,1272478;삼포휴게소,377539,1279503;삽교졸음쉼터,375225,1282748;상남졸음쉼터,354287,1287838;상동휴게소,371192,1287830;상번천졸음쉼터 통영방향,374480,1272739;상번천졸음쉼터 하남방향,374480,1272752;상주졸음쉼터,364166,1280574;상주휴게소 (당진방향),363748,1281814;상주휴게소 (영덕방향),363737,1281813;상천휴게소,369651,1282396;새만금명성휴게소,358226,1264761;새만금휴게소,358172,1264774;새말휴게소,372409,1277080;새말휴게소,374501,1280751;새재골휴게소,367971,1280210;새터휴게소,369382,1292583;샘골휴게소,378338,1284757;생림휴게소,354781,1278539;생태습지졸음쉼터,372341,1276024;서김제졸음쉼터,358728,1268423;서대산휴게소,362365,1275124;서대전졸음쉼터,363157,1273066;서라벌광장휴게소,358122,1291961;서부산휴게소,351569,1289490;서산 휴게소 (서울 방향),367341,1265661;서산졸음쉼터,368292,1265887;서산휴게소 (목포방향),367425,1265655;서서울졸음쉼터,373556,1268635;서안성휴게소,370826,1272108;서양주졸음쉼터,378488,1269975;서여주휴게소 양평방향,372792,1275802;서여주휴게소 창원방향,372792,1275783;서울만남의광장 휴게소 (부산방향),374605,1270421;서전주졸음쉼터,358183,1270294;서천 휴게소 (목포 방향),361299,1266271;서천 휴게소 (서울 방향),361313,1266274;서천졸음쉼터 목포방향,360691,1267461;서천졸음쉼터 서울방향,360694,1267462;서파휴게소,378326,1272739;서하남간이휴게소(판교방향),375258,1271930;서하남휴게소,375258,1271931;서하졸음쉼터,356370,1277096;서해안휴게소,366270,1263731;서해휴게소,369789,1267109;석적졸음쉼터,360515,1284078;석풍휴게소,353634,1279184;선기졸음쉼터,361365,1283166;선산휴게소,362762,1282497;선유동휴게소,366830,1278773;선일통산안성휴게소,370214,1271610;설문졸음쉼터,377323,1267971;설악 휴게소,381386,1282440;설악백담휴게소,381973,1283400;섬진강변길1쉼터,351682,1276441;섬진강휴게소(부산방면),349849,1277705;섬진강휴게소(순천방면),349854,1277697;성남졸음쉼터,374357,1271241;성남휴게소,356172,1290548;성류굴휴게소,369538,1293797;성산휴게소,357508,1283668;성산휴게소,358562,1273273;성삼재휴게소,353061,1275106;성주휴게소 양평방향,360086,1282610;성주휴게소 창원방향,360097,1282605;세풍휴게소,349465,1275819;소금강휴게소,367617,1278897;소수휴게소,368598,1277462;소초졸음쉼터,374203,1280020;소태정휴게소,358559,1273274;소흘졸음쉼터,378286,1271595;속리산휴게소,364475,1278694;솔이테가든휴게소,370258,1277725;송강휴게소,360382,1280537;송계휴게소,368848,1280807;송림휴게소,355164,1287751;송림휴게소,369197,1290504;송사휴게소,363977,1289267;송산포도 휴게소,372371,1267571;송산휴게소,371152,1275878;송악휴게소,369496,1267782;송전휴게소,371404,1272052;송죽휴게소,360474,1280558;송천휴게소,357791,1279164;송탄졸음쉼터,370315,1270805;수동졸음쉼터,355172,1277960;수동휴게소,377276,1272928;수동휴게소 양평방향,377276,1272928;수동휴게소 포천방향,377330,1272911;수분령휴게소 Subullyeong Hyugeso,355872,1275033;수성대휴게소,359585,1277680;수안보휴게소,368977,1279757;수암졸음쉼터,364617,1292106;수암휴게소,347009,1266558;수운휴게소,368378,1265824;수한졸음쉼터,364730,1276579;숙암중봉휴게소,374697,1286196;순천졸음쉼터,349960,1274939;순천휴게소 순천방향,350089,1274458;쉼터,368184,1280189;쉼터휴게소,359633,1284737;시루봉휴게소,367583,1279734;시루봉휴게소,375746,1279300;시암재휴게소,353010,1274997;시암재휴게소 Siamjae Hyugeso,353009,1274998;시초졸음쉼터,361350,1267676;시화나래 휴게소,373111,1266064;시흥졸음쉼터,374506,1268042;시흥하늘휴게소(브릿지스퀘어),373839,1268556;신공항휴게소,366228,1283775;신대교휴게소,348818,1284667;신동휴게소,371296,1281726;신명휴게소,356479,1294466;신북휴게소,348929,1266918;신영휴게소,365956,1269728;신원물산신창휴게소,367685,1269260;신지대교휴게소,343344,1267555;신창휴게소,367689,1269262;신청평휴게소,377055,1273910;신탄진졸음쉼터,364252,1274165;신탄진휴게소,364255,1274181;신평졸음쉼터,373915,1278802;신흥휴게소,368728,1268013;쌍림졸음쉼터,357018,1282323;쌍백주자휴게소,354498,1281453;쌍용휴게소 Ssangyong Hyugeso,354819,1275952;아산선장졸음쉼터,367795,1268784;아산휴게소,368425,1269662;아선휴게소,346522,1277737;아이파크휴게소,376337,1271169;아포졸음쉼터 양평방향,362130,1282621;아포졸음쉼터 창원방향,361980,1282588;아화만남휴게소,358951,1290436;안강휴게소,359893,1291150;안동하휴게소,365537,1286445;안동휴게소,365536,1286427;안산휴게소,373512,1268187;안성 휴게소 (부산방면),370135,1271452;안성 휴게소 (서울방향),370762,1271316;안성맞춤휴게소,369690,1272744;안천휴게소,359021,1275577;안평 졸음쉼터,363792,1285772;알프스만남의광장휴게소,364264,1269008;앙성졸음쉼터,370996,1277161;앙성휴게소,375388,1269601;애기지휴게소,359011,1290402;야동휴게소,371131,1278865;약수터휴게소 Yaksuteo Hyugeso,354261,1276233;약수휴게소,371617,1273601;양북휴게소,357978,1294365;양산졸음쉼터,353431,1290427;양산휴게소 서울방향,353232,1290559;양양국제공항휴게소,380377,1286958;양양졸음쉼터,379984,1285356;양양휴게소,379356,1287679;양주휴게소,376792,1269162;양지졸음쉼터 세종방향,372413,1272511;양지졸음쉼터 포천방향,372424,1272526;양지휴게소,365666,1289604;양촌졸음쉼터,376276,1266046;양평프라자휴게소,375110,1274434;양평휴게소,373973,1277250;양화정휴게소,359477,1272687;언양졸음쉼터 부산방향,355946,1291380;언양하행휴게소,355878,1291535;언양휴게소 서울방향,355983,1291416;에덴플라자차령휴게소,366416,1271231;여궁휴게소,367745,1280740;여기가좋겠네휴게소,374844,1275777;여울산휴게소,373387,1285037;여주졸음쉼터,373411,1275472;여주휴게소,372384,1275691;여주휴게소 (인천방향),372394,1275698;연곡졸음쉼터,369544,1271824;연풍휴게소,367547,1280114;연화원휴게소,350876,1282622;열가재 아울렛 휴게소,348329,1272688;열두개울휴게소,379916,1270905;영광졸음쉼터(서울방향),352514,1265198;영덕휴게소,362809,1293639;영덕휴게소,365291,1294039;영덕휴게소,370601,1279293;영산호휴게소,347763,1264547;영산휴게소 마산방향,354292,1284960;영월랜드휴게소,371732,1283221;영인휴게소,368622,1269502;영종대교 휴게소,375539,1266076;영주부산방향휴게소,368056,1285476;영주춘천방향휴게소,368065,1285489;영천휴게소,360525,1290437;예산예당호휴게소,366283,1267831;예산휴게소 (대전방향),366237,1268404;오대산휴게소,378355,1286487;오리정휴게소,354805,1273637;오봉졸음쉼터,360933,1282610;오산 졸음쉼터,371559,1270867;오산 휴게소 (상행),371782,1270373;오산 휴게소 (하행),371766,1270375;오산휴게소(과천방향),371790,1270364;오산휴게소(동탄방향),371758,1270382;오색물레방아휴게소,380761,1285032;오생휴게소,370050,1276549;오션블루가덕휴게소,350232,1288073;오수휴게소,355407,1273104;오창졸음쉼터,367350,1274566;오창휴게소,367574,1274820;오창휴게소 통영방향,367582,1274823;오창휴게소 하남방향,367566,1274813;옥계 휴게소 (속초 방향),376153,1290592;옥녀탕휴게소,381201,1283189;옥류정휴게소,366126,1290871;옥방벨리휴게소,375028,1269514;옥산졸음쉼터,366559,1273723;옥산휴게소(부산방향),366567,1273708;옥성휴게소,362983,1283003;옥수관광휴게소,350888,1283769;옥천만남의광장휴게소,363087,1275718;옥천졸음쉼터,363322,1275346;옥천휴게소 부산방향,362973,1275960;옥천휴게소 서울방향,362974,1275984;온천휴게소 Hot Spring Service Station,353104,1274302;와달리휴게소,375218,1309095;와촌휴게소,359529,1287796;와촌휴게소 포항방향,359518,1287757;완주졸음쉼터,359282,1271010;완주휴게소 익산방향,358772,1271961;완주휴게소 장수방향,358768,1271944;외동휴게소,356727,1292868;용담휴게소,358911,1274765;용두휴게소,375668,1277230;용문휴게소,357532,1288891;용문휴게소,374944,1275933;용연졸음쉼터,368611,1266462;용인 휴게소 (강릉 방향),372460,1272426;용인 휴게소 (인천 방향),372479,1272382;용인졸음쉼터,372884,1271394;용인휴게소 강릉방향,372455,1272424;용천휴게소,358145,1274874;용추휴게소,364474,1292619;우주휴게소,350948,1283835;운문골휴게소,356763,1290068;운악휴게소,379033,1273023;운장산휴게소,359290,1273491;울산졸음쉼터,355504,1291677;울주휴게소(밀양방향),355126,1291281;울주휴게소(울산방향),355109,1291303;웅촌휴게소,354867,1292194;원곡졸음쉼터,370012,1271519;원주졸음쉼터,373860,1279243;원주휴게소,374346,1279303;원창졸음쉼터,378126,1277629;원평휴게소 Wonpyeong Hyugeso,365759,1277493;월드컵휴게소,371799,1283087;월송휴게소,364700,1271597;월악산 물레방아휴게소,368589,1280849;월정졸음쉼터,376641,1285926;월포휴게소,358715,1274820;유니온샘터휴게소,378593,1288330;유목가든휴게소,379681,1280795;유성졸음쉼터,363809,1273357;유자촌휴게소,348984,1285090;윤나리휴게소,381023,1274436;으뜸휴게소,349606,1283402;은산졸음쉼터(부여),362986,1268300;은산졸음쉼터(평택),363010,1268294;은하수휴게소,347999,1264068;음성상휴게소,370412,1274905;음성휴게소(통영방향),370198,1274814;음성휴게소(하남방향),370216,1274838;읍내 졸음쉼터,359486,1285477;의령휴게소,352880,1283068;의성휴게소,364102,1284464;의왕휴게소,373482,1269848;의정부휴게소,377326,1271155;이목졸음쉼터,373198,1269856;이서휴게소,358031,1270248;이인졸음쉼터 논산방향,363861,1270740;이인졸음쉼터 천안방향,363833,1270744;이인휴게소 천안방향,363531,1270691;이천 휴게소 (하남 방향),372935,1273780;이천졸음쉼터,372422,1274660;이천휴게소,372646,1274044;이천휴게소,372893,1274943;이티봉휴게소,366977,1276060;이화령휴게소,367515,1280316;익산미륵사지휴게소 순천방향,360486,1271027;익산미륵사지휴게소 천안방향,360483,1271051;인제졸음쉼터,378416,1282339;인천공항졸음쉼터,375691,1266620;일광졸음쉼터,352817,1292069;일선교휴게소,358533,1284952;일송정 휴게소,356060,1271104;일주문휴게소,356839,1277665;일죽졸음쉼터,370838,1274570;일죽휴게소,370883,1274600;일호선휴게소,350093,1265074;임원졸음쉼터,372504,1293346;임원졸음쉼터(상),372245,1293396;임원졸음쉼터(하),372504,1293348;입장거봉 포도 휴게소 (서울 방향),369426,1271923;입장졸음쉼터,369144,1271887;자굴산휴게소,353284,1282298;자생휴게소,358269,1287356;자연샘휴게소,370294,1269410;장군휴게소 Janggun Hyugeso,355048,1275269;장부다리휴게소,348890,1264304;장사졸음쉼터,362886,1293741;장산휴게소,350517,1281411;장성물류졸음쉼터 고창방향,353477,1267776;장성물류졸음쉼터 순천방향,353473,1267778;장성졸음쉼터,353157,1267936;장수휴게소,358746,1288658;장유 휴게소,352125,1287942;장회나루 휴게소,369303,1282556;장흥댐휴게소,347826,1268823;저수령휴게소,368024,1283677;저전휴게소,366317,1286968;적금졸음쉼터,372528,1277040;전망좋은휴게소,377435,1279477;전적비휴게소,377723,1271165;전주졸음쉼터,357791,1270777;전주졸음쉼터,358695,1270516;점곡휴게소 서산방향,364196,1288182;점곡휴게소 영덕방향,364153,1287847;정령치휴게소,353638,1275220;정안알밤휴게소(순천방향),365704,1271128;정안알밤휴게소(천안방향),365698,1271146;정안휴게소,365697,1271126;정우졸음쉼터,356351,1269013;정읍녹두장군휴게소 순천방향,356008,1268625;제천송학휴게소,371867,1282755;제천휴게소,371029,1281501;제천휴게소,371847,1282749;제천휴게소(임시),370929,1281578;조령휴게소,367544,1280080;주암댐휴게소,350526,1272161;주암졸음쉼터,350556,1272776;주암휴게소 순천방향,350764,1272644;주암휴게소 천안방향,350770,1272653;주천삼거리휴게소,355855,1268186;죽령 졸음쉼터,369137,1283976;죽령휴게소,368987,1284360;죽암휴게소(부산방향),364871,1274295;죽암휴게소(서울방향),364968,1274305;죽장휴게소,361267,1290823;죽전휴게소 (서울방향),373324,1271045;줄포졸음쉼터,355699,1266945;중대졸음쉼터,374022,1272118;중앙탑가든휴게소,370479,1278674;중앙탑졸음쉼터,370411,1278312;중앙탑휴게소,370478,1278674;중앙휴게소,368834,1270354;중흥쉼터,365737,1271752;지곡휴게소,368833,1264403;지리산휴게소 광주방향,354838,1275674;지리산휴게소 대구방향,354814,1275670;지산휴게소,372158,1273215;지수졸음쉼터,352072,1282561;지천졸음쉼터,359225,1284843;지품졸음쉼터,364808,1291746;지품졸음쉼터 청주방향,364808,1291746;진남휴게소,366601,1281269;진달래휴게소,353405,1279397;진례졸음쉼터,352476,1287595;진봉졸음쉼터,358532,1267785;진부령휴게소,382849,1283604;진안마이산휴게소 익산방향,357778,1274253;진안마이산휴게소 장수방향,357747,1274264;진안휴게소,357780,1274260;진영휴게소,352789,1287158;진주졸음쉼터,351971,1280294;진주휴게소 부산방향,351600,1281224;진천졸음쉼터,368538,1274871;창녕졸음쉼터,355379,1284819;창원졸음쉼터,352635,1286116;창진산장휴게소,370605,1271755;채운졸음쉼터,361668,1270533;처인휴게소,373404,1272199;처인휴게소 세종방향,373413,1272189;처인휴게소 포천방향,373413,1272221;천군휴게소,358235,1292851;천동쉼터휴게소,369598,1284620;천둥휴게소,367877,1273589;천등산휴게소 제천방향,370615,1279395;천등산휴게소 평택방향,370768,1279892;천마산휴게소,364983,1281760;천수만만남의집휴게소,365942,1264731;천수만휴게소,366209,1263327;천안삼거리 휴게소 (서울 방향),367880,1271729;천안삼거리휴게소,367877,1271736;천안호두휴게소 (부산방향),367311,1272639;천왕봉휴게소,353788,1274373;천지휴게소,357085,1289075;천지휴게소,364559,1288965;천호휴게소,366726,1270453;철정휴게소,378007,1279869;청간정휴게소,382660,1285559;청계졸음쉼터,373929,1270245;청도새마을휴게소 대구방향,355945,1287692;청도새마을휴게소 부산방향,355955,1287674;청라휴게소,363894,1266593;청량산휴게소,367798,1289290;청룡뿌리휴게소,378371,1275810;청벽휴게소,364319,1272066;청성졸음쉼터,362717,1277407;청송휴게소 서산방향,364567,1290119;청송휴게소 영덕방향,364557,1290135;청수휴게소,367649,1279784;청양임시휴게소 (공주방향),363998,1269927;청양임시휴게소 (서천방향),363982,1269903;청옥산휴게소,369392,1290052;청정조각공원휴게소,379168,1280590;청정휴게소,379446,1280638;청주휴게소 서울방향,367161,1273486;청통휴게소,359935,1288594;청통휴게소 대구방향,359941,1288593;청평 깃대봉 휴게소,377282,1274071;청풍원휴게소,347783,1267448;초곡졸음쉼터,373014,1292908;초원휴게소,368287,1273938;추풍령졸음쉼터 부산방향,362106,1279886;추풍령졸음쉼터 서울방향,362110,1279887;추풍령휴게소,361966,1280073;추풍령휴게소 부산방향,362011,1280007;추풍령휴게소 서울방향,361999,1280030;춘장대졸음쉼터,361929,1265912;춘천 휴게소,378127,1277664;충주나루 휴게소,369972,1280051;충주댐휴게소,370126,1279167;충주휴게소 (마산방향),370223,1278375;충주휴게소(양평방향),370229,1278389;치술령휴게소,356555,1292945;치악휴게소,372550,1280486;칠갑산휴게소,364152,1269247;칠곡졸음쉼터,359076,1284915;칠곡휴게소 부산방향,360194,1284289;칠곡휴게소 서울방향,360125,1284304;칠보산휴게소,366321,1294161;칠서휴게소 양평방향,353712,1284968;탁사정광장가든휴게소,371669,1281050;탄부졸음쉼터,364547,1277703;탄천휴게소 논산방향,363189,1270705;태경산업 문막휴게소,373352,1278582;태경휴게소,364868,1267901;태령졸음쉼터,352487,1269290;태봉휴게소,364433,1279477;태인졸음쉼터,356641,1269339;태전졸음쉼터,373963,1272246;태진휴게소,350994,1284092;태평양휴게소,356889,1278700;택시휴게소,373161,1279214;토함산휴게소,357277,1293879;통나무휴게소,371781,1282066;통도사휴게소 부산방향,354892,1290918;통진휴게소,377178,1265365;파라다이스코리아원주상부산방향휴게소,374336,1279295;파랑새휴게소,346599,1273508;파주출판도시 자유로휴게소,376992,1266840;파주출판도시휴게소,376995,1266842;팔각정휴게소,359437,1275206;팔각정휴게소,365146,1274977;팔각정휴게소,366663,1278161;팔공수태골휴게소,359931,1286816;팔왕휴게소,367940,1280770;팔조령 휴게소,357107,1286849;팔탄휴게소,370723,1268584;팔탄휴게소,371638,1268977;팜파스 휴게소,378204,1280020;평사휴게소 부산방향,358858,1288670;평창 휴게소 (강릉 방향),376057,1284534;평창 휴게소 (인천 방향),376104,1284637;평천휴게소,360374,1289841;평택호 휴게소,369235,1269175;평택휴게소,370450,1269447;평택휴게소,370603,1271052;평화의댐휴게소,382534,1279116;포곡졸음쉼터,372726,1271985;포천휴게소,377993,1271286;포항휴게소,360075,1293354;포항휴게소,362630,1293719;폭포휴게소,371905,1285694;푸른휴게소,350409,1283565;풍산 졸음쉼터,366032,1285843;풍세졸음쉼터,367378,1271576;하남드림휴게소,375311,1272067;하도졸음쉼터,357177,1287424;하빈졸음쉼터,359322,1284736;하이웨이휴게소,367839,1265106;하화졸음쉼터,364188,1286992;학천정휴게소,366717,1279717;한금령휴게소,368896,1276659;한남에너지휴게소,363942,1271442;한산도관광휴게소,348906,1284737;한서휴게소,371111,1282117;한영휴게소,350794,1271734;한우고을휴게소,364970,1286671;한울쉼터,370592,1273583;한티휴게소,360342,1286402;함안휴게소,352938,1283463;함안휴게소 부산방향,352943,1283469;함안휴게소 순천방향,352947,1283449;함양 휴게소,355514,1277596;함양삼산골휴게소,355513,1278056;함양졸음쉼터,355435,1276993;함평나비휴게소(광주방향),350373,1265118;함평나비휴게소(무안방향),350382,1265086;함평천지 휴게소 (서울 방향),351308,1264818;함평천지휴게소,350330,1265856;해너미쉼터,358929,1265167;해안휴게소,382912,1281435;해피휴게소,346611,1273519;행담도휴게소,369448,1268078;행복휴게소,350061,1270990;행치제휴게소,368913,1276661;향남졸음쉼터,370705,1268883;현도휴게소,364782,1274267;현동휴게소,369412,1290012;현풍졸음쉼터,356654,1284363;현풍휴게소,357019,1284368;혜지수석휴게소,362699,1285741;호남휴게소,360580,1269810;호남휴게소 Honam Hyugeso,353690,1274362;홍성 휴게소 (목포 방향),365526,1265800;홍성 휴게소 (서울 방향),365531,1265816;홍천 휴게소 (서울 방향),377586,1280056;홍천 휴게소 (양양 방향),377578,1280048;홍천강 졸음쉼터,377120,1278275;홍천강 휴게소 (춘천 방향),377126,1278272;홍천휴게소,375911,1277573;화도졸음쉼터,376365,1272940;화도휴게소,376559,1273389;화물자동차 휴게소,355060,1293200;화산졸음쉼터,360171,1288855;화산휴게소,363931,1286785;화서휴게소,364443,1279250;화성 휴게소 (목포 방향),371444,1268791;화성 휴게소 (서울 방향),371436,1268809;화수졸음쉼터,364346,1293852;화양강 휴게소,377998,1279881;화왕산휴게소,354252,1285236;환선굴휴게소,374132,1291120;황간휴게소 부산방향,362491,1278531;황간휴게소 서울방향,362493,1278544;황강휴게소,355539,1281624;황매산휴게소,354469,1279498;황산벌휴게소,362120,1271563;황용휴게소,358230,1293417;황장재휴게소,364899,1291516;황전휴게소 순천방향,351489,1274541;황전휴게소 전주방향,351533,1274548;황정산휴게소,368814,1283588;황토골휴게소,350045,1264960;황토휴게소,355395,1270847;회룡포휴게소,366196,1283674;회인졸음쉼터,365019,1275920;횡성졸음쉼터,375778,1279740;횡성하행휴게소,374616,1281518;횡성휴게소,374640,1281347;훼미리휴게소,379890,1287451;휴게소,352163,1290505;흥부휴게소,357082,1292786;흥선휴게소,352581,1287739;희망피나무골휴게소,363489,1291813';
var nearbyLocalCache = {};
function nearbyLocalList(key) {
  if (nearbyLocalCache[key]) return nearbyLocalCache[key];
  var raw = (key === 'rest') ? NEARBY_REST_DATA : NEARBY_IC_DATA;
  var rows = String(raw).split(';'), out = [];
  for (var i = 0; i < rows.length; i++) {
    var row = rows[i].replace(/\s*\n\s*/g, '').trim();
    if (!row) continue;
    var i1 = row.lastIndexOf(',');
    var i2 = row.lastIndexOf(',', i1 - 1);
    if (i1 < 0 || i2 < 0) continue;
    out.push([row.slice(0, i2), Number(row.slice(i2 + 1, i1)) / 10000, Number(row.slice(i1 + 1)) / 10000]);
  }
  nearbyLocalCache[key] = out;
  return out;
}
function nearbyLocalItems(cat, lat, lng) {
  var list = nearbyLocalList(cat.local), map = {}, out = [], nm;
  for (var i = 0; i < list.length; i++) {
    var d = haversineKm(lat, lng, list[i][1], list[i][2]);
    if (!(d <= cat.radius / 1000)) continue;
    nm = list[i][0];
    if (!map[nm] || map[nm].km > d) map[nm] = {name: nm, km: d, info: [], lat: list[i][1], lng: list[i][2]};
  }
  for (nm in map) { if (Object.prototype.hasOwnProperty.call(map, nm)) out.push(map[nm]); }
  out.sort(function (a, b) { return a.km - b.km; });
  return out.slice(0, 3);
}
function nearbyUrl(kind, p, base) {
  if (kind === 'search') {              /* 임의 장소 이름 → 현재 위치 주변(뷰박스) 검색 */
    var d = 0.09;
    var w = (Number(p.lng) - d).toFixed(5), e = (Number(p.lng) + d).toFixed(5);
    var so = (Number(p.lat) - d).toFixed(5), no = (Number(p.lat) + d).toFixed(5);
    return 'https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=10&accept-language=ko'
      + '&q=' + encodeURIComponent(p.q) + '&viewbox=' + w + ',' + no + ',' + e + ',' + so + '&bounded=1';
  }
  if (kind === 'geocode') {             /* 주소 | 목적지 → 좌표 (국내) */
    return 'https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5'
      + '&accept-language=ko&countrycodes=kr&q=' + encodeURIComponent(p.q);
  }
  if (kind === 'reverse') {
    return 'https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=' + p.lat + '&lon=' + p.lng
      + '&accept-language=ko&zoom=16';
  }
  if (kind === 'reverse2') {          /* Nominatim 이 막히거나 느릴 때 동네 이름을 받는 두 번째 창구 */
    return 'https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=' + p.lat
      + '&longitude=' + p.lng + '&localityLanguage=ko';
  }
  if (kind === 'route') {             /* v49(#25085 · #25098) 도로 경로 거리 | 시간 (OSRM) + 경유지 */
    var coords = p.fromLng + ',' + p.fromLat;
    if (p.viaLat && p.viaLng) coords += ';' + p.viaLng + ',' + p.viaLat;
    coords += ';' + p.toLng + ',' + p.toLat;
    return 'https://router.project-osrm.org/route/v1/driving/' + coords + '?overview=full&geometries=geojson&alternatives=false&steps=false';
  }
  return (base || 'https://overpass-api.de/api/interpreter') + '?data=' + encodeURIComponent(p.q);
}
function nearbyJson(kind, p, ms, cb, base) {
  var done = false, ctl = null;
  function finish(v) {
    if (done) return;
    done = true;
    try { clearTimeout(timer); } catch (e) {}
    if (cb) cb(v || null);
  }
  var timer = setTimeout(function () { try { if (ctl) ctl.abort(); } catch (e) {} finish(null); }, ms);
  try {
    var opt = {cache: 'no-store'};
    if (window.AbortController) { ctl = new AbortController(); opt.signal = ctl.signal; }
    fetch(nearbyUrl(kind, p, base), opt).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { finish(j); })
      .catch(function () { finish(null); });
  } catch (e) { finish(null); }
}
function nearbyReverse(lat, lng, ms, cb) {
  var first = 2000, second = Math.max(900, ms - 1500);
  nearbyJson('reverse', {lat: lat, lng: lng}, first, function (j) {
    if (j && j.address) { cb(j); return; }
    nearbyJson('reverse2', {lat: lat, lng: lng}, second, function (k) {
      cb((k && (k.city || k.locality)) ? k : null);
    });
  });
}
var NEARBY_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter'
];
function nearbyOverpass(q, ms, cb) {
  var done = false, timer = null, killed = [];
  function finish(v) {
    if (done) return;
    done = true;
    try { clearTimeout(timer); } catch (e) {}
    for (var i = 0; i < killed.length; i++) { try { killed[i].abort(); } catch (e) {} }
    if (cb) cb(v || null);
  }
  timer = setTimeout(function () { finish(null); }, ms);
  for (var n = 0; n < NEARBY_ENDPOINTS.length; n++) {
    (function (base) {
      var ctl = null, opt = {cache: 'no-store'};
      try {
        if (window.AbortController) { ctl = new AbortController(); opt.signal = ctl.signal; killed.push(ctl); }
        fetch(nearbyUrl('poi', {q: q}, base), opt)
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (j) { if (j && j.elements && j.elements.length) finish(j); })
          .catch(function () {});
      } catch (e) {}
    })(NEARBY_ENDPOINTS[n]);
  }
}
function haversineKm(la1, lo1, la2, lo2) {
  var R = 6371, rad = Math.PI / 180;
  var dLa = (la2 - la1) * rad, dLo = (lo2 - lo1) * rad;
  var a = Math.sin(dLa / 2) * Math.sin(dLa / 2)
    + Math.cos(la1 * rad) * Math.cos(la2 * rad) * Math.sin(dLo / 2) * Math.sin(dLo / 2);
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}
function nearbyDistText(km) {
  if (!(km >= 0)) return '';
  if (km < 1) return Math.max(10, Math.round(km * 1000 / 10) * 10) + 'm';
  return (Math.round(km * 10) / 10).toFixed(1) + 'km';
}
function nearbyPlaceName(a) {
  var out = [], seen = {};
  function add(v) {
    v = String(v || '').replace(/\s+/g, ' ').trim();
    if (!v || seen[v]) return;
    seen[v] = 1;
    out.push(v);
  }
  if (!a) return '';
  if (a.address) {                    /* Nominatim 역지오코딩 */
    add(a.address.city || a.address.town || a.address.municipality || a.address.province || a.address.county);
    add(a.address.borough || a.address.city_district || a.address.district || a.address.county);
    add(a.address.suburb || a.address.quarter || a.address.neighbourhood || a.address.village || a.address.hamlet);
    if (!out.length && a.display_name) {
      var p = String(a.display_name).split(',');
      for (var i = 0; i < p.length && out.length < 3; i++) add(p[i]);
    }
  } else {                            /* BigDataCloud 역지오코딩 */
    add(a.city || a.principalSubdivision);
    var adm = (a.localityInfo && a.localityInfo.administrative) || [];
    for (var k = 0; k < adm.length; k++) {
      if (adm[k] && (adm[k].adminLevel === 7 || adm[k].adminLevel === 6)) add(adm[k].name);
    }
    add(a.locality);
  }
  return out.join(' ');
}
function nearbyDetails(tg, name) {
  var d = [], has = {}, i;
  function add(v, max) {
    v = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
    if (!v) return;
    if (max && v.length > max) v = v.slice(0, max - 1) + '…';
    if (String(name).indexOf(v) >= 0 || has[v]) return;
    has[v] = 1;
    d.push(v);
  }
  if (tg.brand && String(name).indexOf(String(tg.brand)) < 0) add(tg.brand, 18);
  var addr = tg['addr:full'];
  if (!addr) {
    var road = tg['addr:street'] || tg['addr:place'] || '';
    var num = tg['addr:housenumber'] || '';
    addr = (road + ' ' + num).trim();
  }
  if (!addr && tg['addr:district']) addr = tg['addr:district'];
  add(addr, 34);
  add(tg.phone || tg['contact:phone'], 20);
  var oh = tg.opening_hours || tg['opening_hours:covid19'];
  if (oh) {
    oh = String(oh).replace(/\s*;\s*/g, ' | ').replace(/24\/7/g, '24시간');
    add(oh, 26);
  }
  return d;
}
function nearbyItems(cat, lat, lng, j) {
  var els = (j && j.elements) || [], out = [], seen = {};
  for (var i = 0; i < els.length; i++) {
    var e = els[i] || {}, tg = e.tags || {};
    var nm = String(tg['name:ko'] || tg.name || '').replace(/\s+/g, ' ').trim();
    if (!nm || seen[nm]) continue;
    var la = (typeof e.lat === 'number') ? e.lat : (e.center && e.center.lat);
    var lo = (typeof e.lon === 'number') ? e.lon : (e.center && e.center.lon);
    if (typeof la !== 'number' || typeof lo !== 'number') continue;
    var km = haversineKm(Number(lat), Number(lng), la, lo);
    if (!(km <= cat.radius / 1000)) continue;
    seen[nm] = 1;
    out.push({name: nm, km: km, info: nearbyDetails(tg, nm), lat: la, lng: lo,
              tel: String(tg.phone || tg['contact:phone'] || tg['contact:mobile'] || '').trim()});
  }
  out.sort(function (a, b) { return a.km - b.km; });
  return out.slice(0, 3);
}
function nearbyNamedItems(cat, lat, lng, j) {
  var rows = (j && (j.results || j.elements)) || [], out = [], seen = {};
  for (var i = 0; i < rows.length; i++) {
    var e = rows[i] || {}, tg = e.tags || {};
    var nm = String(tg['name:ko'] || tg.name || e.name
      || (e.display_name ? String(e.display_name).split(',')[0] : '')).replace(/\s+/g, ' ').trim();
    if (!nm || seen[nm]) continue;
    var la = (typeof e.lat === 'number') ? e.lat : (e.center && e.center.lat);
    var lo = (typeof e.lon === 'number') ? e.lon : (e.center && e.center.lon);
    if (typeof la !== 'number' || typeof lo !== 'number') continue;
    var la2 = parseFloat(la), lo2 = parseFloat(lo);
    if (!isFinite(la2) || !isFinite(lo2)) continue;
    var km = haversineKm(Number(lat), Number(lng), la2, lo2);
    if (!(km <= (cat.radius || 12000) / 1000)) continue;
    seen[nm] = 1;
    var info = nearbyDetails(tg, nm);
    if (!info.length && e.display_name) {
      var parts = String(e.display_name).split(',');
      info = parts.slice(1, 3).map(function (x) { return x.trim(); }).filter(function (x) { return !!x; });
    }
    out.push({name: nm, km: km, info: info, lat: la2, lng: lo2,
              tel: String(tg.phone || tg['contact:phone'] || '').trim()});
  }
  out.sort(function (a, b) { return a.km - b.km; });   /* 가까운 순 */
  return out.slice(0, 3);
}
function nearbyQuery(cat, lat, lng) {
  return '[out:json][timeout:4];(' + cat.q
    .replace(/RADIUS/g, String(cat.radius))
    .replace(/LAT/g, String(lat))
    .replace(/LNG/g, String(lng)) + ');out center 40;';
}
if (typeof window.rkIsLoadingText !== 'function') {
  window.rkIsLoadingText = function (t) {
    return /확인하고 있습니다|확인 중|불러오는 중|찾고 있습니다|잠시만 기다려|생각 중|처리 중|연결하고|준비하고/.test(String(t == null ? '' : t));
  };
}
if (typeof window.clearTailDivider !== 'function') window.clearTailDivider = function (b) { try { var x = b && b.querySelector('.bub-tail'); if (x && x.parentNode) x.parentNode.removeChild(x); } catch (e) {} };
if (typeof window.applyTailDivider !== 'function') window.applyTailDivider = function () {};
if (typeof window.startAiTyping !== 'function') window.startAiTyping = function (bub) { try { if (bub) bub.classList.add('typed'); } catch (e) {} };
if (typeof window.finishAiTyping !== 'function') window.finishAiTyping = function () {};
if (typeof window.refreshLastBotActions !== 'function') window.refreshLastBotActions = function () {};
if (typeof window.addListenAction !== 'function') window.addListenAction = function () {};
if (typeof window.rkMoveTsBottom !== 'function') window.rkMoveTsBottom = function () {};
if (typeof window.rkVehLeft !== 'number') window.rkVehLeft = 0;
function rkVoiceMirror(kind, text) {
  var s = String(text == null ? '' : text);
  if (!s.trim()) return;
  try {
    var vs = document.getElementById('rk-vs');
    if (!vs || vs.hidden) return;
    if (window.rkVsSub) window.rkVsSub((kind === 'ai' ? '[ai] ' : '[me] ') + s);
  } catch (e) {}
}
if (typeof window.addBub !== 'function') {
  window.addBub = function (kind, text) {
    var log = document.getElementById('v-log'), d = null;
    try {
      if (log) {
        d = document.createElement('div');
        d.className = 'bub ' + (kind || 'ai');
        var tx = document.createElement('span');
        tx.className = 'bub-tx';
        tx.textContent = (typeof paraFormat === 'function') ? paraFormat(text) : String(text == null ? '' : text);
        d.appendChild(tx);
        d._fullText = tx.textContent;
        log.appendChild(d);
        while (log.children.length > 14) { try { log.removeChild(log.firstChild); } catch (e2) { break; } }
      }
    } catch (e) {}
    rkVoiceMirror(kind, text);
    return d;
  };
}
function setBubText(bub, text) {
  if (!bub || !bub.parentNode) return;
  if (typeState && typeState.bub === bub) finishAiTyping();
  clearTailDivider(bub);
  var wasLoading = !!bub._loading;
  var full = paraFormat(text);
  var tx = bub.querySelector('.bub-tx');
  if (!tx) {
    tx = document.createElement('span');
    tx.className = 'bub-tx';
    bub.insertBefore(tx, bub.firstChild);
  }
  tx.textContent = full;
  bub._fullText = full;
  /* v608 — 음성방이 떠 있으면 답을 그 자막에도 보낸다 */
  try { if (bub.classList && bub.classList.contains('ai')) rkVoiceMirror('ai', text); } catch (eMir) {}
  /* v344 — 로딩 말풍선이 실제 답으로 바뀌면(run_app_action 실행 중) 도구 결과로 넘긴다 */
  try {
    if (typeof rkRtCap !== 'undefined' && rkRtCap) {
      if (rkIsLoadingText(text)) window._rkRtPending = 1;
      else { window._rkRtPending = 0; rkRtCapAdd(text); }
    }
  } catch (eCap2) {}
  bub.classList.remove('typing');
  bub.classList.add('typed');
  applyTailDivider(bub);
  rememberAiReply(full);
  /* v51(#25633) — 로딩 안내가 진짜 답변으로 바뀌면 그때 버튼을 붙인다 */
  if (wasLoading && !rkIsLoadingText(text)) {
    bub._loading = 0;
    bub.classList.remove('bub-loading');
    if (rkVehLeft > 0) { rkVehLeft = 0; bub._veh = 1; }
    try { addListenAction(bub); } catch (e) {}
    try { appendSaveImgAction(bub); } catch (e) {}
    try { if (bub._veh) addVehicleIntake(bub); } catch (e) {}
  }
  try { refreshLastBotActions(); } catch (e) {}
  try { if (typeof rkMoveTsBottom === 'function') rkMoveTsBottom(d); } catch (eTsD) {}
  scrollBubIntoRead(document.getElementById('v-log'), bub);
}
function refineSearchActions(bub, kw) {
  if (!bub || !kw) return;
  var u = searchUrls(kw);
  var map = {naver: u.naverMap, kakao: u.kakaoMap, nv: u.naver, gg: u.google};
  var na = bub.querySelector('.bub-act.map.naver');
  var ka = bub.querySelector('.bub-act.map.kakao');
  var ns = bub.querySelector('.bub-act.search.naver');
  var gs = bub.querySelector('.bub-act.search.google');
  if (na) na.href = map.naver;
  if (ka) ka.href = map.kakao;
  if (ns) ns.href = map.nv;
  if (gs) gs.href = map.gg;
}
function nbNavLink(cls, label, url) {
  var a = document.createElement('a');
  a.className = 'nb-nav-a ' + cls;
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener';
  a.textContent = label;
  return a;
}
function nbNavPlace(kind, label, d) {
  var a = nbNavLink(kind, label, kind === 'naver' ? navUrlNaver(d) : navUrlKakao(d));
  a.onclick = function (ev) {
    try { if (ev && ev.preventDefault) ev.preventDefault(); } catch (e) {}
    try { rkNavGo(kind, d); } catch (e) {}
    return false;
  };
  return a;
}
function rkpEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function rkpIco(it) {
  var b = String((it && (it.badge || it.kind || it.name)) || '');
  if (/병원|의원|약국|보건/.test(b)) return '';
  if (/정비|공업사|카센|타이어|부품|수입차/.test(b)) return '';
  if (/카페|커피|디저트|베이커리/.test(b)) return '';
  if (/고기|삼겹|갈비|숯불|구이/.test(b)) return '';
  if (/중식|짜장|짬뽕|마라/.test(b)) return '';
  if (/일식|초밥|스시|라멘/.test(b)) return '';
  if (/치킨|닭/.test(b)) return '';
  if (/분식|김밥|떡볶이/.test(b)) return '';
  if (/한식|국밥|순대|찌개|탕|백반/.test(b)) return '';
  if (/마트|편의점|슈퍼|반찬/.test(b)) return '';
  if (/미용|헤어/.test(b)) return '';
  return '';
}
function rkpBadgeGuess(it) {
  var b = String((it && it.name) || '') + ' ' + String((it && it.kind) || '') + ' '
    + String((it && it.info ? it.info.join(' ') : '') || '');
  if (/병원|의원|보건/.test(b)) return '병원';
  if (/약국/.test(b)) return '약국';
  if (/카페|커피/.test(b)) return '카페';
  if (/주유소/.test(b)) return '주유소';
  if (/충전소/.test(b)) return '충전소';
  if (/편의점/.test(b)) return '편의점';
  if (/마트|슈퍼/.test(b)) return '마트';
  if (/정비|공업사|카센|타이어/.test(b)) return '정비';
  if (/식당|맛집|국밥|순대|고기|분식|치킨|카페/.test(b)) return '맛집';
  if (/은행|ATM/i.test(b)) return '은행';
  return '주변';
}
function rkpImgFail(img) {
  try {
    var p = img && img.parentNode;
    if (p) { img.style.display = 'none'; p.classList.add('noimg'); }
  } catch (e) {}
}
function rkpAreaHint() {
  try { if (typeof lastPlace !== 'undefined' && lastPlace) return String(lastPlace); } catch (e) {}
  try { if (typeof wmGeo !== 'undefined' && wmGeo && wmGeo.place) return String(wmGeo.place); } catch (e) {}
  return '';
}
function rkPlaceCtxFor(q) {
  if (!q) return '';
  if (!/카센|정비|공업사|부품|타이어|렉카|견인|구난|폐차|세차|판금|도색|정비소|카센타/.test(q)) return '';
  return rkAiCtxTurns();
}
function rkAiCtxTurns() {
  try {
    var h = (typeof rkAiHist !== 'undefined' && rkAiHist) ? rkAiHist.slice(-4) : [];
    var out = [];
    for (var i = 0; i < h.length; i++) {
      if (!h[i] || h[i].role === 'assistant') continue;   /* 앞선 안내문은 빼고 손님이 한 말만 맥락으로 */
      var t = String(h[i].content || '').replace(/\s+/g, ' ').trim().slice(0, 80);
      if (t) out.push(t);
    }
    return out.join(' / ');
  } catch (e) { return ''; }
}
function rkpCardHtml(it, no, opts) {
  opts = opts || {};
  it = it || {};
  var name = String(it.name || it.addr && it.name || '이름 없음');
  var nm = rkpEsc(name);
  var badge = String(opts.badge != null ? opts.badge : (it.badge || '')).trim();
  var ico = rkpIco(it);
  /* v542 — 기본 상점 이모지()는 최신 SVG 로 */
  var icoSvg = (!ico || ico === '') ? rkIcoUse('i-shop', 20, 'rk-ico-in') : '';
  var lines = [];
  if (opts.lines && opts.lines.length) {
    lines = opts.lines.slice(0, 3);
  } else if (opts.reg) {
    var meta = [it.kind, it.area].filter(Boolean).join(' · ');
    if (meta) lines.push(meta);
    if (it.addr || it.address) lines.push(it.addr || it.address);
    if (it.tel || it.phone) lines.push(' ' + (it.tel || it.phone));
  } else {
    if (it.note) lines.push(it.note);
    var sec = [it.kind, it.area].filter(Boolean).join(' · ');
    if (sec) lines.push(sec);
    if (it.address) lines.push(it.address);
  }
  lines = lines.filter(Boolean).slice(0, 3);
  var thumb = String(it.thumb || '');
  var ph = thumb
    ? '<img src="' + rkpEsc(thumb) + '" alt="" loading="lazy" onerror="rkpImgFail(this)">'
    : '';
  var telRaw = String(it.phone || it.tel || '').replace(/[^0-9+]/g, '');
  var telBtn = telRaw
    ? '<a class="rkp-tel" href="tel:' + telRaw + '" aria-label="' + nm + ' 전화 연결">' + rkIcoUse('i-phone', 13, 'rk-ico-in') + '전화 연결</a>'
    : '<a class="rkp-tel off" href="https://search.naver.com/search.naver?query=' + encodeURIComponent(name + ' 전화번호') + '" target="_blank" rel="noopener"> 번호 확인</a>';
  var mapQ = encodeURIComponent(name + (it.address ? ' ' + it.address : (it.addr ? ' ' + it.addr : (it.area || ''))));
  var mapBtn = '<a class="rkp-map" href="https://map.naver.com/p/search/' + mapQ + '" target="_blank" rel="noopener" aria-label="' + nm + ' 지도 열기">' + rkIcoUse('i-map', 13, 'rk-ico-in') + '지도</a>';
  var mini = '';
  var la = Number(it.lat), lo = Number(it.lng);
  if (opts.mini && it.lat != null && it.lng != null && isFinite(la) && isFinite(lo)) {
    mini = '<div class="rkp-mini">'
      + '<iframe src="' + mapEmbedUrl('', 16, la, lo) + '" loading="lazy" title="' + nm + ' 위치 지도"></iframe>'
      + '<span class="rkp-ml"> ' + nm + '</span>'
      + '<a class="rkp-mgo" href="https://map.naver.com/p/search/' + mapQ + '?lng=' + lo + '&lat=' + la + '" target="_blank" rel="noopener">길찾기</a>'
      + '</div>';
  }
  return '<div class="rkp-card">'
    + '<div class="rkp-top">'
    + '<span class="rkp-photo' + (ph ? '' : ' noimg') + '" data-ico="' + (icoSvg ? '' : ico) + '">' + ph + icoSvg + '</span>'
    + '<div class="rkp-info">'
    + '<span class="rkp-name">' + (no ? '<b>' + no + '.</b> ' : '') + nm + '</span>'
    + (badge ? '<span class="rkp-badge' + (opts.reg ? ' off' : '') + '">'
        + (/추천|인기|우수/.test(badge) ? rkIcoUse('i-star', 11, 'rk-ico-in') : '')
        + rkpEsc(badge.replace(/\s*/g, '')) + '</span>' : '')
    + (lines.length ? '<ul class="rkp-fr">' + lines.map(function (l) { return '<li><span>' + rkpEsc(l) + '</span></li>'; }).join('') + '</ul>' : '')
    + '</div>'
    + '</div>'
    + '<div class="rkp-acts">' + telBtn + mapBtn + '</div>'
    + mini
    + '</div>';
}
function rkpListHtml(items, opts) {
  opts = opts || {};
  var list = (items || []).filter(Boolean);
  return '<div class="rkp-list">' + list.map(function (it, i) {
    var o = {};
    for (var k in opts) o[k] = opts[k];
    o.mini = !!opts.mini && i === 0;
    return rkpCardHtml(it, i + 1, o);
  }).join('') + '</div>';
}
function rkPlaceFetch(query, opts, cb) {
  opts = opts || {};
  var body = {
    query: String(query || '').trim(),
    area: opts.area != null ? String(opts.area) : rkpAreaHint(),
    want: opts.want || 'shop'
  };
  try {
    if (typeof lastLat !== 'undefined' && lastLat && lastLng) {
      body.lat = lastLat; body.lng = lastLng; body.near = lastLat + ',' + lastLng;
    }
  } catch (e) {}
  /* 차종·정비 상담일 때만 앞 대화 맥락을 넘긴다 (병원·맛집에 차종 이야기가 새지 않게) */
  var ctxTxt = (opts.context != null) ? String(opts.context) : rkPlaceCtxFor(body.query);
  if (ctxTxt) body.context = ctxTxt;
  var done = false;
  var to = setTimeout(function () { if (!done) { done = true; try { cb(null); } catch (e) {} } }, 25000);
  try {
    fetch('https://rekka-ai-proxy.mokis6440.workers.dev/api/place-search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (done) return; done = true; clearTimeout(to);
      try { cb(j); } catch (e) {}
    }).catch(function () {
      if (done) return; done = true; clearTimeout(to);
      try { cb(null); } catch (e) {}
    });
  } catch (e) {
    if (!done) { done = true; clearTimeout(to); cb(null); }
  }
}
function rkPlaceCardsInto(bub, query, opts) {
  if (!bub || !bub.parentNode) return null;
  opts = opts || {};
  var box = document.createElement('div');
  box.className = 'bub-place-rec rkp-wrap';
  box.style.cssText = 'margin:8px 0 4px;white-space:normal;';
  box.innerHTML = '<div class="rkp-note"> ‘' + rkpEsc(query) + '’ 추천 찾는 중…</div>';
  var acts = bub.querySelector('.bub-acts');
  if (acts) bub.insertBefore(box, acts); else bub.appendChild(box);
  rkPlaceFetch(query, opts, function (j) {
    if (!box.parentNode) return;
    if (!j || !j.ok) { try { box.parentNode.removeChild(box); } catch (e) {} return; }
    var items = j.items || [];
    var cm = String(j.comment || '').trim();
    if (!items.length) {
      box.innerHTML = '<div class="rkp-note">' + rkpEsc(cm || j.text || '추천할 장소를 찾지 못했어요.') + '</div>';
      return;
    }
    var html = cm ? '<div class="rkp-note"> ' + rkpEsc(cm) + '</div>' : '';
    box.innerHTML = html + rkpListHtml(items, { mini: true });
    try { scrollBubIntoRead(document.getElementById('v-log'), bub); } catch (e) {}
  });
  return box;
}
function fillNearby(bub, cat, place, items) {
  if (!bub || !bub.parentNode) return;
  if (typeState && typeState.bub === bub) finishAiTyping();
  var catLabel = String((cat && (cat.label || cat.named || cat.query)) || '주변 장소').trim() || '주변 장소';
  var head = '현재 위치' + (place ? '(' + place + ')' : '') + ' 기준 가까운 ' + catLabel + '예요 — 가까운 순서입니다.';
  var lines = [], i;
  for (i = 0; i < items.length; i++) {
    lines.push((i + 1) + '. ' + items[i].name + ' (약 ' + nearbyDistText(items[i].km) + ')'
      + (items[i].info && items[i].info.length ? ' | ' + items[i].info.join(' | ') : ''));
  }
  var tail = '아래 지도에서 위치를 바로 확인하시고,  네이버·카카오 길찾기 버튼으로 안내를 바로 실행하실 수 있어요.';
  if (cat.note) tail += '\n' + cat.note;
  var full = paraFormat(head + '\n' + lines.join('\n') + '\n' + tail);

  var kill = bub.querySelectorAll('.bub-tx, .bub-divider, .bub-tail, .nb-list, .nb-note, .bub-cursor');
  for (i = 0; i < kill.length; i++) if (kill[i].parentNode) kill[i].parentNode.removeChild(kill[i]);

  var tx = document.createElement('span');
  tx.className = 'bub-tx';
  tx.textContent = head;
  bub.insertBefore(tx, bub.firstChild);

  var list = document.createElement('div');
  list.className = 'nb-list';
  /* v512 — OSM 주변 결과도 ChatGPT 스타일 카드(사진 자리 · 뱃지 · 3줄 · 전화/지도)로 */
  var _cards = [];
  for (i = 0; i < items.length; i++) {
    var it = items[i];
    var _lines = [];
    _lines.push('약 ' + nearbyDistText(it.km) + (place ? ' · ' + place : ''));
    if (it.info && it.info.length) {
      for (var _q = 0; _q < it.info.length && _lines.length < 3; _q++) _lines.push(it.info[_q]);
    }
    _cards.push({ name: it.name, badge: rkpBadgeGuess(it), phone: it.tel || '', lat: it.lat, lng: it.lng });
    _cards[_cards.length - 1]._lines = _lines;
  }
  list.innerHTML = '<div class="rkp-list">' + _cards.map(function (c, ci) {
    return rkpCardHtml(c, ci + 1, { lines: c._lines, mini: false });
  }).join('') + '</div>';
  /* 지도 | 검색 | 음성 버튼(.bub-acts)보다 위에 쌓는다 */
  var acts = bub.querySelector('.bub-acts');
  function putNode(el) { if (acts) bub.insertBefore(el, acts); else bub.appendChild(el); }
  putNode(list);

  var note = document.createElement('div');
  note.className = 'nb-note';
  note.textContent = tail;
  putNode(note);

  /* v80 — 방금 찾은 첫 장소도 대화 맥락에 남긴다(이어지는 '길안내'가 바로 쓴다) */
  try { if (items && items[0] && items[0].lat != null) rkCtxSetPlace(items[0], items[0].name); } catch (eCtx4) {}
  /* 이어지는 '전화번호 | 전화 연결 | 길안내' 요청에 쓰려고 최근 목록을 기억한다 */
  window._lastNearby = [];
  for (i = 0; i < items.length; i++) {
    window._lastNearby.push({no: i + 1, name: items[i].name, km: items[i].km, tel: items[i].tel || '',
      lat: items[i].lat, lng: items[i].lng, label: cat.label, area: place || ''});
  }
  NAV_DEST = null;   /* 새 주변 목록이 목적지 문맥을 대신한다 */

  bub._fullText = full;
  bub.classList.remove('typing');
  bub.classList.add('typed');
  rememberAiReply(full);
  scrollBubIntoRead(document.getElementById('v-log'), bub);
}
function enrichNearby(bub, cat, lat, lng) {
  cat = nearbyNorm(cat);
  if (!cat) return;
  var catLabel = String((cat && (cat.label || cat.named || cat.query)) || '주변 장소').trim() || '주변 장소';
  var left = 2, place = '', items = null, timer = null;
  function compose() {
    /* 위치·이름이 정해진 뒤 지도 카드 링크를 현재 좌표로 다시 맞춘다 */
    try { refreshMapCard(bub, String(cat.query || cat.named || cat.label || '').trim() || (place ? place + ' ' + cat.label : '')); } catch (eRm) {}
    if (!items || !items.length) {          /* 결과 없음 — 반경을 넓혀도 없으면 지역명·현재 위치 기준 지도 검색으로 이어 준다 */
      var area = place || '내 주변';
      var qfull = String(cat.query || cat.named || cat.label || '').trim();
      var radKm = Math.max(1, Math.round((cat.radius || 12000) / 1000));
      /* v512 — 위에 사진 카드가 이미 있으므로 '없었다'는 단정 대신 중립 안내 */
      setBubText(bub, '지금 계신 곳 주변에서 ‘' + (qfull || catLabel) + '’을(를) 가까운 곳부터 반경 ' + radKm + 'km까지 찾아봤습니다.\n'
        + area + ' 기준으로 바로 아래 사진 카드와 네이버지도 | 카카오맵에서 ‘' + (qfull || catLabel) + '’을 그대로 확인하시면 위치·거리·전화까지 바로 보입니다.');
      try { refineSearchActions(bub, qfull || (area + ' ' + cat.label)); } catch (e) {}
      return;
    }
    fillNearby(bub, cat, place, items);
  }
  function one() {
    left--;
    if (left > 0) return;
    try { clearTimeout(timer); } catch (e) {}
    compose();
  }
  timer = setTimeout(function () { left = 0; compose(); }, 4000);
  nearbyReverse(lat, lng, 2500, function (j) {
    place = nearbyPlaceName(j);
    one();
  });
  if (cat.local) {
    items = nearbyLocalItems(cat, lat, lng);   /* IC | 휴게소는 페이지에 넣은 좌표로 바로 */
    one();
  } else if (cat.named) {
    /* 사전에 없는 장소 이름 — 현재 위치 뷰박스에서 이름으로 찾는다 */
    nearbyJson('search', {lat: lat, lng: lng, q: cat.named}, 3500, function (j) {
      items = nearbyNamedItems(cat, lat, lng, j);
      one();
    });
  } else {
    /* v486 — 가까운 순으로 먼저 찾고, 없으면 반경을 넓혀 원거리까지 자동으로 다시 찾는다 */
    var tries = 0;
    function hold() {
      try { clearTimeout(timer); } catch (eH) {}
      timer = setTimeout(function () { left = 0; compose(); }, 14000);
    }
    function stepWide() {
      nearbyOverpass(nearbyQuery(cat, lat, lng), 3500, function (j) {
        var got = nearbyItems(cat, lat, lng, j);
        if (got && got.length) { items = got; one(); return; }
        if (tries < 2 && cat.radius < 40000) {
          tries++;
          cat.radius = Math.min(40000, Math.round(cat.radius * 2));
          hold();
          stepWide();
          return;
        }
        /* 공개 Overpass가 막혔거나 비었으면 같은 이름으로 주변(뷰박스) 검색 한 번 더 */
        var kw = cat.search || cat.named || String(cat.label || '').split('·')[0].replace(/\(.*?\)/g, '').trim();
        nearbyJson('search', {lat: lat, lng: lng, q: kw}, 3500, function (k) {
          items = nearbyNamedItems(cat, lat, lng, k);
          one();
        });
      });
    }
    stepWide();
  }
}
var PARTNER_SHOPS = [
  /* { priority: 1, region: "전국|시도|시군구", category: "견인·구난|공업사·부품|타이어|폐차", name: "상호명", phone: "010-0000-0000", address: "주소", note: "우선 배차 제휴업체" } */
];
function appendPartnerShops(bub, cat) {
  try {
    var catStr = typeof cat === 'string' ? cat : String((cat && (cat.label || cat.named || cat.query)) || '');
    rkRegsFirstBlock(bub, cat);          /* v486 — 우리 앱에 등록된 업체·매장을 가장 먼저 */
    var list = (PARTNER_SHOPS || []).filter(function(p){ return !catStr || !p.category || p.category.indexOf(catStr) !== -1 || catStr.indexOf(p.category) !== -1; });
    if (!list.length || !bub) return;
    list.sort(function(a,b){ return (a.priority||99) - (b.priority||99); });
    var box = document.createElement('div');
    box.style.cssText = 'margin-top:8px;padding:8px 10px;border-radius:10px;background:#eff6ff;border:1px solid #93c5fd;font-size:12px;line-height:1.5;color:#1e3a8a;';
    box.innerHTML = ' <b>렉카연대 우선 제휴 업체</b><br>' + list.map(function(p){
      return '• <b>' + p.name + '</b> (' + p.address + ') <a href="tel:' + p.phone.replace(/[^0-9]/g,'') + '" style="color:#1d4ed8;font-weight:700;"> ' + p.phone + '</a>';
    }).join('<br>');
    bub.appendChild(box);
  } catch(e) {}
}
function rkRegsFirstBlock(bub, cat) {
  try {
    if (!bub) return;
    var q = String((cat && (cat.query || cat.named || cat.label)) || (typeof cat === 'string' ? cat : '') || '').trim();
    if (!q) return;
    /* v489 — 질문의 업종·지역과 실제로 맞는 등록 업체만. 하나도 안 맞으면 아무것도 붙이지 않고
       /api/place-search · AI 지역 추천 결과를 그대로 보여 준다. */
    var vc = rkRegsCondFor(q);
    var regs = rkRegsSorted(rkRegsLoad().filter(function (r) { return rkRegsShopHit(r, vc); })).slice(0, 4);
    if (!regs.length) return;
    var box = document.createElement('div');
    box.style.cssText = 'margin-top:8px;padding:9px 10px;border-radius:12px;background:#f2fff7;border:1.6px solid #86efac;font-size:12px;line-height:1.55;color:#065f46;';
    var html = ' <b>렉카연대에 등록된 업체·매장</b><br>';    html += regs.map(function (r) {
      var tel = String(r.tel || '').replace(/[^0-9+]/g, '');
      var mp = encodeURIComponent(String(r.name || '') + (r.addr ? ' ' + r.addr : ''));
      return '• <b>' + custEsc(r.name || '(상호 없음)') + '</b>'
        + (r.kind ? ' <span style="color:#0f766e;">' + custEsc(r.kind) + '</span>' : '')
        + (r.area ? ' · ' + custEsc(r.area) : '')
        + (tel ? ' <a href="tel:' + tel + '" style="color:#047857;font-weight:900;"> ' + custEsc(r.tel) + '</a>' : '')
        + ' <a href="https://map.naver.com/p/search/' + mp + '" target="_blank" rel="noopener" style="color:#075985;font-weight:800;text-decoration:underline;">' + rkIcoUse('i-map', 13, 'rk-ico-in') + '지도</a>';
    }).join('<br>');
    box.innerHTML = html;
    bub.insertBefore(box, bub.firstChild);   /* 지도 목록·버튼보다 위에 — 등록 업체가 가장 먼저 */
  } catch (e) {}
}
function nearbyNorm(cat) {
  if (typeof cat === 'string') {
    var s = String(cat || '').trim();
    if (!s) return null;
    var dc = null;
    try { dc = nearbyCat(s); } catch (eNc) { dc = null; }
    cat = dc ? Object.assign({}, dc) : {label: s, named: s, radius: 12000, query: s};
  }
  if (!cat || typeof cat !== 'object') return null;
  if (!cat.label) cat.label = String(cat.named || cat.query || '주변 장소');
  if (!cat.radius) cat.radius = 12000;
  return cat;
}
function nearbyStart(bub, cat) {
  cat = nearbyNorm(cat);
  if (!cat) return;
  appendPartnerShops(bub, cat);
  var _catTxt = String((cat && (cat.label || cat.named || cat.query)) || '');
  if (/주유소|경유|휘발유|유가|기름값/.test(_catTxt)) {
    try {
      fetch('https://rekka-ai-proxy.mokis6440.workers.dev/api/fuel').then(function(r){ return r.json(); }).then(function(fj){
        if (fj && fj.ok && (fj.gasoline || fj.diesel)) {
          var fp = document.createElement('div');
          fp.style.cssText = 'margin-top:8px;padding:8px 10px;border-radius:10px;background:#fefce8;border:1px solid #fde047;font-size:12px;line-height:1.5;color:#713f12;';
          var parts = [];
          if (fj.gasoline) parts.push('휘발유 ' + fj.gasoline + '원');
          if (fj.diesel) parts.push('경유 ' + fj.diesel + '원');
          if (fj.premium) parts.push('고급 ' + fj.premium + '원');
          if (fj.lpg) parts.push('LPG ' + fj.lpg + '원');
          fp.innerHTML = ' <b>실시간 오늘 평균 유가</b> (L당): ' + parts.join(' · ') + '<br><a href="https://www.opinet.co.kr/searRgSelect.do" target="_blank" rel="noopener" style="color:#92400e;font-weight:700;text-decoration:underline;">오피넷 개별 주유소 최저가 보기 →</a>';
          if (bub) bub.appendChild(fp);
        }
      }).catch(function(){});
    } catch(e){}
  }
  if (!bub || !cat) return;
  try {
    if (lastLat && lastLng) { enrichNearby(bub, cat, lastLat, lastLng); return; }
  } catch (e) {}
  try {
    findMyLocation(function (ok) {
      if (ok && lastLat && lastLng) enrichNearby(bub, cat, lastLat, lastLng);
    });
  } catch (e) {}
}
function searchUrls(q) {
  var kw = String(q || '').trim() || '내 주변';
  var nvMap = 'https://map.naver.com/p/search/' + encodeURIComponent(kw);
  try { if (lastLat && lastLng) nvMap += '?lng=' + lastLng + '&lat=' + lastLat; } catch (e) {}
  return {
    naverMap: nvMap,
    kakaoMap: 'https://map.kakao.com/link/search/' + encodeURIComponent(kw),
    naver: 'https://search.naver.com/search.naver?query=' + encodeURIComponent(kw),
    google: 'https://www.google.com/search?q=' + encodeURIComponent(kw)
  };
}
function appendSearchActions(bub, kw, mode) {
  if (!bub) return null;
  var q = String(kw || '').trim() || '내 주변';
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
  var u = searchUrls(q);
  /* 지도 | 검색 버튼을 모두 깔고,  음성으로 듣기는 addBub가 맨 오른쪽에 붙인다 */
  link('map naver', ' 네이버지도', u.naverMap);
  link('map kakao', ' 카카오맵', u.kakaoMap);
  link('search naver', ' 네이버', u.naver);
  link('search google', ' 구글', u.google);
  return row;
}
function replySearch(ask) {
  var kw = ask.kw;
  var place = ask.place;
  var hasLoc = false;
  try { hasLoc = !!(lastLat && lastLng); } catch (e) {}
  var head = kw ? ('요청하신 ‘' + kw + '’ 검색을 바로 열어보실 수 있습니다.')
                : '요청하신 검색을 바로 열어보실 수 있습니다.';
  var tail = place
    ? ((hasLoc ? '지금 계신 곳 주변으로 ' : '') + (kw ? kw + josaEul(kw) : '주변 장소를') + ' 지도에서 바로 보여 드립니다.')
    : (kw ? kw + ' 결과를 바로 보여 드립니다.' : '아래 버튼으로 바로 찾아볼 수 있습니다.');
  var text = head + '\n' + tail;
  var bub = addBub('ai', text);
  if (kw) { try { window._lastSearchKw = kw; window._lastSearchAt = Date.now(); } catch (e) {} }   /* v51(#25561) — '추천해 줘'가 이어받는다 */
  appendSearchActions(bub, kw || (place ? '내 주변' : ''), place ? 'place' : 'general');
  /* 위치 | 장소 검색이면 말풍선 안에 구글 지도를 바로 띄운다(크게 보기 → 전체 화면 지도) */
  if (place) { try { appendMapCard(bub, kw || '내 주변'); } catch (e) {} }
  scrollBubIntoRead(document.getElementById('v-log'), bub);
  say(head);
  /* 주변 장소를 물었으면 실제 이름 | 거리 | 기본 정보까지 채워 준다 */
  try { if (place && kw) rkCtxSetPlace({name: String(kw).trim()}, String(kw).trim()); } catch (eCtx3) {}
  var cat = place ? nearbyCat(String(kw || '') + ' ' + String(ask.raw || '')) : null;
  if (!cat && place && kw) {
    /* 임의 장소 이름도 주변에서 먼저 찾는다 — '내 주변 철물점'은 '철물점'으로 */
    var nm = String(kw).replace(/(주변|근처|인근|가까운|가까이|내주변)/g, ' ')
      .replace(/^(내|우리|제)\s+/, '').replace(/\s+/g, ' ').trim();
    if (nm) cat = {label: nm, named: nm, radius: 12000};
  }
  /* v80 — 말한 그 장소 이름(예: '목감약국')을 그대로 지도 검색에 쓴다 */
  if (cat) { cat = Object.assign({}, cat, {query: String(kw || '').trim()}); nearbyStart(bub, cat); }
}
function rkMapFollowCmd(text) {
  var t = String(text || '').replace(/[?!.,~…]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t || t.length > 18) return false;
  var kw = '', at = 0;
  try { kw = String(window._lastSearchKw || '').trim(); at = Number(window._lastSearchAt || 0); } catch (e0) { return false; }
  if (!kw || !at || (Date.now() - at) > 10 * 60 * 1000) return false;
  /* 내비·지도 앱을 지정했거나 길안내를 말했으면 그쪽 분기에 맡긴다
     ('네이버지도 열어 줘'·'카카오맵으로 안내해 줘'를 직전 검색 지도로 가로채지 않게) */
  if (/네이버|카카오|티\s*맵|팀\s*앱|tmap|구글|내비|네비|길\s*안내|경로|도착|목적지/.test(t)) return false;
  /* '지도로 보여 줘'·'지도에서 알려 줘'·'맵으로 열어 줘' */
  var mapAsk = /(?:지도|맵)\s*(?:로|에서|에|를|좀)?\s*(?:알려|보여|열어|띄워|띄우|켜|확인)/.test(t);
  /* 바로 '열어 줘'·'그거 열어' — 방금 찾은 검색 결과를 그대로 연다 */
  var openAsk = /^(?:그거|그것|그곳|그\s*장소|방금\s*그거|1번|첫\s*번째|첫번째|아까\s*그거)?\s*(?:바로\s*|좀\s*)?(?:열어\s*줘|열어줘|열어|띄워\s*줘|띄워줘)$/.test(t);
  if (!mapAsk && !openAsk) return false;
  var head = ' 방금 찾은 ‘' + kw + '’을(를) 지도에서 보여 드릴게요.';
  var bub = addBub('ai', head + '\n아래 지도에서 위치를 확인하시고, 크게 보시려면 네이버지도 | 카카오맵 버튼을 눌러 주세요.');
  if (bub) {
    appendSearchActions(bub, kw, 'place');
    try { appendMapCard(bub, kw); } catch (eM) {}
    try { scrollBubIntoRead(document.getElementById('v-log'), bub); } catch (eS) {}
  }
  say('방금 찾으신 ' + kw + ' 지도를 보여 드릴게요.');
  return true;
}
function replyLocalSearch(kw) {
  var head = '‘' + kw + '’을(를) 지금 계신 곳 주변에서 가까운 순으로 찾아볼게요.';
  var bub = addBub('ai', head);
  if (!bub) return null;
  try { window._lastSearchKw = String(kw || '').trim(); window._lastSearchAt = Date.now(); } catch (e) {}
  appendSearchActions(bub, kw, 'place');
  try { appendMapCard(bub, kw); } catch (e) {}
  nearbyStart(bub, {label: kw, named: kw, radius: 15000, query: kw});
  say(head);
  return bub;
}
function nearbyPickItem(low) {
  var list = window._lastNearby || [];
  if (!list.length) return null;
  var t = String(low || '');
  var m = t.match(/(\d{1,2})\s*(번|번째|째)/);
  if (m) {
    var no = parseInt(m[1], 10);
    for (var i = 0; i < list.length; i++) if (list[i].no === no) return list[i];
  }
  for (var k = 0; k < list.length; k++) if (t.indexOf(list[k].name) >= 0) return list[k];
  var last = t.match(/(마지막|막내|끝)/);
  if (last) return list[list.length - 1];
  return list[0];
}
function nearbyTelText(tel) {
  var d = String(tel || '').replace(/[^0-9]/g, '');
  if (d.length === 11) return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  if (d.length === 10) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
  if (d.length === 9) return d.slice(0, 2) + '-' + d.slice(2, 5) + '-' + d.slice(5);
  if (d.length === 8) return d.slice(0, 4) + '-' + d.slice(4);
  return String(tel || '');
}
function replyNearbyTel() {
  var list = window._lastNearby || [];
  if (!list.length) return false;
  var lines = [], i;
  for (i = 0; i < list.length; i++) {
    lines.push((i + 1) + '. ' + list[i].name + ' — ' + (list[i].tel ? nearbyTelText(list[i].tel) : '등록된 번호 없음(지도에서 확인)'));
  }
  var text = '방금 안내한 주변 장소 전화번호입니다.\n' + lines.join('\n')
    + '\n등록된 번호가 없는 곳은 아래 매장 정보 버튼으로 확인해 주세요.';
  var bub = addBub('ai', text + '\n' + LIFE_TAIL);
  if (!bub) return true;
  for (i = 0; i < list.length; i++) {
    if (list[i].tel) appendTelAction(bub, list[i].tel, ' ' + list[i].name);
  }
  appendSearchActions(bub, list[0].name + ' 매장 전화번호', 'general');
  say(text);
  return true;
}
function replyNearbyCall(item) {
  if (!item) return false;
  if (!item.tel) {
    var t0 = item.name + '은(는) 등록된 전화번호가 없어 바로 연결이 어려워요. 아래 매장 정보에서 번호를 확인해 바로 걸어 주세요.';
    var b0 = addBub('ai', t0 + '\n' + LIFE_TAIL);
    if (b0) appendSearchActions(b0, item.name + ' 전화번호', 'general');
    say(t0);
    return true;
  }
  var tel = nearbyTelText(item.tel);
  var text = item.name + ' ' + tel + '로 전화 연결합니다.';
  var bub = addBub('ai', text);
  if (bub) appendTelAction(bub, item.tel, ' ' + item.name + ' ' + tel);
  say(text);
  /* 버튼과 같은 tel: 링크를 눌러 바로 연결 시도 */
  try {
    var a = document.createElement('a');
    a.href = 'tel:' + String(item.tel).replace(/[^0-9]/g, '');
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); }, 800);
  } catch (e) {}
  return true;
}