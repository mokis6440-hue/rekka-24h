/* ══════════════════════════════════════════════════════════════════════════
   v674 (사장님 제보 #102654 · #102675 · #102705) — 레키 대화방 「생존 + 먼저 말 걸기」
     ①  아무 말 없이 10·30·60초 넘게 가만히 있어도 대화방(#rk-vs)이 닫히거나
         대문으로 튕겨 나가지 않는다. (손대지 않았는데 닫힌 것은 알아서 되살린다)
     ②  음성 연결이 조용히 끊기면(마이크·WebRTC) 화면 밖으로 나가지 않고
         같은 방에서 다시 연결한다. 세 번 실패하면 [터치해서 말하기] 대기로 남는다.
     ③  11초쯤 조용하면 레키가 먼저 다정하게 일상 대화로 말을 건다.
         그 뒤로는 간격을 늘려 가며 몇 번만(재촉하지 않게) 말을 건다.
     ④  그때부터는 개인 일상 대화 모드로 이어 간다 — 안부·날씨·하루·기분·잡담.
         견적·출동·서류·전화·위치 이야기가 나오면 곧바로 업무로 되돌아 처리한다.
     ⑤  화면이 꺼졌다 켜지거나 앱이 새로 떠도 10분 안이면 대화방을 다시 연다.
   이모지 금지 — 그림문자 없이 글자만.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkIdle674) return;
  window.__rkIdle674 = 1;

  var KEEP_KEY = 'rk_room_keep_v674';       /* 새로 뜬 뒤 대화방 되살리기 */
  var SILENT_CLOSE_MS = 4500;               /* 이만큼 손대지 않았는데 닫히면 '튕김'으로 본다 */
  var MIN_OPEN_MS = 2500;                   /* 방을 연 지 이만큼 지난 뒤에만 되살린다 */
  var MAX_REOPEN = 8;                       /* 한 번 연 방에서 되살리는 최대 횟수 */
  var NUDGE_GAP = [11, 22, 28, 40, 50, 60]; /* 조용한 뒤 첫 인사·그다음 간격(초) — 다 하면 그친다 */
  var SPEAK_GRACE_MS = 2200;                /* 레키가 말을 끝낸 뒤 이만큼은 기다린다 */
  var LINK_TRY_MAX = 3;                     /* 다시 붙이기 최대 횟수 — 그 뒤에는 손님이 누르게 */
  var LINK_WAIT_MS = [280, 1400, 3000];     /* 시도 사이 쉬는 시간(첫 시도는 곧바로) */

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function now() { return Date.now(); }
  function boxEl() { return $('rk-vs'); }
  function visible() { var v = boxEl(); return !!(v && !v.hidden); }
  function liveOn() { var v = boxEl(); return !!(v && !v.hidden && v.classList.contains('on')); }
  function log(what) {
    try {
      window.rkIdleLog = window.rkIdleLog || [];
      window.rkIdleLog.push({ t: now(), what: String(what) });
      if (window.rkIdleLog.length > 150) window.rkIdleLog.shift();
    } catch (e) {}
  }

  /* ── 사람이 지금 움직였나 ─────────────────────────────────────────────── */
  var lastUserAt = now();
  var lastPopAt = 0;
  var touchLog = [];
  function touched(ev) {
    lastUserAt = now();
    try {
      if (touchLog.length < 40) {
        var t = ev && ev.target;
        touchLog.push((ev.type || '?') + ':' + (t && (t.id || t.tagName) ? (t.id || t.tagName) : '-'));
        window.rkTouchedLog = touchLog;
      }
    } catch (e) {}
  }
  try {
    /* click 은 코드로 부른 .click() 에도 온다 — 사람 손(포인터·터치·키·입력)만 센다 */
    ['pointerdown', 'touchstart', 'keydown', 'input'].forEach(function (ev) {
      document.addEventListener(ev, touched, true);
    });
  } catch (e) {}
  try { window.addEventListener('popstate', function () { lastPopAt = now(); lastUserAt = now(); }, true); } catch (e) {}

  /* ── 방 상태 ──────────────────────────────────────────────────────────── */
  var wantOpen = false;      /* 사장님이 열어 둔 방인가 */
  var openedAt = 0;
  var reopens = 0;
  var nudgeIx = 0;
  var nextNudgeAt = 0;
  var personalNoteSent = 0;
  var workNoteSent = 0;
  var micTries = 0;
  var deadN = 0;
  var linkN = 0;          /* 지금 몇 번째 다시 붙이기인가 */
  var linkAt = 0;         /* 다시 붙이기 시작한 시각 */
  var linkT = 0;          /* 다시 붙이기 타이머 */
  var linkGiveUp = 0;
  var lastMicTry = 0;
  var lastSpeakAt = 0;
  var lastAiAt = 0;        /* 레키가 마지막으로 말한(글 포함) 시각 — 답변을 읽는 중에 재촉하지 않게 */
  var lastHeardTx = '';

  function resetCounters() {
    openedAt = now();
    reopens = 0; nudgeIx = 0; nextNudgeAt = 0; micTries = 0; lastMicTry = 0;
    linkN = 0; linkAt = 0; linkGiveUp = 0;
    try { clearTimeout(linkT); linkT = 0; window._rkLinking = 0; } catch (eRc0) {}
    lastHeardTx = '';
    personalNoteSent = 0; workNoteSent = 0; deadN = 0;
    lastAiAt = 0;
  }
  function keep(on_) {
    try {
      if (on_) sessionStorage.setItem(KEEP_KEY, JSON.stringify({ at: now(), live: !!window.rkRtActive }));
      else sessionStorage.removeItem(KEEP_KEY);
    } catch (e) {}
  }

  /* 여는 문 — 앱이 부르는 그대로 두고 표시만 남긴다 */
  function wrapOpen() {
    var f = window.rkVsOpen;
    if (typeof f !== 'function' || f.__rk674open) return;
    var w = function () {
      var was = visible();
      var r = f.apply(this, arguments);
      wantOpen = true;
      /* 이미 열려 있는 방을 또 여는 호출(주기적 재확인)은 '손님이 말했다'로 치지 않는다 */
      if (!was) { resetCounters(); lastUserAt = now(); }
      keep(true);
      return r;
    };
    w.__rk674open = 1;
    window.rkVsOpen = w;
  }

  /* ── 되살리기 ─────────────────────────────────────────────────────────── */
  var reopening = 0;
  function reopen(why) {
    if (reopening) return false;
    if (!wantOpen) return false;
    if (visible()) return false;
    if (reopens >= MAX_REOPEN) { log('reopen-stop ' + why); return false; }
    reopening = 1;
    reopens++;
    log('reopen(' + why + ') #' + reopens);
    try { if (typeof window.rkVsOpen === 'function') window.rkVsOpen(); } catch (e) {}
    try { if (window.rkVsSet) window.rkVsSet('listen', { text: '듣고 있어요 · 편하게 말씀하세요' }); } catch (e) {}
    try {
      var g = $('rk-gate');
      if (g && !g.hidden && typeof window.rkGateHide === 'function') window.rkGateHide();
    } catch (e) {}
    setTimeout(function () { reopening = 0; }, 900);
    return true;
  }

  /* ── 방 열림/닫힘 감시 — 손대지 않았는데 닫혔으면 튕긴 것으로 본다 ────── */
  var hidTimer = 0;
  function onRoomChanged(wasVisible) {
    var isNow = visible();
    if (isNow === wasVisible) return;
    if (isNow) {
      if (!wantOpen) resetCounters();
      wantOpen = true;
      if (!openedAt) openedAt = now();
      keep(true);
      return;
    }
    var idleFor = now() - Math.max(lastUserAt, lastPopAt);
    var openedFor = openedAt ? now() - openedAt : 0;
    log('closed idle=' + Math.round(idleFor / 1000) + 's open=' + Math.round(openedFor / 1000) + 's want=' + wantOpen);
    if (idleFor < SILENT_CLOSE_MS) {        /* 손님이 방금 손댔다 — 직접 닫은 것으로 본다 */
      wantOpen = false;
      reopens = 0;
      keep(false);
      return;
    }
    if (openedFor < MIN_OPEN_MS) return;
    if (!wantOpen) { keep(false); return; }  /* 이미 끝낸 방은 되살리지 않는다 */
    clearTimeout(hidTimer);
    hidTimer = setTimeout(function () { if (!visible()) reopen('silent-close'); }, 650);
  }
  function watchRoom() {
    var v = boxEl();
    if (!v) { setTimeout(watchRoom, 600); return; }
    var was = visible();
    try {
      new MutationObserver(function () {
        var isNow = visible();
        if (isNow !== was) { var old = was; was = isNow; onRoomChanged(old); }
      }).observe(v, { attributes: true, attributeFilter: ['hidden'] });
    } catch (e) {}
  }
  watchRoom();

  /* ── 새로 뜬 뒤 대화방 되살리기(화면 꺼짐·앱 정리) ────────────────────── */
  var restoreTries = 0;
  function restore() {
    var st = null;
    try { st = JSON.parse(sessionStorage.getItem(KEEP_KEY) || 'null'); } catch (e) { st = null; }
    if (!st || !st.at || now() - st.at > 10 * 60 * 1000) return true;
    if (visible()) return true;
    if (typeof window.rkVsOpen !== 'function') {
      if (restoreTries++ < 12) { setTimeout(restore, 500); return false; }
      return true;
    }
    log('restore-after-reload');
    try { window.rkVsOpen(); } catch (e) { return true; }
    try {
      if (window.rkVsSet) window.rkVsSet('listen', { text: '다시 켰어요 · 듣고 있어요' });
      if (st.live && typeof window.rkRtStart === 'function') setTimeout(function () { try { window.rkRtStart(); } catch (e) {} }, 1100);
    } catch (e) {}
    return true;
  }
  setTimeout(function () { restore(); }, 1500);

  /* ── 레키가 말 중인가 / 소리 끈 모드인가 ──────────────────────────────── */
  function lekkISpeaking() {
    try { if (window.speechSynthesis && speechSynthesis.speaking) return true; } catch (e) {}
    try { if (window._rkTtsAudio && !window._rkTtsAudio.paused) return true; } catch (e) {}
    /* rkRtAudio 는 연결돼 있는 동안 늘 재생 중(무음)이라 '말하는 중'으로 보면 안 된다 */
    try { if (window._rkAiSpeakAt && now() - window._rkAiSpeakAt < SPEAK_GRACE_MS) return true; } catch (e) {}
    if (now() - lastSpeakAt < SPEAK_GRACE_MS) return true;
    return false;
  }
  function mutedMode() {
    try { if (window.RK_MEET && window.RK_MEET.on) return true; } catch (e) {}
    try { if (window.rk607Muted && window.rk607Muted()) return true; } catch (e) {}
    return false;
  }
  function towMode() {
    try { if (window.RK_MODE === 'tow') return true; } catch (e) {}
    try { var v = boxEl(); if (v && v.getAttribute('data-m') === 'tow') return true; } catch (e) {}
    return false;
  }

  /* ── 일상 대화 멘트(사장님 예시 그대로 + 이어 갈 말) ──────────────────── */
  var LINES = [
    '저 여기 계속 기다리고 있어요! 오늘 하루 어떠세요? 날씨 얘기든 가벼운 수다든 편하게 말씀해 주세요.',
    '조용하시네요~ 요즘 길 상황이나 궁금한 거 있으시면 아무 얘기나 편하게 걸어 주세요!',
    '심심하시죠? 저랑 잠깐 수다 떨까요. 오늘 어디 다녀오셨어요?',
    '혹시 운전 중이세요? 안전운전하시고요, 궁금한 거 있으면 언제든 불러 주세요.',
    '오늘 날씨 어떤지 궁금하시면 제가 바로 확인해 드릴게요. 그냥 수다도 좋아요.',
    '잠깐 쉬시는 중이면 저랑 얘기해요. 요즘 어떻게 지내세요?',
    '말씀 기다리고 있어요. 견인비든 위치든 날씨든, 편하게 물어보세요.',
    '저는 여기 있어요. 급한 일이나 힘든 일 있으면 바로 말씀해 주세요.',
    '오늘 하루 고생 많으셨어요. 잠깐 가볍게 얘기 나눠요.',
    '궁금한 게 있으면 레키야 하고 불러 주세요. 계속 듣고 있을게요.'
  ];
  var LINES_TOW = [
    '대기 중이에요. 현장 상황이나 견적 궁금한 거 있으면 편하게 말씀해 주세요.',
    '조용하네요. 사고·고장 접수는 언제든 바로 받습니다. 가벼운 얘기도 좋아요.',
    '혹시 출동 준비 중이세요? 안전하게 다녀오시고, 궁금한 거 있으면 불러 주세요.',
    '오늘 하루 어떠세요? 요금이든 길 상황이든 편하게 물어보세요.'
  ];
  function pickLine() {
    var arr = towMode() ? LINES_TOW : LINES;
    return arr[nudgeIx % arr.length];
  }

  /* ── 개인 일상 대화 모드 / 업무 복귀 ──────────────────────────────────── */
  var NOTE_PERSONAL = '[개인 일상 대화 모드] 손님이 조용해서 레키가 먼저 말을 걸었습니다. 지금부터는 개인 일상 대화로 이어 가세요. '
    + '안부·날씨·하루·기분·고민·잡담을 친근하고 다정하게, 존댓말로 한두 문장(25~60자)만 말하세요. '
    + '견적·출동·서류·전화·위치·CCTV 이야기가 나오면 언제든 즉시 업무로 전환해 정확히 처리하세요. '
    + '손님이 다시 조용해지면 가끔 한 마디씩 먼저 말을 걸어도 좋습니다.';
  var NOTE_WORK = '[업무 모드] 손님이 업무를 요청했습니다. 일상 대화를 멈추고 출동·견적·서류·전화·위치 안내를 정확하고 짧게 처리하세요.';
  var RE_WORK = /(견적|출동|요금|얼마|견인|구난|윈치|크레인|서류|계산서|동의서|청구|결재|전화|번호|위치|지도|씨씨티비|cctv|접수|배차|기사|톤|톤수|보험|정비|공업사|카메라|사진|번역)/;

  function dcOpen() {
    try {
      var dc = window.rkRtDc;
      return !!(dc && dc.readyState === 'open');
    } catch (e) { return false; }
  }
  function sendNote(text) {
    try {
      var dc = window.rkRtDc;
      if (!dc || dc.readyState !== 'open') return false;
      dc.send(JSON.stringify({
        type: 'conversation.item.create',
        item: { type: 'message', role: 'system', content: [{ type: 'input_text', text: text }] }
      }));
      return true;
    } catch (e) { return false; }
  }

  /* ── 레키가 먼저 말 걸기 ──────────────────────────────────────────────── */
  function speakLine(text) {
    var said = false;
    try {
      try { if (window.rkVsSub) window.rkVsSub('[ai] ' + text); } catch (e0) {}
      try { if (window.rkVsSet) window.rkVsSet('answer'); } catch (e1) {}
      try { if (window.rkVsMoodLocal) window.rkVsMoodLocal('cheer', 'joy'); } catch (e2) {}
      if (!mutedMode()) {
        if (dcOpen()) { try { said = !!window.rkRtSpeakNow(text); } catch (e3) { said = false; } }
        if (!said) { try { said = !!window.rkVoiceSpeakFallback(text); } catch (e4) { said = false; } }
        if (!said) { try { if (typeof window.say === 'function') { window.say(text); said = true; } } catch (e5) {} }
      }
      /* 소리를 못 내도 글로는 남긴다 — 조용히 기다리는 것보다 낫다 */
      try { if (window.rkNudge) window.rkNudge(text, '', 14000); } catch (e6) {}
      try {
        if (!liveOn() && typeof window.addBub === 'function') {
          try { if (window.enterChat) window.enterChat(); } catch (e7) {}
          window.addBub('ai', text);
        }
      } catch (e8) {}
      lastSpeakAt = now();
      lastAiAt = now();
      log('nudge#' + nudgeIx + ' said=' + (said ? 1 : 0));
      /* 소리로 말했으면 말이 끝난 뒤 듣기로 돌아온다 */
      setTimeout(function () {
        try {
          if (!lekkISpeaking() && typeof window.rkVsSet === 'function') window.rkVsSet('listen', { text: '듣고 있어요 · 편하게 말씀하세요' });
        } catch (e9) {}
      }, 9000);
      return said;
    } catch (e) { log('nudge-fail ' + e); return false; }
  }

  function nudgeNow() {
    if (!wantOpen || !visible()) return false;
    if (window._rkVsBooting || window._rkVsSwitching) return false;
    if (lekkISpeaking()) return false;
    var text = pickLine();
    if (!personalNoteSent) { if (sendNote(NOTE_PERSONAL)) personalNoteSent = 1; }
    speakLine(text);
    nudgeIx++;
    /* 다음 말 걸기까지 — 뒤로 갈수록 간격을 늘린다 */
    var gap = NUDGE_GAP[Math.min(nudgeIx, NUDGE_GAP.length - 1)];
    nextNudgeAt = now() + gap * 1000;
    return true;
  }

  /* 손님이 말하면 셈을 처음부터. 업무 이야기면 업무 모드로 되돌린다 */
  function heardUser(t) {
    var s = String(t == null ? '' : t).trim();
    if (!s) return;
    if (/^\[(wait|idle|ai)\]/i.test(s)) return;
    if (s !== lastHeardTx) { lastHeardTx = s; log('heard ' + s.slice(0, 46)); }
    lastUserAt = now();
    nudgeIx = 0;
    nextNudgeAt = 0;
    micTries = 0;
    if (/^\[(me|mic)\]/i.test(s)) return;
    if (personalNoteSent && !workNoteSent && RE_WORK.test(s)) {
      if (sendNote(NOTE_WORK)) workNoteSent = 1;
      log('work-mode');
    }
  }

  /* 앱의 자막·알아들은 말 갈래에 끼어들어 '손님이 말했다'를 센다 */
  function hookSpeech() {
    var sub = window.rkVsSub;
    if (typeof sub === 'function' && !sub.__rk674) {
      var w = function (t) { try { heardUser(t); } catch (e) {} return sub.apply(this, arguments); };
      w.__rk674 = 1; window.rkVsSub = w;
    }
    var heard = window.rkVsHeard;
    if (typeof heard === 'function' && !heard.__rk674) {
      var w2 = function (t) { try { heardUser(t); } catch (e) {} return heard.apply(this, arguments); };
      w2.__rk674 = 1; window.rkVsHeard = w2;
    }
  }

  /* ── 마이크·연결 되살리기 ─────────────────────────────────────────────── */
  function linking() {
    try { var v = boxEl(); return !!(v && v.getAttribute('data-st') === 'link'); } catch (e) { return false; }
  }
  function dcLive() {
    try { var dc = window.rkRtDc; return !!(dc && dc.readyState === 'open' && window.rkRtActive); } catch (e) { return false; }
  }
  /* 다시 붙였다 — 상태줄·타이머·파형이 모두 '듣기'로 함께 돌아온다 */
  function linkDone(why) {
    log('link-done(' + why + ') #' + linkN);
    linkN = 0; linkAt = 0; linkGiveUp = 0; deadN = 0; micTries = 0;
    try { clearTimeout(linkT); linkT = 0; } catch (e0) {}
    try { window._rkLinking = 0; } catch (e1) {}
    try { if (window.rkVsSet) window.rkVsSet('listen', { text: '듣고 있어요 · 편하게 말씀하세요' }); } catch (e2) {}
  }
  /* 끝내 못 붙였다 — 배너를 영원히 달고 있지 않고, 손님이 누를 수 있게 확실히 끝낸다 */
  function linkFail(why) {
    log('link-fail(' + why + ') #' + linkN);
    linkN = 0; linkAt = 0; linkGiveUp = 1;
    try { clearTimeout(linkT); linkT = 0; } catch (e0) {}
    try { window._rkLinking = 0; } catch (e1) {}
    try { if (window.rkRtStop) window.rkRtStop(true); } catch (e2) {}
    try { if (window.rkVsSet) window.rkVsSet('error', { text: '연결이 끊겼어요 — 이퀼라이저를 눌러 다시 말해 주세요' }); } catch (e3) {}
  }
  function reconnect(why) {
    if (linkN >= LINK_TRY_MAX) { linkFail('tries'); return false; }
    linkN++;
    if (!linkAt) linkAt = now();
    log('reconnect(' + why + ') #' + linkN);
    try { window._rkLinking = 1; } catch (eLk) {}
    try { if (typeof window.rkRtStop === 'function') window.rkRtStop(true); } catch (e0) {}
    /* 상태는 'link' — 상태줄·대화창 머리줄이 같은 말을 하고, 듣기 파형·타이머는 멈춘다 */
    try { if (window.rkVsSet) window.rkVsSet('link', { text: '다시 연결하고 있어요 · 잠시만요' }); } catch (e1) {}
    try { clearTimeout(linkT); } catch (eT0) {}
    linkT = setTimeout(function () {
      linkT = 0;
      if (!wantOpen || !visible()) { window._rkLinking = 0; return; }
      try { if (typeof window.rkRtStart === 'function') window.rkRtStart(); } catch (e2) {}
    }, LINK_WAIT_MS[Math.min(linkN - 1, LINK_WAIT_MS.length - 1)]);
    return true;
  }

  /* ── 1초마다: 연결 감시 · 먼저 말 걸기 ────────────────────────────────── */
  setInterval(function () {
    try {
      hookSpeech();
      wrapOpen();
      if (!wantOpen || !visible()) { deadN = 0; return; }

      var live = false;
      try { live = !!window.rkRtActive; } catch (e) {}
      var speaking = lekkISpeaking();

      /* ⓪ 다시 붙이는 중 — 붙으면 곧바로 듣기로, 오래 걸리면 다음 시도 */
      if (linking()) {
        if (dcLive()) { linkDone('dc-open'); }
        else if (now() - linkAt > 7000) { reconnect('link-timeout'); }
        return;
      }
      try { if (window._rkAiSpeakAt && window._rkAiSpeakAt > lastAiAt) lastAiAt = window._rkAiSpeakAt; } catch (eA) {}

      /* ① 연결이 조용히 죽었으면 같은 방에서 다시 붙인다 */
      if (live) {
        var dead = false;
        try { var dc = window.rkRtDc; dead = !dc || dc.readyState === 'closed' || dc.readyState === 'closing'; } catch (e2) {}
        try {
          var pc = window.rkRtPc;
          if (pc && (pc.connectionState === 'failed' || pc.connectionState === 'closed')) dead = true;
        } catch (e3) {}
        if (dead && !speaking) {
          deadN++;
          if (deadN >= 3) { deadN = 0; reconnect('dc-dead'); }
        } else { deadN = 0; if (dcLive()) linkGiveUp = 0; }
      } else if (!mutedMode() && !window._rkVoiceStandby && !linkGiveUp) {
        /* ② 세션이 끝난 채 방만 남았으면(무음으로 끊김) 몇 번 다시 켠다 */
        var idleSec = (now() - lastUserAt) / 1000;
        if (idleSec > 6 && micTries < 3 && !speaking && (now() - lastMicTry) > 12000) {
          micTries++;
          lastMicTry = now();
          log('mic-restart#' + micTries);
          try { if (typeof window.rkRtStart === 'function') window.rkRtStart(); } catch (e4) {}
        }
      }

      /* ③ 조용하면 레키가 먼저 일상 대화로 말을 건다 */
      if (nudgeIx >= NUDGE_GAP.length) return;      /* 더는 재촉하지 않는다 */
      if (window._rkVoiceStandby) return;          /* 손님이 "조용히"라고 했을 때는 말을 걸지 않는다 */
      try { if (document.hidden) return; } catch (eH) {}   /* 화면이 꺼졌거나 앱이 뒤에 있으면 말을 걸지 않는다 */
      var due = now() >= (nextNudgeAt || (Math.max(lastUserAt, lastAiAt, openedAt) + NUDGE_GAP[0] * 1000));
      if (due && !speaking && !window._rkVsBooting && !window._rkVsSwitching) nudgeNow();
    } catch (e) { try { log('loop-err ' + ((e && e.message) || e)); } catch (e2) {} }
  }, 1000);

  try {
    window.rkIdle674 = {
      state: function () {
        return {
          wantOpen: wantOpen, open: visible(), reopens: reopens, nudgeIx: nudgeIx,
          personal: personalNoteSent, work: workNoteSent, live: !!window.rkRtActive,
          link: linking(), linkN: linkN, giveUp: linkGiveUp,
          idleSec: Math.round((now() - lastUserAt) / 1000), log: (window.rkIdleLog || []).slice(-25)
        };
      },
      nudgeNow: nudgeNow,
      reopen: function () { return reopen('manual'); }
    };
  } catch (e) {}
  log('ready');
})();
