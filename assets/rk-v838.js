/* ══════════════════════════════════════════════════════════════════════════════
   rk-v838.js — v838 로컬 미리보기 (커밋·푸시·배포 금지 · worker.js 무수정 · HEAD 9d2f305 유지)
     ① 빈 하늘색 먹통/밀림 화면 근본 수정 (실폰 캡처 10:14:30 · #172632 «메인화면 뒤에 숨어버림» · #172643 «밀어 올려야 보이잖아»)
        · 원인: 안드로이드 키보드가 visualViewport 를 밀어 올릴 때(vv.offsetTop>0) talk-mode 의 syncViewportH 가
          .tr-root{ top: var(--root-top) } 에 offsetTop 을 그대로 넣었다.
          → 루트가 아래로 밀리고 → 포커스 칸이 화면 밖 → 브라우저가 또 밀고 → offsetTop 이 화면 높이만큼 커져
          루트(.tr-root)가 화면 밖으로 사라짐 → 고정 배경(.sky)만 남고 «톡 마이크»(#rk824Fab) · 왼쪽 «톡» 막대만 보이는 빈 하늘색 화면.
          키보드가 닫혀도 offsetTop 이 남아 그대로 멈춤 → 손으로 «밀어 올려야» 돌아옴.
        · 수정: ㉠ talk-mode syncViewportH — 키보드가 실제로 열려 있고 입력칸에 포커스가 있을 때만, 키보드 높이(kbGap) 이내로만 반영, 아니면 0 + scrollTo(0,0)
                 ㉡ 이 모듈의 가드(0.2초 간격 + 전환/뒤로가기/키보드 닫힘/복귀 이벤트) —
                    루트 top ≠ 0 잔존 · 문서 스크롤 잔존 · 키보드 닫힘 뒤 kb-open 잔존 · 루트가 화면 밖(빈 화면) → 즉시 원복
     ② 동작·표정·제스처 발화 → 유튜브 오실행 차단 + 그 자리에서 투명 레키 happy 반응 (#172290 «손흔들라고 했는데 유튜브 열고 …»)
        · 원인: worker rkMusicAskOf 가 «흔들어봐» 속 «들어봐» 를 노래 요청으로 잡고(「유튜브에서 손 흔 검색」) → 유튜브 화면이 열림
          + 클라이언트 matchYoutubePlayCmd / isYoutubeInViewCmd 도 «들어봐» 동사를 재생 요청으로 봄.
        · 수정: handleUserText 최상단 훅(tryHandle) — 동작·표정·제스처 발화는 worker·유튜브 매처를 거치지 않고
          화면 이동 없이 로컬에서 즉시 답변 + 투명 레키 happy(음성방 __rk835.triggerHappy · 톡방 rkReactSet happy · 최신 AI 말풍선 아바타 happy).
          (추후 손 흔드는 투명 클립 wave 제작 시 ACTION_CLIPS 에서 교체)
        · 방어 이중화: talk-mode 의 matchYoutubePlayCmd · isYoutubeInViewCmd 도 window.__rk838.isGesture() 면 null.
     ③ (rk-v831.js) voice-bg-xmas-1 삭제 · christmas(밤 보케)·night* 등 야간 클립은 일몰~일출(band=night)에만 — 이 파일에서는 상태만 노출.
   검증용 API: window.__rk838.state() · stabilize(reason) · isGesture(text) · matchGesture(text) · ACTIONS · GESTURES
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk838) return;
  var V = '838';

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function now() { return Date.now(); }
  function T() { try { return window.__talk || null; } catch (e) { return null; } }
  function roomEl() { return null; }   /* 옛 음성방(#rk816lRoom) 제거 */
  function rootEl() { return id('talkRoot'); }
  function roomFront() {
    try {
      var r = roomEl(); if (!r) return false;
      if (!r.classList.contains('is-on')) return false;
      if (r.classList.contains('is-away') || r.classList.contains('rk825-away')) return false;   /* rk824-away 는 «원 안 중복 레키 숨김» 표시일 뿐 — 방 가림 아님 */
      return (r.getAttribute('data-pos') || 'center') === 'center';
    } catch (e) { return false; }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ① 빈 하늘색 먹통/밀림 화면 가드
     · «화면 전환·음성방/유튜브/문서 열기·닫기·뒤로가기·키보드 닫힘 직후» 루트 최상단 + scrollTo(0,0) 보장
     ══════════════════════════════════════════════════════════════════════════ */
  var H = { heals: 0, topHeals: 0, scrollHeals: 0, kbHeals: 0, blankSeen: 0, runs: 0, last: null, logs: [] };
  function logH(k, v) {
    try { H.logs.push({ k: k, v: v, at: now() }); if (H.logs.length > 40) H.logs.shift(); window['__rk838' + k] = v; } catch (e0) {}
  }

  function vpInfo() {
    var vv = window.visualViewport;
    var ih = Math.round(window.innerHeight || 0);
    var vh = Math.round((vv && vv.height) || ih || 0);
    return { ih: ih, vh: vh, top: Math.round((vv && vv.offsetTop) || 0), gap: Math.max(0, ih - vh) };
  }
  function editableFocused() {
    try {
      var ae = document.activeElement;
      if (!ae || ae === document.body || ae === document.documentElement) return null;
      var tag = String(ae.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || ae.isContentEditable === true) return ae;
      return null;
    } catch (e) { return null; }
  }
  /* 키보드가 «진짜» 열려 있고 입력칸에 포커스가 있을 때만 offsetTop 반영을 허용 (talk-mode syncViewportH 와 같은 기준) */
  function kbLegit(v) {
    v = v || vpInfo();
    return !!(editableFocused() && v.gap > 80 && v.top > 0 && v.top <= v.gap && v.top < v.vh);
  }
  function resetScroll() {
    try {
      if (window.scrollY || window.scrollX) { window.scrollTo(0, 0); H.scrollHeals++; }
      else if (window.visualViewport && window.visualViewport.offsetTop > 0 && !kbLegit()) { window.scrollTo(0, 0); H.scrollHeals++; }
    } catch (e0) {}
    try { if (document.documentElement.scrollTop) { document.documentElement.scrollTop = 0; H.scrollHeals++; } } catch (e1) {}
    try { if (document.body.scrollTop) { document.body.scrollTop = 0; H.scrollHeals++; } } catch (e2) {}
  }
  function resetRootTop() {
    var r = rootEl(); if (!r) return false;
    var cur = '';
    try { cur = r.style.getPropertyValue('--root-top'); } catch (e0) {}
    var csTop = 0; try { csTop = parseFloat(getComputedStyle(r).top) || 0; } catch (e1) {}
    if ((cur && cur !== '0px' && cur !== '0') || csTop > 0.5) {
      try { r.style.setProperty('--root-top', '0px'); } catch (e2) {}
      H.topHeals++;
      logH('TopHeal', { was: cur || (csTop + 'px'), at: now() });
      return true;
    }
    return false;
  }
  function stabilize(reason) {
    try {
      H.runs++;
      var v = vpInfo();
      var legit = kbLegit(v);
      var r = rootEl(); if (!r) return false;
      resetScroll();
      if (!legit) {
        resetRootTop();
        /* 키보드가 닫혔는데 kb-open(상단 앱 숨김) 이 남아 있으면 해제 — 메뉴 화면에서 앱+톡방이 둘 다 숨는 것 방지 */
        if (r.classList.contains('kb-open')) {
          try { var t = T(); if (t && typeof t.kbApply === 'function') t.kbApply(false); } catch (e1) {}
          H.kbHeals++;
          logH('KbHeal', { reason: reason || '', gap: v.gap, at: now() });
        }
        /* kbState 와 클래스가 어긋난 잔존 클래스도 직접 제거 */
        if (r.classList.contains('kb-open')) { try { r.classList.remove('kb-open'); } catch (e1b) {} }
        if (r.classList.contains('kb-film')) { try { r.classList.remove('kb-film'); } catch (e2) {} }
        var rc0 = r.getBoundingClientRect();
        /* 빈 화면 판정 — 루트가 화면 밖으로 밀려났거나(rect.top ≥ 화면 높이) 높이 0 */
        var blank = (rc0.top >= v.ih - 2) || (rc0.bottom <= 2) || (rc0.height < 8);
        if (blank) {
          H.blankSeen++; H.heals++;
          try { r.style.setProperty('--root-top', '0px'); } catch (e3) {}
          try { window.scrollTo(0, 0); } catch (e4) {}
          try { if (document.documentElement.scrollTop) document.documentElement.scrollTop = 0; } catch (e5) {}
          try { if (document.body.scrollTop) document.body.scrollTop = 0; } catch (e6) {}
          logH('BlankHeal', { reason: reason || '', top: Math.round(rc0.top), h: Math.round(rc0.height), at: now() });
        }
      }
      var rc = r.getBoundingClientRect();
      H.last = {
        reason: reason || '', at: now(), top: Math.round(rc.top), h: Math.round(rc.height),
        kbOpen: r.classList.contains('kb-open'), kbFilm: r.classList.contains('kb-film'),
        vp: v, legit: legit, rootTopVar: (function () { try { return r.style.getPropertyValue('--root-top'); } catch (e7) { return ''; } })()
      };
      return true;
    } catch (e) { return false; }
  }
  /* 빈 하늘색 화면 여부(검증용) — 음성방이 켜져 있으면 빈 화면이 아니다(방이 #talkRoot 를 덮고 숨기는 게 정상) */
  function isBlank() {
    try {
      var rm = roomEl();
      if (rm && rm.classList.contains('is-on') && !rm.classList.contains('rk825-away') && !rm.classList.contains('is-away')) return false;
      var r = rootEl(); if (!r) return false;
      var rc = r.getBoundingClientRect();
      var v = vpInfo();
      var cs = getComputedStyle(r);
      if (cs.display === 'none') return true;
      return (rc.top >= v.ih - 2) || (rc.bottom <= 2) || (rc.height < 8);
    } catch (e) { return false; }
  }

  var LAST = { view: '', roomOn: false, kbOpen: false, vvH: 0 };
  function tick() {
    try {
      var t = T(); var stt = (t && t.state) || {};
      var view = String(stt.view || '');
      var r = roomEl();
      var roomOn = !!(r && r.classList.contains('is-on'));
      if (view !== LAST.view || roomOn !== LAST.roomOn) {
        var rs = (view !== LAST.view) ? ('view:' + LAST.view + '>' + view) : ('room:' + LAST.roomOn + '>' + roomOn);
        LAST.view = view; LAST.roomOn = roomOn;
        stabilize(rs);
        setTimeout(function () { stabilize(rs + '+240'); }, 240);
        setTimeout(function () { stabilize(rs + '+620'); }, 620);
      }
      var v = vpInfo();
      var kbOpenNow = false; try { kbOpenNow = !!(rootEl() && rootEl().classList.contains('kb-open')); } catch (eK) {}
      if (LAST.kbOpen && !kbOpenNow) { stabilize('kb-close'); setTimeout(function () { stabilize('kb-close+240'); }, 240); }
      if (LAST.vvH && v.vh !== LAST.vvH && !kbLegit(v)) { stabilize('vv-resize'); }
      LAST.kbOpen = kbOpenNow; LAST.vvH = v.vh;
      /* 매 tick — 잔존 offset·스크롤·빈 화면이 있으면 즉시 원복 */
      if (isBlank()) stabilize('blank-tick');
      else if (!kbLegit(v)) {
        var r2 = rootEl();
        if (r2) {
          var csTop = 0; try { csTop = parseFloat(getComputedStyle(r2).top) || 0; } catch (eT) {}
          if (csTop > 0.5) stabilize('top-tick');
          if (r2.classList.contains('kb-open') || r2.classList.contains('kb-film')) stabilize('kb-tick');
        }
        if (window.scrollY || window.scrollX) { resetScroll(); }
      }
    } catch (e) {}
  }

  function bindStab() {
    var rel = function (r) {
      try { stabilize(r); } catch (e0) {}
      setTimeout(function () { try { stabilize(r + '+260'); } catch (e1) {} }, 260);
    };
    try { window.addEventListener('popstate', function () { rel('popstate'); }, true); } catch (e2) {}
    try { window.addEventListener('pageshow', function () { rel('pageshow'); }, true); } catch (e3) {}
    try { window.addEventListener('focusout', function () { setTimeout(function () { rel('focusout'); }, 160); }, true); } catch (e4) {}
    try { window.addEventListener('resize', function () { rel('resize'); }); } catch (e5) {}
    try { document.addEventListener('visibilitychange', function () { if (!document.hidden) rel('visible'); }); } catch (e6) {}
    try {
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', function () { rel('vv-resize-ev'); });
        window.visualViewport.addEventListener('scroll', function () { rel('vv-scroll-ev'); });
      }
    } catch (e7) {}
    try { document.addEventListener('click', function () { setTimeout(function () { try { if (isBlank()) stabilize('click-blank'); } catch (e8) {} }, 80); }, true); } catch (e9) {}
    try { setInterval(tick, 200); } catch (e10) {}
    try { tick(); } catch (e11) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ② 동작·표정·제스처 발화 — 유튜브 오실행 차단 + 투명 레키 happy 즉시 반응
     ══════════════════════════════════════════════════════════════════════════ */
  var GESTURE_RULES = [
    { act: 'wave', re: /^(?:레키|렉키)?(?:손(?:을|좀|한번|살짝)?흔들(?:어|어봐|어봐요|어줘|어줘요|어요|어주세요|어보세요|어볼래|어라|어볼까|기|기해|기해봐|어보자)?|인사(?:해|해봐|해봐요|해줘|해요|해주세요|해보세요|한번|한번해|한번해봐|손|손해|손흔들어|손흔들어봐)?|반가워요?)(?:레키|렉키)?$/ },
    { act: 'wink', re: /^(?:레키|렉키)?(?:윙크(?:해|해봐|해줘|해요|해주세요|한번|한번해|한번해봐|하자|를)?|눈한쪽감아|한쪽눈감아|눈을한쪽감아)(?:레키|렉키)?$/ },
    { act: 'smile', re: /^(?:레키|렉키)?(?:웃어(?:봐|줘|줘요|요|주세요|보세요|볼래|라|볼까)?|활짝웃어(?:봐|줘)?|환하게웃어(?:봐|줘)?|웃는얼굴보여(?:줘|봐)?)(?:레키|렉키)?$/ },
    { act: 'jump', re: /^(?:레키|렉키)?(?:점프(?:해|해봐|해줘|해요|주세요|한번|한번해|한번해봐|봐|하자|할래|해보세요)?|깡총(?:깡총)?(?:뛰어|뛰어봐|뛰어줘|해|해봐|봐)?|껑충(?:껑충)?(?:뛰어|뛰어봐|뛰어줘|해|해봐|봐)?|토끼처럼(?:뛰어|뛰어봐|뛰어줘|해|해봐|봐)?)(?:레키|렉키)?$/ },
    { act: 'laugh', re: /^(?:레키|렉키)?(?:박장대소(?:해|해봐|해줘|해요|한번|한번해|한번해봐)?|크게웃어(?:봐|줘)?|폭소(?:해|해봐|한번)?|빵터(?:뜨려|뜨려봐|뜨려줘)?)(?:레키|렉키)?$/ },
    { act: 'clap', re: /^(?:레키|렉키)?(?:박수(?:쳐|쳐봐|쳐줘|쳐요|한번|한번쳐|한번쳐봐|쳐보세요)?|짝짝(?:짝)?(?:해|해봐|쳐|쳐봐|쳐줘)?)(?:레키|렉키)?$/ },
    { act: 'dance', re: /^(?:레키|렉키)?(?:춤(?:춰|춰봐|춰줘|춰줘요|춰요|춰보세요|한번|한번춰|한번춰봐|을춰|을춰봐)?|댄스(?:춰|춰봐|춰줘|한번)?|덩실(?:덩실)?(?:춤춰|춤을춰|춰봐|해)?|신나게춤춰(?:봐|줘)?)(?:레키|렉키)?$/ }
  ];
  var ACTIONS = {
    wave:  { clip: null, fallback: 'happy', ms: 2800, label: '손 흔들기' },
    wink:  { clip: null, fallback: 'happy', ms: 2200, label: '윙크' },
    smile: { clip: null, fallback: 'happy', ms: 2400, label: '웃기' },
    jump:  { clip: null, fallback: 'happy', ms: 2400, label: '점프' },
    laugh: { clip: null, fallback: 'happy', ms: 2600, label: '박장대소' },
    clap:  { clip: null, fallback: 'happy', ms: 2400, label: '박수' },
    dance: { clip: null, fallback: 'happy', ms: 2800, label: '춤추기' }
  };
  var REPLIES = {
    wave:  ['휘이잉~ 손 흔들어 봅니다! 안녕하세요, 렉카연대 레키예요. 오늘도 안전운전이에요!', '손 흔들어 봐요~ 이쪽이에요! 반가워요, 레키가 왔습니다!'],
    wink:  ['윙크! 한쪽 눈으로 인사해요. 저 잘 보이시죠?', '윙크~ 눈으로 살짝 인사했어요. 기분 좋으시죠?'],
    smile: ['히히, 이렇게 활짝 웃고 있어요. 기분 좋아지셨나요?', '웃어 달라니 이렇게 웃어 봐요! 좋은 일만 가득하시길!'],
    jump:  ['깡총! 깡총! 이만큼 뛰어 올라가요!', '점프! 통 튀어 올랐어요. 높이 어때요?'],
    laugh: ['하하하! 박장대소! 배꼽 빠지게 웃어 드렸어요.', '크크크, 박장대소 나왔습니다! 오늘 제일 웃긴 일이네요!'],
    clap:  ['짝짝짝! 박수 한 번 크게 보내 드려요!', '짝짝짝! 손뼉 쳐 드립니다. 잘하셨어요!'],
    dance: ['신나는 리듬에 맞춰 한 바퀴! 덩실덩실 봐 주셔서 감사해요!', '춤춰 달라니 신나게 흔들어요! 덩실덩실~']
  };
  var G = { hits: 0, last: null, logs: [] };
  function stripTail(s) {
    return String(s == null ? '' : s)
      .replace(/[\s.,!?~…。！？"'\u201c\u201d\u2018\u2019()\[\]]+/g, '')
      .replace(/^(?:레키야|레키|렉키야|렉키|헤이레키|야레키)+/, '')
      .replace(/(?:레키야|레키|렉키야|렉키)$/, '')
      /* «손 흔들어봐 빨리» · «손 흔들어봐 좀» 처럼 앞뒤 군더더기 제거(문장 한가운데 단어는 건드리지 않음) */
      .replace(/^(?:빨리|어서|얼른|지금|당장|좀|한번|제발)+/, '')
      .replace(/(?:빨리|어서|얼른|지금|당장|좀|한번|제발|요)+$/, '');
  }
  function isGesture(text) {
    try { return !!matchGesture(text); } catch (e) { return false; }
  }
  function matchGesture(text) {
    var raw = String(text == null ? '' : text).trim();
    if (!raw) return null;
    if (raw.length > 30) return null;
    /* 재생·검색·기기 명령 낱말이 섞이면 동작 요청이 아니다(«손 흔들어»+«틀어줘» 등) */
    if (/(유튜브|유투브|youtube|노래|음악|영상|뮤비|틀어|틀어줘|재생|검색|찾아|켜줘|열어|꺼줘|닫아|전화|문자|지도|경로|요금|견적|CCTV|씨씨티비|카메라|사진)/i.test(raw)) return null;
    var s = stripTail(raw);
    if (!s) return null;
    for (var i = 0; i < GESTURE_RULES.length; i++) {
      if (GESTURE_RULES[i].re.test(s)) {
        var m = { act: GESTURE_RULES[i].act, norm: s, raw: raw };
        var rl = REPLIES[m.act] || REPLIES.wave;
        m.reply = rl[Math.abs(hashStr(s)) % rl.length];
        if (m.act === 'wave') m.reply += ' (손 흔드는 전용 영상은 곧 준비해서 보여 드릴게요 — 지금은 투명 레키가 활짝 웃는 얼굴로 인사해요!)';
        return m;
      }
    }
    return null;
  }
  function hashStr(s) { var h = 0; for (var i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0; return h; }

  /* 투명 레키 반응 — 음성방: rk-v835 4상태 happy / 톡방: rkReactSet(happy) + 최신 말풍선 투명 아바타 happy(긍정 키워드) */
  function reactAction(act) {
    var a = ACTIONS[act] || ACTIONS.wave;
    var done = [];
    if (roomFront()) {
      try {
        if (window.__rk835 && typeof window.__rk835.triggerHappy === 'function') { window.__rk835.triggerHappy(a.ms); done.push('rk835.happy'); }
      } catch (e0) {}
    }
    try {
      var t = T();
      if (t && typeof t.rkReactSet === 'function') { t.rkReactSet('happy', 2400, 'gesture'); done.push('rkReact.happy'); }
    } catch (e1) {}
    try { window.__rk838Action = { act: act, label: a.label, clip: a.clip, fallback: a.fallback, via: done, roomFront: roomFront(), at: now() }; } catch (e2) {}
    return done;
  }

  function handleGesture(text, opts, cmd) {
    var t = T(); if (!t) return null;
    var st = t.state || {};
    opts = opts || {};
    try { if (st.rec && typeof t.stopRec === 'function') t.stopRec('cancel'); } catch (e0) {}
    try { if (st.speaking && typeof t.stopSpeak === 'function') t.stopSpeak(false); } catch (e1) {}
    if (st.busy) { try { t.addBubble('sys', '레키가 아직 답하고 있어요'); } catch (e2) {} return Promise.resolve('busy'); }
    G.hits++;
    st.contSilent = 0; st.busy = true; st.thinking = true; st.turns = (st.turns || 0) + 1;
    st.lastUserText = text; st.lastVia = opts.via || 'text';
    try { if (typeof t.noteActivity === 'function') t.noteActivity(); } catch (e3) {}
    try { if (typeof t.updateAuto === 'function') t.updateAuto(); } catch (e4) {}
    try { if (typeof t.updateRekki === 'function') t.updateRekki(); } catch (e5) {}
    try { t.addBubble('user', text); } catch (e6) {}
    try { if (Array.isArray(st.history)) st.history.push({ role: 'user', content: text }); } catch (e8) {}
    var via = reactAction(cmd.act);
    return new Promise(function (resolve) {
      setTimeout(function () {
        var reply = cmd.reply;
        st.thinking = false; st.busy = false;
        try { t.addBubble('ai', reply); } catch (e10) {}
        try {
          if (Array.isArray(st.history)) {
            st.history.push({ role: 'assistant', content: reply });
            if (st.history.length > 24) st.history = st.history.slice(-24);
          }
        } catch (e11) {}
        try { if (typeof t.rkReactSet === 'function') t.rkReactSet('happy', 2400, 'gesture'); } catch (e12) {}
        try { if (typeof t.speak === 'function') t.speak(reply); } catch (e13) {}
        G.last = { act: cmd.act, text: cmd.raw, norm: cmd.norm, reply: reply, via: via, at: now() };
        try { window.__rk838LastGesture = G.last; } catch (e14) {}
        logH('Gesture', G.last);
        resolve('v838-gesture');
      }, 140);
    });
  }
  /* handleUserText 최상단 훅 — 동작·표정·제스처 발화는 여기서 끝 (worker·유튜브 매처 0) */
  function tryHandle(text, opts) {
    var m = null;
    try { m = matchGesture(text); } catch (e0) { m = null; }
    if (!m) return null;
    return handleGesture(text, opts, m);
  }

  /* ══════════════════════════════════════════════════════════════════════════
     초기화 · 검증 API
     ══════════════════════════════════════════════════════════════════════════ */
  function init() {
    bindStab();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rk838 = {
    version: V,
    stabilize: stabilize,
    isBlank: isBlank,
    isGesture: isGesture,
    matchGesture: matchGesture,
    tryHandle: tryHandle,
    ACTIONS: ACTIONS,
    GESTURES: GESTURE_RULES.map(function (g) { return g.act; }),
    state: function () {
      var r = rootEl();
      var rc = r ? r.getBoundingClientRect() : null;
      var v = vpInfo();
      return {
        version: V, runs: H.runs, heals: H.heals, topHeals: H.topHeals, scrollHeals: H.scrollHeals, kbHeals: H.kbHeals, blankSeen: H.blankSeen,
        last: H.last, blank: isBlank(),
        root: rc ? { top: Math.round(rc.top), h: Math.round(rc.height), bottom: Math.round(rc.bottom) } : null,
        rootTopVar: r ? (function () { try { return r.style.getPropertyValue('--root-top'); } catch (e) { return ''; } })() : '',
        kbOpen: !!(r && r.classList.contains('kb-open')),
        vp: v, kbLegit: kbLegit(v),
        gestureHits: G.hits, lastGesture: G.last, action: window.__rk838Action || null,
        view: (T() && T().state && T().state.view) || '', roomFront: roomFront()
      };
    },
    logs: function () { return H.logs.slice(-20); }
  };
})();
