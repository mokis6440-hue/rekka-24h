/* m77236 — index.html L77236 에서 분리 (v621) */
var RK_MODE_KEY = 'rk-mode-v1';
var RK_MODE = 'daily';
var RK_TOW_HINT = /견인|렉카|구난|출동|사고|고장|배터리|방전|타이어|펑크|잠금|시동|부품|공임|정비|공업사|요금|견적|비용|톤수|특장|크레인|원치|윈치|타워|트럭|화물|차량번호|보험|긴급|수리/;
function rkEffMode(q) {
  try {
    var t = String(q == null ? '' : q);
    return RK_TOW_HINT.test(t) ? 'tow' : 'daily';
  } catch (e) { return 'daily'; }
}
try { window.rkEffMode = rkEffMode; } catch (eEff) {}
function rkModePaint() {
  try {
    var d = document.getElementById('rk-mode-daily'), t = document.getElementById('rk-mode-tow');
    var isD = (RK_MODE !== 'tow');
    if (d) { d.classList.toggle('on', isD); d.setAttribute('aria-pressed', isD ? 'true' : 'false'); }
    if (t) { t.classList.toggle('on', !isD); t.setAttribute('aria-pressed', !isD ? 'true' : 'false'); }
    var pd = document.getElementById('rmp-daily'), pt = document.getElementById('rmp-tow');
    if (pd) pd.classList.toggle('on', isD);
    if (pt) pt.classList.toggle('on', !isD);
  } catch (e) {}
}
function rkModeTab(ev, m) {
  try { if (ev) { ev.stopPropagation(); ev.preventDefault(); } } catch (e) {}
  rkModeSet(m);
  return false;
}
function rkModePanelOpen(why) {
  /* v588b(#84240) — 모드 선택 팝업 없이, 누르는 즉시 통합 음성 대화방으로 들어간다 */
  try { rkModePanelClose(); } catch (eP0) {}
  try { rkMicPrewarm(); } catch (eP1) {}
  try { return rkModePanelPick(null, 'daily'); } catch (eP2) {}
  return false;
}
function rkModePanelClose() {
  var p = document.getElementById('rk-mode-panel');
  if (p && !p.hidden) {
    p.hidden = true;
    try { document.body.classList.remove('mode-panel-open'); } catch (e0) {}
    try { if (typeof rkHistWithdraw === 'function') rkHistWithdraw('rk-mode-panel'); } catch (e1) {}
    try { if (typeof window._rkModeScrollY === 'number') window.scrollTo(0, window._rkModeScrollY); } catch (e2) {}
  } else if (p) {
    p.hidden = true;
    try { document.body.classList.remove('mode-panel-open'); } catch (e3) {}
  }
  return true;
}
function rkModePanelToggle(why) {
  var p = document.getElementById('rk-mode-panel');
  if (!p) return false;
  if (p.hidden) return rkModePanelOpen(why);
  p.hidden = true;
  return false;
}
var RK_MODE_HELLO = {
  daily: '레키입니다. 무엇이든 편하게 말씀해 주세요.',
  tow: '레키입니다. 무엇이든 편하게 말씀해 주세요.'
};
function rkModeSayHello(m) {
  var txt = RK_MODE_HELLO[(m === 'tow') ? 'tow' : 'daily'];
  try {
    if (typeof rkRtAiSpokenPush === 'function') rkRtAiSpokenPush(txt);
    window._rkAiLastText = txt;
    if (typeof rkRtEchoLock === 'function') rkRtEchoLock(3200);
  } catch (e0) {}
  var spoke = false;
  try { spoke = (typeof rkRtSpeakNow === 'function') && rkRtSpeakNow(txt); } catch (e1) { spoke = false; }
  if (!spoke) {
    try { rkSpeakMark(9000); } catch (e2) {}     /* 대기 잠금을 잠깐 풀고 이 인사만 읽는다 */
    try { speak(txt); } catch (e3) {}
  }
  try { setToast(' ' + txt); } catch (e4) {}
  return true;
}
function rkModePanelPick(ev, m) {
  try { if (ev) { ev.stopPropagation(); ev.preventDefault(); } } catch (e) {}
  rkModeSet(m, true);
  rkModePanelClose();
  /* v557 — 고르자마자 전체화면에 움직이는 대기 자막을 먼저 띄우고,
     실제 WebRTC 연결이 끝나 “진짜 들리는 순간”에만 듣기 상태로 넘긴다(안내음과 말이 겹치지 않게) */
  var already = false;
  try { already = (typeof rkRtActive !== 'undefined' && rkRtActive); } catch (eAl) {}
  /* v572 — 이미 대화가 켜져 있어도 모드를 바꿀 때는 레키 실행 화면을 '항상' 먼저 보여 준다 */
  try { if (window.rkVsSwitchBoot) window.rkVsSwitchBoot(m); else if (window.rkVsBoot) rkVsBoot(m); } catch (eB0) {}
  try { rkModeStartVoice(); } catch (eV0) {}
  if (already) { try { rkModeSayHello(m); } catch (eHi) {} }   /* 이미 대화 중이면 짧은 인사만 */
  try { setToast((m === 'tow' ? ' ' : ' ') + RK_MODE_HELLO[(m === 'tow') ? 'tow' : 'daily']); } catch (e1) {}
  return false;
}
function rkModePanelGo() {
  rkModePanelClose();
  try { setToast(RK_MODE === 'tow' ? ' 견인모드로 음성 대화를 시작합니다.' : ' 일상모드로 음성 대화를 시작합니다.'); } catch (e) {}
  /* v557 — 모드 창을 닫고 바로 시작해도 먼저 대기 자막을 보여 준다 */
  var already = false;
  try { already = (typeof rkRtActive !== 'undefined' && rkRtActive); } catch (eAl) {}
  /* v572 — 대화 중이어도 모드 창을 닫고 시작할 때 레키 실행 화면을 먼저 보여 준다 */
  try { if (window.rkVsSwitchBoot) window.rkVsSwitchBoot(RK_MODE); else if (window.rkVsBoot) rkVsBoot(RK_MODE); } catch (eB) {}
  rkModeStartVoice();
  return true;
}
function rkModeStartVoice() {
  try {
    if (typeof rkRtActive !== 'undefined' && rkRtActive) return true;
    /* v548 — 고른 즉시 '듣고 있어요'로 보여 준다(한 번 더 누를 필요 없음)
       v557 — 대기 자막이 떠 있는 동안에는 건드리지 않는다(연결 완료 때만 바뀌게) */
    try { if (typeof vsState === 'function' && !window._rkVsBooting) vsState('듣고 있어요… 말씀하세요', true); } catch (eVs0) {}
    try {
      var viNow = document.getElementById('v-input');
      if (viNow && !String(viNow.value || '').replace(/\s/g, '') && !window._rkVsBooting) viNow.value = ' 바로 듣고 있어요…';
    } catch (eIn0) {}
    try { if (!window._rkVsBooting) setToast(' 말씀 듣고 있어요…'); } catch (eT0) {}
    if (typeof rkHfOn !== 'undefined' && rkHfOn) { try { startListening(); } catch (e0) {} return true; }
    if (typeof rkHfToggle === 'function') { try { rkHfToggle(); } catch (e1) {} }
    else { try { startListening(); } catch (e2) {} }
    /* v548 — 예전 1.6초 폴백은 너무 늦었다(그동안 무반응처럼 보였다). 0.5초로 줄여
       실시간 연결이 막힌 경우에도 곧바로 일반 듣기로 '듣는 상태'를 만든다. */
    setTimeout(function () {
      try {
        var live = (typeof rkRtActive !== 'undefined' && rkRtActive);
        var hf = (typeof rkHfOn !== 'undefined' && rkHfOn);
        var conn = (typeof rkRtConnecting !== 'undefined' && rkRtConnecting);
        if (!live && !hf && !conn) {
          try { if (typeof rkHfSet === 'function') rkHfSet(true); } catch (e3) {}
          try { startListening(); } catch (e4) {}
          try { if (typeof vsState === 'function' && !window._rkVsBooting) vsState('듣고 있어요… 말씀하세요', true); } catch (eVs1) {}
          try { if (window._rkVsBooting && window.rkVsReady) window.rkVsReady(); } catch (eVs2b) {}
        }
      } catch (e5) {}
    }, 500);
  } catch (e) {}
  return true;
}
function rkTalkTap(ev) {
  try { if (ev && ev.stopPropagation) ev.stopPropagation(); } catch (e) {}
  /* v542 — 이미 켜져 있으면(실시간 대화·음성 대기) 모드 창 없이 바로 끈다 */
  var _live = false;
  try { _live = (typeof rkRtActive !== 'undefined' && rkRtActive) || (typeof rkHfOn !== 'undefined' && rkHfOn) || !!window._rkVoiceStandby; } catch (eL) {}
  if (_live) {
    try { if (typeof rkModePanelClose === 'function') rkModePanelClose(); } catch (eC) {}
    try { if (typeof rkRtStop === 'function') rkRtStop(true); } catch (eS) {}
    try { if (typeof rkHfSet === 'function') rkHfSet(false); } catch (eH) {}
    try {
      var hb2 = document.getElementById('rk-hf-btn');
      if (hb2) { hb2.classList.remove('on', 'live'); hb2.setAttribute('aria-pressed', 'false'); }
    } catch (eB) {}
    window._rkVoiceStandby = false;
    try { setToast(' 음성 대화를 껐어요.'); } catch (eT2) {}
    return false;
  }
  var p = document.getElementById('rk-mode-panel');
  if (p && p.hidden) { try { rkMicPrewarm(); } catch (eMw2) {} rkModePanelOpen('bar'); return false; }
  rkModePanelClose();
  try { startListening(); } catch (e2) {}
  return false;
}
function rkHfToggleWithMode() {
  /* v542 — ON(실시간 대화 중·음성 대기 중·버튼 켜짐)일 때는 모드 창을 띄우지 않고 무조건 바로 OFF */
  var on = false;
  try { on = (typeof rkHfOn !== 'undefined' && rkHfOn) || (typeof rkRtActive !== 'undefined' && rkRtActive); } catch (e) {}
  var hb = document.getElementById('rk-hf-btn');
  if (!on && hb && hb.classList.contains('on')) on = true;
  try { if (!on && window._rkVoiceStandby) on = true; } catch (eSb) {}
  try { if (!on && typeof rkRtDc !== 'undefined' && rkRtDc && rkRtDc.readyState === 'open') on = true; } catch (eDc) {}
  if (on) {
    try { if (typeof rkModePanelClose === 'function') rkModePanelClose(); } catch (e0) {}
    try {
      if (typeof rkRtActive !== 'undefined' && rkRtActive && typeof rkRtStop === 'function') rkRtStop(true);
      if (typeof rkHfSet === 'function') rkHfSet(false);
      if (hb) { hb.classList.remove('on', 'live'); hb.setAttribute('aria-pressed', 'false'); hb.setAttribute('aria-label', '음성으로 실행 꺼짐 — 눌러서 켜기'); }
      window._rkVoiceStandby = false;
      try { setToast(' 음성으로 실행을 껐어요.'); } catch (eT) {}
    } catch (e1) { try { rkHfToggle(); } catch (e2) {} }
    return;
  }
  rkModePanelOpen('hf');
}
function rkModeName() { return (RK_MODE === 'tow') ? '견인 모드' : '생활 모드'; }
function rkModeSet(m, quiet) {
  m = 'daily';   /* v588b(#84240) — 모드 구분 없음: 언제나 통합 모드 하나 */
  RK_MODE = m;
  try { localStorage.setItem(RK_MODE_KEY, m); } catch (e1) {}
  rkModePaint();
  try { if (window.rkVsPaintMode) rkVsPaintMode(); } catch (eVs4) {}
  /* 실시간 음성 지침도 모드별이라, 다음 세션은 새 지침으로 받도록 미리 받은 비밀값을 비운다 */
  try { if (window.rkRtPrefetch) { rkRtPrefetch.tok = ''; rkRtPrefetch.at = 0; rkRtPrefetch.promise = null; } } catch (e2) {}
  /* v537(#66521) — 실시간 대화가 이미 열려 있으면, 끊지 않고 다음 대답부터 새 모드가 적용되게 알린다 */
  try {
    if (typeof rkRtActive !== 'undefined' && rkRtActive && typeof rkRtDc !== 'undefined' && rkRtDc && rkRtDc.readyState === 'open') {
      var note = '[통합 모드] 모드 구분 없이 하나의 비서로 답하세요. 날씨·맛집·노래·번역 같은 일상 질문에는 견인·출동 영업 멘트를 붙이지 말고 친절한 레키 비서처럼, 사고·고장·견인·구난·배터리·타이어·요금·특장차 질문에는 국토부 요금표와 현장 지식으로 전문적으로 답하세요.';
      rkRtDc.send(JSON.stringify({ type: 'conversation.item.create', item: { type: 'message', role: 'system', content: [{ type: 'input_text', text: note }] } }));
    }
  } catch (eRt) {}
  if (!quiet) {
    var msg = (m === 'tow')
      ? '견인 모드로 바꿨어요. 사고·고장·견인·구난·요금 안내 위주로 바로 답할게요.'
      : '생활 모드로 바꿨어요. 맛집·노래·지명·상식 같은 보통 질문에 일반 비서처럼 답할게요.';
    try { setToast(msg); } catch (e3) {}
  }
  return true;
}
function rkModeVoiceCtx() {
  /* 음성 대화가 켜져 있거나 음성 창이 열려 있을 때만 '실행 화면'을 앞세운다(글자 채팅에서 모드만 바꿀 때는 띄우지 않는다) */
  try { if (typeof rkRtActive !== 'undefined' && rkRtActive) return true; } catch (e0) {}
  try { if (typeof rkHfOn !== 'undefined' && rkHfOn) return true; } catch (e1) {}
  try { if (window._rkVoiceStandby) return true; } catch (e2) {}
  try { var b = document.getElementById('rk-vs'); if (b && !b.hidden) return true; } catch (e3) {}
  return false;
}
function rkModeCmd(text) {
  var s = String(text || '').replace(/\s+/g, '').replace(/[.!?~]/g, '');
  if (!s || s.length > 20) return false;
  /* v572 — 말로 모드를 바꿀 때도 레키 실행 화면을 먼저 보여 준다 */
  var _bootSw = function (mm) { try { if (window.rkVsSwitchBoot && rkModeVoiceCtx()) window.rkVsSwitchBoot(mm); } catch (eB) {} };
  if (/^(일상모드|일상모드로|일상모드로해|일상모드로해줘|일상모드켜|일상모드켜줘|일상모드전환|일상모드로전환|일상모드로바꿔|일상모드로바꿔줘|일상으로|일상모드야|생활모드|생활모드로|생활모드로해|생활모드로해줘|생활모드켜|생활모드켜줘|생활모드전환|생활모드로전환|생활모드로바꿔|생활모드로바꿔줘|생활모드야)$/.test(s)) { _bootSw('daily'); rkModeSet('daily'); try { rkModeSayHello('daily'); } catch (eH1) {} return true; }
  if (/^(견인차모드|견인차모드로|견인차모드로해|견인차모드로해줘|견인차모드켜|견인차모드켜줘|견인차모드전환|견인차모드로전환|견인차모드로바꿔|견인차모드로바꿔줘|견인모드|견인모드로|견인차로|견인차모드야)$/.test(s)) { _bootSw('tow'); rkModeSet('tow'); try { rkModeSayHello('tow'); } catch (eH2) {} return true; }
  return false;
}
try { rkModePaint(); } catch (eM1) {}
try { window.rkModeVoiceCtx = rkModeVoiceCtx; window.rkModeSet = rkModeSet; window.rkModeCmd = rkModeCmd; window.rkModeName = rkModeName; window.rkTalkTap = rkTalkTap; window.rkHfToggleWithMode = rkHfToggleWithMode; window.rkModePanelPick = rkModePanelPick; window.rkModePanelGo = rkModePanelGo; window.rkModeTab = rkModeTab; } catch (eM2) {}